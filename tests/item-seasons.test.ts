import { describe, expect, it } from 'vitest';
import { simulate } from '../src/sim/combat';
import {
  ACTIVE_ITEM_SEASON, ALL_RECIPES, CHAMPION_LIST, CHAMPIONS, ITEMS, ITEM_BY_ID, LIVE_ITEM_SEASON, RECIPES, ITEM_SEASONS, SEASON_ITEMS, SEASON_RECIPES,
  craftCost, isVaulted, partsOf, priceOf, seasonReached,
} from '../src/data';
import { cellCount, findSpot, recipeFor, tripleFor, type Board, type Placed } from '../src/game/grid';
import { itemPoolFor } from '../src/game/bot';
import { ghostRoundProblem } from '../src/game/ghostCheck';
import { hasArt } from '../src/art/itemArt';

const bigBag = (): Placed[] => [
  { uid: 100, defId: 'backpack', x: 0, y: 0, rot: 0 },
  { uid: 101, defId: 'backpack', x: 4, y: 0, rot: 0 },
  { uid: 102, defId: 'backpack', x: 0, y: 3, rot: 0 },
  { uid: 103, defId: 'backpack', x: 4, y: 3, rot: 0 },
];
const p = (uid: number, defId: string): Placed => ({ uid, defId, x: 40 + uid * 5, y: 40, rot: 0 });
const f = (championId: string, ids: string[], round = 8) =>
  ({ name: 'x', championId, round, board: { bags: bigBag(), items: ids.map((id, i) => p(i + 1, id)) } as Board });
const seasonIds = SEASON_ITEMS.map((i) => i.id);

describe('seasons: nothing is live before Season 1 (Roger, Dec 14)', () => {
  it('the live season is 0 and tests run on it', () => {
    expect(LIVE_ITEM_SEASON).toBe(0);
    expect(ACTIVE_ITEM_SEASON).toBe(0);
  });
  it('season items are known (saves, replays) but flagged retired: no shop, no bots, no recipes', () => {
    for (const id of seasonIds) {
      expect(ITEM_BY_ID[id], id).toBeDefined();
      expect(ITEM_BY_ID[id].retired, id).toBe(true);
      expect(RECIPES.some((r) => r.result === id || r.a === id || r.b === id), id).toBe(false);
      for (const c of CHAMPION_LIST) expect(itemPoolFor(c.id).some((i) => i.id === id), `${id} for ${c.id}`).toBe(false);
    }
    // No item of the current pool was touched.
    for (const s of ITEM_SEASONS) for (const id of s.itemsOut) expect(ITEM_BY_ID[id].retired, id).toBeFalsy();
  });
  it('a board with a season item is dropped from other players\' ghost pools until that season is live', () => {
    const board: Board = { bags: bigBag(), items: [p(1, 'twinward_guard')] };
    expect(ghostRoundProblem('brakka', 6, 2, 5, board)).toMatch(/not out yet/);
  });
  it('seasonReached / isVaulted follow the active season', () => {
    expect(seasonReached(undefined, 0)).toBe(true);
    expect(seasonReached(1, 0)).toBe(false);
    expect(seasonReached(1, 1)).toBe(true);
    expect(seasonReached(2, 1)).toBe(false);
    expect(isVaulted('sorrowveil', 0)).toBe(false);
    expect(isVaulted('sorrowveil', 1)).toBe(true);
    expect(isVaulted('sorrowveil', 2)).toBe(false); // sits out one season, then is back unless listed again
    expect(isVaulted('wizards_overhat', 1)).toBe(false);
  });
});

describe('season config', () => {
  it('each season lists exactly the items that carry its number', () => {
    for (const s of ITEM_SEASONS)
      expect([...s.itemsIn].sort()).toEqual(SEASON_ITEMS.filter((i) => i.season === s.id).map((i) => i.id).sort());
  });
  it('Season 1 rotates out real, unretired Epics: 8 out for 13 in, Crimson Drinker stays (Roger)', () => {
    const s1 = ITEM_SEASONS[0];
    expect(s1.itemsIn.length).toBe(15);
    expect(s1.itemsOut.length).toBe(7);
    expect(s1.itemsOut).not.toContain('crimson_drinker');
    for (const id of s1.itemsOut) {
      expect(ITEM_BY_ID[id]?.rarity, id).toBe('Epic');
      expect(ITEM_BY_ID[id].champion, id).toBeUndefined();
    }
  });
  it('with Season 1 on, every blue that builds a purple builds at least two (Roger: second paths)', () => {
    const out = new Set(ITEM_SEASONS[0].itemsOut);
    const on = ALL_RECIPES.filter((r) => !out.has(r.result) && [r.a, r.b, r.result].every((id) => seasonReached(ITEM_BY_ID[id].season, 1)));
    // a season recipe for an existing item replaces its old one (Echoing Lantern)
    const live = on.filter((r, i) => !on.some((x, j) => j > i && x.result === r.result));
    const blues = ITEMS.filter((i) => i.rarity === 'Rare' && seasonReached(i.season, 1) && ALL_RECIPES.some((r) => partsOf(r).includes(i.id)));
    for (const b of blues) expect(live.filter((r) => partsOf(r).includes(b.id)).length, b.name).toBeGreaterThanOrEqual(2);
  });
});

