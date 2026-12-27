// The towers. Thirteen designs, each in two versions: fine (near) for the canyon, light for the skyline.
// Origin on the pavement, +z faces the road. Every one returns where its signs hang: [x, y, z, turn, width, height, kind].
import { rng } from '../util.js';
import { BEACON, FLOOD, GLOW, HOME, NEON, OFFICE, PLAIN, PUNCHED, RIBS, SHOP, TINT, grow, rect, round, turn } from './downtown-mass.js';

export const white = 0xf6f1ea, cream = 0xf0dfc6, steel = 0x9fb0c0, slate = 0x3c4557, dark = 0x23283a, coral = 0xf2746d, teal = 0x25a5a5, pink = 0xf49ac0, sand = 0xd9bfa2, granite = 0xd6a79e, water = 0x37d6e6, warm = 0xffc98a, cool = 0xbfe6ff, green = 0x2c7a4e, paving = 0xd9c9c6, roofing = 0x7c7f8c, aqua = 0x5ce6f0;
const shift = (ring, x, z) => ring.map((p) => [p[0] + x, p[1] + z]);

/** Roof clutter: plant rooms, fans, a ladder of pipes. */
export function plant(m, x, y, z, w, d, seed = 1) {
  const r = rng(seed * 77 + 5);
  m.box(x + (r() - 0.5) * w * 0.3, y, z + (r() - 0.5) * d * 0.3, w * 0.36, 3 + r() * 1.6, d * 0.36, 0xaab0ba, RIBS);
  for (let k = 0; k < 4; k++) { const a = x + (r() - 0.5) * w * 0.8, b = z + (r() - 0.5) * d * 0.8; m.box(a, y, b, 1.8 + r(), 1.3 + r() * 0.7, 1.6 + r(), 0xc6cad2); m.post(a, y + 1.6, b, 0.6, 0.35, 0x4a5060, PLAIN, 7); }
}
/** A swimming pool on a deck, with loungers and small palms. */
function pool(m, x, y, z, w, d) {
  m.box(x, y, z, w + 1.6, 0.16, d + 1.6, 0xf4ede0); m.box(x, y + 0.12, z, w, 0.1, d, water, GLOW);
  for (let k = 0; k < w / 2.2; k++) for (const s of [-1, 1]) m.box(x - w / 2 + 1 + k * 2.2, y + 0.1, z + s * (d / 2 + 2), 0.8, 0.35, 1.9, k % 3 ? white : coral);
}
/** Street level and the parking floors above it. Returns the height of the deck on top. */
export function podium(m, near, w, d, levels = 3, { skin = 0, hue = white, deck = true, z = 0 } = {}) {
  const H = 6 + levels * 3.1, ring = rect(w, d, 0, 1, 0, z), front = z + d / 2;
  m.pave(rect(w + 9, d + 12, 0, 1, 0, z + 2), 0.13, paving);
  m.prism(rect(w - 2, d - 2, 0, 1, 0, z), 0.1, 5.6, slate, SHOP, { room: 4.6, floor: 5.5 });
  m.slab(rect(w + 1.6, d + 1.6, 0, 1, 0, z), 5.4, 0.7, hue, PLAIN, true, false);
  m.prism(rect(w + 1.75, d + 1.75, 0, 1, 0, z), 5.62, 5.84, white, NEON);
  if (levels) {
    if (skin === 0) m.prism(ring, 6, H, hue, PUNCHED, { room: 4, floor: 3.1 }); // punched stone
    else if (skin === 1) { m.prism(ring, 6, H, 0x7d8296); for (let k = 0; k < levels; k++) m.prism(grow(ring, 0.5), 6.7 + k * 3.1, 8.2 + k * 3.1, hue, FLOOD); } // open floors with lit rails
    else if (skin === 3) { m.prism(ring, 6, H, 0x8d93a6); for (let k = 0; k < levels; k++) { m.prism(grow(ring, 0.6), 6.4 + k * 3.1, 7.1 + k * 3.1, hue); m.prism(grow(ring, 0.5), 7.1 + k * 3.1, 7.9 + k * 3.1, k % 2 ? 0x3f8f58 : 0x5fa85a); } const n = near ? 15 : 3; for (let k = 0; k <= n; k++) for (const s of [-1, 1]) { m.box(-w / 2 + (k * w) / n, 5.8, z + s * (d / 2 + 0.8), 0.26, H - 5.2, 0.9, hue, FLOOD); m.box(s * (w / 2 + 0.8), 5.8, z - d / 2 + (k * d) / n, 0.9, H - 5.2, 0.26, hue, FLOOD); } } // hanging gardens behind fins
    else m.prism(ring, 6, H, hue, RIBS); // steel screen
    m.cap(ring, H, 0xbcae9e);
    m.prism(grow(ring, 0.2), H - 0.2, H + 1.1, hue, PLAIN);
  }
  if (!near) return H;
  for (let x = -w / 2 + 1.2; x <= w / 2; x += (w - 2.4) / 7) m.box(x, 0.1, front + 0.2, 0.8, 5.4, 0.8, hue);
  m.slab(rect(12, 5.6, 0, 1, 0, front + 2.6), 4.1, 0.4, hue); m.cap(rect(11, 4.8, 0, 1, 0, front + 2.6), 4.08, warm, GLOW, false); m.prism(rect(12.1, 5.7, 0, 1, 0, front + 2.6), 4.24, 4.36, white, NEON);
  for (const s of [-1, 1]) { m.post(5.4 * s, 0.1, front + 4.9, 0.13, 4, steel); m.box(w * 0.34 * s, 0.13, front + 3.7, w * 0.24, 0.75, 1.7, 0xc9a99a); for (let k = -2; k <= 2; k++) m.ball(w * 0.34 * s + k * w * 0.05, 1.1, front + 3.7, 1.15, 0.62 + (k & 1) * 0.2, 0.9, k & 1 ? green : 0x3f8f58, PLAIN, 6, 3); for (let k = -1; k <= 1; k++) m.box(w * 0.34 * s + k * w * 0.07, 3.05, front + 1.5, w * 0.06, 0.12, 2.2, [coral, teal, 0xffc45a][k + 1]); }
  if (skin === 1) for (let k = 0; k < levels; k++) m.cap(grow(ring, -0.8), 9 + k * 3.1, cool, GLOW, false);
  if (deck) for (let k = 0; k < 6; k++) m.palm(-w / 2 + 2 + (k * (w - 4)) / 5, H, front - 2.4, 4.4 + (k % 3), k);
  return H;
}
/** White floor edges and glass rails all the way up a block of flats. */
function balconies(m, ring, y0, n, h, out = 1.6, wave = null, hue = white, rail = 0x9cc3d2) {
  for (let j = 0; j <= n; j++) { const [dx, dz] = wave ? wave(j) : [0, 0], R = shift(grow(ring, out), dx, dz), y = y0 + j * h; m.slab(R, y - 0.32, 0.36, hue, PLAIN, true, false); if (j < n) m.prism(R, y + 0.04, y + 0.98, rail); }
}
/** Thin floor lines, for glass towers. */
const lines = (m, ring, y0, n, h, hue = steel, every = 1, out = 0.25, t = 0.3) => { for (let j = 0; j <= n; j += every) m.prism(grow(ring, out), y0 + j * h - t / 2, y0 + j * h + t / 2, hue); };

