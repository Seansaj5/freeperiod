// Where there is land and how high it stands. Sea level is 0. The map is mostly flat, like Florida: city ground sits just
// under the streets, beaches slope into the water and the Everglades are half pond.
import { GROUND, mapPlan } from './city.js';
import { hash, lerp, smooth } from './util.js';

// Coast of the mainland, east and north in metres. It runs on past the end of the map in the north and the west, as the city does.
const MAINLAND = [[950, -1330], [985, -900], [990, -450], [935, 250], [965, 900], [1000, 1450], [980, 2300], [760, 3300], [900, 4300], [800, 5400], [900, 7600], [-15000, 7600], [-15000, -2200], [-6600, -1900], [-5400, -2150], [-4500, -2050],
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
const SANDS = [[3400, 1860], [3420, 2600], [3380, 3600], [3440, 5000], [3400, 7600], [3700, 7600], [3690, 5000], [3720, 3600], [3690, 2400], [3670, 1860]];
// Loose islands: east, north, radius.
const BLOBS = [[2330, -2230, 190], [2560, -2080, 130], [1080, -2240, 90], [-150, -2300, 150], [-60, -2150, 100], [2060, 760, 80], [1700, -560, 120], [1900, -640, 110], [3080, -2250, 90],
  [-1650, -4080, 120], [-1960, -4420, 170], [-450, -4400, 200], [250, -4750, 260], [560, -4600, 180], [900, -5350, 150], [-200, -5750, 140], [1500, -4200, 170], [2850, -4300, 130], [2760, -5300, 170], [650, -7000, 160], [-1500, -6500, 150]];
/** The Everglades: ponds and sawgrass away from the road. */
const MARSH = [[-4300, 1500], [-3700, 700], [-3700, -900], [-3300, -1650], [-1900, -2900], [-1900, -5200], [-5000, -5200], [-15000, -3000], [-15000, 1900], [-5000, 1900]];

const X0 = -4500, Z0 = -7400, CELL = 25, NX = 446, NZ = 564; // x is -east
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
  for (const shape of [MAINLAND, SANDS]) polygon(shape.map(([e, n]) => [-e, n]));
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

/** Height of the bare ground or sea bed, before any road is laid on it. Below 0 is under water. */
export function groundAt(x, z) {
  const c = coastAt(x, z);
  let y = c > 0 ? 0.15 + (GROUND - 0.3) * smooth(0, 30, c) : Math.max(-7, c * 0.17);
  const m = c > 0 ? marshAt(x, z) : 0;
  if (m > 0) y = lerp(y, 1.5 - 2.7 * noise(x / 46, z / 46, 5), m);
  return y;
}
/** The same, but dry land right beside a road through the marsh (roads there stand on a bank). */
export const isLand = (x, z) => coastAt(x, z) > 6;
