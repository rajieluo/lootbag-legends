// Turns the Blender exports of the Roblox version (LL_*.glb + manifest.json, written by its assets/blender/build.py)
// into the packed model files the web game loads (src/arena3d/models/*.llp, read by src/arena3d/assets.ts).
//
//   node tools/web-assets.mjs <path to lootbag-legends-roblox/assets/exports>
//
// Every mesh is matched to its manifest entry by name, as the Roblox import does. Parts are merged by model and
// group, so a champion is one mesh per rigid group (Torso, Head, ArmL...) and an arena two or three meshes. Each part
// keeps its colour and its glow flag in the header instead of in the vertices: the game colours the vertices when it
// loads, which is also how skins recolour a champion.
//
// File layout (the whole file is gzipped): u32 header length, header JSON, padding to 4 bytes, binary block.
// Per group: int16 positions (quantized to the group's box, about its joint), int8 normals, uint16/uint32 indices.
// Axes are converted by the glTF exporter already: Blender (x, y, z) is (x, z, -y) here, 1 unit = 1 Roblox stud.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const src = process.argv[2];
if (!src) {
  console.error('usage: node tools/web-assets.mjs <exports folder with LL_*.glb and manifest.json>');
  process.exit(1);
}
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'arena3d', 'models');
fs.mkdirSync(out, { recursive: true });
const manifest = JSON.parse(fs.readFileSync(path.join(src, 'manifest.json'), 'utf8'));

const b2t = (v) => [v[0], v[2], -v[1]];
const round = (n) => Math.round(n * 10000) / 10000;

/** Every model of one export: name -> { kind, radius, groups: name -> { joint, parts: [{ hex, neon, geometry }] } }. */
async function readExport(key) {
  const parts = manifest[key].parts;
  const names = Object.keys(parts).sort((a, b) => b.length - a.length);
  const buf = fs.readFileSync(path.join(src, `${key}.glb`));
  const gltf = await new Promise((res, rej) => new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', res, rej));
  gltf.scene.updateMatrixWorld(true);
  const models = new Map();
  const seen = new Set();
  let unmatched = 0;
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    // the exporter may add suffixes, so the longest manifest name that starts the mesh's (or its parent's) name wins
    const hit = names.find((n) => o.name === n || o.name.startsWith(n) || o.parent?.name === n);
    if (!hit || seen.has(hit)) { unmatched++; return; }
    seen.add(hit);
    const p = parts[hit];
    if (p.kind === 'marker') return;
    const origin = b2t(p.origin ?? [0, 0, 0]);
    const joint = b2t(p.joint ?? [0, 0, 0]);
    let g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
    if (!g.attributes.normal) g.computeVertexNormals();
    // model space, about the group's joint
    g.translate(-origin[0] - joint[0], -origin[1] - joint[1], -origin[2] - joint[2]);
    let m = models.get(p.model);
    if (!m) models.set(p.model, (m = { kind: p.kind, radius: p.radius || 0, groups: new Map() }));
    let grp = m.groups.get(p.group);
    if (!grp) m.groups.set(p.group, (grp = { joint, parts: [] }));
    grp.parts.push({ hex: p.color, neon: p.neon ? 1 : 0, geometry: g });
  });
  const missing = names.filter((n) => !seen.has(n));
  if (missing.length || unmatched) console.warn(`  ${key}: ${missing.length} manifest parts without a mesh, ${unmatched} meshes without a manifest part`);
  return models;
}

