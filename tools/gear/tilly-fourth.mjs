// Two more costumes for Tilly, each with Bolt dressed to match.
//   Cog Witch:   a crooked hat with a cog for a buckle, a cauldron on her back and Bolt as the black cat.
//   Sky Captain: a tricorn, a long coat, a hook, a ship's wheel, and Bolt with a peg leg.
import { PI, box, ball, bar, cone, band, hoop, cog, both, sheet, rod, aim, GOLD, BRONZE, INK } from '../model-kit.mjs';

const WITCH = 'skin_tilly_cogwitch', CAPTAIN = 'skin_tilly_skycaptain', X = '000000_x';

export const catalog = [
  { id: WITCH, type: 'skin', champion: 'tilly', kit: true, fx: 'spores', name: 'Cog Witch', blurb: 'Two drops of oil, a pinch of rust, one good dog. It came out a cat, more or less.', price: 700 },
  { id: CAPTAIN, type: 'skin', champion: 'tilly', kit: true, name: 'Sky Captain', blurb: 'Her ship ran out of steam at nine thousand feet. She kept the wheel and the hat.', price: 700, hold: 'undecided' },
];

const BARE = { '9aa7b4': X, 'c3cdd8': X, 'ef4444': X, 'facc15': X, '5ec8d8': X, 'b8862e': X, '7c5a1e': X, 'e0763b': X, 'b94d1d': X };
export const skins = {
  [WITCH]: { ...BARE, '3d4a63': '3a2a5a', '5e3416': '2a1c3e', 'd4a64a': 'e8b84a', '2f7d5b': '6a3fa0', '1f5a41': '46286e', '9a5b2c': '33224e', 'fcd34d': '9fff5a_n', 'e0763a': '5fbf4a', 'b94d1c': '3a8a34', '1f8a70': '7a3fd0', '8a3a12': '2f6a2a' },
  [`${WITCH}_bolt`]: { 'd4a64a': '3a3348', 'b8862e': '262033', '7c5a1e': '8a6ad0', 'fcd34d': '9fff5a_n', '2a1a08': '15111f', 'e0655a': 'ff8ab0' },
  [CAPTAIN]: { ...BARE, '3d4a63': 'efe4cc', '5e3416': '3a2418', 'd4a64a': 'ffd05a_m', '2f7d5b': '1f5f86', '1f5a41': 'ffd05a_m', '9a5b2c': 'efe4cc', 'fcd34d': 'ffd05a_m' },
  [`${CAPTAIN}_bolt`]: { 'd4a64a': 'c98a4a', 'b8862e': '8a5a2c', '7c5a1e': '1f5f86', 'fcd34d': 'ffd05a', '2a1a08': '2a1a14', 'e0655a': 'e0655a' },
};

export const motion = {
  [CAPTAIN]: [{ group: 'Wheel', into: 'Torso', steps: [{ k: 'swing', at: [0, 2.9, -1.5], axis: [0, 0, 1], amp: 50, rate: 0.35 }] }],
};
const GRIP = [0.35, 0, -0.1];
const grip = (t, dx = 0, dy = 0, dz = 0) => [1.42 + 0.1 * t + dx, 1.85 + 0.935 * t + dy, 0.42 + 0.341 * t + dz];

