// Miami Beach is built, not instanced: every hotel is different, so each 160 m stretch is written into one mesh by a Mason.
// One material draws all of it. The alpha byte of a vertex's colour says what the surface is: a window tile (0-31), a word from
// the sign atlas, neon, water, gloss or plain paint. A second colour is the light that falls on it after dark (neon washes).
import * as THREE from 'three';
import { rng } from '../util.js';

export const PAINT = 255, NEON = 254, SIGN = 253, WATER = 252, GLOSS = 251, LAMP = 250;
// window tiles: one bay wide, one floor high
export const W = { deco: 0, ribbon: 1, tall: 2, block: 3, port: 4, french: 5, curtain: 6, condo: 7, shop: 8, park: 9, lines: 10, arch: 11, motel: 12, lobby: 13, blank: 14, breeze: 15 };
const TILE = 256, LAYERS = 16;

/** On instanced people this colour becomes a skin tone, a different one for each. White takes the instance colour. */
export const SKIN = 0x010203;

const shines = (kind) => kind === NEON || kind === LAMP;
let COARSE = 1;
/** Fewer sides on everything round: 1 is full detail. Set once, before anything is built. */
export const coarse = (k) => { COARSE = k; };
/** Light at the foot of a royal palm: pink, amber, cyan or violet, the same for a whole block. */
export const UPLIGHT = 0xff4fb1;
/**
 * Writes boxes, rings, slabs, neon and signs into typed arrays, in a local frame: x across, y up, z towards the street.
 * twin: a second mason that takes the fine work (ledges, shrubs, rails, thin trims), for a mesh that is only drawn close by.
 */
export class Mason {
  twin = null;
  mute = false; // true: leave out whatever comes
  constructor(max) {
    this.max = max;
    this.P = new Float32Array(max * 3); this.N = new Int8Array(max * 4); this.C = new Uint8Array(max * 4); this.G = new Uint8Array(max * 4); this.U = new Float32Array(max * 2); this.I = new Uint32Array(max * 2);
    this.begin(0, 0);
  }
  begin(bx, bz) { this.n = this.k = 0; this.bx = bx; this.bz = bz; this.frame(bx, 0, bz, 0); return this; }
  /** Put the local origin at a world point, with local +z turned to angle a. */
  frame(x, y, z, a = 0, s = 1) { this.ox = x - this.bx; this.oy = y; this.oz = z - this.bz; this.ca = Math.cos(a) * s; this.sa = Math.sin(a) * s; this.na = Math.cos(a); this.nb = Math.sin(a); this.sc = s; this.a = a; return this; }

  v(x, y, z, nx, ny, nz, c, ao, kind, u, w, g, gk) {
    const i = this.n++, { P, N, C, G, U } = this, a = i * 3, b = i * 4;
    P[a] = this.ox + x * this.ca + z * this.sa; P[a + 1] = this.oy + y * this.sc; P[a + 2] = this.oz - x * this.sa + z * this.ca;
    N[b] = 127 * (nx * this.na + nz * this.nb); N[b + 1] = 127 * ny; N[b + 2] = 127 * (-nx * this.nb + nz * this.na);
    const r = (c >> 16) * ao, e = ((c >> 8) & 255) * ao, f = (c & 255) * ao;
    C[b] = r > 255 ? 255 : r; C[b + 1] = e > 255 ? 255 : e; C[b + 2] = f > 255 ? 255 : f; C[b + 3] = kind;
    G[b] = (g >> 16) * gk; G[b + 1] = ((g >> 8) & 255) * gk; G[b + 2] = (g & 255) * gk; G[b + 3] = g === UPLIGHT ? 255 : 0;
    U[i * 2] = u; U[i * 2 + 1] = w;
  }
  room(n) { return !this.mute && this.n + n < this.max; }
  /** Do one job on the twin instead, at this mason's place. */
  pass(job, args) {
    const d = this.twin; if (d.mute) return;
    const { ox, oy, oz, ca, sa, na, nb, sc, a } = d;
    d.ox = this.ox; d.oy = this.oy; d.oz = this.oz; d.ca = this.ca; d.sa = this.sa; d.na = this.na; d.nb = this.nb; d.sc = this.sc; d.a = this.a;
    d[job](...args);
    d.ox = ox; d.oy = oy; d.oz = oz; d.ca = ca; d.sa = sa; d.na = na; d.nb = nb; d.sc = sc; d.a = a;
  }
  /** Join the last four vertices, given counter-clockwise from outside. */
  face() { const n = this.n - 4, { I } = this; let k = this.k; I[k++] = n; I[k++] = n + 1; I[k++] = n + 2; I[k++] = n; I[k++] = n + 2; I[k++] = n + 3; this.k = k; }

