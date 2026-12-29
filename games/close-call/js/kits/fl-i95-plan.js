// What stands where along I-95. PLAN lists stretches [from, to, side, what, options] of each road, in metres along it; side -1 is the
// left. Every stretch is dressed piece by piece as its chunks load, and an object belongs to the chunk that holds its station.
import { S } from '../surface.js';
import { smooth } from '../util.js';
import { hash, pick, shade } from './west-site.js';
import { ADS, CELLS, MURALS } from './fl-i95-art.js';

const L = -1, R = 1, Y = 3.2, HALF = Math.PI / 2;
const TAR = 0x6b6863, PAVE = 0xb9b0a0, LAWN = 0x5c7a3e, MOWN = 0x688a44, WATER = 0x14302c, DIRT = 0xa89878;
const CARS = [...'abcdefghi'].map((k) => 'parked_' + k), PAINTS = [0xf4f4f2, 0xf4f4f2, 0x1b1c20, 0xb8bcc2, 0x8a9096, 0xc8242a, 0x2454a8, 0xf0b42a, 0x2f8f86, 0xe07a3a];
const BLOOM = [0xe85a9a, 0xf0a83a, 0xf4f0e6, 0xd8403a, 0xb05ac0], PASTEL = [0xf4d8c0, 0xf6e6c4, 0xd8e8e0, 0xf0c8b8, 0xd4e2ee, 0xf8f0e2, 0xe8d4e0, 0xf2dca0];
const STRONG = [0xe8785a, 0x2f9a94, 0xf0b04a, 0x4a8ac0, 0xe2688a, 0x7ab07a], HOUSES = ['house_a', 'house_b', 'house_c', 'house_d', 'house_e', 'house_g', 'house_h'];

/** The commuter railway on the west side of i95n: stations of the road it runs beside, and how far out. */
export const RAIL = { a: 1010, b: 2620, out: 17, stop: 1735 };
const railOut = (s) => RAIL.out + 90 * (1 - smooth(RAIL.a, RAIL.a + 190, s)) + 90 * smooth(RAIL.b - 190, RAIL.b, s);
/** A point of the railway beside station s; z metres to the far side of its middle. */
export const railAt = (road, s, z, o) => road.toWorld(s, -(road.wallAt(s, -1) + railOut(s) - z), o);

// ---------------------------------------------------------------- buildings: width along the road, depth, metres from the kerb, and what goes on them
const cell = (n) => CELLS[n], mural = (t, p, i, x, y, z, w, h, o = {}) => t.board(p, cell(MURALS[((i % 6) + 6) % 6]), x, y, z, w, h, { glow: 0.42, ...o });
const name = (t, p, n, x, y, z, w, h, glow = 1.25) => t.board(p, cell(n), x, y, z, w, h, { glow });
const B = {
  wh_saw: { w: 42, d: 27, o: 15, tint: [0xf0b8a0, 0xf4dcc0, 0xd8e4dc], on(t, p, i, g) { mural(t, p, g.art ?? i + (g.seed || 0), -5, 0.6, 0.07, 26, 6.4); if (g.side > 0) t.board(p, cell(MURALS[(i + 3) % 6]), 20.08, 0.6, -13, 22, 6, { turn: HALF, glow: 0.42 }); wash(t, p, -5, 0.3, 1.2, 13, 7, 0xffd8a0, 0.5); } },
  wh_dock: { w: 58, d: 24, o: 21, tint: [0xf6f0e0, 0xdfe8ea, 0xf4dcc8], on(t, p, i, g) { mural(t, p, g.art ?? i + (g.seed || 0) + 1, -18, 0.4, 0.07, 19, 5.6); name(t, p, g.name || 'dixie', -18, 6.4, 0.26, 9, 1.9); wash(t, p, 11, 0.2, 1, 16, 8, 0xffd8a0, 0.5); } },
  wh_tower: { w: 46, d: 23, o: 16, tint: [0xe8f0f0, 0xf6e4c0, 0xf0c8b8], on(t, p, i, g) { mural(t, p, g.art ?? i + (g.seed || 0) + 2, -4.6, 0.7, 0.07, 19, 8.6); name(t, p, g.name || 'cold', 11.6, 11.2, 1.05, 4, 1.4); wash(t, p, -4, 0.3, 1.2, 10, 9, 0xffd8a0, 0.5); } },
  storage: { w: 47, d: 24, o: 15, tint: [0xffffff, 0xf4e8d0], on(t, p) { name(t, p, 'keep', 0, 10.5, 0.45, 14, 2.8); } },
  apt_walk: { w: 37, d: 11, o: 20, tint: PASTEL }, apt_mid: { w: 33, d: 18, o: 22, tint: PASTEL }, low_a: { w: 24, d: 18, o: 20, tint: PASTEL }, low_b: { w: 29, d: 14, o: 20, tint: PASTEL }, low_c: { w: 23, d: 18, o: 20, tint: PASTEL }, block_a: { w: 42, d: 22, o: 30, tint: PASTEL }, block_b: { w: 29, d: 22, o: 28, tint: PASTEL },
  apt_slab: { w: 50, d: 17, o: 30, tint: [0xf8f4ea, 0xf4dcc8, 0xd8e6ea], on(t, p, i, g) { t.board(p, cell('tower'), g.side > 0 ? 23.1 : -23.1, 5, -7.5, 12.6, 25, { turn: g.side * HALF, glow: 0.5 }); } },
  office_mirror: { w: 42, d: 31, o: 28, tint: [0xffffff, 0x9ad0e0, 0xe0b0a0], on(t, p, i, g) { name(t, p, g.name || 'tide', 0, 32.4, 0.3, 13, 2.6); } }, office_white: { w: 48, d: 20, o: 28, tint: [0xffffff], on(t, p, i, g) { name(t, p, g.name || 'orchid', -8, 23.0, 0.34, 12, 2.0); } },
  hotel_road: { w: 44, d: 18, o: 28, tint: [0xf0a07a, 0x5ab0b0, 0xe8c070], on(t, p, i, g) { const n = g.name || 'coast'; name(t, p, n, 9, 31.6, 0.35, 12, 2.6); t.board(p, cell(n), g.side > 0 ? 20.35 : -20.35, 31.6, -8.5, 11, 2.6, { turn: g.side * HALF, glow: 1.3 }); wash(t, p, -3, 4, 1.6, 3, 30, 0x46c8f0, 0.35); } },
  mall_store: { w: 48, d: 38, o: 46, tint: [0xf6e6d0, 0xf0d0c0], on(t, p, i, g) { name(t, p, g.name || 'bell', 0, 8.6, 0.55, 20, 4.2); wash(t, p, 0, 0.3, 1.5, 12, 14, 0xffd0a0, 0.5); } }, mall_core: { w: 44, d: 42, o: 44, tint: [0xffffff], on(t, p) { name(t, p, 'mall', 0, 10.4, 3.32, 17, 3.2); wash(t, p, -13.5, 0.3, 3.8, 5, 17, 0xff8ac0, 0.7); wash(t, p, 13.5, 0.3, 3.8, 5, 17, 0xff8ac0, 0.7); } },
  mall_wing: { w: 42, d: 32, o: 46, tint: [0xffffff, 0xf4d8c8], on(t, p, i) { ['sandal', 'zap', 'gelato'].forEach((n, k) => name(t, p, n, -13.3 + k * 13.3, 5.95, 0.32, 9, 2.1)); } },
  bigbox: { w: 62, d: 42, o: 46, tint: [0xf4efe4], on(t, p) { name(t, p, 'value', 0, 7.0, 2.3, 14, 3); } }, church_hw: { w: 40, d: 36, o: 24, on(t, p) { name(t, p, 'elmo', 0, 3.2, 1.3, 7, 1.7); wash(t, p, 20, 0.2, 3.4, 5, 24, 0xfff0c8, 0.6); } }, school: { w: 60, d: 22, o: 26, tint: [0xf2e2c0] },
  fronton: { w: 56, d: 40, o: 22, tint: [0xf4c890], on(t, p) { mural(t, p, 4, -10, 4.4, 0.12, 30, 9.2); name(t, p, 'jai', 16, 11, 5.15, 14.4, 3.2); wash(t, p, -10, 3.7, 1.4, 16, 10, 0xffa050, 0.6); } },
  boat_rack: { w: 38, d: 15, o: 16, on(t, p, i) { name(t, p, i % 2 ? 'marlin' : 'dry', 0, 12.9, 0.45, 13, 2.4); } }, hangar: { w: 47, d: 42, o: 26 }, tank_farm: { w: 44, d: 16, o: 20 },
  antique_a: { w: 13.5, d: 15, o: 13, tint: STRONG, on(t, p, i, g) { name(t, p, g.name || 'granny', 0, 4.1, 0.16, 6.4, 1.5); } }, antique_b: { w: 15.5, d: 17, o: 13, tint: PASTEL, on(t, p, i, g) { name(t, p, g.name || 'brass', 0, 3.85, 0.55, 8.4, 1.5); wash(t, p, 0, 0.3, 1.8, 7, 5, 0x46f0d8, 0.5); } }, antique_c: { w: 12.5, d: 16, o: 13, tint: [0xe8a890, 0xf0d8c0, 0xc8b0a0], on(t, p, i, g) { name(t, p, g.name || 'second', 0, 3.4, 0.24, 7, 1.3); } }, antique_d: { w: 26, d: 21, o: 13, tint: [0xf4dca0, 0xf0c8b8], on(t, p) { name(t, p, 'hundred', 0, 3.75, 3.16, 9, 1.8); } },
  dealer_glass: { w: 60, d: 20, o: 34, tint: [0xffffff], on(t, p, i, g) { name(t, p, g.name || 'sun', 0, 5.95, 2.56, 13, 2.6); wash(t, p, 0, 0.1, 3, 17, 6, 0xe8f4ff, 0.6); } }, dealer_arch: { w: 42, d: 24, o: 30, tint: [0xfff4e0], on(t, p, i, g) { name(t, p, g.name || 'lou', 5, 5.05, 1.14, 10.6, 2.2); t.board(p, cell('blade2'), -8, 6.4, 1.7, 2.1, 8.6, { glow: 1.4 }); wash(t, p, 4, 0.2, 3.4, 12, 6, 0xffb090, 0.6); } },
};
/** Light washing up a wall: middle x, foot y, just in front at z; half width, height. */
function wash(t, p, x, y, z, w, h, hex, power) { const q = t.on(p, x, y + h / 2, z), c = Math.cos(p.ry) * w, s = -Math.sin(p.ry) * w; t.wash.put(t.slot, [q.x, q.y, q.z], [c, 0, s], [0, h / 2, 0], hex, power, 1); }
const pool = (t, p, r, hex, power) => t.wash.put(t.slot, [p.x, Math.max(p.y, Y) + 0.12, p.z], [r, 0, 0], [0, 0, r], hex, power);

