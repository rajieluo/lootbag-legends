/**
 * Recorded voice clips. Drop audio files into the repo's top-level `voice/` folder, named
 * <championId>-<lineNumber>.<ext> (lineNumber counts from 1 in the order of voiceLines.ts, e.g.
 * lyra-1.mp3 = Lyra's first ult line). `rex-close-<n>` are Rex's execute lines; `<id>-pick|win|ko-<n>` are the pick, win and knockout lines; `doom-1` is Hektor's
 * "I. Am. Doom." from the Doom event.
 * The build embeds every file it finds (the game ships as one HTML file), so the clip follows the
 * line's position, not its text: editing a line's words keeps its clip until a new file replaces it.
 *
 * Any line without a file, and every line while VOICE_MODE is 'robot', uses the browser's speech
 * voice (the original "robot" readings, set by pitch/rate/voice in voiceLines.ts).
 */
import { DOOM_LINE, ULT_VOICE, VOICE_MODE, type VoiceMode } from './voiceLines';

/** Audio types every target browser plays (iOS Safari can't play OGG). MP3 or M4A keep the page small. */
export const CLIP_EXTENSIONS = ['mp3', 'm4a', 'wav'] as const;

const files = import.meta.glob('../../voice/*.{mp3,m4a,wav,MP3,M4A,WAV}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** The lines that can have a recorded clip, by file name (without extension). */
export function clipSlots(): Record<string, string> {
  const slots: Record<string, string> = {};
  for (const [champ, v] of Object.entries(ULT_VOICE)) {
    v.lines.forEach((line, i) => { slots[`${champ}-${i + 1}`] = line; });
    v.close?.forEach((line, i) => { slots[`${champ}-close-${i + 1}`] = line; });
    for (const set of ['pick', 'win', 'ko'] as const) v[set]?.forEach((line, i) => { slots[`${champ}-${set}-${i + 1}`] = line; });
  }
  slots['doom-1'] = DOOM_LINE;
  return slots;
}

/** File base name (lower case, no folder or extension) -> its URL. */
export const CLIP_FILES: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace(/\.[^.]+$/, '').toLowerCase(), url]),
);

/** Line text -> recorded clip URL. */
export const VOICE_CLIPS: Record<string, string> = Object.fromEntries(
  Object.entries(clipSlots()).filter(([slot]) => CLIP_FILES[slot]).map(([slot, line]) => [line, CLIP_FILES[slot]]),
);

/** VOICE_MODE, unless the page URL says ?voice=robot or ?voice=recorded (handy for comparing the two). */
export function voiceMode(): VoiceMode {
  try {
    const q = new URLSearchParams(window.location.search).get('voice');
    if (q === 'robot' || q === 'recorded') return q;
  } catch { /* not in a browser */ }
  return VOICE_MODE;
}
