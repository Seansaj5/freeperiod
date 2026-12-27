// Modelling tools for the Keys kit: a mesh builder, one material for everything, and instanced stock.
//
// Every model is a single mesh with a single material, so a whole bar with its neon, windows and people is one draw call.
// What a surface is made of sits in the vertices: fx = [glow, tint, kind, w].
//   glow  how much it shines by itself after dark (neon is above 1)      tint  1 takes the colour of the instance
//   kind  one of K below     w  blink period (plain), sign spacing in the atlas (pic, neon), phase (leap, flap)
import * as THREE from 'three';

export const K = { plain: 0, pic: 1, neon: 2, win: 3, board: 4, ribs: 5, foam: 6, pool: 7, thatch: 8, dirt: 9, leaf: 10, leap: 11, flap: 12 };
export const PLAIN = [0, 0, 0, 0], TINT = [0, 1, 0, 0], BOARD = [0, 0, K.board, 0], TBOARD = [0, 1, K.board, 0], TIN = [0, 0, K.ribs, 0], TTIN = [0, 1, K.ribs, 0];
export const WIN = [0, 0, K.win, 0], TWIN = [0, 1, K.win, 0], PIC = [0, 0, K.pic, 0], NEON = [1, 0, K.neon, 0], THATCH = [0, 0, K.thatch, 0], DIRT = [0, 0, K.dirt, 0], LEAF = [0, 0, K.leaf, 0], TLEAF = [0, 1, K.leaf, 0];
export const GLOW = [1, 0, 0, 0], SOFT = [0.2, 0, 0, 0], HOT = [1.5, 0, 0, 0], TGLOW = [1, 1, 0, 0], POOL = [0.55, 0, K.pool, 0], FOAM = [0, 0, K.foam, 0];
export const blink = (period, offset = 0, glow = 1.4) => [glow, 0, 0, period + offset * 0.9];

