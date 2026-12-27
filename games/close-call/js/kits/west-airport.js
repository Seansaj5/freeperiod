// Miami International, right beside the road: tails at the gates, jets on the taxiway, hangars, the tower, a runway that
// ends at the kerb and airliners coming in a few metres over the traffic. The land side has hotels, car hire and freight.
import * as THREE from 'three';
import { lerp, smooth } from '../util.js';
import { CELLS, signsOf } from './west-atlas.js';
import { BOX, FLOOD, FLOOR, GLASS, LAMP, MATTE, NEON, RIBS, bytes, forge, solid } from './west-forge.js';
import { CLOTH, HOT, PAINTS, PALE, ROOFS, TRIM, billboard, boxCar, bush, chainLink, farHouse, flats, hedge, pick, plainCar, royalPalm, tree } from './west-common.js';

const RUNWAY = 3740; // station where the runway meets the road
const GATES = [2560, 3360]; // the terminal, along the left side
const LIVERY = [['tail0', 0xe6186e, 6], ['tail1', 0xff6a1a, 7], ['tail2', 0x0a7f8c, 8], ['tail3', 0x1c3f9e, 9]];
const AIR = signsOf('air');
const PANE = [CELLS.win2[0] + 0.004, CELLS.win2[3] - 0.015, CELLS.win2[0] + 0.009, CELLS.win2[3] - 0.004]; // a bare piece of window, for a cabin's row of them

