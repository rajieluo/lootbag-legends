// Searra's third set: the Moonwing and Old Growth costumes (with their dragons), blossoms, a volcano and two fire drakes.
import { PI, box, ball, bar, cone, cog, band, both, sheet, aim, mix, minus, plus, rod, plane } from '../model-kit.mjs';

const MOTH = 'skin_searra_moonwing', TREE = 'skin_searra_oldgrowth', X = '000000_x';

export const catalog = [
  { id: MOTH, type: 'skin', champion: 'searra', kit: true, fx: 'spores', name: 'Moonwing', blurb: 'Moths go to the flame. This one brought her own.', price: 700 },
  { id: TREE, type: 'skin', champion: 'searra', kit: true, fx: 'spores', name: 'Old Growth', blurb: 'The forest slept a thousand years. Then somebody brought an axe.', price: 700 },
  { id: 'head_searra_blossoms', type: 'head', champion: 'searra', name: 'Blossom Horns', blurb: 'Spring arrives wherever she sits still long enough.', price: 250 },
  { id: 'back_searra_volcano', type: 'back', champion: 'searra', name: 'Pocket Volcano', blurb: 'Dormant, according to the label. The label is on fire.', price: 300 },
  { id: 'side_searra_drakes', type: 'side', champion: 'searra', name: 'Twin Flames', blurb: 'One gold, one blue, both hers. They have been racing since they hatched.', price: 500 },
];

export const skins = {
  // moonlit green and cream, violet edges
  [MOTH]: {
    c2261b: 'f2efe0', '8a1410': 'cfc9b4', e83a20: 'ffffff', '8a221c': '8fcfae', '5e120e': '4f7f86', d4503a: 'c9f0cf',
    f6c850: 'f7f1da', b8801e: 'c7bb94', e0443a: 'b98aff_n', a08060: X, '4a3428': X, '3a1a14': '3a3560', f3e6c8: 'e9ddff',
    d04632: X, b02a24: X, '5a0f0f': X, ff6a1a: '8affc0_n', ffd84d: 'd8ffe6_n', fff6c0: 'ffffff_n', ff8a3a: 'c9a2ff_n', '3a0a08': '3a3560', ffcf30: 'b98aff_n', e2714a: 'b8e6c4',
  },
  [`${MOTH}_dragon`]: {
    b81c1c: '8fcfae', '6a0e0e': '4f7f86', e0442c: 'd6f5d8', '2e1f18': 'e9ddff', a8261c: X, '7a1410': X, '4a0808': X, f3e6c8: X,
    fff3dc: 'e9ddff', ff8a1a: 'c9a2ff_n', ffd23a: 'b98aff_n', ff5a14: '8affc0_n', ff6a1a: '8affc0_n', ffd84d: 'd8ffe6_n',
  },
  // bark and moss, foxfire in the cracks
  [TREE]: {
    c2261b: '3f7a3a', '8a1410': '27522c', e83a20: '6fa83f', '8a221c': '6b4a30', '5e120e': '452d1e', d4503a: '8f6a42',
    f6c850: 'b9d46a', b8801e: '7a9440', e0443a: '7dffb8_n', a08060: X, '4a3428': X, '3a1a14': '2f1f15', f3e6c8: 'e3d3a8',
    d04632: X, b02a24: X, '5a0f0f': '5a3c26', ff6a1a: '3fe08a_n', ffd84d: 'a8ffc8_n', fff6c0: 'ffffff_n', ff8a3a: '7dffb8_n', '3a0a08': '2f1f15', ffcf30: '7dffb8_n', e2714a: '9ab86a',
  },
  [`${TREE}_dragon`]: {
    b81c1c: '6b4a30', '6a0e0e': '452d1e', e0442c: '8f6a42', '2e1f18': '4f8a3a', a8261c: X, '7a1410': X, '4a0808': '5a3c26', f3e6c8: '5a3c26',
    fff3dc: 'e3d3a8', ff8a1a: '7dffb8_n', ffd23a: '7dffb8_n', ff5a14: '3fe08a_n', ff6a1a: '3fe08a_n', ffd84d: 'a8ffc8_n',
  },
};

