// Where there is land and how high it stands. Sea level is 0. The map is mostly flat, like Florida: city ground sits just
// under the streets, beaches slope into the water and the Everglades are half pond.
import { GROUND, mapPlan } from './city.js';
import { hash, lerp, smooth } from './util.js';

// Coast of the mainland, east and north in metres. It runs on past the end of the map in the north and the west, as the city does.
const MAINLAND = [[950, -1330], [985, -900], [990, -450], [935, 250], [965, 900], [1000, 1450], [980, 2300], [960, 3000], [1250, 3700], [1800, 4500], [2380, 5200], [2560, 5800], [2600, 6300], [2560, 6500], [2620, 7060], [2880, 7200], [2940, 8000], [2900, 9000], [2950, 10000], [2900, 11600], [2960, 15100], [-15000, 15100], [-15000, -2200], [-6600, -1900], [-5400, -2150], [-4500, -2050],
  [-3600, -1720], [-2900, -1850], [-2300, -1560], [-1500, -1500], [-1150, -1640], [-560, -1680], [100, -1620], [560, -1640], [820, -1560]];
// Land that follows a road, from one point on it to another: half width in metres on each side.
const ISLES = [
  { road: 'keys', from: [2280, -3700], to: [-1120, -3620], w: 170 },
  { road: 'keys', from: [-1180, -3860], to: [-1140, -4560], w: 130 },
  { road: 'keys', from: [-960, -5000], to: [-915, -5480], w: 120 },
  { road: 'keys', from: [1330, -6345], to: [2240, -5420], w: 150 },
  { road: 'keys', from: [2290, -5080], to: [2290, -3700], w: 190 },
  { road: 'macarthur', from: [2290, 500], to: [1960, 420], w: 120 },
  { road: 'macarthur', from: [1700, 280], to: [1290, -20], w: 170 },
  { road: 'venetian', from: [1500, 1100], to: [1680, 1112], w: 105 },
  { road: 'venetian', from: [1870, 1120], to: [2060, 1128], w: 105 },
  { road: 'venetian', from: [2230, 1120], to: [2400, 1105], w: 100 },
  { road: 'cardsound', from: [-3060, -1370], to: [-2250, -2800], w: 150 },
  { road: 'krome', from: [-2250, -4900], to: [-4180, -1500], w: 170 },
];
// The barrier island goes on north of Miami Beach.
const SANDS = [[2990, 1840], [3030, 2100], [3100, 2380], [3125, 2560], [3200, 2800], [3245, 3000], [3262, 3230], [3212, 3420], [3212, 3560], [3254, 3660], [3256, 3900], [3204, 4010], [3204, 4160], [3252, 4270], [3254, 4570], [3208, 4690], [3212, 4850], [3258, 4970], [3252, 5230], [3225, 5500], [3240, 5700], [3380, 6330],
  [3720, 6330], [3705, 5750], [3688, 5450], [3676, 5000], [3674, 4480], [3700, 4290], [3738, 4100], [3740, 3600], [3722, 3200], [3650, 2950], [3590, 2700], [3570, 2560], [3590, 2350], [3650, 2100], [3670, 1860]]; // coves for the marinas, and an ocean you can see from the road
