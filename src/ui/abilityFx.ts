import Phaser from 'phaser';

/**
 * Drawn looks for abilities that used to be a plain coloured orb or an expanding ring: each champion's bolts get
 * their own shape, and the bigger casts get a short effect of their own. Flat shapes only (triangles, lines, a few
 * circles), drawn the same way as the rest of the fight: bolts into the shared projectile layer every frame, casts
 * as one short-lived Graphics that is destroyed when its tween ends.
 */

type G = Phaser.GameObjects.Graphics;
type P = { x: number; y: number };
const TAU = Math.PI * 2;

/** Points given as (along the heading, to its right) from (x, y), times `scale`. */
function frame(x: number, y: number, ang: number, scale = 1) {
  const c = Math.cos(ang) * scale, s = Math.sin(ang) * scale;
  return (along: number, side = 0): P => ({ x: x + c * along - s * side, y: y + s * along + c * side });
}
const tri = (g: G, a: P, b: P, c: P) => g.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
const line = (g: G, a: P, b: P) => g.lineBetween(a.x, a.y, b.x, b.y);
const poly = (pts: P[]) => pts.map((p) => new Phaser.Math.Vector2(p.x, p.y));
const arc = (g: G, x: number, y: number, r: number, a0: number, a1: number) => g.beginPath().arc(x, y, r, a0, a1, false).strokePath();

/** A star with `n` points: outer radius R, inner radius R * inner. */
function starPts(x: number, y: number, R: number, n: number, inner: number, turn: number): P[] {
  const pts: P[] = [];
  for (let k = 0; k < n * 2; k++) {
    const a = turn + (k * Math.PI) / n, r = k % 2 ? R * inner : R;
    pts.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r });
  }
  return pts;
}

// ---------- bolts (drawn every frame; `t` is the fight clock, `n` tells bolts in flight apart) ----------

/** Lyra's basic attack: a twinkling four-point star with a comet tail. */
export function starBolt(g: G, x: number, y: number, ang: number, t: number, n: number) {
  const at = frame(x, y, ang);
  g.fillStyle(0xa78bfa, 0.28);
  tri(g, at(0, 8), at(0, -8), at(-52, 0));
  g.fillStyle(0xddd6fe, 0.6);
  tri(g, at(0, 4), at(0, -4), at(-32, 0));
  g.fillStyle(0xa78bfa, 0.22).fillCircle(x, y, 13);
  const R = 12 * (1 + 0.18 * Math.sin(t * 22 + n));
  g.fillStyle(0xede9fe, 1).fillPoints(poly(starPts(x, y, R, 4, 0.3, t * 3 + n)), true);
  g.fillStyle(0xffffff, 1).fillPoints(poly(starPts(x, y, R * 0.45, 4, 0.5, t * 3 + n + Math.PI / 4)), true);
}

/** Arcane Lance: a long crystal spearhead with swept fins, a ribbon tail and sparks winding around its wake. */
export function arcaneLance(g: G, x: number, y: number, ang: number, t: number, n: number) {
  const at = frame(x, y, ang);
  g.lineStyle(20, 0xe879f9, 0.16);
  line(g, at(-76), at(8));
  g.fillStyle(0xd946ef, 0.35);
  tri(g, at(-20, 8), at(-20, -8), at(-96, 0));
  // fins
  g.fillStyle(0xc026d3, 1);
  tri(g, at(-20, 4), at(-42, 16), at(-34, 3));
  tri(g, at(-20, -4), at(-42, -16), at(-34, -3));
  // crystal head, with a pale facet down the middle
  const head = [at(16), at(-6, 9), at(-30, 4), at(-42), at(-30, -4), at(-6, -9)];
  g.fillStyle(0xf0abfc, 1).fillPoints(poly(head), true);
  g.lineStyle(1.5, 0x86198f, 1).strokePoints(poly(head), true, true);
  g.fillStyle(0xfdf4ff, 0.9).fillPoints(poly([at(11), at(-6, 3.5), at(-34), at(-6, -3.5)]), true);
  // sparks winding around the wake
  for (let k = 0; k < 3; k++) {
    const p = at(-52 - k * 15, Math.sin(t * 18 + k * 1.3 + n) * 9);
    g.fillStyle(0xfdf4ff, 0.85 - k * 0.22).fillPoints(poly(starPts(p.x, p.y, 4.5 - k, 2, 0.45, ang)), true);
  }
}

/** Twin Fangs: two hooked violet blades flying side by side, edges lit cyan, trailing shadow. */
export function twinFangs(g: G, x: number, y: number, ang: number, t: number, n: number) {
  const at = frame(x, y, ang, 1.3);
  g.lineStyle(22, 0x8b5cf6, 0.2);
  line(g, at(-60), at(6));
  for (const sd of [1, -1]) {
    const o = sd * (9 + 2 * Math.sin(t * 20 + n));
    g.fillStyle(0x7c3aed, 0.4);
    tri(g, at(-12, o + 5), at(-12, o - 5), at(-64, o));
    const tip = at(15, o - sd * 4), belly = at(-3, o + sd * 6), heel = at(-22, o + sd * 3), spine = at(-8, o - sd * 2);
    g.fillStyle(0xa78bfa, 1).fillPoints(poly([tip, belly, heel, spine]), true);
    g.lineStyle(2, 0x67e8f9, 0.95);
    line(g, heel, belly);
    line(g, belly, tip);
  }
}

