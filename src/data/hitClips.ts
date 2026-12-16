/**
 * Recorded autoattack hit sounds per champion (Roger, Dec 16), made with ElevenLabs and picked by Roger from option
 * reels. Files: `sounds/hits/<championId>.m4a`; the build embeds them. So far: Searra's claw scratch (claw option 3).
 * A champion's basic attacks play its clip in place of the generic hit; crits play it over the crit sound. A champion
 * without a file, or a clip that can't play yet, keeps the synth hit.
 */
const files = import.meta.glob('../../sounds/hits/*.{mp3,m4a,wav}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** Champion id -> its hit clip URL. */
export const HIT_CLIPS: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace(/\.[^.]+$/, '').toLowerCase(), url]),
);
