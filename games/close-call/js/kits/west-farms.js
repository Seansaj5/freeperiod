// The Redland: fields raised out of the marsh with canals between them, groves in straight lines, royal palms sold by the
// row, orchids under plastic that glows pink all night, a fruit stand, and a castle one man cut out of the coral.
import * as THREE from 'three';
import { groundAt } from '../land.js';
import { hash, smooth } from '../util.js';
import { CELLS, signsOf } from './west-atlas.js';
import { shuffle, tuft } from './west-field.js';
import { CARS, OLD, PAINTS, PEOPLE, SHIRTS } from './west-havana.js';
import { S, pick, shade } from './west-site.js';

const WILD = signsOf('wild'), SOIL = 0x6e553f, DUST = 0xb49a78, TURF = 0x667c44, WALLS = [0xf4ead6, 0xf0d8b8, 0xdce4d8, 0xf0cfc0, 0xd4e0e6], COATS = [0x3a2a22, 0x8a4a2a, 0xe8e0d4, 0x26242a];
// what stands in the first row of plots: [station of its middle, side]: kind. Each plot is 72 m of road.
const PLAN = {
  '10280:1': 'berries', '10360:1': 'stand', '10440:1': 'hoops', '10520:1': 'orange', '10600:1': 'berries', '10680:1': 'greens', '10760:1': 'sun', '10840:1': 'corn', '10920:1': 'avocado', '11000:1': 'orange', '11080:1': 'cows', '11160:1': 'royals', '11240:1': 'castle', '11320:1': 'avocado', '11400:1': 'coco', '11480:1': 'hoops', '11560:1': 'berries', '11640:1': 'sun', '11720:1': 'homes', '11800:1': 'homes',
  '10280:-1': 'pivot', '10360:-1': 'greens', '10440:-1': 'corn', '10520:-1': 'barn', '10600:-1': 'cows', '10680:-1': 'orange', '10760:-1': 'packing', '10840:-1': 'orange', '10920:-1': 'berries', '11000:-1': 'hoops', '11080:-1': 'nursery', '11160:-1': 'royals', '11240:-1': 'pivot', '11320:-1': 'sun', '11400:-1': 'avocado', '11480:-1': 'corn', '11560:-1': 'barn', '11640:-1': 'orange', '11720:-1': 'homes', '11800:-1': 'homes',
};
const BACK = ['greens', 'corn', 'orange', 'avocado', 'cows', 'sun', 'greens', 'orange'];
const GROUND = { cows: TURF, orange: TURF, avocado: TURF, royals: DUST, nursery: DUST, stand: DUST, coco: DUST, castle: TURF, packing: DUST, barn: DUST, homes: TURF, hoops: DUST };
// gap between rows, height, colour of the crest and of the foot, and the model that stands at the near end (4 m of it)
const ROWS = { greens: [1.7, 0.34, 0x7fa850, 0x4a6e34, 'veg_row'], corn: [1.15, 1.9, 0xa89a48, 0x4a6a2c], sun: [1.3, 1.05, 0x7a9240, 0x44602c], berries: [1.5, 0.3, 0x44743a, 0x2c2c2e, 'berry_row'], pivot: [1.7, 0.9, 0x6f9440, 0x46662c, 'tomato_row'] };

/** Sunflowers: a stalk, two leaves and a head turned to the road. */
function sunflower() {
  const pos = [], col = [], G = [0.1, 0.24, 0.05], Y = [0.95, 0.62, 0.03], D = [0.16, 0.07, 0.02], tri = (c, ...v) => { pos.push(...v); for (let i = 0; i < 3; i++) col.push(...c); };
  tri(G, -0.03, 0, 0, 0.03, 0, 0, 0, 1.45, 0); for (const k of [-1, 1]) tri([0.16, 0.36, 0.08], 0, 0.6, 0, k * 0.34, 0.85, 0.12, k * 0.3, 0.68, -0.12);
  const P = (a, r) => [Math.cos(a) * r, 1.46 + Math.sin(a) * r * 0.8, 0.1 - Math.sin(a) * r * 0.55];
  for (let i = 0; i < 6; i++) tri(Y, 0, 1.46, 0.1, ...P(i * 1.047, 0.27), ...P((i + 1) * 1.047, 0.27));
  for (let i = 0; i < 4; i++) { const p = P(i * 1.571, 0.12), q = P((i + 1) * 1.571, 0.12); tri(D, 0, 1.48, 0.13, p[0], p[1] + 0.02, p[2] + 0.03, q[0], q[1] + 0.02, q[2] + 0.03); }
  return { pos: new Float32Array(pos), col: new Float32Array(col) };
}

