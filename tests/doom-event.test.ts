import { describe, expect, it } from 'vitest';
import { DOOM_PRESETS, bigItemCount, doomBattle, doomBoard, doomDue, doomTier, markDoomEarned } from '../src/game/doomEvent';
import { isPlayable, isUnlocked, lockedChampions, playableChampions, tryDevCode } from '../src/game/devUnlock';
import { UNLOCK_CODES, UNRELEASED, devCodeHash, isReleased } from '../src/data';
import { cellsOf } from '../src/game/grid';
import { ITEM_BY_ID } from '../src/data';
import { newRun, newTutorialRun, opponentPool } from '../src/game/run';
import { botChampion } from '../src/game/bot';
import { GhostPool, type GhostRun } from '../src/game/ghosts';
import { canFace } from '../src/game/devUnlock';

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

  it('Hektor is released but locked until the player meets Doom', () => {
    const store = new Map<string, string>();
    const g = globalThis as { localStorage?: unknown };
    const had = g.localStorage;
    g.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    try {
      expect(isReleased('hektor')).toBe(true);
      expect('hektor' in UNRELEASED).toBe(false);
      // A new player: Hektor shows locked and can't be picked (isUnlocked is only the release/dev check).
      expect(isPlayable('hektor')).toBe(false);
      expect(playableChampions().map((c) => c.id)).not.toContain('hektor');
      expect(isUnlocked('hektor')).toBe(true);
      expect(lockedChampions().map((c) => c.id)).toContain('hektor');
      // Doom arrives after any finished run, never the tutorial.
      expect(doomDue(newRun(1, 'brakka'))).toBe(true);
      expect(doomDue(newTutorialRun())).toBe(false);
      expect(doomDue(null)).toBe(false);
      // Meeting Doom (win or lose) unlocks him for good, and the event stops.
      markDoomEarned();
      expect(isPlayable('hektor')).toBe(true);
      expect(playableChampions().map((c) => c.id)).toContain('hektor');
      expect(lockedChampions().map((c) => c.id)).not.toContain('hektor');
      expect(doomDue(newRun(1, 'brakka'))).toBe(false);
    } finally {
      g.localStorage = had;
    }
  });

  it("Hektor's dev code still skips the unlock on a fresh device", () => {
    const code = UNLOCK_CODES.hektor;
    const store = new Map<string, string>();
    const g = globalThis as { localStorage?: unknown };
    const had = g.localStorage;
    g.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    try {
      expect(code).toMatch(/^[0-9a-f]{8}$/);
      UNLOCK_CODES.hektor = devCodeHash('testcode');
      expect(isPlayable('hektor')).toBe(false);
      expect(tryDevCode('testcode')).toMatchObject({ championId: 'hektor', unlocked: true });
      expect(isPlayable('hektor')).toBe(true);
      expect(lockedChampions().map((c) => c.id)).not.toContain('hektor');
    } finally {
      UNLOCK_CODES.hektor = code;
      g.localStorage = had;
    }
  });

  it('no Hektor opponents, bot or ghost, until this player has met Doom (Roger, Dec 9)', async () => {
    const store = new Map<string, string>();
    const g = globalThis as { localStorage?: unknown };
    const had = g.localStorage;
    g.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    const ghost = (championId: string): GhostRun => ({
      v: 1, runId: `g-${championId}`, championId, source: 'player', build: 'test', createdAt: 1, updatedAt: 1, ownerId: null,
      rounds: { 1: { round: 1, wins: 0, lives: 5, board: structuredClone(newRun(5, championId).board) } },
    });
    try {
      expect(canFace('hektor')).toBe(false);
      expect(canFace('brakka')).toBe(true);
      const seen = new Set<string>();
      for (let s = 0; s < 400; s++) seen.add(botChampion(s, canFace));
      expect(seen.has('hektor')).toBe(false);
      const pool = new GhostPool();
      const doom = ghost('hektor'), other = ghost('brakka');
      await pool.use({ kind: 'memory', load: async () => [doom, other], save: async () => {} });
      const run = newRun(9, 'brakka');
      expect(pool.matchup(run).ghosts.map((r) => r.runId)).toEqual([other.runId]);
      // The shop's opponent pool (bots fill the empty slots) never shows Hektor either.
      for (let seed = 1; seed < 40; seed++) expect(opponentPool(newRun(seed, 'brakka')).map((o) => o.championId)).not.toContain('hektor');
      markDoomEarned();
      expect(canFace('hektor')).toBe(true);
      expect(pool.matchup(run).ghosts.map((r) => r.runId).sort()).toEqual([doom.runId, other.runId].sort());
      seen.clear();
      for (let s = 0; s < 400; s++) seen.add(botChampion(s, canFace));
      expect(seen.has('hektor')).toBe(true);
    } finally {
      g.localStorage = had;
    }
  });
});
