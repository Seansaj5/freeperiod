// The highway: an endless one-way road described in "road space".
//   s = metres along the road, d = metres sideways from the centre line (+ is right).
// Bends, width and bridges depend on the route, so every player in a
// multiplayer room gets exactly the same road.
import { Skyway } from './skyway.js';
import { hash, smooth } from './util.js';
import { LANE_W, SHOULDER, BRIDGES, CIRCUIT, ENTRY, TAPERS, RAMPS, SLIP, clearForGantry, curvature, district, laneWidthCount, station } from './miami.js';

export { LANE_W, SHOULDER };

export class Road {
  /** map: a MAPS entry (maps.js); lanes: 2..4 */
  constructor(seed, map, lanes = 4) {
    this.seed = seed;
    this.map = map;
    this.lanes = lanes;
    this.offset = ENTRY[lanes];
    this.skyway = new Skyway(this);
    // samples every metre: centre line x, z, heading and height
    this.cap = 1 << 16;
    for (const k of ['X', 'Z', 'H', 'Y']) this[k] = new Float64Array(this.cap);
    this.n = 1;
    this.Y[0] = this.elev(0);
  }

  station(s) { return station(s + this.offset); }
  districtAt(s) { return district(this.station(s)); }
  countAt(s) { return laneWidthCount(this.station(s)); }
  lanesAt(s) { return Math.floor(this.countAt(s)); }
  halfAt(s) { return this.countAt(s) * LANE_W / 2; }
  wallAt(s) { return this.halfAt(s) + SHOULDER; }
  laneCenter(i, s) { return -this.halfAt(s) + LANE_W * (i + 0.5); }
  taperAt(s, lookAhead = 0) {
    const x = this.station(s);
    for (const t of TAPERS) if (x >= t.a - lookAhead && x < t.b) return t;
    return null;
  }

  kappa(s) { return curvature(this.station(s)); }
  elev(s) {
    const x = this.station(s);
    for (const f of BRIDGES) {
      if (x >= f.a - 220 && x <= f.b + 220) return this.map.hills.base +
        f.rise * smooth(f.a - 220, f.a + 160, x) * (1 - smooth(f.b - 160, f.b + 220, x));
    }
    return this.map.hills.base;
  }

  featureAt(s) {
    const x = this.station(s);
    for (const f of BRIDGES) if (x >= f.a && x <= f.b)
      return { kind: 'bridge', a: s - x + f.a, b: s - x + f.b };
    return null;
  }
  featuresIn(s0, s1) {
    const out = [];
    for (let start = s0 - this.station(s0); start <= s1; start += CIRCUIT) {
      for (const f of BRIDGES) if (start + f.b >= s0 && start + f.a <= s1)
        out.push({ kind: 'bridge', a: start + f.a, b: start + f.b });
    }
    return out;
  }
  /** Speed trap gantries: one every map.trapEvery metres, clear of the bridges, side roads and signs. */
  trapsIn(s0, s1) {
    const out = [], E = this.map.trapEvery;
    for (let j = Math.max(1, Math.floor(s0 / E) - 1); j <= Math.floor(s1 / E) + 1; j++) {
      let s = j * E + 400 + hash(this.seed + 211, j) * 300;
      // Advance from the seeded position, independent of the query window.
      for (let attempt = 0; attempt < 12; attempt++) {
        const f = this.featureAt(s);
        if (f) s = f.b + 72;
        else if (!clearForGantry(this.station(s))) s += 40;
        else break;
      }
      if (s >= s0 && s < s1) out.push(s);
    }
    return out;
  }

  /** Road works on the shoulder: { j, a, b, side } stretches lined with cones (map.work = chance per km). */
  worksIn(s0, s1) {
    const out = [], W = this.map.work || 0, seg = 1000;
    if (!W) return out;
    for (let j = Math.max(1, Math.floor(s0 / seg) - 1); j <= Math.floor(s1 / seg); j++) {
      if (hash(this.seed + 301, j) >= W) continue;
      const a = j * seg + 150 + hash(this.seed + 303, j) * 500, b = a + 110 + hash(this.seed + 305, j) * 150;
      if (this.lanesAt(a) < 2 || this.featuresIn(a - 30, b).length || this.taperAt(a - 120, b - a + 240)) continue;
      const x = this.station(a);
      if (RAMPS.some(t => t.dest && x <= t.a+25 && x+b-a >= t.a-SLIP-25)) continue;
      if (b >= s0 && a <= s1) out.push({ j, a, b, side: hash(this.seed + 307, j) < 0.5 ? -1 : 1 });
    }
    return out;
  }
  /** Distance between road-work cones. */
  get coneGap() { return 6; }

  ensure(s) {
    const need = Math.ceil(s) + 2;
    if (need <= this.n) return;
    if (need >= this.cap) {
      let cap = this.cap;
      while (cap <= need) cap *= 2;
      for (const k of ['X', 'Z', 'H', 'Y']) { const a = new Float64Array(cap); a.set(this[k]); this[k] = a; }
      this.cap = cap;
    }
    const { X, Z, H, Y } = this;
    for (let i = this.n; i < need; i++) {
      const hm = H[i - 1] + this.kappa(i - 0.5) * 0.5;
      X[i] = X[i - 1] + Math.sin(hm);
      Z[i] = Z[i - 1] + Math.cos(hm);
      H[i] = H[i - 1] + this.kappa(i - 0.5);
      Y[i] = this.elev(i);
    }
    this.n = need;
  }

  /** Centre line at s (linear interpolation between metre samples). Writes into out = {x, y, z, h}. */
  center(s, out = {}) {
    if (s < 0) { out.x = 0; out.z = s; out.h = 0; out.y = this.Y[0]; return out; }
    this.ensure(s + 1);
    const i = Math.floor(s), f = s - i;
    out.x = this.X[i] + (this.X[i + 1] - this.X[i]) * f;
    out.z = this.Z[i] + (this.Z[i + 1] - this.Z[i]) * f;
    out.h = this.H[i] + (this.H[i + 1] - this.H[i]) * f;
    out.y = this.Y[i] + (this.Y[i + 1] - this.Y[i]) * f;
    return out;
  }

  /** Slope (rise per metre) at s. */
  grade(s) {
    if (s < 1) return 0;
    this.ensure(s + 2);
    const i = Math.floor(s);
    return this.Y[i + 1] - this.Y[i];
  }

  /** World position of road point (s, d). Heading h: forward = (sin h, cos h); right = (-cos h, sin h). */
  toWorld(s, d, out = {}) {
    this.center(s, out);
    out.x += -Math.cos(out.h) * d;
    out.z += Math.sin(out.h) * d;
    return out;
  }
}
