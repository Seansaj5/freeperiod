// Traffic is a pure function of (seed, density, time): nothing is simulated from the start or sent over the network, so
// everyone in a room sees the same cars, and finding the cars near a point is a few table lookups.
//
// A "stream" is a closed path through the city with a table of when a car gets to each point of it. Cars sit in slots
// equally spaced in TIME along the stream, so the car in slot k at time t is wherever the table says (k * headway + t) is.
// Gaps in time are safe at every speed: cars bunch up and brake together into a bend, and spread out again after it.
//
// Who drives where on a loop with R lanes:
//   lanes 0 .. R-3   one stream each, all the way round.
//   lanes R-2, R-1   the "left" and "right" streams. Between a merge and the next exit the right lane belongs to the cars
//                    from the ramps, so the right stream zips into lane R-2 there. That fits because it runs a whole number
//                    of slots late at every zip (its lane is slower, and the exact speed is solved for).
//   ramps            one circuit for each entry in city.flows, cut into six streams so that links two or three lanes wide
//                    can have faster and slower lanes and still zip back into one.
// On top of that, cars keep right when the slower lane beside them is empty, and pull out to pass the next car in it.
// Reactions to the player are a separate, local layer: see drivers.js.
import { hash, clamp } from './util.js';
import { LANE_W } from './city.js';
import { Drivers } from './drivers.js';

// vehicle kinds: half length, half width, weight per lane column (left -> right), may change lanes to pass
export const KINDS = [
  { id: 'sedan', hl: 2.35, hw: 0.89, w: [5, 5, 4, 3], ot: true },
  { id: 'taxi', hl: 2.35, hw: 0.89, w: [0.5, 0.8, 0.8, 0.6], ot: true },
  { id: 'hatch', hl: 2.0, hw: 0.87, w: [3, 4, 4, 3], ot: true },
  { id: 'suv', hl: 2.4, hw: 0.97, w: [3, 3, 3, 3], ot: true },
  { id: 'pickup', hl: 2.65, hw: 0.99, w: [0.8, 1.4, 1.6, 1.6], ot: true },
  { id: 'van', hl: 2.6, hw: 0.99, w: [0, 1, 2, 3], ot: true },
  { id: 'truck', hl: 4.6, hw: 1.25, w: [0, 0.5, 1.5, 2.5], ot: false },
  { id: 'bus', hl: 5.8, hw: 1.24, w: [0, 0, 0.4, 1], ot: false },
  { id: 'sport', hl: 2.25, hw: 0.96, w: [2.2, 1.2, 0.4, 0.1], ot: true },
  { id: 'police', hl: 2.4, hw: 0.92, w: [0.45, 0.4, 0.3, 0.2], ot: true },
  { id: 'moto', hl: 1.1, hw: 0.42, w: [0.9, 0.9, 0.6, 0.3], ot: true },
  { id: 'semi', hl: 8.3, hw: 1.28, w: [0, 0.15, 0.7, 1.5], ot: false },
];
const kindOf = (id) => KINDS.findIndex((k) => k.id === id);
export const POLICE = kindOf('police'), MOTO = kindOf('moto');
const SPORT = kindOf('sport'), TAXI = kindOf('taxi');
const SPORT_PAINTS = [0xe8322a, 0xf4b400, 0xff7a1a, 0x2a8cff, 0xc6ff3d, 0x111318, 0xf2f2f2, 0x16c2b0];
const PAINTS = [0xd8dde6, 0x1d2129, 0x8a919c, 0xb3202a, 0x22407a, 0xe8e2d0, 0x2f5d43, 0x5a5f6b, 0x0f1115, 0xc7a14a, 0x7a2238, 0x3d8fd1];
const TAXI_YELLOW = 0xf2b705;
const long = (k) => KINDS[k].hl > 4;

function pickKind(col, big, r) {
  let total = 0;
  for (let i = 0; i < KINDS.length; i++) if (big || !long(i)) total += KINDS[i].w[col];
  let x = r * total;
  for (let i = 0; i < KINDS.length; i++) if (big || !long(i)) { x -= KINDS[i].w[col]; if (x < 0) return i; }
  return 0;
}

// Drivers. wander: metres of drift in the lane. swap: seconds for a lane change. keen: how often they keep right and pass.
// room: spare metres they want for it. delay: reaction time. gap: seconds they like to leave. fuse: patience, seconds.
// (the last three are for drivers.js)
export const MOODS = [
  { id: 'calm', wander: 0.09, swap: 4.8, keen: 0.75, room: 4.5, delay: 0.38, gap: 1.0, fuse: 2.4, lazy: 0 },
  { id: 'normal', wander: 0.12, swap: 4.1, keen: 0.6, room: 3.4, delay: 0.32, gap: 0.8, fuse: 3.2, lazy: 0.05 },
  { id: 'hurried', wander: 0.07, swap: 3.3, keen: 0.9, room: 2.2, delay: 0.24, gap: 0.5, fuse: 5, lazy: 0.25 },
  { id: 'distracted', wander: 0.27, swap: 4.9, keen: 0.3, room: 4, delay: 0.65, gap: 0.8, fuse: 6, lazy: 0.4 },
  { id: 'steady', wander: 0.05, swap: 5, keen: 0, room: 6, delay: 0.45, gap: 1.1, fuse: 1e9, lazy: 0 },
];
const CALM = 0, NORMAL = 1, HURRIED = 2, DISTRACTED = 3, STEADY = 4;

