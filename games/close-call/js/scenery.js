// Everything beside the roads. Shared street props live here; each district's own buildings and models come from its kit.
import * as THREE from 'three';
import { has, model, want } from './assets.js';
import { surfaceMaterial } from './surface.js';
import { CHUNK, Pool, mergeGeos, radialTexture } from './gfx.js';
import { benchGeometry } from './props.js';
import { KITS, kitFor } from './kits/index.js';
import { Fairy } from './fairy.js';
import { hash } from './util.js';
import { Crowd } from './crowd.js';

/**
 * The palms every district shares, placed as if they were one model about 10 m tall at scale 1. What grows depends on the spot, so it is
 * the same on every drive: coconuts and royals in stretches of one kind, cabbage palms where a small one is asked for, and the very tall
 * thin ones between the towers.
 */
class Palms {
  last = {};
  constructor(sc, mat) {
    this.sc = sc; const box = (h, r, w) => mergeGeos([new THREE.BoxGeometry(r, h, r).translate(0, h / 2, 0), new THREE.BoxGeometry(w, w * 0.35, w).translate(0, h, 0)], [0x9a8f80, 0x4d7a2a]);
    const kind = (name, scale, near, h, r, w) => { const pool = sc.pool(box(h, r, w), mat, 60, false, 760); sc.dress(pool, 'plants', name, near, 115); return [pool, scale]; };
    this.coconut = kind('coconut', 0.98, 30, 8.2, 0.3, 5); this.royal = kind('royal', 0.82, 32, 11, 0.4, 5); this.sabal = kind('sabal', 1.24, 30, 6.4, 0.35, 3); this.fan = kind('fan_palm', 0.66, 36, 14.6, 0.3, 2.6);
  }
  add(slot, x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0) {
    const own = hash(Math.round(x), Math.round(z), 3), here = own < 0.8 ? hash(Math.floor(x / 70), Math.floor(z / 70), 4) : hash(Math.round(z), Math.round(x), 5);
    this.sc.crowd.solid(slot, x, z, 0.24); const [pool, k] = sy > 1.3 ? (here < 0.55 ? this.fan : this.royal) : sy < 0.74 ? this.sabal : here < 0.62 ? this.coconut : this.royal;
    pool.add(slot, x, y, z, ry, sx * k, sy * k, sz * k, rx);
    const q = this.last; q.name = pool === this.coconut[0] ? 'coconut' : pool === this.royal[0] ? 'royal' : pool === this.sabal[0] ? 'sabal' : 'fan_palm'; q.x = x; q.y = y; q.z = z; q.ry = ry; q.sx = sx * k; q.sy = sy * k; q.sz = sz * k; // for lights round its trunk
  }
}

export class Scenery {
  constructor(world) {
    this.w = world; this.hi = world.hi; this.graphics = world.graphics;
    this.near = Math.min(1, this.graphics.sceneryScale * 1.1); // the lower settings drop small things sooner
    this.group = new THREE.Group();
    world.scene.add(this.group);
    this.pools = []; this.mats = []; this.texs = [];
    this.kits = new Map(); // class -> instance, built the first time a district needs it
    this.crowd = new Crowd(this); this.pools.push(this.crowd);
    this.buildShared();
  }

  get city() { return this.w.city; }

