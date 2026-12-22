// The Great Sage vs bots of every champion: `N=40 npx vite-node scripts/sage.ts` (ROUNDS=1,3,..., FOES=a,b).
// Prints his win rate per round and foe, fight length, clones dropped / destroyed per fight, and his damage split.
// What-if overrides (no code edits): HP, HPR, AD, AS, LEN (staff length), CHG (ult charge), CHP (clone HP share),
// CAD (clone staff AD ratio), T (Ruyi Thrust AD ratio), TM (clone thrust share), UD (Thousand Hairs AD ratio per clone).
import { simulate } from '../src/sim/combat';
import { botBoard } from '../src/game/bot';
import { CHAMPIONS, CHAMPION_LIST } from '../src/data';
const S = CHAMPIONS.sage as any;
const e = process.env, num = (k: string) => (e[k] !== undefined ? +e[k]! : undefined);
const set = (k: string, f: (v: number) => void) => { const v = num(k); if (v !== undefined) f(v); };
set('HP', (v) => (S.baseHp = v)); set('HPR', (v) => (S.hpPerRound = v)); set('AD', (v) => (S.baseAd = v));
set('AS', (v) => (S.attackSpeed = v)); set('LEN', (v) => (S.auto.orbit.length = v)); set('CHG', (v) => (S.ult.charge = v));
set('CHP', (v) => (S.skills[1].clone.hp = v)); set('CAD', (v) => (S.skills[1].clone.autoAd = v));
set('T', (v) => (S.skills[0].damage.ad = v)); set('TAN', (v) => (S.auto.orbit.tangent = !!v)); set('CCD', (v) => (S.skills[1].cooldown = v)); set('CC', (v) => (S.skills[1].cost = v)); set('AC', (v) => (S.skills[0].cost = v)); set('MR8', (v) => (S.mana.regen = v)); set('TM', (v) => (S.skills[0].cloneThrust.mult = v)); set('UD', (v) => (S.ult.damage.ad = v));
const N = +(e.N ?? 40);
const ROUNDS = (e.ROUNDS ?? '1,3,5,7,9,11,13').split(',').map(Number);
const foes = (e.FOES ?? CHAMPION_LIST.map((c) => c.id).filter((c) => c !== 'sage').join(',')).split(',');
let grand = 0, gn = 0;
for (const round of ROUNDS) {
  const row: string[] = [];
  let all = 0, dur = 0, fights = 0, drops = 0, broke = 0;
  const src = { auto: 0, skill: 0, ult: 0 };
  for (const foe of foes) {
    let w = 0;
    for (let i = 0; i < N; i++) {
      const A = botBoard(round, i * 7 + 1, undefined, 'sage', i % 2 ? 'opportunistic' : 'focused').board;
      const Bd = botBoard(round, i * 13 + 5, undefined, foe, i % 3 ? 'focused' : 'opportunistic').board;
      const ia = { name: 'a', championId: 'sage', round, board: A }, ib = { name: 'b', championId: foe, round, board: Bd };
      for (const [r, me] of [[simulate(ia, ib, i), 0], [simulate(ib, ia, i + 99991), 1]] as const) {
        if (r.winner === me) w++;
        dur += r.duration; fights++;
        for (const ev of r.events) {
          if (ev.kind === 'clone' && ev.side === me && !ev.temp) drops++;
          if (ev.kind === 'cloneGone' && ev.side === me && ev.broke) broke++;
        }
        const d = r.totals[me].dealt;
        src.auto += d.auto; src.skill += d.skill; src.ult += d.ult;
      }
    }
    all += w;
    row.push(`${foe} ${Math.round((100 * w) / (2 * N))}`);
  }
  grand += all / (2 * N * foes.length); gn++;
  const tot = src.auto + src.skill + src.ult || 1;
  console.log(`r${String(round).padEnd(3)} ${Math.round((100 * all) / (2 * N * foes.length))}%  ${row.join('  ')}  | ${(dur / fights).toFixed(1)}s  clones ${(drops / fights).toFixed(1)} (${(broke / fights).toFixed(1)} destroyed)  auto/skill/ult ${Math.round((100 * src.auto) / tot)}/${Math.round((100 * src.skill) / tot)}/${Math.round((100 * src.ult) / tot)}`);
}
console.log(`overall ${((100 * grand) / gn).toFixed(1)}%`);