// cruising speed, km/h, for each lane of a road with that many lanes
const LANES = { 2: [98, 80], 3: [114, 98, 81], 4: [118, 105, 92, 78] };
const LINK_KMH = 95, TOP = 120 / 3.6;
export const laneKmh = (lane, lanes = 4) => (LANES[lanes] || LANES[4])[Math.min(lane, (LANES[lanes] || LANES[4]).length - 1)];
// how fast people drive in each district, against those speeds
const PACE = { ocean: 0.8, belle: 0.87, marina: 0.96, resort: 0.92, downtown: 0.9, arts: 0.94, wynwood: 0.92, express: 1.06, brickell: 0.93, havana: 0.9, airport: 1.03, suburb: 0.96, glades: 1.05, farms: 1, keywest: 0.87, keys: 1, overseas: 1.06, causeway: 1, port: 0.94, islands: 0.9, interchange: 0.92,
  ftbeach: 0.84, isles: 0.9, olas: 0.86, riverwalk: 0.92, broward: 1.06, ftport: 0.98, i95: 1.08, a1a: 0.95, inlet: 1.02 };
const LATERAL = 3.3; // m/s² of cornering that ordinary drivers accept
const CELL = 8; // metres between rows of the tables
const BUMPER = 2.4; // metres always left between two cars, however bad the timing

export const mod = (a, n) => a - n * Math.floor(a / n);
/** Soft step with no jerk at either end, and its first two derivatives. */
const S = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (10 + u * (6 * u - 15)));
const S1 = (u) => (u <= 0 || u >= 1 ? 0 : 30 * u * u * (1 - u) * (1 - u));
const S2 = (u) => (u <= 0 || u >= 1 ? 0 : 60 * u * (1 - u) * (1 - 2 * u));

// ---------------------------------------------------------------- when a car gets where

/** Speeds a driver can really follow: gentle on the gas, firmer on the brakes, no sudden changes. want is a closed ring. */
function drive(want) {
  const n = want.length, v = Float64Array.from(want);
  for (let i = 0; i < 2 * n; i++) { const a = v[i % n]; v[(i + 1) % n] = Math.min(v[(i + 1) % n], Math.sqrt(a * a + 2 * 0.85 * CELL)); }
  for (let i = 2 * n; i > 0; i--) { const a = v[i % n]; v[(i - 1) % n] = Math.min(v[(i - 1) % n], Math.sqrt(a * a + 2 * 1.5 * CELL)); }
  for (let pass = 0; pass < 2; pass++) {
    const q = Float64Array.from(v);
    for (let i = 0; i < n; i++) { let sum = 0; for (let j = -3; j <= 3; j++) sum += q[(i + j + n) % n]; v[i] = sum / 7; }
  }
  return v;
}

/** Curvature for each row of a path, eased over the joints between roads. */
function curves(legs, n) {
  const k = new Float64Array(n), out = new Float64Array(n + 1);
  for (const l of legs) for (let p = l.p0; p < l.p0 + l.b - l.a; p += CELL) k[p / CELL] = l.road.kappa(l.a + p - l.p0);
  for (let i = 0; i <= n; i++) { let sum = 0; for (let j = -3; j <= 3; j++) sum += k[mod(i + j, n)] * (4 - Math.abs(j)); out[i] = sum / 16; }
  return out;
}

/** Time against distance round a closed path, from the speed every CELL metres. Acceleration is constant inside a row. */
class Clock {
  constructor(v) {
    const n = (this.n = v.length), V = (this.V = new Float64Array(n + 1)), T = (this.T = new Float64Array(n + 1)), A = (this.A = new Float64Array(n + 1));
    V.set(v); V[n] = V[0];
    for (let i = 0; i < n; i++) { T[i + 1] = T[i] + (2 * CELL) / (V[i] + V[i + 1]); A[i] = (V[i + 1] * V[i + 1] - V[i] * V[i]) / (2 * CELL); }
    A[n] = A[0];
    this.P = T[n]; this.len = n * CELL;
    const bins = Math.ceil(this.P / BIN) + 1, B = (this.B = new Uint16Array(bins));
    for (let b = 0, i = 0; b < bins; b++) { while (i < n - 1 && T[i + 1] <= b * BIN) i++; B[b] = i; }
  }
  /** Where a car is `time` seconds into the path: { p, v, a }. */
  at(time, out) {
    const x = mod(time, this.P), T = this.T, last = this.n - 1;
    let i = this.B[Math.floor(x / BIN)];
    while (i < last && T[i + 1] <= x) i++;
    const u = x - T[i], v = this.V[i], a = this.A[i];
    out.p = Math.min((i + 1) * CELL - 1e-9, i * CELL + v * u + 0.5 * a * u * u);
    out.v = v + a * u;
    // the brakes are not pressed in steps: blend from row to row
    const f = out.p / CELL - i - 0.5, b = this.A[f < 0 ? (i || this.n) - 1 : i + 1];
    out.a = a + (b - a) * Math.abs(f);
  }
  /** Seconds from the start of the path to p (0 <= p <= len). */
  time(p) {
    const i = Math.min(this.n - 1, Math.floor(p / CELL)), x = p - i * CELL, v = this.V[i];
    return x <= 0 ? this.T[i] : this.T[i] + (2 * x) / (v + Math.sqrt(Math.max(0, v * v + 2 * this.A[i] * x)));
  }
  speed(p) { const i = Math.min(this.n - 1, Math.floor(p / CELL)), f = p / CELL - i; return this.V[i] + (this.V[i + 1] - this.V[i]) * f; }
}
const BIN = 0.25;

