// Tilly's second set: the Big Top costume (Bolt goes as the lion), flapping canvas wings, and a toaster for a dog.
import { PI, box, ball, bar, cone, band, hoop, cog, both, sheet, rod, BRASS, BRASS_DARK, BRONZE, GOLD, STEEL, INK } from '../model-kit.mjs';

const TOP = 'skin_tilly_bigtop', WINGS = 'back_tilly_ornithopter', TOAST = 'pet_tilly_toastmaster', X = '000000_x';

export const catalog = [
  { id: TOP, type: 'skin', champion: 'tilly', kit: true, fx: 'sparkles', name: 'Big Top', blurb: 'One night only: the bravest inventor alive and the fiercest lion ever to need winding.', price: 700 },
  { id: WINGS, type: 'back', champion: 'tilly', name: 'Ornithopter', blurb: 'Canvas, ash wood and a great deal of flapping. It has not flown yet, but it is very keen.', price: 300 },
  { id: TOAST, type: 'pet', champion: 'tilly', name: 'Toastmaster', blurb: 'Bolt got the week off, so she put legs on the toaster. Fetches, bites, does crumpets.', price: 400 },
];

export const skins = {
  // red tailcoat, cream waistcoat, white breeches, black boots; goggles, tools and bun put away
  [TOP]: {
    '3d4a63': 'f6f1e6', '5e3416': '1c1a22', 'd4a64a': 'fcc63a', '2f7d5b': 'd01f32', '1f5a41': 'fcc63a', '9a5b2c': 'fff3da', 'fcd34d': 'fcc63a',
    '9aa7b4': X, 'facc15': X, 'b8862e': X, '7c5a1e': X, '5ec8d8': X, 'c3cdd8': X, 'ef4444': X, 'e0763b': X, 'b94d1d': X,
  },
  [`${TOP}_bolt`]: { 'd4a64a': 'f0b04a', 'b8862e': 'd98a2e', '7c5a1e': 'b5652a', 'fcd34d': 'fff0b0', '2a1a08': '3a1a10', 'e0655a': 'e0655a' },
};

const HINGE = (s) => [0.5 * s, 3.35, -1.45];
export const motion = {
  [WINGS]: [1, -1].map((s) => ({ group: s > 0 ? 'FlapL' : 'FlapR', into: 'Torso', steps: [{ k: 'swing', at: HINGE(s), axis: [0, 0, s], amp: 17, rate: 1.1, bias: 0.3 }] })),
};

