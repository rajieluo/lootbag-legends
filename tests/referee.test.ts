import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { CHAMPION_LIST } from '../src/data';
import { TWISTS, dailyFor, dayKey } from '../src/game/daily';
import { newChallenge } from '../src/game/challenge';
import { GhostPool, ghosts, memoryBackend, type GhostRun } from '../src/game/ghosts';
import { isOver, newRun, updateRun, type RunState, type RunTicket } from '../src/game/run';
import type { LogEntry } from '../src/game/runLog';
import type { RunFacts, RunProof } from '../src/game/walletActions';
import * as engine from '../src/server/engine';
import { MIN_ROUND_MS, judge, type EngineShelf, type RefereeEnv } from '../src/server/referee';
import { TICKET_MS, newTicket, newVoucher, readTicket, readVoucher } from '../src/server/tickets';
import { autoplay } from './helpers/autoplay';

const SECRET = 'sb_secret_test', ME = '11111111-1111-4111-8111-111111111111', OTHER = '22222222-2222-4222-8222-222222222222';
const T0 = Date.UTC(2027, 0, 5, 12);
const shelf: EngineShelf = { newest: 'dev', get: (id) => (id === 'dev' ? engine : undefined) };
const recorded: Record<string, GhostRun> = {};
const env = (o: Partial<RefereeEnv> = {}): RefereeEnv => ({
  secret: SECRET, engines: shelf, now: T0 + 3_600_000, owners: [ME],
  foes: async (ids) => Object.fromEntries(ids.filter((i) => recorded[i]).map((i) => [i, recorded[i]])), ...o,
});
const proof = (run: RunState, extra: Partial<RunProof> = {}): RunProof => JSON.parse(JSON.stringify({
  runId: run.runId, championId: run.championId, engine: run.startEngine, log: run.log, ticket: run.ticket,
  ...(run.daily ? { daily: run.daily.day } : {}), ...(run.challenge ? { challenge: run.challenge.ownerId } : {}), ...extra,
}));
const ticket = (uid = ME, at = T0): Promise<RunTicket> => newTicket(SECRET, uid, at);
const facts = (v: unknown) => { if (!v || typeof v !== 'object' || 'refused' in v) throw new Error(JSON.stringify(v)); return v as RunFacts; };
const played = async (champ = 'brakka', seed = 1, uid = ME) => autoplay(newRun(undefined, champ, { ticket: await ticket(uid) }), seed);

beforeAll(async () => {
  // A pool of recorded players to meet.
  await ghosts.use(memoryBackend());
  for (let i = 0; i < 14; i++) autoplay(newRun(1000 + i, CHAMPION_LIST[i % CHAMPION_LIST.length].id), i, { ghosts: false });
  for (const g of ghosts.all()) { g.ownerId = OTHER; recorded[g.runId] = structuredClone(g); }
});
/** Runs played by a test are not in the shared pool. */
const forget = () => { for (const g of ghosts.all()) if (!recorded[g.runId]) (ghosts as unknown as { runs: Map<string, GhostRun> }).runs.delete(g.runId); };
afterEach(forget);

