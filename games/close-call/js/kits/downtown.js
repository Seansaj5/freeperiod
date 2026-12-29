// Downtown Miami and everything on its loop: Biscayne Boulevard, the arts district, the painted warehouses, the elevated
// expressway, the banks of Brickell, the port and the interchange. Where the buildings stand is worked out in downtown-plan.js,
// what they look like comes from Blender (art/city_downtown*.py).
import * as THREE from 'three';
import { has, model, want } from '../assets.js';
import { Faces, S } from '../surface.js';
import { coastAt } from '../land.js';
import { CHUNK } from '../city.js';
import { hash } from '../util.js';
import { Field, cityUniforms, plainBox, sign, signMaterial, updateLit } from './downtown-mass.js';
import { blade, board, fillRects, logo, mural, muralSheet, shop, signSheet } from './downtown-art.js';
import { SIZE, TALL, layout, mover, sights } from './downtown-plan.js';
import { Movers, signsOf } from './downtown-sights.js';
import { SCENES, compose } from './downtown-street.js';

// What stands on the pavement, and what fills the open ground, in each district. Next to each other in the list is next to each other in the street.
const PAVEMENT = {
  downtown: ['cafe', 'stroll', 'stop', 'green', 'kiosk', 'rest', 'sign', 'bikes'], arts: ['rest', 'cafe', 'bikes', 'sign', 'stroll', 'green', 'works', 'kiosk'],
  wynwood: ['stroll', 'bikes', 'cafe', 'sign', 'works', 'rest'], brickell: ['fig', 'cafe', 'stop', 'fig', 'stroll', 'green', 'fig', 'sign', 'rest'],
};
const GROUND = {
  downtown: ['garden', 'basin', 'grove', 'pavilion', 'sculpture', 'garden', 'play', 'grove'], arts: ['sculpture', 'garden', 'court', 'pavilion', 'grove', 'basin', 'garden'], wynwood: ['trucks', 'walls', 'bar', 'yard', 'walls', 'court', 'parking'],
  express: ['house0', 'house1', 'flats0', 'house2', 'house1', 'flats1', 'house0', 'fuel', 'house2', 'motel'], brickell: ['basin', 'garden', 'parking', 'grove', 'pavilion', 'garden'], port: ['rigs', 'cargo', 'yard', 'rigs', 'cargo'],
  interchange: ['oasis', 'pond', 'grove', 'oasis', 'fuel', 'grove', 'pond', 'motel'],
};
const DEPTH = { downtown: 4, arts: 4, wynwood: 2, express: 2, brickell: 4, port: 3, interchange: 3 }; // how many lots deep the open ground is dressed
// radius kept free of lots round the things that have no entry in SIZE
const BULK = { plaza: 36, arena: 50, beacon: 28, wheel: 34, halls: 45, museum: 34, shell: 28, fountain: 15, docks: 30, station: 20, column: 2.5, ballpark: 104, stack0: 16, stack1: 16, straddle: 8, crane: 30, liner: 60, freighter: 60, tanks: 32, terminal: 46, dock: 32 };
// [near, mid, reach, size, plain box]: metres up to which the fine, the middle and the simple model are drawn
const SMALL = { fountain: [60, 170, 420, 15], docks: [70, 220, 900, 32], track: [0, 150, 1200, 14], column: [0, 150, 900, 3], station: [70, 240, 1200, 21], shell: [70, 220, 700, 30], stack0: [55, 170, 1500, 16], stack1: [55, 170, 1500, 16], straddle: [60, 170, 800, 7], plaza: [60, 170, 900, 46] };
const BIG = { liner: [150, 420, 4000, 142], freighter: [110, 380, 3400, 108], ballpark: [120, 420, 3000, 104], arena: [90, 340, 3000, 50], beacon: [90, 340, 3600, 28], halls: [80, 320, 2600, 44], museum: [80, 300, 2200, 36], market: [70, 260, 1500, 38], wheel: [80, 260, 2400, 34], crane: [110, 420, 3600, 60], terminal: [80, 300, 2200, 48], tanks: [70, 260, 1800, 32], dock: [70, 260, 1800, 32] };
const HOMES = ['homes0', 'homes1', 'low0', 'low1', 'mid0', 'mid1', 'high0'];
const TREES = { oak: 0.42, almond: 0.4, poinciana: 0.42, banyan: 0.5, date_palm: 0.3, sabal: 0.3, cypress: 0.3 }; // kind: width of the stand-in trunk
const DIR = new THREE.Vector3();
// Paving beyond the first 2.7 m, which the road brings along: [from, to, colour, kind], metres from the kerb.
const STONE = [[2.66, 4.5, 0xa99f92, S.STONE], [4.5, 4.8, 0x6f675f, S.STONE], [4.8, 9.6, 0xc3bbae, S.CONCRETE], [9.6, 9.9, 0x6f675f, S.STONE], [9.9, 13.6, 0xb1a798, S.STONE]];
const PAVING = { downtown: STONE, arts: STONE, brickell: [[2.66, 4.4, 0x8f8a84, S.STONE], [4.4, 4.7, 0xd6cfc2, S.STONE], [4.7, 9.6, 0xb9b2a7, S.STONE], [9.6, 9.9, 0xd6cfc2, S.STONE], [9.9, 13.6, 0x9f988e, S.STONE]], wynwood: [[2.66, 4.4, 0x9d6e5a, S.BRICK], [4.4, 11.4, 0xa9a49b, S.CONCRETE]] };

