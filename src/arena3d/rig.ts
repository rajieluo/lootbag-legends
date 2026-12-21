import * as THREE from 'three';
import type { Inst } from './assets';

/**
 * Poses a champion in code (a port of the Roblox version's ArenaRig). A champion is a set of rigid groups (Torso,
 * Head, ArmL, ArmR, LegL, LegR, plus extras such as Hektor's Drone), each turning about its joint.
 *
 * Every frame the rig builds one pose from layers: a base (idle blended with a walk cycle by how fast the fighter
 * is moving), a stun wobble, one-shot clips (attack, cast, ult, hit) and a victory loop. Angles are radians in the
 * model's own frame: X is the champion's left, Y is up, Z is forward. A negative rx swings an arm or leg forward.
 */
interface Part { rx: number; ry: number; rz: number; dy: number; dz: number }
type Pose = Record<'Torso' | 'Head' | 'ArmL' | 'ArmR' | 'LegL' | 'LegR', Part>;
type Arm = 'ArmL' | 'ArmR';
type Clip = [seconds: number, apply: (p: Pose, t: number, main: Arm, off: Arm) => void];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const { sin, min, abs, PI } = Math;

// Fights are seen from high above, so the attack clips move the whole body: a lunge and a level sweep read from
// the top where a small arm swing does not.
const CLIPS: Record<string, Clip> = {
  attack: [0.4, (p, t, main, off) => {
    // wind the weapon arm back, lunge and sweep it level across the front, recover
    const dir = main === 'ArmR' ? -1 : 1;
    const twist = t < 0.3 ? 0.9 * (t / 0.3) : t < 0.6 ? 0.9 - 1.7 * ((t - 0.3) / 0.3) : -0.8 * (1 - (t - 0.6) / 0.4);
    const e = sin(PI * t);
    const up = min(1, t / 0.2) * min(1, (1 - t) / 0.25);
    p[main].rx += -1.5 * up;
    p[off].rx += 0.5 * e;
    p.Torso.ry += dir * twist;
    p.Torso.rx += 0.22 * e;
    p.Torso.dz += 0.9 * sin(PI * clamp01((t - 0.15) / 0.7));
  }],
  shoot: [0.36, (p, t, main, off) => {
    // the weapon arm snaps out level, then the body kicks back from the shot
    const up = min(1, t / 0.15) * min(1, (1 - t) / 0.35);
    const kick = t < 0.15 ? 0 : sin((PI * (t - 0.15)) / 0.85);
    p[main].rx += -1.5 * up;
    p[off].rx += -0.7 * up;
    p.Torso.rx += -0.2 * kick;
    p.Torso.dz += 0.35 * up - 0.9 * kick;
  }],
  slash: [0.42, (p, t, main, off) => {
    // a full-arm sword cut: the blade arm goes out level to the side, the whole body lunges and whips round so
    // the sword sweeps across the front, then recovers
    const dir = main === 'ArmR' ? -1 : 1;
    const up = min(1, t / 0.15) * min(1, (1 - t) / 0.3);
    const twist = t < 0.25 ? 1.1 * (t / 0.25) : t < 0.55 ? 1.1 - 2.5 * ((t - 0.25) / 0.3) : -1.4 * (1 - (t - 0.55) / 0.45);
    const e = sin(PI * t);
    p[main].rz += dir * 1.45 * up;
    p[main].rx += -0.5 * up;
    p[off].rx += 0.6 * e;
    p.Torso.ry += dir * twist;
    p.Torso.rx += 0.25 * e;
    p.Torso.dz += 1.4 * sin(PI * clamp01((t - 0.1) / 0.75));
  }],
  whirl: [0.35, (p, t, main, off) => {
    // a spinning champion's blow landing: the body dips into it and the free arm flings out
    const e = sin(PI * t);
    p.Torso.rx += 0.2 * e;
    p.Torso.dy += -0.25 * e;
    p[off].rz += (main === 'ArmR' ? 1 : -1) * 0.9 * e;
  }],
  cast: [0.55, (p, t) => {
    // both arms sweep up, head tips back, a small lift
    const e = sin(PI * min(1, t * 1.15));
    p.ArmL.rx += -2.3 * e;
    p.ArmR.rx += -2.3 * e;
    p.ArmL.rz += 0.35 * e;
    p.ArmR.rz += -0.35 * e;
    p.Head.rx += -0.25 * e;
    p.Torso.dy += 0.35 * e;
  }],
  ult: [0.95, (p, t) => {
    // jump and spin with arms thrown wide
    const e = sin(PI * t);
    const s = t * t * (3 - 2 * t);
    p.ArmL.rx += -2.9 * e;
    p.ArmR.rx += -2.9 * e;
    p.ArmL.rz += 0.6 * e;
    p.ArmR.rz += -0.6 * e;
    p.Head.rx += -0.3 * e;
    p.Torso.dy += 1.5 * e;
    p.Torso.ry += 2 * PI * s;
    p.LegL.rx += 0.5 * e;
    p.LegR.rx += -0.5 * e;
  }],
  hit: [0.2, (p, t) => {
    const e = 1 - t;
    p.Torso.rx += -0.32 * e;
    p.Head.rx += -0.25 * e;
    p.ArmL.rz += 0.5 * e;
    p.ArmR.rz += -0.5 * e;
    p.Torso.dz += -0.3 * e;
  }],
};