// Beyond the inlet of Port Everglades: the island Fort Lauderdale Beach stands on.
const LASOLAS = [[3330, 6760], [3170, 7300], [3160, 8400], [3180, 9600], [3170, 11600], [3190, 15100], [3700, 15100], [3700, 11600], [3712, 9600], [3700, 8400], [3790, 7400], [3800, 6760]];
// Water cut into the land, as lines of [east, north] with half a width: the New River, and the canals between the isles.
const CANALS = [
  { w: 30, pts: [[3000, 8560], [2450, 8640], [1980, 9060], [1560, 9270], [1180, 9130], [700, 9060], [200, 9220], [-600, 9000], [-1500, 9200]] },
  { w: 27, pts: [[2900, 2545], [3800, 2555]] }, // the old inlet between Bal Harbour and Sunny Isles, under both roads of A1A
  ...[2830, 2690, 2550, 2410].map((e) => ({ w: 23, pts: [[e, 9130], [e, 9950]] })), { w: 26, pts: [[2380, 9130], [3000, 9130]] }, { w: 26, pts: [[2380, 9950], [3000, 9950]] },
];
// More of the same behind the houses, far from any road: the finger canals of Rio Vista and Coral Ridge, the lagoon behind Fort Lauderdale
// Beach, the Middle River and the two lakes of Hollywood. js/horizon/north.js builds the houses, sea walls and docks along them.
export const BACKWATERS = [
  ...[7420, 7565, 7710, 7855, 8000, 8145, 8290].map((n, i) => ({ w: 23, pts: [[3000, n], [i & 1 ? 2070 : 1960, n]] })),
  { w: 23, pts: [[3330, 8800], [3330, 7560], [3090, 7560]] }, { w: 23, pts: [[3330, 8800], [3090, 8800]] },
  ...[10175, 10320, 10465, 10610, 10755, 10900].map((n, i) => ({ w: 23, pts: [[3000, n], [i & 1 ? 2290 : 2180, n]] })),
  { w: 30, pts: [[3000, 11250], [2300, 11180], [1700, 11480], [900, 11330], [200, 11600]] },
  { w: 78, pts: [[1960, 5130], [2010, 5150]] }, { w: 24, pts: [[1960, 5130], [2420, 4980]] }, { w: 70, pts: [[1660, 4800], [1700, 4830]] }, { w: 24, pts: [[1660, 4800], [2120, 4660]] },
];
// Loose islands: east, north, radius.
const BLOBS = [[2330, -2230, 190], [2560, -2080, 130], [1080, -2240, 90], [-150, -2300, 150], [-60, -2150, 100], [2060, 760, 80], [1700, -560, 120], [1900, -640, 110], [3080, -2250, 90],
  [-1650, -4080, 120], [-1960, -4420, 170], [-450, -4400, 200], [250, -4750, 260], [560, -4600, 180], [900, -5350, 150], [-200, -5750, 140], [1500, -4200, 170], [2850, -4300, 130], [2760, -5300, 170], [650, -7000, 160], [-1500, -6500, 150]];
/** The Everglades: ponds and sawgrass away from the road. */
const MARSH = [[-4300, 1500], [-3700, 700], [-3700, -900], [-3300, -1650], [-1900, -2900], [-1900, -5200], [-5000, -5200], [-15000, -3000], [-15000, 1900], [-5000, 1900]];

const X0 = -4500, Z0 = -7400, CELL = 25, NX = 446, NZ = 901; // x is -east
let field = null;

function inside(poly, x, z) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if (poly[i][1] > z !== poly[j][1] > z && x < ((poly[j][0] - poly[i][0]) * (z - poly[i][1])) / (poly[j][1] - poly[i][1]) + poly[i][0]) c = !c;
  return c;
}
const segment = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u); };

