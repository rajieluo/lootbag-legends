// Try Fizzwick options: FZ='{"homing":40}' HP=120 BLAST=9999 MINE=8,0.15 npx vite-node scripts/fizz-opt.ts
import { simulate } from '../src/sim/combat';
import { botBoard } from '../src/game/bot';
import { CHAMPIONS } from '../src/data';
(globalThis as any).__FZ = JSON.parse(process.env.FZ ?? '{}');
const fz = CHAMPIONS.fizzwick as any;
if (process.env.HP) fz.baseHp = +process.env.HP;
if (process.env.ARMOR) { fz.baseArmor += +process.env.ARMOR; fz.baseMr += +process.env.ARMOR; }
if (process.env.BLAST) fz.ult.blast = +process.env.BLAST;
if (process.env.CHARGE) fz.ult.charge = +process.env.CHARGE;
if (process.env.RESEED) fz.ult.reseed = +process.env.RESEED;
if (process.env.MINE) { const [b, ap] = process.env.MINE.split(',').map(Number); fz.skills[0].damage.base = b; fz.skills[0].damage.ap = ap; }
if (process.env.MINECD) fz.skills[0].cooldown = +process.env.MINECD;
if (process.env.MANA) fz.mana.start = +process.env.MANA;
if (process.env.ARM) for (const s of fz.skills) s.trap.arm = +process.env.ARM;
if (process.env.AMP) fz.skills[1].mineAmp = +process.env.AMP;
if (process.env.BURN) { const [pc, d] = process.env.BURN.split(',').map(Number); fz.skills[1].tarBurn = pc ? { pctMaxHp: pc, duration: d } : undefined; }
if (process.env.RADIUS) fz.skills[0].trap.radius = +process.env.RADIUS;
const P = +(process.env.P ?? 12), K = +(process.env.K ?? 4);
const foes = ['brakka', 'lyra', 'pebble', 'wren', 'kesh', 'varro'];
const parts: string[] = [];
let TW = 0, TG = 0, TR = 0, TP = 0, low = 0, steps = 0, first = 0, nf = 0;
for (const round of (process.env.ROUNDS ?? '1,5,9,13').split(',').map(Number)) {
  let w = 0, g = 0;
  for (const b of foes) for (let i = 0; i < P; i++) {
    const A = botBoard(round, i * 7 + 1, undefined, 'fizzwick', i % 2 ? 'opportunistic' : 'focused').board;
    const B = botBoard(round, i * 13 + 5, undefined, b, i % 3 ? 'focused' : 'opportunistic').board;
    const ia = { name: 'a', championId: 'fizzwick', round, board: A }, ib = { name: 'b', championId: b, round, board: B };
    let pw = 0;
    for (let k = 0; k < K; k++) for (const side of [0, 1] as const) {
      const r = side === 0 ? simulate(ia, ib, i * 1000 + k) : simulate(ib, ia, i * 1000 + k + 99991);
      if (r.winner === side) pw++;
      let st = 0, f0 = -1;
      for (const e of r.events as any[]) if (e.side === side && e.kind === 'mineGone' && e.look === 'mine' && e.how === 'boom') { st++; if (f0 < 0) f0 = e.t; }
      steps += st; if (st <= 2) low++; if (f0 >= 0) { first += f0; nf++; }
    }
    const p = pw / (2 * K);
    w += pw; g += 2 * K; TR += 4 * p * (1 - p); TP++;
  }
  parts.push(`r${round} ${Math.round((100 * w) / g)}%`);
  TW += w; TG += g;
}
console.log(`${process.argv.slice(2).join(' ') || process.env.LABEL || 'base'}: overall ${((100 * TW) / TG).toFixed(0)}% | ${parts.join(' ')} | rng ${(TR / TP).toFixed(2)} | steps ${(steps / TG).toFixed(1)}, <=2 steps ${Math.round(100 * low / TG)}% | first step ${(first / nf).toFixed(1)}s`);
