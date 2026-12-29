// The rest of Miami: everything between and behind the roads you drive. The districts dress a strip along each road; this file
// lays a street grid over all the land that is left and fills it, block by block, with what stands there in each part of town.
// It is worked out from the map alone, so the city is the same on every drive. near.js and far.js draw it. North of 3700 m
// north.js goes on.
//
// x points west and z north, in metres, as everywhere in the game. Models look along +z, with the front door near z = 0.
import { coastAt, groundAt, marshAt } from '../land.js';
import { hash } from '../util.js';
import { builder, pick } from './builder.js';
import { CONDO, FLATS, HIGH, HOUSES, LEAFY, METAL, MID, MODELS, OFFICE, RICH, SHEDS, SHOPS, SHORE, SHRUBS, SMALL, SPARSE, STREET, TOWERS, WALLS } from './models.js';
import { NORTH, NORTH_LAWN, northPart } from './north.js';

const AVE = 208, STR = 94, HALF = 7, EDGE = NORTH; // avenues run north, streets west; half the width kept free for one, with its pavements

/** Clusters of towers that give every horizon something to look at: east, north, radius, how many, which, how much taller. */
const CENTRES = [
  [-3080, -330, 300, 15, OFFICE, 0.95], [-2850, 2960, 340, 15, OFFICE, 1.0], [-680, 2620, 300, 13, MID.concat(OFFICE), 1], [560, 3560, 430, 26, HIGH, 1.05], [-1330, -120, 210, 10, OFFICE, 0.8], [-1380, 430, 170, 6, MID, 1.1],
  [-4300, 2820, 260, 8, OFFICE, 0.8],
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
  if (n > EDGE || (n > 1930 && e > 2900)) return northPart(e, n);
  if (e > 3000) return 'beach';
  if (n < -2000) return 'isle';
  if (e > 1040 && n < 2900) return 'isle';
  if (e < -3150 && n < -1050) return 'farms';
  if (inBox(e, n, -1000, 960, -1500, 1720)) return 'centre';
  if (e < -5200) return 'outer';
  if (inBox(e, n, -4400, -3450, 60, 1700) || inBox(e, n, -3420, -1800, 1640, 1960)) return 'works';
  if (n > 2080) return e < -3500 ? 'lakes' : e < -1500 ? 'hialeah' : 'haiti';
  if (e > -1700) return n < -250 ? 'grove' : 'overtown';
  return e < -3250 ? 'lakes' : 'havana';
}
const LAWN = { grove: 0, lakes: 0, havana: 1, hialeah: 1, haiti: 1, overtown: 2, works: 2, centre: 2, outer: 1, isle: 0, beach: 2, ...NORTH_LAWN };
export const lawn = (x, z) => LAWN[partAt(x, z)] ?? 1;

/**
 * taken(x, z): true where a road or a district has already put something; green(x, z): true where that is only roadside grass. Returns lists of numbers:
 *   things  [model, x, y, z, turn, wide, high, tint] eight a piece       trees  [kind, x, y, z, turn, size] six a piece
 *   streets [x0, z0, x1, z1, half width, main]                          lamps  [x, y, z, warm]
 *   ground  [x, z, half width, half depth, turn, what]                  walls  [x0, z0, x1, z1, right hand on the land] sea walls
 * used(x, z) says what this half has taken, for the one laid next to it.
 * A generator: it stops for breath now and then, so the caller can spread the work over many frames.
 */
