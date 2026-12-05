import { describe, expect, it } from 'vitest';
import { DOOM_PRESETS, bigItemCount, doomBattle, doomBoard, doomDue, doomTier, markDoomEarned } from '../src/game/doomEvent';
import { isPlayable, isUnlocked, lockedChampions } from '../src/game/devUnlock';
import { UNRELEASED } from '../src/data';
import { cellsOf } from '../src/game/grid';
import { ITEM_BY_ID } from '../src/data';
import { newRun, newTutorialRun } from '../src/game/run';

describe('Doom event', () => {
  it('each preset has its tier of Epic/Legendary items and packs into the board', () => {
    for (const tier of [4, 5, 6] as const) {
      expect(DOOM_PRESETS[tier]).toHaveLength(tier);
      for (const id of DOOM_PRESETS[tier]) expect(['Epic', 'Legendary']).toContain(ITEM_BY_ID[id]?.rarity);
      const b = doomBoard(tier);
      expect(bigItemCount(b)).toBe(tier);
      for (const id of ['apple', 'stamina_tonic', 'health_potion']) expect(b.items.some((i) => i.defId === id)).toBe(true);
      const seen = new Set<string>();
      for (const it of b.items) for (const [x, y] of cellsOf(it)) {
        expect(x >= 0 && y >= 0 && x < 9 && y < 6).toBe(true);
        expect(seen.has(`${x},${y}`)).toBe(false);
        seen.add(`${x},${y}`);
      }
      expect(b.upgrades).toEqual(['a1', 'a2', 'ult']);
    }
  });

  it('tier follows the player board, clamped to 4-6', () => {
    const board = (n: number) => ({ bags: [], items: Array.from({ length: n }, (_, i) => ({ uid: i, defId: 'wizards_overhat', x: 0, y: 0, rot: 0 as const })) });
    expect(doomTier(board(0))).toBe(4);
    expect(doomTier(board(5))).toBe(5);
    expect(doomTier(board(9))).toBe(6);
  });

  it('the Doom fight runs against Hektor and leaves the run alone', () => {
    const run = newRun(7, 'brakka');
    run.lives = 0;
    const before = JSON.stringify(run);
    const b = doomBattle(run);
    expect(b.champions).toEqual(['brakka', 'hektor']);
    expect(b.doom?.tier).toBe(4);
    expect(b.result.snapshots.length).toBeGreaterThan(0);
    expect(JSON.stringify(run)).toBe(before);
  });

  it('once released, Hektor is locked until the player meets Doom; his ghosts stay in the pool', () => {
    const code = UNRELEASED.hektor;
    const store = new Map<string, string>();
    const g = globalThis as { localStorage?: unknown };
    const had = g.localStorage;
    g.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    try {
      // Unreleased: no event for players, dev unlock path unchanged.
      expect(doomDue(newRun(1, 'brakka'))).toBe(false);
      delete UNRELEASED.hektor;
      expect(isPlayable('hektor')).toBe(false);
      expect(isUnlocked('hektor')).toBe(true);
      expect(lockedChampions().map((c) => c.id)).toEqual(['hektor']);
      expect(doomDue(newRun(1, 'brakka'))).toBe(true);
      expect(doomDue(newTutorialRun())).toBe(false);
      markDoomEarned();
      expect(isPlayable('hektor')).toBe(true);
      expect(lockedChampions()).toEqual([]);
      expect(doomDue(newRun(1, 'brakka'))).toBe(false);
    } finally {
      UNRELEASED.hektor = code;
      g.localStorage = had;
    }
  });
});
