import { describe, expect, it } from 'vitest';
import { GhostPool, GAME_BUILD, isLuckyStart, restoreBoard, type GhostRun } from '../src/game/ghosts';
import { NAME_MAX, cleanName, nameProblem, safeName } from '../src/game/playerName';
import { isOffensiveName } from '../src/game/nameFilter';
import { applyResult, fight, newRun } from '../src/game/run';
import { canPlaceItem, type Board } from '../src/game/grid';
import { CHAMPIONS } from '../src/data';

const ghostOf = (r: ReturnType<typeof newRun>, round: number, extra: Partial<GhostRun> = {}): GhostRun => ({
  v: 1, runId: `g-${round}-${Math.random()}`, championId: r.championId, source: 'player', build: 'test',
  createdAt: 1, updatedAt: 1, ownerId: null,
  rounds: { [round]: { round, wins: 0, lives: 5, board: structuredClone(r.board) } }, ...extra,
});

/** Bought pouch first, satchel second; then the pouch was moved to the far side of the satchel. */
const MOVED_BAG: Board = {
  bags: [
    { uid: 0, defId: 'backpack', x: 0, y: 0, rot: 0 },
    { uid: 0, defId: 'pouch', x: 6, y: 0, rot: 0 },
    { uid: 0, defId: 'satchel', x: 4, y: 0, rot: 0 },
  ],
  items: [{ uid: 0, defId: 'apple', x: 6, y: 0, rot: 0 }],
};

describe('ghosts (async PvP)', () => {
  it('ignores runs recorded before the pool was reset (old item sizes)', async () => {
    const run = newRun(3);
    const old = { ...ghostOf(run, 1), build: '2026-11-30' };
    const cur = { ...ghostOf(run, 1), build: GAME_BUILD };
    const pool = new GhostPool();
    await pool.use({ kind: 'memory', load: async () => [old, cur], save: async () => {} });
    expect(pool.all().map((r) => r.runId)).toEqual([cur.runId]);
  });

  it('records the board every round for the whole run', () => {
    const pool = new GhostPool();
    const run = newRun(42);
    // Drive the real run flow, but record into a private pool.
    for (let i = 0; i < 3; i++) {
      const setup = fight(run, false);
      const before = { wins: run.wins, lives: run.lives };
      const round = run.round;
      applyResult(run, setup);
      pool.record(run, round, setup.playerBoard, setup.result.winner === 0, before);
    }
    const g = pool.all().find((x) => x.runId === run.runId)!;
    expect(Object.keys(g.rounds).sort()).toEqual(['1', '2', '3']);
    expect(g.rounds['1'].board.items.length).toBeGreaterThan(0);
    expect(g.championId).toBe(run.championId);
  });

  it('picks a ghost recorded at the same round, never the current run, else null', () => {
    const pool = new GhostPool();
    const run = newRun(7);
    expect(pool.pick(run)).toBeNull();
    pool.add(ghostOf(run, 2));
    expect(pool.pick(run)).toBeNull(); // round 1 has no ghost
    pool.add({ ...ghostOf(run, 1), runId: run.runId! });
    expect(pool.pick(run)).toBeNull(); // own run is excluded
    const others = Array.from({ length: 6 }, () => ghostOf(run, 1));
    pool.add(...others);
    // Six ghosts fill every slot, so a ghost always comes up.
    expect(others.map((o) => o.runId)).toContain(pool.pick(run)?.runId);
  });

  it('fight uses a ghost when the global pool has one and labels it', async () => {
    const { ghosts } = await import('../src/game/ghosts');
    const run = newRun(99, 'lyra');
    // Six ghosts fill every slot of the pool, so a ghost always comes up.
    const gs = Array.from({ length: 6 }, () => ghostOf(newRun(5, 'brakka'), 1, { championId: 'brakka' }));
    ghosts.add(...gs);
    const setup = fight(run);
    expect(setup.enemySource).toBe('ghost');
    expect(gs.map((g) => g.runId)).toContain(setup.ghost?.runId);
    expect(setup.champions[1]).toBe('brakka');
    expect(fight(run, false).enemySource).toBe('bot');
  });

  it('draws from a pool of 6: one ghost shows up about 1 round in 6, repeats allowed but never back to back', () => {
    const pool = new GhostPool();
    const base = newRun(11);
    const solo = ghostOf(base, 1);
    for (let r = 2; r <= 12; r++) solo.rounds[r] = { ...solo.rounds[1], round: r };
    pool.add(solo);
    let ghostFights = 0, runsWithRepeat = 0, backToBack = 0;
    for (let seed = 0; seed < 300; seed++) {
      const run = newRun(seed);
      let met = 0;
      for (let r = 1; r <= 12; r++) {
        run.round = r;
        const g = pool.pick(run);
        if (g) { ghostFights++; met++; }
        if (g && run.history[run.history.length - 1]?.ghost === g.runId) backToBack++;
        run.history.push({ round: r, won: true, enemy: g?.name ?? 'bot', ...(g ? { ghost: g.runId } : {}) });
      }
      if (met >= 2) runsWithRepeat++;
    }
    const share = ghostFights / (300 * 12);
    expect(share).toBeGreaterThan(0.12);
    expect(share).toBeLessThan(0.22);
    expect(runsWithRepeat).toBeGreaterThan(0);
    expect(backToBack).toBe(0);
    // Ten ghosts at a round: only the 6 closest records are in the pool, and no bots.
    const many = new GhostPool();
    const near = Array.from({ length: 6 }, () => ghostOf(base, 1));
    const far = Array.from({ length: 4 }, () => ghostOf(base, 1));
    for (const f of far) f.rounds[1] = { ...f.rounds[1], wins: 9, lives: 1 };
    many.add(...far, ...near);
    for (let seed = 0; seed < 100; seed++) expect(near.map((n) => n.runId)).toContain(many.pick(newRun(seed))?.runId);
  });

  it('drops items that no longer exist and re-places ones that no longer fit', () => {
    const run = newRun(3);
    const stored = structuredClone(run.board);
    stored.items.push({ uid: 99, defId: 'item_that_was_removed', x: 0, y: 0, rot: 0 });
    // Overlap an existing item, as if its shape had grown since the snapshot.
    const first = stored.items[0];
    stored.items.push({ uid: 100, defId: first.defId, x: first.x, y: first.y, rot: first.rot });
    const { board, dropped } = restoreBoard(stored);
    expect(dropped).toContain('item_that_was_removed');
    expect(board.items.some((i) => i.defId === 'item_that_was_removed')).toBe(false);
    for (const it of board.items) expect(canPlaceItem(board, it, it.uid)).toBe(true);
  });

  it('keeps a bag that was moved next to one bought later, and the items on it', () => {
    const { board, dropped } = restoreBoard(MOVED_BAG);
    expect(dropped).toEqual([]);
    expect(board.bags).toHaveLength(3);
    expect(board.items.map((i) => i.defId)).toEqual(['apple']);
    expect(board.items[0]).toMatchObject({ x: 6, y: 0 });
    // A bag that touches nothing is still left out.
    const far = structuredClone(MOVED_BAG);
    far.bags.splice(2, 1);
    expect(restoreBoard(far).dropped).toEqual(['Pouch']);
  });
});

