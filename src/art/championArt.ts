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

const wren: Portrait = { bg: ['#fbe59a', '#a3641c'], art:
  rays(106, 100, 'rgba(255,255,255,0.10)', 10) +
  // leaves on the wind
  [[24, 150, 30], [176, 150, -40], [30, 30, 60], [150, 20, 10]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">${path('M0 0 Q8 -8 18 0 Q8 8 0 0Z', '#6fae3c')}${path('M0 0 Q8 4 18 0 Q8 8 0 0Z', '#3f7d2a')}</g>`).join('') +
  // quiver and arrows over the right shoulder
  line('M150 112 L166 40 M164 118 L186 56', '#6b4426', 4.5) +
  path('M160 62 L153 34 L172 26 L175 54Z', '#ea4444') + path('M166 46 L172 26 L175 54Z', '#a82228') +
  path('M178 76 L174 50 L191 46 L191 70Z', '#fff3d6') + path('M184 60 L191 46 L191 70Z', '#cdb98c') +
  // hood and cloak
  path('M28 204 Q28 112 56 70 Q82 32 112 36 Q158 44 162 112 Q168 160 174 204Z', '#2f8040') +
  path('M112 36 Q158 44 162 112 Q168 160 174 204 L140 204 Q150 150 146 110 Q142 60 112 36Z', '#1c5229') +
  path('M44 196 Q38 118 62 80 Q82 50 106 44 Q70 82 68 196Z', '#58a85c') +
  // hood opening, neck, face
  ell(106, 116, 39, 45, '#11301c') +
  path('M94 150 L118 150 L116 172 L106 180 L96 172Z', '#dba882') +
  ell(106, 122, 31, 36, '#f6cda6') + path('M106 86 Q138 90 137 124 Q136 152 108 158 Q126 142 124 116 Q122 98 106 86Z', '#dfae88') +
  path('M76 114 Q80 92 106 86 Q134 90 137 114 Q120 100 106 102 Q90 100 76 114Z', '#b98672') +
  // hair
  path('M72 114 Q82 76 124 82 Q142 88 140 114 Q124 96 108 110 Q94 98 72 114Z', '#d0582a') +
  path('M108 110 Q124 96 140 114 Q142 88 124 82 Q132 96 108 110Z', '#9c3a1c') + path('M80 100 Q90 86 106 86 Q94 92 88 104Z', '#f08a4a') +
  path('M134 112 Q152 148 132 180 L122 170 Q134 148 130 124Z', '#b84a22') + path('M138 124 Q148 150 132 180 Q140 152 134 124Z', '#8a3018') +
  // eyes, brows, freckles, smirk
  [93, 119].map((x) => ell(x, 125, 6.5, 8, '#fff') + ell(x + 0.6, 125.5, 5, 6.6, '#2a9a4a') + ell(x + 0.6, 126.5, 2.6, 3.6, '#12381e') + circ(x + 2.2, 122.6, 2, '#fff') + line(`M${x - 7} 120 Q${x} 115 ${x + 7} 119`, '#3a2018', 2.2)).join('') +
  line('M84 112 Q92 108 100 111 M112 111 Q120 107 128 109', '#8a3018', 3.4) +
  [[88, 138], [95, 141], [91, 144], [118, 141], [125, 138], [122, 144]].map(([x, y]) => circ(x, y, 1.4, '#c9825a')).join('') +
  path('M104 130 L102 138 L108 138Z', 'rgba(180,110,80,0.6)') +
  line('M97 147 Q108 154 118 145', '#8f3e34', 3) +
  // clasp
  path('M92 178 L106 166 L120 178 L106 192Z', '#f6c544') + path('M106 166 L120 178 L106 192Z', '#c9902a') + circ(106, 178, 3.4, '#fff3c0') +
  // feather
  path('M112 40 Q138 4 174 12 Q162 40 126 58Z', '#ea4444') + path('M118 50 Q146 28 174 12 Q162 40 126 58Z', '#a82228') + line('M118 50 Q144 28 170 14', '#ffd0c0', 1.6) +
  // bow
  line('M50 18 Q-4 100 42 186', '#6b4020', 11) + line('M50 18 Q-4 100 42 186', '#c08a50', 6) + line('M46 26 Q6 96 36 170', 'rgba(255,230,180,0.6)', 2) +
  line('M50 18 L42 186', '#fff3d6', 1.8),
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

/** Shared adult head: neck, face with a shaded right side and a shadow under the chin. */
const head = (skin: string, shade: string, deep: string) =>
  path('M88 122 L112 122 L112 150 L88 150Z', shade) + path('M88 136 Q100 148 112 136 L112 128 L88 128Z', deep) +
  path('M66 92 Q66 132 100 146 Q134 132 134 92 Q132 58 100 56 Q68 58 66 92Z', skin) +
  path('M100 56 Q132 58 134 92 Q134 132 100 146 Q122 130 121 98 Q120 70 100 56Z', shade);
const eye = (x: number, y: number, iris: string, slit = false) =>
  path(`M${x - 9} ${y + 1} Q${x} ${y - 7} ${x + 9} ${y} Q${x} ${y + 6} ${x - 9} ${y + 1}Z`, '#fff') +
  (slit ? circ(x, y, 4.4, iris) + ell(x, y, 1.4, 4.2, '#1a0e0a') : circ(x, y, 3.8, iris) + circ(x, y, 1.7, '#14101a')) + circ(x + 1.6, y - 1.8, 1.2, '#fff') +
  line(`M${x - 9.5} ${y + 0.5} Q${x} ${y - 7.5} ${x + 9.5} ${y - 0.5}`, '#2a1a1e', 2.2);

const varro: Portrait = { bg: ['#6f97c2', '#131c30'], art:
  rays(100, 90, 'rgba(255,255,255,0.06)', 10) +
  // crossed swords behind her
  both(line('M30 196 L150 26', '#8794a6', 11) + line('M28 193 L148 23', '#e6edf4', 5) + 
    line('M52 148 L80 168', '#d4a72c', 8) + line('M38 176 L24 196', '#3a2a1a', 8)) +
  // hair behind
  path('M58 96 Q50 150 70 170 L130 170 Q150 150 142 96 Q140 52 100 48 Q60 52 58 96Z', '#122042') +
  // coat, pauldron, bandolier
  path('M-4 204 Q6 150 66 144 L134 144 Q194 150 204 204Z', '#7a4a30') + path('M100 144 L134 144 Q194 150 204 204 L120 204Z', '#553220') +
  path('M76 144 L100 176 L124 144 L116 144 L100 164 L84 144Z', '#3a2216') +
  path('M118 144 Q178 144 198 190 Q160 172 122 172Z', '#a9b6c6') + path('M118 144 Q178 144 198 190 Q168 160 122 156Z', '#dfe7ef') + path('M122 164 Q160 164 198 190 Q160 172 122 172Z', '#6f7b8c') +
  path('M42 158 L150 204 L132 204 L38 172Z', '#2e2014') +
  [70, 92, 114].map((x, i) => path(`M${x} ${174 + i * 9} l6 -24 l6 24Z`, '#e6edf4') + path(`M${x + 6} ${150 + i * 9} l6 24 l-6 0Z`, '#9aa8b8')).join('') +
  head('#ecb692', '#cf9070', '#a8694e') +
  both(ell(79, 119, 7, 4, 'rgba(214,96,96,0.3)')) +
  path('M90 128 Q100 134 110 128 Q100 131 90 128Z', '#a84444') + line('M90 128 Q100 132 110 128', '#8a3030', 2.4) +
  path('M100 100 L96 115 L104 115Z', 'rgba(170,100,80,0.55)') +
  eye(83, 99, '#3b7fc4') + eye(117, 99, '#2f6aa8') +
  line('M72 90 Q82 84 93 90 M107 90 Q118 84 128 90', '#0e1830', 4) +
  // scar over her left eye
  line('M77 80 L88 113', '#b5523b', 3) + line('M77 80 L88 113', 'rgba(255,200,180,0.5)', 1) +
  // fringe, circlet, gem
  path('M64 94 Q58 50 100 46 Q142 50 136 94 Q126 72 108 70 Q96 82 74 80 Q68 86 64 94Z', '#1e3a6e') +
  path('M100 46 Q142 50 136 94 Q126 72 108 70 Q112 56 100 46Z', '#132850') + path('M70 66 Q84 52 104 52 Q86 58 76 72Z', '#4a7ac4') +
  path('M64 74 Q100 62 136 74 L136 81 Q100 69 64 81Z', '#c9d3de') + path('M100 66 Q120 68 136 74 L136 81 Q120 73 100 70Z', '#8794a6') +
  path('M100 59 L108 69 L100 79 L92 69Z', '#e0443a') + path('M100 59 L108 69 L100 69Z', '#ff8a7a') + path('M100 79 L108 69 L100 69Z', '#9a1f1a') +
  // braid over her right shoulder
  [0, 1, 2, 3, 4].map((k) => ell(56 - k * 3, 118 + k * 16, 11.5 - k, 10.5, k % 2 ? '#1a3160' : '#24468a') + path(`M${46 - k * 3} ${116 + k * 16} q10 -8 20 0 q-10 -3 -20 0Z`, 'rgba(120,170,240,0.4)')).join('') +
  path('M36 195 L50 195 L50 203 L36 203Z', '#e0443a'),
};

const fizzwick: Portrait = { bg: ['#f2983a', '#4a1c0c'], art:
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
  // iron faceplate, lit from the left
  path('M68 70 Q100 56 132 70 L130 118 Q122 140 100 146 Q78 140 70 118Z', '#b4bec9') +
  path('M100 60 Q118 62 132 70 L130 118 Q122 140 100 146Z', '#77828f') + path('M70 72 Q82 66 96 63 L96 100 Q80 96 72 100Z', '#e3eaf1') +
  // brow ridge
  path('M68 80 Q100 70 132 80 L132 86 Q100 78 68 86Z', '#59636f') +
  // glowing red eye slits
  both(ell(85, 93, 13, 6, 'rgba(255,60,48,0.22)') + path('M74 88 L96 91 L93 98 L77 96Z', '#14080a') + path('M77 90.5 L94 92.6 L92 96.4 L79 95Z', '#ff3b30') + path('M81 92 L91 93.2 L90 95 L82 94.4Z', '#ffc0a8')) +
  // cheek lines and triangle nose
  line('M74 110 Q80 122 90 128', 'rgba(0,0,0,0.3)', 2.6) + line('M126 110 Q120 122 110 128', 'rgba(0,0,0,0.4)', 2.6) +
  path('M100 92 L110 118 L90 118Z', '#8d98a5') + path('M100 92 L110 118 L100 118Z', '#59636f') +
  // slotted mouth grille
  path('M86 124 L114 124 L112 137 L88 137Z', '#2a3038') + line('M93 126 L93 135 M100 126 L100 135 M107 126 L107 135', '#8d98a5', 2.4) +
  // rivets
  [[76, 76], [124, 76], [75, 116], [125, 116], [100, 65]].map(([x, y]) => circ(x, y, 2.6, '#4a545f') + circ(x - 0.8, y - 0.8, 1, 'rgba(255,255,255,0.6)')).join('') +
  // the satellite: orb with a red eye, solar wings and a targeting beam
  
  path('M140 44 L152 44 L152 56 L140 56Z', '#3a58a8') + path('M178 44 L190 44 L190 56 L178 56Z', '#27407e') + line('M146 44 L146 56 M184 44 L184 56 M140 50 L152 50 M178 50 L190 50', 'rgba(160,200,255,0.5)', 1) +
  circ(165, 50, 13, '#a9b6c6') + path('M165 37 A13 13 0 0 1 165 63 A8 13 0 0 0 165 37Z', '#6f7b8c') + circ(165, 50, 9, 'rgba(255,60,48,0.3)') + circ(165, 50, 5.4, '#ff3b30') + circ(163.6, 48.4, 1.8, '#ffd0c0'),
};

const searra: Portrait = { bg: ['#ffa24a', '#4a0e06'], art:
  rays(100, 96, 'rgba(255,230,150,0.08)', 12) +
  // wings behind
  path('M70 120 Q30 70 -6 40 Q4 80 -2 110 Q14 104 24 118 Q20 136 30 150 Q46 140 60 150Z', '#a32420') +
  line('M70 120 Q34 76 -4 42 M62 128 Q30 112 0 108 M60 138 Q40 134 28 148', '#5a0f0f', 3.5) +
  flip(path('M70 120 Q30 70 -6 40 Q4 80 -2 110 Q14 104 24 118 Q20 136 30 150 Q46 140 60 150Z', '#701414') +
    line('M70 120 Q34 76 -4 42 M62 128 Q30 112 0 108 M60 138 Q40 134 28 148', '#3a0808', 3.5)) +
  // swept-back horns
  path('M70 62 Q48 40 32 10 Q56 28 82 52Z', '#4a3428') + path('M70 62 Q48 40 32 10 Q46 38 74 60Z', '#8a6a52') +
  flip(path('M70 62 Q48 40 32 10 Q56 28 82 52Z', '#2e1f18') + path('M70 62 Q48 40 32 10 Q46 38 74 60Z', '#4a3428')) +
  // hair behind the shoulders
  path('M52 96 Q38 160 60 186 L140 186 Q162 160 148 96 Q146 50 100 44 Q54 50 52 96Z', '#c2261b') +
  path('M100 44 Q146 50 148 96 Q162 160 140 186 L118 186 Q140 150 132 96 Q128 60 100 44Z', '#8a1410') +
  line('M58 110 Q50 150 62 180', '#ff6a3a', 3) +
  // scaled shoulders and gold collar
  path('M-4 204 Q6 152 66 146 L134 146 Q194 152 204 204Z', '#8a221c') + path('M100 146 L134 146 Q194 152 204 204 L116 204Z', '#5e120e') +
  [0, 1, 2].map((r) => [0, 1, 2].map((c) => path(`M${14 + c * 18 + r * 9} ${176 + r * 10 - c * 6} q9 13 18 0Z`, '#d4503a')).join('')).join('') +
  flip([0, 1, 2].map((r) => [0, 1, 2].map((c) => path(`M${14 + c * 18 + r * 9} ${176 + r * 10 - c * 6} q9 13 18 0Z`, '#8f2a20')).join('')).join('')) +
  path('M72 146 Q100 164 128 146 L124 168 Q100 180 76 168Z', '#f0b840') + path('M100 156 Q116 154 128 146 L124 168 Q112 176 100 176Z', '#b8801e') +
  head('#f6c09c', '#d99670', '#b06a4a') +
  // scales on the cheeks
  both(path('M70 104 q5 7 10 0Z M72 114 q5 7 10 0Z', '#e2714a')) +
  line('M89 128 Q102 135 113 125', '#8a2a20', 3) + path('M100 100 L96 115 L104 115Z', 'rgba(180,100,70,0.55)') +
  both(ell(83, 98, 12, 8, 'rgba(255,200,60,0.25)')) + eye(83, 98, '#ffc928', true) + eye(117, 98, '#f2b41e', true) +
  line('M71 88 Q82 81 94 88 M106 88 Q118 81 129 88', '#6a100c', 4) +
  // fringe
  path('M64 94 Q58 48 100 44 Q142 48 136 94 Q128 70 112 66 Q104 80 88 74 Q76 82 64 94Z', '#e83a20') +
  path('M100 44 Q142 48 136 94 Q128 70 112 66 Q112 54 100 44Z', '#a81c12') + path('M70 68 Q82 52 104 50 Q88 58 78 74Z', '#ff8a4a') +
  // a flame cupped in her hand
  circ(164, 152, 34, 'rgba(255,220,100,0.20)') +
  path('M140 204 Q138 186 150 178 Q170 176 180 190 L180 204Z', '#f6c09c') + path('M160 178 Q172 178 180 190 L180 204 L162 204Z', '#d99670') +
  path('M148 182 Q140 156 160 126 Q162 150 170 154 Q174 140 172 126 Q192 156 180 182Z', '#ff6a1a') +
  path('M154 182 Q150 164 162 148 Q164 164 170 166 Q176 174 172 182Z', '#ffd84d') + path('M160 182 Q158 172 164 164 Q168 174 167 182Z', '#fff6c0') +
  spark(186, 114, 7, '#fff1b0') + circ(146, 130, 2, '#ffd84d') + circ(182, 140, 1.6, '#ffd84d'),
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

export const CHAMPION_ART: Record<string, Portrait> = { brakka, lyra, pebble, wren, kesh, varro, fizzwick, hektor, searra, searra_dragon, rex };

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
