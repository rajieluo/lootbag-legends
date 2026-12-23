// Costume skins for Searra, each with the dragon dressed to match (the models named _dragon).
//   Firebird:      feathers where her wing skin was, a cockatoo's crest for horns and a stolen golden apple in place of the flame.
//   Fossil Record: a dragon skeleton on museum mounts, bare wing bones and all.
import * as THREE from 'three';
import { PI, box, ball, bar, cone, both, sheet, aim, mix, minus, plus, span, rod } from '../model-kit.mjs';

const BIRD = 'skin_searra_firebird', BONE = 'skin_searra_fossil', X = '000000_x';

export const catalog = [
  { id: BIRD, type: 'skin', champion: 'searra', kit: true, fx: 'embers', name: 'Firebird', blurb: "She was caught stealing one golden apple from the king's garden. There is no garden now.", price: 700 },
  { id: BONE, type: 'skin', champion: 'searra', kit: true, name: 'Fossil Record', blurb: 'Sixty million years in the ground, six months in the museum. She did not care for the gift shop.', price: 700 },
];

export const skins = {
  [BIRD]: {
    c2261b: 'd6246e', '8a1410': '8e1454', e83a20: 'ff6a3a', '8a221c': '6a1d6e', '5e120e': '42104c', d4503a: 'ff9a2e',
    f6c850: 'ffd45a', b8801e: 'd99a2a', e0443a: '2fe0d0_n', a08060: X, '4a3428': X, '3a1a14': '35103c', f3e6c8: 'ffd45a',
    d04632: X, b02a24: X, '5a0f0f': X, ff6a1a: X, ffd84d: X, fff6c0: X, ff8a3a: 'ffb52e_n', '3a0a08': '35103c', ffcf30: '2fe0d0_n', e2714a: 'ff9a5a',
  },
  [`${BIRD}_dragon`]: {
    b81c1c: 'b81f68', '6a0e0e': '5a1560', e0442c: 'ff8a2e', '2e1f18': 'ffd45a', a8261c: X, '7a1410': X, '4a0808': X, f3e6c8: X,
    fff3dc: 'ffe9a8', ff8a1a: 'ffc23a_n', ffd23a: '2fe0d0_n', ff5a14: 'ffb52e_n', ff6a1a: X, ffd84d: X,
  },
  [BONE]: {
    c2261b: '6b5a4a', '8a1410': '463a30', e83a20: '8a7660', '8a221c': '3b322c', '5e120e': '28211d', d4503a: '574a40',
    f6c850: 'e8dfc8', b8801e: 'b9ab8c', e0443a: 'ff9a1a_n', a08060: 'efe6d0', '4a3428': 'b9ab8c', '3a1a14': '211b18', f3e6c8: 'efe6d0',
    d04632: X, b02a24: X, '5a0f0f': 'efe6d0', ff6a1a: 'ff8a1a_n', ffd84d: 'ffc24a_n', fff6c0: 'fff0c0_n', ff8a3a: 'ff9a1a_n', '3a0a08': '211b18', ffcf30: 'ffae1a_n', e2714a: 'c9a888',
  },
  [`${BONE}_dragon`]: {
    b81c1c: '3b322c', '6a0e0e': '28211d', e0442c: 'cfc3a6', '2e1f18': 'efe6d0', a8261c: X, '7a1410': X, '4a0808': 'efe6d0', f3e6c8: 'efe6d0',
    fff3dc: 'efe6d0', ff8a1a: 'ff9a1a_n', ffd23a: 'ffae1a_n', ff5a14: 'ff9a1a_n', ff6a1a: 'ff8a1a_n', ffd84d: 'ffc24a_n',
  },
};

