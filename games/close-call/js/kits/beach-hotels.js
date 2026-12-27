// The buildings of Miami Beach. Each function writes one into the masons: M always drawn, F fine detail for close by.
// Local frame: origin on the ground in the middle of the front wall, x along the street, z towards it.
// put(pool, x, y, z, ry, scale, colour) stands a shared prop (table, palm, person) in the same frame.
import { GLOSS, LAMP, NAMES, NEON, PAINT, TALLS, TALL_ASPECT, W, WATER, WIDES, WIDE_ASPECT, inkOf, ring, word } from './beach-build.js';

export const PAL = [
  { wall: 0xffafc4, trim: 0xfff4e6, accent: 0xff5f93 }, { wall: 0x93dfcf, trim: 0xfffaf0, accent: 0x149c9a }, { wall: 0xffe08e, trim: 0xfffaf0, accent: 0xf2803a },
  { wall: 0x9bccff, trim: 0xffffff, accent: 0x2f72d6 }, { wall: 0xcdb6ff, trim: 0xfff6fb, accent: 0x7f52d2 }, { wall: 0xffb98c, trim: 0xfff3e0, accent: 0xe2553f },
  { wall: 0xfff0dc, trim: 0xffffff, accent: 0x22adc0 }, { wall: 0xff9281, trim: 0xfff1e2, accent: 0xffd05e }, { wall: 0xb4eab8, trim: 0xfffdf2, accent: 0xff6f9f },
  { wall: 0xfff8f0, trim: 0xffc9d8, accent: 0xff4f88 }, { wall: 0x7fd3e6, trim: 0xfff7e8, accent: 0xff8f5a }, { wall: 0xf7c6e0, trim: 0xffffff, accent: 0x3cc6c0 },
];
export const NEONS = [[0xff2f9a, 0x20dcff], [0x20dcff, 0xff2f9a], [0xa65bff, 0xff8a2a], [0xff7a22, 0x28e0ff], [0x3dffb0, 0xff3fa0], [0xff3fa0, 0xffc53a], [0x4a8cff, 0xff5fb0]];
const DARK = 0x2b3044, STEEL = 0xb9c6d2, TILE_RED = 0xd0663f, WARM = 0xffb066, FLOOR = 0xf0d8c8, POOL = 0x35d6e6;
const OUT = 'fcrl'; // the sides you can see from the street

/** Storeys with ledges over the windows and a line of neon along each. Returns the height of the top. */
function storeys(M, { w, d, r = 0, x = 0, z = 0, y, n, h = 3.3, layer = W.deco, wall, trim, neon = 0, ledge = 0.75, bay = 3, u = 0, steps = 5, every = 1, top = 0, wash = neon }) {
  const o = { x, z, bay, u, steps, lip: 5 }, R = ring(w, d, r, o);
  const grow = (g) => ring(w + 2 * g, d + 2 * g, Array.isArray(r) ? r.map((q) => (q ? q + g : 0)) : r ? r + g : 0, { ...o, z: z + g });
  const E = ledge ? grow(ledge) : null, L = ledge ? grow(ledge + 0.05) : grow(0.06);
  for (let j = 0; j < n; j++) {
    const a = y + j * h;
    M.wall(R, a, a + h, wall, { kind: layer, plain: true, ao0: 1, ao1: 0.87, g: wash, g0: 0.62, g1: 0.16, v0: j, v1: j + 1 });
    if (j % every) continue;
    const e = a + h * 0.8;
    if (ledge) { M.wall(E, e, e + 0.24, trim, { only: OUT }); M.ledge(R, E, e + 0.24, trim, true, { only: OUT, g: neon, g0: 0.5 }); M.ledge(R, E, e, trim, false, { only: OUT, ao0: 0.6, g: neon, g0: 0.35 }); }
    if (neon) M.wall(L, e + 0.06, e + 0.19, neon, { kind: NEON, only: OUT });
  }
  const t = y + n * h, P = grow(0.18);
  M.wall(P, t, t + 0.9 + top, trim, { ao0: 0.92, g: neon, g0: 0.5, g1: 0.2 }); M.ledge(ring(w - 0.5, d - 0.5, r, { ...o, z: z - 0.25 }), P, t + 0.9 + top, trim, true);
  if (neon) M.wall(L, t + 0.62 + top, t + 0.76 + top, neon, { kind: NEON, only: OUT });
  M.roof(R, t + 0.45, 0xcfc4bd);
  return t + 0.9 + top;
}
/** Ground floor: shop glass or lobby doors all round, with pillars. */
function ground(M, { w, d, r = 0, z = 0, h = 4.2, layer = W.lobby, wall, trim, neon, bay = 3.4, u = 0 }) {
  const R = ring(w, d, r, { z, bay, u, lip: 5 });
  M.wall(R, 0, h, wall, { kind: layer, plain: true, ao0: 0.86, g: WARM, g0: 0.5, g1: 0.25 });
  M.wall(ring(w + 0.24, d + 0.24, r ? (Array.isArray(r) ? r.map((q) => q && q + 0.12) : r + 0.12) : 0, { z: z + 0.12, lip: 5 }), h - 0.42, h, trim, { only: OUT, g: neon, g0: 0.5, g1: 0.4 });
}
/** Things on a flat roof: air conditioning, a stair head, a tank. */
function roofJunk(M, w, d, y, z, rnd, tank = false) {
  M.box((rnd() - 0.5) * w * 0.5, y, z - d * 0.62, 4, 2.6, 3.4, 0xe6dbd4, NONE, 'u');
  for (let i = 0, n = 2 + (rnd() * 3 | 0); i < n; i++) M.box((rnd() - 0.5) * w * 0.8, y, z - d * (0.35 + rnd() * 0.5), 1.5, 1.1, 1.2, 0xaeb4bd);
  if (tank) { const x = (rnd() - 0.5) * w * 0.5; for (const a of [-1, 1]) for (const b of [-1, 1]) M.box(x + a, y, z - d * 0.5 + b, 0.18, 2.4, 0.18, DARK, NONE, 'ut'); M.tube(x, y + 2.4, z - d * 0.5, 1.6, 2.6, 0xb98a6c, 9, 1.6, NONE, false); M.tube(x, y + 5, z - d * 0.5, 1.8, 1.1, 0x8a6552, 9, 0); }
}
const NONE = {};
/** A striped canvas awning along x, sloping down towards the street. */
export function awning(M, x0, x1, y, z, out, a, b, glow = 0) {
  const n = Math.max(3, Math.round((x1 - x0) / 0.75)), s = (x1 - x0) / n, g = { g: WARM, g0: glow, g1: glow * 0.4 };
  for (let i = 0; i < n; i++) { const p = x0 + i * s, q = p + s, c = i % 2 ? a : b; M.quad(p, y - 0.85, z + out, q, y - 0.85, z + out, q, y, z, p, y, z, c, g); M.quad(p, y - 1.2, z + out, q, y - 1.2, z + out, q, y - 0.85, z + out, p, y - 0.85, z + out, c, g); M.quad(q, y - 0.86, z + out, p, y - 0.86, z + out, p, y - 0.01, z, q, y - 0.01, z, c, { ao0: 0.6, ao1: 0.5, g: WARM, g0: glow, g1: glow }); }
}
/** Bulbs on a sagging wire. */
export function lights(F, ax, ay, az, bx, by, bz, sag = 0.7, c = 0xffd08a) {
  const n = Math.max(4, Math.round(Math.hypot(bx - ax, bz - az) / 0.9));
  let px = ax, py = ay, pz = az;
  for (let i = 1; i <= n; i++) {
    const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = ay + (by - ay) * t - sag * 4 * t * (1 - t);
    F.quad(px, py, pz, x, y, z, x, y + 0.035, z, px, py + 0.035, pz, DARK); F.quad(x, y, z, px, py, pz, px, py + 0.035, pz, x, y + 0.035, z, DARK);
    if (i < n) F.box(x, y - 0.17, z, 0.13, 0.16, 0.13, c, { kind: LAMP }, 'u');
    px = x; py = y; pz = z;
  }
}
/** The raised cafe terrace in front of a hotel. */
function porch(M, F, put, o, style) {
  const { w, pal, neon, neon2, rnd } = o, D = o.porch, t = 0.45, half = w / 2 - 0.6, g = { g: WARM, g0: 0.55, g1: 0.55 };
  M.box(0, 0, D / 2, w - 1.2, t, D, FLOOR, { top: 0xf6e6da, g: WARM, g1: 0.6 }, 'bu');
  for (let i = 0; i < 2; i++) M.box(0, 0, D + 0.3 - i * 0.02 + (1 - i) * 0.3, 4.2, 0.16 + i * 0.14, 0.6, pal.trim, NONE, 'bu');
  M.quad(-1.1, t + 0.012, D, 1.1, t + 0.012, D, 1.1, t + 0.012, 0.1, -1.1, t + 0.012, 0.1, 0xb8284f, g); // carpet to the door
  for (const k of [-1, 1]) {
    const a = 2.1, b = half, m = (k * (a + b)) / 2;
    M.box(m, t, D - 0.12, b - a, 0.62, 0.22, pal.wall, { ao0: 0.9, g: neon, g0: 0.35, g1: 0.6 }, 'u'); M.box(m, t + 0.62, D - 0.12, b - a + 0.1, 0.09, 0.34, pal.trim, NONE, 'u');
    M.neon(m, t + 0.5, D + 0.01, b - a - 0.2, 0.06, 0.03, neon2, 'burl');
    for (let i = 0; i < 4; i++) F.ball(k * (a + 0.8 + ((b - a - 1.6) * i) / 3), t + 0.72, D - 0.14, 0.62, 0.42, 0.34, i % 2 ? 0x2f7d4c : 0x3f9a58, 6, 3, { g: WARM, g0: 0.5 }), i % 2 && F.ball(k * (a + 0.8 + ((b - a - 1.6) * i) / 3), t + 0.98, D, 0.22, 0.18, 0.2, 0xff4f8f, 5, 2);
  }
  const front = D - 0.5;
  if (style === 0) { // slab canopy on round pillars, edged with light
    M.box(0, 3.62, D / 2 - 0.1, w - 0.6, 0.34, D + 0.4, pal.trim, { ao0: 1, g: neon, g0: 0.5, g1: 0.5 }, 'b'); M.neon(0, 3.72, D / 2 - 0.1, w - 0.5, 0.13, D + 0.52, neon, 'but');
    for (const x of spread(half - 0.5, 4.4)) M.tube(x, t, front, 0.19, 3.2, pal.trim, 7, 0.19, { g: WARM, g0: 0.5, g1: 0.8 }, false);
    for (const x of spread(half - 2, 2.6)) F.box(x, 3.57, D / 2, 0.42, 0.05, 0.42, 0xffdca8, { kind: LAMP }, 't');
  } else if (style === 1) awning(M, -half, half, 3.7, 0.1, D - 0.6, pal.accent, pal.trim, 0.5);
  else if (style === 2) { // two short awnings and strings of bulbs
    awning(M, -half, -2.6, 3.6, 0.1, 1.7, pal.accent, pal.trim, 0.5); awning(M, 2.6, half, 3.6, 0.1, 1.7, pal.accent, pal.trim, 0.5);
    for (const k of [-1, 1]) { F.bar(k * half, t, front, k * half, 3.5, front, 0.05, DARK); F.bar(k * 2.4, t, front, k * 2.4, 3.5, front, 0.05, DARK); lights(F, k * half, 3.5, front, k * 2.4, 3.5, front, 0.45); lights(F, k * half, 3.5, front, k * half, 3.6, 0.3, 0.3); lights(F, k * 2.4, 3.5, front, k * 2.4, 3.6, 0.3, 0.3); }
  } else { // arcade
    for (const x of spread(half - 0.4, 3.7)) M.box(x, t, front, 0.55, 3.0, 0.55, pal.trim, { g: WARM, g0: 0.4, g1: 0.6 }, 'ut');
    M.box(0, 3.4, D / 2, w - 0.8, 0.75, D, pal.wall, { g: neon, g0: 0.4, g1: 0.3, top: TILE_RED }, 'b');
  }
  // tables, chairs and people
  const cloth = [0xff5a8a, 0x35c9d8, 0xffc53a, 0xffffff, 0xff7a4a][(rnd() * 5) | 0];
  for (const k of [-1, 1]) for (let x = 3.6, i = 0; x < half - 1; x += 2.7, i++) for (const z of D > 4.4 ? [1.5, D - 1.6] : [D / 2]) {
    if (rnd() < 0.12) continue;
    put(style === 2 || (style === 1 && z > 3) ? 'parasolTable' : 'table', k * x, t, z, rnd() * 6, 1, style === 2 ? (i % 2 ? cloth : 0xffffff) : 0xffffff);
    if (rnd() < 0.7) put('sit', k * x + 0.72, t - 0.02, z, -Math.PI / 2, 1, SHIRTS[(rnd() * SHIRTS.length) | 0]);
    if (rnd() < 0.6) put('sit', k * x - 0.72, t - 0.02, z, Math.PI / 2, 1, SHIRTS[(rnd() * SHIRTS.length) | 0]);
  }
  put('stand', 1.7, t, D - 0.9, 0.4, 1, 0xffffff);
}
export const SHIRTS = [0xff5a8a, 0x30c4d8, 0xffd04a, 0xffffff, 0xff7a40, 0x8a5fe0, 0x4fd07a, 0x3a5fd0, 0xf5f0e6, 0x222638];
/** n evenly spaced places within +-half, about gap apart. */
function spread(half, gap) { const n = Math.max(1, Math.round((half * 2) / gap)); return Array.from({ length: n + 1 }, (_, i) => -half + (i * 2 * half) / n); }
/** A standing sign on both faces of a blade that sticks out over the pavement, or flat on a tower. */
function blade(M, x, y, z, h, name, bg, neon) {
  const w = h / TALL_ASPECT;
  M.box(x, y - 0.3, z + w / 2, 0.42, h + 0.6, w + 0.3, bg, NONE, 'u');
  M.sign(x + 0.225, y, z + w / 2, w, h, TALLS[name], bg, 1); M.sign(x - 0.225, y, z + w / 2, w, h, TALLS[name], bg, 3);
  M.neon(x, y - 0.3, z + w + 0.19, 0.2, h + 0.6, 0.07, neon); M.neon(x, y + h + 0.3, z + w / 2, 0.2, 0.09, w + 0.4, neon);
}

