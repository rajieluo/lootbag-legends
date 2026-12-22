import { describe, expect, it } from 'vitest';
import { LEAD, SCENE_MOOD, TRACKS, bagMood, fatigueMood, fightMood } from '../src/audio/music';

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
    expect(seconds(b)).toBeGreaterThanOrEqual(t.once ? t.loop - 0.05 : LEAD + t.loop + 0.2);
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
