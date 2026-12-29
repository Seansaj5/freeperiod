// What the rays see: every block of the city near the car, and the cars. Blocks are built once when they come into view (in a
// worker), cars move every frame. Everything lives in two textures: one of boxes, one of triangles.
import * as THREE from 'three';
import { GLOW, MATT, SHINY, tree } from './build.js';

const W = 2048, NODES = 512, ROW_N = 1024, ROW_T = 1700; // texels across, nodes (or triangles) a row, rows
const MOST = 48; // cars at once
const tone = (v) => Math.round(Math.sqrt(Math.min(1, v)) * 255); // a colour as one byte, finer in the darks
class Rows { // which rows of a texture are taken
  constructor(n) { this.free = [[0, n]]; }
  take(n) { for (const f of this.free) if (f[1] >= n) { const at = f[0]; f[0] += n; f[1] -= n; if (!f[1]) this.free.splice(this.free.indexOf(f), 1); return at; } return -1; }
  give(at, n) { this.free.push([at, n]); this.free.sort((a, b) => a[0] - b[0]); for (let i = 0; i + 1 < this.free.length;) { const a = this.free[i], b = this.free[i + 1]; if (a[0] + a[1] === b[0]) { a[1] += b[1]; this.free.splice(i + 1, 1); } else i++; } }
}

