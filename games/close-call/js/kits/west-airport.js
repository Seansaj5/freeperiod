// The airport, right beside the road: tails at the gates, jets on the taxiway, hangars, the tower, a runway that ends at the kerb
// and airliners coming in a few metres over the traffic. The land side has hotels, car hire and freight.
import * as THREE from 'three';
import { lerp, smooth } from '../util.js';
import { CELLS, signsOf } from './west-atlas.js';
import { CARS, PAINTS, PEOPLE, SHIRTS } from './west-havana.js';
import { S, pick } from './west-site.js';

const RUNWAY = 3740; // station where the runway meets the road
const GATES = [2560, 3360]; // the terminal, along the left side
const AIR = signsOf('air'), RAMP = 0x858684, TAR = 0x6b6863, WHITE = 0xf0f0ec, YELLOW = 0xe6b02c;
const FLEET = [['jet_a', 0xc4246a], ['jet_b', 0xd8642a], ['jet_a', 0x2f7f8a], ['jet_b', 0x2f4a92]], HEAVY = [['jumbo', 0x1f7f86], ['jumbo', 0x2f4a92]], TRIMS = [0xc8443a, 0x2f6fa8, 0x3f8f96, 0xe0963a, 0x4a7a4a, 0x6a4a8a], BOXES = [0xa8443a, 0x2f5a7a, 0x3f7a6a, 0xc88a3a, 0x8a8f94, 0xd8d4c8, 0x5a4a6a];

export class Airport {
  constructor(w) { this.w = w; this.movers(w); }

  /** What moves: one airliner on the way in, two on the taxiway, a fuel truck and a string of bags, and the radar. */
  movers(w) {
    const st = w.stock; this.group = new THREE.Group(); w.group.add(this.group); const go = (name, tint) => { const o = new THREE.Object3D(); o.copyTo = st.mover(name, tint); return o; };
    this.lander = [go('jumbo', 0x1f7f86), go('jumbo', 0x2f4a92), go('jet_a', 0xc4246a)]; this.taxi = [go('jet_b', 0x2f4a92), go('jet_a', 0x2f7f8a)]; this.trucks = [go('fuel_truck', 0xffffff), go('bag_train', 0xffffff)]; this.radar = go('radar_dish', 0xffffff);
    const lights = [], c = new THREE.Color(); const add = (x, y, z, h, s, b = 0) => { c.set(h); lights.push(x, y, z, Math.sqrt(c.r), Math.sqrt(c.g), Math.sqrt(c.b), s, b, 0); }; for (const [x, y, z, h, s] of [[-3.4, 4.2, 13, 0xfff4dc, 5], [3.4, 4.2, 13, 0xfff4dc, 5], [0, 2.4, 20, 0xffffff, 4], [-29, 6.4, -9, 0xff3020, 2], [29, 6.4, -9, 0x30ff60, 2]]) add(x, y, z, h, s); add(0, 9, -4, 0xffffff, 3.4, 1.1);
    this.beam = w.points(lights); this.beam.frustumCulled = false; this.group.add(this.beam); this.all = [...this.lander, ...this.taxi, ...this.trucks, this.radar];
  }

