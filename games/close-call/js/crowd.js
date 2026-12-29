// The people on the pavements, promenades, terraces and beaches round the car. They stroll, hurry, jog, skate and cycle, walk the dog,
// stop to look at their phone, stand about talking, dance, sweep, and look up when a car comes close. Each stretch of road (chunk.js)
// says where one can walk (walk), what stands about (takes, solid) and who belongs there (takes); crowd-plan.js fills it from a seed.
// Nobody ever leaves their way, and no way touches a road: they are out of reach.
import { want } from './assets.js';
import { BACK, CLIPS, STYLES, handAt, strideOf } from './crowd-moves.js';
import { BODY, Casting, PEAK, PROP, dress, fullness, keepOff, pastime, Way, company, stays, strip, walkers } from './crowd-plan.js';
import { FIELDS, Folk } from './crowd-draw.js';
import { footprint } from './crowd-solid.js';
import { GRAPHICS } from './graphics.js';
import { light } from './shade.js';
import { clamp, damp } from './util.js';

const PI = Math.PI, TAU = PI * 2, wrap = (a) => a - Math.round(a / TAU) * TAU;
/** The districts of Fort Lauderdale, all on roads of several districts: whose models are they? */
const HOMES = { ftbeach: 'shore', isles: 'olas', olas: 'olas', riverwalk: 'flcity', broward: 'flcity', ftport: 'port', inlet: 'port', i95: 'i95', a1a: 'a1a' };
const SEEN = 205; // metres to the farthest person drawn
/** By setting: share of the people that come, most at once, metres for the finest bodies, metres for the middle ones, metres to a stretch that is woken. */
const RANGE = { low: [0.42, 240, 0, 34, 195], medium: [0.65, 320, 12, 48, 225], high: [1, 470, 14, 55, 250], extreme: [1.15, 520, 17, 65, 250], blackwell: [1.25, 560, 20, 78, 250] };
const GO = 0, STOP = 1, TURN = 2, BESIDE = 3, STAND = 4, BALL = 5; // what somebody is doing: under way, pausing, turning round, keeping a friend company, staying where they are, playing

class Person {
  /** Every field is here from the start: added later, they would make a person a slow object, and each number written to it garbage. */
  constructor(row) {
    this.row = row; this.live = false; this.dog = null; this.at = { x: 0.5, y: 0.5, z: 0.5 }; this.home = this.entry = this.who = this.way = this.on = this.lead = this.mates = this.spot = this.idle = this.cycle = this.game = this.owner = this.d = null; this.clip = this.clipB = CLIPS.idle;
    this.style = this.state = this.node = this.lane = this.want = this.i = this.near = this.seed = this.paint = 0; this.cell = -1; this.dir = 1; this.bike = this.wheels = this.crowded = false;
    this.u = this.v = this.vt = this.k = this.speed = this.pace = this.h = this.ht = this.a = this.bp = this.mix = this.mixT = this.wait = this.look = this.gaze = this.lean = this.du = this.dv = this.wish = this.chat = this.gx = this.gz = this.rate = this.bold = this.startle = 0.5;
  }
}
class Block { // what a stretch of road has for its people
  constructor(slot) { this.slot = slot; this.reset(null); }
  reset(c) { this.c = c; this.ways = []; this.stills = []; this.solids = []; this.games = []; this.awake = false; this.plan = null; this.folk = []; this.x = this.z = 0; this.n = 0; this.r = 90; this.seed = c ? c.road.index * 7919 + c.i * 92821 + 77 : 77; this.key = c ? c.road.index * 4096 + c.i : -1; }
}
const v0 = { x: 0, y: 0, z: 0 };

export class Crowd {
  constructor(ctx) {
    this.x = ctx; this.blocks = new Map(); this.list = []; this.seen = { x: 0.5, z: 0.5, fx: 0.5, fz: 0.5 }; this.files = new Map(typeof document === 'undefined' ? ['beach', 'downtown', 'west', 'keys', ...Object.values(HOMES)].map((k) => [k, true]) : []); this.noRays = true; this.time = 0; this.count = this.moving = 0; this.on = true;
    [this.share, this.most, this.near, this.mid, this.here] = RANGE[Object.keys(GRAPHICS).find((k) => GRAPHICS[k] === ctx.graphics)] || RANGE.low;
    this.car = { x: 0, z: 0, v: 0, wx: 0, wz: 0 }; this.horn = { x: 0, z: 0, t: -99 }; this.skip = 0; this.eye = { x: 1e9, z: 1e9 }; this.ms = 0;
    if (typeof document !== 'undefined') want('crowd').then((ok) => { if (ok && !ctx.disposed) { this.folk = new Folk(ctx, this.most); this.start(); } });
  }
  start() {
    this.people = Array.from({ length: this.most }, (_, i) => new Person(i)); this.spare = this.people.slice().reverse(); this.live = []; this.dogs = []; this.balls = []; this.kinds = [this.live, this.dogs, this.balls];
    this.hands = {}; for (const n of ['leadon', 'idle', 'look', 'text']) this.hands[n] = STYLES.map((_, s) => handAt(n, 0.2, s, n === 'leadon' ? 'R' : 'R'));
  }

  // ---------------------------------------------------------------- what the districts tell us
  block(slot, c) { let b = this.blocks.get(slot); if (!b) { this.blocks.set(slot, (b = new Block(slot))); this.list.push(b); } if (c && b.c !== c) { this.clear(slot); b.reset(c); } return b; }
  /** A stretch is about to be dressed. */
  begin(c) { this.block(c.slot, c); }
  /** A strip where people walk, beside chunk c: from a to b metres beyond the kerb, dy above the ground. See strip() in crowd-plan.js for the rest. */
  walk(c, side, a, b, dy, o) { if (c.slot < 0) return; this.block(c.slot, c).ways.push(strip(c, side, a, b, dy, { ...o, id: c.i, key: (o?.key ?? 0) * 2 + (side > 0 ? 1 : 0) })); }
  /** A strip with a course of its own, away from the road: points [x, y, z, ...] a pace apart. See Way in crowd-plan.js for the rest. */
  path(c, points, width, o) { if (c.slot < 0 || points.length < 30) return; const w = new Way(points, width, { ...o, id: c.i }); w.key = 100 + (o?.key ?? 0); keepOff(w, c.road.city); this.block(c.slot, c).ways.push(w); }
  /**
   * A model is about to be put down. True: it is somebody who lives and moves, so leave the still model out. Everything else is
   * remembered as something to walk round.
   */
  takes(slot, name, x, y, z, ry, tint = 0xffffff, k = 1, kx = 1) {
    if (slot < 0) return false; const who = name.slice(name.indexOf('/') + 1);
    const b = this.block(slot); b.x += x; b.z += z; b.n++;
    if (who.startsWith('person_') && !stays(who)) { b.stills.push({ name: who, x, y, z, ry, tint, k }); return true; }
    b.solids.push(name, x, y, z, ry, k * kx, k); return false;
  }
  /** Something without a model of its own: r metres round. */
  solid(slot, x, z, r) { if (slot >= 0) this.block(slot).solids.push(r, x, 0, z, 0, 1, 1); }
  /** Remember whatever a shared pool puts down, too. */
  watch(pool, name) { const add = Object.getPrototypeOf(pool).add, crowd = this; pool.add = function (slot, x, y, z, ry = 0, ...more) { crowd.takes(slot, name, x, y, z, ry); return add.call(this, slot, x, y, z, ry, ...more); }; }
  /** Ball games: n players round a spot, r metres from it. */
  game(c, x, y, z, r, n) { if (c.slot >= 0) this.block(c.slot, c).games.push({ x, y, z, r, n }); }
  clear(slot) { const b = this.blocks.get(slot); if (!b) return; this.sleep(b); for (const w of b.ways) { if (w.next) w.next.prev = null; if (w.prev) w.prev.next = null; } b.reset(null); }
  /** A horn somewhere: heads turn. */
  honk(x, z) { this.horn.x = x; this.horn.z = z; this.horn.t = this.time; }

