// Starcaller's Galaxy creep speed sweep: Lyra (bot board + Galaxy) vs every champion's bot board.
// `CREEP=0,30,60 N=100 npx vite-node scripts/galaxy-creep.ts`
import { simulate } from '../src/sim/combat';
import { botBoard } from '../src/game/bot';
import { CHAMPION_LIST, ITEM_BY_ID } from '../src/data';
const N = +(process.env.N ?? 100);
const ROUNDS = (process.env.ROUNDS ?? '9,11,13').split(',').map(Number);
const others = CHAMPION_LIST.map((c) => c.id).filter((c) => c !== 'lyra');
const st = ITEM_BY_ID.starcallers_galaxy.starTrap!;
for (const creep of (process.env.CREEP ?? '0,30').split(',').map(Number)) {
  st.creep = creep;
  let tw = 0, tg = 0, hits = 0, ults = 0;
  const rows: string[] = [];
  for (const round of ROUNDS) {
    let rw = 0, rg = 0;
    for (const b of others) {
      for (let i = 0; i < N; i++) {
        const A = botBoard(round, i * 7 + 1, undefined, 'lyra', i % 2 ? 'opportunistic' : 'focused').board;
        if (!A.items.some((x) => x.defId === 'starcallers_galaxy')) A.items.push({ uid: 9999, defId: 'starcallers_galaxy', x: 40, y: 40, rot: 0 });
        const B = botBoard(round, i * 13 + 5, undefined, b, i % 3 ? 'focused' : 'opportunistic').board;
        const ia = { name: 'a', championId: 'lyra', round, board: A }, ib = { name: 'b', championId: b, round, board: B };
        for (const [r, me] of [[simulate(ia, ib, i), 0], [simulate(ib, ia, i + 99991), 1]] as const) {
          if (r.winner === me) rw++;
          ults += r.events.filter((e) => e.kind === 'ult' && e.side === me).length;
          hits += r.events.filter((e) => e.kind === 'hit' && e.side === me && e.skill === 'Starfall').length;
        }
        rg += 2;
      }
    }
    tw += rw; tg += rg; rows.push(`r${round} ${Math.round((100 * rw) / rg)}%`);
  }
  console.log(`creep ${creep}: ${rows.join('  ')}  overall ${((100 * tw) / tg).toFixed(1)}%  star hits per Starfall ${(hits / Math.max(1, ults)).toFixed(1)}/10`);
}