describe('season items', () => {
  it('recipes stay inside a tier: white + white makes a blue, blue + blue makes a purple', () => {
    for (const r of SEASON_RECIPES) {
      const [a, b, res] = [r.a, r.b, r.result].map((id) => ITEM_BY_ID[id]);
      expect(a && b && res, r.result).toBeTruthy();
      expect(a.rarity, r.result).toBe(b.rarity);
      if (r.c) expect(ITEM_BY_ID[r.c].rarity, r.result).toBe(a.rarity);
      expect(res.rarity, r.result).toBe(a.rarity === 'Common' ? 'Rare' : 'Epic');
      expect(ALL_RECIPES.filter((x) => (x.a === r.a && x.b === r.b) || (x.a === r.b && x.b === r.a)), r.result).toHaveLength(1);
    }
    // every season item is crafted, and every new blue builds a purple in its own season or an earlier one's blue does
    for (const i of SEASON_ITEMS) expect(SEASON_RECIPES.some((r) => r.result === i.id), i.id).toBe(true);
    for (const i of SEASON_ITEMS.filter((x) => x.rarity === 'Rare'))
      expect(SEASON_RECIPES.some((r) => (r.a === i.id || r.b === i.id) && seasonReached(ITEM_BY_ID[r.result].season, i.season)), i.id).toBe(true);
    // Wound and penetration stay on separate items and separate build paths (Roger, Dec 14)
    const pen = (id: string) => !!(ITEM_BY_ID[id].armorPen || ITEM_BY_ID[id].magicPen);
    for (const r of SEASON_RECIPES) {
      const ids = [r.a, r.b, r.result];
      expect(ids.some((id) => ITEM_BY_ID[id].wound) && ids.some(pen), r.result).toBe(false);
    }
    // the Season 1 blues each build two purples inside Season 1
    // (Spellstring Bow's two are Echoing Lantern, an older item it re-routes, and the three-part Threefold Warblade)
    for (const i of SEASON_ITEMS.filter((x) => x.rarity === 'Rare' && x.season === 1 && x.id !== 'spellstring_bow'))
      expect(SEASON_RECIPES.filter((r) => (r.a === i.id || r.b === i.id) && ITEM_BY_ID[r.result].season === 1).length, i.id).toBeGreaterThanOrEqual(2);
  });
  it('are priced at their parts + 25%, neutral, drawn, and fit in a bag', () => {
    for (const i of SEASON_ITEMS) {
      expect(priceOf(i.id), i.id).toBe(Math.max(i.rarity === 'Rare' ? 6 : 10, Math.round(craftCost(i.id)! * 1.25)));
      expect(i.champion, i.id).toBeUndefined();
      expect(hasArt(i.id), i.id).toBe(true);
      expect(findSpot({ bags: [...bigBag(), { uid: 104, defId: 'backpack', x: 0, y: 6, rot: 0 }, { uid: 105, defId: 'backpack', x: 4, y: 6, rot: 0 }], items: [] }, i.id), i.id).not.toBeNull();
      expect(i.desc).not.toMatch(/[()]/); // text style: no parenthetical asides
    }
    expect(cellCount('gravetoll_cleaver')).toBe(7);
    // new purples take 7 or 8 cells (Roger, Dec 14)
    for (const i of SEASON_ITEMS.filter((v) => v.rarity === 'Epic')) expect([7, 8], i.id).toContain(cellCount(i.id));
    expect(cellCount('paragon_bulwark')).toBe(8);
    expect(cellCount('warchanters_glaive')).toBe(8);
  });
  it('no item name is reused', () => {
    const names = ITEMS.filter((i) => !i.retired || i.season).map((i) => i.name);
    for (const i of SEASON_ITEMS) expect(names.filter((n) => n === i.name), i.name).toHaveLength(1);
  });
  it('every champion can fight with every season item', () => {
    for (const c of CHAMPION_LIST)
      for (const id of seasonIds) {
        const r = simulate(f(c.id, [...CHAMPIONS[c.id].starter.filter((s) => ITEM_BY_ID[s]), id]), f('brakka', ['iron_plate', 'briarwound_plate']), 5);
        expect(Number.isFinite(r.duration), `${c.id} ${id}`).toBe(true);
        expect(r.totals.every((t) => Number.isFinite(t.dealt.physical + t.dealt.magic + t.healed.lifesteal + t.healed.regen)), `${c.id} ${id}`).toBe(true);
      }
  });
});

