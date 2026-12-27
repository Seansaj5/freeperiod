// Everything lower than a tower: whole city blocks for the ground behind the road, the hotels, banks and garages along it,
// and the painted warehouses of the design district.
import { rng } from '../util.js';
import { BEACON, FLOOD, GLOW, HOME, NEON, OFFICE, PLAIN, PUNCHED, RIBS, SHOP, TINT, grow, rect, round } from './downtown-mass.js';
import { aqua, cool, coral, cream, dark, green, paving, pink, plant, podium, roofing, sand, slate, steel, teal, warm, water, white } from './downtown-towers.js';

const PAINTS = [0xf7b8a8, 0xa9dcd3, 0xf9e2ae, 0xb9c6ec, 0xf3efe6, 0xf0a48c, 0xd8b8e4, 0xc9d8b0];
const pick = (r, a) => a[Math.floor(r() * a.length)];

/** A water tank on legs, the kind you see from the expressway. */
export function tank(m, x, y, z, k = 1, hue = 0xb0705a) { for (const a of [-1, 1]) for (const b of [-1, 1]) m.post(x + a * 1.2 * k, y, z + b * 1.2 * k, 0.12, 2.6 * k, dark, PLAIN, 4); m.lathe(x, z, [[1.8 * k, y + 2.6 * k], [1.8 * k, y + 5 * k], [0.15, y + 6.2 * k]], hue, PLAIN, 9); m.prism(round(1.86 * k, 1.86 * k, 9, x, z), y + 3.6 * k, y + 3.8 * k, dark); }
const hvac = (m, x, y, z, r) => { const w = 1.6 + r() * 1.6; m.box(x, y, z, w, 1.1 + r() * 0.8, 1.6 + r(), 0xc9ccd2); m.post(x, y + 1.3, z, w * 0.32, 0.6, 0x454b5a, PLAIN, 7); };

/**
 * One city block, 62 m square: small buildings shoulder to shoulder round a yard, street lamps and trees on the pavement.
 * lots: rows and columns. floors: [least, most]. The light version leaves out what stands on the roofs.
 */
