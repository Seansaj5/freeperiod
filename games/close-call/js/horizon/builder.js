// The tools the two halves of the city are laid out with (plan.js: Miami, north.js: Fort Lauderdale and what lies between): they keep
// track of the ground that is used and stand buildings, trees, streets, car parks and lamps on what is left. Everything they
// place ends up in lists of numbers, see plan().
//
// A frame [x, z, turn] is a grid of streets of its own: what is placed "in" it is given in metres along and across that grid.
import { coastAt, groundAt, marshAt } from '../land.js';
import { hash } from '../util.js';
import { MODELS, SHRUBS, TREES, WALLS } from './models.js';

const C = 4, X0 = -4500, Z0 = -7400, NX = 2784, NZ = 5632; // one cell of ground, and the grid of them (the same as in art/horizon.bin.gz)
export const pick = (list, r) => list[Math.min(list.length - 1, Math.floor(r * list.length))];
export const NAMES = Object.keys(MODELS);
const id = Object.fromEntries(NAMES.map((k, i) => [k, i])), kind = Object.fromEntries(TREES.map((k, i) => [k, i])), HOME = [0, 0, 0];

export function builder(taken) {
  const T = { thin: 1, sparse: false }; // for the outskirts. thin: how much of a row is built; sparse: every other tree
  const things = [], trees = [], shrubs = [], streets = [], lamps = [], ground = [], cars = [], walls = [];
  const own = new Uint8Array((NX * NZ) >> 3), key = (x, z) => { const i = Math.floor(x / C) - X0 / C, j = Math.floor(z / C) - Z0 / C; return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; };
  const used = (x, z) => { const k = key(x, z); return k >= 0 && ((own[k >> 3] >> (k & 7)) & 1) === 1; }, use = (x, z) => { const k = key(x, z); if (k >= 0) own[k >> 3] |= 1 << (k & 7); };
  const open = (x, z) => !taken(x, z) && !used(x, z);
  const dry = (x, z, m = 16) => coastAt(x, z) > m && marshAt(x, z) < 0.12;
  /** Is a turned rectangle free? lx, lz: middle in the frame of (x, z, ry); w, d: half sizes. claim: take it. */
  const free = (x, z, ry, lx, lz, w, d, claim = false) => {
    const c = Math.cos(ry), s = Math.sin(ry), nx = Math.max(1, Math.ceil((2 * w) / C)), nz = Math.max(1, Math.ceil((2 * d) / C));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const a = lx - w + (2 * w * i) / nx, b = lz - d + (2 * d * j) / nz, px = x + a * c + b * s, pz = z - a * s + b * c; if (claim) use(px, pz); else if (!open(px, pz)) return false; }
    if (!claim) for (const [a, b] of [[-w, -d], [w, -d], [-w, d], [w, d]]) if (!dry(x + (lx + a) * c + (lz + b) * s, z - (lx + a) * s + (lz + b) * c)) return false;
    return true;
  };
  const put = (name, x, z, ry, { k = 1, high = k, tint = 0xffffff, room = 2, dy = 0 } = {}) => {
    const m = MODELS[name], w = ((m[2] - m[1]) / 2) * k, d = ((m[4] - m[3]) / 2) * k, lx = ((m[1] + m[2]) / 2) * k, lz = ((m[3] + m[4]) / 2) * k;
    if (!free(x, z, ry, lx, lz, w + room, d + room)) return false;
    free(x, z, ry, lx, lz, w, d, true); things.push(id[name], x, groundAt(x, z) + dy, z, ry, k, high, tint); return true;
  };
  const tree = (name, x, z, k = 1) => { if (!open(x, z) || !dry(x, z, 5)) return; use(x, z); trees.push(kind[name], x, groundAt(x, z), z, hash(Math.round(x), Math.round(z), 9) * 6.28, k); };
  const shrub = (n, x, z, turn, k) => shrubs.push(n % SHRUBS.length, x, groundAt(x, z), z, turn, k);
  const pad = (x, z, w, d, what, ry = 0) => ground.push(x, z, w, d, ry, what);

  /** Walk along from (x, z), n steps of (dx, dz), 8 m each, and lay a street wherever it is free and wide(x, z) says yes. */
  const street = (x, z, dx, dz, n, main, wide) => {
    const square = !dx || !dz, nx = dz, nz = square ? dx : -dx, tight = square ? [1, main ? [-1, 0, 1] : [-0.5, 0.5]] : [0.5, main ? [-1, -0.5, 0, 0.5, 1] : [-0.5, 0, 0.5]]; let from = -1;
    for (let i = 0; i <= n; i++) {
      const px = x + dx * i, pz = z + dz * i, ok = i < n && wide(px, pz) && dry(px, pz) && open(px, pz) && open(px + nx * 0.5, pz + nz * 0.5) && open(px - nx * 0.5, pz - nz * 0.5);
      if (ok && from < 0) from = i;
      if (!ok && from >= 0) {
        if ((i - from) * 8 >= 40) {
          streets.push(x + dx * from, z + dz * from, x + dx * (i - 1), z + dz * (i - 1), main ? 6.5 : 4, main ? 1 : 0);
          for (let q = from; q < i; q += tight[0]) { const a = x + dx * q, b = z + dz * q; for (const o of tight[1]) use(a + nx * o, b + nz * o); }
          for (let q = from + 3, m = 0; q < i - 1; q += main ? 5 : 7, m++) { const o = (m & 1 ? 1 : -1) * (main ? 1.05 : 0.75), a = x + dx * q + nx * o, b = z + dz * q + nz * o; lamps.push(a, groundAt(a, b), b, hash(Math.round(a), Math.round(b)) < 0.72 ? 1 : 0); }
        }
        from = -1;
      }
    }
  };

  /** The same tools in a grid of streets of its own. */
  const frame = (F = HOME) => {
    const [ox, oz, turn] = F, c = Math.cos(turn), s = Math.sin(turn), X = (u, v) => ox + u * c + v * s, Z = (u, v) => oz - u * s + v * c;
    const at = { X, Z, turn, put: (name, u, v, ry, o) => put(name, X(u, v), Z(u, v), ry + turn, o), tree: (name, u, v, k) => tree(name, X(u, v), Z(u, v), k), free: (u, v, w, d, claim) => free(X(u, v), Z(u, v), turn, 0, 0, w, d, claim), pad: (u, v, w, d, what) => pad(X(u, v), Z(u, v), w, d, what, turn) };
    /** Fronts along a street, from u = a to b, facing +v (ry 0) or -v (ry pi). */
    at.row = (list, a, b, v, ry, { gap = 3, tint = WALLS, fill = 0.94, seed = 0, trees: green = null, yard = false, k = 1, pools = 0.24 } = {}) => {
      let n = 0;
      for (let u = a; u < b - 8; n++) {
        const h = (q) => hash(seed + q, Math.round(u), Math.round(v)), name = pick(list, h(1)), m = MODELS[name], w = (m[2] - m[1]) * k, back = ry ? -1 : 1;
        if (u + w > b) break;
        const q = u + w / 2 - ((m[1] + m[2]) / 2) * k * (ry ? -1 : 1);
        if (h(2) < fill * T.thin && at.put(name, q, v, ry, { k, tint: pick(tint, h(3)), room: 0.8 })) {
          if (green) { at.tree(pick(green, h(4)), u - gap / 2 + h(5) * 2, v + (h(6) - 0.4) * 5, 0.75 + 0.45 * h(7)); if (h(8) < 0.7) at.tree(pick(green, h(9)), u + w * h(10), v - back * (15 + 5 * h(11)), 0.8 + 0.5 * h(12)); }
          if (yard) { if (h(13) < 0.62) { const p = u + w + gap * 0.2, r = v + back * (1.5 + h(14) * 2); cars.push(X(p, r), Z(p, r), ry + turn, 1 + h(15)); } if (h(16) < pools) at.put('pool', q, v - back * 18.5, ry, { room: 0 }); }
        } else if (green && h(17) < 0.6) at.tree(pick(green, h(18)), u + w / 2, v - back * 6, 1.05);
        u += w + gap;
      }
    };
    at.lot = (u, v, w, d, seed) => { // a car park
      if (!at.free(u, v, w, d)) return; at.free(u, v, w, d, true); at.pad(u, v, w, d, 1);
      for (let r = -d + 4; r < d - 2; r += 8.5) for (let q = -w + 2.5; q < w - 2; q += 2.9) if (hash(seed, Math.round(u + q * 3), Math.round(v + r)) < 0.56) cars.push(X(u + q, v + r), Z(u + q, v + r), turn + (r % 2 < 1 ? 0 : Math.PI), hash(seed + 1, Math.round(q * 7), Math.round(r)));
    };
    at.scatter = (list, ua, ub, va, vb, step, share, seed) => { if (T.sparse) share *= 0.5; for (let u = ua; u < ub; u += step) for (let v = va; v < vb; v += step) { const p = Math.round(u), q = Math.round(v), h = hash(seed, p, q); if (h < share) at.tree(pick(list, h / share), u + (hash(seed + 1, p, q) - 0.5) * step, v + (hash(seed + 2, p, q) - 0.5) * step, 0.75 + 0.6 * hash(seed + 3, p, q)); } };
    at.street = (u, v, du, dv, n, main, wide) => street(X(u, v), Z(u, v), du * c + dv * s, dv * c - du * s, n, main, wide);
    return at;
  };
  const done = () => ({ names: NAMES, things, trees, shrubs, streets, lamps, ground, cars, walls, used });
  return Object.assign(T, { things, trees, shrubs, streets, lamps, ground, cars, walls, id, kind, used, use, open, dry, free, put, tree, shrub, pad, street, frame, done });
}

