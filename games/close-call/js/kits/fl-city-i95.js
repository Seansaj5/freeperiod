// I-95 past Fort Lauderdale: raised on a deck over side streets, courts and car parks, then on the ground between sound walls,
// the way off to Miami, and the bend to 17th Street between ponds. What stands where is a plan, not chance: PLAN lists it by station.
import { ADS, CELLS } from './fl-city-art.js';
import { CARS } from './fl-city-town.js';
import { S, pick } from './west-site.js';

const TAR = 0x716e69, LAWN = 0x5f8a3e, WALLS = [0xf3dfc0, 0xffd9c4, 0xd9e8e2, 0xf6ecd2, 0xe6dcf0, 0xfbe3a8, 0xcfe3ee], FLOWER = [0xe8407a, 0xf0a03a, 0xffffff, 0x9a5ae0, 0xff6a4a], HOUSES = ['house_a', 'house_b', 'house_c', 'house_d', 'house_e', 'house_g', 'house_h'];
const L = -1, R = 1, H = Math.PI / 2;
// station, side, metres from the wall to its front, model, { turn, tint, k, lot: [width, depth, ahead] tar in front, ad: picture }
const PLAN = [
  // the deck: walk-ups, a chapel, a diner, motels to the left; the railway side to the right
  [4552, L, 20, 'walkup_b', { tint: 0xf3dfc8 }], [4592, L, 22, 'walkup_a', { tint: 0xffd9c4 }], [4574, L, 50, 'walkup_a', { tint: 0xd9e8e2 }],
  [4560, R, 24, 'boathouse', {}], [4600, R, 16, 'shed_c', { tint: 0xe8efe8 }],
  [4668, L, 20, 'walkup_a', { tint: 0xfbe3a8 }], [4704, L, 18, 'walkup_b', { tint: 0xcfe3ee }], [4744, L, 22, 'walkup_a', { tint: 0xffe0cc }], [4690, L, 54, 'walkup_a', { tint: 0xe6dcf0 }], [4736, L, 56, 'walkup_b', { tint: 0xf6ecd2 }],
  [4808, L, 26, 'chapel', { lot: [26, 18, 12] }], [4838, L, 22, 'walkup_a', { tint: 0xd9e8e2 }], [4874, L, 20, 'walkup_b', { tint: 0xffd9c4 }], [4850, L, 56, 'walkup_a', { tint: 0xfbe3a8 }],
  [4938, L, 32, 'fuel', { lot: [48, 32, 20] }], [4962, L, 9, 'flags', {}], [4998, L, 30, 'motel_a', { tint: 0xfff2e0, lot: [62, 18, 12] }], [5041, L, 14, 'pylon_a', { turn: -1.15 }], [5076, L, 20, 'walkup_b', { tint: 0xf6ecd2 }], [5116, L, 24, 'walkup_a', { tint: 0xcfe3ee }], [5090, L, 56, 'walkup_a', { tint: 0xffe0cc }],
  [5212, L, 30, 'dealer_a', { lot: [70, 24, 14], cars: 1 }], [5188, L, 9, 'flags', {}], [5236, L, 9, 'flags', {}], [5262, L, 11, 'pylon_b', { turn: -1.2 }], [5312, L, 26, 'motel_b', { tint: 0xffffff, lot: [46, 14, 14] }], [5352, L, 13, 'pylon_a', { turn: -1.15 }], [5372, L, 26, 'walkup_a', { tint: 0xd9e8e2 }],
  [5440, L, 30, 'dealer_b', { lot: [46, 20, 13], cars: 1 }], [5500, L, 24, 'selfstore', { lot: [44, 12, 8] }],
  [4672, R, 13, 'hoarding', { ad: 3 }], [4778, R, 9, 'hoarding', { ad: 5 }], [4866, R, 24, 'shed_c', { tint: 0xe4ecf0, lot: [42, 14, 8] }],
  [4934, R, 22, 'selfstore', { lot: [44, 12, 8] }], [4988, R, 28, 'stacks', {}], [5016, R, 38, 'stacks', { turn: Math.PI }], [5044, R, 28, 'stacks', {}], [5086, R, 14, 'hoarding', { ad: 0 }], [5112, R, 26, 'shed_b', { lot: [44, 16, 10] }],
  [5200, R, 24, 'shed_a', { tint: 0xf4f0e6, lot: [60, 18, 11] }], [5262, R, 14, 'hoarding', { ad: 6 }], [5298, R, 26, 'shed_b', { lot: [44, 16, 10] }], [5356, R, 26, 'shed_c', { tint: 0xf0e6d6, lot: [42, 14, 8] }],
  [5452, R, 26, 'shed_a', { tint: 0xe6ecec, lot: [60, 18, 11] }], [5520, R, 30, 'fuel', { lot: [50, 32, 20] }], [5490, R, 12, 'hoarding', { ad: 2 }],
  // between the sound walls: what looks over them
  [5588, L, 30, 'walkup_b', { tint: 0xcfe3ee }], [5640, L, 34, 'motel_b', {}], [5682, L, 13, 'pylon_a', { turn: -1.15 }], [5730, L, 30, 'walkup_b', { tint: 0xffd9c4 }], [5790, L, 32, 'walkup_a', { tint: 0xf6ecd2 }], [5836, L, 30, 'walkup_b', { tint: 0xf3dfc8 }], [5886, L, 12, 'hoarding', { ad: 9 }], [5930, L, 34, 'motel_a', { tint: 0xe4f4f0 }],
  [5600, R, 30, 'shed_a', { tint: 0xf6e8d2 }], [5668, R, 28, 'selfstore', {}], [5716, R, 12, 'hoarding', { ad: 7 }], [5750, R, 32, 'walkup_b', { tint: 0xe6dcf0 }],
  // past the way off
  [6010, L, 30, 'dealer_a', { lot: [72, 24, 14], cars: 1 }], [5986, L, 8, 'flags', {}], [6036, L, 8, 'flags', {}], [6066, L, 11, 'pylon_b', { turn: -1.2 }], [6112, L, 30, 'fuel', { lot: [52, 32, 20] }], [6160, L, 28, 'diner', { lot: [40, 20, 11] }], [6216, L, 26, 'motel_b', { tint: 0xfff0e0, lot: [46, 14, 14] }], [6258, L, 12, 'pylon_a', { turn: -1.15 }], [6330, L, 32, 'motel_a', { tint: 0xfff2d8, lot: [66, 20, 13] }],
  [6432, L, 13, 'hoarding', { ad: 1 }], [6474, L, 26, 'walkup_b', { tint: 0xd9e8e6 }], [6700, L, 26, 'chapel', { lot: [30, 14, 9] }], [6748, L, 26, 'selfstore', { lot: [44, 14, 9] }], [6806, L, 28, 'dealer_b', { lot: [44, 20, 13], cars: 1 }], [6866, L, 26, 'walkup_b', { tint: 0xffd9c4 }], [6902, L, 14, 'hoarding', { ad: 8 }],
];
const STREETS = [4632, 4904, 5160, 5400], NAMES = { 4632: 'st1', 4904: 'st2', 5160: 'st3', 5400: 'st4' }, WALLED = [[L, 5572, 5968], [R, 5572, 5788]];
export class Broward {
  constructor(kit) { this.kit = kit; }
  fill(t, c) {
    const r = t.rnd, { road } = c, inside = (s) => s >= c.s0 && s < c.s1; this.taken = [];
    for (const [s, side, out, name, o] of PLAN) if (Math.abs(s - (c.s0 + c.s1) / 2) < 130) this.taken.push([s, side, out, SIZE[name] || 14]); this.taken.push(...KEPT);
    for (const [s, side, out, name, o] of PLAN) if (inside(s) && t.free(s, side, out + 2, 4)) this.stand(t, s, side, out, name, o, r);
    for (const s of STREETS) if (inside(s)) this.street(t, c, s, r);
    for (const [side, a, b] of WALLED) for (let s = a + 6; s < b; s += 12) if (inside(s)) this.soundwall(t, s, side, r);
    if (c.s0 < 5570) this.under(t, c, r);
    this.green(t, c, r); if (c.s1 > 5976) this.junction(t, c, r);
  }
  stand(t, s, side, out, name, o, r) {
    if (o.lot) { // tar with painted bays, cars in them, lights over them
      const [w, l, ahead] = o.lot, p = t.pad(s, side, out - ahead + l / 2 - 1, w, l + 2, 0.12, TAR, S.ASPHALT); const n = Math.floor(w / 2.9);
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 2.9; t.flat(p, x - 1.45, l / 2 - 3.2, 0.12, 4.8, 0.02, 0xe4e0d6, S.PAINT); if (r() < (o.cars ? 0.9 : 0.55)) t.by('parked_' + pick('abcdefghi', r()), p, x, 0.02, l / 2 - 3.2, { turn: o.cars ? 0.5 : r() < 0.5 ? 0 : Math.PI, tint: pick(CARS, r()) }); }
      for (const x of [-w / 2 + 2, w / 2 - 2]) { t.by('lotlight', p, x, 0, l / 2 - 0.4); const q = t.on(p, x, 9.3, l / 2 - 0.4); t.glint(q.x, q.y, q.z, 0xf2f8ff, 1.7); }
    }
    const p = t.put(name, s, side, out, { dy: 0.1, turn: o.turn ? -side * o.turn : 0, tint: o.tint, k: o.k });
    if (o.ad !== undefined) { p.ry += 0; t.board(p, CELLS['ad' + o.ad], 0, 18.5, 0.43, 15, 5, { glow: 1 }); }
    const W = { selfstore: [21.12, 13, 5], shed_a: [29.1, 16, 3], shed_b: [22.1, 14, 1.2] }[name]; if (W) for (const k of [-1, 1]) t.board(p, CELLS['ad' + Math.floor(r() * ADS)], k * (W[0] + 0.03), W[2], -W[1], 14, 4.7, { turn: k * H, glow: 0.7 });
    if (!o.lot && SIZE[name] > 9) t.flat(p, 0, -2, SIZE[name] * 2 + 3, 26, -0.03, 0xb9b2a4, S.CONCRETE);
  }
  /** A side street that runs through under the deck, with pavements, lamps and parked cars; over the railway with a crossing. */
  street(t, c, s, r) {
    for (const side of [-1, 1]) {
      const end = side > 0 ? 84 : 86, o0 = -c.road.wallAt(s, side); t.strip(s - 5, s + 5, side, o0, end, 0, TAR, S.ASPHALT, { step: 10, y: 3.22 }); t.strip(s - 0.08, s + 0.08, side, o0, end, 0, 0xe2b23c, S.PAINT, { step: 1, y: 3.24 });
      for (const k of [-1, 1]) { t.strip(s + k * 6.4 - 1.4, s + k * 6.4 + 1.4, side, o0, end, 0, 0xc6bdae, S.CONCRETE, { step: 3, y: 3.32 }); for (let o = 14; o < end - 5; o += 17) { t.put('rw_lamp', s + k * 7.2, side, o, { y: 3.3, turn: H }); t.dot(s + k * 7.2, side, o, 4, 0xffe2b0, 1); t.put(pick(['royal', 'sabal', 'coconut'], r()), s + k * 7.4, side, o + 8, { y: 3.1, turn: r() * 6, k: 0.75 + r() * 0.3 }); if (r() < 0.6) t.put('parked_' + pick('abcdefghi', r()), s + k * 3.7, side, o + 3, { y: 3.23, turn: k > 0 ? 0 : Math.PI, tint: pick(CARS, r()) }); } }
      const p = t.put('signal', s - side * 7.4, side, 9.5, { y: 3.3, turn: side * H }); t.board(p, CELLS[NAMES[s]], 0, 5.6, 0.12, 2.2, 0.5, { glow: 0.5 });
    }
  }
  /** Beneath the deck: car parks and stores between the piers, a court beside it, and lamps, so there is never just shade. */
  under(t, c, r) {
    const { road } = c; for (let s = c.s0; s < c.s1; s += 10) if (road.isDeck(s) && s > 4470 && s < 5550) for (const side of [-1, 1]) t.strip(s, Math.min(c.s1, s + 10), side, -road.wallAt(s, side), 4, 0, 0x8d8a84, S.CONCRETE, { step: 10, y: 3.14 });
    for (let k = Math.ceil(c.s0 / 16); k * 16 < c.s1; k++) { // the piers stand every sixteen metres
      const s = k * 16 + 8; if (s < 4480 || road.elev(s) < 7.4 || !road.isDeck(s) || STREETS.some((q) => Math.abs(q - s) < 14)) continue;
      for (const side of [-1, 1]) { const w = road.wallAt(s, side); if (r() < 0.75) for (const q of [-3, 0, 3]) if (r() < 0.75) t.put('parked_' + pick('abcdefghi', r()), s + q, side, -w + 3.4, { y: 3.15, turn: r() < 0.5 ? 0 : Math.PI, tint: pick(CARS, r()) }); else if (r() < 0.2) t.put(pick(['dumpster', 'crate'], r()), s + q, side, -w + 3, { y: 3.15, turn: r() }); }
      t.dot(s, -1, -road.wallAt(s, -1), road.elev(s) > 6 ? -road.elev(s) + 6.4 : 3, 0xffc070, 1);
    }
    for (const [s, side] of [[4775, -1]]) if (s >= c.s0 && s < c.s1) { const p = t.put('court', s, side, 17, { y: 3.12 }); for (const x of [-15.5, 15.5]) { t.by('lotlight', p, x, 0, -9); const q = t.on(p, x, 9.3, -9); t.glint(q.x, q.y, q.z, 0xf2f8ff, 2); } }
  }
  soundwall(t, s, side, r) {
    t.put(Math.floor(s / 12) % 4 < 2 ? 'swall_a' : 'swall_b', s, side, 3.4, { dy: -0.05, tint: 0xfff4e4 }); if (r() < 0.55) t.put('vine', s + (r() - 0.5) * 6, side, 3.4, { dy: -0.05, k: [1, 1, 1] }); if (r() < 0.6) t.put(pick(['croton', 'agave', 'bush_flower', 'hibiscus'], r()), s + 3, side, 2.3, { tint: pick(FLOWER, r()), k: 0.7, turn: r() * 6 });
    t.dot(s, side, 2.7, 0.6, Math.floor(s / 48) % 2 ? 0xffb060 : 0x5ad8e8, 1.1); t.dot(s, side, 3.0, 2.2, Math.floor(s / 48) % 2 ? 0x6a3c14 : 0x123c48, 5);
    if (Math.floor(s / 12) % 2) t.put(r() < 0.6 ? 'royal' : 'sabal', s + 4, side, 6.5 + r() * 3, { turn: r() * 6, k: 0.95 + r() * 0.2 });
  }
  /** Is there something of the plan here? */
  room(s, side, out, pad = 0) { return !this.taken.some(([q, k, o, w]) => k === side && Math.abs(q - s) < w + pad && out > o - 26 && out < o + 24) && STREETS.every((q) => Math.abs(q - s) > 12); }
  /** Trees, houses and yards in what is left, thickest beside the road where it is raised (their crowns reach the rail). */
  green(t, c, r) {
    const { road } = c;
    for (let s = c.s0 + 3; s < c.s1; s += 6.5) for (const side of [-1, 1]) {
      const deck = road.isDeck(s), o = 5 + r() * 4; if (s < 4500 || (deck ? !this.room(s, side, 30) && r() < 0.5 : !this.room(s, side, 14)) || STREETS.some((q) => Math.abs(q - s) < 9) || WALLED.some(([k, a, b]) => k === side && s > a - 4 && s < b + 4) || !t.free(s, side, o, 2)) continue;
      t.put(pick(deck ? ['royal', 'royal', 'coconut', 'sabal', 'oak'] : ['royal', 'coconut', 'sabal', 'date_palm', 'poinciana'], r()), s, side, o, { k: 0.9 + r() * 0.35, turn: r() * 6 }); if (r() < 0.6) t.put(pick(['croton', 'hibiscus', 'bush_flower', 'agave', 'philodendron', 'bush'], r()), s + 2, side, o - 2, { tint: pick(FLOWER, r()), k: 0.9 + r() * 0.6, turn: r() * 6 });
    }
    for (const o of [36, 63, 89]) for (let i = 0; i < 6; i++) for (const side of [-1, 1]) { // six plots a chunk in three rows, fewer where the bend squeezes them
      const s = c.s0 + (i + 0.5) * 26.7, tight = 1 - Math.max(0, side * road.kappa(s) * BEND) * o, h = r(), q = r(), u = r(); if (tight * 26.7 < 24 && i % 2) continue;
      if (s < 4530 || tight < 0.45 || (side > 0 && s < 5990 && o > 50) || !this.room(s, side, o, 13) || !t.free(s, side, o, 11)) continue;
      const house = h < 0.72 && (side < 0 || s > 6400); if (house) t.put(pick(HOUSES, q), s, side, o + 3, { tint: pick(WALLS, u), turn: u < 0.5 ? 0 : Math.PI, dy: 0.05 }); else t.put(pick(['oak', 'banyan', 'almond', 'poinciana', 'coconut'], q), s, side, o, { k: 0.8 + u * 0.5, turn: u * 6 });
      t.put(pick(['oak', 'coconut', 'royal', 'poinciana', 'sabal'], u), s + 13, side, o + 6, { k: 0.75 + q * 0.4, turn: q * 6 }); if (house) for (const k of [-1, 1]) t.put(pick(['hedge', 'bush_flower', 'hibiscus', 'croton'], q), s + k * 8, side, o - 5, { tint: pick(FLOWER, u), turn: q * 6 });
    }
  }
  /** The way off to Miami and the bend: ponds with fountains, slopes in flower, rows of palms, the sign that welcomes who arrives. */
  junction(t, c, r) {
    const inside = (s) => s >= c.s0 && s < c.s1, pond = (s, side, out, w, l, jets) => { if (!inside(s) || !t.free(s, side, out, Math.min(w, l) / 2)) return; const p = t.pad(s, side, out, w + 5, l + 5, 0.1, 0x6f9a48, S.GRASS); t.flat(p, 0, 0, w + 1.6, l + 1.6, 0.05, 0xd9caa6, S.STONE); t.flat(p, 0, 0, w, l, 0.09, 0x2a7f92, S.POOL); for (const x of jets) { t.by('jet', p, x, 0.09, 0); const q = t.on(p, x, 4, 0); t.glint(q.x, q.y, q.z, 0x9fe8ff, 4); } for (let i = 0; i < 9; i++) t.by(pick(['reeds', 'philodendron', 'agave', 'croton'], r()), p, (r() - 0.5) * w, 0, (r() < 0.5 ? -1 : 1) * (l / 2 + 1.7), { k: 0.8 + r() * 0.5, turn: r() * 6, tint: pick(FLOWER, r()) }); for (const x of [-1, 1]) for (const z of [-1, 1]) t.by('royal', p, x * (w / 2 + 3.5), -0.1, z * (l / 2 + 3.5), { k: 1, turn: r() * 6 }); };
    pond(6210, 1, 34, 44, 18, [-12, 12]); pond(6300, 1, 46, 40, 30, [0]); pond(6400, 1, 40, 60, 34, [-18, 0, 18]); pond(6500, 1, 34, 50, 26, [-14, 14]); pond(6640, 1, 34, 60, 26, [-18, 0, 18]); pond(6560, -1, 24, 40, 18, [-10, 10]); pond(6636, -1, 28, 44, 22, [0]); pond(6790, 1, 36, 56, 26, [-16, 16]);
    for (let s = Math.ceil(c.s0 / 11) * 11; s < c.s1; s += 11) if (s > 6060) for (const [side, o] of [[1, 4.2], [1, 11.5]]) if (t.free(s, side, o, 2)) { t.put('royal', s, side, o, { k: 1.05, turn: r() * 6 }); t.dot(s, side, o - 0.8, 0.5, 0xffd9a0, 0.7); if (o < 5) t.put('flowerbed', s + 5.5, side, 3.4, { tint: pick(FLOWER, Math.floor(s / 66) * 0.37 % 1), k: 1.3 }); }
    if (inside(6870)) { const p = t.pad(6870, 1, 44, 34, 18, 0.12, 0x6f9a48, S.GRASS); t.by('welcome', p, 0, 0, 0, { turn: Math.PI * 0.12 }); for (let x = -15; x <= 15; x += 3) for (const z of [4.2, -4.2]) t.by('flowerbed', p, x, 0, z, { tint: pick(FLOWER, Math.abs(x) / 16) }); for (const x of [-15, 15]) t.by('date_palm', p, x, 0, 0); }
  }
}
const KEPT = [[6210, R, 34, 30], [6300, R, 46, 28], [6400, R, 40, 38], [6500, R, 34, 33], [6640, R, 34, 38], [6560, L, 24, 28], [6636, L, 28, 30], [6790, R, 36, 36], [6870, R, 44, 24]]; // ponds and the welcome sign
const BEND = -1; // kappa is above 0 where the road turns left and squeezes that side
const SIZE = { walkup_a: 13, walkup_b: 15, chapel: 7, diner: 10, motel_a: 29, motel_b: 20, dealer_a: 19, dealer_b: 18, fuel: 16, selfstore: 21, shed_a: 29, shed_b: 22, shed_c: 20, stacks: 13, boathouse: 15, hoarding: 8, pylon_a: 5, pylon_b: 3, flags: 9 };
