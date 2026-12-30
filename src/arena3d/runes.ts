import * as THREE from 'three';
import { RUNE_SPAN, RUNE_SPIN, STAR_SPIN, ringOpen, runeRing } from '../ui/runeRing';
import { SCALE, toWorld } from './fighter';

const at = new THREE.Vector3();

/** Hektor's Runic Snares on the 3D floor: two flat quads each (the band of runes and the star), at most one snare a side. */
export class RuneRings {
  readonly group = new THREE.Group();
  private geo = new THREE.PlaneGeometry(RUNE_SPAN, RUNE_SPAN).rotateX(-Math.PI / 2);
  private mats: THREE.MeshBasicMaterial[] = [];
  private rings: { band: THREE.Mesh; star: THREE.Mesh; key: string; since: number }[] = [];
  private used = 0;

  private make() {
    if (!this.mats.length) {
      const art = runeRing();
      this.mats = [art.band, art.star].map((c) => {
        const map = new THREE.CanvasTexture(c);
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = 4;
        return new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false });
      });
    }
    const [band, star] = this.mats.map((m, i) => {
      const mesh = new THREE.Mesh(this.geo, m);
      mesh.renderOrder = 2 + i;
      this.group.add(mesh);
      return mesh;
    });
    return { band, star, key: '', since: 0 };
  }

  /** Show a snare this frame at a sim position. */
  show(x: number, y: number, r: number, clock: number) {
    const ring = (this.rings[this.used] ??= this.make());
    this.used++;
    const key = `${x}:${y}`;
    if (ring.key !== key) {
      ring.key = key;
      ring.since = clock;
    }
    const s = (r / SCALE) * ringOpen(clock - ring.since);
    for (const [mesh, h, spin] of [[ring.band, 0.1, RUNE_SPIN], [ring.star, 0.13, STAR_SPIN]] as const) {
      mesh.visible = true;
      mesh.position.copy(toWorld(at, x, y, h));
      mesh.rotation.y = -clock * spin;
      mesh.scale.setScalar(s);
    }
  }

  /** Hides the snares not shown since the last call. */
  finish() {
    for (let i = this.used; i < this.rings.length; i++) {
      this.rings[i].band.visible = this.rings[i].star.visible = false;
      this.rings[i].key = '';
    }
    this.used = 0;
  }

  dispose() {
    this.geo.dispose();
    for (const m of this.mats) {
      m.map?.dispose();
      m.dispose();
    }
  }
}
