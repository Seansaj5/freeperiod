// The Zuffen GT2 RS's instruments: five round ones that overlap. Rev counter in the middle with the speed in figures; analogue speedometer; a round screen (boost, forces, map); oil; water and fuel.
// A stopwatch clock on the dashboard shows the player's time. Where they hang: GAME in art/cars/gt2rs/dash.py (PX and PIC there are the numbers here). How it works: kit.js.
import { reading, clock, text, arc, circle, marks, figures } from './kit.js';

const PI = Math.PI, TAU = PI * 2, rad = PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const W = 960, H = 420, T = { x: 480, y: 160, r: 150 }, V = { x: 190, y: 140, r: 130 }, I = { x: 770, y: 140, r: 130 }, O = { x: 90, y: 345, r: 72 }, F = { x: 870, y: 345, r: 72 }, C = { x: 480, y: 365, r: 52 };
const INK = '#f2f4f6', DIM = '#9a9fa6', RED = '#e8262c', NEEDLE = 0xff8a1e, FACE = '#0b0c0e', TITAN = '#6f7174';
const A0 = 135 * rad, SWEEP = 270 * rad, S0 = 138 * rad, metric = (s) => s.unit !== 'MPH';
const speedo = (s) => (metric(s) ? { top: 450, step: 50, sub: 5 } : { top: 275, step: 25, sub: 5 }), SS = 264 * rad; // reaches past what the car does
const UP0 = 200 * rad, UPS = 140 * rad, LO0 = 160 * rad, LOS = -140 * rad; // the small ones: one scale over the top, one along the foot
const page = (s) => (s.boost || s.load > 0.2 ? 0 : s.speed > 5 ? 1 : 2);
let press = 0; // 0..1.15, follows with the turbos' own delay (see extra)

function round(g, d, col = FACE) { circle(g, d.x, d.y, d.r, '#040405'); circle(g, d.x, d.y, d.r - 2, col); }

function tach(g, s) {
  round(g, T, TITAN); const sh = g.createRadialGradient(T.x, T.y, 40, T.x, T.y, T.r); sh.addColorStop(0, 'rgba(255,255,255,.08)'); sh.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = sh; g.beginPath(); g.arc(T.x, T.y, T.r - 2, 0, TAU); g.fill();
  arc(g, T.x, T.y, T.r - 12, 12, A0 + SWEEP * 0.9, A0 + SWEEP, RED); marks(g, T.x, T.y, { a0: A0, sweep: SWEEP, count: 40, from: T.r - 17, to: T.r - 6, w: 2, col: INK, skip: (i) => i % 5 === 0 }); marks(g, T.x, T.y, { a0: A0, sweep: SWEEP, count: 8, from: T.r - 24, to: T.r - 6, w: 4.5, col: INK });
  figures(g, T.x, T.y, T.r - 42, [0, 1, 2, 3, 4, 5, 6, 7, 8], { a0: A0, sweep: SWEEP, px: 27, col: INK }); text(g, 'GT2 RS', T.x, T.y - 50, 17, INK, { lean: 0.18 }); text(g, '1/min x 1000', T.x, T.y - 32, 9, '#d6d8da', { w: 500 });
  g.fillStyle = '#060708'; g.beginPath(); g.roundRect(T.x - 21, T.y + 26, 42, 40, 5); g.fill(); text(g, s.gear, T.x, T.y + 47, 34, INK);
  ['P', 'R', 'N', 'D', 'M'].forEach((c, i) => { const on = s.gear === c || (!['P', 'R', 'N'].includes(s.gear) && c === (s.manual ? 'M' : 'D')); text(g, c, T.x + 40, T.y + 18 + i * 13, 11, on ? RED : '#1a1b1d', { w: 700 }); });
  g.fillStyle = '#060708'; g.beginPath(); g.ellipse(T.x, T.y + 98, 46, 21, 0, 0, TAU); g.fill(); text(g, Math.round(s.speed), T.x, T.y + 95, 28, INK); text(g, metric(s) ? 'km/h' : 'mph', T.x, T.y + 112, 8.5, DIM, { w: 500 });
  if (s.rpm / s.red > 0.94) circle(g, T.x - 62, T.y + 60, 7, RED);
}
function speed(g, s) {
  round(g, V); const { top, step, sub } = speedo(s), n = top / step; marks(g, V.x, V.y, { a0: S0, sweep: SS, count: n * sub, from: V.r - 14, to: V.r - 6, w: 1.6, col: DIM, skip: (i) => i % sub === 0 }); marks(g, V.x, V.y, { a0: S0, sweep: SS, count: n, from: V.r - 19, to: V.r - 6, w: 3.4, col: INK });
  figures(g, V.x, V.y, V.r - 35, Array.from({ length: n + 1 }, (_, i) => i * step), { a0: S0, sweep: SS, px: 17, col: INK }); text(g, metric(s) ? 'km/h' : 'mph', V.x, V.y - 40, 13, DIM, { w: 500 });
  g.fillStyle = '#121416'; g.beginPath(); g.roundRect(V.x - 34, V.y + 76, 68, 22, 3); g.fill(); text(g, String(Math.floor(2018 + (s.dist ?? 0) / (metric(s) ? 1000 : 1609.34))), V.x, V.y + 87.5, 14, INK, { w: 500 });
}
function small(g, d, upper, lower, a, b) { round(g, d); arc(g, d.x, d.y, d.r - 7, 2, UP0, UP0 + UPS, INK); arc(g, d.x, d.y, d.r - 7, 2, LO0 + LOS, LO0, INK); marks(g, d.x, d.y, { a0: UP0, sweep: UPS, count: 6, from: d.r - 15, to: d.r - 6, w: 2.4, col: INK }); marks(g, d.x, d.y, { a0: LO0, sweep: LOS, count: 5, from: d.r - 15, to: d.r - 6, w: 2.4, col: INK });
  figures(g, d.x, d.y, d.r - 25, upper, { a0: UP0, sweep: UPS, px: 12, col: INK }); figures(g, d.x, d.y, d.r - 25, lower, { a0: LO0, sweep: LOS, px: 12, col: INK }); text(g, a, d.x + 26, d.y - 9, 9, DIM, { w: 500 }); text(g, b, d.x + 26, d.y + 10, 9, DIM, { w: 500 }); }

