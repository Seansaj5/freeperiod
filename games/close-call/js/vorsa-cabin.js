// Cabins of the four Vorsas. Each follows the layout of the real thing it is modelled on:
//   rs3  an angular hood with hexagonal vents either side of the dials, the screen set into the dash and turned to you
//   rs5  one vent line running the width of a flat dash, a free-standing tablet, a carbon inlay
//   rs7  a black glass panel across the dash with two touchscreens stacked in it, light lines, almost no buttons
//   r8   everything faces the driver: an arc over the dials, no centre screen, round jet vents, three climate dials
// Dash parts are placed with `put` (dashboard.js mount): there x runs to the driver's right, y up, z back to the driver.
import * as THREE from 'three';
import { Geo, screenPlane, shade } from './cabin-kit.js';
import { mount } from './dashboard.js';
import { glyphs } from './fascia.js';
import { VORSA_SCREENS, wheelLegend } from './vorsa-gauges.js';

const PI = Math.PI, black = 0x08090c, piano = 0x0c0d11, satin = 0x363b45, alu = 0xc3c8d0, chrome = 0xdde1e7, white = 0xeef1f5;
const css = (n) => `#${n.toString(16).padStart(6, '0')}`;
const lerp = (a, b, t) => a + (b - a) * t, sat = (v) => Math.min(1, Math.max(0, v));
const seq = (n, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
export const DIALS = [768, 288]; // the dial sheet, pixels

// ---------------------------------------------------------------- small parts

/** Raised lettering in the x-y plane, facing +z. */
function letters(G, word, x, y, z, size, weight, hex, slot = 'metal') {
  const w = size * 0.74, gap = size * 0.3, total = word.length * w + (word.length - 1) * gap;
  [...word].forEach((ch, i) => {
    const o = x - total / 2 + i * (w + gap), p = (l, k) => [o + (+l[k] / 8) * w, y + (+l[k + 1] / 8 - 0.5) * size];
    for (const l of glyphs[ch]) for (let k = 2; k < l.length; k += 2) {
      const a = p(l, k - 2), b = p(l, k), dx = b[0] - a[0], dy = b[1] - a[1], m = weight / 2 / Math.hypot(dx, dy), nx = -dy * m, ny = dx * m;
      G.quad([a[0] - ny + nx, a[1] + nx + ny, z], [a[0] - ny - nx, a[1] + nx - ny, z], [b[0] + ny - nx, b[1] - nx - ny, z], [b[0] + ny + nx, b[1] - nx + ny, z], hex, [x, y, z - 1], slot);
    }
  });
}
/** The marque, four linked diamonds. */
function marque(G, x, y, z, s, hex = chrome) {
  for (let i = 0; i < 4; i++) { const c = x + (i - 1.5) * s * 1.36; G.tube([[c - s, y, z], [c, y + s, z + (i % 2) * 0.0004], [c + s, y, z], [c, y - s, z + (i % 2) * 0.0004]], s * 0.13, 5, hex, 'metal', { closed: true }); }
}
const ring = (pts, k, z, ky = k) => pts.map(([x, y]) => [x * k, y * ky, z]);
/** A shaped air vent: collar, bright rim, dark throat, slats and a thumb tab. */
function vent(G, R, pts, w, h, { slats = 3, collar = R.dash, rim = alu, half = () => w / 2 } = {}) {
  G.loft([ring(pts, 1.14, -0.04, 1.18), ring(pts, 1.13, -0.004, 1.17), ring(pts, 1.07, 0.004, 1.09), ring(pts, 1.0, 0.004)], collar, 'soft', { ctr: [0, 0, -0.02] });
  G.tube(ring(pts, 1.015, 0.005, 1.02), 0.0021, 6, rim, 'metal', { closed: true });
  G.tube(ring(pts, 0.95, 0.0035, 0.94), 0.0011, 5, R.accent, 'soft', { closed: true });
  G.loft([ring(pts, 1, 0.004), ring(pts, 0.93, -0.004), ring(pts, 0.84, -0.03)], black, 'trim', { ctr: [0, 0, -0.012], flip: true });
  G.loft([ring(pts, 0.84, -0.03), ring(pts, 0.01, -0.03)], 0x030304, 'trim', { ctr: [0, 0, -1] });
  for (let i = 0; i < slats; i++) { const y = ((i + 1) / (slats + 1) - 0.5) * h; G.at(0, y, -0.004, 0.26, 0, 0, () => G.rbox(0, 0, 0, half(y) * 2 * 0.93, 0.0026, 0.013, 0.001, satin, 'trim')); }
  G.rbox(0, 0, 0.0035, 0.007, h * 0.3, 0.006, 0.002, piano, 'trim'); G.rbox(0, 0, 0.0068, 0.0038, h * 0.2, 0.001, 0.0008, alu, 'metal');
}
function hexVent(G, R, w, h, opt) { const c = h * 0.42; vent(G, R, [[-w / 2, 0], [-w / 2 + c, h / 2], [w / 2 - c, h / 2], [w / 2, 0], [w / 2 - c, -h / 2], [-w / 2 + c, -h / 2]], w, h, { half: (y) => w / 2 - c * Math.abs(y) / (h / 2), ...opt }); }
/** The R8's round jets: a knurled aluminium collar round a five-blade turbine. */
function jet(G, R, r, hi) {
  G.lathe([[r + 0.012, -0.04], [r + 0.012, -0.002], [r + 0.009, 0.004]], 40, R.dash, 'soft');
  G.lathe([[r + 0.0095, 0.002], [r + 0.009, 0.009], [r + 0.005, 0.0125], [r + 0.001, 0.0125], [r - 0.002, 0.008]], 44, alu, 'metal');
  G.lathe([[r - 0.0015, 0.0086], [r - 0.004, 0.0066]], 40, R.accent, 'soft');
  G.lathe([[r - 0.002, 0.008], [r - 0.005, 0], [r - 0.009, -0.026]].map((q) => q), 36, black, 'trim'); G.lathe([[r, -0.026], [0, -0.026]], 28, 0x030304, 'trim');
  if (hi) for (let i = 0; i < 40; i++) G.at(0, 0, 0, 0, 0, (i * PI) / 20, () => G.box(0, r + 0.0094, 0.0062, 0.0014, 0.0012, 0.0058, 0x7c828c, 'metal'));
  for (let i = 0; i < 5; i++) G.at(0, 0, 0, 0, 0, (i * 2 * PI) / 5, () => G.at(0, r * 0.52, -0.004, 0, 0.42, 0.12, () => G.rbox(0, 0, 0, 0.0085, r * 0.76, 0.003, 0.001, satin, 'trim')));
  G.lathe([[0.0105, -0.006], [0.0105, 0.004], [0.0085, 0.007], [0, 0.0075]], 24, piano, 'trim'); G.lathe([[0.0092, 0.0058], [0.0078, 0.0074], [0.0068, 0.0076]], 24, chrome, 'metal');
}
/** A row of piano-key switches with a bright lower edge. marks: indexes that glow in the accent colour. */
function keys(G, R, x, y, w, h, n, marks = []) {
  const p = w / n;
  G.rbox(x, y, -0.004, w + 0.008, h + 0.008, 0.01, 0.003, black, 'trim');
  for (let i = 0; i < n; i++) {
    const c = x - w / 2 + p * (i + 0.5);
    G.at(c, y, 0.002, -0.1, 0, 0, () => { G.rbox(0, 0, 0, p - 0.0022, h, 0.007, 0.002, 0x15181e, 'trim'); G.rbox(0, -h / 2 + 0.0016, 0.0034, p - 0.004, 0.0024, 0.002, 0.0008, alu, 'metal'); G.box(0, h * 0.12, 0.0037, p * 0.24, 0.0012, 0.0004, marks.includes(i) ? R.glow : 0xb9c2ce, 'glow'); G.box(0, h * 0.12 + 0.0032, 0.0037, p * 0.12, 0.0012, 0.0004, marks.includes(i) ? R.glow : 0xb9c2ce, 'glow'); });
  }
}
/** A knurled rotary knob facing +z. */
function dial(G, x, y, r, d, hi, { cap = piano, ringed = true, slot = 'metal', hex = 0x9aa0a9 } = {}) {
  G.at(x, y, 0, 0, 0, 0, () => {
    G.lathe([[r + 0.004, -0.002], [r + 0.004, 0.002], [r + 0.001, 0.003]], 36, black, 'trim');
    G.lathe([[r, 0], [r, d - 0.002], [r - 0.002, d], [r * 0.8, d]], 40, hex, slot);
    if (ringed) G.lathe([[r - 0.0005, d - 0.0012], [r - 0.002, d + 0.0006], [r * 0.84, d + 0.0006]], 40, chrome, 'metal');
    G.lathe([[r * 0.84, d - 0.0008], [0, d - 0.0008]], 32, cap, 'trim');
    if (hi) for (let i = 0; i < 44; i++) G.at(0, 0, 0, 0, 0, (i * PI) / 22, () => G.box(0, r, d * 0.45, 0.0011, 0.0011, d * 0.72, 0x50565f, 'metal'));
  });
}
/** A running stitch along points: every other gap is thread. */
function stitch(G, pts, hex, r = 0.0007) { for (let i = 1; i < pts.length; i += 2) G.tube([pts[i - 1], pts[i]], r, 4, hex, 'soft', { caps: false }); }

/** A sheet of glass with its canvas. draw(g, W, H, accent, state) fills it. */
function glass(screen, R, x, y, z, w, h, px, draw, state) {
  const s = screen(x, y, w, h, px[0], px[1]);
  s.mesh.position.z = z; draw(s.g, px[0], px[1], css(R.glow), state); s.tex.needsUpdate = true;
  return s;
}

// ---------------------------------------------------------------- the dash moulding

/**
 * Sweep a profile across the car. prof: [z, y, slot, colour, [from, to]?] from the windscreen, over the pad and down;
 * the slot and colour belong to the band that ends at that point. x is the car's (the driver sits at +x).
 */
function sweep(c, prof, { rise = 0.036, back = 0.12, bow = 0.006 } = {}) {
  const { G, X, yd, zd, hi } = c, xs = seq(hi ? 60 : 30, -X, X), W = (x) => (Math.abs(x) / X) ** 4;
  const at = (x, z, y) => { const k = z > 0.02 ? Math.max(0, 1 - (z - 0.02) / 0.2) : 1; return [x, yd + y + W(x) * rise * k, zd + z + (-W(x) * back + Math.cos(x * 4.6) * bow) * k]; };
  for (let i = 1; i < prof.length; i++) {
    const [z0, y0] = prof[i - 1], [z1, y1, slot, hex, range] = prof[i], l = Math.hypot(z1 - z0, y1 - y0) || 1, nz = (y1 - y0) / l, ny = (z0 - z1) / l;
    for (let j = 1; j < xs.length; j++) {
      const m = (xs[j] + xs[j - 1]) / 2, lit = !range || (m > range[0] && m < range[1]);
      const q = [at(xs[j - 1], z0, y0), at(xs[j], z0, y0), at(xs[j], z1, y1), at(xs[j - 1], z1, y1)], mid = [0, 1, 2].map((k) => (q[0][k] + q[1][k] + q[2][k] + q[3][k]) / 4);
      c.G.quad(...q, lit ? hex : c.R.panel, [mid[0], mid[1] - ny * 0.04, mid[2] - nz * 0.04], lit ? slot : 'soft');
    }
  }
  const line = (z, y, a = -X, b = X, n = hi ? 64 : 32) => seq(n, a, b).map((x) => at(x, z, y));
  // stitches along an edge, defroster slots, the sun sensor and a speaker mesh
  const seam = (z, y, hex, a = -X + 0.01, b = X - 0.01) => { if (hi) for (let x = a; x < b; x += 0.0105) G.tube([at(x, z, y), at(x + 0.006, z, y)], 0.00068, 4, hex, 'soft', { caps: false }); };
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) G.tube(seq(14, 0.16, 0.56).map((x) => { const p = at(s * Math.min(x, X - 0.05), 0.075 + i * 0.01, 0); return [p[0], lerp(c.yb, p[1], 0.45) + 0.008, Math.min(p[2], c.zb - 0.02 - i * 0.004)]; }), 0.0026, 5, black, 'trim');
  return { at, line, seam };
}
function under(c, z, y) { return [[z, y, 'soft', shade(c.R.panel, -0.45)], [0.17, -0.34, 'soft', 0x0d0e11], [0.2, -0.6, 'soft', 0x08090b]]; }

