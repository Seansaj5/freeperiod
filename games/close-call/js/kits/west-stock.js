// Every finished model the western districts stand anywhere, drawn in one or two calls.
//
// A street here has a hundred kinds of thing on it and only a few of each, so one instanced mesh per kind would cost a draw call per
// kind. Instead all models lie in one big geometry and the graphics card is handed a list of "this model, there" (THREE.BatchedMesh).
// Each frame `update` picks how fine every copy has to be; each pass (picture, mirror, every shadow map) then skips what it cannot see.
import * as THREE from 'three';
import { model, names, want } from '../assets.js';
import { SLOTS } from '../gfx-slots.js';
import { surfaceMaterial } from '../surface.js';

const ROOM = 22000, FLOATS = 16; // most copies standing at once over all chunks
// what is used from the shared files
const SHARED = {
  plants: ['royal', 'coconut', 'sabal', 'date_palm', 'fan_palm', 'banana', 'oak', 'banyan', 'almond', 'poinciana', 'sea_grape', 'hedge', 'hedge_low', 'bush', 'bush_flower', 'hibiscus', 'bougainvillea', 'fern', 'agave', 'croton', 'reeds', 'mangrove', 'cypress', 'pine', 'flowerbed', 'planter', 'grass_tuft', 'philodendron'],
  street: [...'abcdefghijkl'].map((k) => 'person_' + k).concat([...'abcdefghi'].map((k) => 'parked_' + k), ['bench', 'bin', 'hydrant', 'meter', 'newsbox', 'mailbox', 'bus_stop', 'signal', 'lamp_deco', 'bollard', 'bike', 'scooter', 'cafe_set', 'umbrella', 'ac_unit', 'water_tank', 'satellite', 'dumpster', 'crate', 'barrier', 'fence', 'pole', 'transformer', 'billboard_frame']),
};

/** surfaceMaterial, taught where a copy in a BatchedMesh stands and what colour it is. */
function batchMaterial(look, side) {
  const m = surfaceMaterial(look, { side }), base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    base(sh, r);
    if (/batching_vertex>/.test(sh.vertexShader) && !/BATCHED/.test(sh.vertexShader)) sh.vertexShader = sh.vertexShader
      .replace('#ifdef USE_INSTANCING_COLOR', `// BATCHED
      #ifdef USE_BATCHING
        { mat4 B = getBatchingMatrix(getIndirectIndex(gl_DrawID)); vAux.w = fract(aux.w + dot(floor(B[3].xz), vec2(0.1371, 0.3173))); vAt *= vec3(length(B[0].xyz), length(B[1].xyz), length(B[2].xyz)); }
      #endif
      #ifdef USE_BATCHING_COLOR
        vPaint.rgb *= mix(vec3(1.0), getBatchingColor(getIndirectIndex(gl_DrawID)), aux.y);
      #endif
      #ifdef USE_INSTANCING_COLOR`)
      .replace('{ vec3 root = vec3(0.0);', '{ vec3 root = vec3(0.0);\n#ifdef USE_BATCHING\n root = batchingMatrix[3].xyz;\n#endif');
  };
  m.customProgramCacheKey = () => key + 'batched';
  return m;
}

const _M = new THREE.Matrix4(), _P = new THREE.Matrix4(), _F = new THREE.Frustum(), _V = new THREE.Vector3(), _S = new THREE.Vector3(), _Q = new THREE.Quaternion(), _E = new THREE.Euler(0, 0, 0, 'YXZ'), _C = new THREE.Color(), planes = new Float32Array(24);

