/**
 * The game's side of the server wallet (Roger, Dec 21; runs checked by the server since Dec 26; walletActions.ts,
 * src/server/). Where the project runs the `wallet` function, Stardust, owned cosmetics, mastery and the season pass live on
 * the server, for guests too:
 *
 * - A run starts from a ticket: a seed the server gave out. A few are kept on the device, so a run can start offline.
 * - When a run ends, what it earned is counted on the device at once and the run itself (every move, runLog.ts) is
 *   queued. The server plays it again, works out what it pays, and its answer then replaces the device's copy.
 * - Spending (the shop, outfits, lootbags, claiming pass rewards) is a call to the server, so it needs a connection.
 *
 * A device belongs to the player it last synced a wallet with ("tied"). A guest who signs in to an account they already
 * have brings their progress along: the server gave the guest a voucher that proves it is theirs. Signed out of an
 * account, the device keeps queueing for that account.
 *
 * Cosmetics need an account (Roger, Dec 21): a player who is not signed in can look and can wear what they own, and
 * still earns Stardust, but cannot buy, open lootbags or claim pass rewards until they sign in. Builds without accounts
 * (the test build, local play) and projects without the function keep the wallet on the device (cosmetics.ts, cloudSave.ts).
 */
import { cosmeticById } from '../data/cosmetics';
import type { BagRefusal, BagResult } from '../data/lootbags';
import { accounts } from './accounts';
import { syncNow } from './cloudSave';
import { buy, deviceId, equip, loadCosmetics, setInFloorPool, storeCosmetics, updateCosmetics, type BuyResult } from './cosmetics';
import { isPlayable } from './devUnlock';
import { CHAMPION_LIST } from '../data/champions';
import { looksSent, looksToSend } from './ghostLooks';
import { loadMastery, storeMastery } from './mastery';
import { DAILY_SAVE_KEY, loadChallengeRun, loadRun, type RunState, type RunTicket } from './run';
import { ENGINE } from './runLog';
import { claimSeason, seasonFought, storeSeasonSave, type ClaimRefusal, type Got } from './seasonPass';
import { supabaseAuth, supabaseConfig } from './supabaseStore';
import { buyGear, equipGear, openBag } from './wardrobe';
import type { Action, ActionBody, Reply, RunProof } from './walletActions';

const META_KEY = 'backpack-battler:server-wallet:v1';
/** Runs waiting to be sent: the oldest are dropped past this (a run's log is a few KB). */
const MAX_OUTBOX = 60;
/** Actions sent in one request, so a long queue stays under the server's limits. */
const BATCH = 6;
/** Tickets kept on the device, and how long one is used: well inside the 14 days the server allows (tickets.ts). */
const TICKETS = 5;
const TICKET_USE_MS = 10 * 86_400_000;

/** The project has no wallet function (not deployed yet): the wallet stays on the device. */
export class WalletUnavailable extends Error {}

export interface WalletBackend {
  /** The signed-in account's id, or null. */
  account(): Promise<string | null>;
  /** Who is playing, account or guest; null when nobody can be signed in. Without it only accounts have a wallet. */
  player?(): Promise<{ id: string; guest: boolean } | null>;
  /** Throws WalletUnavailable when there is no function, anything else when it can't be reached. */
  call(actions: Action[]): Promise<Reply>;
}

interface Meta {
  /** Whose wallet this device shows. */
  account?: string;
  guest?: boolean;
  outbox: Action[];
  endedSeen?: number;
  /** Unused run tickets by player. */
  tickets: Record<string, RunTicket[]>;
  /** Guests played as on this device, whose progress joins the account signed in to next. */
  vouchers: Record<string, string>;
}
const isMap = (v: unknown): v is Record<string, never> => !!v && typeof v === 'object' && !Array.isArray(v);
function readMeta(): Meta {
  try {
    const m = JSON.parse(localStorage.getItem(META_KEY) ?? 'null') as Partial<Meta> | null;
    if (m && typeof m === 'object') {
      return {
        account: m.account, guest: m.guest, endedSeen: m.endedSeen,
        // Before Dec 26 the queue held amounts, which the server no longer takes.
        outbox: Array.isArray(m.outbox) ? m.outbox.filter((a) => a?.t === 'run' || a?.t === 'ghosts') : [],
        tickets: isMap(m.tickets) ? m.tickets : {}, vouchers: isMap(m.vouchers) ? m.vouchers : {},
      };
    }
  } catch { /* fall through */ }
  return { outbox: [], tickets: {}, vouchers: {} };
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
  meta.outbox = [...meta.outbox, act(body)].slice(-MAX_OUTBOX);
  writeMeta(meta);
}

