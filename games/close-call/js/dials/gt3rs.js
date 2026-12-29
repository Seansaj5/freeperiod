// The Zuffen GT3 RS's instruments: a real rev counter in the middle (0 to 10, red from 9), two digital panes beside it (speed and tyres, forces and fluids),
// gear and speed in the counter's foot, a clock with the player's own time on the dash, and the middle screen with the wing and the lap.
import { text, arc, circle, marks, figures, speedScale, reading, clock } from './kit.js';

const PI = Math.PI, TAU = PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const RED = '#e3202b', WHITE = '#eef0f3', GREY = '#8d939c', DIM = '#4b5058', YELLOW = '#f0c91e', GREEN = '#48d17c', BLACK = '#050607';
const N = 330, A0 = PI * 0.78, SW = PI * 1.42; // the rev counter's scale: 0 at the lower left, 10 at the lower right
/** What the counter shows. The game's engine turns to s.red (7.4): that is 9 on this dial, where the red zone begins. */
const revs = (s) => clamp((s.rpm / s.red) * 9, 0, 10);
const lights = (s) => (s.dark > 0.5 ? 1 : 0), shownSpeed = (s) => Math.round(Math.max(0, s.speed));

function counter(g) {
  circle(g, 165, 165, 166, BLACK); arc(g, 165, 165, 160, 1.6, 0, TAU, '#3a3e45');
  g.save(); g.lineCap = 'butt'; arc(g, 165, 165, 150, 13, A0 + SW * 0.9, A0 + SW, RED); g.restore();
  marks(g, 165, 165, { a0: A0, sweep: SW, count: 100, from: 149, to: 156, w: 1.4, col: GREY, skip: (i) => i % 5 === 0 });
  marks(g, 165, 165, { a0: A0, sweep: SW, count: 20, from: 143, to: 156, w: 2.2, col: WHITE, skip: (i) => i % 2 === 0 });
  marks(g, 165, 165, { a0: A0, sweep: SW, count: 10, from: 136, to: 156, w: 4, col: WHITE });
  figures(g, 165, 165, 115, [0, 1, 2, 3, 4, 5, 6, 7, 8], { a0: A0, sweep: SW * 0.8, px: 31, w: 600, col: WHITE }); figures(g, 165, 165, 115, [9, 10], { a0: A0 + SW * 0.9, sweep: SW * 0.1, px: 31, w: 600, col: RED });
  text(g, 'GT3 RS', 165, 112, 17, WHITE, { w: 800, lean: 0.24, wide: 1.25 }); text(g, '1/min x 1000', 165, 90, 9.5, GREY, { w: 500 });
}
function face(g, W, H) {
  g.fillStyle = BLACK; g.fillRect(0, 0, W, H); counter(g); g.save(); g.translate(330, 0); // the clock
  circle(g, 165, 165, 166, BLACK); arc(g, 165, 165, 156, 3, 0, TAU, '#3a3e45');
  marks(g, 165, 165, { a0: -PI / 2, sweep: TAU, count: 60, from: 138, to: 150, w: 3, col: GREY, skip: (i) => i % 5 === 0 }); marks(g, 165, 165, { a0: -PI / 2, sweep: TAU, count: 12, from: 126, to: 150, w: 8, col: WHITE });
  for (const [t, x, y] of [['12', 165, 66], ['3', 264, 167], ['6', 165, 268], ['9', 66, 167]]) text(g, t, x, y, 40, WHITE, { w: 600 });
  text(g, 'CHRONO', 165, 112, 17, RED, { w: 700 }); g.restore();
}

const ring = (g, x, y, r) => { arc(g, x, y, r, 1.6, 0, TAU, '#5a5f68'); arc(g, x, y, r - 5, 1, 0, TAU, '#1f2228'); };
/** The outline of the car from above, small, for the tyres. Own drawing. */
function plan(g, x, y, k) {
  g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = GREY; g.lineWidth = 1.6 / k; g.beginPath(); g.moveTo(-9, -27); g.quadraticCurveTo(0, -32, 9, -27); g.quadraticCurveTo(13, -12, 11, 0); g.quadraticCurveTo(14, 16, 11, 27); g.lineTo(-11, 27); g.quadraticCurveTo(-14, 16, -11, 0); g.quadraticCurveTo(-13, -12, -9, -27); g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(-8, -9); g.quadraticCurveTo(0, -13, 8, -9); g.moveTo(-8, 13); g.quadraticCurveTo(0, 16, 8, 13); g.moveTo(-13, 30); g.lineTo(13, 30); g.stroke(); g.fillStyle = WHITE; for (const [a, b] of [[-14, -20], [11, -20], [-14.5, 12], [11, 12]]) g.fillRect(a, b, 3.5, 9); g.restore();
}
const bars = (s, i) => 2.1 + (i > 1 ? 0.2 : 0) + 0.12 * clamp(s.speed / s.max) + 0.05 * clamp((i % 2 ? s.gx : -s.gx) / 12); // they warm up with speed, and the outer ones in a bend
const psi = (s, i) => (s.unit === 'MPH' ? String(Math.round(bars(s, i) * 14.5)) : bars(s, i).toFixed(1));

