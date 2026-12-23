// Jinhou's Answering Gourd: the gourd that answers back, slung over his shoulder.
import { ball, bar, box, band, both, rod, mix } from '../model-kit.mjs';

const GOURD = 'back_sage_gourd';

export const catalog = [
  { id: GOURD, type: 'back', champion: 'sage', name: 'Answering Gourd', blurb: 'If it calls your name, do not say yes. The last demon who did is still in there.', price: 300 },
];

const TAG = [-1.75, 5.05, -2.5];
export const motion = {
  [GOURD]: [{ group: 'Tag', into: 'Torso', steps: [{ k: 'swing', at: TAG, axis: [0, 0, 1], amp: 14, rate: 0.8 }] }],
};

export function models(build) {
  // ================================================================ Answering Gourd
  {
    const SKIN = '9a2fae', SKIN_HI = 'c054cf', GOLD = 'fbbf24', RED = 'dc2626', PAPER = 'ffe98a';
    const g = build(GOURD, 'gear', 0), torso = g('Torso', [0, 1.7, 0]);
    // it leans out over his right shoulder, as big as he is wide
    const A = [-0.75, 3.75, -2.25], B = [-1.75, 5.75, -2.25], tilt = [0, 0, Math.atan2(-(B[0] - A[0]), B[1] - A[1])];
    const at = (k) => mix(A, B, k);
    torso(SKIN, ball(1.35, 1), A, tilt, [1, 0.95, 1]);
    torso(SKIN, bar(0.62, 0.95, 0.9, 9), at(0.55), tilt);
    torso(SKIN_HI, ball(0.92, 1), B, tilt, [1, 0.95, 1]);
    torso(GOLD, band(0.68, 0.32, 0.18, 10), at(0.62), tilt);
    torso(SKIN_HI, bar(0.3, 0.45, 0.6, 7), at(1.42), tilt);
    torso(GOLD, band(0.28, 0.2, 0.14, 8), at(1.52), tilt);
    torso('8a5a2a', bar(0.34, 0.26, 0.45, 7), at(1.68), tilt);
    // eyes nobody painted on, glowing through the skin
    both((s) => torso('b6ff3a', box(0.42, 0.15, 0.12), [A[0] + 0.45 * s, A[1] + 0.2, A[2] - 1.28], [0, 0, 0.35 * s], 1, true));
    torso('b6ff3a', box(0.8, 0.11, 0.12), [A[0], A[1] - 0.35, A[2] - 1.25], [0, 0, 0], 1, true);
    // the cord across his chest
    torso(RED, box(0.28, 2.9, 0.16), [0.05, 2.95, 1.12], [-0.05, 0, 0.72]);
    torso(RED, box(0.28, 0.24, 2.3), [-0.95, 3.75, -0.2], [0, 0, 0]);
    const tag = g('Tag', TAG);
    rod(tag, RED, TAG, [TAG[0] - 0.1, TAG[1] - 0.5, TAG[2] - 0.75], 0.05);
    tag(PAPER, box(0.62, 1.35, 0.07), [TAG[0] - 0.15, TAG[1] - 1.1, TAG[2] - 0.95]);
    for (const [x, y, w] of [[0, 0.42, 0.4], [-0.06, 0.16, 0.26], [0.04, -0.1, 0.36], [0, -0.4, 0.4]]) tag(RED, box(w, 0.13, 0.1), [TAG[0] - 0.15 + x, TAG[1] - 1.1 + y, TAG[2] - 0.96], [0, 0, x * 2]);
  }
}
