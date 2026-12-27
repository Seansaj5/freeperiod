// The Redland: fields raised out of the marsh with canals between them, groves in straight lines, royal palms sold by the
// row, orchids under plastic that glows pink all night, a fruit stand, and a castle one man cut out of the coral.
import * as THREE from 'three';
import { groundAt } from '../land.js';
import { hash, smooth } from '../util.js';
import { CELLS, signsOf } from './west-atlas.js';
import { BOX, FLOOD, LAMP, MATTE, NEON, RIBS, bytes, forge, shadeOf, solid } from './west-forge.js';
import { shuffle, tuft } from './west-field.js';
import { CLOTH, HOT, PAINTS, PALE, ROOFS, TRIM, awning, board, bungalow, farHouse, oldCar, person, pick, pole, royalPalm, tree, wire } from './west-common.js';

const WILD = signsOf('wild'), SOIL = bytes(0x6a4a34), DUST = bytes(0xa98a66), TURF = bytes(0x6f9a48), CORAL = 0xd8cbae;
// what stands in the first row of plots: [station of its middle, side]: kind. Each plot is 72 m of road.
const PLAN = {
  '10280:1': 'berries', '10360:1': 'stand', '10440:1': 'hoops', '10520:1': 'orange', '10600:1': 'berries', '10680:1': 'greens', '10760:1': 'sun', '10840:1': 'corn', '10920:1': 'avocado', '11000:1': 'orange', '11080:1': 'cows', '11160:1': 'royals', '11240:1': 'castle', '11320:1': 'avocado', '11400:1': 'coco', '11480:1': 'hoops', '11560:1': 'berries', '11640:1': 'sun', '11720:1': 'homes', '11800:1': 'homes',
  '10280:-1': 'pivot', '10360:-1': 'greens', '10440:-1': 'corn', '10520:-1': 'barn', '10600:-1': 'cows', '10680:-1': 'orange', '10760:-1': 'packing', '10840:-1': 'orange', '10920:-1': 'berries', '11000:-1': 'hoops', '11080:-1': 'nursery', '11160:-1': 'royals', '11240:-1': 'pivot', '11320:-1': 'sun', '11400:-1': 'avocado', '11480:-1': 'corn', '11560:-1': 'barn', '11640:-1': 'orange', '11720:-1': 'homes', '11800:-1': 'homes',
};
const BACK = ['greens', 'corn', 'orange', 'avocado', 'cows', 'sun', 'greens', 'orange'];
const GROUND = { cows: TURF, orange: TURF, avocado: TURF, royals: DUST, nursery: DUST, stand: DUST, coco: DUST, castle: TURF, packing: DUST, barn: DUST, homes: TURF, hoops: DUST };
// gap between rows, height, colour of the crest and of the foot
const ROWS = { greens: [1.7, 0.42, 0x6fb044, 0x3f7a34], corn: [1.15, 1.9, 0xb7b34e, 0x3c6e2c], sun: [1.3, 1.05, 0x6d9a3a, 0x33602c], berries: [1.5, 0.3, 0x2f7a38, 0x24242a], pivot: [1.7, 0.4, 0x86bc4c, 0x4a8438] };

