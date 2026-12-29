// What lies north of Miami: North Miami and Miami Gardens, Aventura, Hollywood and Dania, Fort Lauderdale between its canals, Wilton
// Manors, Pompano, and the barrier island all the way up. The same kind of list as plan.js makes, laid out neighbourhood by
// neighbourhood, each with a grid of streets of its own. The airport and the port belong to js/kits/fl-port.js.
import { coastAt, coastLine, groundAt, quayAt } from '../land.js';
import { mapPlan } from '../city.js';
import { hash } from '../util.js';
import { builder, pick } from './builder.js';
import { CONDO, FLATS, HIGH, HOUSES, LEAFY, METAL, MID, OFFICE, RICH, SHEDS, SHOPS, SHORE, SHRUBS, SMALL, SPARSE, STREET, TOWERS, WALLS } from './models.js';

export const NORTH = 3700; // where Miami's own plan stops
const TOP = 15000, WEST = -6500, Q = Math.PI / 2;
const inBox = (e, n, a, b, c, d) => e > a && e < b && n > c && n < d;
/** Is there a road within so many metres? 0: within 350, 1: 800, 2: 1500, 3: 2500, 4: further. Looked up in squares of 100 m. */
const FAR = 100, FX = -4500, FZ = 500, FW = 112, FH = 146, RINGS = [350, 800, 1500, 2500]; let rings = null;
function ring(x, z) {
  if (!rings) {
    rings = new Uint8Array(FW * FH).fill(4);
    for (const r of mapPlan().roads) for (let s = 0; s < r.len; s += 200) {
      if (r.zs[s] < FZ - 2500) continue; const a = (r.xs[s] - FX) / FAR, b = (r.zs[s] - FZ) / FAR;
      for (let j = Math.max(0, Math.floor(b - 25)); j <= Math.min(FH - 1, b + 25); j++) for (let i = Math.max(0, Math.floor(a - 25)); i <= Math.min(FW - 1, a + 25); i++) { const d = Math.hypot(i + 0.5 - a, j + 0.5 - b) * FAR, q = RINGS.findIndex((R) => d < R), k = j * FW + i; if (q >= 0 && q < rings[k]) rings[k] = q; }
    }
  }
  const i = Math.floor((x - FX) / FAR), j = Math.floor((z - FZ) / FAR); return i < 0 || j < 0 || i >= FW || j >= FH ? 4 : rings[j * FW + i];
}
/** The airport: runways and terminals stand there already. */
export const AIRPORT = [1250, 2350, 5800, 6750];
/** What the districts have built away from the roads. East, north, radius: the guitar hotel and its lagoon, the stadium, the fairground,
 *  the interchange; in Fort Lauderdale the towers behind the street, those on the south bank, the theatre and the museum. */
export const KEPT = [[765, 5752, 110], [742, 5640, 70], [352, 6030, 135], [1074, 5770, 115], [500, 4930, 330],
  ...[[1424, 9378], [1262, 9706], [1255, 9352], [1118, 9338], [1420, 9700], [990, 9640], [1235, 9790], [1096, 9698], [1462, 9800], [1236, 9040], [1440, 9105], [1130, 9010]].map((p) => [...p, 42]),
  ...[[1060, 9022], [1012, 9018], [966, 9012], [680, 9015]].map((p) => [...p, 26]), [932, 9196, 45], [972, 9341, 45]];
