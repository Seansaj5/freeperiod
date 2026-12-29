// How the drivers near you react. Traffic itself is a fixed plan (traffic.js), the same for everyone; this layer lets the
// cars around the local player leave their plan for a while and then ease back onto it. A car nobody has bothered stays
// exactly on plan and costs nothing here.
//
// It all happens in "flat" space: x along the player's road, y across it, with roads that join or leave unrolled beside
// it, so that a queue up a ramp still counts as one queue.
//
// This is a near-miss game. Drivers flinch after a scare, brake when they must and let you in, but nobody sees a fast car
// coming and clears out of its way.
import { clamp, damp } from './util.js';
import { LANE_W } from './city.js';
import { MOODS, mod } from './traffic.js';

const REAR = 180, FRONT = 230, FAR = 560; // metres of road, behind and ahead of the player, where drivers can react
const TAIL = 400; // and how far back a queue behind the player may reach
const HARD = 9, PANIC = 13; // m/s², the hardest anyone brakes; and when only that keeps them off you, since a shunt would cost you a life
const APART = 0.3; // metres always left between two of our own cars
const HURRIED = 2, DISTRACTED = 3;

export class Drivers {
  constructor(traffic) {
    this.traffic = traffic;
    this.active = []; this.gone = []; this.list = []; this.joints = []; this.obstacles = [];
    this.turn = 0; this.at = NaN; this.rate = 1; this.wasV = 0; this.slow = 0; this.scareAt = null;
    this.P = this.last = null; this.lastS = 0; this.wreck = { road: null, s: 0, d: 0, v: 0, yaw: 0, hl: 2.3, hw: 0.95, braking: false, ghost: 1, of: null };
    this.fix = 0; // the largest correction the last-resort check has had to make, in metres (tests watch it)
  }

  /** Add the driver's own state to a car object. */
  seat(o, c) {
    o.c = c; o.lap = 0; o.pp = o.pv = o.pa = 0; o.local = o.shown = o.awake = o.hidden = false; o.unseen = 0; o.met = -9; o.fx = o.fy = 0; o.was = 0;
    o.honkT = 0; o.flashT = 0; o.bumpT = 0; o.ty = 0; o.lo = o.hi = o.wide = 0; o.ramp = false; o.vel = 0; o.acc = 0; o.wd = 0;
    this.calm(o);
    return o;
  }
  calm(o) {
    o.awake = false; o.ds = 0; o.yo = o.yv = o.ya = 0;
    o.see = o.tail = o.near = o.slow = o.block = o.still = o.quiet = o.wait = 0; // timers: how long something has been going on
    o.tap = o.scare = o.jolt = o.panic = 0; o.dodge = 0; o.push = 0; o.away = 0;
    o.shift = 0; o.shiftT = 0; o.hold = -1; o.why = ''; o.stay = false; o.ask = 0; o.polite = 0; o.boxed = 0; o.back = false; o.hazard = false; o.tapped = false; o.held = false;
  }
  /** A driver takes over from the plan, starting exactly where the plan has the car. */
  wake(o) {
    if (o.awake) return;
    o.awake = true; o.ds = 0; o.vel = o.v; o.acc = o.accel; o.yo = o.want; o.yv = o.wantV; o.was = o.pp; o.quiet = 0; o.wd = o.c.st.drift(o.c, this.at);
    this.active.push(o);
  }

  begin(t, dt, player) {
    const step = t - this.at;
    if (!(step >= 0 && step < 1) || !player) this.release();
    // the traffic clock can run slow (after a wreck) and jitters a little online
    const raw = dt > 0 && step >= 0 ? clamp(step / dt, 0, 1) : 1, was = this.rate;
    this.rate = Math.abs(raw - 1) < 0.04 && Math.abs(was - 1) < 0.04 ? 1 : damp(was, raw, 9, dt);
    this.slowing = dt > 0 ? clamp((this.rate - was) / dt, -2, 0) : 0;
    this.h = this.rate === 1 || step > dt ? step : dt; // seconds the cars move this frame: online, a slow frame can be longer on the clock than in dt
    this.at = t;
  }
  /**
   * You are out of the car (it is wrecked, and flying) but still on the scene: the drivers go on looking out for it, rather
   * than all snapping back to their plan in plain view. Null if this is somewhere else, such as a menu.
   */
  linger(t, road, s) {
    const p = this.P, q = this.wreck;
    if (!p || !road || this.last !== road || !(t >= this.at && t - this.at < 1) || Math.abs(s - this.lastS) > 60) { this.P = null; return null; }
    if (p !== q) { q.d = p.d; q.of = p; }
    q.road = road; q.s = s; q.d = q.of.road === road ? q.of.d : q.d;
    return q;
  }
  release() {
    for (const o of this.active) this.calm(o);
    for (const o of this.gone) o.hidden = false;
    this.active.length = this.gone.length = 0;
  }

  // ---------------------------------------------------------------- flat space

