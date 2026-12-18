// Builds a person as one skinned mesh, in code: a lofted body with soft joints, hands with fingers, a sculpted head
// with a face, hair, hats and clothes. No model files. people.js picks the look and moves the skeleton.
import * as THREE from 'three';

const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const gs = (t) => Math.exp(-t * t);
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const spow = (v, e) => Math.sign(v) * Math.abs(v) ** e;
const chan = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
export const mixHex = (a, b, t) => { const A = chan(a), C = chan(b); return (Math.round(lerp(A[0], C[0], t)) << 16) | (Math.round(lerp(A[1], C[1], t)) << 8) | Math.round(lerp(A[2], C[2], t)); };
const dark = (h, k) => mixHex(h, 0x000000, k), lite = (h, k) => mixHex(h, 0xffffff, k);

// ---------------------------------------------------------------- skeleton
// Rest pose: standing, arms straight down. +z is forward, +x is the figure's left. Every bone starts unrotated.
export const BONES = [
  ['hips', -1, 0, 0.96, 0], ['spine', 0, 0, 1.08, 0], ['chest', 1, 0, 1.24, 0], ['neck', 2, 0, 1.485, -0.008], ['head', 3, 0, 1.56, 0],
  ['armL', 2, 0.195, 1.425, -0.01], ['foreL', 5, 0.195, 1.15, -0.01], ['handL', 6, 0.195, 0.89, -0.01], ['fingL', 7, 0.195, 0.802, -0.01],
  ['armR', 2, -0.195, 1.425, -0.01], ['foreR', 9, -0.195, 1.15, -0.01], ['handR', 10, -0.195, 0.89, -0.01], ['fingR', 11, -0.195, 0.802, -0.01],
  ['thighL', 0, 0.092, 0.925, 0], ['shinL', 13, 0.092, 0.5, 0], ['footL', 14, 0.092, 0.085, 0],
  ['thighR', 0, -0.092, 0.925, 0], ['shinR', 16, -0.092, 0.5, 0], ['footR', 17, -0.092, 0.085, 0],
];
export const B = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
export const UPPER = 0.275, FORE = 0.26, SHX = 0.195, SHY = 1.425, ARM_TOP = 1.458, THIGH = 0.425, SHIN = 0.415, ANKLE = 0.085;
const bl = (a, b, t) => (t <= 0.001 ? [a, 1] : t >= 0.999 ? [b, 1] : [a, 1 - t, b, t]);

// ---------------------------------------------------------------- the mesh builder
/** table rows: [y, a, b, ...]. Returns y => [a, b, ...], smoothly interpolated. */
function prof(rows) {
  const table = rows.slice().sort((p, q) => p[0] - q[0]), n = table.length, m = table[0].length;
  return (y) => {
    if (y <= table[0][0]) return table[0].slice(1);
    if (y >= table[n - 1][0]) return table[n - 1].slice(1);
    let i = 0; while (table[i + 1][0] < y) i++;
    const p0 = table[Math.max(0, i - 1)], p1 = table[i], p2 = table[i + 1], p3 = table[Math.min(n - 1, i + 2)], h = p2[0] - p1[0], t = (y - p1[0]) / h, t2 = t * t, t3 = t2 * t, out = [];
    for (let k = 1; k < m; k++) {
      const m1 = ((p2[k] - p0[k]) / (p2[0] - p0[0] || 1)) * h, m2 = ((p3[k] - p1[k]) / (p3[0] - p1[0] || 1)) * h;
      out.push((2 * t3 - 3 * t2 + 1) * p1[k] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[k] + (t3 - t2) * m2);
    }
    return out;
  };
}
const even = (n, off = 0) => Array.from({ length: n }, (_, k) => off + (k / n) * TAU);
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, k) => lerp(a, b, k / n));
const UX = [1, 0, 0], UZ = [0, 0, 1];
function ringPoint(r, a) {
  if (r.pt) return r.pt(a);
  const s = Math.sin(a), c = Math.cos(a), e = 2 / (r.n || 2), sx = spow(s, e), cz = spow(c, e);
  const ru = r.rx, rv = c >= 0 ? r.rz : (r.rb ?? r.rz), u = r.u || UX, v = r.v || UZ, C = r.c;
  const p = [C[0] + u[0] * ru * sx + v[0] * rv * cz, C[1] + u[1] * ru * sx + v[1] * rv * cz, C[2] + u[2] * ru * sx + v[2] * rv * cz];
  if (r.d) r.d(p, a);
  return p;
}

class Skin {
  constructor() { this.P = []; this.H = []; this.S = []; this.W = []; this.G = []; this.T = []; this.g = 0; }
  v(p, hex, w, sh = 1) { this.P.push(p[0], p[1], p[2]); this.H.push(hex); this.S.push(sh); this.W.push(w); this.G.push(this.g); return this.W.length - 1; }
  /** A triangle, turned so it faces away from `ins` (a point inside the shape). */
  tri(a, b, c, ins) {
    const P = this.P, ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const cx = ax + (ux + vx) / 3 - ins[0], cy = ay + (uy + vy) / 3 - ins[1], cz = az + (uz + vz) / 3 - ins[2];
    if (nx * cx + ny * cy + nz * cz < 0) this.T.push(a, c, b); else this.T.push(a, b, c);
  }
  /**
   * A lofted tube (or an open strip with arc: true).
   * rings: [{ c: centre, rx, rz, rb (back radius), n (squareness), w: weights or (k, a) => weights, ang, pt: (a) => point }]
   * col: colour, or (ring, column) => colour for the face between ring..ring+1 and column..column+1 (null leaves a hole)
   * sh: (ring, column, point) => brightness for that corner. cap0 / cap1: true or a colour closes that end.
   */
  tube(o) {
    this.g++;
    const R = o.rings, base = o.ang || even(o.seg || 12), K = base.length, kN = o.arc ? K - 1 : K;
    const pts = R.map((r) => (r.ang || base).map((a) => ringPoint(r, a)));
    const col = typeof o.col === 'function' ? o.col : () => o.col, sh = o.sh;
    const wOf = (i, k) => (typeof R[i].w === 'function' ? R[i].w(k, (R[i].ang || base)[k], pts[i][k]) : R[i].w);
    const vert = (i, k, hex) => this.v(pts[i][k], hex, wOf(i, k), sh ? sh(i, k, pts[i][k]) : 1);
    const mid = (i) => { const p = pts[i]; let x = 0, y = 0, z = 0; for (const q of p) { x += q[0]; y += q[1]; z += q[2]; } return [x / p.length, y / p.length, z / p.length]; };
    const cen = R.map((r, i) => (o.ins ? o.ins : r.c && !o.arc ? r.c : mid(i)));
    for (let i = 0; i < R.length - 1; i++) {
      const ins = o.ins || [(cen[i][0] + cen[i + 1][0]) / 2, (cen[i][1] + cen[i + 1][1]) / 2, (cen[i][2] + cen[i + 1][2]) / 2];
      for (let k = 0; k < kN; k++) {
        const k2 = (k + 1) % K, hex = col(i, k);
        if (hex == null) continue;
        const a = vert(i, k, hex), b = vert(i, k2, hex), c = vert(i + 1, k2, hex), d = vert(i + 1, k, hex);
        this.tri(a, b, c, ins); this.tri(a, c, d, ins);
      }
    }
    for (const [cap, i, j] of [[o.cap0, 0, 1], [o.cap1, R.length - 1, R.length - 2]]) {
      if (cap == null || cap === false) continue;
      const hex = cap === true ? col(Math.min(i, R.length - 2), 0) : cap, m = mid(i), ins = cen[j] === cen[i] ? [m[0], m[1] + (i ? -1 : 1), m[2]] : mid(j);
      for (let k = 0; k < kN; k++) { const k2 = (k + 1) % K; this.tri(this.v(m, hex, wOf(i, 0), sh ? sh(i, k, m) : 1), vert(i, k, hex), vert(i, k2, hex), ins); }
    }
  }
  /** A rounded lump: centre c, radii r. o: { n squareness, u, v detail, rot: THREE.Euler, col: (unit point) => colour } */
  blob(c, r, hex, w, o = {}) {
    this.g++;
    const U = o.u || 10, V = o.v || 6, e = 2 / (o.n || 2), M = o.rot ? new THREE.Matrix4().makeRotationFromEuler(o.rot) : null, v3 = new THREE.Vector3(), g = [];
    for (let j = 0; j <= V; j++) {
      const ph = -PI / 2 + (PI * j) / V, cp = spow(Math.cos(ph), e), sp = spow(Math.sin(ph), e), row = [];
      for (let i = 0; i < U; i++) {
        const th = (TAU * i) / U; v3.set(r[0] * cp * spow(Math.cos(th), e), r[1] * sp, r[2] * cp * spow(Math.sin(th), e));
        const unit = [cp * Math.cos(th), sp, cp * Math.sin(th)];
        if (M) v3.applyMatrix4(M);
        row.push([[c[0] + v3.x, c[1] + v3.y, c[2] + v3.z], unit]);
      }
      g.push(row);
    }
    const col = o.col || (() => hex), W = typeof w === 'function' ? w : () => w;
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) {
      const i2 = (i + 1) % U, q = [g[j][i], g[j][i2], g[j + 1][i2], g[j + 1][i]], h = col([(q[0][1][0] + q[2][1][0]) / 2, (q[0][1][1] + q[2][1][1]) / 2, (q[0][1][2] + q[2][1][2]) / 2]);
      const [a, b, cc, d] = q.map((x) => this.v(x[0], h, W(x[0]), o.sh ?? 1));
      this.tri(a, b, cc, c); this.tri(a, cc, d, c);
    }
  }
  /** A flat-ish patch from a grid of points (rows of [x, y, z]); faces point away from ins. */
  patch(rows, hex, w, ins, sh = 1) {
    this.g++;
    const col = typeof hex === 'function' ? hex : () => hex, W = typeof w === 'function' ? w : () => w;
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < rows[j].length - 1; i++) {
      const h = col(j, i); if (h == null) continue;
      const [a, b, c, d] = [rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]].map((p) => this.v(p, h, W(p), sh));
      this.tri(a, b, c, ins); this.tri(a, c, d, ins);
    }
  }
  build() {
    const n = this.W.length, keyOf = new Map(), remap = new Int32Array(n), pos = [], col = [], si = [], sw = [], nk = [], c = new THREE.Color();
    for (let j = 0; j < n; j++) {
      const x = this.P[j * 3], y = this.P[j * 3 + 1], z = this.P[j * 3 + 2], w = this.W[j];
      const pk = Math.round(x * 20000) + ',' + Math.round(y * 20000) + ',' + Math.round(z * 20000) + ',' + this.G[j];
      const key = pk + '|' + this.H[j] + '|' + Math.round(this.S[j] * 50) + '|' + w.join(',');
      let i = keyOf.get(key);
      if (i === undefined) {
        i = pos.length / 3; keyOf.set(key, i); pos.push(x, y, z); c.setHex(this.H[j]); const s = this.S[j]; col.push(c.r * s, c.g * s, c.b * s);
        let tot = 0; for (let q = 1; q < w.length; q += 2) tot += w[q];
        for (let q = 0; q < 4; q++) { si.push(q * 2 < w.length ? w[q * 2] : 0); sw.push(q * 2 < w.length ? w[q * 2 + 1] / tot : 0); }
        nk.push(pk);
      }
      remap[j] = i;
    }
    const idx = new Array(this.T.length); for (let t = 0; t < idx.length; t++) idx[t] = remap[this.T[t]];
    // smooth shading across everything that shares a spot inside one part, even where the colour changes
    const acc = new Map(), nor = new Float32Array(pos.length);
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, d = idx[t + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[d] - pos[a], vy = pos[d + 1] - pos[a + 1], vz = pos[d + 2] - pos[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const q of [idx[t], idx[t + 1], idx[t + 2]]) { let s = acc.get(nk[q]); if (!s) acc.set(nk[q], (s = [0, 0, 0])); s[0] += nx; s[1] += ny; s[2] += nz; }
    }
    for (let i = 0; i < nk.length; i++) { const s = acc.get(nk[i]) || [0, 1, 0], m = Math.hypot(s[0], s[1], s[2]) || 1; nor[i * 3] = s[0] / m; nor[i * 3 + 1] = s[1] / m; nor[i * 3 + 2] = s[2] / m; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    g.setIndex(idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.7); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1.7, -0.3, -1.7), new THREE.Vector3(1.7, 2.1, 1.7));
    return g;
  }
}

