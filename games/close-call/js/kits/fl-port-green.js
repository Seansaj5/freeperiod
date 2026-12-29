// The north end of the inlet: the dunes with their sea oats on the ocean side of A1A, and on the other side, between A1A and the loop of
// 17th Street, a park round a pool with three steel sails, the beach's car park and the lane behind the inns. You see it from above, coming
// down from the high bridge.
import { S } from '../surface.js';
import { rng } from '../util.js';
import { fieldMaterial, fieldMesh, shuffle, tuft } from './west-field.js';
import { hash, pick } from './west-site.js';

/** Dunes along a1an, from station to station; boardwalks and bars stand in the gaps. */
const DUNES = [[5552, 5700], [5716, 5862], [5900, 6046], [6064, 6196], [6214, 6312], [6350, 6470]], OUTS = [8.1, 9.4, 10.8, 12.2, 13.6, 15, 16.6, 18.4, 20.4, 23, 26.5], SAND = 0xe6d6b4;
export const PATHS = [5708, 6055, 6205];
const soft = (t) => t * t * (3 - 2 * t), clamp = (v) => Math.max(0, Math.min(1, v));
/** How much higher than the flat sand it is there. */
export function dune(s, o) {
  if (o < 8.2 || o > 26.4) return 0; let d = 0; for (const [a, b] of DUNES) d = Math.max(d, soft(clamp(Math.min(s - a, b - s) / 14)));
  return d * Math.exp(-(((o - 15.5) / 4.6) ** 2)) * (1.05 + 0.35 * Math.sin(s * 0.17) + 0.22 * Math.sin(s * 0.41 + 1)) * clamp((26.4 - o) / 4);
}

export class Green {
  constructor(port) {
    this.port = port; this.f = port.fixed; this.g = port.floor; this.uT = port.uT; this.live = [];
    this.oats = tuft(9, 0.34, 1.25, rng(37), [0.16, 0.20, 0.07], [0.86, 0.74, 0.42], 0.03); this.mat = port.x.mat(fieldMaterial(this.uT));
    this.parking(); this.park(); this.grove(); this.lane();
  }

  /** The car park north of the towers, and the way under the bridge to the sand. */
  parking() {
    const { f, g } = this, y = 3.2; g.rect(3575, 6907, 150, 48, 0, y, 0x595b5f); g.rect(3575, 6907, 146, 3, 0, y + 0.04, 0x55792f, S.GRASS, g.paint);
    const CARS = [...'abcdefghi'].map((k) => 'parked_' + k), TINT = [0xf4f4f2, 0xc8302a, 0x2a5a9a, 0x2a2c30, 0xb8bcc0, 0xe8b030, 0x3a8a8a, 0x7a2a3a];
    for (const [n, back] of [[6889, 0], [6901.5, 1], [6912.5, 0], [6925, 1]]) for (let i = 0; i <= 45; i++) { const e = 3507 + i * 3; g.line(e - 1.5, n - 2.7, e - 1.5, n + 2.7, 0.12, y + 0.03); if (i < 45 && hash(i, n) < 0.52) f.put(pick(CARS, hash(i, n, 2)), e, n, { y: y + 0.01, turn: back ? 180 : 0, tint: pick(TINT, hash(i, n, 3)) }); }
    for (let i = 0; i < 12; i++) f.put(i % 3 ? 'coconut' : 'royal', 3508 + i * 12.2, 6907, { y, turn: i * 77, k: 0.85 + hash(i, 4) * 0.3 });
    for (let i = 0; i < 4; i++) this.lamp(3522 + i * 36, 6907, 13);
    g.rect(3689, 6907, 80, 5, 90, y - 0.02, 0xd8c8ac, S.STONE); for (const e of [3657, 3664, 3712, 3722]) for (const s of [-1, 1]) f.put(e < 3700 ? 'royal' : 'coconut', e, 6907 + s * 5, { y: 3.12, turn: e * 7 + s, k: 0.9 });
    for (const e of [3510, 3562, 3614]) f.keep(e, 6907, 30);
  }
  lamp(e, n, r = 11, k = 0.3) { this.f.put('portlamp', e, n, { y: 3.2, k }); this.f.dot(-e, 3.2 + 29 * k, n, 0xffe0b0, 2.2); this.f.pool(-e, 3.3, n, r, 0xffcf94); }

