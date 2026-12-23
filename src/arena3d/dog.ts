import * as THREE from 'three';
import { instance, model, tintMaterial, type Inst, type SkinMap } from './assets';
import { SIDE_COLOR } from './fighter';

/**
 * Bolt, Tilly's clockwork dog: a four-legged model posed in code. He trots, gallops when he is sent out or called home,
 * and stands panting when he has nowhere to go; the key on his back never stops turning. The arena (or the portrait)
 * says where he is and starts his one-shot clips.
 */
const { sin, min, max, abs, PI } = Math;
const lerpAngle = (a: number, b: number, k: number) => a + ((((b - a + PI) % (2 * PI)) + 2 * PI) % (2 * PI) - PI) * k;

/**
 * What Bolt wears: Tilly's skin recolours him too (its own map for him if it has one), a costume skin brings parts of
 * his own, and a companion swap is another model with his groups. Filled in by looks.ts.
 */
export interface PetLook { model?: string; skin?: SkinMap; skinKey?: string; dress?: (inst: Inst) => void }

/** Clip lengths in seconds. nip: a snap at the enemy. bark: off he goes. shake: Rattle. */
/** He is drawn a little larger than he is in the fight's rules, so he reads from the camera's height. */
const SIZE = 1.35;
const CLIP = { nip: 0.28, bark: 0.4, shake: 0.5 } as const;
export type DogClip = keyof typeof CLIP;

export class Dog {
  readonly root = new THREE.Group();
  private g: Record<string, THREE.Object3D> = {};
  private rest: Record<string, THREE.Vector3> = {};
  private started: Partial<Record<DogClip, number>> = {};
  private yaw: number | null = null;
  private gait = 0;
  /** Galloping right now (not when the fight ends mid-run and he pulls up). */
  running = false;
  private bornAt: number | null = null;
  private last = new THREE.Vector3();

  /** Null when the models have not been loaded. */
  static create(parent: THREE.Object3D, side: 0 | 1, look: PetLook = {}): Dog | null {
    const inst = instance(look.model && model(look.model) ? look.model : 'Bolt', { skin: look.skin, skinKey: look.skinKey, tint: { Tint: tintMaterial(SIDE_COLOR[side], true) } });
    if (!inst) return null;
    look.dress?.(inst);
    const dog = new Dog(parent, inst.groups);
    // what he wears was added in his model's own space, beside the group it rides on: move it onto that group
    for (const extra of [...inst.root.children]) {
      const host = dog.g[extra.userData.host as string];
      if (!host || extra === inst.groups[extra.name]) continue;
      const hold = new THREE.Group();
      hold.position.copy(inst.tpl.groups.get(extra.userData.host as string)!.joint).negate();
      hold.add(extra);
      host.add(hold);
    }
    return dog;
  }

  private constructor(private parent: THREE.Object3D, groups: Record<string, THREE.Mesh>) {
    // Everything hangs on the torso, the jaw on the head.
    const joint = (n: string) => groups[n].position.clone();
    const torso = joint('Torso');
    for (const name of Object.keys(groups)) {
      const holder = new THREE.Group();
      const on = name === 'Torso' ? null : name === 'Jaw' ? 'Head' : 'Torso';
      holder.position.copy(joint(name));
      if (on) holder.position.sub(joint(on));
      this.rest[name] = holder.position.clone();
      this.g[name] = holder;
    }
    for (const [name, mesh] of Object.entries(groups)) {
      mesh.position.set(0, 0, 0);
      this.g[name].add(mesh);
      (name === 'Torso' ? this.root : this.g[name === 'Jaw' ? 'Head' : 'Torso']).add(this.g[name]);
    }
    this.rest.Torso = torso;
    this.root.name = 'Bolt';
    this.root.visible = false;
    parent.add(this.root);
  }

  play(clip: DogClip, clock: number) {
    this.started[clip] = clock;
  }

  /** Off the stage (he is in pieces). The next update() puts him back together with a hop. */
  hide() {
    this.root.visible = false;
    this.bornAt = this.yaw = null;
  }

  get shown() {
    return this.root.visible;
  }

