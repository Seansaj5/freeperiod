// What stands by the water for good: the houses and pylons of the bridges, the marinas under the 17th Street bridge, the towers on both
// shores, the breakwaters of the inlet with their lighthouse, the Coast Guard, and boats that sail through under the bridges.
import * as THREE from 'three';
import { S } from '../surface.js';
import { hash, pick } from './west-site.js';
import { RAD } from './fl-port-fixed.js';
import { JETTIES, TOWERS } from './fl-port-plan.js';

const HULLS = [0xffffff, 0xf4f0e6, 0x1f3f6a, 0xffffff, 0xd8e8ea, 0xffffff, 0x2a2d33, 0xf6e8c8];

export class Shore {
  constructor(port) { this.port = port; this.f = port.fixed; this.g = port.floor; const { byId } = port.x.w.city; this.bridges(byId); this.towers(); this.marinas(); this.inlet(); this.guard(); this.sailing(); }

  /** Something at the rail of a road's bridge: y = 0 of the model is the deck. */
  rail(road, name, s, side, out, o = {}) { const p = road.toWorld(s, side * (road.wallAt(s, side) + out), {}); return this.f.stand(name, { x: p.x, y: p.y + (o.dy || 0), z: p.z, ry: p.h + side * Math.PI / 2 + (o.turn || 0), k: o.k || 1 }, { big: o.big, tint: o.tint }); }
  bridges({ lauderdale: A, a1as: B, a1an: C }) {
    const { f } = this, house = (road, s, side) => { const p = this.rail(road, 'tender', s, side, 5.3, { turn: Math.PI / 8, big: [70, 420] }); f.dotOn(p, 0, 13.2, 0, 0xff3020, 1.8, 0.7); f.dotOn(p, 0, 6.2, 0, 0xffdca8, 3); for (const [x, z] of [[4, 0], [0, 4]]) { const q = f.on(p, x, 0, z); f.mirror(q.x, q.z, 20, 0.9, 0xffd9a0); } };
    house(A, 8604, 1); house(A, 8604, -1); house(A, 8716, -1); house(A, 8716, 1); house(B, 1130, 1);
    for (const s of [8432, 8888]) for (const side of [-1, 1]) { const p = this.rail(A, 'pylon_b', s, side, 2.4, { big: [70, 420] }); f.dotOn(p, -0.4, 15.6, 0, 0xff3020, 2, 0.5); const q = f.on(p, 1, 0, 2); f.mirror(q.x, q.z, 22, 1.2, 0x58d8e8); }
    const colours = [0xff6a55, 0xffb52e, 0x18a3a8, 0xf4f4f0]; for (let s = 8125, i = 0; s < 9010; s += 26, i++) for (const side of [-1, 1]) if ((side < 0 || i % 2) && ![8432, 8888, 8604, 8716].some((q) => Math.abs(q - s) < 9)) this.rail(A, 'banner17', s, side, 0.45, { tint: colours[(i + (side > 0 ? 2 : 0)) % 4] });
    for (let s = 5083, i = 0; s < 5530; s += 52, i++) for (const side of [-1, 1]) this.rail(C, 'banner17', s, side, 0.45, { tint: colours[i % 4] });
    // fenders of timber round the channel under the high span
    for (const [road, s0, s1] of [[A, 8630, 8690], [C, 5270, 5340]]) for (const s of [s0, s1]) for (let d = -14; d <= 14; d += 4) { const p = road.toWorld(s, d, {}); f.put('piles', -p.x, p.z, { y: 0, turn: 0 }); }
  }

  towers() {
    const { f, g } = this; TOWERS.forEach(([, e, n, turn], i) => { // a terrace, a pool with loungers and palms round every one of them
      if (!i) { g.rect(e - 2, n - 6, 66, 74, 0, 3.2, 0xd0c4ae, S.STONE); return; } const back = turn ? 1 : -1, y = 3.2; g.rect(e, n + back * 8, 62, 64, 0, y, i % 2 ? 0xd0c4ae : 0xc4bda8, S.STONE); if (i === 1) return;
      const pn = n + back * 32; g.rect(e, pn, 26, 11, 0, y + 0.04, 0xf0eadc, S.STONE, g.paint); g.rect(e, pn, 23, 8, 0, y + 0.08, 0x4fc4d8, S.POOL, g.paint); for (let k = -2; k < 3; k++) { f.put('lounger', e + k * 4.5, pn - 7, { y, turn: 0, tint: 0xf4f4f0 }); f.put(k % 2 ? 'royal' : 'coconut', e + k * 12, pn + 7.5, { y, turn: k * 70, k: 1 + hash(e, k) * 0.2 }); } for (const k of [-1, 1]) for (let q = 0; q < 3; q++) f.put(k > 0 ? 'royal' : 'sea_grape', e + k * 27, n + (q - 1) * 13, { y, turn: q * 90 });
    });
    for (const [name, e, n, turn, tint, o = {}] of TOWERS) { const p = this.f.put(name, e, n, { turn, tint, big: [130, 700], ...o }); if (/condo|tower/.test(name)) this.f.dotOn(p, 0, name === 'tower17' ? 88.6 : 97, name === 'tower17' ? 0 : -12, 0xff3020, 2.6, 0.5); this.f.keep(e, n, name === 'tower17' ? 22 : 20); } }

