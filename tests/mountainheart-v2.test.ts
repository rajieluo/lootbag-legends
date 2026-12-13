import { describe, expect, it } from 'vitest';
import { ITEM_BY_ID, RECIPES } from '../src/data';
import { recipeFor, cellCount, size, shapeCells } from '../src/game/grid';
import { itemPoolFor } from '../src/game/bot';
import { restoreBoard } from '../src/game/ghosts';
import { simulate } from '../src/sim/combat';

describe('Mountainheart v2 (Roger, Dec 7)', () => {
  it('Ogre\'s Sash + Troll Hide builds v2, nothing builds the old one', () => {
    expect(recipeFor('ogre_sash', 'troll_hide')).toBe('mountainheart_v2');
    expect(RECIPES.some((r) => r.result === 'mountainheart')).toBe(false);
  });

  it('is a 3x3 heart missing its top-right corner, 70 HP and +50 for others', () => {
    expect(size('mountainheart_v2', 0)).toEqual({ w: 3, h: 3 });
    expect(cellCount('mountainheart_v2')).toBe(8);
    expect(shapeCells('mountainheart_v2', 0)).not.toContainEqual([2, 0]);
    expect(ITEM_BY_ID.mountainheart_v2.stats).toMatchObject({ hp: 70 });
    expect(ITEM_BY_ID.mountainheart_v2.noGrowthHp).toBe(50);
  });

  it('the old Mountainheart is retired: never offered, but old boards keep it', () => {
    for (const ch of ['pebble', 'brakka']) {
      const pool = itemPoolFor(ch).map((i) => i.id);
      expect(pool).toContain('mountainheart_v2');
      expect(pool).not.toContain('mountainheart');
    }
    const { board, dropped } = restoreBoard({
      bags: [{ uid: 1, defId: 'backpack', x: 0, y: 0, rot: 0 }],
      items: [{ uid: 2, defId: 'mountainheart', x: 0, y: 0, rot: 0 }],
    });
    expect(board.items.map((i) => i.defId)).toEqual(['mountainheart']);
    expect(dropped).toEqual([]);
  });
});

describe('Mountainheart effects are Unique across the old item and v2 (Roger, Dec 7)', () => {
  const board = (ids: string[]) => ({
    bags: [],
    items: ids.map((defId, k) => ({ uid: 100 + k, defId, x: 40 + k * 4, y: 40, rot: 0 as const })),
  });
  const fight = (champ: string, ids: string[]) =>
    simulate({ name: 'a', championId: champ, round: 5, board: board(ids) }, { name: 'b', championId: 'brakka', round: 5, board: board([]) }, 1);

  it('Pebble gets +2 starting Growth once, not once per kind', () => {
    const g0 = (ids: string[]) => fight('pebble', ids).events.find((e) => e.kind === 'grow' && e.t === 0 && e.side === 0);
    expect(g0(['mountainheart', 'mountainheart_v2'])).toMatchObject({ stacks: 2 });
    expect(g0(['mountainheart_v2', 'mountainheart_v2'])).toMatchObject({ stacks: 2 });
  });

  it('other champions get the +50 HP once, while flat HP still stacks', () => {
    const hp = (ids: string[]) => fight('brakka', ids).snapshots[0].maxHp[0];
    const none = hp([]);
    expect(hp(['mountainheart_v2']) - none).toBe(70 + 50);
    expect(hp(['mountainheart_v2', 'mountainheart_v2']) - none).toBe(70 + 70 + 50);
    expect(hp(['mountainheart', 'mountainheart_v2']) - none).toBe(50 + 70 + 50);
  });
});
