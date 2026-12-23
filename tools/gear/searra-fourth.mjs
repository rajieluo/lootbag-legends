// Two more costumes for Searra, each with the dragon dressed to match.
//   Deep Lantern: something from the bottom of the sea: a lure on a stalk, coral for horns, fins and rows of lights.
//   Boilerheart:  a dragon with an engine in it: chimneys for horns, a furnace door and wings of riveted plate.
import * as THREE from 'three';
import { PI, box, ball, bar, cone, cog, band, hoop, both, sheet, aim, mix, minus, plus, rod } from '../model-kit.mjs';

const DEEP = 'skin_searra_deeplantern', BOILER = 'skin_searra_boilerheart', X = '000000_x';

export const catalog = [
  { id: DEEP, type: 'skin', champion: 'searra', kit: true, fx: 'bubbles', name: 'Deep Lantern', blurb: 'There is a light at the bottom of the sea. It is friendly right up until the teeth.', price: 700 },
  { id: BOILER, type: 'skin', champion: 'searra', kit: true, fx: 'embers', name: 'Boilerheart', blurb: 'Coal in, dragon out. Please do not lean on the wings.', price: 700 },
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
  // copper and black iron with a fire behind every seam
  [BOILER]: {
    c2261b: '4a3a38', '8a1410': '2c2224', e83a20: '6e5650', '8a221c': 'b8683a', '5e120e': '6e3a22', d4503a: 'd98a50',
    f6c850: 'e8b84a_m', b8801e: 'a87a2a_m', e0443a: 'ff8a1a_n', a08060: X, '4a3428': X, '3a1a14': '2a2a32', f3e6c8: 'c9ccd6',
    d04632: X, b02a24: X, '5a0f0f': X, ff6a1a: 'ff6a1a_n', ffd84d: 'ffd84d_n', fff6c0: 'fff6c0_n', ff8a3a: 'ff9a2a_n', '3a0a08': '2a2a32', ffcf30: 'ffae1a_n', e2714a: 'd99070',
  },
  [`${BOILER}_dragon`]: {
    b81c1c: 'b8683a', '6a0e0e': '3a3338', e0442c: 'e8b84a_m', '2e1f18': X, a8261c: X, '7a1410': X, '4a0808': X, f3e6c8: X,
    fff3dc: 'dfe3ec', ff8a1a: 'ff8a1a_n', ffd23a: 'ffae1a_n', ff5a14: 'ff7a1a_n', ff6a1a: 'ff6a1a_n', ffd84d: 'ffd84d_n',
  },
};

export const motion = {
  [BOILER]: [{ group: 'Flywheel', into: 'Torso', steps: [{ k: 'spin', at: [0, 2.9, -1.75], axis: [0, 0, 1], rate: 0.5 }] }],
};

const flip = ([x, y, z], s) => [x * s, y, z];
// her wings: the wrist, the tips of the fingers from the back one round, and the shoulder
const HER = { wrist: [1.2, 4.95, -4.0], tips: [[2.95, 5.0, -5.45], [3.75, 3.9, -4.1], [3.72, 2.4, -2.3], [2.6, 1.8, -0.6]], arm: [0.7, 3.1, -0.9], k: 1 };
const DRAGON = { wrist: [3.62, 6.7, 4.35], tips: [[6.8, 7.9, 4.4], [6.6, 6.2, 1.8], [5.7, 4.8, -1.0], [3.3, 3.3, -2.1]], arm: [0.8, 3.75, 0.6], k: 1.6 };

/** A flat plate with corners a, b and c, `thick` deep. */
function plate(a, b, c, thick) {
  const [A, B, C] = [a, b, c].map((p) => new THREE.Vector3(...p));
  const n = B.clone().sub(A).cross(C.clone().sub(A)).normalize().multiplyScalar(thick / 2);
  const up = [A, B, C].map((p) => p.clone().add(n)), dn = [A, B, C].map((p) => p.clone().sub(n));
  const v = [up[0], up[1], up[2], dn[0], dn[2], dn[1]];
  for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; v.push(up[i], dn[i], dn[j], up[i], dn[j], up[j]); }
  return new THREE.BufferGeometry().setFromPoints(v);
}
const centre = (...p) => p.reduce((m, q) => plus(m, q, 1 / p.length), [0, 0, 0]);

