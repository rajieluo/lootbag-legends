import { describe, expect, it } from 'vitest';
import { newRun, rollShop, legendaryFor, type RunState } from '../src/game/run';
import { botBoard } from '../src/game/bot';
import { CHAMPION_LIST } from '../src/data';

const lateRun = (championId: string, seed: number): RunState => {
  const run = newRun(seed, championId);
  run.round = 11;
  return run;
};
/** Rolls many late shops and counts how often the champion's Legendary shows up. */
const offersOf = (run: RunState, legId: string, rolls = 400) => {
  let seen = 0;
  let twice = 0;
  for (let r = 0; r < rolls; r++) {
    run.rerolls = r;
    rollShop(run);
    const n = run.shop.filter((o) => o.defId === legId).length;
    if (n) seen++;
    if (n > 1) twice++;
  }
  return { seen, twice };
};

// Burdock's Legendary is a plant: the shop sells its seed, and the one-per-run rule is covered in burdock.test.ts.
const champs = CHAMPION_LIST.filter((c) => legendaryFor(c.id) && !legendaryFor(c.id)!.plant);

describe('shop never offers a Legendary the player already has', () => {
  it('every champion has a Legendary to test', () => {
    expect(champs.length).toBeGreaterThanOrEqual(10);
  });

  for (const c of champs) {
    const leg = legendaryFor(c.id)!.id;
    it(`${c.id}: offered when not owned, never twice in one shop`, () => {
      const { seen, twice } = offersOf(lateRun(c.id, 11), leg);
      expect(seen).toBeGreaterThan(0);
      expect(twice).toBe(0);
    });
    it(`${c.id}: not offered while in the backpack`, () => {
      const run = lateRun(c.id, 12);
      run.board.items.push({ uid: 9999, defId: leg, x: 0, y: 0, rot: 0 } as RunState['board']['items'][number]);
      expect(offersOf(run, leg).seen).toBe(0);
    });
    it(`${c.id}: not offered while in storage`, () => {
      const run = lateRun(c.id, 13);
      run.bench.push({ uid: 9999, defId: leg, rot: 0 });
      expect(offersOf(run, leg).seen).toBe(0);
    });
    it(`${c.id}: not offered again while locked in the shop`, () => {
      const run = lateRun(c.id, 14);
      run.shop[0] = { defId: leg, locked: true };
      const { seen, twice } = offersOf(run, leg);
      expect(seen).toBe(400); // the locked one stays
      expect(twice).toBe(0);
    });
  }

  it('bots never end up with two copies of their Legendary', () => {
    for (const c of champs) {
      const leg = legendaryFor(c.id)!.id;
      for (let s = 0; s < 6; s++) {
        const items = botBoard(14, s * 53 + 1, 1.6, c.id).board.items;
        expect(items.filter((i) => i.defId === leg).length).toBeLessThanOrEqual(1);
      }
    }
  }, 60000);
});