export class Farms {
  constructor(w) {
    this.w = w; let i = 0; const r = () => hash(i++, 61);
    this.corn = tuft(7, 0.34, 2.5, r, [0.05, 0.10, 0.03], [0.46, 0.44, 0.16], 0.07); this.sun = sunflower(); this.weeds = tuft(9, 0.6, 0.8, r, [0.05, 0.10, 0.025], [0.34, 0.42, 0.15], 0.05);
    this.group = new THREE.Group(); w.group.add(this.group); this.plane = new THREE.Object3D(); this.rig = new THREE.Object3D(); this.plane.at = w.stock.mover('duster'); this.rig.at = w.stock.mover('tractor', 0xb83428);
  }

  /** The crop duster works the fields either side of the road, and one tractor runs along the headland. */
  tick(time, cam) {
    const road = this.w.x.city?.byId.west; if (!road) return;
    const p = (this.p ||= {}), q = (this.q ||= {}), eye = cam.position; road.toWorld(10760, 0, p); const on = Math.hypot(eye.x - p.x, eye.z - p.z) < 1200; this.plane.at.shown = this.rig.at.shown = on; if (!on) return;
    // a figure of eight across the road: low over the crops, up and round at the ends
    const a = ((time / 44) % 1) * 6.2832, b = a + 0.02, low = Math.abs(Math.sin(2 * a));
    road.toWorld(10760 + 330 * Math.sin(a), 175 * Math.sin(2 * a), p); road.toWorld(10760 + 330 * Math.sin(b), 175 * Math.sin(2 * b), q);
    this.plane.position.set(p.x, 10.5 + 15 * (1 - smooth(0.2, 0.75, low)), p.z); this.plane.rotation.set(0.02 * Math.sin(time * 2), Math.atan2(q.x - p.x, q.z - p.z), 0.42 * Math.sin(2 * a + 0.7) * (Math.cos(a) > 0 ? 1 : -1), 'YXZ');
    const A = 10290, D = 560, d = (time * 4.2) % (2 * D), s = d < D ? A + d : A + 2 * D - d; road.toWorld(s, -(road.wallAt(s, -1) + 6.4), p); this.rig.position.set(p.x, p.y - 0.08, p.z); this.rig.rotation.y = p.h + (d < D ? 0 : Math.PI);
    for (const o of [this.plane, this.rig]) { o.updateMatrix(); o.at.matrix.copy(o.matrix); }
  }
  dispose() { this.w.group.remove(this.group); }

