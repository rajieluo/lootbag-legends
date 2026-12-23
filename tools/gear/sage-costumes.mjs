// Costume skins for Jinhou: a lantern-festival lion dancer and a snow monkey who never left the hot spring.
import { PI, box, ball, bar, cone, band, both } from '../model-kit.mjs';

const LION = 'skin_sage_lionnight', SOAK = 'skin_sage_hotspring';

export const catalog = [
  { id: LION, type: 'skin', champion: 'sage', name: 'Lantern Night Lion', blurb: 'A festival lion takes two dancers. He plucked a hair and hired the back half.', price: 700, kit: true, fx: 'sparkles' },
  { id: SOAK, type: 'skin', champion: 'sage', name: 'Hot Spring Macaque', blurb: 'Five hundred years under a mountain earns a long soak. He brought the tub along.', price: 700, kit: true, fx: 'bubbles' },
];

export const skins = {
  // navy jacket, lion-blue trousers and skirt, blue pole; the gold stays
  [LION]: {
    dc2626: '1d2a6b', '991b1b': '2563eb', ee9a3a: '2563eb', '3a1a06': '14204f', '2e1a14': '14141c', c81e1e: '2563eb', ef4444: 'ff5fa2_n',
  },
  // white winter fur, red face, no armour at all; the eyes are rebuilt shut in the kit
  [SOAK]: {
    c98a3c: 'e6e2da', a56a28: 'c2bbb0', f6d3ae: 'e9776c', f9e0c4: 'f3a092', '5b3416': '8a2f2a', '5b2410': '7a2420',
    fff7db: '000000_x', f59e0b: '000000_x', '3a1a06': '000000_x', '5e320f': 'f7f4ee', f3c9a0: 'e9877c',
    dc2626: 'f1eee8', '991b1b': 'd6d0c5', ee9a3a: '3aa6a0', '2e1a14': 'd9776c',
    fbbf24: '000000_x', d49a12: '000000_x', ef4444: '000000_x', c81e1e: 'a9c26a',
  },
};

const SX = 3.2, SY = 3.3, ALONG = [PI / 2, 0, 0];
const EAR = (s) => [1.35 * s, 7.3, -0.4];

export const motion = {
  [LION]: [1, -1].map((s) => ({ group: s > 0 ? 'EarL' : 'EarR', into: 'Head', steps: [{ k: 'swing', at: EAR(s), axis: [0, 0, 1], amp: 14, rate: 1.3, phase: s > 0 ? 0 : 0.35, bias: 0 }] })),
};

