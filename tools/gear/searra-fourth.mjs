// Searra's Deep Lantern costume and its dragon: something from the bottom of the sea, with a lure on a stalk, coral for
// horns, fins and rows of lights.
import { PI, ball, cone, both, sheet, mix, plus, rod } from '../model-kit.mjs';

const DEEP = 'skin_searra_deeplantern', X = '000000_x';

export const catalog = [
  { id: DEEP, type: 'skin', champion: 'searra', kit: true, fx: 'bubbles', name: 'Deep Lantern', blurb: 'There is a light at the bottom of the sea. It is friendly right up until the teeth.', price: 700 },
];

export const skins = {
  // midnight blue, a pale belly, and everything that glows glows cyan
  [DEEP]: {
    c2261b: '1f6f8f', '8a1410': '123f63', e83a20: '3fb8c0', '8a221c': '1b2a5a', '5e120e': '101a3d', d4503a: '34509a',
    f6c850: '9fe8e0', b8801e: '4f9fb0', e0443a: '6ffff0_n', a08060: X, '4a3428': X, '3a1a14': '101a3d', f3e6c8: 'dff8f0',
    d04632: '2a8fb0', b02a24: '1f5f94', '5a0f0f': '16305f', ff6a1a: '2fd8ff_n', ffd84d: '9ffff0_n', fff6c0: 'ffffff_n', ff8a3a: '6ffff0_n', '3a0a08': '101a3d', ffcf30: 'b8ff6a_n', e2714a: '7fb0c8',
  },
  [`${DEEP}_dragon`]: {
    b81c1c: '1b2f6a', '6a0e0e': '101a3d', e0442c: '9fd0d8', '2e1f18': X, a8261c: '2a8fb0', '7a1410': '1f5f94', '4a0808': '16305f', f3e6c8: 'dff8f0',
    fff3dc: 'f4fffa', ff8a1a: '6ffff0_n', ffd23a: 'b8ff6a_n', ff5a14: '2fd8ff_n', ff6a1a: '2fd8ff_n', ffd84d: '9ffff0_n',
  },
};

const flip = ([x, y, z], s) => [x * s, y, z];
// her wings: the wrist, the tips of the fingers from the back one round, and the shoulder
const HER = { wrist: [1.2, 4.95, -4.0], tips: [[2.95, 5.0, -5.45], [3.75, 3.9, -4.1], [3.72, 2.4, -2.3], [2.6, 1.8, -0.6]], arm: [0.7, 3.1, -0.9], k: 1 };
const DRAGON = { wrist: [3.62, 6.7, 4.35], tips: [[6.8, 7.9, 4.4], [6.6, 6.2, 1.8], [5.7, 4.8, -1.0], [3.3, 3.3, -2.1]], arm: [0.8, 3.75, 0.6], k: 1.6 };

/** A branch of coral, k times her size. */
function coral(add, root, k) {
  both((s) => {
    const p = (x, y, z) => plus(flip(root, s), [x * s * k, y * k, z * k]), C = 'ff7a9a', T = 'ffc0cc';
    const a = p(0, 0, 0), b = p(0.45, 0.8, -0.2), c = p(0.7, 1.55, -0.65);
    rod(add, C, a, b, 0.3 * k, 0.24 * k); rod(add, C, b, c, 0.24 * k, 0.17 * k);
    for (const [from, to] of [[b, p(1.15, 1.1, 0.1)], [c, p(0.55, 2.25, -0.75)], [c, p(1.3, 2.0, -0.9)], [mix(b, c, 0.5), p(0.2, 1.7, -0.1)]]) { rod(add, C, from, to, 0.17 * k, 0.13 * k); add(T, ball(0.2 * k, 0), to); }
  });
}
/** The lure: a stalk that arches forward to a bulb of light. */
function lure(add, pts, k) {
  for (let i = 0; i + 1 < pts.length; i++) rod(add, '34509a', pts[i], pts[i + 1], (0.17 - i * 0.03) * k, (0.14 - i * 0.03) * k);
  const e = pts.at(-1);
  add('d8ff8a', ball(0.46 * k, 1), e, [0, 0, 0], 1, true);
  add('34509a', cone(0.34 * k, 0.4 * k, 6), plus(e, [0, 0.42 * k, 0]));
  for (const x of [-0.25, 0, 0.25]) rod(add, '6ffff0', plus(e, [x * k, -0.35 * k, 0]), plus(e, [x * 1.7 * k, -0.95 * k, -0.1]), 0.06 * k, 0.02 * k, 4, true);
}
const FIN = [[0, 0], [0.5, 1.0], [1.35, 1.35], [1.1, 0.75], [1.5, 0.3], [1.0, 0.05], [1.15, -0.45], [0.3, -0.4]];

