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
 * The lineup is fetched once per day, before the daily starts (DailyScene), and kept on the device,
 * so the run plays on without a connection and every fight (and each leaderboard replay) is synchronous.
 */
import { CHAMPIONS } from '../data';
import { Rng, hashSeed } from '../sim/rng';
import { dailyCanFace, dailyFor } from './daily';
import { dropImpossibleRounds, ghosts, isCurrentBuild, isGhostRun, restoreBoard, type GhostRun } from './ghosts';
import type { Board } from './grid';

/**
 * First day whose opponents come from the pool. Earlier days were played against bots only, and their
 * leaderboard entries must keep replaying against bots.
 */
export const DAILY_FOES_FROM = '2026-12-16';
const BOTS_ONLY: DailyLineup = Object.freeze({}) as DailyLineup;

/** Most finished runs a day's lineup is drawn from (the latest to finish before the day began). */
export const FOE_LIMIT = 150;
/** Most fights a run can have: 10 wins and 4 losses (WINS_TO_WIN + START_LIVES - 1 in run.ts). */
export const DAILY_ROUNDS = 14;

/** One round's opponent: a recorded player's board at that round. */
export interface DailyFoe {
  runId: string;
  championId: string;
  name: string;
  /** The player's record going into this fight. */
  wins: number;
  lives: number;
  /** The stored snapshot (restored against current items when fought). */
  board: Board;
}
/** The day's opponents by round ("1".."14"); a missing round is fought by the day's bot. */
export type DailyLineup = Record<string, DailyFoe>;

/** Runs that qualify: regular, finished, current item set, a champion every device can face. */
const eligible = (r: GhostRun, before: number) =>
  isGhostRun(r) && !r.daily && r.source === 'player' && !!r.done && r.updatedAt < before
  && isCurrentBuild(r.build) && !!CHAMPIONS[r.championId] && dailyCanFace(r.championId);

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
    if (!eligible(raw, before) || seen.has(raw.runId)) continue;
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
  for (let round = 1; round <= DAILY_ROUNDS; round++) {
    const key = String(round);
    const at = pool.filter((r) => r.rounds[key] && restoreBoard(r.rounds[key].board).board.bags.length);
    if (!at.length) continue;
    const fresh = at.filter((r) => !used.has(r.runId));
    const list = fresh.length ? fresh : at;
    const r = list[Math.floor(new Rng(hashSeed(seed, 'foe', round)).next() * list.length)];
    used.add(r.runId);
    const s = r.rounds[key];
    lineup[key] = { runId: r.runId, championId: r.championId, name: nameOf(r), wins: s.wins, lives: s.lives, board: s.board };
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
      const runs = await ghosts.dailyFoeRuns(Date.parse(`${day}T00:00:00Z`), FOE_LIMIT);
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