/**
 * One art deco hotel on Ocean Drive. o: { w, d, n (floors above the ground floor), style 0-7, pal, neon, neon2, name, porch (depth), rnd }.
 */
export function deco(M, F, put, o) {
  const { w, d, n, style, pal, neon, neon2, name, rnd } = o, { wall, trim, accent } = pal, G = 4.2, h = 3.3, u = (rnd() * 40) | 0, H = G + n * h, at = o.porch;
  const ink = 0x1d1830;
  if (style === 0) { // rounded corners and a stepped tower up the middle with the name in lights
    ground(M, { w, d, r: 2.8, wall, trim, neon, u });
    const top = storeys(M, { w, d, r: 2.8, y: G, n, h, wall, trim, neon, u, layer: rnd() < 0.5 ? W.deco : W.block });
    for (const [q, a, b, z] of [[6.4, H + 1.6, 1, 0.55], [4.6, H + 3.4, 1, 0.95], [2.8, H + 5.4, 0, 1.35]]) { M.box(0, G - 0.2, z / 2 - 0.4, q, a - G + 0.2, z + 0.8, b ? trim : wall, { g: neon2, g0: 0.5, g1: 0.35 }, 'bu'); for (const k of [-1, 1]) M.neon(k * (q / 2 - 0.12), G + 0.4, z + 0.02, 0.1, a - G - 0.7, 0.08, neon2); }
    const s = Math.min(H + 4.6 - G - 1, 8.4), sw = s / TALL_ASPECT; M.box(0, H + 4.9 - s - 0.3, 1.42, sw + 0.5, s + 0.6, 0.12, ink, NONE, 'bu'); M.sign(0, H + 4.9 - s, 1.5, sw, s, TALLS[name], ink);
    M.tube(0, H + 5.4, 0.7, 0.5, 0.7, trim, 8, 0.3); M.tube(0, H + 6.1, 0.7, 0.07, 3, STEEL, 5, 0.03); M.ball(0, H + 9.1, 0.7, 0.2, 0.2, 0.2, neon2, 6, 4, { kind: NEON });
    roofJunk(M, w, d, top - 0.4, 0, rnd);
  } else if (style === 1) { // a round corner tower with a lantern
    const k = rnd() < 0.5 ? -1 : 1, r = 3.7, cx = k * (w / 2 - r + 0.5), cz = -r + 0.7, T = H + 3.6;
    ground(M, { w, d, r: k > 0 ? [0, 0, 0, 2.6] : [2.6, 0, 0, 0], wall, trim, neon, u });
    storeys(M, { w, d, r: k > 0 ? [0, 0, 0, 2.6] : [2.6, 0, 0, 0], y: G, n, h, wall, trim, neon, u, layer: W.ribbon, ledge: 0.6 });
    for (let j = 0; j <= n; j++) { const y = G + j * h, last = j === n; M.tube(cx, y, cz, r, h, last ? trim : wall, 14, r, { kind: last ? W.block : W.ribbon, bays: 6, u, v0: 0, v1: 1, ao1: 0.87, g: neon2, g0: 0.6, g1: 0.15 }, false); M.tube(cx, y + h * 0.8, cz, r + 0.65, 0.24, trim, 14, r + 0.65); M.tube(cx, y + h * 0.8 + 0.06, cz, r + 0.7, 0.13, neon2, 14, r + 0.7, { kind: NEON }, false); }
    M.tube(cx, 0, cz, r, G, wall, 14, r, { kind: W.lobby, bays: 6, g: WARM, g0: 0.5 }, false); M.tube(cx, G - 0.4, cz, r + 0.2, 0.4, trim, 14);
    M.tube(cx, T, cz, r + 0.3, 0.7, trim, 14); M.tube(cx, T + 0.7, cz, r * 0.62, 2, 0xffe3b0, 10, r * 0.62, { kind: LAMP }, false); for (let i = 0; i < 8; i++) M.box(cx + Math.sin(i * 0.785) * r * 0.66, T + 0.7, cz + Math.cos(i * 0.785) * r * 0.66, 0.22, 2, 0.22, trim, NONE, 'ut');
    M.tube(cx, T + 2.7, cz, r * 0.86, 0.35, trim, 12); M.ball(cx, T + 3.05, cz, r * 0.72, 1.5, r * 0.72, accent, 12, 4, NONE, 0); M.tube(cx, T + 4.4, cz, 0.06, 3.4, STEEL, 5, 0.03); M.quad(cx, T + 6.6, cz, cx + 1.7, T + 6.5, cz + 0.2, cx + 1.7, T + 7.5, cz + 0.2, cx, T + 7.6, cz, accent); M.quad(cx + 1.7, T + 6.5, cz + 0.2, cx, T + 6.6, cz, cx, T + 7.6, cz, cx + 1.7, T + 7.5, cz + 0.2, accent);
    const sw = Math.min(9, w * 0.4), x = -k * w * 0.16; M.box(x, H + 0.9, -0.3, sw + 0.8, sw / WIDE_ASPECT + 0.6, 0.35, ink, NONE, 'u'); M.sign(x, H + 1.2, -0.11, sw, sw / WIDE_ASPECT, WIDES[name], ink); M.neon(x, H + 0.92, -0.08, sw + 0.7, 0.09, 0.06, neon2); M.neon(x, H + sw / WIDE_ASPECT + 1.4, -0.08, sw + 0.7, 0.09, 0.06, neon2);
  } else if (style === 2) { // ziggurat parapet, pilasters and portholes
    ground(M, { w, d, wall, trim: accent, neon, u });
    storeys(M, { w, d, y: G, n, h, wall, trim, neon: 0, wash: neon, u, layer: W.tall, ledge: 0, bay: 2.9 });
    const p = Math.max(3, Math.round(w / 2.9)), s = w / p;
    for (let i = 0; i <= p; i++) { const x = -w / 2 + i * s, c = Math.abs(x) / (w / 2), top = H + 0.9 + (c < 0.7 ? 1.3 : 0) + (c < 0.4 ? 1.6 : 0); M.box(x, G - 0.1, 0.18, 0.62, top - G + 0.5, 0.5, i % 2 ? trim : accent, { g: neon, g0: 0.7, g1: 0.25 }, 'bu'); if (i % 2 === 0) M.neon(x, G + 0.3, 0.46, 0.12, top - G - 0.4, 0.06, neon); }
    M.box(0, H + 0.9, -0.5, w * 0.72, 1.35, 1, wall, { g: neon2, g0: 0.6, g1: 0.2 }, 'u'); M.box(0, H + 2.25, -0.5, w * 0.42, 1.7, 1, wall, { g: neon2, g0: 0.6, g1: 0.2 }, 'u'); M.box(0, H + 3.95, -0.5, w * 0.44, 0.24, 1.2, accent, NONE, 'u'); M.neon(0, H + 4.05, 0.08, w * 0.44, 0.1, 0.1, neon2);
    const sw = Math.min(w * 0.66, 9.5), sh = sw / WIDE_ASPECT; M.sign(0, H + 1.05 + (2.7 - sh) / 2, 0.012 + 0.44, sw, sh, WIDES[name], ink); M.box(0, H + 0.95 + (2.7 - sh) / 2, 0.22, sw + 0.4, sh + 0.2, 0.42, ink, NONE, 'bu');
    for (const k of [-1, 1]) for (let j = 1; j <= n; j++) M.box(k * (w / 2 + 0.05), G + j * h - 0.5, -3, 0.2, 0.3, 6, accent, NONE, 'ub');
    roofJunk(M, w, d, H + 0.5, 0, rnd, rnd() < 0.5);
  } else if (style === 3) { // a liner on land: ribbon glass, racing stripes, a bridge deck on the roof
    const r = Math.min(6, w * 0.24), R2 = Math.min(3.8, r - 1);
    ground(M, { w, d, r, wall, trim, neon, u, layer: W.lobby });
    storeys(M, { w, d, r, y: G, n, h, wall, trim, neon, u, layer: W.ribbon, ledge: 0.5, steps: 7 });
    for (let j = 0; j < n; j++) for (const y of [0.18, 0.36, 0.54]) M.wall(ring(w + 0.12, d + 0.12, r + 0.06, { z: 0.06, steps: 7, lip: 5 }), G + j * h + y, G + j * h + y + 0.09, accent, { only: OUT, g: neon, g0: 0.6, g1: 0.6 });
    const y = H + 0.5; M.wall(ring(w * 0.56, d * 0.5, R2, { z: -2.6, bay: 2.4, u }), y, y + 3, wall, { kind: W.ribbon, g: neon2, g0: 0.6, g1: 0.2 });
    const E = ring(w * 0.56 + 1.6, d * 0.5 + 1.6, R2 + 0.8, { z: -1.8 }); M.wall(E, y + 3, y + 3.35, trim); M.roof(E, y + 3.35, trim); M.ledge(ring(w * 0.4, d * 0.4, R2, { z: -3 }), E, y + 3, trim, false, { ao0: 0.6 }); M.wall(ring(w * 0.56 + 1.7, d * 0.5 + 1.7, R2 + 0.85, { z: -1.75 }), y + 3.1, y + 3.24, neon2, { kind: NEON });
    const f = H + 0.9; for (const q of [0.35, 0.7]) F.wall(ring(w + 0.3, d + 0.3, r + 0.15, { z: 0.15, steps: 7, lip: 5 }), f + q, f + q + 0.06, STEEL, { only: OUT });
    M.tube(0, y + 3.3, -5, 0.22, 6.2, trim, 7, 0.1); M.box(0, y + 7.4, -5, 3.4, 0.1, 0.1, trim); for (const k of [-1, 1]) M.bar(k * 1.7, y + 7.4, -5, k * 3.6, y + 3.4, -5, 0.02, STEEL);
    M.ball(0, y + 9.6, -5, 0.24, 0.24, 0.24, 0xff3030, 6, 4, { kind: NEON });
    const sw = Math.min(8.5, w * 0.42); M.sign(0, y + 3.5, -1.95, sw, sw / WIDE_ASPECT, WIDES[name], ink); M.box(0, y + 3.35, -2.15, sw + 0.4, sw / WIDE_ASPECT + 0.3, 0.36, ink);
  } else if (style === 4) { // fifties: balconies, a breeze block screen, a zigzag roof and a star
    ground(M, { w, d, wall: trim, trim: accent, neon, u, layer: W.lobby });
    storeys(M, { w, d, y: G, n, h, wall, trim, neon: 0, wash: neon, u, layer: W.french, ledge: 0, bay: 3.5 });
    const sx = (rnd() < 0.5 ? -1 : 1) * (w / 2 - 3), bays = Math.max(2, Math.floor((w - 6.4) / 3.5)), bw = (w - 6.4) / bays, x0 = sx > 0 ? -w / 2 + 0.3 : -w / 2 + 6.1;
    M.box(sx, G - 0.2, 0.35, 5, H - G + 2.2, 1.1, trim, NONE, 'bu'); M.quad(sx - 2.1, G + 0.2, 0.93, sx + 2.1, G + 0.2, 0.93, sx + 2.1, H + 1.4, 0.93, sx - 2.1, H + 1.4, 0.93, accent, { kind: W.breeze, uv: [0, 0, 2, Math.round((H - G) / 2.1)], g: neon2, g0: 0.7, g1: 0.5 });
    for (const k of [-1, 1]) M.neon(sx + k * 2.4, G, 0.94, 0.1, H - G + 1.8, 0.08, neon2);
    for (let j = 0; j < n; j++) for (let i = 0; i < bays; i++) { const x = x0 + (i + 0.5) * bw, y = G + j * h; M.box(x, y - 0.12, 0.85, bw - 0.4, 0.2, 1.7, trim, { ao0: 0.8 }, 'b'); M.box(x, y + 0.08, 1.64, bw - 0.4, 0.86, 0.08, (i + j) % 2 ? accent : 0x8fd8e0, { kind: (i + j) % 2 ? PAINT : GLOSS, g: neon, g0: 0.5, g1: 0.3 }, 'bu'); M.neon(x, y - 0.06, 1.73, bw - 0.4, 0.08, 0.04, neon); M.box(x + bw / 2 - 0.2, y + 0.08, 0.8, 0.12, h - 0.3, 1.6, trim, NONE, 'ub'); }
    const z = Math.round(w / 2.6), q = w / z; for (let i = 0; i < z; i++) { const a = -w / 2 + i * q; for (const [p, s, yp, ys] of [[a, a + q / 2, 0, 1.3], [a + q / 2, a + q, 1.3, 0]]) { M.quad(p, H + 0.95 + yp, 2.1, s, H + 0.95 + ys, 2.1, s, H + 0.95 + ys, -5, p, H + 0.95 + yp, -5, trim); M.quad(s, H + 0.78 + ys, 2.1, p, H + 0.78 + yp, 2.1, p, H + 0.78 + yp, -5, s, H + 0.78 + ys, -5, accent, { ao0: 0.75, ao1: 0.5 }); M.quad(p, H + 0.78 + yp, 2.1, s, H + 0.78 + ys, 2.1, s, H + 0.95 + ys, 2.1, p, H + 0.95 + yp, 2.1, neon, { kind: NEON }); } }
    const sy = H + 5.2; M.tube(sx, H + 2, 0.4, 0.13, 3.2, STEEL, 6); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 8, l = i % 2 ? 1.1 : 1.9; M.bar(sx - Math.cos(a) * l, sy - Math.sin(a) * l, 0.4, sx + Math.cos(a) * l, sy + Math.sin(a) * l, 0.4, 0.07, i % 2 ? neon : neon2, { kind: NEON }); }
    const sw = Math.min(8, bays * bw * 0.7), cx = x0 + (bays * bw) / 2; M.box(cx, G - 1.25, at - 0.1, sw + 0.5, sw / WIDE_ASPECT + 0.4, 0.3, ink); M.sign(cx, G - 1.05, at + 0.06, sw, sw / WIDE_ASPECT, WIDES[name], ink);
  } else if (style === 5) { // Mediterranean: arches, awnings and red tiles
    ground(M, { w, d, wall, trim, neon: WARM, u, layer: W.arch, bay: 3.2 });
    storeys(M, { w, d, y: G, n, h, wall, trim, neon: 0, wash: WARM, u, layer: rnd() < 0.5 ? W.arch : W.french, ledge: 0, bay: 3.2 });
    const hip = (x, z, a, b, y, t, c = TILE_RED) => { const p = a / 2, q = b / 2, e = Math.max(0, p - q), s = Math.max(0, q - p); M.quad(x - p, y, z + q, x + p, y, z + q, x + e, y + t, z + s, x - e, y + t, z + s, c, { ao0: 1.05, ao1: 0.85 }); M.quad(x + p, y, z - q, x - p, y, z - q, x - e, y + t, z - s, x + e, y + t, z - s, c, { ao1: 0.85 }); M.quad(x + p, y, z + q, x + p, y, z - q, x + e, y + t, z - s, x + e, y + t, z + s, c, { ao0: 0.95, ao1: 0.8 }); M.quad(x - p, y, z - q, x - p, y, z + q, x - e, y + t, z + s, x - e, y + t, z - s, c, { ao0: 0.95, ao1: 0.8 }); M.quad(x - p, y - 0.02, z - q, x + p, y - 0.02, z - q, x + p, y - 0.02, z + q, x - p, y - 0.02, z + q, trim, { ao0: 0.55, ao1: 0.55 }); };
    hip(0, -d / 2, w + 1.6, d + 1.6, H + 0.9, 3); M.neon(0, H + 0.72, 0.62, w + 1, 0.09, 0.08, neon);
    const k = rnd() < 0.5 ? -1 : 1, x = k * (w / 2 - 2.6); M.box(x, G, -2.2, 5.2, H - G + 4, 5.2, wall, { ao1: 0.94, g: WARM, g0: 0.6, g1: 0.2 }, 'bu'); for (const y of [H + 0.6]) M.quad(x - 1.7, y, 0.42, x + 1.7, y, 0.42, x + 1.7, y + 3.2, 0.42, x - 1.7, y + 3.2, 0.42, trim, { kind: W.arch, uv: [0, 0, 1, 1] }); hip(x, -2.2, 6.2, 6.2, H + 4.2, 2.3); M.tube(x, H + 6.4, -2.2, 0.09, 1.6, STEEL, 5, 0.02);
    for (let j = 0; j < n; j++) for (const q of spread(w / 2 - 5, 6.4)) if (Math.abs(q - x) > 3.4) { awning(M, q - 1.2, q + 1.2, G + j * h + 2.9, 0.05, 1.05, accent, trim, 0.3); F.box(q, G + j * h, 0.45, 2.6, 0.1, 0.9, trim); for (let i = -4; i <= 4; i++) F.box(q + i * 0.3, G + j * h + 0.1, 0.86, 0.04, 0.8, 0.04, DARK, NONE, 'ut'); F.box(q, G + j * h + 0.9, 0.86, 2.6, 0.06, 0.06, DARK); }
    const sw = Math.min(7, w * 0.36); M.box(-k * 1.6, H - 0.55, 0.14, sw + 0.6, sw / WIDE_ASPECT + 0.3, 0.2, 0x3a1d26, NONE, 'b'); M.sign(-k * 1.6, H - 0.4, 0.26, sw, sw / WIDE_ASPECT, WIDES[name], 0x3a1d26);
  } else if (style === 6) { // tall, with fins that run past the roof into a crown of light
    ground(M, { w, d, r: 1.6, wall, trim, neon, u });
    storeys(M, { w, d, r: 1.6, y: G, n, h, wall, trim, neon: 0, wash: neon, u, layer: W.block, ledge: 0.4, every: 1 });
    const p = 5, q = Math.min(1.5, w / 16); for (let i = -p; i <= p; i++) { const x = i * q, t = H + 5.4 - Math.abs(i) * 0.75; M.box(x, G - 0.2, 0.55, 0.34, t - G, 1.5, i % 2 ? trim : accent, { g: i % 2 ? neon : neon2, g0: 0.85, g1: 0.45 }, 'bu'); if (i % 2 === 0) M.neon(x, G + 0.2, 1.33, 0.13, t - G - 0.6, 0.07, neon2); }
    M.box(0, H + 0.4, -1.8, p * q * 2, 3.4, 3.2, wall, { g: neon2, g0: 0.7, g1: 0.3 }, 'u');
    for (let i = 0; i < 3; i++) M.wall(ring(p * q * 2 + 1.4 - i * 1.2, 4.4 - i, 1.2, { z: -0.1 - i * 0.5, steps: 3 }), H + 4 + i * 0.55, H + 4.24 + i * 0.55, i === 1 ? neon2 : neon, { kind: NEON });
    const s = Math.min(9, n * h * 0.62); blade(M, (rnd() < 0.5 ? -1 : 1) * (w / 2 - 1.4), H - s - 0.6, 0.3, s, name, ink, neon);
    roofJunk(M, w, d, H + 0.5, 0, rnd, true);
  } else { // two wings round a palm court with a neon arch
    const q = w * 0.34, back = d * 0.55;
    for (const k of [-1, 1]) {
      const x = (k * (w - q)) / 2, r = k > 0 ? [2.4, 0, 0, 2.4] : [2.4, 0, 0, 2.4];
      M.wall(ring(q, d, r, { x, bay: 3, u, lip: 5 }), 0, G, wall, { kind: W.lobby, plain: true, ao0: 0.86, g: WARM, g0: 0.5, g1: 0.3 });
      storeys(M, { w: q, d, r, x, y: G, n: n - (k > 0 && rnd() < 0.5 ? 1 : 0), h, wall, trim, neon: k > 0 ? neon : neon2, u: u + k * 9, layer: W.deco, ledge: 0.6 });
    }
    M.box(0, 0, -back - (d - back) / 2, w - q * 2 + 0.2, H - 1.2, d - back, wall, NONE, 'bu'); M.quad(-(w / 2 - q), 0, -back + 0.02, w / 2 - q, 0, -back + 0.02, w / 2 - q, H - 1.2, -back + 0.02, -(w / 2 - q), H - 1.2, -back + 0.02, wall, { kind: W.french, uv: [u, 0, u + Math.max(2, Math.round((w - q * 2) / 3)), n + 1], g: neon, g0: 0.6, g1: 0.2 });
    const c = w / 2 - q; M.quad(-c + 0.6, 0.5, -1.5, c - 0.6, 0.5, -1.5, c - 0.6, 0.5, -back + 1.5, -c + 0.6, 0.5, -back + 1.5, POOL, { kind: WATER }); M.box(0, 0, -back / 2, c * 2, 0.46, back, FLOOR, { g: POOL, g1: 0.4 }, 'bu');
    for (const k of [-1, 1]) { put('palm', k * (c - 0.9), 0.4, -1, rnd() * 6, 0.62); put('palm', k * (c - 0.9), 0.4, -back + 1, rnd() * 6, 0.75); }
    let px = 0, py = 0; for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI, x = -Math.cos(a) * (c + 0.4), y = G + 1 + Math.sin(a) * 2.6; if (i) { M.bar(px, py, 0.5, x, y, 0.5, 0.3, trim); M.bar(px, py + 0.1, 0.72, x, y + 0.1, 0.72, 0.07, neon2, { kind: NEON }); M.bar(px * 0.93, py - 0.32, 0.72, x * 0.93, y - 0.32, 0.72, 0.05, neon, { kind: NEON }); } px = x; py = y; }
    for (const k of [-1, 1]) M.box(k * (c + 0.4), 0, 0.5, 0.6, G + 1, 0.6, trim, { g: neon2, g0: 0.6, g1: 0.6 }, 'ut');
    const sw = Math.min(c * 1.7, 8), sh = sw / WIDE_ASPECT; M.box(0, G + 0.6, 0.5, sw + 0.4, sh + 0.3, 0.3, ink); M.sign(0, G + 0.75, 0.67, sw, sh, WIDES[name], ink);
  }
  porch(M, F, put, o, style === 5 ? 3 : style === 4 ? 0 : o.canopy);
  if (style !== 6 && style !== 0 && o.blade) { const s = Math.min(6.4, n * h * 0.8), k = rnd() < 0.5 ? -1 : 1; if (style !== 1 && style !== 5) blade(M, k * (w / 2 - 1), H - s - 0.4, 0.75, s, name, ink, inkOf(name)); }
}