const V = [0, 5.9, -2.35];
export const motion = {
  back_searra_volcano: [
    { group: 'Bombs', into: 'Torso', steps: [{ k: 'bob', off: [0, 0.55, 0], rate: 0.8 }, { k: 'spin', at: V, axis: [0, 1, 0], rate: 0.25 }] },
  ],
  side_searra_drakes: [
    { group: 'Gold', into: 'Torso', steps: [{ k: 'bob', off: [0, 0.35, 0], rate: 0.6 }, { k: 'spin', at: [0, 0, 0], axis: [0, 1, 0], rate: 0.3 }] },
    { group: 'Blue', into: 'Torso', steps: [{ k: 'bob', off: [0, 0.35, 0], rate: 0.6, phase: 0.5 }, { k: 'spin', at: [0, 0, 0], axis: [0, 1, 0], rate: 0.3 }] },
  ],
};

const flip = ([x, y, z], s) => [x * s, y, z];
// ---- moth wings, drawn flat in a frame that leans back so they read from above
const FORE = [[0, 0], [0.5, 1.4], [1.9, 2.45], [4.1, 2.9], [3.75, 2.0], [3.05, 1.0], [1.6, 0.1]];
const HIND = [[0, 0.15], [1.6, 0.2], [2.7, 0.35], [2.85, -0.8], [2.35, -1.7], [2.55, -2.8], [2.95, -3.4], [2.3, -3.5], [1.75, -2.4], [1.05, -1.6], [0.3, -0.9]];
function mothWings(g, root, k) {
  both((s) => {
    const add = g(s > 0 ? 'WingL' : 'WingR', [0, 0, 0]);
    const f = plane(flip(root, s), [0.1 * s, 0.75, -0.65], [0.31 * s, 0.5, 0.63], k);
    const cut = (pts, q = 1, c = [0, 0]) => sheet(pts.map(([x, y]) => [((x - c[0]) * q + c[0]) * s * k, ((y - c[1]) * q + c[1]) * k]), 0.1 * k);
    const at = (x, y, z = 0) => f.at(x * s, y, z);
    add('5a4a9c', cut(HIND), at(0, 0, -0.07), f.rot);
    add('9fe0b4', sheetIn(HIND, 0.84, [1.5, -0.8], s, k, 0.16), at(0, 0, -0.07), f.rot);
    add('5a4a9c', cut(FORE), at(0, 0, 0.07), f.rot);
    add('c6f4cc', sheetIn(FORE, 0.86, [1.9, 1.4], s, k, 0.18), at(0, 0, 0.07), f.rot);
    // a plum front edge, veins, and an eye on every wing
    for (const [a, b, r] of [[[0, 0], [0.5, 1.4], 0.16], [[0.5, 1.4], [1.9, 2.45], 0.14], [[1.9, 2.45], [4.1, 2.9], 0.1]]) rod(add, '8a3f8f', at(...a, 0.1), at(...b, 0.1), r * k, r * k * 0.8);
    for (const b of [[3.4, 2.0], [2.8, 1.05]]) rod(add, '8fcfa0', at(0.4, 0.4, 0.1), at(...b, 0.1), 0.055 * k);
    for (const [x, y, r] of [[2.35, 1.75, 0.42], [1.75, -0.55, 0.46]]) {
      add('5a4a9c', bar(r * k, r * k, 0.32 * k, 10), at(x, y), aimZ(f, s));
      add('fff3c0', bar(r * 0.72 * k, r * 0.72 * k, 0.38 * k, 10), at(x, y), aimZ(f, s));
      add('b98aff', bar(r * 0.42 * k, r * 0.42 * k, 0.44 * k, 8), at(x, y), aimZ(f, s), 1, true);
    }
  });
}
const sheetIn = (pts, q, c, s, k, t) => sheet(pts.map(([x, y]) => [((x - c[0]) * q + c[0]) * s * k, ((y - c[1]) * q + c[1]) * k]), t * k);
/** A disc lying in a frame: its axle along the frame's normal. */
const aimZ = (f) => aim(minus(f.at(0, 0, 1), f.at(0, 0, 0)), [1, 0, 0]);

