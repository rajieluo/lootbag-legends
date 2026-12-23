// Damage-type shop odds: `npx vite-node scripts/damage-odds.ts` lists which Rare/Epic items count as physical or magic,
// then the share of item offers that are off-type for each champion's damage type (OFF_TYPE_WEIGHT in run.ts).
import { CHAMPION_LIST, ITEMS, ITEM_BY_ID } from '../src/data';
import { newRun, rollShop, itemDamageType, isOffType, OFF_TYPE_WEIGHT } from '../src/game/run';
for (const t of ['physical', 'magic'] as const)
  console.log(`${t}: ${ITEMS.filter((i) => !i.champion && !i.retired && itemDamageType(i) === t).map((i) => i.name).join(', ')}`);
console.log(`\nOff-type weight ${OFF_TYPE_WEIGHT}. Share of item offers that are off-type, and H.A. Sword / Big Staff share:`);
const N = 6000;
for (const ch of CHAMPION_LIST) {
  const cols: string[] = [];
  for (const round of [5, 8, 11]) {
    const run = newRun(7, ch.id);
    run.round = round;
    let n = 0, off = 0, ha = 0, bs = 0;
    for (let k = 0; k < N; k++) {
      run.rerolls = k;
      for (const o of run.shop) o.locked = false;
      rollShop(run);
      for (const o of run.shop) {
        const d = o.defId && ITEM_BY_ID[o.defId];
        if (!d) continue;
        n++;
        if (isOffType(d, ch.id)) off++;
        if (d.id === 'ga_sword') ha++;
        if (d.id === 'big_staff') bs++;
      }
    }
    const p = (x: number) => `${((100 * x) / n).toFixed(1)}%`;
    cols.push(`r${round} off ${p(off).padStart(5)} HA ${p(ha).padStart(4)} BS ${p(bs).padStart(4)}`);
  }
  console.log(`${ch.id.padEnd(9)} ${(ch.damage ?? 'mixed').padEnd(8)} ${cols.join(' | ')}`);
}
