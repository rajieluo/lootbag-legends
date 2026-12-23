/**
 * Recorded sound effects (made with ElevenLabs). Drop audio files into the repo's top-level `sounds/`
 * folder; the build embeds every file it finds (the game ships as one HTML file).
 *
 * Names (lower case, without extension):
 * - `<sfx>-<n>`: a variant of a named sound, e.g. `hit-1`, `hit-2`, `crit-1` (see Sfx in sfx.ts).
 *   A random variant plays each time, so repeats don't sound identical.
 * - `cast-<championId>-1` / `cast-<championId>-2`: that champion's A1 / A2 (optionally `-<n>` variants).
 * - `ult-<championId>`: that champion's ultimate (optionally `ult-<championId>-<n>` variants).
 * - `strike-<championId>-<n>`: that champion's basic attack landing (their blade, boulder, arrow...), and skills that hit
 *   with the same thing; `shoot-<championId>-<n>`: a ranged champion's basic shot leaving.
 * - `land-<name>-<n>`: one skill landing (see audio/hitSounds.ts); `fx-<name>-<n>`: a moment with no synth version.
 * - `cast-searradragon-1` / `-2`: Searra's dragon skills.
 *
 * Any sound without a file, and every sound while SFX_MODE is 'synth', uses the synthesized version in sfx.ts.
 */

/** 'samples': recorded files when there are some, else synth. 'synth': always the synthesized sounds. */
export type SfxMode = 'samples' | 'synth';
export const SFX_MODE: SfxMode = 'samples';

const files = import.meta.glob('../../sounds/*.{mp3,m4a,wav,MP3,M4A,WAV}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** File base name (lower case) -> URL. */
export const SOUND_FILES: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace(/\.[^.]+$/, '').toLowerCase(), url]),
);

/** Sound key (`hit`, `cast:lyra:0`, `ult:lyra`) -> its variants' URLs. */
export function groupSounds(names: string[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  const add = (key: string, name: string) => (out[key] ??= []).push(name);
  for (const name of [...names].sort()) {
    let m = /^cast-([a-z0-9]+)-([12])(?:-\d+)?$/.exec(name);
    if (m) { add(`cast:${m[1]}:${Number(m[2]) - 1}`, name); continue; }
    m = /^ult-([a-z0-9]+)(?:-\d+)?$/.exec(name);
    if (m) { add(`ult:${m[1]}`, name); continue; }
    m = /^(strike|shoot|land|fx)-([a-z0-9]+?)(?:-\d+)?$/.exec(name);
    if (m) { add(`${m[1]}:${m[2]}`, name); continue; }
    m = /^([a-zA-Z]+)-\d+$/.exec(name);
    if (m) add(m[1], name);
  }
  return out;
}

const grouped = groupSounds(Object.keys(SOUND_FILES));
/** Sound key -> variant URLs. Keys of named sounds are lower case (e.g. `hitmagic`). */
export const SOUND_VARIANTS: Record<string, string[]> = Object.fromEntries(
  Object.entries(grouped).map(([k, names]) => [k.toLowerCase(), names.map((n) => SOUND_FILES[n])]),
);

/** SFX_MODE, unless the page URL says ?sfx=synth or ?sfx=samples (handy for comparing). */
export function sfxMode(): SfxMode {
  try {
    const q = new URLSearchParams(window.location.search).get('sfx');
    if (q === 'synth' || q === 'samples') return q;
  } catch { /* not in a browser */ }
  return SFX_MODE;
}
