/**
 * The server wallet's rules (Roger, Dec 21). Runs the game's own wallet and season code (game/cosmetics.ts,
 * wardrobe.ts, seasonPass.ts) over the account's server copy, so a price, a lootbag roll or a pass reward is worked
 * out by the same code on the server as on a device, with the server's clock and dice.
 *
 * What a player earned is never taken from the player: runs arrive already played again (referee.ts), and ghost wins
 * are the database's own count.
 *
 * That code keeps its state in localStorage, so applyActions lends it a storage holding the account's document for
 * the length of one call. Everything in here is synchronous: nothing else can run in between.
 */
import { cosmeticById, runStardust } from '../data/cosmetics';
import { CHAMPIONS } from '../data/champions';
import { gearById, wornGear } from '../data/gear';
import { masteryFramesOf } from '../data/masteryCosmetics';
import { isReleased } from '../data/release';
import { BONUS_DUST, seasonAt, seasonByN } from '../data/seasons';
import { COSMETICS_KEY, DEVICE_KEY, addStardust, buy, emptyCosmetics, loadCosmetics, parseCosmetics, storeCosmetics, updateCosmetics } from '../game/cosmetics';
import { dayKey } from '../game/daily';
import { dailyRewardKey, dailyStardust } from '../game/dailyStore';
import { dayStardust, ghostRewardKey } from '../game/ghostResults';
import { LEVEL_XP, MASTERY_KEY, MAX_LEVEL, XP_PER_STAR, levelOf, loadMastery, parseMastery, payMasteryRewards, recordMasteryRun, rewardFor } from '../game/mastery';
import { START_LIVES, WINS_TO_WIN } from '../game/run';
import type { PastRun } from '../game/runHistory';
import { SEASON_KEY, claimSeason, loadSeasonSave, mergeSeason, parseSeasonSave, seasonEnded, seasonFinished, seasonFought, seasonNow, seasonView, storeSeasonSave } from '../game/seasonPass';
import { buyGear, openBag } from '../game/wardrobe';
import type { Action, Reply, RunFacts, ServerDoc } from '../game/walletActions';
import { DAILY_GRACE_DAYS, type Verdict } from './referee';
import { TICKET_MS } from './tickets';

/** Stardust, XP and season points earned on the server are counted under this name. */
export const SERVER = 'server';
export const MAX_ACTIONS = 300;
const MAX_APPLIED = 400;
/** Paid runs per player and UTC day: more than anyone plays by hand (about 7 hours), so only a script meets it. */
export const MAX_RUNS_A_DAY = 40;
/** Paid "Beat my profile" runs per day: the challenged profile picks its own opponents, so it could be made easy. */
export const MAX_CHALLENGES_A_DAY = 3;
/** Guests one account can take in, ever. */
export const MAX_JOINS = 10;
/** Recent run keys an account may hold when a guest joins: under the wallet's own limit, with room for two weeks more. */
const MAX_JOINED_KEYS = 1400;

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

/** What was on record for a player when the server took over (supabase/migrations/0011_checked_runs.sql). Never written again. */
export interface Legacy {
  /** Their account save, for accounts. */
  save?: unknown;
  /** What they had equipped. */
  worn?: unknown;
  /** Their finished runs. */
  runs?: { champion: string; wins: number; lives: number | null; day: string | null; at: string }[];
}

/** Everything applyActions needs from outside, worked out beforehand (walletFunction.ts). */
export interface Checked {
  dice?: () => number;
  now?: number;
  /** A guest: earns, but can't spend (cosmetics need an account). */
  guest?: boolean;
  legacy?: Legacy | null;
  /** Verdicts on `run` actions, by action id. */
  runs?: Map<string, Verdict>;
  /** Guests' progress for `join` actions, by action id. */
  joins?: Map<string, { uid: string; doc: ServerDoc } | null>;
  /** Ghost wins per finished UTC day, and whose, for `ghosts`. */
  ghosts?: { ownerId: string; days: { day: string; wins: number }[] };
}

