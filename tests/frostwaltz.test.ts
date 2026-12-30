import { describe, expect, it } from 'vitest';
import { simulate, computeStats, BASE_CRIT_MULT } from '../src/sim/combat';
import { RECIPES, ITEM_BY_ID, CHAMPIONS } from '../src/data';
import { cellCount } from '../src/game/grid';
import type { Board, Placed } from '../src/game/grid';

// Frostwaltz Fan (Roger, Dec 1): the mage Specter Waltz. Skills and the ultimate can crit, and those crits deal 2x.
// Dec 22 (Roger): 2x needs another ability crit item in the bag (Boundless Orb, Boundless Edge); otherwise the Fan crits for 1.5x.
const board = (champ: string, extra: string[]): Board => ({
  bags: [],
  items: [...CHAMPIONS[champ].starter, ...extra].map((d, i): Placed => ({ uid: i + 1, defId: d, x: i * 3, y: 20, rot: 0 })),
});
const fighter = (champ: string, extra: string[] = [], round = 6) => ({ name: champ, championId: champ, round, board: board(champ, extra) });

/** Crit / non-crit damage ratio for one named hit across many seeds. */
function critRatio(champ: string, items: string[], pick: (skill: string | undefined) => boolean) {
  const crit = new Set<number>(), plain = new Set<number>();
  for (let seed = 1; seed <= 40; seed++) {
    for (const e of simulate(fighter(champ, items), fighter('brakka'), seed).events)
      if (e.kind === 'hit' && e.side === 0 && pick(e.skill)) (e.crit ? crit : plain).add(e.amount);
  }
  expect(crit.size).toBeGreaterThan(0);
  expect(plain.size).toBeGreaterThan(0);
  return Math.max(...crit) / Math.max(...plain);
}

describe('Frostwaltz Fan', () => {
  it('builds from Zephyr Blade + Rimeguard Buckler, giving Rimeguard a second path', () => {
    expect(RECIPES).toContainEqual({ a: 'zephyr_charm', b: 'rimeguard_buckler', result: 'frostwaltz_fan' });
    expect(RECIPES.filter((r) => r.a === 'rimeguard_buckler' || r.b === 'rimeguard_buckler')).toHaveLength(2);
    const d = ITEM_BY_ID.frostwaltz_fan;
    expect(d.rarity).toBe('Epic');
    expect(d.tags).toContain('Magic');
    expect(d.desc).toContain('Unique');
    expect(cellCount('frostwaltz_fan')).toBe(7);
  });

  it('turns on skill crits: 1.5x alone, 2x with another ability crit item, basic attack crits stay 1.75x', () => {
    const alone = computeStats('lyra', 6, board('lyra', ['frostwaltz_fan']));
    expect(alone.skillCrit).toBe(true);
    expect(alone.skillCritMult).toBe(1.5);
    expect(alone.critMult).toBe(BASE_CRIT_MULT);
    expect(alone.ap).toBeGreaterThanOrEqual(15);
    for (const other of ['boundless_orb', 'boundless_edge'])
      expect(computeStats('lyra', 6, board('lyra', ['frostwaltz_fan', other])).skillCritMult).toBe(2);
    // Plain crit chance and Specter Waltz do not count, and neither does a second Fan (Unique).
    for (const other of ['agility_cloak', 'lucky_coin', 'zephyr_charm', 'tempest_bow', 'specter_waltz', 'frostwaltz_fan'])
      expect(computeStats('lyra', 6, board('lyra', ['frostwaltz_fan', other])).skillCritMult).toBe(1.5);
    // Crit builds without the Fan are unchanged.
    expect(computeStats('lyra', 6, board('lyra', ['boundless_orb'])).skillCritMult).toBe(BASE_CRIT_MULT);
  });

  it('deals those multipliers in a fight', () => {
    expect(critRatio('lyra', ['frostwaltz_fan'], (s) => s === 'Arcane Lance')).toBeCloseTo(1.5, 1);
    expect(critRatio('lyra', ['frostwaltz_fan', 'boundless_orb'], (s) => s === 'Arcane Lance')).toBeCloseTo(2, 1);
  });

  it('crit damage does not stack', () => {
    expect(computeStats('kesh', 6, board('kesh', ['frostwaltz_fan', 'boundless_orb', 'specter_waltz'])).skillCritMult).toBe(2);
    // Specter Waltz with Boundless Orb still makes skill crits 2x, as before.
    expect(computeStats('kesh', 6, board('kesh', ['boundless_orb', 'specter_waltz'])).skillCritMult).toBe(2);
    expect(computeStats('kesh', 6, board('kesh', ['boundless_orb'])).skillCritMult).toBe(BASE_CRIT_MULT);
  });

  it('converts crit: Kesh skill crits hit 1.5x with just the Fan, and his basic attacks never crit, even with Specter Waltz', () => {
    expect(critRatio('kesh', ['frostwaltz_fan'], (s) => s === 'Shadowstep')).toBeCloseTo(1.5, 1);
    for (const items of [['frostwaltz_fan'], ['frostwaltz_fan', 'specter_waltz', 'agility_cloak']]) {
      expect(computeStats('kesh', 6, board('kesh', items)).autoCrit).toBe(false);
      for (let seed = 1; seed <= 20; seed++)
        for (const e of simulate(fighter('kesh', items), fighter('brakka'), seed).events)
          if (e.kind === 'hit' && e.side === 0 && e.skill === undefined) expect(e.crit).toBe(false);
    }
  });

  it('without the Fan, basic attacks still crit as before', () => {
    expect(computeStats('kesh', 6, board('kesh', ['boundless_orb'])).autoCrit).toBe(true);
    expect(critRatio('kesh', ['specter_waltz'], (s) => s === undefined)).toBeGreaterThan(1.85);
  });

  it('is a Magic item only (not a Weapon) and keeps Rimeguard armor (30); converted crit keeps it mage-only', () => {
    const d = ITEM_BY_ID.frostwaltz_fan;
    expect(d.tags).not.toContain('Weapon');
    expect(d.stats?.armor).toBe(30);
    expect(d.critToSkills).toBe(true);
  });
});
