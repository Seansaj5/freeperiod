// What stands in the port whatever road you are on: ships, cranes, quays, the airfield. It is placed once, by east and north, when the
// kit is built, and stays; the road chunks dress what is right beside them (fl-port-road.js).
import * as THREE from 'three';
import { SLOTS } from '../gfx-slots.js';
import { Faces, S, surfaceMaterial } from '../surface.js';
import { light } from '../shade.js';
import { radialTexture } from '../gfx.js';
import { Stock } from './west-stock.js';
import { dotGeometry } from './west.js';
import { streak, streakMaterial } from './keys-sea.js';

export const RAD = Math.PI / 180;

/** The Stock of the port: one more slot than there are chunks, for what never goes away, and big things that keep their detail for longer. */
export class PortStock extends Stock {
  constructor(x, kit) { super(x, { ...kit, slots: SLOTS + 1 }); this.big = []; }
  /** Whatever was placed last is big: fine up to `near` metres from its skin, half way up to `mid`. */
  mark(near, mid) { const id = this.slots[SLOTS].ids.at(-1); if (id !== undefined) this.big.push(id, near, mid); }
  update(cam) {
    super.update(cam); if (!this.batches) return;
    const { ball, lv, big } = this, k = this.x.hi ? Math.pow(this.x.graphics.sceneryScale, 0.6) : 0.5;
    for (let i = 0; i < big.length; i += 3) { const id = big[i], o = id * 4, d = Math.max(0, Math.hypot(ball[o] - cam.x, ball[o + 1] - cam.y, ball[o + 2] - cam.z) - ball[o + 3] * 0.8) / k; lv[id] = d < big[i + 1] ? 2 : d < big[i + 2] ? 1 : 0; }
  }
}

/** Places things by east, north and the way they face. */
export class Fixed {
  constructor(port) { this.port = port; this.stock = port.stock; this.occ = []; this.dots = []; this.pools = []; this.streaks = []; }
  /** turn: the compass bearing its front (a ship's bow) looks. r: metres round it that stay free. big: [fine, middle] distances. */
  put(name, e, n, { y = 3.2, turn = 0, k = 1, tint = 0xffffff, lean = 0, roll = 0, r = 0, big = null } = {}) {
    return this.stand(name, { x: -e, y, z: n, ry: -turn * RAD, k }, { tint, lean, roll, r, big });
  }
  stand(name, p, { tint = 0xffffff, lean = 0, roll = 0, r = 0, big = null } = {}) {
    const a = Array.isArray(p.k) ? p.k : [p.k, p.k, p.k]; if (name) this.stock.put(SLOTS, name, p.x, p.y, p.z, p.ry, a[0], a[1], a[2], tint, lean, roll);
    if (big && name) this.stock.mark(...big); if (r) this.occ.push(p.x, p.z, r); return p;
  }
  on(p, x, y, z, res = {}) { const c = Math.cos(p.ry), s = Math.sin(p.ry); res.x = p.x + c * x + s * z; res.y = p.y + y; res.z = p.z + c * z - s * x; res.ry = p.ry; res.k = 1; return res; }
  /** Something beside, on or in a thing at p, in that thing's own metres. turn in degrees, clockwise from above. */
  by(p, name, x, y, z, { turn = 0, k = 1, ...o } = {}) { const q = this.on(p, x, y, z); q.ry -= turn * RAD; q.k = k; return this.stand(name, q, o); }
  /** Keep this round place free of what the roads scatter. */
  keep(e, n, r) { this.occ.push(-e, n, r); }
  taken(x, z, r) { const L = this.occ; for (let i = 0; i < L.length; i += 3) { const a = x - L[i], b = z - L[i + 1], q = r + L[i + 2]; if (a * a + b * b < q * q) return true; } return false; }
  /** A lamp, seen at night only. blink: flashes a second. */
  dot(x, y, z, hex, size = 1, blink = 0) { const c = C.set(hex); this.dots.push(x, y, z, Math.sqrt(c.r), Math.sqrt(c.g), Math.sqrt(c.b), size, blink, 0); }
  dotOn(p, x, y, z, hex, size, blink) { const q = this.on(p, x, y, z, Q); this.dot(q.x, q.y, q.z, hex, size, blink); }
  /** Light lying on the ground under a lamp, r metres wide. */
  pool(x, y, z, r, hex) { this.pools.push([x, y, z, r, hex]); }
  /** The reflection of a lamp `high` metres above the water. */
  mirror(x, z, high, wide, hex) { this.streaks.push([x, z, high, wide, hex]); }

