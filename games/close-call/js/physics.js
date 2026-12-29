// Arcade car handling in road space, plus collisions with walls and traffic.
// yaw = the car's heading relative to the road (0 = straight down the lane, + = pointing left).
import { LANE_W, AUX } from './city.js';
import { clamp, damp, smooth } from './util.js';
import { Flight, roofOf } from './flight.js';

export const GEAR_TOPS = [0.22, 0.38, 0.53, 0.68, 0.84, 1.0];
export const REDLINE = 7400;
const LIMIT = REDLINE + 200; // the rev limiter cuts in here (manual gearbox)
/** Electric cars have one gear: nothing to shift. */
export const singleSpeed = (spec) => spec?.engine?.voice === 'ev';
/**
 * How hard a car brakes (m/s²) when cars.js doesn't say: dearer cars get bigger brakes. Everyday cars stop at about
 * 1.5 g, supercars well over 2 g, the top hypercars over 3 g.
 */
export const brakeOf = (spec) => spec.brake ?? 15 + 17 * Math.min(1, (spec.price || 0) / 260000) ** 0.6;
// a crash needs the bodies to overlap by more than this (metres): paint-trading touches and mirror brushes don't count
export const HIT_SLACK = 0.05;

/**
 * Gap between two cars in road space (s along the road, d across, + right), each a rectangle turned by its yaw
 * (+ = nose pointing left). Separating-axis test on the four box edges: > 0 = apart by at least that much,
 * < 0 = overlapping that deep. Writes the push-out axis for the smallest overlap into `out` ({ as, ad }), pointing
 * from b to a.
 */
export function boxGap(sa, da, hla, hwa, ya, sb, db, hlb, hwb, yb, out) {
  const fa = [Math.cos(ya), -Math.sin(ya)], ra = [Math.sin(ya), Math.cos(ya)];
  const fb = [Math.cos(yb), -Math.sin(yb)], rb = [Math.sin(yb), Math.cos(yb)];
  const cs = sa - sb, cd = da - db;
  let best = -Infinity, bs = 1, bd = 0;
  for (const ax of [fa, ra, fb, rb]) {
    const dist = cs * ax[0] + cd * ax[1];
    const rA = hla * Math.abs(fa[0] * ax[0] + fa[1] * ax[1]) + hwa * Math.abs(ra[0] * ax[0] + ra[1] * ax[1]);
    const rB = hlb * Math.abs(fb[0] * ax[0] + fb[1] * ax[1]) + hwb * Math.abs(rb[0] * ax[0] + rb[1] * ax[1]);
    const g = Math.abs(dist) - rA - rB;
    if (g > best) { best = g; const sg = dist < 0 ? -1 : 1; bs = ax[0] * sg; bd = ax[1] * sg; }
  }
  if (out) { out.as = bs; out.ad = bd; }
  return best;
}
const AX = { as: 1, ad: 0 };
const PA = {}, PB = {};
/** Flat and straight: the garage times the cars on it. Everything step() asks a road for. */
export const TEST_TRACK = { grade: () => 0, kappa: () => 0, midAt: () => 0, wallAt: () => 10 };
export const PULL = 1.25; // an exit lane draws in a car whose middle is this close to it (metres)

export class CarSim {
  constructor(spec) {
    this.flight = new Flight(); // only the Tempo 88 uses it
    this.setSpec(spec);
    this.reset(300, 0, 0);
  }

  setSpec(spec) {
    this.spec = spec;
    this.hl = spec.body.L / 2;
    this.hw = spec.body.W / 2;
    if (!spec.fly) this.flight.reset();
  }
  /** Metres above the road, metres a second upwards, and the wheels: 0 on the road .. 1 folded flat. */
  get alt() { return this.flight.alt; }
  get climb() { return this.flight.climb; }
  get fold() { return this.flight.fold; }

