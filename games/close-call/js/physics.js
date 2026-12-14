// Arcade car handling in road space, plus collisions with walls and traffic.
// yaw = the car's heading relative to the road (0 = straight down the lane, + = pointing left).
import { SKY, skyDistance, CIRCUIT, SLIP, SLIP_WIDTH, upcomingExit } from './miami.js';
import { LANE_W } from './road.js';
import { clamp, damp } from './util.js';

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

export class CarSim {
  constructor(spec) {
    this.setSpec(spec);
    this.reset(300, 0, 0);
  }

  setSpec(spec) {
    this.spec = spec;
    this.hl = spec.body.L / 2;
    this.hw = spec.body.W / 2;
  }

  reset(s, d, v) {
    this.s = s; this.d = d; this.v = v;
    this.link = null;
    this.skyway = null;
    this.merging = false;
    this.yaw = 0; this.steer = 0;
    this.ghost = 0; this.nitro = 0.35; this.boosting = false;
    this.gear = 0; this.rpm = 1000; this.load = 0;
    this.limiter = false; // manual: bouncing off the rev limiter
    this.shiftDir = 0; this.shiftAge = 9; // the last gear change (1 up, -1 down) and how long ago, for sound and hands
    this.braking = false;
    this.wallCool = 0;
    this.scrape = 0;
    this.draft = false; // in another car's slipstream (set by the game each frame)
  }

  // Ramp coordinates are local to the portal. At its far end we swap
  // districts inside the covered section and keep the sub-frame overshoot.
  rampD(delta = 0) {
    const { portal, incoming, lane, offset } = this.link;
    const u = Math.max(0, 1 + (incoming ? -1 : 1) * (this.s + delta - portal) / SLIP);
    return lane + SLIP_WIDTH*u*u + offset;
  }

  driveRamp(dt, input, road, ev) {
    if (!this.link && road.station) {
      const exit = upcomingExit(road.station(this.s), 0);
      // Holding a lane or coasting along the shoulder must never select an exit.
      if (exit && input.steer > 0.12 && this.v > 1 && this.d >= road.halfAt(this.s) - 1.06) {
        const portal = this.s + exit.a - road.station(this.s);
        const lane = road.halfAt(this.s) - LANE_W / 2;
        this.link = { exit, portal, lane, incoming: false, offset: 0 };
        this.link.offset = this.d - this.rampD();
      }
    }
    const link = this.link;
    if (!link) return false;
    const ds = this.v * Math.cos(this.yaw) * dt;
    this.s += ds;
    // Guide the turn like the main road bends. The player still controls
    // speed and can move across the lane without snagging a tunnel pillar.
    const before = link.offset;
    link.offset = damp(before, this.steer * 1.05, 0.095, ds);
    if (!link.incoming && this.s >= link.portal) {
      const skip = (link.exit.dest - link.exit.a + CIRCUIT) % CIRCUIT;
      this.s += skip;
      link.portal += skip;
      link.incoming = true;
      link.lane = road.halfAt(link.portal) - LANE_W/2;
      ev.push({type:'exit', skip, name:link.exit.name});
    }
    const slope = (this.rampD(0.5) - this.rampD(-0.5)) + (ds > 0 ? (link.offset-before)/ds : 0);
    this.d = this.rampD();
    this.yaw = -Math.atan(slope);
    if (link.incoming && this.s >= link.portal + SLIP) {
      this.link = null;
      this.merging = true;
      this.yaw = 0;
      this.steer = 0;
    }
    return true;
  }