/** Fireblast: a teardrop fireball with flickering tongues behind it and embers falling away. */
export function fireball(g: G, x: number, y: number, ang: number, t: number, n: number) {
  const at = frame(x, y, ang);
  const R = 13;
  g.fillStyle(0xff7a1a, 0.18).fillCircle(x, y, R * 1.9);
  g.fillStyle(0xdc2626, 0.75);
  for (const k of [-1, 0, 1]) {
    const L = (k ? 40 : 56) + 9 * Math.sin(t * 22 + k * 2 + n);
    tri(g, at(-2, k * 8 - 6), at(-2, k * 8 + 6), at(-L, k * 6 + 4 * Math.sin(t * 15 + k)));
  }
  g.fillStyle(0xff7a1a, 1).fillCircle(x, y, R);
  tri(g, at(0, R * 0.85), at(0, -R * 0.85), at(-36));
  g.fillStyle(0xffd84d, 1).fillCircle(x, y, R * 0.62);
  tri(g, at(0, R * 0.5), at(0, -R * 0.5), at(-22));
  g.fillStyle(0xfffbeb, 1).fillCircle(x, y, R * 0.3);
  for (let k = 0; k < 4; k++) {
    const f = ((t * 1.8 + k * 0.27 + n * 0.13) % 1 + 1) % 1;
    const p = at(-26 - f * 50, ((k * 37) % 19) - 9 + f * 6);
    g.fillStyle(0xfde047, 1 - f).fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
  }
}

/** Hektor's Field Shot: a spinning cyan core in two orbiting arcs, dragging a crackle of lightning. */
export function fieldShot(g: G, x: number, y: number, ang: number, t: number) {
  const at = frame(x, y, ang);
  g.fillStyle(0x22d3ee, 0.2 + 0.1 * Math.sin(t * 25)).fillCircle(x, y, 24);
  const flip = Math.floor(t * 20) % 2 ? 1 : -1;
  const bolt = [at(-8)];
  for (let i = 1; i <= 5; i++) bolt.push(at(-8 - i * 13, (i % 2 ? 8 : -8) * flip * (1 - i * 0.1)));
  g.lineStyle(5, 0x22d3ee, 0.55).strokePoints(poly(bolt), false, false);
  g.lineStyle(2, 0xecfeff, 0.95).strokePoints(poly(bolt), false, false);
  g.lineStyle(3, 0xa5f3fc, 0.9);
  arc(g, x, y, 18, t * 10, t * 10 + 1.5);
  arc(g, x, y, 18, t * 10 + Math.PI, t * 10 + Math.PI + 1.5);
  g.fillStyle(0x22d3ee, 1).fillPoints(poly(starPts(x, y, 12, 3, 0.9, t * 6)), true);
  g.fillStyle(0xecfeff, 0.95).fillCircle(x, y, 5);
}

/** Hektor's basic attack: a small violet plasma dart. */
export function plasmaBolt(g: G, x: number, y: number, ang: number, t: number, n: number) {
  const at = frame(x, y, ang, 1.5);
  g.lineStyle(16, 0x8b5cf6, 0.22);
  line(g, at(-34), at(4));
  g.fillStyle(0x8b5cf6, 0.5);
  tri(g, at(-4, 5), at(-4, -5), at(-40 - 5 * Math.sin(t * 30 + n), 0));
  g.fillStyle(0xc4b5fd, 1).fillPoints(poly([at(12), at(0, 6), at(-10), at(0, -6)]), true);
  g.fillStyle(0xffffff, 0.95).fillPoints(poly([at(7), at(0, 2.5), at(-5), at(0, -2.5)]), true);
}

/** Fizzwick's basic attack: a brass-tipped dart with green flights and a sputtering fuse spark at the back. */
export function dart(g: G, x: number, y: number, ang: number, t: number, n: number) {
  const at = frame(x, y, ang, 1.5);
  g.lineStyle(4, 0xcbd5e1, 1);
  line(g, at(-30), at(-8));
  g.fillStyle(0xfbbf24, 1);
  tri(g, at(0), at(-11, 4.5), at(-11, -4.5));
  g.fillStyle(0x4ade80, 1);
  tri(g, at(-22), at(-34, 7), at(-30));
  tri(g, at(-22), at(-34, -7), at(-30));
  const spark = Math.floor(t * 24 + n) % 3;
  g.fillStyle(spark ? 0xfde047 : 0xffffff, 1).fillPoints(poly(starPts(at(-36).x, at(-36).y, 4 + spark * 1.5, 4, 0.35, t * 9)), true);
}

/** Any other bolt: the old glowing orb, with a short tail so it reads as flying. */
export function comet(g: G, x: number, y: number, ang: number, r: number, color: number) {
  const at = frame(x, y, ang);
  g.fillStyle(color, 0.3);
  tri(g, at(0, r), at(0, -r), at(-r * 4.5));
  g.fillStyle(color, 0.25).fillCircle(x, y, r * 2);
  g.fillStyle(color, 1).fillCircle(x, y, r);
  g.fillStyle(0xffffff, 0.9).fillCircle(x, y, r * 0.45);
}

// ---------- casts (one Graphics each, gone when the tween ends) ----------

/** Runs `paint(k, g)` with k going 0 to 1 over `ms`, on a fresh Graphics at `depth`. */
function play(scene: Phaser.Scene, depth: number, ms: number, paint: (k: number, g: G) => void, ease = 'Cubic.easeOut') {
  const g = scene.add.graphics().setDepth(depth);
  const o = { k: 0 };
  scene.tweens.add({
    targets: o, k: 1, duration: ms, ease,
    onUpdate: () => { g.clear(); paint(o.k, g); },
    onComplete: () => g.destroy(),
  });
}

