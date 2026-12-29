// The Current GT's instruments, after those of a real electric sports saloon: a bent pane of glass with three round ones (speed; power and the speed in figures; driving mode), touch symbols at both ends,
// a stopwatch clock on top of the dashboard, the middle screen, the passenger's and the touch panel on the console. Where they hang: GAME in art/cars/current/dash.py. How it works: kit.js.
import { speedScale, reading, clock, text, arc, circle, marks, figures } from './kit.js';

const PI = Math.PI, TAU = PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), rad = PI / 180;
const INK = '#f1f3f6', DIM = '#8d9299', FAINT = '#3b3e44', BLUE = '#5cc3ff', GREEN = '#35d07a', AMBER = '#ffb52e', RED = '#ff4a3c', BLACK = '#050607';

// ---- the picture: the pane on top, the clock's face below it on the left (PX, SHARE and CLOCKPX in dash.py)
const W = 918, H = 432, PANE = 292, MX = W / 2, STEP = 191;
const L = { x: MX - STEP, y: 130, r: 85 }, M = { x: MX, y: 121, r: 93 }, Q = { x: MX + STEP, y: 130, r: 85 }, C = { x: 70, y: PANE + 70 };
const A0 = 120 * rad, SWEEP = 300 * rad, TOP = 270 * rad, HALF = 135 * rad; // the speed's scale; the power's from its zero on top to either end
const scale = (s) => speedScale(s, 7), metric = (s) => s.unit !== 'MPH', far = (s) => (metric(s) ? 1000 : 1609.34);
const mode = (s) => (s.boost ? 3 : s.sport ? 2 : 1), MODES = ['Range', 'Normal', 'Sport', 'Sport Plus', 'Individual'];
const twelve = (s) => { const { h, m } = clock(); return metric(s) ? [`${h}:${String(m).padStart(2, '0')}`, ''] : [`${h % 12 || 12}:${String(m).padStart(2, '0')}`, h < 12 ? 'AM' : 'PM']; };

