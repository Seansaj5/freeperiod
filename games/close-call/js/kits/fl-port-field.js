// The airport south of 17th Street: jets at the gates, private jets along the fence, two runways, and airliners that come in low, one
// after another over 17th Street and over the bridge of A1A.
import * as THREE from 'three';
import { dotGeometry } from './west.js';
import { S } from '../surface.js';
import { smooth } from '../util.js';
import { hash, pick } from './west-site.js';
import { RAD } from './fl-port-fixed.js';
import { RUNWAYS, TOWER } from './fl-port-plan.js';

const Y = 3.24, TAR = 0x5f5d59, OLD = 0x716e68, SLAB = 0xa3a199, YELLOW = 0xe6b02c, WHITE = 0xf0f0ec;
/** The fleets of three airlines nobody has flown with. */
const FLEET = [['jet_a', 0x12a5a0], ['jet_b', 0xff7a4a], ['jet_a', 0x3a57c8], ['jet_b', 0x12a5a0], ['jet_a', 0xff7a4a], ['jet_b', 0x3a57c8]], HEAVY = [['jumbo', 0x3a57c8], ['jumbo', 0xff7a4a]], TRIM = [0xf8f8f4, 0xf4f0e6, 0xe8eef0, 0x2c3440, 0xf8f8f4, 0xc9d4d8];
const HALLS = [1737.5, 1812.5, 1887.5, 1962.5], GLASS = 6670; // the terminal: middles of its halls, and where the front is

export class Field {
  constructor(port) { this.port = port; this.f = port.fixed; this.g = port.floor; this.ground(); for (const r of RUNWAYS) this.runway(r); this.gates(); this.private_(); this.land(); this.fly(); }

  ground() {
    const { g } = this;
    g.area([[1640, 6600], [1690, 6560], [2010, 6560], [2010, 6636], [2230, 6636], [2230, 6762], [1590, 6762], [1590, 6640]], Y, SLAB, S.CONCRETE); // the apron
    g.area([[1612, 6768], [1905, 6768], [1905, 6832], [1612, 6826]], Y, 0xb0aea6, S.CONCRETE); // private jets
    for (const [e, n, w, l, turn] of [[1850, 6170, 23, 1080, 90], [2212, 6410, 23, 460, 0], [1560, 6690, 23, 170, 0], [1330, 6125, 23, 90, 0], [1700, 6125, 23, 90, 0], [2060, 6125, 23, 90, 0], [2380, 6125, 23, 90, 0]]) { g.rect(e, n, w + 9, l, turn, Y - 0.02, OLD); g.rect(e, n, w, l, turn, Y + 0.02, TAR); g.rect(e, n, 0.4, l, turn, Y + 0.05, YELLOW, S.PAINT, g.paint); }
    g.line(1570, 6745, 2212, 6745, 0.4, Y + 0.02, YELLOW, null); g.line(1600, 6759, 2225, 6759, 0.3, Y + 0.02, WHITE, [6, 6]);
    for (let e = 1300; e < 2400; e += 46) for (const n of [6156, 6184]) this.f.dot(-e, 3.7, n, 0x2f5aff, 1); for (let e = 1600; e < 2220; e += 30) this.f.dot(-e, 3.7, 6759, 0x2f5aff, 1);
  }

