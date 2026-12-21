/**
 * Stardust wallet, owned cosmetics and what is equipped (Roger, Dec 12), kept on this device and, for a signed-in
 * player, synced to their account (Roger, Dec 13; cloudSave.ts).
 *
 * Other features pay in through the grant API: addStardust() and grantCosmetic(). Give them a `key`
 * (e.g. "mastery:brakka:5", "daily:2026-12-12", "run:<runId>") and repeat calls with the same key do nothing,
 * so a reward can never be paid twice.
 */
import { COSMETICS, cosmeticById, cosmeticPrice, runStardust, type CosmeticDef, type CosmeticType } from '../data/cosmetics';

export const COSMETICS_KEY = 'backpack-battler:cosmetics:v1';
const KEY = COSMETICS_KEY;
/**
 * Run and daily grant keys kept to stop repeats. They are the bulk, and an old one can't come back
 * (a run or a day pays only when it ends), so old ones can go. Every other key (mastery, ...) is kept for good,
 * because mastery rewards are re-checked from XP and would pay again without their key.
 */
const MAX_KEYS = 400;
const EPHEMERAL_KEY = /^(run|daily):/;
export const DEVICE_KEY = 'backpack-battler:device:v1';

/**
 * A random id for this browser. Stardust earned and spent is counted per device, so two devices' wallets
 * can be merged by the player account (cloudSave.ts) without counting anything twice.
 */
