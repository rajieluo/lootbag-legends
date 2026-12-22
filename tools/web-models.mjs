// Models made for the web game itself, built from simple shapes in code: Tilly, her clockwork dog Bolt and his loose
// parts, her gears, and Jinhou with his staff. Written to src/arena3d/models/champions-web.llp, beside the pack that
// tools/web-assets.mjs makes from the Roblox version's Blender files.
//
//   node tools/web-models.mjs
//
// Same conventions as those (src/arena3d/assets.ts): the origin is on the ground, up is +Y, the front is +Z, so a
// champion's left is +X. Projectiles and orbiting weapons point along +X. One unit is one stud, 10 sim units.
// Everything below is placed in the model's own space; a group's joint is what it turns about in the rig.
import * as THREE from 'three';
import { writePack } from './llp.mjs';

const models = new Map();
const { PI } = Math;

/** A model being built. group(name, joint) returns add(colour, geometry, position, turn, scale, glows). */
function build(name, kind, radius) {
  const m = { kind, radius, groups: new Map() };
  models.set(name, m);
  return (group, joint) => {
    const byLook = new Map();
    const g = { joint, parts: [] };
    m.groups.set(group, g);
    return (hex, geometry, pos = [0, 0, 0], turn = [0, 0, 0], scale = 1, glow = false) => {
      let q = geometry.index ? geometry.toNonIndexed() : geometry.clone();
      for (const a of Object.keys(q.attributes)) if (a !== 'position') q.deleteAttribute(a);
      const s = Array.isArray(scale) ? scale : [scale, scale, scale];
      q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...s)));
      q.translate(-joint[0], -joint[1], -joint[2]);
      q.computeVertexNormals(); // no shared corners, so every face is flat
      // shapes of one colour are one part
      const key = `${hex}${glow ? '*' : ''}`;
      const has = byLook.get(key);
      if (!has) {
        const part = { hex, neon: glow ? 1 : 0, geometry: q };
        byLook.set(key, part);
        g.parts.push(part);
      } else {
        const a = has.geometry.attributes.position.array, b = q.attributes.position.array;
        const joined = new Float32Array(a.length + b.length);
        joined.set(a);
        joined.set(b, a.length);
        has.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(joined, 3));
        has.geometry.computeVertexNormals();
      }
    };
  };
}

// ---------- shapes
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
/** A faceted ball. */
const ball = (r, detail = 1) => new THREE.IcosahedronGeometry(r, detail);
/** A round bar along Y, r1 at the top and r0 at the bottom. */
const bar = (r1, r0, h, n = 8) => new THREE.CylinderGeometry(r1, r0, h, n, 1);
const cone = (r, h, n = 5) => new THREE.ConeGeometry(r, h, n, 1);
/** A band around Y with nothing in the middle. */
const band = (r, h, thick, n = 12) => new THREE.LatheGeometry([[r, -h / 2], [r + thick, -h / 2], [r + thick, h / 2], [r, h / 2], [r, -h / 2]].map(([x, y]) => new THREE.Vector2(x, y)), n);
const hoop = (r, tube, n = 12) => new THREE.TorusGeometry(r, tube, 5, n);
/** A cog lying flat (its axle along Y) with n teeth, out to radius r. */
function cog(r, thick, n = 8, hole = 0.34) {
  const s = new THREE.Shape();
  for (let k = 0; k < n * 4; k++) {
    const a = ((k + 0.5) / (n * 4)) * 2 * PI, q = k % 4 < 2 ? r : r * 0.76;
    if (k === 0) s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
    else s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  if (hole) {
    const h = new THREE.Path();
    for (let k = 0; k <= 8; k++) h[k ? 'lineTo' : 'moveTo'](Math.cos((-k / 8) * 2 * PI) * r * hole, Math.sin((-k / 8) * 2 * PI) * r * hole);
    s.holes.push(h);
  }
  return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2).rotateX(PI / 2);
}
/** A coil spring standing up: turns of wire over height h. */
function spring(r, h, turns, wire = 0.09) {
  const pts = [];
  for (let i = 0; i <= turns * 8; i++) pts.push(new THREE.Vector3(Math.cos((i / 8) * 2 * PI) * r, (i / (turns * 8)) * h, Math.sin((i / 8) * 2 * PI) * r));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 8, wire, 4);
}
/** Adds the same shape on both sides. */
const both = (fn) => { fn(1); fn(-1); };
const teamRing = (g, r) => g('Ring', [0, 0, 0])('ffffff', band(r - 0.32, 0.12, 0.32, 40), [0, 0.1, 0]);

