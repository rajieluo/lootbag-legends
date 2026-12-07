// Ogre's Sash HP what-ifs, with every item built from it shifted by the same amount (Roger's rule):
// `npx vite-node scripts/sash-sim.ts`. Value = win-rate gain from adding the item at round 7 (vs a 130% gold bot),
// ratio = gain / target from scripts/balance.ts (1.0 = on target).
import { simulate } from '../src/sim/combat';
import { botBoard } from '../src/game/bot';
import { ITEM_BY_ID, priceOf } from '../src/data';
import { cellCount, type Board } from '../src/game/grid';
const N = +(process.env.N ?? 300), round = +(process.env.ROUND ?? 7);
const CHAMPS = (process.env.CHAMPS ?? 'brakka,lyra,pebble').split(',');
const ITEMS = ['ogre_sash', 'sorrowveil', 'colossus_maul', 'mountainheart'];
const CUTS = (process.env.CUTS ?? '0,10,15').split(',').map(Number);
const base = Object.fromEntries(ITEMS.map((id) => [id, ITEM_BY_ID[id].stats!.hp!]));
const TIER: Record<string, number> = { Common: 1, Rare: 1.1, Epic: 1.3, Legendary: 1.4 };
const target = (id: string) => priceOf(id) * 1.1 * (1 + 0.1 * (cellCount(id) - 1)) * TIER[ITEM_BY_ID[id].rarity];
for (const ch of CHAMPS) {
  console.log(`\n${ch} r${round}  (HP shown is the item's HP; ratio 1.00 = on target)`);
  for (const id of ITEMS) {
    if (ch === 'pebble' ? false : false) continue;
    let line = id.padEnd(14);
    for (const cut of CUTS) {
      for (const i of ITEMS) ITEM_BY_ID[i].stats!.hp = base[i] - cut;
      let wT = 0, wC = 0;
      for (let i = 0; i < N; i++) {
        const b = botBoard(round, 20000 + i, undefined, ch).board;
        const enemy = botBoard(round, 30000 + i, 1.3, ch).board;
        const f = (bd: Board) => simulate({ name: 'a', championId: ch, round, board: bd }, { name: 'b', championId: ch, round, board: enemy }, i).winner === 0;
        if (f({ bags: b.bags, items: [...b.items, { uid: 900, defId: id, x: 40, y: 40, rot: 0 }] })) wT++;
        if (f(b)) wC++;
      }
      const g = ((wT - wC) / N) * 100;
      line += `  ${String(base[id] - cut).padStart(3)} HP: ${(g / target(id)).toFixed(2)}`;
    }
    console.log(line);
  }
}
for (const i of ITEMS) ITEM_BY_ID[i].stats!.hp = base[i];