  fill(t, c) {
    const { road } = c, r = t.rnd, a = c.s0, b = c.s1, end = road.len - 1, F = (this.F = { corn: [], sun: [], weeds: [] }), m = c.at((a + b) / 2, -50), dry = groundAt(m.x, m.z) > 2.7, turn = () => r() * 6.28;
    t.floor = dry ? 3.24 : 2.95; // the plots stand on banks; nothing on them is lower
    for (const side of [-1, 1]) for (const s of [a + 40, a + 120]) {
      if (s > end - 20) continue;
      const fits = (o0, o1) => [-32, 0, 32].every((x) => [o0, (o0 + o1) / 2, o1].every((o) => t.free(Math.min(end, s + x), side, o, 1.5))), L = [88, 60, 34].find((l) => fits(10, 6 + l)), kind = PLAN[`${Math.round(s)}:${side}`] || 'greens';
      if (L) this.plot(t, c, side, s, 7 + L / 2, L, kind, r, true);
      else for (let i = 0; i < 420; i++) { // no room for a field between two roads: the marsh keeps it
        const e = Math.min(end, s - 40 + r() * 80), o = 5 + r() * 44, h = turn(), z = 1.1 + r() * 0.7, tint = r(); if (!t.free(e, side, o, 1)) continue; const p = c.spot(e, side, o, {}); if (p.y < -0.25) continue;
        F.weeds.push(p.x - c.base.x, Math.max(p.y, -0.15) - 0.04, p.z - c.base.z, z, Math.cos(h), Math.sin(h), tint, z * 1.25); if (i % 30 === 0 && p.y > 0.3) t.put(i % 60 ? 'sabal' : 'palmetto', e, side, o, { y: p.y - 0.1, turn: h, k: 0.65 + r() * 0.3 }); else if (i % 45 === 0) t.put('oak', e, side, o, { y: Math.max(0, p.y), k: 0.5 + r() * 0.3, turn: h });
      }
      if (L === 88 && fits(110, 196)) this.plot(t, c, side, s, 155, 96, BACK[Math.floor(hash(s, side, 8) * BACK.length)], r, false);
      if (hash(s, side, 2) < 0.5) for (let o = 10; o < 90; o += 10) if (t.free(Math.min(end, s + 40), side, o, 2)) t.put(hash(s) < 0.5 ? 'royal' : 'sabal', Math.min(end, s + 40), side, o, { turn: turn(), k: 0.75 + r() * 0.25 }); // a windbreak along the track between two plots
    }
    for (const side of [-1, 1]) {
      for (const at of side > 0 ? [10360, 11400] : [10840]) for (let k = 0; k < 6; k++) { const s = at - 60 - k * 34; if (a <= s && s < b && t.free(s, side, 3, 1)) this.sign(t, s, side, 2.9, (k * 3 + at) % 10); } // the stand announces itself for two hundred metres
      const clear = []; for (let i = 0; i < 20; i++) clear.push(t.free(Math.min(end, a + 4 + i * 8), side, 5, 4)); // asked once for every eight metres of verge
      for (let q = 0; q < 760; q++) { const s = a + r() * (b - a), o = 0.8 + r() * 8, h = turn(), z = 0.6 + r() * 0.5, tint = r() * 0.7; if (s > end || !clear[Math.floor((s - a) / 8)]) continue; const p = c.spot(s, side, o, t.p); F.weeds.push(p.x - c.base.x, p.y - 0.04, p.z - c.base.z, z, Math.cos(h), Math.sin(h), tint, z * (0.4 + 0.12 * o)); }
      for (let i = 0; i < 7; i++) { const s = Math.min(end, a + r() * 160), o = 2 + r() * 3; if (t.free(s, side, o, 1)) t.put(pick(['palmetto', 'bush_flower', 'bush', 'cattails'], r()), s, side, o, { turn: turn(), k: 0.6 + r() * 0.4, tint: 0xf0b83a, y: c.ground(s, side, o) }); }
      for (let s = a + r() * 30; s < b; s += 34 + r() * 20) { const o = 235 + r() * 170; if (s > end || !t.free(s, side, o, 12)) continue; const y = Math.max(0.2, c.ground(s, side, o)), h = r(); if (h < 0.25 && dry) t.put(pick(['house_c', 'barn', 'house_f'], r()), s, side, o, { y, tint: h < 0.1 ? 0xa84a38 : pick(WALLS, r()) }); else t.put(h < 0.6 ? 'hammock' : 'pine', s, side, o, { y, k: 0.6 + r() * 0.5, turn: turn() }); }
      if (a >= 11040 && a < 11200) for (let s = a + 8; s < b; s += 16) if (t.free(s, side, 3.4, 1)) t.put('royal', s, side, 3.6, { k: 1.1 + r() * 0.1, turn: turn() }); // the avenue by the nursery
      for (let i = 0; i < 22; i++) { const s = Math.min(end, a + r() * 158), o = 3 + r() * 50; if (t.free(s, side, o, 1)) t.dot(s, side, o, Math.max(0, t.floor - c.ground(s, side, o)) + 0.8 + r() * 1.6, 0xe0ff50, 0.22, 0.16 + r() * 0.3, 1.6); }
    }
    const at = (s, x) => { const q = c.spot(Math.min(s, end), -1, 4.4 + x, {}); q.y = Math.max(q.y, t.floor) + 9.9; return q; };
    for (let i = 0; i < 4; i++) { const s = a + 14 + i * 40, e = s + 40; if (s > end || !t.free(s, -1, 4.4, 0.5)) continue; t.put('pole', s, -1, 4.4, { turn: Math.PI / 2, roll: (hash(s, 3) - 0.5) * 0.06 }); if (e < end && t.free(e, -1, 4.4, 0.5)) for (const x of [-1.1, 0.45, 1.1]) t.wire(at(s, x), at(e, x), 1.1); }
    for (const [k, reach] of [['corn', 250], ['sun', 300], ['weeds', 180]]) if (F[k].length) t.fields.push({ base: this[k], list: shuffle(F[k], r), reach });
  }
  /** A hand-painted board on two posts. */
  sign(t, s, side, out, n) { const p = t.put('tree_sign', s, side, out, { turn: side * 0.5, k: 0.78 }); t.board(p, CELLS['board' + n], 0, 1.12, 0.062, 3.36, 1.66, { glow: 0.25 }); }

