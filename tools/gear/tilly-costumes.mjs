// Two costume skins for Tilly, each with Bolt dressed to match.
//   Moonshot:    an astronaut tinker with a flag and a caught star; Bolt is a little rover on wheels with solar panels.
//   Green Thumb: a gardener with a giant sunflower; Bolt is a topiary dog with flowerpot feet. Two versions to choose
//                from, alike but for the head: A wears a headscarf tied at the front, B a small straw hat with her bun through it.
import { PI, box, ball, bar, cone, band, hoop, cog, both } from '../model-kit.mjs';

const X = '000000_x';

const GREEN_BLURB = 'Everything she plants comes up with teeth. Bolt now runs on sunlight.';

export const catalog = [
  { id: 'skin_tilly_moonshot', type: 'skin', champion: 'tilly', kit: true, fx: 'sparkles', name: 'Moonshot', blurb: 'She went up to tighten one bolt on the moon. Bolt went up to chase it.', price: 700 },
  { id: 'skin_tilly_greenthumb', type: 'skin', champion: 'tilly', kit: true, fx: 'petals', name: 'Green Thumb', blurb: GREEN_BLURB, price: 700 },
];

const GREEN = {
  '3d4a63': '2f5d95', '5e3416': 'f2c230', 'd4a64a': X, '2f7d5b': 'f5efe0', '1f5a41': 'e879a6', '9a5b2c': '4f86c6', 'fcd34d': 'e879a6',
  '9aa7b4': X, 'facc15': 'f5efe0', 'b8862e': X, '7c5a1e': X, 'e0763a': X, 'b94d1c': X, '5ec8d8': X, 'c3cdd8': X, 'ef4444': X,
};
const GREEN_BOLT = { 'd4a64a': '4c9a3f', 'b8862e': '2f7a36', '7c5a1e': '7a4a22', '2a1a08': '3a2410' };

export const skins = {
  // white suit, orange trim, slate boots, gloves and harness; hair, goggles, apron, tools and cogs all go
  skin_tilly_moonshot: {
    '3d4a63': 'e2e8f0', '5e3416': '475569', 'd4a64a': X, '2f7d5b': 'f1f5f9', '1f5a41': 'f97316', '9a5b2c': X, 'fcd34d': 'f97316',
    '9aa7b4': X, 'facc15': X, 'b8862e': X, '7c5a1e': X, 'e0763a': X, 'b94d1c': X, '5ec8d8': X, 'c3cdd8': X, 'ef4444': X,
  },
  skin_tilly_moonshot_bolt: { 'd4a64a': 'f1f5f9', 'b8862e': 'cbd5e1', '7c5a1e': '475569', 'fcd34d': 'f97316', '2a1a08': '1e293b' },
  // cream shirt, denim apron, yellow wellies and gloves
  skin_tilly_greenthumb: GREEN,
  skin_tilly_greenthumb_bolt: GREEN_BOLT,
};

// her own hair colours, a shade off so no colour map touches them
const HAIR = 'e0773b', HAIR_DARK = 'b94e1d';
function fringe(head) {
  for (const [x, w, y, r] of [[-0.92, 0.52, 5.02, 0.25], [-0.42, 0.56, 5.12, -0.12], [0.12, 0.6, 5.1, 0.14], [0.66, 0.56, 5.08, -0.2], [1.04, 0.44, 4.98, -0.3]]) head(x > 0 ? HAIR_DARK : HAIR, box(w, 0.52, 0.3), [x, y, 1.32 - Math.abs(x) * 0.32], [-0.2, x * 0.4, r]);
}
/** Her hair as it comes, bun and all, with a band of hair over the old goggle strap so that nothing of it shows. */
function hair(head) {
  head(HAIR, ball(1.62), [0, 4.78, -0.42], [0.2, 0.3, 0], [1, 0.96, 0.98]);
  head(HAIR_DARK, box(1.9, 0.8, 0.5), [0, 3.85, -1.4], [0.25, 0, 0]);
  fringe(head);
  both((s) => head(HAIR, box(0.34, 1.15, 0.62), [1.36 * s, 4.4, 0.36], [0, 0, 0.08 * s]));
  head(HAIR, ball(0.86), [0.78, 6.3, -0.72]);
  head(HAIR, band(1.34, 0.44, 0.22, 12), [0, 5.4, -0.36], [0.16, 0, 0]);
}
// along her left hand's grip, as the wrench lay: a point `t` up from the hand
const GRIP = [0.35, 0, -0.1];
const grip = (t, dx = 0, dy = 0, dz = 0) => [1.42 + 0.1 * t + dx, 1.85 + 0.935 * t + dy, 0.42 + 0.341 * t + dz];

