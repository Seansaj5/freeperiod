// The one-off places: arena, old customs tower, wheel and market, concert halls, museum, ballpark, and everything in the port.
// Same rules as the towers: origin on the ground, +z faces the road, (m, near) => { signs }.
import { rng } from '../util.js';
import { BEACON, FLOOD, GLOW, HOME, NEON, OFFICE, PLAIN, PUNCHED, RIBS, SHOP, TINT, grow, rect, round } from './downtown-mass.js';
import { aqua, cool, coral, cream, dark, green, paving, plant, roofing, sand, slate, steel, teal, warm, water, white } from './downtown-towers.js';

const TAU = Math.PI * 2;
export const BOXES = [0xe0523f, 0x2f7fc0, 0xf2a530, 0x2f9a78, 0xe8e4dc, 0x7a4fb0, 0xd8487f, 0x35b5c4];

/** The arena: a white bowl, glass on the road side, rings of light and a screen you can read from the boulevard. */
function arena(m, near) {
  const n = near ? 40 : 22; m.pave(round(50, 48, 28), 0.13, 0xd8ccd0, 4.5); m.lathe(0, 0, [[36, 0.1], [40, 9], [43, 20], [42, 25]], white, FLOOD, n); m.lathe(0, 0, [[42, 25], [34, 29.5], [18, 32.5], [0.2, 33.4]], 0xc9d2da, RIBS, n);
  const glass = (r0, r1, y0, y1, a0, a1) => { const k = near ? 14 : 8, ring = Array.from({ length: k + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / k; return [r0 * Math.cos(a), r0 * Math.sin(a)]; }), top = ring.map(([x, z]) => [(x * r1) / r0, (z * r1) / r0]); m.prism(ring, y0, y1, slate, SHOP, { room: 4, floor: 5, top, open: true, soft: true }); };
  glass(39.4, 43.2, 0.4, 20.4, -0.7, 2.52); glass(40.2, 43.4, 5, 19, 3.5, 5.4);
  for (const [r, y, h] of [[42.6, 9.6, 0.5], [44.2, 20.6, 0.9], [43.2, 25, 0.5], [34.6, 29.6, 0.4], [18.4, 32.6, 0.4]]) m.prism(round(r, r, n), y, y + h, white, NEON);
  for (let k = 0; k < 9; k++) { const a = 0.5 + k * 0.268; m.beam([47 * Math.cos(a), 0.1, 47 * Math.sin(a)], [41 * Math.cos(a), 28, 41 * Math.sin(a)], 0.9, 1.3, white, FLOOD); m.beam([41 * Math.cos(a), 28, 41 * Math.sin(a)], [12 * Math.cos(a), 35.5, 12 * Math.sin(a)], 0.7, 0.9, white); }
  m.box(0, 9.8, 43.4, 27, 13.8, 1.2, dark); m.at(45 * Math.cos(0.2), 0, 45 * Math.sin(0.2), Math.PI / 2 - 0.2, () => { m.box(0, 8.8, 0, 25, 13, 1.2, dark); for (const q of [-1, 1]) m.box(q * 12.8, 8.4, 0.7, 0.4, 13.8, 0.4, white, NEON); }); // one for the street, one for whoever is driving up to it
  for (const s of [-1, 1]) m.box(s * 13.8, 9.4, 44.1, 0.4, 14.6, 0.4, white, NEON);
  for (let k = 0; k < 4; k++) m.box(0, 0.1 + k * 0.3, 48 - k * 1.3, 30 - k * 2, 0.32, 1.4, 0xe6dfdc);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { m.palm(s * (20 + k * 7), 0.1, 47 - k * 5, 8, k); m.post(s * (17 + k * 8), 0.1, 50 - k * 4, 0.12, 12, steel, PLAIN, 5); if (near) m.quad([s * (17 + k * 8), 8.4, 50 - k * 4], [s * (17 + k * 8) + 1.8, 8.2, 50 - k * 4], [s * (17 + k * 8) + 1.8, 11.4, 50 - k * 4], [s * (17 + k * 8), 11.8, 50 - k * 4], [coral, teal, 0xffc45a][k]); }
  return { signs: [[45.75 * Math.cos(0.2), 15.3, 45.75 * Math.sin(0.2), Math.PI / 2 - 0.2, 24, 12, 'board'], [0, 16.7, 44.1, 0, 26, 13, 'board'], [0, 25.6, 44, 0, 20, 3.8, 'logo']] };
}
/** The old customs house: a cream tower with a crown copied from Seville. Lit gold and pink. */
function beacon(m, near) {
  m.pave(rect(54, 48), 0.13, 0xe2d4c8); m.prism(rect(42, 32, 0, 1, 0, -3), 0.1, 13.6, cream, PUNCHED, { room: 3.6, floor: 4.5 }); m.slab(rect(44, 34, 0, 1, 0, -3), 13.4, 0.9, white); m.prism(rect(44.3, 34.3, 0, 1, 0, -3), 13.6, 13.9, warm, GLOW); m.cap(rect(42, 32, 0, 1, 0, -3), 14.32, 0xb46a4c);
  for (let k = -3; k <= 3; k++) { m.box(k * 4.6, 0.1, 13.2, 1, 9.6, 1, white); if (k < 3) { m.box(k * 4.6 + 2.3, 7.6, 13.1, 3.6, 2, 0.5, white); m.box(k * 4.6 + 2.3, 0.3, 13.05, 3.2, 7.4, 0.2, warm, GLOW); } }
  const tier = (w, y0, y1) => { m.prism(rect(w, w, 0, 1, 0, -4), y0, y1, cream, PUNCHED, { room: 2.7, floor: 3.7 }); for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(a * (w / 2), y0, -4 + b * (w / 2), 1.6, y1 - y0 + 1.6, 1.6, cream, FLOOD); m.slab(rect(w + 2, w + 2, 0, 1, 0, -4), y1, 0.9, white, FLOOD); m.prism(rect(w + 2.2, w + 2.2, 0, 1, 0, -4), y1 + 0.9, y1 + 1.2, warm, GLOW); };
  tier(17, 14, 54); tier(12.6, 55.2, 63); tier(8.6, 64.2, 70);
  for (const [w, y] of [[15.6, 55.2], [11.4, 64.2]]) for (const a of [-1, 1]) for (const b of [-1, 1]) { m.post(a * (w / 2 - 0.2), y, -4 + b * (w / 2 - 0.2), 0.6, 2.6, white, FLOOD, 6); m.lathe(a * (w / 2 - 0.2), -4 + b * (w / 2 - 0.2), [[0.8, y + 2.6], [0.1, y + 4.6]], 0xd98a4a, PLAIN, 6); }
  const N = near ? 16 : 8; m.lathe(0, -4, [[3.6, 71], [3.6, 76]], warm, GLOW, N); for (let k = 0; k < 8; k++) m.post(4 * Math.cos((k * TAU) / 8), 71, -4 + 4 * Math.sin((k * TAU) / 8), 0.4, 5.2, white, FLOOD, 5); m.lathe(0, -4, [[4.9, 76.1], [4.6, 77.6], [2.6, 80.6], [0.7, 82], [0.6, 85], [0.05, 91]], 0xd98a4a, FLOOD, N); m.prism(round(5, 5, N, 0, -4), 76, 76.5, white, NEON);
  if (near) { for (const s of [-1, 1]) { m.palm(s * 23, 0.1, 15, 9, s); m.palm(s * 23, 0.1, 6, 8, s + 1); m.box(s * 14, 0.12, 18, 12, 0.8, 2, 0xc9a99a); for (let k = -2; k <= 2; k++) m.ball(s * 14 + k * 2.4, 1.1, 18, 1.4, 0.8, 1.1, k & 1 ? green : 0xd8487f, PLAIN, 6, 3); m.post(s * 9, 14.3, 11.6, 0.09, 8, steel, PLAIN, 4); m.quad([s * 9, 19.4, 11.6], [s * 9 + 3, 19, 11.7], [s * 9 + 3, 21.2, 11.7], [s * 9, 21.8, 11.6], s > 0 ? coral : teal); } }
  return { signs: [] };
}
/** Market hall by the water: two storeys of arcades in ice cream colours round a stage. */
function market(m, near) {
  m.pave(rect(70, 44), 0.14, 0xe6cfc4, 3); const wing = (x, z, w, d, hue, k) => { m.prism(rect(w - 1, d - 1, 0, 1, x, z), 0.1, 4.8, slate, SHOP, { room: 3.6, floor: 4.7 }); m.slab(rect(w + 3, d + 3, 0, 1, x, z), 4.4, 0.4, white, PLAIN, true, true); m.prism(rect(w + 3.2, d + 3.2, 0, 1, x, z), 4.5, 4.75, white, NEON); m.prism(rect(w - 2, d - 2, 0, 1, x, z), 4.8, 9, hue, SHOP, { room: 3.6, floor: 4.2 }); m.slab(rect(w + 1, d + 1, 0, 1, x, z), 8.8, 0.35, hue); const R = rect(w + 1, d + 1, 0, 1, x, z); m.prism(R, 9.15, 12.4, [coral, teal, 0xf2b44a][k], RIBS, { top: rect(w * 0.42, 0.6, 0, 1, x, z), soft: false }); m.prism(rect(w + 1.2, d + 1.2, 0, 1, x, z), 9, 9.2, warm, GLOW); if (near) for (let q = 0; q < w / 4; q++) { m.post(x - w / 2 + 1 + q * 4, 0.1, z + d / 2 + 1.2, 0.13, 4.3, white, PLAIN, 5); m.lathe(x - w / 2 + 3 + q * 4, z + d / 2 + 4.6, [[1.7, 2.4], [0.1, 3.2]], [coral, 0xffd05a, teal, white][q % 4], PLAIN, 8); m.post(x - w / 2 + 3 + q * 4, 0.1, z + d / 2 + 4.6, 0.05, 2.4, white, PLAIN, 4); m.post(x - w / 2 + 3 + q * 4, 0.8, z + d / 2 + 4.6, 0.6, 0.08, white, PLAIN, 7); } };
  wing(-22, 0, 20, 26, 0xf7b8b0, 0); wing(22, 0, 20, 26, 0xa8ded6, 1); wing(0, -12, 24, 12, 0xfbe2a8, 2);
  for (const s of [-1, 1]) for (let k = 0; k < 12; k++) { const t = k / 11, x = s * (12 - t * 12), y = 8.4 - Math.sin(t * Math.PI) * 1.8, z = 12 - t * 16; m.ball(x, y, z, 0.17, 0.17, 0.17, [warm, 0xff6ab0, aqua][k % 3], GLOW, 5, 3); } m.post(0, 0.1, 5, 0.2, 14, steel); m.lathe(0, 5, [[5, 5.6], [0.3, 9.6]], coral, FLOOD, 10);
  return { signs: [[0, 14.6, 1, 0, 19, 3.6, 'logo'], [-22, 7, 16.4, 0, 8, 3, 'shop'], [22, 7, 16.4, 0, 8, 3, 'shop']] };
}
/** The pier and legs of the observation wheel. The turning part is drawn by the kit. */
function wheel(m, near) {
  m.box(0, -3.4, 0, 66, 3.6, 24, 0x6a5f78); m.pave(rect(66, 24), 0.24, 0xdcc6c2); for (const s of [-1, 1]) { m.box(0, -0.2, s * 12.1, 66, 0.4, 0.3, 0xff4a9a, GLOW); if (near) { for (let j = -9; j <= 9; j++) m.box(j * 3.5, 0.2, s * 11.4, 0.1, 1.1, 0.1, white); m.box(0, 1.25, s * 11.4, 64, 0.1, 0.14, white); } for (const q of [-1, 1]) m.beam([q * 14, 0.2, s * 6.4], [q * 0.8, 31.2, s * 3.4], 1.5, 1.2, white, FLOOD); m.box(0, 30, s * 3.6, 4, 3, 1.4, white, FLOOD); m.block(s * 23, 0.2, 0, 13, 4, 9, 0xf7b8b0, SHOP, 3.2, 4, 0xd8487f); m.prism(rect(14, 10, 0, 1, s * 23, 0), 4.2, 4.5, white, NEON); }
  return { signs: [[-23, 5.6, 4.9, 0, 9, 1.8, 'logo']] };
}
/** The turning part, round its own middle, and one cabin. */
export function rim(m) { for (const s of [-1, 1]) { for (const [r, hue] of [[27, 0xff3f9e], [24, 0x4fe6ff], [5, 0xffc05a]]) for (let k = 0; k < 40; k++) { const a = (k * TAU) / 40, b = ((k + 1) * TAU) / 40; m.beam([r * Math.cos(a), r * Math.sin(a), s * 1.9], [r * Math.cos(b), r * Math.sin(b), s * 1.9], 0.3, 0.3, hue, GLOW); } for (let k = 0; k < 20; k++) { const a = (k * TAU) / 20; m.beam([2 * Math.cos(a), 2 * Math.sin(a), s * 1.5], [26.8 * Math.cos(a), 26.8 * Math.sin(a), s * 1.9], 0.16, 0.16, k % 2 ? 0xff7ab8 : 0x9fe8ff, GLOW); } } m.rod([0, 0, -3.8], [0, 0, 3.8], 1.7, white, PLAIN, 12); }
export function cabin(m) { m.prism(rect(2.4, 2.8, 0.7, 2), -2.2, -0.5, slate, SHOP, { room: 2.4, floor: 1.7 }); m.slab(rect(2.6, 3, 0.7, 2), -2.5, 0.3, 0xff5a9e, GLOW); m.slab(rect(2.6, 3, 0.7, 2), -0.5, 0.3, white); }