export function* plan(taken, green = () => false) {
  const T = builder(taken), F = T.frame(), { things, trees, cars, kind, open, dry, free, put, tree, pad, used, use } = T, { row, lot, scatter } = F;

  // ---- the airfield
  for (const [a, b, c, d, what] of PAVED) { const x = -(a + b) / 2, z = (c + d) / 2, w = (b - a) / 2, h = (d - c) / 2; pad(x, z, w, h, what === 'runway' ? 3 : 2); free(x, z, 0, 0, 0, w, h, true); }
  for (let e = -3290; e < -2080; e += 52) if (hash(3, e) < 0.86) put(pick(['hangar', 'cargo', 'hangar', 'cargo', 'packing_house'], hash(5, e)), -e, 176, 0, { tint: pick(METAL, hash(4, e)), room: 1 });
  for (let e = -3250; e < -2090; e += 66) if (hash(6, e) < 0.72) { things.push(T.id[pick(['jet_a', 'jet_b', 'freighter', 'jumbo', 'jet_b'], hash(7, e))], -e, groundAt(-e, 246) + 0.05, 248, hash(8, e) < 0.5 ? 0 : Math.PI, 1, 1, 0xffffff); }
  for (let e = -3220; e < -2780; e += 74) for (const n of [960, 1062]) if (hash(9, e, n) < 0.7) things.push(T.id[pick(['jumbo', 'freighter', 'jet_a', 'jumbo'], hash(10, e, n))], -e, groundAt(-e, n) + 0.05, n, n > 1000 ? Math.PI : 0, 1, 1, 0xffffff);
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

  // ---- the streets
  const I0 = Math.ceil(-3800 / AVE), I1 = Math.floor(6500 / AVE), J0 = Math.ceil(-2000 / STR), J1 = Math.ceil(EDGE / STR), wide = (part) => part !== 'field' && part !== 'sea' && part !== 'wild' && part !== 'isle' && part !== 'farms' && part !== 'beach' && !(part in NORTH_LAWN), here = (x, z) => wide(partAt(x, z));
  for (let i = I0; i <= I1; i++) T.street(i * AVE, -2000, 0, 8, Math.ceil((EDGE + 2000) / 8), i % 2 === 0, here);
  yield;
  for (let j = J0; j <= J1; j++) T.street(-3800, j * STR, 8, 0, 1290, j % 5 === 0, here);
  yield;

  // ---- the blocks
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
    for (let z = -1990; z < EDGE; z += 13) {
      const h = hash(420, x, z); if (h > 0.62 || !open(x, z)) continue;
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
    for (let z = -7300; z < EDGE; z += 17) {
      const px = x + (hash(410, x, z) - 0.5) * 15, pz = z + (hash(411, x, z) - 0.5) * 15; if (coastAt(px, pz) < 7) continue;
      const part = partAt(px, pz); if (part === 'field' || part === 'sea' || part === 'beach' || part === 'farms' || part === 'outer' || part in NORTH_LAWN) continue;
      const share = part === 'isle' ? 0.62 : part === 'wild' ? 0.10 : part === 'grove' ? 0.52 : 0.40, h = hash(412, x, z); if (h > share) continue;
      const list = part === 'isle' ? (pz < -2700 ? ['coconut', 'mangrove', 'sea_grape', 'pine', 'almond', 'coconut'] : SHORE) : part === 'wild' ? ['cypress', 'sabal', 'cypress', 'mangrove'] : part === 'grove' ? LEAFY : STREET;
      if (free(px, pz, 0, 0, 0, 2.5, 2.5)) tree(pick(list, h / share), px, pz, 0.75 + 0.6 * hash(413, x, z));
    }
    if (++count % 60 === 0) yield;
  }
  // palms and flowers on the grass between a road and its ramps
  for (let x = -4400; x < 5200; x += 9) {
    for (let z = -7300; z < 3200; z += 9) {
      const h = hash(440, x, z); if (h > 0.62) continue; const px = x + (hash(441, x, z) - 0.5) * 8, pz = z + (hash(442, x, z) - 0.5) * 8; if (!green(px, pz) || used(px, pz) || pz > EDGE) continue; use(px, pz);
      if (h < 0.2) trees.push(kind[pick(['royal', 'coconut', 'poinciana', 'sabal', 'royal', 'date_palm'], h / 0.2)], px, groundAt(px, pz), pz, h * 31, 0.8 + 0.4 * hash(443, x, z)); else T.shrub(Math.floor(((h - 0.2) / 0.42) * SHRUBS.length), px, pz, h * 31, 0.9 + 0.8 * hash(444, x, z));
    }
  }
  yield;
  // low green in the open grass beside the roads; too small for a picture, so only near.js shows it
  for (let x = -3800, c = 0; x < 5200; x += 9, c++) {
    for (let z = -7300; z < EDGE; z += 9) {
      const h = hash(430, x, z); if (h > 0.34) continue; const px = x + (hash(431, x, z) - 0.5) * 7, pz = z + (hash(432, x, z) - 0.5) * 7; if (!open(px, pz) || !dry(px, pz, 5)) continue;
      const part = partAt(px, pz); if (part === 'field' || part === 'sea' || part === 'wild' || part === 'farms' || part in NORTH_LAWN) continue;
      T.shrub(Math.floor((h / 0.34) * SHRUBS.length), px, pz, hash(433, x, z) * 6.28, 0.8 + 0.7 * hash(434, x, z));
    }
    if (c % 120 === 119) yield;
  }
  return T.done();
}
