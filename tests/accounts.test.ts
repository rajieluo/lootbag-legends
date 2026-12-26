import { afterEach, describe, expect, it, vi } from 'vitest';
import { ghostFromPastRun, handleOf, supabaseAccounts, usernameEmail, usernameProblem, lastLives } from '../src/game/accounts';
import { AnonAuth } from '../src/game/supabaseStore';
import { beatsProfile, challengeOpponent, newChallenge } from '../src/game/challenge';
import { fight, applyResult, newRun, saveRun, loadRun, loadChallengeRun } from '../src/game/run';
import { ghosts } from '../src/game/ghosts';
import type { GhostRun } from '../src/game/ghosts';
import type { PastRun } from '../src/game/runHistory';

const board = (bag = 'backpack') => ({ bags: [{ defId: bag, x: 0, y: 0, rot: 0 }], items: [] }) as any;
const ghostRun = (id: string, champ: string, rounds: number, finalWins: number): GhostRun => ({
  v: 1, runId: id, championId: champ, source: 'player', build: 'b', createdAt: 1, updatedAt: 1, done: true, finalWins,
  rounds: Object.fromEntries(Array.from({ length: rounds }, (_, i) => [String(i + 1), { round: i + 1, wins: 0, lives: 5, board: board(), won: true }])),
});

function memStorage() {
  const store: Record<string, string> = {};
  vi.stubGlobal('localStorage', { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; }, removeItem: (k: string) => { delete store[k]; } });
  return store;
}
afterEach(() => vi.unstubAllGlobals());

describe('usernames', () => {
  it('needs 3+ letters or numbers and maps case-insensitively to one placeholder email', () => {
    expect(usernameProblem('ab')).toBeTruthy();
    expect(usernameProblem('Roger')).toBeNull();
    expect(usernameEmail('Roger  P')).toBe(usernameEmail('roger p'));
    expect(usernameEmail('Roger')).toMatch(/^u[0-9a-f]+@/);
  });
});

describe('saving a past run as a ghost', () => {
  it('rebuilds every round with the record going into the fight', () => {
    const past: PastRun = {
      runId: 'r1', championId: 'brakka', wins: 1, lives: 4, endedAt: 5,
      history: [
        { round: 1, won: true, enemy: 'x', wins: 1, lives: 5, board: board() },
        { round: 2, won: false, enemy: 'y', wins: 1, lives: 4, board: board() },
        { round: 3, won: false, enemy: 'z' }, // old save without a board: left out
      ],
    };
    const g = ghostFromPastRun(past, 'u1', 'Roger')!;
    expect(Object.keys(g.rounds)).toEqual(['1', '2']);
    expect(g.rounds['1']).toMatchObject({ wins: 0, lives: 5, won: true });
    expect(g.rounds['2']).toMatchObject({ wins: 1, lives: 5, won: false });
    expect(g).toMatchObject({ done: true, finalWins: 1, ownerId: 'u1', playerName: 'Roger' });
    expect(lastLives(g)).toBe(4);
    expect(ghostFromPastRun({ ...past, history: [] })).toBeNull();
    // Daily runs (twist bonuses) never go on a profile.
    expect(ghostFromPastRun({ ...past, daily: '2026-12-13' }, 'u1')).toBeNull();
    // Nor fight in a challenge, even if one was saved somehow.
    const daily = { ...g, runId: 'd1', daily: { day: '2026-12-13', twist: 'rich' } } as GhostRun;
    expect(newChallenge('u1', 'Roger', [g, daily]).runs.map((r) => r.runId)).toEqual([g.runId]);
  });
});