function block(seed, [cols, rows], floors, styles) {
  return (m, near) => {
    const r = rng(seed), W = 62, g = 1.2; m.pave(rect(W + 6, W + 6), 0.14, 0xb9aeb2);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const w = W / cols, d = W / rows, x = (i + 0.5) * w - W / 2, z = (j + 0.5) * d - W / 2, t = r(), n = floors[0] + Math.floor(r() * (floors[1] - floors[0] + 1)), hue = pick(r, PAINTS), style = pick(r, styles);
      if (t < 0.12) { // a yard: parked cars, a tree
        m.cap(rect(w - g, d - g, 0, 1, x, z), 0.2, 0x3b3c48); for (let k = 0; k < 4; k++) { const a = x - w / 2 + 3 + k * 3.4; m.box(a, 0.4, z - d / 4, 1.8, 0.7, 4.2, pick(r, [coral, white, teal, 0x2f3650, 0xffcf5a])); m.box(a, 1.1, z - d / 4 - 0.2, 1.5, 0.55, 2.1, dark); } if (near) m.palm(x + w / 4, 0.2, z + d / 4, 7, i); continue;
      }
      const bw = w - g - r() * 2, bd = d - g - r() * 3, h = 4.6 + (n - 1) * 3.3, shop = r() < 0.65;
      if (shop) { m.prism(rect(bw - 0.4, bd - 0.4, 0, 1, x, z), 0.1, 4.4, slate, SHOP, { room: 4.4, floor: 4.3 }); m.slab(rect(bw + 1, bd + 1, 0, 1, x, z), 3.7, 0.3, pick(r, [coral, white, teal, 0xffc45a]), PLAIN, true, near); }
      const base = shop ? 4.4 : 0.1, ring = rect(bw, bd, 0, 1, x, z);
      if (h > base + 1) m.prism(ring, base, h, hue, style, { room: 3.6, floor: (h - base) / Math.max(1, Math.round((h - base) / 3.3)) });
      m.cap(ring, h, pick(r, [0x8c8d98, 0xb9b2ae, 0x6e7280, 0xd6cfc6])); if (r() < 0.32) m.prism(rect(bw + 0.5, bd + 0.5, 0, 1, x, z), h - 0.1, h + 0.25, white, NEON);
      if (!near) { if (r() < 0.5) m.box(x + (r() - 0.5) * bw * 0.4, h, z + (r() - 0.5) * bd * 0.4, 3.4, 2.4, 3.4, 0xb9bcc4); continue; }
      for (const [a, b, c, e] of [[x, z + bd / 2 - 0.15, bw, 0.3], [x, z - bd / 2 + 0.15, bw, 0.3], [x + bw / 2 - 0.15, z, 0.3, bd], [x - bw / 2 + 0.15, z, 0.3, bd]]) m.box(a, h, b, c, 0.9, e, hue);
      const q = () => [x + (r() - 0.5) * bw * 0.72, h, z + (r() - 0.5) * bd * 0.72]; for (let k = 0; k < 2 + r() * 3; k++) hvac(m, ...q(), r);
      const u = r(); if (u < 0.28) tank(m, ...q(), 0.8 + r() * 0.4, pick(r, [0xb0705a, 0x8e9aa8, 0xd8d2c8])); else if (u < 0.5) { const [a, b, c] = q(); m.box(a, b, c, 3, 2.6, 3.6, hue); m.box(a + 1.52, b, c, 0.06, 2, 1, slate); } else if (u < 0.62) { const [a, , c] = q(); for (let k = 0; k < 4; k++) m.quad([a - 2, h + 0.3, c + k * 1.5], [a + 2, h + 0.3, c + k * 1.5], [a + 2, h + 1, c + k * 1.5 - 1], [a - 2, h + 1, c + k * 1.5 - 1], 0x1d3a6a); } else if (u < 0.72) { const [a, b, c] = q(); m.post(a, b, c, 0.09, 7, steel, PLAIN, 4); for (let k = 0; k < 3; k++) m.box(a, b + 4 + k, c, 2.2 - k * 0.5, 0.07, 0.07, steel); }
    }
    for (const s of [-1, 1]) for (const [x, z] of [[-20, s * 33.4], [14, s * 33.4], [s * 33.4, -14], [s * 33.4, 20]]) { m.post(x, 0.1, z, 0.09, 6.4, 0x3a4152, PLAIN, 4); m.box(x, 6.4, z, 0.7, 0.18, 0.7, 0xffd9a0, GLOW); if (near) m.palm(x + 6, 0.1, z, 6.5 + (x & 3) * 0.6, x); }
  };
}

// ---------------------------------------------------------------- along the road