/** Repulse: a gust bursting out to the skill's reach: broken rings turning against each other, wind streaks, and a bright front toward the enemy. */
export function gustBurst(scene: Phaser.Scene, x: number, y: number, r0: number, R: number, toFoe: number) {
  play(scene, 9, 480, (k, g) => {
    const r = r0 + (R - r0) * k, a = 1 - k;
    g.fillStyle(0x67e8f9, 0.2 * a).fillCircle(x, y, r);
    g.lineStyle(2, 0xa5f3fc, 0.75 * a);
    for (let i = 0; i < 14; i++) {
      const ai = (i * TAU) / 14 + 0.25 * Math.sin(i * 5);
      const c = Math.cos(ai), s = Math.sin(ai), from = r * (0.5 + 0.1 * (i % 3));
      g.lineBetween(x + c * from, y + s * from, x + c * r * 0.93, y + s * r * 0.93);
    }
    g.lineStyle(7, 0x67e8f9, a);
    for (let i = 0; i < 4; i++) arc(g, x, y, r, k * 1.2 + (i * TAU) / 4, k * 1.2 + (i * TAU) / 4 + 1.05);
    g.lineStyle(3, 0xe0f2fe, 0.8 * a);
    for (let i = 0; i < 5; i++) arc(g, x, y, r * 0.72, -k * 1.6 + (i * TAU) / 5, -k * 1.6 + (i * TAU) / 5 + 0.8);
    g.lineStyle(10, 0xffffff, 0.6 * a);
    arc(g, x, y, r + 8, toFoe - 0.6, toFoe + 0.6);
  });
}

/** Shadowstep: a puff of dark smoke where Kesh lands, shards of shadow spinning out of it and a pale crescent cutting through. */
export function shadowBurst(scene: Phaser.Scene, x: number, y: number, R: number) {
  const turn = Math.random() * TAU;
  play(scene, 9, 440, (k, g) => {
    const a = 1 - k;
    for (let i = 0; i < 7; i++) {
      const ai = turn + (i * TAU) / 7, d = R * (0.35 + 0.65 * k);
      g.fillStyle(i % 2 ? 0x2e1065 : 0x4c1d95, 0.7 * a).fillCircle(x + Math.cos(ai) * d, y + Math.sin(ai) * d, R * 0.36 * (1 - 0.5 * k));
    }
    g.fillStyle(0xddd6fe, 0.5 * a * a).fillCircle(x, y, R * 0.5 * a);
    for (let i = 0; i < 6; i++) {
      const ai = turn + 0.5 + (i * TAU) / 6, d = R * (0.4 + 0.9 * k);
      const cx = x + Math.cos(ai) * d, cy = y + Math.sin(ai) * d, sz = 12 * a + 3, rot = ai + k * 4;
      g.fillStyle(0xa78bfa, a).fillTriangle(
        cx + Math.cos(rot) * sz, cy + Math.sin(rot) * sz,
        cx + Math.cos(rot + 2.4) * sz * 0.6, cy + Math.sin(rot + 2.4) * sz * 0.6,
        cx + Math.cos(rot - 2.4) * sz * 0.6, cy + Math.sin(rot - 2.4) * sz * 0.6);
    }
    g.lineStyle(5, 0xc4b5fd, a);
    arc(g, x, y, R * 0.62, turn, turn + Math.min(1, k * 1.6) * Math.PI * 1.2);
  });
}

/** Quickdraw: speed lines whirl around Wren (they follow her) while chevrons rise off her. */
export function quickdraw(scene: Phaser.Scene, pos: () => P, r0: number) {
  play(scene, 9, 520, (k, g) => {
    const { x, y } = pos();
    const a = 1 - k * k;
    g.fillStyle(0xfacc15, 0.16 * a).fillCircle(x, y, r0 + 14);
    g.lineStyle(5, 0xfacc15, a);
    for (let i = 0; i < 3; i++) arc(g, x, y, r0 + 10 + 6 * k, k * 13 + (i * TAU) / 3, k * 13 + (i * TAU) / 3 + 1.1);
    g.lineStyle(3, 0xfef08a, 0.85 * a);
    for (let i = 0; i < 3; i++) arc(g, x, y, r0 + 22 + 8 * k, -k * 10 + (i * TAU) / 3, -k * 10 + (i * TAU) / 3 + 0.8);
    for (let i = 0; i < 5; i++) {
      const ki = Math.min(1, Math.max(0, (k - i * 0.07) / 0.72));
      if (ki <= 0) continue;
      const cx = x + (i - 2) * r0 * 0.55, cy = y + r0 * 0.3 - (r0 + 46) * ki - (i % 2) * 10;
      g.lineStyle(4, 0xfffbeb, (1 - ki) * 0.95);
      g.beginPath().moveTo(cx - 8, cy + 7).lineTo(cx, cy - 3).lineTo(cx + 8, cy + 7).strokePath();
    }
  });
}

