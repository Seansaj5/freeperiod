// Who is out on the street, and where they may walk. Pure sums, no pictures: crowd.js moves the people, the tests check them.
// A Way is a strip somebody can walk along (a pavement, a promenade, the wet sand), cut into cells of about 1 m by 0.45 m. Whatever
// stands there closes its cells, and every open cell knows how far you get from it, so nobody ever has to look for a path.
import { rng } from './util.js';
import { CLIPS } from './crowd-moves.js';

export const PACE = 1, LANE = 0.45, ROOM = 0.30; // metres between nodes, across a cell, and from a person's middle to anything
/** Which of the still people of art/city_street_people.py stay as they are: whoever lies on a towel. All others live. */
export const stays = (name) => name === 'person_i' || name === 'person_j';

export class Way {
  /** points: [x, y, z, x, y, z, ...] a pace apart along its middle; width in metres; o: kind, busy (people per 100 m), kerb (-1: the road is on the low side, 0: none), quiet. */
  constructor(points, width, o = {}) {
    const n = (this.n = points.length / 3), L = (this.L = Math.max(2, Math.min(14, Math.round(width / LANE)))); this.width = width; this.lane = width / L;
    this.kind = o.kind || 'pave'; this.busy = o.busy ?? 8; this.kerb = o.kerb ?? 0; this.id = o.id ?? 0; this.next = this.prev = null; this.ox = points[0]; this.oz = points[2];
    this.x = new Float32Array(n); this.y = new Float32Array(n); this.z = new Float32Array(n); this.nx = new Float32Array(n); this.nz = new Float32Array(n); this.long = new Float32Array(n);
    for (let i = 0; i < n; i++) { this.x[i] = points[i * 3] - this.ox; this.y[i] = points[i * 3 + 1]; this.z[i] = points[i * 3 + 2] - this.oz; }
    const flip = o.flip ? -1 : 1; // which side the lanes are counted towards: to the right of the way, or to its left
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = this.x[b] - this.x[a], dz = this.z[b] - this.z[a], l = Math.hypot(dx, dz) || 1; this.nx[i] = (-dz / l) * flip; this.nz[i] = (dx / l) * flip; this.long[i] = i + 1 < n ? Math.hypot(this.x[i + 1] - this.x[i], this.z[i + 1] - this.z[i]) || 1 : 1; }
    this.shut = new Uint8Array(n * L); this.on = new Uint8Array(n * L); this.off = new Uint8Array(n * L); // closed; paces you get towards the end, and towards the start
    this.who = new Int16Array(n * L); // who is in a cell, + 1
    this.pass = new Uint8Array(n); // nobody stops here (the mouth of a side street)
  }
  side(l) { return (l + 0.5 - this.L / 2) * this.lane; }
  laneAt(v) { return Math.max(0, Math.min(this.L - 1, Math.floor(v / this.lane + this.L / 2))); }
  /** The open lane nearest to l at node i. */
  near(i, l) { for (let d = 0; d < this.L; d++) { if (l + d < this.L && !this.shut[i * this.L + l + d]) return l + d; if (l >= d && !this.shut[i * this.L + l - d]) return l - d; } return l; }
  /** The place `u` nodes along and `v` metres across, relative to (ox, oz). */
  place(u, v, out) {
    const i = Math.max(0, Math.min(this.n - 2, Math.floor(u))), t = u - i, k = i + 1, nx = this.nx[i] + (this.nx[k] - this.nx[i]) * t, nz = this.nz[i] + (this.nz[k] - this.nz[i]) * t;
    out.x = this.x[i] + (this.x[k] - this.x[i]) * t + nx * v; out.z = this.z[i] + (this.z[k] - this.z[i]) * t + nz * v; out.y = this.y[i] + (this.y[k] - this.y[i]) * t; return out;
  }
  /** Close the cells under a box (hx by hz half its size, its front turned to ry). */
  block(x, z, hx, hz, ry, room = ROOM) {
    const c = Math.cos(ry), s = Math.sin(ry), R = Math.hypot(hx, hz) + room + this.width / 2 + 1; x -= this.ox; z -= this.oz;
    for (let i = 0; i < this.n; i++) {
      const dx = this.x[i] - x, dz = this.z[i] - z; if (dx > R || dx < -R || dz > R || dz < -R) continue;
      for (let l = 0; l < this.L; l++) { const v = this.side(l), ax = dx + this.nx[i] * v, az = dz + this.nz[i] * v; if (Math.abs(ax * c - az * s) < hx + room && Math.abs(ax * s + az * c) < hz + room) this.shut[i * this.L + l] = 1; }
    }
  }
  /** Work out how far you get from every cell. Call after the last block(). */
  open() {
    const { n, L, shut } = this;
    const run = (to, from, end, d) => { for (let i = from; i !== end; i += d) for (let l = 0; l < L; l++) { const c = i * L + l; if (shut[c]) { to[c] = 0; continue; } const j = i - d; let b = 0; if (j >= 0 && j < n) for (let k = Math.max(0, l - 1); k <= Math.min(L - 1, l + 1); k++) b = Math.max(b, to[j * L + k]); to[c] = Math.min(255, b + 1); } };
    run(this.on, n - 1, -1, -1); run(this.off, 0, n, 1); return this;
  }
  /** May somebody walk here for a while? */
  good(i, l, least = 14) { const c = i * this.L + l; return !this.shut[c] && this.on[c] + this.off[c] >= least; }
}

