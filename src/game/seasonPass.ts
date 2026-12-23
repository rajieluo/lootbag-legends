/**
 * The season pass on this device (a port of the Roblox version's server SeasonPass): season points from play, the
 * weekly missions, and the two reward tracks. Nothing here changes a fight.
 *
 * Kept on this device and, for a signed-in player, synced to their account with the wallet (cloudSave.ts). So that
 * two devices can be merged without counting anything twice: points from play are counted per device (the larger
 * count wins), mission points are worked out from the missions done, and every Stardust reward is paid under a
 * one-time key in the wallet.
 *
 * The premium track is not sold on the web yet (payments come later), so `premium` stays false, and the screens leave
 * the track out while PREMIUM_TRACK (data/seasons.ts) is off.
 */
import { BONUS_DUST, POINTS, TIERS, bonusSteps, seasonAt, seasonByN, seasonWeek, tierOf, upcomingSeason, type MissionKind, type Reward, type Season } from '../data/seasons';
import { addStardust, deviceId } from './cosmetics';
import { grantPiece } from './wardrobe';

export const SEASON_KEY = 'backpack-battler:season';
const KEY = SEASON_KEY;
const MAX_RUN_KEYS = 40;

export interface PassState {
  n: number;
  /** All season points: play on every device plus the missions done (worked out from the two below). */
  pts: number;
  /** Points from play (runs, wins, dailies) on each device (deviceId()). Only grow. */
  ptsBy: Record<string, number>;
  /** Tiers claimed on each track. */
  free: number[];
  prem: number[];
  /** Progress on missions still open, by mission id. */
  m: Record<string, number>;
  done: Record<string, true>;
  /** Champions a run was finished with this season. */
  champs: Record<string, true>;
  runs: number;
  /** Bonus Stardust steps already paid past the last tier. */
  bonus: number;
  seen: boolean;
}
export type Got = { dust: number; id?: undefined } | { id: string; dust?: undefined };
export interface SeasonEnded { n: number; name: string; tier: number; got: Got[] }
interface Store {
  v: 1;
  season: PassState | null;
  /** Seasons whose premium track this player owns. */
  passes: number[];
  /** The last season's close-out, until the player has seen it. */
  ended: SeasonEnded | null;
  /** Runs already counted (so a run's end is never paid twice). */
  runKeys: string[];
  /** The last season closed out, so an older copy from another device can't bring it back. */
  closed: number;
}
/** What goes to the player account: everything but this device's "new" dot and close-out popup. */
export interface SeasonSave { v: 1; season: PassState | null; passes: number[]; runKeys: string[]; closed: number }

let offset = 0;
/** The clock every season rule reads (Unix seconds). Tests move it with setSeasonClock. */
export const seasonNow = () => Math.floor(Date.now() / 1000) + offset;
/** Moves the season clock so that it reads `now` (tests, and the dev page). */
export const setSeasonClock = (now: number | null) => { offset = now === null ? 0 : now - Math.floor(Date.now() / 1000); };

const fresh = (n: number): PassState => ({ n, pts: 0, ptsBy: {}, free: [], prem: [], m: {}, done: {}, champs: {}, runs: 0, bonus: 0, seen: false });
const whole = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