const ticketAge = (t: RunTicket) => Date.now() - parseInt(t.runId, 36);
/** A ticket for a new run, or null: no server wallet here, or none left (the run then earns nothing). */
export function takeTicket(): RunTicket | null {
  const meta = readMeta();
  const cfg = supabaseConfig();
  const now = cfg && supabaseAuth(cfg).userId;
  // The player at the device first, then the account the device belongs to.
  for (const who of [now, meta.account]) {
    const list = who ? (meta.tickets[who] ?? []).filter((t) => ticketAge(t) < TICKET_USE_MS) : [];
    const t = list.shift();
    if (!who || !t) continue;
    meta.tickets[who] = list;
    writeMeta(meta);
    return t;
  }
  return null;
}

/** Does a server look after this device's wallet? */
const served = () => !!getBackend() && !!readMeta().account;

/**
 * May this run earn Stardust, mastery and season points? Always where the wallet is on the device. With a server, only
 * a run it can play again: one started from a ticket, or a daily, with its whole log.
 */
export function runCounts(run: RunState): boolean {
  if (run.test) return false;
  return !served() || (!!run.log && (!!run.daily || !!run.ticket));
}

function proofOf(run: RunState): RunProof {
  return {
    runId: run.runId!, championId: run.championId, log: run.log!, engine: run.startEngine ?? ENGINE,
    ...(run.ticket ? { ticket: run.ticket } : {}), ...(run.daily ? { daily: run.daily.day } : {}), ...(run.challenge ? { challenge: run.challenge.ownerId } : {}),
  };
}

/** Queues a run that ended (or was dropped, for its fights' missions) for the server. */
export function sendRun(run: RunState | null): void {
  if (!run?.log || run.tutorial || run.test || !run.history.length || !getBackend() || !(run.daily || run.ticket)) return;
  enqueue({ t: 'run', run: proofOf(run) });
  void syncNow();
}