// ---------------------------------------------------------------- laying out
/** fn(station, number) for every `step` metres of [a, b] that falls in this chunk. */
const each = (t, a, b, step, fn) => { const lo = t.whole ? a : t.s0, hi = t.whole ? b : Math.min(b, t.s1); for (let i = Math.max(0, Math.ceil((lo - a) / step - 0.5)); ; i++) { const s = a + (i + 0.5) * step; if (s >= hi) break; if (s >= lo) fn(s, i); } };
/** Ground along the road, only where it belongs to this road. */
const lay = (t, a, b, side, o0, o1, dy, col, kind) => { const e1 = t.whole ? b : Math.min(b, t.s1); for (let s = t.whole ? a : Math.max(a, t.s0); s < e1 - 0.1; s += 20) { const e = Math.min(e1, s + 20); if (t.free((s + e) / 2, side, (o0 + o1) / 2, (o1 - o0) * 0.42)) t.strip(s, e, side, o0, o1, dy, col, kind, { y: Y }); } };
const plant = (t, n, s, side, out, k = 1, o = {}) => t.free(s, side, out, 2) && t.put(n, s, side, out, { k, turn: hash(s, out) * 6.3, ...o });
const tree = (t, s, side, out, list, k = 1) => plant(t, pick(list, hash(s, out, 7)), s, side, out, k * (0.8 + hash(out, s) * 0.4));
/** Rows of parked cars on asphalt between o0 and o1, w metres wide round station s, with lamps. */
function lot(t, s, side, o0, o1, w, full = 0.6, o = {}) {
  t.pad(s, side, (o0 + o1) / 2, w, o1 - o0, 0.05, TAR, S.ASPHALT, { y: Y }); if (!t.hi) full *= 0.45; let row = 0;
  for (let q = o0 + 2.9; q < o1 - 2; q += row % 2 ? 11 : 5.2, row++) for (let x = -w / 2 + 2; x < w / 2 - 1.4; x += 2.8) { const h = hash(s + x, q); if (t.hi && row < 2) t.pad(s + x - 1.4, side, q, 0.12, 4.6, 0.065, 0xe8e8e2, S.PAINT, { y: Y }); if (h < full) t.put(o.boats && h < full * 0.6 ? 'boat_trailer' : pick(CARS, hash(q, s + x)), s + x, side, q, { y: Y + 0.05, turn: row % 2 ? Math.PI : 0, tint: o.tint ? pick(o.tint, h / full) : pick(PAINTS, hash(x, q)) }); }
  for (let x = -w / 2 + 9; x < w / 2; x += 26) { const q = (o0 + o1) / 2, p = t.put('mast_solar', s + x, side, q, { y: Y + 0.05 }); t.glint(p.x, 12, p.z, 0xfff0d0, 3.2); pool(t, p, 13, 0xffe6b8, 0.34); }
}
/** A building of the table above with its ground in front. */
function build(t, n, s, side, i, g = {}) {
  const b = B[n], out = g.out ?? b.o; if (!t.free(s, side, out + b.d / 2, Math.max(b.w, b.d) * 0.4)) return null;
  const p = t.put(n, s, side, out, { y: Y + 0.02, tint: g.tint ?? (b.tint ? b.tint[(i * 3 + Math.floor(hash(s) * 3)) % b.tint.length] : 0xffffff) }); b.on?.(t, p, i, { ...g, side }); return p;
}
/** One building after the other from a to b, `gap` metres between; the list starts again when it is through. what(p, i, s, width) dresses the ground. */
function row(t, a, b, side, list, gap, g, what) { let s = a, i = 0; while (s < b) { const e = list[i % list.length], [n, o] = Array.isArray(e) ? e : [e, {}], w = B[n].w, m = s + w / 2; if (s + w > b + 4) break; if (t.whole || (m >= t.s0 && m < t.s1)) { const p = build(t, n, m, side, i, { seed: Math.round(a / 10), ...g, ...o }); if (p) what?.(p, i, m, w, B[n].d, o.out ?? g?.out ?? B[n].o); } s += w + (typeof gap === 'function' ? gap(i) : gap); i++; } }

/** Behind the first row: roofs and crowns out to where the far view begins. */
function back(t, a, b, side, { from = 62, kind = 'mix', gap = 0 } = {}) {
  for (let r = 0, o = from; o < 98; r++, o += 23) each(t, a + r * 9, b, kind === 'big' ? 40 : 25, (s, i) => {
    const h = hash(i, r + side, a); if (!t.free(s, side, o, 11)) return;
    if (kind === 'trees' || h < 0.14 + gap) { for (let k = 0; k < 3; k++) tree(t, s + (k - 1) * 7, side, o + hash(k, s) * 9, ['oak', 'sabal', 'almond', 'banyan', 'coconut'], 1.15); return; }
    const flat = kind === 'big' || h > 0.7, n = kind === 'big' ? pick(['block_a', 'block_b', 'apt_mid', 'low_a', 'wh_tower'], hash(s)) : flat ? pick(['low_a', 'low_b', 'low_c', 'flats_a', 'flats_b', 'apt_walk'], hash(s)) : pick(HOUSES, hash(s));
    t.put(n, s, side, o, { y: Y, tint: pick(PASTEL, hash(s, 4)), turn: flat ? (h > 0.86 ? HALF * side : 0) : Math.floor(h * 16) * HALF }); tree(t, s + 12.5, side, o - 4 + h * 12, ['sabal', 'oak', 'coconut', 'almond', 'poinciana'], 1); if (h > 0.5) t.dot(s, side, o - 3, 4.5, 0xffb45a, 1.6);
  });
}