export function deviceId(): string {
  try {
    const have = localStorage.getItem(DEVICE_KEY);
    if (have) return have;
    const id = `d${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    localStorage.setItem(DEVICE_KEY, id);
    return id;
  } catch { return 'local'; }
}

export interface CosmeticState {
  version: 1;
  /** Balance: everything earned minus everything spent, on every device (worked out from the two maps below). */
  stardust: number;
  /** Lifetime Stardust earned (for stats and tuning), on every device. */
  earned: number;
  /** Stardust earned / spent on each device (deviceId()). Only grow, so merging two copies takes the larger per device. */
  earnedBy: Record<string, number>;
  spentBy: Record<string, number>;
  /** When the equipped set last changed (ms), so the newer choice wins when two devices merge. */
  equippedAt: number;
  owned: string[];
  /** One id per kind (frame, trail, floor), and one per champion gear slot ("head:brakka", data/gear.ts). "frame:brakka": game/mastery.ts wearFrame(). */
  equipped: Record<string, string | undefined>;
  /**
   * Owned floors added to the random floor rotation (Roger, Dec 15). Used when no floor is equipped; changes
   * with the equipped set (equippedAt) when two devices merge.
   */
  floorPool: string[];
  /** Grant keys already paid. */
  keys: string[];
  /** Cosmetics owned but not yet seen in the shop (for the "new" dot). */
  unseen: string[];
}

export const emptyCosmetics = (): CosmeticState => ({ version: 1, stardust: 0, earned: 0, earnedBy: {}, spentBy: {}, equippedAt: 0, owned: [], equipped: {}, floorPool: [], keys: [], unseen: [] });

const sum = (m: Record<string, number>) => Object.values(m).reduce((a, b) => a + b, 0);
/** Fills in the balance and lifetime total from the per-device counts. */
function settle(s: CosmeticState): CosmeticState {
  s.earned = sum(s.earnedBy);
  // Two devices spending the same Stardust offline can dip below zero; later earnings pay it back.
  s.stardust = Math.max(0, s.earned - sum(s.spentBy));
  return s;
}
const counts = (v: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  if (v && typeof v === 'object') for (const [k, n] of Object.entries(v)) if (typeof n === 'number' && Number.isFinite(n) && n > 0) out[k] = Math.floor(n);
  return out;
};

/** Trims old run/daily keys, keeps every other key. */
function trimKeys(keys: string[]): string[] {
  const ephemeral = keys.filter((k) => EPHEMERAL_KEY.test(k));
  if (ephemeral.length <= MAX_KEYS) return keys;
  const drop = new Set(ephemeral.slice(0, ephemeral.length - MAX_KEYS));
  return keys.filter((k) => !drop.has(k));
}

/** A clean copy of any stored or downloaded cosmetics state (null if it isn't one). */
export function parseCosmetics(raw: unknown): CosmeticState | null {
  const s = raw as Partial<CosmeticState> | null;
  if (!s || typeof s !== 'object' || s.version !== 1) return null;
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  let earnedBy = counts(s.earnedBy), spentBy = counts(s.spentBy);
  if (!s.earnedBy) {
    // Saved before per-device counts: all of it was earned and spent on this device.
    const earned = Math.max(n(s.earned), n(s.stardust));
    const dev = deviceId();
    earnedBy = earned ? { [dev]: earned } : {};
    spentBy = earned - n(s.stardust) > 0 ? { [dev]: earned - n(s.stardust) } : {};
  }
  return settle({
    version: 1, stardust: 0, earned: 0, earnedBy, spentBy,
    equippedAt: n(s.equippedAt),
    owned: arr(s.owned),
    equipped: s.equipped && typeof s.equipped === 'object' ? { ...s.equipped } : {},
    floorPool: arr(s.floorPool),
    keys: arr(s.keys),
    unseen: arr(s.unseen),
  });
}

/**
 * Combines two copies of the wallet (this device's and the player account's) without counting anything twice:
 * per-device Stardust takes the larger count, owned cosmetics and grant keys are joined, the newer equipped set wins.
 * The "new" dots stay this device's own.
 */
export function mergeCosmetics(local: CosmeticState, remote: CosmeticState): CosmeticState {
  const max = (a: Record<string, number>, b: Record<string, number>) => {
    const out = { ...a };
    for (const [k, v] of Object.entries(b)) out[k] = Math.max(out[k] ?? 0, v);
    return out;
  };
  const owned = [...new Set([...local.owned, ...remote.owned])];
  const newer = remote.equippedAt > local.equippedAt ? remote : local;
  return settle({
    version: 1, stardust: 0, earned: 0,
    earnedBy: max(local.earnedBy, remote.earnedBy),
    spentBy: max(local.spentBy, remote.spentBy),
    equippedAt: newer.equippedAt,
    owned,
    equipped: { ...newer.equipped },
    floorPool: [...newer.floorPool],
    keys: trimKeys([...new Set([...local.keys, ...remote.keys])]),
    unseen: local.unseen.filter((id) => owned.includes(id) || cosmeticById(id)?.style === 'mastery'), // mastery frames are earned, not owned
  });
}

type Listener = (s: CosmeticState) => void;
const listeners = new Set<Listener>();
/** Called after every change (balance chips refresh themselves). Returns an unsubscribe function. */
export function onCosmeticsChange(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const arr = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

export function loadCosmetics(): CosmeticState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return parseCosmetics(JSON.parse(raw)) ?? emptyCosmetics();
  } catch { /* fall through */ }
  return emptyCosmetics();
}

/** Changes this device's wallet in one step (champion gear, lootbags and the season pass: game/wardrobe.ts). */
export function updateCosmetics(change: (s: CosmeticState) => void): CosmeticState {
  const s = loadCosmetics();
  change(s);
  save(settle(s));
  return s;
}

/** Replaces this device's wallet (the player account's sync, cloudSave.ts). */
export function storeCosmetics(s: CosmeticState) {
  save(settle(s));
}

function save(s: CosmeticState) {
  s.keys = trimKeys(s.keys);
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* no storage: nothing is kept */ }
  for (const fn of listeners) fn(s);
}

/** Marks `key` used; false if it already was. */
function claim(s: CosmeticState, key: string | undefined): boolean {
  if (!key) return true;
  if (s.keys.includes(key)) return false;
  s.keys.push(key);
  return true;
}

/** A grant made on this device, for the server wallet's queue (game/serverWallet.ts). */
export type GrantEvent = { t: 'earn'; key?: string; n: number; reason: string } | { t: 'grant'; id: string; key?: string };
let grantHook: ((e: GrantEvent) => void) | null = null;
export const setGrantHook = (fn: typeof grantHook) => { grantHook = fn; };

export const stardust = () => loadCosmetics().stardust;
export const owns = (id: string) => loadCosmetics().owned.includes(id);

/**
 * Adds Stardust (n > 0). `reason` is for logs; `key` makes the grant one-time. Returns the new balance.
 */
export function addStardust(n: number, reason: string, key?: string): number {
  const s = loadCosmetics();
  const amount = Math.floor(n);
  if (amount <= 0 || !claim(s, key)) return s.stardust;
  const dev = deviceId();
  s.earnedBy[dev] = (s.earnedBy[dev] ?? 0) + amount;
  save(settle(s));
  grantHook?.({ t: 'earn', key, n: amount, reason });
  if (typeof console !== 'undefined' && (import.meta as { env?: { DEV?: boolean } }).env?.DEV) console.debug(`[stardust] +${amount} ${reason}`);
  return s.stardust;
}

/** Gives a cosmetic for free (mastery, daily challenge). True if it is newly owned. */
export function grantCosmetic(id: string, key?: string): boolean {
  if (!cosmeticById(id)) return false;
  const s = loadCosmetics();
  if (s.owned.includes(id) || !claim(s, key)) return false;
  s.owned.push(id);
  s.unseen.push(id);
  save(s);
  grantHook?.({ t: 'grant', id, key });
  return true;
}

export type BuyResult = 'ok' | 'owned' | 'not-for-sale' | 'too-poor' | 'unknown';

/** Buys a cosmetic with Stardust and equips it. */
export function buy(id: string): BuyResult {
  const def = cosmeticById(id);
  if (!def) return 'unknown';
  const s = loadCosmetics();
  if (s.owned.includes(id)) return 'owned';
  const price = cosmeticPrice(def);
  if (price === undefined) return 'not-for-sale';
  if (s.stardust < price) return 'too-poor';
  const dev = deviceId();
  s.spentBy[dev] = (s.spentBy[dev] ?? 0) + price;
  s.owned.push(id);
  s.equipped[def.type] = id;
  // A bought floor also joins the random rotation, so taking it off later still shows it now and then.
  if (def.type === 'floor' && !s.floorPool.includes(id)) s.floorPool.push(id);
  s.equippedAt = Date.now();
  save(settle(s));
  return 'ok';
}

/** Equips an owned cosmetic, or clears the slot with `equip(null, type)`. */
export function equip(id: string | null, type?: CosmeticType): boolean {
  const s = loadCosmetics();
  if (id === null) {
    if (!type) return false;
    delete s.equipped[type];
    s.equippedAt = Date.now();
    save(s);
    return true;
  }
  const def = cosmeticById(id);
  if (!def || !s.owned.includes(id)) return false;
  s.equipped[def.type] = id;
  s.equippedAt = Date.now();
  save(s);
  return true;
}

/** The equipped cosmetic of a kind, if it is still owned and still exists. */
export function equipped(type: CosmeticType, s = loadCosmetics()): CosmeticDef | undefined {
  const def = cosmeticById(s.equipped[type]);
  return def && def.type === type && s.owned.includes(def.id) ? def : undefined;
}

/** Whether an owned floor is in the random floor rotation. */
export function inFloorPool(id: string, s = loadCosmetics()): boolean {
  return s.floorPool.includes(id) && s.owned.includes(id);
}

/** Adds an owned floor to the random floor rotation, or takes it out. False if it isn't an owned floor. */
export function setInFloorPool(id: string, on: boolean): boolean {
  const def = cosmeticById(id);
  const s = loadCosmetics();
  if (!def || def.type !== 'floor' || !s.owned.includes(id)) return false;
  s.floorPool = s.floorPool.filter((x) => x !== id);
  if (on) s.floorPool.push(id);
  s.equippedAt = Date.now();
  save(s);
  return true;
}

/** The owned floors in the random rotation, in catalog order (so a seed always maps to the same floor). */
export function pooledFloors(s = loadCosmetics()): CosmeticDef[] {
  return COSMETICS.filter((d) => d.type === 'floor' && s.floorPool.includes(d.id) && s.owned.includes(d.id));
}

/** Clears the "new" dots of the cosmetics the player has been shown (`which`, by id). */
export function markSeen(which: (id: string) => boolean = () => true) {
  const s = loadCosmetics();
  const left = s.unseen.filter((id) => !which(id));
  if (left.length === s.unseen.length) return;
  s.unseen = left;
  save(s);
}

/** Pays a finished run's Stardust once (keyed by run id). Returns the amount paid now (0 if already paid). */
export function payRun(runId: string, wins: number): number {
  const before = stardust();
  return addStardust(runStardust(wins), 'run', `run:${runId}`) - before;
}

export const allCosmetics = () => COSMETICS;