  /** A flat four-sided face. o: kind, ao0/ao1 (first pair, second pair), g (night light), g0/g1 (how much of it), uv [u0, v0, u1, v1]. */
  quad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, c, o = NONE) {
    if (!this.room(4)) return;
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const kind = o.kind ?? PAINT, a0 = o.ao0 ?? 1, a1 = o.ao1 ?? 1, g = o.g ?? 0, g0 = o.g0 ?? 0, g1 = o.g1 ?? 0, uv = o.uv || UV0;
    this.v(ax, ay, az, nx, ny, nz, c, a0, kind, uv[0], uv[1], g, g0); this.v(bx, by, bz, nx, ny, nz, c, a0, kind, uv[2], uv[1], g, g0);
    this.v(cx, cy, cz, nx, ny, nz, c, a1, kind, uv[2], uv[3], g, g1); this.v(dx, dy, dz, nx, ny, nz, c, a1, kind, uv[0], uv[3], g, g1);
    this.face();
  }
  /** A box standing on y. skip: faces left out, any of f(ront) b(ack) l(eft) r(ight) t(op) u(nderneath). */
  box(x, y, z, w, h, d, c, o = NONE, skip = 'u') {
    if (this.twin && (w < 0.4) + (h < 0.4) + (d < 0.4) > 1 && !shines(o.kind)) return this.pass('box', arguments);
    const a = x - w / 2, b = x + w / 2, k = z - d / 2, l = z + d / 2, t = y + h;
    if (!skip.includes('f')) this.quad(a, y, l, b, y, l, b, t, l, a, t, l, c, o);
    if (!skip.includes('b')) this.quad(b, y, k, a, y, k, a, t, k, b, t, k, c, o);
    if (!skip.includes('r')) this.quad(b, y, l, b, y, k, b, t, k, b, t, l, c, o);
    if (!skip.includes('l')) this.quad(a, y, k, a, y, l, a, t, l, a, t, k, c, o);
    const top = o.top ?? c;
    if (!skip.includes('t')) this.quad(a, t, l, b, t, l, b, t, k, a, t, k, top, o.kind === undefined || o.kind >= LAMP ? (o.g ? { kind: o.kind, g: o.g, g0: o.g1 ?? 0, g1: o.g1 ?? 0 } : o.kind === undefined ? NONE : o) : NONE);
    if (!skip.includes('u')) this.quad(a, y, k, b, y, k, b, y, l, a, y, l, c, UNDER);
  }
  /** Neon tube or lamp: a thin box, coloured by its own light. */
  neon(x, y, z, w, h, d, c, skip = 'bu') { this.box(x, y, z, w, h, d, c, LIT, skip); }
  /** Upright cylinder or cone from y, n sides. */
  tube(x, y, z, r, h, c, n = 8, top = r, o = NONE, cap = true) {
    if (this.twin && r < 0.2 && !shines(o.kind)) return this.pass('tube', arguments);
    n = Math.max(4, Math.round(n * COARSE)); if (!this.room(n * 5 + 4)) return;
    const kind = o.kind ?? PAINT, a0 = o.ao0 ?? 1, a1 = o.ao1 ?? 1, g = o.g ?? 0, slope = (r - top) / Math.max(h, 0.01), q = Math.hypot(1, slope);
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2, s = Math.sin(a), e = Math.cos(a), u = (i / n) * (o.bays ?? 0) + (o.u ?? 0);
      this.v(x + s * r, y, z + e * r, s / q, slope / q, e / q, c, a0, kind, u, o.v0 ?? 0, g, o.g0 ?? 0); this.v(x + s * top, y + h, z + e * top, s / q, slope / q, e / q, c, a1, kind, u, o.v1 ?? 0, g, o.g1 ?? 0);
      if (i) { const m = this.n - 4, { I } = this; I[this.k++] = m; I[this.k++] = m + 2; I[this.k++] = m + 3; I[this.k++] = m; I[this.k++] = m + 3; I[this.k++] = m + 1; }
    }
    if (cap && top > 0.02) this.disc(x, y + h, z, top, o.top ?? c, n, o.kind === NEON || o.kind === LAMP ? o.kind : PAINT);
  }
  disc(x, y, z, r, c, n = 8, kind = PAINT, g = 0, gk = 0, rz = r) {
    const m = this.n;
    this.v(x, y, z, 0, 1, 0, c, 1, kind, x, z, g, gk);
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, s = Math.sin(a) * r, e = Math.cos(a) * rz; this.v(x + s, y, z + e, 0, 1, 0, c, 1, kind, x + s, z + e, g, gk); if (i) { this.I[this.k++] = m; this.I[this.k++] = m + i; this.I[this.k++] = m + i + 1; } }
  }
  /** A squashed ball: bushes, canopies, domes. Darker underneath. */
  ball(x, y, z, rx, ry, rz, c, n = 6, m = 4, o = NONE, from = -1) {
    if (this.twin && rx < 2.5 && !shines(o.kind)) return this.pass('ball', arguments);
    if (this.twin && rx < 0.6) { n = COARSE < 1 ? 4 : 6; m = COARSE < 1 ? 2 : 4; } else { n = Math.max(5, Math.round(n * COARSE)); m = Math.max(3, Math.round(m * COARSE)); } if (!this.room((n + 1) * (m + 1))) return;
    const at = this.n, kind = o.kind ?? PAINT;
    for (let j = 0; j <= m; j++) {
      const t = from + ((1 - from) * j) / m, y1 = Math.sin((t * Math.PI) / 2), r = Math.cos((t * Math.PI) / 2);
      for (let i = 0; i <= n; i++) { const a = ((i + (j % 2) * 0.5) / n) * Math.PI * 2, s = Math.sin(a) * r, e = Math.cos(a) * r; this.v(x + s * rx, y + y1 * ry, z + e * rz, s, y1, e, c, kind === PAINT ? 0.68 + 0.38 * (y1 * 0.5 + 0.5) : 1, kind, 0, 0, o.g ?? 0, (o.g0 ?? 0) * (1 - (y1 + 1) / 2)); }
    }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const p = at + j * (n + 1) + i, q = p + n + 1, { I } = this; if (j || from > -1) { I[this.k++] = p; I[this.k++] = p + 1; I[this.k++] = q + 1; } if (j < m - 1) { I[this.k++] = p; I[this.k++] = q + 1; I[this.k++] = q; } else { I[this.k++] = p; I[this.k++] = p + 1; I[this.k++] = q; } }
  }
  /** A square bar from a to b (rails, cables, leaning legs). */
  bar(ax, ay, az, bx, by, bz, r, c, o = NONE) {
    if (this.twin && r < 0.12 && !shines(o.kind)) return this.pass('bar', arguments);
    const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz) || 1, flat = Math.hypot(dx, dz);
    // two directions across the bar
    const px = flat > 1e-4 ? -dz / flat : 1, pz = flat > 1e-4 ? dx / flat : 0, qx = (dy * pz) / l, qy = (dz * px - dx * pz) / l, qz = (-dy * px) / l;
    const e = [[px, 0, pz], [qx, qy, qz], [-px, 0, -pz], [-qx, -qy, -qz]];
    for (let i = 0; i < 4; i++) {
      const [x0, y0, z0] = e[i], [x1, y1, z1] = e[(i + 1) % 4], k = r * 0.72;
      this.quad(ax + (x1 + x0) * k, ay + (y1 + y0) * k, az + (z1 + z0) * k, ax + (x1 - x0) * k, ay + (y1 - y0) * k, az + (z1 - z0) * k, bx + (x1 - x0) * k, by + (y1 - y0) * k, bz + (z1 - z0) * k, bx + (x1 + x0) * k, by + (y1 + y0) * k, bz + (z1 + z0) * k, c, o);
    }
  }
  /** A word from the sign atlas on a flat panel facing +z (or turned by `turn` quarter turns). bg is the wall behind the letters. */
  sign(x, y, z, w, h, rect, bg, turn = 0) {
    const o = { kind: SIGN, uv: rect };
    if (turn === 0) this.quad(x - w / 2, y, z, x + w / 2, y, z, x + w / 2, y + h, z, x - w / 2, y + h, z, bg, o);
    else if (turn === 1) this.quad(x, y, z + w / 2, x, y, z - w / 2, x, y + h, z - w / 2, x, y + h, z + w / 2, bg, o);
    else if (turn === 2) this.quad(x + w / 2, y, z, x - w / 2, y, z, x - w / 2, y + h, z, x + w / 2, y + h, z, bg, o);
    else this.quad(x, y, z - w / 2, x, y, z + w / 2, x, y + h, z + w / 2, x, y + h, z - w / 2, bg, o);
  }

  /** A smooth skin through rows of points ([x, y, z], the same number in each): car bodies, hulls. Rows run away from the viewer's left. */
  loft(rows, c, o = NONE) {
    if (this.twin) return this.pass('loft', arguments);
    const n = rows[0].length, m = rows.length, at = this.n, kind = o.kind ?? PAINT, g = o.g ?? 0;
    if (!this.room(n * m)) return;
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
      const p = rows[i][j], a = rows[Math.max(0, i - 1)][j], b = rows[Math.min(m - 1, i + 1)][j], e = rows[i][Math.max(0, j - 1)], f = rows[i][Math.min(n - 1, j + 1)];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = f[0] - e[0], vy = f[1] - e[1], vz = f[2] - e[2];
      const nx = vy * uz - vz * uy, ny = vz * ux - vx * uz, nz = vx * uy - vy * ux, l = Math.hypot(nx, ny, nz) || 1;
      this.v(p[0], p[1], p[2], nx / l, ny / l, nz / l, typeof c === 'function' ? c(i, j) : c, 1, kind, 0, 0, g, o.g0 ?? 0);
    }
    for (let i = 0; i + 1 < m; i++) for (let j = 0; j + 1 < n; j++) { const p = at + i * n + j, q = p + n, { I } = this; I[this.k++] = p; I[this.k++] = p + 1; I[this.k++] = q + 1; I[this.k++] = p; I[this.k++] = q + 1; I[this.k++] = q; }
  }
  /** A wheel on an axle along x: tyre, white wall and cap. */
  wheel(x, y, z, r, w, tyre = 0x17171d, cap = 0xe8e8ee, n = 10) {
    if (this.twin) return this.pass('wheel', arguments);
    for (const k of [-1, 1]) for (const [q, c, e] of [[r, tyre, 0], [r * 0.7, 0xf4f0ea, 0.012], [r * 0.5, cap, 0.024]]) {
      const m = this.n; this.v(x + k * (w / 2 + e), y, z, k, 0, 0, c, 1, PAINT, 0, 0, 0, 0);
      for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; this.v(x + k * (w / 2 + e), y + Math.cos(a) * q, z + Math.sin(a) * q * k, k, 0, 0, c, 1, PAINT, 0, 0, 0, 0); if (i) { this.I[this.k++] = m; this.I[this.k++] = m + i + 1; this.I[this.k++] = m + i; } }
    }
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2; this.quad(x - w / 2, y + Math.cos(b) * r, z + Math.sin(b) * r, x + w / 2, y + Math.cos(b) * r, z + Math.sin(b) * r, x + w / 2, y + Math.cos(a) * r, z + Math.sin(a) * r, x - w / 2, y + Math.cos(a) * r, z + Math.sin(a) * r, tyre); }
  }

  // ---- walls that follow an outline made by ring()
  /** A band of wall. layer: a window tile or PAINT; v0-v1 floors. */
  wall(R, y0, y1, c, o = NONE) {
    if (this.twin && y1 - y0 < 0.5 && (o.kind ?? PAINT) === PAINT) return this.pass('wall', arguments);
    const kind = o.kind ?? PAINT, a0 = o.ao0 ?? 1, a1 = o.ao1 ?? 1, g = o.g ?? 0, g0 = o.g0 ?? 0, g1 = o.g1 ?? 0, v0 = o.v0 ?? 0, v1 = o.v1 ?? 1, du = o.u ?? 0, only = o.only;
    for (const e of R) {
      if (only && !only.includes(e.side) || !this.room(4)) continue;
      const k = e.side === 'b' && kind < 32 && o.plain ? W.motel : kind;
      this.v(e.x0, y0, e.z0, e.nx0, 0, e.nz0, c, a0, k, e.u0 + du, v0, g, g0); this.v(e.x1, y0, e.z1, e.nx1, 0, e.nz1, c, a0, k, e.u1 + du, v0, g, g0);
      this.v(e.x1, y1, e.z1, e.nx1, 0, e.nz1, c, a1, k, e.u1 + du, v1, g, g1); this.v(e.x0, y1, e.z0, e.nx0, 0, e.nz0, c, a1, k, e.u0 + du, v1, g, g1);
      this.face();
    }
  }
  /** The level strip between two outlines with the same number of pieces: ledge tops (up) and undersides. */
  ledge(A, B, y, c, up = true, o = NONE) {
    if (this.twin) return this.pass('ledge', arguments);
    const n = up ? 1 : -1, a = o.ao0 ?? 1, g = o.g ?? 0, g0 = o.g0 ?? 0;
    for (let i = 0; i < A.length; i++) {
      const p = A[i], q = B[i];
      if (o.only && !o.only.includes(p.side) || !this.room(4)) continue;
      if (up) { this.v(q.x0, y, q.z0, 0, n, 0, c, a, PAINT, 0, 0, g, g0); this.v(q.x1, y, q.z1, 0, n, 0, c, a, PAINT, 0, 0, g, g0); this.v(p.x1, y, p.z1, 0, n, 0, c, a, PAINT, 0, 0, g, g0); this.v(p.x0, y, p.z0, 0, n, 0, c, a, PAINT, 0, 0, g, g0); }
      else { this.v(p.x0, y, p.z0, 0, n, 0, c, a, PAINT, 0, 0, g, g0); this.v(p.x1, y, p.z1, 0, n, 0, c, a, PAINT, 0, 0, g, g0); this.v(q.x1, y, q.z1, 0, n, 0, c, a, PAINT, 0, 0, g, g0); this.v(q.x0, y, q.z0, 0, n, 0, c, a, PAINT, 0, 0, g, g0); }
      this.face();
    }
  }
  /** Fill an outline: a roof or floor. */
  roof(R, y, c, kind = PAINT, g = 0, gk = 0) {
    if (!this.room(R.length * 2 + 1)) return;
    let mx = 0, mz = 0;
    for (const e of R) { mx += e.x0; mz += e.z0; }
    mx /= R.length; mz /= R.length;
    const m = this.n;
    this.v(mx, y, mz, 0, 1, 0, c, 1, kind, mx, mz, g, gk);
    for (const e of R) { const i = this.n; this.v(e.x0, y, e.z0, 0, 1, 0, c, 1, kind, e.x0, e.z0, g, gk); this.v(e.x1, y, e.z1, 0, 1, 0, c, 1, kind, e.x1, e.z1, g, gk); this.I[this.k++] = m; this.I[this.k++] = i; this.I[this.k++] = i + 1; }
  }

  geometry() {
    const { n, k } = this, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.P.slice(0, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.N.slice(0, n * 4), 4, true));
    g.setAttribute('color', new THREE.BufferAttribute(this.C.slice(0, n * 4), 4, true));
    g.setAttribute('aGlow', new THREE.BufferAttribute(this.G.slice(0, n * 4), 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(this.U.slice(0, n * 2), 2));
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(this.I.subarray(0, k)) : this.I.slice(0, k), 1));
    return g;
  }
}
const NONE = {}, UV0 = [0, 0, 1, 1], LIT = { kind: NEON }, UNDER = { ao0: 0.62, ao1: 0.62 };

