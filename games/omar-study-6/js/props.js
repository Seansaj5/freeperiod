// Street furniture and greenery: one shape each, drawn many times. Everything is built in code.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI;
const paint = (geo, hex, shade) => {
  const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(hex), p = g.attributes.position, n = p.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const s = shade ? shade(p.getX(i), p.getY(i), p.getZ(i)) : 1; a[i * 3] = c.r * s; a[i * 3 + 1] = c.g * s; a[i * 3 + 2] = c.b * s; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
  return g;
};
const box = (w, h, d, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); return paint(g, hex); };
/** A tapered tube from a to b. */
function limb(a, b, r0, r1, hex, seg = 7, shade, cap = false) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(), g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, !cap);
  g.translate(0, len / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(a[0], a[1], a[2]);
  return paint(g, hex, shade);
}
const ball = (r, hex, x, y, z, sx = 1, sy = 1, sz = 1, detail = 1, shade) => { const g = new THREE.IcosahedronGeometry(r, detail); g.scale(sx, sy, sz); g.translate(x, y, z); return paint(g, hex, shade); };
const rnd = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** Loose triangles with a colour each (for leaves). */
class Tris {
  constructor() { this.p = []; this.c = []; this.k = new THREE.Color(); }
  tri(a, b, c, hex, s = 1) { this.k.setHex(hex); for (const v of [a, b, c]) { this.p.push(v[0], v[1], v[2]); this.c.push(this.k.r * s, this.k.g * s, this.k.b * s); } }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); return g; }
}
const flat = (g) => { g.computeVertexNormals(); return g; };

