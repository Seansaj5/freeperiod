// Where every large building of downtown stands. Worked out once from the road network: first a row along each road, facing
// it, then a grid of city blocks behind, tallest around the two centres (downtown by the bay and the banks of Brickell).
import { Chunk } from '../chunk.js';
import { CHUNK } from '../city.js';
import { coastAt } from '../land.js';
import { hash } from '../util.js';

const GLASS = [0xffffff, 0xdfe9f2, 0xf4e6da, 0xe2efe8, 0xece6f0, 0xf5ecd8, 0xd9e4ec, 0xf0e2e0];
const PASTEL = [0xf6dcd4, 0xd8ebe4, 0xf6ead0, 0xdde3f0, 0xf8f3ea, 0xf0d2c2, 0xe9dcea, 0xe4ecd6];
const SHEDS = [0xf3e4d4, 0xd9a58f, 0xa9c4bf, 0xe0c48e, 0xc2c0d2, 0xe8e6e2, 0xd99c94];

// What lines each road. s: from station. set: metres from kerb to front door. gap: between neighbours. sy: how much taller or shorter.
const ROWS = {
  left: [
    { s: 0, set: 13, gap: 5, sy: [0.8, 1.1], use: ['marina', 'brise', 'wedge', 'terrace', 'drum', 'bank'] },
    { s: 420, set: 18, gap: 4, sy: [0.95, 1.2], use: ['needle', 'bands', 'twist', 'pyramid', 'fins', 'site', 'exo', 'theatre', 'twin', 'prisma', 'wedge', 'brise'] },
    { s: 1560, set: 13, gap: 6, sy: [0.75, 1.1], use: ['wedge', 'rowa', 'twin', 'bank', 'theatre', 'drum', 'deco', 'bands'] },
    { s: 1990, set: 13, gap: 6, sy: [0.6, 0.95], use: ['gallery', 'marina', 'rowb', 'twin', 'loft', 'terrace', 'rowa', 'deco'] },
    { s: 2560, set: 13, gap: 6, sy: [0.6, 0.8], use: ['deco', 'rowa', 'loft', 'gallery', 'terrace', 'garage', 'rowb', 'loft'] },
    { s: 2960, set: 11, gap: 9, sy: [0.9, 1.1], use: ['shed', 'depot', 'brewery', 'vault', 'depot', 'shed', 'loft', 'vault'] },
    { s: 4080, set: 11, gap: 14, sy: [0.9, 1], use: ['shed', 'depot', 'vault'] },
    { s: 4240, none: true },
    { s: 7010, set: 13, gap: 6, sy: [0.8, 1.1], use: ['pyramid', 'bank', 'skycourt', 'fins', 'garage', 'exo', 'bands', 'marina', 'site', 'brise', 'rowa', 'wedge', 'prisma', 'drum'] },
    { s: 8300, set: 13, gap: 6, sy: [0.8, 1.15], use: ['skycourt', 'twist', 'bank', 'marina', 'needle', 'terrace', 'fins', 'twin'] },
  ],
  right: [
    { s: 0, none: true },
    { s: 1330, set: 14, gap: 12, sy: [0.8, 1.1], use: ['exo', 'marina', 'twist', 'drum'] },
    { s: 1610, none: true },
    { s: 2150, set: 13, gap: 16, sy: [0.7, 1.05], use: ['marina', 'drum', 'terrace', 'twist', 'twin', 'exo'] },
    { s: 2620, set: 13, gap: 8, sy: [0.6, 0.8], use: ['rowb', 'deco', 'loft', 'garage', 'gallery', 'rowa'] },
    { s: 2960, set: 11, gap: 10, sy: [0.9, 1.1], use: ['depot', 'vault', 'shed', 'loft', 'shed', 'brewery', 'depot'] },
    { s: 4080, none: true },
    { s: 7010, set: 13, gap: 9, sy: [0.75, 1.1], use: ['marina', 'skycourt', 'terrace', 'bank', 'twin', 'bands', 'drum', 'rowb', 'deco', 'exo'] },
    { s: 8360, set: 13, gap: 12, sy: [0.75, 1.1], use: ['marina', 'exo', 'terrace', 'drum', 'twin', 'twist'] },
    { s: 8900, none: true },
  ],
};
/** half width along the road, half depth, and where the front wall is in front of the middle (a paved forecourt may reach further), and how far out from the middle things stand in front. */
export const SIZE = {
  marina: [22, 19, 19], twist: [21, 20, 20], exo: [21, 19, 19], fins: [21, 19, 19], prisma: [22, 21, 21], terrace: [23, 19, 19], skycourt: [25, 16.5, 16], pyramid: [22, 20, 20], drum: [21, 20.2, 20], needle: [20, 20, 20], brise: [24, 18, 14], wedge: [21, 20, 20], twin: [24, 19, 19], bands: [22, 20, 20], site: [22, 20, 20],
  deco: [17.4, 18.5, 12.5, 15.2], garage: [21.6, 17.5, 12, 13.2], bank: [20, 18, 13.6, 16.2], loft: [17.6, 17, 9, 10.2], gallery: [20, 17, 8, 14.2], rowa: [22, 16, 6, 7.2], rowb: [22, 16, 6, 7.2], theatre: [17, 18, 12, 13], shed: [20.6, 16.5, 11, 12.2], vault: [14, 17, 11.5, 13.2], depot: [22.6, 16.5, 10, 11.2], brewery: [21, 17, 14.5, 15.2],
};
const MINE = new Set(['downtown', 'dolphin', 'flagler', 'macarthur']);
export const TALL = ['marina', 'twist', 'exo', 'fins', 'prisma', 'terrace', 'skycourt', 'pyramid', 'drum', 'needle', 'brise', 'wedge', 'twin', 'bands', 'site'];
// which of them stand where: the bay, the banks and the flats by the water each have their own look
const CORE = ['exo', 'fins', 'prisma', 'pyramid', 'needle', 'wedge', 'twist'], BANKS = ['fins', 'pyramid', 'bands', 'wedge', 'brise', 'exo'], BAY = ['marina', 'twin', 'terrace', 'drum', 'twist'];
const rowAt = (list, s) => { let k = list[0]; for (const r of list) if (s >= r.s) k = r; return k; };

