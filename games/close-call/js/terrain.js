// The ground and the sea, in fixed world tiles, so every road in view stands on the same land.
import * as THREE from 'three';
import { coastAt, groundAt, marshAt } from './land.js';
import { hash, lerp, smooth } from './util.js';

const TILE = 320, CELL = 10, N = TILE / CELL; // 33 x 33 points a tile
const DIP = 1.3; // the ground drops this far under a road, whose own strip of verge covers the dip
const SAND = [0.84, 0.70, 0.54], WET = [0.50, 0.42, 0.38];
// ground colour by scenery kit: [mostly, patches]
const TINT = {
  city: [[0.23, 0.22, 0.26], [0.14, 0.28, 0.17]], green: [[0.15, 0.31, 0.16], [0.20, 0.36, 0.17]],
  dry: [[0.34, 0.35, 0.17], [0.22, 0.29, 0.13]], keys: [[0.24, 0.36, 0.18], [0.66, 0.58, 0.44]], beach: [[0.23, 0.22, 0.26], [0.14, 0.28, 0.17]],
};
const SHORE = { city: 6, green: 9, dry: 8, keys: 42, beach: 80 }; // metres of sand inland from the water
const KIT_TINT = { downtown: 'city', arts: 'city', wynwood: 'city', express: 'city', brickell: 'city', havana: 'city', port: 'city', interchange: 'green', ocean: 'beach', belle: 'beach', marina: 'green',
  resort: 'green', islands: 'green', causeway: 'keys', airport: 'green', suburb: 'green', glades: 'dry', farms: 'green', keys: 'keys', keywest: 'keys', overseas: 'keys' };

export class Terrain {
  constructor(world) {
    this.w = world;
    this.group = new THREE.Group();
    world.scene.add(this.group);
    this.tiles = new Map();
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.buildSea();
  }

  /** Keep the tiles around the camera. all: finish now instead of one tile a frame. */
  update(x, z, h, all = false) {
    const far = this.w.scene.fog.far + 40, sx = Math.sin(h), sz = Math.cos(h), R = Math.ceil(far / TILE), i0 = Math.floor(x / TILE), j0 = Math.floor(z / TILE), want = this._want ||= [];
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
    const fog = this.w.scene.fog, { uSunDir, uSunCol, uSun, uNight, uMid } = this.w.skyMat.uniforms;
    this.seaMat = new THREE.ShaderMaterial({
      uniforms: {
        uT: { value: 0 }, uDeep: { value: new THREE.Vector3(0.0, 0.085, 0.145) }, uSky: { value: new THREE.Vector3(0.32, 0.1, 0.33) },
        uSunDir, uSunCol, uSun, uNight, uMid, uFog: { value: fog.color }, uNear: { value: fog.near }, uFar: { value: fog.far * 1.6 },
      },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uT, uNear, uFar, uSun, uNight; uniform vec3 uDeep, uSky, uMid, uSunDir, uSunCol, uFog; varying vec3 vW;
        void main(){
          vec2 p = vW.xz; float t = uT;
          float a = p.x * 0.045 + t * 0.8, b = p.y * 0.052 - t * 0.7, c = (p.x + p.y) * 0.13 + t * 1.3, d = (p.x * 0.6 - p.y) * 0.31 - t * 1.9, e = (p.y * 0.8 + p.x * 0.3) * 0.7 + t * 2.6;
          vec2 g = vec2(cos(a) * 0.5 + cos(c) * 0.3 + cos(d) * 0.18 * 0.6 + cos(e) * 0.08, cos(b) * 0.5 + cos(c) * 0.3 - cos(d) * 0.18 + cos(e) * 0.1);
          vec3 N = normalize(vec3(-g.x * 0.11, 1.0, -g.y * 0.11));
          vec3 V = normalize(cameraPosition - vW);
          float fr = pow(1.0 - max(dot(N, V), 0.0), 4.0);
          vec3 R = reflect(-V, N);
          float sd = max(dot(R, uSunDir), 0.0);
          vec3 water = uDeep * mix(1.0, 0.40, uNight);
          vec3 reflectedSky = mix(uSky * (1.0 - 0.7 * uNight), uMid, 0.68);
          vec3 col = mix(water, reflectedSky, 0.12 + fr * 0.70);
          col += uSunCol * uSun * (pow(sd, 350.0) * 0.26 + pow(sd, 90.0) * 0.035);
          float dist = length(cameraPosition.xz - vW.xz);
          col = mix(col, uFog, smoothstep(uNear, uFar, dist) * 0.92);
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), this.seaMat);
    this.group.add(this.sea);
  }

  tick(time, cam) {
    const u = this.seaMat.uniforms, fog = this.w.scene.fog;
    u.uT.value = time; u.uNear.value = fog.near; u.uFar.value = fog.far * 1.6;
    this.sea.position.x = cam.position.x; this.sea.position.z = cam.position.z;
  }
}

/** Ground colour: sand by the water, then the district's own. Also used for the verges, so the two always match. */
export function shade(x, z, y, coast, tint) {
  const f = 0.92 + 0.16 * hash(Math.round(x / 10), Math.round(z / 10)), [a, b] = TINT[tint] || TINT.green;
  if (y < 0.35) return WET.map((v) => v * f);
  const n = smooth(0.5, 0.62, wave(x, z)), w = SHORE[tint] || 9, beach = 1 - smooth(w * 0.9, w * 1.05, coast), m = marshAt(x, z);
  return [0, 1, 2].map((k) => f * lerp(lerp(lerp(a[k], b[k], n), SAND[k], beach * (1 - m)), TINT.dry[0][k], m * 0.8));
}
const wave = (x, z) => 0.5 + 0.25 * Math.sin(x * 0.031 + 1.7 * Math.sin(z * 0.017)) + 0.25 * Math.sin(z * 0.037 + 1.3 * Math.sin(x * 0.023));
export const tintOf = (kit) => KIT_TINT[kit] || 'green';
