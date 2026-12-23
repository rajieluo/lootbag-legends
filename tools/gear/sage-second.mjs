// Jinhou's second set: the Havoc in Heaven costume, the gourd that answers back, and a staff made of his brothers' arms.
import { PI, ball, bar, box, cone, band, hoop, both, sheet, rod, mix } from '../model-kit.mjs';

const HAVOC = 'skin_sage_havoc', GOURD = 'back_sage_gourd', ARMS = 'weapon_sage_brothers';
const SX = 3.2, SY = 3.3, ALONG = [PI / 2, 0, 0], FLAT = [PI / 2, 0, 0];

export const catalog = [
  { id: HAVOC, type: 'skin', champion: 'sage', kit: true, fx: 'sparkles', name: 'Havoc in Heaven', blurb: 'He rearranged the stars on his way out. A few of them decided to come along.', price: 700 },
  { id: GOURD, type: 'back', champion: 'sage', name: 'Answering Gourd', blurb: 'If it calls your name, do not say yes. The last demon who did is still in there.', price: 300 },
  { id: ARMS, type: 'weapon', champion: 'sage', name: "Brothers' Arms", blurb: "Pigsy's rake on one end, Sandy's spade on the other. Both have been asking where they went.", price: 350, replace: 'Staff' },
];

export const skins = {
  // fur the colour of midnight, a robe of night sky, sunlit gold and eyes like two stars
  [HAVOC]: {
    c98a3c: '3a3f9e', a56a28: '23256b', f6d3ae: 'c9d2ff', f9e0c4: 'e8ecff', f3c9a0: '9aa6ee',
    '5e320f': '171848', '5b3416': '2a2c78', '5b2410': '23256b', fff7db: '171848',
    f59e0b: 'fff2b0_n', '3a1a06': 'fff2b0_n',
    dc2626: '6a35c8', '991b1b': '1a1650', fbbf24: 'ffd25a', d49a12: 'e09a2a',
    ee9a3a: '14123f', '2e1a14': '14123f', ef4444: 'fff2b0_n', c81e1e: '23256b',
  },
};

const HALO = [0, 5.5, -1.95];
const TAG = [-1.75, 5.05, -2.5];
export const motion = {
  [HAVOC]: [
    { group: 'Rays', into: 'Head', steps: [{ k: 'spin', at: HALO, axis: [0, 0, 1], rate: 0.06 }] },
    { group: 'Planets', into: 'Torso', steps: [{ k: 'spin', at: [0, 0, 0], axis: [0, 1, 0], rate: 0.13 }] },
  ],
  [GOURD]: [{ group: 'Tag', into: 'Torso', steps: [{ k: 'swing', at: TAG, axis: [0, 0, 1], amp: 14, rate: 0.8 }] }],
};

/** A flat crescent, R across to its back, opening toward +Y. */
function crescent(R, bite = 0.62, thick = 0.24) {
  const pts = [];
  for (let k = 0; k <= 14; k++) { const a = PI * (0.88 + (1.24 * k) / 14); pts.push([Math.cos(a) * R, Math.sin(a) * R]); }
  const [x1, y1] = pts[14], [x0, y0] = pts[0], c = y0 + R * bite * 0.55, r = Math.hypot(x0, y0 - c);
  const a1 = Math.atan2(y1 - c, x1), a0 = Math.atan2(y0 - c, x0);
  const from = a1, to = a0 > a1 ? a0 - 2 * PI : a0;
  for (let k = 1; k < 12; k++) { const a = from + ((to - from) * k) / 12; pts.push([Math.cos(a) * r, c + Math.sin(a) * r]); }
  return sheet(pts, thick);
}