/** Ten floors of pastel, rounded corners, eyebrows and a fin with its name on it. */
function deco(m, near) {
  const w = 30, d = 24, n = 9, h = 3.35, y = 5.4, top = y + n * h, R = rect(w, d, 4.5, near ? 4 : 2, 0, -2); m.pave(rect(w + 10, d + 14, 0, 1, 0, 0), 0.13, 0xe2c8c0);
  m.prism(rect(w - 1, d - 1, 4, near ? 4 : 2, 0, -2), 0.1, y, slate, SHOP, { room: 4.2, floor: 5.2 }); m.slab(rect(w + 3.4, d + 3.4, 5.6, near ? 4 : 2, 0, -2), 4.5, 0.6, white, PLAIN); m.prism(rect(w + 3.6, d + 3.6, 5.7, near ? 4 : 2, 0, -2), 4.7, 4.95, white, NEON);
  m.prism(R, y, top, white, HOME, { room: 3.4, floor: h }); m.prism(R, y + n * h, top + 1.4, white, TINT); m.cap(R, top + 0.2, roofing);
  for (let j = 0; j < n; j += near ? 1 : 3) { m.slab(grow(R, 1.1), y + j * h + 2.7, near ? 0.28 : 0.7, white, PLAIN, true, false); if (j % 3 === 0) m.prism(grow(R, 1.18), y + j * h + 2.76, y + j * h + 2.94, white, NEON); }
  m.box(0, 4, 10.6, 5, top + 6 - 4, 2.6, white, TINT); for (const s of [-1, 0, 1]) { m.box(s * 1.5, 6, 11.95, 0.7, top + 8 - Math.abs(s) * 2.4 - 6, 0.7, white); m.box(s * 1.5, 6.5, 12.35, 0.16, top + 7 - Math.abs(s) * 2.4 - 6, 0.1, white, NEON); }
  if (near) { for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const x = s * (5 + k * 3.6); m.post(x, 0.1, 13.6, 0.06, 2.4, white, PLAIN, 4); m.lathe(x, 13.6, [[1.6, 2.3], [0.1, 3.1]], k & 1 ? coral : teal, PLAIN, 8); m.post(x, 0.8, 13.6, 0.6, 0.08, white, PLAIN, 8); } plant(m, -6, top, -4, 12, 10, 2); m.box(8, top, -6, 5, 3.4, 5, white, TINT); }
  return { h: top + 8, signs: [[3.2, top * 0.6, 11.6, Math.PI / 2, 2.6, 9.1, 'blade'], [0, top + 2.6, 12.4, 0, 10, 2.2, 'logo']] };
}
/** A car park wearing a coat of coloured fins. */
function garage(m, near) {
  const w = 40, d = 28, n = 7, h = 3.1, top = 5.6 + n * h, z = -2; m.pave(rect(w + 8, d + 12, 0, 1, 0, 0), 0.13, paving);
  m.prism(rect(w - 1, d - 1, 0, 1, 0, z), 0.1, 5.4, slate, SHOP, { room: 4.4, floor: 5.3 }); m.prism(rect(w - 2, d - 2, 0, 1, 0, z), 5.4, top, 0x565b72); m.cap(rect(w, d, 0, 1, 0, z), top, 0x8b8a92);
  for (let k = 0; k <= n; k++) { m.slab(rect(w, d, 0, 1, 0, z), 5.3 + k * h, 0.4, white, PLAIN, near, false); m.prism(rect(w, d, 0, 1, 0, z), 5.7 + k * h, 6.6 + k * h, white, TINT); if (near && k < n) m.cap(rect(w - 2, d - 2, 0, 1, 0, z), 7.9 + k * h, cool, GLOW, false); }
  const N = near ? 34 : 12, ramp = [0xff5fa2, 0xff8a5a, 0xffc85a, 0x8fe0a0, 0x4ad0d8, 0x5a8aff, 0xa06aff]; for (let k = 0; k <= N; k++) { const x = -w / 2 + (k * w) / N, a = 6 + 3.5 * Math.sin(k * (30 / N) * 0.28), b = top + 1.5 + 2.4 * Math.sin(k * (30 / N) * 0.21 + 1); m.box(x, a, z + d / 2 + 0.7, near ? 0.28 : 0.9, b - a, 0.9, ramp[Math.floor((k / (N + 1)) * 7)], FLOOD); }
  for (const s of [-1, 1]) for (let k = 0; k <= N / 2; k++) m.box(s * (w / 2 + 0.6), 6.2, z - d / 2 + (k * d) / (N / 2), 0.9, top - 5, near ? 0.28 : 0.9, ramp[k % 7], FLOOD);
  if (near) for (let k = 0; k < 7; k++) { m.box(-15 + k * 5, top + 0.3, z - 6, 1.9, 0.7, 4.3, ramp[k]); m.box(-15 + k * 5, top + 1, z - 6.2, 1.6, 0.6, 2.2, dark); }
  return { h: top + 3, signs: [[-13, 4.4, z + d / 2 + 1.1, 0, 7, 2.6, 'shop'], [13, 4.4, z + d / 2 + 1.1, 0, 7, 2.6, 'shop']] };
}
/** A bank that wants to look older than it is. */
function bank(m, near) {
  const w = 34, d = 24, top = 26, z = -3; m.pave(rect(w + 10, d + 14, 0, 1, 0, 0), 0.13, 0xe0d6cc); for (let k = 0; k < 4; k++) m.box(0, 0.1 + k * 0.32, z + d / 2 + 3.6 - k * 0.7, w * 0.7, 0.34, 2, white);
  m.prism(rect(w, d, 0, 1, 0, z), 0.1, top, 0xd8cdbd, OFFICE, { room: 3.4, floor: 4.3 }); m.cap(rect(w, d, 0, 1, 0, z), top, roofing);
  for (let k = 0; k <= 8; k++) for (const s of [-1, 1]) m.post(-w / 2 + (k * w) / 8, 1.2, z + s * (d / 2 + 1.1), 0.85, top - 2.6, 0xeee4d2, FLOOD, near ? 10 : 6, 0.72); for (const s of [-1, 1]) for (let k = 1; k < 5; k++) m.box(s * (w / 2 + 0.7), 0.2, z - d / 2 + (k * d) / 5, 1.4, top - 1, 1.2, 0xeee4d2, FLOOD);
  m.box(0, top - 1.6, z, w + 4.4, 3, d + 5, 0xeee4d2); m.prism(rect(w + 4.7, d + 5.3, 0, 1, 0, z), top - 1.2, top - 0.8, warm, GLOW); m.block(0, top + 1.4, z, w * 0.6, 8, d * 0.6, 0xd8cdbd, OFFICE, 3.4, 4, 0x4a8f80); m.prism(rect(w * 0.62, d * 0.62, 0, 1, 0, z), top + 9, top + 9.5, white, NEON);
  if (near) for (const s of [-1, 1]) { m.post(s * 14, 0.1, 13.4, 0.1, 13, steel, PLAIN, 5); m.quad([s * 14, 10, 13.4], [s * 14 + 3.4, 9.7, 13.5], [s * 14 + 3.4, 12, 13.5], [s * 14, 12.4, 13.4], s > 0 ? coral : teal); m.palm(s * 9, 0.1, 13, 7.5, s); }
  return { h: top + 10, signs: [[0, top - 0.1, z + d / 2 + 2.6, 0, 16, 2.7, 'logo']] };
}
/** Brick lofts over shops, with fire stairs. */
function loft(m, near) {
  const w = 32, d = 22, n = 4, h = 4, y = 5, top = y + n * h, z = -3; m.pave(rect(w + 8, d + 12, 0, 1, 0, 0), 0.13, paving); m.prism(rect(w - 0.6, d - 0.6, 0, 1, 0, z), 0.1, y, slate, SHOP, { room: 4.2, floor: 4.9 }); m.prism(rect(w, d, 0, 1, 0, z), y, top + 0.9, 0xb5654e, PUNCHED, { room: 3.2, floor: h }); m.cap(rect(w, d, 0, 1, 0, z), top + 0.3, roofing); m.slab(rect(w + 1, d + 1, 0, 1, 0, z), top + 0.6, 0.6, cream); m.slab(rect(w + 0.7, d + 0.7, 0, 1, 0, z), y - 0.4, 0.6, dark);
  for (let k = 0; k < 7; k++) { const x = -w / 2 + 2.3 + (k * (w - 4.6)) / 6; m.quad([x - 2, 3.3, z + d / 2 + 2.3], [x + 2, 3.3, z + d / 2 + 2.3], [x + 2, 4.4, z + d / 2], [x - 2, 4.4, z + d / 2], [coral, white, teal, 0xffc45a][k % 4]); }
  tank(m, 9, top + 0.4, z - 4, 1.4); if (near) { plant(m, -7, top + 0.3, z, 12, 10, 8); for (let j = 1; j < n; j++) { m.box(-8, y + j * h, z + d / 2 + 0.9, 7, 0.12, 1.7, dark, PLAIN, true); for (let k = 0; k < 8; k++) m.box(-11.4 + k, y + j * h, z + d / 2 + 1.7, 0.06, 1, 0.06, dark); m.beam([-11, y + (j - 1) * h + 0.2, z + d / 2 + 1], [-5, y + j * h, z + d / 2 + 1], 0.6, 0.12, dark); } for (let k = 0; k < 9; k++) m.ball(-14 + k * 3.5, 2.95 - Math.abs((k % 3) - 1) * 0.3, 11.6, 0.16, 0.16, 0.16, warm, GLOW, 5, 3); }
  return { h: top + 9, signs: [[w / 2 + 0.6, 12, 9, Math.PI / 2, 2.2, 7.7, 'blade'], [-6, 4.75, z + d / 2 + 2.5, 0, 6, 1.7, 'shop'], [8, 4.75, z + d / 2 + 2.5, 0, 6, 1.7, 'shop']] };
}
/** A white gallery: two boxes that do not quite line up, and something large and red outside. */
function gallery(m, near) {
  m.pave(rect(40, 36, 0, 1, 0, 0), 0.13, 0xe6e0dc); m.box(-2, 0.1, -4, 30, 6, 20, white); m.prism(rect(24, 0.3, 0, 1, -2, 6.1), 0.3, 5.2, slate, SHOP, { room: 6, floor: 4.9 }); m.box(3, 6.1, -2, 26, 6.4, 22, white, PLAIN, true); m.prism(rect(26.1, 22.1, 0, 1, 3, -2), 6.1, 6.3, white, NEON); m.prism(rect(14, 0.3, 0, 1, 5, 9.1), 7.4, 11.4, slate, SHOP, { room: 7, floor: 4 }); m.cap(rect(26, 22, 0, 1, 3, -2), 12.52, 0xd2cfca);
  for (let k = 0; k < (near ? 14 : 7); k++) { const a = (k / (near ? 14 : 7)) * Math.PI * 2, b = ((k + 1) / (near ? 14 : 7)) * Math.PI * 2; m.beam([-12 + 3 * Math.cos(a), 4 + 3 * Math.sin(a), 13 + Math.sin(a * 2)], [-12 + 3 * Math.cos(b), 4 + 3 * Math.sin(b), 13 + Math.sin(b * 2)], 0.8, 0.8, 0xe8273a, FLOOD); }
  return { h: 13, signs: [[-8, 9.2, 9.3, 0, 7, 1.4, 'logo'], [16.3, 9.4, 4, Math.PI / 2, 9, 2, 'logo']] };
}

