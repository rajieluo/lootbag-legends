// Writes packed model files (src/arena3d/models/*.llp, read by src/arena3d/assets.ts). Used by tools/web-assets.mjs
// (the Blender exports of the Roblox version) and tools/web-models.mjs (models made here).
//
// File layout (the whole file is gzipped): u32 header length, header JSON, padding to 4 bytes, binary block.
// Per group: int16 positions (quantized to the group's box, about its joint), int8 normals, uint16/uint32 indices.
import * as THREE from 'three';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'arena3d', 'models');
const round = (n) => Math.round(n * 10000) / 10000;

/** Packs models into one file. models: name -> { kind, radius, groups: name -> { joint, parts: [{ hex, neon, geometry }] } }. */
export function writePack(file, models) {
  fs.mkdirSync(out, { recursive: true });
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
