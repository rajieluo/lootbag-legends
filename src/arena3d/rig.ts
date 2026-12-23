import * as THREE from 'three';
import type { Inst } from './assets';

/**
 * Poses a champion in code (a port of the Roblox version's ArenaRig). A champion is a set of rigid groups (Torso,
 * Head, ArmL, ArmR, LegL, LegR, plus extras such as Hektor's Drone), each turning about its joint.
 *
 * Every frame the rig builds one pose from layers: a base (idle blended with a walk cycle by how fast the fighter
 * is moving), a stun wobble, one-shot clips (attack, cast, ult, hit) and a victory loop. Angles are radians in the
 * model's own frame: X is the champion's left, Y is up, Z is forward. A negative rx swings an arm or leg forward.
 *
 * Some models have more groups (Searra and her dragon): WingL, WingR and Tail ride on the Torso, Flame on ArmL and
 * Jaw on the Head. A wing lifts with rz (positive on the left wing, negative on the right) and folds back with ry
 * (the same signs); a positive rx opens the jaw or tips the head down. s grows a group (the flame flickers).
 * Body is no group of its own: it moves and turns the whole posed body about its middle, legs and all (a somersault).
 * A four-legged model (the dragon) has its front legs as ArmL / ArmR and its own base pose and clips.
 */
