// The Vela LM's instruments (see kit.js). The driver's display sits in the steering wheel and turns with it, under ten blue shift lamps; the screen in the middle of
// the dashboard shows the car (standing: range and charge); two small screens at the feet of the windscreen pillars show the view behind. Places: GAME in art/cars/vela/dash.py.
import { arc, circle, clock, figures, marks, reading, text } from './kit.js';

const PI = Math.PI, TAU = PI * 2, RAD = PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const INK = 0xeef1f0, DIM = 0x8b9496, LINE = 0x59666a, NIGHT = 0x070b0f, RED = 0xe8202a, AMBER = 0xffa21e, LIME = 0xc8f03a;
const LEAN = { wide: 0.84, lean: 0.17 }, SLIM = { wide: 0.86 };
const tank = (s) => clamp(0.86 - s.dist / 420000, 0.04), charge = (s) => clamp(s.nitro); // the battery is what the nitro empties, the tank lasts for hours
const poly = (g, pts, col) => { g.fillStyle = typeof col === 'number' ? `#${col.toString(16).padStart(6, '0')}` : col; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const line = (g, pts, w, col, shut = false) => { g.strokeStyle = `#${col.toString(16).padStart(6, '0')}`; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (shut) g.closePath(); g.stroke(); };

// ------------------------------------------------------------------------------------------------ the display in the wheel
const W = 680, H = 430, X = 340, Y = 214, R = 190, TOP = 9, REV = { a0: 131 * RAD, sweep: 277 * RAD }, rev = (v) => REV.a0 + REV.sweep * clamp(v / TOP, 0, 1);
const BAND = { from: 206, to: 240, cold: 144, hot: 211 };           // the two curved bands, degrees on the left side

function pump(g, x, y, k, col) { g.lineWidth = 2.6; g.strokeStyle = g.fillStyle = `#${col.toString(16)}`; g.fillRect(x - 9 * k, y - 11 * k, 13 * k, 22 * k); g.fillStyle = '#070b0f'; g.fillRect(x - 6 * k, y - 8 * k, 7 * k, 7 * k); g.beginPath(); g.moveTo(x + 5 * k, y - 7 * k); g.lineTo(x + 10 * k, y - 3 * k); g.lineTo(x + 10 * k, y + 7 * k); g.lineTo(x + 5 * k, y + 7 * k); g.stroke(); }
function cell(g, x, y, col) { g.strokeStyle = g.fillStyle = `#${col.toString(16).padStart(6, '0')}`; g.lineWidth = 2.6; g.strokeRect(x - 13, y - 7, 26, 16); g.fillRect(x - 9, y - 12, 6, 4); g.fillRect(x + 3, y - 12, 6, 4); g.fillRect(x - 9, y, 7, 2.4); g.fillRect(x + 2, y, 7, 2.4); g.fillRect(x + 4.3, y - 2.4, 2.4, 7); }
/** One slanted cell of the two bars in the upper corners. */
function cells(g, sg, v, col) {
  for (let i = 0; i < 7; i++) { const on = v * 7 > i + 0.15, x = sg < 0 ? 48 + i * 14 : W - 48 - i * 14, d = -sg * 10, e = -sg * 16; poly(g, [[x + e, 26], [x + e + d, 26], [x + d, 48], [x, 48]], on ? col : 0x20282c); }
}

/** Everything that stands still: drawn once, laid under every picture. */
function still(g, s) {
  const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#10212b'); f.addColorStop(0.3, '#0a1117'); f.addColorStop(1, '#06090d'); g.fillStyle = f; g.fillRect(0, 0, W, H); const red = s.red / 1000;
  for (const sg of [-1, 1]) {                                        // corner bars, the bands' frames, the feet
    const m = (a) => (sg < 0 ? a : W - a), at = (deg, r) => { const a = deg * RAD; return [X - sg * Math.cos(a) * r, Y + Math.sin(a) * r]; };
    line(g, [[m(8), 58], [m(146), 58], [m(170), 20]], 2.6, LINE); line(g, [[m(8), 58], [m(44), 58]], 2.6, INK);
    const a = BAND.cold * RAD, b = BAND.hot * RAD; if (sg < 0) arc(g, X, Y, BAND.to + 6, 3, a, b, DIM); else arc(g, X, Y, BAND.to + 6, 3, PI - b, PI - a, DIM);
    for (const d of [BAND.cold, BAND.hot]) line(g, [at(d, BAND.to + 6), at(d, BAND.to - 10)], 3, DIM);
    text(g, 'H', at(BAND.hot + 6, 221)[0], at(BAND.hot + 6, 221)[1], 23, INK, LEAN); text(g, 'C', at(BAND.cold - 6, 221)[0], at(BAND.cold - 6, 221)[1], 23, INK, LEAN);
    line(g, [[m(10), 372], [m(104), 372], [m(122), 380], [m(212), 380]], 2.6, LINE); line(g, [[m(10), 368], [m(100), 368]], 4, RED);
    const [ix, iy] = [m(182), 40];                                   // coolant and oil over their bands
    line(g, [[ix, iy - 14], [ix, iy + 6]], 4, INK); line(g, [[ix, iy - 11], [ix + 7, iy - 11]], 2.6, INK); line(g, [[ix, iy - 4], [ix + 7, iy - 4]], 2.6, INK);
    if (sg < 0) for (const d of [0, 6]) line(g, Array.from({ length: 13 }, (_, i) => [ix - 15 + i * 2.5, iy + 9 + d + Math.sin(i * 1.05) * 2]), 2.4, INK); else line(g, [[ix - 17, iy + 2], [ix - 12, iy + 14], [ix + 8, iy + 14], [ix + 18, iy + 3], [ix + 8, iy + 7], [ix - 12, iy + 7]], 2.4, INK);
  }
  arc(g, X, Y, R - 1, 3, REV.a0, rev(TOP), INK); arc(g, X, Y, R + 5, 3, 238 * RAD, 302 * RAD, RED); arc(g, X, Y, R + 5, 3, REV.a0, REV.a0 + 24 * RAD, RED);
  marks(g, X, Y, { ...REV, count: TOP * 5, from: R - 11, to: R - 2, w: 2.4, col: INK, skip: (i) => i % 5 === 0 }); marks(g, X, Y, { ...REV, count: TOP, from: R - 17, to: R - 2, w: 4, col: INK });
  arc(g, X, Y, R - 7, 13, rev(red), rev(TOP), 0xc3141f); marks(g, X, Y, { a0: rev(red), sweep: rev(TOP) - rev(red), count: 14, from: R - 13, to: R - 1, w: 1.8, col: 0x4d090e });
  figures(g, X, Y, R - 37, ['', 1, 2, 3, 4, 5, 6, 7, 8, 9], { ...REV, px: 33, col: INK, w: 600, ...SLIM });
  const m = g.createLinearGradient(0, Y - 126, 0, Y + 126); m.addColorStop(0, '#5d6668'); m.addColorStop(0.35, '#c9cfd0'); m.addColorStop(0.7, '#7d8688'); m.addColorStop(1, '#c3c9ca'); g.strokeStyle = m; g.lineWidth = 9; g.beginPath(); g.arc(X, Y, 122, 133 * RAD, 407 * RAD); g.stroke();
  arc(g, X, Y, 108, 1.8, 146 * RAD, 214 * RAD, DIM); arc(g, X, Y, 108, 1.8, -34 * RAD, 34 * RAD, DIM);
  for (const y of [-62, 62]) { line(g, y < 0 ? [[X - 88, Y + y], [X - 34, Y + y]] : [[X - 88, Y + y], [X + 88, Y + y]], 1.8, DIM); if (y < 0) line(g, [[X + 34, Y + y], [X + 88, Y + y]], 1.8, DIM); for (const k of [-1, 1]) line(g, [[X + k * 88, Y + y], [X + k * 80, Y + y]], 2.4, RED); }
  text(g, 'x1000rpm', X, Y - 88, 18, DIM, LEAN); text(g, s.unit === 'MPH' ? 'mph' : 'km/h', X, Y - 62, 23, INK, { ...LEAN, w: 600 });
  text(g, 'ESP', 48, 222, 28, INK, { w: 800, wide: 0.92 }); line(g, [[20, 205], [76, 205]], 2.6, INK); line(g, [[20, 238], [76, 238]], 2.6, INK); // left and right columns
  text(g, 'TC', W - 48, 214, 28, INK, { w: 800, wide: 0.95 }); line(g, [[W - 76, 197], [W - 20, 197]], 2.6, INK); line(g, [[W - 76, 231], [W - 20, 231]], 2.6, INK);
  circle(g, 48, 312, 31, 0x101c24); arc(g, 48, 312, 31, 2.4, 0, TAU, 0x5fb7d8); arc(g, 48, 312, 16, 1.4, 0, TAU, 0x33505e); line(g, [[17, 312], [79, 312]], 1.2, 0x33505e); line(g, [[48, 281], [48, 343]], 1.2, 0x33505e);
}

function traction(g, x, y, col) { // a car over two skid marks
  poly(g, [[x - 17, y - 6], [x - 13, y - 18], [x + 13, y - 18], [x + 17, y - 6], [x + 17, y + 4], [x - 17, y + 4]], col); poly(g, [[x - 11, y - 8], [x - 9, y - 14], [x + 9, y - 14], [x + 11, y - 8]], NIGHT);
  for (const k of [-9, 9]) line(g, Array.from({ length: 9 }, (_, i) => [x + k + Math.sin(i * 1.5) * 4, y + 9 + i * 2.2]), 3, col);
}
function flag(g, x, y, col) { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0) { const a = x - 12 + i * 9 + j * -3, b = y - 14 + j * 7 - i * 2.4; poly(g, [[a, b], [a + 9, b - 2.4], [a + 6, b + 4.6], [a - 3, b + 7]], col); } line(g, [[x - 14, y - 16], [x - 26, y + 14]], 2.8, col); text(g, 'LC', x + 6, y + 18, 19, col, { w: 800, wide: 0.95 }); }