/** Signed distance to the coast on a grid: positive on land. */
function survey() {
  const F = new Float32Array(NX * NZ).fill(-400), { roads } = mapPlan();
  const stamp = (x0, x1, z0, z1, fn) => {
    const i0 = Math.max(0, Math.floor((x0 - X0) / CELL)), i1 = Math.min(NX - 1, Math.ceil((x1 - X0) / CELL)), j0 = Math.max(0, Math.floor((z0 - Z0) / CELL)), j1 = Math.min(NZ - 1, Math.ceil((z1 - Z0) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const v = fn(X0 + i * CELL, Z0 + j * CELL), k = j * NX + i; if (v > F[k]) F[k] = v; }
  };
  const polygon = (poly) => {
    const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]), R = 200;
    stamp(Math.min(...xs) - R, Math.max(...xs) + R, Math.min(...zs) - R, Math.max(...zs) + R, (x, z) => {
      let d = 1e9;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) d = Math.min(d, segment(x, z, poly[i], poly[j]));
      return inside(poly, x, z) ? d : -d;
    });
  };
  for (const shape of [MAINLAND, SANDS, LASOLAS]) polygon(shape.map(([e, n]) => [-e, n]));
  { // Miami Beach: everything inside its loop, plus a strip outside: wide sand where the road runs south along the ocean, parks on the bay
    const r = roads.find((q) => q.id === 'beach'), poly = [];
    for (let i = 0; i < r.len; i += 48) { const h = Math.atan2(r.xs[i + 1] - r.xs[i], r.zs[i + 1] - r.zs[i]), out = lerp(52, 104, smooth(0.3, 0.8, -Math.cos(h))) + 9 * Math.sin(i * 0.009); poly.push([r.xs[i] + Math.cos(h) * out, r.zs[i] - Math.sin(h) * out]); }
    polygon(poly);
  }
  for (const { road, from, to, w } of ISLES) {
    const r = roads.find((q) => q.id === road), near = ([e, n]) => { let b = 1e12, at = 0; for (let i = 0; i < r.len; i += 4) { const q = (r.xs[i] + e) ** 2 + (r.zs[i] - n) ** 2; if (q < b) { b = q; at = i; } } return at; };
    const a = near(from); let b = near(to); if (b < a) b += r.len;
    for (let i = a; i < b; i += 40) {
      const A = [r.xs[i % r.len], r.zs[i % r.len]], k = Math.min(b, i + 40) % r.len, B = [r.xs[k], r.zs[k]], R = w * (0.86 + 0.28 * hash(77, i / 40 | 0, r.index)) + 90;
      stamp(Math.min(A[0], B[0]) - R, Math.max(A[0], B[0]) + R, Math.min(A[1], B[1]) - R, Math.max(A[1], B[1]) + R, (x, z) => w - segment(x, z, A, B) + 11 * Math.sin(x * 0.021) * Math.cos(z * 0.017));
    }
  }
  for (const [e, n, R] of BLOBS) stamp(-e - R - 90, -e + R + 90, n - R - 90, n + R + 90, (x, z) => { const a = Math.atan2(z - n, x + e); return R * (0.8 + 0.2 * Math.sin(3 * a + e) + 0.1 * Math.sin(5 * a + n)) - Math.hypot(x + e, z - n); });
  for (const { w, pts } of [...CANALS, ...BACKWATERS]) for (let i = 1; i < pts.length; i++) { // the only shapes that take land away
    const A = [-pts[i - 1][0], pts[i - 1][1]], B = [-pts[i][0], pts[i][1]], R = w + 60, at = (v, o, n) => Math.min(n - 1, Math.max(0, Math.round((v - o) / CELL)));
    for (let j = at(Math.min(A[1], B[1]) - R, Z0, NZ); j <= at(Math.max(A[1], B[1]) + R, Z0, NZ); j++) for (let q = at(Math.min(A[0], B[0]) - R, X0, NX); q <= at(Math.max(A[0], B[0]) + R, X0, NX); q++) { const k = j * NX + q; F[k] = Math.min(F[k], segment(X0 + q * CELL, Z0 + j * CELL, A, B) - w); }
  }
  return F;
}

/** Metres to the shore: positive on land, negative at sea. Good to about 10 m. */
export function coastAt(x, z) {
  const F = field || (field = survey()), u = Math.min(NX - 1.001, Math.max(0, (x - X0) / CELL)), v = Math.min(NZ - 1.001, Math.max(0, (z - Z0) / CELL)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * NX + i;
  return lerp(lerp(F[k], F[k + 1], a), lerp(F[k + NX], F[k + NX + 1], a), b);
}

/** The whole grid behind coastAt(), for the sea's shader. */
export const coastField = () => ({ data: field || (field = survey()), nx: NX, nz: NZ, x0: X0, z0: Z0, cell: CELL });

const noise = (x, z, seed) => {
  const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j);
  return lerp(lerp(hash(seed, i, j), hash(seed, i + 1, j), u), lerp(hash(seed, i, j + 1), hash(seed, i + 1, j + 1), u), v);
};
const MARSHX = MARSH.map(([e, n]) => [-e, n]);
/** 0 on dry ground, up to 1 deep in the Everglades. */
export function marshAt(x, z) {
  if (!inside(MARSHX, x, z)) return 0;
  let d = 1e9;
  for (let i = 0, j = MARSHX.length - 1; i < MARSHX.length; j = i++) d = Math.min(d, segment(x, z, MARSHX[i], MARSHX[j]));
  return Math.min(1, d / 140);
}

