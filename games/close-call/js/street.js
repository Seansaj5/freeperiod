// Steelwork for things that stand at the road: round tapered tubes, posts with rounded corners, footings with bolts and lattice girders.
// Everything is written into a mesh in the making (see Slab in roadway.js), so it costs no draw calls of its own.
import { CAST, PLAIN, pt } from './roadway.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const unit = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/** A round tube through the points `path`. r: one radius, or one per point. n: sides. cap: close the far end. */
export function tube(G, path, r, col, { n = 8, shine = 0.45, cap = false, layer = PLAIN } = {}) {
  const first = unit(sub(path[1], path[0]));
  let a = unit(cross(first, Math.abs(first[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), last = null, along = 0;
  for (const [i, p] of path.entries()) {
    const t = unit(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)])), b = unit(cross(t, a)); a = unit(cross(b, t));
    const R = Array.isArray(r) ? r[i] : r, at = [];
    if (i) along += Math.hypot(...sub(p, path[i - 1])) / 7.5;
    for (let k = 0; k <= n; k++) {
      const c = Math.cos((k / n) * Math.PI * 2), s = Math.sin((k / n) * Math.PI * 2), q = [a[0] * c + b[0] * s, a[1] * c + b[1] * s, a[2] * c + b[2] * s];
      at.push(G.v(p[0] + q[0] * R, p[1] + q[1] * R, p[2] + q[2] * R, q[0], q[1], q[2], col, shine, (k / n) * R * 0.84, along, layer));
    }
    if (last) for (let k = 0; k < n; k++) G.quad(last[k], last[k + 1], at[k + 1], at[k]);
    last = at;
    if (cap && i === path.length - 1) { const at2 = []; for (let k = 0; k < n; k++) { const c = Math.cos((k / n) * Math.PI * 2), s = Math.sin((k / n) * Math.PI * 2); at2.push(G.v(p[0] + (a[0] * c + b[0] * s) * R, p[1] + (a[1] * c + b[1] * s) * R, p[2] + (a[2] * c + b[2] * s) * R, ...t, col, shine, 0, 0, layer)); } for (let k = 1; k < n - 1; k++) G.tri(at2[0], at2[k], at2[k + 1]); }
  }
}

/** An upright block at (d, a) of frame f with rounded edges: w across the road, l along it, r the radius of its corners, top: how much of its size is left at the top. */
export function block(G, f, d, a, y0, y1, w, l, col, { r = 0.04, shine = 0, layer = PLAIN, top = 1, round = 2 } = {}) {
  const ring = [], W = w / 2 - r, L = l / 2 - r, bevel = Math.min(r, (y1 - y0) / 3) * 0.7;
  for (const [i, sd, sa] of [[0, 1, 1], [1, -1, 1], [2, -1, -1], [3, 1, -1]]) for (let k = 0; k <= round; k++) { const t = ((i + k / round) * Math.PI) / 2, c = Math.cos(t), s = Math.sin(t); ring.push([sd * W + c * r, sa * L + s * r, c, s]); }
  const n = ring.length, rows = [[y0, 1, 0, 0], [y1 - bevel, top, 0, 0], [y1, top, r * 0.7, 0.7]], span = (2 * (w + l)) / 7.5; let last = null;
  for (const [y, k, pull, up] of rows) {
    const at = [];
    for (let i = 0; i <= n; i++) { const [u, v, c, s] = ring[i % n], h = Math.sqrt(1 - up * up); at.push(G.v(...pt(f, d + (u - c * pull) * k, a + (v - s * pull) * k, y), (f.rx * c + f.fx * s) * h, up, (f.rz * c + f.fz * s) * h, col, shine, (i / n) * span, y / 7.5, layer)); }
    if (last) for (let i = 0; i < n; i++) G.quad(last[i], last[i + 1], at[i + 1], at[i]);
    last = at;
  }
  const lid = []; for (const [u, v, c, s] of ring) lid.push(G.v(...pt(f, d + (u - c * r * 0.7) * top, a + (v - s * r * 0.7) * top, y1), 0, 1, 0, col, shine, u / 7.5, v / 7.5, layer));
  for (let i = 1; i < n - 1; i++) G.tri(lid[0], lid[i], lid[i + 1]);
}

/** A concrete footing with a base plate, bolts and gusset ribs for a steel post of radius r. y: its top; bottom: how deep it goes. */
export function footing(G, f, d, a, bottom, y, r, col, fine = true, l = 0) {
  const w = r * 2 + 0.44; block(G, f, d, a, bottom, y, w, w + l, [0.55, 0.53, 0.49], { r: 0.06, layer: CAST });
  block(G, f, d, a, y, y + 0.035, r * 2 + 0.26, r * 2 + 0.26 + l, col, { r: 0.02, shine: 0.4, round: 1 });
  if (!fine) return;
  for (const i of [-1, 1]) for (const j of [-1, 1]) { const p = [d + i * (r + 0.075), a + j * (r + 0.075 + l / 2)]; tube(G, [pt(f, ...p, y), pt(f, ...p, y + 0.11)], 0.022, col, { n: 5, cap: true }); }
}

/**
 * A box girder of round tubes from d0 to d1 across the road: four chords at ±a and the heights lo and hi, posts and diagonals on every side.
 * With a = 0 it is a flat one with two chords.
 */
export function girder(G, f, d0, d1, a, lo, hi, col, { chord = 0.085, web = 0.036, panel = 1.7, n = 8 } = {}) {
  const sides = a ? [-a, a] : [0], m = Math.max(2, Math.round((d1 - d0) / panel)), at = (i) => d0 + ((d1 - d0) * i) / m, thin = { n: Math.max(3, n >> 1), shine: 0.4 };
  for (const o of sides) for (const y of [lo, hi]) tube(G, [pt(f, d0, o, y), pt(f, d1, o, y)], chord, col, { n, cap: true });
  for (let i = 0; i <= m; i++) {
    for (const o of sides) { tube(G, [pt(f, at(i), o, lo), pt(f, at(i), o, hi)], web, col, thin); if (i < m) tube(G, [pt(f, at(i), o, i % 2 ? hi : lo), pt(f, at(i + 1), o, i % 2 ? lo : hi)], web, col, thin); }
    if (a) for (const y of [lo, hi]) { tube(G, [pt(f, at(i), -a, y), pt(f, at(i), a, y)], web, col, thin); if (i < m) tube(G, [pt(f, at(i), i % 2 ? a : -a, y), pt(f, at(i + 1), i % 2 ? -a : a, y)], web * 0.85, col, thin); }
  }
}