/** Gorge: a set of jaws snaps shut in front of the caster (they follow her), toward the enemy. */
export function biteJaws(scene: Phaser.Scene, pos: () => P, foe: () => P, R: number) {
  play(scene, 14, 420, (k, g) => {
    const c = pos(), f = foe();
    const ang = Math.atan2(f.y - c.y, f.x - c.x);
    const at = frame(c.x + Math.cos(ang) * R * 0.95, c.y + Math.sin(ang) * R * 0.95, ang);
    const shut = Math.min(1, k / 0.4), a = 1 - Math.max(0, k - 0.55) / 0.45;
    const h = R * 0.6, L = R * 1.7, gap = R * 0.95 * (1 - shut * shut);
    const o = at(0);
    g.fillStyle(0xfbbf24, 0.22 * a).fillCircle(o.x, o.y, R * 0.95);
    for (const sd of [1, -1]) {
      // gum line, then four teeth pointing at the other jaw (the two in the middle are the fangs)
      g.lineStyle(9, 0x991b1b, a);
      line(g, at(-L / 2, sd * (gap + h)), at(L / 2, sd * (gap + h)));
      for (let i = 0; i < 4; i++) {
        const x0 = -L / 2 + (i * L) / 4, x1 = x0 + L / 4, len = i === 1 || i === 2 ? h : h * 0.7;
        const b0 = at(x0 + 2, sd * (gap + h)), b1 = at(x1 - 2, sd * (gap + h)), tip = at((x0 + x1) / 2, sd * (gap + h - len));
        g.fillStyle(0xfff7ed, a).fillTriangle(b0.x, b0.y, b1.x, b1.y, tip.x, tip.y);
        g.lineStyle(1.5, 0x92400e, a).strokeTriangle(b0.x, b0.y, b1.x, b1.y, tip.x, tip.y);
      }
    }
    if (shut >= 1) {
      // the snap: a short burst of gold lines from the bite
      const s = (k - 0.4) / 0.6;
      g.lineStyle(4, 0xfde047, 1 - s);
      for (let i = 0; i < 8; i++) {
        const ai = ang + (i * TAU) / 8 + 0.4, d0 = R * (0.3 + 0.6 * s), d1 = d0 + R * 0.4;
        g.lineBetween(o.x + Math.cos(ai) * d0, o.y + Math.sin(ai) * d0, o.x + Math.cos(ai) * d1, o.y + Math.sin(ai) * d1);
      }
    }
  }, 'Linear');
}

/** Ironclad Challenge: a jagged red war-cry ring with iron spikes pointing back at Brakka, and cracks in the floor. */
export function challengeRoar(scene: Phaser.Scene, x: number, y: number, r0: number, R: number) {
  const turn = Math.random() * TAU;
  play(scene, 9, 560, (k, g) => {
    const r = r0 + (R - r0) * k, a = 1 - k;
    g.fillStyle(0xef4444, 0.28 * a).fillCircle(x, y, r);
    g.lineStyle(3, 0x450a0a, 0.8 * a);
    for (let i = 0; i < 6; i++) {
      const ai = turn + (i * TAU) / 6;
      const pts: P[] = [];
      for (let j = 0; j <= 4; j++) {
        const d = r0 + (r * 0.7 - r0) * (j / 4), w = ai + (j % 2 ? 0.09 : -0.09);
        pts.push({ x: x + Math.cos(w) * d, y: y + Math.sin(w) * d });
      }
      g.strokePoints(poly(pts), false, false);
    }
    for (let i = 0; i < 8; i++) {
      const ai = turn + 0.3 + (i * TAU) / 8;
      const b0 = { x: x + Math.cos(ai - 0.11) * r, y: y + Math.sin(ai - 0.11) * r }, b1 = { x: x + Math.cos(ai + 0.11) * r, y: y + Math.sin(ai + 0.11) * r };
      const tip = { x: x + Math.cos(ai) * r * 0.7, y: y + Math.sin(ai) * r * 0.7 };
      g.fillStyle(0x9ca3af, a).fillTriangle(b0.x, b0.y, b1.x, b1.y, tip.x, tip.y);
      g.lineStyle(2, 0x7f1d1d, a).strokeTriangle(b0.x, b0.y, b1.x, b1.y, tip.x, tip.y);
    }
    g.lineStyle(7, 0xef4444, a).strokePoints(poly(starPts(x, y, r, 20, 0.92, turn + k * 0.5)), true, true);
    g.lineStyle(3, 0xfecaca, 0.9 * a).strokePoints(poly(starPts(x, y, r * 0.84, 20, 0.94, turn - k * 0.5)), true, true);
  });
}

/** Landslide: the ground heaves out to the ult's reach and two rings of stone shards burst up as the wave passes them. */
export function landslide(scene: Phaser.Scene, x: number, y: number, r0: number, R: number) {
  const turn = Math.random() * TAU;
  play(scene, 9, 640, (k, g) => {
    const r = r0 + (R - r0) * k, a = 1 - k;
    g.fillStyle(0xa16207, 0.32 * a).fillCircle(x, y, r);
    g.lineStyle(9, 0xd6a76c, a).strokeCircle(x, y, r);
    g.lineStyle(4, 0x5c3a1a, a).strokeCircle(x, y, Math.max(1, r - 9));
    for (let i = 0; i < 14; i++) {
      const outer = i % 2 === 0;
      const d = r0 + (R - r0) * (outer ? 0.86 : 0.5), ai = turn + (i * TAU) / 14;
      // each shard rises as the wave reaches it, then sinks back
      const ki = Math.min(1, Math.max(0, (k - (outer ? 0.3 : 0.08)) / 0.6));
      if (ki <= 0 || ki >= 1) continue;
      const up = Math.sin(Math.PI * Math.min(1, ki * 1.5) / 1.5), h = (outer ? 44 : 32) * up, w = outer ? 13 : 10;
      const at = frame(x + Math.cos(ai) * d, y + Math.sin(ai) * d, ai);
      const tip = at(h, (i % 3 - 1) * 4);
      g.fillStyle(0x5b4e42, 1);
      tri(g, at(0, w), at(0, -w), tip);
      g.fillStyle(0x8a7a66, 1);
      tri(g, at(0, w), at(0, 0), tip);
      g.lineStyle(2, 0xb3a58f, 0.9);
      line(g, at(0, w), tip);
    }
  });
}

