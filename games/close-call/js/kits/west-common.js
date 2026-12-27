// Models more than one western district uses: houses, trees, old cars, people, poles and wires, fences, signs.
import { hash } from '../util.js';
import { CELLS } from './west-atlas.js';
import { BOX, FLOOD, GLASS, LAMP, MATTE, NEON, RIBS, blend, bytes, forge, shadeOf } from './west-forge.js';

export const HOT = [0xff6f61, 0xffb52e, 0x23b5a8, 0xf25c8a, 0x86cc55, 0xf7d154, 0x4a9de0, 0xe8742c, 0xb57edc, 0xffeed6].map(bytes);
export const PALE = [0xffc9b8, 0xbfe8dc, 0xffe6a8, 0xc9dcf7, 0xf9d3e2, 0xe3f0c4, 0xfff4e4, 0xd9cdf2, 0xffd2a0].map(bytes);
export const TRIM = [0xffffff, 0xfff4dc, 0x1f6f78, 0x7a2f3a, 0x2f4f8a, 0xfff0a8, 0x3b2a4a].map(bytes);
export const CLOTH = [0xe0303a, 0x1f8a5a, 0x1c5fb0, 0xf08a1c, 0x7a3fa0, 0x12939a].map(bytes);
export const ROOFS = [0xc4552e, 0xb0472a, 0xd06a3a, 0x9a5240, 0x8f8f96, 0xd9d4cc, 0x5f7f86].map(bytes);
export const PAINTS = [0x2fb5b0, 0xe8494a, 0xf6e7c8, 0xf5b1c4, 0x2a5fa8, 0xffc53a, 0x1d1f26, 0x8fd3a8, 0xf07c2e, 0x9a1f2c].map(bytes);
export const pick = (list, h) => list[Math.floor(h * list.length) % list.length];
const WOOD = 0x6b4a34, TAR = 0x1b1c22, CHROME = 0xcfd6de, SKIN = [0xc98d68, 0x8a5a3c, 0xe0ac86];
/** A green (or any colour) as a slot tint in bytes. */
export const tint = bytes;

// ---------------------------------------------------------------- people

/** A small figure. pose: stand, sit, wave. Shirt takes slot 1, trousers slot 2. */
export function person(f, x, y, z, ry, pose = 'stand', skin = 0, hat = 0) {
  const s = SKIN[skin % 3], sit = pose === 'sit';
  f.at(x, y, z, ry, () => {
    const h = sit ? 0.46 : 0.84;
    f.as(MATTE, 2, () => { for (const k of [-0.1, 0.1]) if (sit) { f.box(k, h - 0.1, 0.2, 0.15, 0.15, 0.46, 0xffffff); f.box(k, 0, 0.4, 0.13, h, 0.14, 0xffffff, 'fklr'); } else f.box(k, 0.06, 0, 0.15, h, 0.17, 0xffffff, 'fklr'); });
    if (!f.low) for (const k of [-0.1, 0.1]) f.box(k, 0, sit ? 0.45 : 0.04, 0.14, 0.09, 0.26, 0x221a20, 'fklrt');
    f.as(MATTE, 1, () => { f.cyl(0, h, 0, 0.2, 0.235, 0.52, 0xffffff, 7); });
    const S = h + 0.5, arm = (k, to) => { if (f.low) { f.as(MATTE, 1, () => f.tube([[k * 0.22, S - 0.04, 0], to], 0.062, 0xffffff, 3, 0.04)); return; } const e = [k * 0.27, S - 0.27, 0.02 + (sit ? 0.12 : 0)]; f.as(MATTE, 1, () => f.tube([[k * 0.22, S - 0.04, 0], e], 0.062, 0xffffff, 4)); f.tube([e, to], 0.047, s, 4); };
    arm(-1, sit ? [-0.16, h + 0.32, 0.46] : [-0.27, h - 0.06, 0.1]); arm(1, pose === 'wave' ? [0.38, S + 0.32, 0.1] : sit ? [0.16, h + 0.32, 0.46] : [0.27, h - 0.06, 0.1]);
    if (!f.low) f.cyl(0, S, 0, 0.06, 0.06, 0.1, s, 5, false); f.ball(0, S + 0.21, 0.015, 0.115, 0.14, 0.125, s, 7, 4);
    if (hat) { f.cyl(0, S + 0.27, 0, 0.23, 0.22, 0.02, 0xf6ead0, 9); f.cyl(0, S + 0.28, 0, 0.13, 0.11, 0.12, 0xf6ead0, 8); f.cyl(0, S + 0.28, 0, 0.135, 0.13, 0.035, 0x2a1c1c, 8, false); } else f.ball(0, S + 0.27, -0.025, 0.122, 0.1, 0.125, [0x20160f, 0x50321c, 0xc8c2ba][skin % 3], 7, 3);
  });
}

