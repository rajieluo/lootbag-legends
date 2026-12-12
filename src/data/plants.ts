import type { ItemDef, PlantDef, Rarity, Stats } from './types';
import { SEED_PRICE } from './types';

/** The champion whose shop sells seeds. */
export const SEED_CHAMPION = 'burdock';
/** Fights a seed must spend in the backpack before it is a grown plant (Roger, Dec 8). */
export const GROW_FIGHTS = 2;

interface PlantSpec {
  id: string;
  name: string;
  rarity: Rarity;
  icon: string;
  /** One short line per effect: the passive, then what Photosynthesis does. */
  passive: string;
  active: string;
  stats?: Stats;
  plant: PlantDef;
}

/**
 * The plants (Roger, Dec 8): three per rarity (offense, defense, utility) and one Legendary.
 * Each is sold as a 1x1 seed, is a sprout after one fight in the backpack and a grown plant after two.
 */
export const PLANTS: PlantSpec[] = [
  { id: 'thornbush', name: 'Thornbush', rarity: 'Common', icon: '🌵',
    passive: 'Shoots a thorn at a nearby enemy every 2.5s for 2 + 4% AD physical damage.', active: 'Fires 5 thorns for 2 + 5% AD each.',
    plant: { thorn: { every: 2.5, range: 280, base: 2, ad: 0.04 }, active: { kind: 'thorns', count: 5, base: 2, ad: 0.05 } } },
  { id: 'barkroot', name: 'Barkroot', rarity: 'Common', icon: '🌳',
    passive: '+3 armor. +3 MR.', active: 'Shield of 3 + 15% AD.',
    stats: { armor: 3, mr: 3 }, plant: { active: { kind: 'shield', base: 3, ad: 0.15 } } },
  { id: 'sunpetal', name: 'Sunpetal', rarity: 'Common', icon: '🌻',
    passive: '+0.4 HP regen.', active: 'Heals 3 + 15% AD.',
    stats: { regen: 0.4 }, plant: { active: { kind: 'heal', base: 3, ad: 0.15 } } },
  { id: 'sporecap', name: 'Sporecap', rarity: 'Rare', icon: '🍄',
    passive: 'Poisons a nearby enemy every 2s. Each stack deals 0.4 + 2.5% AD magic damage per second for 4s, up to 4 stacks.', active: 'Poisons the enemy to full stacks.',
    plant: { spore: { every: 2, range: 200, base: 0.4, ad: 0.025, duration: 4, max: 4 }, active: { kind: 'poison' } } },
  { id: 'ironwood', name: 'Ironwood', rarity: 'Rare', icon: '🪵',
    passive: '+3 armor. Thorns 1.', active: 'Shield of 6 + 25% AD. Thorns +2 for 4s.',
    stats: { armor: 3, thorns: 1 }, plant: { active: { kind: 'shield', base: 6, ad: 0.25, thorns: { amount: 2, duration: 4 } } } },
  { id: 'snarevine', name: 'Snarevine', rarity: 'Rare', icon: '🌿',
    passive: 'Leechvine lasts 0.5s longer.', active: 'Roots the enemy for 1s.',
    plant: { pullBonus: 0.5, active: { kind: 'root', duration: 1 } } },
  { id: 'bloodrose', name: 'Bloodrose', rarity: 'Epic', icon: '🌹',
    passive: '+3 AD. +10% AD.', active: 'Petal beam for 12 + 35% AD physical damage. Heals half the damage dealt.',
    stats: { ad: 3 }, plant: { adPct: 0.1, active: { kind: 'beam', base: 12, ad: 0.35, heal: 0.5 } } },
  { id: 'elderoak', name: 'Elderoak', rarity: 'Epic', icon: '🌲',
    passive: '+32 HP.', active: 'Shield of 6% max HP. Ends any stun on you.',
    stats: { hp: 32 }, plant: { active: { kind: 'shield', base: 0, ad: 0, maxHp: 0.06, cleanse: true } } },
  { id: 'mirror_orchid', name: 'Mirror Orchid', rarity: 'Epic', icon: '🪷',
    passive: 'Plants next to it have 30% stronger passives.', active: 'Plants next to it fire again.',
    plant: { boostAdjacent: 0.3, active: { kind: 'echo', scope: 'adjacent' } } },
  // Roger's design (Dec 8): cheaper Photosynthesis, and it copies the plants in the cells right above and right below it.
  { id: 'worldtree', name: 'Worldtree Sapling', rarity: 'Legendary', icon: '🌴',
    passive: 'Photosynthesis needs 20% less charge. Unique.', active: 'The plants directly above and directly below it fire again.',
    plant: { ultDiscount: 0.2, active: { kind: 'echo', scope: 'column' } } },
];

export const seedId = (plantId: string) => `${plantId}_seed`;
export const sproutId = (plantId: string) => `${plantId}_sprout`;

/** Seed, sprout and plant items for every plant. Only seeds are sold; the other two stages are grown. */
export const PLANT_ITEMS: ItemDef[] = PLANTS.flatMap((p) => {
  const base = { kind: 'item' as const, rarity: p.rarity, w: 1, h: 1, tags: ['Trinket' as const], champion: SEED_CHAMPION, price: SEED_PRICE[p.rarity], family: p.id };
  return [
    { ...base, id: seedId(p.id), name: `${p.name} Seed`, icon: '🌰', seed: true, growsInto: sproutId(p.id),
      desc: `Grows into ${p.name} after ${GROW_FIGHTS} fights in your bag. Does nothing until then.\n${p.name}: ${p.passive}\nPhotosynthesis: ${p.active}` },
    { ...base, id: sproutId(p.id), name: `${p.name} Sprout`, icon: '🌱', growsInto: p.id,
      desc: `Grows into ${p.name} after 1 more fight in your bag. Does nothing until then.\n${p.name}: ${p.passive}\nPhotosynthesis: ${p.active}` },
    { ...base, id: p.id, name: p.name, icon: p.icon, desc: `${p.passive}\nPhotosynthesis: ${p.active}`, ...(p.stats ? { stats: p.stats } : {}), plant: p.plant },
  ];
});
