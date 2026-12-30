import { beforeEach, describe, expect, it, vi } from 'vitest';
import { COSMETICS, runStardust } from '../src/data/cosmetics';
import { GEAR } from '../src/data/gear';
import { BAGS } from '../src/data/lootbags';
import { masteryFramesOf } from '../src/data/masteryCosmetics';
import { SEASONS } from '../src/data/seasons';
import { addStardust, emptyCosmetics, equipped, loadCosmetics, owns, payRun, stardust, storeCosmetics } from '../src/game/cosmetics';
import { setCloudBackendForTests, syncNow, type CloudBackend, type CloudDoc } from '../src/game/cloudSave';
import { dailyFor, dayKey } from '../src/game/daily';
import { dailyStardust } from '../src/game/dailyStore';
import { loadMastery, payMasteryRewards, recordMasteryRun, runXp } from '../src/game/mastery';
import { newRun, type RunState } from '../src/game/run';
import type { PastRun } from '../src/game/runHistory';
import { seasonFinished, seasonFought, seasonView, setPremiumForTest, setSeasonClock } from '../src/game/seasonPass';
import { WalletUnavailable, buyItem, claimPass, needsSignIn, openLootbag, runCounts, sendGhostClaim, sendRun, setWalletBackendForTests, takeTicket, walletTied, type WalletBackend } from '../src/game/serverWallet';
import type { Action, Reply, RunProof, ServerDoc } from '../src/game/walletActions';
import * as engine from '../src/server/engine';
import { newTicket } from '../src/server/tickets';
import { handle } from '../src/server/walletFunction';
import { MAX_CHALLENGES_A_DAY, MAX_RUNS_A_DAY, applyActions, emptyDoc } from '../src/server/walletRules';
import { autoplay } from './helpers/autoplay';
import { fakeSupabase } from './helpers/fakeSupabase';

// Each "device" is its own localStorage.
const devices: Record<string, Map<string, string>> = {};
let cur = new Map<string, string>();
const on = (name: string) => { cur = devices[name] ??= new Map(); };
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => cur.get(k) ?? null,
  setItem: (k: string, v: string) => void cur.set(k, v),
  removeItem: (k: string) => void cur.delete(k),
};

const ROGER = '11111111-1111-4111-8111-111111111111', BOB = '22222222-2222-4222-8222-222222222222';
const GUEST = '33333333-3333-4333-8333-333333333333', GUEST2 = '44444444-4444-4444-8444-444444444444';
const env = { url: 'https://db.test', secret: 'sb_secret_x' };
const engines = { newest: 'dev', get: (id: string) => (id === 'dev' ? engine : undefined) };
let sb = fakeSupabase(env.url, env.secret);
/** Who is playing on each device, and the server's clock (ahead of the device's, so runs take time). */
const player: Record<string, string> = {};
let deployed = true, online = true, dice = 0, clock = 0;
const saves = new Map<string, CloudDoc>();
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

const post = (actions: unknown, who: string | null) => new Request('https://fn.test/wallet', {
  method: 'POST', headers: { Authorization: `Bearer ${who}`, apikey: 'public' }, body: JSON.stringify({ actions }),
});
const ask = (actions: unknown, who: string | null) => handle(post(actions, who), env, { engines, fetch: sb.fetch, dice: () => dice, now: () => Date.now() + clock });
const askOk = async (actions: unknown, who: string) => { const r = await ask(actions, who); expect(r.status).toBe(200); return (await r.json()) as Reply; };

function use(device: string) {
  on(device);
  const account = async () => (sb.db.profiles.has(player[device]) ? player[device] : null);
  const cloud: CloudBackend = {
    account,
    load: async (a) => (saves.has(a) ? clone(saves.get(a)!) : null),
    save: async (a, doc) => void saves.set(a, clone(doc)),
  };
  const wallet: WalletBackend = {
    account,
    player: async () => ({ id: player[device], guest: !(await account()) }),
    call: async (actions: Action[]) => {
      if (!online) throw new Error('offline');
      if (!deployed) throw new WalletUnavailable();
      const res = await ask(actions, player[device]);
      if (!res.ok) throw new Error(`${res.status}`);
      return res.json();
    },
  };
  setCloudBackendForTests(cloud);
  setWalletBackendForTests(wallet);
}
const sync = async (device: string) => { use(device); return syncNow(); };
/** The server's copy; a player who has done nothing yet has none until one is made here. */
function doc(who: string): ServerDoc {
  if (!sb.db.wallets.has(who)) sb.db.wallets.set(who, { data: { ...emptyDoc(), xp: {} }, version: 1 });
  return sb.db.wallets.get(who)!.data;
}
const balance = (who: string) => doc(who).cosmetics.stardust;
/** Gives a player Stardust on the server, as checked runs would. */
function give(who: string, n: number) {
  const d = doc(who);
  d.cosmetics.earnedBy = { ...d.cosmetics.earnedBy, server: (d.cosmetics.earnedBy.server ?? 0) + n };
  d.cosmetics.stardust += n;
}

