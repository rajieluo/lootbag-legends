// What the web game's own models are built from: simple shapes placed in code. Used by tools/web-models.mjs (champions)
// and tools/web-gear.mjs (their gear).
//
// Same conventions as the Blender models (src/arena3d/assets.ts): the origin is on the ground, up is +Y, the front is
// +Z, so a champion's left is +X. Projectiles and orbiting weapons point along +X. One unit is one stud, 10 sim units.
// Everything is placed in the model's own space; a group's joint is what it turns about in the rig.
import * as THREE from 'three';

export const PI = Math.PI;

/**
 * A set of models being built. build(name, kind, radius) starts one and returns group(name, joint), which returns
 * add(colour, geometry, position, turn, scale, glows).
 */
export function modelSet() {
  const models = new Map();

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
  return { models, build };
}

// ---------- shapes
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
/** A faceted ball. */
export const ball = (r, detail = 1) => new THREE.IcosahedronGeometry(r, detail);
/** A round bar along Y, r1 at the top and r0 at the bottom. */
export const bar = (r1, r0, h, n = 8) => new THREE.CylinderGeometry(r1, r0, h, n, 1);
export const cone = (r, h, n = 5) => new THREE.ConeGeometry(r, h, n, 1);
/** A band around Y with nothing in the middle. */
export const band = (r, h, thick, n = 12) => new THREE.LatheGeometry([[r, -h / 2], [r + thick, -h / 2], [r + thick, h / 2], [r, h / 2], [r, -h / 2]].map(([x, y]) => new THREE.Vector2(x, y)), n);
export const hoop = (r, tube, n = 12) => new THREE.TorusGeometry(r, tube, 5, n);
/** A cog lying flat (its axle along Y) with n teeth, out to radius r. */
export function cog(r, thick, n = 8, hole = 0.34) {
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
export function spring(r, h, turns, wire = 0.09) {
  const pts = [];
  for (let i = 0; i <= turns * 8; i++) pts.push(new THREE.Vector3(Math.cos((i / 8) * 2 * PI) * r, (i / (turns * 8)) * h, Math.sin((i / 8) * 2 * PI) * r));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 8, wire, 4);
}
/** Adds the same shape on both sides. */
export const both = (fn) => { fn(1); fn(-1); };
export const teamRing = (g, r) => g('Ring', [0, 0, 0])('ffffff', band(r - 0.32, 0.12, 0.32, 40), [0, 0.1, 0]);

// ---------- colours
export const BRASS = 'd4a64a', BRASS_DARK = 'b8862e', BRONZE = '7c5a1e', GOLD = 'fcd34d', STEEL = '9aa7b4', INK = '2a1a08';

// ---------- flat shapes laid out by direction
/** A flat outline ([x, y] points, y up) cut from a sheet of the given thickness. */
export function sheet(points, thick = 0.1) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2);
}
/** The turn that takes +Y to `dir` with the flat side (+Z) facing `face` as nearly as it can. */
export function aim(dir, face = [0, 0, 1]) {
  const y = new THREE.Vector3(...dir).normalize();
  const x = y.clone().cross(new THREE.Vector3(...face)).normalize();
  const e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  return [e.x, e.y, e.z];
}
export const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const minus = (a, b) => a.map((v, i) => v - b[i]);
export const plus = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
export const span = (a, b) => Math.hypot(...minus(a, b));
/** A round bar from a to b, r0 thick at a and r1 at b. */
export const rod = (add, hex, a, b, r0, r1 = r0, n = 6, glow = false) => add(hex, bar(r1, r0, span(a, b), n), mix(a, b, 0.5), aim(minus(b, a), Math.abs(b[2] - a[2]) > span(a, b) * 0.9 ? [0, 1, 0] : [0, 0, 1]), 1, glow);
/** A frame at `o` whose up is `dir` and whose flat side faces `face`: at(x, y, z) places a point in it, rot is its turn. */
export function plane(o, dir, face, k = 1) {
  const rot = aim(dir, face), m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot));
  return { rot, at: (x, y, z = 0) => plus(o, new THREE.Vector3(x * k, y * k, z * k).applyMatrix4(m).toArray()) };
}