/** Starfall: gold stars fling out of Lyra and wheel away as the ultimate begins. */
export function starBurst(scene: Phaser.Scene, x: number, y: number, R: number) {
  const turn = Math.random() * TAU;
  play(scene, 9, 600, (k, g) => {
    const a = 1 - k;
    g.lineStyle(5, 0xfde047, a).strokePoints(poly(starPts(x, y, R * k, 8, 0.82, turn + k)), true, true);
    g.lineStyle(2, 0xfffbeb, 0.8 * a).strokePoints(poly(starPts(x, y, R * k * 0.7, 8, 0.82, turn - k)), true, true);
    for (let i = 0; i < 7; i++) {
      const ai = turn + (i * TAU) / 7 + k * 0.8, d = R * (0.15 + 0.8 * k);
      const cx = x + Math.cos(ai) * d, cy = y + Math.sin(ai) * d;
      const pts = poly(starPts(cx, cy, 15 * (1 - 0.4 * k), 5, 0.45, k * 7 + i));
      g.fillStyle(0xfde047, a).fillPoints(pts, true);
      g.lineStyle(2, 0x92400e, a).strokePoints(pts, true, true);
    }
  });
}

/** A mine going off: a white flash star, a lobed fireball, flying debris, then smoke where the fire was. */
export function blast(scene: Phaser.Scene, x: number, y: number, radius: number, big: boolean) {
  const turn = Math.random() * TAU;
  play(scene, 17, big ? 560 : 420, (k, g) => {
    const r = 10 + (radius - 10) * k, a = 1 - k;
    if (k > 0.3) {
      const s = (k - 0.3) / 0.7;
      for (let i = 0; i < 5; i++) {
        const ai = turn + 0.6 + (i * TAU) / 5;
        g.fillStyle(0x3f3f46, 0.4 * (1 - s)).fillCircle(x + Math.cos(ai) * r * 0.62, y + Math.sin(ai) * r * 0.62 - 14 * s, r * 0.27);
      }
    }
    for (let i = 0; i < 6; i++) {
      const ai = turn + (i * TAU) / 6;
      g.fillStyle(i % 2 ? 0xff7a1a : 0xea580c, 0.6 * a).fillCircle(x + Math.cos(ai) * r * 0.48, y + Math.sin(ai) * r * 0.48, r * 0.42);
    }
    g.fillStyle(0xffd84d, 0.85 * a).fillCircle(x, y, r * 0.58);
    g.lineStyle(3, 0xffb347, a);
    for (let i = 0; i < 10; i++) {
      const ai = turn + 0.2 + (i * TAU) / 10, d0 = r * (0.65 + 0.1 * (i % 3)), d1 = r * 1.12;
      g.lineBetween(x + Math.cos(ai) * d0, y + Math.sin(ai) * d0, x + Math.cos(ai) * d1, y + Math.sin(ai) * d1);
    }
    g.lineStyle(5, 0xfff1c2, a).strokeCircle(x, y, r);
    if (k < 0.4) g.fillStyle(0xfffbeb, 1 - k / 0.4).fillPoints(poly(starPts(x, y, r * 1.2, 10, 0.5, turn)), true);
  });
}

// ---------- item procs and form changes ----------

/** A spell shield eating a hit: a hexagon of pale glass flashes around the fighter, then breaks into shards. */
export function spellBlock(scene: Phaser.Scene, pos: () => P, R: number) {
  const turn = Math.random() * TAU;
  play(scene, 14, 460, (k, g) => {
    const { x, y } = pos();
    const hold = Math.min(1, k / 0.35), brk = Math.max(0, (k - 0.35) / 0.65), a = 1 - brk;
    const r = R + 6 + 8 * hold;
    const hex = starPts(x, y, r, 3, 1, turn);
    if (brk <= 0) {
      g.fillStyle(0x93c5fd, 0.3 * (1 - hold * 0.5)).fillPoints(poly(hex), true);
      g.lineStyle(5, 0xdbeafe, 1).strokePoints(poly(hex), true, true);
      g.lineStyle(2, 0x93c5fd, 0.8);
      for (let i = 0; i < 3; i++) line(g, hex[i], hex[i + 3]);
    }
    // each side of the hexagon flies off as a shard
    for (let i = 0; i < 6; i++) {
      const p0 = hex[i], p1 = hex[(i + 1) % 6];
      const ai = Math.atan2((p0.y + p1.y) / 2 - y, (p0.x + p1.x) / 2 - x), d = brk * 46;
      const dx = Math.cos(ai) * d, dy = Math.sin(ai) * d;
      const inner = { x: x + (p0.x + p1.x - 2 * x) * 0.36 + dx, y: y + (p0.y + p1.y - 2 * y) * 0.36 + dy };
      if (brk > 0) g.fillStyle(0xbfdbfe, 0.55 * a).fillTriangle(p0.x + dx, p0.y + dy, p1.x + dx, p1.y + dy, inner.x, inner.y);
      if (brk > 0) g.lineStyle(3, 0xeff6ff, a).lineBetween(p0.x + dx, p0.y + dy, p1.x + dx, p1.y + dy);
    }
    // a glint sweeping across the glass
    if (brk <= 0) {
      const s = -r + 2 * r * hold;
      g.lineStyle(4, 0xffffff, 0.8).lineBetween(x + s - 8, y + r * 0.5, x + s + 8, y - r * 0.5);
    }
  }, 'Linear');
}

