import { describe, expect, it } from 'vitest';
import { applyResult, fight, newRun, type RunState } from '../src/game/run';
import { canReplay, replaySetup, runSeedFromId } from '../src/game/replay';
import { CHAMPIONS } from '../src/data';

/** Plays a run for a few rounds against bots, buying whatever fits. */
function playRounds(run: RunState, rounds: number) {
  for (let i = 0; i < rounds && run.lives > 0; i++) {
    const setup = fight(run, false);
    applyResult(run, setup);
  }
}

describe('fight replays', () => {
  it('replaying a recorded round gives exactly the same fight', () => {
    for (const champ of Object.keys(CHAMPIONS)) {
      const run = newRun(4242, champ);
      const setups: ReturnType<typeof fight>[] = [];
      for (let i = 0; i < 4 && run.lives > 0; i++) {
        const s = fight(run, false);
        setups.push(s);
        applyResult(run, s);
      }
      run.history.forEach((rec, i) => {
        expect(rec.seed).toBeTypeOf('number');
        const r = replaySetup(rec, run.runId)!;
        expect(r).not.toBeNull();
        expect(r.outdated).toBe(false);
        expect(r.setup.result.winner).toBe(setups[i].result.winner);
        expect(r.setup.result.duration).toBe(setups[i].result.duration);
        expect(r.setup.result.events.length).toBe(setups[i].result.events.length);
        expect(r.setup.result.snapshots[r.setup.result.snapshots.length - 1]).toEqual(setups[i].result.snapshots[setups[i].result.snapshots.length - 1]);
      });
    }
  });

  it('rounds saved before seeds were stored use the seed in the run id', () => {
    const run = newRun(987654, 'lyra');
    playRounds(run, 2);
    expect(runSeedFromId(run.runId)).toBe(987654);
    expect(runSeedFromId('local-55')).toBe(55);
    const rec = { ...run.history[1] };
    const exact = replaySetup(rec, run.runId)!;
    delete rec.seed;
    const old = replaySetup(rec, run.runId)!;
    expect(old.setup.result.duration).toBe(exact.setup.result.duration);
    expect(old.outdated).toBe(false);
  });

  it('replaying changes nothing in the run', () => {
    const run = newRun(31, 'brakka');
    playRounds(run, 2);
    const before = JSON.stringify(run);
    replaySetup(run.history[0], run.runId);
    replaySetup(run.history[1], run.runId);
    expect(JSON.stringify(run)).toBe(before);
  });

  it('rounds without both boards cannot be replayed', () => {
    const run = newRun(8, 'wren');
    playRounds(run, 1);
    const { enemyBoard, ...rest } = run.history[0];
    expect(canReplay(rest)).toBe(false);
    expect(replaySetup(rest, run.runId)).toBeNull();
  });
});

it('a replay keeps a bag that was moved next to one bought later', () => {
  const run = newRun(5);
  applyResult(run, fight(run, false));
  const rec = structuredClone(run.history[0]);
  const bag = (uid: number, defId: string, x: number) => ({ uid, defId, x, y: 0, rot: 0 as const });
  rec.board = { bags: [bag(1, 'backpack', 0), bag(2, 'pouch', 6), bag(3, 'satchel', 4)], items: [bag(4, 'apple', 6)] };
  expect(replaySetup(rec, run.runId)!.setup.playerBoard.items.map((i) => i.defId)).toEqual(['apple']);
});

import { decodeReplay, encodeReplay, isShortReplay, replayFromGhost, shortReplayCode } from '../src/game/replayLink';
import { GhostPool, type GhostBackend, type GhostRun } from '../src/game/ghosts';