// ---------------------------------------------------------------- body shape
// rows: [height, half width, front depth, back depth, centre z, squareness]
const TORSO = [
  [0.845, 0.060, 0.050, 0.055, 0.000, 2.0], [0.875, 0.150, 0.088, 0.100, 0.000, 2.2], [0.920, 0.168, 0.098, 0.114, -0.004, 2.25], [0.970, 0.166, 0.100, 0.108, -0.004, 2.3],
  [1.020, 0.154, 0.098, 0.094, 0.000, 2.3], [1.080, 0.145, 0.096, 0.088, 0.002, 2.3], [1.150, 0.150, 0.099, 0.092, 0.003, 2.3], [1.220, 0.164, 0.107, 0.100, 0.002, 2.3],
  [1.300, 0.178, 0.116, 0.107, 0.000, 2.3], [1.370, 0.185, 0.111, 0.109, -0.004, 2.3], [1.420, 0.189, 0.097, 0.102, -0.008, 2.3], [1.452, 0.183, 0.082, 0.094, -0.010, 2.3],
  [1.478, 0.128, 0.066, 0.078, -0.010, 2.2], [1.49, 0.092, 0.06, 0.07, -0.009, 2.0], [1.5, 0.066, 0.055, 0.062, -0.008, 2.0],
];
const ARM = [[1.458, 0.008], [1.454, 0.02], [1.447, 0.031], [1.437, 0.04], [1.422, 0.047], [1.4, 0.051], [1.36, 0.052], [1.33, 0.051], [1.26, 0.048], [1.2, 0.0445], [1.15, 0.0425], [1.11, 0.0445], [1.055, 0.042], [0.985, 0.036], [0.925, 0.0305], [0.89, 0.028]];
// rows: [height, half width, front, back]
const LEG = [[0.975, 0.058, 0.060, 0.062], [0.95, 0.070, 0.080, 0.080], [0.9, 0.079, 0.089, 0.090], [0.84, 0.080, 0.088, 0.092], [0.76, 0.075, 0.081, 0.085], [0.66, 0.067, 0.071, 0.073], [0.57, 0.057, 0.061, 0.06], [0.5, 0.052, 0.058, 0.053],
  [0.455, 0.049, 0.053, 0.053], [0.38, 0.049, 0.047, 0.061], [0.3, 0.045, 0.044, 0.055], [0.2, 0.037, 0.038, 0.042], [0.13, 0.032, 0.034, 0.037], [0.09, 0.031, 0.034, 0.038]];

/** Body measurements for a build. fem 0..1, bulk -1 (slim) .. 1 (heavy). */
function dims(A) {
  const f = A.fem ? 1 : 0, k = A.bulk || 0, tor = prof(TORSO), arm = prof(ARM), leg = prof(LEG);
  const am = lerp(1.0, 0.9, f) * (1 + k * 0.14), sh = lerp(1, 0.95, f) * (1 + k * 0.04), ch = lerp(1, 0.93, f) * (1 + k * 0.12), wa = lerp(1, 0.86, f) * (1 + Math.max(0, k) * 0.3 + Math.min(0, k) * 0.06), hp = lerp(1, 1.06, f) * (1 + k * 0.1), lm = lerp(1, 0.86, f) * (1 + k * 0.14);
  return {
    f, k, lm,
    torso(y) {
      const [rx, rf, rb, zc, n] = tor(y), up = sstep(1.12, 1.3, y), lo = 1 - sstep(0.98, 1.1, y), mid = 1 - up - lo;
      const wx = up * sh + mid * wa + lo * hp, wz = up * ch + mid * wa + lo * hp;
      return [rx * wx, rf * wz + Math.max(0, k) * 0.05 * gs((y - 1.1) / 0.11), rb * wz * (lo ? lerp(1, 1 + f * 0.06, lo) : 1), zc, n];
    },
    arm: (y) => arm(y)[0] * am,
    leg(y) { const [rx, rf, rb] = leg(y), t = (y > 0.6 ? lerp(1, 1.04, f) * (1 + k * 0.12) : lm); return [rx * t, rf * t, rb * t]; },
    bust: (p, a, y) => { if (f) p[2] += 0.03 * gs((Math.abs(a > PI ? a - TAU : a) - 0.42) / 0.3) * gs((y - 1.285) / 0.05); },
  };
}
/** A point on the torso's surface: a = angle round the body (0 is the front), e = how far off the skin. */
function surf(D, a, y, e = 0) { const [rx, rf, rb, zc, n] = D.torso(y), s = Math.sin(a), c = Math.cos(a), q = 2 / n; return [(rx + e) * spow(s, q), y, zc + ((c >= 0 ? rf : rb) + e) * spow(c, q)]; }
/** How far forward the front of the torso is at (x, y). */
function surfZ(D, x, y, e = 0) { const [rx, rf, , zc, n] = D.torso(y); return zc + (rf + e) * Math.max(0, 1 - Math.min(1, Math.abs(x) / (rx + e)) ** n) ** (1 / n); }
const wTorso = (y) => (y < 1.0 ? [B.hips, 1] : y < 1.1 ? bl(B.hips, B.spine, (y - 1.0) / 0.1) : y < 1.19 ? [B.spine, 1] : y < 1.29 ? bl(B.spine, B.chest, (y - 1.19) / 0.1) : y < 1.465 ? [B.chest, 1] : bl(B.chest, B.neck, clamp((y - 1.465) / 0.04, 0, 1) * 0.6));
const wArm = (y, s) => { const a = s > 0 ? B.armL : B.armR; return y > 1.195 ? [a, 1] : y > 1.105 ? bl(a, a + 1, (1.195 - y) / 0.09) : y > 0.92 ? [a + 1, 1] : bl(a + 1, a + 2, clamp((0.92 - y) / 0.03, 0, 1) * 0.6); };
const wLeg = (y, s) => { const t = s > 0 ? B.thighL : B.thighR; return y > 0.955 ? bl(t, B.hips, 0.5) : y > 0.55 ? [t, 1] : y > 0.45 ? bl(t, t + 1, (0.55 - y) / 0.1) : y > 0.125 ? [t + 1, 1] : bl(t + 1, t + 2, clamp((0.125 - y) / 0.035, 0, 1) * 0.7); };
const ys = (a, b, step, must = []) => { const out = [], n = Math.max(1, Math.round(Math.abs(b - a) / step)); for (let i = 0; i <= n; i++) out.push(lerp(a, b, i / n)); for (const m of must) if (m > Math.min(a, b) + 0.004 && m < Math.max(a, b) - 0.004 && !out.some((y) => Math.abs(y - m) < 0.006)) out.push(m); return out.sort((p, q) => (a < b ? p - q : q - p)); };

