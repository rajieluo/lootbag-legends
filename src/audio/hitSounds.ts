import type { Sfx } from './sfx';

/** Not redone yet (Roger, Dec 23): their hits, plants included, keep the synthesized sounds. */
export const OLD_SOUNDS = new Set(['rex', 'burdock']);

/** Damage over time: each tick is a quiet sizzle, not a punch. */
const BURNS = new Set(['Tar Burn', 'Scorched Earth', 'Burn', 'Fire Wall', 'Burning Ground']);

/** Skills that land with a sound of their own. */
const LAND: Record<string, string> = {
  'Piercing Arrow': 'land:piercingarrow',
  'Recall Slash': 'land:recallslash',
  Fireblast: 'land:fire', 'Flame Wave': 'land:fire', Dragonborn: 'land:fire', 'Fury Wing': 'land:fire',
  Gorge: 'land:gorge',
  Nip: 'land:nip',
};

/** Skills that hit with a body blow or plain magic rather than with the champion's weapon: the shared hit sounds. */
const PLAIN = new Set(['Shield Bash', 'Seismic Slam', 'Arcane Lance', 'Repulse', 'Rockfist', 'Landslide', 'Blast Mine', 'Big Boom', 'Echo']);

export interface HitSound {
  /** Recorded sound to play, if there is one. */
  key?: string;
  /** Shared sound: played when there is no `key`, or no recording of it. */
  base: Sfx;
  /** A crit plays this on top of `key`. */
  crit?: Sfx;
  /** Keep the synthesized version of `base`. */
  synthOnly?: boolean;
}

/** What a hit sounds like: the attacker's weapon, the skill's own landing, or one of the shared hits. */
export function hitSound(champ: string, hit: { skill?: string; crit: boolean; magic: boolean }, rangedAuto: boolean): HitSound {
  if (hit.skill && BURNS.has(hit.skill)) return { base: 'burnTick' };
  const base: Sfx = hit.crit ? (hit.magic ? 'critMagic' : 'crit') : hit.magic ? 'hitMagic' : rangedAuto ? 'hitRanged' : 'hit';
  if (OLD_SOUNDS.has(champ)) return { base, synthOnly: true };
  if (hit.skill && PLAIN.has(hit.skill)) return { base };
  // Every arrow lands like one: Wren's basic shots and Volley, and the extra one from Tempest Bow.
  const arrow = champ === 'wren' || hit.skill === 'Split Shot';
  const key = (hit.skill && LAND[hit.skill]) || (arrow ? 'hitRanged' : `strike:${champ}`);
  return { key, base, ...(hit.crit ? { crit: base } : {}) };
}