/**
 * Slow a lane down between a and b (metres, b may pass the end of the ring) so that a car loses exactly `late` seconds.
 * Eases in and out over `ease` metres.
 */
function slower(v, a, b, ease, late) {
  const n = v.length, i0 = Math.floor(a / CELL), i1 = Math.ceil(b / CELL), W = []; // the first and last rows stay as they were
  for (let i = i0; i <= i1; i++) W.push(S((i * CELL - a) / ease) * S((b - i * CELL) / ease));
  const lost = (k) => {
    let sum = 0;
    for (let i = i0; i < i1; i++) { const u = v[mod(i, n)], w = v[mod(i + 1, n)]; sum += 2 * CELL / (u * (1 - k * W[i - i0]) + w * (1 - k * W[i + 1 - i0])) - 2 * CELL / (u + w); }
    return sum;
  };
  let lo = 0, hi = 0.8;
  for (let i = 0; i < 48; i++) { const k = (lo + hi) / 2; if (lost(k) < late) lo = k; else hi = k; }
  for (let i = i0; i <= i1; i++) v[mod(i, n)] *= 1 - lo * W[i - i0];
  return lo;
}
/** Seconds lost between a and b at `ratio` of the speed: used to choose how many whole slots a slower lane falls back. */
const lateFor = (v, a, b, ratio) => { let sum = 0; for (let i = Math.ceil(a / CELL); i < b / CELL; i++) sum += (CELL / v[i % v.length]) * (1 / ratio - 1); return sum; };

// ---------------------------------------------------------------- one stream of cars

const Q = { p: 0, v: 0, a: 0 };

class Stream {
  /**
   * legs: [{ road, a, b, p0, end }]: the path. a..b are stations (b may pass the end of a loop), p0 metres into the path,
   *       end: the car's d as it leaves the leg.
   * v: speed for each row of the table; curve: curvature for each row.
   * moves: [{ leg, a, b, len, d0, d1 }] in path metres: a change of lane len metres long that starts somewhere in a..b.
   */
  constructor(traffic, { legs, v, curve, headway, slots, offset, moves, fill, big, col, spare }) {
    Object.assign(this, { traffic, legs, curve, headway, slots, offset, moves, spare });
    this.index = traffic.streams.length;
    this.clock = new Clock(v); this.len = this.clock.len;
    this.P = slots * headway; // equal to clock.P to a few billionths
    this.base = traffic.ids; traffic.ids += slots;
    this.zones = []; // where its cars may use the lane on their right
    traffic.streams.push(this);
    for (const leg of legs) traffic.on[leg.road.index].push({ st: this, leg });
    // which leg, and which move comes next, for every row of the table
    this.leg = new Uint8Array(this.clock.n + 1); this.move = new Uint8Array(this.clock.n + 1);
    for (let i = 0, l = 0, m = 0; i <= this.clock.n; i++) {
      while (l < legs.length - 1 && legs[l + 1].p0 <= i * CELL) l++;
      while (m < moves.length && moves[m].b < i * CELL) m++;
      this.leg[i] = l; this.move[i] = m;
    }
    this.fillSlots(fill, big, col);
  }

  /** Which slots hold a car, and who drives it. */
  fillSlots(fill, big, col) {
    const seed = this.traffic.city.seed, I = this.index, n = this.slots, cars = (this.cars = new Array(n).fill(null));
    for (let k = 0; k < n; k++) {
      const platoon = 0.55 + 0.9 * hash(seed + 5, I, k >> 2); // some stretches are busier than others
      if (hash(seed, I, k) >= Math.min(0.92, fill * platoon)) continue;
      const kind = pickKind(col, big(k), hash(seed + 23, I, k)), K = KINDS[kind], r = hash(seed + 31, I, k), paint = hash(seed + 37, I, k);
      const mood = long(kind) ? STEADY : kind === SPORT || kind === TAXI ? (r < 0.6 ? HURRIED : NORMAL) : r < 0.3 ? CALM : r < 0.7 ? NORMAL : r < 0.87 ? HURRIED : DISTRACTED;
      const h = (salt) => hash(seed + salt, I, k), M = MOODS[mood];
      const wave = Math.min(0.16, this.spare * 0.45), own = wave * 0.35;
      cars[k] = {
        id: this.base + k, st: this, slot: k, kind, hl: K.hl, hw: K.hw, big: long(kind), ot: K.ot, mood,
        color: kind === TAXI ? TAXI_YELLOW : kind === POLICE ? 0xf2f4f8 : kind === SPORT ? SPORT_PAINTS[Math.floor(paint * SPORT_PAINTS.length)] : PAINTS[Math.floor(paint * PAINTS.length)],
        variant: Math.floor(h(41) * 8),
        early: (h(43) - 0.5) * 2 * (this.spare - wave - own), // seconds ahead of the middle of its slot
        wave, wq: 0.33, wp: k * 0.7 + I, // the shared wave runs back through the queue like real traffic
        own, oq: 0.21 + 0.3 * h(47), op: h(49) * 6.283,
        u: h(53), swap: M.swap * (0.9 + 0.25 * h(55)), lazy: h(57) < M.lazy,
        bias: (h(59) - 0.5) * (long(kind) ? 0.12 : 0.4), wander: M.wander * (0.7 + 0.6 * h(61)), dq: 0.24 + 0.26 * h(63), dp: h(65) * 6.283,
        beat: 1.25 + 0.4 * h(67), tick: h(69), // its own indicator relay
        o: null, // the object handed out by update(), made the first time the car is seen
      };
    }
    // distance in slots to the nearest car behind (or here) and ahead (or here)
    this.back = new Uint16Array(n).fill(9999); this.front = new Uint16Array(n).fill(9999);
    for (let k = 0, last = -1e4; k < 2 * n; k++) { if (cars[k % n]) last = k; this.back[k % n] = Math.min(9999, k - last); }
    for (let k = 2 * n - 1, next = 1e5; k >= 0; k--) { if (cars[k % n]) next = k; this.front[k % n] = Math.min(9999, next - k); }
  }

