import { describe, expect, it } from 'vitest';
import { LEAD, SCENE_MOOD, TRACKS, bagMood, positionAfter } from '../src/audio/music';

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

  it('a track plays its intro once, then stays in its loop', () => {
    expect([5, 19, 20, 49, 50, 80].map((s) => positionAfter({ intro: 20, loop: 30 }, s))).toEqual([5, 19, 20, 49, 20, 20]);
    expect(positionAfter({ loop: 30 }, 65)).toBe(5);
  });

  it('the bag screen changes tune after round 7', () => {
    expect([1, 7, 8, 20].map((r) => bagMood(r))).toEqual(['bagEarly', 'bagEarly', 'bagLate', 'bagLate']);
    expect(bagMood(undefined)).toBe('menu');
  });

  it('every scene has a mood, except the results screen, which picks its own', () => {
    const classes = /scene: \[([^\]]+)\]/.exec(sources['../src/main.ts'])![1].split(',').map((s) => s.trim());
    const keys = classes.map((c) => /super\('(\w+)'\)/.exec(sources[`../src/scenes/${c}.ts`])![1]);
    expect(keys.length).toBeGreaterThan(5);
    expect(keys.filter((k) => !(k in SCENE_MOOD))).toEqual(['end']);
  });
});
