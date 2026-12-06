// Lifesteal audit: `npx vite-node scripts/lifesteal.ts`. For each AD champ, adds one lifesteal item to a bot board
// and compares its win rate vs the same item with lifesteal 0 (and at a lower %). Also reports heal per fight.
import { simulate } from '../src/sim/combat';
import { botBoard } from '../src/game/bot';
import { ITEM_BY_ID } from '../src/data';
import type { Board } from '../src/game/grid';
const N = +(process.env.N ?? 120);
const champs = ['brakka', 'wren', 'varro', 'kesh'];
const foes = ['brakka', 'lyra', 'pebble', 'wren', 'kesh', 'fizzwick', 'varro'];
const ITEM = process.env.ITEM ?? 'crimson_drinker';
const def = ITEM_BY_ID[ITEM] as { stats: { lifesteal: number } };
const base = def.stats.lifesteal;
const withItem = (b: Board): Board => ({ ...b, items: [...b.items, { uid: 999, defId: ITEM, x: 40, y: 40, rot: 0 }] });
const run = (champ: string, round: number, ls: number) => {
  def.stats.lifesteal = ls;
  let w = 0, heal = 0, hp = 0;
  for (let i = 0; i < N; i++) {
    const foe = foes[i % foes.length];
    const a = withItem(botBoard(round, i * 7 + 1, undefined, champ).board);
    const b = botBoard(round, i * 13 + 5, undefined, foe).board;
    const r = simulate({ name: 'a', championId: champ, round, board: a }, { name: 'b', championId: foe, round, board: b }, i);
    if (r.winner === 0) w++;
    heal += r.totals[0].healed.lifesteal;
  }
  def.stats.lifesteal = base;
  return { wr: (100 * w) / N, heal: heal / N };
};
const levels = (process.env.LS ?? `0,${base / 2},${base * 0.75},${base}`).split(',').map(Number);
console.log(`${ITEM} (base ${base * 100}%), N=${N} per cell, vs mixed bots. cells: win% / lifesteal heal per fight`);
for (const round of [5, 8, 11]) for (const c of champs) {
  console.log(`r${round} ${c.padEnd(7)} ` + levels.map((l) => { const x = run(c, round, l); return `${(l * 100).toFixed(0)}%: ${x.wr.toFixed(0)}% / ${x.heal.toFixed(0)}`; }).join('   '));
}
