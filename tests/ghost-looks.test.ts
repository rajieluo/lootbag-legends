import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COSMETICS } from '../src/data/cosmetics';
import { gearOf } from '../src/data/gear';
import { masteryFramesOf } from '../src/data/masteryCosmetics';
import { updateCosmetics } from '../src/game/cosmetics';
import { looksFrom, myLooks, myWorn, publishLooks } from '../src/game/ghostLooks';
import { GAME_BUILD, GhostPool, ghosts, memoryBackend, type GhostRun } from '../src/game/ghosts';
import { fight, newRun, opponentPool } from '../src/game/run';
import { fetchLooks } from '../src/game/supabaseStore';

let store = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k),
});
beforeEach(() => { store = new Map(); });

const skin = gearOf('brakka').find((g) => g.type === 'skin')!;
const hat = gearOf('brakka').find((g) => g.type === 'head')!;
const frame = COSMETICS.find((c) => c.type === 'frame')!, trail = COSMETICS.find((c) => c.type === 'trail')!, floor = COSMETICS.find((c) => c.type === 'floor')!;
const U1 = '11111111-1111-4111-8111-111111111111';

describe('what a player wears, as others see it', () => {
  it('shows others the same looks the owner sees', () => {
    updateCosmetics((w) => {
      w.owned.push(skin.id, frame.id, trail.id, floor.id);
      w.equipped = { [`skin:brakka`]: skin.id, frame: frame.id, trail: trail.id, floor: floor.id, 'frame:lyra': 'none' };
    });
    const worn = JSON.parse(JSON.stringify(myWorn()));
    expect(worn).toEqual({ trail: trail.id, frame: frame.id, 'skin:brakka': skin.id, 'frame:lyra': 'none' });
    for (const id of ['brakka', 'lyra', 'pebble']) expect(looksFrom(worn, id)).toEqual(myLooks(id));
    expect(looksFrom(worn, 'brakka').gear).toEqual([skin]);
    expect(looksFrom(worn, 'lyra').frame).toBeUndefined();
  });

  it('leaves out what is equipped but not owned', () => {
    updateCosmetics((w) => { w.equipped = { 'skin:brakka': skin.id, trail: trail.id }; });
    expect(myWorn()).toEqual({});
  });

  it('ignores ids that do not exist or do not fit', () => {
    const mastery = masteryFramesOf('brakka')[0];
    expect(looksFrom({ 'skin:brakka': hat.id, 'head:brakka': 'nope', frame: trail.id, trail: frame.id }, 'brakka')).toEqual({ gear: [], frame: undefined, trail: undefined });
    expect(looksFrom({ 'frame:brakka': mastery.id }, 'brakka').frame).toBe(mastery);
    expect(looksFrom({ 'frame:lyra': mastery.id, frame: mastery.id }, 'lyra').frame).toBeUndefined();
    expect(looksFrom({ trail: 5, 'skin:brakka': {} } as never, 'brakka').gear).toEqual([]);
    expect(looksFrom(undefined, 'brakka')).toEqual({ gear: [] });
  });
});

describe('ghost fights', () => {
  const board = newRun(1, 'brakka').board;
  const old = (n: number): GhostRun => ({
    v: 1, runId: `g${n}`, championId: 'brakka', ownerId: U1, source: 'player', build: GAME_BUILD, createdAt: 1, updatedAt: 1,
    rounds: { '1': { round: 1, wins: 0, lives: 5, board, won: true } },
  });

  it('asks what the pool owners wear now, and the fight knows whose ghost it is', async () => {
    const looks = vi.fn(async () => ({ [U1]: { 'skin:brakka': skin.id } }));
    await ghosts.use({ ...memoryBackend(), looks });
    ghosts.add(...Array.from({ length: 6 }, (_, i) => old(i)));
    const run = newRun(7, 'lyra');
    opponentPool(run);
    opponentPool(run);
    expect(looks).toHaveBeenCalledTimes(1); // the shop redraws a lot: once per round
    expect(looks).toHaveBeenCalledWith([U1]);
    await Promise.resolve();
    const setup = fight(run);
    expect(setup.ghost?.ownerId).toBe(U1);
    expect(looksFrom(ghosts.wornBy(setup.ghost!.ownerId), 'brakka').gear).toEqual([skin]);
  });

  it('keeps the last known looks when asking fails', async () => {
    const pool = new GhostPool();
    let up = true;
    await pool.use({ ...memoryBackend(), looks: async () => { if (!up) throw new Error('offline'); return { [U1]: { trail: trail.id } }; } });
    await pool.refreshLooks([U1, null, undefined]);
    up = false;
    await pool.refreshLooks([U1]);
    expect(pool.wornBy(U1)).toEqual({ trail: trail.id });
    expect(pool.wornBy(null)).toBeUndefined();
  });
});

describe('player_looks in Supabase', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('reads rows by owner id with the public key', async () => {
    const f = vi.fn(async () => new Response(JSON.stringify([{ owner_id: U1, worn: { trail: 't' } }])));
    expect(await fetchLooks({ url: 'https://x.supabase.co', key: 'pk' }, [U1, U1, 'not-an-id'], f as never)).toEqual({ [U1]: { trail: 't' } });
    expect((f.mock.calls as unknown as string[][])[0][0]).toBe(`https://x.supabase.co/rest/v1/player_looks?select=owner_id,worn&owner_id=in.(${U1})`);
  });

  it('publishes a change once, for guests too, and tries again after a failure', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://looks.supabase.co');
    vi.stubEnv('VITE_SUPABASE_KEY', 'pk');
    const posts: { owner_id: string; worn: object }[] = [];
    let status = 404; // before the SQL is run
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      if (url.includes('/auth/v1/signup')) return new Response(JSON.stringify({ access_token: 'jwt', refresh_token: 'rt', expires_in: 3600, user: { id: U1 } }));
      if (status < 300) posts.push(JSON.parse(init.body as string));
      return new Response(null, { status });
    });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await publishLooks(null); // a guest wearing nothing
    expect(warn).not.toHaveBeenCalled();
    updateCosmetics((w) => { w.owned.push(trail.id); w.equipped.trail = trail.id; });
    await publishLooks(null);
    expect(warn).toHaveBeenCalledTimes(1);
    status = 201;
    await publishLooks(null);
    await publishLooks(null);
    expect(posts).toEqual([{ owner_id: U1, worn: { trail: trail.id } }]);
    updateCosmetics((w) => { delete w.equipped.trail; });
    await publishLooks(null);
    expect(posts[1]).toEqual({ owner_id: U1, worn: {} });
    await publishLooks('someone-else'); // the session moved on to another account
    expect(posts).toHaveLength(2);
    warn.mockRestore();
  });
});