const STRAW = 'e8c872', STRAW_DARK = 'c9a24a', PINK = 'e879a6', RED = 'e0203a', ROSE = 'ff8aa0', LEAF = '4c9a3f', LEAF_LIGHT = '7cc24a', PETAL = 'facc15', SEED = '6b3f1a', POT = 'c2673a', POT_DARK = '9a4a26', TIN = '9fb4c4';
const SCARF = '2fa36b', SCARF_DARK = '1f7d50', DOT = 'fdfdfd';
// Green Thumb's head. It keeps her own hair and bun; the bow sits where the goggles were.
const heads = {
  // A: a gardener's headscarf tied in a bow at the front, one big poppy tucked in by the bun
  scarf(head) {
    hair(head);
    head(SCARF, band(1.36, 0.62, 0.3, 12), [0, 5.46, -0.36], [0.16, 0, 0]);
    both((s) => {
      head(SCARF, box(0.95, 0.62, 0.5), [0.62 * s, 5.84, 1.2], [-0.45, 0, 0.42 * s]);
      head(SCARF_DARK, box(0.3, 0.5, 0.3), [1.12 * s, 6.14, 1.02], [-0.45, 0, 0.42 * s]);
      for (const a of [0.9, 1.75, 2.6]) head(DOT, box(0.2, 0.2, 0.08), [Math.sin(a) * 1.66 * s, 5.47 - Math.cos(a) * 0.26, -0.36 + Math.cos(a) * 1.66], [0.16, a * s, 0]);
    });
    head(SCARF_DARK, box(0.46, 0.5, 0.46), [0, 5.72, 1.36], [-0.45, 0, 0]);
    head(RED, cog(0.7, 0.2, 6, 0), [-0.62, 6.26, 0.05], [0.5, 0, 0.3]);
    head(PETAL, ball(0.28, 0), [-0.67, 6.42, 0.13]);
    head(LEAF_LIGHT, box(0.75, 0.1, 0.4), [-1.2, 6.02, -0.5], [0.2, 0.6, 0.6]);
  },
};

