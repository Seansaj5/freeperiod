// A chunk of a western district while it is being dressed: where things may stand, the ground laid for them, and pictures and lights.
import * as THREE from 'three';
import { SLOTS } from '../gfx-slots.js';
import { light } from '../shade.js';
import { coastAt } from '../land.js';
import { Faces, S } from '../surface.js';

export { S };
const _c = new THREE.Color();
export const pick = (list, h) => list[Math.min(list.length - 1, Math.floor(h * list.length))];
export const hash = (a, b = 0, c = 0) => { const x = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return x - Math.floor(x); };
/** A colour a little lighter or darker. */
export const shade = (hex, k) => (Math.min(255, ((hex >> 16) & 255) * k) << 16) | (Math.min(255, ((hex >> 8) & 255) * k) << 8) | Math.min(255, (hex & 255) * k);
export const blend = (a, b, t) => { let v = 0; for (const s of [16, 8, 0]) v |= Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s; return v; };

export class Site {
  constructor(west, c) {
    this.c = c; this.w = west; this.stock = west.stock; this.slot = c.slot; this.rnd = c.rnd; this.p = {}; this.floor = -99; // nothing stands lower than this: a district that lays its own lawn says how high it is
    this.land = new Faces(); this.dots = []; this.fields = [];
    // every other road (and other stretches of this one) close enough to matter, once per chunk: free() on the chunk itself searches
    // the map each time, and a district asks hundreds of times
    const L = (this.others = []), p = c.at((c.s0 + c.s1) / 2, 0), { road } = c;
    road.city.around(p.x, p.z, 620, (q, at) => { L.push(q.xs[at], q.zs[at], q === road ? at : -1, q.loop ? 21 : 13); });
  }
  get s0() { return this.c.s0; }
  get s1() { return this.c.s1; }
  /** Like Chunk.free, for dry land. */
  free(s, side, out, r = 1) {
    const { c, others: L, p } = this, { road } = c, own = Math.abs(road.wallAt(s, side) + out);
    road.toWorld(s, side * (road.wallAt(s, side) + out), p);
    if (coastAt(p.x, p.z) < r + 4) return false;
    for (let i = 0; i < L.length; i += 4) {
      const d = Math.hypot(p.x - L[i], p.z - L[i + 1]), at = L[i + 2];
      if (at >= 0 ? d < own - 3 && Math.abs(road.near(at - s)) > 30 : d < Math.max(own + 2 * r, L[i + 3] + r + 1)) return false;
    }
    return true;
  }
  spot(s, side, out, res = this.p) { return this.c.spot(s, side, out, res); }

