import * as THREE from 'three';

/**
 * Loads the packed low-poly models (src/arena3d/models/*.llp, written by tools/web-assets.mjs from the Blender
 * exports and by tools/web-models.mjs) and builds Three.js objects from them.
 *
 * Model conventions, the same as the Roblox version's: a model's origin is on the ground, up is +Y, its front is +Z,
 * and weapons and projectiles point along +X. One unit is one stud; the fight sim's 10 units are one stud.
 * A model is a set of rigid groups (Torso, Head, ArmL, ...). Each group is one mesh whose origin is its joint.
 */

/** One coloured part inside a group mesh: colour, glows, first vertex, vertex count, first index, index count. */
type PartMeta = [hex: string, neon: 0 | 1, v0: number, vn: number, i0: number, in_: number];

export interface GroupTpl {
  name: string;
  /** The joint the group turns about, from the model's origin. */
  joint: THREE.Vector3;
  /** Positions, normals and indices only; colours are added per look (see lookGeometry). */
  base: THREE.BufferGeometry;
  parts: PartMeta[];
  /** Coloured geometries by skin key ('' is the model's own colours). */
  looks: Map<string, THREE.BufferGeometry>;
}

export interface ModelTpl {
  name: string;
  kind: string;
  radius: number;
  groups: Map<string, GroupTpl>;
}

/** A skin: part colour (hex) -> new colour, which may end in _n (glows), _m (metal) or _x (the part is removed). */
export type SkinMap = Record<string, string>;

const files = import.meta.glob('./models/*.llp', { query: '?url', import: 'default' }) as Record<string, () => Promise<string>>;
const packs = new Map<string, Promise<void>>();
const models = new Map<string, ModelTpl>();

/** Shared by everything that is lit: flat colours from the vertices. */
export const SOLID = new THREE.MeshLambertMaterial({ vertexColors: true });
/** Shared by everything that glows (Roblox's Neon): unlit, so it stays bright in any arena's light. */
export const NEON = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

async function bytes(url: string): Promise<ArrayBuffer> {
  let raw: ArrayBuffer;
  if (url.startsWith('data:')) {
    // The single-file build carries the models inside the page; decode without a fetch.
    const b = atob(url.slice(url.indexOf(',') + 1));
    const u = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    raw = u.buffer;
  } else raw = await (await fetch(url)).arrayBuffer();
  return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

/** True when this browser can load the models at all (3D fights fall back to 2D otherwise). */
export const canLoad = () => typeof DecompressionStream !== 'undefined';

/** Loads one pack (once) and registers its models. name: 'champions', 'props', 'arena-forge', 'gear-brakka'... */
export function loadPack(name: string): Promise<void> {
  let p = packs.get(name);
  if (!p) {
    const file = files[`./models/${name}.llp`];
    p = file ? file().then(bytes).then(readPack) : Promise.resolve();
    packs.set(name, p);
    p.catch(() => packs.delete(name));
  }
  return p;
}

/** Every champion: the pack from the Roblox version's Blender files and the one made here (tools/web-models.mjs). */
export const loadChampions = () => Promise.all([loadPack('champions'), loadPack('champions-web')]);

export const hasPack = (name: string) => `./models/${name}.llp` in files;

function readPack(buf: ArrayBuffer) {
  const headLen = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, headLen)));
  const base = 4 + headLen + ((4 - ((4 + headLen) % 4)) % 4);
  for (const [name, m] of Object.entries(head.models) as [string, any][]) {
    const tpl: ModelTpl = { name, kind: m.kind, radius: m.radius, groups: new Map() };
    for (const [gname, g] of Object.entries(m.groups) as [string, any][]) {
      const q = new Int16Array(buf, base + g.pos, g.nv * 3);
      const pos = new Float32Array(g.nv * 3);
      for (let i = 0; i < pos.length; i++) pos[i] = (q[i] + 32767) * g.q[3] + g.q[i % 3];
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, base + g.nor, g.nv * 3), 3, true));
      geo.setIndex(new THREE.BufferAttribute(g.nv > 65535 ? new Uint32Array(buf, base + g.idx, g.ni) : new Uint16Array(buf, base + g.idx, g.ni), 1));
      geo.computeBoundingSphere();
      geo.computeBoundingBox();
      tpl.groups.set(gname, { name: gname, joint: new THREE.Vector3(g.joint[0], g.joint[1], g.joint[2]), base: geo, parts: g.parts, looks: new Map() });
    }
    models.set(name, tpl);
  }
}

