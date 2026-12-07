// Finished-build matrix (Roger, Dec 6: "3-item Varrie is crazy strong"): every champion gets 2 core Epics + its Legendary
// + 2 defensive Epics (DEF), fights every other one. `N=40 ROUNDS=9,13 npx vite-node scripts/varro-core.ts`
// What-ifs: SET='crimson_drinker.stats.lifesteal=0.08;V.baseAd=3' (item id or V = Varrie, dotted path = JSON value).
import { simulate } from '../src/sim/combat';
import { ITEM_BY_ID, CHAMPIONS } from '../src/data';
const e = process.env, I = ITEM_BY_ID as any, V = CHAMPIONS.varro as any;
for (const kv of (e.SET ?? '').split(';').filter(Boolean)) {
  const [path, val] = kv.split('='); const ks = path.split('.');
  let o: any = ks[0] === 'V' ? V : I[ks[0]];
  for (const k of ks.slice(1, -1)) o = o[k];
  o[ks.at(-1)!] = JSON.parse(val);
}
const DEF = (e.DEF ?? 'spirit_mantle,titans_girdle').split(',');
const CORE: Record<string, string[]> = {
  brakka: ['angels_bargain', 'colossus_maul', 'berserkers_heart'],
  lyra: ['echoing_lantern', 'wizards_overhat', 'starcallers_galaxy'],
  pebble: ['mountainheart_v2', 'colossus_maul', 'worldspine_core'],
  wren: ['boundless_edge', 'galeshot_longbow', 'trappers_snarebow'],
  kesh: ['boundless_orb', 'wizards_overhat', 'nightfall_kris'],
  fizzwick: ['hollowvoid_rod', 'wizards_overhat', 'blast_powder_barrel'],
  varro: (e.VCORE ?? 'crimson_drinker,boundless_edge,hundredfold_scabbard').split(','),
};
const board = (c: string) => ({ bags: [], items: [...CORE[c], ...DEF].map((id, k) => ({ uid: k + 1, defId: id, x: 30 + k * 6, y: 30, rot: 0 as const })) });
const N = +(e.N ?? 40);
const ME = e.ME ?? 'varro';
const champs = (e.ALL ? Object.keys(CORE) : [ME]);
for (const round of (e.ROUNDS ?? '9,13').split(',').map(Number)) {
  for (const me of champs) {
    const row: string[] = []; let all = 0, n = 0, ls = 0; const dmg = { auto: 0, skill: 0, ult: 0 };
    for (const foe of Object.keys(CORE)) {
      if (foe === me) continue;
      let w = 0;
      const ia = { name: 'a', championId: me, round, board: board(me) }, ib = { name: 'b', championId: foe, round, board: board(foe) };
      for (let i = 0; i < N; i++) {
        const r1 = simulate(ia, ib, i), r2 = simulate(ib, ia, i + 99991);
        if (r1.winner === 0) w++; if (r2.winner === 1) w++;
        for (const [r, s] of [[r1, 0], [r2, 1]] as const) { ls += (r.totals[s] as any).healed.lifesteal; for (const k of ['auto', 'skill', 'ult'] as const) dmg[k] += r.totals[s].dealt[k]; }
      }
      all += w; n += 2 * N; row.push(`${foe} ${Math.round((50 * w) / N)}`);
    }
    const t = dmg.auto + dmg.skill + dmg.ult;
    console.log(`r${round} ${me} ${Math.round((100 * all) / n)}% | ${row.join(' ')} | auto/skill/ult ${(100 * dmg.auto / t).toFixed(0)}/${(100 * dmg.skill / t).toFixed(0)}/${(100 * dmg.ult / t).toFixed(0)} | lifesteal/fight ${(ls / n).toFixed(0)}`);
  }
}