export function models(build) {
  // ================================================================ Moonshot
  {
    const WHITE = 'f1f5f9', SHADE = 'cbd5e1', SLATE = '475569', ORANGE = 'f97316', VISOR = 'f5b82e', CYAN = '67e8f9', STAR = 'fde047';
    const g = build('skin_tilly_moonshot', 'gear', 0);
    const head = g('Head', [0, 3.35, 0]);
    // helmet shell open at the face, an orange rim round the opening, a gold visor pushed up
    head(WHITE, ball(1.75, 1), [0, 4.8, -0.6]);
    head(ORANGE, hoop(1.3, 0.17, 14), [0, 4.31, 0.46], [0.432, 0, 0]);
    head(VISOR, ball(1.05, 1), [0, 5.86, 1.08], [-0.5, 0, 0], [1, 0.36, 0.55]);
    fringe(head);
    both((s) => head(SLATE, bar(0.42, 0.42, 0.3, 8), [1.7 * s, 4.5, -0.3], [0, 0, PI / 2]));
    head(SHADE, bar(0.05, 0.05, 1.3, 6), [1.78, 5.3, -0.3]);
    head('ef4444', ball(0.17, 0), [1.78, 6.0, -0.3], [0, 0, 0], 1, true);

    const torso = g('Torso', [0, 1.5, 0]);
    // chest controls, a pouch on the belt, life support on her back
    torso(SLATE, box(0.95, 0.6, 0.25), [0, 2.75, 0.82]);
    torso(CYAN, box(0.18, 0.18, 0.08), [-0.27, 2.8, 0.96], [0, 0, 0], 1, true);
    torso(ORANGE, box(0.18, 0.18, 0.08), [0, 2.8, 0.96]);
    torso(STAR, box(0.18, 0.18, 0.08), [0.27, 2.8, 0.96]);
    torso(SHADE, box(1.0, 0.6, 0.4), [0, 1.55, 1.06], [-0.12, 0, 0]);
    torso(SHADE, box(1.5, 1.6, 0.75), [0, 2.55, -1.15]);
    both((s) => {
      torso(ORANGE, bar(0.26, 0.26, 1.4, 8), [0.45 * s, 2.6, -1.6]);
      torso(SLATE, ball(0.26, 0), [0.45 * s, 3.3, -1.6]);
    });
    torso(SLATE, bar(0.2, 0.32, 0.3, 8), [0, 1.72, -1.3]);
    torso(CYAN, bar(0.24, 0.24, 0.08, 8), [0, 1.55, -1.3], [0, 0, 0], 1, true);

    both((s) => {
      const arm = g(s > 0 ? 'ArmL' : 'ArmR', [0.95 * s, 3.05, 0]);
      arm(WHITE, bar(0.3, 0.3, 0.52, 6), [1.34 * s, 2.15, 0.22], [-0.5, 0, 0.3 * s]);
      if (s > 0) {
        // a flag to plant, with her cog on it
        arm(SHADE, bar(0.07, 0.07, 3.4, 6), grip(1.2), GRIP);
        arm(VISOR, ball(0.14, 0), grip(2.95));
        arm(ORANGE, box(1.2, 0.78, 0.07), grip(2.45, 0.64), GRIP);
        arm(WHITE, cog(0.27, 0.1, 8), grip(2.45, 0.64), [PI / 2 + 0.35, 0, 0]);
      } else {
        // a star she caught on the way up
        const at = [-1.5, 1.75, 0.92];
        arm(STAR, ball(0.34, 0), at, [0, 0, 0], 1, true);
        for (const [d, r] of [[[0, 1, 0], [0, 0, 0]], [[0, -1, 0], [PI, 0, 0]], [[0, 0, 1], [PI / 2, 0, 0]], [[0, 0, -1], [-PI / 2, 0, 0]], [[1, 0, 0], [0, 0, -PI / 2]], [[-1, 0, 0], [0, 0, PI / 2]]]) arm(STAR, cone(0.2, 0.5, 4), [at[0] + d[0] * 0.45, at[1] + d[1] * 0.45, at[2] + d[2] * 0.45], r, 1, true);
      }
      const leg = g(s > 0 ? 'LegL' : 'LegR', [0.52 * s, 1.5, 0]);
      leg(ORANGE, box(0.8, 0.14, 0.86), [0.52 * s, 0.72, 0]);
      leg(SLATE, box(0.5, 0.3, 0.2), [0.52 * s, 1.22, 0.3]);
    });

    // Bolt the rover: solar panels, wheels, an aerial
    const b = build('skin_tilly_moonshot_bolt', 'gear', 0);
    const bt = b('Torso', [0, 1.35, 0]);
    both((s) => {
      bt(SLATE, bar(0.07, 0.07, 0.6, 6), [0.85 * s, 1.62, -0.05], [0, 0, -1.0 * s]);
      bt('1e3a8a', box(1.25, 0.08, 1.0), [1.55 * s, 1.86, -0.05], [0, 0, 0.22 * s]);
      for (const k of [-0.3, 0.3]) bt('60a5fa', box(0.06, 0.1, 1.0), [(1.55 + k) * s, 1.86 + k * 0.22, -0.05], [0, 0, 0.22 * s]);
      bt('60a5fa', box(1.25, 0.1, 0.06), [1.55 * s, 1.86, -0.05], [0, 0, 0.22 * s]);
    });
    const bh = b('Head', [0, 1.95, 1.0]);
    bh(SHADE, bar(0.05, 0.05, 0.9, 6), [0, 3.38, 1.25]);
    bh('ef4444', ball(0.15, 0), [0, 3.88, 1.25], [0, 0, 0], 1, true);
    bh(VISOR, box(0.9, 0.16, 0.2), [0, 2.82, 1.72], [-0.5, 0, 0]);
    for (const [name, x, z] of [['ArmL', 0.46, 0.5], ['ArmR', -0.46, 0.5], ['LegL', 0.46, -0.52], ['LegR', -0.46, -0.52]]) {
      const l = b(name, [x, 0.92, z]), s = Math.sign(x);
      l('1e293b', bar(0.36, 0.36, 0.2, 8), [x + 0.26 * s, 0.36, z + 0.08], [0, 0, PI / 2]);
      l(ORANGE, bar(0.14, 0.14, 0.24, 6), [x + 0.26 * s, 0.36, z + 0.08], [0, 0, PI / 2]);
    }
  }

  // ================================================================ Green Thumb
  for (const [id, option] of [['skin_tilly_greenthumb', 'scarf']]) {
    const g = build(id, 'gear', 0);
    heads[option](g('Head', [0, 3.35, 0]));

    const torso = g('Torso', [0, 1.5, 0]);
    // a sunflower stitched on the bib, a wicker basket of tulips on her back
    torso(PETAL, cog(0.3, 0.1, 8, 0), [-0.22, 2.72, 0.98], [PI / 2 - 0.1, 0, 0]);
    torso(SEED, bar(0.14, 0.14, 0.14, 6), [-0.22, 2.72, 1.0], [PI / 2 - 0.1, 0, 0]);
    torso(STRAW_DARK, bar(0.78, 0.6, 1.15, 8), [0, 2.45, -1.5], [-0.12, 0, 0]);
    torso(STRAW, bar(0.86, 0.86, 0.16, 8), [0, 3.0, -1.57], [-0.12, 0, 0]);
    torso(STRAW, bar(0.74, 0.74, 0.14, 8), [0, 2.4, -1.5], [-0.12, 0, 0]);
    torso(SEED, bar(0.74, 0.74, 0.06, 8), [0, 3.08, -1.58], [-0.12, 0, 0]);
    for (const [x, z, h, hex] of [[-0.4, -1.55, 0.55, RED], [0.05, -1.85, 0.8, PETAL], [0.42, -1.5, 0.45, ROSE]]) {
      torso(LEAF, bar(0.06, 0.06, h, 5), [x, 3.1 + h / 2, z]);
      torso(LEAF_LIGHT, box(0.4, 0.06, 0.2), [x + 0.12, 3.2 + h * 0.3, z], [0, 0.6, 0.5]);
      torso(hex, ball(0.26, 0), [x, 3.2 + h, z], [0, 0, 0], [1, 1.25, 1]);
    }

    both((s) => {
      const arm = g(s > 0 ? 'ArmL' : 'ArmR', [0.95 * s, 3.05, 0]);
      if (s > 0) {
        // a sunflower as tall as she is: cog petals, of course
        arm(LEAF, bar(0.1, 0.1, 3.3, 6), grip(1.15), GRIP);
        arm(LEAF_LIGHT, box(0.7, 0.08, 0.34), grip(1.3, 0.34), [0.35, 0, 0.45]);
        arm(LEAF_LIGHT, box(0.6, 0.08, 0.3), grip(1.9, -0.3), [0.35, 0, -0.5]);
        arm(PETAL, cog(0.9, 0.14, 11, 0), grip(2.75, 0.14, 0.1, 0.12), [PI / 2 - 0.5, 0, 0]);
        arm(SEED, bar(0.5, 0.5, 0.26, 8), grip(2.75, 0.14, 0.14, 0.2), [PI / 2 - 0.5, 0, 0]);
      } else {
        // watering can
        arm(TIN, bar(0.42, 0.46, 0.7, 8), [-1.5, 1.45, 0.72]);
        arm(PINK, bar(0.48, 0.48, 0.14, 8), [-1.5, 1.5, 0.72]);
        arm(TIN, bar(0.07, 0.11, 0.9, 6), [-1.5, 1.68, 1.42], [1.0, 0, 0]);
        arm(TIN, bar(0.24, 0.1, 0.16, 8), [-1.5, 1.94, 1.82], [1.0, 0, 0]);
        arm(TIN, hoop(0.32, 0.06, 8), [-1.5, 1.9, 0.5], [0, PI / 2, 0]);
      }
      const leg = g(s > 0 ? 'LegL' : 'LegR', [0.52 * s, 1.5, 0]);
      leg('d9a514', box(0.8, 0.14, 0.86), [0.52 * s, 0.72, 0]);
    });

    // Bolt the topiary: clipped leaves, flowerpot feet, a flower growing on his key
    const b = build(id + '_bolt', 'gear', 0);
    const bt = b('Torso', [0, 1.35, 0]);
    bt(LEAF_LIGHT, ball(0.34, 0), [0.3, 1.98, 0.42]);
    bt(LEAF_LIGHT, ball(0.36, 0), [-0.28, 1.96, -0.5]);
    bt(LEAF_LIGHT, ball(0.26, 0), [0.4, 1.85, -0.45]);
    for (const [x, y, z, hex] of [[0.6, 1.82, 0.2, ROSE], [-0.58, 1.86, 0.1, RED], [-0.1, 2.12, 0.5, ROSE], [0.25, 2.08, -0.6, RED]]) bt(hex, ball(0.14, 0), [x, y, z]);
    const bh = b('Head', [0, 1.95, 1.0]);
    bh(LEAF_LIGHT, ball(0.3, 0), [-0.12, 2.92, 1.2]);
    bh(ROSE, cog(0.3, 0.08, 6, 0), [0.5, 2.62, 1.72], [PI / 2 - 0.5, 0, 0]);
    bh(PETAL, ball(0.12, 0), [0.5, 2.64, 1.76]);
    for (const [name, x, z] of [['ArmL', 0.46, 0.5], ['ArmR', -0.46, 0.5], ['LegL', 0.46, -0.52], ['LegR', -0.46, -0.52]]) {
      const l = b(name, [x, 0.92, z]);
      l(POT, bar(0.4, 0.3, 0.36, 8), [x, 0.2, z + 0.08]);
      l(POT_DARK, bar(0.45, 0.45, 0.12, 8), [x, 0.4, z + 0.08]);
    }
    const tail = b('Tail', [0, 1.75, -1.0]);
    tail(ROSE, cog(0.4, 0.08, 6, 0), [0, 2.4, -1.54], [-0.7, 0, 0]);
    const key = b('Key', [0, 2.0, -0.12]);
    key(LEAF, bar(0.07, 0.07, 0.6, 5), [0, 3.5, -0.12]);
    key(RED, cog(0.5, 0.1, 7, 0), [0, 3.82, -0.12]);
    key(PETAL, ball(0.2, 0), [0, 3.88, -0.12]);
    key(LEAF_LIGHT, box(0.5, 0.06, 0.22), [0.26, 3.4, -0.12], [0, 0, 0.4]);
  }
}