/**
 * An outline with rounded corners, front edge at z = z1 (default 0), as wall pieces going round: front, right, back, left.
 * r: radius or [front right, back right, back left, front left]. bay: metres per window bay.
 */
export function ring(w, d, r = 0, { x = 0, z = 0, bay = 3, u = 0, steps = 5, lip = 0 } = {}) {
  steps = Math.max(2, Math.round(steps * COARSE)); const R = Array.isArray(r) ? r : [r, r, r, r], out = [], a = x - w / 2, b = x + w / 2, f = z, k = z - d;
  let at = u;
  const side = (x0, z0, x1, z1, nx, nz, name) => {
    const L = Math.hypot(x1 - x0, z1 - z0);
    if (L < 0.02) return;
    const n = Math.max(1, Math.round(L / bay));
    if (lip && L > lip * 1.6 && (name === 'r' || name === 'l')) { // the part of a side wall you can see from the street
      const q = Math.max(1, Math.round((n * lip) / L)), t = q / n, front = name === 'r', m = front ? t : 1 - t, xm = x0 + (x1 - x0) * m, zm = z0 + (z1 - z0) * m;
      out.push({ x0, z0, x1: xm, z1: zm, nx0: nx, nz0: nz, nx1: nx, nz1: nz, u0: at, u1: at + (front ? q : n - q), side: front ? name : 'h' });
      out.push({ x0: xm, z0: zm, x1, z1, nx0: nx, nz0: nz, nx1: nx, nz1: nz, u0: at + (front ? q : n - q), u1: at + n, side: front ? 'h' : name });
    } else out.push({ x0, z0, x1, z1, nx0: nx, nz0: nz, nx1: nx, nz1: nz, u0: at, u1: at + n, side: name });
    at += n;
  };
  const arc = (cx, cz, q, from, name) => {
    if (q < 0.05) return;
    const n = q < 1 ? 2 : steps, bays = Math.max(1, Math.round((q * Math.PI) / 2 / bay));
    for (let i = 0; i < n; i++) {
      const p = from - (i / n) * Math.PI / 2, s = from - ((i + 1) / n) * Math.PI / 2, c0 = Math.cos(p), s0 = Math.sin(p), c1 = Math.cos(s), s1 = Math.sin(s);
      out.push({ x0: cx + c0 * q, z0: cz + s0 * q, x1: cx + c1 * q, z1: cz + s1 * q, nx0: c0, nz0: s0, nx1: c1, nz1: s1, u0: at + (bays * i) / n, u1: at + (bays * (i + 1)) / n, side: name });
    }
    at += bays;
  };
  side(a + R[3], f, b - R[0], f, 0, 1, 'f'); arc(b - R[0], f - R[0], R[0], Math.PI / 2, 'c');
  side(b, f - R[0], b, k + R[1], 1, 0, 'r'); arc(b - R[1], k + R[1], R[1], 0, 'k');
  side(b - R[1], k, a + R[2], k, 0, -1, 'b'); arc(a + R[2], k + R[2], R[2], -Math.PI / 2, 'k');
  side(a, k + R[2], a, f - R[3], -1, 0, 'l'); arc(a + R[3], f - R[3], R[3], Math.PI, 'c');
  return out;
}

