// What a plot along A1A can be: a tower with its forecourt, a neon motel, a block of shops with flats behind it, a marina, a piece of
// the Broadwalk, a park ... Each is given a Lot (fl-a1a-lot.js) and dresses it from the kerb to the end of the land.
import { CARS, G, LAWN, PAINT, S, SANDY, TAR, WALK, deep, half, hash, pick, shade } from './fl-a1a-lot.js';

const ROAD = Math.PI, SIDEWAYS = Math.PI / 2;
const PAVE = [0xd9cdb6, 0xcfc4b4, 0xe2d6c2, 0xc9b7a2, 0xd8d2c8], GREEN = [0x64883f, 0x5d8440, 0x6c8c45, 0x587c3a];
const TREES = ['coconut', 'royal', 'sabal', 'coconut', 'date_palm', 'almond'], SHRUBS = ['bush', 'bush_flower', 'hibiscus', 'croton', 'sea_grape', 'philodendron', 'agave', 'fern'];
const ART = ['art_ring', 'art_stones', 'art_ribbon', 'art_bird', 'art_drop'], BOATS = ['runabout', 'sport', 'sail_a', 'yacht_b', 'sport', 'sail_b', 'yacht_a'];

/** The strip beside the kerb: grass with palms and hedges, then a pavement, opened where drives [from, to] cross it. */
function front(L, { drives = [], pave = WALK, drive = TAR, kind = S.ASPHALT, to = 7.8, tree = 'royal', step = 13, hedge = 'hedge_low', green = LAWN } = {}) {
  let s = L.a; const cuts = [...drives, [L.b, L.b]];
  for (const [f, g] of cuts) {
    if (f - s > 0.3) {
      L.floor([['K', 5.3, green, S.GRASS], [5.3, to, pave]], s, f); if (f - s > 6 && hedge) L.hedge(s + 1.2, f - 1.2, 3.25, hedge);
      if (f - s > 5) L.palms(tree, s + 3, f - 3, 4.4, step, 0.95); lamp(L, (s + f) / 2, 6);
    }
    if (g - f > 0.3) { L.floor([['K', to, drive, kind]], f, g); L.apron(f, g, drive, kind); }
    s = g;
  }
}
const lamp = (L, s, out) => L.put('lamp_deco', s, out, { turn: SIDEWAYS });
/** A garden: grass or gravel is laid by whoever calls; this plants it. */
function garden(L, a, b, o0, o1, { step = 7, full = 0.85, trees = TREES, art = null } = {}) {
  if (b - a < 2.5) return; if (art && b - a > 9) L.put(art, (a + b) / 2, o0 + 6);
  L.strew(a, b, o0, o1, step, (s, o, h, q) => { if (h > full) return; if (art && Math.hypot(s - (a + b) / 2, o - o0 - 6) < 5.5) return; if (q < 0.42) L.palm(pick(trees, hash(q, h)), s, o, 0.7 + 0.45 * hash(h, 3)); else L.put(pick(SHRUBS, hash(h, q, 4)), s, o, { k: 0.8 + 0.7 * hash(q, 9), turn: h * 6 }); if (h < 0.3) L.put('bush', s + 2.2, o + 1.4, { k: 0.7 + h, turn: q * 6 }); });
}
/** A pool in the ground with loungers and umbrellas round it, w along the road and l away from it. */
function pool(L, s, out, w, l, deck = 0xe6ddcc) {
  if (!L.fits(s, out, w / 2 + 3, l / 2 + 3, l / 2 + 3)) return false; const y = L.y(s, out);
  L.t.pad(s, L.side, out, w + 7, l + 7, 0.03, deck, S.STONE, { y }); L.t.pad(s, L.side, out, w + 0.8, l + 0.8, 0.05, 0xf4f0e6, S.STONE, { y }); L.t.pad(s, L.side, out, w, l, 0.07, 0x3fb6c6, S.POOL, { y });
  for (const k of [-1, 1]) for (let q = -w / 2 + 1; q < w / 2; q += 2.3) if (hash(s + q, k) < 0.75) L.put('lounger', s + q, out + k * (l / 2 + 2), { turn: k > 0 ? 0 : ROAD, tint: pick([0xffffff, 0xf4d35e, 0x3fb0ae, 0xf47a5a], hash(s)) });
  for (const k of [-1, 1]) L.put('umbrella', s + k * (w / 2 + 1.7), out + k * l * 0.2, { tint: pick([0xf4efe2, 0xe8574a, 0x2f8fa0, 0xf4c62a], hash(s, 5)) });
  L.dot(s, out, 0.4, 0x50e0ff, 3.2); return true;
}
/** Things in a row, side by side, their fronts `out` from the kerb. Returns [name, station, half width] of each that found room. */
function pack(L, names, a, b, out, o = {}) {
  const W = names.map((n) => half(n) * 2 * (o.k || 1)), sum = W.reduce((p, q) => p + q, 0), gap = (b - a - sum) / names.length, res = []; let s = a + gap / 2;
  names.forEach((n, i) => { const at = s + W[i] / 2, p = gap > -0.6 && L.put(n, at, out + (o.jog ? (hash(at, i) - 0.5) * o.jog : 0), { tint: o.tints ? pick(o.tints, hash(at, out)) : 0xffffff, ...o.with }); if (p) res.push([n, at, W[i] / 2, p]); s += W[i] + gap; });
  return res;
}
const WASH = [0xffffff, 0xfff0dc, 0xf6e2d0, 0xe6f0ea, 0xfbe6e0, 0xeef0f6, 0xfff6d8];
const STREETLIFE = ['bin', 'newsbox', 'bench', 'planter', 'bike', 'scooter', 'mailbox', 'planter', 'bench'];
/** Bits and pieces along a pavement. */
function litter(L, a, b, out, step = 6) { for (let s = a + 2; s < b - 1; s += step) { const h = hash(s, out); if (h < 0.7) { const n = pick(STREETLIFE, hash(h, s)); const p = L.put(n, s + h * 2, out, { turn: n === 'bike' || n === 'scooter' ? SIDEWAYS : 0 }); if (p && n === 'bench' && h < 0.18) L.sitter(p, 0.3, 0, 0); } } }
/** The service lane at the back, half way to the other road. */
function alley(L, a, b, w = 6.5) {
  L.floor([[['E', -w], 'E', 0x6a6662, S.ASPHALT, 0.01]], a, b);
  for (let s = a + 6; s < b - 3; s += 11) { const h = hash(s, 77), o = L.D(s) - w - 0.9; if (h < 0.3) L.put('dumpster', s, o, { tint: h < 0.15 ? 0x4a7a5a : 0x3a5a7a }); else if (h < 0.45) L.put('transformer', s, o); else if (h < 0.6) L.car(s, L.D(s) - w + 1.2, SIDEWAYS); else L.palm('sabal', s, o, 0.8); }
}
/** Boats lying along the sea wall on short docks. */
function docks(L, a, b, step = 26) {
  for (let s = a + step / 2; s < b - 6; s += step) {
    const D = L.D(s), h = hash(s, 41), i = Math.round(s / 10); if (!L.e.wet[i]) continue;
    L.sea('dock', s, D + 0.2, { y: G - 1.25, turn: ROAD, k: [0.8, 1, 0.7 + 0.2 * h] }, -7);
    const n = pick(BOATS, h); L.sea(n, s + 5.2, D + 11, { turn: h < 0.5 ? 0 : ROAD, tint: 0xffffff }, 1); if (hash(s, 42) < 0.6) L.sea(pick(BOATS.slice(0, 5), hash(s, 43)), s - 5, D + 9, { turn: ROAD }, 1);
  }
}
/** Glass bulbs on a cable from post to post (fairy.js), n spans from a to b, h metres up. */
function strings(L, a, b, out, n, h, kind = 'warm') {
  const { fairy } = L.kit.x; if (!fairy) return; let q = null;
  for (let i = 0; i <= n; i++) { const s = a + ((b - a) * i) / n, p = L.t.spot(s, L.side, out, {}), y = L.y(s, out); fairy.post(L.t.slot, p.x, y, p.z, h, 0x4a3a2c, p.h); if (q) fairy.string(L.t.slot, q.x, q.y + h - 0.04, q.z, p.x, y + h - 0.04, p.z, 0.55, kind, y + 0.04); q = { x: p.x, y, z: p.z }; }
}
function lights(L, a, b, out, step, dy, cols, size = 0.5) { for (let s = a, i = 0; s < b; s += step, i++) L.dot(s, out, dy, cols[i % cols.length], size); }
const seaView = (L, rows = 3, step = 8.5, k = 0.72) => { // umbrellas and loungers on the sand, never quite in line
  for (let s = L.a + 12; s < L.b; s += 34) { const h = hash(s, 21); if (h < 0.55) L.sea(pick(['sail_a', 'hobie', 'sail_b', 'runabout', 'hobie'], h / 0.55), s, L.D(s) + 30 + hash(s, 22) * 85, { turn: hash(s, 23) * 6, lean: 0, roll: 0.05 }, 12); } // sails close in
  for (let r = 0; r < rows; r++) for (let s = L.a + 3; s < L.b - 2; s += step) { const o = L.D(s) - 26 - r * 9.5 + hash(s, r) * 3; if (o < L.B(s) + 3 || hash(r, s) > k) continue; const tint = pick([0xf47a5a, 0x3fa8c8, 0xf4d35e, 0xffffff, 0x3fae7a, 0xe86a9a], hash(Math.floor(s / 34), r)); L.sand('beach_set', s + hash(s, 2) * 3, o, { turn: ROAD + (hash(s, r, 4) - 0.5) * 0.7, tint }); }
};

