// A Site (west-site.js) that can also build in map metres, east and north: the isles lie square to the map, not to the road.
import { Site } from './west-site.js';

export class Plot extends Site {
  constructor(w, c) { super(w, c); this.trees = []; this.glows = []; }
  /** Stand a model at (east, north), y the height of its foot, ry its turn: 0 faces north, PI/2 west, -PI/2 east. o as for place(). */
  stand(name, e, n, y, ry = 0, o = {}) { return this.place(name, { x: -e, y, z: n, ry }, o); }
  /** Copies of a model `unit` metres long end to end from one point to another. o.long: how long each may be stretched to. */
  run(name, e0, n0, e1, n1, y, o = {}) {
    const L = Math.hypot(e1 - e0, n1 - n0), unit = name === 'hedge_long' ? 8 : 4, m = Math.max(1, Math.round(L / (o.long || unit))), k = o.k ?? 1; if (L < 0.8) return;
    const ry = Math.atan2(n1 - n0, e1 - e0); // the model's x axis along the run
    for (let i = 0; i < m; i++) { const u = (i + 0.5) / m; this.stock.put(this.slot, name, -(e0 + (e1 - e0) * u), y, n0 + (n1 - n0) * u, ry, L / m / unit, k, 1, o.tint ?? 0xffffff); }
  }
  /** A small light, seen after dark. */
  spark(e, y, n, hex, size = 1, blink = 0) { this.glint(-e, y, n, hex, size, blink); }
  /** A round patch of light lying at (east, north), r metres across from the middle; k: how strong. */
  pool(e, y, n, r, col, k) { this.glows.push({ x: -e, y, z: n, ry: 0, w: 2 * r, l: 2 * r, col, k, edge: 0 }); }
  /** Light falling out of the front of a model at p: w wide round x, from z outwards l metres, y above its foot. */
  spill(p, x, y, z, w, l, col, k) { const q = this.on(p, x, y, z + l / 2, {}); this.glows.push({ x: q.x, y: q.y, z: q.z, ry: p.ry, w, l, col, k, edge: 1 }); }
  v(e, y, n) { return [-e - this.c.base.x, y, n - this.c.base.z]; }
  /** Level ground with four corners [east, north], in order round it. */
  four(a, b, c, d, y, col, kind) {
    const turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), P = [a, b, c, d].map(([e, n]) => this.v(e, y, n)); if (turn < 0) P.reverse();
    const i = this.land.size; this.land.quad(...P, col, kind); const U = this.land.uv; for (let k = 0; k < 4; k++) { U[(i + k) * 2] = P[k][0]; U[(i + k) * 2 + 1] = P[k][2]; }
  }
  ground(e0, e1, n0, n1, y, col, kind) { this.four([e0, n0], [e1, n0], [e1, n1], [e0, n1], y, col, kind); }
  /** A wall from (e0, n0) to (e1, n1), roughly north-south, seen from the side f (+1 east, -1 west), pushed `out` that way. */
  upright(e0, n0, e1, n1, y0, y1, f, out, col, kind) { const a = [e0 + f * out, n0], b = [e1 + f * out, n1], [p, q] = (b[1] > a[1]) === f > 0 ? [a, b] : [b, a]; this.land.quad(this.v(p[0], y0, p[1]), this.v(q[0], y0, q[1]), this.v(q[0], y1, q[1]), this.v(p[0], y1, p[1]), col, kind, { ao: y0 < 0 ? 1 : [0.75, 0.75, 1, 1] }); }
  /** The same running east-west, seen from the north (f +1) or the south. */
  across(e0, e1, n, y0, y1, f, col, kind) { const [p, q] = (e1 > e0) === f > 0 ? [e1, e0] : [e0, e1]; this.land.quad(this.v(p, y0, n), this.v(q, y0, n), this.v(q, y1, n), this.v(p, y1, n), col, kind); }
}
