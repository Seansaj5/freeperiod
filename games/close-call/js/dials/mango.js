// The Mango RS: a light grey panel with six black dials, yellow figures and yellow needles, and two oil gauges on a panel of their own beside it. The speedometer
// starts at the left, the rev counter at the right (0, down over 30 and 60 and up to 90). Both panels are one picture; dash.py of the car hangs a piece of it in each place.
import { arc, circle, clock, css, reading } from './kit.js';

const PI = Math.PI, TAU = PI * 2, W = 1020, H = 460, DEG = PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => { let c = 0; for (const s of [16, 8, 0]) c |= Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s; return c; };

// ---- the square, round-cornered figures these cars had: strokes on a grid 4 wide and 6 high (y down)
const box = [[2, 0], [4, 0], [4, 6], [0, 6], [0, 0], [2, 0]];
const GLYPH = {
  0: [4, box], 1: [1.7, [[0, 1.1], [1.5, 0], [1.5, 6]]], 2: [4, [[0, 0], [4, 0], [4, 3], [0, 3], [0, 6], [4, 6]]], 3: [4, [[0, 0], [4, 0], [4, 6], [0, 6]], [[1, 3], [4, 3]]], 4: [4, [[3, 6], [3, 0], [2.6, 0], [0, 4.4], [4, 4.4]]],
  5: [4, [[4, 0], [0, 0], [0, 2.6], [4, 2.6], [4, 6], [0, 6]]], 6: [4, [[3.6, 0], [0, 0], [0, 6], [4, 6], [4, 2.7], [0, 2.7]]], 7: [4, [[0, 0], [4, 0], [1.5, 6]]], 8: [4, box, [[0, 3], [4, 3]]], 9: [4, [[4, 3.3], [0, 3.3], [0, 0], [4, 0], [4, 6], [0.4, 6]]],
  '.': [0.4, [[0.2, 5.1], [0.2, 6]]], ':': [0.4, [[0.2, 1.3], [0.2, 2.3]], [[0.2, 4], [0.2, 5]]], '/': [2.4, [[2.4, -0.4], [0, 6.4]]], ' ': [2], '-': [2.4, [[0, 3.2], [2.4, 3.2]]],
  a: [3.4, [[0.3, 2], [3.4, 2], [3.4, 6], [0, 6], [0, 4], [3.4, 4]]], b: [3.4, [[0, 0], [0, 6], [3.4, 6], [3.4, 2], [0, 2]]], e: [3.4, [[0, 4], [3.4, 4], [3.4, 2], [0, 2], [0, 6], [3.2, 6]]], f: [2, [[2.2, 0], [0.6, 0], [0.6, 6]], [[0, 2], [2, 2]]], h: [3.4, [[0, 0], [0, 6]], [[0, 2], [3.4, 2], [3.4, 6]]],
  i: [0.3, [[0.1, 2], [0.1, 6]], [[0.1, 0.2], [0.1, 0.7]]], k: [3, [[0, 0], [0, 6]], [[3, 2], [0, 4.2]], [[1.2, 3.4], [3.2, 6]]], l: [0.3, [[0.1, 0], [0.1, 6]]], m: [5, [[0, 6], [0, 2], [5, 2], [5, 6]], [[2.5, 2], [2.5, 6]]], o: [3.4, [[1.7, 2], [3.4, 2], [3.4, 6], [0, 6], [0, 2], [1.7, 2]]], p: [3.4, [[0, 8], [0, 2], [3.4, 2], [3.4, 6], [0, 6]]],
  r: [2.3, [[0, 6], [0, 2], [2.4, 2]]], t: [2.1, [[0.6, 0.6], [0.6, 6], [2.2, 6]], [[0, 2], [2.2, 2]]], u: [3.4, [[0, 2], [0, 6], [3.4, 6], [3.4, 2]]], v: [3.4, [[0, 2], [1.7, 6], [3.4, 2]]], x: [3.2, [[0, 2], [3.2, 6]], [[3.2, 2], [0, 6]]],
  C: [4, [[4, 0], [0, 0], [0, 6], [4, 6]]], E: [3.6, [[3.6, 0], [0, 0], [0, 6], [3.6, 6]], [[0, 3], [3.2, 3]]], F: [3.6, [[3.6, 0], [0, 0], [0, 6]], [[0, 3], [3.2, 3]]], M: [4.8, [[0, 6], [0, 0], [2.4, 3.6], [4.8, 0], [4.8, 6]]], P: [4, [[0, 6], [0, 0], [4, 0], [4, 3.3], [0, 3.3]]],
  R: [4, [[0, 6], [0, 0], [4, 0], [4, 3.2], [0, 3.2]], [[2, 3.2], [4, 6]]], X: [4, [[0, 0], [4, 6]], [[4, 0], [0, 6]]], '°': [1.6, [[0.8, 0], [1.6, 0], [1.6, 1.6], [0, 1.6], [0, 0], [0.8, 0]]],
};
const SHARP = new Set(['1', '4', '7', 'k', 'v', 'x', 'M', 'X', '/']);
/** Writes t, its middle at x, y; high: the height of a figure; fat: the width of the stroke, as a share of it. */
function say(g, t, x, y, high, col, fat = 0.15, wide = 1) {
  const k = high / 6, gap = 1.5, all = [...String(t)].map((c) => [...(GLYPH[c] ?? GLYPH[' ']), SHARP.has(c) ? 0.12 : 1.15]); let at = x - (all.reduce((a, c) => a + c[0] + gap, -gap) * k * wide) / 2;
  g.strokeStyle = css(col); g.lineWidth = high * fat; g.lineJoin = 'round'; g.lineCap = 'butt'; g.beginPath();
  for (const [w, ...paths] of all) {
    const bend = paths.pop(); for (const p of paths) { const q = p.map(([a, b]) => [at + a * k * wide, y + (b - 3) * k]); g.moveTo(...q[0]); for (let i = 1; i < q.length - 1; i++) g.arcTo(...q[i], ...q[i + 1], k * bend); g.lineTo(...q.at(-1)); }
    at += (w + gap) * k * wide;
  }
  g.stroke();
}