// where her left wing goes: along the arm from the shoulder, and the tips of its fingers from the back one round
const HER = { arm: [[0.7, 3.1, -0.9], [1.12, 3.95, -2.5], [1.2, 4.95, -4.0]], tips: [[2.1, 5.7, -6.1], [3.4, 5.0, -5.4], [4.1, 3.7, -4.0], [3.95, 2.4, -2.3], [2.75, 1.7, -0.6]], w: 0.72 };
const DRAGON = { arm: [[0.7, 3.65, 0.6], [2.4, 5.3, 2.3], [3.62, 6.7, 4.35]], tips: [[5.6, 9.0, 4.9], [7.4, 8.2, 4.3], [7.2, 6.4, 1.6], [6.0, 4.8, -1.2], [3.5, 3.2, -2.6]], w: 1.15 };
const flip = ([x, y, z], s) => [x * s, y, z];
/** A point k (0..1) of the way along a run of points. */
const along = (pts, k) => {
  const q = Math.min(k, 0.9999) * (pts.length - 1), i = Math.floor(q);
  return mix(pts[i], pts[i + 1], q - i);
};
const FEATHER = [[0, 0], [0.3, 0.12], [0.5, 0.55], [0.42, 0.82], [0, 1], [-0.42, 0.82], [-0.5, 0.55], [-0.3, 0.12]];
/** A feather from a to b, w wide, facing `face`, with a tip of another colour and an eye that glows. */
function feather(add, a, b, w, face, hex, tip, eye) {
  const l = span(a, b), d = minus(b, a), t = aim(d, face), n = new THREE.Vector3(...face).normalize().toArray();
  add(hex, sheet(FEATHER.map(([x, y]) => [x * w, y * l]), 0.1), a, t);
  if (tip) add(tip, sheet(FEATHER.map(([x, y]) => [x * w * 0.74, y * l * 0.36]), 0.17), mix(a, b, 0.6), t);
  if (eye) add(eye, ball(w * 0.2, 0), mix(a, b, 0.82), t, [1, 1.3, 0.8], true);
}
function wings(g, W) {
  both((s) => {
    const add = g(s > 0 ? 'WingL' : 'WingR', [0, 0, 0]);
    const arm = W.arm.map((p) => flip(p, s)), tips = W.tips.map((p) => flip(p, s)), k = W.w / 0.72;
    const e1 = new THREE.Vector3(...minus(tips[1], arm[2])), e2 = new THREE.Vector3(...minus(tips[3], arm[2]));
    const n = e1.cross(e2).normalize().multiplyScalar(s).toArray();
    // long feathers fanned from the wrist down the arm, then a shorter row on either face
    for (let i = 0; i < 9; i++) feather(add, along([arm[2], arm[1], mix(arm[0], arm[1], 0.4)], Math.max(0, i - 2) / 6), along(tips, i / 8), W.w * 1.35, n, i % 2 ? 'd6246e' : 'a81a66', 'ffb52e', i % 2 ? undefined : '2fe0d0');
    for (const f of [1, -1]) for (let i = 0; i < 7; i++) {
      const a = plus(along([arm[2], arm[1], mix(arm[0], arm[1], 0.5)], i / 6), n, 0.12 * f * k);
      feather(add, a, plus(mix(a, along(tips, (i + 0.5) / 7), 0.55), n, 0.1 * f * k), W.w * 1.15, n, i % 2 ? 'ff7a2e' : 'ff9a2e', 'ffe07a');
    }
    rod(add, 'ffd45a', arm[0], arm[1], 0.2 * k, 0.18 * k);
    rod(add, 'ffd45a', arm[1], arm[2], 0.18 * k, 0.16 * k);
    add('ffd45a', ball(0.26 * k, 0), arm[2]);
  });
}

