import { afterEach, describe, expect, it, vi } from 'vitest';
import { sfx } from '../src/audio/sfx';
import { LEAD, SCENE_MOOD, TRACKS, bagMood, fatigueMood, fightMood, loopPosition, music, nextFromBag, nextFromResult } from '../src/audio/music';

const files = import.meta.glob('../public/music/*.m4a', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>;
const sources = import.meta.glob(['../src/main.ts', '../src/scenes/*.ts'], { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;

const bytes = (uri: string) => Uint8Array.from(atob(uri.slice(uri.indexOf(',') + 1)), (c) => c.charCodeAt(0));

/** Duration from the MP4 movie header (mvhd, version 0). */
function seconds(b: Uint8Array) {
  const v = new DataView(b.buffer);
  for (let i = 0; i < b.length - 24; i++) {
    if (v.getUint32(i) === 0x6d766864) return v.getUint32(i + 20) / v.getUint32(i + 16);
  }
  return 0;
}

describe('music', () => {
  it.each(Object.entries(TRACKS))('%s: the file is there, small, and long enough for its loop', (_mood, t) => {
    const uri = files[`../public/music/${t.file}`];
    expect(uri).toMatch(/^data:/);
    const b = bytes(uri);
    expect(b.length).toBeLessThan(1_000_000);
    expect(seconds(b)).toBeGreaterThanOrEqual(t.once ? t.loop - 0.05 : LEAD + (t.intro ?? 0) + t.loop + 0.2);
  });

  it('a track with an intro plays it once, then goes round its loop', () => {
    const at = (t: number) => loopPosition({ file: '', loop: 48, intro: 7.2 }, t);
    expect(at(3)).toBe(3);
    expect(at(50)).toBe(50); // the opening bars again, at the loop's end
    expect(at(55.2)).toBeCloseTo(7.2);
    expect(at(55.2 + 48 + 1)).toBeCloseTo(8.2);
    expect(loopPosition({ file: '', loop: 30 }, 65)).toBe(5);
  });

  it('the bag screen changes tune after round 7', () => {
    expect([1, 7, 8, 20].map((r) => bagMood(r))).toEqual(['bagEarly', 'bagEarly', 'bagLate', 'bagLate']);
    expect(bagMood(undefined)).toBe('menu');
  });

  it('the fight song goes by round, and the fatigue songs take turns', () => {
    expect([0, 1, 5, 6, 10, 11, 20].map(fightMood)).toEqual(['fight1', 'fight1', 'fight1', 'fight2', 'fight2', 'fight3', 'fight3']);
    expect([0, 1, 2, 3].map(fatigueMood)).toEqual(['fatigue1', 'fatigue1', 'fatigue2', 'fatigue1']);
  });

  it('every scene has a mood, except fights and the results screen, which pick their own', () => {
    const classes = /scene: \[([^\]]+)\]/.exec(sources['../src/main.ts'])![1].split(',').map((s) => s.trim());
    const keys = classes.map((c) => /super\('(\w+)'\)/.exec(sources[`../src/scenes/${c}.ts`])![1]);
    expect(keys.length).toBeGreaterThan(5);
    expect(keys.filter((k) => !(k in SCENE_MOOD))).toEqual(['battle', 'end']);
  });
});

describe('getting the next screen\'s music ready', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('knows what comes after each screen', () => {
    expect(nextFromBag(6).ready).toEqual(['fight2']);
    expect(nextFromResult({ wins: 3, lives: 2, round: 7 })).toBe('bagEarly');
    expect(nextFromResult({ wins: 3, lives: 2, round: 8 })).toBe('bagLate');
    expect(nextFromResult({ wins: 10, lives: 2, round: 12 })).toBe('victory');
    expect(nextFromResult({ wins: 3, lives: 0, round: 8 })).toBe('lost');
  });

  it('downloads each file once, decodes only what plays next, and plays it without loading again', async () => {
    const settle = () => new Promise((r) => setTimeout(r, 0));
    const fetched: string[] = [];
    vi.stubGlobal('document', { baseURI: 'http://x/' });
    vi.stubGlobal('fetch', async (url: URL) => { fetched.push(url.pathname.replace('/music/', '')); return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) }; });
    const param = () => ({ value: 0, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} });
    const node = () => ({ gain: param(), connect: (n: unknown) => n, start: vi.fn(), stop() {} });
    const sources: ReturnType<typeof node>[] = [];
    const ctx = {
      currentTime: 0, destination: {}, createGain: node,
      createBufferSource: () => { const n = node(); sources.push(n); return n; },
      decodeAudioData: vi.fn(async () => ({})),
    };
    let open = false; // no tap yet
    vi.spyOn(sfx, 'context', 'get').mockImplementation(() => (open ? ctx as unknown as AudioContext : null));
    vi.spyOn(sfx, 'keepAwake').mockImplementation(() => {});

    music.play('menu');
    music.next({ ready: ['bagEarly'], later: ['fight1'] });
    await settle();
    expect(fetched).toEqual(['menu.m4a', 'bag-early.m4a', 'fight-1.m4a']);
    expect(ctx.decodeAudioData).not.toHaveBeenCalled();

    open = true;
    sfx.onLevel!();
    await settle();
    expect(sources).toHaveLength(1);
    expect(ctx.decodeAudioData).toHaveBeenCalledTimes(2); // the menu's and the bag screen's

    music.play('bagEarly');
    music.next({ ready: ['fight1'] });
    await settle();
    expect(sources).toHaveLength(2);
    expect(ctx.decodeAudioData).toHaveBeenCalledTimes(3); // only the fight's is new
    expect(fetched).toHaveLength(3);
    music.play(null);
  });
});
