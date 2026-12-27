// Modelling and batching for the western districts (west.js).
//
// Every model is a small list of coloured triangles (`Forge` -> `Proto`). A chunk copies the ones it needs into three
// merged meshes, so a whole street of different buildings costs one or two draw calls:
//   all   shells and big shapes, seen from anywhere
//   near  detail, only drawn within DETAIL metres
//   far   simpler stand-ins for what `near` holds, drawn when it isn't
// One material does it all. The alpha byte of a vertex colour says what the surface is made of (see the kinds below),
// and the texture is one atlas of signs, murals and windows (west-atlas.js). Colours are stored as square roots, which
// keeps dark shades smooth in eight bits.
import * as THREE from 'three';
import { coastAt } from '../land.js';
import { rng, smooth } from '../util.js';
import { CELLS } from './west-atlas.js';

// ---------------------------------------------------------------- what a surface is made of
export const MATTE = 255; // paint, plaster, leaves
export const RIBS = 225; // roof tiles, corrugated iron, boards: ribs along v, one each 0.3 m of u (uv in metres)
export const FLOOR = 195; // paving from the atlas; the vertex colour is the light that falls on it at night
export const FLOOD = 165; // painted and lit by hidden lamps after dark
export const GLASS = 135; // windows from the atlas; red = which rooms are lit at night, green = how warm
export const BOX = 105; // light boxes and neon signs from the atlas
export const LAMP = 60; // pale by day, bright at night
export const NEON = 0; // tubes that always glow

const DETAIL = 340;
const _c = new THREE.Color(), hexes = new Map();
/** A hex colour as three bytes of square-rooted linear light. */
export function bytes(hex) {
  let v = hexes.get(hex);
  if (!v) { _c.setHex(hex); hexes.set(hex, (v = [_c.r, _c.g, _c.b].map((x) => Math.round(Math.sqrt(x) * 255)))); }
  return v;
}
/** Mix two colours. */
export const blend = (a, b, t) => _c.setHex(a).lerp(new THREE.Color(b), t).getHex();
export const shadeOf = (a, k) => _c.setHex(a).multiplyScalar(k).getHex();

// ---------------------------------------------------------------- building a model

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const WHITE = CELLS.white;

/**
 * x is along the front, y up, +z towards the viewer. Faces wind anticlockwise as seen from outside.
 * `kind` and `slot` apply to whatever is added next. slot 1, 2, 3: takes the copy's colour A, B, C; 7: its sign.
 */
let LOW = false;
/** Models made from here on are the plain ones for the lower settings: fewer sides, no small trims. */
export const plain = (on) => { LOW = on; };
const FINE = 0.32; // parts thinner than this many metres are only drawn on the blocks close by
const sides = (n, r) => (LOW ? Math.max(3, Math.round(n * (r > 2 ? 0.75 : r > 0.5 ? 0.62 : 0.5))) : n);
const middle = (a, b, c) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), c));