/** One draw call: a list of copies that share a geometry and a material. */
class Batch extends THREE.BatchedMesh {
  constructor(store, mat, geometry, size) {
    super(size, 3, 3, mat);
    this.store = store; this.geometry.dispose(); this.geometry = geometry; this.frustumCulled = false; this.castShadow = this.receiveShadow = false;
    this.list = new Int32Array(size); this.count = 0; // copies worth drawing this frame, near ones first
  }
  onBeforeRender(renderer, scene, camera) {
    const { store, list, count } = this, { ball, lv, kind, starts, sizes } = store, S = this._multiDrawStarts, C = this._multiDrawCounts, T = this._indirectTexture, D = T.image.data;
    _P.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _F.setFromProjectionMatrix(_P, renderer.coordinateSystem);
    for (let i = 0; i < 6; i++) { const p = _F.planes[i]; planes[i * 4] = p.normal.x; planes[i * 4 + 1] = p.normal.y; planes[i * 4 + 2] = p.normal.z; planes[i * 4 + 3] = p.constant; }
    // in a wide shadow map small things are smaller than a pixel, and nobody can tell the finest model from the next one
    const wide = camera.isOrthographicCamera ? camera.right : 0, least = wide * 0.016, coarser = wide > 100 ? 2 : wide > 30 || (camera !== store.eye && !wide) ? 1 : 0;
    let n = 0;
    next: for (let i = 0; i < count; i++) {
      const id = list[i], b = id * 4, x = ball[b], y = ball[b + 1], z = ball[b + 2], r = ball[b + 3];
      if (r < least) continue;
      for (let k = 0; k < 24; k += 4) if (planes[k] * x + planes[k + 1] * y + planes[k + 2] * z + planes[k + 3] < -r) continue next;
      const g = kind[id] * 3 + Math.max(0, lv[id] - coarser); if (!sizes[g]) continue;
      S[n] = starts[g] * 4; C[n] = sizes[g]; D[n++] = id;
    }
    T.needsUpdate = true; this._multiDrawCount = n;
  }
}

/** One kind of model as the ray pass (js/rt/scene.js) reads it: for each chunk how many copies there are, n, and 26 numbers a copy, a:
 * its matrix, then its colour. Nothing is collected before it is asked for, and only on the setting that traces rays. */
class Seen {
  constructor(stock, k, geometry, material) {
    this.meshes = [{ geometry, material }]; this.far = 1000;
    this.slots = stock.slots.map((s) => ({ a: null, get n() { const L = s.ids.filter((id) => stock.kind[id] === k), a = (this.a = new Float32Array(L.length * 26)); L.forEach((id, i) => { a.set(stock.at.subarray(id * 16, id * 16 + 16), i * 26); a.set(stock.tint.subarray(id * 4, id * 4 + 3), i * 26 + 16); }); return L.length; } }));
  }
  clear() {} update() {} dispose() { this.meshes[0].geometry.dispose(); }
}

export class Stock {
  /** x: the Scenery. Copies may be asked for at once; they show when the files have arrived. */
  constructor(x) {
    this.x = x; this.eye = null; this.ids = new Map(); this.list = []; // names in the order they were first asked for
    this.at = new Float32Array(ROOM * FLOATS); this.tint = new Float32Array(ROOM * 4).fill(1); this.ball = new Float32Array(ROOM * 4); this.kind = new Int16Array(ROOM); this.lv = new Uint8Array(ROOM); this.own = new Float32Array(ROOM).fill(1); // own: size of a copy
    this.free = new Int32Array(ROOM); for (let i = 0; i < ROOM; i++) this.free[i] = ROOM - 1 - i; this.left = ROOM - MOVERS; // the lowest numbers are kept for things that move
    this.slots = Array.from({ length: SLOTS }, () => ({ ids: [], x: 0, z: 0, d: 0 })); this.order = this.slots.slice();
    this.last = new THREE.Vector3(1e9, 0, 0); this.dirty = true; this.moving = []; this.starts = new Int32Array(0); this.sizes = new Int32Array(0); this.balls = []; this.reach = [];
    x.pools.push(this);
    this.ready = typeof document === 'undefined' ? Promise.resolve(false) : Promise.all([want('west'), want('plants'), want('street')]).then(() => { if (!x.disposed) this.build(); return true; });
  }
  number(name) { let i = this.ids.get(name); if (i === undefined) { this.ids.set(name, (i = this.list.length)); this.list.push(name); } return i; }

