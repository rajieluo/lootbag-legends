import { describe, expect, it } from 'vitest';
import { CHAMPIONS, CHAMPION_LIST, ITEM_BY_ID } from '../src/data';
import { WINNING_BOARDS } from '../src/data/winningBoards';
import { restoreBoard } from '../src/game/ghosts';
import { isReleased } from '../src/data/release';

// If one of these fails after an item change, rerun scripts/winning-boards.ts to pick boards that still work.
describe('winning boards in the build guide', () => {
  it('every released champion has one to three', () => {
    for (const id of CHAMPION_LIST.map((c) => c.id).filter(isReleased)) {
      expect(WINNING_BOARDS[id]?.length, id).toBeGreaterThan(0);
      expect(WINNING_BOARDS[id].length, id).toBeLessThanOrEqual(3);
    }
  });

  it('are boards a player can still build today', () => {
    for (const [champ, boards] of Object.entries(WINNING_BOARDS)) {
      expect(CHAMPIONS[champ], champ).toBeDefined();
      for (const { board, round } of boards) {
        const back = restoreBoard(board);
        expect(back.dropped, `${champ} round ${round}`).toEqual([]);
        // Nothing had to move either, so the picture is the board as it was played.
        const spots = (b: typeof board) => b.items.map((i) => `${i.defId} ${i.x},${i.y},${i.rot}`);
        expect(spots(back.board)).toEqual(spots(board));
        for (const it of board.items) {
          const def = ITEM_BY_ID[it.defId];
          expect(def.retired, it.defId).toBeFalsy();
          expect(!def.champion || def.champion === champ, it.defId).toBe(true);
        }
      }
    }
  });

  it('list their big items in the order the player got them', () => {
    for (const boards of Object.values(WINNING_BOARDS))
      for (const { board, order, round } of boards) {
        const big = new Set(board.items.map((i) => i.defId).filter((id) => ['Epic', 'Legendary'].includes(ITEM_BY_ID[id].rarity)));
        expect(new Set(order.map((o) => o.item))).toEqual(big);
        order.forEach((o, i) => {
          expect(o.round).toBeGreaterThanOrEqual(order[i - 1]?.round ?? 1);
          expect(o.round).toBeLessThanOrEqual(round);
        });
      }
  });
});