  /** The stretches of road around the player, and how the roads that join it unroll. */
  reach(P, W) {
    const J = this.joints, road = P.road;
    J.length = 0; this.P = P; this.last = road; this.lastS = P.s;
    let front = FRONT, rear = REAR;
    for (const o of this.active) if (Number.isFinite(o.fx)) { front = Math.max(front, Math.min(FAR, o.fx - P.s + 100)); if (o.ds < -3) rear = Math.max(rear, Math.min(TAIL, P.s - o.fx + (o.vel < 0.8 * o.pv ? 130 : 60))); }
    this.front = front; this.rear = rear = Math.max(rear, (this.rear || 0) - 1); // shrinks slowly
    const a = P.s - rear, b = P.s + front;
    W.push({ road, s0: road.loop ? a : Math.max(0, a), s1: road.loop ? b : Math.min(road.len, b) });
    if (road.loop) {
      for (const j of road.junctions) {
        const at = P.s + road.near(j.at - road.station(P.s)), L = j.ramp.len, exit = j.kind === 'exit';
        if (exit ? at > b : at < a) continue;
        if (exit ? at + j.nose + 60 < a : at - j.nose - 60 > b) continue;
        J.push({ road: j.ramp, at, sign: exit ? 1 : -1, gap: j.gap, aux: road.laneCenter(road.lanes), loop: false });
        if (exit) W.push({ road: j.ramp, s0: 0, s1: Math.min(L, b - at) });
        else W.push({ road: j.ramp, s0: Math.max(0, L - (at - a)), s1: L });
      }
    } else {
      if (a < road.exitJ.nose + 60) {
        const m = road.from, at = road.fromAt;
        J.push({ road: m, at, sign: 1, gap: road.exitJ.gap, aux: m.laneCenter(m.lanes), loop: true, zero: 0 });
        W.push({ road: m, s0: at + a, s1: at + Math.min(b, road.exitJ.nose + 60) });
      }
      if (b > road.len - road.mergeJ.nose - 60) {
        const m = road.into, at = road.intoAt;
        J.push({ road: m, at, sign: -1, gap: road.mergeJ.gap, aux: m.laneCenter(m.lanes), loop: true, zero: road.len });
        W.push({ road: m, s0: at + Math.max(a - road.len, -road.mergeJ.nose - 60), s1: at + b - road.len });
      }
    }
  }

  /** Put (road, s, d) into flat space: o.fx, o.fy. False if that road is not beside the player's. */
  flat(o, road, s, d) {
    const P = this.P;
    o.ramp = road !== P.road;
    if (!o.ramp) { o.fx = road.loop ? P.s + road.near(s - road.station(P.s)) : s; o.fy = d; return true; }
    for (const j of this.joints) {
      if (j.road !== road) continue;
      if (j.loop) { const u = road.near(s - j.at), g = u * j.sign; o.fx = j.zero + u; o.fy = d - j.aux - (g > 0 ? j.gap(g) : 0); } // we are on the ramp, they are on the loop
      else { const u = j.sign > 0 ? s : road.len - s; o.fx = j.at + u * j.sign; o.fy = d + j.aux + (u > 0 ? j.gap(u) : 0); }
      return true;
    }
    o.fx = NaN; o.fy = 0;
    return false;
  }

  // ---------------------------------------------------------------- one frame

  /** Cars that have left their plan are found through this list, wherever their plan has got to. */
  gather(t, pick, n) {
    const T = this.traffic;
    for (const o of this.active) {
      if (T.seen[o.id] !== T.frame) { o.c.st.plan(o.c, t, PLAN); o.pp = PLAN.p; o.pv = PLAN.v; o.pa = PLAN.a; }
      o.local = true;
      pick[n++] = o;
    }
    for (let i = this.gone.length - 1; i >= 0; i--) { const o = this.gone[i]; if (T.seen[o.id] === T.frame) o.unseen = 0; else if (++o.unseen > 40) { o.hidden = false; this.gone[i] = this.gone.at(-1); this.gone.pop(); } }
    return n;
  }

