// Calle Ocho: hot-coloured shops wall to wall behind a wide pavement, coffee windows, a domino park, painted roosters,
// an old cinema, side streets full of houses, and wires and strings of bulbs over all of it.
import { hash, lerp } from '../util.js';
import { BLADES, CELLS, signsOf } from './west-atlas.js';
import { BOX, FLOOD, FLOOR, LAMP, MATTE, NEON, bytes, forge } from './west-forge.js';
import { CLOTH, HOT, PAINTS, PALE, ROOFS, TRIM, awning, boxCar, billboard, bungalow, bush, farHouse, flats, oldCar, person, pick, plainCar, plate, pole, royalPalm, tree, wire } from './west-common.js';

const FRONT = 4.7; // metres from the kerb to the shop fronts
const SPILL = [[158, 93, 56], [158, 56, 105], [56, 130, 158], [158, 124, 68]]; // light from the windows on the pavement
const arch = (x0, x1, y0, y1, n = 7) => { const r = (x1 - x0) / 2, k = Math.min(1, (y1 - y0 - 0.35) / r), P = []; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n); P.push([(x0 + x1) / 2 + Math.cos(a) * r, y0 + Math.sin(a) * r * k]); } P.push([x1, y1], [x0, y1]); return P; };

/**
 * One shop, front wall at z = 0 and the building behind it. Walls slot 1, trim slot 2, awning slot 3, sign slot 7.
 * o: w, two storeys, top (flat, step, curve, mission, tile), shop windows, arcade over the pavement, aw(ning)
 */
function shop(f, { w = 10, two = false, top = 'flat', shop: S = ['cakes', 'tables'], arcade = false, aw = 'stripe', depth = 13, hatch = false }) {
  const H = two ? 7.4 : 4.6, D = depth, back = arcade ? -2.5 : 0;
  f.as(FLOOD, 1, () => {
    if (arcade) { f.box(0, 3.5, -D / 2, w, H - 3.5, D, 0xffffff, 'fklr'); f.box(0, -0.4, (back - D) / 2, w, 3.9, D + back, 0xffffff, 'fklr'); } else f.box(0, -0.4, -D / 2, w, H + 0.4, D, 0xffffff, 'fklr');
  });
  f.box(0, H - 0.05, -D / 2, w, 0.05, D, 0x6c6468, 't');
  // parapet: the shape against the sky
  const P = { flat: [[-w / 2, H], [w / 2, H], [w / 2, H + 0.8], [-w / 2, H + 0.8]], step: [[-w / 2, H], [w / 2, H], [w / 2, H + 0.6], [w * 0.3, H + 0.6], [w * 0.3, H + 1.3], [w * 0.14, H + 1.3], [w * 0.14, H + 2.1], [-w * 0.14, H + 2.1], [-w * 0.14, H + 1.3], [-w * 0.3, H + 1.3], [-w * 0.3, H + 0.6], [-w / 2, H + 0.6]],
    mission: [[-w / 2, H], [w / 2, H], [w / 2, H + 0.5], [w * 0.34, H + 0.6], ...[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = (i / 6) * Math.PI; return [Math.cos(a) * w * 0.24, H + 0.8 + Math.sin(a) * 1.5]; }), [-w * 0.34, H + 0.6], [-w / 2, H + 0.5]],
    curve: [[-w / 2, H], [w / 2, H], ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [w / 2 - (w * i) / 8, H + 0.5 + Math.sin((i / 8) * Math.PI) * 1.2])] }[top];
  if (P) { f.as(FLOOD, 1, () => f.slab(P, -0.3, 0.06, 0xffffff, 0xf0f0f0, true)); f.as(MATTE, 2, () => { if (top === 'flat') f.box(0, H + 0.72, -0.1, w + 0.24, 0.18, 0.5, 0xffffff, 'flrtb'); f.box(0, H - 0.1, 0.05, w + 0.1, 0.2, 0.24, 0xffffff, 'flrtb'); }); }
  else { f.roof = 0; f.hip(0, H, -D / 2, w, 2.2, D, 0xc4552e, 0.9); f.as(MATTE, 2, () => f.box(0, H - 0.24, 0.06, w + 0.1, 0.24, 0.2, 0xffffff, 'flrtb')); }
  for (const k of [-1, 1]) f.box(k * w * 0.42, H + 0.02, -D * 0.94, 0.5, 0.7, 0.5, 0xd8d0c8);
  f.box(w * 0.2, H, -D * 0.55, 1.7, 1.1, 1.3, 0xa8adb0); f.box(-w * 0.26, H, -D * 0.4, 1.2, 0.8, 1.2, 0xb4b0aa); // machines on the roof
  // shop front
  const n = Math.max(1, Math.round((w - 2.4) / 4.4)), span = (w - 2.6) / n, z = back + 0.03;
  f.as(MATTE, 2, () => f.box(0, 0, z - 0.02, w - 0.3, 0.45, 0.12, 0xffffff, 'flrt'));
  for (let i = 0; i < n; i++) { const x = -w / 2 + 0.4 + span * (i + 0.5); f.as(BOX, 0, () => f.panel(x, 0.45, z + 0.05, span - 0.3, 2.35, S[i % S.length])); f.box(x, 2.8, z, span - 0.2, 0.12, 0.18, 0xe8e4de, 'fb'); for (const k of [-1, 1]) f.box(x + k * (span / 2 - 0.12), 0.4, z, 0.1, 2.5, 0.18, 0xe8e4de, 'flr'); }
  f.glass(w / 2 - 1.2, 0, z + 0.04, 1.2, 2.5, 'door'); f.as(MATTE, 2, () => f.box(w / 2 - 1.2, 2.5, z, 1.5, 0.16, 0.2, 0xffffff, 'flrb'));
  if (hatch) { f.as(MATTE, 2, () => f.box(-w / 2 + 2.2, 0.95, back + 0.35, 3.0, 0.1, 0.7, 0xffffff, 'flrtb')); }
  // sign band, upstairs, awning
  f.as(BOX, 7, () => f.panel(0, 3.32, 0.14, Math.min(w - 1, 6.6), Math.min(w - 1, 6.6) * 0.1875, [0, 0, 1, 1])); f.box(0, 3.24, 0.05, Math.min(w - 0.8, 6.8), 1.4, 0.14, 0x2a2430, 'lrtb');
  if (two) {
    const m = Math.max(2, Math.round(w / 3.4)); for (let i = 0; i < m; i++) f.glass(-w / 2 + (w * (i + 0.5)) / m, 5.25, 0.05, 1.3, 1.55, i % 2 ? 'shut' : 'french', 1, 1, 0, 0xffffff);
    if (!arcade) { f.box(0, 4.86, 0.55, w * 0.8, 0.14, 1.0, 0xf2ebe0, 'flrtb'); f.as(MATTE, 2, () => { f.box(0, 5.82, 1.0, w * 0.8, 0.07, 0.07, 0xffffff); for (let x = -w * 0.4; x <= w * 0.401; x += 0.3) f.box(x, 5.0, 1.0, 0.035, 0.84, 0.035, 0xffffff, 'fkl'); }); }
  }
  if (arcade) {
    const m = Math.round(w / 3.4), s = w / m;
    for (let i = 0; i < m; i++) { const a = -w / 2 + i * s, b = a + s; f.as(FLOOD, 1, () => f.slab(arch(a + 0.2, b - 0.2, 2.15, 3.52), -0.35, 0, 0xffffff, 0xe0e0e0)); }
    for (let i = 0; i <= m; i++) { const x = Math.max(-w / 2 + 0.2, Math.min(w / 2 - 0.2, -w / 2 + i * s)); f.as(MATTE, 2, () => { f.box(x, 0, -0.18, 0.44, 0.3, 0.44, 0xffffff); f.cyl(x, 0.3, -0.18, 0.17, 0.15, 1.75, 0xffffff, 8, false); f.box(x, 2.0, -0.18, 0.42, 0.18, 0.42, 0xffffff, 'fklrtb'); f.box(x, 2.15, -0.18, 0.4, 1.4, 0.34, 0xffffff, 'flr'); }); }
    f.box(0, 3.48, -1.25, w, 0.05, 2.5, 0xe8dccc, 'b');
  } else if (aw === 'stripe') awning(f, w - 1, 3.22, 1.45, Math.round(w * 1.3));
  else if (aw === 'metal') { f.box(0, 3.02, 0.8, w - 0.6, 0.18, 1.6, 0xf4efe6, 'flrtb'); f.as(LAMP, 0, () => f.box(0, 2.97, 0.8, w - 1.4, 0.05, 0.12, 0xfff0c8, 'b')); f.as(NEON, 2, () => f.box(0, 3.06, 1.62, w - 0.6, 0.07, 0.05, 0xffffff, 'ft')); }
  // side windows for the driver coming up the road, and a stripe round the building
  for (const k of [-1, 1]) { f.as(MATTE, 2, () => f.box(k * (w / 2 + 0.01), 0, -D / 2, 0.05, 0.8, D, 0xffffff, 'lrt')); f.glass(k * (w / 2 + 0.04), two ? 5.2 : 2.6, -D * 0.72, 1.3, 1.1, 'jal', 1, 1, k * Math.PI / 2); }
}