  // ---------------------------------------------------------------- a stretch comes into view, or leaves
  wake(b) {
    b.awake = true; if (b.n) { b.mx = b.x / b.n; b.mz = b.z / b.n; } const c = b.c, seats = [];
    if (!b.plan) {
      const home = this.home(b), gone = new Set();
      const S = b.solids; for (let i = 0; i < S.length; i += 7) {
        const f = typeof S[i] === 'number' ? { r: S[i], x: 0, z: 0, hx: S[i], hz: S[i] }   : footprint(S[i], home); if (!f) continue; const x = S[i + 1], z = S[i + 3], ry = S[i + 4], co = Math.cos(ry), si = Math.sin(ry), fx = f.x * S[i + 5], fz = f.z * S[i + 6];
        if (f.hx < 2 && f.hz < 2) for (const q of b.stills) { const dx = q.x - x, dz = q.z - z; if (!SITS.has(q.name) && Math.abs(q.y - S[i + 2]) < 1 && Math.abs(dx * co - dz * si - fx) < f.hx - 0.1 && Math.abs(dx * si + dz * co - fz) < f.hz - 0.1) gone.add(q); } // somebody was put into a bush
        for (const w of b.ways) w.block(x + fx * co + fz * si, z - fx * si + fz * co, f.hx * S[i + 5], f.hz * S[i + 6], ry);
      }
      const more = company(b.ways, S, b.seed + 31, (x, z, near) => b.stills.some((q) => Math.hypot(q.x - x, q.z - z) < near));
      for (const w of b.ways) { for (const { still: q } of more) w.block(q.x, q.z, 0.25, 0.25, 0, 0.42); for (const q of b.stills) if (!this.strays(q)) w.block(q.x, q.z, 0.22, 0.22, 0, 0.42); w.open(); }
      const plan = (b.plan = []), cast = new Casting(b.seed + 5), { r } = cast; let k = 0;
      for (const w of b.ways) for (const e of walkers(w, b.seed + 101 * ++k, this.share)) plan.push(e);
      // the ones the district put down itself: those who were walking walk, the others stay where they are
      const L = b.stills.filter((q) => !gone.has(q)); for (const q of L) {
        const seat = SITS.has(q.name), on = !seat && this.strays(q) && this.cell(b, q);
        if (on) { const [w, i, l] = on, e = plan.find((p) => p.way === w && !p.used && p.type === 'walk'); if (e && w.good(i, l)) { e.i = i; e.l = l; e.dir = Math.sin(q.ry) * (w.x[Math.min(w.n - 1, i + 1)] - w.x[i]) + Math.cos(q.ry) * (w.z[Math.min(w.n - 1, i + 1)] - w.z[i]) >= 0 ? 1 : -1; e.used = true; continue; } }
        let near = 0; for (const p of L) if (p !== q && Math.hypot(p.x - q.x, p.z - q.z) < 1.65 && Math.abs(p.y - q.y) < 0.5) near++;
        let as = q.name.slice(7); if (!seat) for (let n = 0; n < 6 && plan.some((p) => p.still && p.who.body === as && Math.hypot(p.still.x - q.x, p.still.z - q.z) < 6); n++) as = cast.pick('abcdkhg'); // no twins side by side
        const who = cast.person(as, q.tint), at = this.cell(b, q, 0.3); if (at) q.y = at[0].y[at[1]]; who.k *= q.k; if (q.k < 0.86) who.head *= 1.2; const clip = pastime(q.name, near, r); this.busy(who, clip); plan.push({ type: 'stand', who, still: q, near, rank: r() * 0.75, clip });
      }
      for (const e of more) { const near = e.kind === 'club' || e.clip === 'gab' ? 1 : 0, who = cast.person(e.still.name.slice(7)), clip = e.clip || pastime(e.still.name, near, r); this.busy(who, clip); plan.push({ type: 'stand', who, still: e.still, near, rank: e.rank, clip, kind: e.kind }); }
      for (const g of b.games) for (let i = 0; i < g.n; i++) { const who = cast.person(cast.pick('aebdfk')); who.props = 0; plan.push({ type: 'ball', who, game: g, i, rank: 0.3 }); }
      plan.sort((p, q) => p.rank - q.rank);
    }
    for (const w of b.ways) this.join(b, w);
    this.fill(b, true);
  }
  /** Whose models the bare names of a stretch mean. */
  home(b) { const own = HOMES[b.c?.zone?.kit]; if (own) return own; const id = b.c ? b.c.road.id : 'keys'; return id === 'beach' || id === 'west' || id === 'keys' ? id : 'downtown'; }
  /** Are the models of its district here? Until then nobody knows how big things are. */
  known(b) { const h = this.home(b), at = this.files.get(h); if (at === undefined) { this.files.set(h, false); Promise.all(['street', 'plants', h].map(want)).then(() => this.files.set(h, true)); } return at === true; }
  /** Those who were made walking (or jogging, or with a dog). */
  strays(q) { return q.name === 'person_a' || q.name === 'person_f' || q.name === 'person_l' || q.name === 'person_e' || q.name === 'person_k'; }
  busy(who, clip) { who.clip = clip; who.props = clip === 'text' || clip === 'call' || clip === 'photo' ? PROP.phone : clip === 'sip' ? PROP.cup : clip === 'sweep' ? PROP.broom : who.body !== 'e' && who.seed % 9 === 0 && !SEATS.has(clip) ? PROP.pack : 0; }
  /** The cell of a way somebody stands on: [way, i, l], or null. */
  cell(b, q, edge = 0.8) { for (const w of b.ways) { const X = q.x - w.ox, Z = q.z - w.oz; let best = 9, at = -1; for (let i = 0; i < w.n; i++) { const d = Math.hypot(w.x[i] - X, w.z[i] - Z); if (d < best) { best = d; at = i; } } if (at < 0) continue; const v = (X - w.x[at]) * w.nx[at] + (Z - w.z[at]) * w.nz[at]; if (Math.abs(v) < w.width / 2 + edge && Math.abs(q.y - w.y[at]) < 0.6) return [w, Math.max(1, Math.min(w.n - 2, at)), w.laneAt(v)]; } return null; }
  /** Ways that go on in the next stretch. */
  join(b, w) {
    for (const o of this.blocks.values()) if (o !== b && o.awake && o.c && b.c && o.c.road === b.c.road) for (const q of o.ways) if (q.key === w.key && q.kind === w.kind) {
      if (!w.next && !q.prev && Math.hypot(w.ox + w.x[w.n - 1] - q.ox, w.oz + w.z[w.n - 1] - q.oz) < 2) { w.next = q; q.prev = w; } else if (!w.prev && !q.next && Math.hypot(q.ox + q.x[q.n - 1] - w.ox, q.oz + q.z[q.n - 1] - w.oz) < 2) { w.prev = q; q.next = w; }
    }
  }
  sleep(b) { if (!b.awake) return; b.awake = false; if (this.live) for (let i = this.live.length - 1; i >= 0; i--) { const p = this.live[i]; if (p.home === b || (p.way && b.ways.includes(p.way))) this.drop(p); } }
  /** Bring those whose hour it is, and let the others go. all: also in plain sight. */
  fill(b, all = false) {
    const h = light.uHour.value, few = Math.min(1, this.share * 1.4), wet = 1 - 0.5 * clamp(this.x.w.wet || 0, 0, 1); let budget = all ? 999 : 2;
    for (const e of b.plan) {
      const kind = e.kind || (e.type === 'stand' ? (SEATS.has(e.clip) ? 'pave' : e.still.y < 2.9 || b.c?.zone.kit === 'suburb' ? 'calm' : 'pave') : e.type === 'ball' ? 'sand' : e.way.kind), out = e.rank < (fullness(kind, h.x, h.y, h.z) / PEAK) * wet * (e.type === 'stand' ? few : 1);
      if (out === !!e.on) continue; const x = e.way ? e.way.ox + e.way.x[e.i] : e.still ? e.still.x : e.game.x, z = e.way ? e.way.oz + e.way.z[e.i] : e.still ? e.still.z : e.game.z;
      if (!all && (budget <= 0 || this.sees(x, z, 75))) continue;
      if (out) { if (this.spare.length < 4) return; this.enter(b, e); budget--; } else if (e.lead && (all || !this.sees(e.lead.at.x + this.group.x, e.lead.at.z + this.group.z, 75))) { for (let i = this.live.length - 1; i >= 0; i--) if (this.live[i].entry === e) this.drop(this.live[i]); budget--; }
    }
  }
  sees(x, z, near) { const dx = x - this.eye.x, dz = z - this.eye.z, d = Math.hypot(dx, dz); return d < 14 || (d < near && (dx * this.fx + dz * this.fz) / d > 0.45); }