  step(t, dt, P, others, pick, n) {
    const { list: L, rate } = this, B = this.obstacles;
    // everything the drivers have to look out for
    let k = 0;
    if (dt > 0 && this.h > dt) dt = Math.min(this.h, 0.25);
    this.slow = dt > 0 ? damp(this.slow, clamp((P.v - this.wasV) / dt, -40, 20), 14, dt) : this.slow; // how hard you are braking
    const add = (q, me) => {
      const b = B[k] || (B[k] = { fx: NaN, v: 0, acc: 0 }), x = b.fx, v = b.v;
      if (q.alt > 3) return; // nobody brakes for a car in the air
      if (!this.flat(b, q.road, q.s, q.d) || Math.abs(b.fx - P.s) > 400) return;
      const yaw = q.yaw || 0;
      b.v = q.v * Math.cos(yaw); b.vy = -q.v * Math.sin(yaw); b.hl = q.hl ?? 2.3; b.hw = (q.hw ?? 0.95) + (q.hl ?? 2.3) * Math.abs(Math.sin(yaw)) * 0.8; b.braking = !!q.braking; b.me = me; b.ghost = q.ghost > 0; 
      // nobody sends their brake pedal: work it out from how they move (they come in the same order every frame)
      if (me) b.acc = this.slow; else if (!(Math.abs(b.fx - x) < 12)) b.acc = 0; else if (dt > 0) b.acc = damp(b.acc, clamp((b.v - v) / dt, -20, 20), 8, dt);
      k++;
    };
    add(P, true);
    if (others) for (const q of others) if (q && q.road) add(q, false);
    B.length = k;
    if (dt > 0 && this.wasV - P.v > 7) this.alarm(P.road, P.s, P.d); // nobody loses that much speed in one frame on the brakes
    this.wasV = P.v;

    // where everyone is now
    L.length = 0;
    for (let i = 0; i < n; i++) {
      const o = pick[i], c = o.c, st = c.st;
      if (o.awake) {
        // the car moves at its own speed; ds is how far that has taken it from its plan
        let went = o.pp - o.was; went -= st.len * Math.round(went / st.len);
        o.ds += o.vel * this.h - went; o.was = o.pp; o.yo += o.yv * this.h;
        const w = st.drift(c, t); o.wd += clamp(w - o.wd, -0.03 * o.vel * dt, 0.03 * o.vel * dt); // a car that stands still does not drift about
        st.pose(c, mod(o.pp + o.ds, st.len), o.vel, o.acc, t, o, true, o.yo + o.wd - w, o.yv, o.ya);
      } else { st.pose(c, o.pp, o.pv * rate, o.pa * rate * rate + this.slowing * o.pv, t, o); o.s += o.lap; }
      if (!o.local || o.hidden) continue;
      if (this.flat(o, o.road, o.s, o.d) && o.fx > P.s - this.rear - 30 && o.fx < P.s + this.front + 30) L.push(o);
      if (o.awake && o.road.loop) o.s = o.road === P.road ? o.fx : o.s;
    }
    for (let i = 1; i < L.length; i++) { const o = L[i]; let j = i - 1; while (j >= 0 && L[j].fx > o.fx) { L[j + 1] = L[j]; j--; } L[j + 1] = o; }
    // where the queue behind you has outgrown the part of the road we look after, later cars wait further back, out of sight.
    // The same goes for any car whose plan brings it in right beside one that has left its own.
    this.turn++;
    for (let i = 0; i < L.length; i++) {
      const o = L[i], fresh = o.met !== this.turn - 1;
      o.met = this.turn;
      if (o.awake || !(fresh || o.fx < P.s - this.rear + 45)) continue;
      let full = false;
      for (let j = i + 1; j < L.length && L[j].fx < o.fx + 60 && !full; j++) full = crowd(o, L[j], L[j]);
      if (fresh) for (let j = i - 1; j >= 0 && L[j].fx > o.fx - 60 && !full; j--) full = crowd(L[j], o, L[j]);
      if (full) { this.hide(o); L.splice(i--, 1); }
    }
    if (this.scareAt) this.spread();
    if (dt > 0) {
      for (const o of L) this.span(o);
      for (let i = L.length - 1; i >= 0; i--) this.think(i, dt);
      this.separate();
      for (const o of L) if (o.awake) this.show(o, t);
    }
    this.retire(P);
  }

  /** The strip of road a car takes up now or is moving into. Waiting for a gap claims nothing: two who wait for each other wait for ever. */
  span(o) {
    const to = o.fy + (o.awake ? (o.held || o.vel < 1 ? 0 : o.ty) : o.vy * 0.8);
    o.wide = o.hw + o.hl * Math.min(0.4, Math.abs(o.yaw)); // a car at an angle takes more road
    o.lo = Math.min(o.fy, to) - o.wide; o.hi = Math.max(o.fy, to) + o.wide;
  }

