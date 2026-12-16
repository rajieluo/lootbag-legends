/**
 * Burdock's seeds, sprouts and plants (Roger, Dec 8): 1x1 item art in the same flat style as itemArt.ts
 * (100 x 100 units, the caller adds the dark ink outline). A seed and a sprout are tinted with their plant's colour,
 * so the three stages read as one family in the bag.
 */
const NS = 'stroke="none"';
const HI = 'rgba(255,255,255,0.4)';
const path = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const circ = (cx: number, cy: number, r: number, fill: string, extra = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`;
const ell = (cx: number, cy: number, rx: number, ry: number, fill: string, extra = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const line = (d: string, color: string, w: number) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
const leafG = '#4caf50', leafD = '#2f7d3a', soil = '#6b4226', soilD = '#4a2c17';
/** A leaf from (x, y) pointing along angle `a` (degrees), `len` long. */
const leaf = (x: number, y: number, a: number, len: number, fill = leafG) =>
  `<g transform="translate(${x} ${y}) rotate(${a})">${path(`M0 0 Q${len * 0.5} ${-len * 0.42} ${len} 0 Q${len * 0.5} ${len * 0.42} 0 0Z`, fill)}${line(`M2 0 L${len * 0.8} 0`, leafD, 2)}</g>`;
/** A mound of soil along the bottom of the cell. */
const mound = path('M10 92 Q14 70 50 68 Q86 70 90 92Z', soil) + path('M24 84 Q50 76 76 84', 'none', `stroke="${soilD}" stroke-width="3"`);

/** The plant's main colour: tints its seed and its sprout. */
export const PLANT_TINT: Record<string, string> = {
  thornbush: '#65a30d', barkroot: '#a16207', sunpetal: '#facc15', sporecap: '#a855f7', ironwood: '#94a3b8',
  snarevine: '#22c55e', bloodrose: '#e11d48', elderoak: '#15803d', mirror_orchid: '#67e8f9', worldtree: '#fbbf24',
};

const seed = (tint: string) =>
  ell(50, 86, 30, 7, 'rgba(0,0,0,0.25)', NS) +
  path('M50 14 Q82 40 70 70 Q50 92 30 70 Q18 40 50 14Z', tint) +
  path('M50 14 Q66 44 50 84 Q34 44 50 14Z', 'rgba(0,0,0,0.18)', NS) +
  path('M36 44 Q38 30 46 24', 'none', `stroke="${HI}" stroke-width="5"`);

const sprout = (tint: string) =>
  mound +
  line('M50 72 Q48 54 52 38', leafD, 6) +
  leaf(52, 40, -150, 30) + leaf(52, 40, -30, 30) +
  circ(52, 32, 9, tint) + circ(49, 29, 3, HI, NS);

const PLANT: Record<string, string> = {
  thornbush:
    mound + path('M22 74 Q14 40 36 28 Q44 12 58 26 Q84 30 80 60 Q82 72 74 76Z', '#65a30d') +
    path('M50 30 Q72 36 70 62 Q70 70 64 76 L74 76 Q82 72 80 60 Q84 30 58 26Z', 'rgba(0,0,0,0.18)', NS) +
    [[24, 50, 8, 44], [36, 28, 28, 16], [58, 24, 62, 8], [78, 44, 92, 36], [80, 62, 94, 64], [22, 66, 8, 70]].map(([x, y, tx, ty]) => path(`M${x - 4} ${y + 3} L${tx} ${ty} L${x + 4} ${y - 3}Z`, '#f1e4c3')).join('') +
    circ(42, 46, 4, '#d9f99d', NS) + circ(60, 56, 4, '#d9f99d', NS),
  barkroot:
    path('M34 90 Q38 60 34 34 Q50 22 66 34 Q62 60 66 90Z', '#8a5a36') +
    path('M52 26 Q66 30 66 34 Q62 60 66 90 L54 90Z', 'rgba(0,0,0,0.2)', NS) +
    line('M44 44 Q46 58 42 76 M56 40 Q54 56 58 74', soilD, 3) +
    path('M34 82 Q18 82 10 92 L36 92Z', '#8a5a36') + path('M66 82 Q82 82 90 92 L64 92Z', '#6b4226') +
    circ(50, 26, 20, leafG) + circ(34, 32, 12, leafG) + circ(66, 32, 12, leafD),
  sunpetal:
    mound + line('M50 72 L50 46', leafD, 6) + leaf(50, 62, -160, 22) + leaf(50, 62, -20, 22) +
    Array.from({ length: 10 }, (_, i) => `<g transform="translate(50 34) rotate(${i * 36})">${ell(0, -19, 7, 12, '#facc15')}</g>`).join('') +
    circ(50, 34, 12, '#92400e') + circ(46, 30, 3, HI, NS),
  sporecap:
    mound + path('M40 74 Q42 56 44 48 L56 48 Q58 56 60 74Z', '#f1e4c3') +
    path('M12 50 Q16 14 50 12 Q84 14 88 50 Q50 40 12 50Z', '#a855f7') +
    path('M50 12 Q84 14 88 50 Q70 44 56 43Z', 'rgba(0,0,0,0.18)', NS) +
    circ(34, 30, 6, '#f5d0fe') + circ(56, 24, 5, '#f5d0fe') + circ(70, 38, 4, '#f5d0fe') +
    circ(20, 64, 3, '#d8b4fe', NS) + circ(82, 62, 3, '#d8b4fe', NS) + circ(72, 70, 2, '#d8b4fe', NS),
  ironwood:
    path('M30 90 L34 30 Q50 20 66 30 L70 90Z', '#94a3b8') +
    path('M52 24 Q66 28 66 30 L70 90 L54 90Z', 'rgba(0,0,0,0.22)', NS) +
    line('M42 40 L40 80 M58 36 L60 80', '#475569', 3) +
    path('M34 44 L14 34 L34 54Z', '#cbd5e1') + path('M66 44 L86 34 L66 54Z', '#64748b') +
    path('M30 24 Q50 4 70 24 Q50 34 30 24Z', leafD) + path('M40 22 Q50 12 60 22', 'none', `stroke="${HI}" stroke-width="3"`),
  snarevine:
    mound + line('M50 72 Q20 60 34 42 Q50 26 66 40 Q78 54 60 58 Q46 58 50 46', '#15803d', 9) +
    line('M50 72 Q20 60 34 42 Q50 26 66 40 Q78 54 60 58 Q46 58 50 46', '#22c55e', 4) +
    leaf(30, 50, -140, 20) + leaf(70, 44, -40, 20) + leaf(50, 30, -90, 18) +
    path('M24 64 L14 60 L24 70Z', '#f1e4c3') + path('M72 58 L84 54 L74 66Z', '#f1e4c3'),
  bloodrose:
    mound + line('M50 72 Q46 60 50 48', leafD, 6) + leaf(50, 64, -165, 24) + leaf(50, 64, -15, 24) +
    circ(50, 32, 24, '#be123c') + path('M30 28 Q50 4 70 28 Q62 50 50 52 Q38 50 30 28Z', '#e11d48') +
    path('M38 30 Q50 14 62 30 Q58 42 50 42 Q42 42 38 30Z', '#fb7185') + path('M46 30 Q50 24 54 30 Q52 36 50 36 Q48 36 46 30Z', '#9f1239') +
    circ(40, 22, 3, HI, NS),
  elderoak:
    path('M38 90 Q42 70 40 54 L60 54 Q58 70 62 90Z', '#8a5a36') + path('M52 54 L60 54 Q58 70 62 90 L52 90Z', 'rgba(0,0,0,0.2)', NS) +
    circ(50, 36, 30, '#15803d') + circ(28, 46, 16, '#15803d') + circ(72, 46, 16, '#166534') +
    path('M50 6 Q80 10 80 36 Q80 54 62 62 Q70 40 50 6Z', 'rgba(0,0,0,0.16)', NS) +
    circ(38, 28, 5, '#86efac', NS) + circ(56, 22, 4, '#86efac', NS) + circ(46, 44, 4, '#86efac', NS),
  mirror_orchid:
    mound + line('M50 72 Q54 58 50 46', leafD, 6) + leaf(50, 66, -160, 22) +
    [0, 72, 144, 216, 288].map((a) => `<g transform="translate(50 34) rotate(${a})">${path('M0 0 Q-13 -14 0 -28 Q13 -14 0 0Z', '#a5f3fc')}</g>`).join('') +
    path('M50 22 L60 34 L50 46 L40 34Z', '#ecfeff') + path('M50 22 L60 34 L50 34Z', '#67e8f9', NS) +
    path('M44 30 L48 26', 'none', `stroke="#ffffff" stroke-width="3"`),
  worldtree:
    path('M40 92 Q46 70 44 52 L56 52 Q54 70 60 92Z', '#a16207') + path('M40 92 Q24 86 12 92Z', '#a16207') + path('M60 92 Q76 86 88 92Z', '#854d0e') +
    circ(50, 34, 30, '#16a34a') + circ(26, 42, 14, '#16a34a') + circ(74, 42, 14, '#15803d') +
    path('M50 10 L55 26 L72 28 L59 38 L63 54 L50 45 L37 54 L41 38 L28 28 L45 26Z', '#fde047') +
    circ(50, 34, 6, '#fffbeb', NS),
};

/** Item art for every plant id and its seed and sprout stages. */
export const PLANT_ART: Record<string, string> = Object.fromEntries(
  Object.keys(PLANT).flatMap((id) => [[id, PLANT[id]], [`${id}_seed`, seed(PLANT_TINT[id])], [`${id}_sprout`, sprout(PLANT_TINT[id])]]),
);
