/**
 * Mastery-only cosmetics (Roger, Dec 12): earned through champion mastery (game/mastery.ts), never sold.
 * Frames are shared: the first champion to reach the level unlocks them. Each champion has its own trail at
 * mastery 5, drawn by the cosmetics renderer from a style and that champion's portrait colours.
 */
import { CHAMPION_LIST } from './champions';
import type { CosmeticDef, FrameStyle, TrailStyle } from './cosmetics';

/** Mastery levels that unlock the shared frames. */
export const MASTERY_FRAMES: Record<number, { id: string; label: string }> = {
  3: { id: 'mastery_frame_bronze', label: 'Bronze frame' },
  7: { id: 'mastery_frame_silver', label: 'Silver frame' },
  10: { id: 'mastery_frame_gold', label: 'Gold frame + Master title' },
};
export const TRAIL_LEVEL = 5;
export const trailId = (championId: string) => `mastery_trail_${championId}`;


const FRAME_LOOK: Record<string, { name: string; style: FrameStyle; color: number; color2: number }> = {
  mastery_frame_bronze: { name: 'Bronze Mastery Frame', style: 'ring', color: 0xcd7f45, color2: 0x7a4422 },
  mastery_frame_silver: { name: 'Silver Mastery Frame', style: 'runes', color: 0xd8dee9, color2: 0x7d8799 },
  mastery_frame_gold: { name: 'Gold Mastery Frame', style: 'runes', color: 0xfbbf24, color2: 0xb45309 },
};

/** Trail style and colours per champion (colours from the portrait backgrounds). */
const TRAIL_LOOK: Record<string, { style: TrailStyle; color: number; color2: number }> = {
  brakka: { style: 'sparks', color: 0xd2553f, color2: 0xffc078 },
  lyra: { style: 'stars', color: 0x6a56e0, color2: 0xe0d7ff },
  pebble: { style: 'mist', color: 0xa6e6fa, color2: 0x2a6a9c },
  wren: { style: 'petals', color: 0xffb0c8, color2: 0x6a1a44 },
  kesh: { style: 'mist', color: 0xbb6ae6, color2: 0x240d48 },
  fizzwick: { style: 'sparks', color: 0x6f9bff, color2: 0xfde68a },
  varro: { style: 'ribbon', color: 0x7ba3cf, color2: 0xe2e8f0 },
  hektor: { style: 'sparks', color: 0x34b3a2, color2: 0xa7f3d0 },
  searra: { style: 'sparks', color: 0xffa94f, color2: 0xef4444 },
  rex: { style: 'ribbon', color: 0x5ee896, color2: 0x0a3022 },
  burdock: { style: 'petals', color: 0xd9f99d, color2: 0x14532d },
};
const DEFAULT_TRAIL: { style: TrailStyle; color: number; color2: number } = { style: 'sparks', color: 0xe8c170, color2: 0xffffff };

export const MASTERY_COSMETICS: CosmeticDef[] = [
  ...Object.entries(MASTERY_FRAMES).map(([level, f]) => ({
    id: f.id,
    type: 'frame' as const,
    ...FRAME_LOOK[f.id],
    blurb: `Earned by reaching mastery ${level} with any champion.`,
    unlock: `Any champion mastery ${level}`,
  })),
  ...CHAMPION_LIST.map((c) => {
    const short = c.name.split(' ')[0].replace(/,$/, '');
    return {
      id: trailId(c.id),
      type: 'trail' as const,
      name: `${short}'s Trail`,
      blurb: `${short}'s colours follow your token around the arena.`,
      unlock: `${short} mastery ${TRAIL_LEVEL}`,
      ...(TRAIL_LOOK[c.id] ?? DEFAULT_TRAIL),
    };
  }),
];