/** What changes: the needle, the figures, the gear between its neighbours, bands, bars, lamps. */
function moving(g, s, rpm) {
  const v = rpm / 1000, red = s.red / 1000, mph = s.unit === 'MPH';
  for (const sg of [-1, 1]) {
    const t = clamp(sg < 0 ? (reading.water(s) - 60) / 45 : (reading.oilTemp(s) - 60) / 65), n = 26;
    for (let i = 0; i < n; i++) { const on = (i + 0.5) / n < t, d = (BAND.cold + (BAND.hot - BAND.cold) * (i + 0.5) / n) * RAD, w = (BAND.hot - BAND.cold) / n * RAD * (on ? 0.40 : 0.16), a = sg < 0 ? d : PI - d; arc(g, X, Y, (BAND.from + BAND.to) / 2 - 2, BAND.to - BAND.from - 8, a - w, a + w, on ? 0xcfd6d6 : 0x57646a); }
  }
  const f = tank(s), e = charge(s); cells(g, -1, f, f < 0.15 ? AMBER : INK); pump(g, 25, 38, 1, f < 0.15 ? AMBER : INK); cells(g, 1, e, s.boost ? LIME : INK); cell(g, W - 27, 38, s.boost ? LIME : e < 0.12 ? AMBER : INK);
  const a = rev(v), c = Math.cos(a), k = Math.sin(a), hot = v >= red - 0.05; if (hot) arc(g, X, Y, R - 7, 13, rev(red), rev(TOP), 0xff3a44); // the needle: a stub between the ring and the scale
  g.shadowColor = '#ff2a30'; g.shadowBlur = 14; poly(g, [[X + c * 127 - k * 5.5, Y + k * 127 + c * 5.5], [X + c * (R + 1) - k * 3.2, Y + k * (R + 1) + c * 3.2], [X + c * (R + 1) + k * 3.2, Y + k * (R + 1) - c * 3.2], [X + c * 127 + k * 5.5, Y + k * 127 - c * 5.5]], 0xff2f36); g.shadowBlur = 0;
  text(g, String(Math.round(s.speed)), X - 4, Y + 6, 118, 0xffffff, { w: 600, wide: 0.80, lean: 0.17 });
  const gears = ['R', 'N', '1', '2', '3', '4', '5', '6', '7', '8'], i = gears.indexOf(String(s.gear)); text(g, String(s.gear), X, Y + 118, 84, hot ? 0xff4a50 : 0xffffff, { w: 700, ...LEAN }); if (i > 0) text(g, gears[i - 1], X - 52, Y + 128, 42, DIM, { w: 600, ...LEAN }); if (i >= 0 && i < 8) text(g, gears[i + 1], X + 50, Y + 128, 42, DIM, { w: 600, ...LEAN });
  ['U', 'S', 'T'].forEach((t, j) => text(g, t, 28 + j * 20, 255, 22, j === (s.sport ? 2 : 1) ? 0xffffff : 0x566166, { w: 800 }));
  circle(g, 48 + clamp(s.gx / 1.6, -1, 1) * 24, 312 - clamp(s.gz / 1.6, -1, 1) * 24, 7, 0xffffff);
  text(g, s.sport ? '4' : '10', W - 48, 249, 26, INK, { w: 700 }); traction(g, W - 48, 150, (s.load > 0.8 && s.speed > 1 && (s.boost || String(s.gear) === '1')) || Math.abs(s.gx) > 0.95 ? AMBER : 0x2c3134); flag(g, W - 52, 306, s.speed < 2 && s.load > 0.5 ? LIME : DIM);
  text(g, String(Math.floor(919 + s.dist / (mph ? 1609.34 : 1000))), 104, 394, 25, INK, { ...LEAN, w: 600, align: 'right' }); text(g, mph ? 'mls' : 'kms', 104, 415, 18, INK, { ...LEAN, w: 600, align: 'right' }); const t = 29 - 4 * s.dark; text(g, mph ? `${Math.round(t * 1.8 + 32)}°F` : `${Math.round(t)}°C`, W - 16, 402, 34, INK, { ...LEAN, w: 600, align: 'right' });
}