  /** Docks full of yachts, on both banks just north of the bridge and off the island. */
  marinas() {
    const { f } = this, dock = (e, n, turn) => { f.put('dock_f', e, n, { y: 0, turn }); for (const z of [-13.5, -4.5, 4.5, 13.5]) { const t = turn * RAD; f.dot(-(e + Math.sin(t) * z + Math.cos(t) * 1.1), 1.9, n + Math.cos(t) * z - Math.sin(t) * 1.1, 0xffe2b0, 1.3); } };
    const boat = (name, e, n, turn, i) => { f.put(name, e, n, { y: 0, turn, tint: HULLS[(i * 5 + 3) % HULLS.length], big: /_l|_x/.test(name) ? [90, 420] : null }); if (/_l|_x|_m/.test(name) && i % 2) f.mirror(-e, n, 7, 0.8, 0x58c8ff); };
    // west bank, below the round tower
    for (const n of [6984, 7016, 7048]) { dock(2646, n, 90); dock(2686, n, 90); } [['yacht_l', 2684, 6993, 90], ['yacht_m', 2650, 7007, 90], ['yacht_x', 2690, 7008, -90], ['yacht_l', 2682, 7026, 90], ['yacht_m', 2652, 7038, -90], ['yacht_a', 2690, 7038, 90], ['yacht_x', 2684, 7058, 90], ['sloop', 2650, 6977, 90], ['sloop', 2668, 6976, 90], ['yacht_a', 2652, 7057, 90], ['sloop', 2690, 6976, -90]].forEach((q, i) => boat(...q, i));
    // east bank, off the hotels of the island
    for (const n of [7004, 7038, 7072]) { const e = 3236 - (n - 7004) * 0.3; dock(e, n, 90); dock(e - 40, n, 90); [['yacht_l', -14, 9.5], ['yacht_m', 6, -8], ['yacht_x', -40, -8.5], ['yacht_a', -46, 7.5]].forEach(([name, a, b], i) => boat(name, e + a, n + b, i % 2 ? 90 : -90, i + n)); }
    // small boats and yachts at anchor in the basin and the lagoon
    for (const [name, e, n, turn] of [['sloop', 2790, 7010, 30], ['sloop', 2850, 7060, 42], ['sloop', 2900, 6990, 24], ['yacht_m', 2990, 7050, 36], ['sloop', 3060, 7100, 30], ['sloop', 3130, 6990, 48], ['yacht_x', 3400, 6560, 80], ['sloop', 3470, 6620, 70], ['sloop', 3230, 6560, 60], ['sloop', 3260, 6460, 72], ['yacht_l', 3420, 6700, 95], ['sloop', 2960, 6180, 20], ['sloop', 3060, 6060, 34]]) boat(name, e, n, turn, Math.round(e));
  }

  inlet() {
    const { f, g } = this; let i = 0;
    for (const { from, to, y = 0 } of JETTIES) { const L = Math.hypot(to[0] - from[0], to[1] - from[1]), k = Math.max(1, Math.round(L / 14.2)), turn = Math.atan2(to[0] - from[0], to[1] - from[1]) / RAD; for (let j = 0; j <= k; j++, i++) f.put(hash(i, 2) < 0.5 ? 'jetty_a' : 'jetty_b', from[0] + ((to[0] - from[0]) * j) / k, from[1] + ((to[1] - from[1]) * j) / k, { y, turn: turn + (hash(i, 5) < 0.5 ? 180 : 0) }); }
    const L = f.put('inlet_light', 3962, 6752, { y: 0.6, turn: 180, big: [60, 420] }); f.dotOn(L, 0, 12.7, 0, 0xfff0c0, 6, 0.28); f.mirror(L.x, L.z, 13, 1.3, 0xfff0c0); f.put('green', 3940, 6322, { y: 0 }); f.dot(-3940, 5, 6322, 0x40ff80, 3, 0.4);
    for (let k = 0; k < 6; k++) { const e = 4010 + k * 130; f.put('green', e, 6440, { y: 0 }); f.put('red', e, 6650, { y: 0 }); f.dot(-e, 4.4, 6440, 0x40ff80, 2.4, 0.5); f.dot(-e, 4.4, 6650, 0xff4030, 2.4, 0.5); } for (const [e, n] of [[3560, 6440], [3420, 6440]]) f.put('green', e, n, { y: 0 }); f.put('red', 3560, 6660, { y: 0 });
    for (const [e, n, turn] of [[3790, 6766, 180], [3846, 6763, 0], [3898, 6756, 180], [3770, 6320, 0], [3838, 6318, 180], [3902, 6316, 0]]) f.put('anglers', e, n, { y: 2.5, turn });
    for (const [e, n, turn, a] of [[4080, 6540, 80, 0], [4240, 6500, -100, 1], [3880, 6530, 85, 2]]) f.put(a === 1 ? 'charter' : 'runabout', e, n, { y: 0, turn, tint: 0xffffff });
  }

