/**
 * Background music: one looping track per mood, crossfaded when the screen changes.
 *
 * The tracks are separate files (public/music/, copied next to index.html), so the page itself stays small. Each
 * screen gets the next screen's track ready (`next`), so it starts at once (Roger, Dec 22). If a file can't be
 * fetched (offline, or the one-file artifact build), the game simply has no music there.
 *
 * Loops: each file carries LEAD seconds of its own end in front and a little of its start behind. Playback loops
 * between LEAD + `intro` and `loop` seconds later, inside that padding, so the silence audio encoders add never lands on the join.
 */
import { loadDailyRun } from '../game/dailyStore';
import { isOver, runWon, loadRun, type RunState } from '../game/run';
import { session } from '../game/session';
import { sfx } from './sfx';

export type Mood = 'menu' | 'bagEarly' | 'bagLate' | 'fight1' | 'fight2' | 'fight3' | 'fatigue1' | 'fatigue2' | 'victory' | 'lost' | 'roundWon' | 'roundLost';

export interface Track {
  file: string;
  /** Exact loop length in seconds (the whole length for a `once` track, which has no padding). */
  loop: number;
  /** Seconds played once before the loop (0 when left out). The loop's own end then holds these bars again, so they can differ. */
  intro?: number;
  /** Plays through once and stops. */
  once?: boolean;
  /** Sound effect played instead when the file can't be loaded. */
  fallback?: 'runWon' | 'runLost' | 'win' | 'lose';
  /** Seconds to fade in (FADE when left out). */
  fadeIn?: number;
}

/** Fight songs start on their first beat, so they barely fade in. */
const FIGHT = { fadeIn: 0.05 };

export const TRACKS: Record<Mood, Track> = {
  menu: { file: 'menu.m4a', loop: 48, intro: 7.2 }, // "Road of Legends"; the closing trumpet note plays over the opening bars from the second time on (Roger)
  bagEarly: { file: 'bag-early.m4a', loop: 41.53848073 }, // "Room for One More"
  bagLate: { file: 'bag-late.m4a', loop: 57.53190476 }, // "Fiddler's Pockets"
  fight1: { file: 'fight-1.m4a', loop: 29.09090703, ...FIGHT }, // "Last Stool Standing"
  fight2: { file: 'fight-2.m4a', loop: 30.47619048, ...FIGHT }, // "Blades Drawn"
  fight3: { file: 'fight-3.m4a', loop: 30, ...FIGHT }, // "The Duel"
  fatigue1: { file: 'fatigue-1.m4a', loop: 20.8695691, ...FIGHT }, // "Last Jig Standing"
  fatigue2: { file: 'fatigue-2.m4a', loop: 20.57142857, ...FIGHT }, // "Clash of Champions"
  victory: { file: 'victory.m4a', loop: 30, once: true, fallback: 'runWon' }, // "Drinks on the House"
  lost: { file: 'lost.m4a', loop: 30, once: true, fallback: 'runLost' }, // "Another Round"
  roundWon: { file: 'round-won.m4a', loop: 3.37, once: true, fallback: 'win' },
  roundLost: { file: 'round-lost.m4a', loop: 3.8, once: true, fallback: 'lose' },
};

/** The last round whose bag screen plays the early tune (Roger, Dec 21). */
export const EARLY_ROUNDS = 7;

/** The bag screen's music for a round; without a run (recipes opened from the menu) the menu music stays. */
export const bagMood = (round = session.run?.round): Mood => (round === undefined ? 'menu' : round <= EARLY_ROUNDS ? 'bagEarly' : 'bagLate');

/** A fight's song: rounds 1 to 5, 6 to 10, then the rest (Roger, Dec 21). */
export const fightMood = (round: number): Mood => (round <= 5 ? 'fight1' : round <= 10 ? 'fight2' : 'fight3');
/** The song that takes over when fatigue starts, in turn by round. */
export const fatigueMood = (round: number): Mood => (['fatigue1', 'fatigue2'] as const)[Math.max(0, round - 1) % 2];