  runway({ a, b, w }) {
    const { g, f } = this, de = b[0] - a[0], dn = b[1] - a[1], L = Math.hypot(de, dn), turn = Math.atan2(de, dn) / RAD, ue = de / L, un = dn / L, at = (s, x) => [a[0] + ue * s + un * x, a[1] + un * s - ue * x];
    const mark = (s, x, wide, long, col = WHITE) => g.rect(...at(s, x), wide, long, turn, Y + 0.06, col, S.PAINT, g.paint);
    g.rect(...at(L / 2, 0), w + 14, L + 60, turn, Y - 0.01, OLD); g.rect(...at(L / 2, 0), w, L, turn, Y + 0.03, TAR); for (const k of [-1, 1]) mark(L / 2, k * (w / 2 - 1.2), 0.8, L - 20);
    for (const end of [0, 1]) { const s = (d) => (end ? L - d : d); for (let i = 0; i < 10; i++) mark(s(24), (i - 4.5) * 3.6, 1.8, 30); for (const d of [110, 170, 230]) for (const k of [-1, 1]) for (let i = 0; i < (d < 150 ? 3 : 2); i++) mark(s(d), k * (6.5 + i * 2.4), 1.6, 22); g.rect(...at(s(270), 0), 7, 150, turn, Y + 0.045, 0x2a2b2e, S.RUBBER, g.paint); for (let i = -6; i <= 6; i++) { const [e, n] = at(s(-2), i * 3.4); f.dot(-e, 3.6, n, 0x40ff70, 1.5); } }
    for (let s = 80; s < L - 60; s += 50) mark(s, 0, 0.9, 28); for (let s = 0; s <= L; s += 42) for (const k of [-1, 1]) { const [e, n] = at(s, k * (w / 2 + 1.5)); f.dot(-e, 3.7, n, 0xfff0d0, 1.5); }
    // the lamps that lead a pilot in
    const east = w > 40, dir = east ? 1 : -1; for (let i = 1; i < 9; i++) { const [e, n] = at((east ? L : 0) + dir * i * 26, 0); if (n > 6838) break; f.put(i < 3 ? 'approach_low' : 'approach_high', e, n, { turn: turn + 90 * 0 }); for (let q = -3; q <= 3; q++) { const c = Math.cos(turn * RAD), s = Math.sin(turn * RAD); f.dot(-(e + c * q * 1.25), 3.2 + (i < 3 ? 6.4 : 10.4), n - s * q * 1.25, 0xfff2dc, 1.7); } f.dot(-e, i < 3 ? 10.2 : 14.2, n, 0xffffff, 3.6, 1.4); }
  }

  gates() {
    const { f, g } = this; for (const e of HALLS) f.put('air_terminal', e, 6655, { y: Y, big: [70, 420] }); for (const [e, k] of [[1692, 1], [2007, -1]]) f.put('warehouse', e + k * -6, 6652, { y: Y, turn: 90 * k, k: 0.55, tint: 0xf0ebe0 });
    let i = 0; for (const [e, big] of [[1716, 0], [1764, 0], [1822, 1], [1880, 0], [1930, 0], [1980, 0]]) {
      const [name, tint] = big ? HEAVY[0] : FLEET[i++ % 6], n = GLASS + (big ? 43 : 34); g.rect(e, n - 4, 0.4, 44, 0, Y + 0.02, YELLOW, S.PAINT, g.paint); if (e === 1930) { f.put('pushback', e + 6, n - 6, { y: Y, turn: 30 }); continue; }
      f.put(name, e, n, { y: Y, turn: 180, tint, big: [70, 420] }); f.put('jet_bridge', e - (big ? -1 : 0), GLASS + 20, { y: Y + (big ? 1.2 : -0.1) }); f.put('bag_train', e + 8, n + 8, { y: Y, turn: 40 + 60 * hash(e) }); f.put(pick(['fuel_truck', 'stairs_truck', 'apron_bus'], hash(e, 2)), e - 13, n + 6, { y: Y, turn: 70 + 40 * hash(e, 3), tint: 0x12a5a0 });
      f.dot(-e, 14 + big * 5, n + 17, 0xff3020, 1.6, 0.8);
    }
    for (const e of [1742, 1794, 1850, 1905, 1955, 2030, 2090]) { f.put('flood_mast', e, 6733, { y: Y, turn: 180 }); for (const k of [-1.4, 0, 1.4]) f.dot(-e - k, Y + 22.6, 6733, 0xfff0d0, 2.2); f.pool(-e, Y + 0.09, 6722, 30, 0xffdca8); }
    f.put('jumbo', 2150, 6722, { y: Y, turn: -64, tint: HEAVY[1][1], big: [80, 420] }); f.put('stairs_truck', 2133, 6748, { y: Y, turn: 150 }); f.put('hangar', 2100, 6652, { y: Y, turn: 0, tint: 0x12a5a0, k: 1.05, big: [70, 420] });
    f.put('air_tower', ...TOWER, { y: Y, turn: 0, big: [90, 700] }); f.dot(-TOWER[0], Y + 55.6, TOWER[1], 0x40ff90, 4.6, 0.35); f.put('windsock', 1590, 6560, { y: 3.2 }); f.put('windsock', 2300, 6120, { y: 3.2 });
    for (const [e, n, turn] of [[1640, 6745, -90], [2212, 6520, 180]]) f.put(pick(FLEET, hash(e, n))[0], e, n, { y: Y, turn, tint: 0xff7a4a, big: [70, 420] });
  }

