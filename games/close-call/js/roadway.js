// The road itself, one 160 m chunk at a time: surface, paint, kerbs, barriers, bridges, verges, signs and street lamps.
// Every road lays its own full length. Where two part or meet, the loop also fills the gore between their facing lane lines,
// metre for metre along both, so there is no seam to drive over and no wall until the nose.
import { groundMaterial } from './ground.js';
import * as THREE from 'three';
import { LANE_W, SHOULDER } from './city.js';
import { coastAt, groundAt } from './land.js';
import { shade, tintOf } from './terrain.js';
import { vergeAt } from './chunk.js';
import { clamp, hash, lerp, rng, smooth } from './util.js';
import { Signs } from './signs.js';
import { light } from './shade.js';

const PAD = 3, STEP = 4;
export const LAMP_GAP = 26;
const DARK = new Set(['glades', 'farms', 'overseas']); // no street lamps out here

// ---------------------------------------------------------------- what each district's road is made of

// layers of the surface texture; each covers 7.5 m (two lanes) across and 15 m along
export const PALE = 0, CITY = 1, SLAB = 2, BAY = 3, OLD = 4, BRICK = 5, EDGE = 6, WALK = 7, CAST = 8, PANEL = 9, PLAIN = 10;
const RUMBLE = 0, RUMBLE_PALE = 1, GUTTER = 2, RAGGED = 3; // strips of the EDGE layer: what lies between the outer line and the kerb

const PINK = [0.93, 0.72, 0.70], GREY = [0.80, 0.78, 0.77], CREAM = [0.95, 0.87, 0.76];
// lane / edge: surface of the lanes and of the shoulder. side: what stands beside it on land. rail: the same on a bridge.
// walk: pavement colour. neon: how much of the street's neon the road mirrors after dark. gap: metres between crosswalks.
const LOOK = {
  ocean: { lane: PALE, tone: [1, 0.96, 0.92], edge: BRICK, side: 'kerb', walk: PINK, neon: 1, gap: 220, brick: true, bays: true },
  belle: { lane: BAY, tone: [0.97, 0.96, 0.96], edge: GUTTER, side: 'kerb', walk: CREAM, neon: 0.7, gap: 300 },
  marina: { lane: BAY, tone: [0.95, 0.96, 0.96], edge: GUTTER, side: 'kerb', walk: GREY, neon: 0.45, gap: 380 },
  resort: { lane: PALE, tone: [0.90, 0.90, 0.92], edge: GUTTER, side: 'kerb', walk: CREAM, neon: 0.65, gap: 320 },
  downtown: { lane: CITY, tone: [0.98, 0.98, 0.98], edge: GUTTER, side: 'kerb', walk: GREY, neon: 0.8, gap: 240, bus: true },
  arts: { lane: CITY, tone: [1, 0.98, 0.98], edge: GUTTER, side: 'kerb', walk: GREY, neon: 0.8, gap: 280 },
  wynwood: { lane: CITY, tone: [0.93, 0.92, 0.92], edge: GUTTER, side: 'kerb', walk: PINK, neon: 1, gap: 240, brick: true },
  express: { lane: SLAB, tone: [1, 1, 1], edge: RUMBLE_PALE, side: 'jersey', rail: 'jersey', neon: 0.22 },
  brickell: { lane: CITY, tone: [1.03, 1.02, 1.01], edge: GUTTER, side: 'kerb', walk: GREY, neon: 0.75, gap: 260, bus: true },
  havana: { lane: CITY, tone: [1.05, 1, 0.95], edge: GUTTER, side: 'kerb', walk: CREAM, neon: 0.8, gap: 260, brick: true },
  airport: { lane: SLAB, tone: [0.94, 0.94, 0.94], edge: RUMBLE_PALE, side: 'beam', neon: 0.12 },
  suburb: { lane: BAY, tone: [1, 0.99, 0.96], edge: GUTTER, side: 'kerb', walk: GREY, neon: 0.1, gap: 420 },
  glades: { lane: OLD, tone: [0.98, 0.96, 0.91], edge: RAGGED, side: 'cable', rail: 'open', neon: 0, worn: 0.45 },
  farms: { lane: OLD, tone: [1.04, 0.99, 0.90], edge: RAGGED, side: 'cable', rail: 'open', neon: 0, worn: 0.35 },
  keywest: { lane: BAY, tone: [1.04, 1.01, 0.97], edge: GUTTER, side: 'kerb', walk: PINK, neon: 0.7, gap: 280, brick: true },
  keys: { lane: BAY, tone: [1.03, 1.01, 0.97], edge: RUMBLE, side: 'beam', rail: 'open', neon: 0.05 },
  overseas: { lane: SLAB, tone: [1, 0.98, 0.94], edge: RUMBLE_PALE, side: 'beam', rail: 'open', neon: 0 },
  causeway: { lane: BAY, tone: [1, 0.99, 0.98], edge: RUMBLE, side: 'beam', rail: 'rails', neon: 0.12, led: true },
  islands: { lane: PALE, tone: [0.93, 0.91, 0.90], edge: RUMBLE_PALE, side: 'beam', rail: 'deco', neon: 0.25 },
  port: { lane: SLAB, tone: [0.88, 0.87, 0.88], edge: RUMBLE_PALE, side: 'jersey', rail: 'jersey', neon: 0.1 },
  interchange: { lane: SLAB, tone: [0.98, 0.98, 1], edge: RUMBLE_PALE, side: 'beam', rail: 'jersey', neon: 0.12, led: true },
  // Fort Lauderdale, and the two ways there
  ftbeach: { lane: PALE, tone: [1, 0.97, 0.94], edge: BRICK, side: 'kerb', walk: CREAM, neon: 0.8, gap: 240, brick: true, bays: true },
  isles: { lane: BAY, tone: [1, 0.99, 0.97], edge: GUTTER, side: 'kerb', walk: CREAM, rail: 'deco', neon: 0.3, gap: 360 },
  olas: { lane: BAY, tone: [1.02, 0.98, 0.94], edge: BRICK, side: 'kerb', walk: PINK, neon: 0.7, gap: 200, brick: true, bays: true },
  riverwalk: { lane: CITY, tone: [1, 1, 1.02], edge: GUTTER, side: 'kerb', walk: GREY, neon: 0.75, gap: 240, bus: true },
  broward: { lane: SLAB, tone: [1, 1, 1], edge: RUMBLE_PALE, side: 'jersey', rail: 'jersey', neon: 0.2 },
  ftport: { lane: SLAB, tone: [0.92, 0.92, 0.93], edge: RUMBLE_PALE, side: 'beam', rail: 'rails', neon: 0.12 },
  i95: { lane: SLAB, tone: [0.98, 0.98, 0.99], edge: RUMBLE_PALE, side: 'jersey', rail: 'jersey', neon: 0.12 },
  a1a: { lane: BAY, tone: [1, 0.98, 0.95], edge: GUTTER, side: 'kerb', walk: CREAM, rail: 'open', neon: 0.5, gap: 340 },
  inlet: { lane: SLAB, tone: [1, 0.99, 0.96], edge: RUMBLE_PALE, side: 'beam', rail: 'rails', neon: 0.1, led: true },
};
const lookAt = (road, s) => LOOK[road.districtAt(s).kit] || LOOK.keys;
const boxGirder = new Set(['downtown', 'dolphin', 'flagler', 'fisher', 'macarthur', 'overseas', 'lauderdale', 'i95n', 'a1an']); // the rest stand on rows of piles

const WHITE = [0.84, 0.83, 0.80], YELLOW = [0.95, 0.60, 0.09], BLACK = [0.045, 0.045, 0.05], STONE = [0.92, 0.90, 0.88], STEEL = [0.60, 0.62, 0.65], DARKSTEEL = [0.30, 0.33, 0.37];
const TIMBER = [0.42, 0.32, 0.23], DECO = [0.98, 0.93, 0.88], AMBER = [1, 0.55, 0.08], CYAN = [0.03, 0.62, 0.80], ROSE = [0.95, 0.09, 0.42];

/** Which side of the road lamp k stands on (-1, 1), or 0 where there is none. */
export function lampAt(road, k) {
  const s = k * LAMP_GAP, x = road.station(s), T = road.plan.lamps || (road.plan.lamps = new Map()), key = Math.round(x) * 2 + (k & 1);
  let side = T.get(key);
  if (side === undefined) T.set(key, (side = lamp(road, s, x, k % 2 === 0 ? -1 : 1)));
  return side;
}
function lamp(road, s, x, side) {
  if (!road.loop && (s < 0 || s > road.len || (side < 0 && (x < road.exitJ.rampNose + 4 || x > road.len - road.mergeJ.rampNose - 4)))) return 0;
  if (road.loop && side > 0 && road.openAt(s)) return 0; // the link lights that side
  if (DARK.has(road.districtAt(s).kit) || road.roomAt(s, side) < 1.2) return 0;
  const p = road.toWorld(s, side * (road.wallAt(s, side) - 1), {});
  return road.city.clear(p.x, p.z, 3, { skip: road, low: p.y + 4 }) ? side : 0; // not under a flyover
}

/** The split or merge a loop station is beside, before the two roads part for good: { j, u } or null. */
function fork(road, s) {
  if (!road.loop) return null;
  const x = road.station(s);
  for (const j of road.junctions) { const u = road.near(x - j.at) * (j.kind === 'exit' ? 1 : -1); if (u > 0 && u < j.nose) return { j, u }; }
  return null;
}
/** The narrow ground between two roads just after they part: { j, u } or null. The loop fills it. */
const WEDGE = 64;
function wedge(road, s) {
  if (!road.loop) return null;
  const x = road.station(s);
  for (const j of road.junctions) { const u = road.near(x - j.at) * (j.kind === 'exit' ? 1 : -1); if (u > j.nose && u < j.nose + WEDGE) return { j, u }; }
  return null;
}
const inWedge = (road, s) => !road.loop && ((s < road.exitJ.rampNose + WEDGE && s > road.exitJ.rampNose) || (s > road.len - road.mergeJ.rampNose - WEDGE && s < road.len - road.mergeJ.rampNose));

/** Is lane 0 a bus lane here? A few blocks of some avenues. */
const busAt = (road, s) => { const x = road.station(s) % 240; return x > 20 && x < 212 && hash(77, road.index, Math.floor(road.station(s) / 240)) < 0.5 && road.plain(s - 8, s + 12); };
/** Stations with a crosswalk: city streets only, well clear of junctions and speed traps. */
export function crossings(road) {
  if (road.crossings) return road.crossings;
  const out = [];
  if (road.loop) for (let s = 120; s < road.len - 40;) {
    const T = lookAt(road, s), traps = road.trapsIn(s - 60, s + 60);
    if (!T.gap) { s += 40; continue; }
    if (traps.length || !road.plain(s - 16, s + 24) || T !== lookAt(road, s + 8)) { s += 8; continue; }
    out.push(s); s += Math.round((T.gap * (0.85 + 0.4 * hash(31, road.index, s))) / 8) * 8;
  }
  return (road.crossings = out);
}

// ---------------------------------------------------------------- one mesh in the making