/** A tower with real balconies. o: { w, d, n, r, tint, pal, neon, style, rnd, podium, lift (first floor height) }. */
export function condo(M, F, o) {
  const { w, d, n, r, pal, neon, style, rnd } = o, h = 3.25, base = o.podium ?? 7, u = (rnd() * 60) | 0, glass = o.tint ?? 0xcfe8f0, top = base + n * h, step = style === 3 ? 3 : 1;
  if (base > 0) { // garage podium behind planting, with a lobby
    const P = ring(w + 10, d + 8, 2, { z: 3, bay: 3.6, u, steps: 3 }); M.wall(P, 0, 4.4, pal.trim, { kind: W.lobby, g: WARM, g0: 0.5, g1: 0.3 }); M.wall(P, 4.4, base, pal.wall, { g: neon, g0: 0.7, g1: 0.2 }); M.roof(P, base, 0xd9cfc4); M.wall(ring(w + 10.2, d + 8.2, 2.1, { z: 3.1, steps: 3 }), 4.3, 4.46, neon, { kind: NEON, only: OUT });
    M.quad(-w * 0.3, base + 0.05, 2.4, w * 0.3, base + 0.05, 2.4, w * 0.3, base + 0.05, 0.6, -w * 0.3, base + 0.05, 0.6, POOL, { kind: WATER });
  }
  const R = ring(w, d, r, { bay: 3.4, u, steps: 4 });
  M.wall(R, base, top, glass, { kind: style === 1 ? W.curtain : W.condo, v0: 0, v1: n, ao0: 0.9, g: neon, g0: 0.3, g1: 0 });
  for (let j = 0; j <= n; j += step) {
    const y = base + j * h, wave = style === 2 ? 0.9 * Math.sin(j * 0.55 + u) : 0, g = 1.5 + (style === 3 ? 0.4 : 0), E = ring(w + g * 2, d + g * 2, r + g, { x: wave, z: g, steps: 4 });
    M.wall(E, y, y + 0.3, pal.trim, { ao0: 0.92, only: o.back ? undefined : OUT, g: neon, g0: j < 3 ? 0.5 : 0 }); M.ledge(R, E, y, pal.trim, false, { ao0: 0.56, only: o.back ? undefined : OUT });
    if (j < n) M.wall(E, y + 0.3, y + 1.15, style === 1 ? 0x9fd4dd : 0xbfe3e8, { kind: GLOSS, only: OUT });
    if (j % 6 === 0 || j === n) M.wall(ring(w + g * 2 + 0.1, d + g * 2 + 0.1, r + g, { x: wave, z: g + 0.05, steps: 4 }), y + 0.08, y + 0.22, neon, { kind: NEON, only: OUT });
    if (j === n) M.roof(E, y + 0.3, 0xded6cd);
  }
  if (style !== 3) for (const k of [-1, 1]) M.box(k * w * 0.24, base, d * 0 + 1.2, 0.5, n * h, 1.9, pal.wall, { g: neon, g0: 0.6, g1: 0 }, 'bu'); // party walls that break the balconies up
  const C = ring(w * 0.55, d * 0.55, Math.min(r, d * 0.2), { z: -d * 0.22, bay: 3.4, u, steps: 3 });
  M.wall(C, top, top + 5, pal.wall, { kind: W.curtain }); M.roof(C, top + 5, pal.trim); M.wall(ring(w * 0.55 + 0.2, d * 0.55 + 0.2, Math.min(r, d * 0.2), { z: -d * 0.22 + 0.1, steps: 3 }), top + 4.2, top + 4.9, neon, { kind: NEON });
  if (style === 1 || style === 3) { M.tube(0, top + 5, -d / 2, 0.3, 11, STEEL, 6, 0.06); M.ball(0, top + 16, -d / 2, 0.34, 0.34, 0.34, 0xff2a2a, 6, 4, { kind: NEON }); }
}

