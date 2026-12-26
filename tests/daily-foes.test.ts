import { beforeEach, describe, expect, it } from 'vitest';
import { FOE_LOCKED_FROM, dailyFor } from '../src/game/daily';
import { DAILY_ROUNDS, FOE_AHEAD_FROM, FOE_AHEAD_UNTIL, FOE_CAP_FROM, FOE_CHAMPION_CAP, FOE_CHAMPION_GAP, FOE_GEAR_FROM, FOE_KILLER_SPANS, FOE_NO_LUCKY_FROM, FOE_ROUND_AHEAD, FOE_WHOLE_FROM, dailyFoe, loadDailyFoes, killerRounds, pickLineup, setDailyLineup } from '../src/game/dailyFoes';
import { dailyRunProblem } from '../src/game/dailyBoard';
import { ghosts, isTooStrong, type GhostRun } from '../src/game/ghosts';
import { fetchFoeRuns } from '../src/game/supabaseStore';
import { START_LIVES, WINS_TO_WIN, applyResult, battleSeed, buy, fight, isOver, newRun, opponentPool, type RunState } from '../src/game/run';
import { priceOf } from '../src/data';
import { simulate } from '../src/sim/combat';

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

function play(run: RunState, skip = 0) {
  for (let i = 0; i < 30 && !isOver(run); i++) {
    for (let k = 0; k < run.shop.length; k++) {
      const id = run.shop[k].defId;
      if (id && (k + i + skip) % 3 !== 0 && run.gold >= priceOf(id)) buy(run, k);
    }
    applyResult(run, fight(run));
  }
}

// A day far enough ahead that every run recorded here finished before it began.
const DAY = '2031-03-01';
const BEFORE = Date.parse(`${DAY}T00:00:00Z`);

/** Finished regular runs, as other players would have left them in the pool. */
function regularRuns(n: number): GhostRun[] {
  const out: GhostRun[] = [];
  for (let i = 0; i < n; i++) {
    const run = newRun(1000 + i, ['brakka', 'lyra', 'wren', 'kesh'][i % 4]);
    play(run, i);
    out.push(structuredClone(ghosts.get(run.runId!)!));
  }
  return out;
}
const runs = regularRuns(8);

