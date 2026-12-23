// Draft add-ons and extras for Jinhou the monkey king (champion id `sage`): three headgear, two back pieces, a side
// companion and a staff swap. All from Journey to the West, Chinese opera and festival imagery.
import * as THREE from 'three';
import { PI, box, ball, bar, cone, band, both } from '../model-kit.mjs';

const GOLD = 'fbbf24', GOLD_DARK = 'd49a12', RED = 'dc2626', FUR = 'c98a3c', FUR_DARK = 'a56a28', FACE = 'f6d3ae';
const HEAD = [0, 3.6, 0], TORSO = [0, 1.7, 0];

/** A flat strip from a to b (w wide, t thick). */
function strip(add, hex, a, b, w, t, over = 0.08) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  add(hex, box(w, A.distanceTo(B) + over, t), A.clone().add(B).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z]);
}
/** A frame standing at `base`, turned by `turn` about Z and then leaning by `lean` about X: local point -> model space. */
function frame(base, turn, lean) {
  const at = ([x, y, z = 0]) => {
    const X = x * Math.cos(turn) - y * Math.sin(turn), Y = x * Math.sin(turn) + y * Math.cos(turn);
    return [base[0] + X, base[1] + Y * Math.cos(lean) - z * Math.sin(lean), base[2] + Y * Math.sin(lean) + z * Math.cos(lean)];
  };
  return { at, rot: (more = 0) => [lean, 0, turn + more] };
}

export const catalog = [
  { id: 'head_sage_plumes', type: 'head', champion: 'sage', name: "Marshal's Plumes", blurb: 'Two pheasant feathers, each longer than he is tall. Doorways are a negotiation.', price: 250 },
  { id: 'head_sage_stablehat', type: 'head', champion: 'sage', name: "Stable Master's Hat", blurb: 'His first job in Heaven came with a hat. Then he asked what the rank was.', price: 250 },
  { id: 'head_sage_peach', type: 'head', champion: 'sage', name: 'Banquet Peach', blurb: 'Ripens once every nine thousand years. He was not invited, so he took one bite.', price: 250 },
  { id: 'back_sage_flags', type: 'back', champion: 'sage', name: "General's Flags", blurb: 'Two flags for a general of the opera stage. The other two are waiting on his next promotion.', price: 300 },
  { id: 'back_sage_fan', type: 'back', champion: 'sage', name: 'Borrowed Fan', blurb: 'One wave puts out a mountain of fire. Princess Iron Fan would like it back.', price: 300 },
  { id: 'side_sage_clone', type: 'side', champion: 'sage', name: 'Spare Hair', blurb: 'One plucked hair that never changed back. It has its own cloud and its own opinions.', price: 400 },
  { id: 'weapon_sage_brush', type: 'weapon', champion: 'sage', name: 'Was Here Brush', blurb: 'He signed a pillar at the edge of the sky with it. The pillar was a finger.', price: 350, replace: 'Staff' },
];

const sway = (at, axis, amp, rate, phase = 0, bias = 0) => ({ k: 'swing', at, axis, amp, rate, phase, bias });

// ---- shared numbers
const PLUME = (s) => [0.95 * s, 5.95, -0.55];
const WING = (s) => [1.0 * s, 6.55, -1.0];
// two poles that cross in the harness and fan out over his shoulders
const FLAGS = [1, -1].map((s, i) => ({ s, turn: -s * 0.52, len: 5.0, base: [-0.42 * s, 3.45, -1.62 - 0.1 * i], name: `Flag${i}` }));
const FLAG_LEAN = -0.3;
const FAN = frame([-1.25, 2.15, -1.85], -0.62, -0.1);
const CLOUD = [-3.05, 5.95, -0.35];

