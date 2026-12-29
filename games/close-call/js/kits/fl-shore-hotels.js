// The land side of A1A: pavement and palms, the hotels, motels and bars of the plan (fl-shore-plan.js), side streets, the lane behind
// and a second row, the park at the north end.
import { S, hash, pick, shade } from './west-site.js';
import { PARK, PLOTS, STREETS, flat } from './fl-shore-plan.js';

const Y = 3.2, HALF = 6.6, ROW = ['slice', 'shell', 'tees', 'scuba', 'low', 'tacos', 'scoop', 'surf2'];
export const CARS = [...'abcdefghi'].map((k) => 'parked_' + k), PAINTS = [0xf4f4f2, 0x24272c, 0x9aa4ac, 0xc23a34, 0x2f5f9a, 0xe0b45a, 0x3f9aa6, 0xd8d2c6, 0x5a6a5a, 0xf08a5a];
const PAVE = [[0xc9b699, 0xb39c7e, S.STONE], [0xc79c80, 0xb98a6e, S.BRICK], [0xbfb7a8, 0xa9a294, S.CONCRETE], [0xc4b6a2, 0xd2a58c, S.STONE], [0xb98a72, 0xcfae90, S.BRICK]]; // laid in two shades
// the second row: model (some from the back streets of Miami Beach), its width and depth, tints
const BACK = [['flats_a', 21, 0], ['block_a', 39, 0], ['mid_panels', 37, 1], ['flats_b', 23, 0], ['block_b', 25, 0], ['mid_corner', 27, 1], ['flats_c', 24, 0], ['garage', 51, 0]];
const WALLS = [0xf7e3c8, 0xd6ebe6, 0xf6d3c4, 0xf4efe6, 0xe4ecd0, 0xf9e0ae, 0xd9e2ee];

/** How wide each model of the front row is. */
const WIDE = { pod_shell: 53, pod_terrace: 45, pod_shops: 41, pod_court: 79, mid_corner: 27, mid_panels: 37, mid_grid: 29, mid_boxes: 27, garage: 51, motel_court: 39, motel_wing: 26, motel_fold: 27, bar_corner: 19, bar_palapa: 16, bar_glass: 27, shop_surf: 14, shop_row: 33, shop_cone: 10, shop_market: 25, plaza: 25, shades: 15, park_gate: 26, ranger: 8, condo_70: 50, terraces: 64 };
/** The gaps in the front row, side by side: [from, to]. They become gardens and small car parks. */
const GAPS = Object.fromEntries([-1, 1].map((side) => {
  const full = PLOTS.filter((p) => p[2] === side && p[3] < 42).map((p) => [p[1] - (WIDE[p[0]] || 30) / 2, p[1] + (WIDE[p[0]] || 30) / 2]); if (side < 0) { for (const s of STREETS) full.push([s - HALF, s + HALF]); full.push([PARK[0], PARK[1]]); } else full.push([-444, 1250]);
  full.sort((a, b) => a[0] - b[0]); const out = []; let at = -585; for (const [a, b] of full) { if (a - at > 4.5) out.push([at, a]); at = Math.max(at, b); } if (at < 1738) out.push([at, 1738]); return [side, out];
}));

export class Hotels {
  constructor(w) { this.w = w; }

  fill(t, c) {
    const a = flat(c.s0 + 0.01), b = a + c.length; this.a = a; this.b = b; this.st = (s) => c.road.station(s);
    for (const side of [-1, 1]) {
      if (side > 0 && a > -200 && b < 1300) continue; // sand
      this.ground(t, c, side); this.kerb(t, c, side);
      if (side < 0) for (const s of STREETS) if (s > a - 12 && s < b + 12) this.street(t, s, a, b);
      this.behind(t, side); this.gaps(t, side);
    }
    for (const P of PLOTS) if (P[1] >= a && P[1] < b) this.plot(t, P);
    this.park(t, a, b);
  }
  onStreet(s, side, k = HALF) { return side < 0 && STREETS.some((q) => Math.abs(q - s) < k); }
  /** Ground level: the road's own on the ramp down from the bridge, level after that. */
  y(t, s) { return s < -590 ? Math.max(Y, Math.min(t.c.road.elev(this.st(s)), Y + 1.2)) : Y; }