const masteryItem = (xp: Record<string, number>) => JSON.stringify({ version: 1, xp, xpBy: { [SERVER]: xp }, counted: [] });
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Pays a finished run: Stardust, season points and missions, mastery, and the daily's own reward. */
function payFinished(r: Pick<RunFacts, 'runId' | 'championId' | 'wins' | 'lives' | 'daily'>, key: string) {
  addStardust(runStardust(r.wins), 'run', r.daily ? undefined : key);
  seasonFinished(r);
  recordMasteryRun({ runId: r.runId, championId: r.championId, wins: r.wins, lives: r.lives } as PastRun);
  payMasteryRewards();
  if (r.daily) addStardust(dailyStardust(r), 'daily', dailyRewardKey(r.daily));
}

/**
 * The player's first visit since the server checks runs: mastery starts from the save as it was, and a player who had
 * no server wallet gets one from what was on record. What their device says now is never asked.
 */
function takeOver(doc: ServerDoc, isNew: boolean, legacy: Legacy | null | undefined) {
  const save = legacy?.save as { cosmetics?: unknown; mastery?: unknown; season?: unknown } | undefined;
  const xp: Record<string, number> = {};
  // Levels already paid were reached.
  for (const k of loadCosmetics().keys) {
    const [kind, champ, step] = k.split(':');
    const n = whole(Number(step));
    if (kind === 'mastery' && champ in CHAMPIONS && n > 1 && n < 200) {
      xp[champ] = Math.max(xp[champ] ?? 0, n <= MAX_LEVEL ? LEVEL_XP[n] : LEVEL_XP[MAX_LEVEL] + (n - MAX_LEVEL) * XP_PER_STAR);
    }
  }
  for (const [champ, n] of Object.entries(parseMastery(save?.mastery)?.xp ?? {})) if (champ in CHAMPIONS) xp[champ] = Math.max(xp[champ] ?? 0, n);
  localStorage.setItem(MASTERY_KEY, masteryItem(xp));
  const theirs = isNew ? parseCosmetics(save?.cosmetics) : null;
  if (theirs) {
    storeCosmetics({ ...emptyCosmetics(), earnedBy: theirs.earnedBy, spentBy: theirs.spentBy, owned: theirs.owned.filter(exists), keys: theirs.keys.filter((k) => text(k, 120)) });
    const pass = parseSeasonSave(save?.season);
    // The premium track is never taken from a device: only the server gives it (payments).
    if (pass) storeSeasonSave({ ...pass, season: pass.season && { ...pass.season, prem: [] }, passes: [] });
  } else if (isNew && legacy) {
    const worn = legacy.worn && typeof legacy.worn === 'object' ? Object.values(legacy.worn) : [];
    updateCosmetics((w) => { w.owned = [...new Set(worn.filter((id): id is string => text(id) && exists(id)))]; });
    const season = seasonAt(seasonNow());
    for (const [i, r] of (Array.isArray(legacy.runs) ? legacy.runs : []).entries()) {
      if (!text(r?.champion) || !(r.champion in CHAMPIONS)) continue;
      const wins = Math.min(WINS_TO_WIN, whole(r.wins)), lives = Math.min(START_LIVES, whole(r.lives));
      const facts = { runId: `old-${i}`, championId: r.champion, wins, lives, ...(isDay(r.day) ? { daily: r.day } : {}) };
      const inSeason = !!season && Date.parse(r.at) / 1000 >= season.starts;
      if (inSeason) {
        for (let k = 0; k < wins; k++) seasonFought(facts, true);
        for (let k = lives; k < START_LIVES; k++) seasonFought(facts, false);
        seasonFinished(facts);
      }
      addStardust(runStardust(wins), 'run');
      if (facts.daily) addStardust(dailyStardust(facts), 'daily', dailyRewardKey(facts.daily));
      recordMasteryRun({ runId: facts.runId, championId: r.champion, wins, lives } as PastRun);
    }
  }
  payMasteryRewards();
  doc.xp = {}; // kept from here on; read back at the end of applyActions
}

const isRunKey = /^run:([0-9a-z]+)-/;
/** Drops run and daily keys whose run can't be sent in any more, so they never crowd out ones that can. */
function dropOldKeys(now: number) {
  const s = loadCosmetics();
  const keep = s.keys.filter((k) => {
    const m = isRunKey.exec(k);
    if (m) return now - parseInt(m[1], 36) < TICKET_MS + 86_400_000;
    return !k.startsWith('daily:') || k.slice(6) >= dayKey(now - 2 * DAILY_GRACE_DAYS * 86_400_000);
  });
  if (keep.length !== s.keys.length) storeCosmetics({ ...s, keys: keep });
}

