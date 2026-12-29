// Close Call pays for complete overtakes. Speed and clearance at the car
// determine how much the multiplier grows. Only banked points pay cash.
import { clamp } from './util.js';
import { boxGap, HIT_SLACK } from './physics.js';
import { LANE_W } from './road.js';

export const COMBO_TIME = 5;
export const MAX_MULT = 12;
export const MIN_KMH = 80;
export const TIERS = [
  { max: 0.35, name: 'RAZOR CLOSE', nitro: 0.16 },
  { max: 0.8, name: 'CLOSE CALL', nitro: 0.1 },
  { max: 1.5, name: 'NEAR MISS', nitro: 0.06 },
];
export const MAX_GAP = TIERS.at(-1).max;
const REPEAT_DELAY = 15;

// Match the dashed separators in pavement.js as the right lane tapers.
// Neither solid edge line counts. The single-lane bridge still pays for passes.
export function onDivider(left, right, d) {
  const offset = d + left, stripe = Math.round(offset / LANE_W) * LANE_W;
  return stripe > 0 && stripe < left + right - 1.2 && Math.abs(offset - stripe) <= 0.55;
}

// A close, fast cut builds much more combo than several slow, wide ones.
// Use a continuous curve so crossing a label threshold never halves the reward.
export function rateCut(gap, kmh, line, cockpit, tandem) {
  const tight = clamp(1 - gap / MAX_GAP, 0, 1);
  const pace = clamp((kmh - MIN_KMH) / 220, 0, 1.3);
  const gain = 0.1 + 0.12 * pace + tight * (0.23 + 0.55 * pace) + (line ? 0.25 : 0);
  const base = (95 + 375 * tight ** 2) * (0.75 + 1.6 * pace);
  const factor = 1 + (line ? 0.25 : 0) + (cockpit ? 0.1 : 0) + (tandem ? 0.1 : 0);
  return { gain, base: base * factor };
}

export class Scorer {
  constructor() { this.cashMult = 1; this.reset(); }

  reset() {
    this.run = 0;
    this.bestCombo = 0;
    this.near = new Map();
    this.passed = new Map();
    this.time = 0;
    this.clearCombo();
  }

  clearCombo() {
    this.pending = 0;
    this.chain = 0;
    this.mult = 1;
    this.timer = 0;
    this.lastAward = null;
  }

  get total() { return this.run + Math.round(this.pending); }

  update(dt, car, traffic, n, ev, road, cockpit = false, tandem = false) {
    this.time += dt;
    const kmh = car.v * 3.6;
    // The previous cached main module calls update without the road.
    const left = road?.edgeAt(car.s, -1) ?? Infinity, right = road?.edgeAt(car.s, 1) ?? Infinity;
    const inBounds = car.d >= -left && car.d <= right;
    if (this.timer > 0) {
      // Only a real pass starts speed scoring. Cones and traps cannot farm it.
      if (this.chain && kmh > 170 && inBounds && car.ghost <= 0)
        this.pending += (kmh - 170) * Math.min(dt, this.timer) * this.mult;
      this.timer -= dt;
      if (this.timer <= 1e-8) this.bank(ev);
    }

    // IDs are stable even if traffic leaves the render window. Expire in insertion order.
    for (const [id, until] of this.passed) {
      if (until > this.time) break;
      this.passed.delete(id);
    }
    for (let i = 0; i < n; i++) {
      const c = traffic[i], rel = car.s - c.s, win = car.hl + c.hl + MAX_GAP;
      if (rel <= -win || rel > win + 10 || this.passed.has(c.id)) continue;
      let r = this.near.get(c.id);
      if (rel >= win) {
        if (!r) continue;
        r.cockpit &&= cockpit;
        this.near.delete(c.id);
        if (!r.dead && r.min < MAX_GAP && car.ghost <= 0 && inBounds && r.kmh >= MIN_KMH && kmh >= MIN_KMH && car.v > c.v) {
          this.award(r, car, ev);
          this.passed.set(c.id, this.time + REPEAT_DELAY);
        }
        continue;
      }
      if (!r) {
        if (rel >= 0) continue; // must approach from behind
        r = { min: Infinity, center: Infinity, cockpit };
        this.near.set(c.id, r);
      }
      r.seen = this.time;
      const gap = boxGap(car.s, car.d, car.hl, car.hw, car.yaw, c.s, c.d, c.hl, c.hw, c.yaw || 0);
      if (gap < -HIT_SLACK || car.ghost > 0 || !inBounds || car.alt > 0.8) r.dead = true; // flying over somebody is not a close call
      r.min = Math.min(gap, r.min);
      r.cockpit &&= cockpit;
      // Sample the divider and passing side while abreast. Steering back onto
      // the stripe after the other vehicle is clear earns no extra points.
      if (Math.abs(rel) < r.center) {
        r.center = Math.abs(rel);
        r.kmh = kmh;
        r.side = Math.sign(c.d - car.d);
        r.line = onDivider(left, right, car.d);
        r.tandem = tandem;
      }
    }
    for (const [id, r] of this.near) if (r.seen !== this.time) this.near.delete(id);
  }

  award(r, car, ev) {
    const tier = TIERS.findIndex(t => r.min < t.max);
    if (tier < 0) return;
    const split = this.lastAward && this.time - this.lastAward.t <= 0.35 && r.side * this.lastAward.side < 0;
    const { gain, base } = rateCut(r.min, r.kmh, r.line, r.cockpit, r.tandem);
    this.mult = Math.min(MAX_MULT, Math.round((this.mult + gain + (split ? 0.5 : 0)) * 10) / 10);
    const pts = Math.round(base * this.mult);
    this.pending += pts;
    this.chain++;
    this.timer = COMBO_TIME;
    car.nitro = Math.min(1, car.nitro + TIERS[tier].nitro);
    ev.push({ type: 'near', name: r.line ? 'WHITE LINE' : TIERS[tier].name, pts, side: r.side, tier,
      gap: Math.max(0, r.min), cockpit: r.cockpit, tandem: r.tandem, line: r.line });
    if (split) {
      const bonus = Math.round(450 * this.mult);
      this.pending += bonus;
      ev.push({ type: 'split', name: 'THREAD THE NEEDLE', pts: bonus });
      this.lastAward = null;
    } else this.lastAward = { t: this.time, side: r.side };
  }

  bonus(pts, name, side, ev) {
    const p = Math.round(pts * this.mult);
    this.pending += p;
    this.timer = Math.max(this.timer, COMBO_TIME * 0.7);
    ev.push({ type: 'near', name, pts: p, side, tier: 2, bonus: true });
  }

  bank(ev) {
    if (this.pending > 0) {
      const pts = Math.round(this.pending);
      this.run += pts;
      this.bestCombo = Math.max(this.bestCombo, pts);
      ev.push({ type: 'bank', pts, cash: Math.floor((pts / 10) * this.cashMult), chain: this.chain });
    }
    this.clearCombo();
  }

  lose(ev, reason) {
    if (this.pending > 0) ev.push({ type: 'lost', pts: Math.round(this.pending), reason });
    this.clearCombo();
    this.near.clear();
  }

  trap(kmh, ev) {
    const pts = Math.max(0, Math.round((kmh - 140) * 9 * this.mult));
    this.pending += pts;
    if (pts) this.timer = Math.max(this.timer, 2.5);
    ev.push({ type: 'trap', kmh, pts });
  }

  scrape() { if (this.timer > 0) this.timer = Math.max(0.01, this.timer - 1.5); }
}