const HEADS = ['BOOST', 'G-FORCE', 'MAP'];
function info(g, s) {
  round(g, I, '#070809'); const p = page(s); text(g, HEADS[p], I.x, I.y - 88, 13, DIM, { w: 600 }); g.fillStyle = '#2c2f33'; g.fillRect(I.x - 70, I.y - 76, 140, 1.5);
  if (p === 0) { // the turbos' pressure
    const v = clamp(press, 0, 1.15), a = 150 * rad, w = 240 * rad; arc(g, I.x, I.y + 12, 74, 12, a, a + w, '#1d2023'); arc(g, I.x, I.y + 12, 74, 12, a, a + w * clamp(v / 1.15), s.boost ? RED : '#f0a020'); marks(g, I.x, I.y + 12, { a0: a, sweep: w, count: 8, from: 58, to: 65, w: 2, col: DIM });
    text(g, metric(s) ? (1.55 * v).toFixed(1) : Math.round(22.5 * v), I.x, I.y + 8, 42, INK); text(g, metric(s) ? 'bar' : 'psi', I.x, I.y + 38, 13, DIM, { w: 500 });
  } else if (p === 1) { for (const r of [24, 48, 72]) arc(g, I.x, I.y + 10, r, 1.4, 0, TAU, '#3a3e43'); g.fillStyle = '#3a3e43'; g.fillRect(I.x - 72, I.y + 9.3, 144, 1.4); g.fillRect(I.x - 0.7, I.y - 62, 1.4, 144); circle(g, I.x + clamp((s.gx ?? 0) / 12, -1, 1) * 66, I.y + 10 + clamp((s.gz ?? 0) / 12, -1, 1) * 66, 7, RED); } else {
    g.save(); g.beginPath(); g.arc(I.x, I.y + 8, 80, 0, TAU); g.clip(); const m = ((s.dist ?? 0) * 0.4) % 40; g.strokeStyle = '#34383d'; g.lineWidth = 3; for (let i = -3; i < 4; i++) { g.beginPath(); g.moveTo(I.x - 90, I.y + 8 + i * 40 + m); g.lineTo(I.x + 90, I.y + 8 + i * 40 + m); g.moveTo(I.x + i * 46 + 20, I.y - 90); g.lineTo(I.x + i * 46 + 20, I.y + 100); g.stroke(); } g.strokeStyle = '#3f8fe0'; g.lineWidth = 6; g.beginPath(); g.moveTo(I.x, I.y + 90); g.lineTo(I.x, I.y - 80); g.stroke(); g.restore();
    g.fillStyle = INK; g.beginPath(); g.moveTo(I.x, I.y - 6); g.lineTo(I.x + 9, I.y + 18); g.lineTo(I.x, I.y + 12); g.lineTo(I.x - 9, I.y + 18); g.fill(); }
  if (s.boost) { g.fillStyle = '#0d3f86'; g.beginPath(); g.roundRect(I.x - 48, I.y + 74, 96, 18, 4); g.fill(); text(g, 'WATER SPRAY', I.x, I.y + 83.5, 11, '#dff0ff'); } else text(g, clock().text, I.x, I.y + 100, 14, INK, { w: 600 });
}
function watch(g) { circle(g, C.x, C.y, C.r, '#0a0b0c'); marks(g, C.x, C.y, { a0: -PI / 2, sweep: TAU, count: 60, from: 44, to: 48, w: 1, col: DIM, skip: (i) => i % 5 === 0 }); marks(g, C.x, C.y, { a0: -PI / 2, sweep: TAU, count: 12, from: 40, to: 48, w: 2.4, col: INK }); figures(g, C.x, C.y, 31, ['12', '', '', '3', '', '', '6', '', '', '9', '', '', ''], { a0: -PI / 2, sweep: TAU, px: 12, col: INK }); }