  tick(time, cam) {
    const road = this.w.x.city?.byId.west; if (!road) return;
    const mid = (this.mid ||= road.toWorld(3300, -200, {})), on = Math.hypot(cam.position.x - mid.x, cam.position.z - mid.z) < 1700; this.group.visible = on; for (const o of this.all) o.copyTo.shown = on; if (!on) return;
    const p = (this.q ||= {}), T = 30, lap = Math.floor(time / T), t = time - lap * T;
    // in over the road on a three degree slope, down 340 m past it, then brake
    const v = 80, cross = 13, down = 340, u = (t - cross) * v, stop = 9; let d = u; if (u >= down) { const k = Math.min((u - down) / v, stop * 2.2); d = down + v * k - (v / (stop * 4.4)) * k * k; }
    road.toWorld(RUNWAY, -d, p);
    const slope = 0.074, y = d > down ? 0 : Math.max(0, (down - d) * slope - 1.2 * smooth(260, 0, down - d) * smooth(0, 60, down - d)), which = lap % 3;
    for (let i = 0; i < 3; i++) { const m = this.lander[i]; if (!(m.copyTo.shown = i === which)) continue; m.position.set(p.x, 3.1 + y, p.z); m.rotation.set(-0.07 * smooth(-10, 60, down + 40 - d), p.h - Math.PI / 2 + Math.PI, 0, 'YXZ'); }
    this.beam.position.set(p.x, 3.1 + y, p.z); this.beam.rotation.y = p.h + Math.PI / 2; this.beam.visible = this.w.night.value > 0.03;
    // round the terminal on the taxiway
    for (let i = 0; i < 2; i++) { this.lapOf(road, this.taxi[i], time * 8 + i * 1020, GATES[0] - 30, GATES[1] + 40, 26, 172, 26); this.lapOf(road, this.trucks[i], time * 11 + i * 640, GATES[0] + 10, GATES[1] - 20, 8.6, 13.4, 2); }
    road.toWorld(4090, -(road.wallAt(4090, -1) + 70), p); this.radar.position.set(p.x, 19.6, p.z); this.radar.rotation.y = time * 1.3;
    for (const o of this.all) if (o.copyTo.shown) { o.updateMatrix(); o.copyTo.matrix.copy(o.matrix); }
  }
  /** Put m on a rounded rectangle beside the road: stations a to b, out0 to out1 metres from the kerb. */
  lapOf(road, m, dist, a, b, out0, out1, r) {
    const W = b - a - 2 * r, H = out1 - out0 - 2 * r, q = (Math.PI / 2) * r, P = 2 * (W + H) + 4 * q, p = this.q; let x = dist % P, s, o, h, i = 0; // h: 0 heads back down the road, then turns away from it
    const L = (this.legs ||= [0, 0, 0, 0]); L[0] = L[2] = W; L[1] = L[3] = H; const len = (n) => (n % 2 ? q : L[n >> 1]); while (x > len(i)) { x -= len(i); i = (i + 1) % 8; } const k = i >> 1, f = x / len(i);
    const cs = (n) => (n === 0 || n === 3 ? b - r : a + r), co = (n) => (n < 2 ? out0 + r : out1 - r), n1 = (k + 1) % 4; // corner centres in driving order: along out0 towards a, away, along out1 towards b, back
    if (i % 2 === 0) { s = lerp(cs(k), cs(n1), f) + (k === 1 ? -r : k === 3 ? r : 0); o = lerp(co(k), co(n1), f) + (k === 0 ? -r : k === 2 ? r : 0); h = k * Math.PI / 2; } else { const t = -Math.PI / 2 - (k + f) * Math.PI / 2; s = cs(n1) + Math.cos(t) * r; o = co(n1) + Math.sin(t) * r; h = (k + f) * Math.PI / 2; }
    road.toWorld(s, -(road.wallAt(s, -1) + o), p); m.position.set(p.x, 3.12, p.z); m.rotation.y = p.h + Math.PI - h;
  }
  dispose() { this.beam.geometry.dispose(); this.w.group.remove(this.group); }