  think(i, dt) {
    const { list: L, rate, obstacles } = this, o = L[i], M = MOODS[o.c.mood];
    const v = o.v, vp = o.pv * rate, ap = o.pa * rate * rate + this.slowing * o.pv;
    let a = 99, press = false, side = false;
    if (o.back && !(o.vel < 0.1 && Math.abs(o.ty) > 0.6 && this.roomBehind(i, o) > 1.3)) o.back = false;
    o.honkT -= dt; o.flashT -= dt; o.bumpT -= dt; o.tap -= dt; o.jolt -= dt; o.panic -= dt;

    // ---- the player, and other players
    for (const b of obstacles) {
      const dx = b.fx - o.fx;
      if (dx > 190 || dx < -90) continue;
      const lat = b.fy - o.fy, gap = Math.abs(dx) - o.hl - b.hl, room = Math.abs(lat) - o.hw - b.hw, wide = o.hw + b.hw;
      const out = o.awake && Math.abs(o.ty) > 0.6 && Math.abs(lat - o.ty) > wide + 0.1; // on the way to a lane where you are not
      const now = room < 0.12 || (out && v < 4 && Math.abs(lat) - o.wide - b.hw < 0.1);
      if (dx > 0) {
        const soon = now || (Math.abs(lat + (b.vy - o.vy) * 0.8) - o.hw - b.hw < 0.1 && gap < 32);
        let want = 99, creep = false;
        if (soon) {
          const g = Math.max(0.3, gap), dv = v - b.v;
          let need = dv > 0 ? (dv * dv) / (2 * Math.max(0.4, g - 1)) : 0;
          if (b.acc < -2 && now) need = Math.max(need, (v * v) / (2 * Math.max(0.5, g - 2.5 + (b.v * b.v) / (-2 * b.acc)))); // enough to stop where you will stop
          const star = (b.v < 4 && !out ? (o.c.big ? 15 : 7.5) : 2.2) + v * M.gap + Math.max(0, (v * dv) / 4.9);
          want = 1.8 * (1 - (star / g) ** 2);
          want = Math.max(want, -(need * 1.3 + 2.4), -HARD); // no harder than it takes, plus a fright
          if (b.acc < -2 && now && (g < v || need > 2.5)) want = Math.min(want, -Math.min(HARD, need + (g < 0.6 * v ? 1.5 : 0)));
          if (now && need > 7.5 && gap < 40) { want = -Math.min(PANIC, need * 1.2); o.panic = 0.3; }
          if (out && o.vel < 2.2) { // creep out round it, if there is room to; if not, back up a little first
            const need = 0.5 + (wide + 0.15 + lat * Math.sign(o.ty)) * (o.c.big ? 2.6 : 1.25);
            creep = true; want = gap > need ? 1.6 - o.vel : o.vel > 0.05 ? -6 : 0;
            o.boxed = gap > need ? 0 : o.boxed + dt;
            if (o.boxed > 1.5) o.back = this.roomBehind(i, o) > 1.3; else if (gap > need + 0.8) o.back = false;
          }
          if (!now) want = Math.max(want, -2.6); // you are only asking to come in: lift off and make room
        }
        if (want < -0.25) o.see += dt; else o.see = Math.max(0, o.see - 2 * dt);
        if (creep || (want < 0.6 && o.see > M.delay)) {
          a = Math.min(a, want); press = true;
          if (now && want < -3.4 && gap < 0.7 * v) this.call(o, b, 'honk', 'cut');
        }
        if (now && gap < 0.4 * v && b.v > v + 1.5 && !o.tapped && o.see > M.delay * 0.6) { o.tapped = true; o.tap = 0.4; } // cut in and gone: a dab of brake
        if (now && vp > b.v + 3 && gap < 1.7 * v + (o.c.big ? 18 : 9)) {
          o.slow += dt;
          if (o.slow > 1.6 && o.flashT <= 0 && b.me && o.c.mood !== DISTRACTED) { this.say('flash', o, 'slow'); o.flashT = o.c.mood === HURRIED ? 3.2 : 7; }
          if (o.slow > 3.4 && b.v < 0.5 * vp) this.call(o, b, 'honk', 'blocked');
          if (gap < 18 + 2.2 * v) o.block += dt * (b.v < 0.4 * vp ? 2.5 : 1);
          else if (b.v < 0.4 * vp && gap < 30 + 3.4 * v) o.block += dt * 1.6; // something is standing in the road: go round it in good time
        } else { o.slow = Math.max(0, o.slow - dt); }
      } else if (now && gap < 0.75 * b.v && b.v > v - 3 && b.v > 14) o.tail += dt;
      if (gap < 1.5) {
        if (room < 0.95) {
          o.near += dt; o.away = lat > 0 ? -1 : 1;
          // side by side for longer than a driver needs to notice: lean away from you
          if (o.near > M.delay) o.push = Math.max(o.push, Math.min(0.6, (0.95 - room) * 0.8));
          if (room < 0.25 && Math.abs(b.v - v) < 7 && o.near > 0.7) this.call(o, b, 'honk', 'squeezed');
          if (room < 0.5 && Math.abs(b.v - v) > 8 && o.jolt < -2) o.jolt = 0.9 + M.delay; // someone just shot past
        }
        if (room < -0.05 && gap < -0.05 && o.bumpT <= 0 && !b.ghost) { // hit
          o.bumpT = 1.5; o.scare = Math.max(o.scare, 1.6); this.wake(o);
          if (dx < 0 && b.v > v) o.vel += Math.min(7, (b.v - v) * 0.3); else if (dx > 0) o.vel = Math.min(o.vel, Math.max(b.v, v * 0.7));
          o.yv += o.away * 0.8; press = true;
        }
      }
    }
    if (o.tap > 0) { a = Math.min(a, -2.4); press = true; }
    if (rate < 0.4) { a = Math.min(a, o.vel > 0 ? -HARD : 0); o.back = false; } // the clock is stopping (a wreck): everyone stops with it
    o.hold = this.taken(o);
    o.tail = Math.max(0, o.tail - dt * 0.4); o.near = Math.max(0, o.near - dt * 0.4); o.block = Math.max(0, o.block - dt * 0.35);
    if (o.see <= 0) o.tapped = false;
    const jolted = o.jolt > 0 && o.jolt < 0.9;
    if (jolted) o.push = Math.max(o.push, 0.24);

    // ---- someone stuck ahead is asking to come in
    if (o.c.tick < 0.7 && v > 1 && !o.shift) for (let j = i + 1; j < L.length && L[j].fx < o.fx + 140; j++) {
      const b = L[j], gap = b.fx - o.fx - o.hl - b.hl;
      if (!b.ask || b.vel > 4 || gap < 9 || Math.abs(b.fy + b.ask * LANE_W - o.fy) > 1.3 || apart(o, b)) continue;
      const need = (v * v) / (2 * (gap - 4));
      if (need < 4.5 && o.polite < 7) { o.polite += dt; a = Math.min(a, -Math.max(need, 1.2)); press = true; }
      break;
    } else o.polite = Math.max(0, o.polite - dt * 0.2);

    // ---- our own cars, where either of the two is off its plan (two cars on plan cannot meet)
    for (let j = i + 1; j < L.length; j++) {
      const b = L[j], dx = b.fx - o.fx;
      if (dx > 100) break;
      if (!(o.awake || b.awake) || apart(o, b)) continue;
      const y = b.fy - o.fy, wide = o.wide + b.wide + 0.05, gap = dx - o.hl - b.hl, now = Math.abs(y) < wide;
      const mine = o.awake && o.ty * y > 0 && Math.abs(o.ty) + wide > Math.abs(y); // I want to be where they are
      if (!now && !mine && (o.lo > b.hi + 0.1 || b.lo > o.hi + 0.1)) continue;
      if (o.shift && o.vel < 2 && o.ty * y < 0 && Math.abs(y) > 0.55 * wide) continue; // already half past it: creep on
      if (!now && gap < 0.6) { if (mine && o.vel > 5 && o.vel < b.v + 2) { a = Math.min(a, -2.4); press = true; } continue; } // side by side: drop back and slot in behind
      const plan = dx - b.ds + o.ds - o.hl - b.hl; // what the gap would be on plan: never ask for more than that
      const still = b.v < 3 ? (o.shift ? 1 : 5) : 2; // stop far enough back to be able to pull out
      const keep = Math.max(1, plan > 0 ? Math.min(still + 0.45 * v, 0.85 * plan) : still + 0.35 * v), dv = v - b.v;
      let want = 99;
      if (gap < keep) want = -3.6 * (1 - gap / keep) - Math.max(0, dv) * 1.2;
      else if (dv > 0) { const need = (dv * dv) / (2 * (gap - keep + 1)); if (need > 0.8) want = -need * 1.15; }
      const stop = b.awake ? b.acc : b.accel;
      if (stop < -1.5 && b.awake) { const need = (v * v) / (2 * (Math.max(0.5, gap - 1.5) + (b.v * b.v) / (-2 * stop))); if (need > 1.2) want = Math.min(want, -need * 1.05); }
      if (want < 9) { a = Math.min(a, Math.max(want, -HARD)); if (want < ap - 0.3) press = true; if (o.ds < -4 && gap < 16 && vp > b.v + 1.5) o.block += dt * 0.8; }
    }
    // ---- and cars about to move across where a displaced car now is
    if (!o.awake && Math.abs(o.vy) > 0.15) side = this.beside(o, true);
    if (o.scare > 0) o.scare -= dt;

    if (!o.awake) {
      if ((press && a < ap - 0.25) || side || o.hold >= 0 || o.push > 0.02 || o.scare > 0 || (o.tail > M.fuse && this.open(i, o) !== 0) || o.block > 0.8) this.wake(o);
      else return;
    }

    // ---- speed: follow what is ahead, otherwise ease back to the plan
    const back = clamp(-0.25 * o.ds, -4, 5.5) * rate, min = Math.abs(o.ds) > 0.02 ? Math.sign(-o.ds) * 0.06 : 0;
    let aim = vp + (Math.abs(back) < 0.06 ? min : back);
    if (o.scare > 0) aim = Math.min(aim, vp * 0.55);
    const free = ap + clamp(1.3 * (aim - o.vel), rate < 0.9 ? -HARD : o.scare > 0 ? -4.5 : -2.4, 2.4), go = clamp(Math.min(free, a), o.panic > 0 ? -PANIC : -HARD, 3);
    const was = o.acc;
    o.acc += clamp(go - o.acc, -45 * dt, 18 * dt);
    if (o.acc < -6.5 && was >= -6.5 && v > 9) this.say('screech', o, 'brakes');
    if (o.back) { o.acc = clamp(-2 * (o.vel + 0.9), -1, 1); o.vel += o.acc * dt; }
    else o.vel = o.vel < 0 ? Math.min(0, o.vel + 2 * dt) : Math.max(0, o.vel + o.acc * dt);
    if (o.vel === 0 && o.acc < 0) o.acc = Math.min(0, Math.max(o.acc, -1.2));
    o.still = o.vel < 2.5 && vp > 12 ? o.still + dt : 0;
    o.hazard = o.still > 1.2 || (o.scare > 0.4 && o.scareNear);

    // ---- lane: lean away, or move over altogether
    this.moveOver(i, o, M, dt);
    if (!(o.near > 0) && !jolted) o.push = Math.max(0, o.push - dt * 0.45);
    if (o.scare > 0 && o.scareNear) o.push = Math.max(o.push, 0.45);
    const lean = o.push * o.away, holds = o.hold >= 0, base = holds ? o.hold : o.stay ? 0 : o.want;
    let to = base + o.shift * (o.shiftT > o.lead ? 1 : 0) * LANE_W + lean, top = o.why === 'block' ? 2.3 : o.shift || Math.abs(o.yo - to) > 1 ? 1.7 : 0.9;
    let vy = clamp((holds || o.stay || o.shift ? 0 : o.wantV) + clamp((to - o.yo) * 2.2, -top, top), -2.6, 2.6);
    const swing = o.c.big ? (0.11 + 0.24 * clamp(1 - o.vel / 7, 0, 1)) * o.vel : Math.max(0.34 * o.vel, Math.min(1.1, 0.8 * o.vel)); if (o.vel < 0) vy = 0; else vy = clamp(vy, -swing, swing); // cars cannot move sideways, and long ones turn slowly
    this.beside(o, false);
    // keep off the cars alongside and the walls. (Everything here is relative to where the lane itself takes the car.)
    const next = o.fy + (vy + o.laneV) * dt; let left = Math.max(FREE.lo, o.fy - o.d - o.road.L - 0.35 + o.hw), right = Math.min(FREE.hi, o.fy - o.d + Math.max(o.road.edgeAt(o.s, 1) + 0.35, o.d + o.hw) - o.hw);
    if (left > right) left = right = (left + right) / 2; // wedged: stay in the middle
    let held = false; const shy = Math.min(1.2, 0.2 + 0.08 * o.vel); // swerving turns the car, which takes up more road: gently when slow
    if (next > right && vy + o.laneV > 0) { vy = Math.max(-shy, Math.min(0, (right - o.fy) * 3)) - o.laneV; held = true; }
    else if (next < left && vy + o.laneV < 0) { vy = Math.min(shy, Math.max(0, (left - o.fy) * 3)) - o.laneV; held = true; }
    vy = o.vel < 0 ? 0 : clamp(vy, -swing, swing);
    const yv = held ? damp(o.yv, vy, 30, dt) : o.yv + clamp(vy - o.yv, -5 * dt, 5 * dt);
    o.ya = clamp((yv - o.yv) / dt, -6, 6); o.yv = yv;
    o.held = held;
    o.ty = to - o.yo;
    this.span(o);

    // ---- back on plan?
    const settled = !press && a > ap - 0.05 && Math.abs(o.ds) < 0.03 && Math.abs(o.vel - vp) < 0.04 && !o.shift && o.hold < 0 && o.push < 0.01 && !(o.scare > 0) && Math.abs(o.yo - o.want) < 0.03 && Math.abs(o.yv - o.wantV) < 0.06 && Math.abs(o.wd - o.c.st.drift(o.c, this.at)) < 0.03;
    o.quiet = settled ? o.quiet + dt : 0;
    if (o.quiet > 0.15) { const at = this.active.indexOf(o); this.active[at] = this.active.at(-1); this.active.pop(); const { tail, near } = o; this.calm(o); o.v = vp; o.tail = tail; o.near = near; }
  }