  // ---- for kits
  /** An instanced model: per = most copies in one 160 m chunk. far = how far away it is still drawn (metres). */
  pool(geo, mat, per, colors = false, far = 930) { const p = new Pool(this.group, geo, mat, per, colors); if (far < 930) far *= this.near; p.maxSq = far * far; this.pools.push(p); return p; }
  mat(m) { this.mats.push(m); return m; }
  tex(t) { t.colorSpace = THREE.SRGBColorSpace; this.texs.push(t); return t; }
  /** A light: vertex colours that glow through the bloom on better settings. */
  glow(k = 1.9) { return this.mat(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color().setScalar(this.hi ? k : 1), side: THREE.DoubleSide })); }
  /** Dress a pool in a Blender model once its file is here. near: metres up to which the finest version is used. */
  dress(pool, file, name, near = 60, far = 220) {
    want(file).then((ok) => {
      if (!ok || this.disposed || !has(file, name)) return;
      const g = [2, 1, 0].map((l) => model(file, name, l)), k = this.graphics.models ?? this.graphics.sceneryScale;
      pool.dress(g[0].userData.both ? this.leaf : this.skin, this.hi ? g : [g[1], g[1], g[2]], near * k, far * k);
    });
  }
  /** The materials for models and for code-built meshes that use the kinds in surface.js. */
  get skin() { return (this._skin ||= this.mat(surfaceMaterial(this.look))); }
  get leaf() { return (this._leaf ||= this.mat(surfaceMaterial(this.look, { side: THREE.DoubleSide }))); }
  get look() { return (this._look ||= { hi: this.hi, env: this.w.envCache[this.w.mapId] || null, grain: this.w.grain }); }
  /** Soft contact shadow on the ground: half width w across the road, half length l along it. */
  contact(c, s, side, out, w, l) {
    const S = (c.shadows ||= { pos: [], uv: [], idx: [] }), n = S.pos.length / 3, p = {};
    for (const u of [-1, 1]) for (const v of [-1, 1]) { c.spot(s + v * l, side, Math.max(0.32, out + u * w), p); S.pos.push(p.x - c.base.x, p.y + 0.03, p.z - c.base.z); S.uv.push((u + 1) / 2, (v + 1) / 2); }
    S.idx.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
  }

  buildShared() {
    const street = (this.streetMat = this.mat(new THREE.MeshLambertMaterial({ vertexColors: true })));
    this.palms = new Palms(this, street);
    this.beds = this.pool(new THREE.BoxGeometry(2, 0.3, 0.8).translate(0, 0.15, 0), this.mat(new THREE.MeshLambertMaterial({ color: 0x4c7a38 })), 18, true, 260); this.dress(this.beds, 'plants', 'flowerbed', 32, 90); // 2 m along x, tint = flowers
    this.seats = this.pool(benchGeometry().rotateY(-Math.PI / 2), street, 8, false, 300); this.dress(this.seats, 'street', 'bench', 26, 80); // looks along +z
    this.bollards = this.pool(mergeGeos([new THREE.CylinderGeometry(0.104, 0.14, 0.84, 8).translate(0, 0.36, 0), new THREE.CylinderGeometry(0.115, 0.115, 0.17, 8).translate(0, 0.69, 0)], [0x272337, 0xffc583]), this.mat(new THREE.MeshBasicMaterial({ vertexColors: true })), 28, false, 220);
    this.contacts = this.mat(new THREE.MeshBasicMaterial({ map: this.tex(radialTexture('rgba(14,9,32,0.81)')), transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    this.fairy = new Fairy(this); // strings of little lights
    for (const [pool, name] of [[this.beds, 'flowerbed'], [this.seats, 'bench'], [this.bollards, 'bollard'], [this.w.poles, 'lamp_road']]) this.crowd.watch(pool, name);
    this.dress(this.bollards, 'street', 'bollard', 26, 70); this.dress(this.w.poles, 'street', 'lamp_road', 40, 150);
  }

  // ---- for the world
  kit(name) { const K = kitFor(name); let k = this.kits.get(K); if (!k) this.kits.set(K, (k = new K(this))); return k; }
  /** Build one kit that isn't ready yet, so the first drive into a district doesn't stutter. True while there are more. */
  prepare() { const K = KITS.find((q) => !this.kits.has(q) && (!q.lazy || this.closeTo(q))); if (K) this.kits.set(K, new K(this)); return !!K; }
  /** Is a district of this kit within `r` metres? Looked up for one stretch of road at a time, all of them within a few seconds. */
  closeTo(K, r = 2800) {
    const { w } = this, L = ((this.where ||= new Map()).get(K) || this.where.set(K, w.plan().filter((c) => { const road = w.city.roads[c.road]; return K.kits.includes(road.districtAt(Math.min(road.len, (c.i + 0.5) * CHUNK)).kit); })).get(K));
    return L.some((c) => Math.hypot(c.x - w.eye.x, c.z - w.eye.z) < r);
  }
  fill(c) {
    this.crowd.begin(c); this.kit(c.zone.kit).fill(c);
    if (c.shadows) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(c.shadows.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(c.shadows.uv, 2)); g.setIndex(c.shadows.idx);
      c.meshes.push(new THREE.Mesh(g, this.contacts));
    }
  }
  clear(slot) { for (const p of this.pools) p.clear(slot); }
  tick(time, cam) { for (const k of this.kits.values()) k.tick?.(time, cam); this.crowd.tick(time, cam); }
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