  /**
   * Stand a model `out` metres beyond the kerb, its front to the road. o: turn, k (size; or [x, y, z]), dy, y, tint, lean (rx), roll (rz).
   * Returns where it stands, with `ry`, to hang signs on (board).
   */
  put(name, s, side, out, o = {}) {
    const p = this.c.spot(s, side, out, {}); p.y = (o.y ?? Math.max(p.y, this.floor)) + (o.dy || 0); p.ry = p.h + side * Math.PI / 2 + (o.turn || 0);
    return this.place(name, p, o);
  }
  place(name, p, o = {}) {
    const k = o.k ?? 1, a = Array.isArray(k); p.k = a ? k[0] : k;
    this.stock.put(this.slot, name, p.x, p.y, p.z, p.ry, a ? k[0] : k, a ? k[1] : k, a ? k[2] : k, o.tint ?? 0xffffff, o.lean || 0, o.roll || 0);
    return p;
  }
  /** The point (x, y, z) of a model standing at p, in the world. */
  on(p, x, y, z, res = {}) { const c = Math.cos(p.ry), s = Math.sin(p.ry), k = p.k ?? 1; res.x = p.x + (c * x + s * z) * k; res.y = p.y + y * k; res.z = p.z + (c * z - s * x) * k; res.ry = p.ry; return res; }
  /** A string of lights between two points of a model at p (fairy.js). floor: how high the ground under it is on the model. */
  hang(p, a, b, sag = 0.4, kind = 'warm', floor = 0, o = null) { const A = this.on(p, ...a), B = this.on(p, ...b); this.w.x.fairy?.string(this.slot, A.x, A.y, A.z, B.x, B.y, B.z, sag, kind, floor === null ? null : p.y + floor, o); }
  /** A slim post for it at (x, z) of a model at p, h metres high. */
  post(p, x, z, h, tint = 0x3a3632) { const q = this.on(p, x, 0, z); this.w.x.fairy?.post(this.slot, q.x, q.y, q.z, h, tint, p.ry); }
  /** Small lights round the trunk of a palm that has just been put down. */
  wind(p, name) { const k = p?.k ?? 1; if (p) this.w.x.fairy?.trunk(this.slot, { name, x: p.x, y: p.y, z: p.z, ry: p.ry, sx: k, sy: k, sz: k }); }
  /** Something small standing on or by a model at p. */
  by(name, p, x, y, z, o = {}) { const q = this.on(p, x, y, z); q.ry += o.turn || 0; return this.place(name, q, o); }
  /** A picture from the atlas on a model at p: middle x, lower edge y, just in front of z. glow: how bright after dark. */
  board(p, cell, x, y, z, w, h, { turn = 0, glow = 1 } = {}) { const q = this.on(p, x, y, z); this.w.pictures.put(this.slot, cell, q.x, q.y, q.z, p.ry + turn, w * (p.k ?? 1), h * (p.k ?? 1), glow); }

