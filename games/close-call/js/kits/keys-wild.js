// Trees, flowers, animals, people and street odds and ends for the Keys kit.
import { K, PLAIN, TINT, LEAF, TLEAF, DIRT, HOT, SOFT, WIN, GLOW } from './keys-build.js';
import { C } from './keys-town.js';

const SKIN = [0xf0c49a, 0xc58a5c, 0x8a5636, 0xe8b088], BARK = 0x8d7d6d;

/** A banyan: roots hanging from its branches have become a dozen trunks. 18 m across. */
export const banyan = () => (b) => {
  const n = b.fine ? 11 : 5;
  for (let i = 0; i < 7; i++) { const a = i * 0.9; b.rod([Math.cos(a) * 1.5, -0.2, Math.sin(a) * 1.5], [Math.cos(a) * 0.4, 5.6, Math.sin(a) * 0.4], 0.72, BARK, PLAIN, 6, 0.4); }
  for (let i = 0; i < n; i++) { const a = i * 2.4 + 0.4, r = 3 + (i % 4) * 1.35, x = Math.cos(a) * r, z = Math.sin(a) * r; b.rod([0, 4.4, 0], [x * 1.15, 6.6, z * 1.15], 0.36, BARK, PLAIN, 5, 0.2); b.rod([x, -0.1, z], [x * 1.05, 6.4, z * 1.05], 0.2 - (i % 3) * 0.05, 0x9b8b79, PLAIN, 4, 0.1); if (b.fine) for (const k of [0.4, -0.5]) b.rod([x + k, 2.4 + (i % 3) * 0.6, z - k], [x + k, 6.4, z - k], 0.03, 0xa39482, PLAIN, 3); }
  for (let i = 0; i < 10; i++) { const a = i * 2.4, r = i ? 2.6 + (i % 4) * 1.5 : 0; b.ball(Math.cos(a) * r, 7.6 + (i % 3) * 0.9 + (i ? 0 : 1.4), Math.sin(a) * r, 3.5 - (i % 3) * 0.5, 2 + (i % 2) * 0.5, 3.5 - (i % 3) * 0.5, [0x2f6b3a, 0x3d7f41, 0x28593a][i % 3], LEAF, b.fine ? 9 : 6, b.fine ? 5 : 4, 0.4); }
};
/** A spreading tree whose crown takes the colour of the copy: flame tree, jacaranda, almond. */
export const blossom = () => (b) => {
  b.rod([0, -0.2, 0], [0.2, 2.8, 0], 0.3, BARK, PLAIN, 6, 0.2); for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.3; b.rod([0.2, 2.5, 0], [Math.cos(a) * 2.2, 4.5, Math.sin(a) * 2.2], 0.15, BARK, PLAIN, 4, 0.07); }
  for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? 2.2 : 0; b.ball(Math.cos(a) * r, 5 + (i % 3) * 0.4 + (i ? 0 : 0.5), Math.sin(a) * r, 1.9, 1, 1.9, 0xffffff, TLEAF, b.fine ? 8 : 6, 4, 0.5); if (b.fine) b.ball(Math.cos(a + 0.5) * r * 1.1, 4.5, Math.sin(a + 0.5) * r * 1.1, 1.5, 0.6, 1.5, 0x3c7a3f, LEAF, 6, 3, 0.4); }
};
/** Low trees and palms for filling ground far from the road. 16 m across. */
export const grove = () => (b) => {
  const n = b.fine ? 9 : 6; for (let i = 0; i < n; i++) { const a = i * 2.4, r = 1.6 + (i * 6.5) / n, k = (b.fine ? 1 : 1.2) + ((i * 7) % 5) * 0.14; b.bush(Math.cos(a) * r, -0.2, Math.sin(a) * r, 2.5 * k, 3.6 * k, [0x3d7f41, 0x2f6b3a, 0x5a9348, 0x35733c][i % 4], LEAF, b.fine ? 7 : 6); }
  b.palm(1, 0, 1, 9.5, 1.6, 0.6, 0); b.palm(-3, 0, -1.4, 8, 1.3, 2.6, 1); if (b.fine) b.palm(3.6, 0, -3, 7, 1.2, 5, 2);
};
/** Red mangrove: a thicket on arching roots. 9 m across; stands in the shallows. */
export const mangrove = () => (b) => {
  const n = b.fine ? 15 : 6; for (let i = 0; i < n; i++) { const a = i * 2.4, r = 1.5 + (i % 5) * 0.62, x = Math.cos(a), z = Math.sin(a); b.tube(b.fine ? [[x * r * 0.4, 2.1, z * r * 0.4], [x * r * 0.9, 1.5, z * r * 0.9], [x * r * 1.2, -1.2, z * r * 1.2]] : [[x * r * 0.5, 2, z * r * 0.5], [x * r * 1.2, -1.2, z * r * 1.2]], 0.075, 0x7a5a48, PLAIN, 3); }
  for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? 1.5 + (i % 3) * 0.75 : 0; b.ball(Math.cos(a) * r, 2.7 + (i % 3) * 0.5, Math.sin(a) * r, 1.9, 1.45, 1.9, [0x3a7a3c, 0x4f9145, 0x2f6a38][i % 3], LEAF, b.fine ? 7 : 5, 4, 0.45); }
};
/** Two slash pines and the palmetto under them. */
export const pines = () => (b) => {
  for (const [x, z, h, s] of [[0, 0, 13, 1], [3.4, -2.2, 10.5, 0.85], [-3, 1.6, 9, 0.7]]) { b.rod([x, -0.2, z], [x + 0.4, h, z], 0.25 * s, 0x9a6f52, PLAIN, 5, 0.1); for (let i = 0; i < (b.fine ? 8 : 5); i++) { const a = i * 2.4 + x, y = h * (0.58 + i * 0.055), r = (2.1 - i * 0.17) * s; b.ball(x + Math.cos(a) * r * 0.75, y, z + Math.sin(a) * r * 0.75, r * 0.75, 0.55, r * 0.75, i % 2 ? 0x4b8250 : 0x376b45, LEAF, 5, 3, 0.6); } b.ball(x + 0.4, h + 0.4, z, 0.9 * s, 0.9, 0.9 * s, 0x4b8250, LEAF, 5, 3, 0.5); }
};
/** Coconut palms: a tall one and a bent one. */
export const palms = () => (b) => { b.palm(0, -0.2, 0, 10, 2.2, 0.5, 0); b.palm(-1.4, -0.2, 0.8, 7.6, 2.8, 2.9, 1.3); };
/** A royal palm: straight grey column, green shaft, full crown. */
export const royal = () => (b) => {
  b.cyl(0, -0.2, 0, 0.36, 0.27, 9, 0xd2cbc0, PLAIN, 7, false); b.cyl(0, 8.8, 0, 0.27, 0.16, 1.9, 0x6fae4e, PLAIN, 7, false); const n = b.fine ? 13 : 8, green = 0x3b8744;
  for (let f = 0; f < n; f++) { const a = f * 2.4, L = 3.3 + (f % 3) * 0.3, up = 1.25 - (f / n) * 1.45, dx = Math.cos(a), dz = Math.sin(a), q = (u, w) => [dx * L * u - dz * w, 10.6 + up * u * 2 - 2.6 * u * u - Math.abs(w) * 0.55, dz * L * u + dx * w]; for (let i = 0; i < 3; i++) { const u = i / 3, v = (i + 1) / 3, w0 = [0.12, 0.62, 0.55][i], w1 = [0.62, 0.55, 0.04][i]; for (const e of [-1, 1]) b.quad(q(u, 0), q(v, 0), q(v, e * w1), q(u, e * w0), f % 3 ? green : 0x579b48, LEAF, [0, 0, 1, 1], 0.8, 1); } }
};
/** Beach grass and an agave: something low for every bare patch near the road. */
export const tuft = (art) => (b) => {
  for (let i = 0; i < 3; i++) b.panel([0, 0.5, -0.5][i], -0.05, [0, 0.4, 0.3][i], 1.9, 1.35, i * 1.05, 0xffffff, art.fx('blades'), art.uv('blades'));
  for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 0.75; b.tri([1.5 - Math.sin(a) * 0.09, 0.02, Math.cos(a) * 0.09], [1.5 + Math.sin(a) * 0.09, 0.02, -Math.cos(a) * 0.09], [1.5 + Math.cos(a) * r, 0.55 + (i % 2) * 0.3, Math.sin(a) * r], i % 2 ? 0x8fb8a0 : 0x6d9f86, LEAF); }
};
/** A flower bed: ferns, sea grape and blooms in the colour of the copy. 4 m along x. */
export const bed = (art) => (b) => {
  for (let i = 0; i < 4; i++) { const x = -1.6 + i * 1.05; b.panel(x, -0.05, 0.15 - (i % 2) * 0.4, 1.9, 1.45, i * 0.8, 0xffffff, art.fx('fern'), art.uv('fern')); b.panel(x + 0.4, 0, 0.45, 1.6, 1.15, 0.3 - i * 0.2, 0xffffff, art.fx('bloom', K.pic, 0, false, 1), art.uv('bloom')); } b.bush(-1.1, 0, -0.7, 0.9, 1.2, 0x4f9145); b.bush(1.2, 0, -0.6, 1, 1.5, C.leaf);
};
/** A bank of bougainvillea in the colour of the copy. 6 m along x. */
export const bougain = (art) => (b) => { for (let i = 0; i < 4; i++) { const x = -2.4 + i * 1.6; b.bush(x, 0, -0.2, 1.25, 2 + (i % 2) * 0.5, 0x4a8a44); b.ball(x + 0.3, 1.5 + (i % 2) * 0.35, 0.1, 1.15, 0.75, 1, 0xffffff, TLEAF, 7, 4, 0.5); b.panel(x - 0.2, 0.3, 1, 2.1, 1.5, 0.3 - i * 0.2, 0xffffff, art.fx('bloom', K.pic, 0, false, 1), art.uv('bloom')); } };