export function models(build) {
  // ================================================================ Lantern Night Lion
  {
    const g = build(LION, 'gear', 0);
    const BLUE = '2563eb', BLUE_DARK = '1a3fa8', WHITE = 'fdfaf0', GOLD = 'fbbf24', PINK = 'ff5fa2', INK = '14141c', LAMP = 'ff8a2a', LAMP_RIB = 'c7261a';

    // the lion's head, worn pushed up and back like a hood: its face looks up at the fight camera
    const C = [0, 6.95, -0.35], T = -0.5;
    const at = ([x, y, z]) => [C[0] + x, C[1] + y * Math.cos(T) - z * Math.sin(T), C[2] + y * Math.sin(T) + z * Math.cos(T)];
    const rot = (rx = 0, ry = 0, rz = 0) => [T + rx, ry, rz];
    const head = g('Head', [0, 3.6, 0]);
    head(WHITE, ball(1.5), at([0, -0.5, -0.05]), rot(), [1.24, 0.4, 1.1]); // the fringe round its rim
    head(BLUE, ball(1.45), at([0, 0, 0]), rot(), [1.15, 0.78, 1.0]);
    head(BLUE, box(1.9, 0.62, 1.2), at([0, -0.12, 1.3]), rot()); // upper jaw, a peak over his brow
    head(WHITE, box(2.06, 0.3, 1.3), at([0, -0.52, 1.3]), rot());
    for (const x of [-0.66, -0.22, 0.22, 0.66]) head(WHITE, cone(0.2, 0.42, 4), at([x, -0.82, 1.78]), rot(PI));
    head(PINK, ball(0.42, 0), at([0, 0.22, 1.82]), rot(), [1.2, 0.8, 1]);
    head(GOLD, cone(0.36, 1.0, 5), at([0, 1.42, 0.05]), rot());
    head(PINK, ball(0.3, 0), at([0, 1.02, 0.78]));
    both((s) => {
      head(WHITE, ball(0.52, 0), at([0.66 * s, 0.72, 0.72]));
      head(INK, ball(0.27, 0), at([0.66 * s, 0.98, 1.0]));
      head(WHITE, box(0.95, 0.26, 0.34), at([0.72 * s, 1.2, 0.42]), rot(0, 0, 0.3 * s));
      head(GOLD, ball(0.3, 0), at([1.05 * s, 0.1, 1.5]), rot(), [1, 1, 1.4]); // whisker bosses
    });
    head(BLUE_DARK, box(1.9, 1.3, 0.3), [0, 5.75, -1.72], [0.25, 0, 0]); // the cloth gathering at his nape
    // ears that flick
    both((s) => {
      const ear = g(s > 0 ? 'EarL' : 'EarR', EAR(s));
      ear(BLUE, box(0.3, 0.85, 0.8), at([1.72 * s, 0.75, -0.35]), rot(0, 0, -0.5 * s));
      ear(PINK, box(0.12, 0.55, 0.5), at([1.86 * s, 0.82, -0.35]), rot(0, 0, -0.5 * s));
    });

    // the lion's body cloth down his back, with fringed bands
    const torso = g('Torso', [0, 1.7, 0]);
    torso(BLUE, box(2.3, 2.7, 0.18), [0, 3.1, -1.5], [0.3, 0, 0]);
    for (const [y, z] of [[3.85, -1.36], [3.0, -1.63], [2.15, -1.9]]) torso(WHITE, box(2.44, 0.3, 0.22), [0, y, z], [0.3, 0, 0]);
    torso(GOLD, box(0.3, 2.74, 0.2), [0, 3.1, -1.52], [0.3, 0, 0]);
    torso(BLUE, cone(0.34, 0.8, 4), [0, 1.55, -2.1], [PI + 0.3, 0, 0]);
    // fringe on the skirt, frog buttons on the jacket
    torso(WHITE, band(1.26, 0.3, 0.16, 8), [0, 1.24, 0], [0, PI / 8, 0]);
    both((s) => torso(PINK, ball(0.26, 0), [1.2 * s, 3.92, 0.1]));

    // fringed trouser cuffs
    both((s) => g(s > 0 ? 'LegL' : 'LegR', [0.62 * s, 1.7, 0])(WHITE, bar(0.52, 0.52, 0.26, 6), [0.62 * s, 1.0, 0]));
    both((s) => g(s > 0 ? 'ArmL' : 'ArmR', [1.15 * s, 3.25, 0])(WHITE, bar(0.42, 0.42, 0.2, 6), [1.28 * s, 2.12, 0.04]));

    // the staff is a festival pole with a lit paper lantern at each end
    const staff = g('Staff', [0, 0, 0]);
    both((s) => {
      const z = 11.86 * s;
      staff(LAMP, ball(0.95), [SX, SY, z], [0, 0, 0], [1, 1, 1.2], true);
      for (const d of [-0.62, 0, 0.62]) staff(LAMP_RIB, bar(d ? 0.84 : 0.99, d ? 0.84 : 0.99, 0.1, 10), [SX, SY, z + d], ALONG);
      staff(PINK, box(0.2, 0.9, 0.2), [SX, SY - 1.5, z]);
      staff('fbbf24', ball(0.22, 0), [SX, SY - 1.02, z]);
    });
  }

  // ================================================================ Hot Spring Macaque
  {
    const g = build(SOAK, 'gear', 0);
    const WOOD = 'c98f52', WOOD_DARK = '7a4a22', WATER = 'bfeef5', TOWEL = '3aa6a0', SNOW = 'ffffff', FLUFF = 'f1eee8';

    const torso = g('Torso', [0, 1.7, 0]);
    // a wooden washtub worn at the waist, still full. It is oval, wider side to side, and its rim sits a little
    // lower, so his hanging arms swing inside it instead of through the wall.
    const OX = 1.26, OZ = 1.08, TUB = [OX, 1, OZ];
    torso(WOOD, band(1.75, 0.75, 0.16, 12), [0, 2.22, 0], [0, 0, 0], TUB);
    torso('a8733c', bar(1.8, 1.8, 0.1, 12), [0, 1.9, 0], [0, 0, 0], TUB);
    torso(WATER, bar(1.76, 1.76, 0.08, 12), [0, 2.46, 0], [0, 0, 0], TUB);
    for (const y of [2.02, 2.44]) torso(WOOD_DARK, band(1.9, 0.14, 0.07, 12), [0, y, 0], [0, 0, 0], TUB);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * 2 * PI;
      torso(WOOD_DARK, box(0.06, 0.75, 0.06), [Math.sin(a) * 1.92 * OX, 2.22, Math.cos(a) * 1.92 * OZ], [0, a, 0]);
    }
    both((s) => torso(WOOD, box(0.2, 0.3, 0.7), [1.83 * OX * s, 2.7, 0]));
    // a duck, a floating tray with a bottle and cup, and snow settling on the rim
    torso('f6c544', ball(0.34, 0), [0.85, 2.66, 1.05], [0, 0, 0], [1, 0.8, 1.25]);
    torso('f6c544', ball(0.24, 0), [0.85, 2.96, 1.25]);
    torso('f0762a', cone(0.11, 0.24, 4), [0.85, 2.93, 1.52], [PI / 2, 0, 0]);
    torso(WOOD_DARK, box(0.75, 0.08, 0.6), [-0.95, 2.54, -0.85]);
    torso('f7f3ea', bar(0.16, 0.24, 0.5, 6), [-1.08, 2.82, -0.88]);
    torso('f7f3ea', bar(0.09, 0.1, 0.2, 6), [-1.08, 3.16, -0.88]);
    torso('f7f3ea', bar(0.14, 0.1, 0.16, 6), [-0.72, 2.66, -0.8]);
    for (const [deg, r] of [[128, 0.42], [205, 0.34], [318, 0.38]]) {
      const a = (deg * PI) / 180;
      torso(SNOW, ball(r, 0), [Math.sin(a) * 1.83 * OX, 2.66, Math.cos(a) * 1.83 * OZ], [0, a, 0], [1.3, 0.5, 0.8]);
    }

    const head = g('Head', [0, 3.6, 0]);
    // a folded towel on his head, eyes shut in bliss, thick winter cheeks
    head(TOWEL, box(1.15, 0.3, 0.85), [0, 6.24, 0.72], [0.45, 0, 0]);
    both((s) => head(SNOW, box(0.16, 0.32, 0.87), [0.34 * s, 6.24, 0.72], [0.45, 0, 0]));
    both((s) => {
      both((k) => head('5a2a22', box(0.32, 0.1, 0.12), [0.47 * s + 0.12 * k, 4.95, 1.45], [0, 0.22 * s, -0.5 * k]));
      head(FLUFF, ball(0.6, 0), [1.32 * s, 4.3, 0.3], [0, 0, 0], [0.8, 1, 0.85]);
    });

    // the staff: a bamboo pole with a bath ladle at one end and a scrubbing brush at the other, 26 long as ever
    const staff = g('Staff', [0, 0, 0]);
    both((s) => {
      for (const z of [1.2, 5.5, 9.4]) staff('6f8f3c', bar(0.37, 0.37, 0.24, 8), [SX, SY, z * s], ALONG);
    });
    staff(WOOD, bar(0.8, 0.7, 1.0, 8), [SX, SY, 12.2]);
    staff(WOOD_DARK, bar(0.81, 0.81, 0.14, 8), [SX, SY + 0.22, 12.2]);
    staff(WATER, bar(0.66, 0.66, 0.06, 8), [SX, SY + 0.5, 12.2]);
    staff(WOOD, box(0.8, 0.45, 1.6), [SX, SY, -12.2]);
    staff('f3ead2', box(0.7, 0.5, 1.45), [SX, SY + 0.46, -12.2]);
    staff('f3ead2', box(0.7, 0.5, 1.45), [SX, SY - 0.46, -12.2]);
  }
}