  fill(t, c) {
    const r = t.rnd, a = c.s0, b = c.s1, mid = (a + b) / 2, has = (s) => a <= s && s < b, apron = mid > GATES[0] && mid < GATES[1], ramp = (o0, o1) => t.strip(a, b, -1, o0, o1, -0.05, RAMP, S.CONCRETE, { step: 20 }), line = (o0, o1, col) => t.strip(a, b, -1, o0, o1, -0.02, col, S.PAINT, { step: 20 });
    // --- airfield side: fence and grass, then whatever this stretch holds
    for (let s = a + 1.5; s < b; s += 3) if (t.free(s, -1, 5, 2)) t.put('fence', s, -1, 5.2); if (mid > GATES[0]) for (let s = a + 2; s < b; s += 4) if (t.free(s, -1, 3, 1)) t.put(r() < 0.35 ? 'bush_flower' : 'hedge_low', s, -1, 3.1, { k: 0.8 + r() * 0.25, tint: r() < 0.5 ? 0xe85a9a : 0xf0b83a });
    for (let i = 0; i < 26; i++) { const s = a + r() * 160, o = 6.2 + r() * 1.6; if (t.free(s, -1, o, 1)) t.put('grass_tuft', s, -1, o, { turn: r() * 6, k: 0.8 + r() * 0.5 }); }
    const nearRunway = Math.abs(mid - RUNWAY) < 90;
    if (apron) this.gates(t, c, r, ramp, line);
    else if (nearRunway) this.runway(t, c, r);
    else if (mid < GATES[0]) this.landing(t, c, r, -1);
    else if (mid < RUNWAY) { if (has(3450)) { t.put('tower', 3452, -1, 74); t.dot(3452, -1, 74, 69.6, 0x40ff90, 5, 0.35); t.dot(3452, -1, 74, 55, 0xffe0a0, 3); for (const x of [-10, -5, 0, 5, 10]) t.put(pick(CARS, r()), 3452 + x, -1, 58, { tint: pick(PAINTS, r()) }); t.pad(3452, -1, 56, 34, 12, 0.03, TAR); } this.taxiway(t, c, r, line); this.sheds(t, c, r, 78); }
    else if (mid < 4260) { // the bend: antennas, tanks, radar
      if (has(4000)) t.put('tank_farm', 4000, -1, 34); if (has(4090)) t.put('radar_mast', 4090, -1, 70, { y: 3 });
      ramp(12, 32); for (let s = a + 20; s < b; s += 46) if (t.free(s, -1, 20, 7) && Math.abs(s - 4000) > 28) t.put('trainer', s, -1, 18 + r() * 5, { turn: 0.6 + r(), tint: pick(TRIMS, r()) }); if (has(3890)) t.put('windsock', 3890, -1, 16);
      for (let i = 0; i < 16; i++) { const s = a + r() * 160, o = 40 + r() * 60; if (t.free(s, -1, o, 4) && Math.abs(s - 4000) > 34) t.put(i % 3 ? 'bush' : 'sabal', s, -1, o, { turn: r() * 6, k: 0.8 + r() * 0.4 }); }
    } else if (mid < 4720) this.freight(t, c, r, ramp);
    else { // private flying: rows of little aeroplanes, and the ones that never left
      ramp(9, 74); line(12, 12.3, YELLOW); for (let s = a + 7; s < b - 4; s += 13) for (let o = 17; o < 54; o += 15) if (r() < 0.78 && t.free(s, -1, o, 6)) t.put('trainer', s, -1, o, { turn: (o > 40 ? Math.PI : 0) + (r() - 0.5) * 0.12, dy: -0.04, tint: pick(TRIMS, r()) }); if (r() < 0.7) { const s = a + 40 + r() * 80; t.put('dakota', s, -1, 92, { turn: r() * 6 }); for (let i = 0; i < 7; i++) t.put('grass_tuft', s - 6 + r() * 12, -1, 86 + r() * 12, { turn: r() * 6, k: 1.4 }); } this.sheds(t, c, r, 112);
      for (let s = a + 5; s < b; s += 16) { t.put('field_light', s, -1, 9, { tint: 0x3a68ff }); t.dot(s, -1, 9, 0.5, 0x2f5aff, 0.9); } if (has(4800)) t.put('field_sign', 4800, -1, 9.6);
    }
    // far edge of the field
    if (!nearRunway) for (let s = a; s < b; s += 13) if (r() < 0.75) t.put(r() < 0.6 ? 'oak' : 'fan_palm', s, -1, 300 + r() * 60, { k: 1 + r() * 0.4, turn: r() * 6 });
    this.landing(t, c, r, 1); // the land side
  }

