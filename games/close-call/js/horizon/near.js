// The rest of Miami up close: the blocks plan.js laid out, as real models with streets, pavements, driveways, car parks and
// street lamps, in squares around the car. Further off, far.js shows pictures of the same things.
import * as THREE from 'three';
import { S, surfaceMaterial } from '../surface.js';
import { Stock } from '../kits/west-stock.js';
import { groundAt } from '../land.js';
import { SHINE } from '../ground.js';
import { hash } from '../util.js';
import { FILE_NAME, MODELS, SHRUBS, TILE, TREES } from './plan.js';

const SLOTS = 110, KEY = (i, j) => i * 4096 + j;
const PARKED = [...'abcdefghi'].map((k) => 'parked_' + k), PAINTS = [0xf2f2f0, 0x1c1e22, 0x9aa0a6, 0xb5232a, 0x23467e, 0x3c4146, 0xd9d2c2, 0x2f6f6a, 0xe7c25a, 0xf0a6b8, 0x5b7fa8];
const ROAD = [0x74716b, S.ASPHALT], WALK = [0xb9b2a6, S.CONCRETE], LOT = [0x6b6863, S.ASPHALT], APRON = [0xa9a59c, S.CONCRETE], RUNWAY = [0x5f5d59, S.ASPHALT], LINE = [0xe9e6da, S.PAINT], YELLOW = [0xe0b040, S.PAINT], LAKE = [0x2f6a78, S.POOL], BANK = [0xc9b68c, S.SAND];

/** How far the real city reaches, in metres, and up to where its trees are real. */
export const nearReach = (g) => (g.rays ? 500 : g.corners ? 500 : g.bloom ? 430 : g.reflections ? 340 : 250);
export const treeReach = (g) => Math.min(nearReach(g) - 40, 330 * Math.sqrt(Math.min(1.2, g.sceneryScale)));

/** Sorts what plan() returned into squares. */
export function squares(city) {
  const by = new Map(), at = (x, z) => { const i = Math.floor(x / TILE), j = Math.floor(z / TILE), k = KEY(i, j); let t = by.get(k); if (!t) by.set(k, (t = { key: k, x: (i + 0.5) * TILE, z: (j + 0.5) * TILE, things: [], trees: [], shrubs: [], streets: [], lamps: [], ground: [], cars: [] })); return t; };
  const deal = (list, n, to, x, z) => { for (let i = 0; i < list.length; i += n) at(list[i + x], list[i + z])[to].push(i); };
  deal(city.things, 8, 'things', 1, 3); deal(city.trees, 6, 'trees', 1, 3); deal(city.shrubs, 6, 'shrubs', 1, 3); deal(city.lamps, 4, 'lamps', 0, 2); deal(city.cars, 4, 'cars', 0, 1); deal(city.ground, 6, 'ground', 0, 1);
  const s = city.streets; // cut into pieces of one square each
  for (let i = 0; i < s.length; i += 6) {
    const [x0, z0, x1, z1, half, main] = s.slice(i, i + 6), len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 40), dx = (x1 - x0) / len, dz = (z1 - z0) / len;
    for (let k = 0; k < n; k++) { const a = (len * k) / n, b = (len * (k + 1)) / n; at(x0 + dx * (a + b) / 2, z0 + dz * (a + b) / 2).streets.push([x0 + dx * a, z0 + dz * a, x0 + dx * b, z0 + dz * b, half, main]); }
  }
  return by;
}

/** Flat pieces of ground, all in one mesh. */
class Floor {
  constructor(x, z) { this.x = x; this.z = z; this.p = []; this.u = []; this.c = []; this.a = []; this.i = []; }
  /** A rectangle around (x, z), half sizes w and d, turned by ry. */
  slab(x, z, w, d, ry, up, [tone, kind], open = 255) {
    const c = Math.cos(ry), s = Math.sin(ry), n = this.p.length / 3, y = groundAt(x, z) + up;
    for (const [a, b] of [[-w, -d], [w, -d], [w, d], [-w, d]]) { const X = x + a * c + b * s, Z = z - a * s + b * c; this.p.push(X - this.x, y, Z - this.z); this.u.push(X, Z); this.c.push(tone >> 16, (tone >> 8) & 255, tone & 255, kind); this.a.push(open, 0, 0, 0); }
    this.i.push(n, n + 3, n + 1, n + 1, n + 3, n + 2);
  }
  geometry() {
    const g = new THREE.BufferGeometry(), N = this.p.length / 3, nor = new Float32Array(N * 3); for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Uint8BufferAttribute(this.c, 4, true)); g.setAttribute('aux', new THREE.Uint8BufferAttribute(this.a, 4, true)); g.setIndex(this.i); return g;
  }
}