  /** Put the car on a road (the current one unless another is given). */
  reset(s, d, v, road = this.road) {
    this.s = s; this.d = d; this.v = v;
    this.road = road || null;
    this.pull = 0; // how strongly an exit lane is drawing us in, 0..1 (the HUD shows it)
    this.yaw = 0; this.steer = 0;
    this.ghost = 0; this.nitro = 0.35; this.boosting = false;
    this.gear = 0; this.rpm = 1000; this.load = 0;
    this.limiter = false; // manual: bouncing off the rev limiter
    this.shiftDir = 0; this.shiftAge = 9; // the last gear change (1 up, -1 down) and how long ago, for sound and hands
    this.braking = false;
    this.wallCool = 0;
    this.scrape = 0;
    this.draft = false; // in another car's slipstream (set by the game each frame)
    this.flight.reset();
  }

  /** Carry on along another road from exactly where we are now: same place, same direction. */
  change(road, near, ev) {
    const p = this.road.toWorld(this.s, this.d, PA), h = p.h + this.yaw, from = this.road, s = this.s, d = this.d;
    road.project(p.x, p.z, near, PB);
    this.road = road; this.s = PB.s; this.d = PB.d;
    this.yaw = h - PB.h; this.yaw -= 2 * Math.PI * Math.round(this.yaw / (2 * Math.PI));
    ev.push({ type: 'road', from, to: road, skip: this.s - s, d }); // d: where we were across the old road
  }

  /**
   * An exit lane draws the car in when it is in the lane or overlapping it; steering left says no.
   * No key to hold: drive at the exit and it takes you.
   */
  guide(dt, steer) {
    this.pull = 0;
    const r = this.road;
    if (!r.loop) return;
    const x = r.exitAhead(this.s, AUX.exit - 30);
    if (!x) return;
    const line = r.lanes * LANE_W - r.L, middle = line + LANE_W / 2;
    if (this.d < line - PULL || steer < -0.12 || this.v < 3) return;
    this.pull = smooth(AUX.exit - 30, 110, x.distance);
    const want = -Math.atan(clamp((middle - this.d) * 1.1, -3.4, 3.4) / Math.max(this.v, 9));
    this.yaw = damp(this.yaw, want, 3.4 * this.pull * (Math.abs(steer) > 0.12 ? 0.35 : 1), dt);
  }

  /** Where roads part or meet, belong to the one we are nearer. */
  follow(ev) {
    const r = this.road;
    if (r.loop) {
      const x = r.station(this.s), line = r.lanes * LANE_W - r.L;
      for (const j of r.junctions) {
        if (j.kind !== 'exit') continue;
        const u = r.near(x - j.at);
        if (u >= 0 && u < j.nose && this.d > line + j.gap(u) / 2 - 0.7 * (1 - u / j.nose)) return this.change(j.ramp, u, ev);
      }
      return;
    }
    const j = this.s < r.len / 2 ? r.exitJ : r.mergeJ, u = j === r.exitJ ? this.s : r.len - this.s;
    if (u >= j.rampNose) return;
    if (u <= 0 && j === r.mergeJ || this.d < -(r.L + j.gap(Math.max(0, u)) / 2 + (j === r.exitJ ? 0.9 : 0.1)))
      this.change(j.main, j.at + (j === r.exitJ ? u : -u), ev);
  }

  /** Manual gearbox: one gear up. False when there is nothing to change (top gear, or an electric car). */
  shiftUp() {
    if (singleSpeed(this.spec) || this.gear >= GEAR_TOPS.length - 1) return false;
    this.gear++; this.shiftDir = 1; this.shiftAge = 0;
    return true;
  }
  /** Manual gearbox: one gear down. Refused ('over') when the lower gear would spin the engine past its limit. */
  shiftDown() {
    if (singleSpeed(this.spec) || this.gear <= 0) return false;
    const top = this.spec.top / 3.6;
    if ((REDLINE * this.v) / (GEAR_TOPS[this.gear - 1] * top) > LIMIT + 500) return 'over';
    this.gear--; this.shiftDir = -1; this.shiftAge = 0;
    return true;
  }

  /** Half width across the road, counting the car's angle. */
  get hwEff() { return this.hw * Math.cos(this.yaw) + this.hl * Math.abs(Math.sin(this.yaw)); }

