// Lyra buff variants vs every champion by round (Dec 8 2026 sweep): `V=lance N=100 npx vite-node scripts/lyra-buff.ts`. Mutates LYRA in memory only.
import { simulate } from '../src/sim/combat';
import { botBoard } from '../src/game/bot';
import { CHAMPION_LIST, CHAMPIONS } from '../src/data';
const L: any = CHAMPIONS.lyra;
const V = process.env.V ?? 'base';
const variants: Record<string, () => void> = {
  base: () => {},
  hp: () => { L.baseHp = 95; },
  lance: () => { L.skills[0].damage = { ...L.skills[0].damage, base: 25, ap: 0.35 }; },
  star: () => { L.ult.damage = { base: 5, ap: 0.14 }; },
  cd: () => { L.skills[0].cooldown = 7; L.skills[1].cooldown = 8; },
  hplance: () => { L.baseHp = 92; L.skills[0].damage = { ...L.skills[0].damage, ap: 0.3 }; },
};
for (const v of V.split('+')) variants[v]();
const N = +(process.env.N ?? 100);
const others = CHAMPION_LIST.map((c) => c.id).filter((c) => c !== 'lyra');
let tw = 0, tg = 0; const out: string[] = [`${V}: round overall ` + others.join(' ')];
for (const round of (process.env.ROUNDS ?? '1,3,5,7,9,11,13').split(',').map(Number)) {
  let rw = 0, rg = 0, row = '';
  for (const b of others) {
    let w = 0;
    for (let i = 0; i < N; i++) {
      const A = botBoard(round, i * 7 + 1, undefined, 'lyra', i % 2 ? 'opportunistic' : 'focused').board;
      const B = botBoard(round, i * 13 + 5, undefined, b, i % 3 ? 'focused' : 'opportunistic').board;
      const ia = { name: 'a', championId: 'lyra', round, board: A }, ib = { name: 'b', championId: b, round, board: B };
      if (simulate(ia, ib, i).winner === 0) w++;
      if (simulate(ib, ia, i + 99991).winner === 1) w++;
    }
    rw += w; rg += 2 * N; row += ` ${Math.round((100 * w) / (2 * N))}`;
  }
  tw += rw; tg += rg;
  out.push(`r${round} ${Math.round((100 * rw) / rg)}% |${row}`);
}
out.push(`overall ${((100 * tw) / tg).toFixed(1)}%`);
console.log(out.join('\n'));