// Columns around the torso. Column 0 is the front centre; t and L are the two movable front columns (ties, zips, lapels).
function torsoAngles(t = 0.16, L = 0.36) { const h = [0, t, L, 0.62, 0.9, 1.2, PI / 2, 1.95, 2.3, 2.65, 2.95, PI], out = h.slice(); for (let i = h.length - 2; i > 0; i--) out.push(TAU - h[i]); return out; }
const TK = 22, band = (k) => Math.min(k, TK - 1 - k);

/** A layer around the torso between two heights. o.col(band, y, column, ringIndex), o.ease(y), o.hang: drop straight from the chest. */
function shell(sk, D, y0, y1, o) {
  const Y = ys(y0, y1, o.step || 0.04, o.must), ease = typeof o.ease === 'function' ? o.ease : () => o.ease || 0, ch = D.torso(1.3);
  const rings = Y.map((y) => {
    const [rx, rf, rb, zc, n] = D.torso(y), e = ease(y); let RX = rx + e, RF = rf + e, RB = rb + e;
    if (o.hang && y < 1.3) { const h = o.hang * lerp(1, 0.97, clamp((1.3 - y) / 0.4, 0, 1)); RX = Math.max(RX, (ch[0] + e) * h); RF = Math.max(RF, (ch[1] + e) * h * 0.98); RB = Math.max(RB, (ch[2] + e) * h * 0.96); }
    if (o.shape) { const q = o.shape(y, RX, RF, RB); RX = q[0]; RF = q[1]; RB = q[2]; }
    return { c: [0, y, zc], rx: RX, rz: RF, rb: RB, n: o.n || n, w: o.w ? o.w(y) : wTorso(y), ang: torsoAngles(o.tA ? o.tA(y) : 0.16, o.LA ? o.LA(y) : 0.36), d: (p, a) => D.bust(p, a, y) };
  });
  sk.tube({ rings, ang: torsoAngles(), col: (i, k) => o.col(band(k), (Y[i] + Y[i + 1]) / 2, k, i), sh: (i, k, p) => (o.sh ? o.sh(Y[i], k, p) : 1) * (1 - 0.2 * sstep(0.12, 0.185, Math.abs(p[0])) * sstep(1.02, 1.3, Y[i]) * (1 - sstep(1.38, 1.44, Y[i]))) * (o.flatLow ? 1 : 1 - 0.16 * (1 - sstep(0.85, 0.93, Y[i]))), cap0: o.cap0, cap1: o.cap1 });
}
function limbAngles(side, n = 12) { const o = side > 0 ? PI / 2 : PI * 1.5, a = even(n, PI / n).filter((q) => Math.abs(q - o) > 0.3); a.push(o - 0.17, o + 0.17); return a.sort((p, q) => p - q); }
const outer = (side, ang, k) => { const o = side > 0 ? PI / 2 : PI * 1.5, m = (ang[k] + ang[(k + 1) % ang.length] + (k === ang.length - 1 ? TAU : 0)) / 2; return Math.abs(m - o) < 0.12; };

/** An arm layer (skin or sleeve) from y0 down to y1. */
function armTube(sk, D, side, y0, y1, o) {
  const Y = y0 > ARM_TOP - 0.002 ? [ARM_TOP, 1.454, 1.447, 1.437, 1.422, ...ys(1.4, y1, 0.04, [1.195, 1.15, 1.105])] : ys(y0, y1, 0.04, [1.195, 1.15, 1.105]), ang = limbAngles(side), ease = o.ease || 0, x = side * SHX;
  const rings = Y.map((y) => { const r = D.arm(y) + (typeof ease === 'function' ? ease(y) : ease) * (y > 1.437 ? clamp((ARM_TOP - y) / (ARM_TOP - 1.437), 0.3, 1) : 1), top = y > 1.43 ? (y - 1.43) / 0.028 : 0; return { c: [x - side * top * 0.022, y, -0.01], rx: r * (y < 0.945 ? 0.94 : 1), rz: r * (y < 0.945 ? 1.1 : 1.05), w: wArm(y, side) }; });
  sk.tube({ rings, ang, col: (i, k) => o.col((Y[i] + Y[i + 1]) / 2, outer(side, ang, k), k), sh: (i, k) => (o.sh ? o.sh(Y[i]) : 1) * (1 - 0.16 * sstep(0.2, 0.9, -Math.sin(ang[k]) * side) * sstep(0.95, 1.2, Y[i])), cap0: y0 > ARM_TOP - 0.002 ? true : null, cap1: o.cap1 });
}
/** A leg layer (skin or trouser) from y0 down to y1. */
function legTube(sk, D, side, y0, y1, o) {
  const Y = ys(y0, y1, 0.05, [0.55, 0.5, 0.45]), ang = limbAngles(side), x = side * 0.092, ease = o.ease || (() => 0);
  const rings = Y.map((y) => { const [rx, rf, rb] = D.leg(y), e = ease(y); return { c: [x, y, 0], rx: rx + e, rz: rf + e, rb: rb + e, w: wLeg(y, side) }; });
  sk.tube({ rings, ang, col: (i, k) => o.col((Y[i] + Y[i + 1]) / 2, outer(side, ang, k), k), sh: (i, k) => (o.sh ? o.sh(Y[i]) : 1) * (1 - 0.13 * sstep(0.2, 0.9, -Math.sin(ang[k]) * side) * sstep(0.45, 0.9, Y[i])) * lerp(0.92, 1, sstep(0.1, 0.5, Y[i])), cap0: y0 > 0.96 ? true : null, cap1: o.cap1 });
}

// ---------------------------------------------------------------- hands
const HAND_K = 1.1;
function hand(sk, side, skin, o = {}) {
  const hb = side > 0 ? B.handL : B.handR, fb = hb + 1, wx = side * SHX, wy = 0.89, wz = -0.01, W = [hb, 1], col = o.glove ?? skin, pal = -side, p0 = sk.P.length;      // the palm faces the body
  const palm = [[0, 0.0245, 0.031], [-0.024, 0.0185, 0.041], [-0.056, 0.0155, 0.046], [-0.086, 0.0135, 0.044]].map(([y, rx, rz]) => ({ c: [wx + pal * 0.002, wy + y, wz + 0.004], rx, rz, n: 2.6, w: W }));
  palm[0].w = bl(hb - 1, hb, 0.5);
  sk.tube({ rings: palm, seg: 10, col, cap1: true });
  const fz = [0.033, 0.011, -0.011, -0.032], fl = [0.07, 0.078, 0.072, 0.057];
  for (let i = 0; i < 4; i++) {
    const L = fl[i], r = 0.0102 - (i === 3 ? 0.0012 : 0), rings = [];
    for (let j = 0; j <= 4; j++) { const t = j / 4, curl = t * t * 0.036; rings.push({ c: [wx + pal * (0.002 + curl), wy - 0.082 - L * t * (1 - t * 0.14), wz + 0.004 + fz[i]], rx: r * (1 - t * 0.2), rz: r * (1 - t * 0.2), w: j === 0 ? bl(hb, fb, 0.35) : [fb, 1] }); }
    sk.tube({ rings, seg: 6, col, cap1: true });
  }
  const th = [];
  for (let j = 0; j <= 3; j++) { const t = j / 3; th.push({ c: [wx + pal * (0.008 + t * 0.018), wy - 0.024 - t * 0.056, wz + 0.04 + t * 0.022], rx: 0.0125 * (1 - t * 0.25), rz: 0.0125 * (1 - t * 0.25), w: W }); }
  sk.tube({ rings: th, seg: 6, col, cap0: true, cap1: true });
  for (let j = p0; j < sk.P.length; j += 3) { sk.P[j] = wx + (sk.P[j] - wx) * HAND_K; sk.P[j + 1] = wy + (sk.P[j + 1] - wy) * HAND_K; sk.P[j + 2] = wz + (sk.P[j + 2] - wz) * HAND_K; }
  if (o.watch != null && side > 0) sk.tube({ rings: [0.938, 0.914].map((y) => ({ c: [wx, y, wz], rx: 0.0345, rz: 0.039, w: [hb - 1, 1] })), seg: 10, col: (i, k) => (k === 2 || k === 3 ? o.watch : 0x1c1c20), cap0: true, cap1: true });
}