/** Whole grounds, as outlines: the tanks and the port with the airport's edge, the Coast Guard (both as CLAIMED in kits/fl-port-plan.js), the park and dunes on the inlet. */
export const GROUNDS = [[[1240, 5990], [2440, 5990], [2560, 6240], [2660, 6240], [2660, 6540], [3090, 6540], [3090, 6910], [2300, 6890], [2190, 6860], [1600, 6830], [1450, 6800], [1240, 6620]], [[3240, 5980], [3400, 5980], [3420, 6340], [3330, 6340]], [[3345, 6884], [3650, 6884], [3650, 7396], [3345, 7396]]];
/** Is a point inside an outline? */
export const within = (e, n, P) => { let hit = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > n !== P[j][1] > n && e < ((P[j][0] - P[i][0]) * (n - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) hit = !hit; return hit; };
/** The same for what is long. Metres to either side, then the points it runs through: the New River and its banks, the railway, its station, the street over the drawbridge. */
export const LANES = [[62, [[1560, 9270], [1180, 9130], [700, 9060], [642, 9080]]], [12, [[770, 10100], [770, 9300], [768, 9070], [760, 8700], [772, 8300], [790, 8000], [770, 7800], [690, 7500], [600, 7150], [500, 6800], [440, 6400], [400, 5900]]], [30, [[764, 8745], [764, 8835]]], [14, [[1381, 8874], [1381, 9470]]]];
/** Golf courses: boxes of blocks with fairways instead of houses. */
const GOLF = [[-3000, -2350, 7400, 7990], [-1560, -900, 10500, 10960], [1010, 1560, 7060, 7460], [-2500, -1900, 5700, 6150]];
/** Aventura follows the shore of the bay, which runs north-east here: its corner and how far it is turned. */
const SLANT = [-1250, 3700, Math.atan2(-1130, 1500)], sc = Math.cos(SLANT[2]), ss = Math.sin(SLANT[2]);
const inland = (e, n) => (-e - SLANT[0]) * sc - (n - SLANT[1]) * ss;

/** Which part of town a point is in. */
export function northPart(e, n) {
  if (coastAt(-e, n) < 20) return 'sea';
  if (e > 2985) return n < 6500 ? 'sunny' : n < 9640 ? 'harbor' : 'galt';
  if (inBox(e, n, ...AIRPORT)) return 'runways';
  if (n > 13500 || e < -3600 || ring(-e, n) > 3) return 'faraway';
  if (n < 5200) return e > 740 && inland(e, n) < 780 ? 'aventura' : inBox(e, n, -900, 560, 3700, 4240) ? 'glades95' : 'gardens';
  if (e > 2350 && n > 5900 && n < 6915) return 'docks';
  if (n < 6830) return e < -1250 ? 'miramar' : e > 780 && n > 5800 ? 'dania' : 'hollywood';
  if (n < 9680) {
    if (e < 780) return 'plantation';
    return e > 1850 && n > 7275 && n < 8500 ? 'rio' : e > 2375 && n > 9130 ? 'isles' : 'harbordale';
  }
  if (n < 11700) return e > 2130 && n < 11130 ? (n < 9990 && e > 2375 ? 'isles' : 'ridge') : 'manors';
  return 'pompano';
}
/** 0 lawns, 1 small yards, 2 concrete; also the list of parts this file fills. */
export const NORTH_LAWN = { sunny: 1, harbor: 0, galt: 1, runways: 0, faraway: 1, aventura: 1, glades95: 2, gardens: 1, docks: 2, miramar: 0, dania: 2, hollywood: 0, plantation: 0, rio: 0, isles: 0, harbordale: 1, ridge: 0, manors: 0, pompano: 1 };

/** Clusters of towers: east, north, radius, how many, which, how much taller. */
const CENTRES = [
  [1500, 9790, 235, 15, HIGH.concat(OFFICE), 0.98], [1330, 9010, 230, 9, MID.concat(['skycourt', 'brise']), 0.85], [1330, 4120, 330, 17, HIGH.concat(CONDO), 0.9], [1790, 5420, 280, 11, MID.concat(['skycourt', 'condo_b']), 0.85],
  [-960, 4180, 260, 8, OFFICE, 0.75], [-2300, 5340, 260, 6, OFFICE, 0.65], [-420, 7520, 260, 9, OFFICE, 0.7], [-1900, 9560, 280, 8, OFFICE, 0.75], [560, 11080, 300, 11, OFFICE, 0.75], [2520, 12750, 260, 9, CONDO, 0.72], [-1500, 12500, 300, 7, OFFICE, 0.7], [1300, 13250, 260, 7, MID, 1],
];
const TOWN = HOUSES.concat(SMALL, FLATS), LEISURE = ['royal', 'coconut', 'royal', 'date_palm', 'sabal', 'fan_palm'], PALMY = LEAFY.concat(['royal', 'coconut', 'sabal', 'royal']), STRIP = ['shops_a', 'shops_b', 'shops_c', 'sh_laundry', 'sh_bodega', 'shops_a', 'sh_records'], PALE = [0xfaf4ea, 0xf4ead8, 0xf3e2a9, 0xf2c8a2, 0xd6e8df, 0xffffff];
const NARROW = ['house_f2', 'house_e', 'house_a', 'house_f2', 'house_c', 'house_f', 'flats_b', 'house_h'];
const BOATS = ['yacht_b', 'sport', 'cruiser', 'console', 'yacht_b', 'sail_a', 'sport', 'yacht_a', 'sail_b'];

/**
 * The neighbourhoods. F: the frame of the grid [x, z, turn]; ave, str: metres between streets across and along; u, v: how far the
 * grid reaches; every: how many streets from one main street to the next; big: the same for the avenues; block: what fills one.
 */
const QUARTERS = [
  { parts: ['gardens', 'glades95'], F: [0, 0, 0], ave: 208, str: 94, u: [-1300, 3640], v: [3666, 5264], every: 5, big: 2, block: gardens },
  { parts: ['aventura'], F: SLANT, ave: 196, str: 98, u: [-196, 784], v: [-490, 2646], every: 4, big: 2, block: aventura },
  { parts: ['hollywood', 'miramar', 'dania'], F: [0, 5200, 0], ave: 184, str: 90, u: [-2760, 3680], v: [0, 1710], every: 4, big: 3, block: hollywood },
  { parts: ['harbordale', 'docks'], F: [-1836, 6940, 0], ave: 176, str: 92, u: [-1056, 1056], v: [-92, 2760], every: 5, big: 3, block: harbordale },
  { parts: ['rio'], F: [-2960, 7347.5, 0], ave: 545, str: 145, u: [0, 1090], v: [0, 1160], every: 9, big: 9, block: canals },
  { parts: ['ridge'], F: [-2960, 10102.5, 0], ave: 410, str: 145, u: [0, 820], v: [-145, 1160], every: 9, big: 9, block: canals },
  { parts: ['isles'], F: [-2900, 9950, Q], ave: 410, str: 140, u: [0, 820], v: [-140, 560], every: 9, big: 9, block: canals },
  { parts: ['harbor'], F: [-3424, 9480, Q], ave: 430, str: 186, u: [-430, 2580], v: [-186, 372], every: 9, big: 9, block: canals },
  { parts: ['plantation'], F: [0, 6830, 0], ave: 224, str: 104, u: [-896, 3584], v: [0, 2912], every: 5, big: 2, block: suburb },
  { parts: ['manors'], F: [0, 9684, 0], ave: 192, str: 90, u: [-2880, 3648], v: [0, 2070], every: 5, big: 3, block: suburb },
  { parts: ['pompano'], F: [0, 11700, 0], ave: 240, str: 112, u: [-3120, 3600], v: [0, 1792], every: 4, big: 2, block: pompano },
  { parts: ['galt'], F: [-3560, 14980, Q], ave: 260, str: 172, u: [0, 5460], v: [-172, 516], every: 9, big: 9, block: galt },
  { parts: ['sunny'], F: [-3650, 6500, Q], ave: 310, str: 107, u: [0, 4650], v: [0, 535], every: 9, big: 9, block: sunny },
  { parts: ['faraway'], F: [0, 0, 0], ave: 208, str: 94, u: [-3120, 6448], v: [3666, 14946], every: 5, big: 2, block: faraway },
];

/** before(x, z): ground the other half has taken. Otherwise as plan(). */
export function* north(taken, green = () => false, before = () => false) {
  const T = builder((x, z) => taken(x, z) || before(x, z)), { things, trees, cars, kind, open, free, put, tree, used, use } = T;
  { const [a, b, c, d] = AIRPORT; free(-(a + b) / 2, (c + d) / 2, 0, 0, 0, (b - a) / 2, (d - c) / 2, true); }
  for (const [e, n, r] of KEPT) for (let a = -r; a <= r; a += 3) for (let b = -r; b <= r; b += 3) if (a * a + b * b < r * r) use(a - e, n + b);
  for (const P of GROUNDS) { const E = P.map((p) => p[0]), N = P.map((p) => p[1]); for (let e = Math.min(...E); e <= Math.max(...E); e += 3) for (let n = Math.min(...N); n <= Math.max(...N); n += 3) if (within(e, n, P)) use(-e, n); }
  for (const [w, pts] of LANES) for (let i = 1; i < pts.length; i++) { const [e, n] = pts[i - 1], de = pts[i][0] - e, dn = pts[i][1] - n, l = Math.hypot(de, dn); for (let s = -w; s <= l + w; s += 3) for (let v = -w; v <= w; v += 3) { const o = Math.max(0, -s, s - l); if (o * o + v * v < w * w) use(-(e + (de * s - dn * v) / l), n + (dn * s + de * v) / l); } }

  // ---- landmarks and towers first: they need the most room
  put('ballpark', 1890, 4660, 0, { room: 4 }); { const F = T.frame(); for (const [u, v, w, d] of [[1890, 4506, 130, 38], [1890, 4814, 130, 38], [1734, 4660, 36, 104], [2046, 4660, 36, 104]]) F.lot(u, v, w, d, 700); }
  for (const [i, [e, n, R, count, list, tall]] of CENTRES.entries()) {
    let left = count;
    for (let q = 0; q < count * 16 && left; q++) {
      const a = hash(740 + i, q) * 6.283, r = R * Math.sqrt(hash(760 + i, q)), x = Math.round((-e + Math.cos(a) * r) / 58) * 58, z = Math.round((n + Math.sin(a) * r) / 52) * 52, core = 1.2 - 0.55 * (r / R);
      if (put(pick(list, hash(780 + i, q)), x, z, Math.floor(hash(781, i, q) * 4) * Q, { k: 0.95 + 0.1 * hash(782, i, q), high: tall * core * (0.84 + 0.32 * hash(783, i, q)), tint: pick(TOWERS, hash(784, i, q)), room: 5 })) left--;
    }
    yield;
  }
  // the ocean front: a wall of condominiums, their backs to the street
  const front = (n, e, turn, list, low, more, seed) => put(pick(list, hash(seed, n, e)), -e, n + 12 * hash(seed + 1, n, e), turn, { high: low + more * hash(seed + 2, n, e), tint: pick(TOWERS, hash(seed + 3, n, e)), room: 3 });
  for (let n = 9700; n < 14900; n += 84) { const far = n > 12600 ? 0.62 : 1; if (hash(790, n) < 0.9) front(n, 3618, -Q, n % 3 ? CONDO : CONDO.concat(['resort_b']), 0.5 * far, 0.6 * far, 791); if (hash(795, n) < 0.55) front(n + 30, 3496, Q, MID.concat(['condo_b', 'block_b', 'low_a']), 0.6, 0.45, 796); }
  for (let n = 1960; n < 6300; n += 66) for (const [e, turn] of [[3655, -Q], [3448, Q], [3180, Q]]) if (hash(800, n, e) < 0.8) front(n, e, turn, n < 4300 ? CONDO : MID.concat(CONDO), 0.55, 0.6, 801);
  for (let n = 6900; n < 9500; n += 92) if (hash(810, n) < 0.7) front(n, 3478, Q, MID.concat(['condo_b', 'condo_a', 'block_b', 'low_a']), 0.6, 0.4, 811);
  yield;

  // ---- the streets, all of them before the first house
  const in_ = (q) => { const S = new Set(q.parts); return (x, z) => z < TOP && S.has(northPart(-x, z)) && (z > NORTH || x < -2900); };
  for (const q of QUARTERS) {
    const at = (q.at = T.frame(q.F)), { ave, str, u, v } = q, here = (q.here = in_(q)); q.I = [Math.round(u[0] / ave), Math.round(u[1] / ave)]; q.J = [Math.round(v[0] / str), Math.round(v[1] / str)];
    if (q.every < 9) for (let i = q.I[0]; i <= q.I[1]; i++) if (i % q.big === 0) at.street(i * ave, v[0], 0, 8, Math.round((v[1] - v[0]) / 8), true, here);
    for (let j = q.J[0]; j <= q.J[1]; j++) { at.street(u[0], j * str, 8, 0, Math.round((u[1] - u[0]) / 8), j % q.every === 0 && q.every < 9, here); if (j % 20 === 19) yield; }
    for (let i = q.I[0]; i <= q.I[1]; i++) if (i % q.big || q.every > 8) at.street(i * ave, v[0], 0, 8, Math.round((v[1] - v[0]) / 8), q.block === galt && i === 0, here);
    yield;
  }
  // ---- the blocks
  for (const q of QUARTERS) {
    const { ave, str, at, I, J } = q, S = new Set(q.parts), HALF = 8;
    for (let i = I[0]; i < I[1]; i++) {
      for (let j = J[0]; j < J[1]; j++) {
        const B = { T, at, i, j, str, ua: i * ave + HALF, ub: (i + 1) * ave - HALF, va: j * str + HALF - 1, vb: (j + 1) * str - HALF + 1 }; B.um = (B.ua + B.ub) / 2; B.vm = (B.va + B.vb) / 2;
        const x = at.X(B.um, B.vm), z = at.Z(B.um, B.vm); B.e = -x; B.n = z; B.far = ring(x, z); T.thin = B.far > 2 ? 0.55 : B.far > 1 ? 0.8 : 1; T.sparse = B.far > 2; B.part = northPart(-x, z); if (z < NORTH && x > -2900) continue;
        if (!S.has(B.part)) { if (q.block !== canals && q.block !== galt) continue; B.part = q.parts[0]; } // the middle of a block of these is water
        B.h = hash(720 + QUARTERS.indexOf(q), i, j); B.main = q.every > 8 ? 0 : j % q.every === 0 ? -1 : (j + 1) % q.every === 0 ? 1 : 0; B.S = B.va + 6; B.N = B.vb - 6;
        q.block(B);
      }
      if ((i & 1) === 0) yield;
    }
    yield;
  }

  // ---- gaps between what the districts built and the new blocks: one more building wherever one fits
  const FILL = { gardens: TOWN, glades95: SHEDS.concat(FLATS), aventura: MID.concat(FLATS), hollywood: HOUSES.concat(SMALL, FLATS), miramar: HOUSES, dania: SHEDS.concat(SMALL), docks: SHEDS.concat(['tank_farm']), harbordale: SMALL.concat(HOUSES, FLATS), rio: RICH.concat(SMALL), isles: RICH.concat(SMALL), harbor: RICH.concat(FLATS), plantation: HOUSES.concat(SMALL), ridge: RICH.concat(SMALL), manors: HOUSES.concat(SMALL), sunny: FLATS.concat(RICH, ['block_b', 'low_a']), galt: FLATS.concat(SMALL) };
  for (let x = -3760, c = 0; x < 1300; x += 13, c++) {
    for (let z = x < -2900 ? 1900 : NORTH; z < 10000; z += 13) {
      if (ring(x, z)) continue; const h = hash(820, x, z); if (h > 0.62 || !open(x, z)) continue;
      const part = northPart(-x, z), list = FILL[part]; if (!list || golf(-x, z)) continue;
      const ry = hash(821, x, z) < 0.5 ? 0 : Math.PI, tint = pick(part === 'dania' || part === 'docks' || part === 'glades95' ? METAL : WALLS, hash(822, x, z)), small = part === 'sunny' || part === 'aventura' ? 'low_a' : pick(NARROW, hash(825, x, z));
      if (put(pick(list, h / 0.62), x, z, ry, { tint, room: 2.6 }) || put(small, x, z, ry, { tint, room: 2 }) || put(pick(NARROW, hash(826, x, z)), x, z, ry, { tint, room: 2 })) { const b = ry ? -1 : 1; if (hash(823, x, z) < 0.5 && free(x, z, ry, 2, 6.5, 1.6, 2.8)) { free(x, z, ry, 2, 6.5, 1.6, 2.8, true); cars.push(x + 2 * b, z + 6.5 * b, ry, 1 + hash(824, x, z)); } }
    }
    if (c % 20 === 19) yield;
  }
  yield;
  yield* waterside(T);

  // ---- whatever is still bare: trees. A tree is drawn up to 2.6 km from the eye, so far from every road there is no need for any
  T.thinner = (x, z) => [1, 1, 0.8, 0.45, 0][ring(x, z)];
  const share = { rio: 0.6, isles: 0.5, ridge: 0.55, harbor: 0.55, harbordale: 0.5, plantation: 0.45, manors: 0.52, hollywood: 0.46, miramar: 0.42, gardens: 0.40, aventura: 0.44, sunny: 0.42, galt: 0.34, dania: 0.3, docks: 0.2, glades95: 0.34, pompano: 0.26, faraway: 0 };
  const leaf = { sunny: SHORE, galt: SHORE, harbor: SHORE.concat(['royal', 'almond']), aventura: LEISURE, docks: SPARSE, dania: SPARSE, rio: PALMY, isles: PALMY, ridge: PALMY };
  for (let x = -3750, c = 0; x < 3700; x += 17, c++) {
    for (let z = x < -2900 ? 1900 : NORTH; z < 13500; z += 17) {
      const h = hash(830, x, z); if (h > 0.6) continue;
      const px = x + (hash(831, x, z) - 0.5) * 15, pz = z + (hash(832, x, z) - 0.5) * 15; if (!open(px, pz)) continue;
      const c_ = coastAt(px, pz); if (c_ < 7) continue; const part = c_ < 20 ? (px < -2985 ? 'sunny' : 'manors') : northPart(-px, pz), s = (share[part] || 0) * T.thinner(px, pz); if (h > s) continue;
      if (free(px, pz, 0, 0, 0, 2.5, 2.5)) tree(pick(leaf[part] || STREET, h / s), px, pz, 0.75 + 0.6 * hash(833, x, z));
    }
    if (c % 30 === 29) yield;
  }
  yield;
  // palms and flowers on the grass between a road and its ramps
  for (let x = -3900, c = 0; x < 900; x += 9, c++) {
    for (let z = x < -2900 ? 700 : NORTH; z < 9700; z += 9) {
      const h = hash(840, x, z); if (h > 0.62) continue; const px = x + (hash(841, x, z) - 0.5) * 8, pz = z + (hash(842, x, z) - 0.5) * 8; if (pz < NORTH && px > -2900) continue; if (!green(px, pz) || used(px, pz) || before(px, pz)) continue; use(px, pz);
      if (h < 0.2) trees.push(kind[pick(LEISURE, h / 0.2)], px, groundAt(px, pz), pz, h * 31, 0.8 + 0.4 * hash(843, x, z)); else T.shrub(Math.floor(((h - 0.2) / 0.42) * SHRUBS.length), px, pz, h * 31, 0.9 + 0.8 * hash(844, x, z));
    }
    if (c % 60 === 59) yield;
  }
  yield;
  // low green, only where a road comes close enough to see it
  for (let x = -3800, c = 0; x < 1700; x += 9, c++) {
    for (let z = x < -2900 ? 1900 : NORTH; z < 10200; z += 9) {
      const h = hash(850, x, z); if (h > 0.34 || ring(x, z) > 1) continue; const px = x + (hash(851, x, z) - 0.5) * 7, pz = z + (hash(852, x, z) - 0.5) * 7; if (!open(px, pz) || !T.dry(px, pz, 5) || inBox(-px, pz, ...AIRPORT)) continue;
      T.shrub(Math.floor((h / 0.34) * SHRUBS.length), px, pz, hash(853, x, z) * 6.28, 0.8 + 0.7 * hash(854, x, z));
    }
    if (c % 60 === 59) yield;
  }
  return T.done();
}

const golf = (e, n) => GOLF.some((g) => inBox(e, n, ...g));

// ---------------------------------------------------------------- what fills a block

const rows = (B, list, o = {}) => { B.at.row(list, B.ua, B.ub, B.S, Math.PI, { gap: 4.2, seed: 730, trees: PALMY, yard: true, ...o }); B.at.row(list, B.ua, B.ub, B.N, 0, { gap: 4.2, seed: 750, trees: PALMY, yard: true, ...o }); };
/** Shops, a mall or a filling station along the main street of a block. Says which side they are on: -1 south, 1 north, 0 none. */
function high(B, list = SHOPS) {
  const { at, main, ua, ub, um, S, N, i, j } = B; if (!main) return 0;
  const v = main < 0 ? S : N, ry = main < 0 ? Math.PI : 0, b = ry ? 1 : -1, h = hash(731, i, j);
  if (h < 0.30) { at.put('mall', um - 30, v + 20 * b, ry, { tint: pick(PALE, hash(732, i, j)) }); at.put('mall', um + 26, v + 20 * b, ry, { tint: pick(PALE, hash(733, i, j)) }); at.lot(um, v + 6 * b, Math.min(74, (ub - ua) / 2 - 4), 8, 734); if (hash(735, i, j) < 0.6) at.put('gas', ub - 16, v + 8 * b, ry); }
  else if (h < 0.42) { at.put('motel', um - 24, v + 14 * b, ry, { tint: pick(WALLS, hash(736, i, j)) }); at.put('gas', um + 34, v + 8 * b, ry); at.lot(um + 62, v + 8 * b, 14, 10, 737); }
  else { at.row(list, ua, ub, v - 4 * b, ry, { gap: 0.8, seed: 738, fill: 0.9 }); if (hash(739, i, j) < 0.6) at.lot(um, v + 16 * b, Math.min(60, (ub - ua) / 2 - 6), 5, 741); }
  return main;
}
/** A school, a church, a park or a water tower now and then. True if the block is used up. */
function special(B) {
  const { at, h, ua, ub, um, va, vb, vm, S } = B;
  if (h > 0.972) { at.put('water_tower', ub - 22, vm, 0); at.scatter(LEAFY, ua, ub - 40, va, vb, 12, 0.6, 742); return true; }
  if (h > 0.945) { at.put('school', um - 36, S + 4, Math.PI, { tint: pick(WALLS, (h - 0.945) * 36) }); at.lot(um + 42, vm, 36, 18, 743); at.scatter(STREET, ua, ub, va, vb, 16, 0.5, 744); return true; }
  if (h > 0.92) { at.put('church', um, S + 2, Math.PI, { tint: 0xfaf4ea }); at.lot(um - 52, vm, 24, 20, 745); at.scatter(LEAFY, ua, ub, va, vb, 15, 0.55, 746); return true; }
  if (h > 0.895) { at.pad(um, vm, 20, 12, 6); at.pad(um + 40, vm, 9, 15, 8); at.free(um, vm, 20, 12, true); at.free(um + 40, vm, 9, 15, true); at.scatter(PALMY, ua, ub, va, vb, 13, 0.62, 747); return true; } // a park with a green and a court
  return false;
}
/** A lake, or a straight canal behind the houses. */
function water(B, lakes, ditch) {
  const { at, h, i, j, ua, ub, um, vm, str } = B, W = (ub - ua) / 2;
  if (ditch && Math.abs(j) % 6 === 3) { if (at.free(um, vm, W + 2, 6)) { at.free(um, vm, W + 6, 6, true); at.pad(um, vm, W + 9, 5.5, 7); } } else if (hash(748, i, j) < lakes && h < 0.89 && at.free(um, vm, W * 0.68, str * 0.16)) { at.free(um, vm, W * 0.66, str * 0.15, true); at.pad(um, vm, W * 0.66, str * 0.15, 4); }
}
/** Fairways: long lawns between rows of trees, sand and a pond. */
function links(B) {
  const { at, i, j, ua, ub, va, vb, um, vm } = B, h = hash(749, i, j);
  if (h < 0.4) { at.pad(um + 30, vm + 8, 34, 12, 4); at.free(um + 30, vm + 8, 36, 14, true); }
  at.pad(um - 50, vm, 9, 8, 6); at.free(um - 50, vm, 10, 9, true); for (const [a, b] of [[-66, 12], [-36, -12], [70, -18]]) { at.pad(um + a, vm + b, 6, 4, 5); at.free(um + a, vm + b, 6, 4, true); }
  for (const v of [va + 4, vb - 4]) at.scatter(LEAFY.concat(['royal', 'sabal']), ua, ub, v - 4, v + 4, 10, 0.72, 751); at.scatter(LEAFY, ua, ub, va, vb, 34, 0.35, 752);
}

function gardens(B) {
  const { at, h, ua, ub, um, va, vb, vm, S } = B;
  if (B.part === 'glades95') { // sheds and offices round the big interchange
    if (h < 0.62) { at.row(SHEDS, ua, ub, vm + 6, h < 0.3 ? 0 : Math.PI, { gap: 9, tint: METAL, seed: 753, fill: 0.92 }); at.lot(um - 40, va + 8, 44, 7, 754); at.lot(um + 50, vb - 8, 40, 7, 755); } else if (h < 0.8) { at.put('hotel_tall', um - 40, vm, 0, { tint: pick(TOWERS, h * 9) }); at.lot(um + 30, vm, 44, 24, 756); } else at.lot(um, vm, 78, 26, 757);
    at.scatter(SPARSE, ua, ub, va, vb, 22, 0.4, 758); return;
  }
  if (golf(B.e, B.n)) return links(B); if (special(B)) return;
  water(B, 0.08, false); const m = high(B), mix = h < 0.3 ? SMALL.concat(FLATS) : h < 0.7 ? TOWN : HOUSES, o = { gap: 3.6, seed: 760, trees: LEAFY.concat(STREET), yard: true };
  if (m >= 0) at.row(mix, ua, ub, S, Math.PI, o); if (m <= 0) at.row(mix, ua, ub, B.N, 0, { ...o, seed: 770 });
}
function aventura(B) {
  const { at, h, ua, ub, um, va, vb, vm, S, N } = B;
  if (ua < 200) { // along the bay: towers in gardens
    for (const u of [um - 44, um + 44]) at.put(pick(CONDO.concat(['drum', 'marina']), hash(761, Math.round(u), Math.round(vm))), u, vm + 8, Q * 2, { high: 0.5 + 0.55 * hash(762, Math.round(u), Math.round(vm)), tint: pick(TOWERS, h * 3 % 1), room: 3 });
    at.pad(um, va + 14, 9, 5, 9); at.lot(um, vb - 7, 60, 5, 763); at.scatter(LEISURE, ua, ub, va, vb, 13, 0.6, 764); return;
  }
  if (h < 0.24) { at.put('mall', um - 30, vm - 6, Math.PI, { tint: pick(PALE, h * 4) }); at.put('mall', um + 28, vm - 6, Math.PI, { tint: 0xfaf4ea }); at.lot(um, S - 2, 76, 7, 765); at.lot(um, N - 2, 76, 8, 766); } else if (h < 0.48) { at.row(MID, ua, ub, S + 5, Math.PI, { gap: 12, tint: TOWERS, seed: 767, fill: 0.88 }); at.lot(um, vb - 12, 72, 10, 768); } else if (h < 0.56) { at.put('car_park', um - 40, vb, 0); at.lot(um + 40, vm, 38, 24, 769); } else { at.row(FLATS, ua, ub, S, Math.PI, { gap: 5, seed: 771, trees: LEISURE, yard: true }); at.row(FLATS.concat(['block_b']), ua, ub, N, 0, { gap: 5, seed: 772, trees: LEISURE, yard: true }); }
  at.scatter(LEISURE.concat(['oak']), ua, ub, va, vb, 19, 0.5, 773);
}
function hollywood(B) {
  const { at, h, ua, ub, um, va, vb, vm, S, N } = B;
  if (B.part === 'dania') { if (h < 0.7) { at.row(SHEDS, ua, ub, vm + 6, h < 0.36 ? 0 : Math.PI, { gap: 8, tint: METAL, seed: 774 }); at.lot(um, va + 8, 70, 7, 775); } else at.lot(um, vm, 72, 26, 776); at.scatter(SPARSE, ua, ub, va, vb, 24, 0.34, 777); return; }
  if (golf(B.e, B.n)) return links(B); if (special(B)) return;
  if (B.part === 'miramar') { water(B, 0.3, true); const m = high(B, STRIP); for (const [v, ry, s] of [[S, Math.PI, -1], [N, 0, 1]]) if (m !== s) at.row(HOUSES.concat(['house_g', 'house_b']), ua, ub, v, ry, { gap: 4.4, seed: 778 + s, trees: STREET, yard: true, pools: 0.4 }); return; }
  if (Math.hypot(B.e - 1790, B.n - 5420) < 330) { at.row(MID.concat(SHOPS), ua, ub, S + 2, Math.PI, { gap: 5, tint: PALE, seed: 779, fill: 0.9 }); at.row(MID.concat(FLATS), ua, ub, N - 2, 0, { gap: 6, tint: PALE, seed: 780, fill: 0.85 }); at.scatter(LEISURE, ua, ub, va, vb, 18, 0.5, 781); return; } // round the circle downtown
  const m = high(B, STRIP), old = B.e > 1300 ? RICH.concat(HOUSES) : HOUSES.concat(SMALL, ['flats_a']); water(B, 0.05, false);
  for (const [v, ry, s] of [[S, Math.PI, -1], [N, 0, 1]]) if (m !== s) at.row(old, ua, ub, v, ry, { gap: 4, seed: 782 + s, trees: PALMY, yard: true, tint: PALE });
}
function harbordale(B) {
  const { at, h, ua, ub, um, va, vb, vm, S, N } = B;
  if (B.part === 'docks') { if (h < 0.5) at.row(SHEDS, ua, ub, vm + 6, 0, { gap: 8, tint: METAL, seed: 784 }); else if (h < 0.75) { at.put('tank_farm', um - 44, vm, 0); at.put('tank_farm', um + 10, vm, 0); } else at.lot(um, vm, 70, 28, 785); at.scatter(SPARSE, ua, ub, va, vb, 26, 0.3, 786); return; }
  if (golf(B.e, B.n)) return links(B);
  const d = Math.hypot(B.e - 1400, B.n - 9350); // the closer to downtown the higher
  if (d < 520) { if (h < 0.5) { at.row(MID, ua, ub, S + 4, Math.PI, { gap: 9, tint: TOWERS, seed: 787, fill: 0.9 }); at.row(MID.concat(FLATS), ua, ub, N - 3, 0, { gap: 8, tint: TOWERS, seed: 788, fill: 0.8 }); } else if (h < 0.62) { at.put('car_park', um - 34, vb, 0); at.lot(um + 38, vm, 34, 24, 789); } else { at.row(FLATS.concat(['block_b', 'low_a']), ua, ub, S, Math.PI, { gap: 5, seed: 790, trees: PALMY, yard: true }); at.row(STRIP.concat(FLATS), ua, ub, N, 0, { gap: 3, seed: 791 }); } at.scatter(PALMY, ua, ub, va, vb, 17, 0.5, 792); return; }
  if (special(B)) return; const m = high(B, STRIP), mix = B.e > 1850 ? RICH.concat(FLATS) : SMALL.concat(HOUSES, FLATS);
  for (const [v, ry, s] of [[S, Math.PI, -1], [N, 0, 1]]) if (m !== s) at.row(mix, ua, ub, v, ry, { gap: 3.8, seed: 793 + s, trees: PALMY, yard: true });
  at.scatter(PALMY, ua, ub, vm - 6, vm + 6, 12, 0.6, 795);
}
function canals(B) { // houses with their backs to the water, and a boat for everyone
  rows(B, RICH.concat(['house_g', 'house_b', 'house_a', 'villa_b']), { gap: 5, pools: 0.55, tint: PALE }); B.at.scatter(PALMY, B.ua, B.ub, B.va, B.vb, 15, 0.42, 796);
}
function suburb(B) {
  const { at, h, ua, ub, um, va, vb, vm, S, N } = B, west = B.part === 'plantation';
  if (golf(B.e, B.n)) return links(B); if (special(B)) return;
  if (B.e > 200 && h < 0.1 && west) { at.row(SHEDS, ua, ub, vm + 6, 0, { gap: 9, tint: METAL, seed: 797 }); at.lot(um, va + 8, 70, 7, 798); return; } // workshops beside the highway
  water(B, west ? 0.24 : 0.06, west); const m = high(B, h < 0.5 ? STRIP : SHOPS), mix = west ? HOUSES.concat(RICH) : B.e > 1200 ? RICH.concat(HOUSES, SMALL) : HOUSES.concat(SMALL, ['flats_a', 'flats_b']);
  for (const [v, ry, s] of [[S, Math.PI, -1], [N, 0, 1]]) if (m !== s) at.row(mix, ua, ub, v, ry, { gap: west ? 5 : 4, seed: 799 + s, trees: west ? STREET.concat(LEAFY) : PALMY, yard: true, pools: west ? 0.45 : 0.24 });
  at.scatter(LEAFY, ua, ub, vm - 5, vm + 5, 14, 0.45, 801);
}
function pompano(B) {
  const { at, h, ua, ub, um, va, vb, vm, S, N } = B;
  if (h < 0.16) { at.row(SHEDS, ua, ub, vm + 6, 0, { gap: 10, tint: METAL, seed: 802 }); at.lot(um, va + 9, 80, 7, 803); } else if (h < 0.24) at.lot(um, vm, 90, 30, 804); else if (h < 0.34) { at.pad(um, vm, 80, 20, 4); at.free(um, vm, 82, 22, true); at.scatter(LEAFY, ua, ub, va, vb, 22, 0.6, 805); } else { at.row(TOWN, ua, ub, S, Math.PI, { gap: 9, seed: 806, trees: STREET, fill: 0.8 }); at.row(TOWN, ua, ub, N, 0, { gap: 9, seed: 807, trees: STREET, fill: 0.8 }); }
  at.scatter(LEAFY, ua, ub, va, vb, 30, 0.4, 808);
}
function galt(B) {
  const { at, h, ua, ub, S, N, j, n } = B, thin = n > 12500; if (j < 0) { at.row(FLATS.concat(['block_b']), ua, ub, N, 0, { gap: 16, seed: 809, trees: SHORE, tint: PALE }); return; }
  if (thin && h < 0.4) return at.scatter(SHORE, ua, ub, B.va, B.vb, 24, 0.5, 811);
  at.row(j ? RICH.concat(FLATS) : MID.concat(FLATS), ua, ub, S, Math.PI, { gap: 6, seed: 812, trees: SHORE, tint: PALE, yard: true }); at.row(j ? RICH : FLATS, ua, ub, N, 0, { gap: 6, seed: 813, trees: SHORE, tint: PALE, yard: true }); at.scatter(SHORE, ua, ub, B.va, B.vb, 24, 0.4, 814);
}
function sunny(B) { // what the two roads leave over of the island: lanes with small hotels and old beach houses
  const { at, ua, ub, S, N, h } = B, mix = h < 0.45 ? FLATS.concat(['block_b']) : FLATS.concat(RICH, HOUSES);
  at.row(mix, ua, ub, S, Math.PI, { gap: 4, seed: 819, trees: SHORE, tint: PALE, yard: true }); at.row(mix, ua, ub, N, 0, { gap: 4, seed: 821, trees: SHORE, tint: PALE, yard: true });
}
function faraway(B) { // only what still shows from a long way off
  const { at, h, ua, ub, um, va, vb, vm, S } = B;
  if (h < 0.07) at.put(pick(MID, hash(815, B.i, B.j)), um, vm, 0, { tint: pick(TOWERS, h * 10) }); else if (h < 0.42) at.row(FLATS.concat(HOUSES), ua + 14, ub - 14, S, Math.PI, { gap: 13, seed: 816 }); else if (h < 0.55) at.row(SHEDS, ua, ub, vm, 0, { gap: 10, tint: METAL, seed: 817 }); else if (h < 0.62) { at.pad(um, vm, 60, 18, 4); at.free(um, vm, 62, 20, true); }
  if (B.far < 4) at.scatter(LEAFY, ua, ub, va, vb, 30, 0.5, 818);
}

// ---------------------------------------------------------------- the water's edge

/** Sea walls along the bay and the canals, with landings and boats where people live by the water. */
function* waterside(T) {
  let n = 0;
  for (const [x0, z0, x1, z1] of coastLine()) { // the land is on the right hand
    if (++n % 600 === 0) yield;
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2, e = -x, l = Math.hypot(x1 - x0, z1 - z0); if (l < 2 || z < NORTH || z > 13500 || e < -1500 || quayAt(x, z) < 0.9) continue;
    const dx = (x1 - x0) / l, dz = (z1 - z0) / l, ix = -dz, iz = dx; // ix, iz: inland
    if (!T.open(x + ix * 5, z + iz * 5) || !T.open(x - ix * 5, z - iz * 5) || (e > 2985 && z < 6900 && z > 6250)) continue; // the port's mouth has rocks
    T.walls.push(x0, z0, x1, z1);
    const part = northPart(e + -ix * 24, z + iz * 24), rich = part === 'rio' || part === 'isles' || part === 'ridge' || part === 'harbor', h = hash(860, Math.round(x), Math.round(z)); if (l < 14 || h > (rich ? 0.62 : part === 'aventura' || part === 'harbordale' ? 0.3 : 0.14)) continue;
    const y = 0.55, ry = Math.atan2(ix, iz), at = (a, b) => [x + dx * a + ix * b, z + dz * a + iz * b], lying = ry + Q * (h * 37 % 1 < 0.5 ? 1 : -1), boat = pick(BOATS, (h * 91) % 1), narrow = coastAt(...at(0, -34)) > -12;
    const by = at(boat === 'yacht_a' ? 9 : 6, narrow ? -5.5 : -9), free = (a, b) => T.open(...at(a, b)); if (!free(0, -9) || !free(6, -18) || !free(-6, -9) || !free(15, -9) || !T.open(by[0], by[1])) continue; // a district has its own boats here
    { const [px, pz] = at(0, 0.6); T.things.push(T.id.landing, px, y, pz, ry, narrow ? 0.62 : 1, 1, 0xffffff); }
    { const [px, pz] = by; T.things.push(T.id[boat === 'yacht_a' && narrow ? 'yacht_b' : boat], px, 0, pz, narrow ? lying : ry + (h < 0.3 ? Math.PI : 0), 1, 1, 0xffffff); }
  }
  yield;
}
