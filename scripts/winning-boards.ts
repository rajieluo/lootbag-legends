/**
 * Picks the winning boards shown in the build guide popup and writes src/data/winningBoards.json.
 *
 *   npx vite-node scripts/winning-boards.ts                 downloads every run (read-only) and rewrites the file
 *   RUNS=runs.json npx vite-node scripts/winning-boards.ts  uses rows saved earlier
 *   DRY=1 ...                                               prints the picks without writing
 *
 * A candidate is a board a player really won their 10th fight with. Each champion shows PER_CHAMP of them.
 * Round 14 is the last possible round, so those come first; round 13, then 12 (FIRST_ROUND), only fill the places
 * that round 14 leaves open (Roger, Dec 23). Left out: daily runs (their twists change the rules), boards a
 * real run couldn't have, boards with a retired or removed item, and boards that no longer fit in the bags.
 *
 * Item numbers have changed since many of these runs, so each candidate also fights every player board recorded at
 * round 14 under today's rules, both spawn sides. The best one goes first, and the next ones must differ from those
 * already picked, so a champion shows different builds instead of one build three times.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { CHAMPION_LIST, ITEM_BY_ID, isConsumable, migrateId } from '../src/data';
import { ghostRoundProblem } from '../src/game/ghostCheck';
import { restoreBoard } from '../src/game/ghosts';
import { WINS_TO_WIN } from '../src/game/run';
import { canPlaceBag, type Board } from '../src/game/grid';
import { simulate } from '../src/sim/combat';

const PER_CHAMP = 3, FIRST_ROUND = 12, LAST_ROUND = 14, N = +(process.env.N ?? 6);
/** Two boards count as the same build when more than this part of all their big items is in both. */
const SAME_BUILD = 0.6;
/** The same limit when a champion would otherwise show fewer than PER_CHAMP boards. */
const SAME_BUILD_LOOSE = 0.8;
/** A board that wins fewer of its test fights than this today isn't worth copying. */
const MIN_RATE = 0.3;

interface Row { run_id: string; champion: string; created_at: string; data: { daily?: unknown; rounds: Record<string, { wins: number; lives: number; won?: boolean; board: Board }> } }

async function download(): Promise<Row[]> {
  const yml = readFileSync('.github/workflows/deploy.yml', 'utf8');
  const url = process.env.VITE_SUPABASE_URL ?? /https:\/\/[a-z0-9]+\.supabase\.co/.exec(yml)![0];
  const key = process.env.VITE_SUPABASE_KEY ?? /sb_publishable_\w+/.exec(yml)![0];
  const rows: Row[] = [];
  for (let from = 0, page = 200; ; from += page) {
    const res = await fetch(`${url}/rest/v1/ghost_runs?select=run_id,champion,created_at,data&order=created_at.asc&limit=${page}&offset=${from}`, { headers: { apikey: key } });
    if (!res.ok) throw new Error(`ghost_runs: ${res.status} ${await res.text()}`);
    const part = await res.json() as Row[];
    rows.push(...part);
    if (part.length < page) return rows;
  }
}

const isBig = (id: string) => ['Epic', 'Legendary'].includes(ITEM_BY_ID[id]?.rarity ?? '');
const bigItems = (b: Board) => [...new Set(b.items.map((i) => i.defId).filter(isBig))];

/**
 * The board with its bags in an order that can be placed one by one. A bag must touch one that is already there, and
 * a run stores them in the order they were bought, so a bag that was moved later can come before the one it touches.
 */
function sortBags(raw: Board): Board {
  const placed: Board = { bags: [], items: [] };
  let left = [...raw.bags];
  for (let next = left[0]; next; next = left.find((b) => canPlaceBag(placed, b))!) {
    placed.bags.push({ ...next, uid: placed.bags.length + 1 });
    left = left.filter((b) => b !== next);
  }
  return { ...raw, bags: [...placed.bags, ...left] };
}

/** The board as the game would load it today, or null if it isn't one a player could still build. */
function usable(champ: string, round: number, q: Row['data']['rounds'][string]): Board | null {
  if (q.board.items.some((i) => ITEM_BY_ID[migrateId(i.defId)]?.retired)) return null;
  if (ghostRoundProblem(champ, round, q.wins, q.lives, q.board)) return null;
  const { board, dropped } = restoreBoard(sortBags(q.board));
  return dropped.length ? null : board;
}