export class Forge {
  /** Make one part, `th` metres thick. Parts made inside it belong to it. */
  part(th, fn) { if (this.in) return fn(), this; const a = this.i.length, v = this.size; this.in = true; fn(); this.in = false; if (this.i.length > a) this.parts.push({ a, b: this.i.length, v, w: this.size, th: this.kind <= 60 ? Math.max(th, 0.08) * 4 : th }); return this; } // lights carry further than their size
  constructor() { this.parts = []; this.in = false; this.p = []; this.n = []; this.c = []; this.u = []; this.t = []; this.i = []; this.kind = MATTE; this.slot = 0; this.roof = null; this.r = rng(4177); }
  get size() { return this.t.length; }
  /** Is this the plain version? Then a model may leave things out. */
  get low() { return LOW; }
  /** Run fn with another kind and slot. */
  as(kind, slot, fn) { const k = this.kind, s = this.slot; this.kind = kind; this.slot = slot; fn(); this.kind = k; this.slot = s; return this; }
  vert(p, n, col, u, v) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(col[0], col[1], col[2], this.kind); this.u.push(u, v); this.t.push(this.slot); }
  /** Run fn, then move what it made: turn by ry, scale, and shift. */
  at(x, y, z, ry, fn, k = 1, rx = 0, rz = 0) {
    const a = this.size, q = this.parts.length; fn(this); if (k !== 1) for (let i = q; i < this.parts.length; i++) this.parts[i].th *= k;
    const M = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(k, k, k)), v = new THREE.Vector3(), N = new THREE.Matrix3().getNormalMatrix(M);
    for (let i = a; i < this.size; i++) {
      v.fromArray(this.p, i * 3).applyMatrix4(M).toArray(this.p, i * 3);
      v.fromArray(this.n, i * 3).applyMatrix3(N).normalize().toArray(this.n, i * 3);
    }
    return this;
  }
  /** Four corners, anticlockwise from bottom left. uv: an atlas cell [u0, v0, u1, v1], or metres [w, h] for RIBS. */
  quad(a, b, c, d, hex, uv = null, cols = null) {
    if (!this.in) return this.part(Math.min(Math.max(Math.hypot(...sub(b, a)), Math.hypot(...sub(c, d))), Math.max(Math.hypot(...sub(d, a)), Math.hypot(...sub(c, b)))), () => this.quad(a, b, c, d, hex, uv, cols));
    const n = unit(cross(sub(b, a), sub(d, a))), col = typeof hex === 'number' ? bytes(hex) : hex, k = this.size;
    let U = uv || WHITE;
    if (this.kind === RIBS) { const w = uv ? uv[0] : Math.hypot(...sub(b, a)), h = uv ? uv[1] : Math.hypot(...sub(d, a)); U = [0, 0, w / 64, h / 64]; }
    this.vert(a, n, cols ? cols[0] : col, U[0], U[1]); this.vert(b, n, cols ? cols[1] : col, U[2], U[1]); this.vert(c, n, cols ? cols[2] : col, U[2], U[3]); this.vert(d, n, cols ? cols[3] : col, U[0], U[3]);
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
    return this;
  }
  /** The same seen from both sides. */
  sheet(a, b, c, d, hex, uv = null) { this.quad(a, b, c, d, hex, uv); return this.quad(b, a, d, c, hex, uv ? [uv[2], uv[1], uv[0], uv[3]] : null); }
  tri(a, b, c, hex, both = false) {
    if (!this.in) return this.part(Math.hypot(...cross(sub(b, a), sub(c, a))) / Math.max(Math.hypot(...sub(b, a)), Math.hypot(...sub(c, a)), Math.hypot(...sub(c, b)), 0.001), () => this.tri(a, b, c, hex, both));
    const n = unit(cross(sub(b, a), sub(c, a))), col = bytes(hex), k = this.size;
    for (const v of [a, b, c]) this.vert(v, n, col, (WHITE[0] + WHITE[2]) / 2, (WHITE[1] + WHITE[3]) / 2);
    this.i.push(k, k + 1, k + 2);
    if (both) this.tri(a, c, b, hex);
    return this;
  }
  /** A box standing on y. faces: which to draw, out of f(ront) k(back) l r t b. */
  box(x, y, z, w, h, d, hex, faces = 'fklrt', top = null) {
    if (!this.in) { const th = middle(w, h, d); if (LOW && th < 0.17 && Math.max(w, h, d) < 2.2 && this.kind > 105) return this; return this.part(th, () => this.box(x, y, z, w, h, d, hex, faces, top)); }
    const a = x - w / 2, b = x + w / 2, e = y + h, f = z + d / 2, g = z - d / 2, v = this.kind === RIBS;
    const thin = LOW && middle(w, h, d) > 0.1; // a board: its edges are not worth drawing
    for (const q of faces) {
      if (thin && (q === 'f' || q === 'k' ? Math.min(w, h) : q === 'l' || q === 'r' ? Math.min(d, h) : Math.min(w, d)) < 0.1) continue;
      if (q === 'f') this.quad([a, y, f], [b, y, f], [b, e, f], [a, e, f], hex, v && [w, h]);
      else if (q === 'k') this.quad([b, y, g], [a, y, g], [a, e, g], [b, e, g], hex, v && [w, h]);
      else if (q === 'r') this.quad([b, y, f], [b, y, g], [b, e, g], [b, e, f], hex, v && [d, h]);
      else if (q === 'l') this.quad([a, y, g], [a, y, f], [a, e, f], [a, e, g], hex, v && [d, h]);
      else if (q === 't') this.quad([a, e, f], [b, e, f], [b, e, g], [a, e, g], top ?? hex, v && [w, d]);
      else this.quad([a, y, g], [b, y, g], [b, y, f], [a, y, f], hex, v && [w, d]);
    }
    return this;
  }
  /** An upright picture from the atlas, centred on x, standing on y, facing +z (turned by ry). */
  panel(x, y, z, w, h, cell, hex = 0xffffff, ry = 0) {
    const c = Math.cos(ry) * w / 2, s = Math.sin(ry) * w / 2;
    return this.quad([x - c, y, z + s], [x + c, y, z - s], [x + c, y + h, z - s], [x - c, y + h, z + s], hex, typeof cell === 'string' ? CELLS[cell] : cell);
  }
  /** A cylinder or cone from r0 at y to r1 at y + h. */
  cyl(x, y, z, r0, r1, h, hex, n = 8, caps = true) {
    if (!this.in) return this.part(2 * Math.max(r0, r1), () => this.cyl(x, y, z, r0, r1, h, hex, sides(n, Math.max(r0, r1)), caps));
    const col = bytes(hex), k = this.size, m = (r0 - r1) / h, l = Math.hypot(1, m);
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), N = [c / l, m / l, s / l]; this.vert([x + c * r0, y, z + s * r0], N, col, WHITE[0], WHITE[1]); this.vert([x + c * r1, y + h, z + s * r1], N, col, WHITE[0], WHITE[1]); }
    for (let i = 0; i < n; i++) { const a = k + i * 2; this.i.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    if (caps && r1 > 0.01) this.disc(x, y + h, z, r1, hex, n);
    return this;
  }
  disc(x, y, z, r, hex, n = 8, rz = r) {
    if (!this.in) return this.part(2 * Math.min(r, rz), () => this.disc(x, y, z, r, hex, sides(n, r), rz));
    const col = bytes(hex), k = this.size;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; this.vert([x + Math.cos(a) * r, y, z + Math.sin(a) * rz], [0, 1, 0], col, WHITE[0], WHITE[1]); }
    for (let i = 1; i + 1 < n; i++) this.i.push(k, k + i + 1, k + i);
    return this;
  }
  /** A soft lump: rx, ry, rz radii. under: how dark its lower half is painted. */
  ball(x, y, z, rx, ry, rz, hex, n = 8, m = 5, under = 1, rough = 0) {
    if (!this.in) return this.part(2 * middle(rx, ry, rz), () => this.ball(x, y, z, rx, ry, rz, hex, Math.max(4, sides(n, rx)), LOW ? Math.max(rx > 0.5 ? 3 : 2, Math.round(m * 0.6)) : m, under, rough));
    const col = bytes(hex), k = this.size;
    for (let j = 0; j <= m; j++) {
      const b = (j / m) * Math.PI, sy = -Math.cos(b), sr = Math.sin(b), f = under + (1 - under) * smooth(-0.8, 0.7, sy), C = col.map((v) => v * f);
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2 + j * 0.4, w = rough ? 1 - rough * hashy((i % n) * 7 + j * 31 + (x * 13 | 0)) : 1, c = Math.cos(a) * sr, s = Math.sin(a) * sr;
        this.vert([x + c * rx * w, y + sy * ry * w, z + s * rz * w], unit([c / rx, sy / ry, s / rz]), C, WHITE[0], WHITE[1]);
      }
    }
    const w = n + 1;
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = k + j * w + i, b = a + w; if (j > 0) this.i.push(a, b, a + 1); if (j < m - 1) this.i.push(a + 1, b, b + 1); }
    return this;
  }
  /** A round bar along a path of points. */
  tube(path, r, hex, n = 5, r1 = r) {
    if (!this.in) return this.part(2 * Math.max(r, r1), () => this.tube(path, r, hex, LOW ? (r > 0.15 ? Math.min(n, 5) : 3) : n, r1));
    const col = bytes(hex), k = this.size, last = path.length - 1;
    path.forEach((p, i) => {
      const d = unit(sub(path[Math.min(last, i + 1)], path[Math.max(0, i - 1)])), up = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], a = unit(cross(up, d)), b = cross(d, a), q = r + (r1 - r) * (i / last);
      for (let j = 0; j <= n; j++) { const t = (j / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), N = [a[0] * c + b[0] * s, a[1] * c + b[1] * s, a[2] * c + b[2] * s]; this.vert([p[0] + N[0] * q, p[1] + N[1] * q, p[2] + N[2] * q], N, col, WHITE[0], WHITE[1]); }
    });
    const w = n + 1;
    for (let i = 0; i < last; i++) for (let j = 0; j < n; j++) { const a = k + i * w + j; this.i.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
    return this;
  }
  /** Skin over rings of points (each ring the same length, wound anticlockwise seen from the end). color: hex or (ring, i) => hex. */
  loft(rings, color, closed = true) {
    if (!this.in) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const r of rings) for (const p of r) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } return this.part(middle(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), () => this.loft(rings, color, closed)); }
    const m = rings[0].length, L = rings.length, k = this.size;
    for (let j = 0; j < L; j++) for (let i = 0; i < m; i++) {
      const a = rings[j][(i + 1) % m], b = rings[j][(i + m - 1) % m], c = rings[Math.min(L - 1, j + 1)][i], d = rings[Math.max(0, j - 1)][i];
      const e = closed ? sub(a, b) : sub(rings[j][Math.min(m - 1, i + 1)], rings[j][Math.max(0, i - 1)]);
      let n = cross(e, sub(c, d)); if (Math.hypot(...n) < 1e-9) n = [0, 0, j ? 1 : -1];
      this.vert(rings[j][i], unit(n), bytes(typeof color === 'function' ? color(j, i) : color), WHITE[0], WHITE[1]);
    }
    for (let j = 0; j + 1 < L; j++) for (let i = 0; i < (closed ? m : m - 1); i++) { const a = k + j * m + i, b = k + j * m + ((i + 1) % m); this.i.push(a, b, a + m, b, b + m, a + m); }
    return this;
  }
  /** A flat outline [[x, y], ...] (anticlockwise) pushed from z0 to z1. edge: colour of its sides. */
  slab(points, z0, z1, hex, edge = hex, back = false) {
    if (!this.in) { const X = points.map((p) => p[0]), Y = points.map((p) => p[1]); return this.part(middle(Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y), Math.abs(z1 - z0)), () => this.slab(points, z0, z1, hex, edge, back)); }
    const V = points.map(([x, y]) => new THREE.Vector2(x, y)), T = THREE.ShapeUtils.triangulateShape(V, []), col = bytes(hex);
    for (const [z, s] of back ? [[z1, 1], [z0, -1]] : [[z1, 1]]) {
      const k = this.size;
      for (const [x, y] of points) this.vert([x, y, z], [0, 0, s], col, WHITE[0], WHITE[1]);
      for (const [a, b, c] of T) { const p = points[a], q = points[b], r = points[c], turn = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); if ((turn > 0) === (s > 0)) this.i.push(k + a, k + b, k + c); else this.i.push(k + a, k + c, k + b); }
    }
    if (edge !== null) points.forEach(([x, y], i) => { const [u, v] = points[(i + 1) % points.length]; this.quad([x, y, z1], [x, y, z0], [u, v, z0], [u, v, z1], edge); });
    return this;
  }
  /** A gable roof: ridge along x, eaves at y. wall: colour of the end triangles (null = none). Tiles take slot `roof` if set. */
  gable(x, y, z, w, h, d, hex, wall = null, over = 0.5) {
    const a = x - w / 2 - over, b = x + w / 2 + over, e = h / (d / 2), f = z + d / 2 + over, g = z - d / 2 - over, y0 = y - over * e, s = Math.hypot(d / 2 + over, h + over * e);
    this.as(RIBS, this.roof ?? this.slot, () => { this.quad([a, y0, f], [b, y0, f], [b, y + h, z], [a, y + h, z], hex, [w, s]); this.quad([b, y0, g], [a, y0, g], [a, y + h, z], [b, y + h, z], hex, [w, s]); });
    this.quad([a, y0, g], [b, y0, g], [b, y0, f], [a, y0, f], shadeOf(typeof hex === 'number' ? hex : 0x888888, 0.35));
    if (wall !== null) { const p = z + d / 2, q = z - d / 2; this.tri([x + w / 2, y, p], [x + w / 2, y, q], [x + w / 2, y + h, z], wall); this.tri([x - w / 2, y, q], [x - w / 2, y, p], [x - w / 2, y + h, z], wall); }
    return this;
  }
  /** A hipped roof. */
  hip(x, y, z, w, h, d, hex, over = 0.5) {
    const a = x - w / 2 - over, b = x + w / 2 + over, f = z + d / 2 + over, g = z - d / 2 - over, m = Math.min(w, d) / 2 + over, i = w >= d ? m : (w / 2 + over), j = w >= d ? (d / 2 + over) : m, s = Math.hypot(m, h);
    const p = [a + i, y + h, f - j], q = [b - i, y + h, f - j], r = [b - i, y + h, g + j], t = [a + i, y + h, g + j];
    this.as(RIBS, this.roof ?? this.slot, () => { this.quad([a, y, f], [b, y, f], q, p, hex, [w, s]); this.quad([b, y, g], [a, y, g], t, r, hex, [w, s]); this.quad([b, y, f], [b, y, g], r, q, hex, [d, s]); this.quad([a, y, g], [a, y, f], p, t, hex, [d, s]); });
    this.quad([a, y, g], [b, y, g], [b, y, f], [a, y, f], shadeOf(hex, 0.35));
    return this;
  }
  /** A window or glazed wall: cells from the atlas repeated nx by ny, each its own room. */
  glass(x, y, z, w, h, cell = 'win', nx = 1, ny = 1, ry = 0, frame = null) {
    const C = Math.cos(ry), S = Math.sin(ry), put = (a, b) => [x + a * C, y + b, z - a * S], U = CELLS[cell];
    this.as(GLASS, 9, () => { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = -w / 2 + (w * i) / nx, b = a + w / nx, c = (h * j) / ny, d = c + h / ny; this.quad(put(a, c), put(b, c), put(b, d), put(a, d), [this.r() * 255, this.r() * 255, 255], U); } });
    if (frame !== null && LOW) this.at(x, y, z, ry, () => this.quad([-w / 2 - 0.12, -0.12, -0.02], [w / 2 + 0.12, -0.12, -0.02], [w / 2 + 0.12, h + 0.12, -0.02], [-w / 2 - 0.12, h + 0.12, -0.02], frame)); else if (frame !== null) this.at(x, y, z, ry, () => { this.box(0, h, 0.04, w + 0.24, 0.12, 0.16, frame, 'flrtb'); this.box(0, -0.12, 0.06, w + 0.3, 0.12, 0.22, frame, 'flrtb'); });
    return this;
  }
  /** Darken towards the ground, so things sit on it. */
  ground(k = 0.72, height = 1.6) {
    for (let i = 0; i < this.size; i++) { const a = this.c[i * 4 + 3]; if (a === MATTE || a === RIBS || a === FLOOD) { const f = k + (1 - k) * smooth(-0.2, height, this.p[i * 3 + 1]); for (let j = 0; j < 3; j++) this.c[i * 4 + j] *= f; } }
    return this;
  }
  done() {
    const n = this.size, P = { n, pos: new Float32Array(this.p), nor: new Float32Array(this.n), col: new Uint8Array(n * 4), uv: new Uint16Array(n * 2), slot: null, idx: new Uint16Array(this.i), tris: this.i.length / 3 };
    for (let i = 0; i < n * 4; i++) P.col[i] = Math.max(0, Math.min(255, Math.round(this.c[i])));
    for (let i = 0; i < n * 2; i++) P.uv[i] = Math.max(0, Math.min(65535, Math.round(this.u[i] * 65535)));
    if (this.t.some((t) => t)) P.slot = new Uint8Array(this.t);
    // the same in two pieces: what is seen from far away, and what is not
    const fine = this.parts.filter((q) => q.th < FINE), count = fine.reduce((s, q) => s + q.b - q.a, 0);
    P.bulk = count === 0 ? P : count === this.i.length ? null : pieces(P, this.parts.filter((q) => q.th >= FINE)); P.fine = count === 0 ? null : count === this.i.length ? P : pieces(P, fine);
    return P;
  }
}
/** The model made of some of P's parts. */
function pieces(P, list) {
  const n = list.reduce((s, q) => s + q.w - q.v, 0), m = list.reduce((s, q) => s + q.b - q.a, 0), R = { n, pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), col: new Uint8Array(n * 4), uv: new Uint16Array(n * 2), slot: P.slot && new Uint8Array(n), idx: new Uint16Array(m), tris: m / 3 };
  let v = 0, i = 0;
  for (const q of list) {
    R.pos.set(P.pos.subarray(q.v * 3, q.w * 3), v * 3); R.nor.set(P.nor.subarray(q.v * 3, q.w * 3), v * 3); R.col.set(P.col.subarray(q.v * 4, q.w * 4), v * 4); R.uv.set(P.uv.subarray(q.v * 2, q.w * 2), v * 2); if (R.slot) R.slot.set(P.slot.subarray(q.v, q.w), v);
    for (let k = q.a; k < q.b; k++) R.idx[i++] = P.idx[k] - q.v + v; v += q.w - q.v;
  }
  return R;
}
const hashy = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };
/** Make a model: forge((f) => { ... }). */
export const forge = (fn, ...rest) => { const f = new Forge(); fn(f, ...rest); return f.done(); };