  /** What stands along the fence of 17th Street: private jets by the dozen, their hangars, the lounge, the garage of the rental cars. */
  private_() {
    const { f } = this, P = { y: Y }; for (const [e, n] of [[1452, 6786], [1512, 6798], [1572, 6786], [1560, 6752]]) { f.put('flood_mast', e, n, { ...P, turn: 0, k: 0.6 }); f.dot(-e, Y + 13.6, n, 0xfff0d0, 2); f.pool(-e, Y + 0.09, n + 8, 24, 0xffe0b0); } f.put('biz_hangar', 1632, 6798, { ...P, turn: 90, tint: 0xf2efe6, big: [90, 420] }); f.put('biz_hangar', 1592, 6720, { ...P, turn: 90, tint: 0xd4e6e4, big: [90, 420] }); f.put('fbo', 1920, 6828, { ...P, turn: 0, big: [90, 420] });
    let i = 0; for (let k = 0; k < 13; k++) { const e = 1674 + k * 17, n = k % 2 ? 6779 : 6811, turn = 160; if (k > 11) continue; const big = hash(++i, 3) > 0.45; f.put(big ? 'biz_b' : 'biz_a', e, n, { ...P, turn: turn + (hash(i, 9) - 0.5) * 8, tint: TRIM[i % TRIM.length], big: [100, 420] }); f.keep(e, n, 12); }
    for (const [e, n] of [[1676, 6836], [1800, 6834], [1890, 6810]]) { f.put('flood_mast', e, n, { ...P, turn: 180, k: 0.7 }); f.dot(-e, Y + 15.8, n, 0xfff0d0, 2.4); f.pool(-e, Y + 0.09, n - 12, 26, 0xffe0b0); } f.put('fuel_truck', 1726, 6790, { ...P, turn: 60 }); f.put('pushback', 1806, 6792, { ...P, turn: -40 });
    f.put('air_garage', 2054, 6812, { ...P, turn: 0, big: [90, 420] }); for (const [e, n, r] of [[1632, 6798, 26], [1920, 6828, 22], [2028, 6812, 22], [2060, 6812, 22], [2088, 6812, 22], [2100, 6812, 14]]) f.keep(e, n, r);
  }
  /** The side of the terminal away from 17th Street, seen from the air only. */
  land() { const { g, f } = this; g.area([[1700, 6480], [2000, 6480], [2000, 6556], [1700, 6556]], Y, 0x6b6863, S.ASPHALT); for (let e = 1712; e < 1996; e += 6) for (const n of [6500, 6535]) g.rect(e, n, 0.15, 30, 0, Y + 0.02, WHITE, S.PAINT, g.paint); for (let i = 0; i < 26; i++) f.put(i % 3 ? 'royal' : 'oak', 1700 + i * 12, 6560, { k: 1 }); }