describe('lucky starts (a purple item on round 1 or 2)', () => {
  const withItem = (r: ReturnType<typeof newRun>, round: number, id: string) => {
    const g = ghostOf(r, round);
    g.rounds[String(round)].board.items.push({ uid: 99, defId: id, x: 0, y: 0, rot: 0 });
    return g;
  };

  it('are never opponents; blues and later purples still are', () => {
    const run = newRun(3);
    for (const [round, id, faced] of [
      [1, 'boundless_edge', false], [2, 'boundless_edge', false], [5, 'boundless_edge', true],
      [2, 'giants_belt', false], // an old id that now means the purple Titan's Girdle
    ] as const) {
      const pool = new GhostPool();
      pool.add(withItem(run, round, id));
      expect(pool.matchup({ ...newRun(8), round }).ghosts.length, `${id} r${round}`).toBe(faced ? 1 : 0);
    }
    // A blue isn't a lucky start (on top of a full starting board it can still be over the gear score cap).
    expect(isLuckyStart(withItem(run, 2, 'ga_sword'), 2)).toBe(false);
  });

  it("keep the same run's later rounds in the pool", () => {
    const run = newRun(3);
    const g = withItem(run, 1, 'boundless_edge');
    g.rounds['5'] = { ...structuredClone(g.rounds['1']), round: 5 };
    const pool = new GhostPool();
    pool.add(g);
    expect(pool.matchup({ ...newRun(8), round: 1 }).ghosts).toEqual([]);
    expect(pool.matchup({ ...newRun(8), round: 5 }).ghosts.map((r) => r.runId)).toEqual([g.runId]);
  });

  it('no champion starts with one', () => {
    for (const id of Object.keys(CHAMPIONS)) expect(isLuckyStart(ghostOf(newRun(3, id), 1), 1), id).toBe(false);
  });
});