// left pane: tyres outside, speed inside (438 x 312: 3 px to a millimetre)
const LX = 268, LO = 92;
function left(g, W, H, s) {
  g.fillStyle = BLACK; g.fillRect(0, 0, W, H); const k = speedScale(s, 9, [20, 30, 40, 50, 60, 80]), v = clamp(s.speed / k.top), a0 = PI * 0.75, sw = PI * 1.5;
  ring(g, LO, 160, 84); plan(g, LO - 14, 160, 1.15); for (const [i, x, y] of [[0, -31, -22], [1, 31, -22], [2, -31, 24], [3, 31, 24]]) text(g, psi(s, i), LO - 14 + x, 160 + y, 15, WHITE, { w: 600 }); text(g, s.unit === 'MPH' ? 'psi' : 'bar', LO - 8, 219, 13, GREY, { w: 500 });
  circle(g, LX, 156, 130, BLACK); ring(g, LX, 156, 128); marks(g, LX, 156, { a0, sweep: sw, count: k.n * 2, from: 111, to: 119, w: 1.6, col: GREY }); marks(g, LX, 156, { a0, sweep: sw, count: k.n, from: 106, to: 119, w: 3, col: WHITE });
  figures(g, LX, 156, 89, Array.from({ length: k.n + 1 }, (_, i) => i * k.step), { a0, sweep: sw, px: 16, w: 600, col: GREY }); g.lineCap = 'butt'; if (v > 0.002) arc(g, LX, 156, 122.5, 6, a0, a0 + sw * v, s.boost ? YELLOW : RED);
  text(g, String(shownSpeed(s)), LX, 152, 62, WHITE, { w: 700 }); text(g, s.unit === 'MPH' ? 'mph' : 'km/h', LX, 193, 17, GREY, { w: 500 }); text(g, clock().text, LX, 250, 17, WHITE, { w: 600 });
}
// right pane: forces inside, fluids outside
const RX = 170, RO = 346;
function right(g, W, H, s) {
  g.fillStyle = BLACK; g.fillRect(0, 0, W, H); ring(g, RO, 160, 84);
  const rows = [['OIL', reading.oilTemp(s), 60, 130, '°'], ['WATER', reading.water(s), 60, 120, '°'], ['NITRO', reading.fuel(s) * 100, 0, 100, '%']];
  rows.forEach(([n, v, lo, hi, u], i) => { const y = 124 + i * 36, t = clamp((v - lo) / (hi - lo)); text(g, n, RO - 44, y, 12, GREY, { w: 600, align: 'left' }); text(g, Math.round(v) + u, RO + 60, y, 18, WHITE, { w: 600, align: 'right' }); g.fillStyle = '#23262c'; g.fillRect(RO - 44, y + 11, 104, 4); g.fillStyle = i === 2 ? YELLOW : t > 0.85 ? RED : WHITE; g.fillRect(RO - 44, y + 11, 104 * t, 4); });
  circle(g, RX, 156, 130, BLACK); ring(g, RX, 156, 128); for (const r of [34, 68, 102]) arc(g, RX, 156, r, 1.2, 0, TAU, DIM); g.strokeStyle = DIM; g.lineWidth = 1.2; g.beginPath(); g.moveTo(RX - 108, 156); g.lineTo(RX + 108, 156); g.moveTo(RX, 48); g.lineTo(RX, 264); g.stroke();
  const x = clamp((s.gx ?? 0) / 9.81 / 1.5, -1, 1) * 102, y = clamp((s.gz ?? 0) / 9.81 / 1.5, -1, 1) * 102, f = Math.hypot(s.gx ?? 0, s.gz ?? 0) / 9.81; circle(g, RX + x, 156 + y, 11, RED); circle(g, RX + x, 156 + y, 5, WHITE);
  text(g, f.toFixed(2) + ' g', RX, 78, 22, WHITE, { w: 700 }); text(g, '0.5', RX + 40, 168, 11, GREY); text(g, '1.0', RX + 74, 168, 11, GREY); text(g, 'G FORCE', RX, 238, 13, GREY, { w: 600 });
}
function digits(g, W, H, s) {
  g.fillStyle = BLACK; g.fillRect(0, 0, W, H); text(g, String(s.gear), 27, 34, 50, s.rpm > s.red * 0.985 ? RED : WHITE, { w: 700 }); text(g, String(shownSpeed(s)), 116, 26, 33, WHITE, { w: 600, align: 'right' }); text(g, s.unit === 'MPH' ? 'mph' : 'km/h', 116, 54, 14, GREY, { w: 500, align: 'right' }); text(g, s.manual ? 'M' : 'AUTO', 27, 68, 12, GREY, { w: 600 });
}
/** The middle screen: the wing from the side, how it stands, and the four knobs' settings. */
function middle(g, W, H, s) {
  const open = !!s.boost; g.fillStyle = '#07080a'; g.fillRect(0, 0, W, H); g.fillStyle = '#121419'; g.fillRect(0, 0, 58, H); [['\u25C9', 40], ['\u266A', 92], ['\u2302', 144], ['\u2699', 196]].forEach(([t, y], i) => text(g, t, 29, y, 22, i ? GREY : WHITE)); text(g, clock().text, W - 20, 20, 17, WHITE, { w: 600, align: 'right' }); text(g, 'TRACK', 80, 20, 17, WHITE, { w: 700, align: 'left' });
  g.fillStyle = '#101217'; g.beginPath(); g.roundRect(76, 40, 270, 188, 10); g.roundRect(358, 40, W - 376, 188, 10); g.fill();
  text(g, 'DRS', 92, 62, 17, GREY, { w: 700, align: 'left' }); text(g, open ? 'OPEN' : 'CLOSED', 330, 62, 19, open ? GREEN : WHITE, { w: 800, align: 'right' });
  g.lineCap = 'round'; g.strokeStyle = WHITE; g.lineWidth = 9; g.beginPath(); g.moveTo(120, 158); g.quadraticCurveTo(170, 150, 214, 128); g.stroke(); g.save(); g.translate(222, 112); g.rotate(open ? 0.02 : -0.52); g.strokeStyle = open ? GREEN : YELLOW; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(36, 4, 72, 0); g.stroke(); g.restore();
  g.strokeStyle = open ? 'rgba(72,209,124,.7)' : 'rgba(141,147,156,.55)'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { const y = 92 + i * 13; g.beginPath(); g.moveTo(92, y + 14); g.bezierCurveTo(180, y + 10, 220, y + (open ? -2 : -14), 326, y + (open ? -4 : -36)); g.stroke(); }
  text(g, 'NITRO', 92, 206, 14, GREY, { w: 700, align: 'left' }); g.fillStyle = '#23262c'; g.fillRect(150, 201, 178, 9); g.fillStyle = open ? GREEN : YELLOW; g.fillRect(150, 201, 178 * clamp(s.nitro), 9);
  const x0 = 376, w = W - 412; [['SUSPENSION', s.sport ? 0.85 : 0.6], ['TRACTION', open ? 0.3 : 0.5], ['DIFFERENTIAL', 0.65], ['DOWNFORCE', clamp((s.speed / s.max) ** 2 * (open ? 0.55 : 1))]].forEach(([n, v], i) => { const y = 66 + i * 42; text(g, n, x0, y, 14, GREY, { w: 700, align: 'left' }); for (let j = 0; j < 9; j++) { g.fillStyle = j / 9 < v ? (i === 3 ? RED : WHITE) : '#2a2d34'; g.fillRect(x0 + j * (w / 9), y + 11, w / 9 - 4, 8); } });
}