  /** Two airliners take turns to come in, one from either side; a third taxis round; the Coast Guard's helicopter does its round. */
  fly() {
    const st = this.port.stock, go = (name, tint) => { const o = new THREE.Object3D(); o.copyTo = st.mover(name, tint); o.copyTo.shown = false; return o; };
    this.jets = [go('jet_a', 0x12a5a0), go('jumbo', 0x3a57c8), go('jet_b', 0xff7a4a), go('jet_a', 0x3a57c8)]; this.taxi = go('jet_b', 0x3a57c8); this.heli = go('heli', 0xffffff); this.rotor = go('rotor', 0xffffff); this.all = [...this.jets, this.taxi, this.heli, this.rotor];
    this.way = [RUNWAYS[1], RUNWAYS[0]].map((r, i) => { const [a, b] = i ? [r.b, r.a] : [r.a, r.b], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { e: a[0], n: a[1], ue: (b[0] - a[0]) / L, un: (b[1] - a[1]) / L, L }; }); // where they touch down, and which way
    const lights = [], c = new THREE.Color(), add = (x, y, z, h, s, b = 0) => { c.set(h); lights.push(x, y, z, Math.sqrt(c.r), Math.sqrt(c.g), Math.sqrt(c.b), s, b, 0); }; for (const k of [-1, 1]) add(k * 3.4, 3.6, 12, 0xfff4dc, 6); add(0, 2.4, 16, 0xffffff, 4); add(-17, 4.6, -5, 0xff3020, 2.2); add(17, 4.6, -5, 0x30ff60, 2.2); add(0, 8, -3, 0xffffff, 3.4, 1.1);
    this.beam = new THREE.Points(dotGeometry(lights), this.port.dotMat); this.beam.frustumCulled = false; this.port.group.add(this.beam);
  }
  tick(time) {
    const T = 34, lap = Math.floor(time / T), t = time - lap * T, w = this.way[lap % 2], v = 76, down = 170, u = (t - 13.5) * v, stop = 8; let d = u; // d: metres past the threshold
    if (u > down) { const k = Math.min((u - down) / v, stop * 1.7); d = down + v * k - (v / (stop * 3.4)) * k * k; }
    const y = Math.max(0, (down - d) * 0.086 - 1.4 * smooth(260, 0, down - d) * smooth(0, 60, down - d)), e = w.e + w.ue * d, n = w.n + w.un * d, turn = Math.atan2(-w.ue, w.un), rolling = d >= down;
    for (let i = 0; i < 4; i++) { const m = this.jets[i]; if (!(m.copyTo.shown = i === lap % 4 && d < w.L - 40)) continue; m.position.set(-e, 3.3 + y, n); m.rotation.set(rolling ? 0 : -0.07 * smooth(0, 60, down + 40 - d), turn, 0, 'YXZ'); }
    this.beam.visible = this.port.night.value > 0.03 && d < w.L - 40; this.beam.position.set(-e, 3.3 + y, n); this.beam.rotation.y = turn;
    { const L = 1010, s = (time * 7) % (L * 2), out = s < L ? s : 2 * L - s; this.taxi.copyTo.shown = true; this.taxi.position.set(-(1345 + out), 3.3, 6170); this.taxi.rotation.y = s < L ? -Math.PI / 2 : Math.PI / 2; }
    { const a = time * 0.085, E = 3560 + Math.cos(a) * 420, N = 6480 + Math.sin(a) * 330, h = 74 + Math.sin(a * 2) * 8, r = Math.atan2(Math.sin(a) * 420, Math.cos(a) * 330); this.heli.position.set(-E, h, N); this.heli.rotation.set(0.12, r, -0.14, 'YXZ'); this.heli.copyTo.shown = this.rotor.copyTo.shown = true; this.heli.updateMatrix(); this.rotor.position.set(0, 3.9, 0).applyMatrix4(this.heli.matrix); this.rotor.rotation.set(0.12, time * 23, 0, 'YXZ'); }
    for (const o of this.all) if (o.copyTo.shown) { o.updateMatrix(); o.copyTo.matrix.copy(o.matrix); }
  }
  dispose() { this.beam.geometry.dispose(); }
}