  /** Path position, speed and acceleration of a car at time t, on plan. */
  plan(c, t, out) {
    const a = t * c.wq + c.wp, b = t * c.oq + c.op;
    this.clock.at(c.slot * this.headway + this.offset + t + c.early + c.wave * Math.sin(a) + c.own * Math.sin(b), out);
    const rate = 1 + c.wave * c.wq * Math.cos(a) + c.own * c.oq * Math.cos(b);
    out.a = out.a * rate * rate - out.v * (c.wave * c.wq * c.wq * Math.sin(a) + c.own * c.oq * c.oq * Math.sin(b));
    out.v *= rate;
  }

  /** Nobody drives dead straight down the middle. */
  drift(c, t) {
    let d = c.bias + c.wander * Math.sin(t * c.dq + c.dp);
    if (c.mood === DISTRACTED) d += 0.32 * Math.max(0, Math.sin(t * 0.17 + c.op)) ** 6 * Math.sign(c.bias); // looking at a phone
    return d;
  }

  /**
   * How far a car has moved over into the slower lane on its right (0..1), at path position p, and how fast it is moving.
   * That lane's cars are on their own clock, so "how many slots ahead is the next one?" only ever counts down as we catch
   * up, and the whole manoeuvre can be written in it: slip in behind us, pull out again before the car in front.
   */
  visit(c, p, v, t, out) {
    out.man = out.rate = out.acc = out.blink = 0;
    if (!c.ot || !this.zones.length) return;
    let z = null, q = p;
    for (const y of this.zones) { const a = y.a - 60; if (y.whole || (p > a && p < y.b)) { z = y; break; } if (p + this.len > a && p + this.len < y.b) { z = y; q = p + this.len; break; } } // 60 m early, for the indicator
    if (!z) return;
    let behind = 1e3, ahead = 1e3, who = 0, vb = 0;
    const room = (c.hl + MOODS[c.mood].room) / z.slow + this.spare;
    for (const b of z.with) {
      const at = (b.clock.time(p) - t - b.offset) / b.headway, k = Math.floor(at), i = mod(k, b.slots), n = i + 1 < b.slots ? i + 1 : 0;
      const kb = b.back[i], kf = b.front[n];
      if (kb < 9999) { const j = b.cars[mod(i - kb, b.slots)], g = (at - k + kb) * b.headway - room - b.spare - j.hl / z.slow; if (g < behind) { behind = g; who = j.id; } }
      if (kf < 9999) { const j = b.cars[(n + kf) % b.slots], g = (k + 1 + kf - at) * b.headway - room - b.spare - j.hl / z.slow; if (g < ahead) ahead = g; }
      vb = b.clock.speed(p);
    }
    const w = c.swap * z.gain;
    if (behind + ahead < 2 * w + 2.6 * z.gain || hash(this.traffic.city.seed + 71, c.id, who) >= MOODS[c.mood].keen) return;
    const uin = behind / w, uout = ahead / w, k = (v / vb - 1) / w, A = S(uin), B = S(uout), A1 = S1(uin), B1 = S1(uout);
    let man = A * B, rate = (A1 * B - A * B1) * k, acc = (S2(uin) * B + A * S2(uout)) * k * k, soon = S(uin + 2 * k) * S(uout - 2 * k); // soon: where it will be in 2 s
    if (!z.whole) {
      const fade = c.swap * v, f = (q - z.a) / fade, g = (z.b - q) / fade, F = S(f), G = S(g);
      rate = rate * F * G + man * (S1(f) * G - F * S1(g)) / c.swap;
      acc = acc * F * G + man * (S2(f) * G + F * S2(g)) / (c.swap * c.swap);
      man *= F * G; soon *= S(f + 2 / c.swap) * S(g - 2 / c.swap);
    }
    if (!c.lazy && Math.abs(soon - man) > 0.003) out.blink = soon > man ? 1 : -1;
    out.man = man; out.rate = rate; out.acc = acc;
  }