describe('three-part recipes', () => {
  it('Threefold Warblade is the only one, and costs its three parts + 25%', () => {
    expect(ALL_RECIPES.filter((r) => r.c).map((r) => r.result)).toEqual(['threefold_warblade']);
    expect(craftCost('threefold_warblade')).toBe(craftCost('spellstring_bow')! + craftCost('twinquiver')! + craftCost('war_hammer')!);
  });
  it('two parts match only while the third is owned, in any order', () => {
    expect(recipeFor('twinquiver', 'war_hammer')).toBeNull();
    expect(tripleFor('twinquiver', 'war_hammer')).toBeNull(); // not live at season 0
  });
});

describe('season effects in a fight', () => {
  it('Spellstring Bow: basic attacks after a skill hit harder', () => {
    const hits = (ids: string[]) => {
      let sum = 0, n = 0;
      for (const seed of [1, 2, 3, 4]) {
        const r = simulate(f('brakka', ids), f('pebble', ['ogre_sash', 'ogre_sash']), seed);
        for (const e of r.events) if (e.kind === 'hit' && e.side === 0 && !e.crit) { sum += e.amount; n++; }
      }
      return sum / n;
    };
    // Battle Hymnal has the same kind of stats without the effect.
    expect(hits(['spellstring_bow'])).toBeGreaterThan(hits(['battle_hymnal']) + 0.3);
  });
  const lifestealShare = (defender: string[]) => {
    let healed = 0, dealt = 0;
    for (const seed of [1, 2, 3, 4]) {
      const r = simulate(f('wren', ['leech_blade', 'leech_blade', 'quill_dagger']), f('brakka', defender), seed);
      healed += r.totals[0].healed.lifesteal;
      dealt += r.totals[0].dealt.auto;
    }
    return healed / (dealt * 0.22);
  };
  it('Wound cuts healing: lifesteal into Briarwound Plate heals 40% less', () => {
    const wounded = lifestealShare(['briarwound_plate', 'ogre_sash']);
    const plain = lifestealShare(['bramble_mail', 'ogre_sash']);
    expect(wounded).toBeLessThanOrEqual(0.6 + 1e-6);
    expect(wounded).toBeGreaterThan(0.2);
    expect(plain).toBeGreaterThan(wounded + 0.1);
  });
  it('attackers apply Wound too: regen is cut while Gravetoll Cleaver keeps hitting', () => {
    const regen = (ids: string[]) => simulate(f('wren', ids), f('pebble', ['troll_hide', 'troll_hide', 'troll_hide', 'ogre_sash']), 2);
    const a = regen(['quill_dagger', 'quill_dagger', 'gravetoll_cleaver']);
    const perSec = a.totals[1].healed.regen / a.duration;
    expect(perSec).toBeGreaterThan(0);
    expect(perSec).toBeLessThan(7.5 * 0.75); // 7.5 regen, 40% cut whenever wounded
  });
  it('crowd-control resistance shortens Brakka\'s taunt on the wearer', () => {
    const taunts = (ids: string[]) => simulate(f('brakka', ['iron_plate']), f('kesh', ids), 3).events.filter((e) => e.kind === 'taunt' && e.side === 0);
    const base = taunts(['chain_hauberk']);
    const guarded = taunts(['paragon_bulwark']);
    expect(base.length).toBeGreaterThan(0);
    expect(guarded.length).toBeGreaterThan(0);
    expect((guarded[0] as { duration: number }).duration).toBeCloseTo((base[0] as { duration: number }).duration * 0.65, 5);
  });
  it('Dullward Aegis: enemy crits deal 25% less', () => {
    const crits = (ids: string[]) => {
      const hits = simulate(f('wren', ['agility_cloak', 'agility_cloak', 'ga_sword', 'ga_sword']), f('brakka', ids), 4)
        .events.filter((e) => e.kind === 'hit' && e.side === 0 && !('skill' in e && e.skill)) as { amount: number; crit: boolean }[];
      const avg = (c: boolean) => { const h = hits.filter((x) => x.crit === c); return h.reduce((s, x) => s + x.amount, 0) / h.length; };
      return avg(true) / avg(false);
    };
    expect(crits(['iron_plate'])).toBeCloseTo(1.75, 1);
    expect(crits(['dullward_aegis'])).toBeCloseTo(1.75 * 0.75, 1);
  });
  it('Magebane Edge shields once at low HP', () => {
    const r = simulate(f('brakka', ['magebane_edge']), f('wren', ['ga_sword', 'ga_sword', 'hunters_recurve']), 6);
    const shields = r.events.filter((e) => e.kind === 'shield' && e.side === 0 && e.uid === 1);
    expect(shields).toHaveLength(1);
    expect((shields[0] as { amount: number }).amount).toBe(60);
  });
  it('Warchanter\'s Glaive turns attacks into mana: more skills cast', () => {
    const casts = (ids: string[]) => [1, 2, 3].reduce((n, seed) => n + simulate(f('wren', ids), f('pebble', ['ogre_sash', 'ogre_sash', 'troll_hide']), seed)
      .events.filter((e) => e.kind === 'hit' && e.side === 0 && 'skill' in e && !!e.skill).length, 0);
    expect(casts(['warchanters_glaive'])).toBeGreaterThan(casts(['twinquiver', 'quill_dagger']));
  });
});
