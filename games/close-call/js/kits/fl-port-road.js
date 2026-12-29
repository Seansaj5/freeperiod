// The roadsides of the port, chunk by chunk: 17th Street with its yacht yards, dealers, chandlers and motels, the airport's fence, the
// yards along A1A, and the beach and the park at the inlet.
import { coastAt } from '../land.js';
import { S } from '../surface.js';
import { ADS, CELLS, signsOf } from './fl-port-atlas.js';
import { dune, PATHS } from './fl-port-green.js';
import { blend, hash, pick, shade } from './west-site.js';

const L = -1, R = 1, TAR = 0x6b6863, PAVE = 0xb7ae9f, WALK = 0xcfc4b2, WHITE = 0xf0f0ea, SANDY = 0xd9c49a, LAWN = 0x5f8a45;
const TINTS = [0xffd9c4, 0xd4ecea, 0xfff0cc, 0xf6e0e4, 0xe0ecd4, 0xfaf6ea, 0xf4c8b0, 0xc4dfe8], PAINTS = [0xf4f4f2, 0xc8302a, 0x2a5a9a, 0x2a2c30, 0xb8bcc0, 0xe8b030, 0x3a8a8a, 0x7a2a3a], BLOOM = [0xe85a9a, 0xff8a4a, 0xf0c83a, 0xd8432c, 0xffffff];
const CARS = [...'abcdefghi'].map((k) => 'parked_' + k), PALMS = ['royal', 'coconut', 'royal', 'sabal'], SHADE = ['oak', 'almond', 'sea_grape', 'poinciana', 'date_palm'], LOW = ['croton', 'hibiscus', 'bush_flower', 'agave', 'bougainvillea', 'bush'];
const HULLS = [0xffffff, 0x1f3f6a, 0xf4f0e6, 0xffffff, 0x8fd0d0, 0x2a2d33, 0xd84a38], [DEALER, SHOP, EAT, STAY, CAR, DIVE] = ['dealer', 'shop', 'eat', 'stay', 'car', 'dive'].map(signsOf);

/**
 * The front row of 17th Street: [model, station, out to its front, half its width, more]. more: sign [cell, x, y, z, w, h], tint, turn,
 * yard (what the ground in front holds: cars, boats, none), note (a small board at the kerb).
 */
const ROW = {
  [L]: [
    ['rack', 6962, 40, 18, { tint: 0x1f8f9a, yard: 'boats' }], ['rack', 6999, 40, 18, { tint: 0x1f8f9a, yard: 'boats', sign: [SHOP[8], 0, 14.02, 2.03, 7, 1.31] }], ['travelift', 7034, 24, 9, { turn: 1.57, yard: 'none', boat: 1 }], ['chand_a', 7064, 14, 12, { tint: 0x7fb0bc, sign: [SHOP[0], 0, 5.0, 0.24, 9, 1.69] }],
    ['dealer_a', 7098, 20, 18, { tint: 0x1f4f7a, sign: [DEALER[0], -13.45, 6.3, -2.0, 4.2, 1.8], show: 1 }], ['chand_b', 7134, 12, 14, { tint: 0xffd9c4, sign: [SHOP[5], -9.75, 7.2, -2.9, 5.6, 1.05], also: [[SHOP[6], -3.25, 3.62, -1.7, 4.6, 0.86], [SHOP[7], 3.25, 3.62, -1.7, 4.6, 0.86], [SHOP[9], 9.75, 3.62, -1.7, 4.6, 0.86]] }],
    ['seafood', 7170, 16, 15, { sign: [EAT[0], 0, 5.5, 0.6, 7, 1.31], pylon: EAT[0] }], ['dealer_b', 7204, 16, 14, { tint: 0xf4f4f0, sign: [DEALER[2], 0.5, 4.28, -0.52, 6, 1.12], show: 1 }], ['motel17', 7246, 14, 21, { tint: 0xffe2c8, pylon: STAY[0] }], ['diveshop', 7280, 12, 8, { sign: [DIVE[0], 1.6, 3.7, -2.72, 4.6, 0.86] }],
    ['chand_b', 7310, 12, 14, { tint: 0xd4ecea, sign: [SHOP[10], 3.25, 7.2, -2.9, 5.6, 1.05], also: [[SHOP[11], -9.75, 3.62, -1.7, 4.6, 0.86], [SHOP[4], -3.25, 3.62, -1.7, 4.6, 0.86], [SHOP[7], 9.75, 3.62, -1.7, 4.6, 0.86]] }], ['rack', 7350, 38, 18, { tint: 0xd8432c, yard: 'boats', sign: [DEALER[4], 0, 14.02, 2.03, 7, 1.31] }], ['chand_a', 7386, 14, 12, { tint: 0xe8c878, sign: [SHOP[3], 0, 5.0, 0.24, 9, 1.69] }],
    ['tikibar', 7416, 20, 11, { yard: 'none', pylon: EAT[2] }], ['hotel_m2', 7458, 30, 24, { tint: 0xffb0a0, pylon: STAY[3] }], ['dealer_a', 7504, 20, 18, { tint: 0xd8432c, sign: [DEALER[1], -13.45, 6.3, -2.0, 4.2, 1.8], show: 1 }], ['chand_b', 7542, 12, 14, { tint: 0xfff0cc, sign: [SHOP[1], -3.25, 7.2, -2.9, 5.6, 1.05], also: [[SHOP[9], -9.75, 3.62, -1.7, 4.6, 0.86], [DIVE[1], 3.25, 3.62, -1.7, 4.6, 0.86], [SHOP[6], 9.75, 3.62, -1.7, 4.6, 0.86]] }],
    ['office17', 7584, 26, 18, { tint: 0xf4f0e4 }], ['dealer_b', 7620, 16, 14, { tint: 0xffd9c4, sign: [DEALER[3], 0.5, 4.28, -0.52, 6, 1.12], show: 1 }], ['motel17', 7662, 14, 21, { tint: 0xd4ecea, pylon: STAY[4] }], ['chand_a', 7700, 14, 12, { tint: 0xd87a6a, sign: [SHOP[2], 0, 5.0, 0.24, 9, 1.69] }], ['seafood', 7734, 16, 15, { sign: [EAT[3], 0, 5.5, 0.6, 7, 1.31], pylon: EAT[3] }],
    ['hotel_m3', 7776, 28, 19, { tint: 0xfaf6ea, pylon: STAY[1] }], ['diveshop', 7806, 12, 8, { sign: [DIVE[1], 1.6, 3.7, -2.72, 4.6, 0.86] }], ['chand_b', 7834, 12, 14, { tint: 0xf6e0e4, sign: [EAT[1], -3.25, 7.2, -2.9, 5.6, 1.05], also: [[SHOP[11], -9.75, 3.62, -1.7, 4.6, 0.86], [SHOP[5], 3.25, 3.62, -1.7, 4.6, 0.86], [SHOP[10], 9.75, 3.62, -1.7, 4.6, 0.86]] }],
    ['conv', 7946, 44, 78, { yard: 'plaza' }], ['office17', 8064, 30, 18, { tint: 0xd4ecea }],
  ],
};

