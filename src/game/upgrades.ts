/**
 * Champion upgrades (Hektor, Roger Dec 3 / Dec 5): three upgrades, Laser+ (A1), Field+ (A2) and Orbital+ (ult). After
 * rounds 4, 7 and 10 the player picks one of the upgrades they don't have yet, so by round 11 they have all three, in
 * the order they chose. Picks live on the board (Board.upgrades), so fights, ghost snapshots and history boards all carry them.
 */
import { CHAMPIONS, ITEM_BY_ID } from '../data';
import type { Board, Upgrade } from './grid';

/** Every upgrade, in the default order (used when a pick was missed). */
export const ALL_UPGRADES: readonly Upgrade[] = ['a1', 'a2', 'ult'];

/** The rounds a pick becomes due, for a champion with upgrades. */
function pickRounds(championId: string): number[] {
  const u = CHAMPIONS[championId]?.upgrades;
  return u ? [u.first, u.second, u.ult] : [];
}

/** How many upgrades a champion has picked by `round`. */
export function picksDue(championId: string, round: number): number {
  return pickRounds(championId).filter((r) => round >= r).length;
}

/** Upgrades a champion has at `round` when it picks in `order` (bots, tests). */
export function upgradesFor(championId: string, round: number, order: readonly Upgrade[]): Upgrade[] {
  const rest = ALL_UPGRADES.filter((u) => !order.includes(u));
  return [...order, ...rest].slice(0, picksDue(championId, round));
}

/**
 * The order a bot takes its upgrades: Laser+ (A1, more damage) first on a board with real AP, Field+ (A2, holds the
 * enemy for basic attacks and the Orbital Laser) first on one built around AD, attack speed or defence. Orbital+ last.
 */
export function botPickOrder(board: Board): Upgrade[] {
  let ap = 0, other = 0;
  for (const p of board.items) {
    const s = ITEM_BY_ID[p.defId]?.stats ?? {};
    ap += s.ap ?? 0;
    other += (s.ad ?? 0) + (s.as ?? 0) * 60 + ((s.armor ?? 0) + (s.mr ?? 0)) / 2;
  }
  return ap >= other ? ['a1', 'a2', 'ult'] : ['a2', 'a1', 'ult'];
}

/** The upgrades still open for a pick. */
export function upgradeChoices(board: Board): Upgrade[] {
  return ALL_UPGRADES.filter((u) => !board.upgrades?.includes(u));
}

/** Is the player due to pick an upgrade now (a pick round has passed that has no pick on the board yet)? */
export function needsUpgradePick(championId: string, round: number, board: Board): boolean {
  return (board.upgrades?.length ?? 0) < picksDue(championId, round);
}

/**
 * At the start of a round: a pick missed in an earlier round (the shop was never opened) is filled in with the
 * default order, so at most one pick, the newest, is waiting for the player.
 */
export function grantUpgrades(championId: string, round: number, board: Board): void {
  const due = picksDue(championId, round);
  const have = board.upgrades ?? [];
  if (due - have.length <= 1) return;
  const fill = ALL_UPGRADES.filter((u) => !have.includes(u)).slice(0, due - 1 - have.length);
  board.upgrades = [...have, ...fill];
}

/** The player's pick: take upgrade `pick` now. */
export function pickUpgrade(championId: string, round: number, board: Board, pick: Upgrade): void {
  if (!needsUpgradePick(championId, round, board) || board.upgrades?.includes(pick)) return;
  board.upgrades = [...(board.upgrades ?? []), pick];
}
