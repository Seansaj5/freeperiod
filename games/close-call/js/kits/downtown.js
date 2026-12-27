// Downtown Miami and everything on its loop: Biscayne Boulevard, the arts district, the painted warehouses, the elevated
// expressway, the banks of Brickell, the port and the interchange. See downtown-plan.js for where the buildings stand.
import * as THREE from 'three';
import { hash } from '../util.js';
import { Field, GLOW, Mass, PLAIN, cityMaterial, cityUniforms, rect, sign, signMaterial, updateLit } from './downtown-mass.js';
import { blade, board, fillRects, logo, mural, muralSheet, roomSheet, shop, signSheet } from './downtown-art.js';
import { TOWERS } from './downtown-towers.js';
import { BLOCKS, LOW } from './downtown-blocks.js';
import { SIGHTS, TRACK, cabin, car, rim } from './downtown-sights.js';
import { SIZE, layout, mover, sights } from './downtown-plan.js';
import { SCENES } from './downtown-street.js';
import { coastAt } from '../land.js';

// What stands on the pavement, and what fills the open ground, in each district. Next to each other in the list is next to each other in the street.
const PAVEMENT = { downtown: ['walk0', 'walk1', 'walk3', 'walk2'], arts: ['walk0', 'walk1', 'walk2', 'walk3'], wynwood: ['walk1', 'walk3', 'walk1', 'walk2'], brickell: ['walk4', 'walk1', 'walk4', 'walk2'] };
const GROUND = {
  downtown: ['garden', 'basin', 'grove', 'pavilion', 'boulders', 'garden', 'play', 'grove'], arts: ['boulders', 'garden', 'hoops', 'pavilion', 'grove', 'court', 'garden'], wynwood: ['trucks', 'walls', 'bar', 'hoops', 'walls', 'court', 'yard'],
  express: ['parking', 'fuel', 'yard', 'motel'], brickell: ['basin', 'garden', 'parking', 'grove', 'pavilion', 'garden'], port: ['rigs', 'cargo', 'yard', 'rigs', 'cargo'], interchange: ['oasis', 'pond', 'banks', 'grove', 'oasis', 'fuel', 'banks', 'motel'],
};
const DEPTH = { downtown: 4, arts: 4, wynwood: 2, express: 2, brickell: 4, port: 3, interchange: 3 }; // how many lots deep the open ground is dressed
const ONE = new Set(['track', 'column', 'station', 'gallery', 'shed', 'vault', 'depot', 'dock']); // simple enough to need no lighter model
const LIGHT = new Set(['garden', 'grove', 'quay', 'trucks', 'walk1']); // these have a light model on every setting, the rest only where triangles are short
const BULK = { low0: 37, low1: 37, low2: 37, mid0: 37, mid1: 37, high0: 37, high1: 37, plaza: 36, arena: 50, beacon: 28,  wheel: 34, halls: 45, museum: 34, shell: 28, fountain: 15, docks: 30, station: 20, column: 2.5, ballpark: 104, stack0: 16, stack1: 16, stack2: 16, crane: 30, liner: 60, freighter: 60, tanks: 32, terminal: 46, dock: 32 };
const DIR = new THREE.Vector3(), M = new THREE.Matrix4();

export class Downtown {
  static kits = ['downtown', 'arts', 'wynwood', 'express', 'brickell', 'port', 'interchange'];