export class Roads {
  constructor(port) { this.port = port; }
  /** Room for something r metres round, on land, clear of roads and of what always stands there. */
  ok(t, s, side, out, r = 1) { return t.free(s, side, out, r) && !this.port.fixed.taken(t.p.x, t.p.z, r); }
  fill(t, c) {
    const { id } = c.road; this.hi = this.port.x.hi;
    if (id === 'lauderdale') { if (c.s0 < 8290) this.street(t, c); else if (c.s1 > 8980) this.island(t, c); } else if (id === 'a1as') this.yards(t, c); else if (id === 'a1an') { if (c.s0 < 5100) this.park(t, c); else this.beach(t, c); }
  }
  has(c, s) { return c.s0 <= s && s < c.s1; }
  row(c, from, to, step, fn) { for (let k = Math.ceil(Math.max(c.s0, from) / step); k * step < Math.min(c.s1, to); k++) fn(k * step, k); }

  /** A strip beside the road. Where the road climbs to a bridge it stays down on the ground (inside the bank it just disappears). */
  lay(t, a, b, side, o0, o1, dy, col, kind, step = 20) {
    const { road } = t.c; for (let s = a; s < b - 0.1; s += step) { const e = Math.min(b, s + step), up = Math.max(road.elev(s), road.elev(e)) > 3.55; if (!up) t.strip(s, e, side, o0, o1, dy, col, kind, { step }); else if (o1 > 22) t.strip(s, e, side, Math.max(o0, 20), o1, dy, col, kind, { step, y: 3.2 }); }
  }
  /** Where a side of the road is level with the street. */
  level(road, s) { return road.elev(s) < 3.75; }
  /** Pavement, a planted bed and palms along one side. */
  walk(t, c, side, from, to, { palms = 13, hedge = true, bed = 0x6a5236 } = {}) {
    let a = Math.max(c.s0, from), b = Math.min(c.s1, to); while (a < b && !this.level(c.road, a)) a += 10; while (b > a && !this.level(c.road, b)) b -= 10; if (b - a < 1) return; const r = t.rnd;
    if (b - a > 30) t.w.x.crowd?.walk(c, side, 1.2, 3.2, 0.14, { kind: 'calm', kerb: -1, busy: 5, road: true, from: a, to: b });
    t.strip(a, b, side, 1.1, 3.3, 0.14, WALK, S.CONCRETE); t.kerb(a, b, side, 1.1, 0, 0.14, 0xe0d8c8); t.strip(a, b, side, 3.3, 5.2, 0.1, bed, S.SAND); t.strip(a, b, side, 3.26, 3.4, 0.2, 0xe0d8c8, S.CONCRETE);
    this.row(c, a, b, palms, (s, k) => { if (this.ok(t, s, side, 4.2, 0.6)) t.put(PALMS[k & 3], s, side, 4.2, { k: 0.82 + r() * 0.3, turn: r() * 6 }); });
    if (hedge) this.row(c, a, b, 2, (s, k) => { if (!this.ok(t, s, side, 4.6, 0.5)) return; const q = hash(k >> 2, 3); if (q < 0.55) t.put(q < 0.3 ? 'hedge_low' : 'flowerbed', s, side, 4.5, { tint: pick(BLOOM, hash(k >> 3, 8)) }); else if (k % 2) t.put(pick(LOW, hash(k, 4)), s, side, 4.4 + r() * 0.4, { k: 0.7 + r() * 0.35, turn: r() * 6, tint: pick(BLOOM, r()) }); });
  }
  /** Cars standing across the road's direction, in marked places. */
  cars(t, s0, s1, side, out, { fill = 0.7, step = 2.9, flip = 0 } = {}) { const r = t.rnd; for (let s = s0; s <= s1; s += step) { t.pad(s - step / 2, side, out, 0.12, 5, 0.05, WHITE, S.PAINT); if (r() < fill && this.ok(t, s, side, out, 1.6)) t.put(pick(CARS, r()), s, side, out, { turn: (flip ? Math.PI : 0) + (r() - 0.5) * 0.05, tint: pick(PAINTS, r()), dy: 0.03 }); } }
  sign(t, s, side, out, cell, second, turn = 0) { const p = t.put('pylon17', s, side, out, { turn }); for (const back of [0, Math.PI]) { const z = back ? -0.22 : 0.22; t.board(p, cell, 0, 5.05, z, 5.8, 2.5, { turn: back, glow: 1 }); if (second) t.board(p, second, 0, 3.74, back ? -0.17 : 0.17, 4.2, 0.92, { turn: back, glow: 0.8 }); } t.dot(s, side, out, 8.9, 0xffc070, 1.6); return p; }
  ad(t, s, side, out, cell, turn = 0.5) { if (!this.ok(t, s, side, out, 5)) return; const p = t.put('billboard_frame', s, side, out, { turn: side * turn }); t.board(p, cell, 0, 7.05, 0.45, 11.9, 4.3, { glow: 0.9 }); }
  /** A boat on its stands. */
  ashore(t, s, side, out, h, turn = 0) { const [n, k] = pick([['yacht_m', 0.55], ['sloop', 0.85], ['runabout', 1.05], ['yacht_a', 0.55], ['sport', 1], ['runabout', 1], ['yacht_b', 0.75]], h), p = t.put('cradle', s, side, out, { turn }); t.by(n, p, 0, 1.55 + (/yacht|sloop/.test(n) ? 0.35 : 0.05), 0, { k, tint: pick(HULLS, hash(h * 90, 3)) }); }

