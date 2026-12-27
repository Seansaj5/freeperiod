// The Everglades: a sea of sawgrass on both sides of a low bank, still ponds, cypress domes hung with moss, and nothing lit
// but fireflies and the eyes of alligators. Every few kilometres somebody sells airboat rides.
import * as THREE from 'three';
import { groundAt } from '../land.js';
import { hash, lerp, smooth } from '../util.js';
import { CELLS, signsOf } from './west-atlas.js';
import { BOX, FLOOD, LAMP, MATTE, NEON, RIBS, bytes, forge, shadeOf, solid } from './west-forge.js';
import { shuffle, tuft } from './west-field.js';
import { CLOTH, HOT, PAINTS, TRIM, board, oldCar, person, pick, plate, pole, tree, wire } from './west-common.js';

const WILD = signsOf('wild'), WOOD = 0x8a6f52, GREY = 0x9a8c7a, THATCH = 0xb09a62, MOSS = 0xa3ad90;
// one-off places by road: [station, side, what, half width along the road, metres of clearing beyond the kerb]
const PLACES = {
  west: [[7330, 1, 'jack', 40, 62], [7760, -1, 'walk', 9, 74], [8230, 1, 'village', 26, 46], [8560, -1, 'moe', 24, 40], [9060, 1, 'walk', 9, 74], [9400, -1, 'village', 26, 46], [9730, 1, 'moe', 24, 40]],
  cardsound: [[430, 1, 'moe', 24, 40], [1110, -1, 'village', 26, 46], [1560, 1, 'walk', 9, 74]],
  krome: [[2230, 1, 'walk', 9, 74], [2830, -1, 'jack', 40, 62], [3560, 1, 'village', 26, 46], [4330, -1, 'moe', 24, 40], [5060, 1, 'walk', 9, 74]],
};
const SIGNS = { west: [[7110, 1, 14], [7560, 1, 12], [8110, -1, 11], [8420, 1, 10], [8900, -1, 15], [9250, 1, 12], [9900, -1, 10], [10110, 1, 13]], cardsound: [[250, 1, 13], [900, -1, 15], [1350, 1, 12]], krome: [[1950, 1, 15], [2560, -1, 14], [3150, 1, 12], [3900, -1, 11], [4700, 1, 13]] };

// ---------------------------------------------------------------- animals

/** An alligator, 3.6 m, nose at +z. open: jaws apart. */
export function gator(f, open = false, hex = 0x46523c, belly = 0xc2bb8c) {
  const bend = (z) => (z < 0 ? -0.2 * z * z * 0.75 : 0), R = ([z, w, h, y]) => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 6.283 + 0.39; return [bend(z) + Math.cos(a) * w, y + Math.sin(a) * h, z]; });
  f.loft([[-2.2, 0.02, 0.03, 0.09], [-1.6, 0.08, 0.11, 0.14], [-0.9, 0.17, 0.17, 0.2], [-0.2, 0.34, 0.22, 0.26], [0.5, 0.37, 0.24, 0.28], [0.95, 0.25, 0.19, 0.27], [1.15, 0.22, 0.15, 0.28]].map(R), (j, i) => (i > 3 ? belly : i === 1 || i === 2 ? hex : shadeOf(hex, 0.8)));
  // the back's two rows of plates run together into the tail's one
  for (let i = 0; i < 13; i++) { const z = 0.75 - i * 0.21, x = bend(z), y = z > -0.3 ? 0.47 : 0.45 + (z + 0.3) * 0.17, s = z > -0.7 ? 0.1 : 0; for (const k of s ? [-1, 1] : [1]) f.tri([x + k * s, y - 0.05, z + 0.08], [x + k * s, y - 0.05, z - 0.1], [x + k * s, y + 0.09, z - 0.06], shadeOf(hex, 0.7), true); }
  const jaw = (up) => { const r = [[0, 0.2, 0.09], [0.3, 0.17, 0.08], [0.62, 0.11, 0.055], [0.86, 0.1, 0.05], [0.94, 0.03, 0.02]]; f.loft(r.map(([z, w, h]) => [[w, 0, z], [w * 0.7, up * h, z], [-w * 0.7, up * h, z], [-w, 0, z]]).map((q) => (up > 0 ? q : q.reverse())), up > 0 ? hex : belly); for (let i = 0; i + 1 < 4; i++) { const [a, w] = r[i], [b, v] = r[i + 1], q = [[-w, 0, a], [w, 0, a], [v, 0, b], [-v, 0, b]]; if (up < 0) q.reverse(); f.quad(...q, 0xe08a86); } for (let i = 0; i < 6; i++) for (const k of [-1, 1]) { const z = 0.14 + i * 0.13, w = 0.185 - i * 0.017; f.tri([k * w, 0, z], [k * w, 0, z + 0.06], [k * w * 0.96, -up * 0.075, z + 0.03], 0xfff8e0, true); } };
  f.at(0, 0.25, 1.1, 0, () => jaw(-1)); f.at(0, 0.27, 1.1, 0, () => { jaw(1); for (const k of [-1, 1]) { f.ball(k * 0.12, 0.1, 0.1, 0.06, 0.07, 0.08, shadeOf(hex, 1.1), 6, 4); f.box(k * 0.155, 0.1, 0.12, 0.03, 0.04, 0.05, 0xe8c030, 'lrf'); } f.ball(0, 0.06, 0.85, 0.07, 0.04, 0.05, shadeOf(hex, 0.8), 5, 3); }, 1, open ? -0.62 : 0);
  for (const [z, d] of [[0.72, 1], [-0.1, -1]]) for (const k of [-1, 1]) { f.tube([[k * 0.28, 0.24, z], [k * 0.52, 0.2, z - d * 0.05], [k * 0.55, 0.03, z + d * 0.12]], 0.085, shadeOf(hex, 0.8), 5, 0.05); f.box(k * 0.57, 0, z + d * 0.16, 0.16, 0.05, 0.2, shadeOf(hex, 0.7), 'fklrt'); }
}
/** Only what shows of one that is swimming. */
const lurker = (f) => { for (let i = 0; i < 9; i++) f.ball(Math.sin(i * 0.5) * 0.12, 0, -0.5 - i * 0.24, 0.17 - i * 0.014, 0.07 - i * 0.005, 0.14, 0x3c4634, 5, 3); f.ball(0, 0, 0.1, 0.17, 0.09, 0.3, 0x46523c, 6, 3); f.ball(0, 0.01, 0.75, 0.08, 0.06, 0.12, 0x46523c, 5, 3); for (const k of [-1, 1]) f.ball(k * 0.1, 0.09, 0.06, 0.05, 0.06, 0.06, 0xb8a040, 5, 3); };
/** A wading bird; plumage in slot 1. */
function heron(f, down = false) {
  for (const k of [-0.07, 0.07]) f.tube([[k, 0, 0], [k * 1.3, 0.34, -0.05], [k, 0.72, 0]], 0.014, 0x3a3428, 3);
  f.as(MATTE, 1, () => { f.at(0, 0.86, -0.05, 0, () => f.ball(0, 0, 0, 0.13, 0.15, 0.3, 0xffffff, 7, 4, 0.7), 1, -0.45); f.tri([0.07, 0.8, -0.2], [-0.07, 0.8, -0.2], [0, 0.58, -0.46], 0xd8d8d8, true); f.tube(down ? [[0, 0.95, 0.18], [0, 1.02, 0.4], [0, 0.7, 0.6], [0, 0.42, 0.62]] : [[0, 0.95, 0.16], [0, 1.12, 0.3], [0, 1.28, 0.18], [0, 1.5, 0.24]], 0.045, 0xffffff, 5, 0.03); });
  const [y, z] = down ? [0.38, 0.64] : [1.54, 0.28]; f.as(MATTE, 1, () => f.ball(0, y, z, 0.05, 0.055, 0.085, 0xffffff, 6, 3)); f.at(0, y - 0.01, z + 0.05, 0, () => f.cyl(0, 0, 0, 0.022, 0.003, 0.24, 0xe8a030, 4, false), 1, down ? 2.6 : 1.6);
}
function vulture(f, spread) { f.ball(0, 0.3, 0, 0.14, 0.24, 0.17, 0x1c1a20, 6, 4); f.ball(0, 0.58, 0.1, 0.06, 0.07, 0.08, 0xa83a34, 5, 3); f.at(0, 0.56, 0.16, 0, () => f.cyl(0, 0, 0, 0.02, 0.002, 0.08, 0xe8dcc0, 4, false), 1, 1.8); f.tri([0.08, 0.2, -0.1], [-0.08, 0.2, -0.1], [0, -0.12, -0.2], 0x141218, true); if (spread) for (const k of [-1, 1]) { f.sheet([k * 0.1, 0.2, 0], [k * 0.75, 0.1, -0.05], [k * 0.8, 0.5, -0.05], [k * 0.1, 0.52, 0], 0x1c1a20); f.sheet([k * 0.45, 0.02, -0.04], [k * 0.95, 0.12, -0.06], [k * 0.8, 0.5, -0.05], [k * 0.45, 0.5, -0.03], 0x3a363e); } }