/** Packs models into one file. */
function writePack(file, models) {
  const header = { v: 1, models: {} };
  const chunks = [];
  let off = 0;
  const push = (arr) => {
    const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
    const at = off;
    chunks.push(b);
    off += b.length;
    const pad = (4 - (off % 4)) % 4;
    if (pad) { chunks.push(Buffer.alloc(pad)); off += pad; }
    return at;
  };
  let tris = 0, meshes = 0;
  for (const [name, m] of models) {
    const hm = (header.models[name] = { kind: m.kind, radius: m.radius, groups: {} });
    for (const [gname, grp] of m.groups) {
      // solid parts first, then the glowing ones, so each is one run of triangles
      grp.parts.sort((a, b) => a.neon - b.neon);
      const box = new THREE.Box3();
      for (const p of grp.parts) { p.geometry.computeBoundingBox(); box.union(p.geometry.boundingBox); }
      const size = box.getSize(new THREE.Vector3());
      const scale = Math.max(size.x, size.y, size.z, 1e-6) / 65534;
      const pos = [], nor = [], idx = [], pmeta = [];
      for (const p of grp.parts) {
        const g = p.geometry;
        const P = g.attributes.position, N = g.attributes.normal;
        const index = g.index ? g.index.array : null;
        const count = index ? index.length : P.count;
        const v0 = pos.length / 3, i0 = idx.length;
        const seenV = new Map();
        for (let k = 0; k < count; k++) {
          const i = index ? index[k] : k;
          const q = [Math.round((P.getX(i) - box.min.x) / scale) - 32767, Math.round((P.getY(i) - box.min.y) / scale) - 32767, Math.round((P.getZ(i) - box.min.z) / scale) - 32767];
          const n = [Math.round(N.getX(i) * 127), Math.round(N.getY(i) * 127), Math.round(N.getZ(i) * 127)];
          const key = `${q[0]},${q[1]},${q[2]},${n[0]},${n[1]},${n[2]}`;
          let at = seenV.get(key);
          if (at === undefined) {
            at = pos.length / 3;
            seenV.set(key, at);
            pos.push(...q);
            nor.push(...n);
          }
          idx.push(at);
        }
        pmeta.push([p.hex, p.neon, v0, pos.length / 3 - v0, i0, idx.length - i0]);
      }
      const nv = pos.length / 3;
      tris += idx.length / 3;
      meshes++;
      hm.groups[gname] = {
        joint: grp.joint.map(round),
        nv, ni: idx.length,
        q: [round(box.min.x), round(box.min.y), round(box.min.z), scale],
        pos: push(Int16Array.from(pos)),
        nor: push(Int8Array.from(nor)),
        idx: push(nv > 65535 ? Uint32Array.from(idx) : Uint16Array.from(idx)),
        parts: pmeta,
      };
    }
  }
  const head = Buffer.from(JSON.stringify(header), 'utf8');
  const pad = (4 - ((4 + head.length) % 4)) % 4;
  const len = Buffer.alloc(4);
  len.writeUInt32LE(head.length);
  const gz = zlib.gzipSync(Buffer.concat([len, head, Buffer.alloc(pad), ...chunks]), { level: 9 });
  fs.writeFileSync(path.join(out, file), gz);
  console.log(`${file.padEnd(24)} ${String(models.size).padStart(3)} models ${String(meshes).padStart(4)} meshes ${String(Math.round(tris)).padStart(7)} tris ${(gz.length / 1024).toFixed(0).padStart(5)} KB`);
  return gz.length;
}

const pick = (models, test) => new Map([...models].filter(([n, m]) => test(n, m)));
let total = 0;

const arenas = await readExport('LL_Arena');
const scenery = await readExport('LL_Scenery');
for (const name of arenas.keys()) {
  // an arena and what stands beside it load together
  const set = new Map([[name, arenas.get(name)]]);
  const side = name.replace('Arena', 'Scenery');
  if (scenery.has(side)) set.set(side, scenery.get(side));
  total += writePack(`${name.replace('Arena', 'arena-').toLowerCase()}.llp`, set);
}
total += writePack('champions.llp', await readExport('LL_Champions'));
total += writePack('props.llp', await readExport('LL_Props'));
// Gear is split by champion (its id's second word), so a fight loads only what its two champions can wear.
const gear = await readExport('LL_Gear');
const owners = new Set([...gear.keys()].map((n) => n.split('_')[1]));
for (const who of owners) total += writePack(`gear-${who}.llp`, pick(gear, (n) => n.split('_')[1] === who));
console.log(`total ${(total / 1024 / 1024).toFixed(2)} MB`);