/** What a one-time reward key paid (the most it can have). */
function keyWorth(key: string): number {
  const [kind, a, b, c] = key.split(':');
  if (kind === 'mastery') return rewardFor(a, whole(Number(b))).stardust;
  if (kind === 'daily') return dailyStardust({ wins: WINS_TO_WIN });
  if (kind === 'season' && b === 'bonus') return BONUS_DUST;
  if (kind === 'season' && b === 'free') return seasonByN(Number(a))?.free[Number(c)]?.dust ?? 0;
  return 0;
}

/** Brings a guest's progress into this account, once. Rewards both had already earned count once. */
function joinGuest(doc: ServerDoc, g: { uid: string; doc: ServerDoc }): null | { refused: string } | 'later' {
  if (doc.from?.includes(g.uid)) return null;
  const mine = loadCosmetics(), c = g.doc.cosmetics;
  const runKeys = [...mine.keys, ...c.keys].filter((k) => isRunKey.test(k)).length;
  if (runKeys > MAX_JOINED_KEYS) return 'later';
  if ((doc.from?.length ?? 0) >= MAX_JOINS) return { refused: 'too many guests' };
  const name = `guest:${g.uid.slice(0, 8)}`;
  const total = (m: Record<string, number>) => Object.values(m).reduce((a, b) => a + b, 0);
  const twice = c.keys.filter((k) => mine.keys.includes(k)).reduce((n, k) => n + keyWorth(k), 0);
  storeCosmetics({
    ...mine,
    earnedBy: { ...mine.earnedBy, [name]: Math.max(0, total(c.earnedBy) - twice) },
    spentBy: { ...mine.spentBy, [name]: total(c.spentBy) },
    owned: [...new Set([...mine.owned, ...c.owned])],
    keys: [...new Set([...mine.keys, ...c.keys])],
  });
  const pass = parseSeasonSave(g.doc.season);
  if (pass) storeSeasonSave(mergeSeason(loadSeasonSave(), { ...pass, passes: [], season: pass.season && { ...pass.season, prem: [], ptsBy: { [name]: total(pass.season.ptsBy) } } }));
  const xp = { ...loadMastery().xp };
  for (const [champ, n] of Object.entries(g.doc.xp ?? {})) xp[champ] = (xp[champ] ?? 0) + n;
  localStorage.setItem(MASTERY_KEY, masteryItem(xp));
  payMasteryRewards();
  doc.from = [...(doc.from ?? []), g.uid];
  return null;
}

function payRun(doc: ServerDoc, v: Verdict | undefined, now: number): unknown {
  if (!v) return 'later';
  if (typeof v === 'string' || 'refused' in v) return v;
  // A daily counts once however often it is played; any other run once by its ticket.
  const key = v.daily ? dailyRewardKey(v.daily) : `run:${v.runId}`;
  if (loadCosmetics().keys.includes(key)) return null;
  if (v.daily && !v.over) return { refused: 'daily not finished' };
  const day = dayKey(now);
  const { runs, challenges = 0 } = doc.today?.day === day ? doc.today : { runs: 0 };
  if (runs >= MAX_RUNS_A_DAY || (v.challenge && challenges >= MAX_CHALLENGES_A_DAY)) return { refused: 'daily limit' };
  doc.today = { day, runs: runs + 1, challenges: challenges + (v.challenge ? 1 : 0) };
  let wins = 0;
  for (const f of v.fights) {
    if (f.won) wins++;
    seasonFought({ ...v, wins }, f.won);
  }
  if (v.over) {
    payFinished(v, key);
  } else updateCosmetics((w) => { w.keys.push(key); });
  return null;
}

/** What the player may show others: owned pieces, and mastery frames they have reached. */
export function checkWorn(worn: unknown, owned: string[], xp: Record<string, number>): Record<string, string> {
  const out: Record<string, string> = {};
  if (!worn || typeof worn !== 'object') return out;
  const w = worn as Record<string, unknown>;
  for (const type of ['trail', 'frame'] as const) {
    const def = text(w[type]) ? cosmeticById(w[type] as string) : undefined;
    if (def?.type === type && owned.includes(def.id)) out[type] = def.id;
  }
  for (const champ of Object.keys(CHAMPIONS)) {
    const f = w[`frame:${champ}`];
    if (f === 'none') out[`frame:${champ}`] = f;
    else if (text(f)) {
      const def = masteryFramesOf(champ).find((d) => d.id === f);
      if (def && levelOf(xp[champ] ?? 0).level >= def.level) out[`frame:${champ}`] = def.id;
    }
    for (const g of wornGear(w as Record<string, string>, owned, champ)) out[`${g.type}:${champ}`] = g.id;
  }
  return out;
}