  /** Rows running away from the road over a plot, w wide and l deep: ridges of leaf, and real plants on the end nearest it. */
  rows(t, c, side, s, out, w, l, kind, r, front) {
    const [gap, h, crest, foot, model] = ROWS[kind], wide = this.w.x.hi && front ? gap : gap * 2, F = this.F, p = c.spot(s, side, out, {}), H = p.h + side * Math.PI / 2, ax = Math.cos(H), az = -Math.sin(H), ux = Math.sin(H), uz = Math.cos(H), x0 = p.x - c.base.x, z0 = p.z - c.base.z, Y = t.floor;
    const v = (x, z, y) => [x0 + ax * x + ux * z, Y + y, z0 + az * x + uz * z], a = l / 2, n = Math.floor(w / wide), deep = front ? (model ? 16 : 0) : 0, m = Math.floor(w / gap), g = a - deep;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + 0.5) * wide, k = wide * 0.42, y = h * (0.9 + 0.2 * hash(i, s)), col = shade(crest, 0.88 + 0.2 * hash(i, s, 1)), low = shade(foot, 0.9 + 0.2 * hash(i, s, 2)), K = S.GRASS, q = (A, B, C, D, cc) => t.land.quad(A, B, C, D, cc, K, { uv: [0, 0, l, wide] });
      q(v(x - k, -a, 0.02), v(x - k, g, 0.02), v(x - k * 0.3, g, y), v(x - k * 0.3, -a, y), low); q(v(x + k, g, 0.02), v(x + k, -a, 0.02), v(x + k * 0.3, -a, y), v(x + k * 0.3, g, y), low); q(v(x - k * 0.3, g, y), v(x + k * 0.3, g, y), v(x + k * 0.3, -a, y), v(x - k * 0.3, -a, y), col); q(v(x - k, g, 0.02), v(x + k, g, 0.02), v(x + k * 0.3, g, y), v(x - k * 0.3, g, y), low);
    }
    if (!front) return;
    if (model) { const o = p, at = { ...p, y: Y, ry: H, k: 1 }; for (let i = 0; i < m; i++) for (let z = 0; z < 4; z++) t.by(model, at, -w / 2 + (i + 0.5) * gap, 0.02, a - 2 - z * 4, { turn: r() < 0.5 ? 0 : Math.PI, k: [1, 0.9 + r() * 0.2, 1] }); return o; }
    const [L, step, dp, size] = kind === 'corn' ? [F.corn, 0.5, 15, 0.9] : [F.sun, 0.75, 26, 1.05], sun = L === F.sun;
    for (let i = 0; i < m; i++) for (let z = a + 0.3; z > a - dp; z -= step) { const q = v(-w / 2 + (i + 0.5) * gap + (r() - 0.5) * 0.25, z, 0), k = size * (0.85 + r() * 0.3), g2 = sun ? H + (r() - 0.5) * 0.5 : r() * 6.28; L.push(q[0], q[1], q[2], k, Math.cos(g2), Math.sin(g2), sun ? 0.1 : r() * 0.35, k); }
    if (sun) for (let i = 0; i < 260; i++) { const q = v((r() - 0.5) * w, (r() - 0.5) * l, 0); L.push(q[0], q[1], q[2], 1.05, Math.cos(H), Math.sin(H), 0.1, 1.08); }
  }
  /** Trees in lines. */
  grove(t, side, s, out, w, l, name, gx, gz, r, front, k = 1) {
    const { hi } = this.w.x; let i = 0; // on the lower settings: every other tree at the back
    for (let x = -w / 2 + gx / 2; x < w / 2; x += gx) for (let z = 0; z < l; z += gz) { if (i++ % 2 && (hi ? !front : !front || z > gz * 2.5)) continue; t.put(name, s + x, side, out - l / 2 + gz / 2 + z, { turn: r() * 6, k: k * (0.88 + r() * 0.22) }); }
  }

  plot(t, c, side, s, out, L, kind, r, front) {
    const w = 72, edge = out - L / 2, who = (x, o, tint) => t.put(pick(PEOPLE, r()), s + x, side, o, { turn: r() * 6, tint: tint ?? pick(SHIRTS, r()) }); t.plot(s, side, out, w, L, t.floor, GROUND[kind] || SOIL, GROUND[kind] === TURF ? S.GRASS : S.SAND, { bank: 0x5f7440, bankKind: S.GRASS });
    if (front) { // the canal's culvert under the track, and what grows on the bank
      t.put('culvert', s + 36.5, side, edge - 0.4, { y: t.floor - 1.45, turn: Math.PI, k: 0.8 }); for (let i = 0; i < 6; i++) t.put(pick(['bush', 'palmetto', 'croton', 'banana'], r()), s - 34 + r() * 68, side, edge + 0.6, { turn: r() * 6, k: 0.5 + r() * 0.3 });
    }
    if (ROWS[kind]) {
      this.rows(t, c, side, s, out + 2, w - 4, L - 8, kind, r, front); if (kind === 'pivot') t.put('pivot', s - 30, side, out, { turn: 0.28 }); if (!front) return;
      if (r() < 0.6) t.put('tractor', s - 20 + r() * 40, side, edge + 24 + r() * 20, { turn: r() < 0.5 ? 0 : Math.PI, tint: pick([0xb83428, 0x3a7a3a, 0x2f5f9a], r()), dy: 0.2 });
      if (kind !== 'corn' && kind !== 'sun') { for (let i = 0; i < 5; i++) who(-30 + r() * 60, edge + 4 + r() * 18); for (let i = 0; i < 2; i++) t.put('fruit_bins', s - 18 + i * 34, side, edge + 1.8, { turn: r() * 0.4 }); } if (kind === 'berries') this.sign(t, s, side, 4, 1); return;
    }
    if (kind === 'orange' || kind === 'avocado') { const o = kind === 'orange'; this.grove(t, side, s, out, w - 6, L - 8, o ? 'orange_tree' : 'avocado_tree', o ? 5.4 : 7.8, o ? 5.8 : 8, r, front); if (front) { for (let i = 0; i < 2; i++) t.put('fruit_bins', s - 20 + i * 30, side, edge + 1.7, { turn: r() * 0.6 }); who(-12, edge + 2.4); who(14, edge + 3); } return; }
    if (kind === 'royals' || kind === 'nursery') {
      const n = kind === 'nursery'; this.grove(t, side, s, out + (n ? 14 : 6), w - 6, L - (n ? 36 : 20), 'royal', 5.6, 6.4, r, front, 0.62); for (let x = -31; x < 32; x += 2.3) for (let z = 0; z < 4; z++) if (front && (!n || Math.abs(x - 18) > 8 || z < 1)) t.put('pot_palm', s + x, side, edge + 2.4 + z * 2.2, { turn: r() * 6, k: 0.8 + r() * 0.4 });
      if (n) { this.big(t, s - 14, side, edge + 1.6, WILD[2]); t.put('house_f2', s + 18, side, edge + 9, { tint: 0xf4e8c8 }); t.put('greenhouse', s - 20, side, edge + 16); who(6, edge + 6); who(24, edge + 3); t.put(OLD[2], s + 28, side, edge + 5, { tint: 0x3f6a5a }); } return;
    }
    if (kind === 'cows') { for (let x = -32; x <= 32; x += 8) t.put('ranch_fence', s + x, side, edge + 1.4); for (const x of [-36, 36]) for (let o = 5.4; o < L; o += 8) t.put('ranch_fence', s + x, side, edge + o, { turn: Math.PI / 2 }); for (let i = 0; i < 13; i++) t.put(r() < 0.6 ? 'cow_grazing' : 'cow', s - 32 + r() * 64, side, edge + 6 + r() * (L - 14), { turn: r() * 6, k: 0.95 + r() * 0.2, tint: pick(COATS, r()) }); for (let i = 0; i < 3; i++) t.put('oak', s - 26 + r() * 52, side, edge + 24 + r() * (L - 34), { k: 0.8, turn: r() * 6 }); for (let i = 0; i < 60; i++) t.put('grass_tuft', s - 34 + r() * 68, side, edge + 2 + r() * r() * (L - 6), { turn: r() * 6, k: 0.8 + r() * 0.8 }); if (front) { t.put('wind_pump', s + 20, side, edge + 22, { turn: 0.5 }); t.put('hay', s - 22, side, edge + 16, { turn: 0.4 }); for (let i = 0; i < 3; i++) t.put('egret', s - 20 + r() * 40, side, edge + 8 + r() * 12, { turn: r() * 6 }); } return; }
    if (kind === 'hoops') { for (let i = 0; i < 7; i++) { const x = s - 26 + i * 8.6; t.put('hoop_house', x, side, edge + 12, { tint: pick([0xff9ee4, 0xff8ad8, 0xffc0ee, 0xd8a8ff], r()) }); if (L > 80) t.put(i % 3 ? 'hoop_house' : 'greenhouse', x, side, edge + 40, { tint: 0xff9ee4 }); } this.big(t, s - 10, side, edge + 2, WILD[8]); for (let i = 0; i < 3; i++) t.dot(s - 20 + i * 20, side, edge + 9, 2.4, 0xff6ad8, 8); t.put(OLD[2], s + 18, side, edge + 6, { turn: 1.4, tint: pick(PAINTS, r()) }); for (let i = 0; i < 18; i++) t.put(i % 2 ? 'flowerbed' : 'philodendron', s - 32 + i * 3.7, side, edge + 9.8, { tint: pick([0xc85ab0, 0xe88ad0, 0xf0c0e8], r()), k: 0.7, turn: r() * 0.3 }); who(4, edge + 7); who(-22, edge + 8); return; }
    if (!front) return;
    const cars = (n, x0, o, gap = 4.2) => { for (let i = 0; i < n; i++) if (r() < 0.85) t.put(pick(r() < 0.4 ? OLD : CARS, r()), s + x0 + i * gap, side, o + (r() - 0.5), { turn: (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 0.2, tint: pick(PAINTS, r()) }); };
    if (kind === 'stand') { const p = t.put('farm_stand', s + 6, side, edge + 12); t.board(p, WILD[3], 0, 3.85, 2.74, 9.2, 1.7, { glow: 0.7 }); cars(6, -30, edge + 5); for (let i = 0; i < 4; i++) t.dot(s + i * 4, side, edge + 11, 2.8, 0xffd98a, 3); for (let i = 0; i < 3; i++) this.sign(t, s - 12 + i * 15, side, edge + 1.4, i * 3); for (let i = 0; i < 6; i++) who(-1 + i * 2.6, edge + 8 + r() * 1.4); t.put('fruit_bins', s + 19, side, edge + 9, { turn: 0.5 }); this.grove(t, side, s, out + 18, w - 6, L - 44, 'orange_tree', 5.4, 5.8, r, false); }
    else if (kind === 'coco') { const p = t.put('coco_hut', s + 4, side, edge + 9); t.board(p, WILD[9], 0, 2.55, 2.32, 4, 0.75, { glow: 0.8 }); cars(4, -24, edge + 6); t.dot(s + 4, side, edge + 6, 4.2, 0xffd0e0, 4); for (const x of [0.4, 3, 6.5]) who(x, edge + 5.4); for (const x of [-4, 13]) t.put('umbrella', s + x, side, edge + 7); for (let i = 0; i < 8; i++) t.put('coconut', s - 30 + i * 8.4, side, edge + 13 + r() * 3, { turn: r() * 6, k: 0.8 + r() * 0.3 }); this.grove(t, side, s, out + 14, w - 6, L - 36, 'royal', 5.6, 6.4, r, false, 0.7); }
    else if (kind === 'castle') { const p = t.put('coral_castle', s, side, edge + 12); t.board(p, WILD[1], -8.5, 0.95, 0.72, 7.6, 1.42, { glow: 0.7 }); cars(5, -8, edge + 3.4, 4); for (let i = 0; i < 6; i++) t.dot(s - 21 + i * 8.6, side, edge + 9.6, 0.8, 0xffe2b0, 4); for (let i = 0; i < 9; i++) t.put(i % 2 ? 'sabal' : 'coconut', s - 34 + i * 8.5, side, edge + 50 + r() * 8, { turn: r() * 6, k: 0.9 + r() * 0.3 }); for (const [x, o] of [[-3, 9], [2, 10], [6, 8], [-10, 26], [5, 30]]) who(x, edge + o); for (let x = -23; x <= 23; x += 3) if (Math.abs(x) > 5) t.put(pick(['agave', 'croton', 'bougainvillea', 'fern'], r()), s + x, side, edge + 10.8, { turn: r() * 6, k: 0.8, tint: 0xd8407a }); for (let i = 0; i < 6; i++) t.put('agave', s - 20 + r() * 40, side, edge + 18 + r() * 16, { turn: r() * 6 }); }
    else if (kind === 'packing') { const p = t.put('packing_house', s + 2, side, edge + 20); t.board(p, WILD[3], -8, 5.85, 0.74, 11, 2.06, { glow: 0.7 }); cars(7, -24, edge + 9, 6.6); for (let i = 0; i < 5; i++) t.put('fruit_bins', s - 26 + i * 12, side, edge + 4, { turn: r() }); for (let i = 0; i < 6; i++) { t.dot(s - 14.5 + i * 6.6, side, edge + 18.6, 4.5, 0xffdc9a, 2.6); if (i % 2) t.by(pick(PEOPLE, r()), p, -16 + i * 6, 1.08, 2, { turn: r() * 6, tint: pick(SHIRTS, r()) }); } for (let i = 0; i < 3; i++) who(-20 + i * 14, edge + 13); this.grove(t, side, s, out + 30, w - 6, L - 62, 'avocado_tree', 7.8, 8, r, false); }
    else if (kind === 'barn') { const red = hash(s) < 0.5; t.put('barn', s + 8, side, edge + 20, { tint: red ? 0xa8402e : 0x4a8a84, turn: 0.15 * side }); t.put('silo', s - 9, side, edge + 24); t.put('silo', s - 16, side, edge + 26, { k: [1, 0.8, 1] }); t.put('wind_pump', s + 26, side, edge + 14); t.put('tractor', s - 2, side, edge + 9, { turn: 0.8, tint: 0x3a7a3a }); cars(2, 16, edge + 7, 7); t.put('house_f', s - 27, side, edge + 13, { tint: pick(WALLS, r()) }); t.put('hay', s + 22, side, edge + 22, { turn: 0.3 }); t.put('hay', s + 23, side, edge + 24, { turn: 0.2 }); t.dot(s + 8, side, edge + 18, 5, 0xffd08a, 4); who(2, edge + 10); who(-24, edge + 9); for (let x = -32; x <= 32; x += 8) if (Math.abs(x) > 4) t.put('ranch_fence', s + x, side, edge + 1.6); for (const x of [-33, -20, 32]) t.put('oak', s + x, side, edge + 18, { k: 0.8, turn: x }); this.grove(t, side, s, out + 24, w - 6, L - 54, 'avocado_tree', 7.8, 8, r, false); }
    else { for (let x = -24; x <= 24; x += 24) { t.put(pick(['house_c', 'house_f', 'house_f2', 'house_h'], r()), s + x, side, edge + 11 + r() * 4, { tint: pick(WALLS, r()) }); t.put(pick(['oak', 'almond', 'poinciana'], r()), s + x + 10, side, edge + 6 + r() * 4, { k: 0.7 + r() * 0.3, turn: r() * 6 }); if (r() < 0.8) t.put(pick(r() < 0.5 ? OLD : CARS, r()), s + x - 9, side, edge + 5, { tint: pick(PAINTS, r()), turn: Math.PI }); t.put('postbox', s + x + 4, side, edge + 1); if (r() < 0.6) who(x + 5, edge + 5 + r() * 4); for (let i = 0; i < 5; i++) t.put(pick(['croton', 'hibiscus', 'bush_flower', 'fern'], r()), s + x - 5 + i * 2.6, side, edge + 8.6, { turn: r() * 6, k: 0.7, tint: 0xe85a9a }); } for (let x = -35; x < 36; x += 2.5) if (Math.abs(Math.abs(x) % 24 - 15) > 3) t.put('picket', s + x, side, edge + 1.4); this.grove(t, side, s, out + 14, w - 6, L - 40, 'avocado_tree', 9, 9, r, false); }
  }
  /** A long painted sign on two posts. */
  big(t, s, side, out, cell) { const p = t.put('jack_sign', s, side, out, { turn: side * 0.4, k: [1.1, 0.5, 1] }); p.k = 1; t.board(p, cell, 0, 1.24, 0.1, 8.6, 1.61, { glow: 0.7 }); t.dot(s, side, out + 1, 2.8, 0xffe2b0, 4); }
}