// ---- the little drawings (-1..1, y up)
const ring = (x, y, r, a = 0, b = 360, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * DEG; return [x + r * Math.cos(t), y + r * Math.sin(t)]; });
const wave = (x, y0, y1, w = 0.12) => Array.from({ length: 9 }, (_, i) => [x + w * Math.sin(i / 8 * TAU), y0 + (y1 - y0) * i / 8]), lampL = [[-0.05, 0.6], [-0.05, -0.6]], bowl = ring(-0.05, 0, 0.6, -90, 90), shut = (...p) => [...p, p[0]];
const SIGN = {
  side: [ring(0.35, 0, 0.34, 90, 270, 8), [[0.35, 0.34], [0.35, -0.34]], ring(-0.35, 0, 0.34, -90, 90, 8), [[-0.35, 0.34], [-0.35, -0.34]], [[0.6, 0], [1, 0]], [[0.6, 0.3], [0.95, 0.5]], [[0.6, -0.3], [0.95, -0.5]], [[-0.6, 0], [-1, 0]], [[-0.6, 0.3], [-0.95, 0.5]], [[-0.6, -0.3], [-0.95, -0.5]]],
  battery: [shut([-0.85, -0.6], [0.85, -0.6], [0.85, 0.4], [-0.85, 0.4]), [[-0.55, 0.4], [-0.55, 0.65], [-0.25, 0.65], [-0.25, 0.4]], [[0.25, 0.4], [0.25, 0.65], [0.55, 0.65], [0.55, 0.4]], [[-0.55, -0.1], [-0.2, -0.1]], [[0.2, -0.1], [0.55, -0.1]], [[0.37, 0.08], [0.37, -0.28]]],
  fog: [lampL, bowl, [[-0.3, 0.42], [-0.95, 0.25]], [[-0.3, 0.02], [-0.95, -0.15]], [[-0.3, -0.38], [-0.95, -0.55]], wave(-0.62, -0.8, 0.65)], rfog: [[[0.05, 0.6], [0.05, -0.6]], ring(0.05, 0, 0.6, 90, 270), [[0.3, 0.4], [0.95, 0.4]], [[0.3, 0], [0.95, 0]], [[0.3, -0.4], [0.95, -0.4]], wave(0.62, -0.75, 0.75)],
  high: [lampL, bowl, [[-0.3, 0.48], [-0.95, 0.48]], [[-0.3, 0.16], [-0.95, 0.16]], [[-0.3, -0.16], [-0.95, -0.16]], [[-0.3, -0.48], [-0.95, -0.48]]], rear: [shut([-0.9, -0.5], [0.9, -0.5], [0.9, 0.55], [-0.9, 0.55]), wave(-0.45, -0.8, 0.3), wave(0, -0.8, 0.3), wave(0.45, -0.8, 0.3)],
  oil: [shut([-0.55, 0.15], [0.35, 0.15], [0.95, 0.4], [0.35, -0.5], [-0.55, -0.5]), [[-0.55, 0.05], [-0.95, 0.15], [-0.85, -0.2], [-0.55, -0.25]], [[-0.1, 0.15], [-0.1, 0.4]], [[-0.3, 0.42], [0.12, 0.42]]], hazard: [shut([-0.9, -0.65], [0.9, -0.65], [0, 0.85]), shut([-0.42, -0.38], [0.42, -0.38], [0, 0.32])],
  brake: [ring(0, 0, 0.56), ring(0, 0, 0.88, 140, 220, 6), ring(0, 0, 0.88, -40, 40, 6), [[0, 0.32], [0, -0.06]], [[0, -0.22], [0, -0.34]]], pads: [ring(0, 0, 0.56), ring(0, 0, 0.88, 140, 220, 6), ring(0, 0, 0.88, -40, 40, 6)],
  water: [[[0, -0.2], [0, 0.85]], [[0, 0.8], [0.35, 0.8]], [[0, 0.5], [0.3, 0.5]], [[0, 0.2], [0.35, 0.2]], ring(0, -0.35, 0.16), [[-0.9, -0.75], [-0.6, -0.6], [-0.3, -0.75], [0, -0.6], [0.3, -0.75], [0.6, -0.6], [0.9, -0.75]]],
  turbo: [ring(-0.05, -0.05, 0.56), ring(-0.05, -0.05, 0.2, 0, 360, 8), ...[0, 60, 120, 180, 240, 300].map((a) => { const c = Math.cos(a * DEG), s = Math.sin(a * DEG); return [[-0.05 + c * 0.24, -0.05 + s * 0.24], [-0.05 + c * 0.44 - s * 0.12, -0.05 + s * 0.44 + c * 0.12]]; }), [[-0.05, 0.51], [0.95, 0.51]], [[0.48, 0.14], [0.95, 0.14]], [[-0.05, -0.61], [-0.95, -0.61]], [[-0.58, -0.2], [-0.95, -0.2]]],
  fuel: [shut([-0.7, -0.85], [0.2, -0.85], [0.2, 0.85], [-0.7, 0.85]), shut([-0.45, 0.2], [-0.05, 0.2], [-0.05, 0.55], [-0.45, 0.55]), [[0.2, 0.05], [0.5, 0.05], [0.5, -0.5], [0.78, -0.5], [0.78, 0.35], [0.45, 0.7]]],
};
SIGN.oilhot = [...SIGN.oil.map((p) => p.map(([x, y]) => [x * 0.75 - 0.25, y])), [[0.82, -0.3], [0.82, 0.8]], [[0.82, 0.72], [1.1, 0.72]], [[0.82, 0.42], [1.05, 0.42]], [[0.82, 0.12], [1.1, 0.12]], ring(0.82, -0.42, 0.13, 0, 360, 8)];
function sign(g, n, x, y, r, col, w = 0.17) { g.strokeStyle = css(col); g.lineWidth = r * w; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); for (const p of SIGN[n]) p.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * r, y - b * r)); g.stroke(); g.lineCap = 'butt'; }

