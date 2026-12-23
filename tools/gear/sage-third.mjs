// Jinhou's Unsealed costume: a stone hand on his back, broken chains and a torn seal.
import { PI, box, ball, bar, cone, hoop, both, sheet, rod, mix } from '../model-kit.mjs';

const SEAL = 'skin_sage_unsealed';
const SX = 3.2, SY = 3.3;

export const catalog = [
  { id: SEAL, type: 'skin', champion: 'sage', kit: true, fx: 'embers', name: 'Unsealed', blurb: 'They dropped a mountain on him. Five hundred years later he stood up, and kept a piece.', price: 700 },
];

export const skins = {
  // fur the colour of ash, armour of broken rock, every seam still lit gold
  [SEAL]: {
    c98a3c: '6b5a58', a56a28: '42373a', f6d3ae: 'dcb892', f9e0c4: 'ecd2b0', f3c9a0: 'b98f70',
    '5e320f': '2a2022', '5b3416': '3a2a28', '5b2410': '3a2020', fff7db: '2a2022', f59e0b: 'ffd23a_n', '3a1a06': '1c1517',
    dc2626: '5a606a', '991b1b': '3a3f48', fbbf24: 'ffb52e_n', d49a12: '747b86', ee9a3a: '8a6a48', '2e1a14': '2c2f36', ef4444: 'fff0a0_n', c81e1e: '3a3f48',
  },
};

/** A run of chain links from a to b. */
function chain(add, hex, a, b, n, r = 0.2) {
  for (let i = 0; i < n; i++) add(hex, hoop(r, 0.075, 7), mix(a, b, (i + 0.5) / n), [i % 2 ? PI / 2 : 0, i % 2 ? 0 : PI / 2, 0], [1, 1.25, 1]);
}

export function models(build) {
  // ================================================================ Unsealed
  {
    const ROCK = '6f757f', ROCK_DARK = '4a4f58', MOSS = '6a9a44', LIT = 'ffb52e', PAPER = 'ffe27a', IRON = '343840', RED = 'd0281e';
    const g = build(SEAL, 'gear', 0), torso = g('Torso', [0, 1.7, 0]);
    // the hand of the mountain, still closed over his shoulders
    torso(ROCK_DARK, box(3.4, 2.3, 1.2), [0, 4.1, -2.35], [-0.12, 0, 0]);
    torso(ROCK, box(3.0, 1.0, 1.35), [0, 3.2, -2.3], [-0.12, 0, 0.05]);
    [[-1.35, 7.0, 0.95], [-0.45, 7.75, 1.1], [0.45, 7.6, 1.1], [1.3, 7.0, 0.95]].forEach(([x, y, w], i) => {
      const a = [x, 5.0, -2.5], b = [x * 1.12, y, -2.55], c = [x * 1.1, y + 0.55, -1.3];
      rod(torso, ROCK, a, b, 0.5 * w, 0.46 * w, 6);
      torso(ROCK_DARK, ball(0.5 * w, 0), b, [i, i, 0]);
      rod(torso, i % 2 ? ROCK : ROCK_DARK, b, c, 0.45 * w, 0.34 * w, 6);
      torso(LIT, box(0.8 * w, 0.1, 0.8 * w), mix(a, b, 0.45), [0, 0, 0.15 * (i - 1.5)], 1.12, true);
    });
    // its thumb over one shoulder
    rod(torso, ROCK, [1.6, 3.9, -2.2], [2.35, 4.9, -1.5], 0.55, 0.48, 6);
    rod(torso, ROCK_DARK, [2.35, 4.9, -1.5], [2.3, 5.2, -0.4], 0.46, 0.34, 6);
    for (const [x, y, z, r] of [[-1.5, 7.65, -1.6, 0.42], [0.5, 8.2, -1.8, 0.46], [-0.9, 5.3, -2.5, 0.5], [2.35, 5.3, -1.0, 0.36]]) torso(MOSS, ball(r, 0), [x, y, z], [x, 0, 0], [1.2, 0.45, 1.1]);
    // the seal that failed, torn down the middle
    torso(PAPER, sheet([[-0.6, 1.3], [0.6, 1.3], [0.6, -0.7], [0.25, -0.5], [0.05, -1.1], [-0.2, -0.75], [-0.6, -1.3]], 0.1), [0, 4.3, -3.02], [-0.12, 0, 0]);
    for (const [y, w] of [[5.15, 0.75], [4.75, 0.45], [4.35, 0.8], [3.95, 0.5]]) torso(RED, box(w, 0.14, 0.14), [0, y, -3.04 + (y - 4.3) * -0.12], [-0.12, 0, 0]);
    // cracks through his armour
    for (const [a, b] of [[[-0.7, 3.3, 1.02], [-0.25, 2.5, 1.12]], [[-0.25, 2.5, 1.12], [-0.55, 2.0, 1.05]], [[0.7, 3.2, 1.02], [0.4, 2.3, 1.1]]]) rod(torso, LIT, a, b, 0.06, 0.06, 4, true);
    const head = g('Head', [0, 3.6, 0]);
    both((s) => head(ROCK, cone(0.4, 0.9, 5), [1.0 * s, 6.05, 0.1], [0, 0, -0.5 * s]));
    both((s) => {
      const arm = g(s > 0 ? 'ArmL' : 'ArmR', [1.15 * s, 3.25, 0]);
      arm(IRON, bar(0.52, 0.52, 0.45, 8), [1.29 * s, 1.85, 0.05]);
      chain(arm, IRON, [1.62 * s, 1.75, 0.1], [2.0 * s, 0.75, 0.3], 4, 0.24);
      arm(ROCK, ball(0.66, 0), [1.25 * s, 3.05, 0], [0.4, 0.3 * s, 0], [1, 0.9, 1]);
    });
    // rock still stuck to the staff
    const staff = g('Staff', [0, 0, 0]);
    both((s) => {
      staff(ROCK, ball(1.05, 0), [SX, SY, 12.0 * s], [0.4, 0.2, 0.7], [0.95, 0.95, 1.15]);
      staff(ROCK_DARK, ball(0.68, 0), [SX + 0.5, SY + 0.35, 11.2 * s], [1, 0.4, 0]);
      staff(LIT, hoop(1.0, 0.09, 9), [SX, SY, 12.1 * s], [0.25, 0.2, 0], 1, true);
      for (const z of [6.4, 6.9, 7.4]) staff(IRON, hoop(0.42, 0.1, 8), [SX, SY, z * s], [0, 0, 0]);
    });
  }
}