  /**
   * Everything about how a car sits on the road at path position p, driving at v and accelerating at a. Writes into o.
   * With `own` its driver is steering (drivers.js): side, sideV and sideA are then where that has taken it, and the wish to
   * keep right is only reported (o.want, o.wantV).
   */
  pose(c, p, v, a, t, o, own = false, side = 0, sideV = 0, sideA = 0) {
    const row = Math.min(this.clock.n - 1, Math.floor(p / CELL)), leg = this.legs[this.leg[row]], road = leg.road, s = leg.a + p - leg.p0;
    let d = leg.end, d1 = 0, d2 = 0, blink = 0;
    let i = this.move[row];
    for (; i < this.moves.length; i++) { // the next change of lane that the road itself asks for
      const m = this.moves[i], len = Math.min(m.b - m.a, m.len * (c.big ? 1.25 : 1)), x = (p - m.a - c.u * (m.b - m.a - len)) / len;
      if (x >= 1) continue;
      if (m.leg === leg) { d = m.d0 + (m.d1 - m.d0) * S(x); d1 = (m.d1 - m.d0) * S1(x) / len; d2 = (m.d1 - m.d0) * S2(x) / (len * len); }
      if (x > -Math.max(45, 1.9 * v) / len) blink = Math.sign(m.d1 - m.d0);
      break;
    }
    const wd = this.drift(c, t), wv = own ? 0 : (this.drift(c, t + 0.05) - wd) * 20;
    this.visit(c, p, v, t, VISIT);
    if (!own) { side = VISIT.man * LANE_W; sideV = VISIT.rate * LANE_W; sideA = VISIT.acc * LANE_W; if (!blink) blink = VISIT.blink; }
    const vy = d1 * v + wv + sideV, ay = d2 * v * v + sideA;
    o.road = road; o.s = s; o.d = d + wd + side; o.v = v; o.p = p; o.accel = a; o.vy = vy; o.signal = blink;
    o.want = VISIT.man * LANE_W; o.wantV = VISIT.rate * LANE_W; o.wantBlink = VISIT.blink; o.lanePlan = d; o.laneV = d1 * v;
    o.lane = clamp(Math.round((o.d + road.L) / LANE_W - 0.5), 0, 5);
    const v1 = Math.max(4, v), f = p / CELL - row, bend = this.curve[row] + (this.curve[row + 1] - this.curve[row]) * f - ay / (v1 * v1);
    o.yaw = -Math.atan(vy / v1);
    // bodies lean out of a bend, bikes lean into it
    o.roll = clamp(bend * v * v * (c.kind === MOTO ? 0.09 : c.big ? -0.014 : c.kind === SPORT ? -0.007 : -0.012), -0.29, 0.29);
    o.pitch = clamp(-a * (c.big ? 0.0036 : 0.0062), -0.022, 0.05); // + = nose down
    o.steer = clamp(bend * c.hl * 1.2 * 4.5, -0.5, 0.5); // more than the real angle, so that you can see it
    o.braking = a < -0.6 ? 0.5 + 0.5 * Math.min(1, (-a - 0.6) / 5.5) : 0;
    o.blink = blink && mod(t * c.beat + c.tick, 1) < 0.55 ? blink : 0;
  }
}
const VISIT = { man: 0, rate: 0, acc: 0, blink: 0 };

/** Fixed facts about a car, copied into an object that leaves this module. */
function label(o, c) {
  if (o.id === c.id) return;
  o.id = c.id; o.kind = c.kind; o.hl = c.hl; o.hw = c.hw; o.color = c.color; o.variant = c.variant;
}
const blank = () => ({ id: -1, kind: 0, hl: 0, hw: 0, color: 0, variant: 0, road: null, s: 0, d: 0, v: 0, yaw: 0, roll: 0, pitch: 0, steer: 0, lane: 0, blink: 0, braking: 0, x: 0, y: 0, z: 0, h: 0, p: 0, accel: 0, vy: 0, signal: 0, want: 0, wantV: 0, wantBlink: 0, lanePlan: 0, laneV: 0 });

// ---------------------------------------------------------------- all of it

export class Traffic {
  /** density: 0.4 (empty roads) to 2.4 (gridlock). */
  constructor(city, density = 1) {
    this.city = city; this.density = density;
    this.streams = []; this.ids = 0;
    this.on = city.roads.map(() => []);
    // more cars first fill more of the slots; past 1.5 the slots themselves get shorter
    const k = clamp(density / 1.5, 1, 1.6);
    this.set = { slot: 1.75 / k, pair: 1.6 / k, ramp: 1.7 / k, fill: density };
    for (const road of city.roads) if (road.loop) this.loop(road);
    for (const flow of city.flows) this.circuit(flow);
    this.all = []; this.count = 0; this.near = []; this.nearCount = 0; this.events = [];
    this.seen = new Int32Array(this.ids).fill(-1); this.frame = 0;
    this.pick = []; this.copies = []; this.windows = [];
    this.drivers = new Drivers(this);
  }

  /** Steady speed for each row of a stretch of road, km/h -> m/s, before bends. */
  cruise(road, s, kmh) { return Math.min(TOP, (kmh / 3.6) * (PACE[road.districtAt(s).kit] ?? 1)); }
  /** Seconds a car may be early or late, when `head` seconds must always leave room for the longest pair at speed v. */
  spareFor(head, v) { return clamp((head - (8.3 + 2.65 + BUMPER) / v) / 2, 0.01, 0.27 * head); }

