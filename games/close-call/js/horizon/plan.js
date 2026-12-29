// The rest of Miami: everything between and behind the roads you drive. The districts dress a strip along each road; this file
// lays a street grid over all the land that is left and fills it, block by block, with what stands there in each part of town.
// It is worked out from the map alone, so the city is the same on every drive. near.js and far.js draw it.
//
// x points west and z north, in metres, as everywhere in the game. Models look along +z, with the front door near z = 0.
import { coastAt, groundAt, marshAt } from '../land.js';
import { hash } from '../util.js';

export const TILE = 160; // the near part of the city comes and goes in squares of this size
const AVE = 208, STR = 94, HALF = 7; // avenues run north, streets west; half the width kept free for one, with its pavements

// name: [file, x from, x to, z from, z to, height]. What may stand in the new blocks.
export const MODELS = {
  house_a: ['west', -10, 10, -11, 2, 6], house_b: ['west', -9, 9, -12, 3, 9], house_c: ['west', -8, 9, -10, 2, 6], house_d: ['west', -10, 9, -11, 6, 5], house_e: ['west', -9, 9, -10, 2, 5], house_f: ['west', -5, 6, -10, 1, 5],
  house_f2: ['west', -5, 6, -11, 1, 5], house_g: ['west', -12, 10, -12, 3, 9], house_h: ['west', -9, 9, -11, 3, 7], flats_a: ['west', -11, 13, -10, 2, 7], flats_b: ['west', -9, 10, -12, 2, 10],
  sh_cafe: ['west', -6, 6, -11, 1, 6], sh_records: ['west', -6, 6, -12, 1, 10], sh_bakery: ['west', -5, 5, -12, 1, 6], sh_hotel: ['west', -8, 8, -13, 1, 14], sh_laundry: ['west', -6, 6, -11, 2, 5], sh_bodega: ['west', -7, 7, -12, 1, 5], sh_dance: ['west', -6, 6, -12, 1, 9],
  cinema: ['west', -10, 10, -24, 4, 18], mall: ['west', -23, 24, -14, 4, 10], gas: ['west', -9, 9, -17, 4, 6], church: ['west', -8, 11, -24, 1, 16], school: ['west', -29, 29, -14, 6, 11], water_tower: ['west', -7, 7, -7, 7, 35],
  cargo: ['west', -21, 21, -26, 17, 10], hangar: ['west', -22, 22, -38, 1, 18], tank_farm: ['west', -21, 21, -15, 1, 10], hotel_tall: ['west', -19, 19, -17, 12, 46], motel: ['west', -20, 28, -8, 18, 10], car_park: ['west', -32, 28, -32, 0, 17], packing_house: ['west', -23, 23, -17, 4, 9],
  jet_a: ['west', -18, 18, -20, 19, 12], jet_b: ['west', -18, 18, -22, 20, 12], jumbo: ['west', -30, 30, -33, 31, 18], freighter: ['west', -26, 26, -29, 28, 17], pool: ['west', -5, 5, -5, 3, 1], pool_cage: ['west', -6, 6, 0, 7, 4], shed: ['west', -2, 2, -2, 0, 3],
  condo_a: ['beach', -17, 17, -24, 5, 93], condo_b: ['beach', -18, 18, -24, 5, 85], condo_c: ['beach', -17, 17, -23, 5, 97], condo_d: ['beach', -15, 15, -24, 5, 113], resort_a: ['beach', -43, 43, -28, 13, 62], resort_c: ['beach', -43, 43, -22, 13, 68], resort_d: ['beach', -35, 35, -22, 13, 80],
  block_a: ['beach', -19, 19, -16, 6, 30], block_b: ['beach', -12, 12, -20, 2, 22], low_a: ['beach', -10, 10, -16, 2, 13], low_b: ['beach', -13, 13, -11, 2, 8], low_c: ['beach', -10, 10, -15, 3, 10], villa_a: ['beach', -10, 11, -15, 3, 7], villa_b: ['beach', -11, 11, -15, 3, 10], villa_c: ['beach', -10, 10, -14, 2, 8],
  shed_d: ['downtown', -21, 21, -16, 16, 11], vault: ['downtown', -14, 14, -17, 17, 13], depot: ['downtown', -23, 23, -16, 16, 17], brewery: ['downtown', -21, 21, -17, 17, 15], loft: ['downtown', -18, 18, -15, 19, 30], rowa: ['downtown', -22, 22, -16, 16, 18], rowb: ['downtown', -22, 22, -16, 16, 25],
  deco: ['downtown', -17, 17, -17, 20, 42], bank: ['downtown', -20, 20, -16, 18, 26], skycourt: ['downtown', -25, 25, -12, 18, 87], brise: ['downtown', -24, 24, -14, 18, 117], terrace: ['downtown', -25, 24, -20, 24, 141], marina: ['downtown', -22, 22, -21, 22, 170], drum: ['downtown', -22, 22, -22, 22, 163],
  stilts0: ['keys', -6, 6, -5, 9, 8], stilts2: ['keys', -6, 6, -6, 9, 9], cottage: ['keys', -6, 6, -6, 6, 7],
};
/** What a model is called in its file, where two files use the same name. */
export const FILE_NAME = { low_a: 'flats_a', low_b: 'flats_b', low_c: 'flats_c', shed_d: 'shed' };