/** A clean copy of stored pass progress (null if it isn't one, or its season no longer exists). */
export function parsePass(data: unknown): PassState | null {
  const d = data as Partial<PassState> | null;
  if (!d || typeof d !== 'object' || typeof d.n !== 'number' || !seasonByN(d.n)) return null;
  const st = fresh(d.n);
  for (const [dev, v] of Object.entries(d.ptsBy && typeof d.ptsBy === 'object' ? d.ptsBy : {})) if (whole(v) > 0) st.ptsBy[dev] = whole(v);
  st.runs = whole(d.runs);
  st.bonus = whole(d.bonus);
  st.seen = d.seen === true;
  for (const key of ['free', 'prem'] as const) {
    for (const tier of Array.isArray(d[key]) ? d[key]! : []) {
      const t = whole(tier);
      if (t >= 1 && t <= TIERS && !st[key].includes(t)) st[key].push(t);
    }
  }
  for (const [id, v] of Object.entries(d.m && typeof d.m === 'object' ? d.m : {})) if (whole(v) > 0) st.m[id] = whole(v);
  for (const key of ['done', 'champs'] as const) {
    for (const [id, v] of Object.entries(d[key] && typeof d[key] === 'object' ? d[key]! : {})) if (v === true) st[key][id] = true;
  }
  if (!d.ptsBy && whole(d.pts) > missionPts(st)) st.ptsBy[deviceId()] = whole(d.pts) - missionPts(st); // saved before per-device counts
  st.pts = total(st);
  return st;
}

/** Points from the missions done. */
function missionPts(st: PassState): number {
  let pts = 0;
  for (const m of seasonByN(st.n)?.missions ?? []) if (st.done[m.id]) pts += m.pts;
  return pts;
}
const total = (st: PassState) => Object.values(st.ptsBy).reduce((a, b) => a + b, 0) + missionPts(st);

const numbers = (v: unknown) => (Array.isArray(v) ? v.filter((n): n is number => typeof n === 'number' && !!seasonByN(n)) : []);
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((k): k is string => typeof k === 'string') : []);

/** A clean copy of a stored or downloaded season save (null if it isn't one). */
export function parseSeasonSave(data: unknown): SeasonSave | null {
  const d = data as Partial<SeasonSave> | null;
  if (!d || typeof d !== 'object' || d.v !== 1) return null;
  const closed = whole(d.closed), season = parsePass(d.season);
  return { v: 1, season: season && season.n > closed ? season : null, passes: numbers(d.passes), runKeys: strings(d.runKeys), closed };
}
export const emptySeason = (): SeasonSave => ({ v: 1, season: null, passes: [], runKeys: [], closed: 0 });

/**
 * Combines two copies of the pass (this device's and the player account's) without counting anything twice. A newer
 * season replaces an older one, and a season one copy has closed out stays closed. The "new" dot stays this device's.
 */
export function mergeSeason(local: SeasonSave, remote: SeasonSave): SeasonSave {
  const closed = Math.max(local.closed, remote.closed);
  const a = local.season && local.season.n > closed ? local.season : null;
  const b = remote.season && remote.season.n > closed ? remote.season : null;
  let season: PassState | null;
  if (!a || !b || a.n !== b.n) season = !b || (a && a.n > b.n) ? a : { ...b, seen: false };
  else {
    season = fresh(a.n);
    for (const side of [a, b]) {
      for (const [dev, v] of Object.entries(side.ptsBy)) season.ptsBy[dev] = Math.max(season.ptsBy[dev] ?? 0, v);
      for (const key of ['free', 'prem'] as const) for (const t of side[key]) if (!season[key].includes(t)) season[key].push(t);
      Object.assign(season.done, side.done);
      Object.assign(season.champs, side.champs);
      season.runs = Math.max(season.runs, side.runs);
      season.bonus = Math.max(season.bonus, side.bonus);
    }
    // Progress on an open mission: the further copy (play on two devices at once can fall behind, never run ahead).
    for (const side of [a, b]) for (const [id, v] of Object.entries(side.m)) if (!season.done[id]) season.m[id] = Math.max(season.m[id] ?? 0, v);
    season.seen = a.seen;
    season.pts = total(season);
  }
  return {
    v: 1, season, closed,
    passes: [...new Set([...local.passes, ...remote.passes])],
    runKeys: [...new Set([...remote.runKeys, ...local.runKeys])].slice(-MAX_RUN_KEYS),
  };
}

