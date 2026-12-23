import { describe, it, expect } from 'vitest';
import { CHAMPION_LIST, ITEM_BY_ID } from '../src/data';
import { itemPoolFor } from '../src/game/bot';
import { tierWeights, CORE_COMPONENTS, CORE_COMPONENT_BOOST, OFF_TYPE_WEIGHT, isOffType, itemDamageType } from '../src/game/run';

describe('core component shop boost', () => {
  it('makes on-type H.A. Sword and Big Staff exactly CORE_COMPONENT_BOOST (3x) as likely within the Rare tier, for every champion', () => {
    for (const ch of CHAMPION_LIST) {
      const list = itemPoolFor(ch.id).filter((i) => i.rarity === 'Rare');
      const base = list.map((i) => (i.champion === ch.id ? 1.3 : 1) * (isOffType(i, ch.id) ? OFF_TYPE_WEIGHT : 1));
      const baseTotal = base.reduce((a, b) => a + b, 0);
      const w = tierWeights(list, ch.id);
      const total = w.reduce((a, b) => a + b, 0);
      list.forEach((i, k) => {
        if (!CORE_COMPONENTS.has(i.id) || isOffType(i, ch.id)) return;
        expect(w[k] / total).toBeCloseTo((CORE_COMPONENT_BOOST * base[k]) / baseTotal, 10);
      });
    }
  });
});

describe('damage-type shop odds (Roger, Dec 18)', () => {
  it('tags the core components and big damage items by type', () => {
    expect(itemDamageType(ITEM_BY_ID.ga_sword)).toBe('physical');
    expect(itemDamageType(ITEM_BY_ID.crimson_drinker)).toBe('physical');
    expect(itemDamageType(ITEM_BY_ID.big_staff)).toBe('magic');
    expect(itemDamageType(ITEM_BY_ID.wizards_overhat)).toBe('magic');
    expect(itemDamageType(ITEM_BY_ID.ogre_sash)).toBeNull();
    expect(itemDamageType(ITEM_BY_ID.lucky_coin)).toBeNull();
  });

  it('weights off-type items at OFF_TYPE_WEIGHT of an ordinary item, with no core boost', () => {
    const list = itemPoolFor('lyra').filter((i) => i.rarity === 'Rare');
    const w = tierWeights(list, 'lyra');
    const at = (id: string) => w[list.findIndex((i) => i.id === id)];
    expect(at('ga_sword')).toBeCloseTo(OFF_TYPE_WEIGHT * at('ogre_sash'), 10);
    expect(at('leech_blade')).toBeCloseTo(OFF_TYPE_WEIGHT * at('ogre_sash'), 10);
    expect(at('big_staff')).toBeGreaterThan(2 * at('ogre_sash'));
    const wren = itemPoolFor('wren').filter((i) => i.rarity === 'Rare');
    const ww = tierWeights(wren, 'wren');
    expect(ww[wren.findIndex((i) => i.id === 'runic_codex')]).toBeCloseTo(OFF_TYPE_WEIGHT * ww[wren.findIndex((i) => i.id === 'ogre_sash')], 10);
  });

  it('leaves mixed champions (Pebble) even', () => {
    const list = itemPoolFor('pebble').filter((i) => i.rarity === 'Epic');
    const w = tierWeights(list, 'pebble');
    list.forEach((i, k) => expect(w[k]).toBe(i.champion === 'pebble' ? 1.3 : 1));
  });
});