const T = () => { const c = clock(); return { s: -PI / 2 + TAU * Math.floor(c.s) / 60, m: -PI / 2 + TAU * (c.m + c.s / 60) / 60, h: -PI / 2 + TAU * ((c.h % 12) + c.m / 60) / 12 }; };
export default {
  px: [660, 330], fine: 1.2, key: () => 'still', face,
  needles: [
    { x: 165, y: 165, len: 138, tail: 26, w: 7, tip: 2.6, taper: 0.9, col: 0xf02a1c, hub: 21, hubCol: 0x17181b, cap: 0x2b2d32, lag: 0.04, at: (s) => A0 + SW * revs(s) / 10 },
    { x: 495, y: 165, len: 78, tail: 16, w: 14, tip: 9, col: 0xf2f4f6, lag: 0.01, at: () => T().h }, { x: 495, y: 165, len: 122, tail: 18, w: 10, tip: 6, col: 0xf2f4f6, lift: 0.0006, lag: 0.01, at: () => T().m }, { x: 495, y: 165, len: 136, tail: 34, w: 5, tip: 3, col: 0xe3202b, hub: 13, lift: 0.0012, lag: 0.02, at: () => T().s }],
  screens: {
    left: { px: [438, 312], fine: 1.3, draw: left, key: (s) => `${shownSpeed(s)}|${s.unit}|${s.max}|${s.boost}|${clock().text}|${psi(s, 0)}${psi(s, 1)}` },
    right: { px: [438, 312], fine: 1.3, draw: right, key: (s) => `${((s.gx ?? 0) * 3) | 0}|${((s.gz ?? 0) * 3) | 0}|${Math.round(s.nitro * 50)}|${Math.round(reading.oilTemp(s))}` },
    digits: { px: [120, 78], fine: 2, draw: digits, key: (s) => `${s.gear}|${shownSpeed(s)}|${s.unit}|${s.manual}|${s.rpm > s.red * 0.985}` },
    middle: { px: [640, 240], fine: 1.3, draw: middle, key: (s) => `${s.boost}|${s.sport}|${Math.round(s.nitro * 40)}|${Math.round(s.speed / 6)}|${clock().text}` },
  },
};
