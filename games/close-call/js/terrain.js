// The ground and the sea, in fixed world tiles, so every road in view stands on the same land.
import * as THREE from 'three';
import { groundMaterial, seaMaterial } from './ground.js';
import { coastAt, groundAt, marshAt } from './land.js';
import { hash, lerp, smooth } from './util.js';

const TILE = 320, CELL = 10, N = TILE / CELL; // 33 x 33 points a tile
const DIP = 1.3; // the ground drops this far under a road, whose own strip of verge covers the dip
const SAND = [0.78, 0.66, 0.49], WET = [0.40, 0.33, 0.25], PEAT = [0.095, 0.078, 0.048]; // PEAT: the bottom of the Everglades
// ground colour by scenery kit: [mostly, patches]
const TINT = {
  city: [[0.235, 0.23, 0.225], [0.085, 0.155, 0.045]], green: [[0.080, 0.155, 0.040], [0.115, 0.180, 0.048]],
  shore: [[0.095, 0.158, 0.046], [0.150, 0.185, 0.075]], // the beach towns north of Miami Beach: lawns, and sand only on the ocean's side
  dry: [[0.215, 0.205, 0.085], [0.130, 0.165, 0.060]], keys: [[0.115, 0.175, 0.060], [0.68, 0.59, 0.44]], beach: [[0.235, 0.23, 0.225], [0.085, 0.155, 0.045]],
};
const SHORE = { city: 6, green: 9, dry: 8, keys: 42, beach: 80, shore: 80 }; // metres of sand inland from the water
const KIT_TINT = { downtown: 'city', arts: 'city', wynwood: 'city', express: 'city', brickell: 'city', havana: 'green', port: 'city', interchange: 'green', ocean: 'beach', belle: 'beach', marina: 'green',
  resort: 'green', islands: 'green', causeway: 'keys', airport: 'green', suburb: 'green', glades: 'dry', farms: 'green', keys: 'keys', keywest: 'keys', overseas: 'keys',
  ftbeach: 'shore', isles: 'green', olas: 'green', riverwalk: 'green', broward: 'green', ftport: 'green', i95: 'green', a1a: 'shore', inlet: 'shore' };