/** The dial housing: a hood following `shape` (unit outline, left foot over the top to the right foot) over the glass. */
function binnacle(c, screen, w, h, shape, { rise = 0.03, reach = 0.034, deep = 0.17, side = 0.02, mat = 'leather', hex = c.R.dash, lip = null } = {}) {
  const { G, R, hi } = c, P = (o, z) => shape.map(([u, v]) => [u * (w / 2 + side + o), -h / 2 - 0.012 + v * (h + rise + o) - Math.max(0, -z - 0.05) * 0.42, z]);
  const inside = [0, -0.03, -0.08];
  G.loft([P(-0.004, -deep), P(0.002, -deep * 0.6), P(0.006, -0.05), P(0.006, reach - 0.014), P(0.004, reach - 0.004), P(0.0005, reach)], hex, mat, { loop: false, ctr: inside });
  G.loft([P(0.0005, reach), P(-0.006, reach - 0.002), P(-0.009, 0.012), P(-0.011, -0.012)], 0x0a0b0e, 'soft', { loop: false, ctr: inside, flip: true });
  if (lip) G.tube(P(0.0012, reach - 0.001), 0.0017, 6, lip, 'metal');
  if (hi) { const e = P(0.0068, reach - 0.013); for (let i = 1; i < e.length; i++) { const n = Math.max(1, Math.round(Math.hypot(...e[i].map((q, k) => q - e[i - 1][k])) / 0.009)); for (let j = 0; j < n; j++) { const at = (t) => e[i].map((q, k) => lerp(e[i - 1][k], q, t)); G.tube([at(j / n), at((j + 0.58) / n)], 0.0007, 4, R.accent, 'soft', { caps: false }); } } }
  G.rbox(0, 0, -0.012, w + 0.03, h + 0.024, 0.02, 0.008, black, 'trim');
  G.tube([[-w / 2 - 0.004, -h / 2 - 0.004], [w / 2 + 0.004, -h / 2 - 0.004], [w / 2 + 0.004, h / 2 + 0.004], [-w / 2 - 0.004, h / 2 + 0.004]].map(([x, y]) => [x, y, 0.0005]), 0.0013, 5, satin, 'trim', { closed: true });
  const s = screen(0, 0, w, h, ...(hi ? DIALS : [512, 192])); s.mesh.position.z = 0.002;
  return s;
}
const angular = [[-1, 0], [-1.02, 0.3], [-1, 0.62], [-0.93, 0.86], [-0.8, 0.985], [-0.4, 1.0], [0, 1.0], [0.4, 1.0], [0.8, 0.985], [0.93, 0.86], [1, 0.62], [1.02, 0.3], [1, 0]];
const oval = (p, n = 40) => seq(n, PI, 0).map((a) => [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** (2 / p), Math.abs(Math.sin(a)) ** (2 / p)]);