const S = 15, A = new Float32Array(S * 60000), cols = new Map(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler(0, 0, 0, 'YXZ'), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
const rgb = (hex) => { let c = cols.get(hex); if (!c) { const k = new THREE.Color(hex); cols.set(hex, (c = [k.r, k.g, k.b])); } return c; };

/** Builds one model. y grows up from the ground at 0, and +z is the front. One Build at a time: they share a buffer. */
export class Build {
  constructor(fine = true) { this.fine = fine; this.n = 0; this.M = null; }
  /** Draw fn's parts moved to (x, y, z), turned by ry, then tipped by rx and rz, scaled by k. */
  at(x, y, z, ry, fn, rx = 0, rz = 0, k = 1) {
    const old = this.M, m = new THREE.Matrix4().compose(v1.set(x, y, z), q1.setFromEuler(e1.set(rx, ry, rz)), v2.setScalar(k));
    this.M = old ? m.premultiply(old) : m; fn(this); this.M = old;
    return this;
  }
  vert(x, y, z, nx, ny, nz, c, fx, u, v, k = 1) {
    const i = this.n++ * S;
    if (this.M) {
      const m = this.M.elements, X = x, Y = y, Z = z, a = nx, b = ny, d = nz;
      x = m[0] * X + m[4] * Y + m[8] * Z + m[12]; y = m[1] * X + m[5] * Y + m[9] * Z + m[13]; z = m[2] * X + m[6] * Y + m[10] * Z + m[14];
      nx = m[0] * a + m[4] * b + m[8] * d; ny = m[1] * a + m[5] * b + m[9] * d; nz = m[2] * a + m[6] * b + m[10] * d;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    }
    A[i] = x; A[i + 1] = y; A[i + 2] = z; A[i + 3] = nx; A[i + 4] = ny; A[i + 5] = nz;
    A[i + 6] = c[0] * k; A[i + 7] = c[1] * k; A[i + 8] = c[2] * k;
    A[i + 9] = fx[0]; A[i + 10] = fx[1]; A[i + 11] = fx[2]; A[i + 12] = fx[3]; A[i + 13] = u; A[i + 14] = v;
  }
  /** Corners anticlockwise from the bottom left, seen from the front. uv = [u0, v0, u1, v1]; metres if left out. */
  quad(a, b, c, d, hex, fx = PLAIN, uv = null, top = 1, low = 1) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    if (!nx && !ny && !nz) { nx = 0; ny = 1; nz = 0; }
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const C = rgb(hex), [u0, v0, u1, v1] = uv || [0, 0, Math.hypot(ux, uy, uz), Math.hypot(wx, wy, wz)];
    this.vert(...a, nx, ny, nz, C, fx, u0, v0, low); this.vert(...b, nx, ny, nz, C, fx, u1, v0, low); this.vert(...c, nx, ny, nz, C, fx, u1, v1, top);
    this.vert(...a, nx, ny, nz, C, fx, u0, v0, low); this.vert(...c, nx, ny, nz, C, fx, u1, v1, top); this.vert(...d, nx, ny, nz, C, fx, u0, v1, top);
  }
  tri(a, b, c, hex, fx = PLAIN) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const C = rgb(hex), w = Math.hypot(ux, uy, uz), h = Math.hypot(wx, wy, wz);
    this.vert(...a, nx, ny, nz, C, fx, 0, 0); this.vert(...b, nx, ny, nz, C, fx, w, 0); this.vert(...c, nx, ny, nz, C, fx, w / 2, h);
  }
  /** A box tapering from w x d at the bottom to w2 x d2 at the top. y is its underside. Things on the ground have no bottom face. */
  taper(x, y, z, w, h, d, w2, d2, hex, fx = PLAIN, dx = 0, dz = 0) {
    const a = w / 2, b = d / 2, p = w2 / 2, q = d2 / 2, t = y + h, X = x + dx, Z = z + dz, low = y < 0.2 && !this.M && h > 0.6 ? 0.8 : 1;
    this.quad([x - a, y, z + b], [x + a, y, z + b], [X + p, t, Z + q], [X - p, t, Z + q], hex, fx, null, 1, low);
    this.quad([x + a, y, z - b], [x - a, y, z - b], [X - p, t, Z - q], [X + p, t, Z - q], hex, fx, null, 1, low);
    this.quad([x + a, y, z + b], [x + a, y, z - b], [X + p, t, Z - q], [X + p, t, Z + q], hex, fx, null, 1, low);
    this.quad([x - a, y, z - b], [x - a, y, z + b], [X - p, t, Z + q], [X - p, t, Z - q], hex, fx, null, 1, low);
    if (w2 > 0.01 && d2 > 0.01) this.quad([X - p, t, Z + q], [X + p, t, Z + q], [X + p, t, Z - q], [X - p, t, Z - q], hex, fx[2] === K.board || fx[2] === K.ribs ? [fx[0], fx[1], 0, 0] : fx);
    if (y > 0.4) this.quad([x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b], hex, fx, null, 0.7, 0.7);
  }
  box(x, y, z, w, h, d, hex, fx = PLAIN) { this.taper(x, y, z, w, h, d, w, d, hex, fx); }
  /** A round post, drum or cone. */
  cyl(x, y, z, r, r2, h, hex, fx = PLAIN, n = 8, cap = true) {
    const C = rgb(hex), sl = (r - r2) / h, nl = Math.hypot(1, sl);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28318, b = ((i + 1) / n) * 6.28318, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), u = (i * 6.28318 * r) / n, v = ((i + 1) * 6.28318 * r) / n;
      const P = [[x + ca * r, y, z + sa * r, ca, sa, u, 0], [x + ca * r2, y + h, z + sa * r2, ca, sa, u, h], [x + cb * r2, y + h, z + sb * r2, cb, sb, v, h], [x + cb * r, y, z + sb * r, cb, sb, v, 0]];
      for (const k of r2 > 0.001 ? [0, 1, 2, 0, 2, 3] : [0, 1, 3]) { const [px, py, pz, nx, nz, U, V] = P[k]; this.vert(px, py, pz, nx / nl, sl / nl, nz / nl, C, fx, U, V); }
      if (cap && r2 > 0.001) { this.vert(x, y + h, z, 0, 1, 0, C, fx, 0, 0); this.vert(x + cb * r2, y + h, z + sb * r2, 0, 1, 0, C, fx, 0, 0); this.vert(x + ca * r2, y + h, z + sa * r2, 0, 1, 0, C, fx, 0, 0); }
    }
  }
  /** A rod between two points. */
  rod(a, b, r, hex, fx = PLAIN, n = 4, r2 = r) {
    v1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = v1.length(); v1.divideScalar(l || 1);
    const U = Math.abs(v1.y) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = [v1.y * U[2] - v1.z * U[1], v1.z * U[0] - v1.x * U[2], v1.x * U[1] - v1.y * U[0]], k = Math.hypot(...x); x[0] /= k; x[1] /= k; x[2] /= k;
    const y = [v1.y * x[2] - v1.z * x[1], v1.z * x[0] - v1.x * x[2], v1.x * x[1] - v1.y * x[0]], C = rgb(hex), P = (o, R, t) => { const c = Math.cos(t), s = Math.sin(t), N = [x[0] * c + y[0] * s, x[1] * c + y[1] * s, x[2] * c + y[2] * s]; return [o[0] + N[0] * R, o[1] + N[1] * R, o[2] + N[2] * R, ...N]; };
    for (let i = 0; i < n; i++) { const s = (i / n) * 6.28318, t = ((i + 1) / n) * 6.28318, p = P(a, r, s), q = P(a, r, t), w = P(b, r2, t), e = P(b, r2, s); for (const o of [p, q, w, p, w, e]) this.vert(...o, C, fx, 0, 0); }
  }
  tube(pts, r, hex, fx = PLAIN, n = 4, r2 = r) { for (let i = 1; i < pts.length; i++) this.rod(pts[i - 1], pts[i], r + ((r2 - r) * (i - 1)) / (pts.length - 1), hex, fx, n, r + ((r2 - r) * i) / (pts.length - 1)); }
  /** A ball, squashed or stretched. rough makes foliage of it: lumpy, and lit from above. */
  ball(x, y, z, rx, ry, rz, hex, fx = PLAIN, w = 7, h = 5, rough = 0) {
    const C = rgb(hex), P = []; if (rough) fx = [fx[0], fx[1], fx[2], 1]; // ragged edges
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) {
      const a = ((i % w) / w) * 6.28318, b = (j / h) * Math.PI, s = Math.sin(b), nx = Math.cos(a) * s, ny = Math.cos(b), nz = Math.sin(a) * s, k = rough ? 1 + rough * (Math.sin((i % w) * 12.9 + j * 7.3 + x * 5.1 + z * 3.7) * 0.5) * (j && j < h ? 1 : 0) : 1;
      P.push([x + nx * rx * k, y + ny * ry * k, z + nz * rz * k, nx, ny, nz, i / w, j / h, rough ? 0.62 + 0.38 * (ny * 0.5 + 0.5) + 0.12 * Math.sin(i * 5.3 + j * 3.1) : 1]);
    }
    const put = (p) => this.vert(p[0], p[1], p[2], p[3], p[4], p[5], C, fx, p[6], p[7], p[8]);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = P[j * (w + 1) + i], b = P[j * (w + 1) + i + 1], c = P[(j + 1) * (w + 1) + i], d = P[(j + 1) * (w + 1) + i + 1]; if (j) { put(a); put(b); put(d); } if (j < h - 1) { put(a); put(d); put(c); } }
  }
  bush(x, y, z, r, h, hex, fx = LEAF, w = 6) { this.ball(x, y + h * 0.42, z, r, h * 0.62, r, hex, fx, w, 4, 0.42); }
  /** Two slopes with the ridge along x (or along z with turn). walls: colour of the triangles under it. */
  gable(x, y, z, w, d, h, over, hex, fx, walls = null, wfx = PLAIN, turn = false) {
    this.at(x, y, z, turn ? Math.PI / 2 : 0, () => {
      const a = w / 2 + over, b = d / 2 + over, lo = -over * (h / (d / 2));
      this.quad([-a, lo, b], [a, lo, b], [a, h, 0], [-a, h, 0], hex, fx); this.quad([a, lo, -b], [-a, lo, -b], [-a, h, 0], [a, h, 0], hex, fx);
      if (walls !== null) for (const s of [-1, 1]) this.tri([(s * w) / 2, 0, (s * d) / 2], [(s * w) / 2, 0, (-s * d) / 2], [(s * w) / 2, h, 0], walls, wfx);
      if (this.fine) for (const s of [-1, 1]) for (const e of [-1, 1]) this.quad([s * a, lo - 0.18, e * b], [s * a, h - 0.18, 0], [s * a, h + 0.06, 0], [s * a, lo + 0.06, e * b], 0xfaf5ea);
    });
  }
  /** An upright picture or window: centre x, underside y, facing z turned by ry. uv is an atlas rectangle, or [0, 0, across, up] in windows. */
  panel(x, y, z, w, h, ry, hex, fx, uv) {
    const c = Math.cos(ry) * w / 2, s = -Math.sin(ry) * w / 2;
    this.quad([x - c, y, z - s], [x + c, y, z + s], [x + c, y + h, z + s], [x - c, y + h, z - s], hex, fx, uv);
  }
  /** A flat outline (points anticlockwise from above as [x, z]) at height y. */
  flat(pts, y, hex, fx = PLAIN) {
    const C = rgb(hex); let cx = 0, cz = 0; for (const p of pts) { cx += p[0] / pts.length; cz += p[1] / pts.length; }
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; for (const [x, z] of [[cx, cz], b, a]) this.vert(x, y, z, 0, 1, 0, C, fx, x, z); }
  }
  oval(x, y, z, a, b, hex, fx = PLAIN, n = 14, dent = 0) { this.flat(Array.from({ length: n }, (_, i) => { const t = (-i / n) * 6.28318, k = 1 - dent * Math.max(0, Math.cos(t - 1.57)) ** 3; return [x + Math.cos(t) * a * k, z + Math.sin(t) * b * k]; }), y, hex, fx); }
  /**
   * A boat hull with its bow at +z: length l, beam w, freeboard h. bow: how pointed (1 fine .. 3 blunt). Painted hull with a stripe,
   * and a deck. Returns nothing; the deck is at height h (rising by sheer at the bow).
   */
  hull(l, w, h, hex, stripe, deck, { bow = 2, sheer = 0.35, fx = PLAIN, n = this.fine ? 7 : 4, draft = 0.4, flare = 0.72 } = {}) {
    const R = [];
    for (let i = 0; i <= n; i++) { const t = i / n, k = t < 0.45 ? 0.92 + 0.08 * Math.sin((t / 0.45) * 1.57) : Math.sqrt(Math.max(0, 1 - ((t - 0.45) / 0.55) ** bow)), up = h + sheer * h * Math.max(0, t - 0.3) ** 2 * 2; R.push([-l / 2 + t * l, (w / 2) * k, up, (w / 2) * k * flare]); }
    for (let i = 0; i < n; i++) {
      const [z, a, u, g] = R[i], [Z, a2, u2, g2] = R[i + 1], rake = i === n - 1 ? l * 0.05 : 0;
      for (const s of [-1, 1]) {
        const p = [[s * g, -draft, z], [s * g2, -draft, Z - rake], [s * (a * 0.35 + g * 0.65), u * 0.62, z], [s * (a2 * 0.35 + g2 * 0.65), u2 * 0.62, Z], [s * a, u, z], [s * a2, u2, Z + rake * 0.6]];
        const f = (A1, B1, C1, D1, c) => (s > 0 ? this.quad(A1, D1, C1, B1, c, fx) : this.quad(D1, A1, B1, C1, c, fx));
        f(p[1], p[3], p[2], p[0], hex); f(p[3], p[5], p[4], p[2], stripe);
      }
      this.quad([-a, u - 0.03, z], [a, u - 0.03, z], [a2, u2 - 0.03, Z], [-a2, u2 - 0.03, Z], deck);
    }
    const [z, a, u, g] = R[0]; this.quad([g, -draft, z], [-g, -draft, z], [-a, u, z], [a, u, z], hex, fx);
  }
  /** A three-cornered sail with some belly: foot from a to b, head at c. */
  sail(a, b, c, belly, hex, fx = PLAIN, band = null, n = 5) {
    const P = (u, v) => { const k = Math.sin(u * Math.PI) * (1 - v) * belly; return [0, 1, 2].map((i) => (a[i] * (1 - u) + b[i] * u) * (1 - v) + c[i] * v + (i === 0 ? k : 0)); };
    for (let j = 0; j < n; j++) for (let i = 0; i < 2; i++) this.quad(P(i / 2, j / n), P((i + 1) / 2, j / n), P((i + 1) / 2, (j + 1) / n), P(i / 2, (j + 1) / n), band !== null && j === 1 ? band : hex, fx);
  }
  /** Someone about 1.7 m tall. pose: 0 stand, 1 wave, 2 sit, 3 dance. */
  person(x, y, z, ry, shirt, legs, skin, pose = 0, hat = null) {
    this.at(x, y, z, ry, () => {
      const sit = pose === 2, H = sit ? 0.45 : 0.82;
      if (sit) { this.taper(0, 0, 0.42, 0.3, 0.45, 0.14, 0.3, 0.14, skin); this.taper(0, 0.42, 0.22, 0.36, 0.16, 0.55, 0.36, 0.5, legs); }
      else for (const s of [-1, 1]) this.taper(s * (pose === 3 ? 0.16 : 0.1), 0, pose === 3 ? s * 0.12 : 0, 0.13, H, 0.15, 0.16, 0.18, s > 0 || !this.fine ? legs : legs);
      this.taper(0, H, 0, 0.32, 0.56, 0.2, 0.42, 0.24, shirt);
      const arm = (s, up) => this.rod([s * 0.23, H + 0.5, 0], up ? [s * 0.42, H + 1.02, 0.1] : [s * 0.3, H + 0.02, 0.12], 0.05, skin, PLAIN, 4, 0.04);
      arm(1, pose === 1 || pose === 3); arm(-1, pose === 3);
      this.ball(0, H + 0.74, 0, 0.12, 0.15, 0.13, skin, PLAIN, 5, 4);
      if (hat !== null) { this.cyl(0, H + 0.8, 0, 0.23, 0.2, 0.03, hat, PLAIN, 7); this.cyl(0, H + 0.82, 0, 0.13, 0.1, 0.11, hat, PLAIN, 6); } else this.ball(0, H + 0.8, -0.03, 0.13, 0.12, 0.13, [0x2b1c14, 0x6b4425, 0xd9b36a][Math.abs(Math.round(x * 7 + z * 3)) % 3], PLAIN, 5, 3);
    });
  }
  /** A light coconut palm for groups that are part of a model. */
  palm(x, y, z, h, lean, dir, seed = 0, green = 0x3f8b45) {
    const c = Math.cos(dir), s = Math.sin(dir), P = (t) => [x + c * lean * t * t, y + h * t, z + s * lean * t * t], T = P(1), n = this.fine ? 11 : 7;
    this.tube(this.fine ? [P(0), P(0.35), P(0.7), T] : [P(0), P(0.6), T], 0.2, 0x9b7f60, PLAIN, 5, 0.12);
    for (let f = 0; f < n; f++) {
      const a = f * 2.4 + seed, L = 2.7 + ((f * 7) % 5) * 0.28, up = 0.9 - (f / n) * 1.3, dx = Math.cos(a), dz = Math.sin(a), q = (u, w) => [T[0] + dx * L * u - dz * w, T[1] + up * u * 1.7 - 2.5 * u * u - Math.abs(w) * 0.5, T[2] + dz * L * u + dx * w];
      const g = f % 3 ? green : 0x5a9e46;
      for (let i = 0; i < 3; i++) { const u = i / 3, v = (i + 1) / 3, w0 = [0.1, 0.52, 0.46][i], w1 = [0.52, 0.46, 0.03][i]; for (const e of [-1, 1]) this.quad(q(u, 0), q(v, 0), q(v, e * w1), q(u, e * w0), g, LEAF, [0, 0, 1, 1], 0.8, 1); }
    }
    if (this.fine) for (let i = 0; i < 4; i++) this.ball(T[0] + Math.cos(i * 1.7) * 0.25, T[1] - 0.25, T[2] + Math.sin(i * 1.7) * 0.25, 0.15, 0.17, 0.15, 0x7a5a30, PLAIN, 4, 3);
  }
  /** Give everything drawn since vertex n0 its own middle at (x, z), so it can leap or flap around it. */
  middle(n0, x, z) { for (let i = n0 * S; i < this.n * S; i += S) { A[i + 13] = x; A[i + 14] = z; } }
  finish() {
    const n = this.n, b = new THREE.InterleavedBuffer(A.slice(0, n * S), S), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(b, 3, 3)); g.setAttribute('color', new THREE.InterleavedBufferAttribute(b, 3, 6));
    g.setAttribute('fx', new THREE.InterleavedBufferAttribute(b, 4, 9)); g.setAttribute('tuv', new THREE.InterleavedBufferAttribute(b, 2, 13));
    let r = 0; for (let i = 0; i < n * S; i += S) r = Math.max(r, A[i] * A[i] + A[i + 2] * A[i + 2]);
    g.userData.r = Math.sqrt(r); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.sqrt(r) + 60);
    return g;
  }
}
export const model = (fn, fine = true) => { const b = new Build(fine); fn(b); return b.finish(); };

