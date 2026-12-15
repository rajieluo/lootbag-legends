/**
 * Mastery-only cosmetics (Roger, Dec 12): earned through champion mastery (game/mastery.ts), never sold.
 * Frames are shared: the first champion to reach the level unlocks them. Drawn by the cosmetics renderer from a style
 * and colours, so they need no art. (A per-champion trail at mastery 5 was removed, Roger Dec 12.)
 */
import type { CosmeticDef, FrameStyle } from './cosmetics';

/** Mastery levels that unlock the shared frames. */
export const MASTERY_FRAMES: Record<number, { id: string; label: string }> = {
  3: { id: 'mastery_frame_bronze', label: 'Bronze frame' },
  7: { id: 'mastery_frame_silver', label: 'Silver frame' },
  10: { id: 'mastery_frame_gold', label: 'Champion border, gold frame + Master title' },
};

const FRAME_LOOK: Record<string, { name: string; style: FrameStyle; color: number; color2: number }> = {
  mastery_frame_bronze: { name: 'Bronze Mastery Frame', style: 'ring', color: 0xcd7f45, color2: 0x7a4422 },
  mastery_frame_silver: { name: 'Silver Mastery Frame', style: 'runes', color: 0xd8dee9, color2: 0x7d8799 },
  mastery_frame_gold: { name: 'Gold Mastery Frame', style: 'runes', color: 0xfbbf24, color2: 0xb45309 },
};

export const MASTERY_COSMETICS: CosmeticDef[] = [
  ...Object.entries(MASTERY_FRAMES).map(([level, f]) => ({
    id: f.id,
    type: 'frame' as const,
    ...FRAME_LOOK[f.id],
    blurb: `Earned by reaching mastery ${level} with any champion.`,
    unlock: `Any champion mastery ${level}`,
  })),
];

/**
 * Champion border (Roger, Dec 12): at mastery 10 a champion gets its own border in its colours, shown round its
 * portrait on the home screen and round your token and HUD portrait in its fights. An equipped frame takes its place.
 * Not in the shop or the Cosmetics screen: it comes with the level.
 */
const BORDER_COLOR: Record<string, number> = {
  brakka: 0xd2553f, lyra: 0x8b7bff, pebble: 0x7cc8e8, wren: 0xff8fb3, kesh: 0xbb6ae6, fizzwick: 0x6f9bff,
  varro: 0x7ba3cf, hektor: 0x34b3a2, searra: 0xff8a3d, rex: 0x5ee896, burdock: 0x9bd35f, tilly: 0xe0a84a,
};
export function championBorder(championId: string): CosmeticDef {
  return {
    id: `mastery_border_${championId}`, type: 'frame', name: 'Mastery Border', blurb: 'Mastery 10 with this champion.',
    unlock: 'Mastery 10', style: 'runes', color: BORDER_COLOR[championId] ?? 0xe8c170, color2: 0xfbbf24,
  };
}
