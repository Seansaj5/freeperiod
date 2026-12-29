// What stands at fixed places in downtown Fort Lauderdale and is seen from kilometres away: the towers, the New River between its
// walls with everything moored on it, Andrews Avenue and its drawbridge, and the railway with its train. Places are [east, north].
import * as THREE from 'three';
import { Chunk } from '../chunk.js';
import { SLOTS } from '../gfx-slots.js';
import { rng } from '../util.js';
import { S, Site, pick } from './west-site.js';

// how far the front stands from the middle, width along the street, where its red lamps hang: [x, y, z] on the model
export const TOWERS = {
  prow: [18, 46, [18, 187, 0]], gilt: [21, 48, [0, 166, 0]], ribbon: [20, 46, [0, 168, 0]], linked: [19, 58, [-15.6, 176, 0], [15.6, 149, 0]], cubes: [19, 44, [0, 136, 0]], rising: [20, 46, [24, 152, -14], [-30, 160, 14]], sailfish: [20, 50, [-15, 132, -8]],
  courthouse: [19, 42, [-13.5, 100, 9]], frames: [19, 42, [0, 180, 0]], spinnaker: [21, 46, [0, 174, -12.1]], alhambra: [19, 54, [0, 158, -2]], heron: [18, 50, [-16, 96, -2]], terraces: [19.5, 46, [-14, 94, -12]], candle: [19, 38, [0, 210, 0]],
};
const MIDDLE = [[1980, 9060], [1560, 9270], [1180, 9130], [700, 9060], [200, 9220]]; // of the river
export const RAIL = [[770, 10100], [770, 9300], [768, 9070], [760, 8700], [772, 8300], [790, 8000], [770, 7800], [690, 7500], [600, 7150], [500, 6800], [440, 6400], [400, 5900]];
export const CROSS = [3619, 3843, 4075, 4339]; // side streets, just past the crosswalks the road paints for itself
export const ANDREWS = 1381; const BRIDGE = 768; // the street and the railway over the river, metres east
const BRICK = 0xb0705a, STONE = 0xd6c9b0, LAWN = 0x5f8a3e, WALK = 0xcbbfa8, TAR = 0x716e69, DY = 0.15;
const line = (e) => { for (let i = 1; i < MIDDLE.length; i++) if (e >= MIDDLE[i][0] || i === MIDDLE.length - 1) { const [a, b] = MIDDLE[i - 1], [c, d] = MIDDLE[i]; return d + ((b - d) * (e - c)) / (a - c); } return 0; };
const middle = (e) => (line(e - 16) + line(e - 8) + line(e) + line(e + 8) + line(e + 16)) / 5;
/** A point `off` metres north of the middle of the river, and the way it flows there (to the east). */
export function river(e, off = 0) { const k = (middle(e + 4) - middle(e - 4)) / 8, l = Math.hypot(1, k); return { e: e - (k / l) * off, n: middle(e) + off / l, a: Math.atan2(k, 1) }; }

export class Town {
  constructor(kit) {
    this.kit = kit; const { x } = kit, road = (this.road = x.w.city.byId.lauderdale), c = new Chunk(road, 24, SLOTS); c.rnd = rng(9540); this.r = c.rnd; // a stretch of the street that is never cleared
    const t = (this.t = new Site(kit, c)); this.streets(t); this.skyline(t); this.banks(t); this.boats(t); this.bridge(t); this.railway(t);
    this.ground = new THREE.Mesh(t.land.geometry(), x.skin); this.ground.position.set(c.base.x, 0, c.base.z); this.ground.userData.noShadow = true; kit.group.add(this.ground); kit.lamps.put(SLOTS, t.dots);
  }
  /** Stand a model at [e, n], its front to a compass bearing (0 north, 90 east). */
  at(name, e, n, bearing, o = {}) { return this.t.place(name, { x: -e, y: (o.y ?? 3.2) + (o.dy || 0), z: n, ry: (-bearing * Math.PI) / 180 }, o); }
  /** A flat piece of ground between corners [e, n], given anticlockwise as the map is read (north up). */
  flat(P, y, col, kind = S.CONCRETE) { const { base } = this.t.c, v = ([e, n]) => [-e - base.x, y, n - base.z], [a, b, c, d] = P.map(v); this.t.land.quad(a, b, c, d, col, kind, { uv: [P[0][0], P[0][1], P[2][0], P[2][1]] }); }
  rect(e0, n0, e1, n1, y, col, kind) { this.flat([[e0, n0], [e1, n0], [e1, n1], [e0, n1]], y, col, kind); }
  wall(a, b, y0, y1, col, kind = S.STONE) { const { base } = this.t.c, v = ([e, n], y) => [-e - base.x, y, n - base.z]; this.t.land.quad(v(a, y0), v(b, y0), v(b, y1), v(a, y1), col, kind); }

