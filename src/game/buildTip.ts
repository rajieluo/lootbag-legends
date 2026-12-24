/**
 * One-time tip after a player's first lost run (Roger, Dec 24): points them to the winning boards in the build guide,
 * like one more tutorial step. Later losses only have the quiet link on the results screen.
 */
import { loadStats, type PlayerStats } from './playerStats';
import { WINS_TO_WIN } from './run';
import type { PastRun } from './runHistory';

const SEEN_KEY = 'backpack-battler:build-tip-seen';

/** Finished runs that ended short of 10 wins (dailies are not in these stats). */
export const lostRuns = (stats: PlayerStats) =>
  Object.values(stats.champs).reduce((n, c) => n + c.runs - c.perfectRuns, 0);

/** Call after the run was added to the stats: true on the results of the player's first lost run, until the tip was seen. */
export function buildTipDue(run: PastRun): boolean {
  if (run.daily || run.wins >= WINS_TO_WIN) return false;
  try { if (localStorage.getItem(SEEN_KEY)) return false; } catch { return false; }
  return lostRuns(loadStats()) === 1;
}

export function markBuildTipSeen() {
  try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* no storage: the tip is never shown either */ }
}