export function models(build) {
  // ================================================================ Big Top
  {
    const RED = 'd01f32', RED_DARK = '96142a', GOLDEN = 'fcc63a', BLACK = '1c1a22', CREAM = 'fff3da';
    const g = build(TOP, 'gear', 0);
    // a top hat, worn at a slant
    const head = g('Head', [0, 3.35, 0]), L = [-0.1, 0, -0.1];
    head(BLACK, bar(2.05, 2.05, 0.18, 14), [0, 5.72, -0.1], L);
    head(BLACK, bar(1.62, 1.42, 1.75, 12), [0.09, 6.6, -0.2], L);
    head(RED, band(1.38, 0.5, 0.16, 12), [0.02, 6.05, -0.13], L);
    head(GOLDEN, cog(0.5, 0.16, 8), [0.05, 6.15, 1.42], [PI / 2 - 0.1, 0, 0]);
    // one red plume curling back off the band
    const plume = [[1.45, 6.2, 0.35], [1.75, 6.95, 0.1], [1.85, 7.6, -0.45], [1.7, 7.85, -1.15], [1.45, 7.6, -1.7]];
    for (let i = 0; i + 1 < plume.length; i++) rod(head, i % 2 ? 'ff5a6a' : RED, plume[i], plume[i + 1], 0.26 + 0.04 * i, 0.3 + 0.03 * i, 5);
    head(GOLDEN, ball(0.24, 0), plume[0]);
    // epaulettes, buttons, a bow tie and two long coat tails
    const torso = g('Torso', [0, 1.5, 0]);
    both((s) => {
      torso(GOLDEN, bar(0.42, 0.5, 0.2, 8), [0.95 * s, 3.4, 0], [0, 0, -0.25 * s]);
      torso(RED, box(0.75, 2.0, 0.2), [0.5 * s, 1.75, -1.15], [0.22, 0, 0.1 * s]);
      torso(GOLDEN, box(0.75, 0.18, 0.24), [0.6 * s, 0.86, -1.36], [0.22, 0, 0.1 * s]);
      torso(RED, box(0.34, 1.3, 0.24), [0.62 * s, 2.65, 0.92], [-0.1, 0, 0.12 * s]);
      torso(BLACK, cone(0.26, 0.46, 4), [0.26 * s, 3.3, 0.98], [0, 0, (PI / 2) * s]);
      for (const y of [2.3, 2.75]) torso(GOLDEN, ball(0.1, 0), [0.2 * s, y, 1.0]);
    });
    torso(RED_DARK, box(1.5, 1.4, 0.24), [0, 2.55, -1.0], [0.05, 0, 0]);
    torso(GOLDEN, ball(0.13, 0), [0, 3.3, 1.04]);
    // the hoop, alight
    const arm = g('ArmR', [-0.95, 3.05, 0]), C = [-1.8, 3.75, 1.05];
    arm(BLACK, bar(0.09, 0.09, 1.3, 6), [-1.55, 2.2, 0.6], [0.3, 0, 0.12]);
    arm(GOLDEN, hoop(1.05, 0.13, 14), C, [0.1, -0.35, 0]);
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * 2 * PI + 0.2, p = [C[0] + Math.cos(a) * 1.1 * Math.cos(0.35), C[1] + Math.sin(a) * 1.1, C[2] + Math.cos(a) * 1.1 * Math.sin(0.35)];
      arm(k % 2 ? 'ff7a1a' : 'ffb52e', cone(0.24, k % 2 ? 0.75 : 0.6, 5), [p[0], p[1] + 0.3, p[2]], [0, 0, 0], 1, true);
    }

    // Bolt the lion: two rings of mane, a tuft, a ruff
    const b = build(`${TOP}_bolt`, 'gear', 0);
    const H = [0, 2.3, 0.95], bh = b('Head', [0, 1.95, 1.0]);
    for (const [n, r, z, hex, w] of [[13, 0.92, 0, '9a3f18', 0.42], [11, 0.76, 0.2, 'd9692a', 0.36]]) for (let k = 0; k < n; k++) {
      const a = (k / n) * 2 * PI;
      bh(hex, cone(w, 0.95, 4), [H[0] + Math.sin(a) * r, H[1] + Math.cos(a) * r, H[2] + z], [0, 0, -a], [1, 1, 0.8]);
    }
    bh('9a3f18', ball(0.8, 1), [0, 2.35, 0.7], [0, 0, 0], [1.1, 1.1, 0.6]);
    both((s) => bh('fff0d0', ball(0.2, 0), [0.17 * s, 2.12, 2.24]));
    const bt = b('Torso', [0, 1.35, 0]);
    bt('d01f32', box(1.36, 0.14, 0.95), [0, 2.05, -0.2]);
    bt(GOLDEN, box(1.42, 0.1, 0.2), [0, 2.06, -0.68]);
    b('Tail', [0, 1.75, -1.0])('9a3f18', ball(0.42, 0), [0, 2.5, -1.62], [0, 0, 0], [0.9, 1.3, 0.9]);
  }

  // ================================================================ Ornithopter
  {
    const WOOD = 'c08a4a', CANVAS = 'fff1d2', STRIPE = 'e2553a', DARK = '7a4a22';
    const g = build(WINGS, 'gear', 0);
    const torso = g('Torso', [0, 1.5, 0]);
    // the engine: a drum with a crank, a spring and two exhausts
    torso(DARK, box(1.5, 1.3, 0.5), [0, 2.9, -1.3]);
    torso(BRASS, bar(0.62, 0.62, 0.5, 10), [0, 2.95, -1.65], [PI / 2, 0, 0]);
    torso(BRONZE, cog(0.8, 0.16, 9), [0, 2.95, -1.85], [PI / 2, 0, 0]);
    both((s) => torso(BRASS_DARK, bar(0.16, 0.13, 0.8, 6), [0.5 * s, 2.1, -1.6], [0.3, 0, 0]));
    both((s) => {
      const f = g(s > 0 ? 'FlapL' : 'FlapR', HINGE(s)), T = [-0.55, 0, 0];
      const [hx, hy, hz] = HINGE(s);
      // a wing drawn flat and laid back, so it shows from above as well as from behind
      const at = (x, y, z = 0) => [hx + x * s, hy + y * Math.cos(T[0]) - z * Math.sin(T[0]), hz + y * Math.sin(T[0]) + z * Math.cos(T[0])];
      const P = [[0, 0.1], [1.5, 1.9], [4.0, 2.5], [3.35, 1.35], [2.75, 1.25], [2.3, 0.35], [1.6, 0.4], [1.1, -0.35], [0.4, -0.2]];
      f(CANVAS, sheet(P.map(([x, y]) => [x * s, y]), 0.07), at(0, 0), T);
      f(STRIPE, sheet([[1.5, 1.9], [2.35, 2.1], [1.95, 0.37], [1.6, 0.4], [1.42, 0.12]].map(([x, y]) => [x * s, y]), 0.12), at(0, 0), T);
      f(STRIPE, sheet([[3.15, 2.3], [4.0, 2.5], [3.35, 1.35], [2.98, 1.29]].map(([x, y]) => [x * s, y]), 0.12), at(0, 0), T);
      rod(f, WOOD, at(0, 0), at(1.5, 1.95), 0.13, 0.11);
      rod(f, WOOD, at(1.5, 1.95), at(4.05, 2.55), 0.11, 0.06);
      for (const [x, y] of [[2.75, 1.25], [1.6, 0.4], [1.1, -0.35]]) rod(f, WOOD, at(1.5, 1.92), at(x, y), 0.08, 0.05);
      f(GOLD, ball(0.2, 0), at(1.5, 1.95));
      f(BRASS_DARK, ball(0.24, 0), at(0, 0));
    });
  }

  // ================================================================ Toastmaster, with Bolt's group names
  {
    const CHROME = 'dbe4ec', SHADE = '9fb0c0', RED = 'e2443a', RED_DARK = 'a52a26', BREAD = 'ffe2a6', CRUST = 'b8702e', BUTTER = 'ffe14a';
    const g = build(TOAST, 'prop', 1.2);
    // a slice standing up, its flat side along x
    const SLICE = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.2], [0.62, 0.42], [0.4, 0.66], [-0.4, 0.66], [-0.62, 0.42], [-0.5, 0.2]];
    const slice = (add, p, t, k = 1) => {
      add(CRUST, sheet(SLICE.map(([x, y]) => [x * k, y * k]), 0.2 * k), p, t);
      add(BREAD, sheet(SLICE.map(([x, y]) => [x * k * 0.8, y * k * 0.8]), 0.26 * k), p, t);
    };
    const T = [0, 1.35, 0], torso = g('Torso', T);
    torso(CHROME, box(1.35, 1.15, 1.75), [0, 1.35, -0.1]);
    torso(CHROME, bar(0.67, 0.67, 1.75, 10), [0, 1.8, -0.1], [PI / 2, 0, 0], [1, 1, 0.55]);
    torso(RED, box(1.45, 0.3, 1.85), [0, 0.86, -0.1]);
    for (const z of [0.72, -0.92]) torso(RED, box(1.45, 1.1, 0.2), [0, 1.4, z]);
    both((s) => torso(SHADE, box(0.06, 0.12, 1.2), [0.7 * s, 1.5, -0.1]));
    torso(INK, box(0.9, 0.1, 1.3), [0, 2.16, -0.1]);
    // two slices up, one either side of the key
    slice(torso, [0, 2.45, 0.35], [0, 0, 0.06], 0.95);
    slice(torso, [0, 2.4, -0.62], [0, 0, -0.08], 0.95);
    // the lever and the dial
    torso(INK, box(0.3, 0.16, 0.3), [0.84, 1.75, 0.35]);
    torso(BUTTER, bar(0.17, 0.17, 0.1, 8), [-0.74, 1.2, 0.35], [0, 0, PI / 2]);
    g('Tint', T)('ffffff', band(0.36, 0.2, 0.1, 8), [0, 1.85, 0.9], [0.7, 0, 0]);
    // his face is a slice too, with butter for a cap
    const head = g('Head', [0, 1.95, 1.0]);
    slice(head, [0, 2.5, 1.35], [-0.08, 0, 0], 1.3);
    head(BUTTER, box(0.62, 0.22, 0.5), [0.1, 3.42, 1.3], [0, 0.3, -0.08]);
    head('ffcf1f', box(0.2, 0.34, 0.14), [0.42, 3.2, 1.5]);
    both((s) => {
      head('ffffff', bar(0.22, 0.22, 0.1, 8), [0.3 * s, 2.68, 1.54], [PI / 2 - 0.08, 0, 0]);
      head(INK, bar(0.12, 0.12, 0.1, 8), [0.27 * s, 2.68, 1.6], [PI / 2 - 0.08, 0, 0]);
      head(CRUST, box(0.32, 0.08, 0.08), [0.3 * s, 2.98, 1.52], [0, 0, 0.3 * s]);
      head('ff9a7a', box(0.2, 0.12, 0.06), [0.42 * s, 2.36, 1.53]);
    });
    const jaw = g('Jaw', [0, 2.1, 1.45]);
    jaw(CRUST, box(0.72, 0.16, 0.6), [0, 2.05, 1.72]);
    jaw('e0655a', box(0.44, 0.08, 0.46), [0, 2.14, 1.74]);
    for (const [name, x, z] of [['ArmL', 0.48, 0.5], ['ArmR', -0.48, 0.5], ['LegL', 0.48, -0.62], ['LegR', -0.48, -0.62]]) {
      const l = g(name, [x, 0.85, z]);
      l(SHADE, bar(0.13, 0.13, 0.6, 6), [x, 0.5, z]);
      l(RED_DARK, box(0.42, 0.24, 0.56), [x, 0.14, z + 0.08]);
    }
    // the cord is his tail, plug and all
    const tail = g('Tail', [0, 1.75, -1.0]), cord = [[0, 1.3, -1.0], [0, 1.2, -1.5], [0.1, 1.6, -1.85], [0.05, 2.15, -1.8], [0, 2.5, -1.95]];
    for (let i = 0; i + 1 < cord.length; i++) rod(tail, INK, cord[i], cord[i + 1], 0.1);
    tail(RED, box(0.42, 0.42, 0.34), [0, 2.7, -2.02], [-0.3, 0, 0]);
    both((s) => tail(STEEL, box(0.08, 0.34, 0.12), [0.12 * s, 3.05, -2.12], [-0.3, 0, 0]));
    const K = [0, 2.0, -0.12], key = g('Key', K);
    key(BRONZE, bar(0.12, 0.12, 1.1, 6), [0, 2.6, -0.12]);
    both((s) => key(GOLD, hoop(0.38, 0.14, 8), [0.43 * s, 3.4, -0.12]));
    key(GOLD, box(0.3, 0.3, 0.26), [0, 3.28, -0.12]);

    // What Overwind leaves of him, one for each of Bolt's loose parts (see Quackwork in tilly-addons.mjs)
    const part = (name) => build(`${TOAST}_${name}`, 'prop', 0)('Body', [0, 0, 0]);
    // Part_Head: his face, flat on its back, butter sliding off
    const a = part('Part_Head'), LIE = [-PI / 2 + 0.25, 0, 0];
    slice(a, [0, 0.35, 0], LIE, 1.3);
    both((s) => {
      a('ffffff', bar(0.22, 0.22, 0.1, 8), [0.3 * s, 0.55, -0.2], [0.25, 0, 0]);
      a(INK, bar(0.12, 0.12, 0.1, 8), [0.27 * s, 0.6, -0.2], [0.25, 0, 0]);
    });
    a(BUTTER, box(0.62, 0.22, 0.5), [0.45, 0.72, -0.6], [0.25, 0.5, 0]);
    // Part_Leg: a leg with its red foot
    const b = part('Part_Leg');
    b(SHADE, bar(0.17, 0.17, 1.0, 6), [0, 0.7, 0], [0.2, 0, 0]);
    b(RED_DARK, box(0.6, 0.34, 0.8), [0, 0.17, 0.1]);
    b(CHROME, bar(0.3, 0.3, 0.2, 8), [0, 1.2, 0.1], [0.2, 0, 0]);
    // Part_Cog: the two slices that popped
    const c = part('Part_Cog');
    slice(c, [-0.3, 0.2, 0], [-PI / 2, 0, 0.3], 1.05);
    slice(c, [0.45, 0.5, 0.2], [-PI / 2 + 0.3, 0.2, -0.4], 1.05);
    // Part_Spring: the chrome shell, tipped over
    const d = part('Part_Spring'), TIP = [0, 0.4, 0.5];
    d(CHROME, box(1.2, 0.95, 1.5), [0, 0.72, 0], TIP);
    d(RED, box(1.28, 0.26, 1.58), [0.17, 0.38, 0], TIP);
    d(INK, box(0.75, 0.1, 1.05), [-0.24, 1.15, 0.08], TIP);
    // Part_Key: his key, standing
    const e = part('Part_Key');
    e(BRONZE, bar(0.12, 0.12, 0.7, 6), [0, 0.4, 0]);
    both((s) => e(GOLD, hoop(0.4, 0.15, 8), [0.45 * s, 1.08, 0]));
    e(GOLD, box(0.3, 0.3, 0.26), [0, 0.96, 0]);
  }
}
