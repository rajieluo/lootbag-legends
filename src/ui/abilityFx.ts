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