/** The one material. moves: for things on the water and in the air, which bob, circle, leap and flap in the vertex shader. */
export function kitMaterial(ctx, atlas, moves = false) {
  const mat = ctx.mat(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), sky = ctx.w.skyMat.uniforms;
  mat.defines = moves ? { MOVES: 1 } : {};
  mat.customProgramCacheKey = () => 'keys' + moves;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uAtlas: { value: atlas }, uT: sky.uT, uNight: sky.uNight, uSun: sky.uSun, uMid: sky.uMid, uGlow: sky.uGlow, uHot: { value: ctx.hi ? 2 : 1.1 } });
    sh.vertexShader = `attribute vec4 fx; attribute vec2 tuv; attribute vec3 iV; uniform float uT;
      varying vec4 vFx; varying vec2 vTx; varying float vSeed; varying vec3 vW;
      #ifdef MOVES
        attribute vec4 iMo;
        mat3 spin(float a, float p, float r) { float c = cos(a), s = sin(a), d = cos(p), e = sin(p), f = cos(r), g = sin(r); return mat3(c, 0., -s, 0., 1., 0., s, 0., c) * mat3(1., 0., 0., 0., d, e, 0., -e, d) * mat3(f, g, 0., -g, f, 0., 0., 0., 1.); }
      #endif
      ` + sh.vertexShader.replace('#include <color_vertex>', `vColor = color;
        #ifdef USE_INSTANCING_COLOR
          vColor = mix(color, color * instanceColor, fx.y);
        #endif
        vFx = fx; vSeed = iV.x; vTx = tuv; if (fx.z > 0.5 && fx.z < 2.5) vTx.y -= iV.y * fx.w;`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal = normal; vec3 kP = position;
        #ifdef MOVES
          // iMo: half axes of the ellipse it follows, radians a second, where it starts
          float kA = iMo.w + uT * iMo.z, kH = 0.; vec2 kO = vec2(0.); bool going = abs(iMo.z) > 1e-4;
          if (going) { kO = vec2(iMo.x * cos(kA), iMo.y * sin(kA)); vec2 q = vec2(-iMo.x * sin(kA), iMo.y * cos(kA)) * sign(iMo.z); kH = atan(q.x, q.y); }
          if (fx.z > 10.5 && fx.z < 11.5) { // a dolphin, in and out of the water; tuv is its own middle
            float q = uT * 1.9 + fx.w * 6.28 + iV.x * 9.; mat3 r = spin(0., -cos(q) * .75, 0.); kP = r * (kP - vec3(0., 0., tuv.y)) + vec3(0., sin(q) * 2.1 - .75, tuv.y); objectNormal = r * objectNormal;
          } else if (fx.z > 11.5) { float q = max(0., sin(uT * .45 + fx.w * 6.28)); kP.y += (sin(uT * 7. + fx.w * 9.) * .55 * q + .12) * abs(kP.x - tuv.x); }
          if (fx.z > 5.5 && fx.z < 6.5 && !going) kP.y = -9.; // no wake behind a moored boat
          float kB = uT * 1.15 + iV.x * 40.;
          mat3 kR = spin(kH, sin(kB) * .035 * iV.z, sin(kB * .77 + 1.) * .05 * iV.z);
          kP = kR * kP + vec3(kO.x, sin(kB * .9) * .11 * iV.z, kO.y); objectNormal = kR * objectNormal;
        #endif`)
      .replace('#include <begin_vertex>', 'vec3 transformed = kP;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        vW = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;`);
    sh.fragmentShader = `uniform sampler2D uAtlas; uniform float uT, uNight, uSun, uHot; uniform vec3 uMid, uGlow;
      varying vec4 vFx; varying vec2 vTx; varying float vSeed; varying vec3 vW;
      float kh(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float kn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(kh(i), kh(i + vec2(1., 0.)), f.x), mix(kh(i + vec2(0., 1.)), kh(i + 1.), f.x), f.y); }
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        int kind = int(vFx.z + .5); float on = clamp(1. - uSun + uNight, 0., 1.), g = vFx.x;
        vec4 pic = texture2D(uAtlas, vTx); vec2 fw = fwidth(vTx); vec3 shine = vec3(0.);
        if (kind == 0) {
          if (g > 0.) { float w = vFx.w > .5 ? step(fract(uT / floor(vFx.w) + fract(vFx.w) / .9), .5 / floor(vFx.w)) : 1.; shine = diffuseColor.rgb * g * mix(.5, uHot, on) * mix(.12, 1., w); diffuseColor.rgb *= 1. - .6 * min(g, 1.); }
        } else if (kind == 1) { if (pic.a < .5) discard; diffuseColor.rgb *= pic.rgb; shine = diffuseColor.rgb * g * on; }
        else if (kind == 2) { if (pic.a < .35) discard; shine = pic.rgb * diffuseColor.rgb * mix(.85, 1. + uHot * .2, on) * g; diffuseColor.rgb *= pic.rgb * .25; }
        else if (kind == 3) {
          vec2 c = floor(vTx), q = abs(fract(vTx) - .5), e = clamp(fw * .7, .004, .3);
          float r = kh(c + vSeed * 57.), r2 = kh(c * 1.7 + vSeed * 31. + 4.), far = clamp(max(fw.x, fw.y) * 1.6 - .3, 0., 1.);
          float bar = max(max(smoothstep(.44 - e.x, .44 + e.x, q.x), smoothstep(.45 - e.y, .45 + e.y, q.y)), .8 * (1. - smoothstep(.018, .018 + e.x * 1.5, q.x)));
          bar = mix(bar, .3, far);
          float rim = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.), lit = mix(step(r, .62), .62, far) * on;
          vec3 room = mix(vec3(1., .62, .26), vec3(1., .82, .55), r2) * (.35 + .75 * smoothstep(-.1, .5, fract(vTx.y))) * (q.x > .5 - .3 * r2 ? .55 : 1.);
          vec3 pane = mix(vec3(.03, .06, .085), uMid * .9 + uGlow * .12, .28 + .6 * rim);
          shine = (1. - bar) * (pane * (1. - lit) + room * lit * mix(1., 1.25, uNight)); diffuseColor.rgb *= bar;
        } else if (kind == 4) { float b = fract(vTx.y / .21); diffuseColor.rgb *= mix(.74 + .3 * smoothstep(0., .3, b), .97, clamp(fw.y * 7., 0., 1.)); shine = diffuseColor.rgb * g * on; }
        else if (kind == 5) { float b = abs(fract(vTx.x / .46) - .5); diffuseColor.rgb *= mix(.86 + .3 * smoothstep(.36, .46, b) - .12 * smoothstep(.2, .34, b), .97, clamp(fw.x * 3., 0., 1.)); }
        else if (kind == 6) { float f = kn(vW.xz * 2.2 + uT * .7) * .6 + kn(vW.xz * 6. - uT) * .4; if (f < vTx.y) discard; diffuseColor.rgb *= .8 + .3 * f; }
        else if (kind == 7) {
          vec2 p = vW.xz; float c = sin(p.x * 1.3 + uT * .9 + 2. * sin(p.y * .8 - uT * .6)) * sin(p.y * 1.5 - uT * .8 + 2. * sin(p.x * .7 + uT * .5));
          vec3 v = normalize(vViewPosition); float rim = pow(1. - clamp(abs(v.y), 0., 1.), 5.);
          vec3 w = diffuseColor.rgb; diffuseColor.rgb = w * (.75 + .4 * smoothstep(.35, .95, abs(c))); shine = uMid * .28 * mix(.3, 1., 1. - uNight) + w * g * on * (.9 + .5 * smoothstep(.4, .9, abs(c)));
        } else if (kind == 8) { float s = kh(vec2(floor(vTx.x * 11.), floor(vTx.y * 1.8))), r = fract(vTx.y * 1.8); diffuseColor.rgb *= mix((.66 + .4 * s) * (.72 + .36 * r), .84, clamp(fw.x * 5., 0., 1.)); }
        else if (kind == 9) { float n = kn(vW.xz * .23) * .5 + kn(vW.xz * 1.9) * .3 + kn(vW.xz * 7.) * .2; diffuseColor.rgb *= .8 + .4 * n; }
        else if (kind == 10) {
          vec3 p = vW * 4.5; float a = kh(floor(p.xz + p.y * .37) + floor(p.y) * 7.), b = kn(p.xz * .55 + p.y * .4), px = clamp(length(fwidth(p)) * .8, 0., 1.);
          if (vFx.w > .5) { float rim = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); if (rim > .52 + .62 * mix(a, .5, px * .7)) discard; }
          diffuseColor.rgb *= mix(.66 + .5 * a, .9, px) * (.8 + .4 * b);
        }`)
      .replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * mix(vec3(.27), vec3(.15, .10, .16), on) + shine;
        #include <opaque_fragment>`);
  };
  return mat;
}

