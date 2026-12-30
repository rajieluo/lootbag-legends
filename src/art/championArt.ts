/**
 * Champion portraits, drawn in code: one hand-authored flat SVG bust per champion.
 * Each drawing is 200 x 200 units and is clipped to a circle, so it works as the picker art, the fight portrait
 * and the bouncing ball token. Style (Roger, Dec 7): painted and lineless. No ink outline; every form is a base colour
 * with a lit plane on the left and a shaded plane on the right, glowing eyes and accents get a soft halo, and each
 * champion has their own background colour and motif. Original designs, no likenesses of characters from other games.
 */

const path = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const circ = (cx: number, cy: number, r: number, fill: string, extra = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`;
const ell = (cx: number, cy: number, rx: number, ry: number, fill: string, extra = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const line = (d: string, color: string, w: number, extra = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" ${extra}/>`;
/** A 4-point sparkle. */
const spark = (x: number, y: number, r: number, fill = '#fff6c9') => {
  const k = r * 0.26;
  return `<polygon points="${[x, y - r, x + k, y - k, x + r, y, x + k, y + k, x, y + r, x - k, y + k, x - r, y, x - k, y - k].join(' ')}" fill="${fill}"/>`;
};
/** A 5-point star. */
const star = (x: number, y: number, r: number, fill: string) => {
  const p: number[] = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; p.push(+(x + Math.cos(a) * rr).toFixed(1), +(y + Math.sin(a) * rr).toFixed(1)); }
  return `<polygon points="${p.join(' ')}" fill="${fill}"/>`;
};
/** Mirror markup left-to-right around x = 100. */
const flip = (body: string) => `<g transform="translate(200 0) scale(-1 1)">${body}</g>`;
const both = (body: string) => body + flip(body);
/** Faint light rays fanning out from a point, for backgrounds. */
const rays = (cx: number, cy: number, col: string, n = 12) => { let s = ''; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = a + 0.13; s += path(`M${cx} ${cy} L${(cx + Math.cos(a) * 220).toFixed(0)} ${(cy + Math.sin(a) * 220).toFixed(0)} L${(cx + Math.cos(b) * 220).toFixed(0)} ${(cy + Math.sin(b) * 220).toFixed(0)}Z`, col); } return s; };


interface Portrait { bg: [string, string]; art: string }

const brakka: Portrait = { bg: ['#d2553f', '#3d1212'], art:
  rays(100, 96, 'rgba(255,190,120,0.10)') + circ(100, 92, 74, 'rgba(255,170,90,0.16)') +
  // horns
  both(path('M62 50 Q30 48 12 10 Q10 52 38 74 Q52 82 64 80Z', '#efe2bd') + path('M12 10 Q10 52 38 74 Q52 82 64 80 Q34 70 12 10Z', '#b79b6c') +
    line('M30 40 Q28 52 34 60 M44 48 Q42 60 48 70', 'rgba(120,90,50,0.55)', 2.5)) +
  // fur collar and chest
  path('M30 204 Q40 150 100 146 Q160 150 170 204Z', '#5a3a2a') +
  path('M100 146 Q160 150 170 204 L120 204Z', '#3f271c') +
  // pauldrons
  both(path('M-8 204 Q-10 134 50 128 Q72 132 70 160 Q62 190 50 204Z', '#aab6c4') + path('M-8 160 Q14 132 50 128 Q30 140 14 160 Q4 176 -8 204Z', '#dfe7ef') +
    path('M50 204 Q62 190 70 160 Q72 140 60 132 Q64 168 36 204Z', '#6f7b8c') + path('M-6 176 Q24 150 68 150 L70 160 Q28 160 -6 188Z', '#e8b33a') +
    path('M26 136 L36 104 L52 130Z', '#dfe7ef') + path('M36 104 L52 130 L44 132Z', '#8d99aa') + circ(22, 184, 5, '#e8b33a') + circ(44, 178, 5, '#e8b33a')) +
  // face
  path('M52 96 Q46 150 74 174 Q100 188 126 174 Q154 150 148 96Z', '#86a394') +
  path('M100 96 L148 96 Q154 150 126 174 Q100 188 96 184 Q124 160 118 110Z', '#5f7b6e') +
  path('M52 96 L148 96 L146 122 Q124 108 100 110 Q76 108 54 122Z', '#2f4038') +
  // nose
  path('M92 112 Q100 104 108 112 L112 134 Q100 142 88 134Z', '#789486') + path('M100 106 Q108 108 108 112 L112 134 Q104 140 100 140Z', '#566f63') +
  // jaw plate, mouth, tusks
  path('M62 146 Q100 132 138 146 Q134 174 100 182 Q66 174 62 146Z', '#6c887a') + path('M100 138 Q124 138 138 146 Q134 174 100 182Z', '#4d6659') +
  path('M70 150 Q100 140 130 150 Q100 148 70 150Z', '#1e2a25') + line('M70 150 Q100 141 130 150', '#1e2a25', 4) +
  both(path('M70 154 L64 116 L86 148Z', '#fff5da') + path('M76 152 L64 116 L86 148Z', '#d8c9a0')) +
  // ember eyes
  both(ell(78, 112, 15, 9, 'rgba(255,150,40,0.35)') + path('M66 108 L92 112 Q84 120 70 116Z', '#ffb23e') + path('M70 110 L88 113 Q82 116 72 114Z', '#fff2b0')) +
  // helm
  path('M42 100 Q36 28 100 24 Q164 28 158 100 L130 92 L112 92 L104 132 L96 132 L88 92 L70 92Z', '#b3bfcc') +
  path('M100 24 Q164 28 158 100 L130 92 L116 92 Q128 60 100 24Z', '#7f8b9c') +
  path('M50 86 Q48 44 88 32 Q66 52 64 88Z', '#eef3f8') +
  path('M93 24 L107 24 L106 92 L104 132 L96 132 L94 92Z', '#8d99aa') + path('M93 24 L99 24 L99 132 L96 132 L94 92Z', '#d5dde6') +
  path('M40 82 Q100 66 160 82 L160 96 Q100 80 40 96Z', '#566273') + path('M40 82 Q100 66 160 82 L160 85 Q100 69 40 85Z', '#8794a6') +
  [52, 70, 130, 148].map((x) => circ(x, 88 - Math.abs(100 - x) * -0.06 - 4, 4.2, '#f2c040') + circ(x - 1.2, 83 - Math.abs(100 - x) * -0.06, 1.4, '#fff3c0')).join('') +
  // embers
  [[30, 96, 2.2], [172, 70, 2.6], [164, 122, 1.8], [36, 60, 1.6]].map(([x, y, r]) => circ(x, y, r, '#ffc76a')).join(''),
};

const lyra: Portrait = { bg: ['#6a56e0', '#140c3a'], art:
  // moon halo and constellations
  circ(100, 96, 78, 'rgba(160,150,255,0.14)') + circ(100, 96, 62, 'rgba(190,180,255,0.12)') +
  line('M22 70 L40 48 L30 24 M168 132 L184 108 L176 84', 'rgba(255,246,201,0.35)', 1.5) +
  [[22, 70], [40, 48], [30, 24], [168, 132], [184, 108], [176, 84]].map(([x, y]) => circ(x, y, 2.4, '#fff6c9')).join('') +
  spark(164, 44, 9) + spark(24, 134, 7) +
  // hair behind
  path('M56 86 Q20 140 34 204 L166 204 Q180 140 144 86Z', '#f1ecff') +
  path('M118 86 L144 86 Q180 140 166 204 L128 204 Q150 150 118 86Z', '#b7a8ea') +
  path('M56 100 Q36 150 46 204 L60 204 Q50 150 66 110Z', '#ffffff') +
  // robe
  path('M28 204 Q40 162 100 158 Q160 162 172 204Z', '#7a3fd0') + path('M100 158 Q160 162 172 204 L118 204Z', '#5226a0') +
  path('M72 160 L100 196 L128 160 L120 158 L100 184 L80 158Z', '#f6c544') + path('M100 196 L128 160 L120 158 L100 184Z', '#c9902a') +
  // neck and face
  path('M88 150 L112 150 L110 170 L100 180 L90 170Z', '#e3b393') +
  ell(100, 122, 36, 40, '#f8d8ba') + path('M100 82 Q138 84 136 124 Q134 156 100 162 Q124 144 122 116 Q120 96 100 82Z', '#e2b596') +
  path('M64 112 Q66 90 100 84 Q134 90 136 112 Q118 100 100 102 Q82 100 64 112Z', '#b88e88') +
  // eyes: glowing
  both(ell(84, 126, 12, 13, 'rgba(126,232,255,0.3)') + ell(84, 126, 7.5, 9.5, '#1c1650') + ell(84, 127, 5.6, 7.4, '#62dcff') + ell(84, 129, 3.2, 4, '#d8fbff') + circ(86.5, 122.5, 2.4, '#fff') +
    line('M74 114 Q83 109 93 113', '#6b4a66', 2.5)) +
  line('M92 147 Q100 152 108 147', '#a2574f', 2.8) + both(ell(72, 141, 6, 4, 'rgba(240,110,140,0.4)')) +
  path('M98 132 L96 140 L102 140Z', 'rgba(180,120,100,0.6)') +
  // fringe
  path('M62 112 Q66 84 100 80 Q134 84 138 112 Q124 98 108 104 Q112 96 104 92 Q96 108 80 100 Q70 104 62 112Z', '#ffffff') +
  path('M108 104 Q124 98 138 112 Q134 84 100 80 Q120 88 108 104Z', '#cfc4f2') +
  // hat cone (bent tip), band, brim, star
  path('M56 78 Q66 30 118 14 Q150 4 168 22 Q144 20 136 38 Q146 60 146 78Z', '#5a39c6') +
  path('M118 14 Q150 4 168 22 Q144 20 136 38 Q146 60 146 78 L112 78 Q126 44 118 14Z', '#37208a') +
  path('M68 72 Q76 40 112 22 Q92 44 90 74Z', '#8468ea') +
  path('M58 64 Q100 52 144 64 L146 80 L56 80Z', '#f6c544') + path('M112 58 Q130 60 144 64 L146 80 L114 80Z', '#c9902a') +
  ell(100, 82, 84, 15, '#4a2db4') + path('M16 82 A84 15 0 0 0 184 82 A84 9 0 0 1 16 82Z', '#2c1878')+ path('M30 76 Q60 68 100 67 Q62 71 30 76Z', '#7a5eea') +
  star(100, 44, 14, '#ffe07a') + star(100, 44, 7, '#fff8d8') +
  // star mote in the air
  circ(160, 150, 12, 'rgba(255,230,140,0.25)') + spark(160, 150, 11, '#fff2b0'),
};

