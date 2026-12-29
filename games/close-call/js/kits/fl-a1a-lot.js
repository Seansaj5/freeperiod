// One plot of land along A1A while it is being laid out: how deep it is, its ground, its sea wall, and what stands on it.
import { coastAt, groundAt } from '../land.js';
import { S, hash, pick, shade } from './west-site.js';

export { S, hash, pick, shade };
export const G = 3.22; // all made ground lies this high, level with the pavement behind the kerb
const STEP = 10, FAR = 200;

/** How far the land beside a road goes, every ten metres: to half way to the next road, or to the water. Looked up once, when first asked for. */
export class Edge {
  constructor(road, side) { const n = Math.ceil(road.len / STEP) + 2; Object.assign(this, { road, side, n, d: new Float32Array(n).fill(-1), b: new Float32Array(n), wet: new Uint8Array(n), next: 0 }); }
  node(i) {
    i = Math.max(0, Math.min(this.n - 1, i)); if (this.d[i] >= 0) return i;
    const { road, side } = this, s = Math.min(road.len, i * STEP), w = road.wallAt(s, side), q = {}, L = [], mid = road.toWorld(s, side * (w + FAR / 2), {}); let coast = 0;
    road.city.around(mid.x, mid.z, FAR * 1.5 + 20, (r, at) => { if (at % 4 === 0 && (r !== road || Math.abs(road.near(at - s)) > 170)) L.push(r.xs[at], r.zs[at]); });
    const over = (o) => { road.toWorld(s, side * (w + o), q); coast = coastAt(q.x, q.z); if (coast < -12) return 2; /* the shallows by a sea wall are filled in */ const own = (w + o) ** 2; for (let k = 0; k < L.length; k += 2) if ((q.x - L[k]) ** 2 + (q.z - L[k + 1]) ** 2 < own) return 1; return 0; };
    // on the inside of a bend the rows close up: stop well before they meet
    const u = road.toWorld(s + 2, side * (w + 60), {}), v = road.toWorld(s - 2, side * (w + 60), {}), shrink = (1 - Math.hypot(u.x - v.x, u.z - v.z) / 4) / (w + 60), most = shrink > 0.002 ? Math.min(FAR, 0.68 / shrink) : FAR;
    let o = 3, hit = 0, sand = -1; for (; o < most; o += 9) { hit = over(o); if (sand < 0 && coast < 40) sand = o; if (hit) break; }
    if (hit) { let a = Math.max(0, o - 9), b = o; for (let k = 0; k < 6; k++) { const m = (a + b) / 2, h = over(m); if (h) { b = m; hit = h; } else a = m; } o = a; }
    if (sand > 0) { let a = Math.max(0, sand - 9), b = sand; for (let k = 0; k < 5; k++) { const m = (a + b) / 2; over(m); if (coast < 40) b = m; else a = m; } sand = a; }
    this.d[i] = Math.min(o, most); this.b[i] = sand < 0 ? this.d[i] : Math.min(sand, this.d[i]); this.wet[i] = hit === 2 ? 1 : 0; return i;
  }
  at(s, k = 'd') { const u = Math.max(0, Math.min(this.n - 2, s / STEP)), i = Math.floor(u), a = this[k][this.node(i)], b = this[k][this.node(i + 1)]; return a + (b - a) * (u - i); }
  /** Work a little ahead in a quiet frame. True when all is known. */
  idle(k) { while (k-- > 0 && this.next < this.n) this.node(this.next++); return this.next >= this.n; }
}

