// Everything beside the roads. Shared street props live here; each district's own buildings and models come from its kit.
import * as THREE from 'three';
import { library, loaded, propMaterial } from './prop-library.js';
import { Pool, mergeGeos, radialTexture } from './gfx.js';
import { benchGeometry, farPalmGeometry, palmGeometry, planterGeometry } from './props.js';
import { KITS, kitFor } from './kits/index.js';

export class Scenery {
  constructor(world) {
    this.w = world; this.hi = world.hi; this.graphics = world.graphics;
    this.near = Math.min(1, this.graphics.sceneryScale * 1.1); // the lower settings drop small things sooner
    this.group = new THREE.Group();
    world.scene.add(this.group);
    this.pools = []; this.mats = []; this.texs = [];
    this.kits = new Map(); // class -> instance, built the first time a district needs it
    this.library = library; // Blender models by name, once `loaded`
    this.surface = this.mat(propMaterial(world.skyMat.uniforms)); // the material they use
    this.buildShared();
    loaded.then((ok) => { if (ok && !this.disposed) { this.ready = true; this.upgrade(); } });
  }

  get city() { return this.w.city; }

  // ---- for kits
  /** An instanced model: per = most copies in one 160 m chunk. far = how far away it is still drawn (metres). */
  pool(geo, mat, per, colors = false, far = 930) { const p = new Pool(this.group, geo, mat, per, colors); if (far < 930) far *= this.near; p.maxSq = far * far; this.pools.push(p); return p; }
  mat(m) { this.mats.push(m); return m; }
  tex(t) { t.colorSpace = THREE.SRGBColorSpace; this.texs.push(t); return t; }
  /** A light: vertex colours that glow through the bloom on better settings. */
  glow(k = 1.9) { return this.mat(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color().setScalar(this.hi ? k : 1), side: THREE.DoubleSide })); }
  /** Swap in the detailed Blender model `name` near the camera, once it has loaded. */
  detail(pool, name, distance) { const go = () => { if (!this.disposed && this.library.get(name)) { pool.detail(this.library.get(name), this.surface, distance * this.graphics.sceneryScale); } }; if (this.ready) go(); else (this.later ||= []).push(go); }
  upgrade() { for (const go of this.later || []) go(); this.later = null; }
  /** Soft contact shadow on the ground: half width w across the road, half length l along it. */
  contact(c, s, side, out, w, l) {
    const S = (c.shadows ||= { pos: [], uv: [], idx: [] }), n = S.pos.length / 3, p = {};
    for (const u of [-1, 1]) for (const v of [-1, 1]) { c.spot(s + v * l, side, Math.max(0.32, out + u * w), p); S.pos.push(p.x - c.base.x, p.y + 0.03, p.z - c.base.z); S.uv.push((u + 1) / 2, (v + 1) / 2); }
    S.idx.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
  }

  buildShared() {
    const street = (this.streetMat = this.mat(new THREE.MeshLambertMaterial({ vertexColors: true })));
    this.palms = this.pool(palmGeometry(), this.mat(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), 60, false, 760);
    this.palms.thin(farPalmGeometry(), this.palms.m.material, 210 * this.near);
    this.palms.m.castShadow = this.w.dirLight.castShadow;
    this.beds = this.pool(planterGeometry(), street, 18, false, 420);
    this.seats = this.pool(benchGeometry(), street, 8, false, 300);
    this.bollards = this.pool(mergeGeos([new THREE.CylinderGeometry(0.104, 0.14, 0.84, 8).translate(0, 0.36, 0), new THREE.CylinderGeometry(0.115, 0.115, 0.17, 8).translate(0, 0.69, 0)], [0x272337, 0xffc583]), this.mat(new THREE.MeshBasicMaterial({ vertexColors: true })), 28, false, 220);
    this.contacts = this.mat(new THREE.MeshBasicMaterial({ map: this.tex(radialTexture('rgba(14,9,32,0.81)')), transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    this.detail(this.palms, 'Palm', this.hi ? 133 : 70); this.detail(this.beds, 'Planter', 63); this.detail(this.seats, 'Bench', 58); this.detail(this.bollards, 'Bollard', 48); this.detail(this.w.poles, 'Lamp', 110);
  }

  // ---- for the world
  kit(name) { const K = kitFor(name); let k = this.kits.get(K); if (!k) this.kits.set(K, (k = new K(this))); return k; }
  /** Build one kit that isn't ready yet, so the first drive into a district doesn't stutter. True while there are more. */
  prepare() { const K = KITS.find((q) => !this.kits.has(q)); if (K) this.kits.set(K, new K(this)); return !!K; }
  fill(c) {
    this.kit(c.zone.kit).fill(c);
    if (c.shadows) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(c.shadows.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(c.shadows.uv, 2)); g.setIndex(c.shadows.idx);
      c.meshes.push(new THREE.Mesh(g, this.contacts));
    }
  }
  clear(slot) { for (const p of this.pools) p.clear(slot); }
  tick(time, cam) { for (const k of this.kits.values()) k.tick?.(time, cam); }
  follow(cam, forward) { for (const p of this.pools) p.update(cam.position, forward); }
  dispose() {
    this.disposed = true;
    for (const k of this.kits.values()) k.dispose?.();
    for (const p of this.pools) p.dispose();
    this.w.scene.remove(this.group);
    for (const m of this.mats) m.dispose();
    for (const t of this.texs) t.dispose();
  }
}