/** The taller hotels on Collins Avenue and the blocks behind: fewer pieces, big silhouettes. */
export function collins(M, o) {
  const { w, d, n, pal, neon, neon2, style, name, rnd } = o, h = 3.3, G = 4.6, u = (rnd() * 60) | 0, H = G + n * h, r = style % 2 ? 2.6 : 0, ink = 0x1d1830;
  const R = ring(w, d, r, { bay: 3, u, steps: 3 });
  M.wall(R, 0, G, pal.trim, { kind: W.shop, ao0: 0.86, g: WARM, g0: 0.5, g1: 0.3 });
  M.wall(R, G, H, pal.wall, { kind: [W.deco, W.ribbon, W.tall, W.block, W.french][style % 5], v0: 0, v1: n, ao0: 0.92, g: neon, g0: 0.55, g1: 0.04 });
  M.roof(R, H + 0.3, 0xcfc4bd);
  const line = (y, t, c, k = PAINT, grow = 0.5) => M.wall(ring(w + grow * 2, d + grow * 2, r ? r + grow : 0, { z: grow, steps: 3 }), y, y + t, c, { kind: k, only: k === NEON ? OUT : undefined });
  line(H, 1.1, pal.trim, PAINT, 0.2); line(H + 0.8, 0.16, neon, NEON, 0.28);
  for (let j = 1; j < n; j++) if (style % 5 !== 2) { const E = ring(w + 1, d + 1, r ? r + 0.5 : 0, { z: 0.5, steps: 3 }); M.wall(E, G + j * h - 0.62, G + j * h - 0.42, pal.trim); M.ledge(R, E, G + j * h - 0.62, pal.trim, false, { ao0: 0.6 }); M.ledge(R, E, G + j * h - 0.42, pal.trim, true); }
  if (style === 0 || style === 2) { // central tower with wings of light
    M.box(0, G, -d * 0.3, w * 0.3, H - G + 6, d * 0.66, pal.wall, { g: neon2, g0: 0.5, g1: 0.5 }, 'u');
    for (const k of [-1, 0, 1]) { M.box(k * w * 0.1, G, 0.3, 0.7, H - G + 7 - Math.abs(k) * 1.6, 1.3, pal.trim, { g: neon2, g0: 0.5, g1: 0.7 }, 'bu'); M.neon(k * w * 0.1, G + 1, 0.98, 0.16, H - G + 5 - Math.abs(k) * 1.6, 0.1, neon2); }
    const s = 6.5; M.sign(w * 0.15 + 0.02, H - 1.5, -d * 0.3, s / TALL_ASPECT, s, TALLS[name], ink, 1);
  } else if (style === 1 || style === 4) { // letters on the roof
    const sw = Math.min(w * 0.7, 15), sh = sw / WIDE_ASPECT; for (const z of [-1.2, -1.6]) M.sign(0, H + 2.2, z, sw, sh, WIDES[name], ink, z < -1.4 ? 2 : 0); for (const x of spread(sw / 2 - 0.4, 3)) M.box(x, H + 0.3, -1.9, 0.14, 2 + sh, 0.14, DARK, NONE, 'u'); M.neon(0, H + 2.1, -1.4, sw + 0.4, 0.14, 0.2, neon2); M.neon(0, H + 2.2 + sh, -1.4, sw + 0.4, 0.14, 0.2, neon2);
  } else { // drum and spire
    M.tube(0, H, -d / 2, Math.min(w, d) * 0.28, 5, pal.trim, 12, Math.min(w, d) * 0.28, { kind: W.block, bays: 8, v1: 1, g: neon2, g0: 0.7, g1: 0.3 }); M.tube(0, H + 5, -d / 2, Math.min(w, d) * 0.2, 2.4, pal.accent, 12, 0.4); M.tube(0, H + 7.2, -d / 2, 0.12, 6, STEEL, 5, 0.03); M.tube(0, H + 4.7, -d / 2, Math.min(w, d) * 0.28 + 0.1, 0.2, neon2, 12, Math.min(w, d) * 0.28 + 0.1, { kind: NEON }, false);
  }
  roofJunk(M, w, d, H + 0.3, 0, rnd, rnd() < 0.4);
}

