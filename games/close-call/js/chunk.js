// A 160 m stretch of one road while it is on screen, with the helpers used to dress it.
import { CHUNK } from './city.js';
import { coastAt, groundAt } from './land.js';
import { lerp, rng, smooth } from './util.js';

const VERGE = 26; // metres of ground laid with the road on each side; the terrain takes over beyond it

/** How far the road's own strip of ground reaches beyond the wall on a side: it meets a neighbouring road half way. */
export const vergeAt = (road, s, side) => Math.min(VERGE, road.roomAt(s, side) * 0.5 + 0.4);

const P = {};
export class Chunk {
  /** slot: this chunk's part of every Pool. meshes: anything pushed here is placed at `base` and thrown away with the chunk. */
  constructor(road, i, slot) {
    this.road = road; this.i = i; this.slot = slot;
    this.s0 = i * CHUNK; this.s1 = Math.min(road.len, this.s0 + CHUNK);
    this.base = road.center(this.s0, {});
    this.meshes = [];
    this.rnd = rng(road.index * 7919 + i * 92821 + 13); // the city looks the same on every drive
    this.zone = road.districtAt((this.s0 + this.s1) / 2);
  }
  get length() { return this.s1 - this.s0; }
  /** World position of (s, d), dy above the road surface. */
  at(s, d, dy = 0, out = {}) { this.road.toWorld(s, d, out); out.y += dy; return out; }
  /** The same as [x, y, z] for a mesh in `meshes` (relative to base in x and z, true height in y). */
  local(s, d, dy = 0) { const p = this.road.toWorld(s, d, P); return [p.x - this.base.x, p.y + dy, p.z - this.base.z]; }
  /** Height of the ground `out` metres beyond the wall on a side (-1 left, 1 right). Under water when below 0. */
  ground(s, side, out) {
    const { road } = this, p = road.toWorld(s, side * (road.wallAt(s, side) + out), P), g = groundAt(p.x, p.z);
    if (road.isDeck(s)) return g;
    const w = vergeAt(road, s, side), top = road.elev(s) - 0.05;
    return out >= w ? g : w > 9 ? lerp(top, g, smooth(5, w, out)) : lerp(top, g, out / w);
  }
  /** World position of the ground there: { x, y, z, h }. */
  spot(s, side, out, res = {}) { const y = this.ground(s, side, out); this.road.toWorld(s, side * (this.road.wallAt(s, side) + out), res); res.y = y; return res; }
  /**
   * Can something with radius r stand `out` metres beyond the wall? True on dry land, clear of every road, and nearer to this
   * stretch than to any other road (by 2r), so what two roads build never overlaps. tall: metres high; low things may stand
   * under a flyover. water: true asks for open water instead of land.
   */
  free(s, side, out, r = 1, tall = 60, water = false) {
    const p = this.road.toWorld(s, side * (this.road.wallAt(s, side) + out), P), x = p.x, z = p.z;
    if (water ? coastAt(x, z) > -r - 6 : coastAt(x, z) < r + 4) return false;
    const { road } = this, own = Math.abs(road.wallAt(s, side) + out);
    if (!road.city.clear(x, z, r, { high: tall < 5 ? 3.2 + tall + 1.5 : Infinity })) return false;
    let ok = true;
    road.city.around(x, z, own + 2 * r + 4, (q, at, d, dist) => { if (q === road ? dist < own - 3 && Math.abs(road.near(at - s)) > 30 : dist < own + 2 * r) ok = false; });
    return ok;
  }
}
