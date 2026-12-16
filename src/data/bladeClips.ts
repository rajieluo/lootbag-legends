/**
 * Recorded slash sounds for blade autoattacks (Roger, Dec 16): Brakka's greatsword, Varrie's sword and Kesh's daggers.
 * Made with ElevenLabs sound effects and shaped toward the slash in Roger's reference video (dry, mid-range, short):
 * 350 Hz-4.5 kHz band, starting 15 ms before the cut, 45 ms decay. Roger picked option C for Brakka (pitched down
 * to 0.8) and Varrie, F for Kesh (pitched up to 1.15). Files: `sounds/blades/<championId>.m4a` (Varrie = varro);
 * the build embeds them. A champion without a file, or a clip that can't play, uses the synth 'slash' in sfx.ts.
 */
const files = import.meta.glob('../../sounds/blades/*.{mp3,m4a,wav}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** Champion id -> its slash clip URL. */
export const BLADE_CLIPS: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace(/\.[^.]+$/, '').toLowerCase(), url]),
);