  // ---------------------------------------------------------------- 17th Street

  street(t, c) {
    const r = t.rnd, a = c.s0, b = c.s1; t.floor = 3.16;
    // left: ground first, then the front row, then what stands behind
    const end = Math.min(b, 8078), n0 = 14; for (let s = a; s < end; s += 20) { const h = hash(s, 5), e = Math.min(end, s + 20); this.lay(t, s, e, L, 5.2, n0, -0.02, h < 0.5 ? TAR : 0x6b6863, S.ASPHALT); this.lay(t, s, e, L, n0, 62, -0.03, h < 0.3 ? PAVE : h < 0.65 ? 0x8f8a80 : 0x6a6864, h < 0.5 ? S.CONCRETE : S.ASPHALT); this.lay(t, s, e, L, 62, 96, -0.04, blend(LAWN, 0x8f8a70, h * 0.5), S.GRASS); }
    this.walk(t, c, L, a, 8078);
    for (const [name, s, out, half, o] of ROW[L]) {
      if (!this.has(c, s) || !this.ok(t, s, L, out + 2, o.r || 6)) continue;
      const p = t.put(name, s, L, out, { tint: o.tint, turn: o.turn }); for (const q of [o.sign, ...(o.also || [])]) if (q) t.board(p, ...q);
      if (o.boat) { t.by('yacht_m', p, 0, 1.9, 0, { k: 0.8, tint: 0x1f3f6a }); t.dot(s, L, out, 12.8, 0xff9a28, 2, 1); }
      if (o.pylon) this.sign(t, s - half + 3, L, 8.6, o.pylon, r() < 0.5 ? CELLS.note_daily : null, 0.35); if (o.show) for (const x of [-half + 5, -half + 13, half - 6]) this.ashore(t, s + x, L, 11.5, hash(s, x), 1.1 + r() * 0.5);
      if (o.yard === 'boats') { for (let x = -15; x <= 15; x += 6) for (const z of [12, 25]) if (hash(s + x, z) < 0.86) this.ashore(t, s + x, L, z, hash(s, x, z), 0.25 + r() * 0.25); }
      else if (o.yard === 'plaza') this.plaza(t, c, s, r); else if (!o.yard && !o.show) this.cars(t, s - half + 7, s + half - 2, L, Math.min(9.4, out - 3), { fill: 0.6 });
      for (const x of [-half + 1, half - 1]) t.dot(s + x, L, out - 0.5, 3.6, 0xffd9a0, 1.6);
      for (let z = 7; z < out + 14; z += 2) if (this.ok(t, s + half + 1.2, L, z, 0.5)) t.put('hedge_low', s + half + 1.2, L, z, { turn: 1.57 });
    }
    // the second and third row
    for (const [o0, step] of [[58, 40], [84, 46]]) this.row(c, a, Math.min(end, o0 < 70 ? 7850 : 7860), step, (s, k) => { const h = hash(k, o0), q = s + (h - 0.5) * 4; if (!this.ok(t, q, L, o0 + 8, 8)) return this.trees(t, q, L, o0, 3, 14); const n = pick(['warehouse', 'inn_b', 'office17', 'rack', 'inn_c', 'hotel_m3', 'inn_a', 'warehouse'], h), p = t.put(n, q, L, n === 'warehouse' ? o0 + 14 : o0, { tint: pick(TINTS, hash(k, 6)), k: n === 'warehouse' ? 0.62 : 1 }); if (n === 'warehouse') t.board(p, pick(SHOP, hash(k, 9)), 0, 6.0, 13.2, 9, 1.69, { glow: 0.5 }); this.trees(t, q + 20, L, o0 + 4, 3, 10); });
    if (b > 8078 && a < 8290) this.foot(t, c, r);
    this.air(t, c, r);
  }
  trees(t, s, side, out, n, spread) { const r = t.rnd; for (let i = 0; i < n; i++) { const q = s + (r() - 0.5) * spread * 2, o = out + r() * spread; if (this.ok(t, q, side, o, 2.6)) t.put(pick(r() < 0.5 ? SHADE : PALMS, r()), q, side, o, { k: 0.8 + r() * 0.45, turn: r() * 6 }); } }