const temp = (s, v) => (metric(s) ? v : v * 1.8 + 32), box = (g, x, y, w, h, c, r = 4) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
export default {
  px: [W, H], fine: 1.35,
  key: (s) => [s.unit, s.max, s.gear, s.manual, Math.round(s.speed), page(s), Math.round(press * 40), s.boost, s.rpm / s.red > 0.94, page(s) === 1 ? Math.round((s.gx ?? 0) * 3) + '/' + Math.round((s.gz ?? 0) * 3) : 0, page(s) === 2 ? Math.round((s.dist ?? 0) * 2) : 0, clock().text].join('|'),
  face(g, w, h, s) {
    g.fillStyle = '#030304'; g.fillRect(0, 0, W, H); tach(g, s); speed(g, s); info(g, s); const m = metric(s);
    small(g, O, m ? ['60', '', '90', '', '120', '', '150'] : ['150', '', '200', '', '250', '', '300'], ['0', '1', '2', '3', '4', '5'], m ? 'OIL °C' : 'OIL °F', 'bar'); small(g, F, m ? ['50', '', '', '90', '', '', '130'] : ['120', '', '', '190', '', '', '260'], ['0', '', '', '1/2', '', '1'], m ? '°C' : '°F', 'FUEL'); watch(g);
  },
  needles: [
    { x: T.x, y: T.y, len: 118, w: 6, tip: 2.4, col: NEEDLE, hub: 17, hubCol: 0x18191b, at: (s) => A0 + SWEEP * clamp((s.rpm / s.red) * 0.9, 0, 1.01) }, // the red begins at 7.2
    { x: V.x, y: V.y, len: 100, w: 5, tip: 2, col: NEEDLE, hub: 14, hubCol: 0x18191b, at: (s) => S0 + SS * clamp(s.speed / speedo(s).top) },
    { x: O.x, y: O.y - 5, len: 47, w: 3.4, col: NEEDLE, hub: 7, at: (s) => UP0 + UPS * clamp((reading.oilTemp(s) - 60) / 90), lag: 0.6 }, { x: O.x, y: O.y + 5, len: 47, w: 3.4, col: NEEDLE, hub: 7, at: (s) => LO0 + LOS * clamp(reading.oilPressure(s)), lag: 0.2 },
    { x: F.x, y: F.y - 5, len: 47, w: 3.4, col: NEEDLE, hub: 7, at: (s) => UP0 + UPS * clamp((reading.water(s) - 50) / 80), lag: 0.6 }, { x: F.x, y: F.y + 5, len: 47, w: 3.4, col: NEEDLE, hub: 7, at: (s) => LO0 + LOS * reading.fuel(s), lag: 0.4 },
    { x: C.x, y: C.y, len: 24, w: 3.6, tip: 2.4, col: 0xf2f4f6, hub: 4, lag: 0.001, at: () => { const c = clock(); return -PI / 2 + TAU * ((c.h % 12) + c.m / 60) / 12; } }, { x: C.x, y: C.y, len: 38, w: 2.8, tip: 1.8, col: 0xf2f4f6, hub: 4, lag: 0.001, at: () => { const c = clock(); return -PI / 2 + TAU * (c.m + c.s / 60) / 60; } },
    { x: C.x, y: C.y, len: 43, w: 1.4, tip: 1, col: 0xe8262c, hub: 3, lag: 0.001, at: () => -PI / 2 + TAU * clock().s / 60 },
  ],
  screens: { middle: { px: [468, 264], key: (s) => `${clock().text}|${Math.round(press * 20)}|${s.boost}|${s.unit}`, draw(g, w, h, s) {
    g.fillStyle = '#0b0d10'; g.fillRect(0, 0, w, h); box(g, 0, 0, w, 34, '#16191e', 0); text(g, 'CAR', 16, 18, 16, INK, { align: 'left' }); text(g, clock().text, w - 16, 18, 16, INK, { align: 'right', w: 600 });
    [['BOOST', press / 1.15, metric(s) ? `${(1.55 * press).toFixed(1)} bar` : `${Math.round(22.5 * press)} psi`, '#f0a020'], ['POWER', clamp(reading.power(s)), '', RED], ['SPRAY WATER', reading.fuel(s), s.boost ? 'ON' : 'READY', '#3f8fe0']].forEach(([n, v, t, c], i) => { const y = 58 + i * 66; text(g, n, 24, y, 15, DIM, { align: 'left', w: 600 }); text(g, t, w - 24, y, 16, INK, { align: 'right' }); box(g, 24, y + 14, w - 48, 16, '#1d2126'); box(g, 24, y + 14, Math.max(8, (w - 48) * clamp(v)), 16, c); });
  } } },
  /** The turbos: pressure builds with throttle and revs, a moment late, falls at once when you lift, and overshoots on nitro. */
  extra: () => ({ tick(s, dt) { const to = clamp((s.load ?? 0) * clamp((s.rpm / s.red) * 1.6 - 0.35)) * (s.boost ? 1.15 : 0.94); press += (to - press) * (1 - Math.exp(-dt / (to > press ? 0.28 : 0.09))); } }),
};