describe('Beat my profile', () => {
  const runs = [ghostRun('a', 'brakka', 10, 10), ghostRun('b', 'lyra', 6, 3), ghostRun('c', 'wren', 3, 1)];
  const c = newChallenge('owner', 'Roger', runs);

  it('targets the average wins of the saved runs', () => {
    expect(c.target).toBe(4.7);
    expect(beatsProfile(c, 5)).toBe(true);
    expect(beatsProfile(c, 4)).toBe(false);
  });

  it('picks one of the runs that reached the round, never the same one twice in a row', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed < 60; seed++) {
      const o = challengeOpponent(c, seed, 2)!;
      seen.add(o.runId);
      expect(challengeOpponent(c, seed, 2, o.runId)!.runId).not.toBe(o.runId);
    }
    expect(seen).toEqual(new Set(['a', 'b', 'c']));
    // Round 7: only run a got that far, even if it was last round's opponent.
    for (let seed = 1; seed < 20; seed++) expect(challengeOpponent(c, seed, 7, 'a')!.runId).toBe('a');
  });

  it('falls back to the deepest run when every run ended earlier', () => {
    const short = newChallenge('o', 'R', [ghostRun('x', 'brakka', 4, 2), ghostRun('y', 'lyra', 2, 1)]);
    const o = challengeOpponent(short, 3, 9)!;
    expect(o.runId).toBe('x');
  });

  it('leaves out malformed uploads instead of crashing', () => {
    const good = ghostRun('good', 'brakka', 3, 2);
    const holes = { ...ghostRun('holes', 'lyra', 3, 99), rounds: { ...ghostRun('x', 'lyra', 1, 1).rounds, '2': null, '3': { round: 3, wins: 0, lives: 5, board: { bags: 'x' }, won: true }, nope: {} } };
    const bad = [null, 'x', {}, { runId: 'r', championId: 'brakka', finalWins: 0 }, { ...good, championId: 'toString' }, { ...good, rounds: { '1': null } }];
    const m = newChallenge('o', 'R', [...bad, holes, good] as any);
    expect(m.runs.map((r) => [r.runId, Object.keys(r.rounds)])).toEqual([['holes', ['1']], ['good', ['1', '2', '3']]]);
    expect(m.target).toBe(6); // wins past 10 count as 10
    for (let round = 1; round < 6; round++) expect(challengeOpponent(m, 1, round)).toBeTruthy();
    expect(newChallenge('o', 'R', bad as any).runs).toEqual([]);
    expect(newChallenge('o', 'R', null as any).target).toBe(0);
  });

  it('challenge runs fight the profile, stay out of the ghost pool and keep their own save slot', () => {
    memStorage();
    const normal = newRun(1, 'brakka');
    saveRun(normal);
    const run = newRun(2, 'lyra');
    run.challenge = c;
    const record = vi.spyOn(ghosts, 'record');
    const setup = fight(run);
    expect(setup.enemySource).toBe('ghost');
    expect(['a', 'b', 'c']).toContain(setup.ghost!.runId);
    expect(setup.enemyName).toBe('Roger');
    applyResult(run, setup);
    expect(record).not.toHaveBeenCalled();
    saveRun(run);
    expect(loadRun()!.seed).toBe(1);
    expect(loadChallengeRun()!.challenge!.ownerName).toBe('Roger');
    // Finishing the challenge clears only its slot.
    run.lives = 0;
    saveRun(run);
    expect(loadChallengeRun()).toBeNull();
    expect(loadRun()!.seed).toBe(1);
  });
});

