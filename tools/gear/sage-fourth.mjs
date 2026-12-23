// Two more costumes for Jinhou and something for his back.
//   Neon District:       a visor, headphones, a hooded jacket and a staff made of light.
//   Bamboo Disguise:     he turned into a panda, more or less, with a basket and a cub to prove it.
//   Kite Dragon:         a paper dragon on a string, riding the wind behind him.
import { PI, box, ball, bar, cone, band, hoop, both, sheet, rod, aim, mix } from '../model-kit.mjs';

const NEON = 'skin_sage_neondistrict', PANDA = 'skin_sage_bamboo', KITE = 'back_sage_dragonkite', X = '000000_x';
const SX = 3.2, SY = 3.3, ALONG = [PI / 2, 0, 0];

export const catalog = [
  { id: NEON, type: 'skin', champion: 'sage', kit: true, fx: 'static', name: 'Neon District', blurb: 'Heaven has better locks these days. He has better gadgets.', price: 700 },
  { id: PANDA, type: 'skin', champion: 'sage', kit: true, name: 'Bamboo Disguise', blurb: 'Of his seventy-two changes, this one eats the most. The cub thinks it is working.', price: 700 },
  { id: KITE, type: 'back', champion: 'sage', name: 'Kite Dragon', blurb: 'Forty feet of paper and bamboo. He only wanted the first six.', price: 300 },
];

export const skins = {
  // black jacket, violet fur, hot pink and cyan light
  [NEON]: {
    c98a3c: '6a4fa8', a56a28: '43307a', f6d3ae: 'e8c0d0', f9e0c4: 'f8dfe8', f3c9a0: 'c99ac0',
    '5e320f': '2a1f4a', '5b3416': '2a1f4a', '5b2410': '2a1f4a', fff7db: X, f59e0b: X, '3a1a06': '3ff0ff_n',
    dc2626: '1f2138', '991b1b': '14152a', fbbf24: 'ff3fb0_n', d49a12: '3a3d62', ee9a3a: '2a2d4a', '2e1a14': 'e8ecff', ef4444: '3ff0ff_n', c81e1e: '14152a',
  },
  // black arms and ears, white everything else, green cloth
  [PANDA]: {
    c98a3c: 'f7f4ec', a56a28: '2b2a30', f6d3ae: 'fffdf6', f9e0c4: 'ffffff', f3c9a0: '2b2a30',
    '5e320f': 'f7f4ec', '5b3416': '2b2a30', '5b2410': '2b2a30', fff7db: 'ffffff', f59e0b: '6a4a2a', '3a1a06': '1a1a1e',
    dc2626: '2b2a30', '991b1b': '2b2a30', fbbf24: '8fc24a', d49a12: '5f8f34', ee9a3a: 'f7f4ec', '2e1a14': '2b2a30', ef4444: 'ff9ab8', c81e1e: '2b2a30',
  },
};

const K = [0, 4.4, -1.4];
export const motion = {
  [KITE]: [1, 2, 3].map((i) => ({ group: `Kite${i}`, into: 'Torso', steps: [{ k: 'swing', at: K, axis: [0, 0, 1], amp: 4 + i * 4, rate: 0.4, phase: -i * 0.12 }] })),
};