  /** Before the convention centre: paving in two colours, palms in squares, flags, planters, people on benches. */
  plaza(t, c, s, r) {
    t.pad(s, L, 26, 150, 34, 0.0, 0xd8cfbc, S.STONE); for (let x = -70; x <= 70; x += 14) t.pad(s + x, L, 26, 0.7, 34, 0.02, 0x9fb8b4, S.STONE);
    for (let x = -66; x <= 66; x += 12) for (const o of [14, 24]) { t.put('royal', s + x, L, o, { k: 0.95 + r() * 0.15, turn: r() * 6 }); t.put('planter', s + x + 6, L, o, {}); } for (const x of [-52, 0, 52]) t.put('flags3', s + x, L, 33, {});
    for (let x = -60; x <= 60; x += 20) { t.put('bench', s + x + 3, L, 19, {}); if (r() < 0.5) t.put('person_g', s + x + 3, L, 19, { dy: 0.02 }); } for (let x = -72; x <= 72; x += 18) { t.dot(s + x, L, 30, 4.4, 0xffe2b0, 2); t.dot(s + x, L, 37, 8.4, 0xffe2b0, 1.6); } t.put('buses', s + 60, L, 10.5, { turn: 1.57, tint: 0x18a3a8 }); t.put('buses', s + 40, L, 10.5, { turn: 1.57, tint: 0xff6a55 }); this.sign(t, s - 78, L, 9, CELLS.ad_show, SHOP[9], 0.4);
  }
  /** Under and beside the ramp of the bridge, west of the water. */
  foot(t, c, r) {
    t.floor = -99; const a = Math.max(c.s0, 8078), b = Math.min(c.s1, 8290); for (const side of [L, R]) for (let i = 0; i < 26; i++) { const s = a + r() * (b - a), o = 3 + r() * r() * 34; if (this.ok(t, s, side, o, 2)) t.put(r() < 0.55 ? pick(PALMS, r()) : pick(['sea_grape', 'bush', 'hibiscus', 'croton'], r()), s, side, o, { k: 0.8 + r() * 0.4, turn: r() * 6, tint: pick(BLOOM, r()) }); }
    for (let s = a; s < b; s += 20) { const e = Math.min(b, s + 20); t.strip(s, e, L, 1, 30, 0, LAWN, S.GRASS, { step: 20, y: 3.12 }); t.strip(s, e, L, 30, 60, 0, 0xc9bea8, S.STONE, { step: 20, y: 3.14 }); t.strip(s, e, L, 14, 17, 0, 0xd8c8ac, S.STONE, { step: 20, y: 3.17 }); t.strip(s, e, L, 17.6, 19.2, 0, 0x6a4a34, S.SAND, { step: 20, y: 3.17 }); }
    for (let s = a + 2; s < b - 2; s += 2.2) t.put(((s / 11) | 0) % 2 ? 'flowerbed' : 'hedge_low', s, L, 18.4, { k: 0.9, turn: Math.PI / 2, tint: pick(BLOOM, hash((s / 22) | 0, 6)) });
    // cars of the cruise passengers under the palms on the right, the hotel's drive on the left
    for (const o of [18, 36]) for (let s = a + 3; s < b - 3; s += 3) if (this.ok(t, s, R, o, 2.4)) { t.pad(s, R, o, 3, 6, 0.04, TAR, S.ASPHALT); if (r() < 0.85) t.put(pick(CARS, r()), s, R, o, { tint: pick(PAINTS, r()), turn: r() < 0.5 ? 0 : Math.PI, dy: 0.06 }); }
    this.row(c, a, b, 24, (s) => { if (this.ok(t, s, L, 14, 4)) { t.pad(s, L, 14, 24, 8, 0.05, 0xb9ae9c, S.STONE); t.put('royal', s, L, 20, { k: 1.05 }); t.dot(s, L, 14, 3.6, 0xffe2b0, 1.6); } });
    if (this.has(c, 8150)) this.ad(t, 8150, R, 12, CELLS.ad_cruise, 0.6);
  }