// ---------------------------------------------------------------- shoes
function shoe(sk, side, S) {
  const fb = side > 0 ? B.footL : B.footR, x0 = side * 0.092, W = [fb, 1], boot = S.t === 'boot', dress = S.t === 'dress', sole = S.sole ?? (dress ? 0x18181b : 0xf1f1ec), sh = dress ? 0.02 : boot ? 0.034 : 0.03;
  // rows along the foot: [z, half width, height]
  const rows = dress ? [[-0.088, 0.02, 0.05], [-0.08, 0.036, 0.085], [-0.04, 0.043, 0.1], [0.005, 0.045, 0.1], [0.05, 0.047, 0.078], [0.1, 0.048, 0.058], [0.15, 0.043, 0.046], [0.185, 0.032, 0.038], [0.2, 0.014, 0.03]]
    : [[-0.092, 0.022, 0.055], [-0.084, 0.04, 0.09], [-0.04, 0.046, boot ? 0.175 : 0.118], [0.012, 0.049, boot ? 0.175 : 0.118], [0.055, 0.052, boot ? 0.105 : 0.092], [0.105, 0.054, 0.07], [0.15, 0.051, 0.06], [0.182, 0.04, 0.052], [0.196, 0.02, 0.04]];
  const pts = (z, hw, h) => [[-0.72, 0], [0.72, 0], [1, sh * 0.4], [1, sh], [0.97, sh + (h - sh) * 0.5], [0.78, h * 0.94], [0.34, h], [-0.34, h], [-0.78, h * 0.94], [-0.97, sh + (h - sh) * 0.5], [-1, sh], [-1, sh * 0.4]].map(([fx, y]) => [x0 + fx * hw, y, z]);
  const rings = rows.map(([z, hw, h]) => { const p = pts(z, hw, h); return { c: [x0, h / 2, z], pt: (a) => p[Math.round(a)], w: W }; });
  const toe = S.toe ?? (dress ? null : lite(S.c, 0.25));
  sk.tube({ rings, ang: span(0, 11, 11), col: (i, k) => (k >= 10 || k <= 2 ? sole : !dress && !boot && i >= 3 && i <= 5 && (k === 5 || k === 6 || k === 7) ? S.lace ?? 0xf4f4f0 : i >= 6 && toe != null ? toe : boot && i === 2 && k > 3 && k < 10 ? dark(S.c, 0.25) : S.c), cap0: true, cap1: true });
  if (dress || boot) sk.tube({ rings: [0.001, sh + 0.004].map((y) => ({ c: [x0, y, -0.052], rx: 0.04, rz: 0.04, n: 3, w: W })), seg: 8, col: sole, cap0: true });
}

// ---------------------------------------------------------------- the head
// The head is a stack of rings. rows: [height above the neck joint, half width, front z, back z, z of the widest point]
const HEAD = prof([
  [-0.016, 0.010, 0.060, 0.040, 0.050], [-0.008, 0.024, 0.076, 0.022, 0.046], [0.004, 0.039, 0.0835, 0.004, 0.038], [0.018, 0.0505, 0.0875, -0.02, 0.026], [0.036, 0.0605, 0.0905, -0.052, 0.01],
  [0.06, 0.0675, 0.091, -0.079, 0.0], [0.085, 0.0715, 0.0885, -0.094, -0.004], [0.106, 0.0735, 0.087, -0.0995, -0.006], [0.126, 0.0755, 0.0915, -0.1005, -0.007], [0.15, 0.0765, 0.092, -0.0985, -0.008],
  [0.172, 0.0735, 0.0855, -0.09, -0.008], [0.192, 0.063, 0.068, -0.073, -0.007], [0.207, 0.046, 0.046, -0.05, -0.006], [0.217, 0.026, 0.022, -0.027, -0.004], [0.2225, 0.004, 0.002, -0.006, -0.002],
]);
const HY = 1.56, HEAD_ROWS = [-0.016, -0.008, 0.004, 0.018, 0.0295, 0.0365, 0.0435, 0.052, 0.062, 0.074, 0.086, 0.097, 0.106, 0.115, 0.1245, 0.134, 0.146, 0.16, 0.175, 0.19, 0.203, 0.213, 0.2195];
const HEAD_ANG = Array.from({ length: 40 }, (_, k) => { const t = k / 40; return TAU * t - 0.62 * Math.sin(TAU * t); });      // more columns on the face
const faceDz = (x, y, F) => -0.0075 * gs((Math.abs(x) - 0.031) / 0.0165) * gs((y - 0.106) / 0.0125) + 0.0036 * gs((y - 0.1265) / 0.009) * (1 - sstep(0.04, 0.066, Math.abs(x)))
  + 0.0055 * gs(x / 0.0115) * sstep(0.055, 0.075, y) * (1 - sstep(0.1, 0.128, y)) + 0.003 * gs((Math.abs(x) - 0.046) / 0.019) * gs((y - 0.078) / 0.021)
  + 0.0042 * gs(x / 0.029) * gs((y - 0.04) / 0.019) + 0.0034 * gs(x / 0.021) * gs((y - 0.004) / 0.013) * (F.jaw ?? 1);