const S1 = SEASONS[0];
const cheapest = COSMETICS.filter((c) => c.price !== undefined).sort((a, b) => a.price! - b.price!)[0];
const gear = GEAR.filter((g) => g.price !== undefined && g.champion === 'brakka').sort((a, b) => a.price! - b.price!)[0];

/** A run on the current device, start to end. */
const start = (champ = 'brakka') => newRun(undefined, champ, { ticket: takeTicket() });
const playOut = (seed = 1, champ = 'brakka') => autoplay(start(champ), seed, { ghosts: false });
/** What the end screen does with a finished run. */
function finish(run: RunState): RunState {
  const past = { runId: run.runId, championId: run.championId, wins: run.wins, lives: run.lives } as PastRun;
  for (const h of run.history) seasonFought({ runId: run.runId!, championId: run.championId, wins: h.wins ?? 0, daily: run.daily }, h.won);
  if (runCounts(run)) {
    recordMasteryRun(past);
    payMasteryRewards();
    payRun(run.runId!, run.wins);
    seasonFinished({ runId: run.runId!, championId: run.championId, wins: run.wins, daily: run.daily });
  }
  sendRun(run);
  return run;
}
const proof = (run: RunState, extra: Partial<RunProof> = {}): RunProof => clone({ runId: run.runId!, championId: run.championId, engine: 'dev', log: run.log!, ticket: run.ticket, ...extra });

