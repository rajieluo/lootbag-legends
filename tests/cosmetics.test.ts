import { beforeEach, describe, expect, it } from 'vitest';
import { COSMETICS, runStardust } from '../src/data/cosmetics';
import { addStardust, buy, equip, equipped, grantCosmetic, loadCosmetics, owns, payRun, stardust } from '../src/game/cosmetics';

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

describe('cosmetics', () => {
  beforeEach(() => store.clear());

  it('has unique ids, and every sold entry has a price and every granted one an unlock note', () => {
    expect(new Set(COSMETICS.map((c) => c.id)).size).toBe(COSMETICS.length);
    for (const c of COSMETICS) expect(c.price !== undefined || !!c.unlock).toBe(true);
  });

  it('pays runs once: 5 + 3 per win, +20 for 10 wins', () => {
    expect(runStardust(0)).toBe(5);
    expect(runStardust(5)).toBe(20);
    expect(runStardust(10)).toBe(55);
    expect(payRun('a', 5)).toBe(20);
    expect(payRun('a', 5)).toBe(0);
    expect(stardust()).toBe(20);
  });

  it('keyed grants are one-time', () => {
    addStardust(50, 'mastery', 'mastery:brakka:2');
    addStardust(50, 'mastery', 'mastery:brakka:2');
    addStardust(10, 'test');
    expect(stardust()).toBe(60);
    expect(grantCosmetic('frame_runic', 'k')).toBe(true);
    expect(grantCosmetic('frame_runic')).toBe(false);
    expect(grantCosmetic('nope')).toBe(false);
  });

  it('prices are doubled (Roger, Dec 13): 120 to 500', () => {
    const prices = COSMETICS.flatMap((c) => (c.price === undefined ? [] : [c.price]));
    expect(Math.min(...prices)).toBe(120);
    expect(Math.max(...prices)).toBe(500);
  });

  it('buys with enough Stardust and equips the purchase', () => {
    expect(buy('frame_gilded')).toBe('too-poor');
    addStardust(160, 'test');
    expect(buy('frame_gilded')).toBe('ok');
    expect(stardust()).toBe(40);
    expect(owns('frame_gilded')).toBe(true);
    expect(equipped('frame')?.id).toBe('frame_gilded');
    expect(buy('frame_gilded')).toBe('owned');
    expect(equip(null, 'frame')).toBe(true);
    expect(equipped('frame')).toBeUndefined();
    expect(equip('trail_embers')).toBe(false); // not owned
  });

  it('survives junk in storage', () => {
    store.set('backpack-battler:cosmetics:v1', '{"version":1,"stardust":-5,"owned":"x"}');
    expect(loadCosmetics()).toMatchObject({ stardust: 0, owned: [] });
    store.set('backpack-battler:cosmetics:v1', 'not json');
    expect(stardust()).toBe(0);
  });
});

describe('cosmetic floors', () => {
  it('every sold floor is a drawable arena that is not in the free rotation', async () => {
    const { ALL_ARENA_IDS, ARENA_IDS, arenaSvg, isArenaId } = await import('../src/art/arenaArt');
    const floors = COSMETICS.filter((c) => c.type === 'floor');
    expect(floors.length).toBe(3);
    for (const f of floors) {
      expect(isArenaId(f.arena)).toBe(true);
      expect(ARENA_IDS).not.toContain(f.arena);
      expect(arenaSvg(f.arena as never)).toMatch(/^<svg .*<\/svg>$/s);
    }
    expect(ALL_ARENA_IDS.length).toBe(6);
  });

  it('an equipped floor replaces the random pick', async () => {
    const { arenaFor } = await import('../src/ui/arenaView');
    store.clear();
    addStardust(500, 'test');
    expect(buy('floor_frost')).toBe('ok');
    for (const seed of [1, 2, 3, 99]) expect(arenaFor(seed)).toBe('frost');
    equip(null, 'floor');
    expect(new Set([1, 2, 3, 4, 5, 6, 7, 8].map((s) => arenaFor(s * 7919))).has('frost')).toBe(false);
  });
});