  /**
   * About to change lane as planned, but you are in the way: stay where they are for now. Returns where to stay (metres to
   * the right of their own lane), or -1. Distracted drivers do not look in the mirror.
   */
  taken(o) {
    const at = o.awake ? o.yo : o.want, going = Math.abs(o.wantV) > 0.05;
    if (o.shift || o.stay || !(going || (o.awake && Math.abs(o.want - at) > 0.6))) return -1;
    const to = (going ? o.wantV > 0 : o.want > LANE_W / 2) ? LANE_W : 0, y = o.fy - at + to;
    if (Math.abs(at - to) < 0.45 * LANE_W) return -1; // too late to change their mind
    for (const b of this.obstacles) {
      const dx = b.fx - o.fx, near = o.hl + b.hl + 4;
      if (Math.abs(b.fy - y) > o.hw + b.hw + 0.3 || dx > near + 6 + Math.max(0, o.v - b.v) * 3.5) continue;
      if (dx < 0 && (o.c.mood === DISTRACTED || dx < -near - Math.max(0, b.v - o.v) * 1.3)) continue;
      return LANE_W - to;
    }
    return -1;
  }

  /**
   * Who is alongside? Leaves the free strip (flat y for the car's middle) in FREE. With ahead = true, only says whether
   * a car on plan is about to move into one that has been pushed off its own.
   */
  beside(o, ahead) {
    FREE.lo = -1e9; FREE.hi = 1e9;
    const L = this.list, to = o.fy + o.vy * 0.9;
    for (const b of L) {
      if (b === o || (ahead && !b.awake) || apart(o, b)) continue;
      const dx = b.fx - o.fx, reach = o.hl + b.hl + 0.9 + Math.max(0, dx > 0 ? o.v - b.v : b.v - o.v) * 0.6;
      if (dx > reach) { if (dx > 60) break; continue; }
      if (dx < -reach) continue;
      const y = b.fy - o.fy, clear = o.wide + b.wide;
      if (Math.abs(y) < o.hw + b.hw) continue; // same lane: that is a matter of speed
      if (ahead) { if (Math.abs(b.fy - to) < clear + 0.25) return true; continue; }
      if (y > 0) FREE.hi = Math.min(FREE.hi, b.fy - clear - APART); else FREE.lo = Math.max(FREE.lo, b.fy + clear + APART);
    }
    if (!ahead) for (const b of this.obstacles) {
      const dx = b.fx - o.fx, y = b.fy - o.fy, clear = (o.c.big ? o.wide : o.hw) + b.hw;
      if (Math.abs(dx) > o.hl + b.hl + 1.5 + Math.max(0, dx > 0 ? o.v - b.v : b.v - o.v) * 0.5 || Math.abs(y) < clear) continue;
      if (y > 0) FREE.hi = Math.min(FREE.hi, b.fy - clear - 0.4); else FREE.lo = Math.max(FREE.lo, b.fy + clear + 0.4);
    }
    return false;
  }