  loop(road) {
    const R = road.lanes, kmh = LANES[R] || LANES[4], n = road.len / CELL, J = road.junctions, set = this.set;
    // start the path in the middle of the longest stretch between an exit and the next merge
    let from = 0, best = -1;
    J.forEach((j, i) => { if (j.kind !== 'exit') return; const gap = road.ahead(j.at, J[(i + 1) % J.length].at) || road.len; if (gap > best) { best = gap; from = Math.round(road.station(j.at + gap / 2) / CELL) * CELL; } });
    const at = (j) => road.station(j.at - from), joins = J.filter((j) => j.kind === 'merge').map(at).sort((a, b) => a - b), exits = J.filter((j) => j.kind === 'exit').map(at).sort((a, b) => a - b);
    // the whole road slows for a bend together, so faster lanes stay faster
    const top = Float64Array.from({ length: n }, (_, i) => this.cruise(road, from + i * CELL, kmh[0]));
    const bend = top.map((v, i) => { let k = 0; for (let j = -1; j <= 1; j++) k = Math.max(k, Math.abs(road.kappa(from + (i + j) * CELL))); return Math.min(1, Math.sqrt(LATERAL / Math.max(1e-6, k)) / v); });
    const lane = (i, f = () => 1) => drive(top.map((_, j) => Math.min(TOP, this.cruise(road, from + j * CELL, kmh[i])) * bend[j] * f(j * CELL)));
    const legs = (end) => [{ road, a: from, b: from + road.len, p0: 0, end }];
    const seedOff = (salt) => hash(this.city.seed + 7, road.index, salt) * 1000;

    const S_ = [], curve = curves(legs(0), n);
    for (let i = 0; i < R - 2; i++) {
      const v = lane(i), P = new Clock(v).P, slots = 2 * Math.max(1, Math.round(P / set.slot / 2)), headway = P / slots;
      S_.push(new Stream(this, { legs: legs(road.laneCenter(i)), v, curve, headway, slots, offset: seedOff(i), moves: [], fill: set.fill * [0.4, 0.52][i], col: i,
        big: (k) => k % 2 === 0, spare: this.spareFor(headway, Math.min(...v)) }));
    }
    // the pair that zips together wherever the ramps need the right lane
    const shared = (p) => joins.some((m, i) => p > m - 230 && p < exits[i] + 200);
    const vl = lane(R - 2, (p) => (shared(p) ? 0.94 : 1)), vr = Float64Array.from(vl), Pl = new Clock(vl).P;
    const slots = Math.max(1, Math.round(Pl / (2 * set.pair))), headway = Pl / slots, open = [];
    let late = 0;
    joins.forEach((m, i) => {
      const a = exits[(i + exits.length - 1) % exits.length] + 185 - (i ? 0 : road.len), b = m - 215; // from the last exit to this merge
      const A = i ? a : a + road.len, B = i ? b : b + road.len, ease = Math.min(180, (b - a) / 3.2);
      let k = Math.round(lateFor(vl, A, B, kmh[R - 1] / kmh[R - 2]) / headway), slow = 0;
      for (; k > 0; k--) { const v = Float64Array.from(vr); slow = slower(v, A, B, ease, k * headway); if (slow < 0.33) { vr.set(v); break; } }
      late += k; open.push({ a: A, b: B, ease, k, slow });
    });
    const cl = new Clock(vl), cr = new Clock(vr), offset = seedOff(9);
    const zip = cr.time(joins[0]) - cl.time(joins[0]); // how late the right stream is at the first zip
    let vmin = 99; for (let i = 0; i < n; i++) if (shared(i * CELL)) vmin = Math.min(vmin, vl[i]);
    const spare = this.spareFor(headway / 2, vmin), dl = road.laneCenter(R - 2), dr = road.laneCenter(R - 1), moves = [];
    joins.forEach((m, i) => {
      moves.push({ a: m - 202, b: m - 22, len: 105, d0: dr, d1: dl }, { a: exits[i] + 4, b: exits[i] + 178, len: 105, d0: dl, d1: dr });
    });
    const legR = legs(dr);
    for (const m of moves) m.leg = legR[0];
    const pair = { fill: set.fill * 0.72, curve, headway, spare };
    const left = new Stream(this, { ...pair, legs: legs(dl), v: vl, slots, offset, moves: [], col: R - 2, big: () => false });
    const right = new Stream(this, { ...pair, legs: legR, v: vr, slots: slots + late, offset: offset + zip - headway / 2, moves, col: 3, big: () => true });

    // where cars may keep right, and which streams they have to fit between
    for (let i = 0; i + 1 < S_.length; i++) this.zone(S_[i], [S_[i + 1]], 0, road.len, true);
    if (S_.length) joins.forEach((m, i) => { this.zone(S_.at(-1), [left, right], m - 15, exits[i]); const o = open[i]; this.zone(S_.at(-1), [left], o.a, o.b); });
    for (const o of open) if (o.k) this.zone(left, [right], o.a + o.ease * 0.7, o.b - o.ease * 0.7);
  }