  /** The right side: the airport's fence and what one sees through it, then rental cars, then the way into the port. */
  air(t, c, r) {
    const a = c.s0, b = c.s1; if (a < 7280 && b > 6930) { // beside the ramp from the interstate: grass, lamps of the approach, bushes
      this.row(c, a, 7290, 9, (s, k) => { const o = 5 + hash(k, 4) * 16; if (this.ok(t, s, R, o, 1.5)) t.put(pick(LOW, hash(k, 2)), s, R, o, { k: 1 + r() * 0.5, turn: r() * 6, tint: pick(BLOOM, r()) }); });
    }
    if (b > 7280 && a < 7680) {
      const f = Math.max(a, 7284), e = Math.min(b, 7680); this.walk(t, c, R, f, e, { palms: 26 }); t.strip(f, e, R, 5.2, 14, 0.0, LAWN, S.GRASS, { step: 20 }); this.row(c, f, e, 3, (s) => { if (this.ok(t, s, R, 13, 0.6)) t.put('fence', s, R, 13); });
      this.row(c, f, e, 6, (s, k) => { if (hash(k, 9) < 0.6 && this.ok(t, s, R, 11, 0.8)) t.put(pick(LOW, hash(k, 1)), s, R, 10.6 + r(), { k: 0.9 + r() * 0.4, turn: r() * 6, tint: pick(BLOOM, r()) }); });
      if (this.has(c, 7322)) { t.put('air_sign', 7322, R, 9.5, { turn: 0.18 }); for (const x of [-8, -3, 3, 8]) t.dot(7322 + x, R, 7.4, 0.5, 0xffe2b0, 1.4); for (let x = -12; x <= 12; x += 2) t.put('flowerbed', 7322 + x, R, 7.4, { tint: 0xff8a4a }); } if (this.has(c, 7440)) this.ad(t, 7440, R, 10, CELLS.ad_fly, 0.55);
      // the lounge's drive
      if (this.has(c, 7604)) { t.pad(7604, R, 22, 44, 22, 0.02, TAR, S.ASPHALT); this.cars(t, 7588, 7598, R, 16); this.cars(t, 7612, 7622, R, 16); for (let x = -18; x <= 18; x += 6) t.put('royal', 7604 + x, R, 12, { k: 0.9 }); }
    }
    if (b > 7680 && a < 7860) { // rental cars in rows of one colour each
      const f = Math.max(a, 7682), e = Math.min(b, 7850); this.walk(t, c, R, f, e); t.strip(f, e, R, 5.2, 40, 0.0, TAR, S.ASPHALT, { step: 20 }); for (const [o, tint] of [[11, 0xf4f4f2], [18, 0xe0451f], [27, 0xffc93a], [34, 0x2a6fb0]]) for (let s = f + 3; s < e - 2; s += 2.9) { if (r() < 0.12 || !this.ok(t, s, R, o, 2)) continue; t.put(pick(CARS, r() * 0.7), s, R, o, { turn: o % 2 ? 0 : Math.PI, tint, dy: 0.04 }); }
      for (const [s, cell] of [[7700, CAR[0]], [7752, CAR[1]], [7806, CAR[2]]]) if (this.has(c, s)) this.sign(t, s, R, 7.2, cell, null, -0.3); this.row(c, f, e, 18, (s) => { if (this.ok(t, s, R, 22.5, 1)) { t.put('portlamp', s, R, 22.5, { k: 0.34 }); t.dot(s, R, 22.5, 9.8, 0xf0f4ff, 1.8); } });
    }
    if (this.has(c, 7880)) this.ad(t, 7880, R, 16, CELLS.ad_sun, 0.5); this.row(c, 7850, 8060, 7, (s, k) => { const o = 5 + hash(k, 6) * 12; if (this.ok(t, s, R, o, 1.4)) t.put(k % 3 ? pick(LOW, hash(k, 2)) : pick(PALMS, hash(k, 3)), s, R, o, { k: 0.9 + r() * 0.3, turn: r() * 6, tint: pick(BLOOM, r()) }); });
  }

  // ---------------------------------------------------------------- A1A through the port

