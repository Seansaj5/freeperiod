// The harbour: the ships at their piers, the container quay with its cranes at work, the tanks and the power station, tugs and yachts.
import * as THREE from 'three';
import { S } from '../surface.js';
import { hash, pick, shade } from './west-site.js';
import { AT_SEA, BOXSHIP, CHIMNEYS, CRANES, POWERHOUSE, QUAYS, SHIPS, TANKS } from './fl-port-plan.js';
import { RAD } from './fl-port-fixed.js';

export const QUAY = 3.5;
const BOX = [0xb5432f, 0x24567f, 0x2f7d6b, 0xd0892f, 0xe0ddd2, 0x3a6fa8], WARM = 0xffd9a0;

export class Basin {
  constructor(port) {
    this.port = port; const f = (this.f = port.fixed), g = (this.g = port.floor); this.movers = [];
    for (const q of QUAYS) g.area(q, QUAY, 0xa8a49b, S.CONCRETE, { drop: 5.4, edge: 0xc9c5ba });
    for (const k in SHIPS) this.ship(k, SHIPS[k]);
    for (const { ship, e, n, turn } of AT_SEA) this.ship(ship, { ...SHIPS[ship], e, n, turn }, false);
    this.piers(); this.boxes(); this.fuel(); this.power(); this.craft();
  }

  /** One of the cruise ships, put together from its pieces. */
  ship(key, { e, n, turn, side, L, B, top }, moored = true) {
    const { f } = this, at = { y: 0, turn }, p = f.put(key + '_hull', e, n, { ...at, big: [150, 900] }); f.put(key + '_top', e, n, { ...at, big: [170, 900] }); f.put(key + '_fore', e, n, { ...at, big: [140, 800] }); f.put(key + '_aft', e, n, { ...at, big: [140, 800] });
    for (const z of side) f.by(p, key + '_side', 0, 0, z, { big: [150, 800] });
    if (!moored) return p;
    const q = {}; for (const s of [-1, 1]) for (let z = -L * 0.46; z < L * 0.4; z += 9 + hash(z, s, 7) * 7) { f.on(p, s * (B / 2 + 1.5), 0, z, q); f.mirror(q.x, q.z, 12 + hash(z, s) * (top - 14), 1.1 + hash(z, s, 2) * 1.6, shade(pick([WARM, 0xffe9c8, 0xffc070, 0xd8ecff], hash(z, s, 4)), 0.45 + 0.4 * hash(z, s, 9))); }
    f.dotOn(p, 0, top + 14, L * 0.3, 0xffffff, 2.2); f.dotOn(p, 0, top + 22, -L * 0.18, 0xff4030, 2.4, 0.5);
    return p;
  }

