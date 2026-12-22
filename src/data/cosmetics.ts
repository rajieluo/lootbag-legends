/**
 * Cosmetics (Roger, Dec 12): looks bought with Stardust, earned by playing. No power, ever: they only change
 * how your own champion and fights look on your device.
 *
 * Three kinds, one of each equipped at a time for every champion (a champion's own mastery frames, data/masteryCosmetics.ts,
 * are worn by that champion only):
 * - frame: a ring around your token in fights, your HUD portrait and the home hero portrait.
 * - trail: your token leaves a trail while it moves.
 * - floor: the arena floor your fights use (in place of the random pick).
 *
 * Frames and trails are drawn in code from `style` + `color`/`color2`, so a new one needs no new art.
 * An entry with no `price` cannot be bought: it is granted (champion mastery, daily challenge) and `unlock`
 * says how, for the shop card.
 */
import { SEASON_COSMETICS, type SeasonPiece } from './gear';
import { MASTERY_FRAMES } from './masteryCosmetics';
import { seasonCost, seasonNote } from './seasons';

export type CosmeticType = 'frame' | 'trail' | 'floor';
export type FrameStyle = 'ring' | 'runes' | 'thorns' | 'scales' | 'flames' | 'gems' | 'halo' | 'forge' | 'mastery';
export type TrailStyle = 'sparks' | 'mist' | 'petals' | 'stars' | 'ribbon' | 'coins' | 'bubbles' | 'hearts' | 'cinders';

export interface CosmeticDef extends SeasonPiece {
  id: string;
  type: CosmeticType;
  name: string;
  /** One short line for the shop card. */
  blurb: string;
  /** Stardust. Absent = not sold, only granted. */
  price?: number;
  /** How a granted-only cosmetic is earned, shown instead of a price, e.g. "Brakka mastery 5". */
  unlock?: string;
  /** Frames and trails: how they are drawn. */
  style?: FrameStyle | TrailStyle;
  color?: number;
  color2?: number;
  /** Floors: the arena art id (src/art/arenaArt.ts). */
  arena?: string;
}