  ground(t, c, side) {
    const { a, b, st } = this;
    for (let s = Math.floor(a / 8) * 8; s < b; s += 8) {
      const s0 = Math.max(a, s), s1 = Math.min(b, s + 8), m = (s0 + s1) / 2; if (s1 - s0 < 0.05) continue;
      if (side > 0 && m > -444 && m < 1262) { if (m < -232) this.gore(t, c, s0, s1); continue; }
      const pk = side < 0 && m > PARK[0] && m < PARK[1], late = m > 1230, block = Math.floor(hash(STREETS.filter((q) => q < m).length, side) * PAVE.length), [colA, colB, kind] = PAVE[block], odd = ((Math.round(s / 8) % 2) + 2) % 2, col = odd ? colB : colA, col2 = odd ? colA : colB, ramp = m < -585, dy = 0;
      // the strips are cut where a side street comes in
      let cuts = [[s0, s1]]; if (side < 0) for (const q of STREETS) cuts = cuts.flatMap(([x, y]) => [[x, Math.min(y, q - HALF)], [Math.max(x, q + HALF), y]].filter(([u, v]) => v - u > 0.05));
      for (const [x, y] of cuts) {
        const mid = (x + y) / 2, go = (o0, o1, C, K, d = dy, d1 = d) => { if (t.free(st(mid), side, (o0 + o1) / 2, Math.min(2.4, (o1 - o0) / 2))) t.strip(x, y, side, o0, o1, d, C, K, { step: 9, dy1: d1 }); };
        const strip = (o0, o1, C, K) => { if (t.free(st(mid), side, (o0 + o1) / 2, Math.min(2.4, (o1 - o0) / 2))) t.strip(x, y, side, o0, o1, 0, C, K, { step: 9, y: Y }); };
if (ramp) { this.bank(t, c, side, x, y); strip(56, 92, 0xd8cdb8, S.CONCRETE); continue; }
        if (pk) { go(2.7, 5.4, 0xd8c7a8, S.STONE); go(5.4, 9, 0x7fa04c, S.GRASS); for (const [o0, o1] of [[9, 24], [24, 46], [46, 70], [70, 92]]) strip(o0, o1, shade(0x6f9444, 0.86 + 0.2 * hash(s, o0)), S.GRASS); continue; }
        go(2.7, 4.7, late ? 0x86a552 : 0xb9967c, late ? S.GRASS : S.BRICK); go(4.7, 9.4, col, kind); go(9.4, 14, col2, kind); strip(14, 24, shade(col, 0.95), S.CONCRETE); strip(24, 34, shade(col2, 0.95), S.CONCRETE); strip(34, 52, 0x86a552, S.GRASS);
        if (Math.abs(mid) < 5000) { strip(52, 59, 0x74716b, S.ASPHALT); strip(59, 62, 0xcfc6b6, S.CONCRETE); strip(62, 92, hash(Math.floor(s / 40), side) < 0.5 ? 0x86a552 : 0xcac1b0, hash(Math.floor(s / 40), side) < 0.5 ? S.GRASS : S.CONCRETE); }
      }
    }
  }

  /** Lawn over the slope beside the ramp that comes down from the bridge, with groups of palms and shrubs. */
  bank(t, c, side, s0, s1) {
    const { st } = this, r = t.rnd, O = [2.7, 5, 9, 13, 17, 21, 26, 40, 56], q = (s, o) => { const p = c.local(st(s), side * (c.road.wallAt(st(s), side) + o), 0); p[1] = Math.max(Y, c.ground(st(s), side, o) + 0.06); return p; };
    for (let i = 0; i < O.length - 1; i++) {
      const a = O[i], b = O[i + 1]; if (!t.free(st((s0 + s1) / 2), side, (a + b) / 2, Math.min(2.4, (b - a) / 2))) continue; const col = i % 3 === 1 ? 0x7d9d4c : 0x86a552;
      if (side > 0) t.land.quad(q(s0, a), q(s0, b), q(s1, b), q(s1, a), col, S.GRASS, { uv: [s0, a, s1, b] }); else t.land.quad(q(s0, a), q(s1, a), q(s1, b), q(s0, b), col, S.GRASS, { uv: [s0, a, s1, b] });
    }
    for (let i = 0; i < 5; i++) {
      const s = s0 + r() * (s1 - s0), o = 8 + r() * 44; if (!t.free(st(s), side, o, 3) || PLOTS.some((p) => p[2] === side && Math.abs(p[1] - s) < (WIDE[p[0]] || 40) / 2 + 3 && o > p[3] - 9 && o < p[3] + 34)) continue;
      t.put(i < 3 ? pick(['coconut', 'royal', 'sabal', 'sea_grape', 'poinciana', 'date_palm', 'oak'], r()) : pick(['bush', 'hibiscus', 'bougainvillea', 'fern', 'bush'], r()), st(s), side, o, { y: Math.max(Y, c.ground(st(s), side, o)), turn: r() * 6.28, k: 0.8 + r() * 0.4 });
    }
  }