describe('replay links', () => {
  it('a long link carries the whole fight and replays it exactly', () => {
    const run = newRun(2024, 'hektor');
    run.board.upgrades = ['a2'];
    playRounds(run, 2);
    const rec = run.history[1];
    const code = encodeReplay(rec, rec.seed!, 'Roger');
    expect(isShortReplay(code)).toBe(false);
    const got = decodeReplay(code)!;
    expect(got.playerName).toBe('Roger');
    expect(got.rec.board!.upgrades).toEqual(['a2']);
    expect(got.rec.champions).toEqual(rec.champions);
    const a = replaySetup(rec, run.runId)!, b = replaySetup(got.rec, got.runId)!;
    expect(b.setup.result.duration).toBe(a.setup.result.duration);
    expect(b.setup.result.winner).toBe(a.setup.result.winner);
    expect(b.outdated).toBe(false);
  });

  it('bad codes are rejected', () => {
    expect(decodeReplay('')).toBeNull();
    expect(decodeReplay('x.y.z')).toBeNull();
    expect(isShortReplay(shortReplayCode('mx87l9bm-14wbufm-j5zx', 7))).toBe(true);
  });

  it('a short link replays from the stored run once its opponent board is sent', async () => {
    const saved: GhostRun[] = [];
    const backend: GhostBackend = { kind: 'supabase', ownerId: 'me', load: async () => [], save: async (r) => { saved.push(r); } };
    const pool = new GhostPool();
    pool.playerName = () => 'Roger';
    await pool.use(backend);
    const run = newRun(777, 'kesh');
    for (let i = 0; i < 2; i++) {
      const s = fight(run, false);
      applyResult(run, s);
      pool.record(run, run.history[i].round, s.playerBoard, s.result.winner === 0, { wins: 0, lives: 5 }, undefined);
    }
    // No fight log on these rounds: add the opponent part the short link reads.
    const g = pool.get(run.runId!)!;
    for (const h of run.history) g.rounds[String(h.round)].fight = { opp: { kind: 'bot', champion: h.champions![1] }, duration: h.duration } as never;
    const rec = run.history[1];
    expect(replayFromGhost(g, rec.round)).toBeNull();
    expect(await pool.storeReplay(run.runId!, rec.round, rec.enemyBoard!, ['Rog', 'Old Tomas'], rec.startRule)).toBe(true);
    const stored = saved[saved.length - 1];
    const got = replayFromGhost(stored, rec.round)!;
    expect(got.playerName).toBe('Rog');
    expect(got.rec.enemy).toBe('Old Tomas');
    expect(got.rec.startRule).toBe(rec.startRule);
    const a = replaySetup(rec, run.runId)!, b = replaySetup(got.rec, got.runId)!;
    expect(b.setup.result.duration).toBe(a.setup.result.duration);
    expect(b.outdated).toBe(false);
  });
});

import { deleteReplay, isSaved, loadSavedReplays, MAX_SAVED, replayId, saveReplay } from '../src/game/savedReplays';

describe('saved replays', () => {
  it('saves to local storage once per fight, newest first, capped, and deletable', () => {
    const store: Record<string, string> = {};
    (globalThis as any).localStorage = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } };
    const run = newRun(55, 'brakka');
    playRounds(run, 2);
    const [a, b] = run.history;
    expect(saveReplay(a, run.runId)).toBe(true);
    expect(saveReplay(a, run.runId)).toBe(true);
    expect(saveReplay(b, run.runId)).toBe(true);
    expect(loadSavedReplays().map((r) => r.rec.round)).toEqual([b.round, a.round]);
    expect(isSaved(replayId(run.runId, a))).toBe(true);
    const r = loadSavedReplays()[1];
    expect(replaySetup(r.rec, r.runId)!.setup.result.duration).toBe(replaySetup(a, run.runId)!.setup.result.duration);
    for (let i = 0; i < MAX_SAVED + 3; i++) saveReplay({ ...a, round: 100 + i }, run.runId);
    expect(loadSavedReplays()).toHaveLength(MAX_SAVED);
    deleteReplay(loadSavedReplays()[0].id);
    expect(loadSavedReplays()).toHaveLength(MAX_SAVED - 1);
    delete (globalThis as any).localStorage;
  });
});