  /** at: where he is on the floor. state: 0 circling Tilly, 1 circling his spot, 2 running. face: where he looks when he stands still. still: he was there all along, so no hop in (a portrait). */
  update(at: THREE.Vector3, state: 0 | 1 | 2, face: THREE.Vector3, clock: number, dt: number, still = false) {
    if (!this.root.visible) {
      this.root.visible = true;
      this.bornAt = still ? clock - 1 : clock;
      this.last.copy(at);
    }
    const dx = at.x - this.last.x, dz = at.z - this.last.z;
    const speed = dt > 0 ? Math.hypot(dx, dz) / dt : 0; // studs a second
    this.last.copy(at);
    const moving = speed > 1.5;
    const want = moving ? Math.atan2(dx, dz) : Math.atan2(face.x - at.x, face.z - at.z);
    this.yaw = this.yaw === null ? want : lerpAngle(this.yaw, want, 1 - Math.exp(-dt * 14));
    const w = dt > 0 ? min(1, speed / 6) : 0;
    this.gait += (w - this.gait) * min(1, dt * 12);
    const k = this.gait;
    const run = (this.running = state === 2 && k > 0.15);

    const { Torso, Head, Jaw, Tail, Key, ArmL, ArmR, LegL, LegR } = this.g;
    const f = clock * (run ? 24 : 15);
    let bodyY = sin(clock * 5) * 0.03, pitch = 0, roll = 0, head = sin(clock * 2.1) * 0.08, turn = sin(clock * 1.3) * 0.2 * (1 - k), jaw = 0.12 + 0.1 * sin(clock * 9), snap = 0;
    if (run) {
      // gallop: front legs together, back legs together, the body rocking between them, ears level with the wind
      ArmL.rotation.x = sin(f) * 1.0 * k;
      ArmR.rotation.x = sin(f - 0.5) * 1.0 * k;
      LegL.rotation.x = -sin(f - 0.2) * 1.0 * k;
      LegR.rotation.x = -sin(f - 0.7) * 1.0 * k;
      pitch = sin(f + 0.8) * 0.2 * k;
      bodyY += abs(sin(f)) * 0.55 * k;
      head -= pitch * 0.7;
      jaw = 0.4;
    } else {
      // trot: legs in diagonal pairs
      const sw = sin(f) * 0.6 * k;
      ArmL.rotation.x = LegR.rotation.x = sw;
      ArmR.rotation.x = LegL.rotation.x = -sw;
      bodyY += abs(sin(f)) * 0.18 * k;
      roll = sin(f) * 0.05 * k;
    }
    const clip = (name: DogClip) => {
      const t0 = this.started[name];
      const t = t0 === undefined ? 1 : (clock - t0) / CLIP[name];
      return t >= 0 && t < 1 ? t : null;
    };
    const nip = clip('nip'), bark = clip('bark'), shake = clip('shake');
    if (nip !== null) {
      // jaws wide, then the head shoots out and they clap shut
      snap = sin(PI * max(0, (nip - 0.2) / 0.8));
      jaw = nip < 0.4 ? 0.8 : 0;
    }
    if (bark !== null) {
      const e = sin(PI * bark);
      head -= 0.45 * e;
      jaw = 0.75 * abs(sin(bark * PI * 2));
      pitch -= 0.15 * e;
    }
    let keySpin = clock * (run ? 14 : 5);
    if (shake !== null) {
      // the whole dog rattles from nose to tail, all four feet off the floor
      const e = min(1, shake / 0.1) * min(1, (1 - shake) / 0.35);
      const j = sin(shake * 62);
      roll += 0.5 * j * e;
      turn += -0.6 * j * e;
      bodyY += 0.7 * sin(PI * shake);
      jaw = 0.5 * e;
      keySpin += shake * 30;
    }
    Torso.position.y = this.rest.Torso.y + bodyY;
    Torso.rotation.set(pitch, 0, roll);
    Head.rotation.set(head, turn, 0);
    Head.position.copy(this.rest.Head);
    Head.position.z += 0.7 * snap;
    Jaw.rotation.x = jaw;
    Tail.rotation.set(run ? -0.5 : 0, 0, sin(clock * (run ? 20 : 13)) * 0.6);
    Key.rotation.y = keySpin;

    const q = min(1, (clock - this.bornAt!) / 0.35) - 1;
    this.root.position.copy(at);
    this.root.position.y += 2 * -q * (1 + q) * 2;
    this.root.rotation.y = this.yaw;
    this.root.scale.setScalar(SIZE * max(0.02, 1 + 2.7 * q ** 3 + 1.7 * q ** 2));
  }

  dispose() {
    this.parent.remove(this.root);
  }
}