export const TILE = 160, KEY = (i, j) => i * 4096 + j; // the near part of the city comes and goes in squares of this size
/** How far the real city reaches, in metres, and up to where its trees are real. */
export const nearReach = (g) => (g.rays ? 500 : g.corners ? 500 : g.bloom ? 430 : g.reflections ? 340 : 250);
export const treeReach = (g) => Math.min(nearReach(g) - 40, 330 * Math.sqrt(Math.min(1.2, g.sceneryScale)));

/** Sorts what plan() returned into squares. Stops for breath, like plan(). */
export function* squares(city) {
  const by = new Map(), at = (x, z) => { const i = Math.floor(x / TILE), j = Math.floor(z / TILE), k = KEY(i, j); let t = by.get(k); if (!t) by.set(k, (t = { key: k, x: (i + 0.5) * TILE, z: (j + 0.5) * TILE, city, things: [], trees: [], shrubs: [], streets: [], lamps: [], ground: [], cars: [], walls: [] })); return t; };
  for (const [to, n, x, z] of [['things', 8, 1, 3], ['trees', 6, 1, 3], ['shrubs', 6, 1, 3], ['lamps', 4, 0, 2], ['cars', 4, 0, 1], ['ground', 6, 0, 1], ['walls', 4, 0, 1]]) { const list = city[to]; for (let i = 0, k = 0; i < list.length; i += n) { at(list[i + x], list[i + z])[to].push(i); if (++k % 4000 === 0) yield; } }
  const s = city.streets; // cut into pieces of one square each
  for (let i = 0; i < s.length; i += 6) {
    const [x0, z0, x1, z1, half, main] = s.slice(i, i + 6), len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 40), dx = (x1 - x0) / len, dz = (z1 - z0) / len;
    for (let k = 0; k < n; k++) { const a = (len * k) / n, b = (len * (k + 1)) / n; at(x0 + dx * (a + b) / 2, z0 + dz * (a + b) / 2).streets.push([x0 + dx * a, z0 + dz * a, x0 + dx * b, z0 + dz * b, half, main]); }
    if (i % 1200 === 0) yield;
  }
  return by;
}