// ---------------------------------------------------------------- plants

/** A bald cypress standing in water, swollen at the foot, with grey moss hanging from every bough. */
function cypress(f, h, moss = 3) {
  const R = f.r, n = 7, ring = (y, r) => Array.from({ length: n }, (_, i) => { const a = -(i / n) * 6.283, q = r * (1 + (y < 1.4 ? 0.28 * (i % 2 ? 1 : -1) * (1.4 - y) / 2 : 0)); return [Math.cos(a) * q, y, Math.sin(a) * q]; }), b = 0.035 * h + 0.12;
  f.loft([ring(-1.4, b * 2.5), ring(0.5, b * 1.7), ring(2, b), ring(h * 0.6, b * 0.62), ring(h, b * 0.16)], (j) => (j < 1 ? 0x5f554a : 0x8f8678));
  const m = Math.round(h * 0.5) + 2;
  for (let i = 0; i < m; i++) {
    const u = 0.42 + 0.56 * (i / (m - 1)), y = h * u, a = i * 2.4 + R(), L = (1.15 - u) * h * 0.36 + 0.5, c = Math.cos(a), s = Math.sin(a);
    f.tube([[0, y, 0], [c * L * 0.8, y + 0.25, s * L * 0.8]], 0.07, 0x7a7064, 3, 0.03); f.ball(c * L * 0.5, y + 0.5, s * L * 0.5, L * 0.56, 0.75 + L * 0.34, L * 0.56, i % 3 ? 0x64864a : 0x7f954c, 6, 4, 0.38, 0.42);
    if (moss) for (let q = 0; q < moss; q++) { const d = L * (0.35 + 0.28 * q), x = c * d + (R() - 0.5) * 0.3, z = s * d + (R() - 0.5) * 0.3, l = 0.9 + R() * 1.6, t = R() * 3, w = 0.16 + R() * 0.14; f.tri([x - Math.cos(t) * w, y + 0.12, z - Math.sin(t) * w], [x + Math.cos(t) * w, y + 0.12, z + Math.sin(t) * w], [x + 0.05, y - l, z], MOSS, true); }
  }
}
/** A dome: tall trees in the deep middle, short ones round the edge. fine: the near version. */
function dome(f, seed, fine) {
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4 + seed, d = i ? 3 + 3.1 * Math.sqrt(i) : 0, h = 16.5 - d * 0.62 + hash(i, seed) * 2.5, x = Math.cos(a) * d * 1.25, z = Math.sin(a) * d;
    if (fine) f.at(x, 0, z, a, () => cypress(f, h, d > 7 ? 3 : 1)); else { f.cyl(x, -1, z, 0.5, 0.12, h * 0.7 + 1, 0x8f8678, 4, false); f.ball(x, h * 0.72, z, h * 0.17 + 0.7, h * 0.3, h * 0.17 + 0.7, i % 3 ? 0x5a7646 : 0x6d8048, 6, 4, 0.45, 0.3); }
  }
  if (fine) for (let i = 0; i < 14; i++) { const a = i * 1.7, d = 9 + (i % 4) * 1.6; f.cyl(Math.cos(a) * d * 1.2, -0.6, Math.sin(a) * d, 0.17, 0.06, 1 + (i % 3) * 0.28, 0x7a7064, 5); }
}
/** Red mangrove: a round dark crown on a cage of arching roots. */
function mangrove(f, h = 4) {
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + (i % 2) * 0.2, c = Math.cos(a), s = Math.sin(a), d = 1 + (i % 3) * 0.45; f.tube([[c * 0.12, h * 0.5, s * 0.12], [c * d * 0.7, h * 0.36, s * d * 0.7], [c * d, -0.7, s * d]], 0.055, 0x7a5a44, 3); }
  for (let i = 0; i < 5; i++) { const a = i * 1.26, d = i ? h * 0.3 : 0; f.ball(Math.cos(a) * d, h * (i ? 0.68 : 0.85), Math.sin(a) * d, h * 0.36, h * 0.25, h * 0.36, i % 2 ? 0x2f6a38 : 0x3f7c3e, 7, 4, 0.4, 0.28); }
}
/** Slash pine: bare trunk, tufts at the top. */
function pine(f, h) { f.cyl(0, -0.4, 0, 0.24, 0.1, h + 0.3, 0x7a5a48, 6, false); for (let i = 0; i < 7; i++) { const a = i * 2.4, y = h * (0.66 + 0.055 * i), d = (1.12 - y / h) * h * 0.42 + 0.2; f.tube([[0, y - 0.3, 0], [Math.cos(a) * d, y, Math.sin(a) * d]], 0.05, 0x7a5a48, 3); f.ball(Math.cos(a) * d, y + 0.15, Math.sin(a) * d, 1.05, 0.55, 1.05, i % 2 ? 0x3f6e3a : 0x548044, 6, 3, 0.45, 0.4); } }
/** A dead tree, white with age. */
function snag(f) { f.tube([[0, -1, 0], [0.1, 3, 0], [-0.1, 6.2, 0.2], [0.2, 8.4, 0]], 0.24, 0xb8ae9e, 5, 0.05); for (const [y, x, z, u] of [[3.6, 1.7, 0.4, 1.3], [4.8, -1.5, -0.5, 1.2], [6, 0.9, 0.9, 1], [6.8, -0.8, 0.5, 0.9]]) f.tube([[0, y, 0.05], [x * 0.6, y + u * 0.35, z * 0.6], [x, y + u, z]], 0.08, 0xb8ae9e, 4, 0.02); }
const cattails = (f) => { for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 0.12 + i * 0.07, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 1.7 + (i % 4) * 0.22; f.tri([x - 0.05, -0.5, z], [x + 0.05, -0.5, z], [x * 1.9, h * 0.95, z * 1.9], 0x6f9148, true); if (i % 2) { f.tube([[x, -0.4, z], [x * 1.2, h, z * 1.2]], 0.013, 0x8f9a58, 3); f.cyl(x * 1.18, h - 0.32, z * 1.18, 0.045, 0.045, 0.26, 0x6a3c20, 5); } } };
const lilies = (f) => { for (let i = 0; i < 11; i++) { const a = i * 2.4, d = 0.5 * Math.sqrt(i) + 0.1, r = 0.24 + (i % 3) * 0.07, x = Math.cos(a) * d * 1.5, z = Math.sin(a) * d; f.disc(x, 0.07 + (i % 2) * 0.012, z, r, i % 3 ? 0x4f8a42 : 0x6fa04a, 7); if (i % 4 === 0) for (let q = 0; q < 5; q++) { const b = q * 1.257; f.tri([x + Math.cos(b - 0.5) * 0.05, 0.09, z + Math.sin(b - 0.5) * 0.05], [x + Math.cos(b + 0.5) * 0.05, 0.09, z + Math.sin(b + 0.5) * 0.05], [x + Math.cos(b) * 0.15, 0.22, z + Math.sin(b) * 0.15], 0xffe6f2, true); } } };
/** A line of trees for the horizon. */
const hammock = (f, seed) => { for (let i = 0; i < 9; i++) { const h = 6 + hash(i, seed) * 7; f.ball((i - 4) * 6 + hash(i, seed, 1) * 4, h * 0.45, hash(i, seed, 2) * 9, 4.4, h * 0.55, 4.2, i % 3 ? 0x3f6638 : 0x54763e, 6, 4, 0.4, 0.35); } };

