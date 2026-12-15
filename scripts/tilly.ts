// Tilly matchups vs bots of every champion: `N=20 npx vite-node scripts/tilly.ts` (ROUNDS=1,5,..., FOES=a,b).
// Prints her win rate per round and foe, fight length, her damage split (gears, Bolt's Wind-Up lunges, Fetch!, Rattle, Overwind),
// and how often Bolt's parts get picked up. Numbers are placeholders (Roger, Dec 15): use this to tune later.
import { simulate } from '../src/sim/combat';
import { botBoard } from '../src/game/bot';
import { CHAMPION_LIST } from '../src/data';
const e = process.env;
const N = +(e.N ?? 20);
const ROUNDS = (e.ROUNDS ?? '1,3,5,7,9,11,13').split(',').map(Number);
const foes = (e.FOES ?? CHAMPION_LIST.map((c) => c.id).filter((id) => id !== 'tilly').join(',')).split(',');
let grand = 0, gn = 0;
for (const round of ROUNDS) {
  const row: string[] = [];
  let all = 0, dur = 0, fights = 0, parts = 0, bursts = 0;
  const by: Record<string, number> = {};
  for (const foe of foes) {
    let w = 0;
    for (let i = 0; i < N; i++) {
      const A = botBoard(round, i * 7 + 1, undefined, 'tilly', i % 2 ? 'opportunistic' : 'focused').board;
      const B = botBoard(round, i * 13 + 5, undefined, foe, i % 3 ? 'focused' : 'opportunistic').board;
      const ia = { name: 'a', championId: 'tilly', round, board: A }, ib = { name: 'b', championId: foe, round, board: B };
      for (const [r, me] of [[simulate(ia, ib, i), 0], [simulate(ib, ia, i + 99991), 1]] as const) {
        if (r.winner === me) w++;
        dur += r.duration; fights++;
        for (const x of r.events) {
          if (x.kind === 'hit' && x.side === me) by[x.skill ?? 'Gear'] = (by[x.skill ?? 'Gear'] ?? 0) + x.amount - x.blocked;
          if (x.kind === 'bolt' && x.side === me && x.what === 'part') parts++;
          if (x.kind === 'bolt' && x.side === me && x.what === 'burst') bursts++;
        }
      }
    }
    all += w;
    row.push(`${foe} ${Math.round((100 * w) / (2 * N))}`);
  }
  grand += all / (2 * N * foes.length); gn++;
  const tot = Object.values(by).reduce((a, b) => a + b, 0) || 1;
  const split = Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round((100 * v) / tot)}`).join(', ');
  console.log(`r${round} ${Math.round((100 * all) / (2 * N * foes.length))}% | ${row.join(' ')} | ${(dur / fights).toFixed(1)}s | ult ${(bursts / fights).toFixed(1)}/fight, parts ${(parts / Math.max(1, bursts)).toFixed(1)}/ult | ${split}`);
}
console.log(`avg ${Math.round((100 * grand) / gn)}%`);
