// Tilly's add-ons: three for her head, two for her back, a tin robot that marches beside her and a duck on wheels
// to take Bolt's place (with the duck's own loose parts for Overwind).
import * as THREE from 'three';
import { PI, box, ball, bar, cone, band, hoop, cog, both, BRASS, BRASS_DARK, BRONZE, GOLD, STEEL, INK } from '../model-kit.mjs';

const HEAD = [0, 3.35, 0], TORSO = [0, 1.5, 0];
const BUN = [0.78, 6.3, -0.72];

/** add(), but placed in a frame of its own: at `pos`, turned by `turn`, everything in it `k` times the size. */
function frame(add, pos, turn = [0, 0, 0], k = 1) {
  const F = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(1, 1, 1));
  return (hex, geo, p = [0, 0, 0], t = [0, 0, 0], scale = 1, glow = false) => {
    const m = F.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...t)).setPosition(p[0] * k, p[1] * k, p[2] * k));
    const at = new THREE.Vector3().setFromMatrixPosition(m), e = new THREE.Euler().setFromRotationMatrix(m);
    add(hex, geo, [at.x, at.y, at.z], [e.x, e.y, e.z], Array.isArray(scale) ? scale.map((v) => v * k) : scale * k, glow);
  };
}

export const catalog = [
  { id: 'head_tilly_blueprint', type: 'head', champion: 'tilly', hide: ['e0763b', 'b94d1d'], name: 'Blueprint Hat', blurb: 'A paper hat folded from her best plan. She remembers most of it.', price: 250 },
  { id: 'head_tilly_weathercock', type: 'head', champion: 'tilly', name: 'Weathercock', blurb: 'A weather vane on her bun. It points wherever she is not going.', price: 250 },
  { id: 'head_tilly_handybun', type: 'head', champion: 'tilly', name: 'Handy Bun', blurb: 'Pencil, screwdriver, paintbrush. The bun holds more than the toolbox.', price: 250 },
  { id: 'back_tilly_geartrain', type: 'back', champion: 'tilly', name: 'Gear Train', blurb: 'Three cogs that turn each other all day. What they drive is a secret, even to her.', price: 300 },
  { id: 'back_tilly_helpinghand', type: 'back', champion: 'tilly', name: 'Helping Hand', blurb: 'A third arm on a spring. So far all it has learned is waving.', price: 300 },
  { id: 'side_tilly_tintot', type: 'side', champion: 'tilly', name: 'Tin Tot', blurb: 'A toy robot she built at six. It still marches beside her and still cannot turn left.', price: 400 },
  { id: 'pet_tilly_quackwork', type: 'pet', champion: 'tilly', name: 'Quackwork', blurb: 'A tin duck on wheels instead of Bolt. Wind it up and it bites just as hard.', price: 400 },
];

