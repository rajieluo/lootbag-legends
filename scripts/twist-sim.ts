// Daily twist balance (Roger, Dec 16): a greedy auto-player plays daily runs under each twist (same seeds and
// champions) against the day's bots. `N=60 npx vite-node scripts/twist-sim.ts` (ONLY=bags,sale for some). "none" = baseline.
// It never sells for profit or banks gold, so Savings and Full Refund read as +0 here.
import { getDef, priceOf, ITEM_BY_ID } from '../src/data';
import { recipeFor, findSpot, findBagSpot } from '../src/game/grid';
import { BENCH_SIZE, applyResult, buy, combineOnto, fight, isOver, move, newRun, reroll, rerollCost, sell, shopPrice, type RunState } from '../src/game/run';
import { dailyChampions, TWISTS, type TwistId } from '../src/game/daily';
import { RECOMMENDED } from '../src/data/recommended';

const N = +(process.env.N ?? 40);
const DAY = '2027-01-01'; // no lineup stored or fetched: every round is the day's bot
const champs = dailyChampions();

function owned(run: RunState) { return [...run.board.items, ...run.bench.filter((b) => getDef(b.defId).kind === 'item')]; }
function combineAll(run: RunState) {
  for (let again = true; again;) {
    again = false;
    const all = owned(run);
    outer: for (const a of all) for (const b of all) if (a.uid !== b.uid && recipeFor(a.defId, b.defId)) { combineOnto(run, a.uid, b.uid); again = true; break outer; }
  }
}
function placeBench(run: RunState) {
  for (const b of [...run.bench].filter((x) => getDef(x.defId).kind === 'bag')) {
    const s = findBagSpot(run.board, b.defId); if (s) move(run, b.uid, { where: 'board', x: s.x, y: s.y, rot: s.rot });
  }
  // Repack: most expensive items first, the rest into storage.
  const all = owned(run).sort((p, q) => priceOf(q.defId) - priceOf(p.defId));
  for (const it of [...run.board.items]) move(run, it.uid, { where: 'bench' }) || run.bench.length >= BENCH_SIZE;
  const items = [...run.board.items, ...run.bench].filter((x) => getDef(x.defId).kind === 'item');
  // Items that could not go to storage (full) stay put; move what is in storage onto the board.
  for (const it of all) {
    if (!run.bench.some((b) => b.uid === it.uid)) continue;
    const s = findSpot(run.board, it.defId); if (s) move(run, it.uid, { where: 'board', x: s.x, y: s.y, rot: s.rot });
  }
  void items;
}
function wants(run: RunState, id: string): number {
  const d = getDef(id);
  if (d.kind === 'bag') return run.bench.some((b) => getDef(b.defId).kind === 'item') ? 100 : run.round <= 6 ? 3 : 0;
  const rec = [RECOMMENDED[run.championId]?.item].filter(Boolean) as string[];
  let s = priceOf(id);
  if (owned(run).some((o) => recipeFor(o.defId, id))) s += 6;
  if (rec.includes(id)) s += 4;
  if (!findSpot(run.board, id) && run.bench.length >= BENCH_SIZE - 1) s = -1;
  return s;
}
function shopRound(run: RunState) {
  let rerolls = 0;
  for (let step = 0; step < 40; step++) {
    combineAll(run); placeBench(run);
    const offers = run.shop.map((o, i) => ({ i, id: o.defId })).filter((o) => o.id && shopPrice(run, o.id) <= run.gold)
      .map((o) => ({ ...o, s: wants(run, o.id!) })).filter((o) => o.s > 0).sort((a, b) => b.s - a.s);
    if (offers.length) {
      if (run.bench.length >= BENCH_SIZE) { // make room: sell the cheapest stored item
        const cheap = [...run.bench].sort((a, b) => priceOf(a.defId) - priceOf(b.defId))[0];
        if (!cheap || priceOf(cheap.defId) >= priceOf(offers[0].id!) || !sell(run, cheap.uid)) break;
      }
      if (!buy(run, offers[0].i).ok) break;
      continue;
    }
    if (rerolls < 3 && run.gold >= rerollCost(run) + 2 && reroll(run)) { rerolls++; continue; }
    break;
  }
  combineAll(run); placeBench(run);
}
function play(seed: number, champ: string, twist: TwistId | 'none') {
  const run = newRun(seed, champ, { daily: { day: DAY, twist: twist as TwistId } });
  for (let i = 0; i < 20 && !isOver(run); i++) { shopRound(run); applyResult(run, fight(run)); }
  return run.wins;
}
const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };

const list: (TwistId | 'none')[] = ['none', ...(process.env.ONLY ? process.env.ONLY.split(',') as TwistId[] : TWISTS.map((t) => t.id))];
let base = 0;
console.log('twist       avg wins   vs none   10-win %');
for (const t of list) {
  let w = 0, full = 0;
  for (let i = 0; i < N; i++) { const r = play(9000 + i * 7919, champs[i % champs.length], t); w += r; if (r >= 10) full++; }
  const avg = w / N; if (t === 'none') base = avg;
  console.log(`${t.padEnd(10)}  ${avg.toFixed(2).padStart(8)}   ${(avg - base >= 0 ? '+' : '') + (avg - base).toFixed(2).padStart(6)}   ${Math.round(100 * full / N)}%`.padEnd(8));
}