export class Downtown {
  static kits = ['downtown', 'arts', 'wynwood', 'express', 'brickell', 'port', 'interchange'];

  constructor(ctx) {
    this.x = ctx; this.jobs = []; this.waiting = [];
    const u = (this.u = cityUniforms(ctx.w.skyMat.uniforms)), rects = [], reach = ctx.graphics.sceneryScale;
    const sheets = [ctx.tex(signSheet(ctx, rects, this.jobs)), ctx.tex(muralSheet(ctx, rects, this.jobs))];
    this.signs = signMaterial(ctx, sheets, fillRects(rects), u);
    const F = (this.field = new Field(ctx.group, ctx.leaf, ctx.hi ? 1000 : 560)), k = reach, far = ctx.hi ? 1 : 0.62;
    const add = (name, [near, mid, r, size], box) => F.model(name, { near: ctx.hi ? near * k : 0, mid: mid * (ctx.hi ? Math.min(k, 1.5) : 0.55), reach: r * far, size, box });
    for (const [name, [w, d]] of Object.entries(SIZE)) { const tall = TALL.includes(name); add(name, tall ? [88, 280, 4000, 23] : [78, 230, 1700, 22], [w * 1.7, tall ? 150 : 12, d * 1.5]); }
    for (const name of HOMES) add(name, [70, 230, name === 'high0' ? 3200 : 1900, 47], [58, name === 'high0' ? 50 : 10, 58]);
    for (const [name, v] of Object.entries({ ...SMALL, ...BIG })) add(name, v, [v[3], 10, v[3]]);
    this.buildScenes(reach);
    this.trees = Object.fromEntries(Object.entries(TREES).map(([name, w]) => { const p = ctx.pool(plainBox(w, 6, w), ctx.leaf, 34, false, 760); ctx.dress(p, 'plants', name, 40, 105); return [name, p]; }));
    this.small = ctx.pool(new THREE.PlaneGeometry(1, 1), this.signs, 40, true, 420); this.large = ctx.pool(new THREE.PlaneGeometry(1, 1), this.signs, 16, true, 1500); this.small.m.userData.noShadow = this.large.m.userData.noShadow = true;
    this.busy = new Map(); this.placed = [];
    const put = (...a) => this.put(...a), line = mover(ctx.city, put); this.lines = line.lines;
    layout(ctx.city, put, [...sights(ctx.city, put), ...line.keep]);
    want('downtown').then(() => this.open());
  }