  /** The apron: aircraft nose in at the glass, bridges, carts, floodlights. */
  gates(t, c, r, ramp, line) {
    const a = c.s0, b = c.s1; ramp(7, 124); line(25.6, 26.2, YELLOW); for (const o of [12, 40]) line(o, o + 0.3, WHITE);
    for (const k of [40, 120]) t.put('terminal', a + k, -1, 106);
    for (let i = 0; i < 3; i++) {
      const s = a + 27 + i * 53, big = i === 1 && c.i % 2, o = big ? 66 : 72; t.pad(s, -1, 60, 0.4, 40, -0.01, YELLOW, S.PAINT); t.pad(s, -1, o + 13, 6, 0.4, -0.01, YELLOW, S.PAINT); if (r() < 0.12) continue; const [name, tint] = big ? HEAVY[c.i % 4 < 2 ? 0 : 1] : pick(FLEET, r());
      t.put(name, s, -1, o, { turn: Math.PI, dy: -0.03, tint }); t.put('jet_bridge', s - (big ? 1.05 : 0), -1, o + (big ? 22.3 : 14), { dy: big ? 1.2 : -0.15 });
      t.put('bag_train', s - 7, -1, o - 8, { turn: 2.6 + r() * 0.8 }); if (r() < 0.6) t.put('fuel_truck', s + 9, -1, o - 7, { turn: 1.3 + r() * 0.3 }); t.put(r() < 0.5 ? 'pushback' : 'stairs_truck', s + (r() < 0.5 ? 0 : 13), -1, o + (big ? 27 : 24), { turn: 0.1 }); if (r() < 0.4) t.put('apron_bus', s + 21, -1, 52, { turn: 1.57, tint: 0x3f8f96 });
      for (let k = 0; k < 3; k++) t.put(pick(PEOPLE, r()), s - 6 + r() * 12, -1, o - 12 + r() * 6, { turn: r() * 6, tint: 0xf08a2a }); for (const [x, z] of [[-3, 12], [3, 12], [-15, 0], [15, 0]]) t.put('barrier', s + x, -1, o + z, { k: 0.5, turn: 1.57 });
    }
    for (let s = a + 5; s < b; s += 20) for (const o of [12, 40]) { t.put('field_light', s, -1, o, { tint: 0x3a68ff }); t.dot(s, -1, o, 0.4, 0x2f5aff, 0.8); } for (let s = a + 53; s < b; s += 80) { t.put('flood_mast', s, -1, 46); for (const k of [-1.4, 0, 1.4]) t.dot(s + k, -1, 46.4, 22.6, 0xfff0d0, 1.8); } t.put('field_sign', a + 60, -1, 22.5);
  }
  freight(t, c, r, ramp) {
    const a = c.s0, b = c.s1; ramp(12, 120); for (let s = a + 40; s < b - 20; s += 60) if (t.free(s, -1, 100, 26)) { const q = t.put('cargo', s, -1, 100, { tint: pick(TRIMS, r()) }); t.board(q, AIR[4], -9, 6.1, 0.12, 9, 1.7, { glow: 0.5 }); for (const x of [-16, -5.5, 5.5, 16]) t.dot(s + x, -1, 98, 5.6, 0xffd8a0, 2); }
    for (let s = a + 34; s < b - 10; s += 82) if (t.free(s, -1, 56, 20)) { t.put('freighter', s, -1, 56, { turn: r() < 0.5 ? 0.5 : -0.4, tint: 0x2f5a7a }); t.put('stairs_truck', s + 14, -1, 46, { turn: 2.4 }); t.put('fuel_truck', s - 16, -1, 62, { turn: 0.6 }); }
    for (let s = a + 6; s < b - 6; s += 7.2) for (let o = 0; o < 2; o++) if (r() < (o ? 0.8 : 0.45)) for (let y = 0, n = o ? 1 + r() * 2 : 1; y < n; y++) t.put('container', s, -1, 15 + o * 3, { dy: y * 2.6 - 0.04, tint: pick(BOXES, r()) }); for (let s = a + 10; s < b; s += 40) { t.put('flood_mast', s, -1, 24, { k: 0.5 }); t.dot(s, -1, 24, 11.4, 0xffc27a, 1.6); }
  }
  sheds(t, c, r, out = 62) {
    for (let s = c.s0 + 30, i = 0; s < c.s1 - 20; s += 52, i++) if (t.free(s, -1, out, 26) && Math.abs(s - 3452) > 48) {
      t.pad(s, -1, out - 22, 46, 44, 0.03, RAMP, S.CONCRETE); const q = t.put('hangar', s, -1, out, { tint: pick(TRIMS, r()) }); t.board(q, [AIR[6], AIR[7], AIR[4]][(i + c.i) % 3], 0, 12.2, 1.13, 14, 2.62, { glow: 0.7 }); t.put('trainer', s + 12, -1, out + 16, { turn: 2.6, tint: pick(TRIMS, r()) }); for (const x of [-16, 16]) t.dot(s + x, -1, out - 1.4, 8.7, 0xffd8a0, 1.6);
      if (out < 90 && r() < 0.8) { const [n, tint] = pick(FLEET, r()); t.put(n, s, -1, out + 10, { turn: r() < 0.5 ? 0 : Math.PI, tint }); } t.put('pushback', s - 15, -1, out - 8, { turn: r() * 6 }); t.put('bag_train', s + 17, -1, out - 10, { turn: 2 }); t.put(pick(PEOPLE, r()), s - 9, -1, out - 6, { turn: r() * 6, tint: 0x2f5a7a });
    }
  }

