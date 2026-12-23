/**
 * Art for the season items (data/seasonItems.ts), in the same layout as itemArt.ts: 100 units per cell in the
 * item's unrotated bounding box, clipped to its real cells. Placeholder drawings until the painted pass reaches them.
 */
const O = '#241a14';
const HI = 'rgba(255,255,255,0.38)';
const NS = 'stroke="none"';
const steel = '#cfd8e3', steelD = '#8796a8', gold = '#f2b631', goldD = '#b8790f';
const wood = '#b57a44', woodD = '#74492a', leatherD = '#6e3c1f', cream = '#f1e4c3';
const wine = '#7a1f3d', wineD = '#4a1026', thorn = '#3f6b34', voidP = '#3a1f63', voidL = '#8b5cf6', rune = '#7dd3fc';

const pts = (p: number[]) => p.join(' ');
const poly = (p: number[], fill: string, extra = '') => `<polygon points="${pts(p)}" fill="${fill}" ${extra}/>`;
const path = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const circ = (cx: number, cy: number, r: number, fill: string, extra = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`;
const rect = (x: number, y: number, w: number, h: number, fill: string, rx = 0, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
const ell = (cx: number, cy: number, rx: number, ry: number, fill: string, extra = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const line = (d: string, color: string, w: number, extra = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" ${extra}/>`;
const rod = (d: string, color: string, w: number) => line(d, O, w + 10) + line(d, color, w);
const spark = (x: number, y: number, r: number, fill = '#fff6c9') =>
  poly([x, y - r, x + r * 0.28, y - r * 0.28, x + r, y, x + r * 0.28, y + r * 0.28, x, y + r, x - r * 0.28, y + r * 0.28, x - r, y, x - r * 0.28, y - r * 0.28], fill, 'stroke-width="3"');
/** A wilted rose head: dark petals curling in. */
const rose = (x: number, y: number, r: number) =>
  circ(x, y, r, wine) + path(`M${x - r * 0.7} ${y} Q${x} ${y - r * 1.1} ${x + r * 0.7} ${y} Q${x} ${y + r * 0.5} ${x - r * 0.7} ${y}Z`, '#a32a52', NS) +
  line(`M${x - r * 0.3} ${y} Q${x} ${y - r * 0.5} ${x + r * 0.3} ${y} Q${x} ${y + r * 0.3} ${x - r * 0.1} ${y + r * 0.05}`, wineD, 3);
/** A straight sword pointing up: tip (x, y0), blade to y1, then guard and grip down to y2. */
const sword = (x: number, y0: number, y1: number, y2: number, bw: number, blade: string, guard: string) =>
  poly([x, y0, x + bw, y0 + bw * 1.6, x + bw, y1, x - bw, y1, x - bw, y0 + bw * 1.6], blade) +
  poly([x, y0 + 8, x + bw * 0.35, y0 + bw * 1.6, x + bw * 0.35, y1 - 4, x, y1 - 4], HI, NS) +
  rect(x - bw * 2.1, y1, bw * 4.2, 14, guard, 6) + rect(x - 8, y1 + 14, 16, y2 - y1 - 30, leatherD, 4) + circ(x, y2 - 10, 11, guard);

export const SEASON_ART: Record<string, string> = {
  withering_charm: // Rare 1x3, HP + Wound (Leech Fang + Garnet Shard): a wilted rose on a cord with a fang hanging under it
    line('M50 8 Q30 50 50 92', leatherD, 6) + line('M50 8 Q70 50 50 92', leatherD, 6) +
    path('M50 150 Q22 150 20 176 Q44 172 50 150Z', thorn) + path('M50 150 Q78 150 80 176 Q56 172 50 150Z', thorn) +
    rose(50, 122, 34) +
    path('M34 180 Q50 168 66 180 Q64 240 50 288 Q38 240 34 180Z', cream) + path('M44 186 Q46 230 50 268', 'none', `stroke="${HI}" stroke-width="5"`) +
    circ(74, 96, 5, '#c0392b', NS) + circ(24, 140, 4, '#c0392b', NS),

  twinward_guard: // Rare 2x2, armor + MR + shorter crowd control (Warded Bracer + Hexward Scarf): a bracer, half steel, half warded cloth
    path('M40 22 H160 L176 178 H24Z', steelD) +
    path('M40 22 H100 V178 H24Z', steel) + path('M100 22 H160 L176 178 H100Z', '#5a3fa6') +
    rect(34, 22, 132, 16, gold, 6) + rect(20, 162, 160, 16, gold, 6) +
    line('M52 60 H88 M48 96 H88 M44 132 H88', '#9aa7b8', 5) +
    path('M138 64 L158 100 L138 136 L118 100Z', 'none', `stroke="${rune}" stroke-width="6"`) + circ(138, 100, 7, rune, NS) +
    path('M46 44 Q52 90 40 150', 'none', `stroke="${HI}" stroke-width="7"`),

  honed_shortsword: // Rare 1x3, AD + armor pen (Whetstone + Wooden Sword): a keen short blade with a sparkle on its edge
    sword(50, 10, 206, 290, 17, steel, goldD) + line('M33 60 L33 200', '#ffffff', 3) + spark(26, 70, 13) + spark(74, 150, 8),

  voidglass_shard: // Rare 1x3, AP + magic pen (Dark Shard + Sparkcaster Wand): a tall splinter of dark glass
    circ(50, 150, 56, 'rgba(139,92,246,0.18)', NS) +
    poly([50, 8, 82, 96, 70, 250, 50, 292, 28, 240, 18, 110], voidP) +
    poly([50, 8, 50, 292, 28, 240, 18, 110], '#2a1650', NS) + poly([50, 8, 82, 96, 50, 130], voidL, NS) +
    line('M50 130 L70 250 M50 130 L18 110 M50 130 V292', '#c4b5fd', 2.5) + spark(66, 60, 10, '#e9d5ff') + spark(30, 200, 7, '#c4b5fd'),

  spellstring_bow: // Rare 1x3, attack speed + mana + empowered attack after a skill (Primer Tome + Hornbow): a slim bow with a glowing rune string and a page charm
    line('M72 30 V270', rune, 5) + line('M72 30 V270', 'rgba(255,255,255,0.6)', 2) +
    rod('M74 28 Q6 150 74 272', wood, 16) + path('M64 44 Q22 150 64 256', 'none', `stroke="${HI}" stroke-width="5"`) +
    rect(20, 128, 26, 44, voidP, 8) + rect(20, 140, 26, 6, gold, 0, NS) + rect(20, 156, 26, 6, gold, 0, NS) +
    circ(74, 28, 9, gold) + circ(74, 272, 9, gold) +
    poly([72, 132, 86, 150, 72, 168, 58, 150], rune, 'stroke-width="3"') + spark(84, 70, 9, '#e0f2fe') + spark(80, 226, 7, '#e0f2fe'),

  gravetoll_cleaver: // Epic ['###','.##','.#.','.#.'], AD + attack speed + HP + Wound (Withering Charm + Twinblades): a heavy cleaver with a hooked beak behind the head, haft down its back
    path('M130 18 H52 Q16 20 12 54 Q44 58 78 84 L130 100Z', steelD) + path('M124 30 H56 Q34 32 28 46', 'none', `stroke="${HI}" stroke-width="7"`) +
    '<g transform="translate(100 0)">' +
    rod('M50 196 V384', wood, 26) + rect(34, 330, 32, 14, goldD, 4) + rect(34, 366, 32, 22, woodD, 6) +
    path('M24 18 H150 Q186 24 186 70 V150 Q150 188 96 184 L24 184Z', steelD) +
    path('M96 184 Q150 188 186 150 V120 Q150 160 90 160Z', steel, NS) + path('M36 30 H140 Q160 34 168 50', 'none', `stroke="${HI}" stroke-width="8"`) +
    circ(152, 52, 12, O) + line('M40 70 Q90 90 60 150', wine, 7) + circ(58, 152, 9, wine, NS) + circ(84, 110, 6, wine, NS) +
    '</g>',

  witherbloom_censer: // Epic ['.#.','.#.','.#.','###','.#.'], AP + HP + Wound (Withering Charm + Wailing Mask): a smoking censer on a long chain
    '<g transform="translate(0 100)">' +
    [-98, -58, -18, 22, 62, 102, 142].map((y) => ell(150, y + 16, 14, 22, 'none', `stroke="${goldD}" stroke-width="8"`)).join('') +
    path('M120 30 Q104 70 124 110 Q108 140 126 176', 'none', `stroke="rgba(196,181,253,0.7)" stroke-width="9"`) +
    path('M184 50 Q196 90 178 126 Q192 150 176 178', 'none', `stroke="rgba(196,181,253,0.5)" stroke-width="7"`) +
    path('M22 232 Q24 204 60 204 H240 Q276 204 278 232 Q270 292 150 296 Q30 292 22 232Z', goldD) +
    path('M40 236 Q46 218 70 218 H230 Q254 218 260 236Z', gold, NS) +
    [70, 110, 150, 190, 230].map((x) => path(`M${x - 12} 262 q12 -22 24 0 q-12 18 -24 0Z`, voidP, 'stroke-width="3"')).join('') +
    path('M118 296 H182 L170 340 H130Z', goldD) + rect(108, 340, 84, 20, gold, 8) + rose(150, 196, 22) + spark(236, 228, 9, '#e9d5ff') +
    '</g>',

  briarwound_plate: // Epic ['###','###','.#.'], armor + HP + thorns + Wound (Withering Charm + Spiked Shield): a breastplate wrapped in briars
    path('M30 30 Q70 16 110 36 Q150 54 190 36 Q230 16 270 30 L286 120 Q280 176 204 196 L190 286 H110 L96 196 Q20 176 14 120Z', steelD) +
    path('M44 44 Q74 34 106 50 Q150 70 194 50 Q226 34 256 44 L268 118 Q262 160 196 178 H104 Q38 160 32 118Z', steel, NS) +
    line('M150 66 V280', steelD, 5) + path('M52 56 Q60 100 50 140', 'none', `stroke="${HI}" stroke-width="9"`) +
    line('M20 150 Q80 90 150 130 Q220 170 282 96', thorn, 10) +
    [[52, 116], [100, 104], [128, 120], [176, 140], [224, 140], [262, 110]].map(([x, y], i) => poly([x - 7, y + (i % 2 ? 8 : -8), x + 7, y + (i % 2 ? 8 : -8), x, y + (i % 2 ? 30 : -30)], thorn)).join('') +
    rose(150, 130, 24) + rect(118, 250, 64, 14, goldD, 5),

  paragon_bulwark: // Epic ['###','###','.#.','.#.'], armor + MR + shorter crowd control (Twinward Guard + Chain Hauberk): a tall kite shield, steel and violet
    path('M18 18 H282 V140 Q282 190 196 196 L150 390 L104 196 Q18 190 18 140Z', goldD) +
    path('M34 34 H150 V372 L116 190 Q34 180 34 136Z', steel, NS) + path('M150 34 H266 V136 Q266 180 184 190 L150 372Z', '#5a3fa6', NS) +
    line('M150 34 V372', gold, 8) + line('M34 100 H266', gold, 8) +
    circ(150, 100, 30, gold) + path('M150 78 L168 100 L150 122 L132 100Z', rune, 'stroke-width="3"') +
    path('M50 48 Q60 90 50 150', 'none', `stroke="${HI}" stroke-width="9"`) + spark(232, 60, 10),

  warlords_gauntlet: // Epic ['##.','###','###'], AD + HP + resists + shorter crowd control (Twinward Guard + War Hammer): a plated fist
    path('M30 110 Q30 20 100 20 H170 Q196 22 196 60 V104 H250 Q286 106 286 150 V230 Q284 284 220 286 H80 Q30 284 30 230Z', steelD) +
    path('M44 112 Q44 36 100 34 H166 Q182 36 182 60 V104 H44Z', steel, NS) +
    line('M90 34 V104 M136 34 V104', steelD, 6) + rect(30, 104, 256, 22, goldD, 6) +
    path('M44 140 H270 V226 Q268 270 218 272 H82 Q44 270 44 226Z', '#7c5cd6', NS) +
    [80, 130, 180, 230].map((x) => circ(x, 150, 8, gold)).join('') +
    path('M157 176 L185 212 L157 248 L129 212Z', 'none', `stroke="${rune}" stroke-width="7"`) + circ(157, 212, 8, rune, NS) +
    path('M56 50 Q62 70 58 96', 'none', `stroke="${HI}" stroke-width="8"`),

  platesplitter_saber: // Epic ['..#','.##','.#.','##.','#..'], AD + HP + armor pen (Honed Shortsword + War Hammer): a heavy curved saber
    path('M270 14 Q292 120 196 210 Q170 250 146 330 L100 318 Q112 230 150 170 Q230 110 270 14Z', steel) +
    path('M264 40 Q270 120 190 196 Q160 240 140 318 L122 314 Q134 240 166 186 Q236 120 264 40Z', HI, NS) +
    line('M250 70 Q246 130 184 196 Q156 244 134 312', wine, 7) +
    path('M72 300 L176 332 L168 356 L64 324Z', goldD) + rod('M106 344 L52 470', leatherD, 20) + circ(46, 478, 14, gold) +
    spark(262, 40, 11) + circ(214, 150, 5, wine, NS) + circ(170, 232, 6, wine, NS),

  voidward_shroud: // Epic ['###','###','#.#'], AP + MR + magic pen (Voidglass Shard + Wraith Cowl): a dark cloak with a void-glass clasp
    path('M40 24 Q150 -6 260 24 L286 190 V286 H206 V200 H94 V286 H14 V190Z', voidP) +
    path('M60 40 Q150 18 240 40 L262 186 H38Z', '#4c2a85', NS) +
    path('M96 30 Q150 90 204 30', '#2a1650') + line('M150 80 V196', '#2a1650', 6) +
    line('M60 120 Q90 150 70 196 M240 120 Q210 150 230 196', voidL, 5) +
    poly([150, 62, 172, 96, 150, 136, 128, 96], voidL) + poly([150, 62, 172, 96, 150, 96], '#c4b5fd', NS) +
    line('M22 230 V280 M278 230 V280', voidL, 5) + spark(222, 60, 9, '#e9d5ff') + spark(66, 70, 7, '#c4b5fd'),

  keenstring_shortbow: // Epic ['##','##','#.','##'], AD + attack speed + armor pen (Honed Shortsword + Hunter's Recurve): a short bow with a steel-tipped arrow on the grip
    line('M176 30 L176 200 M176 300 L176 370', cream, 4) +
    rod('M178 34 Q20 60 34 200 Q20 340 178 366', wood, 22) +
    path('M168 44 Q52 70 50 190', 'none', `stroke="${HI}" stroke-width="7"`) +
    rect(18, 160, 36, 80, leatherD, 10) + rect(18, 176, 36, 8, gold, 0, NS) + rect(18, 216, 36, 8, gold, 0, NS) +
    circ(178, 34, 12, gold) + circ(178, 366, 12, gold) +
    rod('M74 330 L74 96', woodD, 8) + poly([74, 56, 94, 104, 74, 94, 54, 104], steel) + poly([74, 56, 94, 104, 74, 94], HI, NS) +
    poly([62, 330, 74, 300, 86, 330, 86, 352, 74, 338, 62, 352], wine, 'stroke-width="3"') + spark(74, 40, 10),

  voidscript_grimoire: // Epic ['###','###','#..'], AP + mana + magic pen (Voidglass Shard + Runic Codex): a dark tome with a void-glass gem and a ribbon
    rect(44, 176, 26, 112, voidL, 4) + poly([44, 288, 57, 270, 70, 288], voidP, NS) +
    rect(14, 14, 272, 176, voidP, 14) + rect(14, 14, 40, 176, '#2a1650', 10) +
    rect(64, 28, 208, 148, '#4c2a85', 8, NS) + rect(64, 28, 208, 148, 'none', 8, `stroke="${gold}" stroke-width="5"`) +
    [22, 268].map((x) => [22, 168].map((y) => circ(x === 22 ? 76 : 260, y === 22 ? 40 : 164, 8, gold)).join('')).join('') +
    poly([168, 54, 204, 102, 168, 150, 132, 102], voidL) + poly([168, 54, 204, 102, 168, 102], '#c4b5fd', NS) +
    line('M100 70 h28 M100 134 h28 M208 70 h28 M208 134 h28', rune, 5) +
    path('M24 30 V172', 'none', `stroke="${HI}" stroke-width="7"`) + spark(236, 48, 9, '#e9d5ff'),

  threefold_warblade: // Epic ['#.#','###','.#.','.#.','.#.'], AD + attack speed + HP + empowered attack after a skill (Spellstring Bow + Twinblades + War Hammer): three blades on one grip
    rod('M150 214 V478', leatherD, 22) + rect(132, 300, 36, 10, gold, 0, NS) + rect(132, 380, 36, 10, gold, 0, NS) + circ(150, 480, 16, gold) +
    path('M118 196 Q60 150 50 12 Q14 110 44 176 Q70 210 118 214Z', steel) + path('M106 190 Q64 150 54 60', 'none', `stroke="${HI}" stroke-width="7"`) +
    path('M182 196 Q240 150 250 12 Q286 110 256 176 Q230 210 182 214Z', steel) + path('M194 190 Q236 150 246 60', 'none', `stroke="${steelD}" stroke-width="7"`) +
    poly([150, 104, 176, 150, 170, 200, 130, 200, 124, 150], steel) + poly([150, 104, 150, 200, 130, 200, 124, 150], HI, NS) +
    path('M36 196 H264 L250 226 H50Z', goldD) + rect(60, 200, 180, 10, gold, 4, NS) +
    poly([150, 196, 164, 212, 150, 228, 136, 212], rune, 'stroke-width="3"') + spark(250, 30, 10, '#e0f2fe') + spark(50, 30, 10, '#e0f2fe'),

  spellbreaker_shortblade: // Rare 1x4, AD + MR (Wooden Sword + Hexward Scarf): a slim blade etched with warding runes, a scarf knotted at the guard
    sword(50, 10, 292, 392, 16, '#b9c6e4', '#5a3fa6') +
    [70, 120, 170, 220].map((y) => path(`M50 ${y} l10 14 l-10 14 l-10 -14Z`, 'none', `stroke="${rune}" stroke-width="4"`)).join('') +
    path('M30 300 Q8 320 16 360 Q30 340 40 310Z', '#7c5cd6') + path('M70 300 Q92 326 80 372 Q66 344 60 310Z', '#7c5cd6'),

  battle_hymnal: // Rare 2x2, attack speed + mana (Primer Tome + Quill Dagger): a war songbook with a horn on its cover
    rect(22, 18, 156, 164, '#7a1f1f', 12) + rect(22, 18, 26, 164, '#561414', 8) + rect(54, 30, 112, 140, '#a12b2b', 8, NS) +
    path('M70 120 Q70 78 110 70 L150 54 V96 L118 104 Q100 110 100 130 Q100 146 84 146 Q70 144 70 120Z', gold) +
    ell(150, 75, 9, 22, goldD) + line('M64 152 h8 M80 160 h10 M118 150 q14 -6 20 6', cream, 4) +
    [34, 166].map((y) => circ(35, y, 6, gold)).join('') + path('M60 34 H160', 'none', `stroke="${HI}" stroke-width="6"`),

  magebane_edge: // Epic 2x4, AD + MR + low-HP shield (Spellbreaker Shortblade + H.A. Sword): a broad greatsword with a warded core
    circ(100, 170, 90, 'rgba(125,211,252,0.14)', NS) +
    poly([100, 8, 140, 60, 140, 286, 60, 286, 60, 60], '#b9c6e4') + poly([100, 20, 114, 60, 114, 280, 100, 280], HI, NS) +
    line('M100 60 V280', '#5a3fa6', 12) +
    [90, 150, 210].map((y) => path(`M100 ${y} l14 20 l-14 20 l-14 -20Z`, rune, 'stroke-width="3"')).join('') +
    path('M22 286 H178 L164 314 H36Z', '#5a3fa6') + rect(86, 314, 28, 56, leatherD, 5) + circ(100, 380, 15, gold) +
    spark(158, 40, 12) + spark(40, 240, 8, rune),

  dullward_aegis: // Epic ['.##.','####','.##.'], armor + MR + HP + crit defense (Twinward Guard + Troll Hide): a thick round shield of hide over steel
    rect(12, 112, 376, 76, steelD, 16) + rect(24, 124, 60, 52, steel, 8, NS) + rect(316, 124, 60, 52, steel, 8, NS) +
    circ(40, 150, 8, gold) + circ(360, 150, 8, gold) +
    circ(200, 150, 96, steelD) + circ(200, 150, 80, '#6f9450') +
    [[160, 110, 14], [238, 112, 11], [170, 196, 15], [246, 186, 12], [140, 158, 8]].map(([x, y, r]) => circ(x, y, r, '#55783a', NS)).join('') +
    [0, 60, 120, 180, 240, 300].map((a) => circ(200 + Math.cos((a * Math.PI) / 180) * 88, 150 + Math.sin((a * Math.PI) / 180) * 88, 6, gold)).join('') +
    circ(200, 150, 30, steel) + circ(200, 150, 16, goldD) + path('M140 96 Q166 70 204 68', 'none', `stroke="${HI}" stroke-width="9"`),

  warchanters_glaive: // Epic ['.#','##','##','#.','#.','#.'], AD + attack speed + mana (Battle Hymnal + Twinblades): a glaive with a war banner under the blade
    rod('M50 250 V586', wood, 22) + rect(36, 560, 28, 28, goldD, 6) +
    path('M150 12 Q196 130 160 290 L40 290 L40 118 Q98 114 106 98 Q126 58 150 12Z', steel) +
    path('M150 30 Q178 130 150 270 L120 270 Q150 150 140 60Z', HI, NS) + 
    rect(28, 282, 140, 18, gold, 7) +
    path('M62 310 H22 Q10 350 26 392 L44 372 L62 396Z', '#a12b2b') + line('M30 330 h20 M30 350 h16', cream, 4) +
    spark(168, 60, 11) + circ(50, 440, 7, rune, NS) + circ(50, 500, 7, rune, NS),
};
