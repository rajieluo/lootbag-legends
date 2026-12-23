// Searra's Fossil Record costume: a dragon skeleton on museum mounts, bare wing bones and all, and the dragon to match.
import { PI, box, ball, cone, both, rod } from '../model-kit.mjs';

const BONE = 'skin_searra_fossil', X = '000000_x';

export const catalog = [
  { id: BONE, type: 'skin', champion: 'searra', kit: true, name: 'Fossil Record', blurb: 'Sixty million years in the ground, six months in the museum. She did not care for the gift shop.', price: 700 },
];

export const skins = {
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

export function models(build) {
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