interface Part { rx: number; ry: number; rz: number; dy: number; dz: number; s: number }
const NAMES = ['Torso', 'Head', 'ArmL', 'ArmR', 'LegL', 'LegR', 'WingL', 'WingR', 'Tail', 'Jaw', 'Flame', 'Body'] as const;
type Pose = Record<(typeof NAMES)[number], Part>;
type Arm = 'ArmL' | 'ArmR';
type Clip = [seconds: number, apply: (p: Pose, t: number, main: Arm, off: Arm) => void];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const { sin, min, max, abs, PI } = Math;
/** Lifts both wings by a (radians) and folds them back by b. */
const wings = (p: Pose, a: number, b = 0) => {
  p.WingL.rz += a;
  p.WingR.rz -= a;
  p.WingL.ry += b;
  p.WingR.ry -= b;
};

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
  // ---- Searra
  claw: [0.38, (p, t, main, off) => {
    // the clawed hand goes up, then rakes down across the front as she lunges; her wings flare with it
    const dir = main === 'ArmR' ? -1 : 1;
    const up = min(1, t / 0.18) * min(1, (1 - t) / 0.3);
    const twist = t < 0.25 ? 0.7 * (t / 0.25) : t < 0.55 ? 0.7 - 1.6 * ((t - 0.25) / 0.3) : -0.9 * (1 - (t - 0.55) / 0.45);
    const e = sin(PI * t);
    p[main].rx += -2.1 * up;
    p[main].rz += dir * 0.7 * up * (1 - t);
    p[off].rx += 0.5 * e;
    p.Torso.ry += dir * twist;
    p.Torso.rx += 0.3 * e;
    p.Torso.dz += 1.1 * sin(PI * clamp01((t - 0.1) / 0.75));
    wings(p, 0.4 * e, 0.25 * e);
    p.Tail.ry += -dir * 0.5 * e;
  }],
  hurl: [0.5, (p, t, _main, off) => {
    // Fireblast: the flame hand winds back over her shoulder and throws; the wings snap open with the throw
    const back = t < 0.3 ? t / 0.3 : max(0, 1 - (t - 0.3) / 0.12);
    const thr = clamp01((t - 0.3) / 0.12) * min(1, (1 - t) / 0.4);
    p[off].rx += -2.9 * back - 1.5 * thr;
    p.Torso.ry += (off === 'ArmL' ? 1 : -1) * (0.5 * back - 0.45 * thr);
    p.Torso.rx += -0.18 * back + 0.32 * thr;
    p.Torso.dz += 0.6 * thr;
    p.Head.rx += -0.15 * back;
    wings(p, -0.15 * back + 0.6 * thr, 0.3 * back - 0.3 * thr);
    p.Flame.s += 0.7 * back - 0.85 * clamp01((t - 0.3) / 0.1) * min(1, (1 - t) / 0.3);
  }],
  wave: [0.62, (p, t) => {
    // Flame Wave: both arms rise wide, then drive forward and down as the wings beat the fire out ahead of her
    const up = min(1, t / 0.25);
    const push = clamp01((t - 0.27) / 0.16);
    const out = min(1, (1 - t) / 0.3);
    const rx = (-2.7 * up * (1 - push) - 1.25 * push) * out;
    p.ArmL.rx += rx;
    p.ArmR.rx += rx;
    p.ArmL.rz += 0.9 * up * (1 - push) * out;
    p.ArmR.rz += -0.9 * up * (1 - push) * out;
    p.Torso.rx += (-0.2 * up * (1 - push) + 0.45 * push) * out;
    p.Torso.dy += 0.5 * up * (1 - push);
    p.Head.rx += -0.2 * up * (1 - push);
    wings(p, (0.75 * up * (1 - push) - 0.45 * push) * out, (0.2 * up * (1 - push) - 0.75 * push) * out);
    p.Flame.s += 0.8 * up * out;
  }],
  // ---- Searra's dragon
  swipe: [0.4, (p, t, main, off) => {
    // a front claw lifts and rakes across as the whole body lunges
    const dir = main === 'ArmR' ? -1 : 1;
    const up = min(1, t / 0.2) * min(1, (1 - t) / 0.3);
    const twist = t < 0.3 ? 0.5 * (t / 0.3) : t < 0.6 ? 0.5 - 1.1 * ((t - 0.3) / 0.3) : -0.6 * (1 - (t - 0.6) / 0.4);
    const e = sin(PI * t);
    p[main].rx += -1.7 * up;
    p[main].rz += dir * 0.5 * up * (1 - t);
    p[off].rx += 0.3 * e;
    p.Torso.ry += dir * twist;
    p.Torso.rx += -0.16 * up;
    p.Torso.dy += 0.35 * up;
    p.Torso.dz += 1.3 * sin(PI * clamp01((t - 0.12) / 0.75));
    p.Head.rx += 0.3 * e;
    p.Jaw.rx += 0.35 * e;
    wings(p, 0.3 * e, 0.2 * e);
    p.Tail.ry += -dir * 0.6 * e;
  }],
  gape: [0.3, (p, t) => {
    // Gorge readied: the head draws back and the jaws open
    const e = sin(PI * min(1, t * 1.3));
    p.Head.rx += -0.3 * e;
    p.Head.dz += -0.4 * e;
    p.Jaw.rx += 0.75 * e;
  }],
  bite: [0.42, (p, t) => {
    // Gorge: jaws wide as the head draws back, then it shoots forward and snaps shut
    const back = t < 0.28 ? t / 0.28 : max(0, 1 - (t - 0.28) / 0.1);
    const snap = clamp01((t - 0.28) / 0.1) * min(1, (1 - t) / 0.4);
    p.Head.rx += -0.35 * back + 0.3 * snap;
    p.Head.dz += -0.5 * back + 1.9 * snap;
    p.Head.dy += -0.5 * snap;
    p.Jaw.rx += 0.95 * back;
    p.Torso.dz += 1.1 * snap;
    p.Torso.rx += 0.14 * snap;
    wings(p, 0.25 * back, 0.35 * snap);
  }],
  cleave: [0.7, (p, t) => {
    // Fury Wing: she rears with her wings high, then slams them forward and breathes out over the cut
    const rear = t < 0.32 ? t / 0.32 : max(0, 1 - (t - 0.32) / 0.14);
    const slam = clamp01((t - 0.32) / 0.14) * min(1, (1 - t) / 0.38);
    p.Torso.rx += -0.4 * rear + 0.2 * slam;
    p.Torso.dy += 0.9 * rear;
    p.ArmL.rx += -0.9 * rear;
    p.ArmR.rx += -0.9 * rear;
    p.Head.rx += -0.35 * rear + 0.25 * slam;
    p.Head.dz += 0.9 * slam;
    p.Jaw.rx += 0.9 * slam;
    wings(p, 0.95 * rear - 0.25 * slam, 0.35 * rear - 0.7 * slam);
    p.Tail.ry += 0.7 * slam;
  }],
  roar: [0.85, (p, t) => {
    // she rears her head back and roars, wings thrown up and shaking
    const e = min(1, t / 0.2) * min(1, (1 - t) / 0.3);
    const shake = sin(t * 60) * 0.05 * e;
    p.Torso.rx += -0.3 * e;
    p.Torso.dy += 0.5 * e;
    p.Head.rx += -0.6 * e + shake;
    p.Head.rz += shake * 2;
    p.Jaw.rx += 0.95 * e;
    p.ArmL.rx += -0.5 * e;
    p.ArmR.rx += -0.5 * e;
    wings(p, 0.8 * e + shake * 2, 0.1 * e);
  }],
  // ---- Tilly
  toss: [0.36, (p, t, main, off) => {
    // Gear Toss: the gear is already leaving her hand, so the arm is out at once, sidearm, and follows through across
    const dir = main === 'ArmR' ? -1 : 1;
    const up = min(1, t / 0.1) * min(1, (1 - t) / 0.4);
    const across = clamp01(t / 0.45) * min(1, (1 - t) / 0.4);
    p[main].rx += -1.45 * up;
    p[main].rz += dir * 0.9 * up * (1 - t);
    p[off].rx += 0.6 * up;
    p.Torso.ry += dir * (0.55 * up * (1 - t) - 0.75 * across);
    p.Torso.rx += 0.18 * across;
    p.Torso.dz += 0.7 * across;
  }],
  fetch: [0.7, (p, t, main, off) => {
    // Fetch!: a big overhand throw, then she stays pointing after him, wrench up, on her toes
    const back = t < 0.22 ? t / 0.22 : max(0, 1 - (t - 0.22) / 0.1);
    const out = clamp01((t - 0.22) / 0.1) * min(1, (1 - t) / 0.25);
    p[main].rx += -3.0 * back - 1.6 * out;
    p[off].rx += 0.5 * back - 2.5 * out;
    p.Torso.rx += -0.25 * back + 0.28 * out;
    p.Torso.dz += -0.3 * back + 0.7 * out;
    p.Torso.dy += 0.35 * sin(PI * clamp01((t - 0.15) / 0.4));
    p.Head.rx += -0.2 * out;
  }],
  rattle: [0.55, (p, t) => {
    // Rattle: fists up and shaking, showing Bolt how it is done
    const e = min(1, t / 0.15) * min(1, (1 - t) / 0.3);
    const j = sin(t * 55) * e;
    p.ArmL.rx += -2.0 * e + 0.35 * j;
    p.ArmR.rx += -2.0 * e - 0.35 * j;
    p.ArmL.rz += -0.25 * e;
    p.ArmR.rz += 0.25 * e;
    p.Torso.rz += 0.12 * j;
    p.Head.rz += -0.14 * j;
    p.Torso.dy += 0.2 * e;
  }],
  brace: [1.0, (p, t) => {
    // Overwind: she ducks with her hands over her ears while Bolt goes up, then peeks and springs back
    const e = min(1, t / 0.08) * min(1, (1 - t) / 0.25);
    p.ArmL.rx += -2.75 * e;
    p.ArmR.rx += -2.75 * e;
    p.ArmL.rz += -0.45 * e;
    p.ArmR.rz += 0.45 * e;
    p.Torso.rx += 0.5 * e;
    p.Torso.dy += -0.45 * e;
    p.Head.rx += 0.3 * e;
    p.Head.rz += sin(t * 40) * 0.05 * e;
    p.Body.dy += 1.1 * sin(PI * clamp01((t - 0.75) / 0.25));
  }],
  scoop: [0.45, (p, t) => {
    // one of Bolt's parts: down to grab it and up again with it held high
    const down = sin(PI * clamp01(t / 0.5)), high = sin(PI * clamp01((t - 0.35) / 0.65));
    p.Torso.rx += 0.75 * down;
    p.ArmR.rx += -0.9 * down - 2.8 * high;
    p.ArmL.rx += -0.9 * down;
    p.Body.dy += 0.6 * high;
  }],
  // ---- Jinhou
  thrust: [0.36, (p, t) => {
    // Ruyi Thrust: both hands drive forward at once and the whole body goes with them
    const out = min(1, t / 0.14) * min(1, (1 - t) / 0.45);
    p.ArmL.rx += -1.55 * out;
    p.ArmR.rx += -1.55 * out;
    p.ArmL.rz += -0.3 * out;
    p.ArmR.rz += 0.3 * out;
    p.Torso.ry += 0.35 * out;
    p.Torso.rx += 0.3 * out;
    p.Torso.dz += 1.3 * out;
    p.LegL.rx += -0.6 * out;
    p.LegR.rx += 0.7 * out;
    p.Tail.rx += -0.4 * out;
  }],
  pluck: [0.6, (p, t, _main, off) => {
    // Hair Clone: a hair plucked from the back of his head, then blown off his open palm
    const grab = min(1, t / 0.18) * max(0, 1 - max(0, t - 0.32) / 0.12);
    const blow = clamp01((t - 0.36) / 0.12) * min(1, (1 - t) / 0.28);
    p[off].rx += -2.8 * grab - 1.7 * blow;
    p[off].rz += (off === 'ArmL' ? -1 : 1) * (0.45 * grab + 0.25 * blow);
    p.Head.rx += -0.2 * grab + 0.3 * blow;
    p.Head.dz += 0.25 * blow;
    p.Torso.rx += -0.1 * grab + 0.2 * blow;
    p.Tail.ry += 0.7 * (grab + blow);
  }],
  somersault: [0.95, (p, t) => {
    // Thousand Hairs: he leaps and turns over once in the air, arms and legs tucked, and lands with them thrown wide
    const e = sin(PI * min(1, t / 0.75));
    const q = clamp01(t / 0.7), s = q * q * (3 - 2 * q);
    const land = clamp01((t - 0.66) / 0.1) * min(1, (1 - t) / 0.2);
    p.Body.dy += t < 0.75 ? 4.2 * e : 0;
    p.Body.rx += 2 * PI * s;
    p.LegL.rx += -1.3 * e - 0.3 * land;
    p.LegR.rx += -1.3 * e + 0.3 * land;
    p.ArmL.rx += -1.2 * e;
    p.ArmR.rx += -1.2 * e;
    p.ArmL.rz += 1.7 * land;
    p.ArmR.rz += -1.7 * land;
    p.Torso.dy += -0.4 * land;
    p.Tail.rx += -0.8 * e;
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

const SKIP = new Set(['Ring', 'Sword', 'Boulder', 'Staff']);
/** Groups that follow something other than the torso. */
const PARENT: Record<string, string> = { Jaw: 'Head', Flame: 'ArmL' };
const ROOT = new Set(['Torso', 'LegL', 'LegR', 'Drone']);
const blank = (): Part => ({ rx: 0, ry: 0, rz: 0, dy: 0, dz: 0, s: 0 });

export class Rig {
  /** The posed body: every rig group hangs under here (not the ring or the weapon), so it can fade or tip over as one. */
  readonly body = new THREE.Group();
  readonly groups: Record<string, THREE.Object3D> = {};
  private joints: Record<string, THREE.Vector3> = {};
  private torsoJoint: THREE.Vector3;
  private clips: Record<string, number> = {};
  private rest: Record<string, THREE.Vector3> = {};
  private pose = Object.fromEntries(NAMES.map((n) => [n, blank()])) as Pose;
  /** A four-legged model: its own stance, walk and victory. */
  readonly beast: boolean;
  /** Clips played in place of others on this model ("ult" -> "roar"); '' plays nothing. */
  alias: Record<string, string> = {};
  /** Held while she charges: wings swept back, body low, legs tucked. */
  dive = false;
  stunUntil = -1;
  victory = false;
  main: Arm = 'ArmR';
  attackClip = 'attack';
  /** The weapon arm is held straight out to the side (a champion who whirls with an orbiting weapon). */
  hold = false;
  /** How far the weapon arm is raised forward to carry a weapon in its hand, in radians (a portrait; 0 lets it hang). */
  carry = 0;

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
      if (ROOT.has(name)) {
        holder.position.copy(this.joints[name]);
        this.body.add(holder);
      } else {
        // Head and arms (and any other extra) ride on the torso, or on the group they belong to
        const on = this.groups[PARENT[name]] ? PARENT[name] : 'Torso';
        holder.position.copy(this.joints[name]).sub(this.joints[on]);
        this.groups[on].add(holder);
      }
      this.rest[name] = holder.position.clone();
    }
    this.beast = !!this.groups.Jaw;
    this.groups.Torso.rotation.order = 'YXZ';
    inst.root.add(this.body);
  }

  /** Start a one-shot clip ("attack" plays the champion's own attack clip). A clip that is already playing restarts. */
  play(name: string, clock: number) {
    if (name === 'attack') name = this.attackClip;
    name = this.alias[name] ?? name;
    if (CLIPS[name]) this.clips[name] = clock;
  }

  /** When a clip was started, if it is still on the list. */
  started(name: string): number | undefined {
    name = name === 'attack' ? this.attackClip : name;
    return this.clips[this.alias[name] ?? name];
  }

  /** speed: sim units per second. clock: real seconds. now: playback seconds (stuns are timed in playback time). */
  update(speed: number, clock: number, now: number, dead: boolean) {
    const p = this.pose;
    for (const k in p) {
      const q = p[k as keyof Pose];
      q.rx = q.ry = q.rz = q.dy = q.dz = q.s = 0;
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
      if (this.beast) {
        // on four legs: a slow wingbeat standing, a quick one on the move, head and tail swaying
        wings(p, sin(clock * 2.6 + this.seed) * 0.14 * (1 - w) + sin(clock * 10 + this.seed) * 0.32 * w + 0.1 * w, 0.2 * w);
        p.Head.ry = sin(clock * 1.3 + this.seed) * 0.12 * (1 - w);
        p.Tail.ry = sin(clock * 2.1 + this.seed) * 0.3 + sw * 0.25 * w;
        p.Jaw.rx = 0.08 + sin(clock * 2.6 + this.seed) * 0.06;
        p.Torso.rx = 0.05 * w;
        if (this.dive) {
          p.Torso.rx = 0.22;
          p.Torso.dy = 0.5;
          p.Head.rx = 0.2;
          p.Jaw.rx = 0.7;
          p.ArmL.rx = p.ArmR.rx = 0.9;
          p.LegL.rx = p.LegR.rx = 0.9;
          p.WingL.rz = -0.15;
          p.WingR.rz = 0.15;
          p.WingL.ry = 1.05;
          p.WingR.ry = -1.05;
        }
      } else {
        p.ArmL.rz = 0.07 + sin(clock * 2.3 + this.seed) * 0.04;
        p.ArmR.rz = -0.07 - sin(clock * 2.3 + this.seed) * 0.04;
        // wings breathe at rest and trail back on the move; the tail sways; the flame in her hand flickers
        wings(p, sin(clock * 2.3 + this.seed) * 0.09 + abs(sw) * 0.12 * w, 0.3 * w);
        p.Tail.ry = sin(clock * 1.9 + this.seed) * 0.2 + sw * 0.25 * w;
        p.Flame.s = sin(clock * 13 + this.seed) * 0.1 + sin(clock * 7.3) * 0.07;
        if (this.groups.Flame) p.ArmL.rx = p.ArmL.rx * 0.35 - 0.12;
      }
      if (this.hold) {
        // the weapon arm held straight out to the side, fist on the grip of the orbiting weapon; the body leans
        // away from the pull and the other arm trails behind
        const out = main === 'ArmR' ? -1 : 1;
        p[main].rx = 0;
        p[main].rz = out * 1.5;
        p[off].rx = 0.35;
        p.Torso.rz += -out * 0.12;
      }
      if (this.carry) p[main].rx = p[main].rx * 0.35 - this.carry;
      if (now < this.stunUntil) {
        p.Head.rz += sin(clock * 14) * 0.28;
        p.Head.rx += 0.2;
        p.Torso.rz += sin(clock * 7) * 0.1;
        p.ArmL.rx += 0.2;
        p.ArmR.rx += 0.2;
      }
      if (this.victory && this.beast) {
        // reared up and roaring, wings beating
        const j = abs(sin(clock * 5));
        p.Torso.rx += -0.35;
        p.Torso.dy += 0.5 + j * 0.4;
        p.Head.rx += -0.5;
        p.Jaw.rx += 0.5 + j * 0.4;
        p.ArmL.rx += -0.7;
        p.ArmR.rx += -0.7;
        wings(p, 0.35 + j * 0.5);
      } else if (this.victory) {
        const j = abs(sin(clock * 6));
        wings(p, 0.3 + j * 0.45);
        p.Flame.s += 0.4 + j * 0.3;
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
    } else {
      // knocked out: the wings fold and drop
      wings(p, -0.45, 0.7);
      p.Jaw.rx = 0.4;
    }
    const tj = this.torsoJoint;
    const g = this.groups;
    // the whole body, turned about a point a little above the hips
    const mid = tj.y + 1.3;
    this.body.rotation.set(p.Body.rx, p.Body.ry, p.Body.rz);
    this.body.position.set(0, -mid, 0).applyEuler(this.body.rotation);
    this.body.position.y += mid + p.Body.dy;
    g.Torso.position.set(tj.x, tj.y + p.Torso.dy, tj.z + p.Torso.dz);
    g.Torso.rotation.set(p.Torso.rx, p.Torso.ry, p.Torso.rz);
    for (const name in g) {
      if (name === 'Torso') continue;
      const h = g[name];
      if (name === 'LegL' || name === 'LegR') h.rotation.set(p[name].rx, 0, 0);
      else if (name === 'Drone') h.position.set(this.joints.Drone.x, this.joints.Drone.y + sin(clock * 3 + this.seed) * 0.3, this.joints.Drone.z);
      else {
        const q = (p as Record<string, Part | undefined>)[name];
        if (!q) continue;
        h.rotation.set(q.rx, q.ry, q.rz);
        const r = this.rest[name];
        h.position.set(r.x, r.y + q.dy, r.z + q.dz);
        if (name === 'Flame') h.scale.setScalar(max(0.05, 1 + q.s));
      }
    }
  }
}