const QUAY = 50, QX = -3500, QZ = 3700, QW = 101, QH = 197; let quay = null;
/** North of Miami the bay and the canals end in sea walls, not in sand, away from the roads: 0 a sloping bank, 1 a wall (built by js/horizon). */
export function quayAt(x, z) {
  if (z < QZ || x < QX || x > QX + (QW - 1) * QUAY || z > QZ + (QH - 1) * QUAY) return 0;
  if (!quay) {
    quay = new Float32Array(QW * QH).fill(1);
    for (const r of mapPlan().roads) for (let s = 0; s < r.len; s += 25) if (r.zs[s] > QZ - 300) {
      const R = 200, i0 = Math.max(0, Math.ceil((r.xs[s] - R - QX) / QUAY)), i1 = Math.min(QW - 1, Math.floor((r.xs[s] + R - QX) / QUAY)), j0 = Math.max(0, Math.ceil((r.zs[s] - R - QZ) / QUAY)), j1 = Math.min(QH - 1, Math.floor((r.zs[s] + R - QZ) / QUAY));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * QW + i, d = Math.hypot(QX + i * QUAY - r.xs[s], QZ + j * QUAY - r.zs[s]); quay[k] = Math.min(quay[k], smooth(140, R, d)); }
    }
  }
  const u = Math.min(QW - 1.001, (x - QX) / QUAY), v = Math.min(QH - 1.001, (z - QZ) / QUAY), i = Math.floor(u), j = Math.floor(v), k = j * QW + i, a = u - i;
  return lerp(lerp(quay[k], quay[k + 1], a), lerp(quay[k + QW], quay[k + QW + 1], a), v - j);
}
/** Where land meets water, as short lines [x0, z0, x1, z1] with the land on the right hand. */
export function coastLine(z0 = QZ, z1 = 13500) {
  const F = field || (field = survey()), out = [], L = 0.5, at = (i, j) => F[j * NX + i] + L;
  for (let j = Math.floor((z0 - Z0) / CELL); j < Math.min(NZ - 1, (z1 - Z0) / CELL); j++) for (let i = 0; i < NX - 1; i++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1), n = (a > 0) + (b > 0) + (c > 0) + (d > 0); if (n === 0 || n === 4) continue;
    const P = [], x = X0 + i * CELL, z = Z0 + j * CELL;
    if (a > 0 !== b > 0) P.push([x + (CELL * a) / (a - b), z]); if (b > 0 !== c > 0) P.push([x + CELL, z + (CELL * b) / (b - c)]); if (d > 0 !== c > 0) P.push([x + (CELL * d) / (d - c), z + CELL]); if (a > 0 !== d > 0) P.push([x, z + (CELL * a) / (a - d)]);
    for (let q = 0; q + 1 < P.length; q += 2) { const [p, r] = [P[q], P[q + 1]], dx = r[0] - p[0], dz = r[1] - p[1], gx = b + c - a - d, gz = c + d - a - b; out.push(-dz * gx + dx * gz >= 0 ? [...p, ...r] : [...r, ...p]); }
  }
  return out;
}

/** Height of the bare ground or sea bed, before any road is laid on it. Below 0 is under water. */
export function groundAt(x, z) {
  const c = coastAt(x, z);
  let y = c > 0 ? 0.15 + (GROUND - 0.3) * smooth(0, c < 30 ? 30 - 22 * quayAt(x, z) : 30, c) : Math.max(-7, c * 0.17);
  const m = c > 0 ? marshAt(x, z) : 0;
  if (m > 0) y = lerp(y, 1.5 - 2.7 * noise(x / 46, z / 46, 5), m);
  return y;
}
/** The same, but dry land right beside a road through the marsh (roads there stand on a bank). */
export const isLand = (x, z) => coastAt(x, z) > 6;
