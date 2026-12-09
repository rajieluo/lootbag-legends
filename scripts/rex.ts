// Rex matchups vs bots of every champion: `N=40 npx vite-node scripts/rex.ts` (ROUNDS=1,3,..., FOES=a,b).
// Prints his win rate per round and foe, fight length, how often Demo and Close executes, and his damage split.
// What-if overrides (no code edits): HP, HPR, AD, AS, AR (auto AD ratio), FAR (attack speed share past range), CHG (ult charge),
// SPD (move speed), RNG (attack range), ARM, MR, UB (ult base damage), UC/URR/UE (thrown Common/Rare/Epic bonus).
import { simulate } from '../src/sim/combat';
import { botBoard } from '../src/game/bot';
import { CHAMPIONS } from '../src/data';
const R = CHAMPIONS.rex as any;
const e = process.env, num = (k: string) => (e[k] !== undefined ? +e[k]! : undefined);
const set = (k: string, f: (v: number) => void) => { const v = num(k); if (v !== undefined) f(v); };
set('HP', (v) => (R.baseHp = v)); set('HPR', (v) => (R.hpPerRound = v)); set('AD', (v) => (R.baseAd = v));
set('AS', (v) => (R.attackSpeed = v)); set('AR', (v) => (R.auto.adRatio = v)); set('FAR', (v) => (R.auto.far = v));
set('CHG', (v) => (R.ult.charge = v)); set('SPD', (v) => (R.body.speed = v)); set('RNG', (v) => (R.body.attackRange = v));
set('ARM', (v) => (R.baseArmor = v)); set('MR', (v) => (R.baseMr = v));
set('UB', (v) => (R.ult.damage.base = v)); set('UC', (v) => (R.ult.rarityBonus.Common = v));
set('URR', (v) => (R.ult.rarityBonus.Rare = v)); set('UE', (v) => (R.ult.rarityBonus.Epic = v));
const N = +(e.N ?? 40);
const ROUNDS = (e.ROUNDS ?? '1,3,5,7,9,11,13').split(',').map(Number);
const foes = (e.FOES ?? 'brakka,lyra,pebble,wren,kesh,fizzwick,varro,hektor,searra,burdock').split(',');
let grand = 0, gn = 0;
for (const round of ROUNDS) {
  const row: string[] = [];
  let all = 0, dur = 0, fights = 0, execs = 0, src = { auto: 0, skill: 0, ult: 0 }, coins = 0;
  for (const foe of foes) {
    let w = 0;
    for (let i = 0; i < N; i++) {
      const A = botBoard(round, i * 7 + 1, undefined, 'rex', i % 2 ? 'opportunistic' : 'focused').board;
      const B = botBoard(round, i * 13 + 5, undefined, foe, i % 3 ? 'focused' : 'opportunistic').board;
      coins += A.items.filter((x) => x.defId === 'lucky_coin').length;
      const ia = { name: 'a', championId: 'rex', round, board: A }, ib = { name: 'b', championId: foe, round, board: B };
      for (const [r, me] of [[simulate(ia, ib, i), 0], [simulate(ib, ia, i + 99991), 1]] as const) {
        if (r.winner === me) w++;
        dur += r.duration; fights++;
        if (r.events.some((x) => x.kind === 'execute' && x.side === me)) execs++;
        const d = r.totals[me].dealt;
        src.auto += d.auto; src.skill += d.skill; src.ult += d.ult;
      }
    }
    all += w;
    row.push(`${foe} ${Math.round((100 * w) / (2 * N))}`);
  }
  grand += all / (2 * N * foes.length); gn++;
  const tot = src.auto + src.skill + src.ult || 1;
  console.log(`r${round} ${Math.round((100 * all) / (2 * N * foes.length))}% | ${row.join(' ')} | ${(dur / fights).toFixed(1)}s | exec ${Math.round((100 * execs) / fights)}% | auto ${Math.round((100 * src.auto) / tot)} skill ${Math.round((100 * src.skill) / tot)} ult ${Math.round((100 * src.ult) / tot)} | coins ${(coins / (N * foes.length)).toFixed(1)}`);
}
console.log(`avg ${Math.round((100 * grand) / gn)}%`);