// ---------------------------------------------------------------- what people built

/** Thatch: a steep roof with a ragged edge. */
function thatch(f, y, w, h, d) {
  const a = w / 2 + 0.7, b = d / 2 + 0.8, r = w * 0.36; for (const k of [-1, 1]) { const P = [[-a, y, k * b], [a, y, k * b], [r, y + h, 0], [-r, y + h, 0]]; if (k < 0) f.sheet(P[1], P[0], P[3], P[2], THATCH); else f.sheet(...P, THATCH); f.tri([k * a, y, b], [k * a, y, -b], [k * r, y + h, 0], shadeOf(THATCH, 0.82), true); }
  const n = Math.round(w * 1.6); for (const k of [-1, 1]) for (let i = 0; i < n; i++) { const x = -a + ((i + 0.5) / n) * 2 * a; f.tri([x - 0.42, y + 0.05, k * b], [x + 0.42, y + 0.05, k * b], [x + 0.1, y - 0.4 - 0.2 * (i % 3), k * (b + 0.1)], shadeOf(THATCH, 0.7 + 0.1 * (i % 3)), true); } f.box(0, y + h - 0.12, 0, r * 2 + 0.5, 0.24, 0.5, 0x7a6a42, 'fklrt');
}
/** A chickee: a thatched platform on cypress poles. */
function chickee(f, w = 6, d = 4.4) { for (const x of [-w / 2, 0, w / 2]) for (const z of [-d / 2, d / 2]) f.cyl(x, -1.6, z, 0.12, 0.1, 4.4, 0x8a7458, 6, false); f.box(0, 0.75, 0, w, 0.14, d - 0.2, WOOD, 'fklrt'); thatch(f, 2.7, w, 2.3, d); f.box(-w * 0.24, 0.9, -0.6, 1.4, 0.35, 0.9, 0xc8504a); f.tube([[w * 0.4, 0.9, 1.6], [w * 0.1, 1.5, 0], [-w * 0.2, 1.4, 1.2]], 0.2, 0xe8c25a, 4, 0.2); }
/** An airboat: flat hull, a bench and a high seat, and a caged propeller at the back. */
function airboat(f) {
  f.quad([-1.15, 0.12, -2.4], [1.15, 0.12, -2.4], [1.15, 0.12, 1.9], [-1.15, 0.12, 1.9], 0x5a626a); f.box(0, 0, -0.3, 2.3, 0.42, 4.4, 0xe8e2d2, 'klr'); f.quad([-1.15, 0, 1.9], [1.15, 0, 1.9], [1.05, 0.75, 3.1], [-1.05, 0.75, 3.1], 0xe8e2d2); f.quad([1.15, 0.12, 1.9], [-1.15, 0.12, 1.9], [-1.05, 0.78, 3.08], [1.05, 0.78, 3.08], 0x5a626a); f.quad([-1.15, 0.43, 1.9], [-1.15, 0.43, -2.4], [1.15, 0.43, -2.4], [1.15, 0.43, 1.9], 0x7a828a);
  f.as(FLOOD, 1, () => { for (const k of [-1, 1]) f.box(k * 1.16, 0.12, -0.3, 0.03, 0.2, 4.3, 0xffffff, 'lr'); }); for (const z of [1.1, 0.2]) { f.box(0, 0.42, z, 1.8, 0.4, 0.5, 0x2a2c34); f.box(0, 0.8, z - 0.24, 1.8, 0.4, 0.08, 0xd83a34); }
  f.tube([[-0.5, 0.4, -0.5], [-0.35, 1.7, -0.8]], 0.05, 0xc0c6cc, 4); f.tube([[0.5, 0.4, -0.5], [0.35, 1.7, -0.8]], 0.05, 0xc0c6cc, 4); f.box(0, 1.7, -0.8, 0.9, 0.12, 0.6, 0xd83a34); f.box(0, 1.8, -1.1, 0.9, 0.6, 0.08, 0xd83a34); person(f, 0, 1.36, -0.78, 0, 'sit', 1, 1);
  f.box(0, 0.42, -1.6, 0.8, 0.9, 0.9, 0x3a3e46); f.box(0, 1.2, -1.6, 0.6, 0.4, 0.7, 0xc0c6cc); const C = [0, 1.55, -2.15], P = (a, r, z = 0) => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r, C[2] + z]; for (const z of [0, -0.4]) f.tube(Array.from({ length: 13 }, (_, i) => P(i * 0.5236, 1.12, z)), 0.03, 0xe8e2d2, 3); for (let i = 0; i < 12; i++) { const a = i * 0.5236; f.tube([P(a, 0.1, 0.1), P(a, 1.12, 0)], 0.014, 0xb8bec4, 3); f.tube([P(a, 1.12, 0), P(a, 1.12, -0.4)], 0.014, 0xb8bec4, 3); } for (const k of [-0.4, 0.4]) f.box(k, 0.7, -2.75, 0.05, 1.7, 0.5, 0xffc93a, 'fklrt'); f.at(0, 1.55, -2.35, 0, () => f.box(0, -1, 0, 0.16, 2, 0.05, 0x8a5a30, 'fk'), 1, 0, 0.7);
}
/** Gator Jack's: a tin-roofed shack on stilts, with the biggest plaster alligator in the county on top. y = 0 is its floor. */
function jack(f) {
  for (let i = 0; i < 6; i++) for (const z of [-7.6, 0, 3.4]) f.cyl(-7.5 + i * 3, -4, z, 0.16, 0.16, 4, 0x6b5a48, 5, false); f.box(0, -0.16, -2, 17, 0.2, 12, WOOD, 'fklrt'); f.as(RIBS, 0, () => { f.box(0, 0, -4, 14, 3.2, 7, 0x2fa39a, 'fklr'); }); f.gable(0, 3.2, -3, 15, 2.2, 10.5, 0xb8735a, 0x2fa39a, 0.5);
  for (const x of [-7, -2.4, 2.4, 7]) f.box(x, 0, 2.9, 0.16, 3, 0.16, 0xf4ead0); f.as(FLOOD, 0, () => { f.panel(-3.6, 0.9, -0.46, 4.4, 1.7, 'menu'); f.panel(4.7, 0.9, -0.46, 3, 1.5, 'board10'); f.panel(0, 3.05, 2.75, 8.4, 1.5, WILD[0]); }); f.box(0.4, 0, -0.44, 1.2, 2.4, 0.08, 0xf4ead0, 'f'); f.box(-3.6, 0, 0.1, 4.6, 0.95, 0.7, 0xf4ead0); f.box(6.4, 0, 0.3, 1.1, 1.9, 0.8, 0xc8252f); f.as(BOX, 0, () => f.panel(6.4, 0.9, 0.72, 0.9, 0.7, 'cakes'));
  for (const x of [-8.3, 8.3]) f.box(x, 0.8, -2, 0.08, 0.1, 12, 0xf4ead0, 'lrt'); f.at(0.4, 4.7, -3.2, Math.PI / 2 - 0.12, () => { gator(f, true, 0x3fae4a, 0xf6e6a0); f.cyl(0, 0.36, 1.12, 0.3, 0.3, 0.03, 0xf6e2a0, 9); f.cyl(0, 0.38, 1.12, 0.17, 0.14, 0.17, 0xf6e2a0, 9); f.box(0, 0.42, 1.1, 0.36, 0.05, 0.32, 0xd83a34, 'fklr'); }, 4.1);
  f.as(LAMP, 0, () => { for (let i = 0; i <= 14; i++) f.ball(-7 + i, 2.85 - 0.22 * Math.sin((i % 4) * 0.785), 3.0, 0.08, 0.1, 0.08, [0xffd23a, 0xff5a5a, 0x5dffd8][i % 3], 5, 3); }); for (const [x, p] of [[-5, 'stand'], [3, 'wave']]) person(f, x, 0, 1.8, 0, p, x > 0 ? 1 : 0, x < 0);
}
/** The sign by the road: a painted board ten metres wide with a cut-out alligator across the top. */
function bigSign(f) { for (const k of [-4, 0, 4]) f.box(k, -1.5, -0.2, 0.35, 8.6, 0.3, 0x6b4a34); f.as(FLOOD, 0, () => f.panel(0, 2, 0.02, 10, 5, 'gator')); f.quad([5, 2, -0.02], [-5, 2, -0.02], [-5, 7, -0.02], [5, 7, -0.02], 0x7a6a58); f.at(0.6, 7, 0, Math.PI / 2, () => gator(f, true, 0x4fbf52, 0xf6e6a0), 2.5); f.as(LAMP, 0, () => { for (let i = 0; i < 6; i++) f.box(-4 + i * 1.6, 1.6, 0.9, 0.5, 0.12, 0.2, 0xffe0a0); }); f.box(0, 1.55, 0.5, 9, 0.06, 0.06, 0x3a3e46); }
/** Captain Moe's: bait, frog legs and a boat ramp. */
function moe(f) {
  for (const x of [-6, -2, 2, 6]) for (const z of [-7, 0]) f.cyl(x, -4, z, 0.17, 0.17, 4, 0x6b5a48, 5, false); f.box(0, -0.14, -2.6, 13.4, 0.18, 11.4, WOOD, 'fklrt'); f.as(RIBS, 0, () => f.box(0, 0, -4, 12, 3, 6.6, 0xd9b25a, 'fklr')); f.as(RIBS, 0, () => f.quad([-6.8, 2.7, 2.6], [6.8, 2.7, 2.6], [6.8, 4.1, -7.8], [-6.8, 4.1, -7.8], 0xa9b2b0, [13.6, 10.5])); f.quad([-6.8, 2.68, -7.8], [6.8, 2.68, -7.8], [6.8, 2.66, 2.6], [-6.8, 2.66, 2.6], 0x5a5048); f.quad([6.8, 2.7, -7.8], [-6.8, 2.7, -7.8], [-6.8, 4.1, -7.8], [6.8, 4.1, -7.8], 0xa9b2b0); f.as(MATTE, 0, () => { for (const k of [-1, 1]) f.tri([k * 6, 2.9, -0.8], [k * 6, 2.9, -7.4], [k * 6, 4, -7.4], 0xd9b25a, true); }); for (const x of [-6.4, 0, 6.4]) f.box(x, 0, 2.3, 0.15, 2.8, 0.15, 0x6b5a48);
  f.as(FLOOD, 0, () => { f.panel(-1.6, 3, 2.65, 8, 1.5, WILD[7]); f.panel(4.4, 0.8, -0.66, 2, 1.2, 'fish'); f.panel(-3.9, 1, -0.66, 2.6, 1.3, 'board5'); }); f.box(0.6, 0, -0.66, 1.2, 2.3, 0.08, 0x7a2f22, 'f'); f.box(-4, 0, 0.6, 2.2, 0.9, 1, 0xe8f2f6); f.box(3.4, 0, 1, 1.1, 0.7, 1.1, 0xb8402f); f.as(NEON, 0, () => f.box(3.2, 2.2, -0.62, 1.5, 0.4, 0.05, 0xff5a3a, 'f')); f.as(LAMP, 0, () => f.ball(0, 2.5, 1.4, 0.12, 0.12, 0.12, 0xffc27a, 6, 4)); for (const [x, z] of [[-1.4, 1.4], [2, 1.2]]) person(f, x, 0, z, 0.4, 'stand', 2, x < 0);
}
/** A boardwalk to a lookout. Heights are true ones: 0 is the water. x along the road, z towards it (z = 0 at the kerb end). */
function walk(f) {
  const Y = 2.95, run = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0); f.at((x0 + x1) / 2, 0, (z0 + z1) / 2, a, () => { f.box(0, Y - 0.16, 0, 2.2, 0.16, L + 1.6, GREY, 'fklrt'); for (let i = 0; i * 0.9 < L; i++) f.box(0, Y + 0.004, -L / 2 + i * 0.9, 2.2, 0.01, 0.07, 0x6a6052, 't'); for (const k of [-1, 1]) { for (const y of [0.5, 1.05]) f.box(k * 1.08, Y + y, 0, 0.08, 0.1, L, 0xb0a28e, 'lrt'); const n = Math.ceil(L / 3); for (let i = 0; i <= n; i++) f.box(k * 1.08, -1.6, -L / 2 + (L * i) / n, 0.13, Y + 2.75, 0.13, 0x8a7d6c, 'fklr'); } }); };
  run(0, -1, 0, -24); run(0, -25, -9, -38); run(-9, -39, 0, -56); f.box(0, Y - 0.16, -62, 9, 0.18, 9, GREY, 'fklrt');
  for (const x of [-3.4, 3.4]) for (const z of [-58.6, -65.4]) { f.box(x, -1.6, z, 0.32, 15.4, 0.32, 0x8a7d6c, 'fklr'); } for (const [y0, y1] of [[3, 7.6], [7.6, 11.6]]) for (const z of [-58.6, -65.4]) for (const k of [-1, 1]) f.tube([[-3.4 * k, y0, z], [3.4 * k, y1, z]], 0.09, 0x8a7d6c, 4);
  for (const y of [7.4, 11.2]) { f.box(0, y, -62, 8, 0.2, 8, GREY, 'fklrtb'); for (const q of [0.5, 1.05]) for (const k of [-1, 1]) { f.box(0, y + q, -62 + k * 3.9, 8, 0.1, 0.08, 0xb0a28e, 'fkt'); f.box(k * 3.9, y + q, -62, 0.08, 0.1, 8, 0xb0a28e, 'lrt'); } } f.at(0, 0, -62, 0, () => thatch(f, 14, 7.6, 2.7, 7.6)); for (let i = 0; i < 16; i++) f.box(4.7, Y + i * 0.28, -58.4 - i * 0.44, 1.1, 0.08, 0.42, 0xb0a28e, 'fklrtb'); person(f, 1, 11.4, -59, 0, 'wave', 0, 1); person(f, -1.5, 11.4, -59.2, 0.4, 'stand', 1, 0); person(f, 0.3, Y, -20, 0.2, 'stand', 2, 1);
}
const flame = (f) => { for (let i = 0; i < 6; i++) f.tube([[Math.cos(i) * 0.8, 0.06, Math.sin(i) * 0.8], [0, 0.35, 0]], 0.09, 0x4a3426, 4); f.as(NEON, 0, () => { for (let i = 0; i < 5; i++) f.at(Math.cos(i * 1.26) * 0.2, 0.2, Math.sin(i * 1.26) * 0.2, i, () => f.cyl(0, 0, 0, 0.16, 0.01, 0.7 + (i % 2) * 0.35, i % 2 ? 0xffb030 : 0xff6a1a, 5, false)); }); };