const bird = (b, x, z, ry, body, neck, comb, s = 1) => b.at(x, 0, z, ry, () => { for (const k of [-0.07, 0.07]) b.rod([k, 0, 0], [k, 0.24, 0], 0.016, 0xe0a030, PLAIN, 3); b.ball(0, 0.36, 0, 0.13, 0.14, 0.21, body, PLAIN, 6, 4); b.rod([0, 0.4, 0.13], [0, 0.63, 0.22], 0.085, neck, PLAIN, 5, 0.055); b.ball(0, 0.66, 0.24, 0.065, 0.065, 0.075, neck, PLAIN, 5, 3); b.tri([-0.02, 0.65, 0.3], [0.02, 0.65, 0.3], [0, 0.63, 0.39], 0xffc040); if (comb) { b.box(0, 0.7, 0.24, 0.02, 0.08, 0.12, 0xe02a2a); b.box(0, 0.55, 0.3, 0.02, 0.07, 0.04, 0xe02a2a); for (let i = 0; i < 6; i++) { const w = (i - 2.5) * 0.045; b.tri([w, 0.42, -0.16], [w + 0.035, 0.46, -0.16], [w * 2.4, 0.82 - Math.abs(i - 2.5) * 0.07, -0.36 - (i % 2) * 0.06], i % 2 ? 0x1d5b4a : 0x2a2440); } } else b.tri([-0.05, 0.42, -0.16], [0.05, 0.42, -0.16], [0, 0.58, -0.3], body); }, 0, 0, s);
/** Key West's street chickens: a rooster, two hens and chicks. */
export const chickens = () => (b) => { bird(b, 0, 0, 0.6, 0xb4481e, 0xe89a2c, true, 1.25); bird(b, 0.9, 0.5, -1.2, 0x7a4a2a, 0x9a6a3a, false, 1.05); bird(b, -0.8, 0.8, 2.2, 0xf0ece0, 0xf7f3ea, true, 1.15); if (b.fine) for (let i = 0; i < 4; i++) b.at(0.6 + i * 0.28, 0, 1.1 + (i % 2) * 0.2, 0, () => { b.ball(0, 0.1, 0, 0.06, 0.07, 0.08, 0xf5cf4a, PLAIN, 5, 3); b.ball(0, 0.18, 0.05, 0.04, 0.04, 0.04, 0xf5cf4a, PLAIN, 4, 3); }); };
const deerAt = (b, x, z, ry, graze, antler) => b.at(x, 0, z, ry, () => { const T = 0xa9713f; for (const s of [-1, 1]) for (const f of [-0.33, 0.33]) b.rod([s * 0.1, 0, f], [s * 0.11, 0.5, f * 0.95], 0.026, 0x8a5a34, PLAIN, 4, 0.05); b.ball(0, 0.66, 0, 0.19, 0.2, 0.46, T, PLAIN, 7, 5); b.ball(0, 0.57, 0, 0.16, 0.14, 0.38, 0xe8d3b4, PLAIN, 6, 4); const h = graze ? [0, 0.22, 0.86] : [0, 1.16, 0.62]; b.rod([0, 0.72, 0.36], h, 0.1, T, PLAIN, 5, 0.06); b.ball(h[0], h[1], h[2] + 0.07, 0.075, 0.08, 0.15, T, PLAIN, 6, 4); for (const s of [-1, 1]) b.tri([s * 0.05, h[1] + 0.05, h[2]], [s * 0.09, h[1] + 0.03, h[2] - 0.03], [s * 0.17, h[1] + 0.17, h[2] - 0.05], T); if (antler) for (const s of [-1, 1]) b.tube([[s * 0.04, h[1] + 0.07, h[2]], [s * 0.15, h[1] + 0.24, h[2] - 0.06], [s * 0.11, h[1] + 0.4, h[2] + 0.06]], 0.016, 0xd8c4a0, PLAIN, 3); b.tri([-0.05, 0.74, -0.42], [0.05, 0.74, -0.42], [0, 0.62, -0.56], 0xffffff); });
/** Key deer, no bigger than a dog. */
export const deer = () => (b) => { deerAt(b, 0, 0, 0.5, false, true); deerAt(b, 1.5, 0.7, 2.6, true, false); deerAt(b, -1.3, 1, -1.1, false, false); };
/** A brown pelican at rest, for posts and rails. */
export const pelican = (b, x, y, z, ry, s = 1) => b.at(x, y, z, ry, () => { b.ball(0, 0.3, 0, 0.2, 0.23, 0.33, 0x8a7462, PLAIN, 7, 5); b.tri([-0.12, 0.3, -0.2], [0.12, 0.3, -0.2], [0, 0.16, -0.55], 0x5e4c40); b.tube([[0, 0.42, 0.2], [0, 0.68, 0.33], [0, 0.88, 0.24]], 0.075, 0xf2ead8, PLAIN, 5, 0.06); b.ball(0, 0.9, 0.27, 0.085, 0.085, 0.1, 0xfff4d8, PLAIN, 6, 4); b.taper(0, 0.5, 0.42, 0.07, 0.36, 0.1, 0.1, 0.12, 0xd9a45a, PLAIN, 0, -0.1); for (const k of [-0.07, 0.07]) b.box(k, 0, 0.02, 0.04, 0.12, 0.05, 0x4a4038); }, 0, 0, s);
/** Three old piles with a rope between them and pelicans on top. Stands in water or on the shore. */
export const posts = () => (b) => { for (const [x, z, h] of [[0, 0, 2.2], [1.9, 0.5, 1.8], [-1.7, 0.7, 1.5]]) { b.cyl(x, -4, z, 0.2, 0.17, h + 4, 0x8c7460, PLAIN, 6); b.cyl(x, h - 0.12, z, 0.19, 0.19, 0.13, C.white, PLAIN, 6); } pelican(b, 0, 2.21, 0, 0.7, 1.15); pelican(b, -1.7, 1.51, 0.7, -0.8, 1.1); b.tube([[0, 1.9, 0], [0.95, 1.5, 0.25], [1.9, 1.6, 0.5]], 0.03, 0xcabf9a, PLAIN, 3); };