// a slow turn in the wind with a quick shiver on top
const VANE = [{ k: 'swing', at: [BUN[0], 7.6, BUN[2]], axis: [0, 1, 0], amp: 55, rate: 0.22 }, { k: 'swing', at: [BUN[0], 7.6, BUN[2]], axis: [0, 1, 0], amp: 9, rate: 1.9 }];
// the big cog has 12 teeth and the small ones 7, so they turn 12/7 as fast
const C1 = [-1.25, 3.05, -2.0], C2 = [0.75, 3.6, -2.0], C3 = [0.5, 1.8, -2.0], FAST = (0.2 * 12) / 7;
const SHOULDER = [-0.75, 3.1, -1.5], ELBOW = [-2.35, 4.55, -1.5];
const LEAN = { k: 'swing', at: SHOULDER, axis: [0, 0, 1], amp: 5, rate: 0.45 };
const BOT = [-3.0, 0.14, 0.35];
const HOP = { k: 'bob', off: [0, 0.12, 0], rate: 1.6 };
export const motion = {
  head_tilly_weathercock: [{ group: 'Vane', into: 'Head', steps: VANE }],
  back_tilly_geartrain: [
    { group: 'CogA', into: 'Torso', steps: [{ k: 'spin', at: C1, axis: [0, 0, 1], rate: 0.2 }] },
    { group: 'CogB', into: 'Torso', steps: [{ k: 'spin', at: C2, axis: [0, 0, -1], rate: FAST }] },
    { group: 'CogC', into: 'Torso', steps: [{ k: 'spin', at: C3, axis: [0, 0, -1], rate: FAST }] },
  ],
  back_tilly_helpinghand: [
    { group: 'Reach', into: 'Torso', steps: [LEAN] },
    { group: 'Wave', into: 'Torso', steps: [LEAN, { k: 'swing', at: ELBOW, axis: [0, 0, 1], amp: 24, rate: 1.5 }] },
  ],
  side_tilly_tintot: [
    { group: 'Bot', into: 'Torso', steps: [HOP] },
    { group: 'BotArmL', into: 'Torso', steps: [HOP, { k: 'swing', at: [BOT[0], BOT[1] + 1.6, BOT[2]], axis: [1, 0, 0], amp: 38, rate: 0.8 }] },
    { group: 'BotArmR', into: 'Torso', steps: [HOP, { k: 'swing', at: [BOT[0], BOT[1] + 1.6, BOT[2]], axis: [1, 0, 0], amp: 38, rate: 0.8, phase: 0.5 }] },
    { group: 'BotDish', into: 'Torso', steps: [HOP, { k: 'spin', at: [BOT[0], BOT[1] + 3, BOT[2]], axis: [0, 1, 0], rate: 0.6 }] },
  ],
};

