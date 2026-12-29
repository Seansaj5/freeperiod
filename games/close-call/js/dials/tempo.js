// The Tempo 88's instruments: one flat black panel with white figures: speed and revs with real needles, oil, water, fuel and volts beside them. Below on the same canvas the small box that
// was added on top of the dash (height, lift, HOVER lamp, seconds in the air) and the clock on the centre stack, which shows the player's own time. Places: art/cars/tempo/dash.py.
import { speedScale, reading, clock, text, arc, circle, marks, figures } from './kit.js';

const PI = Math.PI, TAU = PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), rad = PI / 180;
const W = 640, TOP = 224, LOW = 130, H = TOP + LOW, BOX = 400, INK = '#eceae4', DIM = '#8f908c', AMBER = '#ffb04a', RED = '#e2412a', FACE = '#0d0e0f', LAMP = '#7fe0ff';
const S0 = { x: 188, y: 122, r: 82 }, T0 = { x: 452, y: 122, r: 82 }, A0 = 135 * rad, SW = 270 * rad, SMALL = [{ x: 320, y: 58 }, { x: 54, y: 170 }, { x: 320, y: 146 }, { x: 586, y: 170 }], SR = 42, G0 = 160 * rad, GS = 220 * rad;
const ALT = { x: 72, y: TOP + 67, r: 54 }, LIFT = { x: 328, y: TOP + 67, r: 54 }, CK = { x: W - LOW / 2, y: TOP + LOW / 2, r: LOW / 2 }, MAXALT = 16, REVS = 8;
const metric = (s) => s.unit !== 'MPH', fly = (s) => clamp(s.fly || 0), alt = (s) => Math.max(0, s.alt || 0), scale = (s) => speedScale(s, 8), air = { sum: 0 };
const lift = (s) => clamp(fly(s) * (0.45 + 0.4 * (s.nitro ?? 0) + (s.boost ? 0.15 : 0))), red = (s) => clamp((s.red || 6500) / 1000 / REVS, 0, 1);

