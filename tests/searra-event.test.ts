import { describe, expect, it } from 'vitest';
import { SEARRA_PRESETS, searraArrives, searraBoard } from '../src/game/searraEvent';
import { bigItemCount } from '../src/game/doomEvent';
import { ITEM_BY_ID } from '../src/data';
import { cellsOf } from '../src/game/grid';

const run = {};

describe("Searra's arrival", () => {
  it('a fresh account meets her after its third run', () => {
    expect([1, 2, 3].map((n) => searraArrives(run, n, false, false))).toEqual([false, false, true]);
  });
  it('a player with more than three runs meets her after the next one', () => {
    expect(searraArrives(run, 41, false, false)).toBe(true);
  });
  it('never twice, never on a tutorial or daily run, and Doom goes first', () => {
    expect(searraArrives(run, 5, true, false)).toBe(false);
    expect(searraArrives({ tutorial: true } as never, 5, false, false)).toBe(false);
    expect(searraArrives({ daily: { day: '2026-12-21' } } as never, 5, false, false)).toBe(false);
    expect(searraArrives(run, 5, false, true)).toBe(false);
    expect(searraArrives(run, 6, false, false)).toBe(true);
  });
  it('each build has its tier of Epic/Legendary items, the three consumables, and packs into the board', () => {
    for (const tier of [4, 5, 6] as const) {
      expect(SEARRA_PRESETS[tier]).toHaveLength(tier);
      for (const id of SEARRA_PRESETS[tier]) expect(['Epic', 'Legendary']).toContain(ITEM_BY_ID[id]?.rarity);
      const b = searraBoard(tier);
      expect(bigItemCount(b)).toBe(tier);
      for (const id of ['apple', 'stamina_tonic', 'health_potion']) expect(b.items.some((i) => i.defId === id)).toBe(true);
      const seen = new Set<string>();
      for (const it of b.items) for (const [x, y] of cellsOf(it)) {
        expect(x >= 0 && y >= 0 && x < 9 && y < 6).toBe(true);
        expect(seen.has(`${x},${y}`)).toBe(false);
        seen.add(`${x},${y}`);
      }
    }
    expect(SEARRA_PRESETS[6]).toContain('emberheart_crest');
  });
});