export function models(build) {
  // ---------------------------------------------------------------- Blueprint Hat: a big folded paper hat
  // It covers her whole head: her bun is tucked away under it (the catalog entry hides the bun's colours).
  const BLUE = '2f6fd6', BLUE_DARK = '1f4fa8', CHALK = 'f4f8ff';
  {
    const hat = frame(build('head_tilly_blueprint', 'gear', 0)('Head', HEAD), [0, 5.95, -0.22], [-0.06, 0, 0]);
    // the crown is a long pyramid, side to side; the brims are folded up along the front and the back
    const H = 2.3, W = 2.1, D = 1.36, lean = Math.atan(D / H), L = 5.0;
    hat(BLUE, cone(1, H, 4).rotateY(PI / 4), [0, H / 2, 0], [0, 0, 0], [W * 1.414, 1, D * 1.414]);
    hat(BLUE_DARK, box(L, 0.18, D * 2 + 0.3), [0, 0.06, 0]);
    both((s) => {
      hat(BLUE, box(L, 0.8, 0.16), [0, 0.44, (D + 0.14) * s], [-0.14 * s, 0, 0]);
      // the drawing: a rule and tick marks along the brim, a cog on the crown
      hat(CHALK, box(L - 0.4, 0.12, 0.06), [0, 0.68, (D + 0.24) * s], [-0.14 * s, 0, 0]);
      for (const x of [-1.8, -0.9, 0, 0.9, 1.8]) hat(CHALK, box(0.12, 0.36, 0.06), [x, 0.38, (D + 0.25) * s], [-0.14 * s, 0, 0]);
      hat(CHALK, cog(0.56, 0.08, 8, 0.4), [0, 1.3, (D * (1 - 1.3 / H) + 0.04) * s], [(PI / 2 - lean) * s, 0, 0]);
    });
  }

  // ---------------------------------------------------------------- Weathercock
  {
    const VERD = '3fb8a0', VERD_DARK = '2a8a78', RED = 'ef4444';
    const g = build('head_tilly_weathercock', 'gear', 0);
    const [x, , z] = BUN;
    const head = frame(g('Head', HEAD), [x, 7.08, z], [0, 0, 0], 1.3);
    head(BRASS_DARK, bar(0.42, 0.56, 0.24, 8), [0, 0, 0]);
    head(BRONZE, bar(0.15, 0.18, 1.5, 6), [0, 0.72, 0]);
    // the points of the compass: N is the red one
    head(BRONZE, box(1.8, 0.16, 0.16), [0, 0.34, 0]);
    head(BRONZE, box(0.16, 0.16, 1.8), [0, 0.34, 0]);
    for (const [dx, dz, hex] of [[0.9, 0, BRASS], [-0.9, 0, BRASS], [0, -0.9, BRASS], [0, 0.9, RED]]) head(hex, ball(0.24, 0), [dx, 0.34, dz]);
    const vane = frame(g('Vane', [x, 7.6, z]), [x, 7.08, z], [0, 0, 0], 1.3);
    // the arrow, and the cock standing on it with his tail to the wind
    vane(GOLD, box(2.5, 0.24, 0.24), [0, 0.87, 0]);
    vane(GOLD, cone(0.42, 0.7, 4), [1.45, 0.87, 0], [0, 0, -PI / 2], [1, 1, 0.6]);
    vane(GOLD, box(0.6, 0.8, 0.18), [-1.12, 0.87, 0]);
    vane(BRASS_DARK, ball(0.22, 0), [0, 0.87, 0]);
    vane(VERD, ball(0.5, 0), [0.05, 1.46, 0], [0, 0, 0], [1.2, 0.95, 0.85]);
    vane(VERD, box(0.36, 0.6, 0.36), [0.5, 1.8, 0], [0, 0, -0.3]);
    vane(VERD, ball(0.3, 0), [0.62, 2.1, 0]);
    vane(GOLD, cone(0.15, 0.34, 4), [0.98, 2.07, 0], [0, 0, -PI / 2]);
    vane(RED, box(0.4, 0.24, 0.2), [0.58, 2.4, 0], [0, 0, -0.2]);
    vane(RED, box(0.14, 0.22, 0.16), [0.78, 1.86, 0]);
    for (const [a, l] of [[0.5, 0.8], [0.95, 0.95], [1.4, 0.8]]) vane(VERD_DARK, box(0.26, l, 0.26), [-0.38 - Math.sin(a) * l * 0.5, 1.47 + Math.cos(a) * l * 0.5, 0], [0, 0, a]);
    vane(BRONZE, box(0.14, 0.3, 0.14), [0.05, 1.06, 0]);
  }

  // ---------------------------------------------------------------- Handy Bun
  {
    const head = build('head_tilly_handybun', 'gear', 0)('Head', HEAD), K = 1.5;
    // a pencil right through the bun
    const pencil = frame(head, BUN, [0.25, 0, 1.05], K);
    pencil('facc15', bar(0.19, 0.19, 2.3, 6), [0, 0.05, 0]);
    pencil('e8c9a0', cone(0.19, 0.4, 6), [0, 1.4, 0]);
    pencil(INK, cone(0.08, 0.16, 6), [0, 1.54, 0]);
    pencil(STEEL, bar(0.21, 0.21, 0.2, 6), [0, -1.2, 0]);
    pencil('f472b6', bar(0.19, 0.19, 0.26, 6), [0, -1.42, 0]);
    // a screwdriver the other way
    const driver = frame(head, BUN, [-0.35, 0, -0.5], K);
    driver(STEEL, bar(0.11, 0.11, 1.5, 6), [0, -0.25, 0]);
    driver('ef4444', bar(0.24, 0.3, 0.8, 6), [0, 1.3, 0]);
    driver('b91c1c', bar(0.32, 0.32, 0.12, 6), [0, 0.92, 0]);
    driver('b91c1c', ball(0.28, 0), [0, 1.72, 0]);
    // a paintbrush standing in the top, still wet
    const brush = frame(head, BUN, [-0.5, 0, 0.3], K);
    brush('1f8a70', bar(0.13, 0.16, 1.0, 6), [0, 0.9, 0]);
    brush(STEEL, bar(0.2, 0.17, 0.24, 6), [0, 1.5, 0]);
    brush('5e3416', box(0.42, 0.36, 0.28), [0, 1.78, 0]);
    brush('38bdf8', box(0.44, 0.18, 0.3), [0, 1.98, 0]);
    // and a cog for a hair clip
    head(GOLD, cog(0.58, 0.16, 7), [BUN[0] - 0.1, BUN[1] - 0.1, BUN[2] + 0.86], [PI / 2 - 0.2, 0, 0]);
    head('ef4444', bar(0.17, 0.17, 0.22, 6), [BUN[0] - 0.1, BUN[1] - 0.1, BUN[2] + 0.9], [PI / 2 - 0.2, 0, 0]);
  }

  // ---------------------------------------------------------------- Gear Train
  {
    const VERD = '2bb3a3';
    const g = build('back_tilly_geartrain', 'gear', 0);
    const torso = g('Torso', TORSO);
    // a board over her spare cog, and three that mesh standing off it on axles, out past her shoulders
    torso('5e3416', bar(1.5, 1.5, 0.3, 10), [0.1, 2.4, -1.32], [PI / 2, 0, 0]);
    torso(BRONZE, band(1.5, 0.38, 0.1, 10), [0.1, 2.4, -1.32], [PI / 2, 0, 0]);
    both((s) => torso(BRONZE, box(0.3, 0.3, 0.5), [0.6 * s, 3.25, -1.0]));
    torso('5e3416', box(1.5, 0.5, 0.3), [-0.9, 2.9, -1.32], [0, 0, -0.25]);
    for (const c of [C1, C2, C3]) torso(BRONZE, bar(0.24, 0.24, 0.6, 6), [c[0], c[1], -1.68], [PI / 2, 0, 0]);
    const flat = [PI / 2, 0, 0];
    const a = g('CogA', C1);
    a(STEEL, cog(1.45, 0.32, 12, 0.3), C1, flat);
    a(BRASS_DARK, bar(0.26, 0.26, 0.44, 6), C1, flat);
    for (const k of [0, 1, 2]) a('64707d', box(0.22, 0.75, 0.08), [C1[0] + Math.sin(k * 2.094) * 0.76, C1[1] + Math.cos(k * 2.094) * 0.76, C1[2] - 0.17], [0, 0, -k * 2.094]);
    const b = g('CogB', C2);
    b(GOLD, cog(0.85, 0.34, 7, 0.3), C2, flat);
    b('ef4444', bar(0.18, 0.18, 0.46, 6), C2, flat);
    const c = g('CogC', C3);
    c(VERD, cog(0.85, 0.34, 7, 0.3), C3, flat);
    c(GOLD, bar(0.18, 0.18, 0.46, 6), C3, flat);
  }

  // ---------------------------------------------------------------- Helping Hand
  {
    const GLOVE = 'f4f1e8', RED = 'e23d3d';
    const g = build('back_tilly_helpinghand', 'gear', 0);
    const torso = g('Torso', TORSO);
    // a drum over her spare cog that the arm is bolted to
    torso(BRASS_DARK, bar(1.08, 1.08, 0.5, 10), [0, 2.72, -1.3], [PI / 2, 0, 0]);
    torso(BRONZE, bar(0.8, 0.8, 0.56, 10), [0, 2.72, -1.34], [PI / 2, 0, 0]);
    torso(RED, bar(0.22, 0.22, 0.12, 8), [0.38, 2.5, -1.66], [PI / 2, 0, 0]);
    torso(GOLD, bar(0.3, 0.3, 0.5, 8), SHOULDER, [PI / 2, 0, 0]);
    const dx = ELBOW[0] - SHOULDER[0], dy = ELBOW[1] - SHOULDER[1], len = Math.hypot(dx, dy), tilt = Math.atan2(-dx, dy);
    const reach = g('Reach', SHOULDER);
    reach(STEEL, bar(0.15, 0.18, len, 6), [(SHOULDER[0] + ELBOW[0]) / 2, (SHOULDER[1] + ELBOW[1]) / 2, -1.5], [0, 0, tilt]);
    reach(BRASS, bar(0.26, 0.26, 0.5, 6), [(SHOULDER[0] + ELBOW[0]) / 2, (SHOULDER[1] + ELBOW[1]) / 2, -1.5], [0, 0, tilt]);
    const wave = g('Wave', ELBOW);
    const arm = frame(wave, ELBOW, [0, 0.25, -0.12]);
    arm(GOLD, bar(0.3, 0.3, 0.44, 8), [0, 0, 0], [PI / 2, 0, 0]);
    arm(STEEL, bar(0.13, 0.15, 1.5, 6), [0, 0.85, 0]);
    arm(RED, bar(0.4, 0.3, 0.34, 8), [0, 1.66, 0]);
    // a big stuffed glove: palm, four fingers, a thumb
    arm(GLOVE, box(0.95, 0.85, 0.36), [0, 2.2, 0]);
    for (const [fx, fl] of [[-0.36, 0.5], [-0.12, 0.66], [0.12, 0.62], [0.36, 0.46]]) arm(GLOVE, box(0.21, fl, 0.3), [fx, 2.6 + fl / 2, 0]);
    arm(GLOVE, box(0.24, 0.52, 0.3), [0.62, 2.3, 0], [0, 0, -0.7]);
  }

  // ---------------------------------------------------------------- Tin Tot
  {
    const RED = 'e23d3d', RED_DARK = 'a82424', BLUE = '3d8fd1', CREAM = 'f4ead2', LAMP = 'ffe066';
    const g = build('side_tilly_tintot', 'gear', 0);
    const at = (x, y, z) => [BOT[0] + x, BOT[1] + y, BOT[2] + z];
    const bot = g('Bot', BOT);
    both((s) => {
      bot(STEEL, box(0.32, 0.5, 0.36), at(0.3 * s, 0.5, 0));
      bot(RED_DARK, box(0.46, 0.28, 0.66), at(0.3 * s, 0.14, 0.08));
    });
    bot(RED, box(1.25, 1.15, 0.95), at(0, 1.3, 0));
    bot(RED_DARK, box(1.35, 0.16, 1.05), at(0, 0.78, 0));
    bot(CREAM, box(0.85, 0.6, 0.1), at(0, 1.4, 0.48));
    bot(LAMP, bar(0.15, 0.15, 0.1, 8), at(-0.2, 1.48, 0.54), [PI / 2, 0, 0], 1, true);
    bot(BLUE, box(0.2, 0.12, 0.08), at(0.2, 1.55, 0.54));
    bot(RED_DARK, box(0.2, 0.12, 0.08), at(0.2, 1.33, 0.54));
    bot(STEEL, bar(0.24, 0.24, 0.2, 8), at(0, 1.95, 0));
    // a square head with lamp eyes and a grille for a mouth
    bot(BLUE, box(1.1, 0.8, 0.9), at(0, 2.42, 0));
    both((s) => {
      bot(LAMP, box(0.26, 0.26, 0.1), at(0.25 * s, 2.52, 0.46), [0, 0, 0], 1, true);
      bot(STEEL, bar(0.14, 0.14, 0.2, 6), at(0.62 * s, 2.42, 0), [0, 0, PI / 2]);
    });
    bot(INK, box(0.6, 0.12, 0.1), at(0, 2.2, 0.46));
    bot(STEEL, bar(0.05, 0.05, 0.3, 6), at(0, 2.96, 0));
    // the arms swing from the shoulders as it marches
    both((s) => {
      const arm = g(s > 0 ? 'BotArmL' : 'BotArmR', at(0, 1.6, 0));
      arm(STEEL, bar(0.2, 0.2, 0.24, 6), at(0.72 * s, 1.6, 0), [0, 0, PI / 2]);
      arm(STEEL, box(0.24, 0.8, 0.26), at(0.88 * s, 1.26, 0));
      arm(RED_DARK, hoop(0.19, 0.08, 6), at(0.88 * s, 0.76, 0.02), [0, PI / 2, 0]);
    });
    const dish = g('BotDish', at(0, 3, 0));
    dish(LAMP, ball(0.15, 0), at(0, 3.18, 0), [0, 0, 0], 1, true);
    dish(STEEL, box(0.7, 0.07, 0.07), at(0, 3.14, 0));
    both((s) => dish(RED, ball(0.11, 0), at(0.38 * s, 3.14, 0)));
  }

  // ---------------------------------------------------------------- Quackwork, in Bolt's place
  {
    const TIN = 'ffd23f', TIN_DARK = 'f0a51e', BILL = 'f97316', RED = 'e23d3d', CREAM = 'fff3c4';
    const g = build('pet_tilly_quackwork', 'gear', 1.2);
    const T = [0, 1.35, 0];
    const torso = g('Torso', T);
    // a pull-along toy: the duck sits on a brass cart
    torso(BRASS_DARK, box(1.0, 0.2, 2.05), [0, 0.6, 0]);
    both((s) => torso(BRONZE, bar(0.09, 0.09, 1.5, 6), [0, 0.5, 0.56 * s], [0, 0, PI / 2]));
    torso(BRONZE, hoop(0.16, 0.06, 6), [0, 0.6, 1.14], [PI / 2, 0, 0]);
    torso(TIN, ball(0.82), [0, 1.38, -0.08], [0, 0, 0], [0.92, 0.86, 1.3]);
    torso(CREAM, ball(0.6, 1), [0, 1.2, 0.5], [0, 0, 0], [0.9, 0.8, 0.9]);
    torso(TIN, bar(0.3, 0.42, 0.7, 8), [0, 1.86, 0.78], [0.55, 0, 0]);
    both((s) => {
      torso(TIN_DARK, ball(0.56, 0), [0.7 * s, 1.5, -0.2], [0.25, 0, 0], [0.3, 0.72, 1.25]);
      torso(BRONZE, box(0.08, 0.08, 0.08), [0.42 * s, 2.02, -0.5]);
    });
    g('Tint', T)('ffffff', band(0.36, 0.2, 0.1, 8), [0, 1.9, 0.82], [0.55, 0, 0]);
    const H = [0, 1.95, 1.0];
    const head = g('Head', H);
    head(TIN, ball(0.6), [0, 2.42, 1.12], [0, 0, 0], [1, 0.95, 1]);
    head(BILL, box(0.56, 0.14, 0.62), [0, 2.34, 1.86]);
    head(BILL, box(0.4, 0.12, 0.2), [0, 2.44, 1.62]);
    both((s) => {
      head('ffffff', bar(0.17, 0.17, 0.1, 8), [0.34 * s, 2.58, 1.54], [PI / 2 - 0.2, 0.5 * s, 0]);
      head(INK, bar(0.1, 0.1, 0.1, 8), [0.36 * s, 2.58, 1.58], [PI / 2 - 0.2, 0.5 * s, 0]);
    });
    // a quiff of three tin feathers
    for (const [z, r] of [[0.95, 0.5], [0.75, 0], [0.55, -0.5]]) head(TIN_DARK, box(0.12, 0.42, 0.24), [0, 3.08 - Math.abs(r) * 0.16, z], [-r, 0, 0]);
    const jaw = g('Jaw', [0, 2.28, 1.5]);
    jaw(BILL, box(0.48, 0.1, 0.56), [0, 2.2, 1.82]);
    jaw(RED, box(0.28, 0.06, 0.44), [0, 2.26, 1.82]);
    // wheels where the legs would be: they rock on their axles as it runs
    for (const [name, x, z] of [['ArmL', 0.68, 0.56], ['ArmR', -0.68, 0.56], ['LegL', 0.68, -0.56], ['LegR', -0.68, -0.56]]) {
      const w = g(name, [x, 0.5, z]), s = Math.sign(x);
      w(RED, bar(0.5, 0.5, 0.24, 10), [x, 0.5, z], [0, 0, PI / 2]);
      w(TIN, bar(0.2, 0.2, 0.3, 6), [x, 0.5, z], [0, 0, PI / 2]);
      w(CREAM, box(0.05, 0.84, 0.14), [x + 0.13 * s, 0.5, z]);
      w(CREAM, box(0.05, 0.14, 0.84), [x + 0.13 * s, 0.5, z]);
    }
    const tail = g('Tail', [0, 1.75, -1.0]);
    tail(TIN_DARK, cone(0.34, 0.9, 4), [0, 2.02, -1.22], [-0.75, 0, 0], [1.1, 1, 0.45]);
    tail(TIN, cone(0.22, 0.6, 4), [0, 1.82, -1.3], [-1.15, 0, 0], [1.1, 1, 0.45]);
    const K = [0, 2.0, -0.12];
    const key = g('Key', K);
    key(BRONZE, bar(0.12, 0.12, 0.7, 6), [K[0], K[1] + 0.3, K[2]]);
    both((s) => key(GOLD, hoop(0.4, 0.15, 8), [K[0] + 0.45 * s, K[1] + 0.98, K[2]]));
    key(GOLD, box(0.3, 0.3, 0.26), [K[0], K[1] + 0.86, K[2]]);

    // What Overwind leaves of the duck: one model for each of Bolt's loose parts (tools/web-models.mjs), named
    // <piece id>_<Bolt's part>, lying on the floor about the origin like his.
    const part = (name) => build(`pet_tilly_quackwork_${name}`, 'prop', 0)('Body', [0, 0, 0]);
    // Part_Head: the duck's head on its side, bill open
    const a = part('Part_Head');
    a(TIN, ball(0.6), [0, 0.56, 0], [0, 0, 0], [1, 0.95, 1]);
    a(BILL, box(0.56, 0.14, 0.62), [0, 0.5, 0.74], [-0.2, 0, 0]);
    a(BILL, box(0.48, 0.1, 0.56), [0, 0.28, 0.66], [0.3, 0, 0]);
    a(RED, box(0.28, 0.06, 0.4), [0, 0.34, 0.62], [0.3, 0, 0]);
    both((s) => {
      a('ffffff', bar(0.17, 0.17, 0.1, 8), [0.34 * s, 0.74, 0.42], [PI / 2 - 0.2, 0.5 * s, 0]);
      a(INK, bar(0.1, 0.1, 0.1, 8), [0.36 * s, 0.74, 0.46], [PI / 2 - 0.2, 0.5 * s, 0]);
    });
    for (const [z, r] of [[0.2, 0.5], [0, 0], [-0.2, -0.5]]) a(TIN_DARK, box(0.12, 0.42, 0.24), [0, 1.22 - Math.abs(r) * 0.16, z], [-r, 0, 0]);
    // Part_Leg: a red wheel lying flat, with its stub of axle
    const b = part('Part_Leg');
    b(RED, bar(0.62, 0.62, 0.28, 10), [0, 0.16, 0]);
    b(TIN, bar(0.24, 0.24, 0.36, 6), [0, 0.2, 0]);
    b(CREAM, box(1.04, 0.05, 0.16), [0, 0.32, 0]);
    b(CREAM, box(0.16, 0.05, 1.04), [0, 0.32, 0]);
    b(BRONZE, bar(0.09, 0.09, 0.7, 6), [0, 0.6, 0]);
    // Part_Cog: a tin wing and a couple of tail feathers
    const c = part('Part_Cog');
    c(TIN_DARK, ball(0.7, 0), [0, 0.22, 0], [0, 0.3, 0], [1.3, 0.3, 0.8]);
    c(TIN, ball(0.42, 0), [0.2, 0.36, 0.05], [0, 0.3, 0], [1.2, 0.3, 0.8]);
    c(TIN_DARK, cone(0.3, 0.8, 4), [-0.85, 0.16, 0.5], [PI / 2, 0, 0.9], [1.1, 1, 0.45]);
    c(TIN, cone(0.2, 0.55, 4), [-0.6, 0.14, 0.8], [PI / 2, 0, 0.4], [1.1, 1, 0.45]);
    // Part_Spring: the brass cart it rode on, tipped up, with its pull ring
    const d = part('Part_Spring');
    d(BRASS_DARK, box(1.0, 0.2, 1.7), [0, 0.5, 0], [0.5, 0.2, 0]);
    d(BRONZE, bar(0.09, 0.09, 1.4, 6), [0, 0.3, -0.42], [0, 0.2, PI / 2]);
    d(BRONZE, hoop(0.2, 0.07, 6), [0.2, 1.0, 0.82], [0.5, 0.2, 0]);
    d(CREAM, ball(0.36, 0), [0, 0.2, 0.5], [0, 0, 0], [1, 0.5, 1]);
    // Part_Key: its wind-up key, standing
    const e = part('Part_Key');
    e(BRONZE, bar(0.12, 0.12, 0.7, 6), [0, 0.4, 0]);
    both((s) => e(GOLD, hoop(0.4, 0.15, 8), [0.45 * s, 1.08, 0]));
    e(GOLD, box(0.3, 0.3, 0.26), [0, 0.96, 0]);
  }
}