// ---------------------------------------------------------------- cars

const ring = (z, w, y0, y1, crown) => [[w - 0.13, y0, z], [w, y0 + 0.2, z], [w, y1 - 0.1, z], [w - 0.09, y1, z], [w * 0.5, y1 + crown, z], [-w * 0.5, y1 + crown, z], [-w + 0.09, y1, z], [-w, y1 - 0.1, z], [-w, y0 + 0.2, z], [-w + 0.13, y0, z]];
const cap = (f, r, hex, back) => { for (let i = 1; i + 1 < r.length; i++) back ? f.tri(r[0], r[i + 1], r[i], hex) : f.tri(r[0], r[i], r[i + 1], hex); };
/** A glasshouse: floor and roof rectangles [half width, z back, z front] at two heights. */
function cabin(f, y0, y1, a, b, roof, glass = 0x1a2733) {
  const p = (q, y) => [[q[0], y, q[2]], [q[0], y, q[1]], [-q[0], y, q[1]], [-q[0], y, q[2]]], A = p(a, y0), B = p(b, y1);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; f.quad(A[i], A[j], B[j], B[i], glass); }
  // pillars along the corners, then the roof
  if (!f.low) for (let i = 0; i < 4; i++) f.tube([A[i], B[i]], 0.05, roof, 4);
  f.as(f.kind, 1, () => { const R = (y, k) => [[b[0] * k, y, b[2] * k], [b[0] * k, y, b[1] * k], [-b[0] * k, y, b[1] * k], [-b[0] * k, y, b[2] * k]], L = R(y1, 1.03), M = R(y1 + 0.07, 0.92); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; f.quad(L[i], L[j], M[j], M[i], roof); } f.quad(M[0], M[1], M[2], M[3], roof); });
}
const wheels = (f, w, at, r = 0.36, white = true) => { if (f.low) { for (const z of at) for (const k of [-1, 1]) { f.box(k * (w - 0.11), 0, z, 0.22, r * 1.9, r * 1.9, 0x121217, k > 0 ? 'fkr' : 'fkl'); f.at(k * (w + 0.012), r, z, 0, () => f.disc(0, 0, 0, r * 0.62, 0xe8e6e0, 10), 1, 0, -k * Math.PI / 2); } return; } for (const z of at) for (const k of [-1, 1]) f.at(k * (w - 0.11), r, z, 0, () => { f.at(0, 0, 0, 0, () => { f.cyl(0, -0.11, 0, r, r, 0.22, 0x121217, 12, false); f.disc(0, 0.112, 0, r, white ? 0xf2efe6 : 0x121217, 12); f.disc(0, 0.12, 0, r * 0.72, 0x17171c, 12); f.disc(0, 0.128, 0, r * 0.5, CHROME, 10); }, 1, 0, -k * Math.PI / 2); }); };
/** A big old American car, 5.4 m, nose at +z. Paint takes slot 1. type: hardtop, open, wagon, truck. */
export function oldCar(f, type = 'hardtop') {
  const fins = type === 'hardtop' || type === 'open', truck = type === 'truck';
  const Z = truck ? [[-2.6, 0.9, 0.5, 0.95, 0], [-0.4, 0.93, 0.42, 0.98, 0], [0.8, 0.94, 0.4, 1.02, 0.06], [2.0, 0.92, 0.42, 0.98, 0.1], [2.55, 0.86, 0.46, 0.9, 0.05]]
    : [[-2.72, 0.86, 0.5, fins ? 0.9 : 0.86, 0], [-2.2, 0.95, 0.42, 0.9, 0.03], [-0.9, 0.97, 0.36, 0.9, 0.03], [0.7, 0.97, 0.36, 0.92, 0.04], [1.9, 0.95, 0.38, 0.9, 0.07], [2.5, 0.9, 0.42, 0.84, 0.05], [2.7, 0.8, 0.48, 0.76, 0.02]];
  const R = (f.low ? Z.filter((_, i) => i === 0 || i === Z.length - 1 || i % 3 === 1) : Z).map((z) => ring(...z));
  f.as(MATTE, 1, () => { f.loft(R, 0xffffff); cap(f, R.at(-1), 0xf0f0f0); cap(f, R[0], 0xe6e6e6, true); });
  if (fins) for (const k of [-1, 1]) f.as(MATTE, 1, () => { const p = [[k * 0.9, 0.86, -0.7], [k * 0.93, 1.16, -2.75], [k * 0.93, 0.8, -2.8], [k * 0.94, 0.8, -0.8]]; f.sheet(p[0], p[1], p[2], p[3], 0xffffff); f.sheet(p[0], p[1], [k * 0.78, 0.92, -2.72], [k * 0.78, 0.9, -0.8], 0xf0f0f0); });
  if (truck) { cabin(f, 1.0, 1.62, [0.84, -0.55, 0.95], [0.7, -0.4, 0.6], 0xffffff); f.box(0, 0.86, -1.6, 1.62, 0.12, 1.9, 0x5a4636, 't'); for (const k of [-1, 1]) f.as(MATTE, 1, () => f.box(k * 0.86, 0.9, -1.6, 0.09, 0.42, 2.0, 0xffffff)); f.as(MATTE, 1, () => f.box(0, 0.9, -2.56, 1.7, 0.4, 0.08, 0xffffff)); }
  else if (type === 'open') { f.box(0, 0.92, -0.4, 1.6, 0.02, 1.9, 0x7a1f26, 't'); for (const z of [-0.9, 0.05]) f.box(0, 0.9, z, 1.5, 0.36, 0.26, 0xf4ead8); f.quad([0.78, 0.92, 0.62], [-0.78, 0.92, 0.62], [-0.68, 1.32, 0.34], [0.68, 1.32, 0.34], 0x8fb0bc); f.tube([[0.78, 0.92, 0.62], [0.68, 1.34, 0.34], [-0.68, 1.34, 0.34], [-0.78, 0.92, 0.62]], 0.03, CHROME, 4); f.ball(0, 0.98, -1.35, 0.78, 0.16, 0.3, 0xf4ead8, 8, 3); }
  else cabin(f, 0.93, 1.42, type === 'wagon' ? [0.86, -2.5, 0.86] : [0.86, -1.5, 0.86], type === 'wagon' ? [0.72, -2.3, 0.35] : [0.7, -1.05, 0.3], 0xffffff);
  if (type === 'wagon') for (const k of [-1, 1]) f.box(k * 0.965, 0.52, -0.6, 0.03, 0.26, 3.6, 0x9a6a3c, 'lr');
  if (f.low) { for (const z of [2.76, -2.8]) f.box(0, 0.36, z, 1.84, 0.18, 0.1, CHROME, z > 0 ? 'ft' : 'kt'); for (const k of [-1, 1]) { f.box(k * 0.68, 0.6, truck ? 2.57 : 2.72, 0.24, 0.22, 0.03, 0xfff2cc, 'f'); f.box(k * 0.78, 0.7, -2.8, 0.16, 0.2, 0.03, 0xc21a1a, 'k'); } wheels(f, 0.97, truck ? [-1.6, 1.65] : [-1.65, 1.7]); return; }
  // chrome: bumpers, side strip, grille, lamps
  for (const [z, w] of [[2.78, 1.78], [-2.82, 1.82]]) { f.tube([[-w / 2, 0.46, z - Math.sign(z) * 0.2], [-w / 2 + 0.2, 0.45, z], [w / 2 - 0.2, 0.45, z], [w / 2, 0.46, z - Math.sign(z) * 0.2]], 0.085, CHROME, 5); }
  for (const k of [-1, 1]) f.box(k * 0.975, 0.66, -0.1, 0.025, 0.045, 4.4, CHROME, 'lrt');
  f.box(0, 0.54, truck ? 2.56 : 2.7, 1.15, 0.2, 0.04, 0x40464e, 'ft'); for (let i = -4; i <= 4; i++) f.box(i * 0.13, 0.54, truck ? 2.58 : 2.72, 0.02, 0.2, 0.03, CHROME, 'f');
  for (const k of [-1, 1]) { f.at(k * 0.68, 0.7, truck ? 2.55 : 2.66, 0, () => f.as(LAMP, 0, () => f.disc(0, 0.03, 0, 0.12, 0xfff2cc, 8)), 1, Math.PI / 2); f.as(MATTE, 0, () => f.box(k * 0.78, fins ? 0.84 : 0.66, -2.79, 0.14, 0.2, 0.06, 0xc21a1a, 'klrt')); }
  wheels(f, 0.97, truck ? [-1.6, 1.65] : [-1.65, 1.7]);
}
/** A plain modern car or van for far-off car parks: few triangles, slot 1. */
export function plainCar(f, van = false) {
  const h = van ? 1.05 : 0.72, R = [[-2.2, 0.8, 0.3, h - 0.06, 0], [-2.0, 0.88, 0.26, h, 0.03], [1.6, 0.88, 0.26, h, 0.04], [2.15, 0.78, 0.32, h - 0.16, 0]].filter((_, i) => !f.low || i % 2 === 0 || i === 3).map((z) => ring(...z));
  f.as(MATTE, 1, () => { f.loft(R, 0xffffff); cap(f, R.at(-1), 0xe8e8e8); cap(f, R[0], 0xdddddd, true); });
  cabin(f, h, van ? 1.85 : 1.36, van ? [0.8, -2.0, 1.3] : [0.78, -1.6, 0.95], van ? [0.72, -1.9, 0.75] : [0.62, -1.0, 0.3], 0xffffff);
  for (const z of [-1.35, 1.35]) for (const k of [-1, 1]) f.box(k * 0.8, 0, z, 0.2, 0.6, 0.62, 0x131318, f.low ? 'fk' + (k > 0 ? 'r' : 'l') : 'fklr');
  for (const k of [-1, 1]) { f.box(k * 0.6, h - 0.28, -2.21, 0.34, 0.13, 0.04, 0xb81818, 'k'); f.box(k * 0.6, h - 0.32, 2.16, 0.3, 0.12, 0.04, 0xf0f2f4, 'f'); }
}