// ---------------------------------------------------------------- the design district

/** Warehouses. The big blank walls are left for the murals: `walls` says where they go. */
function warehouse(w, d, h, kind) {
  return (m, near) => {
    const z = -d / 2 + 11, f = z + d / 2; m.pave(rect(w + 4, d + 8, 0, 1, 0, z + 3), 0.12, 0xb7a9ac); m.box(0, 0.1, z, w, h, d, white, TINT);
    if (kind === 0) { for (let k = 0; k < 4; k++) { const x = -w / 2 + ((k + 0.5) * w) / 4, b = w / 8; m.quad([x - b, h, z + d / 2], [x + b, h, z + d / 2], [x + b, h + 3, z + d / 2], [x + b, h + 3, z + d / 2], white, TINT); m.quad([x + b, h, z - d / 2], [x - b, h, z - d / 2], [x + b, h + 3, z - d / 2], [x + b, h + 3, z - d / 2], white, TINT); m.quad([x - b, h, z + d / 2], [x + b, h + 3, z + d / 2], [x + b, h + 3, z - d / 2], [x - b, h, z - d / 2], 0x9aa0aa, RIBS); m.quad([x + b, h, z + d / 2], [x + b, h, z - d / 2], [x + b, h + 3, z - d / 2], [x + b, h + 3, z + d / 2], slate, [0, 384.003, d / 3, 385]); } } // sawtooth roof lights
    else if (kind === 1) { for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI, b = ((k + 1) / 6) * Math.PI, R = w / 2; m.quad([R * Math.cos(a), h + 4.4 * Math.sin(a), z + d / 2], [R * Math.cos(a), h + 4.4 * Math.sin(a), z - d / 2], [R * Math.cos(b), h + 4.4 * Math.sin(b), z - d / 2], [R * Math.cos(b), h + 4.4 * Math.sin(b), z + d / 2], 0xa9b0b8, RIBS); m.tri([0, h, z + d / 2], [R * Math.cos(a), h + 4.4 * Math.sin(a), z + d / 2], [R * Math.cos(b), h + 4.4 * Math.sin(b), z + d / 2], white, TINT); m.tri([0, h, z - d / 2], [R * Math.cos(b), h + 4.4 * Math.sin(b), z - d / 2], [R * Math.cos(a), h + 4.4 * Math.sin(a), z - d / 2], white, TINT); } m.prism(round(2.6, 2.6, 12), 0, 0.01, white); }
    else { m.prism(rect(w + 0.4, d + 0.4, 0, 1, 0, z), h - 0.6, h + 1, white, TINT); m.cap(rect(w, d, 0, 1, 0, z), h + 0.1, 0x9a97a0); if (near) { plant(m, -w * 0.2, h + 0.1, z, 14, 12, w | 0); tank(m, w * 0.3, h + 0.1, z - 4, 1.2); } }
    const doors = kind === 1 ? [0] : [-w * 0.36, w * 0.36]; for (const x of doors) { m.box(x, 0.1, f + 0.28, 3.8, 3.3, 0.24, kind === 1 ? 0xffc23a : kind ? 0xf4efe8 : 0x2f3a52, RIBS); m.box(x, 3.4, f + 0.34, 4, 0.12, 0.2, white, NEON); }
    m.box(0, h + (kind ? 1 : 0), f - 0.1, w, 0.16, 0.5, white, NEON);
    if (near) for (let k = 0; k < 4; k++) { const x = -w / 2 + ((k + 0.5) * w) / 4; m.post(x, h - 0.2, f + 1.2, 0.04, 0.6, dark, PLAIN, 4); m.beam([x, h + 0.1, f], [x, h + 0.3, f + 1.3], 0.06, 0.06, dark); m.box(x, h - 0.2, f + 1.3, 0.8, 0.16, 0.3, warm, GLOW); }
    return { h: h + 3, front: f, signs: [], walls: [[0, h * 0.54, f + 0.3, 0, w * 0.98, h * 0.86], [w / 2 + 0.06, h * 0.52, z, Math.PI / 2, d * 0.98, h * 0.92], [-w / 2 - 0.06, h * 0.52, z, -Math.PI / 2, d * 0.98, h * 0.92]] };
  };
}
/** A brewery: brick, a glass front and steel tanks taller than the roof. */
function brewery(m, near) {
  const z = -5; m.pave(rect(44, 38, 0, 1, 0, 0), 0.12, 0xb7a9ac); m.prism(rect(24, 20, 0, 1, -7, z), 0.1, 8.6, 0x9c4f3e, PUNCHED, { room: 4, floor: 8.5 }); m.prism(rect(20, 0.4, 0, 1, -7, z + 10.1), 0.3, 5.6, slate, SHOP, { room: 4, floor: 5.3 }); m.slab(rect(26, 23, 0, 1, -7, z + 0.6), 8.5, 0.7, dark); m.cap(rect(24, 20, 0, 1, -7, z), 9.21, roofing);
  for (let k = 0; k < 4; k++) { const x = 8 + (k % 2) * 6, q = z - 4 + (k >> 1) * 7; m.lathe(x, q, [[0.5, 1.2], [2.5, 3.4], [2.5, 13], [1.2, 14.4], [0.1, 14.6]], 0xd6dee6, FLOOD, near ? 14 : 8); for (const y of [4.5, 8.6, 12.4]) m.prism(round(2.56, 2.56, near ? 14 : 8, x, q), y, y + 0.14, 0x8a95a2); for (let j = 0; j < 4; j++) m.post(x + 1.9 * Math.cos(j * 1.57 + 0.78), 0.1, q + 1.9 * Math.sin(j * 1.57 + 0.78), 0.14, 3.6, dark, PLAIN, 4); }
  m.beam([8, 14.4, z - 4], [14, 14.4, z - 4], 0.3, 0.3, steel); m.beam([8, 14.4, z + 3], [14, 14.4, z + 3], 0.3, 0.3, steel); for (let k = 0; k < (near ? 5 : 0); k++) { m.box(-15 + k * 4, 0.75, 10.6, 2.4, 0.12, 0.9, 0xc78f5a); m.box(-15 + k * 4, 0.45, 9.8, 2.4, 0.1, 0.4, 0xc78f5a); m.box(-15 + k * 4, 0.45, 11.4, 2.4, 0.1, 0.4, 0xc78f5a); }
  return { h: 15, front: 6, signs: [[-7, 7.4, 6.4, 0, 12, 2.6, 'logo'], [-7, 11, 4.4, 0, 9, 3.4, 'shop']], walls: [[-19.1, 4.6, z, -Math.PI / 2, 19.6, 7.6]] };
}
export const LOW = { deco, garage, bank, loft, gallery, shed: warehouse(38, 26, 9, 0), vault: warehouse(26, 30, 7.4, 1), depot: warehouse(44, 24, 10.5, 2), brewery };
export const BLOCKS = {
  low0: block(11, [3, 2], [1, 2], [PUNCHED, TINT, PUNCHED]), low1: block(12, [2, 3], [1, 3], [PUNCHED, TINT]), low2: block(13, [4, 2], [1, 2], [PUNCHED, TINT, SHOP]),
  mid0: block(21, [3, 2], [3, 7], [PUNCHED, HOME, OFFICE]), mid1: block(22, [2, 2], [4, 9], [HOME, OFFICE, PUNCHED]),
  high0: block(31, [2, 2], [9, 19], [OFFICE, HOME, PUNCHED]),
};
export { BEACON, aqua, pink, sand, water };