// ---------------------------------------------------------------- the material

/** ctx: the Scenery. words: texture from signAtlas(). */
export function beachMaterial(ctx) {
  const tiles = facadeTiles(), signs = signAtlas(ctx.hi);
  ctx.texs.push(tiles, signs);
  const mat = ctx.mat(new THREE.MeshLambertMaterial({ vertexColors: true })), uT = { value: 0 };
  mat.leaf = ctx.mat(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); // fronds and canvas, seen from both sides
  mat.uT = uT;
  mat.onBeforeCompile = mat.leaf.onBeforeCompile = (sh) => {
    const { uNight, uMid, uGlow, uTop, uSun, uSunDir, uSunCol } = ctx.w.skyMat.uniforms;
    Object.assign(sh.uniforms, { uNight, uMid, uGlow, uTop, uSun, uSunDir, uSunCol, uT, uTiles: { value: tiles }, uSigns: { value: signs }, uHot: { value: ctx.hi ? 1 : 0 } });
    sh.vertexShader = 'attribute vec4 aGlow; varying vec3 vWash; varying vec2 vF; varying vec3 vAt;\n' + sh.vertexShader
      .replace('#include <color_vertex>', 'vec3 paint = pow(color.rgb, vec3(2.2)), byte = color.rgb * 255.0;\n#ifdef USE_INSTANCING_COLOR\n if (min(color.r, min(color.g, color.b)) > 0.985) paint *= instanceColor.rgb;\n#endif\n#ifdef USE_INSTANCING\n if (byte.b < 3.5 && byte.b > 2.5 && byte.r < 1.5) { float who = fract(sin(dot(floor(instanceMatrix[3].xz * 4.0), vec2(12.99, 78.23))) * 437.5); paint = mix(vec3(0.80, 0.47, 0.30), vec3(0.17, 0.075, 0.04), who * who); }\n#endif\n vColor = vec4(paint, color.a);\n vWash = aGlow.rgb * aGlow.rgb;\n#ifdef USE_INSTANCING\n if (aGlow.w > 0.5) { float lot = fract(sin(floor((instanceMatrix[3].x + instanceMatrix[3].z) / 90.0) * 12.7) * 437.5); vWash = aGlow.r * aGlow.r * (lot < 0.34 ? vec3(1.0, 0.11, 0.42) : lot < 0.58 ? vec3(1.0, 0.40, 0.10) : lot < 0.80 ? vec3(0.06, 0.60, 0.85) : vec3(0.52, 0.17, 1.0)); }\n#endif\n vF = uv;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n vec4 at4 = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n at4 = instanceMatrix * at4;\n#endif\n vAt = (modelMatrix * at4).xyz;');
    sh.fragmentShader = `uniform float uNight, uSun, uT, uHot; uniform vec3 uMid, uGlow, uTop, uSunDir, uSunCol; uniform sampler2DArray uTiles; uniform sampler2D uSigns;
      varying vec3 vWash; varying vec2 vF; varying vec3 vAt;
      float cell(vec2 p){ p = fract(p * vec2(0.1371, 0.2193)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x * 43.7); }
      ` + sh.fragmentShader
      .replace('#include <color_fragment>', `
        float kind = floor(vColor.a * 255.0 + 0.5), glass = 0.0; vec3 room = vec3(0.0), own = vec3(0.0); float mask = 0.0;
        diffuseColor = vec4(vColor.rgb, 1.0);
        vec2 dx = dFdx(vF), dy = dFdy(vF);
        if (kind < 32.0) {
          vec2 q = floor(vF), f = vF - q; float h = cell(q + kind * 7.0), k = cell(q.yx + 3.7), flip = h > 0.5 && kind != 9.0 ? -1.0 : 1.0;
          vec4 t = textureGrad(uTiles, vec3(flip > 0.0 ? f.x : 1.0 - f.x, 1.0 - f.y, kind), dx * vec2(flip, -1.0), dy * vec2(flip, -1.0));
          vec3 a = t.rgb * t.rgb; glass = t.a;
          diffuseColor.rgb *= mix(a, vec3(1.0), glass);
          bool open = kind == 8.0 || kind == 13.0 || kind == 9.0;
          float on = open ? 1.0 : step(0.47, k) * (0.45 + 0.55 * fract(k * 13.7));
          vec3 warm = h < 0.55 ? vec3(1.0, 0.62, 0.30) : h < 0.78 ? vec3(1.0, 0.80, 0.55) : h < 0.86 ? vec3(0.42, 0.75, 1.0) : h < 0.92 ? vec3(1.0, 0.36, 0.62) : vec3(1.0, 0.70, 0.40);
          if (kind == 9.0) warm = vec3(0.75, 0.9, 0.8);
          room = a * mix(vec3(0.16, 0.19, 0.24) + (open ? warm * 0.42 : vec3(0.0)), warm * on * 1.12 + vec3(0.012, 0.018, 0.04), uNight);
        } else if (kind == 253.0) {
          vec4 t = textureGrad(uSigns, vF, dx, dy); mask = t.a; own = t.rgb * mix(0.94, 1.0 + 0.85 * uHot, uNight);
        } else if (kind == 254.0) {
          float lum = dot(vColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          mask = 1.0; own = vColor.rgb * mix(0.98, uHot > 0.5 ? 1.45 / max(0.30, lum + 0.12) : 1.15, uNight);
        } else if (kind == 250.0) {
          mask = 1.0; own = vColor.rgb * mix(0.9, 1.0 + 0.7 * uHot, uNight);
        } else if (kind == 252.0) {
          vec2 p = vAt.xz; float w = sin(p.x * 1.7 + uT * 1.6 + 1.4 * sin(p.y * 1.3 - uT)) * sin(p.y * 1.9 - uT * 1.3 + 1.2 * sin(p.x * 1.1 + uT * 0.7));
          diffuseColor.rgb = vColor.rgb * (0.9 + 0.35 * smoothstep(0.35, 0.95, abs(w)));
          own = vColor.rgb * uNight * (0.75 + 0.5 * smoothstep(0.3, 0.95, abs(w)));
        }`)
      .replace('#include <opaque_fragment>', `
        vec3 V = normalize(vViewPosition); vec3 wn = inverseTransformDirection(normal, viewMatrix);
        // light bounced off pale streets and sand: the shaded side of a pastel wall is never dull
        outgoingLight += diffuseColor.rgb * mix(vec3(0.36, 0.325, 0.31) * (0.42 + 0.58 * uSun), vec3(0.020, 0.018, 0.045), uNight) * (1.0 - 0.45 * max(0.0, dot(wn, uSunDir)));
        outgoingLight += diffuseColor.rgb * vWash * uNight * 1.7;
        if (glass > 0.003 || kind == 251.0 || kind == 252.0) {
          vec3 ray = inverseTransformDirection(reflect(-V, normal), viewMatrix);
          float rim = pow(1.0 - abs(dot(normal, V)), 3.0), band = exp(-abs(ray.y - 0.05) * 5.0);
          vec3 sky = mix(mix(uMid, uTop, smoothstep(0.1, 0.7, ray.y)), uGlow, band * 0.8);
          float sun = uSun * pow(max(0.0, dot(ray, uSunDir)), 160.0);
          if (kind == 251.0) outgoingLight = outgoingLight * (0.92 - 0.3 * rim) + sky * (0.10 + 0.62 * rim) + sun * uSunCol * 0.7;
          else if (kind == 252.0) outgoingLight = outgoingLight * 0.85 + own + sky * (0.05 + 0.5 * rim);
          else outgoingLight = mix(outgoingLight, room + sky * (0.24 + 0.6 * rim) * mix(1.0, 0.5, uNight) + sun * uSunCol * 0.6, glass);
        }
        if (mask > 0.0) outgoingLight = mix(outgoingLight, own, mask);
        #include <opaque_fragment>`);
  };
  return mat;
}