// half width, depth behind the front, and how far it comes forward, for what is big enough to need asking
const SIZE = {
  pod_a: [25, 46, 10], pod_b: [25, 46, 9], pod_c: [25, 46, 9], pod_d: [25, 46, 9], terrace: [24.5, 20, 0], gate_wall: [11, 1, 2], fount_a: [4.6, 4.6, 4.6], fount_b: [4, 4, 4],
  mot_camel: [23, 20, 2], mot_rocket: [22.3, 16, 3], mot_sphinx: [22.3, 17, 2], mot_lanai: [21.6, 16, 6], deli: [11.2, 15.2, 1.5], matry: [13.1, 16, 3], plaza_a: [21.5, 16, 4], plaza_b: [18, 15, 4], office: [14.5, 20, 3], garage_g: [20, 30, 1], apt_a: [13.1, 13, 3], apt_b: [12.1, 15, 2.4], town_a: [15.1, 13, 1.4],
  bh_wing: [19.1, 15.1, 1.2], bh_wing2: [18, 15, 1], bh_gate: [12, 15, 2], bh_store: [22.3, 34, 3], clubhouse: [11.6, 14, 3], inn_a: [10.1, 13, 2], inn_b: [11.8, 15, 1], inn_c: [12.5, 13, 1], inn_d: [9.9, 14, 2], inn_e: [13, 12, 2.4], cafe_a: [7.1, 9, 1.7], cafe_b: [6.6, 10.6, 0.6], cafe_c: [9.1, 11, 0.3], cone_stand: [3.4, 4.3, 1.4], rental: [5, 5.6, 4], bandshell: [10.4, 9.5, 9],
  beachball: [8.2, 8.2, 8.2], resort_g: [44.5, 28.6, 7.6], surf: [15, 15, 1.5], grand: [47, 21, 2], tennis: [9.9, 18.8, 18.8], play: [7.5, 6.2, 6.2], hoops: [10, 6, 6], pavilion: [5.5, 4.3, 4.3], volley: [6.6, 8, 8], drystack: [12.2, 9.6, 0.6], pooldeck_a: [29, 10, 10], pooldeck_b: [29, 10, 10], dockhouse: [6.3, 8.8, 2.2], tiki: [12, 15, 0],
  flats_a: [10.2, 16, 1.5], flats_b: [12.6, 11, 1.8], flats_c: [9.7, 14.7, 3], block_a: [19.1, 16, 5.7], block_b: [12.5, 20, 1.6], shops_a: [12.1, 14, 1.7], shops_b: [11.1, 15, 2.2], shops_c: [9.6, 14.5, 0.8], villa_a: [10.8, 15, 2.6], villa_b: [11.2, 14.7, 2.7], villa_c: [10.5, 14, 2.2], garage: [20.6, 26, 0.5], church: [7.6, 27.4, 0.6],
  pier_gate: [4.6, 0.5, 0.5], slab_a: [36, 9.2, 9.2], slab_b: [26.4, 19.6, 26.6], slab_c: [17, 11, 11], slab_d: [18, 8.5, 8.5], truck_a: [2.5, 3.6, 3.4], truck_b: [2.5, 3.6, 3.4], rib: [1.1, 5.4, 1.4], dune: [12, 5, 5.3], beach_set: [1.6, 1.6, 1.4], tower_a: [5.7, 3.6, 1], tower_b: [5.7, 3.6, 1],
};
export const half = (name) => SIZE[name]?.[0] ?? 1, deep = (name) => SIZE[name]?.[1] ?? 1;
export const CARS = [...'abcdefghi'].map((k) => 'parked_' + k), PAINT = [0x3f9aa6, 0xc23a34, 0xf0e6d2, 0x2f4a6a, 0xe0b45a, 0x26282c, 0xe8e8e6, 0x9aa4ac, 0xffffff, 0x8a2f3a, 0x1c1d20, 0xd8dcde];
export const LAWN = 0x64883f, WALK = 0xd6cbb8, TAR = 0x716e68, SANDY = 0xe0cda4;
const SEATED = ['person_g', 'person_h'], CLOTH = [0xf4f0e6, 0x7fb8d8, 0xe8c45a, 0xd8574a, 0x8fc0a0, 0xe8a8b8, 0x3a68a0];