  /** The Coast Guard on the north end of the southern island. */
  guard() {
    const { f, g } = this; g.area([[3412, 6250], [3590, 6250], [3590, 6297], [3412, 6297]], 3.26, 0xa9a598, S.CONCRETE); f.put('cg_station', 3482, 6284, { y: 3.26, big: [80, 420] }); f.put('radio_mast', 3428, 6262, { y: 3.26, big: [60, 420] }); for (const y of [46, 23.4]) f.dot(-3428, 3.3 + y, 6262, 0xff2414, 3, 0.45);
    f.put('flags3', 3520, 6293, { y: 3.26 }); f.put('cg_boats', 3536, 6341, { y: 0, turn: 0, big: [60, 380] }); f.put('cutter', 3470, 6346, { y: 0, turn: 90, big: [80, 420] }); f.put('dock_f', 3470, 6338, { y: 0.6, turn: 90 }); f.put('dock_f', 3509, 6338, { y: 0.6, turn: 90 }); f.put('cg_launch', 3512, 6345, { y: 0, turn: -90 });
    g.area(Array.from({ length: 20 }, (_, i) => [3566 + Math.sin((i / 20) * 6.283) * 10, 6274 + Math.cos((i / 20) * 6.283) * 10]), 3.3, 0x6b6863, S.ASPHALT, { on: g.paint }); for (const e of [-3, 3]) g.rect(3566 + e, 6274, 1, 8, 0, 3.33, 0xffd23a, S.PAINT, g.paint); g.rect(3566, 6274, 5, 1, 0, 3.33, 0xffd23a, S.PAINT, g.paint); for (let i = 0; i < 8; i++) f.dot(-3566 + Math.sin(i * 0.785) * 10.4, 3.6, 6274 + Math.cos(i * 0.785) * 10.4, 0x40ff80, 1.4); this.f.keep(3482, 6272, 26); this.f.keep(3566, 6274, 14); this.f.keep(3428, 6262, 8); this.f.keep(3530, 6272, 24);
  }

  /** Yachts and sailing boats that go out through the inlet and under the 17th Street bridge, slowly, and come back. */
  sailing() {
    const st = this.port.stock, line = (pts) => { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, L, len: L.at(-1) }; };
    const north = line([[3010, 7160], [2958, 7040], [2950, 6950], [2970, 6880], [3120, 6720], [3180, 6560], [3330, 6480], [3560, 6520], [3800, 6535], [4300, 6560], [4900, 6700]]), south = line([[3040, 5820], [2960, 6040], [2960, 6300], [3120, 6420], [3340, 6500], [3560, 6560], [3800, 6570], [4400, 6500]]);
    this.fleet = [['yacht_l', 0xffffff, north, 4.2, 0, 1], ['sloop_sail', 0x1f3f6a, north, 2.6, 900, -1], ['yacht_x', 0x2a2d33, north, 4.6, 1500, -1], ['runabout', 0xd8432c, north, 11, 300, 1], ['sloop_sail', 0xffffff, south, 2.8, 500, 1], ['yacht_m', 0xffffff, south, 6, 1200, -1], ['runabout', 0x58c8d0, south, 12, 60, -1]].map(([name, tint, way, speed, phase, dir]) => ({ m: st.mover(name, tint), way, speed, phase, dir, fast: speed > 9 }));
  }
  tick(time) {
    for (const q of this.fleet) {
      const { pts, L, len } = q.way, d = (time * q.speed + q.phase) % len, at = q.dir > 0 ? d : len - d; let i = 1; while (i < L.length - 1 && L[i] < at) i++;
      const u = (at - L[i - 1]) / (L[i] - L[i - 1]), a = pts[i - 1], b = pts[i], e = a[0] + (b[0] - a[0]) * u, n = a[1] + (b[1] - a[1]) * u;
      // round the corners: the heading eases from one leg into the next
      const h0 = Math.atan2(-(b[0] - a[0]), b[1] - a[1]), c = u > 0.5 ? pts[Math.min(i + 1, pts.length - 1)] : pts[Math.max(i - 2, 0)], h1 = u > 0.5 ? (c === b ? h0 : Math.atan2(-(c[0] - b[0]), c[1] - b[1])) : (c === a ? h0 : Math.atan2(-(a[0] - c[0]), a[1] - c[1])), k = Math.abs(u - 0.5); let dh = h1 - h0; if (dh > Math.PI) dh -= 2 * Math.PI; if (dh < -Math.PI) dh += 2 * Math.PI;
      const h = h0 + dh * k * k * 2 + (q.dir > 0 ? 0 : Math.PI); q.m.matrix.makeRotationY(h).setPosition(-e, Math.sin(time * 1.1 + q.phase) * 0.05, n); if (q.fast) q.m.matrix.multiply(_L);
      q.m.shown = d > 4 && d < len - 4;
    }
  }
}
const _L = new THREE.Matrix4().makeRotationX(-0.05); // a fast boat lifts its bow