  /** A strip of ground along the road from out0 to out1, `dy` above the road's own height there (or at y). uv in metres. */
  strip(a, b, side, out0, out1, dy, col, kind = S.CONCRETE, { step = 10, y = null, ao = 1, dy1 = dy } = {}) {
    const { c } = this, n = Math.max(1, Math.round((b - a) / step)), W = c.road, q = (s, o, e) => { const v = c.local(s, side * (W.wallAt(s, side) + o), e); if (y !== null) v[1] = y + e; return v; }, o = { uv: null, ao };
    for (let i = 0; i < n; i++) {
      const s = a + ((b - a) * i) / n, e = a + ((b - a) * (i + 1)) / n, A = q(s, out0, dy), B = q(e, out0, dy), D = q(s, out1, dy1), E = q(e, out1, dy1);
      if (side > 0) this.land.quad(A, D, E, B, col, kind, { ...o, uv: [out0, s, out1, e] }); else this.land.quad(A, B, E, D, col, kind, { ...o, uv: [s, out0, e, out1] });
    }
  }
  /** The upright face of a kerb or a low wall beside such a strip, seen from the road. */
  kerb(a, b, side, out, dy0, dy1, col, kind = S.CONCRETE, step = 10) {
    const { c } = this, n = Math.max(1, Math.round((b - a) / step)), W = c.road, q = (s, e) => c.local(s, side * (W.wallAt(s, side) + out), e);
    for (let i = 0; i < n; i++) { const s = a + ((b - a) * i) / n, e = a + ((b - a) * (i + 1)) / n; if (side > 0) this.land.quad(q(e, dy0), q(s, dy0), q(s, dy1), q(e, dy1), col, kind); else this.land.quad(q(s, dy0), q(e, dy0), q(e, dy1), q(s, dy1), col, kind); }
  }
  /** A flat patch lying straight across the land: centre (s, out), w along the road, l away from it. */
  pad(s, side, out, w, l, dy, col, kind = S.ASPHALT, { turn = 0, y = null, ao = 1 } = {}) {
    const { c } = this, p = c.spot(s, side, out, {}); p.y = (y ?? Math.max(p.y, this.floor)) + dy; p.ry = p.h + side * Math.PI / 2 + turn; p.k = 1; this.flat(p, 0, 0, w, l, 0, col, kind, ao); return p;
  }
  /** The same relative to something standing at p: middle (x, z), w by l, y above its foot. */
  flat(p, x, z, w, l, y, col, kind = S.ASPHALT, ao = 1) {
    const { c } = this, v = (a, b) => { const q = this.on(p, x + a * w / 2, y, z + b * l / 2, _q); return [q.x - c.base.x, q.y, q.z - c.base.z]; };
    this.land.quad(v(-1, 1), v(1, 1), v(1, -1), v(-1, -1), col, kind, { ao, uv: [x - w / 2, -z - l / 2, x + w / 2, -z + l / 2] });
  }
  /** A block of made ground: flat top at height y, sides down to `drop` below. */
  plot(s, side, out, w, l, y, col, kind = S.GRASS, { bank = shade(col, 0.8), bankKind = kind, run = 3, drop = 3.4 } = {}) {
    const { c } = this, p = c.spot(s, side, out, {}); p.y = y; p.ry = p.h + side * Math.PI / 2; p.k = 1;
    const v = (a, b, e, Y) => { const q = this.on(p, a * (w / 2 + e), 0, b * (l / 2 + e), _q); return [q.x - c.base.x, Y, q.z - c.base.z]; }, K = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
    this.flat(p, 0, 0, w, l, 0, col, kind);
    K.forEach(([a, b], i) => { const [e, f] = K[(i + 1) % 4]; this.land.quad(v(a, b, run, y - drop), v(e, f, run, y - drop), v(e, f, 0, y), v(a, b, 0, y), bank, bankKind); });
    return p;
  }
  /** A wire hanging between two points of the world. */
  wire(a, b, sag = 0.6, r = 0.018, col = 0x17181b, n = 6) {
    if (!this.w.x.hi) n = 3;
    const { c, land } = this, d = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.z - a.z) / d * r, uz = -(b.x - a.x) / d * r, K = [[1, -0.6], [-1, -0.6], [0, 1]]; let P = null;
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = a.x + (b.x - a.x) * u - c.base.x, y = a.y + (b.y - a.y) * u - sag * 4 * u * (1 - u), z = a.z + (b.z - a.z) * u - c.base.z, Q = K.map(([k, e]) => [x + ux * k, y + e * r, z + uz * k]);
      if (P) for (let k = 0; k < 3; k++) land.quad(P[k], P[(k + 1) % 3], Q[(k + 1) % 3], Q[k], col, S.RUBBER);
      P = Q;
    }
  }
  /** A point of light, only seen at night. blink: 0 steady, or flashes a second. wander: metres it drifts about. */
  dot(s, side, out, dy, hex, size = 1, blink = 0, wander = 0) { const p = this.c.spot(s, side, out, this.p); this.glint(p.x, p.y + dy, p.z, hex, size, blink, wander); }
  glint(x, y, z, hex, size = 1, blink = 0, wander = 0) { _c.set(hex); this.dots.push(x, y, z, Math.sqrt(_c.r), Math.sqrt(_c.g), Math.sqrt(_c.b), size, blink, wander); }
}
const _q = {};