// ---- where the dials sit (pixels, three to a millimetre)
const Y = 304, SPEED = [143, 150, 133], REVS = [877, 150, 133], MOST = 9000;
const SMALL = {
  boost: { x: 512, y: 76, r: 66, marks: ['0', '0.6', '1.2'], word: 'bar', sign: 'turbo', at: (s) => reading.turbo(s) * 0.97 },
  volts: { x: 362, y: 224, r: 64, marks: ['9', '12', '15'], word: 'volt', sign: 'battery', red: [1, 1], at: (s) => (reading.volts(s) - 9) / 6 },
  fuel: { x: 512, y: 224, r: 64, marks: ['0', '1/2', '1'], word: 'fuel', sign: 'fuel', red: [1, 0], at: (s) => reading.fuel(s) },
  water: { x: 662, y: 224, r: 64, marks: ['50', '90', '130'], word: '°C', sign: 'water', red: [0, 1], at: (s) => (reading.water(s) - 50) / 80 },
  press: { x: 94, y: Y + 79, r: 70, marks: ['0', '4', '8'], word: 'bar', sign: 'oil', red: [1, 1], at: (s) => reading.oilPressure(s) },
  hot: { x: 260, y: Y + 79, r: 70, marks: ['40', '100', '160'], word: '°C', sign: 'oilhot', red: [0, 1], at: (s) => (reading.oilTemp(s) - 40) / 120 },
};
const LOW = 0.40, FROM = 224 * DEG, SPAN = 92 * DEG;                       // a small dial: its needle turns this far below its middle; the scale
const SCALES = [[120, 10], [150, 15], [180, 20], [240, 20], [270, 30], [300, 25], [360, 30], [420, 35]]; // three quarters of the way round and a third of it on each cross line, as in the real car
const scale = (s) => { const [top, step] = SCALES.find(([t]) => t >= s.max) ?? SCALES.at(-1); return { top, step, n: top / step }; };