// ---------------------------------------------------------------- copying models into a chunk

const NO = [255, 255, 255];
/** A growing batch of triangles. */
export class Mass {
  constructor(n = 60000, m = 120000) { this.alloc(n, m); this.clear(); }
  alloc(n, m) {
    const o = this; this.cap = n; this.icap = m;
    const grow = (T, k, old) => { const a = new T(n * k); if (old) a.set(old); return a; };
    this.pos = grow(Float32Array, 3, o.pos); this.nor = grow(Int8Array, 4, o.nor); this.col = grow(Uint8Array, 4, o.col); this.uv = grow(Uint16Array, 2, o.uv);
    const idx = new Uint32Array(m); if (o.idx) idx.set(o.idx); this.idx = idx;
  }
  clear() { this.n = 0; this.m = 0; this.seed = 1; }
  /** Copy model P to (x, y, z), turned by ry and scaled. A, B, C: colours for its slots. sign: atlas cell for slot 7. */
  add(P, x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, A = NO, B = NO, C = NO, sign = null) {
    if (this.n + P.n > this.cap || this.m + P.idx.length > this.icap) this.alloc(Math.max(this.cap * 2, this.n + P.n), Math.max(this.icap * 2, this.m + P.idx.length));
    const c = Math.cos(ry), s = Math.sin(ry), { pos, nor, col, uv, idx } = this, p = P.pos, N = P.nor, base = this.n, count = P.n;
    for (let i = 0, a = base * 3, b = base * 4, j = 0; i < count; i++, a += 3, b += 4, j += 3) {
      const X = p[j] * sx, Z = p[j + 2] * sz, U = N[j] * 127, W = N[j + 2] * 127;
      pos[a] = x + X * c + Z * s; pos[a + 1] = y + p[j + 1] * sy; pos[a + 2] = z - X * s + Z * c;
      nor[b] = U * c + W * s; nor[b + 1] = N[j + 1] * 127; nor[b + 2] = W * c - U * s;
    }
    col.set(P.col, base * 4); uv.set(P.uv, base * 2);
    if (P.slot) {
      const S = P.slot, seed = (this.seed = (this.seed * 73 + 41) & 255);
      for (let i = 0; i < count; i++) {
        const t = S[i]; if (!t) continue;
        const b = (base + i) * 4;
        if (t < 4) { const T = t === 1 ? A : t === 2 ? B : C; col[b] = (col[b] * T[0]) / 255; col[b + 1] = (col[b + 1] * T[1]) / 255; col[b + 2] = (col[b + 2] * T[2]) / 255; }
        else if (t === 9) col[b] = (col[b] + seed) & 255; // other rooms are lit in every copy
        else if (sign) { const u = (base + i) * 2; uv[u] = (sign[0] + (sign[2] - sign[0]) * (uv[u] / 65535)) * 65535; uv[u + 1] = (sign[1] + (sign[3] - sign[1]) * (uv[u + 1] / 65535)) * 65535; }
      }
    }
    const I = P.idx; for (let i = 0, k = this.m; i < I.length; i++) idx[k + i] = I[i] + base;
    this.n += count; this.m += I.length;
  }
  /** Four corners in chunk space (up-facing strips and the like), with a colour for each. */
  quad(a, b, c, d, cols, kind = MATTE, uv = WHITE) {
    if (this.n + 4 > this.cap || this.m + 6 > this.icap) this.alloc(this.cap * 2, this.icap * 2);
    const n = unit(cross(sub(b, a), sub(d, a))), k = this.n, V = [a, b, c, d], u = [uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]];
    for (let i = 0; i < 4; i++) {
      const v = V[i], q = cols[i] || cols[0], j = k + i;
      this.pos[j * 3] = v[0]; this.pos[j * 3 + 1] = v[1]; this.pos[j * 3 + 2] = v[2];
      this.nor[j * 4] = n[0] * 127; this.nor[j * 4 + 1] = n[1] * 127; this.nor[j * 4 + 2] = n[2] * 127;
      this.col[j * 4] = q[0]; this.col[j * 4 + 1] = q[1]; this.col[j * 4 + 2] = q[2]; this.col[j * 4 + 3] = kind;
      this.uv[j * 2] = u[i * 2] * 65535; this.uv[j * 2 + 1] = u[i * 2 + 1] * 65535;
    }
    const I = this.idx, m = this.m; I[m] = k; I[m + 1] = k + 1; I[m + 2] = k + 2; I[m + 3] = k; I[m + 4] = k + 2; I[m + 5] = k + 3;
    this.n += 4; this.m += 6;
  }
  geometry() {
    const g = new THREE.BufferGeometry(), n = this.n;
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor.slice(0, n * 4), 4, true));
    g.setAttribute('color', new THREE.BufferAttribute(this.col.slice(0, n * 4), 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv.slice(0, n * 2), 2, true));
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(this.idx.subarray(0, this.m)) : this.idx.slice(0, this.m), 1));
    g.computeBoundingSphere();
    return g;
  }
}