  circuit(flow) {
    const { roads } = this.city, set = this.set, LANES6 = { 1: [0, 0, 0, 0, 0, 0], 2: [1, 0, 1, 0, 1, 0], 3: [0, 1, 2, 0, 1, 2] };
    let len = 0;
    const legs = flow.map((l) => { const leg = { road: roads[l.road], a: l.a, b: l.b, p0: len, end: 0 }; len += l.b - l.a; return leg; });
    const n = Math.round(len / CELL), want = new Float64Array(n);
    for (const leg of legs) for (let p = leg.p0; p < leg.p0 + leg.b - leg.a; p += CELL) {
      const s = leg.a + p - leg.p0, road = leg.road, k = Math.max(Math.abs(road.kappa(s)), Math.abs(road.kappa(s + CELL)), 1e-6);
      want[p / CELL] = Math.min(this.cruise(road, s, road.loop ? (LANES[road.lanes] || LANES[4]).at(-1) + 3 : LINK_KMH), Math.sqrt(LATERAL / k));
    }
    const v0 = drive(want), P = new Clock(v0).P, slots = Math.max(1, Math.round(P / (6 * set.ramp))), headway = P / slots, step = headway / 6;
    // On a wide link the lanes to the right are slower. Each falls back whole rounds of six, so the order at the end is the order at the start.
    const wides = legs.filter((l) => !l.road.loop && l.road.wide > 1).map((leg) => {
      const N = leg.road.len, a = leg.p0 + 290, b = leg.p0 + N - 445, ease = Math.min(200, (b - a) / 3.2), out = [{ k: 0, v: v0 }];
      for (let lane = 1, prev = 0; lane < leg.road.wide; lane++) {
        let k = Math.max(prev + 1, Math.round(lateFor(v0, a, b, lane === 1 ? 0.83 : 0.71) / headway)), v = null;
        for (; k > prev; k--) { v = Float64Array.from(v0); if (slower(v, a, b, ease, k * headway) < 0.36) break; }
        if (k <= prev) v = out[lane - 1].v;
        out.push({ k, v }); prev = k;
      }
      return { leg, a, b, ease, lanes: out };
    });
    const offset = hash(this.city.seed + 7, 99, flow[0].road) * 1000, curve = curves(legs, n), group = [];
    for (let r = 0; r < 6; r++) {
      const v = Float64Array.from(v0), moves = [], mine = legs.map((l) => ({ ...l }));
      let late = 0;
      for (const w of wides) {
        const lane = LANES6[w.leg.road.wide][r], L = w.lanes[lane], N = w.leg.road.len, leg = mine[legs.indexOf(w.leg)], p = leg.p0, d = lane * LANE_W;
        late += L.k;
        for (let i = Math.floor(w.a / CELL); i <= Math.ceil(w.b / CELL); i++) v[i] = L.v[i];
        if (lane) moves.push({ leg, a: p + 160, b: p + 300, len: 70 + 28 * lane, d0: 0, d1: d }, { leg, a: p + N - 432, b: p + N - 238, len: 76 + 30 * lane, d0: d, d1: 0 });
      }
      mine.forEach((leg) => {
        const road = leg.road;
        if (!road.loop) return;
        const aux = road.laneCenter(road.lanes), own = road.laneCenter(road.lanes - 1), p = leg.p0, q = p + leg.b - leg.a;
        leg.end = aux;
        moves.push({ leg, a: p + 6, b: p + 200, len: 100, d0: aux, d1: own }, { leg, a: q - 220, b: q - 16, len: 100, d0: own, d1: aux });
      });
      moves.sort((x, y) => x.a - y.a);
      let vmin = 99; for (const x of v0) vmin = Math.min(vmin, x);
      group.push(new Stream(this, { legs: mine, v, curve, headway, slots: slots + late, offset: offset + r * step, moves, fill: set.fill * 0.68, col: r === 2 || r === 4 ? 3 : r % 2 ? 1 : 2,
        big: () => r === 2 || r === 4, spare: this.spareFor(step, vmin) })); // the long ones keep to streams that are never neighbours
    }
    for (const w of wides) for (let lane = 0; lane + 1 < w.leg.road.wide; lane++) if (w.lanes[lane + 1].k > w.lanes[lane].k) {
      const L = LANES6[w.leg.road.wide], over = group.filter((_, r) => L[r] === lane + 1);
      group.forEach((st, r) => { if (L[r] === lane) this.zone(st, over, w.a + w.ease * 0.7, w.b - w.ease * 0.7); });
    }
  }

  /** Let stream `st` use the lane on its right between path metres a and b, in the gaps between the cars of `over`. */
  zone(st, over, a, b, whole = false) {
    if (b - a < 420) return;
    let gain = 0, slow = 99, least = 9;
    const A = st.clock.V, B = over[0].clock.V, n = st.clock.n, i0 = Math.ceil(a / CELL), i1 = Math.floor(b / CELL);
    for (let i = i0; i < i1; i++) { const r = A[i % n] / B[i % n] - 1; gain += r; least = Math.min(least, r); slow = Math.min(slow, B[i % n]); }
    gain /= i1 - i0;
    if (least > 0.02 && gain > 0.05) st.zones.push({ a, b, whole, with: over, gain, slow });
  }

  // ---------------------------------------------------------------- finding cars

  /** Finds each car whose plan puts it on `road` between s0 and s1. Fills HIT and returns how many. */
  scan(road, t, s0, s1) {
    let n = 0;
    for (const { st, leg } of this.on[road.index]) {
      const L = road.loop ? road.len : 0, lap0 = L ? Math.floor((s0 - leg.b) / L) : 0, lap1 = L ? Math.ceil((s1 - leg.a) / L) : 0;
      for (let lap = lap0; lap <= lap1; lap++) {
        const lo = Math.max(s0, leg.a + lap * L), hi = Math.min(s1, leg.b + lap * L);
        if (lo > hi) continue;
        const p0 = lo - lap * L - leg.a + leg.p0, p1 = hi - lap * L - leg.a + leg.p0;
        const k0 = Math.ceil((st.clock.time(p0) - st.spare - st.offset - t) / st.headway), k1 = Math.floor((st.clock.time(p1) + st.spare - st.offset - t) / st.headway);
        for (let k = k0; k <= k1; k++) {
          const c = st.cars[mod(k, st.slots)];
          if (!c) continue;
          st.plan(c, t, Q);
          // the end of a leg belongs to the next one, so nobody is counted twice
          if (Q.p < p0 - 1e-7 || Q.p > p1 + 1e-7 || Q.p < leg.p0 || Q.p >= leg.p0 + leg.b - leg.a) continue;
          const h = HIT[n] || (HIT[n] = { c: null, lap: 0, p: 0, v: 0, a: 0 });
          h.c = c; h.lap = lap * L; h.p = Q.p; h.v = Q.v; h.a = Q.a; // lap: metres to add to its station
          n++;
        }
      }
    }
    return n;
  }

  /** PURE. Append the cars on `road` with s in [s0, s1] (on a loop, s is unwrapped into that window). Returns the new count. */
  fill(road, t, s0, s1, out, n0 = 0) {
    const m = this.scan(road, t, s0, s1);
    for (let i = 0; i < m; i++) {
      const h = HIT[i], o = out[n0 + i] || (out[n0 + i] = blank());
      label(o, h.c);
      h.c.st.pose(h.c, h.p, h.v, h.a, t, o);
      o.s += h.lap;
    }
    return n0 + m;
  }

