// Add-ons for Searra: marshmallows on her horns, two back pieces, a very small knight and a hoard that follows her.
import { PI, box, ball, bar, cone, band, hoop, both, sheet, aim, mix, minus, rod } from '../model-kit.mjs';

const HEAD = [0, 3.4, 0], TORSO = [0, 1.7, 0];
const GOLD = 'fbc53a', GOLD_DARK = 'c98a1e', STEEL = 'b8c4d2', STEEL_DARK = '7f8da0', LEATHER = '6b3f22', RED = 'e0342e', BLUE = '2f62d0', CREAM = 'fff6e4', INK = '1d1712';

export const catalog = [
  { id: 'head_searra_smores', type: 'head', champion: 'searra', name: 'Horn Marshmallows', blurb: 'Golden brown on every side. The one that caught fire was on purpose.', price: 250 },
  { id: 'back_searra_souvenirs', type: 'back', champion: 'searra', name: "Knights' Leftovers", blurb: 'Every knight leaves something behind. Mostly in a hurry.', price: 300 },
  { id: 'back_searra_whelp', type: 'back', champion: 'searra', name: 'Whelp Carrier', blurb: 'He is learning to fly from the best seat in the house. He flaps, she does the rest.', price: 300 },
  { id: 'side_searra_knight', type: 'side', champion: 'searra', name: 'Very Brave Knight', blurb: 'He has challenged her every day for a year. She packs his lunch.', price: 400 },
  { id: 'side_searra_coins', type: 'side', champion: 'searra', name: 'Runaway Hoard', blurb: 'She stopped counting it, so now it follows her around for attention.', price: 500 },
];

const W = [0, 5.35, -2.45]; // the whelp's middle
const K = [-3.5, 0.1, 0.9]; // where the knight stands
const flap = (s) => [{ k: 'bob', off: [0, 0.1, 0], rate: 0.9 }, { k: 'swing', at: [W[0] + 0.45 * s, W[1] + 0.5, W[2] - 0.2], axis: [0, 0, s], amp: 28, rate: 2.2, bias: 0.2 }];
const HOP = { k: 'bob', off: [0, 0.22, 0], rate: 1.5 };
export const motion = {
  back_searra_souvenirs: [{ group: 'Pennant', into: 'Torso', steps: [{ k: 'swing', at: [1.35, 8.3, -2.9], axis: [0, 1, 0], amp: 16, rate: 0.8 }] }],
  back_searra_whelp: [
    { group: 'Whelp', into: 'Torso', steps: [{ k: 'bob', off: [0, 0.1, 0], rate: 0.9 }] },
    { group: 'FlapL', into: 'Torso', steps: flap(1) },
    { group: 'FlapR', into: 'Torso', steps: flap(-1) },
  ],
  side_searra_knight: [
    { group: 'Knight', into: 'Torso', steps: [HOP] },
    { group: 'SwordArm', into: 'Torso', steps: [HOP, { k: 'swing', at: [K[0] - 0.62, K[1] + 1.75, K[2]], axis: [1, 0, 0], amp: 26, rate: 1.5 }] },
  ],
  side_searra_coins: [
    { group: 'Low', into: 'Torso', steps: [{ k: 'bob', off: [0, 0.2, 0], rate: 0.4 }, { k: 'spin', at: [0, 0, 0], axis: [0, 1, 0], rate: 0.16 }] },
    { group: 'High', into: 'Torso', steps: [{ k: 'bob', off: [0, 0.2, 0], rate: 0.4, phase: 0.5 }, { k: 'spin', at: [0, 0, 0], axis: [0, 1, 0], rate: -0.11 }] },
  ],
};

