// The rest of the city up close: the blocks plan.js and north.js laid out, as real models with streets, pavements, driveways, car
// parks, sea walls and street lamps, in squares around the car. Further off, far.js shows pictures of the same things.
import * as THREE from 'three';
import { S, surfaceMaterial } from '../surface.js';
import { Stock } from '../kits/west-stock.js';
import { groundAt } from '../land.js';
import { SHINE } from '../ground.js';
import { hash } from '../util.js';
import { FILE_NAME, MODELS, SHRUBS, TREES } from './models.js';
import { KEY, TILE, nearReach, squares, treeReach } from './builder.js';

const SLOTS = 110;
const PARKED = [...'abcdefghi'].map((k) => 'parked_' + k), PAINTS = [0xf2f2f0, 0x1c1e22, 0x9aa0a6, 0xb5232a, 0x23467e, 0x3c4146, 0xd9d2c2, 0x2f6f6a, 0xe7c25a, 0xf0a6b8, 0x5b7fa8];
const ROAD = [0x74716b, S.ASPHALT], WALK = [0xb9b2a6, S.CONCRETE], LOT = [0x6b6863, S.ASPHALT], APRON = [0xa9a59c, S.CONCRETE], RUNWAY = [0x5f5d59, S.ASPHALT], LINE = [0xe9e6da, S.PAINT], YELLOW = [0xe0b040, S.PAINT], LAKE = [0x2f6a78, S.POOL], BANK = [0xc9b68c, S.SAND], GREEN = [0x5f9a3a, S.GRASS], TURF = [0x4a6b2a, S.GRASS], COURT = [0x3f7f8c, S.PAINT], POOL = [0x58b4c8, S.POOL], CANAL = [0x2c5f68, S.POOL], QUAY = [0xb4aca0, S.CONCRETE], COPING = [0xcac3b7, S.CONCRETE];