const SKIP = new Set(['Ring', 'Sword', 'Boulder']);
const CHILD_OF_TORSO = new Set(['Head', 'ArmL', 'ArmR']);
const blank = (): Part => ({ rx: 0, ry: 0, rz: 0, dy: 0, dz: 0 });

export class Rig {
  /** The posed body: every rig group hangs under here (not the ring or the weapon), so it can fade or tip over as one. */
  readonly body = new THREE.Group();
  readonly groups: Record<string, THREE.Object3D> = {};
  private joints: Record<string, THREE.Vector3> = {};
  private torsoJoint: THREE.Vector3;
  private clips: Record<string, number> = {};
  private pose: Pose = { Torso: blank(), Head: blank(), ArmL: blank(), ArmR: blank(), LegL: blank(), LegR: blank() };
  stunUntil = -1;
  victory = false;
  main: Arm = 'ArmR';
  attackClip = 'attack';
  /** The weapon arm is held straight out to the side (a champion who whirls with an orbiting weapon). */
  hold = false;

  /** Takes the rig groups out of a model copy; returns null for a model with no Torso. */
  static from(inst: Inst, seed: number): Rig | null {
    return inst.groups.Torso ? new Rig(inst, seed) : null;
  }

  private constructor(inst: Inst, private seed: number) {
    this.body.name = 'Rig';
    this.torsoJoint = inst.tpl.groups.get('Torso')!.joint.clone();
    for (const [name, mesh] of Object.entries(inst.groups)) {
      if (SKIP.has(name)) continue;
      // Each group gets a holder at its joint, so gear can be added to it and turn with it.
      const holder = new THREE.Group();
      holder.name = name;
      mesh.position.set(0, 0, 0);
      holder.add(mesh);
      this.groups[name] = holder;
      this.joints[name] = inst.tpl.groups.get(name)!.joint.clone();
    }
    for (const [name, holder] of Object.entries(this.groups)) {
      if (CHILD_OF_TORSO.has(name) || (name !== 'Torso' && name !== 'LegL' && name !== 'LegR' && name !== 'Drone')) {
        // Head and arms (and any other extra) ride on the torso
        holder.position.copy(this.joints[name]).sub(this.torsoJoint);
        this.groups.Torso.add(holder);
      } else {
        holder.position.copy(this.joints[name]);
        this.body.add(holder);
      }
    }
    this.groups.Torso.rotation.order = 'YXZ';
    inst.root.add(this.body);
  }