  // ---------------------------------------------------------------- one frame

  /**
   * Work out every car to draw, and how the drivers near the player react.
   * views: [{ road, s0, s1 }]; player: { road, s, d, v, yaw, hl, hw, braking, ghost } or null (ghost > 0: just respawned, touches nobody); others: the same for remote players.
   * skip: bit per lane to leave empty (the menus clear the left lanes for the showcase car).
   */
  update({ t, dt = 0, road = null, s = 0, player = null, others = null, views = null, skip = 0 }) {
    this.frame++; this.events.length = 0;
    let n = 0;
    const pick = this.pick, W = this.windows, playing = !!player;
    if (!player && !skip) player = this.drivers.linger(t, road, s);
    this.drivers.begin(t, dt, player);
    // the player's surroundings first: their stations count in the player's laps
    W.length = 0;
    if (player) this.drivers.reach(player, W);
    const mine = W.length;
    if (views) for (const v of views) W.push(v);
    else if (road) W.push({ road, s0: s - 120, s1: s + 560 });
    for (let w = 0; w < W.length; w++) {
      const m = this.scan(W[w].road, t, W[w].s0, W[w].s1);
      for (let i = 0; i < m; i++) {
        const h = HIT[i], c = h.c;
        if (this.seen[c.id] === this.frame) continue;
        this.seen[c.id] = this.frame;
        const o = c.o || (c.o = this.drivers.seat(blank(), c));
        label(o, c);
        o.lap = h.lap; o.pp = h.p; o.pv = h.v; o.pa = h.a; o.local = w < mine;
        if (!o.awake) pick[n++] = o;
      }
    }
    // cars that someone is holding up may be far from their plan: find those by name
    n = this.drivers.gather(t, pick, n);
    pick.length = n;
    if (player) this.drivers.step(t, dt, player, others, pick, n);
    else for (let i = 0; i < n; i++) { const o = pick[i]; o.c.st.pose(o.c, o.pp, o.pv, o.pa, t, o); o.s += o.lap; }

    let m = 0;
    for (let i = 0; i < n; i++) {
      const o = pick[i];
      o.shown = false;
      if (o.hidden || (skip && this.skipped(o, skip))) continue;
      for (let w = mine; w < W.length; w++) {
        const v = W[w];
        if (v.road !== o.road) continue;
        if (o.s >= v.s0 && o.s <= v.s1) { o.shown = true; break; }
        if (v.road.loop) { const x = o.s + v.road.len * Math.round(((v.s0 + v.s1) / 2 - o.s) / v.road.len); if (x >= v.s0 && x <= v.s1) { o.shown = true; break; } }
      }
      if (!o.shown && !o.local) continue;
      o.road.toWorld(o.s, o.d, o);
      if (o.shown) this.all[m++] = o;
    }
    this.count = m;
    this.nearCount = playing ? this.beside(player, pick, n) : 0;
    return this.all;
  }

  /** Is this car in, or about to use, a lane that must stay empty? */
  skipped(o, skip) {
    const { road } = o, lane = (d) => clamp(Math.round((d + road.L) / LANE_W - 0.5), 0, 31), st = o.c.st;
    if (skip & (1 << lane(o.d)) || skip & (1 << lane(o.lanePlan))) return true;
    for (const m of st.moves) if (m.leg.road === road) { const u = m.a - o.p; if (u > -300 && u < 240 && (skip & (1 << lane(m.d0)) || skip & (1 << lane(m.d1)))) return true; }
    return false;
  }

  /** Cars that matter to the player, in the player's own road coordinates. */
  beside(player, pick, n) {
    const { near, copies } = this, P = player;
    let m = 0, k = 0;
    for (let i = 0; i < n; i++) {
      const o = pick[i];
      if (o.hidden || !o.local) continue;
      if (o.road === P.road) { if (Math.abs(o.s - P.s) < 230) near[m++] = o; continue; }
      if (!(Math.abs(o.fx - P.s) <= 230)) continue; // fx is NaN on roads that are not beside the player's
      const q = copies[k] || (copies[k] = blank()); k++;
      label(q, o);
      P.road.project(o.x, o.z, o.fx, PR);
      // close by it is exact; further off, where a straight line would leave the bend, follow the road instead
      const f = clamp((Math.abs(o.fx - P.s) - 60) / 50, 0, 1);
      let turn = o.h + o.yaw - PR.h; turn -= 2 * Math.PI * Math.round(turn / (2 * Math.PI));
      q.s = PR.s + (o.fx - PR.s) * f; q.d = PR.d + (o.fy - PR.d) * f; q.yaw = turn + (o.yaw - turn) * f;
      q.road = P.road; q.from = o.road; q.v = o.v; q.x = o.x; q.y = o.y; q.z = o.z; q.h = o.h;
      q.roll = o.roll; q.pitch = o.pitch; q.steer = o.steer; q.lane = o.lane; q.blink = o.blink; q.braking = o.braking; q.accel = o.accel; q.vy = o.vy;
      near[m++] = q;
    }
    return m;
  }

  /** Something went badly wrong at (road, s, d): drivers close by brake, steer away and put their hazards on. */
  alarm(road, s, d) { this.drivers.alarm(road, s, d); }
}
const PR = { s: 0, d: 0, h: 0 }, HIT = [];