/** Two concert halls like folded paper, a glass fold between them. */
function halls(m, near) {
  m.pave(rect(84, 62), 0.14, 0xe2d6d6); for (const [x, s] of [[-20, 1], [20, -1]]) {
    const A = [[x + 15, -20], [x + 17, 12], [x - 17, 14], [x - 15, -20]], B = [[x + 11 * 1 + s * 3, -15], [x + 13, 7], [x - 12, 9], [x - 12 + s * 3, -15]]; m.prism(A, 0.1, 15, 0xe9ded2, PLAIN); m.prism(A, 15, 30 + s * 3, 0xe9ded2, FLOOD, { top: B }); m.cap(B, 30 + s * 3, 0xc9bfb6);
    for (let k = 0; k < 5; k++) { const w = 26 - k * 4.4; m.box(x, 2 + k * 3.2, 14.2 - k * 0.5, w, 2.2, 1, slate); m.box(x, 2.2 + k * 3.2, 14.8 - k * 0.5, w - 0.6, 1.8, 0.1, k % 2 ? cool : warm, GLOW); } m.quad([x - 15, 1, 14.7], [x + 15, 1, 14.6], [x + 6, 19, 13], [x - 6, 19, 13], 0x8aa6b8, [0, 384.003, 8, 387.99]);
    m.beam([x + 17, 15, 12], [x + 13, 30 + s * 3, 7], 0.5, 0.5, white, NEON); m.beam([x - 17, 15, 14], [x - 12, 30 + s * 3, 9], 0.5, 0.5, white, NEON);
  }
  m.prism(rect(8, 22, 0, 1, 0, 2), 0.1, 19, slate, SHOP, { room: 3.4, floor: 4.7 }); m.slab(rect(12, 28, 0, 1, 0, 3), 19, 0.8, white); m.prism(rect(12.2, 28.2, 0, 1, 0, 3), 19.2, 19.5, white, NEON); m.box(0, 0.1, -16, 9, 34, 9, 0xe9ded2, FLOOD);
  if (near) for (let k = 0; k < 7; k++) { m.palm(-36 + k * 12, 0.1, 25, 8 + (k % 2), k); m.box(-30 + k * 10, 0.12, 20, 5, 0.6, 1.4, 0xc9a99a); m.ball(-30 + k * 10, 0.9, 20, 2.2, 0.6, 0.8, k & 1 ? green : coral, PLAIN, 6, 3); }
  return { signs: [[0, 24, -11.3, 0, 8.6, 1.7, 'logo'], [-20, 26, 11.2, 0, 14, 3, 'logo']] };
}
/** The museum on stilts with gardens hanging from its roof, and the dome of the planetarium. */
function museum(m, near) {
  m.pave(rect(66, 46), 0.14, 0xdccfc6); m.box(-8, 0.1, -3, 34, 2.4, 26, 0xcdbfae); m.prism(rect(28, 18, 0, 1, -9, -4), 2.5, 7.4, slate, SHOP, { room: 4.5, floor: 4.9 }); m.block(-7, 7.4, -5, 34, 5, 20, 0xd9cbb8, PUNCHED, 5, 5, 0xb9ab98); m.slab(rect(48, 38, 0, 1, -8, -1), 14.6, 1, 0xe2d5c4, PLAIN, true, true); m.prism(rect(48.3, 38.3, 0, 1, -8, -1), 14.9, 15.2, warm, GLOW);
  for (let i = -2; i <= 2; i++) for (const z of [-17, 15]) m.post(-8 + i * 10.6, 0.1, z, 0.32, 14.6, 0xd2c4b2, PLAIN, 6); const r = rng(9); for (let k = 0; k < (near ? 20 : 8); k++) { const x = -29 + r() * 42, z = 8 + r() * 8, l = 4 + r() * 5; m.lathe(x, z, [[0.2, 14.6 - l], [1, 14.6 - l * 0.7], [0.9, 14.5]], [green, 0x4f9a5c, 0x7fb860][k % 3], PLAIN, 6); if (k % 3 === 0) m.ball(x, 14.6 - l * 0.75, z, 1.1, 0.5, 1.1, coral, PLAIN, 6, 3); }
  m.ball(23, 11, -2, 10.6, 10.6, 10.6, 0xdfe8ee, FLOOD, near ? 20 : 12, near ? 12 : 8); for (const y of [6, 11, 16]) { const q = Math.sqrt(10.8 ** 2 - (y - 11) ** 2); m.prism(round(q, q, near ? 20 : 12, 23, -2), y, y + 0.3, white, NEON); } m.box(23, 0.1, -2, 20, 3.4, 18, 0xcdbfae);
  return { signs: [[-16, 10, 5.3, 0, 13, 2.6, 'logo']] };
}
/** Bandshell and lawn of the waterfront park. */
function shell(m, near) {
  m.pave(round(20, 16, 20), 0.12, 0xe0d0c8); m.cap(round(30, 22, 20, 0, 20), 0.09, 0x4f8f56); for (let k = 0; k < 5; k++) { const R = 15 - k * 2.4, z = -4 - k * 1.5, S = near ? 14 : 8; for (let j = 0; j < S; j++) { const a = (j / S) * Math.PI, b = ((j + 1) / S) * Math.PI; m.quad([R * Math.cos(a), 0.4 + R * 0.86 * Math.sin(a), z], [R * Math.cos(b), 0.4 + R * 0.86 * Math.sin(b), z], [R * Math.cos(b), 0.4 + R * 0.86 * Math.sin(b), z - 1.6], [R * Math.cos(a), 0.4 + R * 0.86 * Math.sin(a), z - 1.6], white, FLOOD); const q = R - 2.4; m.quad([q * Math.cos(b), 0.4 + q * 0.86 * Math.sin(b), z - 1.5], [q * Math.cos(a), 0.4 + q * 0.86 * Math.sin(a), z - 1.5], [R * Math.cos(a), 0.4 + R * 0.86 * Math.sin(a), z - 1.5], [R * Math.cos(b), 0.4 + R * 0.86 * Math.sin(b), z - 1.5], [0xff8ac0, 0xffb07a, 0xffd88a, 0x9fe8d8, 0x8ac4ff][k], FLOOD); m.beam([R * Math.cos(a), 0.4 + R * 0.86 * Math.sin(a), z + 0.1], [R * Math.cos(b), 0.4 + R * 0.86 * Math.sin(b), z + 0.1], 0.22, 0.22, white, NEON); } } m.box(0, 0.1, 0, 20, 1.2, 9, 0xb98a68);
  for (let j = 0; j < 5; j++) for (let k = -4; k <= 4; k++) if (near || k % 2 === 0) m.box(k * (2.6 + j * 0.3), 0.2, 12 + j * 3.4 - Math.abs(k) * 0.4, 1.9, 0.5, 0.7, j % 2 ? 0xe9e2da : 0xd9b8a4);
  return {};
}
/** A round fountain that is lit from below. */
function fountain(m, near) { m.pave(round(15, 15, 22), 0.13, 0xe6d6cc); m.lathe(0, 0, [[9.4, 0.1], [9.4, 1], [8.7, 1], [8.7, 0.6]], white, PLAIN, 22); m.cap(round(8.7, 8.7, 22), 0.66, water, GLOW); const n = near ? 12 : 6; for (let k = 0; k < n; k++) { const a = (k * TAU) / n; m.lathe(6.2 * Math.cos(a), 6.2 * Math.sin(a), [[0.34, 0.7], [0.12, 4.6], [0.4, 5]], 0xd8fbff, GLOW, 5); } m.lathe(0, 0, [[0.9, 0.7], [0.3, 9.6], [1.2, 10.4], [0.2, 11]], 0xe8fdff, GLOW, 7); for (let k = 0; k < 8; k++) { const a = (k * TAU) / 8 + 0.39; m.box(12.4 * Math.cos(a), 0.13, 12.4 * Math.sin(a), 1.6, 0.5, 1.6, 0xc9a99a); m.ball(12.4 * Math.cos(a), 1, 12.4 * Math.sin(a), 1, 0.6, 1, k % 2 ? coral : green, PLAIN, 6, 3); } return {}; }