// ---------- colours
const BRASS = 'd4a64a', BRASS_DARK = 'b8862e', BRONZE = '7c5a1e', GOLD = 'fcd34d', STEEL = '9aa7b4', INK = '2a1a08';

// ================================================================ Tilly Cogsworth
{
  const g = build('Tilly', 'champion', 2.8);
  const SKIN = 'f8d2b0', HAIR = 'e0763a', HAIR_DARK = 'b94d1c', SHIRT = '2f7d5b', SHIRT_DARK = '1f5a41', LEATHER = '9a5b2c', LEATHER_DARK = '5e3416';

  both((s) => {
    const leg = g(s > 0 ? 'LegL' : 'LegR', [0.52 * s, 1.5, 0]);
    leg('3d4a63', bar(0.36, 0.34, 0.9, 6), [0.52 * s, 1.1, 0]);
    leg(LEATHER_DARK, box(0.74, 0.62, 0.8), [0.52 * s, 0.42, 0]);
    leg(LEATHER_DARK, box(0.7, 0.36, 0.5), [0.52 * s, 0.28, 0.5]);
    leg(BRASS, box(0.8, 0.14, 0.86), [0.52 * s, 0.72, 0]);
  });

  const torso = g('Torso', [0, 1.5, 0]);
  torso(SHIRT, bar(0.78, 1.0, 1.75, 8), [0, 2.35, 0], [0, PI / 8, 0]);
  torso(SHIRT_DARK, bar(0.62, 0.8, 0.3, 8), [0, 3.3, 0], [0, PI / 8, 0]);
  // leather apron: bib, skirt and straps that cross to a spare cog on her back
  torso(LEATHER, box(1.2, 1.1, 0.16), [0, 2.65, 0.86], [-0.1, 0, 0]);
  torso(LEATHER, box(1.5, 0.95, 0.16), [0, 1.62, 1.02], [-0.12, 0, 0]);
  torso(LEATHER_DARK, band(0.94, 0.26, 0.12, 8), [0, 2.05, 0], [0, PI / 8, 0]);
  torso(GOLD, box(0.4, 0.34, 0.12), [0, 2.05, 1.08]);
  torso(LEATHER_DARK, box(0.9, 0.5, 0.12), [0, 1.55, 1.16], [-0.12, 0, 0]);
  both((s) => torso(LEATHER_DARK, box(0.22, 0.2, 1.75), [0.52 * s, 3.36, 0]));
  // a wrench and a screwdriver in the bib
  torso(STEEL, box(0.14, 0.7, 0.1), [-0.26, 3.0, 1.0]);
  torso(STEEL, hoop(0.17, 0.07, 6), [-0.26, 3.42, 1.0]);
  torso('facc15', box(0.18, 0.4, 0.14), [0.26, 2.95, 1.0]);
  torso(BRASS_DARK, cog(0.98, 0.24, 9), [0, 2.75, -1.02], [PI / 2 - 0.12, 0, 0]);
  torso(BRONZE, bar(0.28, 0.28, 0.4, 6), [0, 2.75, -1.02], [PI / 2 - 0.12, 0, 0]);
  // tool roll on her hip
  torso(LEATHER, box(0.5, 0.7, 0.8), [1.12, 1.85, -0.1], [0, 0, 0.12]);

  const head = g('Head', [0, 3.35, 0]);
  head(SKIN, ball(1.42), [0, 4.5, 0.05], [0, 0, 0], [1, 0.95, 0.95]);
  head(SKIN, box(0.26, 0.4, 0.3), [1.4, 4.35, 0.1]);
  head(SKIN, box(0.26, 0.4, 0.3), [-1.4, 4.35, 0.1]);
  // copper hair: a cap set back from the face, a messy fringe, side locks and the bun
  head(HAIR, ball(1.62), [0, 4.78, -0.42], [0.2, 0.3, 0], [1, 0.96, 0.98]);
  head(HAIR_DARK, box(1.9, 0.8, 0.5), [0, 3.85, -1.4], [0.25, 0, 0]);
  for (const [x, w, y, r] of [[-0.92, 0.52, 5.02, 0.25], [-0.42, 0.56, 5.12, -0.12], [0.12, 0.6, 5.1, 0.14], [0.66, 0.56, 5.08, -0.2], [1.04, 0.44, 4.98, -0.3]]) head(x > 0 ? HAIR_DARK : HAIR, box(w, 0.52, 0.3), [x, y, 1.32 - Math.abs(x) * 0.32], [-0.2, x * 0.4, r]);
  both((s) => head(HAIR, box(0.34, 1.15, 0.62), [1.36 * s, 4.4, 0.36], [0, 0, 0.08 * s]));
  head(HAIR, ball(0.86), [0.78, 6.3, -0.72]);
  head(HAIR_DARK, band(0.5, 0.26, 0.16, 8), [0.62, 5.78, -0.58], [-0.3, 0, -0.35]);
  // brass goggles pushed up on her forehead
  head(LEATHER_DARK, band(1.38, 0.3, 0.14, 12), [0, 5.4, -0.36], [0.16, 0, 0]);
  both((s) => {
    head(BRASS_DARK, bar(0.52, 0.58, 0.42, 10), [0.56 * s, 5.58, 1.12], [PI / 2 - 0.55, 0, 0]);
    head('5ec8d8', bar(0.38, 0.38, 0.1, 10), [0.56 * s, 5.7, 1.32], [PI / 2 - 0.55, 0, 0]);
    head('ffffff', box(0.16, 0.05, 0.2), [0.56 * s - 0.12, 5.86, 1.32], [PI / 2 - 0.55, 0, 0]);
  });
  head(BRONZE, box(0.3, 0.18, 0.2), [0, 5.56, 1.22], [-0.5, 0, 0]);
  // face
  both((s) => {
    head('ffffff', box(0.4, 0.46, 0.12), [0.5 * s, 4.45, 1.3], [0, 0.32 * s, 0]);
    head('1f8a70', box(0.26, 0.36, 0.12), [0.48 * s, 4.44, 1.34], [0, 0.32 * s, 0]);
    head('ffffff', box(0.09, 0.1, 0.12), [0.48 * s + 0.07, 4.54, 1.38], [0, 0.32 * s, 0]);
    head('8a3a12', box(0.5, 0.1, 0.12), [0.52 * s, 4.8, 1.26], [0, 0.32 * s, -0.12 * s]);
    head('f0a088', box(0.34, 0.16, 0.1), [0.8 * s, 4.06, 1.12], [0, 0.55 * s, 0]);
    head('b8714a', box(0.07, 0.07, 0.1), [0.62 * s, 4.16, 1.24], [0, 0.45 * s, 0]);
    head('b8714a', box(0.07, 0.07, 0.1), [0.78 * s, 4.2, 1.17], [0, 0.5 * s, 0]);
  });
  head('e7b48a', box(0.18, 0.2, 0.18), [0, 4.18, 1.4]);
  head('8a2a1a', box(0.58, 0.22, 0.12), [0, 3.84, 1.24], [0.2, 0, 0]);
  head('ffffff', box(0.44, 0.09, 0.12), [0, 3.9, 1.27], [0.2, 0, 0]);

  // rolled sleeves and work gloves: a gear ready in the right hand, her big wrench in the left
  both((s) => {
    const arm = g(s > 0 ? 'ArmL' : 'ArmR', [0.95 * s, 3.05, 0]);
    arm(SHIRT, bar(0.3, 0.38, 0.75, 6), [1.12 * s, 2.72, 0.05], [-0.15, 0, 0.42 * s]);
    arm(SHIRT_DARK, bar(0.42, 0.42, 0.18, 6), [1.25 * s, 2.42, 0.1], [-0.15, 0, 0.42 * s]);
    arm(SKIN, bar(0.24, 0.24, 0.5, 6), [1.34 * s, 2.15, 0.22], [-0.5, 0, 0.3 * s]);
    arm(LEATHER_DARK, ball(0.38, 0), [1.42 * s, 1.85, 0.42]);
    if (s < 0) arm(BRASS, cog(0.62, 0.2, 8), [-1.5, 1.72, 0.9], [0.5, 0, 0.2]);
    else {
      arm(STEEL, box(0.24, 2.5, 0.2), [1.46, 2.3, 0.62], [0.35, 0, -0.1]);
      arm(STEEL, box(0.8, 0.42, 0.26), [1.58, 3.45, 1.04], [0.35, 0, -0.1]);
      both((k) => arm('c3cdd8', box(0.24, 0.55, 0.26), [1.6 + 0.29 * k, 3.85, 1.18], [0.35, 0, -0.1 + 0.12 * k]));
      arm('ef4444', bar(0.19, 0.19, 0.7, 6), [1.42, 1.75, 0.42], [0.35, 0, -0.1]);
    }
  });
  teamRing(g, 2.8);
}

