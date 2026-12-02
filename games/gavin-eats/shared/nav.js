// Walk grids for the bots: one per body size (food fits under tables and through the play tunnel, Gavin doesn't).
// A 0.5 m grid over the whole map, A* with 8 neighbours, and the path pulled tight.
import { BOUNDS, roomAt } from './map.js';
import { fits } from './move.js';

export const CELL = 0.5;
const W = Math.round((BOUNDS.x1 - BOUNDS.x0) / CELL), H = Math.round((BOUNDS.z1 - BOUNDS.z0) / CELL);
const cache = new Map();

export const cellOf = (x, z) => [Math.floor((x - BOUNDS.x0) / CELL), Math.floor((z - BOUNDS.z0) / CELL)];
export const centre = (i, j) => [BOUNDS.x0 + (i + 0.5) * CELL, BOUNDS.z0 + (j + 0.5) * CELL];

/** The grid for a body of radius r and height h (made once). ok[j * W + i] = 1 if it can stand there on the floor. */
export function navGrid(map, r, h) {
  const key = r + ':' + h;
  let g = cache.get(key);
  if (g && g.map === map) return g;
  const ok = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const [x, z] = centre(i, j);
    ok[j * W + i] = fits(map, x, 0, z, r + 0.05, h, true) ? 1 : 0;
  }
  g = { map, ok, W, H, r, h };
  cache.set(key, g);
  return g;
}

export const walkable = (g, x, z) => { const [i, j] = cellOf(x, z); return i >= 0 && j >= 0 && i < W && j < H && g.ok[j * W + i] === 1; };

/** Nearest walkable cell centre to x, z (searching outwards a few metres), or null. */
export function nearestOpen(g, x, z, maxR = 8) {
  const [ci, cj] = cellOf(x, z);
  for (let rad = 0; rad <= maxR / CELL; rad++) {
    let best = null, bd = Infinity;
    for (let j = cj - rad; j <= cj + rad; j++) for (let i = ci - rad; i <= ci + rad; i++) {
      if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== rad) continue;
      if (i < 0 || j < 0 || i >= W || j >= H || !g.ok[j * W + i]) continue;
      const [px, pz] = centre(i, j), d = (px - x) ** 2 + (pz - z) ** 2;
      if (d < bd) { bd = d; best = [px, pz]; }
    }
    if (best) return best;
  }
  return null;
}

/** Can a straight walk from a to b stay on walkable cells? */
export function clearLine(g, ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (CELL * 0.5));
  for (let k = 1; k <= n; k++) { const t = k / n; if (!walkable(g, ax + (bx - ax) * t, az + (bz - az) * t)) return false; }
  return true;
}

// a small binary heap of cell indices keyed by f
class Heap {
  constructor() { this.a = []; this.f = []; }
  push(i, f) { const a = this.a, fs = this.f; a.push(i); fs.push(f); let n = a.length - 1; while (n > 0) { const p = (n - 1) >> 1; if (fs[p] <= fs[n]) break; [a[p], a[n]] = [a[n], a[p]]; [fs[p], fs[n]] = [fs[n], fs[p]]; n = p; } }
  pop() {
    const a = this.a, fs = this.f, top = a[0], last = a.pop(), lf = fs.pop();
    if (a.length) { a[0] = last; fs[0] = lf; let n = 0; for (;;) { const l = 2 * n + 1, r = l + 1; let m = n; if (l < a.length && fs[l] < fs[m]) m = l; if (r < a.length && fs[r] < fs[m]) m = r; if (m === n) break; [a[m], a[n]] = [a[n], a[m]]; [fs[m], fs[n]] = [fs[n], fs[m]]; n = m; } }
    return top;
  }
  get size() { return this.a.length; }
}
const gScore = new Float32Array(W * H), from = new Int32Array(W * H), stamp = new Uint32Array(W * H), closed = new Uint32Array(W * H);
let run = 0;

/** A path of [x, z] points from a to b (b snapped to the nearest open cell), or null. */
export function findPath(g, ax, az, bx, bz) {
  const s = nearestOpen(g, ax, az, 3), e = nearestOpen(g, bx, bz, 6);
  if (!s || !e) return null;
  const [si, sj] = cellOf(s[0], s[1]), [ei, ej] = cellOf(e[0], e[1]);
  const S = sj * W + si, E = ej * W + ei;
  run++;
  const open = new Heap();
  const hfn = (i, j) => { const dx = Math.abs(i - ei), dz = Math.abs(j - ej); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
  gScore[S] = 0; stamp[S] = run; from[S] = -1; open.push(S, hfn(si, sj));
  let found = false, guard = 0;
  while (open.size && guard++ < 20000) {
    const c = open.pop();
    if (closed[c] === run) continue;
    closed[c] = run;
    if (c === E) { found = true; break; }
    const ci = c % W, cj = (c - ci) / W;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const ni = ci + di, nj = cj + dj;
      if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue;
      const n = nj * W + ni;
      if (!g.ok[n] || closed[n] === run) continue;
      if (di && dj && (!g.ok[cj * W + ni] || !g.ok[nj * W + ci])) continue;      // no corner cutting
      const ng = gScore[c] + (di && dj ? 1.414 : 1);
      if (stamp[n] === run && ng >= gScore[n]) continue;
      stamp[n] = run; gScore[n] = ng; from[n] = c;
      open.push(n, ng + hfn(ni, nj));
    }
  }
  if (!found) return null;
  const cells = [];
  for (let c = E; c !== -1; c = from[c]) cells.push(c);
  cells.reverse();
  const pts = cells.map((c) => centre(c % W, (c - (c % W)) / W));
  // pull tight: skip points while a straight line stays clear
  const out = [[ax, az]];
  let k = 0;
  while (k < pts.length - 1) {
    let far = k + 1;
    for (let m = pts.length - 1; m > k + 1; m--) if (clearLine(g, out[out.length - 1][0], out[out.length - 1][1], pts[m][0], pts[m][1])) { far = m; break; }
    out.push(pts[far]); k = far;
  }
  if (Math.hypot(e[0] - bx, e[1] - bz) < 0.6) out[out.length - 1] = [bx, bz];
  return out.slice(1);
}

/**
 * Places a food bot can hide on the floor: next to food on the floor, under tables, in the ball pit or the crawl tunnel.
 * Each spot knows which foods are nearby (bots dress as one of them). Not in the office (Gavin is in there while you hide).
 */
export function hideSpots(map, g) {
  if (map._spots) return map._spots;
  const spots = [];
  const floorProps = map.props.filter((p) => p.y === 0);
  for (let j = 0; j < H; j += 2) for (let i = 0; i < W; i += 2) {
    if (!g.ok[j * W + i]) continue;
    const [x, z] = centre(i, j), room = roomAt(x, z);
    if (!room || room.id === 'office') continue;
    const near = floorProps.filter((p) => Math.hypot(p.x - x, p.z - z) < 1.3).map((p) => p.k);
    const under = map.boxes.some((b) => b.y0 > 0.8 && b.y0 < 1.3 && b.y1 - b.y0 < 0.4 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1);
    const pit = x > map.pit.x0 && x < map.pit.x1 && z > map.pit.z0 && z < map.pit.z1;
    if (near.length || under || pit) spots.push({ x, z, kinds: near, under, pit, room: room.id });
  }
  map._spots = spots;
  return spots;
}