const BOAT = (m, x, z, l, turn, hue, tall) => m.at(x, -3.05, z, turn, () => { const w = l * 0.27, deck = 1.5; const hull = (y, k) => [[w * 0.5 * k, -l * 0.5], [w * 0.52 * k, l * 0.12], [w * 0.3 * k, l * 0.36], [0, l * 0.52], [-w * 0.3 * k, l * 0.36], [-w * 0.52 * k, l * 0.12], [-w * 0.5 * k, -l * 0.5]]; m.prism(hull(0, 0.8), -0.3, deck, hue, PLAIN, { top: hull(1, 1), soft: false }); m.cap(hull(1, 1), deck, 0xe6d8c4); m.box(0, deck, -l * 0.06, w * 0.7, 1.2, l * 0.42, white); m.box(0, deck + 0.35, -l * 0.04, w * 0.72, 0.55, l * 0.43, 0x1c2c40); if (tall) { m.box(0, deck + 1.2, -l * 0.1, w * 0.55, 0.9, l * 0.24, white); m.post(0, deck + 2, -l * 0.12, 0.05, 2, steel, PLAIN, 4); m.box(0, deck + 0.02, -l * 0.42, w * 0.6, 0.06, 0.5, cool, GLOW); } });
/** Floating docks with a dozen boats, on the water (origin at street level, like everything else). */
function docks(m, near) {
  const r = rng(77); m.box(0, -2.5, 20, 62, 0.5, 3, 0xb98a68); for (let k = 0; k < 6; k++) { const x = -28 + k * 11.2; m.box(x, -2.5, 6, 1.5, 0.45, 26, 0xc79a74); m.post(x, -4, -7, 0.18, 4, white, PLAIN, 5); m.post(x, -0.1, -7, 0.2, 0.25, cool, GLOW, 5); if (near) for (const z of [-2, 6, 13]) { m.box(x, -2.05, z, 0.3, 1, 0.3, white); m.box(x, -1.05, z, 0.32, 0.12, 0.32, warm, GLOW); }
    for (const s of [-1, 1]) if (r() < 0.86 && x + s * 4 < 32) BOAT(m, x + s * 2.9, 3 + r() * 4, 11 + r() * 5, s > 0 ? Math.PI : 0, [white, white, 0x1f3f66, 0xf6e6e0, teal][Math.floor(r() * 5)], r() < 0.7); }
  return {};
}
/** The people mover: 26 m of track and the station it stops at. Height is the top of the beam. */
export const TRACK = 13;
export function track(m, near) { m.box(0, TRACK - 1.3, 0, 4.4, 1.3, 26.1, 0xc4bcc4, PLAIN, true); for (const s of [-1, 1]) { m.box(s * 2.1, TRACK, 0, 0.3, 0.7, 26.1, 0xe4dcdc); m.box(s * 2.3, TRACK - 0.5, 0, 0.12, 0.18, 26.1, 0x4fe6ff, GLOW); if (near) for (let k = -1; k <= 1; k++) m.box(s * 2.26, TRACK - 1.2, k * 8.6, 0.1, 1.8, 0.24, 0xa59da8); } return {}; }
export function column(m) { m.prism(rect(1.5, 1.5, 0.4, 2), -0.6, TRACK - 3.4, 0xc4bcc4, PLAIN); m.prism(rect(1.5, 1.5, 0.4, 2), TRACK - 3.4, TRACK - 1.3, 0xc4bcc4, PLAIN, { top: rect(4.2, 2.2, 0.4, 2) }); m.prism(rect(1.56, 1.56, 0.4, 2), 1.4, 1.7, 0xff5fa8, GLOW); return {}; }
function station(m, near) {
  for (const s of [-1, 1]) { m.box(s * 4.6, TRACK - 1.3, 0, 4.4, 1.5, 38, 0xd6ced2, PLAIN, true); m.prism(rect(0.3, 36, 0, 1, s * 6.6, 0), TRACK + 0.2, TRACK + 3.4, slate, SHOP, { room: 4, floor: 3.2 }); m.box(s * 6.84, TRACK - 1, 0, 0.14, 0.4, 38, 0xff5fa8, GLOW); for (let k = -2; k <= 2; k++) m.post(s * 5.4, 0, k * 8.4, 0.5, TRACK - 1.3, 0xc4bcc4, PLAIN, 6); }
  for (const s of [-1, 1]) m.quad(...(s > 0 ? [[8.4, TRACK + 4.6, 20], [8.4, TRACK + 4.6, -20], [0, TRACK + 6.6, -20], [0, TRACK + 6.6, 20]] : [[-8.4, TRACK + 4.6, -20], [-8.4, TRACK + 4.6, 20], [0, TRACK + 6.6, 20], [0, TRACK + 6.6, -20]]), white); m.box(0, TRACK + 4.3, 0, 16.6, 0.3, 40, 0xf0e8e8, PLAIN, true); m.prism(rect(17, 40.4), TRACK + 4.35, TRACK + 4.6, 0x4fe6ff, GLOW); m.cap(rect(5, 34), TRACK + 4.28, cool, GLOW, false);
  return { signs: [[7.1, TRACK + 1.8, 13, Math.PI / 2, 9, 1.8, 'logo'], [-7.1, TRACK + 1.8, 13, -Math.PI / 2, 9, 1.8, 'logo'], [0, TRACK + 5.8, 20.2, 0, 7, 1.6, 'logo'], [0, TRACK + 5.8, -20.2, Math.PI, 7, 1.6, 'logo']] };
}
/** One car of the train, nose along z. */
export function car(m) { const R = rect(2.7, 11.6, 0.8, 3), B = rect(2.5, 11.2, 0.8, 3); m.prism(B, 0.35, 1.2, 0x5a5f78, PLAIN); m.prism(R, 1.2, 2, 0xf4f0ee, PLAIN); m.prism(grow(R, 0.03), 1.45, 1.7, 0xff4f9e, GLOW); m.prism(R, 2, 3.4, slate, SHOP, { room: 1.9, floor: 1.4, soft: true }); m.prism(R, 3.4, 4, 0xf4f0ee, PLAIN, { top: rect(2, 10.8, 0.7, 3) }); m.cap(rect(2, 10.8, 0.7, 3), 4, 0xd8d4d8); m.box(0, 4, 0, 1.4, 0.3, 6, 0xaab0ba); for (const s of [-1, 1]) for (const q of [-1, 1]) m.box(s * 0.8, 1.5, q * 5.82, 0.4, 0.2, 0.08, q > 0 ? white : 0xff3030, GLOW); }