function apply(doc: ServerDoc, a: Action, cx: Checked): unknown {
  if (cx.guest && (a.t === 'buy' || a.t === 'bag' || a.t === 'claim' || a.t === 'join')) return 'refused';
  switch (a.t) {
    case 'run': return payRun(doc, cx.runs?.get(a.id), cx.now ?? Date.now());
    case 'join': {
      const g = cx.joins?.get(a.id);
      return g ? joinGuest(doc, g) : 'refused';
    }
    case 'ghosts': {
      const g = cx.ghosts;
      for (const d of g?.days ?? []) if (isDay(d.day)) addStardust(dayStardust(whole(d.wins)), 'ghost wins', ghostRewardKey(g!.ownerId, d.day));
      return null;
    }
    // Answered by walletFunction.ts.
    case 'wear': case 'tickets': return null;
    case 'buy':
      if (!text(a.item)) return 'unknown';
      return gearById(a.item) ? buyGear(a.item) : buy(a.item);
    case 'bag': {
      if (!text(a.bag)) return 'unknown';
      const champs = new Set(Array.isArray(a.champs) ? a.champs.filter((c) => text(c) && isReleased(c)) : []);
      return openBag(a.bag, (cx.dice ?? Math.random)(), (c) => champs.has(c));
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
  return {
    v: 1, cosmetics, season: d.season ?? null, devices: list(d.devices), applied: list(d.applied),
    ...(d.xp && typeof d.xp === 'object' ? { xp: d.xp } : {}), ...(d.today ? { today: d.today } : {}), ...(d.from ? { from: list(d.from) } : {}), ...(d.moved ? { moved: d.moved } : {}),
  };
}

/**
 * Applies a player's actions to their account's document (null: a new account) and returns the new document and
 * the reply. `cx` holds what the function checked first.
 */
export function applyActions(before: ServerDoc | null, actions: unknown, cx: Checked = {}): { doc: ServerDoc; reply: Reply } {
  const doc: ServerDoc = before ? { ...before, devices: [...before.devices], applied: [...before.applied] } : emptyDoc();
  const items = new Map<string, string>([[DEVICE_KEY, SERVER], [COSMETICS_KEY, JSON.stringify(doc.cosmetics)], [MASTERY_KEY, masteryItem(doc.xp ?? {})]]);
  if (doc.season) items.set(SEASON_KEY, JSON.stringify(doc.season));
  const list = Array.isArray(actions) ? actions.slice(0, MAX_ACTIONS) : [];
  return withStorage(items, () => {
    if (!doc.xp) takeOver(doc, !before, cx.legacy);
    dropOldKeys(cx.now ?? Date.now());
    seasonView(); // brings the pass up to the server's clock (starts a season, closes one out)
    const results = list.map((raw: Action) => {
      if (!raw || typeof raw !== 'object' || !text(raw.id)) return 'refused';
      if (doc.applied.includes(raw.id)) return null;
      let result: unknown;
      try { result = apply(doc, raw, cx) ?? null; } catch { result = 'refused'; }
      // An action to send again is not done yet.
      if (result !== 'later' && result !== 'busy') doc.applied.push(raw.id);
      return result;
    });
    doc.applied = doc.applied.slice(-MAX_APPLIED);
    const c = loadCosmetics(), xp = doc.xp = loadMastery().xp;
    doc.cosmetics = { ...c, equipped: {}, floorPool: [], unseen: [], equippedAt: 0 };
    const ended = seasonEnded();
    doc.season = JSON.parse(items.get(SEASON_KEY) ?? 'null');
    return { doc, reply: { v: 2, earnedBy: c.earnedBy, spentBy: c.spentBy, owned: c.owned, keys: c.keys, xp, season: loadSeasonSave(), ended, results } };
  });
}