/** Two or three floors of flats round a yard, or a motel. */
export function flats(M, F, put, o) {
  const { w, d, n, pal, neon, rnd } = o, h = 3, u = (rnd() * 60) | 0, H = n * h + 0.3, q = Math.min(9, d * 0.4), yard = rnd() < 0.55;
  const block = (x, z, a, b, turn) => { const R = ring(a, b, 0, { x, z, bay: turn ? 3.6 : 3.4, u }); M.wall(R, 0, H, pal.wall, { kind: W.motel, v0: 0, v1: n, ao0: 0.86, g: WARM, g0: 0.5, g1: 0.15 }); const E = ring(a + 1.6, b + 1.6, 0, { x, z: z + 0.8 }); M.wall(E, H, H + 0.35, pal.trim); M.roof(E, H + 0.35, 0xe9e0d8); M.ledge(R, E, H, pal.trim, false, { ao0: 0.6 }); for (let j = 1; j < n; j++) M.wall(ring(a + 0.3, b + 0.3, 0, { x, z: z + 0.15 }), j * h - 0.1, j * h + 0.12, pal.accent); };
  if (yard) { for (const k of [-1, 1]) block((k * (w - q)) / 2, 0, q, d, 0); block(0, -d + q, w - q * 2, q, 1); M.box(0, 0, -(d - q) / 2, w - q * 2, 0.16, d - q, 0x6aa85c, NONE, 'u'); M.quad(-2.2, 0.2, -2, 2.2, 0.2, -2, 2.2, 0.2, -d + q + 2, -2.2, 0.2, -d + q + 2, POOL, { kind: WATER }); put('palm', -w / 2 + q + 1.2, 0, -3, rnd() * 6, 0.7); put('palm', w / 2 - q - 1.2, 0, -d + q + 2, rnd() * 6, 0.8); }
  else { block(0, 0, w, q + 3, 1); M.box(0, 0, -(q + 3 + d) / 2, w, 0.1, d - q - 3, 0x55555f, NONE, 'u'); }
  M.wall(ring(w + 1.7, d * 0 + 1, 0, { z: 0.85 }), H + 0.1, H + 0.22, neon, { kind: NEON, only: 'f' });
  for (let i = 0; i < 3; i++) M.box((rnd() - 0.5) * w * 0.8, H + 0.35, -2 - rnd() * (q - 3), 1.2, 0.9, 1, 0xaeb4bd);
}