  yards(t, c) {
    const r = t.rnd, a = c.s0, b = c.s1; if (a >= 800 && b <= 1800) return; if (a > 1760) return this.landing(t, c, r);
    if (this.has(c, 232)) { const p = t.put('gate_port', 232, R, 13, { turn: -0.25, tint: 0xffffff }); for (const x of [-9, -5, 0, 5]) { const q = t.on(p, x, 0.4, 2.4); t.glint(q.x, q.y, q.z, 0xffe2b0, 1.8); } for (let x = -14; x <= 14; x += 2) t.by('flowerbed', p, x, 0, 3.2, { tint: x % 4 ? 0xff8a4a : 0xffffff }); for (const x of [-16, 16, 19]) t.by('royal', p, x, 0, -2, {}); } if (this.has(c, 150)) this.sign(t, 150, R, 7, CAR[4], CAR[3], -0.3); if (this.has(c, 330)) this.sign(t, 330, L, 7, CAR[3], CELLS.note_slow, 0.3);
    for (const side of [L, R]) {
      const f = Math.max(a, side > 0 ? 60 : 130), e = Math.min(b, 690); if (e <= f) continue; this.walk(t, c, side, f, e, { palms: 20 });
      this.row(c, Math.max(f, 300), e, 3, (s) => { if (this.ok(t, s, side, 7.6, 0.6)) t.put('fence', s, side, 7.6); });
      this.row(c, f, e, 11, (s, k) => { const o = 9 + hash(k, side + 2) * 9; if (this.ok(t, s, side, o, 2.4)) t.put(pick(hash(k, 5) < 0.5 ? SHADE : ['sabal', 'coconut', 'sea_grape'], hash(k, 6)), s, side, o, { k: 0.75 + r() * 0.35, turn: r() * 6 }); });
      t.strip(Math.max(f, 300), e, side, 8, 15, -0.02, 0x8f8a80, S.CONCRETE, { step: 10 });
    }
    // lorries waiting to be let in, loose boxes, a crew's canteen
    this.row(c, 380, 640, 19, (s, k) => { if (hash(k, 3) < 0.7 && this.ok(t, s, L, 12, 3)) t.put('boxtruck', s, L, 12, { turn: hash(k, 4) < 0.5 ? 1.57 : -1.57, tint: pick([0xb5432f, 0x24567f, 0x2f7d6b, 0xd0892f, 0xe0ddd2], hash(k, 7)) }); });
    for (const [n, s, side, out, tint] of [['boxes_d', 520, R, 13, 0], ['boxes_c', 566, R, 20, 0], ['boxes_c', 610, R, 18, 0], ['warehouse', 660, R, 40, 0xe8dcc0]]) if (this.has(c, s) && this.ok(t, s, side, out, 7)) t.put(n, s, side, out, { tint: tint || 0xffffff, k: n === 'warehouse' ? 0.8 : 1, turn: n === 'boxes_d' ? 0 : 1.57 });
    this.row(c, 648, 724, 19, (s, k) => { if (this.ok(t, s, L, 17, 6)) this.ashore(t, s, L, 17, hash(k, 8), -0.6); }); this.row(c, 300, 760, 40, (s) => { for (const side of [L, R]) if (this.ok(t, s, side, 9, 1)) { t.put('portlamp', s, side, 9, { k: 0.55 }); t.dot(s, side, 9, 16, 0xffe0b0, 2.4); } }); if (this.has(c, 470)) this.ad(t, 470, R, 12, CELLS.ad_cruise, 0.5);
    for (let i = 0; i < 40; i++) { const s = a + r() * (b - a), side = r() < 0.5 ? L : R, o = 16 + r() * 40; if (s < 860 && this.ok(t, s, side, o, 3)) t.put(pick(['bush', 'sea_grape', 'grass_tuft', 'sabal', 'palmetto', 'bush_flower'], r()), s, side, o, { k: 0.8 + r() * 0.6, turn: r() * 6 }); }
  }
  /** Where the bridge of A1A comes down on the island: mangroves, then sea grapes and the first inns. */
  landing(t, c, r) {
    const a = c.s0, b = c.s1; for (let i = 0; i < 90; i++) { const s = a + r() * (b - a), side = r() < 0.5 ? L : R, o = 2.5 + r() * 60; if (!t.free(s, side, o, 1.5)) continue; const near = t.p; if (this.port.fixed.taken(near.x, near.z, 2)) continue; t.put(o > 34 && r() < 0.6 ? 'mangrove' : pick(['sea_grape', 'coconut', 'sabal', 'bush', 'palmetto', 'bush_flower', 'coconut'], r()), s, side, o, { k: 0.8 + r() * 0.5, turn: r() * 6 }); }
    this.row(c, 1870, 1990, 40, (s, k) => { for (const side of [L, R]) if (this.ok(t, s, side, 20, 14)) { const p = t.put(k % 2 ? 'inn_c' : 'inn_b', s, side, 14, { tint: pick(TINTS, hash(k, side)) }); if (side > 0) this.sign(t, s - 14, side, 7, STAY[2], null, 0.3); } });
  }

  // ---------------------------------------------------------------- the far end of 17th Street, on the island

  island(t, c) {
    const r = t.rnd, a = Math.max(c.s0, 8975), b = Math.min(c.s1, 9461); if (b <= a) return;
    for (const side of [L, R]) { const f = Math.max(a, 9010); this.walk(t, c, side, f, b, { palms: 11 }); if (b > f) this.lay(t, f, b, side, 5.2, 50, 0.0, side > 0 ? LAWN : 0xc9bea8, side > 0 ? S.GRASS : S.STONE, 10); }
    this.row(c, 9080, 9440, 44, (s, k) => { for (const side of [L, R]) { if (!this.ok(t, s, side, 24, 13)) { this.trees(t, s, side, 9, 3, 10); continue; } const h = hash(k, side + 5), p = t.put(pick(['inn_a', 'inn_c', 'chand_b', 'inn_b'], h), s, side, 16, { tint: pick(TINTS, hash(k, side, 7)) }); this.cars(t, s - 10, s + 11, side, 10.6, { fill: 0.5 }); if (h < 0.5) this.sign(t, s + 16, side, 8, pick(STAY, hash(k, 2)), null, side * 0.3); } });
    for (let i = 0; i < 70; i++) { const s = a + r() * (b - a), side = r() < 0.5 ? L : R, o = 6 + r() * 60; if (this.ok(t, s, side, o, 2.6)) t.put(pick(['coconut', 'royal', 'sea_grape', 'hibiscus', 'bougainvillea', 'oak', 'croton', 'date_palm'], r()), s, side, o, { k: 0.8 + r() * 0.4, turn: r() * 6, tint: pick(BLOOM, r()) }); }
  }