describe('supabase accounts', () => {
  it('registers by claiming the name, then upgrading the same anonymous user with the email and password', async () => {
    memStorage();
    const calls: { url: string; init: any }[] = [];
    vi.stubGlobal('fetch', async (url: string, init: any = {}) => {
      calls.push({ url, init });
      if (url.includes('/auth/v1/signup') || url.includes('grant_type=refresh_token')) return new Response(JSON.stringify({ access_token: 'jwt', refresh_token: 'rt', expires_in: 3600, user: { id: 'u1' } }));
      if (url.includes('/rest/v1/profiles?select')) return new Response('[]');
      return new Response(null, { status: 204 });
    });
    const cfg = { url: 'https://x.supabase.co', key: 'pk' };
    const svc = supabaseAccounts(cfg, new AnonAuth(cfg));
    const p = await svc.register('Roger', 'secret1', 'roger@example.com');
    expect(p).toEqual({ id: 'u1', username: 'Roger' });
    const claim = calls.find((c) => c.url.endsWith('/rest/v1/profiles') && c.init.method === 'POST')!;
    expect(JSON.parse(claim.init.body)).toEqual({ id: 'u1', username: 'Roger' });
    const puts = calls.filter((c) => c.url.endsWith('/auth/v1/user'));
    expect(puts.map((c) => Object.keys(JSON.parse(c.init.body)))).toEqual([['email'], ['password']]);
    expect(JSON.parse(puts[0].init.body).email).toBe('roger@example.com');
  });

  it('requires an email, and gives the name back when the upgrade fails', async () => {
    memStorage();
    const calls: { url: string; init: any }[] = [];
    vi.stubGlobal('fetch', async (url: string, init: any = {}) => {
      calls.push({ url, init });
      if (url.includes('/auth/v1/signup')) return new Response(JSON.stringify({ access_token: 'jwt', refresh_token: 'rt', expires_in: 3600, user: { id: 'u2' } }));
      if (url.includes('/rest/v1/profiles?select')) return new Response('[]');
      if (url.endsWith('/auth/v1/user')) return new Response(JSON.stringify({ error_code: 'email_exists' }), { status: 422 });
      return new Response(null, { status: 204 });
    });
    const cfg = { url: 'https://x.supabase.co', key: 'pk' };
    const svc = supabaseAccounts(cfg, new AnonAuth(cfg));
    await expect(svc.register('Roger', 'secret1', '')).rejects.toThrow('Enter your email');
    await expect(svc.register('Roger', 'secret1', 'r@x.io')).rejects.toThrow('That email is already used by another account.');
    expect(calls.some((c) => c.init.method === 'DELETE' && c.url.includes('profiles?id=eq.u2'))).toBe(true);
  });
});

describe('changing the name', () => {
  const cfg = { url: 'https://x.supabase.co', key: 'pk' };
  const id = '11111111-1111-4111-8111-111111111111';
  /** A signed-in player called `name`; `patch` answers the rename. */
  function signedIn(name: string, patch: (body: any) => Response) {
    const store = memStorage();
    store['backpack-battler:supabase-session:v1'] = JSON.stringify({ access_token: 'jwt', refresh_token: 'rt', expires_at: Date.now() / 1000 + 3600, user_id: id });
    store['backpack-battler:account:v1'] = JSON.stringify({ id, username: name });
    store['backpack-battler:player-name'] = name;
    const calls: { url: string; init: any }[] = [];
    const server = { name, down: false };
    vi.stubGlobal('fetch', async (url: string, init: any = {}) => {
      calls.push({ url, init });
      if (server.down) throw new TypeError('offline');
      if (init.method === 'PATCH') return patch(JSON.parse(init.body));
      return new Response(JSON.stringify([{ id, username: server.name }]));
    });
    return { store, calls, server, svc: supabaseAccounts(cfg, new AnonAuth(cfg)) };
  }

  it('changes only the name, keeps the id, and uses the new name on this device', async () => {
    const { store, calls, svc } = signedIn('Roger', (b) => new Response(JSON.stringify([{ id, username: b.username }])));
    expect(await svc.rename('  New   Name! ')).toEqual({ id, username: 'New Name' });
    const patch = calls.find((c) => c.init.method === 'PATCH')!;
    expect(patch.url).toContain(`profiles?id=eq.${id}`);
    expect(JSON.parse(patch.init.body)).toEqual({ username: 'New Name' });
    expect(await svc.me()).toEqual({ id, username: 'New Name' });
    expect(store['backpack-battler:player-name']).toBe('New Name');
  });

  it('refuses taken (before 0007) and offensive names, and keeps the old one', async () => {
    const { store, calls, svc } = signedIn('Roger', () => new Response('duplicate key value violates unique constraint "profiles_username_key"', { status: 409 }));
    await expect(svc.rename('Taken')).rejects.toThrow('That name is taken.');
    await expect(svc.rename('ab')).rejects.toThrow('At least 3');
    await expect(svc.rename('sh1t lord')).rejects.toThrow('different name');
    expect(await svc.rename('Roger')).toEqual({ id, username: 'Roger' });
    expect(calls.filter((c) => c.init.method === 'PATCH')).toHaveLength(1);
    expect(await svc.me()).toEqual({ id, username: 'Roger' });
    expect(store['backpack-battler:player-name']).toBe('Roger');
  });

  it('says so when the database does not allow it yet (0007 not run)', async () => {
    const { svc } = signedIn('Roger', () => new Response('{"code":"42501"}', { status: 403 }));
    await expect(svc.rename('Other')).rejects.toThrow("can't be changed right now");
  });

  it('picks up a name changed on another device, and falls back to the known one offline', async () => {
    const { store, server, svc } = signedIn('Roger', () => new Response('[]'));
    server.down = true;
    expect(await svc.me()).toEqual({ id, username: 'Roger' });
    server.down = false;
    server.name = 'Phone Name';
    expect(await svc.me()).toEqual({ id, username: 'Phone Name' });
    expect(store['backpack-battler:player-name']).toBe('Phone Name');
  });
});