// ---- wings of branches and leaves, along the bones she already has
const HER = { wrist: [1.2, 4.95, -4.0], tips: [[2.95, 5.0, -5.45], [3.75, 3.9, -4.1], [3.72, 2.4, -2.3], [2.6, 1.8, -0.6]], arm: [0.7, 3.1, -0.9], k: 1 };
const DRAGON = { wrist: [3.62, 6.7, 4.35], tips: [[6.8, 7.9, 4.4], [6.6, 6.2, 1.8], [5.7, 4.8, -1.0], [3.3, 3.3, -2.1]], arm: [0.8, 3.75, 0.6], k: 1.6 };
const LEAF = [[0, 0], [0.42, 0.3], [0.5, 0.55], [0, 1.1], [-0.5, 0.55], [-0.42, 0.3]];
const GREENS = ['4f9a3f', '7cc24a', '2f7a3c', 'b9d84a', 'e8a83a'];
function leafWings(g, W) {
  both((s) => {
    const add = g(s > 0 ? 'WingL' : 'WingR', [0, 0, 0]), w = flip(W.wrist, s), tips = W.tips.map((p) => flip(p, s));
    const face = [0.45 * s, 0.75, 0.5];
    const leaf = (p, d, k, i) => add(GREENS[i % 5], sheet(LEAF.map(([x, y]) => [x * k, y * k]), 0.09), p, aim(d, plus(face, [0.3 * Math.sin(i * 2.3), 0, 0.4 * Math.cos(i * 1.7)])));
    let i = 0;
    tips.forEach((t, n) => {
      const d = minus(t, w), across = minus(tips[Math.min(n + 1, 3)], tips[Math.max(n - 1, 0)]);
      for (const q of [0.3, 0.5, 0.7, 0.88]) for (const h of [-1, 1]) leaf(mix(w, t, q), plus(d, across, 0.45 * h), (1.25 - q * 0.25) * W.k, i++);
      leaf(mix(w, t, 0.95), d, 1.15 * W.k, i++);
      if (n < 3) for (const q of [0.55, 0.85]) leaf(mix(mix(w, t, q), mix(w, tips[n + 1], q), 0.5), plus(d, minus(tips[n + 1], w)), 1.2 * W.k, i++);
    });
    for (const q of [0.25, 0.55, 0.85]) leaf(mix(flip(W.arm, s), w, q), [0.3 * s, 1, -0.5], 0.95 * W.k, i++);
    // foxfire caps along the arm
    for (const q of [0.4, 0.75]) {
      const p = plus(mix(flip(W.arm, s), w, q), [0, 0.3 * W.k, 0.15]);
      add('7dffb8', cone(0.26 * W.k, 0.24 * W.k, 7), p, [0, 0, 0], 1, true);
    }
  });
}
/** A pair of antlers from two roots, k times her size. */
function antlers(add, root, k) {
  both((s) => {
    const p = (x, y, z) => plus(flip(root, s), [x * s * k, y * k, z * k]), W = '8a6540', T = 'd9c08a';
    const a = p(0, 0, 0), b = p(0.55, 0.95, -0.25), c = p(0.75, 1.9, -0.8), d = p(0.45, 2.7, -1.5);
    rod(add, W, a, b, 0.24 * k, 0.2 * k); rod(add, W, b, c, 0.2 * k, 0.16 * k); rod(add, T, c, d, 0.16 * k, 0.05 * k);
    for (const [from, to] of [[b, p(1.25, 1.5, 0.3)], [mix(b, c, 0.6), p(1.75, 2.1, -0.5)], [c, p(1.5, 2.75, -1.1)]]) rod(add, T, from, to, 0.15 * k, 0.04 * k);
    add('7cc24a', sheet(LEAF.map(([x, y]) => [x * 0.8 * k, y * 0.8 * k]), 0.08), b, aim([0.6 * s, 0.4, 0.7], [0, 1, 0]));
    add('4f9a3f', sheet(LEAF.map(([x, y]) => [x * 0.7 * k, y * 0.7 * k]), 0.08), c, aim([-0.5 * s, 0.4, 0.7], [0, 1, 0]));
  });
}