export const COSMETICS: CosmeticDef[] = [
  // Frames
  { id: 'frame_gilded', type: 'frame', name: 'Gilded Ring', blurb: 'A plain band of polished gold.', price: 120, style: 'ring', color: 0xe8c170, color2: 0x8a6420 },
  { id: 'frame_runic', type: 'frame', name: 'Runic Circle', blurb: 'Glowing runes turn slowly around you.', price: 300, style: 'runes', color: 0x8fd3ff, color2: 0x3a5bd9 },
  { id: 'frame_thorn', type: 'frame', name: 'Thornwreath', blurb: 'Briars and tiny blossoms.', price: 300, style: 'thorns', color: 0x5fae5a, color2: 0xf2a7c3 },
  { id: 'frame_wyrm', type: 'frame', name: 'Wyrmscale', blurb: 'Overlapping dragon scales, red and gold.', price: 500, style: 'scales', color: 0xd9472b, color2: 0xf3b13b },
  // Second set (Roger, Dec 15)
  { id: 'frame_jade', type: 'frame', name: 'Jade Band', blurb: 'A smooth ring of carved green jade.', price: 120, style: 'ring', color: 0x5fd3a0, color2: 0x1f6b4e },
  { id: 'frame_halo', type: 'frame', name: 'Starlit Halo', blurb: 'A glowing ring hung with little stars.', price: 300, style: 'halo', color: 0xc7b8ff, color2: 0xfff3b0 },
  { id: 'frame_jewel', type: 'frame', name: 'Jeweled Crown', blurb: 'Gold set with six cut sapphires.', price: 400, style: 'gems', color: 0xe8c170, color2: 0x3b82f6 },
  { id: 'frame_void', type: 'frame', name: 'Voidscale', blurb: 'Dark scales with a violet sheen.', price: 500, style: 'scales', color: 0x2a1747, color2: 0xa78bfa },
  { id: 'frame_flame', type: 'frame', name: 'Flamecrown', blurb: 'Fire licks outward all around you.', price: 500, style: 'flames', color: 0xffb347, color2: 0xff4d1f },
  // Trails
  { id: 'trail_embers', type: 'trail', name: 'Ember Sparks', blurb: 'Hot sparks fly off as you move.', price: 240, style: 'sparks', color: 0xffb347, color2: 0xff5a1f },
  { id: 'trail_frost', type: 'trail', name: 'Frost Mist', blurb: 'A cold haze drifts behind you.', price: 240, style: 'mist', color: 0xbfe8ff, color2: 0x7cc4ff },
  { id: 'trail_petals', type: 'trail', name: 'Petal Drift', blurb: 'Blossom petals scatter in your wake.', price: 240, style: 'petals', color: 0xf7a8c8, color2: 0xfff0f5 },
  { id: 'trail_stars', type: 'trail', name: 'Starlight', blurb: 'Little stars twinkle and fade.', price: 400, style: 'stars', color: 0xfff3b0, color2: 0xb69cff },
  { id: 'trail_shadow', type: 'trail', name: 'Shadow Ribbon', blurb: 'A long violet ribbon follows you.', price: 500, style: 'ribbon', color: 0x8b5cf6, color2: 0x1e1038 },
  // Second set (Roger, Dec 15)
  { id: 'trail_leaves', type: 'trail', name: 'Autumn Leaves', blurb: 'Red and amber leaves tumble behind you.', price: 240, style: 'petals', color: 0xe0662a, color2: 0xf2b134 },
  { id: 'trail_static', type: 'trail', name: 'Static Sparks', blurb: 'Crackling blue-white sparks.', price: 240, style: 'sparks', color: 0xbfe9ff, color2: 0x4f8cff },
  { id: 'trail_bubbles', type: 'trail', name: 'Bubbles', blurb: 'A stream of soapy bubbles floats up.', price: 300, style: 'bubbles', color: 0xbfefff, color2: 0xf5c2ff },
  { id: 'trail_hearts', type: 'trail', name: 'Heartfelt', blurb: 'Little hearts float up as you go.', price: 500, style: 'hearts', color: 0xff6b9a, color2: 0xffb3c9 },
  { id: 'trail_coins', type: 'trail', name: 'Gold Rush', blurb: 'You drop gold coins everywhere you go.', price: 500, style: 'coins', color: 0xf5c542, color2: 0xe8a320 },
  { id: 'trail_sunfire', type: 'trail', name: 'Sunfire Ribbon', blurb: 'A blazing gold and crimson ribbon.', price: 500, style: 'ribbon', color: 0xf59e0b, color2: 0xb91c1c },
  // Floors (the three Dec 8 drafts that were not picked for the random rotation)
  { id: 'floor_forge', type: 'floor', name: 'Ember Forge', blurb: 'Basalt plates over glowing coals, ringed by lava.', price: 500, arena: 'forge' },
  { id: 'floor_frost', type: 'floor', name: 'Frostpeak Lake', blurb: 'Fight on a frozen mountain lake.', price: 500, arena: 'frost' },
  { id: 'floor_hall', type: 'floor', name: 'Royal Hall', blurb: 'Checkered marble and red carpet.', price: 500, arena: 'hall' },
  { id: 'floor_reef', type: 'floor', name: 'Sunken Reef', blurb: 'Rippled sea sand ringed with coral.', price: 500, arena: 'reef' },
  { id: 'floor_vault', type: 'floor', name: 'Treasure Vault', blurb: 'Gold heaped against the vault walls.', price: 500, arena: 'vault' },
  { id: 'floor_astral', type: 'floor', name: 'Astral Rift', blurb: 'Fight among the stars and nebulae.', price: 500, arena: 'astral' },
  // Season frames, trails and arenas (data/gear.ts): earned on the season pass, sold when data/seasons.ts says so.
  ...SEASON_COSMETICS.map((d): CosmeticDef => ({ ...d, style: d.style as CosmeticDef['style'], unlock: seasonNote(d.id) })),
];

/** What a cosmetic costs right now, or undefined if it cannot be bought (granted only, or a season piece not on sale yet). */
export const cosmeticPrice = (def: CosmeticDef, now = Date.now() / 1000): number | undefined => def.price ?? seasonCost(def, now);

/** The arena ids that have a 3D model (arena3d/looks.ts). The other floors are paintings for the classic view only. */
export const ARENAS_3D = ['forge', 'frost', 'hall', 'foundry'];
/** Whether the shop shows a cosmetic: in 3D mode, floors without a 3D arena are left out (Roger, Dec 21). */
export const shownInShop = (d: CosmeticDef, three: boolean): boolean => !three || d.type !== 'floor' || ARENAS_3D.includes(d.arena ?? '');

export const COSMETIC_TYPES: CosmeticType[] = ['frame', 'trail', 'floor'];
export const TYPE_LABEL: Record<CosmeticType, string> = { frame: 'Frames', trail: 'Trails', floor: 'Floors' };

// Champion mastery frames are not in the list above: they belong to one champion and follow from its level (game/mastery.ts).
const BY_ID = new Map<string, CosmeticDef>([...COSMETICS, ...MASTERY_FRAMES].map((c) => [c.id, c]));
export const cosmeticById = (id: string | null | undefined): CosmeticDef | undefined => (id ? BY_ID.get(id) : undefined);

/**
 * Stardust earned by a finished run (Roger, Dec 12): 3 per fight won, 5 for finishing, +20 for a 10-win run.
 * A typical 5-win run pays 20; the shop's cheapest look costs 120 (prices doubled, Roger Dec 13).
 */
export const STARDUST = { perWin: 3, perRun: 5, perfectBonus: 20 };
export function runStardust(wins: number, winsToWin = 10): number {
  return STARDUST.perRun + wins * STARDUST.perWin + (wins >= winsToWin ? STARDUST.perfectBonus : 0);
}
