/**
 * The game's side of the server wallet (Roger, Dec 21; walletActions.ts, src/server/). For a signed-in player whose
 * project runs the `wallet` function, Stardust, owned cosmetics and the season pass live on the server:
 *
 * - Spending (the shop, outfits, lootbags, claiming pass rewards) is a call to the server, so it needs a connection.
 * - Earning (runs, dailies, mastery, season play) is counted on the device at once and queued; the queue goes up
 *   with the next sync, and the server's answer then replaces the device's copy.
 *
 * A device belongs to the account it last synced a wallet with ("tied"), signed in or not, so play while signed out
 * still queues.
 *
 * Cosmetics need an account (Roger, Dec 21): where the game has accounts, a player who is not signed in can look
 * and can wear what they own, and still earns Stardust on the device, but cannot buy, open lootbags or claim pass
 * rewards until they sign in. Their device's Stardust joins the account then. Builds without accounts (the test
 * build, local play) and projects without the function keep the wallet on the device (cosmetics.ts, cloudSave.ts).
 */
import { cosmeticById } from '../data/cosmetics';
import type { BagRefusal, BagResult } from '../data/lootbags';
import { accounts } from './accounts';
import { syncNow } from './cloudSave';
import { buy, deviceId, equip, loadCosmetics, setGrantHook, setInFloorPool, storeCosmetics, updateCosmetics, type BuyResult } from './cosmetics';
import { isPlayable } from './devUnlock';
import { CHAMPION_LIST } from '../data/champions';
import { claimSeason, loadSeasonSave, setSeasonHook, storeSeasonSave, type ClaimRefusal, type Got } from './seasonPass';
import { supabaseAuth, supabaseConfig } from './supabaseStore';
import { buyGear, equipGear, openBag } from './wardrobe';
import type { Action, ActionBody, Reply } from './walletActions';

const META_KEY = 'backpack-battler:server-wallet:v1';
const MAX_OUTBOX = 280;

/** The project has no wallet function (not deployed yet): the wallet stays on the device. */
export class WalletUnavailable extends Error {}

export interface WalletBackend {
  /** The signed-in account's id, or null. */
  account(): Promise<string | null>;
  /** Throws WalletUnavailable when there is no function, anything else when it can't be reached. */
  call(actions: Action[]): Promise<Reply>;
}

interface Meta { account?: string; outbox: Action[]; endedSeen?: number }
function readMeta(): Meta {
  try {
    const m = JSON.parse(localStorage.getItem(META_KEY) ?? 'null') as Partial<Meta> | null;
    if (m && typeof m === 'object') return { account: m.account, outbox: Array.isArray(m.outbox) ? m.outbox : [], endedSeen: m.endedSeen };
  } catch { /* fall through */ }
  return { outbox: [] };
}
function writeMeta(m: Meta) {
  try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch { /* blocked */ }
}