/** A point on the head: a = angle round the head (0 is the nose), y = height above the neck joint, out = pushed out by this much. */
function headPt(a, y, F, out = 0) {
  const [w0, f, bk, zc] = HEAD(y), jw = y < 0.07 ? lerp(F.jaw ?? 1, 1, sstep(0.0, 0.07, y)) : 1, w = w0 * jw * (F.wide ?? 1), s = Math.sin(a), c = Math.cos(a);
  let x = w * spow(s, c > 0 ? 0.9 : 1), z = c >= 0 ? zc + (f - zc) * spow(c, 0.86) : zc + (zc - bk) * c, yy = y;
  if (c > 0) z += faceDz(x, y, F) * sstep(0, 0.35, c);
  if (out) { const dx = x, dy = y - 0.105, dz = z + 0.006, m = Math.hypot(dx, dy, dz) || 1; x += (dx / m) * out; yy += (dy / m) * out; z += (dz / m) * out; }
  return [x * HS, HY + yy * HS, z * HS];
}
const HS = 1.1;       // heads read better a touch large
/** The face surface at (x, y) in head units, lifted by `up`. */
function facePt(x, y, F, up = 0) {
  const [w0, f, , zc] = HEAD(y), jw = y < 0.07 ? lerp(F.jaw ?? 1, 1, sstep(0.0, 0.07, y)) : 1, w = w0 * jw * (F.wide ?? 1), s = clamp(x / w, -0.999, 0.999), a = Math.asin(Math.sign(s) * Math.abs(s) ** (1 / 0.9));
  return [x * HS, HY + y * HS, (zc + (f - zc) * Math.cos(a) ** 0.86 + faceDz(x, y, F) * sstep(0, 0.35, Math.cos(a)) + up) * HS];
}
function head(sk, A) {
  const F = A.face, W = [B.head, 1], skin = A.skin, lip = mixHex(mixHex(skin, 0xb4564e, A.fem ? 0.55 : 0.3), 0x000000, 0.06), ins = [0, HY + 0.1, 0], mask = A.mask;
  const rings = HEAD_ROWS.map((y) => ({ c: [0, HY + y * HS, 0], pt: (a) => headPt(a, y, F), w: W }));
  const stub = A.stubble ? dark(mixHex(skin, A.hair, 0.3), 0.08) : null;
  sk.tube({
    rings, ang: HEAD_ANG, ins, cap0: true, cap1: true,
    col: (i, k) => {
      const y = (HEAD_ROWS[i] + HEAD_ROWS[i + 1]) / 2, a = (HEAD_ANG[k] + HEAD_ANG[(k + 1) % 40] + (k === 39 ? TAU : 0)) / 2, c = Math.cos(a), x = Math.sin(a) * HEAD(y)[0];
      if (mask != null && y < 0.086 && y > -0.02) return mask;
      return skin;
    },
    sh: (i, k, p) => { const y = HEAD_ROWS[i], x = p[0] / HS, f = Math.cos(HEAD_ANG[k]), beard = stub != null ? 0.3 * (1 - sstep(0.04, 0.075, y)) * sstep(-0.5, 0.1, f) * (1 - 0.75 * gs(x / 0.016) * gs((y - 0.05) / 0.012)) * sstep(-0.012, 0.0, y) : 0; return (y < 0.0 ? 0.86 : 1) * (1 - beard) * (1 - 0.1 * gs((Math.abs(x) - 0.031) / 0.017) * gs((y - 0.108) / 0.013) * (f > 0 ? 1 : 0)); },
  });
  // nose
  const nose = [[0.12, 0.0055, 0.0015], [0.104, 0.0075, 0.006], [0.088, 0.0105, 0.011], [0.074, 0.0145, 0.0175], [0.065, 0.0165, 0.0195], [0.0585, 0.0155, 0.0115], [0.0545, 0.011, 0.001]];
  sk.patch(nose.map(([y, w, h]) => [-1, -0.55, 0, 0.55, 1].map((t) => facePt(t * w, y, F, h * (1 - t * t) ** 0.8))), (j) => (j >= 4 ? dark(mixHex(skin, 0x9a4a3a, 0.12), 0.14) : skin), W, ins, 1);
  // mouth: an upper lip with a dip in the middle, a fuller lower lip, a dark line between
  if (mask == null) {
    const mw = 0.0215 * (F.wide ?? 1), my = 0.0372, N = 10, up = [[], []], lo = [[], []], ln = [[], []];
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * 2 - 1, x = t * mw, e = Math.max(0, 1 - t * t), cor = 0.0012 * t * t;
      const yT = my + cor + 0.0048 * e ** 0.7 * (1 - 0.3 * gs(t / 0.16)) * (A.fem ? 1.15 : 1), yB = my + cor - 0.0066 * e ** 0.6 * (A.fem ? 1.15 : 1);
      up[0].push(facePt(x, my + cor + 0.0004, F, 0.0012)); up[1].push(facePt(x, yT, F, 0.0008));
      lo[0].push(facePt(x, yB, F, 0.0008)); lo[1].push(facePt(x, my + cor - 0.0004, F, 0.0016));
      ln[0].push(facePt(x * 1.08, my + cor * 1.2 - 0.0008, F, 0.0019)); ln[1].push(facePt(x * 1.08, my + cor * 1.2 + 0.0008, F, 0.0019));
    }
    sk.patch(up, dark(lip, 0.14), W, ins); sk.patch(lo, lip, W, ins); sk.patch(ln, dark(lip, 0.6), W, ins);
  }
  // ears
  if (!(A.hat && (A.hat.t === 'hood' || A.hat.t === 'helmet'))) for (const s of [1, -1]) sk.blob([s * 0.0765 * (F.wide ?? 1) * HS, HY + 0.097 * HS, -0.012 * HS], [0.0075, 0.027, 0.0165], skin, W, { u: 8, v: 6, rot: new THREE.Euler(0.12, s * -0.5, s * -0.12), col: (u) => (u[0] * s > 0.25 && Math.abs(u[1]) < 0.6 ? dark(mixHex(skin, 0x9a4a3a, 0.18), 0.12) : skin) });
  if (A.shades == null) {
    // eyes: white, iris, pupil, a glint, and a dark upper lid
    for (const s of [1, -1]) {
      const ex = s * 0.0315, ey = 0.1065, ew = 0.0128, eh = 0.0064 * (F.eye ?? 1);
      const fan = (cx, cy, rx, ry, up, hex, n = 12, lo = 0, hi = TAU) => { const g = [[], []]; for (let i = 0; i <= n; i++) { const a = lerp(lo, hi, i / n); g[0].push(facePt(cx, cy, F, up)); g[1].push(facePt(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, F, up)); } sk.patch(g, hex, W, ins); };
      fan(ex, ey, ew, eh, 0.0012, 0xf3f1ec, 14);
      fan(ex - s * 0.0012, ey - 0.0004, 0.0058, Math.min(0.0058, eh * 0.98), 0.0019, A.eyes ?? 0x4a3524);
      fan(ex - s * 0.0012, ey - 0.0004, 0.0029, 0.0029, 0.0024, 0x0c0c0e, 8);
      fan(ex - s * 0.0012 + 0.002, ey + 0.0022, 0.0011, 0.0011, 0.0028, 0xffffff, 6);
      const lid = [[], []]; for (let i = 0; i <= 10; i++) { const a = lerp(-0.12, PI + 0.12, i / 10), c = Math.cos(a), q = Math.sin(a); lid[0].push(facePt(ex + c * ew * 1.04, ey + q * eh * 0.98, F, 0.0029)); lid[1].push(facePt(ex + c * ew * 1.12, ey + q * eh * 1.3 + 0.0012, F, 0.0033)); }
      sk.patch(lid, A.fem ? 0x1a1414 : dark(skin, 0.55), W, ins);
      // eyebrow
      const br = [[], []], bc = dark(A.brow ?? A.hair, 0.2);
      for (let i = 0; i <= 6; i++) { const t = i / 6, x = s * lerp(0.0115, 0.0505, t), y = 0.1245 + Math.sin(t * PI * 0.8) * 0.0042 - t * 0.0012 + (F.brow ?? 0) * (1 - t) * 0.004, th = lerp(0.0036, 0.0014, t) * (A.fem ? 0.7 : 1); br[0].push(facePt(x, y - th, F, 0.0022)); br[1].push(facePt(x, y + th, F, 0.0026)); }
      sk.patch(br, bc, W, ins);
    }
  }
}