  /**
   * Advance by dt. input = { gas, brake, steer (-1 left .. 1 right), nitro }.
   * Returns events: { type: 'wall', impact } and { type: 'crash', impact, side } (side: true for a side swipe).
   */
  step(dt, input, road, traffic, nTraffic) {
    const ev = [];
    road = this.road || road;
    const sp = this.spec;
    const boost = input.nitro && this.nitro > 0.02 && this.v > 5;
    this.boosting = boost;
    if (boost) this.nitro = Math.max(0, this.nitro - dt * (sp.fly ? 0.2 : 0.28));
    const vmax = (sp.top / 3.6) * (boost ? 1 + 0.1 * (sp.nitroPush ?? 1) : 1) * (this.draft ? 1.04 : 1);

    // --- gearbox: automatic picks the gear from the speed; manual keeps yours and has a rev limiter ---
    const top = sp.top / 3.6;
    const manual = this.manual && !singleSpeed(sp);
    let pull = 1, engBrake = 0;
    this.limiter = false;
    if (manual) {
      const g = this.gear, last = g >= GEAR_TOPS.length - 1;
      const r = (REDLINE * this.v) / (GEAR_TOPS[g] * top);
      if (g > 0 && r < 3200) pull = 0.3 + 0.7 * Math.max(0, r / 3200); // too high a gear: the engine bogs (first gear slips the clutch)
      if (!last && r >= LIMIT) pull = 0; // on the limiter: no more speed in this gear
      this.limiter = !last && r >= LIMIT - 110 && (input.gas || boost);
      if (!input.gas && !boost) engBrake = 0.9 + 3.4 * Math.min(1.3, r / REDLINE) ** 2; // lifting off in a low gear slows you
      if (!last && r > LIMIT + 60) engBrake += 7; // over-revved after a downshift
    }

    // --- speed ---
    let a = 0;
    if (input.gas) a += sp.accel * pull * Math.max(0, 1 - Math.pow(Math.max(0, this.v) / vmax, 2.4)) * (boost ? 1.75 : 1) * (this.draft ? 1.15 : 1);
    if (boost && !input.gas) a += sp.accel * 0.6 * pull;
    // brakes: every car has its own, and they bite harder at speed (downforce and air brakes on the fast ones)
    if (input.brake) a -= Math.min(56, brakeOf(sp) * (1 + 0.3 * Math.min(1, this.v / 95)));
    a -= 9.81 * road.grade(this.s) * 0.45; // hills: a little slower up, a little faster down
    // air drag only when coasting, so every car reaches its listed top speed on the gas
    a -= 0.25 + (input.gas || boost ? 0 : 0.00034 * this.v * this.v) + engBrake;
    if (this.v > vmax) a = Math.min(a, -3);
    this.v = clamp(this.v + a * dt, 0, vmax * 1.03);
    this.accel = a;
    this.braking = !!input.brake && this.v > 1;
    this.load = input.gas || boost ? 1 : 0;

    // gear + rpm (for sound, the HUD and the dials)
    this.shiftAge += dt;
    if (!manual) {
      let g = 0;
      if (!singleSpeed(sp)) while (g < GEAR_TOPS.length - 1 && this.v > GEAR_TOPS[g] * top * 0.985) g++;
      if (g !== this.gear) { this.shiftDir = g > this.gear ? 1 : -1; this.shiftAge = 0; }
      this.gear = g;
    }
    this.rpm = clamp((REDLINE * this.v) / (GEAR_TOPS[this.gear] * top), 950, manual ? LIMIT + 700 : LIMIT);
    if (this.limiter) this.rpm = LIMIT - 260 * Math.abs(Math.sin(this.shiftAge * 38)); // the needle chatters on the limiter

    // --- steering ---
    const target = clamp(input.steer, -1, 1);
    this.steer = damp(this.steer, target, Math.abs(target) > Math.abs(this.steer) ? 9 : 12, dt);
    const v = this.v;
    this.ghost = Math.max(0, this.ghost - dt);
    this.wallCool = Math.max(0, this.wallCool - dt);
    this.scrape = 0;
    const rate = -this.steer * 1.75 * sp.grip * (this.gripK ?? 1) / (1 + v / 34) * Math.min(1, v / 5); // gripK: rain and snow
    const kap = road.kappa(this.s);
    // the car mostly follows the road's bends by itself (arcade assist); the rest pushes you wide
    this.yaw += (rate - kap * v * Math.cos(this.yaw) * 0.08) * dt;
    if (Math.abs(target) < 0.05) this.yaw = damp(this.yaw, 0, 3.2, dt);
    else this.yaw = damp(this.yaw, 0, 0.6, dt);
    if (this.road) this.guide(dt, target);
    const maxYaw = 0.22 + 0.6 / (1 + v / 14);
    this.yaw = clamp(this.yaw, -maxYaw, maxYaw);

    // --- move ---
    this.s += v * Math.cos(this.yaw) * dt;
    this.d += -v * Math.sin(this.yaw) * dt;
    if (this.road) { this.follow(ev); road = this.road; }

    // --- in the air (Tempo 88)
    if (sp.fly) {
      if (this.flight.step(dt, { want: boost, v, s: this.s, d: this.d, hl: this.hl, hw: this.hw, road, traffic, n: nTraffic })) ev.push({ type: 'land' });
      if (this.flight.safe) this.ghost = Math.max(this.ghost, 1.2);
    }
    const alt = this.alt;

    // --- walls (the left and right ones are not the same distance away) ---
    const side = this.d > road.midAt(this.s) ? 1 : -1, lim = road.wallAt(this.s, side) - this.hwEff;
    if (alt > 1.2) { if (this.d * side > lim) { this.d = side * lim; if (-Math.sin(this.yaw) * side > 0) this.yaw = damp(this.yaw, 0, 8, dt); } } // nothing to scrape up there
    else if (this.d * side > lim - 0.01) {
      const lat = -v * Math.sin(this.yaw) * side; // speed into the wall
      this.d = side * Math.min(this.d * side, lim);
      this.scrape = side;
      if (lat > 0) {
        this.yaw = -this.yaw * 0.25;
        // A taper can lightly brush the same side for many frames. Scale
        // drag by the actual lateral impact, preserving full hits at 1.5 m/s.
        this.v = Math.max(0, this.v - lat * 0.9 - this.v * 0.03 * Math.min(1, lat / 1.5));
        if (lat > 1.5 && this.wallCool <= 0) { ev.push({ type: 'wall', impact: lat }); this.wallCool = 0.4; }
      }
    }

    // --- traffic: exact turned boxes (yours and theirs, which lean into lane changes) ---
    if (this.ghost <= 0 && !this.noHit) { // noHit: the owner's god mode drives straight through traffic
      for (let i = 0; i < nTraffic; i++) {
        const c = traffic[i];
        if (alt > 0 && alt > roofOf(c)) continue; // over it
        const ds = this.s - c.s, dd = this.d - c.d;
        if (Math.abs(ds) > this.hl + c.hl + 1 || Math.abs(dd) > this.hl + c.hw + 1) continue; // nowhere near
        const gap = boxGap(this.s, this.d, this.hl, this.hw, this.yaw, c.s, c.d, c.hl, c.hw, c.yaw || 0, AX);
        if (!(gap <= -HIT_SLACK && gap > -100)) continue; // no real overlap (or no real numbers)
        const impact = Math.abs(this.v - c.v);
        const side = Math.abs(AX.ad) > Math.abs(AX.as); // pushed out sideways: a side swipe
        const depth = -gap + 0.05;
        if (side) {
          this.d += Math.sign(AX.ad) * depth;
          this.yaw = -Math.sign(AX.ad) * 0.06;
          this.v *= 0.82;
        } else if (AX.as < 0) { // we ran into the back of them
          this.s -= depth;
          this.v = Math.min(this.v, c.v * 0.72);
        } else { // they ran into us
          this.s += depth;
          this.v = Math.max(this.v, c.v * 1.05);
        }
        this.ghost = 1.6;
        ev.push({ type: 'crash', impact, side, ds, dd });
        break;
      }
    }
    return ev;
  }
}