  /** Put all geometries end to end. */
  build() {
    const files = { west: names('west'), ...SHARED }, parts = [[], []], { hi } = this.x; let V = 0, I = 0;
    for (const f in files) for (const name of files[f]) {
      const G = [0, 1, 2].map((l) => model(f, name, l)); if (!G[0]) continue;
      if (!hi) G[2] = G[1]; // the lower settings never look closer than across the street
      const k = this.number(name); parts[+G[0].userData.both].push([k, G]);
      for (const g of new Set(G)) { V += g.attributes.position.count; I += g.index.count; }
    }
    const all = { position: new Float32Array(V * 3), normal: new Int16Array(V * 4), uv: new Float32Array(V * 2), color: new Uint8Array(V * 4), aux: new Uint8Array(V * 4) }, index = new Uint32Array(I), W = { position: 3, normal: 4, uv: 2, color: 4, aux: 4 };
    this.starts = new Int32Array(this.list.length * 3); this.sizes = new Int32Array(this.list.length * 3); this.balls = []; this.both = new Uint8Array(this.list.length);
    let v = 0, i = 0;
    for (const [both, L] of parts.entries()) for (const [k, G] of L) {
      const seen = new Map();
      G.forEach((g, l) => {
        if (!seen.has(g)) {
          for (const a in W) all[a].set(g.attributes[a].array, v * W[a]);
          const q = g.index.array; for (let j = 0; j < q.length; j++) index[i + j] = q[j] + v;
          seen.set(g, [i, q.length]); v += g.attributes.position.count; i += q.length;
        }
        [this.starts[k * 3 + l], this.sizes[k * 3 + l]] = seen.get(g);
      });
      const b = G[2].boundingSphere.clone(); b.radius = Math.max(b.radius, G[0].boundingSphere.radius + G[0].boundingSphere.center.distanceTo(b.center)); this.balls[k] = b; this.both[k] = both;
    }
    const geo = (this.geo = new THREE.BufferGeometry()); for (const a in W) geo.setAttribute(a, new THREE.BufferAttribute(all[a], W[a], a !== 'position' && a !== 'uv')); geo.setIndex(new THREE.BufferAttribute(index, 1)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const look = this.x.look, mats = [batchMaterial(look, THREE.FrontSide), batchMaterial(look, THREE.DoubleSide)]; mats.forEach((m) => this.x.mat(m));
    this.batches = mats.map((m) => new Batch(this, m, geo, ROOM)); this.movers = new Batch(this, mats[0], geo, MOVERS);
    // a model whose finer levels are heavy (a crown of leaves) changes to the next one sooner
    this.near = new Float32Array(this.list.length * 2 + 200).fill(1); for (let k = 0; k * 3 < this.sizes.length; k++) { this.near[k * 2] = Math.min(1, Math.sqrt(9000 / (this.sizes[k * 3 + 2] || 1))); this.near[k * 2 + 1] = Math.min(1, Math.sqrt(1800 / (this.sizes[k * 3 + 1] || 1))); }
    // one set of places and colours serves both
    const [a, b] = this.batches; a._initColorsTexture(); for (const k of ['_matricesTexture', '_colorsTexture']) { b[k]?.dispose(); b[k] = a[k]; }
    this.movers._initColorsTexture(); this.places = a._matricesTexture; this.paints = a._colorsTexture; this.places.image.data.set(this.at); this.at = this.places.image.data; this.paints.image.data.set(this.tint); this.tint = this.paints.image.data;
    this.places.needsUpdate = this.paints.needsUpdate = true;
    for (const m of [a, b, this.movers]) this.x.group.add(m);
    if (this.x.graphics.rays) for (const [both, L] of parts.entries()) for (const [k, G] of L) if (this.balls[k].radius > 2.2) {
      const g = G.findLast((q) => q.index.count < 1500) || G[0], own = new THREE.BufferGeometry(); for (const a in W) own.setAttribute(a, g.attributes[a]); own.setIndex(g.index); this.x.pools.push(new Seen(this, k, own, mats[both]));
    }
    for (const s of this.slots) for (const id of s.ids) this.measure(id);
    for (const m of this.moving) this.measure(m.id);
    this.dirty = true;
  }
  /** The ball a copy fits in, for culling. */
  measure(id) {
    const s = this.balls[this.kind[id]], b = id * 4, a = this.at, o = id * 16; if (!s) { this.ball[b] = a[o + 12]; this.ball[b + 1] = a[o + 13]; this.ball[b + 2] = a[o + 14]; this.ball[b + 3] = 1; return; }
    const { x, y, z } = s.center; this.ball[b] = a[o] * x + a[o + 4] * y + a[o + 8] * z + a[o + 12]; this.ball[b + 1] = a[o + 1] * x + a[o + 5] * y + a[o + 9] * z + a[o + 13]; this.ball[b + 2] = a[o + 2] * x + a[o + 6] * y + a[o + 10] * z + a[o + 14]; this.ball[b + 3] = s.radius * this.own[id];
  }
  set(id, name, x, y, z, ry, sx, sy, sz, tint, rx, rz) {
    _M.compose(_V.set(x, y, z), _Q.setFromEuler(_E.set(rx, ry, rz)), _S.set(sx, sy, sz)).toArray(this.at, id * 16);
    this.kind[id] = this.number(name); this.own[id] = Math.max(Math.abs(sx), Math.abs(sy), Math.abs(sz)); _C.set(tint).toArray(this.tint, id * 4); this.measure(id);
  }
  /** Stand a copy of a model somewhere (world coordinates) for as long as a chunk lives. */
  put(slot, name, x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, tint = 0xffffff, rx = 0, rz = 0) {
    if (!this.left) return;
    const id = this.free[--this.left], s = this.slots[slot]; this.set(id, name, x, y, z, ry, sx, sy, sz, tint, rx, rz);
    if (!s.ids.length) { s.x = x; s.z = z; } s.ids.push(id); this.dirty = true;
  }
  /** Something that moves: set `matrix` whenever it does, `shown` to hide it. */
  mover(name, tint = 0xffffff) { const id = this.moving.length, m = { id, name, matrix: new THREE.Matrix4(), shown: true }; if (id >= MOVERS) return m; this.moving.push(m); this.kind[id] = this.number(name); _C.set(tint); m.tint = _C.toArray([]); return m; }
  clear(slot) { const { ids } = this.slots[slot]; if (!ids.length) return; for (const id of ids) this.free[this.left++] = id; ids.length = 0; this.dirty = true; }

  update(camera) {
    if (!this.batches) return;
    this.carry(camera);
    if (!this.dirty && this.last.distanceToSquared(camera) < 9) return;
    if (this.dirty) { this.places.needsUpdate = this.paints.needsUpdate = true; this.dirty = false; }
    this.last.copy(camera); const { hi, graphics } = this.x, q = Math.pow(graphics.sceneryScale, 0.6), { ball, lv, kind, both, near } = this, [a, b] = this.batches; a.count = b.count = 0;
    for (const s of this.slots) s.d = Math.hypot(s.x - camera.x, s.z - camera.z); this.order.sort(nearer);
    for (const s of this.order) for (const id of s.ids) {
      const o = id * 4, r = ball[o + 3], dx = ball[o] - camera.x, dz = ball[o + 2] - camera.z, dy = ball[o + 1] - camera.y, d = Math.sqrt(dx * dx + dy * dy + dz * dz) / q;
      if (d > (r > 6 ? r * (hi ? 90 : 60) : Math.max(75, r * (hi ? 72 : 55)))) continue;
      const k = kind[id]; lv[id] = d < Math.min(95, Math.max(13, r * 6 * near[k * 2])) ? 2 : d < Math.min(380, Math.max(34, r * 20 * near[k * 2 + 1])) * (hi ? 1 : 0.6) ? 1 : 0;
      const m = both[kind[id]] ? b : a; m.list[m.count++] = id;
    }
  }
  /** Copy the places of what moves. */
  carry(camera) {
    const m = this.movers, P = m._matricesTexture, T = m._colorsTexture, { ball, lv } = this; m.count = 0;
    for (const e of this.moving) {
      if (!e.shown) continue;
      e.matrix.toArray(this.at, e.id * 16); e.matrix.toArray(P.image.data, e.id * 16); T.image.data.set(e.tint, e.id * 4); this.own[e.id] = e.matrix.getMaxScaleOnAxis(); this.measure(e.id);
      const o = e.id * 4, r = ball[o + 3], d = Math.hypot(ball[o] - camera.x, ball[o + 1] - camera.y, ball[o + 2] - camera.z);
      lv[e.id] = d < r * 6 ? 2 : d < r * 20 ? 1 : 0; m.list[m.count++] = e.id;
    }
    m.visible = m.count > 0; if (m.count) P.needsUpdate = T.needsUpdate = true;
  }
  /** Copies standing and triangles on the last list, for tests. */
  tally() { let n = 0; if (this.batches) for (const b of this.batches) for (let i = 0; i < b.count; i++) n += this.sizes[this.kind[b.list[i]] * 3 + this.lv[b.list[i]]] / 3; return { copies: ROOM - MOVERS - this.left, near: n }; }
  dispose() { if (!this.batches) return; for (const m of [...this.batches, this.movers]) { m.removeFromParent(); m._matricesTexture?.dispose(); m._indirectTexture?.dispose(); m._colorsTexture?.dispose(); } this.geo.dispose(); }
}
const MOVERS = 64, nearer = (a, b) => a.d - b.d;