  /** The two piers of the cruise ships: terminals, gangways, bollards with ropes on them, coaches, lamps. */
  piers() {
    this.g.area([[2366, 6842], [2396, 6884], [2530, 6892], [2530, 6800], [2446, 6800], [2424, 6760], [2414, 6768], [2392, 6812]], 3.18, 0x716e68, S.ASPHALT); // the drivers' yard between the two roads
    { const { f, g } = this, y = 3.17, e0 = 2356, n0 = 6868; g.area([[2254, 6880], [2319, 6890], [2398, 6896], [2396, 6884], [2366, 6842], [2330, 6858], [2292, 6872]], y, 0x4e7a34, S.GRASS); g.rect(e0, n0, 13, 13, 8, y + 0.03, 0xd8c8ac, S.STONE, g.paint); // the lawn in the fork, with the port's flags
      f.put('flags3', e0, n0, { y, turn: 0 }); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; f.put(k % 2 ? 'flowerbed' : 'croton', e0 + Math.cos(a) * 8, n0 + Math.sin(a) * 8, { y, turn: k * 22.5, tint: k % 4 < 2 ? 0xff7a50 : 0xffd040 }); } f.dot(-e0, y + 0.6, n0, 0xffe2b0, 2.4); f.pool(-e0, y + 0.1, n0, 14, 0xffe0b0);
      for (const [e, n, k] of [[2318, 6872, 1.1], [2328, 6868, 0.95], [2338, 6876, 1.05], [2376, 6878, 1.1], [2384, 6884, 0.9], [2372, 6860, 1], [2342, 6858, 0.9]]) f.put(k > 1 ? 'royal' : 'coconut', e, n, { y, k, turn: e * 9 }); f.keep(e0, n0, 12); }
    { const { f, g } = this, y = 3.2; for (const [n, d] of [[6853, 1], [6827, -1], [6812, 1]]) { for (let k = 0; k <= 22; k++) g.line(2428 + k * 4.4, n - 5.5, 2428 + k * 4.4, n + 5.5, 0.14, y + 0.02, 0xf0f0ea); for (let k = 0; k < 22; k++) { const q = hash(k, n), e = 2430.2 + k * 4.4; if (q < 0.34) f.put('buses', e, n, { y, turn: d > 0 ? 0 : 180, tint: pick([0xff5f57, 0x1b86c0, 0xffb52e, 0x18a3a8, 0xf4f4f0], hash(k, n, 2)) }); else if (q < 0.5) f.put('boxtruck', e, n, { y, turn: d > 0 ? 0 : 180, tint: pick(BOX, hash(k, n, 3)) }); } }
      g.rect(2477, 6840, 100, 5, 0, y + 0.05, 0x55792f, S.GRASS, g.paint); for (let k = 0; k < 9; k++) { f.put(k % 3 ? 'royal' : 'date_palm', 2431 + k * 11.4, 6840, { y, turn: k * 77, k: 0.9 + hash(k, 5) * 0.25 }); f.put(k % 2 ? 'hibiscus' : 'croton', 2436 + k * 11.4, 6840, { y, turn: k * 40, tint: 0xff7a60 }); }
      for (const [e, t] of [[2424, 0], [2526, 180]]) for (const n of [6832, 6846]) { g.line(e, n - 5, e, n + 3, 0.3, y + 0.02); g.rect(e, n + (t ? -6 : 4), 1.4, 1.4, 45, y + 0.02, 0xf0f0ea, S.PAINT, g.paint); } }
    const { f, g } = this, y = QUAY, A = SHIPS.coralinda, B = SHIPS.solana, C = SHIPS.lady;
    f.put('terminal_sea', A.e, 6808, { y, turn: 0, big: [90, 420] }); for (const z of [-34.8, 29]) f.put('gangway', A.e + z, 6823, { y, turn: 0 });
    f.put('terminal_sea', 3015, 6672, { y, turn: 90, big: [90, 420] }); for (const z of [-37.4, 31.2]) f.put('gangway', 3030, B.n + z, { y, turn: 90 });
    const line = (e0, n0, e1, n1, turn, step) => { const L = Math.hypot(e1 - e0, n1 - n0), k = Math.round(L / step); for (let i = 0; i <= k; i++) f.put('spider', e0 + ((e1 - e0) * i) / k, n0 + ((n1 - n0) * i) / k, { y, turn }); };
    line(2630, 6829.8, 3025, 6829.8, 0, 22); line(3035.8, 6566, 3035.8, 6820, 90, 22); line(3286, 5990, 3352.6, 6290, -77.5, 22); line(2626.8, 6345, 2626.8, 6610, 90, 24);
    const moor = (e, h, n, e1, n1, sag = 1.2) => g.rope([e, h, n], [e1, QUAY + 0.5, n1], sag);
    for (const k of [0, 1.6]) { moor(A.e + 128, 13.2, 6846, 2956 + k * 9, 6830, 1.4); moor(A.e + 112, 12.4, 6839, 2866 + k * 9, 6830, 1.2); moor(A.e - 142, 11.4, 6844, 2632 + k * 2, 6826, 1); moor(A.e - 128, 11, 6834, 2700 + k * 9, 6830, 1.2); moor(B.e - 5, 13.6, B.n + 139, 3036, 6822 - k * 9, 1.4); moor(B.e - 17, 11.6, B.n - 146, 3036, 6600 + k * 9, 1); moor(B.e - 9, 13.4, B.n + 127, 3036, 6744 - k * 9, 1.3); }
    for (const [z, d] of [[112, 26], [104, -34], [-118, -20], [-112, 30]]) { const c = Math.cos(C.turn * RAD), s = Math.sin(C.turn * RAD), at = (x, w) => [C.e + c * x + s * w, C.n - s * x + c * w], a = at(z > 0 ? 9 : 14, z), b = at(18.4, z + d); moor(a[0], 12.4, a[1], b[0], b[1], 1.1); }
    for (let i = 0; i < 9; i++) f.put('buses', 2640 + i * 8.6, 6797 + (i % 2) * 0.6, { y, turn: 90 + (i % 3) * 2, tint: pick([0xff5f57, 0x1b86c0, 0xffb52e, 0x18a3a8], hash(i, 7)) }); for (let i = 0; i < 5; i++) f.put('buses', 3005.5, 6748 + i * 15, { y, turn: 0, tint: pick([0x1b86c0, 0xffb52e, 0x18a3a8], hash(i, 9)) });
    for (const [e, n] of [[2650, 6815], [2715, 6795], [2872, 6795], [2940, 6815], [2990, 6800], [3006, 6765], [3006, 6600], [3020, 6562]]) this.lamp(e, n);
    // a low terminal of its own for the Lady on the island
    f.put('warehouse', 3352, 6108, { y, turn: -77.5, tint: 0xf2e6cc }); f.put('warehouse', 3368, 6176, { y, turn: -77.5, tint: 0xe8f0ea }); for (const [e, n] of [[3316, 6030], [3334, 6130], [3354, 6230], [3372, 6300]]) this.lamp(e, n);
    for (let i = 0; i < 4; i++) f.put('buses', 3306 + i * 4, 6014 + i * 9, { y, turn: 12.5, tint: 0xd8432c });
  }
  lamp(e, n, y = QUAY) { this.f.put('portlamp', e, n, { y }); this.f.dot(-e, y + 29, n, 0xffe0b0, 3.4); this.f.pool(-e, y + 0.06, n, 24, 0xffcf94); }

  /** The container quay and its yard. */
  boxes() {
    const { f, g, port } = this, y = QUAY; f.put('boxship', BOXSHIP.e, BOXSHIP.n, { y: 0, turn: BOXSHIP.turn, big: [90, 500] });
    g.area([[2446, 6500], [2482, 6450], [2530, 6440], [2530, 6788], [2446, 6788]], 3.3, 0x6b6863, S.ASPHALT);
    for (const e of [2624, 2600]) g.line(e, 6330, e, 6680, 0.35, y, 0x4a4e54, null, S.METAL); for (let n = 6350; n < 6680; n += 12) g.line(2604, n, 2620, n, 0.18, y, 0xe8c040);
    for (const { e, n, up } of CRANES) {
      f.put(up ? 'crane_up' : 'crane', e, n, { y, turn: 90, big: [150, 900] }); f.dot(-e, y + 71, n, 0xff3020, 3.2, 0.6); f.dot(up ? -e - 10 : -e - 48, up ? y + 88 : y + 43, n, 0xff3020, 2.6, 0.6); for (const z of [8, 20, 32]) if (!up) f.dot(-e - z - 2, y + 40.4, n, 0xe4efff, 2.6);
      f.pool(-e + 6, y + 0.06, n, 26, 0xdfeaff); if (up) continue;
      const parts = ['crane_trolley', 'crane_rope', 'crane_load'].map((k, i) => port.stock.mover(k, i === 2 ? pick(BOX, hash(n)) : 0xffffff)); for (const m of parts) m.shown = false; this.movers.push({ e, n, y, parts, phase: hash(n, 3) * 60 });
    }
    let i = 0; for (const [e, n0] of [[2578, 6440], [2551, 6464], [2517, 6490], [2490, 6500], [2463, 6530]]) for (let n = n0; n < 6770; n += 41.5) { const h = hash(++i, 5); if (h > 0.9) continue; f.put(h < 0.45 ? 'boxes_a' : 'boxes_b', e, n + 19, { y: e > 2530 ? y : 3.3, turn: h > 0.7 ? 180 : 0, big: [70, 420] }); }
    for (const [e, n, turn] of [[2578, 6520, 0], [2551, 6660, 0], [2517, 6590, 0], [2490, 6720, 0]]) f.put('strad', e, n, { y: e > 2530 ? y : 3.3, turn, big: [90, 420] });
    for (let k = 0; k < 9; k++) f.put('boxtruck', pick([2606, 2612, 2618], hash(k, 2)), 6352 + k * 36 + hash(k) * 10, { y, turn: hash(k, 8) > 0.5 ? 0 : 180, tint: pick(BOX, hash(k, 4)) });
    for (const [e, n] of [[2592, 6350], [2534, 6470], [2534, 6600], [2534, 6720], [2594, 6660], [2594, 6780], [2450, 6660], [2450, 6780]]) this.lamp(e, n, e > 2530 ? y : 3.3);
    f.put('warehouse', 2574, 6852, { y, turn: 0, tint: 0x8fc4c8 });
  }

  fuel() {
    const { f, g } = this; g.area([[2242, 6492], [2388, 6492], [2388, 6678], [2242, 6678]], 3.28, 0xb9b2a0, S.CONCRETE);
    TANKS.forEach(([e, n, r], i) => { f.put(i % 4 === 2 ? 'tank_b' : 'tank_a', e, n, { y: 3.28, turn: 90 + (i % 3) * 8, k: [r / 12, 1.1 + r * 0.012, r / 12], tint: pick([0xf6f4ee, 0xe4ecec, 0xf0e2c8, 0xf6f4ee], hash(i, 6)), big: [80, 420] }); f.dot(-e, 20, n, 0xffb060, 1.4); });
    f.put('tank_ball', 2404, 6590, { y: 3.2, k: 1, big: [90, 500] }); f.put('tank_ball', 2262, 6552, { y: 3.28, turn: 30, k: 1.1, big: [90, 500] }); f.put('silos', 2262, 6460, { turn: 180, big: [90, 500] });
    // the bank of earth round them, and the pipes along it
    for (const [a, b, c, d] of [[2242, 6492, 2388, 6492], [2388, 6492, 2388, 6678], [2388, 6678, 2242, 6678]]) for (const k of [0, 1, 2]) g.rope([a + k * 0.9, 3.9, b + k * 0.9], [c + k * 0.9, 3.9, d + k * 0.9], 0, 0.28, [0xc8ccc8, 0xb8703c, 0x8fa8a0][k], S.METAL, 6);
  }

  /** Light on the ground under the lamps beside the port's road. */
  glow() {
    const P = [[2401, 6765], [2408, 6725], [2414, 6686], [2418, 6646], [2421, 6607], [2427, 6567], [2436, 6528], [2450, 6490], [2467, 6454], [2487, 6420], [2510, 6387]];
    P.forEach(([e, n], i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[1] - a[1]) / l, y = -(b[0] - a[0]) / l; for (const s of [-1, 1]) this.f.pool(-(e + s * x * 21), 3.27, n + s * y * 21, 15, 0xffcf94); });
  }

  power() { this.glow();
    const { f, g } = this; g.area([[2290, 6262], [2462, 6262], [2462, 6300], [2440, 6352], [2290, 6352]], 3.26, 0xa9a598, S.CONCRETE);
    f.put('powerhouse', ...POWERHOUSE, { y: 3.26, turn: 0, big: [110, 600] });
    f.put('substation', 2502, 6328, { y: 3.1, turn: 52, big: [90, 420] }); f.keep(2488, 6317, 24); f.put('heap', 2566, 6384, { y: 3.0, turn: 20, tint: 0xd8d2c4, big: [80, 420] }); f.put('heap', 2586, 6346, { y: 2.9, turn: 48, k: 0.8, tint: 0xc9a878, big: [80, 420] }); f.keep(2566, 6384, 15); f.keep(2586, 6346, 12);
    { const P = [[2452, 6262, 24], [2482, 6110, 8], [2500, 5950, 4], [2508, 5780, 0]]; P.forEach(([e, n, turn], i) => { const p = f.put('pylon_e', e, n, { y: 3, turn, big: [110, 900] }); f.dotOn(p, 0, 38.4, 0, 0xff3020, 2, 0.5); f.keep(e, n, 5); if (!i) return; const [e0, n0] = P[i - 1]; for (const [h, w] of [[23.3, 8.5], [28.3, 7], [33.3, 5.5]]) for (const s of [-1, 1]) this.g.rope([e0 + s * w, 3 + h, n0], [e + s * w, 3 + h, n], 5, 0.07, 0x3a4046, S.CONCRETE, 8); }); }
    CHIMNEYS.forEach(([e, n], i) => { f.put('chimney', e, n, { y: 3.26, turn: i * 40, big: [120, 700] }); for (const y of [57, 105]) for (const s of [-1, 1]) f.dot(-e + s * 5, 3 + y, n + s * 2, 0xff2414, 3.6, 0.45); });
    for (const [e, n] of [[2300, 6350], [2440, 6340], [2456, 6276]]) this.lamp(e, n, 3.26);
  }

  /** Small craft at rest; the ones that move are in tick(). */
  craft() {
    const { f, port } = this, at = (name, e, n, turn, tint = 0xffffff, big) => f.put(name, e, n, { y: 0, turn, tint, big });
    at('tug_a', 2966, 6780, 90); at('tug_a', 2930, 6779, 90); at('pilot', 2990, 6640, 0); at('pilot', 2990, 6618, 0); at('tug_a', 2640, 6720, 4);
    this.sail = [];
    for (const [name, tint, r, speed, phase] of [['tug_a', 0xffffff, 62, 3.2, 0], ['pilot', 0xffffff, 150, 7, 9]]) { const m = port.stock.mover(name, tint); this.sail.push({ m, r, speed, phase }); }
  }

  tick(time) {
    const S_ = 11; // seconds the trolley takes for one leg
    for (const c of this.movers) {
      const T = ((time * 0.9 + c.phase) % 66) / S_, leg = Math.floor(T), u = T - leg, e = u * u * (3 - 2 * u); // out, down, up, back, down, up
      const out = leg === 0 ? e : leg < 3 ? 1 : leg === 3 ? 1 - e : 0, low = leg === 1 || leg === 4 ? e : leg === 2 || leg === 5 ? 1 - e : 0, z = -12 + out * 38, drop = 7 + low * (leg < 3 ? 14 : 29);
      const [a, b, l] = c.parts, x = -c.e - z; _M.makeRotationY(-Math.PI / 2); _M.setPosition(x, c.y + 41, c.n); a.matrix.copy(_M); _M.setPosition(x, c.y + 40.4, c.n); b.matrix.copy(_M); b.matrix.scale(_V.set(1, drop, 1)); _M.makeRotationY(0); _M.setPosition(x, c.y + 40.4 - drop, c.n); l.matrix.makeRotationY(Math.PI / 2).setPosition(x, c.y + 40.4 - drop, c.n); a.shown = b.shown = l.shown = true;
    }
    for (const q of this.sail) { // rounds in the turning basin
      const a = q.phase + (time * q.speed) / q.r, k = q.r > 100 ? 0.6 : 0.8, e = 2830 + Math.cos(a) * q.r * 0.9, n = 6460 + Math.sin(a) * q.r * 1.0, de = -Math.sin(a) * 0.9, dn = Math.cos(a); q.m.matrix.makeRotationY(Math.atan2(-de, dn)).setPosition(-e, Math.sin(time * 0.8 + q.r) * 0.06 * k, n);
    }
  }
}
const _M = new THREE.Matrix4(), _V = new THREE.Vector3();
