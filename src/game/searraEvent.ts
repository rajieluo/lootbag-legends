/**
 * Searra's arrival (Roger, Dec 21): how Searra is unlocked once she is released. Like Doom's arrival
 * (game/doomEvent.ts) she turns up on the results of a finished run, but not on a player's first: she waits for
 * the third finished run on a fresh account. A player who already has three or more runs behind them meets her
 * after their next one, which is the same rule: she is due once the run that just ended is at least the third.
 *
 * Only normal runs count (never the tutorial or a daily challenge, as with Doom). One arrival per results screen:
 * while Hektor is still locked, Doom comes first and Searra waits for the run after.
 */
import { loadStats } from './playerStats';
import type { RunState } from './run';

export const SEARRA_ID = 'searra';
/** She arrives on the results of this finished run (counting every champion). */
export const SEARRA_RUNS = 3;
const KEY = 'backpack-battler:searra-unlocked';

export function searraEarned(): boolean {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}

export function markSearraEarned(): void {
  try { localStorage.setItem(KEY, '1'); } catch { /* storage blocked: she comes back after the next run */ }
}

/** Normal runs this player has finished, on this device's lifetime stats (dailies are not in them). */
export const runsFinished = (): number => Object.values(loadStats().champs).reduce((n, c) => n + c.runs, 0);

/**
 * Does Searra arrive after this finished run? `finished` counts the run that just ended (call after it is
 * recorded); `doomFirst` is true when Doom arrives on this same screen.
 */
export function searraArrives(run: Pick<RunState, 'tutorial' | 'daily'> | null | undefined, finished: number, earned: boolean, doomFirst: boolean): boolean {
  if (!run || run.tutorial || run.daily) return false;
  return !earned && !doomFirst && finished >= SEARRA_RUNS;
}