/** The painted fibreglass rooster of Little Havana, 2.6 m to the comb. Body slot 1, tail slot 2, comb slot 3. */
function rooster(f) {
  f.cyl(0, 0, 0, 0.95, 0.85, 0.5, 0xf4e6cc, 12); f.cyl(0, 0.5, 0, 0.8, 0.8, 0.08, 0x23203a, 12);
  for (const k of [-0.17, 0.17]) { f.tube([[k, 1.25, 0.02], [k, 0.95, -0.05], [k, 0.6, 0.02]], 0.055, 0xf0a020, 6); for (const a of [-0.5, 0, 0.5]) f.tube([[k, 0.62, 0.02], [k + Math.sin(a) * 0.24, 0.6, 0.06 + Math.cos(a) * 0.24]], 0.035, 0xf0a020, 4); f.tube([[k, 0.62, 0], [k, 0.6, -0.16]], 0.03, 0xf0a020, 4); }
  // body: rings along a curved spine from the rump over the breast to the head
  const S = [[-0.78, 1.72, 0.05, 1.0], [-0.6, 1.62, 0.28, 0.9], [-0.25, 1.48, 0.44, 0.5], [0.12, 1.46, 0.5, 0.1], [0.42, 1.6, 0.44, -0.5], [0.55, 1.86, 0.31, -1.0], [0.56, 2.1, 0.21, -1.4], [0.6, 2.3, 0.175, -1.1], [0.72, 2.42, 0.13, -0.5], [0.84, 2.42, 0.03, -0.2]];
  const N = f.low ? 7 : 12; f.as(MATTE, 1, () => f.loft(S.map(([z, y, r, t]) => Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2, u = Math.cos(a) * r * 0.82, v = Math.sin(a) * r; return [u, y + v * Math.cos(t), z + v * Math.sin(t)]; })), (j) => (j > 4 ? (j > 6 ? 0xffd890 : 0xffb84a) : j < 2 ? 0xb8b8c8 : 0xffffff)));
  if (!f.low) for (let i = 0; i < 7; i++) f.at(0, 1.98 - i * 0.03, 0.55, (i / 7) * 6.283, () => f.as(MATTE, 0, () => f.tri([-0.09, 0, 0.17], [0.09, 0, 0.17], [0, -0.34, 0.36], i % 2 ? 0xf08a1c : 0xffc23a, true))); // neck hackles
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) f.as(MATTE, i % 2 ? 2 : 0, () => f.at(k * 0.4, 1.62 - i * 0.07, 0.1, 0, () => f.ball(0, 0, -0.1 - i * 0.12, 0.06, 0.26 - i * 0.03, 0.4 - i * 0.04, [0x1f8a5a, 0xffffff, 0xf0a020, 0xffffff][i], 7, 4), 1, -0.35));
  // tail: long arching feathers
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.17, L = 1.35 - Math.abs(i - 4) * 0.1, lift = 0.95 - (i % 3) * 0.2, w = 0.13, P = (u) => { const z = -0.62 - Math.sin(u * 1.9) * L * 0.72, y = 1.72 + Math.sin(u * 2.35) * L * lift; return [Math.sin(a) * u * 0.9, y, z]; };
    if (f.low) { for (let j = 0; j < 3; j++) { const p = P(j / 3), q = P((j + 1) / 3), s = 0.07 + 0.03 * j; f.as(MATTE, i % 2 ? 2 : 0, () => f.sheet([p[0] - s, p[1], p[2]], [p[0] + s, p[1], p[2]], [q[0] + s, q[1], q[2]], [q[0] - s, q[1], q[2]], [0x145a4a, 0xffffff, 0x1c3f8a, 0xffffff][i % 4])); } continue; }
    for (let j = 0; j < 5; j++) { const p = P(j / 5), q = P((j + 1) / 5), s = w * Math.sin(Math.PI * Math.min(0.97, j / 5 + 0.2)), t = w * Math.sin(Math.PI * Math.min(0.97, (j + 1) / 5 + 0.2)); f.as(MATTE, i % 2 ? 2 : 0, () => { for (const k of [-1, 1]) f.sheet([p[0], p[1] + 0.03, p[2]], [p[0] + k * s, p[1] - 0.05, p[2]], [q[0] + k * t, q[1] - 0.05, q[2]], [q[0], q[1] + 0.03, q[2]], [0x145a4a, 0xffffff, 0x1c3f8a, 0xffffff][i % 4]); }); }
  }
  if (f.low) f.as(MATTE, 3, () => f.sheet([0, 2.5, 0.46], [0, 2.5, 0.84], [0, 2.74, 0.8], [0, 2.8, 0.55], 0xffffff)); else f.as(MATTE, 3, () => { for (let i = 0; i < 5; i++) f.ball(0, 2.56 + [0.02, 0.09, 0.11, 0.07, 0][i], 0.5 + i * 0.075, 0.035, 0.13, 0.055, 0xffffff, 6, 4); for (const k of [-0.06, 0.06]) f.ball(k, 2.2, 0.79, 0.045, 0.13, 0.06, 0xffffff, 6, 4); });
  f.at(0, 2.42, 0.82, 0, () => f.cyl(0, 0, 0, 0.075, 0.005, 0.22, 0xf0b030, 6, false), 1, Math.PI / 2 + 0.15); for (const k of [-1, 1]) f.ball(k * 0.125, 2.45, 0.68, 0.025, 0.035, 0.035, 0x101014, 5, 3);
}