  // ---------------------------------------------------------------- people come and go
  make(b, e, who) {
    const p = this.spare.pop(); if (!p) return null; p.live = true; this.live.push(p);
    Object.assign(p, { home: b, entry: e, who, style: who.style, k: who.k, way: null, state: STAND, u: 0, v: 0, vt: 0, dir: 1, node: -1, lane: 0, want: 0, speed: 0, pace: who.v || 0, h: 0, ht: 0, clip: CLIPS.idle, a: 0, clipB: CLIPS.idle, bp: 0, mix: 0, mixT: 0.35, wait: 0, look: 0, gaze: 0, lean: 0, seed: who.seed, lead: null, mates: null, du: 0, dv: 0, spot: null, i: 0, cell: -1, idle: null, dog: null, cycle: null, bike: false, wheels: false, wish: 0, crowded: false, chat: 0, gx: 0, gz: 0, near: 0, rate: 0.92 + (who.seed % 97) / 97 * 0.17, bold: (who.seed >>> 7) % 100 / 100, startle: 0, game: null });
    const f = this.folk.data, o = p.row * FIELDS; f[o + 7] = who.style; f[o + 8] = who.k; f[o + 9] = who.k * who.girth; f[o + 10] = who.head; f[o + 11] = who.props; f[o + 15] = who.far; f[o + 16] = who.shirt; f[o + 17] = who.legs; f[o + 18] = who.skin; f[o + 19] = who.hair; return p;
  }
  play(p, name, blend = 0.35, at = 0) { if (p.clip.name === name) return; p.clipB = p.clip; p.bp = p.a; p.mix = blend > 0 ? 1 : 0; p.mixT = blend; p.clip = CLIPS[name]; p.a = at; }
  rnd(p) { p.seed = (Math.imul(p.seed, 1664525) + 1013904223) >>> 0; return p.seed / 4294967296; }
  enter(b, e) {
    e.on = true; const p = this.make(b, e, e.who); if (!p) { e.on = false; return; } e.lead = p;
    if (e.type === 'stand') {
      const q = e.still; p.at.x = q.x - this.group.x; p.at.y = q.y; p.at.z = q.z - this.group.z; p.h = p.ht = q.ry; p.clip = CLIPS[e.clip]; p.a = this.rnd(p); p.near = e.near; p.wait = 3 + this.rnd(p) * 9; p.idle = e.clip;
    } else if (e.type === 'ball') {
      const g = e.game, a = (e.i / g.n) * TAU + 0.4; p.state = BALL; p.game = g; p.i = e.i; p.at.x = g.x + Math.sin(a) * g.r - this.group.x; p.at.z = g.z + Math.cos(a) * g.r - this.group.z; p.at.y = g.y; p.h = p.ht = a + PI; p.clip = CLIPS.bump;
      if (!e.i) { const q = this.spare.pop(); if (q) { q.live = true; q.game = g; q.home = b; q.entry = e; this.balls.push(q); const f = this.folk.data, o = q.row * FIELDS; f.fill(0, o, o + FIELDS); f[o + 4] = f[o + 5] = CLIPS.still.row; f[o + 8] = f[o + 9] = f[o + 10] = 1; f[o + 11] = PROP.ball; } }
    } else {
      const w = e.way; p.way = w; p.u = e.i; p.lane = p.want = e.l; p.v = p.vt = w.side(e.l); p.dir = e.dir; p.state = GO; p.clip = CLIPS[e.who.clip]; p.a = this.rnd(p); p.speed = p.pace; p.node = e.i; this.sit(p); w.place(p.u, p.v, v0); p.at.x = v0.x + w.ox - this.group.x; p.at.y = v0.y; p.at.z = v0.z + w.oz - this.group.z; this.along(p); p.h = p.ht; p.wait = 6 + this.rnd(p) * 45; p.wheels = e.type === 'skate' || e.type === 'ride';
      if (e.who.dog) this.bring(p, e.who.dog);
      if (e.mates) { p.mates = []; e.mates.forEach((m, i) => { const q = this.make(b, e, m); if (!q) return; p.mates.push(q); q.lead = p; q.state = BESIDE; q.way = w; q.dir = p.dir; q.dv = (i ? -1 : 1) * (e.l > w.L / 2 ? -1 : 1) * (0.62 + this.rnd(q) * 0.16); q.du = -0.15 + this.rnd(q) * 0.35 - (i ? 0.5 : 0); q.node = clamp(Math.round(p.u - 0.6 * p.dir), 0, w.n - 1); q.want = q.lane = w.near(q.node, w.laneAt(p.v + q.dv)); q.u = q.node; q.v = q.vt = w.side(q.want); this.sit(q); q.clip = CLIPS[m.clip]; q.a = this.rnd(q); q.speed = p.speed; w.place(q.u, q.v, v0); q.at.x = v0.x + w.ox - this.group.x; q.at.y = v0.y; q.at.z = v0.z + w.oz - this.group.z; q.h = q.ht = p.h; }); }
      if (p.wheels && e.type === 'ride') { const o = p.row * FIELDS; p.bike = true; p.paint = e.who.bike; this.folk.data[o + 11] = 0; } else p.bike = false;
    }
  }
  bring(p, d) { const q = this.spare.pop(); if (!q) return; p.dog = q; q.live = true; q.owner = p; q.d = d; q.h = p.h; q.a = this.rnd(p); q.clip = CLIPS.pad; q.clipB = CLIPS.pad; q.mix = 0; q.speed = 0; q.at.x = p.at.x + Math.sin(p.h) * 0.9; q.at.y = p.at.y; q.at.z = p.at.z + Math.cos(p.h) * 0.9; const f = this.folk.data, o = q.row * FIELDS; f[o + 7] = 0; f[o + 8] = f[o + 9] = d.k; f[o + 10] = 1; f[o + 11] = -1; f[o + 15] = d.lead; f[o + 19] = d.coat; this.dogs.push(q); }
  drop(p) {
    if (!p.live) return; p.live = false; this.unsit(p); this.live.splice(this.live.indexOf(p), 1); this.spare.push(p); if (p.entry && p.entry.lead === p) { p.entry.on = false; p.entry.lead = null; }
    if (p.cycle) { this.spare.push(p.cycle); p.cycle = null; }
    if (p.dog) { p.dog.live = false; this.dogs.splice(this.dogs.indexOf(p.dog), 1); this.spare.push(p.dog); p.dog = null; }
    if (p.mates) { for (const m of p.mates) if (m.live && m.lead === p) this.drop(m); p.mates = null; }
    if (p.state === BALL && !p.i) { const i = this.balls.findIndex((q) => q.game === p.game); if (i >= 0) { this.balls[i].live = false; this.spare.push(this.balls[i]); this.balls.splice(i, 1); } }
  }