/** Whatever a district asks for: close every cell on a road (or within a hand of its kerb) at that height. */
export function keepOff(w, city, gap = 0.3) {
  for (let i = 0; i < w.n; i += 4) {
    const x = w.ox + w.x[i], z = w.oz + w.z[i], y = w.y[i], L = w.L; let near = false; city.around(x, z, w.width / 2 + 36, (r, s, d) => { if (r.Y[s] - y < 4 && Math.abs(d) < r.wallAt(s, d > 0 ? 1 : -1) + w.width / 2 + 3) near = true; }); if (!near) continue;
    for (let k = i; k < Math.min(w.n, i + 4); k++) for (let l = 0; l < L; l++) {
      const v = w.side(l), a = w.ox + w.x[k] + w.nx[k] * v, b = w.oz + w.z[k] + w.nz[k] * v;
      city.around(a, b, 34, (r, s, d) => { const X = r.xs[s], Z = r.zs[s], along = Math.sqrt(Math.max(0, (a - X) * (a - X) + (b - Z) * (b - Z) - d * d)); if (along < 5 && r.Y[s] - w.y[k] < 4 && Math.abs(d) < r.wallAt(s, d > 0 ? 1 : -1) + gap) w.shut[k * L + l] = 1; });
    }
  }
}

/**
 * A strip of a chunk (see chunk.js) as a Way: from `a` to `b` metres beyond the kerb and dy above the ground there (numbers, or functions
 * of s). level: a height instead of the ground's; road: true for the road's own height; cap: no higher than this. pier: may reach over water. where(s): false closes it. pass: [from, to]
 * stretches where nobody stops.
 */
