import * as THREE from 'three';
import { instance, tintMaterial, type Inst, type SkinMap } from './assets';
import type { PetLook } from './dog';
import type { Fx } from './fx';
import { Rig } from './rig';

/**
 * One fighter on the stage (a port of newFighter in the Roblox version's Arena): a champion model with its posed
 * body, team ring, orbiting weapon and drone. A champion with no model yet stands in as a ball in its side's colour
 * with its portrait above it, so every fight can be shown.
 */
export const SCALE = 10; // sim units per stud
/** You are blue and the enemy red, as on the fight HUD. */
export const SIDE_COLOR = [0x3b82f6, 0xef4444] as const;

/** Sim position to world: the arena's centre (300, 300) is the origin, sim y runs toward the camera. */
export const toWorld = (out: THREE.Vector3, x: number, y: number, h = 0) => out.set((x - 300) / SCALE, h, (y - 300) / SCALE);

/** Champion id -> model name. */
export const CHAMP_MODEL: Record<string, string> = { brakka: 'Brakka', lyra: 'Lyra', pebble: 'Pebble', wren: 'Wren', kesh: 'Kesh', fizzwick: 'Fizzwick', varro: 'Varrie', hektor: 'Hektor', searra: 'Searra', tilly: 'Tilly', sage: 'Jinhou' };
export const WEAPON_GROUP = ['Sword', 'Boulder', 'Staff'];
/**
 * How each champion's basic attack looks: a melee swing unless it says "shoot", with the right arm unless it names one.
 * spin: the champion holds its orbiting weapon out in its weapon hand and turns with it (Brakka whirls his sword).
 * lift raises the weapon model (studs at base size) from where it was modelled to the height of that hand.
 * slash: the champion cuts with the sword in its own hand, and each basic attack leaves a crescent in the air.
 * claws: each basic attack rakes three claw marks across the enemy.
 * cast: the clip a skill plays, by the skill's fx tag ('' plays none), in place of the plain "cast".
 * ult: the clip its ultimate plays in place of the plain "ult".
 * form: a second model the champion turns into (Searra's dragon), with its own clips.
 */
export interface FormAnim { model: string; clip: string; alias: Record<string, string> }
export const ANIM: Record<string, { spin?: boolean; clip?: string; lift?: number; slash?: boolean; claws?: boolean; main?: 'ArmL' | 'ArmR'; cast?: Record<string, string>; ult?: string; form?: FormAnim }> = {
  brakka: { spin: true, clip: 'whirl', lift: 1.9 },
  varro: { clip: 'slash', slash: true },
  lyra: { clip: 'shoot' },
  wren: { clip: 'shoot', main: 'ArmL' },
  fizzwick: { clip: 'shoot' },
  hektor: { clip: 'shoot' },
  searra: {
    clip: 'claw', claws: true,
    cast: { fireball: 'hurl', flamewave: 'wave', bite: 'gape', cleave: 'cleave' },
    form: { model: 'SearraDragon', clip: 'swipe', alias: { ult: 'roar', cast: '' } },
  },
  tilly: { clip: 'toss', cast: { fetch: 'fetch', rattle: 'rattle' }, ult: 'brace' },
  // his staff is modelled at the height of his outstretched hand already
  sage: { spin: true, clip: 'whirl', cast: { thrust: 'thrust', clone: 'pluck' }, ult: 'somersault' },
};

