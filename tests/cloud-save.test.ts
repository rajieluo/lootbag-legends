import { beforeEach, describe, expect, it } from 'vitest';
import type { PastRun } from '../src/game/runHistory';
import { COSMETICS } from '../src/data/cosmetics';
import { addStardust, buy, equipped, loadCosmetics, owns, payRun, stardust } from '../src/game/cosmetics';
import { champMastery, loadMastery, recordMasteryRun } from '../src/game/mastery';
import { SEASONS } from '../src/data/seasons';
import { claimSeason, seasonFinished, seasonView, setSeasonClock, takeSeasonEnded } from '../src/game/seasonPass';
import { setCloudBackendForTests, syncNow, type CloudBackend, type CloudDoc } from '../src/game/cloudSave';

// Each "device" is its own localStorage.
const devices: Record<string, Map<string, string>> = {};
let cur = new Map<string, string>();
const on = (name: string) => { cur = devices[name] ??= new Map(); };
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => cur.get(k) ?? null,
  setItem: (k: string, v: string) => void cur.set(k, v),
  removeItem: (k: string) => void cur.delete(k),
};

// The account server: one save per account, and who is signed in on each device.
const cloud = new Map<string, CloudDoc>();
const signedIn: Record<string, string | null> = {};
let saves = 0;
const backend = (): CloudBackend => {
  const device = Object.keys(devices).find((d) => devices[d] === cur)!;
  return {
    account: async () => signedIn[device] ?? null,
    load: async (a) => (cloud.has(a) ? JSON.parse(JSON.stringify(cloud.get(a))) : null),
    save: async (a, doc) => { saves++; cloud.set(a, JSON.parse(JSON.stringify(doc))); },
  };
};
const sync = async (device: string) => { on(device); setCloudBackendForTests(backend()); return syncNow(); };

let n = 0;
const run = (championId: string, wins: number): PastRun => ({ runId: `c${n++}`, championId, wins, lives: 0, endedAt: n, history: [] });
const cheapest = COSMETICS.filter((c) => c.price !== undefined).sort((a, b) => a.price! - b.price!)[0];

describe('account sync (Stardust, cosmetics, mastery)', () => {
  beforeEach(() => {
    for (const k of Object.keys(devices)) delete devices[k];
    for (const k of Object.keys(signedIn)) delete signedIn[k];
    cloud.clear();
    saves = 0;
  });

  it('does nothing for a player without an account', async () => {
    on('A');
    addStardust(40, 'test', 'x');
    expect(await sync('A')).toBe('signed-out');
    expect(cloud.size).toBe(0);
  });

  it('carries Stardust, cosmetics and mastery to a new device', async () => {
    on('A');
    signedIn.A = 'roger';
    payRun('r1', 10); // 55
    addStardust(cheapest.price!, 'test', 'gift');
    expect(buy(cheapest.id)).toBe('ok');
    recordMasteryRun(run('brakka', 5));
    expect(await sync('A')).toBe('synced');

    on('B');
    signedIn.B = 'roger';
    expect(await sync('B')).toBe('synced');
    expect(stardust()).toBe(55);
    expect(owns(cheapest.id)).toBe(true);
    expect(equipped(cheapest.type)?.id).toBe(cheapest.id);
    expect(champMastery(loadMastery(), 'brakka').total).toBe(125);
  });

  it('adds up progress made on two devices without counting anything twice', async () => {
    signedIn.A = signedIn.B = 'roger';
    on('A'); payRun('a1', 5); recordMasteryRun(run('lyra', 4)); await sync('A'); // 20 Stardust, 105 XP
    on('B'); payRun('b1', 0); recordMasteryRun(run('lyra', 2)); await sync('B'); // +5 Stardust, +65 XP = level 2 (+10)
    await sync('A');
    await sync('A');
    await sync('B');
    for (const d of ['A', 'B']) {
      on(d);
      expect(loadCosmetics().earned).toBe(20 + 5 + 10);
      expect(champMastery(loadMastery(), 'lyra').total).toBe(4 * 20 + 5 * 5 + 2 * 20 + 5 * 5);
    }
    // A keyed grant paid on both devices still counts once once they sync.
    on('A'); addStardust(30, 'daily', 'daily:2026-12-13');
    await sync('A');
    on('B'); expect(addStardust(30, 'daily', 'daily:2026-12-13')).toBe(35 + 30);
  });

  it('pays mastery rewards here once XP from another device reaches a level, but never twice', async () => {
    signedIn.A = signedIn.B = 'roger';
    on('A'); for (let i = 0; i < 3; i++) recordMasteryRun(run('wren', 10)); // 930 XP
    await sync('A');
    on('B'); await sync('B');
    const level = champMastery(loadMastery(), 'wren').level;
    expect(level).toBeGreaterThan(3);
    const b = stardust();
    expect(b).toBeGreaterThan(0);
    await sync('B'); await sync('A'); await sync('B');
    expect(stardust()).toBe(b);
  });

  it("merges an anonymous device's progress into the account the first time it signs in", async () => {
    on('A'); signedIn.A = 'roger'; payRun('a1', 10); await sync('A'); // 55
    on('B'); payRun('b1', 5); // 20, before signing in
    signedIn.B = 'roger';
    await sync('B');
    expect(stardust()).toBe(75);
  });

  it("never mixes two accounts: signing in to another account shows that account's progress", async () => {
    on('A'); signedIn.A = 'roger'; payRun('a1', 10); await sync('A'); // roger 55
    signedIn.A = 'sam';
    await sync('A');
    expect(stardust()).toBe(0); // sam has nothing yet
    payRun('a2', 0); await sync('A'); // sam 5
    signedIn.A = 'roger';
    await sync('A');
    expect(stardust()).toBe(55);
    expect(cloud.get('roger')!.cosmetics.earned).toBe(55);
    expect(cloud.get('sam')!.cosmetics.earned).toBe(5);
  });

  it('keeps play while signed out for when the same account signs in again', async () => {
    on('A'); signedIn.A = 'roger'; payRun('a1', 10); await sync('A');
    signedIn.A = null;
    payRun('a2', 5);
    expect(await sync('A')).toBe('signed-out');
    expect(stardust()).toBe(75);
    signedIn.A = 'roger';
    await sync('A');
    expect(cloud.get('roger')!.cosmetics.stardust).toBe(75);
  });

  it('skips the upload when nothing changed', async () => {
    on('A'); signedIn.A = 'roger'; payRun('a1', 3); await sync('A');
    const before = saves;
    await sync('A');
    expect(saves).toBe(before);
  });

  it('turns an old single-device wallet into per-device counts', () => {
    on('A');
    cur.set('backpack-battler:cosmetics:v1', JSON.stringify({ version: 1, stardust: 30, earned: 100, owned: [], equipped: {}, keys: [], unseen: [] }));
    const s = loadCosmetics();
    expect(s.stardust).toBe(30);
    expect(s.earned).toBe(100);
    expect(Object.values(s.spentBy)).toEqual([70]);
  });
});

