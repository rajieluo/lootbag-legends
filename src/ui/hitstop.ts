/**
 * Hitstop: the fight freezes for a moment when a melee autoattack or a crit lands, so the hit feels heavier
 * (Roger, Dec 16). Only playback pauses; flashes, numbers and sparks keep animating through the freeze.
 * The durations are real milliseconds at 1x and shrink with the speed setting, so fast-forward stays fast.
 *
 * Tuned on the weapon-ball video Roger picked as the reference: the whole fight holds about 0.1 s on a plain hit,
 * then time eases back in instead of snapping. Roger tried five lengths and chose this one ("video" preset).
 */
export const HITSTOP = {
  /** Freeze for a melee autoattack, ms. */
  melee: 110,
  /** Freeze for any crit (melee, ranged or skill), ms. */
  crit: 180,
  /** Share of the freeze at the end that eases time back up from still to full speed. */
  ease: 0.35,
};

/** Playback rate partway through a freeze: 0 while held, then a ramp back to 1 over the last `ease` share. */
export function hitstopRate(left: number, total: number, ease = HITSTOP.ease) {
  if (ease <= 0 || total <= 0) return 0;
  const p = 1 - left / total;
  return p < 1 - ease ? 0 : (p - (1 - ease)) / ease;
}

/** How long a hit freezes the fight, in real ms at 1x. Skill hits that don't crit, ranged autos and chip ticks: none. */
export function hitstopMs(hit: { crit: boolean; skill?: string }, rangedAuto: boolean) {
  if (hit.crit) return HITSTOP.crit;
  if (!hit.skill && !rangedAuto) return HITSTOP.melee;
  return 0;
}
