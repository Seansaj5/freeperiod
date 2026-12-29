// The Isles, "the Venice of America": finger islands between canals 46 m wide, a lane down the middle of each, houses that turn
// their backs to the lane and look at the water, and a boat before every one. Laid out once in map metres (east, north), then
// handed to the chunk of road that lies nearest.
import { S, blend, hash, pick, shade } from './west-site.js';

const CANALS = [2830, 2690, 2550, 2410], LANES = [2900, 2760, 2620, 2480, 2340]; // the middle of each, metres east
const SEA = 22, RET = 13, UP = 3.24, LOW = 1.79; // sea wall from the middle of the canal; terrace behind it; the level of the lawns and of the terraces
const LOT = 29, LOTS = 6, REACH = 196; // width of a garden, gardens on each side of the road, and how far the walls go: js/horizon takes over there
const H = Math.PI / 2;

// house: the garage door, metres to the right as you see it from the water; the colours it may have
const PALE = [0xfffaf0, 0xf7ecd6, 0xf6dcc0, 0xf4d2bc, 0xf8e6b8, 0xdfe9e2, 0xf3d9d4, 0xe6e0f0], SNOW = [0xffffff, 0xfaf6ee, 0xf4f2ee, 0xefe8dc], CLAY = [0xf7e2c0, 0xf2cfa8, 0xf5dcc8, 0xfaf0dc, 0xeec2a0, 0xf6e4b0];
const HOUSES = [['man_white', 8.3, SNOW], ['man_med', -3.6, CLAY], ['man_cube', 5.4, SNOW], ['man_palazzo', 9.5, CLAY], ['man_curve', 2.35, SNOW], ['man_bermuda', 9.5, PALE], ['man_mid', 8, SNOW], ['man_old', 5.5, PALE]];
const TERRACES = ['ter_long', 'ter_lagoon', 'ter_pergola', 'ter_lawn'];
/** Boats: length, beam. */
export const BOATS = { bo_console: [9.8, 3], bo_day: [7.4, 2.6], bo_picnic: [12, 3.7], bo_sport: [19, 5.6], bo_fly: [17, 4.9], bo_express: [15, 4.4], bo_yacht: [27, 6.4], bo_tri: [38, 7.8], bo_sail: [14, 4], bo_cat: [14, 7.2], bo_dinghy: [4, 1.6] };
export const HULLS = [0xffffff, 0xffffff, 0xf6f2e6, 0x2a3f66, 0xffffff, 0x9fb9c4, 0x33383f, 0xffffff, 0x7a2f2c, 0xd9e6e4];
const CARS = ['parked_b', 'parked_f', 'parked_i', 'parked_f', 'parked_b', 'parked_i', 'parked_a'], PAINTS = [0xf2f0ea, 0x1c1e22, 0xb8bcc0, 0x8f1f24, 0x1f3a5a, 0xe8d8b0, 0x2f5a4a, 0xd8dade];
const SAND = 0xdccdb0, WALL = 0xd3c8b2, LAWN = 0x5d8f3a;

export class Isles {
  constructor(w) { this.w = w; this.jobs = null; }