export function strip(c, side, a, b, dy, { from = c.s0, to = c.s1, level = null, pass = null, clear = true, road = false, cap = 1e9, where = null, pier = false, ...o } = {}) {
  const at = (q, s) => (typeof q === 'function' ? q(s) : q), n = Math.max(3, Math.round((to - from) / PACE) + 1), m = Math.max(2, Math.ceil((n - 1) / 4) + 1), P = new Array(n * 3), K = [], p = {}, width = at(b, from) - at(a, from);
  for (let k = 0; k < m; k++) { const s = from + ((to - from) * k) / (m - 1); const mid = (at(a, s) + at(b, s)) / 2; if (road) c.at(s, side * (c.road.wallAt(s, side) + mid), 0, p); else c.spot(s, side, mid, p); K.push(p.x, (level ?? Math.min(cap, p.y)) + at(dy, s), p.z); }
  for (let i = 0; i < n; i++) { const u = (i / (n - 1)) * (m - 1), k = Math.min(m - 2, Math.floor(u)), t = u - k; for (let j = 0; j < 3; j++) { const q = (e) => K[Math.max(0, Math.min(m - 1, e)) * 3 + j], g0 = (q(k + 1) - q(k - 1)) / 2, g1 = (q(k + 2) - q(k)) / 2, t2 = t * t, t3 = t2 * t; P[i * 3 + j] = q(k) * (2 * t3 - 3 * t2 + 1) + g0 * (t3 - 2 * t2 + t) + q(k + 1) * (3 * t2 - 2 * t3) + g1 * (t3 - t2); } }
  const w = new Way(P, width, { ...o, flip: side < 0 }); w.at = [from, to, side]; w.key = o.key ?? 0;
  if (clear) for (let s = from + 4; s < to; s += 8) { // where another road takes the ground, or this one stands on pillars, nobody walks
    const mid = (at(a, s) + at(b, s)) / 2; if ((!where || where(s)) && !c.road.isDeck(s) && (pier ? c.road.city.clear(c.spot(s, side, mid, p).x, p.z, width / 2 + 0.6, { high: 6.7 }) : c.free(s, side, mid, Math.min(width / 2 + 0.6, mid * 0.8), 2))) continue;
    const i0 = Math.max(0, Math.floor(((s - 5 - from) / (to - from)) * (n - 1))), i1 = Math.min(n - 1, Math.ceil(((s + 5 - from) / (to - from)) * (n - 1))); for (let i = i0; i <= i1; i++) w.shut.fill(1, i * w.L, (i + 1) * w.L);
  }
  keepOff(w, c.road.city);
  if (pass) for (const [x, y] of pass) for (let i = 0; i < n; i++) { const s = from + ((to - from) * i) / (n - 1); if (s > x && s < y) w.pass[i] = 1; }
  return w;
}

// ---------------- what people look like ----------------
export const SKIN = [0xe9b79f, 0xd9a083, 0xc99273, 0xb07a58, 0x8d5c41, 0x78503a, 0x62412f];
const HAIR = [0x1a1210, 0x2a1a10, 0x3b2416, 0x5a3820, 0x7a5030, 0xa8804a, 0xd0a868, 0x8a3e1c, 0xa39e96], DARK = [0x120e0d, 0x1a1412, 0x241812];
const SHIRT = [0xf4f1ea, 0xe8e2d2, 0x2b2f38, 0x3d6b9e, 0x7fb8d8, 0xe8a23c, 0xd9574a, 0x3f8f7c, 0xf0c8d2, 0xe5538a, 0x5a4a8a, 0xf2e07a, 0x8fc6a4, 0x9a3b34, 0xb9c4cc, 0x6f7f4a, 0xf08f6a, 0x25506b];
const LEGS = [0x3a4252, 0x55606e, 0xb7a486, 0x8b7a5c, 0x2a2c31, 0xe9e2d2, 0x4d5a3e, 0x6b7f9a, 0x7a4a3a], TIGHT = [0x1f222a, 0x232a3a, 0x3a2438, 0x1f4048, 0x4a4e58], DENIM = [0x587796, 0x3f5878, 0x7c97b4, 0x2f3d52, 0xe6e2d8], SUIT = [0xe9dfc9, 0xcfd6dc, 0x3a4252, 0x8c9aa8, 0xd8c0a0, 0x55504a], COAT = [0xc58f55, 0x8a5c36, 0x3a2f2a, 0xe6d8c0, 0x9a938a, 0xb0743c];
/** The bodies: style (see STYLES), their own size, and what the simple far figure shows: 1 sleeves, 2 long ones, 4 thighs and 8 shins covered, 16 a skirt, 32 bare chest, 64 a suit. */
export const BODY = {
  a: { style: 0, k: 1.0286, far: 5, legs: LEGS }, b: { style: 1, k: 0.9657, far: 16, legs: LEGS }, c: { style: 0, k: 1.0457, far: 79, legs: SUIT }, d: { style: 1, k: 0.9486, far: 5, legs: DENIM }, e: { style: 0, k: 1.0229, far: 36, legs: LEGS },
  f: { style: 1, k: 0.9714, far: 12, legs: TIGHT }, g: { style: 2, k: 0.9829, far: 13, legs: LEGS, grey: 1 }, h: { style: 1, k: 0.9829, far: 12, legs: [0xf0ece2, 0x2a2c31, 0x8b7a5c, 0x3a4252, 0xd8c8b0] }, k: { style: 0, k: 0.9943, far: 5, legs: LEGS }, l: { style: 1, k: 0.9371, far: 13, legs: DENIM, grey: 1 },
};
export const BODIES = Object.keys(BODY);
export const PROP = { phone: 1, cup: 2, bag: 4, broom: 8, board: 16, surf: 32, ball: 64, pack: 128 };

