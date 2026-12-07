// Searra matchups vs bots of every champion: `N=60 npx vite-node scripts/searra.ts` (ROUNDS=1,3,..., FOES=a,b).
// Also prints how much of the arena is on fire when fights end, and her damage split.
// What-if overrides (no code edits): HP, HPR, AD, BP (burn % max HP/s), BA (burn AP/s), BK (burn % max HP/s per 100 AP), SH (stand heal % max HP/s), CHG (ult charge),
// FB (Fireblast ignite radius), WW (wave width), WD (wave distance), WT (dragon walk trail radius), BR (breath radius), HOB (dragon heal on burn).
import { simulate, FIRE_COLS, FIRE_ROWS } from '../src/sim/combat';
import { botBoard } from '../src/game/bot';
import { CHAMPIONS } from '../src/data';
const S = CHAMPIONS.searra as any;
const e = process.env, num = (k: string) => (e[k] !== undefined ? +e[k]! : undefined);
const set = (k: string, f: (v: number) => void) => { const v = num(k); if (v !== undefined) f(v); };
set('HP', (v) => (S.baseHp = v)); set('HPR', (v) => (S.hpPerRound = v)); set('AD', (v) => (S.baseAd = v));
set('BP', (v) => (S.scorch.pctMaxHp = v)); set('BA', (v) => (S.scorch.ap = v)); set('BK', (v) => (S.scorch.pctPer100Ap = v)); set('SH', (v) => (S.scorch.heal = v));
set('CHG', (v) => (S.ult.charge = v)); set('FB', (v) => (S.skills[0].ignite = v)); set('WW', (v) => (S.skills[1].flameWave.width = v));
set('WD', (v) => (S.skills[1].flameWave.distance = v)); set('WT', (v) => (S.ult.walkTrail = v)); set('BR', (v) => (S.dragonSkills[1].cleave.breath = v));
set('HOB', (v) => (S.ult.healOnBurn = v));
const N = +(e.N ?? 60);
const ROUNDS = (e.ROUNDS ?? '1,3,5,7,9,11,13').split(',').map(Number);
const foes = (e.FOES ?? 'brakka,lyra,pebble,wren,kesh,fizzwick,varro,hektor').split(',');
const CELLS = FIRE_COLS * FIRE_ROWS;
let grand = 0, gn = 0;
for (const round of ROUNDS) {
  const row: string[] = [];
  let all = 0, dur = 0, fights = 0, cov = 0, at10 = 0, n10 = 0, burn = 0, tot = 0, heal = 0, ults = 0;
  for (const foe of foes) {
    let w = 0;
    for (let i = 0; i < N; i++) {
      const A = botBoard(round, i * 7 + 1, undefined, 'searra', i % 2 ? 'opportunistic' : 'focused').board;
      const B = botBoard(round, i * 13 + 5, undefined, foe, i % 3 ? 'focused' : 'opportunistic').board;
      const ia = { name: 'a', championId: 'searra', round, board: A }, ib = { name: 'b', championId: foe, round, board: B };
      for (const [r, me] of [[simulate(ia, ib, i), 0], [simulate(ib, ia, i + 99991), 1]] as const) {
        if (r.winner === me) w++;
        dur += r.duration; fights++;
        const fireEv = r.events.filter((x) => x.kind === 'fire' && x.side === me) as { t: number; cells: number[] }[];
        cov += fireEv.reduce((s, x) => s + x.cells.length, 0) / CELLS;
        if (r.duration >= 10) { at10 += fireEv.filter((x) => x.t <= 10).reduce((s, x) => s + x.cells.length, 0) / CELLS; n10++; }
        for (const x of r.events) if (x.kind === 'hit' && x.side === me) { tot += x.amount - x.blocked; if (x.skill === 'Scorched Earth') burn += x.amount; }
        heal += r.events.filter((x) => x.kind === 'heal' && x.side === me).reduce((s, x: any) => s + x.amount, 0);
        ults += r.events.filter((x) => x.kind === 'ult' && x.side === me).length;
      }
    }
    all += w;
    row.push(`${foe} ${Math.round((100 * w) / (2 * N))}`);
  }
  grand += all / (2 * N * foes.length); gn++;
  console.log(`r${round} ${Math.round((100 * all) / (2 * N * foes.length))}% | ${row.join(' ')} | ${(dur / fights).toFixed(1)}s | fire end ${Math.round((100 * cov) / fights)}% @10s ${Math.round((100 * at10) / Math.max(1, n10))}% | burn ${Math.round((100 * burn) / tot)}% dmg | heal ${Math.round(heal / fights)}/fight | ults ${(ults / fights).toFixed(1)}`);
}
console.log(`avg ${Math.round((100 * grand) / gn)}%`);
