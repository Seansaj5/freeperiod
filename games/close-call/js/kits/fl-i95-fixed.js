// What stands along I-95 for good, whichever road is loaded: the ramps of the Golden Glades, the guitar hotel, the amusement park and
// the stadium; and what moves: the commuter train, the roller coaster, cars on the ramps.
import * as THREE from 'three';
import { model, want } from '../assets.js';
import { SLOTS } from '../gfx-slots.js';
import { groundAt } from '../land.js';
import { Faces, S } from '../surface.js';
import { smooth } from '../util.js';
import { Pictures, hash, pick, shade } from './west-site.js';
import { CELLS } from './fl-i95-art.js';
import { beams, showMaterial } from './fl-i95-light.js';
import { FLY, HOTEL, LAGOON, PARK, STADIUM, pathOf } from './fl-i95-map.js';
import { COASTER } from './fl-i95-paths.js';
import { RAIL, railAt } from './fl-i95-plan.js';

const DEG = Math.PI / 180, SLOT = { glades: SLOTS, hotel: SLOTS + 1, park: SLOTS + 2, stadium: SLOTS + 3 };
const WATER = 0x14302c, LAWN = 0x5c7a3e, TAR = 0x6b6863, PAVE = 0xb9b0a0;
const CARS = [...'abcdefghi'].map((k) => 'parked_' + k), PAINTS = [0xf4f4f2, 0x1b1c20, 0xb8bcc2, 0xc8242a, 0x2454a8, 0xf0b42a, 0x2f8f86, 0x7a7f86, 0xe07a3a];

export class Fixed {
  constructor(kit, map) {
    const { x: ctx } = kit; this.kit = kit; this.stock = kit.stock; this.dots = []; this.lit = []; this.hi = ctx.hi; this.seen = []; this.city = ctx.city;
    this.pics = new Pictures(ctx, map, 1); ctx.pools.splice(ctx.pools.indexOf(this.pics), 1); this.shown = 0; // not cleared with a chunk
    this.glades(); this.hotel(); this.park(); this.stadium();
    this.lights();
    this.train(); this.rides(); this.traffic();
  }