export const model = (name: string) => models.get(name);

const tmpColor = new THREE.Color();

/**
 * A group's geometry with its parts coloured. Solid parts draw with material 0 and glowing ones with material 1
 * (geometry groups), so a mesh takes [SOLID, NEON] or a fighter's own pair. A skin recolours, lights up or removes parts.
 */
export function lookGeometry(g: GroupTpl, skin?: SkinMap, skinKey = ''): THREE.BufferGeometry {
  const key = skin ? skinKey : '';
  let geo = g.looks.get(key);
  if (geo) return geo;
  geo = new THREE.BufferGeometry();
  geo.setAttribute('position', g.base.getAttribute('position'));
  geo.setAttribute('normal', g.base.getAttribute('normal'));
  geo.setIndex(g.base.getIndex());
  geo.boundingSphere = g.base.boundingSphere;
  geo.boundingBox = g.base.boundingBox;
  const col = new Float32Array(g.base.getAttribute('position').count * 3);
  for (const [hex, neon, v0, vn, i0, in_] of g.parts) {
    const to = skin?.[hex];
    const finish = to ? to.slice(6) : '';
    if (finish === '_x') continue;
    tmpColor.set(`#${to ? to.slice(0, 6) : hex}`);
    for (let v = v0; v < v0 + vn; v++) { col[v * 3] = tmpColor.r; col[v * 3 + 1] = tmpColor.g; col[v * 3 + 2] = tmpColor.b; }
    const mat = finish === '_n' ? 1 : finish === '_m' ? 0 : neon;
    const last = geo.groups[geo.groups.length - 1];
    if (last && last.materialIndex === mat && last.start + last.count === i0) last.count += in_;
    else geo.addGroup(i0, in_, mat);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.looks.set(key, geo);
  return geo;
}

/** A group with every part in one flat colour of the caller's choosing (team rings, "Tint" groups): no vertex colours. */
function tintGeometry(g: GroupTpl): THREE.BufferGeometry {
  let geo = g.looks.get('*tint');
  if (geo) return geo;
  geo = new THREE.BufferGeometry();
  geo.setAttribute('position', g.base.getAttribute('position'));
  geo.setAttribute('normal', g.base.getAttribute('normal'));
  geo.setIndex(g.base.getIndex());
  geo.boundingSphere = g.base.boundingSphere;
  geo.boundingBox = g.base.boundingBox;
  g.looks.set('*tint', geo);
  return geo;
}

export interface Inst {
  root: THREE.Group;
  groups: Record<string, THREE.Mesh>;
  tpl: ModelTpl;
}

export interface InstOpts {
  skin?: SkinMap;
  skinKey?: string;
  /** Materials [solid, glowing] for this copy alone, so it can fade or flash without touching others. */
  materials?: [THREE.Material, THREE.Material];
  /** Groups drawn in one flat colour: name -> material (see tintMaterial). */
  tint?: Record<string, THREE.Material>;
}

/** A copy of a model: a Group at the model's origin holding one Mesh per group, each at its joint. */
export function instance(name: string, opts: InstOpts = {}): Inst | null {
  const tpl = models.get(name);
  if (!tpl) return null;
  const root = new THREE.Group();
  root.name = name;
  const groups: Record<string, THREE.Mesh> = {};
  const mats = opts.materials ?? [SOLID, NEON];
  for (const g of tpl.groups.values()) {
    const tint = opts.tint?.[g.name];
    const mesh = tint ? new THREE.Mesh(tintGeometry(g), tint) : new THREE.Mesh(lookGeometry(g, opts.skin, opts.skinKey), mats);
    mesh.name = g.name;
    mesh.position.copy(g.joint);
    root.add(mesh);
    groups[g.name] = mesh;
  }
  return { root, groups, tpl };
}

const tints = new Map<string, THREE.Material>();
/** A shared flat-colour material. glow: unlit (neon). */
export function tintMaterial(color: number, glow: boolean): THREE.Material {
  const key = `${color}|${glow}`;
  let m = tints.get(key);
  if (!m) {
    m = glow ? new THREE.MeshBasicMaterial({ color, toneMapped: false }) : new THREE.MeshLambertMaterial({ color });
    tints.set(key, m);
  }
  return m;
}