// ---------------------------------------------------------------- four dashboards

const DASH = {
  rs3(c) {
    const { G, R, X, ex, yd, zd, hi, put } = c, [ts, th] = R.trim;
    const D = sweep(c, [[c.zb - zd + 0.06, c.yb - yd + 0.002], [0.09, (c.yb - yd) * 0.4 + 0.006, 'soft', shade(R.dash, -0.2)], [0.026, 0.001, 'soft', R.dash], [0.004, -0.004, 'leather', R.dash], [-0.006, -0.014, 'leather', R.dash], [-0.004, -0.031, 'leather', R.dash], [0.018, -0.038, 'trim', black], [0.02, -0.045, 'trim', black], [-0.002, -0.05, 'trim', black], [-0.004, -0.0525, 'metal', alu], [-0.0035, -0.056, ts, th], [0.004, -0.094, ts, th], [0.01, -0.099, 'metal', alu], [0.022, -0.103, 'trim', black], [0.008, -0.11, 'soft', R.panel], [0.004, -0.15, 'soft', R.panel], [0.02, -0.196, 'soft', R.panel], ...under(c, 0.08, -0.25)]);
    D.seam(-0.0065, -0.024, R.accent);
    G.tube(D.line(0.013, -0.041), 0.0016, 6, R.glow, 'glow');
    // dials under an angular hood, a hexagonal vent either side of it
    let cluster; const y = yd + 0.054, z = zd - 0.03;
    put(ex, y, z, 0, 0.3, (screen) => { cluster = binnacle(c, screen, 0.284, 0.1065, angular, { side: 0.014, rise: 0.028, lip: satin }); });
    for (const s of [-1, 1]) put(ex + s * 0.212, y - 0.002, z + 0.004, s * 0.16, 0.24, () => { G.rbox(0, -0.004, -0.052, 0.102, 0.084, 0.09, 0.022, R.dash, 'leather'); hexVent(G, R, 0.084, 0.056); });
    // the screen sits in a slab of black glass turned towards the driver
    put(-0.045, yd - 0.006, zd - 0.05, -0.2, 0.2, (screen) => {
      G.rbox(0, -0.022, -0.05, 0.272, 0.206, 0.09, 0.012, R.dash, 'soft'); G.rbox(0, 0, -0.006, 0.262, 0.15, 0.012, 0.007, piano, 'trim');
      G.tube([[-0.13, -0.074, 0.001], [-0.13, 0.074, 0.001], [0.13, 0.074, 0.001], [0.13, -0.074, 0.001]], 0.0012, 5, alu, 'metal', { closed: true });
      glass(screen, R, 0, 0.002, 0.002, 0.228, 0.128, [480, 270], VORSA_SCREENS.tiles);
      G.rbox(0, -0.098, -0.008, 0.262, 0.036, 0.016, 0.004, piano, 'trim'); for (const s of [-1, 1]) G.at(s * 0.067, -0.098, 0.001, 0, 0, 0, () => vent(G, R, [[-0.055, -0.012], [-0.059, 0], [-0.055, 0.012], [0.055, 0.012], [0.059, 0], [0.055, -0.012]], 0.112, 0.022, { slats: 1, collar: piano }));
      G.rbox(0, -0.139, -0.004, 0.262, 0.04, 0.014, 0.004, piano, 'trim'); glass(screen, R, 0, -0.131, 0.0036, 0.15, 0.0185, [360, 44], VORSA_SCREENS.strip);
      for (const s of [-1, 1]) G.at(s * 0.104, -0.138, 0.003, 0, 0, 0, () => dial(G, 0, 0, 0.0145, 0.012, hi));
      keys(G, R, 0, -0.1515, 0.15, 0.013, 6, [1]); keys(G, R, 0, -0.178, 0.25, 0.018, 6, [2]);
    });
    // passenger side: two more vents and the badge on the inlay
    for (const [x, yaw] of [[-X + 0.1, -0.34], [-X + 0.205, -0.2]]) put(x, yd - 0.012 + 0.036 * (Math.abs(x) / X) ** 4, zd - 0.022 - 0.12 * (Math.abs(x) / X) ** 4, yaw, 0.18, () => hexVent(G, R, 0.082, 0.05));
    put(-X * 0.56, yd - 0.073, zd - 0.013, 0, 0.12, () => letters(G, 'RS', 0, 0, 0.005, 0.02, 0.0036, R.accent, 'soft'));
    return { cluster, y, z };
  },

  rs5(c) {
    const { G, R, X, ex, yd, zd, hi, put } = c, [ts, th] = R.trim;
    const D = sweep(c, [[c.zb - zd + 0.06, c.yb - yd + 0.002], [0.09, (c.yb - yd) * 0.4 + 0.006, 'soft', shade(R.dash, -0.2)], [0.02, 0.0, 'soft', R.dash], [0.002, -0.004, 'leather', R.dash], [-0.008, -0.013, 'leather', R.dash], [-0.009, -0.026, 'leather', R.dash], [-0.002, -0.034, 'leather', R.dash], [0.0, -0.037, 'metal', alu], [0.026, -0.04, 'trim', black], [0.03, -0.066, 'trim', 0x050608], [0.0, -0.07, 'trim', black], [-0.003, -0.074, 'metal', alu], [-0.005, -0.079, ts, th], [0.001, -0.122, ts, th], [0.006, -0.126, 'metal', alu], [0.012, -0.135, 'soft', R.panel], [0.006, -0.17, 'soft', R.panel], ...under(c, 0.07, -0.235)], { bow: 0.003 });
    D.seam(-0.0092, -0.021, R.accent);
    // the vent line: two long slats from door to door, with tabs where the outlets open
    for (const y of [-0.046, -0.054, -0.062]) G.tube(D.line(0.006, y), 0.0018, 5, y === -0.054 ? alu : satin, y === -0.054 ? 'metal' : 'trim', { squash: [1, 0.55] });
    for (const x of [X - 0.13, 0.1, -0.1, -X + 0.13]) { const p = D.at(x, 0.002, -0.054); put(...p, 0, 0, () => { G.rbox(0, 0, 0, 0.009, 0.022, 0.01, 0.002, piano, 'trim'); G.rbox(0, 0, 0.0055, 0.004, 0.015, 0.001, 0.0008, alu, 'metal'); }); }
    G.tube(D.line(0.004, -0.1255), 0.0014, 5, R.glow, 'glow');
    let cluster; const y = yd + 0.05, z = zd - 0.03;
    put(ex, y, z, 0, 0.31, (screen) => { cluster = binnacle(c, screen, 0.284, 0.1065, oval(3.6), { side: 0.026, rise: 0.036 }); });
    // the tablet stands clear of the dash on a short foot
    put(-0.03, yd + 0.062, zd - 0.004, -0.13, 0.12, (screen) => {
      G.rbox(0, -0.07, -0.02, 0.13, 0.05, 0.02, 0.006, piano, 'trim'); G.rbox(0, 0, -0.0085, 0.262, 0.146, 0.012, 0.009, satin, 'metal'); G.rbox(0, 0, -0.002, 0.257, 0.141, 0.004, 0.008, piano, 'trim');
      const s = glass(screen, R, 0, 0.002, 0.0012, 0.236, 0.122, [480, 248], VORSA_SCREENS.monitor, null);
      c.telemetry = (state) => { VORSA_SCREENS.monitor(s.g, 480, 248, css(R.glow), state); s.tex.needsUpdate = true; };
    });
    put(-0.03, yd - 0.1, zd - 0.018, -0.1, 0.16, (screen) => {
      G.rbox(0, 0.002, -0.008, 0.268, 0.045, 0.022, 0.006, piano, 'trim'); glass(screen, R, 0, 0.004, 0.0042, 0.17, 0.027, [420, 66], VORSA_SCREENS.strip);
      G.tube([[-0.132, -0.019, 0.004], [0.132, -0.019, 0.004]], 0.0011, 5, alu, 'metal'); for (const s of [-1, 1]) dial(G, s * 0.109, 0.002, 0.0175, 0.017, hi);
      keys(G, R, 0, -0.038, 0.262, 0.018, 8, [2]); G.at(0, -0.066, 0, 0, 0, 0, () => keys(G, R, 0, 0, 0.18, 0.014, 5, [0]));
    });
    put(-X * 0.62, yd - 0.099, zd - 0.012, 0, 0.12, () => letters(G, 'RS5', 0, 0, 0.004, 0.019, 0.0032, alu));
    return { cluster, y, z };
  },

  rs7(c) {
    const { G, R, X, ex, yd, zd, hi, put } = c, [ts, th] = R.trim;
    const D = sweep(c, [[c.zb - zd + 0.06, c.yb - yd + 0.002], [0.09, (c.yb - yd) * 0.4 + 0.006, 'soft', shade(R.dash, -0.2)], [0.022, 0.001, 'leather', R.dash], [0.002, -0.004, 'leather', R.dash], [-0.008, -0.012, 'leather', R.dash], [-0.008, -0.02, 'leather', R.dash], [0.004, -0.0235, 'metal', alu], [0.016, -0.026, 'trim', black], [0.018, -0.036, 'trim', 0x040506], [0.0, -0.039, 'metal', alu], [-0.004, -0.042, 'trim', piano], [0.012, -0.108, 'trim', piano], [0.012, -0.112, 'metal', alu], [0.004, -0.116, ts, th], [0.012, -0.146, ts, th], [0.024, -0.15, 'trim', black], [0.012, -0.16, 'soft', R.panel], [0.02, -0.2, 'soft', R.panel], ...under(c, 0.08, -0.25)], { bow: 0.002 });
    D.seam(-0.0085, -0.0155, R.accent);
    // vents hide in the shadow line; light runs above and below the glass
    G.tube(D.line(0.004, -0.031), 0.0016, 5, satin, 'trim'); G.tube(D.line(-0.0045, -0.0445), 0.0011, 5, R.glow, 'glow'); G.tube(D.line(0.0085, -0.1135), 0.0013, 5, R.glow, 'glow');
    for (const x of [X - 0.12, -X + 0.12]) { const p = D.at(x, 0, -0.075); put(...p, Math.sign(x) * 0.3, 0.2, () => { G.rbox(0, 0, 0, 0.1, 0.038, 0.012, 0.006, black, 'trim'); for (const q of [-0.009, 0, 0.009]) G.rbox(0, q, 0.005, 0.092, 0.0022, 0.006, 0.001, satin, 'trim'); G.rbox(0, 0, 0.009, 0.02, 0.0045, 0.002, 0.001, alu, 'metal'); }); }
    let cluster; const y = yd + 0.05, z = zd - 0.026;
    put(ex, y, z, 0, 0.3, (screen) => { cluster = binnacle(c, screen, 0.288, 0.108, oval(7, 48), { side: 0.012, rise: 0.022, reach: 0.028, hex: shade(R.dash, -0.1), lip: alu }); });
    put(-0.05, yd - 0.018, zd - 0.032, -0.14, 0.2, (screen) => {
      G.rbox(0, 0.002, -0.022, 0.282, 0.136, 0.038, 0.008, piano, 'trim'); G.tube([[-0.14, -0.065, -0.003], [-0.14, 0.069, -0.003], [0.14, 0.069, -0.003], [0.14, -0.065, -0.003]], 0.0012, 5, alu, 'metal', { closed: true });
      glass(screen, R, 0, 0.004, -0.0015, 0.262, 0.114, [520, 226], VORSA_SCREENS.map);
    });
    put(-0.045, yd - 0.148, zd - 0.05, -0.12, 0.62, (screen) => {
      G.rbox(0, 0, -0.03, 0.25, 0.128, 0.052, 0.01, piano, 'trim'); G.tube([[-0.124, -0.061, -0.0035], [-0.124, 0.061, -0.0035], [0.124, 0.061, -0.0035], [0.124, -0.061, -0.0035]], 0.0013, 5, alu, 'metal', { closed: true });
      glass(screen, R, 0, 0.002, -0.0025, 0.222, 0.108, [440, 214], VORSA_SCREENS.hvac);
    });
    put(-X * 0.62, yd - 0.075, zd - 0.004, 0, 0.23, () => letters(G, 'RS7', 0, 0, 0.004, 0.021, 0.0026, R.glow, 'glow'));
    void hi; void ex;
    return { cluster, y, z };
  },

  r8(c) {
    const { G, R, X, ex, yd, zd, hi, put } = c, [ts, th] = R.trim;
    const D = sweep(c, [[c.zb - zd + 0.06, c.yb - yd + 0.002], [0.09, (c.yb - yd) * 0.4 + 0.004, 'soft', shade(R.dash, -0.2)], [0.024, -0.006, 'soft', R.dash], [0.002, -0.01, 'leather', R.dash], [-0.008, -0.019, 'leather', R.dash], [-0.006, -0.032, 'leather', R.dash], [0.002, -0.036, 'metal', alu], [0.0, -0.041, ts, th], [0.012, -0.072, ts, th], [0.05, -0.078, 'trim', black], [0.06, -0.1, 'soft', shade(R.panel, -0.2)], [0.03, -0.128, 'soft', R.panel], [0.026, -0.17, 'soft', R.panel], ...under(c, 0.09, -0.24)], { bow: 0.012, back: 0.14 });
    D.seam(-0.0085, -0.0265, R.accent);
    // the "monoposto" arc: from the door, over the dials and down to the console on the driver's right
    let cluster; const y = yd + 0.054, z = zd - 0.032;
    put(ex, y, z, 0, 0.3, (screen) => {
      cluster = binnacle(c, screen, 0.29, 0.1088, oval(2.7), { side: 0.034, rise: 0.05, reach: 0.044, deep: 0.2, hex: 0x1d1e22, lip: null });
      const arcAt = (o, zz) => seq(56, PI * 1.06, -PI * 0.2).map((a) => { const co = Math.cos(a), si = Math.sin(a), k = Math.max(0, -si); return [Math.sign(co) * Math.abs(co) ** 0.78 * (0.186 + o) + (co > 0 ? k * 0.05 : -k * 0.03), -0.068 + (si > 0 ? si ** 0.78 * (0.163 + o) : si * 0.2), zz + k * 0.03]; });
      G.loft([arcAt(0.0, 0.028), arcAt(0.004, 0.045), arcAt(0.017, 0.045), arcAt(0.021, 0.03), arcAt(0.021, -0.03)], th, ts, { loop: false, ctr: [0, -0.03, 0.01] });
      G.tube(arcAt(0.0025, 0.0462), 0.0016, 6, R.accent, 'soft'); G.tube(arcAt(0.0192, 0.0448), 0.0013, 5, alu, 'metal');
    });
    put(ex + 0.236, yd - 0.004, zd - 0.05, 0.2, 0.2, () => jet(G, R, 0.0315, hi));
    const px = -X + 0.115; put(px, yd - 0.026 + 0.036 * (Math.abs(px) / X) ** 4, zd - 0.034 - 0.14 * (Math.abs(px) / X) ** 4, -0.34, 0.2, () => jet(G, R, 0.0315, hi));
    for (const x of [0.024, -0.098]) put(x, yd + 0.0, zd - 0.026, -0.16, 0.2, () => jet(G, R, 0.031, hi));
    // three climate dials with their own displays, a row of toggles under them
    put(-0.037, yd - 0.114, zd - 0.022, -0.16, 0.34, (screen) => {
      G.rbox(0, -0.006, -0.026, 0.272, 0.106, 0.044, 0.02, 0x17181c, 'leather'); G.rbox(0, 0.006, -0.004, 0.256, 0.072, 0.006, 0.03, 0xffffff, 'carbon');
      for (const i of [-1, 0, 1]) G.at(i * 0.082, 0.006, 0, 0, 0, 0, () => {
        G.lathe([[0.0372, -0.002], [0.0372, 0.004], [0.0345, 0.0062]], 44, black, 'trim'); G.lathe([[0.0342, 0], [0.0342, 0.019], [0.0318, 0.0222], [0.0272, 0.0222], [0.0262, 0.0185]], 48, 0xaab0b9, 'metal');
        G.lathe([[0.0272, 0.0186], [0, 0.0186]], 36, 0x050608, 'trim'); if (hi) for (let k = 0; k < 48; k++) G.at(0, 0, 0, 0, 0, (k * PI) / 24, () => G.box(0, 0.0342, 0.011, 0.0013, 0.0013, 0.0135, 0x5a6069, 'metal'));
        glass(screen, R, i * 0.082, 0.006, 0.0192, 0.036, 0.036, [128, 128], VORSA_SCREENS['dial' + (i + 1)]);
      });
      keys(G, R, 0, -0.046, 0.236, 0.019, 7, [3]);
    });
    put(-X * 0.63, yd - 0.056, zd - 0.006, 0, 0.36, () => letters(G, 'R8', 0, 0, 0.005, 0.019, 0.0034, R.accent, 'soft'));
    return { cluster, y, z };
  },
};

