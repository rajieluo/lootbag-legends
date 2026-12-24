/**
 * Gear score (Roger, Dec 24): how strong a board is for its round, so the very strongest recorded boards
 * aren't handed out as opponents.
 *
 * The score reads as a win rate: 50 is a board that wins half its fights against other players' boards from the
 * same round, 80 wins about 80% of them. Gold alone is a poor guide (two boards worth the same gold can win 15% or
 * 85%), so the champion and every item have points, fitted by scripts/gear-score.ts to simulated fights between
 * recorded boards. An item's points change with the round, because an early purple is worth more than a late one.
 * Items added after the last fit have no points of their own yet and only count through their price.
 *
 * Rerun the script after a balance patch or when new items come out.
 */
import { ITEM_BY_ID, migrateId, priceOf } from '../data';
import data from '../data/gearScore.json';
import { boardCost } from './ghostCheck';
import type { Board } from './grid';

export interface GearData {
  /** Points at round 7, and how they change toward round 14 (added) and round 1 (taken away). */
  items: Record<string, [number, number]>;
  champions: Record<string, [number, number]>;
  /** Points for 10 gold of board value, 10 gold of shop value, and each purple or better item. */
  gold: [number, number, number];
  /** Starting points per round, round 1 first. */
  base: number[];
  /** Highest score a ghost may have to be an opponent, round 1 first. */
  cap: number[];
}
const DATA = data as unknown as GearData;

/** The round as the points use it: -6/7 at round 1, 0 at round 7, 1 at round 14. */
export const roundPos = (round: number) => (round - 7) / 7;

/** What a board has that costs gold: [board value / 10, shop value of its items / 10, purple or better items]. */
export function goldFeatures(board: Board): [number, number, number] {
  let shop = 0, epics = 0;
  for (const p of board.items) {
    const def = ITEM_BY_ID[migrateId(p.defId)];
    if (!def) continue;
    shop += priceOf(def.id);
    if (def.rarity === 'Epic' || def.rarity === 'Legendary') epics++;
  }
  return [boardCost(board) / 10, shop / 10, epics];
}

const at = (perRound: number[], round: number) => perRound[Math.min(perRound.length, Math.max(1, round)) - 1];

/** The board's gear score at `round`. */
export function gearScore(championId: string, round: number, board: Board): number {
  const pos = roundPos(round);
  const points = (p?: [number, number]) => (p ? p[0] + p[1] * pos : 0);
  let s = at(DATA.base, round) + points(DATA.champions[championId]);
  for (const p of board.items) s += points(DATA.items[migrateId(p.defId)]);
  goldFeatures(board).forEach((v, i) => { s += v * DATA.gold[i]; });
  return s;
}

/** Highest gear score an opponent may have at `round`: the strongest fifth of recorded boards is above it. */
export const gearCap = (round: number): number => at(DATA.cap, round);

/** True when a recorded board is too strong to be handed out as an opponent. */
export const isOverGeared = (championId: string, round: number, board: Board): boolean => gearScore(championId, round, board) > gearCap(round);