type Listener = () => void;
const listeners = new Set<Listener>();
/** Called after every change to the pass (the account sync uploads it). Returns an unsubscribe function. */
export function onSeasonChange(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** This device's pass, as the player account keeps it. */
export function loadSeasonSave(): SeasonSave {
  const { season, passes, runKeys, closed } = load();
  return { v: 1, season: season && { ...season, seen: false }, passes, runKeys, closed };
}
/**
 * Replaces this device's pass (the player account's sync, cloudSave.ts), then pays anything the new total has
 * reached. `keepPopup` false also drops a close-out popup that belonged to another account.
 */
export function storeSeasonSave(s: SeasonSave, keepPopup = true, ended?: SeasonEnded) {
  const old = load();
  const seen = !!s.season && old.season?.n === s.season.n && old.season.seen;
  const store: Store = { ...s, season: s.season && { ...s.season, seen }, ended: ended ?? (keepPopup ? old.ended : null) };
  if (store.season) payBonus(store.season);
  save(store);
  settle();
}

function load(): Store {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Store> | null;
    if (raw && raw.v === 1) {
      const parsed = parseSeasonSave(raw);
      if (parsed) {
        if (parsed.season) parsed.season.seen = (raw.season as Partial<PassState> | null)?.seen === true;
        return { ...parsed, ended: raw.ended && typeof raw.ended === 'object' ? raw.ended : null };
      }
    }
  } catch { /* fall through */ }
  return { ...emptySeason(), ended: null };
}
function save(s: Store) {
  s.runKeys = s.runKeys.slice(-MAX_RUN_KEYS);
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* no storage: nothing is kept */ }
  for (const fn of listeners) fn();
}

const premium = (s: Store, n: number) => s.passes.includes(n);

/** Pays a reward. Stardust goes in under a one-time key, so a tier claimed on two devices pays once they have synced. */
function grant(reward: Reward, got: Got[], key: string) {
  if (reward.dust) {
    addStardust(reward.dust, 'season pass', key);
    got.push({ dust: reward.dust });
  } else if (reward.id && grantPiece(reward.id)) got.push({ id: reward.id });
}

/** Claims everything waiting (or one tier of one track). */
function claimRewards(store: Store, s: Season, st: PassState, onlyTier?: number, onlyTrack?: 'free' | 'prem'): Got[] {
  const got: Got[] = [];
  const reached = tierOf(st.pts);
  for (let tier = 1; tier <= reached; tier++) {
    if (onlyTier && tier !== onlyTier) continue;
    if (s.free[tier] && onlyTrack !== 'prem' && !st.free.includes(tier)) {
      st.free.push(tier);
      grant(s.free[tier], got, `season:${s.n}:free:${tier}`);
    }
    if (s.premium[tier] && premium(store, s.n) && onlyTrack !== 'free' && !st.prem.includes(tier)) {
      st.prem.push(tier);
      grant(s.premium[tier], got, `season:${s.n}:prem:${tier}`);
    }
  }
  return got;
}

/**
 * Brings the stored pass up to the clock: starts the running season's pass, and closes out one that has ended (its
 * unclaimed rewards are paid, and the end reward goes to anyone who finished a run in it). Returns the store.
 */
function settle(): Store {
  const store = load();
  const now = seasonNow();
  const s = seasonAt(now);
  let st = store.season;
  let changed = false;
  if (st && (!s || s.n !== st.n)) {
    const old = seasonByN(st.n);
    if (old && now >= old.ends) {
      const got = claimRewards(store, old, st);
      if (old.endReward && st.runs > 0) grant({ id: old.endReward }, got, `season:${old.n}:end`);
      store.ended = { n: old.n, name: old.name, tier: tierOf(st.pts), got };
      store.season = st = null;
      store.closed = Math.max(store.closed, old.n);
      changed = true;
    } else if (old) return store; // the clock is before that season: leave it alone
  }
  if (s && !st) {
    store.season = fresh(s.n);
    changed = true;
  }
  if (changed) save(store);
  return store;
}