// ---------------------------------------------------------------- the verge: the first dozen metres
const VERGE = {
  royals(t, a, b, side) { lay(t, a, b, side, 0.6, 11, 0.02, MOWN, S.GRASS); each(t, a, b, 13, (s, i) => { plant(t, 'royal', s, side, 5.4, 1.02 + hash(i) * 0.14); if (i % 2) plant(t, 'bush_flower', s + 6, side, 6.4, 1.5, { tint: pick(BLOOM, hash(i)) }); }); },
  cocos(t, a, b, side) { lay(t, a, b, side, 0.6, 11, 0.02, LAWN, S.GRASS); each(t, a, b, 17, (s, i) => { const h = hash(s); plant(t, 'coconut', s, side, 3.6 + h * 5, 0.9 + h * 0.5); if (h > 0.45) plant(t, 'coconut', s + 3.4, side, 6 + h * 3, 0.75 + h * 0.4); plant(t, h > 0.5 ? 'sea_grape' : 'croton', s + 8, side, 6, 1.4, { tint: 0xffffff }); }); },
  sabals(t, a, b, side) { lay(t, a, b, side, 0.6, 11, 0.02, LAWN, S.GRASS); each(t, a, b, 19, (s, i) => { const h = hash(s, 2); for (let k = 0; k < 3; k++) plant(t, 'sabal', s + k * 3.1, side, 3.8 + ((k * 2.7 + h * 4) % 6), 0.95 + hash(k, s) * 0.5); plant(t, 'fern', s + 9, side, 5, 1.8); plant(t, 'agave', s + 11, side, 7, 1.7); }); },
  bloom(t, a, b, side) { lay(t, a, b, side, 0.6, 11, 0.02, MOWN, S.GRASS); each(t, a, b, 7, (s, i) => { const h = hash(s, 3); plant(t, i % 3 ? 'bougainvillea' : 'hibiscus', s, side, 3 + h * 3, 1.3 + h * 0.5, { tint: pick(BLOOM, hash(Math.floor(i / 5))) }); if (i % 4 === 0) plant(t, 'date_palm', s, side, 8, 1.1); }); },
  shade(t, a, b, side) { lay(t, a, b, side, 0.6, 11, 0.02, LAWN, S.GRASS); each(t, a, b, 21, (s, i) => { plant(t, pick(['oak', 'poinciana', 'almond', 'oak'], hash(s)), s, side, 8, 0.85 + hash(s, 1) * 0.3); plant(t, 'bush', s + 8, side, 4.5, 1.7); plant(t, 'bush_flower', s + 13, side, 5, 1.5, { tint: pick(BLOOM, hash(i)) }); }); },
  paved(t, a, b, side) { lay(t, a, b, side, 0.6, 3, 0.02, LAWN, S.GRASS); lay(t, a, b, side, 3, 15, 0.03, PAVE, S.CONCRETE); each(t, a, b, 24, (s, i) => { plant(t, i % 3 ? 'sabal' : 'coconut', s, side, 2.6, 1.15); }); },
  wild(t, a, b, side) { lay(t, a, b, side, 0.6, 11, 0.02, 0x647a3a, S.GRASS); each(t, a, b, 11, (s, i) => { const h = hash(s, 6); plant(t, pick(['pine', 'cypress', 'sabal', 'reeds', 'reeds', 'fern', 'sea_grape'], h), s, side, 3.4 + hash(i) * 6, 0.9 + h * 0.5); plant(t, 'reeds', s + 5, side, 7, 1.6); }); },
};
const EDGE = { plain: ['wall_plain'], vine: ['wall_vine', 'wall_vine_b', 'wall_vine', 'wall_plain'], flamingo: ['wall_vine', 'wall_flamingo', 'wall_flamingo', 'wall_vine_b'], turtle: ['wall_turtle', 'wall_vine', 'wall_turtle', 'wall_vine_b'], palm: ['wall_palm', 'wall_palm', 'wall_vine_b', 'wall_plain'] };