/** Growing buffers for a mesh. They are kept from chunk to chunk; mesh() copies out what was used. */
class Slab {
  constructor(n = 4096) { this.cap = 0; this.icap = 0; this.n = this.k = 0; this.grow(n); }
  grow(n) {
    const old = this; if (n <= this.cap) return;
    const copy = (A, a, w) => { const b = new A(n * w); if (a) b.set(a); return b; };
    this.pos = copy(Float32Array, old.pos, 3); this.nor = copy(Int8Array, old.nor, 4); this.col = copy(Uint8Array, old.col, 4); this.tex = copy(Float32Array, old.tex, 3); this.road = copy(Float32Array, old.road, 3);
    const i = new Uint32Array(n * 2); if (this.idx) i.set(this.idx); this.idx = i; this.cap = n;
  }
  /** c: linear colour, a: shine. u, v, w: texture place and layer. d, o, h: metres right of the middle, neon, heading. */
  v(x, y, z, nx, ny, nz, c, a, u, v, w, d = 0, o = 0, h = 0) {
    if (this.n >= this.cap) this.grow(this.cap * 2);
    const n = this.n++, i = n * 3, j = n * 4, { pos, nor, col, tex, road } = this;
    pos[i] = x; pos[i + 1] = y; pos[i + 2] = z; nor[j] = nx * 127; nor[j + 1] = ny * 127; nor[j + 2] = nz * 127;
    col[j] = Math.min(255, c[0] * 255); col[j + 1] = Math.min(255, c[1] * 255); col[j + 2] = Math.min(255, c[2] * 255); col[j + 3] = a * 255;
    tex[i] = u; tex[i + 1] = v; tex[i + 2] = w; road[i] = d; road[i + 1] = o; road[i + 2] = h;
    return n;
  }
  tri(a, b, c) { if (this.k + 3 > this.idx.length) { const i = new Uint32Array(this.idx.length * 2); i.set(this.idx); this.idx = i; } this.idx[this.k++] = a; this.idx[this.k++] = b; this.idx[this.k++] = c; }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  /** A flat four-cornered face looking along n, whichever way round its corners are given. */
  face(a, b, c, d, n, col, shine = 0, layer = PLAIN, u0 = 0, v0 = 0, u1 = 0.2, v1 = 0.2) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    const out = (uy * wz - uz * wy) * n[0] + (uz * wx - ux * wz) * n[1] + (ux * wy - uy * wx) * n[2] > 0;
    const p = this.v(a[0], a[1], a[2], n[0], n[1], n[2], col, shine, u0, v0, layer), q = this.v(b[0], b[1], b[2], n[0], n[1], n[2], col, shine, u1, v0, layer);
    const r = this.v(c[0], c[1], c[2], n[0], n[1], n[2], col, shine, u1, v1, layer), t = this.v(d[0], d[1], d[2], n[0], n[1], n[2], col, shine, u0, v1, layer);
    if (out) this.quad(p, q, r, t); else this.quad(p, t, r, q);
  }
  clear() { this.n = this.k = 0; }
  mesh(mat, shadow) {
    const g = new THREE.BufferGeometry(), n = this.n, at = (name, a, w, norm = false) => g.setAttribute(name, new THREE.BufferAttribute(a.slice(0, n * w), w, norm));
    at('position', this.pos, 3); at('normal', this.nor, 4, true); at('color', this.col, 4, true); at('tex', this.tex, 3); at('road', this.road, 3);
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? this.idx.slice(0, this.k) : new Uint16Array(this.idx.subarray(0, this.k)), 1));
    const m = new THREE.Mesh(g, mat); m.receiveShadow = shadow;
    return m;
  }
}

/** Upright cross and length vectors at a station: the axes everything that stands on the road is built along. */
export function frameAt(c, s) {
  const p = c.road.center(s, {}), sn = Math.sin(p.h), cs = Math.cos(p.h);
  return { s, x: p.x - c.base.x, y: p.y, z: p.z - c.base.z, h: p.h, rx: -cs, rz: sn, fx: sn, fz: cs };
}
/** Point d metres right, a metres on and y up from a frame. */
export const pt = (f, d, a, y) => [f.x + f.rx * d + f.fx * a, f.y + y, f.z + f.rz * d + f.fz * a];
/** A box at (d, a) of a frame from y0 to y1, w wide across the road and l long. top: how much of its size is left at the top. */
export function box(G, f, d, a, y0, y1, w, l, col, layer = PLAIN, shine = 0, top = 1, under = false) {
  const W = w / 2, L = l / 2, P = (i, j, k, y) => pt(f, d + i * W * k, a + j * L * k, y), h = (y1 - y0) / 7.5;
  for (const [i, j, i2, j2, nd, na, u] of [[-1, -1, 1, -1, 0, -1, w], [1, 1, -1, 1, 0, 1, w], [1, -1, 1, 1, 1, 0, l], [-1, 1, -1, -1, -1, 0, l]])
    G.face(P(i, j, 1, y0), P(i2, j2, 1, y0), P(i2, j2, top, y1), P(i, j, top, y1), [f.rx * nd + f.fx * na, 0, f.rz * nd + f.fz * na], col, shine, layer, 0, 0, u / 7.5, h);
  G.face(P(-1, -1, top, y1), P(1, -1, top, y1), P(1, 1, top, y1), P(-1, 1, top, y1), [0, 1, 0], col, shine, layer, 0, 0, w / 7.5, l / 15);
  if (under) G.face(P(-1, -1, 1, y0), P(1, -1, 1, y0), P(1, 1, 1, y0), P(-1, 1, 1, y0), [0, -1, 0], col, shine, layer, 0, 0, w / 7.5, l / 15);
}
/** A square bar from p to q, t thick. */
export function bar(G, p, q, t, col, shine = 0.4) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1, e = d.map((v) => v / l);
  let a = Math.abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const cross = (u, v) => { const r = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = Math.hypot(...r); return r.map((k) => k / m); };
  const b = cross(e, a); a = cross(b, e);
  const at = (o, i, j) => [0, 1, 2].map((k) => o[k] + (a[k] * i + b[k] * j) * t * 0.5);
  for (const [n, i, j, i2, j2] of [[a, 1, -1, 1, 1], [b, 1, 1, -1, 1], [a.map((v) => -v), -1, 1, -1, -1], [b.map((v) => -v), -1, -1, 1, -1]]) G.face(at(p, i, j), at(p, i2, j2), at(q, i2, j2), at(q, i, j), n, col, shine);
}

// ---------------------------------------------------------------- the road