export class Lot {
  constructor(kit, t, side, cell) { Object.assign(this, { kit, t, side, o: cell, a: cell.a, b: cell.b, m: (cell.a + cell.b) / 2, w: cell.b - cell.a, e: kit.edge(t.c.road, side), road: t.c.road, rnd: t.rnd }); }
  D(s = this.m) { return this.e.at(s); }
  /** Where the sand of the ocean beach begins. */
  B(s = this.m) { return this.e.at(s, 'b'); }
  deck(s) { return this.road.isDeck(s); }
  /** Metres to the water's edge there, below 0 in the water. */
  coast(s, out) { const p = this.road.toWorld(s, this.side * (this.road.wallAt(s, this.side) + out), _p); return coastAt(p.x, p.z); }
  /** A distance from the kerb: metres, or K the kerb (under a flyover: the middle of it), E the end of the land, B the start of the sand, with metres to add. */
  far(v, s) { if (typeof v === 'number') return v; const [k, d] = Array.isArray(v) ? v : [v, 0]; return d + (k === 'E' ? this.D(s) : k === 'B' ? this.B(s) : this.deck(s) ? -this.road.wallAt(s, this.side) : 2.5); }
  y(s, out) { return this.deck(s) ? G : Math.max(G, this.t.c.ground(s, this.side, out) + 0.07); }
  p3(s, out, y) { const { c } = this.t, p = this.road.toWorld(s, this.side * (this.road.wallAt(s, this.side) + out), _p); return [p.x - c.base.x, y, p.z - c.base.z]; }

