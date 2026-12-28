// One road of the city, described in "road space".
//   s = metres along the road, d = metres sideways from its reference line (+ is right).
// Loops accept any s: it wraps, so s keeps growing as you lap. Links run from 0 to len.
// Lane 0 is the leftmost and never moves. Lanes open and close on the right, where every exit and merge is.
import { LANE_W, SHOULDER, AUX, GROUND, mapPlan } from './city.js';
import { coastAt, groundAt } from './land.js';
import { hash, smooth, clamp } from './util.js';

export const NOSE = 2.5; // two roads part for good (barrier between them) once this far apart

export class Road {
  constructor(city, plan) {
    Object.assign(this, plan);
    this.city = city; this.plan = plan;
    this.L = this.loop ? LANE_W : LANE_W / 2; // reference line to the left lane line
    if (!plan.H) shape(plan);
    this.H = plan.H; this.K = plan.K;
  }
  get seed() { return this.city.seed; }

  /** Junctions as this road sees them: { kind, at, main, ramp, name, to, nose }, with Road objects. Called once all roads exist. */
  link() {
    const R = this.city.roads;
    this.junctions = this.plan.junctions.map((j) => ({ ...j, main: R[j.main], ramp: R[j.ramp] }));
    if (!this.loop) {
      this.from = R[this.city.roads.findIndex((r) => r.id === this.a[0])]; this.into = R[this.city.roads.findIndex((r) => r.id === this.b[0])];
      this.fromAt = this.from.plan.junctions.find((j) => j.kind === 'exit' && j.ramp === this.index).at;
      this.intoAt = this.into.plan.junctions.find((j) => j.kind === 'merge' && j.ramp === this.index).at;
    }
    for (const j of this.junctions) { const p = this.plan.junctions.find((q) => q.kind === j.kind && q.ramp === j.ramp.index); if (!p.gap) measure(this, j, p); j.gap = p.gap; j.nose = p.nose; j.rampNose = p.rampNose; }
  }

  station(s) { return this.loop ? s - this.len * Math.floor(s / this.len) : s; }
  /** Metres from station a forward to station b. */
  ahead(a, b) { return this.loop ? this.station(b - a) : b - a; }
  districtAt(s) { const x = this.station(s), Z = this.zones; for (let i = Z.length - 1; i >= 0; i--) if (x >= Z[i].at) return Z[i]; return Z[this.loop ? Z.length - 1 : 0]; }

  // ---------------------------------------------------------------- lanes, edges and walls

  /** Lanes at s; between whole numbers while a lane opens or closes. */
  countAt(s) {
    let n = this.lanes;
    const x = this.station(s);
    for (const t of this.aux) for (const y of this.loop ? [x, x - this.len, x + this.len] : [x])
      if (y >= t.a0 && y <= t.b1) n += t.n * (t.a1 > t.a0 ? smooth(t.a0, t.a1, y) : 1) * (t.b1 > t.b0 ? 1 - smooth(t.b0, t.b1, y) : y < t.b0 || !this.loop ? 1 : 0);
    return n;
  }
  lanesAt(s) { return Math.floor(this.countAt(s) + 1e-6); }
  laneCenter(i, s) { return -this.L + LANE_W * (i + 0.5); } // eslint-disable-line no-unused-vars
  /** Distance from the reference line to the outer lane line on a side (-1 left, 1 right). */
  edgeAt(s, side = 1) { return side < 0 ? this.L : this.countAt(s) * LANE_W - this.L; }
  /** Middle of the carriageway. */
  midAt(s) { return (this.edgeAt(s, 1) - this.L) / 2; }
  /**
   * Distance to the barrier or kerb on a side. Beside a split the wall opens up: until the two roads part for good
   * you can still drift from one to the other, so it stands on the far side of the neighbouring road.
   */
  wallAt(s, side = 1) {
    const x = this.station(s);
    if (side > 0) {
      for (const j of this.junctions) {
        const u = this.near(x - j.at);
        // just before the barrier the wall eases back in, so nobody meets it square on
        if (j.kind === 'exit' ? u >= 0 && u < j.nose : u < 0 && u > -j.nose) return this.lanes * LANE_W - this.L + (j.gap(Math.abs(u)) + LANE_W) * (j.kind === 'exit' ? 1 - smooth(j.nose - 18, j.nose, u) : 1) + SHOULDER;
      }
      return this.edgeAt(s, 1) + SHOULDER;
    }
    if (!this.loop) {
      const j = x < 200 ? this.exitJ : x > this.len - 200 ? this.mergeJ : null, u = x < 200 ? x : this.len - x;
      if (j && u < j.rampNose) return this.L + SHOULDER + 3.2 * (1 - (j === this.exitJ ? smooth(j.rampNose - 18, j.rampNose, u) : 0));
    }
    return this.L + SHOULDER;
  }
  get exitJ() { return this._xj ??= this.from.junctions.find((j) => j.kind === 'exit' && j.ramp === this); }
  get mergeJ() { return this._mj ??= this.into.junctions.find((j) => j.kind === 'merge' && j.ramp === this); }
  /** A station difference on a loop, brought into (-len/2, len/2]. */
  near(u) { return this.loop ? u - this.len * Math.round(u / this.len) : u; }
  /** Is the wall missing on the right at s, because another road joins or leaves there? */
  openAt(s) { const x = this.station(s); return this.junctions.some((j) => { const u = this.near(x - j.at); return j.kind === 'exit' ? u >= 0 && u < j.nose : u <= 0 && u > -j.nose; }); }