export function models(build) {
  // ================================================================ Deep Lantern
  {
    const lights = (add, pts, r) => pts.forEach((p) => add('6ffff0', ball(r, 0), p, [0, 0, 0], 1, true));
    const g = build(DEEP, 'gear', 0), head = g('Head', [0, 3.4, 0]);
    lure(head, [[0, 5.9, 0.9], [0, 6.95, 1.05], [0, 7.45, 1.7], [0, 7.05, 2.5]], 1);
    coral(head, [0.85, 5.75, 0], 1);
    // a sail down the back of her head and fins for ears
    head('2a8fb0', sheet([[-0.6, 0], [0.4, 1.0], [0.9, 0.55], [1.5, 0.75], [1.75, 0.1], [2.35, 0], [2.3, -0.9], [0.6, -0.9]], 0.14), [0, 6.2, 0.1], [0, PI / 2, 0]);
    both((s) => {
      head('3fb8c0', sheet(FIN.map(([x, y]) => [x * s, y]), 0.12), [1.4 * s, 4.7, -0.1], [0, 0.55 * s, 0]);
      lights(head, [[1.18 * s, 5.35, 0.95], [1.32 * s, 5.0, 0.8]], 0.12);
    });
    const torso = g('Torso', [0, 1.7, 0]);
    both((s) => {
      torso('1b2a5a', ball(0.6, 0), [1.3 * s, 3.4, 0], [0, 0, 0], [1.1, 0.7, 1.1]);
      torso('3fb8c0', sheet(FIN.map(([x, y]) => [x * s * 0.8, y * 0.8]), 0.12), [1.5 * s, 3.5, -0.1], [0, 0.4 * s, 0.2 * s]);
      lights(torso, [[0.85 * s, 2.9, 0.95], [0.95 * s, 2.45, 1.0], [1.05 * s, 2.0, 1.05]], 0.13);
      // lights out along the fingers of her wings
      const w = flip(HER.wrist, s);
      lights(g(s > 0 ? 'WingL' : 'WingR', [0, 0, 0]), HER.tips.flatMap((t) => [mix(w, flip(t, s), 0.55), mix(w, flip(t, s), 1)]), 0.17);
    });
    const d = build(`${DEEP}_dragon`, 'gear', 0), dh = d('Head', [0, 2.9, 1.7]);
    lure(dh, [[0, 5.7, 3.3], [0, 6.9, 3.6], [0, 7.4, 4.6], [0, 6.9, 5.7]], 1.5);
    coral(dh, [0.55, 5.8, 2.9], 1.15);
    both((s) => {
      dh('3fb8c0', sheet(FIN.map(([x, y]) => [x * s * 1.2, y * 1.2]), 0.14), [0.7 * s, 5.0, 2.8], [0, 0.6 * s, 0]);
      const w = flip(DRAGON.wrist, s);
      lights(d(s > 0 ? 'WingL' : 'WingR', [0, 0, 0]), DRAGON.tips.flatMap((t) => [mix(w, flip(t, s), 0.55), mix(w, flip(t, s), 1)]), 0.26);
    });
    const dt = d('Torso', [0, 2.4, -0.3]);
    dt('2a8fb0', sheet([[-1.8, -0.4], [-1.5, 1.0], [-0.8, 0.7], [-0.5, 1.4], [0.3, 0.9], [0.8, 1.3], [1.3, 0.4], [2.3, 0.3], [2.4, -0.6]], 0.16), [0, 4.0, -0.4], [0, PI / 2, 0]);
    both((s) => lights(dt, [[1.12 * s, 3.4, 0.9], [1.2 * s, 3.3, 0.1], [1.15 * s, 3.2, -0.7], [1.0 * s, 3.1, -1.4]], 0.18));
  }
}
