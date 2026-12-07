import { describe, expect, it } from 'vitest';
import { simulate, openHeading, ARENA } from '../src/sim/combat';
import { CHAMPIONS, ITEM_BY_ID, sellValue, devCodeHash, UNRELEASED } from '../src/data';
import { applyResult, buy, canAfford, debtInterest, fight, newRun, reroll } from '../src/game/run';
import { ghostRoundProblem } from '../src/game/ghostCheck';
import type { Board, Placed } from '../src/game/grid';

const board = (items: string[]): Board => ({
  bags: [],
  items: items.map((d, i): Placed => ({ uid: i + 1, defId: d, x: i * 3, y: 20, rot: 0 })),
});
const rex = (items: string[], round = 6) => ({ name: 'rex', championId: 'rex', round, board: board(items) });
const foe = (champ = 'pebble', round = 6) => ({ name: champ, championId: champ, round, board: board(CHAMPIONS[champ].starter) });
const demos = (r: ReturnType<typeof simulate>, side: 0 | 1 = 0) => r.events.filter((e) => e.kind === 'demo' && e.side === side) as { item: string | null; uid: number; gold: number }[];

describe('Rex Revenue: Buy Now, Pay Later', () => {
  it('ships hidden behind the dev code "rex", starting with one Lucky Coin', () => {
    expect(UNRELEASED.rex).toBe(devCodeHash('rex'));
    expect(CHAMPIONS.rex.starter).toEqual(['lucky_coin']);
    expect(CHAMPIONS.rex.debt).toBe(true);
  });

  it('interest is half the debt, rounded up (Roger: -1 -> -2, -3 -> -5)', () => {
    expect([0, 3, -1, -2, -3, -5, -6].map(debtInterest)).toEqual([0, 0, 1, 1, 2, 3, 3]);
  });

  it('buys with any gold above 0, goes into debt, and stops buying while in debt', () => {
    const run = newRun(11, 'rex');
    run.gold = 1;
    run.shop[0] = { defId: 'whetstone', locked: false };
    run.shop[1] = { defId: 'whetstone', locked: false };
    expect(canAfford(run, 6)).toBe(true);
    expect(buy(run, 0).ok).toBe(true);
    expect(run.gold).toBe(1 - 6);
    expect(canAfford(run, 1)).toBe(false);
    expect(buy(run, 1)).toEqual({ ok: false, reason: 'In debt' });
    expect(reroll(run)).toBe(false);
    run.gold = 0;
    expect(canAfford(run, 1)).toBe(false);
  });

  it('other champions still need the full price', () => {
    const run = newRun(11, 'wren');
    run.gold = 1;
    expect(canAfford(run, 6)).toBe(false);
  });

  it('charges the interest when the fight starts', () => {
    const run = newRun(12, 'rex');
    run.gold = -3;
    const setup = fight(run, false);
    expect(setup.interest).toBe(2);
    expect(run.gold).toBe(-5);
  });
});