const pebble: Portrait = { bg: ['#a6e6fa', '#2a6a9c'], art:
  circ(150, 40, 46, 'rgba(255,250,210,0.25)') + circ(150, 40, 26, 'rgba(255,250,210,0.45)') +
  path('M-10 150 L30 86 L52 112 L78 70 L110 120 L150 80 L210 150 L210 204 L-10 204Z', 'rgba(255,255,255,0.16)') +
  ell(36, 54, 28, 9, 'rgba(255,255,255,0.8)') + ell(52, 48, 16, 8, 'rgba(255,255,255,0.8)') + ell(170, 92, 20, 6, 'rgba(255,255,255,0.5)') +
  // sprout
  line('M99 46 Q96 30 102 16', '#2f7d3a', 5) +
  path('M101 20 Q118 2 134 12 Q120 30 101 20Z', '#7ddc62') + path('M101 20 Q120 18 134 12 Q120 30 101 20Z', '#3f9a44') +
  path('M99 32 Q82 16 70 28 Q84 42 99 32Z', '#7ddc62') + path('M99 32 Q84 28 70 28 Q84 42 99 32Z', '#3f9a44') +
  // body
  path('M20 178 L34 114 L60 68 L98 42 L136 60 L164 106 L180 176 Q100 208 20 178Z', '#a0958a') +
  path('M34 114 L60 68 L98 42 L94 94 L56 124Z', '#cdc3b4') + path('M60 68 L98 42 L95 66 L72 84Z', '#e6ded0') +
  path('M136 60 L164 106 L180 176 L146 192 L142 112Z', '#6f655c') + path('M98 42 L136 60 L142 112 L118 90Z', '#8a7f74') +
  path('M20 178 Q100 208 180 176 L176 158 Q100 192 24 160Z', 'rgba(60,45,40,0.28)') +
  // moss cap
  path('M56 74 L98 42 L140 64 L128 84 L114 68 L100 90 L84 72 L70 92Z', '#5fb84e') +
  path('M56 74 L98 42 L97 58 L84 72 L70 92Z', '#8fe070') + path('M98 42 L140 64 L128 84 L114 68 L104 82Z', '#3f8f3a') +
  circ(120, 62, 3, '#fff3a8') + circ(76, 70, 2.4, '#ffd0e0') +
  // cracks
  line('M142 114 L152 132 L146 150 M50 142 L60 156 M112 96 L120 106', '#5a5048', 3) + line('M144 116 L154 133', 'rgba(255,255,255,0.25)', 1.2) +
  // face
  both(ell(74, 150, 9, 5, 'rgba(255,130,100,0.28)')) +
  both(circ(74, 124, 21, 'rgba(255,200,70,0.22)') + circ(74, 124, 16, '#2a1d14') + circ(74, 125, 10.5, '#ffb52e') + circ(74, 127, 6, '#ffe58a') + circ(78, 119, 4, '#fffbe6') + circ(69, 130, 1.8, '#fffbe6')) +
  path('M80 150 Q100 172 120 150 Q100 156 80 150Z', '#2a1d14') + path('M88 160 Q100 168 112 160 Q100 158 88 160Z', '#e8735a') +
  // fists
  path('M0 180 Q-2 150 24 148 Q48 150 48 178 Q46 206 20 206Z', '#b4a99c') + path('M4 162 Q10 150 24 148 Q40 150 46 164 Q26 154 4 162Z', '#ddd4c6') + line('M14 172 Q24 166 34 172', '#6a5f55', 3) +
  flip(path('M0 180 Q-2 150 24 148 Q48 150 48 178 Q46 206 20 206Z', '#857a70') + path('M4 162 Q10 150 24 148 Q40 150 46 164 Q26 154 4 162Z', '#a0958a') + line('M14 172 Q24 166 34 172', '#4a4038', 3)),
};

/** Refined front head. sk = [lit, base, shade, deep]. Tapered jaw, a cheek-side shadow band, lit brow, soft nose. */
const head2 = (sk: string[]) =>
  path('M88 122 L112 122 L115 154 L85 154Z', sk[2]) + path('M88 128 Q100 148 112 128 L112 122 L88 122Z', sk[3]) +
  ell(66.5, 101, 5.5, 9.5, sk[1]) + ell(133.5, 101, 5.5, 9.5, sk[2]) +
  path('M67 88 Q66 58 100 56 Q134 58 133 88 Q133 108 124 124 Q112 142 100 144 Q88 142 76 124 Q67 108 67 88Z', sk[1]) +
  path('M133 88 Q133 108 124 124 Q112 142 100 144 Q113 134 119 118 Q125 102 125 78 Q132 76 133 88Z', sk[2]) +
  path('M73 84 Q74 66 94 61 Q83 70 80 88Z', sk[0]) +
  path('M100 96 Q103 106 105 112 Q101 118 95 113 Q99 112 99 104Z', sk[2]) + ell(97, 111, 2.6, 1.8, sk[0]);
/** Detailed eye. dir = 1 for the eye on the viewer's left (lash flicks left), -1 for the right. */
const eye2 = (x: number, y: number, iris: string, ring: string, dir: number, slit = false, pupil = '#14101a') =>
  path(`M${x - 10} ${y + 1} Q${x} ${y - 8} ${x + 10} ${y + 0.5} Q${x} ${y + 6.5} ${x - 10} ${y + 1}Z`, '#fffdf8') +
  circ(x, y - 0.4, 5.2, ring) + circ(x, y - 0.4, 4.2, iris) + (slit ? ell(x, y - 0.4, 1.5, 4.6, '#1a0e0a') : circ(x, y - 0.4, 2, pupil)) + circ(x + 1.8, y - 2.4, 1.4, '#fff') +
  path(`M${x - 11} ${y + 1.4} Q${x} ${y - 9.6} ${x + 11} ${y + 0.6} Q${x} ${y - 6.4} ${x - 11} ${y + 1.4}Z`, '#1e1418') +
  line(`M${x - dir * 10} ${y + 1} l${-dir * 3.4} -2.6`, '#1e1418', 1.8);
const brow = (x: number, y: number, col: string, dir: number, tilt = 0) => path(`M${x - dir * 12} ${y + 2 - tilt} Q${x - dir * 2} ${y - 5} ${x + dir * 11} ${y + tilt} Q${x - dir * 2} ${y - 1.4} ${x - dir * 12} ${y + 2 - tilt}Z`, col) ;