// ------------------------------------------------------------------------------------------------ the screen in the middle
const CW = 704, CH = 432, page = (s) => (s.speed < 3 ? 'RANGE' : 'VEHICLE'), step = (v, n) => Math.round(v * n) / n;
const downforce = (s) => clamp((s.speed / (s.unit === 'MPH' ? 137 : 220)) ** 2); // all of it, 1100 kg, from 220 km/h

function car(g, x, y, s) { // from above, the nose up: body, tunnels beside the narrow cabin, wing, wheels that steer, brake lights
  const both = (pts, col) => { for (const k of [-1, 1]) poly(g, pts.map(([a, b]) => [x + a * k, y + b]), col); };
  for (const k of [-1, 1]) for (const [a, b, w, h] of [[43, -74, 13, 34], [42, 78, 17, 40]]) { g.save(); g.translate(x + a * k, y + b); if (b < 0) g.rotate(-clamp(s.steer, -1, 1) * 0.42); g.fillStyle = '#2c3236'; g.fillRect(-w / 2, -h / 2, w, h); g.restore(); }
  both([[0, -128], [22, -124], [46, -112], [50, -92], [40, -84], [36, -58], [40, -44], [38, -10], [42, 30], [50, 52], [50, 108], [40, 124], [0, 122]], 0xdfe6dc); both([[16, -104], [36, -100], [31, -66], [27, -36], [19, -40]], 0x11181b); both([[27, -20], [35, -6], [36, 34], [27, 60], [23, 20]], 0x11181b);
  both([[0, -44], [15, -36], [21, -12], [19, 18], [9, 52], [0, 62]], 0x1b2529); both([[0, -14], [12, -10], [14, 6], [7, 40], [0, 46]], 0xc7cfc4); both([[0, 100], [52, 100], [52, 112], [0, 110]], 0x2c3236); both([[20, 116], [44, 116], [44, 121], [20, 121]], s.brake ? 0xff2a30 : 0x6c1418);
}
function bar(g, x, name, val, v, col) { // an upright bar, its name above, its figure below
  text(g, name, x, 128, 17, INK, { w: 600, ...SLIM }); g.fillStyle = '#1b2428'; g.fillRect(x - 24, 146, 48, 176); const f = g.createLinearGradient(0, 146, 0, 322); f.addColorStop(0, col); f.addColorStop(1, '#3a474b'); g.fillStyle = f; g.fillRect(x - 24, 322 - 176 * v, 48, 176 * v); g.fillStyle = '#eef1f0'; g.fillRect(x - 27, 320 - 176 * v, 54, 3.4); text(g, val, x, 342, 21, INK, { w: 600, ...SLIM });
}
function face(g, w, h, s) {
  const f = g.createLinearGradient(0, 0, w, h); f.addColorStop(0, '#13232b'); f.addColorStop(0.45, '#0a1216'); f.addColorStop(1, '#080d10'); g.fillStyle = f; g.fillRect(0, 0, w, h); const p = page(s), mph = s.unit === 'MPH';
  poly(g, [[150, 0], [560, 0], [532, 42], [178, 42]], 0x162228); for (const [i, l] of [14, 22, 30].entries()) line(g, [[22, 16 + i * 7], [22 + l, 16 + i * 7]], 2.6, DIM); text(g, '−', 226, 22, 24, INK); text(g, '26', 306, 22, 21, INK, { w: 600 }); text(g, '+', 372, 22, 24, INK); // the bar at the top
  poly(g, [[262, 18], [268, 18], [276, 11], [276, 33], [268, 26], [262, 26]], INK); arc(g, 277, 22, 8, 2.4, -0.9, 0.9, INK); line(g, [[462, 16], [474, 28], [468, 34], [468, 10], [474, 16], [462, 28]], 2.2, INK); text(g, clock().text, w - 24, 22, 23, INK, { w: 600, align: 'right' });
  poly(g, [[0, 58], [146, 58], [112, 98], [0, 98]], 0x1c2b31); poly(g, [[30, 78], [42, 71], [42, 85]], INK); text(g, 'HOME', 84, 79, 19, INK, { w: 600, ...SLIM }); poly(g, [[158, 58], [306, 58], [272, 98], [124, 98]], 0xa81a22); text(g, p, 215, 79, 19, 0xffffff, { w: 700, ...SLIM }); line(g, [[124, 98], [22, 218]], 1.6, 0xa81a22);
  poly(g, [[34, 236], [66, 214], [66, 258]], 0x9fb0b2); const on = p === 'RANGE' ? 0 : 2;  // back, and the three pages at the right edge
  line(g, [[w - 62, 146], [w - 48, 146], [w - 42, 134], [w - 30, 134]], 4.4, on === 0 ? RED : INK); circle(g, w - 28, 130, 5, on === 0 ? RED : INK); [12, 20, 9].forEach((k, i) => { g.fillStyle = '#eef1f0'; g.fillRect(w - 62 + i * 11, 238 - k, 7, k); }); arc(g, w - 27, 222, 6, 2.2, 0, TAU, INK); poly(g, [[w - 64, 326], [w - 62, 314], [w - 54, 312], [w - 49, 302], [w - 35, 302], [w - 30, 312], [w - 24, 314], [w - 22, 326]], on === 2 ? RED : INK);
  if (p === 'VEHICLE') {
    const d = downforce(s); bar(g, 196, 'DOWNFORCE', mph ? `${Math.round(d * 2425)} lb` : `${Math.round(d * 1100)} kg`, d, '#dfe6dc'); bar(g, 508, 'ERS', `${Math.round(charge(s) * 100)} %`, charge(s), s.boost ? '#c8f03a' : '#dfe6dc');
    car(g, 352, 236, s); text(g, `${Math.hypot(s.gx, s.gz).toFixed(1)} g`, 440, 128, 21, INK, { w: 600, ...SLIM });
  } else {
    const t = tank(s), km = t * 520, rows = [['Remaining Range', mph ? `${Math.round(km / 1.609)} mi` : `${Math.round(km)} km`], ['Avg. Fuel Consumption', mph ? '10 mpg' : '23.5 l/100'], ['Fuel Tank Level', `${Math.round(t * 100)}%`], ['HV Battery State of Charge', `${Math.round(charge(s) * 100)}%`]];
    rows.forEach(([a, b], i) => { const y = 142 + i * 58; text(g, a, 132, y, 25, INK, { w: 600, align: 'left', ...SLIM }); text(g, b, 612, y, 25, INK, { w: 600, align: 'right', ...SLIM }); if (i < 3) line(g, [[132, y + 29], [612, y + 29]], 1.2, 0x24343a); });
  }
  poly(g, [[0, 376], [150, 376], [186, 432], [0, 432]], 0x1c2b31); poly(g, [[566, 376], [704, 376], [704, 432], [530, 432]], 0x1c2b31); text(g, s.speed < 3 ? 'UNLOCKED' : 'LOCKED', 74, 405, 20, INK, { w: 700, ...SLIM }); text(g, 'OFF', 254, 405, 19, DIM, { w: 600, ...SLIM }); // lamps and climate
  const lit = s.dark > 0.35; for (const k of [-1, 1]) { circle(g, 326 + k * 9, 405, 5, lit ? 0x62d06a : DIM); for (const j of [-5, 0, 5]) line(g, [[326 + k * 17, 405 + j * 0.8], [326 + k * 24, 405 + j * 1.6]], 2, lit ? 0x62d06a : DIM); }
  arc(g, 402, 405, 9, 2.6, -PI / 2, PI / 2, lit ? 0x62d06a : DIM); line(g, [[402, 396], [402, 414]], 2.6, lit ? 0x62d06a : DIM); for (const j of [-6, 0, 6]) line(g, [[396, 405 + j], [382, 408 + j]], 2.2, lit ? 0x62d06a : DIM); text(g, 'AUTO', 474, 405, 20, 0xffffff, { w: 700, ...SLIM }); text(g, 'LO', 606, 405, 22, INK, { w: 700, ...SLIM });
  for (let i = 0; i < 4; i++) { g.save(); g.translate(660, 405); g.rotate(i * PI / 2); g.fillStyle = '#eef1f0'; g.beginPath(); g.ellipse(5, 4.5, 7, 4, 0.7, 0, TAU); g.fill(); g.restore(); }
}

