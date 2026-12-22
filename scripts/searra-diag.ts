// Searra damage and healing by source over bot fights: `ROUND=9 N=20 npx vite-node scripts/searra-diag.ts`
import { simulate } from '../src/sim/combat';
import { botBoard } from '../src/game/bot';
const e = process.env, N = +(e.N ?? 20), round = +(e.ROUND ?? 9);
const foes = 'brakka,lyra,pebble,wren,kesh,fizzwick,varro,hektor'.split(',');
const dmg: Record<string, number> = {}; let heal = 0, healEvents: Record<string, number> = {}, n = 0, pins = 0, ults = 0;
for (const foe of foes) for (let i = 0; i < N; i++) {
  const A = botBoard(round, i * 7 + 1, undefined, 'searra', i % 2 ? 'opportunistic' : 'focused').board;
  const B = botBoard(round, i * 13 + 5, undefined, foe, 'focused').board;
  const r = simulate({ name: 'a', championId: 'searra', round, board: A }, { name: 'b', championId: foe, round, board: B }, i);
  n++;
  for (const x of r.events) {
    if (x.kind === 'hit' && x.side === 0) { const k = x.skill ?? 'auto'; dmg[k] = (dmg[k] ?? 0) + x.amount - x.blocked; if (k === 'Dragonborn') pins++; }
    if (x.kind === 'ult' && x.side === 0) ults++;
  }
  heal += r.totals[0].healed.abilities + r.totals[0].healed.regen + r.totals[0].healed.lifesteal;
}
const tot = Object.values(dmg).reduce((a, b) => a + b, 0);
console.log(Object.entries(dmg).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round((100 * v) / tot)}%`).join(' | '));
console.log(`heal/fight ${Math.round(heal / n)}  ult hit ${Math.round((100 * pins) / Math.max(1, ults))}% of ${ults} ults`);