// ---------------------------------------------------------------- birds in the air, and mist

/** n birds in one mesh, flapping in the vertex shader. aBird: where each flies in the flock, and its beat. */
function flock(n, wing, w) {
  const pos = [], at = [], r = (i, k) => hash(i, k, 77), T = [[0, 0, 0.42, 0.07, 0, 0, -0.07, 0, 0], [0.07, 0, 0, 0, 0, -0.45, -0.07, 0, 0]];
  for (const k of [-1, 1]) T.push([0, 0.02, 0.13, k * wing * 0.5, 0.02, 0.1, 0, 0.02, -0.14], [k * wing * 0.5, 0.02, 0.1, k * wing * 0.5, 0.02, -0.12, 0, 0.02, -0.14], [k * wing * 0.5, 0.02, 0.1, k * wing, 0.02, -0.1, k * wing * 0.5, 0.02, -0.12]);
  for (let i = 0; i < n; i++) { const row = (i >> 1) + (i % 2), side = i % 2 ? 1 : -1, x = side * row * 1.5 + r(i, 1) * 1.6, y = (r(i, 2) - 0.5) * 2.4, z = -row * 1.6 + r(i, 3) * 1.8; for (const t of T) { pos.push(...t); for (let q = 0; q < 3; q++) at.push(x, y, z, r(i, 4) * 6.28); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aBird', new THREE.Float32BufferAttribute(at, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30); return g;
}
function flockMaterial(uT) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => { sh.uniforms.uT = uT; sh.vertexShader = 'uniform float uT; attribute vec4 aBird;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);').replace('#include <begin_vertex>', `vec3 transformed = position; float beat = sin(uT * 7.5 + aBird.w), lift = abs(position.x);
      transformed.y += lift * beat * 0.75 - step(0.9, lift) * beat * 0.12; transformed.x *= 1.0 - 0.18 * abs(beat); transformed += aBird.xyz + vec3(0.0, -0.09 * beat + 0.4 * sin(uT * 0.6 + aBird.w * 2.0), 0.3 * sin(uT * 0.4 + aBird.w));`); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
  return m;
}
/** Low mist: soft cards that stand at fixed places in the world and wrap round the camera, so there are always a few dozen. */
function mistMesh(uT, uNight, fog) {
  const n = 30, R = 320, F = (v) => v.toFixed(1), pos = [], at = [], idx = [];
  for (let i = 0; i < n; i++) { for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos.push(x, y, 0); at.push(hash(i, 1) * R, hash(i, 2) * R, 0.6 + hash(i, 3) * 0.8, hash(i, 4)); } idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 4)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT, uNight, uFog: { value: fog.color }, uK: { value: 0 } },
    vertexShader: `attribute vec4 aAt; uniform float uT; varying vec2 vQ; varying float vA;
      void main(){ vec2 c = aAt.xy + vec2(uT * 0.7, uT * 0.4), d = mod(c - cameraPosition.xz + ${F(R / 2)}, ${F(R)}) - ${F(R / 2)}; float l = length(d); vec2 t = vec2(-d.y, d.x) / max(l, 1.0);
        vQ = vec2(position.x, position.y); vA = smoothstep(26.0, 70.0, l) * (1.0 - smoothstep(${F(R * 0.34)}, ${F(R * 0.5)}, l)) * (0.6 + 0.4 * aAt.w);
        gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition.x + d.x + t.x * position.x * 34.0 * aAt.z, 0.2 + position.y * 5.5 * aAt.z, cameraPosition.z + d.y + t.y * position.x * 34.0 * aAt.z, 1.0); }`,
    fragmentShader: `uniform vec3 uFog; uniform float uNight, uK; varying vec2 vQ; varying float vA;
      void main(){ float a = (1.0 - vQ.x * vQ.x); a *= a * smoothstep(0.0, 0.18, vQ.y) * (1.0 - smoothstep(0.2, 1.0, vQ.y)); gl_FragColor = vec4(mix(uFog * 1.15, uFog * 1.7 + vec3(0.012, 0.018, 0.026), uNight), a * vA * uK * mix(0.26, 0.8, uNight));
        #include <colorspace_fragment>
      }` }));
  m.frustumCulled = false; m.renderOrder = 3; return m;
}