  /** Everything to build, by chunk. Needs the road, so it is made with the first chunk. */
  plan(road) {
    const J = (this.jobs = new Map()), rows = (this.rows = []), p = {};
    for (let s = 1700; s <= 2900; s += 8) { const q = [s, 0, 0, 0, 0]; road.toWorld(s, 0, p); q[1] = -p.x; q[2] = p.z; for (const side of [-1, 1]) { road.toWorld(s, side * (road.wallAt(s, side) + 2.8), p); q[side < 0 ? 3 : 4] = p.z; } rows.push(q); }
    const add = (e, f) => { const i = Math.floor(this.near(e, 0) / 160); if (!J.has(i)) J.set(i, []); J.get(i).push(f); };
    CANALS.forEach((c, b) => { for (const o of [1, -1]) for (const arm of [1, -1]) { add(c + o * 35, (t) => this.bank(t, c, o, arm, b * 2 + (o < 0 ? 1 : 0))); for (let k = 0; k < LOTS; k++) add(c + o * 35, (t) => this.lot(t, c, o, arm, b * 2 + (o < 0 ? 1 : 0), k)); } });
    LANES.forEach((e, i) => { for (const arm of [1, -1]) add(e, (t) => this.lane(t, e, arm, i)); });
    for (const arm of [1, -1]) { add(2915, (t) => this.point(t, arm)); add(3190, (t) => this.marina(t, arm)); }
    add(3053, (t) => this.bridge(t, road));
  }
  /** Column `k` of the road's table at so many metres east: 0 station, 2 its middle, 3 and 4 the outer edge of the pavement south and north. */
  near(e, k = 0) { const R = this.rows; let a = 0, b = R.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (R[m][1] > e) a = m; else b = m; } const u = (e - R[a][1]) / (R[b][1] - R[a][1]); return R[a][k] + (R[b][k] - R[a][k]) * u; }
  edge(e, arm) { return this.near(e, arm > 0 ? 4 : 3); }

  fill(t, c) {
    if (!this.jobs) this.plan(c.road);
    for (const f of this.jobs.get(c.i) || []) f(t);
    // royal palms along the pavement, where the road is not a bridge
    for (let s = Math.ceil(c.s0 / 14) * 14; s < c.s1; s += 14) for (const side of [-1, 1]) {
      const e = -c.at(s, 0).x; if (s > 2838 || !t.free(s, side, 3.6, 0.5) || LANES.some((q) => Math.abs(q - e) < 6.5) || c.road.isDeck(s + 4) || c.road.isDeck(s - 4)) continue;
      t.put('royal', s, side, 3.5, { dy: -0.1, turn: t.rnd() * 6, k: 0.86 + t.rnd() * 0.25 });
    }
  }

  // ---------------------------------------------------------------- one side of a canal

  /** Sea wall, terrace level and lawn of one bank. c: middle of the canal, o: +1 the bank lies east of it, arm: +1 north of the road. */
  bank(t, c, o, arm, b) {
    const E = (q) => c + o * (SEA + q), N0 = this.near(E(0), 2), end = this.near(E(20), 2) + arm * REACH, lo = (q) => this.near(E(q), 2);
    this.quay(t, (n) => E(0), N0, end, o, LOW);
    const far = N0 + arm * 13; // under the bridge and just beside it nothing grows
    t.ground(E(0.5), E(RET + 0.5), N0, far, LOW, 0xb9ad97, S.STONE); t.ground(E(0.5), E(RET + 0.5), far, end, LOW, LAWN, S.GRASS);
    const w = this.edge(E(RET + 0.46), arm); t.upright(E(RET + 0.46), w - arm * 2.2, E(RET + 0.46), end, LOW - 0.4, UP, -o, 0, 0xd9ccb4, S.STONE); // the wall behind the terraces
    // the lawn above it, up to the lane
    const A = E(RET + 0.44), B = E(44.8), K = 3;
    for (let i = 0; i < K; i++) { const a = A + ((B - A) * i) / K, d = A + ((B - A) * (i + 1)) / K; t.four([a, this.edge(a, arm)], [d, this.edge(d, arm)], [d, end], [a, end], UP, LAWN, S.GRASS); }
    // a hedge or a white wall along Las Olas
    const wall = hash(b, arm, 3) > 0.45, off = arm * 1.15; t.run(wall ? 'gwall' : 'hedge4', E(RET + 1), this.edge(E(RET + 1), arm) + off, E(42), this.edge(E(42), arm) + off, UP - 0.05, { tint: wall ? 0xfffaf0 : 0xffffff, k: wall ? 1.05 : 0.95 });
    for (let q = 16; q < 42; q += 3.7) { const e = E(q), h = hash(q, b, arm); if (h < 0.8) t.stand(pick(['bougainvillea', 'hibiscus', 'croton', 'bush_flower', 'agave', 'fern', 'bougainvillea'], hash(q, b, arm + 5)), e, this.edge(e, arm) + arm * (wall ? 0.35 : 0.3), UP - 0.1, h * 6, { k: 0.5 + 0.3 * h, tint: pick([0xffffff, 0xe0409a, 0xf08a3a, 0xf0e6f0, 0xd03a5a], hash(b, q)) }); }
    // the corner by the bridge belongs to everyone: sea grapes and a bench over the water
    const n = N0 + arm * 14.2; t.stand('sea_grape', E(9.6), n + arm * 0.6, LOW, b, { k: 0.8 }); t.stand('bench', E(3), n, LOW, o * H); t.stand('fern', E(6.4), n + arm * 0.4, LOW, 1); t.stand('coconut', E(11.5), n + arm * 1.5, LOW - 0.1, b * 2, { k: 0.75, lean: 0.06 });
  }
  /** A concrete sea wall from n0 to n1 with its face at east at(n), the water on the side -o. */
  quay(t, at, n0, n1, o, y) {
    const L = Math.abs(n1 - n0), m = Math.max(1, Math.round(L / 7.25)), F = -o;
    for (let i = 0; i < m; i += 4) { // long pieces, the pilasters one by one
      const a = n0 + ((n1 - n0) * i) / m, d = n0 + ((n1 - n0) * Math.min(m, i + 4)) / m, ea = at(a), ed = at(d);
      t.upright(ea, a, ed, d, -1.6, y - 0.16, F, 0, WALL, S.CONCRETE); t.upright(ea, a, ed, d, -0.5, 0.42, F, 0.015, 0x5b5a48, S.CONCRETE); t.upright(ea, a, ed, d, 0.42, 0.6, F, 0.012, 0x9a917c, S.CONCRETE);
      t.upright(ea, a, ed, d, y - 0.2, y + 0.07, F, 0.12, 0xe8dfcc, S.CONCRETE); t.four([ea + F * 0.12, a], [ea - F * 0.62, a], [ed - F * 0.62, d], [ed + F * 0.12, d], y + 0.07, 0xe8dfcc, S.CONCRETE); t.upright(ea, a, ed, d, y - 0.1, y + 0.07, -F, 0.62, 0xe8dfcc, S.CONCRETE);
    }
    for (let i = 0; i <= m; i++) { const n = n0 + ((n1 - n0) * i) / m, e = at(n); t.upright(e, n - 0.22, e, n + 0.22, -1.4, y - 0.16, F, 0.11, shade(WALL, 1.05), S.CONCRETE); for (const k of [-1, 1]) t.across(e, e + F * 0.11, n + k * 0.22, -1.4, y - 0.16, k, shade(WALL, 0.92), S.CONCRETE); }
  }
  /** Moor a boat along the bank, `gap` metres out from the wall. */
  moor(t, name, e, n, o, gap, h) { const [, beam] = BOATS[name], x = e - o * (gap + beam / 2 + 0.35); t.stand(name, x, n, 0.02 * (h - 0.5), (h > 0.45 ? 0 : Math.PI) + (h - 0.5) * 0.03, { tint: pick(HULLS, (h * 7.7) % 1) }); if (BOATS[name][0] > 14) for (const k of [-1, 1]) t.spark(x - o * beam * 0.4, 0.25, n + k * BOATS[name][0] * 0.22, k > 0 || h > 0.5 ? 0x38d8ff : 0xbfe8ff, 1.5); }

  /** One garden: house, terrace, dock and boat towards the water; drive, hedge and gate towards the lane. */
  lot(t, c, o, arm, b, k) {
    const E = (q) => c + o * (SEA + q), n = this.near(E(20), 2) + arm * ((arm > 0 ? 14.4 : 11.4) + LOT * (k + 0.5)), r = (i) => hash(b * 7 + k, arm * 3 + i, i * 1.7), sea = o * H, lane = -o * H;
    const v = (b * 3 + k + (arm > 0 ? 0 : 4)) % 8, [house, gx, tints] = HOUSES[v], ter = (v + b + k) % 4, near = k < 2;
    t.stand(house, E(RET + 4), n, UP - 0.02, sea, { tint: pick(tints, r(1)) }); t.stand(TERRACES[ter], E(RET), n, LOW, sea);
    // the drive, the gate, the hedge
    const g = n - o * gx, d0 = E(33.4), d1 = E(44.9), stone = pick([0xcbbfa6, 0xb98f74, 0xbdb4a4, 0xd8ccb4], r(2)); t.ground(d0, d1, g - 2.9, g + 2.9, UP + 0.035, stone, r(3) > 0.5 ? S.STONE : S.BRICK);
    if (house !== 'man_old') t.ground(E(33.4), E(38.4), n - 6, n + 6, UP + 0.03, stone, r(3) > 0.5 ? S.STONE : S.BRICK);
    t.stand('gate', E(42.6), g, UP, lane, { tint: 0xfff8ec }); const wall = r(4) > 0.6 ? 'gwall' : 'hedge4', kk = wall === 'gwall' ? 1 : 0.8 + r(5) * 0.25;
    for (const s of [-1, 1]) t.run(wall, E(42.6), g + s * 3.5, E(42.6), n + s * LOT * 0.5, UP - 0.02, { k: kk, tint: wall === 'gwall' ? 0xfaf2e2 : 0xffffff });
    t.run('hedge4', E(RET + 0.9), n + arm * LOT * 0.5, E(42), n + arm * LOT * 0.5, UP - 0.05, { k: 0.95, long: 7.4 }); t.run('hedge_long', E(1.2), n + arm * LOT * 0.5, E(RET - 0.4), n + arm * LOT * 0.5, LOW - 0.03, { long: 8 });
    if (r(6) < 0.85) t.stand(pick(CARS, r(7)), E(37.6), g + (r(8) - 0.5), UP + 0.04, lane + (r(9) > 0.5 ? Math.PI : 0) + (r(8) - 0.5) * 0.2, { tint: pick(PAINTS, r(10)) });
    // planting: royals by the gate, coconuts by the pool, colour against the walls
    for (const s of [-1, 1]) t.stand('royal', E(40.2), g + s * 4.4, UP - 0.1, r(11) * 6, { k: 0.8 + r(12 + s) * 0.25 });
    t.stand(r(13) > 0.5 ? 'oak' : 'poinciana', E(38.6), n - (g - n > 0 ? 1 : -1) * 9.5, UP - 0.1, r(14) * 6, { k: 0.62 + r(15) * 0.2 });
    for (const s of [-1, 1]) t.stand(pick(['coconut', 'fan_palm', 'coconut', 'date_palm'], r(16 + s)), E(10.4 + r(17 + s) * 1.6), n + s * 13.2, LOW - 0.1, r(18 + s) * 6, { k: 0.7 + r(19 + s) * 0.25, lean: s * 0.05 });
    if (near) for (let i = 0; i < 6; i++) t.stand(pick(['hibiscus', 'bougainvillea', 'croton', 'bush_flower', 'agave', 'philodendron'], r(20 + i)), E(i < 3 ? 33.2 : 16.0), n + (i % 3 - 1) * 9 + (r(26 + i) - 0.5) * 3, UP - 0.05, r(30 + i) * 6, { k: 0.45 + r(33 + i) * 0.3, tint: pick([0xffffff, 0xe0409a, 0xf08a3a, 0xf4e8f0, 0xd03a5a], r(36 + i)) });
    for (const s of [-1, 1]) t.stand('topiary', E(35.2), g + s * 3.3, UP, 0, { k: 0.8 });
    // dock and boats: never twice the same in a row
    const plan = (b * 5 + k * 3 + (arm > 0 ? 0 : 2)) % 8, w = E(0), moor = (name, dn, gap = 2.8, i = 40) => this.moor(t, name, w, n + dn, o, gap, r(i));
    if (plan === 0) { t.stand('dock_a', w, n, 0, sea, { k: [1.25, 1, 1] }); moor('bo_yacht', 0); }
    else if (plan === 1) { t.stand('dock_a', w, n + 3, 0, sea); moor('bo_fly', 3); t.stand('bo_jet', E(-0.4), n - 9.5, 0, sea); }
    else if (plan === 2) { t.stand('dock_b', w, n, 0, sea); t.stand('bo_console', E(-5.6), n + 4.9, 0, r(41) > 0.5 ? sea : lane, { tint: pick(HULLS, r(42)) }); t.stand('bo_sail', E(-8.2), n - 5.9, 0, lane, { tint: pick(HULLS, r(43)) }); }
    else if (plan === 3) { t.stand('dock_a', w, n - 2, 0, sea); moor('bo_sport', -2); }
    else if (plan === 4) { t.stand('dock_a', w, n + 4.6, 0, sea, { k: [0.82, 1, 1] }); moor('bo_picnic', 5.4); t.stand('lift', w, n - 8.2, 0, sea); t.stand(r(44) > 0.5 ? 'bo_console' : 'bo_day', E(-3), n - 8.2, 1.75, r(45) > 0.5 ? 0 : Math.PI, { tint: pick(HULLS, r(46)) }); }
    else if (plan === 5) { t.stand('dock_a', w, n, 0, sea, { k: [1.35, 1, 1] }); if (k && k < LOTS - 1) moor('bo_tri', 0); else moor('bo_yacht', 0); }
    else if (plan === 6) { t.stand('dock_a', w, n, 0, sea); moor('bo_express', 1.5); t.stand('bo_dinghy', E(-3.8), n - 10.6, 0, r(47) * 0.3); }
    else { t.stand('dock_b', w, n + 5, 0, sea); t.stand('bo_cat', E(-8.4), n - 1.8, 0, lane, { tint: 0xffffff }); }
    if (plan !== 2 && plan !== 7) for (const s of [-6, 6]) t.spark(E(-0.6), 2.2, n + s, 0xffd9a0, 0.9);
    t.pool(E(5), LOW + 0.14, n, ter === 3 ? 5 : 9, ter === 3 ? 0xffa050 : 0x3fc4d8, 0.22); t.spill({ x: -E(RET + 3.6), y: UP, z: n, ry: sea, k: 1 }, 0, 0.1, 0, 22, 5, 0xffc27a, 0.3);
    for (const s of [-1, 1]) t.spark(E(42.6), UP + 2.55, g + s * 3.2, 0xffd9a0, 0.9);
  }

  /** The lane down the middle of an island: tarmac, kerbs, verges, royal palms and lamps. */
  lane(t, e, arm, i) {
    const n0 = this.edge(e, arm) - arm * 2.6, n1 = this.near(e, 2) + arm * REACH, w = 3.2;
    t.four([e - w - 1.4, this.edge(e - w, arm) - arm * 2.5], [e + w + 1.4, this.edge(e + w, arm) - arm * 2.5], [e + w, n0 + arm * 3.2], [e - w, n0 + arm * 3.2], 3.372, 0xc9bfae, S.CONCRETE); // the crossing over the pavement
    t.ground(e - w, e + w, n0 + arm * 3.1, n1, UP + 0.02, 0x716e69, S.ASPHALT);
    for (const s of [-1, 1]) { t.upright(e + s * w, n0 + arm * 3.4, e + s * w, n1, UP, UP + 0.12, -s, 0, 0xd8d0c0, S.CONCRETE); t.ground(e + s * w, e + s * (w + 0.25), n0 + arm * 3.4, n1, UP + 0.12, 0xd8d0c0, S.CONCRETE); }
    for (let d = 20; d < REACH - 4; d += 14.5) for (const s of [-1, 1]) if (i !== 0 || s < 0) t.stand('royal', e + s * 4.3, this.near(e, 2) + arm * d, UP - 0.1, hash(d, i, s) * 6, { k: 0.95 + 0.15 * hash(d, s, i) });
    for (let d = 27; d < 130; d += 29) { const s = d % 58 === 27 ? 1 : -1, n = this.near(e, 2) + arm * d; t.stand('lamp_deco', e + s * 3.9, n, UP, -s * H); t.spark(e + s * 3.9, UP + 3.4, n, 0xffd9a0, 1.4); t.pool(e + s * 3, UP + 0.15, n, 5.5, 0xffc27a, 0.28); }
    for (let d = 40; d < 120; d += 23) if (hash(d, i, arm) > 0.4) t.stand(pick(CARS, hash(d, i, 4)), e + (hash(d, i, 6) > 0.5 ? 2.1 : -2.1), this.near(e, 2) + arm * d, UP + 0.03, hash(d, i, 6) > 0.5 ? 0 : Math.PI, { tint: pick(PAINTS, hash(d, i, 8)) });
    // two white posts with a lamp mark the island
    for (const s of [-1, 1]) t.stand('gate_post', e + s * 5.6, this.edge(e, arm) + arm * 1.4, UP - 0.05, arm > 0 ? Math.PI : 0, { tint: 0xfff6e4 });
  }

  // ---------------------------------------------------------------- the Intracoastal

  /** The outer side of the first island: flats over a promenade. */
  point(t, arm) {
    const shore = (n) => 2919 + (n - 9360) * 0.05, N0 = this.near(2926, 2), end = N0 + arm * REACH; this.quay(t, shore, N0, end, -1, LOW);
    const inner = (n) => shore(n) - 6.6, a = this.edge(2921, arm) - arm * 2.2;
    t.four([inner(N0) - 1, N0], [shore(N0) - 0.5, N0], [shore(end) - 0.5, end], [inner(end) - 1, end], LOW, 0xcdbfa6, S.STONE); t.upright(inner(a), a, inner(end), end, LOW - 0.4, UP, 1, 0, 0xd9ccb4, S.STONE);
    t.four([2903.3, this.edge(2903.3, arm)], [inner(a), this.edge(2920, arm)], [inner(end), end], [2903.3, end], UP, LAWN, S.GRASS);
    const at = (d) => this.near(2915, 2) + arm * d, tint = arm > 0 ? 0xffffff : 0xf8ead2;
    t.stand('isle_condo', 2918.6, at(arm > 0 ? 34 : 31), UP - 0.45, -H, { k: [1, 1, 0.88], tint }); t.stand('apt_deco', 2918, at(66), UP, -H, { tint: 0xf6e2cc }); t.stand('apt_garden', 2918, at(94), UP, -H, { tint: 0xfaf0dc }); t.stand('man_curve', 2920, at(124), UP, -H, { k: 0.92 }); t.stand('man_med', 2922, at(156), UP, -H, { k: 0.92, tint: 0xf5dcc8 });
    t.stand('ramp_cap', 2914, this.edge(2914, arm) + arm * 0.6, UP - 3.4, arm > 0 ? Math.PI : 0, {});
    for (let d = 16; d < REACH - 8; d += 10) { const n = at(d), e = shore(n), h = hash(d, arm, 2); t.stand(h > 0.35 ? 'coconut' : 'royal', e - 5.6, n, LOW - 0.1, h * 6, { k: 0.85 + h * 0.2, lean: 0.05 }); if (h > 0.45 && d < 130) t.stand('bench', e - 4.4, n + 4, LOW, -H); if (d % 20 === 16) { t.stand('lamp_deco', e - 1.4, n + 5, LOW, H); t.spark(e - 1.4, LOW + 3.4, n + 5, 0xffd9a0, 1.4); t.pool(e - 2.5, LOW + 0.03, n + 5, 5, 0xffc27a, 0.28); } if (d < 130) t.stand(pick(['hedge_low', 'bush_flower', 'croton'], h), e - 6.9, n + 3, UP - 0.1, 0, { k: 0.8 }); }
    [[28, 'bo_yacht'], [64, 'bo_tri'], [104, 'bo_fly'], [132, 'bo_yacht'], [166, 'bo_sport']].forEach(([d, name], i) => { const n = at(d); t.stand('dock_a', shore(n), n, 0, -H, { k: [1.2, 1, 1] }); this.moor(t, name, shore(n), n, -1, 2.8, hash(d, arm, i)); });
  }

  /** The beach side: flats, and yachts in a row with their sterns to the quay. */
  marina(t, arm) {
    const shore = (n) => (n < 9600 ? 3170.3 + (n - 9080) * 0.0167 : 3179 - (n - 9600) * 0.005), N0 = this.near(3178, 2), end = N0 + arm * REACH; this.quay(t, shore, N0, end, 1, LOW);
    const e1 = 3188, a = this.edge(e1, arm) - arm * 2.2; t.four([shore(N0) + 0.5, N0], [e1 + 1, N0], [e1 + 1, end], [shore(end) + 0.5, end], LOW, 0xcdbfa6, S.STONE); t.upright(e1, a, e1, end, LOW - 0.4, UP, -1, 0, 0xd9ccb4, S.STONE);
    const back = 3243, stop = N0 + arm * 112; t.four([e1, this.edge(e1, arm)], [3214, this.edge(3214, arm)], [3214, end], [e1, end], UP, LAWN, S.GRASS);
    const at = (d) => this.near(3200, 2) + arm * d; t.stand('isle_condo', 3191.5, at(arm > 0 ? 36 : 33), UP - 0.45, H, { tint: 0xfdf6ea }); t.stand('isle_condo', 3192.5, at(74), UP - 0.45, H, { k: [1, 1.18, 1], tint: 0xf4e6d6 }); t.stand('apt_deco', 3192, at(106), UP, H, { tint: 0xf4d6c4 }); t.stand('apt_garden', 3192, at(132), UP, H, { tint: 0xe4ece4 });
    // a car park behind them
    const A = (e, d = 0) => [e, this.edge(e, arm) + arm * d]; t.four(A(3214), A(back), A(back, 3), A(3214, 3), UP, LAWN, S.GRASS); t.four(A(3214, 3), A(back, 3), [back, stop], [3214, stop], UP + 0.02, 0x74716b, S.ASPHALT);
    t.stand('monument', 3199, A(3199, 3.2)[1], UP, arm > 0 ? Math.PI : 0); t.pool(3199, UP + 0.05, A(3199, 1.6)[1], 4, 0xffc27a, 0.3);
    for (let i = 0; i < 12; i++) { const e = 3189.6 + i * 2.05, h = hash(i, arm, 21); t.stand(pick(['hedge_low', 'hibiscus', 'croton', 'philodendron', 'agave'], h), e, A(e, arm > 0 ? 9.4 : 6.6)[1], UP - 0.1, h * 6, { k: 0.7 + h * 0.4, tint: pick([0xffffff, 0xe0409a, 0xf08a3a], h * 7 % 1) }); if (i % 3 === 1) t.stand(i % 2 ? 'sabal' : 'fan_palm', e, A(e, arm > 0 ? 7.4 : 5.2)[1], UP - 0.1, h * 5, { k: i % 2 ? 0.6 : 0.42 }); }
    for (const e of [3190.6, 3209]) t.stand('oak', e, A(e, 7.4)[1], UP - 0.1, e, { k: 0.5 });
    for (let i = 0; i < 26; i++) for (const e of [3218, 3233]) { const n = this.edge(e, arm) + arm * (7.5 + i * 2.75); if (Math.abs(n - N0) > 88) continue; t.ground(e - 2.5, e + 2.5, n - 0.06, n + 0.06, UP + 0.035, 0xe8e4da, S.PAINT); if (hash(i, e, arm) > 0.42) t.stand(pick(CARS, hash(i, e, 3)), e, n + arm * 1.37, UP + 0.03, hash(i, e, 5) > 0.5 ? H : -H, { tint: pick(PAINTS, hash(i, e, 7)) }); }
    for (let i = 0; i < 9; i++) t.stand(i % 3 ? 'royal' : 'oak', 3225.5, this.edge(3225, arm) + arm * (5 + i * 11), UP - 0.1, i, { k: i % 3 ? 0.9 : 0.7 });
    t.run('hedge4', 3214.6, this.edge(3215, arm) + arm * 1.7, back, this.edge(back, arm) + arm * 1.7, UP - 0.05, { k: 0.75 });
    for (let d = 18; d < REACH - 8; d += 10) { const n = at(d), e = shore(n), h = hash(d, arm, 12); t.stand(h > 0.3 ? 'royal' : 'coconut', e + 6.2, n, LOW - 0.1, h * 6, { k: 0.85 + h * 0.15 }); if (d % 20 === 18) { t.stand('lamp_deco', e + 2, n + 4, LOW, -H); t.spark(e + 2, LOW + 3.4, n + 4, 0xffd9a0, 1.4); t.pool(e + 3, LOW + 0.03, n + 4, 5, 0xffc27a, 0.28); if (d < 120) t.stand('bench', e + 5, n + 4, LOW, H); } }
    let n = N0 + arm * 13; // the yachts
    const row = ['bo_picnic', 'bo_yacht', 'bo_fly', 'bo_sport', 'bo_tri', 'bo_express', 'bo_yacht', 'bo_cat', 'bo_sport', 'bo_fly', 'bo_tri', 'bo_express', 'bo_sail', 'bo_yacht', 'bo_fly', 'bo_sport', 'bo_picnic'];
    for (let i = 0; i < 17; i++) { const name = row[(i * 5 + (arm > 0 ? 0 : 6)) % row.length], [L, B] = BOATS[name]; n += arm * (B / 2 + 1.5); if (Math.abs(n - N0) > REACH - 6) break; const e = shore(n) - 1.3 - L / 2; t.stand(name, e, n, 0, H + (hash(i, arm) - 0.5) * 0.04, { tint: pick(HULLS, hash(i, arm, 5)) }); t.stand('pontoon', shore(n), n + arm * (B / 2 + 0.75), 0, H); if (L > 14) t.spark(shore(n) - 2.5, 0.25, n, 0x38d8ff, 2.4); n += arm * (B / 2 + 0.4); }
  }

  /** The bridge over the Intracoastal: tenders' towers on piers of their own, the girders of the lifting span, barriers, fenders, marks. */
  bridge(t, road) {
    const mid = 1936, C = (s) => { const p = road.toWorld(s, 0, {}); return [-p.x, p.z]; };
    for (const side of [-1, 1]) {
      t.put('bridge_house', mid - side * 15, side, 5.3, { y: 0 });
      for (const k of [-1, 1]) t.put('bridge_truss', mid + k * 8, side, 0.42, { y: 3.2 }); for (const k of [-1, 1]) t.put('bridge_gate', mid + k * 27, side, 0.95, { y: 3.2, turn: side * H });
      const [e, n] = C(mid); for (const k of [-1, 1]) t.stand('fender', e + k * 15, n - side * 24, 0, H * k);
      for (const [d, k] of [[70, 1], [70, -1], [150, 1], [150, -1]]) { const m = k > 0 ? 'mark_red' : 'mark_green'; t.stand(m, e + k * 17, n - side * d, 0, side > 0 ? 0 : Math.PI); t.spark(e + k * 17, 4.6, n - side * d, k > 0 ? 0xff3a28 : 0x38e07a, 1.6, 0.25); }
      t.stand('manatee', e - 40, n - side * 34, 0, side > 0 ? 0 : Math.PI);
    }
    CANALS.forEach((c, i) => { const n = this.near(c, 2); t.stand('manatee', c + 14 * (i % 2 ? 1 : -1), n + 13 * (i % 2 ? -1 : 1), 0, i % 2 ? 0 : Math.PI); });
  }
}