function palm() {
  const parts = [], H = 7.9, N = 9, at = (t) => [Math.sin(t * 1.9) * 0.62 * t, t * H, Math.sin(t * 2.6 + 1) * 0.14 * t];
  for (let k = 0; k < N; k++) { const t0 = k / N, t1 = (k + 1) / N, r = 0.215 - t0 * 0.085; parts.push(limb(at(t0), at(t1), r * (k === 0 ? 1.35 : 1), r * 0.93 * 1.07, k % 2 ? 0x8a6a48 : 0x7a5c3e, 7)); }
  const top = at(1);
  parts.push(ball(0.34, 0x5f4a30, top[0], top[1] - 0.05, top[2], 1, 0.9, 1, 0));
  for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.4; parts.push(ball(0.13, 0x3a2c1c, top[0] + Math.cos(a) * 0.3, top[1] - 0.36, top[2] + Math.sin(a) * 0.3, 1, 1, 1, 0)); }
  const L = new Tris(), GREENS = [0x3f8f3c, 0x4fa044, 0x357f36, 0x58aa48];
  for (let k = 0; k < 13; k++) {
    const a = (k / 13) * PI * 2 + rnd(k) * 0.3, hi = k % 2, len = 3.3 + rnd(k + 5) * 0.9, h0 = hi ? 1.9 : 0.9, dr = hi ? 1.5 : 2.9, ca = Math.cos(a), sa = Math.sin(a), S = 8;
    const rib = (s) => { const r = len * s * (1 - 0.14 * s); return [top[0] + ca * r, top[1] + 0.1 + h0 * s - dr * s * s, top[2] + sa * r]; };
    for (let i = 0; i < S; i++) {
      const s0 = 0.06 + (i / S) * 0.94, s1 = 0.06 + ((i + 1) / S) * 0.94, sm = (s0 + s1) / 2, p0 = rib(s0), p1 = rib(s1), pm = rib(sm), wd = 0.2 + 0.78 * Math.sin(PI * (0.1 + 0.9 * sm)) ** 0.8;
      for (const side of [1, -1]) { const tip = [pm[0] - sa * side * wd + ca * 0.25, pm[1] - wd * 0.42, pm[2] + ca * side * wd + sa * 0.25]; L.tri(p0, p1, tip, GREENS[(k + i + (side > 0 ? 0 : 2)) % 4], 0.78 + 0.3 * sm); }
    }
  }
  return mergeGeometries([...parts.map(flat), L.geo()]);
}
function tree() {
  const K = 0x5a4230, parts = [limb([0, 0, 0], [0.05, 2.4, 0], 0.3, 0.19, K, 8), limb([0.05, 2.1, 0], [1.0, 3.6, 0.35], 0.14, 0.07, K, 5), limb([0.04, 2.0, 0], [-0.9, 3.5, -0.45], 0.14, 0.07, K, 5), limb([0.05, 2.2, 0], [0.1, 4.0, 0.1], 0.17, 0.08, K, 5), limb([0.04, 2.3, 0], [-0.2, 3.5, 0.9], 0.11, 0.06, K, 5)].map(flat);
  for (let k = 0; k < 5; k++) { const a = k * 1.26; parts.push(flat(limb([Math.cos(a) * 0.18, 0.25, Math.sin(a) * 0.18], [Math.cos(a) * 0.5, -0.05, Math.sin(a) * 0.5], 0.11, 0.05, K, 4))); }
  const B = [[0, 4.5, 0, 1.5], [1.2, 3.95, 0.4, 1.12], [-1.1, 3.9, -0.55, 1.08], [0.3, 3.8, -1.15, 1.0], [-0.35, 3.85, 1.1, 1.02], [0.35, 5.35, 0.1, 1.0], [-0.75, 4.95, 0.4, 0.86], [0.85, 4.85, -0.5, 0.88], [1.05, 4.3, 1.0, 0.74], [-1.2, 4.4, 0.75, 0.72]];
  const G = [0x47913f, 0x54a148, 0x3e8639, 0x4c9842, 0x428c3c, 0x5aa84c], col = new THREE.Color(), dark = new THREE.Color(0x1d4a25);
  B.forEach(([x, y, z, r], k) => {
    const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position, n = p.count, nor = new Float32Array(n * 3), c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), j = 1 + (rnd(Math.round(px * 31 + py * 17 + pz * 7) + k * 3.3) - 0.5) * 0.4, wx = px * j, wy = py * j * 0.84, wz = pz * j, L = Math.hypot(wx, wy + r * 0.35, wz) || 1;
      p.setXYZ(i, wx + x, wy + y, wz + z);
      nor[i * 3] = wx / L; nor[i * 3 + 1] = (wy + r * 0.35) / L; nor[i * 3 + 2] = wz / L;                          // rounded, leaning up, so the crown shades softly
      const t = Math.min(1, Math.max(0, (wy + y - 3.0) / 3.0)), out = Math.min(1, Math.hypot(wx + x, wz + z) / 2.2), sh = (0.55 + 0.5 * t) * (0.86 + 0.14 * out) * (0.9 + 0.2 * rnd(i * 1.7 + k));
      col.setHex(G[(k + (i % 3 === 0 ? 1 : 0)) % 6]).lerp(dark, 0.55 * (1 - t) * (1 - out));
      c[i * 3] = col.r * sh; c[i * 3 + 1] = col.g * sh; c[i * 3 + 2] = col.b * sh;
    }
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv');
    parts.push(g);
  });
  return mergeGeometries(parts);
}
function lamp() {
  const C = 0x3d434c, parts = [limb([0, 0, 0], [0, 0.55, 0], 0.17, 0.13, 0x2f343b, 6, null, true), limb([0, 0.5, 0], [0, 6.0, 0], 0.1, 0.065, C, 6), limb([0, 6.0, 0], [0, 6.32, 0.5], 0.062, 0.055, C, 6), limb([0, 6.32, 0.5], [0, 6.38, 1.3], 0.055, 0.05, C, 6)];
  parts.push(box(0.34, 0.12, 0.8, 0x2a2e34, 0, 6.34, 1.7), box(0.26, 0.05, 0.3, 0x2a2e34, 0, 6.42, 1.5));
  return mergeGeometries(parts.map(flat));
}
function bench() {
  const W = 0x8a6238, M = 0x2f343b, parts = [];
  for (const z of [-0.16, 0, 0.16]) parts.push(box(1.7, 0.045, 0.13, W, 0, 0.46, z));
  for (const y of [0.66, 0.84]) parts.push(box(1.7, 0.13, 0.04, W, 0, y, -0.27, -0.16));
  for (const x of [-0.72, 0.72]) parts.push(box(0.06, 0.46, 0.06, M, x, 0.23, 0.18), box(0.06, 0.95, 0.06, M, x, 0.47, -0.24, -0.14), box(0.06, 0.05, 0.5, M, x, 0.43, -0.02), box(0.07, 0.04, 0.46, M, x, 0.68, 0.0));
  return mergeGeometries(parts);
}
function umbrella() {
  const c = new THREE.ConeGeometry(1.55, 0.55, 10, 1, true); c.translate(0, 2.32, 0);
  const p = c.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 2.2) p.setY(i, p.getY(i) - (i % 2 ? 0.08 : 0));
  const top = paint(c, 0xffffff, (x, y, z) => (Math.floor(((Math.atan2(z, x) + PI) / (PI * 2)) * 10 + 0.5) % 2 ? 1 : 0.86));
  const g = mergeGeometries([flat(top), limb([0, 0, 0], [0, 2.5, 0], 0.03, 0.03, 0xdddddd, 5), flat(paint(new THREE.SphereGeometry(0.06, 6, 5).translate(0, 2.6, 0), 0xdddddd))]);
  return g;
}
// the ribbed sides are shading on a box cut into strips, not separate ribs
function container() { const body = paint(new THREE.BoxGeometry(2.44, 2.5, 12.1, 1, 1, 32).translate(0, 1.3, 0), 0xffffff, (x, y, z) => (Math.abs(z) > 6.04 ? 0.93 : 0.8 + 0.2 * (Math.round((z + 6.05) / (12.1 / 32)) % 2))); return mergeGeometries([body, box(0.05, 2.1, 0.05, 0x8a8a8a, 0.3, 1.3, 6.08), box(0.05, 2.1, 0.05, 0x8a8a8a, -0.3, 1.3, 6.08), box(2.5, 0.14, 12.16, 0xbdbdbd, 0, 2.52, 0), box(2.5, 0.14, 12.16, 0xbdbdbd, 0, 0.1, 0)]); }
function hydrant() { const R = 0xc8372a; return mergeGeometries([limb([0, 0, 0], [0, 0.1, 0], 0.17, 0.17, 0x8a2a20, 8), limb([0, 0.1, 0], [0, 0.6, 0], 0.115, 0.105, R, 8), limb([0, 0.6, 0], [0, 0.66, 0], 0.14, 0.14, 0x8a2a20, 8), ball(0.12, R, 0, 0.68, 0, 1, 0.8, 1, 1), limb([-0.2, 0.44, 0], [0.2, 0.44, 0], 0.055, 0.055, R, 6), limb([0, 0.42, 0], [0, 0.42, 0.19], 0.065, 0.065, R, 6), box(0.05, 0.06, 0.05, 0xb9bdc4, 0, 0.8, 0)].map(flat)); }
function bin() { const g = [limb([0, 0, 0], [0, 0.86, 0], 0.23, 0.27, 0x24382d, 8), limb([0, 0.86, 0], [0, 0.93, 0], 0.3, 0.3, 0x243a2e, 10), limb([0, 0.93, 0], [0, 1.02, 0], 0.27, 0.16, 0x243a2e, 10)]; return mergeGeometries([paint(new THREE.CylinderGeometry(0.285, 0.245, 0.62, 16, 1, true).translate(0, 0.47, 0), 0x2f4a3a, (x, y, z) => 0.62 + 0.38 * (Math.round((Math.atan2(z, x) / (PI * 2)) * 16 + 16) % 2)), ...g].map(flat)); }
// a traffic signal: pole on the corner, arm out over the road (along +z), a head hanging from it
function signal() {
  const C = 0x30353c, Y = 0xd9a21a;
  return mergeGeometries([limb([0, 0, 0], [0, 0.5, 0], 0.2, 0.15, 0x262a30, 8), limb([0, 0.5, 0], [0, 5.9, 0], 0.11, 0.08, C, 8), limb([0, 5.7, 0], [0, 6.0, 4.6], 0.07, 0.05, C, 6), box(0.34, 1.0, 0.3, Y, 0, 5.38, 4.3), box(0.42, 0.06, 0.36, 0x1c1c1f, 0, 5.9, 4.3), box(0.26, 0.72, 0.22, Y, 0.26, 2.9, 0), box(0.3, 0.05, 0.26, 0x1c1c1f, 0.26, 3.28, 0)].map(flat));
}
/** The three lamps of a signal head (drawn bright, on their own). which: 0 red on top, 1 amber, 2 green. */
function signalLamps() { const g = [], C = [0xff3b30, 0xffb020, 0x35e06a]; for (let k = 0; k < 3; k++) for (const s of [1, -1]) g.push(paint(new THREE.CircleGeometry(0.105, 10).rotateY(s > 0 ? PI / 2 : -PI / 2).translate(s * 0.176, 5.68 - k * 0.3, 4.3), C[k])); return mergeGeometries(g); }
function ac() { return mergeGeometries([box(1.5, 0.9, 1.1, 0xb9bdc2, 0, 0.6, 0), box(1.56, 0.08, 1.16, 0x8f949a, 0, 1.08, 0), box(1.3, 0.5, 0.04, 0x6d7278, 0, 0.62, 0.56), box(0.1, 0.16, 0.1, 0x5a5f66, 0.6, 0.08, 0.4), box(0.1, 0.16, 0.1, 0x5a5f66, -0.6, 0.08, 0.4), box(0.1, 0.16, 0.1, 0x5a5f66, 0.6, 0.08, -0.4), box(0.1, 0.16, 0.1, 0x5a5f66, -0.6, 0.08, -0.4), flat(limb([0.25, 1.1, 0], [0.25, 1.16, 0], 0.34, 0.34, 0x3f444a, 10, null, true))]); }
function tank() { const g = [limb([0, 1.4, 0], [0, 3.6, 0], 1.25, 1.25, 0x8a6238, 12, (x, y, z) => 0.85 + 0.18 * (Math.floor((Math.atan2(z, x) + PI) * 4) % 2)), limb([0, 3.6, 0], [0, 4.3, 0], 1.32, 0.1, 0x4a4f55, 12, null, true), limb([0, 2.0, 0], [0, 2.08, 0], 1.29, 1.29, 0x33373c, 12), limb([0, 3.0, 0], [0, 3.08, 0], 1.29, 1.29, 0x33373c, 12)]; for (const [x, z] of [[0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8]]) g.push(limb([x, 0, z], [x * 0.9, 1.45, z * 0.9], 0.07, 0.07, 0x33373c, 5)); return mergeGeometries(g.map(flat)); }
function vent() { return mergeGeometries([limb([0, 0, 0], [0, 0.8, 0], 0.22, 0.22, 0x9aa0a6, 8), limb([0, 0.8, 0], [0, 0.95, 0], 0.32, 0.26, 0x7d8389, 8), limb([0, 0.95, 0], [0, 1.05, 0], 0.26, 0.05, 0x7d8389, 8)].map(flat)); }