export default {
  px: [CW, CH], fine: 1.5, low: 0.8,
  key: (s) => [page(s), s.unit, clock().text, s.dark > 0.35, s.boost, !!s.brake, step(charge(s), 60), step(tank(s), 200), ...(s.speed < 3 ? [] : [step(downforce(s), 60), step(s.steer, 10), step(Math.hypot(s.gx, s.gz), 5)])].join('|'),
  face,
  extra({ THREE, spin, hi, parts, picture, rear, glow }) {
    if (!spin) return null;
    const mine = (m) => { m.userData.own = true; m.frustumCulled = false; spin.add(m); return m; }, { display: D, shift: L, behind = [] } = parts;
    // the paddles sit on the wheel, not on the column: they turn with it (cockpit.js only swings them)
    for (const p of [...(spin.parent?.children ?? [])]) if (p !== spin) spin.add(p);
    const p = picture(W, H, hi ? 1.6 : 0.8), mat = Object.assign(glow(), { map: p.tex }), m = mine(new THREE.Mesh(new THREE.PlaneGeometry(...D.size), mat)); m.position.set(...D.at); m.renderOrder = 1;
    const under = document.createElement('canvas'); under.width = p.g.canvas.width; under.height = p.g.canvas.height; const u = under.getContext('2d'); u.scale(under.width / W, under.height / H); let was = '';
    // ten lamps in one mesh: only their colours change
    const N = hi ? 18 : 8, P = [], I = []; L.x.forEach((x, i) => { const o = P.length / 3; const y = L.y[i]; P.push(x, y, L.z); for (let j = 0; j < N; j++) P.push(x + Math.cos(j / N * TAU) * L.r, y + Math.sin(j / N * TAU) * L.r, L.z); for (let j = 0; j < N; j++) I.push(o, o + 1 + j, o + 1 + (j + 1) % N); });
    const q = new THREE.BufferGeometry(), col = new THREE.Float32BufferAttribute(new Float32Array(P.length), 3); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', col); q.setIndex(I); mine(new THREE.Mesh(q, new THREE.MeshBasicMaterial({ vertexColors: true }))); let lit = -1;
    const lamps = (s, rpm) => {
      const k = rpm / s.red, n = s.limiter || k > 0.985 ? (Math.floor(s.t * 14) % 2 ? 10 : 0) : clamp(Math.floor((k - 0.58) / 0.038) + 1, 0, 10); if (n === lit) return; lit = n; const g = hi ? 1.35 : 1;
      for (let i = 0; i < 10; i++) for (let j = 0; j <= N; j++) i < n ? col.setXYZ(i * (N + 1) + j, 0.01 * g, 0.15 * g, 1.0 * g) : col.setXYZ(i * (N + 1) + j, 0.012, 0.020, 0.036); col.needsUpdate = true;
    };
    for (const at of behind) rear(at, at.side);
    let frame = 0, rpm = 0;
    return { tick(s, dt) {
      rpm = frame ? rpm + (s.rpm - rpm) * (1 - Math.exp(-(dt || 0.016) / 0.035)) : s.rpm; lamps(s, rpm); if (frame++ % (hi ? 2 : 3)) return;
      const now = `${s.unit}|${s.red}`; if (now !== was) { was = now; still(u, s); }
      const g = p.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(under, 0, 0); g.restore(); g.save(); moving(g, s, rpm); g.restore(); p.tex.needsUpdate = true; mat.color.setScalar(0.96 - 0.16 * s.dark);
    } };
  },
};