/** A finished model as ordinary geometry, for something that moves by itself. */
export function solid(P) { const m = new Mass(P.n, P.idx.length); m.add(P, 0, 0, 0); return m.geometry(); }

// ---------------------------------------------------------------- the material

/** One material for every solid thing out west. uniforms: the sky's, so glass mirrors it and lamps know the hour. */
export function westMaterial(sky, map, hi) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map });
  mat.onBeforeCompile = (sh) => {
    const { uNight, uTop, uMid, uGlow } = sky;
    Object.assign(sh.uniforms, { uNight, uTop, uMid, uGlow });
    sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb = color.rgb * color.rgb;\n #ifdef USE_INSTANCING_COLOR\n vColor.rgb *= instanceColor.rgb;\n #endif');
    sh.fragmentShader = 'uniform float uNight; uniform vec3 uTop, uMid, uGlow;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', 'vec4 T = texture2D(map, vMapUv);')
      .replace('#include <color_fragment>', `
        float K = vColor.a; vec3 paint = vColor.rgb;
        if (K > 0.94) diffuseColor.rgb = paint * T.rgb;
        else if (K > 0.82) { // ribs: rounded bars with a lap every 0.42 m, fading out before they shimmer
          vec2 m = vMapUv * 64.0 * vec2(3.4, 2.4), w = fwidth(m);
          float bar = abs(fract(m.x) - 0.5) * 2.0, lap = fract(m.y);
          float a = (1.0 - smoothstep(0.25, 0.9, w.x)), b = (1.0 - smoothstep(0.2, 0.8, w.y));
          diffuseColor.rgb = paint * (1.0 - a * 0.42 * (1.0 - bar) + a * 0.1 * bar) * (1.0 - b * 0.28 * smoothstep(0.75, 1.0, lap));
        }
        else if (K > 0.70) diffuseColor.rgb = T.rgb;
        else if (K > 0.58) diffuseColor.rgb = paint * T.rgb;
        else if (K > 0.47) diffuseColor.rgb = vec3(0.62) * T.b;
        else diffuseColor.rgb = paint * T.rgb;`)
      .replace('#include <opaque_fragment>', `
        if (K > 0.82) outgoingLight += diffuseColor.rgb * 0.07;
        else if (K > 0.70) outgoingLight += T.rgb * paint * uNight * 1.15;
        else if (K > 0.58) outgoingLight += diffuseColor.rgb * (0.07 + uNight * 0.30);
        else if (K > 0.47) { // glass
          vec3 V = normalize(vViewPosition), ray = inverseTransformDirection(reflect(-V, normal), viewMatrix);
          float rim = pow(1.0 - abs(dot(normal, V)), 3.0), room = sqrt(paint.r);
          vec3 sky = mix(mix(uMid, uGlow, exp(-abs(ray.y) * 7.0)), uTop, smoothstep(0.05, 0.6, ray.y));
          float lit = smoothstep(0.62, 0.55, room) * smoothstep(0.25, 0.7, uNight);
          vec3 warm = mix(vec3(1.0, 0.72, 0.38), vec3(0.72, 0.9, 1.0), smoothstep(0.55, 0.9, sqrt(paint.g)));
          vec3 pane = vec3(0.018, 0.028, 0.04) * (1.0 - 0.5 * uNight) + sky * (0.10 + 0.55 * rim) + T.r * vec3(0.10, 0.12, 0.13) * (1.0 - uNight);
          pane = mix(pane, warm * (0.16 + T.r * 1.15), lit);
          outgoingLight = mix(pane, outgoingLight, T.b);
        }
        else if (K > 0.32) { // white boards stay readable, coloured tubes glow
          float hue = max(max(T.r, T.g), T.b) - min(min(T.r, T.g), T.b);
          outgoingLight = outgoingLight * 0.75 + diffuseColor.rgb * mix(0.30, mix(0.62, ${hi ? '1.6' : '1.0'}, smoothstep(0.15, 0.75, hue)), uNight);
        }
        else if (K > 0.12) outgoingLight = outgoingLight * 0.8 + paint * mix(0.25, ${hi ? '2.6' : '1.1'}, uNight);
        else outgoingLight = paint * mix(0.95, ${hi ? '2.3' : '1.1'}, uNight);
        diffuseColor.a = 1.0;
        #include <opaque_fragment>`);
  };
  return mat;
}