/** An airliner, nose at +z, wheels on y = 0. L long, r fuselage radius, wide span. n engines a side. */
export function jet(f, { L = 38, r = 1.95, span = 34, n = 1, livery = 0, cargo = false, gear = true }) {
  const [tail, color, name] = LIVERY[livery], y = r + (n > 1 || r > 2.4 ? 2.6 : 1.7), N = 14, Z = L / 2, white = 0xf6f7f9;
  const S = [[-Z, 0.10, 0.75], [-Z * 0.86, 0.34, 0.55], [-Z * 0.66, 0.72, 0.24], [-Z * 0.42, 0.98, 0.02], [Z * 0.55, 1, 0], [Z * 0.76, 0.95, -0.02], [Z * 0.88, 0.76, -0.12], [Z * 0.96, 0.46, -0.24], [Z, 0.1, -0.34]];
  const ring = ([z, k, up]) => Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; return [Math.cos(a) * r * k, y + up * r + Math.sin(a) * r * k, z]; });
  f.loft(S.map(ring), (j, i) => (Math.sin((i / N) * Math.PI * 2) < -0.5 ? 0xb9c0ca : j < 3 ? color : white));
  // stripe and windows down each side, name over the wing, cockpit glass
  for (const k of [-1, 1]) {
    const q = (z0, z1, a0, a1, hex, cell) => { const P = (z, a) => [k * Math.cos(a) * (r + 0.03), y + Math.sin(a) * (r + 0.03), z], A = P(k > 0 ? z1 : z0, a0), B = P(k > 0 ? z0 : z1, a0), C = P(k > 0 ? z0 : z1, a1), D = P(k > 0 ? z1 : z0, a1); f.quad(A, B, C, D, hex, cell); };
    f.as(FLOOD, 0, () => q(-Z * 0.42, Z * 0.7, -0.16, -0.05, color));
    if (!cargo) f.as(GLASS, 9, () => { const m = Math.round(L * 0.62 / 0.95); for (let i = 0; i < m; i++) { const z = -Z * 0.42 + i * 0.95 + 0.4; q(z, z + 0.42, 0.05, 0.05 + 0.5 / r, [f.r() * 160, f.r() * 120, 255], PANE); } });
    f.as(FLOOD, 0, () => q(Z * 0.05, Z * 0.05 + r * 4.6, 0.36, 0.36 + 0.44, 0xffffff, AIR[cargo ? 4 : name]));
    const G = [[k * r * 0.05, y + r * 0.42, Z * 0.915], [k * r * 0.62, y + r * 0.36, Z * 0.878], [k * r * 0.54, y + r * 0.66, Z * 0.855], [k * r * 0.05, y + r * 0.74, Z * 0.875]]; if (k < 0) G.reverse(); f.quad(...G, 0x141c26);
    f.box(k * (r + 0.01), y - r * 0.35, Z * 0.72, 0.05, 1.9, 0.95, 0xc6ccd4, 'lr');
  }
  // wings: an upper and lower skin and a leading edge, swept back, tips turned up in the airline's colour
  const wing = (z0, c0, z1, c1, half, y0, y1, th, tip) => { for (const k of [-1, 1]) {
    const R = r * 0.7, a = [k * R, y0 + th, z0], b = [k * R, y0 + th * 0.4, z0 - c0], c = [k * half, y1, z1 - c1], d = [k * half, y1 + 0.05, z1], a2 = [k * R, y0 - th, z0 - 0.2], b2 = b, d2 = [k * half, y1 - 0.12, z1];
    if (k > 0) { f.quad(b, a, d, c, 0xdfe4ea); f.quad(a2, b2, c, d2, 0xaab2bc); f.quad(a, a2, d2, d, 0xeef1f4); } else { f.quad(a, b, c, d, 0xdfe4ea); f.quad(b2, a2, d2, c, 0xaab2bc); f.quad(a2, a, d, d2, 0xeef1f4); }
    if (tip) { f.as(FLOOD, 0, () => f.sheet([k * half, y1, z1 - c1], [k * half, y1, z1], [k * (half + 0.7), y1 + 2, z1 - c1 * 0.75], [k * (half + 0.7), y1 + 2, z1 - c1 * 1.3], color)); f.as(NEON, 0, () => f.ball(k * half, y1 + 0.1, z1, 0.22, 0.2, 0.3, k > 0 ? 0xff2020 : 0x20ff50, 5, 3)); }
  } };
  const half = span / 2, sweep = half * 0.52, Y = y - r * 0.55;
  wing(L * 0.14, L * 0.2, L * 0.14 - sweep, L * 0.05, half, Y, Y + half * 0.09, r * 0.16, true); wing(-Z * 0.7, L * 0.1, -Z * 0.7 - half * 0.2, L * 0.04, half * 0.36, y + r * 0.3, y + r * 0.45, r * 0.07, false);
  for (let e = 0; e < n; e++) for (const k of [-1, 1]) { const x = k * half * (n > 1 ? 0.33 + e * 0.27 : 0.34), z = L * 0.14 - Math.abs(x) * 0.52 + L * 0.055, R = r * (n > 1 ? 0.42 : 0.55), Yv = Y + Math.abs(x) * 0.09 - R * 1.05; f.at(x, Yv, z, 0, () => { f.cyl(0, -R * 3.2, 0, R * 0.6, R, R * 3.2, white, 12, false); f.cyl(0, 0, 0, R, R * 0.93, R * 0.25, 0xc9ced6, 12, false); f.disc(0, 0.02, 0, R * 0.9, 0x14161c, 12); f.cyl(0, 0.03, 0, R * 0.25, 0.02, R * 0.4, 0x8a9099, 8, false); f.disc(0, -R * 3.2, 0, R * 0.6, 0x101014, 10); }, 1, Math.PI / 2); f.box(x, Yv + R * 0.7, z - R * 1.8, 0.24, R * 0.7, R * 2.2, 0xdfe4ea, 'lr'); }
  // fin with the airline's picture
  const H = r * 3.1, p = [[-Z * 0.6, y + r * 0.8], [-Z * 0.94, y + r * 0.75], [-Z * 1.06, y + r * 0.8 + H], [-Z * 0.88, y + r * 0.8 + H]], U = CELLS[tail];
  f.as(FLOOD, 0, () => { for (const k of [-1, 1]) { const v = p.map(([z, h]) => [k * 0.12, h, z]), uv = k > 0 ? U : [U[2], U[1], U[0], U[3]]; if (k > 0) f.quad(v[0], v[1], v[2], v[3], 0xffffff, uv); else f.quad(v[1], v[0], v[3], v[2], 0xffffff, U); } f.quad([-0.12, p[0][1], p[0][0]], [0.12, p[0][1], p[0][0]], [0.12, p[3][1], p[3][0]], [-0.12, p[3][1], p[3][0]], color); });
  f.as(NEON, 0, () => f.ball(0, y + r + 0.12, 0, 0.16, 0.14, 0.2, 0xff3020, 5, 3));
  if (gear) for (const [x, z, m] of [[0, Z * 0.72, 1], [-r * 1.3, -L * 0.03, 2], [r * 1.3, -L * 0.03, 2]]) { const R = r * 0.27; f.cyl(x, R, z, 0.12, 0.12, y - r * 0.8 - R, 0xaab2ba, 6, false); for (let q = 0; q < m; q++) for (const k of [-1, 1]) f.at(x + k * 0.32, R, z + (q - (m - 1) / 2) * R * 2.3, 0, () => { f.cyl(0, -0.16, 0, R, R, 0.32, 0x17171b, 9); f.disc(0, 0.165, 0, R * 0.5, 0xb9bec6, 7); }, 1, 0, k > 0 ? -Math.PI / 2 : Math.PI / 2); }
}
/** A little high-winged trainer. Stripe slot 1. */
function trainer(f) {
  const ring = (z, w, y0, y1) => [[w, y0 + 0.12, z], [w, y1 - 0.15, z], [w * 0.7, y1, z], [-w * 0.7, y1, z], [-w, y1 - 0.15, z], [-w, y0 + 0.12, z], [-w * 0.6, y0, z], [w * 0.6, y0, z]];
  f.loft([ring(-4.2, 0.06, 1.15, 1.4), ring(-1.6, 0.4, 0.75, 1.65), ring(-0.5, 0.56, 0.6, 2.05), ring(0.9, 0.56, 0.58, 2.0), ring(1.3, 0.54, 0.6, 1.5), ring(2.4, 0.42, 0.7, 1.38), ring(2.55, 0.2, 0.85, 1.25)], (j, i) => (i > 4 || i === 0 ? 0xd9dde2 : 0xffffff));
  f.as(MATTE, 1, () => { for (const k of [-1, 1]) f.box(k * 0.56, 1.02, 0.5, 0.03, 0.16, 3.6, 0xffffff, 'lr'); f.sheet([0, 1.3, -3.2], [0, 1.3, -4.3], [0, 2.55, -4.55], [0, 2.55, -3.95], 0xffffff); });
  for (const k of [-1, 1]) { f.box(k * 0.565, 1.3, 0.25, 0.02, 0.5, 1.9, 0x1c2a38, 'lr'); f.tube([[k * 0.5, 0.8, 0.5], [k * 2.6, 2.02, 0.35]], 0.04, 0xe8ebef, 4); f.at(k * 1.05, 0.24, 0.05, 0, () => f.cyl(0, -0.08, 0, 0.24, 0.24, 0.16, 0x17171b, 8), 1, 0, -k * Math.PI / 2); f.tube([[k * 0.4, 0.75, 0.05], [k * 1.05, 0.26, 0.05]], 0.04, 0xe8ebef, 4); } f.quad([0.5, 1.52, 1.34], [-0.5, 1.52, 1.34], [-0.5, 2.0, 0.92], [0.5, 2.0, 0.92], 0x1c2a38);
  f.box(0, 2.04, 0.35, 10.8, 0.13, 1.45, 0xf6f7f9, 'fklrtb'); f.as(MATTE, 1, () => { for (const k of [-1, 1]) f.box(k * 4.9, 2.03, 0.35, 0.8, 0.15, 1.47, 0xffffff, 'fkltrb'); }); f.box(0, 1.28, -3.9, 3.3, 0.07, 0.8, 0xf6f7f9, 'fklrtb');
  f.at(0, 1.05, 2.62, 0.4, () => f.box(0, -0.95, 0, 0.13, 1.9, 0.04, 0x22242a, 'fk')); f.ball(0, 1.05, 2.6, 0.14, 0.14, 0.22, 0xd8232a, 6, 4); f.cyl(0, 0.2, 1.9, 0.04, 0.04, 0.5, 0xe8ebef, 4, false); f.box(0, 0, 1.9, 0.12, 0.36, 0.36, 0x17171b, 'fklrt');
}
/** An old propeller airliner sitting on its tail, bare metal. */
function oldTimer(f) {
  f.at(0, 0, 0, 0, () => {
    const S = [[-9.5, 0.12, 0.7], [-8, 0.45, 0.45], [-5, 0.95, 0.16], [-1, 1.25, 0], [4.5, 1.25, 0], [6.6, 1.05, -0.06], [7.9, 0.66, -0.24], [8.5, 0.14, -0.4]], y = 2.9;
    f.loft(S.map(([z, r, u]) => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.283; return [Math.cos(a) * r, y + u + Math.sin(a) * r, z]; })), (j, i) => (i > 0 && i < 6 ? 0xe8ecf0 : 0xa9b1ba));
    for (const k of [-1, 1]) { for (let i = 0; i < 7; i++) f.box(k * 1.245, y + 0.2, -2.6 + i * 1.05, 0.03, 0.42, 0.5, 0x18242e, 'lr'); f.as(FLOOD, 0, () => f.box(k * 1.26, y - 0.12, 1, 0.02, 0.2, 11, 0xd8232a, 'lr')); f.sheet([k * 1, y - 0.7, 3.4], [k * 14.4, y + 0.55, 1.4], [k * 14.4, y + 0.5, 0.2], [k * 1, y - 0.75, -0.9], 0xc3cad2); f.at(k * 3.1, y - 0.3, 3.9, 0, () => { f.cyl(0, -2.6, 0, 0.35, 0.75, 2.2, 0xc3cad2, 10, false); f.cyl(0, -0.4, 0, 0.78, 0.74, 0.8, 0x2a2d34, 10); f.ball(0, 0.5, 0, 0.2, 0.3, 0.2, 0xe8c060, 6, 3); for (let i = 0; i < 3; i++) f.at(0, 0.5, 0, i * 2.094, () => f.box(0, 0, 0.9, 0.2, 0.05, 1.7, 0x22242a, 'tb')); }, 1, Math.PI / 2); f.at(k * 3.1, 0.62, 3.2, 0, () => f.cyl(0, -0.2, 0, 0.62, 0.62, 0.4, 0x17171b, 10), 1, 0, -k * Math.PI / 2); f.tube([[k * 3.1, 0.6, 3.2], [k * 3.1, y - 0.7, 3.0]], 0.13, 0x8a9099, 5); }
    f.sheet([0, y + 0.7, -6.4], [0, y + 0.7, -9.5], [0, y + 3.5, -9.9], [0, y + 3.3, -8.6], 0xd8232a); f.box(0, y + 0.65, -8.7, 8, 0.1, 1.5, 0xc3cad2, 'fklrtb');
  }, 1, -0.13); f.box(0, 0, -9, 0.2, 0.8, 0.5, 0x17171b);
}
/** Terminal: 80 m of glass under a wave of a roof, on the apron side. Front (glass) at z = 0. */
function terminal(f) {
  const W = 80; f.box(0, -0.4, -16, W, 4.6, 32, 0xd9d3cc, 'flr'); for (let i = 0; i < 10; i++) { f.box(-36 + i * 8, 0, 0.1, 5.4, 3.2, 0.2, i % 3 ? 0x3a4048 : 0x8a929a, 'f'); f.as(FLOOD, 0, () => f.box(-36 + i * 8, 3.3, 0.14, 0.9, 0.9, 0.1, 0xffc93a, 'f')); }
  f.glass(0, 4.6, 0, W, 8.4, 'curtain', 20, 2); f.box(0, 4.2, 0.4, W, 0.5, 1.4, 0xf2ede6, 'fktb');
  for (let i = 0; i <= 10; i++) f.box(-40 + i * 8, 4.2, 0.35, 0.5, 9.2, 0.7, 0xf6f2ec, 'flr');
  const P = []; for (let i = 0; i <= 10; i++) { const u = i / 10; P.push([3.4 - u * 38, 13.4 + Math.sin(u * Math.PI) * 4.2 + (1 - u) * 1.2]); }
  for (let i = 0; i < 10; i++) f.as(FLOOD, 0, () => f.quad([-W / 2, P[i][1], P[i][0]], [W / 2, P[i][1], P[i][0]], [W / 2, P[i + 1][1], P[i + 1][0]], [-W / 2, P[i + 1][1], P[i + 1][0]], i % 2 ? 0xf7f4ef : 0xe9e4dd));
  f.quad([-W / 2, P[0][1] - 0.5, P[0][0]], [W / 2, P[0][1] - 0.5, P[0][0]], [W / 2, P[0][1], P[0][0]], [-W / 2, P[0][1], P[0][0]], 0x1f9a96); f.box(0, 4, -16, W, 9.4, 32, 0xe6e0d8, 'lrk'); f.as(NEON, 0, () => f.box(0, P[0][1] - 0.5, P[0][0] + 0.06, W, 0.5, 0.08, 0x2fd8ea, 'f'));
  f.quad([-W / 2, 13.2, -0.1], [W / 2, 13.2, -0.1], [W / 2, 14.1, 3.4], [-W / 2, 14.1, 3.4], 0xb9b2aa); f.as(LAMP, 0, () => { for (let i = 0; i < 10; i++) f.box(-36 + i * 8, 13.7, 2, 1.6, 0.06, 0.4, 0xfff2d8, 'b'); });
}
function bridge(f) { f.at(0, 4.9, -10, 0, () => { f.as(RIBS, 0, () => { f.box(0, 0, 0, 2.6, 2.7, 24, 0xe6e8ea, 'lr'); }); f.box(0, 0, 0, 2.7, 0.2, 24.1, 0x9aa2aa, 'b'); f.box(0, 2.7, 0, 2.8, 0.2, 24.2, 0xf4f4f4, 'fklrt'); f.box(0, -0.1, 12.4, 3.6, 3.1, 2.8, 0x4a525c, 'fklrt'); f.as(FLOOD, 0, () => f.box(1.32, 0.9, 3, 0.03, 1.0, 12, 0x1f9a96, 'lr')); }); f.cyl(0, 0, -1, 0.35, 0.35, 4.9, 0x8a929a, 8, false); f.box(0, 0, -1, 3, 0.8, 1.4, 0xffc93a); }
/** The control tower: a flared concrete stem, a glass cab and masts. */
function tower(f) {
  const S = [[0, 5.2], [8, 4.2], [30, 3.3], [44, 3.6], [50, 5.4], [53, 7.2]]; const R = (r, y, n = 12) => Array.from({ length: n }, (_, i) => { const a = -(i / n) * 6.283; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  f.loft(S.map(([y, r]) => R(r, y - 0.4)), (j) => (j % 2 ? 0xf6f0e8 : 0xe9e1d8)); f.cyl(0, 52.4, 0, 7.6, 7.8, 1.0, 0x1f9a96, 12); f.as(NEON, 0, () => f.cyl(0, 52.7, 0, 7.84, 7.84, 0.35, 0x2fd8ea, 12, false));
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * 6.283; f.as(GLASS, 0, () => f.at(0, 0, 0, a, () => f.quad([-1.72, 53.4, 6.4], [1.72, 53.4, 6.4], [2.0, 57, 7.5], [-2.0, 57, 7.5], [40, 230, 255], CELLS.win2))); }
  f.cyl(0, 57, 0, 8.1, 7.6, 0.9, 0xf6f0e8, 12); f.cyl(0, 57.9, 0, 4, 3.4, 1.6, 0xd8d0c6, 10); f.tube([[1, 59, 0], [1, 68, 0]], 0.12, 0xd8232a, 5); f.tube([[-1.6, 59, 0.6], [-1.6, 64, 0.6]], 0.09, 0xf0f0f0, 4); f.as(NEON, 0, () => f.ball(1, 68.2, 0, 0.35, 0.35, 0.35, 0xff2a1a, 6, 4));
  for (let j = 0; j < 9; j++) f.box(0, 6 + j * 4.6, 4.5 - j * 0.12, 1.0, 1.7, 0.5, 0x1c2a38, 'f'); f.box(0, -0.4, 0, 30, 5, 18, 0xe9e1d8); f.glass(0, 1.2, 9.05, 28, 2.4, 'curtain', 7, 1); f.box(0, 4.6, 0, 31, 0.5, 19, 0x1f9a96);
}
/** An open hangar, 44 m wide, doors at z = 0. Roof band slot 1. */
function hangar(f, sign) {
  const W = 44, D = 38, H = 11, N = 8, P = Array.from({ length: N + 1 }, (_, i) => { const a = Math.PI * (1 - i / N); return [Math.cos(a) * (W / 2 + 0.6), H + Math.sin(a) * 6.2]; });
  f.as(RIBS, 0, () => { for (const k of [-1, 1]) f.box(k * W / 2, -0.4, -D / 2, 0.4, H + 0.4, D, 0xd7dde2, 'lr'); f.quad([W / 2, -0.4, -D], [-W / 2, -0.4, -D], [-W / 2, H, -D], [W / 2, H, -D], 0xc7ced4, [W, H]); f.quad([-W / 2, -0.4, -D + 0.3], [W / 2, -0.4, -D + 0.3], [W / 2, H, -D + 0.3], [-W / 2, H, -D + 0.3], 0x6a727a, [W, H]); for (let i = 0; i < N; i++) f.quad([P[i][0], P[i][1], -D], [P[i][0], P[i][1], 0.8], [P[i + 1][0], P[i + 1][1], 0.8], [P[i + 1][0], P[i + 1][1], -D], 0xe6eaee, [D, 6]); });
  f.as(FLOOD, 1, () => f.slab([...P].reverse(), -0.3, 0.9, 0xffffff, null)); f.slab([[W / 2, H], ...P.slice().reverse().slice(1, -1), [-W / 2, H]], -D - 0.1, -D, 0xb9c0c6, null, true); f.as(BOX, 0, () => f.panel(0, H + 1.2, 1.0, 14, 2.62, sign)); f.box(0, H - 0.4, 0.6, W, 0.7, 0.7, 0xffc93a, 'fkb');
  f.quad([-W / 2, 0.06, 0], [W / 2, 0.06, 0], [W / 2, 0.06, -D], [-W / 2, 0.06, -D], 0x8a8f96); f.as(LAMP, 0, () => { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) f.box(-15 + i * 10, H + 0.4, -6 - j * 12, 2.4, 0.15, 0.6, 0xfff4dc, 'fb'); }); for (const k of [-1, 1]) for (let j = 0; j < 2; j++) f.as(RIBS, 0, () => f.box(k * (W / 2 + 3.4 - j * 3), 0, 0.5 + j * 0.3, 6.4, H - 0.2, 0.2, 0xb4bcc4, 'fk'));
}
function warehouse(f, w = 40, sign) {
  const D = 26, H = 8; f.as(RIBS, 0, () => f.box(0, -0.4, -D / 2, w, H + 0.4, D, 0xe4e4e0, 'fklr')); f.box(0, H, -D / 2, w + 0.4, 0.5, D + 0.4, 0xb8bcc0); f.as(FLOOD, 1, () => f.box(0, H - 1.7, -D / 2, w + 0.1, 1.2, D + 0.1, 0xffffff, 'fklr')); f.box(0, 0, 0.9, w - 3, 1.1, 1.8, 0x8a8f96, 'flrt'); const n = Math.floor(w / 6);
  for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * (w / n); f.box(x, 1.1, 0.06, 3.4, 3.6, 0.12, i % 3 ? 0x5a626a : 0x2a3038, 'f'); for (const k of [-1, 1]) f.box(x + k * 1.9, 0.3, 1.85, 0.3, 0.8, 0.3, 0xffc93a, 'fklrt'); f.as(LAMP, 0, () => f.box(x, 5.1, 0.3, 0.5, 0.2, 0.4, 0xffe2a8, 'fb')); } f.as(BOX, 0, () => f.panel(-w * 0.2, H - 2.0, 0.12, 9, 1.7, sign)); for (const x of [-0.3, 0.25]) f.box(w * x, H + 0.5, -D * 0.5, 3, 1.4, 2.4, 0xa8b0b6);
}
/** The airport hotel: two leaning slabs of balconies and a neon name on the roof. */
function hotel(f) {
  const fl = 11, h = 3.3;
  for (const [x, w, n, z] of [[-9, 20, 5, 0], [10, 18, 4, -3]]) { const F = x < 0 ? fl : fl - 3, H = 5 + F * h; f.as(FLOOD, 0, () => f.box(x, -0.4, z - 7, w, H + 0.4, 14, x < 0 ? 0xf7e3d2 : 0xbfe3e0, 'fklr')); f.box(x, H, z - 7, w + 0.8, 0.8, 14.8, 0xffffff); for (let j = 0; j < F; j++) { const y = 5 + j * h; f.glass(x, y + 0.3, z + 0.04, w - 1, 2.4, 'win2', n, 1); f.box(x, y - 0.1, z + 0.75, w + 0.3, 0.2, 1.5, 0xffffff, 'flrtb'); f.as(FLOOD, 0, () => f.box(x, y + 0.1, z + 1.46, w + 0.3, 0.75, 0.06, x < 0 ? 0xf5a48c : 0x4fb8b4, 'fk')); f.glass(x, y + 0.5, z - 14.04, w - 2, 1.8, 'win', n, 1, Math.PI); for (const k of [-1, 1]) f.glass(x + k * (w / 2 + 0.04), y + 0.5, z - 7, 4, 1.9, 'win', 2, 1, k * Math.PI / 2); if (j % 2 === 0) f.as(NEON, 0, () => f.box(x, y - 0.16, z + 1.53, w + 0.3, 0.09, 0.05, x < 0 ? 0xff5ab0 : 0x3fe8ff, 'f')); } }
  f.glass(0, 0.3, 1.2, 36, 4.0, 'curtain', 9, 1); f.box(0, 4.4, 3.2, 40, 0.6, 9, 0xffffff, 'fklrtb'); f.as(LAMP, 0, () => { for (let i = 0; i < 8; i++) f.box(-14 + i * 4, 4.34, 5, 0.6, 0.08, 0.6, 0xffe8c0, 'b'); }); for (const x of [-16, -6, 6, 16]) f.cyl(x, 0, 7, 0.4, 0.3, 4.4, 0x4fb8b4, 8, false);
  const T = 5 + fl * h + 0.8; f.as(BOX, 0, () => { f.panel(-9, T + 0.7, 0.2, 18, 3.4, AIR[0]); f.panel(-9, T + 0.7, -0.2, 18, 3.4, AIR[0], 0xffffff, Math.PI); }); for (let i = 0; i < 5; i++) f.box(-17 + i * 4, T, 0, 0.2, 4, 0.2, 0x4a4a55, 'fklr');
}
/** A two-storey motel round a pool, with its sign on a mast. */
function motel(f) {
  flats(f, 2, 34); f.at(20, 0, 8, -Math.PI / 2, () => flats(f, 2, 20)); f.box(4, 0, 9, 11, 0.12, 6, 0xf0e8dc, 'fklrt'); f.as(LAMP, 0, () => f.disc(4, 0.16, 9, 4.6, 0x3fd8e8, 14, 2.2));
  for (const x of [-1, 9]) { f.cyl(x, 0, 12, 0.04, 0.04, 2.4, 0xe8e2d8, 5, false); f.cyl(x, 2.1, 12, 1.3, 0.05, 0.6, x < 0 ? 0xff5a8a : 0xffd23a, 8, false); }
  for (const k of [-1.2, 1.2]) f.box(-15 + k, 0, 11, 0.35, 9, 0.35, 0x2a9aa0); f.box(-15, 6.2, 11, 9.4, 2.2, 0.5, 0x1a1424, 'fklrtb'); f.as(BOX, 0, () => { f.panel(-15, 6.35, 11.28, 9, 1.7, AIR[1]); f.panel(-15, 6.35, 10.72, 9, 1.7, AIR[1], 0xffffff, Math.PI); f.panel(-15, 1.2, 11.28, 1.9, 4.6, 'blade8'); }); for (let i = 0; i < 7; i++) f.as(NEON, 0, () => f.box(-18 + i, 8.6 + Math.sin(i / 6 * Math.PI) * 1.4, 11, 0.32, 0.32, 0.32, i % 2 ? 0xffd23a : 0xff5a5a));
}
const garage = (f) => { for (let j = 0; j < 5; j++) { f.box(0, j * 3.2, -16, 56, 0.4, 32, 0xcfc8c0, 'fklrtb'); f.as(FLOOD, 0, () => f.box(0, j * 3.2 + 0.4, 0, 56, 0.9, 0.2, j % 2 ? 0xf5a48c : 0xffe0b0, 'fkt')); f.as(LAMP, 0, () => { for (let i = 0; i < 9; i++) f.box(-24 + i * 6, j * 3.2 + 2.9, -4, 1.6, 0.1, 0.3, 0xe8f4ff, 'fb'); }); for (let i = 0; i < 8; i++) f.box(-28 + i * 8, j * 3.2, 0, 0.6, 3.2, 0.7, 0xd8d0c8, 'fklr'); } f.box(0, 0, -31, 56, 16, 0.4, 0x8a8480, 'fk'); f.box(-25, 0, -6, 5, 20, 6, 0xf5a48c); };
const fuelTruck = (f) => { f.at(0, 1.55, -0.8, 0, () => f.cyl(0, -3.2, 0, 1.15, 1.15, 6.4, 0xf2f4f6, 12), 1, Math.PI / 2); f.as(FLOOD, 0, () => f.box(0, 1.35, -0.8, 2.36, 0.45, 5.6, 0xff7a1a, 'lr')); f.box(0, 0.5, 0.4, 2.2, 0.3, 9, 0x2a2d34, 'fklr'); f.box(0, 0.6, 3.7, 2.3, 1.9, 1.9, 0xff7a1a); f.box(0, 1.6, 3.75, 2.34, 0.75, 1.86, 0x1c2a38, 'flr'); for (const z of [3.5, -1.4, -2.7]) for (const k of [-1, 1]) f.box(k * 0.98, 0, z, 0.35, 0.95, 0.95, 0x17171b); f.as(NEON, 0, () => f.box(0, 2.55, 3.9, 0.5, 0.16, 0.2, 0xffa020)); };
const bags = (f) => { for (let i = 0; i < 4; i++) { const z = -i * 3.3; f.box(0, 0.4, z, 1.5, 0.15, 2.7, i ? 0x4a525c : 0xffc93a); for (const k of [-1, 1]) for (const q of [-0.9, 0.9]) f.box(k * 0.65, 0, z + q, 0.2, 0.42, 0.42, 0x17171b); if (i) { f.box(0, 1.95, z, 1.6, 0.1, 2.8, 0x2fb5b0, 'fklrtb'); for (let j = 0; j < 5; j++) f.box((j % 2 - 0.5) * 0.6, 0.55 + (j >> 2) * 0.42, z - 0.8 + (j % 3) * 0.7, 0.55, 0.4, 0.62, [0xc8303a, 0x2a4a8a, 0x3a3a42, 0xb8864a, 0x2f7a5a][(i + j) % 5]); for (const k of [-1, 1]) f.box(k * 0.75, 0.5, z - 1.3, 0.06, 1.5, 0.06, 0x9aa2aa); } else { f.box(0, 0.55, z + 0.3, 1.4, 0.5, 1.6, 0xffc93a); f.box(0, 0.6, z - 0.7, 1.2, 0.8, 0.3, 0x2a2d34); } } };
const box20 = (f) => { f.as(RIBS, 1, () => f.box(0, 0, 0, 6.1, 2.6, 2.44, 0xffffff)); };
const tanks = (f) => { for (const [x, z, r] of [[-13, -8, 6.5], [2, -8, 6.5], [15, -7, 4.6]]) { f.cyl(x, 0, z, r, r, 8.5, 0xf4f2ee, 18, false); f.cyl(x, 8.5, z, r, 0.4, 1.1, 0xdcd8d2, 18); f.as(FLOOD, 0, () => f.cyl(x, 6.4, z, r + 0.04, r + 0.04, 1.0, 0xff7a1a, 18, false)); f.tube([[x + r * 0.7, 0, z + r * 0.75], [x + r * 0.2, 8.6, z + r * 1.02]], 0.12, 0x8a929a, 4); } f.box(0, 0, 0.6, 42, 0.9, 0.3, 0xb8b0a8); f.tube([[-20, 0.6, -0.4], [20, 0.6, -0.4]], 0.18, 0x9aa2aa, 6); };
const windsock = (f) => { f.cyl(0, 0, 0, 0.09, 0.06, 6.5, 0xf4f4f4, 6); for (let i = 0; i < 5; i++) f.at(0, 6.3 - i * 0.07, 0.2 + i * 0.72, 0, () => f.cyl(0, 0, 0, 0.44 - i * 0.05, 0.39 - i * 0.05, 0.72, i % 2 ? 0xffffff : 0xff6a1a, 8, false), 1, Math.PI / 2 + 0.1); };
/** A steel frame carrying a bar of approach lamps, h high. */
const lampBar = (f, h) => { for (const k of [-1, 1]) f.tube([[k * 1.5, -0.3, 0], [k * 0.9, h, 0]], 0.09, 0xff7a1a, 4); for (let y = 1.5; y < h; y += 2) f.tube([[-1.4 + (y / h) * 0.5, y, 0], [1.3 - (y / h) * 0.5, y + 1.4, 0]], 0.05, 0xf4f4f4, 4); f.box(0, h, 0, 8, 0.16, 0.2, 0xf4f4f4, 'fklrtb'); f.as(LAMP, 0, () => { for (let i = -3; i <= 3; i++) f.box(i * 1.25, h + 0.16, 0, 0.36, 0.34, 0.36, 0xfff0d0); }); };