  /** The green point between A1A and the ramp that joins it from the right: as wide as there is room. */
  gore(t, c, s0, s1) {
    const { st } = this, r = t.rnd, room = (s) => { let o = 3; while (o < 60 && t.free(st(s), 1, o + 1, 0.9)) o += 1; return o; }, A = room(s0 + 0.01), B = room(s1 - 0.01); if (Math.max(A, B) < 4) return;
    const P = (s, o) => { const q = c.local(st(s), t.c.road.wallAt(st(s), 1) + o, 0); q[1] = Y; return q; }, w = (o, k) => 2.7 + (o - 2.7) * k;
    for (const [k0, k1, col] of [[0, 0.4, 0x86a552], [0.4, 0.75, 0x6f9444], [0.75, 1, 0x7d9d4c]]) t.land.quad(P(s0, w(A, k0)), P(s0, w(A, k1)), P(s1, w(B, k1)), P(s1, w(B, k0)), col, S.GRASS, { uv: [s0, w(A, k0), s1, w(B, k1)] });
    const o1 = Math.min(A, B) - 2; if (o1 < 5) return;
    for (let i = 0, n = Math.min(14, 2 + o1 * 0.4); i < n; i++) { const o = 6 + r() * (o1 - 6), s = s0 + r() * (s1 - s0); if (o1 > 7 && t.free(st(s), 1, o, 1.8)) t.put(pick(o < 11 ? ['bush', 'hibiscus', 'fern', 'bougainvillea', 'bush', 'hedge_low'] : ['sea_grape', 'coconut', 'sabal', 'royal', 'poinciana', 'bougainvillea', 'date_palm', 'sea_grape'], r()), st(s), 1, o, { y: Y, turn: r() * 6.28, k: 0.8 + r() * 0.45 }); }
  }

  /** A street that comes in from the lagoon: asphalt, pavements, palms, parked cars. */
  street(t, s, a, b) {
    const { st } = this, r = () => hash(s, ++this.n), y = Y - 0.03; this.n = 0; const own = s >= a && s < b;
    const band = (s0, s1, o0, o1, col, kind, h = y) => { const x = Math.max(a, s0), e = Math.min(b, s1); if (e - x < 0.02 || !t.free(st(s), -1, (o0 + o1) / 2, 3)) return; t.strip(x, e, -1, o0, o1, 0, col, kind, { step: 8, y: h }); };
    for (const [o0, o1] of [[2.6, 22], [22, 52], [52, 92]]) { band(s - 3.7, s + 3.7, o0, o1, 0x716e69, S.ASPHALT); for (const k of [-1, 1]) band(k < 0 ? s - HALF : s + 3.7, k < 0 ? s - 3.7 : s + HALF, o0, o1, 0xd8ccba, S.CONCRETE, Y + 0.09); }
    if (!own) return;
    for (let o = 9; o < 88; o += 9) band(s - 0.07, s + 0.07, o, o + 4, 0xf0c040, S.PAINT, y + 0.02); band(s - 3.4, s - 0.3, 4.4, 5.0, 0xf4f4f0, S.PAINT, y + 0.02);
    for (let o = 14; o < 88; o += 6.4) for (const k of [-1, 1]) if (r() < 0.55 && t.free(st(s + k * 2.7), -1, o, 2)) t.put(pick(CARS, r()), st(s + k * 2.7), -1, o, { y, turn: k > 0 ? 0 : Math.PI, tint: pick(PAINTS, r()) });
    for (let o = 11; o < 88; o += 13) for (const k of [-1, 1]) if (t.free(st(s + k * 5.6), -1, o, 1)) t.put(r() < 0.6 ? 'royal' : 'sabal', st(s + k * 5.6), -1, o, { y: Y, turn: r() * 6, k: 0.8 + r() * 0.25 });
  }