/** The ballpark: a bowl of seats, a green field and six masts of floodlights. */
function ballpark(m, near) {
  const N = near ? 30 : 18, sx = 1, sz = 0.9, bowl = (r, y) => round(r * sx, r * sz, N); m.pave(round(104, 96, 26), 0.12, 0x8d8a96); m.cap(bowl(60), 0.3, 0x3f9a4c); m.cap(round(26, 24, 16, 0, -28), 0.36, 0xc98a58); m.cap(round(17, 16, 14, 0, -26), 0.42, 0x4fae58);
  for (const [r0, y0, r1, y1, hue] of [[60, 1.6, 74, 9, 0x2f7fc0], [75, 13, 88, 24, 0xe86a8a]]) { const a = bowl(r0), b = bowl(r1); for (let k = 0; k < N; k++) { const q = (k + 1) % N; m.quad([a[q][0], y0, a[q][1]], [a[k][0], y0, a[k][1]], [b[k][0], y1, b[k][1]], [b[q][0], y1, b[q][1]], k % 5 ? hue : white); } m.prism(b, y1 - (y1 > 20 ? 12 : 9), y1 + 1.4, white, FLOOD); }
  m.prism(bowl(88.6), 0.2, 12, slate, SHOP, { room: 6, floor: 5.9, soft: true }); m.prism(bowl(89.2), 12, 12.8, white, NEON); m.prism(bowl(89), 25.2, 25.8, white, NEON); const c = bowl(90), e = bowl(76); for (let k = 0; k < N; k++) { const q = (k + 1) % N; m.quad([c[k][0], 25.4, c[k][1]], [e[k][0], 30, e[k][1]], [e[q][0], 30, e[q][1]], [c[q][0], 25.4, c[q][1]], 0xe6e2e6); m.quad([c[q][0], 25.3, c[q][1]], [e[q][0], 29.9, e[q][1]], [e[k][0], 29.9, e[k][1]], [c[k][0], 25.3, c[k][1]], 0xb8b0bc); }
  for (let k = 0; k < 6; k++) { const a = 0.52 + (k * TAU) / 6, x = 94 * Math.cos(a), z = 86 * Math.sin(a), t = Math.atan2(-x, -z); m.at(x, 0, z, t, () => { for (const s of [-1, 1]) m.beam([s * 2.4, 0, 0], [s * 1.2, 46, 0], 0.7, 0.7, 0xc8ccd4); for (let j = 1; j < 8; j++) m.beam([-2.3 + j * 0.13, j * 5.6, 0], [2.3 - j * 0.13, j * 5.6 + 3, 0], 0.22, 0.22, 0xc8ccd4); m.box(0, 44, 0.4, 13, 8.6, 0.8, 0x5a6172); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) m.box(-5.2 + i * 2.08, 44.7 + j * 2, 0.9, 1.5, 1.3, 0.2, 0xfffbe8, GLOW); m.ball(0, 53.4, 0, 0.5, 0.5, 0.5, 0xff2a2a, BEACON); }); }
  m.box(0, 12, 70, 44, 17, 2, dark); for (const s of [-1, 1]) m.beam([s * 16, 0, 72], [s * 16, 12, 71], 1.4, 1.4, steel);
  return { signs: [[0, 20.6, 68.9, Math.PI, 40, 15, 'board'], [0, 20.6, 71.2, 0, 40, 15, 'board'], [0, 32.4, 71.4, 0, 30, 5.6, 'logo'], [90.6, 18, 0, Math.PI / 2, 34, 6.4, 'logo'], [-90.6, 18, 0, -Math.PI / 2, 34, 6.4, 'logo']] };
}