const KIND = {
  verge(t, a, b, side, o) { VERGE[o.style](t, a, b, side); },
  back,
  /** Sound wall: panels of 8 m, with crowns and roofs looking over it. */
  wall(t, a, b, side, { style = 'vine', out = 3.4 }) {
    lay(t, a, b, side, 0.6, out + 1, 0.02, MOWN, S.GRASS); const L = EDGE[style];
    each(t, a, b, 8, (s, i) => { if (!t.free(s, side, out, 0.6)) return; const end = Math.min(1, (s - a) / 24, (b - s) / 24); t.put(L[i % L.length], s, side, out, { y: Y - 0.25 - (1 - Math.max(0.3, end)) * 3 }); if (style !== 'vine' && style !== 'plain' && i % 4 === 1) { const p = t.spot(s, side, out - 1.1, {}); p.ry = p.h + side * HALF; p.y = Y; wash(t, p, 0, 0.1, 0.9, 7, 5, style === 'flamingo' ? 0xff9ab8 : style === 'turtle' ? 0x5ad8f0 : 0xffc070, 0.8); } if (i % 2) plant(t, i % 4 === 1 ? 'croton' : 'bush_flower', s + 3, side, out - 1.5, 1.1, { tint: pick(BLOOM, hash(i)) }); });
    each(t, a, b, 12, (s) => tree(t, s, side, out + 7 + hash(s) * 6, ['coconut', 'oak', 'sabal', 'royal', 'poinciana', 'coconut'], 1.15));
  },
  /** Buildings one after the other. ground: lot (cars in front), yard (concrete with crates and containers), garden. */
  row(t, a, b, side, { list, gap = 6, ground = 'garden', from = 0, ...g }) {
    row(t, a, b, side, list, gap, g, (p, i, s, w, d, out) => {
      if (ground === 'lot') { lot(t, s, side, Math.max(12.5, from), out - 1.5, w + 2, g.full ?? 0.55); }
      else if (ground === 'yard') { t.pad(s, side, (out + 11) / 2 + d / 2 - 2, w + gapOf(gap, i), out + d - 9, 0.04, PAVE, S.CONCRETE, { y: Y - 0.03 }); for (let k = 0; k < 4; k++) { const x = (hash(i, k) - 0.5) * w * 0.8, h = hash(k, i, 3); if (h < 0.35) t.by('parked_' + 'abcdefghi'[k * 2], p, x, 0, out - 14 + h * 8, { turn: h * 9, tint: pick(PAINTS, h * 2) }); } t.by('dumpster', p, w / 2 - 2.4, 0, 1.6); if (i % 2) t.by('container', p, -w / 2 - 1, 0, -6, { turn: HALF, tint: pick(STRONG, hash(i)) }); }
      else { t.pad(s, side, out + d / 2 - 3, w + 4, d + 10, 0.035, PAVE, S.STONE, { y: Y - 0.03 }); for (let x = -w / 2 + 3; x < w / 2; x += 6.5) t.by(pick(['bush_flower', 'hibiscus', 'croton', 'sea_grape', 'agave'], hash(s, x)), p, x, 0, 3.4, { k: 1.3, tint: pick(BLOOM, hash(x, s)) }); for (const x of [-w / 2 - 1, w / 2 + 1]) t.by(pick(['royal', 'coconut', 'date_palm'], hash(s + x)), p, x, 0, 3 - hash(x) * 6, { k: 1.05 }); }
    });
  },
  board(t, s, _, side, { ad, kind = 'mono', out = 12.5 }) { // a hoarding facing whoever comes
    if (!t.free(s, side, out, 6)) return; const p = t.put('bb_' + kind, s, side, out, { y: Y, turn: side * 1.2 }), c = (k) => cell(ADS[(ad + k) % ADS.length]);
    if (kind === 'mono') t.board(p, c(0), 0, 13.12, 1.42, 14.4, 4.25, { glow: 1.05 }); else if (kind === 'digital') { t.board(p, c(0), 0, 13.9, 0.98, 11.9, 3.1, { glow: 1.7 }); t.board(p, c(5), 0, 11.15, 0.98, 11.9, 2.75, { glow: 1.7 }); } else { t.board(p, c(0), 0, 9.72, 0.36, 11.3, 3.5, { glow: 0.95 }); t.board(p, c(4), 0, 5.22, 0.36, 11.3, 3.5, { glow: 0.95 }); }
  },
  mast(t, s, _, side, { kind, sq, px = [], out = 11, word, blade = 0, tint = 0xffffff }) { // tall signs
    if (!t.free(s, side, out, 4)) return; const p = t.put('sign_' + kind, s, side, out, { y: Y, turn: side * 1.25, tint });
    if (kind === 'gas') { t.board(p, cell('sq_' + sq), 0, 20.45, 0.56, 5.9, 5.9, { glow: 1.4 }); if (px[0]) t.board(p, cell('px_' + px[0]), 0, 16.65, 0.56, 5.9, 2.9, { glow: 1.6 }); if (px[1]) t.board(p, cell('px_' + px[1]), 0, 13.25, 0.56, 5.9, 2.9, { glow: 1.6 }); }
    else if (kind === 'disc') { t.board(p, cell('sq_' + sq), 0, 18.4, 0.68, 4.6, 4.6, { glow: 1.4 }); t.board(p, cell(word), 0, 14.3, 0.58, 8.2, 2.4, { glow: 1.4 }); }
    else { t.board(p, cell('blade' + blade), -1.55, 9.65, 0.42, 1.9, 7.5, { glow: 1.6 }); t.board(p, cell(word), 0, 7.2, 0.5, 7, 1.75, { glow: 1.6 }); t.board(p, cell('vacancy'), 0, 5.62, 0.5, 4, 1, { glow: 1.6 }); }
    const q = t.on(p, 0, 0, 2); q.y = Y; pool(t, q, 7, kind === 'motel' ? 0xff6ab0 : 0xffd8a0, 0.5);
  },
  /** Water across the land: a canal passing under the road. Both sides are asked for one by one. */
  canal(t, s, _, side, { w = 17, boats = true }) {
    for (let o = 4; o < 96; o += 12) { if (!t.free(s, side, o + 6, 7)) continue; t.pad(s, side, o + 6, w + 1.8, 12, 0.07, 0xc4bcac, S.CONCRETE, { y: Y - 0.02 }); t.pad(s, side, o + 6, w, 12, 0.1, WATER, S.POOL, { y: Y - 0.02 }); for (const k of [-1, 1]) { t.pad(s + k * (w / 2 + 0.3), side, o + 6, 0.5, 12, 0.5, 0xd8d0c0, S.CONCRETE, { y: Y - 0.1 }); if ((o / 12 | 0) % 2) tree(t, s + k * (w / 2 + 4), side, o + 4, ['coconut', 'sabal', 'royal', 'banyan'], 1.1); else plant(t, 'reeds', s + k * (w / 2 - 1), side, o + 7, 1.3); } }
    if (boats) [['sport', 22], ['runabout', 36], ['sail_a', 52], ['yacht_b', 74]].forEach(([n, o], i) => { const k = i % 2 ? 1 : -1; if (t.free(s, side, o, 8)) t.put(n, s + k * (w / 2 - 3.2), side, o, { y: Y + 0.02, turn: i % 3 ? 0 : Math.PI }); });
  },
  /** A lake with a path, palms and a fountain in the middle. */
  lake(t, s, _, side, { out = 40, a = 60, b = 22, jet = 0x9adcff, h = 14, col = WATER }) {
    if (!t.free(s, side, out, b)) return; const { c, land } = t, m = 26, ring = (k, y) => Array.from({ length: m }, (_, i) => { const q = (i / m) * Math.PI * 2, e = 1 + 0.1 * Math.sin(q * 3 + s) + 0.06 * Math.sin(q * 5), p = c.spot(s + Math.cos(q) * (a + k) * e, side, out + Math.sin(q) * (b + k) * e, _p); return [p.x - c.base.x, y, p.z - c.base.z]; });
    const mid = c.spot(s, side, out, {}), fan = (P, col, kind) => { const o = [mid.x - c.base.x, P[0][1], mid.z - c.base.z]; for (let i = 0; i < m; i += 2) { const x = P[i], y = P[(i + 1) % m], z = P[(i + 2) % m], uv = [x[0], x[2], z[0], z[2]]; if ((x[2] - o[2]) * (y[0] - o[0]) - (x[0] - o[0]) * (y[2] - o[2]) > 0) land.quad(o, x, y, z, col, kind, { uv }); else land.quad(o, z, y, x, col, kind, { uv }); } };
    fan(ring(5, Y + 0.05), LAWN, S.GRASS); fan(ring(2, Y + 0.08), 0xcfc2a6, S.STONE); fan(ring(0, Y + 0.11), col, S.POOL);
    for (let i = 0; i < 26; i++) { const q = (i / 26) * Math.PI * 2, u = s + Math.cos(q) * (a * 1.1 + 7), v = out + Math.sin(q) * (b * 1.1 + 6); if (v > 3.5) tree(t, u, side, v, ['royal', 'coconut', 'sabal', 'royal', 'cypress'], 1.05); }
    const at = [mid.x, Y, mid.z]; for (const [d, k] of [[0, 1], [5, 0.6], [-5, 0.6]]) for (const q of [0, HALF]) t.wash.put(t.slot, [at[0] + Math.sin(mid.h) * d, Y + h * k / 2, at[2] + Math.cos(mid.h) * d], [Math.cos(q) * 1.4 * k, 0, Math.sin(q) * 1.4 * k], [0, h * k / 2, 0], jet, 1.2, 1); t.wash.put(t.slot, [at[0], Y + 0.2, at[2]], [Math.sin(mid.h) * a * 0.7, 0, Math.cos(mid.h) * a * 0.7], [Math.cos(mid.h) * b * 0.8, 0, -Math.sin(mid.h) * b * 0.8], jet, 0.3);
  },
  /** A side street running away from the road, with its cars and lamps. */
  street(t, s, _, side, { w = 9, o0 = 12, o1 = 96, y = null }) { if (!t.free(s, side, Math.max(o0, 0) + 14, 8)) return; const h = y ?? Y; for (let o = o0; o < o1; o += 14) { const l = Math.min(14, o1 - o); if (!t.free(s, side, o + l / 2, 5)) continue; t.pad(s, side, o + l / 2, w + 4, l, 0.06, 0xc2baac, S.CONCRETE, { y: h }); t.pad(s, side, o + l / 2, w, l, 0.08, TAR, S.ASPHALT, { y: h }); t.pad(s, side, o + 5, 0.16, 4, 0.095, 0xe6b84a, S.PAINT, { y: h }); if ((o / 14 | 0) % 2) { t.put(pick(CARS, hash(s, o)), s + w * 0.28, side, o + 6, { y: h + 0.08, tint: pick(PAINTS, hash(o, s)) }); t.dot(s + w / 2 + 1, side, o + 3, 8, 0xffb45a, 2.6); } } },
  /** Commuter railway with its fence and platform; the train itself is in fl-i95-fixed.js. */
  rail(t, a, b, side) {
    const { road } = t.c; each(t, a, b, 10, (s) => { const p = railAt(road, s, 0, _p), x = p.x, z = p.z, q = railAt(road, s + 5, 0, _q); if (!t.free(s, side, railOut(s), 3)) return; const d = Math.atan2(q.x - x, q.z - z); t.place('rail', { x, y: 4.4, z, ry: d - HALF }, { k: [1.03, 1, 1] }); });
    lay(t, a + 190, b - 190, side, 0.6, 11.6, 0.02, LAWN, S.GRASS); each(t, a + 200, b - 200, 12, (s, i) => { if (Math.abs(s - RAIL.stop) < 32) return; plant(t, i % 3 ? 'hedge' : 'sea_grape', s, side, 8.4, [3, 1.3, 1.2]); if (i % 3 === 0) plant(t, i % 2 ? 'coconut' : 'royal', s + 4, side, 5.6, 1.05); });
    each(t, RAIL.stop - 20, RAIL.stop + 20, 40, (s) => { const p = t.put('platform', s, side, RAIL.out + 6.4, { y: 3.9, turn: 0 }); t.board(p, cell('holly'), 0, 4.15, 0.95, 6.2, 1.15, { glow: 1.2 }); for (let i = 0; i < 5; i++) { const q = t.on(p, -16 + i * 8, 4.3, 0); t.glint(q.x, q.y, q.z, 0xfff0d0, 2.4); } });
  },
  /** Cars for sale: rows of colour, pennants, a flag to be seen from Cuba, and the dancing man. */
  dealer(t, a, b, side, { list, flag = true }) {
    row(t, a, b, side, list, 12, {}, (p, i, s, w, d, out) => { lot(t, s, side, 12.5, out - 3, w + 10, 0.92, { tint: STRONG.concat(PAINTS) }); for (let x = -w / 2; x < w / 2; x += 10) t.put('pennants', s + x, side, 11.6, { y: Y }); t.put('dancer', s + (i % 2 ? 14 : -14), side, 10.4, { y: Y, tint: pick([0xff5a4a, 0x46d8ff, 0xffd23a], hash(i, s)), k: 1.4 }); if (flag && i % 2 === 0) { const q = t.put('bigflag', s + w / 2 + 3, side, 15, { y: Y }); wash(t, q, 3, 0.5, 0.6, 5, 28, 0xffffff, 0.4); } });
  },
  motel(t, s, _, side, { word, blade = 0, tint = 0xf4d8c0, glow = 0xff6ab0 }) {
    if (!t.free(s, side, 30, 20)) return; t.pad(s, side, 27, 50, 32, 0.05, TAR, S.ASPHALT, { y: Y }); const p = t.put('motel_wing', s, side, 24, { y: Y + 0.05, tint }); t.put('motel_lobby', s + side * 20, side, 21, { y: Y + 0.05, tint }); KIND.mast(t, s - 26, _, side, { kind: 'motel', word, blade, tint: glow, out: 9 });
    for (let i = 0; i < 9; i++) if (hash(s, i) < 0.75) t.put(pick(CARS, hash(i, s)), s + side * (-8 + i * 3), side, 17, { y: Y + 0.05, tint: pick(PAINTS, hash(i)) }); wash(t, p, 0, 0.2, 2.6, 18, 6, glow, 0.7); for (const x of [-22, -12, 12, 24]) plant(t, x % 4 ? 'coconut' : 'date_palm', s + x, side, 11.5, 1.05); for (let i = 0; i < 6; i++) { const l = t.on(p, -14 + i * 6.4, 5.4, 1.4); t.glint(l.x, l.y, l.z, 0xffd0a0, 1.8); }
  },
  gas(t, s, _, side) { if (!t.free(s, side, 26, 18)) return; t.pad(s, side, 25, 46, 34, 0.05, 0xa8a499, S.CONCRETE, { y: Y }); const p = t.put('gas_fl', s, side, 17, { y: Y + 0.05 }); t.board(p, cell('solano'), -6, 5.42, 0.14, 7, 1.3, { glow: 1.5 }); KIND.mast(t, s - 27, _, side, { kind: 'gas', sq: 'gas', px: ['reg', 'dsl'], out: 9 }); for (let i = 0; i < 5; i++) t.by(pick(CARS, hash(s, i)), p, -11.5 + i * 5.4, 0, -4 - (i % 2) * 3, { tint: pick(PAINTS, hash(i, s)) }); const q = t.on(p, 0, 0.1, -5); pool(t, q, 19, 0xffffff, 0.8); for (const x of [-20, 20, 24]) plant(t, 'sabal', s + x, side, 12, 1.1); },
  mall(t, s, _, side) { // Palmetto Galleria, 240 m from door to door
    const g = { side }; build(t, 'mall_core', s, side, 0, g); build(t, 'mall_wing', s - 43, side, 1, g); build(t, 'mall_wing', s + 43, side, 2, g); build(t, 'mall_store', s - 88, side, 3, { name: 'bell' }); build(t, 'mall_store', s + 88, side, 4, { name: 'casa' });
    for (let k = -2; k <= 2; k++) lot(t, s + k * 44, side, 13, 41, 44, 0.62); for (let x = -108; x <= 108; x += 13.5) plant(t, 'royal', s + x, side, 11.4, 1.05); KIND.mast(t, s - 60, _, side, { kind: 'disc', sq: 'star', word: 'mall', tint: 0x2f9a94, out: 9 });
  },
  range(t, s, _, side) { // a driving range: the building at the back, targets in the grass, a net along the road
    lay(t, s - 88, s + 88, side, 8, 74, 0.04, 0x5f9a3e, S.GRASS); if (t.free(s, side, 78, 22)) { const p = t.put('range', s, side, 76, { y: Y }); name(t, p, 'swing', 0, 12.9, 0.45, 15, 3.4, 1.6); wash(t, p, 0, 0, 1.6, 30, 14, 0x3ad8e8, 0.4); }
    each(t, s - 84, s + 84, 12, (u) => { if (t.free(u, side, 7, 1)) t.put('range_net', u, side, 7, { y: Y }); }); [[-52, 48, 0x3ad8e8], [-8, 34, 0xff5ab0], [30, 52, 0xffc04a], [62, 32, 0x7affb0]].forEach(([x, o, c]) => { if (t.free(s + x, side, o, 8)) { const p = t.put('target', s + x, side, o, { y: Y + 0.05, tint: c }); pool(t, p, 11, c, 0.6); } });
  },
  golf(t, s, _, side) { // eighteen holes round a volcano, watched by a flamingo
    lay(t, s - 60, s + 60, side, 3, 60, 0.04, 0x4f9a44, S.GRASS); if (!t.free(s, side, 34, 18)) return; const v = t.put('volcano', s + side * 6, side, 34, { y: Y, turn: 0.1 }); t.wash.put(t.slot, [v.x, Y + 0.3, v.z], [24, 0, 0], [0, 0, 24], 0xff5a1a, 0.55); t.glint(v.x, Y + 14.5, v.z, 0xff6a1a, 16); for (const q of [0, HALF]) t.wash.put(t.slot, [v.x, Y + 23, v.z], [Math.cos(q) * 3.4, 0, Math.sin(q) * 3.4], [0, 9, 0], 0xff4a10, 0.9, 1);
    const f = t.put('flamingo_big', s - side * 26, side, 14, { y: Y, turn: -side * 0.9 }); wash(t, f, 0, 0.4, 3, 5, 14, 0xff8ab8, 0.9); KIND.mast(t, s - 40, _, side, { kind: 'disc', sq: 'star', word: 'volcano', tint: 0xf0602a, out: 9 }); for (let i = 0; i < 18; i++) tree(t, s - 52 + i * 6, side, 9 + hash(i, s) * 44, ['coconut', 'banana', 'fan_palm', 'sabal', 'fern'], 1.05); for (let i = 0; i < 8; i++) t.dot(s - 45 + i * 13, side, 12 + hash(i) * 30, 3, [0x46f0d8, 0xffd23a, 0xff5ab0][i % 3], 2.6);
  },
  orange(t, s, _, side) { if (!t.free(s, side, 26, 9)) return; const p = t.put('water_orange', s, side, 26, { y: Y }); t.pad(s, side, 26, 24, 24, 0.04, PAVE, S.CONCRETE, { y: Y }); t.dot(s, side, 26, 37.6, 0xff3a2a, 6, 0.5); for (const q of [0, HALF]) t.wash.put(t.slot, [p.x, Y + 27, p.z], [Math.cos(q) * 9, 0, Math.sin(q) * 9], [0, 13, 0], 0xffa030, 0.5, 1); KIND.row(t, s + 14, s + 74, side, { list: ['wh_dock'], name: 'juice', ground: 'yard' }); },
  ball(t, s, _, side) { if (!t.free(s, side, 30, 9)) return; const p = t.put('water_ball', s, side, 30, { y: Y, turn: side * 0.7 }); t.board(p, cell('holly'), 0, 33.6, 8.05, 9.6, 2.4, { glow: 0.9 }); t.dot(s, side, 30, 43, 0xff3a2a, 6, 0.5); wash(t, p, 0, 0.4, 5.2, 9, 40, 0x5ae0f0, 0.45); },
  drivein(t, s, _, side) { // the Orbit: the screen looks back down the road
    if (!t.free(s, side, 44, 34)) return; lay(t, s - 74, s + 62, side, 9, 84, 0.04, DIRT, S.SAND); const turn = side * 1.05, p = t.put('screen_tower', s + 40, side, 40, { y: Y, turn }); t.board(p, cell('film' + (Math.floor(hash(s) * 3) + 1) % 3), 0, 5.4, 0.36, 26, 13, { glow: 1.9 }); { const q = t.on(p, 0, 9, -4.45); q.ry += Math.PI; q.k = 1; t.board(q, cell('orbit'), 0, 0, 0, 20, 4.2, { glow: 1.6 }); }
    const b = t.put('snackbar', s - 34, side, 48, { y: Y, turn: -side * 0.4 }); name(t, b, 'snack', 0, 4.4, 1.16, 9, 1.7, 1.6); KIND.mast(t, s - 62, _, side, { kind: 'motel', word: 'orbit', blade: 1, tint: 0x46d8ff, out: 9 }); const f = t.on(p, 0, 0.3, 22); t.wash.put(t.slot, [f.x, Y + 0.4, f.z], [26, 0, 0], [0, 0, 26], 0xa080ff, 0.6);
    for (let r = 0; r < 5; r++) for (let i = 0; i < 11; i++) if (hash(r, i, s) < 0.72) { const q = t.on(p, -20 + i * 4 + (r % 2) * 2, 0, 22 + r * 8.2); q.y = Y; q.ry = p.ry + Math.PI; if (t.c.road.city.clear(q.x, q.z, 5)) t.place(pick(CARS, hash(i, r)), q, { tint: pick(PAINTS, hash(r, i)) }); }
  },
  homes(t, a, b, side, { out = 16, rows = 3, name: n }) { // mobile homes and campers under palms
    lay(t, a, b, side, 9, 80, 0.03, 0x74804a, S.GRASS); for (let r = 0; r < rows; r++) { lay(t, a, b, side, out - 6.5 + r * 21, out - 2 + r * 21, 0.05, DIRT, S.SAND); each(t, a + r * 5, b, 18, (s, i) => { if (!t.free(s, side, out + r * 21, 8)) return; const p = t.put('mobile_home', s, side, out + r * 21, { y: Y, turn: (hash(s) - 0.5) * 0.3, tint: pick(PASTEL, hash(s, r)) }); t.by(pick(CARS, hash(s, 5)), p, -4, 0, 4.2, { turn: 1.5, tint: pick(PAINTS, hash(s, 6)) }); tree(t, s + 9, side, out + r * 21 - 4, ['coconut', 'sabal', 'oak'], 1); if (i % 2) t.dot(s, side, out + r * 21 - 3, 3, 0xffd090, 2); }); } if (n) KIND.board(t, a + 6, 0, side, { ad: 0, kind: 'stack' });
  },
  nursery(t, a, b, side) { lay(t, a, b, side, 9, 82, 0.03, 0x8a7a5a, S.SAND); for (let r = 0; r < 8; r++) each(t, a, b, 6.2, (s, i) => { const o = 14 + r * 8; if (r % 4 !== 3) plant(t, ['royal', 'sabal', 'coconut', 'date_palm', 'fan_palm', 'pot_palm', 'sabal', 'pot_palm'][r], s, side, o, 0.5 + (r % 3) * 0.16); else if (i % 4 === 1 && t.free(s, side, o + 10, 12) && r === 7) t.put('hoop_house', s, side, o + 2, { y: Y }); }); KIND.mast(t, a + 12, 0, side, { kind: 'disc', sq: 'juicesq', word: 'nursery', tint: 0x2d8a44, out: 9 }); },
  boats(t, a, b, side) { // a yard full of hulls on stands, and a travelling crane
    lay(t, a, b, side, 6, 78, 0.03, PAVE, S.CONCRETE); each(t, a, b, 11, (s, i) => { for (let r = 0; r < 4; r++) { const o = 15 + r * 17, h = hash(i, r, 8); if (h < 0.14 || !t.free(s, side, o, 7)) continue; t.put(h < 0.6 ? 'yacht_stand' : h < 0.8 ? 'boat_trailer' : 'sport', s, side, o, { y: h < 0.8 ? Y : Y + 0.4, turn: (h - 0.5) * 0.3 + (r % 2 ? Math.PI : 0), tint: pick([0xf6f6f2, 0x1f4a7a, 0xf6f6f2, 0xc8322e, 0x2f8f9a], hash(r, i)) }); } }); each(t, a + 30, b, 90, (s) => { if (t.free(s, side, 13, 8)) t.put('travel_lift', s, side, 13, { y: Y, turn: HALF }); });
  },
  approach(t, s, _, side, { outs }) { for (const o of outs) if (t.free(s, side, o, 3)) { const p = t.put('approach', s, side, o, { y: Y, turn: side > 0 ? 0.3 : Math.PI + 0.3, k: 1.5 }); for (let i = -2; i <= 2; i++) { const q = t.on(p, i * 1.2, 7, 0); t.glint(q.x, q.y, q.z, 0xffffff, 5, i === 0 ? 2 : 0); } } },
  power(t, s, _, side) { // high voltage across the road
    const ends = []; for (const k of [L, R]) { if (!t.free(s, k, 13, 3)) return; const p = t.put('power', s, k, 13, { y: Y, turn: HALF }); ends.push(p); } for (const [x, y] of [[-3.4, 31], [3.4, 31], [-3.4, 27], [3.4, 27], [0, 34]]) { const a = t.on(ends[0], 0, 0, 0), b = t.on(ends[1], 0, 0, 0), f = [Math.sin(a.ry + HALF), Math.cos(a.ry + HALF)]; t.wire({ x: a.x + f[0] * x, y: Y + y, z: a.z + f[1] * x }, { x: b.x + f[0] * x, y: Y + y, z: b.z + f[1] * x }, 1.6, 0.03); }
  },
  put(t, s, _, side, { n, out, tint = 0xffffff, k = 1, turn = 0, r = 4, dot, wash: g }) { if (!t.free(s, side, out, r)) return; const p = t.put(n, s, side, out, { y: Y, tint, k, turn }); if (dot) t.glint(p.x, Y + dot, p.z, 0xffe0b0, 3); if (g) pool(t, p, g, 0xffd0a0, 0.5); },
  citrus(t, s, _, side) { if (!t.free(s, side, 14, 8)) return; t.pad(s, side, 14, 30, 16, 0.04, DIRT, S.SAND, { y: Y }); const p = t.put('citrus', s, side, 13, { y: Y + 0.04 }); name(t, p, 'citrus', 0, 3.02, 0.3, 7.2, 1.2); wash(t, p, 0, 0.1, 1.6, 7, 4, 0xffc070, 0.8); for (let i = 0; i < 4; i++) t.put(pick(CARS, hash(i, s)), s - 9 + i * 6, side, 8.4, { y: Y + 0.04, turn: 0.2, tint: pick(PAINTS, hash(s, i)) }); },
  junk(t, a, b, side) { each(t, a, b, 9, (s, i) => { if (t.free(s, side, 11, 3)) t.put('junk', s, side, 11, { y: Y, turn: (hash(i) - 0.5) * 0.5 }); }); },
  /** Loose woods and flowers from the verge to the far view, for land where nothing is built. */
  grove(t, a, b, side, { o0 = 8, o1 = 76, n = 3, step = 9 } = {}) {
    each(t, a, b, step, (s, i) => { for (let k = 0; k < n; k++) { const h = hash(i, k, side), o = o0 + (k + h) / n * (o1 - o0), u = s + hash(k, i) * 9; if (!t.free(u, side, o, 5)) continue; t.put(pick(h < 0.5 ? ['royal', 'coconut', 'sabal', 'date_palm', 'royal'] : ['oak', 'banyan', 'poinciana', 'almond', 'sea_grape'], hash(u, o)), u, side, o, { k: 0.9 + h * 0.45, turn: h * 40 }); if (k === 0 && i % 3 === 0) { const p = t.c.spot(u, side, o, {}), q = pick([0x2fd8c8, 0xe0489a, 0xf0a050], hash(Math.floor(i / 5), side, 3)); t.wash.put(t.slot, [p.x, Y + 3.4, p.z], [-Math.cos(p.h) * 1.2, 0, Math.sin(p.h) * 1.2], [0, 3.4, 0], q, 0.2, 1); pool(t, { x: p.x, y: Y, z: p.z }, 7, q, 0.3); } } if (i % 2 && t.free(s, side, o0 - 2, 2)) t.put(i % 4 === 1 ? 'bougainvillea' : 'bush_flower', s, side, o0 - 2, { k: 1.6, turn: i, tint: pick(BLOOM, hash(Math.floor(i / 6), side)) }); });
  },
  /** Guitars taller than a bus, in a row along the way to the Six String. */
  statues(t, a, b, side) { each(t, a, b, 27, (s, i) => { if (!t.free(s, side, 8, 2)) return; const p = t.put('guitar_statue', s, side, 8, { y: Y, turn: side * 0.95, tint: [0xe2352a, 0x2fa8a0, 0xf0a82a, 0x7a4ac0, 0xe2608a, 0x2a62c8][i % 6], k: 1.15 }); wash(t, p, 0, 0.6, 0.75, 3.2, 8.5, [0xff8a7a, 0x7afff0, 0xffd88a, 0xc09aff, 0xffa0c8, 0x9ac0ff][i % 6], 0.4); }); },
  /** Under and beside the raised road through the interchange: grass, side streets, palms on the slopes, light on the piers. */
  under(t, a, b, side) {
    const { road } = t.c; each(t, a, b, 40, (s, i) => { const y = road.elev(s); if (y < 6.2 || side !== L) return; const p = road.toWorld(s, 0, {}), h = p.h, hex = [0x2f9bff, 0x8a4aff, 0xff3fa8, 0x35e0b0][Math.floor(i / 3) % 4]; t.wash.put(t.slot, [p.x, 3.3, p.z], [Math.cos(h) * 15, 0, -Math.sin(h) * 15], [Math.sin(h) * 18, 0, Math.cos(h) * 18], hex, 0.5); for (const k of [L, R]) { const q = road.toWorld(s, k * (road.wallAt(s, k) + 0.5), {}); t.wash.put(t.slot, [q.x, y / 2 + 1, q.z], [Math.sin(h) * 16, 0, Math.cos(h) * 16], [0, y / 2 - 1.5, 0], hex, 0.6, 1); } });
    each(t, a, b, 16, (s, i) => { const h = hash(s, side), o = 6 + h * 26, n = pick(['royal', 'sabal', 'coconut', 'royal', 'date_palm', 'oak'], hash(i, side)); if (t.free(s, side, o, 4)) t.put(n, s, side, o, { k: 0.95 + h * 0.4, turn: h * 6 }); });
  },
};
const _p = {}, _q = {};
const gapOf = (g, i) => (typeof g === 'function' ? g(i) : g);