describe('playing a run again on the server', () => {
  it('ends every honest run the way the player saw it, for every champion', async () => {
    const kinds = new Set<string>();
    let met = 0;
    for (const [i, c] of CHAMPION_LIST.entries()) {
      const run = await played(c.id, 50 + i);
      const v = facts(await judge(proof(run), env()));
      expect(v).toMatchObject({ runId: run.runId, championId: c.id, wins: run.wins, lives: run.lives, over: true });
      expect(v.fights.map((f) => [f.round, f.won, f.ghost])).toEqual(run.history.map((h) => [h.round, h.won, h.ghost]));
      // The boards it hands on as opponents are the ones the player's own game recorded.
      const mine = ghosts.get(run.runId!)!;
      for (const f of v.fights) expect(JSON.stringify(f.board)).toBe(JSON.stringify(mine.rounds[String(f.round)].board));
      for (const e of run.log!) kinds.add(e[0]);
      met += v.fights.filter((f) => f.ghost).length;
      forget();
    }
    expect([...kinds].sort()).toEqual(['R', 'a', 'b', 'c', 'f', 'l', 'm', 'r', 's', 't', 'u']);
    expect(met).toBeGreaterThan(20);
  });

  it('plays dailies with every twist', async () => {
    const seen = new Set<string>();
    for (let d = 0; seen.size < TWISTS.length && d < 40; d++) {
      const day = dayKey(Date.UTC(2027, 0, 5) + d * 86_400_000), c = dailyFor(day);
      if (seen.has(c.twist)) continue;
      seen.add(c.twist);
      const run = autoplay(newRun(c.seed, c.championId, { daily: { day, twist: c.twist } }), d);
      const v = facts(await judge(proof(run), env({ now: Date.parse(day) + 80_000_000 })));
      expect(v).toMatchObject({ daily: day, wins: run.wins, lives: run.lives, over: true });
    }
    expect(seen.size).toBeGreaterThan(9);
  });

  it('plays "Beat my profile" runs', async () => {
    const runs = Object.values(recorded).slice(0, 4);
    const run = newRun(undefined, 'lyra', { ticket: await ticket() });
    run.challenge = newChallenge(OTHER, 'Bob', runs);
    const done = autoplay(run, 3);
    expect(facts(await judge(proof(done), env()))).toMatchObject({ challenge: true, wins: done.wins, over: true });
  });

  it('follows a run through a game update, and waits for rules it does not have', async () => {
    const run = autoplay(newRun(undefined, 'wren', { ticket: await ticket() }), 4, { rounds: 3 });
    updateRun(run, 'v2');
    expect(run.log![run.log!.length - 1]).toEqual(['e', 'v2']);
    const half = run.history.length;
    run.engine = 'dev'; // the rest is played on this build
    const done = autoplay(run, 5);
    expect(half).toBeGreaterThan(0);
    const both: EngineShelf = { newest: 'v2', get: (id) => (id === 'dev' || id === 'v2' ? engine : undefined) };
    expect(facts(await judge(proof(done), env({ engines: both }))).wins).toBe(done.wins);
    const strict = { start: engine.start, play: () => { throw new Error('other rules'); } };
    const old: EngineShelf = { newest: 'v3', get: (id) => (id === 'v3' ? strict : undefined) };
    expect(await judge(proof(done), env({ engines: old }))).toBe('later');
  });
});