export class Glades {
  constructor(w) {
    this.w = w; const r = (k) => { let i = 0; return () => hash(k, i++, 41); };
    this.grass = tuft(9, 0.75, 1.5, r(1), [0.06, 0.1, 0.03], [0.5, 0.56, 0.19], 0.055); this.sea = tuft(15, 3.1, 1.7, r(2), [0.09, 0.13, 0.045], [0.5, 0.51, 0.2], 0.2);
    this.gators = [forge((f) => gator(f)), forge((f) => gator(f, true))]; this.lurker = forge(lurker); this.herons = [forge(heron), forge((f) => heron(f, true))]; this.vultures = [forge(vulture), forge((f) => vulture(f, true))];
    this.domes = [0, 1].map((s) => [forge(dome, s * 3 + 1, true), forge(dome, s * 3 + 1, false)]); this.cypress = [9, 12].map((h) => forge((f) => cypress(f, h, 4))); this.mangrove = [3.4, 4.8].map((h) => forge(mangrove, h)); this.pines = [11, 14].map((h) => forge(pine, h)); this.snag = forge(snag); this.cattails = forge(cattails); this.lilies = forge(lilies); this.hammocks = [1, 2, 3].map((s) => forge(hammock, s));
    this.chickee = [forge(chickee), forge((f) => chickee(f, 8.4, 5.4))]; this.airboat = forge(airboat); this.jack = forge(jack); this.bigSign = forge(bigSign); this.moe = forge(moe); this.walk = forge(walk); this.flame = forge(flame); this.cars = ['wagon', 'truck', 'hardtop'].map((t) => forge((f) => oldCar(f, t))); this.people = [0, 1, 2].map((i) => forge((f) => person(f, 0, 0, 0, 0, i === 1 ? 'wave' : 'stand', i, i === 2)));
    this.boards = [10, 11, 12, 13, 14, 15].map((i) => forge((f) => board(f, 3.4, 1.7, 1.1, CELLS['board' + i]))); this.plates = ['gatorx', 'panther'].map((c) => forge((f) => plate(f, CELLS[c], 1.05, true, 1.7))); this.pole = forge((f) => pole(f, 9, false)); this.dock = forge((f) => { f.box(0, 0.62, 0, 2.4, 0.14, 16, GREY, 'fklrt'); for (const k of [-1.1, 1.1]) for (let i = 0; i < 5; i++) f.cyl(k, -1.6, -7.6 + i * 3.8, 0.13, 0.13, 2.9, 0x7a6c5a, 5); });
    this.movers(w);
  }