// ---------------------------------------------------------------- window tiles

/** Sixteen wall tiles in an array texture. rgb: the wall (white takes the paint) or what is behind the glass; alpha: glass. */
function facadeTiles() {
  const T = TILE, c = document.createElement('canvas'); c.width = T * 2; c.height = T;
  const x = c.getContext('2d', { willReadFrequently: true }), data = new Uint8Array(T * T * 4 * LAYERS), r = rng(4242);
  const box = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a * T, b * T, w * T, h * T); };
  const grey = (v) => { const g = Math.round(v * 255); return `rgb(${g},${g},${g})`; };
  /** A pane with a room behind it: curtains, furniture, a lamp. */
  const pane = (a, b, w, h, { frame = 0.035, curtain = 0.5, tint = null, solid = false } = {}) => {
    box(a - frame, b - frame, w + frame * 2, h + frame * 2, grey(0.94)); // frame
    box(a - frame, b - frame - 0.02, w + frame * 2, 0.02, grey(0.55)); // shadow of the lintel
    box(a - frame * 1.4, b + h + frame, w + frame * 2.8, 0.028, grey(1)); box(a - frame, b + h + frame + 0.028, w + frame * 2, 0.02, grey(0.66)); // sill
    glass(a, b, w, h);
    const g = x.createLinearGradient(0, b * T, 0, (b + h) * T); g.addColorStop(0, grey(0.86)); g.addColorStop(0.35, grey(1)); g.addColorStop(1, grey(0.52));
    x.fillStyle = tint || g; x.fillRect(a * T, b * T, w * T, h * T);
    if (solid) return;
    x.save(); x.beginPath(); x.rect(a * T, b * T, w * T, h * T); x.clip();
    for (let i = 0; i < 2; i++) box(a + r() * w * 0.8, b + h * (0.70 + r() * 0.16), 0.06 + r() * 0.12, h * 0.4, grey(0.26 + r() * 0.12)); // furniture
    box(a + w * (0.3 + r() * 0.4), b + h * 0.5, 0.05, 0.06, grey(1)); // lamp
    const n = Math.round((w * curtain) / 0.03);
    for (let i = 0; i < n; i++) { const v = grey(0.62 + 0.3 * (i % 2)); box(i % 2 ? a + (i >> 1) * 0.026 : a + w - 0.026 - (i >> 1) * 0.026, b, 0.027, h, v); }
    x.restore();
  };
  const glass = (a, b, w, h, v = 1) => { x.fillStyle = grey(v); x.fillRect((1 + a) * T, b * T, w * T, h * T); };
  const bar = (a, b, w, h, v = 0.95) => { box(a, b, w, h, grey(v)); x.fillStyle = '#000'; x.fillRect((1 + a) * T, b * T, w * T, h * T); };
  const paint = [
    () => { pane(0.13, 0.27, 0.74, 0.5); bar(0.36, 0.27, 0.02, 0.5); bar(0.62, 0.27, 0.02, 0.5); bar(0.13, 0.42, 0.74, 0.014); },
    () => { pane(0, 0.27, 1, 0.46, { frame: 0.03, curtain: 0.4 }); bar(0, 0.27, 0.028, 0.46); bar(0.49, 0.27, 0.022, 0.46); bar(0, 0.4, 1, 0.012); },
    () => { for (const a of [0.14, 0.58]) { pane(a, 0.15, 0.28, 0.68, { curtain: 0.35 }); bar(a + 0.13, 0.15, 0.018, 0.68); bar(a, 0.37, 0.28, 0.014); bar(a, 0.6, 0.28, 0.014); } },
    () => { pane(0.08, 0.27, 0.5, 0.5); bar(0.32, 0.27, 0.02, 0.5); glass(0.7, 0, 0.2, 1, 0.8); box(0.7, 0, 0.2, 1, grey(0.7)); for (let j = 0; j < 14; j++) for (let i = 0; i < 3; i++) box(0.704 + i * 0.066, j / 14 + 0.006, 0.058, 0.058, grey(0.86 + r() * 0.14)); },
    () => { x.save(); for (const [q, v] of [[0.27, 0.6], [0.262, 0.96], [0.215, 0.7]]) { x.fillStyle = grey(v); x.beginPath(); x.arc(0.5 * T, (0.5 - (v === 0.6 ? 0.012 : 0)) * T, q * T, 0, 7); x.fill(); } x.fillStyle = '#fff'; x.beginPath(); x.arc(1.5 * T, 0.5 * T, 0.2 * T, 0, 7); x.fill(); x.restore(); bar(0.3, 0.49, 0.4, 0.02); bar(0.49, 0.3, 0.02, 0.4); },
    () => { for (const a of [0.1, 0.74]) { box(a, 0.13, 0.16, 0.85, grey(0.5)); for (let i = 0; i < 26; i++) box(a + 0.014, 0.15 + i * 0.031, 0.132, 0.016, grey(0.64)); } pane(0.3, 0.14, 0.4, 0.85, { curtain: 0.45, frame: 0.03 }); bar(0.49, 0.14, 0.02, 0.85); bar(0.3, 0.36, 0.4, 0.014); bar(0.3, 0.72, 0.4, 0.014); },
    () => { pane(0, 0, 1, 0.8, { frame: 0, curtain: 0.3 }); bar(0, 0, 0.024, 1, 0.75); bar(0.5, 0, 0.012, 1, 0.75); box(0, 0.8, 1, 0.2, grey(0.42)); glass(0.024, 0.8, 0.976, 0.2, 0.6); bar(0, 0.79, 1, 0.018, 0.8); },
    () => { pane(0.02, 0.1, 0.96, 0.9, { frame: 0.02, curtain: 0.42 }); for (const a of [0.02, 0.34, 0.66]) bar(a, 0.1, 0.022, 0.9, 0.85); bar(0, 0, 1, 0.09, 1); box(0, 0.085, 1, 0.03, grey(0.6)); },
    () => { pane(0.05, 0.2, 0.9, 0.7, { curtain: 0, tint: grey(0.86) }); for (let i = 0; i < 5; i++) { const a = 0.12 + i * 0.16, q = 0.3 + r() * 0.3; box(a, 0.9 - q, 0.09, q, ['#ff9ec2', '#7fe0e8', '#ffe08a', '#c8a5ff', '#ffffff'][i]); box(a + 0.02, 0.86 - q - 0.03, 0.05, 0.06, grey(0.4)); } bar(0.49, 0.2, 0.02, 0.7); box(0.02, 0.05, 0.96, 0.1, grey(0.75)); },
    () => { box(0, 0.24, 1, 0.5, grey(0.2)); glass(0, 0.24, 1, 0.5); box(0, 0.24, 1, 0.06, grey(0.85)); box(0, 0.3, 1, 0.42, grey(0.34)); for (const a of [0.1, 0.58]) { x.fillStyle = ['#8c4a55', '#3f6f86'][a < 0.5 ? 0 : 1]; x.beginPath(); x.roundRect(a * T, 0.55 * T, 0.34 * T, 0.2 * T, 14); x.roundRect((a + 0.07) * T, 0.46 * T, 0.2 * T, 0.12 * T, 12); x.fill(); } box(0, 0.74, 1, 0.03, grey(0.98)); box(0, 0.98, 1, 0.02, grey(0.7)); },
    () => { for (const b of [0.3, 0.42, 0.54]) { box(0, b, 1, 0.022, grey(0.62)); box(0, b + 0.022, 1, 0.012, grey(1)); } },
    () => { const arch = (o, q, col) => { x.fillStyle = col; x.beginPath(); x.arc((o + 0.5) * T, 0.4 * T, q * T, Math.PI, 0); x.lineTo((o + 0.5 + q) * T, 0.9 * T); x.lineTo((o + 0.5 - q) * T, 0.9 * T); x.fill(); }; arch(0, 0.33, grey(0.72)); arch(0, 0.31, grey(1)); arch(0, 0.25, grey(0.8)); arch(1, 0.25, '#fff'); box(0.25, 0.66, 0.5, 0.24, grey(0.45)); bar(0.49, 0.15, 0.02, 0.75); bar(0.25, 0.4, 0.5, 0.016); bar(0.25, 0.64, 0.5, 0.016); box(0.16, 0.9, 0.68, 0.03, grey(1)); },
    () => { box(0.08, 0.14, 0.26, 0.86, grey(0.5)); box(0.1, 0.16, 0.22, 0.84, grey(0.72)); box(0.28, 0.58, 0.025, 0.03, grey(1)); pane(0.46, 0.2, 0.44, 0.42, { curtain: 0.7 }); for (let i = 0; i < 9; i++) bar(0.46, 0.2 + i * 0.047, 0.44, 0.008, 0.9); box(0.55, 0.74, 0.27, 0.14, grey(0.8)); for (let i = 0; i < 6; i++) box(0.57, 0.755 + i * 0.019, 0.23, 0.008, grey(0.45)); box(0.4, 0.06, 0.03, 0.05, grey(1)); },
    () => { pane(0.02, 0.06, 0.96, 0.94, { frame: 0.02, curtain: 0, tint: grey(0.8) }); box(0.02, 0.06, 0.96, 0.1, grey(1)); box(0.1, 0.62, 0.3, 0.38, grey(0.4)); box(0.6, 0.35, 0.24, 0.65, grey(0.55)); box(0.18, 0.4, 0.06, 0.12, grey(1)); box(0.7, 0.22, 0.04, 0.1, grey(1)); for (const a of [0, 0.32, 0.5, 0.68]) bar(a, 0.06, 0.02, 0.94, 0.9); bar(0, 0.24, 1, 0.02, 0.9); },
    () => { for (let i = 0; i < 9; i++) box(r(), r() * 0.3, 0.012, 0.5 * r() + 0.2, 'rgba(90,80,90,0.10)'); },
    () => { box(0, 0, 1, 1, grey(0.88)); x.save(); for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5, b = (j + 0.5) / 5; x.fillStyle = grey(0.62); x.beginPath(); x.arc(a * T, b * T, 0.083 * T, 0, 7); x.fill(); x.fillStyle = grey(0.7); x.beginPath(); x.arc((1 + a) * T, b * T, 0.07 * T, 0, 7); x.fill(); x.fillStyle = grey(1); x.fillRect((a - 0.009) * T, (b - 0.08) * T, 0.018 * T, 0.16 * T); } x.restore(); },
  ];
  for (let l = 0; l < LAYERS; l++) {
    x.fillStyle = '#fff'; x.fillRect(0, 0, T, T); x.fillStyle = '#000'; x.fillRect(T, 0, T, T);
    x.save(); x.beginPath(); x.rect(0, 0, T * 2, T); x.clip(); paint[l](); x.restore();
    const { data: d } = x.getImageData(0, 0, T * 2, T), at = l * T * T * 4;
    for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const p = (j * T * 2 + i) * 4, q = at + (j * T + i) * 4; data[q] = d[p]; data[q + 1] = d[p + 1]; data[q + 2] = d[p + 2]; data[q + 3] = d[p + T * 4]; }
  }
  const t = new THREE.DataArrayTexture(data, T, T, LAYERS);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------- signs