/** A car for the back rows of a car park on the lower settings: twenty triangles. */
export function boxCar(f) {
  f.as(MATTE, 1, () => f.box(0, 0.28, 0, 1.76, 0.5, 4.4, 0xffffff)); const A = [[0.8, 0.95], [0.8, -1.7], [-0.8, -1.7], [-0.8, 0.95]], B = [[0.64, 0.3], [0.64, -1.1], [-0.64, -1.1], [-0.64, 0.3]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; f.quad([A[i][0], 0.78, A[i][1]], [A[j][0], 0.78, A[j][1]], [B[j][0], 1.36, B[j][1]], [B[i][0], 1.36, B[i][1]], 0x1a2733); } f.as(MATTE, 1, () => f.quad([-0.64, 1.36, 0.3], [0.64, 1.36, 0.3], [0.64, 1.36, -1.1], [-0.64, 1.36, -1.1], 0xf4f4f4)); f.box(0, 0.02, 0, 1.6, 0.3, 3.4, 0x131318, 'fklr');
}

// ---------------------------------------------------------------- plants

/** A broad-leaved tree about h tall. lumps: how many balls of leaves. */
export function tree(f, h, r, leaf, lumps = 4, trunk = 0x5a4334, blossom = 0) {
  if (f.low) lumps = Math.min(lumps, 3);
  const y = h - r * 0.9, R = f.r;
  f.tube([[0, -0.2, 0], [0.12 * r, y * 0.5, 0.05], [0, y, 0]], 0.09 * r + 0.06, trunk, 5, 0.05 * r + 0.03);
  if (lumps > 2) for (const k of [-1, 1]) f.tube([[0.06 * r, y * 0.55, 0], [k * r * 0.45, y * 0.95, k * 0.2 * r]], 0.05 * r + 0.03, trunk, 4, 0.03);
  for (let i = 0; i < lumps; i++) { const a = i * 2.4, d = lumps > 1 ? r * (i ? 0.5 : 0) : 0, s = lumps > 1 ? 0.66 + R() * 0.16 : 1; f.ball(Math.cos(a) * d, y + (i ? 0 : r * 0.28) + (R() - 0.5) * r * 0.2, Math.sin(a) * d, r * s, r * s * 0.68, r * s, i % 2 ? leaf : blend(leaf, 0xa8c060, 0.16), 8, 4, 0.42, 0.24); }
  if (blossom) for (let i = 0; i < (f.low ? 3 : lumps + 2); i++) { const a = i * 2.4 + 0.5, d = r * (i ? 0.62 : 0.05); f.ball(Math.cos(a) * d, y + r * (i ? 0.26 : 0.6), Math.sin(a) * d, r * 0.5, r * 0.3, r * 0.5, i % 2 ? blossom : shadeOf(blossom, 0.72), 7, 3, 0.55, 0.35); }
}
/** A royal palm: smooth grey trunk, green neck, feathery head. */
export function royalPalm(f, h = 13, fronds = 13, parts = 4) {
  if (f.low) { fronds = Math.min(fronds, 10); parts = Math.min(parts, 2); }
  const T = [[0, -0.2, 0], [0, h * 0.25, 0], [0.05, h * 0.6, 0], [0.08, h * 0.84, 0]], r = [0.3, 0.24, 0.27, 0.17];
  for (let i = 0; i < 3; i++) f.tube([T[i], T[i + 1]], r[i], i % 2 ? 0xbdb6a8 : 0xaaa398, 8, r[i + 1]);
  f.tube([T[3], [0.08, h, 0]], 0.17, 0x4f8f3c, 7, 0.09);
  for (let i = 0; i < fronds; i++) {
    const a = i * 2.39996, up = 1 - i / fronds, L = 3.1 + (i % 3) * 0.35, c = Math.cos(a), s = Math.sin(a), col = blend(0x2f7a38, 0x86c04e, up * 0.75);
    const P = (u, w) => { const dx = L * Math.sin(u * 1.35) * (0.75 + 0.3 * (1 - up)), y = h - 0.1 + u * (0.4 + 2.2 * up) - 2.7 * u * u * (1.15 - 0.45 * up) - Math.abs(w) * 0.5; return [0.08 + c * dx - s * w, y, s * dx + c * w]; };
    for (let k = 0; k < parts; k++) { const u = k / parts, v = (k + 1) / parts, w0 = 0.1 + 0.36 * Math.sin(Math.PI * Math.min(1, u + 0.12)), w1 = v === 1 ? 0.03 : 0.1 + 0.36 * Math.sin(Math.PI * Math.min(1, v + 0.12)); for (const q of [-1, 1]) f.sheet(P(u, 0), P(u, q * w0), P(v, q * w1), P(v, 0), k ? col : shadeOf(col, 0.7)); }
  }
}
export const hedge = (f, w, h, d, leaf) => { const n = Math.max(1, Math.round(w / (f.low ? 2.2 : 1.3))); for (let i = 0; i < n; i++) f.ball(-w / 2 + (w * (i + 0.5)) / n, h * 0.45, 0, w / n * 0.62, h * 0.6, d * 0.6, i % 2 ? leaf : shadeOf(leaf, 1.25), 6, 4, 0.4, 0.2); };
/** Bougainvillea and other bright bushes: leaves with a cap of colour in slot 1. */
export const bush = (f, r) => { if (f.low) { f.ball(0, r * 0.4, 0, r, r * 0.8, r, 0x2f6b3a, 6, 4, 0.4, 0.25); f.as(MATTE, 1, () => { for (const k of [-1, 1]) f.ball(k * r * 0.35, r * 0.74, k * r * 0.2, r * 0.6, r * 0.44, r * 0.6, 0xffffff, 6, 3, 0.7, 0.3); }); return; } f.ball(0, r * 0.4, 0, r, r * 0.8, r, 0x2f6b3a, 7, 4, 0.4, 0.25); f.as(MATTE, 1, () => { for (let i = 0; i < 5; i++) { const a = i * 1.3; f.ball(Math.cos(a) * r * 0.5, r * 0.78, Math.sin(a) * r * 0.5, r * 0.5, r * 0.36, r * 0.5, 0xffffff, 5, 3, 0.7, 0.3); } }); };