function big(g, d, n, list, title, sub = '') {
  arc(g, d.x, d.y, d.r - 2, 1.6, A0, A0 + SW, INK); marks(g, d.x, d.y, { a0: A0, sweep: SW, count: n * 5, from: d.r - 10, to: d.r - 2, w: 1.2, col: INK, skip: (i) => i % 5 === 0 }); marks(g, d.x, d.y, { a0: A0, sweep: SW, count: n, from: d.r - 15, to: d.r - 2, w: 2.8, col: INK });
  figures(g, d.x, d.y, d.r - 28, list, { a0: A0, sweep: SW, px: 15, col: INK, w: 600 }); text(g, title, d.x, d.y + 38, 12, DIM, { w: 600 }); if (sub) text(g, sub, d.x, d.y + 54, 9.5, DIM, { w: 500 });
}
function small(g, d, title, a, b, warn) { arc(g, d.x, d.y, SR - 3, 2, G0, G0 + GS, INK); arc(g, d.x, d.y, SR - 5, 4, G0 + GS * warn[0], G0 + GS * warn[1], RED); marks(g, d.x, d.y, { a0: G0, sweep: GS, count: 4, from: SR - 12, to: SR - 3, w: 2, col: INK }); text(g, title, d.x, d.y + 26, 10.5, INK, { w: 600 }); text(g, a, d.x - 25, d.y + 13, 9, DIM); text(g, b, d.x + 25, d.y + 13, 9, DIM); }
const sum = () => Math.floor(air.sum);
function face(g, w, h, s) {
  g.fillStyle = FACE; g.fillRect(0, 0, W, H); const { n, step } = scale(s), k = metric(s) ? 1 : 3.281, up = fly(s) > 0.02;
  big(g, S0, n, Array.from({ length: n + 1 }, (_, i) => i * step), metric(s) ? 'km/h' : 'mph'); arc(g, T0.x, T0.y, T0.r - 6, 7, A0 + SW * red(s), A0 + SW, RED); big(g, T0, REVS, Array.from({ length: REVS + 1 }, (_, i) => i), 'RPM', 'x 1000');
  text(g, `${Math.round((s.dist ?? 0) / (metric(s) ? 1000 : 1609.34) * 10) / 10}`.padStart(5, '0'), S0.x, S0.y + 62, 12, INK, { w: 600 }); text(g, s.gear, W / 2, 206, 18, AMBER, { w: 700 });
  small(g, SMALL[0], 'OIL', '0', '80', [0, 0.14]); small(g, SMALL[1], 'WATER', 'C', 'H', [0.86, 1]); small(g, SMALL[2], 'FUEL', 'E', 'F', [0, 0.12]); small(g, SMALL[3], 'VOLTS', '11', '16', [0, 0.16]);
  // the added box
  circle(g, ALT.x, ALT.y, ALT.r, '#15171a'); arc(g, ALT.x, ALT.y, ALT.r - 3, 1.5, A0, A0 + SW, INK); marks(g, ALT.x, ALT.y, { a0: A0, sweep: SW, count: 8, from: ALT.r - 12, to: ALT.r - 3, w: 2, col: INK }); figures(g, ALT.x, ALT.y, ALT.r - 21, [0, '', 4, '', 8, '', 12, '', 16].map((v) => (v === '' ? '' : Math.round(v * k))), { a0: A0, sweep: SW, px: 12, col: INK, w: 600 }); text(g, metric(s) ? 'HEIGHT m' : 'HEIGHT ft', ALT.x, ALT.y + 34, 9, DIM, { w: 600 });
  circle(g, LIFT.x, LIFT.y, LIFT.r, '#15171a'); arc(g, LIFT.x, LIFT.y, LIFT.r - 3, 1.5, A0, A0 + SW, INK); arc(g, LIFT.x, LIFT.y, LIFT.r - 6, 5, A0 + SW * 0.85, A0 + SW, AMBER); marks(g, LIFT.x, LIFT.y, { a0: A0, sweep: SW, count: 10, from: LIFT.r - 12, to: LIFT.r - 3, w: 2, col: INK }); figures(g, LIFT.x, LIFT.y, LIFT.r - 21, [0, 50, 100], { a0: A0, sweep: SW, px: 12, col: INK, w: 600 }); text(g, 'LIFT %', LIFT.x, LIFT.y + 34, 9, DIM, { w: 600 });
  g.fillStyle = up ? LAMP : '#23282b'; g.beginPath(); g.roundRect(148, TOP + 24, 104, 34, 6); g.fill(); text(g, 'HOVER', 200, TOP + 42, 18, up ? '#06242e' : '#59646a', { w: 700 }); text(g, String(sum()).padStart(3, '0'), 200, TOP + 82, 26, AMBER, { w: 700 }); text(g, 'SECONDS IN THE AIR', 200, TOP + 104, 9, DIM, { w: 600 });
  // the clock's face
  circle(g, CK.x, CK.y, CK.r, '#101112'); marks(g, CK.x, CK.y, { a0: -PI / 2, sweep: TAU, count: 60, from: CK.r - 9, to: CK.r - 5, w: 1.2, col: DIM, skip: (i) => i % 5 === 0 }); marks(g, CK.x, CK.y, { a0: -PI / 2, sweep: TAU, count: 12, from: CK.r - 15, to: CK.r - 5, w: 3, col: INK }); figures(g, CK.x, CK.y, CK.r - 26, ['12', '3', '6', '9', ''], { a0: -PI / 2, sweep: TAU, px: 15, col: INK, w: 600 });
}
const hour = () => { const c = clock(); return -PI / 2 + TAU * ((c.h % 12) + c.m / 60) / 12; }, minute = () => { const c = clock(); return -PI / 2 + TAU * (c.m + c.s / 60) / 60; };
const n = (d, len, w, o) => ({ x: d.x, y: d.y, len, w, tip: w * 0.45, col: 0xff7a2a, hubCol: 0x3a3b3e, cap: 0x55575a, ...o });
export default {
  px: [W, H], fine: 1.2, low: 0.8, face,
  key: (s) => `${s.unit}|${s.max}|${s.red}|${s.gear}|${fly(s) > 0.02}|${sum()}|${Math.round((s.dist ?? 0) / 160)}`,
  needles: [
    n(S0, 70, 5, { tail: 18, hub: 12, lag: 0.07, at: (s) => A0 + SW * clamp(s.speed / scale(s).top, 0, 1.01) }), n(T0, 70, 5, { tail: 18, hub: 12, at: (s) => A0 + SW * clamp(s.rpm / 1000 / REVS, 0, 1.02) }),
    n(SMALL[0], 32, 3.4, { hub: 6, lag: 0.2, at: (s) => G0 + GS * reading.oilPressure(s) }), n(SMALL[1], 32, 3.4, { hub: 6, lag: 0.4, at: (s) => G0 + GS * clamp((reading.water(s) - 50) / 70) }), n(SMALL[2], 32, 3.4, { hub: 6, lag: 0.3, at: (s) => G0 + GS * reading.fuel(s) }), n(SMALL[3], 32, 3.4, { hub: 6, lag: 0.3, at: (s) => G0 + GS * clamp((reading.volts(s) - 11) / 5) }),
    n(ALT, 42, 4, { hub: 7, lag: 0.08, at: (s) => A0 + SW * clamp(alt(s) / MAXALT, 0, 1.02) }), n(LIFT, 42, 4, { hub: 7, lag: 0.15, at: (s) => A0 + SW * lift(s) }),
    n(CK, 30, 5, { col: 0xeceae4, at: hour }), n(CK, 48, 3.6, { col: 0xeceae4, hub: 6, lift: 0.0004, at: minute }),
  ],
  screens: { radio: { px: [256, 72], still: false, key: (s) => `${s.dark > 0.35}`, draw(g, w, h) { g.fillStyle = '#120d08'; g.fillRect(0, 0, w, h); text(g, 'FM', 28, 24, 15, AMBER, { w: 600 }); text(g, '98.1', 128, 38, 42, AMBER, { w: 600 }); text(g, 'STEREO', 220, 24, 12, AMBER, { w: 600 }); } } },
  extra() { return { tick(s, dt) { if (fly(s) > 0.5) air.sum += dt; } }; },
};