/** Music by scene. `battle` picks for itself (by round, and again at fatigue). `end` picks for itself (EndScene.create): past runs keep the menu music, a won run has the victory tune. */
export const SCENE_MOOD: Record<string, Mood | null | (() => Mood)> = {
  menu: 'menu', index: 'menu', cosmetics: 'menu', outfits: 'menu', season: 'menu', daily: 'menu', gauntlet: 'menu',
  shop: () => bagMood(), recipes: () => bagMood(),
};

/** What plays after a screen: `ready` is downloaded and decoded, `later` (a step further on) only downloaded. */
export interface UpNext { ready: Mood[]; later?: Mood[] }

/** From a menu: the bag screen of the saved run, or of a new one, and then its fight. */
const nextFromMenu = (saved: RunState | null): UpNext => {
  const round = saved?.round ?? 1;
  return { ready: [bagMood(round)], later: [fightMood(round), bagMood(1), fightMood(1)] };
};
/** From the bag screen: this round's fight, then its result jingles and fatigue song. */
export const nextFromBag = (round: number): UpNext => ({ ready: [fightMood(round)], later: ['roundWon', 'roundLost', fatigueMood(round)] });
/** Once a fight's result is counted: the results screen's tune, or the next round's bag screen. */
export const nextFromResult = (run: Pick<RunState, 'wins' | 'lives' | 'round'> & Partial<Pick<RunState, 'mode' | 'history'>>): Mood =>
  !isOver(run as RunState) ? bagMood(run.round) : runWon({ mode: run.mode, wins: run.wins, history: run.history ?? [] }) ? 'victory' : 'lost';

/** What to get ready when a scene opens. Fights and the results screen say so themselves; screens left out keep what the one before asked for. */
const SCENE_NEXT: Record<string, () => UpNext> = {
  menu: () => nextFromMenu(loadRun()),
  daily: () => nextFromMenu(loadDailyRun()),
  shop: () => nextFromBag(session.run?.round ?? 1),
};

export const LEAD = 0.2;

/** Where a looping track is, in seconds after LEAD, once it has played for `t` seconds from its start. */
export const loopPosition = ({ loop, intro = 0 }: Track, t: number) => (t < intro + loop ? t : intro + ((t - intro) % loop));
/** Under the sound effects and voices: the files are levelled to -16 LUFS. */
const GAIN = 0.2;
const FADE = 0.8;

interface Playing { mood: Mood; src: AudioBufferSourceNode; gain: GainNode; startedAt: number }

class Music {
  private want: Mood | null = null;
  private now: Playing | null = null;
  private bus: GainNode | null = null;
  private loading: Mood | null = null;
  /** Where each track was when it last stopped, so the bag tune carries on after a fight instead of restarting. */
  private position: Partial<Record<Mood, number>> = {};
  /** `once` tracks that have played to their end. */
  private done = new Set<Mood>();
  /** Every file downloaded so far (all of them together are about 4 MB), so none is fetched twice. */
  private files = new Map<Mood, Promise<ArrayBuffer>>();
  /** Tracks decoded ahead of time, until they are played. */
  private decoded = new Map<Mood, Promise<AudioBuffer>>();
  private upNext: Required<UpNext> = { ready: [], later: [] };
  /** Counts `prepare` calls, so an older one stops when a newer one starts. */
  private preparing = 0;

