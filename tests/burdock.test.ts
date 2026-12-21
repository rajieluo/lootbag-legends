import { describe, expect, it } from 'vitest';
import { CHAMPIONS, CHAMPION_LIST, ITEM_BY_ID, PLANTS, SEED_PRICE, isReleased, priceOf, seedId, sproutId } from '../src/data';
import { applyResult, fight, newRun, rollShop } from '../src/game/run';
import { botBoard, growPlants, itemPoolFor, seedPoolFor } from '../src/game/bot';
import { ghostRoundProblem } from '../src/game/ghostCheck';
import { computeStats, plantSpot, simulate } from '../src/sim/combat';
import type { Board } from '../src/game/grid';

const board = (items: [string, number, number][]): Board => ({
  bags: [{ uid: 1, defId: 'backpack', x: 2, y: 1, rot: 0 }],
  items: items.map(([defId, x, y], k) => ({ uid: 10 + k, defId, x, y, rot: 0 })),
});
const duel = (b: Board, seed = 3, round = 5) =>
  simulate({ name: 'a', championId: 'burdock', round, board: b }, { name: 'b', championId: 'brakka', round, board: board([['iron_plate', 2, 1]]) }, seed);

describe('Burdock, the Seedkeeper', () => {
  it('is hidden behind the dev unlock', () => {
    expect(CHAMPIONS.burdock).toBeTruthy();
    expect(isReleased('burdock')).toBe(false);
  });

  it('every plant has a 1x1 seed, sprout and plant, with the cheaper seed prices (Roger)', () => {
    expect(SEED_PRICE).toEqual({ Common: 2, Rare: 4, Epic: 7, Legendary: 15 });
    const count: Record<string, number> = {};
    for (const p of PLANTS) {
      count[p.rarity] = (count[p.rarity] ?? 0) + 1;
      const [s, sp, pl] = [ITEM_BY_ID[seedId(p.id)], ITEM_BY_ID[sproutId(p.id)], ITEM_BY_ID[p.id]];
      expect(s.seed && s.growsInto === sp.id && sp.growsInto === pl.id && !!pl.plant && !pl.growsInto, p.id).toBe(true);
      for (const d of [s, sp, pl]) {
        expect([d.w, d.h, d.champion, d.family, priceOf(d.id)], d.id).toEqual([1, 1, 'burdock', p.id, SEED_PRICE[p.rarity]]);
        expect(d.desc, d.id).not.toMatch(/\(/);
      }
    }
    expect(count).toEqual({ Common: 3, Rare: 3, Epic: 3, Legendary: 1 });
  });

  it('only his shop sells seeds, about one slot in five, and never sprouts or grown plants', () => {
    expect(seedPoolFor('brakka')).toHaveLength(0);
    expect(itemPoolFor('burdock').some((i) => i.family)).toBe(false);
    let seeds = 0, slots = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const run = newRun(seed, 'burdock');
      run.round = 10;
      rollShop(run);
      for (const o of run.shop) {
        const d = o.defId ? ITEM_BY_ID[o.defId] : undefined;
        slots++;
        if (d?.family) {
          seeds++;
          expect(d.seed).toBe(true);
        }
      }
      const other = newRun(seed, 'lyra');
      expect(other.shop.some((o) => o.defId && ITEM_BY_ID[o.defId]?.family)).toBe(false);
    }
    expect(seeds / slots).toBeGreaterThan(0.16);
    expect(seeds / slots).toBeLessThan(0.24);
  });

  it('no other champion ever sees a seed, sprout or plant: not in the shop pool, a rolled shop, a reroll, or a bot board (Roger)', () => {
    for (const c of CHAMPION_LIST) {
      if (c.id === 'burdock') continue;
      expect(seedPoolFor(c.id), c.id).toHaveLength(0);
      expect(itemPoolFor(c.id).some((i) => i.family || i.champion === 'burdock'), c.id).toBe(false);
      for (const round of [1, 3, 6, 9, 12]) {
        for (let seed = 1; seed <= 40; seed++) {
          const run = newRun(seed * 31 + round, c.id);
          run.round = round;
          for (let r = 0; r < 3; r++) {
            run.rerolls = r;
            rollShop(run);
            expect(run.shop.some((o) => o.defId && ITEM_BY_ID[o.defId]?.family), `${c.id} r${round}`).toBe(false);
          }
        }
        expect(botBoard(round, round * 17 + 3, undefined, c.id).board.items.some((i) => ITEM_BY_ID[i.defId]?.family), c.id).toBe(false);
      }
      // A made-up ghost of another champion holding a plant is thrown out.
      expect(ghostRoundProblem(c.id, 9, 0, 5, board([['thornbush', 2, 1]])), c.id).toMatch(/another champion/);
    }
  });

  it('the Legendary seed is one per run: never offered while any stage of it is owned, never twice in a shop', () => {
    const offers = (stage?: string) => {
      const run = newRun(21, 'burdock');
      run.round = 11;
      if (stage) run.bench.push({ uid: 999, defId: stage, rot: 0 });
      let seen = 0, twice = 0;
      for (let r = 0; r < 600; r++) {
        run.rerolls = r;
        rollShop(run);
        const n = run.shop.filter((o) => o.defId === 'worldtree_seed').length;
        if (n) seen++;
        if (n > 1) twice++;
      }
      return { seen, twice };
    };
    expect(offers().seen).toBeGreaterThan(0);
    expect(offers().twice).toBe(0);
    for (const stage of ['worldtree_seed', 'worldtree_sprout', 'worldtree']) expect(offers(stage).seen, stage).toBe(0);
  });

  it('a seed in the bag is a sprout after one fight and a plant after two; storage does not grow', () => {
    const run = newRun(5, 'burdock');
    run.board.items = [{ uid: 50, defId: 'barkroot_seed', x: 2, y: 1, rot: 0 }];
    run.bench = [{ uid: 51, defId: 'barkroot_seed', rot: 0 }];
    applyResult(run, fight(run, false));
    expect(run.board.items[0].defId).toBe('barkroot_sprout');
    applyResult(run, fight(run, false));
    expect(run.board.items[0].defId).toBe('barkroot');
    applyResult(run, fight(run, false));
    expect(run.board.items[0].defId).toBe('barkroot');
    expect(run.bench[0].defId).toBe('barkroot_seed');
  });

  it('seeds and sprouts do nothing in a fight', () => {
    const a = computeStats('burdock', 5, board([]));
    const b = computeStats('burdock', 5, board([['elderoak_seed', 2, 1], ['barkroot_sprout', 3, 1], ['bloodrose_seed', 4, 1]]));
    expect(b).toMatchObject({ maxHp: a.maxHp, armor: a.armor, ad: a.ad });
    const r = duel(board([['thornbush_seed', 2, 1], ['thornbush_sprout', 3, 1]]));
    expect(r.events.some((e) => e.kind === 'bloom' || (e.kind === 'hit' && e.skill === 'Thornbush'))).toBe(false);
  });

  it('plants stand where they sit in the bag, mirrored for the other side', () => {
    const [x, y] = plantSpot({ x: 0, y: 0 }, 0);
    const [mx, my] = plantSpot({ x: 0, y: 0 }, 1);
    expect([x + mx, y + my]).toEqual([600, 600]);
    expect(plantSpot({ x: 8, y: 5 }, 0)[0]).toBeGreaterThan(x);
  });

  it('Thornbush shoots during the fight, and Photosynthesis fires every grown plant', () => {
    const r = duel(board([['thornbush', 2, 1], ['sunpetal', 3, 1], ['barkroot', 4, 1], ['sunpetal_seed', 5, 1]]));
    expect(r.events.some((e) => e.kind === 'hit' && e.side === 0 && e.skill === 'Thornbush' && !e.magic)).toBe(true);
    const ult = r.events.find((e) => e.kind === 'ult' && e.side === 0)!;
    expect(ult).toMatchObject({ amount: 3 });
    const blooms = r.events.filter((e) => e.kind === 'bloom' && e.t === ult.t).map((e) => (e.kind === 'bloom' ? e.plant : ''));
    expect(blooms.sort()).toEqual(['barkroot', 'sunpetal', 'thornbush']);
    expect(r.events.some((e) => e.kind === 'shield' && e.side === 0 && e.t === ult.t)).toBe(true);
  });

  it('Leechvine drags the enemy in, drains it over four hits and heals Burdock', () => {
    const r = duel(board([]));
    const cast = r.events.find((e) => e.kind === 'leech' && e.side === 0)!;
    expect(cast).toMatchObject({ duration: 1 });
    const hits = r.events.filter((e) => e.kind === 'hit' && e.side === 0 && e.skill === 'Leechvine' && e.t > cast.t && e.t <= cast.t + 1.01);
    expect(hits).toHaveLength(4);
    expect(r.totals[0].healed.abilities).toBeGreaterThan(0);
    expect(r.totals[0].healed.lifesteal).toBe(0);
    // Snarevine: half a second (two hits) longer.
    const r2 = duel(board([['snarevine', 2, 1]]));
    expect(r2.events.find((e) => e.kind === 'leech' && e.side === 0)).toMatchObject({ duration: 1.5 });
  });

  it('Mirror Orchid boosts and re-fires its neighbours only', () => {
    const base = computeStats('burdock', 5, board([]));
    const near = computeStats('burdock', 5, board([['elderoak', 2, 1], ['mirror_orchid', 3, 1]]));
    const far = computeStats('burdock', 5, board([['elderoak', 2, 1], ['mirror_orchid', 5, 3]]));
    expect(near.maxHp - base.maxHp).toBe(Math.round(32 * 1.3));
    expect(far.maxHp - base.maxHp).toBe(32);
  });

  it('Worldtree Sapling (Roger): Photosynthesis needs 20% less charge, and the plants right above and right below it fire twice', () => {
    const first = (b: Board) => duel(b, 3, 9).events.find((e) => e.kind === 'ult' && e.side === 0)!.t;
    expect(first(board([['worldtree', 5, 3]]))).toBeLessThan(first(board([])));
    // Column x=3: Sunpetal above, the Sapling, Barkroot below. A Thornbush beside it and a Sunpetal two cells up are not copied.
    const r = duel(board([['sunpetal', 3, 1], ['worldtree', 3, 2], ['barkroot', 3, 3], ['thornbush', 4, 2], ['elderoak', 2, 2]]), 3, 9);
    const ult = r.events.find((e) => e.kind === 'ult' && e.side === 0)!;
    const fired = (id: string) => r.events.filter((e) => e.kind === 'bloom' && e.t === ult.t && e.plant === id).length;
    expect([fired('sunpetal'), fired('barkroot'), fired('thornbush'), fired('elderoak'), fired('worldtree')]).toEqual([2, 2, 1, 1, 1]);
    // Nothing above or below: it copies nothing.
    const lone = duel(board([['sunpetal', 2, 1], ['worldtree', 5, 2]]), 3, 9);
    const u2 = lone.events.find((e) => e.kind === 'ult' && e.side === 0)!;
    expect(lone.events.filter((e) => e.kind === 'bloom' && e.t === u2.t && e.plant === 'sunpetal')).toHaveLength(1);
  });

  it('bot gardens grow with the round and pass the ghost check', () => {
    for (const round of [1, 4, 9, 13]) {
      for (let seed = 1; seed <= 12; seed++) {
        const b = botBoard(round, seed, undefined, 'burdock').board;
        expect(ghostRoundProblem('burdock', round, 0, 5, b), `r${round} s${seed}`).toBeNull();
        if (round === 1) expect(b.items.filter((i) => ITEM_BY_ID[i.defId].plant).length).toBe(1);
      }
    }
    const b = board([['sunpetal_seed', 2, 1]]);
    growPlants(b);
    growPlants(b);
    growPlants(b);
    expect(b.items[0].defId).toBe('sunpetal');
  });
});