const wren: Portrait = { bg: ['#ffb0c8', '#6a1a44'], art:
  rays(100, 100, 'rgba(255,255,255,0.10)', 10) +
  [[22, 150, 30], [180, 150, -40], [28, 34, 60], [176, 96, 10]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">${path('M0 0 Q8 -8 18 0 Q8 8 0 0Z', '#6fae3c')}${path('M0 0 Q8 4 18 0 Q8 8 0 0Z', '#3f7d2a')}</g>`).join('') +
  // quiver arrows over her shoulder
  line('M150 120 L164 36 M162 124 L184 50', '#6b4426', 4.5) +
  path('M158 58 L150 30 L170 22 L174 50Z', '#ea4444') + path('M164 42 L170 22 L174 50Z', '#a82228') + path('M177 72 L172 46 L190 42 L191 66Z', '#fff3d6') + path('M183 56 L190 42 L191 66Z', '#cdb98c') +
  // bow behind her other shoulder
  line('M46 14 Q-8 100 38 190', '#6b4020', 11) + line('M46 14 Q-8 100 38 190', '#c08a50', 6) + line('M42 22 Q2 96 32 174', 'rgba(255,230,180,0.6)', 2) + line('M46 14 L38 190', '#fff3d6', 1.8) +
  // hood: lit left, shaded right, dark opening
  path('M28 204 Q26 122 48 76 Q70 22 104 18 Q142 24 154 76 Q174 122 172 204Z', '#2f8040') +
  path('M104 18 Q142 24 154 76 Q174 122 172 204 L142 204 Q152 130 142 82 Q132 36 104 18Z', '#1c5229') +
  path('M40 198 Q36 124 54 82 Q70 40 100 26 Q72 60 66 110 Q62 150 66 198Z', '#58a85c') +
  path('M58 104 Q54 42 100 38 Q146 42 142 104 Q142 142 126 164 L74 164 Q58 142 58 104Z', '#11301c') +
  path('M62 100 Q60 52 100 48 Q140 52 138 100 Q138 124 130 138 L70 138 Q62 124 62 100Z', '#7a2a14') +
  // cloak over the shoulders
  path('M-4 204 Q8 164 66 154 Q100 176 134 154 Q192 164 204 204Z', '#2a7038') + path('M100 168 Q120 164 134 154 Q192 164 204 204 L116 204Z', '#1a4e26') +
  path('M66 154 Q100 176 134 154 L132 162 Q100 184 68 162Z', '#58a85c') + path('M100 172 Q120 166 134 154 L132 162 Q116 176 100 180Z', '#2f8040') +
  // hair behind the head, filling the hood opening
  path('M60 98 Q56 50 100 44 Q144 50 140 98 Q146 134 136 166 Q128 174 120 158 Q100 148 80 158 Q72 174 64 166 Q54 134 60 98Z', '#b8481f') +
  path('M100 44 Q144 50 140 98 Q146 134 136 166 Q128 174 120 158 L116 156 Q128 130 124 96 Q122 64 100 44Z', '#8a3218') +
  head2(['#fdd9b8', '#f6cda6', '#dfae88', '#b98672']) +
  both(ell(79, 117, 7, 3.6, 'rgba(230,110,90,0.26)')) +
  [[84, 110], [90, 113], [96, 110], [104, 110], [110, 113], [116, 110], [87, 116], [113, 116]].map(([x, y]) => circ(x, y, 1.2, '#c9825a')).join('') +
  // one eye open, the other winking, and a wide grin
  eye2(83, 100, '#35b05a', '#14562a', 1) + path('M107 100 Q117 106 127 99 Q117 102 107 100Z', '#1e1418') + line('M107 100 Q117 106 127 99', '#1e1418', 2.4) + line('M127 99 l3 -2 M124 102 l2.6 1.2', '#1e1418', 1.6) +
      path('M88 124 Q100 138 114 121 Q101 128 88 124Z', '#7a2a22') + path('M90.5 125.2 Q101 130 111.5 123.4 Q106 131 100 131.6 Q94 131 90.5 125.2Z', '#ffffff') +
  brow(83, 89, '#8a3018', 1, 0.6) + brow(117, 91, '#8a3018', -1, -1) +
  // two locks growing from the parting under the fringe, then the side-swept fringe
  path('M80 60 Q60 72 58 104 Q54 136 62 156 Q66 166 74 172 Q70 154 73 140 Q70 112 84 74Z', '#d0582a') + path('M66 100 Q60 126 65 150 Q64 128 70 106Z', '#f08a4a') +
  path('M112 52 Q140 66 142 104 Q146 136 138 156 Q134 166 126 172 Q130 154 127 140 Q130 96 108 70Z', '#9c3a1c') +
  path('M64 96 Q56 48 100 46 Q144 48 136 96 Q130 78 116 72 Q100 90 78 84 Q70 88 64 96Z', '#d0582a') +
  path('M116 72 Q130 78 136 96 Q144 48 100 46 Q120 54 116 72Z', '#9c3a1c') + path('M68 72 Q78 54 104 52 Q88 60 80 78Z', '#f08a4a') + line('M90 58 Q102 66 114 72 M82 64 Q94 74 104 80', 'rgba(110,30,10,0.4)', 1.6) +
  // gold leaf clasp
  path('M100 164 Q112 172 100 190 Q88 172 100 164Z', '#f6c544') + path('M100 164 Q112 172 100 190Z', '#c9902a') + line('M100 168 L100 186', '#fff3c0', 1.2) +
  // feather tucked into the hood
  path('M116 34 Q144 0 180 8 Q166 38 130 54Z', '#ea4444') + path('M122 46 Q150 24 180 8 Q166 38 130 54Z', '#a82228') + line('M122 46 Q148 24 176 10', '#ffd0c0', 1.6) +
  // an arrow held up beside her
  line('M36 204 L60 120', '#6b4426', 4.5) + path('M67 94 L54 118 L66 122Z', '#dfe7ef') + path('M67 94 L60 120 L66 122Z', '#8794a6') + spark(67, 92, 6, '#ffffff'),
};

const kesh: Portrait = { bg: ['#bb6ae6', '#240d48'], art:
  // crescent moon with glow
  circ(152, 54, 60, 'rgba(255,240,180,0.12)') + circ(152, 54, 46, 'rgba(255,240,180,0.14)') +
  path('M150 14 A44 44 0 1 0 190 78 A34 34 0 1 1 150 14Z', '#fff4c4') + path('M132 30 A44 44 0 0 0 176 94 A40 40 0 0 1 132 30Z', '#e8d090') +
  [[30, 40], [50, 22], [20, 90], [178, 130]].map(([x, y]) => circ(x, y, 1.8, '#f6e6ff')).join('') +
  // hood and cloak
  path('M20 204 Q28 104 100 20 Q172 104 180 204Z', '#2f2c56') +
  path('M100 20 Q172 104 180 204 L140 204 Q146 110 100 20Z', '#191730') +
  path('M40 198 Q46 116 98 44 Q70 118 68 198Z', '#4b4788') +
  line('M100 20 Q104 60 100 74', 'rgba(0,0,0,0.3)', 2) +
  // face in shadow
  path('M60 122 Q60 80 100 70 Q140 80 140 122 Q140 156 100 168 Q60 156 60 122Z', '#0e0b16') +
  path('M68 104 Q100 90 132 104 L132 128 Q100 120 68 128Z', '#8f6452') + path('M100 96 Q120 96 132 104 L132 128 Q116 122 100 122Z', '#6a4638') +
  path('M68 104 Q100 90 132 104 L132 110 Q100 98 68 110Z', '#3a2a2e') +
  // eyes
  both(ell(83, 116, 15, 9, 'rgba(90,240,224,0.28)') + path('M70 110 L95 117 Q86 127 73 122Z', '#5af0e0') + path('M76 114 L91 118 Q85 122 77 120Z', '#e6fffb') + line('M67 105 L96 112', '#0e0b16', 4)) +
  // veil
  path('M62 124 Q100 112 138 124 Q144 164 110 180 L100 198 L90 180 Q56 164 62 124Z', '#a35cf0') +
  path('M100 116 Q122 116 138 124 Q144 164 110 180 L100 198Z', '#6a34b8') +
  line('M80 134 Q82 158 94 174 M120 134 Q118 158 106 174', 'rgba(60,20,110,0.6)', 3) + line('M72 134 Q72 150 80 162', 'rgba(255,255,255,0.25)', 2.5) +
  path('M66 126 Q100 114 134 126 L134 134 Q100 122 66 134Z', '#f6c544') + path('M100 117 Q120 119 134 126 L134 134 Q118 126 100 124Z', '#c9902a') +
  // dagger
  ell(50, 124, 26, 54, 'rgba(126,240,228,0.16)') +
  path('M41 204 L41 178 L59 178 L59 204Z', '#4a2a1c') + path('M50 178 L59 178 L59 204 L50 204Z', '#2e180e') +
  path('M26 166 L74 166 L70 180 L30 180Z', '#f6c544') + path('M50 166 L74 166 L70 180 L50 180Z', '#c9902a') + circ(50, 173, 4, '#b05ad8') +
  path('M35 166 Q28 114 50 80 Q70 116 65 166Z', '#8ff4ea') + path('M50 80 Q70 116 65 166 L50 166Z', '#3fb8b0') + path('M39 162 Q34 122 49 94 L49 162Z', '#e6fffb') +
  spark(50, 72, 11, '#f0fffd'),
};

const scarLine = (d: string, w: number) => line(d, '#c0604a', w) + line(d, 'rgba(255,220,205,0.6)', w * 0.3);
const varro: Portrait = { bg: ['#7ba3cf', '#101828'], art:
  rays(100, 90, 'rgba(255,255,255,0.06)', 10) +
  // crossed swords behind her: blade with a lit edge, gold crossguard, wrapped grip
  [1, -1].map((d) => { const b = path('M26 200 L33 205 L154 34 L156 20 L144 28Z', d > 0 ? '#aab6c6' : '#7c8898') + path('M26 200 L29.5 202.5 L156 20 L144 28Z', d > 0 ? '#eef3f8' : '#b4bec9') +
    path('M44 150 L52 142 L86 166 L78 174Z', '#e0b030') + path('M48 146 L52 142 L86 166 L82 170Z', '#fff0a8'); return d > 0 ? b : flip(b); }).join('') +
  // hair mass behind, with strands
  path('M56 98 Q46 152 66 176 L134 176 Q154 152 144 98 Q142 50 100 46 Q58 50 56 98Z', '#12204a') +
  path('M100 46 Q142 50 144 98 Q154 152 134 176 L120 176 Q138 140 132 96 Q128 60 100 46Z', '#0a1430') +
  line('M62 110 Q56 146 68 172 M70 120 Q66 150 76 174', '#2a4a8e', 2.4) +
  // coat with fur collar, pauldron, bandolier
  path('M-4 204 Q6 152 66 146 L134 146 Q194 152 204 204Z', '#7a4a30') + path('M100 146 L134 146 Q194 152 204 204 L118 204Z', '#553220') +
  path('M60 150 l8 12 l6 -10 l8 14 l8 -10 l10 16 l10 -16 l8 10 l8 -14 l6 10 l8 -12 l-6 -8 l-74 0Z', '#e6dcc8') + path('M100 172 l10 -16 l8 10 l8 -14 l6 10 l8 -12 l-6 -8 l-34 0Z', '#b8aa90') +
  path('M118 148 Q178 146 200 192 Q160 174 122 174Z', '#a9b6c6') + path('M118 148 Q178 146 200 192 Q168 160 122 158Z', '#eef3f8') + path('M122 166 Q160 166 200 192 Q160 174 122 174Z', '#6f7b8c') +
  circ(132, 166, 2.6, '#e0b030') + circ(150, 168, 2.6, '#e0b030') + circ(168, 174, 2.6, '#e0b030') +
  path('M40 162 L148 204 L128 204 L36 176Z', '#2e2014') + path('M40 162 L148 204 L142 204 L39 165Z', '#5a4028') +
  [66, 88, 110].map((x, i) => path(`M${x} ${178 + i * 8.5} l6 -24 l6 24Z`, '#eef3f8') + path(`M${x + 6} ${154 + i * 8.5} l6 24 l-6 0Z`, '#9aa8b8')).join('') +
  head2(['#f8cfae', '#edb894', '#cf9070', '#a8694e']) +
  both(ell(79, 119, 7, 3.6, 'rgba(214,96,96,0.28)')) +
  path('M90 126.5 Q100 133.5 111 124.5 Q100 129.5 90 126.5Z', '#a84444') + line('M90 126.5 Q100 132.5 111 124.5', '#a84444', 2.2) +
  eye2(83, 100, '#4a90d8', '#1e3a6e', 1) + eye2(117, 100, '#3f7fc4', '#1e3a6e', -1) +
  brow(83, 89, '#0e1830', 1, 1.5) + brow(117, 89, '#0e1830', -1, 1.5) +
  // scar across her left brow and cheek
  // the scar over her left eye stops above and below it, so the eye itself is whole (Roger, Dec 8)
  scarLine('M77 82 L80 91', 2.6) + scarLine('M86.5 108 L89.5 117', 2.6) +
  // fringe swept from a side part, steel circlet with a ruby
  path('M64 96 Q56 48 100 44 Q144 48 136 96 Q130 76 116 70 Q98 86 76 82 Q68 86 64 96Z', '#1e3a6e') +
  path('M116 70 Q130 76 136 96 Q144 48 100 44 Q120 52 116 70Z', '#132850') +
  path('M68 70 Q78 52 104 50 Q88 58 80 76Z', '#4a7ac4') + line('M88 56 Q100 64 112 70 M80 62 Q92 72 102 78', 'rgba(10,20,48,0.45)', 1.6) +
  path('M63 74 Q100 60 137 74 L137 82 Q100 68 63 82Z', '#d5dde6') + path('M100 65 Q120 67 137 74 L137 82 Q120 73 100 70Z', '#8794a6') + path('M63 74 Q100 60 137 74 L137 76 Q100 62 63 76Z', '#ffffff') +
  path('M100 57 L109 68 L100 80 L91 68Z', '#e0443a') + path('M100 57 L109 68 L100 68Z', '#ff9a8a') + path('M100 80 L109 68 L100 68Z', '#8a1a16') + path('M100 57 L91 68 L100 68Z', '#ff6a5a') +
  // braid over her shoulder: plaited links, red tie
  [0, 1, 2, 3, 4, 5].map((k) => { const cx = 57 - k * 2.6, cy = 112 + k * 14; return path(`M${cx - 11} ${cy - 4} Q${cx} ${cy - 12} ${cx + 11} ${cy - 2} Q${cx + 4} ${cy + 12} ${cx - 3} ${cy + 10} Q${cx - 12} ${cy + 6} ${cx - 11} ${cy - 4}Z`, k % 2 ? '#1a3160' : '#254a92') + path(`M${cx - 9} ${cy - 3} Q${cx} ${cy - 10} ${cx + 8} ${cy - 3} Q${cx} ${cy - 6} ${cx - 9} ${cy - 3}Z`, 'rgba(130,180,250,0.5)'); }).join('') +
  path('M33 190 L53 192 L52 201 L32 199Z', '#e0443a') + path('M43 191 L53 192 L52 201 L42 200Z', '#a82a22'),
};

const fizzwick: Portrait = { bg: ['#6f9bff', '#0e1a4c'], art:
  rays(100, 100, 'rgba(255,230,150,0.08)', 12) +
  // body and apron
  path('M32 204 Q40 150 100 144 Q160 150 168 204Z', '#5d7f3a') + path('M100 144 Q160 150 168 204 L128 204Z', '#3d5a26') +
  path('M70 204 L74 162 L126 162 L130 204Z', '#a8743f') + path('M100 162 L126 162 L130 204 L100 204Z', '#80562c') +
  path('M90 172 L110 172 L110 186 L90 186Z', '#f6c544') + path('M100 172 L110 172 L110 186 L100 186Z', '#c9902a') +
  // ears
  path('M58 106 Q8 86 0 52 Q34 68 66 86Z', '#f3b98e') + path('M54 98 Q24 84 14 66 Q38 78 60 88Z', '#d98a68') +
  flip(path('M58 106 Q8 86 0 52 Q34 68 66 86Z', '#d99a72') + path('M54 98 Q24 84 14 66 Q38 78 60 88Z', '#b86e50')) +
  // face
  path('M56 104 Q54 150 100 156 Q146 150 144 104 Q140 64 100 62 Q60 64 56 104Z', '#f3b98e') +
  path('M100 62 Q140 64 144 104 Q146 150 100 156 Q128 140 126 104 Q124 76 100 62Z', '#dc9a72') +
  // beard
  path('M52 110 Q44 172 100 190 Q156 172 148 110 Q140 140 120 138 Q100 150 80 138 Q60 140 52 110Z', '#ee6e2c') +
  path('M112 150 Q122 142 124 138 Q140 138 148 110 Q156 172 104 190 Q128 172 112 150Z', '#c24d18') +
  path('M56 130 Q58 160 80 176 Q66 156 64 138Z', '#ff9a50') + line('M84 156 Q88 170 96 180 M112 158 Q110 170 104 180', 'rgba(140,50,10,0.55)', 2.6) +
  // moustache
  path('M100 134 Q84 128 70 140 Q86 148 100 140 Q114 148 130 140 Q116 128 100 134Z', '#ff8a3c') + path('M100 134 Q116 128 130 140 Q114 148 100 140Z', '#d85e20') +
  path('M90 144 Q100 152 110 144 Q100 147 90 144Z', '#5a1e10') +
  // nose
  ell(100, 122, 15, 12, '#ee9a74') + path('M100 110 A15 12 0 0 1 100 134 A9 12 0 0 0 100 110Z', '#d27a58') + ell(94, 117, 5, 3.4, 'rgba(255,255,255,0.45)') +
  // eyes
  [80, 120].map((x) => circ(x, 104, 8, '#fff') + circ(x + 1, 105, 4.2, '#4a2a14') + circ(x + 2.4, 103, 1.5, '#fff')).join('') +
  line('M66 92 L90 97', '#a8420f', 5.5) + line('M134 90 L110 97', '#a8420f', 5.5) +
  // cap
  path('M52 92 Q46 38 100 32 Q154 38 148 92 Q100 76 52 92Z', '#8a5630') + path('M100 32 Q154 38 148 92 Q130 84 116 82 Q124 52 100 32Z', '#5e3518') +
  path('M60 76 Q66 46 94 40 Q76 54 72 80Z', '#b87e4e') + 
  // goggles on the cap
  path('M54 58 L146 58 L146 68 L54 68Z', '#2e2014') +
  [78, 122].map((x) => circ(x, 62, 17, '#d9b052') + path(`M${x} 45 A17 17 0 0 1 ${x} 79 A12 17 0 0 0 ${x} 45Z`, '#a57a26') + circ(x, 62, 11, '#1c5a70') + circ(x, 62, 9.4, '#7fe0f0') +
    path(`M${x - 8} 64 A9.4 9.4 0 0 0 ${x + 8} 66 A12 12 0 0 1 ${x - 8} 64Z`, '#3fa8c4') + path(`M${x - 6} 58 l5 -5 l3 0 l-7 8Z`, '#fff')).join('') +
  // bomb with a lit fuse
  circ(188, 100, 22, 'rgba(255,220,90,0.22)') +
  circ(166, 158, 27, '#2a2a38') + path('M166 131 A27 27 0 0 1 166 185 A16 27 0 0 0 166 131Z', '#15151e') + ell(156, 147, 8, 5, 'rgba(255,255,255,0.35)', 'transform="rotate(-35 156 147)"') +
  path('M159 126 L173 126 L173 135 L159 135Z', '#9aa8b8') + path('M166 126 L173 126 L173 135 L166 135Z', '#6f7b8c') +
  line('M166 126 Q170 108 186 104', '#d9c49a', 3.6) +
  spark(188, 102, 14, '#ffe07a') + spark(188, 102, 7, '#fff') + spark(196, 92, 6, '#ff8a2a') + circ(176, 90, 1.8, '#ffe07a') + circ(198, 112, 1.6, '#ffe07a'),
};

/** Hektor's faceplate as first drawn (flat iron plate, big slanted red eye bars, triangle nose, slotted grille). ink = dark edge colour, w = edge thickness. */
const maskOrig = (ink: string, w: number, shade = true) => {
  const S = `stroke="${ink}" stroke-width="${w}" stroke-linejoin="round"`;
  return path('M68 70 Q100 56 132 70 L130 118 Q122 140 100 146 Q78 140 70 118Z', '#a9b2bc', S) +
    path('M70 70 Q84 64 98 62 L98 144 Q80 138 72 118Z', 'rgba(255,255,255,0.22)') + (shade ? path('M102 61 Q118 64 130 71 L128 118 Q121 138 102 144Z', 'rgba(20,24,36,0.16)') : '') +
    line('M100 60 L100 146', 'rgba(0,0,0,0.22)', 3) +
    both(ell(85, 92, 12.5, 5.5, 'rgba(255,59,48,0.2)') + path('M76 88 L94 90 L92 96 L78 94Z', '#14080a', `stroke="#14080a" stroke-width="${Math.max(w, 3)}" stroke-linejoin="round"`) + ell(85, 92, 9, 3, '#ff3b30') + ell(85, 92, 5, 1.4, '#ffb0a0')) +
    both(line('M74 110 Q80 122 90 128', 'rgba(0,0,0,0.3)', 3)) +
    path('M100 90 L110 118 L90 118Z', '#7d8792', `stroke="${ink}" stroke-width="${w * 0.6}" stroke-linejoin="round"`) + path('M100 94 L93 116 L100 116Z', 'rgba(255,255,255,0.22)') +
    path('M86 124 L114 124 L114 136 L86 136Z', '#3a4048', `stroke="${ink}" stroke-width="${w * 0.6}" stroke-linejoin="round"`) + line('M93 125 L93 135 M100 125 L100 135 M107 125 L107 135', '#14080a', 2.5) +
    [[76, 78], [124, 78], [74, 114], [126, 114], [100, 66]].map(([x, y]) => circ(x, y, 2.6, '#5b636d') + circ(x - 0.8, y - 0.8, 1, 'rgba(255,255,255,0.5)')).join('');
};

const hektor: Portrait = { bg: ['#34b3a2', '#081f24'], art:
  // orbit rings
  `<ellipse cx="100" cy="92" rx="96" ry="30" fill="none" stroke="rgba(160,255,240,0.18)" stroke-width="1.6" transform="rotate(-18 100 92)"/>` +
  `<ellipse cx="100" cy="92" rx="118" ry="44" fill="none" stroke="rgba(160,255,240,0.10)" stroke-width="1.6" transform="rotate(-18 100 92)"/>` +
  [[26, 60], [40, 120], [176, 150], [150, 20]].map(([x, y]) => circ(x, y, 1.6, '#c8fff5')).join('') +
  // targeting beam, then the cloak
  line('M165 62 L165 200', 'rgba(255,90,80,0.35)', 2.4) + line('M165 62 L165 200', 'rgba(255,220,210,0.5)', 0.8) +
  path('M8 204 Q20 146 100 136 Q180 146 192 204Z', '#4a1424') +
  // hood draping over the shoulders
  path('M36 204 Q42 160 52 132 Q46 84 66 52 Q100 20 134 52 Q154 84 148 132 Q158 160 164 204Z', '#7a1e32') +
  path('M100 34 Q124 40 134 52 Q154 84 148 132 Q158 160 164 204 L130 204 Q134 150 132 120 Q138 70 100 34Z', '#4e1020') +
  path('M52 132 Q46 84 66 52 Q84 34 100 34 Q72 56 66 130 Q58 170 56 204 L40 204 Q44 160 52 132Z', '#a23048') +
  // plated shoulders
  path('M4 180 Q14 136 70 134 L82 160 Q46 162 18 196Z', '#a9b6c6') + path('M4 180 Q14 136 70 134 L74 144 Q30 146 4 180Z', '#e3eaf1') + path('M12 186 Q40 164 80 160 L82 160 Q46 162 18 196Z', '#5e6a7a') +
  flip(path('M4 180 Q14 136 70 134 L82 160 Q46 162 18 196Z', '#6f7b8c') + path('M4 180 Q14 136 70 134 L74 144 Q30 146 4 180Z', '#93a0b0') + path('M12 186 Q40 164 80 160 L82 160 Q46 162 18 196Z', '#3e4856')) +
  // gorget and gold clasp
  path('M72 140 Q100 158 128 140 L124 162 Q100 174 76 162Z', '#7a8694') + path('M100 150 Q116 148 128 140 L124 162 Q112 170 100 170Z', '#525c6a') +
  circ(100, 162, 10.5, '#e0b030') + path('M100 151.5 A10.5 10.5 0 0 1 100 172.5 A6 10.5 0 0 0 100 151.5Z', '#a87a18') + circ(100, 162, 4.4, '#7a1e32') + circ(98.6, 160.4, 1.4, '#ff9a9a') +
  // the hood's dark opening
  path('M62 128 Q56 86 72 64 Q100 42 128 64 Q144 86 138 128 Q120 120 100 120 Q80 120 62 128Z', '#16080e') +
  // iron faceplate: the first design, with its dark ink line kept on the mask only (Roger, Dec 8)
  maskOrig('#241a14', 4.5, false) +
  // the satellite: orb with a red eye, solar wings and a targeting beam
  
  path('M140 44 L152 44 L152 56 L140 56Z', '#3a58a8') + path('M178 44 L190 44 L190 56 L178 56Z', '#27407e') + line('M146 44 L146 56 M184 44 L184 56 M140 50 L152 50 M178 50 L190 50', 'rgba(160,200,255,0.5)', 1) +
  circ(165, 50, 13, '#a9b6c6') + path('M165 37 A13 13 0 0 1 165 63 A8 13 0 0 0 165 37Z', '#6f7b8c') + circ(165, 50, 9, 'rgba(255,60,48,0.3)') + circ(165, 50, 5.4, '#ff3b30') + circ(163.6, 48.4, 1.8, '#ffd0c0'),
};

const searra: Portrait = { bg: ['#ffa94f', '#40090a'], art:
  rays(100, 96, 'rgba(255,230,150,0.09)', 12) + circ(100, 96, 70, 'rgba(255,200,100,0.14)') +
  // wings: bone fingers and lit membrane
  path('M72 124 Q30 76 -8 30 Q0 74 -6 104 Q12 100 22 116 Q18 136 28 154 Q46 142 62 154Z', '#b02a24') +
  path('M72 124 Q30 76 -8 30 Q10 70 22 116 Q40 122 62 154Z', '#d04632') + line('M72 124 Q32 78 -6 32 M66 130 Q30 112 -4 104 M62 140 Q40 136 28 152', '#5a0f0f', 3.4) +
  flip(path('M72 124 Q30 76 -8 30 Q0 74 -6 104 Q12 100 22 116 Q18 136 28 154 Q46 142 62 154Z', '#701414') + line('M72 124 Q32 78 -6 32 M66 130 Q30 112 -4 104 M62 140 Q40 136 28 152', '#3a0808', 3.4)) +
  // ridged horns curving back
  path('M72 62 Q40 46 30 6 Q56 26 86 50Z', '#4a3428') + path('M72 62 Q40 46 30 6 Q44 40 76 58Z', '#a08060') + line('M46 30 l8 -5 M54 42 l8 -6 M63 52 l7 -6', '#2e1f18', 2) +
  flip(path('M72 62 Q40 46 30 6 Q56 26 86 50Z', '#2e1f18') + path('M72 62 Q40 46 30 6 Q44 40 76 58Z', '#5a4030') + line('M46 30 l8 -5 M54 42 l8 -6 M63 52 l7 -6', '#1a100c', 2)) +
  // hair: long waves that end in ember tips
  path('M52 96 Q34 150 52 190 Q60 176 66 190 Q72 178 80 190 L120 190 Q128 178 134 190 Q140 176 148 190 Q166 150 148 96 Q146 48 100 42 Q54 48 52 96Z', '#c2261b') +
  path('M100 42 Q146 48 148 96 Q166 150 148 190 Q140 176 134 190 Q128 178 122 188 Q140 150 132 96 Q128 58 100 42Z', '#8a1410') +
  path('M52 150 Q46 172 52 190 Q60 176 66 190 Q72 178 78 188 Q62 176 58 150Z', '#ff8a3a') + line('M58 106 Q48 140 56 168 M66 116 Q60 146 68 176', '#f0502e', 2.6) +
  // scaled shoulders and gold collar
  path('M-4 204 Q6 154 66 148 L134 148 Q194 154 204 204Z', '#8a221c') + path('M100 148 L134 148 Q194 154 204 204 L116 204Z', '#5e120e') +
  [0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => path(`M${8 + c * 17 + r * 8} ${178 + r * 10 - c * 6} q8.5 13 17 0Z`, '#d4503a') + path(`M${8 + c * 17 + r * 8} ${178 + r * 10 - c * 6} q8.5 5 17 0Z`, '#f07a5a')).join('')).join('') +
  flip([0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => path(`M${8 + c * 17 + r * 8} ${178 + r * 10 - c * 6} q8.5 13 17 0Z`, '#8f2a20')).join('')).join('')) +
  path('M70 148 Q100 168 130 148 L126 170 Q100 184 74 170Z', '#f6c850') + path('M100 160 Q118 156 130 148 L126 170 Q112 178 100 179Z', '#b8801e') + path('M100 162 L106 170 L100 178 L94 170Z', '#e0443a') + path('M100 162 L106 170 L100 170Z', '#ff9a8a') +
  head2(['#fdd4b4', '#f6c09c', '#d99670', '#b06a4a']) +
  // scale freckles on cheeks and brow
  both(path('M69 105 q5 7 10 0Z M73 115 q5 7 10 0Z M79 108 q4 6 8 0Z', '#e2714a')) + path('M95 66 q5 6 10 0Z M90 60 q4 5 8 0Z M102 60 q4 5 8 0Z', '#e2714a') +
  // smirk with a fang
  path('M88 126 Q100 134 114 123 Q102 131 88 126Z', '#8a2a20') + line('M88 126 Q101 134 114 123', '#8a2a20', 2.6) + path('M108 127.5 L111 133 L112.5 125.5Z', '#fffdf8') +
  both(ell(83, 99, 13, 8, 'rgba(255,200,60,0.28)')) + eye2(83, 99, '#ffcf30', '#c8780a', 1, true) + eye2(117, 99, '#f8bc22', '#c8780a', -1, true) +
  brow(83, 88, '#6a100c', 1, 2.4) + brow(117, 88, '#6a100c', -1, 2.4) +
  // fringe: flame-like locks
  path('M64 96 Q56 46 100 42 Q144 46 136 96 Q132 78 122 70 Q120 82 110 70 Q104 84 94 72 Q86 86 78 76 Q70 84 64 96Z', '#e83a20') +
  path('M122 70 Q132 78 136 96 Q144 46 100 42 Q122 50 122 70Z', '#a81c12') + path('M68 70 Q78 52 104 48 Q88 58 80 76Z', '#ff8a4a') +
  // flame cupped in her hand
  circ(164, 150, 36, 'rgba(255,220,100,0.20)') +
  path('M138 204 Q136 186 148 178 Q170 174 182 190 L182 204Z', '#f6c09c') + path('M160 177 Q174 178 182 190 L182 204 L162 204Z', '#d99670') +
  path('M146 184 Q136 156 158 120 Q160 146 168 152 Q172 136 170 120 Q194 154 182 184Z', '#ff6a1a') +
  path('M152 184 Q148 164 160 146 Q162 162 170 166 Q178 174 174 184Z', '#ffd84d') + path('M158 184 Q156 172 163 162 Q168 174 167 184Z', '#fff6c0') +
  spark(186, 110, 7, '#fff1b0') + circ(144, 128, 2, '#ffd84d') + circ(184, 138, 1.6, '#ffd84d') + circ(30, 170, 1.8, '#ffb02a') + circ(170, 60, 1.6, '#ffb02a'),
};