describe('players with the same name', () => {
  const cfg = { url: 'https://x.supabase.co', key: 'pk' };
  const me = '11111111-1111-4111-8111-111111111111';
  const people = [
    { id: me, username: 'Roger', tag: 1111 }, { id: 'a', username: 'roger', tag: 2222 },
    { id: 'b', username: 'Bob', tag: 3333 }, { id: 'c', username: 'Bob', tag: 4444 },
  ];
  function world() {
    const store = memStorage();
    store['backpack-battler:supabase-session:v1'] = JSON.stringify({ access_token: 'jwt', refresh_token: 'rt', expires_at: Date.now() / 1000 + 3600, user_id: me });
    const sent: string[] = [];
    vi.stubGlobal('fetch', async (raw: string, init: any = {}) => {
      const q = new URL(raw);
      if (init.method === 'POST') { sent.push(JSON.parse(init.body).to_id); return new Response(null, { status: 201 }); }
      if (q.pathname.endsWith('/saved_ghosts')) return new Response(JSON.stringify([{ id: 'g', owner_id: me, created_at: '2026-12-22', data: {} }]));
      const by = (k: string) => q.searchParams.get(k)?.replace(/^(eq|ilike)\./, '').toLowerCase();
      return new Response(JSON.stringify(people.filter((p) => (!by('id') || p.id === by('id')) && (!by('tag') || String(p.tag) === by('tag')) && (!by('username') || p.username.toLowerCase() === by('username')))));
    });
    return { sent, svc: supabaseAccounts(cfg, new AnonAuth(cfg)) };
  }

  it('finds a player by name when only one other has it, and by number otherwise', async () => {
    const { sent, svc } = world();
    expect(handleOf((await svc.me())!)).toBe('Roger#1111');
    expect(await svc.send('Roger')).toMatchObject({ id: 'a', tag: 2222 }); // not me
    await expect(svc.send('Bob')).rejects.toThrow('More than one player is called Bob');
    expect((await svc.send('bob#4444')).id).toBe('c');
    expect((await svc.send(' #3333 ')).id).toBe('b');
    expect(sent).toEqual(['a', 'c', 'b']);
  });

  it('never sends to the wrong player', async () => {
    const { sent, svc } = world();
    await expect(svc.send('Bob#2222')).rejects.toThrow('#2222 is called roger');
    await expect(svc.send('Bob#9999')).rejects.toThrow('No player has the number #9999');
    await expect(svc.send('Roger#1111')).rejects.toThrow("That's you!");
    await expect(svc.send('Nobody')).rejects.toThrow('No player called');
    expect(sent).toEqual([]);
  });
});