export const LOTS = {
  /** An ocean-front tower: gates, a fountain, a drive under the canopy, gardens at its sides, a pool terrace and the beach behind it. */
  tower(L, o) {
    const { m } = L, two = o.two ? 33 : 0, c = o.pave ?? pick(PAVE, hash(m, 1)), P = 30, kx = o.px || 1, e = 14 + two;
    front(L, { drives: [[m - e - 7, m - e], [m + e, m + e + 7]], drive: shade(c, 0.72), kind: S.BRICK, tree: o.tree || 'royal', step: 9, hedge: 'hedge' });
    const hb = (s) => Math.min(100, L.B(s) - 3); for (const k of [-1, 1]) { const s = m + k * (e + 3.5); L.floor([[7.8, 14.2, shade(c, 0.72), S.BRICK, 0.02]], s - 3.5, s + 3.5); for (const d of [-4.3, 4.3]) for (const q of [8.6, 10.6, 12.6]) L.put('bollard', s + d, q); } for (let s = m - e + 2; s < m + e - 1; s += 3.1) if (Math.abs(s - m) > 5.5) L.put('flowerbed', s, 9.4, { k: 1.4, tint: pick([0xffffff, 0xff9ab0, 0xffe08a], hash(m)) });
    L.floor([[7.8, 26, c, S.STONE], [26, 78, shade(c, 0.96), S.STONE], [78, 100, 0xe6dcc8, S.STONE], [100, 'B', pick(GREEN, hash(m, 2)), S.GRASS]]);
    L.t.strip(L.a, L.b, L.side, 14.2, 21.6, 0.045, shade(c, 0.72), S.BRICK, { step: 20 });
    for (const q of two ? [-two, two] : [0]) {
      L.put(o.pod, m + q, P, { k: [kx, 1, 1], tint: o.ptint ?? 0xffffff }); L.put(o.t, m + q, P + 23, { turn: o.turn || 0, tint: o.tint ?? 0xffffff, k: [1, q > 0 ? 0.94 : 1, 1] }); L.put('terrace', m + q, P + 49, {});
    }
    if (o.f) L.put(o.f, m, 12.6, { k: 0.92 }); L.put('gate_wall', m, 6.6); L.palms('royal', m - e - 9 - 14, m - e - 9, 10.6, 7, 1.05); L.palms('royal', m + e + 9, m + e + 9 + 14, 10.6, 7, 1.05);
    for (let k = -1; k < 3; k++) if (hash(m, k) < 0.75) L.car(m - 12 + k * 7.5 + (k > 0 ? 9 : 0), 23.2, SIDEWAYS);
    const u = 25 * kx + two + 1.5; // the gardens beside it
    for (const k of [-1, 1]) {
      const a = k < 0 ? L.a : m + u, b = k < 0 ? m - u : L.b, w = b - a, q = (a + b) / 2, h = hash(m, k); if (w < 3) continue;
      L.floor([[26, 78, pick(GREEN, h), S.GRASS, 0.03]], a, b); L.hedge(a + 0.5, b - 0.5, 26.6); if (w > 20 && h < 0.4) { L.put('tennis', q, 56, { k: Math.min(1, w / 21) }); garden(L, a, b, 27, 36); } else if (w > 12 && h < 0.7) { pool(L, q, 60, Math.min(13, w - 9), 7); garden(L, a, b, 27, 53, { art: pick(ART, hash(h, m)) }); } else garden(L, a, b, 28, 76, { art: pick(ART, hash(h, m)) });
      L.across(k < 0 ? L.a + 0.4 : L.b - 0.4, 28, 74);
    }
    garden(L, L.a, L.b, 101, L.B() - 1, { step: 8, trees: ['coconut', 'coconut', 'sea_grape'] }); L.palms('coconut', L.a + 4, L.b - 4, Math.max(80, hb(m) - 1), 11); lights(L, L.a + 5, L.b, Math.min(99, L.B() - 2), 12, 0.7, [0xffd9a0]); seaView(L); for (let s = L.a + 6; s < L.b; s += 16) L.sand('cabana', s, L.B(s) + 5 + hash(s) * 2, { turn: ROAD, tint: 0xffffff });
    if (o.guard) L.sand(o.guard, m + 30, L.D(m) - 44, { turn: ROAD });
  },

  /** A low motel of 1955 with its sign, its statue and its cars. */
  motel(L, o) {
    const { m } = L, d1 = m - 21, d2 = m + 13, y = 0x6e6a66; front(L, { drives: [[d1, d1 + 7], [d2, d2 + 7]], tree: 'coconut', step: 10, hedge: 'hedge_low', green: 0x6c8c45 });
    L.floor([[7.8, 26, y, S.ASPHALT], [26, 48, WALK], [48, Math.min(92, L.D() - 7), 0x6c8c45, S.GRASS]]); if (L.e.wet[Math.round(m / 10)]) L.floor([[92, 'B', LAWN, S.GRASS]]);
    L.put(o.m, m, 28, { tint: o.tint ?? 0xffffff }); L.put(o.sign, m - 4, 6.4, { k: 1.1 }); if (o.st) { L.put(o.st, m - 1 + (o.dx || 9), 11, { k: o.k || 1.25, turn: 0.5 }); if (o.herd) { L.put(o.st, m + 14, 12.5, { k: 1.0, turn: -0.4 }); L.put(o.st, m + 3, 9.6, { k: 0.8, turn: 0.9 }); } }
    L.t.pad(m - 1 + (o.dx || 9), L.side, 11, 12, 6, 0.04, 0x6c8c45, S.GRASS, { y: L.y(m, 11) }); L.bays(m - 21, m + 21, 22.6, 0.62, 2.8);
    pool(L, m - 4, 60, 15, 8, 0xf0d8c0); L.put('tiki', m + 19, 72, { k: 0.8, turn: 0.2 }); for (const [s, q] of [[-22, 56], [-18, 66], [12, 54], [22, 58], [8, 70], [-8, 72], [-24, 76], [0, 80], [16, 84]]) L.palm(q % 4 ? 'coconut' : 'sabal', m + s, q, 0.95);
    garden(L, L.a, L.a + 5, 30, 88); garden(L, L.b - 5, L.b, 30, 88); lights(L, m - 20, m + 21, 48.4, 2.6, 3.1, [0xff5a8a, 0xffe06a, 0x5ad8ff, 0x8aff8a], 0.45); this.end(L);
  },
  /** How the back of a plot ends: the lane between the two roads, the beach, or the sea wall. */
  end(L) { if (!L.e.wet[Math.round(L.m / 10)]) alley(L, L.a, L.b); else if (L.kind === 'sea') { seaView(L); for (let s = L.a + 5; s < L.b; s += 9) if (hash(s, 8) < 0.7) L.sand('sea_grape', s, L.B(s) + 2, { k: 1 + hash(s) }); } else this.shore(L); },
  shore(L, dock = true) { L.quay(); if (dock) docks(L, L.a, L.b); L.palms(['coconut', 'coconut', 'royal'], L.a + 5, L.b - 5, L.D() - 3.4, 12, 0.95); lights(L, L.a + 4, L.b, L.D() - 1.4, 14, 0.8, [0xffd9a0]); },

  /** A block between two side streets: shops on the pavement, or behind their cars; a yard; flats behind. */
  block(L, o) {
    const { a, b, m, w } = L, set = o.set ?? 8.6, D = L.D(), at2 = o.at2 ?? (set > 15 ? 66 : 54), tar = [0x6b6763, 0x726d68, 0x625f5d][Math.floor(hash(m) * 3)], c = o.pave ?? pick(PAVE, hash(m, 3));
    if (set > 15) { front(L, { drives: [[a + 9, a + 16], [b - 16, b - 9]], tree: o.tree || 'sabal', step: 11 }); L.floor([[7.8, set - 1.5, tar, S.ASPHALT], [set - 1.5, set + 17, c]]); L.bays(a + 3, b - 3, 11.4, 0.6); L.bays(a + 3, b - 3, set - 4.6, 0.78); }
    else { L.floor([['K', set + 0.4, c, o.brick ? S.BRICK : S.CONCRETE]]); L.palms(o.tree || 'coconut', a + 5, b - 5, 3.9, 12, 0.92); litter(L, a, b, 3.5); for (let s = a + 11; s < b; s += 24) lamp(L, s, 3.6); }
    const F = pack(L, o.front, a, b, set, { tints: o.wash === false ? null : WASH, jog: 0 }), S1 = set + 16;
    L.floor([[set + 0.4, S1, set > 15 ? c : shade(c, 0.92)], [S1, at2 - 2, tar, S.ASPHALT], [at2 - 2, ['E', -6.5], pick(GREEN, hash(m, 5)), S.GRASS]]);
    let s = a; for (const [n, q, h] of [...F, ['', b, 0]]) { const g = q - h; if (g - s > 2.4) { garden(L, s + 0.3, g - 0.3, set + 1.2, set + 14, { step: 4.4, trees: ['sabal', 'coconut', 'banana'] }); L.put('hedge', (s + g) / 2, set + 0.7, { k: [(g - s) / 2.1, 1, 1] }); } if (/^cafe|^deli|^inn_e/.test(n) && set < 15) for (let k = -1; k < 2; k++) if (hash(q, k) < 0.7) { const p = L.put('cafe_set', q + k * 3.1, set - 2, { turn: hash(q, k, 2) }); if (p && k && hash(q, 9) < 0.5) L.sitter(p, 0.75, 0, 0, -SIDEWAYS); L.put('umbrella', q + k * 3.1 + 0.2, set - 2.1, { tint: pick([0xf47a5a, 0x3fb0ae, 0xf4efe2, 0xf4c62a], hash(q)) }); } s = q + h; }
    L.bays(a + 4, b - 4, S1 + 3.2, 0.55); if (at2 - S1 > 17) L.bays(a + 4, b - 4, at2 - 5, 0.6);
    const R = pack(L, o.back, a, b, at2, { tints: WASH, jog: 5 }); s = a; for (const [, q, h] of [...R, ['', b, 0]]) { const g = q - h; if (g - s > 3) garden(L, s, g, at2, Math.min(at2 + 22, D - 7), { step: 5.5 }); s = q + h; }
    const o3 = at2 + 3 + Math.max(16, ...R.map(([n]) => deep(n))); if (D - o3 > 30) pack(L, o.third || ['flats_b', 'flats_c', 'flats_a'], a, b, o3 + 10, { tints: WASH, jog: 4 }); else if (D - o3 > 15) { pool(L, m - w * 0.2, o3 + 4.5, 11, 5); garden(L, m, b, o3, D - 7, { step: 5.5 }); }
    this.end(L);
  },

  /** A side street from the road to the back lane (and on to the other road). */
  street(L, o) {
    const { a, b, m } = L; L.apron(a + 3, b - 3); L.floor([['K', 'E', WALK]], a, a + 3); L.floor([['K', 'E', TAR, S.ASPHALT, -0.02]], a + 3, b - 3); L.floor([['K', 'E', WALK]], b - 3, b); const D = L.D(); L.line(m, 4.6, b - a - 7, 0.4); for (let q = 9; q < D - 3; q += 7) L.line(m, q, 0.13, 3, 0xe8c84a);
    for (let q = 12; q < D - 8; q += 15) { L.palm(o.tree || 'coconut', a + 1, q, 0.9); L.palm(o.tree || 'coconut', b - 1, q + 6, 0.9); lamp(L, a + 2.3, q + 7); if (hash(m, q) < 0.7) L.car(a + 4.1, q + 3); if (hash(q, m) < 0.6) L.car(b - 4.1, q + 8); }
    if (o.bulbs) for (let q = 11; q < Math.min(D - 10, 56); q += 11) { // coloured bulbs from side to side
      const A = L.put('globe_lamp', a + 2.3, q), B = L.put('globe_lamp', b - 2.3, q + 4); if (!A || !B) continue; const p = { x: A.x, y: A.y + 4.1, z: A.z }, r = { x: B.x, y: B.y + 4.1, z: B.z }; L.t.wire(p, r, 0.7);
      for (let k = 1; k < 9; k++) { const u = k / 9; L.t.glint(p.x + (r.x - p.x) * u, p.y + (r.y - p.y) * u - 2.8 * u * (1 - u) - 0.1, p.z + (r.z - p.z) * u, [0xff6a8a, 0xffe06a, 0x5ad8ff, 0x8aff8a][k % 4], 0.42); }
    }
    L.put('hydrant', a + 2.2, 4); L.put('mailbox', b - 1.6, 4.4); if (o.stop) L.put('bus_shelter', b + 0.5, 4.5);
    if (L.e.wet[Math.round(m / 10)] && L.kind !== 'sea') { L.quay(); L.put('bench', m, D - 2.4, { turn: ROAD }); for (const k of [-3, 3]) L.put('bollard', m + k, D - 4); }
  },

  /** Red brick by the sand: the Broadwalk. */
  walk(L, o) {
    const { a, b, m } = L, W = o.what || '', wide = 13.2; L.floor([['K', 8.6, 0xa87560, S.BRICK], [8.6, 9.1, 0xe8dcc6, S.STONE], [9.1, 12.4, 0x4f8f86, S.CONCRETE], [12.4, wide, 0xe8dcc6, S.STONE]]); for (let s = a + 4; s < b; s += 9) L.line(s, 10.75, 3, 0.12, 0xf4efe2, 0.03);
    for (let s = a; s < b - 4; s += 21) { const e = Math.min(b, s + 17.5); if (!/resort|band/.test(W)) L.wall(s, e, wide, 0.55, 0.42, 0xf0e4cc, S.STONE); }
    for (let s = a + 6; s < b; s += 18) L.put('globe_lamp', s, 7.9); for (let s = a + 12; s < b; s += 12) { L.palm('coconut', s, 15.4 + hash(s) * 2.5, 0.92 + hash(s, 5) * 0.35); if (hash(s, 4) < 0.55) { const p = L.put('bench', s + 3, 7.6, { turn: ROAD }); if (p && hash(s, 6) < 0.6) L.sitter(p, hash(s) - 0.5, 0, 0); } if (hash(s, 7) < 0.4) L.put('bike', s - 3, 11.6, { turn: SIDEWAYS }); L.put(hash(s, 8) < 0.5 ? 'sea_grape' : 'agave', s + 6, 16 + hash(s, 3) * 3, { k: 0.9, y: G - 0.3 }); }
    if (/cafe/.test(W)) { L.floor([[wide, 30, 0xc9a878, S.DECK, 0.02]], m - 14, m + 14); L.put(W, m, 17.4); for (let k = -4; k < 5; k++) if (Math.abs(k) > 2 || W === 'cafe_b') { const p = L.put('cafe_set', m + k * 3, 16 + (k & 1), { turn: hash(k, m) * 3 }); if (p && hash(k, m) < 0.5) L.sitter(p, 0.75, 0, 0, -SIDEWAYS); L.put('umbrella', m + k * 3 + 0.3, 16.1 + (k & 1), { tint: pick([0xf47a5a, 0x3fb0ae, 0xf4c62a], hash(m)) }); } strings(L, m - 13.5, m + 13.5, 14.4, 4, 3.6); strings(L, m - 13.5, m + 13.5, 29.2, 4, 3.6); }
    if (W === 'cone') { L.floor([[wide, 23, 0xe8dcc6, S.STONE, 0.02]], m - 6, m + 6); L.put('cone_stand', m, 16.4); L.put('cafe_set', m - 5, 15.4); L.put('rental', m + 15, 17); L.sand('boards', m + 23, 20); }
    if (W === 'volley') for (let k = -1; k < 2; k++) { L.sand('volley', m + k * 18, 34, { turn: SIDEWAYS * 0 }); L.sand('volley', m + k * 18 + 8, 54); }
    if (W === 'band') { L.floor([[wide, 52, 0xc56a4c, S.BRICK, 0.02]], m - 19, m + 19); L.put('bandshell', m, 40); for (const k of [-1, 1]) { L.palms('royal', m + k * 16, m + k * 16.1, 20, 8); L.palms('royal', m + k * 16, m + k * 16.1, 32, 8); lights(L, m + k * 17, m + k * 17 + 0.1, 25, 1, 4.6, [0xffd080], 0.8); } for (let k = -6; k < 7; k++) L.dot(m + k * 1.5, 26, 5 - Math.cos(k / 4) * 1.2, pick([0xff6a8a, 0xffe06a, 0x5ad8ff], hash(k)), 0.45); }
    if (W === 'play') { L.floor([[wide, 48, 0xe0cda4, S.SAND, 0.02]], m - 18, m + 18); L.put('play', m - 6, 24); L.put('hoops', m + 6, 39, { turn: 0 }); L.put('shower', m + 13, 17); L.sand('gym', m + 14, 27); }
    if (W === 'surf') { L.floor([[wide, 46, 0xd9cdb6, S.STONE, 0.02]], m - 20, m + 20); L.put('surf', m - 3, 19, {}); L.put('tiki', m + 20, 26, { k: 0.75 }); L.sand('boards', m - 22, 20); L.sand('boards', m - 26, 21); }
    if (/cafe|cone|^$|volley/.test(W)) { L.sand(hash(m) < 0.5 ? 'tower_a' : 'tower_b', m + 9, L.D(m) - 36, { turn: ROAD }); L.sand('hobie', m - 16, L.D() - 24, { turn: 0.7 }); L.sand('hobie', m - 12, L.D() - 23, { turn: 0.9, tint: 0xf4c62a }); }
    seaView(L, 4, 7.5, 0.78); L.strew(a, b, 17, L.D() - 50, 9, (s, o1, h, q) => { if (/volley|play|band|surf/.test(W) && Math.abs(s - m) < 30 && o1 < 62) return; if (q < 0.17) { if (o1 > 22) L.sand('coconut', s, o1, { k: 0.9 + h * 0.3, turn: h * 6 }); } else if (o1 < 22) return; else if (q < 0.4) L.sand('beach_set', s, o1, { turn: ROAD, tint: pick([0xe86a9a, 0x3fa8c8, 0xf4d35e], h) }); else if (q < 0.54) L.sand('towel', s, o1, { turn: h * 6, tint: pick([0xf47a5a, 0x3fa8c8, 0xf4d35e], h) }); else if (q < 0.6) L.sand('person_i', s, o1, { turn: h * 6 }); else if (q < 0.66) L.sand('cabana', s, o1, { turn: ROAD }); else if (q < 0.7) L.sand('boards', s, o1, { turn: h }); });
    for (let s = a + 2; s < b; s += 5) if (hash(s, 11) < 0.6) L.sand(hash(s, 12) < 0.6 ? 'sea_oats' : 'grass_tuft', s, 14.4 + hash(s, 13) * 2, { k: 1.2 });
  },
  /** The big beach resort: a glass front, a drive, pools behind. */
  resort(L, o) {
    const { m } = L; front(L, { drives: [[m - 30, m - 22], [m + 22, m + 30]], drive: 0xa8876c, kind: S.BRICK, step: 8, hedge: 'hedge' }); L.floor([[7.8, 58, 0xdccfb8, S.STONE], [58, 'B', LAWN, S.GRASS]]); L.t.strip(L.a, L.b, L.side, 12.4, 18.5, 0.045, 0xa8876c, S.BRICK, { step: 20 });
    L.put(o.m || 'resort_g', m, 27, { tint: o.tint ?? 0xffffff }); L.put('fount_a', m, 10, { k: 0.75 }); for (const k of [-1, 1]) { L.palms('royal', m + k * 48, m + k * 12, 9.6, 7); L.palms('royal', m + k * 51, m + k * 51.1, 34, 7); } for (let k = -3; k < 4; k++) if (hash(k, m) < 0.65 && k) L.car(m + k * 9, 19.8, SIDEWAYS);
    garden(L, L.a, m - 47, 22, 54, {}); garden(L, m + 47, L.b, 22, 54, {}); for (const k of [-29, 29]) L.sand('pooldeck_a', m + k, 64, { y: G - 0.24, k: [0.92, 1, 0.8] }); seaView(L); L.sand('tower_b', m, L.D() - 34, { turn: ROAD });
  },

  /** A park on the ocean: dunes and sea grapes, shelters, a car park under the trees, kites. */
  park(L, o) {
    const { a, b, m } = L, D = L.D(), B = L.B(), h = hash(m, 1), car = o.cars !== false && L.w > 40; front(L, { drives: car ? [[m - 4, m + 4]] : [], tree: 'sabal', step: 15, hedge: h < 0.5 ? 'hedge_low' : null, green: 0x7a9048 });
    const p1 = car ? 27 : 7.8; if (car) { L.floor([[7.8, p1, TAR, S.ASPHALT]]); L.bays(a + 4, b - 4, 11.3, 0.7); L.bays(a + 4, b - 4, 23.6, 0.55); }
    const lawn = B > 110 ? B - 26 : Math.min(B, 74); L.floor([[p1, Math.max(p1 + 4, lawn), 0x7a9048, S.GRASS], [lawn, 'B', SANDY, S.SAND]]); const near = lawn - 2;
    if (o.play) { L.put('play', m - 14, p1 + 12); if (!o.ball) L.put('hoops', m + 14, p1 + 12); } else for (const k of [-0.28, 0.24]) { const s = m + L.w * k; L.put('pavilion', s, p1 + 9 + 6 * hash(s), { turn: hash(s) }); }
    if (o.trucks) { L.put('truck_a', m - 11, 30, { turn: SIDEWAYS }); L.put('truck_b', m + 11, 30, { turn: SIDEWAYS }); for (let k = -3; k < 4; k++) { const p = L.put('cafe_set', m + k * 3, 35, { turn: k }); if (p && k & 1) L.sitter(p, 0.75, 0, 0, -SIDEWAYS); } strings(L, m - 14, m + 14, 33.2, 4, 4.4, 'party'); strings(L, m - 14, m + 14, 37.4, 4, 4.4, 'warm'); }
    if (o.ball) { L.put('beachball', m + 16, 44); L.t.pad(m + 16, L.side, 44, 22, 22, 0.03, 0xe8dcc6, S.STONE, { y: L.y(m, 44) }); }
    L.strew(a, b, p1 + 1, near, near > 90 ? 9 : car ? 8 : 7, (s, q, u, v) => { if (o.ball && Math.hypot(s - m - 16, q - 44) < 13) return; if (u > 0.82 || ((o.play || o.trucks) && Math.abs(s - m) < 26 && q < p1 + 21)) return; if (v < 0.24) L.palm('sabal', s, q, 0.95); else if (v < 0.42) L.put('sea_grape', s, q, { k: 1.3 + u, turn: u * 6 }); else if (v < 0.52) L.palm('coconut', s, q); else if (v < 0.6) L.put('almond', s, q, { k: 0.75 + u * 0.3 }); else L.put(v < 0.8 ? 'bush' : 'grass_tuft', s, q, { k: 1 + u, turn: v * 6 }); });
    for (let s = a + 13; s < b - 8; s += 25) { if (Math.abs(s - m) < 5) continue; L.sand('dune', s, B + 6, { k: [1.02, 1.1, 1] }); L.sand('dune', s + 9, B + 14, { turn: 0.25, k: [1, 0.8, 0.9] }); for (let k = 0; k < 7; k++) L.sand('sea_oats', s - 10 + k * 3.2, B + 5 + hash(s, k) * 5, { k: 1.1 + hash(k, s) * 0.5, y: G + 0.75 * Math.sin((k + 0.5) / 7 * 3.14) }); L.sand('sea_grape', s + 12, B + 1, { k: 1.5 }); }
    for (let q = near - 8; q < B + 24; q += 10) L.sand('boardwalk', m, q, { y: G - 0.25 }) || L.put('boardwalk', m, q, { y: G - 0.25 }); seaView(L, 3, 11, 0.55); if (D > 90) L.sand(h < 0.5 ? 'tower_b' : 'tower_a', m + 14, D - 38, { turn: ROAD });
    lights(L, a + 6, b, p1 + 2, 16, 3.4, [0xffd9a0], 0.7);
  },
  /** The fishing pier with its restaurant. */
  pier(L, o) {
    const { m } = L, D = L.D(), n0 = 62; LOTS.park(L, { ...o, cars: true }); L.put('pier_gate', m, 29); L.t.strip(m - 4, m + 4, L.side, 26, Math.min(L.B() + 2, 80), 0.06, 0xb8a07a, S.DECK); const y = G + 0.9, top = Math.ceil((D + 105 - n0) / 20);
    for (let k = 0; k < top; k++) L.t.put('pier_deck', m, L.side, n0 + k * 20, { y, turn: ROAD }); const p = L.t.put('pier_house', m, L.side, n0 + 5 * 20 - 4, { y: y + 0.03 }); L.t.put('pier_deck', m, L.side, n0 + top * 20 + 3, { y, k: [3.2, 1, 0.3], turn: ROAD });
    for (let k = -1; k < 2; k++) for (const q of [n0 + top * 20 + 6]) L.t.put('person_g', m + k * 5, L.side, q, { y: y + 0.02, turn: ROAD, tint: pick(PAINT, hash(k)) }); L.wall(m - 3, m + 3, n0 - 1.2, 0.9, 1.5, 0xb8a07a, S.DECK); if (p) for (let k = -5; k < 6; k++) L.dot(m + k * 2, n0 + 95, 5.2, 0xffd080, 0.5);
  },

  /** The shopping court of Bal Harbour: stone arcades behind royal palms, pools and lanterns. */
  court(L, o) {
    const { a, b, m } = L, c = 0xddd2bc, N = o.row; front(L, { drives: (o.drives || []).map((d) => [a + d, a + d + 7]), drive: c, kind: S.STONE, pave: 0xe2d8c4, tree: 'royal', step: 7.5, hedge: 'hedge' }); L.floor([[7.8, 'E', c, S.STONE]]);
    const F = pack(L, N, a, b, 17, { with: { tint: 0xffffff } }); L.palms('royal', a + 4, b - 4, 11.5, 8, 1.02); for (let s = a + 6; s < b; s += 9) { L.put('flowerbed', s, 11.5, { tint: 0xffffff, k: 1.3 }); if (hash(s, 1) < 0.4) L.put('planter', s + 3, 14.6, { k: 1.2 }); } for (let s = a + 10; s < b; s += 19) lamp(L, s, 13.4);
    if (o.f) { const q = a + o.f; L.put('fount_a', q, 24); L.put(o.art || 'art_drop', q, 40); for (const k of [-1, 1]) { L.palms('royal', q + k * 9, q + k * 9.1, 22, 7); L.palms('royal', q + k * 9, q + k * 9.1, 32, 7); L.put('bench', q + k * 6.5, 29, { turn: -k * SIDEWAYS }); } for (let k = -3; k < 4; k++) L.put('flowerbed', q + k * 2.2, 15, { k: 1.1 }); }
    const D = L.D(); L.strew(a, b, 36, D - 1, 8, (s, q, h, v) => { if (o.f && Math.abs(s - a - o.f) < 14 || F.some(([n, at, w]) => Math.abs(at - s) < w + 1 && q < (n === 'bh_store' ? 54 : 34))) return; if (v < 0.5) L.palm(v < 0.25 ? 'royal' : 'coconut', s, q); else if (h < 0.6) L.put('bush_flower', s, q, { k: 1.2 }); else L.car(s, q, 0); });
    for (let s = a + 3; s < b; s += 5.5) if (hash(s, 3) < 0.5) L.car(s, 9.4 + 0, SIDEWAYS); lights(L, a + 2, b, 16.2, 3.6, 5.6, [0xffd9a0], 0.45);
  },

  /** Under and beside a flyover: paving, palms in light, sculptures, white ribs that lean over the road. */
  under(L, o) {
    const { a, b, m } = L, c = 0xcfc6b8, D = L.D(); L.floor([['K', 16, c, S.CONCRETE], [16, ['E', -4], LAWN, S.GRASS], [['E', -4], 'E', 0xb87860, S.BRICK]]); if (!L.deck(m)) L.floor([['K', 2.8, c]]);
    for (let s = a + 4; s < b; s += 8) { if (L.deck(s)) { if (hash(s, 1) < 0.55 && L.road.elev(s) > 6.4) L.car(s, -3.6, 0); L.dot(s, -2.6, 2.9, 0x50d0ff, 1.6); } }
    L.strew(a, b, 2, Math.min(D - 1, 90), 7, (s, q, h, v) => { if (h > 0.8) return; if (v < 0.3) L.palm(pick(['royal', 'coconut', 'sabal'], h), s, q, 0.95); else if (v < 0.36) L.put(pick(ART, h), s, q, { turn: h * 6 }); else if (v < 0.5) L.put('bush_flower', s, q, { k: 1.4 }); else if (v < 0.62) L.put('agave', s, q, { k: 1.3 }); else if (v < 0.7) { const p = L.put('bench', s, q, { turn: h * 6 }); if (p && h < 0.2) L.sitter(p, 0, 0, 0); } else if (v < 0.78) lamp(L, s, q); else L.put('grass_tuft', s, q, { k: 1.6 }); });
    if (o.trees !== false) for (let s = a + 10; s < b; s += 21) if (D > 34) L.put(hash(s) < 0.5 ? 'poinciana' : 'oak', s, 26 + hash(s, 2) * (Math.min(D, 60) - 34), { k: 0.8 });
  },
  /** The ribs beside the lower road where the two cross. */
  ribs(L, o) {
    const { a, b } = L, D = L.D(); L.floor([['K', 9, 0xd8cdbc, S.STONE], [9, 'E', LAWN, S.GRASS]]); for (let s = a + 6; s < b; s += 13) if (L.put('rib', s, 7.4)) { L.dot(s, 5, 1.2, 0xff80a8, 1.4); L.put('agave', s + 6.5, 5, { k: 1.4 }); L.put('bush_flower', s + 6.5, 7.5, { k: 1.4 }); }
    L.strew(a, b, 11, Math.min(D, 86), 7.5, (s, q, h, v) => { if (h > 0.85) return; if (v < 0.4) L.palm(pick(['royal', 'coconut', 'royal', 'date_palm'], h), s, q); else if (v < 0.47) L.put(pick(ART, h), s, q, { turn: h * 6 }); else L.put(pick(SHRUBS, hash(h, v)), s, q, { k: 1.2, turn: h * 6 }); }); if (L.e.wet[Math.round(L.m / 10)] && L.kind !== 'sea') this.shore(L, false);
  },

  /** Condominiums with a lobby at the street, on the ocean or the bay. */
  condo(L, o) {
    const { m, a, b } = L, D = L.D(), c = o.pave ?? pick(PAVE, hash(m, 4)), P = o.P ?? 26, kz = o.kz ?? 1; front(L, { drives: [[m - 21, m - 14], [m + 14, m + 21]], drive: shade(c, 0.74), kind: S.BRICK, tree: o.tree || 'date_palm', step: 10, hedge: 'hedge' });
    const back = P + 46 * kz; L.floor([[7.8, P + 8, c, S.STONE], [P + 8, Math.min(back + 4, D), shade(c, 0.95), S.STONE], [Math.min(back + 4, D), 'E', pick(GREEN, hash(m)), S.GRASS]]);
    if (o.pod) { L.put(o.pod, m, P, { k: [1, 1, kz], tint: o.ptint ?? 0xffffff }); L.put(o.t, m, P + 23 * kz, { tint: o.tint ?? 0xffffff, turn: o.turn || 0 }); } else L.put(o.t, m, P + 14, { tint: o.tint ?? 0xffffff, turn: o.turn || 0 });
    L.t.strip(a, b, L.side, 13, 18.4, 0.045, shade(c, 0.74), S.BRICK, { step: 20 }); for (const k of [-1, 1]) L.floor([[7.8, 13, shade(c, 0.74), S.BRICK, 0.02]], m + k * 17.5 - 3.5, m + k * 17.5 + 3.5); L.put(o.f || 'fount_b', m, 11.5, { k: 0.85 }); if (P > 19) L.put('gate_wall', m, 6.6, { k: 0.9 }); for (const k of [-1, 1]) L.palms('royal', m + k * 24, m + k * 12, 11.4, 6); for (let k = -2; k < 3; k++) if (k && hash(k, m) < 0.7) L.car(m + k * 6.5, 15, SIDEWAYS);
    const u = (o.pod ? 25 : half(o.t)) + 1.5; for (const [p, q, k] of [[a, m - u, -1], [m + u, b, 1]]) { if (q - p < 3) continue; L.floor([[P - 2, D - 2, pick(GREEN, hash(k, m)), S.GRASS, 0.03]], p, q); if (q - p > 20 && hash(m, k) < 0.5 && D > 60) { L.put('tennis', (p + q) / 2, 46); garden(L, p, q, P, 25); } else garden(L, p, q, P, Math.min(D - 5, 88), { art: pick(ART, hash(m, k, 3)) }); L.across(k < 0 ? a + 0.5 : b - 0.5, P, Math.min(D - 5, 90)); }
    if (D - back > 14) { pool(L, m, back + 11, 18, 7); garden(L, m - u, m + u, back + 20, Math.min(D - 6, 100), { step: 8 }); } else if (!o.pod && D - P > 40) pool(L, m, P + 36, 18, 7); this.end(L);
  },

  /** Houses on the water, each with a garden, a pool and a boat. */
  homes(L, o) {
    const n = Math.max(1, Math.round(L.w / 34)), w = L.w / n, D = L.D(); front(L, { drives: Array.from({ length: n }, (_, i) => [L.a + (i + 0.5) * w + 5.5, L.a + (i + 0.5) * w + 9.5]), drive: 0xc9b7a2, kind: S.BRICK, tree: 'royal', step: 8, hedge: 'hedge' }); L.floor([[7.8, 'E', pick(GREEN, hash(L.m)), S.GRASS]]);
    for (let i = 0; i < n; i++) {
      const s = L.a + (i + 0.5) * w, h = hash(s, 1), out = 24 + 6 * h, v = ['villa_a', 'villa_b', 'villa_c'][Math.floor((hash(L.m) * 3 + i) % 3)]; L.t.strip(s + 5.5, s + 9.5, L.side, 7.8, out + 1, 0.045, 0xc9b7a2, S.BRICK); L.put(v, s, out, { tint: pick(WASH, h), k: 1.08 }); L.car(s + 7.5, 13 + h * 4, 0); if (h < 0.5) L.car(s + 7.5, 19, 0);
      if (D > out + 34) { pool(L, s, out + 24, 9, 5); L.put('pavilion', s - 10, out + 26, { k: 0.8 }); } L.across(s - w / 2, 9, D - 3); garden(L, s - w / 2 + 1, s + 4, 9, out - 3, { step: 4.2, full: 0.95, art: h > 0.7 ? 'fount_b' : null }); garden(L, s + 10.5, s + w / 2 - 1, 9, D - 6, { step: 4.6 }); garden(L, s - w / 2 + 1, s + w / 2 - 1, out + 32, D - 5, { step: 7 });
    }
    this.end(L);
  },

  /** A marina: pontoons full of boats, some with very tall masts, the harbour master's house and a boat shed. */
  marina(L, o) {
    const { a, b, m } = L, D = L.D(), tar = 0x6e6a66; front(L, { drives: [[m - 30, m - 22], [m + 22, m + 30]], tree: 'coconut', step: 12 }); const q = m - 14; L.floor([[7.8, 20, tar, S.ASPHALT]], a, q); L.floor([[7.8, 20, LAWN, S.GRASS]], q, m - 30 > q ? b : m + 22); L.floor([[7.8, 20, tar, S.ASPHALT]], m + 22, m + 30); L.floor([[7.8, 20, LAWN, S.GRASS]], m + 30, b); L.floor([[20, 27, tar, S.ASPHALT], [27, 30, WALK], [30, ['E', -12], LAWN, S.GRASS], [['E', -12], 'E', 0xc9a878, S.DECK]]); L.bays(a + 4, q - 2, 11.4, 0.75); // cars on one side only: from the other the boats are seen
    for (let s = q + 4; s < b - 2; s += 4.4) if (Math.abs(s - m - 26) > 6) L.put(hash(s) < 0.6 ? 'flowerbed' : 'agave', s, 9.6 + hash(s, 1) * 2, { k: 1.3 }); for (let s = q + 7, i = 0; s < b - 6; s += 8.5, i++) if (Math.abs(s - m - 26) > 8) L.put(i % 3 === 2 ? 'sport' : 'runabout', s, 15.5, { dy: 0.75, turn: 0.35 });
    L.put('clubhouse', m, D - 24); L.put('drystack', a + 18, 47, { k: 1.1 }); if (L.w > 130) { L.put('cafe_c', b - 18, D - 22, { turn: ROAD }); L.put('drystack', a + 45, 47, { k: 1.1, tint: 0xd8e8f0 }); } for (let k = 0; k < 4; k++) if (hash(k, m) < 0.8) L.put(pick(['runabout', 'sport'], hash(m, k)), b - 14 - k * 5, 40, { dy: 0.9 });
    L.quay(); const n = Math.max(1, Math.floor((L.w - 16) / 46)), g = L.w / n;
    for (let i = 0; i < n; i++) {
      const s = a + (i + 0.5) * g, E = Math.max(L.D(s), L.D(s - 6), L.D(s + 6)) + 0.4; L.t.put('pontoon', s, L.side, E, { y: 1.15, turn: ROAD }); L.t.pad(s, L.side, E + 0.6, 2.4, 3, 0, 0xc6b290, S.DECK, { y: 1.9 });
      for (let k = 0; k < 4; k++) for (const q of [-1, 1]) { const h = hash(s + k, q, i), z = E + 1.5 + [6, 15, 24, 33][k] + 4.4; if (h < 0.12) continue; const tall = o.tall && (k + i + (q > 0)) % 3 !== 1, N = tall ? 'sail_a' : pick(BOATS.slice(0, 6), h); L.sea(N, s + q * 7.4, z - 0.4, { turn: q * SIDEWAYS + (h < 0.5 ? Math.PI : 0), k: N === 'sail_a' && tall ? 1.25 + 0.35 * h : 0.98, tint: 0xffffff }, 2); if (h < 0.5) L.dot(s + q * 7, z, 9 + h * 8, 0xffe8c0, 0.4); }
      const T = E + 40 + (o.mega ? 9 : 5); if (o.tall || o.mega) L.sea((i & 1) === (o.mega ? 1 : 0) ? 'mega' : 'ketch', s, T, { turn: SIDEWAYS, tint: 0xffffff }, 8);
    }
    L.palms('coconut', a + 6, b - 6, D - 11, 11); garden(L, a, b, 34, 40, { step: 6 }); lights(L, a + 4, b, D - 1, 9, 0.8, [0xffd9a0]); for (let s = a + 8; s < b; s += 17) lamp(L, s, 28.5);
  },

  /** Left as it was: mangroves, reeds, a boardwalk through them. */
  wild(L, o) {
    const { a, b, m } = L, D = L.D(), wet = L.e.wet[Math.round(m / 10)]; L.floor([['K', 5, 0x7a9048, S.GRASS], [5, ['E', wet ? -3 : 0], 0x6f7c40, S.GRASS]]); if (!L.deck(m)) { L.palms('sabal', a + 5, b - 5, 4.6, 11); L.wall(a + 1, b - 1, 5.6, 0.4, 0.4, 0xb8a888, S.STONE); }
    for (let q = 7; q < Math.min(D - 5, 70); q += 10) L.put('boardwalk', m, q + 5, { y: G - 0.25 }); L.put('pavilion', m + 8, Math.min(D - 12, 60));
    L.strew(a, b, 7, Math.min(D - 1, 96), 7, (s, q, h, v) => { if (Math.abs(s - m) < 3.4 || h > 0.93) return; const by = D - q < 32 || v < 0.3; if (by && v < 0.75) L.put('mangrove', s, q, { k: 0.8 + 0.5 * h, turn: h * 6 }); else if (v < 0.45) L.palm('sabal', s, q); else if (v < 0.6) L.put('sea_grape', s, q, { k: 1.4 + h, turn: h * 6 }); else if (v < 0.72) L.put('pine', s, q, { k: 0.75 + h * 0.3 }); else L.put(v < 0.86 ? 'reeds' : 'bush', s, q, { k: 1.1 + h, turn: v * 6 }); });
    if (D > 105) L.strew(a, b, 97, D - 1, 12, (s, q, h, v) => { if (v < 0.5) L.put('mangrove', s, q, { k: 1 + 0.5 * h, turn: h * 6 }); else if (v < 0.8) L.put('pine', s, q, { k: 0.8 + h * 0.3, turn: h * 6 }); else L.palm('sabal', s, q, 1.1); });
    if (wet) for (let s = a + 3; s < b; s += 5.5) { const h = hash(s, 9); L.t.put('mangrove', s, L.side, L.D(s) - 1.5 + h * 3, { y: 0.35, k: 0.85 + h * 0.4, turn: h * 6 }); if (h < 0.4) L.t.put('reeds', s + 2, L.side, L.D(s) + 3, { y: -0.1, k: 1.6 }); }
  },

  /** The bridges over the old inlet: coral towers at their ends, rocks along the water, boats passing under. */
  inlet(L, o) {
    const { a, b, m } = L, D = Math.min(L.e.at(a - 6), L.e.at(b + 6)), edge = (out, dir, depth) => { let s = m, least = 1e9; for (let k = -54; k <= 54; k += 6) { const c = L.coast(m + k, out); if (c < least) { least = c; s = m + k; } } for (let k = 0; k < 60 && L.coast(s, out) < depth; k++) s += dir; return Math.max(a, Math.min(b, s)); };
    for (const dir of [-1, 1]) {
      const end = dir < 0 ? a : b; let was = edge(-6, dir, 1.5);
      for (let q = -6; q < Math.min(D, 116); q += 8) { // gardens down to the rocks
        const now = edge(q + 8, dir, 1.5), A = L.p3(end, q, G), B = L.p3(end, q + 8, G), C = L.p3(now, q + 8, G), E = L.p3(was, q, G), f = (dir < 0) === (L.side > 0); if (f) L.flat(A, B, C, E, LAWN, S.GRASS); else L.flat(A, E, C, B, LAWN, S.GRASS);
        L.t.put('rocks', (was + now) / 2 + dir * -1.2, L.side, q + 4, { y: 0.9, turn: SIDEWAYS, k: [0.95, 1.25, 1] }); if (q > 5 && Math.abs(now - end) > 9) { L.t.put('coconut', end - dir * 5, L.side, q + 3 + hash(q, dir) * 3, { y: G, k: 0.9 + hash(q) * 0.3, turn: q }); L.t.put(pick(SHRUBS, hash(q, 2)), now + dir * 5, L.side, q + 5, { y: G, k: 1.4 }); if (hash(q, dir, 5) < 0.4) L.t.put('bench', now + dir * 3.4, L.side, q + 2, { y: G, turn: dir * L.side * SIDEWAYS }); }
        was = now;
      }
      L.t.put('bridge_tower', edge(2, dir, 6) + dir * 2, L.side, 2.3, { y: L.road.elev(edge(2, dir, 6)) + 0.05 }); if (o.light) L.t.put('light_spire', edge(100, dir, 0), L.side, 100, { y: 1.6 });
    }
    const mid = (q) => (edge(q, -1, 0) + edge(q, 1, 0)) / 2; if (L.side === (o.boat || 1)) { L.sea('sport', mid(24) + 3, 24, { turn: 0.1 }, 3); L.sea('yacht_b', mid(56) - 4, 56, { turn: ROAD }, 3); }
  },

  /** Miami Beach's own low flats, gardens and courts, carried on along the new roads. */
  quarter(L, o) {
    const { a, b, m } = L, D = L.D(), up = L.deck(m); if (up) L.floor([['K', 6, 0xc9c0b2]]); else front(L, { tree: 'royal', step: 11 }); L.floor([[up ? 6 : 7.8, 'E', pick(GREEN, hash(m)), S.GRASS]]); if (up) for (let s = a + 4; s < b; s += 5.6) if (L.road.elev(s) > 6.4 && hash(s, 2) < 0.6) L.car(s, -3.4, 0);
    const bend = Math.abs(L.road.kappa(m)) > 0.0025; const F = pack(L, bend ? o.front.slice(0, 2) : o.front, a, b, up ? 13 : 12.5, { tints: WASH, jog: 1 }); let e = a;
    for (const [, at, w] of [...F, ['', b, 0]]) { // a path to every door, flowers under the windows, a green corner between two houses
      if (w) { L.floor([[up ? 6 : 7.8, 13, WALK, S.CONCRETE, 0.02]], at - 1.2, at + 1.2); for (let s = at - w + 1.5, i = 0; s < at + w - 1; s += 2.1, i++) if (Math.abs(s - at) > 2.2) L.put(pick(SHRUBS, hash(Math.round(at), i & 1)), s, up ? 10.4 : 9.4, { k: 0.75 + 0.3 * hash(s), turn: s * 3 }); }
      if (at - w - e > 5) garden(L, e + 0.5, at - w - 0.5, up ? 9 : 9, 29, { step: 5 }); e = at + w;
    } L.floor([[31, 37, TAR, S.ASPHALT, 0.02]]); L.bays(a + 5, b - 5, 40, 0.6); pack(L, bend ? o.back.slice(0, 1) : o.back, a, b, 47, { tints: WASH, jog: 4 });
    if (D > 96) { L.put('tennis', m - L.w * 0.25, 92, {}) || pool(L, m - L.w * 0.25, 82, 12, 6); pool(L, m + L.w * 0.24, 80, 13, 7); } garden(L, a, b, 66, Math.min(D - 2, 118), { step: 8.5, full: 0.7 }); L.palms(['coconut', 'royal'], a + 4, b - 4, 29.4, 9); if (L.e.wet[Math.round(m / 10)]) this.shore(L);
  },
  /** A small town park: trees, a playground, a ball court, a fountain or a sculpture, benches along a path. */
  green(L, o) {
    const { a, b, m } = L, D = L.D(), E = Math.min(D - 7, 104); front(L, { tree: 'almond', step: 14, hedge: 'hedge_low' }); L.floor([[7.8, 'E', pick(GREEN, hash(m)), S.GRASS], [15, 18, WALK, S.CONCRETE, 0.03], [50, 53, WALK, S.CONCRETE, 0.03]]); L.floor([[7.8, 53, WALK, S.CONCRETE, 0.035]], m - 1.6, m + 1.6);
    L.t.pad(m, L.side, 34, 18, 18, 0.05, 0xd9cdb6, S.STONE, { y: L.y(m, 34) }); L.put(o.mid || 'fount_a', m, 34); for (const [s, q, t] of [[-7, 34, SIDEWAYS], [7, 34, -SIDEWAYS], [0, 42, 0], [-14, 16.5, ROAD], [14, 16.5, 0]]) { const p = L.put('bench', m + s, q, { turn: t }); if (p && hash(s, m) < 0.5) L.sitter(p, 0.2, 0, 0); }
    if (o.art) ART.forEach((n, i) => { const s = m + [-24, -12, 13, 25, 0][i], q = [21, 44, 46, 20, 64][i]; L.t.pad(s, L.side, q, 8, 8, 0.05, 0xc9c0b0, S.STONE, { y: L.y(s, q) }); L.put(n, s, q, { k: 1.25, turn: i }); for (const k of [-3, 3]) L.dot(s + k, q - 3, 0.4, 0xffd9a0, 1.2); }); else { L.put('play', m - 26, 32); L.put('hoops', m + 26, 32, { turn: SIDEWAYS }); L.put(pick(ART.filter((n) => n !== o.mid), hash(m, 3)), m - 22, 62); } L.put('pavilion', m + 20, 62); if (D > 100) { L.put('tennis', m - 14, 84, { turn: SIDEWAYS }); }
    L.strew(a, b, 9, E, 8.5, (s, q, h, v) => { if (o.art && (q > 52 ? h > 0.6 : v < 0.6 || h > 0.45)) return; if (Math.hypot(s - m, q - 34) < 12 || Math.abs(s - m) < 3 || (Math.abs(Math.abs(s - m) - 26) < 12 && Math.abs(q - 32) < 14) || (q > 70 && Math.abs(s - m + 14) < 22) || h > 0.8) return; if (v < 0.22) L.put(pick(['oak', 'poinciana', 'banyan', 'almond'], h), s, q, { k: 0.75 + h * 0.3, turn: h * 6 }); else if (v < 0.5) L.palm(pick(TREES, h), s, q); else L.put(pick(SHRUBS, hash(h, v)), s, q, { k: 1.2, turn: h * 6 }); });
    for (let s = a + 8; s < b; s += 16) lamp(L, s, 19); this.end(L);
  },
  /** An open lawn down to the bay, so that the water and the skyline across it can be seen: a brick promenade, a bandstand, boats. */
  bayfront(L, o) {
    const { a, b, m } = L, D = L.D(); front(L, { tree: 'royal', step: 24, hedge: null, green: 0x6c8c45 }); L.floor([[7.8, ['E', -11], 0x6c8c45, S.GRASS], [['E', -11], ['E', -1.2], 0xa87560, S.BRICK], [['E', -1.2], 'E', 0xe8dcc6, S.STONE]]); L.floor([[7.8, ['E', -11], WALK, S.CONCRETE, 0.03]], m - 2, m + 2);
    for (let s = a + 4; s < b - 3; s += 5.2) if (Math.abs(s - m) > 4) L.put('flowerbed', s, 10.4, { k: 1.5, tint: pick([0xffffff, 0xff8aa0, 0xffd04a], hash(Math.floor(s / 21))) }); L.put(o.mid || 'fount_a', m, D * 0.5); L.t.pad(m, L.side, D * 0.5, 15, 15, 0.05, 0xd9cdb6, S.STONE, { y: L.y(m, D * 0.5) });
    L.floor([[D * 0.5 - 1.4, D * 0.5 + 1.4, WALK, S.CONCRETE, 0.032]]); for (let i = 0; i < 14; i++) { const u = (i + 0.5) / 14 * 6.283; if (Math.abs(Math.cos(u)) > 0.3 && Math.abs(Math.sin(u)) > 0.2) L.put('hedge_low', m + Math.cos(u) * 9.6, D * 0.5 + Math.sin(u) * 9.6, { turn: u + SIDEWAYS }); }
    L.strew(a, b, 13, D - 15, 7, (s, q, h, v) => { if (h > 0.72 || Math.abs(s - m) < 3.5 || Math.abs(q - D * 0.5) < 3 || Math.hypot(s - m, q - D * 0.5) < 12) return; if (v < 0.3) L.put('flowerbed', s, q, { k: 1.5, turn: h * 3, tint: pick([0xffffff, 0xff8aa0, 0xffd04a, 0xc890ff], h) }); else if (v < 0.5) L.put('agave', s, q, { k: 1.2 }); else if (v < 0.75) L.put('bush_flower', s, q, { k: 0.8, turn: h * 6 }); else if (v < 0.84) { L.put('umbrella', s, q, { tint: pick([0xf47a5a, 0x3fb0ae, 0xf4efe2], h) }); L.put('cafe_set', s + 0.2, q); } else L.put('hibiscus', s, q, { k: 0.8, turn: h * 6 }); });
    L.put('pavilion', a + 13, D * 0.55, { k: 1.15 }); L.put(L.w > 90 ? 'play' : 'art_stones', b - 13, D * 0.5); for (let s = a + 7; s < b - 4; s += 13) { L.palm('coconut', s, D - 12.5, 1); const p = L.put('bench', s + 5, D - 4, { turn: ROAD }); if (p && hash(s) < 0.5) L.sitter(p, 0.3, 0, 0); L.put('globe_lamp', s + 8, D - 9.5); } for (const [s, q] of [[a + 4, 28], [a + 9, 44], [b - 5, 26], [b - 8, 60], [a + 20, 62]]) L.palm('royal', s, Math.min(q, D - 14), 0.95);
    L.quay(); for (let s = a + 16, i = 0; s < b - 8; s += 30, i++) { L.sea('dock', s, L.D(s) + 0.2, { y: G - 1.25, turn: ROAD, k: [0.8, 1, 0.85] }, -7); L.sea(['ketch', 'yacht_a', 'sail_a'][i % 3], s + 9, D + 19, { turn: i & 1 ? 0 : ROAD, k: i % 3 === 2 ? 1.4 : 1 }, 3); } for (let s = a + 2; s < b; s += 2.6) L.put('bollard', s, D - 1.5);
  },
  /** Too little room for a house: a planted strip. */
  strip(L) { const D = L.D(); L.floor([['K', 'E', LAWN, S.GRASS]]); if (D > 7) L.palms(['royal', 'coconut'], L.a + 4, L.b - 4, Math.min(D / 2 + 2, 7), 9); L.strew(L.a, L.b, 2.8, Math.min(D - 1, 40), 5, (s, q, h, v) => { if (h < 0.7) L.put(pick(SHRUBS, v), s, q, { k: 1 + h * 0.5, turn: v * 6 }); }); if (D > 44) L.strew(L.a, L.b, 41, Math.min(D - 1, 190), 9.5, (s, q, h, v) => { if (v < 0.4) L.palm(pick(['sabal', 'coconut', 'royal'], h), s, q); else if (v < 0.62) L.put('sea_grape', s, q, { k: 1.4 + h, turn: h * 6 }); else if (v < 0.7) L.put('poinciana', s, q, { k: 0.8, turn: h * 6 }); else L.put('bush', s, q, { k: 1.5, turn: h * 6 }); }); if (L.e.wet[Math.round(L.m / 10)] && L.kind !== 'sea') L.quay(); },
};
export { CARS };