/** Searra's dragon form: side view, breathing fire. */
const dragon = () => {
  const skin = '#b81c1c', lit = '#e0442c', dark = '#6a0e0e', horn = '#2e1f18', glow = '#ff8a1a', wing = '#7a1410', tooth = '#fff3dc';
  const seam = (d: string, w = 2.5) => line(d, glow, w) + line(d, '#fff3b0', w * 0.4);
  const k = 1.1;
  let s = '';
  s += path('M60 140 L8 40 L28 58 L26 14 L50 50 L66 8 L76 62 L96 30 L92 100 Z', wing) + path('M60 140 L26 14 L50 50 L66 8 Z', '#96201a');
  s += line('M60 140 L26 14 M60 140 L66 8 M62 138 L96 30', '#4a0808', 3);
  s += path('M-5 205 Q6 150 52 138 Q100 134 132 205 Z', skin) + path('M-5 205 Q6 150 52 138 Q30 156 22 205Z', lit);
  s += path('M40 205 Q48 165 76 152 Q100 160 108 205 Z', dark);
  s += seam('M30 170 L48 160 M60 172 L78 160 M86 176 L100 166 M22 192 L40 184');
  s += path('M48 160 Q46 112 88 82 L112 94 Q86 118 96 170 Z', skin) + path('M48 160 Q46 112 88 82 L94 86 Q60 116 60 162Z', lit);
  s += path('M70 158 Q66 126 92 100 L104 106 Q84 128 90 160 Z', dark);
  s += seam('M74 148 L90 142 M76 132 L92 126 M82 116 L98 112');
  let h = '';
  h += path('M14 -24 Q-20 -44 -62 -50 Q-28 -34 -14 -14 Z', horn) + line('M10 -24 Q-20 -42 -56 -48', glow, 2);
  h += path('M-4 -8 Q-34 -16 -58 -4 Q-30 0 -12 6 Z', horn) + line('M-6 -6 Q-32 -12 -52 -5', '#6a4a3a', 1.6);
  h += path('M-20 8 L4 6 L52 36 L58 46 L46 48 L0 30 L-22 20 Z', dark) + path('M-20 8 L4 6 L52 36 L40 36 L0 18Z', skin);
  h += path('M4 6 L68 -2 L54 38 L4 10 Z', '#3a0604') + path('M10 8 L60 2 L48 30 Z', '#ff5a14', 'opacity="0.8"');
  h += path('M40 16 L175 -42 Q228 25 175 88 Z', '#ff4a10', 'opacity="0.55"') + path('M40 16 L170 -24 Q205 22 170 66 Z', '#ffb02a') + path('M44 16 L155 0 Q170 20 155 36 Z', '#fff6c0', 'opacity="0.9"');
  for (const x of [14, 26, 38, 50, 61]) { const y = 6 - (8 * (x - 4)) / 64; h += path(`M${x - 4} ${y} L${x} ${y + 9} L${x + 4} ${y - 0.5}Z`, tooth); }
  for (const x of [16, 28, 40, 50]) { const y = 10 + (26 * (x - 4)) / 48; h += path(`M${x - 4} ${y} L${x} ${y - 9} L${x + 4} ${y + 1.5}Z`, tooth); }
  h += path('M-30 -10 L-10 -28 L24 -27 L58 -17 L74 -10 L72 -2 L40 1 L4 6 L-26 8 Z', skin);
  h += path('M-30 -10 L-10 -28 L24 -27 L58 -17 L74 -10 L40 -14 L4 -16 L-20 -8Z', lit);
  h += path('M30 -25 L36 -34 L40 -23Z M46 -20 L52 -28 L55 -18Z', horn);
  h += path('M-26 6 L-8 -6 L10 0 L4 6 Z', dark) + seam('M-20 -2 L-4 -12 L14 -12', 2);
  const e = `M18 -17 L43 ${-16 + 6 * k} L33 -6 Z`;
  h += ell(31, -11, 16, 9, 'rgba(255,210,60,0.3)') + path(e, '#ffd23a') + path(`M22 -15.5 L38 ${-15 + 5 * k} L32 -8.5Z`, '#fff3b0') + line(`M30 ${-15 + 3 * k} L31 -8`, '#1a0e0a', 2.4);
  h += path(`M10 ${-24 - 3 * k} L52 ${-24 + 9 * k} L46 ${-18 + 7 * k} L16 -19 Z`, dark);
  h += circ(68, -9, 1.8, '#1a0e0a');
  s += `<g transform="translate(96 84) rotate(-10) scale(1.05)">${h}</g>`;
  for (const [x, y, r] of [[30, 80, 2], [150, 150, 2.5], [170, 130, 1.6], [24, 120, 1.4], [130, 40, 1.8]]) s += circ(x, y, r, '#ffb02a', 'opacity="0.8"');
  return s;
};
const searra_dragon: Portrait = { bg: ['#ffa24a', '#300604'], art: dragon() };

