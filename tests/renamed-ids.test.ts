import { describe, expect, it } from 'vitest';
import { ITEM_BY_ID, migrateId } from '../src/data';
import type { Board } from '../src/game/grid';
import { loadRun, newRun, saveRun } from '../src/game/run';
import { restoreBoard } from '../src/game/ghosts';
import { drawableBoard } from '../src/game/runHistory';
import { replaySetup } from '../src/game/replay';
import { decodeBoard, encodeBoard } from '../src/game/shareRun';

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

// Dec 6: ids renamed to match the in-game names. Old saves, ghosts, history, replays and links must keep working.
const RENAMES: [string, string][] = [['giants_belt', 'titans_girdle'], ['blasting_wand', 'sparkcaster_wand']];

/** Hektor's starting board (two Sparkcaster Wands) with Sparkcaster Wand written under its old id. */
function oldBoard(): Board {
  const b = structuredClone(newRun(5, 'hektor').board);
  expect(b.items.some((p) => p.defId === 'sparkcaster_wand')).toBe(true);
  for (const p of b.items) if (p.defId === 'sparkcaster_wand') p.defId = 'blasting_wand';
  return b;
}
const wands = (b: Board | null | undefined) => (b?.items ?? []).filter((p) => p.defId === 'sparkcaster_wand').length;

describe('renamed item ids', () => {
  it('maps the old ids to the new ones, and only the new ids exist', () => {
    for (const [old, now] of RENAMES) {
      expect(migrateId(old)).toBe(now);
      expect(ITEM_BY_ID[old]).toBeUndefined();
      expect(ITEM_BY_ID[now]).toBeDefined();
    }
    expect(ITEM_BY_ID.titans_girdle.name).toBe("Titan's Girdle");
    expect(ITEM_BY_ID.sparkcaster_wand.name).toBe('Sparkcaster Wand');
  });

  it('old saved runs load with the new ids (board, storage, shop, build target)', () => {
    const run = newRun(5, 'hektor');
    for (const p of run.board.items) if (p.defId === 'sparkcaster_wand') p.defId = 'blasting_wand';
    run.bench.push({ uid: 900, defId: 'giants_belt', rot: 0 } as never);
    run.shop[0] = { defId: 'giants_belt', locked: true };
    run.target = 'giants_belt';
    saveRun(run);
    const back = loadRun()!;
    expect(wands(back.board)).toBeGreaterThan(0);
    expect(back.bench.some((p) => p.defId === 'titans_girdle')).toBe(true);
    expect(back.shop[0].defId).toBe('titans_girdle');
    expect(back.target).toBe('titans_girdle');
  });

  it('old ghosts, past runs and replays keep the renamed items', () => {
    const b = oldBoard();
    const n = b.items.filter((p) => p.defId === 'blasting_wand').length;
    const restored = restoreBoard(b);
    expect(restored.dropped).toEqual([]);
    expect(wands(restored.board)).toBe(n);
    expect(wands(drawableBoard(b))).toBe(n);
    const r = replaySetup({ round: 1, won: true, enemy: 'x', champions: ['hektor', 'hektor'], board: b, enemyBoard: b, seed: 1 }, '')!;
    expect(wands(r.setup.playerBoard)).toBe(n);
  });

  it('old share links (board codes hashed from the old ids) decode to the new ids', () => {
    const b = oldBoard();
    expect(wands(decodeBoard(encodeBoard(b)))).toBe(b.items.filter((p) => p.defId === 'blasting_wand').length);
    const girdle = decodeBoard(encodeBoard({ bags: [], items: [{ uid: 1, defId: 'giants_belt', x: 0, y: 0, rot: 0 }] } as Board));
    expect(girdle?.items[0].defId).toBe('titans_girdle');
  });
});