  constructor(ctx) {
    this.x = ctx; this.jobs = []; this.info = {};
    const u = (this.u = cityUniforms(ctx.w.skyMat.uniforms)), rects = [], reach = ctx.graphics.sceneryScale;
    const rooms = roomSheet(ctx, this.jobs); ctx.texs.push(rooms); // not ctx.tex: it holds numbers, not colours
    this.mat = cityMaterial(ctx, rooms, u);
    const sheets = [ctx.tex(signSheet(ctx, rects, this.jobs)), ctx.tex(muralSheet(ctx, rects, this.jobs))];
    this.signs = signMaterial(ctx, sheets, fillRects(rects), u);
    const F = (this.field = new Field(ctx.group, this.mat));
    const add = (list, opts) => { for (const [name, fn] of Object.entries(list)) { const one = ONE.has(name), m = new Mass(!one); this.info[name] = fn(m, one) || {}; F.model(name, m.geometry(), { near: one ? null : () => { const q = new Mass(); fn(q, true); return q.geometry(); }, ...opts }); } };
    add(TOWERS, { radius: 190 * reach, reach: 3600, size: 40 }); add(LOW, { radius: 170 * reach, reach: 930, size: 26 }); add(BLOCKS, { radius: 170 * reach, reach: 930, size: 44 });
    const plaza = new Mass(); plaza.pave(rect(68, 68), 0.1, 0xc9bcbe); for (const s of [-1, 1]) for (const t of [-1, 1]) { plaza.palm(s * 30, 0.1, t * 26, 7, s + t); plaza.palm(s * 27, 0.1, t * 31, 6, t); plaza.post(s * 32, 0, t * 12, 0.09, 6, 0x3a4152, PLAIN, 4); plaza.box(s * 32, 6, t * 12, 0.7, 0.2, 0.7, 0xffd9a0, GLOW); }
    F.model('plaza', plaza.geometry(), { reach: 700, size: 44 });
    F.model('sign', new THREE.PlaneGeometry(1, 1), { mat: this.signs, reach: 1500, size: 10 });
    // the port and the big landmarks show across the bay; small things are only drawn close by
    for (const [name, fn] of Object.entries(SIGHTS)) { const small = { fountain: 420, docks: 760, track: 620, column: 420, station: 620, shell: 620, stack0: 1000, stack1: 1000, stack2: 1000, mast: 930 }[name]; add({ [name]: fn }, { radius: (name === 'liner' || name === 'ballpark' ? 380 : /stack/.test(name) ? 110 : 200) * reach, reach: small || 2600, size: { liner: 150, freighter: 110, ballpark: 105 }[name] || 48 }); }
    const crane = F.models.get('crane'); crane.near = () => ctx.library.get('Crane'); crane.nearMat = ctx.surface; crane.radius = 300 * reach;
    // street scenes, and the signs that belong to them
    this.scenes = {}; for (const [name, [fn, per, far, light]] of Object.entries(SCENES)) {
      const m = new Mass(); this.info[name] = fn(m) || {}; const pool = (this.scenes[name] = ctx.pool(m.geometry(), this.mat, per, true, far));
      if (light && (reach < 1 || LIGHT.has(name))) { const q = new Mass(true); fn(q); pool.thin(q.geometry(), this.mat, light * reach); }
    }
    const walk = new Mass(); walk.pave(rect(16.4, 10.6), 0.05, 0xc7b9bd, 0.5); this.walk = ctx.pool(walk.geometry(), this.mat, 24, true, 380);
    const pole = new Mass(); SIGHTS.mast(pole); this.masts = ctx.pool(pole.geometry(), this.mat, 6, true, 930);
    this.small = ctx.pool(new THREE.PlaneGeometry(1, 1), this.signs, 40, true, 400); this.large = ctx.pool(new THREE.PlaneGeometry(1, 1), this.signs, 12, true, 930);
    this.busy = new Map();
    const put = (...a) => this.put(...a), line = mover(ctx.city, put);
    layout(ctx.city, put, [...sights(ctx.city, put), ...line.keep]);
    F.seal((this.mixed = cityMaterial(ctx, rooms, u, 'MERGED')));
    this.moving = cityMaterial(ctx, rooms, u, 'MOVING');
    this.buildMover(line.lines); this.buildWheel();
  }

  buildMover(lines) {
    this.lines = lines; const m = new Mass(); car(m);
    this.cars = new THREE.InstancedMesh(m.geometry(), this.moving, 14); this.cars.frustumCulled = false; this.x.group.add(this.cars);
  }
  /** Trains of two cars: six round the loop, one going back and forth over the boulevard. */
  runTrains(time) {
    let n = 0;
    const [loop, span] = this.lines, set = (path, at) => { const L = path.length, i = Math.floor(at), a = path[((i - 4) % L + L) % L], b = path[((i + 4) % L + L) % L], f = at - i, c = path[(i % L + L) % L], d = path[((i + 1) % L + L) % L]; M.makeRotationY(Math.atan2(b[0] - a[0], b[1] - a[1])).setPosition(c[0] + (d[0] - c[0]) * f, 3.15 + TRACK, c[1] + (d[1] - c[1]) * f); this.cars.setMatrixAt(n++, M); };
    for (let k = 0; k < 6; k++) { const at = time * 13 + (k * loop.path.length) / 6; set(loop.path, at); set(loop.path, at + 12.2); }
    const L = span.path.length - 44, t = (time * 11) % (2 * L), at = 16 + (t < L ? t : 2 * L - t); set(span.path, at); set(span.path, at + 12.2);
    this.cars.count = n; this.cars.instanceMatrix.needsUpdate = true;
  }
  buildWheel() {
    const t = this.field.models.get('wheel').items[0].m, g = (this.wheel = new THREE.Group()), m = new Mass(), q = new Mass(); rim(m); cabin(q);
    g.applyMatrix4(M.fromArray(t)); g.position.y += 31.5; g.updateMatrixWorld(true);
    this.rim = new THREE.Mesh(m.geometry(), this.moving); this.cabs = new THREE.InstancedMesh(q.geometry(), this.moving, 20); this.cabs.frustumCulled = false; g.add(this.rim, this.cabs); this.x.group.add(g);
  }
  turnWheel(time) {
    const a = time * 0.07; this.rim.rotation.z = a;
    for (let k = 0; k < 20; k++) this.cabs.setMatrixAt(k, M.makeTranslation(27 * Math.cos(a + (k * Math.PI) / 10), 27 * Math.sin(a + (k * Math.PI) / 10), 0)); // the cabins hang level all the way round
    this.cabs.instanceMatrix.needsUpdate = true;
  }