/** Flat pieces of ground, all in one mesh. */
class Floor {
  constructor(x, z) { this.x = x; this.z = z; this.p = []; this.u = []; this.c = []; this.a = []; this.i = []; this.n = {}; }
  /** A rectangle around (x, z), half sizes w and d, turned by ry. */
  slab(x, z, w, d, ry, up, [tone, kind], open = 255) {
    const c = Math.cos(ry), s = Math.sin(ry), n = this.p.length / 3, y = groundAt(x, z) + up;
    for (const [a, b] of [[-w, -d], [w, -d], [w, d], [-w, d]]) { const X = x + a * c + b * s, Z = z - a * s + b * c; this.p.push(X - this.x, y, Z - this.z); this.u.push(X, Z); this.c.push(tone >> 16, (tone >> 8) & 255, tone & 255, kind); this.a.push(open, 0, 0, 0); }
    this.i.push(n, n + 3, n + 1, n + 1, n + 3, n + 2);
  }
  /** A four-cornered piece anywhere, corners [x, y, z] against the clock as seen from where it faces, n. along: metres of pattern. */
  sheet(corners, [nx, ny, nz], [tone, kind], along) {
    const n = this.p.length / 3; corners.forEach(([x, y, z], k) => { this.p.push(x - this.x, y, z - this.z); if (ny > 0.5) this.u.push(x, z); else this.u.push(k === 1 || k === 2 ? along : 0, y); this.c.push(tone >> 16, (tone >> 8) & 255, tone & 255, kind); this.a.push(255, 0, 0, 0); (this.n[n + k] = [nx, ny, nz]); });
    this.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  geometry() {
    const g = new THREE.BufferGeometry(), N = this.p.length / 3, nor = new Float32Array(N * 3); for (let i = 1; i < nor.length; i += 3) nor[i] = 1; for (const k in this.n) nor.set(this.n[k], k * 3);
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
  constructor(world) {
    this.w = world; this.halves = []; this.live = new Map(); this.free = Array.from({ length: SLOTS }, (_, i) => SLOTS - 1 - i);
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

  /** Take in one half of the city. A generator. */
  * add(city) { const n = this.halves.length * 2 ** 24, by = yield* squares(city); for (const t of by.values()) t.key += n; this.halves.push(by); }

  build(t) {
    const { stock } = this, C = t.city, slot = this.free.pop(), f = new Floor(t.x, t.z), put = (...a) => stock.put(slot, ...a);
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
    for (const i of t.walls) this.quay(f, C.walls[i], C.walls[i + 1], C.walls[i + 2], C.walls[i + 3]);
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
  /** A sea wall from (x0, z0) to (x1, z1), its top, and the lawn that runs down to it over the sloping bank. */
  quay(f, x0, z0, x1, z1) {
    const l = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / l, dz = (z1 - z0) / l, ix = -dz, iz = dx, T = 2.25, up = [0, 1, 0], at = (e, o, y) => [e ? x1 + ix * o + dx * 0.15 : x0 + ix * o - dx * 0.15, y, e ? z1 + iz * o + dz * 0.15 : z0 + iz * o - dz * 0.15];
    f.sheet([at(0, 0, -1.4), at(1, 0, -1.4), at(1, 0, T), at(0, 0, T)], [-ix, 0, -iz], QUAY, l); f.sheet([at(0, -0.14, T + 0.16), at(1, -0.14, T + 0.16), at(1, 0.7, T + 0.16), at(0, 0.7, T + 0.16)], up, COPING, l); f.sheet([at(0, -0.14, T - 0.06), at(1, -0.14, T - 0.06), at(1, -0.14, T + 0.16), at(0, -0.14, T + 0.16)], [-ix, 0, -iz], COPING, l);
    for (const [a, ya, b, yb] of [[0.6, T, 5, 2.85], [5, 2.85, 10.5, 3.16], [10.5, 3.16, 15, 2.9]]) f.sheet([at(0, a, ya), at(1, a, ya), at(1, b, yb), at(0, b, yb)], up, TURF, l);
  }
  pad(f, [x, z, w, d, ry, what]) {
    const c = Math.cos(ry), s = Math.sin(ry), on = (q, r, a, b, up, tone) => f.slab(x + q * c + r * s, z - q * s + r * c, a, b, ry, up, tone); // a piece of it, in its own frame
    if (what === 7) { on(0, 0, w, d + 0.5, 0.05, QUAY); on(0, 0, w, d, 0.07, CANAL); return; }
    if (what === 5) { on(0, 0, w, d * 0.7, 0.05, BANK); on(0, 0, w * 0.6, d, 0.055, BANK); return; }
    if (what === 6) { on(0, 0, w, d * 0.72, 0.05, GREEN); on(0, 0, w * 0.7, d, 0.055, GREEN); return; }
    if (what === 9) { on(0, 0, w + 3.5, d + 3, 0.04, APRON); on(0, 0, w, d, 0.07, POOL); return; }
    if (what === 8) { on(0, 0, w, d, 0.05, COURT); for (const e of [-1, 1]) { on(e * (w - 2), 0, 0.05, d - 3, 0.065, LINE); on(0, e * (d - 3), w - 2, 0.05, 0.065, LINE); } on(0, 0, w - 1, 0.06, 0.065, LINE); return; }
    if (what === 4) { f.slab(x, z, w + 3, d + 3, ry, 0.03, BANK); f.slab(x, z, w, d, ry, 0.06, LAKE); return; }
    f.slab(x, z, w, d, ry, 0.04, what === 1 ? LOT : what === 3 ? RUNWAY : APRON);
    if (what === 1) for (let r = -d + 4; r < d - 2; r += 8.5) for (let q = -w + 1.05; q < w; q += 2.9) on(q, r, 0.05, 2.5, 0.06, LINE);
    if (what === 3) { const long = w > d; for (let q = -(long ? w : d) + 30; q < (long ? w : d) - 30; q += 60) f.slab(x + (long ? q : 0), z + (long ? 0 : q), long ? 15 : 0.45, long ? 0.45 : 15, 0, 0.06, LINE); for (const e of [-1, 1]) f.slab(x + (long ? 0 : e * (w - 1.5)), z + (long ? e * (d - 1.5) : 0), long ? w : 0.45, long ? 0.45 : d, 0, 0.06, LINE); }
    if (what === 2) { const long = w > d; f.slab(x, z, long ? w : 0.12, long ? 0.12 : d, 0, 0.06, YELLOW); }
  }
  drop(c) { for (const m of c.meshes) { m.removeFromParent(); m.geometry.dispose(); } for (const p of this.pools) p.clear(c.slot); this.free.push(c.slot); this.live.delete(c.t.key); }

  /** Keep the squares around (x, z). all: everything now, after a jump. */
  update(cam, all = false) {
    if (!this.ready || !this.halves.length) return;
    const { x, z } = cam, R = this.reach, i0 = Math.floor((x - R) / TILE), i1 = Math.floor((x + R) / TILE), j0 = Math.floor((z - R) / TILE), j1 = Math.floor((z + R) / TILE), away = (t) => Math.hypot(Math.max(0, Math.abs(t.x - x) - TILE / 2), Math.max(0, Math.abs(t.z - z) - TILE / 2));
    for (const c of [...this.live.values()]) if (away(c.t) > R + 90) this.drop(c);
    let covers = R;
    for (let left = all ? 999 : 1; ;) {
      let best = null, bd = 1e9;
      for (const by of this.halves) for (let i = i0 - 1; i <= i1 + 1; i++) for (let j = j0 - 1; j <= j1 + 1; j++) { const t = by.get(KEY(i, j)); if (!t || this.live.has(t.key)) continue; const d = away(t); if (d < R + 60 && d < bd) { bd = d; best = t; } }
      if (!best) break; if (left-- <= 0 || !this.free.length) { covers = Math.min(R, Math.max(1, bd)); break; }
      this.build(best);
    }
    this.covers = covers; this.stock.update(cam);
  }
  dispose() { this.x.disposed = true; for (const c of [...this.live.values()]) this.drop(c); for (const p of this.pools) p.dispose(); for (const m of this.mats) m.dispose(); this.group.removeFromParent(); }
}