export class Roadway {
  constructor(world) {
    this.w = world;
    const { skyMat, hi } = world, u = (this.uniforms = { uTex: { value: surfaces(hi ? 512 : 256, world.aniso) }, uGrain: { value: world.grain }, uWet: light.uWet, uNight: skyMat.uniforms.uNight, uSunDir: skyMat.uniforms.uSunDir });
    // one material for everything solid: the texture array holds every kind of asphalt and concrete
    this.mat = patchRoad(hi ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }) : new THREE.MeshLambertMaterial({ vertexColors: true }), u, hi);
    this.matPaint = patchPaint(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), u);
    this.matVerge = groundMaterial(world);
    this.G = new Slab(16384); this.P = new Slab(8192); this.V = { pos: [], nor: [], col: [], idx: [] };
    this.signs = new Signs(this);
    this.setWet(world.wet || 0, world.envCache[world.mapId]);
  }

  /** Rain, 0..1: every surface goes dark and glossy. env: the reflection map (Medium and above). */
  setWet(k, env = this.env) {
    this.wet = k; this.env = env; this.uniforms.uWet.value = k;
    if (!this.w.hi) return;
    this.mat.envMapIntensity = 0.30 + k * 0.62;
    if (this.mat.envMap !== (env || null)) { this.mat.envMap = env || null; this.mat.needsUpdate = true; }
  }

  /** Lay chunk c. */
  fill(c) {
    if ((this.w.wet || 0) !== this.wet) this.setWet(this.w.wet, this.w.envCache[this.w.mapId]);
    const { G, P, V } = this, shadow = this.w.dirLight.castShadow;
    G.clear(); P.clear(); V.pos.length = V.nor.length = V.col.length = V.idx.length = 0;
    this.c = c; this.road = c.road;
    this.survey(c);
    this.surface(); this.lines(); this.marks();
    this.edges(-1); this.edges(1);
    this.decks(); this.land();
    this.signs.begin(c, G, P); this.nose(); this.signs.fill();
    c.meshes.push(G.mesh(this.mat, shadow), P.mesh(this.matPaint, shadow));
    if (V.idx.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(V.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(V.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(V.col, 3)); g.setIndex(V.idx);
      const m = new THREE.Mesh(g, this.matVerge); m.receiveShadow = shadow; c.meshes.push(m);
    }
  }

  /** Read the road once: a row every 4 m, and one wherever the outline jumps. */
  survey(c) {
    const { road } = c, at = new Set();
    for (let s = c.s0; s < c.s1; s += STEP) at.add(s);
    at.add(c.s1);
    const cut = (s) => { for (const x of road.loop ? [s, s - road.len, s + road.len] : [s]) if (x > c.s0 && x < c.s1) at.add(x); };
    if (road.loop) for (const j of road.junctions) { cut(j.at); if (j.kind === 'exit') { cut(j.at + j.nose); cut(j.at + j.nose + PAD); } else cut(j.at - j.nose); }
    else { cut(road.exitJ.rampNose); cut(road.exitJ.rampNose + PAD); cut(road.len - road.mergeJ.rampNose); }
    const S = [...at].sort((p, q) => p - q), R = (this.rows = []), B = (this.bays = []);
    for (const s of S) {
      const f = frameAt(c, s), g = road.grade(Math.min(s, road.len - 1)), l = Math.hypot(1, g);
      f.nx = (-f.fx * g) / l; f.ny = 1 / l; f.nz = (-f.fz * g) / l; f.g = g;
      f.deck = 0; for (const e of [2, 6, 10, 14]) if (road.isDeck(s + e) || road.isDeck(s - e)) { f.deck = 1 - (e - 2) / 14; break; }
      f.neon = (lookAt(road, s - 30).neon + lookAt(road, s + 30).neon) / 2;
      R.push(f);
    }
    const traps = road.loop ? crossings(road) : [];
    for (let i = 0; i + 1 < R.length; i++) {
      const p = R[i], q = R[i + 1], m = (p.s + q.s) / 2, e = 1e-3, f = fork(road, m), T = lookAt(road, m), deck = road.isDeck(m);
      const b = { i, p, q, m, T, deck, f, w: f ? null : wedge(road, m), L: road.L, WL: [0, 0], E: [0, 0], WR: [0, 0], n: [0, 0], cross: traps.find((s) => m > s && m < s + 4) !== undefined };
      [p.s + e, q.s - e].forEach((s, k) => { // read the outline just inside the bay
        b.n[k] = road.countAt(s); b.E[k] = f ? road.lanes * LANE_W - road.L : road.edgeAt(s, 1); b.WR[k] = b.E[k] + SHOULDER; b.WL[k] = road.L + SHOULDER;
      });
      b.openL = !road.loop && (m < road.exitJ.rampNose || m > road.len - road.mergeJ.rampNose); // no wall on the left: the loop is there
      b.mid = [(b.E[0] - b.L) / 2, (b.E[1] - b.L) / 2];
      if (f) { b.link = [this.across(f.j, p.s), this.across(f.j, q.s)]; }
      B.push(b);
    }
  }

  /** The link's left line beside loop station s: { x, y, z, rx, rz } relative to the chunk. */
  across(j, s, out = 0) {
    const u = this.road.near(this.road.station(s) - j.at), { ramp } = j, r = j.kind === 'exit' ? u : ramp.len + u, p = ramp.toWorld(r, -(ramp.L + out), {});
    return { x: p.x - this.c.base.x, y: p.y, z: p.z - this.c.base.z };
  }

  /** One strip of surface over a bay, from d0 to d1 at its start and e0 to e1 at its end. */
  strip(b, d0, d1, e0, e1, layer, tone, shine, u0, u1, y = 0, w0 = u0, w1 = u1) {
    const { G } = this, { p, q } = b, vp = p.s / 15, vq = q.s / 15;
    const A = G.v(p.x + p.rx * d0, p.y + y, p.z + p.rz * d0, p.nx, p.ny, p.nz, tone, shine, u0, vp, layer, d0 - b.mid[0], p.neon, p.h), B = G.v(p.x + p.rx * d1, p.y + y, p.z + p.rz * d1, p.nx, p.ny, p.nz, tone, shine, u1, vp, layer, d1 - b.mid[0], p.neon, p.h);
    const C = G.v(q.x + q.rx * e1, q.y + y, q.z + q.rz * e1, q.nx, q.ny, q.nz, tone, shine, w1, vq, layer, e1 - b.mid[1], q.neon, q.h), D = G.v(q.x + q.rx * e0, q.y + y, q.z + q.rz * e0, q.nx, q.ny, q.nz, tone, shine, w0, vq, layer, e0 - b.mid[1], q.neon, q.h);
    G.quad(A, B, C, D);
  }

  /** Lanes, shoulders and the gore. */
  surface() {
    const { road, G } = this;
    for (const b of this.bays) {
      const { T, L, E, WL, WR, deck, p, q } = b, slab = deck && (T.side === 'kerb' || T.lane === OLD), lane = slab ? SLAB : b.cross && T.brick ? BRICK : T.lane, tone = slab ? LOOK.express.tone : b.cross && T.brick ? [0.95, 0.86, 0.84] : T.tone, edge = slab ? RUMBLE_PALE : T.edge;
      const u = (d) => (d + L) / 7.5, m = 0.12;
      let from = -L;
      if (T.bus && !deck && !b.cross && busAt(road, b.m)) { // the red bus lane down the left, in blocks
        from += LANE_W; const w = 0.86 + 0.24 * hash(3, road.index, Math.round(p.s / 4));
        this.strip(b, -L, from, -L, from, lane, [2.3 * w, 0.62 * w, 0.52 * w].map((v) => v * 0.43), 0.7, 0, u(from));
      }
      this.strip(b, from, E[0], from, E[1], lane, tone, 1, u(from), u(E[0]), 0, u(from), u(E[1]));
      const side = (sg, d0, d1, e0, e1) => {
        if (edge === BRICK) this.strip(b, d0, d1, e0, e1, BRICK, [1, 0.93, 0.90], 0.8, d0 / 7.5, d1 / 7.5);
        else { const k = (edge * 1.875 + 0.02) / 7.5, k1 = (edge * 1.875 + 1.2) / 7.5; if (sg < 0) this.strip(b, d0, d1, e0, e1, EDGE, tone, 0.8, k1, k); else this.strip(b, d0, d1, e0, e1, EDGE, tone, 0.8, k, k1); }
      };
      if (!b.openL) side(-1, -WL[0] - m, -L, -WL[1] - m, -L);
      if (!b.f) side(1, E[0], WR[0] + m, E[1], WR[1] + m);
      else { // the gore, from this road's lane line across to the link's
        const [x, y] = b.link, g0 = b.f.j.gap(Math.abs(road.near(road.station(p.s) - b.f.j.at))), g1 = b.f.j.gap(Math.abs(road.near(road.station(q.s) - b.f.j.at))), t = tone.map((v) => v * 0.93), e = E[0];
        const A = G.v(p.x + p.rx * e, p.y, p.z + p.rz * e, p.nx, p.ny, p.nz, t, 1, u(e), p.s / 15, lane, e - b.mid[0], p.neon, p.h), B = G.v(x.x, x.y, x.z, p.nx, p.ny, p.nz, t, 1, u(e + g0), p.s / 15, lane, e + g0 - b.mid[0], p.neon, p.h);
        const C = G.v(y.x, y.y, y.z, q.nx, q.ny, q.nz, t, 1, u(e + g1), q.s / 15, lane, e + g1 - b.mid[1], q.neon, q.h), D = G.v(q.x + q.rx * e, q.y, q.z + q.rz * e, q.nx, q.ny, q.nz, t, 1, u(e), q.s / 15, lane, e - b.mid[1], q.neon, q.h);
        G.quad(A, B, C, D);
      }
    }
  }

  // ---------------------------------------------------------------- paint

  /** Paint between four points already in chunk space. a: 0 plain, up to 0.5 throws headlights back, above that it shines by itself after dark. */
  daub(a, b, c, d, col, glow = 0.3, n = [0, 1, 0]) { this.P.face(a, b, c, d, n, col, glow); }
  /** A stripe w wide from (s, d) to (e, f). */
  stripe(s, e, d, f, w, col, glow = 0.3, y = 0.014) {
    const A = frameAt(this.c, s), B = frameAt(this.c, e);
    this.daub(pt(A, d - w / 2, 0, y), pt(A, d + w / 2, 0, y), pt(B, f + w / 2, 0, y), pt(B, f - w / 2, 0, y), col, glow);
  }
  /** A shape drawn flat on the road at (s, d): list of quads of [x right, z ahead]. */
  stencil(s, d, quads, col, glow = 0.3) { const f = frameAt(this.c, s), g = this.road.grade(s); for (const q of quads) this.daub(...q.map(([x, z]) => pt(f, d + x, z, 0.015 + z * g)), col, glow); }

  /** The lines that run with the road. */
  lines() {
    const { road, P } = this, Y = 0.014;
    const run = (b, d, e, w, col, glow = 0.32) => {
      const { p, q } = b, h = w / 2, V = (f, x) => P.v(f.x + f.rx * x, f.y + Y, f.z + f.rz * x, f.nx, f.ny, f.nz, col, glow, 0, 0, 0);
      P.quad(V(p, d - h), V(p, d + h), V(q, e + h), V(q, e - h));
    };
    for (const b of this.bays) {
      const { T, L, E } = b, k = 1 - (T.worn || 0) * (0.5 + 0.8 * hash(5, road.index, Math.round(b.p.s / 4))), W = WHITE.map((v) => v * k), Yl = YELLOW.map((v) => v * k);
      if (b.cross) continue;
      const u = !road.loop ? Math.min(b.m, road.len - b.m) : 1e9, open = b.openL, near = road.loop ? null : b.m < road.len / 2 ? road.exitJ : road.mergeJ;
      if (!open || near.gap(u) > 0.3) run(b, -L + 0.02, -L + 0.02, open ? 0.2 : 0.15, open ? W : Yl);
      const x = road.station(b.m), solid = b.f || road.junctions.some((j) => { const v = road.near(x - j.at); return road.loop && (j.kind === 'exit' ? v > -72 && v < 0 : v > 0 && v < 34); });
      if (!b.f) run(b, E[0] - 0.02, E[1] - 0.02, 0.15, W);
      if (solid) { const d = road.lanes * LANE_W - road.L; run(b, d, d, 0.24, W, 0.4); }
    }
  }

  /** Dashes, arrows, letters, crosswalks: everything that repeats along the road or stands alone. */
  marks() {
    const { c, road } = this, x = road.station(c.s0), pale = (T, deck) => T.lane === PALE || T.lane === SLAB || (deck && (T.side === 'kerb' || T.lane === OLD)), cross = road.loop ? crossings(road) : [];
    for (let k = Math.ceil(c.s0 / 4); k * 4 < c.s1; k++) {
      const s = k * 4, e = Math.min(road.len, s + 4), T = lookAt(road, s + 2), deck = road.isDeck(s), wear = 1 - (T.worn || 0) * hash(9, road.index, k), W = WHITE.map((v) => v * wear), n = Math.min(road.countAt(s), road.countAt(e));
      const near = cross.find((q) => s > q - 9 && s < q + 5) !== undefined;
      if (k % 3 === 0 && !near) for (let j = 1; j * LANE_W < n * LANE_W - 1.2; j++) {
        if (road.loop && j === road.lanes) continue; // the line before an exit lane is drawn below
        const d = j * LANE_W - road.L;
        this.stripe(s, s + 3.4, d, d, 0.15, W);
        if (pale(T, deck)) this.stripe(s + 3.4, s + 5, d, d, 0.17, BLACK, 0); // on concrete a black tail makes the dash stand out
        this.stud(s + 7.4, d, WHITE);
      }
      if (k % 6 === 0) { this.stud(s, -road.L - 0.16, AMBER); }
      if (T.bays && !near && s % 8 === 0) for (const side of [-1, 1]) { // parking bays: a T at the line and a tick to the kerb
        if (road.loop && (road.openAt(s) || road.countAt(s) !== road.lanes)) continue;
        const a = side * (road.edgeAt(s, side) + 0.1), z = side * road.wallAt(s, side); this.stripe(s, s + 0.12, (a + z) / 2, (a + z) / 2, Math.abs(z - a), W, 0.2);
      }
      if (T.bus && !near && busAt(road, s) && (s % 240 === 40 || s % 240 === 144)) for (const [t, w, z] of [['BUS', 1.9, 0], ['ONLY', 2.3, 4]]) this.stencil(s + z, road.laneCenter(0), word(t, w, 2.4), WHITE);
    }
    for (const s of cross) if (s >= c.s0 && s < c.s1) this.crosswalk(s);
    if (road.loop) for (const j of road.junctions) this.lane(j, x);
  }

  /** A cat's eye. */
  stud(s, d, col) { const f = frameAt(this.c, s); this.daub(pt(f, d - 0.06, 0, 0.012), pt(f, d + 0.06, 0, 0.012), pt(f, d + 0.05, 0.05, 0.05), pt(f, d - 0.05, 0.05, 0.05), col, 0.5, [-f.fx, 0.5, -f.fz]); }

  /** Stop line, bars or bricks. */
  crosswalk(s) {
    const { road } = this, T = lookAt(road, s), a = -road.wallAt(s, -1) + 0.15, b = road.wallAt(s, 1) - 0.15, m = (a + b) / 2, w = b - a;
    if (T.brick) { this.stripe(s + 0.1, s + 0.45, m, m, w, WHITE); this.stripe(s + 3.55, s + 3.9, m, m, w, WHITE); }
    else for (let d = a + 0.35; d < b - 0.2; d += 0.94) this.stripe(s + 0.4, s + 3.6, d + 0.24, d + 0.24, 0.5, WHITE);
    this.stripe(s - 1.9, s - 1.4, m, m, w - 1.9, WHITE);
  }

  /** The extra lane of an exit or merge: thick dots on its left, arrows and letters down the middle. */
  lane(j) {
    const { c, road } = this, d = road.lanes * LANE_W - road.L, mid = d + LANE_W / 2, exit = j.kind === 'exit';
    const here = (u, fn) => { for (const lap of [-road.len, 0, road.len]) { const s = j.at + u + lap; if (s >= c.s0 && s < c.s1) fn(s); } };
    if (exit) {
      for (let u = -204; u < -72; u += 4) here(u, (s) => this.stripe(s, s + 1.4, d, d, 0.26, WHITE, 0.45));
      for (const u of [-196, -138, -84]) here(u, (s) => { this.stencil(s, mid, OUT, WHITE, 0.42); });
      for (const u of [-178, -120]) here(u, (s) => { this.stencil(s, mid, word('EXIT', 2.2, 2.6), WHITE, 0.42); });
      for (const u of [-172, -114]) here(u, (s) => { this.stencil(s, mid, word('ONLY', 2.4, 2.6), WHITE, 0.42); });
      for (const u of [-34, -14]) here(u, (s) => this.stencil(s, mid, OUT, WHITE, 0.42));
      for (const u of [-160, -60]) here(u, (s) => this.stencil(s, d - LANE_W / 2, AHEAD, WHITE, 0.35));
      for (let u = 13; u < j.nose - 5; u += 2.6) here(u, (s) => this.chevron(j, s, -1));
    } else {
      for (let u = 36; u < 206; u += 4) here(u, (s) => this.stripe(s, s + 1.4, d, d, 0.26, WHITE, 0.45));
      for (const u of [62, 104, 146, 178]) here(u, (s) => this.stencil(s, mid - 0.2, IN, WHITE, 0.42));
      for (let u = 13; u < j.nose - 3; u += 2.6) here(-u, (s) => this.chevron(j, s, 1));
    }
  }
  /** One V of the hatching between two roads. to: which way it points along the road (-1 toward you). */
  chevron(j, s, to) {
    const { road } = this, f = frameAt(this.c, s), g = j.gap(Math.abs(road.near(road.station(s) - j.at))), d = road.lanes * LANE_W - road.L + g / 2, w = g / 2 - 0.2, l = Math.min(1.7, w * 1.25), t = 0.75, y = 0.013;
    if (w < 0.1) return;
    for (const sg of [-1, 1]) this.daub(pt(f, d, to * l, y), pt(f, d + sg * w, 0, y), pt(f, d + sg * w, t, y), pt(f, d, to * l + t, y), WHITE, 0.38);
  }

  // ---------------------------------------------------------------- kerbs, barriers and railings

  /** What stands along one side, in runs of the same kind. */
  edges(side) {
    // no wall where two roads share the ground, nor beside the crash cushion that stands in front of the first one
    const { road, bays } = this, bare = (m) => (side > 0 ? !!fork(road, m) || (road.loop && road.junctions.some((j) => { const u = road.near(road.station(m) - j.at) - j.nose; return j.kind === 'exit' && u >= 0 && u < PAD; })) : !road.loop && (m < road.exitJ.rampNose + PAD || m > road.len - road.mergeJ.rampNose)), kind = (m, T, deck) => {
      if (deck) return T.rail || (T.side === 'kerb' ? 'jersey' : T.side);
      return T.side !== 'kerb' && T.side !== 'jersey' && (road.isDeck(m + 26) || road.isDeck(m - 26)) ? 'beam' : T.side;
    };
    const at = (m) => { if (!road.loop && (m < 0 || m > road.len)) return null; if (bare(m)) return null; return kind(m, lookAt(road, m), road.isDeck(m)); };
    let i = 0;
    while (i < bays.length) {
      const b = bays[i], K = bare(b.m) ? null : kind(b.m, b.T, b.deck);
      let e = i;
      while (e + 1 < bays.length) { const n = bays[e + 1]; if ((bare(n.m) ? null : kind(n.m, n.T, n.deck)) !== K || n.T !== b.T) break; e++; }
      if (K) {
        const run = { side, a: i, b: e, T: b.T, first: at(b.p.s - 2) !== K, last: at(bays[e].q.s + 2) !== K };
        this[K](run);
      }
      i = e + 1;
    }
  }
  wall(b, k, side) { return side < 0 ? b.WL[k] : b.WR[k]; }

  /**
   * Sweep a profile [[out, y], ...] along a run: out is metres beyond the wall line, listed from the road side over the top.
   * low: how much of the height is left at the ends of the run (the last 8 m slope down to it).
   */
  sweep(run, prof, col, layer = CAST, shine = 0, { low = [1, 1], cap = true, a = run.a, b = run.b } = {}) {
    const { G, bays } = this, { side } = run, len = bays[b].q.s - bays[a].p.s, s0 = bays[a].p.s, k = (s) => { const x = s - s0, y = len - x, m = Math.min(8, len / 2); return Math.min(run.first ? lerp(low[0], 1, clamp(x / m, 0, 1)) : 1, run.last ? lerp(low[1], 1, clamp(y / m, 0, 1)) : 1); };
    let u = 0;
    for (let j = 0; j + 1 < prof.length; j++) {
      const [o0, y0] = prof[j], [o1, y1] = prof[j + 1], l = Math.hypot(o1 - o0, y1 - y0), nd = (-(y1 - y0) / l) * side, ny = (o1 - o0) / l, u0 = u / 7.5, u1 = (u += l) / 7.5;
      let A = -1, B = -1;
      for (let i = a; i <= b + 1; i++) {
        const t = i <= b ? bays[i] : bays[b], r = i <= b ? t.p : t.q, w = i <= b ? this.wall(t, 0, side) : this.wall(t, 1, side), h = low[0] < 1 || low[1] < 1 ? k(r.s) : 1;
        const d0 = side * (w + o0), d1 = side * (w + o1), v = r.s / 15, nx = r.rx * nd, nz = r.rz * nd;
        const P = G.v(r.x + r.rx * d0, r.y + (y0 > 0 ? y0 * h : y0), r.z + r.rz * d0, nx, ny, nz, col, shine, u0, v, layer), Q = G.v(r.x + r.rx * d1, r.y + (y1 > 0 ? y1 * h : y1), r.z + r.rz * d1, nx, ny, nz, col, shine, u1, v, layer);
        if (A >= 0) { if (side > 0) G.quad(A, B, Q, P); else G.quad(A, P, Q, B); }
        A = P; B = Q;
      }
    }
    if (cap) for (const [on, t, z, to] of [[run.first && a === run.a, bays[a], 0, -1], [run.last && b === run.b, bays[b], 1, 1]]) if (on) {
      const r = z ? t.q : t.p, w = this.wall(t, z, side), h = k(r.s), q = prof.map(([o, y]) => pt(r, side * (w + o), 0, y > 0 ? y * h : y)), n = [r.fx * to, 0, r.fz * to];
      for (let j = 1; j + 2 < q.length; j += 2) G.face(q[0], q[j], q[j + 1], q[j + 2], n, col, shine, layer);
      if (q.length % 2 === 1) G.face(q[0], q.at(-2), q.at(-1), q.at(-1), n, col, shine, layer);
    }
  }
  /** Something at every multiple of `gap` metres along a run: fn(frame, out distance of the wall, station). */
  each(run, gap, fn, off = 0) {
    const { bays, road, side = run.side } = { bays: this.bays, road: this.road }, s0 = bays[run.a].p.s, s1 = bays[run.b].q.s;
    for (let k = Math.ceil((s0 - off) / gap - 1e-6); k * gap + off < s1 - 1e-6; k++) { const s = k * gap + off, b = this.bayAt(s, run.a), t = (s - b.p.s) / (b.q.s - b.p.s); fn(frameAt(this.c, s), run.side * lerp(this.wall(b, 0, run.side), this.wall(b, 1, run.side), t), s); }
  }
  bayAt(s, i = 0) { const { bays } = this; while (i + 1 < bays.length && bays[i].q.s <= s) i++; return bays[i]; }

  /** Reflectors along the top or face of a barrier: amber on the left, white on the right. */
  glints(run, out, y, gap = 24) { const col = run.side < 0 ? AMBER : WHITE; this.each(run, gap, (f, d) => { const x = d + run.side * out; this.daub(pt(f, x - 0.06, 0, y), pt(f, x + 0.06, 0, y), pt(f, x + 0.06, 0, y + 0.16), pt(f, x - 0.06, 0, y + 0.16), col, 0.5, [-f.fx, 0, -f.fz]); }, 12); }
  /** A strip of light along a barrier. */
  led(run, out, y, h, col) {
    const { bays, P } = this, { side } = run; let A = -1, B = -1;
    for (let i = run.a; i <= run.b + 1; i++) { const t = bays[Math.min(i, run.b)], z = i > run.b ? 1 : 0, r = z ? t.q : t.p, d = side * (this.wall(t, z, side) + out), n = [-side * r.rx, 0, -side * r.rz]; const p = P.v(r.x + r.rx * d, r.y + y, r.z + r.rz * d, n[0], 0, n[2], col, 0.95, 0, 0, 0), q = P.v(r.x + r.rx * d, r.y + y + h, r.z + r.rz * d, n[0], 0, n[2], col, 0.95, 0, 0, 0); if (A >= 0) { if (side > 0) P.quad(A, B, q, p); else P.quad(A, p, q, B); } A = p; B = q; }
  }

  kerb(run) {
    this.sweep(run, [[0, -0.12], [0.02, 0.13], [0.07, 0.17], [0.36, 0.17], [0.36, -0.12]], STONE, CAST);
    if (run.T.walk) for (let i = run.a; i <= run.b; i++) { // the pavement behind it, level with the verge
      const b = this.bays[i], { side } = run, r = Math.min(this.reach(b.p.s, side), this.reach(b.q.s, side)), w = Math.min(2.7, r - 0.1);
      if (w < 0.7) continue;
      const y = (f, o) => this.bank(f, side, o) - f.y + 0.012, { G } = this, C = [];
      for (const [f, k] of [[b.p, 0], [b.q, 1]]) for (const o of [0.34, w]) { const d = side * (this.wall(b, k, side) + o); C.push(G.v(f.x + f.rx * d, f.y + y(f, o), f.z + f.rz * d, 0, 1, 0, run.T.walk, 0.5, o / 7.5, f.s / 15, WALK, d - b.mid[k], f.neon, f.h)); }
      if (side < 0) G.quad(C[0], C[2], C[3], C[1]); else G.quad(C[0], C[1], C[3], C[2]);
    }
  }

  /** Precast concrete barrier. On I-95 it carries sound walls now and then. */
  jersey(run) {
    const { road, bays } = this;
    this.sweep(run, [[0, -0.1], [0, 0.09], [0.13, 0.36], [0.2, 0.92], [0.4, 0.92], [0.4, -0.55]], STONE, CAST, 0, { low: [run.first ? 0.3 : 1, run.last ? 0.3 : 1] });
    this.glints(run, 0.3, 0.92);
    if (run.T.led && bays[run.a].deck) this.led(run, 0.175, 0.72, 0.07, run.side < 0 ? CYAN : ROSE);
    if (road.id !== 'downtown' || run.T !== LOOK.express) return;
    // sound walls: a stretch in every few, on the outer side, away from junctions
    const on = (m) => run.side > 0 && hash(41, 3, Math.floor(m / 320)) < 0.5 && !road.junctions.some((j) => Math.abs(road.near(road.station(m) - j.at)) < 300) && road.countAt(m) === road.lanes;
    for (let i = run.a; i <= run.b;) {
      if (!on(bays[i].m)) { i++; continue; }
      let e = i; while (e < run.b && on(bays[e + 1].m)) e++;
      const part = { ...run, a: i, b: e, first: !on(bays[i].p.s - 2), last: !on(bays[e].q.s + 2) };
      this.sweep(part, [[0.42, 0.2], [0.42, 3.7], [0.62, 3.7], [0.62, -0.5]], [0.95, 0.86, 0.80], PANEL);
      this.each(part, 5, (f, d) => box(this.G, f, d + run.side * 0.52, 0, -0.5, 3.86, 0.34, 0.34, STONE, CAST));
      i = e + 1;
    }
  }

  /** Steel guard rail on posts, both ends dipping into the ground. */
  beam(run) {
    const low = { low: [run.first ? 0.12 : 1, run.last ? 0.12 : 1], cap: false };
    this.sweep(run, [[0.05, 0.42], [-0.01, 0.49], [0.05, 0.57], [0.05, 0.62], [-0.01, 0.70], [0.05, 0.78], [0.07, 0.78], [0.07, 0.42]], STEEL, PLAIN, 0.65, low);
    const s0 = this.bays[run.a].p.s, s1 = this.bays[run.b].q.s;
    this.each(run, 4, (f, d, s) => { if ((run.first && s < s0 + 5) || (run.last && s > s1 - 5)) return; box(this.G, f, d + run.side * 0.17, 0, -0.5, 0.74, 0.14, 0.12, DARKSTEEL, PLAIN, 0.3); });
    this.glints(run, 0.0, 0.79);
  }

  /** Out in the Everglades: timber posts and two wire ropes. */
  cable(run) {
    for (const y of [0.42, 0.68]) this.sweep(run, [[0.09, y - 0.025], [0.09, y + 0.025], [0.13, y + 0.025], [0.13, y - 0.025], [0.09, y - 0.025]], [0.42, 0.42, 0.42], PLAIN, 0.4, { cap: false });
    this.each(run, 4, (f, d, s) => {
      const r = hash(17, this.road.index, Math.round(s)), h = 0.88 + r * 0.1;
      box(this.G, f, d + run.side * 0.22, 0, -0.5, h, 0.2, 0.2, TIMBER.map((v) => v * (0.8 + r * 0.45)), PLAIN);
      if (Math.round(s) % 24 === 0) this.daub(pt(f, d + run.side * 0.22 - 0.07, -0.105, h - 0.3), pt(f, d + run.side * 0.22 + 0.07, -0.105, h - 0.3), pt(f, d + run.side * 0.22 + 0.07, -0.105, h - 0.1), pt(f, d + run.side * 0.22 - 0.07, -0.105, h - 0.1), run.side < 0 ? AMBER : WHITE, 0.5, [-f.fx, 0, -f.fz]);
    });
  }

  /** Causeway: a low concrete wall with two steel tubes over it, so the water shows through. */
  rails(run) {
    this.sweep(run, [[0, -0.1], [0.05, 0.4], [0.36, 0.4], [0.36, -0.55]], STONE, CAST);
    for (const y of [0.68, 1.0]) this.sweep(run, [[0.13, y - 0.05], [0.13, y + 0.05], [0.24, y + 0.05], [0.24, y - 0.05], [0.13, y - 0.05]], [0.86, 0.90, 0.92], PLAIN, 0.7, { cap: false });
    this.each(run, 4, (f, d) => box(this.G, f, d + run.side * 0.2, 0, 0.38, 1.03, 0.12, 0.16, [0.80, 0.84, 0.87], PLAIN, 0.5));
    if (run.T.led) this.led(run, 0.02, 0.24, 0.06, run.side < 0 ? CYAN : ROSE);
    this.glints(run, 0.2, 0.42);
  }

  /** The Keys: a kerb and thin aluminium rails, almost nothing between you and the sea. */
  open(run) {
    this.sweep(run, [[0, -0.1], [0.03, 0.24], [0.34, 0.24], [0.34, -0.5]], [0.90, 0.86, 0.80], CAST);
    for (const y of [0.52, 0.86]) this.sweep(run, [[0.15, y - 0.035], [0.15, y + 0.035], [0.22, y + 0.035], [0.22, y - 0.035], [0.15, y - 0.035]], [0.88, 0.88, 0.86], PLAIN, 0.6, { cap: false });
    this.each(run, 4, (f, d) => box(this.G, f, d + run.side * 0.19, 0, 0.22, 0.9, 0.09, 0.13, [0.80, 0.80, 0.78], PLAIN, 0.5));
    this.glints(run, 0.2, 0.26);
  }

  /** Venetian Islands: a white balustrade with stubby pillars. */
  deco(run) {
    this.sweep(run, [[0, -0.1], [0.02, 0.26], [0.36, 0.26], [0.36, -0.55]], DECO, CAST);
    this.sweep(run, [[0.02, 0.74], [0.02, 0.92], [0.34, 0.92], [0.34, 0.74], [0.02, 0.74]], DECO, CAST, 0, { cap: false });
    this.each(run, 1, (f, d, s) => { const big = Math.round(s) % 8 === 0; box(this.G, f, d + run.side * 0.18, 0, 0.24, big ? 1.12 : 0.76, big ? 0.42 : 0.18, big ? 0.5 : 0.3, DECO, CAST); });
    this.glints(run, 0.18, 0.93);
  }

  // ---------------------------------------------------------------- bridges

  /** Deck edges, girders and piers. */
  decks() {
    const { road, bays, G } = this, big = boxGirder.has(road.id), CON = [0.86, 0.84, 0.82];
    for (let i = 0; i < bays.length;) {
      if (!bays[i].deck) { i++; continue; }
      let e = i; while (e + 1 < bays.length && bays[e + 1].deck && !!bays[e + 1].f === !!bays[i].f && bays[e + 1].openL === bays[i].openL) e++;
      const first = !road.isDeck(bays[i].p.s - 2), last = !road.isDeck(bays[e].q.s + 2), depth = big ? 2.0 : 1.05;
      const half = (b, k) => (b.WR[k] + b.WL[k]) / 2, inset = big ? 2.6 : 0.9, lip = big ? 0.85 : 0.95;
      // the underside from the lip of the deck in to the girder on each side
      for (const side of [-1, 1]) if (!(side > 0 ? bays[i].f : bays[i].openL)) {
        const run = { side, a: i, b: e, first, last };
        const N = Math.min(half(bays[i], 0), half(bays[e], 1)), z = Math.min(inset, N * 0.55);
        this.sweep(run, big ? [[0.4, -0.5], [0.4, -0.62], [-z + 0.5, -lip], [-z, -depth]] : [[0.4, -0.5], [0.4, -0.95], [-z + 0.6, -0.95], [-z + 0.6, -depth]], CON, CAST, 0, { cap: false });
      }
      for (let k = i; k <= e; k++) { // the bottom
        const b = bays[k], { p, q } = b, N = Math.min(half(bays[i], 0), half(bays[e], 1)), z = big ? Math.min(inset, N * 0.55) : Math.min(inset, N * 0.55) - 0.6, l0 = -(b.openL ? b.L : b.WL[0] - z), l1 = -(b.openL ? b.L : b.WL[1] - z), r0 = b.f ? b.E[0] : b.WR[0] - z, r1 = b.f ? b.E[1] : b.WR[1] - z, n = [0, -1, 0];
        G.face(pt(p, l0, 0, -depth), pt(p, r0, 0, -depth), pt(q, r1, 0, -depth), pt(q, l1, 0, -depth), n, CON.map((v) => v * 0.8), 0, CAST, 0, p.s / 15, (r0 - l0) / 7.5, q.s / 15);
        if (b.f) { const [x, y] = b.link; G.face(pt(p, r0, 0, -depth), [x.x, x.y - depth, x.z], [y.x, y.y - depth, y.z], pt(q, r1, 0, -depth), n, CON, 0, CAST); }
      }
      // where the bridge begins and ends, a wall closes the bank under it
      for (const [on, b, k, to] of [[first, bays[i], 0, 1], [last, bays[e], 1, -1]]) if (on) {
        const f = k ? b.q : b.p, L = -(b.openL ? b.L : b.WL[k] + 0.5), R = b.f ? b.E[k] : b.WR[k] + 0.5, y = -(f.y - Math.min(groundAt(f.x + this.c.base.x, f.z + this.c.base.z), f.y)) - 1.5;
        G.face(pt(f, L, 0, -0.3), pt(f, R, 0, -0.3), pt(f, R, 0, Math.min(-1.5, y)), pt(f, L, 0, Math.min(-1.5, y)), [f.fx * to, 0, f.fz * to], CON, 0, CAST, 0, 0, (R - L) / 7.5, 0.2);
        this.stripe(f.s - 0.18, f.s + 0.18, (L + R) / 2, (L + R) / 2, R - L - 0.9, [0.10, 0.10, 0.11], 0, 0.012); // expansion joint
      }
      i = e + 1;
    }
    for (let k = Math.ceil(this.c.s0 / LAMP_GAP); k * LAMP_GAP < this.c.s1; k++) { // a bracket for every lamp post out on the edge
      const s = k * LAMP_GAP, side = road.isDeck(s) ? lampAt(road, k) : 0;
      if (side) box(G, frameAt(this.c, s), side * (road.wallAt(s, side) + 0.58), 0, -0.75, 0.02, 0.62, 0.9, CON, CAST, 0, 1, true);
    }
    const gap = big ? 32 : 16;
    for (let s = Math.ceil(this.c.s0 / gap) * gap; s < this.c.s1; s += gap) { const b = this.bayAt(s); if (b.deck && b.m > s && road.isDeck(s - 6) && road.isDeck(s + 6)) (big ? this.pier : this.bent).call(this, frameAt(this.c, s), b); }
  }
  /** Depth of a pier foot at (d) of a frame, or 0 where another road is in the way. */
  foot(f, d, r) {
    const { road, c } = this, x = f.x + f.rx * d + c.base.x, z = f.z + f.rz * d + c.base.z, h = f.y - Math.max(-6, groundAt(x, z)) + 0.6;
    return h > 1.8 && road.city.clear(x, z, r, { skip: road, high: f.y - 3 }) ? h : 0;
  }
  /** A tapered column with a hammerhead under a box girder. */
  pier(f, b) {
    const { G } = this, C = [0.88, 0.86, 0.84], L = -b.WL[0], R = b.f ? b.E[0] + b.f.j.gap(b.f.u) + LANE_W + SHOULDER : b.WR[0], mid = (L + R) / 2, half = (R - L) / 2, wide = half > 6.5, top = -2.0;
    for (const d of wide ? [mid - half * 0.42, mid + half * 0.42] : [mid]) {
      const h = this.foot(f, d, 1.6); if (!h) continue;
      const cap = Math.min(2.2, (h + top) * 0.45), w = wide ? 1.5 : 1.7, W = wide ? 3.2 : Math.min(half * 1.5, 5.4);
      if (cap > 0.7) { // the flared head
        const y0 = top - cap, P = (i, a, y, k) => pt(f, d + (i * k) / 2, a, y), n = Math.hypot(W - w, 2 * cap);
        for (const a of [-0.8, 0.8]) G.face(P(-1, a, y0, w), P(1, a, y0, w), P(1, a, top, W), P(-1, a, top, W), [f.fx * Math.sign(a), 0, f.fz * Math.sign(a)], C, 0, CAST, 0, 0, W / 7.5, cap / 7.5);
        for (const i of [-1, 1]) G.face(P(i, -0.8, y0, w), P(i, 0.8, y0, w), P(i, 0.8, top, W), P(i, -0.8, top, W), [(f.rx * i * 2 * cap) / n, -(W - w) / n, (f.rz * i * 2 * cap) / n], C, 0, CAST, 0, 0, 0.2, cap / 7.5);
      }
      box(G, f, d, 0, -h, cap > 0.7 ? top - cap : top, w * 1.35, 1.9, C, CAST, 0, 0.77);
      const wet = f.y - h < -0.4; box(G, f, d, 0, wet ? -f.y - 1.2 : -h, wet ? -f.y + 0.7 : -h + 0.9, w * 2.1, 3, C.map((v) => v * 0.85), CAST);
    }
  }
  /** A cap beam on a row of piles under a low bridge. */
  bent(f, b) {
    const { G } = this, C = [0.86, 0.83, 0.79], L = -b.WL[0] - 0.1, R = (b.f ? b.E[0] + b.f.j.gap(b.f.u) + LANE_W + SHOULDER : b.WR[0]) + 0.1, n = R - L > 9 ? 4 : 3;
    let any = false;
    for (let i = 0; i < n; i++) { const d = lerp(L + 0.7, R - 0.7, i / (n - 1)), h = this.foot(f, d, 0.7); if (h) { any = true; box(G, f, d, 0, -h, -1.6, 0.62, 0.62, C.map((v) => v * 0.92), CAST); } }
    if (any) box(G, f, (L + R) / 2, 0, -1.75, -1.04, R - L, 1.1, C, CAST, 0, 1, true);
  }

  // ---------------------------------------------------------------- the ground beside the road

  reach(s, side) { return vergeAt(this.road, s, side); }
  /** Height of the road's bank `out` metres beyond the wall: chunk.ground without its cut at a bridge. */
  bank(f, side, out) {
    const { road, c } = this, w = this.reach(f.s, side), top = f.y - 0.05;
    if (out < 2.6 && w > 9) return top;
    const d = side * (road.wallAt(f.s, side) + out), g = groundAt(f.x + f.rx * d + c.base.x, f.z + f.rz * d + c.base.z);
    if (out >= w) return g;
    const y = w > 9 ? lerp(top, g, smooth(5, w, out)) : lerp(top, g, out / w), k = f.deck; // the last metres before a bridge narrow to a proper embankment
    return k > 0 ? lerp(y, lerp(top, g, smooth(Math.min(2.6, w * 0.4), Math.min(7.5, w), out)), k) : y;
  }

  land() {
    const { bays, road, V, c } = this;
    for (const side of [-1, 1]) for (const b of bays) {
      if (b.deck || (side > 0 ? b.f : b.openL)) continue;
      if (side > 0 && b.w) { this.infill(b); continue; }
      if (side < 0 && inWedge(road, b.m)) continue;
      const tint = tintOf(road.districtAt(b.m).kit), city = b.T.side === 'kerb', cols = city ? [0.3, 2.7, 5, 7.5, 12, 17, 1e9] : [0.1, 1.1, 2.6, 5, 7.5, 12, 17, 1e9], bare = tint === 'dry' ? [0.42, 0.36, 0.25] : [0.44, 0.41, 0.35], start = V.pos.length / 3;
      let n = 0;
      for (const [f, k] of [[b.p, 0], [b.q, 1]]) {
        const w = this.reach(f.s, side), wall = this.wall(b, k, side); n = 0;
        for (let i = 0; i < cols.length; i++) {
          const o = Math.min(cols[i], w), y = this.bank(f, side, o), d = side * (wall + o), x = f.x + f.rx * d, z = f.z + f.rz * d, X = x + c.base.x, Z = z + c.base.z, green = shade(X, Z, y, coastAt(X, Z), tint);
          const put = (col) => { V.pos.push(x, y, z); V.col.push(col[0], col[1], col[2]); n++; };
          if (i < 2) put(bare); // gravel or the bed of the pavement, with a hard edge to the grass
          if (i > 0) put(green);
        }
      }
      for (let j = 0; j < n; j++) for (let k = 0; k < 2; k++) V.nor.push(0, 1, 0);
      const A = start, B = start + n, flip = side < 0;
      for (let i = 0; i + 1 < n; i += 1) { if (i === 1) continue; const p = A + i, q = B + i; if (!flip) V.idx.push(p, p + 1, q, p + 1, q + 1, q); else V.idx.push(p, q, p + 1, p + 1, q, q + 1); }
      this.slope(start, n, side, b);
      // the end of a bank, where a bridge takes over
      for (const [f, k, to] of [[b.p, 0, -1], [b.q, 1, 1]]) if (road.isDeck(f.s + to * 2) && !(road.loop ? false : f.s + to * 2 < 0 || f.s + to * 2 > road.len)) {
        const w = this.reach(f.s, side); let prev = null;
        for (const o of [0, 2.6, 4, 5, 6, 7.5]) { const e = Math.min(o, w), d = side * (this.wall(b, k, side) + e), y = this.bank(f, side, e) - f.y, g = Math.min(y, groundAt(f.x + f.rx * d + c.base.x, f.z + f.rz * d + c.base.z) - f.y) - 1.6; if (prev && e > prev[0]) this.G.face(pt(f, prev[1], 0, prev[2]), pt(f, d, 0, y), pt(f, d, 0, g), pt(f, prev[1], 0, prev[3]), [f.fx * to, 0, f.fz * to], [0.80, 0.78, 0.75], 0, CAST, 0, 0, (e - prev[0]) / 7.5, 0.2); prev = [e, d, y, g]; }
      }
    }
  }
  /** Normals across a bank, from its own slope. */
  slope(start, n, side, b) {
    const { V } = this, P = V.pos;
    for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) {
      const a = start + r * n + Math.max(0, i - 1), z = start + r * n + Math.min(n - 1, i + 1), dx = P[z * 3] - P[a * 3], dy = P[z * 3 + 1] - P[a * 3 + 1], dz = P[z * 3 + 2] - P[a * 3 + 2], l = Math.hypot(dx, dz) || 1, k = (start + r * n + i) * 3, m = Math.hypot(1, dy / l);
      V.nor[k] = (-(dx / l) * (dy / l)) / m; V.nor[k + 1] = 1 / m; V.nor[k + 2] = (-(dz / l) * (dy / l)) / m;
    }
  }
  /** The thin wedge between two roads just past the nose, stitched to both. */
  infill(b) {
    const { V, road, c } = this, { j } = b.w, start = V.pos.length / 3, tint = tintOf(road.districtAt(b.m).kit), paved = b.w.u < j.nose + 14;
    for (const [f, k] of [[b.p, 0], [b.q, 1]]) {
      const d = b.WR[k] + 0.1, A = [f.x + f.rx * d, f.y - 0.05, f.z + f.rz * d], q = this.across(j, f.s, SHOULDER + 0.1), Z = [q.x, q.y - 0.05, q.z], w = Math.hypot(Z[0] - A[0], Z[2] - A[2]), dip = Math.min(0.5, Math.max(0, w - 3) * 0.05);
      for (const t of [0, 0.5, 1]) { const x = lerp(A[0], Z[0], t), z = lerp(A[2], Z[2], t), y = lerp(A[1], Z[1], t) - (t === 0.5 ? dip : 0); V.pos.push(x, y, z); V.nor.push(0, 1, 0); V.col.push(...(paved ? [0.42, 0.40, 0.38] : shade(x + c.base.x, z + c.base.z, y, coastAt(x + c.base.x, z + c.base.z), tint))); }
    }
    for (const i of [0, 1]) V.idx.push(start + i, start + 1 + i, start + 3 + i, start + 1 + i, start + 4 + i, start + 3 + i);
  }

  // ---------------------------------------------------------------- the nose

  /** Crash cushion where an exit's two barriers meet, and what closes the gap behind it. */
  nose() {
    const { road, c, G } = this;
    if (!road.loop) return;
    for (const j of road.junctions) for (const lap of [-road.len, 0, road.len]) {
      const s = lap + j.at + (j.kind === 'exit' ? j.nose : -j.nose);
      if (s < c.s0 || s >= c.s1 || j.kind !== 'exit') continue;
      // it fills the strip that neither road lets a car into: a hand wide at the nose, twice that where the walls begin
      const f = frameAt(c, s), mid = (a) => road.lanes * LANE_W - road.L + j.gap(j.nose + a) / 2, room = (a) => j.gap(j.nose + a) - 2 * SHOULDER, d = mid(PAD);
      box(G, f, mid(1.6), 1.6, -0.3, 0.05, 0.95, 3.5, STONE, CAST);
      box(G, f, mid(0.1), 0.12, 0.05, 0.98, Math.max(0.3, room(0)), 0.2, YELLOW, PLAIN, 0.3);
      for (let i = 0; i < 4; i++) { const a = 0.55 + i * 0.68; box(G, f, mid(a), a, 0.05, 0.92, room(a) - 0.03, 0.6, i % 2 ? [0.55, 0.57, 0.6] : [0.66, 0.68, 0.70], PLAIN, 0.6); }
      box(G, f, d, PAD + 0.1, 0, 1.0, room(PAD) + 0.1, 0.5, STONE, CAST); // the block it leans on
      this.signs.nose(f, mid(0), d, Math.max(0.3, room(0)) / 2, PAD);
    }
  }
}

