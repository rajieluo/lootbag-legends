// Jinhou's third set: the Unsealed and Snow Peak Warlord costumes, a dragon-wound staff and a pair of burning wheels.
import { PI, box, ball, bar, cone, band, hoop, both, sheet, rod, aim, mix, plus, minus } from '../model-kit.mjs';

const SEAL = 'skin_sage_unsealed', SNOW = 'skin_sage_snowpeak', DRAGON = 'weapon_sage_dragonpillar', WHEELS = 'side_sage_wheels';
const SX = 3.2, SY = 3.3, ALONG = [PI / 2, 0, 0];

export const catalog = [
  { id: SEAL, type: 'skin', champion: 'sage', kit: true, fx: 'embers', name: 'Unsealed', blurb: 'They dropped a mountain on him. Five hundred years later he stood up, and kept a piece.', price: 700 },
  { id: SNOW, type: 'skin', champion: 'sage', kit: true, fx: 'sparkles', name: 'Snow Peak Warlord', blurb: 'Nobody has ever taken the summit from him. A few of them are still up there.', price: 700 },
  { id: DRAGON, type: 'weapon', champion: 'sage', name: 'Dragon Pillar', blurb: 'It used to hold up the palace ceiling. The dragon came with it, asleep.', price: 350, replace: 'Staff' },
  { id: WHEELS, type: 'side', champion: 'sage', name: 'Fire Wheels', blurb: 'Won in a bet with a boy who rides them through the clouds. Brakes not included.', price: 400 },
];

export const skins = {
  // fur the colour of ash, armour of broken rock, every seam still lit gold
  [SEAL]: {
    c98a3c: '6b5a58', a56a28: '42373a', f6d3ae: 'dcb892', f9e0c4: 'ecd2b0', f3c9a0: 'b98f70',
    '5e320f': '2a2022', '5b3416': '3a2a28', '5b2410': '3a2020', fff7db: '2a2022', f59e0b: 'ffd23a_n', '3a1a06': '1c1517',
    dc2626: '5a606a', '991b1b': '3a3f48', fbbf24: 'ffb52e_n', d49a12: '747b86', ee9a3a: '8a6a48', '2e1a14': '2c2f36', ef4444: 'fff0a0_n', c81e1e: '3a3f48',
  },
  // a snow monkey of the high passes in silver and navy
  [SNOW]: {
    c98a3c: 'eef3f9', a56a28: 'b4c6da', f6d3ae: '8fa9c4', f9e0c4: 'c6d8e8', f3c9a0: '7f9ab6',
    '5e320f': '2a3c5c', '5b3416': '2a3c5c', '5b2410': '2a3c5c', fff7db: '16233c', f59e0b: '7fe8ff_n', '3a1a06': '1f3154',
    dc2626: '2b4c86', '991b1b': '1b2f58', fbbf24: 'dbe6f0_m', d49a12: '8ca6c0_m', ee9a3a: 'dde8f2', '2e1a14': '1b2f58', ef4444: '7fe8ff_n', c81e1e: '27406e',
  },
};