/** A snare trap closing: a ring of steel teeth clamps in on the target and holds. */
export function snareClamp(scene: Phaser.Scene, pos: () => P, R: number) {
  play(scene, 14, 560, (k, g) => {
    const { x, y } = pos();
    const shut = Math.min(1, k / 0.3), a = 1 - Math.max(0, k - 0.6) / 0.4;
    const r = R + 8 + 34 * (1 - shut * shut);
    g.lineStyle(7, 0x6b7280, a).strokeCircle(x, y, r + 6);
    g.lineStyle(2, 0xe5e7eb, a).strokeCircle(x, y, r + 9);
    for (let i = 0; i < 12; i++) {
      const ai = (i * TAU) / 12;
      const at = frame(x + Math.cos(ai) * (r + 4), y + Math.sin(ai) * (r + 4), ai + Math.PI);
      g.fillStyle(i % 2 ? 0xd1d5db : 0xf3f4f6, a);
      tri(g, at(0, 7), at(0, -7), at(15));
      g.lineStyle(1.5, 0x374151, a);
      line(g, at(0, 7), at(15));
    }
    if (shut >= 1 && k < 0.55) {
      const s = (k - 0.3) / 0.25;
      g.lineStyle(3, 0xffffff, 1 - s);
      for (let i = 0; i < 6; i++) {
        const ai = (i * TAU) / 6 + 0.26;
        g.lineBetween(x + Math.cos(ai) * (r + 12), y + Math.sin(ai) * (r + 12), x + Math.cos(ai) * (r + 24 + 14 * s), y + Math.sin(ai) * (r + 24 + 14 * s));
      }
    }
  }, 'Linear');
}

/** A crown of flame tongues around a fighter: `n` of them, flickering as `k` runs; `hot` is 0 (red rage) to 1 (dragon fire). */
function flameCrown(g: G, x: number, y: number, r: number, len: number, n: number, k: number, a: number, hot: boolean) {
  for (let i = 0; i < n; i++) {
    const ai = (i * TAU) / n + k * (hot ? 0.9 : 0.3);
    const L = len * (0.7 + 0.3 * Math.sin(k * 22 + i * 2.1));
    const at = frame(x + Math.cos(ai) * r, y + Math.sin(ai) * r, ai);
    const w = (TAU * r) / n * 0.55;
    g.fillStyle(hot ? 0xea580c : 0xb91c1c, 0.85 * a);
    tri(g, at(0, w), at(0, -w), at(L, (i % 2 ? 1 : -1) * w * 0.5));
    g.fillStyle(hot ? 0xfde047 : 0xf87171, 0.9 * a);
    tri(g, at(0, w * 0.5), at(0, -w * 0.5), at(L * 0.55));
  }
}

/** Going berserk: a red crown of rage flares twice around the fighter (it follows them), with sharp brow marks above. */
export function rage(scene: Phaser.Scene, pos: () => P, R: number) {
  play(scene, 9, 680, (k, g) => {
    const { x, y } = pos();
    const a = 1 - k * k, pulse = Math.abs(Math.sin(k * Math.PI * 2));
    g.fillStyle(0xdc2626, 0.3 * a).fillCircle(x, y, R + 12 + 10 * pulse);
    flameCrown(g, x, y, R + 2, 22 + 22 * pulse, 12, k, a, false);
    g.lineStyle(5, 0xfecaca, a);
    for (const sd of [1, -1]) {
      const cx = x + sd * R * 0.45, cy = y - R - 22 - 10 * pulse;
      g.lineBetween(cx - sd * 12, cy + 9, cx + sd * 12, cy - 5);
    }
  }, 'Linear');
}

/** Dragonborn: fire bursts out of Searra in a wheeling crown, and two wings of flame snap open. */
export function dragonRoar(scene: Phaser.Scene, pos: () => P, R: number, reach: number) {
  play(scene, 9, 620, (k, g) => {
    const { x, y } = pos();
    const a = 1 - k, r = R + (reach - R) * k;
    g.fillStyle(0xff7a1a, 0.3 * a).fillCircle(x, y, r);
    g.lineStyle(6, 0xffd84d, a).strokePoints(poly(starPts(x, y, r, 16, 0.9, k * 1.4)), true, true);
    flameCrown(g, x, y, R + (r - R) * 0.45, 46 * (1 - 0.4 * k), 14, k, a, true);
    // wings: three long feathers a side, fanning up and out
    const open = Math.min(1, k / 0.35);
    for (const sd of [1, -1]) {
      for (let i = 0; i < 3; i++) {
        const ang = -Math.PI / 2 + sd * (0.5 + i * 0.45) * open;
        const at = frame(x + sd * R * 0.5, y - R * 0.2, ang);
        const L = (R * 2.4 - i * R * 0.35) * (0.5 + 0.5 * open);
        g.fillStyle(i % 2 ? 0xff7a1a : 0xdc2626, 0.9 * a);
        tri(g, at(0, 9), at(0, -9), at(L, sd * 10));
        g.fillStyle(0xfde047, 0.8 * a);
        tri(g, at(0, 4), at(0, -4), at(L * 0.6, sd * 5));
      }
    }
  });
}