  /** The way from the runway to the gates: asphalt with a yellow line, blue lamps, signs, and somebody waiting on it. */
  taxiway(t, c, r, line) {
    const a = c.s0, b = c.s1; t.strip(a, b, -1, 11, 33, 0.0, 0x7c7973, S.ASPHALT, { step: 20 }); t.strip(a, b, -1, 13.5, 30.5, 0.025, 0x605e5a, S.ASPHALT, { step: 20 }); line(21.8, 22.2, YELLOW); for (const o of [13.9, 14.4, 29.6, 30.1]) t.strip(a, b, -1, o, o + 0.16, 0.05, YELLOW, S.PAINT, { step: 20 });
    for (let s = a + 5; s < b; s += 16) for (const o of [12.4, 31.6]) if (t.free(s, -1, o, 1)) { t.put('field_light', s, -1, o, { tint: 0x3a68ff }); t.dot(s, -1, o, 0.45, 0x2f5aff, 0.9); }
    for (const [x, o] of [[30, 10], [110, 34.5]]) if (t.free(a + x, -1, o, 2)) t.put('field_sign', a + x, -1, o);
    const s = Math.max(GATES[1] + 90, a + 60 + r() * 40), [n, tint] = pick(FLEET, r()); // clear of the two that go round 
    if (t.free(s, -1, 22, 24)) t.put(n, s, -1, 22, { turn: Math.PI / 2, tint, dy: 0.03 }); if (t.free(s + 34, -1, 22, 6)) t.put('pushback', s + 34, -1, 22, { turn: Math.PI / 2 });
    t.strip(a, b, -1, 36, 41, 0.02, TAR, S.ASPHALT, { step: 20 }); for (let i = 0; i < 4; i++) { const q = a + 12 + i * 40 + r() * 20; if (t.free(q, -1, 38.5, 5)) t.put(pick(['bag_train', 'fuel_truck', 'apron_bus', 'stairs_truck'], r()), q, -1, 38.5, { turn: Math.PI / 2, tint: 0x3f8f96 }); }
    for (let i = 0; i < 60; i++) { const q = a + r() * 160, o = r() < 0.4 ? 7 + r() * 3.5 : 42 + r() * 12; if (t.free(q, -1, o, 1)) t.put('grass_tuft', q, -1, o, { turn: r() * 6, k: 0.7 + r() * 0.6 }); }
  }
  runway(t, c, r) {
    const s = RUNWAY; if (!(c.s0 <= s && s < c.s1)) return;
    const W = 46, L = 960, o = (x) => 16 + x, y = 0.09, paint = (x, d, w, l, col = WHITE, e = y) => t.pad(s + x, -1, d, w, l, e, col, S.PAINT);
    t.pad(s, -1, o(L / 2), W + 14, L, 0.045, 0x73716c, S.ASPHALT); t.pad(s, -1, o(L / 2), W, L, 0.065, 0x5a5854, S.ASPHALT); for (const k of [-1, 1]) paint(k * (W / 2 - 1.2), o(L / 2), 0.8, L - 20); t.pad(s, -1, o(330), 7, 150, 0.075, 0x2a2b2e, S.RUBBER); // where the tyres touch down
    for (let i = 0; i < 12; i++) paint((i - 5.5) * 3.4, o(26), 1.7, 30); for (let x = 84; x < L; x += 50) paint(0, o(x), 0.9, 28); for (const x of [130, 200, 270]) for (const k of [-1, 1]) for (let i = 0; i < (x < 150 ? 3 : 2); i++) paint(k * (7 + i * 2.4), o(x), 1.6, 22);
    for (let i = 0; i < 7; i++) paint(0, o(-1 - i * 1.6), W, 0.7, i % 2 ? YELLOW : 0x3a3c42, y - 0.02); // the hatched overrun
    for (const [x, z, w, l] of [[-4.6, 5, 5, 1.2], [-2.7, 2.6, 1.2, 5], [-4.6, 0, 5, 1.2], [-6.5, -2.6, 1.2, 5], [-4.6, -5, 5, 1.2], [4.2, 5, 5, 1.2], [6, 0, 1.2, 10]]) paint(-x, o(56 - z), w, l); // "27" for whoever is landing
    for (let x = 0; x < L; x += 30) for (const k of [-1, 1]) { t.put('field_light', s + k * (W / 2 + 1), -1, o(x), { tint: x < 1 ? 0x60ff80 : 0xfff4dc }); t.dot(s + k * (W / 2 + 1), -1, o(x), 0.5, x < 1 ? 0x40ff70 : 0xfff0d0, 1.3); } for (let i = -7; i <= 7; i++) t.dot(s + i * 3.2, -1, o(3), 0.4, 0x40ff70, 1.1); t.put('papi', s + 38, -1, o(300)); for (let i = 0; i < 4; i++) t.dot(s + 38 + i * 3, -1, o(299), 0.6, i < 2 ? 0xffffff : 0xff3020, 2); for (const x of [40, 180, 420]) t.put('field_sign', s - 33, -1, o(x), { turn: 1.57 });
    // approach lamps on frames across the road, running lights towards the threshold
    for (let i = 0; i < 9; i++) { const out = 7 + i * 28; if (!t.free(s, 1, out, 5)) continue; const k = i < 2 ? 1 : 1 + (i - 2) * 0.07, h = (i < 2 ? 6.4 : 10.4) * k; t.put(i < 2 ? 'approach_low' : 'approach_high', s, 1, out, { k: [1, k, 1] }); for (let q = -3; q <= 3; q++) t.dot(s + q * 1.25, 1, out, h, 0xfff2dc, 1.6); t.dot(s, 1, out, h + 0.6, 0xffffff, 4, 1.6); }
    t.put('windsock', s + 60, -1, 26); this.gantry(t, c.s0 + 12, 1); for (let i = 0; i < 60; i++) { const q = s + (r() < 0.5 ? -1 : 1) * (34 + r() * 40), d = 8 + r() * r() * 60; if (t.free(q, -1, d, 1)) t.put('grass_tuft', q, -1, d, { turn: r() * 6, k: 1 + r() * 0.6 }); }
  }
  gantry(t, s, side) { const p = t.put('gantry', s, side, 8); t.board(p, CELLS.departures, 0, 3.1, 0.062, 7.6, 3.5, { glow: 0.7 }); }