function marina(m, near) {
  const y = podium(m, near, 44, 33, 3, { skin: 1 }), n = 35, h = 3.25, top = y + n * h, core = rect(29, 19, 6, 3, 0, -3);
  const wave = (j) => [1.5 * Math.sin(j * 0.33), 0.9 * Math.cos(j * 0.33)];
  m.prism(core, y, top, white, HOME, { room: 3.6, floor: h });
  if (near) { balconies(m, core, y, n, h, 1.9, wave); pool(m, 0, y, 9.4, 18, 4.6); } else for (let j = 0; j <= n; j += 7) m.prism(shift(grow(core, 1.7), ...wave(j)), y + j * h - 0.5, y + j * h + 0.7, white);
  m.cap(grow(core, 1.9), top, white); m.prism(rect(21, 12, 5, 2, 0, -3), top, top + 7, steel, OFFICE, { room: 3, floor: 3.5 }); m.slab(rect(25, 16, 6, 3, 0, -3), top + 7, 0.8, white);
  for (const s of [-1, 1]) m.box(s * 10.4, top, -3, 1.2, 12.5, 11, white, FLOOD);
  m.prism(rect(25.4, 16.4, 6, 3, 0, -3), top + 7.3, top + 7.7, white, NEON);
  return { h: top + 12, signs: [[-11.2, top + 9.6, -3, -Math.PI / 2, 10, 2.4, 'logo'], [11.2, top + 9.6, -3, Math.PI / 2, 10, 2.4, 'logo']] };
}
function twist(m, near) {
  const y = podium(m, near, 40, 36, 2, { skin: 2, hue: 0x8d99a8 }), n = 48, h = 3.4, step = near ? 1 : 6, top = y + n * h, at = (j) => shift(turn(rect(25, 25, 3, near ? 2 : 1), (j / n) * 1.75), 0, -2);
  for (let j = 0; j < n; j += step) { const A = at(j), B = at(j + step); m.prism(A, y + j * h, y + (j + step) * h, steel, OFFICE, { room: 3.1, floor: h, top: B, v: j, soft: true }); m.prism(shift(turn(rect(26.2, 26.2, 3, near ? 2 : 1), (j / n) * 1.75), 0, -2), y + j * h - 0.25, y + j * h + (near ? 0.3 : 0.9), white); }
  const T = at(n); m.cap(T, top, roofing);
  for (const p of T) m.post(p[0] * 0.98, top, p[1], 0.35, 9, white); m.slab(grow(T, 0.8), top + 8.6, 0.8, white, PLAIN, true, false); m.prism(grow(T, 0.95), top + 8.9, top + 9.3, white, NEON); m.prism(grow(T, 0.7), top - 0.2, top + 0.4, white, NEON);
  m.box(0, top, -2, 12, 5.5, 12, slate, RIBS); m.post(0, top + 5, -2, 0.4, 20, steel, PLAIN, 6, 0.1); m.ball(0, top + 25, -2, 0.7, 0.7, 0.7, 0xff2a2a, BEACON);
  return { h: top + 25, signs: [] };
}
function exo(m, near) {
  const y = podium(m, near, 42, 34, 3, { skin: 0, hue: white }), n = 46, h = 3.6, top = y + n * h, ring = rect(26, 20, 5, 3, 0, -2), S = near ? 22 : 5;
  m.prism(ring, y, top, 0x7d93a6, OFFICE, { room: 3, floor: h }); m.cap(ring, top, roofing);
  if (near) lines(m, ring, y, n, h, 0xdde5ea);
  const bone = (fn, w, t) => m.strip(Array.from({ length: S + 1 }, (_, k) => fn(k / S)), w, t, white, FLOOD), H = top + 9 - y, mid = (t) => Math.abs(t - 0.46) / 0.54;
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) {
      bone((t) => [q * (3.2 + 10 * Math.min(1, mid(t)) ** 1.6), y - 9 * (1 - t) ** 8 + t * H, -2 + s * 10.7], 1.7, 1.5);
      bone((t) => [q * 13.7, y + t * H, -2 + s * (2.4 + 7.4 * Math.min(1, mid(t)) ** 1.6)], 1.5, 1.7);
      if (near) bone((t) => [q * (12.8 - 9.4 * Math.sin(t * Math.PI)), y + H * 0.18 + t * H * 0.6, -2 + s * 10.9], 1, 1.1);
    }
  }
  for (const t of [0.24, 0.46, 0.7, 0.985]) m.prism(grow(ring, 1), y + t * H - 0.7, y + t * H + 0.7, white, FLOOD);
  m.slab(round(11, 11, 20, 0, -2), top + 9, 0.7, 0x4a5362); m.prism(round(11.2, 11.2, 20, 0, -2), top + 9.2, top + 9.6, warm, GLOW); // helipad
  for (const s of [-1, 1]) { m.box(s * 2, top + 9.72, -2, 0.7, 0.06, 6, white, GLOW); } m.box(0, top + 9.72, -2, 4, 0.06, 0.7, white, GLOW);
  return { h: top + 10, signs: [] };
}
function fins(m, near) {
  const y = podium(m, near, 44, 35, 1, { skin: 0, hue: sand }), n = 36, h = 3.9, top = y + n * h, ring = rect(30, 24, 3.4, 1, 0, -3);
  m.prism(ring, y, top, 0xa8b4c2, OFFICE, { room: 3, floor: h, soft: false }); m.cap(ring, top, roofing);
  if (near) lines(m, ring, y, n, h, 0xcfd6de, 1, 0.12);
  for (const s of [-1, 1]) { for (let j = near ? -4 : -3; j <= 4; j += near ? 1 : 2) { const t = 4 + 9 * (1 - Math.abs(j) / 4); m.box(j * 2.9, y, -3 + s * 12.6, near ? 0.5 : 0.8, top - y + t, 1.4, sand); if (j % 4 === 0) m.box(j * 2.9, y + 2, -3 + s * 13.36, 0.24, top - y + t - 3, 0.12, white, NEON); } for (let j = -3; j <= 3; j += near ? 1 : 2) m.box(s * 15.6, y, -3 + j * 2.7, 1.4, top - y + 3, near ? 0.5 : 0.8, sand); }
  let w = 22, q = top; for (let k = 0; k < 3; k++) { m.block(0, q, -3, w, 6, w * 0.8, 0xa8b4c2, OFFICE, 3, 3, sand, 3); m.slab(rect(w + 1.4, w * 0.8 + 1.4, 0, 1, 0, -3), q + 6, 0.7, sand); m.prism(rect(w + 1.6, w * 0.8 + 1.6, 0, 1, 0, -3), q + 6.2, q + 6.5, warm, GLOW); q += 6.7; w -= 6; }
  m.box(0, q, -3, 5, 6, 5, warm, GLOW); m.post(0, q + 6, -3, 0.6, 30, steel, PLAIN, 6, 0.12); m.ball(0, q + 36, -3, 0.8, 0.8, 0.8, 0xff2a2a, BEACON);
  return { h: q + 36, signs: [[-16.6, top - 5, -3, -Math.PI / 2, 15, 3.4, 'logo'], [16.6, top - 5, -3, Math.PI / 2, 15, 3.4, 'logo'], [0, y + 8, 10.8, 0, 13, 2.8, 'logo']] };
}
/** Three curved tiers of white bands, floodlit after dark. */
function prisma(m, near) {
  const y = podium(m, near, 44, 38, 4, { skin: 3, hue: white, deck: false }), D = (r, d) => { const out = []; const N = near ? 12 : 6; for (let k = 0; k <= N; k++) { const a = -0.12 + (k / N) * (Math.PI + 0.24); out.push([r * Math.cos(a), d * Math.sin(a) - 4]); } out.push([-r * 0.98, -14], [r * 0.98, -14]); return out; };
  let q = y; for (const [r, d, n] of [[20, 19, 13], [16.5, 15, 13], [13, 11, 11]]) {
    const R = D(r, d), h = 3.6; m.prism(R, q, q + n * h, 0x6f8193, OFFICE, { room: 3, floor: h, soft: true });
    for (let j = 0; j < n; j += near ? 1 : 3) m.prism(grow(R, 0.35), q + j * h - 0.1, q + j * h + (near ? 1.35 : 3.6), white, FLOOD);
    q += n * h; m.cap(grow(R, 0.35), q, white); m.prism(grow(R, 0.4), q - 0.2, q + 1.6, white, FLOOD); m.prism(grow(R, 0.5), q + 1.6, q + 1.95, white, NEON);
  }
  m.box(0, q, -8, 15, 7, 9, slate, RIBS); m.post(-4, q + 7, -8, 0.35, 16, steel); m.ball(-4, q + 23, -8, 0.6, 0.6, 0.6, 0xff2a2a, BEACON);
  return { h: q + 23, signs: [[0, q + 4, -3.4, 0, 13.4, 3, 'logo'], [-7.7, q + 4, -8, -Math.PI / 2, 8.6, 2, 'logo'], [7.7, q + 4, -8, Math.PI / 2, 8.6, 2, 'logo']] };
}
function terrace(m, near) {
  let y = podium(m, near, 46, 36, 2, { skin: 2, hue: cream }), first = y; const h = 3.3;
  for (let k = 0; k < 5; k++) {
    const n = [8, 8, 7, 6, 5][k], w = 38 - k * 5.4, d = 27 - k * 3.4, x = (k % 2 ? 1 : -1) * k * 0.9, z = -2 - k * 1.7, R = rect(w, d, 2.4, 2, x, z), top = y + n * h;
    m.prism(R, y, top, cream, HOME, { room: 3.6, floor: h }); if (near) balconies(m, R, y, n, h, 1.2, null, white, k % 2 ? 0x8fc7c4 : 0xb8c6da); else for (let j = 0; j <= n; j += 4) m.prism(grow(R, 1), y + j * h - 0.4, y + j * h + 0.5, white);
    m.slab(grow(R, 1.7), top, 1, white); m.prism(grow(R, 1.85), top + 0.3, top + 0.6, white, NEON);
    if (near) { for (let j = 0; j < 5; j++) m.palm(x - w / 2 + 2 + (j * (w - 4)) / 4, top + 0.9, z + d / 2 - 0.4, 3.6 + (j % 2), j); m.box(x, top + 1, z + d / 2 + 0.4, w * 0.8, 0.9, 1, green); }
    y = top + 1;
  }
  m.box(0, y, -8, 9, 5, 7, coral, FLOOD); if (near) pool(m, 0, first, 14.2, 22, 3.6);
  return { h: y + 5, signs: [[0, y + 2.6, -4.4, 0, 8.6, 2, 'logo'], [-4.6, y + 2.6, -8, -Math.PI / 2, 6.8, 1.6, 'logo']] };
}
/** The one with a hole in it: a red stair and a palm tree living twelve floors up. */
function skycourt(m, near) {
  const y = podium(m, near, 50, 30, 1, { skin: 0, hue: white }), h = 3.35, n = 27, top = y + n * h, a = y + 12 * h, b = y + 17 * h, z = -2, d = 15, blue = 0x3f6fc4;
  const part = (x0, x1, y0, y1) => { m.block((x0 + x1) / 2, y0, z, x1 - x0, y1 - y0, d, 0xb9c8de, HOME, 3.1, h, roofing, Math.round((x0 + 40) / 3.1)); };
  part(-23, 3, y, top); part(15.4, 23, y, top); part(3, 15.4, y, a); part(3, 15.4, b, top);
  m.box(9.2, a, z, 12.4, 0.2, d, 0xf2c23a); for (const x of [3.05, 15.35]) m.box(x, a, z, 0.2, b - a, d, 0xffcf3a, FLOOD); m.cap(rect(12.4, d, 0, 1, 9.2, z), b, 0xffcf3a, FLOOD, false);
  for (let k = 0; k < (near ? 22 : 8); k++) { const t = k / (near ? 22 : 8), A = t * 9; m.box(6.2 + Math.cos(A) * 1.5, a + t * (b - a), z + 3 + Math.sin(A) * 1.5, 1.7, 0.45, 1.1, 0xe8262f); } m.post(6.2, a, z + 3, 0.22, b - a, 0xe8262f); m.palm(11.6, a + 0.2, z + 3.4, 8.6, 1); m.ball(11, a + 0.6, z - 3, 1.6, 0.7, 1.6, water, GLOW);
  if (near) for (const s of [-1, 1]) for (let j = 0; j <= n; j++) { const Y = y + j * h; for (const [x0, x1] of Y > a && Y < b ? [[-23, 3], [15.4, 23]] : [[-23, 23]]) { m.box((x0 + x1) / 2, Y - 0.2, z + s * (d / 2 + 0.7), x1 - x0, 0.3, 1.5, blue, PLAIN, true); if (j < n) m.box((x0 + x1) / 2, Y + 0.95, z + s * (d / 2 + 1.35), x1 - x0, 0.1, 0.1, 0xe5ecf8); } }
  for (const s of [-1, 1]) for (let x = -23; x <= 23; x += near ? 6.57 : 13.14) { m.box(x, y, z + s * (d / 2 + 0.8), 0.5, x > 3 && x < 15 ? 12 * h : n * h, 1.6, blue); }
  for (let j = 1; j < 9; j++) { const Y = y + j * h * 2.9; m.tri([-23, Y, z + 5], [-28, Y, z], [-23, Y, z - 5], 0xffd23a); m.quad([-23, Y, z + 5], [-28, Y, z], [-28, Y + 1.1, z], [-23, Y + 1.1, z + 5], 0xffd23a); m.quad([-28, Y, z], [-23, Y, z - 5], [-23, Y + 1.1, z - 5], [-28, Y + 1.1, z], 0xffd23a); }
  const R = 0xe8303a; m.quad([-18, top, z + 5], [-6, top, z + 5], [-12, top + 9, z + 5], [-12, top + 9, z + 5], R); m.quad([-6, top, z - 5], [-18, top, z - 5], [-12, top + 9, z - 5], [-12, top + 9, z - 5], R); m.quad([-6, top, z + 5], [-6, top, z - 5], [-12, top + 9, z - 5], [-12, top + 9, z + 5], R, FLOOD); m.quad([-18, top, z - 5], [-18, top, z + 5], [-12, top + 9, z + 5], [-12, top + 9, z - 5], R, FLOOD);
  m.prism(rect(46.6, d + 3.2, 0, 1, 0, z), top + 0.1, top + 0.5, white, NEON); m.post(15, top, z, 0.3, 13, white);
  return { h: top + 13, signs: [[12, top + 3, z + 4, 0, 14, 3.2, 'logo']] };
}
function pyramid(m, near) {
  let y = podium(m, near, 44, 36, 1, { skin: 0, hue: granite, deck: false }); const h = 3.8, notch = (w, d, q) => [[w / 2, -d / 2 + q], [w / 2, d / 2 - q], [w / 2 - q, d / 2 - q], [w / 2 - q, d / 2], [-w / 2 + q, d / 2], [-w / 2 + q, d / 2 - q], [-w / 2, d / 2 - q], [-w / 2, -d / 2 + q], [-w / 2 + q, -d / 2 + q], [-w / 2 + q, -d / 2], [w / 2 - q, -d / 2], [w / 2 - q, -d / 2 + q]].map((p) => [p[0], p[1] - 2]);
  for (const [w, d, q, n] of [[32, 26, 2.6, 20], [28, 22, 2.8, 9], [22, 18, 2.6, 5]]) { const R = notch(w, d, q), t = y + n * h; m.prism(R, y, t, granite, PUNCHED, { room: 3.1, floor: h, soft: false }); m.box(0, y, -2, w - 2.6 * q, t - y + 1.5, d + 0.9, 0x8d9fb4, PLAIN); m.prism(rect(w - 2.8 * q, d + 1.1, 0, 1, 0, -2), y + 0.4, t + 1, 0x9fb6c8, OFFICE, { room: 2.8, floor: h }); if (near) for (let j = 4; j < n; j += 5) m.prism(grow(R, 0.35), y + j * h - 0.4, y + j * h + 0.2, 0xb77f78); m.cap(R, t, 0xb77f78); m.prism(grow(R, 0.5), t - 0.4, t + 1.1, 0xe9c4b8); m.prism(grow(R, 0.62), t + 0.5, t + 0.8, white, NEON); y = t; }
  const B = rect(19, 15, 0, 1, 0, -2), T = rect(0.6, 0.5, 0, 1, 0, -2); m.prism(B, y + 1, y + 23, 0x4fb8a8, OFFICE, { room: 2.6, floor: 2.4, top: T, soft: false });
  for (let k = 0; k < 4; k++) m.beam([B[k][0], y + 1, B[k][1]], [T[k][0], y + 23, T[k][1]], 0.5, 0.5, white, NEON); m.post(0, y + 22, -2, 0.3, 9, steel, PLAIN, 5, 0.08); m.ball(0, y + 24, -2, 1, 1, 1, warm, GLOW); m.ball(0, y + 31, -2, 0.5, 0.5, 0.5, 0xff2a2a, BEACON);
  return { h: y + 31, signs: [[-14.9, y - 24, -2, -Math.PI / 2, 12, 2.6, 'logo'], [14.9, y - 24, -2, Math.PI / 2, 12, 2.6, 'logo'], [0, 8.4, 16.6, 0, 11, 2.4, 'logo']] };
}
function drum(m, near) {
  const y = podium(m, near, 42, 36, 2, { skin: 3, hue: cream }), n = 31, h = 3.4, top = y + n * h, N = near ? 28 : 10, z = -2, R = round(13.5, 13.5, N, 0, z);
  m.prism(R, y, top, cream, HOME, { room: 3.03, floor: h, soft: true });
  if (near) for (let j = 0; j <= n; j++) { m.slab(round(15, 15, N, 0, z), y + j * h - 0.3, 0.4, white, PLAIN, true, false); m.prism(round(15, 15, N, 0, z), y + j * h + 0.1, y + j * h + 0.9, j % 2 ? 0xf6b3b0 : 0xbfe3df); } else for (let j = 0; j <= n; j += 8) m.prism(round(14.9, 14.9, N, 0, z), y + j * h - 0.4, y + j * h + 1, white);
  m.box(0, y, z + 14.4, 3.6, top - y + 4, 3, slate); m.box(0, y, z + 15.95, 2.6, top - y + 3, 0.2, cool, GLOW); // the glass lift
  m.lathe(0, z, [[13.5, top], [15, top + 1], [22, top + 4.4], [22.6, top + 5.4]], white, FLOOD, N); m.prism(round(21.4, 21.4, N, 0, z), top + 5.4, top + 9.6, slate, SHOP, { room: 3.4, floor: 4.2, soft: true }); m.lathe(0, z, [[23, top + 9.4], [23, top + 10.2], [16, top + 12.4], [0.1, top + 13]], white, PLAIN, N);
  for (const [r, q] of [[22.9, top + 5], [23.2, top + 9.7], [16.2, top + 12.4]]) m.prism(round(r, r, N, 0, z), q, q + 0.45, white, NEON); m.post(0, top + 13, z, 0.5, 17, steel, PLAIN, 6, 0.1); m.ball(0, top + 30, z, 0.7, 0.7, 0.7, 0xff2a2a, BEACON);
  return { h: top + 30, signs: [] };
}
function needle(m, near) {
  const y = podium(m, near, 40, 36, 2, { skin: 2, hue: 0x6d7c90 }), n = 52, h = 3.9, H = n * h, top = y + H, at = (t) => rect(29 - 10 * t, 25 - 9 * t, 2.4, 1, 0, -2), K = 5;
  for (let k = 0; k < K; k++) {
    const a = y + (H * k) / K, b = y + (H * (k + 1)) / K, A = at(k / K), B = at((k + 1) / K); m.prism(A, a, b - 5, 0x76899c, OFFICE, { room: 3, floor: h, top: B, soft: false, v: k * 12 }); m.prism(grow(B, -1.6), b - 5, b, warm, GLOW); m.slab(grow(B, 0.5), b - 1, 1, white); m.prism(grow(B, 0.65), b - 0.6, b - 0.25, white, NEON);
    const w0 = (29 - (10 * k) / K) / 2 + 0.25, w1 = (29 - (10 * (k + 1)) / K) / 2 + 0.25, d0 = (25 - (9 * k) / K) / 2 + 0.25, d1 = (25 - (9 * (k + 1)) / K) / 2 + 0.25, f = k % 2 ? 1 : -1;
    for (const s of [-1, 1]) { m.beam([f * w0 * 0.86, a, -2 + s * d0], [-f * w1 * 0.86, b - 5, -2 + s * d1], 0.9, 0.5, white, FLOOD); m.beam([s * w0, a, -2 + f * d0 * 0.86], [s * w1, b - 5, -2 - f * d1 * 0.86], 0.9, 0.5, white, FLOOD); }
    if (near) for (let j = 1; j < 11; j++) m.prism(grow(at((k + j / 12) / K), 0.2), a + j * h - 0.15, a + j * h + 0.15, 0xb9c6d2);
  }
  m.cap(at(1), top, roofing); m.box(0, top, -2, 11, 7, 9, 0x76899c, FLOOD); for (const s of [-1, 1]) { m.post(s * 4, top + 6, -2, 0.7, s > 0 ? 36 : 24, white, FLOOD, 6, 0.12); m.ball(s * 4, top + 6 + (s > 0 ? 36 : 24), -2, 0.8, 0.8, 0.8, 0xff2a2a, BEACON); }
  return { h: top + 42, signs: [[-9.2, top - 9, -2, -Math.PI / 2, 12, 2.8, 'logo'], [9.2, top - 9, -2, Math.PI / 2, 12, 2.8, 'logo']] };
}
/** Sixties concrete: deep sunshades, a helipad, good shadows. */
function brise(m, near) {
  const y = podium(m, near, 48, 32, 0, { hue: white }) + 0.2, n = 21, h = 3.6, top = y + n * h, w = 40, d = 19, z = -3;
  m.prism(rect(w, d, 0, 1, 0, z), y, top, 0x9ba9b4, near ? OFFICE : PUNCHED, { room: 3.33, floor: h }); m.cap(rect(w, d, 0, 1, 0, z), top, roofing);
  if (near) { for (let j = 0; j <= n; j++) for (const s of [-1, 1]) m.box(0, y + j * h - 0.2, z + s * (d / 2 + 0.7), w, 0.4, 1.4, white, PLAIN, true); for (let x = -w / 2; x <= w / 2 + 0.1; x += w / 12) for (const s of [-1, 1]) m.box(x, y, z + s * (d / 2 + 0.75), 0.42, n * h + 1.4, 1.5, white); }
  for (const s of [-1, 1]) { m.box(s * (w / 2 + 0.4), y, z, 0.9, n * h + 2.5, d + 3, white, TINT); m.box(s * (w / 2 + 0.95), y + 3, z, 0.2, n * h - 4, 1.2, white, NEON); }
  m.slab(rect(w + 2, d + 3, 0, 1, 0, z), top + 1.4, 0.7, white, PLAIN, true, true); plant(m, 9, top + 2, z, 16, 12, 3);
  m.post(-10, top + 2, z, 1.4, 4, white); m.slab(round(8.4, 8.4, 18, -10, z), top + 6, 0.5, 0x55606e); m.prism(round(8.6, 8.6, 18, -10, z), top + 6.1, top + 6.45, 0x7dffb0, GLOW);
  return { h: top + 8, signs: [[0, top - 3.5, z + d / 2 + 1.7, 0, 18, 3.8, 'logo'], [-w / 2 - 1.1, top - 8, z, -Math.PI / 2, 14, 3, 'logo'], [w / 2 + 1.1, top - 8, z, Math.PI / 2, 14, 3, 'logo']] };
}
function wedge(m, near) {
  const y = podium(m, near, 42, 35, 3, { skin: 3, hue: sand }), n = 40, h = 3.7, top = y + n * h, w = 30, d = 22, z = -3, a = z + d / 2, b = z - d / 2, R = rect(w, d, 0, 1, 0, z), T = top + 26;
  m.prism(R, y, top, 0x8ea0b4, OFFICE, { room: 3, floor: h }); if (near) lines(m, R, y, n, h, 0x6d8096, 1, 0.12, 0.25);
  m.quad([-w / 2, top, a], [w / 2, top, a], [w / 2, T, b], [-w / 2, T, b], 0x8ea0b4, [0, 60.003, 10, 68.9]); m.quad([w / 2, top, b], [-w / 2, top, b], [-w / 2, T, b], [w / 2, T, b], 0x8ea0b4, [0, 60.003, 10, 67]);
  for (const s of [-1, 1]) { const q = [[s * w / 2, top, a], [s * w / 2, top, b], [s * w / 2, T, b]]; if (s > 0) m.tri(...q, 0x54657c); else m.tri(q[1], q[0], q[2], 0x54657c); m.beam([s * w / 2, top, a], [s * w / 2, T, b], 0.7, 0.7, white, NEON); m.beam([s * w / 2, y, a], [s * w / 2, top, a], 0.5, 0.5, white, NEON); m.beam([s * w / 2, y, b], [s * w / 2, T, b], 0.7, 0.7, white); }
  m.beam([-w / 2, T, b], [w / 2, T, b], 0.7, 0.7, white, NEON); m.box(0, y, a + 0.4, 2.4, top - y, 0.8, white); for (let j = 2; j < n; j += 4) m.box(0, y + j * h, a + 0.9, 1.6, 7, 0.2, cool, GLOW);
  m.post(-8, T - 8, b + 5, 0.3, 24, steel, PLAIN, 5, 0.1); m.ball(-8, T + 16, b + 5, 0.6, 0.6, 0.6, 0xff2a2a, BEACON);
  return { h: T + 16, signs: [[-w / 2 - 0.4, top - 3, z, -Math.PI / 2, 17, 3.8, 'logo'], [w / 2 + 0.4, top - 3, z, Math.PI / 2, 17, 3.8, 'logo']] };
}
function twin(m, near) {
  const y = podium(m, near, 48, 34, 2, { skin: 1, hue: white }), h = 3.3;
  for (const [x, z, n, hue] of [[-11.5, -4, 45, 0xe8e4f0], [11.5, 0, 36, 0xf4e4dc]]) {
    const R = rect(16, 22, 2.2, 1, x, z), top = y + n * h; m.prism(R, y, top, hue, HOME, { room: 3.2, floor: h, soft: false }); m.cap(R, top, roofing);
    if (near) for (let j = 0; j <= n; j++) for (const s of [-1, 1]) { m.box(x, y + j * h - 0.18, z + s * 11.8, 14.6, 0.34, 1.8, white, PLAIN, true); if (j < n) m.box(x, y + j * h + 0.16, z + s * 12.6, 14.6, 0.85, 0.1, 0x9cc3d2); }
    for (const s of [-1, 1]) { m.box(x + s * 8.2, y, z, 0.6, top - y + 5, 15, white, TINT); m.box(x + s * 8.55, y + 2, z, 0.16, top - y + 1, 0.9, white, NEON); } m.slab(rect(18, 25, 2, 1, x, z), top + 5, 0.7, white); m.prism(rect(18.3, 25.3, 2, 1, x, z), top + 5.2, top + 5.5, white, NEON); if (near) { m.palm(x - 4, top, z + 8, 4, 1); m.palm(x + 3, top, z + 7, 4.4, 2); } plant(m, x, top, z - 3, 10, 10, n);
  }
  for (const j of [11, 22, 31]) { m.block(0, y + j * h, -2, 8, 5.5, 8, 0xb8c8d8, SHOP, 2.6, 5.5, green); m.prism(rect(8.2, 8.2, 0, 1, 0, -2), y + j * h - 0.3, y + j * h + 0.1, white, NEON); if (near) m.palm(0, y + j * h + 5.5, 0, 4, j); }
  return { h: y + 45 * h + 5, signs: [[-20.2, y + 45 * h - 8, -4, -Math.PI / 2, 13, 3, 'logo']] };
}

export const TOWERS = { marina, twist, exo, fins, prisma, terrace, skycourt, pyramid, drum, needle, brise, wedge, twin };