export function vorsaDashboard(env) {
  const { group, G, hi, ex, R } = env;
  const c = { ...env, telemetry: undefined, put: (x, y, z, yaw, rake, fn) => mount(G, group, hi, x, y, z, yaw, rake, fn) };
  const { cluster, y, z } = DASH[R.vorsa](c);
  return { cluster, clusterAt: new THREE.Vector3(ex, y, z), telemetry: c.telemetry };
}

// ---------------------------------------------------------------- doors

/** The parts laid on a door card: an inlay with a light line, a pull handle, quilted leather, speaker and switches. */
export function vorsaDoor({ G, R, hi, sx, xin, beltAt, ez, zb }) {
  const [ts, th] = R.trim, P = (z, y, d = 0) => [sx * (xin(z) - 0.022 - 0.014 * sat((-y - 0.055) / 0.115) - d), beltAt(z) + y, z], z0 = ez - 0.34, z1 = zb - 0.16, zs = seq(hi ? 26 : 10, z0, z1);
  const out = [sx * 9, 0, ez], taper = (z) => sat((z - z0) / (z1 - z0));
  const strip = (a, b, d, hex, slot) => G.loft([zs.map((z) => P(z, a(z), d)), zs.map((z) => P(z, b(z), d))], hex, slot, { loop: false, ctr: out });
  const hiY = (z) => -0.072 - 0.004 * taper(z), loY = (z) => lerp(-0.112, -0.096, taper(z));
  strip(hiY, loY, 0.004, th, ts);
  G.tube(zs.map((z) => P(z, hiY(z), 0.004)), 0.0016, 5, alu, 'metal'); G.tube(zs.map((z) => P(z, loY(z), 0.004)), 0.0016, 5, alu, 'metal');
  G.tube(zs.map((z) => P(z, loY(z) - 0.0045, 0.003)), 0.0013, 5, R.glow, 'glow');
  // the release: an aluminium lever in a dished recess, and a leather pull below it
  const zh = ez + 0.33; G.at(...P(zh, -0.092, 0.004), 0, sx * PI / 2 + PI, 0, () => { G.rbox(0, 0, 0.001, 0.104, 0.03, 0.006, 0.01, black, 'trim'); G.tube(seq(10, -0.042, 0.042).map((x) => [x, 0.003, 0.012 - 0.005 * (x / 0.042) ** 4]), 0.0056, 8, alu, 'metal', { squash: [1, 0.6] }); });
  G.tube(seq(14, -0.11, 0.13).map((d) => { const p = P(ez + 0.2 + d, -0.152 + 0.012 * Math.cos(d * 12), 0.034 - 0.028 * Math.abs((d - 0.01) / 0.12) ** 4); return p; }), 0.0105, 10, R.dash, 'leather', { squash: [0.8, 1.25] });
  if (hi) { // diamond quilting
    const n = 15, a = -0.12, b = -0.166;
    for (let i = 0; i < n; i++) for (const m of [0, 1]) { const u = (i + 0.5) / n, w = 0.5 / n, za = lerp(z0, z1, u - w), zc = lerp(z0, z1, u + w); stitch(G, seq(21).map((k) => P(lerp(za, zc, m ? k : 1 - k), lerp(a, b, k), 0.0012)), R.accent, 0.0006); }
  }
  // window switches and the mirror joystick on the armrest
  const arm = (z, d) => [sx * (xin(z) - 0.1 + d), beltAt(z) - 0.197, z];
  for (let i = 0; i < 2; i++) for (const d of [0.012, 0.036]) { const p = arm(ez + 0.24 + i * 0.034, d); G.rbox(...p, 0.02, 0.009, 0.028, 0.003, piano, 'trim'); G.box(p[0], p[1] + 0.0048, p[2] + 0.009, 0.013, 0.0012, 0.0025, alu, 'metal'); }
  G.at(...arm(ez + 0.325, 0.024), -PI / 2, 0, 0, () => dial(G, 0, 0, 0.0105, 0.011, false));
  // speaker: an aluminium mesh with a lit surround
  G.at(sx * (xin(ez + 0.43) - 0.052), beltAt(ez + 0.43) - 0.36, ez + 0.43, 0, sx * PI / 2 + PI, 0, () => {
    G.lathe([[0.084, 0], [0.084, 0.005], [0.079, 0.007]], 36, 0x8f959e, 'metal'); G.lathe([[0.0785, 0.0065], [0.0765, 0.0065]], 36, R.glow, 'glow'); G.lathe([[0.0765, 0.005], [0, 0.0075]], 30, 0x16181d, 'trim');
    if (hi) for (let r = 1; r < 6; r++) for (let i = 0; i < r * 7; i++) { const a = (i / (r * 7)) * 2 * PI; G.box(Math.cos(a) * r * 0.0125, Math.sin(a) * r * 0.0125, 0.0068, 0.004, 0.004, 0.0012, 0x050506, 'trim'); }
  });
}