export const motion = {
  head_sage_plumes: [1, -1].map((s) => ({ group: s > 0 ? 'PlumeL' : 'PlumeR', into: 'Head', steps: [sway(PLUME(s), [1, 0, 0], 6, 0.45, s > 0 ? 0 : 0.18), sway(PLUME(s), [0, 0, 1], 3.5, 0.3, s > 0 ? 0.3 : 0.6)] })),
  head_sage_stablehat: [1, -1].map((s) => ({ group: s > 0 ? 'WingL' : 'WingR', into: 'Head', steps: [sway(WING(s), [0, 0, s], 9, 1.1, 0)] })),
  back_sage_flags: FLAGS.map((f, i) => ({ group: f.name, into: 'Torso', steps: [sway(f.base, [0, 0, 1], 3.5, 0.55, i * 0.4)] })),
  back_sage_fan: [{ group: 'Tassel', into: 'Torso', steps: [sway(FAN.at([0, 0]), [0, 0, 1], 16, 0.7, 0), sway(FAN.at([0, 0]), [1, 0, 0], 8, 0.5, 0.2, -0.6)] }],
  side_sage_clone: [{ group: 'Cloud', into: 'Torso', steps: [{ k: 'bob', off: [0, 0.3, 0], rate: 0.5, phase: 0 }, sway(CLOUD, [0, 0, 1], 5, 0.33, 0.1)] }],
};