  movers(w) {
    const G = (this.group = new THREE.Group()), fog = w.x.w.scene.fog; w.group.add(G);
    this.birdMat = flockMaterial(w.uT); this.flocks = [flock(15, 0.85, w), flock(11, 0.75, w), flock(9, 0.95, w)].map((g) => { const m = new THREE.Mesh(g, this.birdMat); G.add(m); return m; });
    this.boat = new THREE.Mesh(solid(this.airboat), w.mat); G.add(this.boat); const c = bytes(0xfff0c8), d = []; for (const x of [-0.5, 0.5]) d.push(x, 1.1, 2.6, c[0] / 255, c[1] / 255, c[2] / 255, 2.6, 0, 0); this.lamp = w.points(d); this.boat.add(this.lamp);
    this.mist = mistMesh(w.uT, w.night, fog); this.mist.visible = false; if (w.x.hi) G.add(this.mist); this.k = 0;
  }
  /** Where birds live: [x, z, y, heading] every 400 m or so of every road through here. */
  sites() {
    const L = [], city = this.w.x.city; if (!city) return L;
    for (const id of ['west', 'cardsound', 'krome']) { const r = city.byId[id]; if (r) for (let s = 200; s < r.len - 100; s += 380) if (r.districtAt(s).kit === 'glades' && !r.isDeck(s)) { const side = hash(s, 5) < 0.5 ? -1 : 1, p = r.toWorld(s, side * (62 + hash(s, 6) * 40), {}); L.push([p.x, p.z, hash(s, 7), s]); } }
    return L;
  }
  tick(time, cam) {
    const L = (this.homes ||= this.sites()), { x, z } = cam.position, F = this.flocks, near = (this.pick ||= []); near.length = 0; let best = 1e9;
    for (const h of L) { const d = Math.hypot(h[0] - x, h[1] - z); if (d < best) best = d; if (d < 620 && near.length < F.length) near.push(h); }
    this.group.visible = best < 900; if (!this.group.visible) return;
    F.forEach((m, i) => {
      const h = near[i]; m.visible = !!h; if (!h) return;
      // round the pond: off the water, up over the road, and down again
      const u = (time / (26 + h[2] * 9) + h[2]) % 1, a = u * 6.2832 + h[2] * 6, R = 78 + h[2] * 30, up = smooth(0.06, 0.4, u) * (1 - smooth(0.72, 0.98, u)); m.position.set(h[0] + Math.cos(a) * R, 1.6 + up * (13 + h[2] * 12), h[1] + Math.sin(a) * R); m.rotation.set(-0.5 * (smooth(0.05, 0.2, u) - smooth(0.25, 0.42, u)), -a, 0.24, 'YXZ');
    });
    // one airboat runs up and down the long eastern pond line
    const road = this.w.x.city?.byId.west; if (road) { const A = 7420, B = 9640, D = B - A, q = (time * 16) % (2 * D), out = q < D, s = out ? A + q : B - (q - D), p = (this.p ||= {}), side = -1, o = road.wallAt(s, side) + 47 + 5 * Math.sin(s * 0.03); road.toWorld(s, side * o, p); this.boat.visible = Math.hypot(p.x - x, p.z - z) < 520; if (this.boat.visible) { const y = Math.max(0.03, (groundAt(p.x, p.z) + groundAt(p.x + 7, p.z) + groundAt(p.x - 7, p.z) + groundAt(p.x, p.z + 7) + groundAt(p.x, p.z - 7)) / 5 + 0.12); this.boat.position.set(p.x, y + 0.05 * Math.sin(time * 5), p.z); this.boat.rotation.set(-0.05, p.h + (out ? 0 : Math.PI) + 0.12 * Math.cos(s * 0.03), 0.02 * Math.sin(time * 3), 'YXZ'); this.lamp.visible = this.w.night.value > 0.03; } }
    this.k += ((best < 330 ? 1 : 0) - this.k) * 0.02; this.mist.visible = this.k > 0.02; this.mist.material.uniforms.uK.value = this.k;
  }
  dispose() { for (const m of [...this.flocks, this.boat, this.lamp, this.mist]) m.geometry.dispose(); this.birdMat.dispose(); this.mist.material.dispose(); this.w.group.remove(this.group); }