export function models(build) {
  // ---------------------------------------------------------------- Horn Marshmallows
  {
    const head = build('head_searra_smores', 'gear', 0)('Head', HEAD);
    const WHITE = 'fff7ea', TOAST = 'd99a52', BURNT = '6e3f1e';
    both((s) => {
      const a = [1.62 * s, 6.98, -1.25], b = [1.36 * s, 7.0, -3.15], t = aim(minus(b, a), [0, 1, 0]);
      const at = (k) => mix(a, b, k);
      head(WHITE, bar(0.56, 0.56, 0.5, 9), at(0.12), t);
      head(TOAST, bar(0.59, 0.59, 0.16, 9), at(0.14), t);
      if (s > 0) {
        // the second one is a s'more
        head('c98a4a', box(1.25, 0.16, 1.25), at(0.36), t);
        head(BURNT, box(1.1, 0.14, 1.1), at(0.44), t);
        head(WHITE, bar(0.62, 0.62, 0.3, 9), at(0.56), t);
        head('c98a4a', box(1.25, 0.16, 1.25), at(0.7), t);
      } else {
        head(WHITE, bar(0.56, 0.56, 0.5, 9), at(0.44), t);
        head(TOAST, bar(0.59, 0.59, 0.24, 9), at(0.44), t);
        // the last one is alight
        head(BURNT, bar(0.54, 0.56, 0.5, 9), at(0.77), t);
        const f = at(0.77);
        for (const [x, z, h, hex] of [[0, 0, 1.3, 'ff7a1a'], [0.3, 0.2, 0.8, 'ff7a1a'], [-0.3, -0.2, 0.9, 'ff7a1a'], [0.05, 0.1, 0.95, 'ffd84d']]) head(hex, cone(hex === 'ffd84d' ? 0.3 : 0.36, h, 5), [f[0] + x, f[1] + 0.35 + h / 2, f[2] + z], [0, 0, 0], 1, true);
      }
      rod(head, '3a2a20', at(0.8), at(1.02), 0.1, 0.03);
    });
  }

  // ---------------------------------------------------------------- Knights' Leftovers
  {
    const g = build('back_searra_souvenirs', 'gear', 0);
    const torso = g('Torso', TORSO);
    // a shield slung across her back, and what was behind it standing up over her shoulders
    const S = [[-1.0, 1.15], [0, 1.4], [1.0, 1.15], [1.0, 0], [0.65, -0.85], [0, -1.45], [-0.65, -0.85], [-1.0, 0]], F = [-0.18, PI, 0];
    const at = (z) => [0, 3.7, -2.05 - z];
    torso(STEEL, sheet(S.map(([x, y]) => [x * 1.22, y * 1.18]), 0.16), at(0), F);
    torso(BLUE, sheet(S, 0.2), at(0.06), F);
    torso(GOLD, box(0.32, 2.5, 0.2), at(0.12), F);
    torso(GOLD, box(1.9, 0.32, 0.2), [0, 4.1, -2.12], F);
    torso(LEATHER, bar(0.75, 0.6, 1.4, 8), [0, 4.3, -1.75], [-0.15, 0, 0]);
    // two lances, a broken one, a sword, three arrows
    const lance = (a, b, hex) => {
      for (let k = 0; k < 6; k++) rod(torso, k % 2 ? CREAM : hex, mix(a, b, k / 6), mix(a, b, (k + 1) / 6), 0.17 - k * 0.012, 0.16 - k * 0.012);
      rod(torso, STEEL, b, mix(a, b, 1.13), 0.2, 0.02, 4);
    };
    lance([0.3, 4.2, -1.8], [1.35, 8.6, -2.9], RED);
    lance([-0.3, 4.2, -1.8], [-1.6, 7.9, -2.9], '2f9a5a');
    rod(torso, STEEL, [0, 4.6, -2.0], [-0.15, 7.0, -2.5], 0.16, 0.16, 4);
    torso(GOLD, box(1.0, 0.18, 0.26), [-0.15, 7.0, -2.5], [-0.2, 0, 0.06]);
    rod(torso, LEATHER, [-0.15, 7.0, -2.5], [-0.19, 7.7, -2.65], 0.12);
    torso(GOLD, ball(0.2, 0), [-0.2, 7.8, -2.67]);
    // a helmet hung on the green lance
    const H = [-1.75, 8.15, -3.0];
    torso(STEEL, ball(0.72, 1), H, [0.3, 0, 0.3], [1, 1.05, 1]);
    torso(INK, box(1.0, 0.16, 0.4), [H[0], H[1] + 0.05, H[2] + 0.55], [0.3, 0, 0.3]);
    torso(STEEL_DARK, band(0.66, 0.22, 0.12, 8), [H[0] + 0.15, H[1] - 0.5, H[2]], [0.3, 0, 0.3]);
    torso(RED, box(0.24, 0.85, 1.1), [H[0] - 0.22, H[1] + 0.75, H[2] - 0.3], [-0.2, 0, 0.3]);
    for (const [x, y, z] of [[0.75, 3.3, -2.2], [-0.6, 4.55, -2.1], [0.55, 4.6, -2.2]]) {
      rod(torso, 'a8743c', [x, y, z], [x * 1.4, y + 0.55, z - 1.2], 0.06);
      torso(RED, box(0.08, 0.4, 0.4), [x * 1.4, y + 0.55, z - 1.2], [0.4, 0, 0]);
    }
    const p = g('Pennant', [1.35, 8.3, -2.9]);
    p(BLUE, sheet([[0, 0.45], [1.7, 0.12], [1.15, 0], [1.7, -0.3], [0, -0.45]], 0.09), [1.35, 8.1, -2.8], [-0.4, 0, 0]);
  }

  // ---------------------------------------------------------------- Whelp Carrier
  {
    const g = build('back_searra_whelp', 'gear', 0);
    const torso = g('Torso', TORSO), [x, y, z] = W;
    const TEAL = '2fb8a4', TEAL_DARK = '1c7f78', BELLY = 'ffe6a8', CLOTH = 'f3a93a', CLOTH_DARK = 'cf7a1e';
    // a wicker carrier with a knotted blanket
    torso('b07a3e', bar(0.98, 0.75, 1.5, 8), [0, 4.3, z + 0.1]);
    for (const q of [3.85, 4.4]) torso('7d5226', band(0.86 + (q - 3.85) * 0.25, 0.14, 0.12, 8), [0, q, z + 0.1]);
    torso(CLOTH, bar(1.1, 1.06, 0.4, 8), [0, 5.05, z + 0.1]);
    torso(CLOTH_DARK, box(0.7, 0.7, 0.14), [0.35, 4.6, z - 0.95], [0.1, 0, 0.3]);
    both((s) => torso(LEATHER, box(0.24, 0.24, 1.9), [0.62 * s, 4.1, -1.2], [-0.35, 0, 0]));
    const w = g('Whelp', W);
    w(TEAL, ball(0.72, 1), [x, y + 0.35, z], [0, 0, 0], [1, 1.1, 0.95]);
    w(BELLY, ball(0.5, 1), [x, y + 0.35, z + 0.32], [0, 0, 0], [1, 1.1, 0.8]);
    // a big head on a small neck, looking over hers
    w(TEAL, ball(0.86, 1), [x, y + 1.75, z + 0.15], [0, 0, 0], [1.08, 0.95, 1]);
    w(TEAL, box(0.86, 0.5, 0.6), [x, y + 1.55, z + 0.95]);
    w(BELLY, box(0.7, 0.18, 0.56), [x, y + 1.28, z + 0.93]);
    both((s) => {
      w('ffffff', ball(0.27, 1), [x + 0.46 * s, y + 1.95, z + 0.82]);
      w(INK, ball(0.16, 1), [x + 0.47 * s, y + 1.96, z + 1.02]);
      w(BELLY, cone(0.2, 0.75, 5), [x + 0.5 * s, y + 2.65, z - 0.1], [-0.35, 0, -0.35 * s]);
      w(INK, box(0.09, 0.09, 0.08), [x + 0.2 * s, y + 1.68, z + 1.26]);
      w(TEAL_DARK, ball(0.24, 0), [x + 0.62 * s, y + 0.1, z + 0.55]);
      const f = g(s > 0 ? 'FlapL' : 'FlapR', [x + 0.45 * s, y + 0.5, z - 0.2]);
      f('ff8a4a', sheet([[0, 0], [0.5 * s, 1.0], [1.9 * s, 1.5], [1.7 * s, 0.8], [1.2 * s, 0.55], [1.0 * s, 0.05], [0.45 * s, 0.1]], 0.1), [x + 0.45 * s, y + 0.5, z - 0.35], [-0.5, 0, 0]);
      rod(f, TEAL_DARK, [x + 0.45 * s, y + 0.5, z - 0.35], [x + 0.95 * s, y + 1.4, z - 0.85], 0.1);
      rod(f, TEAL_DARK, [x + 0.95 * s, y + 1.4, z - 0.85], [x + 2.35 * s, y + 1.85, z - 1.08], 0.1, 0.04);
    });
    for (const [q, r] of [[2.62, 0.05], [2.5, -0.4], [2.1, -0.72]]) w('ff8a4a', cone(0.15, 0.4, 4), [x, y + q, z + r], [r, 0, 0]);
    // a first try at a flame
    w('ff7a1a', cone(0.16, 0.5, 5), [x, y + 1.42, z + 1.55], [PI / 2, 0, 0], 1, true);
    w('ffd84d', cone(0.09, 0.3, 5), [x, y + 1.42, z + 1.48], [PI / 2, 0, 0], 1, true);
  }

  // ---------------------------------------------------------------- Very Brave Knight
  {
    const g = build('side_searra_knight', 'gear', 0);
    const at = (x, y, z) => [K[0] + x, K[1] + y, K[2] + z];
    const k = g('Knight', K);
    both((s) => {
      k(STEEL_DARK, bar(0.2, 0.2, 0.6, 6), at(0.3 * s, 0.55, 0));
      k(STEEL, box(0.4, 0.28, 0.7), at(0.3 * s, 0.16, 0.12));
      k(STEEL, ball(0.32, 0), at(0.62 * s, 1.8, 0));
    });
    k(BLUE, bar(0.52, 0.68, 1.1, 8), at(0, 1.3, 0));
    k(GOLD, box(0.18, 0.6, 0.1), at(0, 1.35, 0.6), [-0.1, 0, 0]);
    k(GOLD, box(0.46, 0.16, 0.1), at(0, 1.45, 0.6), [-0.1, 0, 0]);
    k(LEATHER, band(0.58, 0.18, 0.12, 8), at(0, 1.0, 0));
    // a bucket of a helmet, two worried eyes, one large plume
    k(STEEL, bar(0.72, 0.74, 1.15, 10), at(0, 2.5, 0));
    k(STEEL, cone(0.72, 0.42, 10), at(0, 3.28, 0));
    k(STEEL_DARK, box(0.12, 1.0, 0.12), at(0, 2.45, 0.74));
    k(INK, box(1.06, 0.34, 0.2), at(0, 2.68, 0.62));
    both((s) => k('ffffff', box(0.24, 0.24, 0.08), at(0.27 * s, 2.68, 0.74)));
    both((s) => k(INK, box(0.09, 0.12, 0.06), at(0.24 * s, 2.7, 0.79)));
    k(RED, ball(0.4, 0), at(0, 3.75, -0.1), [0, 0, 0], [0.7, 1.2, 1]);
    k(RED, ball(0.42, 0), at(0, 3.85, -0.6), [0, 0, 0], [0.7, 0.9, 1.1]);
    k(RED, ball(0.3, 0), at(0, 3.45, -1.05), [0, 0, 0], [0.7, 1.2, 0.9]);
    // a pot lid for a shield, and the lunch she packed on his back
    k('d88a3a', bar(0.75, 0.75, 0.14, 10), at(0.95, 1.4, 0.45), [PI / 2, 0, 0]);
    k(INK, ball(0.17, 0), at(0.95, 1.4, 0.58));
    k('f7f3ea', ball(0.45, 0), at(-0.1, 1.45, -0.8), [0, 0.4, 0]);
    both((s) => k(RED, box(0.4, 0.14, 0.2), at(-0.1 + 0.2 * s, 1.95, -0.82), [0, 0, 0.6 * s]));
    const a = g('SwordArm', at(-0.62, 1.75, 0));
    a(STEEL_DARK, bar(0.17, 0.17, 0.75, 6), at(-0.78, 1.85, 0.35), [1.1, 0, 0.2]);
    a('c08a4a', box(0.24, 1.9, 0.14), at(-0.85, 3.0, 0.75), [0.15, 0, 0.1]);
    a('8a5a2a', box(0.75, 0.16, 0.22), at(-0.8, 2.1, 0.62), [0.15, 0, 0.1]);
  }

  // ---------------------------------------------------------------- Runaway Hoard
  {
    const g = build('side_searra_coins', 'gear', 0);
    const R = 4.1;
    const on = (k, n, y, r = R) => { const a = (k / n) * 2 * PI; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
    const coin = (add, p, k) => {
      const t = [0.55 * Math.sin(k * 2.1), 0, 0.55 * Math.cos(k * 1.7)];
      add(GOLD, bar(0.5, 0.5, 0.15, 10), p, t);
      add(GOLD_DARK, bar(0.33, 0.33, 0.2, 10), p, t);
      add('ffe48a', box(0.13, 0.24, 0.32), p, t);
    };
    const low = g('Low', [0, 0, 0]);
    for (let k = 0; k < 8; k++) if (k % 4) coin(low, on(k, 8, 2.1 + 0.35 * Math.sin(k * 2)), k);
    // a ruby and a crown among them
    const gem = (add, p, hex, r) => add(hex, ball(r, 0), p, [0, 0.4, 0], [0.85, 1.25, 0.85], true);
    gem(low, on(0, 8, 2.2), 'ff3a5a', 0.52);
    const c = on(4, 8, 2.1);
    low(GOLD, band(0.5, 0.36, 0.14, 8), c);
    for (let q = 0; q < 5; q++) low(GOLD, cone(0.2, 0.5, 4), [c[0] + Math.sin(q * 1.257) * 0.56, c[1] + 0.38, c[2] + Math.cos(q * 1.257) * 0.56]);
    low(RED, ball(0.42, 0), [c[0], c[1] + 0.1, c[2]]);
    const high = g('High', [0, 0, 0]);
    for (const k of [0, 2, 3, 5]) coin(high, on(k, 6, 4.6, 3.8), k + 3);
    gem(high, on(1, 6, 4.6, 3.8), '3ad0ff', 0.42);
    // a goblet
    const q = on(4, 6, 4.4, 3.8);
    high(GOLD, bar(0.42, 0.22, 0.55, 8), [q[0], q[1] + 0.45, q[2]]);
    high('7a1430', bar(0.34, 0.34, 0.06, 8), [q[0], q[1] + 0.72, q[2]]);
    high(GOLD, bar(0.09, 0.09, 0.4, 6), [q[0], q[1], q[2]]);
    high(GOLD, bar(0.14, 0.34, 0.14, 8), [q[0], q[1] - 0.22, q[2]]);
  }
}
