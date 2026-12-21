/**
 * The server wallet's rules (Roger, Dec 21). Runs the game's own wallet and season code (game/cosmetics.ts,
 * wardrobe.ts, seasonPass.ts) over the account's server copy, so a price, a lootbag roll or a pass reward is worked
 * out by the same code on the server as on a device, with the server's clock and dice.
 *
 * That code keeps its state in localStorage, so applyActions lends it a storage holding the account's document for
 * the length of one call. Everything in here is synchronous: nothing else can run in between.
 */
import { cosmeticById, runStardust } from '../data/cosmetics';
import { CHAMPIONS } from '../data/champions';
import { gearById } from '../data/gear';
import { isReleased } from '../data/release';
import { COSMETICS_KEY, DEVICE_KEY, addStardust, buy, emptyCosmetics, grantCosmetic, loadCosmetics, parseCosmetics, storeCosmetics } from '../game/cosmetics';
import { SEASON_KEY, claimSeason, loadSeasonSave, mergeSeason, parseSeasonSave, seasonEnded, seasonFinished, seasonFought, seasonView, storeSeasonSave } from '../game/seasonPass';
import { buyGear, openBag } from '../game/wardrobe';
import type { Action, Reply, RunFacts, ServerDoc } from '../game/walletActions';

/** Stardust and season points earned on the server are counted under this name, next to the devices imported. */
export const SERVER = 'server';
export const MAX_ACTIONS = 300;
const MAX_APPLIED = 400;
/** The most one unchecked grant may pay (the largest real ones are mastery levels). */
const MAX_EARN = 500;
const MAX_WINS = 10;

const text = (v: unknown, max = 80): v is string => typeof v === 'string' && v.length > 0 && v.length <= max;
const whole = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const exists = (id: string) => !!cosmeticById(id) || !!gearById(id);

function withStorage<T>(items: Map<string, string>, fn: () => T): T {
  const g = globalThis as { localStorage?: unknown };
  const before = Object.getOwnPropertyDescriptor(g, 'localStorage');
  const storage = {
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => void items.set(k, String(v)),
    removeItem: (k: string) => void items.delete(k),
  };
  Object.defineProperty(g, 'localStorage', { value: storage, configurable: true, writable: true });
  try { return fn(); } finally {
    if (before) Object.defineProperty(g, 'localStorage', before);
    else delete g.localStorage;
  }
}

function runFacts(v: unknown): RunFacts | null {
  const r = v as Partial<RunFacts> | null;
  if (!r || typeof r !== 'object' || !text(r.runId) || !text(r.championId) || !(r.championId in CHAMPIONS)) return null;
  return { runId: r.runId, championId: r.championId, wins: Math.min(MAX_WINS, whole(r.wins)), daily: r.daily === true };
}

/** A device's own counts join the account once; what it owns and has done joins every time (that never adds up). */
function importDevice(doc: ServerDoc, a: Extract<Action, { t: 'import' }>) {
  const theirs = parseCosmetics(a.cosmetics), pass = parseSeasonSave(a.season);
  if (!text(a.device) || !theirs) return 'refused';
  const known = new Set([...doc.devices, SERVER]);
  const fresh = (m: Record<string, number>) => Object.fromEntries(Object.entries(m).filter(([dev]) => text(dev) && !known.has(dev)));
  const mine = loadCosmetics();
  const earnedBy = { ...mine.earnedBy, ...fresh(theirs.earnedBy) }, spentBy = { ...mine.spentBy, ...fresh(theirs.spentBy) };
  storeCosmetics({
    ...mine, earnedBy, spentBy,
    owned: [...new Set([...mine.owned, ...theirs.owned.filter(exists)])],
    keys: [...new Set([...mine.keys, ...theirs.keys.filter((k) => text(k, 120))])],
  });
  const seen = [a.device, ...Object.keys(theirs.earnedBy), ...Object.keys(theirs.spentBy)];
  if (pass) {
    // The premium track is never taken from a device: only the server gives it (payments).
    const st = pass.season && { ...pass.season, ptsBy: fresh(pass.season.ptsBy), prem: [] };
    seen.push(...Object.keys(pass.season?.ptsBy ?? {}));
    storeSeasonSave(mergeSeason(loadSeasonSave(), { ...pass, season: st, passes: [] }));
  }
  for (const dev of seen) if (text(dev) && !doc.devices.includes(dev)) doc.devices.push(dev);
  return null;
}

