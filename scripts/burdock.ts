// Burdock vs bots of every champion: `N=40 npx vite-node scripts/burdock.ts` (ROUNDS=1,3,..., FOES=a,b).
// Prints his win rate per round and foe, fight length, plants grown on his board, and his damage split.
// What-if overrides (no code edits): HP, HPR, AD, AS, CHG (ult charge), RNG (attack range), ARM, MR,
// L / F (Leechvine / Flytrap AD ratio), LB / FB (their base damage), PL (multiplier on every plant number).
import { simulate } from '../src/sim/combat';
import { botBoard } from '../src/game/bot';
import { CHAMPIONS, CHAMPION_LIST, ITEM_BY_ID } from '../src/data';
const B = CHAMPIONS.burdock as any;
const e = process.env, num = (k: string) => (e[k] !== undefined ? +e[k]! : undefined);
const set = (k: string, f: (v: number) => void) => { const v = num(k); if (v !== undefined) f(v); };
set('HP', (v) => (B.baseHp = v)); set('HPR', (v) => (B.hpPerRound = v)); set('AD', (v) => (B.baseAd = v));
set('AS', (v) => (B.attackSpeed = v)); set('CHG', (v) => (B.ult.charge = v));
set('RNG', (v) => (B.body.attackRange = v)); set('ARM', (v) => (B.baseArmor = v)); set('MR', (v) => (B.baseMr = v));
set('L', (v) => (B.skills[0].damage.ad = v)); set('LB', (v) => (B.skills[0].damage.base = v)); set('FB', (v) => (B.skills[1].damage.base = v)); set('F', (v) => (B.skills[1].damage.ad = v));
// PL: multiplier on every plant number (passive stats, thorn and spore damage, active amounts).
const PL = num('PL');
if (PL !== undefined)
  for (const d of Object.values(ITEM_BY_ID) as any[]) {
    if (!d.plant) continue;
    for (const k of Object.keys(d.stats ?? {})) d.stats[k] *= PL;
    for (const part of [d.plant.thorn, d.plant.spore, d.plant.active]) if (part) for (const k of ['base', 'ad', 'maxHp']) if (part[k]) part[k] *= PL;
  }
const N = +(e.N ?? 40);
const ROUNDS = (e.ROUNDS ?? '1,3,5,7,9,11,13').split(',').map(Number);
const foes = (e.FOES ?? CHAMPION_LIST.map((c) => c.id).filter((c) => c !== 'burdock').join(',')).split(',');
let grand = 0, gn = 0;
for (const round of ROUNDS) {
  const row: string[] = [];
  let all = 0, dur = 0, fights = 0, plants = 0, boards = 0;
  const src = { auto: 0, skill: 0, ult: 0 };
  for (const foe of foes) {
    let w = 0;
    for (let i = 0; i < N; i++) {
      const A = botBoard(round, i * 7 + 1, undefined, 'burdock', i % 2 ? 'opportunistic' : 'focused').board;
      const Bd = botBoard(round, i * 13 + 5, undefined, foe, i % 3 ? 'focused' : 'opportunistic').board;
      plants += A.items.filter((x) => ITEM_BY_ID[x.defId]?.plant).length; boards++;
      const ia = { name: 'a', championId: 'burdock', round, board: A }, ib = { name: 'b', championId: foe, round, board: Bd };
      for (const [r, me] of [[simulate(ia, ib, i), 0], [simulate(ib, ia, i + 99991), 1]] as const) {
        if (r.winner === me) w++;
        dur += r.duration; fights++;
        const d = r.totals[me].dealt;
        src.auto += d.auto; src.skill += d.skill; src.ult += d.ult;
      }
    }
    all += w;
    row.push(`${foe} ${Math.round((100 * w) / (2 * N))}`);
  }
  grand += all / (2 * N * foes.length); gn++;
  const tot = src.auto + src.skill + src.ult || 1;
  console.log(`r${String(round).padEnd(3)} ${Math.round((100 * all) / (2 * N * foes.length))}%  ${row.join('  ')}  | ${(dur / fights).toFixed(1)}s  plants ${(plants / boards).toFixed(1)}  auto/skill/ult ${Math.round((100 * src.auto) / tot)}/${Math.round((100 * src.skill) / tot)}/${Math.round((100 * src.ult) / tot)}`);
}
console.log(`overall ${((100 * grand) / gn).toFixed(1)}%`);
