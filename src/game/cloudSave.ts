/**
 * Account sync (Roger, Dec 13): Stardust, owned and equipped cosmetics, champion mastery and (Dec 21) the season pass follow a signed-in
 * player to every device. The device keeps its own copy, so the game works the same offline or signed out;
 * the account holds one more copy (player_saves, supabase/migrations/0005_player_saves.sql), and every sync merges
 * the two (mergeCosmetics, mergeMastery, mergeSeason) and writes the result to both places.
 *
 * Merging never counts anything twice: Stardust and XP are counted per device and merged by taking the larger
 * count, cosmetics and one-time grant keys are joined, and the newer equipped set wins.
 *
 * Whose data is on this device: the copy is tagged with the account it last synced with. Signing in to that same
 * account merges (so play while signed out is kept). Signing in to a different account replaces this device's copy
 * with that account's, so one player's progress never leaks into another's account. A device that never synced
 * (the anonymous player making an account, or signing in for the first time) merges its progress into the account.
 *
 * Where the project runs the server wallet (serverWallet.ts), Stardust, owned cosmetics and the season pass belong
 * to the server instead: this sync still carries what is worn and mastery, and hands the rest to walletSync.
 */
import { emptyCosmetics, loadCosmetics, mergeCosmetics, onCosmeticsChange, parseCosmetics, storeCosmetics, type CosmeticState } from './cosmetics';
import { loadMastery, mergeMastery, onMasteryChange, parseMastery, payMasteryRewards, storeMastery, type MasteryState } from './mastery';
import { loadStats } from './playerStats';
import { emptySeason, loadSeasonSave, mergeSeason, onSeasonChange, parseSeasonSave, storeSeasonSave, type SeasonSave } from './seasonPass';
import { accounts } from './accounts';
import { publishLooks } from './ghostLooks';
import { walletSync, walletTied } from './serverWallet';
import { supabaseAuth, supabaseConfig, supabaseRest } from './supabaseStore';

const META_KEY = 'backpack-battler:cloud-save:v1';
/** Wait this long after a change before uploading, so a run's end (XP, Stardust, rewards) goes up as one write. */
const PUSH_DELAY_MS = 3000;
/** Coming back to the tab syncs again, at most this often. */
const FOCUS_SYNC_MS = 60_000;

export interface CloudDoc {
  v: 1;
  cosmetics: CosmeticState;
  mastery: MasteryState;
  /** Season pass progress. Missing in saves from before the pass. */
  season?: SeasonSave;
}

/** Where the account copy lives. */
export interface CloudBackend {
  /** The signed-in account's id, or null when nobody is signed in to an account. */
  account(): Promise<string | null>;
  load(account: string): Promise<CloudDoc | null>;
  save(account: string, doc: CloudDoc): Promise<void>;
}

interface Meta { account?: string }
function readMeta(): Meta {
  try { return JSON.parse(localStorage.getItem(META_KEY) ?? '{}') ?? {}; } catch { return {}; }
}
function writeMeta(m: Meta) {
  try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch { /* blocked */ }
}

export function parseCloudDoc(raw: unknown): CloudDoc | null {
  const d = raw as Partial<CloudDoc> | null;
  if (!d || typeof d !== 'object' || d.v !== 1) return null;
  const cosmetics = parseCosmetics(d.cosmetics), mastery = parseMastery(d.mastery);
  if (!cosmetics || !mastery) return null;
  const season = parseSeasonSave(d.season);
  return season ? { v: 1, cosmetics, mastery, season } : { v: 1, cosmetics, mastery };
}

/** What goes to the account: everything but this device's "new" dots. */
const docOf = (c: CosmeticState, m: MasteryState, season: SeasonSave): CloudDoc => ({ v: 1, cosmetics: { ...c, unseen: [] }, mastery: m, season });
const sameState = (a: CloudDoc, b: CloudDoc) => JSON.stringify(a) === JSON.stringify(b);

/** Supabase backend: one row per account in player_saves. */
export function supabaseCloud(): CloudBackend | null {
  const cfg = supabaseConfig();
  if (!cfg) return null;
  const auth = supabaseAuth(cfg);
  const rest = supabaseRest(auth);
  return {
    async account() {
      const svc = await accounts();
      if (!svc || svc.kind !== 'supabase') return null;
      return (await svc.me())?.id ?? null;
    },
    async load(account) {
      const rows: { data: unknown }[] = await (await rest(`player_saves?select=data&owner_id=eq.${account}`)).json();
      return rows[0] ? parseCloudDoc(rows[0].data) : null;
    },
    async save(account, doc) {
      await rest('player_saves?on_conflict=owner_id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ owner_id: account, data: doc }),
      });
    },
  };
}

