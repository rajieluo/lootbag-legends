// Fizzwick mine diagnostics vs bots. `npx vite-node scripts/fizz-diag.ts`
import { simulate } from '../src/sim/combat';
import { botBoard } from '../src/game/bot';
const N = +(process.env.N ?? 40);
const foes = ['brakka', 'lyra', 'pebble', 'wren', 'kesh', 'varro'];
for (const round of (process.env.ROUNDS ?? '1,5,9,13').split(',').map(Number)) {
  const s = { f: 0, w: 0, dur: 0, placed: 0, boom: 0, pop: 0, big: 0, bigHit: 0, left: 0, ults: 0, firstBoom: 0, nFirst: 0, tarBoom: 0, ddealt: 0, dtaken: 0 };
  const byBoom: Record<string, [number, number]> = {};
  for (const foe of foes) for (let i = 0; i < N; i++) {
    const A = botBoard(round, i * 7 + 1, undefined, 'fizzwick', i % 2 ? 'opportunistic' : 'focused').board;
    const B = botBoard(round, i * 13 + 5, undefined, foe, i % 3 ? 'focused' : 'opportunistic').board;
    const ia = { name: 'a', championId: 'fizzwick', round, board: A }, ib = { name: 'b', championId: foe, round, board: B };
    for (const side of [0, 1] as const) {
      const r = side === 0 ? simulate(ia, ib, i) : simulate(ib, ia, i + 99991);
      const me = side;
      const ev = r.events as any[];
      const live = new Set<number>();
      let boom = 0, first = -1;
      for (const e of ev) {
        if (e.side !== me) continue;
        if (e.kind === 'mine' && e.look === 'mine') { s.placed++; live.add(e.id); }
        if (e.kind === 'mineGone' && e.look === 'mine') {
          live.delete(e.id);
          if (e.how === 'boom') { boom++; if (first < 0) first = e.t; }
          else if (e.how === 'pop') s.pop++; else s.big++;
        }
        if (e.kind === 'mineGone' && e.look === 'tar' && e.how === 'boom') s.tarBoom++;
        if (e.kind === 'ult') s.ults++;
        if (e.kind === 'hit' && e.skill === 'Big Boom') s.bigHit++;
      }
      s.left += live.size; s.boom += boom; s.f++; s.dur += r.duration;
      if (first >= 0) { s.firstBoom += first; s.nFirst++; }
      const won = r.winner === me; if (won) s.w++;
      const k = boom >= 6 ? '6+' : String(boom);
      byBoom[k] ??= [0, 0]; byBoom[k][0]++; if (won) byBoom[k][1]++;
    }
  }
  const per = (x: number) => (x / s.f).toFixed(1);
  console.log(`r${round} win ${Math.round(100 * s.w / s.f)}% dur ${per(s.dur)}s | mines placed ${per(s.placed)} stepped ${per(s.boom)} popped ${per(s.pop)} ult-blown ${per(s.big)} (hit ${per(s.bigHit)}) unused-at-end ${per(s.left)} | ults ${per(s.ults)} tar stepped ${per(s.tarBoom)} | first step ${(s.firstBoom / s.nFirst).toFixed(1)}s (${Math.round(100 * s.nFirst / s.f)}% fights)`);
  console.log('   win% by mines stepped: ' + Object.keys(byBoom).sort().map((k) => `${k}:${Math.round(100 * byBoom[k][1] / byBoom[k][0])}% (n${byBoom[k][0]})`).join('  '));
}