  /** The models are here: make the city out of them. */
  async open() {
    const { x } = this; if (x.disposed) return;
    const get = (name, level) => (has('downtown', name) ? model('downtown', name, level) : null), pause = () => new Promise((r) => setTimeout(r, 0));
    await this.field.open(get, pause); if (x.disposed) return;
    if (has('downtown', 'car')) { this.movers = new Movers(x.group, x.leaf, this.lines, this.field.models.get('wheel').items[0]); }
    this.hangAll(); this.standIns();
  }

  // ---------------------------------------------------------------- buildings

  put(name, x, y, z, ry, sx, sy, sz, color, how = {}) {
    this.x.fairy.set('downtown', 'downtown/' + name, x, y, z, ry, sz, sx, sy); // on roofs and in beer gardens, for good
    const F = this.field; F.add(name, x, y, z, ry, sx, sy, sz, color); const m = F.models.get(name); if (!m) return;
    if (name === 'market') for (const e of [-20, 20]) this.hold(x + e * Math.cos(ry), z - e * Math.sin(ry), 22);
    if (SIZE[name]) { const [w, d, , f = d] = SIZE[name], o = (f - d) / 2; this.hold(x + o * Math.sin(ry), z + o * Math.cos(ry), 0, ry, w * sx, ((f + d) / 2) * sz); } else if (HOMES.includes(name)) this.hold(x, z, 0, ry, 34, 34); else this.hold(x, z, BULK[name] || 0);
    if (name !== 'track' && name !== 'column' && name !== 'plaza') this.placed.push({ name, x, y, z, ry, sx, sy, sz, front: !!how.front, deep: !!how.deep });
  }
  /** Signs of everything that never moves, in one mesh. */
  hangAll() {
    const list = [];
    for (const o of this.placed) {
      const c = Math.cos(o.ry), s = Math.sin(o.ry), n = Math.floor(hash(731, o.x | 0, o.z | 0) * 997);
      this.hang(o.name, n, (a, b, d, turn, w, h, pic, reach) => { if (o.deep && reach < 900) return; list.push({ x: o.x + a * o.sx * c + d * o.sz * s, y: o.y + b * o.sy, z: o.z - a * o.sx * s + d * o.sz * c, turn: o.ry + turn, w, h, pic, reach }); });
    }
    const m = (this.hung = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), this.signs, Math.max(1, list.length))); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3 + 3), 3); m.frustumCulled = false; m.count = 0; m.userData.noShadow = true;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
    for (const t of list) t.m = M.compose(P.set(t.x, t.y, t.z), Q.setFromAxisAngle(UP, t.turn), Z.set(t.w, t.h, 1)).toArray(new Float32Array(16));
    this.list = list; this.at = new THREE.Vector3(1e9, 0, 0); this.way = new THREE.Vector3(); this.x.group.add(m);
  }
  showSigns(eye, dir) {
    const m = this.hung; if (!m || (this.at.distanceToSquared(eye) < 64 && this.way.dot(dir) > 0.98)) return;
    this.at.copy(eye); this.way.copy(dir); let n = 0;
    for (const t of this.list) { const dx = t.x - eye.x, dz = t.z - eye.z, d2 = dx * dx + dz * dz; if (d2 > t.reach * t.reach) continue; const f = dx * dir.x + dz * dir.z; if (d2 > 3600 && f < 0.3 * Math.sqrt(d2) && f > -0.6 * Math.sqrt(d2)) continue; m.instanceMatrix.array.set(t.m, n * 16); t.pic.toArray(m.instanceColor.array, n++ * 3); }
    m.count = n; for (const [a, w] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * w); a.needsUpdate = true; }
  }
  /** Signs of a model, through at(x, y, z, turn, width, height, picture, reach). */
  hang(name, n, at) {
    signsOf(name).forEach(([a, b, d, turn, w, h, kind], k) => {
      if (kind === 'board') at(a, b, d, turn, w, h, sign(board(n + k * 5), 1, 0), 1500);
      else if (kind === 'logo') at(a, b, d, turn, w, w / 5.33, sign(logo(n), 1.1, 1), w > 10 ? 1500 : 500);
      else if (kind === 'blade') at(a, b, d, turn, w, h, sign(blade(n), 1, 0), 600);
      else if (kind === 'mural') at(a, b, d, turn, w, h, sign(mural(n + k * 5), 1, 2), 700);
      else at(a, b, d, turn, w, h, sign(shop(n + k * 3), 1, 0), 420);
    });
  }
  /**
   * The ray tracer reads the city chunk by chunk from the pools. The buildings are not in one, so for each design there is a
   * list that looks like a pool, is never drawn, and holds what stands beside a stretch of road.
   */
  standIns() {
    const { x } = this; if (!x.graphics.rays) return;
    const road = x.city.byId.downtown, near = new Map();
    for (const m of this.field.used) for (const t of m.items) {
      let best = 190 * 190, at = -1; for (let s = 0; s < road.len; s += 16) { const d = (road.xs[s] - t.x) ** 2 + (road.zs[s] - t.z) ** 2; if (d < best) { best = d; at = s; } }
      if (at >= 0) { const c = Math.floor(at / CHUNK); if (!near.has(c)) near.set(c, new Map()); const l = near.get(c); if (!l.has(m)) l.set(m, []); l.get(m).push(t); }
    }
    this.near = near; this.ghosts = new Map();
    for (const m of this.field.used) {
      const g = model('downtown', m.name, 0); if (!g) continue; let per = 0; for (const l of near.values()) per = Math.max(per, l.get(m)?.length || 0); if (!per) continue;
      const slots = this.small.used.length, ghost = { per, maxSq: 9e9, m: { geometry: g, material: x.leaf }, near: null, far: null, source: new Float32Array(per * slots * 16), tints: new Float32Array(per * slots * 3).fill(1), used: new Int32Array(slots), clear(slot) { this.used[slot] = 0; }, update() {}, dispose() {} };
      this.ghosts.set(m, ghost); x.pools.push(ghost);
    }
    for (const c of x.w.chunks?.values?.() || []) this.shadowOf(c);
  }
  /** Fill the stand-ins of one chunk. */
  shadowOf(c) {
    if (!this.ghosts || c.road.id !== 'downtown') return;
    for (const [m, list] of this.near.get(c.i) || []) { const g = this.ghosts.get(m); if (!g) continue; g.used[c.slot] = list.length; list.forEach((t, k) => { const i = c.slot * g.per + k; g.source.set(t.m, i * 16); t.color.toArray(g.tints, i * 3); }); }
  }

  // ---------------------------------------------------------------- street level

  buildScenes(reach) {
    const { x } = this; this.scenes = {};
    for (const [name, def] of Object.entries(SCENES)) {
      const single = !def.close && !def.parts, per = def.per || (def.close ? 5 : 14), far = def.far || (def.close ? 420 : x.hi ? 930 : 640);
      this.scenes[name] = x.pool(plainBox(0.01, 0.01, 0.01), x.leaf, per, true, far);
      this.waiting.push([name, single ? 60 : def.close ? 40 : 46, def.mid || (def.close ? 95 : 130)]);
    }
    Promise.all([want('downtown'), want('street'), want('plants')]).then(() => {
      if (x.disposed) return;
      for (const [name, near, mid] of this.waiting) this.jobs.push(() => {
        const def = SCENES[name], g1 = compose(def, 1); if (!g1) return; const g0 = compose(def, 0) || g1, g2 = x.hi ? compose(def, 2) || g1 : g1;
        const p = this.scenes[name]; p.dress(x.leaf, [g2, g1, g0], near * reach, mid * Math.min(1.4, reach)); if (p.far && def.base !== 'billboard') p.far.userData.noShadow = true; // small things far off
      });
    });
  }
  /** Remember that this ground is taken, on a 64 m grid: a circle, or with w and d a turned rectangle of those half sizes. */
  hold(x, z, r, ry = 0, w = 0, d = 0) {
    if (w) r = Math.hypot(w, d); if (!r) return; const q = [x, z, r, Math.cos(ry), Math.sin(ry), w, d];
    for (let i = Math.floor((x - r) / 64); i <= Math.floor((x + r) / 64); i++) for (let j = Math.floor((z - r) / 64); j <= Math.floor((z + r) / 64); j++) { const k = i * 4096 + j; if (!this.busy.has(k)) this.busy.set(k, []); this.busy.get(k).push(q); }
  }
  taken(x, z, r) {
    for (let i = Math.floor((x - r) / 64); i <= Math.floor((x + r) / 64); i++) for (let j = Math.floor((z - r) / 64); j <= Math.floor((z + r) / 64); j++) for (const q of this.busy.get(i * 4096 + j) || []) {
      const dx = x - q[0], dz = z - q[1]; if (dx * dx + dz * dz >= (q[2] + r) ** 2) continue; if (!q[5]) return true;
      const a = Math.max(0, Math.abs(dx * q[3] - dz * q[4]) - q[5]), b = Math.max(0, Math.abs(dx * q[4] + dz * q[3]) - q[6]); if (a * a + b * b < r * r) return true;
    }
    return false;
  }
  tree(c, kind, x, y, z, k, t) { const p = this.trees[kind]; if (p) p.add(c.slot, x, y - 0.06, z, t * 6.28, k, k * (0.92 + t * 0.16), k); else this.x.palms.add(c.slot, x, y - 0.12, z, t * 6.28, k, k, k); }
  /** One street scene at a world position. */
  scene(c, name, x, y, z, ry, color = 0xffffff, k = 1) {
    const def = SCENES[name]; this.scenes[name].add(c.slot, x, y, z, ry, k, k, k, 0, color); const C = Math.cos(ry), D = Math.sin(ry), id = hash(733, x | 0, z | 0);
    if (this.x.crowd) { if (def.base) this.x.crowd.takes(c.slot, def.base, x, y, z, ry, 0, k); for (const [n, a, d, turn, scale, tint, h] of def.parts || []) this.x.crowd.takes(c.slot, n, x + k * (a * C + d * D), y + h * k, z + k * (d * C - a * D), ry + turn, tint, k * scale); }
    for (const [kind, a, d, scale] of def.trees || []) this.tree(c, kind, x + a * C + d * D, y, z + d * C - a * D, scale * k, (id * 7 + a * 0.13 + 9) % 1);
    this.x.fairy.set(c.slot, 'downtown/' + def.base, x, y, z, ry, k);
    this.hang(def.base, Math.floor(id * 997), (a, b, d, turn, w, h, pic, reach) => (reach > 800 ? this.large : this.small).add(c.slot, x + k * (a * C + d * D), y + k * b, z + k * (d * C - a * D), ry + turn, k * w, k * h, 1, 0, pic));
  }

  /** Where people walk (js/crowd.js): both pavements. The quays have those who stand there. */
  ways(c, kitAt) {
    const { crowd } = this.x, busy = { downtown: 8, arts: 8, wynwood: 19, brickell: 9 }[c.zone.kit] || 5; if (!crowd || c.road.id !== 'downtown') return;
    for (const side of [-1, 1]) crowd.walk(c, side, 0.5, 4.7, 0.02, { kerb: -1, busy, where: (s) => !!PAVEMENT[kitAt(s)] });
  }
  /** Stone, bands and kerbed tree beds from where the road's own pavement ends to the front doors. lots: stretches where a lot begins at 5 m. */
  pave(c, lots, beds) {
    const { road, s0, length } = c, q = {}, F = new Faces(), n = Math.max(1, Math.round(length / 8)), d = length / n, p = (s, side, o) => { const y = c.ground(s, side, o) + 0.045, q = road.toWorld(s, side * (road.wallAt(s, side) + o), {}); return [q.x - c.base.x, y, q.z - c.base.z]; };
    for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
      const a = s0 + i * d, b = a + d, m = (a + b) / 2, L = PAVING[road.districtAt(m).kit]; if (!L || road.isDeck(a) || road.isDeck(b) || road.id !== 'downtown') continue;
      const room = Math.min(road.roomAt(a, side), road.roomAt(b, side)) * 0.5, most = Math.min(lots(m, side) ? 4.9 : L[L.length - 1][1], room);
      if (!c.free(m, side, 3.6, 0.8, 4)) continue;
      let wide = most < 6 || c.free(m, side, 9, 4, 4) ? most : 5; if (wide > 13) { c.spot(m, side, 20, q); if (this.taken(q.x, q.z, 1)) wide = Math.min(19.5, room); } // up to the doorstep
      for (const [o0, o1, col, kind] of L) { const e = o1 === L[L.length - 1][1] ? wide : Math.min(o1, wide); if (e - o0 < 0.2) break; const A = p(a, side, o0), B = p(b, side, o0), C = p(b, side, e), D = p(a, side, e); if (side > 0) F.quad(A, D, C, B, col, kind); else F.quad(A, B, C, D, col, kind); }
    }
    // the port is concrete from the barrier to the quay
    if (road.id === 'macarthur') for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
      const a = s0 + i * d, b = a + d, m = (a + b) / 2; if (road.districtAt(m).kit !== 'port' || m > 2560 || road.isDeck(a) || road.isDeck(b)) continue;
      const room = Math.min(road.roomAt(a, side), road.roomAt(b, side)); let from = 0.45;
      for (const to of [6, 18, 32, 46]) { const e = Math.min(to, room); if (e - from < 1) break; road.toWorld(m, side * (road.wallAt(m, side) + e), q); if (coastAt(q.x, q.z) < 6 || !c.free(m, side, (from + e) / 2, (e - from) / 2, 1)) break; const A = p(a, side, from), B = p(b, side, from), C = p(b, side, e), D = p(a, side, e); if (side > 0) F.quad(A, D, C, B, 0x8d8a83, S.CONCRETE); else F.quad(A, B, C, D, 0x8d8a83, S.CONCRETE); from = e; }
    }
    for (const [s, side] of beds) { // a bed of earth with a stone rim round each tree by the kerb
      const q = (u, o, y) => { const v = p(s + u, side, o); v[1] += y; return v; }, r = 0.85, e = 1.02, o = 1.62, f = (A, B, C, D, col, kind) => (side > 0 ? F.quad(A, D, C, B, col, kind) : F.quad(A, B, C, D, col, kind));
      f(q(-e, o - e, 0.03), q(e, o - e, 0.03), q(e, o + e, 0.03), q(-e, o + e, 0.03), 0xd2c9ba, S.STONE); f(q(-r, o - r, 0.045), q(r, o - r, 0.045), q(r, o + r, 0.045), q(-r, o + r, 0.045), 0x4e4032, S.SAND);
    }
    if (F.size) { const m = new THREE.Mesh(F.geometry(), this.x.skin); m.userData.reach = 760; m.userData.noShadow = true; c.meshes.push(m); }
  }

  fill(c) {
    const { x } = this, { road, s0, length } = c, p = {}, q = {}, face = (side) => p.h + (side * Math.PI) / 2, kitAt = (s) => road.districtAt(s).kit, low = x.graphics.sceneryScale < 1;
    this.shadowOf(c);
    // open ground: lots of 20 m, row behind row, wherever no building stands
    const N = Math.max(1, Math.round(length / 22.86)), step = length / N, open = new Set();
    for (let i = 0; i < N; i++) for (const side of [-1, 1]) {
      const s = s0 + (i + 0.5) * step, kit = road.id === 'macarthur' && s > 2600 ? 'downtown' : kitAt(s), list = GROUND[kit]; if (!list) continue; // where the causeway comes ashore it is park, not port
      for (let row = 0; row < Math.min(DEPTH[kit], low ? 2 : 9); row++) {
        const out = 15 + row * 21.5, t = c.rnd();
        c.spot(s, side, out, p); if (coastAt(p.x, p.z) < 37 || this.taken(p.x, p.z, 9.5) || !c.free(s, side, out, 9.5, 14)) continue;
        road.toWorld(s + step, side * (road.wallAt(s, side) + out), q); if (Math.hypot(q.x - p.x, q.z - p.z) < 20 && i % 2) continue; // the inside of a bend is shorter
        let name = list[(c.i * 5 + i + row * 4 + (side > 0 ? 3 : 0) + (t < 0.2 ? 1 : 0)) % list.length];
        if (name === 'motel' && (row === 0 || this.taken(p.x, p.z, 21) || !c.free(s, side, out, 21, 14))) name = kit === 'express' ? 'house0' : 'oasis';
        this.scene(c, name, p.x, Math.max(p.y, 3.02), p.z, face(side) + (kit === 'express' && row === 0 ? Math.PI : 0)); if (name === 'motel') row++; if (!row) open.add(i * 2 + (side > 0 ? 1 : 0)); // homes turn their gardens to the expressway
      }
    }
    const lotAt = (s, side) => open.has(Math.min(N - 1, Math.max(0, Math.floor((s - s0) / step))) * 2 + (side > 0 ? 1 : 0)), beds = [];
    // the pavement: a row of palms by the kerb, and one scene after another behind them
    for (let i = 0, n = Math.max(1, Math.round(length / (low ? 27 : 20))), d = length / n; i < n; i++) for (const side of [-1, 1]) {
      const s = s0 + (i + 0.5) * d, kit = kitAt(s), t = c.rnd(); if (!PAVEMENT[kit] || road.isDeck(s) || !c.free(s, side, 2, 1, 4) || (kit === 'wynwood' && i % 2)) continue;
      const k = 0.86 + t * 0.34, at = s + (t - 0.5) * 2; c.spot(at, side, 1.65, p); x.palms.add(c.slot, p.x, p.y - 0.15, p.z, t * 6.28, k, k, k); beds.push([at, side]);
      if ((kit === 'brickell' || kit === 'arts') && (c.i * 3 + i + (side > 0 ? 2 : 0)) % 4 === 0) x.fairy.trunk(c.slot, x.palms.last);
    }
    for (let i = 0, n = Math.max(1, Math.round(length / (low ? 40 : 20))), d = length / n; i < n; i++) for (const side of [-1, 1]) {
      const s = s0 + (i + 0.5) * d, kit = kitAt(s), list = PAVEMENT[kit]; if (!list || road.isDeck(s)) continue;
      const fits = (e) => { const at = s + e; if (lotAt(at, side) || !c.free(at, side, 5.6, 2.6, 8)) return false; c.spot(at, side, 5.7, q); return !this.taken(q.x, q.z, 1); };
      if (!fits(0) || !fits(-7.4) || !fits(7.4)) continue;
      c.spot(s, side, 5.7, p); this.scene(c, list[(c.i * 5 + i + (side > 0 ? 3 : 0)) % list.length], p.x, p.y + 0.05, p.z, face(side));
    }
    this.pave(c, lotAt, beds); this.ways(c, kitAt);
    // the promenade along the bay
    if (road.id === 'downtown') for (let s = s0 + 10; s < c.s1; s += 20.4) { const kit = kitAt(s); if (!DEPTH[kit] || road.isDeck(s)) continue; for (let out = 34; out < 150; out += 2) { road.toWorld(s, road.wallAt(s, 1) + out, p); const e = coastAt(p.x, p.z); if (e > 16) continue; if (e > 9 && !this.taken(p.x, p.z, 2.5) && c.free(s, 1, out, 4, 8)) { const gx = coastAt(p.x + 3, p.z) - coastAt(p.x - 3, p.z), gz = coastAt(p.x, p.z + 3) - coastAt(p.x, p.z - 3); this.scene(c, 'quay', p.x, 3.05, p.z, Math.atan2(gx, gz)); } break; } }
    // beside the expressway: what reaches up to the deck
    for (let i = 0, n = Math.max(1, Math.round(length / 40)), d = length / n; i < n; i++) for (const side of [-1, 1]) {
      const s = s0 + (i + (side < 0 ? 0.25 : 0.75)) * d, kit = road.id === 'macarthur' && s > 2560 ? '' : kitAt(s), t = c.rnd(), u = c.rnd(), deck = road.isDeck(s); if (!deck && kit !== 'interchange' && kit !== 'port') continue;
      const up = road.elev(s) - 3.05, y = 3.05 + Math.max(0, up - 5);
      if (kit === 'express' || kit === 'wynwood' || kit === 'brickell') {
        if (kit === 'brickell' || s > 6560 && s < 7010) { if (c.free(s, side, 5, 1.6, 30)) { c.spot(s, side, 5, p); this.scene(c, 'pylon', p.x, p.y, p.z, face(side)); } continue; }
        const what = (Math.round(s / 40) + (side > 0 ? 2 : 0)) % 4, out = 10.5;
        if (what < 2 && c.free(s, side, out, 3.4, 26)) { c.spot(s, side, out, p); if (!this.taken(p.x, p.z, 3)) this.scene(c, 'billboard', p.x, y, p.z, face(side) + side * 1.02); }
        for (const e of what > 1 ? [-10, 8] : [14]) if (c.free(s + e, side, 4.5, 1.2, 20)) { c.spot(s + e, side, 4.5 + t * 2, p); const k = 1.55 + (e > 0 ? u : t) * 0.45; x.palms.add(c.slot, p.x, p.y - 0.2, p.z, u * 6.28, k, k, k); }
      } else {
        if ((i + (side > 0)) % 2 === 0 && c.free(s, side, 6, 1.4, 32)) { c.spot(s, side, 6, p); if (!this.taken(p.x, p.z, 1)) this.scene(c, 'mast', p.x, p.y, p.z, face(side)); }
        for (const e of kit === 'port' ? [-12, 0, 12] : [[-12, -2], [], [4, 14]][i % 3]) if (c.free(s + e, side, 4, 1, 12)) { c.spot(s + e, side, 3.6 + t * 1.5, p); const k = 0.9 + u * 0.5 + Math.max(0, up) * 0.06; if (!this.taken(p.x, p.z, 1)) x.palms.add(c.slot, p.x, p.y - 0.2, p.z, (u + e) * 6.28, k, k, k); }
        if (kit === 'interchange' && i % 3 === 1 && c.free(s, side, 11, 3.4, 26)) { c.spot(s, side, 11, p); if (!this.taken(p.x, p.z, 4)) this.scene(c, 'billboard', p.x, Math.max(p.y, 3) + Math.max(0, up - 5), p.z, face(side) + side * 1.02); }
      }
    }
  }

  tick(time, cam) {
    updateLit(this.u);
    if (this.jobs.length) this.jobs.shift()();
    const dir = cam.getWorldDirection(DIR); this.field.update(cam.position, dir); this.showSigns(cam.position, dir);
    this.movers?.tick(time, cam.position);
  }
  dispose() { this.field.dispose(); this.movers?.dispose(); this.hung?.dispose(); }
}