export class RayScene {
  constructor(renderer, world) {
    this.r = renderer; this.w = world; this.gl = renderer.getContext();
    const tex = (type, format, internal, rows, Kind) => { const t = new THREE.DataTexture(null, W, rows, format, type); t.internalFormat = internal; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.unpackAlignment = 1; t.source.dataReady = false; t.needsUpdate = true; return t; };
    this.nodes = tex(THREE.FloatType, THREE.RGBAFormat, 'RGBA32F', ROW_N); this.tris = tex(THREE.UnsignedIntType, THREE.RGBAIntegerFormat, 'RGBA32UI', ROW_T);
    renderer.initTexture(this.nodes); renderer.initTexture(this.tris);
    this.rn = new Rows(ROW_N); this.rt = new Rows(ROW_T);
    this.top = this.rn.take(1); // the tree over all blocks, 512 nodes
    this.moving = this.rn.take(1); // the tree over the cars, then a place for each car
    this.blocks = new Map(); this.cars = new Map(); this.shapes = new Map(); this.rev = 0; this.waiting = 0;
    this.worker = new Worker(new URL('./worker.js' + new URL(import.meta.url).search, import.meta.url), { type: 'module' });
    this.worker.onmessage = ({ data }) => this.arrive(data);
    this.worker.onerror = (e) => { console.warn('Ray tracing is off: ' + e.message); this.broken = true; };
    this.uniforms = { uNodes: { value: this.nodes }, uTris: { value: this.tris }, uTop: { value: this.top * NODES }, uCars: { value: this.moving * NODES }, uCarsOn: { value: 0 } };
    this.scratch = new Float32Array(W * 4); this.ready = false;
  }
  put(tex, row, rows, data) {
    const { gl } = this, state = this.r.state, h = this.r.properties.get(tex).__webglTexture, whole = tex === this.tris;
    state.activeTexture(gl.TEXTURE0); state.bindTexture(gl.TEXTURE_2D, h);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, row, W, rows, whole ? gl.RGBA_INTEGER : gl.RGBA, whole ? gl.UNSIGNED_INT : gl.FLOAT, data);
  }

  // ---- reading the city
  /** A geometry in the worker's terms, or null when rays need not see it. */
  shape(g, extra) {
    let s = this.shapes.get(g);
    if (!s) {
      const a = g.attributes, idx = g.index ? g.index.array : Uint32Array.from({ length: a.position.count }, (_, i) => i), surface = !!a.aux && a.color?.itemSize === 4;
      if (a.position.isInterleavedBufferAttribute) return null;
      const flat = (q) => (q && !q.isInterleavedBufferAttribute ? q.array : null);
      s = { id: this.shapes.size + 1, sent: false, tris: idx.length / 3, data: { pos: flat(a.position), count: a.position.count, idx, col: flat(a.color), size: a.color?.itemSize || 3, aux: surface ? flat(a.aux) : null, uv: surface ? flat(a.uv) : null } };
      this.shapes.set(g, s); g.addEventListener('dispose', () => this.shapes.delete(g));
    }
    return s;
  }
  sendShape(s) { if (!s.sent) { s.sent = true; this.worker.postMessage({ id: s.id, shape: s.data }); } return s.id; }
  static look(m, o = {}) { // three.js material -> what a ray should think of it
    if (!m || m.transparent || m.isShaderMaterial || m.blending !== THREE.NormalBlending) return null;
    if (m.isMeshBasicMaterial) { const c = m.color, k = Math.max(c.r, c.g, c.b, 1); return { kind: GLOW, glow: k, both: true, tone: [c.r / k, c.g / k, c.b / k] }; }
    const c = m.color; return { kind: m.isMeshStandardMaterial && m.roughness < 0.4 ? SHINY : MATT, both: m.side === THREE.DoubleSide, tone: [c.r, c.g, c.b] };
  }
  chunkParts(c, pools = [...this.w.scenery.pools, this.w.poles, this.w.heads]) {
    const parts = [];
    for (const m of c.meshes) {
      const q = RayScene.look(m.material); if (!q || m.userData.noRays || !m.geometry.attributes.position) continue;
      const g = m.geometry, a = g.attributes, surface = !!a.aux && a.color?.itemSize === 4;
      if (g.isInstancedBufferGeometry || a.position.isInterleavedBufferAttribute) continue;
      parts.push({ pos: a.position.array, count: a.position.count, idx: g.index ? g.index.array : Uint32Array.from({ length: a.position.count }, (_, i) => i), col: a.color?.array, size: a.color?.itemSize, aux: surface ? a.aux.array : null, uv: surface ? a.uv.array : null, ...q, tints: a.color ? null : new Float32Array(q.tone) });
    }
    const base = [c.base.x, 0, c.base.z];
    for (const p of pools) {
      if (p.noRays) continue;
      if (p.source) { // Pool
        const n = p.used[c.slot]; if (!n || (p.maxSq ?? 9e9) < 90000) continue; // things too small to be seen across the street are left out
        const mesh = p.m, q = RayScene.look(mesh.material); if (!q) continue;
        const g = this.lightest([p.m, p.far, p.near], 700), s = g && this.shape(g); if (!s || !s.tris) continue;
        const o = c.slot * p.per; parts.push({ shape: this.sendShape(s), mats: p.source.slice(o * 16, (o + n) * 16), tints: p.tints ? p.tints.slice(o * 3, (o + n) * 3) : null, ...q });
      } else if (p.slots && !p.moves) { // Stock
        const l = p.slots[c.slot]; if (!l || !l.n || p.far < 300) continue;
        const q = RayScene.look(p.meshes[0].material), s = q && this.shape(p.meshes[0].geometry); if (!s) continue;
        const st = l.a.length && 26, mats = new Float32Array(l.n * 16), tints = new Float32Array(l.n * 3);
        for (let i = 0; i < l.n; i++) { for (let j = 0; j < 16; j++) mats[i * 16 + j] = l.a[i * st + j]; for (let j = 0; j < 3; j++) tints[i * 3 + j] = l.a[i * st + 16 + j]; }
        parts.push({ shape: this.sendShape(s), mats, tints, ...q });
      }
    }
    return { parts, base };
  }
  /** Of the versions of a model, the finest one with at most `most` triangles, else the simplest. */
  lightest(meshes, most) { let best = null, bt = 0; for (const m of meshes) if (m) { const g = m.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3; if (!best || (bt > most ? t < bt : t <= most && t > bt)) { best = g; bt = t; } } return best; }

  // ---- blocks
  ask(key, make) {
    const b = { key, rev: this.rev, at: null, stamp: 0 }; this.blocks.set(key, b); this.waiting++;
    const { parts, base } = make(); this.worker.postMessage({ id: key, rev: this.rev, parts, base, limit: 60000 });
  }
  arrive({ id, rev, nodes, tris, count }) {
    this.waiting--;
    const b = this.blocks.get(id) || this.cars.get(id); if (!b || b.rev !== rev) return;
    const hn = Math.ceil(nodes.length / 16 / NODES), ht = Math.max(1, Math.ceil(count / NODES)), rn = this.rn.take(hn), rt = this.rt.take(ht);
    if (rn < 0 || rt < 0) { if (rn >= 0) this.rn.give(rn, hn); if (rt >= 0) this.rt.give(rt, ht); b.full = true; return; }
    const n0 = rn * NODES, t0 = rt * NODES * 8, N = new Float32Array(hn * W * 4), T = new Uint32Array(ht * W * 4); // links become places in the texture
    for (let i = 0; i < nodes.length; i += 4) if (i % 8 === 0 && i % 16 === 0 || i % 16 === 4) { const v = nodes[i + 3]; nodes[i + 3] = v >= 0 ? v + n0 : v === -0.5 ? -(t0) : v - t0; }
    N.set(nodes); T.set(tris); this.put(this.nodes, rn, hn, N); this.put(this.tris, rt, ht, T);
    this.drop(b); b.at = { rn, hn, rt, ht, root: n0, count };
    const e = [1e30, 1e30, 1e30, -1e30, -1e30, -1e30]; for (let k = 0; k < 3; k++) { e[k] = Math.min(nodes[k], nodes[8 + k]); e[3 + k] = Math.max(nodes[4 + k], nodes[12 + k]); } b.box = e; this.dirty = true;
  }
  drop(b) { if (b.at) { this.rn.give(b.at.rn, b.at.hn); this.rt.give(b.at.rt, b.at.ht); b.at = null; } }

  /** Once a frame. player: the car's group; eye: the camera's place. */
  update(player, eye) {
    if (this.broken) return;
    const { w } = this, want = new Map();
    if (this.dressed !== w.scenery) { this.dressed = w.scenery; this.again(); }
    for (const [k, c] of w.chunks) want.set('c' + k, [c, 0, c.middle]);
    for (const [k, t] of w.terrain.tiles) if (t.mesh) want.set('t' + k, [t, 1, t.mesh.position]);
    const near = w.horizon?.near; if (near) for (const [k, c] of near.live) if (Math.hypot(c.middle.x - eye.x, c.middle.z - eye.z) < 340) want.set('n' + k, [c, 2, c.middle]);
    const read = (o, kind) => (kind === 1 ? this.ground(o) : kind ? this.chunkParts(o, near.pools) : this.chunkParts(o));
    for (const [k, b] of this.blocks) if (!want.has(k)) { this.drop(b); this.blocks.delete(k); this.dirty = true; }
    if (this.waiting < 3) {
      let best = null, bd = 1e9; const near = w.graphics.rays?.reach ?? 700;
      for (const [k, [o, kind, p]] of want) { const b = this.blocks.get(k); if (b && b.rev === this.rev) continue; const d = Math.hypot(p.x - eye.x, p.z - eye.z) + (b ? 1000 : 0); if (d < bd && d < near + (b ? 1000 : 0)) { bd = d; best = [k, o, kind, b]; } }
      if (best) {
        const [k, o, kind, old] = best;
        if (old) { this.waiting++; old.rev = this.rev; const { parts, base } = read(o, kind); this.worker.postMessage({ id: k, rev: this.rev, parts, base, limit: 60000 }); }
        else this.ask(k, () => read(o, kind));
      } else this.ready = true;
    }
    if (this.dirty) { this.dirty = false; this.roof(); }
    this.traffic(player, eye);
  }
  /** Read every block again: its models have been replaced by finer ones. */
  again() { this.rev++; }
  ground(t) { const m = t.mesh, a = m.geometry.attributes; return { parts: [{ pos: a.position.array, count: a.position.count, idx: m.geometry.index.array, col: a.color.array, size: a.color.itemSize, kind: MATT }], base: [m.position.x, m.position.y, m.position.z] }; }
  /** The tree over the blocks. */
  roof() {
    const list = [...this.blocks.values()].filter((b) => b.at && b.at.count), B = new Float32Array(list.length * 6); list.forEach((b, i) => B.set(b.box, i * 6));
    const { nodes, order } = tree(B, list.length, 1), out = this.scratch.fill(0), n0 = this.top * NODES;
    for (let i = 0; i < nodes.length; i += 16) for (const j of [3, 7]) { const v = nodes[i + j]; nodes[i + j] = v > 0 ? v + n0 : v === -0.5 || -v % 8 === 0 ? 0 : list[order[Math.floor(-v / 8)]].at.root; if (v === -0.5) nodes[i + j] = -8; }
    out.set(nodes.subarray(0, out.length)); this.put(this.nodes, this.top, 1, out);
  }
  /** A tree for one model of car, asked for once. */
  carTree(key, make) {
    let b = this.cars.get(key);
    if (!b) { this.cars.set(key, (b = { key, rev: 0, at: null })); this.waiting++; this.worker.postMessage({ id: key, rev: 0, parts: make(), base: [0, 0, 0], limit: 130000 }); }
    return b.at ? b : null;
  }
  /** The player's cars seen lately: of these too only a few stay, or the texture would fill up while somebody looks through the garage. */
  keep(key) {
    const mine = (this.mine ||= []), i = mine.indexOf(key); if (i === mine.length - 1 && i >= 0) return; if (i >= 0) mine.splice(i, 1); mine.push(key);
    while (mine.length > 3) { const old = mine.shift(), b = this.cars.get(old); if (b) { this.drop(b); this.cars.delete(old); } }
  }
  /** The player's own car, every solid piece of it. */
  model(car) {
    const list = []; let paint = null; car.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(car.matrixWorld).invert();
    car.traverse((o) => { if (!o.isMesh || o.userData.finest) return; const q = RayScene.look(o.material); if (!q) return; if (!paint) paint = o.material.color; list.push([o.geometry.userData.light ?? o.geometry, q, new Float32Array(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld).elements)]); });
    return { key: 'p' + list[0][0].uuid + list.length, parts: () => list.map(([g, q, mats]) => ({ ...this.partOf(g, q), mats, scale: q.kind === GLOW ? 1 : undefined })), paint: () => [paint.r, paint.g, paint.b] };
  }
  partOf(g, q) { const a = g.attributes, surface = !!a.aux; return { pos: a.position.array, count: a.position.count, idx: g.index ? g.index.array : Uint32Array.from({ length: a.position.count }, (_, i) => i), col: a.color?.array, size: a.color?.itemSize, aux: surface ? a.aux.array : null, uv: surface ? a.uv.array : null, ...q }; }
  traffic(player, eye) {
    const { w } = this, list = (this._list ||= []); list.length = 0;
    if (player?.visible) { const r = player.userData.rays ||= this.model(player), b = this.carTree(r.key, r.parts); this.keep(r.key); if (b) list.push([b, player.matrixWorld.elements, r.paint(), 1]); }
    const G = w.tGroup.position, seen = this._seen ||= []; let n = 0;
    for (const all of w.tMeshes) for (const v of all) for (const m of [v, v.mid]) for (let i = 0; i < m.used; i++) {
      const a = m.matrix.array, o = i * 16, x = a[o + 12] + G.x, z = a[o + 14] + G.z, s = (seen[n] ||= { m: new Float32Array(16) }); s.v = v; s.d = (x - eye.x) ** 2 + (z - eye.z) ** 2; for (let k = 0; k < 16; k++) s.m[k] = a[o + k]; s.m[12] = x; s.m[13] += G.y; s.m[14] = z; const c = m.paint.instanceColor.array; s.c = [c[i * 3], c[i * 3 + 1], c[i * 3 + 2]]; n++;
    }
    const near = seen.slice(0, n).sort((a, b) => a.d - b.d);
    for (const s of near) { if (list.length >= MOST) break; const key = s.v.rayKey ||= 'v' + (this._n = (this._n || 0) + 1), b = this.carTree(key, () => { const p = s.v.mid.list; return [this.partOf(p[0].geometry, { kind: SHINY }), this.partOf(p[1].geometry, { kind: GLOW, glow: 1, both: true })]; }); if (b) list.push([b, s.m, s.c, 0]); }
    const out = this.scratch.fill(0), B = new Float32Array(list.length * 6), M = (this._M ||= new THREE.Matrix4()), P = (this._P ||= new THREE.Vector3());
    list.forEach(([b, m], i) => { const e = b.box; M.fromArray(m); let q = [1e30, 1e30, 1e30, -1e30, -1e30, -1e30]; for (let k = 0; k < 8; k++) { P.set(e[k & 1 ? 3 : 0], e[k & 2 ? 4 : 1], e[k & 4 ? 5 : 2]).applyMatrix4(M); q = [Math.min(q[0], P.x), Math.min(q[1], P.y), Math.min(q[2], P.z), Math.max(q[3], P.x), Math.max(q[4], P.y), Math.max(q[5], P.z)]; } B.set(q, i * 6); });
    const { nodes, order } = tree(B, list.length, 1); // leaves: 1000 + the car's place
    for (let i = 0; i < nodes.length; i += 16) for (const j of [3, 7]) { const v = nodes[i + j]; if (v < 0) nodes[i + j] = v === -0.5 || -v % 8 === 0 ? -1 : 1000 + order[Math.floor(-v / 8)]; }
    out.set(nodes.subarray(0, 64 * 16));
    list.forEach(([b, m, c, own], i) => { const e = M.fromArray(m).invert().elements, o = 64 * 16 + i * 16; for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) out[o + r * 4 + k] = e[k * 4 + r]; out[o + 12] = b.at.root; out[o + 13] = tone(c[0]) + tone(c[1]) * 256 + tone(c[2]) * 65536; out[o + 14] = own; });
    this.put(this.nodes, this.moving, 1, out); this.uniforms.uCarsOn.value = list.length;
  }
  get count() { let t = 0; for (const b of this.blocks.values()) t += b.at?.count || 0; return t; }
}
