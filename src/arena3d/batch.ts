import * as THREE from 'three';

/**
 * Everything in a fight that comes and goes (sparks, shards, smoke, flames, lasers, rings, chain links) is drawn
 * from here: a few instanced meshes that are refilled every frame. Nothing is created or destroyed while a fight
 * plays, so there are no garbage-collection hitches, and a whole explosion costs one or two draw calls.
 *
 * Each frame: begin(), any number of add calls, end().
 */
export type Shape = 'box' | 'ball' | 'cyl' | 'wedge' | 'ring';

const CAP: Record<Shape, number> = { box: 640, ball: 256, cyl: 96, wedge: 96, ring: 48 };

function wedgeGeometry() {
  // A right-angled wedge like Roblox's WedgePart: full height at the back (+Z), a thin edge at the front (-Z).
  const g = new THREE.BufferGeometry();
  const a = [-0.5, -0.5, -0.5], b = [0.5, -0.5, -0.5], c = [-0.5, -0.5, 0.5], d = [0.5, -0.5, 0.5], e = [-0.5, 0.5, 0.5], f = [0.5, 0.5, 0.5];
  const tris = [a, b, d, a, d, c, c, d, f, c, f, e, a, e, f, a, f, b, a, c, e, b, f, d];
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris.flat()), 3));
  g.computeVertexNormals();
  return g;
}

/** A flat ring of outer radius 1 lying on the floor, used when the Prop_Ring model is not loaded. */
function ringGeometry() {
  const g = new THREE.RingGeometry(0.9, 1, 40);
  g.rotateX(-Math.PI / 2);
  return g;
}

interface Bucket {
  mesh: THREE.InstancedMesh;
  alpha: THREE.InstancedBufferAttribute;
  n: number;
  cap: number;
}

/** Per-instance opacity for an instanced material. */
function withAlpha<T extends THREE.Material>(m: T): T {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float iAlpha;\nvarying float vIAlpha;\nvoid main() {\n\tvIAlpha = iAlpha;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vIAlpha;\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor.a *= vIAlpha;');
  };
  return m;
}

const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const S = new THREE.Vector3();
const P = new THREE.Vector3();
const C = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);
const LOOK = new THREE.Matrix4();

export class Batches {
  private buckets = new Map<string, Bucket>();
  private geo: Record<Shape, THREE.BufferGeometry>;
  readonly group = new THREE.Group();

  constructor(ring?: THREE.BufferGeometry) {
    this.geo = {
      box: new THREE.BoxGeometry(1, 1, 1),
      ball: new THREE.IcosahedronGeometry(0.5, 1),
      cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 20),
      wedge: wedgeGeometry(),
      ring: ring ?? ringGeometry(),
    };
    this.group.name = 'fx';
  }

  private bucket(shape: Shape, lit: boolean, clear: boolean): Bucket {
    const key = `${shape}|${lit ? 1 : 0}|${clear ? 1 : 0}`;
    let b = this.buckets.get(key);
    if (!b) {
      const opts = { transparent: clear, depthWrite: !clear };
      const mat = lit ? new THREE.MeshLambertMaterial(opts) : new THREE.MeshBasicMaterial({ ...opts, toneMapped: false });
      if (clear) withAlpha(mat);
      const cap = CAP[shape];
      const mesh = new THREE.InstancedMesh(this.geo[shape], mat, cap);
      mesh.frustumCulled = false;
      mesh.count = 0;
      mesh.visible = false;
      // see-through things draw after the solid ones
      mesh.renderOrder = clear ? 2 : 1;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.setColorAt(0, C.set(0xffffff));
      mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
      const alpha = new THREE.InstancedBufferAttribute(new Float32Array(cap).fill(1), 1);
      alpha.setUsage(THREE.DynamicDrawUsage);
      mesh.geometry = mesh.geometry.clone();
      mesh.geometry.setAttribute('iAlpha', alpha);
      this.group.add(mesh);
      b = { mesh, alpha, n: 0, cap };
      this.buckets.set(key, b);
    }
    return b;
  }

  begin() {
    for (const b of this.buckets.values()) b.n = 0;
  }

  end() {
    for (const b of this.buckets.values()) {
      b.mesh.count = b.n;
      b.mesh.visible = b.n > 0;
      if (b.n > 0) {
        b.mesh.instanceMatrix.needsUpdate = true;
        b.mesh.instanceColor!.needsUpdate = true;
        b.alpha.needsUpdate = true;
      }
    }
  }

  /** One instance with a ready matrix. opacity 1 is solid; lit takes the arena's light (stone, metal, smoke). */
  put(shape: Shape, m: THREE.Matrix4, color: THREE.ColorRepresentation, opacity = 1, lit = false) {
    if (opacity <= 0.01) return;
    const b = this.bucket(shape, lit, opacity < 0.995);
    if (b.n >= b.cap) return;
    b.mesh.setMatrixAt(b.n, m);
    b.mesh.setColorAt(b.n, C.set(color));
    b.alpha.array[b.n] = opacity;
    b.n++;
  }

  /** A shape at pos, turned by quat (or not at all), sized sx, sy, sz. */
  add(shape: Shape, pos: THREE.Vector3, quat: THREE.Quaternion | null, sx: number, sy: number, sz: number, color: THREE.ColorRepresentation, opacity = 1, lit = false) {
    M.compose(pos, quat ?? Q.identity(), S.set(Math.max(1e-4, sx), Math.max(1e-4, sy), Math.max(1e-4, sz)));
    this.put(shape, M, color, opacity, lit);
  }

  ball(pos: THREE.Vector3, diameter: number, color: THREE.ColorRepresentation, opacity = 1, lit = false) {
    this.add('ball', pos, null, diameter, diameter, diameter, color, opacity, lit);
  }

  /** A flat disc on the floor: centre, radius, thickness. */
  disc(pos: THREE.Vector3, r: number, h: number, color: THREE.ColorRepresentation, opacity = 1, lit = false) {
    this.add('cyl', pos, null, 2 * r, h, 2 * r, color, opacity, lit);
  }

  /** A box from a to b (its long side), w wide and h tall, turned by `roll` about its length. */
  beam(a: THREE.Vector3, b: THREE.Vector3, w: number, h: number, color: THREE.ColorRepresentation, opacity = 1, lit = false, roll = 0) {
    const len = a.distanceTo(b);
    if (len < 1e-4) return;
    lookQuat(Q, a, b);
    if (roll) Q.multiply(ROLL.setFromAxisAngle(Z, roll));
    M.compose(P.addVectors(a, b).multiplyScalar(0.5), Q, S.set(w, h, len));
    this.put('box', M, color, opacity, lit);
  }

  /** A ring flat on the floor with outer radius r. */
  ring(pos: THREE.Vector3, r: number, color: THREE.ColorRepresentation, opacity = 1) {
    this.add('ring', pos, null, r, r, r, color, opacity, false);
  }

  dispose() {
    for (const b of this.buckets.values()) {
      b.mesh.geometry.dispose();
      (b.mesh.material as THREE.Material).dispose();
      b.mesh.dispose();
    }
    this.buckets.clear();
  }
}

const ROLL = new THREE.Quaternion();
const Z = new THREE.Vector3(0, 0, 1);

/** Like Roblox's CFrame.lookAt: turns so that -Z points from `from` to `to`. */
export function lookQuat(out: THREE.Quaternion, from: THREE.Vector3, to: THREE.Vector3): THREE.Quaternion {
  LOOK.lookAt(from, to, UP);
  return out.setFromRotationMatrix(LOOK);
}