// ================================================================ Bolt, the clockwork dog
/** Bolt's head about (0, 0, 0), where it meets the neck: used on him and for the loose part. */
function dogHead(add, o) {
  const p = (x, y, z) => [o[0] + x, o[1] + y, o[2] + z];
  add(BRASS, ball(0.68), p(0, 0.32, 0.3), [0, 0, 0], [1, 0.92, 0.95]);
  add(BRASS_DARK, box(0.56, 0.36, 0.66), p(0, 0.22, 0.98));
  add(BRASS, box(0.44, 0.1, 0.6), p(0, 0.43, 0.98));
  add(INK, box(0.28, 0.2, 0.16), p(0, 0.4, 1.34));
  both((s) => {
    add(GOLD, bar(0.17, 0.17, 0.12, 8), p(0.3 * s, 0.56, 0.82), [PI / 2 - 0.2, 0, 0], 1, true);
    add(BRONZE, bar(0.24, 0.24, 0.1, 8), p(0.3 * s, 0.54, 0.76), [PI / 2 - 0.2, 0, 0]);
  });
  // one ear up, one flopped over
  add(BRONZE, box(0.4, 0.72, 0.14), p(0.46, 1.02, 0.08), [-0.2, 0, -0.25]);
  add(BRONZE, box(0.4, 0.34, 0.14), p(-0.46, 0.88, 0.08), [-0.2, 0, 0.35]);
  add(BRONZE, box(0.42, 0.5, 0.14), p(-0.74, 0.8, 0.14), [-0.2, 0, -0.45]);
  add(BRASS_DARK, bar(0.1, 0.1, 0.1, 6), p(0, 0.98, 0.25));
}
/** The wind-up key standing on (0, 0, 0). */
function windKey(add, o, k = 1) {
  const p = (x, y, z) => [o[0] + x * k, o[1] + y * k, o[2] + z * k];
  add(BRONZE, bar(0.1, 0.1, 0.6, 6), p(0, 0.3, 0), [0, 0, 0], k);
  both((s) => add(GOLD, hoop(0.32, 0.12, 8), p(0.36 * s, 0.82, 0), [0, 0, 0], k));
  add(GOLD, box(0.24, 0.24, 0.22), p(0, 0.72, 0), [0, 0, 0], k);
}
function dogLeg(add, o) {
  const p = (x, y, z) => [o[0] + x, o[1] + y, o[2] + z];
  add(BRONZE, box(0.26, 0.62, 0.32), p(0, -0.3, 0));
  add(BRASS_DARK, bar(0.2, 0.2, 0.34, 8), p(0, 0, 0), [0, 0, PI / 2]);
  add(BRASS, box(0.36, 0.3, 0.52), p(0, -0.74, 0.08));
}
{
  const g = build('Bolt', 'prop', 1.2);
  const torso = g('Torso', [0, 1.35, 0]);
  torso(BRASS, bar(0.66, 0.62, 1.5, 10), [0, 1.4, 0], [PI / 2, 0, 0]);
  torso(BRASS_DARK, bar(0.72, 0.72, 0.22, 10), [0, 1.4, 0.55], [PI / 2, 0, 0]);
  torso(BRASS_DARK, bar(0.68, 0.68, 0.22, 10), [0, 1.4, -0.6], [PI / 2, 0, 0]);
  torso(BRASS_DARK, ball(0.6, 1), [0, 1.4, -0.72], [0, 0, 0], [1, 1, 0.6]);
  torso(BRASS, bar(0.34, 0.42, 0.6, 8), [0, 1.8, 0.82], [0.7, 0, 0]);
  both((s) => {
    // a small cog turning on each flank, and rivets along the bands
    torso(BRONZE, cog(0.42, 0.12, 7), [0.66 * s, 1.42, -0.05], [0, 0, PI / 2]);
    for (const a of [0.5, 1.1]) torso(GOLD, box(0.1, 0.1, 0.1), [Math.sin(a) * 0.74 * s, 1.4 + Math.cos(a) * 0.74, 0.55], [0, 0, -a * s]);
  });
  g('Tint', [0, 1.35, 0])('ffffff', band(0.42, 0.2, 0.1, 8), [0, 1.86, 0.88], [0.7, 0, 0]);
  dogHead(g('Head', [0, 1.95, 1.0]), [0, 1.95, 1.0]);
  const jaw = g('Jaw', [0, 1.98, 1.6]);
  jaw(BRONZE, box(0.44, 0.14, 0.6), [0, 1.93, 1.9]);
  jaw('e0655a', box(0.24, 0.08, 0.5), [0, 2.02, 1.94]);
  for (const [name, x, z] of [['ArmL', 0.46, 0.5], ['ArmR', -0.46, 0.5], ['LegL', 0.46, -0.52], ['LegR', -0.46, -0.52]]) dogLeg(g(name, [x, 0.92, z]), [x, 0.92, z]);
  const tail = g('Tail', [0, 1.75, -1.0]);
  tail(BRASS_DARK, spring(0.14, 0.8, 4, 0.06), [0, 1.75, -1.0], [-0.7, 0, 0]);
  tail(GOLD, ball(0.2, 0), [0, 2.42, -1.56]);
  windKey(g('Key', [0, 2.0, -0.12]), [0, 2.0, -0.12], 1.25);
}
// His parts after Overwind. Five of them, so a build that scatters more than three has no twins.
{
  const part = (name) => build(name, 'prop', 0)('Body', [0, 0, 0]);
  const a = part('Part_Cog');
  a(BRASS, cog(1.0, 0.36, 8), [0, 0.95, 0], [PI / 2 - 0.5, 0, 0]);
  a(BRONZE, cog(0.6, 0.3, 7), [0.95, 0.4, 0.4], [0.2, 0, 0.1]);
  const b = part('Part_Spring');
  b(STEEL, spring(0.5, 1.5, 4, 0.13), [0, 0.15, 0], [0.25, 0, 0.2]);
  b(BRASS_DARK, bar(0.62, 0.62, 0.18, 8), [0, 0.1, 0]);
  b(BRASS_DARK, bar(0.62, 0.62, 0.18, 8), [-0.32, 1.6, 0.4], [0.25, 0, 0.2]);
  const c = part('Part_Head');
  dogHead((hex, geo, pos, turn, scale, glow) => c(hex, geo, pos, turn, scale, glow), [0, 0.35, -0.4]);
  windKey(part('Part_Key'), [0, 0.1, 0], 1.6);
  const e = part('Part_Leg');
  dogLeg(e, [0, 1.05, 0]);
  e(BRASS_DARK, bar(0.5, 0.56, 0.22, 8), [0, 0.12, 0]);
}
// Her gears, lying flat as they fly. One that bends off Bolt is wound up: bigger, golden, with a glowing hub.
{
  const a = build('Proj_Gear', 'prop', 0)('Body', [0, 0, 0]);
  a(BRASS, cog(0.95, 0.3, 8));
  a(BRONZE, band(0.3, 0.42, 0.14, 8));
  const b = build('Proj_GearWound', 'prop', 0)('Body', [0, 0, 0]);
  b(GOLD, cog(1.25, 0.34, 9), undefined, undefined, 1, true);
  b(BRASS_DARK, band(0.42, 0.5, 0.2, 8));
  b('fff7d6', bar(0.34, 0.34, 0.3, 8), undefined, undefined, 1, true);
}