function dish(g, x, y, r, T) { // a black dial let into the panel
  circle(g, x, y, r + 2.4, mix(T.panel, 0xffffff, 0.16)); circle(g, x - 0.6, y - 1.0, r + 1.4, 0x0c0c0e); circle(g, x, y, r, T.black);
}
/** Square marks with a longer one at each big figure, between two fine lines. */
function squares(g, x, y, r, a0, sweep, n, big, size, colour) {
  for (let i = 0; i <= n; i++) { const a = a0 + sweep * i / n, b = big(i), l = b ? size * 2 : size, w = b ? size * 0.95 : size; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = css(colour(i / n)); g.fillRect(r - l / 2, -w / 2, l, w); g.restore(); }
}

function small(g, d, T) {
  const { x, y, r } = d, py = y + r * LOW, R = r * 0.98; dish(g, x, y, r, T); g.save(); g.beginPath(); g.arc(x, y, r - 1, 0, TAU); g.clip();
  const red = (t) => (t < 0.02 && d.red?.[0]) || (t > 0.98 && d.red?.[1]) || (d.word === '°C' && t > 0.80), col = (t) => (red(t) ? T.red : T.ink);
  arc(g, x, py, R * 1.06, 1.3, FROM + 0.05, FROM + SPAN / 2 - 0.10, T.ink); arc(g, x, py, R * 1.06, 1.3, FROM + SPAN / 2 + 0.10, FROM + SPAN - 0.05, T.ink); squares(g, x, py, R * 0.95, FROM, SPAN, 8, (i) => i % 4 === 0, r * 0.082, col);
  d.marks.forEach((m, i) => say(g, m, x + [-0.62, 0, 0.60][i] * r, y + [0.02, -0.27, 0.02][i] * r, r * (m.length > 2 && i !== 1 ? 0.21 : 0.235), T.ink, 0.16, m.length > 2 ? 0.80 : 1));
  arc(g, x, py, r * 0.55, 1.2, FROM - 0.05, FROM + SPAN + 0.05, T.fine); g.strokeStyle = css(T.fine); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, py); g.lineTo(x, py - r * 0.55); g.stroke();
  sign(g, d.sign, x - r * 0.60, y + r * 0.46, r * 0.19, T.ink); say(g, d.word, x + r * 0.63, y + r * 0.42, r * 0.225, T.ink, 0.16, 0.92); g.restore();
}

