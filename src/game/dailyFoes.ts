/**
 * Daily challenge opponents (Roger, Dec 14): each day's opponents come out of the regular ghost pool,
 * one recorded player board per round, the same lineup for every player that day. Daily runs never
 * feed any pool (theirs or anyone else's).
 *
 * Every device has to arrive at the same lineup, so it is picked only from runs that can't change
 * during the day: regular (non-daily) runs that were already finished when the day started (UTC
 * midnight). A finished run never gets new rounds. From those (the most recent FOE_LIMIT), each round
 * picks one run with the day's seed, preferring runs not already used that day. A round no run
 * reached falls back to the day's seeded bot, which is also the same for everyone.
 *
 * From FOE_CAP_FROM each round rolls the champion first, at equal odds however many runs each one has,
 * then one of that champion's runs. No champion gets more than FOE_CHAMPION_CAP of the day's rounds, and
 * one that comes up sits out the next FOE_CHAMPION_GAP rounds (Roger, Dec 22: Brakka appeared too often,
 * common picks should be favored less, picks should be spread out). Before, a champion got
 * as many rounds as its share of recorded runs, and nearly half of those were Brakka.
 *
 * Dec 16 only (FOE_AHEAD_FROM..FOE_AHEAD_UNTIL): each round faced a board from FOE_ROUND_AHEAD rounds
 * later (Roger, Dec 15: "round 1 plays vs round 2"); Roger found it too hard, so Dec 17 on is back to
 * same-round boards. Only the board is from the later round: the champion fights
 * at the daily's round, with that round's HP and Growth (Roger: "no growth though, just board").
 * Where no run reached that round (the last rounds), the nearest earlier round down to the daily's
 * own round stands in.
 *
 * The lineup is fetched once per day, before the daily starts (DailyScene), and kept on the device,
 * so the run plays on without a connection and every fight (and each leaderboard replay) is synchronous.
 */
import { CHAMPIONS } from '../data';
import { Rng, hashSeed } from '../sim/rng';
import { dailyCanFace, dailyFoeChampions, dailyFor } from './daily';
import { dropImpossibleRounds, ghosts, isCurrentBuild, isGhostRun, isLuckyStart, isTooStrong, recordedGear, restoreBoard, type GhostRun } from './ghosts';
import type { Board } from './grid';

/**
 * First day whose opponents come from the pool. Earlier days were played against bots only, and their
 * leaderboard entries must keep replaying against bots.
 */
export const DAILY_FOES_FROM = '2026-12-16';
const BOTS_ONLY: DailyLineup = Object.freeze({}) as DailyLineup;

/** How many rounds ahead of the daily's round its opponent's board comes from (Roger, Dec 15). */
export const FOE_ROUND_AHEAD = 1;
/**
 * First day whose foes come from later rounds. Earlier days keep same-round foes, so their leaderboard
 * entries still replay. Move it if this ships after that day has begun.
 */
export const FOE_AHEAD_FROM = '2026-12-16';
/**
 * First day back on same-round foes (Roger, Dec 16: one round ahead was too hard). Days from
 * FOE_AHEAD_FROM up to this one keep their later-round foes, so their leaderboards still replay.
 */
export const FOE_AHEAD_UNTIL = '2026-12-17';
const aheadOn = (day: string) => (day >= FOE_AHEAD_FROM && day < FOE_AHEAD_UNTIL ? FOE_ROUND_AHEAD : 0);

/** Most rounds of a day one champion can be the opponent in (Roger, Dec 22). */
export const FOE_CHAMPION_CAP = 4;
/** Rounds between two of the same champion, at least (Roger, Dec 22: spread the picks out). */
export const FOE_CHAMPION_GAP = 2;
/**
 * First day with equal champion odds, FOE_CHAMPION_CAP and FOE_CHAMPION_GAP. Earlier days keep the old pick, so their
 * leaderboards still replay. Move it if this ships after that day has begun.
 */
export const FOE_CAP_FROM = '2026-12-23';

/**
 * First day that leaves out lucky starts (a purple item on round 1 or 2; Roger, Dec 22). Earlier days keep them, so
 * their leaderboards still replay. Move it if this ships after that day has begun.
 */
export const FOE_NO_LUCKY_FROM = '2026-12-25';

/**
 * First day whose foes keep every bag and item of their board (restoreBoard used to lose bags that were moved after
 * a later one was bought; Roger, Dec 23). Earlier days keep the boards they were fought with, so their leaderboards
 * still replay. Move it if this ships after that day has begun.
 */
export const FOE_WHOLE_FROM = '2026-12-25';

