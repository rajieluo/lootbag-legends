/**
 * Background music: one looping track per mood, crossfaded when the screen changes.
 *
 * The tracks are separate files (public/music/, copied next to index.html), fetched the first time their screen
 * opens, so the page itself stays small. If a file can't be fetched (offline, or the one-file artifact build),
 * the game simply has no music there.
 *
 * Loops: each file carries LEAD seconds of its own end in front and a little of its start behind. Playback loops
 * between LEAD and LEAD + `loop`, inside that padding, so the silence audio encoders add never lands on the join.
 */
import { session } from '../game/session';
import { sfx } from './sfx';

export type Mood = 'menu' | 'bagEarly' | 'bagLate' | 'fight1' | 'fight2' | 'fight3' | 'fatigue1' | 'fatigue2' | 'victory' | 'roundWon' | 'roundLost';

export interface Track {
  file: string;
  /** Exact loop length in seconds (the whole length for a `once` track, which has no padding). */
  loop: number;
  /** Plays through once and stops. */
  once?: boolean;
  /** Sound effect played instead when the file can't be loaded. */
  fallback?: 'runWon' | 'win' | 'lose';
  /** Loudness against the other tracks (1 when left out). */
  gain?: number;
  /** Seconds to fade in (FADE when left out). */
  fadeIn?: number;
  /** Keeps its volume under voice lines: the fighters speak right over these. */
  noDuck?: boolean;
}

/** Fight songs start on their first beat, and lower than the rest so hits and skills stay clear over them. */
const FIGHT = { gain: 0.7, fadeIn: 0.05 };

export const TRACKS: Record<Mood, Track> = {
  menu: { file: 'menu.m4a', loop: 45.6 }, // "Road of Legends"
  bagEarly: { file: 'bag-early.m4a', loop: 41.53848073 }, // "Room for One More"
  bagLate: { file: 'bag-late.m4a', loop: 57.53190476 }, // "Fiddler's Pockets"
  fight1: { file: 'fight-1.m4a', loop: 29.09090703, ...FIGHT }, // "Last Stool Standing"
  fight2: { file: 'fight-2.m4a', loop: 30.47619048, ...FIGHT }, // "Blades Drawn"
  fight3: { file: 'fight-3.m4a', loop: 30, ...FIGHT }, // "The Highland Charge"
  fatigue1: { file: 'fatigue-1.m4a', loop: 20.8695691, ...FIGHT }, // "Last Jig Standing"
  fatigue2: { file: 'fatigue-2.m4a', loop: 20.57142857, ...FIGHT }, // "Clash of Champions"
  victory: { file: 'victory.m4a', loop: 30, once: true, fallback: 'runWon' }, // "Drinks on the House"
  roundWon: { file: 'round-won.m4a', loop: 3.37, once: true, fallback: 'win', noDuck: true },
  roundLost: { file: 'round-lost.m4a', loop: 3.8, once: true, fallback: 'lose', noDuck: true },
};

/** The last round whose bag screen plays the early tune (Roger, Dec 21). */
export const EARLY_ROUNDS = 7;

/** The bag screen's music for a round; without a run (recipes opened from the menu) the menu music stays. */
export const bagMood = (round = session.run?.round): Mood => (round === undefined ? 'menu' : round <= EARLY_ROUNDS ? 'bagEarly' : 'bagLate');

/** A fight's song, a different one each round; and the one that takes over when fatigue starts. */
export const fightMood = (round: number): Mood => (['fight1', 'fight2', 'fight3'] as const)[Math.max(0, round - 1) % 3];
export const fatigueMood = (round: number): Mood => (['fatigue1', 'fatigue2'] as const)[Math.max(0, round - 1) % 2];

/** Music by scene. `battle` picks for itself (by round, and again at fatigue). `end` picks for itself (EndScene.create): past runs keep the menu music, a won run has the victory tune. */
export const SCENE_MOOD: Record<string, Mood | null | (() => Mood)> = {
  menu: 'menu', index: 'menu', cosmetics: 'menu', outfits: 'menu', season: 'menu', daily: 'menu',
  shop: () => bagMood(), recipes: () => bagMood(),
};

export const LEAD = 0.2;
/** Under the sound effects and voices: the files are levelled to -16 LUFS. */
const GAIN = 0.2;
const FADE = 0.8;
const DUCKED = 0.35;

interface Playing { mood: Mood; src: AudioBufferSourceNode; gain: GainNode; startedAt: number }

class Music {
  private want: Mood | null = null;
  private now: Playing | null = null;
  private bus: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private loading: Mood | null = null;
  /** Where each track was when it last stopped, so the bag tune carries on after a fight instead of restarting. */
  private position: Partial<Record<Mood, number>> = {};
  /** `once` tracks that have played to their end. */
  private done = new Set<Mood>();
  /** Files fetched ahead of time, until they are played. */
  private ahead: Partial<Record<Mood, Promise<ArrayBuffer>>> = {};

