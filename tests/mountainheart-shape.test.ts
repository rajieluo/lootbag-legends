import { describe, expect, it } from 'vitest';
import { newRun, refitBoard } from '../src/game/run';
import { restoreBoard } from '../src/game/ghosts';
import { canPlaceItem, cellCount, size, type Board } from '../src/game/grid';
import { sellValue } from '../src/data';

// Mountainheart was a 2x3 rectangle; Roger (Dec 7) nerfed it to an 8-cell heart: ##.## / .###. / ..#..
const oldBoard = (): Board => ({
  bags: [{ uid: 1, defId: 'backpack', x: 0, y: 0, rot: 0 }],
  items: [
    { uid: 2, defId: 'mountainheart', x: 0, y: 0, rot: 0 }, // old 2x3 spot: the heart pokes out of the 4x3 backpack
    { uid: 3, defId: 'garnet_shard', x: 2, y: 0, rot: 0 },
  ],
});

describe('Mountainheart heart shape', () => {
  it('is an 8-cell heart, 5 wide and 3 tall', () => {
    expect(cellCount('mountainheart')).toBe(8);
    expect(size('mountainheart', 0)).toEqual({ w: 5, h: 3 });
  });

  it('old saved runs move it to storage when the backpack has no room, keeping the other items', () => {
    const run = newRun(1, 'pebble');
    run.board = oldBoard();
    run.bench = [];
    refitBoard(run);
    expect(run.board.items.map((i) => i.defId)).toEqual(['garnet_shard']);
    expect(run.bench.map((b) => b.defId)).toEqual(['mountainheart']);
  });

  it('old saved runs move it to a free backpack spot when one exists', () => {
    const run = newRun(1, 'pebble');
    run.board = { bags: [{ uid: 1, defId: 'backpack', x: 0, y: 0, rot: 0 }, { uid: 9, defId: 'satchel', x: 4, y: 0, rot: 0 }], items: [{ uid: 2, defId: 'mountainheart', x: 0, y: 0, rot: 0 }] };
    refitBoard(run);
    expect(run.board.items).toHaveLength(1);
    expect(canPlaceItem({ ...run.board, items: [] }, run.board.items[0])).toBe(true);
  });

  it('is sold when neither the backpack nor storage has room', () => {
    const run = newRun(1, 'pebble');
    run.board = oldBoard();
    run.bench = Array.from({ length: 8 }, (_, i) => ({ uid: 100 + i, defId: 'garnet_shard', rot: 0 as const }));
    const gold = run.gold;
    refitBoard(run);
    expect(run.board.items.map((i) => i.defId)).toEqual(['garnet_shard']);
    expect(run.gold).toBe(gold + sellValue('mountainheart'));
  });

  it('old ghost boards still load: the heart is moved or dropped, the rest stays', () => {
    const { board, dropped } = restoreBoard(oldBoard());
    expect(board.items.map((i) => i.defId)).toContain('garnet_shard');
    expect(dropped).toEqual(['Mountainheart']); // 4x3 backpack with a shard has no room for the heart
    const roomy = restoreBoard({ ...oldBoard(), bags: [...oldBoard().bags, { uid: 9, defId: 'satchel', x: 4, y: 0, rot: 0 }] });
    expect(roomy.board.items.map((i) => i.defId).sort()).toEqual(['garnet_shard', 'mountainheart']);
  });
});