const PINK = '#ff4fa8', CYAN = '#35e6ff', VIOLET = '#b98cff', ORANGE = '#ff9a3c', MINT = '#6dffb8', GOLD = '#ffd75e', RED = '#ff5a5a', WHITE = '#fff6e8';
const SERIF = "Georgia, 'Times New Roman', serif", GEO = "Futura, 'Century Gothic', 'Trebuchet MS', sans-serif", SLAB = "Rockwell, 'Courier New', serif", SCRIPT = "'Brush Script MT', 'Snell Roundhand', 'Segoe Script', cursive", FAT = "Impact, 'Arial Black', sans-serif";
/** Neon words standing on end, one letter above the other. All fictional. */
const TALL = [['SOLARA', CYAN], ['CORALINA', PINK], ['FLAMENCO', ORANGE], ['LA PERLA', WHITE], ['MIRADOR', VIOLET], ['PALMETTO', MINT], ['AZURA', CYAN], ['TROPICA', GOLD], ['CALYPSO', PINK], ['PALOMA', ORANGE],
  ['SUNDIAL', GOLD], ['CORSAIR', CYAN], ['OPALINE', VIOLET], ['BAHIA', PINK], ['VESPER', RED], ['HOTEL', PINK], ['CINEMA', GOLD], ['MOTEL', CYAN], ['ZEPHYR', MINT], ['MOONRAY', VIOLET]];