  constructor() {
    sfx.onLevel = () => this.update();
    sfx.onVoice = (seconds) => this.duck(seconds);
  }

  /** Switch to a mood's track (null fades out). Calling it again with the same mood changes nothing. */
  play(mood: Mood | null) {
    if (this.want === mood) return;
    this.want = mood;
    this.update();
  }

  /** Let a `once` track play again from the start. */
  rewind(mood: Mood) {
    this.done.delete(mood);
    delete this.position[mood];
  }

  /** Play a track from its start, even if it has played before. */
  sting(mood: Mood) {
    this.rewind(mood);
    this.play(mood);
  }

  /** Download a track before its screen opens, so it starts on time. */
  prefetch(mood: Mood) {
    if (sfx.level <= 0 || this.ahead[mood]) return;
    const file = this.download(mood);
    file.catch(() => { delete this.ahead[mood]; }); // tried again when it is played
    this.ahead[mood] = file;
  }

  private async download(mood: Mood) {
    const res = await fetch(new URL(`music/${TRACKS[mood].file}`, document.baseURI));
    if (!res.ok) throw new Error(String(res.status));
    return res.arrayBuffer();
  }

  private update() {
    const ctx = sfx.context;
    if (!ctx) return; // no tap yet: sfx calls onLevel when the audio context opens
    if (!this.bus || !this.duckGain) {
      this.bus = ctx.createGain();
      this.bus.gain.value = 0;
      this.duckGain = ctx.createGain();
      // Past the effects' compressor, which would make the music pump with every hit.
      this.duckGain.connect(this.bus).connect(ctx.destination);
    }
    this.bus.gain.setTargetAtTime(sfx.level * GAIN, ctx.currentTime, 0.03);
    // Muted: stop altogether, so nothing is downloaded and the audio hardware can sleep.
    const target = sfx.level > 0 ? this.want : null;
    if (this.now && this.now.mood !== target) this.stop(ctx);
    if (target && !this.now) void this.start(ctx, target);
  }

  private async start(ctx: AudioContext, mood: Mood) {
    if (this.loading === mood || this.done.has(mood)) return;
    this.loading = mood;
    let buf: AudioBuffer | null = null;
    try {
      const file = this.ahead[mood] ?? this.download(mood);
      delete this.ahead[mood];
      buf = await ctx.decodeAudioData(await file);
    } catch { /* no music on this screen; the next visit tries again */ }
    if (this.loading === mood) this.loading = null;
    // The screen may have changed while it loaded. Decoded audio is big (about 20 MB), so it is not kept.
    if (this.now || this.want !== mood || sfx.level <= 0) return;
    const { loop, once, fallback, noDuck, gain: loudness = 1, fadeIn = FADE } = TRACKS[mood];
    if (!buf) {
      if (fallback) sfx.play(fallback);
      if (once) this.done.add(mood);
      return;
    }
    const from = this.position[mood] ?? 0;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    if (!once) {
      src.loop = true;
      src.loopStart = LEAD;
      src.loopEnd = LEAD + loop;
    }
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(loudness, ctx.currentTime + (once ? 0.02 : fadeIn));
    src.connect(gain).connect(noDuck ? this.bus! : this.duckGain!);
    src.start(0, once ? from : LEAD + from);
    const playing = { mood, src, gain, startedAt: ctx.currentTime - from };
    this.now = playing;
    if (once) {
      src.onended = () => {
        if (this.now !== playing) return; // stopped early by a screen change
        this.now = null;
        this.done.add(mood);
        sfx.keepAwake(false);
      };
    }
    sfx.keepAwake(true);
  }

  private stop(ctx: AudioContext) {
    const p = this.now;
    if (!p) return;
    this.now = null;
    const t = ctx.currentTime;
    this.position[p.mood] = (t - p.startedAt) % TRACKS[p.mood].loop;
    p.gain.gain.cancelScheduledValues(t);
    p.gain.gain.setTargetAtTime(0, t, FADE / 4);
    p.src.stop(t + FADE * 1.5);
    sfx.keepAwake(false);
  }

  /** Dip under a voice line. */
  private duck(seconds: number) {
    const ctx = sfx.context;
    if (!ctx || !this.duckGain) return;
    const g = this.duckGain.gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setTargetAtTime(DUCKED, ctx.currentTime, 0.08);
    g.setTargetAtTime(1, ctx.currentTime + seconds, 0.3);
  }
}

export const music = new Music();

/** Start each scene's music when it opens. Call once the game has booted. */
export function installMusic(game: import('phaser').Game) {
  for (const scene of game.scene.scenes) {
    const mood = SCENE_MOOD[scene.scene.key];
    if (mood === undefined) continue;
    const start = () => music.play(typeof mood === 'function' ? mood() : mood);
    scene.events.on('create', start);
    if (scene.scene.isActive()) start(); // the first scene is already up by the time the game is ready
  }
}