  /** A building and its signs. */
  put(name, x, y, z, ry, sx, sy, sz, color, how) {
    const F = this.field, info = this.info[name] || {}, n = Math.floor(hash(731, x | 0, z | 0) * 997), c = Math.cos(ry), s = Math.sin(ry);
    F.add(name, x, y, z, ry, sx, sy, sz, color, 0, !how.deep);
    if (name === 'market') for (const e of [-20, 20]) this.hold(x + e * Math.cos(ry), z - e * Math.sin(ry), 22);
    this.hold(x, z, BULK[name] || (SIZE[name] ? Math.max(...SIZE[name]) * 1.05 : 0));
    const at = (a, b, d, turn, w, h, color, reach = 0) => F.add('sign', x + a * sx * c + d * sz * s, y + b * sy, z - a * sx * s + d * sz * c, ry + turn, w, h, 1, color, reach);
    this.hang(info, n, at);
    if (info.walls && how.front) info.walls.forEach(([a, b, d, turn, w, h], k) => at(a, b, d, turn, w, h, sign(mural(n + k * 5), 1, 2), 560));
  }
  /** Signs of a model, through at(x, y, z, turn, width, height, picture, reach). */
  hang(info, n, at) {
    (info.signs || []).forEach(([a, b, d, turn, w, h, kind], k) => {
      if (kind === 'board') at(a, b, d, turn, w, h, sign(board(n + k * 5), 1, 0), 900);
      else if (kind === 'logo') at(a, b, d, turn, w * 1.1, (w * 1.1) / 5.33, sign(logo(n), 1.15, 1));
      else if (kind === 'blade') at(a, b, d, turn, w, h, sign(blade(n), 1, 0), 520);
      else if (kind === 'mural') at(a, b, d, turn, w, h, sign(mural(n + k * 5), 1, 2), 420);
      else at(a, b, d, turn, w, h, sign(shop(n + k * 3), 1, 0), 420);
    });
  }
  /** Remember that this ground is taken, on a 64 m grid. */
  hold(x, z, r) { if (r) for (let i = Math.floor((x - r) / 64); i <= Math.floor((x + r) / 64); i++) for (let j = Math.floor((z - r) / 64); j <= Math.floor((z + r) / 64); j++) { const k = i * 4096 + j; if (!this.busy.has(k)) this.busy.set(k, []); this.busy.get(k).push([x, z, r]); } }
  taken(x, z, r) { for (let i = Math.floor((x - r) / 64); i <= Math.floor((x + r) / 64); i++) for (let j = Math.floor((z - r) / 64); j <= Math.floor((z + r) / 64); j++) for (const q of this.busy.get(i * 4096 + j) || []) if ((q[0] - x) ** 2 + (q[1] - z) ** 2 < (q[2] + r) ** 2) return true; return false; }
  /** One street scene at a world position. */
  scene(c, name, x, y, z, ry, color = 0xffffff, k = 1) {
    this.scenes[name].add(c.slot, x, y, z, ry, k, k, k, 0, color); const C = Math.cos(ry), S = Math.sin(ry);
    this.hang(this.info[name], Math.floor(hash(733, x | 0, z | 0) * 997), (a, b, d, turn, w, h, pic, reach) => (reach > 800 ? this.large : this.small).add(c.slot, x + k * (a * C + d * S), y + k * b, z + k * (d * C - a * S), ry + turn, k * w, k * h, 1, 0, pic));
  }