/** Six people having a good evening. */
export const crowd = () => (b) => { const S = [C.coral, C.white, C.aqua, C.yellow, C.pink, C.lime]; for (let i = 0; i < 6; i++) { const a = i * 1.1; b.person(Math.cos(a) * (0.9 + (i % 3) * 0.7), 0, Math.sin(a) * (0.8 + (i % 2) * 0.6), a * 1.7, S[i], i % 2 ? C.navy : C.sand, SKIN[i % 4], [0, 1, 0, 3, 0, 0][i], i % 3 === 2 ? C.sand : null); } };
/** Two people out for a walk; the shirt takes the colour of the copy. */
export const couple = () => (b) => { b.person(-0.35, 0, 0, 0.1, 0xffffff, C.navy, SKIN[1], 0, C.sand); b.person(0.4, 0, 0.1, -0.1, C.coral, C.white, SKIN[0]); if (b.fine) b.box(0.72, 0.4, 0.2, 0.3, 0.34, 0.14, C.yellow); };
/** A row of four hire scooters. */
export const scooters = () => (b) => { for (let i = 0; i < 4; i++) b.at(-1.8 + i * 1.2, 0, 0, 0.25, () => { const c = [C.pink, C.aqua, C.yellow, C.coral][i]; for (const z of [-0.55, 0.62]) b.at(0, 0.24, z, 0, () => b.cyl(0, -0.06, 0, 0.24, 0.24, 0.12, 0x23242c, PLAIN, 8), 0, Math.PI / 2); b.taper(0, 0.3, -0.45, 0.34, 0.42, 0.75, 0.26, 0.6, c); b.box(0, 0.24, 0.1, 0.32, 0.1, 0.6, c); b.box(0, 0.73, -0.42, 0.28, 0.1, 0.66, 0x3a2a2a); b.at(0, 0.3, 0.44, 0, () => { b.taper(0, 0, 0, 0.4, 0.62, 0.08, 0.26, 0.08, c); b.box(0, 0.62, 0, 0.62, 0.05, 0.06, C.steel); b.box(0, 0.56, 0.08, 0.17, 0.14, 0.1, 0xfff2cc, GLOW); }, -0.25); }); };
/** A golf cart, the way people get about here. */
export const cart = () => (b) => { b.taper(0, 0.35, 0, 1.25, 0.45, 2.5, 1.2, 2.3, 0xffffff, TINT); b.box(0, 0.8, -0.35, 1.1, 0.5, 0.7, C.white); b.box(0, 1.95, -0.1, 1.35, 0.08, 1.9, C.white); for (const s of [-1, 1]) { b.rod([s * 0.58, 0.8, -0.95], [s * 0.58, 1.95, -0.9], 0.025, C.steel); b.rod([s * 0.58, 0.8, 0.75], [s * 0.58, 1.95, 0.6], 0.025, C.steel); for (const z of [-0.8, 0.85]) b.at(s * 0.6, 0.27, z, 0, () => b.cyl(0, -0.08, 0, 0.27, 0.27, 0.16, 0x23242c, PLAIN, 8), 0, Math.PI / 2); b.box(s * 0.4, 0.62, 1.2, 0.2, 0.14, 0.06, 0xfff2cc, GLOW); } };
/** A parked saloon, plain enough for a driveway. */
export const car = () => (b) => { b.taper(0, 0.32, 0, 1.8, 0.55, 4.3, 1.74, 4.1, 0xffffff, TINT); b.taper(0, 0.87, -0.2, 1.62, 0.55, 2.4, 1.3, 1.6, 0x24303c); b.box(0, 1.41, -0.2, 1.3, 0.04, 1.6, 0xffffff, TINT); for (const s of [-1, 1]) { for (const z of [-1.35, 1.35]) b.at(s * 0.84, 0.33, z, 0, () => b.cyl(0, -0.1, 0, 0.33, 0.33, 0.2, 0x20222a, PLAIN, 9), 0, Math.PI / 2); b.box(s * 0.62, 0.62, 2.1, 0.36, 0.14, 0.08, 0xfff6dd); b.box(s * 0.62, 0.62, -2.1, 0.36, 0.14, 0.08, 0xc02020); } };
/** Lobster pots stacked behind a hut, with their floats. */
export const pots = () => (b) => { for (let i = 0; i < 11; i++) { const r = Math.floor(i / 5); b.box(-2.4 + (i % 5) * 1.15 + r * 0.3, r * 0.6, (i % 2) * 0.12, 1.05, 0.56, 1.1, i % 3 ? 0xa67c4a : 0xbd9360); } for (let i = 0; i < 9; i++) b.ball(-2.6 + i * 0.62, 0.28 + (i % 2) * 0.1, 1 + (i % 3) * 0.28, 0.17, 0.25, 0.17, [C.red, C.yellow, C.white, C.aqua, 0xff8a3a][i % 5], PLAIN, 6, 4); };
/** A small mangrove-and-palm island with a beach, about 60 m across, for the open water. */
export const islet = () => (b) => {
  b.ball(0, -0.6, 0, 33, 2.1, 24, 0xf4e6c2, DIRT, b.fine ? 18 : 11, 8); b.ball(0, -0.5, 0, 21, 2.3, 14, 0x7da05a, DIRT, 12, 6);
  const n = b.fine ? 14 : 8; for (let i = 0; i < n; i++) { const a = i * 2.4, r = 3 + (i / n) * 15; b.bush(Math.cos(a) * r, 0.9, Math.sin(a) * r * 0.7, 2.8 + (i % 3) * 0.7, 3.6 + (i % 4) * 0.8, [0x3d7f41, 0x2f6b3a, 0x5a9348][i % 3], LEAF, b.fine ? 7 : 5); } for (let i = 0; i < (b.fine ? 9 : 6); i++) { const a = i * 2.4 + 1, r = 5 + i * 1.5; b.palm(Math.cos(a) * r, 1, Math.sin(a) * r * 0.7, 8 + (i % 4) * 1.3, 1.8, a, i); }
};
/** Two square metres of nothing much, but it reads as a gate: pillars and lamps for a villa's drive. 8 m along x. */
export const gate = () => (b) => { for (const s of [-1, 1]) { b.box(s * 3.4, 0, 0, 0.8, 2.6, 0.8, C.cream); b.box(s * 3.4, 2.6, 0, 1.1, 0.18, 1.1, C.white); b.ball(s * 3.4, 3.1, 0, 0.3, 0.32, 0.3, 0xffe2ac, HOT, 7, 5); for (let i = 0; i < 7; i++) b.box(s * (0.25 + i * 0.44), 0.1, 0, 0.06, 1.7 + i * 0.09, 0.06, C.ink); b.box(s * 1.6, 0.3, 0, 3, 0.07, 0.07, C.ink); b.box(s * 5.2, 0, 0, 2.8, 1.7, 0.4, C.cream); b.box(s * 5.2, 1.7, 0, 3, 0.14, 0.6, C.white); } };