  /** The strip between the kerb and the fronts: palms, hedges, benches, lights in the ground. */
  kerb(t, c, side) {
    const { a, b, st } = this, r = t.rnd;
    for (let q = Math.ceil(a / 6.5) * 6.5; q < b; q += 6.5) {
      if (this.onStreet(q, side, 8.6) || !t.free(st(q), side, 5, 2)) continue;
      const i = ((Math.round(q / 6.5) % 4) + 4) % 4, ramp = q < -590, y = this.y(t, q), w = r(), late = q > 1230;
      if (i % 2 === 0) { t.put(ramp || late ? (w < 0.5 ? 'sabal' : 'coconut') : i ? 'royal' : 'coconut', st(q), side, 3.7, { y, turn: w * 6, k: (i ? 0.92 : 0.86) + r() * 0.16 }); if (!ramp) t.dot(st(q), side, 4.2, 0.4, 0xffd9a0, 0.5); }
      else if (w < 0.5) t.put('hedge_low', st(q), side, 3.7, { y }); else if (w < 0.7) t.put('planter', st(q), side, 3.7, { y }); else if (w < 0.8 && !ramp) { t.put('bench', st(q), side, 5.2, { y, turn: Math.PI }); } else if (w < 0.88 && !ramp) { t.put('cycles', st(q), side, 4.2, { y }); t.put('bike', st(q), side, 4.2, { y, turn: Math.PI / 2, tint: pick(PAINTS, r()) }); } else if (w < 0.94 && !ramp && !late) t.put('scooter', st(q), side, 4.0, { y, turn: 0.4, tint: pick(PAINTS, r()) }); else t.put('hibiscus', st(q), side, 3.7, { y, k: 0.8 });
    }
  }

  /** One entry of the plan with all that belongs to it. */
  plot(t, [model, s, side, out, o]) {
    const { w, st } = this, r = t.rnd, W = this.w; if (o.tall) return W.raise(t, model, s, side, out, o); // towers belong to the skyline (fl-shore.js)
    const p = t.put(model, st(s), side, out, { y: Y, tint: o.tint, turn: o.turn }); void w; void r;
    if (o.sign === 'row') { for (let k = 0; k < 4; k++) { const x = -12 + 8 * k; t.board(p, W.cells[ROW[(Math.abs(Math.round(s)) + k * 3) % ROW.length]], x - 0.1, k % 2 ? 3.72 : 3.62, k % 2 ? 0.03 : 0.03, 3.4, k % 2 ? 0.0 : 0.0); t.board(p, W.cells[ROW[(Math.abs(Math.round(s)) + k * 3) % ROW.length]], x, 6.95 + (0, [0, 0.7, 0.2, 1.1][k]) * 0.5 - 0.3, 0.035, 3.6, 0.9, { glow: 0.9 }); } }
    else if (Array.isArray(o.sign)) { const [cell, x, y, z] = o.sign, q = t.by('pylon_slab', p, x - 14, y - 0.2, z, {}); t.board(q, W.cells[cell], 0, 1.1, 0.26, 2.9, 1.0, { glow: 0.7 }); }
    else if (o.sign) { const [x, y, z, l] = o.at; t.board(p, W.cells[o.sign], x, y, z + 0.02, l, l / 4, { glow: 1.1 }); }
    if (o.pylon) { const q = t.put('pylon_motel', st(s - 11 * side * -1), side, 5.4, { y: Y, turn: side * -0.5 }); for (const k of [0, Math.PI]) { const c = Math.cos(k); t.board(q, W.cells[o.pylon], -0.2 * 1, 5.18, 0.235 * c, 4.4, 1.5, { turn: k, glow: 1.3 }); } }
    for (const [n, x, y, z, k] of o.on || []) t.by(n, p, x, y, z, { k });
    this.garden(t, p, model);
  }

