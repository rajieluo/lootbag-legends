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
  /** Spoken when the ultimate fires: a random one of these each time. */
  lines: string[];
  /** Rex only: spoken when Demo and Close's mark executes the enemy, a random one each time. */
  close?: string[];
  /** Spoken when the champion is picked on the home screen, a random one each time. Clips: voice/<id>-pick-<n>. */
  pick?: string[];
  /** Spoken by the fight's winner about 1.6 s after the fight ends. Clips: voice/<id>-win-<n>. */
  win?: string[];
  /** Spoken by the loser as they are knocked out. Clips: voice/<id>-ko-<n>. */
  ko?: string[];
  /** Speech pitch, 0 to 2 (1 = normal). */
  pitch: number;
  /** Speech rate, 0.5 to 2 (1 = normal). */
  rate: number;
  /** Callout text colour. */
  color: string;
  /** Which kind of browser voice to pick when the device has both (falls back to any English voice). */
  voice: 'female' | 'male';
}

/** Hektor's line in the Doom release event, also one of his ult lines (spoken with pitch 0.4, rate 0.6, male). Both use the clip voice/doom-1. */
export const DOOM_LINE = 'I. Am. Doom.';

export const ULT_VOICE: Record<string, VoiceDef> = {
  brakka: { lines: ['YOU NOT GOING ANYWHERE', 'STEEL BITE BACK!', 'YOU CHASE ME NOW!', 'BRAKKA STAND!'], pitch: 0.5, rate: 0.85, color: '#fbbf24', voice: 'male' },
  lyra: { lines: ['Make a wish!', 'Count them as they fall!', 'Your stars have burned out!', "You can't outrun the sky!"], pitch: 1.2, rate: 1.0, color: '#c4b5fd', voice: 'female' },
  pebble: { lines: ['Feel the earth quake!', 'Down you go!', 'Bigger. Stronger. ROCK!', "Mountains don't move. I do."], pitch: 0.3, rate: 0.8, color: '#e7c98a', voice: 'male' },
  wren: { lines: ['Bullseye!', 'Arrows fly!', 'Try dodging these!', 'Catch!'], pitch: 1.15, rate: 1.15, color: '#86efac', voice: 'female' },
  kesh: { lines: ['Into the veil.', "Don't blink.", 'From the shadows.', "Time's up."], pitch: 0.8, rate: 0.9, color: '#a78bfa', voice: 'male' },
  varro: { lines: ['Return, my blades!', 'Pick a favorite!', 'A thousand cuts!', 'No blade left behind!'], pitch: 1.0, rate: 0.95, color: '#e2e8f0', voice: 'female' },
  hektor: { lines: ['Doom from above!', 'Bow before Doom!', DOOM_LINE, 'Bask in my brilliance!'], pitch: 0.6, rate: 0.9, color: '#f87171', voice: 'male' },
  searra: { lines: ['Join the inferno!', 'Only ashes will remain.', 'Face the flames!', 'Welcome to my world!'], pitch: 0.85, rate: 0.95, color: '#fb923c', voice: 'female' },
  rex: { lines: ['Can I interest you in this?', 'All strings attached!', 'Try before you die!', 'Limited time only!'],
    close: ["I'm just circling back.", 'But wait, there was more!', "You're overdrawn!", 'Pleasure doing business.'], pitch: 1.15, rate: 1.15, color: '#4ade80', voice: 'male' },
  sage: { lines: ["One of me wasn't enough!", "Which one's the real me?", 'Plenty more of me!', 'Surrounded by greatness!'], pitch: 1.25, rate: 1.15, color: '#fbbf24', voice: 'male' },
  burdock: { lines: ['The garden wakes!', 'Rise and shine, little ones!', 'Let it grow, let it grow!', 'We bloom together!'], pitch: 0.7, rate: 0.9, color: '#86efac', voice: 'male' },
  tilly: { lines: ['Bolt, play dead!', 'I can fix him!', "He's meant to do that!", 'Now, Bolt!'], pitch: 1.4, rate: 1.1, color: '#fcd34d', voice: 'female' },
  fizzwick: { lines: ['Light it up!', "I'm gonna blow!", 'Again. Again!', 'Tick tick boom!'], pitch: 1.8, rate: 1.25, color: '#fb923c', voice: 'male' },
};