/** Names written across: [word, colour, font, small line]. */
const WIDE = [['Solara', CYAN, SCRIPT], ['CORALINA', PINK, GEO], ['Flamenco', ORANGE, SERIF], ['LA PERLA', WHITE, GEO], ['Mirador', VIOLET, SCRIPT], ['PALMETTO', MINT, SLAB],
  ['AZURA', CYAN, GEO], ['Tropica', GOLD, SCRIPT], ['CALYPSO', PINK, FAT], ['Paloma', ORANGE, SCRIPT], ['SUNDIAL', GOLD, GEO], ['Corsair', CYAN, SERIF],
  ['OPALINE', VIOLET, GEO], ['Bahia Rosa', PINK, SCRIPT], ['VESPER', RED, GEO], ['Casa Luna', WHITE, SERIF], ['NEPTUNA', CYAN, SLAB], ['Zephyr', MINT, SCRIPT],
  ['MOONRAY', VIOLET, FAT], ['CAFÉ', ORANGE, GEO], ['TIKI BAR', MINT, FAT], ['SURF SHOP', CYAN, FAT], ['Gelato', PINK, SCRIPT], ['RECORDS', VIOLET, GEO],
  ['DINER', RED, FAT], ['CIGARS', GOLD, SLAB], ['BIKES', MINT, GEO], ['Boutique', PINK, SERIF], ['PARKING', CYAN, GEO], ['VACANCY', PINK, GEO],
  ['TROPIC', GOLD, FAT], ['OCEAN DR', WHITE, GEO], ['SUNSET MARINA', CYAN, GEO], ['La Fontana', WHITE, SCRIPT], ['SOUTH POINTE', ORANGE, GEO], ['Starfish', CYAN, SCRIPT]];
