/**
 * Fits the gear score (src/game/gearScore.ts) and writes src/data/gearScore.json.
 *
 *   npx vite-node scripts/gear-score.ts                   downloads the ghost pool (read-only), fits, writes the file (about 6 minutes; the shards below are faster)
 *   RUNS=rows.json ...                                    uses ghost_runs rows saved earlier
 *   SHARD=0/4 OUT=dir ...                                 only plays a quarter of the fights and saves them in dir (run 0/4 to 3/4 side by side)
 *   FIT=dir ...                                           fits from the saved shards
 *   DRY=1 ...                                             prints the check without writing
 *
 * Boards keep one consumable, as ghosts fight. Every board the game could hand out fights K other boards from its round under today's rules; its win rate is
 * what the score should say. Ridge regression then gives points to the champion, each item and the board's gold. The printed check
 * is honest: each player's boards are scored by a fit that never saw that player.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { CHAMPION_LIST, ITEMS, migrateId } from '../src/data';
import { KEEP, KEEPS, goldFeatures, roundPos } from '../src/game/gearScore';
import { dropImpossibleRounds, isCurrentBuild, isGhostRun, isLuckyStart, keepOneConsumable, restoreBoard, type GhostRun } from '../src/game/ghosts';
import type { Board } from '../src/game/grid';
import { simulate } from '../src/sim/combat';

/** As many runs as the game loads (LOAD_LIMIT in supabaseStore.ts). */
const POOL = 400;
const K = +(process.env.K ?? 30);
const ROUNDS = 14;
const RIDGE = 5;

interface Row { created_at: string; owner_id: string | null; data: GhostRun }
interface Entry { owner: string; champ: string; round: number; board: Board; rate: number }

async function download(): Promise<Row[]> {
  const yml = readFileSync('.github/workflows/deploy.yml', 'utf8');
  const url = process.env.VITE_SUPABASE_URL ?? /https:\/\/[a-z0-9]+\.supabase\.co/.exec(yml)![0];
  const key = process.env.VITE_SUPABASE_KEY ?? /sb_publishable_\w+/.exec(yml)![0];
  const rows: Row[] = [];
  for (let from = 0, page = 200; ; from += page) {
    const res = await fetch(`${url}/rest/v1/ghost_runs?select=created_at,owner_id,data&order=created_at.asc&limit=${page}&offset=${from}`, { headers: { apikey: key } });
    if (!res.ok) throw new Error(`ghost_runs: ${res.status} ${await res.text()}`);
    const part = await res.json() as Row[];
    rows.push(...part);
    if (part.length < page) return rows;
  }
}

/** The boards of `shard` (every `shards`-th one) with their win rate against others from the same round. */
function play(rows: Row[], shard: number, shards: number): Entry[] {
  const runs = rows.map((r) => ({ ...r.data, ownerId: r.owner_id }))
    .filter((r) => isGhostRun(r) && !r.daily && isCurrentBuild(r.build))
    .sort((a, b) => b.updatedAt - a.updatedAt).slice(0, POOL);
  const byRound = new Map<number, Entry[]>();
  for (const r of runs) {
    dropImpossibleRounds(r);
    for (const g of Object.values(r.rounds)) {
      if (g.round > ROUNDS || isLuckyStart(r, g.round)) continue;
      const board = keepOneConsumable(restoreBoard(g.board).board);
      if (board.bags.length) byRound.set(g.round, [...(byRound.get(g.round) ?? []), { owner: r.ownerId ?? r.runId, champ: r.championId, round: g.round, board, rate: 0 }]);
    }
  }
  const out: Entry[] = [];
  for (const field of byRound.values()) {
    if (field.length < 2) continue;
    field.forEach((e, i) => {
      if (i % shards !== shard) return;
      let wins = 0;
      for (let j = 0; j < K; j++) {
        const foe = field[(i + 1 + Math.floor((j * (field.length - 1)) / K)) % field.length];
        const me = { name: 'a', championId: e.champ, round: e.round, board: e.board }, them = { name: 'b', championId: foe.champ, round: e.round, board: foe.board };
        const first = j % 2 === 0;
        if (simulate(first ? me : them, first ? them : me, 7919 * j + i).winner === (first ? 0 : 1)) wins++;
      }
      out.push({ ...e, rate: (100 * wins) / K });
    });
  }
  return out;
}

const champs = CHAMPION_LIST.map((c) => c.id), items = ITEMS.map((i) => i.id);
/** One row of the regression: item counts and champion, each also times the round, then gold, then the round itself. */
function features(e: Entry): number[] {
  const pos = roundPos(e.round);
  const count = items.map((id) => e.board.items.filter((p) => migrateId(p.defId) === id).length);
  const champ = champs.map((id) => +(id === e.champ));
  return [...count, ...count.map((v) => v * pos), ...champ, ...champ.map((v) => v * pos), ...goldFeatures(e.board), ...Array.from({ length: ROUNDS }, (_, i) => +(e.round === i + 1))];
}