describe('opponent pool shown in the shop', () => {
  it('lists 6 slots, ghosts first, and the fight draws its opponent from that list', async () => {
    const { ghosts } = await import('../src/game/ghosts');
    const { opponentPool } = await import('../src/game/run');
    for (let seed = 0; seed < 40; seed++) {
      const run = newRun(1000 + seed, 'kesh');
      const pool = opponentPool(run);
      expect(pool).toHaveLength(6);
      const firstBot = pool.findIndex((s) => s.kind === 'bot');
      if (firstBot >= 0) expect(pool.slice(firstBot).every((s) => s.kind === 'bot')).toBe(true);
      // Same run state, same pool.
      expect(opponentPool(run)).toEqual(pool);
      const { slot } = ghosts.matchup(run);
      const setup = fight(run);
      expect(setup.champions[1]).toBe(pool[slot].championId);
      expect(setup.enemySource).toBe(pool[slot].kind);
      // The damage icon in the shop describes the exact board the fight uses.
      const { damageProfile } = await import('../src/sim/damageProfile');
      expect(damageProfile(setup.champions[1], setup.enemyBoard, run.round)).toEqual(pool[slot].damage);
    }
  });
});

describe('player names on ghosts', () => {
  it('saves the chosen name with the run and shows it to opponents', () => {
    const pool = new GhostPool();
    pool.playerName = () => '  Roger  ';
    const run = newRun(7);
    const setup = fight(run, false);
    const before = { wins: run.wins, lives: run.lives };
    applyResult(run, setup);
    pool.record(run, 1, setup.playerBoard, setup.result.winner === 0, before);
    const g = pool.all().find((x) => x.runId === run.runId)!;
    expect(g.playerName).toBe('Roger');
    expect(pool.nameOf(g)).toBe('Roger');
  });

  it('follows a renamed player by id: old runs and daily entries show the current name', async () => {
    const run = newRun(8);
    const g = ghostOf(run, 1, { build: GAME_BUILD, ownerId: 'u1', playerName: 'Old Name' });
    const guest = ghostOf(run, 1, { build: GAME_BUILD, ownerId: 'u2', playerName: 'Guest' });
    const entry = (r: GhostRun) => ({ runId: `d-${r.ownerId}`, ownerId: r.ownerId!, name: r.playerName!, championId: 'brakka', wins: 1, lives: 5, done: true, createdAt: 1 });
    let name = 'New Name';
    const pool = new GhostPool();
    await pool.use({ kind: 'supabase', load: async () => [g, guest], save: async () => {}, names: async () => ({ u1: name }), dailyEntries: async () => [entry(g), entry(guest)] });
    expect(pool.nameOf(g)).toBe('New Name');
    expect(pool.nameOf(guest)).toBe('Guest'); // no account: the name stored with the run
    name = 'Newer Name';
    expect((await pool.dailyEntries('2026-12-22')).map((e) => e.name)).toEqual(['Newer Name', 'Guest']);
  });

  it('falls back to "A player" without a name, and cleans names from other players', () => {
    const run = newRun(8);
    const pool = new GhostPool();
    expect(pool.nameOf(ghostOf(run, 1))).toBe('A player');
    expect(pool.nameOf(ghostOf(run, 1, { playerName: '   ' }))).toBe('A player');
    expect(pool.nameOf(ghostOf(run, 1, { playerName: 'a‮b\nc' + 'x'.repeat(40) }))).toBe('abc' + 'x'.repeat(15));
  });
});

describe('cleanName', () => {
  it('keeps letters, numbers and spaces only, trims, collapses spaces, caps at 18', () => {
    expect(NAME_MAX).toBe(18);
    expect(cleanName('  Big   Rog  ')).toBe('Big Rog');
    expect(cleanName('R0g-er_🐉!é')).toBe('R0ger');
    expect(cleanName('Roger the Bold One Two')).toBe('Roger the Bold One');
    expect(cleanName('🐉🐉')).toBe('');
    expect(cleanName(undefined)).toBe('');
    expect(cleanName('​')).toBe('');
  });
});

describe('name filter', () => {
  const blocked = ['fuck', 'f u c k', 'f.u.c.k', 'fuuuck', 'sh1t', '$h!t', 'a s s', 'Big Ass', '@ss', 'xXfuckXx', 'n1gg3r'];
  const allowed = ['Roger', 'Classy', 'Cucumber', 'Scunthorpe', 'Spicy', 'Peacock', 'Grass', 'Assassin', 'Titan',
    'Cockatoo', 'Happen Is', 'Essex', 'Torpedo', 'Therapist', 'Arsenal', 'Skyscraper', 'Ho Chi', 'Matsushita'];
  it.each(blocked)('blocks %s', (n) => expect(isOffensiveName(n)).toBe(true));
  it.each(allowed)('allows %s', (n) => expect(isOffensiveName(n)).toBe(false));

  it('hides an offensive ghost name behind the fallback, and never records one', () => {
    const run = newRun(9);
    const pool = new GhostPool();
    expect(pool.nameOf(ghostOf(run, 1, { playerName: 'sh1t lord' }))).toBe('A player');
    expect(nameProblem('f u c k')).not.toBeNull();
    expect(nameProblem('Roger')).toBeNull();
    expect(safeName('fuuuck')).toBe('');
  });
});