/** Coming back from death: a shaft of light from above, wings unfolding, a halo and rising motes (it follows the fighter). */
export function reviveLight(scene: Phaser.Scene, pos: () => P, R: number, top: number) {
  play(scene, 14, 950, (k, g) => {
    const { x, y } = pos();
    const a = k < 0.15 ? k / 0.15 : 1 - Math.max(0, k - 0.55) / 0.45;
    const w = R * (1.5 - 0.5 * k);
    g.fillStyle(0xfde68a, 0.2 * a).fillRect(x - w, top, w * 2, y - top);
    g.fillStyle(0xfffbeb, 0.3 * a).fillRect(x - w * 0.45, top, w * 0.9, y - top);
    g.fillStyle(0xfde68a, 0.3 * a).fillEllipse(x, y + R * 0.6, R * 3.2, R * 1.1);
    const open = Math.min(1, k / 0.4);
    for (const sd of [1, -1]) {
      for (let i = 0; i < 4; i++) {
        const ang = sd > 0 ? -0.15 - i * 0.36 * open : Math.PI + 0.15 + i * 0.36 * open;
        const at = frame(x + sd * R * 0.7, y, ang);
        const L = (R * 1.9 - i * R * 0.28) * (0.4 + 0.6 * open);
        g.fillStyle(0xfffbeb, 0.95 * a);
        tri(g, at(0, 8), at(0, -8), at(L, -sd * 6));
        g.lineStyle(1.5, 0xd97706, 0.8 * a);
        line(g, at(0, sd * 8), at(L, -sd * 6));
      }
    }
    g.lineStyle(5, 0xfde047, a).strokeEllipse(x, y - R - 16 - 8 * k, R * 1.3, R * 0.36);
    for (let i = 0; i < 6; i++) {
      const f = (k * 1.4 + i / 6) % 1;
      const px = x + ((i * 53) % 37 - 18) * (R / 18), py = y + R - f * (R * 2 + 70);
      g.fillStyle(0xffffff, (1 - f) * a).fillPoints(poly(starPts(px, py, 6, 4, 0.35, 0)), true);
    }
  }, 'Linear');
}

/** Veil: arms of shadow wind in around Kesh under a thin crescent moon (it follows them). */
export function veilShroud(scene: Phaser.Scene, pos: () => P, R: number) {
  play(scene, 9, 560, (k, g) => {
    const { x, y } = pos();
    const a = 1 - k * k, r = R + 30 - 20 * k;
    g.fillStyle(0x2e1065, 0.4 * a).fillCircle(x, y, r);
    for (let i = 0; i < 4; i++) {
      const a0 = k * 5 + (i * TAU) / 4;
      const pts: P[] = [];
      for (let j = 0; j <= 8; j++) {
        const f = j / 8, ai = a0 + f * 2.1, d = r * (1.25 - 0.5 * f);
        pts.push({ x: x + Math.cos(ai) * d, y: y + Math.sin(ai) * d });
      }
      g.lineStyle(8, 0x4c1d95, 0.8 * a).strokePoints(poly(pts), false, false);
      g.lineStyle(2.5, 0xa78bfa, 0.9 * a).strokePoints(poly(pts), false, false);
    }
    // crescent: a pale disc with a bite taken out by a dark one
    const mx = x + R * 0.9, my = y - R - 14 - 8 * k;
    g.fillStyle(0xddd6fe, a).fillCircle(mx, my, 11);
    g.fillStyle(0x1e1b4b, a).fillCircle(mx + 5, my - 3, 9);
  }, 'Linear');
}

/** Stasis: the fighter is sealed in a golden crystal for as long as it lasts (it follows them), with a glint running across it. */
export function stasisCrystal(scene: Phaser.Scene, pos: () => P, R: number, ms: number) {
  play(scene, 14, ms, (k, g) => {
    const { x, y } = pos();
    const grow = Math.min(1, (k * ms) / 160), a = Math.min(1, ((1 - k) * ms) / 220);
    const r = (R + 16) * (0.6 + 0.4 * grow);
    // a tall six-sided gem: points at top and bottom
    const gem = [{ x, y: y - r * 1.25 }, { x: x + r * 0.95, y: y - r * 0.5 }, { x: x + r * 0.95, y: y + r * 0.5 }, { x, y: y + r * 1.25 }, { x: x - r * 0.95, y: y + r * 0.5 }, { x: x - r * 0.95, y: y - r * 0.5 }];
    g.fillStyle(0xfde68a, 0.26 * a).fillPoints(poly(gem), true);
    g.fillStyle(0xfffbeb, 0.2 * a).fillPoints(poly([gem[0], gem[1], { x, y: y - r * 0.2 }, gem[5]]), true);
    g.lineStyle(4, 0xfbbf24, a).strokePoints(poly(gem), true, true);
    g.lineStyle(2, 0xfef3c7, 0.85 * a);
    line(g, gem[5], { x, y: y - r * 0.2 });
    line(g, gem[1], { x, y: y - r * 0.2 });
    line(g, { x, y: y - r * 0.2 }, gem[3]);
    const s = ((k * ms) / 700) % 1, gx = x - r + 2 * r * s;
    g.lineStyle(4, 0xffffff, 0.75 * a * Math.sin(Math.PI * s)).lineBetween(gx - 9, y + r * 0.45, gx + 9, y - r * 0.45);
  }, 'Linear');
}

/** A Growth stack: stone chips push out around Pebble's new edge inside a ring of dust. */
export function growthChips(scene: Phaser.Scene, pos: () => P, R: number) {
  const turn = Math.random() * TAU;
  play(scene, 9, 460, (k, g) => {
    const { x, y } = pos();
    const a = 1 - k;
    g.lineStyle(6, 0xd6b370, a).strokeCircle(x, y, R + 6 + 16 * k);
    for (let i = 0; i < 9; i++) {
      const ai = turn + (i * TAU) / 9;
      const at = frame(x + Math.cos(ai) * (R + 2 + 10 * k), y + Math.sin(ai) * (R + 2 + 10 * k), ai);
      const h = (i % 2 ? 26 : 18) * Math.sin(Math.PI * Math.min(1, k * 1.3) * 0.8 + 0.3);
      g.fillStyle(0x5b4e42, a);
      tri(g, at(0, 9), at(0, -9), at(h));
      g.fillStyle(0xb3a58f, a);
      tri(g, at(0, 9), at(0, 0), at(h));
    }
  });
}