// ---- small drawings, in a square from -1 to 1 with y down
const bow = (x, y, r, a, b, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * rad; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; }), shut = (...p) => [...p, p[0]];
const SIGN = {
  nav: [shut([0, -.9], [.62, .8], [0, .4], [-.62, .8])], music: [[[-.35, .6], [-.35, -.7], [.65, -.85], [.65, .42]], bow(-.6, .62, .26, 0, 360), bow(.4, .44, .26, 0, 360)],
  phone: [[[-.75, -.75], [-.35, -.85], [-.12, -.35], [-.38, -.1], [.1, .38], [.35, .12], [.85, .35], [.75, .75], [.4, .85], [-.45, .3], [-.85, -.4], [-.75, -.75]]],
  gear: [bow(0, 0, .34, 0, 360, 14), bow(0, 0, .66, 0, 360, 16), ...[0, 45, 90, 135, 180, 225, 270, 315].map((a) => [[Math.cos(a * rad) * .66, Math.sin(a * rad) * .66], [Math.cos(a * rad) * .95, Math.sin(a * rad) * .95]])],
  play: [bow(0, 0, .85, 0, 360, 20), shut([-.25, -.4], [.45, 0], [-.25, .4])], cell: [shut([-.45, -.7], [.45, -.7], [.45, .9], [-.45, .9]), [[-.18, -.9], [.18, -.9]], [[.12, -.4], [-.2, .15], [.18, .15], [-.1, .65]]],
  temp: [[[-.2, .25], [-.2, -.7], [0, -.9], [.2, -.7], [.2, .25]], bow(0, .55, .36, -55, 235, 14), [[0, -.3], [0, .5]]], pad: [shut([-.7, -.85], [.3, -.85], [.3, .85], [-.7, .85]), bow(.3, 0, .35, -60, 60, 6), bow(.3, 0, .62, -60, 60, 6)],
  sky: [bow(-.35, -.35, .3, 0, 360), [[-.35, .55], [.6, .55]], bow(.55, .2, .35, -90, 90, 8), bow(.1, .05, .42, 180, 330, 8), bow(-.3, .3, .26, 90, 270, 8)], mail: [shut([-.85, -.6], [.85, -.6], [.85, .6], [-.85, .6]), [[-.85, -.6], [0, .15], [.85, -.6]]],
  car: [[[-.95, .35], [-.95, 0], [-.6, -.1], [-.3, -.5], [.35, -.5], [.65, -.1], [.95, .05], [.95, .35], [-.95, .35]], bow(-.55, .38, .2, 0, 360, 8), bow(.55, .38, .2, 0, 360, 8)],
  home: [shut([0, -.85], [.8, -.1], [.8, .8], [-.8, .8], [-.8, -.1])], find: [bow(.2, -.2, .55, 0, 360, 16), [[-.2, .2], [-.85, .85]]], back: [[[.35, -.8], [-.4, 0], [.35, .8]]], up: [[[-.8, .35], [0, -.4], [.8, .35]]], down: [[[-.8, -.35], [0, .4], [.8, -.35]]],
  front: [[[-.9, -.6], [0, -.8], [.9, -.6], [.6, .1], [-.6, .1], [-.9, -.6]], [[-.35, -.35], [-.35, .75]], [[0, -.35], [0, .85]], [[.35, -.35], [.35, .75]]], hind: [shut([-.85, -.7], [.85, -.7], [.85, .3], [-.85, .3]), [[-.35, -.35], [-.35, .75]], [[0, -.35], [0, .85]], [[.35, -.35], [.35, .75]]],
  fan: [0, 90, 180, 270].map((a) => { const c = Math.cos(a * rad), s = Math.sin(a * rad); return [[0, 0], [.3, -.75], [.75, -.6], [.6, -.1], [0, 0]].map(([x, y]) => [x * c - y * s, x * s + y * c]); }), seat: [[[-.55, -.9], [-.3, .35], [.6, .35]], [[-.85, -.75], [-.6, .7], [.6, .7]], [[.05, -.6], [.05, .05]], [[.4, -.6], [.4, .05]]],
  beam: [bow(.1, 0, .7, -90, 90, 12), [[.1, -.7], [-.1, -.35], [-.1, .35], [.1, .7]], [[-.35, -.5], [-.95, -.4]], [[-.35, -.17], [-.95, -.05]], [[-.35, .17], [-.95, .3]], [[-.35, .5], [-.95, .65]]], side: [bow(-.4, 0, .4, 90, 270, 8), [[-.4, -.4], [-.4, .4]], bow(.4, 0, .4, -90, 90, 8), [[.4, -.4], [.4, .4]], [[-.12, 0], [.12, 0]]],
  fog: [bow(-.1, 0, .7, 90, 270, 12), [[-.1, -.7], [.1, -.35], [.1, .35], [-.1, .7]], [[.35, -.4], [.95, -.4]], [[.35, 0], [.95, 0]], [[.35, .4], [.95, .4]], [[.65, -.7], [.55, -.2], [.75, .2], [.65, .7]]],
  auto: [bow(0, 0, .38, 0, 360, 12), ...[0, 60, 120, 180, 240, 300].map((a) => [[Math.cos(a * rad) * .6, Math.sin(a * rad) * .6], [Math.cos(a * rad) * .95, Math.sin(a * rad) * .95]])], esc: [[[-.55, -.1], [-.4, -.65], [.4, -.65], [.55, -.1]], shut([-.65, -.1], [.65, -.1], [.65, .25], [-.65, .25]), [[-.5, .45], [-.2, .6], [-.5, .75], [-.2, .9]], [[.2, .45], [.5, .6], [.2, .75], [.5, .9]]],
  damp: [[[.75, -.85], [.45, -.5]], shut([.1, -.55], [.55, -.15], [-.15, .55], [-.6, .15]), [[-.4, .4], [-.75, .85]]], box: [shut([-.7, -.7], [.7, -.7], [.7, .7], [-.7, .7]), shut([-.2, -.2], [.2, -.2], [.2, .2], [-.2, .2])], power: [bow(0, .05, .7, -55, 235, 18), [[0, -.9], [0, -.1]]],
  prev: [[[-.6, -.6], [-.6, .6]], shut([.6, -.6], [-.4, 0], [.6, .6])], next: [[[.6, -.6], [.6, .6]], shut([-.6, -.6], [.4, 0], [-.6, .6])], pause: [[[-.3, -.6], [-.3, .6]], [[.3, -.6], [.3, .6]]], plug: [shut([-.7, -.85], [.15, -.85], [.15, .85], [-.7, .85]), [[-.45, -.5], [-.1, -.5]], [[.15, 0], [.45, .1], [.45, .6], [.75, .6], [.75, -.35], [.5, -.6]]],
};
function sign(g, n, x, y, size, col, w = .16, fill = false) {
  const k = size / 2; g.strokeStyle = g.fillStyle = col; g.lineWidth = w * k; g.lineJoin = g.lineCap = 'round';
  for (const p of SIGN[n]) { g.beginPath(); p.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * k, y + b * k)); fill ? g.fill() : g.stroke(); }
}
const box = (g, x, y, w, h, col, r = 0) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const line = (g, x0, y0, x1, y1, col, w = 1) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
/** Letters that follow a circle, read from the left (over: along the top, else along the bottom). */
function curved(g, t, x, y, r, mid, px, col, over = false) { const n = t.length, d = px * .70 / r * (over ? 1 : -1); [...t].forEach((c, i) => { const a = mid + (i - (n - 1) / 2) * d; text(g, c, x + Math.cos(a) * r, y + Math.sin(a) * r, px, col, { w: 500, turn: a + (over ? PI / 2 : -PI / 2) }); }); }

