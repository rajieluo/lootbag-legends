import { describe, expect, it } from 'vitest';
import { applyResult, fight, newRun } from '../src/game/run';
import { GhostPool, type GhostBackend, type GhostRun } from '../src/game/ghosts';

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

/** A fake Supabase table: one row per run, a save replaces the row. */
function table() {
  const rows = new Map<string, GhostRun>();
  const backend: GhostBackend = {
    kind: 'supabase',
    load: async () => [],
    save: async (r) => void rows.set(r.runId, structuredClone(r)),
    fetchOne: async (id) => structuredClone(rows.get(id) ?? null),
  };
  return { rows, backend };
}

/** Plays rounds into `pool`, recording each fight the way applyResult does. */
function play(pool: GhostPool, run: ReturnType<typeof newRun>, n: number) {
  for (let i = 0; i < n; i++) {
    const setup = fight(run, false);
    const before = { wins: run.wins, lives: run.lives };
    const round = run.round;
    applyResult(run, setup);
    pool.record(run, round, setup.playerBoard, setup.result.winner === 0, before);
  }
}

describe('a run continued after a reload (Roger, Dec 15: shared daily lost its first rounds)', () => {
  it('keeps the earlier rounds in the stored copy', async () => {
    const { rows, backend } = table();
    const run = newRun(21, 'pebble');
    const first = new GhostPool();
    await first.use(backend);
    play(first, run, 3);
    await first.settle();
    const createdAt = rows.get(run.runId!)!.createdAt;
    // Reload: a new session with nothing in memory continues the same run.
    const second = new GhostPool();
    await second.use(backend);
    play(second, run, 2);
    await second.settle();
    const g = rows.get(run.runId!)!;
    expect(Object.keys(g.rounds).map(Number).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5]);
    expect(g.createdAt).toBe(createdAt);
    for (const h of run.history) expect(g.rounds[String(h.round)].won).toBe(h.won);
  });

  it('fills missing rounds from history even when the stored copy is gone', async () => {
    const { rows, backend } = table();
    const run = newRun(22, 'wren');
    const pool = new GhostPool();
    await pool.use(backend);
    // Rounds 1-2 were played on a session whose saves never landed.
    const offline = new GhostPool();
    play(offline, run, 2);
    play(pool, run, 1);
    await pool.settle();
    const g = rows.get(run.runId!)!;
    expect(Object.keys(g.rounds).length).toBe(3);
    const r1 = g.rounds['1'];
    expect(r1.wins).toBe(0);
    expect(r1.lives).toBe(5);
    expect(r1.board.bags.length).toBeGreaterThan(0);
  });

  it('repairs an already-broken stored run when it is shared from the device that played it', async () => {
    const { rows, backend } = table();
    const run = newRun(23, 'brakka');
    const pool = new GhostPool();
    await pool.use(backend);
    play(pool, run, 4);
    await pool.settle();
    const broken = rows.get(run.runId!)!;
    delete broken.rounds['1'];
    delete broken.rounds['2'];
    const later = new GhostPool();
    await later.use(backend);
    expect(await later.storeForShare(run.runId!, undefined, run.history)).toBe(true);
    expect(Object.keys(rows.get(run.runId!)!.rounds).length).toBe(4);
  });
});