  // ---------------------------------------------------------------- the inlet bridge and its two ends

  /** South: a park of mangroves on the left towards the port, a beach on the right. */
  park(t, c) {
    const r = t.rnd, a = Math.max(c.s0, 4980), b = Math.min(c.s1, 5100);
    for (let i = 0; i < 150; i++) { const s = a + r() * (b - a), o = 3 + r() * 90; if (!t.free(s, L, o, 1)) continue; if (this.port.fixed.taken(t.p.x, t.p.z, 3)) continue; const p = t.p.z; t.put(p > 6300 || r() < 0.5 ? 'mangrove' : pick(['sea_grape', 'sabal', 'palmetto', 'coconut', 'bush'], r()), s, L, o, { k: 0.8 + r() * 0.6, turn: r() * 6 }); }
    for (let k = 0; k < 5; k++) { const s = 4996 + k * 12; if (this.has(c, s) && this.ok(t, s, R, 16, 2)) t.put('walk17', s, R, 16, { dy: -0.5 }); } if (this.has(c, 5010) && this.ok(t, 5010, R, 28, 6)) t.put('pavilion', 5010, R, 28, {});
    this.sand(t, a, Math.min(b, 5056), 0); this.sands(t, c, a, b, r, 34); if (this.has(c, 5040)) for (let i = 0; i < 5; i++) if (this.ok(t, 5034 + i * 4, L, 7, 1)) t.put(pick(['egret', 'ibis', 'heron'], r()), 5034 + i * 4, L, 7 + r() * 8, { turn: r() * 6 });
  }
  /** Towels, sunshades, huts of the lifeguards and palms, from `from` metres out to the water. */
  sands(t, c, a, b, r, from) {
    const spots = Math.round((b - a) / 160 * (this.hi ? 90 : 45)); for (let i = 0; i < spots; i++) { const s = a + r() * (b - a), o = from + r() * 48, v = (s + 90) % 130; if (Math.min(v, 130 - v) < 11 && Math.abs(o - from - 22) < 9) continue; if (from === 15 && dune(s, o - 2) > 0.04 || !t.free(s, R, o, 6) || this.port.fixed.taken(t.p.x, t.p.z, 2)) continue; const h = r(); t.put(h < 0.45 ? 'beach_set' : h < 0.7 ? 'towel' : h < 0.86 ? 'lounger' : 'cabana', s, R, o, { turn: Math.PI + (r() - 0.5) * 0.8, tint: pick([0xff6a55, 0xffb52e, 0x18a3a8, 0xf4f4f0, 0xe85a9a, 0x2a6fb0], r()) }); }
    this.row(c, a, b, 7, (s, k) => { const o = from - 6 + hash(k, 2) * 6; if (this.ok(t, s, R, o, 1)) t.put(k % 3 ? 'coconut' : 'sea_oats', s, R, o, { dy: from === 15 ? dune(s, o) : 0, k: 0.85 + r() * 0.35, turn: r() * 6 }); });
    this.row(c, a, b, 130, (s, k) => { if (t.free(s, R, from + 40, 6)) { t.put('guard_' + 'abcde'[k % 5], s, R, from + 40, { turn: Math.PI }); if (t.free(s + 40, R, from + 22, 8)) t.put('volley', s + 40, R, from + 22, { turn: 1.57 }); } });
  }
  /** Sand from the wall (or from under the bridge) down to where the beach slopes into the water by itself. */
  sand(t, a, b, wall) {
    const { road } = t.c, p = {}; for (let s = a; s < b - 0.1; s += 10) { const e = Math.min(b, s + 10), o0 = s >= wall - 1 ? 8.02 : 1; road.toWorld((s + e) / 2, road.wallAt(s, 1) + o0, p); const o1 = o0 + coastAt(p.x, p.z) - 31; if (o1 > o0 + 2) t.strip(s, e, R, o0, o1, 0, 0xe6d6b4, S.SAND, { step: 10, y: 3.12 }); }
  }
  /** North: the beach with its low white wall, a pavilion, inns across the road. */
  beach(t, c) {
    const r = t.rnd, a = Math.max(c.s0, 5545), b = Math.min(c.s1, 6512); if (b <= a) return; let f = Math.max(a, 5700); while (f < b && !this.level(c.road, f)) f += 10; this.sand(t, a, b, f);
    if (b > f) { const m = Math.min(b, Math.max(f, 6096)); if (m > f) { t.strip(f, m, R, 1.0, 7.4, 0.12, 0xe2d6c0, S.STONE, { step: 10 }); t.strip(f, m, R, 3.9, 4.5, 0.15, 0xd88a72, S.STONE, { step: 10 }); }
      for (let q = Math.floor(m / 16) * 16; q < b; q += 16) { const s0 = Math.max(m, q), s1 = Math.min(b, q + 16), v = Math.min(s1, Math.max(s0, q + 1)); if (v > s0) t.strip(s0, v, R, 1.0, 7.4, 0.12, 0xe8dccb, S.STONE, { step: 8 }); if (s1 > v) { t.strip(v, s1, R, 1.0, 1.3, 0.12, 0xe8dccb, S.STONE, { step: 8 }); t.strip(v, s1, R, 1.3, 2.9, 0.12, 0xb5806a, S.BRICK, { step: 8 }); t.strip(v, s1, R, 2.9, 7.4, 0.12, 0xc4907a, S.BRICK, { step: 8 }); } } // from here on the bricks of the beach t.kerb(f, b, R, 1.0, 0, 0.12, 0xe0d8c8); // the promenade, then the wall
      this.row(c, f, b, 8, (s, k) => { if (k % 8 === 3) return; t.strip(s, Math.min(b, s + 8), R, 7.6, 8.05, 0.86, 0xfaf8f2, S.PLASTER, { step: 8 }); t.kerb(s, Math.min(b, s + 8), R, 7.6, 0.1, 0.86, 0xfaf8f2, S.PLASTER, 8); t.strip(s, Math.min(b, s + 8), R, 8.05, 8.06, 0.86, 0xe8e2d6, S.PLASTER, { step: 8, dy1: -0.8 }); });
      this.row(c, f, b, 13, (s, k) => { t.put(k % 2 ? 'coconut' : 'royal', s, R, 2.6, { k: 0.9 + r() * 0.25, turn: r() * 6 }); if (k % 3 === 1) { t.put('bench', s + 5, R, 6.6, { turn: Math.PI }); if (r() < 0.4) t.put('person_h', s + 5, R, 6.6, { turn: Math.PI }); } }); this.walk(t, c, L, f, b, { palms: 11 }); t.strip(f, b, L, 5.2, 15, 0.0, 0xc9bea8, S.STONE, { step: 10 }); t.strip(f, b, L, 15, 44, -0.03, LAWN, S.GRASS, { step: 20 }); }
    this.port.green.dunes(t, c, a, b, r); for (const s of PATHS) if (this.has(c, s)) for (const o of [14, 25.8]) t.put('walk17', s, R, o, { dy: -0.42, turn: Math.PI / 2 });
    if (b > f) this.row(c, f, b, 10, (s, k) => { t.put('bollard', s, R, 7.1, {}); t.dot(s, R, 7.1, 1.05, 0xffdca8, 1.1); if (k % 4 === 2) t.put('bin', s + 2, R, 6.9, {}); });
    this.sands(t, c, a, b, r, 15); for (const [s, tint] of [[5880, 0xff6a55], [6330, 0x18a3a8]]) if (this.has(c, s) && this.ok(t, s, R, 16, 7)) { const p = t.put('beachbar', s, R, 15, { tint, turn: Math.PI }); t.dot(s, R, 14, 4, 0xffdca8, 3); }
    this.row(c, 5720, 6512, 42, (s, k) => { const h = hash(k, 11); if (!this.ok(t, s, L, 24, 13)) return this.trees(t, s, L, 8, 4, 10); const n = pick(['inn_a', 'inn_b', 'chand_b', 'inn_c', 'inn_a', k % 2 ? 'hotel_m2' : 'inn_c'], h), p = t.put(n, s, L, n === 'hotel_m2' ? 20 : 15, { tint: pick(TINTS, hash(k, 3)) }); this.cars(t, s - 11, s + 10, L, 10, { fill: 0.45 }); if (h < 0.75 && n !== 'chand_b') this.sign(t, s + 17, L, 8, pick(STAY, hash(k, 8)), null, 0.35); if (n === 'chand_b') { t.board(p, pick(EAT, hash(k, 4)), -3.25, 7.2, -2.9, 5.6, 1.05); t.board(p, DIVE[1], 3.25, 3.62, -1.7, 4.6, 0.86); } });
    for (let i = 0; i < 60; i++) { const s = a + r() * (b - a), o = 6 + r() * r() * 70; if (this.ok(t, s, L, o, 2.6)) t.put(pick(['coconut', 'sea_grape', 'royal', 'hibiscus', 'oak', 'croton', 'sabal'], r()), s, L, o, { k: 0.8 + r() * 0.4, turn: r() * 6, tint: pick(BLOOM, r()) }); }
    if (a < 5710) for (let i = 0; i < 40; i++) { const s = 5545 + r() * 160, o = 3 + r() * 22; if (this.has(c, s) && this.ok(t, s, R, o, 1)) t.put(pick(['sea_oats', 'sea_grape', 'coconut', 'sea_oats'], r()), s, R, o, { dy: dune(s, o), k: 0.8 + r() * 0.5, turn: r() * 6 }); }
  }
}