describe('made-up runs', () => {
  it('refuses a run whose log was changed', async () => {
    const run = await played('pebble', 7);
    const p = proof(run);
    expect(facts(await judge(p, env())).wins).toBe(run.wins);
    const tries: [string, (log: LogEntry[]) => void][] = [
      ['a lost fight called a win', (l) => { l[l.findIndex((e) => e[0] === 'a' && e[1] === 0)][1] = 1; }],
      ['a fight counted twice', (l) => { const i = l.findIndex((e) => e[0] === 'a'); l.splice(i, 0, [...l[i]] as LogEntry); }],
      ['a win without a fight', (l) => { l.unshift(['a', 1]); }],
      ['buying what the shop never had', (l) => { l.unshift(['b', 0], ['b', 1], ['b', 2], ['b', 3], ['b', 4]); }],
      ['selling something not owned', (l) => { l.unshift(['s', 9999]); }],
      ['an opponent that was never recorded', (l) => { l.find((e) => e[0] === 'f')![1] = 'made-up'; }],
      ['more fights after the run is over', (l) => { l.push(['f', 0, 'brakka'], ['a', 1]); }],
      ['a move that does not exist', (l) => { l.unshift(['gold', 999]); }],
      ['garbage', (l) => { (l as unknown[]).unshift(null); }],
      ['a slot that is no number', (l) => { l.unshift(['b', '__proto__']); }],
    ];
    for (const [name, change] of tries) {
      const bad = structuredClone(p);
      change(bad.log);
      expect(await judge(bad, env()), name).toHaveProperty('refused');
    }
  });

  it('refuses runs without a good ticket', async () => {
    const run = await played('brakka', 8);
    const p = proof(run), other = await ticket(OTHER), mine = await ticket();
    const bad: [string, RunProof, Partial<RefereeEnv>?][] = [
      ['none', { ...p, ticket: undefined }],
      ['a made-up one', { ...p, ticket: p.ticket!.slice(0, -4) + '0000' }],
      ["another player's", { ...p, runId: other.runId, ticket: other.token }],
      ['for another run', { ...p, ticket: mine.token }],
      ['another seed in it', { ...p, runId: 'abc-1-1', ticket: `run.abc-1-1.${ME}.${p.ticket!.split('.')[3]}` }],
      ['signed with another key', { ...p, ticket: (await newTicket('guess', ME, T0)).token }],
      ['a voucher', { ...p, ticket: await newVoucher(SECRET, ME) }],
      ['too old', p, { now: T0 + TICKET_MS + 1 }],
      ['faster than anyone plays', p, { now: T0 + run.history.length * MIN_ROUND_MS - 1 }],
      ['not a run at all', null as never],
      ['endless log', { ...p, log: Array.from({ length: 6001 }, () => ['R'] as LogEntry) }],
    ];
    for (const [name, b, e] of bad) expect(await judge(b, env(e)), name).toHaveProperty('refused');
    // A guest's ticket counts for the account the guest joined.
    expect(facts(await judge(p, env({ owners: [OTHER, ME] }))).wins).toBe(run.wins);
  });

  it('refuses dailies from the future or long ago, or with another champion', async () => {
    const day = '2027-01-05', c = dailyFor(day);
    const run = autoplay(newRun(c.seed, c.championId, { daily: { day, twist: c.twist } }), 9);
    expect(facts(await judge(proof(run), env())).daily).toBe(day);
    expect(await judge(proof(run), env({ now: T0 - 86_400_000 }))).toHaveProperty('refused');
    expect(await judge(proof(run), env({ now: T0 + 9 * 86_400_000 }))).toHaveProperty('refused');
    expect(await judge(proof(run, { championId: c.championId === 'lyra' ? 'wren' : 'lyra' }), env())).toHaveProperty('refused');
    expect(await judge(proof(run, { daily: 'x' }), env())).toHaveProperty('refused');
  });

  it('refuses an opponent board no player could have', async () => {
    const run = await played('brakka', 10);
    const p = proof(run), id = String(p.log.find((e) => e[0] === 'f' && e[1] !== 0)![1]);
    const weak = structuredClone(recorded);
    for (const r of Object.values(weak[id].rounds)) r.board = { bags: [], items: [] };
    expect(await judge(p, env({ foes: async () => weak }))).toHaveProperty('refused');
  });
});

describe('tickets and the pool', () => {
  it('reads back what it signed, and nothing else', async () => {
    const t = await ticket();
    expect(await readTicket(SECRET, t.token)).toEqual({ runId: t.runId, seed: t.seed, uid: ME, at: T0 });
    expect(await readVoucher(SECRET, t.token)).toBeNull();
    expect(await readVoucher(SECRET, await newVoucher(SECRET, ME))).toBe(ME);
    for (const x of [null, 5, '', 'a.b', {}, 'x'.repeat(400)]) expect(await readTicket(SECRET, x)).toBeNull();
  });

  it('the shared pool offers only runs the server has checked', async () => {
    const pool = new GhostPool();
    const g = structuredClone(Object.values(recorded)[0]);
    let stored: GhostRun[] = [];
    await pool.use({ ...memoryBackend(), kind: 'supabase', load: async () => stored });
    const run = newRun(5, 'brakka');
    const played1 = Object.values(g.rounds)[0];
    pool.record({ ...run, runId: g.runId } as RunState, 1, played1.board, true, { wins: 0, lives: 5 });
    expect(pool.matchup(newRun(6, 'lyra'))?.ghosts.some((r) => r.runId === g.runId) ?? false).toBe(false);
    stored = [{ ...g, updatedAt: Date.now() + 1000 }];
    await pool.refresh();
    expect(JSON.stringify(pool.matchup(newRun(6, 'lyra')))).toContain(g.runId);
    expect(isOver(run)).toBe(false);
  });
});