/** Domino park: a tiled pavilion with four tables of players, and a painted wall behind. 22 m wide. */
function dominoPark(f) {
  f.box(0, 0, -9, 22, 0.16, 17, 0xc98a68, 'flrt', 0xd9a884); for (let i = -5; i <= 5; i++) f.box(i * 2, 0.165, -9, 0.05, 0.005, 17, 0xb07858, 't');
  for (const x of [-9, -3, 3, 9]) for (const z of [-2.6, -9.4]) { f.box(x, 0.1, z, 0.6, 0.5, 0.6, 0xf6ead2); f.box(x, 0.6, z, 0.36, 2.7, 0.36, 0xffffff, 'fklr'); for (const k of [-1, 1]) f.tube([[x, 2.6, z], [x + k * 0.8, 3.25, z]], 0.06, 0x7a4a2c, 4); }
  f.roof = 0; f.hip(0, 3.3, -6, 20, 2.3, 8.4, 0xc4552e, 0.9); f.as(FLOOD, 0, () => f.box(0, 3.0, -2.2, 20.6, 0.34, 0.14, 0x14776c, 'fklrtb'));
  f.as(BOX, 0, () => f.panel(0, 4.0, -1.4, 7.4, 1.4, signsOf('havana')[4])); f.box(0, 3.9, -1.5, 7.6, 1.6, 0.12, 0x2a1a2c, 'klrtb');
  f.box(0, 0, -17.2, 22, 3.6, 0.35, 0xf2dcc0); for (const [x, c] of [[-7.2, 'domino'], [0, 'flowers'], [7.2, 'trumpet']]) f.as(FLOOD, 0, () => f.panel(x, 0.25, -17.0, 6.4, 3.2, c));
  for (const x of [-9, -3, 3, 9]) f.as(LAMP, 0, () => { f.cyl(x, 2.7, -6, 0.3, 0.16, 0.25, 0xffe2a0, 8); });
}
function dominoPlayers(f) {
  let q = 0;
  for (const [x, z] of [[-6, -4.4], [0, -4.6], [6, -4.3], [-3, -7.6], [3.2, -7.7]]) {
    f.cyl(x, 0.16, z, 0.32, 0.16, 0.2, 0xd8ccb8, 8); f.cyl(x, 0.3, z, 0.11, 0.11, 0.42, 0xd8ccb8, 6); f.box(x, 0.72, z, 1.06, 0.07, 1.06, 0x1c7a5a, 'fklrtb'); for (let i = 0; i < (f.low ? 0 : 7); i++) f.box(x - 0.3 + i * 0.1, 0.79, z + (i % 3) * 0.09 - 0.08, 0.085, 0.02, 0.05, 0xfff8e8);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.05 * q, dx = Math.sin(a) * 0.98, dz = Math.cos(a) * 0.98; f.cyl(x + dx, 0.16, z + dz, 0.2, 0.2, 0.44, 0xc9bba8, 7); f.slot = 0; person2(f, x + dx, 0.18, z + dz, a + Math.PI, 'sit', q); q++; }
  }
  for (const [x, z, a] of [[-1.6, -3.0, 2.6], [8, -2.9, -0.4], [-8.4, -6.5, 1.2]]) person2(f, x, 0.16, z, a, 'stand', q++);
  for (let i = -5; i <= 5; i++) if (Math.abs(i) > 1) { f.box(i * 2, 0, -0.35, 0.09, 1.0, 0.09, 0x1d3a34); f.box(i * 2, 0.35, -0.35, 2, 0.05, 0.05, 0x1d3a34, 'fkt'); f.box(i * 2, 0.92, -0.35, 2, 0.05, 0.05, 0x1d3a34, 'fkt'); }
}
// people in fixed clothes, for crowds that are one model
const WEAR = [0xf4f0e6, 0x7fc8e8, 0xffd23a, 0xe8554a, 0x8fd0a0, 0xf5a8c0, 0xffffff, 0x3a78c0], LEGS = [0x3a3f52, 0xb8a888, 0x22242e, 0x6a5a48];
function person2(f, x, y, z, ry, pose, i) { const a = f.size; person(f, x, y, z, ry, pose, i, i % 3 !== 1); const s = bytes(WEAR[(i * 5) % 8]), l = bytes(LEGS[i % 4]); for (let k = a; k < f.size; k++) { const T = f.t[k] === 1 ? s : f.t[k] === 2 ? l : null; if (T) { for (let j = 0; j < 3; j++) f.c[k * 4 + j] *= T[j] / 255; f.t[k] = 0; } } }

