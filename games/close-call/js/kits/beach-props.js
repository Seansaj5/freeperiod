// People, plants and things beside the roads of Miami Beach: which model of art/city_street.py and art/city_plants.py is used for what,
// and how far away it is still worth drawing.
import { CARS, SHIRTS } from './beach-hotels.js';

const pick = (list, r) => list[(r() * list.length) | 0];
/** Who does what. */
export const CAST = { walk: ['a', 'l', 'a', 'd', 'f'], stand: ['b', 'c', 'd', 'c', 'b'], sit: ['g', 'h'], lie: ['i', 'j'], run: ['f'], skate: ['k'], surf: ['e'], phone: ['d'] };

/** Puts models down in the frame of a spot beside the road: x along the street, z towards it (that is how every model faces). */
export class Stage {
  constructor(town, low) { this.town = town; this.low = low; this.crowd = low ? 0.42 : Math.min(0.95, 0.34 + 0.25 * town.scale); this.f = { x: 0, y: 0, z: 0, h: 0 }; this.c = 1; this.s = 0; }
  /** Stand at a place in the world. */
  at(x, y, z, h) { const { f } = this; f.x = x; f.y = y; f.z = z; f.h = h; this.c = Math.cos(h); this.s = Math.sin(h); return f; }
  X(x, z) { return this.f.x + x * this.c + z * this.s; }
  Z(x, z) { return this.f.z - x * this.s + z * this.c; }
  put(name, x = 0, y = 0, z = 0, turn = 0, o) { this.town.add(name, this.X(x, z), this.f.y + y, this.Z(x, z), this.f.h + turn, o); }
  street(name, x, y, z, turn, o) { this.put(name, x, y, z, turn, { file: 'street', near: 20, ...o }); }
  plant(name, x, y, z, turn, o) { this.put(name, x, y, z, turn, { file: 'plants', near: 26, ...o }); }
  /** One person. On the plain settings only some of them come. */
  person(what, x, y, z, turn, r, o) { const n = pick(CAST[what], r), t = pick(SHIRTS, r), k = 0.95 + r() * 0.08, skip = r(); if (skip > this.crowd) return; this.put('person_' + n, x, y, z, turn, { file: 'street', near: 13, tint: t, k, ...o }); }
  car(x, y, z, turn, r, o) { const n = 'abcdefghi'[(r() * 9) | 0], t = pick(CARS, r); this.put('parked_' + n, x, y, z, turn, { file: 'street', near: 22, tint: t, ...o }); }
  /** A row of clipped hedge between two points (2 m modules, stretched to fit). */
  hedge(x0, z0, x1, z1, name = 'hedge', y = 0, o) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 2)), a = Math.atan2(-(z1 - z0), x1 - x0); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; this.plant(name, x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t, a, { kx: (l / n / 2) * 1.02, near: 16, lv: 0, far: -1, ...o }); } }
}