  /** The next exit within `ahead` metres: { junction, distance to the split }, or null. */
  exitAhead(s, ahead = 600) {
    let best = null;
    for (const j of this.junctions) if (j.kind === 'exit') { const u = this.ahead(s, j.at); if (u <= ahead && (!best || u < best.distance)) best = { junction: j, distance: u }; }
    return best;
  }
  /** A lane opening or closing within lookAhead metres: { a, b, from, to, distance }. */
  taperAt(s, lookAhead = 0) {
    const x = this.station(s);
    for (const t of this.aux) for (const [a, b, open] of [[t.a0, t.a1, 1], [t.b0, t.b1, 0]]) {
      if (b <= a) continue;
      const u = this.near(a - x);
      if (u <= lookAhead && u > a - b) return { a, b, from: this.lanes + (open ? 0 : t.n), to: this.lanes + (open ? t.n : 0), distance: Math.max(0, u) };
    }
    return null;
  }

  // ---------------------------------------------------------------- shape

  kappa(s) { const [i, f] = this.at(s); return this.K[i] + (this.K[i + 1] - this.K[i]) * f; }
  elev(s) { const [i, f] = this.at(s); return this.Y[i] + (this.Y[i + 1] - this.Y[i]) * f; }
  grade(s) { const [i] = this.at(s); return this.Y[i + 1] - this.Y[i]; }
  at(s) { const x = clamp(this.station(s), 0, this.len - 1e-6), i = Math.floor(x); return [i, x - i]; }

  /** Reference line at s. Writes { x, y, z, h } into out. Past the end of a link it carries straight on. */
  center(s, out = {}) {
    const [i, f] = this.at(s);
    out.x = this.xs[i] + (this.xs[i + 1] - this.xs[i]) * f;
    out.z = this.zs[i] + (this.zs[i + 1] - this.zs[i]) * f;
    out.h = this.H[i] + (this.H[i + 1] - this.H[i]) * f;
    out.y = this.Y[i] + (this.Y[i + 1] - this.Y[i]) * f;
    if (!this.loop && (s < 0 || s > this.len)) { const u = s < 0 ? s : s - this.len; out.x += Math.sin(out.h) * u; out.z += Math.cos(out.h) * u; }
    return out;
  }
  /** World position of (s, d). Heading h: forward = (sin h, cos h); right = (-cos h, sin h). */
  toWorld(s, d, out = {}) {
    this.center(s, out);
    out.x += -Math.cos(out.h) * d;
    out.z += Math.sin(out.h) * d;
    return out;
  }
  /** Road space of a world point near station `guess`: { s, d, h }. */
  project(x, z, guess, out = {}) {
    let s = guess;
    for (let i = 0; i < 6; i++) {
      this.center(s, out);
      const ds = (x - out.x) * Math.sin(out.h) + (z - out.z) * Math.cos(out.h), d = -(x - out.x) * Math.cos(out.h) + (z - out.z) * Math.sin(out.h);
      const k = 1 + d * this.kappa(s); // rows are closer together on the inside of a bend
      s += ds / Math.max(0.5, k);
      if (Math.abs(ds) < 1e-4) break;
    }
    this.center(s, out);
    out.s = s; out.d = -(x - out.x) * Math.cos(out.h) + (z - out.z) * Math.sin(out.h);
    return out;
  }

