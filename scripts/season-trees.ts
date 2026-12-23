/**
 * Draws a season's item trees as one phone-width HTML page: a block per new blue (the two whites that make it),
 * then each purple of that season it builds with the other blue.
 *
 *   SEASON=1 OUT=/tmp/tree.html npx vite-node scripts/season-trees.ts
 *
 * Screenshot the page at 760 px wide to get the sheet.
 */
import { writeFileSync } from 'node:fs';
import { SEASON_ITEMS, SEASON_RECIPES, ITEM_BY_ID, ALL_RECIPES, partsOf } from '../src/data';
import { shapeCells } from '../src/game/grid';
import { artSvg } from '../src/art/itemArt';

const SEASON = +(process.env.SEASON ?? 1), OUT = process.env.OUT ?? `season-${SEASON}-trees.html`;
let u = 0;
const art = (id: string, px: number) => { const d = ITEM_BY_ID[id]; return artSvg(id, shapeCells(id, 0), d.w, d.h, px, { uid: `${id}-${u++}`, background: '#2f3a57' }) ?? d.icon; };
const tier = (id: string) => ({ Common: 'w', Rare: 'b', Epic: 'p' } as Record<string, string>)[ITEM_BY_ID[id].rarity];
const tag = (id: string) => { const s = ITEM_BY_ID[id].season; return s === SEASON ? '<i>NEW</i>' : s ? `<i class="old">S${s}</i>` : SEASON_RECIPES.some((r) => r.result === id) ? '<i class="old">NEW PATH</i>' : ''; };
const chip = (id: string, px: number) => `<div class="chip ${tier(id)}"><div class="art">${art(id, px)}</div><div class="nm">${ITEM_BY_ID[id].name}${tag(id)}</div></div>`;
// The newest recipe wins: a season can give an older item a new build path.
const rec = (id: string) => [...ALL_RECIPES].reverse().find((r) => r.result === id && partsOf(r).every((p) => (ITEM_BY_ID[p].season ?? 0) <= SEASON));
const seasonOf = (r: { a: string; b: string; c?: string; result: string }) => Math.max(...[...partsOf(r), r.result].map((id) => ITEM_BY_ID[id].season ?? 0));
// This season's purples, plus older purples this season re-routes through one of its blues.
const purples = SEASON_RECIPES.filter((r) => seasonOf(r) === SEASON && ITEM_BY_ID[r.result].rarity === 'Epic').map((r) => ITEM_BY_ID[r.result]);
// A block per season blue (this season's or an earlier one's) that one of this season's purples is built from.
const blues = SEASON_ITEMS.filter((b) => b.rarity === 'Rare' && (b.season ?? 0) <= SEASON && (b.season === SEASON || purples.some((p) => partsOf(rec(p.id)!).includes(b.id))));
const trees = blues.map((b) => {
  const r = rec(b.id)!;
  const rows = purples.filter((p) => partsOf(rec(p.id)!).includes(b.id)).map((p) => {
    const others = partsOf(rec(p.id)!).filter((x) => x !== b.id);
    const lhs = others.map((other) => { const o = rec(other); return `<div class="part"><span class="plus">+</span><div>${chip(other, others.length > 1 ? 20 : 24)}<div class="sub">${o ? partsOf(o).map((x) => ITEM_BY_ID[x].name).join(' + ') : 'shop only'}</div></div></div>`; }).join('');
    return `<div class="row"><div class="lhs">${lhs}</div><span class="eq">=</span><div class="res">${chip(p.id, 30)}${others.length > 1 ? '<div class="three">3-part recipe</div>' : ''}<p>${p.desc}</p></div></div>`;
  }).join('');
  return `<section><div class="head"><div class="parts">${chip(r.a, 26)}<span class="plus">+</span>${chip(r.b, 26)}<span class="eq">=</span></div>${chip(b.id, 34)}<p>${b.desc}</p></div><div class="builds">${rows ? 'builds into' : 'no purple in this season yet'}</div>${rows}</section>`;
}).join('');
const nb = SEASON_ITEMS.filter((i) => i.season === SEASON && i.rarity === 'Rare').length;
writeFileSync(OUT, `<html><body><style>
body{margin:0;background:#141929;font-family:system-ui,sans-serif;color:#eef;width:760px}
h1{font-size:30px;margin:0;padding:22px 22px 4px}h2{font-size:17px;font-weight:400;color:#9fb0d0;margin:0;padding:0 22px 12px}
.key{padding:0 22px 8px;font-size:15px;color:#cdd6ea}.key b{padding:2px 8px;border-radius:6px;margin-right:6px}
section{background:#1d2438;margin:14px;border-radius:18px;padding:16px}
.head{display:flex;flex-wrap:wrap;align-items:center;gap:10px;border-bottom:2px solid #2c3653;padding-bottom:14px}
.head .parts{display:flex;align-items:center;gap:8px}.head p{flex-basis:100%;margin:2px 0 0;font-size:17px;color:#dfe6f7}
.builds{font-size:14px;letter-spacing:1px;text-transform:uppercase;color:#8fa0c4;margin:12px 0 2px}
.row{display:flex;align-items:center;gap:10px;padding:12px 0;border-top:1px solid #2c3653}.row:first-of-type{border-top:0}
.lhs{width:225px;display:flex;flex-direction:column;gap:8px}.part{display:flex;align-items:center;gap:6px}.three{display:inline-block;margin:6px 0 0;font-size:12px;font-weight:700;background:#f59e0b;color:#231;border-radius:6px;padding:2px 7px}.sub{font-size:13px;color:#8fa0c4;padding:3px 0 0 4px}
.res{flex:1}.res p{margin:6px 0 0;font-size:16px;line-height:1.3;color:#dfe6f7}
.chip{display:inline-flex;align-items:center;gap:8px;border-radius:12px;padding:6px 10px 6px 6px;border:2px solid}
.chip .art{display:flex}.chip .nm{font-size:17px;font-weight:600}.chip i{font-style:normal;font-size:11px;background:#f59e0b;color:#231;border-radius:5px;padding:1px 5px;margin-left:6px;vertical-align:middle}.chip i.old{background:#64748b;color:#fff}
.w{border-color:#9aa3b5;background:#262d42}.b{border-color:#4f8ff7;background:#1c2b4d}.p{border-color:#a56bf5;background:#2a2050}
.plus,.eq{font-size:26px;color:#8fa0c4;font-weight:700}
</style><h1>Season ${SEASON} item trees</h1><h2>${nb} new blues, ${purples.filter((p) => p.season === SEASON).length} new purples. Draft numbers.</h2>
<div class="key"><b class="w" style="border:2px solid #9aa3b5">white</b><b class="b" style="border:2px solid #4f8ff7">blue</b><b class="p" style="border:2px solid #a56bf5">purple</b></div>${trees}</body></html>`);
console.log('wrote', OUT);