/** A coin seen flat on: gold disc, darker rim, a pale glint. */
function coin(g: G, x: number, y: number, r: number, squash: number, a: number) {
  g.fillStyle(0xb45309, a).fillEllipse(x, y + 2, r * 2 * squash, r * 2);
  g.fillStyle(0xfacc15, a).fillEllipse(x, y, r * 2 * squash, r * 2);
  g.fillStyle(0xfef9c3, a).fillEllipse(x - r * 0.25 * squash, y - r * 0.3, r * 0.7 * squash, r * 0.5);
}

/** Demo and Close: a green price-sticker burst pops off Rex and coins scatter. */
export function salePitch(scene: Phaser.Scene, x: number, y: number, R: number) {
  const turn = Math.random() * TAU;
  play(scene, 9, 600, (k, g) => {
    const a = 1 - k, r = R * (0.3 + 0.7 * k);
    const badge = poly(starPts(x, y, r, 14, 0.82, turn + k * 0.6));
    g.fillStyle(0x22c55e, 0.4 * a).fillPoints(badge, true);
    g.lineStyle(5, 0x86efac, a).strokePoints(badge, true, true);
    g.lineStyle(2, 0xf0fdf4, 0.8 * a).strokePoints(poly(starPts(x, y, r * 0.78, 14, 0.86, turn + k * 0.6)), true, true);
    for (let i = 0; i < 8; i++) {
      const ai = turn + (i * TAU) / 8, d = R * (0.25 + 0.95 * k);
      coin(g, x + Math.cos(ai) * d, y + Math.sin(ai) * d - 26 * Math.sin(Math.PI * k), 9, Math.abs(Math.cos(k * 9 + i)) * 0.8 + 0.2, a);
    }
  });
}

/** The mark pays out: turning gold rays, a big gold seal slamming down on the target, and a shower of coins. */
export function dealClosed(scene: Phaser.Scene, pos: () => P, R: number) {
  const turn = Math.random() * TAU;
  play(scene, 14, 760, (k, g) => {
    const { x, y } = pos();
    const a = 1 - Math.max(0, k - 0.5) / 0.5, slam = Math.min(1, k / 0.18);
    g.fillStyle(0xfde047, 0.3 * a);
    for (let i = 0; i < 12; i++) {
      const ai = turn + k * 1.2 + (i * TAU) / 12, L = R * (1.2 + 1.6 * k);
      g.fillTriangle(x, y, x + Math.cos(ai - 0.11) * L, y + Math.sin(ai - 0.11) * L, x + Math.cos(ai + 0.11) * L, y + Math.sin(ai + 0.11) * L);
    }
    const r = R * (2.2 - 1.0 * slam);
    const seal = poly(starPts(x, y, r, 16, 0.86, turn));
    g.fillStyle(0xfacc15, 0.55 * a).fillPoints(seal, true);
    g.lineStyle(5, 0xb45309, a).strokePoints(seal, true, true);
    g.lineStyle(3, 0xfef9c3, a).strokeCircle(x, y, r * 0.7);
    for (let i = 0; i < 10; i++) {
      const ai = turn + (i * TAU) / 10 + 0.3, d = R * (0.6 + 2.2 * k);
      coin(g, x + Math.cos(ai) * d, y + Math.sin(ai) * d - 40 * Math.sin(Math.PI * k), 10, Math.abs(Math.cos(k * 10 + i)) * 0.8 + 0.2, a);
    }
  }, 'Linear');
}

// ---------- Tilly and Bolt ----------

/** A brass cog: `teeth` square teeth round a disc with a hole, turned by `turn`. Used for Tilly's gears and Bolt's parts. */
export function gear(g: G, x: number, y: number, r: number, turn: number, fill: number, dark: number, teeth = 8) {
  const pts: P[] = [];
  for (let k = 0; k < teeth * 4; k++) {
    const a = turn + (k * TAU) / (teeth * 4);
    const out = k % 4 === 1 || k % 4 === 2;
    pts.push({ x: x + Math.cos(a) * r * (out ? 1.3 : 1), y: y + Math.sin(a) * r * (out ? 1.3 : 1) });
  }
  g.fillStyle(fill, 1).fillPoints(poly(pts), true);
  g.lineStyle(1.5, dark, 1).strokePoints(poly(pts), true, true);
  g.fillStyle(dark, 1).fillCircle(x, y, r * 0.35);
}

/** Rattle: Bolt shakes, and jagged brass rings snap out to the burst's edge, with springs and screws flung outward. */
export function rattleBurst(scene: Phaser.Scene, x: number, y: number, R: number) {
  const turn = Math.random() * TAU;
  play(scene, 9, 450, (k, g) => {
    const a = 1 - k;
    for (const [rr, w, col] of [[R * k, 5, 0xfcd34d], [R * k * 0.72, 3, 0xd4a64a]] as const) {
      const pts: P[] = [];
      for (let i = 0; i < 28; i++) {
        const ai = turn + (i * TAU) / 28, j = i % 2 ? 0.9 : 1;
        pts.push({ x: x + Math.cos(ai) * rr * j, y: y + Math.sin(ai) * rr * j });
      }
      g.lineStyle(w, col, a).strokePoints(poly(pts), true, true);
    }
    g.fillStyle(0xfcd34d, 0.12 * a).fillCircle(x, y, R * k);
    for (let i = 0; i < 6; i++) {
      const ai = turn + (i * TAU) / 6, d = R * (0.2 + 0.75 * k);
      gear(g, x + Math.cos(ai) * d, y + Math.sin(ai) * d, 5, k * 9 + i, 0xd4a64a, 0x7c5a1e, 6);
    }
  });
}