export class Terrain {
  constructor(world) {
    this.w = world;
    this.group = new THREE.Group();
    world.scene.add(this.group);
    this.tiles = new Map();
    const none = () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return { value: t }; };
    world.ground = { uCity: none(), uShine: none(), uCityAt: { value: new THREE.Vector4(0, 0, 1, 1) }, uCityK: { value: 0 }, uNear: { value: new THREE.Vector4(0, 0, 1e6, 0) } }; // filled in by horizon/far.js
    this.mat = groundMaterial(world);
    this.buildSea();
  }

  /** Keep the tiles around the camera. all: finish now instead of one tile a frame. */
  update(x, z, h, all = false) {
    const far = this.w.reach + 40, sx = Math.sin(h), sz = Math.cos(h), R = Math.ceil(far / TILE), i0 = Math.floor(x / TILE), j0 = Math.floor(z / TILE), want = this._want ||= [];
    want.length = 0;
    for (let i = i0 - R; i <= i0 + R; i++) for (let j = j0 - R; j <= j0 + R; j++) {
      const dx = (i + 0.5) * TILE - x, dz = (j + 0.5) * TILE - z, d = Math.hypot(dx, dz) - TILE * 0.71;
      if (d < (dx * sx + dz * sz > -120 ? far : 260)) want.push([d, i, j]);
    }
    for (const [key, t] of this.tiles) {
      const dx = (t.i + 0.5) * TILE - x, dz = (t.j + 0.5) * TILE - z;
      if (Math.hypot(dx, dz) - TILE * 0.71 > (dx * sx + dz * sz > -200 ? far + 90 : 420)) { if (t.mesh) { this.group.remove(t.mesh); t.mesh.geometry.dispose(); } this.tiles.delete(key); }
    }
    want.sort((a, b) => a[0] - b[0]);
    let n = 0;
    for (const [d, i, j] of want) {
      const key = i * 4096 + j;
      if (this.tiles.has(key)) continue;
      this.tiles.set(key, { i, j, mesh: this.build(i, j) });
      if (!all && d > 0 && ++n >= 1) break;
    }
  }

  build(ti, tj) {
    const city = this.w.city, W = N + 3, x0 = ti * TILE - CELL, z0 = tj * TILE - CELL, Y = new Float32Array(W * W), C = new Float32Array(W * W);
    let land = false;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const x = x0 + i * CELL, z = z0 + j * CELL, k = j * W + i, c = coastAt(x, z);
      C[k] = c; Y[k] = c < -8 ? -1.4 : groundAt(x, z);
      if (Y[k] > -0.5) land = true;
    }
    if (!land) return null;
    // lay the roads: sink the ground under them, and note whose district each point is in
    const cx = (ti + 0.5) * TILE, cz = (tj + 0.5) * TILE, near = new Float32Array(W * W).fill(1e9), kit = new Array(W * W).fill('green'), zones = [];
    city.around(cx, cz, TILE * 0.72 + 260, (road, s) => { if (s % 40 === 0) zones.push(road.xs[s], road.zs[s], KIT_TINT[road.districtAt(s).kit] || 'green', road.loop ? 1 : 1.5); });
    for (let j = 0; j < W; j += 1) for (let i = 0; i < W; i += 1) {
      const k = j * W + i;
      if (Y[k] < -0.5) continue;
      const x = x0 + i * CELL, z = z0 + j * CELL;
      for (let q = 0; q < zones.length; q += 4) { const d = ((zones[q] - x) ** 2 + (zones[q + 1] - z) ** 2) * zones[q + 3]; if (d < near[k]) { near[k] = d; kit[k] = zones[q + 2]; } }
    }
    const sunk = new Uint8Array(W * W);
    city.around(cx, cz, TILE * 0.72 + 40, (road, s) => {
      if (road.isDeck(s)) return;
      const L = road.wallAt(s, -1) + 7.4, R = road.wallAt(s, 1) + 7.4, h = road.H[s], X = road.xs[s], Z = road.zs[s], q = Math.ceil((Math.max(L, R) + 6) / CELL);
      const ci = Math.round((X - x0) / CELL), cj = Math.round((Z - z0) / CELL), sn = Math.sin(h), cs = Math.cos(h), y = road.Y[s] - DIP;
      for (let j = Math.max(0, cj - q); j <= Math.min(W - 1, cj + q); j++) for (let i = Math.max(0, ci - q); i <= Math.min(W - 1, ci + q); i++) {
        const dx = x0 + i * CELL - X, dz = z0 + j * CELL - Z, a = dx * sn + dz * cs, d = -dx * cs + dz * sn, k = j * W + i;
        if (Math.abs(a) <= 7 && d > -L && d < R && !sunk[k]) { sunk[k] = 1; Y[k] = Math.min(Y[k], y); }
      }
    });
    const pos = [], nor = [], col = [], idx = [], at = new Int32Array(W * W).fill(-1);
    const put = (i, j) => {
      const k = j * W + i;
      if (at[k] >= 0) return at[k];
      const x = x0 + i * CELL, z = z0 + j * CELL, nx = Y[k - 1] - Y[k + 1], nz = Y[k - W] - Y[k + W], l = Math.hypot(nx, 2 * CELL, nz);
      pos.push(x - cx, Y[k], z - cz); nor.push(nx / l, (2 * CELL) / l, nz / l);
      col.push(...shade(x, z, Y[k], C[k], kit[k]));
      return (at[k] = pos.length / 3 - 1);
    };
    for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) {
      const a = j * W + i;
      if (Math.max(Y[a], Y[a + 1], Y[a + W], Y[a + W + 1]) < -0.25) continue; // all under water
      const p = put(i, j), q = put(i + 1, j), r = put(i, j + 1), t = put(i + 1, j + 1);
      idx.push(p, r, q, q, r, t);
    }
    if (!idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, this.mat);
    m.position.set(cx, 0, cz); m.matrixAutoUpdate = false; m.updateMatrix();
    m.receiveShadow = this.w.dirLight.castShadow;
    this.group.add(m);
    return m;
  }

  buildSea() {
    this.seaMat = seaMaterial(this.w);
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(15000, 15000).rotateX(-Math.PI / 2), this.seaMat);
    this.sea.userData.water = true;
    this.group.add(this.sea);
  }

  tick(time, cam) {
    const u = this.seaMat.uniforms, { dirLight: s, hemi: h } = this.w;
    u.uT.value = time % 7200; u.uSunLight.value.set(s.color.r, s.color.g, s.color.b).multiplyScalar(s.intensity); u.uSkyLight.value.set(h.color.r, h.color.g, h.color.b).multiplyScalar(h.intensity);
    this.sea.position.x = cam.position.x; this.sea.position.z = cam.position.z;
  }
}

/** Ground colour: sand by the water, then the district's own. Also used for the verges, so the two always match. */
export function shade(x, z, y, coast, tint) {
  const f = 0.92 + 0.16 * hash(Math.round(x / 10), Math.round(z / 10)), [a, b] = TINT[tint] || TINT.green;
  if (y < 0.35) { const m = marshAt(x, z); return WET.map((v, k) => f * lerp(v, PEAT[k], m)); }
  const n = smooth(0.5, 0.62, wave(x, z)), w = tint === 'shore' && coastAt(x - 12, z) > coastAt(x + 12, z) ? 9 : SHORE[tint] || 9, beach = 1 - smooth(w * 0.9, w * 1.05, coast), m = marshAt(x, z);
  return [0, 1, 2].map((k) => f * lerp(lerp(lerp(a[k], b[k], n), SAND[k], beach * (1 - m)), TINT.dry[0][k], m * 0.8));
}
const wave = (x, z) => 0.5 + 0.25 * Math.sin(x * 0.031 + 1.7 * Math.sin(z * 0.017)) + 0.25 * Math.sin(z * 0.037 + 1.3 * Math.sin(x * 0.023));
export const tintOf = (kit) => KIT_TINT[kit] || 'green';