/** Calls put(name, x, y, z, ry, sx, sy, sz, color, info) for every building. keep: circles [x, z, r] already spoken for by landmarks. */
export function layout(city, put, keep) {
  const road = city.byId.downtown, taken = keep.map((k) => [...k]), p = {}, chunks = new Map(), chunk = (s) => { const i = Math.floor(road.station(s) / CHUNK); if (!chunks.has(i)) chunks.set(i, new Chunk(road, i, 0)); return chunks.get(i); };
  const foreign = (x, z, r) => { let hit = false; city.around(x, z, r, (q) => { if (!MINE.has(q.id)) hit = true; }); return hit; }; // someone else dresses the ground beside those
  const clash = (x, z, r) => taken.some((t) => (t[0] - x) ** 2 + (t[1] - z) ** 2 < (t[2] + r) ** 2);
  // --- the rows along the boulevard
  for (const side of [-1, 1]) {
    const list = side < 0 ? ROWS.left : ROWS.right; let last = '', n = 0;
    for (let s = 12; s < road.len - 12;) {
      const row = rowAt(list, s); if (row.none) { s += 20; continue; }
      const h = hash(701, Math.round(s), side), use = row.use; let name = use[(n + (h < 0.25 ? 1 : 0)) % use.length]; if (name === last) name = use[(n + 2) % use.length];
      let [w, d, front] = SIZE[name]; const mid = s + w, c = chunk(mid), out = row.set + front;
      const fits = (q) => { c.spot(mid + q * w * 0.55, side, out, p); return coastAt(p.x, p.z) > d + 4 && city.clear(p.x, p.z, d * 0.9 + 3) && !foreign(p.x, p.z, out + d); };
      if (!road.isDeck(mid) && fits(-1) && fits(1)) {
        c.spot(mid, side, out, p); const r = Math.max(w, d) * 0.96;
        if (!clash(p.x, p.z, r * 0.95)) {
          const k = 0.96 + hash(702, mid | 0, side) * 0.08, tall = TALL.includes(name), t = hash(703, mid | 0, side), sy = row.sy[0] + (row.sy[1] - row.sy[0]) * t, colors = tall ? GLASS : ['shed', 'vault', 'depot', 'brewery'].includes(name) ? SHEDS : PASTEL;
          put(name, p.x, p.y - 0.04, p.z, p.h + (side * Math.PI) / 2, k, tall ? sy : 0.95 + t * 0.1, k, colors[Math.floor(hash(704, mid | 0, side) * colors.length)], { s: mid, side, road, front: true });
          taken.push([p.x, p.z, r]); last = name; n++; s = mid + w + row.gap + (n % 4 === 0 ? 12 : 0); continue;
        }
      }
      s += 14;
    }
  }
  // --- the grid behind: samples of every road, to keep clear of them and to know whose ground this is
  const near = [];
  for (const r of city.roads) for (let s = 0; s < r.len; s += 24) { const x = r.xs[s], z = r.zs[s]; if (x > -1200 && x < 2050 && z > -1900 && z < 2500) near.push(x, z, Math.max(r.wallAt(s, 1), r.wallAt(s, -1)), MINE.has(r.id) ? 1 : 0, r.id === 'downtown' ? 1 : 0); }
  const G = 84;
  for (let i = -12; i <= 21; i++) for (let j = -20; j <= 27; j++) {
    const x = i * G - 40, z = j * G + 20, e = -x; if (coastAt(x, z) < 52) continue;
    let room = 1e9, own = 0, far = 1e9; for (let k = 0; k < near.length; k += 5) { const d = Math.hypot(near[k] - x, near[k + 1] - z) - near[k + 2]; if (d < room) { room = d; own = near[k + 3]; } if (near[k + 4] && d < far) far = d; }
    if (room < (own ? 46 : 130) || clash(x, z, 40)) continue;
    const homes = x > 640 && z > -1250 && z < 1520; const h = hash(711, i, j), t = hash(712, i, j), q = hash(713, i, j), turn = Math.floor(hash(714, i, j) * 4) * (Math.PI / 2);
    const core = Math.exp(-((e - 560) ** 2 + (z - 120) ** 2) / 2.2e5) * 1.15, banks = Math.exp(-((e - 150) ** 2 / 3.4e5 + (z + 1190) ** 2 / 0.9e5)) * 1.1, bay = Math.exp(-((e - 700) ** 2 / 0.6e5 + (z - 900) ** 2 / 2.4e5)) * 0.8, k = Math.max(core, banks, bay);
    if (far > 500 && k < 0.5) continue; // nobody can see it
    const tint = PASTEL[Math.floor(q * PASTEL.length)];
    if (k > 0.42 && h < k * 0.95) {
      const own = k === core ? CORE : k === banks ? BANKS : BAY, name = own[Math.floor(q * own.length)]; put('plaza', x, 3.05, z, turn, 1, 1, 1, 0xffffff, {});
      put(name, x, 3.1, z, turn, 0.95, (0.62 + 0.62 * k) * (0.86 + t * 0.3), 0.95, GLASS[Math.floor(t * GLASS.length)], { deep: true });
    } else if (k > 0.3) put('high0', x, 3.05, z, turn, 1, 0.8 + t * 0.5, 1, tint, {});
    else if (k > 0.12 || far < 130 && t < 0.18) put(h < 0.5 ? 'mid0' : 'mid1', x, 3.05, z, turn, 1, 0.8 + t * 0.4, 1, tint, {});
    else put(homes ? ['homes0', 'homes1', 'homes0', 'low0', 'mid0'][Math.floor(h * 5)] : ['low0', 'low1', 'homes1', 'low0'][Math.floor(h * 4)], x, 3.05, z, turn, 1, homes ? 1 : 0.9 + t * 0.25, 1, tint, {});
  }
  return taken;
}