  /** Metres of clear road behind a car. */
  roomBehind(i, o) {
    const L = this.list;
    let room = 99;
    for (let j = i - 1; j >= 0 && L[j].fx > o.fx - 40; j--) if (Math.abs(L[j].fy - o.fy) < o.wide + L[j].wide && !apart(o, L[j])) room = Math.min(room, o.fx - L[j].fx - o.hl - L[j].hl);
    for (const b of this.obstacles) if (b.fx < o.fx && Math.abs(b.fy - o.fy) < o.wide + b.hw) room = Math.min(room, o.fx - b.fx - o.hl - b.hl);
    return room;
  }
  /** A clear lane to move into: -1, 1, or 0 for none. */
  open(i, o, first = 1) {
    o.ask = 0;
    if (Math.abs(o.want) > 0.02 || (o.c.big && o.block < 0.8) || !this.settledLane(o, 7)) return 0;
    for (const side of [first, -first]) {
      if (!this.lane(o, side * LANE_W - o.yo)) continue;
      if (this.clear(o, side * LANE_W - o.yo)) return side;
      if (!o.ask && o.vel < 3) o.ask = side; // stuck: put the indicator on and wait for a kind soul
    }
    return 0;
  }
  /** Is the road going to leave this car's lane alone for the next few seconds? */
  settledLane(o, seconds) {
    const { st } = o.c, far = seconds * Math.max(14, o.v);
    for (const m of st.moves) if (o.p > m.a - far && o.p < m.b) return false;
    const leg = st.legs[st.leg[Math.min(st.clock.n - 1, Math.floor(o.p / 8))]];
    return st.legs.length === 1 || o.p + far < leg.p0 + leg.b - leg.a;
  }
  /** Is there a lane dy metres to the right, now and for a while? */
  lane(o, dy) {
    const r = o.road, d = o.d + dy;
    for (let f = 0; f <= 150; f += 50) { const s = o.s + f; if ((!r.loop && s > r.len) || d < -r.L + 1 || d > r.edgeAt(s, 1) - 1) return false; }
    return true;
  }
  /** Could the car move dy metres sideways without bothering anyone? */
  clear(o, dy) {
    const y = o.fy + dy;
    for (const b of this.list) {
      if (b === o || apart(o, b)) continue;
      const dx = b.fx - o.fx;
      if (dx > 90) break;
      if (dx < -90 || y - o.hw - 0.3 > b.hi || y + o.hw + 0.3 < b.lo) continue;
      const gap = Math.abs(dx) - o.hl - b.hl;
      if (gap < (dx > 0 ? 3 + (o.c.big ? 8 : 0) + 0.3 * o.v + Math.max(0, o.v - b.v) * 1.4 : 3 + 0.22 * b.v + Math.max(0, b.v - o.v) * 2)) return false;
    }
    for (const b of this.obstacles) {
      const dx = b.fx - o.fx, gap = Math.abs(dx) - o.hl - b.hl;
      if (Math.abs(b.fy - y) > o.hw + b.hw + 0.5) continue;
      const dv = Math.max(0, o.v - b.v);
      if (gap < (dx > 0 ? 4 + dv * (0.4 + MOODS[o.c.mood].delay) + (dv * dv) / 12 : 4 + Math.max(0, b.v - o.v) * 1.6)) return false;
    }
    return true;
  }