/** Sunflowers as plants for a field: a stalk, two leaves and a yellow head turned to the sky. */
function sunflower() {
  const pos = [], col = [], G = [0.1, 0.24, 0.05], Y = [0.95, 0.62, 0.03], D = [0.16, 0.07, 0.02], tri = (c, ...v) => { pos.push(...v); for (let i = 0; i < 3; i++) col.push(...c); };
  tri(G, -0.03, 0, 0, 0.03, 0, 0, 0, 1.45, 0); for (const k of [-1, 1]) tri([0.16, 0.36, 0.08], 0, 0.6, 0, k * 0.34, 0.85, 0.12, k * 0.3, 0.68, -0.12);
  const P = (a, r) => [Math.cos(a) * r, 1.46 + Math.sin(a) * r * 0.8, 0.1 - Math.sin(a) * r * 0.55];
  for (let i = 0; i < 6; i++) tri(Y, 0, 1.46, 0.1, ...P(i * 1.047, 0.27), ...P((i + 1) * 1.047, 0.27));
  for (let i = 0; i < 4; i++) { const p = P(i * 1.571, 0.12), q = P((i + 1) * 1.571, 0.12); tri(D, 0, 1.48, 0.13, p[0], p[1] + 0.02, p[2] + 0.03, q[0], q[1] + 0.02, q[2] + 0.03); }
  return { pos: new Float32Array(pos), col: new Float32Array(col) };
}
/** A round citrus tree; fine: with fruit. */
function orange(f, fine, leaf = 0x2f7036, fruit = 0xff8a1a, k = 1) {
  f.cyl(0, -0.1, 0, 0.17, 0.12, 1.1, 0x6a5240, fine ? 5 : 3, false); f.ball(0, 1.95 * k, 0, 1.75 * k, 1.5 * k, 1.75 * k, leaf, fine ? 9 : 6, fine ? 5 : 3, 0.4, 0.2);
  if (fine) for (let i = 0; i < (f.low ? 6 : 12); i++) { const a = i * 2.4, y = 1.1 + (i % 5) * 0.38, d = 1.72 * Math.sqrt(Math.max(0.1, 1 - ((y - 1.95) / 1.5) ** 2)); f.ball(Math.cos(a) * d, y, Math.sin(a) * d, 0.13, 0.13, 0.13, fruit, 4, 2); }
}
const farRoyal = (f) => { f.cyl(0, 0, 0, 0.24, 0.16, 6.6, 0xb4ad9e, 4, false); f.cyl(0, 6.4, 0, 0.17, 0.1, 1.1, 0x4f8f3c, 4, false); for (let k = 0; k < 7; k++) { const a = k * 0.9, c = Math.cos(a), s = Math.sin(a); f.tri([-s * 0.4, 7.7, c * 0.4], [s * 0.4, 7.7, -c * 0.4], [c * 2.8, 6.7 + (k % 2), s * 2.8], k % 2 ? 0x3f8a3c : 0x5fa848, true); } };
/** A plastic hoop house, 8.4 m wide and 46 deep. Skin in slot 1. */
function hoop(f) {
  const N = f.low ? 6 : 8, P = Array.from({ length: N + 1 }, (_, i) => { const a = Math.PI * (1 - i / N); return [Math.cos(a) * 4.1, 0.9 + Math.sin(a) * 2.9]; }), R = [[-4.1, 0], ...P, [4.1, 0]], L = 46;
  f.as(FLOOD, 1, () => { for (let i = 0; i + 1 < R.length; i++) f.quad([R[i][0], R[i][1], 0], [R[i][0], R[i][1], -L], [R[i + 1][0], R[i + 1][1], -L], [R[i + 1][0], R[i + 1][1], 0], i % 2 ? 0xffffff : 0xe6e6e6); f.slab([[-4.1, 0], [4.1, 0], ...P.slice().reverse()], -0.1, 0, 0xf4f4f4, null); });
  for (let i = 0; i <= (f.low ? 3 : 6); i++) for (let j = 0; j < N; j++) { const z = -i * (f.low ? 15.2 : 7.6), [a, b] = P[j].map((v) => v * 1.012), [d, e] = P[j + 1].map((v) => v * 1.012); f.quad([a, b, z + 0.1], [a, b, z - 0.1], [d, e, z - 0.1], [d, e, z + 0.1], 0x9aa8a4); }
  f.box(0, 0, 0.05, 2, 2.4, 0.08, 0x6a8a80, 'f'); f.cyl(0, 2.6, 0.04, 0.5, 0.5, 0.02, 0x3a4a46, 8);
}
/** An irrigation pivot: a long truss on wheeled towers, hoses hanging. */
function pivot(f) {
  const n = 5, W = 13, A = (u) => 3.6 + Math.sin(u * Math.PI) * 0.9;
  for (let i = 0; i < n; i++) {
    const x = i * W; for (let k = 0; k < 4; k++) { const u = k / 4, v = (k + 1) / 4, m = u + 0.125; f.tube([[x + u * W, A(u), 0], [x + v * W, A(v), 0]], 0.17, 0xd6dde2, 5); f.tube([[x + u * W, A(u), 0], [x + m * W, A(m) - 1, 0], [x + v * W, A(v), 0]], 0.035, 0xb0b8be, 3); f.tube([[x + (u + 0.1) * W, A(u) - 0.1, 0], [x + (u + 0.1) * W, 1.3, 0]], 0.02, 0x3a4248, 3); }
    for (const k of [-1, 1]) { f.tube([[x + W, 3.6, 0], [x + W, 0.5, k * 1.7]], 0.07, 0xb0b8be, 4); f.at(x + W, 0.5, k * 1.8, 0, () => { f.cyl(0, -0.14, 0, 0.5, 0.5, 0.28, 0x1c1c20, 9); f.at(0, 0, 0, 0, () => f.disc(0, 0.14, 0, 0.5, 0x1c1c20, 9), 1, Math.PI); }, 1, 0, Math.PI / 2); }
  }
  f.cyl(0, 0, 0, 0.7, 0.35, 3.6, 0xc8d0d4, 6); f.box(0, 0, 0, 2.4, 0.3, 2.4, 0xb8b0a8); f.as(NEON, 0, () => f.ball(n * W, 3.9, 0, 0.14, 0.14, 0.14, 0xffa020, 5, 3));
}
/** A tractor, nose at +z; without a paint of its own it takes the colour in slot 1. */
function tractor(f, paint = 0xffffff) {
  const wheel = (x, r, z, w) => f.at(x, r, z, 0, () => { f.cyl(0, -w / 2, 0, r, r, w, 0x1b1b1f, 12); f.disc(0, w / 2 + 0.01, 0, r * 0.58, 0xffd23a, 9); }, 1, 0, x > 0 ? -Math.PI / 2 : Math.PI / 2);
  for (const k of [-1, 1]) { wheel(k * 0.95, 0.85, -0.7, 0.5); wheel(k * 0.8, 0.45, 1.5, 0.3); }
  f.as(MATTE, paint === 0xffffff ? 1 : 0, () => { f.box(0, 0.75, 1.05, 0.78, 0.75, 1.7, paint); f.box(0, 0.7, -0.6, 1.1, 0.5, 1.4, paint); for (const k of [-1, 1]) f.box(k * 0.92, 1.6, -0.7, 0.56, 0.1, 1.3, paint, 'fklrt'); });
  f.box(0, 0.85, 1.91, 0.6, 0.5, 0.03, 0x20222a, 'f'); f.cyl(0.25, 1.5, 1.2, 0.05, 0.05, 0.9, 0x2a2c32, 6); for (const x of [-0.55, 0.55]) for (const z of [0.05, -1.2]) f.box(x, 1.2, z, 0.07, 1.4, 0.07, 0x2a2c32, 'fklr'); f.box(0, 2.6, -0.58, 1.4, 0.1, 1.6, 0xfff4dc, 'fklrtb'); person(f, 0, 0.85, -0.7, 0, 'sit', 1, 1);
  f.as(NEON, 0, () => f.ball(0.5, 2.78, -0.5, 0.09, 0.1, 0.09, 0xffa020, 5, 3)); f.box(0, 0.45, -2.6, 3.2, 0.14, 0.5, 0xc84a2a); for (let i = 0; i < 7; i++) f.at(-1.4 + i * 0.47, 0.25, -2.7, 0, () => f.cyl(0, -0.03, 0, 0.27, 0.27, 0.05, 0x8a9098, 7), 1, 0, 1.35); f.box(0, 0.5, -1.9, 0.14, 0.12, 1.2, 0x2a2c32);
}
/** A cow, hide in slot 1; down: grazing. */
function cow(f, down) {
  const N = f.low ? 5 : 7, R = ([z, w, h, y]) => Array.from({ length: N }, (_, i) => { const a = (i / N) * 6.283; return [Math.cos(a) * w, y + Math.sin(a) * h, z]; }), H = down ? [0, 0.42, 1.35] : [0, 1.52, 1.3];
  f.as(MATTE, 1, () => { f.loft([[-1.05, 0.1, 0.12, 1.25], [-0.9, 0.34, 0.42, 1.1], [0, 0.42, 0.5, 1.02], [0.7, 0.36, 0.44, 1.12], [0.95, 0.12, 0.2, 1.25]].map(R), 0xffffff); f.tube([[0, 1.25, 0.75], [0, (1.3 + H[1]) / 2, 1.05], H], 0.2, 0xffffff, 6, 0.13); f.ball(H[0], H[1], H[2] + 0.12, 0.13, 0.15, 0.26, 0xffffff, 6, 4); for (const k of [-1, 1]) f.box(k * 0.2, H[1] + 0.08, H[2], 0.16, 0.07, 0.05, 0xe0e0e0, 'fkt'); for (const x of [-0.24, 0.24]) for (const z of [-0.75, 0.62]) f.cyl(x, 0, z, 0.075, 0.12, 0.8, 0xe8e8e8, 5, false); });
  f.ball(H[0], H[1] - 0.07, H[2] + 0.36, 0.09, 0.08, 0.06, 0xd8b0a0, 5, 3); f.tube([[0, 1.3, -1.0], [0, 0.6, -1.12]], 0.025, 0x4a3a30, 3); f.ball(0, 0.62, -0.45, 0.16, 0.13, 0.18, 0xe8b8a8, 5, 3);
}
function silo(f, h = 15) { f.cyl(0, -0.3, 0, 3, 3, h + 0.3, 0xd4dade, 16, false); f.ball(0, h, 0, 3, 1.7, 3, 0xb4bcc2, 16, 6); for (let y = 1.5; y < h; y += f.low ? 4.5 : 1.5) f.cyl(0, y, 0, 3.05, 3.05, 0.14, 0xaab2b8, 16, false); f.tube([[3.1, 0, 0], [3.1, h, 0]], 0.12, 0xe8494a, 4); f.as(FLOOD, 0, () => f.cyl(0, h - 2.6, 0, 3.07, 3.07, 1.4, 0xff8a3a, 16, false)); }
/** A gambrel barn of old boards, with its hayloft open. Walls in slot 1. */
function barn(f) {
  const W = 13, D = 18, S = [[-W / 2, 0], [W / 2, 0], [W / 2, 4.4], [W * 0.31, 7.4], [0, 9], [-W * 0.31, 7.4], [-W / 2, 4.4]], Q = [[W / 2 + 0.6, 4.0], [W * 0.31, 7.5], [0, 9.15], [-W * 0.31, 7.5], [-W / 2 - 0.6, 4.0]];
  f.as(FLOOD, 1, () => f.slab(S, -D, 0, 0xffffff, null, true)); f.as(RIBS, 1, () => { for (const k of [-1, 1]) f.box(k * W / 2, 0, -D / 2, 0.1, 4.4, D, 0xe8e8e8, 'lr'); });
  f.as(RIBS, 0, () => { for (let i = 0; i < 4; i++) f.quad([Q[i][0], Q[i][1], 0.7], [Q[i][0], Q[i][1], -D - 0.7], [Q[i + 1][0], Q[i + 1][1], -D - 0.7], [Q[i + 1][0], Q[i + 1][1], 0.7], i % 3 ? 0xb4bcc0 : 0x9aa2a8, [D + 1.4, 4]); });
  f.box(0, 0, 0.04, 5, 4, 0.08, 0x2a2420, 'f'); for (const k of [-1, 1]) { f.box(k * 3.9, 0, 0.12, 2.7, 4, 0.1, 0xf4ead8, 'flrt'); f.as(FLOOD, 1, () => f.box(k * 3.9, 0.25, 0.16, 2.2, 3.5, 0.1, 0xffffff, 'f')); } f.box(0, 5.4, 0.04, 2.2, 2, 0.1, 0x2a2420, 'f'); f.box(0, 5.3, 0.3, 1.8, 0.8, 0.8, 0xd8b04a); f.box(0, 4.2, 0.05, 12, 0.22, 0.12, 0xf4ead8, 'f');
  f.as(LAMP, 0, () => f.ball(0, 4.8, 0.5, 0.18, 0.16, 0.18, 0xffd08a, 6, 4)); for (let i = 0; i < 5; i++) f.at(W / 2 + 2.2 + (i % 2) * 0.3, 0.75, -3 - i * 2.4, 0, () => f.cyl(0, -0.7, 0, 0.75, 0.75, 1.4, 0xd8b35a, 10), 1, 0, 1.57);
}
function windmill(f) {
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) f.tube([[x * 1.3, -0.3, z * 1.3], [x * 0.2, 11, z * 0.2]], 0.07, 0xc8d0d4, 4);
  for (let y = 1; y < 10; y += 2.6) { const w = 1.3 - y * 0.1; for (const k of [-1, 1]) { f.tube([[-w, y, k * w], [w - 0.26, y + 2.4, k * (w - 0.26)]], 0.03, 0xb0b8be, 3); f.tube([[k * w, y, -w], [k * (w - 0.26), y + 2.4, w - 0.26]], 0.03, 0xb0b8be, 3); } }
  f.at(0, 11.3, 0.6, 0, () => { for (let i = 0; i < 14; i++) f.at(0, 0, 0, 0, () => f.sheet([-0.12, 0.5, 0], [0.12, 0.5, 0.12], [0.36, 1.75, 0.2], [-0.3, 1.75, -0.05], i % 7 ? 0xe4e8ea : 0xe8494a), 1, 0, i * 0.4488); }); f.tube([[0, 11.3, 0.7], [0, 11.3, -1.4]], 0.06, 0xb0b8be, 4); f.sheet([0, 10.9, -1.3], [0, 10.8, -2.7], [0, 12, -2.8], [0, 11.6, -1.3], 0xe8494a);
  f.cyl(3.4, 0, 0, 1.5, 1.5, 0.9, 0x9ab0b4, 12, false); f.disc(3.4, 0.7, 0, 1.45, 0x4fa8b8, 12);
}
/** The fruit stand: an open shed heaped with fruit under a striped awning, painted boards all over it. */
function stand(f) {
  f.box(0, -0.2, -3, 15, 0.32, 9, 0xb89a74, 'fklrt'); f.as(FLOOD, 0, () => { f.box(0, 0, -7, 14, 3.6, 0.3, 0xffd23a, 'fk'); for (const k of [-1, 1]) f.box(k * 7, 0, -4.4, 0.3, 3.6, 5.4, 0x2fb5a8, 'lr'); }); for (const x of [-7, -2.4, 2.4, 7]) f.box(x, 0, 0.6, 0.22, 3.3, 0.22, 0xffffff, 'fklr');
  f.as(RIBS, 0, () => f.quad([-7.8, 3.2, 1.1], [7.8, 3.2, 1.1], [7.8, 4.9, -7.6], [-7.8, 4.9, -7.6], 0xe2583a, [15.6, 9])); f.quad([-7.8, 3.18, -7.6], [7.8, 3.18, -7.6], [7.8, 3.16, 1.1], [-7.8, 3.16, 1.1], 0x8a7a64); f.at(0, 0, 1.05, 0, () => awning(f, 15.4, 3.2, 1.7, 18, 0.55));
  f.as(FLOOD, 0, () => { f.box(0, 3.7, 0.9, 11, 1.9, 0.14, 0xffffff, 'fklrt'); f.panel(0, 3.8, 1.0, 10.4, 1.7, WILD[3]); });
  const F = [0xff8a1a, 0xffc53a, 0xd8262e, 0x7fae3a, 0xf6d44a, 0x9a4a2a, 0xff6a4a, 0x4f8f3a], n = f.low ? 8 : 14;
  for (let i = 0; i < 6; i++) { const x = -5.8 + i * 2.32; f.box(x, 0, -0.5, 2.1, 0.75, 1.5, 0x9a7650); f.at(x, 0.72, -0.5, 0, () => { f.box(0, 0, 0, 2.1, 0.18, 1.5, 0xc09a68, 'fklrt'); for (let q = 0; q < n; q++) f.ball(-0.8 + (q % 5) * 0.4 + (q > 9 ? 0.2 : 0), 0.26 + (q > 9 ? 0.2 : 0), 0.45 - Math.floor((q % 10) / 5) * 0.5 - (q > 9 ? 0.2 : 0), 0.19, 0.17, 0.19, F[(i * 3 + (q >> 2)) % 8], 5, 3); }); f.as(FLOOD, 0, () => f.panel(x, 0.12, 0.27, 1.3, 0.55, CELLS['board' + [0, 3, 1, 9, 2, 6][i]])); }
  f.as(FLOOD, 0, () => { for (let i = 0; i < 4; i++) f.panel(-5 + i * 3.3, 1.7, -6.8, 2.6, 1.3, CELLS['board' + [8, 4, 7, 5][i]]); }); for (const [x, z, s] of [[-4, -2.4, 0], [1.6, -2.4, 1], [4.6, 1.2, 2], [-1.2, 1.3, 0]]) person(f, x, 0.12, z, z > 0 ? Math.PI : 0, z > 0 ? 'stand' : 'wave', s, s === 1);
  for (let i = 0; i < 5; i++) f.ball(8.6 + (i % 3) * 0.7, 0.3, 1.2 - (i >> 1) * 0.8, 0.42, 0.34, 0.42, i % 2 ? 0x3f7a34 : 0x5a9a44, 8, 5); f.as(LAMP, 0, () => { for (let i = 0; i <= 15; i++) f.ball(-7.5 + i, 2.92 - 0.2 * Math.sin((i % 5) * 0.628), 0.75, 0.09, 0.11, 0.09, 0xffe08a, 5, 3); });
}
/** A hut shaped like a coconut drink, straw and paper umbrella and all. */
function coco(f) {
  f.cyl(0, 0, 0, 2.3, 2.9, 2.6, 0x7a4a2c, 14, false); f.ball(0, 2.7, 0, 2.95, 1.1, 2.95, 0xfff6e2, 14, 4, 0.95); f.as(FLOOD, 0, () => f.cyl(0, 2.35, 0, 2.86, 2.98, 0.4, 0xfff6e2, 14, false)); f.box(0, 1, 2.45, 2.8, 1.3, 0.4, 0x2a1a14, 'f'); f.box(0, 0.85, 2.75, 3.1, 0.14, 0.8, 0xffffff, 'fklrtb'); f.tube([[0.9, 3.2, 0], [1.5, 6.4, 0], [2.5, 6.9, 0]], 0.17, 0xff5a8a, 7);
  f.cyl(-1.1, 3.2, 0, 0.05, 0.05, 2.7, 0xe8dcc0, 4, false); for (let i = 0; i < 9; i++) { const a = i * 0.698, b = a + 0.698, P = (t, r, y) => [-1.1 + Math.cos(t) * r, y, Math.sin(t) * r]; f.tri(P(b, 1.7, 5.1), P(a, 1.7, 5.1), [-1.1, 5.9, 0], i % 2 ? 0x2fd0c8 : 0xffd23a, true); } f.box(0, 3.5, 2.3, 6.7, 1.4, 0.12, 0xffffff, 'fklrtb'); f.as(BOX, 0, () => f.panel(0, 3.6, 2.4, 6.4, 1.2, WILD[9])); person(f, 0, 0.3, 1.9, 0, 'wave', 1, 0);
}
/** Coral Keep: walls, tower, moon and planets of raw coral rock. Lit from the ground at night. */
function castle(f) {
  // one rough block, tapering a little, no two the same shade
  const rock = (x, y, z, w, h, d, s = 1) => f.as(FLOOD, 0, () => f.at(x, y, z, (hash(x * 9 | 0, z * 7 | 0) - 0.5) * 0.08, () => {
    const c = shadeOf(CORAL, s * (0.86 + 0.24 * hash(x * 5 | 0, y * 3 | 0, z | 0))), e = shadeOf(CORAL, s * 0.8), a = w / 2, b = d / 2, q = 0.12, A = a - q, B = b - q;
    f.quad([-a, 0, b], [a, 0, b], [A, h, B], [-A, h, B], c); f.quad([a, 0, -b], [-a, 0, -b], [-A, h, -B], [A, h, -B], c); f.quad([a, 0, b], [a, 0, -b], [A, h, -B], [A, h, B], e); f.quad([-a, 0, -b], [-a, 0, b], [-A, h, B], [-A, h, -B], e); f.quad([-A, h, B], [A, h, B], [A, h, -B], [-A, h, -B], shadeOf(CORAL, s * 1.08));
  }));
  for (let i = 0; i < 17; i++) { const x = -23 + i * 2.85, h = 2.9 + (i % 3) * 0.3; rock(x, -0.3, -30, 2.75, 3 + (i % 4) * 0.3, 1.1, 0.85); if (i === 8 || i === 9) continue; rock(x, -0.3, 0, 2.75, h, 1.1); if (i % 2) rock(x, h - 0.3, 0, 1.3, 0.9, 1); }
  for (const k of [-1, 1]) for (let i = 0; i < 10; i++) rock(k * 24.4, -0.3, -2 - i * 2.8, 1.1, 2.9 + (i % 3) * 0.3, 2.7);
  for (const x of [-1.6, 4.4]) rock(x, -0.3, 0.3, 1.3, 4.6, 1.4); rock(1.4, 4.3, 0.3, 7.6, 1.1, 1.6); // the gate and its lintel
  for (let j = 0; j < 4; j++) for (const [x, z, w, d] of [[-17, -8, 6.4, 1.2], [-17, -13.4, 6.4, 1.2], [-20, -10.7, 1.2, 4.4], [-14, -10.7, 1.2, 4.4]]) rock(x, -0.3 + j * 2.1, z, w - j * 0.2, 2.1, d, 0.95); for (let i = 0; i < 4; i++) for (const z of [-8, -13.4]) rock(-19.4 + i * 1.6, 8.1, z, 0.9, 0.9, 1); f.box(-17, 5, -7.36, 0.8, 1.5, 0.05, 0x1c1814, 'f'); f.box(-17, 0, -7.36, 1.3, 2.3, 0.05, 0x1c1814, 'f');
  f.as(FLOOD, 0, () => {
    f.at(9, 0, -9, 0.3, () => { f.cyl(0, -0.3, 0, 0.8, 0.5, 5.2, CORAL, 6); const M = [], n = 11; for (let i = 0; i <= n; i++) { const a = -2.2 + (i / n) * 4.4; M.push([Math.cos(a) * 2.4, 7.2 + Math.sin(a) * 2.4]); } for (let i = n; i >= 0; i--) { const a = -1.9 + (i / n) * 3.8; M.push([0.9 + Math.cos(a) * 1.75, 7.2 + Math.sin(a) * 1.75]); } f.slab(M, -0.35, 0.35, 0xe8dcc0, shadeOf(CORAL, 0.8), true); }); // the moon
    f.at(16, 0, -14, 0, () => { f.cyl(0, -0.3, 0, 0.9, 0.6, 4.4, CORAL, 6); f.ball(0, 5.3, 0, 1.25, 1.25, 1.25, 0xe0d4b6, 9, 6); f.at(0, 5.3, 0, 0, () => { f.cyl(0, -0.08, 0, 2.2, 2.2, 0.16, 0xcabd9e, 14); f.at(0, -0.08, 0, 0, () => f.disc(0, 0, 0, 2.2, 0xa89c80, 14), 1, Math.PI); }, 1, 0.35); }); // a planet
    f.cyl(2, -0.3, -20, 1.35, 0.75, 9.4, CORAL, 4, false); f.cyl(2, 9.1, -20, 0.75, 0.02, 1.4, 0xe8dcc0, 4, false);
  });
  for (const [x, z] of [[-6, -10], [-3, -13], [18, -5]]) { rock(x, -0.2, z, 1.6, 0.8, 1.4); rock(x, 0.5, z - 0.6, 1.6, 1.6, 0.4); }
  f.at(-10, 0, 5.4, 0.25, () => { for (const k of [-1, 1]) rock(k * 4.2, -0.3, 0, 1, 3.8, 0.9); f.as(FLOOD, 0, () => { f.box(0, 0.9, 0, 8, 2.1, 0.3, 0x5a4632); f.panel(0, 1.05, 0.17, 7.8, 1.5, WILD[1]); }); }); person(f, 7, 0, 3, 0.2, 'wave', 0, 1); person(f, 8.2, 0, 3.4, -0.3, 'stand', 1, 0); f.as(LAMP, 0, () => { for (let i = 0; i < 6; i++) f.box(-21 + i * 8.6, 0, 2.2, 0.5, 0.3, 0.3, 0xffe2b0); });
}
/** The packing house: a long shed, loading doors, crates and a sign along the roof. */
function packing(f) {
  f.as(RIBS, 0, () => f.box(0, -0.3, -10, 44, 7.3, 20, 0xe8d8b4, 'fklr')); f.gable(0, 7, -10, 44, 3, 20, 0xb4583a, 0xe8d8b4, 0.8); f.as(FLOOD, 0, () => { f.panel(0, 5, 0.06, 17, 1.9, WILD[3]); for (const k of [-1, 1]) f.panel(k * 14.5, 4.9, 0.06, 5, 1.9, 'board0'); }); f.box(0, 0, 1.2, 40, 1.1, 2.4, 0xa89c8c, 'flrt');
  for (let i = 0; i < 6; i++) { const x = -16.5 + i * 6.6; f.box(x, 1.1, 0.05, 3.6, 3.3, 0.1, i % 3 ? 0x2a2420 : 0x7a8a80, 'f'); for (let q = 0; q < 5; q++) f.box(x + 2.1 + (q % 2) * 0.9, 1.1 + (q >> 1) * 0.62, 1, 0.84, 0.6, 0.84, [0xd89a4a, 0xc8803a, 0xe0b060][q % 3]); f.as(LAMP, 0, () => f.box(x, 4.6, 0.4, 0.6, 0.2, 0.5, 0xffdc9a, 'fb')); } for (let i = 0; i < 3; i++) person(f, -10 + i * 9, 1.1, 1.8, 0, i % 2 ? 'wave' : 'stand', i, 1);
}
/** A yellow biplane for spraying crops. */
function duster(f) {
  const R = ([z, w, h, y]) => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 6.283; return [Math.cos(a) * w, y + Math.sin(a) * h, z]; }); f.loft([[-4, 0.05, 0.12, 0.2], [-2, 0.34, 0.4, 0.1], [0.2, 0.52, 0.62, 0.05], [1.9, 0.56, 0.6, 0], [2.4, 0.4, 0.42, 0]].map(R), (j) => (j > 3 ? 0x2a2c34 : 0xffc21a)); for (const [y, z] of [[1.35, 0.9], [-0.45, 0.5]]) f.box(0, y, z, 11, 0.12, 1.5, 0xffc21a, 'fklrtb');
  for (const k of [-1, 1]) { for (const x of [1.6, 4.4]) f.tube([[k * x, -0.4, 0.6], [k * x, 1.4, 0.9]], 0.05, 0x3a3e46, 4); f.box(k * 4.6, 1.34, 0.9, 1.1, 0.14, 1.52, 0xd8322a, 'fklrtb'); f.tube([[k * 0.4, -0.4, 1.2], [k * 1.0, -1.15, 1.3]], 0.05, 0x3a3e46, 4); f.at(k * 1.05, -1.25, 1.3, 0, () => f.cyl(0, -0.09, 0, 0.32, 0.32, 0.18, 0x17171b, 8), 1, 0, 1.57); }
  f.sheet([0, 0.2, -3], [0, 0.2, -4.2], [0, 1.7, -4.4], [0, 1.6, -3.7], 0xd8322a); f.box(0, 0.25, -3.7, 3.4, 0.07, 0.9, 0xffc21a, 'fklrtb'); f.at(0, 0, 2.5, 0, () => f.cyl(0, -0.02, 0, 1.25, 1.25, 0.02, 0x8a8e94, 12), 1, Math.PI / 2); f.box(0, 0.6, -0.4, 0.6, 0.45, 0.7, 0x26343e);
}
/** Someone picking, bent over a row; shirt in slot 1. */
function picker(f) { for (const k of [-0.12, 0.12]) f.box(k, 0, 0, 0.15, 0.8, 0.17, 0x3a4a6a, 'fklr'); f.as(MATTE, 1, () => f.tube([[0, 0.85, 0], [0, 1.0, 0.5]], 0.2, 0xffffff, 6)); f.ball(0, 0.93, 0.68, 0.11, 0.12, 0.12, 0xa86a48, 6, 4); f.cyl(0, 0.98, 0.68, 0.3, 0.28, 0.03, 0xf2e2b0, 9); f.cyl(0, 1, 0.68, 0.14, 0.1, 0.13, 0xf2e2b0, 8); f.tube([[0.2, 0.95, 0.42], [0.18, 0.4, 0.6]], 0.045, 0xa86a48, 4); f.box(0.45, 0, 0.6, 0.5, 0.25, 0.4, 0xd8a050); }