  /** The blocks and the streets between them. */
  streets(t) {
    const B = [[3521, 3610], [3628, 3834], [3852, 3948]];
    for (const side of [-1, 1]) for (const [a, b] of B) {
      t.strip(a, b, side, 0.36, 1.3, DY, 0xa9654f, S.BRICK, { step: 12 }); t.strip(a, b, side, 1.3, 5, DY, WALK, S.CONCRETE, { step: 12 }); t.strip(a, b, side, 5, 62, DY, 0xbdb3a2, S.CONCRETE, { step: 12 });
      t.strip(a - 6, b + 6, side, 62, 71, 0.04, TAR, S.ASPHALT, { step: 12 }); t.strip(a - 6, b + 6, side, 66.4, 66.6, 0.055, 0xe2b23c, S.PAINT, { step: 12 }); // the street behind
      if (side > 0) t.strip(a, b, side, 71, 150, DY, 0xb5ad9c, S.CONCRETE, { step: 12 });
    }
    for (const [a, b, side] of [[3948, 4066, 1], [4084, 4330, 1], [4348, 4384, 1], [3948, 4067, -1], [4083, 4331, -1], [4347, 4384, -1]]) {
      t.strip(a, b, side, 0.36, 1.3, DY, 0xa9654f, S.BRICK, { step: 8 }); t.strip(a, b, side, 1.3, side > 0 ? 5 : 4.6, DY, WALK, S.CONCRETE, { step: 8 }); if (side > 0) t.strip(a, b, 1, 5, 50, DY, 0xbdb3a2, S.CONCRETE, { step: 8 }); else t.strip(a, b, -1, 4.6, 60, 0.03, LAWN, S.GRASS, { step: 8 });
    }
    for (const s of CROSS) for (const side of [-1, 1]) { // side streets: tar, a yellow line, zebra, lamps, parked cars
      const L = side < 0 ? { 3619: 71, 3843: 165 }[s] || 32 : { 4075: 110, 4339: 70 }[s] || 150;
      t.strip(s - 6, s + 6, side, 0.2, L, 0.045, TAR, S.ASPHALT, { step: 12 }); t.strip(s - 0.08, s + 0.08, side, 7, L, 0.06, 0xe2b23c, S.PAINT, { step: 1 }); for (let k = -4; k <= 4; k++) t.strip(s + k * 1.2 - 0.3, s + k * 1.2 + 0.3, side, 2, 5, 0.062, 0xe8e4da, S.PAINT, { step: 1 });
      for (let o = 16; o < L - 8; o += 22) for (const k of [-1, 1]) if (Math.abs(o - 66) > 9) {
        t.put('rw_lamp', s + k * 7.6, side, o, { dy: DY, turn: Math.PI / 2 }); if (Math.abs(o - 55) > 9) t.put('royal', s + k * 7.6, side, o + 11, { dy: DY, k: 0.7 + this.r() * 0.2, turn: this.r() * 6 });
        if (this.r() < 0.7) t.put('parked_' + pick('abcdefghi', this.r()), s + k * 4.7, side, o + 5, { dy: 0.05, turn: k > 0 ? 0 : Math.PI, tint: pick(CARS, this.r()) });
      }
    }
    // from the street behind down to the lawns by the water
    const at = (s, o) => { const p = this.road.toWorld(s, -(this.road.wallAt(s, -1) + o), {}); return [-p.x, p.z]; };
    for (const [a, b] of [[3521, 3610], [3628, 3948]]) for (let s = a, n = Math.round((b - a) / 11), d = (b - a) / n; s < b - 1; s += d) { const P = at(s, 71), Q = at(s + d, 71), low = ([e]) => { const q = river(e, 61.5); return [e, q.n]; }; this.flat([low(Q), low(P), P, Q], 3.2, LAWN, S.GRASS); }
  }

