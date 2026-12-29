// The Tempo 88 flies: nitro lifts it over the traffic, and when the nitro stops it comes down by itself. Height is metres above the
// road it follows, so bends, bridges and exits work as on the ground. Three rules keep it fair and tidy: it never goes up or down
// through a sign or a bridge, it does not land on anybody, and it cannot hang in the air for ever.
import { clamp, damp } from './util.js';

export const CRUISE = 12.4; // over lamps (11 m) and exit signs (10.6 m)
export const HIGH = 15; // over another road (8 m up) and the lorries on it
const LOW = 4, TOP = 11; // signs, arches and traffic lights fill what is between these heights (metres)
const UP = 9.5, DOWN = 8.5, SOFT = 1.6, EASE = 2.4, SETTLE = 2.2, LAG = 0.2; // metres a second; how it slows near the height it wants; how long it takes to get going
const PATIENCE = 2.5; // seconds it waits for room below; then it lands all the same, and nothing can touch it for a moment

/** How high a vehicle is (they only carry their length): lorries and buses, vans, cars. */
export const roofOf = (c) => (c.hl > 4 ? 4.3 : c.hl > 2.55 ? 2.4 : 1.7);

/** Seconds to come down from a height to another. */
export function timeDown(from, to = 0) {
  if (from <= to) return 0;
  const fast = DOWN / SETTLE, slow = SOFT / SETTLE; let t = LAG;
  if (from > fast) { t += (from - Math.max(fast, to)) / DOWN; from = fast; }
  if (from > to && from > slow) { t += Math.log(from / Math.max(slow, to)) / SETTLE; from = slow; }
  return from > to ? t + (from - to) / SOFT : t;
}
/** Seconds to climb from a height to another on the way to `goal`. */
export function timeUp(from, to, goal = CRUISE) {
  if (from >= to) return 0;
  const bend = goal - UP / EASE; let t = LAG;
  if (from < bend) { t += (Math.min(bend, to) - from) / UP; from = bend; }
  return from < to ? t + Math.log((goal - from) / Math.max(0.05, goal - to)) / EASE : t;
}

const STEP = 8, SPOT = {};
/** Does another road pass over this one here? Worked out when first asked. */
function under(road, s) {
  if (!road.city?.clear) return false;
  const i = Math.floor((road.station?.(s) ?? s) / STEP), T = road._under ||= new Int8Array(Math.ceil(road.len / STEP) + 1).fill(-1);
  if (i < 0 || i >= T.length) return false;
  if (T[i] < 0) { road.toWorld(Math.min(road.len - 1, (i + 0.5) * STEP), 0, SPOT); T[i] = road.city.clear(SPOT.x, SPOT.z, 3, { skip: road, low: SPOT.y + 3, high: SPOT.y + 16 }) ? 0 : 1; }
  return T[i] === 1;
}
/** What hangs over the road between two stations: [{ a, b, high }], nearest first. */
export function overhead(road, s0, s1) {
  const out = [];
  for (const g of road.signs ?? []) if (g.put === 'gantry' || g.put === 'arch' || g.put === 'signal') { const s = s0 + ahead(road, g.s, s0); if (s <= s1) out.push({ a: s - 2, b: s + 1, high: TOP }); }
  for (const g of road.trapsIn?.(s0, s1) ?? []) { const s = s0 + ahead(road, g.s ?? g, s0); if (s <= s1) out.push({ a: s - 1, b: s + 1, high: TOP }); }
  let l = null;
  for (let i = Math.floor(s0 / STEP); i * STEP <= s1; i++) if (under(road, (i + 0.5) * STEP)) { if (l && l.b === i * STEP) l.b += STEP; else out.push(l = { a: i * STEP, b: (i + 1) * STEP, high: HIGH - 0.8 }); }
  return out.sort((p, q) => p.a - q.a);
}
const ahead = (road, s, from) => { const d = s - (road.loop ? road.station(from) : from); return road.loop ? ((d % road.len) + road.len) % road.len : d < 0 ? Infinity : d; };

export class Flight {
  constructor() { this.reset(); }
  /** alt: metres above the road; climb: metres a second; fold: 0 wheels on the road .. 1 wheels flat; safe: landing although somebody is there. */
  reset() { this.alt = 0; this.climb = 0; this.fold = 0; this.held = 0; this.safe = false; }

  /** want: the nitro is on. The rest is where the car is, and the traffic round it. Returns 'land' in the moment it touches down. */
  step(dt, { want, v, s, d, hl, hw, road, traffic, n }) {
    if (!want && this.alt === 0 && this.fold === 0) return null;
    let goal = want ? CRUISE : 0;
    // ---- signs and bridges: over them or under them
    const rush = Math.max(v, 4), far = rush * 1.3 * Math.max(timeDown(this.alt), timeUp(0, 14, HIGH)) + 40; let stay = false;
    for (const o of overhead(road, s - hl - 6, s + far)) {
      if (o.b < s - hl) continue;
      const t = Math.max(0, o.a - s - hl) / rush, top = Math.max(CRUISE, o.high + 0.8);
      if (this.alt >= LOW - 0.6 || (want && t > timeUp(this.alt, o.high, top) * 1.2 + 0.25)) { if (want ? t < timeUp(this.alt, top - 0.1, top) + 1 : t < timeDown(this.alt, LOW - 1) * 1.15 + 0.2) goal = Math.max(goal, top); }
      else stay = true; // too close to clear it: down until it is behind
    }
    if (stay) goal = 0;
    // ---- nobody lands on a car
    this.safe = false;
    if (goal === 0 && this.alt > 0) {
      const end = timeDown(this.alt) + 0.3; let roof = 0;
      for (let i = 0; i < n; i++) {
        const c = traffic[i], wide = hw + c.hw + 0.35, long = hl + c.hl + 1.5; if (Math.abs(c.d - d) > wide) continue;
        const h = roofOf(c), from = Math.max(0, timeDown(this.alt, h) - 0.3), x = c.s - s, dv = c.v - v, p = x + dv * from, q = x + dv * end; // where it is while we are lower than its roof
        if (Math.min(p, q) < long && Math.max(p, q) > -long) roof = Math.max(roof, h);
      }
      if (roof && this.alt > 0.6) { this.held += dt; if (this.held < PATIENCE) goal = Math.max(this.alt > roof + 0.6 ? roof + 0.7 : this.alt, roof + 0.7); else this.safe = true; }
    }
    if (goal > 0 && want) this.held = 0;
    // ---- up and down
    const gap = goal - this.alt, pace = gap >= 0 ? Math.min(UP, gap * EASE) : goal > 0 ? Math.max(-DOWN, gap * SETTLE) : -Math.max(SOFT, Math.min(DOWN, this.alt * SETTLE));
    this.climb = damp(this.climb, pace, 11, dt);
    const was = this.alt; this.alt = Math.max(0, this.alt + this.climb * dt);
    const out = goal === 0 && timeDown(this.alt) < 0.95; // wheels out before it touches
    const flat = !out && this.alt > 0.3; this.fold = clamp(this.fold + (flat ? dt / 0.5 : -dt / 0.55), 0, 1);
    if (this.alt === 0) { this.climb = Math.max(0, this.climb); this.held = 0; if (was > 0) return 'land'; }
    return null;
  }
}