  // ---------------------------------------------------------------- ground and room beside the road

  /** Metres of air (or water) under the road: 0 where it stands on land. Bridges, causeways and flyovers have some. */
  deckAt(s) {
    const D = this.plan.deck || (this.plan.deck = decks(this.plan)), x = clamp(this.station(s) / 8, 0, D.length - 1), i = Math.floor(x);
    return D[i] + ((D[Math.min(D.length - 1, i + 1)] ?? D[i]) - D[i]) * (x - i);
  }
  isDeck(s) { return this.deckAt(s) > 0.9; }
  /** Stretches of deck inside [s0, s1]: [{ a, b }], cut to the window. */
  decksIn(s0, s1) {
    const out = [];
    for (let s = s0; s < s1; s += 4) if (this.isDeck(s + 2)) { const e = Math.min(s1, s + 4), l = out.at(-1); if (l && l.b === s) l.b = e; else out.push({ a: s, b: e }); }
    return out;
  }
  /** Clear metres beyond the wall on a side before another road at about this height is in the way (at most 60). */
  roomAt(s, side) {
    const x = Math.round(this.station(s) / 8), key = side < 0 ? 'roomL' : 'roomR', T = this.plan[key] || (this.plan[key] = new Float32Array(Math.ceil(this.len / 8) + 2).fill(-1));
    if (T[x] >= 0) return T[x];
    const at = Math.min(this.len, x * 8), w = this.wallAt(at, side), y = this.elev(at), p = {};
    let room = 60;
    for (let r = 1; r < 60; r += 2) {
      this.toWorld(at, side * (w + r), p);
      if (!this.city.clear(p.x, p.z, 0.5, { skip: this, low: y - 5, high: y + 5 })) { room = Math.max(0, r - 1.5); break; }
    }
    return (T[x] = room);
  }

  // ---------------------------------------------------------------- things on the road, the same for every player

  /** Stations clear of junctions, bridges and flyovers, where a gantry or road works can stand. */
  plain(a, b) {
    for (let s = a; s <= b; s += 12) if (this.isDeck(s) || this.countAt(s) !== this.countAt(a)) return false;
    return !this.junctions.some((j) => { const u = this.ahead(a, j.at); return u < b - a + (j.kind === 'exit' ? AUX.exit + 190 : 60) || this.len - u < 190 + AUX.merge; });
  }
  /** Speed trap gantries: about one every map.trapEvery metres of loop. */
  trapsIn(s0, s1) {
    if (!this.loop) return [];
    const T = this._traps ||= [], out = [];
    if (!this._trapsAt) {
      this._trapsAt = true;
      const n = Math.max(1, Math.round(this.len / this.city.map.trapEvery));
      for (let j = 0; j < n; j++) {
        let s = Math.floor(((j + 0.35 + 0.3 * hash(this.seed + 211, this.index, j)) * this.len) / n);
        for (let k = 0; k < 60 && !(this.plain(s - 20, s + 20) && this.station(s) > START_CLEAR); k++) s += 40;
        s = this.station(s);
        if (this.plain(s - 20, s + 20)) T.push(s);
      }
      T.sort((a, b) => a - b);
    }
    for (let lap = Math.floor(s0 / this.len); lap <= Math.floor(s1 / this.len); lap++) for (const t of T) { const s = t + lap * this.len; if (s >= s0 && s < s1) out.push(s); }
    return out;
  }
  /** Road works on the shoulder: { j, a, b, side } stretches lined with cones. */
  worksIn(s0, s1) {
    if (!this.loop || !(s1 - s0 < 1e5)) return []; // also when a station is not a number
    if (!this._works) {
      this._works = [];
      for (let j = 0; j < Math.floor(this.len / 1000); j++) {
        if (hash(this.seed + 301, this.index, j) >= this.city.map.work) continue;
        const a = j * 1000 + 150 + Math.floor(hash(this.seed + 303, this.index, j) * 500), b = a + 110 + Math.floor(hash(this.seed + 305, this.index, j) * 150);
        if (this.plain(a - 30, b + 30)) this._works.push({ j: `${this.index}:${j}`, a, b, side: hash(this.seed + 307, this.index, j) < 0.5 ? -1 : 1 });
      }
    }
    const out = [];
    for (let lap = Math.floor(s0 / this.len); lap <= Math.floor(s1 / this.len); lap++) for (const w of this._works) {
      const a = w.a + lap * this.len, b = w.b + lap * this.len;
      if (b >= s0 && a <= s1) out.push({ ...w, a, b, j: `${w.j}:${lap}` });
    }
    return out;
  }
  /** Distance between road-work cones. */
  get coneGap() { return 6; }
}
const START_CLEAR = 560; // no gantry in the first stretch of a run