  skyline(t) {
    const row = (side, list) => { for (const [name, s, tint, k = 1] of list) { const f = (FRONT[name] || TOWERS[name][0]) * k; this.lamps_(name, t.put(name, s, side, 5.2 + f, { dy: DY, tint, k })); } };
    row(-1, [['gilt', 3583], ['ribbon', 3653, 0xffffff], ['linked', 3710, 0xffffff], ['heron', 3801, 0xfff2ea], ['lofts', 3877, 0xffe8d4], ['terraces', 3931]]);
    row(1, [['cubes', 3545, 0xffffff], ['candle', 3589.5], ['sailfish', 3654], ['rising', 3706], ['frames', 3756, 0xffffff], ['lofts', 3806, 0xe8dccb], ['suites', 3873, 0xd9e6e4], ['lofts', 3920, 0xf2d9c0], ['courthouse', 3973], ['alhambra', 4027, 0xffffff], ['waves', 4113], ['lofts', 4163, 0xdfe8e2], ['walkup_b', 4207, 0xf6e6d0], ['suites', 4246], ['lofts', 4300, 0xffd9c4]]);
    // the second rank: along the river, behind the street, and on the south bank
    for (const [name, e, n, b, tint] of [['prow', 1424, 9378, 180, 0xffffff], ['linked', 1255, 9352, 180, 0xe6eef2], ['spinnaker', 1118, 9338, 205, 0xffffff],
      ['ribbon', 1420, 9700, 180, 0xf4e6cf], ['prow', 1262, 9706, 180, 0xdfe9ee], ['cubes', 1235, 9790, 180, 0xf3e8dc], ['frames', 1096, 9698, 180, 0xefe3cf], ['ribbon', 990, 9640, 160, 0xe3ecee], ['alhambra', 1462, 9800, 180, 0xffe3d6],
      ['alhambra', 1236, 9040, 0, 0xffd9cc], ['ribbon', 1440, 9105, 0, 0xfaf0e2], ['frames', 1130, 9010, 0, 0xffffff], ['walkup_b', 1060, 9022, 5, 0xf3dfc8], ['walkup_b', 1012, 9018, 5, 0xd9e8e6], ['walkup_a', 966, 9012, 5, 0xffe0cc]]) {
      const y = 3.4; this.lamps_(name, this.at(name, e, n, b, { y, tint })); if (TOWERS[name]) { const [f, w] = TOWERS[name]; this.pad(e, n, b, w + 8, 2 * f + 8, 3.4, 0xbdb3a2); } else this.pad(e, n, b, 34, 24, 3.4, 0xb9b2a4);
    }
  }
  pad(e, n, b, w, l, y, col, kind = S.CONCRETE) { const a = (b * Math.PI) / 180, X = [Math.cos(a), -Math.sin(a)], Z = [Math.sin(a), Math.cos(a)], v = (i, j) => [e + (X[0] * i * w) / 2 + (Z[0] * j * l) / 2, n + (X[1] * i * w) / 2 + (Z[1] * j * l) / 2]; this.flat([v(-1, -1), v(1, -1), v(1, 1), v(-1, 1)], y, col, kind); }
  lamps_(name, p) { const q = {}; for (const [x, y, z] of (TOWERS[name] || []).slice(2)) { this.t.on(p, x, y, z, q); this.t.glint(q.x, q.y, q.z, 0xff2a1e, 6, (this.red = !this.red) ? 0 : 0.45); } return p; }