// ---------------------------------------------------------------- console

/** The tunnel between the seats. Controls lie on its sloping top, drawn through `top` in the driver's own left and right. */
export function vorsaConsole({ G, group, R, hi, ex, ey, ez, yd, zd, zRear, floorY }) {
  const [ts, th] = R.trim, k = R.vorsa, cw = k === 'r8' ? 0.112 : 0.13, ch = ey - 0.5, zs = ez + 0.36, front = yd - (k === 'rs7' ? 0.235 : 0.22), zf = zd - (k === 'rs7' ? 0.055 : 0.02);
  const topY = (z) => (z <= zs ? ch : ch + (front - ch) * ((z - zs) / (zf - zs))) , rake = PI / 2 - Math.atan2(front - ch, zf - zs);
  G.slab([[zRear, floorY], [zRear, ch - 0.01], [zs, ch - 0.01], [zf, front - 0.01], [zf + 0.09, floorY]], -cw, cw, (i) => (i === 1 || i === 2 ? black : R.panel), 'soft');
  for (const s of [-1, 1]) { // padded rails with a bright inner edge
    const path = [zRear, ez, zs, lerp(zs, zf, 0.5), zf].map((z) => [s * (cw - 0.006), topY(z) - 0.002, z]);
    G.tube(path, 0.019, 12, R.dash, 'leather', { squash: [1, 0.8] }); G.tube(path.map(([x, y, z]) => [x - s * 0.02, y + 0.004, z]), 0.0018, 5, alu, 'metal');
    if (hi) stitch(G, seq(130, zRear, zs).map((z) => [s * (cw - 0.004), topY(z) + 0.0142, z]), R.accent); G.tube([[s * (cw + 0.002), ch - 0.05, zRear], [s * (cw + 0.002), ch - 0.05, zs], [s * (cw + 0.002), front - 0.05, zf]], 0.0014, 5, R.glow, 'glow');
  }
  G.rbox(0, ch - 0.002, (zs + ez) / 2 + 0.02, cw * 2 - 0.05, 0.008, zs - ez + 0.03, 0.003, th, ts);
  const top = (x, z, fn, d = 0.004) => mount(G, group, hi, x, topY(z) + d, z, 0, z > zs ? rake : PI / 2, fn);
  const start = (x, z) => top(x, z, () => { G.lathe([[0.0185, 0], [0.0185, 0.006], [0.0155, 0.008]], 32, alu, 'metal'); G.lathe([[0.0155, 0.0075], [0.0135, 0.0075]], 32, 0xff2a22, 'glow'); G.lathe([[0.0135, 0.007], [0, 0.0085]], 28, piano, 'trim'); letters(G, 'RS', 0, 0, 0.0092, 0.0085, 0.0014, white, 'glow'); });
  const cups = (z) => { for (const s of [-1, 1]) top(s * 0.044, z, () => { G.lathe([[0.041, 0], [0.041, 0.005], [0.037, 0.006]], 32, alu, 'metal'); G.lathe([[0.037, 0.0055], [0.0355, -0.004]], 32, R.glow, 'glow'); G.lathe([[0.036, 0.001], [0, 0.001]], 26, 0x050506, 'trim'); }); };
  const lever = (z, wide) => top(0, z, () => { // the T-shaped selector
    G.rbox(0, 0, 0.002, 0.07, 0.13, 0.008, 0.012, piano, 'trim'); G.tube([[0, -0.01, 0.004], [0, 0.0, 0.05]], 0.012, 12, black, 'soft');
    G.rbox(0, 0.004, 0.064, wide, 0.05, 0.03, 0.013, R.dash, 'leather'); G.rbox(0, 0.004, 0.0795, wide * 0.72, 0.034, 0.003, 0.008, alu, 'metal'); G.rbox(-wide / 2, 0.004, 0.064, 0.004, 0.024, 0.014, 0.002, alu, 'metal'); letters(G, 'RS', 0, 0.004, 0.0815, 0.011, 0.0019, 0x20242b, 'trim');
    for (let i = 0; i < 4; i++) G.box(0.029, 0.036 - i * 0.016, 0.0066, 0.005, 0.0016, 0.0006, i === 3 ? R.accent : white, 'glow');
  });
  const wheel = (z) => top(0, z, () => { dial(G, 0, 0, 0.0245, 0.019, hi); for (const [x, y] of [[-0.043, 0.012], [0.043, 0.012], [-0.043, -0.014], [0.043, -0.014]]) { G.rbox(x, y, 0.002, 0.026, 0.02, 0.007, 0.004, piano, 'trim'); G.box(x, y, 0.0058, 0.01, 0.0013, 0.0004, white, 'glow'); } });
  if (k === 'rs3') { // a small toggle in place of a lever, a touch-wheel for the volume
    const z = lerp(zs, zf, 0.42);
    top(0, z, () => { G.rbox(0, 0, 0, 0.2, 0.09, 0.006, 0.008, piano, 'trim'); G.rbox(0.004, 0.002, 0.008, 0.046, 0.05, 0.012, 0.007, 0x1a1d23, 'trim'); G.at(0.004, 0.002, 0.018, -0.35, 0, 0, () => { G.rbox(0, 0, 0, 0.04, 0.028, 0.014, 0.005, R.dash, 'leather'); G.rbox(0, 0.0, 0.0075, 0.034, 0.006, 0.0022, 0.0015, alu, 'metal'); }); for (let i = 0; i < 4; i++) G.box(0.034, 0.02 - i * 0.012, 0.0034, 0.005, 0.0015, 0.0005, i === 3 ? R.accent : white, 'glow'); });
    start(0.066, z + 0.004); top(-0.066, z, () => { G.lathe([[0.0235, 0.002], [0.0235, 0.006], [0.021, 0.0068]], 36, alu, 'metal'); G.lathe([[0.021, 0.006], [0, 0.0045]], 30, piano, 'trim'); }); cups(ez + 0.2);
  } else if (k === 'rs5') { lever(zs - 0.01, 0.074); start(0.078, zs + 0.05); wheel(ez + 0.2); cups(ez + 0.08); } else if (k === 'rs7') { lever(zs - 0.005, 0.066); start(0.078, zs - 0.01); top(-0.074, zs - 0.01, () => { dial(G, 0, 0, 0.014, 0.01, hi); }); cups(ez + 0.17); } else { lever(zs, 0.064); wheel(ez + 0.21); top(-0.072, zs, () => { G.rbox(0, 0, 0.002, 0.026, 0.06, 0.007, 0.004, piano, 'trim'); G.box(0, 0.014, 0.0058, 0.01, 0.0014, 0.0004, R.accent, 'glow'); G.box(0, -0.014, 0.0058, 0.01, 0.0014, 0.0004, white, 'glow'); }); }
  // quilted armrest
  const w = cw * 2 - 0.05; G.rbox(0, ch + 0.03, ez - 0.2, w, 0.056, 0.36, 0.02, R.seat, 'leather');
  if (hi) { // two sets of diagonals, clipped to the pad, make the diamonds
    const a = w / 2 - 0.013, z0 = ez - 0.367, z1 = ez - 0.033;
    for (const m of [-1, 1]) for (let o = z0 - a + 0.02; o < z1 + a; o += 0.044) {
      const e0 = m * (z0 - o), e1 = m * (z1 - o), lo = Math.max(-a, Math.min(e0, e1)), hiX = Math.min(a, Math.max(e0, e1));
      if (hiX - lo > 0.012) stitch(G, seq(2 * Math.round((hiX - lo) / 0.007) + 1, lo, hiX).map((x) => [x, ch + 0.0585, o + m * x]), R.accent, 0.0006);
    }
  }
  void ex;
}