const rex: Portrait = { bg: ['#5ee896', '#0a3022'], art:
  rays(100, 96, 'rgba(255,255,255,0.07)', 12) +
  // skateboard slung behind him
  path('M30 18 Q14 22 18 40 L22 50 L170 136 Q186 140 190 124 L186 112 L40 26Z', '#f97316') + path('M22 50 L170 136 Q186 140 190 124 L188 118 L20 44Z', '#c2500c') +
  line('M36 32 L178 114', '#1f2937', 12) + line('M40 30 L170 105', 'rgba(255,255,255,0.14)', 3) +
  [[58, 22], [40, 54], [178, 98], [160, 130]].map(([x, y]) => circ(x, y, 9.5, '#fde047') + path(`M${x} ${y - 9.5} A9.5 9.5 0 0 1 ${x} ${y + 9.5} A5 9.5 0 0 0 ${x} ${y - 9.5}Z`, '#d6a80c') + circ(x, y, 3, '#7c5a06')).join('') +
  // suit jacket, shirt, tie
  path('M-4 204 Q4 150 64 142 L136 142 Q196 150 204 204Z', '#2456e6') + path('M100 142 L136 142 Q196 150 204 204 L120 204Z', '#17389e') +
  path('M74 142 L100 204 L126 142Z', '#f8fafc') + path('M100 142 L126 142 L100 204Z', '#cfd8e6') +
  path('M74 142 L92 186 L60 160Z', '#1a3fae') + path('M126 142 L108 186 L140 160Z', '#102a78') +
  path('M94 146 L106 146 L110 186 L100 200 L90 186Z', '#e53030') + path('M100 146 L106 146 L110 186 L100 200Z', '#a81c1c') + path('M94 146 L106 146 L104 157 L96 157Z', '#8a1414') +
  // name badge
  path('M140 168 L170 168 L170 184 L140 184Z', '#fde047') + line('M145 173 L158 173 M145 179 L165 179', '#854d0e', 2) +
  // head
  path('M89 122 L111 122 L111 148 L89 148Z', '#d9a57a') + path('M89 134 Q100 146 111 134 L111 126 L89 126Z', '#b07a54') +
  ell(65, 98, 6.5, 10, '#f0c29a') + ell(135, 98, 6.5, 10, '#cf9a72') +
  path('M66 90 Q66 130 100 142 Q134 130 134 90 Q132 58 100 56 Q68 58 66 90Z', '#f6caa2') +
  path('M100 56 Q132 58 134 90 Q134 130 100 142 Q122 126 121 96 Q120 70 100 56Z', '#dba47c') +
  both(ell(78, 112, 7, 4, 'rgba(230,110,100,0.3)')) +
  // big sales grin
  path('M80 116 Q100 140 120 116 Q100 124 80 116Z', '#7a1e1e') + path('M82 117.5 Q100 126 118 117.5 Q112 127 100 128 Q88 127 82 117.5Z', '#ffffff') +
  path('M100 98 L96 110 L104 110Z', 'rgba(180,110,80,0.55)') +
  // eyes: two flat, slanted slits
  line('M73 94 L93 98 M127 94 L107 98', '#2a1a14', 4.2) + line('M72 86 Q82 82 94 88 M128 86 Q118 82 106 88', '#5a3a20', 3) +
  // backwards cap
  path('M120 60 Q148 54 160 70 Q144 74 128 76Z', '#0e6a30') +
  path('M64 86 Q62 48 100 46 Q138 48 136 86 Q100 74 64 86Z', '#1eb858') + path('M100 46 Q138 48 136 86 Q124 80 114 78 Q120 58 100 46Z', '#12843c') +
  path('M70 72 Q74 54 96 50 Q82 58 80 74Z', '#7af0a4') + circ(100, 47, 3.4, '#0e6a30') +
  path('M88 68 Q100 60 112 68 Q100 66 88 68Z', '#0e6a30') +
  spark(172, 52, 9, '#fef08a') + spark(18, 150, 7, '#d4ffe2') + spark(30, 96, 4, '#fef08a'),
};