// ---------------------------------------------------------------- the port

/** Containers stacked in a block, 12 m long. n: which arrangement. */
const stacks = (seed) => (m, near) => {
  const r = rng(seed); m.cap(rect(27, 27), 0.1, 0x4a4754);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 9; j++) {
    const h = Math.floor(r() * 3) + (i + j) % 2 + 1, x = -6.4 + i * 12.8, z = -11 + j * 2.75;
    for (let k = 0; k < h; k++) {
      const hue = BOXES[Math.floor(r() * BOXES.length)], y = 0.1 + k * 2.62; if (!near) { if (j % 2 === 0) m.box(x, y, z + 1.3, 12.1, 2.62, 5.3, hue); continue; } // from afar two rows read as one
      m.box(x, y, z, 12.1, 2.58, 2.42, hue); m.quad([x - 5.9, y + 0.2, z + 1.23], [x + 5.9, y + 0.2, z + 1.23], [x + 5.9, y + 2.4, z + 1.23], [x - 5.9, y + 2.4, z + 1.23], hue, RIBS); m.quad([x + 5.9, y + 0.2, z - 1.23], [x - 5.9, y + 0.2, z - 1.23], [x - 5.9, y + 2.4, z - 1.23], [x + 5.9, y + 2.4, z - 1.23], hue, RIBS); m.quad([x + 6.07, y + 0.7, z + 0.9], [x + 6.07, y + 0.7, z + 0.2], [x + 6.07, y + 1.6, z + 0.2], [x + 6.07, y + 1.6, z + 0.9], white);
    }
  }
  return {};
};
/** Ship to shore crane. The boom reaches out along +x; Blender has a finer one for close up. */
function crane(m) {
  const o = 0xf87a44; for (const z of [-7, 7]) { for (const s of [-1, 1]) { m.box(13 * s, 2.6, z, 7, 2.8, 4.4, slate); m.beam([13 * s, 4, z], [3 * s, 40, z * 0.72], 2, 2, o); } m.box(0, 38.6, z * 0.72, 88, 1.9, 1.2, o, PLAIN, true); m.beam([0, 42, z * 0.72], [0, 71, z * 0.72], 1.3, 1.3, o); for (const s of [-1, 1]) { m.beam([24 * s, 41, z * 0.72], [0, 71, z * 0.72], 0.34, 0.34, dark); m.beam([41 * s, 41, z * 0.72], [0, 71, z * 0.72], 0.34, 0.34, dark); } m.box(0, 38.2, z * 0.72, 86, 0.3, 0.5, warm, GLOW); m.ball(0, 72, z * 0.72, 0.8, 0.8, 0.8, 0xff2a2a, BEACON); }
  m.box(0, 12, 0, 26, 2, 16, o); m.block(-29, 41, 0, 16, 7, 12, cream, OFFICE, 3, 3.4); m.box(27, 21, 0, 12, 4, 3.4, teal); for (const x of [23, 31]) m.post(x, 25, 0, 0.14, 13, dark, PLAIN, 4); m.box(0, -2, 0, 40, 2.4, 40, 0x8d8894); return {};
}
/** A cruise ship 280 m long, bow towards +x. Origin at street height above the waterline. */
function liner(m, near) {
  const L = 280, W = 36, wl = -3.4, hull = (y, k, back, bow) => { const n = 10, out = []; for (let i = 0; i <= n; i++) { const t = i / n, x = -L / 2 + back + t * (L - back + bow), w = (W / 2) * k * (t > 0.7 ? Math.sqrt(Math.max(0, 1 - ((t - 0.7) / 0.302) ** 2)) : 1); out.push([x, w]); } for (let i = n; i >= 0; i--) out.push([out[i][0], -out[i][1]]); return out.reverse().map(([x, z]) => [x, z]); };
  const A = hull(0, 0.86, 8, -14), B = hull(0, 1, 0, 0); m.prism(B.length === A.length ? A : B, wl, 9, white, PLAIN, { top: B, soft: true }); m.prism(grow(B, 0.12), 6.2, 7.4, 0x1f7fc0, PLAIN); m.prism(grow(A, 0.2), wl, wl + 1.2, 0xd8303f, PLAIN); m.cap(B, 9, 0xd8b48c);
  const D = near ? 9 : 9; for (let j = 0; j < D; j++) { const x0 = -L / 2 + 8 + Math.max(0, j - 5) * 6, x1 = L / 2 - 52 - j * 4.6, y = 9 + j * 3.1, R = rect(x1 - x0, W - 1.5, 3, 1, (x0 + x1) / 2, 0); m.prism(R, y, y + 3.1, white, j === 0 ? OFFICE : HOME, { room: 3.2, floor: 3.1, soft: false }); if (near || j % 2 === 0) m.prism(grow(R, 0.5), y + 2.8, y + 3.15, white); if (j === D - 1) { m.cap(R, y + 3.12, 0xcfe0e2); } }
  const top = 9 + D * 3.1; for (const s of [-1, 1]) { for (let i = 0; i < 11; i++) { m.box(-92 + i * 14.4, 11.4, s * 18.6, 10.4, 2.6, 2.6, 0xff7a2f); m.box(-92 + i * 14.4, 13.6, s * 18.7, 9.4, 0.9, 2.2, white); } m.box(-18, 9.1, s * 18.05, 210, 0.35, 0.2, 0x4fe6ff, GLOW); m.box(-22, top + 0.4, s * 17.6, 178, 0.35, 0.2, warm, GLOW); }
  m.block(58, top - 6, 0, 16, 7, W + 5, white, OFFICE, 3, 3.5, white); m.box(-10, top + 0.1, 0, 34, 0.3, 13, water, GLOW); for (const x of [-34, 14]) { m.box(x, top, 0, 10, 3.2, 26, white); } m.lathe(34, 0, [[8, top], [8, top + 5], [9.5, top + 6], [0.2, top + 9]], cool, OFFICE === 0 ? PLAIN : PLAIN, near ? 16 : 9);
  m.at(-78, top, 0, 0, () => { m.quad([-9, 0, 5], [8, 0, 5], [2, 17, 3.6], [-12, 17, 3.6], 0xe8325a, FLOOD); m.quad([8, 0, -5], [-9, 0, -5], [-12, 17, -3.6], [2, 17, -3.6], 0xe8325a, FLOOD); m.quad([8, 0, 5], [8, 0, -5], [2, 17, -3.6], [2, 17, 3.6], 0xe8325a, FLOOD); m.quad([-9, 0, -5], [-9, 0, 5], [-12, 17, 3.6], [-12, 17, -3.6], 0x1c2c48); m.quad([-12, 17, 3.6], [2, 17, 3.6], [2, 17, -3.6], [-12, 17, -3.6], 0x1c2c48); });
  const S = near ? 26 : 12; for (let k = 0; k < S; k++) { const p = (t) => [-52 - t * 8 + 6 * Math.cos(t * 12), top + 13 - t * 12, 8 * Math.sin(t * 12)]; m.beam(p(k / S), p((k + 1) / S), 1.4, 0.9, k % 2 ? 0xffd23a : 0x35c4d8); } // the water slide
  m.post(66, top + 2, 0, 0.4, 13, white); m.ball(66, top + 15.4, 0, 0.6, 0.6, 0.6, 0xff2a2a, BEACON); for (let k = 0; k < (near ? 24 : 10); k++) { const t = k / (near ? 23 : 9); m.ball(66 - t * 134, top + 15 - Math.sin(t * Math.PI) * 6 + t * 3, 0, 0.35, 0.35, 0.35, warm, GLOW, 4, 3); }
  return { signs: [[-20, 4, 18.9, 0, 44, 8, 'logo'], [-20, 4, -18.9, Math.PI, 44, 8, 'logo']] };
}
/** A container ship tied up under the cranes. */
function freighter(m, near) {
  const L = 210, W = 30, H = (k, y) => [[L / 2 - 26, -W / 2 * k], [L / 2 + (y ? 6 : -6), 0], [L / 2 - 26, W / 2 * k], [-L / 2, W / 2 * k], [-L / 2, -W / 2 * k]], A = H(0.86, 0), B = H(1, 1); m.prism(A, -3.4, 7, 0x1c3a5e, PLAIN, { top: B, soft: false }); m.prism(grow(A, 0.3), -3.4, -2, 0xc23a3a); m.cap(B, 7, 0x7a5148); const r = rng(5);
  for (let i = 0; i < 11; i++) for (let j = 0; j < 4; j++) { const h = 2 + Math.floor(r() * 3); for (let k = 0; k < h; k++) m.box(-52 + i * 13, 7.2 + k * 2.62, -9.6 + j * 6.4, 12.2, 2.56, 6.1, BOXES[Math.floor(r() * 8)], PLAIN); }
  m.block(-78, 7, 0, 14, 24, 25, white, HOME, 3, 3); m.box(-77, 31, 0, 12, 4, 33, white); m.box(-76.6, 32, 0, 12, 1.8, 33.2, 0x1c2c40); m.box(-92, 7, 0, 7, 17, 9, 0xf2a530); m.box(-92, 20, 0, 7.2, 2, 9.2, dark); m.post(-78, 35, 0, 0.4, 9, steel); m.ball(-78, 44.4, 0, 0.6, 0.6, 0.6, 0xff2a2a, BEACON); for (const s of [-1, 1]) m.box(-6, 6.2, s * 15.1, 160, 0.3, 0.2, warm, GLOW);
  return { signs: [[0, 1.8, 15.2, 0, 60, 7, 'logo'], [0, 1.8, -15.2, Math.PI, 60, 7, 'logo']] };
}
/** Fuel tanks behind a low wall. */
function tanks(m, near) { m.cap(rect(58, 40), 0.1, 0x6a6672); for (const [w, d, x, z] of [[58, 0.6, 0, 20], [58, 0.6, 0, -20], [0.6, 40, 29, 0], [0.6, 40, -29, 0]]) m.box(x, 0.1, z, w, 1.6, d, 0xb9aeb4); [[-16, 0, 11, 13, white], [9, -7, 8.4, 11, 0xf3c9b4], [12, 11, 6.4, 9, 0xb9dcd8]].forEach(([x, z, r, h, hue]) => { const N = near ? 20 : 11; m.lathe(x, z, [[r, 0.1], [r, h], [r * 0.5, h + 1.4], [0.1, h + 1.8]], hue, PLAIN, N); m.prism(round(r + 0.1, r + 0.1, N, x, z), h * 0.62, h * 0.76, coral); m.prism(round(r + 0.4, r + 0.4, N, x, z), h, h + 0.3, warm, GLOW); if (near) for (let k = 0; k < 14; k++) { const a = k * 0.13; m.box(x + (r + 0.5) * Math.cos(a), (k * h) / 14, z + (r + 0.5) * Math.sin(a), 1, 0.12, 1.2, steel); } }); m.beam([-16, 2, 0], [12, 2, 11], 0.5, 0.5, 0xd8b44a); m.beam([-5, 1.2, 0], [9, 1.2, -7], 0.5, 0.5, 0xd8b44a); return {}; }
/** Terminal for the cruise passengers: white waves of roof over glass. */
function terminal(m, near) {
  m.pave(rect(92, 40), 0.13, paving); m.prism(rect(82, 22, 0, 1, 0, -4), 0.1, 10, slate, SHOP, { room: 5, floor: 5 }); const S = near ? 24 : 12; for (let k = 0; k < S; k++) { const x0 = -44 + (k * 88) / S, x1 = x0 + 88 / S, y = (x) => 12.5 + 2.6 * Math.sin(x * 0.142); m.quad([x0, y(x0), 11], [x1, y(x1), 11], [x1, y(x1) + 2, -17], [x0, y(x0) + 2, -17], white); m.quad([x1, y(x1) - 0.7, 11], [x0, y(x0) - 0.7, 11], [x0, y(x0) + 1.3, -17], [x1, y(x1) + 1.3, -17], 0xd8d0d6); m.quad([x0, y(x0) - 0.7, 11], [x1, y(x1) - 0.7, 11], [x1, y(x1), 11], [x0, y(x0), 11], white, NEON); } for (let k = -4; k <= 4; k++) { m.beam([k * 10, 0.1, 9], [k * 10 + 2.4, 12, 9.6], 0.6, 0.6, white); if (near) m.palm(k * 10 + 5, 0.1, 15, 7.4, k); } m.box(0, 10, -4, 82, 2, 22, white);
  return { signs: [[0, 9, 9.4, 0, 30, 5.6, 'logo']] };
}
/** Dock shed. */
function shed(m, near) { const w = 60, d = 30; m.box(0, 0.1, 0, w, 11, d, white, RIBS); m.prism(rect(w + 1.4, d + 1.4), 11, 15, 0xc9ccd4, RIBS, { top: rect(w, 0.4), soft: false }); for (let k = -2; k <= 2; k++) { m.box(k * 11.4, 0.1, d / 2 + 0.1, 7, 6.6, 0.3, k % 2 ? 0x2f7fc0 : coral, RIBS); m.box(k * 11.4, 7.2, d / 2 + 0.5, 1.4, 0.24, 0.8, warm, GLOW); if (near) { m.box(k * 11.4 - 3.8, 0.1, d / 2 + 0.6, 0.3, 1.2, 0.3, 0xffd23a); m.box(k * 11.4 + 3.8, 0.1, d / 2 + 0.6, 0.3, 1.2, 0.3, 0xffd23a); } } return { signs: [[0, 9.3, d / 2 + 0.2, 0, 22, 4, 'logo']] }; }
/** High mast: thirty metres of pole with a crown of lamps. */
function mast(m) { m.post(0, 0, 0, 0.5, 30, 0xb0b6c2, PLAIN, 7, 0.24); m.lathe(0, 0, [[1.9, 29.4], [1.9, 30], [0.4, 30.8]], 0x7a8292, PLAIN, 8); for (let k = 0; k < 8; k++) m.box(1.9 * Math.cos(k * 0.785), 29.1, 1.9 * Math.sin(k * 0.785), 0.8, 0.4, 0.8, 0xffe2b0, GLOW); return {}; }

export const SIGHTS = { arena, beacon, market, wheel, halls, museum, shell, fountain, docks, track, column, station, ballpark, stack0: stacks(3), stack1: stacks(8), crane, liner, freighter, tanks, terminal, dock: shed, mast };
export { HOME, TINT, plant, roofing, sand };