  fill(t, c) {
    const { road } = c, r = t.rnd, a = c.s0, b = c.s1, X = c.base.x, Z = c.base.z, places = (PLACES[road.id] || []).filter((p) => p[0] + p[3] > a && p[0] - p[3] < b), deck = road.isDeck((a + b) / 2), dry = groundAt(c.at((a + b) / 2, 40).x, c.at((a + b) / 2, 40).z) > 2.4;
    if (deck) return this.shore(t, c, r);
    const near = { mass: t.near }, list = [], far = [];
    for (const side of [-1, 1]) {
      const mine = places.filter((p) => p[1] === side), taken = (s, o, w = 0) => mine.some((p) => Math.abs(s - p[0]) < p[3] + w && o < p[4] + w), ok = (s, o, q) => !taken(s, o, q) && t.free(s, side, o, q);
      // --- lie of the land on a coarse grid, then grass by the thousand from it
      const O = [0.5, 3.5, 8, 14, 20, 27, 38, 52, 70, 95, 130, 180], S = 17, G = this.grid ||= new Float32Array(S * O.length * 4), p = {};
      for (let i = 0; i < S; i++) for (let j = 0; j < O.length; j++) { const s = a + ((b - a) * i) / (S - 1), k = (i * O.length + j) * 4; c.spot(Math.min(road.len - 0.1, s), side, O[j], p); G[k] = p.x - X; G[k + 1] = p.y; G[k + 2] = p.z - Z; G[k + 3] = t.free(Math.min(road.len - 0.1, s), side, O[j], 1) ? 1 : 0; }
      // where alligators bask and herons fish: the grass is trodden flat there and as far as the road, or nobody would see them
      const wallow = []; for (let i = 0; i < 3; i++) { const s = a + 12 + i * 50 + r() * 34, o = 4.2 + r() * 3.6; if (ok(s, o, 3) && c.ground(s, side, o) > 0.1) wallow.push([s, o, i]); }
      const sow = (out, n, o0, o1, bias, size, tall) => {
        for (let q = 0; q < n; q++) {
          const u = r() * (S - 1), o = o0 + (o1 - o0) * Math.pow(r(), bias), i = Math.min(S - 2, Math.floor(u)), f = u - i; let j = 0; while (j < O.length - 2 && O[j + 1] < o) j++; const g = Math.max(0, (o - O[j]) / (O[j + 1] - O[j])), k = (i * O.length + j) * 4, m = k + O.length * 4;
          if (!(G[k + 3] && G[k + 7] && G[m + 3] && G[m + 7])) continue; const at = (e) => lerp(lerp(G[k + e], G[k + 4 + e], g), lerp(G[m + e], G[m + 4 + e], g), f), y = at(1); if (y < -0.32 || (y < 0.02 && r() < 0.45)) continue; const s = a + ((b - a) * u) / (S - 1); if (mine.length && taken(s, o, 1) && !(o < 9 && mine[0][2] === 'village')) continue; if (o < 12 && wallow.some((w) => Math.abs(s - w[0]) < 3.1 && o < w[1] + 1.4)) continue;
          const h = r() * 6.283, z = size * (0.75 + r() * 0.5); out.push(at(0), Math.max(y, -0.15) - 0.05, at(2), z, Math.cos(h), Math.sin(h), Math.min(1, Math.max(0, 0.42 + 0.5 * Math.sin(s * 0.021 + o * 0.05 + side) * r() + (r() - 0.5) * 0.3)), z * tall * (0.5 + 0.6 * smooth(0.5, 7, o)) * (dry ? 0.7 : 1));
        }
      };
      sow(list, dry ? 900 : 1350, 0.8, 42, 1.5, 1, 1); sow(far, dry ? 190 : 440, 24, 178, 1.15, 1, 1);
      // --- trees: domes in the ponds, mangroves on the edges, pines where it is dry
      if (dry) for (let s = a + r() * 9; s < b; s += 8 + r() * 9) { const o = 9 + r() * r() * 90; if (ok(s, o, 3)) t.put(this.pines[r() < 0.5 ? 0 : 1], s, side, o, { k: 0.8 + r() * 0.4, turn: r() * 6 }); }
      else {
        const D = this.domes[(c.i + (side > 0 ? 1 : 0)) % 2], ds = a + 30 + r() * 100, dO = 62 + r() * 34; if (hash(c.i, side, 3) < 0.78 && ok(ds, dO, 17)) { const o = { turn: r() * 6, k: 0.85 + r() * 0.35, y: 0 }; t.put(D[0], ds, side, dO, { ...o, mass: t.near }); t.put(D[1], ds, side, dO, { ...o, mass: t.far }); }
        for (let i = 0; i < 3; i++) { const s = a + r() * 160, o = 130 + r() * 170; if (ok(s, o, 16)) t.put(this.domes[i % 2][1], s, side, o, { turn: r() * 6, k: 0.8 + r() * 0.5, y: 0 }); }
        for (let i = 0; i < 4; i++) { const s = a + r() * 160, o = 16 + r() * 34; if (!ok(s, o, 3)) continue; const y = c.ground(s, side, o); if (y < 0.5) t.put(y < -0.1 && r() < 0.6 ? this.cypress[i % 2] : this.mangrove[i % 2], s, side, o, { y: Math.max(y, -0.2), k: 0.8 + r() * 0.35, turn: r() * 6 }); else if (r() < 0.4) t.put(this.snag, s, side, o, { turn: r() * 6 }); }
      }
      for (let s = a + r() * 30; s < b; s += 44) { const o = 210 + r() * 190; if (t.free(s, side, o, 24)) t.put(this.hammocks[Math.floor(r() * 3)], s, side, o, { turn: (r() - 0.5) * 0.8, k: 0.8 + r() * 0.5, y: Math.max(0, c.ground(s, side, o)) }); }
      for (let i = 0; i < 3; i++) { const s = a + r() * 160, o = 14 + r() * 40; if (ok(s, o, 2) && c.ground(s, side, o) > 0.35) { const q = c.spot(s, side, o, {}); this.w.x.palms.add(c.slot, q.x, q.y - 0.2, q.z, r() * 6.28, 0.62 + r() * 0.25); } }
      // --- the water's edge
      for (let i = 0; i < 26; i++) {
        const s = a + r() * 160, o = 9 + r() * 34; if (!ok(s, o, 1)) continue; const y = c.ground(s, side, o);
        if (y < -0.3) t.put(this.lilies, s, side, o, { ...near, y: 0, turn: r() * 6, k: 0.9 + r() * 0.6 }); else if (y < 0.15) { if (i % 3 === 0) t.put(this.herons[r() < 0.4 ? 1 : 0], s, side, o, { ...near, y: Math.max(y, -0.2), turn: r() * 6, k: 0.95 + r() * 0.3, A: bytes([0xffffff, 0x8fa3b8, 0xffffff, 0xff9ab4][i % 4]) }); else t.put(this.cattails, s, side, o, { ...near, turn: r() * 6, k: 0.9 + r() * 0.3 }); }
      }
      for (let i = 0; i < 3; i++) { const s = a + r() * 160, o = 8 + r() * 12, y = c.ground(s, side, o); if (ok(s, o, 2) && y < -0.25) { t.put(this.lurker, s, side, o, { ...near, y: 0.02, turn: r() * 6 }); this.eyes(t, s, side, o, 0.14 - y); } }
      for (const [s, o, i] of wallow) {
        if (i === 2) { for (let k = 0; k < 2; k++) t.put(this.herons[k], s - 0.8 + k * 1.7, side, o + k * 0.9, { ...near, turn: 1.2 + r() * 0.8 + k * 2.6, k: 1.15 + r() * 0.25, A: bytes([0xffffff, 0x8fa3b8, 0xff9ab4][Math.floor(r() * 3)]) }); continue; }
        t.put(this.gators[r() < 0.6 ? 1 : 0], s, side, o, { ...near, turn: (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.8), k: 1.15 + r() * 0.45, dy: -0.03 }); t.contact(s, side, o, 1.9, 0.8); this.eyes(t, s, side, o, 0.5);
      }
      for (let i = 0; i < 64; i++) { const s = a + r() * 160, o = 1.5 + r() * r() * 46; if (t.free(s, side, o, 1)) t.dot(s, side, o, 0.7 + r() * 2.4 + Math.max(0, -c.ground(s, side, o)), r() < 0.8 ? 0xe0ff50 : 0xffe860, 0.24, 0.16 + r() * 0.3, 1.6); }
      for (const pl of mine) if (a <= pl[0] && pl[0] < b) this.place(t, c, side, pl, r);
      for (const [s, k, n] of SIGNS[road.id] || []) if (k === side && a <= s && s < b && ok(s, 3, 2)) t.put(this.boards[n - 10], s, side, 3.2, { turn: side * 0.35, dy: -0.1 });
      const ps = a + 100; if (hash(c.i, side, 9) < 0.3 && ok(ps, 1.4, 1)) t.put(this.plates[c.i % 2], ps, side, 1.4, { turn: side * Math.PI / 2, mass: t.near });
    }
    if (list.length) t.fields.push({ base: this.grass, list: shuffle(list, r), reach: 300 }); if (far.length) t.fields.push({ base: this.sea, list: shuffle(far, r), reach: 600 });
    // --- the old power line, leaning, with vultures on it
    const side = road.id === 'west' ? 1 : -1, at = (s, x, y) => { const q = c.spot(Math.min(s, road.len - 1), side, 11 + x, {}); return [q.x - X, q.y + y, q.z - Z]; }, lean = (s) => (hash(Math.round(s), 21) - 0.5) * 0.16;
    for (let i = 0; i < 4; i++) { const s = a + i * 40 + 12, e = s + 40, hit = (q) => places.some((p) => p[1] === side && Math.abs(q - p[0]) < p[3] + 2) || !t.free(Math.min(q, road.len - 1), side, 11, 1); if (hit(s)) continue; t.put(this.pole, s, side, 11, { turn: Math.PI / 2 + lean(s) }); if (hash(Math.round(s), 4) < 0.55) for (let q = 0; q < 1 + (i % 2); q++) { const P = at(s, q ? 0.8 : -0.7, 8.12); t.near.add(this.vultures[hash(Math.round(s), q) < 0.25 ? 1 : 0], ...P, r() * 6, 1.05); } if (!hit(e)) for (const x of [-1.1, 0.45, 1.1]) wire(t.near, at(s, x, 8.2), at(e, x, 8.2), 1.3); }
  }
  /** Two red points that only show in the dark. */
  eyes(t, s, side, o, h) { for (const k of [-0.1, 0.1]) t.dot(s + k, side, o - 1.2, h, 0xff5a20, 0.24); }
  /** Bridge ends and islands: mangroves with their feet in the sea. */
  shore(t, c, r) { for (const side of [-1, 1]) for (let i = 0; i < 9; i++) { const s = c.s0 + r() * 160, o = 14 + r() * 60, y = c.ground(s, side, o); if (y > -1.2 && y < 1.2 && t.free(s, side, o, 1)) t.put(this.mangrove[i % 2], s, side, o, { y: Math.max(y, -0.3), k: 0.9 + r() * 0.6, turn: r() * 6 }); } }

