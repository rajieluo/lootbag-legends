/**
 * Mastery frames (Roger, Dec 12; per champion since Dec 21): every champion has its own bronze, silver and gold
 * frame, in its colour and hung with its own emblem. A champion's frames are earned by its own mastery level and only
 * that champion wears them. They are never sold, and nothing is granted or stored: having one simply follows from the
 * champion's XP (game/mastery.ts). Drawn in code (ui/cosmeticFx.ts, arena3d/looks.ts), so they need no art.
 */
import { CHAMPION_LIST } from './champions';
import type { CosmeticDef } from './cosmetics';

export type MasteryTier = 'bronze' | 'silver' | 'gold';
/** The little emblem on a champion's frames. */
export type Emblem = 'shield' | 'star' | 'rock' | 'arrow' | 'fangs' | 'bomb' | 'sword' | 'reticle' | 'flame' | 'coin' | 'leaf' | 'gem';

/** A mastery frame: a frame that belongs to one champion. */
export interface MasteryFrame extends CosmeticDef { champion: string; tier: MasteryTier; level: number; emblem: Emblem }

export const MASTERY_TIERS: { tier: MasteryTier; name: string; level: number; label: string; metal: number }[] = [
  { tier: 'bronze', name: 'Bronze', level: 3, label: 'Bronze frame', metal: 0xcd7f45 },
  { tier: 'silver', name: 'Silver', level: 7, label: 'Silver frame', metal: 0xd8dee9 },
  { tier: 'gold', name: 'Gold', level: 10, label: 'Gold frame + Master title', metal: 0xfbbf24 },
];

const LOOK: Record<string, { color: number; emblem: Emblem }> = {
  brakka: { color: 0xd2553f, emblem: 'shield' },
  lyra: { color: 0x8b7bff, emblem: 'star' },
  pebble: { color: 0x7cc8e8, emblem: 'rock' },
  wren: { color: 0xff8fb3, emblem: 'arrow' },
  kesh: { color: 0xbb6ae6, emblem: 'fangs' },
  fizzwick: { color: 0x6f9bff, emblem: 'bomb' },
  varro: { color: 0x7ba3cf, emblem: 'sword' },
  hektor: { color: 0x34b3a2, emblem: 'reticle' },
  searra: { color: 0xff8a3d, emblem: 'flame' },
  rex: { color: 0x5ee896, emblem: 'coin' },
  burdock: { color: 0x9bd35f, emblem: 'leaf' },
  sage: { color: 0xfbbf24, emblem: 'gem' },
  tilly: { color: 0xe0a84a, emblem: 'gem' },
};
/** A champion added later has frames at once: gems, until it gets a line above. */
const PLAIN = { color: 0xe8c170, emblem: 'gem' as const };

export const MASTERY_FRAMES: MasteryFrame[] = CHAMPION_LIST.flatMap((c) => {
  const look = LOOK[c.id] ?? PLAIN;
  const short = c.name.split(' ')[0];
  return MASTERY_TIERS.map((t): MasteryFrame => ({
    id: `mastery_${t.tier}_${c.id}`, type: 'frame', style: 'mastery', name: `${short} ${t.name}`,
    blurb: `Only ${short} wears it.`, unlock: `${short} mastery ${t.level}`,
    color: look.color, color2: t.metal, emblem: look.emblem, champion: c.id, tier: t.tier, level: t.level,
  }));
});

/** A champion's own frames: bronze, silver, gold. */
export const masteryFramesOf = (championId: string) => MASTERY_FRAMES.filter((f) => f.champion === championId);
