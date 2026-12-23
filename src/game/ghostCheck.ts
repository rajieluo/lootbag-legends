/**
 * Ghost legality check (Roger, Dec 5 security audit).
 *
 * The game runs in the player's browser, so anyone can upload a made-up board to the shared ghost
 * pool (say, three Legendaries on round 1). Before a loaded ghost is fought, each recorded round is
 * checked against what a real run could have at that round, and rounds that fail are dropped:
 *   - the record going in is possible (wins 0-9, lives 1-5, no more wins than fights so far);
 *   - every champion item belongs to the ghost's champion;
 *   - no item comes from a season that isn't active on this device (data/seasons.ts);
 *   - items that can only be bought (not combined) are offered by that round (Rares from 3, Epics
 *     from 6, Legendaries from 9), except the champion's starters (Rex starts with a Lucky Coin);
 *   - Hektor-style upgrades aren't picked before they're due;
 *   - the board's gold value (bags, plus items at their cheapest: bought or combined) fits within
 *     the most gold a run could have earned by then (start gold, every round's income, a win bonus
 *     every round, Lucky Coin-style income from round 2, and the starter items' worth as slack).
 * It is generous on purpose: an honest board must never fail, so it only catches boards that are
 * clearly impossible. Unknown item ids are skipped here; restoreBoard drops them anyway.
 */
import { BAG_BY_ID, CHAMPIONS, ITEM_BY_ID, RARITY_MIN_ROUND, craftCost, migrateId, priceOf, seasonReached } from '../data';
import type { Board } from './grid';
import { picksDue } from './upgrades';
import { incomeFor, START_GOLD, START_LIVES, WINS_TO_WIN } from './run';

/** Cheapest way to own an item: buy it, or buy and combine its parts. */
const cheapest = (id: string): number => {
  const c = craftCost(id);
  return c === null ? priceOf(id) : Math.min(priceOf(id), c);
};

/** Most gold a run can have earned by the shop of `round` (before the fight), not counting item income. */
export function maxGoldBy(round: number): number {
  let g = START_GOLD;
  for (let r = 2; r <= round; r++) g += incomeFor(r) + 1; // income + a win bonus every round
  return g;
}

/** Gold value of a board: bags at their price, items at their cheapest. */
export function boardCost(board: Board): number {
  let c = 0;
  for (const b of board?.bags ?? []) if (BAG_BY_ID[b.defId]) c += priceOf(b.defId);
  for (const i of board?.items ?? []) {
    const id = migrateId(i.defId);
    if (ITEM_BY_ID[id]) c += cheapest(id);
  }
  return c;
}

/** Why a recorded round can't come from a real run, or null if it could. */
export function ghostRoundProblem(
  championId: string, round: number, wins: number, lives: number, board: Board,
  /** Daily twists: gold on top of the normal budget, shops rolling this many rounds ahead, and items a run may start with. */
  opts: { extraGold?: number; shopShift?: number; starters?: string[] } = {},
): string | null {
  const champ = CHAMPIONS[championId];
  if (!champ) return 'unknown champion';
  if (!Number.isInteger(round) || round < 1 || round > 40) return 'bad round';
  if (!Number.isInteger(wins) || wins < 0 || wins >= WINS_TO_WIN || wins > round - 1) return 'bad wins';
  if (!Number.isInteger(lives) || lives < 1 || lives > START_LIVES) return 'bad lives';
  const items = board?.items ?? [];
  let coins = 0;
  for (const raw of items) {
    const def = ITEM_BY_ID[migrateId(raw.defId)];
    if (!def) continue;
    if (def.champion && def.champion !== championId) return `${def.name} belongs to another champion`;
    // Season items before their season is live here (someone previewing a season): never fought by other players.
    if (!seasonReached(def.season)) return `${def.name} is not out yet`;
    if (craftCost(def.id) === null && RARITY_MIN_ROUND[def.rarity] > round + (opts.shopShift ?? 0) && !champ.starter.includes(def.id) && !opts.starters?.includes(def.id)) return `${def.name} before round ${RARITY_MIN_ROUND[def.rarity]}`;
    coins += def.goldPerRound ?? 0;
  }
  if ((board?.upgrades?.length ?? 0) > picksDue(championId, round)) return 'upgrades picked early';
  const starterWorth = champ.starter.reduce((s, id) => s + (ITEM_BY_ID[id] ? cheapest(id) : 0), 0);
  // Buy Now, Pay Later (Rex): up to one item of debt, plus the sell value of an item thrown by Demo and Close every round.
  const debt = champ.debt ? 15 + 8 * (round - 1) : 0;
  const budget = maxGoldBy(round) + coins * (round - 1) + starterWorth + debt + (opts.extraGold ?? 0);
  const cost = boardCost(board);
  if (cost > budget) return `board worth ${cost} gold, at most ${budget} possible`;
  return null;
}