// ---------------------------------------------------------------- hair and hats
const HLINE = prof([[0, 0.17], [0.6, 0.166], [1.0, 0.14], [1.3, 0.105], [1.5, 0.095], [1.75, 0.118], [2.1, 0.085], [2.6, 0.05], [PI, 0.045]]);
const absA = (a) => { const q = a > PI ? TAU - a : a; return q; };
/** A layer over the scalp. line(a): where it starts, thick(a, t): how deep (t = 0 at the edge, 1 at the crown). */
function scalp(sk, A, line, thick, col, o = {}) {
  const F = A.face, rows = o.rows || 7, W = [B.head, 1], g = [], top = o.top ?? 0.2215;
  for (let j = -1; j <= rows; j++) {
    const row = [];
    for (let k = 0; k <= 40; k++) { const a = HEAD_ANG[k % 40] + (k === 40 ? TAU : 0), aa = absA(HEAD_ANG[k % 40]), t = Math.max(0, j) / rows, y = lerp(line(aa), top, t ** (o.pw || 0.85)); row.push(headPt(a, y, F, j < 0 ? 0.0005 : thick(aa, t, k))); }
    g.push(row);
  }
  if (!o.open) { const last = g[g.length - 1], c = [0, 0, 0]; for (let k = 0; k < 40; k++) { c[0] += last[k][0] / 40; c[1] += last[k][1] / 40; c[2] += last[k][2] / 40; } g.push(last.map(() => c)); }
  sk.patch(g, typeof col === 'function' ? col : (j, i) => (o.plain ? col : mixHex(col, hash(i * 7.3 + j * 3.1) > 0.5 ? 0xffffff : 0x000000, 0.035 + 0.05 * hash(i + j * 11))), W, [0, HY + 0.1 * HS, 0], o.sh ?? 1);
}
function hair(sk, A) {
  const st = A.hairStyle, c = A.hair, hat = A.hat && A.hat.t, F = A.face, W = [B.head, 1];
  if (st === 'bald' || hat === 'hood' || hat === 'helmet') return;
  const edge = (t) => sstep(0, 0.16, t), under = hat ? 0.4 : 1;
  const T = {
    buzz: () => 0.0035, short: (a, t) => (0.007 + 0.011 * sstep(0.2, 0.75, t) + 0.006 * gs(a / 0.7) * sstep(0.1, 0.5, t)) * edge(t), fade: (a, t) => (0.002 + 0.02 * sstep(0.45, 0.8, t)) * edge(t) + 0.004 * gs(a / 0.6) * sstep(0.3, 0.7, t),
    slick: (a, t) => (0.006 + 0.008 * sstep(0.1, 0.6, t) + 0.006 * sstep(1.6, 2.6, a) * sstep(0.1, 0.7, t)) * edge(t), curly: (a, t, k) => (0.016 + 0.014 * sstep(0.1, 0.6, t) + 0.006 * hash(k * 3.7 + Math.round(t * 7) * 9.1)) * sstep(0, 0.1, t),
    afro: (a, t, k) => (0.034 + 0.022 * sstep(0.05, 0.6, t) + 0.006 * hash(k * 3.7 + Math.round(t * 7) * 9.1)) * sstep(0, 0.12, t), long: (a, t) => (0.009 + 0.01 * sstep(0.15, 0.7, t)) * edge(t) + 0.008 * sstep(1.2, 2.0, a) * sstep(0, 0.3, t),
    pony: (a, t) => (0.006 + 0.007 * sstep(0.2, 0.7, t)) * edge(t), bun: (a, t) => (0.006 + 0.007 * sstep(0.2, 0.7, t)) * edge(t), bob: (a, t) => (0.01 + 0.011 * sstep(0.15, 0.7, t)) * edge(t) + 0.01 * sstep(1.1, 1.9, a) * sstep(0, 0.3, t),
  };
  const th = T[st] || T.short, col = st === 'buzz' ? mixHex(A.skin, c, 0.62) : c;
  const line = st === 'afro' || st === 'curly' ? (a) => HLINE(a)[0] - 0.004 : st === 'long' || st === 'bob' ? (a) => HLINE(a)[0] - 0.012 * sstep(1.1, 1.7, a) : (a) => HLINE(a)[0];
  scalp(sk, A, line, (a, t, k) => th(a, t, k) * (hat ? Math.min(1, under + (1 - sstep(0.15, 0.4, t))) : 1), col, { plain: st === 'buzz', rows: st === 'afro' || st === 'curly' ? 9 : 7 });
  const drape = (y1, thick, lo, tip) => {        // a curtain of hair down the back and sides
    const ang = span(lo, TAU - lo, 14), rings = ys(0.125, y1, 0.03).map((y) => ({ c: [0, HY + y * HS, -0.02], w: y > 0.0 ? W : bl(B.head, B.chest, clamp(-y / 0.1, 0, 1) * tip), pt: (a) => {
      const yy = Math.max(y, 0.03), p = headPt(a, yy, F, thick * (0.6 + 0.4 * sstep(0.125, 0.06, y))), sag = y < 0.03 ? 0.03 - y : 0;
      return [p[0] * (1 + sag * 0.8), p[1] - sag * HS, p[2] - sag * 0.12 - (Math.cos(a) < -0.5 ? sag * 0.1 : 0)];
    } }));
    sk.tube({ rings, ang, arc: true, ins: [0, HY, 0.0], col: (i, k) => mixHex(c, hash(k * 5.1) > 0.5 ? 0xffffff : 0x000000, 0.04 + 0.05 * hash(k + i * 7)), cap1: null });
  };
  if (st === 'long') drape(-0.15, 0.02, 1.2, 0.7);
  if (st === 'bob') drape(-0.035, 0.024, 1.05, 0.2);
  if (st === 'pony') { const r = []; for (let j = 0; j <= 6; j++) { const t = j / 6; r.push({ c: [0, HY + (0.165 - t * 0.2 - t * t * 0.06) * HS, (-0.1 - Math.sin(t * PI) * 0.045 - t * 0.02) * HS], rx: lerp(0.024, 0.012, t), rz: lerp(0.024, 0.012, t), w: bl(B.head, B.chest, t * 0.5) }); } sk.tube({ rings: r, seg: 8, col: c, cap0: true, cap1: true }); sk.blob([0, HY + 0.166 * HS, -0.098 * HS], [0.014, 0.014, 0.012], A.tie2 ?? dark(c, 0.4), W, { u: 8, v: 4 }); }
  if (st === 'bun') sk.blob([0, HY + 0.2 * HS, -0.075 * HS], [0.034, 0.03, 0.034], c, W, { u: 10, v: 6 });
}
function hat(sk, A) {
  const H = A.hat; if (!H) return;
  const F = A.face, W = [B.head, 1], c = H.c, ins = [0, HY + 0.1 * HS, 0];
  if (H.t === 'cap' || H.t === 'capback') {
    const flip = H.t === 'capback', rel = (a) => (flip ? PI - a : a), bandY = (a) => lerp(0.139, 0.104, sstep(0.5, 2.4, rel(a))) + (flip ? 0.012 * gs((a - PI) / 0.5) : 0);
    scalp(sk, A, bandY, (a, t) => 0.0075 + 0.006 * sstep(0, 0.6, t) + 0.007 * gs(rel(a) / 0.75) * gs((t - 0.35) / 0.35), (j, i) => (j <= 1 ? dark(c, 0.12) : c), { rows: 6, plain: true, pw: 0.8 });
    const ang = span(-0.92, 0.92, 12), ext = [0, 0.03, 0.058, 0.074], rings = ext.map((e) => ({ c: [0, HY + 0.08 * HS, 0], w: W, pt: (a) => { const p = headPt(flip ? a + PI : a, bandY(flip ? PI : 0) - 0.002 + 0.006 * (a / 0.92) ** 2 * 0 + (bandY(Math.abs(a)) - bandY(0)) * (flip ? 0 : 1), F, 0.006), k = Math.cos((a / 0.92) * PI / 2) ** 0.6; return [p[0] * (1 + e * 0.6), p[1] - (e / 0.074) ** 2 * 0.016 - (a / 0.92) ** 2 * 0.006, p[2] + (flip ? -1 : 1) * e * k * HS]; } }));
    sk.tube({ rings, ang, arc: true, ins: [0, HY - 0.2, 0], col: H.c2 ?? dark(c, 0.1) });
    sk.blob([0, HY + 0.234 * HS, -0.006], [0.0085, 0.004, 0.0085], dark(c, 0.15), W, { u: 6, v: 3 });
  } else if (H.t === 'beanie') {
    const bandY = (a) => lerp(0.132, 0.1, sstep(0.4, 2.2, a));
    scalp(sk, A, bandY, (a, t) => 0.011 + 0.006 * sstep(0.4, 1, t), (j, i) => (i % 2 ? c : dark(c, 0.07)), { rows: 6, plain: true, top: 0.232 });
    scalp(sk, A, bandY, (a, t) => 0.0185, (j, i) => (i % 2 ? dark(c, 0.14) : dark(c, 0.22)), { rows: 2, plain: true, top: 0.165, pw: 1.6 });
  } else if (H.t === 'police') {
    const bandY = (a) => lerp(0.138, 0.112, sstep(0.5, 2.4, a)), by = bandY(0);
    scalp(sk, A, bandY, () => 0.0075, H.band ?? 0x15171c, { rows: 3, plain: true, top: 0.176, pw: 1.4 });
    const rr = [[0.164, 1.05, 0], [0.186, 1.27, 0.006], [0.2, 1.3, 0.012], [0.208, 1.2, 0.014]].map(([y, s, lift]) => ({ c: [0, HY + y * HS, 0], w: W, pt: (a) => { const p = headPt(a, 0.14, F, 0.007); return [p[0] * s, HY + (y + lift * Math.max(0, Math.cos(a))) * HS, p[2] * s - 0.004]; } }));
    sk.tube({ rings: rr, ang: HEAD_ANG, col: c, cap1: true });
    const ang = span(-0.8, 0.8, 10), rings = [0, 0.024, 0.044].map((e) => ({ c: [0, HY, 0], w: W, pt: (a) => { const p = headPt(a, by + 0.004, F, 0.007), k = Math.cos((a / 0.8) * PI / 2) ** 0.7; return [p[0] * (1 + e * 0.5), p[1] - (e / 0.044) * 0.016, p[2] + e * k * HS]; } }));
    sk.tube({ rings, ang, arc: true, ins: [0, HY - 0.2, 0], col: 0x0e0f12 });
    if (H.badge != null) sk.blob(headPt(0, 0.166, F, 0.013), [0.011, 0.013, 0.004], H.badge, W, { u: 6, v: 4 });
  } else if (H.t === 'helmet') {
    const bandY = (a) => lerp(0.146, 0.074, sstep(0.55, 1.5, a)) + 0.012 * sstep(1.9, 2.6, a);
    scalp(sk, A, bandY, (a, t) => 0.019 + 0.004 * sstep(0, 0.25, t), (j) => (j === 0 ? dark(c, 0.3) : c), { rows: 7, plain: true, top: 0.232 });
    for (const s of [1, -1]) sk.blob(headPt(s * 0.36, 0.172, F, 0.027), [0.024, 0.016, 0.008], 0x1c2d3d, W, { u: 8, v: 4, n: 3, rot: new THREE.Euler(-0.25, s * 0.36, 0) });
    scalp(sk, A, () => 0.162, () => 0.0235, 0x0c0d10, { rows: 1, plain: true, top: 0.182, pw: 1 });
  } else if (H.t === 'hood') {
    const line = (a) => (a < 1.02 ? 0.186 - 0.01 * (a / 1.02) ** 2 : a < 1.3 ? lerp(0.176, -0.012, sstep(1.02, 1.3, a)) : -0.022);
    scalp(sk, A, line, (a, t) => (0.02 + 0.016 * sstep(1.4, 2.6, a) * (1 - t * 0.6) + 0.007 * gs(t / 0.12)) * (0.4 + 0.6 * sstep(0, 0.08, t)), (j, i) => (j <= 0 ? dark(c, 0.2) : c), { rows: 9, plain: true, top: 0.236 });
    sk.tube({ rings: [[1.575, 0.09, 0.074, 0.104], [1.525, 0.125, 0.088, 0.112], [1.478, 0.145, 0.094, 0.114]].map(([y, rx, rz, rb]) => ({ c: [0, y, -0.012], rx, rz, rb, w: y > 1.54 ? bl(B.head, B.neck, 0.5) : bl(B.neck, B.chest, 0.6) })), seg: 16, col: c });
  }
}

