import { beforeAll, describe, expect, it, vi } from 'vitest';

/** Season 1 switched on for this file only, so its recipes are live. */
let run: typeof import('../src/game/run');
let grid: typeof import('../src/game/grid');
let data: typeof import('../src/data');
beforeAll(async () => {
  vi.stubEnv('VITE_SEASON', '1');
  vi.resetModules();
  data = await import('../src/data');
  grid = await import('../src/game/grid');
  run = await import('../src/game/run');
});

describe('the three-part recipe with Season 1 on', () => {
  const start = (bench: string[]) => {
    const r = run.newRun(7, 'brakka');
    r.board.items = [];
    r.bench = bench.map((defId, i) => ({ uid: 900 + i, defId, rot: 0 as const }));
    return r;
  };
  it('Season 1 is on and the recipe is live', () => {
    expect(data.ACTIVE_ITEM_SEASON).toBe(1);
    expect(data.RECIPES.some((r) => r.result === 'threefold_warblade' && r.c)).toBe(true);
  });
  it('two parts do nothing without the third', () => {
    const r = start(['twinquiver', 'war_hammer']);
    expect(run.combineOnto(r, 900, 901).ok).toBe(false);
    expect(r.bench.map((i) => i.defId)).toEqual(['twinquiver', 'war_hammer']);
  });
  it('dropping any part on another uses up all three', () => {
    for (const [a, b] of [[900, 901], [901, 902], [902, 900]]) {
      const r = start(['spellstring_bow', 'twinquiver', 'war_hammer', 'wooden_sword']);
      const res = run.combineOnto(r, a, b);
      expect(res).toMatchObject({ ok: true, result: 'threefold_warblade' });
      expect(r.bench.map((i) => i.defId).sort()).toEqual(['threefold_warblade', 'wooden_sword']);
    }
  });
  it('two-part recipes still win over a three-part match, and Echoing Lantern uses its Season 1 path', () => {
    expect(grid.recipeFor('war_hammer', 'ogre_sash')).toBe('colossus_maul');
    expect(grid.recipeFor('spellstring_bow', 'wraith_cowl')).toBe('echoing_lantern');
    expect(grid.recipeFor('runic_codex', 'wraith_cowl')).toBeNull();
    expect(grid.tripleFor('twinquiver', 'war_hammer')).toEqual({ result: 'threefold_warblade', third: 'spellstring_bow' });
  });
  it('the build target lists all three parts', async () => {
    const { planFor } = await import('../src/game/target');
    expect(planFor('threefold_warblade', []).tree.parts).toHaveLength(3);
  });
});