describe('password recovery', () => {
  const cfg = { url: 'https://x.supabase.co', key: 'pk' };
  it('signs up with a real email, and emails reset links back to the game', async () => {
    memStorage();
    vi.stubGlobal('location', { origin: 'https://game.example', pathname: '/lootbag-legends/', hash: '', search: '' });
    const calls: { url: string; init: any }[] = [];
    vi.stubGlobal('fetch', async (url: string, init: any = {}) => {
      calls.push({ url, init });
      if (url.includes('/auth/v1/signup') || url.includes('grant_type=refresh_token')) return new Response(JSON.stringify({ access_token: 'jwt', refresh_token: 'rt', expires_in: 3600, user: { id: 'u1' } }));
      if (url.includes('/rest/v1/profiles?select')) return new Response('[]');
      return new Response('{}', { status: 200 });
    });
    const svc = supabaseAccounts(cfg, new AnonAuth(cfg));
    await expect(svc.register('Roger', 'secret1', 'nope')).rejects.toThrow("doesn't look right");
    await svc.register('Roger', 'secret1', ' Roger@Example.com ');
    const emailPut = calls.find((c) => c.url.endsWith('/auth/v1/user') && JSON.parse(c.init.body).email)!;
    expect(JSON.parse(emailPut.init.body).email).toBe('roger@example.com');
    await svc.forgotPassword('roger@example.com');
    const rec = calls.find((c) => c.url.includes('/auth/v1/recover'))!;
    expect(rec.url).toContain(encodeURIComponent('https://game.example/lootbag-legends/'));
    expect(JSON.parse(rec.init.body)).toEqual({ email: 'roger@example.com' });
  });

  it('signs in with the recovery email, and switches to the account of a reset link only once the new password is saved', async () => {
    const store = memStorage();
    const calls: { url: string; init: any }[] = [];
    vi.stubGlobal('fetch', async (url: string, init: any = {}) => {
      calls.push({ url, init });
      if (url.includes('grant_type=password')) return new Response(JSON.stringify({ access_token: 'jwt2', refresh_token: 'rt', expires_in: 3600, user: { id: 'u9' } }));
      if (url.endsWith('/auth/v1/user') && !init.method) return new Response(JSON.stringify({ id: 'u7', email: 'a@b.co' }));
      if (url.includes('/rest/v1/profiles?select')) return new Response(JSON.stringify([{ id: url.includes('u9') ? 'u9' : 'u7', username: 'Roger' }]));
      return new Response('{}');
    });
    const svc = supabaseAccounts(cfg, new AnonAuth(cfg));
    expect(await svc.signIn('a@b.co', 'pw')).toEqual({ id: 'u9', username: 'Roger' });
    expect(JSON.parse(calls.find((c) => c.url.includes('grant_type=password'))!.init.body).email).toBe('a@b.co');
    const session = store['backpack-battler:supabase-session:v1'];
    const link = (await svc.openRecovery!('#access_token=tok&refresh_token=r2&expires_in=3600&type=recovery'))!;
    expect(link).toMatchObject({ email: 'a@b.co', replaces: true });
    // Opening it (someone else may have made it) or a refused password leaves this device's player alone.
    await expect(link.save('short')).rejects.toThrow('at least');
    expect(store['backpack-battler:supabase-session:v1']).toBe(session);
    expect((await svc.me())!.id).toBe('u9');
    await link.save('new password');
    const put = calls.find((c) => c.init.method === 'PUT')!;
    expect(put.init.headers.Authorization).toBe('Bearer tok');
    expect(JSON.parse(put.init.body)).toEqual({ password: 'new password' });
    expect(await svc.me()).toEqual({ id: 'u7', username: 'Roger' });
    expect(await svc.openRecovery!('#access_token=tok&type=signup')).toBeNull();
  });
});

describe('reset link hashes', () => {
  it('recognizes reset sessions and expired-link errors, nothing else', async () => {
    const { isAuthLinkHash } = await import('../src/game/accounts');
    expect(isAuthLinkHash('#access_token=a&type=recovery')).toBe(true);
    expect(isAuthLinkHash('#error=access_denied&error_code=otp_expired&error_description=x')).toBe(true);
    expect(isAuthLinkHash('#replay=abc')).toBe(false);
    expect(isAuthLinkHash('')).toBe(false);
  });
});