export class Airport {
  constructor(w) {
    this.w = w; const fj = (o) => forge(jet, o), T = CELLS;
    this.jets = [0, 1, 2, 3].map((livery) => fj({ livery })); this.heavy = [fj({ L: 60, r: 2.9, span: 58, livery: 2 }), fj({ L: 64, r: 3.05, span: 60, n: 2, livery: 1 })]; this.freighter = fj({ L: 56, r: 2.8, span: 54, livery: 3, cargo: true });
    this.trainer = forge(trainer); this.old = forge(oldTimer); this.terminal = forge(terminal); this.bridge = forge(bridge); this.tower = forge((f) => { tower(f); f.ground(0.8, 2); }); this.hangars = [AIR[6], AIR[7], AIR[4]].map((s) => forge(hangar, s)); this.warehouses = [forge((f) => { warehouse(f, 42, AIR[4]); f.ground(0.8, 2); }), forge((f) => { warehouse(f, 30, AIR[9]); f.ground(0.8, 2); })];
    this.hotel = forge((f) => { hotel(f); f.ground(0.85, 2); }); this.motel = forge((f) => { motel(f); f.ground(0.85, 1.4); }); this.garage = forge(garage); this.fuel = forge(fuelTruck); this.bags = forge(bags); this.crate = forge(box20); this.tanks = forge(tanks); this.sock = forge(windsock); this.bars = [3, 6, 10].map((h) => forge(lampBar, h));
    this.back = w.x.hi ? null : forge(boxCar); // for the back rows on the lower settings
    this.cars = [forge(plainCar), forge((f) => plainCar(f, true))]; this.fence = forge((f) => chainLink(f, 8, 2.5)); this.ads = ['ad1', 'ad2', 'ad0'].map((a) => forge((f) => billboard(f, a))); this.royal = forge((f) => royalPalm(f, 11, 15, 4)); this.tree = forge((f) => tree(f, 8, 3.6, 0x2f6b3a, 1)); this.far = [forge(farHouse), forge((f) => farHouse(f, true))];
    this.hire = AIR.slice(2, 4).map((s) => forge((f) => { for (const k of [-1, 1]) f.cyl(k * 3.4, 0, -0.2, 0.22, 0.2, 6.2, 0xe8e2da, 8); f.box(0, 5.4, -0.2, 9.4, 2.2, 0.5, 0x2a2d34, 'fklrtb'); f.as(BOX, 0, () => { f.panel(0, 5.6, 0.1, 9, 1.7, s); f.panel(0, 5.6, -0.5, 9, 1.7, s, 0xffffff, Math.PI); }); f.box(-11, 0, -5, 9, 3.2, 7, 0xf6f0e8); f.box(-11, 3.2, -4.4, 10.4, 0.5, 9, 0xe01f4f); f.glass(-11, 0.4, -1.45, 8.4, 2.4, 'curtain', 3, 1); }));
    this.sign = forge((f) => { for (const k of [-1, 1]) f.cyl(k * 3, 0, -0.1, 0.12, 0.12, 6, 0x8a929a, 6); f.as(BOX, 0, () => f.panel(0, 3.1, 0.05, 7.6, 3.5, 'departures')); f.quad([3.8, 3.1, -0.02], [-3.8, 3.1, -0.02], [-3.8, 6.6, -0.02], [3.8, 6.6, -0.02], 0x8a929a); });
    this.gate = forge((f) => { f.box(0, 0, -0.6, 26, 1.2, 1.2, 0xf7e8d8); f.box(0, 1.2, -0.6, 24, 3.6, 0.7, 0x1c3f6e, 'fklrt'); f.as(BOX, 0, () => f.panel(0, 1.3, -0.2, 17.6, 3.3, AIR[5])); f.as(NEON, 0, () => { f.box(0, 4.85, -0.3, 24, 0.12, 0.12, 0x3fe8ff, 'ft'); f.box(0, 1.16, 0.02, 26, 0.1, 0.06, 0xff5ab0, 'f'); }); });
    this.flood = forge((f) => { f.cyl(0, -0.3, 0, 0.4, 0.2, 22.5, 0xc4cad0, 8, false); f.cyl(0, 22, 0, 1.9, 1.9, 0.3, 0x8a929a, 8); f.as(LAMP, 0, () => { for (let i = 0; i < 8; i++) { const a = i * 0.785; f.at(Math.sin(a) * 1.8, 22.1, Math.cos(a) * 1.8, a, () => f.box(0, 0, 0, 0.9, 0.7, 0.25, 0xfff4dc, 'flrt'), 1, 0.5); } }); });
    this.bush = forge((f) => bush(f, 0.9)); this.hedge = forge((f) => hedge(f, 7.6, 1.2, 1.3, 0x2f7a3c));
    this.mast = forge((f) => { for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) f.tube([[x * 2, -0.3, z * 2], [x * 0.8, 12.4, z * 0.8]], 0.12, 0xff6a1a, 4); for (let y = 0; y < 12; y += 3) for (const k of [-1, 1]) f.tube([[-1.9 + y * 0.1, y, k * (1.9 - y * 0.1)], [1.6 - y * 0.1, y + 3, k * (1.6 - y * 0.1)]], 0.07, 0xf4f4f4, 4); f.box(0, 12.2, 0, 2.6, 0.3, 2.6, 0xe8e8e8, 'fklrtb'); });
    this.movers(w);
  }

  /** What moves: one airliner on the way in, two on the taxiway, a fuel truck and a string of bags, and the radar. */
  movers(w) {
    const G = (this.group = new THREE.Group()), geo = (P) => { const m = new THREE.Mesh(solid(P), w.mat); G.add(m); return m; };
    w.group.add(G);
    this.lander = [geo(this.heavy[0]), geo(this.heavy[1]), geo(this.jets[0])]; this.taxi = [geo(this.jets[3]), geo(this.jets[1])]; this.trucks = [geo(this.fuel), geo(this.bags)];
    this.radar = geo(forge((f) => { f.as(FLOOD, 0, () => { for (let i = 0; i < 8; i++) { const a = (i / 7 - 0.5) * 1.5, b = a + 1.5 / 7; if (i < 7) f.sheet([Math.sin(a) * 6, -1.3, Math.cos(a) * 6 - 6], [Math.sin(b) * 6, -1.3, Math.cos(b) * 6 - 6], [Math.sin(b) * 6, 1.5, Math.cos(b) * 6 - 6.6], [Math.sin(a) * 6, 1.5, Math.cos(a) * 6 - 6.6], 0xff6a1a); } }); f.box(0, -2, -0.6, 1, 2, 1, 0xe8e8e8); f.tube([[0, -1.4, -0.4], [0, -0.6, 3]], 0.09, 0xe8e8e8, 4); }));
    const lights = []; for (const [x, y, z, h, s] of [[-3.4, 4.2, 13, 0xfff4dc, 5], [3.4, 4.2, 13, 0xfff4dc, 5], [0, 2.4, 20, 0xffffff, 4], [-29, 6.4, -9, 0xff3020, 2], [29, 6.4, -9, 0x30ff60, 2]]) { const v = bytes(h); lights.push(x, y, z, v[0] / 255, v[1] / 255, v[2] / 255, s, 0, 0); } lights.push(0, 9, -4, 1, 1, 1, 3.4, 1.1, 0);
    this.beam = w.points(lights); G.add(this.beam); this.shade = new THREE.Mesh(new THREE.PlaneGeometry(46, 62).rotateX(-Math.PI / 2), w.x.contacts); G.add(this.shade);
    G.traverse((o) => { o.frustumCulled = o !== this.beam; });
  }

  tick(time, cam) {
    const road = this.w.x.city?.byId.west; if (!road) return;
    const mid = (this.mid ||= road.toWorld(3300, -200, {})), G = this.group; G.visible = Math.hypot(cam.position.x - mid.x, cam.position.z - mid.z) < 1700; if (!G.visible) return;
    const p = (this.q ||= {}), T = 30, lap = Math.floor(time / T), t = time - lap * T;
    // in over the road on a three degree slope, down 340 m past it, then brake
    const v = 80, cross = 13, down = 340, u = (t - cross) * v, stop = 9, d = u < down ? u : (() => { const k = Math.min((u - down) / v, stop * 2.2); return down + v * k - (v / (stop * 4.4)) * k * k; })();
    road.toWorld(RUNWAY, -d, p);
    const slope = 0.074, y = d > down ? 0 : Math.max(0, (down - d) * slope - 1.2 * smooth(260, 0, down - d) * smooth(0, 60, down - d)), which = lap % 3;
    this.lander.forEach((m, i) => { m.visible = i === which; if (m.visible) { m.position.set(p.x, 3.1 + y, p.z); m.rotation.set(-0.07 * smooth(-10, 60, down + 40 - d), p.h - Math.PI / 2 + Math.PI, 0, 'YXZ'); } });
    this.beam.position.set(p.x, 3.1 + y, p.z); this.beam.rotation.y = p.h + Math.PI / 2; this.beam.visible = this.w.night.value > 0.03;
    this.shade.position.set(p.x, d < -60 ? -40 : 3.3 + (Math.abs(d) < 16 ? 0.05 : 0), p.z); this.shade.rotation.y = p.h + Math.PI / 2; this.shade.visible = this.w.night.value < 0.6 && y < 60; const k = 1 + y * 0.012; this.shade.scale.set(k, 1, k);
    // round the terminal on the taxiway
    this.taxi.forEach((m, i) => this.lapOf(road, m, time * 8 + i * 1020, GATES[0] - 30, GATES[1] + 40, 26, 172, 26)); this.trucks.forEach((m, i) => this.lapOf(road, m, time * 11 + i * 640, GATES[0] + 10, GATES[1] - 20, 8.6, 13.4, 2));
    road.toWorld(4090, -(road.wallAt(4090, -1) + 70), p); this.radar.position.set(p.x, 17.4, p.z); this.radar.rotation.y = time * 1.3;
  }
  /** Put m on a rounded rectangle beside the road: stations a to b, out0 to out1 metres from the kerb. */
  lapOf(road, m, dist, a, b, out0, out1, r) {
    const W = b - a - 2 * r, H = out1 - out0 - 2 * r, q = (Math.PI / 2) * r, P = 2 * (W + H) + 4 * q, p = this.q; let x = dist % P, s, o, h; // h: 0 heads back down the road, then turns away from it
    const legs = [[W, 0], [q, 1], [H, 0], [q, 1], [W, 0], [q, 1], [H, 0], [q, 1]]; let i = 0; while (x > legs[i][0]) { x -= legs[i][0]; i = (i + 1) % 8; } const k = i >> 1, f = x / legs[i][0];
    const c = [[b - r, out0 + r], [a + r, out0 + r], [a + r, out1 - r], [b - r, out1 - r]]; // corner centres in driving order: along out0 towards a, away, along out1 towards b, back
    if (!legs[i][1]) { const A = c[k], B = c[(k + 1) % 4], N = [[0, -1], [-1, 0], [0, 1], [1, 0]][k]; s = lerp(A[0], B[0], f) + N[0] * r; o = lerp(A[1], B[1], f) + N[1] * r; h = k * Math.PI / 2; } else { const C = c[(k + 1) % 4], t = -Math.PI / 2 - (k + f) * Math.PI / 2; s = C[0] + Math.cos(t) * r; o = C[1] + Math.sin(t) * r; h = (k + f) * Math.PI / 2; }
    road.toWorld(s, -(road.wallAt(s, -1) + o), p); m.position.set(p.x, 3.12, p.z); m.rotation.y = p.h + Math.PI - h;
  }
  dispose() { for (const m of [...this.lander, ...this.taxi, ...this.trucks, this.radar, this.beam, this.shade]) m.geometry.dispose(); this.w.group.remove(this.group); }

  fill(t, c) {
    const { road } = c, r = t.rnd, a = c.s0, b = c.s1, mid = (a + b) / 2, has = (s) => a <= s && s < b, apron = mid > GATES[0] && mid < GATES[1];
    // --- airfield side: fence and grass, then whatever this stretch holds
    for (let s = a + 4; s < b; s += 8) if (t.free(s, -1, 5, 2)) { t.put(this.fence, s, -1, 5.2, { mass: t.near }); if (mid > GATES[0]) for (const q of this.w.x.hi ? [-3, 0, 3] : [0]) t.put(this.bush, s + q, -1, 3.2 + r() * 0.8, { mass: t.near, k: 0.4 + r() * 0.35, A: pick(HOT, Math.floor(s / 96) * 0.61 % 1) }); }
    const nearRunway = Math.abs(mid - RUNWAY) < 90;
    if (apron) {
      t.strip(a, b, -1, 7, 124, -0.05, bytes(0x8b8d92), MATTE, null, 20); // concrete, then painted lines
      t.strip(a, b, -1, 25.6, 26.2, -0.02, bytes(0xffc53a), MATTE, null, 20); for (const o of [12, 40]) t.strip(a, b, -1, o, o + 0.3, -0.02, bytes(0xe8e8e8), MATTE, null, 20);
      for (const k of [40, 120]) t.put(this.terminal, a + k, -1, 106);
      for (let i = 0; i < 3; i++) {
        const s = a + 27 + i * 53, big = i === 1 && c.i % 2, o = big ? 66 : 72; t.pad(s, -1, 60, 0.4, 40, 0.13, bytes(0xffc53a)); if (r() < 0.12) continue;
        t.put(big ? this.heavy[c.i % 4 < 2 ? 0 : 1] : this.jets[Math.floor(r() * 4)], s, -1, o, { turn: Math.PI, dy: 0.08 }); t.put(this.bridge, s + 6.4, -1, 84, { dy: 0.05 }); t.contact(s, -1, o, 12, big ? 9 : 6);
        t.put(this.bags, s - 7, -1, 60, { mass: t.near, dy: 0.08, turn: r() * 3 }); if (r() < 0.6) t.put(this.fuel, s + 11, -1, 64, { mass: t.near, dy: 0.08, turn: 1.4 });
      }
      for (let s = a + 5; s < b; s += 20) for (const o of [12, 40]) t.dot(s, -1, o, 0.6, 0x2f5aff, 0.8); for (let s = a + 53; s < b; s += 80) { t.put(this.flood, s, -1, 46); for (const k of [-1.4, 0, 1.4]) t.dot(s + k, -1, 46.4, 22.6, 0xfff0d0, 1.8); }
    } else if (nearRunway) this.runway(t, c, r);
    else if (mid < GATES[0]) this.landing(t, c, r, -1); else if (mid < RUNWAY) { if (has(3390 + 60)) { t.put(this.tower, 3452, -1, 74); t.dot(3452, -1, 74, 69, 0x40ff90, 5, 0.35); t.dot(3452, -1, 74, 57, 0xffe0a0, 3); } this.sheds(t, c, r, c.i % 3); }
    else if (mid < 4260) { // the bend: antennas, tanks, radar
      if (has(4000)) t.put(this.tanks, 4000, -1, 34); if (has(4090)) { t.all.add(this.mast, ...this.where(t, c, 4090, 70)); }
      for (let s = a + 20; s < b; s += 46) if (t.free(s, -1, 20, 7)) t.put(this.trainer, s, -1, 18 + r() * 5, { turn: 0.6 + r(), A: pick(CLOTH, r()) }); if (has(3890)) t.put(this.sock, 3890, -1, 16);
    } else if (mid < 4720) { t.strip(a, b, -1, 12, 120, -0.05, bytes(0x8b8d92), MATTE, null, 20); this.sheds(t, c, r, 2, 96); for (let s = a + 34; s < b - 10; s += 82) if (t.free(s, -1, 56, 20)) { t.put(this.freighter, s, -1, 56, { turn: r() < 0.5 ? 0.5 : -0.4, dy: 0.06 }); t.contact(s, -1, 56, 14, 8); } for (let s = a + 6; s < b - 6; s += 7.2) for (let o = 0; o < 2; o++) if (r() < 0.75) for (let y = 0, n = 1 + r() * 3; y < n; y++) t.put(this.crate, s, -1, 15 + o * 3, { dy: y * 2.62 + 0.04, A: pick(PAINTS, r()) }); for (let s = a + 10; s < b; s += 40) t.dot(s, -1, 13, 9, 0xffc27a, 1.2); }
    else { // private flying: rows of little aeroplanes, and the ones that never left
      t.strip(a, b, -1, 9, 74, -0.04, bytes(0x84868a), MATTE, null, 20); for (let s = a + 7; s < b - 4; s += 13) for (let o = 17; o < 54; o += 15) if (r() < 0.78 && t.free(s, -1, o, 6)) t.put(this.trainer, s, -1, o, { turn: (o > 40 ? Math.PI : 0) + (r() - 0.5) * 0.12, dy: 0.05, A: pick(CLOTH, r()), mass: o > 25 ? t.near : t.all }); if (r() < 0.7) { const s = a + 40 + r() * 80; t.put(this.old, s, -1, 92, { turn: r() * 6, dy: 0 }); t.contact(s, -1, 92, 9, 8); } this.sheds(t, c, r, c.i % 2, 112); for (let s = a + 5; s < b; s += 16) t.dot(s, -1, 9, 0.6, 0x2f5aff, 0.9);
    }
    // far edge of the field
    if (!nearRunway) for (let s = a; s < b; s += 11) if (r() < 0.75) t.put(this.tree, s, -1, 300 + r() * 60, { k: 1 + r() * 0.6, turn: r() * 6 });
    // --- the land side
    this.landing(t, c, r, 1);
  }
  where(t, c, s, out) { const p = t.spot(s, -1, out); return [p.x - c.base.x, p.y, p.z - c.base.z]; }
  sheds(t, c, r, k, out = 62) { for (let s = c.s0 + 30; s < c.s1 - 20; s += 52) if (t.free(s, -1, out, 26) && Math.abs(s - 3452) > 48) { t.pad(s, -1, out - 22, 46, 44, 0.05, bytes(0x8b8d92)); t.put(this.hangars[(k + (s / 52 | 0)) % 3], s, -1, out, { A: pick([...HOT, ...CLOTH], r()) }); if (out < 90 && r() < 0.8) t.put(this.jets[Math.floor(r() * 4)], s, -1, out + 12, { dy: 0.1, turn: r() < 0.5 ? 0 : Math.PI }); } }

  runway(t, c, r) {
    const s = RUNWAY; if (!(c.s0 <= s && s < c.s1)) return;
    const W = 46, L = 960, o = (x) => 16 + x, white = bytes(0xf0f0f0), y = 0.09;
    t.pad(s, -1, o(L / 2), W + 14, L, 0.045, bytes(0x55565c)); t.pad(s, -1, o(L / 2), W, L, 0.065, bytes(0x2e3036)); for (const k of [-1, 1]) t.pad(s + k * (W / 2 - 1.2), -1, o(L / 2), 0.8, L - 20, y, white);
    for (let i = 0; i < 12; i++) t.pad(s + (i - 5.5) * 3.4, -1, o(26), 1.7, 30, y, white); for (let x = 84; x < L; x += 50) t.pad(s, -1, o(x), 0.9, 28, y, white); for (const x of [130, 200, 270]) for (const k of [-1, 1]) for (let i = 0; i < (x < 150 ? 3 : 2); i++) t.pad(s + k * (7 + i * 2.4), -1, o(x), 1.6, 22, y, white);
    for (let i = 0; i < 7; i++) t.pad(s, -1, o(-1 - i * 1.6), W, 0.7, y - 0.02, bytes(i % 2 ? 0xffc53a : 0x3a3c42)); // the hatched overrun
    // "27" for whoever is landing
    const seg = (x, z, w, l) => t.pad(s + x, -1, o(56 - z), w, l, y, white); for (const [x, z, w, l] of [[-4.6, 5, 5, 1.2], [-2.7, 2.6, 1.2, 5], [-4.6, 0, 5, 1.2], [-6.5, -2.6, 1.2, 5], [-4.6, -5, 5, 1.2], [4.2, 5, 5, 1.2], [6, 0, 1.2, 10]]) seg(-x, z, w, l);
    for (let x = 0; x < L; x += 30) for (const k of [-1, 1]) t.dot(s + k * (W / 2 + 1), -1, o(x), 0.7, x < 1 ? 0x40ff70 : 0xfff0d0, 1.3); for (let i = -7; i <= 7; i++) t.dot(s + i * 3.2, -1, o(3), 0.5, 0x40ff70, 1.1); for (let i = 0; i < 4; i++) t.dot(s + 38 + i * 3, -1, o(300), 1, i < 2 ? 0xffffff : 0xff3020, 2);
    // approach lamps on frames across the road, running lights towards the threshold
    for (let i = 0; i < 9; i++) { const out = 7 + i * 28; if (!t.free(s, 1, out, 5)) continue; t.put(this.bars[i < 2 ? 1 : i < 5 ? 2 : 2], s, 1, out, { ky: i < 2 ? 1 : 1 + (i - 2) * 0.07 }); const h = (i < 2 ? 6.3 : 10.3 * (1 + (i - 2) * 0.07)); for (let k = -3; k <= 3; k++) t.dot(s + k * 1.25, 1, out, h, 0xfff2dc, 1.6); t.dot(s, 1, out, h + 0.6, 0xffffff, 4, 1.6); }
    t.put(this.sock, s + 60, -1, 26); t.put(this.sign, c.s0 + 12, 1, 8, { dy: 0 });
  }

  /** Hotels, car hire, freight and long-stay parking; also the strip before the terminal. */
  landing(t, c, r, side) {
    const { road } = c, a = c.s0, b = c.s1, take = (s, out, rad) => t.free(s, side, out, rad), near = (s) => Math.abs(s - RUNWAY) < 34;
    for (let k = Math.ceil(a / 13); k * 13 < b; k++) { const s = k * 13; if (!take(s, 3, 1) || near(s)) continue; if (k % 2) t.put(this.royal, s, side, 3.4, { k: 0.85 + r() * 0.3, turn: r() * 6 }); else { const p = t.spot(s, side, 3.2), z = 0.75 + r() * 0.3; if (r() < 0.6) this.w.x.palms.add(c.slot, p.x, p.y - 0.1, p.z, r() * 6.28, z, z, z); } t.put(this.hedge, s + 6.5, side, 4.6, { mass: t.near }); for (const q of this.w.x.hi ? [2, 5, 8, 11] : [3, 9]) t.put(this.bush, s + q, side, 2.9 + r() * 0.6, { mass: t.near, k: 0.45 + r() * 0.35, A: pick(HOT, Math.floor(s / 80) * 0.37 % 1) }); }
    t.strip(a, b, side, 0.36, 2.2, 0.13, [40, 26, 34], FLOOR, CELLS.pave, 10);
    const one = side > 0 ? { 2640: ['hotel', 34, 24], 4010: ['motel', 26, 26], 4900: ['motel', 26, 26] } : { 2450: ['gate', 7, 13] };
    for (const q in one) if (a <= +q && +q < b && take(+q, one[q][1], one[q][2] * 0.7)) { t.put(this[one[q][0]], +q, side, one[q][1], { A: pick(HOT, r()), B: pick(TRIM, r()), C: pick(CLOTH, r()) }); t.contact(+q, side, one[q][1] + 4, 14, one[q][2]); }
    const used = (s, w) => Object.keys(one).some((q) => Math.abs(+q - s) < w + one[q][2] + 3);
    for (let s = a + 24; s < b - 18; s += 50) {
      if (used(s, 22) || near(s) || !take(s, 24, 16)) continue; const h = r();
      t.pad(s, side, 24, 48, 38, 0.05, [30, 26, 22], FLOOR, CELLS.lot);
      if (h < 0.42 || side < 0) { // rows of cars under a sign
        t.put(this.hire[h < 0.2 ? 0 : 1], s + 4, side, 6.5); for (let i = 0; i < 12; i++) for (let o = 0; o < 4; o++) if (r() < 0.82) t.put((r() < 0.25 ? this.cars[1] : 0) || (o > 0 && this.back) || this.cars[0], s - 21 + i * 3.4, side, 16 + o * 7, { mass: t.near, dy: 0.07, turn: o % 2 ? Math.PI : 0, A: pick(PAINTS, r()) }); for (const x of [-14, 0, 14]) t.dot(s + x, side, 26, 8, 0xe8f2ff, 1.2);
      } else if (h < 0.75) { t.put(this.warehouses[r() < 0.5 ? 0 : 1], s, side, 26, { A: pick(HOT, r()) }); for (let i = 0; i < 3; i++) t.dot(s - 14 + i * 14, side, 24, 5.4, 0xffd8a0, 1); }
      else { t.put(this.garage, s, side, 34, { k: 0.8 }); } if (r() < 0.35) t.put(pick(this.ads, r()), s + 23, side, 8, { turn: side * 0.55 });
    }
    for (let o = 72; o < 330; o += 40 + o * 0.1) for (let s = a + r() * 14; s < b; s += 24 + r() * 18) { if (near(s) && side > 0) continue; if (side < 0 && o > 72) break; if (!take(s, o, 14)) continue; const h = r(); if (h < 0.3) t.put(this.warehouses[r() < 0.5 ? 0 : 1], s, side, o, { A: pick(HOT, r()), turn: r() < 0.5 ? 0 : 1.57 }); else if (h < 0.6) t.put(this.far[r() < 0.5 ? 0 : 1], s, side, o, { A: pick(PALE, r()), B: pick(ROOFS, r()) }); else for (let q = 0; q < 3; q++) t.put(this.tree, s + r() * 12, side, o + r() * 10, { k: 0.8 + r() * 0.6, turn: r() * 6 }); }
  }
}