// ================================================================ Jinhou, the Great Sage
{
  const g = build('Jinhou', 'champion', 3.2);
  const FUR = 'c98a3c', FUR_DARK = 'a56a28', FACE = 'f6d3ae', RED = 'dc2626', RED_DARK = '991b1b', TRIM = 'fbbf24', TRIM_DARK = 'd49a12', PELT = 'ee9a3a', STRIPE = '3a1a06';

  both((s) => {
    const leg = g(s > 0 ? 'LegL' : 'LegR', [0.62 * s, 1.7, 0]);
    leg(RED_DARK, bar(0.46, 0.4, 1.0, 6), [0.62 * s, 1.25, 0]);
    leg('2e1a14', box(0.82, 0.62, 0.86), [0.62 * s, 0.42, 0]);
    leg('2e1a14', box(0.76, 0.38, 0.55), [0.62 * s, 0.29, 0.58]);
    leg(TRIM, box(0.9, 0.16, 0.94), [0.62 * s, 0.76, 0]);
    leg(TRIM, cone(0.22, 0.4, 4), [0.62 * s, 0.52, 0.92], [-0.9, 0, 0]);
  });

  const torso = g('Torso', [0, 1.7, 0]);
  torso(RED, bar(1.0, 0.86, 1.6, 8), [0, 2.75, 0], [0, PI / 8, 0]);
  // tiger-pelt kilt under a gold sash
  torso(PELT, bar(0.9, 1.3, 0.95, 8), [0, 1.65, 0], [0, PI / 8, 0]);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * 2 * PI + 0.2;
    torso(STRIPE, box(0.14, 0.6, 0.12), [Math.sin(a) * 1.06, 1.62, Math.cos(a) * 1.06], [-0.4 * Math.cos(a), 0, 0.4 * Math.sin(a) + 0.12]);
  }
  torso(TRIM, band(0.84, 0.32, 0.16, 8), [0, 2.12, 0], [0, PI / 8, 0]);
  torso(RED_DARK, box(0.42, 1.2, 0.12), [0.3, 1.55, 1.22], [-0.3, 0, 0.1]);
  torso(RED_DARK, box(0.36, 0.95, 0.12), [-0.14, 1.65, 1.2], [-0.3, 0, -0.12]);
  // breastplate, gold collar, shoulder plates and a ruff of fur
  torso(TRIM_DARK, box(1.05, 0.8, 0.2), [0, 2.85, 0.92], [-0.08, 0, 0]);
  torso(TRIM, box(0.6, 0.6, 0.2), [0, 2.85, 0.98], [-0.08, 0, PI / 4]);
  torso('ef4444', ball(0.2, 0), [0, 2.86, 1.12], [0, 0, 0], 1, true);
  torso(TRIM, bar(0.86, 1.12, 0.3, 8), [0, 3.42, 0], [0, PI / 8, 0]);
  torso(FUR_DARK, bar(0.62, 0.86, 0.36, 7), [0, 3.68, 0]);
  both((s) => {
    torso(TRIM, ball(0.62, 0), [1.18 * s, 3.45, 0], [0, 0, -0.3 * s], [1, 0.6, 1.1]);
    torso(RED_DARK, ball(0.46, 0), [1.24 * s, 3.62, 0], [0, 0, -0.3 * s], [1, 0.6, 1.1]);
    // two tails of a red scarf down his back
    torso(RED, box(0.5, 1.9, 0.12), [0.38 * s, 2.55, -1.22], [0.28, 0, 0.12 * s]);
  });
  torso(RED, box(1.3, 0.36, 0.3), [0, 3.45, -0.95]);

  const head = g('Head', [0, 3.6, 0]);
  head(FUR, ball(1.55), [0, 4.85, -0.1], [0, 0, 0], [1, 0.95, 0.95]);
  // pale heart-shaped face and a round muzzle
  both((s) => head(FACE, ball(0.8), [0.44 * s, 4.95, 0.82], [0, 0, 0], [1, 1, 0.75]));
  head(FACE, ball(0.92), [0, 4.45, 0.78], [0, 0, 0], [1, 0.9, 0.75]);
  head('f9e0c4', ball(0.62), [0, 4.22, 1.36], [0, 0, 0], [1.1, 0.72, 0.72]);
  head('5b3416', box(0.34, 0.2, 0.2), [0, 4.52, 1.76]);
  head('5b2410', box(0.62, 0.1, 0.14), [0.04, 4.1, 1.76], [0, 0, 0.12]);
  both((s) => {
    head('fff7db', box(0.44, 0.38, 0.12), [0.47 * s, 4.93, 1.4], [0, 0.22 * s, 0]);
    head('f59e0b', box(0.27, 0.32, 0.12), [0.45 * s, 4.92, 1.44], [0, 0.22 * s, 0], 1, true);
    head(STRIPE, box(0.12, 0.2, 0.12), [0.45 * s, 4.92, 1.48], [0, 0.22 * s, 0]);
    head('5e320f', box(0.62, 0.15, 0.2), [0.5 * s, 5.22, 1.38], [0, 0.22 * s, 0.24 * s]);
    head(FUR_DARK, bar(0.52, 0.52, 0.26, 9), [1.62 * s, 4.85, -0.05], [PI / 2, 0, -0.35 * s]);
    head('f3c9a0', bar(0.32, 0.32, 0.12, 8), [1.65 * s, 4.85, 0.1], [PI / 2, 0, -0.35 * s]);
    head(FUR_DARK, cone(0.36, 0.95, 4), [1.18 * s, 4.1, 0.55], [PI - 0.15, 0, -0.35 * s]);
  });
  // tufts on the crown, seen from above
  for (const [x, z, h, lean] of [[0, 0.1, 1.3, 0], [0.55, -0.1, 1.05, 1], [-0.55, -0.1, 1.05, -1], [0.3, -0.75, 1.0, 0.6], [-0.3, -0.75, 1.0, -0.6]]) head(z < -0.5 ? FUR_DARK : FUR, cone(0.42, h, 4), [x, 6.4 + (h - 1) * 0.3 - Math.abs(x) * 0.2, z - 0.1], [-0.25 + z * 0.4, 0, -0.35 * lean]);
  // the gold circlet, dipping to a red stone over his brow
  head(TRIM, band(1.26, 0.28, 0.22, 14), [0, 5.52, -0.06], [0.1, 0, 0]);
  both((s) => head(TRIM, box(0.62, 0.2, 0.18), [0.3 * s, 5.48, 1.36], [0, 0.18 * s, 0.35 * s]));
  head('ef4444', ball(0.25, 0), [0, 5.38, 1.46], [0, 0, 0], 1, true);

  // long arms: hanging they reach his knees, and held out the right hand sits on the staff's circle
  both((s) => {
    const x = 1.15, arm = g(s > 0 ? 'ArmL' : 'ArmR', [x * s, 3.25, 0]);
    arm(RED, bar(0.36, 0.44, 0.75, 6), [(x + 0.06) * s, 2.92, 0], [0, 0, 0.08 * s]);
    arm(FUR, bar(0.29, 0.27, 0.8, 6), [(x + 0.12) * s, 2.3, 0.03], [-0.05, 0, 0.06 * s]);
    arm(TRIM, bar(0.36, 0.33, 0.36, 6), [(x + 0.14) * s, 1.85, 0.05]);
    arm('f3c9a0', ball(0.4, 0), [(x + 0.14) * s, 1.42, 0.08]);
  });

  // the tail curls up behind him
  const tail = g('Tail', [0, 1.95, -0.95]);
  const curl = [[0, 1.95, -0.95], [0, 1.6, -1.7], [0, 1.65, -2.5], [0.1, 2.2, -3.05], [0.2, 2.95, -3.0], [0.25, 3.35, -2.5]];
  for (let i = 0; i + 1 < curl.length; i++) {
    const a = new THREE.Vector3(...curl[i]), b = new THREE.Vector3(...curl[i + 1]);
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
    const mid = a.clone().add(b).multiplyScalar(0.5);
    tail(i % 2 ? FUR_DARK : FUR, bar(0.24 - i * 0.015, 0.26 - i * 0.015, a.distanceTo(b) + 0.14, 6), mid.toArray(), [e.x, e.y, e.z]);
  }
  tail('f3c9a0', ball(0.3, 0), curl[5]);

  // His staff lies against the circle around him: it touches at (3.2, 0) and runs 13 studs each way (the sim's
  // length 130), at the height of a hand held straight out.
  const staff = g('Staff', [0, 0, 0]);
  const at = (z) => [3.2, 3.3, z], along = [PI / 2, 0, 0];
  staff('c81e1e', bar(0.3, 0.3, 23, 8), at(0), along);
  both((s) => {
    staff(TRIM, bar(0.46, 0.46, 1.7, 8), at(12.15 * s), along);
    staff(TRIM_DARK, bar(0.54, 0.54, 0.3, 8), at(11.2 * s), along);
    staff(TRIM_DARK, bar(0.54, 0.54, 0.3, 8), at(12.85 * s), along);
    staff(TRIM, bar(0.36, 0.36, 0.3, 8), at(5.5 * s), along);
    staff(TRIM, bar(0.36, 0.36, 0.3, 8), at(1.2 * s), along);
  });
  teamRing(g, 3.2);
}

console.log(`${(writePack('champions-web.llp', models) / 1024).toFixed(1)} KB`);