// ---------------------------------------------------------------- a chunk being dressed

/** What this road's own stretch may build on, and the batches it fills. */
export class Site {
  constructor(west, c) {
    this.c = c; this.w = west; this.slot = c.slot; this.rnd = c.rnd; this.p = {}; this.floor = -99; // nothing is stood lower than this: a district that lays its own lawn says how high it is
    this.all = west.mass[0]; this.near = west.mass[1]; this.far = west.mass[2]; this.dots = west.dots;
    for (const m of west.mass) { m.clear(); m.seed = (c.i * 37 + 11) & 255; }
    this.dots.length = 0;
    // every other road (and other stretches of this one) close enough to matter, once per chunk: free() on the chunk
    // itself searches the map each time, and a district asks hundreds of times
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
  /** Stand a model `out` metres beyond the kerb, its front to the road. o: { mass, turn, k, dy, y, A, B, C, sign }. */
  put(P, s, side, out, o = {}) {
    const { c, p } = this; c.spot(s, side, out, p);
    const x = p.x - c.base.x, y = (o.y ?? Math.max(p.y, this.floor)) + (o.dy || 0), z = p.z - c.base.z, h = p.h + side * Math.PI / 2 + (o.turn || 0), k = o.k ?? 1, ky = o.ky ?? k, kz = o.kz ?? k;
    if (o.mass) o.mass.add(P, x, y, z, h, k, ky, kz, o.A, o.B, o.C, o.sign);
    else { if (P.bulk) this.all.add(P.bulk, x, y, z, h, k, ky, kz, o.A, o.B, o.C, o.sign); if (P.fine) this.near.add(P.fine, x, y, z, h, k, ky, kz, o.A, o.B, o.C, o.sign); } // small parts are only drawn close by
    return p;
  }
  /** A strip of ground along the road from out0 to out1, `dy` above the road's own height there (or at y). cell: paving. */
  strip(a, b, side, out0, out1, dy, col, kind = MATTE, cell = null, step = 8, y = null, mass = this.all) {
    const { c } = this, n = Math.max(1, Math.round((b - a) / step)), W = c.road, q = (s, o) => { const v = c.local(s, side * (W.wallAt(s, side) + o), dy); if (y !== null) v[1] = y; return v; };
    const C = Array.isArray(col[0]) ? col : [col], [p0, p1] = [C[0], C[1] || C[0]];
    for (let i = 0; i < n; i++) {
      const s = a + ((b - a) * i) / n, e = a + ((b - a) * (i + 1)) / n, A = q(s, out0), B = q(e, out0), D = q(s, out1), E = q(e, out1);
      if (side > 0) mass.quad(A, D, E, B, [p0, p1, p1, p0], kind, cell || WHITE); else mass.quad(A, B, E, D, [p0, p0, p1, p1], kind, cell || WHITE);
    }
  }
  /** A flat patch that lies straight across the land: centre (s, out), w along the road, l away from it. */
  pad(s, side, out, w, l, dy, col, kind = MATTE, cell = null, turn = 0, y = null, mass = this.all) {
    const { c, p } = this; c.spot(s, side, out, p);
    const h = p.h + side * Math.PI / 2 + turn, X = Math.cos(h), Z = -Math.sin(h), U = Math.sin(h), V = Math.cos(h), x = p.x - c.base.x, z = p.z - c.base.z, Y = (y ?? Math.max(p.y, this.floor)) + dy;
    const v = (a, b) => [x + X * a * w / 2 + U * b * l / 2, Y, z + Z * a * w / 2 + V * b * l / 2];
    mass.quad(v(-1, 1), v(1, 1), v(1, -1), v(-1, -1), Array.isArray(col[0]) ? col : [col], kind, cell || WHITE);
  }
  /** Made ground: a flat top w along the road by l away from it at height y, with banks running down into the marsh. */
  plot(s, side, out, w, l, y, col, bank = null, run = 3, drop = 3.4) {
    const { c, p } = this; c.spot(s, side, out, p);
    const h = p.h + side * Math.PI / 2, X = Math.cos(h), Z = -Math.sin(h), U = Math.sin(h), V = Math.cos(h), x = p.x - c.base.x, z = p.z - c.base.z;
    const v = (a, b, e, Y) => [x + X * a * (w / 2 + e) + U * b * (l / 2 + e), Y, z + Z * a * (w / 2 + e) + V * b * (l / 2 + e)], K = [[-1, 1], [1, 1], [1, -1], [-1, -1]], C = [bank || col.map((q) => q * 0.72)];
    this.all.quad(...K.map(([a, b]) => v(a, b, 0, y)), [col], MATTE, WHITE);
    K.forEach(([a, b], i) => { const [e, f] = K[(i + 1) % 4]; this.all.quad(v(a, b, run, y - drop), v(e, f, run, y - drop), v(e, f, 0, y), v(a, b, 0, y), C, MATTE, WHITE); });
  }
  /** Soft shadow on the ground: half width w away from the road, half length l along it. */
  contact(s, side, out, w, l) { this.w.x.contact(this.c, s, side, out, w, l); }
  /** A point of light, only seen at night. blink: 0 steady, or flashes a second. wander: metres it drifts about. */
  dot(s, side, out, dy, hex, size = 1, blink = 0, wander = 0) {
    const { c, p } = this; c.spot(s, side, out, p); const v = bytes(hex);
    this.dots.push(p.x - c.base.x, p.y + dy, p.z - c.base.z, v[0] / 255, v[1] / 255, v[2] / 255, size, blink, wander);
  }
}
export { DETAIL };