  moveOver(i, o, M, dt) {
    if (!o.shift) {
      if (o.stay && Math.abs(o.want) < 0.01 && Math.abs(o.yo) < 0.3) o.stay = false;
      const why = o.block > (o.vel < 0.5 * o.pv ? 0.8 : 1.6) ? 'block' : o.tail > M.fuse ? 'tail' : '';
      if (!why) o.ask = 0;
      if (!why || Math.abs(o.yo - o.want) > 1.2) return;
      const side = this.open(i, o, why === 'tail' ? 1 : -1);
      if (side) { o.ask = 0; o.shift = side; o.shiftT = 0; o.why = why; o.stay = true; o.lead = why === 'block' ? 0.35 : 0.8; o.tail = 0; }
      else if (why === 'tail') o.tail = M.fuse * 0.6; // look again in a moment
      return;
    }
    o.shiftT += dt;
    if (o.shiftT <= o.lead) { if (!this.clear(o, o.shift * LANE_W - o.yo)) { o.shift = 0; o.shiftT = 0; } return; } // changed their mind
    if (o.held && Math.abs(o.yo) < 0.9) { o.wait += dt; if (o.wait > 1.5) { o.shift = 0; o.shiftT = 0; o.wait = 0; return; } } else o.wait = 0; // somebody took the gap
    let done = o.shiftT > 3;
    if (done && this.settledLane(o, 4) && o.shiftT < 14) {
      for (const b of this.obstacles) { const dx = b.fx - o.fx; if (Math.abs(b.fy - (o.fy - o.yo)) < 2.6 && dx > -45 && dx < 30 + o.hl) done = false; }
    }
    const back = done && this.clear(o, -o.yo);
    o.ask = done && !back && o.vel < 3 ? -Math.sign(o.yo) : 0;
    if (back) { o.shift = 0; o.block = 0; o.why = ''; }
  }