const AW = 2048, AH = 1024, TW = 100, TH = 440, WW = 340, WH = 86;
const rect = (x, y, w, h) => [x / AW, 1 - (y + h) / AH, (x + w) / AW, 1 - y / AH];
export const TALLS = TALL.map((_, i) => rect(i * TW + 4, 4, TW - 8, TH - 8));
export const WIDES = WIDE.map((_, i) => rect((i % 6) * WW + 4, TH + Math.floor(i / 6) * WH + 4, WW - 8, WH - 8));
export const WIDE_ASPECT = (WW - 8) / (WH - 8), TALL_ASPECT = (TH - 8) / (TW - 8);
export const word = (name) => WIDES[WIDE.findIndex((w) => w[0] === name)];
export const NAMES = 15; // hotels with both a standing and a lying sign, by index
export const inkOf = (i) => parseInt(TALL[i][1].slice(1), 16);
export const BANNER = rect(0, 966, 1300, 54), STRIPES = rect(1310, 968, 40, 48);

function signAtlas(hi) {
  const c = document.createElement('canvas'), k = hi ? 1 : 0.5; c.width = AW * k; c.height = AH * k;
  const x = c.getContext('2d'); x.scale(k, k); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  const glow = (text, px, py, color, max) => {
    x.shadowColor = color; x.shadowBlur = 13 * k; x.fillStyle = color; x.fillText(text, px, py, max);
    x.shadowBlur = 0; x.fillText(text, px, py, max);
    x.fillStyle = 'rgba(255,255,255,0.42)'; x.save(); x.beginPath(); x.rect(px - 400, py - 60, 800, 120); x.clip(); x.fillText(text, px, py - 0.6, max); x.restore();
  };
  TALL.forEach(([t, color], i) => {
    const n = t.length, step = Math.min(74, (TH - 34) / n), top = (TH - step * n) / 2;
    x.font = `900 ${Math.round(step * 0.98)}px ${i % 3 === 1 ? SERIF : GEO}`;
    [...t].forEach((ch, j) => glow(ch, i * TW + TW / 2, top + step * (j + 0.53), color, 72));
  });
  WIDE.forEach(([t, color, font], i) => { x.font = `${font === SCRIPT ? 'italic 700 74' : font === SERIF ? 'italic 900 58' : font === FAT ? '400 60' : '800 52'}px ${font}`; glow(t, (i % 6) * WW + WW / 2, TH + Math.floor(i / 6) * WH + WH / 2 + 2, color, WW - 34); });
  x.font = `900 44px ${GEO}`; x.fillStyle = '#ff2f7d'; x.fillText('★  NEON KEYS RADIO 98.5  ·  ALL NIGHT LONG  ★', 650, 995, 1270);
  x.fillStyle = '#fff'; x.fillRect(1306, 962, 50, 60);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