const HOUSES = ['house_a', 'house_b', 'house_c', 'house_d', 'house_e', 'house_g', 'house_h', 'house_c', 'house_h'], SMALL = ['house_f', 'house_f2', 'house_e', 'house_c', 'house_f'], RICH = ['house_g', 'house_b', 'villa_a', 'villa_b', 'villa_c', 'house_d'];
const FLATS = ['flats_a', 'flats_b', 'low_a', 'low_b', 'low_c'], SHOPS = ['sh_cafe', 'sh_records', 'sh_bakery', 'sh_laundry', 'sh_bodega', 'sh_dance', 'sh_bodega', 'sh_laundry', 'sh_hotel'], SHEDS = ['cargo', 'shed_d', 'depot', 'vault', 'packing_house', 'brewery'];
const MID = ['block_a', 'block_b', 'rowa', 'rowb', 'loft', 'low_a', 'hotel_tall', 'deco'], OFFICE = ['skycourt', 'bank', 'hotel_tall', 'brise', 'deco', 'condo_a'], CONDO = ['condo_a', 'condo_b', 'condo_c', 'condo_d', 'resort_d', 'resort_a', 'resort_c'], HIGH = ['terrace', 'marina', 'drum', 'brise', 'condo_d', 'condo_c', 'skycourt'];
export const TREES = ['oak', 'royal', 'coconut', 'almond', 'poinciana', 'sabal', 'banyan', 'fan_palm', 'date_palm', 'pine', 'cypress', 'mangrove', 'sea_grape'];
export const SHRUBS = ['bush', 'bush_flower', 'hibiscus', 'bougainvillea', 'fern', 'croton', 'bush', 'agave'];
const LEAFY = ['oak', 'oak', 'banyan', 'almond', 'poinciana', 'royal', 'oak'], STREET = ['oak', 'royal', 'coconut', 'almond', 'poinciana', 'sabal', 'royal'], SPARSE = ['sabal', 'royal', 'fan_palm', 'coconut', 'almond'], SHORE = ['coconut', 'coconut', 'sabal', 'sea_grape', 'royal'];
const WALLS = [0xf4ead8, 0xf6d9c6, 0xd6e8df, 0xf3e2a9, 0xe9c9c4, 0xcfe0ec, 0xfaf4ea, 0xe6d3ee, 0xf2c8a2, 0xc9dcc0], TOWERS = [0xffffff, 0xf4eadc, 0xe6eef4, 0xf6e2d6, 0xe4f0ea], METAL = [0xe8e6e2, 0xc9d3d6, 0xe0cfae, 0xb9c8c4, 0xd9b29f, 0xd7d9de];

