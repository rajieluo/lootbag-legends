// Tilly's third set: the Iron Cavalier and Polar Expedition costumes (Bolt as warhorse and sled dog), lightning coils
// for her back, and a copper fox.
import { PI, box, ball, bar, cone, band, hoop, cog, both, sheet, rod, aim, mix, plus, minus, GOLD, BRONZE, INK } from '../model-kit.mjs';

const KNIGHT = 'skin_tilly_cavalier', POLAR = 'skin_tilly_polar', COILS = 'back_tilly_coils', FOX = 'pet_tilly_copperfox', X = '000000_x';

export const catalog = [
  { id: KNIGHT, type: 'skin', champion: 'tilly', kit: true, name: 'Iron Cavalier', blurb: 'She forged the armour, the lance and the horse. The horse still chases sticks.', price: 700 },
  { id: POLAR, type: 'skin', champion: 'tilly', kit: true, name: 'Polar Expedition', blurb: 'Nine hundred miles of ice, one flask of cocoa, and a sled dog who cannot freeze.', price: 700 },
  { id: COILS, type: 'back', champion: 'tilly', name: 'Lightning Coils', blurb: 'Perfectly safe from the front. She has only ever tested the front.', price: 300 },
  { id: FOX, type: 'pet', champion: 'tilly', name: 'Copper Fox', blurb: 'Quicker than Bolt, cleverer than Bolt, and knows it. Takes his place, and his treats.', price: 400 },
];

const BARE = { '9aa7b4': X, 'c3cdd8': X, 'ef4444': X, 'facc15': X, '5ec8d8': X, 'b8862e': X, '7c5a1e': X };
export const skins = {
  [KNIGHT]: { ...BARE, '3d4a63': '5b6880', '5e3416': '8d9bb0_m', 'd4a64a': 'ffd05a_m', '2f7d5b': 'c9d3e0_m', '1f5a41': 'ffd05a_m', '9a5b2c': '2450b8', 'fcd34d': 'ffd05a_m', 'e0763b': X, 'b94d1d': X },
  [`${KNIGHT}_bolt`]: { 'd4a64a': 'c9d3e0_m', 'b8862e': '8d9bb0_m', '7c5a1e': '4a5670', 'fcd34d': 'ffd05a', '2a1a08': '1c2436', 'e0655a': 'e0655a' },
  [POLAR]: { ...BARE, '3d4a63': '3b4a6b', '5e3416': '5a3a26', 'd4a64a': 'fff6e6', '2f7d5b': 'd8402f', '1f5a41': 'fff6e6', '9a5b2c': 'c23425', 'fcd34d': 'ffc83a', 'e0763b': X, 'b94d1d': X },
  [`${POLAR}_bolt`]: { 'd4a64a': 'eef3f8', 'b8862e': '6b7a90', '7c5a1e': '46546a', 'fcd34d': '5ad0ff', '2a1a08': '1c2436', 'e0655a': 'ff8a8a' },
};

const TOP = (s) => [1.15 * s, 6.6, -1.75];
export const motion = {
  [COILS]: [
    { group: 'ArcA', into: 'Torso', steps: [{ k: 'swing', at: [0, 6.6, -1.75], axis: [1, 0, 0], amp: 40, rate: 2.7 }] },
    { group: 'ArcB', into: 'Torso', steps: [{ k: 'swing', at: [0, 6.6, -1.75], axis: [1, 0, 0], amp: 55, rate: 3.9, phase: 0.4 }] },
  ],
};
const GRIP = [0.35, 0, -0.1];
const grip = (t, dx = 0, dy = 0, dz = 0) => [1.42 + 0.1 * t + dx, 1.85 + 0.935 * t + dy, 0.42 + 0.341 * t + dz];
const LEGS = [['ArmL', 0.46, 0.5], ['ArmR', -0.46, 0.5], ['LegL', 0.46, -0.52], ['LegR', -0.46, -0.52]];