const _M = new THREE.Matrix4(), _P = new THREE.Vector3(), _Q = new THREE.Quaternion(), _S = new THREE.Vector3(), _Y = new THREE.Vector3(0, 1, 0);
/** Signs, menus and murals: every picture on the walls of every chunk, one draw call. A cell is [u0, v0, u1, v1] in the atlas. */
export class Pictures {
  constructor(x, map, per = 90) {
    this.x = x; this.per = per; this.used = new Int32Array(SLOTS); this.at = new Float32Array(per * SLOTS * 16); this.cell = new Float32Array(per * SLOTS * 4); this.light = new Float32Array(per * SLOTS); this.dirty = true;
    const g = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), n = per * SLOTS; this.aCell = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.aGlow = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('aCell', this.aCell); g.setAttribute('aGlow', this.aGlow);
    const mat = x.mat(new THREE.MeshLambertMaterial({ map }));
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = 'attribute vec4 aCell; attribute float aGlow; varying float vGlow;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = mix(aCell.xy, aCell.zw, uv); vGlow = aGlow;');
      sh.fragmentShader = 'varying float vGlow; uniform vec4 uHour;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vGlow * mix(0.06, 1.0, uHour.z);');
      sh.uniforms.uHour = light.uHour;
    };
    mat.customProgramCacheKey = () => 'west-pictures';
    this.m = new THREE.InstancedMesh(g, mat, n); this.m.frustumCulled = false; this.m.count = 0; this.m.userData.noShadow = true; x.group.add(this.m); x.pools.push(this);
  }
  put(slot, cell, x, y, z, ry, w, h, glow = 1) {
    if (!cell || this.used[slot] >= this.per) return;
    const i = slot * this.per + this.used[slot]++; _M.compose(_P.set(x, y, z), _Q.setFromAxisAngle(_Y, ry), _S.set(w, h, 1)).toArray(this.at, i * 16); this.cell.set(cell, i * 4); this.light[i] = glow; this.dirty = true;
  }
  clear(slot) { if (this.used[slot]) { this.used[slot] = 0; this.dirty = true; } }
  update() {
    if (!this.dirty) return; this.dirty = false; let n = 0; const M = this.m.instanceMatrix.array, C = this.aCell.array, G = this.aGlow.array;
    for (let s = 0; s < SLOTS; s++) for (let j = 0; j < this.used[s]; j++, n++) { const i = s * this.per + j; for (let k = 0; k < 16; k++) M[n * 16 + k] = this.at[i * 16 + k]; for (let k = 0; k < 4; k++) C[n * 4 + k] = this.cell[i * 4 + k]; G[n] = this.light[i]; }
    this.m.count = n; this.m.visible = n > 0; for (const [a, k] of [[this.m.instanceMatrix, 16], [this.aCell, 4], [this.aGlow, 1]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * k); a.needsUpdate = true; }
  }
  dispose() { this.m.removeFromParent(); this.m.geometry.dispose(); this.m.dispose(); }
}

/** Lamps, runway lights and fireflies of every chunk: soft round points, one draw call, nothing by day. */
export class Points {
  constructor(x, mat, per = 170) {
    this.per = per; this.x = x; const n = per * SLOTS, g = new THREE.BufferGeometry(); this.a = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 3)]; ['position', 'color', 'aDot'].forEach((k, i) => g.setAttribute(k, new THREE.BufferAttribute(this.a[i], 3))); g.setDrawRange(0, 0);
    this.lists = Array.from({ length: SLOTS }, () => null); this.m = new THREE.Points(g, mat); this.m.frustumCulled = false; x.group.add(this.m); x.pools.push(this);
  }
  /** Nine numbers a light: x y z, the roots of r g b, size, flashes a second, metres it wanders. */
  put(slot, list) { this.lists[slot] = list.length ? list : null; this.dirty = true; }
  clear(slot) { if (this.lists[slot]) { this.lists[slot] = null; this.dirty = true; } }
  update() {
    this.m.visible = light.uHour.value.z > 0.02; if (!this.dirty || !this.m.visible) return; this.dirty = false; let n = 0; const most = this.per * SLOTS;
    for (const L of this.lists) if (L) for (let i = 0; i + 8 < L.length && n < most; i += 9, n++) for (let j = 0; j < 3; j++) { this.a[0][n * 3 + j] = L[i + j]; this.a[1][n * 3 + j] = L[i + 3 + j]; this.a[2][n * 3 + j] = L[i + 6 + j]; }
    const g = this.m.geometry; g.setDrawRange(0, n); for (const k of ['position', 'color', 'aDot']) { const a = g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * 3); a.needsUpdate = true; }
  }
  dispose() { this.m.removeFromParent(); this.m.geometry.dispose(); }
}