export function models(build) {
  // ================================================================ Moonwing
  {
    const FLUFF = 'fffdf2', FLUFF_DARK = 'ded6bf', PLUM = '8a3f8f';
    const antenna = (add, root, k) => both((s) => {
      const p = [[0, 0, 0], [0.5, 0.95, 0.1], [1.15, 1.7, -0.1], [1.9, 2.1, -0.6]].map(([x, y, z]) => plus(flip(root, s), [x * s * k, y * k, z * k]));
      for (let i = 0; i < 3; i++) {
        rod(add, PLUM, p[i], p[i + 1], 0.09 * k);
        for (const q of [0.25, 0.6, 0.95]) for (const h of [-1, 1]) {
          const a = mix(p[i], p[i + 1], q), l = (0.62 - 0.12 * i) * k;
          rod(add, 'e9ddff', a, plus(a, [0.35 * l * s, 0.3 * l, h * l]), 0.05 * k, 0.03 * k, 4);
        }
      }
    });
    const ruff = (add, c, r, n, k, tilt = 0) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI; add(i % 2 ? FLUFF : FLUFF_DARK, ball(0.5 * k, 0), [c[0] + Math.sin(a) * r, c[1] + Math.cos(a) * r * Math.sin(tilt), c[2] + Math.cos(a) * r * Math.cos(tilt)], [i, i, 0], [1, 0.8, 1]); } };
    const g = build(MOTH, 'gear', 0);
    mothWings(g, [0.6, 3.5, -1.15], 1);
    const head = g('Head', [0, 3.4, 0]);
    antenna(head, [0.5, 6.0, 0.6], 1);
    head('fff3c0', ball(0.26, 0), [0, 5.9, 1.15], [0, 0, 0], [1, 1.2, 0.6]);
    const torso = g('Torso', [0, 1.7, 0]);
    ruff(torso, [0, 3.45, 0], 1.25, 12, 1);
    ruff(torso, [0, 0.95, 0], 1.35, 12, 0.7);
    const d = build(`${MOTH}_dragon`, 'gear', 0);
    mothWings(d, [0.7, 4.0, 0.7], 1.75);
    antenna(d('Head', [0, 2.9, 1.7]), [0.45, 5.9, 3.0], 1.2);
    ruff(d('Torso', [0, 2.4, -0.3]), [0, 3.2, 1.6], 1.35, 12, 1.25, 1.1);
  }

  // ================================================================ Old Growth
  {
    const MOSS = '5f9a3a', CAP = '7dffb8', STEM = 'e3d3a8';
    const shroom = (add, p, k) => { add(STEM, bar(0.1 * k, 0.13 * k, 0.5 * k, 6), p); add(CAP, cone(0.4 * k, 0.35 * k, 8), plus(p, [0, 0.38 * k, 0]), [0, 0, 0], 1, true); };
    const g = build(TREE, 'gear', 0);
    leafWings(g, HER);
    const head = g('Head', [0, 3.4, 0]);
    antlers(head, [0.8, 5.85, 0.1], 1);
    // a wreath
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; head(GREENS[i % 4], sheet(LEAF.map(([x, y]) => [x * 0.75, y * 0.75]), 0.09), [Math.sin(a) * 1.38, 5.6, Math.cos(a) * 1.38 - 0.15], aim([Math.sin(a + 0.9), 0.35, Math.cos(a + 0.9)], [Math.sin(a), 0.5, Math.cos(a)])); }
    const torso = g('Torso', [0, 1.7, 0]);
    both((s) => {
      torso('6b4a30', ball(0.75, 0), [1.4 * s, 3.45, 0], [0.3, 0.4, 0], [1.15, 0.7, 1]);
      torso(MOSS, ball(0.62, 0), [1.45 * s, 3.78, 0], [0, 0.7, 0], [1.1, 0.5, 1]);
      shroom(torso, [1.55 * s, 4.2, 0.2], 1);
      shroom(torso, [1.15 * s, 4.1, -0.45], 0.7);
    });
    for (const [x, y, z] of [[-0.55, 1.5, 1.35], [0.6, 1.3, 1.35], [0, 1.1, 1.5]]) torso('4f9a3f', sheet(LEAF.map(([a, b]) => [a * 0.9, -b * 0.9]), 0.09), [x, y + 0.4, z], [-0.15, 0, x * 0.3]);
    const d = build(`${TREE}_dragon`, 'gear', 0);
    leafWings(d, DRAGON);
    antlers(d('Head', [0, 2.9, 1.7]), [0.55, 5.9, 3.1], 1.35);
    const dt = d('Torso', [0, 2.4, -0.3]);
    for (const [x, y, z, r] of [[0.45, 4.15, 1.0, 0.75], [-0.5, 4.2, 0.1, 0.85], [0.4, 3.95, -0.9, 0.8], [-0.2, 3.6, -1.9, 0.7]]) dt(MOSS, ball(r, 0), [x, y, z], [x, z, 0], [1.2, 0.45, 1.1]);
    shroom(dt, [0.75, 4.55, 0.7], 1.4); shroom(dt, [-0.8, 4.6, 0], 1.7); shroom(dt, [0.6, 4.3, -1.2], 1.2);
  }

  // ---------------------------------------------------------------- Blossom Horns
  {
    const head = build('head_searra_blossoms', 'gear', 0)('Head', [0, 3.4, 0]);
    const PINK = 'ffa8c8', PALE = 'ffe0ec', HOT = 'ff6f9f';
    const horn = [[1.2, 5.75, 0.3], [1.55, 6.25, -0.3], [1.68, 6.7, -0.95], [1.62, 7.0, -1.6], [1.42, 7.0, -2.4]];
    const flower = (p, n, r, hex) => { const t = aim(n, [0, 0.2, 1]); head(hex, cog(r, 0.14, 5, 0), p, t); head(HOT, cog(r * 0.5, 0.2, 5, 0), p, t); head('ffe14a', ball(r * 0.24, 0), plus(p, n, 0.14)); };
    both((s) => {
      const p = horn.map((q) => flip(q, s));
      for (let i = 0; i < 4; i++) {
        const o = 0.34 * (i % 2 ? -1 : 1);
        rod(head, '6fae4a', plus(p[i], [o, 0.25, 0.1]), plus(p[i + 1], [-o, 0.25, 0.1]), 0.08);
        flower(plus(p[i], [0.22 * s, 0.42, 0.3]), [0.3 * s, 0.8, 0.5], 0.62 - i * 0.05, i % 2 ? PALE : PINK);
        head('6fae4a', sheet(LEAF.map(([x, y]) => [x * 0.7, y * 0.7]), 0.08), plus(p[i], [0.3 * s, 0.1, -0.2]), aim([0.9 * s, 0.4, -0.3], [0, 1, 0]));
      }
      flower(plus(p[4], [0, 0.35, 0.1]), [0, 0.9, 0.4], 0.45, PINK);
    });
    flower([-0.45, 6.25, 0.75], [-0.2, 0.7, 0.7], 0.6, PALE);
    flower([0.4, 6.2, 0.85], [0.2, 0.6, 0.8], 0.5, PINK);
  }

  // ---------------------------------------------------------------- Pocket Volcano
  {
    const g = build('back_searra_volcano', 'gear', 0), torso = g('Torso', [0, 1.7, 0]);
    const ROCK = '3a333a', ROCK_HI = '574a50', LAVA = 'ff6a1a', HOT = 'ffd24a', Z = -2.35;
    torso(ROCK, bar(0.85, 1.6, 2.2, 8), [0, 4.75, Z], [0, 0.2, 0]);
    torso(ROCK_HI, bar(0.98, 1.05, 0.35, 8), [0, 5.75, Z], [0, 0.4, 0]);
    torso(ROCK, bar(1.6, 0.7, 0.8, 8), [0, 3.3, Z]);
    torso('5f9a3a', band(1.42, 0.22, 0.28, 8), [0, 3.75, Z]);
    torso(LAVA, bar(0.78, 0.78, 0.2, 8), [0, 5.88, Z], [0, 0, 0], 1, true);
    torso(HOT, bar(0.45, 0.45, 0.24, 7), [0, 5.92, Z], [0, 0, 0], 1, true);
    // lava down the slopes
    for (const [a, l] of [[0.5, 1.7], [2.3, 1.3], [3.7, 1.9], [5.2, 1.4]]) {
      const top = [Math.sin(a) * 1.0, 5.85, Z + Math.cos(a) * 1.0], q = 1.0 + 0.34 * l, end = [Math.sin(a) * q, 5.85 - l, Z + Math.cos(a) * q];
      rod(torso, LAVA, top, end, 0.2, 0.26, 5, true);
      torso(HOT, ball(0.27, 0), end, [0, 0, 0], 1, true);
    }
    both((s) => torso('6b3f22', box(0.24, 0.24, 1.6), [0.7 * s, 3.5, -1.2]));
    // what it throws
    const b = g('Bombs', V);
    for (const [x, y, z, r, hex] of [[0, 1.0, 0, 0.36, HOT], [0.55, 1.6, 0.2, 0.28, LAVA], [-0.5, 1.8, -0.2, 0.3, LAVA], [0.1, 2.4, 0.3, 0.2, HOT], [-0.15, 0.55, 0.3, 0.3, LAVA]]) b(hex, ball(r, 0), plus(V, [x, y, z]), [0, 0, 0], 1, true);
  }

  // ---------------------------------------------------------------- Twin Flames
  {
    const g = build('side_searra_drakes', 'gear', 0), R = 4.0;
    for (const [name, from, hi, mid, low] of [['Gold', 0, 'fff0a0', 'ffb52e', 'ff6a1a'], ['Blue', PI, 'e0faff', '5ad0ff', '2f7dff']]) {
      const add = g(name, [0, 0, 0]);
      const at = (a, y = 0, r = R) => [Math.sin(from + a) * r, 3.4 + y, Math.cos(from + a) * r];
      const wave = (a) => 0.45 * Math.sin(a * 4);
      // a long body of flame, thickest at the shoulders
      for (let i = 0; i < 9; i++) {
        const a = i * 0.16, b = a + 0.17, w = 0.12 + 0.36 * (i / 9);
        rod(add, i % 2 ? mid : low, at(a, wave(a)), at(b, wave(b)), w, w + 0.04, 6, true);
        add(hi, cone(0.14 + 0.012 * i, 0.5, 4), at(a, wave(a) + w + 0.12), [0, 0, 0], 1, true);
      }
      const h = 1.55, yaw = from + h + PI / 2, y = wave(h);
      add(mid, ball(0.58, 1), at(h, y), [0, yaw, 0], [0.9, 0.85, 1.1], true);
      add(mid, box(0.55, 0.38, 0.65), at(h + 0.16, y - 0.06), [0, yaw, 0], 1, true);
      both((s) => {
        add('20140c', box(0.14, 0.2, 0.22), at(h + 0.07, y + 0.22, R + 0.44 * s), [0, yaw, 0]);
        rod(add, hi, at(h - 0.03, y + 0.4, R + 0.28 * s), at(h - 0.22, y + 0.95, R + 0.5 * s), 0.15, 0.03, 5, true);
        // little wings, spread
        add(low, sheet([[0, 0], [0.5, 1.2], [-0.1, 0.95], [-0.45, 1.15], [-0.5, 0.2]], 0.09), at(1.1, wave(1.1) + 0.2, R + 0.25 * s), aim([Math.sin(from + 1.1) * s, 0.7, Math.cos(from + 1.1) * s], [0, 1, 0]), 1.15, true);
      });
    }
  }
}