type SyncResult = 'synced' | 'signed-out' | 'offline' | 'error';
type SyncListener = () => void;
const syncListeners = new Set<SyncListener>();
/** Called when a sync brought new data from the account onto this device (screens redraw). */
export function onCloudSync(fn: SyncListener): () => void {
  syncListeners.add(fn);
  return () => syncListeners.delete(fn);
}

let backend: CloudBackend | null | undefined;
const getBackend = () => (backend === undefined ? (backend = supabaseCloud()) : backend);

let running: Promise<SyncResult> | null = null;
let again = false;
let syncing = false;

/**
 * Merges this device's copy with the account's and saves the result to both. Does nothing when nobody is signed
 * in to an account. Calls made while one is running run once more after it.
 */
export function syncNow(): Promise<SyncResult> {
  if (running) { again = true; return running; }
  running = (async () => {
    let result: SyncResult = 'signed-out';
    do {
      again = false;
      result = await syncOnce();
    } while (again);
    return result;
  })().finally(() => { running = null; });
  return running;
}

async function syncOnce(): Promise<SyncResult> {
  const b = getBackend();
  if (!b) return 'signed-out';
  let account: string | null;
  try { account = await b.account(); } catch { return 'offline'; }
  if (!account) {
    void publishLooks(null);
    return 'signed-out';
  }
  let remote: CloudDoc | null;
  try { remote = await b.load(account); } catch (e) { console.warn('[cloud save] load failed', e); return 'offline'; }

  syncing = true;
  try {
    const localBefore = docOf(loadCosmetics(), loadMastery(), loadSeasonSave());
    const meta = readMeta();
    let cosmetics: CosmeticState, mastery: MasteryState, season: SeasonSave;
    const other = !!meta.account && meta.account !== account;
    if (meta.account && meta.account !== account) {
      // This device holds another account's progress: show this account's instead.
      cosmetics = remote ? { ...remote.cosmetics, unseen: [] } : emptyCosmetics();
      mastery = remote?.mastery ?? { version: 1, xp: {}, xpBy: {}, counted: [...loadStats().counted] };
      season = remote?.season ?? emptySeason();
    } else if (remote) {
      const mine = loadCosmetics();
      cosmetics = mergeCosmetics(mine, remote.cosmetics);
      mastery = mergeMastery(loadMastery(), remote.mastery);
      season = remote.season ? mergeSeason(loadSeasonSave(), remote.season) : loadSeasonSave();
      if (walletTied(account)) {
        // The server keeps this wallet: the account save's copy of it is only an old picture.
        cosmetics = { ...cosmetics, earnedBy: mine.earnedBy, spentBy: mine.spentBy, owned: mine.owned, keys: mine.keys, unseen: mine.unseen };
        season = loadSeasonSave();
      }
    } else {
      cosmetics = loadCosmetics();
      mastery = loadMastery();
      season = loadSeasonSave();
    }
    storeCosmetics(cosmetics);
    storeMastery(mastery);
    writeMeta({ account });
    // XP that came from another device may have reached levels whose rewards were never paid here (keyed: once only).
    payMasteryRewards();
    // After the wallet, so pass rewards the merged points have reached find the keys already paid elsewhere.
    storeSeasonSave(season, !other);
    // The server wallet, where there is one: this device's progress joins it once, then its copy comes down.
    const wallet = await walletSync(account);
    const merged = docOf(loadCosmetics(), loadMastery(), loadSeasonSave());
    if (!remote || !sameState(merged, remote)) await b.save(account, merged);
    // What is worn also goes to a public row, for this player's ghosts (Roger, Dec 23).
    void publishLooks(account);
    if (!sameState(merged, localBefore)) for (const fn of syncListeners) fn();
    return wallet === 'offline' ? 'offline' : 'synced';
  } catch (e) {
    console.warn('[cloud save] sync failed', e);
    return 'error';
  } finally {
    syncing = false;
  }
}

let pushTimer: ReturnType<typeof setTimeout> | null = null;
function schedulePush() {
  if (syncing) return; // our own writes during a sync
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => { pushTimer = null; void syncNow(); }, PUSH_DELAY_MS);
}

let installed = false;
/** Starts syncing: now, after every change, and when the player comes back to the tab. */
export function installCloudSave() {
  if (installed || !getBackend()) return;
  installed = true;
  onCosmeticsChange(schedulePush);
  onMasteryChange(schedulePush);
  onSeasonChange(schedulePush);
  let last = 0;
  const focusSync = () => {
    if (document.visibilityState !== 'visible' || Date.now() - last < FOCUS_SYNC_MS) return;
    last = Date.now();
    void syncNow();
  };
  document.addEventListener('visibilitychange', focusSync);
  last = Date.now();
  void syncNow();
}

/** Tests only. */
export function setCloudBackendForTests(b: CloudBackend | null) {
  backend = b;
  running = null;
  again = false;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = null;
}