// ---------------------------------------------------------------- shapes painted on the road, x right and z ahead in metres

const OUT = [[[-0.14, 0], [0.14, 0], [0.14, 2.2], [-0.14, 2]], [[-0.14, 2], [0.14, 2.2], [0.72, 3.5], [0.46, 3.7]], [[0.16, 3.95], [1.04, 3.05], [1.12, 5.1], [1.12, 5.1]]];
const IN = OUT.map((q) => q.map(([x, z]) => [-x, z]));
const AHEAD = [[[-0.14, 0], [0.14, 0], [0.14, 2.9], [-0.14, 2.9]], [[-0.5, 2.9], [0.5, 2.9], [0, 5], [0, 5]]];
// letters as strokes on a unit square: [x0, y0, x1, y1], upright ones as wide as the pen, flat ones as tall
const FONT = {
  E: [[0, 0, 0, 1], [0, 0, 1, 0], [0, 0.5, 0.8, 0.5], [0, 1, 1, 1]], X: [[0, 0, 1, 1], [1, 0, 0, 1]], I: [[0.5, 0, 0.5, 1]], T: [[0.5, 0, 0.5, 1], [0, 1, 1, 1]],
  O: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0, 1, 0], [0, 1, 1, 1]], N: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 0]], L: [[0, 0, 0, 1], [0, 0, 1, 0]], Y: [[0.5, 0, 0.5, 0.5], [0, 1, 0.5, 0.45], [1, 1, 0.5, 0.45]],
  B: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0, 1, 0], [0, 0.5, 1, 0.5], [0, 1, 1, 1]], U: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0, 1, 0]], S: [[0, 0, 1, 0], [0, 0.5, 1, 0.5], [0, 1, 1, 1], [0, 0.5, 0, 1], [1, 0, 1, 0.5]],
};
const words = new Map();
/** A word w metres wide and h tall, stretched along the road as it is on a real one. */
function word(text, w, h) {
  const key = text + w + h; let out = words.get(key);
  if (out) return out;
  words.set(key, (out = []));
  const cell = w / text.length, lw = cell * 0.66, pen = 0.13, bar = 0.24;
  [...text].forEach((ch, i) => {
    const x0 = -w / 2 + i * cell + (cell - lw) / 2;
    for (const [a, b, e, f] of FONT[ch]) {
      const X = (v) => x0 + pen / 2 + v * (lw - pen), Z = (v) => bar / 2 + v * (h - bar);
      if (b === f) out.push([[x0 + a * lw, Z(b) - bar / 2], [x0 + e * lw, Z(b) - bar / 2], [x0 + e * lw, Z(b) + bar / 2], [x0 + a * lw, Z(b) + bar / 2]]);
      else out.push([[X(a) - pen / 2, b * h], [X(a) + pen / 2, b * h], [X(e) + pen / 2, f * h], [X(e) - pen / 2, f * h]]);
    }
  });
  return out;
}