// ---------------------------------------------------------------- clothes
const TOPS = {
  tee: { hem: 0.94, ease: 0.007, hang: 0.9, sleeve: 1.285, se: 0.01, nf: 1.468 }, polo: { hem: 0.94, ease: 0.007, hang: 0.93, sleeve: 1.275, se: 0.01, collar: 'fold', nf: 1.44 }, long: { hem: 0.94, ease: 0.007, hang: 0.93, sleeve: 0.912, se: 0.007, nf: 1.47 },
  hoodie: { hem: 0.905, ease: 0.016, hang: 0.985, sleeve: 0.915, se: 0.014, rib: 1, zip: 0, nf: 1.475 }, bomber: { hem: 0.945, ease: 0.016, hang: 0.98, sleeve: 0.915, se: 0.015, rib: 1, zip: 1, collar: 'stand', nf: 1.46 },
  track: { hem: 0.93, ease: 0.012, hang: 0.96, sleeve: 0.912, se: 0.011, rib: 1, zip: 1, collar: 'stand', nf: 1.46 }, suit: { hem: 0.862, ease: 0.01, hang: 0, sleeve: 0.925, se: 0.01, collar: 'lapel', nf: 1.5 },
  shirt: { hem: 0.915, ease: 0.013, hang: 0.97, sleeve: 1.27, se: 0.015, collar: 'fold', open: 1, nf: 1.5 }, uniform: { hem: 1.0, ease: 0.006, hang: 0, sleeve: 1.275, se: 0.011, collar: 'fold', tuck: 1, nf: 1.45 },
  jacket: { hem: 0.925, ease: 0.015, hang: 0.97, sleeve: 0.915, se: 0.013, zip: 1, collar: 'fold', nf: 1.455 }, dress: { hem: 0.6, ease: 0.006, hang: 0, sleeve: 1.36, se: 0.006, nf: 1.43 },
};
function clothes(sk, A, D) {
  const top = A.top, T = TOPS[top.t] || TOPS.tee, bot = A.bot, skin = A.skin, X = A.extra || {}, tc = top.c, c2 = top.c2 ?? dark(tc, 0.18);
  // ---- trousers, shorts or a skirt
  const fit = bot.t === 'cargo' ? 0.02 : bot.t === 'jeans' ? 0.011 : bot.t === 'slim' ? 0.006 : 0.013, short = bot.t === 'shorts', skirt = bot.t === 'skirt', none = top.t === 'dress';
  const legEnd = short ? 0.6 : skirt || none ? 0.82 : 0.105, bc = bot.c, seam = dark(bc, 0.16);
  const waist = T.tuck || X.belt != null ? 1.04 : 1.02;
  const legE = (y) => 0.006 + fit * lerp(0.45, bot.t === 'slim' ? 0.5 : 1, sstep(0.72, 0.22, y)) + (bot.t === 'cargo' && y > 0.58 && y < 0.72 ? 0.012 : 0);
  const seat = (y, rx, rf, rb) => { const t = sstep(0.985, 0.9, y); return [rx, rf - t * Math.max(0, rf - (D.leg(y)[1] + legE(y) - 0.022)), rb]; };
  if (!none) shell(sk, D, 0.845, waist, { ease: 0.006 + fit * 0.4, flatLow: !skirt, shape: skirt ? null : seat, cap0: true, cap1: true, step: 0.035, col: (b, y, k) => (b === 0 && y < 0.99 ? seam : (b === 9 || b === 8) && y > 0.9 && y < 0.985 && !skirt ? seam : b === 4 && y > 0.94 && !skirt ? seam : bc) });
  for (const s of [1, -1]) {
    if (!skirt && !none) legTube(sk, D, s, 0.972, legEnd, { ease: legE, col: (y, o) => (o && X.stripe != null ? X.stripe : bot.t === 'cargo' && o && y > 0.58 && y < 0.72 ? dark(bc, 0.14) : y < legEnd + 0.03 ? dark(bc, 0.1) : bc) });
    if (short || skirt || none) {
      const sock = A.shoes.sock;
      legTube(sk, D, s, short ? 0.66 : 0.9, 0.09, { col: (y) => (sock != null && y < (A.shoes.t === 'boot' ? 0.26 : 0.19) ? sock : skin) });
    }
    shoe(sk, s, A.shoes);
  }
  if (skirt) { const Y = ys(1.02, bot.len ?? 0.56, 0.06); sk.tube({ rings: Y.map((y) => { const t = (1.02 - y) / 0.46, [rx, rf, rb] = D.torso(Math.max(y, 0.9)); return { c: [0, y, 0], rx: rx + 0.012 + t * 0.045, rz: rf + 0.012 + t * 0.03, rb: rb + 0.012 + t * 0.03, n: 2.2, w: (k, a) => (y > 0.9 ? [B.hips, 1] : [B.hips, 0.45, Math.sin(a) > 0 ? B.thighL : B.thighR, 0.55]) }; }), seg: 18, col: (i, k) => (k % 3 === 0 ? dark(bc, 0.08) : bc) }); }
  if (X.belt != null && T.tuck) { shell(sk, D, 0.998, 1.036, { ease: 0.0165, step: 0.02, col: () => X.belt }); sk.blob([0, 1.017, D.torso(1.017)[1] + 0.017], [0.02, 0.016, 0.006], X.buckle ?? 0xb9bdc4, [B.hips, 1], { u: 8, v: 4, n: 5 }); }

  // ---- the top
  const lapel = T.collar === 'lapel', vTop = 1.5, btn = 1.13, bare = A.mask ?? skin, low = (T.nf ?? 1.468) < 1.46, crew = !T.collar && !T.open && top.t !== 'dress';
  const neckY = crew ? (b) => (b <= 1 ? 1.452 : b <= 3 ? 1.478 : 1.49) : top.t === 'dress' ? (b) => (b <= 2 ? 1.452 : b <= 4 ? 1.478 : 1.49) : (b) => (low && b === 0 ? 1.452 : b <= (low ? 2 : 3) ? 1.478 : 1.49), rib = top.t === 'dress' ? dark(tc, 0.14) : null;
  const LA = lapel ? (y) => lerp(0.03, 0.4, sstep(btn, 1.44, y)) : T.open ? (y) => lerp(0.02, 0.25, sstep(1.33, 1.46, y)) : null, tA = lapel ? (y) => Math.min(0.15, LA(y) * 0.5) : T.zip != null ? () => 0.013 : T.open ? (y) => LA(y) * 0.5 : null;
  const inner = lapel ? (X.shirt ?? 0xf2f2ee) : T.open ? skin : null, zipC = T.zip ? 0xb8bcc4 : dark(tc, 0.3), yoke = top.yoke, pat = top.pat;
  const topCol = (b, y, k, i) => {
    if (y > neckY(b)) return lapel && b <= 2 ? inner : bare;
    if (rib != null && y > neckY(b) - 0.027) return rib;
    if (lapel && y > btn - 0.01) { if (b === 0) return X.tie ?? inner; if (b === 1) return inner; if (b === 2) return dark(tc, 0.16); }
    if (lapel && b === 0 && y < btn && y > T.hem + 0.02) return dark(tc, 0.12);
    if (top.t === 'polo' && b === 0 && y > 1.375) return dark(tc, 0.1);
    if (T.open && y > 1.33 && b <= 1) return inner;
    if (T.open && b === 0) return dark(tc, 0.1);
    if (T.zip != null && b === 0) return zipC;
    if (T.rib && y < T.hem + 0.045) return (k % 2 ? dark(c2, 0.05) : c2);
    if (top.t === 'hoodie' && b <= 3 && y > 1.0 && y < 1.13) return dark(tc, 0.09);
    if (X.apron != null && b <= 4 && y < 1.34) return b === 4 || y > 1.325 ? dark(X.apron, 0.15) : X.apron;
    if (X.strap != null && (b === 3) && y > 1.1) return X.strap;
    if (yoke != null && y > 1.33) return yoke;
    if (top.band != null && y > 1.2 && y < 1.27) return top.band;
    if (pat != null && hash(k * 3.3 + i * 7.7) > 0.58) return pat;
    return tc;
  };
  const over = T.tuck ? 0 : Math.max(0, 0.006 + fit * 0.4 + 0.009 - T.ease);
  shell(sk, D, T.hem, vTop, { ease: (y) => T.ease + over * (1 - sstep(1.03, 1.08, y)) - (T.rib && y < T.hem + 0.045 ? 0.002 : 0) + (lapel && y < 0.96 ? (0.96 - y) * 0.1 : 0), hang: T.hang, tA, LA, col: topCol, must: [1.0, 1.13, 1.27, 1.33, 1.425, 1.452, 1.478, 1.49] });
  if (top.t === 'polo') for (const y of [1.395, 1.43]) sk.blob([0, y, surfZ(D, 0, y, T.ease) + 0.002], [0.0065, 0.0065, 0.003], c2, [B.chest, 1], { u: 6, v: 3, n: 3 });      // placket buttons
  if (top.t === 'dress') { const Y = ys(0.99, T.hem, 0.06); sk.tube({ rings: Y.map((y) => { const t = (0.99 - y) / 0.4, [rx, rf, rb] = D.torso(Math.max(y, 0.9)); return { c: [0, y, 0], rx: rx + 0.01 + t * 0.03, rz: rf + 0.01 + t * 0.02, rb: rb + 0.01 + t * 0.02, n: 2.2, w: (k, a) => (y > 0.9 ? [B.hips, 1] : [B.hips, 0.45, Math.sin(a) > 0 ? B.thighL : B.thighR, 0.55]) }; }), seg: 18, col: tc }); }
  // sleeves and bare arms
  const longS = T.sleeve < 1.0, sc = top.sleeve ?? tc;
  for (const s of [1, -1]) {
    if (!longS) armTube(sk, D, s, T.sleeve + 0.04, 0.89, { col: () => skin });
    armTube(sk, D, s, ARM_TOP, T.sleeve, { ease: (y) => T.se + (lapel && y > 1.4 ? 0.006 : 0) - (T.rib && y < 0.965 ? 0.008 : 0), col: (y, o) => (o && X.stripe != null ? X.stripe : T.rib && y < 0.965 ? c2 : !longS && y < T.sleeve + 0.025 ? dark(sc, 0.12) : X.patch != null && y > 1.36 && y < 1.41 && o ? X.patch : sc) });
    if (lapel) armTube(sk, D, s, 0.94, 0.902, { ease: 0.005, col: () => inner });
    hand(sk, s, skin, { glove: X.gloves, watch: X.watch });
  }
  // necklines and collars
  const nk = (y, e, o = {}) => ({ c: [0, y, -0.009 + (o.z || 0)], rx: 0.06 + e, rz: 0.057 + e, rb: 0.062 + e, w: y > 1.495 ? bl(B.neck, B.chest, 0.4) : [B.chest, 1] });
  if (crew) { const yN = (a) => lerp(1.497, 1.463, Math.max(0, Math.cos(a)) ** 2), edge = (dy, e) => ({ pt: (a) => surf(D, a, yN(a) + dy, T.ease + e), w: (k, a) => wTorso(yN(a) + dy) }); sk.tube({ rings: [edge(0.012, 0.003), edge(0, 0.0075), edge(-0.0135, 0.003)], ang: even(24), ins: [0, 1.36, -0.01], col: dark(tc, 0.16) }); }
  if (T.collar === 'fold') { const a = span(0.42, TAU - 0.42, 14), yC = (q) => 1.4935 - 0.043 * Math.max(0, Math.cos(q)) ** 1.5 - 0.008 * Math.max(0, -Math.cos(q)); sk.tube({ rings: [nk(1.512, 0.004), nk(1.5, 0.018), { pt: (q) => surf(D, q, yC(q), T.ease + 0.008), w: [B.chest, 1] }], ang: a, arc: true, ins: [0, 1.4, 0], col: T.tuck || top.t === 'polo' ? c2 : dark(tc, 0.06) }); }
  if (T.collar === 'stand') sk.tube({ rings: [nk(1.452, 0.036), nk(1.495, 0.017), nk(1.516, 0.014)], ang: span(0.16, TAU - 0.16, 14), arc: true, ins: [0, 1.4, 0], col: (i, k) => (k % 2 ? c2 : dark(c2, 0.06)) });
  if (lapel) { sk.tube({ rings: [nk(1.455, 0.045), nk(1.49, 0.02), nk(1.502, 0.016)], ang: span(0.75, TAU - 0.75, 12), arc: true, ins: [0, 1.4, 0], col: dark(tc, 0.1) }); sk.tube({ rings: [nk(1.474, 0.016), nk(1.5, 0.008), nk(1.518, 0.006)], ang: span(0.3, TAU - 0.3, 12), arc: true, ins: [0, 1.4, 0], col: inner }); if (X.tie != null) sk.blob([0, 1.468, 0.058], [0.017, 0.016, 0.011], dark(X.tie, 0.08), [B.chest, 1], { u: 6, v: 4 }); }
  if (top.t === 'hoodie' && !(A.hat && A.hat.t === 'hood')) sk.blob([0, 1.468, -0.098], [0.118, 0.07, 0.062], tc, [B.chest, 1], { u: 12, v: 6, n: 2.4, col: (u) => (u[1] > 0.55 ? dark(tc, 0.2) : tc) });
  if (top.t === 'hoodie') for (const s of [1, -1]) sk.tube({ rings: [1.452, 1.4, 1.335].map((y, j) => ({ c: [s * 0.03, y, D.torso(y)[1] * 0.93 + 0.019 - j * 0.002], rx: 0.0042, rz: 0.0042, w: [B.chest, 1] })), seg: 5, col: X.cord ?? 0xe9e9e4, cap1: true });
  // ---- extras
  if (X.vest != null) {
    shell(sk, D, 1.05, 1.43, { ease: 0.027, n: 3.2, step: 0.05, cap0: null, col: (b, y, k) => (b === 0 && y > 1.2 ? dark(X.vest, 0.25) : b === 5 || b === 6 ? dark(X.vest, 0.2) : X.vest), shape: (y, rx, rf, rb) => [rx * (y > 1.36 ? 0.86 : 0.97), rf, rb] });
    for (const s of [1, -1]) for (const y of [1.11, 1.19]) sk.blob([s * 0.075, y, D.torso(y)[1] + 0.045], [0.036, 0.032, 0.02], dark(X.vest, 0.12), wTorso(y), { u: 8, v: 4, n: 5 });
    if (X.label != null) sk.blob([0, 1.34, D.torso(1.34)[1] + 0.034], [0.075, 0.019, 0.004], X.label, [B.chest, 1], { u: 8, v: 4, n: 6 });
  }
  if (X.badge != null) sk.blob([0.085, 1.345, D.torso(1.345)[1] * 0.93 + T.ease + 0.006], [0.015, 0.018, 0.004], X.badge, [B.chest, 1], { u: 6, v: 4 });
  if (X.radio != null) sk.blob([-0.1, 1.4, D.torso(1.4)[1] * 0.9 + 0.012], [0.014, 0.026, 0.011], X.radio, [B.chest, 1], { u: 6, v: 4, n: 5 });
  if (X.holster != null) { sk.blob([-0.172, 0.955, 0.012], [0.022, 0.06, 0.034], X.holster, [B.hips, 0.6, B.thighR, 0.4], { u: 8, v: 4, n: 4 }); sk.blob([0.15, 1.0, 0.07], [0.022, 0.03, 0.018], X.holster, [B.hips, 1], { u: 8, v: 4, n: 5 }); }
  if (X.pads != null) for (const s of [1, -1]) sk.blob([s * 0.092, 0.5, 0.05], [0.046, 0.06, 0.03], X.pads, bl(s > 0 ? B.thighL : B.thighR, s > 0 ? B.shinL : B.shinR, 0.55), { u: 8, v: 5, n: 3 });
  if (X.chain != null) { const r = []; for (let j = 0; j <= 14; j++) { const a = (j / 14) * PI, x = Math.cos(a) * 0.066, y = 1.488 - Math.sin(a) * 0.118; r.push({ c: [x, y, surfZ(D, x, y, T.ease + 0.0045)], rx: 0.0042, rz: 0.0042, u: [0, 1, 0], v: [0, 0, 1], w: [B.chest, 1] }); } sk.tube({ rings: r, seg: 5, col: X.chain }); }
  if (X.pack != null) { sk.blob([0, 1.27, -D.torso(1.27)[2] - 0.062], [0.125, 0.165, 0.07], X.pack, [B.chest, 0.7, B.spine, 0.3], { u: 12, v: 7, n: 3.4, col: (u) => (u[1] < -0.25 && u[2] < 0 ? dark(X.pack, 0.18) : X.pack) }); }
  if (A.shades != null) { const F = A.face, W = [B.head, 1]; for (const s of [1, -1]) sk.blob(facePt(s * 0.0325, 0.1055, F, 0.0075), [0.0205, 0.0125, 0.0035], A.shades, W, { u: 10, v: 4, n: 3, rot: new THREE.Euler(0, s * 0.3, 0) }); sk.blob(facePt(0, 0.109, F, 0.009), [0.012, 0.0028, 0.0028], dark(A.shades, 0.2), W, { u: 6, v: 3 }); for (const s of [1, -1]) sk.blob([s * 0.0715 * HS, HY + 0.109 * HS, 0.022 * HS], [0.002, 0.0028, 0.044], dark(A.shades, 0.2), W, { u: 5, v: 3, n: 4 }); }
}
function neck(sk, A) {
  const r = [[1.45, 0.064, 0.058, -0.012], [1.49, 0.058, 0.056, -0.01], [1.53, 0.055, 0.055, -0.004], [1.57, 0.055, 0.057, 0.004], [1.605, 0.052, 0.053, 0.008]].map(([y, rx, rz, z], i) => ({ c: [0, y, z], rx: rx * (A.fem ? 0.88 : 1) * (1 + (A.bulk || 0) * 0.1), rz: rz * (A.fem ? 0.9 : 1), w: i === 0 ? [B.chest, 1] : i === 1 ? bl(B.chest, B.neck, 0.6) : i === 2 ? [B.neck, 1] : bl(B.neck, B.head, i === 3 ? 0.6 : 1) }));
  sk.tube({ rings: r, seg: 12, col: A.mask ?? A.skin, sh: (i) => (i >= 3 ? 0.84 : 0.94) });
}

/** The whole figure for a look, as one skinned geometry. */
export function buildBody(A) {
  const sk = new Skin(), D = dims(A);
  clothes(sk, A, D); neck(sk, A); head(sk, A); hair(sk, A); hat(sk, A);
  return sk.build();
}
export { headPt, HS, HY };