/** Ridge regression by the normal equations (the per-round starting points aren't held back). */
function fit(X: number[][], y: number[]): number[] {
  const n = X[0].length;
  const A = Array.from({ length: n }, (_, i) => { const r = new Float64Array(n + 1); r[i] = i >= n - ROUNDS ? 1e-3 : RIDGE; return r; });
  X.forEach((x, k) => {
    const nz = x.flatMap((v, i) => (v ? [i] : []));
    for (const i of nz) { for (const j of nz) A[i][j] += x[i] * x[j]; A[i][n] += x[i] * y[k]; }
  });
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / A[c][c];
      if (f) for (let j = c; j <= n; j++) A[r][j] -= f * A[c][j];
    }
  }
  const w = new Array<number>(n).fill(0);
  for (let c = n - 1; c >= 0; c--) {
    let s = A[c][n];
    for (let j = c + 1; j < n; j++) s -= A[c][j] * w[j];
    w[c] = s / A[c][c];
  }
  return w;
}

const dot = (x: number[], w: number[]) => x.reduce((s, v, i) => s + v * w[i], 0);
const quantile = (v: number[], q: number) => [...v].sort((a, b) => a - b)[Math.floor(q * (v.length - 1))];
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
const capsOf = (es: Entry[], score: number[], keep = KEEP) => Array.from({ length: ROUNDS }, (_, i) => {
  const s = score.filter((_, k) => es[k].round === i + 1);
  return s.length ? quantile(s, keep) : Infinity;
});

const rows = async (): Promise<Row[]> => (process.env.RUNS ? JSON.parse(readFileSync(process.env.RUNS, 'utf8')) : download());
if (process.env.SHARD) {
  const [shard, shards] = process.env.SHARD.split('/').map(Number);
  const out = process.env.OUT ?? 'gear-shards';
  mkdirSync(out, { recursive: true });
  writeFileSync(`${out}/${shard}.json`, JSON.stringify(play(await rows(), shard, shards)));
} else {
  const dir = process.env.FIT;
  const es: Entry[] = dir ? readdirSync(dir).sort().flatMap((f) => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8'))) : play(await rows(), 0, 1);
  const X = es.map(features), y = es.map((e) => e.rate);

  // Check: score each fifth of the players with a fit on the others.
  const owners = [...new Set(es.map((e) => e.owner))].sort();
  const held = new Array<number>(es.length);
  for (let f = 0; f < 5; f++) {
    const test = es.map((e) => owners.indexOf(e.owner) % 5 === f);
    const w = fit(X.filter((_, i) => !test[i]), y.filter((_, i) => !test[i]));
    test.forEach((t, i) => { if (t) held[i] = dot(X[i], w); });
  }
  const heldCap = capsOf(es, held);
  const over = es.map((e, i) => held[i] > heldCap[e.round - 1]);
  const insane = (v: number[]) => Math.round((100 * v.filter((r) => r >= 80).length) / v.length);
  console.log(`${es.length} boards, ${owners.length} players. Real win rate: over the cap ${mean(y.filter((_, i) => over[i])).toFixed(0)}%, under it ${mean(y.filter((_, i) => !over[i])).toFixed(0)}%.`);
  console.log(`Boards that win 80% or more: ${insane(y)}% of all, ${insane(y.filter((_, i) => !over[i]))}% of those under the cap.`);

  const w = fit(X, y);
  const r2 = (v: number) => Math.round(v * 100) / 100;
  const n = items.length, c = 2 * n, g = c + 2 * champs.length;
  const pair = (from: number, len: number, i: number): [number, number] => [r2(w[from + i]), r2(w[from + len + i])];
  const seen = new Set(es.flatMap((e) => e.board.items.map((p) => migrateId(p.defId))));
  const out = {
    items: Object.fromEntries(items.flatMap((id, i) => (seen.has(id) ? [[id, pair(0, n, i)]] : []))),
    champions: Object.fromEntries(champs.map((id, i) => [id, pair(c, champs.length, i)])),
    gold: w.slice(g, g + 3).map(r2),
    base: w.slice(g + 3).map(r2),
    caps: KEEPS.map((k) => capsOf(es, X.map((x) => dot(x, w)), k).map(r2)),
  };
  KEEPS.forEach((k, i) => console.log(`cap per round, ${100 * k}% of boards:`, out.caps[i].join(' ')));
  if (!process.env.DRY) writeFileSync('src/data/gearScore.json', `${JSON.stringify(out, null, 1).replace(/\[\s+([^\]]*?)\s+\]/g, (_, s) => `[${s.replace(/\s+/g, ' ')}]`)}\n`);
}