  // Only steer onto the fork when the player actively crosses the outside
  // lane. Keep world position continuous while swapping road coordinates.
  followFork(dt,input,road,events) {
    const x=road.station(this.s);
    if (!this.skyway && x>=SKY.a && x<=SKY.a+44 && input.steer>0.12 &&
        this.v>1 && this.d>=road.halfAt(this.s)-1.06) {
      this.skyway=road.skyway;
      this.d-=this.skyway.offset(this.s);
      events.push({type:'deck',upper:true});
      this.merging=true;
    }
    if (!this.skyway || skyDistance(x)>=SKY.fork) return false;
    // The short shared apron guides the split. The climb, upper lanes and
    // descent use the same steering, brakes and collisions as the highway.
    const ds=this.v*dt;
    this.s+=ds;
    this.d=damp(this.d,0,0.16,ds);
    this.steer=0;
    this.yaw=0;
    if (this.skyway.station(this.s)>=SKY.b) {
      this.d+=this.skyway.offset(this.s);
      this.skyway=null;
      this.merging=true;
      events.push({type:'deck',upper:false});
    }
    return true;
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
    road=this.skyway || road;
    const sp = this.spec;
    const boost = input.nitro && this.nitro > 0.02 && this.v > 5;
    this.boosting = boost;
    if (boost) this.nitro = Math.max(0, this.nitro - dt * 0.28);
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
    if ((this.skyway || road.skyway) && this.followFork(dt,input,road,ev)) return ev;
    if (!this.skyway && this.driveRamp(dt, input, road, ev)) return ev;
    const rate = -this.steer * 1.75 * sp.grip * (this.gripK ?? 1) / (1 + v / 34) * Math.min(1, v / 5); // gripK: rain and snow
    const kap = road.kappa(this.s);
    // the car mostly follows the road's bends by itself (arcade assist); the rest pushes you wide
    this.yaw += (rate - kap * v * Math.cos(this.yaw) * 0.08) * dt;
    if (Math.abs(target) < 0.05) this.yaw = damp(this.yaw, 0, 3.2, dt);
    else this.yaw = damp(this.yaw, 0, 0.6, dt);
    const maxYaw = 0.22 + 0.6 / (1 + v / 14);
    this.yaw = clamp(this.yaw, -maxYaw, maxYaw);

    // --- move ---
    this.s += v * Math.cos(this.yaw) * dt;
    this.d += -v * Math.sin(this.yaw) * dt;

    // --- walls ---
    const lim = road.wallAt(this.s) - this.hwEff;
    if (Math.abs(this.d) > lim - 0.01) {
      const side = Math.sign(this.d);
      const lat = -v * Math.sin(this.yaw) * side; // speed into the wall
      this.d = side * Math.min(Math.abs(this.d), lim);
      this.scrape = side;
      if (lat > 0) {
        this.yaw = -this.yaw * 0.25;
        // A taper can lightly brush the same side for many frames. Scale
        // drag by the actual lateral impact, preserving full hits at 1.5 m/s.
        this.v = Math.max(0, this.v - lat * 0.9 - this.v * 0.03 * Math.min(1, lat / 1.5));
        if (lat > 1.5 && this.wallCool <= 0) { ev.push({ type: 'wall', impact: lat }); this.wallCool = 0.4; }
      }
    }

    // Don't restore contact inside a vehicle already occupying the merge.
    if (this.merging) {
      this.merging = false;
      for (let i=0; i<nTraffic; i++) {
        const c = traffic[i];
        if (Math.abs(c.s-this.s) < this.hl+c.hl+3 && Math.abs(c.d-this.d) < this.hw+c.hw+0.35) {
          this.merging = true;
          this.ghost = Math.max(this.ghost, 0.45);
          break;
        }
      }
    }

    // --- traffic: exact turned boxes (yours and theirs, which lean into lane changes) ---
    if (this.ghost <= 0 && !this.noHit) { // noHit: the owner's god mode drives straight through traffic
      for (let i = 0; i < nTraffic; i++) {
        const c = traffic[i];
        const ds = this.s - c.s, dd = this.d - c.d;
        if (Math.abs(ds) > this.hl + c.hl + 1 || Math.abs(dd) > this.hl + c.hw + 1) continue; // nowhere near
        const gap = boxGap(this.s, this.d, this.hl, this.hw, this.yaw, c.s, c.d, c.hl, c.hw, c.yaw || 0, AX);
        if (gap > -HIT_SLACK) continue;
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