/** Headings and curvature from the points. */
function shape(p) {
  const n = p.len, H = (p.H = new Float64Array(n + 1)), K = (p.K = new Float64Array(n + 1));
  const dir = (i) => { const a = p.loop ? (i - 1 + n) % n : Math.max(0, i - 1), b = p.loop ? (i + 1) % n : Math.min(n, i + 1); return Math.atan2(p.xs[b] - p.xs[a], p.zs[b] - p.zs[a]); };
  H[0] = dir(0);
  for (let i = 1; i <= n; i++) { let d = dir(p.loop ? i % n : i) - H[i - 1]; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); H[i] = H[i - 1] + d; }
  const whole = H[n] - H[0], W = 6;
  for (let i = 0; i <= n; i++) {
    const a = i - W, b = i + W, at = (k) => (p.loop ? H[(k + n) % n] + (k < 0 ? -whole : k >= n ? whole : 0) : H[clamp(k, 0, n)]);
    K[i] = (at(b) - at(a)) / (p.loop ? 2 * W : Math.min(n, b) - Math.max(0, a));
  }
}

/** How a link and its loop pull apart: the gap between their facing lane lines, metre by metre from the split. */
function measure(main, j, p) {
  const ramp = j.ramp, exit = j.kind === 'exit', edge = main.lanes * LANE_W - main.L, T = [], q = {}, o = {};
  let nose = 0;
  for (let u = 0; u < 260; u++) {
    const s = exit ? j.at + u : j.at - u, r = exit ? u : ramp.len - u;
    ramp.toWorld(r, -ramp.L, q);
    main.project(q.x, q.z, s, o);
    T.push(Math.max(T.at(-1) ?? 0, o.d - edge));
    if (!nose && T.at(-1) >= NOSE) { nose = u; }
    if (nose && u > nose + 60) break;
  }
  p.nose = nose || 200; p.rampNose = p.nose;
  p.gap = (u) => { const x = clamp(u, 0, T.length - 1.001), i = Math.floor(x); return T[i] + (T[i + 1] - T[i]) * (x - i); };
}

/** Height above ground every 8 m. Roads through the marsh count as ground: they stand on a bank. */
function decks(p) {
  const D = new Float32Array(Math.floor(p.len / 8) + 1);
  for (let k = 0; k < D.length; k++) { const i = Math.min(p.len, k * 8); D[k] = Math.max(0, p.Y[i] - GROUND + (coastAt(p.xs[i], p.zs[i]) > 12 ? 0 : Math.max(0, GROUND - 0.6 - groundAt(p.xs[i], p.zs[i])))); }
  return D;
}

/** Every road, for tools and tests. */
export const roadCount = () => mapPlan().roads.length;
export { LANE_W, SHOULDER };