beforeEach(() => {
  for (const k of Object.keys(devices)) delete devices[k];
  for (const k of Object.keys(player)) delete player[k];
  saves.clear();
  sb = fakeSupabase(env.url, env.secret);
  for (const id of [ROGER, BOB, GUEST, GUEST2]) sb.db.tokens[id] = id;
  sb.db.profiles = new Set([ROGER, BOB]);
  deployed = online = true;
  dice = 0;
  clock = 3_600_000;
  setSeasonClock(S1.starts + 3600);
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
/** The tickets handed out so far are an hour old. */
const later = () => { clock += 3_600_000; };

describe('server wallet, from the game', () => {
  it('leaves the wallet on the device while the function is not deployed', async () => {
    deployed = false;
    player.A = ROGER;
    use('A');
    addStardust(cheapest.price!, 'test', 'gift');
    expect(await sync('A')).toBe('synced');
    expect(walletTied()).toBe(false);
    expect(await buyItem(cheapest.id)).toBe('ok');
    expect(owns(cheapest.id)).toBe(true);
    expect(sb.db.wallets.size).toBe(0);
  });

  it('pays a run the server has played again, once, and the device shows the same', async () => {
    player.A = ROGER;
    await sync('A');
    later();
    const run = finish(playOut(3));
    const shown = { dust: stardust(), pts: seasonView().pts, xp: loadMastery().xp };
    expect(await sync('A')).toBe('synced');
    expect(balance(ROGER)).toBe(shown.dust);
    expect(shown.dust).toBeGreaterThanOrEqual(runStardust(run.wins));
    expect([stardust(), seasonView().pts, loadMastery().xp]).toEqual([shown.dust, shown.pts, shown.xp]);
    expect(doc(ROGER).xp).toEqual({ brakka: runXp(run) });
    // The boards the server saw go on as an opponent for others.
    expect(sb.db.settled).toHaveLength(1);
    expect(sb.db.settled[0]).toMatchObject({ run: run.runId, owners: [ROGER], champ: 'brakka', end_wins: run.wins, over: true });
    sendRun(run);
    sendRun(run);
    await sync('A');
    expect(balance(ROGER)).toBe(shown.dust);
  });

  it('pays a daily with its reward, once per account', async () => {
    player.A = player.B = ROGER;
    const c = dailyFor(dayKey());
    for (const d of ['A', 'B']) {
      await sync(d);
      const run = autoplay(newRun(c.seed, c.championId, { daily: { day: c.day, twist: c.twist } }), 4, { ghosts: false });
      sendRun(run);
      await sync(d);
      const levels = doc(ROGER).cosmetics.keys.filter((k) => k.startsWith('mastery:')).length;
      expect(levels).toBeLessThan(3);
      const paid = runStardust(run.wins) + dailyStardust(run);
      expect(balance(ROGER)).toBeGreaterThanOrEqual(paid);
      expect(doc(ROGER).season).toMatchObject({ season: { runs: 1 } });
    }
  });

  it('does not take the device\'s word for anything', async () => {
    player.A = ROGER;
    await sync('A');
    storeCosmetics({ ...loadCosmetics(), earnedBy: { hacked: 99999 }, owned: [gear.id], keys: [] });
    setPremiumForTest(S1.n, true);
    expect(stardust()).toBe(99999);
    expect(await buyItem(cheapest.id)).toBe('too-poor');
    expect(stardust()).toBe(0);
    expect(owns(gear.id)).toBe(false);
    expect(seasonView().premium).toBe(false);
    addStardust(500, 'console', 'gift');
    await sync('A');
    addStardust(500, 'console', 'gift');
    expect(await buyItem(cheapest.id)).toBe('too-poor');
    expect(balance(ROGER)).toBe(0);
  });

  it('a run without a ticket earns nothing where there is a server', async () => {
    player.A = ROGER;
    await sync('A');
    const run = autoplay(newRun(5, 'brakka'), 5, { ghosts: false });
    expect(runCounts(run)).toBe(false);
    finish(run);
    await sync('A');
    expect(stardust()).toBe(0);
    expect(balance(ROGER)).toBe(0);
  });

  it('plays offline on the tickets it has, and is paid when back online', async () => {
    player.A = ROGER;
    await sync('A');
    online = false;
    later();
    for (let i = 0; i < 5; i++) expect(runCounts(finish(playOut(i)))).toBe(true);
    const shown = stardust();
    expect(takeTicket()).toBeNull();
    expect(await buyItem(cheapest.id)).toBe('offline');
    expect(await sync('A')).toBe('offline');
    expect(stardust()).toBe(shown);
    online = true;
    await sync('A');
    expect(balance(ROGER)).toBe(shown);
    expect(stardust()).toBe(shown);
    expect(takeTicket()).not.toBeNull();
  });

  it('buys on the server, and another device sees it', async () => {
    player.A = player.B = ROGER;
    await sync('A');
    give(ROGER, cheapest.price! + gear.price! + 7);
    expect(await buyItem(cheapest.id)).toBe('ok');
    expect(await buyItem(gear.id)).toBe('ok');
    expect(await buyItem(gear.id)).toBe('owned');
    expect(stardust()).toBe(7);
    expect(balance(ROGER)).toBe(7);
    expect(equipped(cheapest.type)?.id).toBe(cheapest.id);
    await sync('A'); // what is worn travels in the account save, and to this player's ghosts
    expect(sb.db.looks.get(ROGER)).toMatchObject({ [`${gear.type}:brakka`]: gear.id });
    await sync('B');
    expect(stardust()).toBe(7);
    expect(owns(gear.id)).toBe(true);
    expect(loadCosmetics().equipped[`${gear.type}:brakka`]).toBe(gear.id);
  });

  it('rolls lootbags on the server', async () => {
    player.A = ROGER;
    await sync('A');
    const bag = BAGS[0];
    give(ROGER, bag.price * 2);
    dice = 0.3;
    const first = await openLootbag(bag.id);
    if (typeof first === 'string') throw new Error(first);
    expect(first.dup).toBe(false);
    expect(doc(ROGER).cosmetics.owned).toContain(first.id);
    const again = await openLootbag(bag.id); // the same roll: a duplicate pays Stardust back
    if (typeof again === 'string') throw new Error(again);
    expect(again.dup).toBe(true);
    expect(balance(ROGER)).toBe(again.dust);
    expect(await openLootbag(bag.id)).toBe('too-poor');
  });

  it('keeps the season pass on the server and pays a tier once across devices', async () => {
    player.A = player.B = ROGER;
    for (const d of ['A', 'B']) {
      await sync(d);
      later();
      for (let i = 0; i < 4; i++) finish(playOut(i));
      await sync(d);
    }
    expect(seasonView().runs).toBe(8);
    expect(seasonView().waiting).toBeGreaterThan(0);
    expect(Array.isArray(await claimPass())).toBe(true);
    const after = balance(ROGER);
    expect(stardust()).toBe(after);
    await sync('A');
    expect(seasonView().waiting).toBe(0);
    expect(await claimPass()).toBe('nothing');
    expect(balance(ROGER)).toBe(after);
  });

  it('collects ghost wins by the database\'s count', async () => {
    player.A = ROGER;
    await sync('A');
    sb.db.ghostWins[ROGER] = [{ day: '2027-01-02', wins: 2 }, { day: '2027-01-03', wins: 400 }];
    sendGhostClaim();
    sendGhostClaim();
    await sync('A');
    expect(balance(ROGER)).toBe(36);
  });
});

describe('guests', () => {
  it('earn on the server, but need an account to spend, and bring everything along when they sign in', async () => {
    player.A = GUEST;
    use('A');
    expect(await syncNow()).toBe('signed-out');
    later();
    const run = finish(playOut(2));
    await sync('A');
    const had = balance(GUEST);
    expect(had).toBeGreaterThanOrEqual(runStardust(run.wins));
    expect(await needsSignIn()).toBe(true);
    for (const r of [await buyItem(cheapest.id), await openLootbag(BAGS[0].id), await claimPass()]) expect(r).toBe('sign-in');
    // Asking the function directly gets no further.
    give(GUEST, 1000);
    const direct = await askOk([{ id: 'x', t: 'buy', item: cheapest.id }, { id: 'y', t: 'bag', bag: BAGS[0].id, champs: ['brakka'] }], GUEST);
    expect(direct.results).toEqual(['refused', 'refused']);

    // Signing in to an account that exists already.
    player.B = ROGER;
    await sync('B');
    give(ROGER, 10);
    player.A = ROGER;
    await sync('A');
    expect(balance(ROGER)).toBe(had + 1000 + 10);
    expect(doc(ROGER).xp).toEqual({ brakka: runXp(run) });
    expect(balance(GUEST)).toBe(0);
    await sync('A');
    expect(balance(ROGER)).toBe(had + 1010);
  });

  it('a guest who makes an account keeps the same wallet', async () => {
    player.A = GUEST;
    await sync('A');
    later();
    finish(playOut(2));
    await sync('A');
    const had = balance(GUEST);
    sb.db.profiles.add(GUEST);
    await sync('A');
    expect(balance(GUEST)).toBe(had);
    expect(walletTied(GUEST)).toBe(true);
  });

  it('can join one account, once, and only with its own voucher', async () => {
    const { voucher } = await askOk([{ id: 'g', t: 'ghosts' }], GUEST);
    give(GUEST, 300);
    expect((await askOk([{ id: 'j0', t: 'join', voucher: voucher!.replace(GUEST, GUEST2) }], ROGER)).results).toEqual(['refused']);
    expect((await askOk([{ id: 'j1', t: 'join', voucher: voucher! }], ROGER)).results).toEqual([null]);
    expect((await askOk([{ id: 'j2', t: 'join', voucher: voucher! }], ROGER)).results).toEqual(['refused']);
    expect((await askOk([{ id: 'j3', t: 'join', voucher: voucher! }], BOB)).results).toEqual(['refused']);
    expect([balance(ROGER), balance(BOB), balance(GUEST)]).toEqual([300, 0, 0]);
    // The emptied guest earns nothing more under its own name.
    const t = await newTicket(env.secret, GUEST, Date.now());
    const run = autoplay(newRun(0, 'brakka', { ticket: t }), 1, { ghosts: false });
    expect((await askOk([{ id: 'r', t: 'run', run: proof(run) }], GUEST)).results[0]).toHaveProperty('refused');
    // An account can't be emptied into another one.
    expect((await askOk([{ id: 'j4', t: 'join', voucher: voucher!.replace(GUEST, BOB) }], ROGER)).results).toEqual(['refused']);
  });
});

describe('cheating the function directly', () => {
  const run1 = async (who = ROGER) => autoplay(newRun(0, 'brakka', { ticket: await newTicket(env.secret, who, Date.now()) }), 6, { ghosts: false });

  it('refuses the old actions that named an amount', async () => {
    const r = await askOk([
      { id: '1', t: 'earn', key: 'run:x', n: 100000 }, { id: '2', t: 'earn', n: 100000 }, { id: '3', t: 'grant', cosmetic: gear.id, key: 'gift' },
      { id: '4', t: 'import', device: 'd', cosmetics: { ...emptyCosmetics(), earnedBy: { x: 99999 }, owned: [gear.id] } },
      { id: '5', t: 'finished', run: { runId: 'r', championId: 'brakka', wins: 10, daily: false } }, { id: '6', t: 'fought', run: { runId: 'r', championId: 'brakka', wins: 10 }, won: true },
      { id: '7', t: '__proto__' },
    ], ROGER);
    expect(r.results).toEqual(Array(7).fill('refused'));
    expect([balance(ROGER), r.owned, r.xp]).toEqual([0, [], {}]);
  });

  it('refuses made-up and edited runs, and keeps them to look into', async () => {
    const run = await run1();
    const edited = proof(run);
    edited.log[edited.log.findIndex((e) => e[0] === 'a' && e[1] === 0)][1] = 1;
    const r = await askOk([
      { id: '1', t: 'run', run: edited }, { id: '2', t: 'run', run: { ...proof(run), ticket: undefined } }, { id: '3', t: 'run' },
      { id: '4', t: 'run', run: { runId: 'x', championId: 'brakka', engine: 'dev', log: [], wins: 10 } }, { id: '5', t: 'run', run: proof(await run1(BOB)) },
    ], ROGER);
    for (const x of r.results) expect(x).toHaveProperty('refused');
    expect(balance(ROGER)).toBe(0);
    expect(sb.db.refusals).toHaveLength(5);
    expect(sb.db.settled).toHaveLength(0);
  });

  it('pays one run once, however it is sent', async () => {
    const run = await run1();
    const first = await askOk([{ id: '1', t: 'run', run: proof(run) }, { id: '2', t: 'run', run: proof(run) }], ROGER);
    expect(first.results).toEqual([null, null]);
    const paid = balance(ROGER);
    await askOk([{ id: '3', t: 'run', run: proof(run) }], ROGER);
    await askOk([{ id: '1', t: 'run', run: proof(run) }], ROGER);
    expect(balance(ROGER)).toBe(paid);
    expect(doc(ROGER).season).toMatchObject({ season: { runs: 1 } });
  });

  it('only fights opponents the server has checked', async () => {
    const mine = await run1();
    const weak = { v: 1, runId: 'weak', championId: 'brakka', ownerId: BOB, source: 'player', build: '9', createdAt: 1, updatedAt: 1, rounds: Object.fromEntries(mine.history.map((h) => [h.round, { round: h.round, wins: 0, lives: 5, won: false, board: mine.history[0].board }])) };
    const p = proof(mine);
    p.log = p.log.map((e) => (e[0] === 'f' ? ['f', 'weak', 'brakka'] : e));
    sb.db.runs.push({ run_id: 'weak', owner_id: BOB, data: weak, checked_at: null });
    expect((await askOk([{ id: '1', t: 'run', run: p }], ROGER)).results[0]).toEqual({ refused: 'unknown opponent' });
  });

  it('stops a script at the daily limits', () => {
    const facts = (i: number, challenge = false) => ({ runId: `r${i}`, championId: 'brakka', wins: 0, lives: 0, over: true, fights: [], ...(challenge ? { challenge: true as const } : {}) });
    const go = (n: number, challenge: boolean) => {
      const actions = Array.from({ length: n }, (_, i) => ({ id: `a${i}`, t: 'run' }));
      return applyActions(emptyDoc(), actions, { runs: new Map(actions.map((a, i) => [a.id, facts(i, challenge)])) }).reply.results.filter((r) => r === null).length;
    };
    expect(go(MAX_RUNS_A_DAY + 5, false)).toBe(MAX_RUNS_A_DAY);
    expect(go(MAX_CHALLENGES_A_DAY + 5, true)).toBe(MAX_CHALLENGES_A_DAY);
  });

  it('shows others only cosmetics the player owns', async () => {
    const frame = masteryFramesOf('brakka')[0];
    const worn = { [`${gear.type}:brakka`]: gear.id, trail: COSMETICS.find((c) => c.type === 'trail')!.id, 'frame:brakka': frame.id, 'frame:lyra': 'none', junk: 'x' };
    await askOk([{ id: '0', t: 'ghosts' }, { id: '1', t: 'wear', worn }], ROGER);
    expect(sb.db.looks.get(ROGER)).toEqual({ 'frame:lyra': 'none' });
    doc(ROGER).cosmetics.owned.push(gear.id);
    doc(ROGER).xp = { brakka: 100000 };
    await askOk([{ id: '2', t: 'wear', worn }], ROGER);
    expect(sb.db.looks.get(ROGER)).toEqual({ 'frame:lyra': 'none', [`${gear.type}:brakka`]: gear.id, 'frame:brakka': frame.id });
  });
});

describe('progress from before the server checked runs', () => {
  it('comes from the record taken then, once, and never from the device', async () => {
    const save = { cosmetics: { ...emptyCosmetics(), earnedBy: { phone: 400 }, spentBy: { phone: 100 }, owned: [cheapest.id, 'no-such-thing'], keys: ['mastery:lyra:2'] }, mastery: { version: 1, counted: [], xp: { lyra: 500 }, xpBy: { phone: { lyra: 500 } } }, season: null };
    sb.db.legacy.set(ROGER, { save, worn: null, runs: [] });
    player.A = ROGER;
    use('A');
    addStardust(5000, 'made up', 'x');
    await sync('A');
    const lyra = loadMastery().xp.lyra;
    expect(lyra).toBe(500);
    expect(owns(cheapest.id)).toBe(true);
    expect(loadCosmetics().owned).toEqual([cheapest.id]);
    const had = stardust();
    expect(had).toBeGreaterThanOrEqual(300);
    expect(had).toBeLessThan(400); // the levels between, paid now
    await sync('A');
    expect(stardust()).toBe(had);
  });

  it('a wallet the server already kept goes on as it is, and mastery is added', async () => {
    const before = { ...emptyDoc(), cosmetics: { ...emptyCosmetics(), earnedBy: { server: 80 }, stardust: 80 } };
    sb.db.wallets.set(ROGER, { data: clone(before), version: 7 });
    sb.db.legacy.set(ROGER, { save: { cosmetics: { ...emptyCosmetics(), earnedBy: { x: 9999 } }, mastery: { version: 1, counted: [], xp: {}, xpBy: { a: { wren: 60 } } } }, worn: null, runs: [] });
    const r = await askOk([{ id: 'a', t: 'ghosts' }], ROGER);
    expect(balance(ROGER)).toBe(80);
    expect(r.xp).toEqual({ wren: 60 });
    expect(sb.db.wallets.get(ROGER)!.version).toBe(8);
  });

  it('a guest gets what their finished runs would have paid, and what they wore', async () => {
    sb.db.legacy.set(GUEST, { save: null, worn: { trail: cheapest.id }, runs: [{ champion: 'brakka', wins: 10, lives: 2, day: null, at: new Date(S1.starts * 1000 + 1000).toISOString() }, { champion: 'nobody', wins: 99, lives: 0, day: null, at: 'x' }] });
    const r = await askOk([{ id: 'a', t: 'ghosts' }], GUEST);
    expect(balance(GUEST)).toBeGreaterThanOrEqual(runStardust(10));
    expect(r.owned).toEqual([cheapest.id]);
    expect(r.xp).toEqual({ brakka: runXp({ wins: 10, lives: 2 }) });
  });
});

describe('wallet function', () => {
  it('turns away anyone who is not signed in, and broken requests', async () => {
    expect((await ask([], 'bad')).status).toBe(401);
    expect((await ask('nope', ROGER)).status).toBe(400);
    expect((await ask([null], ROGER)).status).toBe(400);
  });

  it('redoes the work when another device wrote in between, without paying twice', async () => {
    await askOk([{ id: 'a', t: 'ghosts' }], ROGER);
    sb.db.clash = 2;
    const run = autoplay(newRun(0, 'brakka', { ticket: await newTicket(env.secret, ROGER, Date.now()) }), 6, { ghosts: false });
    const r = await askOk([{ id: 'b', t: 'run', run: proof(run) }], ROGER);
    expect(r.results).toEqual([null]);
    expect(doc(ROGER).season).toMatchObject({ season: { runs: 1 } });
  });

  it('gives a visitor tickets without keeping a row for them', async () => {
    const r = await askOk([{ id: 'a', t: 'tickets', n: 500 }], GUEST);
    expect(r.results[0]).toHaveLength(5);
    expect(sb.db.wallets.size).toBe(0);
  });

  it('answers the browser\'s preflight', async () => {
    const res = await handle(new Request('https://fn.test/wallet', { method: 'OPTIONS' }), env, { engines, fetch: sb.fetch });
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
  });
});
