// Pebble nerf what-ifs (Roger, Dec 15): `V=base N=40 npx vite-node scripts/pebble-nerf.ts` (comma-join variants; ME=<id> rates another champ).
// Prints win rate vs released champions (both spawn sides) by round, late (r9+), late Pebble HP builds (100+ item HP) and per foe.
// Dec 15 base was HP/round 7, Growth AD 3.5%, max 15 stacks: 53.0% overall, 55.9% late, 57.1% HP builds; shipped HP/round 6 + Growth AD 2.5% (Roger kept the 15-stack cap).
import { simulate } from '../src/sim/combat';
import { botBoard } from '../src/game/bot';
import { CHAMPION_LIST, CHAMPIONS } from '../src/data';
import { isReleased } from '../src/data/release';
const N = +(process.env.N ?? 40);
const ME = process.env.ME ?? 'pebble';
const ROUNDS = (process.env.ROUNDS ?? '1,3,5,7,9,11,13,15').split(',').map(Number);
const P = CHAMPIONS['pebble'];
const VARIANTS: Record<string, () => void> = {
  base: () => {},
  pick: () => { P.hpPerRound = 6; P.growth!.ad = 0.025; P.growth!.maxStacks = 12; },
  hp78: () => { P.baseHp = 78; },
  hpr6: () => { P.hpPerRound = 6; },
  ad3: () => { P.growth!.ad = 0.03; },
  ad25: () => { P.growth!.ad = 0.025; },
  max12: () => { P.growth!.maxStacks = 12; },
  ult4: () => { P.ult.stacks = 4; },
  ult3: () => { P.ult.stacks = 3; },
  heal7: () => { P.ult.healPct = 0.07; },
  charge80: () => { P.ult.charge = 80; },
  q2: () => { P.skills[0].damage!.maxHp = 0.02; P.skills[1].damage!.maxHp = 0.02; },
  as1: () => { P.attackSpeed = 1.0; },
  cap: () => { P.growth!.capPerRound = 0.75; },
};
for (const v of (process.env.V ?? 'base').split(',')) VARIANTS[v]();
const foes = CHAMPION_LIST.map((c) => c.id).filter((c) => c !== ME && isReleased(c));
let w = 0, g = 0, lw = 0, lg = 0, hw = 0, hg = 0;
const byRound: string[] = [];
const byFoe: Record<string, [number, number]> = {};
for (const round of ROUNDS) {
  let rw = 0, rg = 0;
  for (const foe of foes) for (let i = 0; i < N; i++) {
    const A = botBoard(round, i * 7 + 1, undefined, ME, i % 2 ? 'opportunistic' : 'focused').board;
    const B = botBoard(round, i * 13 + 5, undefined, foe, i % 3 ? 'focused' : 'opportunistic').board;
    const ia = { name: 'a', championId: ME, round, board: A }, ib = { name: 'b', championId: foe, round, board: B };
    for (const side of [0, 1] as const) {
      const r = side === 0 ? simulate(ia, ib, i) : simulate(ib, ia, i + 99991);
      const won = r.winner === side ? 1 : 0;
      w += won; g++; rw += won; rg++;
      byFoe[foe] ??= [0, 0]; byFoe[foe][0] += won; byFoe[foe][1]++;
      if (round >= 9) {
        lw += won; lg++;
        const itemHp = r.snapshots[0].maxHp[side] - (P.baseHp + P.hpPerRound * (round - 1));
        if (ME === 'pebble' && itemHp >= 100) { hw += won; hg++; }
      }
    }
  }
  byRound.push(`r${round} ${Math.round((100 * rw) / rg)}`);
}
const pct = (a: number, b: number) => `${((100 * a) / b).toFixed(1)}%`;
console.log(`${ME} ${process.env.V ?? 'base'}: overall ${pct(w, g)}  late r9+ ${pct(lw, lg)}  late HP builds ${hg ? pct(hw, hg) : '-'} (${hg} fights)\n  ${byRound.join('  ')}\n  vs ${Object.entries(byFoe).map(([f, [a, b]]) => `${f} ${Math.round((100 * a) / b)}`).join('  ')}`);