/** Deals from a list so that the same card does not come twice in a row, nor soon again. */
class Bag {
  constructor(list, r) { this.list = list; this.r = r; this.left = []; }
  take() { if (!this.left.length) { this.left = this.list.slice(); for (let i = this.left.length - 1; i > 0; i--) { const j = (this.r() * (i + 1)) | 0, t = this.left[i]; this.left[i] = this.left[j]; this.left[j] = t; } } const v = this.left.pop(); if (v === this.was && this.left.length) { this.left.unshift(v); this.was = this.left.pop(); return this.was; } return (this.was = v); }
}
const WALKERS = { pave: 'aaabbbccdddhhgkl', prom: 'aabbddffegllkh', sand: 'eeeaabbdf', calm: 'lladgbk', night: 'aabbbccddhhkkf' };

export class Casting {
  constructor(seed) { this.r = rng(seed >>> 0); this.shirts = new Bag(SHIRT, this.r); this.bodies = {}; this.skins = new Bag(SKIN, this.r); }
  pick(list) { return list[Math.min(list.length - 1, (this.r() * list.length) | 0)]; }
  /** One person. body: a letter, or a kind of place to choose for. */
  person(body, tint = null) {
    const { r } = this; if (body.length > 1) body = (this.bodies[body] ||= new Bag([...WALKERS[body]], r)).take();
    const B = BODY[body], skin = this.skins.take(), at = SKIN.indexOf(skin), old = B.grey && r() < 0.8;
    return { body, style: B.style, k: B.k * (0.945 + r() * 0.12), girth: 0.93 + r() * 0.17, head: 0.97 + r() * 0.05, skin, hair: old ? 0xbdb9b1 : at > 2 ? (r() < 0.88 ? this.pick(DARK) : this.pick(HAIR)) : this.pick(HAIR), shirt: tint ?? this.shirts.take(), legs: this.pick(B.legs), far: B.far, props: 0, seed: (r() * 4294967296) >>> 0 };
  }
  dog() { return { coat: this.pick(COAT), k: 0.72 + this.r() * 0.36, lead: this.pick([0xc8352b, 0x2f6fb0, 0x2b2d33, 0xe8a23c]), side: this.r() < 0.5 ? -1 : 1 }; }
}

/** How somebody on the move goes: clip, metres a second, things carried. Somebody small takes small steps, so size counts too. */
export function gaitFor(who, kind, r) {
  const { body } = who, x = r(); let clip = 'walk';
  if (body === 'f') clip = kind === 'pave' && x < 0.35 ? 'brisk' : 'jog'; else if (body === 'k') clip = x < 0.5 ? 'stroll' : 'walk'; else if (body === 'e') clip = x < 0.55 ? 'board' : 'stroll'; else if (body === 'g') clip = x < 0.8 ? 'stroll' : 'carry';
  else if (body === 'c') clip = x < 0.34 ? 'brisk' : x < 0.55 ? 'ring' : 'walk'; else clip = x < 0.30 ? 'stroll' : x < 0.58 ? 'walk' : x < 0.68 ? 'brisk' : x < 0.80 ? 'carry' : x < 0.90 ? 'scroll' : 'ring';
  dress(who, clip, r); who.v = CLIPS[clip].v * Math.sqrt(who.k) * (0.91 + r() * 0.2) * (who.style === 2 ? 0.86 : 1); return who;
}
/** Give somebody the clip and what belongs to it. */
export function dress(who, clip, r) { who.clip = clip; who.props = clip === 'scroll' || clip === 'ring' ? PROP.phone : clip === 'carry' ? PROP.bag : clip === 'board' ? PROP.surf : 0; if (!who.props && who.body !== 'f' && who.body !== 'e' && r() < 0.16) who.props = PROP.pack; }

