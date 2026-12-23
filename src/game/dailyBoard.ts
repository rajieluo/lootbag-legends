/**
 * Daily challenge leaderboard (Roger, Dec 12): ranking, and the check that an entry really happened.
 *
 * The leaderboard is read from the shared ghost table, which any browser can write to. Because a
 * daily's opponents and fight seeds come from the day's seed, every recorded fight can be played
 * again from the stored board alone: an entry whose fights don't replay to its recorded results, or
 * whose boards no real run could afford, is left off the board.
 */
import { RECIPES, migrateId, priceOf } from '../data';
import { ghostRoundProblem } from './ghostCheck';
import { cleanBoard, type DailyEntry, type GhostRun } from './ghosts';
import { SAVINGS_MAX, START_LIVES, WINS_TO_WIN, replayDailyFight } from './run';
import type { Board } from './grid';
import { ORCHARD_APPLES, headStartItem, slamParts, streakBounty, type Daily } from './daily';

/** Better entries first: more wins, then more lives left, then whoever finished first. */
export const compareEntries = (a: DailyEntry, b: DailyEntry) => b.wins - a.wins || b.lives - a.lives || a.createdAt - b.createdAt;

/**
 * The day's ranking: finished runs only, one per player (their first finished run that day, so a
 * second try on a wiped device can't replace a worse first result).
 */
export function rankEntries(entries: DailyEntry[]): DailyEntry[] {
  const first = new Map<string, DailyEntry>();
  for (const e of [...entries].sort((a, b) => a.createdAt - b.createdAt)) {
    if (!e.done) continue;
    const who = e.ownerId ?? `run:${e.runId}`;
    if (!first.has(who)) first.set(who, e);
  }
  return [...first.values()].sort(compareEntries);
}

/** Combines it takes to build an item from basic parts (0 for a basic part). */
const combinesIn = (id: string): number => {
  const r = RECIPES.find((x) => x.result === id);
  return r ? 1 + combinesIn(r.a) + combinesIn(r.b) + (r.c ? combinesIn(r.c) : 0) : 0;
};

/**
 * Extra gold a twist can give by `round`, for the affordability check. Generous on purpose, like the
 * check itself. Full Refund, Lucky Shop and Fragile give none, so they need none.
 */
function twistGold(d: Daily, round: number, board: Board): number {
  if (d.twist === 'rich') return 6;
  // Bounty: a streak bonus of 1, 2, 3, ... at most, if every fight so far was won (flat +2 a win before streak gold).
  if (d.twist === 'bounty') return streakBounty(d.day) ? ((round - 1) * round) / 2 : 2 * (round - 1);
  if (d.twist === 'bags') return priceOf('satchel');
  if (d.twist === 'savings') return SAVINGS_MAX * (round - 1);
  if (d.twist === 'orchard') return ORCHARD_APPLES * priceOf('apple');
  if (d.twist === 'headstart') {
    const item = headStartItem(d.championId);
    return item ? priceOf(item) : 0;
  }
  // Sale Day: 1 gold off everything bought; the board's items and bags, plus a couple a round for ones since sold.
  if (d.twist === 'sale') return (board.items?.length ?? 0) + (board.bags?.length ?? 0) + 2 * (round - 1);
  if (d.twist === 'slam') {
    // A free part per combine: every combine behind the board's items, plus a couple a round for ones since sold.
    const parts = slamParts(d.championId);
    const most = Math.max(0, ...parts.map(priceOf));
    const combines = (board.items ?? []).reduce((s, i) => s + combinesIn(migrateId(i.defId)), 0);
    return most * (combines + 2 * (round - 1));
  }
  return 0;
}

/** Items a twist starts the run with (Head Start), which the "offered by that round" check must allow. */
function twistStarters(d: Daily): string[] {
  const item = d.twist === 'headstart' ? headStartItem(d.championId) : null;
  return item ? [item] : [];
}

/** Why a stored daily run can't be a real result of challenge `d`, or null if every fight checks out. */
export function dailyRunProblem(g: GhostRun, d: Daily): string | null {
  if (g.daily?.day !== d.day || g.daily.twist !== d.twist) return 'wrong day';
  if (g.championId !== d.championId) return 'wrong champion';
  const rounds = Object.values(g.rounds ?? {}).sort((a, b) => a.round - b.round);
  if (!rounds.length) return 'no fights';
  let wins = 0, lives = START_LIVES;
  for (let i = 0; i < rounds.length; i++) {
    const r = rounds[i];
    if (r.round !== i + 1) return `round ${i + 1} missing`;
    if (r.wins !== wins || r.lives !== lives) return `round ${r.round}: record doesn't add up`;
    if (typeof r.won !== 'boolean') return `round ${r.round}: no result`;
    const board = cleanBoard(r.board);
    if (!board || !board.bags.length) return `round ${r.round}: no board`;
    const p = ghostRoundProblem(g.championId, r.round, wins, lives, board, { extraGold: twistGold(d, r.round, board), shopShift: d.twist === 'ahead' ? 2 : 0, starters: twistStarters(d) });
    if (p) return `round ${r.round}: ${p}`;
    if (replayDailyFight(d, d.seed, d.championId, r.round, board).won !== r.won) return `round ${r.round}: fight doesn't replay`;
    if (r.won) wins++;
    else lives--;
    if ((wins >= WINS_TO_WIN || lives <= 0) && i < rounds.length - 1) return 'fights after the run ended';
  }
  return null;
}