// ---------------------------------------------------------------- houses

/**
 * A one-storey bungalow: walls slot 1, roof slot 2, shutters and door slot 3. Front door towards +z, front wall at z = 0.
 * kind 0 gable with a porch, 1 hipped L with a car port, 2 flat modern roof, 3 long ranch house
 */
export function bungalow(f, kind) {
  f.roof = 2;
  const W = [11, 14, 12.5, 17][kind], D = [9, 10, 9, 9][kind], H = 3.1;
  f.as(FLOOD, 1, () => { f.box(0, -0.4, -D / 2, W, H + 0.4, D, 0xffffff); if (kind === 1) f.box(-W / 2 + 2.6, -0.4, 1.5, 5.2, H + 0.4, 3, 0xffffff, 'flr'); });
  f.box(0, -0.4, -D / 2 + 0.02, W + 0.08, 0.75, D + 0.1, 0xd8cfc6);
  const win = (x, z, w = 1.5, cell = 'win', ry = 0) => { f.glass(x, 1.0, z + 0.03, w, 1.25, cell, 1, 1, ry, 0xffffff); if (!ry) f.as(MATTE, 3, () => { for (const k of [-1, 1]) f.box(x + k * (w / 2 + 0.26), 0.95, z, 0.4, 1.36, 0.07, 0xffffff, 'flrtb'); }); };
  const door = (x, z) => { f.as(MATTE, 3, () => f.box(x, 0, z, 1.0, 2.15, 0.08, 0xffffff)); f.box(x, 2.15, z, 1.2, 0.1, 0.12, 0xffffff); f.box(x, 0, z + 0.6, 1.7, 0.14, 1.2, 0xc9beb4); f.as(LAMP, 0, () => f.box(x + 0.85, 1.9, z + 0.04, 0.16, 0.26, 0.14, 0xffdf9a)); };
  if (kind === 0) {
    f.gable(0, H, -D / 2, W, 2.0, D, 0xffffff, 0xf4ece4, 0.55); door(0.4, 0.02); win(-3, 0); win(3.6, 0, 1.7);
    // porch: its own little gable on two posts
    f.at(0.4, 0, 1.1, 0, () => { f.box(0, 0, 0, 3.6, 0.16, 2.2, 0xcfc4b8); for (const k of [-1.55, 1.55]) f.box(k, 0.1, 0.9, 0.2, 2.55, 0.2, 0xffffff, 'fklr'); }); f.at(0.4, 0, 0, Math.PI / 2, () => f.gable(-1.1, 2.65, 0, 2.4, 1.0, 3.9, 0xffffff, 0xf4ece4, 0.12));
  } else if (kind === 1) { f.hip(0, H, -D / 2, W, 2.1, D, 0xffffff, 0.6); f.hip(-W / 2 + 2.6, H, 0.4, 5.2, 1.5, 5.2, 0xffffff, 0.6); win(-W / 2 + 2.6, 3, 2.3, 'win2'); door(0.6, 0.02); win(3.3, 0, 1.4); f.box(W / 2 - 1.6, H - 0.12, 1.4, 4.4, 0.16, 3.2, 0xf0e8de, 'fklrtb'); for (const k of [0.3, 3.4]) f.cyl(W / 2 - 0.1 - k, 0, 2.7, 0.07, 0.07, H - 0.1, 0xffffff, 6, false); }
  else if (kind === 2) { f.as(MATTE, 2, () => { f.box(0.3, H, -D / 2 + 0.5, W + 1.6, 0.32, D + 2, 0xffffff, 'fklrtb'); }); f.box(3, 0, 0.18, 3.6, H, 0.4, 0xb08a68, 'flr'); door(0.2, 0.02); f.glass(-3.4, 0.6, 0.04, 4.0, 2.1, 'win2', 2, 1, 0, 0xffffff); for (let i = 0; i < 5; i++) f.box(3.6 + i * 0.5, 0, 1.6, 0.12, H, 0.12, 0xffffff, 'fklr'); }
  else { f.gable(0, H, -D / 2, W, 1.8, D, 0xffffff, 0xf4ece4, 0.7); door(1.6, 0.02); win(-1.4, 0, 2.2, 'win2'); win(4, 0); win(6.6, 0); f.box(-5.9, 0, 0.03, 4.4, 2.3, 0.06, 0xf8f4ee, 'f'); for (let i = 1; i < 4; i++) f.box(-5.9, i * 0.57, 0.07, 4.3, 0.04, 0.03, 0xb8b0a8, 'fb'); }
  for (const k of [-1, 1]) f.glass(k * (W / 2 + 0.03), 1.0, -D * 0.6, 1.3, 1.2, 'jal', 1, 1, k * Math.PI / 2, 0xffffff);
  f.box(W * 0.3, H + (kind === 2 ? 0.3 : 0.9), -D * 0.72, 0.9, 0.8, 0.9, 0x9aa0a4);
}
/** The same house at a distance. */
export function farHouse(f, two = false) {
  const H = two ? 6 : 3.1; f.as(FLOOD, 1, () => f.box(0, -0.4, -4.5, 12, H + 0.4, 9, 0xffffff)); if (two) f.box(0, H, -4.5, 12.6, 0.4, 9.6, 0xe8e0d6); else f.as(FLOOD, 2, () => { f.quad([-6.6, H - 0.2, 0.6], [6.6, H - 0.2, 0.6], [5, H + 1.9, -4.5], [-5, H + 1.9, -4.5], 0xffffff); f.quad([6.6, H - 0.2, -9.6], [-6.6, H - 0.2, -9.6], [-5, H + 1.9, -4.5], [5, H + 1.9, -4.5], 0xe8e8e8); f.tri([6.6, H - 0.2, 0.6], [6.6, H - 0.2, -9.6], [5, H + 1.9, -4.5], 0xf0f0f0); f.tri([-6.6, H - 0.2, -9.6], [-6.6, H - 0.2, 0.6], [-5, H + 1.9, -4.5], 0xf0f0f0); });
  for (let j = 0; j < (two ? 2 : 1); j++) for (const x of [-3.6, 0, 3.6]) f.glass(x, 0.9 + j * 3, 0.05, 1.5, 1.3, 'win');
}
/** A walk-up block of flats with open corridors. floors 2 to 4, slot 1 walls, slot 2 rails. */
export function flats(f, floors, w = 22) {
  const H = floors * 3 + 0.5, D = 10, n = Math.round(w / 3.6);
  f.as(FLOOD, 1, () => f.box(0, -0.4, -D / 2, w, H + 0.4, D, 0xffffff)); f.box(0, H, -D / 2, w + 0.5, 0.5, D + 0.5, 0xf3ece2); f.box(w * 0.22, H + 0.5, -D / 2, 3, 2.1, 3, 0xe4dacd); f.box(-w * 0.2, H + 0.5, -D * 0.6, 1.5, 1.1, 1.5, 0x9aa0a4);
  for (let j = 0; j < floors; j++) {
    const y = j * 3 + 0.2;
    if (j) { f.box(0, y - 0.22, 0.75, w + 0.1, 0.2, 1.5, 0xf6f0e6, 'flrtb'); f.as(MATTE, 2, () => { f.box(0, y + 0.86, 1.44, w, 0.07, 0.07, 0xffffff); for (let i = 0; i <= n * 2; i++) f.box(-w / 2 + (i * w) / (n * 2), y, 1.44, 0.05, 0.9, 0.05, 0xffffff, 'fk'); }); }
    for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * (w / n); f.glass(x - 0.6, y + 0.9, 0.04, 1.4, 1.2, i % 3 ? 'jal' : 'win'); f.as(MATTE, 3, () => f.box(x + 0.9, y, 0.01, 0.9, 2.1, 0.05, 0xffffff, 'f')); }
  }
  for (const k of [-1, 1]) { f.box(k * (w / 2 - 0.3), 0, 1.35, 0.25, H, 0.25, 0xf6f0e6, 'fklr'); for (let j = 0; j < floors; j++) f.glass(k * (w / 2 + 0.04), 1.1 + j * 3, -D * 0.5, 1.6, 1.2, 'win', 1, 1, k * Math.PI / 2); }
}