export function models(build) {
  // ---------------------------------------------------------------- Marshal's Plumes
  {
    const g = build('head_sage_plumes', 'gear', 0);
    const head = g('Head', HEAD);
    const CREAM = 'fff1cf', BAR = '3b2412';
    // a small gold crest behind the circlet joins the two sockets
    head(GOLD_DARK, box(1.9, 0.26, 0.3), [0, 5.98, -0.62], [0.2, 0, 0]);
    both((s) => {
      const [x, y, z] = PLUME(s);
      head(GOLD, bar(0.3, 0.2, 0.5, 6), [x, y + 0.2, z], [-0.2, 0, -0.25 * s]);
      head(RED, ball(0.36, 0), [x + 0.08 * s, y + 0.6, z - 0.08], [0, 0, 0], 1, true);
      const plume = g(s > 0 ? 'PlumeL' : 'PlumeR', PLUME(s));
      const pts = [[x + 0.08 * s, y + 0.6, z - 0.08], [x + 0.4 * s, 7.3, -0.9], [x + 0.75 * s, 8.3, -1.5], [x + 1.0 * s, 8.95, -2.4], [x + 1.1 * s, 9.2, -3.4], [x + 1.05 * s, 9.05, -4.3], [x + 0.95 * s, 8.6, -5.0]];
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]);
        const w = 0.52 - i * 0.055;
        strip(plume, CREAM, pts[i], pts[i + 1], w, 0.12);
        // dark bars across the feather
        for (const q of [0.3, 0.75]) {
          const m = a.clone().lerp(b, q), n = a.clone().lerp(b, q + 0.12);
          strip(plume, BAR, m.toArray(), n.toArray(), w + 0.06, 0.15, 0);
        }
      }
      plume(RED, ball(0.2, 0), pts[pts.length - 1]);
    });
  }

  // ---------------------------------------------------------------- Stable Master's Hat
  {
    const g = build('head_sage_stablehat', 'gear', 0);
    const head = g('Head', HEAD);
    const BLACK = '232838', BLACK_HI = '3a4259', JADE = '34d399';
    // the low front and the tall back of an official's gauze hat, sat on the circlet over the tufts
    head(BLACK, bar(1.22, 1.36, 0.95, 8), [0, 6.12, -0.1], [0, PI / 8, 0]);
    head(BLACK, bar(0.95, 1.1, 1.05, 8), [0, 7.0, -0.5], [0, PI / 8, 0]);
    head(BLACK_HI, bar(0.6, 0.95, 0.22, 8), [0, 7.6, -0.5], [0, PI / 8, 0]);
    head(GOLD, box(1.5, 0.22, 0.14), [0, 6.62, 0.52], [-0.5, 0, 0]);
    head(GOLD, box(0.56, 0.56, 0.16), [0, 6.1, 1.24], [-0.14, 0, PI / 4]);
    head(JADE, ball(0.22, 0), [0, 6.1, 1.36], [0, 0, 0], 1, true);
    both((s) => {
      const [x, y, z] = WING(s);
      head(GOLD_DARK, ball(0.2, 0), [x, y, z]);
      const wing = g(s > 0 ? 'WingL' : 'WingR', WING(s));
      wing(BLACK, box(1.0, 0.12, 0.16), [x + 0.5 * s, y, z]);
      // the paddle lies tilted so it shows from above as well as from the front
      wing(BLACK, ball(0.5, 1), [x + 1.75 * s, y, z], [-0.75, 0, 0], [1.75, 0.72, 0.16]);
      wing(GOLD, ball(0.5, 1), [x + 1.75 * s, y + 0.03, z + 0.03], [-0.75, 0, 0], [1.15, 0.36, 0.2]);
    });
  }

  // ---------------------------------------------------------------- Banquet Peach
  {
    const g = build('head_sage_peach', 'gear', 0);
    const head = g('Head', HEAD);
    const PEACH = 'ffc2a1', BLUSH = 'f76f7f', LEAF = '4caf50', LEAF_DARK = '2e7d32', FLESH = 'fff0b8';
    const c = [0, 7.72, -0.25];
    head(PEACH, ball(1.12), c, [0, 0, 0], [1, 0.96, 1]);
    // the blushing top, drawn up into the peach's point
    head(BLUSH, ball(0.86), [c[0], c[1] + 0.36, c[2]], [0, 0, 0], [1, 0.9, 1]);
    head(BLUSH, cone(0.5, 0.62, 6), [c[0], c[1] + 1.28, c[2]]);
    // one bite out of the front, down to the stone
    head(FLESH, ball(0.5, 1), [c[0] + 0.62, c[1] + 0.3, c[2] + 0.8], [0, 0.6, 0], [1, 1, 0.45]);
    head(FLESH, ball(0.36, 1), [c[0] + 0.95, c[1] + 0.02, c[2] + 0.52], [0, 1.0, 0], [1, 1, 0.45]);
    head(FLESH, ball(0.34, 1), [c[0] + 0.3, c[1] + 0.62, c[2] + 0.82], [-0.4, 0.3, 0], [1, 1, 0.45]);
    // leaves under it, and a twig
    both((s) => {
      head(LEAF, ball(0.6, 0), [1.12 * s, 6.92, -0.1], [0, 0.35 * s, 0.45 * s], [1.35, 0.16, 0.62]);
      head(LEAF_DARK, box(1.2, 0.07, 0.08), [1.12 * s, 7.0, -0.1], [0, 0.35 * s, 0.45 * s]);
    });
    head(LEAF, ball(0.55, 0), [0.1, 6.95, -1.3], [0.5, 0, 0], [0.62, 0.16, 1.3]);
    head('6b4423', bar(0.08, 0.1, 0.5, 5), [-0.5, 8.75, -0.5], [0.3, 0, 0.75]);
    head(LEAF, ball(0.34, 0), [-0.95, 8.95, -0.55], [0, 0, 0.5], [1.3, 0.18, 0.7]);
  }

  // ---------------------------------------------------------------- General's Flags
  {
    const g = build('back_sage_flags', 'gear', 0);
    const torso = g('Torso', TORSO);
    const TEAL = '0e9488', TEAL_DARK = '0b6b63', POLE = '4a2a12';
    // the harness the two poles are socketed into
    torso('5b2410', box(1.7, 0.6, 0.5), [0, 3.72, -1.38]);
    torso(GOLD, box(1.86, 0.18, 0.56), [0, 3.98, -1.38]);
    torso(GOLD, ball(0.26, 0), [0, 3.62, -1.66]);
    for (const f of FLAGS) {
      const flag = g(f.name, f.base), fr = frame(f.base, f.turn, FLAG_LEAN);
      flag(POLE, bar(0.1, 0.12, f.len, 5), fr.at([0, f.len / 2]), fr.rot());
      flag(GOLD, cone(0.2, 0.5, 4), fr.at([0, f.len + 0.2]), fr.rot());
      flag(RED, ball(0.2, 0), fr.at([0, f.len - 0.1]));
      // a pennant flying outwards from the top of the pole
      const up = 0.3, u = [f.s * Math.cos(up), Math.sin(up)], h = 2.7, on = f.len - 1.6;
      const more = -f.s * (PI / 2 - up);
      flag(TEAL, cone(1.4, h, 4), fr.at([u[0] * h / 2, on + u[1] * h / 2]), fr.rot(more), [1, 1, 0.07]);
      flag(GOLD, cone(1.6, 0.4, 4), fr.at([u[0] * 0.1, on + u[1] * 0.1]), fr.rot(more), [1, 1, 0.09]);
      flag(GOLD, ball(0.4, 0), fr.at([u[0] * 0.95, on + u[1] * 0.95]), fr.rot(), [1, 1, 0.5]);
      flag(TEAL_DARK, cone(0.38, 0.7, 4), fr.at([u[0] * (h - 0.28), on + u[1] * (h - 0.28)]), fr.rot(more), [1, 1, 0.1]);
    }
  }

  // ---------------------------------------------------------------- Borrowed Fan
  {
    const g = build('back_sage_fan', 'gear', 0);
    const torso = g('Torso', TORSO);
    const LEAF = '3fa34d', LEAF_DARK = '23763a', RIB = 'c8ec8a', WOOD = '6b4423';
    const at = FAN.at, rot = FAN.rot;
    // handle, bound in gold where the leaf begins
    torso(WOOD, bar(0.14, 0.16, 1.6, 6), at([0, 0.75]), rot());
    torso(GOLD, bar(0.24, 0.24, 0.36, 6), at([0, 1.5]), rot());
    torso(GOLD, ball(0.22, 0), at([0, -0.08]));
    // the banana-leaf blade: wide at the foot, drawn to a point
    torso(LEAF, ball(1, 1), at([0, 3.55]), rot(), [1.62, 2.15, 0.1]);
    torso(LEAF_DARK, cone(0.75, 1.3, 4), at([0, 5.75]), rot(), [1, 1, 0.12]);
    torso(RIB, box(0.16, 4.3, 0.26), at([0, 3.7]), rot());
    for (const [y, w] of [[2.4, 1.15], [3.2, 1.45], [4.0, 1.4], [4.8, 1.05]]) both((s) => torso(RIB, box(w, 0.1, 0.24), at([s * w * 0.42, y + 0.3]), rot(s * 0.6)));
    // a strap over the shoulder holds it
    torso('5b2410', box(0.3, 0.3, 0.5), [0.1, 3.3, -1.5]);
    const tassel = g('Tassel', at([0, 0]));
    const [x, y, z] = at([0, -0.1]);
    tassel(RED, bar(0.05, 0.05, 0.6, 4), [x, y - 0.3, z]);
    tassel(GOLD, ball(0.18, 0), [x, y - 0.66, z]);
    tassel(RED, bar(0.14, 0.3, 0.9, 6), [x, y - 1.2, z]);
  }

  // ---------------------------------------------------------------- Spare Hair
  {
    const g = build('side_sage_clone', 'gear', 0);
    const c = g('Cloud', CLOUD);
    const [x, y, z] = CLOUD;
    const WHITE = 'f6f9ff', SHADE = 'b9d2f2';
    // a small somersault cloud, with a curl trailing behind
    c(SHADE, ball(0.95), [x, y - 0.12, z], [0, 0, 0], [1.25, 0.42, 1.1]);
    c(WHITE, ball(0.78), [x + 0.5, y + 0.1, z + 0.35], [0, 0, 0], [1, 0.62, 1]);
    c(WHITE, ball(0.74), [x - 0.55, y + 0.1, z + 0.3], [0, 0, 0], [1, 0.62, 1]);
    c(WHITE, ball(0.7), [x + 0.1, y + 0.08, z - 0.55], [0, 0, 0], [1.1, 0.6, 1]);
    c(WHITE, ball(0.5), [x - 0.3, y + 0.05, z - 1.25], [0, 0, 0], [1, 0.6, 1]);
    c(SHADE, ball(0.32), [x - 0.1, y + 0.3, z - 1.75], [0, 0, 0], [1, 0.7, 1]);
    // the hair that stayed a monkey, sat cross-legged
    c(RED, ball(0.5, 0), [x, y + 0.72, z], [0, 0, 0], [1, 0.95, 0.9]);
    both((s) => {
      c(FUR, ball(0.26, 0), [x + 0.42 * s, y + 0.42, z + 0.32], [0, 0, 0], [1.2, 0.7, 1.2]);
      c(FUR_DARK, bar(0.2, 0.2, 0.1, 7), [x + 0.56 * s, y + 1.5, z - 0.02], [PI / 2, 0, -0.35 * s]);
    });
    c(GOLD, band(0.3, 0.16, 0.1, 8), [x, y + 1.08, z]);
    c(FUR, ball(0.56), [x, y + 1.5, z]);
    c(FACE, ball(0.38), [x, y + 1.44, z + 0.32], [0, 0, 0], [1, 0.95, 0.6]);
    both((s) => c('3a1a06', box(0.1, 0.12, 0.08), [x + 0.15 * s, y + 1.52, z + 0.55]));
    c(GOLD, band(0.5, 0.12, 0.1, 10), [x, y + 1.78, z - 0.02], [0.12, 0, 0]);
    c(FUR, cone(0.2, 0.5, 4), [x, y + 2.2, z - 0.05], [-0.2, 0, 0]);
    // a toothpick of a staff across his lap, and a tail
    c('c81e1e', bar(0.07, 0.07, 1.7, 5), [x, y + 0.62, z + 0.52], [0, 0, PI / 2 - 0.15]);
    both((s) => c(GOLD, bar(0.11, 0.11, 0.26, 5), [x + 0.84 * s, y + 0.62 + 0.13 * s, z + 0.52], [0, 0, PI / 2 - 0.15]));
    strip(c, FUR_DARK, [x + 0.1, y + 0.5, z - 0.35], [x + 0.55, y + 0.95, z - 0.75], 0.14, 0.14);
    strip(c, FUR_DARK, [x + 0.55, y + 0.95, z - 0.75], [x + 0.5, y + 1.4, z - 0.65], 0.14, 0.14);
  }

  // ---------------------------------------------------------------- Was Here Brush
  {
    const g = build('weapon_sage_brush', 'gear', 0);
    const staff = g('Staff', [0, 0, 0]);
    const BAMBOO = 'e2c06e', NODE = '9a6b2a', JADE = '1fae8a', BRISTLE = 'fff3d6', INK = '17141f';
    const at = (z) => [3.2, 3.3, z], along = (s = 1) => [(PI / 2) * s, 0, 0];
    // the same layout as his staff: along Z through x 3.2, y 3.3, 13 studs each way, and a brush head at both ends
    staff(BAMBOO, bar(0.3, 0.3, 20.8, 8), at(0), along());
    for (const z of [-8.4, -5.6, -2.8, 0, 2.8, 5.6, 8.4]) staff(NODE, bar(0.36, 0.36, 0.16, 8), at(z), along());
    both((s) => {
      staff(RED, bar(0.37, 0.37, 0.7, 8), at(1.4 * s), along());
      staff(JADE, bar(0.5, 0.5, 0.75, 8), at(10.7 * s), along());
      staff(GOLD, bar(0.56, 0.56, 0.16, 8), at(10.3 * s), along());
      staff(GOLD, bar(0.56, 0.56, 0.16, 8), at(11.1 * s), along());
      // bristles swell and then draw to an inked point
      staff(BRISTLE, bar(0.76, 0.48, 0.6, 8), at(11.45 * s), along(s));
      staff(BRISTLE, bar(0.6, 0.76, 0.4, 8), at(11.95 * s), along(s));
      staff(INK, cone(0.62, 0.9, 8), at(12.55 * s), along(s));
      staff(INK, bar(0.62, 0.64, 0.14, 8), at(12.12 * s), along(s));
    });
  }
}