// ---- what stands still behind the instruments is drawn once and kept
const kept = new WeakMap();
function still(g, key, draw) {
  let k = kept.get(g); if (!k) { const c = document.createElement('canvas'); c.width = g.canvas.width; c.height = g.canvas.height; kept.set(g, k = { c, g: c.getContext('2d'), key: null }); k.g.scale(c.width / W, c.height / H); }
  if (k.key !== key) { k.key = key; draw(k.g); } g.drawImage(k.c, 0, 0, W, H);
}
const soft = (g, x, y, r) => { const f = g.createRadialGradient(x, y, r * .55, x, y, r); f.addColorStop(0, '#07090b'); f.addColorStop(1, '#14171b'); circle(g, x, y, r, '#000'); g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };

function ground(g, s) {
  g.fillStyle = BLACK; g.fillRect(0, 0, W, H); const { step, n } = scale(s), sub = 5;
  // speed
  soft(g, L.x, L.y, L.r - 1); arc(g, L.x, L.y, L.r - 5, 6, A0, A0 + SWEEP, '#24282e'); arc(g, L.x, L.y, L.r - 1, 1.8, A0, A0 + SWEEP, '#c9cdd3');
  marks(g, L.x, L.y, { a0: A0, sweep: SWEEP, count: n * sub, from: L.r - 8, to: L.r - 3, w: 1.2, col: '#a9aeb5', skip: (i) => i % sub === 0 }); marks(g, L.x, L.y, { a0: A0, sweep: SWEEP, count: n, from: L.r - 10, to: L.r, w: 2.4, col: INK });
  figures(g, L.x, L.y, L.r - 22, Array.from({ length: n + 1 }, (_, i) => i * step), { a0: A0, sweep: SWEEP, px: 13.5, col: INK, w: 600 }); text(g, metric(s) ? 'km/h' : 'mph', L.x, L.y - 33, 10, DIM, { w: 500 });
  // power, its zero on top
  soft(g, M.x, M.y, M.r - 1); arc(g, M.x, M.y, M.r - 1, 1.8, TOP - HALF, TOP + HALF, '#c9cdd3'); for (let r = 50; r < 66; r += 2.6) arc(g, M.x, M.y, r, .7, 0, TAU, '#34383e');
  for (const sg of [-1, 1]) { const a = TOP + sg * HALF; line(g, M.x + Math.cos(a) * (M.r - 13), M.y + Math.sin(a) * (M.r - 13), M.x + Math.cos(a) * M.r, M.y + Math.sin(a) * M.r, '#c9cdd3', 1.8); }
  marks(g, M.x, M.y, { a0: TOP - HALF, sweep: HALF * 2, count: 20, from: M.r - 9, to: M.r - 4, w: 1, col: '#7b8087', skip: (i) => i === 10 }); line(g, M.x, M.y - M.r + 1, M.x, M.y - M.r + 11, INK, 2.6);
  curved(g, 'RECUPERATION', M.x, M.y, M.r - 21, 164 * rad, 7.4, DIM); curved(g, 'POWER', M.x, M.y, M.r - 21, 25 * rad, 7.4, DIM);
  // driving mode
  soft(g, Q.x, Q.y, Q.r - 1); for (let i = 0; i < 5; i++) { arc(g, Q.x, Q.y, Q.r - 1, 1.8, A0 + (i * 60 + 1.5) * rad, A0 + (i * 60 + 58.5) * rad, '#c9cdd3'); arc(g, Q.x, Q.y, Q.r - 5, 1, A0 + (i * 60 + 1.5) * rad, A0 + (i * 60 + 58.5) * rad, '#5a5e65'); }
  arc(g, Q.x, Q.y, Q.r - 2, 4.5, A0, A0 + 13 * rad, AMBER); arc(g, Q.x, Q.y, Q.r - 2, 4.5, A0 + SWEEP - 13 * rad, A0 + SWEEP, AMBER);
  // the ends of the glass
  text(g, metric(s) ? '28.5 °C' : '83 °F', 121, 158, 16.5, INK, { w: 500 }); for (const [n_, x, y] of [['fog', 41, 232]]) sign(g, n_, x, y, 19, INK, .17); sign(g, 'damp', W - 50, 163, 20, BLUE, .2); sign(g, 'car', W - 38, 200, 21, INK, .15); sign(g, 'box', W - 43, 235, 14, INK, .2);
  // the clock's face: a black track, a silver ring with the minutes, black in the middle
  circle(g, C.x, C.y, 70, '#0b0c0d'); marks(g, C.x, C.y, { a0: -PI / 2, sweep: TAU, count: 60, from: 57, to: 62, w: 1.1, col: '#d5d8db', skip: (i) => i % 5 === 0 }); marks(g, C.x, C.y, { a0: -PI / 2, sweep: TAU, count: 12, from: 55, to: 65, w: 2.2, col: '#f4f5f6' });
  circle(g, C.x, C.y, 54, '#8f9499'); for (let r = 37; r < 54; r += 2.4) arc(g, C.x, C.y, r, .6, 0, TAU, '#7f8489'); circle(g, C.x, C.y, 34, '#070809'); arc(g, C.x, C.y, 34, 1.2, 0, TAU, '#c5c8cc');
  for (let i = 0; i < 12; i++) { const a = -PI / 2 + i * PI / 6; text(g, i ? i * 5 : 60, C.x + Math.cos(a) * 44.5, C.y + Math.sin(a) * 44.5 + .5, 11.5, '#1d1f22', { w: 600 }); }
}

