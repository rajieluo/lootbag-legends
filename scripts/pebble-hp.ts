// Pebble %max-HP damage what-ifs (Roger, Dec 7): `N=60 npx vite-node scripts/pebble-hp.ts`.
// Each variant sets Rockfist / Stonewall / Rock Bounce / Landslide %max HP (and optionally Growth HP per stack),
// then reports Pebble's win rate vs released champions: overall, late (r9+), late with HP builds, fights past fatigue.
import { simulate } from '../src/sim/combat';
import { botBoard } from '../src/game/bot';
import { CHAMPION_LIST, CHAMPIONS } from '../src/data';
import { isReleased } from '../src/data/release';
const N = +(process.env.N ?? 60);
const ROUNDS = (process.env.ROUNDS ?? '1,3,5,7,9,11,13,15').split(',').map(Number);
const HP_BUILD = +(process.env.HP_BUILD ?? 100); // item HP (start-of-fight max HP minus base) that counts as an HP build
const P = CHAMPIONS['pebble'];
type V = { name: string; q: number; w: number; bounce: number; ult: number; growHp?: number; heal?: number };
const VARIANTS: V[] = [
  { name: 'now 3/3/3/5', q: 0.03, w: 0.03, bounce: 0.03, ult: 0.05 },
  { name: 'A 2.5/2.5/2.5/4', q: 0.025, w: 0.025, bounce: 0.025, ult: 0.04 },
  { name: 'B 2/2/2/3', q: 0.02, w: 0.02, bounce: 0.02, ult: 0.03 },
  { name: 'C 1.5/1.5/1.5/2.5', q: 0.015, w: 0.015, bounce: 0.015, ult: 0.025 },
  { name: 'D 2/2/2/3 +Growth 1.5%', q: 0.02, w: 0.02, bounce: 0.02, ult: 0.03, growHp: 0.015 },
  { name: 'E Growth 1.5%', q: 0.03, w: 0.03, bounce: 0.03, ult: 0.05, growHp: 0.015 },
  { name: 'F Growth 1%', q: 0.03, w: 0.03, bounce: 0.03, ult: 0.05, growHp: 0.01 },
  { name: 'G ult heal 5%', q: 0.03, w: 0.03, bounce: 0.03, ult: 0.05, heal: 0.05 },
  { name: 'H ult 3% + Growth 1.5%', q: 0.03, w: 0.03, bounce: 0.03, ult: 0.03, growHp: 0.015 },
  { name: 'I Growth 1% + heal 7%', q: 0.03, w: 0.03, bounce: 0.03, ult: 0.05, growHp: 0.01, heal: 0.07 },
].filter((v) => !process.env.ONLY || process.env.ONLY.split(',').some((o) => v.name.startsWith(o)));
const foes = CHAMPION_LIST.map((c) => c.id).filter((c) => c !== 'pebble' && isReleased(c));
const growHp0 = P.growth!.hp, heal0 = P.ult.healPct!;
for (const v of VARIANTS) {
  P.skills[0].damage!.maxHp = v.q;
  P.skills[1].damage!.maxHp = v.w;
  P.skills[1].rock!.bounceDamage!.maxHp = v.bounce;
  P.ult.damage!.maxHp = v.ult;
  P.growth!.hp = v.growHp ?? growHp0;
  P.ult.healPct = v.heal ?? heal0;
  let w = 0, g = 0, lw = 0, lg = 0, hw = 0, hg = 0, fw = 0, fg = 0, dur = 0;
  const byRound: string[] = [];
  const byFoe: Record<string, [number, number]> = {};
  for (const round of ROUNDS) {
    let rw = 0, rg = 0;
    for (const foe of foes) {
      for (let i = 0; i < N; i++) {
        const A = botBoard(round, i * 7 + 1, undefined, 'pebble', i % 2 ? 'opportunistic' : 'focused').board;
        const B = botBoard(round, i * 13 + 5, undefined, foe, i % 3 ? 'focused' : 'opportunistic').board;
        const ia = { name: 'a', championId: 'pebble', round, board: A }, ib = { name: 'b', championId: foe, round, board: B };
        for (const side of [0, 1] as const) {
          const r = side === 0 ? simulate(ia, ib, i) : simulate(ib, ia, i + 99991);
          const won = r.winner === side ? 1 : 0;
          const itemHp = r.snapshots[0].maxHp[side] - (P.baseHp + P.hpPerRound * (round - 1));
          w += won; g++; rw += won; rg++; dur += r.duration;
          if (round >= 9) {
            lw += won; lg++;
            byFoe[foe] ??= [0, 0]; byFoe[foe][0] += won; byFoe[foe][1]++;
            if (itemHp >= HP_BUILD) { hw += won; hg++; }
          }
          if (r.duration > 30) { fw += won; fg++; }
        }
      }
    }
    byRound.push(`r${round} ${Math.round((100 * rw) / rg)}`);
  }
  const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : '-');
  console.log(`\n${v.name}: overall ${pct(w, g)}  late r9+ ${pct(lw, lg)}  late HP builds (${HP_BUILD}+ item HP, ${pct(hg, lg)} of late fights) ${pct(hw, hg)}  past-fatigue fights ${pct(fg, g)} of all, won ${pct(fw, fg)}  avg ${(dur / g).toFixed(1)}s`);
  console.log('  ' + byRound.join('  '));
  console.log('  late vs ' + Object.entries(byFoe).map(([f, [a, b]]) => `${f} ${pct(a, b)}`).join('  '));
}
