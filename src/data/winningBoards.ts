// Real boards players won their run with, shown in the build guide popup so new players can see what a
// finished backpack looks like (Roger, Dec 23). The data is picked by scripts/winning-boards.ts: rerun it after
// item or balance changes, or when more runs have been recorded.
import type { Board, Placed, Rot, Upgrade } from '../game/grid';
import raw from './winningBoards.json';

export interface WinningBoard {
  /** The round it won the 10th fight in. Round 14 is the last one a run can reach. */
  round: number;
  board: Board;
  /** Its Epic and Legendary items with the round the player first fought with them, earliest first. */
  order: { item: string; round: number }[];
}

type Piece = [id: string, x: number, y: number, rot: number];
interface Raw { round: number; bags: Piece[]; items: Piece[]; upgrades?: Upgrade[]; order: [string, number][] }

function toBoard(r: Raw): Board {
  let uid = 1;
  const place = ([defId, x, y, rot]: Piece): Placed => ({ uid: uid++, defId, x, y, rot: rot as Rot });
  return { bags: r.bags.map(place), items: r.items.map(place), ...(r.upgrades ? { upgrades: r.upgrades } : {}) };
}

/** Winning boards for each champion, strongest first. A champion nobody has won a run with yet has no entry. */
export const WINNING_BOARDS: Record<string, WinningBoard[]> = Object.fromEntries(
  Object.entries(raw as unknown as Record<string, Raw[]>).map(([id, list]) => [
    id, list.map((r) => ({ round: r.round, board: toBoard(r), order: r.order.map(([item, round]) => ({ item, round })) })),
  ]),
);