const burdock: Portrait = {
    bg: ['#d9f99d', '#14532d'],
    art: `<g stroke="none">` +
      // sun rays behind him
      [-60, -30, 0, 30, 60].map((a) => `<g transform="translate(100 96) rotate(${a})">${path('M-7 -70 L0 -118 L7 -70Z', 'rgba(254,240,138,0.55)')}</g>`).join('') +
      // moss cloak
      path('M-6 206 Q2 150 62 140 L138 140 Q198 150 206 206Z', '#3f8f4a') +
      path('M100 140 L138 140 Q198 150 206 206 L100 206Z', '#2a6335') +
      both(path('M30 160 Q40 152 52 158 Q44 168 30 160Z', '#86efac')) + path('M70 176 Q82 168 92 176 Q82 184 70 176Z', '#86efac') +
      // neck and bark face
      path('M84 120 L116 120 L118 148 L82 148Z', '#6b4226') +
      path('M62 92 Q62 130 100 146 Q138 130 138 92 Q136 62 100 60 Q64 62 62 92Z', '#a06a3c') +
      path('M100 60 Q136 62 138 92 Q138 130 100 146Z', '#7c4f2b') +
      // bark grain
      line('M76 84 Q74 100 80 116 M122 80 Q126 98 120 118', '#5b3a1f', 2.5) +
      // leaf beard
      [[66, 118, 100, 34], [78, 130, 95, 36], [92, 138, 90, 38], [108, 138, 90, 38], [122, 130, 85, 36], [134, 118, 80, 34]].map(([x, y, a, l], k) =>
        `<g transform="translate(${x} ${y}) rotate(${a})">${path(`M0 0 Q${l * 0.5} ${-l * 0.36} ${l} 0 Q${l * 0.5} ${l * 0.36} 0 0Z`, k < 3 ? '#4ade80' : '#22a355')}</g>`).join('') +
      // nose and a gentle smile
      path('M96 96 L92 114 L106 114Z', '#8a5a36') + path('M100 96 L106 114 L100 114Z', '#5b3a1f') +
      line('M88 122 Q100 130 112 122', '#4a2c17', 3.5) +
      // eyes: glowing green with halos, heavy bark brows
      both(circ(82, 94, 11, 'rgba(190,242,100,0.35)') + circ(82, 94, 6.5, '#bef264') + circ(82, 94, 3, '#f7fee7')) +
      path('M68 84 L94 82 L92 88 L70 90Z', '#5b3a1f') + path('M132 84 L106 82 L108 88 L130 90Z', '#4a2c17') +
      // straw hat: wide brim, crown, green band
      ell(100, 66, 82, 17, '#e8c66a') + path('M100 49 Q182 50 182 66 Q182 83 100 83Z', '#c79f45') +
      path('M62 64 Q62 26 100 24 Q138 26 138 64 Q100 54 62 64Z', '#f0d37f') + path('M100 24 Q138 26 138 64 Q118 58 100 57Z', '#cfa84c') +
      path('M62 60 Q100 48 138 60 L138 66 Q100 56 62 66Z', '#15803d') +
      line('M74 40 Q80 36 86 40 M96 34 Q102 30 108 34', '#b8892f', 2) +
      // a sprout tucked in the band
      line('M132 56 Q136 40 132 26', '#166534', 4) +
      path('M132 28 Q118 20 110 6 Q128 6 132 28Z', '#4ade80') + path('M132 30 Q146 22 156 10 Q138 8 132 30Z', '#22a355') +
      // drifting seeds
      spark(24, 60, 6, '#fef9c3') + spark(176, 120, 5, '#fef9c3') + circ(30, 112, 4, '#fde68a') + circ(170, 40, 3.5, '#fde68a') +
      '</g>',
  };