/**
 * First day under the gear score cap (gearScore.ts; Roger, Dec 24): the strongest fifth of recorded boards stays out,
 * except in the day's killer rounds. The same for every player, new or not. Earlier days keep their opponents, so their
 * leaderboards still replay. Move it if this ships after that day has begun; ship a refit of the score just after UTC
 * midnight, because it can change the day's lineup.
 */
export const FOE_GEAR_FROM = '2026-12-25';
/** Each of these stretches of the day has one killer round, very hard on purpose to keep dailies exciting (Roger, Dec 24). */
export const FOE_KILLER_SPANS: readonly [number, number][] = [[4, 6], [7, 10], [11, 14]];
/** A killer round's opponent is one of this many: the strongest boards of the round, all over the cap. */
export const FOE_KILLER_PICK = 5;
/** The day's killer rounds. */
export const killerRounds = (day: string): number[] =>
  FOE_KILLER_SPANS.map(([a, b], i) => a + Math.floor(new Rng(hashSeed(dailyFor(day).seed, 'foe-killer', i)).next() * (b - a + 1)));

/**
 * First day whose foes bring at most one consumable (keepOneConsumable in ghosts.ts; Roger, Dec 24).
 * Earlier days keep them all, so their leaderboards still replay. Move it if this ships after that day has begun.
 */
export const FOE_ONE_CONSUMABLE_FROM = '2026-12-25';

/** Most finished runs a day's lineup is drawn from (the latest to finish before the day began). */
export const FOE_LIMIT = 150;
/** Most fights a run can have: 10 wins and 4 losses (WINS_TO_WIN + START_LIVES - 1 in run.ts). */
export const DAILY_ROUNDS = 14;

/** One round's opponent: a recorded player's board at that round. */
export interface DailyFoe {
  runId: string;
  /** Whose run it is (missing in lineups stored before Dec 23). */
  ownerId?: string | null;
  championId: string;
  name: string;
  /** The round the board was recorded at (the daily round + FOE_ROUND_AHEAD where one exists); missing in older lineups = the daily's round. Only the board comes from it. */
  round?: number;
  /** The player's record going into this fight. */
  wins: number;
  lives: number;
  /** The stored snapshot (restored against current items when fought). */
  board: Board;
}
/** The day's opponents by round ("1".."14"); a missing round is fought by the day's bot. */
export type DailyLineup = Record<string, DailyFoe>;

/** Runs that qualify: regular, finished, current item set, a champion every device can face. */
const eligible = (r: GhostRun, day: string, before: number) =>
  isGhostRun(r) && !r.daily && r.source === 'player' && !!r.done && r.updatedAt < before
  && isCurrentBuild(r.build) && !!CHAMPIONS[r.championId] && dailyCanFace(r.championId, day);

/**
 * Picks the day's lineup from the candidate runs. Pure and order-independent: the same runs and day
 * give the same lineup on every device.
 */