function face(g, w_, h_, s) {
  still(g, `${s.unit}|${s.max}`, (k) => ground(k, s)); const { top } = scale(s), v = clamp(s.speed / top), fuel = reading.fuel(s), p = clamp(reading.power(s), -1, 1), on = mode(s), dark = s.dark > .35;
  // speed: the way it has come, and the road ahead of the car, which runs towards you as fast as you drive
  if (v > .002) arc(g, L.x, L.y, L.r - 5, 5, A0, A0 + SWEEP * v, '#3f8fc4'); g.save(); g.beginPath(); g.rect(L.x - 46, L.y - 20, 92, 58); g.clip();
  const run = ((s.dist ?? 0) / 6) % 1; for (let i = 0; i < 6; i++) { const z = (i + 1 - run) / 6, q = 1 / (.55 + z * 2.6), y = L.y - 32 + 40 * q; box(g, L.x - 23 * q, y, 46 * q, 5 * q, `rgba(150,140,160,${clamp(.75 - z * .65).toFixed(2)})`); } g.restore();
  line(g, L.x - 13, L.y - 16, L.x - 42, L.y + 37, '#c9ccd2', 1.8); line(g, L.x + 13, L.y - 16, L.x + 42, L.y + 37, '#c9ccd2', 1.8); text(g, `${Math.floor(1963 + (s.dist ?? 0) / far(s))} ${metric(s) ? 'km' : 'mi'}`, L.x, L.y + 84, 13.5, INK, { w: 600 });
  // power to the right, recuperation to the left
  if (Math.abs(p) > .004) arc(g, M.x, M.y, M.r - 6.5, 7, ...(p > 0 ? [TOP, TOP + HALF * p] : [TOP + HALF * p, TOP]), p > 0 ? (s.boost ? AMBER : '#dfe9f2') : GREEN); circle(g, M.x, M.y, 48, BLACK); arc(g, M.x, M.y, 48, 1.8, 0, TAU, '#c9cdd3');
  text(g, Math.round(s.speed), M.x, M.y - 5, 40, '#ffffff', { w: 700 }); text(g, metric(s) ? 'km/h' : 'mph', M.x, M.y + 25, 13, INK, { w: 500 });
  // how far the battery still goes
  const b0 = 60 * rad, b1 = 120 * rad, R = 92, by = M.y - 3 + 14; arc(g, M.x, by, R, 1.4, b0, b1, '#6b7077'); arc(g, M.x, by, R, 3.2, b1 - (b1 - b0) * fuel, b1, fuel < .18 ? RED : INK); text(g, '0', M.x - 56, M.y + 88, 11, DIM, { w: 500 }); text(g, '1', M.x + 56, M.y + 88, 11, DIM, { w: 500 });
  sign(g, 'plug', M.x - 32, M.y + 85, 12, DIM, .2); text(g, `${Math.round(fuel * (metric(s) ? 412 : 256))} ${metric(s) ? 'km' : 'mi'}`, M.x + 7, M.y + 86, 13.5, INK, { w: 600 });
  // driving mode
  arc(g, Q.x, Q.y, Q.r - 3, 4.5, A0 + (on * 60 + 2) * rad, A0 + (on * 60 + 58) * rad, on === 3 ? AMBER : BLUE); [[-39, 33], [-41, -21], [0, -56], [34, -21], [33, 33]].forEach(([x, y], i) => text(g, MODES[i], Q.x + x, Q.y + y, i > 2 ? 12.5 : 13.5, i === on ? (on === 3 ? AMBER : BLUE) : INK, { w: 500 })); text(g, MODES[on].toUpperCase(), Q.x, Q.y + 84, 13.5, INK, { w: 700 });
  // time, gear, lights, traction
  const [t, half] = twelve(s); text(g, t, W - 143, 158, 16.5, INK, { w: 500, align: 'left' }); if (half) text(g, half, W - 98, 160, 11, INK, { w: 500, align: 'left' }); const gx = Q.x + 86; ['R', 'N', 'D'].forEach((c, i) => text(g, c, gx, 191 + i * 14.5, 13, c === s.gear ? BLUE : DIM, { w: 600 })); text(g, s.gear, gx + 19, 210, 35, BLUE, { w: 700 });
  sign(g, 'side', 72, 163, 21, dark ? GREEN : INK, .16); sign(g, 'auto', 47, 178, 15, GREEN, .19); text(g, 'AUTO', 47, 191.5, 7, GREEN, { w: 600 }); sign(g, 'beam', 41, 209, 19, dark ? GREEN : DIM, .17); sign(g, 'esc', W - 76, 147, 19, s.brake && s.speed > 25 ? AMBER : INK, .15);
  // the time in figures on the clock
  const { h, m } = clock(); text(g, `${String(metric(s) ? h : h % 12 || 12).padStart(2, '0')}:${String(m).padStart(2, '0')}`, C.x, C.y + 20.5, 13, '#f3efe6', { w: 600, f: 'ui-monospace, Menlo' });
}

