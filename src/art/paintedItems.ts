/**
 * Painted item art (Roger, Dec 10 2026: item visual overhaul to match the painted champion portraits).
 * Same layout as itemArt.ts: 100 units per backpack cell in the item's unrotated box, clipped to its cells by artSvg().
 * Style A "Painted": no ink outline, light from the top-left, soft glows on magic parts, a drop shadow added by artSvg().
 * Items without an entry here fall back to their flat drawing in itemArt.ts, restyled by styleSvg().
 */
import { type Ctx, type Draw, NS, poly, path, circ, rect, ell, line, g, spark, star, heartD, glow, spikes2, ball, shade } from './svgKit';

const f = (n: number) => +n.toFixed(1);
/** Shared materials (light from the top-left). */
const GOLD = (c: Ctx, x2 = 0, y2 = 1) => c.lin([[0, '#fff0a8'], [0.5, '#f2b631'], [1, '#8a5208']], 0, 0, x2, y2);
/** Steel with a lit left plane and a shaded right plane, split at the middle (blades, plates). */
const STEEL = (c: Ctx) => c.lin([[0, '#f6f9fc'], [0.47, '#c4cdd9'], [0.53, '#8996a8'], [1, '#56616f']], 0, 0, 1, 0);
const WOOD = (c: Ctx) => c.lin([[0, '#d9a066'], [0.5, '#a86e3c'], [1, '#5e3a1e']], 0, 0, 1, 0);
const LEATHER = (c: Ctx) => c.lin([[0, '#8a5a3a'], [0.5, '#5e3a22'], [1, '#2e1c10']], 0, 0, 1, 0);
const GEM = (c: Ctx, base: string) => c.lin([[0, shade(base, 0.6)], [0.5, base], [1, shade(base, -0.5)]], 0, 0, 1, 1);