/** Open parking decks with a ramp tower and a sign. */
export function parking(M, o) {
  const { w, d, n, pal, neon, rnd } = o, h = 2.9, u = (rnd() * 40) | 0, R = ring(w, d, 1.5, { bay: 5, u, steps: 2 }), H = n * h;
  M.wall(R, 0, H, pal.trim, { kind: W.park, v0: 0, v1: n, ao0: 0.9 }); M.roof(R, H - 0.6, 0x8d8a92); M.wall(ring(w + 0.4, d + 0.4, 1.7, { z: 0.2, steps: 2 }), H, H + 0.4, pal.wall);
  for (let j = 1; j <= n; j++) M.wall(ring(w + 0.3, d + 0.3, 1.6, { z: 0.15, steps: 2 }), j * h - 0.9, j * h - 0.75, j % 2 ? pal.accent : neon, { kind: j % 2 ? PAINT : NEON });
  const x = w / 2 - 3; M.box(x, 0, 0.6, 5, H + 4.5, 5, pal.wall, { g: neon, g0: 0.7, g1: 0.4 }, 'bu'); M.sign(x, H + 1.6, 3.12, 4.4, 4.4 / WIDE_ASPECT * 1.3, word('PARKING'), 0x1d1830); for (const k of [-1, 1]) M.neon(x + k * 2.3, 1, 3.14, 0.14, H + 2.6, 0.08, neon);
}

/** An art deco picture house: a blade as tall as the building and a lit marquee. */
export function cinema(M, F, put, o) {
  const { w, d, pal, neon, neon2, rnd } = o, H = 13, ink = 0x1d1830;
  M.box(0, 0, -d / 2, w, H, d, pal.wall, { ao0: 0.9, g: neon, g0: 0.7, g1: 0.2 }, 'u');
  for (let i = 0; i < 9; i++) { const x = (i - 4) * (w / 10), t = H + 4.2 - Math.abs(i - 4) * 0.95; M.box(x, 5, 0.35, w / 14, t - 5, 0.9, i % 2 ? pal.trim : pal.accent, { g: i % 2 ? neon : neon2, g0: 0.9, g1: 0.5 }, 'bu'); if (i % 2 === 0) M.neon(x, 6, 0.83, 0.16, t - 6.6, 0.06, neon2); }
  M.box(0, 3.7, 2.2, w * 0.86, 1.9, 4.4, pal.trim, { ao0: 0.8 }, 'b'); M.sign(0, 3.85, 4.42, w * 0.5, 1.6, word('TROPIC'), 0x201028); for (const k of [-1, 1]) { M.quad(k > 0 ? w * 0.26 : -w * 0.42, 3.9, 4.42, k > 0 ? w * 0.42 : -w * 0.26, 3.9, 4.42, k > 0 ? w * 0.42 : -w * 0.26, 5.4, 4.42, k > 0 ? w * 0.26 : -w * 0.42, 5.4, 4.42, 0xfff0c8, { kind: LAMP }); }
  M.neon(0, 3.62, 2.2, w * 0.87, 0.14, 4.5, neon, 'bt'); M.neon(0, 5.52, 2.2, w * 0.87, 0.14, 4.5, neon2, 'bt');
  for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) M.box((i - 3) * w * 0.12, 3.62, 0.9 + j * 1.4, 0.3, 0.06, 0.3, 0xffe0a8, { kind: LAMP }, 't');
  M.quad(-w * 0.4, 0, 0.03, w * 0.4, 0, 0.03, w * 0.4, 3.6, 0.03, -w * 0.4, 3.6, 0.03, pal.trim, { kind: W.lobby, uv: [0, 0, 4, 1], g: WARM, g0: 0.6, g1: 0.6 });
  const s = 12, bw = s / TALL_ASPECT, bx = -w * 0.5 + 0.4; M.box(bx, 6, bw / 2 + 0.2, 0.5, s + 1.4, bw + 0.5, ink, NONE, 'u'); for (const t of [1, 3]) M.sign(bx + (t === 1 ? 0.27 : -0.27), 6.6, bw / 2 + 0.2, bw, s, TALLS[16], ink, t); M.neon(bx, 6, bw + 0.52, 0.3, s + 1.4, 0.1, neon2); M.tube(bx, 6 + s + 1.4, bw / 2 + 0.2, bw / 2 + 0.2, 1.4, neon, 8, 0.1, { kind: NEON });
  for (let i = 0; i < 5; i++) put('stand', -3 + i * 1.3, 0, 2.6 + rnd(), rnd() * 6, 1, SHIRTS[(rnd() * 10) | 0]);
}

/** A Spanish mission church with a bell tower. */
export function church(M, put, o) {
  const { w, d, rnd } = o, c = 0xfff1dc, H = 9, k = w * 0.3;
  const roof = (x, a, z0, z1, y, t) => { M.quad(x - a, y, z0, x, y + t, z0, x, y + t, z1, x - a, y, z1, TILE_RED, { ao0: 0.95 }); M.quad(x, y + t, z0, x + a, y, z0, x + a, y, z1, x, y + t, z1, TILE_RED); };
  M.box(0, 0, -d / 2, k * 2, H, d, c, { ao0: 0.9, g: WARM, g0: 0.7, g1: 0.1 }, 'ut'); M.quad(-k, H, 0, k, H, 0, k * 0.12, H + 4.6, 0, -k * 0.12, H + 4.6, 0, c, { g: WARM, g0: 0.3 }); M.wall(ring(k * 2 + 0.1, d, 0, { z: -0.05, bay: 5 }), 1, H - 1, c, { kind: W.arch, only: 'rl' }); roof(0, k + 0.5, -0.1, -d, H, 4.4); M.quad(k, H, -d, -k, H, -d, -0.1, H + 4.4, -d, 0.1, H + 4.4, -d, c);
  M.quad(-2, 0, 0.05, 2, 0, 0.05, 2, 6, 0.05, -2, 6, 0.05, 0xf2dcc0, { kind: W.arch, uv: [0, 0, 1, 1] });
  const x = k + 2.6; M.box(x, 0, -3, 5, 17, 5, c, { ao0: 0.9, g: WARM, g0: 0.7, g1: 0.3 }, 'u'); M.box(x, 17, -3, 5.8, 0.5, 5.8, 0xffffff); for (const a of [-1, 1]) for (const b of [-1, 1]) M.box(x + a * 1.9, 17.5, -3 + b * 1.9, 1, 4, 1, c, { g: 0xffc87a, g0: 0.9, g1: 0.6 }, 'ut'); M.box(x, 21.5, -3, 5.4, 0.5, 5.4, 0xffffff); M.tube(x, 18.4, -3, 0.9, 1.5, 0xc79a4a, 8, 0.4); M.tube(x, 22, -3, 3.4, 5.6, TILE_RED, 8, 0.05); M.box(x, 27.4, -3, 0.16, 2.4, 0.16, 0xffe6a0, { kind: LAMP }); M.box(x, 28.7, -3, 1.2, 0.16, 0.16, 0xffe6a0, { kind: LAMP });
  for (const s of [-1, 1]) put('palm', s * (k + 5.5), 0, 3 + rnd() * 2, rnd() * 6, 1.05);
}

/** The tower that keeps the pressure up, painted like a beach ball. */
export function waterTower(M, o) {
  const H = o.h ?? 26, r = 6.4, a = o.pal.wall, b = o.pal.accent;
  for (let i = 0; i < 6; i++) { const t = (i * Math.PI) / 3, s = Math.sin(t), c = Math.cos(t), p = ((i + 1) * Math.PI) / 3; M.bar(s * 6.6, 0, c * 6.6, s * 5, H, c * 5, 0.3, 0xf4f1ee); for (const y of [0.33, 0.66]) { const q = 6.6 - 1.6 * y; M.bar(s * q, H * y, c * q, Math.sin(p) * q, H * y, Math.cos(p) * q, 0.12, 0xe2dcd8); } }
  M.tube(0, 0, 0, 0.9, H, 0xe8e2de, 8, 0.9, NONE, false);
  M.ball(0, H + 1.5, 0, r, 3.4, r, b, 16, 6, { g: 0xff5fa8, g0: 0.9 }); M.tube(0, H + 1.5, 0, r, 5, a, 16, r, { ao0: 0.92, g: 0x35d8ff, g0: 0.7, g1: 0.35 }, false); M.tube(0, H + 1.2, 0, r + 1, 0.3, 0xffffff, 16, r + 1, { ao0: 0.8 }); M.tube(0, H + 1.28, 0, r + 1.05, 0.14, 0xff3fa0, 16, r + 1.05, { kind: NEON }, false); M.ball(0, H + 6.5, 0, r, 3, r, b, 16, 3, NONE, 0); M.tube(0, H + 9.4, 0, 0.1, 3, STEEL, 5, 0.04); M.ball(0, H + 12.4, 0, 0.3, 0.3, 0.3, 0xff2a2a, 6, 4, { kind: NEON });
  for (let i = 0; i < 4; i++) { const t = (i * Math.PI) / 2, s = Math.sin(t) * (r + 0.05), c = Math.cos(t) * (r + 0.05); M.sign(s, H + 2.6, c, 8.6, 2.2, word('Starfish'), a, i); }
}