  /** Sea walls, the brick promenade with its lamps and benches, lawns and palms. */
  banks(t) {
    const { r } = this, V = (e, o) => { const q = river(e, o); return [q.e, q.n]; };
    for (const b of [1, -1]) for (const [e0, e1] of [[642, 754], [782, b > 0 ? 840 : 832], [b > 0 ? 860 : 853, ANDREWS - 7.5], [ANDREWS + 7.5, 1560]]) {
      const n = Math.ceil((e1 - e0) / 10);
      for (let i = 0; i < n; i++) {
        const a = e0 + ((e1 - e0) * i) / n, c = e0 + ((e1 - e0) * (i + 1)) / n, band = (o0, o1, y, col, kind) => this.flat(b > 0 ? [V(a, o0), V(c, o0), V(c, o1), V(a, o1)] : [V(a, -o1), V(c, -o1), V(c, -o0), V(a, -o0)], y, col, kind);
        band(26.8, 27.6, 3.3, STONE, S.STONE); band(27.6, 34.6, 3.22, i % 2 ? BRICK : 0xa5644f, S.BRICK); band(34.6, 35.1, 3.24, STONE, S.STONE); band(35.1, 62, 3.17, LAWN, S.GRASS);
        if (b > 0) this.wall(V(a, 26.8), V(c, 26.8), -1.4, 3.3, STONE); else this.wall(V(c, -26.8), V(a, -26.8), -1.4, 3.3, STONE);
      }
      for (const [e, s] of [[e0, 1], [e1, -1]]) { const p = V(e, b * 26.8), q = V(e, b * 40); if ((b > 0) === (s > 0)) this.wall(q, p, -1.4, 3.3, STONE); else this.wall(p, q, -1.4, 3.3, STONE); }
      for (let e = e0 + 3.4; e < e1 - 3; e += 6.1) { const q = river(e, b * 27.9); this.at('rw_rail', q.e, q.n, (-q.a * 180) / Math.PI, { y: 3.22 }); }
      for (let e = e0 + 6, i = 0; e < e1 - 4; e += 9, i++) {
        const q = (o, d = 0) => river(e + d, b * o), face = (o) => (b > 0 ? 180 : 0) - (o.a * 180) / Math.PI; let p = q(34);
        if (i % 2) { this.at('rw_lamp', p.e, p.n, face(p), { y: 3.2 }); } else { this.at('bench', p.e, p.n, face(p), { y: 3.22 }); p = q(34, 3); this.at(i % 4 ? 'bin' : 'planter', p.e, p.n, 0, { y: 3.22, tint: 0x2f8f9a }); }
        p = q(37.5); this.at(i % 5 === 2 ? 'poinciana' : i % 3 ? 'royal' : 'coconut', p.e, p.n, r() * 360, { y: 3.12, k: i % 5 === 2 ? 0.7 : 0.8 + r() * 0.3 });
        p = q(36.4, 4.5); this.at(pick(['flowerbed', 'croton', 'hibiscus', 'bush_flower'], r()), p.e, p.n, face(p), { y: 3.17, tint: pick([0xe8407a, 0xf0a03a, 0xffffff, 0x9a5ae0], r()) });
        p = q(47 + r() * 11, r() * 5); if (this.clear(p, b)) this.at(pick(['oak', 'coconut', 'banyan', 'sabal', 'date_palm', 'sea_grape'], r()), p.e, p.n, r() * 360, { y: 3.12, k: 0.75 + r() * 0.35 });
      }
    }
    // houses with a view: north bank, then south. [model, east, metres from the middle of the river, tint, turn]
    for (const [name, e, o, tint, turn = 0] of [['inn', 1090, 58, 0xffffff], ['wharf', 1186, 47, 0xffffff], ['tiki', 1222, 44], ['brewpub', 1290, 48], ['rw_pavilion', 1040, 48], ['tiki', 1424, 45], ['rw_pavilion', 1490, 46], ['boathouse', 905, -47], ['wharf', 1290, -48, 0xf0dcc0], ['rw_pavilion', 1080, -47], ['tiki', 965, -46], ['brewpub', 1178, -47], ['boathouse', 700, 50], ['walkup_a', 812, 47, 0xe4ecd8], ['walkup_b', 690, -50, 0xf2e4d2], ['tiki', 806, -45]]) {
      const q = river(e, o); this.at(name, q.e, q.n, (o > 0 ? 180 : 0) - (q.a * 180) / Math.PI + turn, { y: 3.18, tint });
    }
    // the two great houses in the bend of the street, on a paved square each
    this.pad(941, 9203, 235, 82, 76, 3.32, 0xcdbf9f, S.STONE); this.at('arts', 932, 9196, 235, { y: 3.33 }); this.pad(984, 9336, 292, 76, 58, 3.32, 0xc3b9a6); this.at('museum', 972, 9341, 292, { y: 3.33 });
    { const q = river(1010, 40); this.at('rw_arch', q.e, q.n, 180, { y: 3.2 }); this.rect(1002, q.n, 1018, 9300, 3.3, BRICK, S.BRICK); for (let n = q.n + 10; n < 9290; n += 13) for (const k of [-1, 1]) { this.at('royal', 1010 + k * 10, n, r() * 360, { y: 3.1, k: 0.9 }); this.at('rw_lamp', 1010 + k * 8.6, n + 6, 90, { y: 3.18 }); } }
  }
  /** Room for a tree on the lawn: not where a house stands. */
  clear(p, b) { const L = b > 0 ? [[1090, 18], [1186, 20], [1222, 12], [1290, 18], [1040, 10], [1424, 12], [1490, 10], [700, 22], [812, 20], [1010, 14], [941, 48], [1255, 0]] : [[905, 22], [1290, 20], [1080, 10], [965, 12], [1178, 18], [690, 22], [806, 12]]; return !L.some(([e, w]) => Math.abs(p.e - e) < w + 5) && Math.abs(p.e - ANDREWS) > 16 && Math.abs(p.e - 848) > 26; }