/** Bonus Stardust for every step past the last tier, each paid once. */
function payBonus(st: PassState) {
  const steps = bonusSteps(st.pts);
  while (st.bonus < steps) {
    st.bonus++;
    addStardust(BONUS_DUST, 'season bonus', `season:${st.n}:bonus:${st.bonus}`);
  }
}

/** Adds points from play on this device, and counts the total again (missions just done included). */
function addPoints(st: PassState, play: number) {
  if (play > 0) {
    const dev = deviceId();
    st.ptsBy[dev] = (st.ptsBy[dev] ?? 0) + play;
  }
  st.pts = total(st);
  payBonus(st);
}

/** Counts an event toward every open mission of its kind; returns the points of the missions it finished. */
function event(s: Season, st: PassState, kind: MissionKind, amount: number, wins: number, log: string[]): number {
  const { week } = seasonWeek(s, seasonNow());
  let paid = 0;
  for (const m of s.missions) {
    if (m.kind !== kind || m.week > week || st.done[m.id]) continue;
    let have: number;
    if (kind === 'champs') have = Object.keys(st.champs).length;
    else {
      if (kind === 'bigrun' && wins < (m.min ?? 0)) continue;
      have = (st.m[m.id] ?? 0) + amount;
      st.m[m.id] = have;
    }
    if (have >= m.goal) {
      st.done[m.id] = true;
      delete st.m[m.id];
      paid += m.pts;
      log.push(m.text);
    }
  }
  return paid;
}

interface RunLike { runId: string; championId: string; wins: number; tutorial?: unknown; daily?: unknown }
/** Play counted on this device, for the server wallet's queue (game/serverWallet.ts). */
export type SeasonEvent = { t: 'fought' | 'finished'; run: { runId: string; championId: string; wins: number; daily: boolean }; won?: boolean };
let seasonHook: ((e: SeasonEvent) => void) | null = null;
export const setSeasonHook = (fn: typeof seasonHook) => { seasonHook = fn; };
const slim = (run: RunLike) => ({ runId: run.runId, championId: run.championId, wins: run.wins, daily: !!run.daily });
/** What a run earned on the pass. */
export interface RunSeason { pts: number; missions: string[]; from: number; tier: number; season: number }

function live(run: RunLike): { store: Store; s: Season; st: PassState } | null {
  if (run.tutorial) return null;
  const store = settle();
  const s = seasonAt(seasonNow()), st = store.season;
  return s && st && st.n === s.n ? { store, s, st } : null;
}

/** After every fight of a run: the fight and win missions. Returns the missions it finished. */
export function seasonFought(run: RunLike, won: boolean): string[] {
  const l = live(run);
  if (!l) return [];
  const done: string[] = [];
  let paid = event(l.s, l.st, 'fights', 1, 0, done);
  if (won) {
    paid += event(l.s, l.st, 'wins', 1, 0, done);
    if (run.daily) paid += event(l.s, l.st, 'dailywins', 1, 0, done);
  }
  if (paid > 0) addPoints(l.st, 0);
  save(l.store);
  seasonHook?.({ t: 'fought', run: slim(run), won });
  return done;
}

/** When a run ends (once per run): its season points and the run missions. */
export function seasonFinished(run: RunLike): RunSeason | null {
  const l = live(run);
  if (!l || l.store.runKeys.includes(run.runId)) return null;
  const { store, s, st } = l;
  store.runKeys.push(run.runId);
  const missions: string[] = [];
  const from = st.pts;
  const play = POINTS.run + POINTS.win * run.wins + (run.daily ? POINTS.daily : 0);
  let pts = play;
  st.runs++;
  st.champs[run.championId] = true;
  pts += event(s, st, 'runs', 1, 0, missions);
  pts += event(s, st, 'champs', 1, 0, missions);
  pts += event(s, st, 'bigrun', 1, run.wins, missions);
  if (run.daily) pts += event(s, st, 'daily', 1, 0, missions);
  addPoints(st, play);
  save(store);
  seasonHook?.({ t: 'finished', run: slim(run) });
  return { pts, missions, from, tier: tierOf(st.pts), season: s.n };
}