/** Each big item on the final board and the first round it was fought with, in the order the player got them. */
function order(row: Row, board: Board): { item: string; round: number }[] {
  const rounds = Object.keys(row.data.rounds).map(Number).sort((a, b) => a - b);
  return bigItems(board)
    .map((item) => ({ item, round: rounds.find((r) => row.data.rounds[r].board.items.some((i) => migrateId(i.defId) === item))! }))
    .sort((a, b) => a.round - b.round);
}

const rows = (process.env.RUNS ? JSON.parse(readFileSync(process.env.RUNS, 'utf8')) as Row[] : await download()).filter((r) => !r.data.daily);
const field: { champ: string; board: Board }[] = [];
const candidates = new Map<string, { row: Row; round: number; board: Board; rate: number }[]>();
for (const row of rows) {
  const last = row.data.rounds[LAST_ROUND];
  if (last && !ghostRoundProblem(row.champion, LAST_ROUND, last.wins, last.lives, last.board)) field.push({ champ: row.champion, board: restoreBoard(sortBags(last.board)).board });
  for (const [n, q] of Object.entries(row.data.rounds)) {
    if (+n < FIRST_ROUND || !q.won || q.wins !== WINS_TO_WIN - 1) continue;
    const board = usable(row.champion, +n, q);
    if (board) candidates.set(row.champion, [...(candidates.get(row.champion) ?? []), { row, round: +n, board, rate: 0 }]);
  }
}

/** Every opponent gets the round-14 numbers, and so does the candidate, so boards from different rounds compare fairly. */
function rate(champ: string, board: Board): number {
  let w = 0, n = 0;
  field.forEach((f, k) => {
    for (let i = 0; i < N; i++) {
      const me = { name: 'a', championId: champ, round: LAST_ROUND, board }, foe = { name: 'b', championId: f.champ, round: LAST_ROUND, board: f.board };
      const seed = 1000 * k + i;
      const first = i % 2 === 0;
      if (simulate(first ? me : foe, first ? foe : me, seed).winner === (first ? 0 : 1)) w++;
      n++;
    }
  });
  return w / n;
}

const overlap = (a: Board, b: Board) => {
  const x = bigItems(a), y = bigItems(b);
  return x.filter((i) => y.includes(i)).length / Math.max(1, new Set([...x, ...y]).size);
};

const strip = (p: { defId: string; x: number; y: number; rot: number }) => [p.defId, p.x, p.y, p.rot];
const out: Record<string, unknown[]> = {};
console.log(`${rows.length} runs, ${field.length} player boards at round ${LAST_ROUND}`);
for (const c of CHAMPION_LIST) {
  const all = candidates.get(c.id) ?? [];
  const picks: typeof all = [];
  for (const x of all) x.rate = rate(c.id, x.board);
  all.sort((a, b) => b.round - a.round || b.rate - a.rate);
  for (const same of [SAME_BUILD, SAME_BUILD_LOOSE])
    for (const x of all)
      if (picks.length < PER_CHAMP && !picks.includes(x) && x.rate >= MIN_RATE && picks.every((p) => overlap(p.board, x.board) <= same)) picks.push(x);
  picks.sort((a, b) => b.round - a.round || b.rate - a.rate);
  console.log(`\n${c.id}: ${all.length} usable winners`);
  for (const p of picks)
    console.log(`  r${p.round} ${p.row.created_at.slice(0, 10)} wins ${Math.round(p.rate * 100)}% today: ${order(p.row, p.board).map((o) => `${o.round}:${o.item}`).join(' ')} | ${p.board.items.map((i) => i.defId).filter((i) => !isBig(i) && !isConsumable(i)).join(' ')}`);
  if (picks.length)
    out[c.id] = picks.map((p) => ({
      round: p.round, bags: p.board.bags.map(strip), items: p.board.items.map(strip),
      ...(p.board.upgrades?.length ? { upgrades: p.board.upgrades } : {}),
      order: order(p.row, p.board).map((o) => [o.item, o.round]),
    }));
}
if (!process.env.DRY) {
  // One board per line, so a refresh gives a readable diff.
  const body = Object.entries(out).map(([id, bs]) => `  ${JSON.stringify(id)}: [\n${bs.map((b) => `    ${JSON.stringify(b)}`).join(',\n')}\n  ]`).join(',\n');
  writeFileSync('src/data/winningBoards.json', `{\n${body}\n}\n`);
}
