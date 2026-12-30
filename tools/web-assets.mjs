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
// Models made for the web game itself (Tilly, Bolt, Jinhou) come from tools/web-models.mjs, into a pack of their own.
// The file layout is in tools/llp.mjs.
// Axes are converted by the glTF exporter already: Blender (x, y, z) is (x, z, -y) here, 1 unit = 1 Roblox stud.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import fs from 'node:fs';
import path from 'node:path';
import { writePack } from './llp.mjs';

const src = process.argv[2];
if (!src) {
  console.error('usage: node tools/web-assets.mjs <exports folder with LL_*.glb and manifest.json>');
  process.exit(1);
}
const manifest = JSON.parse(fs.readFileSync(path.join(src, 'manifest.json'), 'utf8'));

const b2t = (v) => [v[0], v[2], -v[1]];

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