/** The light of the street lamps, from the same map the bare ground uses (see far.js): cheaper than a pool of light under each. */
function lamplit(m, ground) {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base(s, r); Object.assign(s.uniforms, { uShine: ground.uShine, uCityAt: ground.uCityAt, uCityK: ground.uCityK });
    s.fragmentShader = 'uniform sampler2D uShine; uniform vec4 uCityAt; uniform float uCityK;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 q = texture2D(uShine, (cameraPosition.xz + vAir.xz - uCityAt.xy) * uCityAt.zw).rgb; outgoingLight += (diffuseColor.rgb * 1.1 + 0.02) * q * q * 4.0 * ${SHINE} * uHour.z * uCityK; }\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => key + 'lamplit'; return m;
}

export class Near {
  constructor(world, city) {
    this.w = world; this.city = city; this.by = squares(city); this.live = new Map(); this.free = Array.from({ length: SLOTS }, (_, i) => SLOTS - 1 - i);
    this.group = new THREE.Group(); world.scene.add(this.group); this.reach = nearReach(world.graphics); this.trees = treeReach(world.graphics); this.covers = 0;
    // what Stock asks of the scenery it belongs to
    const sc = world.scenery; this.pools = []; this.mats = [];
    this.x = { graphics: world.graphics, hi: world.hi, look: sc.look, group: this.group, pools: this.pools, disposed: false, mat: (m) => { this.mats.push(m); return m; } };
    const files = { plants: TREES.concat([...new Set(SHRUBS)]), street: PARKED.concat('lamp') }; for (const k in MODELS) (files[MODELS[k][0]] ||= []).push(FILE_NAME[k] ? k + '=' + FILE_NAME[k] : k);
    const cars = 170 * Math.sqrt(world.graphics.sceneryScale), trees = new Set(TREES), low = new Set(SHRUBS);
    this.stock = new Stock(this.x, { files, slots: SLOTS, wide: 7, cut: (name) => (trees.has(name) ? this.trees + 8 : name.startsWith('parked') ? cars : low.has(name) ? cars * 0.85 : name === 'lamp' ? cars * 1.6 : 1e6) });
    this.stock.ready.then((ok) => { this.ready = ok; });
    this.skin = this.x.mat(lamplit(surfaceMaterial(sc.look), world.ground)); this.skin.polygonOffset = true; this.skin.polygonOffsetFactor = -1; this.skin.polygonOffsetUnits = -1;
  }

