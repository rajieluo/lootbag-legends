/**
 * Recorded blade sounds for sword and dagger autoattacks (Roger, Dec 16): Brakka's greatsword, Varrie's curved
 * sword and Kesh's daggers. Files live in `sounds/blades/`, named `<championId>-<n>` (Varrie = varro); a random
 * variant plays on each hit so repeats don't sound identical. Made with ElevenLabs sound effects, trimmed to the
 * cut itself (25 ms before the peak) with a fast decay so they stay short and crisp like the reference video.
 * The build embeds every file it finds. A champion with no file falls back to the synthesized 'slash' in sfx.ts.
 */
const files = import.meta.glob('../../sounds/blades/*.{mp3,m4a,wav}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** Champion id -> its clips' URLs. */
export const BLADE_CLIPS: Record<string, string[]> = {};
for (const [path, url] of Object.entries(files)) {
  const m = /([a-z0-9]+)-\d+\.[a-z0-9]+$/i.exec(path);
  if (m) (BLADE_CLIPS[m[1].toLowerCase()] ??= []).push(url);
}

/** Champions whose basic attacks are blades and get the slash sound. */
export const BLADE_CHAMPS = new Set(['brakka', 'varro', 'kesh']);

/** A random clip for this champion, or undefined if it has none. */
export function bladeClip(champId: string): string | undefined {
  const list = BLADE_CLIPS[champId];
  return list?.length ? list[Math.floor(Math.random() * list.length)] : undefined;
}