export const PAINTED_ART: Record<string, Draw> = {
  wooden_sword: (c) =>
    // blade: lit left plane, shaded right plane, centre ridge
    poly([50, 8, 33, 36, 35, 126, 50, 126], c.lin([[0, '#f6d9a2'], [1, '#d9a564']], 0, 0, 0, 1)) +
    poly([50, 8, 67, 36, 65, 126, 50, 126], c.lin([[0, '#c48d52'], [1, '#93602f']], 0, 0, 0, 1)) +
    line('M50 14 V122', '#fff0cf', 2, 'opacity=".55"') +
    line('M41 46 Q44 80 41 118', '#b78047', 2, 'opacity=".55"') + line('M58 56 Q55 86 59 116', '#6f4420', 2, 'opacity=".5"') +
    line('M49 9 L34 36 L36 120', '#fff4dc', 2, 'opacity=".6"') +
    // guard
    rect(14, 124, 72, 17, c.lin([[0, '#b67c43'], [1, '#5c381c']], 0, 0, 0, 1), 8) + rect(19, 126, 60, 4, '#e0a96a', 2, `${NS} opacity=".7"`) +
    circ(16, 132, 6, c.rad([[0, '#d9a066'], [1, '#6e4322']], 0.35, 0.3)) + circ(84, 132, 6, c.rad([[0, '#d9a066'], [1, '#6e4322']], 0.35, 0.3)) +
    // grip with leather wrap
    rect(41, 141, 18, 36, c.lin([[0, '#6f4a30'], [0.5, '#4a2e1c'], [1, '#26170e']], 0, 0, 1, 0), 3) +
    [146, 155, 164].map((y) => path(`M41 ${y} L59 ${y + 5} L59 ${y + 9} L41 ${y + 4}Z`, '#8f6142', `${NS} opacity=".85"`)).join('') +
    // pommel
    circ(50, 185, 11, c.rad([[0, '#e0a96a'], [0.6, '#9c6633'], [1, '#4e2f17']], 0.35, 0.3)) + circ(46, 181, 3.5, '#fbe2bb', NS),

  health_potion: (c) =>
    glow(c, 50, 64, 48, 44, '#ff3b4a', 0.4) +
    // neck and cork
    rect(40, 17, 20, 20, c.lin([[0, 'rgba(235,245,255,.85)'], [1, 'rgba(160,185,215,.75)']], 0, 0, 1, 0), 3) +
    rect(36, 6, 28, 14, c.lin([[0, '#d9a774'], [1, '#7a4c28']], 0, 0, 0, 1), 4) + rect(39, 8, 14, 3, '#f3d0a4', 1.5, `${NS} opacity=".8"`) +
    // glass bulb
    circ(50, 63, 31, c.rad([[0, 'rgba(240,248,255,.6)'], [1, 'rgba(150,175,210,.55)']], 0.35, 0.3)) +
    // liquid
    path('M21.5 60 Q50 49 78.5 60 A29 29 0 1 1 21.5 60Z', c.rad([[0, '#ff7a7a'], [0.55, '#d81e34'], [1, '#6e0716']], 0.38, 0.3, 0.75), NS) +
    path('M21.5 60 Q50 49 78.5 60 Q50 67 21.5 60Z', '#ff9b9b', `${NS} opacity=".75"`) +
    path(heartD(50, 75, 8), '#ffe3e3', `${NS} opacity=".9"`) +
    circ(36, 80, 2.6, '#ffc9c9', NS) + circ(64, 70, 2, '#ffc9c9', NS) + circ(58, 86, 1.6, '#ffc9c9', NS) +
    // glass shine
    ell(36, 50, 5.5, 12, 'rgba(255,255,255,.75)', `${NS} transform="rotate(32 36 50)"`) + circ(67, 82, 3, 'rgba(255,255,255,.35)', NS) +
    circ(50, 63, 30, 'none', 'stroke="rgba(255,255,255,.35)" stroke-width="2"'),

  garnet_shard: (c) =>
    glow(c, 50, 104, 48, 96, '#ff2d55', 0.38) +
    // side crystal behind
    poly([70, 158, 86, 128, 94, 176, 76, 190], c.lin([[0, '#ff8094'], [1, '#8e0f28']], 0, 0, 1, 1)) + poly([86, 128, 94, 176, 84, 170], '#6a0a1e', NS) +
    // main crystal facets
    poly([50, 10, 22, 54, 40, 62], c.lin([[0, '#ffc1cb'], [1, '#ff6f86']], 0, 0, 1, 1)) +
    poly([50, 10, 40, 62, 60, 62], c.lin([[0, '#ff8ea0'], [1, '#ff3f5f']], 0, 0, 0, 1)) +
    poly([50, 10, 60, 62, 78, 54], c.lin([[0, '#f04060'], [1, '#a5102e']], 0, 0, 1, 1)) +
    poly([22, 54, 40, 62, 42, 166, 30, 170], c.lin([[0, '#ff5c78'], [1, '#c4163a']], 0, 0, 0, 1)) +
    poly([40, 62, 60, 62, 58, 166, 42, 166], c.lin([[0, '#f02d50'], [0.5, '#d01b3f'], [1, '#9e0f2c']], 0, 0, 0, 1)) +
    poly([60, 62, 78, 54, 70, 170, 58, 166], c.lin([[0, '#a8122f'], [1, '#5e0718']], 0, 0, 0, 1)) +
    poly([30, 170, 42, 166, 50, 192], '#b31432') + poly([42, 166, 58, 166, 50, 192], '#8c0e28') + poly([58, 166, 70, 170, 50, 192], '#560615') +
    // inner light
    ell(50, 112, 7, 40, c.rad([[0, '#ffd0d8', 0.7], [1, '#ffd0d8', 0]]), NS) +
    line('M48 14 L25 54 L32 166', '#ffe1e6', 2, 'opacity=".7"') +
    spark(34, 42, 9, '#fff') + spark(66, 140, 5, '#ffd0d8'),

  spiked_shield: (c) =>
    spikes2(100, 100, 64, 97, 10, 0.17, '#eef2f7', '#7d899a') +
    // steel rim
    circ(100, 100, 72, c.lin([[0, '#dfe6ee'], [0.5, '#9aa6b5'], [1, '#4f5a6a']], 0, 0, 1, 1)) +
    // wooden face
    circ(100, 100, 60, c.rad([[0, '#c08050'], [0.7, '#8a5230'], [1, '#55301a']], 0.35, 0.3, 0.8)) +
    line('M70 50 Q66 100 72 152 M100 40 V160 M130 50 Q134 100 128 152', '#5a3219', 2.5, 'opacity=".55"') +
    // rivets
    Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + Math.PI / 10; const x = 100 + Math.cos(a) * 66, y = 100 + Math.sin(a) * 66; return circ(f(x), f(y), 3.6, c.rad([[0, '#ffffff'], [1, '#6b7787']], 0.35, 0.3)); }).join('') +
    // boss and centre spike
    circ(100, 100, 26, c.rad([[0, '#ffffff'], [0.45, '#b9c4d0'], [1, '#55606f']], 0.35, 0.3)) +
    spikes2(100, 100, 12, 40, 4, 0.55, '#f7f9fb', '#8995a5', -Math.PI / 4) +
    circ(100, 100, 9, c.rad([[0, '#ffffff'], [1, '#7d899a']], 0.35, 0.3)) +
    path('M44 64 Q58 38 88 32', 'none', `stroke="rgba(255,255,255,.7)" stroke-width="6" stroke-linecap="round"`),

  wizards_overhat: (c) =>
    glow(c, 200, 160, 200, 150, '#8b5cf6', 0.35) +
    // brim, back half
    ell(200, 244, 190, 44, c.lin([[0, '#7c5ed6'], [0.55, '#4a2f9a'], [1, '#22134f']], 0, 0, 0, 1)) +
    ell(200, 234, 92, 16, '#1d1048', `${NS} opacity=".75"`) +
    // cone with a bent tip
    path('M268 16 C240 24 222 50 224 80 C228 116 250 160 262 214 H138 C154 158 176 104 194 66 C212 32 240 18 268 16Z', c.lin([[0, '#9a7cf0'], [0.45, '#6243c0'], [1, '#2a1866']], 0, 0, 1, 0)) +
    path('M224 80 C228 116 250 160 262 214 H226 C220 160 214 118 224 80Z', '#1a0d45', `${NS} opacity=".35"`) +
    path('M196 70 C182 104 166 150 154 200', 'none', 'stroke="rgba(255,255,255,.35)" stroke-width="9" stroke-linecap="round"') +
    path('M206 124 Q214 132 226 126 M178 166 Q190 176 206 170', 'none', 'stroke="#2a1866" stroke-width="3" stroke-linecap="round" opacity=".6"') +
    // gold band with gem
    path('M146 180 H256 L264 214 H136Z', c.lin([[0, '#fff0a8'], [0.5, '#f2b631'], [1, '#a8650c']], 0, 0, 0, 1)) +
    path('M148 184 H254', 'none', 'stroke="#fff6cf" stroke-width="3" opacity=".8"') +
    poly([200, 182, 214, 197, 200, 212, 186, 197], c.lin([[0, '#a7f3ff'], [1, '#1d8fb0']], 0, 0, 1, 1)) + poly([200, 182, 214, 197, 200, 197], '#e8fdff', `${NS} opacity=".7"`) +
    // brim front lip
    path('M10 244 Q200 300 390 244 Q200 284 10 244Z', '#a58cf0', `${NS} opacity=".55"`) +
    // stars with glow
    glow(c, 214, 108, 30, 30, '#ffe58a', 0.55) + star(214, 108, 17, c.lin([[0, '#fff6c0'], [1, '#f2b631']], 0, 0, 1, 1)) +
    glow(c, 176, 160, 20, 20, '#ffe58a', 0.45) + star(176, 160, 10, '#fff1a8') + star(236, 162, 8, '#fff1a8') +
    spark(284, 34, 12) + spark(120, 216, 7, '#e8dcff') + spark(330, 230, 8, '#e8dcff'),

  emberheart_crest: (c) =>
    glow(c, 100, 150, 105, 150, '#ff7a1a', 0.4) +
    // flame wings
    g('', path('M98 160 C58 150 18 120 8 36 C30 66 46 72 56 70 C40 50 36 28 44 6 C60 42 76 60 96 84Z', c.lin([[0, '#ffe36a'], [0.5, '#ff8a1e'], [1, '#c0281a']], 1, 0, 0, 1)) +
      path('M96 140 C66 130 40 108 30 70 C48 90 64 94 74 92 C62 76 62 60 66 44 C76 70 86 84 96 98Z', '#ffd84d', `${NS} opacity=".7"`)) +
    g('translate(200 0) scale(-1 1)', path('M98 160 C58 150 18 120 8 36 C30 66 46 72 56 70 C40 50 36 28 44 6 C60 42 76 60 96 84Z', c.lin([[0, '#ffd04d'], [0.5, '#f06a14'], [1, '#8e1c12']], 1, 0, 0, 1)) +
      path('M96 140 C66 130 40 108 30 70 C48 90 64 94 74 92 C62 76 62 60 66 44 C76 70 86 84 96 98Z', '#ffb02e', `${NS} opacity=".55"`)) +
    // centre flame
    path('M100 126 C80 104 84 74 100 46 C116 74 120 104 100 126Z', c.lin([[0, '#fff3b0'], [1, '#ff7a1a']], 0, 0, 0, 1)) +
    // shield: gold rim, red scale field
    path('M38 122 L162 122 L158 212 Q132 266 100 290 Q68 266 42 212Z', c.lin([[0, '#fff0a8'], [0.45, '#e9a823'], [1, '#8a4f08']], 0, 0, 1, 1)) +
    path('M50 134 L150 134 L146 208 Q124 254 100 274 Q76 254 54 208Z', c.rad([[0, '#ff5a40'], [0.6, '#b51f1f'], [1, '#5e0d0d']], 0.38, 0.3, 0.8)) +
    [0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4].map((k) => (r === 3 && (k === 0 || k === 4) ? '' : line(`M${58 + k * 19 + (r % 2) * 9 - (r % 2 && k === 4 ? 19 : 0)} ${146 + r * 26} q9 16 18 0`, '#ff8a66', 2.5, 'opacity=".55"'))).join('')).join('') +
    path('M100 134 H150 L146 208 Q124 254 100 274Z', '#3a0606', `${NS} opacity=".25"`) +
    // ember heart
    glow(c, 100, 206, 40, 36, '#ffcf4d', 0.7) +
    path(heartD(100, 214, 24), c.rad([[0, '#fff6c0'], [0.5, '#ffb02e'], [1, '#e04a12']], 0.45, 0.4)) +
    path('M52 136 L98 136', 'none', 'stroke="#fff6cf" stroke-width="3" opacity=".7"') +
    spark(160, 30, 10, '#fff1b0') + spark(40, 22, 7, '#ffd84d') + spark(150, 100, 5, '#fff1b0'),

  // ================= Common / basic components =================
  iron_plate: (c) => {
    const body = 'M28 30 Q58 16 76 30 Q100 48 124 30 Q142 16 172 30 L178 62 Q160 76 160 102 L162 160 Q130 188 100 194 Q70 188 38 160 L40 102 Q40 76 22 62Z';
    return path(body, c.lin([[0, '#f6f9fc'], [0.47, '#c4cdd9'], [0.53, '#8996a8'], [1, '#56616f']], 0, 0, 1, 0)) +
      line('M100 46 V188', '#ffffff', 3, 'opacity=".6"') +
      line('M52 92 Q76 108 96 98 M148 92 Q124 108 104 98', '#4a5462', 3, 'opacity=".45"') +
      line('M30 34 Q58 22 74 34 M126 34 Q142 22 170 34', '#ffffff', 4, 'opacity=".7"') +
      line('M42 160 Q70 182 100 188', '#ffffff', 3, 'opacity=".35"') +
      [[48, 66], [152, 66], [56, 150], [144, 150]].map(([x, y]) => circ(x, y, 5, ball(c, '#b8c2ce'), NS)).join('') +
      path('M46 46 Q50 80 46 120', 'none', 'stroke="rgba(255,255,255,.55)" stroke-width="7" stroke-linecap="round"');
  },

  apple: (c) =>
    glow(c, 50, 60, 46, 42, '#7dff9a', 0.18) +
    path('M50 34 C30 16 8 32 13 58 C18 84 36 93 50 86 C64 93 82 84 87 58 C92 32 70 16 50 34Z', c.rad([[0, '#ff7d73'], [0.5, '#e0262f'], [1, '#7a0c18']], 0.35, 0.35, 0.75)) +
    path('M50 36 C64 26 80 34 84 52 C78 40 64 36 52 42Z', '#ff9a8f', `${NS} opacity=".4"`) +
    ell(30, 52, 6, 13, 'rgba(255,255,255,.7)', `${NS} transform="rotate(20 30 52)"`) +
    line('M50 36 Q51 22 58 12', '#6b4223', 5) +
    path('M56 22 Q70 6 84 16 Q70 32 56 22Z', c.lin([[0, '#9be27a'], [1, '#2f7d3a']], 0, 0, 1, 1)) + line('M58 21 Q70 17 80 16', '#cdf5b0', 1.5, 'opacity=".8"'),

  whetstone: (c) =>
    g('rotate(-22 50 54)',
      poly([12, 44, 22, 34, 90, 34, 80, 44], '#d3d9e0') +
      rect(12, 44, 68, 26, c.lin([[0, '#a9b1bb'], [1, '#626a76']], 0, 0, 0, 1), 3) +
      poly([80, 44, 90, 34, 90, 60, 80, 70], '#4d545f') +
      line('M22 56 h18 M48 60 h22', '#545b66', 2.5, 'opacity=".6"') + line('M26 38 h56', '#ffffff', 2, 'opacity=".6"')) +
    glow(c, 80, 22, 18, 18, '#ffd34d', 0.6) + spark(80, 22, 13, '#ffe27a') + spark(64, 12, 7, '#fff3c4'),

  stamina_tonic: (c) =>
    glow(c, 50, 62, 44, 44, '#3fa7f5', 0.4) +
    rect(41, 10, 18, 20, c.lin([[0, 'rgba(235,245,255,.85)'], [1, 'rgba(150,180,215,.75)']], 0, 0, 1, 0), 3) +
    rect(38, 4, 24, 11, c.lin([[0, '#d9a774'], [1, '#7a4c28']]), 3) +
    rect(26, 27, 48, 66, c.lin([[0, 'rgba(235,245,255,.6)'], [1, 'rgba(140,170,210,.55)']], 0, 0, 1, 0), 13) +
    rect(30, 42, 40, 47, c.lin([[0, '#7cd0ff'], [0.5, '#2b8ae6'], [1, '#123c8a']], 0, 0, 1, 1), 9, NS) +
    rect(30, 42, 40, 6, '#a8e2ff', 3, `${NS} opacity=".7"`) +
    glow(c, 51, 64, 14, 18, '#fff5a0', 0.7) +
    poly([55, 47, 42, 68, 51, 68, 45, 84, 61, 61, 52, 61, 58, 47], c.lin([[0, '#fffbd0'], [1, '#ffcf2e']]), NS) +
    rect(31, 30, 6, 30, 'rgba(255,255,255,.6)', 3, NS),

  lucky_coin: (c) =>
    glow(c, 50, 50, 50, 50, '#ffd34d', 0.35) +
    circ(50, 50, 39, c.lin([[0, '#fff0a8'], [0.45, '#f2b631'], [1, '#8a5208']], 0, 0, 1, 1)) +
    circ(50, 50, 30, c.lin([[0, '#c88a14'], [1, '#ffe08a']], 0, 0, 1, 1), NS) +
    circ(50, 50, 27, c.rad([[0, '#ffe78f'], [1, '#e3a21f']], 0.35, 0.3, 0.8), NS) +
    [[50, 39], [61, 50], [50, 61], [39, 50]].map(([x, y]) => circ(x, y, 9, c.rad([[0, '#a6f0a0'], [0.6, '#3fa34d'], [1, '#1d5e2a']], 0.35, 0.3), NS)).join('') +
    line('M50 50 Q56 62 54 70', '#1d5e2a', 3.5) +
    path('M20 38 A31 31 0 0 1 40 17', 'none', 'stroke="rgba(255,255,255,.8)" stroke-width="5" stroke-linecap="round"') +
    spark(80, 20, 9),

  agility_cloak: (c) =>
    path('M50 12 C30 18 22 40 20 90 C18 140 14 170 10 194 L90 194 C86 170 82 140 80 90 C78 40 70 18 50 12Z', c.lin([[0, '#6fe0a0'], [0.45, '#239a5c'], [1, '#0d4a2c']], 0, 0, 1, 0)) +
    path('M38 40 C34 90 30 150 26 194 L40 194 C42 150 42 90 44 40Z', '#0d4a2c', `${NS} opacity=".35"`) +
    path('M58 40 C62 90 66 150 72 194 L60 194 C58 150 56 90 54 40Z', '#0d4a2c', `${NS} opacity=".3"`) +
    path('M30 40 C26 90 24 140 20 190', 'none', 'stroke="rgba(220,255,230,.45)" stroke-width="5" stroke-linecap="round"') +
    path('M12 194 Q30 184 50 194 Q70 184 88 194Z', '#0a3a22', `${NS} opacity=".5"`) +
    circ(50, 22, 10, c.rad([[0, '#fff0a8'], [0.6, '#f2b631'], [1, '#8a5208']], 0.35, 0.3)) + circ(50, 22, 4.5, '#38e07b', NS) +
    line('M84 70 h12 M86 120 h12 M2 96 h10', '#c9ffe0', 3, 'opacity=".7"'),

  leech_fang: (c) =>
    glow(c, 56, 70, 26, 26, '#ff2d55', 0.35) +
    path('M24 14 Q50 22 82 12 Q78 50 60 86 Q58 92 54 86 Q48 50 24 14Z', c.lin([[0, '#fffaf0'], [0.5, '#e8dcc0'], [1, '#9c8a68']], 0, 0, 1, 0)) +
    path('M48 50 Q56 70 58 88 Q58 92 54 86 Q50 70 46 52Z', '#c0283c', `${NS} opacity=".85"`) +
    path('M58 84 Q54 96 58 98 Q62 96 58 84Z', '#e0283c', NS) +
    rect(20, 8, 66, 10, c.lin([[0, '#c9415a'], [1, '#6e1424']]), 4) +
    line('M34 20 Q46 40 52 70', '#ffffff', 3, 'opacity=".6"'),

  recurve_bow: (c) =>
    line('M68 10 L70 190', '#efe6cf', 2) +
    path('M70 10 Q40 12 36 40 Q34 70 52 94 L58 94 Q42 70 44 42 Q48 22 72 18Z', c.lin([[0, '#f4e2bc'], [1, '#a88452']], 0, 0, 1, 0)) +
    path('M70 190 Q40 188 36 160 Q34 130 52 106 L58 106 Q42 130 44 158 Q48 178 72 182Z', c.lin([[0, '#e6cfa0'], [1, '#8c6a3c']], 0, 0, 1, 0)) +
    rect(46, 86, 16, 28, c.lin([[0, '#8a5634'], [1, '#3e2414']], 0, 0, 1, 0), 4) +
    line('M48 92 L60 96 M48 102 L60 106', '#b07a4c', 2) +
    circ(70, 12, 4, '#6b4223', NS) + circ(70, 188, 4, '#6b4223', NS) +
    line('M42 40 Q42 24 60 16', '#ffffff', 2.5, 'opacity=".55"'),

  sparkcaster_wand: (c) =>
    glow(c, 50, 38, 40, 40, '#ffd34d', 0.5) +
    rect(44, 56, 12, 136, c.lin([[0, '#9a6ff0'], [0.5, '#5b3fa8'], [1, '#26175c']], 0, 0, 1, 0), 5) +
    rect(42, 60, 16, 8, c.lin([[0, '#fff0a8'], [1, '#a8650c']], 0, 0, 1, 0), 3) + rect(42, 150, 16, 8, c.lin([[0, '#fff0a8'], [1, '#a8650c']], 0, 0, 1, 0), 3) +
    rect(42, 182, 16, 10, c.lin([[0, '#fff0a8'], [1, '#a8650c']], 0, 0, 1, 0), 4) +
    line('M47 72 V146', '#c9b4ff', 2, 'opacity=".6"') +
    star(50, 38, 22, c.lin([[0, '#fffbd0'], [0.5, '#ffd34d'], [1, '#e08a0c']], 0, 0, 1, 1)) +
    star(50, 38, 9, '#fffbe0', 0.45, NS) +
    spark(80, 16, 8) + spark(20, 22, 6) + spark(82, 64, 5, '#e8dcff'),

  warded_bracer: (c) =>
    path('M24 14 Q50 6 76 14 L80 186 Q50 196 20 186Z', c.lin([[0, '#c98a58'], [0.5, '#8a5430'], [1, '#4a2a14']], 0, 0, 1, 0)) +
    rect(18, 26, 64, 12, c.lin([[0, '#6e4024'], [1, '#3a2010']]), 4) + rect(18, 162, 64, 12, c.lin([[0, '#6e4024'], [1, '#3a2010']]), 4) +
    circ(70, 32, 3.5, '#e8c170', NS) + circ(70, 168, 3.5, '#e8c170', NS) +
    path('M30 48 L70 48 L72 152 L28 152Z', c.lin([[0, '#f4f7fb'], [0.47, '#bcc6d2'], [0.53, '#8996a8'], [1, '#56616f']], 0, 0, 1, 0)) +
    glow(c, 50, 100, 22, 34, '#5ab0ff', 0.55) +
    poly([50, 70, 62, 100, 50, 130, 38, 100], c.lin([[0, '#bfe6ff'], [0.5, '#3d8bfd'], [1, '#1a3f9e']], 0, 0, 1, 1)) + poly([50, 70, 62, 100, 50, 100], '#e8f6ff', `${NS} opacity=".6"`) +
    line('M33 52 V148', '#ffffff', 3, 'opacity=".55"'),

  dark_shard: (c) =>
    glow(c, 50, 58, 46, 42, '#a24dff', 0.4) +
    poly([22, 88, 16, 60, 30, 46, 36, 88], c.lin([[0, '#b98cff'], [1, '#4a1f8a']], 0, 0, 1, 1)) +
    poly([64, 88, 70, 50, 86, 62, 80, 90], c.lin([[0, '#7b46d6'], [1, '#2a0f5c']], 0, 0, 1, 1)) +
    poly([50, 8, 34, 40, 50, 46], '#d7b8ff') + poly([50, 8, 66, 40, 50, 46], '#7a3fe0') +
    poly([34, 40, 50, 46, 50, 92, 36, 88], c.lin([[0, '#a96dff'], [1, '#5a22b0']])) + poly([66, 40, 50, 46, 50, 92, 64, 88], c.lin([[0, '#5a22b0'], [1, '#2a0f5c']])) +
    ell(46, 60, 3, 16, '#efe0ff', `${NS} opacity=".6"`) + spark(76, 22, 7, '#e8d4ff'),

  primer_tome: (c) =>
    path('M20 16 L74 10 L78 186 L22 192Z', c.lin([[0, '#6aa8ff'], [0.5, '#2a62d6'], [1, '#102a74']], 0, 0, 1, 1)) +
    path('M74 10 L86 20 L88 182 L78 186Z', c.lin([[0, '#fbf3dc'], [1, '#c9b88e']], 0, 0, 1, 0)) +
    line('M78 30 L86 34 M78 60 L87 62 M78 100 L87 101 M78 140 L87 140', '#a8966c', 1.5, 'opacity=".7"') +
    rect(20, 16, 10, 176, c.lin([[0, '#173a8f'], [1, '#0a1b4a']], 0, 0, 1, 0), 3) +
    path('M30 30 L68 26 M30 172 L70 170', 'none', 'stroke="#f2b631" stroke-width="3"') +
    glow(c, 50, 96, 24, 24, '#ffd34d', 0.5) + star(50, 96, 16, c.lin([[0, '#fff6c0'], [1, '#e8a21f']], 0, 0, 1, 1)) +
    path('M62 186 L62 200 L68 194 L74 200 L74 186Z', '#e0393e', NS) +
    line('M34 24 L36 180', '#a8d0ff', 3, 'opacity=".45"'),

  glimmer_mote: (c) =>
    glow(c, 50, 96, 50, 80, '#5ad1e6', 0.5) +
    poly([50, 24, 60, 86, 92, 96, 60, 106, 50, 172, 40, 106, 8, 96, 40, 86], c.rad([[0, '#ffffff'], [0.35, '#a8f2ff'], [1, '#1fa3c4']], 0.5, 0.55, 0.6)) +
    poly([50, 24, 60, 86, 50, 96, 40, 86], '#e8fdff', `${NS} opacity=".7"`) +
    poly([50, 96, 60, 106, 50, 172], '#0f6f88', `${NS} opacity=".45"`) +
    circ(50, 96, 8, '#ffffff', NS) + spark(80, 40, 9, '#e8fdff') + spark(22, 150, 7, '#c9f6ff') + spark(78, 168, 5, '#ffffff'),

  null_mantle: (c) =>
    path('M18 14 Q50 30 82 14 L80 46 Q50 60 20 46Z', c.lin([[0, '#7fe6e8'], [1, '#1f7d86']], 0, 0, 1, 1)) +
    path('M36 50 Q50 56 64 50 L68 176 L60 166 L54 182 L48 168 L42 182 L36 168 L30 176Z', c.lin([[0, '#6fd8da'], [0.5, '#2a9aa4'], [1, '#0f4f58']], 0, 0, 1, 0)) +
    path('M20 18 Q50 32 80 18', 'none', 'stroke="#d8ffff" stroke-width="3" opacity=".6"') +
    [80, 112, 144].map((y) => poly([50, y - 10, 58, y - 5, 58, y + 5, 50, y + 10, 42, y + 5, 42, y - 5], 'none', 'stroke="#c9ffff" stroke-width="3" opacity=".8"')).join('') +
    glow(c, 50, 112, 16, 50, '#7af7ff', 0.3) +
    line('M40 58 V164', '#d8ffff', 3, 'opacity=".4"'),

  quill_dagger: (c) =>
    poly([50, 6, 40, 30, 42, 104, 50, 110], c.lin([[0, '#ffffff'], [1, '#c4cdd9']], 0, 0, 0, 1)) +
    poly([50, 6, 60, 30, 58, 104, 50, 110], c.lin([[0, '#a6b2c2'], [1, '#5c6878']], 0, 0, 0, 1)) +
    line('M50 14 V100', '#ffffff', 1.5, 'opacity=".7"') +
    rect(26, 104, 48, 11, c.lin([[0, '#fff0a8'], [0.5, '#f2b631'], [1, '#8a5208']]), 5) +
    path('M50 116 Q66 140 60 170 Q56 186 50 196 Q44 186 40 170 Q34 140 50 116Z', c.lin([[0, '#ffffff'], [0.6, '#dcd6e8'], [1, '#8f86a8']], 0, 0, 1, 0)) +
    line('M50 118 V194', '#8f86a8', 2) + line('M50 130 L40 140 M50 146 L38 158 M50 162 L40 172 M50 134 L60 144 M50 150 L62 160 M50 166 L60 176', '#b2aac8', 1.5, 'opacity=".8"'),

  // ================= Rare =================
  ogre_sash: (c) =>
    path('M22 4 L78 4 L80 296 L20 296Z', c.lin([[0, '#8fd06a'], [0.5, '#4c8f34'], [1, '#22501a']], 0, 0, 1, 0)) +
    line('M34 8 V292 M66 8 V292', '#2a5c1e', 2.5, 'opacity=".55"') + line('M28 8 V290', '#d6ffb8', 3, 'opacity=".4"') +
    path('M20 280 L26 296 L32 284 L38 298 L44 284 L50 298 L56 284 L62 298 L68 284 L74 298 L80 280Z', '#22501a', `${NS} opacity=".6"`) +
    rect(18, 120, 64, 62, LEATHER(c), 10) + rect(26, 128, 48, 46, GOLD(c, 1, 1), 6) + rect(34, 136, 32, 30, LEATHER(c), 3, NS) +
    path('M40 142 L50 160 L60 142', 'none', 'stroke="#ffe08a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"'),

  troll_hide: (c) =>
    path('M30 30 L48 20 L64 30 L82 14 L100 28 L118 14 L136 30 L152 20 L170 30 L176 60 L188 80 L172 104 L184 130 L168 150 L176 176 L150 172 L130 188 L110 174 L90 188 L70 174 L48 186 L28 170 L34 146 L16 124 L30 104 L14 80 L28 60Z',
      c.rad([[0, '#a8cf7a'], [0.55, '#6a9448'], [1, '#33521f']], 0.38, 0.32, 0.75)) +
    [[70, 70, 14], [126, 66, 10], [100, 116, 18], [60, 140, 9], [142, 132, 13], [150, 92, 7]].map(([x, y, r]) => circ(x, y, r, c.rad([[0, '#3e6326'], [1, '#5f8a40']], 0.4, 0.35), NS) + circ(x - r * 0.3, y - r * 0.3, r * 0.3, '#c9e8a0', `${NS} opacity=".5"`)).join('') +
    line('M40 50 Q60 40 80 46', '#e0ffc0', 4, 'opacity=".45"') +
    glow(c, 100, 160, 26, 22, '#7dff9a', 0.45) + path('M100 146 V174 M86 160 H114', 'none', 'stroke="#e6ffe9" stroke-width="7" stroke-linecap="round"'),

  war_hammer: (c) =>
    rect(136, 96, 28, 192, WOOD(c), 8) + line('M136 216 L164 228 M136 238 L164 250 M136 260 L164 272', '#5e3a1e', 4) +
    rect(130, 278, 40, 18, STEEL(c), 6) +
    rect(14, 16, 272, 70, c.lin([[0, '#b8c3cf'], [1, '#4f5a6a']]), 12) +
    rect(12, 12, 58, 78, c.lin([[0, '#ffffff'], [0.5, '#c4cdd9'], [1, '#6b7787']], 0, 0, 1, 1), 10) +
    rect(230, 12, 58, 78, c.lin([[0, '#d0d8e2'], [0.5, '#8996a8'], [1, '#424c5a']], 0, 0, 1, 1), 10) +
    rect(120, 6, 60, 88, GOLD(c, 1, 0), 6) +
    glow(c, 150, 50, 26, 30, '#ff8a3d', 0.6) + poly([150, 24, 164, 50, 150, 76, 136, 50], GEM(c, '#ff7a2e')) + poly([150, 24, 164, 50, 150, 50], '#ffe0b0', `${NS} opacity=".6"`) +
    line('M22 22 H60', '#ffffff', 4, 'opacity=".7"'),

  ga_sword: (c) =>
    poly([100, 6, 48, 60, 52, 284, 100, 284], c.lin([[0, '#ffffff'], [1, '#c4cdd9']], 0, 0, 0, 1)) +
    poly([100, 6, 152, 60, 148, 284, 100, 284], c.lin([[0, '#a6b2c2'], [1, '#56616f']], 0, 0, 0, 1)) +
    line('M100 30 V276', '#ffffff', 3, 'opacity=".8"') + line('M54 64 L56 278', '#ffffff', 2.5, 'opacity=".7"') +
    `<text x="80" y="252" font-family="Georgia,serif" font-size="28" font-weight="900" text-anchor="middle" fill="#8996a8" opacity=".8" transform="rotate(-90 80 252)">H.A.</text>` +
    rect(10, 280, 180, 26, GOLD(c), 12) + line('M20 286 H180', '#fff6cf', 3, 'opacity=".8"') +
    rect(86, 306, 28, 64, LEATHER(c), 4) + line('M86 318 L114 328 M86 338 L114 348 M86 358 L114 368', '#8a5a3a', 3) +
    circ(100, 382, 15, c.rad([[0, '#fff6c0'], [0.6, '#f2b631'], [1, '#8a5208']], 0.35, 0.3)),

  big_staff: (c) =>
    rect(84, 104, 32, 290, WOOD(c), 10) + line('M92 110 V384', '#ecbf88', 3, 'opacity=".55"') +
    [140, 250, 330].map((y) => rect(80, y, 40, 12, GOLD(c), 4)).join('') +
    line('M116 200 Q150 220 156 250', '#efe6cf', 2) + g('rotate(18 162 262)', rect(140, 248, 44, 26, c.lin([[0, '#fff8e6'], [1, '#d9c9a0']]), 4) + `<text x="162" y="266" font-family="Arial" font-size="13" font-weight="900" text-anchor="middle" fill="#6b5a3a">XL</text>`) +
    glow(c, 100, 60, 100, 70, '#8b5cf6', 0.55) +
    path('M58 100 Q40 60 58 22 M142 100 Q160 60 142 22', 'none', 'stroke="#f2b631" stroke-width="10" stroke-linecap="round"') +
    circ(100, 60, 44, c.rad([[0, '#e8dcff'], [0.35, '#9d7bff'], [0.8, '#5b2fd0'], [1, '#2a1070']], 0.38, 0.32, 0.7)) +
    ell(84, 42, 12, 8, '#ffffff', `${NS} opacity=".7" transform="rotate(-30 84 42)"`) + circ(118, 78, 6, '#c9b4ff', `${NS} opacity=".6"`) +
    rect(78, 98, 44, 14, GOLD(c), 5) + spark(160, 20, 10, '#e8dcff') + spark(40, 120, 7, '#e8dcff'),

  wailing_mask: (c) =>
    glow(c, 100, 100, 70, 96, '#a24dff', 0.35) +
    path('M100 8 C148 8 160 50 156 96 C152 150 130 192 100 196 C70 192 48 150 44 96 C40 50 52 8 100 8Z', c.lin([[0, '#ffffff'], [0.5, '#e6e0f0'], [1, '#8f86a8']], 0, 0, 1, 0)) +
    path('M100 8 C148 8 160 50 156 96 C152 150 130 192 100 196Z', '#3a2a66', `${NS} opacity=".18"`) +
    path('M62 70 Q78 58 92 74 Q78 92 62 70Z M138 70 Q122 58 108 74 Q122 92 138 70Z', '#1a1030') +
    path('M84 132 Q100 118 116 132 Q118 168 100 176 Q82 168 84 132Z', '#1a1030') +
    path('M70 88 Q66 120 74 150 M130 88 Q134 120 126 150', 'none', 'stroke="#9d5cff" stroke-width="5" stroke-linecap="round" opacity=".85"') +
    glow(c, 76, 76, 10, 8, '#c08bff', 0.8) + glow(c, 124, 76, 10, 8, '#c08bff', 0.8) +
    line('M64 30 Q70 20 86 16', '#ffffff', 5, 'opacity=".8"'),

  runic_codex: (c) =>
    rect(8, 18, 384, 66, c.lin([[0, '#8f6ae0'], [0.5, '#4f33a6'], [1, '#22134f']]), 10) +
    rect(8, 74, 384, 10, c.lin([[0, '#fbf3dc'], [1, '#c9b88e']]), 3) +
    line('M14 22 H386', '#c9b4ff', 3, 'opacity=".5"') +
    rect(186, 12, 28, 78, GOLD(c, 1, 0), 6) + circ(200, 50, 11, GEM(c, '#ff9a2e')) +
    [60, 120, 280, 340].map((x) => glow(c, x, 48, 22, 22, '#7ad7ff', 0.5) + star(x, 48, 13, c.lin([[0, '#e8fbff'], [1, '#5ab8ff']], 0, 0, 1, 1))).join('') +
    path('M30 30 H170 M230 30 H370 M30 66 H170 M230 66 H370', 'none', 'stroke="#f2b631" stroke-width="2.5" opacity=".7"'),

  leech_blade: (c) =>
    rect(43, 12, 16, 250, WOOD(c), 6) + line('M44 60 L58 70 M44 84 L58 94 M44 108 L58 118 M44 132 L58 142', '#4a2a14', 3.5) +
    circ(51, 14, 10, c.rad([[0, '#fff6c0'], [0.6, '#f2b631'], [1, '#8a5208']], 0.35, 0.3)) +
    rect(34, 242, 34, 32, c.lin([[0, '#c4cdd9'], [1, '#4f5a6a']], 0, 0, 1, 1), 6) +
    path('M62 250 Q140 220 196 262 Q160 252 120 262 Q90 270 64 282Z', c.lin([[0, '#ffffff'], [0.5, '#c4cdd9'], [1, '#6b7787']], 0, 0, 0, 1)) +
    path('M70 254 Q140 230 186 256', 'none', 'stroke="#ffffff" stroke-width="3" opacity=".8"') +
    path('M78 274 Q130 256 182 262', 'none', 'stroke="#c0283c" stroke-width="5" stroke-linecap="round"') +
    glow(c, 140, 272, 40, 14, '#ff2d55', 0.4) +
    path('M120 266 Q127 284 120 296 Q113 284 120 266Z', '#e0283c', NS) + path('M160 264 Q165 278 160 288 Q155 278 160 264Z', '#e0283c', NS),

  hunters_recurve: (c) =>
    line('M180 30 L180 270', '#efe6cf', 2.5) +
    path('M180 30 Q40 20 30 150 Q40 280 180 270', 'none', `stroke="#5e3a1e" stroke-width="22" stroke-linecap="round"`) +
    path('M180 30 Q40 20 30 150 Q40 280 180 270', 'none', `stroke="${c.lin([[0, '#e8b47a'], [1, '#8a5630']], 0, 0, 1, 0)}" stroke-width="14" stroke-linecap="round"`) +
    path('M70 46 Q42 80 40 150', 'none', 'stroke="#ffe0b8" stroke-width="4" stroke-linecap="round" opacity=".7"') +
    rect(16, 132, 32, 36, LEATHER(c), 7) + line('M18 142 H46 M18 156 H46', '#8a5a3a', 2.5) +
    poly([118, 50, 190, 50, 176, 38], c.lin([[0, '#c9a8ff'], [1, '#6a3fc0']])) + poly([118, 250, 190, 250, 176, 262], c.lin([[0, '#c9a8ff'], [1, '#6a3fc0']])) +
    line('M120 50 H186 M120 250 H186', '#e8dcff', 1.5, 'opacity=".7"'),

  chain_hauberk: (c) => {
    const body = 'M60 14 L140 14 L190 46 L172 90 L150 78 L150 186 L50 186 L50 78 L28 90 L10 46Z';
    let rings = '';
    for (let y = 36; y < 180; y += 14) for (let x = 56 + ((y / 14) % 2) * 7; x < 148; x += 14) rings += circ(x, y, 6, 'none', `stroke="${x < 100 ? '#e6ebf0' : '#8996a8'}" stroke-width="2.6"`);
    return path(body, c.lin([[0, '#c4cdd9'], [0.5, '#8996a8'], [1, '#3c4552']], 0, 0, 1, 0)) + rings +
      path('M60 14 Q100 34 140 14', '#2a303a', `${NS} opacity=".8"`) +
      rect(48, 150, 104, 14, LEATHER(c), 4) + rect(92, 148, 16, 18, GOLD(c), 3) +
      line('M14 48 L58 18', '#ffffff', 4, 'opacity=".6"');
  },

  rimeguard_buckler: (c) =>
    glow(c, 100, 150, 100, 150, '#7ad7ff', 0.3) +
    path('M100 8 L188 40 Q190 200 100 292 Q10 200 12 40Z', c.lin([[0, '#f4f7fb'], [0.5, '#a6b2c2'], [1, '#4f5a6a']], 0, 0, 1, 1)) +
    path('M100 26 L172 52 Q170 190 100 268 Q30 190 28 52Z', c.lin([[0, '#e8fbff'], [0.47, '#9ee4f7'], [0.53, '#5ab8d8'], [1, '#1f6f8c']], 0, 0, 1, 0)) +
    path('M100 26 L100 268', 'none', 'stroke="#ffffff" stroke-width="2" opacity=".6"') +
    glow(c, 100, 136, 46, 46, '#ffffff', 0.6) +
    poly([100, 92, 110, 126, 144, 136, 110, 146, 100, 180, 90, 146, 56, 136, 90, 126], c.rad([[0, '#ffffff'], [1, '#7ad7ff']])) +
    path('M40 60 Q42 140 80 220', 'none', 'stroke="rgba(255,255,255,.7)" stroke-width="6" stroke-linecap="round"') +
    spark(150, 70, 8, '#ffffff') + spark(60, 220, 6, '#e8fbff'),

  warding_cloak: (c) =>
    path('M60 22 Q100 36 140 22 L186 186 Q100 200 14 186Z', c.lin([[0, '#8f6ae0'], [0.5, '#4f33a6'], [1, '#1c1048']], 0, 0, 1, 0)) +
    path('M100 40 L140 22 L186 186 Q150 194 120 196Z', '#120a30', `${NS} opacity=".3"`) +
    path('M58 32 Q40 110 26 182', 'none', 'stroke="#c9b4ff" stroke-width="5" stroke-linecap="round" opacity=".55"') +
    path('M60 22 Q100 40 140 22 L136 12 Q100 26 64 12Z', c.lin([[0, '#c9b4ff'], [1, '#5b3fa8']])) +
    circ(100, 26, 9, GOLD(c, 1, 1)) +
    glow(c, 100, 112, 44, 44, '#5ad1ff', 0.6) +
    circ(100, 112, 28, c.rad([[0, '#ffffff'], [0.5, '#bfe6ff'], [1, '#3d8bfd']], 0.4, 0.35)) + circ(100, 112, 14, '#16207a', NS) + circ(100, 112, 7, '#7ad7ff', NS) + circ(94, 106, 4, '#ffffff', NS),

  wraith_cowl: (c) =>
    path('M100 8 C160 8 186 60 186 120 L186 190 L170 176 L154 192 L138 176 L122 192 L106 176 L90 192 L74 176 L58 192 L42 176 L26 192 L14 176 L14 120 C14 60 40 8 100 8Z', c.lin([[0, '#9aa3c0'], [0.5, '#5a627e'], [1, '#262b40']], 0, 0, 1, 0)) +
    path('M100 44 C140 44 152 80 150 120 C140 150 60 150 50 120 C48 80 60 44 100 44Z', c.rad([[0, '#000000'], [1, '#141026']], 0.5, 0.6, 0.6)) +
    glow(c, 78, 104, 18, 12, '#5ad1ff', 0.9) + glow(c, 122, 104, 18, 12, '#5ad1ff', 0.9) +
    ell(78, 104, 9, 5, '#bff4ff', NS) + ell(122, 104, 9, 5, '#bff4ff', NS) +
    path('M40 40 Q60 16 100 12', 'none', 'stroke="#d8def0" stroke-width="5" stroke-linecap="round" opacity=".6"'),

  zephyr_charm: (c) =>
    path('M10 60 Q28 44 44 56 M66 120 Q82 106 96 118 M8 150 Q24 138 40 148', 'none', 'stroke="#e5fff0" stroke-width="4" stroke-linecap="round" opacity=".8"') +
    path('M58 8 C76 60 70 140 58 200 H40 C50 140 52 64 58 8Z', c.lin([[0, '#f0fff6'], [0.5, '#b4e8c8'], [1, '#5aa87c']], 0, 0, 1, 0)) +
    path('M54 40 C60 90 58 140 50 192', 'none', 'stroke="#3fb874" stroke-width="3" opacity=".8"') +
    path('M18 204 Q50 192 90 206 Q130 222 150 252 Q120 228 88 220 Q50 214 18 204Z', GOLD(c)) + circ(50, 208, 8, GEM(c, '#3fd47a')) +
    rect(42, 216, 16, 50, c.lin([[0, '#4fb07a'], [1, '#1a4f30']], 0, 0, 1, 0), 5) + line('M42 228 L58 236 M42 244 L58 252', '#8fe8b4', 2.5) +
    circ(50, 276, 11, c.rad([[0, '#fff6c0'], [0.6, '#f2b631'], [1, '#8a5208']], 0.35, 0.3)) +
    glow(c, 140, 268, 50, 30, '#9ef7c8', 0.35) +
    path('M96 262 Q130 236 162 256 Q186 272 170 288 Q154 300 146 282', 'none', 'stroke="#e5fff0" stroke-width="6" stroke-linecap="round"') +
    path('M110 286 Q140 272 168 278', 'none', 'stroke="#9ee8bd" stroke-width="5" stroke-linecap="round"') +
    spark(84, 36, 8) + spark(184, 226, 6, '#e5fff0'),

  twinquiver: (c) => {
    const blade = (x: number, hilt: string) =>
      poly([x, 8, x - 11, 34, x - 10, 266, x, 270], c.lin([[0, '#ffffff'], [1, '#c4cdd9']])) + poly([x, 8, x + 11, 34, x + 10, 266, x, 270], c.lin([[0, '#a6b2c2'], [1, '#56616f']])) +
      line(`M${x} 20 V260`, '#ffffff', 1.5, 'opacity=".8"') +
      rect(x - 18, 264, 36, 12, GOLD(c), 5) + rect(x - 7, 276, 14, 70, c.lin([[0, shade(hilt, 0.3)], [1, shade(hilt, -0.45)]], 0, 0, 1, 0), 4) +
      circ(x, 356, 10, c.rad([[0, '#fff6c0'], [0.6, '#f2b631'], [1, '#8a5208']], 0.35, 0.3)) + circ(x, 356, 4, hilt, NS);
    return blade(30, '#e0393e') + blade(70, '#2f78e6');
  },

  // ================= Epic =================
  titans_girdle: (c) =>
    rect(24, 4, 52, 292, LEATHER(c), 10) + line('M31 6 V294 M69 6 V294', '#c08a5a', 2, 'stroke-dasharray="8 7" opacity=".7"') +
    [40, 70, 230, 260].map((y) => circ(50, y, 6, c.rad([[0, '#000000'], [1, '#3a2010']], 0.5, 0.6), NS) + circ(50, y, 6, 'none', 'stroke="#e8c170" stroke-width="2"')).join('') +
    glow(c, 50, 150, 50, 60, '#ffd34d', 0.4) +
    rect(8, 102, 84, 96, GOLD(c, 1, 1), 14) + rect(22, 116, 56, 68, LEATHER(c), 6) + rect(45, 110, 10, 80, STEEL(c), 3) +
    line('M14 108 Q22 104 34 106', '#ffffff', 4, 'opacity=".8"'),

  bramble_mail: (c) => {
    const body = 'M52 18 H148 L190 68 L168 102 L156 90 L160 284 H40 L44 90 L32 102 L10 68Z';
    let rings = '';
    for (let y = 40; y < 280; y += 16) for (let x = 54 + ((y / 16) % 2) * 8; x < 152; x += 16) rings += circ(x, y, 6.5, 'none', `stroke="${x < 100 ? '#e6ebf0' : '#8996a8'}" stroke-width="2.4" opacity=".8"`);
    const vine = (d: string) => line(d, '#1f4a17', 9) + line(d, c.lin([[0, '#7fcf5a'], [1, '#2f7d3a']]), 5);
    return path(body, c.lin([[0, '#b8c3cf'], [0.5, '#7d899a'], [1, '#353e4a']], 0, 0, 1, 0)) + rings +
      path('M76 18 Q100 44 124 18', '#262c36', NS) +
      vine('M18 78 C70 120 120 56 182 92') + vine('M44 210 C90 170 120 250 160 214') + vine('M98 156 Q96 176 104 196') +
      [[50, 94, 1], [96, 92, -1], [140, 74, 1], [78, 196, 1], [130, 226, -1]].map(([x, y]) => poly([x - 7, y, x, y - 17, x + 7, y], c.lin([[0, '#d4ff9a'], [1, '#4f8f2a']], 0, 0, 1, 0), NS)).join('') +
      glow(c, 100, 140, 30, 30, '#ff4d7a', 0.55) +
      circ(100, 140, 17, c.rad([[0, '#ff8aa8'], [0.6, '#c0285a'], [1, '#5e0d2a']], 0.38, 0.32)) + path('M100 126 Q110 140 100 154 Q90 140 100 126Z', '#ffb0c8', `${NS} opacity=".55"`) +
      line('M14 70 L52 22', '#ffffff', 4, 'opacity=".5"');
  },

  spirit_mantle: (c) =>
    glow(c, 100, 160, 100, 150, '#7af7d8', 0.3) +
    path('M52 18 Q100 40 148 18 L182 100 Q170 200 192 282 Q164 262 142 292 Q120 262 100 292 Q80 262 58 292 Q36 262 8 282 Q30 200 18 100Z',
      c.lin([[0, '#c9fff0', 0.95], [0.5, '#5fcfb4', 0.92], [1, '#1f6f68', 0.95]], 0, 0, 1, 0)) +
    path('M100 40 L148 18 L182 100 Q170 200 192 282 Q164 262 142 292 Q120 262 100 292Z', '#0c3a3a', `${NS} opacity=".22"`) +
    path('M60 30 Q100 50 140 30 L150 70 Q100 90 50 70Z', c.lin([[0, '#9ef0dc'], [1, '#2f8f7c']])) + circ(100, 66, 10, GOLD(c, 1, 1)) +
    path('M40 130 Q70 110 66 150 Q62 180 94 170 M116 200 Q150 180 150 220', 'none', 'stroke="#f0fffb" stroke-width="5" stroke-linecap="round" opacity=".85"') +
    glow(c, 118, 132, 24, 22, '#ffffff', 0.6) + path(heartD(118, 132, 15), '#ffffff', `${NS} opacity=".85"`) +
    path('M30 100 Q24 180 20 260', 'none', 'stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity=".45"'),

  mountainheart: (c) =>
    poly([8, 286, 74, 40, 112, 120, 140, 88, 194, 286], c.lin([[0, '#c3ccd8'], [0.45, '#7b8794'], [1, '#3c4552']], 0, 0, 1, 0)) +
    poly([74, 40, 112, 120, 120, 286, 74, 286], '#262c40', `${NS} opacity=".22"`) +
    poly([74, 40, 92, 78, 80, 72, 70, 86, 58, 70], '#ffffff') + poly([140, 88, 154, 116, 142, 110, 128, 116], '#ffffff') +
    glow(c, 102, 212, 52, 52, '#ff5d73', 0.6) +
    path(heartD(102, 212, 26), c.rad([[0, '#ffc0c8'], [0.5, '#ff4d64'], [1, '#9c0f28']], 0.4, 0.35)) +
    line('M88 198 Q92 190 100 192', '#ffffff', 4, 'opacity=".8"'),

  mountainheart_v2: (c) =>
    g('rotate(45 150 150)',
      glow(c, 150, 170, 150, 140, '#ff5d73', 0.25) +
      path(heartD(150, 170, 120), c.lin([[0, '#d0d8e2'], [0.45, '#7b8794'], [1, '#353e4a']], 0, 0, 1, 1)) +
      path('M50 96 Q58 76 74 74 Q92 74 100 90 L88 86 L78 98 L68 86 L58 94Z', '#ffffff') +
      path('M200 90 Q208 74 226 74 Q242 76 250 96 L242 94 L232 86 L222 98 L212 86Z', '#eef4fa') +
      line('M96 120 L122 132 M198 214 L182 236 M170 250 L150 262', '#4f5a6a', 4, 'opacity=".7"') +
      glow(c, 150, 168, 72, 72, '#ff5d73', 0.7) +
      path(heartD(150, 166, 42), c.rad([[0, '#ffc0c8'], [0.5, '#ff4d64'], [1, '#9c0f28']], 0.4, 0.35)) +
      line('M126 148 Q132 136 146 140', '#ffffff', 6, 'opacity=".8"')),

  sorrowveil: (c) =>
    glow(c, 100, 360, 100, 50, '#ff7a3d', 0.5) +
    path('M38 28 Q100 0 162 28 L182 322 Q100 344 18 322Z', c.lin([[0, '#6a4f94'], [0.5, '#3b2a55'], [1, '#160d26']], 0, 0, 1, 0)) +
    path('M100 12 Q140 14 162 28 L182 322 Q140 336 100 338Z', '#0a0614', `${NS} opacity=".25"`) +
    path('M18 322 Q30 384 48 340 Q60 396 80 344 Q100 398 120 344 Q140 396 152 340 Q170 384 182 322Z', c.lin([[0, '#ffd36b'], [1, '#e0481a']], 0, 1, 0, 0)) +
    path('M30 330 Q40 362 50 338 Q64 372 80 340 Q100 374 120 340 Q136 372 150 338 Q162 362 170 330Z', '#fff1b0', `${NS} opacity=".7"`) +
    ell(100, 118, 46, 56, c.rad([[0, '#ffffff'], [0.6, '#d4cbe2'], [1, '#7d6f96']], 0.4, 0.35)) +
    path('M74 106 Q84 96 94 110 M106 110 Q116 96 126 106', 'none', 'stroke="#1a1030" stroke-width="6" stroke-linecap="round"') +
    path('M84 148 Q100 136 116 148', 'none', 'stroke="#1a1030" stroke-width="5" stroke-linecap="round"') +
    glow(c, 84, 150, 10, 40, '#b48cff', 0.5) + glow(c, 116, 158, 10, 44, '#b48cff', 0.5) +
    line('M82 116 Q80 150 86 190 M118 116 Q120 160 114 200', '#b48cff', 4) +
    path('M50 40 Q36 160 30 300', 'none', 'stroke="#a58cf0" stroke-width="5" stroke-linecap="round" opacity=".45"'),

  crimson_drinker: (c) =>
    g('translate(0 600) scale(1 -1)',
      path('M150 6 Q170 30 166 46 A16 16 0 0 1 134 46 Q130 30 150 6Z', c.rad([[0, '#ff8a96'], [0.6, '#d81e34'], [1, '#6e0716']], 0.4, 0.6)) +
      rect(138, 54, 24, 70, c.lin([[0, '#7b2f2f'], [1, '#2e0c0c']], 0, 0, 1, 0), 6) + line('M138 70 L162 80 M138 90 L162 100 M138 110 L162 120', '#a84848', 3) +
      poly([128, 178, 150, 178, 150, 592, 124, 520], c.lin([[0, '#c4cdd9'], [1, '#ffffff']])) +
      poly([150, 178, 172, 178, 176, 520, 150, 592], c.lin([[0, '#56616f'], [1, '#a6b2c2']])) +
      glow(c, 150, 360, 22, 180, '#ff2d55', 0.45) +
      poly([143, 186, 157, 186, 157, 520, 150, 548, 143, 520], c.lin([[0, '#6e0716'], [1, '#ff4d5e']]), NS) +
      poly([12, 150, 60, 120, 240, 120, 288, 150, 240, 180, 60, 180], c.lin([[0, '#5e0d18'], [0.5, '#a8202e'], [1, '#e04a5a']])) +
      path('M60 120 L240 120', 'none', 'stroke="#f2b631" stroke-width="5"') +
      glow(c, 150, 150, 30, 30, '#ff4d5e', 0.7) + circ(150, 150, 17, c.rad([[0, '#ffc0c8'], [0.5, '#ff4d5e'], [1, '#8e0f28']], 0.4, 0.65)) +
      path('M86 180 Q90 200 84 210 Q78 200 86 180Z M212 180 Q216 196 212 204 Q206 196 212 180Z', '#e0283c', NS)),

  angels_bargain: (c) => {
    const wing = (fill: string) => path('M186 140 C140 98 64 96 8 118 C36 132 28 146 56 156 C34 168 56 178 88 176 C120 192 160 176 186 162Z', fill) +
      path('M150 132 C120 120 80 118 40 124 M150 152 C120 150 96 156 70 164', 'none', 'stroke="#c9c2b0" stroke-width="3" opacity=".8"');
    return glow(c, 200, 150, 200, 140, '#fff3c0', 0.35) +
      wing(c.lin([[0, '#ffffff'], [1, '#d9d2c0']], 0, 0, 0, 1)) + g('translate(400 0) scale(-1 1)', wing(c.lin([[0, '#efe9da'], [1, '#a9a08a']], 0, 0, 0, 1))) +
      glow(c, 200, 38, 70, 26, '#ffe58a', 0.7) +
      ell(200, 38, 56, 16, 'none', 'stroke="#f2b631" stroke-width="9"') + ell(200, 35, 56, 15, 'none', 'stroke="#fff6cf" stroke-width="3" opacity=".8"') +
      rect(190, 62, 20, 50, LEATHER(c), 4) + circ(200, 64, 10, c.rad([[0, '#fff6c0'], [0.6, '#f2b631'], [1, '#8a5208']], 0.35, 0.3)) + rect(158, 106, 84, 18, GOLD(c), 7) +
      poly([186, 124, 200, 124, 200, 294, 188, 268], c.lin([[0, '#ffffff'], [1, '#c4cdd9']])) + poly([200, 124, 214, 124, 212, 268, 200, 294], c.lin([[0, '#a6b2c2'], [1, '#56616f']]));
  },

  tempest_bow: (c) => {
    const bow = 'M50 10 C50 112 110 132 250 132 C390 132 450 112 450 10';
    return path(bow, 'none', 'stroke="#1f2a40" stroke-width="20" stroke-linecap="round"') +
      path(bow, 'none', `stroke="${c.lin([[0, '#b8c8e6'], [0.5, '#5a6f94'], [1, '#2b3850']])}" stroke-width="14" stroke-linecap="round"`) +
      path('M56 20 C58 96 110 120 240 124', 'none', 'stroke="#e6f0ff" stroke-width="3" opacity=".7"') +
      rect(226, 118, 48, 30, LEATHER(c), 7) +
      glow(c, 256, 168, 220, 34, '#ffe14d', 0.5) +
      poly([62, 168, 150, 150, 140, 164, 250, 148, 240, 164, 380, 150, 372, 160, 456, 166, 372, 176, 380, 186, 240, 172, 250, 188, 140, 172, 150, 186], c.lin([[0, '#fffbd0'], [1, '#ffb81f']])) +
      path('M18 74 Q30 50 50 58 Q62 40 80 54 Q92 66 78 80 Q50 88 18 74Z', c.lin([[0, '#ffffff'], [1, '#8fa0bd']])) +
      path('M420 74 Q432 50 452 58 Q464 40 482 54 Q494 66 480 80 Q452 88 420 74Z', c.lin([[0, '#ffffff'], [1, '#8fa0bd']]));
  },

  gloomfire_staff: (c) =>
    line('M150 494 L140 392 L162 306 L128 206 L92 128 L60 76', '#1e140c', 20) +
    line('M150 494 L140 392 L162 306 L128 206 L92 128 L60 76', c.lin([[0, '#8a6a4e'], [1, '#3a2a1c']], 0, 0, 1, 0), 13) +
    line('M146 490 L136 392 L158 306 L124 206 L88 128', '#b89874', 3, 'opacity=".5"') +
    [[141, 380], [158, 300], [104, 160]].map(([x, y]) => circ(x, y, 12, ball(c, '#5a4330'))).join('') +
    glow(c, 50, 60, 70, 70, '#7a3dff', 0.6) +
    path('M50 96 C16 84 14 50 32 28 C34 46 44 48 46 34 C46 18 58 8 68 2 C64 24 84 34 80 60 C78 84 66 96 50 96Z', c.lin([[0, '#b48cff'], [0.5, '#6a2bd9'], [1, '#2a0f6c']], 0, 0, 1, 1)) +
    glow(c, 54, 72, 22, 26, '#4dffb8', 0.7) +
    path('M52 90 C34 82 32 62 42 48 C46 60 54 58 56 46 C64 56 70 70 66 80 C64 88 58 90 52 90Z', c.lin([[0, '#e0fff2'], [1, '#2fd894']]), NS) +
    spark(86, 20, 7, '#c9a8ff') + spark(14, 12, 6, '#c9a8ff') + spark(92, 110, 5, '#4dffb8'),

  hollowvoid_rod: (c) =>
    line('M30 50 L370 250', '#1a1030', 26) + line('M30 50 L370 250', c.lin([[0, '#a58cd0'], [1, '#3a2a5a']], 0, 0, 0, 1), 18) +
    line('M34 44 L366 240', '#e0d4ff', 3, 'opacity=".5"') +
    circ(30, 50, 17, ball(c, '#f2b631')) + circ(370, 250, 17, ball(c, '#f2b631')) +
    glow(c, 200, 150, 96, 96, '#9b5de5', 0.6) +
    circ(200, 150, 58, c.lin([[0, '#c9a8ff'], [1, '#4a1f8a']], 0, 0, 1, 1)) +
    circ(200, 150, 50, c.rad([[0, '#000000'], [0.7, '#0c0618'], [1, '#2a1650']], 0.5, 0.5, 0.5), NS) +
    path('M200 116 C230 118 236 150 214 160 C196 168 184 150 196 140', 'none', 'stroke="#d8c4ff" stroke-width="5" stroke-linecap="round"') +
    path('M178 182 C160 172 160 150 172 138', 'none', 'stroke="#9b5de5" stroke-width="4" stroke-linecap="round" opacity=".8"') +
    circ(256, 92, 6, '#d8c4ff', NS) + circ(140, 214, 5, '#d8c4ff', NS) + circ(268, 196, 4, '#d8c4ff', NS) + spark(130, 90, 8, '#e8dcff'),

  boundless_orb: (c) =>
    glow(c, 150, 150, 150, 150, '#7a5cff', 0.4) +
    path('M150 22 A128 128 0 1 1 149.9 22Z M150 78 A72 72 0 1 0 150.1 78Z', c.lin([[0, '#5a4690'], [0.5, '#2a1f4a'], [1, '#0e0820']], 0, 0, 1, 1), 'fill-rule="evenodd"') +
    path('M54 96 A110 110 0 0 1 96 50', 'none', 'stroke="#c9b4ff" stroke-width="7" stroke-linecap="round" opacity=".7"') +
    circ(150, 150, 100, 'none', 'stroke="#b49bff" stroke-width="4" stroke-dasharray="14 10" opacity=".9"') +
    [[150, 50], [250, 150], [150, 250], [50, 150]].map(([x, y]) => glow(c, x, y, 22, 22, '#ffd34d', 0.6) + poly([x, y - 17, x + 12, y, x, y + 17, x - 12, y], GOLD(c, 1, 1)) + poly([x, y - 17, x + 12, y, x, y], '#fff6cf', `${NS} opacity=".6"`)).join('') +
    spark(78, 70, 9) + spark(232, 238, 8) + spark(236, 70, 6) + spark(66, 226, 6),

  echoing_lantern: (c) =>
    line('M118 100 Q118 22 150 22 Q182 22 182 100', '#3a3020', 12) + line('M118 100 Q118 22 150 22 Q182 22 182 100', c.lin([[0, '#c9b27a'], [1, '#6a5a3a']], 0, 0, 1, 0), 7) +
    poly([108, 98, 192, 98, 236, 124, 64, 124], c.lin([[0, '#6a6680'], [1, '#2a2836']])) +
    glow(c, 150, 206, 150, 130, '#ffb84d', 0.5) +
    rect(58, 122, 184, 168, c.lin([[0, '#6a6680'], [0.5, '#3d3a4a'], [1, '#1c1a24']], 0, 0, 1, 0), 16) +
    rect(78, 138, 144, 136, c.rad([[0, '#fff6c0'], [0.6, '#ffc94d'], [1, '#e07a1a']], 0.5, 0.55, 0.7), 10) +
    [30, 48, 66].map((r, i) => circ(150, 206, r, 'none', `stroke="rgba(255,255,255,${0.8 - i * 0.22})" stroke-width="4" stroke-dasharray="10 8"`)).join('') +
    path('M150 168 C172 194 170 228 150 236 C130 228 128 194 150 168Z', c.lin([[0, '#ffb04d'], [1, '#e0481a']])) + path('M150 196 C160 210 158 226 150 228 C142 226 140 210 150 196Z', '#fff6d0', NS) +
    line('M150 138 V274 M78 206 H222', '#2c2a36', 6) +
    poly([84, 290, 216, 290, 190, 320, 110, 320], c.lin([[0, '#5a5670'], [1, '#22202c']])) + rect(114, 318, 72, 60, c.lin([[0, '#4a4660'], [1, '#18161e']], 0, 0, 1, 0), 10) +
    line('M64 132 V280', '#a8a4c0', 3, 'opacity=".5"'),

  frostcore_aegis: (c) =>
    glow(c, 150, 160, 150, 140, '#7ad7ff', 0.4) +
    poly([150, 6, 104, 96, 150, 120], '#f0fbff') + poly([150, 6, 196, 96, 150, 120], '#a8e2f8') +
    poly([12, 118, 104, 96, 150, 120, 150, 294, 22, 232], c.lin([[0, '#d6f3ff'], [0.5, '#8fd0f0'], [1, '#4aa3d0']], 0, 0, 1, 1)) +
    poly([288, 118, 196, 96, 150, 120, 150, 294, 278, 232], c.lin([[0, '#6ab8e0'], [0.5, '#3a8cc0'], [1, '#164a7a']], 0, 0, 1, 1)) +
    line('M14 120 L104 98 L148 6', '#ffffff', 3, 'opacity=".8"') + line('M150 124 V290', '#ffffff', 2, 'opacity=".5"') +
    glow(c, 150, 196, 60, 60, '#ffffff', 0.6) +
    circ(150, 196, 40, c.rad([[0, '#ffffff'], [0.7, '#dff6ff'], [1, '#9ad8f5']], 0.4, 0.35)) +
    line('M150 164 V228 M122 180 L178 212 M122 212 L178 180', '#3a86c8', 5) +
    spark(230, 140, 9, '#ffffff') + spark(60, 210, 6, '#e8fbff'),

  natures_bulwark: (c) =>
    [110, 160, 210, 260, 310, 360].map((x, i) => poly([x - 22, 296, x - 22, 222 - (i % 2) * 8, x, 200 - (i % 2) * 8, x + 22, 222 - (i % 2) * 8, x + 22, 296], c.lin([[0, '#d9a066'], [0.5, '#a86e3c'], [1, '#5e3a1e']], 0, 0, 1, 0)) + line(`M${x - 18} ${226 - (i % 2) * 8} V292`, '#ecbf88', 2, 'opacity=".5"')).join('') +
    path('M30 296 L36 140 Q40 90 50 70 Q60 90 64 140 L70 296Z', WOOD(c)) + line('M44 120 Q48 200 46 280 M58 160 Q56 220 60 280', '#5e3a1e', 3, 'opacity=".6"') +
    circ(50, 50, 42, c.rad([[0, '#7ccf6a'], [0.6, '#2f7d3a'], [1, '#14401a']], 0.38, 0.32)) +
    circ(34, 38, 20, c.rad([[0, '#b4f09a'], [1, '#4caf50']], 0.35, 0.3), NS) + circ(66, 58, 16, c.rad([[0, '#9be27a'], [1, '#2f7d3a']], 0.35, 0.3), NS) +
    line('M70 250 C140 226 220 270 300 236 C340 222 370 238 396 228', '#1f4a17', 9) + line('M70 250 C140 226 220 270 300 236 C340 222 370 238 396 228', '#4caf50', 5) +
    [[130, 238], [210, 252], [290, 236], [360, 230]].map(([x, y]) => path(`M${x} ${y} q12 -18 26 -10 q-10 16 -26 10z`, c.lin([[0, '#b4f09a'], [1, '#2f7d3a']]))).join('') +
    glow(c, 160, 262, 22, 22, '#7cf0c8', 0.7) + circ(160, 262, 10, c.rad([[0, '#ffffff'], [1, '#3fd4a0']], 0.35, 0.3)),

  // ================= Legendary (2x3, drawn to fill the box) =================
  berserkers_heart: (c) =>
    glow(c, 100, 160, 110, 150, '#ff5a28', 0.45) +
    path('M100 40 C80 70 70 90 78 118 C66 104 60 84 64 66 C44 90 46 120 60 140 L140 140 C154 120 156 90 136 66 C140 84 134 104 122 118 C130 90 120 70 100 40Z', c.lin([[0, '#fff3b0'], [0.5, '#ff9a1e'], [1, '#e0481a']], 0, 0, 0, 1)) +
    path(heartD(100, 196, 80), c.rad([[0, '#ff6a5a'], [0.55, '#c0262d'], [1, '#5e0d10']], 0.36, 0.3, 0.8)) +
    path('M100 150 C126 160 150 190 100 276 C150 200 160 150 100 150Z', '#3a0606', `${NS} opacity=".2"`) +
    line('M36 160 C40 140 54 128 70 126', '#ff9a8f', 8, 'opacity=".6"') +
    glow(c, 100, 200, 40, 60, '#ffcf4d', 0.8) +
    path('M100 148 L88 176 L108 194 L90 222 L104 248 L114 224 L96 204 L116 182Z', c.lin([[0, '#fff6c0'], [1, '#ff8a1e']])) +
    poly([22, 136, 4, 108, 34, 124], STEEL(c)) + poly([178, 136, 196, 108, 166, 124], STEEL(c)) +
    poly([40, 108, 32, 76, 54, 100], STEEL(c)) + poly([160, 108, 168, 76, 146, 100], STEEL(c)) +
    spark(160, 40, 9, '#fff1b0') + spark(34, 54, 6, '#ffd84d'),

  starcallers_galaxy: (c) =>
    glow(c, 100, 120, 100, 110, '#8b5cf6', 0.5) +
    path('M54 292 Q100 266 146 292Z', GOLD(c, 1, 0)) + rect(60, 280, 80, 14, GOLD(c), 6) +
    rect(92, 176, 16, 108, GOLD(c, 1, 0), 5) + circ(100, 230, 11, ball(c, '#f2b631')) +
    path('M54 176 Q100 196 146 176 L140 170 Q100 186 60 170Z', GOLD(c)) +
    ell(100, 118, 92, 26, 'none', 'stroke="#f2b631" stroke-width="7" opacity=".9" transform="rotate(-14 100 118)"') +
    circ(100, 118, 54, c.rad([[0, '#f0e8ff'], [0.25, '#b48cff'], [0.6, '#4a2fb0'], [1, '#140a48']], 0.4, 0.35, 0.7)) +
    path('M70 112 C80 90 116 88 124 108 C130 124 112 138 98 130 C88 124 94 112 104 116', 'none', 'stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".75"') +
    [[76, 96], [128, 136], [118, 92], [84, 140]].map(([x, y]) => circ(x, y, 2.2, '#ffffff', NS)).join('') +
    path('M8 128 A92 26 -14 0 0 192 108', 'none', 'stroke="#ffe58a" stroke-width="7" stroke-linecap="round" transform="rotate(0)" opacity=".95"') +
    circ(22, 140, 12, ball(c, '#5ab8ff')) + circ(178, 92, 9, ball(c, '#ff8a5a')) +
    glow(c, 160, 34, 22, 22, '#ffe58a', 0.7) + star(160, 34, 15, c.lin([[0, '#fffbd0'], [1, '#f2b631']], 0, 0, 1, 1)) +
    spark(36, 40, 10) + spark(170, 220, 8, '#e8dcff') + spark(30, 220, 6, '#e8dcff'),

  worldspine_core: (c) =>
    glow(c, 100, 170, 110, 140, '#ff7a1a', 0.4) +
    poly([10, 296, 22, 200, 50, 150, 64, 86, 110, 40, 132, 6, 170, 30, 188, 100, 194, 200, 192, 296], c.lin([[0, '#b8b0a4'], [0.45, '#6f6a64'], [1, '#2e2a26']], 0, 0, 1, 0)) +
    poly([110, 40, 132, 6, 170, 30, 150, 60], '#d8d0c4') + poly([22, 200, 50, 150, 74, 170, 46, 230], '#a49c90') +
    poly([132, 6, 170, 30, 188, 100, 194, 200, 192, 296, 120, 296, 150, 60], '#16120e', `${NS} opacity=".25"`) +
    line('M100 176 L72 120 L84 70 M100 176 L150 140 L162 80 M100 176 L60 236 L40 290 M100 176 L146 240 L160 292', '#ff8a1e', 5) +
    line('M100 176 L72 120 L84 70 M100 176 L150 140 L162 80 M100 176 L60 236 L40 290 M100 176 L146 240 L160 292', '#fff1b0', 1.8) +
    glow(c, 100, 176, 56, 56, '#ffb02e', 0.85) +
    circ(100, 176, 30, c.rad([[0, '#fffbe0'], [0.45, '#ffb02e'], [1, '#c0281a']], 0.42, 0.38)) +
    path('M86 52 Q100 28 118 22', 'none', 'stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity=".6"') +
    path('M104 34 q8 -16 20 -12 q-6 12 -20 12z M104 34 q-12 -10 -22 -4 q8 10 22 4z', c.lin([[0, '#9be27a'], [1, '#2f7d3a']])) +
    spark(170, 150, 7, '#fff1b0'),

  trappers_snarebow: (c) => {
    const limb = 'M100 120 C70 120 30 112 20 40';
    const feathers = (k: number) => [0.2, 0.45, 0.7].map((t) => g(`translate(${100 - 80 * t} ${120 - 70 * t * t - 10 * t}) rotate(${-40 - 30 * t})`, path('M0 0 Q14 -8 30 0 Q14 8 0 0Z', k ? '#f3ede0' : '#d9d0bc'))).join('');
    return glow(c, 100, 130, 100, 130, '#5ad1e6', 0.3) +
      line('M20 40 L100 160 L180 40', '#efe6cf', 2.5) +
      line(limb, '#1f2a40', 20) + line(limb, c.lin([[0, '#b8c8e6'], [1, '#3a4a68']]), 12) + feathers(1) +
      g('translate(200 0) scale(-1 1)', line(limb, '#1f2a40', 20) + line(limb, c.lin([[0, '#8fa0bd'], [1, '#2b3850']]), 12) + feathers(0)) +
      rect(86, 100, 28, 196, WOOD(c), 8) + line('M92 108 V288', '#ecbf88', 3, 'opacity=".5"') +
      rect(80, 200, 40, 20, STEEL(c), 5) + line('M88 236 L112 246 M88 254 L112 264 M88 272 L112 282', '#4a2a14', 3) +
      line('M100 160 V30', '#6b4223', 6) + poly([100, 4, 112, 32, 100, 28, 88, 32], STEEL(c)) +
      poly([100, 150, 90, 170, 100, 164, 110, 170], '#e0393e') +
      path('M120 230 C160 220 176 250 160 270 C146 288 120 280 126 260', 'none', 'stroke="#c9a46a" stroke-width="5" stroke-linecap="round"') +
      spark(170, 160, 8, '#e8fbff');
  },

  nightfall_kris: (c) =>
    glow(c, 100, 150, 100, 150, '#8b5cf6', 0.45) +
    path('M100 6 C112 30 88 50 104 76 C120 102 88 122 104 148 C116 168 108 188 112 210 L88 210 C92 188 84 168 92 148 C80 122 106 100 92 76 C78 50 100 30 100 6Z', c.lin([[0, '#9d7bff'], [0.45, '#4a2f9a'], [1, '#160a40']], 0, 0, 1, 0)) +
    path('M100 14 C108 34 90 52 102 76 C114 100 92 122 102 148 C110 168 104 188 106 206', 'none', 'stroke="#d8c4ff" stroke-width="3" stroke-linecap="round" opacity=".85"') +
    poly([56, 206, 144, 206, 132, 222, 68, 222], GOLD(c)) + circ(100, 214, 9, GEM(c, '#b48cff')) +
    rect(90, 222, 20, 46, c.lin([[0, '#4a3a6a'], [1, '#160a28']], 0, 0, 1, 0), 5) + line('M90 232 L110 240 M90 248 L110 256', '#8a6ad0', 2.5) +
    glow(c, 100, 278, 34, 22, '#e8dcff', 0.6) +
    path('M72 268 A30 30 0 1 0 128 268 A24 24 0 1 1 72 268Z', c.lin([[0, '#ffffff'], [1, '#c9b4ff']])) +
    spark(40, 60, 9, '#e8dcff') + spark(160, 120, 7, '#e8dcff') + spark(44, 180, 5, '#ffffff') + circ(160, 40, 2.5, '#ffffff', NS) + circ(34, 120, 2, '#ffffff', NS),

  hundredfold_scabbard: (c) =>
    glow(c, 100, 150, 100, 150, '#c8d7eb', 0.3) +
    [[-56, -26], [-28, -13], [0, 0], [28, 13], [56, 26]].map(([dx, a]) => g(`rotate(${a} 100 130)`,
      rect(96 + dx * 0.4, 24, 8, 92, c.lin([[0, '#6e4024'], [1, '#2e1a0c']], 0, 0, 1, 0), 3) + circ(100 + dx * 0.4, 22, 8, ball(c, '#f2b631')) + rect(84 + dx * 0.4, 104, 32, 9, GOLD(c), 4))).join('') +
    path('M44 116 L156 116 L144 286 L100 298 L56 286Z', c.lin([[0, '#c98a58'], [0.47, '#8a5430'], [0.53, '#6a3c20'], [1, '#2e1a0c']], 0, 0, 1, 0)) +
    [140, 200, 256].map((y) => rect(44 + (y - 116) * 0.08, y, 112 - (y - 116) * 0.16, 12, GOLD(c), 4)).join('') +
    line('M54 124 L62 282', '#f0c898', 3, 'opacity=".45"') +
    circ(100, 175, 10, GEM(c, '#5ab8ff')) + spark(160, 40, 9) + spark(40, 70, 6),

  blast_powder_barrel: (c) =>
    glow(c, 100, 190, 100, 110, '#ff8a28', 0.3) +
    path('M40 120 Q28 200 40 284 Q100 302 160 284 Q172 200 160 120 Q100 102 40 120Z', c.lin([[0, '#d9a066'], [0.45, '#8a5a32'], [1, '#3a2210']], 0, 0, 1, 0)) +
    line('M60 116 Q56 200 60 290 M100 110 V296 M140 116 Q144 200 140 290', '#3a2210', 2.5, 'opacity=".45"') +
    [150, 204, 258].map((y) => path(`M${36 - (y === 204 ? 4 : 0)} ${y} Q100 ${y + 18} ${164 + (y === 204 ? 4 : 0)} ${y} L${164 + (y === 204 ? 4 : 0)} ${y + 12} Q100 ${y + 30} ${36 - (y === 204 ? 4 : 0)} ${y + 12}Z`, c.lin([[0, '#c4cdd9'], [1, '#3c4552']], 0, 0, 1, 0))).join('') +
    ell(100, 118, 60, 14, c.lin([[0, '#5a3a1f'], [1, '#2a180a']])) +
    rect(70, 172, 60, 40, c.lin([[0, '#fff6dc'], [1, '#c9b88e']], 0, 0, 1, 1), 5) +
    circ(100, 186, 10, '#1a1030', NS) + rect(94, 192, 12, 8, '#1a1030', 2, NS) + circ(96, 185, 3, '#fff6dc', NS) + circ(104, 185, 3, '#fff6dc', NS) +
    [[56, 92, 22], [104, 80, 26], [150, 94, 20]].map(([x, y, r]) => circ(x, y, r, c.rad([[0, '#6a6680'], [0.5, '#2a2836'], [1, '#0a0a10']], 0.35, 0.3)) + rect(x - 6, y - r - 8, 12, 10, '#5a5670', 2) + circ(x - r * 0.35, y - r * 0.35, r * 0.22, '#ffffff', `${NS} opacity=".45"`)).join('') +
    line('M104 46 Q118 28 132 30', '#c9a46a', 4) +
    glow(c, 134, 28, 24, 24, '#ffcf4d', 0.9) + spark(134, 28, 14, '#fff6c0') + spark(160, 50, 6, '#ffb02e'),

  doomsday_array: (c) =>
    glow(c, 100, 200, 80, 120, '#ff3b3b', 0.4) +
    path('M86 120 L114 120 L140 298 L60 298Z', c.lin([[0, '#ff5a4a', 0.85], [0.5, '#ff3b3b', 0.55], [1, '#ff3b3b', 0.2]], 0, 0, 0, 1), NS) +
    path('M96 120 L104 120 L114 298 L86 298Z', '#ffe0d8', `${NS} opacity=".75"`) +
    line('M100 40 V18', '#8996a8', 4) + circ(100, 14, 6, ball(c, '#ff4d4d')) +
    [1, -1].map((k) => g(k > 0 ? '' : 'translate(200 0) scale(-1 1)',
      rect(6, 56, 62, 40, c.lin([[0, '#5a8ae0'], [0.5, '#1f3f8a'], [1, '#0a1a44']], 0, 0, 1, 1), 3) +
      line('M27 56 V96 M47 56 V96 M6 76 H68', '#9ac0ff', 1.5, 'opacity=".7"') + rect(68, 72, 14, 8, '#56616f', 2))).join('') +
    path('M80 40 L120 40 L132 76 L120 116 L80 116 L68 76Z', c.lin([[0, '#a6b2c2'], [0.5, '#4f5a6a'], [1, '#1a1f28']], 0, 0, 1, 0)) +
    line('M82 46 L72 76 L82 110', '#e6ebf0', 3, 'opacity=".55"') +
    glow(c, 100, 104, 24, 24, '#ff3b3b', 0.9) + circ(100, 102, 13, c.rad([[0, '#ffd0c8'], [0.5, '#ff3b3b'], [1, '#7a0a0a']], 0.4, 0.35)) +
    spark(170, 150, 7, '#ffd0c8') + spark(30, 200, 6, '#ffd0c8'),
};