/** How full the streets are, by kind of place: by day, at dusk, at night. */
const HOURS = { pave: [0.80, 1.08, 1.0], prom: [0.95, 1.1, 0.62], sand: [1.0, 0.8, 0.18], calm: [1.0, 1.0, 0.35], club: [0, 0.75, 1.1], work: [1.1, 0.5, 0] };
export const PEAK = 1.1;
/** day, dusk and night as shares (light.uHour). */
export const fullness = (kind, day, dusk, night) => { const h = HOURS[kind] || HOURS.pave, t = Math.max(1e-6, day + dusk + night); return (h[0] * day + h[1] * dusk + h[2] * night) / t; };

/**
 * Everybody on the move along a way, for its fullest hour. Each has a rank from 0 to 1: at any hour those with a rank below
 * fullness / PEAK are out. The same seed gives the same people. A group is one entry with `mates`.
 */
export function walkers(way, seed, share = 1) {
  const cast = new Casting(seed), { r } = cast, out = [], many = Math.round(((way.n - 1) * PACE * way.busy * share * PEAK) / 100), ride = way.kind === 'prom';
  let made = 0;
  for (let tries = 0; made < many && tries < many * 6; tries++) {
    const i = 1 + ((r() * (way.n - 2)) | 0), l = (r() * way.L) | 0; if (!way.good(i, l) || way.pass[i]) continue;
    if (out.some((q) => q.way === way && Math.abs(q.i - i) < 2 && Math.abs(q.l - l) < 3)) continue;
    const x = r(), e = { way, i, l, dir: r() < 0.5 ? 1 : -1, rank: r(), type: 'walk', mates: null };
    if (ride && x < 0.10) { e.who = cast.person('k'); e.type = 'skate'; e.who.clip = 'skate'; e.who.props = PROP.board; e.who.v = 3.1 + r() * 1.3; }
    else if (ride && x < 0.24) { e.who = cast.person(cast.pick('abdcf')); e.type = 'ride'; e.who.clip = 'ride'; e.who.v = 3.7 + r() * 1.4; e.who.bike = cast.pick([0x7fc4c0, 0xe5538a, 0xf4c84a, 0xf4f1ea, 0xd9574a, 0x8fc6a4]); }
    else if (ride && x < 0.36) { e.who = cast.person(r() < 0.6 ? 'f' : cast.pick('aek')); e.type = 'jog'; dress(e.who, 'jog', r); e.who.props = 0; e.who.v = CLIPS.jog.v * (0.88 + r() * 0.24); }
    else {
      e.who = gaitFor(cast.person(way.kind), way.kind, r); const y = r();
      if (e.who.body === 'l' && y < 0.7 || way.kind === 'calm' && y < 0.3) { e.type = 'dog'; dress(e.who, 'leadon', r); e.who.props = 0; e.who.v = 0.95 + r() * 0.35; e.who.dog = cast.dog(); }
      else if (e.who.clip === 'jog') e.type = 'jog';
      else if (e.who.clip !== 'ring' && e.who.clip !== 'scroll' && e.who.clip !== 'board' && y < 0.42 && way.L > 4) { // out together
        e.mates = []; const n = y < 0.33 ? 1 : 2; if (e.who.clip === 'brisk') dress(e.who, 'walk', r), (e.who.v = 1.3);
        for (let j = 0; j < n; j++) { const m = cast.person(way.kind === 'prom' ? 'pave' : way.kind); if (m.body === 'f') m.body = 'd', (m.k = BODY.d.k), (m.far = BODY.d.far), (m.legs = 0x587796); dress(m, m.body === 'e' ? 'stroll' : r() < 0.2 ? 'carry' : r() < 0.6 ? 'walk' : 'stroll', r); m.v = e.who.v; e.mates.push(m); }
      }
    }
    out.push(e); made += 1 + (e.mates ? e.mates.length : 0);
  }
  return out.sort((a, b) => a.rank - b.rank);
}

/**
 * Company for a stretch of pavement: people on its benches and at its bus stops, dancers outside when the evening comes, somebody
 * with a broom by day. props: [name, x, y, z, turn, ...] by sevens; taken(x, z): is somebody there already. Closes the cells they stand on.
 */