  /** Start a one-shot clip ("attack" plays the champion's own attack clip). A clip that is already playing restarts. */
  play(name: string, clock: number) {
    if (name === 'attack') name = this.attackClip;
    if (CLIPS[name]) this.clips[name] = clock;
  }

  /** When a clip was started, if it is still on the list. */
  started(name: string): number | undefined {
    return this.clips[name === 'attack' ? this.attackClip : name];
  }

  /** speed: sim units per second. clock: real seconds. now: playback seconds (stuns are timed in playback time). */
  update(speed: number, clock: number, now: number, dead: boolean) {
    const p = this.pose;
    for (const k in p) {
      const q = p[k as keyof Pose];
      q.rx = q.ry = q.rz = q.dy = q.dz = 0;
    }
    const main = this.main, off: Arm = main === 'ArmR' ? 'ArmL' : 'ArmR';
    if (!dead) {
      // base: idle breathing blended with a walk cycle
      const w = clamp01(speed / 150);
      const sw = sin(clock * 11 + this.seed);
      p.LegL.rx = sw * 0.75 * w;
      p.LegR.rx = -sw * 0.75 * w;
      p.ArmL.rx = -sw * 0.5 * w;
      p.ArmR.rx = sw * 0.5 * w;
      p.Torso.dy = abs(sw) * 0.28 * w + sin(clock * 2.3 + this.seed) * 0.07 * (1 - w);
      p.Torso.rx = 0.12 * w;
      p.Torso.rz = sw * 0.05 * w;
      p.Head.rx = sin(clock * 1.7 + this.seed) * 0.05;
      p.ArmL.rz = 0.07 + sin(clock * 2.3 + this.seed) * 0.04;
      p.ArmR.rz = -0.07 - sin(clock * 2.3 + this.seed) * 0.04;
      if (this.hold) {
        // the weapon arm held straight out to the side, fist on the grip of the orbiting weapon; the body leans
        // away from the pull and the other arm trails behind
        const out = main === 'ArmR' ? -1 : 1;
        p[main].rx = 0;
        p[main].rz = out * 1.5;
        p[off].rx = 0.35;
        p.Torso.rz += -out * 0.12;
      }
      if (now < this.stunUntil) {
        p.Head.rz += sin(clock * 14) * 0.28;
        p.Head.rx += 0.2;
        p.Torso.rz += sin(clock * 7) * 0.1;
        p.ArmL.rx += 0.2;
        p.ArmR.rx += 0.2;
      }
      if (this.victory) {
        const j = abs(sin(clock * 6));
        p.Torso.dy += j * 1.0;
        p.ArmL.rx += -2.8;
        p.ArmR.rx += -2.8;
        p.ArmL.rz += 0.4 + j * 0.2;
        p.ArmR.rz += -0.4 - j * 0.2;
        p.Head.rx += -0.2;
      }
      for (const name in this.clips) {
        const clip = CLIPS[name];
        const t = (clock - this.clips[name]) / clip[0];
        if (t >= 1 || t < 0) delete this.clips[name];
        else clip[1](p, t, main, off);
      }
    }
    const tj = this.torsoJoint;
    const g = this.groups;
    g.Torso.position.set(tj.x, tj.y + p.Torso.dy, tj.z + p.Torso.dz);
    g.Torso.rotation.set(p.Torso.rx, p.Torso.ry, p.Torso.rz);
    for (const name in g) {
      if (name === 'Torso') continue;
      const h = g[name];
      if (name === 'LegL' || name === 'LegR') h.rotation.set(p[name].rx, 0, 0);
      else if (name === 'Drone') h.position.set(this.joints.Drone.x, this.joints.Drone.y + sin(clock * 3 + this.seed) * 0.3, this.joints.Drone.z);
      else {
        const q = (p as Record<string, Part | undefined>)[name];
        if (q) h.rotation.set(q.rx, q.ry, q.rz);
      }
    }
  }
}