/** The Caribe: stepped tower, neon fins, a wedge of a marquee over the pavement. 20 m wide. */
function cinema(f) {
  const W = 20, pink = 0xf2849a, teal = 0x1f9a96;
  f.as(FLOOD, 0, () => { f.box(0, -0.4, -13, W, 10, 26, pink, 'fklr'); f.box(0, 9.6, -13, W, 0.1, 26, 0x5a4a52, 't'); f.box(-6.4, 9.4, -0.2, 7.2, 1.4, 0.9, 0xfff0e0); f.box(6.4, 9.4, -0.2, 7.2, 1.4, 0.9, 0xfff0e0); f.box(0, 0, 0.3, 5.6, 14.6, 1.6, 0xfff0e0); f.box(0, 14.6, 0.3, 3.8, 1.5, 1.4, teal); f.box(0, 16.1, 0.3, 2.0, 1.6, 1.1, 0xfff0e0); });
  for (const k of [-1, 1]) { for (let i = 0; i < 4; i++) { const x = k * (3.3 + i * 0.62), h = 12.6 - i * 1.1; f.as(FLOOD, 0, () => f.box(x, 4.6, 0.35, 0.22, h - 4.6, 0.9, teal)); f.as(NEON, 0, () => f.box(x, 4.8, 0.84, 0.09, h - 5, 0.07, i % 2 ? 0x3fe8ff : 0xff3fa8, 'flr')); } for (const y of [6.2, 7.2, 8.2]) f.as(NEON, 0, () => f.box(k * 7.9, y, 0.08, 3.8, 0.08, 0.08, 0x3fe8ff, 'ftb')); f.as(FLOOD, 0, () => f.panel(k * 7.4, 0.7, 0.05, 3.0, 2.6, k < 0 ? 'sunset' : 'trumpet')); f.box(k * 7.4, 0.6, 0.02, 3.3, 2.8, 0.06, 0xe8c060, 'flrtb'); }
  for (let i = 0; i < 5; i++) f.as(NEON, 0, () => f.box(0, 14.9 + i * 0.52, 1.02, 2.8 - i * 0.42, 0.09, 0.08, i % 2 ? 0xff3fa8 : 0xffd23a, 'ft'));
  f.as(BOX, 0, () => f.panel(0, 6.6, 1.12, 1.9, 7.2, 'blade3'));
  // marquee
  const p = [[-7.4, 0], [7.4, 0], [4.4, 4.0], [-4.4, 4.0]].map(([x, z]) => [x, z]), y0 = 3.7, y1 = 5.6;
  f.quad([-4.4, y0, 4.0], [4.4, y0, 4.0], [7.4, y0, 0], [-7.4, y0, 0], 0xfff2d8); f.quad([-7.4, y1, 0], [-4.4, y1, 4.0], [4.4, y1, 4.0], [7.4, y1, 0], 0x5a2a3a);
  f.as(BOX, 0, () => { f.quad([-4.4, y0, 4.02], [4.4, y0, 4.02], [4.4, y1, 4.02], [-4.4, y1, 4.02], 0xffffff, CELLS.marquee); f.quad([4.42, y0, 4.0], [7.42, y0, 0], [7.42, y1, 0], [4.42, y1, 4.0], 0xffffff, CELLS.movies); f.quad([-7.42, y0, 0], [-4.42, y0, 4.0], [-4.42, y1, 4.0], [-7.42, y1, 0], 0xffffff, CELLS.movies); });
  for (const [a, b] of [[p[0], p[3]], [p[3], p[2]], [p[2], p[1]]]) for (const y of [y0 - 0.06, y1 + 0.02]) f.as(NEON, 0, () => f.tube([[a[0], y, a[1] + 0.05], [b[0], y, b[1] + 0.05]], 0.07, y > 5 ? 0xff3fa8 : 0xffc23a, 5));
  f.as(LAMP, 0, () => { for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) f.box(-4 + i, y0 - 0.05, 0.7 + j * 1.1, 0.22, 0.06, 0.22, 0xffe2a0, 'b'); });
  for (const k of [-1, 1]) { f.as(FLOOD, 0, () => { f.panel(k * 10.04, 1.6, -8.5, 12.4, 7, 'sunset', 0xffffff, k * Math.PI / 2); f.panel(k * 10.04, 1.6, -20, 7, 4, 'flowers', 0xffffff, k * Math.PI / 2); }); f.box(k * 10, 0, -13, 0.06, 0.9, 26, teal, 'lrt'); } // painted end walls
  for (const x of [-4.4, -2.2, 2.2, 4.4]) f.glass(x, 0, 0.06, 2.0, 3.0, 'door', 1, 1, 0, 0xe8c060); f.box(0, 0, 1.4, 1.7, 1.0, 1.2, teal); f.glass(0, 1.0, 1.98, 1.6, 1.2, 'win2'); f.box(0, 2.2, 1.4, 2.0, 0.3, 1.5, 0xe8c060); f.box(0, 0, 0, W, 0.5, 0.1, 0x3a1f2c, 'f');
}
/** A fruit stand under a tarpaulin. */
function fruitStand(f) {
  for (const x of [-2.6, 2.6]) for (const z of [0, -2.6]) f.cyl(x, 0, z, 0.05, 0.05, z ? 2.9 : 2.5, 0x7a5236, 5, false);
  for (let i = 0; i < 8; i++) { const a = -2.9 + i * 0.725, b = a + 0.725; f.as(FLOOD, i % 2 ? 0 : 3, () => f.sheet([a, 2.4, 0.5], [b, 2.4, 0.5], [b, 2.95, -2.8], [a, 2.95, -2.8], 0xffffff)); }
  const C = [0xff8a1a, 0xe8301c, 0xffd83a, 0x5aa82a, 0xb8502a, 0xf06a8a, 0x86c83a, 0xffb03a];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const x = -1.95 + i * 1.3, z = -0.2 - r * 0.85, y = 0.75 + r * 0.34; f.box(x, 0, z, 1.2, y, 0.78, 0x9a6a40, 'flr'); f.quad([x - 0.55, y, z + 0.36], [x + 0.55, y, z + 0.36], [x + 0.55, y + 0.2, z - 0.36], [x - 0.55, y + 0.2, z - 0.36], 0x5a3a22); if (f.low) for (let k = 0; k < 4; k++) f.ball(x - 0.27 + (k % 2) * 0.54, y + 0.09 + (k >> 1) * 0.1, z + 0.18 - (k >> 1) * 0.36, 0.25, 0.15, 0.2, C[(i + r * 3) % 8], 5, 2); else for (let k = 0; k < 12; k++) f.ball(x - 0.42 + (k % 4) * 0.28, y + 0.09 + (k >> 2) * 0.065, z + 0.22 - (k >> 2) * 0.22, 0.13, 0.12, 0.13, C[(i + r * 3) % 8], 5, 2); }
  for (const x of [-1.6, 0.2, 1.7]) f.at(x, 2.5, -0.1, 0, () => { for (let k = 0; k < (f.low ? 3 : 7); k++) f.tube([[0, 0, 0], [Math.sin(k) * 0.14, -0.2, Math.cos(k) * 0.14], [Math.sin(k) * 0.12, -0.38, Math.cos(k) * 0.12]], 0.035, 0xffd83a, 4); }); person2(f, 0.6, 0, -2.0, 0.1, 'wave', 5); f.as(FLOOD, 0, () => f.panel(0, 1.9, 0.55, 2.4, 0.5, signsOf('havana')[9]));
}
/** Outside the coffee window: a menu board and people with tiny cups. */
function cafeCrowd(f) { f.as(FLOOD, 0, () => f.panel(-2.6, 1.35, 0.12, 1.9, 1.0, 'menu')); for (const [x, z, a, i] of [[-1.4, 1.2, 3.0, 1], [-0.5, 1.3, 3.5, 3], [0.5, 1.9, -1.4, 6], [1.2, 1.7, 1.7, 4]]) person2(f, x, 0, z, a, i === 6 ? 'wave' : 'stand', i); }
const cafeTables = (f) => { for (const x of [-2.2, 0.4, 2.9]) { f.cyl(x, 0.7, 1.4, 0.42, 0.42, 0.05, 0xf4f0ea, 10); f.cyl(x, 0, 1.4, 0.04, 0.04, 0.7, 0x55555c, 5, false); f.cyl(x, 0.7, 1.4, 0.03, 0.03, 1.5, 0xe8e2d8, 5, false); for (let i = 0; i < 8; i++) { const a = i * 0.7854, b = a + 0.7854, C = i % 2; f.as(MATTE, C ? 3 : 0, () => { f.tri([x, 2.55, 1.4], [x + Math.cos(b) * 1.15, 2.12, 1.4 + Math.sin(b) * 1.15], [x + Math.cos(a) * 1.15, 2.12, 1.4 + Math.sin(a) * 1.15], 0xffffff, true); }); } person2(f, x + 0.72, 0, 1.4, -1.57, 'sit', Math.round(x * 3 + 9)); f.box(x + 0.78, 0, 1.4, 0.42, 0.46, 0.42, 0xd8d0c4); f.box(x - 0.72, 0, 1.4, 0.42, 0.46, 0.42, 0xd8d0c4); } };
const cigar = (f) => f.at(0, 0, 0, 0, () => { f.box(0, 0, 0, 0.3, 1.2, 0.3, 0x3a3236); f.at(0, 1.5, 0, 0, () => { const R = [[-3.2, 0.2], [-3.0, 0.34], [-1, 0.42], [1.6, 0.42], [2.9, 0.3], [3.1, 0.22]].map(([z, r]) => Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 6.283; return [Math.cos(a) * r, Math.sin(a) * r, z]; })); f.loft(R, 0x6b3f22); f.as(FLOOD, 0, () => { f.at(0, 0, 0.6, 0, () => f.cyl(0, 0, 0, 0.45, 0.45, 0.8, 0xd01f2a, 10, false), 1, Math.PI / 2); }); f.at(0, 0, -3.2, 0, () => f.as(NEON, 0, () => f.ball(0, 0, 0, 0.24, 0.24, 0.16, 0xff5a1c, 7, 4))); }, 1, 0); }, 1, 0);
const giantCup = (f) => { f.box(0, 0, 0, 0.3, 0.8, 0.3, 0x3a3236); f.as(FLOOD, 0, () => { f.cyl(0, 0.8, 0, 0.9, 1.0, 0.12, 0xffffff, 14); f.cyl(0, 0.95, 0, 0.45, 0.85, 1.2, 0xffffff, 14, false); f.disc(0, 2.05, 0, 0.8, 0x3a1f12, 14); f.tube([[0.75, 1.95, 0], [1.15, 1.85, 0], [1.15, 1.45, 0], [0.62, 1.35, 0]], 0.09, 0xffffff, 6); f.cyl(0, 1.35, 0, 0.6, 0.7, 0.34, 0xd01f2a, 14, false); }); if (!f.low) f.as(NEON, 0, () => { for (const k of [-0.25, 0.1, 0.4]) f.tube([[k, 2.2, 0], [k + 0.15, 2.5, 0], [k - 0.1, 2.8, 0], [k + 0.1, 3.15, 0]], 0.045, 0xffffff, 5); }); };