  /** Four corners lying on the ground, anticlockwise from above, any of them on the same spot (a corner that closes to a point has no
   * direction of its own, and a direction of nothing is a white flare on the screen). uv: two numbers a corner. */
  flat(A, B, C, D, col, kind, ...uv) { const { land } = this.t, k = land.size; [A, B, C, D].forEach((p, i) => land.v(p[0], p[1], p[2], 0, 1, 0, col, kind, uv[i * 2] ?? p[0], uv[i * 2 + 1] ?? p[2])); land.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  /** Ground between two stations: strips [from, to, colour, kind, higher by], measured away from the road. */
  floor(bands, a = this.a, b = this.b) {
    const n = Math.max(1, Math.ceil((b - a) / STEP - 0.01));
    for (let i = 0; i < n; i++) {
      const s = a + ((b - a) * i) / n, e = a + ((b - a) * (i + 1)) / n;
      for (const [f, g, col, kind = S.CONCRETE, up = 0] of bands) {
        const s0 = this.far(f, s + 0.01), e0 = this.far(f, e - 0.01), s1 = Math.max(s0, Math.min(this.far(g, s), this.D(s))), e1 = Math.max(e0, Math.min(this.far(g, e), this.D(e))); if (s1 - s0 < 0.05 && e1 - e0 < 0.05) continue;
        const A = this.p3(s, s0, this.y(s, s0) + up), C = this.p3(s, s1, this.y(s, s1) + up), P = this.p3(e, s0, this.y(e, s0) + up), Q = this.p3(e, e1, this.y(e, e1) + up); if (e0 !== s0) { const R = this.p3(e, e0, this.y(e, e0) + up); P[0] = R[0]; P[1] = R[1]; P[2] = R[2]; }
        if (this.side > 0) this.flat(A, C, Q, P, col, kind, s0, s, s1, s, e1, e, e0, e); else this.flat(A, P, Q, C, col, kind, s, s0, e, e0, e, e1, s, s1);
      }
    }
  }
  /** A drive or a side street crosses the pavement. */
  apron(a, b, col = TAR, kind = S.ASPHALT) { if (!this.deck((a + b) / 2)) this.t.strip(a, b, this.side, 0.34, 2.76, 0.174, col, kind, { step: 6, dy1: 0.035 }); }
  /** A painted line on the ground, along the road or away from it. */
  line(s, out, along, away, col = 0xf0ede4, up = 0.02) { const y = this.y(s, out) + up, A = this.p3(s - along / 2, out - away / 2, y), B = this.p3(s + along / 2, out - away / 2, y), C = this.p3(s + along / 2, out + away / 2, y), D = this.p3(s - along / 2, out + away / 2, y); if (this.side > 0) this.flat(A, D, C, B, col, S.PAINT); else this.flat(A, B, C, D, col, S.PAINT); }
  /** An upright band along the road, both faces and a top: a low wall. */
  wall(a, b, out, h, thick, col, kind = S.STONE, y0 = null) {
    const n = Math.max(1, Math.round((b - a) / STEP)), { land } = this.t, f = this.side > 0;
    for (let i = 0; i < n; i++) {
      const s = a + ((b - a) * i) / n, e = a + ((b - a) * (i + 1)) / n, q = (at, o, up) => this.p3(at, o, (y0 ?? this.y(at, out)) + up), Q = (A, B, C, D) => (f ? land.quad(B, A, D, C, col, kind) : land.quad(A, B, C, D, col, kind));
      Q(q(s, out, -0.5), q(e, out, -0.5), q(e, out, h), q(s, out, h)); Q(q(s, out, h), q(e, out, h), q(e, out + thick, h), q(s, out + thick, h)); Q(q(e, out + thick, -0.5), q(s, out + thick, -0.5), q(s, out + thick, h), q(e, out + thick, h));
    }
  }
  /** The sea wall along the bay. */
  quay(a = this.a, b = this.b) {
    const n = Math.max(1, Math.round((b - a) / STEP)), p = {}, q = {};
    for (let i = 0; i < n; i++) {
      const s = a + ((b - a) * i) / n, e = a + ((b - a) * (i + 1)) / n; if (!this.e.wet[Math.round(s / STEP)] && !this.e.wet[Math.round(e / STEP)]) continue;
      this.road.toWorld(s, this.side * (this.road.wallAt(s, this.side) + this.D(s) - 0.1), p); this.road.toWorld(e, this.side * (this.road.wallAt(e, this.side) + this.D(e) - 0.1), q);
      const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz), k = this.side > 0 ? 1 : -1; // its face looks at the water
      this.t.place('seawall', { x: (p.x + q.x) / 2, y: G + 0.02, z: (p.z + q.z) / 2, ry: Math.atan2(dz * k, -dx * k) + this.quayTurn(p, q, s) }, { k: [l / 10 + 0.012, 1, 1] });
    }
  }
  quayTurn(p, q, s) { // the normal of p to q that points away from the road
    const { road, side } = this, c = road.toWorld(s, 0, _q), dx = q.x - p.x, dz = q.z - p.z, k = side > 0 ? 1 : -1, nx = dz * k, nz = -dx * k; return nx * (p.x - c.x) + nz * (p.z - c.z) < 0 ? Math.PI : 0;
  }

  /** Is there room for something `h` wide to each side, from out - front to out + deep? */
  fits(s, out, h, deep = h, front = 0) { if (out - front < 0.4 && !this.deck(s)) return false; const lim = out + deep + 0.4; return this.D(s) >= lim && this.D(s - h) >= lim && this.D(s + h) >= lim; }
  put(name, s, out, o = {}) {
    const [h, deep, front] = SIZE[name] || [0.6, 0.6, 0.6], k = o.k === undefined ? 1 : Array.isArray(o.k) ? o.k[0] : o.k, kz = Array.isArray(o.k) ? o.k[2] : k, t = Math.abs(Math.sin(o.turn || 0)) > 0.7, back = Math.cos(o.turn || 0) < -0.7, H = (t ? Math.max(deep, front) * kz : h * k), F = t ? h * k : (back ? front : deep) * kz, R = t ? h * k : (back ? deep : front) * kz;
    if (!this.fits(s, out, H, F, R)) return null;
    return this.t.put(name, s, this.side, out, { y: this.y(s, Math.max(0, out)), ...o });
  }
  /** On the ocean beach. */
  sand(name, s, out, o = {}) { const p = this.road.toWorld(s, this.side * (this.road.wallAt(s, this.side) + out), _p), c = coastAt(p.x, p.z); if (c < (o.near ?? 9) || c > 118) return null; return this.t.put(name, s, this.side, out, { y: groundAt(p.x, p.z) - 0.03, ...o }); }
  /** Afloat, or on piles in the water; r metres clear of the land. */
  sea(name, s, out, o = {}, r = 3) { const p = this.road.toWorld(s, this.side * (this.road.wallAt(s, this.side) + out), _p); if (coastAt(p.x, p.z) > -r) return null; return this.t.put(name, s, this.side, out, { y: 0, ...o }); }