/** Clusters of towers that give every horizon something to look at: east, north, radius, how many, which, how much taller. */
const CENTRES = [
  [-3080, -330, 300, 15, OFFICE, 0.95], [-2850, 2960, 340, 15, OFFICE, 1.0], [-680, 2620, 300, 13, MID.concat(OFFICE), 1], [560, 3560, 430, 26, HIGH, 1.05], [-1330, -120, 210, 10, OFFICE, 0.8], [-1380, 430, 170, 6, MID, 1.1],
  [-4300, 2820, 260, 8, OFFICE, 0.8], [-1750, 4300, 380, 14, OFFICE, 1.05], [-3900, 4600, 380, 12, HIGH, 0.85],
];
const inBox = (e, n, a, b, c, d) => e > a && e < b && n > c && n < d;
/** The airfield: runways, taxiways and aprons as [east from, east to, north from, north to, what]. */
const FIELD = [-3420, -1800, 60, 1640];
export const PAVED = [
  [-3360, -1990, 532, 578, 'runway'], [-3360, -1990, 640, 662, 'taxi'], [-3340, -3318, 300, 1500, 'taxi'], [-3300, -2720, 1466, 1510, 'runway'], [-3300, -1990, 1376, 1398, 'taxi'], [-2700, -2678, 300, 1390, 'taxi'], [-2120, -2098, 300, 1390, 'taxi'],
  [-3300, -2060, 196, 300, 'apron'], [-3260, -2760, 900, 1130, 'apron'],
];

/** Which part of town a point is in. */
export function partAt(x, z) {
  const e = -x, n = z;
  if (inBox(e, n, ...FIELD)) return 'field';
  if (coastAt(x, z) < 20) return 'sea';
  if (marshAt(x, z) > 0.04) return 'wild';
  if (e > 3000) return n > 1930 ? 'sands' : 'beach';
  if (n < -2000) return 'isle';
  if (e > 1040) return 'isle';
  if (e < -3150 && n < -1050) return 'farms';
  if (inBox(e, n, -1000, 960, -1500, 1720)) return 'centre';
  if (n > 3700 || e < -5200) return 'outer';
  if (inBox(e, n, -4400, -3450, 60, 1700) || inBox(e, n, -3420, -1800, 1640, 1960)) return 'works';
  if (n > 2080) return e < -3500 ? 'lakes' : e < -1500 ? 'hialeah' : 'haiti';
  if (e > -1700) return n < -250 ? 'grove' : 'overtown';
  return e < -3250 ? 'lakes' : 'havana';
}
const LAWN = { grove: 0, lakes: 0, havana: 1, hialeah: 1, haiti: 1, overtown: 2, works: 2, centre: 2, outer: 1, isle: 0, sands: 2, beach: 2 };

/**
 * taken(x, z): true where a road or a district has already put something; green(x, z): true where that is only roadside grass. Returns lists of numbers:
 *   things  [model, x, y, z, turn, wide, high, tint] eight a piece       trees  [kind, x, y, z, turn, size] six a piece
 *   streets [x0, z0, x1, z1, half width, main]                          lamps  [x, y, z, warm]
 *   ground  [x0, z0, x1, z1, turn, what] (x0, z0 = middle, x1, z1 = half sizes)
 * A generator: it stops for breath now and then, so the caller can spread the work over many frames.
 */
