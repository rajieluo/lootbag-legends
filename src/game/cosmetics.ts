/**
 * Stardust wallet, owned cosmetics and what is equipped (Roger, Dec 12), kept on this device.
 *
 * Other features pay in through the grant API: addStardust() and grantCosmetic(). Give them a `key`
 * (e.g. "mastery:brakka:5", "daily:2026-12-12", "run:<runId>") and repeat calls with the same key do nothing,
 * so a reward can never be paid twice.
 */
import { COSMETICS, cosmeticById, runStardust, type CosmeticDef, type CosmeticType } from '../data/cosmetics';

const KEY = 'backpack-battler:cosmetics:v1';
/** Grant keys kept to stop repeats. Run keys are the bulk; old ones can go. */
const MAX_KEYS = 400;

export interface CosmeticState {
  version: 1;
  stardust: number;
  /** Lifetime Stardust earned (for stats and tuning). */
  earned: number;
  owned: string[];
  equipped: Partial<Record<CosmeticType, string>>;
  /** Grant keys already paid. */
  keys: string[];
  /** Cosmetics owned but not yet seen in the shop (for the "new" dot). */
  unseen: string[];
}

const empty = (): CosmeticState => ({ version: 1, stardust: 0, earned: 0, owned: [], equipped: {}, keys: [], unseen: [] });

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
    if (raw) {
      const s = JSON.parse(raw) as Partial<CosmeticState>;
      if (s && s.version === 1) {
        const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
        return {
          version: 1,
          stardust: n(s.stardust),
          earned: n(s.earned),
          owned: arr(s.owned),
          equipped: s.equipped && typeof s.equipped === 'object' ? { ...s.equipped } : {},
          keys: arr(s.keys),
          unseen: arr(s.unseen),
        };
      }
    }
  } catch { /* fall through */ }
  return empty();
}

function save(s: CosmeticState) {
  s.keys = s.keys.slice(-MAX_KEYS);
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

export const stardust = () => loadCosmetics().stardust;
export const owns = (id: string) => loadCosmetics().owned.includes(id);

/**
 * Adds Stardust (n > 0). `reason` is for logs; `key` makes the grant one-time. Returns the new balance.
 */
export function addStardust(n: number, reason: string, key?: string): number {
  const s = loadCosmetics();
  const amount = Math.floor(n);
  if (amount <= 0 || !claim(s, key)) return s.stardust;
  s.stardust += amount;
  s.earned += amount;
  save(s);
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
  return true;
}

export type BuyResult = 'ok' | 'owned' | 'not-for-sale' | 'too-poor' | 'unknown';

/** Buys a cosmetic with Stardust and equips it. */
export function buy(id: string): BuyResult {
  const def = cosmeticById(id);
  if (!def) return 'unknown';
  const s = loadCosmetics();
  if (s.owned.includes(id)) return 'owned';
  if (def.price === undefined) return 'not-for-sale';
  if (s.stardust < def.price) return 'too-poor';
  s.stardust -= def.price;
  s.owned.push(id);
  s.equipped[def.type] = id;
  save(s);
  return 'ok';
}

/** Equips an owned cosmetic, or clears the slot with `equip(null, type)`. */
export function equip(id: string | null, type?: CosmeticType): boolean {
  const s = loadCosmetics();
  if (id === null) {
    if (!type) return false;
    delete s.equipped[type];
    save(s);
    return true;
  }
  const def = cosmeticById(id);
  if (!def || !s.owned.includes(id)) return false;
  s.equipped[def.type] = id;
  save(s);
  return true;
}

/** The equipped cosmetic of a kind, if it is still owned and still exists. */
export function equipped(type: CosmeticType, s = loadCosmetics()): CosmeticDef | undefined {
  const def = cosmeticById(s.equipped[type]);
  return def && def.type === type && s.owned.includes(def.id) ? def : undefined;
}

/** Clears the "new" dots once the shop has been opened. */
export function markSeen() {
  const s = loadCosmetics();
  if (!s.unseen.length) return;
  s.unseen = [];
  save(s);
}

/** Pays a finished run's Stardust once (keyed by run id). Returns the amount paid now (0 if already paid). */
export function payRun(runId: string, wins: number): number {
  const before = stardust();
  return addStardust(runStardust(wins), 'run', `run:${runId}`) - before;
}

export const allCosmetics = () => COSMETICS;