// ---------------------------------------------------------------- the plan
const v = (a, b, side, style) => [a, b, side, 'verge', { style }], w = (a, b, side, style) => [a, b, side, 'wall', { style }], bk = (a, b, side, o = {}) => [a, b, side, 'back', o], bb = (s, side, ad, kind) => [s, 0, side, 'board', { ad, kind }], at = (s, side, what, o = {}) => [s, 0, side, what, o], rw = (a, b, side, list, o = {}) => [a, b, side, 'row', { list, ...o }];
export const PLAN = {
  i95n: [ // Miami to Fort Lauderdale; left is west
    // the edge of Wynwood: painted warehouses, small flats
    v(110, 760, L, 'paved'), rw(140, 760, L, ['wh_saw', 'wh_tower', 'wh_dock', ['wh_saw', { art: 5 }], 'storage', ['wh_tower', { name: 'print', art: 1 }]], { ground: 'yard', gap: 9 }), bk(120, 1000, L, { from: 66, kind: 'big' }), bb(395, L, 6, 'stack'), bb(690, L, 1),
    v(110, 480, R, 'cocos'), rw(130, 480, R, ['low_b', 'apt_walk', 'low_a', 'low_c', 'apt_mid']), v(480, 640, R, 'paved'), rw(486, 640, R, [['wh_dock', { art: 2 }], ['wh_saw', { art: 3 }]], { ground: 'yard' }), bk(120, 1000, R, { from: 62 }), bb(262, R, 0), bb(560, R, 8, 'stack'), at(480, L, 'street'), at(645, R, 'street'),
    // north Miami: sound walls, then flats and motels
    w(770, 1050, L, 'vine'), bk(770, 1060, L, { from: 30 }), rw(650, 1000, R, [['apt_slab', { out: 26 }], 'apt_mid', 'low_c', ['block_a', { out: 26 }], 'apt_walk']), v(650, 1000, R, 'royals'), bb(905, R, 3), at(780, L, 'power'),
    at(1060, R, 'motel', { word: 'comet', blade: 0, tint: 0xf4d8c0, glow: 0xffc83a }), v(1000, 1180, R, 'cocos'), at(1140, R, 'motel', { word: 'palmct', blade: 1, tint: 0xd8f0dc, glow: 0x5affa0 }), bk(1000, 1500, R, { from: 66 }),
    // the railway on the west side as far as the driving range
    [RAIL.a, RAIL.b, L, 'rail', {}], bk(1100, 2560, L, { from: 40 }), rw(1230, 1560, L, ['wh_dock', 'storage', 'wh_tower', 'low_b'], { out: 31, ground: 'yard' }), rw(1830, 2300, L, ['office_white', 'low_a', 'apt_slab', 'low_b', ['hotel_road', { name: 'merid' }], 'low_c'], { out: 32 }), bb(1330, L, 9), bb(1905, L, 10, 'digital'), bb(2260, L, 2),
    // cars, cars, cars
    [1190, 1480, R, 'dealer', { list: [['dealer_glass', { name: 'sun' }], ['dealer_arch', { name: 'lou' }], ['dealer_glass', { name: 'lots' }]] }], v(1185, 1485, R, 'royals'), bb(1240, R, 7),
    at(1625, R, 'mall'), v(1500, 1750, R, 'bloom'), bk(1500, 1760, R, { from: 88, kind: 'trees' }), at(1775, R, 'canal'), at(1775, L, 'canal', { boats: false }),
    w(1800, 2010, R, 'flamingo'), bk(1800, 2010, R, { from: 28 }), at(2050, R, 'orange'), v(2010, 2180, R, 'sabals'), bk(2060, 2560, R, { from: 74 }), bb(2110, R, 4), at(2140, L, 'power'),
    v(2190, 2560, R, 'royals'), rw(2190, 2560, R, ['office_mirror', ['hotel_road', { name: 'coast' }], ['office_white', { name: 'orchid' }], ['office_mirror', { name: 'merid' }]], { ground: 'lot', out: 34 }), bb(2440, R, 5, 'digital'),
    v(2620, 2900, L, 'cocos'), at(2720, L, 'range'), bb(2830, L, 6), at(2640, R, 'golf'), v(2570, 2860, R, 'bloom'), at(2780, R, 'lake', { out: 34, a: 40, b: 17, jet: 0xffb0e0 }), bk(2580, 2860, R, { from: 72, kind: 'trees' }),
    // the interchange
    [2900, 4600, L, 'under', {}], [2900, 4600, R, 'under', {}], [3300, 4640, L, 'grove', { o0: 14 }], [3300, 4640, R, 'grove', { o0: 14 }], at(3210, L, 'street', { y: 3.1, o0: -8 }), at(3210, R, 'street', { y: 3.1, o0: -6 }), at(4200, L, 'street', { y: 3.1, o0: -8, o1: 60 }), at(4200, R, 'street', { y: 3.1, o0: -6 }), bk(2900, 3300, L, { from: 50 }), bk(2900, 3300, R, { from: 50 }),
    // Hollywood: the guitars on the left, the park on the right
    v(4640, 5230, L, 'royals'), v(4640, 4830, R, 'bloom'), v(4830, 5230, R, 'cocos'), [4630, 4990, L, 'statues', {}], [4640, 4750, R, 'lots', { full: 0.6 }], [4826, 5010, R, 'lots', { full: 0.7 }], rw(4640, 4990, L, ['low_b', 'low_c', 'block_b', 'low_a', 'low_b', 'block_b', 'low_c'], { out: 40, gap: 14 }), [4640, 5000, L, 'grove', { o0: 70, o1: 96, n: 1 }], at(5085, R, 'motel', { word: 'piper', blade: 1, tint: 0xd8f0f0, glow: 0x46d8ff }), bk(5010, 5240, R, { from: 62, kind: 'trees' }), bb(4690, R, 4, 'digital'), at(5060, L, 'lake', { out: 44, a: 50, b: 24, jet: 0xff9ad8, h: 18 }), bb(5130, L, 7), rw(5150, 5240, R, ['wh_tower'], { ground: 'yard' }), at(5200, L, 'approach', { outs: [16, 70] }), at(5170, R, 'approach', { outs: [22, 75] }),
    v(5230, 5560, L, 'royals'), at(5330, L, 'lake', { out: 36, a: 66, b: 20, jet: 0x9ae8ff }), rw(5400, 5600, L, ['block_a', 'tower', 'block_b'].map((n) => (n === 'tower' ? ['apt_slab', { out: 34 }] : n)), { out: 34 }), bk(5230, 5600, L, { from: 78, kind: 'trees' }), rw(5118, 5262, L, ['apt_mid', 'office_mirror', 'low_b', 'apt_walk'], { out: 34 }), [5000, 5410, L, 'grove', { o0: 62, o1: 94, n: 2 }],
    // Dania Beach: signs for the airport and the beaches, hangars, boats, antiques
    at(5262, R, 'gas'), at(5330, R, 'mast', { kind: 'gas', sq: 'plane', px: ['airport', 'exit'] }), at(5372, R, 'mast', { kind: 'gas', sq: 'wave', px: ['beach', 'exit'] }), at(5410, R, 'mast', { kind: 'gas', sq: 'burger', px: ['food'] }), at(5400, R, 'put', { n: 'bigflag', out: 22 }), v(5235, 5480, R, 'cocos'), rw(5430, 5700, R, ['hangar', 'wh_dock', ['hangar', { out: 30 }], 'tank_farm'], { ground: 'yard', name: 'dixie' }), v(5480, 5900, R, 'paved'), bb(5500, R, 2),
    [5610, 5800, L, 'boats', {}], bb(5640, L, 11), rw(5806, 6010, L, ['boat_rack', 'antique_d', 'antique_a', 'antique_b', 'antique_c'], { ground: 'yard' }), v(5800, 6010, L, 'paved'), [5846, 6010, L, 'junk', {}], rw(5720, 5990, R, ['boat_rack', 'boat_rack', ['wh_tower', { art: 4 }], 'boat_rack'], { ground: 'yard' }), bb(5880, R, 11, 'digital'), v(5900, 6060, R, 'royals'), v(6010, 6080, L, 'royals'),
  ],
  i95s: [ // and back again; left is east
    v(120, 330, R, 'sabals'), [130, 330, R, 'homes', { name: 'camp', rows: 3 }], v(120, 560, L, 'paved'), rw(130, 345, L, ['boat_rack', 'wh_dock', 'boat_rack', 'boat_rack'], { ground: 'yard', name: 'marlin' }), [350, 560, L, 'boats', {}], bb(300, L, 8), bb(236, R, 7, 'stack'),
    // antiques, jai-alai, fruit
    v(560, 1000, L, 'paved'), rw(566, 800, L, ['antique_b', 'antique_a', 'antique_c', 'antique_d', ['antique_b', { name: 'row' }], ['antique_a', { name: 'second' }], ['antique_c', { name: 'granny' }]], { ground: 'yard', gap: 3 }), [566, 800, L, 'junk', {}], at(830, L, 'citrus'), at(585, L, 'mast', { kind: 'motel', word: 'row', blade: 3, tint: 0xffb04a }), rw(860, 1000, L, ['low_b', 'antique_d', 'apt_walk']), at(880, L, 'mast', { kind: 'gas', sq: 'juicesq', px: ['food', 'exit'] }), bk(560, 1000, L, { from: 52 }),
    at(420, R, 'put', { n: 'bigflag', out: 13 }), v(340, 780, R, 'royals'), rw(440, 520, R, ['fronton'], { ground: 'lot', out: 30 }), at(395, R, 'mast', { kind: 'disc', sq: 'star', word: 'jai', tint: 0xf08a3a }), rw(530, 780, R, ['apt_walk', 'low_c', 'block_b', 'low_a', 'apt_mid', 'low_b']), bk(340, 800, R, { from: 62 }), bb(690, R, 9), at(760, R, 'power'),
    [800, 1080, R, 'nursery', {}], v(790, 1090, R, 'sabals'), bb(1010, R, 3), at(1100, R, 'canal'), at(1100, L, 'canal'),
    w(1015, 1085, L, 'turtle'), w(1118, 1400, L, 'turtle'), bk(1015, 1400, L, { from: 28 }), at(1330, L, 'street'), bb(1410, L, 4),
    v(1118, 1980, R, 'royals'), at(1250, R, 'lake', { out: 42, a: 58, b: 24, jet: 0x46f0d8, h: 16 }), bk(1115, 1330, R, { from: 82, kind: 'trees' }), at(1420, R, 'mast', { kind: 'gas', sq: 'taco1', px: ['food', 'exit'] }), [1400, 1900, R, 'lots', { full: 0.5 }], bb(1600, R, 0, 'digital'), at(1840, R, 'lake', { out: 40, a: 48, b: 22, jet: 0xa0d0ff }), bk(1920, 2160, R, { from: 60 }), rw(1930, 2130, R, ['office_white', 'apt_mid', ['hotel_road', { name: 'merid' }]], { ground: 'lot' }),
    v(1415, 2000, L, 'bloom'), [1545, 1960, L, 'statues', {}], [1560, 1960, L, 'lots', { full: 0.6 }], rw(1290, 1410, R, ['apt_mid', 'low_b', 'low_c']), at(1480, L, 'lake', { out: 46, a: 46, b: 24, jet: 0xffb060 }), at(1960, L, 'mast', { kind: 'gas', sq: 'guitarsq', px: ['exit'] }), at(1990, L, 'motel', { word: 'piper', blade: 0, tint: 0xf8d0d8, glow: 0xff6ab0 }), bk(1950, 2200, L, { from: 70 }), at(2100, L, 'gas'), v(2000, 2200, L, 'cocos'), v(1980, 2200, R, 'cocos'), bb(2150, R, 10),
    [2200, 3380, L, 'under', {}], [2200, 3380, R, 'under', {}], [2220, 3130, L, 'grove', { o0: 13, n: 2, step: 13 }], [2220, 3130, R, 'grove', { o0: 13, n: 2, step: 13 }], v(2420, 2900, L, 'royals'), v(2420, 2900, R, 'royals'), at(2320, R, 'lake', { out: 40, a: 56, b: 22, jet: 0x9ad8ff }), rw(3150, 3390, L, ['low_b', 'wh_dock', 'apt_mid', 'low_c', 'storage'], { ground: 'garden' }), rw(3150, 3390, R, ['storage', 'low_a', 'apt_walk', 'low_c', 'wh_saw']), v(2200, 2420, L, 'sabals'), v(2200, 2420, R, 'wild'), v(2900, 3390, L, 'wild'), v(2900, 3390, R, 'sabals'), bk(3130, 3400, L, { from: 40 }), bk(3130, 3400, R, { from: 44 }), at(3060, L, 'power'),
    // North Miami from the other side
    w(3400, 3660, R, 'vine'), at(3530, R, 'ball'), bk(3400, 3680, R, { from: 34 }), v(3390, 3790, L, 'royals'), rw(3400, 3790, L, ['bigbox', ['mall_wing', { out: 44 }], 'bigbox', ['mall_store', { name: 'casa' }], 'mall_wing', 'storage'], { ground: 'lot', gap: 2 }), bk(3400, 3800, L, { from: 92, kind: 'trees' }), bb(3480, L, 1), at(3700, L, 'mast', { kind: 'disc', sq: 'taco1', word: 'value', tint: 0xc8322e }),
    at(3790, R, 'drivein'), v(3690, 3870, R, 'cocos'), bk(3690, 3870, R, { from: 90, kind: 'trees' }), v(3800, 4190, L, 'cocos'), rw(3806, 4190, L, [['hotel_road', { name: 'coast' }], ['office_mirror', { name: 'tide' }], 'block_a', ['office_white', { name: 'orchid' }], 'apt_mid', ['office_mirror', {}]], { ground: 'lot', out: 34 }), bk(3800, 4200, L, { from: 78 }), bb(3990, L, 2, 'digital'),
    at(3935, R, 'motel', { word: 'comet', blade: 0, tint: 0xf6ecc8, glow: 0xffb03a }), at(4015, R, 'motel', { word: 'palmct', blade: 1, tint: 0xd0ece8, glow: 0x46f0d8 }), at(4085, R, 'gas'), v(3880, 4130, R, 'cocos'), bk(3880, 4140, R, { from: 66 }), at(4150, R, 'canal'), at(4205, L, 'canal'),
    [4170, 4500, R, 'dealer', { list: [['dealer_arch', { name: 'pawn' }], ['dealer_glass', { name: 'wind' }], ['dealer_arch', { name: 'lots' }], ['dealer_glass', { name: 'pawn' }]] }], v(4168, 4500, R, 'royals'), bk(4170, 4520, R, { from: 72 }), bb(4400, R, 6),
    w(4230, 4540, L, 'palm'), bk(4230, 4560, L, { from: 26 }), at(4550, L, 'street'), rw(4570, 4860, L, ['apt_slab', 'low_a', 'apt_walk', 'block_a', 'low_b', 'apt_mid']), v(4560, 5280, L, 'shade'), bk(4570, 4860, L, { from: 72 }), bb(4700, L, 5),
    v(4510, 4900, R, 'bloom'), rw(4516, 4900, R, ['storage', 'low_c', ['office_white', { name: 'tide' }], 'apt_walk', ['hotel_road', { name: 'merid' }], 'wh_tower', 'low_b'], { ground: 'garden' }), bk(4510, 4900, R, { from: 74 }), bb(4820, R, 1, 'stack'), at(4640, R, 'street'),
    rw(4900, 5280, L, ['church_hw', 'school', 'apt_walk', 'low_b', 'block_b', 'low_c', 'apt_walk']), at(5045, L, 'put', { n: 'school_bus', out: 14, turn: 1.57 }), at(5057, L, 'put', { n: 'school_bus', out: 14, turn: 1.57 }), bk(4900, 5300, L, { from: 66 }), bb(5180, L, 9), w(4910, 5120, R, 'plain'), bk(4910, 5130, R, { from: 24 }), at(5000, R, 'power'), v(5120, 5300, R, 'cocos'), rw(5130, 5290, R, ['low_b', 'apt_mid', 'low_a', 'apt_walk']), bk(5120, 5300, R, { from: 66 }), bb(5210, R, 0),
    // back in Miami: the painted walls of Wynwood on both sides
    v(5290, 6030, L, 'paved'), rw(5300, 5920, L, ['wh_tower', 'low_a', ['wh_saw', { art: 0 }], ['wh_dock', { art: 4 }], 'storage', ['wh_saw', { art: 2 }], 'low_c', 'wh_tower'], { ground: 'yard', gap: 8 }), bk(5300, 5960, L, { from: 64, kind: 'big' }), bb(5480, L, 3, 'digital'), bb(5790, L, 8),
    v(5300, 6030, R, 'paved'), rw(5306, 5920, R, [['wh_saw', { art: 1 }], ['wh_dock', { name: 'print', art: 4 }], ['wh_tower', { art: 3 }], 'apt_walk', ['wh_saw', { art: 5 }], ['wh_tower', { name: 'print', art: 0 }], 'low_b', ['wh_dock', { art: 0 }]], { ground: 'yard', gap: 7 }), bk(5300, 5960, R, { from: 64, kind: 'big' }), bb(5390, R, 7), bb(5650, R, 11, 'stack'), at(5600, R, 'street'), at(5500, L, 'street'),
  ],
};
/** Stadium parking. */
KIND.lots = (t, a, b, side, { full }) => { each(t, a, b, 46, (s) => { if (t.free(s, side, 28, 20) && !t.busy?.some((p) => Math.abs(p[0] - s) < 70 && p[3] === 'lake' && p[2] === side)) lot(t, s, side, 14, 44, 45, full); }); each(t, a, b, 15, (s) => plant(t, 'royal', s, side, 11.6, 1)); };

/** Dress a chunk. Stretches are dressed piece by piece; a place with one station belongs whole to the chunk that holds it. */
export function dress(t, c) {
  t.busy = PLAN[c.road.id] || [];
  for (const [a, b, side, what, o] of t.busy) { t.whole = !b; if (b ? b > t.s0 && a < t.s1 : a >= t.s0 && a < t.s1) KIND[what](t, a, b, side, o); }
}