export function models(build) {
  // ================================================================ Cog Witch
  {
    const HAT = '46286e', HAT_HI = '6a3fa0', BREW = '9fff5a', IRON = '2f2a3a', WOOD = '8a5a34', STRAW = 'e0b45a';
    const g = build(WITCH, 'gear', 0), head = g('Head', [0, 3.35, 0]);
    // the hat: a wide brim and a cone that gives up halfway
    head(HAT, bar(2.55, 2.75, 0.2, 14), [0, 5.75, -0.15], [-0.1, 0, 0.05]);
    head(HAT_HI, bar(2.0, 2.0, 0.26, 14), [0, 5.78, -0.15], [-0.1, 0, 0.05]);
    const tip = [[0, 5.8, -0.2], [0, 6.75, -0.35], [0.12, 7.6, -0.75], [0.5, 8.2, -1.5], [1.05, 8.2, -2.3]], R = [1.62, 1.18, 0.78, 0.45, 0.12];
    for (let i = 0; i < 4; i++) rod(head, i % 2 ? HAT_HI : HAT, tip[i], tip[i + 1], R[i], R[i + 1], 10);
    head(BREW, band(1.42, 0.4, 0.18, 12), [0, 6.1, -0.24], [-0.14, 0, 0]);
    head(GOLD, cog(0.55, 0.18, 8), [0, 6.2, 1.38], [PI / 2 - 0.2, 0, 0]);
    head(GOLD, cog(0.4, 0.14, 7), [1.25, 6.3, 0.75], [PI / 2, 0, -0.9]);
    head(GOLD, ball(0.24, 0), [1.12, 8.15, -2.45]);
    const torso = g('Torso', [0, 1.5, 0]);
    // a ragged cape collar and skirt
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI; torso(i % 2 ? HAT : HAT_HI, cone(0.5, 1.15, 4), [Math.sin(a) * 1.0, 1.2, Math.cos(a) * 1.0], [PI - 0.35 * Math.cos(a), 0, 0.35 * Math.sin(a)], [1, 1, 0.6]); }
    both((s) => torso(HAT_HI, sheet([[0, 0], [1.3, 0.4], [1.1, -0.35], [0.5, -0.7]].map(([x, y]) => [x * s, y]), 0.16), [0.3 * s, 3.25, 0.55], [-0.4, 0.2 * s, 0]));
    // the cauldron on her back, boiling over
    const C = [0, 2.75, -1.85];
    torso(IRON, ball(1.1, 1), C, [0, 0, 0], [1, 0.9, 0.95]);
    torso(IRON, band(0.85, 0.24, 0.22, 12), [0, 3.65, -1.85]);
    torso(BREW, bar(0.85, 0.85, 0.2, 10), [0, 3.7, -1.85], [0, 0, 0], 1, true);
    for (const [x, y, z, r] of [[0.3, 3.95, -1.7, 0.34], [-0.35, 3.9, -2.0, 0.28], [-0.05, 4.25, -2.1, 0.2], [0.75, 3.35, -2.55, 0.24], [0.7, 2.85, -2.75, 0.18]]) torso(BREW, ball(r, 1), [x, y, z], [0, 0, 0], 1, true);
    both((s) => torso(GOLD, hoop(0.28, 0.09, 8), [1.12 * s, 3.1, -1.85], [0, PI / 2, 0]));
    // her broom, with a cog where the straw is tied
    const l = g('ArmL', [0.95, 3.05, 0]);
    rod(l, WOOD, grip(-1.0), grip(2.5), 0.12);
    l(GOLD, cog(0.4, 0.18, 8), grip(2.45), GRIP);
    l(STRAW, bar(0.62, 0.3, 1.2, 8), grip(3.1), GRIP);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; l(i % 2 ? STRAW : 'b98a3a', cone(0.24, 0.7, 4), grip(3.85, Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4), GRIP); }

    // Bolt the cat: tall ears, whiskers, a little hat and a crooked tail
    const b = build(`${WITCH}_bolt`, 'gear', 0), bh = b('Head', [0, 1.95, 1.0]);
    both((s) => {
      bh('262033', cone(0.36, 0.95, 4), [0.46 * s, 3.2, 0.95], [-0.05, PI / 4, -0.2 * s], [1, 1, 0.6]);
      bh('ff8ab0', cone(0.19, 0.55, 4), [0.45 * s, 3.1, 1.09], [-0.05, PI / 4, -0.2 * s], [1, 1, 0.5]);
      for (const y of [-0.12, 0.05, 0.22]) rod(bh, 'e8e0f8', [0.3 * s, 2.25 + y * 0.4, 1.95], [1.05 * s, 2.25 + y, 1.85], 0.04, 0.02, 4);
    });
    bh(HAT_HI, bar(0.62, 0.66, 0.1, 10), [0, 2.93, 0.95], [-0.1, 0, 0]);
    rod(bh, HAT, [0, 2.95, 0.95], [0, 3.55, 0.8], 0.4, 0.22, 8); rod(bh, HAT, [0, 3.5, 0.8], [0.2, 3.95, 0.45], 0.22, 0.04, 8);
    bh(BREW, band(0.36, 0.14, 0.07, 9), [0, 3.05, 0.93], [-0.1, 0, 0]);
    const t = b('Tail', [0, 1.75, -1.0]), T = [[0, 1.7, -1.0], [0, 2.1, -1.6], [0, 2.8, -1.7], [0.1, 3.4, -1.4], [0.35, 3.8, -1.55]];
    for (let i = 0; i < 4; i++) rod(t, i % 2 ? '262033' : '3a3348', T[i], T[i + 1], 0.19, 0.17);
    t(BREW, ball(0.22, 0), T[4], [0, 0, 0], 1, true);
  }

  // ================================================================ Sky Captain
  {
    const NAVY = '1f5f86', NAVY_DARK = '143f5e', RED = 'c8362e', G = 'ffd05a', CREAM = 'fff3da', WOOD = '9a5f30';
    const g = build(CAPTAIN, 'gear', 0), head = g('Head', [0, 3.35, 0]);
    // tricorn: a crown and three brims turned up, gold along each edge
    head(NAVY_DARK, bar(1.3, 1.62, 1.0, 12), [0, 6.05, -0.2]);
    head(NAVY_DARK, bar(1.9, 1.75, 0.2, 12), [0, 5.65, -0.2]);
    for (const a of [PI, PI / 3, -PI / 3]) {
      const o = [Math.sin(a) * 1.35, 5.7, Math.cos(a) * 1.35 - 0.2], T = aim([Math.sin(a) * 0.35, 1, Math.cos(a) * 0.35], [Math.sin(a), 0, Math.cos(a)]);
      head(NAVY, sheet([[-2.0, 0], [2.0, 0], [2.15, 0.35], [1.0, 1.25], [-1.0, 1.25], [-2.15, 0.35]], 0.18), o, T);
      const e = (x, y) => [o[0] + Math.cos(a) * x + Math.sin(a) * 0.35 * y, o[1] + y * 0.94, o[2] - Math.sin(a) * x + Math.cos(a) * 0.35 * y];
      for (const [p, q] of [[e(-2.1, 0.35), e(-1.0, 1.25)], [e(-1.0, 1.25), e(1.0, 1.25)], [e(1.0, 1.25), e(2.1, 0.35)]]) rod(head, G, p, q, 0.12, 0.12, 5);
    }
    head(G, cog(0.42, 0.2, 8), [0.95, 6.35, 1.2], [PI / 2 - 0.3, 0, -0.7]);
    for (const [y, z, x, r] of [[6.9, 0.7, 1.35, 0.3], [7.4, 0.2, 1.6, 0.38], [7.65, -0.5, 1.7, 0.4], [7.5, -1.2, 1.65, 0.3]]) head(RED, ball(r, 0), [x, y, z], [z, 0, 0], [0.7, 1, 1.1]);
    // a patch she does not need
    head(INK, box(0.56, 0.56, 0.12), [-0.52, 4.46, 1.42], [0, -0.32, 0]);
    rod(head, INK, [-0.75, 4.7, 1.36], [-1.35, 5.3, 0.6], 0.06, 0.06, 4); rod(head, INK, [-0.3, 4.72, 1.46], [0.75, 5.35, 1.3], 0.06, 0.06, 4);
    const torso = g('Torso', [0, 1.5, 0]);
    both((s) => {
      torso(NAVY, box(0.85, 2.5, 0.22), [0.52 * s, 1.75, -1.1], [0.2, 0, 0.1 * s]);
      torso(NAVY, box(0.4, 2.3, 1.5), [1.02 * s, 1.95, 0], [0, 0, 0.14 * s]);
      torso(G, box(0.12, 2.3, 0.14), [0.82 * s, 1.95, 0.82], [0, 0, 0.14 * s]);
      torso(G, bar(0.46, 0.52, 0.2, 9), [1.0 * s, 3.4, 0], [0, 0, -0.25 * s]);
      for (let i = 0; i < 3; i++) torso(G, cone(0.13, 0.36, 4), [1.35 * s, 3.1, -0.3 + i * 0.3], [PI, 0, 0]);
    });
    for (const [y, r] of [[3.25, 0.34], [2.9, 0.28], [2.55, 0.22]]) torso(CREAM, ball(r, 0), [0, y, 1.0], [y, 0, 0], [1.2, 0.8, 0.6]);
    torso(RED, band(1.0, 0.36, 0.14, 9), [0, 2.0, 0]);
    // the ship's wheel on her back
    const w = g('Wheel', [0, 2.9, -1.5]), C = [0, 2.9, -1.5];
    w(WOOD, hoop(1.15, 0.17, 14), C); w(G, hoop(0.85, 0.07, 14), C);
    w(G, bar(0.3, 0.3, 0.4, 8), C, [PI / 2, 0, 0]);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * PI, p = (r) => [Math.sin(a) * r, 2.9 + Math.cos(a) * r, -1.5]; rod(w, WOOD, p(0.2), p(1.75), 0.1, 0.13); w(G, ball(0.17, 0), p(1.78)); }
    // a brass blunderbuss in one hand, a hook over the other
    const l = g('ArmL', [0.95, 3.05, 0]);
    rod(l, WOOD, grip(-0.7), grip(0.7), 0.22, 0.2);
    rod(l, 'c9a24a', grip(0.5), grip(2.0), 0.18, 0.2); rod(l, G, grip(1.9), grip(2.7), 0.24, 0.55, 9);
    l(INK, bar(0.42, 0.42, 0.1, 9), grip(2.72), GRIP);
    l('c3cdd8', cog(0.3, 0.16, 7), grip(0.75, 0.22), [0, 0, PI / 2]);
    const r = g('ArmR', [-0.95, 3.05, 0]);
    r(G, bar(0.5, 0.44, 0.4, 8), [-1.4, 2.0, 0.35], [-0.5, 0, -0.3]);
    const hook = [[-1.45, 1.7, 0.6], [-1.5, 1.3, 1.0], [-1.5, 1.35, 1.5], [-1.5, 1.8, 1.65], [-1.5, 2.1, 1.45]];
    for (let i = 0; i < 4; i++) rod(r, 'dfe6ee', hook[i], hook[i + 1], 0.16 - i * 0.03, 0.13 - i * 0.03);

    // Bolt the first mate: a bandana, a patch, a peg leg and a parrot
    const b = build(`${CAPTAIN}_bolt`, 'gear', 0), bh = b('Head', [0, 1.95, 1.0]);
    bh(RED, ball(0.7, 1), [0, 2.62, 1.0], [0, 0, 0], [1, 0.62, 0.95]);
    for (const [x, z] of [[-0.35, 1.45], [0.1, 1.55], [0.4, 1.35]]) bh(CREAM, ball(0.1, 0), [x, 2.95, z - 0.35]);
    bh(RED, ball(0.24, 0), [0.6, 2.6, 0.5]); rod(bh, RED, [0.6, 2.6, 0.5], [1.05, 2.2, 0.15], 0.14, 0.24, 4); rod(bh, RED, [0.6, 2.6, 0.5], [0.85, 2.0, 0.3], 0.12, 0.2, 4);
    bh(G, hoop(0.17, 0.05, 7), [-0.68, 2.05, 1.05], [0, PI / 2, 0]);
    const bt = b('Torso', [0, 1.35, 0]);
    bt(NAVY, box(1.4, 0.5, 1.5), [0, 1.85, -0.15]);
    both((s) => { bt(NAVY, box(0.14, 1.0, 1.5), [0.76 * s, 1.4, -0.15], [0, 0, 0.1 * s]); bt(G, box(0.16, 0.14, 1.54), [0.82 * s, 0.95, -0.15], [0, 0, 0.1 * s]); });
    // the parrot rides on his rump
    const P = [0.1, 2.55, -0.75];
    bt('3fbf5a', ball(0.36, 1), P, [0.3, 0, 0], [0.85, 1.25, 0.9]);
    bt('3fbf5a', ball(0.29, 1), [0.1, 3.05, -0.6]); bt(G, cone(0.14, 0.32, 4), [0.1, 3.0, -0.28], [PI / 2 + 0.4, 0, 0]);
    both((s) => { bt('2f7dd0', sheet([[0, 0.3], [0.22, 0], [0.05, -0.6], [-0.2, -0.1]], 0.1), [0.1 + 0.34 * s, 2.6, -0.8], [0.4, PI / 2, 0]); bt(INK, ball(0.06, 0), [0.1 + 0.24 * s, 3.12, -0.45]); });
    rod(bt, RED, [0.1, 2.3, -0.95], [0.1, 1.95, -1.6], 0.15, 0.06, 4);
    const leg = b('LegR', [-0.46, 0.92, -0.52]);
    leg(WOOD, bar(0.3, 0.34, 0.5, 7), [-0.46, 0.55, -0.48]); leg(G, band(0.28, 0.16, 0.1, 7), [-0.46, 0.8, -0.48]);
  }
}
