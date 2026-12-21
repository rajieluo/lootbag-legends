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
import { sfx } from './sfx';

export type Mood = 'menu' | 'bag';

export interface Track { file: string; /** Exact loop length in seconds. */ loop: number }

export const TRACKS: Record<Mood, Track> = {
  menu: { file: 'menu.m4a', loop: 45.6 }, // "Road of Legends"
  bag: { file: 'bag.m4a', loop: 57.43589569 }, // "Fiddler's Pockets"
};

/** Music by scene. `end` picks for itself (EndScene.create): past runs keep the menu music, a finished run has none. */
export const SCENE_MOOD: Record<string, Mood | null> = {
  menu: 'menu', index: 'menu', cosmetics: 'menu', outfits: 'menu', season: 'menu', daily: 'menu',
  shop: 'bag', recipes: 'bag',
  battle: null,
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
    if (this.loading === mood) return;
    this.loading = mood;
    let buf: AudioBuffer | null = null;
    try {
      const res = await fetch(new URL(`music/${TRACKS[mood].file}`, document.baseURI));
      if (!res.ok) throw new Error(String(res.status));
      buf = await ctx.decodeAudioData(await res.arrayBuffer());
    } catch { /* no music on this screen; the next visit tries again */ }
    if (this.loading === mood) this.loading = null;
    // The screen may have changed while it loaded. Decoded audio is big (about 20 MB), so it is not kept.
    if (!buf || this.now || this.want !== mood || sfx.level <= 0) return;
    const { loop } = TRACKS[mood];
    const from = (this.position[mood] ?? 0) % loop;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.loopStart = LEAD;
    src.loopEnd = LEAD + loop;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(1, ctx.currentTime + FADE);
    src.connect(gain).connect(this.duckGain!);
    src.start(0, LEAD + from);
    this.now = { mood, src, gain, startedAt: ctx.currentTime - from };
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
    scene.events.on('create', () => music.play(mood));
    if (scene.scene.isActive()) music.play(mood); // the first scene is already up by the time the game is ready
  }
}