const BLADE = BLADES.map((_, i) => CELLS['blade' + i]);

export class Havana {
  constructor(w) {
    this.w = w; this.signs = signsOf('havana');
    // [what, its sign numbers]
    const S = (o, ...signs) => ({ P: forge((f) => { shop(f, o); f.ground(0.8, 1.2); }), w: o.w, signs, o });
    this.shops = [
      S({ w: 10, top: 'step', shop: ['cakes', 'tables'], hatch: true }, 0, 16, 1), S({ w: 12, two: true, top: 'tile', shop: ['dresses', 'cakes'] }, 17, 5, 15), S({ w: 9, top: 'mission', shop: ['cigars'], aw: 'stripe' }, 2, 14), S({ w: 13, two: true, top: 'flat', arcade: true, shop: ['tables', 'records'] }, 4, 13, 18),
      S({ w: 11, top: 'flat', shop: ['washers'], aw: 'metal' }, 3, 8), S({ w: 8, top: 'curve', shop: ['barber'], aw: 'stripe' }, 7, 19), S({ w: 14, two: true, top: 'mission', shop: ['records', 'dresses', 'tables'], aw: 'metal' }, 6, 11, 18), S({ w: 10, two: true, top: 'step', arcade: true, shop: ['cakes', 'grocer'] }, 10, 0, 13),
      S({ w: 12, top: 'curve', shop: ['grocer', 'grocer'], aw: 'stripe' }, 9, 15), S({ w: 15, top: 'flat', shop: ['dresses', 'barber', 'records'], aw: 'metal' }, 12, 17, 19), S({ w: 9, two: true, top: 'curve', shop: ['cakes'], hatch: true }, 16, 1, 0), S({ w: 11, top: 'tile', shop: ['tables', 'cigars'] }, 13, 2, 4),
    ];
    this.blade = forge((f) => { f.as(BOX, 7, () => { f.panel(0.17, 0, 0, 1.15, 4.6, [0, 0, 1, 1], 0xffffff, Math.PI / 2); f.panel(-0.17, 0, 0, 1.15, 4.6, [0, 0, 1, 1], 0xffffff, -Math.PI / 2); }); f.box(0, 0, 0, 0.32, 4.6, 1.2, 0x1b1424, 'fktb'); for (const y of [0.5, 4]) f.box(0, y, -0.8, 0.08, 0.08, 0.6, 0x55555c); f.as(NEON, 2, () => f.box(0, -0.06, 0.62, 0.1, 4.7, 0.06, 0xffffff, 'flr')); });
    this.rooster = forge(rooster); this.park = forge(dominoPark); this.players = forge(dominoPlayers); this.cinema = forge((f) => { cinema(f); f.ground(0.85, 1.2); }); this.fruit = forge(fruitStand); this.crowd = forge(cafeCrowd); this.tables = forge(cafeTables); this.cigar = forge(cigar); this.cup = forge(giantCup);
    this.cars = ['hardtop', 'open', 'wagon', 'truck'].map((t) => forge((f) => oldCar(f, t))); this.plain = [forge(plainCar), forge((f) => plainCar(f, true))];
    this.people = [0, 1, 2, 3, 4].map((i) => forge((f) => person(f, 0, 0, 0, 0, i === 3 ? 'wave' : 'stand', i, i % 2)));
    this.back = w.x.hi ? null : forge(boxCar); this.pole = forge(pole); this.houses = [0, 1, 2].map((k) => forge((f) => { bungalow(f, k); f.ground(0.8, 1.2); })); this.far = [forge(farHouse), forge((f) => farHouse(f, true))]; this.flats = [forge((f) => flats(f, 3)), forge((f) => flats(f, 2, 18)), forge((f) => flats(f, 4, 26))];
    this.flame = forge((f) => tree(f, 7.5, 3.6, 0x3f7a34, 5, 0x6a4c38, 0xff4a1c)); this.tree = forge((f) => tree(f, 8, 3.2, 0x2f6b3a, 4)); this.farTree = forge((f) => tree(f, 8, 3.6, 0x2f6b3a, 1)); this.bush = forge((f) => bush(f, 0.8)); this.royal = forge((f) => royalPalm(f, 12, 12, 3));
    this.street = { ocho: forge((f) => plate(f, 'ocho')), stop: forge((f) => plate(f, 'stop')), one: forge((f) => plate(f, 'oneway')), bus: forge((f) => { plate(f, 'bus'); }) };
    this.shelter = forge((f) => { for (const x of [-1.8, 1.8]) for (const z of [0, -1.2]) f.box(x, 0, z, 0.09, 2.5, 0.09, 0x2f6f78, 'fklr'); f.box(0, 2.5, -0.55, 4.2, 0.14, 1.8, 0x2f6f78, 'fklrtb'); f.box(0, 0.45, -0.9, 3.0, 0.08, 0.45, 0xc98a4a, 'flrtb'); f.as(BOX, 0, () => f.panel(1.84, 0.4, -0.6, 1.1, 1.9, 'blade2', 0xffffff, Math.PI / 2)); f.as(LAMP, 0, () => f.box(0, 2.44, -0.5, 3.4, 0.05, 0.14, 0xfff2d8, 'b')); });
    this.bin = forge((f) => { f.as(MATTE, 1, () => f.cyl(0, 0, 0, 0.27, 0.31, 0.9, 0xffffff, 8)); f.cyl(0, 0.9, 0, 0.33, 0.2, 0.18, 0x2a2c34, 8); }); this.boxes = forge((f) => { for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.55, c = [0xd81e2e, 0x1c5fb0, 0xffc53a][i]; f.box(x, 0.35, 0, 0.45, 0.75, 0.42, c); f.box(x, 0, 0, 0.12, 0.35, 0.12, 0x33333a); f.box(x, 0.65, 0.215, 0.34, 0.32, 0.01, 0xe8e4dc, 'f'); } });
    this.bulbs = forge((f) => f.as(NEON, 1, () => f.ball(0, -0.14, 0, 0.1, 0.14, 0.1, 0xffffff, 6, 4))); this.ad = ['ad0', 'ad1', 'ad2'].map((a) => forge((f) => billboard(f, a)));
    this.mural = forge((f) => { f.as(FLOOD, 7, () => f.panel(0, 0, 0, 1, 1, [0, 0, 1, 1])); });
  }

  fill(t, c) {
    const { road } = c, r = t.rnd;
    const cross = c.s0 + 62 + Math.floor(r() * 40); // where the side street is
    const facing = []; this.murals = []; // what already stands across the street, so no shop looks at its own twin
    for (const side of [-1, 1]) {
      const open = (s) => t.free(s, side, 9, 4);
      // pavement as wide as the shops allow, warm where the windows light it
      for (let s = c.s0; s < c.s1 - 1; s += 5) { const e = Math.min(c.s1, s + 5); if (!open(s + 2.5)) continue; if (Math.abs(s + 2.5 - cross) < 6) continue; const lit = pick(SPILL, hash(Math.floor(s / 15), side, 9)); t.strip(s, e, side, 0.36, FRONT, 0.15, [lit.map((x) => x * 0.35), lit], FLOOR, CELLS.pave, 5); }
      for (let s = c.s0; s < c.s1 - 1; s += 10) if (t.free(s + 5, side, 17, 6)) t.strip(s, Math.min(c.s1, s + 10), side, FRONT, 24, -0.02, [30, 24, 26], FLOOR, CELLS.pave, 10); // yards behind the pavement
      this.crossStreet(t, c, side, cross);
      let s = c.s0 + 0.5, last = -1;
      const special = side < 0 ? [[430, 24, 'park'], [1640, 24, 'park']] : [[560, 22, 'cinema'], [1790, 22, 'cinema']];
      while (s < c.s1 - 8) {
        const spot = special.find(([at]) => s <= at && at < s + 15 && at + 24 < c.s1 + 6);
        if (Math.abs(s + 5 - cross) < 11) { s = cross + 6.2; continue; }
        if (spot && t.free(spot[0] + spot[1] / 2, side, 14, 12)) { this.landmark(t, c, side, Math.max(s, spot[0] - 2) + spot[1] / 2, spot[2]); s = Math.max(s, spot[0] - 2) + spot[1]; continue; }
        const next = cross > s ? cross - 6 : c.s1, room = next - s;
        let i = Math.floor(r() * this.shops.length); if (i === last) i = (i + 5) % this.shops.length;
        const twin = (k) => facing.some(([m, q]) => Math.abs(m - s - 6) < 20 && (q === k || (this.shops[q].o.hatch && this.shops[k].o.hatch)));
        for (let q = 0; (this.shops[i].w > room || twin(i)) && q < 12; q++) i = (i + 1) % this.shops.length;
        const K = this.shops[i];
        if (K.w > room) { this.yard(t, c, side, s, room); s = next + 0.01; if (room < 1) s += 1; continue; }
        const mid = s + K.w / 2, bend = Math.abs(road.kappa(mid)) * 6; // a little air between fronts on the inside of a bend
        if (t.free(mid, side, FRONT + 7, 7)) { last = i; facing.push([mid, i]); this.shop(t, c, side, mid, K); if (r() < 0.28 && next - s - K.w > 11) { this.lot(t, c, side, s + K.w, 9.5); s += 9.5; } } else this.yard(t, c, side, s, K.w);
        s += K.w + 0.05 + bend;
      }
      this.pavement(t, c, side, cross);
      this.behind(t, c, side, cross);
    }
    this.overhead(t, c, cross);
  }

  shop(t, c, side, s, K) {
    const r = t.rnd, A = pick(HOT, r()), B = pick(TRIM, r()), C = pick(CLOTH, r()), sign = this.signs[K.signs[Math.floor(r() * K.signs.length)]], { o } = K, H = o.two ? 7.4 : 4.6;
    t.put(K.P, s, side, FRONT, { dy: 0.1, A, B, C, sign }); t.contact(s, side, FRONT, 1.6, K.w / 2 + 0.6);
    const bright = pick([0xff2f9e, 0x2fe6ff, 0xffd23a, 0x5dff9a, 0xff5a3a], r());
    if (r() < 0.42) t.put(this.blade, s + (r() < 0.5 ? -1 : 1) * (K.w / 2 - 0.4), side, FRONT - 0.95, { dy: o.two ? 3.4 : 2.9, B: bytes(bright), sign: BLADE[Math.floor(r() * 14)] });
    const wall = (H - 1.2), M = ['rooster', 'sunset', 'domino', 'flowers', 'trumpet']; let m = Math.floor(r() * 5); for (let q = 0; q < 4 && this.murals.some(([at, k]) => k === m && Math.abs(at - s) < 24); q++) m = (m + 1) % 5;
    this.murals.push([s, m]); const cell = CELLS[M[m]]; // murals on the end wall the driver sees
    const p = c.road.toWorld(s - (K.w / 2 + 0.09), side * (c.road.wallAt(s, side) + FRONT + 5.2), {});
    t.all.add(this.mural, p.x - c.base.x, 3.7, p.z - c.base.z, p.h + Math.PI, Math.min(9, wall * 1.78), wall - 0.2, 1, undefined, undefined, undefined, cell);
    if (o.shop[0] === 'cigars') t.put(this.cigar, s, side, FRONT + 2.4, { dy: H + 0.7, turn: Math.PI / 2 }); else if (o.hatch) { t.put(this.cup, s + 2, side, FRONT + 1.6, { dy: H + 0.6 }); t.put(this.crowd, s, side, FRONT, { mass: t.near, dy: 0.15 }); }
    else if (o.shop[0] === 'grocer') t.put(this.fruit, s, side, FRONT - 0.7, { mass: t.near, dy: 0.15, C }); else if (o.shop[0] === 'tables' && !o.arcade) t.put(this.tables, s - 1, side, FRONT, { mass: t.near, dy: 0.15, C });
  }
  landmark(t, c, side, s, what) {
    if (what === 'park') { t.put(this.park, s, side, FRONT - 0.6, { dy: 0.02 }); t.put(this.players, s, side, FRONT - 0.6, { mass: t.near, dy: 0.02 }); for (const k of [-1, 1]) this.bird(t, s + k * 9.6, side, 3.1, k * 0.5); t.put(this.flame, s - 7, side, FRONT + 19); t.put(this.flame, s + 7, side, FRONT + 20); }
    else { t.put(this.cinema, s, side, FRONT, { dy: 0.1 }); for (const k of [-3, 0, 2.5]) t.put(pick(this.people, t.rnd()), s + k, side, FRONT - 2.2, { mass: t.near, dy: 0.15, turn: k, A: pick(HOT, t.rnd()), B: pick(TRIM, t.rnd()) }); for (let i = 0; i < 9; i++) t.dot(s - 4 + i, side, FRONT - 4.1, 5.8, i % 2 ? 0xffc23a : 0xff4fb0, 0.5, 1.4); }
  }
  bird(t, s, side, out, turn = 0) { const r = t.rnd; t.put(this.rooster, s, side, out, { mass: t.near, dy: 0.15, turn, A: pick(HOT, r()), B: pick([...CLOTH, ...HOT], r()), C: bytes(0xe0242e) }); }

  /** A car park between two shops: tarmac, old cars nose out, a painted wall. */
  lot(t, c, side, s, w) {
    const r = t.rnd; t.pad(s + w / 2, side, FRONT + 7, w, 14, 0.07, [255, 255, 255].map((x) => x * 0.22), FLOOR, CELLS.lot);
    for (const k of [-1, 1]) if (r() < 0.85) { const q = s + w / 2 + k * w * 0.24; t.put(pick(this.cars, r()), q, side, FRONT + 3.4 + r(), { mass: t.near, dy: 0.08, turn: (r() - 0.5) * 0.1, A: pick(PAINTS, r()) }); t.contact(q, side, FRONT + 3.8, 3.2, 1.4); }
    t.put(this.far[0], s + w / 2, side, FRONT + 16, { k: 0.72, A: pick(HOT, r()), B: pick(ROOFS, r()) });
  }
  /** Odd ends: a planted corner. */
  yard(t, c, side, s, w) { const r = t.rnd; for (let q = s + 1.5; q < s + w - 1; q += 3) if (t.free(q, side, FRONT + 1.5, 1)) { t.put(this.bush, q, side, FRONT + 0.8 + r() * 2, { k: 0.8 + r() * 0.6, A: pick(HOT, r()) }); } }

  /** A house, or on the lower settings a plain one once it is a street or two away. */
  house(o, h) { return this.w.x.hi || o < 40 ? pick(this.houses, h) : this.far[0]; }
  crossStreet(t, c, side, s) {
    if (!t.free(s, side, 14, 6)) return;
    const r = t.rnd, L = t.free(s, side, 150, 6) ? 170 : t.free(s, side, 80, 6) ? 90 : 34, tar = [58, 56, 64];
    t.pad(s, side, L / 2 + 0.3, 8, L, 0.05, tar, FLOOR, CELLS.lot); for (let o = 8; o < L - 4; o += 9) t.pad(s, side, o, 0.16, 3, 0.09, bytes(0xffc53a)); for (const k of [-1, 1]) t.pad(s + k * 4.9, side, L / 2 + 2, 1.8, L - 4, 0.12, [40, 26, 20], FLOOR, CELLS.pave);
    for (let k = -3; k <= 3; k++) t.pad(s + k * 1.1, side, 2.4, 0.55, 2.6, 0.1, bytes(0xe8e4e0));
    t.put(this.street.ocho, s - 5.2, side, 1.4, { mass: t.near, dy: 0.1, turn: side > 0 ? 1.57 : -1.57 }); t.put(this.street.stop, s + 5, side, 5.4, { mass: t.near, turn: Math.PI }); if (r() < 0.7) this.bird(t, s - 6.6, side, 2.6, 0.9 * side);
    for (let o = 16; o < L - 12; o += 11 + r() * 8) for (const k of [-1, 1]) if (r() < 0.6) { t.put(o < 60 ? pick(this.cars, r()) : (r() < 0.3 ? this.plain[1] : this.back || this.plain[0]), s + k * 2.9, side, o, { mass: o < 60 ? t.near : t.all, dy: 0.06, turn: k > 0 ? 0 : Math.PI, A: pick(PAINTS, r()) }); }
    for (let o = 26; o < L; o += 17) { t.dot(s + 4.4, side, o, 5.4, 0xffb45a, 1.1); for (const k of [-1, 1]) if (t.free(s + k * 13, side, o + 4, 7)) { t.put(this.house(o, r()), s + k * 7.4, side, o + 2, { turn: -k * Math.PI / 2, k: 0.94, A: pick(r() < 0.6 ? HOT : PALE, r()), B: pick(ROOFS, r()), C: pick(TRIM, r()) }); } }
  }

  pavement(t, c, side, cross) {
    const r = t.rnd, ok = (s, o) => Math.abs(s - cross) > 7 && t.free(s, side, o, 0.6);
    for (let k = Math.ceil((c.s0 - 9) / 26); ; k++) { // palms half way between the lamp posts
      const s = k * 26 + 13; if (s >= c.s1) break; if (s < c.s0 || !ok(s, 1.7)) continue;
      const p = t.spot(s, side, 1.7), z = 0.72 + r() * 0.24; this.w.x.palms.add(c.slot, p.x, p.y - 0.1, p.z, r() * 6.28, z, z, z); t.pad(s, side, 1.7, 1.5, 1.5, 0.215, bytes(0x4a3a2c));
    }
    for (let s = c.s0 + 4; s < c.s1 - 3; s += 6 + r() * 7) {
      if (!ok(s, 2.4)) continue;
      const h = r();
      if (h < 0.34) { const n = 1 + Math.floor(r() * 2.4); for (let i = 0; i < n; i++) t.put(pick(this.people, r()), s + i * 0.7, side, 2.2 + r() * 1.6, { mass: t.near, dy: 0.2, turn: r() * 6.28, A: pick(HOT, r()), B: pick(TRIM, r()), k: 0.95 + r() * 0.1 }); }
      else if (h < 0.42) t.put(this.boxes, s, side, 1.0, { mass: t.near, dy: 0.2 }); else if (h < 0.55) t.put(this.bin, s, side, 1.1, { mass: t.near, dy: 0.2, A: pick(CLOTH, r()) });
      else if (h < 0.60) this.bird(t, s, side, 1.9, (r() - 0.5) * 1.4); else if (h < 0.64) { t.put(this.shelter, s, side, 2.6, { mass: t.near, dy: 0.2 }); t.put(this.street.bus, s - 2.6, side, 0.9, { mass: t.near, dy: 0.15 }); s += 4; }
      else if (h < 0.8) t.put(this.bush, s, side, 3.9, { mass: t.near, dy: 0.1, k: 0.55 + r() * 0.3, A: pick(HOT, r()) });
    }
  }

  /** Behind the shops: houses, flats and trees, thinning to a skyline of roofs. */
  behind(t, c, side, cross) {
    const r = t.rnd;
    for (let s = c.s0 + 9; s < c.s1 - 6; s += 19) {
      if (Math.abs(s - cross) < 22) continue;
      const o = 34 + r() * 5; if (!t.free(s, side, o, 10)) continue;
      if (r() < 0.34) t.put(pick(this.flats, r()), s, side, o, { A: pick(HOT, r()), B: pick(TRIM, r()), C: pick(CLOTH, r()) }); else t.put(pick(this.houses, r()), s, side, o, { A: pick(HOT, r()), B: pick(ROOFS, r()), C: pick(TRIM, r()), turn: r() < 0.5 ? 0 : Math.PI });
      const p = t.spot(s + 9, side, o - 5); if (r() < 0.6) this.w.x.palms.add(c.slot, p.x, p.y - 0.1, p.z, r() * 6.28, 0.9 + r() * 0.3); else t.put(r() < 0.4 ? this.flame : this.tree, s + 9, side, o - 6, { k: 0.8 + r() * 0.4, turn: r() * 6 });
    }
    for (let o = 62; o < 330; o += 30 + o * 0.12) for (let s = c.s0 + r() * 12; s < c.s1; s += 17 + r() * 14 + o * 0.03) {
      if (Math.abs(s - cross) < 24 && o < 176) continue; if (!t.free(s, side, o, 9)) continue;
      const h = r();
      if (h < 0.13) t.put(pick(this.flats, r()), s, side, o, { A: pick(PALE, r()), B: pick(TRIM, r()), C: pick(CLOTH, r()), turn: r() < 0.5 ? 0 : 1.57 });
      else if (h < 0.62) t.put(this.far[h < 0.24 ? 1 : 0], s, side, o, { A: pick(r() < 0.6 ? HOT : PALE, r()), B: pick(ROOFS, r()), turn: (r() * 4 | 0) * 1.571 });
      else if (h < 0.9) t.put(this.farTree, s, side, o, { k: 0.7 + r() * 0.7, turn: r() * 6 }); else { const p = t.spot(s, side, o); this.w.x.palms.add(c.slot, p.x, p.y, p.z, r() * 6.28, 1.1 + r() * 0.4); }
    }
    if (side > 0 || r() < 0.4) { const s = c.s0 + 20 + r() * 110; if (Math.abs(s - cross) > 14 && t.free(s, side, 26, 6)) t.put(pick(this.ad, r()), s, side, 21, { turn: side * 0.5, dy: 0 }); }
  }

  /** Telephone poles with sagging wires, and strings of coloured bulbs from side to side. */
  overhead(t, c, cross) {
    const { road } = c, at = (s, side, out, y) => { const p = road.toWorld(s, side * (road.wallAt(s, side) + out), {}); return [p.x - c.base.x, p.y + y, p.z - c.base.z]; }, ok = (s, side) => t.free(s, side, 4.0, 0.5) && !road.openAt(s);
    for (let i = 0; i < 5; i++) { const s = c.s0 + 6 + i * 32, e = s + 32; if (!ok(s, 1)) continue; t.put(this.pole, s, 1, 3.7, { turn: Math.PI / 2, dy: 0.1 }); if (ok(e, 1)) for (const [x, y] of [[-1.1, 9.2], [1.1, 9.2], [0.45, 9.2], [-0.7, 8.1], [0, 6.6]]) wire(t.near, at(s, 1, 3.7 + x, y), at(e, 1, 3.7 + x, y), y < 7 ? 0.9 : 0.6); if (i % 2 && ok(s, -1)) wire(t.near, at(s, 1, 3.7, 8.2), at(s + 6, -1, FRONT + 1, 7), 0.5); }
    for (const s of [c.s0 + 24, c.s0 + 56, c.s0 + 118, c.s0 + 148]) {
      if (road.trapsIn(s - 16, s + 16).length || Math.abs(s - cross) < 4 || !ok(s, -1) || !ok(s, 1) || !t.free(s, -1, 9, 3) || !t.free(s, 1, 9, 3)) continue;
      const a = at(s, -1, FRONT, 7.6), b = at(s, 1, FRONT, 7.6), C = [0xff3b7a, 0xffd23a, 0x2fe6ff, 0x5dff9a, 0xff8a2a].map(bytes), sag = 1.0; wire(t.near, a, b, sag, 0.02, 0x15151a, 8);
      const n = this.w.x.hi ? 19 : 11; for (let i = 1; i < n; i++) { const u = i / n; t.near.add(this.bulbs, lerp(a[0], b[0], u), lerp(a[1], b[1], u) - sag * 4 * u * (1 - u), lerp(a[2], b[2], u), 0, 1, 1, 1, C[i % 5]); }
    }
  }
}