/** A row of small shops, each with its own front. */
export function shops(M, F, put, o) {
  const { w, d, rnd } = o, n = Math.max(2, Math.round(w / 8)), s = w / n, names = ['SURF SHOP', 'Gelato', 'RECORDS', 'CAFÉ', 'CIGARS', 'BIKES', 'Boutique', 'DINER', 'TIKI BAR'];
  let pick = (rnd() * 9) | 0;
  for (let i = 0; i < n; i++) {
    const pal = PAL[(o.tone + i * 5) % PAL.length], x = -w / 2 + (i + 0.5) * s, up = rnd() < 0.55 ? 1 : 0, H = 4.6 + up * 3.3, [ne, n2] = NEONS[(o.tone + i) % NEONS.length], R = ring(s - 0.06, d, 0, { x, bay: 2.6, u: i * 7 });
    M.wall(R, 0, 4.4, pal.wall, { kind: W.shop, plain: true, ao0: 0.88, g: WARM, g0: 0.7, g1: 0.4 }); if (up) M.wall(R, 4.4, 4.4 + 3.3, pal.wall, { kind: [W.french, W.arch, W.deco, W.tall][(i + o.tone) % 4], plain: true, g: ne, g0: 0.6, g1: 0.2 });
    const t = 4.4 + up * 3.3; M.box(x, t, -d / 2 + 0.08, s, 0.9, d + 0.3, pal.trim, { top: 0xd8cfc8 }, 'u');
    const crown = (i + o.tone) % 3; if (crown === 0) { M.box(x, t + 0.9, -0.2, s * 0.6, 0.9, 0.7, pal.wall, NONE, 'u'); M.box(x, t + 1.8, -0.2, s * 0.3, 0.7, 0.7, pal.accent, NONE, 'u'); } else if (crown === 1) M.tube(x, t + 0.9, -0.3, s * 0.3, 0.01, pal.wall, 12, s * 0.3), M.ball(x, t + 0.9, -0.3, s * 0.32, 1.5, 0.35, pal.wall, 12, 3, NONE, 0);
    M.neon(x, t + 0.7, 0.26, s - 0.2, 0.1, 0.05, ne); awning(M, x - s / 2 + 0.3, x + s / 2 - 0.3, 3.35, 0.05, 1.6, pal.accent, 0xfff6ea, 0.6);
    const sw = Math.min(s - 1.2, 5.6); M.box(x, 3.42, 0.12, sw + 0.3, sw / WIDE_ASPECT + 0.16, 0.2, 0x1d1830, NONE, 'b'); M.sign(x, 3.5, 0.235, sw, sw / WIDE_ASPECT, word(names[pick++ % 9]), 0x1d1830);
    if (rnd() < 0.7) put('table', x - 1.6, 0.05, 2.7, 0, 1, 0xffffff), put('sit', x - 0.9, 0.05, 2.7, -Math.PI / 2, 1, SHIRTS[(rnd() * 10) | 0]); if (rnd() < 0.7) put('stand', x + 1.4, 0.05, 1.9 + rnd() * 1.5, rnd() * 6, 1, SHIRTS[(rnd() * 10) | 0]);
  }
}