  constructor() {
    sfx.onLevel = () => this.update();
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

  /** Get the tracks that may play after this one ready. Replaces the last call's list. */
  next({ ready, later = [] }: UpNext) {
    this.upNext = { ready: [...ready], later };
    // Decoded audio is big (10 to 20 MB a track), so only what may play next is kept.
    for (const mood of this.decoded.keys()) if (!ready.includes(mood)) this.decoded.delete(mood);
    void this.prepare();
  }

  /** One at a time, soonest first, so they don't slow each other down. Before the first tap nothing can be decoded yet, only downloaded. */
  private async prepare() {
    const turn = ++this.preparing;
    const { ready, later } = this.upNext;
    for (const mood of [...(this.want ? [this.want] : []), ...ready, ...later]) {
      if (turn !== this.preparing || sfx.level <= 0) return; // muted: nothing is downloaded
      const ctx = sfx.context;
      try {
        // Not decoded again when it is what plays now (`start` takes it off the list).
        await (ctx && mood !== this.want && this.upNext.ready.includes(mood) ? this.decode(ctx, mood) : this.file(mood));
      } catch { /* tried again when it is played */ }
    }
  }

  private file(mood: Mood) {
    let file = this.files.get(mood);
    if (!file) {
      file = this.download(mood);
      this.files.set(mood, file);
      file.catch(() => this.files.delete(mood));
    }
    return file;
  }

  private decode(ctx: AudioContext, mood: Mood) {
    let buf = this.decoded.get(mood);
    if (!buf) {
      // Decoding empties the buffer it is given, so it gets a copy.
      buf = this.file(mood).then((f) => ctx.decodeAudioData(f.slice(0)));
      this.decoded.set(mood, buf);
      const mine = buf;
      buf.catch(() => { if (this.decoded.get(mood) === mine) this.decoded.delete(mood); });
    }
    return buf;
  }

  private async download(mood: Mood) {
    // A stalled download gives up in the end, so the next visit can try again.
    const res = await fetch(new URL(`music/${TRACKS[mood].file}`, document.baseURI), { signal: AbortSignal.timeout?.(60_000) });
    if (!res.ok) throw new Error(String(res.status));
    return res.arrayBuffer();
  }

  private update() {
    const ctx = sfx.context;
    if (!ctx) return; // no tap yet: sfx calls onLevel when the audio context opens
    if (!this.bus) {
      this.bus = ctx.createGain();
      this.bus.gain.value = 0;
      // Past the effects' compressor, which would make the music pump with every hit.
      this.bus.connect(ctx.destination);
    }
    this.bus.gain.setTargetAtTime(sfx.level * GAIN, ctx.currentTime, 0.03);
    // Muted: stop altogether, so nothing is downloaded and the audio hardware can sleep.
    const target = sfx.level > 0 ? this.want : null;
    if (this.now && this.now.mood !== target) this.stop(ctx);
    if (target && !this.now) void this.start(ctx, target);
    void this.prepare(); // the sound came back on, or the first tap made decoding possible
  }

  private async start(ctx: AudioContext, mood: Mood) {
    if (this.loading === mood || this.done.has(mood)) return;
    this.loading = mood;
    let buf: AudioBuffer | null = null;
    try {
      const ahead = this.decode(ctx, mood);
      // Not kept once it plays: decoded audio is big.
      this.decoded.delete(mood);
      this.upNext.ready = this.upNext.ready.filter((m) => m !== mood);
      buf = await ahead;
    } catch { /* no music on this screen; the next visit tries again */ }
    if (this.loading === mood) this.loading = null;
    // The screen may have changed while it loaded.
    if (this.now || this.want !== mood || sfx.level <= 0) return;
    const { loop, intro = 0, once, fallback, fadeIn = FADE } = TRACKS[mood];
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
      src.loopStart = LEAD + intro;
      src.loopEnd = LEAD + intro + loop;
    }
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(1, ctx.currentTime + (once ? 0.02 : fadeIn));
    src.connect(gain).connect(this.bus!);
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
    this.position[p.mood] = loopPosition(TRACKS[p.mood], t - p.startedAt);
    p.gain.gain.cancelScheduledValues(t);
    p.gain.gain.setTargetAtTime(0, t, FADE / 4);
    p.src.stop(t + FADE * 1.5);
    sfx.keepAwake(false);
  }
}

export const music = new Music();

/** Start each scene's music when it opens. Call once the game has booted. */
export function installMusic(game: import('phaser').Game) {
  for (const scene of game.scene.scenes) {
    const mood = SCENE_MOOD[scene.scene.key];
    if (mood === undefined) continue;
    const next = SCENE_NEXT[scene.scene.key];
    const start = () => {
      music.play(typeof mood === 'function' ? mood() : mood);
      if (next) music.next(next());
    };
    scene.events.on('create', start);
    if (scene.scene.isActive()) start(); // the first scene is already up by the time the game is ready
  }
}
