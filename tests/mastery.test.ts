import { beforeEach, describe, expect, it } from 'vitest';
import { rememberRun, type PastRun } from '../src/game/runHistory';
import { ownFrame, portraitFrame, wearFrame, LEVEL_XP, MAX_LEVEL, XP_PER_STAR, champMastery, levelOf, loadMastery, payMasteryRewards, recordMasteryRun, rewardFor, runXp } from '../src/game/mastery';
import { COSMETICS, cosmeticById } from '../src/data/cosmetics';
import { MASTERY_FRAMES, masteryFramesOf } from '../src/data/masteryCosmetics';
import { CHAMPION_LIST } from '../src/data';
import { emptyCosmetics, equip, grantCosmetic, loadCosmetics, mergeCosmetics, stardust } from '../src/game/cosmetics';

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

let n = 0;
const run = (championId: string, wins: number, lives = wins >= 10 ? 3 : 0): PastRun =>
  ({ runId: `m${n++}`, championId, wins, lives, endedAt: n, history: [] });

describe('champion mastery', () => {
  beforeEach(() => store.clear());

  it('pays 20 per win, 5 per loss and 100 for a 10-win run', () => {
    expect(runXp({ wins: 5, lives: 0 })).toBe(125);
    expect(runXp({ wins: 10, lives: 3 })).toBe(200 + 10 + 100); // 5 lives, 2 lost
  });

  it('levels 1-10 then stars', () => {
    expect(levelOf(0)).toMatchObject({ level: 1, into: 0, span: 150 });
    expect(levelOf(150)).toMatchObject({ level: 2, into: 0, span: 200 });
    expect(LEVEL_XP[MAX_LEVEL]).toBe(3150);
    expect(levelOf(3149).level).toBe(9);
    expect(levelOf(3150 + XP_PER_STAR * 2 + 7)).toMatchObject({ level: 10, stars: 2, into: 7, span: XP_PER_STAR });
  });

  it('counts each run once, per champion', () => {
    const r = run('lyra', 5);
    const g = recordMasteryRun(r)!;
    expect(g.xp).toBe(125);
    expect(recordMasteryRun(r)).toBeNull();
    expect(champMastery(loadMastery(), 'lyra').total).toBe(125);
    expect(champMastery(loadMastery(), 'kesh').total).toBe(0);
  });

  it('seeds XP from lifetime stats on first use, without counting the next run twice', () => {
    rememberRun(run('brakka', 10, 2)); // stats only, mastery not loaded yet
    rememberRun(run('brakka', 4));
    const next = run('brakka', 6);
    const g = recordMasteryRun(next)!;
    expect(g.before.total).toBe(315 + 105);
    rememberRun(next);
    expect(champMastery(loadMastery(), 'brakka').total).toBe(315 + 105 + 145);
  });

  it('pays Stardust once per level, and marks a new frame as new', () => {
    for (let i = 0; i < 9; i++) recordMasteryRun(run('wren', 5)); // 1125 XP: level 5
    expect(champMastery(loadMastery(), 'wren').level).toBe(5);
    const paid = payMasteryRewards();
    expect(paid).toBe(5 * (2 + 3 + 4 + 5));
    expect(loadCosmetics().unseen).toEqual(['mastery_bronze_wren']);
    expect(mergeCosmetics(loadCosmetics(), emptyCosmetics()).unseen).toEqual(['mastery_bronze_wren']); // account sync keeps the dot
    expect(payMasteryRewards()).toBe(0);
    expect(loadCosmetics().unseen).toHaveLength(1);
    expect(stardust()).toBe(paid);
  });

  it('gives every champion its own three frames, never sold and not in the shop list', () => {
    for (const ch of CHAMPION_LIST) {
      expect(masteryFramesOf(ch.id).map((f) => f.level)).toEqual([3, 7, 10]);
      for (const f of masteryFramesOf(ch.id)) expect(rewardFor(ch.id, f.level).frame).toBe(f);
    }
    for (const f of MASTERY_FRAMES) {
      expect(cosmeticById(f.id)).toBe(f);
      expect(f.price).toBeUndefined();
      expect(COSMETICS).not.toContain(f);
    }
    // Every champion's frames look different.
    expect(new Set(MASTERY_FRAMES.filter((f) => f.tier === 'gold').map((f) => `${f.emblem}${f.color}`)).size).toBe(CHAMPION_LIST.length);
  });

  const level = (id: string, runs: number) => { for (let i = 0; i < runs; i++) recordMasteryRun(run(id, 5)); };
  const frame = (id: string) => portraitFrame(id)?.id;

  it('a champion wears the best frame it has earned, and only its own', () => {
    level('wren', 9); // level 5
    level('kesh', 26); // level 10
    expect(frame('wren')).toBe('mastery_bronze_wren');
    expect(frame('kesh')).toBe('mastery_gold_kesh');
    expect(frame('lyra')).toBeUndefined();
    expect(wearFrame('lyra', cosmeticById('mastery_gold_kesh')!)).toBe(false);
    expect(wearFrame('wren', cosmeticById('mastery_gold_wren')!)).toBe(false); // not earned yet
  });

  it('a frame picked for a champion beats the shop frame the others wear', () => {
    level('kesh', 26);
    level('wren', 9);
    grantCosmetic('frame_gilded');
    equip('frame_gilded');
    expect(frame('kesh')).toBe('frame_gilded');
    expect(wearFrame('kesh', cosmeticById('mastery_silver_kesh')!)).toBe(true);
    expect([frame('kesh'), frame('wren'), frame('lyra')]).toEqual(['mastery_silver_kesh', 'frame_gilded', 'frame_gilded']);
    expect(ownFrame('wren')?.id).toBe('mastery_bronze_wren');
    // Off this champion only.
    wearFrame('kesh', null);
    expect([frame('kesh'), frame('wren')]).toEqual([undefined, 'frame_gilded']);
    // A shop frame goes back on this champion too, and comes off everywhere.
    wearFrame('kesh', cosmeticById('frame_gilded')!);
    expect(frame('kesh')).toBe('frame_gilded');
    wearFrame('kesh', null);
    expect([frame('kesh'), frame('wren'), frame('lyra')]).toEqual([undefined, 'mastery_bronze_wren', undefined]);
  });

  it('an old shared mastery frame gives way to the champion\'s own', () => {
    level('kesh', 26);
    store.set('backpack-battler:cosmetics:v1', JSON.stringify({ ...emptyCosmetics(), owned: ['mastery_frame_gold'], equipped: { frame: 'mastery_frame_gold' } }));
    expect([frame('kesh'), frame('lyra')]).toEqual(['mastery_gold_kesh', undefined]);
  });
});