export function models(build) {
  // ================================================================ Iron Cavalier
  {
    const IRON = 'c9d3e0', DARK = '8d9bb0', BLUE = '2450b8', BLUE_DARK = '17357f', G = 'ffd05a';
    const g = build(KNIGHT, 'gear', 0);
    const head = g('Head', [0, 3.35, 0]);
    // a helmet open at the face, its visor up, a long blue plume
    head(IRON, ball(1.78, 1), [0, 5.0, -0.42], [0, 0, 0], [1, 1, 1]);
    head(DARK, band(1.6, 0.34, 0.2, 14), [0, 5.45, -0.32], [0.12, 0, 0]);
    head(IRON, box(2.3, 0.75, 0.7), [0, 6.1, 1.0], [-0.55, 0, 0]);
    for (const x of [-0.7, -0.35, 0, 0.35, 0.7]) head('1c2436', box(0.14, 0.42, 0.1), [x, 6.32, 1.32], [-0.55, 0, 0]);
    head(G, box(0.26, 1.0, 2.5), [0, 6.65, -0.5], [0.1, 0, 0]);
    both((s) => { head(IRON, box(0.4, 1.4, 1.0), [1.52 * s, 4.2, 0.2], [0, 0, -0.06 * s]); head(G, cog(0.42, 0.2, 7), [1.75 * s, 5.35, 0.1], [0, 0, PI / 2]); });
    for (const [y, z, r] of [[7.5, 0.1, 0.42], [7.75, -0.65, 0.56], [7.55, -1.5, 0.6], [6.9, -2.2, 0.56], [6.1, -2.6, 0.46], [5.35, -2.7, 0.34]]) head(z % 2 ? '3f74e8' : BLUE, ball(r, 0), [0, y, z], [z, 0, 0], [0.75, 1, 1.1]);
    const torso = g('Torso', [0, 1.5, 0]);
    both((s) => {
      torso(IRON, ball(0.72, 1), [1.15 * s, 3.4, 0], [0, 0, -0.35 * s], [1.05, 0.7, 1.1]);
      torso(G, band(0.6, 0.16, 0.14, 9), [1.28 * s, 3.22, 0], [0, 0, -0.45 * s]);
      torso(BLUE, box(0.72, 1.7, 0.16), [0.45 * s, 1.75, -1.15], [0.2, 0, 0.1 * s]);
    });
    torso(BLUE, box(1.6, 1.7, 0.18), [0, 2.75, -1.05], [0.08, 0, 0]);
    torso(G, cog(0.42, 0.14, 8), [0, 2.75, 0.98], [PI / 2 - 0.1, 0, 0]);
    // a lance with a drill for a point, and a cog of a shield
    const l = g('ArmL', [0.95, 3.05, 0]);
    rod(l, BLUE, grip(-1.1), grip(1.2), 0.14);
    l(G, bar(0.2, 0.62, 0.55, 9), grip(0.75), GRIP);
    for (let i = 0; i < 5; i++) l(i % 2 ? DARK : IRON, bar(0.44 - i * 0.085, 0.5 - i * 0.085, 0.62, 5), grip(1.5 + i * 0.58), [0.35, i * 0.5, -0.1]);
    l(IRON, cone(0.12, 0.5, 5), grip(4.35), GRIP);
    const r = g('ArmR', [-0.95, 3.05, 0]), S = [-1.75, 2.05, 0.75], F = [PI / 2 - 0.1, 0, 0.35];
    r(IRON, cog(1.1, 0.22, 10, 0), S, F);
    r(BLUE, bar(0.78, 0.78, 0.3, 10), S, F);
    r(G, bar(0.28, 0.28, 0.42, 8), S, F);
    both((s) => { const leg = g(s > 0 ? 'LegL' : 'LegR', [0.52 * s, 1.5, 0]); leg(IRON, ball(0.3, 0), [0.52 * s, 1.15, 0.34]); });

    // Bolt the warhorse: armour on his face, a drill for a horn, a mane, blue cloth to his knees
    const b = build(`${KNIGHT}_bolt`, 'gear', 0), bh = b('Head', [0, 1.95, 1.0]);
    bh(IRON, box(0.7, 0.2, 1.0), [0, 2.78, 1.55], [0.25, 0, 0]);
    for (let i = 0; i < 4; i++) bh(i % 2 ? 'e09a2a' : G, bar(0.17 - i * 0.045, 0.21 - i * 0.045, 0.36, 5), [0, 3.1 + i * 0.3, 1.62 + i * 0.14], [0.42, i * 0.5, 0]);
    for (const [y, z] of [[3.3, 0.95], [3.05, 0.5], [2.6, 0.22]]) bh(BLUE, ball(0.36, 0), [0, y, z], [0, 0, 0], [0.55, 1.1, 1]);
    const bt = b('Torso', [0, 1.35, 0]);
    both((s) => {
      bt(BLUE, box(0.12, 1.25, 1.7), [0.82 * s, 1.25, -0.1], [0, 0, 0.12 * s]);
      bt(G, box(0.14, 0.16, 1.74), [0.9 * s, 0.7, -0.1], [0, 0, 0.12 * s]);
      bt(G, cog(0.34, 0.14, 8), [0.88 * s, 1.35, -0.1], [0, 0, PI / 2 + 0.12 * s]);
    });
    bt(BLUE_DARK, box(1.5, 0.14, 1.7), [0, 2.02, -0.1]);
    for (const [name, x, z] of LEGS) b(name, [x, 0.92, z])(G, band(0.2, 0.14, 0.12, 6), [x, 0.4, z + 0.08]);
  }

  // ================================================================ Polar Expedition
  {
    const RED = 'd8402f', RED_DARK = 'a82a20', FUR = 'fff6e6', FUR_DARK = 'e2d2b8', TAN = '9a6a3c', ICE = 'bfe8ff', YEL = 'ffc83a';
    const g = build(POLAR, 'gear', 0);
    const head = g('Head', [0, 3.35, 0]);
    // a big hood with a ring of fur round her face
    head(RED, ball(1.85, 1), [0, 4.95, -0.62]);
    head(RED_DARK, cone(0.6, 1.0, 6), [0, 6.6, -1.35], [-0.8, 0, 0]);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI; head(i % 2 ? FUR : FUR_DARK, ball(0.46, 0), [Math.sin(a) * 1.6, 4.72 + Math.cos(a) * 1.5, 0.62 - Math.cos(a) * 0.25], [i, i, 0]); }
    // snow goggles pushed up on it
    head(RED, box(1.7, 0.5, 0.5), [0, 5.88, 1.28], [-0.6, 0, 0]);
    both((s) => { head('5a3a26', bar(0.5, 0.5, 0.3, 8), [0.52 * s, 6.5, 0.72], [PI / 2 - 0.9, 0, 0]); head(ICE, bar(0.36, 0.36, 0.36, 8), [0.52 * s, 6.53, 0.75], [PI / 2 - 0.9, 0, 0]); });
    const torso = g('Torso', [0, 1.5, 0]);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; torso(i % 2 ? FUR : FUR_DARK, ball(0.34, 0), [Math.sin(a) * 1.05, 1.3, Math.cos(a) * 1.05], [i, 0, 0]); }
    for (const y of [2.2, 2.7]) torso(YEL, box(0.7, 0.13, 0.14), [0, y, 1.0]);
    // a pack with a bedroll, a lantern, and skis standing up out of it
    torso(TAN, box(1.7, 1.8, 0.9), [0, 2.7, -1.4]);
    torso('4f7fb8', bar(0.38, 0.38, 2.2, 8), [0, 3.85, -1.45], [0, 0, PI / 2]);
    both((s) => {
      torso(FUR, bar(0.4, 0.4, 0.14, 8), [0.6 * s, 3.85, -1.45], [0, 0, PI / 2]);
      rod(torso, s > 0 ? YEL : '3fa0d8', [1.0 * s, 1.0, -1.75], [1.75 * s, 7.3, -2.1], 0.2, 0.2, 4);
      rod(torso, s > 0 ? YEL : '3fa0d8', [1.75 * s, 7.3, -2.1], [1.85 * s, 7.8, -1.6], 0.2, 0.08, 4);
    });
    torso(YEL, ball(0.26, 0), [-1.15, 2.1, -1.5], [0, 0, 0], 1, true);
    torso(INK, band(0.2, 0.1, 0.12, 6), [-1.15, 2.4, -1.5]);
    const l = g('ArmL', [0.95, 3.05, 0]);
    rod(l, TAN, grip(-0.9), grip(2.1), 0.11);
    l('9fb4c8', box(0.2, 0.26, 0.26), grip(2.1), GRIP);
    l('cfe0ee', sheet([[-0.9, -0.35], [0, 0.18], [0.75, 0.1], [0.75, -0.1], [0, -0.14]], 0.14), grip(2.15), [0.35, PI / 2, 0]);
    both((s) => {
      g(s > 0 ? 'LegL' : 'LegR', [0.52 * s, 1.5, 0])(FUR, bar(0.52, 0.52, 0.3, 8), [0.52 * s, 0.78, 0]);
      if (s < 0) g('ArmR', [-0.95, 3.05, 0])(FUR, ball(0.44, 0), [-1.36, 2.15, 0.25], [0, 0, 0], [1, 0.6, 1]);
    });

    // Bolt the sled dog: a grey mask, a ruff, a curled tail, saddlebags and little red boots
    const b = build(`${POLAR}_bolt`, 'gear', 0), bh = b('Head', [0, 1.95, 1.0]);
    bh('6b7a90', ball(0.66, 1), [0, 2.55, 1.08], [0, 0, 0], [1, 0.72, 0.85]);
    both((s) => bh('eef3f8', ball(0.17, 0), [0.24 * s, 2.86, 1.62]));
    const bt = b('Torso', [0, 1.35, 0]);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI; bt(i % 2 ? 'ffffff' : 'd5dfea', ball(0.4, 0), [Math.sin(a) * 0.62, 1.72 + Math.cos(a) * 0.5, 0.72], [i, 0, 0]); }
    bt(RED, band(0.68, 0.24, 0.12, 9), [0, 1.42, -0.25], [PI / 2, 0, 0]);
    both((s) => { bt(TAN, box(0.42, 0.75, 0.9), [0.92 * s, 1.35, -0.2]); bt('7a4f2a', box(0.46, 0.22, 0.94), [0.92 * s, 1.68, -0.2]); bt(YEL, box(0.1, 0.18, 0.18), [1.15 * s, 1.5, -0.2]); });
    for (const [name, x, z] of LEGS) b(name, [x, 0.92, z])(RED, box(0.46, 0.36, 0.62), [x, 0.2, z + 0.08]);
    const t = b('Tail', [0, 1.75, -1.0]);
    for (const [y, z, r] of [[1.95, -1.25, 0.3], [2.4, -1.45, 0.38], [2.85, -1.3, 0.38], [3.0, -0.9, 0.28]]) t(y > 2.6 ? 'ffffff' : '8a98ac', ball(r, 0), [0, y, z]);
  }

  // ================================================================ Lightning Coils
  {
    const COPPER = 'd0703a', COPPER_DARK = '9a4a22', DARK = '3a3f52', ARC = '8fe8ff', STEEL = 'c3cdd8';
    const g = build(COILS, 'gear', 0), torso = g('Torso', [0, 1.5, 0]);
    torso(DARK, box(2.5, 1.0, 0.7), [0, 2.7, -1.45]);
    torso('5e3416', box(1.5, 0.4, 0.9), [0, 3.1, -1.1]);
    torso(ARC, bar(0.3, 0.3, 0.14, 8), [0, 2.7, -1.84], [PI / 2, 0, 0], 1, true);
    torso(GOLD, band(0.3, 0.14, 0.14, 8), [0, 2.7, -1.84], [PI / 2, 0, 0]);
    both((s) => {
      const [x, y, z] = TOP(s);
      torso(DARK, bar(0.5, 0.6, 0.4, 8), [x, 3.3, z]);
      for (let i = 0; i < 9; i++) torso(i % 2 ? COPPER : COPPER_DARK, bar(0.42, 0.42, 0.28, 9), [x, 3.6 + i * 0.28, z]);
      torso(STEEL, hoop(0.62, 0.26, 12), [x, y - 0.35, z], [PI / 2, 0, 0]);
      torso(STEEL, ball(0.36, 1), [x, y, z]);
      torso(ARC, ball(0.2, 0), [x, y + 0.38, z], [0, 0, 0], 1, true);
      // sparks off the outside
      for (const [dx, dy, dz] of [[0.95, 0.7, 0.3], [1.05, -0.1, -0.5], [0.4, 1.15, -0.4]]) {
        const a = [x + 0.45 * s, y - 0.2, z], e = [x + dx * s, y + dy, z + dz], m = plus(mix(a, e, 0.5), [0, 0.22, 0.12]);
        rod(torso, ARC, a, m, 0.07, 0.06, 4, true); rod(torso, ARC, m, e, 0.06, 0.02, 4, true);
      }
    });
    // two arcs that jump the gap
    for (const [name, up, hex] of [['ArcA', 0.55, ARC], ['ArcB', 0.95, 'ffffff']]) {
      const arc = g(name, [0, 6.6, -1.75]), p = [];
      for (let i = 0; i <= 8; i++) p.push([-1.15 + (i / 8) * 2.3, 6.65 + Math.sin((i / 8) * PI) * up + (i % 2 && i < 8 ? 0.2 : -0.12) * (i ? 1 : 0), -1.75]);
      for (let i = 0; i < 8; i++) rod(arc, hex, p[i], p[i + 1], 0.08, 0.08, 4, true);
    }
  }

  // ================================================================ Copper Fox, with Bolt's group names
  {
    const C = 'e07a35', C_DARK = 'a84a1e', CREAM = 'fff0d8', SOCK = '3b2a2e', EYE = '7dffb0';
    const g = build(FOX, 'prop', 1.2);
    const face = (add, o) => {
      const p = (x, y, z) => plus(o, [x, y, z]);
      add(C, ball(0.62, 1), p(0, 0.38, 0.25), [0, 0, 0], [1.1, 0.85, 0.95]);
      rod(add, C, p(0, 0.28, 0.6), p(0, 0.2, 1.42), 0.36, 0.13, 6);
      add(INK, ball(0.13, 0), p(0, 0.24, 1.46));
      both((s) => {
        add(CREAM, ball(0.36, 0), p(0.4 * s, 0.14, 0.52), [0, 0.4 * s, 0], [0.8, 0.75, 1]);
        add(EYE, box(0.2, 0.17, 0.08), p(0.3 * s, 0.5, 0.8), [-0.2, 0.35 * s, 0.35 * s], 1, true);
        // tall ears, dark at the tip
        add(C, cone(0.34, 1.0, 4), p(0.42 * s, 1.18, 0.08), [-0.1, PI / 4, -0.22 * s], [1, 1, 0.6]);
        add(SOCK, cone(0.17, 0.46, 4), p(0.47 * s, 1.48, 0.07), [-0.1, PI / 4, -0.22 * s], [1.1, 1, 0.75]);
        add(CREAM, cone(0.18, 0.55, 4), p(0.4 * s, 1.05, 0.22), [-0.1, PI / 4, -0.22 * s], [1, 1, 0.5]);
      });
    };
    const brush = (add, pts) => pts.forEach(([x, y, z, r], i) => add(i > 3 ? CREAM : i % 2 ? C : C_DARK, ball(r, 1), [x, y, z], [i, 0, 0]));
    const T = [0, 1.35, 0], torso = g('Torso', T);
    torso(C, bar(0.52, 0.46, 1.6, 9), [0, 1.4, -0.05], [PI / 2, 0, 0]);
    torso(C, ball(0.58, 1), [0, 1.45, 0.55]);
    torso(CREAM, ball(0.46, 0), [0, 1.3, 0.82], [0, 0, 0], [0.9, 1.15, 0.8]);
    torso(C_DARK, ball(0.5, 1), [0, 1.42, -0.75]);
    both((s) => torso(GOLD, cog(0.36, 0.12, 7), [0.5 * s, 1.45, -0.1], [0, 0, PI / 2]));
    rod(torso, C, [0, 1.6, 0.7], [0, 2.1, 0.95], 0.34, 0.3);
    g('Tint', T)('ffffff', band(0.36, 0.2, 0.1, 8), [0, 1.85, 0.86], [0.6, 0, 0]);
    const H = [0, 1.95, 1.0]; face(g('Head', H), H);
    const jaw = g('Jaw', [0, 2.05, 1.5]);
    jaw(CREAM, box(0.26, 0.12, 0.7), [0, 1.98, 1.85]);
    jaw('e0655a', box(0.16, 0.07, 0.55), [0, 2.06, 1.85]);
    const leg = (add, x, y, z) => { add(C, bar(0.15, 0.12, 0.5, 6), [x, y - 0.18, z]); add(SOCK, bar(0.13, 0.12, 0.42, 6), [x, y - 0.58, z]); add(SOCK, box(0.26, 0.18, 0.4), [x, y - 0.82, z + 0.08]); add(GOLD, bar(0.17, 0.17, 0.3, 7), [x, y, z], [0, 0, PI / 2]); };
    for (const [name, x, z] of [['ArmL', 0.36, 0.55], ['ArmR', -0.36, 0.55], ['LegL', 0.36, -0.65], ['LegR', -0.36, -0.65]]) leg(g(name, [x, 0.92, z]), x, 0.92, z);
    // a brush of a tail bigger than the rest of it
    brush(g('Tail', [0, 1.75, -1.0]), [[0, 1.6, -1.15, 0.26], [0, 1.75, -1.6, 0.42], [0, 2.1, -2.05, 0.55], [0, 2.6, -2.3, 0.58], [0, 3.1, -2.3, 0.48], [0, 3.5, -2.1, 0.3]]);
    const K = [0, 2.0, -0.12];
    const key = (add, o) => { add(BRONZE, bar(0.11, 0.11, 0.7, 6), plus(o, [0, 0.2, 0])); both((s) => add(GOLD, hoop(0.36, 0.13, 8), plus(o, [0.42 * s, 0.85, 0]))); add(GOLD, box(0.28, 0.28, 0.24), plus(o, [0, 0.75, 0])); };
    key(g('Key', K), K);

    // what Overwind leaves of it, one for each of Bolt's loose parts
    const part = (name) => build(`${FOX}_${name}`, 'prop', 0)('Body', [0, 0, 0]);
    face(part('Part_Head'), [0, 0.35, -0.4]);
    leg(part('Part_Leg'), 0, 1.0, 0);
    brush(part('Part_Spring'), [[-0.9, 0.25, 0, 0.24], [-0.55, 0.36, 0.2, 0.38], [0, 0.46, 0.25, 0.5], [0.5, 0.46, 0.05, 0.5], [0.95, 0.4, -0.25, 0.4], [1.25, 0.3, -0.5, 0.26]]);
    const c = part('Part_Cog');
    c(C, bar(0.55, 0.5, 1.3, 9), [0, 0.5, 0], [PI / 2, 0, 0.3]);
    c(CREAM, ball(0.42, 0), [0, 0.5, 0.68]);
    c(GOLD, cog(0.5, 0.16, 7), [0.75, 0.3, 0.2], [0.3, 0, -0.4]);
    key(part('Part_Key'), [0, 0.2, 0]);
  }
}