  // ---- placing things by [east, north]
  ry(turn) { return -turn * DEG; }
  put(slot, name, e, n, { y = null, turn = 0, k = 1, tint = 0xffffff, dy = 0 } = {}) {
    const p = { x: -e, y: (y ?? groundAt(-e, n)) + dy, z: n, ry: this.ry(turn), k: Array.isArray(k) ? k[0] : k }, a = Array.isArray(k) ? k : [k, k, k];
    this.stock.put(slot, name, p.x, p.y, p.z, p.ry, a[0], a[1], a[2], tint); return p;
  }
  on(p, x, y, z) { const c = Math.cos(p.ry), s = Math.sin(p.ry); return [p.x + (c * x + s * z) * p.k, p.y + y * p.k, p.z + (c * z - s * x) * p.k]; }
  by(slot, name, p, x, z, o = {}) { const q = this.on(p, x, 0, z); return this.put(slot, name, -q[0], q[2], { ...o, turn: -p.ry / DEG + (o.turn || 0) }); }
  board(p, cell, x, y, z, w, h, { turn = 0, glow = 1.3 } = {}) { const q = this.on(p, x, y, z); this.pics.put(this.shown++, CELLS[cell], q[0], q[1], q[2], p.ry + turn, w, h, glow); }
  dot(e, n, y, hex, size = 3, blink = 0) { const c = new THREE.Color(hex); this.dots.push(-e, y, n, Math.sqrt(c.r), Math.sqrt(c.g), Math.sqrt(c.b), size, blink, 0); }
  glow(at, u, v, hex, power, shape = 0) { this.kit.wash.put(SLOTS, at, u, v, hex, power, shape); }
  mesh(land, e, n) { const g = land.geometry(), m = new THREE.Mesh(g, this.kit.x.skin); m.userData.noShadow = !this.hi; m.position.set(-e, 0, n); m.matrixAutoUpdate = false; m.updateMatrix(); this.kit.group.add(m); this.seen.push({ m, x: -e, z: n, r: 2600 }); return m; }
  /** A round or longish flat patch. p: points [east, north] going round; o: middle of the mesh. */
  patch(land, o, pts, y, col, kind) {
    const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]), v = (p) => [-(p[0] - o[0]), y, p[1] - o[1]], n = pts.length;
    for (let i = 0; i < n; i += 2) { const a = pts[i], b = pts[(i + 1) % n], d = pts[(i + 2) % n], q = [v(c), v(a), v(b), v(d)], up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) > 0, w = (g) => [-(c[0] - o[0]), y, c[1] - o[1]] && g, uv = [c[0], c[1], b[0], b[1]]; if (up) land.quad(w(q[0]), q[1], q[2], q[3], col, kind, { uv }); else land.quad(q[0], q[3], q[2], q[1], col, kind, { uv }); }
  }
  ring(e, n, a, b, wob = 0, seed = 0, m = 28, turn = 0) { const P = [], c = Math.cos(turn), s = Math.sin(turn); for (let i = 0; i < m; i++) { const t = (i / m) * Math.PI * 2, k = 1 + wob * (0.6 * Math.sin(t * 3 + seed) + 0.4 * Math.sin(t * 5 + seed * 2.3)), u = Math.cos(t) * a * k, v = Math.sin(t) * b * k; P.push([e + u * c - v * s, n + u * s + v * c]); } return P; }
  open(e, n, r, high = Infinity) { return this.city.clear(-e, n, r, { high }); }

  // ---------------------------------------------------------------- the Golden Glades
  glades() {
    const o = [500, 4930], land = new Faces(), G = 3.12; this.ways = [];
    for (const k in FLY) for (const side of FLY[k].twin ? [-1, 1] : [0]) this.ribbon(land, o, FLY[k], side);
    // ponds in the loops of the ramps, each with a stone edge, reeds and a fountain
    for (const [e, n, a, b, turn] of [[668, 5060, 46, 26, 1.2], [232, 5160, 52, 30, 0.4], [352, 4560, 30, 52, 0.2], [620, 4420, 30, 46, 0.1], [212, 4830, 44, 28, 0.9], [650, 4860, 34, 22, 0.3]]) {
      this.patch(land, o, this.ring(e, n, a + 2.4, b + 2.4, 0.13, e, 28, turn), G + 0.05, 0xc9bda2, S.STONE); this.patch(land, o, this.ring(e, n, a, b, 0.13, e, 28, turn), G + 0.09, WATER, S.POOL);
      const edge = this.ring(e, n, a + 5, b + 5, 0.13, e, 22, turn); edge.forEach(([u, v], i) => { if (!this.open(u, v, 3)) return; const h = hash(u, v); this.put(SLOT.glades, h < 0.3 ? 'royal' : h < 0.55 ? 'sabal' : h < 0.75 ? 'reeds' : 'fern', u, v, { k: h < 0.3 ? 0.9 + h : 1 + h, turn: h * 999 }); });
      this.jet(e, n, 13, 0x7fe8ff); this.glow([-e, G + 0.16, n], [a * 0.9, 0, 0], [0, 0, b * 0.9], 0x18a0c8, 0.22);
    }
    // groves on the slopes and between the piers, high masts
    for (const [e, n, r, a, b] of [[430, 4610, 26, 0xa04468, 0xc09a40], [748, 5206, 30, 0xc09a40, 0xc8c4b6], [300, 5030, 24, 0x7e4a94, 0xc8c4b6], [700, 4990, 20, 0xa04468, 0xc8c4b6], [600, 5250, 24, 0xb4622e, 0xc09a40], [240, 4660, 26, 0xc8c4b6, 0xa04468], [840, 5420, 30, 0xa04468, 0xc09a40]]) // beds of flowers, in rings, to be seen from above
      for (let k = 0; k < 5; k++) this.patch(land, o, this.ring(e, n, r - k * 5, (r - k * 5) * 0.8, 0.1, 2, 26, e), G + 0.04 + k * 0.03, k % 2 ? (k > 2 ? b : 0x4f8a3c) : a, S.GRASS);
    for (let i = 0; i < (this.hi ? 760 : 420); i++) {
      const e = 30 + hash(i, 1) * 930, n = 4300 + hash(i, 2) * 1270, h = hash(i, 3), y = this.under(e, n); if (y < 9 || !this.open(e, n, h < 0.5 ? 6 : 4) || this.wet(e, n)) continue;
      const big = y > 16; this.put(SLOT.glades, big ? pick(['royal', 'royal', 'coconut', 'fan_palm', 'oak', 'date_palm'], h) : pick(['sabal', 'sea_grape', 'bush', 'croton'], h), e, n, { k: big ? 0.8 + h * 0.6 : 0.9 + h * 0.5, turn: h * 777 });
      if (i % 4 === 0) this.put(SLOT.glades, pick(['bush_flower', 'agave', 'hibiscus'], hash(i, 5)), e + 3, n + 2, { k: 1.2, turn: i * 50, tint: pick([0xe85a9a, 0xf0a83a, 0xf4f0e6], hash(i, 6)) });
    }
    for (const [e, n] of [[372, 4720], [610, 5010], [598, 4690], [330, 5010], [700, 5190], [180, 4700]]) if (this.open(e, n, 3) && this.under(e, n) > 40) { this.put(SLOT.glades, 'mast_high', e, n); for (let i = 0; i < 6; i++) this.dot(e + Math.cos(i * 1.05) * 1.6, n + Math.sin(i * 1.05) * 1.6, 36.6, 0xfff0d8, 6); this.glow([-e, 3.4, n], [38, 0, 0], [0, 0, 38], 0xffe2b8, 0.16); }
    this.mesh(land, ...o);
  }
  /** How much air there is above a spot: the lowest ramp over it. */
  under(e, n) { let y = 99; for (const w of this.ways) for (const p of w.P) if (Math.hypot(p[0] - e, p[1] - n) < 14) y = Math.min(y, p[2] - 5); return y; }
  wet(e, n) { return [[668, 5060, 56], [232, 5160, 62], [352, 4560, 62], [620, 4420, 56], [212, 4830, 54], [650, 4860, 44]].some(([a, b, r]) => Math.hypot(a - e, b - n) < r); }
  /** One deck: road surface, parapets, a hollow box underneath, a line of light along both edges and piers with colour washing up them. */
  ribbon(land, o, f, side) {
    const C = pathOf(f.p, this.hi ? 8 : 4), P = C.map((p, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(C.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; return [p[0] + n[0] * side * f.twin, p[1] + n[1] * side * f.twin, p[2], n]; });
    this.ways.push({ P, f, side }); const w = f.w, at = (p, u, y) => [-(p[0] + p[3][0] * u - o[0]), p[2] + y, p[1] + p[3][1] * u - o[1]], grey = 0xd2ccc0;
    // across: from the left edge over the road to the right edge and back underneath. [u, y], colour, kind, light
    const R = [[-w, -0.7, 0.92, 1], [-w, 0.95, grey, S.CONCRETE, 1], [-w + 0.3, 0.95, grey, S.CONCRETE, 0.8], [-w + 0.42, 0, TAR, S.ASPHALT, 0.9], [w - 0.42, 0, grey, S.CONCRETE, 0.8], [w - 0.3, 0.95, grey, S.CONCRETE, 1], [w, 0.95, grey, S.CONCRETE, 0.95], [w, -0.7, 0xb6afa2, S.CONCRETE, 0.6], [w * 0.5, -1.9, 0xa8a196, S.CONCRETE, 0.42], [-w * 0.5, -1.9, 0xb6afa2, S.CONCRETE, 0.6]]; let run = 0;
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let k = 0; k < R.length; k++) { const [u, y] = R[k], [v, z] = R[(k + 1) % R.length], q = k === 0 ? [grey, S.CONCRETE, 0.95] : R[k].slice(2); land.quad(at(a, u, y), at(a, v, z), at(b, v, z), at(b, u, y), q[0], q[1], { ao: q[2], uv: [0, run, Math.hypot(v - u, z - y), run + L] }); }
      for (const s of [-1, 1]) { const u = s * (w + 0.03), A = at(a, u, 0.1), B = at(b, u, 0.1), D = at(b, u, 0.3), E = at(a, u, 0.3); if (s < 0) land.quad(A, E, D, B, f.glow, S.NEON); else land.quad(A, B, D, E, f.glow, S.NEON); }
      for (const u of f.twin ? [-1.7, 1.7] : [0]) if (i % 2) land.quad(at(a, u - 0.08, 0.02), at(a, u + 0.08, 0.02), at(b, u + 0.08, 0.02), at(b, u - 0.08, 0.02), 0xeeeeea, S.PAINT);
      run += L;
    }
    // piers, wherever the ground below is free; abutments where the deck comes down
    let next = 20, len = 0;
    for (let i = 1; i < P.length; i++) {
      const [e, n, y, nn] = P[i]; len += Math.hypot(e - P[i - 1][0], n - P[i - 1][1]); if (len < next || y < 6.4) continue; if (!this.open(e, n, 3.4)) { next = len + 6; continue; } next = len + 38;
      const turn = Math.atan2(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) / DEG, foot = 3, top = y - 1.86, cap = Math.min(4.2, top - foot - 0.4), k = [w / 5.4, cap / 4.2, 1.2];
      this.put(SLOT.glades, 'pier_cap', e, n, { y: top, turn, k }); this.put(SLOT.glades, 'pier_shaft', e, n, { y: foot, turn, k: [1.25, Math.max(0.2, top - cap - foot), 1.25] });
      for (const s of [-1, 1]) { const dx = -Math.sin(turn * DEG) * s, dz = Math.cos(turn * DEG) * s, h = Math.min(11, (top - foot) / 2); this.glow([-e + dx * 1.7, foot + h, n + dz * 1.7], [Math.cos(turn * DEG) * 3.2, 0, Math.sin(turn * DEG) * 3.2], [0, h, 0], f.glow, 1.15, 1); this.put(SLOT.glades, 'uplight', e - dx * 2.2, n + dz * 2.2, { y: 3.1, tint: f.glow }); }
      const p = nn; this.glow([-e, y - 2.0, n], [-p[0] * w * 1.3, 0, p[1] * w * 1.3], [p[1] * 15, 0, p[0] * 15], f.glow, 0.6); this.glow([-e, 3.35, n], [13, 0, 0], [0, 0, 13], f.glow, 0.3);
    }
  }
  /** A fountain: columns of white water, thinner and higher in the middle. */
  jet(e, n, h, hex) { for (const [dx, dz, k] of [[0, 0, 1], [3.2, 0, 0.55], [-3.2, 0, 0.55], [0, 3.2, 0.55], [0, -3.2, 0.55]]) for (const t of [0, 1.57]) this.glow([-e + dx, 3.2 + h * k * 0.5, n + dz], [Math.cos(t) * 1.3 * k, 0, Math.sin(t) * 1.3 * k], [0, h * k * 0.5, 0], hex, 1.1, 1); }

  // ---------------------------------------------------------------- the Six String
  hotel() {
    const { e, n, turn } = HOTEL, s = SLOT.hotel, land = new Faces(), o = [e, n], p = this.put(s, 'guitar', e, n, { y: 3.1, turn }), c = this.put(s, 'casino', e, n, { y: 3.1, turn }), G = 3.12;
    this.patch(land, o, this.ring(e, n, 104, 82, 0.03, 2, 36), G + 0.03, PAVE, S.STONE);
    // the lagoon: sand, water, islands of palms, a stage of fountains
    const L = LAGOON; this.patch(land, o, this.ring(L.e, L.n, L.a + 9, L.b + 8, 0.09, 1, 36), G + 0.06, 0xecd9b0, S.SAND); this.patch(land, o, this.ring(L.e, L.n, L.a, L.b, 0.09, 1, 36), G + 0.1, 0x1fa6bc, S.POOL); this.patch(land, o, this.ring(L.e + 16, L.n + 3, 9, 6, 0.1, 4, 16), G + 0.13, 0xe2cfa4, S.SAND); this.patch(land, o, this.ring(L.e - 24, L.n - 5, 7, 5, 0.1, 6, 16), G + 0.13, 0xe2cfa4, S.SAND);
    for (const [u, v] of [[16, 3], [13, 5], [20, 1], [-24, -5], [-21, -7]]) this.put(s, 'coconut', L.e + u, L.n + v, { k: 0.9 + hash(u) * 0.4, turn: u * 40 });
    this.ring(L.e, L.n, L.a + 15, L.b + 13, 0.09, 1, 44).forEach(([a, b], i) => { if (this.open(a, b, 4)) this.put(s, i % 3 ? 'royal' : 'date_palm', a, b, { k: i % 3 ? 1.05 : 1.1, turn: i * 70 }); }); this.ring(L.e, L.n, L.a + 4, L.b + 4, 0.09, 1, 40).forEach(([a, b], i) => { if (i % 2) this.put(s, 'umbrella', a, b, { dy: 0.05, tint: [0xffffff, 0xf0a83a, 0xe2508a][i % 3], k: 1.1 }); });
    for (let i = -3; i <= 3; i++) this.jet(L.e + i * 11, L.n - 8, 15 - Math.abs(i) * 2.4, [0xff5ab0, 0xffc04a, 0x46d8ff][(i + 3) % 3]); this.glow([-L.e, G + 0.2, L.n], [L.a, 0, 0], [0, 0, L.b], 0x20d0f0, 0.6);
    // the drive on the north side: palms, a fountain, cars at the door
    this.patch(land, o, this.ring(e, n + 58, 70, 11, 0, 0, 30), G + 0.07, TAR, S.ASPHALT); this.patch(land, o, this.ring(e, n + 62, 20, 5, 0, 0, 20), G + 0.12, LAWN, S.GRASS); this.put(s, 'fountain', e, n + 62, { k: 1.1 });
    for (let i = 0; i < 26; i++) { const a = -86 + i * 6.9; for (const q of [74, -46]) if (Math.abs(a) > 22 && (q > 0 || Math.abs(a) > 60) && this.open(e + a, n + q, 4)) this.put(s, 'royal', e + a, n + q, { k: 1.05, turn: i * 40 }); }
    for (let i = 0; i < 16; i++) this.put(s, pick(CARS, hash(i, 9)), e - 56 + i * 7.4, n + 56 + (i % 2) * 4, { dy: 0.1, turn: 88, tint: pick(PAINTS, hash(i, 8)) });
    for (const t of [0, Math.PI]) { this.board(c, 'six', 0, 14.5, t ? -40.65 : 40.65, 31, 5.4, { turn: t, glow: 1.6 }); this.board(c, 'casino', -52, 9.8, t ? -38.9 : 38.9, 13, 2.9, { turn: t, glow: 1.6 }); this.board(c, 'casino', 52, 9.8, t ? -38.9 : 38.9, 13, 2.9, { turn: t, glow: 1.6 }); }
    // gold light up the feet of both guitars and out over the ground
    for (const q of [-1, 1]) for (let x = -40; x <= 40; x += 16) { const a = this.on(p, x, 30, q * 21.2); this.glow(a, [10 * Math.cos(p.ry), 0, -10 * Math.sin(p.ry)], [0, 17, 0], 0xffb050, 0.5, 1); }
    this.glow([-e, G + 0.4, n], [125, 0, 0], [0, 0, 100], 0xff6ab0, 0.16); for (let i = 0; i < 4; i++) this.dot(e - 7 + (i % 2) * 14, n - 14 + (i >> 1) * 28, 147, 0xff2a1a, 9, 0.5);
    this.mesh(land, e, n);
    const up = []; for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 2.3, a = this.on(p, x, 144, 0), k = (i - 2.5) * 0.105, w = Math.cos(p.ry), z = -Math.sin(p.ry); up.push({ at: a, dir: [k * w, 1, k * z], len: 620, w0: 1.6, w1: 15, hex: [0xffd9a0, 0xff9ac8, 0xc8b0ff, 0x9ad0ff, 0xa0ffe0, 0xfff0b0][i], power: 0.85, sway: 0.012, rate: 0.35 }); } this.lit.push(...up);
    want('i95').then((ok) => { // the show, once the shape is here
      if (!ok || this.kit.x.disposed) return; const g = model('i95', 'guitar_show', this.hi ? 1 : 0); if (!g) return;
      const m = (this.show = new THREE.Mesh(g, this.kit.x.mat(showMaterial(this.kit.uT)))); m.position.set(p.x, p.y, p.z); m.rotation.y = p.ry; m.updateMatrix(); m.matrixAutoUpdate = false; m.userData.noShadow = true; m.renderOrder = 1; this.kit.group.add(m); this.seen.push({ m, x: p.x, z: p.z, r: 5200, night: true });
    });
  }

  // ---------------------------------------------------------------- Funlagoon Park
  park() {
    const s = SLOT.park, land = new Faces(), o = [1070, 5760], G = 3.12, { coaster: C, drop, flyer, gate, tents } = PARK;
    this.patch(land, o, this.ring(1068, 5776, 66, 128, 0.04, 3, 40, -0.29), G + 0.03, 0xc8b89a, S.STONE); this.patch(land, o, this.ring(C.e, C.n, 24, 62, 0.06, 2, 30, -0.29), G + 0.06, 0x4f8a3c, S.GRASS); this.patch(land, o, this.ring(C.e + 4, C.n + 8, 11, 34, 0.1, 5, 26, -0.29), G + 0.1, 0x1c7f96, S.POOL);
    this.ride = this.put(s, 'coaster', C.e, C.n, { y: G, turn: C.turn }); this.put(s, 'drop_tower', drop.e, drop.n, { y: G }); this.put(s, 'flyer_mast', flyer.e, flyer.n, { y: G }); const q = this.put(s, 'park_gate', gate.e, gate.n, { y: G, turn: gate.turn }); this.board(q, 'park', 0, 9.7, 0.85, 15.6, 3.3, { glow: 1.6 }); this.board(q, 'park', 0, 9.7, -0.85, 15.6, 3.3, { turn: Math.PI, glow: 1.6 });
    tents.forEach(([e, n], i) => { this.put(s, 'tent_big', e, n, { y: G, k: 0.8 + i * 0.12, turn: i * 30 }); this.glow([-e, G + 0.3, n], [17, 0, 0], [0, 0, 17], 0xffb060, 0.6); });
    for (let i = 0; i < 34; i++) { const t = i / 34, e = 1006 + t * 88 + (i % 2) * 9 - 4, n = 5694 + t * -6 + (i % 2) * 14 + 30 * Math.sin(t * 6), g = [0xe8322a, 0x2f8fd0, 0xf0a02a, 0x2fa86a, 0xc05ad0][i % 5]; if (tents.some(([a, b]) => Math.hypot(a - e, b - n) < 16) || Math.hypot(drop.e - e, drop.n - n) < 12 || Math.hypot(flyer.e - e, flyer.n - n) < 16) continue; this.put(s, 'stand_booth', e, n, { y: G, turn: i % 2 ? 190 : 10, tint: g }); this.dot(e, n, 6.4, 0xffd890, 3); }
    this.ring(1068, 5776, 68, 131, 0.04, 3, 60, -0.29).forEach(([e, n], i) => { if (this.open(e, n, 4) && Math.hypot(e - gate.e, n - gate.n) > 20) this.put(s, i % 4 ? 'royal' : 'coconut', e, n, { k: 0.9 + hash(i) * 0.3, turn: i * 33 }); });
    this.glow([-drop.e, 30, drop.n], [7, 0, 0], [0, 27, 0], 0xff3ad0, 0.35, 1); this.glow([-C.e, G + 0.3, C.n], [40, 0, 0], [0, 0, 70], 0xff7a3a, 0.22); this.dot(drop.e, drop.n, 63.4, 0xff2a1a, 7, 0.5); this.dot(flyer.e, flyer.n, 56.5, 0xff2a1a, 6, 0.4);
    const P = pathOf([...COASTER, COASTER[0]].map(([x, y, z]) => [x, z, y]), 10); for (let i = 0; i < P.length; i += 3) { const a = this.on(this.ride, P[i][0], P[i][2] + 0.8, P[i][1]); this.dot(-a[0], a[2], a[1], [0xffd23a, 0xff5ab0, 0x46d8ff][((i / 3) | 0) % 3], 2.2); }
    this.mesh(land, ...o);
  }

  // ---------------------------------------------------------------- the stadium
  stadium() {
    const { e, n, turn } = STADIUM, s = SLOT.stadium, land = new Faces(), o = [e, n], p = this.put(s, 'stadium', e, n, { y: 3.1, turn }), G = 3.12; for (const t of [0, Math.PI]) this.board(p, 'stadium', 0, 27, t ? -87.25 : 87.25, 40, 6, { turn: t, glow: 1.7 });
    this.patch(land, o, this.ring(e, n, 128, 128, 0.02, 1, 44), G + 0.03, 0xb4ada0, S.CONCRETE); this.ring(e, n, 121, 121, 0.02, 1, 52).forEach(([a, b], i) => { if (this.open(a, b, 4)) this.put(s, i % 5 ? 'royal' : 'date_palm', a, b, { k: 1.05, turn: i * 40 }); });
    for (const [u, v] of [[-84, -64], [84, -64], [-84, 64], [84, 64]]) { const a = this.on(p, u, 50, v); this.lit.push({ at: a, dir: [-u * 0.002, 1, -v * 0.002], len: 380, w0: 2.5, w1: 26, hex: 0xbfe0ff, power: 0.3, sway: 0.16, rate: 0.3 }); }
    const c = this.on(p, 0, 34, 0); this.glow(c, [80, 0, 0], [0, 0, 74], 0xf0fff0, 0.7); for (const q of [-1, 1]) for (let x = -80; x <= 80; x += 10) { const a = this.on(p, x, 34 + 8 * Math.cos((x / 84) * 1.57), q * 45); this.dot(-a[0], a[2], a[1], 0xfff8e8, 7); } for (const q of [-1, 1]) for (let x = -72; x <= 72; x += 24) { const a = this.on(p, x, 14, q * 87.5); this.glow(a, [11 * Math.cos(p.ry), 0, -11 * Math.sin(p.ry)], [0, 12, 0], 0x20d8c0, 0.6, 1); }
    this.mesh(land, e, n);
  }

  /** The lamps of all this, and every beam. */
  lights() {
    const d = this.dots, k = d.length / 9, a = [0, 3, 6].map((o) => { const v = new Float32Array(k * 3); for (let i = 0; i < k; i++) for (let j = 0; j < 3; j++) v[i * 3 + j] = d[i * 9 + o + j]; return v; }), g = new THREE.BufferGeometry(); ['position', 'color', 'aDot'].forEach((q, i) => g.setAttribute(q, new THREE.BufferAttribute(a[i], 3)));
    this.points = new THREE.Points(g, this.kit.dotMat); this.points.frustumCulled = false; this.kit.group.add(this.points); this.beam = beams(this.kit.x, this.kit.uT, this.lit); this.kit.group.add(this.beam);
  }

  // ---------------------------------------------------------------- things that move
  train() { const m = (n, t) => this.stock.mover(n, t); this.cars = [m('train_loco', 0x2f8f9a), ...[0, 1, 2, 3].map((i) => m('train_car', i % 2 ? 0xf07a3a : 0x2f8f9a))]; this.road = this.city.byId?.i95n; }
  rides() {
    const P = pathOf([...COASTER, COASTER[0]].map(([x, y, z]) => [x, z, y]), 12); this.track = P; this.runs = [0]; for (let i = 1; i < P.length; i++) this.runs.push(this.runs[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]));
    this.coach = Array.from({ length: 6 }, () => this.stock.mover('coaster_car')); this.fall = this.stock.mover('drop_ring'); this.spin = this.stock.mover('flyer_ring'); this.at = 0; this.base = new THREE.Matrix4().makeRotationY(this.ride.ry).setPosition(this.ride.x, this.ride.y, this.ride.z);
  }
  /** An airship going round over the stadium and the hotel. */
  traffic() { this.ship = this.stock.mover('blimp', 0xffd23a); // a few cars up on the ramps, both ways
    this.fleet = this.hi ? Array.from({ length: 14 }, (_, i) => { const w = this.ways[[0, 1, 0, 1, 2, 3, 0, 1, 2, 3, 4, 0, 1, 3][i] % this.ways.length], run = [0]; for (let k = 1; k < w.P.length; k++) run.push(run[k - 1] + Math.hypot(w.P[k][0] - w.P[k - 1][0], w.P[k][1] - w.P[k - 1][1])); return { w, run, at: hash(i, 4) * run[run.length - 1], v: (22 + hash(i, 5) * 9) * (w.side < 0 ? -1 : 1), lane: w.f.twin ? (i % 3 - 1) * 3 : (i % 2 ? 1.7 : -1.7), m: this.stock.mover(pick(CARS, hash(i, 6)), pick(PAINTS, hash(i, 7))) }; }) : [];
  }

  tick(time, cam) {
    const dt = Math.min(0.1, Math.max(0, time - (this.last ?? time))), { x, z } = cam.position, night = this.kit.x.w.skyMat.uniforms.uNight.value; this.last = time; this.pics.update();
    for (const s of this.seen) s.m.visible = (!s.night || night > 0.02) && Math.hypot(s.x - x, s.z - z) < s.r;
    this.beam.visible = night > 0.02; this.points.visible = night > 0.02;
    // the commuter train: up the line, a stop at the station, and back
    const near = Math.hypot(x + 640, z - 2900) < 1700; if (this.road && near) {
      const T = 200, t = time % T, L = RAIL.b - RAIL.a - 150, q = t < 42 ? smooth(0, 42, t) * 0.5 : t < 58 ? 0.5 : t < 100 ? 0.5 + smooth(58, 100, t) * 0.5 : t < 142 ? 1 - smooth(100, 142, t) * 0.5 : t < 158 ? 0.5 : 0.5 - smooth(158, 200, t) * 0.5, s0 = RAIL.a + 140 + q * L;
      for (let i = 0; i < 5; i++) { const s = s0 - (i ? 22.4 + (i - 1) * 26.4 : 0), a = railAt(this.road, s - 7, -2, _a), b = railAt(this.road, s + 7, -2, _b); this.cars[i].shown = true; _f.set(b.x - a.x, 0, b.z - a.z).normalize(); _r.set(_f.x, 0, _f.z); _u.set(0, 1, 0); _s.crossVectors(_r, _u); this.cars[i].matrix.makeBasis(_r, _u, _s).setPosition((a.x + b.x) / 2, 4.42, (a.z + b.z) / 2); }
    } else for (const c of this.cars) c.shown = false;
    const fun = Math.hypot(x - this.ride.x, z - this.ride.z) < 1500; for (const c of this.coach) c.shown = fun; this.fall.shown = this.spin.shown = fun;
    if (fun) {
      const R = this.runs, P = this.track, all = R[R.length - 1], h = this.along(R, P, this.at % all, _a).y; this.at += dt * (this.at % all < 150 ? 9 : Math.sqrt(Math.max(60, 2 * 9.8 * (45.5 - h)))); // hauled up the first hill, then only gravity
      for (let i = 0; i < 6; i++) { const s = (this.at - i * 3.3 + all) % all, a = this.along(R, P, s, _a), b = this.along(R, P, (s + 1.2) % all, _b); _f.set(b.x - a.x, b.y - a.y, b.z - a.z).normalize(); _u.set(0, 1, 0); _s.crossVectors(_u, _f).normalize(); _u.crossVectors(_f, _s); this.coach[i].matrix.makeBasis(_s, _u, _f).setPosition(a.x, a.y + 0.45, a.z).premultiply(this.base); }
      const t = time % 26, y = t < 13 ? 3 + 47 * smooth(0, 12, t) : t < 16 ? 50 : t < 18.6 ? Math.max(9, 50 - 4.9 * (t - 16) * (t - 16) * 1.6) : 9 - 6 * smooth(18.6, 22, t); this.fall.matrix.makeTranslation(-PARK.drop.e, 3.1 + y, PARK.drop.n);
      this.spin.matrix.makeRotationY(time * 0.9).setPosition(-PARK.flyer.e, 3.1 + 24 + 17 * Math.sin(time * 0.12), PARK.flyer.n);
    }
    { const q = time * 0.035, X = -560 + Math.cos(q) * 420, Z = 5900 + Math.sin(q) * 330; this.ship.shown = Math.hypot(x - X, z - Z) < 2400; this.ship.matrix.makeRotationY(-q).setPosition(X, 175 + 8 * Math.sin(q * 3), Z); }
    const busy = Math.hypot(x + 500, z - 4930) < 1500;
    for (const c of this.fleet) { c.m.shown = busy; if (!busy) continue; const all = c.run[c.run.length - 1]; c.at = (c.at + c.v * dt + all) % all; let i = 1; while (i < c.run.length - 1 && c.run[i] < c.at) i++; const a = c.w.P[i - 1], b = c.w.P[i], k = (c.at - c.run[i - 1]) / (c.run[i] - c.run[i - 1]), g = c.v > 0 ? 1 : -1, l = c.lane; _f.set(-(b[0] - a[0]) * g, (b[2] - a[2]) * g, (b[1] - a[1]) * g).normalize(); _u.set(0, 1, 0); _s.crossVectors(_u, _f).normalize(); _u.crossVectors(_f, _s); c.m.matrix.makeBasis(_s, _u, _f).setPosition(-(a[0] + (b[0] - a[0]) * k + a[3][0] * l), a[2] + (b[2] - a[2]) * k + 0.02, a[1] + (b[1] - a[1]) * k + a[3][1] * l); if (c.at < 40 || c.at > all - 40) c.m.shown = false; }
  }
  /** Where the coaster is s metres round, in its own frame. */
  along(R, P, s, o) { let a = 0, b = R.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (R[m] > s) b = m; else a = m; } const k = (s - R[a]) / Math.max(1e-6, R[b] - R[a]); o.x = P[a][0] + (P[b][0] - P[a][0]) * k; o.z = P[a][1] + (P[b][1] - P[a][1]) * k; o.y = P[a][2] + (P[b][2] - P[a][2]) * k; return o; }
  dispose() { this.pics.dispose(); for (const s of this.seen) if (s.m !== this.show) s.m.geometry.dispose(); this.points.geometry.dispose(); this.beam.geometry.dispose(); }
}
const _a = {}, _b = {}, _f = new THREE.Vector3(), _u = new THREE.Vector3(), _s = new THREE.Vector3(), _r = new THREE.Vector3();