  /** Everything is placed: the lamps, their pools of light and their reflections become three draw calls. */
  finish(group) {
    const { x } = this.port, out = [];
    if (this.dots.length) { const m = new THREE.Points(dotGeometry(this.dots), this.port.dotMat); m.frustumCulled = false; out.push(m); }
    if (this.pools.length && typeof document !== 'undefined') {
      const P = [], U = [], K = [], I = []; for (const [a, y, b, r, hex] of this.pools) { const n = P.length / 3; C.set(hex); for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(a + (u - 0.5) * 2 * r, y, b + (v - 0.5) * 2 * r); U.push(u, v); K.push(C.r, C.g, C.b); } I.push(n, n + 2, n + 1, n, n + 3, n + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I);
      const mat = x.mat(new THREE.MeshBasicMaterial({ map: x.tex(radialTexture('rgba(255,255,255,0.5)')), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
      this.glow = new THREE.Mesh(g, mat); out.push(this.glow);
    }
    if (this.streaks.length && x.w.skyMat) {
      const n = this.streaks.length, g = streak(), m = (this.lines = new THREE.InstancedMesh(g, streakMaterial(x), n)), iv = new Float32Array(n * 3); g.setAttribute('iV', new THREE.InstancedBufferAttribute(iv, 3)); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
      this.streaks.forEach(([a, b, high, wide, hex], i) => { m.setMatrixAt(i, M.makeScale(wide, high, wide).setPosition(a, 0, b)); m.setColorAt(i, C.set(hex)); iv[i * 3] = (i * 0.618) % 1; }); m.frustumCulled = false; out.push(m);
    }
    for (const m of out) { m.renderOrder = 2; group.add(m); } this.made = out;
  }
  tick() { const on = light.uHour.value.z; if (this.glow) { this.glow.visible = on > 0.02; this.glow.material.opacity = on; } if (this.lines) this.lines.visible = on > 0.02; }
  dispose() { for (const m of this.made || []) m.geometry.dispose(); }
}
const C = new THREE.Color(), M = new THREE.Matrix4(), Q = {};

/** Ground laid by hand: quays, aprons, runways and the lines on them, in two draw calls. Points are [east, north]. */
export class Floor {
  constructor() { this.base = new Faces(); this.paint = new Faces(); }
  /** An outline filled at height y. drop: how far its sides go down (0: none). edge: colour of a kerb of stone round it. */
  area(pts, y, col, kind = S.CONCRETE, { drop = 0, edge = null, on = this.base, turn = 0, side = col } = {}) {
    const P = pts.map(([e, n]) => new THREE.Vector2(-e, n)); if (THREE.ShapeUtils.area(P) < 0) P.reverse();
    const c = Math.cos(turn), s = Math.sin(turn), n0 = on.size; for (const p of P) on.v(p.x, y, p.y, 0, 1, 0, col, kind, p.x * c + p.y * s, p.y * c - p.x * s);
    for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(P, [])) on.i.push(n0 + a, n0 + d, n0 + b);
    for (let i = 0; i < P.length && (drop || edge !== null); i++) {
      const a = P[i], b = P[(i + 1) % P.length], L = a.distanceTo(b), k = Math.max(1, Math.round(L / 40)), nx = (b.y - a.y) / L, nz = -(b.x - a.x) / L;
      for (let j = 0; j < k; j++) {
        const u = j / k, v = (j + 1) / k, p = [a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u], q = [a.x + (b.x - a.x) * v, a.y + (b.y - a.y) * v];
        if (drop) on.quad([q[0], y - drop, q[1]], [p[0], y - drop, p[1]], [p[0], y, p[1]], [q[0], y, q[1]], side, S.CONCRETE, { ao: [0.5, 0.5, 1, 1] });
        if (edge !== null) { const w = 0.9, h = 0.28, i0 = [p[0] - nx * w, p[1] - nz * w], i1 = [q[0] - nx * w, q[1] - nz * w], o = 0.12, p1 = [p[0] + nx * o, p[1] + nz * o], q1 = [q[0] + nx * o, q[1] + nz * o]; on.quad([q1[0], y - 0.5, q1[1]], [p1[0], y - 0.5, p1[1]], [p1[0], y + h, p1[1]], [q1[0], y + h, q1[1]], edge, S.CONCRETE); on.quad([p1[0], y + h, p1[1]], [i0[0], y + h, i0[1]], [i1[0], y + h, i1[1]], [q1[0], y + h, q1[1]], edge, S.CONCRETE); on.quad([i0[0], y, i0[1]], [i1[0], y, i1[1]], [i1[0], y + h, i1[1]], [i0[0], y + h, i0[1]], edge, S.CONCRETE); }
      }
    }
  }
  /** A rectangle: middle, w across and l along the bearing `turn` (degrees). */
  rect(e, n, w, l, turn, y, col, kind = S.ASPHALT, on = this.base) {
    const t = turn * RAD, fe = Math.sin(t), fn = Math.cos(t), at = (a, b) => [-(e + fn * a * w / 2 + fe * b * l / 2), y, n - fe * a * w / 2 + fn * b * l / 2]; on.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), col, kind, { uv: [0, 0, w, l] });
  }
  /** Paint on the ground from one point to another. dash: [painted, gap] metres. */
  line(e0, n0, e1, n1, w, y, col = 0xf0f0ea, dash = null, kind = S.PAINT) {
    const L = Math.hypot(e1 - e0, n1 - n0), turn = Math.atan2(e1 - e0, n1 - n0) / RAD, [a, b] = dash || [L, 0]; for (let s = 0; s < L - 0.1; s += a + b) { const l = Math.min(a, L - s), m = (s + l / 2) / L; this.rect(e0 + (e1 - e0) * m, n0 + (n1 - n0) * m, w, l, turn, y, col, kind, this.paint); }
  }
  /** A rope or a pipe hanging from one point to another; points are [east, height, north]. */
  rope(p, q, sag, r = 0.07, col = 0xe6dcc0, kind = S.FABRIC, n = 7) {
    const f = this.base, A = [-p[0], p[1], p[2]], B = [-q[0], q[1], q[2]], d = Math.hypot(B[0] - A[0], B[2] - A[2]) || 1, ux = ((B[2] - A[2]) / d) * r, uz = (-(B[0] - A[0]) / d) * r, K = [[1, -0.6], [-1, -0.6], [0, 1]]; let P = null;
    for (let i = 0; i <= n; i++) { const u = i / n, at = A.map((v, j) => v + (B[j] - v) * u); at[1] -= sag * 4 * u * (1 - u); const R = K.map(([k, e]) => [at[0] + ux * k, at[1] + e * r, at[2] + uz * k]); if (P) for (let k = 0; k < 3; k++) f.quad(P[k], P[(k + 1) % 3], R[(k + 1) % 3], R[k], col, kind); P = R; }
  }
  finish(x, group) {
    this.made = [[this.base, -1, -2], [this.paint, -3, -12]].filter(([f]) => f.size).map(([f, a, b]) => { const mat = x.mat(surfaceMaterial(x.look)); mat.polygonOffset = true; mat.polygonOffsetFactor = a; mat.polygonOffsetUnits = b; const m = new THREE.Mesh(f.geometry(), mat); m.userData.noShadow = true; group.add(m); return m; }); this.base = this.paint = null;
  }
  dispose() { for (const m of this.made || []) m.geometry.dispose(); }
}