// ---------------------------------------------------------------- RS sport seat

/** One-piece shell with the headrest built in, deep bolsters and a honeycomb-stitched centre. */
export function vorsaSeat({ G, R, hi, x, y, z }) {
  const wide = [[0, 0.225], [0.12, 0.235], [0.35, 0.238], [0.52, 0.262], [0.62, 0.25], [0.7, 0.17], [0.76, 0.135], [0.9, 0.128], [0.97, 0.1], [1, 0.06]], H = 0.84;
  const half = (v) => { let i = 1; while (i < wide.length - 1 && wide[i][0] < v) i++; const [a, p] = wide[i - 1], [b, q] = wide[i], t = sat((v - a) / (b - a)); return lerp(p, q, t * t * (3 - 2 * t)); };
  const front = (u, v) => { const b = Math.abs(u), wing = v < 0.68 ? sat((b - 0.52) / 0.34) ** 1.6 * 0.088 * (v < 0.55 ? 1 : 1 - sat((v - 0.55) / 0.13)) : 0; return 0.052 + wing + 0.014 * Math.cos(v * 9) * (1 - b) + (v > 0.74 ? 0.026 * (1 - b * b) : 0) - (b > 0.9 ? (b - 0.9) * 0.55 : 0); };
  const us = seq(hi ? 28 : 12, -1, 1), vs = seq(hi ? 34 : 14), P = (u, v, d = 0) => [u * half(v), v * H, front(u, v) + d];
  G.at(x, y + 0.1, z, -0.2, 0, 0, () => {
    const skin = (i, j) => { const u = Math.abs((us[j] + us[Math.min(j + 1, us.length - 1)]) / 2), v = vs[i]; return u < 0.5 && v < 0.66 ? R.seat : u > 0.86 ? shade(R.seat, -0.35) : shade(R.seat, -0.14); };
    G.loft(vs.map((v) => us.map((u) => P(u, v))), skin, 'leather', { loop: false, ctr: [0, H / 2, -3] });
    G.loft(vs.map((v) => us.map((u) => [u * half(v) * 0.985, v * H, -0.06 - 0.03 * (1 - u * u) * sat(v * 4)])), 0x15161a, 'trim', { loop: false, ctr: [0, H / 2, 3] });
    for (const s of [-1, 1]) G.loft([vs.map((v) => P(s, v)), vs.map((v) => [s * half(v) * 0.985, v * H, -0.06])], shade(R.seat, -0.4), 'soft', { loop: false, ctr: [0, H / 2, 0] });
    for (const s of [-1, 1]) { G.tube(seq(24, 0.02, 0.66).map((v) => P(s * 0.52, v, 0.001)), 0.0024, 5, R.accent, 'soft'); G.tube(seq(24, 0.02, 0.98).map((v) => P(s * 0.9, v, 0.001)), 0.0018, 5, shade(R.seat, 0.12), 'soft'); }
    G.rbox(0, H * 0.7, 0.07, 0.11, 0.026, 0.012, 0.011, black, 'trim'); letters(G, R.vorsa === 'r8' ? 'R8' : 'RS', 0, H * 0.86, front(0, 0.86) + 0.003, 0.034, 0.005, R.accent, 'soft');
    if (hi) { // honeycomb stitching
      const a = 0.026, seen = new Set(), hex = [[0, 1], [0.866, 0.5], [0.866, -0.5], [0, -1], [-0.866, -0.5], [-0.866, 0.5]];
      for (let r = 0; r < 14; r++) for (let q = -3; q <= 3; q++) for (let i = 0; i < 6; i++) {
        const cx = (q + (r % 2) * 0.5) * a * 1.732, cy = 0.05 + r * a * 1.5, p = hex[i], n = hex[(i + 1) % 6], A = [cx + p[0] * a, cy + p[1] * a], B = [cx + n[0] * a, cy + n[1] * a], id = [A, B].map((t) => `${Math.round(t[0] * 900)},${Math.round(t[1] * 900)}`).sort().join('|');
        if (seen.has(id)) continue; seen.add(id);
        const at = ([X, Y]) => { const v = Y / H, u = X / half(v); return Math.abs(u) < 0.5 && v > 0.015 && v < 0.655 ? P(u, v, 0.0012) : null; }, s = at(A), e = at(B);
        if (s && e) G.tube([s, e], 0.0011, 4, R.accent, 'soft', { caps: false });
      }
    }
  });
  // the cushion
  const zs = seq(hi ? 14 : 7), Q = (u, t, d = 0) => { const b = Math.abs(u), w = 0.25 - 0.02 * t; return [x + u * w, y + 0.075 + 0.035 * t + sat((b - 0.55) / 0.3) ** 1.5 * 0.05 - (b > 0.92 ? (b - 0.92) * 0.5 : 0) - 0.03 * sat((t - 0.9) / 0.1) ** 2 + d, z + 0.02 + t * 0.53]; };
  G.loft(zs.map((t) => us.map((u) => Q(u, t))), (i, j) => (Math.abs(us[j] + 0.03) < 0.52 ? R.seat : shade(R.seat, -0.18)), 'leather', { loop: false, ctr: [x, y - 3, z + 0.25] });
  G.loft([us.map((u) => Q(u, 1)), us.map((u) => [x + u * 0.225, y - 0.06, z + 0.53])], shade(R.seat, -0.3), 'leather', { loop: false, ctr: [x, y, z] });
  for (const s of [-1, 1]) { G.loft([zs.map((t) => Q(s, t)), zs.map((t) => [x + s * 0.235, y - 0.06, z + 0.02 + t * 0.51])], shade(R.seat, -0.35), 'soft', { loop: false, ctr: [x, y, z + 0.25] }); G.tube(seq(14, 0.02, 0.97).map((t) => Q(s * 0.56, t, 0.001)), 0.0024, 5, R.accent, 'soft'); }
}