export function models(build) {
  // ================================================================ Havoc in Heaven
  {
    const SUN = 'ffc02e', HOT = 'ff8a1a', GOLD = 'ffd25a', MOON = 'e6edff', STAR = 'fff2b0', NIGHT = '14123f';
    const g = build(HAVOC, 'gear', 0);
    // the sun behind his head: a ring that stays and rays that turn
    const head = g('Head', [0, 3.6, 0]);
    head(GOLD, hoop(1.95, 0.17, 20), HALO);
    head(HOT, hoop(1.62, 0.09, 20), HALO, [0, 0, 0], 1, true);
    const rays = g('Rays', HALO);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * 2 * PI, l = k % 2 ? 0.8 : 1.35, r = 2.15 + l / 2;
      rays(k % 2 ? HOT : SUN, cone(0.32, l, 4), [HALO[0] + Math.sin(a) * r, HALO[1] + Math.cos(a) * r, HALO[2]], [0, 0, -a], [1, 1, 0.45], true);
    }
    // stars in his fur
    for (const [x, y, z, r] of [[0.75, 6.05, 0.75, 0.13], [-0.9, 5.95, 0.5, 0.1], [1.25, 5.3, -0.9, 0.12], [-1.15, 5.6, -0.85, 0.14], [0.35, 6.25, -0.6, 0.1], [-0.4, 5.6, -1.5, 0.12]]) head(STAR, ball(r, 0), [x, y, z], [0, 0, 0], 1, true);
    const torso = g('Torso', [0, 1.7, 0]);
    // a constellation on the breastplate, stars round the kilt
    const S = [[-0.42, 3.1, 1.08], [-0.12, 2.72, 1.14], [0.22, 2.95, 1.1], [0.46, 2.55, 1.14]];
    S.forEach((p, i) => {
      torso(STAR, ball(0.11, 0), p, [0, 0, 0], 1, true);
      if (i) rod(torso, STAR, S[i - 1], p, 0.03, 0.03, 4, true);
    });
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * 2 * PI + 0.35;
      torso(STAR, ball(k % 2 ? 0.1 : 0.14, 0), [Math.sin(a) * 1.22, 1.45 + 0.22 * (k % 3), Math.cos(a) * 1.22], [0, 0, 0], 1, true);
    }
    // a cape of night with the river of stars down it
    torso('2a1f78', sheet([[-1.05, 0], [1.05, 0], [1.65, -2.9], [0.85, -2.55], [0, -3.05], [-0.85, -2.55], [-1.65, -2.9]], 0.12), [0, 3.75, -1.2], [0.24, 0, 0]);
    for (const [x, y, r] of [[-0.7, -0.5, 0.12], [-0.35, -0.95, 0.09], [-0.5, -1.35, 0.13], [0.05, -1.5, 0.1], [0.3, -1.95, 0.14], [0.7, -2.1, 0.09], [0.85, -2.45, 0.12], [0.75, -0.8, 0.08]]) torso(STAR, ball(r, 0), [x, 3.75 + y * Math.cos(0.24), -1.3 + y * Math.sin(0.24)], [0, 0, 0], 1, true);
    // two worlds that go round him
    const p = g('Planets', [0, 0, 0]);
    p('ff9a6a', ball(0.55, 1), [3.5, 4.3, 0]);
    p(GOLD, hoop(0.88, 0.09, 14), [3.5, 4.3, 0], [PI / 2 - 0.45, 0.2, 0]);
    p('4fd0c8', ball(0.42, 1), [-3.4, 3.6, 0.8]);
    p('e8ecff', ball(0.15, 0), [-3.95, 3.95, 0.9]);
    // the staff: the sun on one end, the moon on the other
    const staff = g('Staff', [0, 0, 0]);
    staff(SUN, ball(0.85, 1), [SX, SY, 12.1], [0, 0, 0], 1, true);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * 2 * PI;
      staff(HOT, cone(0.27, 0.7, 4), [SX + Math.sin(a) * 1.15, SY, 12.1 + Math.cos(a) * 1.15], [PI / 2, 0, -a], 1, true);
    }
    staff(MOON, crescent(1.45), [SX, SY, -12.2], [-PI / 2, 0, 0], 1, true);
    both((s) => { for (const z of [2.8, 7.2]) staff(STAR, ball(0.4, 0), [SX, SY, z * s], [0, 0, 0], 1, true); });
  }

  // ================================================================ Answering Gourd
  {
    const SKIN = '9a2fae', SKIN_HI = 'c054cf', GOLD = 'fbbf24', RED = 'dc2626', PAPER = 'ffe98a';
    const g = build(GOURD, 'gear', 0), torso = g('Torso', [0, 1.7, 0]);
    // it leans out over his right shoulder, as big as he is wide
    const A = [-0.75, 3.75, -2.25], B = [-1.75, 5.75, -2.25], tilt = [0, 0, Math.atan2(-(B[0] - A[0]), B[1] - A[1])];
    const at = (k) => mix(A, B, k);
    torso(SKIN, ball(1.35, 1), A, tilt, [1, 0.95, 1]);
    torso(SKIN, bar(0.62, 0.95, 0.9, 9), at(0.55), tilt);
    torso(SKIN_HI, ball(0.92, 1), B, tilt, [1, 0.95, 1]);
    torso(GOLD, band(0.68, 0.32, 0.18, 10), at(0.62), tilt);
    torso(SKIN_HI, bar(0.3, 0.45, 0.6, 7), at(1.42), tilt);
    torso(GOLD, band(0.28, 0.2, 0.14, 8), at(1.52), tilt);
    torso('8a5a2a', bar(0.34, 0.26, 0.45, 7), at(1.68), tilt);
    // eyes nobody painted on, glowing through the skin
    both((s) => torso('b6ff3a', box(0.42, 0.15, 0.12), [A[0] + 0.45 * s, A[1] + 0.2, A[2] - 1.28], [0, 0, 0.35 * s], 1, true));
    torso('b6ff3a', box(0.8, 0.11, 0.12), [A[0], A[1] - 0.35, A[2] - 1.25], [0, 0, 0], 1, true);
    // the cord across his chest
    torso(RED, box(0.28, 2.9, 0.16), [0.05, 2.95, 1.12], [-0.05, 0, 0.72]);
    torso(RED, box(0.28, 0.24, 2.3), [-0.95, 3.75, -0.2], [0, 0, 0]);
    const tag = g('Tag', TAG);
    rod(tag, RED, TAG, [TAG[0] - 0.1, TAG[1] - 0.5, TAG[2] - 0.75], 0.05);
    tag(PAPER, box(0.62, 1.35, 0.07), [TAG[0] - 0.15, TAG[1] - 1.1, TAG[2] - 0.95]);
    for (const [x, y, w] of [[0, 0.42, 0.4], [-0.06, 0.16, 0.26], [0.04, -0.1, 0.36], [0, -0.4, 0.4]]) tag(RED, box(w, 0.13, 0.1), [TAG[0] - 0.15 + x, TAG[1] - 1.1 + y, TAG[2] - 0.96], [0, 0, x * 2]);
  }

  // ================================================================ Brothers' Arms
  {
    const WOOD = '5b3420', GOLD = 'fbbf24', GOLD_DARK = 'd49a12', IRON = '5e6b7a', STEEL = 'd5deea', RED = 'dc2626', BLUE = '2b62b8';
    const staff = build(ARMS, 'gear', 0)('Staff', [0, 0, 0]);
    const at = (z, x = 0, y = 0) => [SX + x, SY + y, z];
    staff(WOOD, bar(0.3, 0.3, 22.4, 8), at(0), ALONG);
    // red cord on Pigsy's half, blue on Sandy's, tied in the middle
    for (const z of [3.4, 4.0, 4.6, 8.6]) staff(RED, bar(0.38, 0.38, 0.4, 8), at(z), ALONG);
    for (const z of [3.4, 4.0, 4.6, 8.6]) staff(BLUE, bar(0.38, 0.38, 0.4, 8), at(-z), ALONG);
    staff(GOLD, bar(0.44, 0.44, 1.3, 8), at(0), ALONG);
    // the rake: a gold bar with nine teeth
    staff(GOLD_DARK, bar(0.52, 0.4, 0.9, 8), at(11.0), ALONG);
    staff(GOLD, box(3.9, 0.6, 0.6), at(11.6));
    both((s) => staff(RED, ball(0.42, 0), at(11.6, 2.0 * s)));
    for (let k = 0; k < 9; k++) staff(STEEL, cone(0.19, 1.3, 4), at(12.45, (k - 4) * 0.43, -0.12), [PI / 2 + 0.2, 0, 0]);
    // the spade: a wide crescent, two rings that ought to jingle
    staff(GOLD_DARK, bar(0.4, 0.52, 0.9, 8), at(-10.6), ALONG);
    staff(STEEL, crescent(1.75, 0.62, 0.26), at(-11.95), [-PI / 2, 0, 0]);
    staff(IRON, box(1.1, 0.4, 0.7), at(-11.1));
    both((s) => staff(GOLD, hoop(0.32, 0.09, 8), at(-11.0, 0.85 * s), FLAT));
  }
}