  build(t) {
    const { city: C, stock } = this, slot = this.free.pop(), f = new Floor(t.x, t.z), put = (...a) => stock.put(slot, ...a);
    for (const i of t.things) { const T = C.things; put(C.names[T[i]], T[i + 1], T[i + 2], T[i + 3], T[i + 4], T[i + 5], T[i + 6], T[i + 5], T[i + 7]); }
    for (const i of t.trees) { const T = C.trees; put(TREES[T[i]], T[i + 1], T[i + 2] - 0.05, T[i + 3], T[i + 4], T[i + 5]); }
    for (const i of t.shrubs) { const T = C.shrubs; put(SHRUBS[T[i]], T[i + 1], T[i + 2] - 0.03, T[i + 3], T[i + 4], T[i + 5]); }
    for (const i of t.ground) this.pad(f, C.ground.slice(i, i + 6));
    for (const [x0, z0, x1, z1, half, main] of t.streets) {
      const x = (x0 + x1) / 2, z = (z0 + z1) / 2, d = Math.hypot(x1 - x0, z1 - z0) / 2, ry = Math.atan2(x1 - x0, z1 - z0), c = Math.cos(ry), s = Math.sin(ry);
      f.slab(x, z, half + 1.7, d, ry, 0.05, WALK); f.slab(x, z, half, d, ry, 0.075, ROAD);
      if (main) { for (const o of [-0.16, 0.16]) f.slab(x + o * c, z - o * s, 0.06, d, ry, 0.09, YELLOW); for (const o of [-3.3, 3.3]) for (let q = -d + 3; q < d - 2; q += 10) f.slab(x + o * c + q * s, z - o * s + q * c, 0.07, 1.6, ry, 0.09, LINE); }
      else for (let q = -d + 3; q < d - 2; q += 9) f.slab(x + q * s, z + q * c, 0.06, 1.4, ry, 0.09, YELLOW);
    }
    const cars = C.cars;
    for (const i of t.cars) {
      const [x, z, ry, h] = cars.slice(i, i + 4), y = groundAt(x, z), home = h >= 1, k = home ? h - 1 : h;
      if (home) f.slab(x, z, 1.7, 5.4, ry, 0.045, WALK);
      put(PARKED[Math.floor(k * 997) % PARKED.length], x, y + 0.07, z, ry + (hash(i, 3) < 0.4 ? Math.PI : 0), 1, 1, 1, PAINTS[Math.floor(k * 7919) % PAINTS.length]);
    }
    for (const i of t.lamps) { const L = C.lamps, x = L[i], z = L[i + 2]; put('lamp', x, L[i + 1], z, this.facing(t, x, z)); }
    const base = { x: t.x, y: 0, z: t.z }, c = { slot, meshes: [], base, middle: base, t };
    if (f.i.length) { const m = new THREE.Mesh(f.geometry(), this.skin); m.position.set(t.x, 0, t.z); m.receiveShadow = true; c.meshes.push(m); }
    for (const m of c.meshes) { m.matrixAutoUpdate = false; m.updateMatrix(); this.group.add(m); }
    this.live.set(t.key, c);
  }
  /** Lamps lean over the street they stand by. */
  facing(t, x, z) {
    let best = 1e9, ry = 0;
    for (const [x0, z0, x1, z1] of t.streets) { const l = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / l, dz = (z1 - z0) / l, a = (x - x0) * dx + (z - z0) * dz, o = (x - x0) * dz - (z - z0) * dx; if (a < -9 || a > l + 9 || Math.abs(o) > best) continue; best = Math.abs(o); ry = Math.atan2(-dz * Math.sign(o), dx * Math.sign(o)); }
    return ry;
  }
  pad(f, [x, z, w, d, ry, what]) {
    if (what === 4) { f.slab(x, z, w + 3, d + 3, ry, 0.03, BANK); f.slab(x, z, w, d, ry, 0.06, LAKE); return; }
    f.slab(x, z, w, d, ry, 0.04, what === 1 ? LOT : what === 3 ? RUNWAY : APRON);
    if (what === 1) for (let r = -d + 4; r < d - 2; r += 8.5) for (let q = -w + 1.05; q < w; q += 2.9) f.slab(x + q, z + r, 0.05, 2.5, 0, 0.06, LINE);
    if (what === 3) { const long = w > d; for (let q = -(long ? w : d) + 30; q < (long ? w : d) - 30; q += 60) f.slab(x + (long ? q : 0), z + (long ? 0 : q), long ? 15 : 0.45, long ? 0.45 : 15, 0, 0.06, LINE); for (const e of [-1, 1]) f.slab(x + (long ? 0 : e * (w - 1.5)), z + (long ? e * (d - 1.5) : 0), long ? w : 0.45, long ? 0.45 : d, 0, 0.06, LINE); }
    if (what === 2) { const long = w > d; f.slab(x, z, long ? w : 0.12, long ? 0.12 : d, 0, 0.06, YELLOW); }
  }
  drop(c) { for (const m of c.meshes) { m.removeFromParent(); m.geometry.dispose(); } for (const p of this.pools) p.clear(c.slot); this.free.push(c.slot); this.live.delete(c.t.key); }

  /** Keep the squares around (x, z). all: everything now, after a jump. */
  update(cam, all = false) {
    if (!this.ready) return;
    const { x, z } = cam, R = this.reach, i0 = Math.floor((x - R) / TILE), i1 = Math.floor((x + R) / TILE), j0 = Math.floor((z - R) / TILE), j1 = Math.floor((z + R) / TILE), away = (t) => Math.hypot(Math.max(0, Math.abs(t.x - x) - TILE / 2), Math.max(0, Math.abs(t.z - z) - TILE / 2));
    for (const c of [...this.live.values()]) if (away(c.t) > R + 90) this.drop(c);
    let covers = R;
    for (let left = all ? 999 : 1; ;) {
      let best = null, bd = 1e9;
      for (let i = i0 - 1; i <= i1 + 1; i++) for (let j = j0 - 1; j <= j1 + 1; j++) { const t = this.by.get(KEY(i, j)); if (!t || this.live.has(t.key)) continue; const d = away(t); if (d < R + 60 && d < bd) { bd = d; best = t; } }
      if (!best) break; if (left-- <= 0 || !this.free.length) { covers = Math.min(R, Math.max(1, bd)); break; }
      this.build(best);
    }
    this.covers = covers; this.stock.update(cam);
  }
  dispose() { this.x.disposed = true; for (const c of [...this.live.values()]) this.drop(c); for (const p of this.pools) p.dispose(); for (const m of this.mats) m.dispose(); this.group.removeFromParent(); }
}