  // ---------------------------------------------------------------- finding the way
  sit(p) { const w = p.way, c = p.node * w.L + p.want; p.cell = c; p.on = w; w.who[c] = p.row + 1; }
  unsit(p) { if (p.cell >= 0 && p.on && p.on.who[p.cell] === p.row + 1) p.on.who[p.cell] = 0; p.cell = -1; }
  /** Which way the way runs here, for somebody going `dir`. */
  along(p) { const w = p.way, i = clamp(Math.floor(p.u), 0, w.n - 2), dx = w.x[i + 1] - w.x[i], dz = w.z[i + 1] - w.z[i]; p.ht = Math.atan2(dx * p.dir, dz * p.dir); }
  /** A new node is reached: pick the cell to go to next. False: this is as far as it goes. */
  step(p) {
    const w = p.way, i = p.node, j = i + p.dir, d = p.dir > 0 ? w.on : w.off;
    if (j < 0 || j >= w.n) return false; // the end; following on is done by the caller
    let best = -1, cost = 1e9; const fast = p.wheels ? 7 : 4, reach = Math.min(12, d[i * w.L + p.want] || 12);
    for (let l = Math.max(0, p.want - 1); l <= Math.min(w.L - 1, p.want + 1); l++) {
      const far = d[j * w.L + l]; if (!far) continue; let c = p.lead ? Math.abs(w.side(l) - p.wish) * 1.3 : Math.abs(l - p.lane) * 0.5 + (l !== p.want ? 0.3 : 0); c += Math.max(0, reach - 1 - far) * 0.8;
      for (let q = 2; q <= 5; q++) { const n = i + p.dir * q; if (n < 0 || n >= w.n) break; if (w.shut[n * w.L + l]) { c += (6 - q) * 0.45; break; } } // something in the way further on: go round it in good time
      if (w.kerb && this.shy > 0 && (w.kerb < 0 ? l < 2 : l > w.L - 3)) c += 3;
      for (let q = 1; q <= fast; q++) { const n = i + p.dir * q; if (n < 0 || n >= w.n) break; for (let e = -1; e <= 1; e++) { const m = l + e; if (m < 0 || m >= w.L) continue; const r = w.who[n * w.L + m]; if (!r || r === p.row + 1) continue; const o = this.people[r - 1]; if (o.lead !== p && o !== p.lead && (!p.lead || o.lead !== p.lead)) c += (e ? 1.1 : 3.2) * (1 - (q - 1) / (fast + 1)); } }
      if (c < cost) { cost = c; best = l; }
    }
    if (best < 0) return false;
    this.unsit(p); p.node = j; p.want = best; p.vt = w.side(best); this.sit(p); p.crowded = cost > 3; return true;
  }
  /** On into the next stretch, if there is one. */
  pass(p) {
    const w = p.way, q = p.dir > 0 ? w.next : w.prev; if (!q || (p.dir > 0 ? p.node < w.n - 1 : p.node > 0) || Math.abs(q.width - w.width) > 1.5) return false; const l = q.laneAt(p.v), i = p.dir > 0 ? 0 : q.n - 1, d = p.dir > 0 ? q.on : q.off; if (d[i * q.L + l] < 3) return false;
    this.unsit(p); p.way = q; p.u = i + (p.dir > 0 ? p.u - (w.n - 1) : p.u); p.node = i; p.want = l; p.lane = clamp(p.lane, 0, q.L - 1); p.vt = q.side(l); this.sit(p); return true;
  }
  /** Stop for a while: secs. what: a clip, or null to choose. */
  pause(p, secs, what = null) {
    const r = this.rnd(p), w = p.who; p.state = STOP; p.wait = secs; const alone = !p.mates && !p.dog, held = w.props & (PROP.bag | PROP.surf);
    what ||= held ? 'idle' : !alone ? (r < 0.5 ? 'talk' : 'chat') : p.dog ? (r < 0.6 ? 'idle' : 'look') : r < 0.3 ? 'look' : r < 0.55 ? 'text' : r < 0.7 ? 'photo' : r < 0.85 ? 'hip' : 'idle';
    if (p.dog && what !== 'idle' && what !== 'look') what = 'idle';
    p.spot = p.idle = what; this.hold(p, what); if (alone && (what === 'photo' || what === 'look')) p.ht = wrap(p.ht + (p.way.kerb ? (this.rnd(p) < 0.7 ? 1 : -1) : this.rnd(p) < 0.5 ? 1 : -1) * p.dir * (0.9 + this.rnd(p) * 0.6)); this.go(p, what, 0.4, this.rnd(p));
    if (p.mates) for (const m of p.mates) { m.spot = 'listen'; const c = this.rnd(m) < 0.6 ? 'listen' : 'nod'; this.go(m, m.who.props & PROP.bag ? 'idle' : c, 0.45, this.rnd(m)); }
  }
  go(p, name, blend, at) { this.play(p, (p.who.props & PROP.bag) && name !== 'carry' ? 'still' : name, blend, at); }
  /** Phones appear in the hand when they are needed. */
  hold(p, clip) { const k = p.who.props & ~PROP.phone & ~PROP.cup, n = clip === 'text' || clip === 'photo' || clip === 'call' || clip === 'scroll' || clip === 'ring' ? k | PROP.phone : k; this.folk.data[p.row * FIELDS + 11] = n; }
  off(p) { p.state = GO; p.wait = 14 + this.rnd(p) * 60; this.along(p); this.play(p, p.who.clip, 0.4, 0.62); this.hold(p, p.who.clip); if (p.mates) for (const m of p.mates) { this.play(m, m.who.clip, 0.45, 0.1 + this.rnd(m) * 0.5); m.spot = null; } }

