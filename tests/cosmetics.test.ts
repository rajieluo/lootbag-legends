import { beforeEach, describe, expect, it } from 'vitest';
import { ARENAS_3D, COSMETICS, runStardust, shownInShop } from '../src/data/cosmetics';
import { addStardust, buy, emptyCosmetics, equip, equipped, grantCosmetic, inFloorPool, loadCosmetics, markSeen, mergeCosmetics, owns, parseCosmetics, payRun, pooledFloors, setInFloorPool, stardust } from '../src/game/cosmetics';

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

  it('leaves floors without a 3D arena out of the shop in 3D mode (Roger, Dec 21)', async () => {
    const floors = COSMETICS.filter((c) => c.type === 'floor');
    expect(floors.every((d) => shownInShop(d, false))).toBe(true);
    const shown = floors.filter((d) => shownInShop(d, true)).map((d) => d.arena);
    expect(shown).toEqual(expect.arrayContaining(['forge', 'frost', 'hall', 'foundry']));
    for (const flat of ['reef', 'vault', 'astral']) expect(shown).not.toContain(flat);
    expect(COSMETICS.filter((c) => c.type !== 'floor').every((d) => shownInShop(d, true))).toBe(true);
    // The list matches the arenas the 3D fight really has.
    const { ARENA } = await import('../src/arena3d/looks');
    expect(Object.keys(ARENA).sort()).toEqual([...ARENAS_3D].sort());
  });

  it('clears the new dots of one section only', () => {
    grantCosmetic('frame_runic');
    grantCosmetic('trail_embers');
    markSeen((id) => id.startsWith('frame'));
    expect(loadCosmetics().unseen).toEqual(['trail_embers']);
    markSeen();
    expect(loadCosmetics().unseen).toEqual([]);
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
    // (a season's arena has no price of its own and no 2D floor: it only exists in 3D fights)
    const floors = COSMETICS.filter((c) => c.type === 'floor' && c.price !== undefined);
    expect(floors.length).toBe(6);
    for (const f of floors) {
      expect(isArenaId(f.arena)).toBe(true);
      expect(ARENA_IDS).not.toContain(f.arena);
      expect(arenaSvg(f.arena as never)).toMatch(/^<svg .*<\/svg>$/s);
    }
    expect(ALL_ARENA_IDS.length).toBe(9);
  });

  it('an equipped floor replaces the random pick', async () => {
    const { arenaFor } = await import('../src/ui/arenaView');
    store.clear();
    addStardust(500, 'test');
    expect(buy('floor_frost')).toBe('ok');
    for (const seed of [1, 2, 3, 99]) expect(arenaFor(seed)).toBe('frost');
    equip(null, 'floor');
    // Bought floors join the random rotation, so after taking it off it still comes up now and then.
    const picks = Array.from({ length: 400 }, (_, s) => arenaFor(s * 7919 + 13));
    expect(picks).toContain('frost');
    expect(picks).toContain('sands');
    expect(picks).toContain(null);
  });

  it('owned floors can be added to or taken out of the random rotation', async () => {
    const { arenaFor } = await import('../src/ui/arenaView');
    store.clear();
    addStardust(1000, 'test');
    expect(setInFloorPool('floor_vault', true)).toBe(false); // not owned
    expect(buy('floor_vault')).toBe('ok');
    expect(buy('floor_reef')).toBe('ok');
    equip(null, 'floor');
    expect(pooledFloors().map((d) => d.id)).toEqual(['floor_reef', 'floor_vault']);
    expect(setInFloorPool('floor_reef', false)).toBe(true);
    expect(inFloorPool('floor_reef')).toBe(false);
    const picks = Array.from({ length: 600 }, (_, s) => arenaFor(s * 7919 + 13));
    expect(picks).toContain('vault');
    expect(picks).not.toContain('reef');
    // 5 floors in rotation, each about a fifth of the fights.
    const vault = picks.filter((p) => p === 'vault').length / picks.length;
    expect(vault).toBeGreaterThan(0.13);
    expect(vault).toBeLessThan(0.27);
    // Equipping one still beats the rotation.
    equip('floor_reef');
    expect(arenaFor(5)).toBe('reef');
    expect(setInFloorPool('trail_embers', true)).toBe(false); // not a floor
  });

  it('the rotation choice follows the newer equipped set when two copies merge', () => {
    const a = { ...emptyCosmetics(), owned: ['floor_vault'], floorPool: ['floor_vault'], equippedAt: 10 };
    const b = { ...emptyCosmetics(), owned: ['floor_vault'], floorPool: [], equippedAt: 20 };
    expect(mergeCosmetics(a, b).floorPool).toEqual([]);
    expect(mergeCosmetics(b, { ...a, equippedAt: 30 }).floorPool).toEqual(['floor_vault']);
    expect(parseCosmetics({ version: 1, owned: [] })!.floorPool).toEqual([]);
  });
});