// ---------------------------------------------------------------- street furniture

export function pole(f, h = 10, cans = true) {
  f.cyl(0, -0.4, 0, 0.17, 0.11, h + 0.4, WOOD, 7); f.box(0, h - 1.0, 0.05, 2.5, 0.13, 0.13, 0x4f3828, 'fklrtb'); f.box(0, h - 2.1, 0.05, 1.7, 0.12, 0.12, 0x4f3828, 'fklrtb');
  for (const x of [-1.15, -0.45, 0.45, 1.15]) f.cyl(x, h - 0.87, 0.05, 0.05, 0.03, 0.16, 0x9fc0b4, 5);
  if (cans) { f.cyl(0.42, h - 3.4, 0, 0.27, 0.27, 0.85, 0x8a929a, 9); f.cyl(0.42, h - 2.55, 0, 0.05, 0.05, 0.25, 0x5a3a30, 5); } f.box(0, 1.4, 0.17, 0.3, 0.42, 0.02, 0xf0e6c0, 'f');
}
/** Sagging wires between two points in chunk space. */
export function wire(mass, a, b, sag = 0.7, w = 0.028, hex = TAR, n = 5) {
  const col = [bytes(hex)], P = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i < n; i++) { const p = P(i / n), q = P((i + 1) / n), up = (v, d) => [v[0], v[1] + d, v[2]]; mass.quad(up(p, -w), up(q, -w), up(q, w), up(p, w), col); mass.quad(up(q, -w), up(p, -w), up(p, w), up(q, w), col); }
}
/** Two posts and a painted board. */
export function board(f, w, h, y, cell, kind = FLOOD, post = WOOD, back = true) {
  for (const k of [-1, 1]) f.box(k * (w / 2 - 0.2), -0.3, -0.08, 0.14, y + h + 0.3, 0.12, post, 'fklrt');
  f.as(kind, cell ? 0 : 7, () => f.panel(0, y, 0.02, w, h, cell || [0, 0, 1, 1])); if (back) f.quad([w / 2, y, -0.02], [-w / 2, y, -0.02], [-w / 2, y + h, -0.02], [w / 2, y + h, -0.02], 0x7a6a58);
}
/** A road sign on a post. */
export function plate(f, cell, size = 0.75, diamond = false, h = 2.1) {
  f.cyl(0, -0.2, -0.04, 0.035, 0.035, h + size + 0.2, 0x8a929a, 5, false);
  f.at(0, h + size / 2, 0, 0, () => f.as(FLOOD, 0, () => { f.panel(0, -size / 2, 0.01, size, size, cell); }), 1, 0, diamond ? Math.PI / 4 : 0); f.quad([size / 2, h, -0.01], [-size / 2, h, -0.01], [-size / 2, h + size, -0.01], [size / 2, h + size, -0.01], 0x9aa2aa);
}
/** A big roadside billboard, picture 12 by 6 m. */
export function billboard(f, cell) {
  f.cyl(0, -0.5, -0.4, 0.42, 0.38, 7.5, 0x5a626c, 10); f.box(0, 6.6, -0.4, 11, 0.5, 0.5, 0x4a525c, 'fklrtb'); f.box(0, 6.9, -0.22, 12.6, 6.6, 0.34, 0x2a2c36, 'klrtb'); f.as(BOX, 0, () => f.panel(0, 7.2, 0, 12, 6, cell)); f.box(0, 6.55, 0.6, 12.4, 0.08, 1.1, 0x6a727c, 'fklrtb');
  for (const x of [-4, 0, 4]) { f.box(x, 6.6, 1.3, 0.08, 0.08, 1.2, 0x5a626c); f.as(LAMP, 0, () => f.box(x, 6.66, 1.9, 0.9, 0.14, 0.2, 0xfff2d8)); } for (const [x, y, w, h] of [[0, 6.98, 12.4, 0.2], [0, 13.24, 12.4, 0.2], [-6.15, 7.1, 0.16, 6.2], [6.15, 7.1, 0.16, 6.2]]) f.box(x, y, -0.02, w, h, 0.1, 0x3a3e4a, 'flrtb');
}
export function awning(f, w, y, out = 1.5, stripes = 10, drop = 0.7) {
  for (let i = 0; i < stripes; i++) {
    const a = -w / 2 + (w * i) / stripes, b = a + w / stripes, put = () => { f.sheet([a, y - drop, out], [b, y - drop, out], [b, y, 0.02], [a, y, 0.02], 0xffffff); f.sheet([a, y - drop - 0.26, out], [b, y - drop - 0.26, out], [b, y - drop, out], [a, y - drop, out], 0xffffff); };
    if (i % 2) f.as(FLOOD, 0, put); else f.as(FLOOD, 3, put);
  }
  for (const k of [-1, 1]) f.tri([k * w / 2, y - drop, out], [k * w / 2, y - drop, 0.02], [k * w / 2, y, 0.02], 0xe8ded4, true);
}
/** Chain-link fence: posts, rails and a grey veil, w metres long, for the near mesh. */
export function chainLink(f, w = 8, h = 2.4, barbed = true) {
  for (let i = 0; i <= Math.round(w / 4); i++) { const x = -w / 2 + i * 4; f.cyl(x, -0.2, 0, 0.04, 0.04, h + 0.2, 0x9aa4ac, 5, false); if (barbed) f.tube([[x, h, 0], [x, h + 0.35, 0.3]], 0.03, 0x9aa4ac, 4); }
  f.box(0, h - 0.05, 0, w, 0.06, 0.06, 0x9aa4ac, 'fkt');
  // the mesh itself: thin crossing lines
  if (f.low) for (let i = 0; i < w; i++) for (const k of [0, 1]) f.sheet([-w / 2 + i + k, 0, 0], [-w / 2 + i + k + 0.03, 0, 0], [-w / 2 + i + 1 - k + 0.03, h, 0], [-w / 2 + i + 1 - k, h, 0], 0x8a949c); else for (let i = 0; i < w / 0.5; i++) for (const k of [0, 1]) { const x = -w / 2 + i * 0.5, a = k ? x : x + 0.5, b = k ? x + 0.5 : x; const n = 2; for (let j = 0; j < n; j++) { const y0 = (h * j) / n, y1 = (h * (j + 1)) / n; f.sheet([j % 2 ? b : a, y0, 0], [(j % 2 ? b : a) + 0.022, y0, 0], [(j % 2 ? a : b) + 0.022, y1, 0], [j % 2 ? a : b, y1, 0], 0x8a949c); } }
  if (barbed) for (const k of [0.12, 0.33]) f.sheet([-w / 2, h + k, k * 0.9], [w / 2, h + k, k * 0.9], [w / 2, h + k + 0.025, k * 0.9], [-w / 2, h + k + 0.025, k * 0.9], 0x7a848c);
}
export const pickets = (f, w = 6, c = 0xffffff) => { for (let x = -w / 2 + 0.14; x < w / 2; x += 0.28) f.sheet([x - 0.055, 0, 0], [x + 0.055, 0, 0], [x + 0.055, 0.95, 0], [x - 0.055, 0.95, 0], c); for (const y of [0.25, 0.7]) f.box(0, y, -0.04, w, 0.08, 0.05, shadeOf(c, 0.85), 'fkt'); };
export { CELLS, hash };
