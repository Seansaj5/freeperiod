// Blades of grass close to the camera. Nobody has to plant them: wherever the topmost surface is a lawn - the strip beside the
// road, open ground, a park made by a scenery kit - tufts stand on it. The land is looked at in squares of 12 m, one a frame.
import * as THREE from 'three';
import { S } from './surface.js';

const CELL = 12, GRID = 40, MOST = GRID * GRID; // tufts along one side of a square

const BLADES = 11, FEW = 5; // blades in a tuft: near the camera, farther off
function tuft() { // bent blades, the ones every tuft keeps first
  const pos = [], tip = [], idx = [];
  for (let b = 0; b < BLADES; b++) {
    const a = b * 2.4 + 0.3, r = 0.03 + 0.15 * Math.sqrt(((b * 5) % 11) / 11), x = Math.cos(a * 1.7) * r, z = Math.sin(a * 1.7) * r, dx = Math.cos(a), dz = Math.sin(a), h = 0.55 + 0.45 * ((b * 7) % 11) / 10, w = 0.0055, lean = 0.035 + 0.03 * (b % 3), k = pos.length / 3;
    for (const [t, half] of [[0, 1], [0.55, 0.8]]) for (const s of [-1, 1]) { pos.push(x - dz * w * half * s + dx * lean * t * t, h * t, z + dx * w * half * s + dz * lean * t * t); tip.push(t); }
    pos.push(x + dx * lean * 1.5, h, z + dz * lean * 1.5); tip.push(1);
    idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4);
  }
  return { pos: new THREE.Float32BufferAttribute(pos, 3), tip: new THREE.Float32BufferAttribute(tip, 1), idx };
}

function bladeMaterial(reach) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float tip; attribute vec4 at; attribute vec4 ink; varying vec4 vInk; uniform vec4 uHour;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
      .replace('#include <begin_vertex>', `
        vec3 root = (modelMatrix * vec4(at.xyz, 1.0)).xyz; float d = distance(root, cameraPosition), turn = at.w * 40.0, c = cos(turn), s = sin(turn);
        float grow = (0.055 + 0.075 * ink.a * ink.a) * (1.0 - smoothstep(${(reach * 0.55).toFixed(1)}, ${reach.toFixed(1)}, d + fract(at.w * 7.0) * 8.0));
        vec3 transformed = vec3(position.x * c - position.z * s, position.y * grow, position.x * s + position.z * c) * vec3(1.0 + d * 0.045, 1.0, 1.0 + d * 0.045);
        float gust = sin(uHour.w * 1.7 + root.x * 0.22 + root.z * 0.17) * 0.5 + sin(uHour.w * 4.1 + root.x * 0.9) * 0.2; transformed.xz += vec2(0.8, 0.5) * gust * tip * tip * grow * 0.55;
        if (grow < 0.004) transformed = vec3(0.0); transformed += at.xyz;
        vInk = vec4(ink.rgb * ink.rgb * mix(vec3(1.0), vec3(1.75, 1.22, 0.9), fract(at.w * 13.0) * 0.75) * mix(0.55, 1.45, tip), tip);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vInk;').replace('#include <color_fragment>', 'diffuseColor.rgb = vInk.rgb;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal); // both sides of a blade are lit like the lawn it stands on')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          { vec3 toSun = normalize(directionalLights[0].direction); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.2, 1.4, 0.5) * directionalLights[0].color * pow(max(dot(-geometryViewDir, toSun), 0.0), 3.0) * vInk.a * 0.35 * sunLit; }
        #endif`);
  };
  m.customProgramCacheKey = () => 'close-call-blades' + reach;
  return m;
}