  place(t, c, side, [s, , what, w, deep], r) {
    if (!t.free(s, side, 16, 12)) return; const near = { mass: t.near }, Y = 3.17, sandy = bytes(0xb9a27c);
    if (what === 'walk') { t.put(this.walk, s, side, 1.5, { y: 0 }); t.put(this.boards[2], s + 5, side, 3, { turn: side * 0.5 }); t.put(this.cars[0], s - 6, side, 3.4, { ...near, turn: Math.PI / 2, A: pick(PAINTS, r()) }); return; }
    if (what === 'village') { const h = [[-14, 15, 0], [0, 13, 1], [14, 16, 0], [-8, 31, 1], [9, 33, 0]]; t.plot(s, side, 21, 50, 38, 1.35, bytes(0x9a8a60)); for (const [x, o, k] of h) { t.put(this.chickee[k], s + x, side, o, { y: 1.35, turn: (r() - 0.5) * 0.7 }); t.dot(s + x, side, o, 2.5 - c.ground(s + x, side, o), 0xffa040, 3); } t.put(this.flame, s + 2, side, 22, { y: 1.35 }); t.dot(s + 2, side, 22, 2.1 - c.ground(s + 2, side, 22), 0xff8a2a, 7, 1.3); for (let i = 0; i < 6; i++) t.put(this.people[i % 3], s + 2 + Math.cos(i) * 2.6, side, 22 + Math.sin(i) * 2.6, { ...near, y: 1.35, turn: r() * 6, A: pick(HOT, r()), B: pick(CLOTH, r()) }); return; }
    const J = what === 'jack', L = J ? 26 : 20; t.plot(s, side, L / 2 + 0.6, w * 2 - 4, L, Y, sandy); const g = { y: Y };
    t.put(this[what], s + (J ? 8 : 4), side, L - 3, { ...g, turn: 0 }); t.contact(s + 6, side, L - 4, 5, 8); for (let i = 0; i < (J ? 6 : 3); i++) t.put(pick(this.cars, r()), s - w + 9 + i * 4.4, side, 8 + (i % 2), { ...near, ...g, turn: r() < 0.5 ? 0 : Math.PI, A: pick(PAINTS, r()) });
    if (J) { t.put(this.bigSign, s - w + 6, side, 5, { ...g, turn: side * 0.7 }); t.dot(s - w + 6, side, 6, 6, 0xffe0a0, 5); for (let i = 0; i < 3; i++) { t.put(this.dock, s - 18 + i * 9, side, L + 10, { y: 0 }); t.put(this.airboat, s - 14.6 + i * 9, side, L + 9 + i * 2, { ...near, y: 0.05, turn: Math.PI + (r() - 0.5) * 0.4, A: pick(HOT, r()) }); } } else { t.put(this.dock, s + 13, side, L + 8, { y: 0 }); t.put(this.airboat, s + 9, side, L + 9, { ...near, y: 0.05, turn: 2.8, A: pick(HOT, r()) }); t.put(this.boards[1], s - w + 5, side, 4, { ...g, turn: side * 0.5 }); }
    for (let i = 0; i < 4; i++) t.put(this.people[i % 3], s - 8 + i * 5 + r() * 3, side, L - 10 + r() * 4, { ...near, ...g, turn: r() * 6, A: pick(HOT, r()), B: pick(TRIM, r()) }); for (const x of [-4, 6]) t.dot(s + x + 6, side, L - 6, 3.1, 0xffc27a, 3); t.put(this.gators[1], s - 3, side, L - 7, { ...near, ...g, turn: 0.4, k: 1.3 });
  }
}