export function company(ways, props, seed, taken) {
  const r = rng(seed >>> 0), out = [], pick = (l) => l[(r() * l.length) | 0], put = (x, y, z, ry, name, clip, kind, rank) => { out.push({ still: { name, x, y, z, ry }, clip, kind, rank }); };
  for (let i = 0; i < props.length; i += 7) {
    const name = String(props[i]), x = props[i + 1], y = props[i + 2], z = props[i + 3], ry = props[i + 4], c = Math.cos(ry), s = Math.sin(ry), at = (a, d) => [x + a * c + d * s, z + d * c - a * s];
    if (/(^|\/)bench$/.test(name) && !taken(x, z, 1.3)) { const n = r(); if (n > 0.5) continue; const a = (r() - 0.5) * 0.7, [X, Z] = at(n < 0.16 ? -0.42 : a, -0.04); put(X, y, Z, ry, pick(['person_g', 'person_h']), n < 0.16 ? 'gab' : null, null, r() * 0.8); if (n < 0.16) { const [U, V] = at(0.42, -0.04); put(U, y, V, ry, 'person_h', null, null, out[out.length - 1].rank); } }
    else if (/(^|\/)bus_stop$/.test(name)) for (let k = 0, n = 1 + ((r() * 3) | 0); k < n; k++) { const [X, Z] = at((k - (n - 1) / 2) * 1.15 + (r() - 0.5) * 0.4, 1.15 + r() * 0.35); if (!taken(X, Z, 0.8) && cellOf(ways, X, Z)) put(X, y, Z, ry + (r() - 0.5) * 1.6, 'person_' + pick(['a', 'b', 'c', 'd', 'd', 'k']), null, null, r() * 0.7); }
  }
  for (const w of ways) if (w.kind === 'pave' && w.busy >= 10) for (const what of ['club', 'work']) for (let t = 0; t < 14; t++) {
    const i = 6 + ((r() * (w.n - 12)) | 0), l = w.L - 3, v = w.side(l), p = {}; let ok = !w.pass[i]; for (let a = -2; a <= 2 && ok; a++) for (let q = l - 2; q <= l + 2; q++) if (w.shut[(i + a) * w.L + q]) ok = false; // room to move, away from the kerb
    if (!ok) continue; w.place(i, v, p); const x = p.x + w.ox, z = p.z + w.oz; if (taken(x, z, 2)) continue; if (what === 'work') { if (r() < 0.6) put(x, p.y, z, r() * 6.28, 'person_' + pick(['k', 'h', 'a']), 'sweep', 'work', r() * 0.8); break; }
    const pair = r() < 0.5, n = pair ? 2 : 3 + ((r() * 2) | 0), a0 = r() * 6.28, R = pair ? 0.4 : 0.85; for (let k = 0; k < n; k++) { const a = a0 + (k / n) * 6.283; put(x + Math.sin(a) * R, p.y, z + Math.cos(a) * R, a + Math.PI, 'person_' + (pair ? 'ab'[k] : pick(['a', 'b', 'd', 'k'])), pair ? 'salsa' : 'dance', 'club', 0.15 + 0.1 * k); } break;
  }
  return out;
}
/** Is (x, z) on an open cell of one of these ways? */
export function cellOf(ways, x, z) { for (const w of ways) for (let i = 0; i < w.n; i++) { const X = x - w.ox - w.x[i], Z = z - w.oz - w.z[i]; if (X * X + Z * Z > 36 || Math.abs(X * w.nz[i] - Z * w.nx[i]) > 0.6) continue; const v = X * w.nx[i] + Z * w.nz[i]; if (Math.abs(v) < w.width / 2 && !w.shut[i * w.L + w.laneAt(v)]) return true; } return false; }

/** What somebody who stands or sits is up to. near: how many are with them. */
export function pastime(name, near, r) {
  const x = r(), b = name.slice(7);
  if (b === 'g') return near ? (x < 0.5 ? 'gab' : 'sit') : 'sit';
  if (b === 'h') return x < 0.6 ? 'sip' : near ? 'gab' : 'sit';
  if (near) return x < 0.35 ? 'talk' : x < 0.6 ? 'chat' : x < 0.85 ? 'listen' : 'nod';
  if (b === 'd') return x < 0.45 ? 'text' : x < 0.75 ? 'call' : 'photo';
  return x < 0.24 ? 'idle' : x < 0.42 ? 'look' : x < 0.56 ? 'hip' : x < 0.76 ? 'text' : x < 0.88 ? 'photo' : 'call';
}
