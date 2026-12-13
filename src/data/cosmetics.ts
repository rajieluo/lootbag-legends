/**
 * Cosmetics (Roger, Dec 12): looks bought with Stardust, earned by playing. No power, ever: they only change
 * how your own champion and fights look on your device.
 *
 * Three kinds, one of each equipped at a time (global, not per champion):
 * - frame: a ring around your token in fights, your HUD portrait and the home hero portrait.
 * - trail: your token leaves a trail while it moves.
 * - floor: the arena floor your fights use (in place of the random pick).
 *
 * Frames and trails are drawn in code from `style` + `color`/`color2`, so a new one needs no new art.
 * An entry with no `price` cannot be bought: it is granted (champion mastery, daily challenge) and `unlock`
 * says how, for the shop card.
 */
import { MASTERY_COSMETICS } from './masteryCosmetics';

export type CosmeticType = 'frame' | 'trail' | 'floor';
export type FrameStyle = 'ring' | 'runes' | 'thorns' | 'scales';
export type TrailStyle = 'sparks' | 'mist' | 'petals' | 'stars' | 'ribbon';

export interface CosmeticDef {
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
  // Trails
  { id: 'trail_embers', type: 'trail', name: 'Ember Sparks', blurb: 'Hot sparks fly off as you move.', price: 240, style: 'sparks', color: 0xffb347, color2: 0xff5a1f },
  { id: 'trail_frost', type: 'trail', name: 'Frost Mist', blurb: 'A cold haze drifts behind you.', price: 240, style: 'mist', color: 0xbfe8ff, color2: 0x7cc4ff },
  { id: 'trail_petals', type: 'trail', name: 'Petal Drift', blurb: 'Blossom petals scatter in your wake.', price: 240, style: 'petals', color: 0xf7a8c8, color2: 0xfff0f5 },
  { id: 'trail_stars', type: 'trail', name: 'Starlight', blurb: 'Little stars twinkle and fade.', price: 400, style: 'stars', color: 0xfff3b0, color2: 0xb69cff },
  { id: 'trail_shadow', type: 'trail', name: 'Shadow Ribbon', blurb: 'A long violet ribbon follows you.', price: 500, style: 'ribbon', color: 0x8b5cf6, color2: 0x1e1038 },
  // Floors (the three Dec 8 drafts that were not picked for the random rotation)
  { id: 'floor_forge', type: 'floor', name: 'Ember Forge', blurb: 'Iron plates over glowing coals.', price: 500, arena: 'forge' },
  { id: 'floor_frost', type: 'floor', name: 'Frostpeak Lake', blurb: 'Fight on a frozen mountain lake.', price: 500, arena: 'frost' },
  { id: 'floor_hall', type: 'floor', name: 'Royal Hall', blurb: 'Checkered marble and the blocky king on his throne.', price: 500, arena: 'hall' },
  // Champion mastery rewards (game/mastery.ts): granted only
  ...MASTERY_COSMETICS,
];

export const COSMETIC_TYPES: CosmeticType[] = ['frame', 'trail', 'floor'];
export const TYPE_LABEL: Record<CosmeticType, string> = { frame: 'Frames', trail: 'Trails', floor: 'Floors' };

const BY_ID = new Map(COSMETICS.map((c) => [c.id, c]));
export const cosmeticById = (id: string | null | undefined): CosmeticDef | undefined => (id ? BY_ID.get(id) : undefined);

/**
 * Stardust earned by a finished run (Roger, Dec 12): 3 per fight won, 5 for finishing, +20 for a 10-win run.
 * A typical 5-win run pays 20; the shop's cheapest look costs 120 (prices doubled, Roger Dec 13).
 */
export const STARDUST = { perWin: 3, perRun: 5, perfectBonus: 20 };
export function runStardust(wins: number, winsToWin = 10): number {
  return STARDUST.perRun + wins * STARDUST.perWin + (wins >= winsToWin ? STARDUST.perfectBonus : 0);
}