/** A white or pastel villa with a pool, for the bay side. */
export function villa(M, F, put, o) {
  const { w, d, pal, neon, rnd } = o, s = (rnd() * 3) | 0, u = (rnd() * 40) | 0;
  M.box(0, 0, -d / 2 + 4, w + 3, 0.3, d + 8, 0xe9dccf, NONE, 'u');
  if (s === 0) { // modern: stacked white boxes with deep eaves
    M.wall(ring(w * 0.9, d * 0.7, 0, { bay: 3.4, u }), 0.3, 3.7, 0xffffff, { kind: W.condo, g: WARM, g0: 0.6, g1: 0.4 }); M.box(0, 3.7, -d * 0.3, w * 0.98, 0.4, d * 0.8 + 1.6, pal.trim, { ao0: 0.9 }, ''); M.neon(0, 3.78, -d * 0.3, w * 0.99, 0.1, d * 0.8 + 1.7, 0xffc88a, 'bt');
    M.wall(ring(w * 0.55, d * 0.6, 0, { x: w * 0.14, z: -0.8, bay: 3.4, u }), 4.1, 7.3, 0xffffff, { kind: W.condo, g: WARM, g0: 0.6, g1: 0.4 }); M.box(w * 0.14, 7.3, -d * 0.3, w * 0.68, 0.4, d * 0.7 + 1.6, pal.trim, { ao0: 0.9 }, ''); M.neon(w * 0.14, 7.38, -d * 0.3, w * 0.69, 0.1, d * 0.7 + 1.7, neon, 'bt'); M.box(-w * 0.3, 0.3, -2, 3, 8.4, 3.4, pal.accent, { g: neon, g0: 0.6, g1: 0.3 }, 'u');
  } else if (s === 1) { // Spanish
    M.wall(ring(w * 0.9, d * 0.7, 0, { bay: 3.2, u }), 0.3, 3.7, pal.wall, { kind: W.arch, g: WARM, g0: 0.7, g1: 0.3 }); M.wall(ring(w * 0.6, d * 0.6, 0, { z: -0.5, bay: 3.2, u }), 3.7, 7, pal.wall, { kind: W.french, g: WARM, g0: 0.4 });
    for (const [a, b, y, z] of [[w * 0.96, d * 0.76, 3.7, -d * 0.35], [w * 0.68, d * 0.68, 7, -d * 0.31]]) { const p = a / 2, q = b / 2, e = Math.max(0.2, p - q), t = 2.2; M.quad(-p, y, z + q, p, y, z + q, e, y + t, z, -e, y + t, z, TILE_RED); M.quad(p, y, z - q, -p, y, z - q, -e, y + t, z, e, y + t, z, TILE_RED, { ao0: 0.9 }); M.quad(p, y, z + q, p, y, z - q, e, y + t, z, e, y + t, z, TILE_RED, { ao0: 0.92 }); M.quad(-p, y, z - q, -p, y, z + q, -e, y + t, z, -e, y + t, z, TILE_RED, { ao0: 0.92 }); }
  } else { // streamlined
    M.wall(ring(w * 0.9, d * 0.7, 3.4, { bay: 3, u }), 0.3, 3.8, pal.wall, { kind: W.ribbon, g: neon, g0: 0.7, g1: 0.2 }); const E = ring(w * 0.9 + 1.4, d * 0.7 + 1.4, 4.1, { z: 0.7 }); M.wall(E, 3.8, 4.2, pal.trim); M.roof(E, 4.2, pal.trim); M.wall(ring(w * 0.9 + 1.5, d * 0.7 + 1.5, 4.15, { z: 0.75 }), 3.92, 4.05, neon, { kind: NEON });
    M.wall(ring(w * 0.5, d * 0.5, 3, { x: -w * 0.14, z: -1.4, bay: 3, u }), 4.2, 7.4, pal.wall, { kind: W.ribbon, g: neon, g0: 0.7, g1: 0.2 }); const T = ring(w * 0.5 + 1.2, d * 0.5 + 1.2, 3.6, { x: -w * 0.14, z: -0.8 }); M.wall(T, 7.4, 7.8, pal.trim); M.roof(T, 7.8, pal.trim);
  }
  hedge(M, -w / 2 - 1, 7.6, -2.4, 7.6, 1.5); hedge(M, 2.4, 7.6, w / 2 + 1, 7.6, 1.5); for (const k of [-1, 1]) { M.box(k * 2.2, 0, 7.6, 0.7, 2, 0.7, pal.trim, NONE, 'u'); M.ball(k * 2.2, 2.25, 7.6, 0.26, 0.26, 0.26, 0xffd59a, 6, 4, { kind: LAMP }); put('palm', k * (w * 0.42), 0.2, 4 + rnd() * 1.6, rnd() * 6, 0.85 + rnd() * 0.3); }
  if (rnd() < 0.7) put('classic', w * 0.22, 0.3, 4.2, Math.PI / 2 + 0.2, 1, [0xff6f91, 0x5fd0d6, 0xffffff, 0xffd45e][(rnd() * 4) | 0]);
}
/** A clipped hedge along a line on the ground. */
export function hedge(M, x0, z0, x1, z1, h = 1.1, c = 0x2f7a45, t = 0.9) { M.box((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.abs(x1 - x0) || t, h, Math.abs(z1 - z0) || t, c, { ao0: 0.62, ao1: 1.1, g: 0x7dffb0, g0: 0.16 }); }

/**
 * A fifties resort: a long curved slab of balconies behind a low lobby, a sweeping car porch and the name on the roof.
 * o: { w (chord), n floors, bend (metres the middle stands back; negative = bows out), pal, neon, neon2, name, rnd }
 */
export function resort(M, F, put, o) {
  const { w, n, pal, neon, neon2, name, rnd } = o, G = 6.4, h = 3.35, H = G + n * h, D = 17, seg = 14, u = (rnd() * 40) | 0, bend = o.bend, ink = 0x1d1830;
  // the slab follows an arc: front points, with outward normals
  const P = []; for (let i = 0; i <= seg; i++) { const t = (i / seg) * 2 - 1; P.push([(t * w) / 2, -bend * (1 - t * t), Math.atan2(-2 * bend * t * 2, w)]); }
  const strip = (y0, y1, off, c, k) => { for (let i = 0; i < seg; i++) { const [x0, z0, a0] = P[i], [x1, z1, a1] = P[i + 1]; M.quad(x0 + Math.sin(-a0) * off, y0, z0 + Math.cos(a0) * off, x1 + Math.sin(-a1) * off, y0, z1 + Math.cos(a1) * off, x1 + Math.sin(-a1) * off, y1, z1 + Math.cos(a1) * off, x0 + Math.sin(-a0) * off, y1, z0 + Math.cos(a0) * off, c, k); } };
  const flat = (y, a, b, c, up, k = NONE) => { for (let i = 0; i < seg; i++) { const [x0, z0, a0] = P[i], [x1, z1, a1] = P[i + 1], p = (x, z, q, r) => [x + Math.sin(-q) * r, z + Math.cos(q) * r], A = p(x0, z0, a0, a), B = p(x1, z1, a1, a), C = p(x1, z1, a1, b), E = p(x0, z0, a0, b); if (up) M.quad(A[0], y, A[1], B[0], y, B[1], C[0], y, C[1], E[0], y, E[1], c, k); else M.quad(E[0], y, E[1], C[0], y, C[1], B[0], y, B[1], A[0], y, A[1], c, k); } };
  const bays = Math.round(w / seg / 3.4) || 1;
  for (let i = 0; i < seg; i++) { // glass walls, front and back
    const [x0, z0] = P[i], [x1, z1] = P[i + 1], uv = [u + i * bays, 0, u + (i + 1) * bays, n];
    M.quad(x0, G, z0, x1, G, z1, x1, H, z1, x0, H, z0, pal.wall, { kind: W.condo, uv, g: neon, g0: 0.4, g1: 0.05 }); M.quad(x1, G, z1 - D, x0, G, z0 - D, x0, H, z0 - D, x1, H, z1 - D, pal.wall, { kind: W.deco, uv });
    M.quad(x0, 0, z0 + 0.5, x1, 0, z1 + 0.5, x1, G, z1 + 0.5, x0, G, z0 + 0.5, pal.trim, { kind: W.lobby, uv: [i, 0, i + 1, 1], g: WARM, g0: 0.6, g1: 0.4 });
  }
  for (const k of [0, seg]) { const [x, z] = P[k], s = k ? 1 : -1; M.box(x + s * 0.5, 0, z - D / 2 + 0.6, 1.4, H + 2.2, D + 3.4, pal.trim, { g: neon2, g0: 0.7, g1: 0.35 }, 'u'); M.neon(x + s * 1.23, 1, z + 2.1, 0.08, H, 0.14, neon2, 'u'); M.neon(x + s * 0.5, 1, z + 2.34, 0.14, H + 0.8, 0.07, neon2, 'b'); for (let j = 0; j < 5; j++) M.box(x + s * 1.24, H - 3 - j * 1.6, z - D / 2, 0.12, 0.5, 9, pal.accent, NONE, 'u'); }
  for (let j = 0; j < n; j++) { const y = G + j * h; flat(y, 1.8, 0, pal.trim, false, { ao0: 0.6, ao1: 0.5 }); strip(y, y + 0.32, 1.8, pal.trim, j < 3 ? { g: neon, g0: 0.5, g1: 0.5 } : NONE); strip(y + 0.32, y + 1.12, 1.76, j % 2 ? pal.wall : 0xc2e8ea, { kind: j % 2 ? PAINT : GLOSS }); if (j % 3 === 0) strip(y + 0.1, y + 0.23, 1.85, neon, { kind: NEON }); for (let i = 1; i < seg; i++) { const [x, z] = P[i]; if (i % 2 === 0) M.box(x, y + 0.3, z + 0.9, 0.16, h - 0.3, 1.8, pal.trim, NONE, 'ubt'); } }
  flat(H, 2, -D - 0.4, 0xdad0c6, true); strip(H - 0.1, H + 1.4, 2, pal.trim, NONE); flat(H - 0.1, 2, 0, pal.trim, false, { ao0: 0.6 }); strip(H + 0.9, H + 1.12, 2.06, neon, { kind: NEON });
  // penthouse and letters on the roof
  const m = -bend; M.wall(ring(w * 0.34, 10, 3, { z: m - 3, bay: 3.4, u }), H, H + 4.4, pal.wall, { kind: W.curtain, g: neon2, g0: 0.6 }); const E = ring(w * 0.34 + 3, 13, 4.5, { z: m - 1.5 }); M.wall(E, H + 4.4, H + 4.9, pal.trim); M.roof(E, H + 4.9, pal.trim); M.wall(ring(w * 0.34 + 3.1, 13.1, 4.5, { z: m - 1.45 }), H + 4.55, H + 4.73, neon2, { kind: NEON });
  const sw = Math.min(26, w * 0.36), sh = sw / WIDE_ASPECT; M.sign(0, H + 5.4, m - 2, sw, sh, WIDES[name], ink); M.sign(0, H + 5.4, m - 2.3, sw, sh, WIDES[name], ink, 2); for (const x of spread(sw / 2 - 1, 5)) M.box(x, H + 4.9, m - 2.6, 0.2, sh + 0.4, 0.2, DARK, NONE, 'u');
  // lobby roof: a wavy slab over the drive, on slanted legs
  const L = w * 0.5, z0 = 3, z1 = 17, waves = 10; for (let i = 0; i < waves; i++) { const a = -L / 2 + (i * L) / waves, b = a + L / waves, ya = 5.6 + 0.7 * Math.sin(i * 1.05), yb = 5.6 + 0.7 * Math.sin((i + 1) * 1.05); M.quad(a, ya + 0.35, z1, b, yb + 0.35, z1, b, yb + 0.35, z0, a, ya + 0.35, z0, pal.trim); M.quad(b, yb, z1, a, ya, z1, a, ya, z0, b, yb, z0, 0xffe6cc, { ao0: 0.8, ao1: 0.7, g: WARM, g0: 0.9, g1: 0.9 }); M.quad(a, ya, z1, b, yb, z1, b, yb + 0.35, z1, a, ya + 0.35, z1, neon, { kind: NEON }); M.quad(b, yb, z0, a, ya, z0, a, ya + 0.35, z0, b, yb + 0.35, z0, pal.trim); if (i % 2) M.box((a + b) / 2, (ya + yb) / 2 - 0.05, (z0 + z1) / 2, 0.8, 0.08, 6, 0xffdca8, { kind: LAMP }, 't'); }
  for (const k of [-1, 0, 1]) for (const z of [5, 15]) M.bar(k * L * 0.38 - 1.1, 0, z, k * L * 0.38 + 0.5, 5.7, z, 0.24, pal.trim, { g: WARM, g0: 0.6, g1: 0.9 });
  put('classic', -3, 0.02, 11, Math.PI / 2, 1, 0xff7fa0); put('classic', 5, 0.02, 11, Math.PI / 2, 1, 0xf6f2ea); put('stand', 0.8, 0, 7, 0, 1, 0xb8284f);
}
/** The name of a resort by the road: curved wall, letters, a fountain or a tall sculpture. */
export function gateSign(M, F, put, o) {
  const { pal, neon, neon2, name, rnd, style } = o, ink = 0x1d1830, sw = 9, sh = sw / WIDE_ASPECT;
  M.box(0, 0, 0, 14, 0.7, 2.6, pal.trim, NONE, 'u'); for (let i = 0; i < 9; i++) M.ball(-6 + i * 1.5, 0.7, 0.9, 0.9, 0.55, 0.6, i % 3 ? 0x3a8f54 : 0xff5f94, 6, 3, { g: neon, g0: 0.4 });
  M.box(0, 0.7, -0.3, 11, sh + 1, 0.6, pal.wall, { g: neon, g0: 0.9, g1: 0.4 }, 'u'); M.box(0, 1, 0, 10, sh + 0.4, 0.12, ink, NONE, 'bu'); M.sign(0, 1.2, 0.08, sw, sh, WIDES[name], ink); M.neon(0, sh + 1.7, -0.3, 11.2, 0.13, 0.7, neon2, 'u');
  if (style === 0) for (let i = 0; i < 5; i++) { const x = -7.6 - i * 0.55, t = 9 - i * 1.5; M.box(x, 0, -0.3, 0.3, t, 1.6 - i * 0.2, i % 2 ? pal.trim : pal.accent, { g: neon2, g0: 0.8, g1: 0.5 }, 'u'); M.neon(x, 0.7, 0.52 - i * 0.1, 0.1, t - 0.8, 0.06, i % 2 ? neon : neon2); }
  else if (style === 1) { const x = -8.6; M.tube(x, 0, -0.3, 0.24, 10, STEEL, 7, 0.18); for (let i = 0; i < 9; i++) { const a = (i * Math.PI) / 9, l = i % 2 ? 1.2 : 2.3; M.bar(x - Math.cos(a) * l, 10 - Math.sin(a) * l, -0.3, x + Math.cos(a) * l, 10 + Math.sin(a) * l, -0.3, 0.08, i % 2 ? neon : 0xffd45e, { kind: NEON }); } }
  else { const x = -9.5; M.tube(x, 0, 0, 3.4, 0.7, pal.trim, 14, 3.4); M.disc(x, 0.74, 0, 3.1, POOL, 14, WATER); M.tube(x, 0.7, 0, 0.5, 1.4, pal.trim, 8, 0.4); M.tube(x, 2.1, 0, 0.4, 0.4, pal.trim, 12, 1.7); M.disc(x, 2.52, 0, 1.6, POOL, 12, WATER); for (let i = 0; i < 8; i++) { const a = i * 0.785; M.bar(x, 3.8, 0, x + Math.sin(a) * 1.4, 2.5, Math.cos(a) * 1.4, 0.06, 0xd8f6ff, { kind: GLOSS, g: neon2, g0: 1, g1: 0.6 }); } }
}