export class Lawn {
  /** reach: metres to the last blade. */
  constructor(world, reach) {
    this.w = world; this.reach = reach; this.group = new THREE.Group(); world.scene.add(this.group);
    this.base = tuft(); this.mat = bladeMaterial(reach); this.cells = new Map(); this.free = []; this.faces = new Map();
    this.y = new Float32Array(MOST); this.k = new Float32Array(MOST * 3);
  }
  mesh() {
    const g = new THREE.InstancedBufferGeometry(); g.setIndex(this.base.idx); g.setAttribute('position', this.base.pos); g.setAttribute('tip', this.base.tip);
    g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4)); g.setAttribute('ink', new THREE.InstancedBufferAttribute(new Uint8Array(MOST * 4), 4, true)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), CELL);
    const m = new THREE.Mesh(g, this.mat); m.userData.noShadow = true; m.userData.noRays = true; this.group.add(m); return m;
  }
  /** Every face of a mesh that looks up, sorted by square: [ax, ay, az, bx, .., cz, lawn or not, r, g, b]. */
  sort(m) {
    m.updateWorldMatrix(true, false); // a mesh made this very frame has not been placed yet
    const g = m.geometry, a = g.attributes, P = a.position, C = a.color, I = g.index?.array, base = m.matrixWorld.elements, surface = !!a.aux && C?.itemSize === 4, bins = new Map(), n = I ? I.length : P.count, own = m.material === this.w.terrain.mat || m.material === this.w.roadway.matVerge;
    if (P && !P.isInterleavedBufferAttribute) for (let t = 0; t < n; t += 3) {
      const i = I ? I[t] : t, j = I ? I[t + 1] : t + 1, k = I ? I[t + 2] : t + 2, p = P.array, s = P.itemSize, ax = p[i * s] + base[12], az = p[i * s + 2] + base[14], bx = p[j * s] + base[12], bz = p[j * s + 2] + base[14], cx = p[k * s] + base[12], cz = p[k * s + 2] + base[14], up = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
      if (up < 0.004) continue;
      const x0 = Math.min(ax, bx, cx), x1 = Math.max(ax, bx, cx), z0 = Math.min(az, bz, cz), z1 = Math.max(az, bz, cz); if (x1 - x0 > 900) continue;
      let lawn = 0, r = 0, gr = 0, b = 0;
      if (surface) { if (C.array[i * 4 + 3] === S.GRASS) { lawn = 1; r = C.array[i * 4]; gr = C.array[i * 4 + 1]; b = C.array[i * 4 + 2]; } }
      else if (own) { const c = C.array, q = C.itemSize, R = (c[i * q] + c[j * q] + c[k * q]) / 3, G = (c[i * q + 1] + c[j * q + 1] + c[k * q + 1]) / 3; if (G > R * 1.12) { lawn = 1; r = Math.sqrt(R) * 255; gr = Math.sqrt(G) * 255; b = Math.sqrt((c[i * q + 2] + c[j * q + 2] + c[k * q + 2]) / 3) * 255; } }
      const f = [ax, p[i * s + 1] + base[13], az, bx, p[j * s + 1] + base[13], bz, cx, p[k * s + 1] + base[13], cz, lawn, r, gr, b];
      for (let u = Math.floor(x0 / CELL); u <= Math.floor(x1 / CELL); u++) for (let v = Math.floor(z0 / CELL); v <= Math.floor(z1 / CELL); v++) { const key = u * 65536 + v; let l = bins.get(key); if (!l) bins.set(key, l = []); l.push(f); }
    }
    return bins;
  }
  /** Lay all faces of one square on a grid of points, keep the topmost, and plant where that is a lawn. */
  plant(u, v, sources) {
    const { y, k } = this, step = CELL / GRID, x0 = u * CELL, z0 = v * CELL; y.fill(-1e9);
    let any = false;
    for (const bins of sources) for (const f of bins.get(u * 65536 + v) || []) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz, lawn, r, g, b] = f, det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(det) < 1e-9) continue; if (lawn) any = true;
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - x0) / step)), i1 = Math.min(GRID - 1, Math.ceil((Math.max(ax, bx, cx) - x0) / step)), j0 = Math.max(0, Math.floor((Math.min(az, bz, cz) - z0) / step)), j1 = Math.min(GRID - 1, Math.ceil((Math.max(az, bz, cz) - z0) / step));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const n = j * GRID + i, x = x0 + (i + jit(n)) * step, z = z0 + (j + jit(n + 7777)) * step, p = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det, q = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det;
        if (p < 0 || q < 0 || p + q > 1) continue; const h = p * ay + q * by + (1 - p - q) * cy; if (h <= y[n]) continue; y[n] = h; k[n * 3] = lawn ? r + 1 : 0; k[n * 3 + 1] = g; k[n * 3 + 2] = b;
      }
    }
    if (!any) return null;
    const m = this.free.pop() || this.mesh(), at = m.geometry.attributes.at, ink = m.geometry.attributes.ink; let n = 0, mid = 0;
    for (let c = 0; c < MOST; c++) { if (y[c] < -1e8 || !k[c * 3]) continue; const i = c % GRID, j = (c / GRID) | 0; at.array.set([(i + jit(c)) * step, y[c], (j + jit(c + 7777)) * step, jit(c + 3333 + u * 31 + v * 17)], n * 4); ink.array.set([k[c * 3] - 1, k[c * 3 + 1], k[c * 3 + 2], jit(c + u * 5 + v * 11) * 255], n * 4); mid += y[c]; n++; }
    if (!n) { this.free.push(m); m.visible = false; return null; }
    m.geometry.instanceCount = n; at.needsUpdate = ink.needsUpdate = true; m.position.set(x0, 0, z0); m.geometry.boundingSphere.center.set(CELL / 2, mid / n, CELL / 2); m.visible = true; m.updateMatrixWorld(true); return m;
  }
  update(eye) {
    const { w, cells, faces, reach } = this, want = this._want ||= new Set(); want.clear();
    // the ground near the camera, read once per mesh
    for (const c of w.chunks.values()) if (Math.hypot(c.middle.x - eye.x, c.middle.z - eye.z) < reach + 110) for (const m of c.meshes) want.add(m);
    for (const t of w.terrain.tiles.values()) if (t.mesh && Math.abs(t.mesh.position.x - eye.x) < 160 + reach && Math.abs(t.mesh.position.z - eye.z) < 160 + reach) want.add(t.mesh);
    for (const m of faces.keys()) if (!want.has(m)) { faces.delete(m); this.stale = true; }
    const T = performance.now(); let read = 0;
    for (const m of want) if (!faces.has(m)) { const mat = m.material; faces.set(m, mat.transparent || mat.isShaderMaterial || m.geometry.isInstancedBufferGeometry ? new Map() : this.sort(m)); this.stale = true; if (++read > 6 || performance.now() - T > 1.5) return; }
    if (this.stale) { this.stale = false; for (const c of cells.values()) c.old = true; }
    const R = Math.ceil(reach / CELL), cu = Math.floor(eye.x / CELL), cv = Math.floor(eye.z / CELL); let best = null, bd = 1e9;
    for (const [key, c] of cells) if (Math.max(Math.abs(c.u - cu), Math.abs(c.v - cv)) > R + 1) { if (c.m) { c.m.visible = false; this.free.push(c.m); } cells.delete(key); }
    for (let u = cu - R; u <= cu + R; u++) for (let v = cv - R; v <= cv + R; v++) { const d = Math.hypot((u + 0.5) * CELL - eye.x, (v + 0.5) * CELL - eye.z), c = cells.get(u * 65536 + v); if (d > reach + CELL || (c && !c.old)) continue; const rank = d + (c ? 60 : 0); if (rank < bd) { bd = rank; best = [u, v, c]; } }
    for (const c of cells.values()) if (c.m) c.m.geometry.setDrawRange(0, (Math.hypot((c.u + 0.5) * CELL - eye.x, (c.v + 0.5) * CELL - eye.z) < 24 ? BLADES : FEW) * 9);
    if (!best) return;
    const [u, v, was] = best; if (was?.m) { was.m.visible = false; this.free.push(was.m); }
    cells.set(u * 65536 + v, { u, v, m: this.plant(u, v, faces.values()), old: false });
  }
}
const J = new Float32Array(4096).map((_, i) => { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s); });
const jit = (n) => J[n & 4095];