  boats(t) {
    const { r } = this, L = { yacht: [34, 7.4], sportfish: [19, 5.6], sloop: [14.5, 4.2], skiff: [7.6, 2.5], paddler: [38, 9.6] };
    const moor = (b, list, from, to = 874) => { let e = from; const A = ANDREWS + b * 7.3; for (const name of list) { if (typeof name === 'number') { e -= name; continue; } const [l, w] = L[name]; if (e - l < to) break; if (e > A - 18 && e - l < A + 18) e = A - 18; const q = river(e - l / 2, b * (24.4 - w / 2 - 0.55)); this.at(name, q.e, q.n, (r() < 0.5 ? 90 : 270) - (q.a * 180) / Math.PI, { y: 0, tint: pick([0xffffff, 0x2f4f7a, 0xffffff, 0x2f8f9a, 0xc8453a, 0xf0d9a8], r()) }); e -= l + 2.5 + Math.abs(river(e).a - river(e - l - 12).a) * 26; } };
    moor(1, ['yacht', 'sportfish', 'yacht', 'sloop', 'yacht', 'yacht', 'sportfish', 'sloop', 'yacht', 'skiff', 2, 'paddler', 2, 'skiff', 'yacht', 'sportfish', 'yacht', 'sloop', 'sloop', 'yacht', 'skiff', 'sportfish', 'sloop', 'yacht', 'skiff', 'sloop'], 1556);
    moor(-1, ['sportfish', 'yacht', 'sloop', 'yacht', 'yacht', 'sportfish', 'sloop', 'yacht', 'skiff', 'skiff', 'yacht', 'sportfish', 'yacht', 'sloop', 'yacht', 'sportfish', 'yacht', 'skiff', 'sportfish', 'skiff', 'skiff', 'yacht', 'sloop', 'sportfish', 'yacht', 'skiff', 'sloop'], 1550);
    moor(1, ['sloop', 'skiff', 'skiff', 'skiff'], 832, 786); moor(-1, ['skiff', 'skiff', 'sloop', 'skiff'], 832, 786); moor(1, ['sportfish', 'sloop', 5, 'yacht'], 750, 644); moor(-1, ['yacht', 'skiff', 'sportfish'], 750, 644); // beyond the motorway
    for (const b of [1, -1]) for (const [e0, e1] of [[876, ANDREWS - 30], [ANDREWS + 24, 1550]]) for (let e = e0; e < e1; e += 15.5) { const q = river(e, b * 25.6); this.at('rw_dock', q.e, q.n, (b > 0 ? 180 : 0) - (q.a * 180) / Math.PI, { y: 0 }); if (Math.round(e) % 2) t.glint(-q.e, 1.9, q.n, 0x9fd8ff, 0.8); }
    this.taxis = [0, 0.5].map((at) => ({ at, m: this.kit.stock.mover('taxi') }));
  }