describe('Rex Revenue: Demo and Close', () => {
  it('fires once per fight and throws the lowest-rarity item, never a Lucky Coin or a Legendary', () => {
    for (let seed = 1; seed <= 15; seed++) {
      const r = simulate(rex(['lucky_coin', 'followup_cadence', 'agility_cloak', 'ga_sword']), foe('pebble', 10), seed);
      const d = demos(r);
      expect(d.length).toBeLessThanOrEqual(1);
      if (d.length) expect(ITEM_BY_ID[d[0].item!].rarity).toBe('Common');
      expect(r.events.filter((e) => e.kind === 'ult' && e.side === 0).length).toBe(d.length);
    }
  });

  it('never throws a consumable', () => {
    for (let seed = 1; seed <= 15; seed++) {
      const r = simulate(rex(['lucky_coin', 'health_potion', 'apple', 'ga_sword']), foe('pebble', 10), seed);
      const d = demos(r);
      if (d.length) expect(d[0].item).toBe('ga_sword');
    }
  });

  it('with only Lucky Coins, throws a coin purse that pays nothing', () => {
    const r = simulate(rex(['lucky_coin', 'lucky_coin']), foe('pebble'), 3);
    const d = demos(r);
    expect(d).toHaveLength(1);
    expect(d[0].item).toBeNull();
    expect(d[0].gold).toBe(0);
  });

  it('marks the enemy at 5% max HP per Lucky Coin, counting at most 5', () => {
    for (const [coins, thr] of [[1, 0.05], [3, 0.15], [7, 0.25]] as const) {
      const r = simulate(rex(Array(coins).fill('lucky_coin').concat(['whetstone'])), foe('pebble', 10), 2);
      const marks = r.snapshots.map((s) => s.mark?.[1] ?? 0).filter((m) => m > 0);
      expect(marks.length).toBeGreaterThan(0);
      expect(marks[0]).toBeCloseTo(thr);
    }
  });

  it('executes a marked enemy that drops to the line', () => {
    let executed = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const r = simulate(rex(['lucky_coin', 'lucky_coin', 'lucky_coin', 'lucky_coin', 'lucky_coin', 'whetstone', 'ga_sword'], 10), foe('brakka', 10), seed);
      const ex = r.events.find((e) => e.kind === 'execute' && e.side === 0);
      if (!ex) continue;
      executed++;
      const at = r.snapshots.findIndex((s) => s.t >= ex.t - 1e-9);
      const before = r.snapshots[Math.max(0, at - 1)];
      expect(before.hp[1] / before.maxHp[1]).toBeLessThan(0.25 + 0.15); // it was near the line a tick earlier
    }
    expect(executed).toBeGreaterThan(0);
  });

  it('after the fight the thrown item leaves the run and pays its sell value; the recorded board keeps it', () => {
    const run = newRun(21, 'rex');
    run.round = 6;
    run.board.items.push({ uid: 900, defId: 'whetstone', x: 3, y: 1, rot: 0 });
    let setup = fight(run, false);
    for (let k = 0; k < 10 && !demos(setup.result).length; k++) {
      run.seed++;
      setup = fight(run, false);
    }
    const d = demos(setup.result)[0];
    expect(d.item).toBe('whetstone');
    const gold = run.gold;
    applyResult(run, setup);
    expect(run.board.items.some((i) => i.uid === 900)).toBe(false);
    expect(setup.playerBoard.items.some((i) => i.uid === 900)).toBe(true);
    expect(setup.sold).toEqual({ item: 'whetstone', gold: sellValue('whetstone') });
    expect(run.gold).toBeGreaterThanOrEqual(gold + sellValue('whetstone'));
  });
});

describe('Rex Revenue: kit', () => {
  it('Slide Deck never rides into a wall', () => {
    const r = CHAMPIONS.rex.body.radius;
    // In the bottom-left corner with the enemy to the upper right: straight away is into the corner.
    const [ux, uy] = openHeading({ x: r + 2, y: ARENA.h - r - 2, radius: r }, -Math.SQRT1_2, Math.SQRT1_2, 200);
    const room = Math.min(ux > 0 ? (ARENA.w - r - r - 2) / ux : Infinity, uy < 0 ? (ARENA.h - r - 2 - r) / -uy : Infinity);
    expect(room).toBeGreaterThan(150);
  });

  it('envelopes reach any range (soft range)', () => {
    expect(CHAMPIONS.rex.auto?.far).toBeGreaterThan(0);
    const r = simulate(rex(['lucky_coin']), foe('wren'), 4);
    expect(r.events.some((e) => e.kind === 'hit' && e.side === 0 && !e.skill)).toBe(true);
  });

  it('Followup Cadence doubles the first basic attack after an ability', () => {
    const plain = simulate(rex(['lucky_coin', 'whetstone']), foe('pebble'), 5);
    const deck = simulate(rex(['lucky_coin', 'whetstone', 'followup_cadence']), foe('pebble'), 5);
    const autos = (r: ReturnType<typeof simulate>) => r.events.filter((e) => e.kind === 'hit' && e.side === 0 && !e.skill && !e.crit).map((e) => (e as { amount: number }).amount);
    const a = autos(deck);
    expect(Math.max(...a)).toBeGreaterThanOrEqual(2 * Math.min(...a) - 1);
    expect(Math.max(...autos(plain))).toBeLessThan(2 * Math.min(...autos(plain)));
  });

  it('his ghosts pass the legality check with a round of debt', () => {
    const b = board(['lucky_coin', 'ga_sword', 'ga_sword']);
    expect(ghostRoundProblem('rex', 3, 1, 4, b)).toBeNull();
  });
});