export function models(build) {
  // ================================================================ Firebird
  {
    const g = build(BIRD, 'gear', 0);
    wings(g, HER);
    // a crest where the horns were
    const head = g('Head', [0, 3.4, 0]);
    // one row down the middle of her head, each feather swept further back, like a cockatoo's
    [[0.85, 7.6, -0.5, 0.5], [0.35, 8.0, -1.5, 0.56], [-0.25, 7.9, -2.6, 0.6], [-0.85, 7.3, -3.5, 0.6], [-1.3, 6.4, -3.9, 0.55]].forEach(([z0, y, z, w], i) => feather(head, [0, 6.0 - Math.max(0, -z0) * 0.3, z0], [[0.3, -0.7, 0.8, -0.6, 0.2][i], y, z], w * 1.25, [1, 0, 0.35], i % 2 ? 'ff7a2e' : 'd6246e', 'ffd45a', '2fe0d0'));
    head('ffd45a', box(1.0, 0.26, 0.3), [0, 6.1, 0.75], [-0.6, 0, 0]);
    head('2fe0d0', ball(0.22, 0), [0, 6.12, 0.95], [0, 0, 0], 1, true);
    both((s) => feather(head, [1.35 * s, 4.7, 0.3], [2.25 * s, 5.5, -0.7], 0.5, [0.4 * s, 0.3, 1], 'ff9a2e', 'ffe07a'));
    // the apple, held where the flame was
    const hand = g('Flame', [2.1, 2.7, 1.3]);
    hand('ffc92e', ball(0.58, 1), [2.1, 3.2, 1.35], [0, 0, 0], [1.05, 0.95, 1.05], true);
    hand('7a4a1e', bar(0.05, 0.07, 0.4, 5), [2.1, 3.85, 1.35], [0, 0, -0.2]);
    hand('5fd06a', sheet(FEATHER.map(([x, y]) => [x * 0.34, y * 0.55]), 0.08), [2.12, 3.8, 1.35], [0, 0, -1.1]);
    // long tail plumes
    const tail = g('Tail', [0, 1.7, -1]);
    for (const [x, y, z, i] of [[2.2, 1.9, -5.0, 0], [3.4, 1.7, -4.3, 1], [0.7, 1.7, -5.2, 1], [4.0, 1.3, -3.1, 0]]) feather(tail, [0.9, 0.85, -2.7], [x, y, z], 0.85, [0, 1, 0.2], i ? 'ff7a2e' : 'd6246e', 'ffd45a', '2fe0d0');

    const d = build(`${BIRD}_dragon`, 'gear', 0);
    wings(d, DRAGON);
    const dh = d('Head', [0, 2.9, 1.7]);
    [[3.5, 7.6, 1.9], [3.0, 7.7, 0.8], [2.4, 7.1, -0.2]].forEach(([z0, y, z], i) => feather(dh, [0, 5.7, z0], [0, y, z], 0.9, [1, 0, 0], i % 2 ? 'ff7a2e' : 'd6246e', 'ffd45a', '2fe0d0'));
    const dt = d('Tail', [0, 2.1, -2.5]);
    for (const [x, y, z, i] of [[3.4, 2.4, -8.4, 0], [4.9, 2.3, -7.4, 1], [1.9, 2.0, -8.0, 1], [5.6, 1.8, -5.8, 0]]) feather(dt, [2.3, 1.3, -5.3], [x, y, z], 1.15, [0, 1, 0.2], i ? 'ff7a2e' : 'd6246e', 'ffd45a', '2fe0d0');
  }

  // ================================================================ Fossil Record
  {
    const IVORY = 'efe6d0', OLD = 'cfc3a6', DARK = '211b18', AMBER = 'ff9a1a', BRASS = 'b8862e';
    const g = build(BONE, 'gear', 0);
    const head = g('Head', [0, 3.4, 0]);
    // the skull of something larger, worn as a hood: eye sockets, nostrils, a row of teeth over her brow
    head(IVORY, ball(1.42, 1), [0, 6.1, -0.35], [0, 0, 0], [0.98, 0.66, 1.05]);
    head(IVORY, box(1.5, 0.55, 1.5), [0, 6.2, 1.15], [0.12, 0, 0]);
    head(OLD, box(1.1, 0.24, 1.2), [0, 6.55, 1.0], [0.16, 0, 0]);
    both((s) => {
      head(DARK, ball(0.4, 0), [0.78 * s, 6.5, 0.45], [0, 0, 0], [0.7, 0.8, 1]);
      head(AMBER, ball(0.17, 0), [0.98 * s, 6.58, 0.5], [0, 0, 0], 1, true);
      head(DARK, box(0.18, 0.12, 0.3), [0.34 * s, 6.52, 1.72], [0.12, 0, 0]);
      for (const z of [0.7, 1.15, 1.6]) head(IVORY, cone(0.13, 0.42, 4), [0.66 * s, 5.8, z], [PI, 0, 0]);
      head(IVORY, cone(0.13, 0.42, 4), [0.24 * s, 5.78, 1.8], [PI, 0, 0]);
    });
    const torso = g('Torso', [0, 1.7, 0]);
    // ribs that stop short of the breastbone, and a spine down her back
    for (const [y, r] of [[3.15, 1.28], [2.7, 1.42], [2.25, 1.5]]) both((s) => {
      let last = null;
      for (let k = 0; k <= 6; k++) {
        const a = 0.42 + (k / 6) * 2.4, p = [Math.sin(a) * r * s, y - 0.22 * Math.cos(a), Math.cos(a) * r];
        if (last) rod(torso, IVORY, last, p, 0.13, 0.13, 5);
        last = p;
      }
    });
    for (let k = 0; k < 6; k++) {
      const y = 3.75 - k * 0.46, z = -1.35 - 0.12 * k;
      torso(IVORY, box(0.5, 0.32, 0.4), [0, y, z]);
      torso(OLD, cone(0.18, 0.6, 4), [0, y + 0.05, z - 0.4], [-PI / 2 - 0.3, 0, 0]);
    }
    both((s) => torso(IVORY, ball(0.55, 0), [1.45 * s, 3.45, 0], [0, 0, -0.4 * s], [1.2, 0.55, 1]));
    const tail = g('Tail', [0, 1.7, -1]);
    const T = [[0.05, 1.75, -1.6], [0.15, 1.2, -2.3], [0.7, 1.02, -2.95], [1.4, 1.05, -3.3], [2.1, 1.35, -3.42]];
    T.forEach((p, k) => tail(IVORY, box(0.62 - k * 0.07, 0.42, 0.34), p, [0, k * 0.4, 0]));
    // the exhibit tag, tied to her wrist
    const arm = g('ArmR', [-1, 3, 0]);
    arm('f8f4e6', box(0.08, 0.95, 0.65), [-2.62, 1.75, 0.9], [0, 0, -0.15]);
    arm('c0392b', box(0.1, 0.12, 0.5), [-2.64, 1.95, 0.9], [0, 0, -0.15]);
    arm(DARK, box(0.1, 0.07, 0.5), [-2.62, 1.7, 0.9], [0, 0, -0.15]);
    arm(DARK, box(0.1, 0.07, 0.36), [-2.6, 1.52, 0.9], [0, 0, -0.15]);

    const d = build(`${BONE}_dragon`, 'gear', 0);
    const dt = d('Torso', [0, 2.4, -0.3]);
    for (const [z, r] of [[1.5, 1.45], [0.8, 1.6], [0.1, 1.64], [-0.6, 1.6], [-1.3, 1.45], [-2.0, 1.25]]) both((s) => {
      let last = null;
      for (let k = 0; k <= 5; k++) {
        const a = 0.12 + (k / 5) * 2.2, p = [Math.sin(a) * r * s, 2.75 + Math.cos(a) * r, z - 0.18 * k];
        if (last) rod(dt, IVORY, last, p, 0.17, 0.15, 5);
        last = p;
      }
    });
    const dh = d('Head', [0, 2.9, 1.7]);
    dh(IVORY, ball(1.12, 1), [0, 5.55, 2.75], [0, 0, 0], [1, 0.68, 0.95]);
    dh(IVORY, box(1.2, 0.5, 2.0), [0, 5.6, 4.2], [0.18, 0, 0]);
    both((s) => {
      dh(IVORY, box(0.3, 0.45, 1.5), [0.8 * s, 4.75, 4.3], [0.18, 0, 0]);
      dh(DARK, ball(0.3, 0), [0.32 * s, 5.66, 5.1], [0, 0, 0], [0.7, 0.8, 1]);
      for (const [name, x, z] of [['ArmL', 1.7, 1.35], ['LegL', 1.65, -1.55]]) {
        const l = d(s > 0 ? name : `${name.slice(0, 3)}R`, [0, 0, 0]);
        rod(l, IVORY, [(x + 0.3) * s, 2.9, z], [(x + 0.55) * s, 1.6, z + 0.2], 0.24, 0.17);
        rod(l, IVORY, [(x + 0.55) * s, 1.6, z + 0.2], [(x + 0.35) * s, 0.5, z + 0.7], 0.17, 0.22);
        l(IVORY, ball(0.32, 0), [(x + 0.56) * s, 1.6, z + 0.22]);
      }
    });
    const dtl = d('Tail', [0, 2.1, -2.5]);
    [[0, 2.45, -3.0], [0.15, 1.95, -3.9], [0.7, 1.65, -4.7], [1.6, 1.6, -5.3], [2.5, 1.75, -5.6]].forEach((p, k) => dtl(IVORY, box(0.95 - k * 0.1, 0.5, 0.45), p, [0, k * 0.35, 0]));
    // the brass stand's plaque, still bolted on
    dt(BRASS, box(0.9, 0.5, 0.12), [0, 2.35, 2.12], [0.1, 0, 0]);
  }
}