export function* plan(taken, green = () => false) {
  const names = Object.keys(MODELS), id = Object.fromEntries(names.map((k, i) => [k, i])), kind = Object.fromEntries(TREES.map((k, i) => [k, i]));
  const things = [], trees = [], shrubs = [], streets = [], lamps = [], ground = [], cars = [];
  const C = 4, own = new Set(), key = (x, z) => Math.floor(x / C) * 8192 + Math.floor(z / C);
  const open = (x, z) => !taken(x, z) && !own.has(key(x, z));
  const dry = (x, z, m = 16) => coastAt(x, z) > m && marshAt(x, z) < 0.12;
  /** Is a turned rectangle free? lx, lz: middle in the frame of (x, z, ry); w, d: half sizes. */
  const free = (x, z, ry, lx, lz, w, d, claim = false) => {
    const c = Math.cos(ry), s = Math.sin(ry), nx = Math.max(1, Math.ceil((2 * w) / C)), nz = Math.max(1, Math.ceil((2 * d) / C));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const a = lx - w + (2 * w * i) / nx, b = lz - d + (2 * d * j) / nz, px = x + a * c + b * s, pz = z - a * s + b * c; if (claim) own.add(key(px, pz)); else if (!open(px, pz)) return false; }
    if (!claim) for (const [a, b] of [[-w, -d], [w, -d], [-w, d], [w, d]]) if (!dry(x + (lx + a) * c + (lz + b) * s, z - (lx + a) * s + (lz + b) * c)) return false;
    return true;
  };
  const put = (name, x, z, ry, { k = 1, high = k, tint = 0xffffff, room = 2, dy = 0 } = {}) => {
    const m = MODELS[name], w = ((m[2] - m[1]) / 2) * k, d = ((m[4] - m[3]) / 2) * k, lx = ((m[1] + m[2]) / 2) * k, lz = ((m[3] + m[4]) / 2) * k;
    if (!free(x, z, ry, lx, lz, w + room, d + room)) return false;
    free(x, z, ry, lx, lz, w, d, true); things.push(id[name], x, groundAt(x, z) + dy, z, ry, k, high, tint); return true;
  };
  const tree = (name, x, z, k = 1) => { if (!open(x, z) || !dry(x, z, 5)) return; own.add(key(x, z)); trees.push(kind[name], x, groundAt(x, z), z, hash(Math.round(x), Math.round(z), 9) * 6.28, k); };
  const pick = (list, r) => list[Math.min(list.length - 1, Math.floor(r * list.length))];
  const pad = (x, z, w, d, what, ry = 0) => ground.push(x, z, w, d, ry, what);

  // ---- the airfield
  for (const [a, b, c, d, what] of PAVED) { const x = -(a + b) / 2, z = (c + d) / 2, w = (b - a) / 2, h = (d - c) / 2; pad(x, z, w, h, what === 'runway' ? 3 : 2); free(x, z, 0, 0, 0, w, h, true); }
  for (let e = -3290; e < -2080; e += 52) if (hash(3, e) < 0.86) put(pick(['hangar', 'cargo', 'hangar', 'cargo', 'packing_house'], hash(5, e)), -e, 176, 0, { tint: pick(METAL, hash(4, e)), room: 1 });
  for (let e = -3250; e < -2090; e += 66) if (hash(6, e) < 0.72) { things.push(id[pick(['jet_a', 'jet_b', 'freighter', 'jumbo', 'jet_b'], hash(7, e))], -e, groundAt(-e, 246) + 0.05, 248, hash(8, e) < 0.5 ? 0 : Math.PI, 1, 1, 0xffffff); }
  for (let e = -3220; e < -2780; e += 74) for (const n of [960, 1062]) if (hash(9, e, n) < 0.7) things.push(id[pick(['jumbo', 'freighter', 'jet_a', 'jumbo'], hash(10, e, n))], -e, groundAt(-e, n) + 0.05, n, n > 1000 ? Math.PI : 0, 1, 1, 0xffffff);
  yield;

  // ---- towers first: they need the most room
  for (const [i, [e, n, R, count, use, tall]] of CENTRES.entries()) {
    let left = count;
    for (let q = 0; q < count * 14 && left; q++) {
      const a = hash(40 + i, q) * 6.283, r = R * Math.sqrt(hash(60 + i, q)), x = Math.round((-e + Math.cos(a) * r) / 52) * 52 + 26, z = Math.round((n + Math.sin(a) * r) / STR) * STR + STR / 2, core = 1.18 - 0.5 * (r / R);
      if (put(pick(use, hash(80 + i, q)), x, z, Math.floor(hash(81, q) * 4) * Math.PI / 2, { k: 0.95 + 0.1 * hash(82, q), high: tall * core * (0.86 + 0.3 * hash(83, q)), tint: pick(TOWERS, hash(84, q)), room: 5 })) left--;
    }
    yield;
  }
  // the beach goes on to the north: a wall of condominiums between the ocean and the bay
  for (let n = 2010; n < 6300; n += 74) for (const [e, turn] of [[3592, -Math.PI / 2], [3478, Math.PI / 2]]) if (hash(90, n, e) < 0.9) put(pick(CONDO, hash(91, n, e)), -e, n + 14 * hash(92, n, e), turn, { high: 0.62 + 0.62 * hash(93, n, e), tint: pick(TOWERS, hash(94, n, e)), room: 3 });

  // ---- the streets
  const I0 = Math.ceil(-3800 / AVE), I1 = Math.floor(6500 / AVE), J0 = Math.ceil(-2000 / STR), J1 = Math.floor(6300 / STR), wide = (part) => part !== 'field' && part !== 'sea' && part !== 'wild' && part !== 'isle' && part !== 'farms' && part !== 'sands' && part !== 'beach';
  const street = (x, z, dx, dz, n, main) => { // walk along and keep the stretches that are free
    let from = -1;
    for (let i = 0; i <= n; i++) {
      const px = x + dx * i, pz = z + dz * i, ok = i < n && wide(partAt(px, pz)) && dry(px, pz) && open(px, pz) && open(px + dz * 0.5, pz + dx * 0.5) && open(px - dz * 0.5, pz - dx * 0.5);
      if (ok && from < 0) from = i;
      if (!ok && from >= 0) {
        if ((i - from) * 8 >= 40) {
          streets.push(x + dx * from, z + dz * from, x + dx * (i - 1), z + dz * (i - 1), main ? 6.5 : 4, main ? 1 : 0);
          for (let q = from; q < i; q++) { const a = x + dx * q, b = z + dz * q; for (const o of main ? [-1, 0, 1] : [-0.5, 0.5]) own.add(key(a + dz * o, b + dx * o)); }
          for (let q = from + 3, m = 0; q < i - 1; q += main ? 5 : 7, m++) { const o = (m & 1 ? 1 : -1) * (main ? 1.05 : 0.75), a = x + dx * q + dz * o, b = z + dz * q + dx * o; lamps.push(a, groundAt(a, b), b, hash(Math.round(a), Math.round(b)) < 0.72 ? 1 : 0); }
        }
        from = -1;
      }
    }
  };
  for (let i = I0; i <= I1; i++) street(i * AVE, -2000, 0, 8, 1040, i % 2 === 0);
  yield;
  for (let j = J0; j <= J1; j++) street(-3800, j * STR, 8, 0, 1290, j % 5 === 0);
  yield;

  // ---- the blocks
  const row = (list, a, b, z, ry, { gap = 3, tint = WALLS, fill = 0.94, seed = 0, trees: green = null, yard = false, k = 1 } = {}) => { // fronts along a street, from x = a to b
    let n = 0;
    for (let x = a; x < b - 8; n++) {
      const h = (q) => hash(seed + q, Math.round(x), Math.round(z)), name = pick(list, h(1)), m = MODELS[name], w = (m[2] - m[1]) * k, back = ry ? -1 : 1;
      if (x + w > b) break;
      const at = x + w / 2 - ((m[1] + m[2]) / 2) * k * (ry ? -1 : 1);
      if (h(2) < fill && put(name, at, z, ry, { k, tint: pick(tint, h(3)), room: 0.8 })) {
        if (green) { tree(pick(green, h(4)), x - gap / 2 + h(5) * 2, z + (h(6) - 0.4) * 5, 0.75 + 0.45 * h(7)); if (h(8) < 0.7) tree(pick(green, h(9)), x + w * h(10), z - back * (15 + 5 * h(11)), 0.8 + 0.5 * h(12)); }
        if (yard) { if (h(13) < 0.62) cars.push(x + w + gap * 0.2, z + back * (1.5 + h(14) * 2), ry, 1 + h(15)); if (h(16) < 0.24) put('pool', at, z - back * 18.5, ry, { room: 0 }); }
      } else if (green && h(17) < 0.6) tree(pick(green, h(18)), x + w / 2, z - back * 6, 1.05);
      x += w + gap;
    }
  };
  const lot = (x, z, w, d, seed) => { // a car park
    if (!free(x, z, 0, 0, 0, w, d)) return; free(x, z, 0, 0, 0, w, d, true); pad(x, z, w, d, 1);
    for (let r = -d + 4; r < d - 2; r += 8.5) for (let q = -w + 2.5; q < w - 2; q += 2.9) if (hash(seed, Math.round(x + q * 3), Math.round(z + r)) < 0.56) cars.push(x + q, z + r, r % 2 < 1 ? 0 : Math.PI, hash(seed + 1, Math.round(q * 7), Math.round(r)));
  };
  const scatter = (list, xa, xb, za, zb, step, share, seed) => { for (let x = xa; x < xb; x += step) for (let z = za; z < zb; z += step) { const h = hash(seed, Math.round(x), Math.round(z)); if (h < share) tree(pick(list, h / share), x + (hash(seed + 1, Math.round(x), Math.round(z)) - 0.5) * step, z + (hash(seed + 2, Math.round(x), Math.round(z)) - 0.5) * step, 0.75 + 0.6 * hash(seed + 3, Math.round(x), Math.round(z))); } };

  for (let i = I0; i < I1; i++) {
    for (let j = J0; j < J1; j++) {
      const xa = i * AVE + HALF + 1, xb = (i + 1) * AVE - HALF - 1, za = j * STR + HALF, zb = (j + 1) * STR - HALF, xm = (xa + xb) / 2, zm = (za + zb) / 2, part = partAt(xm, zm), h = hash(200, i, j), main = j % 5 === 0 ? -1 : (j + 1) % 5 === 0 ? 1 : 0; // a main street to the south or the north
      if (!wide(part)) continue;
      const S = za + 6, N = zb - 6, seed = 300, south = [S, Math.PI], north = [N, 0];
      if (part === 'outer') { // far out: only what still shows from a long way off
        if (h < 0.10) { put(pick(MID, hash(201, i, j)), xm, zm, 0, { tint: pick(TOWERS, h * 10) }); } else if (h < 0.40) row(FLATS, xa + 20, xb - 20, S, Math.PI, { gap: 14, seed }); else if (h < 0.55) row(SHEDS, xa, xb, zm, 0, { gap: 10, tint: METAL, seed });
        scatter(LEAFY, xa, xb, za, zb, 30, 0.5, 260); continue;
      }
      if (part === 'works') {
        if (h < 0.72) { row(SHEDS, xa, xb, zm + 6, h < 0.36 ? 0 : Math.PI, { gap: 9, tint: METAL, seed, fill: 0.92 }); lot(xm - 40, za + 8, 44, 7, 210); lot(xm + 50, zb - 8, 40, 7, 211); } else if (h < 0.82) { put('tank_farm', xm - 44, zm, 0); put('tank_farm', xm + 14, zm, 0); put('water_tower', xb - 20, zm, 0); }
        else { lot(xm, zm, 78, 26, 212); }
        scatter(SPARSE, xa, xb, za, zb, 26, 0.34, 262); continue;
      }
      const lake = (part === 'lakes' && h < 0.30) || (part === 'hialeah' && h < 0.05);
      if (lake && free(xm, zm, 0, 0, 0, 66, 17)) { free(xm, zm, 0, 0, 0, 64, 15, true); pad(xm, zm, 64, 15, 4); }
      if (part === 'grove') {
        if (h < 0.10) { put('church', xm - 30, S + 2, Math.PI, { tint: 0xfaf4ea }); put('school', xm + 44, N - 4, 0, { tint: pick(WALLS, h * 9) }); scatter(LEAFY, xa, xb, za, zb, 13, 0.6, 263); }
        else if (h < 0.18) { scatter(LEAFY, xa, xb, za, zb, 11, 0.8, 264); } // a park
        else { if (main && h < 0.7) row(SHOPS.concat(FLATS), xa, xb, main < 0 ? S - 3 : N + 3, main < 0 ? Math.PI : 0, { gap: 1.4, seed }); row(RICH, xa, xb, ...south, { gap: 6, seed, trees: LEAFY, yard: true }); row(RICH, xa, xb, ...north, { gap: 6, seed: 320, trees: LEAFY, yard: true }); scatter(LEAFY, xa, xb, zm - 6, zm + 6, 12, 0.6, 265); }
        continue;
      }
      if (part === 'overtown' || part === 'centre') {
        if (h < 0.22) { row(SHEDS, xa, xb, zm + 5, 0, { gap: 8, tint: METAL, seed }); lot(xm, za + 7, 70, 6, 213); }
        else if (h < 0.42) { row(MID, xa, xb, S + 4, Math.PI, { gap: 12, tint: TOWERS, seed, fill: 0.86 }); lot(xm, zb - 12, 74, 10, 214); }
        else if (h < 0.50) { put('car_park', xm - 40, zb, 0); lot(xm + 40, zm, 40, 24, 215); }
        else { row(h < 0.7 ? FLATS : SMALL.concat(FLATS), xa, xb, ...south, { gap: 4, seed, trees: STREET, yard: true }); row(SMALL.concat(FLATS), xa, xb, ...north, { gap: 4, seed: 321, trees: STREET, yard: true }); }
        scatter(STREET, xa, xb, za, zb, 22, 0.42, 266); continue;
      }
      // the suburbs: houses back to back, shops where a main street runs by, and now and then something else
      if (h > 0.965) { put('water_tower', xb - 22, zm, 0); scatter(LEAFY, xa, xb - 40, za, zb, 12, 0.6, 267); continue; } // a park with the tower of the waterworks
      if (h > 0.93) { put('school', xm - 40, S + 4, Math.PI, { tint: pick(WALLS, (h - 0.93) * 25) }); lot(xm + 44, zm, 40, 18, 216); scatter(STREET, xa, xb, za, zb, 16, 0.5, 268); continue; }
      if (h > 0.905) { put('church', xm, S + 2, Math.PI, { tint: 0xfaf4ea }); lot(xm - 56, zm, 26, 20, 217); scatter(LEAFY, xa, xb, za, zb, 15, 0.55, 269); continue; }
      const skip = main ? (main < 0 ? S : N) : NaN;
      if (main) {
        const z = main < 0 ? S : N, ry = main < 0 ? Math.PI : 0;
        if (hash(202, i, j) < 0.34) { put('mall', xm - 30, z + (ry ? 20 : -20), ry, { tint: pick(WALLS, hash(203, i, j)) }); put('mall', xm + 26, z + (ry ? 20 : -20), ry, { tint: pick(WALLS, hash(204, i, j)) }); lot(xm, z + (ry ? 6 : -6), 74, 8, 218); if (hash(205, i, j) < 0.6) put('gas', xb - 16, z + (ry ? 8 : -8), ry); }
        else { row(SHOPS, xa, xb, z - (ry ? 4 : -4), ry, { gap: 0.8, seed, fill: 0.9 }); if (hash(206, i, j) < 0.5) lot(xm, z + (ry ? 16 : -16), 60, 5, 219); }
      }
      const mix = part === 'havana' ? HOUSES.concat(SMALL, FLATS.slice(0, 2)) : part === 'haiti' ? HOUSES.concat(FLATS) : part === 'lakes' ? HOUSES.concat(['house_g', 'house_b', 'house_d']) : HOUSES.concat(['flats_a', 'flats_b']);
      for (const [z, ry] of [south, north]) if (z !== skip) row(mix, xa, xb, z, ry, { gap: part === 'havana' ? 2.6 : 4.2, seed: ry ? 330 : 340, trees: part === 'lakes' ? STREET : LEAFY.concat(STREET), yard: true });
    }
    if (i % 3 === 0) yield;
  }

  // ---- gaps between what the districts built and the new blocks: one more house wherever one fits
  const INFILL = { havana: SMALL.concat(HOUSES, ['flats_a']), haiti: HOUSES.concat(SMALL), hialeah: HOUSES.concat(SMALL), lakes: HOUSES, grove: RICH.concat(HOUSES), overtown: SMALL.concat(FLATS), centre: SMALL.concat(FLATS), works: ['cargo', 'packing_house', 'shed_d', 'house_f'] };
  for (let x = -1100, c = 0; x < 5200; x += 13, c++) {
    for (let z = -1990; z < 3700; z += 13) {
      const h = hash(420, x, z); if (h > 0.62 || taken(x, z) || own.has(key(x, z))) continue;
      const list = INFILL[partAt(x, z)]; if (!list) continue;
      const ry = hash(421, x, z) < 0.5 ? 0 : Math.PI, tint = pick(list === INFILL.works ? METAL : WALLS, hash(422, x, z)), name = pick(list, h / 0.62);
      if (put(name, x, z, ry, { tint, room: 2.6 }) || put('house_f', x, z, ry, { tint, room: 2 })) { const b = ry ? -1 : 1; if (hash(423, x, z) < 0.5 && free(x, z, ry, 2, 6.5, 1.6, 2.8)) { free(x, z, ry, 2, 6.5, 1.6, 2.8, true); cars.push(x + 2 * b, z + 6.5 * b, ry, 1 + hash(424, x, z)); } }
    }
    if (c % 40 === 39) yield;
  }
  yield;
  // ---- islands in the bay: villas among palms
  for (let q = 0; q < 2600; q++) {
    const e = 1050 + 2000 * hash(400, q), n = -7300 + 8400 * hash(401, q), a = q % 2 ? e : -2100 + 5300 * hash(402, q), x = -a, z = n, c = coastAt(x, z); if (c < 18 || c > 130 || partAt(x, z) !== 'isle') continue;
    if (c > 26 && hash(403, q) < 0.5) put(n < -2700 ? pick(['stilts0', 'stilts2', 'cottage'], hash(404, q)) : pick(['villa_a', 'villa_b', 'villa_c'], hash(404, q)), x, z, Math.floor(hash(405, q) * 4) * Math.PI / 2, { tint: pick(WALLS, hash(406, q)), room: 5 });
  }
  yield;
  // ---- whatever is still bare: trees, thick on the islands and by the water, thin between the houses
  let count = 0;
  for (let x = -3800; x < 6400; x += 17) {
    for (let z = -7300; z < 5200; z += 17) {
      const px = x + (hash(410, x, z) - 0.5) * 15, pz = z + (hash(411, x, z) - 0.5) * 15; if (coastAt(px, pz) < 7) continue;
      const part = partAt(px, pz); if (part === 'field' || part === 'sea' || part === 'beach' || part === 'farms' || part === 'outer') continue;
      const share = part === 'isle' ? 0.62 : part === 'wild' ? 0.10 : part === 'grove' ? 0.52 : part === 'sands' ? 0.36 : 0.40, h = hash(412, x, z); if (h > share) continue;
      const list = part === 'isle' ? (pz < -2700 ? ['coconut', 'mangrove', 'sea_grape', 'pine', 'almond', 'coconut'] : SHORE) : part === 'wild' ? ['cypress', 'sabal', 'cypress', 'mangrove'] : part === 'grove' ? LEAFY : part === 'sands' ? SHORE : STREET;
      if (free(px, pz, 0, 0, 0, 2.5, 2.5)) tree(pick(list, h / share), px, pz, 0.75 + 0.6 * hash(413, x, z));
    }
    if (++count % 60 === 0) yield;
  }
  // palms and flowers on the grass between a road and its ramps
  for (let x = -4400; x < 5200; x += 9) {
    for (let z = -7300; z < 3200; z += 9) {
      const h = hash(440, x, z); if (h > 0.62) continue; const px = x + (hash(441, x, z) - 0.5) * 8, pz = z + (hash(442, x, z) - 0.5) * 8; if (!green(px, pz) || own.has(key(px, pz))) continue; own.add(key(px, pz));
      if (h < 0.2) trees.push(kind[pick(['royal', 'coconut', 'poinciana', 'sabal', 'royal', 'date_palm'], h / 0.2)], px, groundAt(px, pz), pz, h * 31, 0.8 + 0.4 * hash(443, x, z)); else shrubs.push(Math.floor(((h - 0.2) / 0.42) * SHRUBS.length) % SHRUBS.length, px, groundAt(px, pz), pz, h * 31, 0.9 + 0.8 * hash(444, x, z));
    }
  }
  yield;
  // low green in the open grass beside the roads; too small for a picture, so only near.js shows it
  for (let x = -3800, c = 0; x < 5200; x += 9, c++) {
    for (let z = -7300; z < 4000; z += 9) {
      const h = hash(430, x, z); if (h > 0.34) continue; const px = x + (hash(431, x, z) - 0.5) * 7, pz = z + (hash(432, x, z) - 0.5) * 7; if (!open(px, pz) || !dry(px, pz, 5)) continue;
      const part = partAt(px, pz); if (part === 'field' || part === 'sea' || part === 'wild' || part === 'farms') continue;
      shrubs.push(Math.floor((h / 0.34) * SHRUBS.length), px, groundAt(px, pz), pz, hash(433, x, z) * 6.28, 0.8 + 0.7 * hash(434, x, z));
    }
    if (c % 120 === 119) yield;
  }
  return { names, things, trees, shrubs, streets, lamps, ground, cars, lawn: (x, z) => LAWN[partAt(x, z)] ?? 1 };
}