const TILT = 0.95;
const HUB = (s) => [2.35 * s, 1.35, 0];
const AXLE = (s) => [Math.sin(TILT) * s, Math.cos(TILT), 0];
export const motion = {
  [WHEELS]: [1, -1].map((s) => ({ group: s > 0 ? 'WheelL' : 'WheelR', into: 'Torso', steps: [{ k: 'spin', at: HUB(s), axis: AXLE(s), rate: 0.9 * s }] })),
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

  // ================================================================ Snow Peak Warlord
  {
    const FUR = 'f8fbff', FUR_DARK = 'cbd9e8', SPOT = '6f86a4', ICE = 'a8ecff', ICE_DARK = '5ab8e8', STEEL = 'dbe6f0', NAVY = '1b2f58';
    const g = build(SNOW, 'gear', 0), torso = g('Torso', [0, 1.7, 0]);
    // a snow leopard's pelt: a deep ruff and a cape down his back
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 2 * PI; torso(i % 2 ? FUR : FUR_DARK, ball(0.62, 0), [Math.sin(a) * 1.35, 3.72 - Math.cos(a) * 0.12, Math.cos(a) * 1.05 - 0.1], [i, i, 0], [1, 0.8, 1]); }
    const CAPE = [[-1.4, 0], [1.4, 0], [1.9, -2.7], [1.2, -2.4], [0.6, -3.0], [0, -2.5], [-0.6, -3.0], [-1.2, -2.4], [-1.9, -2.7]], L = 0.34;
    torso(FUR, sheet(CAPE, 0.22), [0, 3.75, -1.25], [L, 0, 0]);
    for (const [x, y] of [[-0.9, -0.6], [-0.2, -0.45], [0.6, -0.7], [-1.2, -1.4], [-0.4, -1.3], [0.35, -1.5], [1.1, -1.35], [-0.85, -2.1], [0.05, -2.1], [0.9, -2.15]]) torso(SPOT, bar(0.2, 0.2, 0.3, 6), [x, 3.75 + y * Math.cos(L), -1.25 + y * Math.sin(L)], [PI / 2 + L, 0, 0]);
    // ice standing up off his shoulders
    both((s) => {
      for (const [x, y, z, h, r, lean] of [[1.55, 4.55, -0.1, 1.9, 0.36, 0.45], [1.95, 4.15, 0.3, 1.2, 0.27, 0.85], [1.5, 4.3, -0.75, 1.4, 0.3, 0.6]]) torso(h > 1.5 ? ICE : ICE_DARK, cone(r, h, 5), [x * s, y, z], [z * 0.4, 0, -lean * s], 1, h > 1.5);
      torso(NAVY, ball(0.62, 0), [1.4 * s, 3.75, 0], [0, 0, 0], [1.2, 0.6, 1.2]);
    });
    // a crown of ice round the circlet
    const head = g('Head', [0, 3.6, 0]);
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.42, h = 1.35 - Math.abs(i - 3) * 0.2; head(i % 2 ? ICE_DARK : ICE, cone(0.25, h, 5), [Math.sin(a) * 1.4, 5.75 + h / 2, Math.cos(a) * 1.32 - 0.05], [0.2 * Math.cos(a), 0, -0.25 * Math.sin(a)], 1, i % 2 === 0); }
    both((s) => head(FUR, cone(0.42, 1.2, 4), [1.28 * s, 4.0, 0.5], [PI - 0.15, 0, -0.35 * s]));
    both((s) => g(s > 0 ? 'ArmL' : 'ArmR', [1.15 * s, 3.25, 0])(FUR, ball(0.5, 0), [1.28 * s, 2.15, 0.03], [0, 0.4, 0], [1, 0.6, 1]));
    both((s) => g(s > 0 ? 'LegL' : 'LegR', [0.62 * s, 1.7, 0])(FUR, ball(0.58, 0), [0.62 * s, 0.92, 0], [0, 0.4, 0], [1, 0.5, 1]));
    // a glaive of ice at each end of the staff
    const staff = g('Staff', [0, 0, 0]);
    both((s) => {
      staff(STEEL, bar(0.5, 0.5, 0.5, 8), [SX, SY, 10.4 * s], ALONG);
      for (const [x, h, r, z, t] of [[0, 2.7, 0.5, 11.9, 0], [0.7, 1.7, 0.34, 11.3, 0.55], [-0.7, 1.7, 0.34, 11.3, -0.55]]) staff(x ? ICE_DARK : ICE, cone(r, h, 5), [SX + x, SY, z * s], aim([Math.sin(t), 0, Math.cos(t) * s], [0, 1, 0]), 1, !x);
      for (const z of [2.4, 6.6]) staff(ICE, bar(0.4, 0.4, 0.3, 6), [SX, SY, z * s], ALONG, 1, true);
    });
  }

  // ================================================================ Dragon Pillar
  {
    const JADE = '2fae86', JADE_DARK = '1c7a60', G = 'ffcf4a', G_DARK = 'd4922a', RED = 'e0342e';
    const staff = build(DRAGON, 'gear', 0)('Staff', [0, 0, 0]);
    staff(JADE_DARK, bar(0.34, 0.34, 22, 8), [SX, SY, 0], ALONG);
    for (const z of [-9.3, -0.2, 0.2, 9.3]) staff(G_DARK, bar(0.44, 0.44, 0.24, 8), [SX, SY, z], ALONG);
    // two dragons wound round it from the middle out
    both((s) => {
      const at = (t) => { const a = t * 2 * PI * 2.6, r = 0.52; return [SX + Math.cos(a) * r, SY + Math.sin(a) * r, s * (0.7 + t * 9.6)]; };
      for (let i = 0; i < 34; i++) {
        const w = 0.13 + 0.17 * Math.min(1, i / 16);
        rod(staff, i % 3 ? G : G_DARK, at(i / 34), at((i + 1.1) / 34), w, w, 5);
        if (i % 4 === 2) { const p = at(i / 34), o = [p[0] - SX, p[1] - SY, 0]; staff(RED, cone(0.13, 0.42, 4), plus(p, o, 0.65), aim(o, [0, 0, 1])); }
      }
      // heads at the ends, jaws open on a pearl
      const p = (x, y, z) => [SX + x, SY + y, s * z];
      staff(G, ball(0.85, 1), p(0, 0, 10.9), [0, 0, 0], [1, 0.8, 1.05]);
      staff(G, box(0.95, 0.36, 1.35), p(0, 0.32, 12.0), [0.2 * -s, 0, 0]);
      staff(G_DARK, box(0.8, 0.28, 1.15), p(0, -0.45, 11.8), [0.3 * s, 0, 0]);
      staff('bff5ff', ball(0.36, 1), p(0, -0.05, 12.45), [0, 0, 0], 1, true);
      both((h) => {
        staff(RED, ball(0.17, 0), p(0.5 * h, 0.55, 11.4), [0, 0, 0], 1, true);
        rod(staff, 'fff3d0', p(0.4 * h, 0.55, 10.7), p(0.95 * h, 1.05, 9.5), 0.17, 0.04, 5);
        rod(staff, RED, p(0.75 * h, 0, 10.7), p(1.5 * h, 0.05, 9.7), 0.28, 0.04, 4);
        rod(staff, RED, p(0.7 * h, -0.3, 10.9), p(1.25 * h, -0.45, 10.2), 0.2, 0.04, 4);
        rod(staff, 'fff3d0', p(0.4 * h, 0.3, 12.55), p(1.2 * h, 0.35, 12.1), 0.07, 0.03, 4);
      });
    });
  }

  // ================================================================ Fire Wheels
  {
    const G = 'ffcf4a', G_DARK = 'c9861e', RED = 'ff5a1a', HOT = 'ffd24a';
    const g = build(WHEELS, 'gear', 0);
    both((s) => {
      const w = g(s > 0 ? 'WheelL' : 'WheelR', HUB(s)), c = HUB(s), T = [0, 0, -TILT * s];
      // a point in the wheel's own plane, at angle a and radius r
      const at = (a, r) => plus(c, [Math.cos(a) * r * Math.cos(TILT), -Math.cos(a) * r * Math.sin(TILT) * s, Math.sin(a) * r]);
      w(G, band(0.92, 0.3, 0.2, 14), c, T);
      w(G_DARK, bar(0.3, 0.3, 0.42, 8), c, T);
      w('e0342e', ball(0.2, 0), plus(c, AXLE(s), 0.25));
      for (let k = 0; k < 6; k++) rod(w, G_DARK, at((k / 6) * 2 * PI, 0.25), at((k / 6) * 2 * PI, 0.95), 0.07);
      // flames streaming off the rim against the turn
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * 2 * PI, from = at(a, 1.1), to = at(a - 0.5, k % 2 ? 1.75 : 2.0);
        rod(w, k % 2 ? HOT : RED, from, to, 0.27, 0.02, 5, true);
      }
    });
  }
}