// ---------------------------------------------------------------- landmarks

/** [name, road, station, side, metres from the kerb to its middle, extra turn, radius to keep clear (0: nothing builds there anyway), options] */
const SIGHTS = [
  ['docks', 'downtown', 150, 1, 114, 0, 0], ['fountain', 'downtown', 96, 1, 36, 0, 0], ['shell', 'downtown', 232, 1, 56, 0, 0], ['docks', 'downtown', 330, 1, 104, 0, 0], ['fountain', 'downtown', 340, 1, 34, 0, 0], ['market', 'downtown', 425, 1, 38, 0, 0], ['wheel', 'downtown', 522, 1, 86, 0, 0],
  ['beacon', 'downtown', 1190, -1, 40, 0, 27], ['arena', 'downtown', 1246, 1, 55, 0, 50], ['halls', 'downtown', 1868, -1, 42, 0, 46], ['museum', 'downtown', 2112, 1, 34, 0, 34], ['docks', 'downtown', 2320, 1, 162, 0, 0], ['docks', 'downtown', 1480, 1, 118, 0, 0], ['docks', 'downtown', 8640, 1, 214, 0, 0], ['docks', 'downtown', 7800, 1, 186, 0, 0],
  ['liner', 'macarthur', 2110, -1, 208, 0, 0], ['terminal', 'macarthur', 2110, -1, 138, Math.PI, 0], ['liner', 'macarthur', 1880, 1, 180, Math.PI, 0], ['freighter', 'macarthur', 2205, 1, 188, 0, 0],
  ['tanks', 'macarthur', 1866, -1, 62, 0, 0], ['tanks', 'macarthur', 2330, -1, 74, 0, 0], ['dock', 'macarthur', 1985, -1, 40, 0, 0], ['dock', 'macarthur', 2060, -1, 40, 0, 0], ['dock', 'macarthur', 2210, -1, 42, 0, 0], ['dock', 'macarthur', 1950, 1, 40, 0, 0], ['terminal', 'macarthur', 1868, 1, 116, Math.PI, 0],
  ...[2050, 2112, 2174, 2236, 2298].map((s) => ['crane', 'macarthur', s, 1, 146, Math.PI / 2, 0]),
];
const PLACES = [['ballpark', -1330, 330, 1.2, 112], ['liner', 1190, -640, 1.45, 0]]; // east, north, turn, keep clear
/** Landmarks and the port. Returns the circles the other buildings must keep out of. */
export function sights(city, put) {
  const keep = [], p = {};
  for (const [name, id, s, side, out, turn, r] of SIGHTS) { const road = city.byId[id]; road.toWorld(s, side * (road.wallAt(s, side) + out), p); put(name, p.x, 3.1, p.z, p.h + (side * Math.PI) / 2 + turn, 1, 1, 1, 0xffffff, {}); if (r) keep.push([p.x, p.z, r]); }
  for (const [name, e, n, turn, r] of PLACES) { put(name, -e, 3.1, n, turn, 1, 1, 1, 0xffffff, {}); if (r) keep.push([-e, n, r]); }
  // containers wherever the port has room, in straight lanes
  const road = city.byId.macarthur;
  for (let s = 1830; s < 2400; s += 31) for (const side of [-1, 1]) for (let out = 24; out < 124; out += 31) {
    const h = hash(741, s, out * side); road.toWorld(s, side * (road.wallAt(s, side) + out), p);
    if (h < 0.16 || coastAt(p.x, p.z) < 24 || !city.clear(p.x, p.z, 16) || SIGHTS.some(([n, id, at, sd, o]) => id === 'macarthur' && sd === side && Math.abs(at - s) < (n === 'crane' ? 12 : n === 'terminal' ? 62 : 48) && Math.abs(o - out) < (n === 'crane' ? 34 : 38))) continue;
    put(h > 0.88 ? 'straddle' : 'stack' + Math.floor(h * 47) % 2, p.x, 3.05, p.z, p.h + (h < 0.5 ? 0 : Math.PI), 1, 1, 1, 0xffffff, {});
  }
  return keep;
}