  // ---------------------------------------------------------------- a frame
  update(cam, forward) { this.fx = forward.x; this.fz = forward.z; this.eye.x = cam.x; this.eye.z = cam.z; }
  /** From scenery.js once a frame. car: { x, z, v: metres a second, side: how far it is from the kerb } or null. */
  tick(time, cam) {
    if (!this.folk) return; const T0 = performance.now(), dt = clamp(time - this.time, 0, 0.06); this.time = time; const w = this.x.w, ex = cam.position.x, ez = cam.position.z, f = this.folk;
    this.group ||= f.group.position; const gx = Math.round(ex / 64) * 64, gz = Math.round(ez / 64) * 64;
    if (gx !== this.group.x || gz !== this.group.z) { const dx = this.group.x - gx, dz = this.group.z - gz; for (const L of this.kinds) for (const p of L) { p.at.x += dx; p.at.z += dz; } this.group.x = gx; this.group.z = gz; f.group.updateMatrixWorld(); this.skip = 0; }
    // stretches come and go, one thing a frame
    const turn = (this.turn = ((this.turn | 0) + 1) % 24); let woke = false;
    for (let i = 0; i < this.list.length; i++) {
      const b = this.list[i]; if (!b.c && !b.n) continue; const m = b.c ? b.c.middle : null, x = m ? m.x : b.x / b.n, z = m ? m.z : b.z / b.n, d = Math.hypot(x - ex, z - ez);
      if (!b.awake) { if (!woke && d < this.here && (b.ways.length || b.stills.length || b.games.length) && this.known(b)) { this.wake(b); woke = true; } } else if (d > this.here + 50) this.sleep(b); else if (turn === b.slot % 24) this.fill(b);
    }
    const car = this.car, X = w.eye.x, Z = w.eye.z, V = car.v; if (dt > 0) { const go = Math.hypot(X - car.wx, Z - car.wz) / dt; car.v = go < 160 ? damp(car.v, go, 6, dt) : 0; car.wx = X; car.wz = Z; } car.x = X - this.group.x; car.z = Z - this.group.z; this.shy = V > 14 ? 1 : 0;
    const L = this.live; let moving = 0; this.dt = dt;
    if (dt > 0) for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; if (p.state === GO || p.state === BESIDE) { this.walkOn(p, dt); moving++; } else if (p.state === BALL) this.toss(p); else this.stay(p, dt); if (p.live) this.notice(p, dt, i); }
    for (let i = 0; i < this.dogs.length; i++) this.heel(this.dogs[i], dt); for (let i = 0; i < this.balls.length; i++) this.fly(this.balls[i]);
    this.write(dt); const s = this.seen; if (--this.skip <= 0 || Math.abs(ex - s.x) + Math.abs(ez - s.z) > 8 || this.fx * s.fx + this.fz * s.fz < 0.9) { this.sort(ex, ez); this.skip = 5; s.x = ex; s.z = ez; s.fx = this.fx; s.fz = this.fz; } // at once when the camera turns or jumps
    f.send(); this.count = L.length; this.moving = moving; this.ms += (performance.now() - T0 - this.ms) * 0.03;
  }

  walkOn(p, dt) {
    const w0 = p.way;
    if (p.state === BESIDE) return this.keep(p, dt);
    p.wait -= dt; const w = p.way, i = clamp(Math.floor(p.u), 0, w.n - 2);
    if (p.wait < 0 && !p.wheels && p.who.clip !== 'jog' && !w.pass[p.node] && w.on[p.node * w.L + p.want] > 2 && w.off[p.node * w.L + p.want] > 2) return this.pause(p, p.mates ? 8 + this.rnd(p) * 16 : 4 + this.rnd(p) * 9);
    const pace = p.pace * (p.crowded && p.wheels ? 0.62 : 1); p.speed = damp(p.speed, pace, 2.6, dt);
    const dv = clamp((p.vt - p.v) * 2.6, -0.46 * p.speed, 0.46 * p.speed), du = Math.sqrt(Math.max(0, p.speed * p.speed - dv * dv)); p.v += dv * dt; p.u += (du * dt * p.dir) / w.long[i];
    if (p.dir > 0 ? p.u >= p.node : p.u <= p.node) if (!this.step(p) && !this.pass(p)) { // the way ends here
      p.u = clamp(p.u, 0, w.n - 1);
      if (p.wheels || p.who.clip === 'jog') { p.dir = -p.dir; this.along(p); if (p.mates) for (const m of p.mates) m.dir = p.dir; if (!this.step(p)) p.state = STOP, (p.wait = 9), this.play(p, 'idle'); } else { p.dir = -p.dir; if (this.rnd(p) < 0.5) this.pause(p, 3 + this.rnd(p) * 7, p.who.props & (PROP.bag | PROP.surf) || p.mates || p.dog ? null : this.rnd(p) < 0.5 ? 'look' : 'text'); else { p.state = STOP; p.wait = 1.4; p.idle = 'look'; this.play(p, 'shuffle', 0.25); this.along(p); } }
      if (p.mates) for (const m of p.mates) { m.dir = p.dir; m.dv = -m.dv; }
    }
    const q = p.way; q.place(p.u, p.v, v0); const x = v0.x + q.ox - this.group.x, z = v0.z + q.oz - this.group.z; p.at.x = x; p.at.z = z; p.at.y = v0.y; if (p.state !== GO) return;
    this.along(p); const slant = Math.atan2(dv, Math.max(0.3, du)) * p.dir * (this.flipOf(q)); this.face(p, p.ht + slant, p.wheels ? 5 : 6, dt); if (p.wheels) p.lean = damp(p.lean, clamp(-dv * 0.10 * p.dir * this.flipOf(q), -0.12, 0.12), 3, dt);
    this.stride(p, p.speed * dt);
  }
  /** -1 or 1: whether a step to a higher lane is a step to the right or the left, going up the way. */
  flipOf(w) { return w.turned ?? (w.turned = Math.sign(w.nx[0] * (w.z[1] - w.z[0]) - w.nz[0] * (w.x[1] - w.x[0])) || 1); }
  face(p, h, rate, dt) { p.h += wrap(h - p.h) * (1 - Math.exp(-rate * dt)); }
  stride(p, d) { p.a += d / (strides[p.style][p.clip.name] * p.k || 1); p.a -= Math.floor(p.a); }

  /** Somebody walking with a friend: beside them, or behind where it is narrow. They find their own way round whatever stands there. */
  keep(p, dt) {
    const l = p.lead; if (!l || !l.live) return this.drop(p); let w = p.way; const still = l.state !== GO; p.dir = l.dir;
    let lu = l.way === w ? l.u : w.next === l.way ? w.n - 1 + l.u : w.prev === l.way ? l.u - (l.way.n - 1) : 1e9;
    if (Math.abs(lu - p.u) > 14) { this.unsit(p); w = p.way = l.way; p.u = lu = l.u; p.v = p.vt = l.v; p.node = l.node; p.want = l.want; }
    let tu = lu + p.du * p.dir; p.wish = l.v + p.dv; if (Math.abs(p.wish) > w.width / 2 - 0.1 || w.shut[clamp(Math.round(tu), 0, w.n - 1) * w.L + w.laneAt(p.wish)]) { p.wish = l.v; tu = lu - 0.95 * p.dir * (p.dv > 0 ? 1 : 1.7); }
    const on = l.way === w && Math.abs(p.v - l.v) < 0.46, ahead = (p.u - lu) * p.dir; if (still && on && Math.abs(ahead) < 0.7) tu = lu + 0.8 * p.dir; // not in the same shoes
    const gap = (tu - p.u) * p.dir, v = still ? (gap > (on ? 0.05 : 0.25) ? Math.min(0.9, gap * 1.6 + 0.1) : 0) : on && Math.abs(ahead) < 0.75 ? (ahead > 0.3 ? l.speed * 1.35 : l.speed * 0.55) : clamp(l.speed + gap * 0.9, 0, l.speed * 1.45 + 0.2); p.speed = damp(p.speed, v, 5, dt); if (p.speed < 0.06) p.speed = 0;
    const dv = clamp((p.vt - p.v) * 2.6, -0.46 * p.speed, 0.46 * p.speed), du = Math.sqrt(Math.max(0, p.speed * p.speed - dv * dv)); p.v += dv * dt; p.u += (du * dt * p.dir) / w.long[clamp(Math.floor(p.u), 0, w.n - 2)];
    if ((p.dir > 0 ? p.u >= p.node : p.u <= p.node) && p.speed > 0 && !this.step(p) && !this.pass(p)) { p.u = p.node; p.speed = 0; }
    w = p.way; w.place(p.u, p.v, v0); p.at.x = v0.x + w.ox - this.group.x; p.at.y = v0.y; p.at.z = v0.z + w.oz - this.group.z;
    if (p.speed < 0.25) { if (p.clip.S) this.go(p, still ? p.spot || 'listen' : 'idle', 0.4, this.rnd(p)); if (still) { p.ht = Math.atan2(l.at.x - p.at.x, l.at.z - p.at.z); this.veer(p, dt); } this.turnClip(p, dt); return; }
    if (!p.clip.S) this.play(p, p.who.clip, 0.3, 0.6); this.along(p); this.face(p, p.ht + Math.atan2(dv, Math.max(0.3, du)) * p.dir * this.flipOf(w), 6, dt); this.stride(p, p.speed * dt);
  }
  turnClip(p, dt) { p.a += (dt * p.rate) / p.clip.T; if (p.a >= 1) p.a -= Math.floor(p.a); }

  /** Pausing on the way, or staying put. */
  stay(p, dt) {
    const c = p.clip; p.wait -= dt;
    if (c.once && p.a + dt / c.T >= 1) { // the step back is done: stand where it led
      const d = BACK * p.k; p.at.x -= Math.sin(p.h) * d; p.at.z -= Math.cos(p.h) * d; p.clip = CLIPS.still; p.a = 0; p.mix = 0; this.play(p, p.idle || 'look', 0.5, this.rnd(p)); this.hold(p, p.idle || 'look'); return;
    }
    if (p.state === STOP) {
      if (p.mates && p.mates.length && p.wait > 0) { const m = p.mates[0]; p.ht = Math.atan2(m.at.x - p.at.x, m.at.z - p.at.z); if (this.veer(p, dt)) this.swap(p, dt); }
      else if (this.veer(p, dt) && c.name === 'shuffle' && p.wait > 0.5) this.go(p, p.idle || 'look', 0.35, this.rnd(p));
      if (p.wait < 0) { this.along(p); const turn = Math.abs(wrap(p.ht - p.h)); if (turn > 1.1) { if (c.name !== 'shuffle') this.play(p, 'shuffle', 0.2); } else { p.idle = null; p.speed = p.pace * 0.45; if (this.step(p) || this.pass(p)) this.off(p); else { p.dir = -p.dir; this.along(p); p.wait = 0.5; if (p.mates) for (const m of p.mates) { m.dir = p.dir; m.dv = -m.dv; } } } }
    } else if (p.state === STAND) {
      const e = p.entry, free = !p.near && !SEATS.has(c.name) && !STEADY.has(c.name); if (free && this.veer(p, dt) && c.name === 'shuffle') this.go(p, p.idle || 'look', 0.35, this.rnd(p)); // turned to the car, or back again
      if (p.wait < 0) { p.wait = 7 + this.rnd(p) * 12; if (free) p.ht = e.still.ry; if (STEADY.has(e.clip)) p.wait = 1e3; else if (e.near || SEATS.has(e.clip)) this.swap(p, 0, true); else { const n = pastime(e.still.name, 0, () => this.rnd(p)); p.idle = n; this.hold(p, n); this.play(p, n, 0.6, this.rnd(p)); } }
    }
    this.turnClip(p, dt);
  }
  /** Turn on the spot towards p.ht, on moving feet. True once there. */
  veer(p, dt) {
    const turn = wrap(p.ht - p.h), c = p.clip; if (Math.abs(turn) < (c.name === 'shuffle' ? 0.06 : 0.4) || c.once) { if (c.name === 'shuffle' && p.mates) this.go(p, p.idle || 'listen', 0.35, this.rnd(p)); return true; }
    if (c.name !== 'shuffle') { if (!c.S) p.idle = c.name; this.play(p, 'shuffle', 0.2); } p.h += clamp(turn, -2.7 * dt, 2.7 * dt); return false;
  }
  /** Friends take turns to talk. */
  swap(p, dt, now = false) {
    if (p.state === STOP) { p.chat = (p.chat || 0) - dt; if (p.chat > 0) return; p.chat = 4 + this.rnd(p) * 5; const m = p.mates[(this.rnd(p) * p.mates.length) | 0], mine = p.clip.name === 'talk' || p.clip.name === 'chat'; this.go(p, mine ? (this.rnd(p) < 0.5 ? 'listen' : 'nod') : this.rnd(p) < 0.5 ? 'talk' : 'chat', 0.5, this.rnd(p)); m.spot = mine ? 'talk' : 'listen'; if (!m.clip.S) this.go(m, mine ? (this.rnd(m) < 0.5 ? 'talk' : 'chat') : this.rnd(m) < 0.6 ? 'listen' : 'nod', 0.5, this.rnd(m)); return; }
    if (now) { const n = pastime(p.entry.still.name, p.near, () => this.rnd(p)); if (SEATS.has(n) !== SEATS.has(p.clip.name)) return; p.idle = n; this.hold(p, n); if (n === 'sip') this.folk.data[p.row * FIELDS + 11] = PROP.cup; this.play(p, n, 0.7, this.rnd(p)); }
  }

  /** The car goes by, a horn sounds: look, and step away from the kerb. */
  notice(p, dt, i) {
    const car = this.car, dx = car.x - p.at.x, dz = car.z - p.at.z, d2 = dx * dx + dz * dz; p.startle -= dt;
    if ((i + this.turn) % 6 === 0) { // now and then is enough
      const horn = this.time - this.horn.t < 1.6 && Math.hypot(this.horn.x - this.group.x - p.at.x, this.horn.z - this.group.z - p.at.z) < 38;
      if (d2 < 900 && (car.v > 7 && p.bold < 0.62 || p.bold < 0.2 && d2 < 260) || horn) { p.gaze = 1; if (horn) { p.gx = this.horn.x - this.group.x; p.gz = this.horn.z - this.group.z; } else { p.gx = car.x; p.gz = car.z; } } else p.gaze = Math.max(0, p.gaze - 0.25);
      if (p.startle < 0 && (d2 < 75 && car.v > 13 || horn && d2 < 260) && !p.wheels) { // too close for comfort
        p.startle = 9 + this.rnd(p) * 8; const face = Math.abs(wrap(Math.atan2(dx, dz) - p.h));
        const free = p.state === STAND && !p.near && !SEATS.has(p.clip.name) && !STEADY.has(p.clip.name);
        if (free && p.bold < 0.8 && face < 1.35 && !p.clip.once && d2 < 110 && this.clearBehind(p)) { this.play(p, 'back', 0.12); this.folk.data[p.row * FIELDS + 11] = p.who.props & PROP.pack; } else if (p.state === GO && p.way.kerb) p.lane = clamp(p.way.kerb < 0 ? Math.max(p.lane, 3) : Math.min(p.lane, p.way.L - 4), 0, p.way.L - 1);
        else if (free && p.bold > 0.45) { const hi = p.bold > 0.8 ? 'wave' : 'look'; p.wait = 4 + this.rnd(p) * 2; p.ht = horn ? Math.atan2(this.horn.x - this.group.x - p.at.x, this.horn.z - this.group.z - p.at.z) : Math.atan2(dx, dz); p.idle = hi; this.hold(p, hi); this.play(p, face < 0.4 ? hi : 'shuffle', 0.25); }
      }
    }
    let yaw = 0; if (p.gaze > 0) { yaw = wrap(Math.atan2(p.gx - p.at.x, p.gz - p.at.z) - p.h); if (Math.abs(yaw) > 2.2) yaw = 0; yaw = clamp(yaw, -1.15, 1.15); }
    p.look = damp(p.look, yaw, 5, dt);
  }
  clearBehind(p) { const x = p.at.x - Math.sin(p.h) * 0.8 + this.group.x, z = p.at.z - Math.cos(p.h) * 0.8 + this.group.z; for (const w of p.home.ways) { const X = x - w.ox, Z = z - w.oz; for (let i = 0; i < w.n; i += 1) if (Math.abs(w.x[i] - X) < 0.8 && Math.abs(w.z[i] - Z) < 6 || Math.abs(w.z[i] - Z) < 0.8 && Math.abs(w.x[i] - X) < 6) { const v = (X - w.x[i]) * w.nx[i] + (Z - w.z[i]) * w.nz[i]; if (Math.abs(v) < w.width / 2 && Math.hypot(X - w.x[i] - w.nx[i] * v, Z - w.z[i] - w.nz[i] * v) < 0.8) return true; } } return false; }

  /** The dog trots ahead on its lead, and sits down or sniffs when they stop. */
  heel(q, dt) {
    const p = q.owner, s = Math.sin(p.h), c = Math.cos(p.h), go = p.state === GO, side = q.d.side * 0.42, ahead = 0.95 + 0.15 * Math.sin(this.time * 0.4 + q.row), tx = p.at.x + s * ahead + c * side, tz = p.at.z + c * ahead - s * side, dx = tx - q.at.x, dz = tz - q.at.z, d = Math.hypot(dx, dz);
    if (d > 6) { q.at.x = tx; q.at.z = tz; } const want = go ? clamp(p.speed + (dx * s + dz * c) * 1.4, 0, 2.6) : d > 0.35 ? Math.min(1.1, d * 1.5) : 0; q.speed = damp(q.speed, want, 5, dt);
    if (q.speed > 0.12 && d > 0.02) { const m = Math.min(d, q.speed * dt); q.at.x += (dx / d) * m; q.at.z += (dz / d) * m; q.h += wrap(Math.atan2(dx + s * 0.8, dz + c * 0.8) - q.h) * (1 - Math.exp(-6 * dt)); if (q.clip.name !== 'pad') this.play(q, 'pad', 0.25); q.a += m / (CLIPS.pad.S * q.d.k); q.a -= Math.floor(q.a); } else { q.speed = 0; if (q.clip.name === 'pad') this.play(q, (q.row + (this.time | 0)) % 3 ? 'sniff' : 'heel', 0.35, 0); q.a += dt / q.clip.T; q.a -= Math.floor(q.a); }
    q.at.y = p.at.y; const f = this.folk.data, o = q.row * FIELDS, h = go || p.clip.S ? this.hands.leadon[p.style] : this.hands.idle[p.style], g = p.k * p.who.girth, hx = p.at.x + (c * h[0] + s * h[2]) * g - q.at.x, hz = p.at.z + (c * h[2] - s * h[0]) * g - q.at.z, cs = Math.cos(q.h), sn = Math.sin(q.h); f[o + 16] = hx * cs - hz * sn; f[o + 17] = h[1] * p.k; f[o + 18] = hx * sn + hz * cs; // the hand, seen from the dog
  }
  /** Who has the ball now: everybody's part of the loop follows from the clock. */
  toss(p) { const g = p.game, T = 1.45, n = g.n, t = (this.time / T - p.i) / n, u = (t - Math.floor(t)) * n; p.a = u < 0.7 ? u * T / CLIPS.bump.T : u > n - 1.05 ? 1 - ((n - u) * T) / CLIPS.bump.T : 0.36 + 0.02 * Math.sin(this.time * 2 + p.i); p.a = clamp(p.a, 0, 0.9999); }
  fly(q) { const g = q.game, T = 1.45, n = g.n, t = this.time / T, i = Math.floor(t) % n, u = t - Math.floor(t), a = (i / n) * TAU + 0.4, b = ((i + 1) / n) * TAU + 0.4, r = g.r - 0.62; q.at.x = g.x - this.group.x + (Math.sin(a) * (1 - u) + Math.sin(b) * u) * r; q.at.z = g.z - this.group.z + (Math.cos(a) * (1 - u) + Math.cos(b) * u) * r; q.at.y = g.y + 1.12 + 4.905 * T * T * u * (1 - u); q.h = this.time * 3; }

  // ---------------------------------------------------------------- hand it over
  write(dt) {
    const f = this.folk.data;
    for (let k = 0; k < 3; k++) for (let L = this.kinds[k], i = 0; i < L.length; i++) {
      const p = L[i], o = p.row * FIELDS; f[o] = p.at.x; f[o + 1] = p.at.y; f[o + 2] = p.at.z; f[o + 3] = p.h; if (L === this.balls) continue;
      if (p.mix > 0) { p.mix = Math.max(0, p.mix - dt / p.mixT); p.bp += p.clipB.S ? 0 : dt / p.clipB.T; if (p.bp >= 1) p.bp = p.clipB.once ? 0.999 : p.bp - 1; f[o + 5] = p.clipB.row + p.bp * p.clipB.n; f[o + 6] = p.mix * p.mix * (3 - 2 * p.mix); } else f[o + 6] = 0;
      f[o + 4] = p.clip.row + p.a * p.clip.n; if (L === this.dogs) continue; f[o + 12] = p.look; f[o + 14] = p.lean;
      if (p.bike) { const q = this.bikeRow(p); f[q] = p.at.x; f[q + 1] = p.at.y; f[q + 2] = p.at.z; f[q + 3] = p.h; f[q + 4] = CLIPS.bike.row + p.a * CLIPS.bike.n; f[q + 14] = p.lean; }
    }
  }
  /** A bicycle has a row of its own: another colour, and wheels instead of legs. */
  bikeRow(p) { if (!p.cycle) { p.cycle = this.spare.pop(); if (!p.cycle) { p.bike = false; return p.row * FIELDS; } const o = p.cycle.row * FIELDS, f = this.folk.data; f.fill(0, o, o + FIELDS); f[o + 8] = f[o + 9] = p.k; f[o + 10] = 1; f[o + 16] = p.paint; } return p.cycle.row * FIELDS; }
  sort(ex, ez) {
    const f = this.folk, N = this.near * this.near, M = this.mid * this.mid, gx = this.group.x - ex, gz = this.group.z - ez, fx = this.fx || 0, fz = this.fz || 1; f.begin();
    for (let i = 0; i < this.live.length; i++) {
      const p = this.live[i], x = p.at.x + gx, z = p.at.z + gz, d2 = x * x + z * z; if (d2 > SEEN * SEEN) continue; const d = Math.sqrt(d2), ahead = x * fx + z * fz; if (d > 45 && ahead < d * 0.42 - 6) continue; // behind the camera; close ones show in the mirrors, and throw a shadow
      const b = p.who.body; if (f.fine && d2 < N) f.put(f.byName.get(NAMES[b][1]), p.row); else if (d2 < M) f.put(f.byName.get(NAMES[b][0]), p.row); else f.put(f.far, p.row);
      if (f.casts && d2 < 12100) f.put(f.casts.get(d2 < 225 ? b : 'far'), p.row);
      if (f.data[p.row * FIELDS + 11] > 0 && d2 < 2500) f.put(f.things, p.row); if (p.bike && p.cycle && d2 < 22500) f.put(f.bikes, p.cycle.row); if (p.dog && d2 < 8100) f.put(f.dogs, p.dog.row); if (f.blobs && d2 < 8100) f.put(f.blobs, p.row);
    }
    for (let i = 0; i < this.balls.length; i++) f.put(f.things, this.balls[i].row); f.end();
  }
  dispose() { this.folk?.dispose(); this.folk = null; }
}
const SITS = new Set(['person_g', 'person_h']), SEATS = new Set(['sit', 'gab', 'sip']), STEADY = new Set(['dance', 'salsa', 'sweep']);
const NAMES = Object.fromEntries(Object.keys(BODY).map((k) => [k, [k + 1, k + 2]]));
const strides = STYLES.map((_, s) => Object.fromEntries(Object.keys(CLIPS).map((k) => [k, strideOf(k, s) || 1])));