/** Wings of riveted plate between brass struts, with fire showing at the joints. */
function plateWings(g, W) {
  both((s) => {
    const add = g(s > 0 ? 'WingL' : 'WingR', [0, 0, 0]), w = flip(W.wrist, s), root = flip(W.arm, s), k = W.k;
    const tips = W.tips.map((p) => flip(p, s));
    rod(add, 'e8b84a', root, w, 0.24 * k, 0.18 * k);
    add('ff8a1a', ball(0.3 * k, 0), w, [0, 0, 0], 1, true);
    tips.forEach((t, i) => {
      rod(add, 'e8b84a', w, t, 0.12 * k, 0.07 * k);
      add('dfe3ec', cone(0.13 * k, 0.5 * k, 5), t, aim(minus(t, w), [0, 1, 0]));
      const next = tips[i + 1] ?? root;
      // two plates to a panel, the outer one darker, both pulled in so the gaps show
      const near = [w, mix(w, t, 0.55), mix(w, next, 0.55)], m = centre(t, next, w);
      const far = [[mix(w, t, 0.6), mix(w, t, 0.97), mix(m, centre(t, next), 0.45)], [mix(w, t, 0.6), mix(m, centre(t, next), 0.45), mix(w, next, 0.6)], [mix(w, next, 0.6), mix(m, centre(t, next), 0.45), mix(w, next, 0.97)]];
      const pull = (q, a = 0.12) => { const c = centre(...q); return q.map((p) => mix(p, c, a)); };
      add(i % 2 ? 'd98a50' : 'b8683a', plate(...pull(near), 0.12 * k));
      far.forEach((q, j) => add(j === 1 ? '4a4248' : 'b8683a', plate(...pull(q, 0.1), 0.1 * k)));
      for (const p of pull(near, 0.35)) add('e8b84a', ball(0.1 * k, 0), p);
    });
  });
}
/** A chimney with a lit throat. */
function chimney(add, a, b, r) {
  rod(add, '3a3338', a, b, r * 0.8, r);
  const d = minus(b, a), t = aim(d, [0, 0, 1]);
  add('e8b84a', bar(r * 1.35, r * 1.2, r * 0.7, 9), b, t);
  add('e8b84a', bar(r * 1.15, r * 1.15, r * 0.4, 9), mix(a, b, 0.35), t);
  add('ff8a1a', bar(r * 0.95, r * 0.95, r * 0.8, 8), b, t, [1, 1.05, 1], true);
}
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

  // ================================================================ Boilerheart
  {
    const G = 'e8b84a', IRON = '3a3338', FIRE = 'ff8a1a', COPPER = 'b8683a';
    /** A round furnace door facing +Z, r across. */
    const door = (add, [x, y, z], r, tilt = 0) => {
      const T = [PI / 2 + tilt, 0, 0];
      add(G, bar(r, r, 0.24, 12), [x, y, z], T);
      add(FIRE, bar(r * 0.72, r * 0.72, 0.3, 10), [x, y, z + 0.03], T, 1, true);
      for (const k of [-0.36, 0, 0.36]) add(IRON, box(r * 0.14, r * 1.5, 0.12), [x + k * r, y, z + 0.18], [tilt, 0, 0]);
    };
    const g = build(BOILER, 'gear', 0);
    plateWings(g, HER);
    const head = g('Head', [0, 3.4, 0]);
    both((s) => {
      chimney(head, [0.85 * s, 5.7, 0.1], [1.5 * s, 7.5, -0.45], 0.36);
      head(COPPER, bar(0.42, 0.42, 0.3, 8), [1.5 * s, 4.6, 0], [0, 0, PI / 2]);
      head(G, cog(0.36, 0.42, 7), [1.55 * s, 4.6, 0], [0, 0, PI / 2]);
    });
    head(G, band(1.5, 0.3, 0.16, 14), [0, 5.55, -0.25], [0.12, 0, 0]);
    for (let i = -3; i <= 3; i++) head(IRON, ball(0.1, 0), [Math.sin(i * 0.4) * 1.66, 5.4, Math.cos(i * 0.4) * 1.66 - 0.25]);
    const torso = g('Torso', [0, 1.7, 0]);
    door(torso, [0, 2.25, 1.5], 0.68, -0.1);
    torso(G, bar(0.3, 0.3, 0.5, 8), [0, 2.9, -1.4], [PI / 2, 0, 0]);
    both((s) => {
      torso(COPPER, ball(0.72, 1), [1.3 * s, 3.45, 0], [0, 0, -0.3 * s], [1.1, 0.7, 1.1]);
      torso(G, band(0.62, 0.16, 0.14, 9), [1.42 * s, 3.25, 0], [0, 0, -0.4 * s]);
      chimney(torso, [1.5 * s, 3.7, -0.35], [1.8 * s, 4.55, -0.6], 0.2);
      rod(torso, G, [0.55 * s, 2.7, 1.05], [1.0 * s, 3.3, 0.6], 0.12, 0.12);
    });
    const fly = g('Flywheel', [0, 2.9, -1.75]);
    fly(IRON, cog(0.95, 0.2, 10, 0.5), [0, 2.9, -1.75], [PI / 2, 0, 0]);
    for (const a of [0, PI / 2]) fly(G, box(1.3, 0.16, 0.16), [0, 2.9, -1.75], [0, 0, a]);

    const d = build(`${BOILER}_dragon`, 'gear', 0);
    plateWings(d, DRAGON);
    const dh = d('Head', [0, 2.9, 1.7]);
    both((s) => { chimney(dh, [0.5 * s, 5.6, 2.9], [1.15 * s, 7.3, 1.7], 0.4); dh(G, cog(0.42, 0.24, 8), [0.72 * s, 5.0, 3.0], [0, 0, PI / 2]); });
    dh(IRON, box(1.0, 0.16, 1.3), [0, 5.72, 3.9], [0.25, 0, 0]);
    const dt = d('Torso', [0, 2.4, -0.3]);
    for (const [z, r] of [[1.1, 1.22], [0.1, 1.3], [-0.9, 1.2]]) dt(G, band(r, 0.24, 0.14, 12), [0, 3.0, z], [PI / 2, 0, 0]);
    chimney(dt, [0, 3.9, 0.6], [0, 5.5, 0.35], 0.42);
    chimney(dt, [0, 3.9, -0.5], [0, 5.1, -0.8], 0.34);
    both((s) => { dt(G, cog(0.75, 0.2, 10), [1.38 * s, 3.1, 0.6], [0, 0, PI / 2]); dt(FIRE, bar(0.24, 0.24, 0.34, 8), [1.38 * s, 3.1, 0.6], [0, 0, PI / 2], 1, true); dt(IRON, cog(0.5, 0.2, 8), [1.36 * s, 3.0, -0.6], [0, 0.3, PI / 2]); });
  }
}
