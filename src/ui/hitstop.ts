/**
 * Hitstop: the fight freezes for a moment when a melee autoattack or a crit lands, so the hit feels heavier
 * (Roger, Dec 16). Only playback pauses; flashes, numbers and sparks keep animating through the freeze.
 * The durations are real milliseconds at 1x and shrink with the speed setting, so fast-forward stays fast.
 *
 * Roger is choosing between presets: `?hitstop=<name>` (or the test chip on the fight screen in a build made
 * with VITE_HITSTOP_TEST=1) picks one, and the pick is remembered on this device.
 */
export interface HitstopPreset {
  name: string;
  /** Freeze for a melee autoattack, ms. */
  melee: number;
  /** Freeze for any crit (melee, ranged or skill), ms. */
  crit: number;
  /** Share of the freeze at the end that eases time back up from still to full speed (0 = hard stop, snaps back). */
  ease?: number;
}

export const HITSTOP_PRESETS: HitstopPreset[] = [
  { name: 'off', melee: 0, crit: 0 },
  { name: 'tiny', melee: 30, crit: 55 },
  { name: 'short', melee: 50, crit: 85 },
  { name: 'medium', melee: 70, crit: 120 },
  { name: 'heavy', melee: 100, crit: 170 },
  // Modeled on the weapon-ball video Roger linked (Dec 16): the whole fight holds ~0.1 s on a plain hit, then eases back in.
  { name: 'video', melee: 110, crit: 180, ease: 0.35 },
];
export const DEFAULT_HITSTOP = 'video';

const KEY = 'backpack-battler:hitstop';

const search = () => (typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams());

/** Show the preset switch on the fight screen (test builds, or any ?hitstop= link). */
export const HITSTOP_TEST = import.meta.env.VITE_HITSTOP_TEST === '1' || search().has('hitstop');

const byName = (n: string | null | undefined) => HITSTOP_PRESETS.find((p) => p.name === n);

let current: HitstopPreset = (() => {
  const fromUrl = byName(search().get('hitstop'));
  let saved: string | null = null;
  try { saved = HITSTOP_TEST ? localStorage.getItem(KEY) : null; } catch { /* storage blocked */ }
  return fromUrl ?? byName(saved) ?? byName(DEFAULT_HITSTOP)!;
})();

export const hitstopPreset = () => current;

/** Step to the next preset (test chip) and remember it. */
export function cycleHitstop() {
  const i = HITSTOP_PRESETS.indexOf(current);
  current = HITSTOP_PRESETS[(i + 1) % HITSTOP_PRESETS.length];
  try { localStorage.setItem(KEY, current.name); } catch { /* storage blocked */ }
  return current;
}

/** Playback rate partway through a freeze: 0 while held, then a ramp back to 1 over the preset's ease share. */
export function hitstopRate(left: number, total: number, preset = current) {
  const e = preset.ease ?? 0;
  if (e <= 0 || total <= 0) return 0;
  const p = 1 - left / total;
  return p < 1 - e ? 0 : (p - (1 - e)) / e;
}

/** How long a hit freezes the fight, in real ms at 1x. Skill hits that don't crit, ranged autos and chip ticks: none. */
export function hitstopMs(hit: { crit: boolean; skill?: string }, rangedAuto: boolean, preset = current) {
  if (hit.crit) return preset.crit;
  if (!hit.skill && !rangedAuto) return preset.melee;
  return 0;
}