let seq = 0;
const actionId = () => `${deviceId()}-${Date.now().toString(36)}-${(seq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const act = (body: ActionBody): Action => ({ id: actionId(), ...body } as Action);

/** Is this device's wallet kept by the server (for `account`, or for any account)? */
export function walletTied(account?: string): boolean {
  const tied = readMeta().account;
  return !!tied && (account === undefined || tied === account);
}

function enqueue(body: ActionBody) {
  const meta = readMeta();
  if (!meta.account) return;
  meta.outbox.push(act(body));
  // Far more than a long offline spell queues; past it the oldest play is dropped rather than the newest.
  if (meta.outbox.length > MAX_OUTBOX) meta.outbox = meta.outbox.slice(-MAX_OUTBOX);
  writeMeta(meta);
}

// Grants and season play made by the game's own code on this device are queued for the server.
setGrantHook((e) => {
  if (e.key?.startsWith('season:')) return; // paid by the server's own pass
  if (e.t === 'earn') enqueue({ t: 'earn', key: e.key ?? `free:${actionId()}`, n: e.n, reason: e.reason });
  else enqueue({ t: 'grant', item: e.id, key: e.key ?? `free:${actionId()}` });
});
setSeasonHook((e) => enqueue(e.t === 'fought' ? { t: 'fought', run: e.run, won: !!e.won } : { t: 'finished', run: e.run }));

/** Supabase backend: the `wallet` Edge Function, called with the player's own token. */
export function supabaseWallet(): WalletBackend | null {
  const cfg = supabaseConfig();
  if (!cfg) return null;
  const auth = supabaseAuth(cfg);
  return {
    async account() {
      const svc = await accounts();
      if (!svc || svc.kind !== 'supabase') return null;
      return (await svc.me())?.id ?? null;
    },
    async call(actions) {
      const res = await fetch(`${cfg.url}/functions/v1/wallet`, {
        method: 'POST',
        headers: { apikey: cfg.key, Authorization: `Bearer ${await auth.token()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ actions }),
      });
      if (res.status === 404) throw new WalletUnavailable('no wallet function');
      if (!res.ok) throw new Error(`wallet ${res.status}: ${await res.text()}`);
      return res.json();
    },
  };
}

let backend: WalletBackend | null | undefined;
const getBackend = () => (backend === undefined ? (backend = supabaseWallet()) : backend);