const SLOTS = 40, W = 26; // numbers kept per copy: matrix 16, tint 3, [seed, variant, bob] 3, movement 4
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), Z = new THREE.Vector3(), C = new THREE.Color();
/**
 * Instanced copies of one model, like Pool in gfx.js but with a variant and a movement per copy, a detailed version near the
 * camera, culling by direction, and extra slots (40 and up) for landmarks that stand in the world whatever chunks are alive.
 */
export class Stock {
  constructor(ctx, geo, mat, { far = 900, max = 200, fine = null, near = 150, moves = false, shadow = false, order = 0 } = {}) {
    this.slots = []; this.far = Math.min(far, ctx.w.scene.fog.far + 40); this.reach = 1; this.near = near; this.moves = moves; this.max = max; this.r = geo.userData.r || 5; this.back = (this.r < 5 ? 70 : 170) ** 2;
    this.meshes = [geo, fine].filter(Boolean).map((g, i, all) => {
      const m = new THREE.InstancedMesh(g, mat, max);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
      g.setAttribute('iV', new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3));
      if (moves) g.setAttribute('iMo', new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4));
      m.count = 0; m.visible = false; m.frustumCulled = false; m.renderOrder = order; m.castShadow = shadow && i === all.length - 1 && ctx.w.dirLight.castShadow; // the far version is beyond the shadows anyway
      ctx.group.add(m); return m;
    });
    this.last = new THREE.Vector3(1e9, 0, 0); this.facing = new THREE.Vector3(); this.dirty = true;
    ctx.pools.push(this);
  }
  clear(slot) { const s = this.slots[slot]; if (s && s.n) { s.n = 0; this.dirty = true; } }
  /** v: which sign or picture. o: { sx, sy, sz, rx, bob, a, b, w, ph } where a, b, w, ph describe the ellipse it follows. */
  put(slot, x, y, z, ry = 0, k = 1, tint = 0xffffff, v = 0, o = null) {
    const s = (this.slots[slot] ||= { n: 0, a: new Float32Array(W * 8), x0: 0, x1: 0, z0: 0, z1: 0 });
    if ((s.n + 1) * W > s.a.length) { const a = new Float32Array(s.a.length * 2); a.set(s.a); s.a = a; }
    if (!s.n) { s.x0 = s.x1 = x; s.z0 = s.z1 = z; } else { s.x0 = Math.min(s.x0, x); s.x1 = Math.max(s.x1, x); s.z0 = Math.min(s.z0, z); s.z1 = Math.max(s.z1, z); }
    const i = s.n++ * W, a = s.a;
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(o?.rx || 0, ry, 0)), Z.set(k * (o?.sx || 1), k * (o?.sy || 1), k * (o?.sz || 1))).toArray(a, i);
    C.set(tint).toArray(a, i + 16);
    a[i + 19] = ((Math.abs(Math.floor(x)) * 7 + Math.abs(Math.floor(z)) * 13) % 97) / 97; a[i + 20] = v; a[i + 21] = o?.bob ?? 1;
    a[i + 22] = (o?.a || 0) / k; a[i + 23] = (o?.b || 0) / k; a[i + 24] = o?.w || 0; a[i + 25] = o?.ph || 0;
    this.dirty = true;
  }
  update(cam, fwd) {
    if (!this.dirty && this.last.distanceToSquared(cam) < 36 && this.facing.dot(fwd) > 0.992) return;
    this.facing.copy(fwd); this.last.copy(cam); this.dirty = false;
    const far = this.far * this.reach, N = [0, 0], r = this.r + 14, l = Math.hypot(fwd.x, fwd.z) || 1, fx = fwd.x / l, fz = fwd.z / l, near2 = this.near ** 2, two = this.meshes.length > 1;
    for (const s of this.slots) {
      if (!s || !s.n) continue;
      const cx = Math.max(s.x0 - cam.x, 0, cam.x - s.x1), cz = Math.max(s.z0 - cam.z, 0, cam.z - s.z1);
      if (cx * cx + cz * cz > far * far) continue;
      const a = s.a;
      for (let i = 0; i < s.n * W; i += W) {
        const dx = a[i + 12] - cam.x, dz = a[i + 14] - cam.z, d2 = dx * dx + dz * dz;
        if (d2 > far * far) continue;
        const f = dx * fx + dz * fz, reach = this.moves ? r + a[i + 22] + a[i + 23] : r;
        if (d2 > this.back && f < Math.sqrt(d2) * 0.42 - reach) continue; // out of the picture; the mirror still sees a way back
        const k = two && d2 < near2 && f > -20 ? 1 : 0, m = this.meshes[k], n = N[k];
        if (n >= this.max) continue;
        N[k]++;
        const mm = m.instanceMatrix.array, mc = m.instanceColor.array, mv = m.geometry.attributes.iV.array;
        for (let j = 0; j < 16; j++) mm[n * 16 + j] = a[i + j];
        for (let j = 0; j < 3; j++) { mc[n * 3 + j] = a[i + 16 + j]; mv[n * 3 + j] = a[i + 19 + j]; }
        if (this.moves) { const q = m.geometry.attributes.iMo.array; for (let j = 0; j < 4; j++) q[n * 4 + j] = a[i + 22 + j]; }
      }
    }
    this.meshes.forEach((m, k) => {
      const n = N[k]; m.count = n; m.visible = n > 0;
      if (!n) return;
      for (const t of [m.instanceMatrix, m.instanceColor, m.geometry.attributes.iV, m.geometry.attributes.iMo]) if (t) { t.clearUpdateRanges(); t.addUpdateRange(0, n * t.itemSize); t.needsUpdate = true; }
    });
  }
  dispose() { for (const m of this.meshes) { m.removeFromParent(); m.geometry.dispose(); m.dispose(); } }
}