/** A cog outline for backgrounds and props: `n` teeth round (x, y), radius r. */
const cog = (x: number, y: number, r: number, n: number, fill: string, hole = 'rgba(0,0,0,0)', turn = 0) => {
  const p: string[] = [];
  for (let k = 0; k < n * 4; k++) {
    const a = turn + (k * Math.PI * 2) / (n * 4), rr = k % 4 === 1 || k % 4 === 2 ? r * 1.25 : r;
    p.push(`${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`);
  }
  return `<polygon points="${p.join(' ')}" fill="${fill}"/>` + circ(x, y, r * 0.4, hole);
};

const tilly: Portrait = {
  bg: ['#5eead4', '#0b3440'],
  art:
    // big faint cogs turning behind her
    cog(36, 52, 34, 10, 'rgba(255,255,255,0.10)', 'rgba(11,52,64,0.35)') + cog(168, 78, 26, 8, 'rgba(255,255,255,0.09)', 'rgba(11,52,64,0.35)', 0.3) +
    // hair bun behind the head, copper
    circ(134, 46, 20, '#c2531f') + circ(128, 42, 12, '#e0763a') +
    // shoulders: green work shirt, leather apron with straps
    path('M-4 206 Q4 150 64 140 L136 140 Q196 150 204 206Z', '#2f7d5b') + path('M100 140 L136 140 Q196 150 204 206 L100 206Z', '#1f5a41') +
    path('M64 158 L136 158 L142 206 L58 206Z', '#9a5b2c') + path('M100 158 L136 158 L142 206 L100 206Z', '#7a4520') +
    line('M64 158 L76 140 M136 158 L124 140', '#5e3416', 6) +
    // apron pocket with a wrench and a screwdriver sticking out
    path('M80 178 L120 178 L118 200 L82 200Z', '#7a4520') +
    path('M88 178 L90 160 L95 160 L94 178Z', '#9aa7b4') + circ(92.5, 158, 5, '#9aa7b4') + circ(92.5, 155, 2.5, '#7a4520') +
    path('M106 178 L107 166 L111 166 L111 178Z', '#facc15') + line('M109 166 L109 156', '#cbd5e1', 2.5) +
    // neck and face
    path('M90 120 L110 120 L110 146 L90 146Z', '#e7b48a') + path('M90 132 Q100 144 110 132 L110 124 L90 124Z', '#c98e64') +
    path('M66 92 Q66 132 100 142 Q134 132 134 92 Q132 60 100 58 Q68 60 66 92Z', '#f8d2b0') +
    path('M100 58 Q132 60 134 92 Q134 132 100 142 Q122 126 121 96 Q120 72 100 58Z', '#e2b28a') +
    // freckles and cheeks
    both(ell(78, 114, 7, 4, 'rgba(240,120,100,0.32)') + circ(76, 108, 1.3, '#b8714a') + circ(81, 110, 1.3, '#b8714a') + circ(78, 104, 1.1, '#b8714a')) +
    // eyes: bright and curious
    both(ell(84, 98, 6, 7, '#ffffff') + circ(85, 99, 4, '#1f8a70') + circ(86.5, 97.5, 1.6, '#ffffff')) +
    line('M74 88 Q84 83 93 88 M126 88 Q116 83 107 88', '#8a3a12', 3) +
    // nose and a grin with a gap tooth
    path('M100 102 L96 112 L104 112Z', 'rgba(190,120,90,0.55)') +
    path('M86 120 Q100 134 114 120 Q100 125 86 120Z', '#8a2a1a') + path('M88 121 Q100 127 112 121 Q100 125 88 121Z', '#ffffff') +
    // fringe: messy copper bangs
    path('M64 92 Q60 56 100 52 Q140 56 136 92 Q128 74 118 72 Q112 84 100 78 Q90 86 82 74 Q72 80 64 92Z', '#e0763a') +
    path('M100 52 Q140 56 136 92 Q128 74 118 72 Q114 60 100 52Z', '#b94d1c') +
    path('M70 78 Q76 60 96 56 Q82 66 78 80Z', '#f6a46b') +
    // brass goggles pushed up on her forehead
    line('M62 70 Q100 58 138 70', '#5e3416', 6) +
    both(circ(84, 66, 13, '#b8862e') + circ(84, 66, 9, '#5ec8d8') + circ(80, 62, 3.5, 'rgba(255,255,255,0.85)')) +
    path('M96 66 L104 66 L104 70 L96 70Z', '#7c5a1e') +
    // Bolt peeking in at bottom right: brass barrel body, round head, snout, floppy ear, glowing eye, wind-up key
    circ(178, 184, 26, '#b8862e') + circ(172, 178, 19, '#d4a64a') + circ(166, 192, 2.5, '#7c5a1e') + circ(184, 196, 2.5, '#7c5a1e') +
    line('M190 160 L198 146', '#5b4214', 4.5) + circ(193, 142, 5.5, '#fcd34d') + circ(202, 150, 5.5, '#fcd34d') +
    line('M140 170 Q150 182 160 186', '#2f7d5b', 5) +
    circ(150, 158, 18, '#b8862e') + circ(146, 154, 14, '#d4a64a') +
    ell(130, 166, 11, 8, '#d4a64a') + ell(132, 169, 9, 5, '#b8862e') + circ(121, 164, 4, '#2a1a08') +
    path('M154 142 Q170 136 172 158 Q164 156 158 154Z', '#7c5a1e') +
    circ(142, 152, 7, 'rgba(252,211,77,0.45)') + circ(142, 152, 3.8, '#fcd34d') + circ(143, 151, 1.4, '#fffbeb') +
    // sparks
    spark(30, 140, 7, '#fef3c7') + spark(176, 30, 8, '#fef3c7') + spark(20, 98, 4, '#fde68a'),
};

/** The Great Sage: golden fur, a peach-pale face, a gold circlet, and a red staff with gold caps over his shoulder. */
const sage: Portrait = {
  bg: ['#fcd34d', '#7c1d12'],
  art: `<g stroke="none">` +
    rays(100, 96, 'rgba(255,240,190,0.10)', 14) +
    // drifting clouds
    [[34, 150, 1], [168, 58, 0.8], [26, 54, 0.7]].map(([x, y, k]) => ell(x, y, 22 * k, 9 * k, 'rgba(255,255,255,0.35)') + ell(x + 12 * k, y - 6 * k, 13 * k, 9 * k, 'rgba(255,255,255,0.35)')).join('') +
    // the staff behind him, red with gold caps
    line('M20 184 L184 20', '#b91c1c', 13) + line('M22 180 L180 22', 'rgba(255,140,120,0.35)', 4) +
    line('M14 190 L32 172 M172 32 L190 14', '#fbbf24', 15) +
    // red-and-gold armour, fur collar
    path('M-4 206 Q4 150 62 142 L138 142 Q196 150 204 206Z', '#dc2626') + path('M100 142 L138 142 Q196 150 204 206 L100 206Z', '#991b1b') +
    path('M60 150 Q100 170 140 150 L138 160 Q100 180 62 160Z', '#fbbf24') + path('M100 170 Q122 166 138 160 L140 150 Q120 162 100 164Z', '#d49a12') +
    path('M62 142 Q80 132 100 140 Q120 132 138 142 Q120 152 100 148 Q80 152 62 142Z', '#c2873a') +
    // ears
    both(circ(58, 98, 13, '#b7742e') + circ(58, 98, 7, '#f3c9a0')) +
    // golden fur head
    path('M62 96 Q60 50 100 48 Q140 50 138 96 Q138 136 100 146 Q62 136 62 96Z', '#c98a3c') +
    path('M100 48 Q140 50 138 96 Q138 136 100 146 Q126 128 126 94 Q124 62 100 48Z', '#a56a28') +
    // tufts on the crown
    path('M80 56 L84 34 L92 52 L100 30 L108 52 L116 34 L120 56Z', '#c98a3c') + path('M100 30 L108 52 L116 34 L120 56 L100 52Z', '#a56a28') +
    // peach-pale face mask (heart shaped) and muzzle
    path('M70 92 Q72 74 88 76 Q100 80 112 76 Q128 74 130 92 Q132 126 100 138 Q68 126 70 92Z', '#f6d3ae') +
    path('M100 80 Q112 76 128 76 Q132 92 130 104 Q128 128 100 138Z', '#e3b78c') +
    ell(100, 120, 18, 12, '#f9e0c4') +
    // nose and a sly grin
    ell(100, 110, 6, 3.6, '#5b3416') +
    path('M84 122 Q100 134 118 120 Q102 128 84 122Z', '#5b2410') +
    // eyes: gold irises with a hot glow, sharp brows
    both(circ(84, 96, 10, 'rgba(255,190,40,0.35)') + ell(84, 96, 7, 5.5, '#fff7db') + circ(85, 96, 3.6, '#f59e0b') + circ(85, 96, 1.6, '#3a1a06')) +
    path('M70 86 L94 84 L92 89 L72 92Z', '#7a4416') + path('M130 86 L106 84 L108 89 L128 92Z', '#5e320f') +
    // the gold circlet
    path('M64 76 Q100 60 136 76 L136 84 Q100 68 64 84Z', '#fbbf24') + path('M100 68 Q118 70 136 76 L136 84 Q118 76 100 74Z', '#d49a12') +
    circ(100, 70, 4.5, '#ef4444') + both(path('M64 76 Q56 78 54 88 Q60 84 64 84Z', '#fbbf24')) +
    spark(170, 150, 8) + spark(34, 26, 6) + spark(152, 104, 4, '#fde68a') +
    '</g>',
};