  /** Lawns, a round pool with the three sails, a ring of palms, pavilions, a bar under palm leaves. */
  park() {
    const { f, g } = this, y = 3.2, E = 3572, N = 6988, ring = (r, k = 40) => Array.from({ length: k }, (_, i) => [E + Math.cos((i / k) * 6.2832) * r, N + Math.sin((i / k) * 6.2832) * r]);
    g.area([[3502, 6933], [3627, 6933], [3627, 7128], [3586, 7128], [3562, 7090], [3538, 7050], [3502, 7008]], y, 0x4e7a34, S.GRASS);
    const path = (P, w, col = 0xd8c8ac) => { for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], L = Math.hypot(c - a, d - b); g.rect((a + c) / 2, (b + d) / 2, w, L + w * 0.5, (Math.atan2(c - a, d - b) * 180) / Math.PI, y + 0.04, col, S.STONE, g.paint); } };
    path([[3572, 6931], [3572, 6972]], 6); path([[3586, 6996], [3604, 7012], [3614, 7036], [3612, 7066], [3604, 7090], [3600, 7126]], 3); path([[3556, 6988], [3530, 6990], [3506, 6996]], 3); path([[3588, 6982], [3610, 6976], [3627, 6976]], 3);
    g.area(ring(17.5), y + 0.07, 0xd8c8ac, S.STONE, { on: g.paint }); g.area(ring(11), y + 0.12, 0x4fc4d8, S.POOL, { on: g.paint });
    f.put('sails3', E, N, { y, turn: 60, big: [90, 420] }); f.pool(-E, y + 0.2, N, 20, 0x9fe8ff); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832 + 0.39, e = E + Math.cos(a), n = N + Math.sin(a), at = (r) => [E + (e - E) * r, N + (n - N) * r], turn = (Math.atan2(E - e, N - n) * 180) / Math.PI; f.dot(-at(11.4)[0], y + 0.7, at(11.4)[1], 0x9fe8ff, 1.2); f.put('bench', ...at(16.4), { y: y + 0.08, turn }); f.put('royal', ...at(21), { y, turn: i * 50, k: 1.1 }); for (const d of [-0.16, 0.16]) f.put('flowerbed', E + Math.cos(a + d) * 18.6, N + Math.sin(a + d) * 18.6, { y, turn: turn + 90, tint: i % 2 ? 0xff8a4a : 0xffd040 }); if (i % 3 === 0) f.put('person_g', ...at(16.4), { y: y + 0.1, turn }); }
    f.put('pavilion', 3530, 6962, { y, turn: 0 }); f.put('pavilion', 3611, 6954, { y, turn: 90 }); f.put('tikibar', 3594, 7040, { y, turn: 110 }); f.put('flags3', 3560, 6937, { y, turn: 180 }); f.put('flags3', 3584, 6937, { y, turn: 180 }); f.dot(-3594, y + 3.2, 7040, 0xffc070, 3);
    const TREES = ['oak', 'poinciana', 'coconut', 'date_palm', 'sabal', 'almond', 'coconut', 'sea_grape'], LOW = ['hibiscus', 'croton', 'bush_flower', 'bougainvillea', 'agave'];
    for (let i = 0; i < 120; i++) { const e = 3504 + hash(i, 1) * 120, n = 6936 + hash(i, 2) * 188; if (e < 3504 + Math.max(0, n - 7004) * 0.68 + 6 || Math.hypot(e - E, n - N) < 25 || Math.abs(e - E) < 6 && n < N || Math.hypot(e - 3594, n - 7040) < 11 || Math.abs(e - 3609) < 6 && n > 6996 || Math.hypot(e - 3530, n - 6962) < 11 || Math.hypot(e - 3611, n - 6954) < 11 || Math.abs(n - 6990) < 5 || Math.abs(n - 6977) < 4) continue; const low = i % 5 > 2; f.put(pick(low ? LOW : TREES, hash(i, 3)), e, n, { y, turn: i * 47, k: 0.8 + hash(i, 4) * 0.5, tint: low ? pick([0xff5a8a, 0xffb040, 0xff6a50, 0xf4f4f4], hash(i, 5)) : 0xffffff }); }
    for (const [e, n] of [[3578, 6950], [3566, 6964], [3606, 7010], [3618, 7040], [3608, 7082], [3596, 7112], [3540, 6984], [3512, 6990], [3600, 6974]]) { f.dot(-e, y + 3.6, n, 0xffe2b0, 1.5); f.pool(-e, y + 0.14, n, 7, 0xffcf94); }
    for (const [e, n, r] of [[3530, 6965, 30], [3572, 6988, 32], [3610, 6965, 26], [3560, 7030, 26], [3600, 7030, 28], [3606, 7080, 24], [3598, 7112, 18]]) f.keep(e, n, r);
  }

  /** The grove where the bridge of 17th Street comes down. */
  grove() {
    const { f, g } = this, y = 3.19; g.area([[3345, 6892], [3498, 6892], [3498, 7000], [3440, 6976], [3370, 6950]], y, 0x4e7a34, S.GRASS); g.rect(3420, 6908, 150, 3, 90, y + 0.04, 0xd8c8ac, S.STONE, g.paint);
    for (let i = 0; i < 90; i++) { const e = 3350 + hash(i, 21) * 144, n = 6894 + hash(i, 22) * 100, low = i % 5 > 2; if (n > 6938 + (e - 3350) * 0.38 || Math.abs(n - 6908) < 4 || f.taken(-e, n, 3)) continue; f.put(pick(low ? ['hibiscus', 'croton', 'bush_flower', 'bougainvillea'] : ['coconut', 'royal', 'oak', 'sabal', 'sea_grape', 'poinciana'], hash(i, 23)), e, n, { y, turn: i * 53, k: 0.8 + hash(i, 24) * 0.5, tint: low ? pick([0xff5a8a, 0xffb040, 0xff6a50, 0xf4f4f4], hash(i, 25)) : 0xffffff }); }
    for (const e of [3365, 3400, 3435, 3470]) { f.dot(-e, y + 3.6, 6911, 0xffe2b0, 1.5); f.pool(-e, y + 0.14, 6909, 7, 0xffcf94); }
  }

  /** The lane behind the inns, with their cars, and the pools between them. */
  lane() {
    const { f, g } = this, y = 3.21, P = [[3634, 6930], [3634, 7140], [3637, 7330], [3637, 7396]]; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i]; g.rect((a + c) / 2, (b + d) / 2, 6.2, Math.hypot(c - a, d - b) + 2, (Math.atan2(c - a, d - b) * 180) / Math.PI, y, 0x605f60); }
    for (let i = 0; i < 30; i++) { const n = 7008 + i * 11, side = i % 2 ? 1 : -1; if (hash(i, 6) < 0.45 && n < 7330) f.put('parked_' + 'abcdefghi'[Math.floor(hash(i, 7) * 9)], 3634 + side * 1.9, n, { y: y + 0.01, turn: side > 0 ? 0 : 180, tint: pick([0xf4f4f2, 0xc8302a, 0x2a5a9a, 0xe8b030, 0x3a8a8a], hash(i, 8)) }); if (i % 4 === 1) this.lamp(3638.6, n + 4, 9, 0.2); }
    for (const [n, tint] of [[7166, 0xff6a55], [7226, 0xffc93a], [7284, 0x18a3a8]]) { // a garden with a pool behind every second inn
      const e = 3617; g.rect(e, n, 23, 42, 0, 3.2, 0xd8ccb8, S.STONE); g.rect(e, n, 9, 22, 0, y + 0.04, 0xf4eee0, S.STONE, g.paint); g.rect(e, n, 7.4, 20, 0, y + 0.08, 0x4fc4d8, S.POOL, g.paint); f.pool(-e, y + 0.16, n, 12, 0x8fe4ff);
      for (let k = -3; k <= 3; k++) for (const s of [-1, 1]) if (hash(k, s, n) < 0.75) f.put('lounger', e + s * 7, n + k * 3, { y: 3.21, turn: s * -90, tint }); for (const [a, b, m] of [[-10, -19, 'royal'], [10, -19, 'coconut'], [-10, 19, 'coconut'], [10, 19, 'royal'], [0, -19, 'hibiscus'], [0, 19, 'croton'], [5, 15, 'umbrella'], [-5, -15, 'umbrella']]) f.put(m, e + a, n + b, { y: 3.2, turn: a * 9 + b, tint: m === 'umbrella' ? tint : 0xffffff });
      f.keep(e, n - 11, 14); f.keep(e, n + 11, 14);
    }
    for (let n = 6995; n < 7394; n += 9) f.keep(3634 + (n > 7140 ? 2 : 0), n, 4.6);
  }

  // ---------------------------------------------------------------- called for a stretch of a1an

  /** Hills of sand between the promenade and the beach, and what grows on them. */
  dunes(t, c, a, b, r) {
    const { land } = t, { road } = c, m = OUTS.length, e = 0.6, list = [];
    for (const [d0, d1] of DUNES) {
      const s0 = Math.max(a, d0), s1 = Math.min(b, d1); if (s1 - s0 < 1) continue; const n = Math.max(1, Math.round((s1 - s0) / 4)), rows = [];
      for (let i = 0; i <= n; i++) {
        const s = s0 + ((s1 - s0) * i) / n, w = road.wallAt(s, 1), h = road.toWorld(s, 0, _p).h, fx = Math.sin(h), fz = Math.cos(h);
        rows.push(OUTS.map((o) => { const y = dune(s, o), gs = (dune(s + e, o) - y) / e, go = (dune(s, o + e) - y) / e, k = Math.hypot(1, gs, go), p = c.local(s, w + o, 0); return land.v(p[0], 3.1 + y, p[2], (-gs * fx + go * fz) / k, 1 / k, (-gs * fz - go * fx) / k, SAND, S.SAND, s, o, 1); }));
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const A = rows[i][j], B = rows[i][j + 1], C = rows[i + 1][j + 1], D = rows[i + 1][j]; land.i.push(A, B, C, A, C, D); }
      for (let i = Math.round((s1 - s0) * (this.port.x.hi ? 15 : 4)); i > 0; i--) { const s = s0 + r() * (s1 - s0), o = 15.6 + (r() + r() - 1) * 7, q = r() * 6.28, p = c.local(s, road.wallAt(s, 1) + o, 0); list.push(p[0], 3.06 + dune(s, o), p[2], 0.7 + r() * 0.6, Math.cos(q), Math.sin(q), r(), 0.7 + r() * 0.75); }
    }
    if (!list.length) return; const mesh = fieldMesh(this.oats, shuffle(list, r), this.mat), mid = c.at((c.s0 + c.s1) / 2, 0), q = { mesh, x: mid.x, z: mid.z }; mesh.userData.noShadow = true; c.meshes.push(mesh); this.live.push(q); mesh.geometry.addEventListener('dispose', () => this.live.splice(this.live.indexOf(q), 1));
  }

  tick(time, cam) { // fewer plants with distance, none beyond 260 m
    const at = cam.position, x = at.x, z = at.z, far = 260 * this.port.x.graphics.sceneryScale;
    for (let i = 0; i < this.live.length; i++) { const q = this.live[i], k = (Math.hypot(q.x - x, q.z - z) - 60) / far; q.mesh.visible = k < 1; q.mesh.geometry.instanceCount = Math.ceil(q.mesh.userData.count * (k < 0.3 ? 1 : Math.max(0.12, 1 - (k - 0.3) * 1.3))); }
  }
}
const _p = {};