  car(s, out, turn = 0) { const h = hash(Math.round(s * 7), Math.round(out * 3)); this.put(pick(CARS, h), s, out, { turn: turn + (hash(s, out, 2) < 0.4 ? Math.PI : 0), tint: pick(PAINT, hash(s, out, 1)) }); }
  /** Bays side by side, their noses to or from the road, with lines between them. */
  bays(a, b, out, full = 0.7, w = 2.7) { for (let s = a; s <= b + 0.01; s += w) { if (!this.fits(s, out, 0.1, 2.6)) continue; this.line(s, out, 0.1, 4.8); if (s + w <= b + 0.01 && hash(s, out, this.side) < full) this.car(s + w / 2, out + (hash(s, out, 3) - 0.5) * 0.5); } }
  row(name, a, b, out, step, o = {}) { const n = Math.max(1, Math.round((b - a) / step)); for (let i = 0; i <= n; i++) { const s = a + ((b - a) * i) / n; this.put(name, s, out, typeof o === 'function' ? o(s, i) : o); } }
  palm(name, s, out, k = 1) { if (out < 6.5 && this.deck(s)) return; // its crown would hang over the bridge
    this.put(name, s, out, { k: k * (0.88 + 0.26 * hash(s, out)), turn: hash(out, s) * 6.28, lean: name === 'coconut' ? 0.05 * hash(s, 3) : 0 }); }
  palms(name, a, b, out, step, k = 1) { const n = Math.max(1, Math.round((b - a) / step)); for (let i = 0; i <= n; i++) this.palm(typeof name === 'string' ? name : pick(name, hash(i, a, out)), a + ((b - a) * i) / n, out, k); }
  hedge(a, b, out, name = 'hedge', step = 2.05) { const n = Math.max(1, Math.round((b - a) / step)); for (let i = 0; i < n; i++) this.put(name, a + ((b - a) * (i + 0.5)) / n, out, { k: [((b - a) / n) / 2.05, 0.9 + 0.12 * hash(i, a), 1] }); }
  across(s, out0, out1, name = 'hedge') { for (let o = out0 + 1; o < out1; o += 2.05) this.put(name, s, o, { turn: Math.PI / 2 }); }
  /** Things strewn over a piece of land, each in its own square of `step` metres. */
  strew(a, b, o0, o1, step, fn) { for (let s = a + step / 2, i = 0; s < b; s += step, i++) for (let o = o0 + step / 2, j = 0; o < o1; o += step, j++) { const h = hash(Math.round(s), Math.round(o)), q = hash(Math.round(o), Math.round(s), 7); fn(s + (h - 0.5) * step * 0.7, o + (q - 0.5) * step * 0.7, hash(h, q), h, q); } }
  sitter(p, x, y, z, turn = 0) { this.t.by(pick(SEATED, hash(p.x, x)), p, x, y, z, { turn, tint: pick(CLOTH, hash(p.z, z)) }); }
  dot(s, out, dy, col, size = 0.8, blink = 0) { const p = this.road.toWorld(s, this.side * (this.road.wallAt(s, this.side) + out), _p); this.t.glint(p.x, (dy > 2 ? 0 : 0) + this.y(s, out) + dy, p.z, col, size, blink); }
}
const _p = {}, _q = {};