  /** Hotels, car hire, freight and long-stay parking; also the strip before the terminal. */
  landing(t, c, r, side) {
    const a = c.s0, b = c.s1, near = (s) => Math.abs(s - RUNWAY) < 34, who = (s, o) => t.put(pick(PEOPLE, r()), s, side, o, { turn: r() * 6, tint: pick(SHIRTS, r()), k: 0.96 + r() * 0.08 });
    t.strip(a, b, side, 0.36, 2.2, 0.13, 0xcfc4b2, S.CONCRETE); t.kerb(a, b, side, 0.36, 0, 0.13, 0xbdb4a4); this.w.x.crowd?.walk(c, side, 0.45, 2.15, 0.13, { kind: 'calm', kerb: -1, busy: 3, road: true });
    for (let k = Math.ceil(a / 13); k * 13 < b; k++) { const s = k * 13; if (!t.free(s, side, 3, 1) || near(s)) continue; t.put(k % 2 ? 'royal' : 'coconut', s, side, 3.5, { k: 0.8 + r() * 0.25, turn: r() * 6 }); for (let q = 1.5; q < 12; q += 2) if (t.free(s + q, side, 4.6, 1)) t.put('hedge', s + q, side, 4.7, { k: [1, 0.75, 0.8] }); for (const q of [3, 7, 11]) t.put(r() < 0.5 ? 'croton' : 'bush_flower', s + q, side, 3.2 + r() * 0.4, { k: 0.6 + r() * 0.3, turn: r() * 6, tint: pick([0xe85a9a, 0xf0a83a, 0xf4f0e6], r()) }); }
    if (t.free(a + 70, side, 1.3, 1)) { t.put('bus_stop', a + 70, side, 1.6); who(a + 69, 2.3); who(a + 71.4, 2.5); } t.put('bin', a + 74, side, 1.6);
    const one = side > 0 ? { 2640: ['hotel_tall', 34, 24], 4010: ['motel', 26, 26], 4900: ['motel', 26, 26] } : { 2450: ['entry_sign', 7, 13] };
    for (const k in one) { const q = +k, [name, out, w] = one[k]; if (!(a <= q && q < b) || !t.free(q, side, out, w * 0.7)) continue; if (name !== 'entry_sign') t.pad(q, side, out - 2, w * 2 + 6, out + 10, 0.02, name === 'motel' ? 0xb8ac98 : 0x8a8680, S.ASPHALT); const p = t.put(name, q, side, out, { dy: 0.04 }); this.dress(t, p, name, r, side, q, out); }
    const used = (s, w) => Object.keys(one).some((q) => Math.abs(+q - s) < w + one[q][2] + 3);
    for (let s = a + 24; s < b - 18; s += 50) {
      if (used(s, 22) || near(s) || !t.free(s, side, 24, 16)) continue; const h = r();
      t.pad(s, side, 24, 48, 38, 0.02, TAR, S.ASPHALT); for (const x of [-24.3, 24.3]) for (let o = 8; o < 42; o += 2) if (t.free(s + x, side, o, 1)) t.put('hedge_low', s + x, side, o, { turn: 1.57 });
      if (h < 0.42 || side < 0) { // rows of cars under a sign
        const q = t.put('hire', s + 4, side, 6.5), g = AIR[h < 0.2 ? 2 : 3]; t.board(q, g, 4, 5.65, 0.05, 9, 1.7); const bk = t.on(q, 4, 5.65, -0.46); bk.ry += Math.PI; bk.k = 1; t.board(bk, g, 0, 0, 0, 9, 1.7);
        for (let i = 0; i < 13; i++) for (let o = 0; o < 4; o++) { const x = s - 21 + i * 3.4; if (o < 1 && x < s - 3) continue; if (r() < 0.84) t.put(pick(CARS, r()), x, side, 16 + o * 7, { dy: 0.03, turn: (o % 2 ? Math.PI : 0) + (r() - 0.5) * 0.04, tint: pick(PAINTS, r()) }); t.pad(x + 1.7, side, 16 + o * 7, 0.12, 5, 0.03, WHITE, S.PAINT); }
        for (const x of [-14, 0, 14]) { t.put('lamp_deco', s + x, side, 26, { k: 1.6 }); t.dot(s + x, side, 26, 7.2, 0xe8f2ff, 1.4); } for (let i = 0; i < 4; i++) who(s - 12 + r() * 10, 9 + r() * 4); t.put('apron_bus', s + 14, side, 11, { turn: 1.57, tint: h < 0.2 ? 0xc02a4a : 0xe0b03a });
      } else if (h < 0.75) { const q = t.put('cargo', s, side, 26, { tint: pick(TRIMS, r()) }); t.board(q, AIR[h < 0.6 ? 4 : 9], -9, 6.1, 0.12, 9, 1.7, { glow: 0.6 }); for (let i = 0; i < 3; i++) t.dot(s - 14 + i * 14, side, 24, 5.4, 0xffd8a0, 1); for (let i = 0; i < 6; i++) t.put('container', s - 18 + (i % 3) * 7, side, 10 + (i > 2 ? 2.7 : 0), { tint: pick(BOXES, r()) }); who(s + 5, 14); who(s - 4, 18); }
      else { t.put('car_park', s, side, 34, { k: 0.8 }); for (let x = -20; x <= 20; x += 5) t.put('croton', s + x, side, 30, { turn: r() * 6 }); for (let j = 0; j < 4; j++) t.dot(s - 10 + j * 7, side, 37, 2.4 + j * 2.5, 0xe8f4ff, 1.2); }
      if (r() < 0.4 && t.free(s + 23, side, 8, 6)) { const q = t.put('billboard_frame', s + 23, side, 9, { turn: side * 0.55, k: 0.8 }); t.board(q, CELLS[pick(['ad1', 'ad2', 'ad0'], r())], 0, 7.05, 0.45, 11.9, 4.3, { glow: 0.8 }); }
    }
    // behind that: sheds, houses under trees, no bare ground; where an exit leaves no room for a lot, a grove
    if (side > 0) for (let i = 0; i < 26; i++) { const s = a + r() * 160, o = 12 + r() * r() * 110; if (!near(s) && !used(s, 14) && t.free(s, side, o, 5) && !t.free(s, side, o, 22)) t.put(pick(['oak', 'sabal', 'almond', 'bush', 'fan_palm', 'bush_flower'], r()), s, side, o, { k: 0.8 + r() * 0.5, turn: r() * 6 }); }
    for (let o = 70; o < 340; o += 30 + o * 0.09) for (let s = a + r() * 14; s < b; s += 22 + r() * 12) {
      if (near(s) && side > 0) continue; if (side < 0 && o > 70) break; if (!t.free(s, side, o, 14)) continue; const h = r();
      if (h < 0.28 && o > 80) { t.put('cargo', s, side, o, { tint: pick(TRIMS, r()), turn: r() < 0.5 ? 0 : Math.PI }); t.pad(s, side, o - 13, 40, 22, 0.02, TAR, S.ASPHALT); s += 16; for (let q = 0; q < 5; q++) t.put(pick(CARS, r()), s - 30 + q * 5, side, o - 8, { turn: q % 2 ? 0 : Math.PI, tint: pick(PAINTS, r()) }); } else if (h < 0.6) t.put(pick(['house_a', 'house_c', 'flats_a', 'flats_b'], r()), s, side, o, { tint: pick([0xf4e6d0, 0xe8d0b8, 0xd8e4dc, 0xf0dcc8], r()) });
      for (let q = 0; q < 4; q++) t.put(pick(['oak', 'sabal', 'almond', 'poinciana', 'fan_palm', 'bush'], r()), s + 6 + r() * 16, side, o + r() * 16 - 8, { k: 0.8 + r() * 0.4, turn: r() * 6 });
    }
  }
  /** Signs, cars and people for the one-off buildings. */
  dress(t, p, name, r, side, s, out) {
    const who = (x, z, turn) => t.by(pick(PEOPLE, r()), p, x, 0, z, { turn: turn ?? r() * 6, tint: pick(SHIRTS, r()) }), car = (x, z, turn) => t.by(pick(CARS, r()), p, x, 0, z, { turn, tint: pick(PAINTS, r()) });
    if (name === 'hotel_tall') { t.board(p, AIR[0], -9, 43.0, 0.3, 18, 3.4); const q = t.on(p, -9, 43, -0.3); q.ry += Math.PI; q.k = 1; t.board(q, AIR[0], 0, 0, 0, 18, 3.4); for (const x of [-5, 0.5]) car(x, 7.6, 1.57); for (let i = 0; i < 6; i++) car(-20 + i * 3, 19, 0); for (let i = 0; i < 5; i++) who(-6 + i * 2.6, 3 + (i % 2)); for (const x of [-20, -12, 12, 20]) t.by('royal', p, x, 0, 10, { turn: x }); for (let x = -10; x <= 10; x += 4) t.by('flowerbed', p, x, 0, 14.5); }
    else if (name === 'motel') { t.board(p, AIR[1], -15, 6.35, 11.26, 9, 1.7); const q = t.on(p, -15, 6.35, 10.74); q.ry += Math.PI; q.k = 1; t.board(q, AIR[1], 0, 0, 0, 9, 1.7); t.board(p, CELLS.blade8, -15, 1.2, 11.27, 1.9, 4.6); for (let i = 0; i < 7; i++) if (r() < 0.75) car(-13 + i * 3.1, 4.4, 0); for (const [x, z] of [[-1, 6], [9, 6.4], [5, 13.4], [-7, 2.8]]) who(x, z); for (const [x, z] of [[-4, 12], [12, 5.5], [12, 12.6]]) t.by('coconut', p, x, 0, z, { turn: x, k: 0.8 }); for (let x = -10; x <= 14; x += 4) t.by('croton', p, x, 0, 15.2, { turn: x }); }
    else { t.board(p, AIR[5], 0, 1.3, 0.0, 17.6, 3.3); for (const x of [-15.5, 15.5]) for (const z of [-1, 1.5]) t.by('royal', p, x + z, 0, z, { turn: x }); for (let x = -12; x <= 12; x += 3) t.by('flowerbed', p, x, 0, 2.2); }
  }
}
