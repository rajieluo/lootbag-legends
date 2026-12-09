/**
 * Which voice the game uses:
 * - 'recorded': a recorded clip from the voice/ folder when the line has one, else the robot voice.
 * - 'robot': always the browser's speech voice (the original readings), ignoring recorded clips.
 * Switch back to the robot voice by setting this to 'robot'. A page URL with ?voice=robot or
 * ?voice=recorded overrides it for that visit.
 */
export type VoiceMode = 'recorded' | 'robot';
export const VOICE_MODE: VoiceMode = 'recorded';

/**
 * Ultimate voice lines. When a champion's ultimate fires, one of its lines is shown as a callout
 * over the ball and spoken with the browser's speech voice (pitch, rate and a female/male voice set the champion's voice).
 * Edit freely: lines rotate in order, and champions with no entry just stay silent. pitch, rate and
 * voice only shape the robot voice; recorded clips play as they are (see voiceClips.ts).
 */
export interface VoiceDef {
  /** Spoken when the ultimate fires, in order 1, 2, 3, 4 by ults used (counted across fights, per champion), then from 1 again. */
  lines: string[];
  /** Rex only: spoken when Demo and Close's mark executes the enemy. Goes in order like `lines`, with its own count. */
  close?: string[];
  /** Speech pitch, 0 to 2 (1 = normal). */
  pitch: number;
  /** Speech rate, 0.5 to 2 (1 = normal). */
  rate: number;
  /** Callout text colour. */
  color: string;
  /** Which kind of browser voice to pick when the device has both (falls back to any English voice). */
  voice: 'female' | 'male';
}

export const ULT_VOICE: Record<string, VoiceDef> = {
  brakka: { lines: ['You not going anywhere', 'Steel bite back', 'You chase ME now!', 'BRAKKA STAND!'], pitch: 0.5, rate: 0.85, color: '#fbbf24', voice: 'male' },
  lyra: { lines: ['Make a wish!', 'Count them as they fall!', 'Your stars have burned out!', "You can't outrun the sky!"], pitch: 1.2, rate: 1.0, color: '#c4b5fd', voice: 'female' },
  pebble: { lines: ['Feel the earth quake!', 'Down you go!', 'Bigger. Stronger. ROCK!', "Mountains don't move. I do."], pitch: 0.3, rate: 0.8, color: '#e7c98a', voice: 'male' },
  wren: { lines: ['Bullseye!', 'Arrows fly!', 'All bark AND bite!', 'Catch!'], pitch: 1.15, rate: 1.15, color: '#86efac', voice: 'female' },
  kesh: { lines: ['Into the veil.', "Don't blink.", 'From the shadows.', "Time's up."], pitch: 0.8, rate: 0.9, color: '#a78bfa', voice: 'male' },
  varro: { lines: ['Return, my blades!', 'Pick a favorite!', 'A thousand cuts!', 'No blade left behind!'], pitch: 1.0, rate: 0.95, color: '#e2e8f0', voice: 'female' },
  hektor: { lines: ['Doom from above!', 'Bow before Doom!', 'Defy no longer!', 'Bask in my brilliance!'], pitch: 0.6, rate: 0.9, color: '#f87171', voice: 'male' },
  searra: { lines: ['Join the inferno!', 'Only ashes will remain.', 'Face the flames!', 'Welcome to my world!'], pitch: 0.85, rate: 0.95, color: '#fb923c', voice: 'female' },
  rex: { lines: ['Would that help, by chance?', 'All strings attached!', 'Try before you die!', 'Limited time only!'],
    close: ["I'm just circling back.", 'But wait, there was more!', "You're overdraft!", 'Pleasure doing business.'], pitch: 1.15, rate: 1.15, color: '#4ade80', voice: 'male' },
  burdock: { lines: ['The garden wakes!', 'Rise and shine, little ones!', 'Let it grow, let it grow!', 'We bloom together!'], pitch: 0.7, rate: 0.9, color: '#86efac', voice: 'male' },
  fizzwick: { lines: ['Light it up!', "I'm gonna blow!", 'Again. Again!', 'Tick tick boom!'], pitch: 1.8, rate: 1.25, color: '#fb923c', voice: 'male' },
};

/** Hektor's line in the Doom release event (spoken with pitch 0.4, rate 0.6, male). Recorded clip: voice/doom-1. */
export const DOOM_LINE = 'I. Am. Doom.';

const LINE_KEY = 'backpack-battler:voice-line';
let lineCounts: Record<string, number> | null = null;

/** Index of the next line for this champion's line set (e.g. 'rex:close'): 0, 1, 2, 3, 0... Kept on the device across fights. */
export function nextVoiceLine(key: string, count: number): number {
  if (!lineCounts) {
    try { lineCounts = JSON.parse(localStorage.getItem(LINE_KEY) ?? '{}') ?? {}; } catch { lineCounts = {}; }
  }
  const n = lineCounts![key] ?? 0;
  lineCounts![key] = (n + 1) % count;
  try { localStorage.setItem(LINE_KEY, JSON.stringify(lineCounts)); } catch { /* storage blocked: still rotates this session */ }
  return n % count;
}