  /** Andrews Avenue: the drawbridge, its two moving leaves, cars that wait. */
  bridge(t) {
    const n = middle(ANDREWS); this.at('drawbridge', ANDREWS, n, 0, { y: 0 }); this.rect(ANDREWS - 6.4, n - 330, ANDREWS + 6.4, n - 79.8, 3.24, TAR, S.ASPHALT); this.rect(ANDREWS - 6.4, n + 79.8, ANDREWS + 6.4, 9470, 3.24, TAR, S.ASPHALT);
    this.leaves = [-1, 1].map((s) => ({ s, n: n + s * 17.1, m: this.kit.stock.mover('drawleaf') })); const climb = (z) => { const u = Math.max(0, Math.min(1, (80 - Math.abs(z)) / 46)); return 3.18 + 3.42 * u * u * (3 - 2 * u); };
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = s * (30 + i * 7.5 + this.r()), g = Math.atan(Math.abs(climb(z + 1) - climb(z - 1)) / 2); this.at('parked_' + pick('abcdefghi', this.r()), ANDREWS - s * 3.2, n + z, s > 0 ? 180 : 0, { y: climb(z) + 0.02, lean: -g, tint: pick(CARS, this.r()) }); }
    for (let k = 0; k < 20; k++) for (const s of [-1, 1]) for (const y of [n - 92 - k * 9, n + 92 + k * 9]) if (y < 9460) this.at(k % 2 ? 'rw_lamp' : 'royal', ANDREWS + s * 8.2, y, 90, { y: 3.15, k: k % 2 ? 1 : 0.8 });
  }

  /** Track, bridge, station and train. The line is a table of points two metres apart. */
  railway(t) {
    const P = []; for (let i = 1; i < RAIL.length; i++) { const [a, b] = RAIL[i - 1], [c, d] = RAIL[i], n = Math.round(Math.hypot(c - a, d - b) / 2); for (let k = 0; k < n; k++) P.push([a + ((c - a) * k) / n, b + ((d - b) * k) / n]); }
    const R = 60; this.way = P.map((_, i) => { let e = 0, n = 0; for (let k = -R; k <= R; k += 6) { const q = P[Math.max(0, Math.min(P.length - 1, i + k))]; e += q[0]; n += q[1]; } return [e / 21, n / 21]; }).slice(R, -R); // bends as trains like them
    { const W = this.way, L = [W[0]]; let left = 2; for (let i = 1; i < W.length; i++) { let [a, b] = W[i - 1]; const [c, d] = W[i]; for (let l = Math.hypot(c - a, d - b); l >= left; l = Math.hypot(c - a, d - b)) { const u = left / l; a += (c - a) * u; b += (d - b) * u; L.push([a, b]); left = 2; } left -= Math.hypot(c - a, d - b); } this.way = L; } // two metres apart again
    const W = this.way, mid = middle(BRIDGE), lay = (i, j) => { const [a, b] = W[i], [c, d] = W[j]; this.at('track', (a + c) / 2, (b + d) / 2, (Math.atan2(c - a, d - b) * 180) / Math.PI, { y: 3.18, k: [1, 1, Math.hypot(c - a, d - b) / 19.9] }); };
    const up = W.findIndex((q) => q[1] < mid + 32), down = W.findIndex((q) => q[1] < mid - 32); for (let i = up; i >= 10; i -= 10) lay(i - 10, i); for (let i = down; i + 10 < W.length; i += 10) lay(i, i + 10);
    this.at('railbridge', W.find((q) => q[1] < mid)[0], mid, 0, { y: 0 });
    const x = (n) => W.reduce((a, q) => (Math.abs(q[1] - n) < Math.abs(a[1] - n) ? q : a)); this.stop = 8790; for (const n of [8820, 8790, 8760]) { const [e] = x(n), b = Math.atan2(x(n - 10)[0] - x(n + 10)[0], -20); this.at('stop', e + 3.65, n, 270 + ((b * 180) / Math.PI - 180), { y: 3.15 }); }
    for (const n of [8880, 8690, 8260, 7600]) { const [e] = x(n); this.at('signal_rail', e - 3.4, n, 0, { y: 3.1 }); t.glint(-e + 3.4, 8.1, n - 0.4, 0xff3020, 1.4); }
    this.train = [this.kit.stock.mover('loco'), ...[0, 1, 2, 3].map(() => this.kit.stock.mover('coach'))]; this.long = (W.length - 1) * 2; this.halt = W.findIndex((q) => q[1] < this.stop - 40) * 2;
  }
  /** Where the engine is after `time` seconds: it brakes for the station, waits, and goes on; then the next one comes from the other end. */
  run(time) {
    const v = 19, brake = 14, wait = 40, stopAt = this.halt, d = v * brake / 2, A = (stopAt - d) / v, T = A + brake + wait, all = T + brake + (this.long - stopAt - d) / v, t = ((time + A - 20) % all + all) % all;
    if (t < A) return t * v; if (t < A + brake) { const u = t - A; return A * v + v * u - (v * u * u) / (2 * brake); } if (t < T) return stopAt; if (t < T + brake) { const u = t - T; return stopAt + (v * u * u) / (2 * brake); } return stopAt + d + (t - T - brake) * v;
  }
  tick(time, cam) {
    const { x, z } = cam.position, near = Math.hypot(x + 1000, z - 8600); if (near > 3200) return;
    const W = this.way, along = (d) => { const i = Math.max(0, Math.min(W.length - 2, Math.floor(d / 2))), u = d / 2 - i; _a[0] = W[i][0] + (W[i + 1][0] - W[i][0]) * u; _a[1] = W[i][1] + (W[i + 1][1] - W[i][1]) * u; return _a; }, head = this.run(time);
    for (let i = 0; i < 5; i++) {
      const m = this.train[i], d = head - (i ? 23.6 + (i - 1) * 26 : 0), l = i ? 9 : 7; m.shown = d > 14 && d < this.long - 14; if (!m.shown) continue;
      along(d + l); const e = _a[0], n = _a[1]; along(d - l); _p.set(-(e + _a[0]) / 2, 3.19, (n + _a[1]) / 2); m.matrix.compose(_p, _q.setFromAxisAngle(_y, Math.atan2(_a[0] - e, n - _a[1])), _s);
    }
    { // two and a half minutes: shut, up, open, down
      const t = time % 150, k = Math.max(0, Math.min(1, t < 118 ? (t - 90) / 9 : (138 - t) / 9)), up = k * k * (3 - 2 * k) * 1.2;
      for (const { s, n, m } of this.leaves) m.matrix.compose(_p.set(-ANDREWS, 6.6, n), _q.setFromEuler(_e.set(-up, s > 0 ? Math.PI : 0, 0, 'YXZ')), _s);
    }
    for (const w of this.taxis) { // up one side of the river and down the other
      const u = (time / 260 + w.at) % 1, back = u > 0.5, v = back ? (1 - u) * 2 : u * 2, k = Math.min(1, Math.min(v, 1 - v) * 40), q = river(905 + v * 640, (back ? 5.5 : -5.5) * k), turn = ((1 - k) * Math.PI) / 2; // k: 0 half way through a turn at either end
      w.m.matrix.compose(_p.set(-q.e, 0.04 * Math.sin(time * 1.3 + w.at * 9), q.n), _q.setFromEuler(_e.set(0, q.a + (back ? Math.PI / 2 + (v < 0.5 ? turn : -turn) : -Math.PI / 2 + (v < 0.5 ? -turn : turn)), 0.015 * Math.sin(time * 0.9), 'YXZ')), _s);
    }
  }
  dispose() { this.ground.geometry.dispose(); }
}
const FRONT = { waves: 17, suites: 11.5, lofts: 10, walkup_b: 2 };
export const CARS = [0x3f9aa6, 0xc23a34, 0xf0e6d2, 0x2f4a6a, 0xe0b45a, 0x26282c, 0x9aa4ac, 0xe8e8e6, 0x5a6a3a, 0xffffff];
const _a = [0, 0], _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _y = new THREE.Vector3(0, 1, 0), _e = new THREE.Euler();