  fill(c) {
    const { x } = this, { road, s0, length } = c, p = {}, q = {}, face = (side) => p.h + (side * Math.PI) / 2, kitAt = (s) => road.districtAt(s).kit, hues = [0xffffff, 0xffc9c0, 0xbfe9e2, 0xfdeabc, 0xd4d0f4, 0xffd2e4];
    const tone = () => hues[Math.floor(c.rnd() * hues.length)];
    // open ground: lots of 20 m, row behind row, wherever no building stands
    const N = Math.max(1, Math.round(length / 22.86)), step = length / N, open = new Set();
    for (let i = 0; i < N; i++) for (const side of [-1, 1]) {
      const s = s0 + (i + 0.5) * step, kit = road.id === 'macarthur' && s > 2600 ? 'downtown' : kitAt(s), list = GROUND[kit]; if (!list) continue; // where the causeway comes ashore it is park, not port
      for (let row = 0; row < DEPTH[kit]; row++) {
        const out = 15 + row * 21.5, t = c.rnd(), hue = tone(); if (road.isDeck(s) && kit === 'express') continue;
        c.spot(s, side, out, p); if (coastAt(p.x, p.z) < 37 || this.taken(p.x, p.z, 9.5) || !c.free(s, side, out, 9.5, 14)) continue;
        road.toWorld(s + step, side * (road.wallAt(s, side) + out), q); if (Math.hypot(q.x - p.x, q.z - p.z) < 20 && i % 2) continue; // the inside of a bend is shorter
        let name = list[(c.i * 5 + i + row * 4 + (side > 0 ? 3 : 0) + (t < 0.2 ? 1 : 0)) % list.length];
        if (name === 'motel' && (row === 0 || this.taken(p.x, p.z, 21) || !c.free(s, side, out, 21, 14))) name = 'oasis';
        this.scene(c, name, p.x, Math.max(p.y, 3.02), p.z, face(side), hue); if (name === 'motel') row++; if (!row) open.add(i * 2 + (side > 0 ? 1 : 0));
      }
    }
    // the pavement: slabs, a row of palms by the kerb, and one scene after another behind them
    for (let i = 0, n = Math.max(1, Math.round(length / 16)), d = length / n; i < n; i++) for (const side of [-1, 1]) {
      const s = s0 + (i + 0.5) * d, kit = kitAt(s), t = c.rnd(); if (!PAVEMENT[kit] || road.isDeck(s) || !c.free(s, side, 8, 5.4, 4)) continue;
      c.spot(s, side, 7.9, p); this.walk.add(c.slot, p.x, p.y, p.z, face(side), 1, 1, 1, 0, kit === 'wynwood' ? 0xd9c9cf : t < 0.5 ? 0xffffff : 0xfff2ea);
    }
    for (let i = 0, n = Math.max(1, Math.round(length / (x.graphics.sceneryScale < 1 ? 27 : 20))), d = length / n; i < n; i++) for (const side of [-1, 1]) {
      const s = s0 + (i + 0.5) * d, kit = kitAt(s), t = c.rnd(); if (!PAVEMENT[kit] || road.isDeck(s) || !c.free(s, side, 2, 1, 4) || (kit === 'wynwood' && i % 2)) continue;
      const k = 0.86 + t * 0.34; c.spot(s + (t - 0.5) * 2, side, 1.75, p); x.palms.add(c.slot, p.x, p.y - 0.15, p.z, t * 6.28, k, k, k);
    }
    for (let i = 0, n = Math.max(1, Math.round(length / 32)), d = length / n; i < n; i++) for (const side of [-1, 1]) {
      const s = s0 + (i + 0.5) * d, kit = kitAt(s), list = PAVEMENT[kit], hue = tone(); if (!list || road.isDeck(s)) continue;
      const fits = (e) => { const at = s + e; if (open.has(Math.min(N - 1, Math.max(0, Math.floor((at - s0) / step))) * 2 + (side > 0 ? 1 : 0)) || !c.free(at, side, 5.6, 2.6, 8)) return false; c.spot(at, side, 5.7, q); return !this.taken(q.x, q.z, 1.6); };
      if (!fits(0) || !fits(-10.5) || !fits(10.5)) continue;
      c.spot(s, side, 5.7, p); this.scene(c, list[(c.i * 5 + i + (side > 0 ? 2 : 0)) % list.length], p.x, p.y + 0.06, p.z, face(side), hue);
    }
    // the promenade along the bay
    if (road.id === 'downtown') for (let s = s0 + 10; s < c.s1; s += 20.4) { const kit = kitAt(s); if (!DEPTH[kit] || road.isDeck(s)) continue; for (let out = 34; out < 150; out += 2) { road.toWorld(s, road.wallAt(s, 1) + out, p); const e = coastAt(p.x, p.z); if (e > 16) continue; if (e > 9 && !this.taken(p.x, p.z, 2.5) && c.free(s, 1, out, 4, 8)) { const gx = coastAt(p.x + 3, p.z) - coastAt(p.x - 3, p.z), gz = coastAt(p.x, p.z + 3) - coastAt(p.x, p.z - 3); this.scene(c, 'quay', p.x, 3.05, p.z, Math.atan2(gx, gz), 0xffffff); } break; } }
    // beside the expressway: what reaches up to the deck
    for (let i = 0, n = Math.max(1, Math.round(length / 40)), d = length / n; i < n; i++) for (const side of [-1, 1]) {
      const s = s0 + (i + (side < 0 ? 0.25 : 0.75)) * d, kit = kitAt(s), t = c.rnd(), u = c.rnd(), deck = road.isDeck(s); if (!deck && kit !== 'interchange' && kit !== 'port') continue;
      const up = road.elev(s) - 3.05, y = 3.05 + Math.max(0, up - 8);
      if (kit === 'express' || kit === 'wynwood' || kit === 'brickell') {
        if (kit === 'brickell' || s > 6560 && s < 7010) { if (c.free(s, side, 5, 1.6, 30)) { c.spot(s, side, 5, p); this.scene(c, 'pylon', p.x, p.y, p.z, face(side)); } continue; }
        const what = (Math.round(s / 40) + (side > 0 ? 2 : 0)) % 4, out = what === 2 ? 7 : 10.5;
        if (what !== 3 && c.free(s, side, out, 3.4, 26)) { c.spot(s, side, out, p); if (!this.taken(p.x, p.z, 3)) this.scene(c, what === 2 ? 'neon' : 'billboard', p.x, y, p.z, face(side) + side * (what === 2 ? 1.25 : 1.02), tone()); }
        for (const e of what === 3 ? [-10, 8] : [14]) if (c.free(s + e, side, 4.5, 1.2, 20)) { c.spot(s + e, side, 4.5 + t * 2, p); const k = 1.55 + (e > 0 ? u : t) * 0.45; x.palms.add(c.slot, p.x, p.y - 0.2, p.z, u * 6.28, k, k, k); }
      } else {
        if ((i + (side > 0)) % 2 === 0 && c.free(s, side, 6, 1.4, 32)) { c.spot(s, side, 6, p); if (!this.taken(p.x, p.z, 1)) this.masts.add(c.slot, p.x, p.y, p.z, face(side)); }
        for (const e of kit === 'port' ? [-12, 0, 12] : [[-12, -2], [], [4, 14]][i % 3]) if (c.free(s + e, side, 4, 1, 12)) { c.spot(s + e, side, 3.6 + t * 1.5, p); const k = 0.9 + u * 0.5 + Math.max(0, up) * 0.06; if (!this.taken(p.x, p.z, 1)) x.palms.add(c.slot, p.x, p.y - 0.2, p.z, (u + e) * 6.28, k, k, k); }
        if (kit === 'interchange' && i % 3 === 1 && c.free(s, side, 11, 3.4, 26)) { c.spot(s, side, 11, p); if (!this.taken(p.x, p.z, 4)) this.scene(c, 'billboard', p.x, Math.max(p.y, 3) + Math.max(0, up - 8), p.z, face(side) + side * 1.02); }
      }
    }
  }

  tick(time, cam) {
    updateLit(this.u);
    if (this.jobs.length) this.jobs.shift()(); else this.field.step();
    this.field.update(cam.position, cam.getWorldDirection(DIR));
    const from = (x, z) => Math.hypot(cam.position.x - x, cam.position.z - z);
    if ((this.cars.visible = from(-700, 0) < 1250)) this.runTrains(time);
    if ((this.wheel.visible = from(this.wheel.position.x, this.wheel.position.z) < 1800)) this.turnWheel(time);
  }
  dispose() { this.field.dispose(); for (const m of [this.cars, this.cabs, this.rim]) { m.geometry.dispose(); m.dispose?.(); } }
}