// ---- the screens
const tile = (g, n, x, y, w, name, px) => { box(g, x - w / 2, y - w / 2, w, w, '#3c4046'); sign(g, n, x, y, w * .52, INK, .16, n === 'nav'); text(g, name, x, y + w / 2 + px * .95, px, INK, { w: 500 }); };
const frame = (g, w, h, s, x) => { const [t, half] = twelve(s); text(g, t, x, 28, 15, INK, { w: 600 }); text(g, half || 'LTE', x, 44, 9.5, DIM, { w: 500 }); for (let i = 0; i < 4; i++) box(g, x - 13 + i * 7, 66 - 3 * i, 5, 4 + 3 * i, i < 3 ? INK : DIM); for (let i = 0; i < 3; i++) circle(g, x - 8 + i * 8, h - 20, 2, INK); };

/** The middle screen: the start page, and beside it what pulls at the car. */
function middle(g, w, h, s) {
  g.fillStyle = '#08090b'; g.fillRect(0, 0, w, h); sign(g, 'home', 28, 38, 20, BLUE, .2, true); sign(g, 'car', 28, 122, 24, INK, .15); box(g, 17, 190, 22, 18, INK, 2); text(g, '4', 28, 199.5, 13, '#101214');
  sign(g, 'find', 76, 24, 16, INK, .18); text(g, 'Search', 92, 25, 15, INK, { w: 500, align: 'left' }); line(g, 62, 44, 612, 44, '#5b6067', 1.2); text(g, 'Driver 1', 566, 25, 13, INK, { w: 500 }); sign(g, 'down', 604, 26, 9, INK, .25); line(g, 412, 48, 412, h, '#4a4f56', 1.2);
  [['nav', 'Navigation'], ['music', 'Media'], ['phone', 'Phone'], ['gear', 'Settings']].forEach(([n, t], i) => tile(g, n, 98 + i * 92, 86, 58, t, 12.5)); [['cell', 'Charging'], ['temp', 'Climate'], ['pad', 'Devices'], ['sky', 'Weather'], ['mail', 'Message'], ['car', 'Service']].forEach(([n, t], i) => tile(g, n, 91 + i * 57.5, 174, 42, t, 11));
  for (let i = 0; i < 3; i++) box(g, 70 + i * 57.5, 231, 42, 12, '#3c4046'); const x = 512, y = 142, r = 74; soft(g, x, y, r); for (const k of [1, .5]) arc(g, x, y, r * k, 1.3, 0, TAU, k === 1 ? '#aeb3ba' : '#4a4f56'); line(g, x - r, y, x + r, y, '#4a4f56'); line(g, x, y - r, x, y + r, '#4a4f56');
  const gx = clamp(-s.gx / 1.3, -1, 1), gz = clamp(s.gz / 1.3, -1, 1), l = Math.max(1, Math.hypot(gx, gz)); circle(g, x + gx / l * r * .88, y + gz / l * r * .88, 7, BLUE); text(g, `${Math.hypot(s.gx, s.gz).toFixed(2)} g`, x + 62, 64, 14, INK, { w: 600 }); frame(g, w, h, s, w - 40);
}
/** The passenger's: calls, music, map. The map moves with the car. */
function mate(g, w, h, s) {
  g.fillStyle = '#08090b'; g.fillRect(0, 0, w, h); sign(g, 'home', 26, 40, 20, BLUE, .2, true); const X = [58, 252, 446], cw = 186; ['Phone', 'Music', 'Map'].forEach((t, i) => { text(g, t, X[i] + cw / 2, 18, 13.5, INK, { w: 500 }); line(g, X[i], 34, X[i] + cw, 34, '#6b7077', 1.4); });
  [['Marina Office', 'Mobile, yesterday'], ['Home', 'Today'], ['Pit Crew', 'Missed'], ['Beach House', 'Monday']].forEach(([a, b], i) => { const y = 56 + i * 39; sign(g, 'phone', X[0] + 20, y, 17, i === 2 ? RED : INK, .16); text(g, a, X[0] + 38, y - 7, 13.5, INK, { w: 600, align: 'left' }); text(g, b, X[0] + 38, y + 8, 10.5, DIM, { w: 500, align: 'left' }); if (i < 3) line(g, X[0], y + 20, X[0] + cw, y + 20, '#33373d'); });
  const m = X[1] + cw / 2, f = g.createLinearGradient(m - 45, 62, m + 45, 150); f.addColorStop(0, '#13315e'); f.addColorStop(.55, '#b8426a'); f.addColorStop(1, '#ffb45c'); text(g, 'Ocean Drive', m, 49, 13.5, INK, { w: 600 }); g.fillStyle = f; g.fillRect(m - 46, 62, 92, 88); circle(g, m, 118, 20, '#ffd9a0'); for (let i = 0; i < 5; i++) box(g, m - 46, 118 + i * 7, 92, 2 + i * .7, '#2a1c3e'); text(g, 'Sunset Radio', m, 163, 11, DIM, { w: 500 }); box(g, X[1] + 14, 178, cw - 28, 2.5, '#3c4046'); box(g, X[1] + 14, 178, (cw - 28) * ((s.t / 214) % 1), 2.5, BLUE);
  g.save(); g.beginPath(); g.rect(X[2], 36, cw, 162); g.clip(); g.fillStyle = '#17191c'; g.fillRect(X[2], 36, cw, 162); const c = X[2] + cw / 2, d = (s.dist ?? 0) * .22; g.translate(c, 128); g.rotate(-.35); for (let i = -4; i < 6; i++) { const y = i * 46 + (d % 46); line(g, -190, y, 190, y + 14, '#4c5158', i % 2 ? 2 : 4); } for (const x of [-120, -64, 52, 116]) line(g, x, -190, x + 12, 190, '#3f444a', 2.5); line(g, 0, -190, 0, 190, '#8d939b', 6); line(g, 0, -190, 0, 0, BLUE, 3); g.rotate(.35); g.restore(); g.save(); g.translate(c, 128); g.rotate(-.35); sign(g, 'nav', 0, 0, 24, INK, .1, true); g.restore();
  X.forEach((x) => box(g, x, 200, cw, h - 200, '#3a3e44')); sign(g, 'find', X[0] + cw / 2, 220, 16, INK, .18); ['prev', 'pause', 'next'].forEach((n, i) => sign(g, n, m + (i - 1) * 44, 220, 17, INK, .2, n !== 'pause')); sign(g, 'find', c, 220, 16, INK, .18); frame(g, w, h, s, w - 32); sign(g, 'power', w - 32, 132, 19, INK, .17);
}
/** The touch panel: climate above, a field for the finger below, the volume at its foot. */
function climate(g, w, h, s) {
  g.fillStyle = '#090a0c'; g.fillRect(0, 0, w, h); const m = w / 2, t = metric(s) ? '22.0' : '72'; box(g, 22, 24, w - 44, 54, '#3a3e44'); ['nav', 'music', 'phone', 'gear', 'play'].forEach((n, i) => sign(g, n, 66 + i * 84, 51, 28, INK, .15, n === 'nav'));
  sign(g, 'front', 66, 114, 30, INK, .13); text(g, 'MAX', 66, 136, 10, INK, { w: 600 }); sign(g, 'hind', 150, 114, 30, INK, .13); text(g, 'REAR', 150, 136, 10, INK, { w: 600 }); text(g, 'CLIMATE', m, 107, 17, INK, { w: 600 }); text(g, 'MENU', m, 126, 14, INK, { w: 500 }); sign(g, 'car', w - 150, 116, 34, INK, .12); text(g, 'A/C', w - 66, 106, 17, INK, { w: 600 }); text(g, 'MAX', w - 66, 125, 12, INK, { w: 600 });
  const Y = 232; [66, 166, w - 166, w - 66].forEach((x, i) => { sign(g, 'up', x, Y - 58, 28, INK, .17); sign(g, 'down', x, Y + 58, 28, INK, .17); if (i % 3 === 0) { arc(g, x, Y, 36, 3.2, 200 * rad, 340 * rad, RED); arc(g, x, Y, 36, 3.2, 20 * rad, 160 * rad, BLUE); text(g, t, x, Y + 1, 29, INK, { w: 500 }); } else { const c = i === 2 ? BLUE : INK; arc(g, x, Y, 37, i === 2 ? 3.6 : 2, 70 * rad, 380 * rad, c); text(g, 'AUTO', x, Y - 5, 18, c, { w: 600 }); g.save(); g.translate(x + 7, Y + 24); g.rotate(((s.t ?? 0) * 2.2) % TAU); sign(g, 'fan', 0, 0, 21, c, .1, true); g.restore(); } });
  line(g, m, Y - 14, m, Y + 14, '#4a4f56', 2); [[66, RED, 1], [152, BLUE, 1], [w - 152, BLUE, 1], [w - 66, RED, 1]].forEach(([x, c, n]) => { sign(g, 'seat', x, 344, 30, INK, .14); for (let i = 0; i < 3; i++) box(g, x - 20 + i * 14, 366, 11, 3.5, i < n ? c : '#3c4046'); }); text(g, 'SYNC', m, 347, 17, INK, { w: 600 });
  g.strokeStyle = '#5b6067'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(30, 390); g.lineTo(m - 62, 390); g.lineTo(m - 44, 404); g.lineTo(m + 44, 404); g.lineTo(m + 62, 390); g.lineTo(w - 30, 390); g.stroke(); box(g, 30, 412, w - 60, 186, '#0e1013'); sign(g, 'back', 58, 505, 26, INK, .17); box(g, w - 104, 446, 58, 118, '#3a3e44'); sign(g, 'car', w - 75, 476, 32, INK, .13); sign(g, 'cell', w - 75, 532, 28, INK, .15);
  text(g, `${Math.round(reading.fuel(s) * 100)} %`, m, 505, 34, reading.fuel(s) < .18 ? RED : INK, { w: 500 }); box(g, m - 60, 532, 120, 6, '#2c3036', 3); box(g, m - 60, 532, 120 * reading.fuel(s), 6, reading.fuel(s) < .18 ? RED : GREEN, 3); line(g, 30, 610, w - 30, 610, '#5b6067', 1.6); sign(g, 'seat', 66, 642, 26, INK, .14); line(g, m - 60, 642, m - 34, 642, INK, 4); line(g, m + 34, 642, m + 60, 642, INK, 4); line(g, m + 47, 629, m + 47, 655, INK, 4); g.strokeStyle = DIM; g.lineWidth = 1.6; g.beginPath(); g.moveTo(m - 12, 649); g.lineTo(m + 12, 649); g.lineTo(m + 12, 636); g.closePath(); g.stroke(); sign(g, 'power', w - 66, 642, 27, INK, .16);
}