  /** Last resort: no two of our cars may ever overlap. The one behind drops back, or slides over if that is the shorter way. */
  separate() {
    const L = this.list;
    for (let i = L.length - 2; i >= 0; i--) {
      const o = L[i];
      for (let j = i + 1; j < L.length; j++) {
        const b = L[j], dx = b.fx - o.fx;
        if (dx > 18) break;
        if (!(o.awake || b.awake) || apart(o, b)) continue;
        const deep = o.hl + b.hl + APART - dx, dy = o.fy - b.fy;
        let wide = o.hw + b.hw + 0.06 - Math.abs(dy);
        if (deep > 0 && wide <= 0 && -wide < o.wide + b.wide) wide = Math.max(wide, 0.06 - boxes(o, b)); // turned across the lane, corners reach further
        if (deep <= 0 || wide <= 0) continue;
        const who = o.awake && !(b.awake && Math.abs(b.yv) > Math.abs(o.yv)) ? o : b; // whoever is moving across gives way
        if (wide < 0.5 && wide < deep) { const k = Math.sign(dy || 1) * (who === o ? 1 : -1) * wide; who.yo += k; who.fy += k; who.d += k; this.fix = Math.max(this.fix, wide); continue; }
        if (!o.awake) this.wake(o);
        o.ds -= deep; o.fx -= deep; o.s -= deep; if (o.vel > b.v) o.vel = Math.max(b.v, o.vel - Math.max(0, HARD + o.acc) * this.h); this.fix = Math.max(this.fix, deep);
      }
    }
  }

  /** What the car's lights and body do, once its driver has decided. */
  show(o, t) {
    o.v = o.vel;
    o.braking = o.vel < 0.4 ? 0.7 : o.acc < -0.6 ? 0.5 + 0.5 * Math.min(1, (-o.acc - 0.6) / 5.5) : 0;
    o.pitch = clamp(-o.acc * (o.c.big ? 0.0036 : 0.0062) * Math.min(1, o.vel / 3), -0.022, 0.055);
    const on = mod(t * o.c.beat + o.c.tick, 1) < 0.55;
    let b = o.signal;
    if (!b && o.stay) b = o.shift ? (o.shiftT < 3 ? o.shift : 0) : Math.abs(o.yo) > 0.4 ? -Math.sign(o.yo) : 0;
    else if (!b) b = o.hold >= 0 ? 0 : Math.abs(o.want - o.yo) > 0.7 ? Math.sign(o.want - o.yo) : o.wantBlink;
    if (o.ask && o.vel < 3) b = o.ask; else if (o.hazard) b = 2;
    o.blink = on ? b : 0;
  }

  /** Its plan may be right in front of you: keep the car away until it isn't. */
  hide(o) { this.calm(o); o.hidden = true; o.unseen = 0; this.gone.push(o); }

  /** Cars that drop out of reach go back to their plan where nobody can see it. */
  retire(P) {
    const A = this.active;
    for (let i = A.length - 1; i >= 0; i--) {
      const o = A[i], x = o.fx - P.s;
      if (x > -this.rear - 20 && x < FAR + 20) continue;
      A[i] = A.at(-1); A.pop();
      if (Math.abs(o.ds) > 5) this.hide(o); else this.calm(o);
    }
  }

  // ---------------------------------------------------------------- noise

  say(type, car, why) { this.traffic.events.push({ type, car, why }); }
  call(o, b, type, why) {
    if (o.honkT > 0 || !b.me) return;
    o.honkT = 5 + 3 * o.c.tick;
    if (o.c.lazy && why !== 'cut') return;
    this.say(type, o, why);
  }

  alarm(road, s, d) { this.scareAt = { road, s, d }; }
  spread() {
    const q = this.scareAt, L = this.list; this.scareAt = null;
    if (!this.flat(q, q.road, q.s, q.d)) return;
    for (const o of L) {
      const dx = o.fx - q.fx;
      if (dx > 35 || dx < -110) continue;
      o.scare = 2.2 + 1.2 * o.c.u; o.scareNear = Math.abs(dx) < 45; o.away = o.fy > q.fy ? 1 : -1;
    }
  }
}
/** Cars on two different ramps are never neighbours, though both are drawn beside the same loop in flat space. */
const apart = (a, b) => a.road !== b.road && a.ramp && b.ramp;
/** Is the car behind too close to stop short of the one ahead, now that one of the two (`off`) has left its plan? */
function crowd(back, ahead, off) {
  if (!off.awake || Math.abs(back.fy - ahead.fy) > 2.2 || apart(back, ahead)) return false;
  const gap = ahead.fx - back.fx - back.hl - ahead.hl;
  return gap < 2 || back.v * back.v - ahead.v * ahead.v > 14 * (gap - 2);
}
/** Gap between two turned cars in flat space, below 0 if they overlap (physics.js boxGap, without making garbage). */
function boxes(a, b) {
  const dx = b.fx - a.fx, dy = b.fy - a.fy, C = Math.abs(Math.cos(a.yaw - b.yaw)), N = Math.abs(Math.sin(a.yaw - b.yaw));
  let best = -1e9;
  for (let k = 0; k < 2; k++) {
    const p = k ? b : a, q = k ? a : b, c = Math.cos(p.yaw), n = Math.sin(p.yaw);
    best = Math.max(best, Math.abs(dx * c - dy * n) - p.hl - q.hl * C - q.hw * N, Math.abs(dx * n + dy * c) - p.hw - q.hl * N - q.hw * C);
  }
  return best;
}
const FREE = { lo: 0, hi: 0 }, PLAN = { p: 0, v: 0, a: 0 };