/** Queues collecting the ghost wins' Stardust; the server counts them itself (ghostResults.ts). */
export function sendGhostClaim(): void {
  if (!getBackend()) return;
  enqueue({ t: 'ghosts' });
  void syncNow();
}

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
    async player() {
      await auth.token();
      const id = auth.userId, svc = await accounts();
      if (!id || svc?.kind !== 'supabase') return null;
      const me = await svc.me();
      return { id, guest: me?.id !== id };
    },
    async call(actions) {
      const res = await fetch(`${cfg.url}/functions/v1/wallet`, {
        method: 'POST',
        headers: { apikey: cfg.key, Authorization: `Bearer ${await auth.token()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ actions }),
      });
      if (res.status === 404) throw new WalletUnavailable('no wallet function');
      if (!res.ok) throw new Error(`wallet ${res.status}: ${await res.text()}`);
      const reply = await res.json();
      // An older function that does not check runs: wait for the new one rather than lose the queue to it.
      if (reply?.v !== 2) throw new Error('wallet function is not updated yet');
      return reply;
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
  storeMastery({ version: 1, xp: {}, xpBy: Object.keys(reply.xp).length ? { server: reply.xp } : {}, counted: loadMastery().counted });
  const meta = readMeta();
  const popup = reply.ended && reply.ended.n > (meta.endedSeen ?? 0) ? reply.ended : undefined;
  if (popup) writeMeta({ ...meta, endedSeen: popup.n });
  storeSeasonSave(reply.season, true, popup);
  // The server hears of a run when it ends: until then this device counts its fights toward the missions itself.
  for (const run of [loadRun(), loadRun(DAILY_SAVE_KEY), loadChallengeRun()]) {
    if (run && runCounts(run)) for (const h of run.history) seasonFought({ runId: run.runId!, championId: run.championId, wins: h.wins ?? 0, daily: run.daily }, h.won);
  }
  for (const fn of listeners) fn();
}

// One request at a time, so the queue and the answers stay in order.
let chain: Promise<unknown> = Promise.resolve();
const inTurn = <T>(fn: () => Promise<T>): Promise<T> => {
  const next = chain.then(fn, fn);
  chain = next.catch(() => undefined);
  return next;
};

/** What goes along with every request: tickets to refill the stock, and what the player wears if that changed. */
function extras(meta: Meta, id: string): Action[] {
  const have = (meta.tickets[id] ?? []).filter((t) => ticketAge(t) < TICKET_USE_MS).length;
  const worn = meta.account === id ? looksToSend(id) : null;
  return [...(have < TICKETS ? [act({ t: 'tickets', n: TICKETS - have })] : []), ...(worn ? [act({ t: 'wear', worn })] : [])];
}

/** One request. Keeps the tickets and voucher that come back. */
async function request(b: WalletBackend, id: string, actions: Action[]): Promise<Reply> {
  const reply = await b.call(actions);
  const meta = readMeta();
  actions.forEach((a, i) => {
    const r = reply.results[i];
    if (a.t === 'tickets' && Array.isArray(r)) {
      const old = (meta.tickets[id] ?? []).filter((t) => ticketAge(t) < TICKET_USE_MS);
      meta.tickets = { ...meta.tickets, [id]: [...old, ...(r as RunTicket[])] };
    }
    if (a.t === 'join' && r !== 'later') meta.vouchers = Object.fromEntries(Object.entries(meta.vouchers).filter(([, v]) => v !== a.voucher));
    if (a.t === 'wear' && r === null) looksSent(id, a.worn);
    if (a.t === 'run' && r && typeof r === 'object') console.warn(`[wallet] run ${a.run.runId} not counted:`, (r as { refused?: string }).refused);
  });
  if (reply.voucher) meta.vouchers = { ...meta.vouchers, [id]: reply.voucher };
  writeMeta(meta);
  return reply;
}

/** Sends `first`, the queue, then `last`, and shows the answer. Returns the results for `last`. */
async function send(b: WalletBackend, id: string, guest: boolean, first: Action[], last: Action[]): Promise<unknown[]> {
  let head = first, reply: Reply, results: unknown[] = [];
  const waiting = new Set<string>();
  for (;;) {
    const queue = readMeta().outbox.filter((a) => !waiting.has(a.id));
    const batch = queue.slice(0, BATCH), end = queue.length <= BATCH;
    // Spending goes last, so what the queue earned can be spent.
    const actions = [...head, ...batch, ...(end ? [...last, ...extras(readMeta(), id)] : [])];
    reply = await request(b, id, actions);
    const done = new Set<string>();
    let busy = false;
    batch.forEach((a, i) => {
      const r = reply.results[head.length + i];
      if (r === 'busy') busy = true;
      else if (r === 'later') waiting.add(a.id);
      else done.add(a.id);
    });
    // Tied from the first answer on: the progress that was on the device before is on the server's record or nowhere.
    const meta = readMeta();
    writeMeta({ ...meta, account: id, guest, outbox: meta.outbox.filter((a) => !done.has(a.id)) });
    if (end && last.length) results = reply.results.slice(head.length + batch.length, head.length + batch.length + last.length);
    head = [];
    if (end && !busy) break;
    // Spending went through with this request: never send it twice.
    if (end) last = [];
    if (busy && !done.size) break;
  }
  // Runs that still wait (played on rules the server doesn't have yet) stay in this device's copy until they are through.
  if (!readMeta().outbox.length) adopt(reply);
  return results;
}

export type WalletSync = 'synced' | 'local' | 'offline';
/**
 * Brings this device and the server wallet of `id` together (cloudSave.ts calls it after its own merge): the queue goes
 * up and the server's copy comes down. 'local' means the project has no wallet function and nothing changed.
 */
export function walletSync(id: string, guest = false): Promise<WalletSync> {
  const b = getBackend();
  if (!b) return Promise.resolve('local');
  return inTurn(async () => {
    const meta = readMeta();
    try {
      if (guest && meta.account && !meta.guest) {
        // Signed out of an account: the device stays that account's. Tickets under the guest's name keep runs earning.
        const more = extras(meta, id);
        if (more.length) await request(b, id, more);
        return 'synced';
      }
      const joining = meta.account !== id;
      // A queue made for another account never goes to this one; a guest's comes along.
      if (joining && meta.account && !meta.guest) writeMeta({ ...meta, outbox: [], vouchers: {} });
      const joins = guest ? [] : Object.entries(readMeta().vouchers).filter(([uid]) => uid !== id).map(([, voucher]) => act({ t: 'join', voucher }));
      if (guest && !joining && !meta.outbox.length && !extras(meta, id).length) return 'synced'; // nothing to say
      await send(b, id, guest, joins, []);
      return 'synced';
    } catch (e) {
      if (e instanceof WalletUnavailable && !meta.account) return 'local';
      console.warn('[wallet] sync failed', e);
      return 'offline';
    }
  });
}

/** The same for whoever is playing without an account. */
export async function guestSync(): Promise<void> {
  const b = getBackend();
  try {
    const who = await b?.player?.();
    if (who?.guest) await walletSync(who.id, true);
  } catch (e) { console.warn('[wallet] guest sync failed', e); }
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
      const [result] = await send(b, tied, false, [], [act(body)]);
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