describe('account sync (season pass)', () => {
  const S1 = SEASONS[0];
  const srun = (id: string, wins: number, championId = 'brakka') => ({ runId: id, championId, wins });
  beforeEach(() => {
    for (const k of Object.keys(devices)) delete devices[k];
    for (const k of Object.keys(signedIn)) delete signedIn[k];
    cloud.clear();
    setSeasonClock(S1.starts + 3600);
  });

  it('carries points, missions and claimed tiers to a new device', async () => {
    signedIn.A = signedIn.B = 'roger';
    on('A');
    for (let i = 0; i < 6; i++) seasonFinished(srun(`a${i}`, 10));
    const a = seasonView();
    expect(a.tier).toBeGreaterThan(0);
    expect(claimSeason()).not.toBe('nothing');
    const dust = stardust();
    await sync('A');

    await sync('B');
    const b = seasonView();
    expect(b.pts).toBe(a.pts);
    expect(b.missions).toEqual(seasonView().missions);
    expect(b.free).toEqual(seasonView().free);
    expect(b.waiting).toBe(0);
    expect(stardust()).toBe(dust);
    expect(claimSeason()).toBe('nothing');
  });

  it('adds up play on two devices, counts a mission done on both once, and pays a tier once', async () => {
    signedIn.A = signedIn.B = 'roger';
    await sync('A');
    await sync('B');
    const mission = S1.missions.find((m) => m.week === 1 && m.kind === 'runs')!;
    for (const d of ['A', 'B']) {
      on(d);
      for (let i = 0; i < mission.goal; i++) seasonFinished(srun(`${d}${i}`, 4));
    }
    on('A');
    const one = seasonView().pts;
    const missions = seasonView().missions.filter((m) => m.done).reduce((n, m) => n + m.pts, 0);
    expect(missions).toBeGreaterThan(0);
    await sync('A');
    await sync('B');
    await sync('A');
    // Both devices' play points, the mission's points once.
    expect(seasonView().pts).toBe(2 * one - missions);
    on('B');
    expect(seasonView().pts).toBe(2 * one - missions);

    const before = stardust();
    expect(claimSeason()).not.toBe('nothing');
    const paid = stardust() - before;
    await sync('B');
    await sync('A');
    expect(seasonView().waiting).toBe(0);
    expect(claimSeason()).toBe('nothing');
    expect(stardust()).toBe(before + paid);
  });

  it('does not count the same run twice after a sync', async () => {
    signedIn.A = signedIn.B = 'roger';
    on('A');
    seasonFinished(srun('same', 3));
    const pts = seasonView().pts;
    await sync('A');
    await sync('B');
    expect(seasonFinished(srun('same', 3))).toBeNull();
    expect(seasonView().pts).toBe(pts);
  });

  it("shows another account's pass, not this device's", async () => {
    on('A');
    signedIn.A = 'roger';
    seasonFinished(srun('r1', 10));
    await sync('A');
    signedIn.A = 'ann';
    await sync('A');
    expect(seasonView().pts).toBe(0);
    signedIn.A = 'roger';
    await sync('A');
    expect(seasonView().pts).toBeGreaterThan(0);
  });

  it('a season closed out on one device stays closed on the other', async () => {
    signedIn.A = signedIn.B = 'roger';
    on('A');
    seasonFinished(srun('r1', 10));
    await sync('A');
    await sync('B');
    setSeasonClock(S1.ends + 10);
    on('A');
    expect(takeSeasonEnded()?.n).toBe(S1.n);
    const dust = stardust();
    await sync('A');
    await sync('B'); // B still held the open season
    takeSeasonEnded();
    await sync('B');
    await sync('A');
    expect(takeSeasonEnded()).toBeNull();
    expect(stardust()).toBe(dust);
  });

  it('reads an account save from before the pass', async () => {
    signedIn.A = 'roger';
    on('A');
    seasonFinished(srun('r1', 2));
    const pts = seasonView().pts;
    await sync('A');
    delete cloud.get('roger')!.season;
    await sync('A');
    expect(seasonView().pts).toBe(pts);
    expect(cloud.get('roger')!.season?.season?.pts).toBe(pts);
  });
});