/** The two big ones: a darker band with the marks, figures inside it, the large ones on a fine cross. */
function large(g, [x, y, r], T, { a0, dir = 1, n, label, fine, red = 2, last }) {
  const sweep = 1.5 * PI, at = (t) => a0 + sweep * t; dish(g, x, y, r, T); circle(g, x, y, r * 0.80, T.inner);
  const colour = (t) => (t >= red - 1e-6 ? T.red : T.ink); squares(g, x, y, r * 0.885, a0, sweep, fine, (i) => i % (fine / 3) === 0, r * 0.047, colour);
  for (let k = 0; k < 3; k++) for (const [q, w] of [[0.965, 1.4]]) { const b = Math.min(1, red); arc(g, x, y, r * q, w, at(k / 3 + 0.02), at((k + 1) / 3 - 0.02), (k + 1) / 3 > b + 0.05 && k === 2 ? T.red : T.ink); }
  for (let i = 0; i <= n; i++) { const big = i % (n / 3) === 0, a = at(i / n), q = big ? 0.625 : 0.665, t = label(i); say(g, t, x + Math.cos(a) * r * q, y + Math.sin(a) * r * q, r * (big ? 0.150 : 0.105), T.ink, big ? 0.165 : 0.15, String(t).length > 2 ? 0.88 : 1); }
  g.strokeStyle = css(T.fine); g.lineWidth = 1.5; g.beginPath(); for (const [c, s] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + c * r * 0.10, y + s * r * 0.10); g.lineTo(x + c * r * (s ? 0.52 : 0.48), y + s * r * (s ? 0.52 : 0.48)); } g.stroke();
  for (const q of [0.455, 0.485]) for (let k = 0; k < 3; k++) if (last || k) arc(g, x, y, r * q, 1.1, at(k / 3) + 0.10, at((k + 1) / 3) - 0.10, T.fine);
  for (const k of [-1, 1]) { circle(g, x + k * r * 0.29, y, r * 0.036, 0x4a4b50); circle(g, x + k * r * 0.29, y, r * 0.018, 0x16161a); }
}

function drums(g, x, y, text_, w, h, gap, lastRed) { // the little wheels of a mileage counter
  [...text_].forEach((c, i) => { const q = x + (i - (text_.length - 1) / 2) * (w + gap), hot = lastRed && i === text_.length - 1; g.fillStyle = hot ? '#c2141c' : '#0a0a0b'; g.fillRect(q - w / 2, y - h / 2, w, h); say(g, c, q, y, h * 0.58, 0xe8e6de, 0.17); });
}