const seconds = () => { const c = clock(); return (Math.floor(c.s) + clamp((c.s % 1) * 5) - 1) / 60; }; // it steps from second to second
let sweepAt = null; const round = (f) => () => -PI / 2 + TAU * f();
export default {
  px: [W, H], fine: 1.2, low: 0.8, face,
  needles: [
    { x: L.x, y: L.y, len: L.r - 1, from: 47, w: 4.6, tip: 2.6, col: 0xf4f7fa, lag: .07, at: (s) => A0 + SWEEP * clamp(s.speed / scale(s).top, 0, 1.01) },
    { x: M.x, y: M.y, len: M.r - 2, from: 67, w: 4.2, tip: 2.6, col: 0xf4f7fa, lag: .12, at: (s) => TOP + HALF * clamp(reading.power(s), -1, 1) },
    { x: C.x, y: C.y, len: 28, tail: 5, w: 4.2, tip: 3, col: 0x9ea3a9, at: round(() => { const c = clock(); return ((c.h % 12) + c.m / 60) / 12; }) },
    { x: C.x, y: C.y, len: 42, tail: 6, w: 3.2, tip: 2.2, col: 0xb9bdc2, lift: .0004, at: round(() => { const c = clock(); return (c.m + c.s / 60) / 60; }) },
    { x: C.x, y: C.y, len: 57, tail: 18, w: 2.2, tip: 1.2, col: 0xf6f7f8, hub: 6.5, hubCol: 0xa9adb2, cap: 0xd2d5d9, lift: .0009, lag: .03, at: () => { const a = -PI / 2 + TAU * seconds(); sweepAt = sweepAt === null ? a : a + TAU * Math.round((sweepAt - a) / TAU); return sweepAt; } },
  ],
  screens: { middle: { px: [698, 240], draw: middle, fine: 1.6 }, mate: { px: [698, 240], draw: mate, fine: 1.4 }, climate: { px: [468, 672], draw: climate, fine: 1.2, key: (s) => `${s.unit}|${Math.round(reading.fuel(s) * 100)}` } },
  /** The pane is bent round the driver and has the outline of a bean: its plane gets that shape, and the needles on it move along. */
  extra({ THREE, group, planes }) {
    const p = planes[0], v = new THREE.Vector3(...p.at), m = group.children.find((o) => o.isMesh && o.geometry.type === 'PlaneGeometry' && o.position.distanceTo(v) < .002); if (!m || !p.bend || !p.edge) return null;
    const B = p.bend, [l, b, r, t] = p.crop, pos = [], uv = [], idx = []; p.edge.forEach(([u, lo, hi], i) => { for (const y of [lo, hi]) { pos.push(B * Math.sin(u / B), y, B * (1 - Math.cos(u / B))); uv.push(l + (u / p.size[0] + .5) * (r - l), b + (y / p.size[1] + .5) * (t - b)); } if (i) { const k = i * 2; idx.push(k - 2, k, k + 1, k - 2, k + 1, k - 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); m.geometry.dispose(); m.geometry = g;
    for (const q of m.children) { const a = q.position.x / B; q.position.x = B * Math.sin(a); q.position.z += B * (1 - Math.cos(a)); q.rotation.y = -a; } return null;
  },
};