export class Farms {
  constructor(w) {
    this.w = w; let i = 0; const r = () => hash(i++, 61);
    this.corn = tuft(5, 0.3, 2.5, r, [0.05, 0.12, 0.03], [0.58, 0.56, 0.16], 0.1); this.sun = sunflower(); this.weeds = tuft(7, 0.6, 0.8, r, [0.06, 0.13, 0.03], [0.38, 0.59, 0.17], 0.08); // verge and vegetables share it: one draw call a block fewer
    this.orange = [forge(orange, true), forge(orange, false)]; this.avocado = [forge((f) => tree(f, 6.2, 2.9, 0x2a6234, 4)), forge(orange, false, 0x2a6234, 0, 1.6)]; this.royals = [forge((f) => royalPalm(f, 7.5, 9, 3)), forge(farRoyal)]; this.big = forge((f) => royalPalm(f, 13, 14, 4));
    this.hoop = forge(hoop); this.pivot = forge(pivot); this.tractor = forge(tractor); this.cows = [forge(cow, false), forge(cow, true)]; this.silo = forge(silo); this.barn = forge((f) => { barn(f); f.ground(0.8, 2); }); this.mill = forge(windmill); this.stand = forge(stand); this.coco = forge(coco); this.castle = forge(castle); this.packing = forge((f) => { packing(f); f.ground(0.85, 2); }); this.picker = forge(picker);
    this.houses = [0, 2].map((k) => forge((f) => { bungalow(f, k); f.ground(0.8, 1.3); })); this.far = forge(farHouse); this.cars = ['truck', 'wagon', 'hardtop'].map((k) => forge((f) => oldCar(f, k))); this.pole = forge((f) => pole(f, 9.5, false));
    this.boards = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => forge((f) => board(f, 2.6, 1.3, 0.9, CELLS['board' + k]))); this.signs = [2, 8].map((k) => forge((f) => { board(f, 9.4, 1.75, 2.1, WILD[k]); f.as(LAMP, 0, () => { for (const x of [-3, 0, 3]) f.box(x, 1.8, 0.7, 0.5, 0.1, 0.2, 0xffe2b0); }); }));
    this.fence = forge((f) => { for (let k = 0; k < 3; k++) f.box(0, 0.4 + k * 0.42, 0, 8, 0.13, 0.06, 0xf6f2ea, 'fkt'); for (const x of [-4, 0]) f.box(x, -0.3, 0, 0.16, 1.75, 0.16, 0xf6f2ea, 'fklrt'); });
    this.crates = forge((f) => { for (let k = 0; k < 6; k++) { const x = (k % 3) * 1.15, y = k > 2 ? 0.7 : 0; f.box(x, y, 0, 1.05, 0.66, 1.05, 0xc08a50); f.box(x, y + 0.6, 0, 0.95, 0.12, 0.95, k % 2 ? 0xff8a1a : 0xe8a028, 't'); } });
    const G = (this.group = new THREE.Group()); w.group.add(G); this.plane = new THREE.Mesh(solid(forge(duster)), w.mat); this.rig = new THREE.Mesh(solid(forge(tractor, 0xd8322a)), w.mat); G.add(this.plane, this.rig);
  }

  /** The crop duster works the fields either side of the road, and one tractor runs along the headland. */
  tick(time, cam) {
    const road = this.w.x.city?.byId.west; if (!road) return;
    const p = (this.p ||= {}), q = (this.q ||= {}), eye = cam.position; road.toWorld(10760, 0, p); this.group.visible = Math.hypot(eye.x - p.x, eye.z - p.z) < 1200; if (!this.group.visible) return;
    // a figure of eight across the road: low over the crops, up and round at the ends
    const a = ((time / 44) % 1) * 6.2832, b = a + 0.02, low = Math.abs(Math.sin(2 * a));
    road.toWorld(10760 + 330 * Math.sin(a), 175 * Math.sin(2 * a), p); road.toWorld(10760 + 330 * Math.sin(b), 175 * Math.sin(2 * b), q);
    this.plane.position.set(p.x, 10.5 + 15 * (1 - smooth(0.2, 0.75, low)), p.z); this.plane.rotation.set(0.02 * Math.sin(time * 2), Math.atan2(q.x - p.x, q.z - p.z), 0.42 * Math.sin(2 * a + 0.7) * (Math.cos(a) > 0 ? 1 : -1), 'YXZ');
    const A = 10290, D = 560, d = (time * 4.2) % (2 * D), s = d < D ? A + d : A + 2 * D - d; road.toWorld(s, -(road.wallAt(s, -1) + 6.4), p); this.rig.position.set(p.x, p.y - 0.08, p.z); this.rig.rotation.y = p.h + (d < D ? 0 : Math.PI);
  }
  dispose() { this.plane.geometry.dispose(); this.rig.geometry.dispose(); this.w.group.remove(this.group); }

  fill(t, c) {
    const { road } = c, r = t.rnd, a = c.s0, b = c.s1, end = road.len - 1, F = (this.F = { corn: [], sun: [], weeds: [] }), m = c.at((a + b) / 2, -50), dry = groundAt(m.x, m.z) > 2.7;
    t.floor = dry ? 3.24 : 2.95; // the plots stand on banks; nothing on them is lower
    for (const side of [-1, 1]) for (const s of [a + 40, a + 120]) {
      if (s > end - 20) continue;
      const fits = (o0, o1) => [-32, 0, 32].every((x) => [o0, (o0 + o1) / 2, o1].every((o) => t.free(Math.min(end, s + x), side, o, 1.5))), L = [88, 60, 34].find((l) => fits(10, 6 + l)), kind = PLAN[`${Math.round(s)}:${side}`] || 'greens';
      if (L) this.plot(t, c, side, s, 7 + L / 2, L, kind, r, true);
      else for (let i = 0; i < 420; i++) { // no room for a field between two roads: the marsh keeps it
        const e = Math.min(end, s - 40 + r() * 80), o = 5 + r() * 44, h = r() * 6.28, z = 1.1 + r() * 0.7, tint = r(); if (!t.free(e, side, o, 1)) continue; const p = c.spot(e, side, o, {}); if (p.y < -0.25) continue;
        F.weeds.push(p.x - c.base.x, Math.max(p.y, -0.15) - 0.04, p.z - c.base.z, z, Math.cos(h), Math.sin(h), tint, z * 1.25); if (i % 70 === 0 && p.y > 0.3) this.w.x.palms.add(c.slot, p.x, p.y - 0.1, p.z, h, 0.65 + r() * 0.3); else if (i % 45 === 0) t.put(this.avocado[0], e, side, o, { y: Math.max(0, p.y), k: 0.6 + r() * 0.4, turn: h });
      }
      if (L === 88 && fits(110, 196)) this.plot(t, c, side, s, 155, 96, BACK[Math.floor(hash(s, side, 8) * BACK.length)], r, false);
      if (hash(s, side, 2) < 0.5) for (let o = 10; o < 90; o += 10) if (t.free(Math.min(end, s + 40), side, o, 2)) { const p = c.spot(Math.min(end, s + 40), side, o, {}); this.w.x.palms.add(c.slot, p.x, Math.max(p.y, dry ? 3 : 1.6), p.z, r() * 6.28, 0.8 + r() * 0.3); } // a windbreak along the track between two plots
    }
    for (const side of [-1, 1]) {
      for (const at of side > 0 ? [10360, 11400] : [10840]) for (let k = 0; k < 6; k++) { const s = at - 60 - k * 34; if (a <= s && s < b && t.free(s, side, 3, 1)) t.put(this.boards[(k * 3 + at) % 10], s, side, 2.9, { turn: side * 0.5 }); } // the stand announces itself for two hundred metres
      const clear = []; for (let i = 0; i < 20; i++) clear.push(t.free(Math.min(end, a + 4 + i * 8), side, 5, 4)); // asked once for every eight metres of verge
      for (let q = 0; q < 560; q++) { const s = a + r() * (b - a), o = 0.8 + r() * 8, h = r() * 6.28, z = 0.7 + r() * 0.5, tint = r() * 0.7; if (s > end || !clear[Math.floor((s - a) / 8)]) continue; const p = c.spot(s, side, o, t.p); F.weeds.push(p.x - c.base.x, p.y - 0.04, p.z - c.base.z, z, Math.cos(h), Math.sin(h), tint, z * (0.5 + 0.12 * o)); }
      for (let s = a + r() * 30; s < b; s += 34 + r() * 20) { const o = 235 + r() * 170; if (s > end || !t.free(s, side, o, 12)) continue; const y = Math.max(0.2, c.ground(s, side, o)), h = r(); if (h < 0.25 && dry) t.put(this.far, s, side, o, { y, A: pick(PALE, r()), B: pick(ROOFS, r()) }); else for (let k = 0; k < 4; k++) t.put(h < 0.55 ? this.royals[1] : this.avocado[1], Math.min(end, s + k * 7), side, o + r() * 12, { y, k: 1.3 + r() * 0.7, turn: r() * 6 }); }
      if (a >= 11040 && a < 11200) for (let s = a + 8; s < b; s += 16) if (t.free(s, side, 3.4, 1)) t.put(this.big, s, side, 3.6, { k: 0.95 + r() * 0.1, turn: r() * 6 }); // the avenue by the nursery
      for (let i = 0; i < 22; i++) { const s = Math.min(end, a + r() * 158), o = 3 + r() * 50; if (t.free(s, side, o, 1)) t.dot(s, side, o, Math.max(0, t.floor - c.ground(s, side, o)) + 0.8 + r() * 1.6, 0xe0ff50, 0.22, 0.16 + r() * 0.3, 1.6); }
    }
    const at = (s, x) => { const q = c.spot(Math.min(s, end), -1, 4.4 + x, {}); return [q.x - c.base.x, Math.max(q.y, t.floor) + 8.75, q.z - c.base.z]; };
    for (let i = 0; i < 4; i++) { const s = a + 14 + i * 40, e = s + 40; if (s > end || !t.free(s, -1, 4.4, 0.5)) continue; t.put(this.pole, s, -1, 4.4, { turn: Math.PI / 2 + (hash(s, 3) - 0.5) * 0.1 }); if (e < end && t.free(e, -1, 4.4, 0.5)) for (const x of [-1.1, 0.45, 1.1]) wire(t.near, at(s, x), at(e, x), 1.1); }
    for (const [k, reach] of [['corn', 250], ['sun', 300], ['weeds', 180]]) if (F[k].length) t.fields.push({ base: this[k], list: shuffle(F[k], r), reach });
  }

  /** Ridges running away from the road over a plot, w wide and l deep, and real plants on the end nearest it. */
  rows(t, c, side, s, out, w, l, kind, r, front) {
    const [gap, h, crest, foot] = ROWS[kind], wide = this.w.x.hi && front ? gap : gap * 2, F = this.F, p = c.spot(s, side, out, {}), H = p.h + side * Math.PI / 2, ax = Math.cos(H), az = -Math.sin(H), ux = Math.sin(H), uz = Math.cos(H), x0 = p.x - c.base.x, z0 = p.z - c.base.z, Y = t.floor;
    const v = (x, z, y) => [x0 + ax * x + ux * z, Y + y, z0 + az * x + uz * z], hi = bytes(crest), lo = bytes(foot), W = CELLS.white, a = l / 2, n = Math.floor(w / wide);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + 0.5) * wide, k = wide * 0.42, y = h * (0.9 + 0.2 * hash(i, s)), u = 0.88 + 0.2 * hash(i, s, 1), T = hi.map((q) => q * u), C = [lo, T, T, lo];
      t.all.quad(v(x - k, a, 0.02), v(x, a, y), v(x, -a, y), v(x - k, -a, 0.02), C, MATTE, W); t.all.quad(v(x + k, -a, 0.02), v(x, -a, y), v(x, a, y), v(x + k, a, 0.02), C, MATTE, W); if (h > 0.8) t.all.quad(v(x - k, a, 0.02), v(x + k, a, 0.02), v(x + k * 0.2, a, y), v(x - k * 0.2, a, y), [lo, lo, T, T], MATTE, W);
    }
    if (!front) return;
    const [L, step, deep, size] = kind === 'corn' ? [F.corn, 0.62, 15, 0.9] : kind === 'sun' ? [F.sun, 0.75, 26, 1.05] : [F.weeds, 0.8, 17, 0.68], m = Math.floor(w / gap), sun = L === F.sun;
    for (let i = 0; i < m; i++) for (let z = a + 0.3; z > a - deep; z -= step) { const q = v(-w / 2 + (i + 0.5) * gap + (r() - 0.5) * 0.25, z, L === F.weeds ? h * 0.8 : 0), k = size * (0.85 + r() * 0.3), g = sun ? H + (r() - 0.5) * 0.5 : r() * 6.28; L.push(q[0], q[1], q[2], k, Math.cos(g), Math.sin(g), sun ? 0.1 : r() * 0.35, k); }
    if (sun) for (let i = 0; i < 260; i++) { const q = v((r() - 0.5) * w, (r() - 0.5) * l, 0); L.push(q[0], q[1], q[2], 1.05, Math.cos(H), Math.sin(H), 0.1, 1.08); }
  }
  /** Trees in lines. P: [near, far] models. */
  grove(t, side, s, out, w, l, P, gx, gz, r, front, k = 1) {
    const { hi } = this.w.x, deep = hi ? 2.5 : 0.5; let i = 0; // on the lower settings: one row of fine trees, and every other one at the back
    for (let x = -w / 2 + gx / 2; x < w / 2; x += gx) for (let z = 0; z < l; z += gz) { const o = out - l / 2 + gz / 2 + z, q = { turn: r() * 6, k: k * (0.88 + r() * 0.22) }; if (!hi && i++ % 2 && (!front || z > gz * 2.5)) continue; if (front && z < gz * deep) { t.put(P[0], s + x, side, o, { ...q, mass: t.near }); t.put(P[1], s + x, side, o, { ...q, mass: t.far }); } else t.put(P[1], s + x, side, o, q); }
  }

  plot(t, c, side, s, out, L, kind, r, front) {
    const w = 72, near = { mass: t.near }, edge = out - L / 2, hi = this.w.x.hi; t.plot(s, side, out, w, L, t.floor, GROUND[kind] || SOIL, bytes(0x5f7a40));
    if (ROWS[kind]) {
      this.rows(t, c, side, s, out + 2, w - 4, L - 8, kind, r, front); if (kind === 'pivot') t.put(this.pivot, s - 30, side, out, { turn: 0.28 }); if (!front) return;
      if (r() < 0.6) t.put(this.tractor, s - 20 + r() * 40, side, edge + 24 + r() * 20, { turn: r() < 0.5 ? 0 : Math.PI, A: pick([bytes(0xd8322a), bytes(0x2f8a3a), bytes(0x2a6ac0)], r()), dy: 0.3 });
      if (kind === 'berries' || kind === 'greens') for (let i = 0; i < 7; i++) t.put(this.picker, s - 30 + r() * 60, side, edge + 6 + r() * 22, { ...near, turn: (r() - 0.5) * 2, A: pick(HOT, r()) }); if (kind === 'berries') t.put(this.boards[1], s, side, 4, { turn: side * 0.4 }); return;
    }
    if (kind === 'orange' || kind === 'avocado') { const o = kind === 'orange'; this.grove(t, side, s, out, w - 6, L - 8, this[kind], o ? 5.4 : 7.8, o ? 5.8 : 8, r, front); if (front) for (let i = 0; i < 2; i++) t.put(this.crates, s - 20 + i * 30, side, edge + 1.5, { ...near, turn: r() * 0.6 }); return; }
    if (kind === 'royals' || kind === 'nursery') { const n = kind === 'nursery'; this.grove(t, side, s, out + (n ? 8 : 0), w - 6, L - (n ? 24 : 8), this.royals, 5.6, 6.4, r, front, 0.85); if (n) { t.put(this.signs[0], s - 14, side, edge + 3, { turn: side * 0.45 }); t.put(this.houses[1], s + 18, side, edge + 9, { A: bytes(0xfff0c8), B: bytes(0x3f8a5a), C: bytes(0xffffff) }); t.dot(s - 14, side, edge + 5, 2.5, 0xffe2b0, 5); } return; }
    if (kind === 'cows') { for (let x = -32; x <= 32; x += 8) t.put(this.fence, s + x, side, edge + 1.4, near); for (let i = 0; i < 13; i++) t.put(this.cows[r() < 0.6 ? 1 : 0], s - 32 + r() * 64, side, edge + 6 + r() * (L - 14), { ...near, turn: r() * 6, k: 0.95 + r() * 0.2, A: pick([bytes(0x3a2a22), bytes(0x8a4a2a), bytes(0xf0e8dc), bytes(0x1e1c1e)], r()) }); for (let i = 0; i < 3; i++) t.put(this.avocado[front ? 0 : 1], s - 26 + r() * 52, side, edge + 24 + r() * (L - 34), { k: 1.3 }); if (front) t.put(this.mill, s + 20, side, edge + 22, { turn: 0.5 }); return; }
    if (kind === 'hoops') { const pink = [0xff9ee4, 0xff8ad8, 0xffc0ee, 0xd8a8ff].map(bytes); for (let i = 0; i < 7; i++) t.put(this.hoop, s - 26 + i * 8.6, side, edge + 12, { A: pick(pink, r()) }); t.put(this.signs[1], s - 10, side, edge + 3, { turn: side * 0.4 }); for (let i = 0; i < 3; i++) t.dot(s - 20 + i * 20, side, edge + 9, 2.4, 0xff6ad8, 8); t.put(this.cars[0], s + 18, side, edge + 6, { ...near, turn: 1.4, A: pick(PAINTS, r()) }); return; }
    if (!front) return;
    const cars = (n, x0, o, gap = 4.2) => { for (let i = 0; i < n; i++) if (r() < 0.85) t.put(pick(this.cars, r()), s + x0 + i * gap, side, o + (r() - 0.5), { ...near, turn: (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 0.2, A: pick(PAINTS, r()) }); };
    if (kind === 'stand') { t.put(this.stand, s + 6, side, edge + 12); t.contact(s + 6, side, edge + 13, 6, 9); cars(6, -30, edge + 5); for (let i = 0; i < 4; i++) t.dot(s + i * 4, side, edge + 11, 2.8, 0xffd98a, 3); for (let i = 0; i < 3; i++) t.put(this.boards[i * 3], s - 12 + i * 15, side, edge + 1.4, { turn: side * 0.3 }); this.grove(t, side, s, out + 18, w - 6, L - 44, this.orange, 5.4, 5.8, r, false); }
    else if (kind === 'coco') { t.put(this.coco, s + 4, side, edge + 9); cars(4, -24, edge + 6); t.dot(s + 4, side, edge + 6, 4.2, 0xffd0e0, 4); this.grove(t, side, s, out + 14, w - 6, L - 36, this.royals, 5.6, 6.4, r, false); }
    else if (kind === 'castle') { t.put(this.castle, s, side, edge + 12); t.contact(s, side, edge + 13, 2, 25); cars(5, -8, edge + 3.4, 4); for (let i = 0; i < 6; i++) t.dot(s - 21 + i * 8.6, side, edge + 9.6, 0.8, 0xffe2b0, 4); for (let i = 0; i < 9; i++) { const p = c.spot(s - 34 + i * 8.5, side, edge + 50 + r() * 8, {}); this.w.x.palms.add(c.slot, p.x, Math.max(p.y, t.floor), p.z, r() * 6, 1 + r() * 0.3); } }
    else if (kind === 'packing') { t.put(this.packing, s + 2, side, edge + 20); t.contact(s, side, edge + 21, 3, 23); cars(7, -24, edge + 9, 6.6); for (let i = 0; i < 5; i++) t.put(this.crates, s - 26 + i * 12, side, edge + 4, { ...near, turn: r() }); for (let i = 0; i < 6; i++) t.dot(s - 14.5 + i * 6.6, side, edge + 18.6, 4.5, 0xffdc9a, 2.6); }
    else if (kind === 'barn') { t.put(this.barn, s + 8, side, edge + 20, { A: bytes(hash(s) < 0.5 ? 0xb03a2a : 0x3a8f8a), turn: 0.15 * side }); t.put(this.silo, s - 9, side, edge + 24); t.put(this.silo, s - 16, side, edge + 26, { ky: 0.8 }); t.put(this.mill, s + 26, side, edge + 14); t.put(this.tractor, s - 2, side, edge + 9, { turn: 0.8, A: bytes(0x2f8a3a) }); cars(2, 16, edge + 7, 7); t.put(this.houses[0], s - 27, side, edge + 13, { A: pick(PALE, r()), B: pick(ROOFS, r()), C: pick(TRIM, r()) }); t.dot(s + 8, side, edge + 18, 5, 0xffd08a, 4); this.grove(t, side, s, out + 24, w - 6, L - 54, this.avocado, 7.8, 8, r, false); }
    else { for (let x = -24; x <= 24; x += 24) { t.put(this.houses[r() < 0.5 ? 0 : 1], s + x, side, edge + 9 + r() * 4, { A: pick(PALE, r()), B: pick(ROOFS, r()), C: pick(CLOTH, r()) }); t.put(this.avocado[0], s + x + 10, side, edge + 6 + r() * 6, { k: 0.9 + r() * 0.3 }); if (r() < 0.8) t.put(pick(this.cars, r()), s + x + 7, side, edge + 4, { ...near, A: pick(PAINTS, r()), turn: Math.PI }); } this.grove(t, side, s, out + 14, w - 6, L - 40, this.avocado, 9, 9, r, false); }
  }
}