export function pickLineup(day: string, runs: GhostRun[], nameOf: (r: GhostRun) => string = ghosts.nameOf.bind(ghosts)): DailyLineup {
  const before = Date.parse(`${day}T00:00:00Z`);
  const seed = dailyFor(day).seed;
  const seen = new Set<string>();
  const pool: GhostRun[] = [];
  for (const raw of runs) {
    if (!eligible(raw, day, before) || seen.has(raw.runId)) continue;
    seen.add(raw.runId);
    const r = structuredClone(raw);
    dropImpossibleRounds(r);
    pool.push(r);
  }
  // Newest first, as the backend lists them; only the FOE_LIMIT latest count, so a bigger local list can't change the pick.
  pool.sort((a, b) => b.updatedAt - a.updatedAt || (a.runId < b.runId ? -1 : 1));
  pool.length = Math.min(pool.length, FOE_LIMIT);
  pool.sort((a, b) => (a.runId < b.runId ? -1 : 1));
  const lineup: DailyLineup = {};
  const used = new Set<string>();
  const noLucky = day >= FOE_NO_LUCKY_FROM;
  const hasBoard = (r: GhostRun, key: string) => !!r.rounds[key] && !(noLucky && isLuckyStart(r, Number(key))) && restoreBoard(r.rounds[key].board).board.bags.length > 0;
  const ahead = aheadOn(day);
  const capped = day >= FOE_CAP_FROM;
  const killers = day >= FOE_GEAR_FROM ? killerRounds(day) : null;
  const times = new Map<string, number>();
  for (let i = 1; i <= DAILY_ROUNDS; i++) {
    // Capped days go from the last round back: few runs get that far, so those rounds have the least choice.
    const round = capped ? DAILY_ROUNDS + 1 - i : i;
    // The latest round from the daily's own up to `ahead` later that some run has a board for.
    let from = round + ahead;
    let at: GhostRun[] = [];
    for (; from >= round; from--) {
      at = pool.filter((r) => hasBoard(r, String(from)));
      if (at.length) break;
    }
    if (!at.length) continue;
    if (capped) {
      // Each rule gives way when it would leave nobody: a player's board still beats a bot.
      const keep = (ok: (r: GhostRun) => boolean) => {
        const left = at.filter(ok);
        if (left.length) at = left;
      };
      const narrow = (ok: (championId: string) => boolean) => keep((r) => ok(r.championId));
      if (killers && !killers.includes(round)) keep((r) => !isTooStrong(r, from));
      narrow((id) => (times.get(id) ?? 0) < FOE_CHAMPION_CAP);
      // The nearest round first, so a short choice still avoids two in a row.
      for (let gap = 1; gap <= FOE_CHAMPION_GAP; gap++) {
        const near = lineup[String(round + gap)]?.championId;
        narrow((id) => id !== near);
      }
      // After the champion rules: a killer round never brings a champion back too often.
      if (killers?.includes(round)) {
        keep((r) => isTooStrong(r, from));
        at = [...at].sort((a, b) => recordedGear(b, from) - recordedGear(a, from)).slice(0, FOE_KILLER_PICK);
      }
      const champs = [...new Set(at.map((r) => r.championId))].sort();
      const champ = champs[Math.floor(new Rng(hashSeed(seed, 'foe-champion', round)).next() * champs.length)];
      at = at.filter((r) => r.championId === champ);
    }
    const fresh = at.filter((r) => !used.has(r.runId));
    const list = fresh.length ? fresh : at;
    const r = list[Math.floor(new Rng(hashSeed(seed, 'foe', round)).next() * list.length)];
    used.add(r.runId);
    times.set(r.championId, (times.get(r.championId) ?? 0) + 1);
    const s = r.rounds[String(from)];
    lineup[String(round)] = { runId: r.runId, ownerId: r.ownerId, championId: r.championId, name: nameOf(r), round: from, wins: s.wins, lives: s.lives, board: s.board };
  }
  return lineup;
}

const STORE_KEY = 'backpack-battler:daily-foes:v1';
/** Days kept on the device (today and yesterday, for a daily started before midnight and its leaderboard). */
const KEEP_DAYS = 2;
const lineups = new Map<string, DailyLineup>();

function readStore(): Record<string, DailyLineup> {
  try {
    const v = JSON.parse(localStorage.getItem(STORE_KEY) ?? '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch { return {}; }
}
function writeStore(day: string, lineup: DailyLineup) {
  try {
    const all = { ...readStore(), [day]: lineup };
    const keep = Object.keys(all).sort().slice(-KEEP_DAYS);
    localStorage.setItem(STORE_KEY, JSON.stringify(Object.fromEntries(keep.map((d) => [d, all[d]]))));
  } catch { /* storage full or blocked: the in-memory copy still serves this visit */ }
}

/** The day's lineup if it's on this device (no network). */
export function dailyLineup(day: string): DailyLineup | null {
  if (day < DAILY_FOES_FROM) return BOTS_ONLY;
  if (lineups.has(day)) return lineups.get(day)!;
  const stored = readStore()[day];
  if (stored && typeof stored === 'object') { lineups.set(day, stored); return stored; }
  return null;
}

/** This round's opponent on `day`, or undefined for the day's bot. */
export const dailyFoe = (day: string, round: number): DailyFoe | undefined => dailyLineup(day)?.[String(round)];

/** Sets a day's lineup directly (tests). */
export function setDailyLineup(day: string, lineup: DailyLineup | null) {
  if (lineup) lineups.set(day, lineup); else lineups.delete(day);
}

const loading = new Map<string, Promise<DailyLineup | null>>();

/**
 * Makes sure the day's lineup is on this device: kept copy, else fetched and picked. Resolves null
 * when it couldn't be fetched (offline): the run then meets the day's bots until a later try works.
 */
export function loadDailyFoes(day: string): Promise<DailyLineup | null> {
  const have = dailyLineup(day);
  if (have) return Promise.resolve(have);
  let p = loading.get(day);
  if (!p) {
    p = (async () => {
      const runs = await ghosts.dailyFoeRuns(
        Date.parse(`${day}T00:00:00Z`), FOE_LIMIT,
        // Only champions a daily opponent can play, so the others' runs don't use up the limit.
        day >= FOE_CAP_FROM ? dailyFoeChampions(day) : undefined,
      );
      if (!runs) return null;
      const lineup = pickLineup(day, runs);
      lineups.set(day, lineup);
      writeStore(day, lineup);
      return lineup;
    })().finally(() => loading.delete(day));
    loading.set(day, p);
  }
  return p;
}
