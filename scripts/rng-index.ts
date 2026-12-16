// Win rate + RNG dependence per champion: same two boards fought K times with different seeds.
// rng = mean over board pairs of 4p(1-p): 0 = boards decide, 1 = coin flip. `ME=fizzwick npx vite-node scripts/rng-index.ts`
import { simulate } from '../src/sim/combat';
import { botBoard } from '../src/game/bot';
import { CHAMPION_LIST } from '../src/data';
const P = +(process.env.P ?? 15), K = +(process.env.K ?? 6);
const ME = process.env.ME ?? 'fizzwick';
const others = CHAMPION_LIST.map((c) => c.id).filter((c) => c !== ME && c !== 'hektor');
const out: Record<string, unknown> = { me: ME };
let TW = 0, TG = 0, TR = 0, TP = 0;
for (const round of (process.env.ROUNDS ?? '1,5,9,13').split(',').map(Number)) {
  let w = 0, g = 0, rs = 0, pairs = 0;
  for (const b of others) for (let i = 0; i < P; i++) {
    const A = botBoard(round, i * 7 + 1, undefined, ME, i % 2 ? 'opportunistic' : 'focused').board;
    const B = botBoard(round, i * 13 + 5, undefined, b, i % 3 ? 'focused' : 'opportunistic').board;
    const ia = { name: 'a', championId: ME, round, board: A }, ib = { name: 'b', championId: b, round, board: B };
    let pw = 0;
    for (let k = 0; k < K; k++) {
      if (simulate(ia, ib, i * 1000 + k).winner === 0) pw++;
      if (simulate(ib, ia, i * 1000 + k + 99991).winner === 1) pw++;
    }
    const p = pw / (2 * K);
    w += pw; g += 2 * K; rs += 4 * p * (1 - p); pairs++;
  }
  out['r' + round] = [Math.round((100 * w) / g), +(rs / pairs).toFixed(2)];
  TW += w; TG += g; TR += rs; TP += pairs;
}
out.all = [Math.round((100 * TW) / TG), +(TR / TP).toFixed(2)];
console.log(JSON.stringify(out));