const cache = new Map();
const MAKE = {
  lamp, bulb: () => box(0.24, 0.045, 0.62, 0xffffff, 0, 6.26, 1.7), palm, tree, bench, umbrella, cont: container, hydrant, bin, signal, signalLamps, ac, tank, vent,
  towel: () => mergeGeometries([box(0.9, 0.03, 1.9, 0xffffff, 0, 0.03, 0), box(0.9, 0.032, 0.16, 0xd9d9d9, 0, 0.03, 0.6), box(0.9, 0.032, 0.16, 0xd9d9d9, 0, 0.03, -0.6)]),
  cash: () => mergeGeometries([box(0.34, 0.1, 0.18, 0x3fae5a, 0, 0.05, 0), box(0.34, 0.1, 0.18, 0x37a052, 0.03, 0.15, 0.02), box(0.08, 0.21, 0.19, 0xf4f6fa, 0, 0.1, 0.01)]),
};
export function propGeo(t) { let g = cache.get(t); if (!g) { g = MAKE[t] ? MAKE[t]() : new THREE.BoxGeometry(1, 1, 1); cache.set(t, g); } return g; }
export const UMBRELLA_COLS = [0xe94f4f, 0x3aa5e0, 0xf2c14b, 0x4fbf7a, 0xf28ab2, 0xf4f6fa], CONT_COLS = [0xb84a32, 0x2f6aa8, 0x3f8a5a, 0xd9a02c, 0x8b9099, 0x6c3fb3];