// ---------------------------------------------------------------- RS steering wheel

/** Same contract as buildWheel in cockpit.js: { spin, fixed, leds, paddles, rimAt }. */
export function vorsaWheel(R, mats, hi) {
  const w = R.wheel, W = new Geo(), rr = w.r, tr = w.tube, p = w.sq, r8 = R.vorsa === 'r8', D = PI / 180;
  const out = (th) => {
    const s = Math.sin(th), c = Math.cos(th), k = (Math.abs(s) ** p + Math.abs(c) ** p) ** (-1 / p), y = rr * c * k, f = -rr * w.flat;
    return [rr * s * k, (y + f + Math.sqrt((y - f) ** 2 + 0.00012)) / 2, 0]; // the flat bottom, eased into the round
  };
  const rim = (th, a, lift = 0) => {
    const [x, y] = out(th), [xa, ya] = out(th - 0.001), [xb, yb] = out(th + 0.001), len = Math.hypot(yb - ya, xb - xa), phi = Math.abs(Math.atan2(Math.sin(th), Math.cos(th)));
    const pad = Math.exp(-(((phi - 1.36) / 0.5) ** 2)), thumb = Math.exp(-(((phi - 1.0) / 0.15) ** 2)), r = tr * (1 + 0.15 * pad) + lift, u = Math.cos(a) * r - 0.0055 * thumb * (1 - Math.cos(a));
    return [x - ((yb - ya) * u) / len, y + ((xb - xa) * u) / len, Math.sin(a) * r * (1 + 0.05 * pad)];
  };
  const N = hi ? 180 : 100, M = hi ? 20 : 12, rings = seq(N, 0, 2 * PI).map((t) => seq(M - 1, 0, 2 * PI - (2 * PI) / M).map((a) => rim(t, a)));
  for (let i = 0; i < N; i++) {
    const t = ((i + 0.5) * 2 * PI) / N, deg = Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) / D, c = out(t);
    const [slot, hex] = deg < 4.2 ? ['soft', w.marker] : deg > 40 && deg < 136 ? [r8 ? 'soft' : 'leather', r8 ? 0x222329 : 0x24262c] : r8 ? ['carbon', 0xffffff] : ['soft', 0x1a1b20];
    for (let j = 0; j < M; j++) { const n = (j + 1) % M; W.quad(rings[i][j], rings[i][n], rings[i + 1][n], rings[i + 1][j], hex, c, slot); }
  }
  for (const s of [-1, 1]) {
    for (const deg of [4.4, 40, 136]) W.tube(seq(15, 0, PI * 1.875).map((a) => rim(deg * D * s, a, 0.0005)), 0.0009, 5, 0x0a0b0d, 'soft', { closed: true });
    if (hi) for (let deg = 6; deg < 176; deg += 2.5) { const a = rim(deg * D * s, 2.08, 0.0006), b = rim((deg + 1.3) * D * s, 1.8, 0.0006), c = rim((deg + 2.3) * D * s, 2.08, 0.0006); W.tube([a, b, c], 0.00062, 4, R.accent, 'soft', { caps: false }); }
  }
  const spin = new THREE.Group(), yB = out(PI)[1];
  for (const s of [-1, 1]) {
    // horizontal spokes: a satin blade carrying a gloss panel with rollers and backlit keys
    const ribs = [[0.04, 0.021, -0.034, 0.006], [0.07, 0.019, -0.031, 0.006], [0.112, 0.019, -0.031, 0.005], [0.138, 0.022, -0.034, 0.002], [rr - 0.013, 0.034, -0.046, -0.002]];
    W.loft(ribs.map(([x, t, b, z]) => [[t, z - 0.014], [t + 0.001, z], [t - 0.003, z + 0.0045], [b + 0.003, z + 0.0045], [b - 0.001, z], [b, z - 0.014]].map(([y, d]) => [s * x, y, d])), 0x101116, 'trim', { capA: true, capB: true });
    W.tube(ribs.map(([x, , b, z]) => [s * x, b + 0.001, z + 0.003]), 0.0024, 6, alu, 'metal');
    const pad = screenPlane(0.066, 0.04, 198, 120, hi); pad.mesh.userData.own = true; wheelLegend(pad.g, 198, 120, s, css(R.accent)); pad.tex.needsUpdate = true;
    pad.mesh.position.set(s * 0.0955, -0.006, 0.0125); spin.add(pad.mesh);
    W.rbox(s * 0.0955, -0.006, 0.0095, 0.0715, 0.0455, 0.005, 0.007, 0x07080a, 'trim');
    for (const v of [[-0.0355, -0.0285, 0.0355, -0.0285], [-0.0355, 0.0165, 0.0355, 0.0165]]) W.tube([[s * 0.0955 + v[0], v[1], 0.0112], [s * 0.0955 + v[2], v[3], 0.0112]], 0.0011, 5, satin, 'metal');
    W.at(s * 0.0955, -0.004, 0.0132, 0, PI / 2, 0, () => { W.lathe([[0, -0.0085], [0.0052, -0.0085], [0.0058, 0], [0.0052, 0.0085], [0, 0.0085]], 14, 0xa9afb8, 'metal'); if (hi) for (let i = 0; i < 18; i++) W.at(0, 0, 0, 0, 0, (i * PI) / 9, () => W.box(0, 0.0056, 0, 0.0007, 0.0009, 0.015, 0x474c55, 'trim')); });
    // the lower spoke: two aluminium legs either side of an open slot
    const leg = [[0.03, -0.044], [0.031, -0.07], [0.034, -0.1], [0.041, yB + 0.012]].map(([x, y]) => [s * x, y, 0.001]);
    W.tube(leg, 0.0088, 10, alu, 'metal', { up: [0, 0, 1], squash: [1.05, 0.62] }); W.tube(leg.map(([x, y]) => [x - s * 0.0085, y, 0.0005]), 0.0036, 6, black, 'trim');
    if (r8) { // satellite controls on stalks: start on the right, the RS mode button on the left
      const x = s * 0.069, y = -0.069; W.tube([[s * 0.045, -0.044, -0.004], [x, y, -0.002]], 0.012, 10, 0x15171c, 'soft');
      W.lathe([[0.0195, -0.008], [0.0205, 0.004], [0.0185, 0.0085]].map(([r, z]) => [r, z]), 1, black, 'trim');
      W.at(x, y, 0, 0, 0, 0, () => { W.lathe([[0.0198, -0.01], [0.0204, 0.004], [0.0182, 0.0088], [0.0165, 0.0088]], 32, 0x9fa5ae, 'metal'); W.lathe([[0.0165, 0.007], [0.0165, 0.012], [0.0148, 0.0136], [0, 0.0142]], 30, s > 0 ? 0xc3121d : 0x15171c, 'trim'); letters(W, s > 0 ? 'V10' : 'RS', 0, 0, 0.0146, 0.0075, 0.0012, white, 'glow'); });
    }
  }
  // airbag cover: a soft trapezium, wider at the top, with the marque in the middle
  const hub = (k, z) => seq(55, 0, 2 * PI * (55 / 56)).map((a) => { const s = Math.sin(a), c = Math.cos(a), q = (Math.abs(c) ** 3 + Math.abs(s) ** 3) ** (-1 / 3); return [c * q * 0.057 * k * (1 + 0.1 * s), s * q * 0.047 * k - 0.007, z]; });
  W.loft([hub(0.92, -0.05), hub(1.02, -0.02), hub(1.02, 0.007), hub(0.985, 0.0135), hub(0.92, 0.0175), hub(0.66, 0.021), hub(0.3, 0.0225)], (i) => (i < 2 ? 0x111216 : 0x1f2127), 'soft', { capA: true, capB: true });
  W.tube(hub(0.965, 0.0162), 0.0009, 5, 0x08090b, 'soft', { closed: true }); W.tube(hub(1.03, 0.0065), 0.0014, 5, satin, 'metal', { closed: true });
  marque(W, 0, -0.004, 0.0232, 0.0095);
  W.rbox(0, yB + 0.028, 0.004, 0.044, 0.0165, 0.006, 0.003, piano, 'trim'); letters(W, r8 ? 'R8' : 'RS', 0.003, yB + 0.028, 0.0075, 0.0095, 0.0017, chrome); for (const o of [0, 0.0042]) W.quad([-0.0165 + o, yB + 0.0232, 0.0075], [-0.0145 + o, yB + 0.0232, 0.0075], [-0.0112 + o, yB + 0.0328, 0.0075], [-0.0132 + o, yB + 0.0328, 0.0075], 0xe01824, [0, yB, -1], 'soft');
  for (const m of W.meshes(mats)) spin.add(m);
  // tall aluminium paddles that turn with the wheel
  const paddles = [-1, 1].map((s) => {
    const P = new Geo(), g = new THREE.Group();
    P.loft([[0, 0.004, 0.026], [0.012, 0.002, 0.036], [0.03, -0.002, 0.042], [0.05, -0.01, 0.043]].map(([x, z, h]) => [[-h * 0.9, 0], [h, 0], [h, -0.004], [-h * 0.9, -0.004]].map(([y, d]) => [s * x, y, z + d])), r8 ? 0xffffff : 0x757b85, r8 ? 'carbon' : 'metal', { capA: true, capB: true });
    P.box(s * 0.036, 0.031, 0.0008, 0.009, 0.002, 0.0012, s > 0 ? white : R.accent, 'glow'); if (s > 0) P.box(s * 0.036, 0.031, 0.0008, 0.002, 0.009, 0.0012, white, 'glow');
    for (const m of P.meshes(mats)) g.add(m);
    g.position.set(s * 0.104, 0.006, -0.036); spin.add(g); return g;
  });
  return { spin, fixed: [], leds: [], paddles, rimAt: (th, o) => { const q = out(th); return o.set(q[0], q[1], q[2]); } };
}