// ---------------------------------------------------------------- the people mover

const SETBACK = 10.6; // its track runs this far inside the kerb of the boulevard
/** Two lines: a loop round the core that keeps the boulevard company, and a shuttle that crosses high over it. */
export function mover(city, put) {
  const road = city.byId.downtown, at = (s, side, out) => { const p = road.toWorld(s, side * (road.wallAt(s, side) + out), {}); return [p.x, p.z]; }, keep = [], lines = [];
  const loop = [[-502, -442], at(560, -1, SETBACK), ...[640, 720, 800, 880, 960, 1040, 1120, 1200, 1260].map((s) => at(s, -1, SETBACK)), at(1318, -1, SETBACK), [-502, 314]], span = [[-420, 398], [-770, 398], at(1391, -1, 12), at(1391, 1, 40)];
  loop[1][1] = -442; loop[11][1] = 314;
  for (const [pts, closed] of [[loop, true], [span, false]]) {
    // round the corners, then a point every metre
    const P = [], n = pts.length; for (let i = 0; i < n; i++) { const B = pts[i], A = pts[(i + n - 1) % n], C = pts[(i + 1) % n]; if (!closed && (i === 0 || i === n - 1)) { P.push(B); continue; } const la = Math.hypot(B[0] - A[0], B[1] - A[1]), lc = Math.hypot(C[0] - B[0], C[1] - B[1]), k = Math.min(30, la * 0.45, lc * 0.45), a = [B[0] + ((A[0] - B[0]) * k) / la, B[1] + ((A[1] - B[1]) * k) / la], c = [B[0] + ((C[0] - B[0]) * k) / lc, B[1] + ((C[1] - B[1]) * k) / lc]; for (let j = 0; j <= 10; j++) { const u = j / 10, v = 1 - u; P.push([v * v * a[0] + 2 * u * v * B[0] + u * u * c[0], v * v * a[1] + 2 * u * v * B[1] + u * u * c[1]]); } }
    if (closed) P.push(P[0]); const path = [P[0]]; for (let i = 1, left = 0; i < P.length; i++) { const [x0, z0] = P[i - 1], [x1, z1] = P[i], l = Math.hypot(x1 - x0, z1 - z0); for (let q = 1 - left; q <= l; q++) path.push([x0 + ((x1 - x0) * q) / l, z0 + ((z1 - z0) * q) / l]); left = (left + l) % 1; }
    lines.push({ path, closed });
    for (let i = 0; i + 13 < path.length; i += 13) { const a = path[i], b = path[i + 13], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, ry = Math.atan2(b[0] - a[0], b[1] - a[1]); put('track', x, 3.1, z, ry, 1, 1, Math.hypot(b[0] - a[0], b[1] - a[1]) / 26 * 1.03, 0xffffff, {}); if (i % 26 === 0 && city.clear(x, z, 2.6)) put('column', x, 3.1, z, ry, 1, 1, 1, 0xffffff, {}); }
  }
  const stop = (x, z, ry) => put('station', x, 3.1, z, ry, 1, 1, 1, 0xffffff, {}), a = road.toWorld(1000, -(road.wallAt(1000, -1) + SETBACK), {}), b = road.toWorld(1391, road.wallAt(1391, 1) + 24, {});
  stop(a.x, a.z, a.h); stop(b.x, b.z, b.h + Math.PI / 2);
  for (const [s, side] of [[560, -1], [1318, -1], [1391, -1], [1391, 1]]) for (const o of [18, 34, 50]) keep.push([...at(s, side, o), 7]); keep.push([...at(1000, -1, 40), 21]);
  return { lines, keep };
}