/** Pick, win and knockout lines (Roger, Dec 17), voiced like the ult lines. */
const MOMENT_LINES: Record<string, Pick<VoiceDef, 'pick' | 'win' | 'ko'>> = {
  brakka: { pick: ['Brakka fight now!', 'Brakka ready. Give axe.'], win: ['Brakka win. Easy.', 'Bag full of victory!'], ko: ['Brakka... get up... later.', 'Not done. Never done.'] },
  lyra: { pick: ['The stars are watching.', "Let's light up the sky."], win: ['Written in the stars.', 'Another star for my collection.'], ko: ['The night grows dark...', 'Even stars fall.'] },
  pebble: { pick: ['Pebble... rolls in.', 'Small rock. Big plans.'], win: ['Solid.', 'Rock beats everything.'], ko: ['Just... a little crack.', 'Back to gravel.'] },
  wren: { pick: ["Eyes up. I've got this.", "Quiver's full!"], win: ['Right on target!', 'Never missed a thing.'], ko: ['Out of arrows...', "I didn't see that coming."] },
  kesh: { pick: ["You won't see me coming.", 'The veil opens.'], win: ['Clean.', 'Gone without a trace.'], ko: ['Back to the shadows...', 'Seen... at last.'] },
  varro: { pick: ['A hundred blades, at your service.', "Let's see your steel."], win: ['Not a scratch on my blades!', 'Sharpest in the arena.'], ko: ['My blades... scattered.', 'Dulled, for now.'] },
  hektor: { pick: ['Doom has chosen you.', 'Kneel, and fight.'], win: ['As foretold.', 'Doom is inevitable.'], ko: ['Doom... delayed.', 'This is not the end of Doom.'] },
  searra: { pick: ['The fire rises.', 'The hearth is warm. For now.'], win: ['Burned to a crisp.', 'Nothing left but embers.'], ko: ['My fire... flickers.', 'The flame will return.'] },
  rex: { pick: ['Rex Revenue, at your service!', 'Have I got a deal for you!'], win: ['Sold!', 'A very profitable quarter.'], ko: ['No refunds...', "I'll circle back."] },
  sage: { pick: ['The Great Sage has arrived!', 'Hold my peach.'], win: ['Go on, you may bow.', 'Not even one hair out of place.'], ko: ['Just a clone...', 'Five hundred years... again?'] },
  burdock: { pick: ["Let's plant something.", 'Every seed counts.'], win: ['A fine harvest.', 'Blooming lovely.'], ko: ['Back to the soil...', 'Pruned.'] },
  tilly: { pick: ['Walkies, Bolt!', 'He only bites on purpose.'], win: ["Who's a good boy? Bolt is!", 'And no parts left over!'], ko: ['Bolt... stay...', 'Bolt, fetch... help...'] },
  fizzwick: { pick: ["Fizzwick's on the job!", 'Who wants explosions?'], win: ['Kaboom! Ha!', 'Science wins again!'], ko: ['Ow. Too much boom.', 'Back to the workshop...'] },
};
for (const [id, m] of Object.entries(MOMENT_LINES)) Object.assign(ULT_VOICE[id], m);

/** Which line set a moment uses. */
export type VoiceMoment = 'pick' | 'win' | 'ko';

/** Index of a random line (each ult picks any of the lines, for the player and the ghost alike). Presentation only, not the fight rng. */
export function randomVoiceLine(count: number): number {
  return Math.floor(Math.random() * count);
}