export default {
  px: [W, H], fine: 1.7, low: 0.85,
  key: (s) => [s.unit, s.max, Math.round(s.red / 100), Math.floor((s.dist || 0) / 100), Math.round((s.dark || 0) * 6), s.brake ? 1 : 0, s.boost ? 1 : 0, s.limiter ? 1 : 0].join('|'),
  face(g, _w, _h, s) {
    const dark = clamp(s.dark || 0), T = { panel: mix(0x868a8d, 0x34363b, dark), black: mix(0x141416, 0x0b0b0c, dark), inner: mix(0x1d1d20, 0x101012, dark), ink: mix(0xf4c91c, 0xffa53a, dark), fine: mix(0xa98a1c, 0x9c6220, dark), red: mix(0xe8231c, 0xff4a30, dark), asleep: mix(0x1b1b1e, 0x101012, dark) };
    g.fillStyle = '#0b0b0d'; g.fillRect(0, 0, W, H);
    const sheet = (x, y, w, h, r) => { const f = g.createLinearGradient(0, y, 0, y + h); f.addColorStop(0, css(mix(T.panel, 0, 0.26))); f.addColorStop(0.35, css(T.panel)); f.addColorStop(1, css(mix(T.panel, 0xffffff, 0.05))); g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
    sheet(0, 0, W, 300, 16); sheet(0, Y, 348, H - Y, 6);
    // the two big ones
    const S = scale(s), mph = s.unit === 'MPH', [x, y, r] = SPEED; large(g, SPEED, T, { a0: PI, n: S.n, label: (i) => i * S.step, fine: 54, last: true });
    const driven = (s.dist || 0) / (mph ? 1609.34 : 1000); say(g, mph ? 'mi' : 'km', x, y - r * 0.485, r * 0.072, T.ink); g.fillStyle = '#060607'; g.fillRect(x - r * 0.40, y - r * 0.415, r * 0.80, r * 0.20); drums(g, x, y - r * 0.315, String(43663 + Math.floor(driven)).padStart(6, '0'), r * 0.108, r * 0.165, r * 0.014);
    drums(g, x, y + r * 0.29, String(Math.floor(driven * 10) % 10000).padStart(4, '0'), r * 0.108, r * 0.155, r * 0.055, true); say(g, mph ? 'mph' : 'km/h', x - r * 0.72, y + r * 0.20, r * 0.095, T.ink);
    circle(g, x - r * 0.16, y + r * 0.86, r * 0.085, 0x55575c); circle(g, x - r * 0.17, y + r * 0.85, r * 0.060, 0x1b1b1e);
    large(g, REVS, T, { a0: 0, n: 9, label: (i) => (i ? i * 10 : 0), fine: 54, red: s.red / MOST, last: true }); say(g, 'RPM', REVS[0] + r * 0.60, REVS[1] - r * 0.30, r * 0.082, T.ink); say(g, 'x100', REVS[0] + r * 0.60, REVS[1] - r * 0.17, r * 0.072, T.ink);
    for (const d of Object.values(SMALL)) small(g, d, T);
    // the lamps: six beside the boost gauge on each side, an arrow in either upper corner, two blanks below
    const night = dark > 0.35, lamp = (n, lx, ly, on = null) => { circle(g, lx, ly, 20.5, mix(T.panel, 0, 0.35)); circle(g, lx, ly, 19, on ?? T.asleep); if (n === 'EX') say(g, 'EX', lx, ly, 13, on ? 0xffffff : 0xc9c4bc, 0.17); else sign(g, n, lx, ly, 13, on ? 0x1a1206 : mix(T.ink, T.asleep, 0.35)); };
    [['side', 'battery'], ['fog', 'rfog'], ['high', 'rear']].forEach((row, j) => row.forEach((n, i) => lamp(n, 323 + i * 78, 30 + j * 51, n === 'side' && night ? 0x46d070 : n === 'high' && night ? 0x4a86ff : null)));
    [['oil', 'hazard'], ['brake', 'pads'], ['EX', 'water']].forEach((row, j) => row.forEach((n, i) => lamp(n, 623 + i * 78, 30 + j * 51, n === 'brake' && s.brake ? 0xff4a24 : n === 'EX' ? (s.boost || s.limiter ? 0xff2a1e : 0x5c1216) : null)));
    g.fillStyle = css(mix(T.panel, 0, 0.62)); for (const k of [-1, 1]) { g.beginPath(); const ax = 510 + k * 254; for (const [a, b] of [[12, 0], [0, 10], [0, 4], [-11, 4], [-11, -4], [0, -4], [0, -10]]) g.lineTo(ax + k * a, 27 + b); g.fill(); }
    for (const bx of [272, 752]) { circle(g, bx, 270, 19.5, mix(T.panel, 0, 0.4)); circle(g, bx, 270, 18, 0x33181c); }
  },
  needles: [
    { x: SPEED[0], y: SPEED[1], len: 110, tail: 30, w: 7.5, tip: 4, col: 0xf6d01e, hub: 17, hubCol: 0x26272b, lift: 0.0012, lag: 0.06, at: (s) => PI + 1.5 * PI * clamp(s.speed / scale(s).top, 0, 1.01) },
    { x: REVS[0], y: REVS[1], len: 110, tail: 30, w: 7.5, tip: 4, col: 0xf6d01e, hub: 17, hubCol: 0x26272b, lift: 0.0012, lag: 0.04, at: (s) => 1.5 * PI * clamp(s.rpm / MOST, 0, 1.01) },
    ...Object.values(SMALL).map((d) => ({ x: d.x, y: d.y + d.r * LOW, len: d.r * 0.90, tail: d.r * 0.32, w: d.r * 0.085, tip: d.r * 0.055, col: 0xf6d01e, hub: d.r * 0.15, hubCol: 0x26272b, lift: 0.0008, lag: d.word === 'bar' ? 0.16 : 0.5, at: (s) => FROM + SPAN * clamp(d.at(s), -0.10, 1.05) })),
  ],
  screens: {
    radio: { px: [336, 90], fine: 1.5, key: () => clock().text, draw(g, w, h) { g.fillStyle = '#04110b'; g.fillRect(0, 0, w, h); say(g, '98.4', 88, 52, 44, 0x5dff9a, 0.15); say(g, clock().text, 252, 52, 44, 0x5dff9a, 0.15); say(g, 'FM', 30, 14, 14, 0x37b46c, 0.16); } },
  },
};