  /** Plants, tables and cars that go with a kind of building. */
  garden(t, p, model) {
    const r = t.rnd, by = (n, x, z, o = {}) => t.by(n, p, x, o.y || 0, z, { turn: r() * 6, ...o });
    if (model === 'pod_shell') { for (const x of [-24, -18.6, 18.6, 24]) by('royal', x, 3.2, { k: 0.8 }); for (const x of [-20, -7, 7, 20]) by('sabal', x, -4.4, { y: 7.7, k: 0.62 }); by(pick(CARS, r()), -4.4, 3.4, { turn: 1.57, tint: 0x24272c }); by(pick(CARS, r()), 3.2, 3.3, { turn: 1.57, tint: 0xf4f4f2 }); for (const x of [-21, -16, 16, 21]) by('bougainvillea', x, 2.6, { k: 0.6 }); }
    if (model === 'pod_terrace') { for (const x of [-21, -10.5, 4.6, 22.6]) by('royal', x, x > 5 ? 2.4 : 7.4, { k: 0.78 }); by(pick(CARS, r()), 13.4, 3.4, { turn: 1.57, tint: pick(PAINTS, r()) }); for (const x of [-18, 2, 18]) by('sabal', x, -5.4, { y: 8.7, k: 0.55 }); }
    if (model === 'pod_shops') { for (const x of [-6.5, 6.5]) by('coconut', x, 1.8, { k: 0.72 }); for (const x of [-9.8, 3.4, 16]) by('cafe_set', x, 3.0, { tint: 0xf0ece2 }); for (const x of [-16, -5, 6, 17]) by('sabal', x, -3.4, { y: 11, k: 0.5 }); }
    if (model === 'pod_court') { const q = t.by('plaza', p, 0, 0, 12, { k: 0.38 }); void q; for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) by('royal', s * (14 + i * 7.2), 5.8, { k: 0.8 }); by(pick(CARS, r()), s * 4.5, 4.0, { turn: 1.57 * s, tint: pick(PAINTS, r()) }); } for (const x of [-30, -15, 15, 30]) by('date_palm', x, -4.6, { y: 6.8, k: 0.5 }); }
    if (model === 'motel_court') for (const [x, z] of [[-8.2, -14.6], [8.3, -14.4], [-8.4, -3], [8.4, -2.6]]) by(z < -10 ? 'coconut' : 'sabal', x, z, { k: 0.72 });
    if (model === 'motel_wing') { for (const z of [-6, -14, -22]) { by(pick(CARS, r()), 11.5, z, { turn: 1.57, tint: pick(PAINTS, r()) }); by('hibiscus', -9.4, z + 3, { k: 0.8 }); } by('coconut', -9.6, -1, { k: 0.8 }); }
    if (model === 'bar_palapa') { for (const [x, z] of [[-7.8, -1.6], [7.8, -2], [-7.4, -12.6], [7.6, -12]]) by('coconut', x, z, { k: 0.8 + r() * 0.2 }); for (let i = 0; i < 6; i++) t.glint(...this.xyz(t, p, Math.sin(i) * 6, 3, -6.9 + Math.cos(i) * 6), 0xffc070, 0.6);
      const P = Array.from({ length: 8 }, (_, i) => { const e = ((i + 0.5) / 8) * 6.283; return [Math.sin(e) * 7.5, 2.86, -6.9 + Math.cos(e) * 7.5]; }); P.forEach((q, i) => t.hang(p, q, P[(i + 1) % 8], 0.32, 'sea', 0.1)); } // along the edge of the thatch
    if (model === 'bar_glass') { for (const x of [-12.6, -3.2, 6.2]) t.post(p, x, 0.15, 3.9); t.hang(p, [-12.6, 3.86, 0.15], [-3.2, 3.86, 0.15], 0.6, 'warm', 0.3); t.hang(p, [-3.2, 3.86, 0.15], [6.2, 3.86, 0.15], 0.6, 'warm', 0.3); }
    if (model === 'motel_court') { for (const k of [-1, 1]) t.post(p, k * 6.6, -1.2, 4.2); for (const k of [-1, 1]) t.post(p, k * 6.6, -12.4, 4.2); for (const [x, z, u, v] of [[-6.6, -1.2, 6.6, -1.2], [6.6, -12.4, -6.6, -12.4], [-6.6, -1.2, 6.6, -12.4], [6.6, -1.2, -6.6, -12.4]]) t.hang(p, [x, 4.16, z], [u, 4.16, v], 0.8, 'party', 0.05); }
    if (model === 'plaza') { for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.2; by(i % 2 ? 'royal' : 'sabal', Math.sin(a) * 11.4, Math.cos(a) * 11.4, { k: 0.82 }); if (i % 2) by('bench_wave', Math.sin(a + 0.4) * 10.6, Math.cos(a + 0.4) * 10.6, { turn: a + 0.4 + Math.PI }); } }
    if (model === 'shop_cone') for (const x of [-3.6, 3.6]) { by('cafe_set', x, 2.6, { tint: 0xf6b4c6 }); by('umbrella', x, 2.6, { tint: 0xf6b4c6 }); }
    if (model === 'mid_panels') for (const x of [-16.6, 16.6]) by('sabal', x, 1.8, { k: 0.8 });
    if (model === 'park_gate') for (const x of [-10.5, 10.5]) by('sabal', x, 0.5, { k: 1 });
  }
  xyz(t, p, x, y, z) { const q = t.on(p, x, y, z, {}); return [q.x, q.y, q.z]; }

  /** What lies between two buildings: a narrow garden, or a car park behind a hedge where there is more room. */
  gaps(t, side) {
    const { a, b, st } = this, r = t.rnd;
    for (const [g0, g1] of GAPS[side]) {
      const s0 = Math.max(a, g0 + 0.5), s1 = Math.min(b, g1 - 0.5), w = g1 - g0, park = w > 17 && hash(Math.round(g0), side) < 0.6; if (s1 - s0 < 1.5) continue;
      const lay = (o0, o1, col, kind, up = 0.03) => { if (t.free(st((s0 + s1) / 2), side, (o0 + o1) / 2, 2)) t.strip(s0, s1, side, o0, o1, 0, col, kind, { step: 10, y: Y + up }); };
      lay(6.4, 11, 0x86a552, S.GRASS); if (park) { lay(11, 33, 0x6b6863, S.ASPHALT); } else { lay(11, 22, 0x7a9c49, S.GRASS); lay(22, 33.8, 0x86a552, S.GRASS); }
      for (let s = s0 + 0.8; s < s1 - 0.6; s += 1.9 + r() * 1.4) if (t.free(st(s), side, 8, 2)) { const f = r(); t.put(f < 0.4 ? 'bush' : f < 0.55 ? 'hibiscus' : f < 0.7 ? 'fern' : f < 0.8 ? 'bougainvillea' : 'hedge_low', st(s), side, 7.4 + r() * 2.6, { y: Y, turn: f < 0.8 ? r() * 6 : 0, k: 0.75 + r() * 0.4 }); }
      if (park) { for (const [o, turn] of [[14.5, 0], [28.5, Math.PI]]) for (let s = Math.ceil(s0 / 2.8) * 2.8 + 1.4; s < s1 - 1; s += 2.8) { if (!t.free(st(s), side, o, 2)) continue; t.strip(s + 1.36, s + 1.46, side, o - 2.6, o + 2.6, 0, 0xf0f0ea, S.PAINT, { step: 9, y: Y + 0.05 }); if (r() < 0.62) t.put(pick(CARS, r()), st(s), side, o, { y: Y + 0.03, turn, tint: pick(PAINTS, r()) }); } }
      for (let i = 0, n = Math.round((s1 - s0) * (park ? 0.13 : 0.3)); i < n; i++) { const s = s0 + ((i + r()) / n) * (s1 - s0), o = park ? (r() < 0.5 ? 9 : 36) : 10 + r() * 24; if (t.free(st(s), side, o, 3)) t.put(pick(['coconut', 'royal', 'sabal', 'date_palm', 'poinciana', 'almond', 'sea_grape', 'coconut'], r()), st(s), side, o, { y: Y, turn: r() * 6.28, k: 0.72 + r() * 0.32 }); }
    }
  }

  /** The lane behind the hotels, cars along it, and houses on its far side wherever no tower stands. */
  behind(t, side) {
    const { a, b, st } = this, r = t.rnd, taken = PLOTS.filter((p) => p[2] === side && p[3] > 28).map((p) => p[1]);
    for (let q = Math.ceil(a / 7) * 7; q < b; q += 7) {
      if (q > PARK[0] - 6 && q < PARK[1] + 6 && side < 0 || this.onStreet(q, side, 9)) continue;
      if (q > -585 && r() < 0.5 && t.free(st(q), side, 58, 2)) t.put(pick(CARS, r()), st(q), side, 57.7, { y: Y, turn: Math.PI / 2, tint: pick(PAINTS, r()) });
      if (r() < 0.45 && t.free(st(q), side, 49.6, 2)) t.put(pick(['sabal', 'coconut', 'royal', 'almond'], r()), st(q), side, 49.6, { y: Y, turn: r() * 6, k: 0.8 + r() * 0.3 });
    }
    if (a < -600 && side < 0 || side > 0 && a > -560 && a < 1236) return;
    let last = -1;
    for (let s = a + 3; s < b - 12;) {
      let i = Math.floor(r() * BACK.length); if (i === last) i = (i + 3) % BACK.length; const [m, w, tinted] = BACK[i], mid = s + w / 2;
      if (mid + w / 2 > b + 4) { s += 6; if (s + 21 > b) break; continue; }
      const st_ = STREETS.find((q) => side < 0 && Math.abs(q - mid) < w / 2 + HALF + 1), big = taken.find((q) => Math.abs(q - mid) < w / 2 + 24), park = side < 0 && mid + w / 2 > PARK[0] - 4 && mid - w / 2 < PARK[1] + 4;
      if (st_ !== undefined) { s = st_ + HALF + 1.2; continue; } if (park) { s = PARK[1] + 6; continue; }
      if (big !== undefined) { if (t.free(st(s + 3), side, 74, 3)) t.put(pick(['almond', 'oak', 'coconut'], r()), st(s + 3), side, 70 + r() * 14, { y: Y, turn: r() * 6, k: 0.8 + r() * 0.3 }); s += 9; continue; }
      if (t.free(st(mid), side, 74, w / 2)) { t.put(m, st(mid), side, 63, { y: Y, tint: tinted || m.startsWith('flats') ? pick(WALLS, r()) : undefined }); last = i; } s += w + 4 + r() * 5;
    }
  }

  /** Seagrape Hammock: a wood of sea grapes, oaks and figs right up to the pavement, with a drive going in. */
  park(t, a, b) {
    const { st } = this, r = t.rnd, [p0, p1] = PARK, x0 = Math.max(a, p0 + 5), x1 = Math.min(b, p1 + 70); if (x1 - x0 < 4) return;
    const drive = (s, o) => Math.abs(s - 956) < (o < 60 ? 7.5 : 0), n = Math.round((x1 - x0) * 0.62);
    for (let i = 0; i < n; i++) {
      const s = x0 + ((i + r()) / n) * (x1 - x0), f = (i * 0.618) % 1, o = 12 + f * 76; if (drive(s, o) || (s > p1 - 4 && s < 1202) || (s > p1 && o < 60) || !t.free(st(s), -1, o, 3)) continue;
      const m = o < 20 ? pick(['sea_grape', 'sea_grape', 'bush', 'sabal', 'hibiscus'], r()) : pick(['oak', 'banyan', 'almond', 'sabal', 'sea_grape', 'poinciana', 'coconut', 'oak'], r()); t.put(m, st(s), -1, o, { y: Y, turn: r() * 6.28, k: (o < 20 ? 0.85 : 0.95) + r() * 0.4 });
    }
    for (let q = Math.ceil(x0 / 8) * 8; q < Math.min(x1, p1 - 4); q += 8) if (!drive(q, 0) && t.free(st(q), -1, 8.4, 2)) { t.put('ropes', st(q), -1, 9.4, { y: Y }); if (r() < 0.7) t.put('bush', st(q + 3), -1, 10.6, { y: Y, k: 0.9 + r() * 0.5, turn: r() * 6 }); if (r() < 0.4) t.put('fern', st(q + 1), -1, 10, { y: Y, k: 1.1 }); }
    if (a <= 956 && 956 < b) { for (const [o0, o1] of [[2.7, 30], [30, 60]]) t.strip(952.6, 959.4, -1, o0, o1, 0, 0xcdb78f, S.SAND, { step: 7, y: Y + 0.02 }); for (const [s, o] of [[984, 26], [990, 34], [1000, 24]]) t.put('picnic', st(s), -1, o, { y: Y, turn: r() * 6 }); }
  }
}
