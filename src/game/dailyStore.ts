/**
 * The daily challenge on this device: today's run in progress (its own save slot, so it never
 * touches a normal run), finished results, and the streak of days played.
 */
import { DAILY_SAVE_KEY, WINS_TO_WIN, isOver, loadRun, newRun, saveRun, type RunState } from './run';
import { dailyFor, dayKey, prevDay, type Daily } from './daily';

const DONE_KEY = 'backpack-battler:daily-done:v1';
/** Finished days kept for the streak and "already played" (two months is plenty). */
const KEEP_DAYS = 70;

/** A finished daily, as this device remembers it. */
export interface DailyResult {
  day: string;
  runId: string;
  championId: string;
  wins: number;
  lives: number;
  /** Won/lost per fight, for the share grid. */
  results: boolean[];
  endedAt: number;
}

const read = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: unknown) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch { /* storage blocked: the daily still plays, it just won't resume */ }
};

export function dailyResults(): DailyResult[] {
  const list = read<DailyResult[]>(DONE_KEY, []);
  return Array.isArray(list) ? list.filter((r) => r && typeof r.day === 'string') : [];
}
export const resultFor = (day: string) => dailyResults().find((r) => r.day === day) ?? null;

/** The daily run in progress (any day: one started before midnight can still be finished, for its own day). */
export function loadDailyRun(): RunState | null {
  const run = loadRun(DAILY_SAVE_KEY);
  if (!run || !run.daily || isOver(run)) return null;
  // Already finished on this device (say, in another tab): never play the same day twice.
  if (resultFor(run.daily.day)) return null;
  return run;
}

const clearDailyRun = () => write(DAILY_SAVE_KEY, null);

/** Starts today's challenge (one try a day). Null if today's is already finished on this device. */
export function startDaily(d: Daily = dailyFor()): RunState | null {
  if (resultFor(d.day)) return null;
  const going = loadDailyRun();
  if (going?.daily?.day === d.day) return going;
  const run = newRun(d.seed, d.championId, { daily: { day: d.day, twist: d.twist } });
  saveRun(run);
  return run;
}

/**
 * Rewards hook (Roger, Dec 12): other systems (Stardust, champion mastery) subscribe here and are told
 * once per finished day. The reward key `daily:<day>` keeps a grant from being paid twice.
 */
type FinishListener = (r: DailyResult) => void;
const listeners: FinishListener[] = [];
export function onDailyFinished(fn: FinishListener): () => void {
  listeners.push(fn);
  return () => { const i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); };
}
/** True once something pays out for dailies, so screens only promise rewards that exist. */
export const dailyRewardsOn = () => listeners.length > 0;
/** Stardust for a daily, on top of the run's normal Stardust: 10 for finishing, 10 more for 7+ wins (Roger, Dec 13: was 25 + 25). */
export const DAILY_STARDUST = 10, DAILY_STARDUST_BONUS = 10, DAILY_BONUS_WINS = 7;
export const dailyStardust = (r: Pick<DailyResult, 'wins'>) => DAILY_STARDUST + (r.wins >= DAILY_BONUS_WINS ? DAILY_STARDUST_BONUS : 0);
export const dailyRewardKey = (day: string) => `daily:${day}`;

/** Remembers a finished daily (once per day), clears the save slot and tells reward listeners. */
export function finishDaily(run: RunState, endedAt = Date.now()): DailyResult | null {
  if (!run.daily || !isOver(run)) return null;
  clearDailyRun();
  const have = resultFor(run.daily.day);
  if (have) return have;
  const r: DailyResult = {
    day: run.daily.day, runId: run.runId ?? `local-${run.seed}`, championId: run.championId,
    wins: run.wins, lives: run.lives, results: run.history.map((h) => h.won), endedAt,
  };
  write(DONE_KEY, [r, ...dailyResults()].slice(0, KEEP_DAYS));
  for (const fn of [...listeners]) {
    try { fn(r); } catch (e) { console.warn('[daily] reward listener failed', e); }
  }
  return r;
}

/**
 * Days in a row with a finished daily, counting back from today (or from yesterday, when today's
 * isn't played yet: the streak is still alive until today ends).
 */
export function dailyStreak(today = dayKey()): number {
  const done = new Set(dailyResults().map((r) => r.day));
  let day = done.has(today) ? today : prevDay(today);
  let n = 0;
  while (done.has(day)) {
    n++;
    day = prevDay(day);
  }
  return n;
}

/** A finished daily counts as a 10-win run for the share text and end screen. */
export const isPerfect = (r: Pick<DailyResult, 'wins'>) => r.wins >= WINS_TO_WIN;