const lerpAngle = (a: number, b: number, k: number) => a + ((((b - a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) * k;
const WHITE = new THREE.Color(0xffffff);
const GOLDEN = new THREE.Color(0xffd870);
const T = new THREE.Vector3();

export interface FighterOpts {
  side: 0 | 1;
  championId: string;
  /** Body radius in sim units at base size. */
  radius: number;
  skin?: SkinMap;
  skinKey?: string;
  /** Portrait for a champion with no model. */
  portrait?: TexImageSource;
  /** Adds gear to the model copy before it is posed (looks.ts). */
  dress?: (inst: Inst, rig: Rig | null, materials: [THREE.Material, THREE.Material]) => void;
  /** The same three for the champion's other form (Searra's dragon wears her skin too). */
  formSkin?: SkinMap;
  formSkinKey?: string;
  /** One of Jinhou's clones: see-through, no team ring, and it pops up from nothing. 'gold' is an ultimate one. */
  clone?: 'hair' | 'gold';
  dressForm?: (inst: Inst, rig: Rig | null, materials: [THREE.Material, THREE.Material]) => void;
  /** What the champion's companion wears (Tilly's dog Bolt): see PetLook in dog.ts. */
  pet?: PetLook;
}

export class Fighter {
  readonly side: 0 | 1;
  readonly baseR: number;
  readonly root = new THREE.Group();
  /** Tips over on a knockout, under root. */
  private tilt = new THREE.Group();
  /** The rig of the model that is showing (a champion with a second form has two). */
  rig: Rig | null = null;
  readonly inst: Inst | null = null;
  /** The champion's own model and rig, and its other form's (Searra's dragon). */
  private forms: { inst: Inst; rig: Rig }[] = [];
  private formOn = false;
  private ring: THREE.Object3D | null = null;
  private weapon: THREE.Object3D | null = null;
  private ball: THREE.Mesh | null = null;
  private sprite: THREE.Sprite | null = null;
  private mats: [THREE.MeshLambertMaterial, THREE.MeshBasicMaterial];
  private scale = 1;
  private spin = false;
  private lift = 0;
  private veiled = false;
  private readonly clone?: 'hair' | 'gold';
  private bornAt: number | null = null;
  /** Until this effects time a champion who whirls with his weapon lets go of it and faces the enemy (Ruyi Thrust). */
  private aimUntil = -1;
  yaw: number;
  hitAt = -10;
  deadAt: number | null = null;
  veilUntil = -1;
  /** Centre of the body, and the point on the floor under it (world). rs: body radius in studs. */
  readonly pos = new THREE.Vector3();
  readonly ground = new THREE.Vector3();
  rs: number;
  readonly hasWeapon: boolean;

  constructor(private stage: THREE.Object3D, private fx: Fx, o: FighterOpts) {
    this.side = o.side;
    this.baseR = o.radius / SCALE;
    this.rs = this.baseR;
    this.yaw = o.side === 0 ? Math.PI / 4 : (-3 * Math.PI) / 4;
    this.mats = [new THREE.MeshLambertMaterial({ vertexColors: true }), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })];
    this.clone = o.clone;
    if (o.clone) {
      for (const m of this.mats) {
        m.transparent = true;
        m.opacity = o.clone === 'gold' ? 0.78 : 0.6;
      }
      if (o.clone === 'gold') for (const m of this.mats) m.color.set(GOLDEN);
    }
    const anim = ANIM[o.championId];
    const inst = instance(CHAMP_MODEL[o.championId] ?? '', {
      materials: this.mats, skin: o.skin, skinKey: o.skinKey,
      tint: { Ring: tintMaterial(SIDE_COLOR[o.side], true) },
    });
    this.root.name = `Fighter${o.side}`;
    this.root.add(this.tilt);
    stage.add(this.root);
    if (inst) {
      this.inst = inst;
      // the ring and the orbiting weapon stay out of the posed body: they are placed on their own
      const ring = inst.groups.Ring;
      if (ring && o.clone) inst.root.remove(ring);
      else if (ring) {
        this.ring = new THREE.Group().add(ring);
        stage.add(this.ring);
      }
      for (const g of WEAPON_GROUP) {
        if (inst.groups[g] && !this.weapon) {
          this.weapon = new THREE.Group().add(inst.groups[g]);
          this.weapon.visible = false;
          stage.add(this.weapon);
        }
      }
      this.rig = Rig.from(inst, (o.side + 1) * 1.7);
      if (this.rig) {
        this.rig.attackClip = anim?.clip ?? 'attack';
        this.rig.main = anim?.main ?? 'ArmR';
        this.spin = anim?.spin === true;
        this.lift = anim?.lift ?? 0;
        this.rig.hold = this.spin;
        if (anim?.ult) this.rig.alias = { ult: anim.ult };
      }
      o.dress?.(inst, this.rig, this.mats);
      this.tilt.add(inst.root);
      // the other form waits out of sight, sharing the materials so it flashes and fades the same way
      const alt = anim?.form && this.rig ? instance(anim.form.model, { materials: this.mats, skin: o.formSkin, skinKey: o.formSkinKey }) : null;
      const altRig = alt && Rig.from(alt, (o.side + 1) * 1.7);
      if (alt && altRig && anim?.form) {
        altRig.attackClip = anim.form.clip;
        altRig.alias = anim.form.alias;
        o.dressForm?.(alt, altRig, this.mats);
        alt.root.visible = false;
        this.tilt.add(alt.root);
        this.forms = [{ inst, rig: this.rig! }, { inst: alt, rig: altRig }];
      }
    } else {
      this.ball = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshLambertMaterial({ color: SIDE_COLOR[o.side] }));
      this.root.add(this.ball);
      if (o.portrait) {
        const tex = new THREE.Texture(o.portrait as never);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, toneMapped: false }));
        this.root.add(this.sprite);
      }
    }
    this.hasWeapon = !!this.weapon;
  }

  /** The weapon group's holder (gear swaps the orbiting weapon's parts). */
  get weaponHolder() {
    return this.weapon;
  }

  /** Whether the champion has a second form to turn into. */
  get hasForm() {
    return this.forms.length > 1;
  }

  /** Shows the champion's other form (or its own again). True when this changed what is showing. */
  setForm(on: boolean): boolean {
    if (on === this.formOn || !this.hasForm) return false;
    this.formOn = on;
    const from = this.forms[on ? 0 : 1], to = this.forms[on ? 1 : 0];
    from.inst.root.visible = false;
    to.inst.root.visible = true;
    to.rig.stunUntil = from.rig.stunUntil;
    to.rig.victory = from.rig.victory;
    this.rig = to.rig;
    return true;
  }

  /** Faces the enemy for a moment, both hands free, while the weapon goes on circling. */
  aim(clock: number, seconds: number) {
    this.aimUntil = clock + seconds;
  }

  private setGhost(on: boolean) {
    if (this.veiled === on) return;
    this.veiled = on;
    for (const m of this.mats) {
      m.transparent = on;
      m.opacity = on ? 0.35 : 1;
      m.needsUpdate = true;
    }
  }

  /**
   * x, y, r in sim units; foe is the other fighter's floor position; speed is sim units per second; wpn is the
   * orbiting weapon's angle (or null); now is the playback clock and clock the effects clock.
   */
  update(x: number, y: number, r: number, foe: THREE.Vector3, speed: number, wpn: number | null, now: number, clock: number, dt: number, dead: boolean) {
    const rs = r / SCALE;
    toWorld(this.ground, x, y, 0);
    this.pos.copy(this.ground).setY(rs);
    this.rs = rs;
    let k = rs / this.baseR;
    if (this.clone) {
      // pops up with a little overshoot
      this.bornAt ??= clock;
      const q = Math.min(1, (clock - this.bornAt) / 0.28) - 1;
      k *= Math.max(0.02, 1 + 2.7 * q ** 3 + 1.7 * q ** 2);
    }
    if (this.ball) {
      this.root.position.copy(this.pos);
      this.ball.scale.setScalar(rs);
      if (this.sprite) {
        this.sprite.scale.setScalar(rs * 2.2);
        this.sprite.position.set(0, rs * 1.9, 0);
      }
      if (dead && this.deadAt === null) this.knockout(clock);
      if (this.deadAt !== null) this.root.scale.setScalar(Math.max(0.001, 1 - (clock - this.deadAt) / 0.45));
      return;
    }
    this.scale = k;
    const dx = foe.x - this.ground.x, dz = foe.z - this.ground.z;
    const aiming = clock < this.aimUntil;
    if (this.rig) this.rig.hold = this.spin && !aiming;
    if (this.spin && wpn !== null && this.weapon && !dead && !aiming) {
      // he holds the orbiting weapon straight out to his weapon side, so that side always points along it and he
      // whirls as it goes round (the rig's right is its local -X)
      this.yaw = Math.atan2(Math.sin(wpn), -Math.cos(wpn));
    } else if (dx * dx + dz * dz > 0.01 && !dead) {
      this.yaw = lerpAngle(this.yaw, Math.atan2(dx, dz), 1 - Math.exp(-dt * (aiming ? 30 : 10)));
    }
    const hop = dead || this.rig ? 0 : Math.abs(Math.sin(clock * 9 + (this.side + 1) * 1.7)) * 0.35 * Math.min(1, speed / 200) * k;
    this.root.position.set(this.ground.x, this.ground.y + hop, this.ground.z);
    this.root.rotation.set(0, this.yaw, 0);
    this.root.scale.setScalar(k);
    // a white flash for a moment when hit (the rig plays the flinch)
    const age = clock - this.hitAt;
    const flash = age < 0.18 ? 0.55 * (1 - age / 0.18) : 0;
    this.mats[0].emissive.setScalar(flash);
    this.mats[1].color.copy(this.clone === 'gold' ? GOLDEN : WHITE).multiplyScalar(1 + flash);
    if (!this.rig) this.tilt.rotation.x = age < 0.18 ? -0.3 * (1 - age / 0.18) : 0;
    if (dead) {
      if (this.deadAt === null) this.knockout(clock);
      const q = Math.min(1, (clock - this.deadAt!) / 0.45);
      this.tilt.position.set(0, 0.5 * q, 0);
      this.tilt.rotation.set((-Math.PI / 2) * q * q, 0, 0);
    }
    this.rig?.update(speed, clock, now, dead);
    if (this.ring) {
      this.ring.position.copy(this.ground);
      this.ring.scale.setScalar(k);
    }
    if (this.weapon) {
      if (wpn !== null && !dead) {
        // The weapon model starts at the base radius, so slide it out as the body grows. The sim lets an orbiting
        // weapon reach past the walls, and it is drawn that way: it keeps its full swing and its tip may pass
        // through a wall (Brakka's sword, Pebble's rock).
        const out = rs - this.baseR;
        this.weapon.visible = true;
        this.weapon.rotation.set(0, -wpn, 0);
        this.weapon.position.set(this.ground.x + Math.cos(wpn) * out, this.ground.y + this.lift * k, this.ground.z + Math.sin(wpn) * out);
      } else this.weapon.visible = false;
    }
    this.setGhost(now < this.veilUntil);
  }

  /** Knocked out: a burst in their colour, shards and dust. */
  private knockout(clock: number) {
    this.deadAt = clock;
    const c = new THREE.Color(SIDE_COLOR[this.side]);
    this.fx.burst(this.pos, this.rs + 2.5, c.clone().lerp(WHITE, 0.5), 0.35);
    this.fx.chunks(this.pos, 14, [c, 0xffffff], { speed: 20, life: 0.6, size: 0.7, up: 16 });
    this.fx.smoke(T.copy(this.ground), this.rs + 1, 4, 0x969296, 0.8);
  }

  /** The body's current size multiplier. */
  get k() {
    return this.scale;
  }

  dispose() {
    this.stage.remove(this.root);
    if (this.ring) this.stage.remove(this.ring);
    if (this.weapon) this.stage.remove(this.weapon);
    for (const m of this.mats) m.dispose();
    if (this.ball) {
      this.ball.geometry.dispose();
      (this.ball.material as THREE.Material).dispose();
    }
    if (this.sprite) {
      this.sprite.material.map?.dispose();
      this.sprite.material.dispose();
    }
  }
}
