import { beforeEach, describe, expect, it } from 'vitest';
import { GEAR, gearById, wornGear } from '../src/data/gear';
import { ARENAS_3D, COSMETICS } from '../src/data/cosmetics';
import { MASTERY_FRAMES } from '../src/data/masteryCosmetics';
import { BAGS, bagAllOwned, bagOdds, bagPercent, bagPick, bagRefund, bagTierOf, rollBag } from '../src/data/lootbags';
import { addStardust, loadCosmetics } from '../src/game/cosmetics';
import { buyGear, equipGear, openBag, unequipGear, wornBy } from '../src/game/wardrobe';

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};
const [SKINS, DREAMS] = BAGS;

describe('gear catalog', () => {
  it('has unique ids, a known slot and a price or a season cost', () => {
    expect(new Set(GEAR.map((g) => g.id)).size).toBe(GEAR.length);
    for (const g of GEAR) expect((g.price ?? g.cost ?? 0) > 0, g.id).toBe(true);
  });

  it('buys, wears and takes off gear from the cosmetics wallet', () => {
    addStardust(700, 'test');
    expect(buyGear('head_brakka_crest')).toBe('ok');
    expect(buyGear('head_brakka_crest')).toBe('owned');
    expect(buyGear('skin_brakka_obsidian')).toBe('ok');
    expect(buyGear('skin_brakka_reef')).toBe('too-poor');
    expect(buyGear('s1_skin_brakka')).toBe('not-for-sale');
    expect(loadCosmetics().stardust).toBe(50);
    expect(wornBy('brakka').map((g) => g.id)).toEqual(['skin_brakka_obsidian', 'head_brakka_crest']);
    unequipGear('head', 'brakka');
    expect(wornBy('brakka').map((g) => g.id)).toEqual(['skin_brakka_obsidian']);
    expect(equipGear('head_brakka_crest')).toBe(true);
    expect(equipGear('head_brakka_skull')).toBe(false);
    // gear someone does not own is never worn, whatever the equipped map says
    expect(wornGear({ 'head:lyra': 'head_lyra_halo' }, [], 'lyra')).toEqual([]);
  });
});

describe('lootbags', () => {
  beforeEach(() => store.clear());

  it('hold only what is sold for plain Stardust', () => {
    for (const g of GEAR) {
      const tier = bagTierOf(g);
      if (g.season !== undefined) expect(tier, g.id).toBeUndefined();
      else expect(tier, g.id).toBe(g.type !== 'skin' ? 'gear' : g.kit ? 'costume' : 'skin');
    }
    for (const c of COSMETICS) {
      const out = c.season !== undefined || (c.type === 'floor' && !ARENAS_3D.includes(c.arena ?? ''));
      expect(bagTierOf(c), c.id).toBe(out ? undefined : c.type === 'floor' ? 'costume' : 'effect');
    }
    for (const f of MASTERY_FRAMES) expect(bagTierOf(f), f.id).toBeUndefined();
  });

  it('odds add up to 1 and split 45 / 15 / 25 / 15 between the tiers', () => {
    const odds = bagOdds(SKINS);
    expect(odds.items.reduce((a, it) => a + it.p, 0)).toBeCloseTo(1, 9);
    expect(odds.tiers.map((t) => [t.tier, t.p])).toEqual([['skin', 0.45], ['costume', 0.15], ['gear', 0.25], ['effect', 0.15]]);
    expect(bagOdds(DREAMS).tiers).toHaveLength(1);
    // the high tier is one pool: every costume and every floor has the same chance
    const dream = bagOdds(DREAMS).items;
    expect(new Set(dream.map((it) => it.def.type))).toEqual(new Set(['skin', 'floor']));
    for (const it of dream) expect(it.p).toBeCloseTo(1 / dream.length, 9);
    const high = odds.items.filter((it) => it.tier === 'costume');
    expect(high.map((it) => it.def.id)).toEqual(dream.map((it) => it.def.id));
    for (const it of high) expect(it.p).toBeCloseTo(0.15 / high.length, 9);
  });

  it('leaves out champions the player cannot play and spreads the odds over the rest', () => {
    const odds = bagOdds(SKINS, (c) => c !== 'hektor');
    expect(odds.items.some((it) => 'champion' in it.def && it.def.champion === 'hektor')).toBe(false);
    expect(odds.items.reduce((a, it) => a + it.p, 0)).toBeCloseTo(1, 9);
    // frames, trails and floors belong to no champion
    expect(bagOdds(SKINS, () => false).items.every((it) => !('champion' in it.def))).toBe(true);
    expect(bagOdds(DREAMS, () => false).items.every((it) => it.def.type === 'floor')).toBe(true);
  });

  it('the same roll always lands on the same skin, and every skin can be rolled', () => {
    const odds = bagOdds(SKINS);
    expect(bagPick(odds, 0)).toBe(odds.items[0]);
    expect(bagPick(odds, 0.999999999)).toBe(odds.items[odds.items.length - 1]);
    let acc = 0;
    for (const it of odds.items) {
      expect(bagPick(odds, acc + it.p / 2)).toBe(it);
      acc += it.p;
    }
  });

  it('opens a bag: a new skin, or Stardust back for a duplicate', () => {
    expect(openBag('bag_skins', 0)).toBe('too-poor');
    expect(openBag('nope', 0)).toBe('unknown');
    addStardust(600, 'test');
    const first = bagOdds(SKINS).items[0].def;
    const a = openBag('bag_skins', 0);
    expect(a).toEqual({ bag: 'bag_skins', id: first.id, tier: 'skin', dup: false, dust: 0, paid: 250 });
    expect(loadCosmetics().stardust).toBe(350);
    expect(loadCosmetics().owned).toContain(first.id);
    const b = openBag('bag_skins', 0);
    expect(b).toMatchObject({ id: first.id, dup: true, dust: bagRefund(first) });
    expect(loadCosmetics().stardust).toBe(350 - 250 + 200);
  });

  it('gives every type of cosmetic, and pays back half the price of one already owned', () => {
    const items = bagOdds(SKINS).items;
    expect(new Set(items.map((it) => it.def.type))).toEqual(new Set(['skin', 'head', 'back', 'side', 'weapon', 'pet', 'frame', 'trail', 'floor']));
    addStardust(500, 'test');
    const last = items[items.length - 1].def;
    expect(openBag('bag_skins', 0.999999999)).toMatchObject({ id: last.id, tier: 'effect', dup: false });
    expect(loadCosmetics().owned).toContain(last.id);
    expect(openBag('bag_skins', 0.999999999)).toMatchObject({ id: last.id, dup: true, dust: last.price! / 2 });
  });

  it('is not sold once every skin in it is owned', () => {
    const odds = bagOdds(DREAMS);
    const owned = odds.items.map((it) => it.def.id);
    expect(bagAllOwned(odds, owned)).toBe(true);
    expect(rollBag({ stardust: 9999, owned }, 'bag_dreams', undefined, 0.5)).toBe('all-owned');
    expect(rollBag({ stardust: 9999, owned: owned.slice(1) }, 'bag_dreams', undefined, 0.5)).toMatchObject({ paid: 550 });
  });

  it('shows percentages exactly when they are short', () => {
    expect(bagPercent(0.8)).toEqual({ text: '80%', rounded: false });
    expect(bagPercent(0.025)).toEqual({ text: '2.5%', rounded: false });
    expect(bagPercent(1 / 70)).toEqual({ text: '1.4286%', rounded: true });
    expect(gearById('skin_brakka_reef')!.kit).toBe(true);
  });
});