type Listener = () => void;
const listeners = new Set<Listener>();
/** Called when the server's answer changed this device's wallet (screens redraw). */
export function onWalletChange(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Shows the server's wallet on this device. What is worn, the floor rotation and the "new" dots stay the device's. */
function adopt(reply: Reply) {
  const local = loadCosmetics();
  const fresh = reply.owned.filter((id) => !local.owned.includes(id));
  storeCosmetics({ ...local, earnedBy: reply.earnedBy, spentBy: reply.spentBy, owned: reply.owned, keys: reply.keys, unseen: [...local.unseen, ...fresh] });
  const meta = readMeta();
  const popup = reply.ended && reply.ended.n > (meta.endedSeen ?? 0) ? reply.ended : undefined;
  if (popup) writeMeta({ ...meta, endedSeen: popup.n });
  storeSeasonSave(reply.season, true, popup);
  for (const fn of listeners) fn();
}

// One request at a time, so the queue and the answers stay in order.
let chain: Promise<unknown> = Promise.resolve();
const inTurn = <T>(fn: () => Promise<T>): Promise<T> => {
  const next = chain.then(fn, fn);
  chain = next.catch(() => undefined);
  return next;
};

/** Sends the queue, then `extra`, and shows the answer. Returns the results for `extra`. */
async function send(b: WalletBackend, account: string, extra: Action[]): Promise<unknown[]> {
  const before = readMeta();
  const queued = before.account === account ? before.outbox : [];
  const reply = await b.call([...queued, ...extra]);
  const sent = new Set(queued.map((a) => a.id));
  const after = readMeta();
  // Play counted while the request was away stays queued (and stays in this device's copy until it has gone up too).
  const left = after.account === account ? after.outbox.filter((a) => !sent.has(a.id)) : [];
  writeMeta({ ...after, account, outbox: left });
  if (!left.length) adopt(reply);
  return reply.results.slice(queued.length);
}

export type WalletSync = 'synced' | 'local' | 'offline';
/**
 * Brings this device and the server wallet of `account` together (cloudSave.ts calls it after its own merge):
 * the first time, this device's progress joins the account; after that the queue goes up and the server's copy
 * comes down. 'local' means the project has no wallet function and nothing changed.
 */
export function walletSync(account: string): Promise<WalletSync> {
  const b = getBackend();
  if (!b) return Promise.resolve('local');
  return inTurn(async () => {
    const meta = readMeta();
    const joining = meta.account !== account;
    // A queue made for another account never goes to this one.
    if (joining && meta.outbox.length) writeMeta({ ...meta, outbox: [] });
    try {
      const extra = joining ? [act({ t: 'import', device: deviceId(), cosmetics: { ...loadCosmetics(), unseen: [] }, season: loadSeasonSave() })] : [];
      if (joining) {
        // Not tied yet, so nothing is read from the queue: send the import alone and tie on success.
        const reply = await b.call(extra);
        writeMeta({ ...readMeta(), account, outbox: [] });
        adopt(reply);
      } else await send(b, account, []);
      return 'synced';
    } catch (e) {
      if (e instanceof WalletUnavailable && joining) return 'local';
      console.warn('[wallet] sync failed', e);
      return 'offline';
    }
  });
}

export type NoSpend = 'sign-in' | 'offline';

/** Where a spend goes right now: the server, this device (a build or project with no server wallet), or nowhere. */
async function spendVia(): Promise<'server' | 'device' | NoSpend> {
  const b = getBackend();
  if (!b) return 'device';
  let account: string | null;
  try { account = await b.account(); } catch { return 'offline'; }
  if (!account) return 'sign-in';
  if (walletTied(account)) return 'server';
  // Signed in but not synced yet (just signed in, or the first visit since the wallet moved): sync first.
  const synced = await syncNow();
  if (walletTied(account)) return 'server';
  return synced === 'synced' ? 'device' : 'offline';
}

/** Is there an account to sign in to that nobody is signed in to? (The screens then say cosmetics need one.) */
export async function needsSignIn(): Promise<boolean> {
  const b = getBackend();
  if (!b) return false;
  try { return !(await b.account()); } catch { return false; }
}
/** Runs one spending action on the server. */
function spend<T>(body: ActionBody): Promise<T | NoSpend> {
  return inTurn(async () => {
    const b = getBackend();
    const tied = readMeta().account;
    if (!b || !tied) return 'offline';
    try {
      if ((await b.account()) !== tied) return 'sign-in';
      const [result] = await send(b, tied, [act(body)]);
      return result === 'refused' || result === undefined ? 'offline' : (result as T);
    } catch (e) {
      console.warn('[wallet] spend failed', e);
      return 'offline';
    }
  });
}

/** Buys a cosmetic or a piece of champion gear and puts it on. */
export async function buyItem(id: string): Promise<BuyResult | NoSpend> {
  const def = cosmeticById(id);
  const via = await spendVia();
  if (via === 'device') return def ? buy(id) : buyGear(id);
  if (via !== 'server') return via;
  const res = await spend<BuyResult>({ t: 'buy', item: id });
  if (res === 'ok') {
    updateCosmetics((w) => { w.unseen = w.unseen.filter((x) => x !== id); }); // just bought: not news
    if (!def) equipGear(id);
    else {
      equip(id);
      // A bought floor also joins the random rotation, as on a device wallet.
      if (def.type === 'floor') setInFloorPool(id, true);
    }
  }
  return res;
}

/** Buys and opens a lootbag. */
export async function openLootbag(bagId: string): Promise<BagResult | BagRefusal | NoSpend> {
  const via = await spendVia();
  if (via === 'device') return openBag(bagId);
  if (via !== 'server') return via;
  return spend<BagResult | BagRefusal>({ t: 'bag', bag: bagId, champs: CHAMPION_LIST.filter((c) => isPlayable(c.id)).map((c) => c.id) });
}

/** Claims one tier of one track of the season pass, or everything waiting. */
export async function claimPass(tier?: number, track?: 'free' | 'prem'): Promise<Got[] | ClaimRefusal | NoSpend> {
  const via = await spendVia();
  if (via === 'device') return claimSeason(tier, track);
  if (via !== 'server') return via;
  return spend<Got[] | ClaimRefusal>({ t: 'claim', tier, track });
}

/** Tests only. */
export function setWalletBackendForTests(b: WalletBackend | null) {
  backend = b;
  chain = Promise.resolve();
}