function apply(doc: ServerDoc, a: Action, dice: () => number): unknown {
  switch (a.t) {
    case 'import': return importDevice(doc, a);
    case 'earn': {
      // Pass rewards are paid by the server's own pass, and a run pays what its wins are worth at most.
      if (!text(a.key, 120) || a.key.startsWith('season:')) return 'refused';
      const cap = a.key.startsWith('run:') ? runStardust(MAX_WINS) : MAX_EARN;
      const n = Math.min(cap, whole(a.n));
      if (!n) return 'refused';
      addStardust(n, text(a.reason) ? a.reason : 'earn', a.key);
      return null;
    }
    case 'grant':
      if (!text(a.item) || !text(a.key, 120) || !cosmeticById(a.item)) return 'refused';
      grantCosmetic(a.item, a.key);
      return null;
    case 'fought': {
      const run = runFacts(a.run);
      if (!run) return 'refused';
      seasonFought(run, a.won === true);
      return null;
    }
    case 'finished': {
      const run = runFacts(a.run);
      if (!run) return 'refused';
      seasonFinished(run);
      return null;
    }
    case 'buy':
      if (!text(a.item)) return 'unknown';
      return gearById(a.item) ? buyGear(a.item) : buy(a.item);
    case 'bag': {
      if (!text(a.bag)) return 'unknown';
      const champs = new Set(Array.isArray(a.champs) ? a.champs.filter((c) => text(c) && isReleased(c)) : []);
      return openBag(a.bag, dice(), (c) => champs.has(c));
    }
    case 'claim': {
      const tier = a.tier === undefined ? undefined : whole(a.tier);
      const track = a.track === 'free' || a.track === 'prem' ? a.track : undefined;
      return claimSeason(tier, track);
    }
    default: return 'refused';
  }
}

export const emptyDoc = (): ServerDoc => ({ v: 1, cosmetics: emptyCosmetics(), season: null, devices: [], applied: [] });

export function parseDoc(raw: unknown): ServerDoc | null {
  const d = raw as Partial<ServerDoc> | null;
  const cosmetics = d && typeof d === 'object' && d.v === 1 ? parseCosmetics(d.cosmetics) : null;
  if (!d || !cosmetics) return null;
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  return { v: 1, cosmetics, season: d.season ?? null, devices: list(d.devices), applied: list(d.applied) };
}

/**
 * Applies a player's actions to their account's document (null: a new account) and returns the new document and
 * the reply. `dice` rolls lootbags: a random number from 0 up to 1.
 */
export function applyActions(before: ServerDoc | null, actions: unknown, dice: () => number = Math.random): { doc: ServerDoc; reply: Reply } {
  const doc: ServerDoc = before ? { ...before, devices: [...before.devices], applied: [...before.applied] } : emptyDoc();
  const items = new Map<string, string>([[DEVICE_KEY, SERVER], [COSMETICS_KEY, JSON.stringify(doc.cosmetics)]]);
  if (doc.season) items.set(SEASON_KEY, JSON.stringify(doc.season));
  const list = Array.isArray(actions) ? actions.slice(0, MAX_ACTIONS) : [];
  return withStorage(items, () => {
    seasonView(); // brings the pass up to the server's clock (starts a season, closes one out)
    const results = list.map((raw: Action) => {
      if (!raw || typeof raw !== 'object' || !text(raw.id)) return 'refused';
      if (doc.applied.includes(raw.id)) return null;
      doc.applied.push(raw.id);
      try { return apply(doc, raw, dice) ?? null; } catch { return 'refused'; }
    });
    doc.applied = doc.applied.slice(-MAX_APPLIED);
    const c = loadCosmetics();
    doc.cosmetics = { ...c, equipped: {}, floorPool: [], unseen: [], equippedAt: 0 };
    const ended = seasonEnded();
    doc.season = JSON.parse(items.get(SEASON_KEY) ?? 'null');
    return { doc, reply: { earnedBy: c.earnedBy, spentBy: c.spentBy, owned: c.owned, keys: c.keys, season: loadSeasonSave(), ended, results } };
  });
}