// ---- Gauntlet bosses (Roger, Dec 3): drawn in the older outlined style, so their art carries its own ink outline. ----
const O = '#241a14'; // ink outline (boss art only)
const NS = 'stroke="none"';
const HI = 'rgba(255,255,255,0.35)';
const rect = (x: number, y: number, w: number, h: number, fill: string, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${fill}" ${extra}/>`;
const BOSS_ART_RAW: Record<string, Portrait> = {
  // Morwen, the Lich: a hooded skull with cold blue eye-fires, a jagged bone crown and a frosted collar.
  morwen: {
    bg: ['#3fa0b8', '#0c1d2e'],
    art:
      // robe and frost collar
      path('M10 204 Q20 140 100 132 Q180 140 190 204Z', '#2f2a4a') +
      both(path('M36 160 L58 132 L66 168 L84 136 L90 172Z', '#bfe8f2')) +
      // hood
      path('M30 150 Q20 40 100 22 Q180 40 170 150 Q150 120 140 90 Q100 70 60 90 Q50 120 30 150Z', '#3c3560') +
      path('M48 120 Q44 56 96 34 Q62 66 60 110Z', 'rgba(255,255,255,0.18)', NS) +
      // skull
      path('M62 104 Q60 64 100 60 Q140 64 138 104 Q138 128 124 138 L122 156 L78 156 L76 138 Q62 128 62 104Z', '#e9e4d4') +
      // eye sockets with blue fire
      both(path('M70 98 Q84 88 94 102 Q86 116 72 110Z', '#1a1428') + circ(84, 102, 6, '#7ff0ff', NS) + circ(84, 100, 2.5, '#ffffff', NS)) +
      path('M94 118 L100 110 L106 118 L100 124Z', '#1a1428') +
      // teeth
      [80, 90, 100, 110, 120].map((x) => rect(x - 4, 140, 8, 12, '#f8f4e6', 'stroke-width="2.5"')).join('') +
      // bone crown
      path('M66 66 L72 40 L82 60 L92 30 L100 56 L108 30 L118 60 L128 40 L134 66 Q100 54 66 66Z', '#d8cfb2') +
      circ(100, 50, 6, '#7ff0ff', 'stroke-width="3"') +
      spark(150, 52, 10, '#bff6ff') + spark(44, 70, 7, '#bff6ff'),
  },

  // The Clockwork Colossus: a riveted brass head with a furnace mouth, one big lens eye and gears on its shoulders.
  colossus: {
    bg: ['#c98a2e', '#3a210c'],
    art:
      // shoulders with gears
      path('M-4 204 Q0 140 60 132 L140 132 Q200 140 204 204Z', '#7a5a2a') +
      both(circ(30, 150, 26, '#b08a3a') + circ(30, 150, 9, '#5a4020') +
        [0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const a = (k * Math.PI) / 4; return rect(30 + Math.cos(a) * 28 - 5, 150 + Math.sin(a) * 28 - 5, 10, 10, '#b08a3a', 'stroke-width="3"'); }).join('')) +
      // head block
      path('M48 54 L152 54 L160 140 L40 140Z', '#c9a24a') +
      path('M56 62 L100 62 L96 76 L58 76Z', HI, NS) +
      // rivets
      [56, 76, 124, 144].map((x) => circ(x, 64, 4, '#7a5a2a', 'stroke-width="2.5"')).join('') +
      [52, 148].map((x) => circ(x, 122, 4, '#7a5a2a', 'stroke-width="2.5"')).join('') +
      // lens eye and a small eye
      circ(78, 92, 20, '#2a2a36') + circ(78, 92, 13, '#ff7a1a', 'stroke-width="3"') + circ(74, 88, 4, '#ffe6a0', NS) +
      circ(128, 92, 11, '#2a2a36') + circ(128, 92, 6, '#ff7a1a', NS) +
      // furnace mouth grille
      rect(66, 112, 68, 22, '#2a1a10') +
      [76, 88, 100, 112, 124].map((x) => line(`M${x} 114 L${x} 132`, '#ff9a3a', 4)).join('') +
      // smokestacks
      both(rect(56, 22, 16, 34, '#5a4a3a') + circ(64, 16, 9, 'rgba(200,200,210,0.5)', NS) + circ(70, 6, 7, 'rgba(200,200,210,0.35)', NS)),
  },

  // Vyraxis, the Ember Dragon: a crimson dragon head with swept-back horns, a gold eye and smoke curling from the nostrils.
  vyraxis: {
    bg: ['#e8552a', '#3a0c08'],
    art:
      // neck
      path('M60 204 Q70 150 100 140 Q140 150 150 204Z', '#9a1f1a') +
      [0, 1, 2].map((k) => path(`M${82 + k * 4} ${178 - k * 16} Q100 ${170 - k * 16} ${118 - k * 4} ${178 - k * 16}`, 'none', `stroke="#f2b631" stroke-width="4"`)).join('') +
      // horns
      both(path('M70 70 Q30 50 14 10 Q50 34 80 56Z', '#3a2a24') + path('M66 86 Q28 86 8 62 Q44 70 70 76Z', '#3a2a24')) +
      // head and snout
      path('M56 96 Q56 52 100 48 Q144 52 144 96 Q150 130 128 150 Q100 166 72 150 Q50 130 56 96Z', '#c0281f') +
      path('M70 126 Q100 118 130 126 Q132 150 100 160 Q68 150 70 126Z', '#d8462f') +
      // spines on the brow
      path('M92 48 L100 26 L108 48Z', '#f2b631') +
      // eyes
      both(path('M66 92 Q80 80 92 94 Q80 102 66 92Z', '#ffd84d') + line('M80 86 L80 98', O, 4) + line('M60 80 L92 88', O, 6)) +
      // nostrils and smoke
      both(ell(88, 138, 5, 3.5, '#4a0c08', NS)) +
      circ(70, 172, 9, 'rgba(80,60,60,0.45)', NS) + circ(132, 170, 9, 'rgba(80,60,60,0.45)', NS) +
      // teeth
      both(path('M78 152 L82 162 L86 153Z', '#fff4d6', 'stroke-width="2.5"')) +
      spark(168, 128, 11, '#ffd84d') + spark(30, 132, 8, '#ff9a3a'),
  },

  // The Hollow King: an empty, shadow-filled helm under a tall dark crown, two pale points of light for eyes.
  hollowking: {
    bg: ['#6a4ea0', '#120a22'],
    art:
      // cloak and pauldrons
      path('M-4 204 Q4 140 64 134 L136 134 Q196 140 204 204Z', '#2a2238') +
      both(path('M-6 204 Q-2 140 58 132 Q66 166 46 204Z', '#4a4060') + circ(30, 168, 6, '#c9a24a', 'stroke-width="3"')) +
      // helm
      path('M52 150 Q44 70 100 58 Q156 70 148 150 Q126 140 100 140 Q74 140 52 150Z', '#5a5470') +
      path('M62 120 Q60 78 94 66 Q72 86 72 118Z', HI, NS) +
      // face slit full of shadow
      path('M70 92 L130 92 L124 132 Q100 142 76 132Z', '#08060e') +
      both(circ(86, 108, 5, '#e8e4ff', NS) + circ(86, 108, 10, 'rgba(232,228,255,0.25)', NS)) +
      // crown
      path('M56 68 L62 18 L78 48 L90 8 L100 40 L110 8 L122 48 L138 18 L144 68 Q100 54 56 68Z', '#2a2238') +
      path('M58 66 Q100 54 142 66 L142 74 Q100 62 58 74Z', '#c9a24a') +
      both(circ(90, 8, 4, '#c084fc', NS) + circ(62, 18, 4, '#c084fc', NS)) +
      circ(100, 64, 6, '#c084fc', 'stroke-width="3"'),
  },
};
const BOSS_ART: Record<string, Portrait> = Object.fromEntries(Object.entries(BOSS_ART_RAW).map(([id, p]) =>
  [id, { ...p, art: `<g stroke="${O}" stroke-width="5">${p.art}</g>` }]));


export const CHAMPION_ART: Record<string, Portrait> = { brakka, lyra, pebble, wren, kesh, varro, fizzwick, hektor, searra, searra_dragon, rex, burdock, tilly, sage, ...BOSS_ART };

/** A full SVG document for one champion portrait, `px` pixels square and clipped to a circle. Null if there is no art. */
export function championSvg(id: string, px = 256): string | null {
  const p = CHAMPION_ART[id];
  if (!p) return null;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="${px}" height="${px}">` +
    `<defs><radialGradient id="bg-${id}" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="${p.bg[0]}"/><stop offset="1" stop-color="${p.bg[1]}"/></radialGradient>` +
    `<clipPath id="c-${id}"><circle cx="100" cy="100" r="100"/></clipPath></defs>` +
    `<g clip-path="url(#c-${id})"><rect width="200" height="200" fill="url(#bg-${id})"/>` +
    `<g stroke="none" stroke-linejoin="round" stroke-linecap="round">${p.art}</g></g></svg>`;
}