export type ClaimRefusal = 'no-season' | 'not-reached' | 'premium' | 'nothing';
/** Claims one tier of one track, or with no arguments everything that is waiting. */
export function claimSeason(tier?: number, track?: 'free' | 'prem'): Got[] | ClaimRefusal {
  const store = settle();
  const s = seasonAt(seasonNow()), st = store.season;
  if (!s || !st || st.n !== s.n) return 'no-season';
  if (tier !== undefined) {
    if (tier > tierOf(st.pts)) return 'not-reached';
    if (track === 'prem' && !premium(store, s.n)) return 'premium';
  }
  const got = claimRewards(store, s, st, tier, track);
  save(store);
  return got.length ? got : 'nothing';
}

/** The last close-out still waiting to be shown, without taking it (the server wallet passes it to each device). */
export const seasonEnded = (): SeasonEnded | null => settle().ended;

/** Marks the season as seen (the "new" dot on the menu). */
export function seeSeason() {
  const store = settle();
  if (store.season && !store.season.seen) {
    store.season.seen = true;
    save(store);
  }
}

/** The last season's close-out, shown once. */
export function takeSeasonEnded(): SeasonEnded | null {
  const store = settle();
  const e = store.ended;
  if (e) {
    store.ended = null;
    save(store);
  }
  return e;
}

export interface MissionView { id: string; week: number; text: string; goal: number; pts: number; have: number; done: boolean }
export interface SeasonView {
  now: number;
  /** Set between seasons: the next one, if any. */
  next?: { n: number; name: string; starts: number };
  season?: Season;
  pts: number;
  tier: number;
  premium: boolean;
  free: number[];
  prem: number[];
  /** Rewards reached and not yet claimed. */
  waiting: number;
  week: number;
  nextWeek?: number;
  missions: MissionView[];
  seen: boolean;
  runs: number;
}

/** Everything the Season screen and the menu show. */
export function seasonView(): SeasonView {
  const store = settle();
  const now = seasonNow();
  const s = seasonAt(now), st = store.season;
  const none = { now, pts: 0, tier: 0, premium: false, free: [], prem: [], waiting: 0, week: 0, missions: [], seen: true, runs: 0 };
  if (!s || !st || st.n !== s.n) {
    const up = upcomingSeason(now);
    return { ...none, next: up && { n: up.n, name: up.name, starts: up.starts } };
  }
  const { week, nextAt } = seasonWeek(s, now);
  const missions = s.missions.filter((m) => m.week <= week).map((m): MissionView => {
    const done = st.done[m.id] === true;
    const have = done ? m.goal : m.kind === 'champs' ? Math.min(m.goal, Object.keys(st.champs).length) : st.m[m.id] ?? 0;
    return { id: m.id, week: m.week, text: m.text, goal: m.goal, pts: m.pts, have, done };
  });
  const tier = tierOf(st.pts), prem = premium(store, s.n);
  let waiting = 0;
  for (let t = 1; t <= tier; t++) {
    if (s.free[t] && !st.free.includes(t)) waiting++;
    if (prem && !st.prem.includes(t)) waiting++;
  }
  return { now, season: s, pts: st.pts, tier, premium: prem, free: st.free, prem: st.prem, waiting, week, nextWeek: nextAt, missions, seen: st.seen, runs: st.runs };
}

/** Test and dev only: gives or takes this device's premium track for a season. */
export function setPremiumForTest(n: number, on: boolean) {
  const store = settle();
  store.passes = store.passes.filter((x) => x !== n);
  if (on) store.passes.push(n);
  save(store);
}