export function models(build) {
  // ================================================================ Neon District
  {
    const DARK = '1f2138', PANEL = '3a3d62', PINK = 'ff3fb0', CYAN = '3ff0ff', YEL = 'fff04a';
    const g = build(NEON, 'gear', 0), head = g('Head', [0, 3.6, 0]);
    // a visor right across his eyes
    head(DARK, box(2.5, 0.85, 0.5), [0, 4.98, 1.32]);
    head(CYAN, box(2.25, 0.5, 0.5), [0, 4.98, 1.42], [0, 0, 0], 1, true);
    for (const x of [-0.75, -0.25, 0.3]) head('ffffff', box(0.14, 0.5, 0.52), [x, 4.98, 1.43], [0, 0, -0.35], 1, true);
    both((s) => {
      head(DARK, box(0.3, 0.6, 1.2), [1.25 * s, 4.98, 0.8]);
      // headphones over his ears
      head(PANEL, bar(0.78, 0.78, 0.5, 10), [1.72 * s, 4.85, -0.05], [0, 0, PI / 2]);
      head(PINK, hoop(0.6, 0.11, 10), [2.0 * s, 4.85, -0.05], [0, PI / 2, 0], 1, true);
      head(CYAN, cone(0.24, 1.0, 4), [1.78 * s, 6.0, -0.1], [0, 0, -0.2 * s], 1, true);
    });
    head(PANEL, hoop(1.78, 0.17, 18), [0, 4.95, -0.1], [0, 0, 0], [1, 1.02, 1.4]);
    const torso = g('Torso', [0, 1.7, 0]);
    // the hood down, a pack of batteries, light along every seam
    torso(DARK, hoop(1.0, 0.4, 10), [0, 3.6, -0.3], [PI / 2 - 0.25, 0, 0], [1.15, 1.1, 1]);
    torso(PANEL, box(1.7, 1.7, 0.8), [0, 2.7, -1.35]);
    for (let i = 0; i < 4; i++) torso(i % 2 ? PINK : CYAN, box(1.2, 0.2, 0.12), [0, 2.15 + i * 0.37, -1.78], [0, 0, 0], 1, true);
    both((s) => {
      torso(DARK, bar(0.3, 0.3, 1.8, 8), [1.0 * s, 2.75, -1.4]);
      torso(s > 0 ? PINK : CYAN, bar(0.33, 0.33, 0.24, 8), [1.0 * s, 3.3, -1.4], [0, 0, 0], 1, true);
      torso(CYAN, box(0.1, 1.5, 0.12), [0.62 * s, 2.7, 0.92], [-0.08, 0, 0.06 * s], 1, true);
      torso(DARK, ball(0.62, 0), [1.3 * s, 3.4, 0], [0, 0, 0], [1.1, 0.7, 1.15]);
      torso(PINK, box(0.5, 0.12, 1.1), [1.5 * s, 3.72, 0], [0, 0, -0.45 * s], 1, true);
      const arm = g(s > 0 ? 'ArmL' : 'ArmR', [1.15 * s, 3.25, 0]);
      arm(DARK, bar(0.46, 0.44, 0.9, 8), [1.25 * s, 2.3, 0.02]);
      arm(s > 0 ? PINK : CYAN, band(0.44, 0.12, 0.08, 8), [1.25 * s, 2.45, 0.02], [0, 0, 0], 1, true);
    });
    // the staff: a tube of light with dark collars, pink at one end and cyan at the other
    const staff = g('Staff', [0, 0, 0]);
    both((s) => {
      const c = s > 0 ? PINK : CYAN;
      staff(c, bar(0.42, 0.42, 7.2, 8), [SX, SY, 6.6 * s], ALONG, 1, true);
      for (const z of [3.0, 5.4, 7.8, 10.2]) staff(DARK, bar(0.54, 0.54, 0.4, 8), [SX, SY, z * s], ALONG);
      staff(DARK, bar(0.95, 0.95, 1.5, 6), [SX, SY, 11.4 * s], ALONG);
      staff(c, bar(1.02, 1.02, 0.4, 6), [SX, SY, 11.4 * s], ALONG, 1, true);
      staff(YEL, bar(0.6, 0.6, 1.7, 6), [SX, SY, 11.4 * s], ALONG, 1, true);
    });
  }

  // ================================================================ Bamboo Disguise
  {
    const BLACK = '2b2a30', WHITE = 'f7f4ec', CANE = '8fc24a', CANE_DARK = '5f8f34', LEAF = '4f9a3f', WICKER = 'c99a5a', WICKER_DARK = '9a6e38';
    const LF = [[0, 0], [0.2, 0.3], [0, 1.1], [-0.2, 0.3]];
    const leaf = (add, p, d, k = 1) => add(LEAF, sheet(LF.map(([x, y]) => [x * k, y * k]), 0.07), p, aim(d, [0.2, 0.3, 1]));
    const g = build(PANDA, 'gear', 0), head = g('Head', [0, 3.6, 0]);
    both((s) => {
      // round ears up on top and a patch round each eye
      head(BLACK, ball(0.62, 1), [1.05 * s, 6.15, -0.1], [0, 0, 0], [1, 1, 0.65]);
      head(BLACK, ball(0.52, 1), [0.55 * s, 4.86, 1.14], [0, 0, 0.45 * s], [0.95, 1.2, 0.5]);
      head(WHITE, ball(0.62, 1), [1.05 * s, 4.25, 0.55], [0, 0, 0], [1, 0.85, 1]);
    });
    head(CANE, bar(0.1, 0.1, 1.5, 6), [0.7, 4.0, 1.85], [0, 0.3, PI / 2 - 0.2]);
    leaf(head, [1.35, 4.12, 1.7], [1, 0.6, 0], 0.8); leaf(head, [1.3, 4.1, 1.7], [1, -0.5, 0], 0.7);
    const torso = g('Torso', [0, 1.7, 0]);
    torso(WHITE, ball(1.3, 1), [0, 2.2, 0.2], [0, 0, 0], [1.02, 0.95, 0.95]);
    torso(CANE_DARK, band(1.24, 0.26, 0.14, 12), [0, 1.75, 0.12]);
    // the basket: wicker, canes, and a cub looking over the edge
    const B = [0, 3.0, -1.95];
    torso(WICKER, bar(1.2, 0.9, 1.9, 9), B);
    for (const y of [2.3, 2.9, 3.5]) torso(WICKER_DARK, band(0.95 + (y - 2.3) * 0.17, 0.2, 0.14, 9), [0, y, -1.95]);
    torso(WICKER_DARK, band(1.1, 0.26, 0.22, 9), [0, 3.95, -1.95]);
    for (const [x, z, h, t] of [[-0.75, -2.3, 3.3, 0.16], [-0.45, -2.6, 2.6, 0.06], [-0.85, -1.8, 2.4, 0.26]]) {
      const a = [x, 3.6, z], b = [x - Math.sin(t) * h, 3.6 + h, z];
      rod(torso, CANE, a, b, 0.17);
      for (const q of [0.35, 0.65, 0.95]) torso(CANE_DARK, bar(0.21, 0.21, 0.12, 7), mix(a, b, q), [0, 0, t]);
      for (const q of [0.7, 0.98]) { leaf(torso, mix(a, b, q), [-1, 0.5, 0.3], 1.1); leaf(torso, mix(a, b, q), [0.8, 0.8, 0.2], 1.0); }
    }
    const C = [0.5, 4.55, -2.0];
    torso(WHITE, ball(0.72, 1), C, [0, 0, 0], [1.05, 0.92, 0.95]);
    both((s) => {
      torso(BLACK, ball(0.26, 0), [C[0] + 0.52 * s, 5.15, -2.05]);
      torso(BLACK, ball(0.2, 0), [C[0] + 0.28 * s, 4.65, -1.42], [0, 0, 0], [1, 1.2, 0.6]);
      torso(BLACK, ball(0.24, 0), [C[0] + 0.5 * s, 4.12, -1.15]);
    });
    torso(BLACK, ball(0.11, 0), [C[0], 4.45, -1.32]);
    // a cane for a staff, cut fresh
    const staff = g('Staff', [0, 0, 0]);
    staff(CANE, bar(0.46, 0.46, 24, 8), [SX, SY, 0], ALONG);
    both((s) => {
      staff(CANE, bar(0.98, 0.98, 1.9, 9), [SX, SY, 11.6 * s], ALONG);
      staff('e8f0b8', bar(0.75, 0.75, 1.96, 9), [SX, SY, 11.6 * s], ALONG);
      for (const z of [1.6, 4.6, 7.6, 10.5]) staff(CANE_DARK, bar(0.62, 0.62, 0.3, 8), [SX, SY, z * s], ALONG);
      for (const [z, x, y] of [[4.7, 1, 0.5], [7.7, -1, 0.5], [7.7, 0.4, 1], [10.4, 1, 0.4]]) staff(LEAF, sheet(LF.map(([a, b]) => [a * 1.9, b * 1.9]), 0.1), [SX + x * 0.4, SY + y * 0.4, z * s], aim([x, y, 0.9 * s], [0, 1, 0]));
    });
  }

  // ================================================================ Kite Dragon: three lengths, each swinging a little later than the last, the head on top
  {
    const RED = 'e0342e', G = 'ffcf4a', JADE = '2fae86', BLUE = '3f8fe0', CREAM = 'fff3da', CANE = '8a5a34';
    const g = build(KITE, 'gear', 0), torso = g('Torso', [0, 1.7, 0]);
    const parts = [1, 2, 3].map((i) => g(`Kite${i}`, K));
    rod(torso, CANE, [0, 2.2, -1.2], K, 0.13); torso(G, band(0.13, 0.4, 0.12, 7), [0, 3.4, -1.3]);
    // paper discs climbing from his shoulders, bigger as they go
    const at = (t) => [Math.sin(t * 2 * PI) * 1.35, 4.5 + 2.9 * t, -1.5 - 2.5 * t];
    for (let i = 0; i < 8; i++) {
      const t = i / 8, part = parts[Math.min(2, Math.floor(i / 3))], p = at(t), T = aim([0.3 * Math.cos(t * 2 * PI), 0.6, 0.8], [1, 0, 0]);
      const r = 0.5 + 0.62 * t;
      part([RED, JADE, BLUE][i % 3], bar(r, r, 0.14, 12), p, T); part(CREAM, bar(r * 0.68, r * 0.68, 0.2, 12), p, T); part(G, bar(r * 0.34, r * 0.34, 0.26, 8), p, T);
      both((s) => { const e = [p[0] + (r + 0.55) * s, p[1] + 0.12, p[2]]; rod(part, CANE, p, e, 0.05); part(i % 2 ? G : RED, ball(0.17, 0), e); });
      rod(part, CANE, p, at((i + 1) / 8), 0.06);
    }
    // the head, grinning over the top of his
    const h = parts[2], [x, y, z] = at(1), q = (a, b, c) => [x + a, y + b, z + c];
    h(RED, ball(1.25, 1), q(0, 0.1, 0), [0, 0, 0], [1.1, 0.9, 0.9]);
    h(G, box(1.7, 0.55, 1.2), q(0, -0.05, 1.15), [0.1, 0, 0]);
    h(CREAM, box(1.5, 0.2, 1.05), q(0, -0.4, 1.12)); h(RED, box(1.45, 0.3, 1.0), q(0, -0.85, 0.95), [0.25, 0, 0]);
    both((s) => {
      h(RED, ball(0.24, 0), q(0.45 * s, 0.28, 1.65));
      h('ffffff', ball(0.4, 1), q(0.55 * s, 0.85, 0.7)); h('20140c', ball(0.2, 0), q(0.58 * s, 0.95, 1.02));
      rod(h, G, q(0.6 * s, 1.1, 0.1), q(1.15 * s, 2.1, -0.6), 0.2, 0.05, 5);
      for (const [a, b] of [[1.75, 0.55], [1.85, -0.05], [1.6, -0.6]]) rod(h, a > 1.8 ? BLUE : JADE, q(0.9 * s, b * 0.6, -0.1), q(a * s, b, -0.5), 0.32, 0.03, 4);
      rod(h, G, q(0.6 * s, 0.1, 1.7), q(1.5 * s, 0.35, 1.9), 0.06, 0.03, 4);
    });
  }
}
