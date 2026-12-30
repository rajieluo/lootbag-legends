import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHAMPION_LIST, FEATURE_CODES, ITEMS, UNRELEASED, devCodeHash, isReleased } from '../src/data';
import { gauntletUnlocked, isItemVisible, isUnlocked, playableChampions, tryDevCode } from '../src/game/devUnlock';
import { GhostPool, type GhostRun } from '../src/game/ghosts';
import { newRun } from '../src/game/run';
import { botChampion } from '../src/game/bot';

const store: Record<string, string> = {};
// Pretend Varrie is unreleased with the code "testcode" (a champion every build has).
const ID = 'varro';

beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k];
  vi.stubGlobal('localStorage', { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; }, removeItem: (k: string) => { delete store[k]; } });
  UNRELEASED[ID] = devCodeHash('testcode');
});
afterEach(() => { delete UNRELEASED[ID]; vi.unstubAllGlobals(); });

const ghost = (championId: string, round: number): GhostRun => {
  const r = newRun(5, championId);
  return {
    v: 1, runId: `g-${championId}-${Math.random()}`, championId, source: 'player', build: 'test',
    createdAt: 1, updatedAt: 1, ownerId: null,
    rounds: { [round]: { round, wins: 0, lives: 5, board: structuredClone(r.board) } },
  };
};

describe('dev unlock for unreleased champions', () => {
  it("hides a locked champion's items (Legendary) until the champion is unlocked; neutral items always show", () => {
    const own = ITEMS.filter((i) => i.champion === ID);
    expect(own.length).toBeGreaterThan(0);
    expect(own.every((i) => !isItemVisible(i))).toBe(true);
    expect(isItemVisible(ITEMS.find((i) => !i.champion))).toBe(true);
    expect(ITEMS.filter((i) => i.champion === 'burdock' && i.seed).every((i) => !isItemVisible(i))).toBe(true);
    tryDevCode('testcode');
    expect(own.every((i) => isItemVisible(i))).toBe(true);
  });

  it('Rex is unreleased; codes ignore case and outer spaces', () => {
    expect(isReleased('rex')).toBe(false);
    expect(devCodeHash(' TestCode ')).toBe(devCodeHash('testcode'));
    expect(devCodeHash('testcode2')).not.toBe(devCodeHash('testcode'));
  });

  it('hides an unreleased champion until its code is entered, and the code toggles it', () => {
    expect(playableChampions().some((c) => c.id === ID)).toBe(false);
    expect(tryDevCode('Roger')).toBeNull();
    expect(tryDevCode('TestCode')).toMatchObject({ championId: ID, unlocked: true });
    expect(isUnlocked(ID)).toBe(true);
    expect(playableChampions().some((c) => c.id === ID)).toBe(true);
    expect(tryDevCode('testcode')).toMatchObject({ championId: ID, unlocked: false });
    expect(isUnlocked(ID)).toBe(false);
  });

  it('keeps unreleased ghosts out of the pool unless this device unlocked the champion', async () => {
    const pool = new GhostPool();
    const dev = ghost(ID, 1), normal = ghost('brakka', 1);
    await pool.use({ kind: 'memory', load: async () => [dev, normal], save: async () => {} });
    const run = newRun(9, 'brakka');
    expect(pool.matchup(run).ghosts.map((g) => g.runId)).toEqual([normal.runId]);
    tryDevCode('testcode');
    expect(pool.matchup(run).ghosts.map((g) => g.runId).sort()).toEqual([dev.runId, normal.runId].sort());
  });

  it('released champions are unaffected and bots only play released champions', () => {
    for (const c of CHAMPION_LIST) if (c.id !== ID && !(c.id in UNRELEASED)) expect(isUnlocked(c.id)).toBe(true);
    // Unreleased champions (Rex, Burdock) are never bots.
    for (let s = 0; s < 300; s++) expect(['rex', 'burdock']).not.toContain(botChampion(s));
  });
});

describe('Duo Gauntlet code lock (Roger, Dec 30)', () => {
  it('is locked until its code is entered, and hides the Gauntlet-only items meanwhile', () => {
    const real = FEATURE_CODES.gauntlet;
    FEATURE_CODES.gauntlet = devCodeHash('testmode');
    const potion = ITEMS.find((i) => i.gauntletOnly)!;
    expect(gauntletUnlocked()).toBe(false);
    expect(isItemVisible(potion)).toBe(false);
    const r = tryDevCode(' TestMode ');
    expect(r).toMatchObject({ championId: 'gauntlet', unlocked: true, feature: true });
    expect(gauntletUnlocked()).toBe(true);
    expect(isItemVisible(potion)).toBe(true);
    expect(tryDevCode('testmode')?.unlocked).toBe(false);
    expect(gauntletUnlocked()).toBe(false);
    FEATURE_CODES.gauntlet = real;
  });
});