// ---------------------------------------------------------------- materials

/** Rain on a spot of road, and how glossy that leaves it. t: place in the surface picture, big: soft blotches, own: the vertex's shine, up: 1 where it faces the sky. The ray tracer reads the same. */
export const SHEEN = `
  vec2 soaked(vec3 t, float big, float own, float up) { // x: a film of water, y: a puddle. It collects in the two wheel tracks first
    float film = uWet * smoothstep(0.55, 0.92, up), lane = abs(fract(t.x * 2.0) - 0.5) * 3.75, track = (1.0 - smoothstep(0.10, 0.60, abs(lane - 0.85))) * step(t.z, 4.5);
    return vec2(film, smoothstep(0.52, 0.68, big + 0.07 * track) * film * step(0.55, own)); }
  float sheen(float polish, float own, vec2 wet) { return clamp(polish * own + 0.56 * wet.x + wet.y, 0.0, 1.0); }`;
const VARY = 'varying vec3 vTex; varying vec3 vRoad; varying vec3 vW; varying float vUp;';
/** The surface picture at t. Asphalt swaps now and then to its mirror image further along, or every 15 metres would look the same. */
export const ROAD_TX = `vec4 roadTx(vec3 t, float big) { float l = floor(t.z + 0.5); vec4 a = texture(uTex, vec3(t.xy, l)), b = texture(uTex, vec3(1.0 - t.x, t.y + 0.37, l)); return mix(a, b, l == ${CITY}.0 || l == ${OLD}.0 ? smoothstep(0.46, 0.54, big) : 0.0); }`;
/** Teach a lit material to read the surface layers, wear and weather, take the glow of the street's neon after dark, and get wet. */
function patchRoad(mat, uniforms, hi) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 tex; attribute vec3 road; ${VARY}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTex = tex; vRoad = road; vUp = normal.y; vW = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform highp sampler2DArray uTex, uGrain; uniform float uWet; uniform vec3 uSunDir; ${VARY}
      ${ROAD_TX} ${SHEEN}
      float hash1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
      /** Repairs, slabs and tar, laid out by place, so no two stretches look alike. x: how bright, y: fresh tar. */
      vec2 wearAt(vec3 t, float l, vec2 w) { // w: metres a pixel covers, across and along
        float lane = floor(t.x * 2.0), x = fract(t.x * 2.0) * 3.75, z = t.y * 15.0, k = 1.0, tar = 0.0;
        if (l < 0.5 || l == 2.0) { float n = hash1(floor(z / 5.0) * 7.31 + lane * 113.7 + 0.5); return vec2(0.93 + 0.13 * n + 0.13 * step(0.94, n), 0.0); } // concrete: every slab was poured on another day
        k *= 1.0 - 0.17 * step(hash1(floor(z / 143.0) * 5.7 + lane * 31.3 + 2.0), 0.26); // a lane laid anew
        { float c = floor(z / 26.0), n = hash1(c * 3.17 + lane * 57.3 + 0.7); if (n < 0.34) { // a trench cut and filled again, sealed round its edge
          vec2 h = vec2(mix(0.45, 1.55, hash1(n * 91.0)), mix(1.1, 7.0, hash1(n * 57.0 + 1.0))), at = vec2(mix(h.x + 0.12, 3.63 - h.x, hash1(n * 33.0 + 5.0)), mix(h.y + 0.5, 25.5 - h.y, hash1(n * 77.0 + 9.0))), d = abs(vec2(x, z - c * 26.0) - at) - h;
          vec2 in_ = 1.0 - smoothstep(-w, w, d), line = clamp((0.035 - abs(d)) / w + 0.5, 0.0, 1.0) * min(vec2(1.0), 0.09 / w); k *= mix(1.0, n < 0.22 ? 0.74 : 1.14, in_.x * in_.y); tar = max(line.x * in_.y, line.y * in_.x); } }
        { float c = floor(z / 17.0), n = hash1(c * 9.1 + 4.0), X = t.x * 7.5; if (n < 0.42 && hash1(n * 41.0 + lane) < 0.75) { // a crack across, poured shut
          float d = z - (c + 0.5) * 17.0 - 0.42 * sin(X * 1.9 + n * 40.0) - 0.17 * sin(X * 5.3 + n * 90.0) - 0.06 * sin(X * 14.7 + n * 170.0); tar = max(tar, clamp((0.03 - abs(d)) / w.y + 0.5, 0.0, 1.0) * min(1.0, 0.075 / w.y)); } }
        return vec2(k, tar);
      }
      /** The signs along the street throw soft pools of their colour on whatever lies in front of them. */
      vec3 signOf(float c, float side) { return mix(vec3(1.0, 0.16, 0.52), vec3(0.10, 0.72, 1.0), step(0.5, mix(hash1(c * 1.7 + 3.0), side < 0.0 ? 0.8 : 0.2, 0.45))) * (0.12 + step(0.34, hash1(c + side * 57.0))); }
      vec3 neonPool() {
        float a = vTex.y * 15.0 / 17.0, c = floor(a), f = smoothstep(0.12, 0.88, a - c); vec3 sum = vec3(0.0);
        for (float side = -1.0; side < 2.0; side += 2.0) { float off = max(14.0 - side * vRoad.x, 5.0); sum += mix(signOf(c, side), signOf(c + 1.0, side), f) * 52.0 / (52.0 + off * off); }
        return sum;
      }
      vec2 water = vec2(0.0), lean = vec2(0.0); float level = 0.0, bumpy = 0.0;
      // Neon on the fronts along the street, as a wet road shows it: follow the mirrored ray to a wall 17 m off on each side.
      vec3 neonAt(vec3 ray, float grain){
        vec2 f = vec2(sin(vRoad.z), cos(vRoad.z)), r = vec2(-f.y, f.x);
        float across = dot(ray.xz, r), ahead = dot(ray.xz, f), side = sign(across), t = (17.0 - side * vRoad.x) / max(abs(across), 0.02);
        float h = ray.y * t, a = (vTex.y * 15.0 + ahead * t) / 11.0, w = fwidth(a), c = floor(a), x = a - c, n = hash1(c + side * 57.0), on = step(0.34, n);
        float bar = smoothstep(0.04, 0.24, x) * (1.0 - smoothstep(0.70, 0.95, x)) * on;
        bar = mix(bar, 0.34, smoothstep(0.25, 0.9, w));
        vec3 tint = mix(vec3(1.0, 0.16, 0.52), vec3(0.10, 0.78, 1.0), smoothstep(0.35, 0.65, mix(hash1(c * 1.7 + 3.0), side < 0.0 ? 0.8 : 0.2, max(0.45, smoothstep(0.25, 0.9, w)))));
        return tint * bar * smoothstep(0.4, 3.2, h) * exp(-max(h - 5.0, 0.0) / 11.0) * smoothstep(0.0, 0.05, abs(across)) * (0.55 + 0.9 * grain);
      }`)
      .replace('#include <map_fragment>', `
      float big = texture(uTex, vec3(vW.xz * 0.013, ${PLAIN}.0)).a, layer = floor(vTex.z + 0.5), tarred = layer == 1.0 || layer == 3.0 || layer == 4.0 || layer == 6.0 ? 1.0 : 0.4;
      vec4 tx = roadTx(vTex, big), gr = texture(uGrain, vec3(vW.xz * 0.6, 12.0)); level = smoothstep(0.80, 0.95, vUp); // gr: the same stones as on every car park
      water = soaked(vTex, big, vColor.a, vUp); lean = gr.rg * 2.0 - 1.0;
      vec2 fine = max(vec2(fwidth(vTex.x) * 7.5, fwidth(vTex.y) * 15.0), 0.004), wear = vec2(1.0, 0.0); if (layer < 4.5 && level > 0.0) wear = wearAt(vTex, layer, fine);
      diffuseColor.rgb *= tx.rgb * (0.80 + 0.40 * big) * mix(1.0, gr.b * 2.0, level * tarred) * wear.x * (1.0 - 0.62 * wear.y) * (1.0 - 0.48 * water.x - 0.10 * water.y);
      float shine = sheen(tx.a, vColor.a, water); bumpy = level * tarred * (1.0 - water.y);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.94, 0.10, shine);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.06 * vColor.a * step(9.5, layer);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + (viewMatrix * vec4(lean.x, 0.0, lean.y, 0.0)).xyz * bumpy * 0.5);`)
      .replace('#include <emissivemap_fragment>', `
      if (vRoad.y > 0.0) {
        float eve = (1.0 - smoothstep(-0.02, 0.24, uSunDir.y)) * vRoad.y;
        if (eve > 0.01) {
          totalEmissiveRadiance += diffuseColor.rgb * neonPool() * eve * (uLK.x > 1.5 ? 0.12 : 0.32); // rays bring the light of the real signs
          if (water.x > 0.0) {
          vec3 e = normalize(vW - cameraPosition); float up = max(-e.y, 0.0), fr = 0.035 + 0.9 * pow(max(1.0 - up, 0.0), 6.0);
          vec3 ray = normalize(vec3(e.x + (tx.g - 0.4) * 0.03, up + 0.006, e.z));
          totalEmissiveRadiance += neonAt(ray, big) * eve * fr * water.x * (0.28 + 0.62 * water.y) * (uLK.y > 0.5 ? 0.5 : 1.0); // the rays mirror what stands there; this is the glow of the whole street
          }
        }
      }`)
      // the sky picture has the city's pink windows in it: out in the wild a puddle shows only how bright they are
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      // a damp street mirrors the flames themselves (flames.js); the lamp that stands for them must not add a white-hot spot
      { vec3 sp = reflectedLight.directSpecular; float top = mix(40.0, uLK.y > 0.5 ? 0.10 : 0.30, 1.0 - smoothstep(-0.02, 0.24, uSunDir.y)); reflectedLight.directSpecular = sp * top / (top + max(sp.r, max(sp.g, sp.b))); }
      iblIrradiance = vec3(0.0); // the sky light is the soft light, as for everything else
      #if defined(USE_ENVMAP) && defined(STANDARD)
        if (uLK.y < 0.5) radiance = mix(vec3(0.75, 0.9, 1.15) * dot(radiance, vec3(0.3, 0.55, 0.15)) * 0.7, radiance, clamp(vRoad.y * 1.4, 0.0, 1.0));
      #endif`);
  };
  mat.customProgramCacheKey = () => 'close-call-road' + hi;
  return mat;
}
/** Paint and reflectors: lit like the road, thrown back by the headlights at night, and lamps that shine by themselves. */
function patchPaint(mat, uniforms) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = normal.y; vW = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler2DArray uGrain; uniform float uWet; uniform vec3 uSunDir; varying vec3 vW; varying float vUp;')
      // tyres rub it off the tops of the stones and leave their dirt on the rest
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 fine = texture(uGrain, vec3(vW.xz * 0.6, 12.0)).rgb, broad = texture(uGrain, vec3(vW.zx * 0.045, 1.0)).rgb; float flat_ = smoothstep(0.8, 0.95, vUp), rub = smoothstep(0.80, 1.30, broad.b * 2.0);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.90, 0.89, 0.87) * mix(1.0, fine.b * 2.0, 0.30 + 0.60 * rub) * (1.0 - 0.22 * rub) * (1.0 - 0.28 * uWet), flat_); }`)
      .replace('#include <emissivemap_fragment>', `
      float back = vColor.a > 0.52 ? 0.0 : vColor.a * 2.0, own = max(vColor.a - 0.5, 0.0) * 2.0, away = length(vViewPosition), eve = 1.0 - smoothstep(-0.02, 0.24, uSunDir.y);
      totalEmissiveRadiance += vColor.rgb * (0.16 * (1.0 - eve) * step(0.02, vColor.a) + eve * (back * (0.10 + 0.26 * exp(-away / 50.0)) + step(0.98, back) * 1.5 * exp(-away / 130.0)) + own * (0.04 + 1.25 * eve));`);
  };
  mat.customProgramCacheKey = () => 'close-call-paint';
  return mat;
}

/** The surface layers, drawn once. rgb = colour, a = how polished it is. */
function surfaces(size, aniso = 4) {
  const N = 512, layers = 11, out = new Uint8Array(size * size * 4 * layers), r = rng(7), cv = document.createElement('canvas'); cv.width = cv.height = size;
  const x = cv.getContext('2d', { willReadFrequently: true }), k = size / N, M = N / 7.5, Z = N / 15; // pixels a metre, across and along
  // one tiling field of soft blotches and one of fine grain, shared by every layer
  const field = new Float32Array(size * size), grain = new Float32Array(size * size);
  for (const [cells, amp] of [[4, 0.5], [9, 0.3], [23, 0.2]]) {
    const g = Float32Array.from({ length: cells * cells }, () => r()), w = size / cells;
    for (let j = 0; j < size; j++) { const v = j / w, b = Math.floor(v), fy = smooth(0, 1, v - b), b1 = ((b + 1) % cells) * cells, b0 = (b % cells) * cells; for (let i = 0; i < size; i++) { const u = i / w, a = Math.floor(u), fx = smooth(0, 1, u - a), a0 = a % cells, a1 = (a + 1) % cells; field[j * size + i] += amp * lerp(lerp(g[b0 + a0], g[b0 + a1], fx), lerp(g[b1 + a0], g[b1 + a1], fx), fy); } }
  }
  for (let i = 0; i < grain.length; i++) grain[i] = r() + r() - 1;
  const wrap = (fn) => { for (const a of [-N, 0, N]) for (const b of [-N, 0, N]) { x.save(); x.translate(a, b); fn(); x.restore(); } };
  const line = (pts, w, col) => wrap(() => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); });
  const crack = (px, py, a, n, w, col, wob = 0.7) => { const p = [[px, py]]; for (let i = 0; i < n * 3; i++) { a += (r() - 0.5) * wob * 0.6; const j = a + (r() - 0.5) * 1.5, l = 2 + r() * 4; px += Math.sin(j) * l; py += Math.cos(j) * l * 0.6; p.push([px, py]); } line(p, w, col); if (n > 6) line(p.slice(n, n + 5).map(([u, v], i) => [u + i * i * 0.7, v + i * 1.5]), w * 0.7, col); };
  const tracks = (dark, light) => { for (let l = 0; l < 2; l++) { const m = (l + 0.5) * N / 2; for (const [at, w, col] of [[0, 0.55, dark], [-0.85, 0.42, light], [0.85, 0.42, light]]) { const c = m + at * M, g = x.createLinearGradient(c - w * M, 0, c + w * M, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(c - w * M, 0, 2 * w * M, N); } } };
  const joints = (n, col, w = 1.6) => { x.fillStyle = col; for (let i = 0; i < n; i++) x.fillRect(0, (i * N) / n, N, w); for (const a of [0, N / 2]) x.fillRect(a - w / 2, 0, w, N); x.fillRect(N - w / 2, 0, w, N); };
  const patch = (a, b, w, h, col, seal) => wrap(() => { x.fillStyle = col; x.fillRect(a, b, w, h); if (seal) { x.strokeStyle = seal; x.lineWidth = 2.2; x.strokeRect(a, b, w, h); } });
  const blob = (a, b, w, h, col) => { const p = Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * 6.283, q = 0.75 + r() * 0.4, c = Math.cos(t), d = Math.sin(t); return [a + w * q * Math.sign(c) * Math.sqrt(Math.abs(c)), b + h * q * Math.sign(d) * Math.sqrt(Math.abs(d))]; }); wrap(() => { x.fillStyle = col; x.beginPath(); p.forEach(([u, v], i) => (i ? x.lineTo(u, v) : x.moveTo(u, v))); x.closePath(); x.fill(); }); };
  // [colour, grain, blotch, polish, drawing]
  const spec = [];
  spec[PALE] = ['#aca397', 0.10, 0.20, 0.09, () => { tracks('rgba(80,70,64,0.10)', 'rgba(70,60,56,0.13)'); joints(3, 'rgba(60,52,48,0.55)'); for (let i = 0; i < 5; i++) crack(r() * N, r() * N, r() * 6, 7, 0.8, 'rgba(70,60,56,0.5)'); }];
  spec[CITY] = ['#7a7771', 0.24, 0.22, 0.08, () => {
    tracks('rgba(16,16,18,0.30)', 'rgba(120,122,128,0.10)');
    patch(44, 60, 120, 104, 'rgba(38,39,43,0.38)', 'rgba(20,20,22,0.5)'); patch(318, 330, 60, 170, 'rgba(40,41,45,0.35)', 'rgba(20,20,22,0.45)'); patch(420, 20, 40, 210, 'rgba(96,96,98,0.16)');
    line([[N / 2, 0], [N / 2, N]], 1.6, 'rgba(20,20,22,0.6)'); for (let i = 0; i < 8; i++) crack(r() * N, r() * N, r() * 6, 9, 0.85, 'rgba(26,26,28,0.55)');
    for (const [a, b] of [[128, 250], [384, 90]]) { x.save(); x.translate(a, b); x.scale(1, 0.5); x.fillStyle = '#33343a'; x.beginPath(); x.arc(0, 0, 25, 0, 7); x.fill(); x.strokeStyle = '#6c6d70'; x.lineWidth = 3; x.stroke(); x.strokeStyle = 'rgba(120,120,124,0.4)'; x.lineWidth = 2; for (let i = -18; i <= 18; i += 9) { x.beginPath(); x.moveTo(-18, i); x.lineTo(18, i); x.stroke(); } x.restore(); }
  }];
  spec[SLAB] = ['#9f9b93', 0.12, 0.20, 0.09, () => {
    tracks('rgba(50,48,46,0.10)', 'rgba(38,36,36,0.24)'); x.fillStyle = 'rgba(60,58,56,0.10)'; for (let i = 0; i < N; i += 6) x.fillRect(i, 0, 1.5, N); // tined lengthwise
    joints(3, 'rgba(36,34,34,0.85)', 2); x.fillStyle = 'rgba(190,188,182,0.16)'; for (let i = 0; i < 3; i++) x.fillRect(0, (i * N) / 3 + 2, N, 3); patch(0, N / 3, N / 2, N / 3, 'rgba(170,168,160,0.16)'); crack(330, 60, 0.2, 11, 1, 'rgba(48,46,46,0.6)');
  }];
  spec[BAY] = ['#7d7a74', 0.22, 0.22, 0.08, () => { tracks('rgba(22,22,26,0.24)', 'rgba(140,142,150,0.10)'); line([[N / 2, 0], [N / 2, N]], 1.4, 'rgba(30,30,34,0.5)'); for (let i = 0; i < 4; i++) crack(r() * N, r() * N, r() * 0.6, 12, 1.2, 'rgba(30,30,34,0.5)', 0.4); }];
  spec[OLD] = ['#857f73', 0.26, 0.34, 0.05, () => {
    tracks('rgba(40,36,32,0.14)', 'rgba(170,164,150,0.12)');
    blob(110, 380, 84, 44, 'rgba(58,56,54,0.24)'); blob(380, 120, 60, 30, 'rgba(66,64,62,0.22)'); blob(290, 440, 40, 44, 'rgba(120,114,102,0.35)');
    for (let i = 0; i < 26; i++) crack(r() * N, r() * N, r() * 6, 8, 1, 'rgba(38,35,32,0.62)', 1.1);
    for (let i = 0; i < 4; i++) crack(r() * N, r() * N, i % 2 ? 1.57 : 0.1, 22, 2.0, 'rgba(30,29,30,0.55)', 0.8); // tar snakes
  }];
  spec[BRICK] = ['#b27a66', 0.14, 0.22, 0.08, () => { // herringbone would shimmer at speed; plain courses hold up
    const nx = 32, ny = 64, w = N / nx, l = N / ny;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const t = r(); x.fillStyle = t < 0.33 ? 'rgba(210,150,128,0.35)' : t < 0.6 ? 'rgba(96,48,44,0.30)' : 'rgba(180,110,96,0.15)'; x.fillRect(i * w + (j % 2 ? w / 2 : 0), j * l, w - 1.4, l - 1.2); }
    x.fillStyle = 'rgba(70,48,44,0.35)'; for (let j = 0; j < ny; j++) x.fillRect(0, j * l - 0.6, N, 1.2);
  }];
  spec[EDGE] = ['#7a7771', 0.20, 0.20, 0.08, () => {
    const c = N / 4, p = (v) => v * M;
    x.fillStyle = '#97948d'; x.fillRect(c, 0, c, N); // pale shoulder
    for (const o of [0, c]) for (let z = 0; z < N; z += Z * 0.3) { x.fillStyle = o ? 'rgba(40,38,36,0.34)' : 'rgba(18,18,20,0.5)'; x.fillRect(o + p(0.38), z, p(0.42), Z * 0.16); x.fillStyle = 'rgba(200,200,200,0.12)'; x.fillRect(o + p(0.38), z + Z * 0.16, p(0.42), Z * 0.05); }
    x.fillStyle = '#75726c'; x.fillRect(2 * c, 0, c, N); x.fillStyle = '#9c988f'; x.fillRect(2 * c + p(0.52), 0, c, N); x.fillStyle = 'rgba(40,38,36,0.5)'; x.fillRect(2 * c + p(0.5), 0, 2, N); for (let i = 0; i < 5; i++) x.fillRect(2 * c + p(0.52), (i * N) / 5, c, 1.6); // gutter pan
    for (const z of [90, 346]) { x.fillStyle = '#26272b'; x.fillRect(2 * c + p(0.68), z, p(0.44), 26); x.fillStyle = '#77787b'; for (let i = 0; i < 6; i++) x.fillRect(2 * c + p(0.7) + i * p(0.07), z + 2, 2, 22); } // storm drain
    x.fillStyle = '#7b766c'; x.fillRect(3 * c, 0, c, N); for (let z = 0; z < N; z += 3) { const w = p(0.55 + 0.35 * field[((z * k) | 0) * size + 9] + r() * 0.12); x.fillStyle = r() < 0.5 ? '#8a7a5c' : '#7d6d50'; x.fillRect(3 * c + w, z, c, 3); } // broken edge and sand
  }];
  spec[WALK] = ['#c2bcb3', 0.10, 0.18, 0.08, () => { x.strokeStyle = 'rgba(90,82,78,0.55)'; x.lineWidth = 1.6; const w = N / 5; for (let i = 0; i <= 5; i++) { x.beginPath(); x.moveTo(i * w, 0); x.lineTo(i * w, N); x.stroke(); } for (let j = 0; j <= 10; j++) { x.beginPath(); x.moveTo(0, (j * N) / 10); x.lineTo(N, (j * N) / 10); x.stroke(); } for (let i = 0; i < 26; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,250,244,0.12)' : 'rgba(80,72,70,0.08)'; x.fillRect(Math.floor(r() * 5) * w, (Math.floor(r() * 10) * N) / 10, w, N / 10); } }];
  spec[CAST] = ['#b9b5ae', 0.08, 0.30, 0.08, () => { x.fillStyle = 'rgba(60,58,56,0.55)'; for (let i = 0; i < 4; i++) x.fillRect(0, (i * N) / 4, N, 1.8); for (let i = 0; i < 60; i++) { const g = r() * N, h = r() * N; x.fillStyle = 'rgba(66,62,60,0.09)'; x.fillRect(g, h, 20 + r() * 90, 3 + r() * 5); } }];
  spec[PANEL] = ['#bfae9f', 0.10, 0.22, 0.06, () => { x.fillStyle = 'rgba(70,58,52,0.35)'; for (let i = 0; i < N; i += 17) x.fillRect(i, 0, 3, N); x.fillStyle = 'rgba(255,240,226,0.22)'; for (let i = 5; i < N; i += 17) x.fillRect(i, 0, 3, N); x.fillStyle = 'rgba(60,50,46,0.7)'; for (let i = 0; i < 3; i++) x.fillRect(0, (i * N) / 3, N, 2.4); }];
  spec[PLAIN] = ['#e6e6e6', 0.05, 0, 0.8, () => {}];
  for (let l = 0; l < layers; l++) {
    const [base, g, b, polish, draw] = spec[l], o = l * size * size * 4;
    x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = base; x.fillRect(0, 0, N, N); draw(); x.setTransform(1, 0, 0, 1, 0, 0);
    const d = x.getImageData(0, 0, size, size).data;
    for (let i = 0, n = size * size; i < n; i++) {
      const f = field[(i + l * 7919) % n], m = l === PLAIN ? 1 + (grain[i] * g) : 1 + grain[i] * g + (f - 0.5) * b * 2, j = o + i * 4;
      if (l === PLAIN) { const v = clamp(d[i * 4] * m, 0, 255); out[j] = v; out[j + 1] = v; out[j + 2] = v; }
      else { out[j] = clamp(d[i * 4] * m, 0, 255); out[j + 1] = clamp(d[i * 4 + 1] * m, 0, 255); out[j + 2] = clamp(d[i * 4 + 2] * m, 0, 255); }
      out[j + 3] = clamp((l === PLAIN ? f : polish * (0.6 + 0.8 * f) + grain[i] * 0.05) * 255, 0, 255); // the plain layer keeps the blotches here
    }
  }
  const t = new THREE.DataArrayTexture(out, size, size, layers);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}