describe('daily opponents from the regular pool', () => {
  beforeEach(() => { store.clear(); setDailyLineup(DAY, null); });

  it('matches the run limits', () => {
    expect(DAILY_ROUNDS).toBe(WINS_TO_WIN + START_LIVES - 1);
  });

  it('picks the same lineup on every device, whatever order the runs arrive in', () => {
    const a = pickLineup(DAY, runs);
    const b = pickLineup(DAY, [...runs].reverse());
    expect(a).toEqual(b);
    expect(a['1']).toBeDefined();
    // Another day, another lineup.
    expect(pickLineup('2031-03-02', runs)).not.toEqual(a);
  });

  it('never uses daily runs, unfinished runs or runs finished after the day began', () => {
    const d = dailyFor(DAY);
    const daily = newRun(d.seed, d.championId, { daily: d });
    play(daily);
    const dailyRun = structuredClone(ghosts.get(daily.runId!)!);
    const going = { ...structuredClone(runs[0]), runId: 'going', done: false };
    const late = { ...structuredClone(runs[1]), runId: 'late', updatedAt: BEFORE + 1 };
    // Only these three: nothing qualifies, so every round is the day's bot.
    expect(pickLineup(DAY, [dailyRun, going, late])).toEqual({});
    const lineup = pickLineup(DAY, [...runs, dailyRun, going, late]);
    for (const f of Object.values(lineup)) expect(['going', 'late', dailyRun.runId]).not.toContain(f.runId);
  });

  it('leaves out boards with a purple on round 1 or 2, from FOE_NO_LUCKY_FROM on', () => {
    const lucky = runs.map((r) => {
      const c = { ...structuredClone(r), updatedAt: 0 };
      const { board } = c.rounds['2'];
      // Swapped in for everything else, so the board stays within a round 2 budget.
      board.items = [{ uid: 1, defId: 'spirit_mantle', x: board.bags[0].x, y: board.bags[0].y, rot: 0 }];
      return c;
    });
    // Earlier days keep them: their lineups must not change.
    expect(pickLineup(FOE_CAP_FROM, lucky)['2']).toBeDefined();
    const after = pickLineup(FOE_NO_LUCKY_FROM, lucky);
    expect(after['2']).toBeUndefined();
    expect(after['3']).toBeDefined();
  });

  it('has three killer rounds a day from FOE_GEAR_FROM on, and keeps the strongest boards out of the others (Roger)', () => {
    // Boards that a run could really have by then; the ones with purples are over the cap.
    const base = structuredClone(runs[0]);
    const plain = { ...base.rounds['1'].board, items: [{ uid: 0, defId: 'apple', x: 0, y: 0, rot: 0 as const }] };
    const purples = (k: number) => Array.from({ length: Math.min(4, k >> 1) }, () => ({ uid: 0, defId: 'boundless_edge', x: 0, y: 0, rot: 0 as const }));
    const list = Array.from({ length: 40 }, (_, i): GhostRun => ({
      ...structuredClone(base), runId: `gear-${i}`, championId: ['brakka', 'lyra', 'wren', 'kesh', 'pebble'][i % 5], updatedAt: 1000,
      rounds: Object.fromEntries(Array.from({ length: DAILY_ROUNDS }, (_, k) => [k + 1, {
        round: k + 1, wins: Math.min(k, 5), lives: 5, board: { ...plain, items: i % 2 ? [...plain.items, ...purples(k + 1)] : plain.items },
      }])),
    }));
    const killersMet = new Set<number>();
    for (let d = 1; d <= 20; d++) {
      const day = `2031-03-${String(d).padStart(2, '0')}`;
      const ks = killerRounds(day);
      ks.forEach((k, i) => { expect(k).toBeGreaterThanOrEqual(FOE_KILLER_SPANS[i][0]); expect(k).toBeLessThanOrEqual(FOE_KILLER_SPANS[i][1]); });
      for (const [k, f] of Object.entries(pickLineup(day, list))) {
        const strong = isTooStrong(list.find((r) => r.runId === f.runId)!, +k);
        if (strong) { expect(ks, `${day} r${k}`).toContain(+k); killersMet.add(+k); }
      }
    }
    expect(killersMet.size).toBeGreaterThan(0);
    // Days before the switch keep their old lineups.
    expect(FOE_GEAR_FROM > '2026-12-24').toBe(true);
  });

  it('fields whole boards from FOE_WHOLE_FROM on; earlier days keep the ones they were played with', () => {
    // The pouch was moved to the far side of the satchel bought after it.
    const bag = (defId: string, x: number) => ({ uid: 0, defId, x, y: 0, rot: 0 as const });
    const foe = { runId: 'x', championId: 'brakka', name: 'x', wins: 0, lives: 5, board: { bags: [bag('backpack', 0), bag('pouch', 6), bag('satchel', 4)], items: [bag('apple', 6)] } };
    const foeBags = (day: string) => {
      setDailyLineup(day, { 1: foe });
      const d = dailyFor(day);
      const { enemyBoard } = fight(newRun(d.seed, d.championId, { daily: d }));
      setDailyLineup(day, null);
      return enemyBoard.bags.map((b) => b.defId);
    };
    expect(foeBags(FOE_WHOLE_FROM)).toEqual(['backpack', 'satchel', 'pouch']);
    expect(foeBags('2026-12-23')).toEqual(['backpack', 'satchel']);
  });

  // Dec 16 2026, the one day of later-round foes (FOE_AHEAD_FROM..FOE_AHEAD_UNTIL); runs dated before it.
  const AHEAD = FOE_AHEAD_FROM;
  const old = runs.map((r) => ({ ...r, updatedAt: 0 }));

  it('faced boards from a later round on Dec 16, the nearest earlier one where none reached it', () => {
    const lineup = pickLineup(AHEAD, old);
    const deepest = Math.max(...old.flatMap((r) => Object.keys(r.rounds).map(Number)));
    for (const [k, f] of Object.entries(lineup)) {
      const round = Number(k);
      const want = Math.min(round + FOE_ROUND_AHEAD, deepest);
      // A board from `want` when some run has one, never one from before the daily's own round.
      expect(f.round).toBeGreaterThanOrEqual(round);
      if (old.some((r) => r.rounds[String(want)])) expect(f.round).toBe(want);
      const ids = (b: typeof f.board) => b.items.map((i) => i.defId).sort();
      expect(ids(f.board)).toEqual(ids(old.find((r) => r.runId === f.runId)!.rounds[String(f.round)].board));
    }
    // The last round no run went past still gets an opponent.
    expect(lineup[String(deepest)]?.round).toBe(deepest);
  });

  it('uses same-round boards before Dec 16 and again from Dec 17 (Roger: one round ahead was too hard)', () => {
    const dayBefore = new Date(Date.parse(`${FOE_AHEAD_FROM}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);
    for (const day of [dayBefore, FOE_AHEAD_UNTIL, DAY]) {
      const lineup = pickLineup(day, old);
      expect(Object.keys(lineup).length).toBeGreaterThan(0);
      for (const [k, f] of Object.entries(lineup)) expect(f.round).toBe(Number(k));
    }
  });

  it('fought the later-round board at the daily round (board only, no later-round champion scaling)', () => {
    setDailyLineup(AHEAD, pickLineup(AHEAD, old));
    const d = dailyFor(AHEAD);
    const a = newRun(d.seed, d.championId, { daily: d });
    const setup = fight(a);
    const foe = dailyFoe(AHEAD, 1)!;
    expect(foe.round).toBe(1 + FOE_ROUND_AHEAD);
    const champ = setup.champions[1];
    const sim = simulate({ name: 'You', championId: a.championId, round: 1, board: setup.playerBoard }, { name: 'x', championId: champ, round: 1, board: setup.enemyBoard }, battleSeed(a.seed, 1), setup.startRule);
    expect(setup.result.winner).toBe(sim.winner);
    expect(setup.result.snapshots[0].maxHp).toEqual(sim.snapshots[0].maxHp);
    setDailyLineup(AHEAD, null);
  });

  it('spreads the day over different players before repeating one', () => {
    // Brakka has 8 runs here and at most 4 rounds a day, so none of them comes up twice.
    const brakka = Object.values(pickLineup(DAY, lopsided)).filter((f) => f.championId === 'brakka').map((f) => f.runId);
    expect(brakka.length).toBeGreaterThan(1);
    expect(new Set(brakka).size).toBe(brakka.length);
  });

  // Eight Brakka runs for every one of another champion, all reaching the last round.
  const lopsided: GhostRun[] = ['brakka', 'lyra', 'wren', 'kesh', 'pebble', 'fizzwick', 'varro'].flatMap((championId) =>
    Array.from({ length: championId === 'brakka' ? 8 : 1 }, (_, i) => ({
      ...structuredClone(runs[0]), runId: `${championId}-${i}`, championId, updatedAt: 0,
      rounds: Object.fromEntries(Array.from({ length: DAILY_ROUNDS }, (_, k) => [String(k + 1), { ...structuredClone(runs[0].rounds['1']), round: k + 1 }])),
    })));
  const champsOf = (day: string, list: GhostRun[]) => {
    const l = pickLineup(day, list);
    return Array.from({ length: DAILY_ROUNDS }, (_, k) => l[String(k + 1)]?.championId);
  };

  it('gives no champion more than 4 rounds a day, however lopsided the recorded runs are (Roger: too much Brakka)', () => {
    expect(FOE_CHAMPION_CAP).toBe(4);
    for (let i = 0; i < 20; i++) {
      const day = new Date(Date.parse(FOE_CAP_FROM) + i * 864e5).toISOString().slice(0, 10);
      const champs = champsOf(day, lopsided);
      expect(champs.every(Boolean)).toBe(true);
      for (const id of new Set(champs)) expect(champs.filter((c) => c === id).length).toBeLessThanOrEqual(FOE_CHAMPION_CAP);
    }
  });

  it('spreads a champion\'s rounds out, never two in a row (Roger)', () => {
    for (let i = 0; i < 20; i++) {
      const day = new Date(Date.parse(FOE_CAP_FROM) + i * 864e5).toISOString().slice(0, 10);
      const champs = champsOf(day, lopsided);
      champs.forEach((c, k) => expect(champs.slice(k + 1, k + 1 + FOE_CHAMPION_GAP)).not.toContain(c));
    }
  });

  it('gives champions equal odds, however many runs each has recorded', () => {
    const days = 60;
    const total = new Map<string, number>();
    for (let i = 0; i < days; i++) {
      const day = new Date(Date.parse(FOE_CAP_FROM) + i * 864e5).toISOString().slice(0, 10);
      for (const c of champsOf(day, lopsided)) total.set(c, (total.get(c) ?? 0) + 1);
    }
    // 14 rounds over 7 champions: about 2 a day each, Brakka's 8 runs or not.
    expect(total.size).toBe(7);
    for (const n of total.values()) {
      expect(n / days).toBeGreaterThan(1.4);
      expect(n / days).toBeLessThan(2.6);
    }
  });

  it('draws from champions players still have to unlock from Dec 24, never unreleased ones (Roger)', () => {
    const more = [...lopsided, ...['hektor', 'searra', 'rex', 'burdock', 'tilly', 'sage'].map((championId) => ({ ...structuredClone(lopsided[0]), runId: `${championId}-0`, championId }))];
    const seen = new Set<string>();
    for (let i = 0; i < 20; i++) for (const c of champsOf(new Date(Date.parse(FOE_LOCKED_FROM) + i * 864e5).toISOString().slice(0, 10), more)) seen.add(c);
    expect([...seen].sort()).toEqual(['brakka', 'fizzwick', 'hektor', 'kesh', 'lyra', 'pebble', 'searra', 'varro', 'wren']);
    // Earlier days pick exactly as if those runs weren't there.
    for (const day of ['2026-12-20', '2026-12-23']) expect(pickLineup(day, more)).toEqual(pickLineup(day, lopsided));
    // The day's bots (rounds nobody's board covers) follow the same list. Early rounds only: their boards are quick to simulate.
    const bots = (from: string, n: number) => new Set(Array.from({ length: n }, (_, i) => {
      const day = new Date(Date.parse(from) + i * 864e5).toISOString().slice(0, 10);
      setDailyLineup(day, {});
      const d = dailyFor(day);
      const run = newRun(d.seed, d.championId, { daily: d });
      const champs = [1, 2, 3].map((round) => { run.round = round; return opponentPool(run)[0].championId; });
      setDailyLineup(day, null);
      return champs;
    }).flat());
    expect([...bots(FOE_LOCKED_FROM, 20)].sort()).toEqual([...seen].sort());
    for (const id of ['hektor', 'searra']) expect(bots('2026-12-16', 8)).not.toContain(id);
  });

  it('still fills a round only one champion reached, and counts it toward the cap', () => {
    const short = lopsided.map((r) => (r.championId === 'brakka' ? r : { ...r, rounds: Object.fromEntries(Object.entries(r.rounds).filter(([k]) => Number(k) <= 10)) }));
    const champs = champsOf(DAY, short);
    expect(champs.slice(10)).toEqual(['brakka', 'brakka', 'brakka', 'brakka']);
    expect(champs.slice(0, 10)).not.toContain('brakka');
  });

  it('keeps the old pick for days before the switch, so their leaderboards still replay', () => {
    expect(champsOf('2026-12-22', lopsided).filter((c) => c === 'brakka').length).toBeGreaterThan(FOE_CHAMPION_CAP);
  });

  it('fights the lineup: same board for every player, shown before the fight, and leaderboard replays check out', () => {
    setDailyLineup(DAY, pickLineup(DAY, runs));
    const d = dailyFor(DAY);
    const a = newRun(d.seed, d.championId, { daily: d });
    const b = newRun(d.seed, d.championId, { daily: d });
    expect(opponentPool(a)).toEqual(opponentPool(b));
    const pool = opponentPool(a);
    expect(pool).toHaveLength(1);
    expect(pool[0].kind).toBe('ghost');
    const setup = fight(a);
    expect(setup.enemySource).toBe('ghost');
    expect(setup.ghost?.runId).toBe(dailyFoe(DAY, 1)!.runId);
    expect(setup.enemyBoard).toEqual(pool[0].board);
    expect(setup.champions[1]).toBe(pool[0].championId);
    applyResult(a, setup);
    play(a);
    expect(dailyRunProblem(structuredClone(ghosts.get(a.runId!)!), d)).toBeNull();
    // Rounds the lineup has no one for: the day's bot.
    const sparse = pickLineup(DAY, runs);
    delete sparse['2'];
    setDailyLineup(DAY, sparse);
    const c = newRun(d.seed, d.championId, { daily: d });
    applyResult(c, fight(c));
    expect(opponentPool(c)[0].kind).toBe('bot');
  });

  it('keeps the daily runs it plays out of the normal pool and of later lineups', () => {
    setDailyLineup(DAY, pickLineup(DAY, runs));
    const d = dailyFor(DAY);
    const run = newRun(d.seed, d.championId, { daily: d });
    play(run);
    const normal = newRun(7);
    expect(ghosts.matchup(normal).ghosts.some((r) => r.runId === run.runId)).toBe(false);
    const g = { ...structuredClone(ghosts.get(run.runId!)!), updatedAt: 0 };
    const next = pickLineup('2031-03-02', [...runs, g]);
    expect(Object.values(next).some((f) => f.runId === run.runId)).toBe(false);
  });

  it('fetches the lineup once and keeps it on the device', async () => {
    let calls = 0;
    const orig = ghosts.dailyFoeRuns.bind(ghosts);
    ghosts.dailyFoeRuns = async (before: number) => { calls++; expect(before).toBe(BEFORE); return runs; };
    try {
      const l = await loadDailyFoes(DAY);
      expect(l).toEqual(pickLineup(DAY, runs));
      setDailyLineup(DAY, null);
      // Read back from the device copy, no second fetch.
      expect(await loadDailyFoes(DAY)).toEqual(l);
      expect(calls).toBe(1);
    } finally {
      ghosts.dailyFoeRuns = orig;
    }
  });

  it('leaves days before the switch on bots, so their leaderboards still replay', async () => {
    const orig = ghosts.dailyFoeRuns.bind(ghosts);
    ghosts.dailyFoeRuns = async () => { throw new Error('should not fetch'); };
    try {
      expect(await loadDailyFoes('2026-12-14')).toEqual({});
      expect(dailyFoe('2026-12-14', 1)).toBeUndefined();
    } finally {
      ghosts.dailyFoeRuns = orig;
    }
  });

  it('does not keep a failed fetch (offline): the next try fetches again', async () => {
    const orig = ghosts.dailyFoeRuns.bind(ghosts);
    ghosts.dailyFoeRuns = async () => null;
    try {
      expect(await loadDailyFoes(DAY)).toBeNull();
      expect(dailyFoe(DAY, 1)).toBeUndefined();
    } finally {
      ghosts.dailyFoeRuns = orig;
    }
  });

  it('asks Supabase only for finished regular runs from before the day began', async () => {
    let url = '';
    const f = (async (u: string) => { url = u; return { ok: true, json: async () => [{ run_id: runs[0].runId, owner_id: 'u1', data: { ...runs[0], ownerId: 'someone-else' } }] }; }) as unknown as typeof fetch;
    const got = await fetchFoeRuns({ url: 'https://x.supabase.co', key: 'k' }, BEFORE, 150, ['brakka', 'lyra'], f);
    expect(got).toEqual([{ ...runs[0], ownerId: 'u1' }]);
    expect(url).toContain('data->daily=is.null');
    expect(url).toContain('done=is.true');
    expect(url).toContain('source=eq.player');
    expect(url).toContain(`checked_at=lt.${encodeURIComponent(new Date(BEFORE).toISOString())}`);
    expect(url).toContain('limit=150');
    expect(url).toContain('&champion=in.(brakka,lyra)&');
  });
});
