// The R8's glass: the wide instrument behind the wheel in its performance layout (big round rev counter with the speed and
// the gear in the middle, G meter on the left, power and torque on the right, oil, gearbox and tyre values below), the two
// gauges beside it and the three displays in the climate knobs. What never changes is drawn once. The needles that turn
// over the picture are real ones (js/dials/r8.js).
const TAU = Math.PI * 2, PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), rad = (d) => d * PI / 180;
const INK = '#f6f7f9', SOFT = '#b9bfc9', DIM = '#7d8591', LINE = '#4a4f58', RED = '#ff2430', DEEP = '#8d0d16', AMBER = '#ffb52e', GREEN = '#38e07a';
export const DIALS_PX = [1480, 560], CLIMATE_PX = 224, SIDE_PX = [150, 270];

const say = (g, s, x, y, px, col = INK, align = 'center', w = 600, { wide = 1, lean = 0 } = {}) => {
  g.save(); g.translate(x, y); if (wide !== 1 || lean) g.transform(wide, 0, -lean, 1, 0, 0);
  g.font = `${w} ${px}px Outfit, system-ui, sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, 0, 0); g.restore();
};
const arc = (g, x, y, r, w, a, b, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
const disc = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const line = (g, w, col, ...pts) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const fill = (g, col, ...pts) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const turned = (x, y, r, a) => [x + Math.cos(a) * r, y + Math.sin(a) * r];

// ---- the rev counter: 0 to 10, the red from 8.5; five stands upright at the top
export const REV = { x: 740, y: 280, r: 254, inner: 134, a0: rad(157.5), sweep: rad(225), top: 10, limit: 8.7, red: 8.5 };
export const revAngle = (n) => REV.a0 + (n / REV.top) * REV.sweep;
/** What the engine turns, on the scale of this car. */
export const revs = (s) => clamp((s.rpm / s.red) * REV.limit, 0, REV.top);
/** Power and torque in per cent of what the car has. */
export const torque = (s) => (s.load ? clamp((0.97 - Math.abs(s.rpm / s.red - 0.74) * 0.55) * (0.35 + 0.65 * s.load) + (s.boost ? 0.12 : 0)) : 0.02);
export const power = (s) => (s.load ? clamp(torque(s) * (s.rpm / s.red) * 1.12) : 0.01);
export const POWER = { x: 1074, y: 236, r: 82 }, TORQUE = { x: 1272, y: 236, r: 82 }, share = (v) => rad(90) + v * rad(330);
const G = { x: 250, y: 290, r: 92, most: 1.5 };

/** The R8 mark: a red block leaning forwards and the name. */
function mark(g, x, y, h) {
  const a = h * 0.22; fill(g, '#e01522', [x - h * 1.3 - a, y + h / 2], [x - h * 0.62 - a, y + h / 2], [x - h * 0.62 + a, y - h / 2], [x - h * 1.3 + a, y - h / 2]); say(g, 'R8', x + h * 0.5, y + h * 0.04, h * 1.34, INK, 'center', 800, { wide: 1.12, lean: 0.3 });
}
/** The chequered flag of the performance programmes. */
function flag(g, x, y, k, col) { for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) { const u = x + (i - 3) * k - (j - 2) * k * 0.3; fill(g, col, [u, y + (j - 2) * k], [u + k, y + (j - 2) * k], [u + k * 0.7, y + (j - 1) * k], [u - k * 0.3, y + (j - 1) * k]); } }
function drop(g, x, y, k, col) { g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = col; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-14, -2); g.lineTo(-5, -2); g.lineTo(-3, -6); g.lineTo(6, -6); g.lineTo(17, -10); g.lineTo(8, 8); g.lineTo(-14, 8); g.closePath(); g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(20, 0, 2.6, 0, TAU); g.fill(); g.restore(); }
function cog(g, x, y, r, col) { arc(g, x, y, r, 3, 0, TAU, col); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; line(g, 4, col, turned(x, y, r, a), turned(x, y, r + 4.5, a)); } disc(g, x, y, r * 0.28, col); }
function pump(g, x, y, k, col) { g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = col; g.lineWidth = 2.4; g.strokeRect(-9, -12, 13, 24); g.fillStyle = col; g.fillRect(-6.5, -9, 8, 7); g.beginPath(); g.moveTo(4, 1); g.lineTo(9, 1); g.lineTo(9, 9); g.lineTo(13, 9); g.lineTo(13, -5); g.lineTo(8, -11); g.stroke(); g.restore(); }

const still = new Map();
function sheet(W, H, mph) {
  const key = `${W}x${H}${mph}`; let c = still.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.scale(W / DIALS_PX[0], H / DIALS_PX[1]); const { x, y, r, inner } = REV;
  g.fillStyle = '#030304'; g.fillRect(0, 0, 1480, 560);
  // the two fields left and right shine very faintly, and thin lines part them from the head and the foot
  for (const m of [-1, 1]) { const f = g.createLinearGradient(x + m * 210, 0, x + m * 740, 0); f.addColorStop(0, '#15171b'); f.addColorStop(1, '#070809'); g.fillStyle = f; g.fillRect(m < 0 ? 0 : x + 150, 92, 590, 376); }
  g.fillStyle = '#030304'; g.fillRect(0, 0, 1480, 90); g.fillRect(0, 470, 1480, 90);
  for (const [a, b, v] of [[60, 640, 91], [840, 1420, 91], [40, 640, 469], [840, 1440, 469]]) { const f = g.createLinearGradient(a, 0, b, 0); f.addColorStop(a < 700 ? 0 : 1, '#5a606a00'); f.addColorStop(a < 700 ? 0.25 : 0.75, '#737a86'); f.addColorStop(a < 700 ? 1 : 0, '#8d95a2'); g.fillStyle = f; g.fillRect(a, v - 1, b - a, 2.4); }
  // the disc with its silver ring
  const d = g.createRadialGradient(x, y - 40, 20, x, y, r); d.addColorStop(0, '#16181c'); d.addColorStop(0.55, '#0b0c0e'); d.addColorStop(1, '#050506'); disc(g, x, y, r + 12, '#000000'); disc(g, x, y, r + 6, d);
  arc(g, x, y, 0.79 * r, 0.30 * r, revAngle(REV.red), revAngle(REV.top) + 0.02, DEEP);
  { const w = g.createLinearGradient(0, y - r, 0, y + r); w.addColorStop(0, '#f2f4f7'); w.addColorStop(0.35, '#9aa1ac'); w.addColorStop(0.6, '#6c727d'); w.addColorStop(0.85, '#c9ced6'); w.addColorStop(1, '#8a909b'); arc(g, x, y, r + 5, 7, 0, TAU, w); arc(g, x, y, r, 1.6, 0, TAU, '#1c1e23'); }
  for (let i = 0; i <= 50; i++) { const n = i / 5, a = revAngle(n), big = i % 5 === 0; line(g, big ? 6 : 2.4, n >= REV.red ? '#ff5a62' : big ? INK : SOFT, turned(x, y, r - 5, a), turned(x, y, r - (big ? 27 : 17), a)); }
  for (let n = 1; n <= REV.top; n++) { const [u, v] = turned(x, y, r * (n === 10 ? 0.715 : 0.745), revAngle(n)); say(g, String(n), u, v + 2, 54, INK, 'center', 700, { wide: 1.14, lean: 0.12 }); }
  { const [u, v] = turned(x, y, r * 0.80, rad(145)); say(g, 'OFF', u, v, 18, SOFT, 'center', 700); line(g, 4, SOFT, turned(x, y, r - 5, rad(145)), turned(x, y, r - 22, rad(145))); }
  say(g, '1/min x 1000', x, y - inner - 11, 15, DIM, 'center', 500);
  disc(g, x, y, inner, '#040405'); { const w = g.createLinearGradient(0, y - inner, 0, y + inner); w.addColorStop(0, '#e9ecf0'); w.addColorStop(0.5, '#666c77'); w.addColorStop(1, '#b7bdc7'); arc(g, x, y, inner, 4, 0, TAU, w); }
  mark(g, x, y - 96, 25); say(g, mph ? 'mph' : 'km/h', x, y - 61, 21, SOFT, 'center', 600);
  // G meter
  say(g, 'G meter', G.x, 130, 34, INK, 'center', 700); line(g, 2, LINE, [70, 158], [450, 158]); line(g, 2.4, '#8d95a2', [468, 116], [468, 330]);
  disc(g, G.x, G.y, G.r, '#0b0c0f'); for (const k of [1 / 3, 2 / 3]) arc(g, G.x, G.y, G.r * k, 1.8, 0, TAU, '#565c67'); line(g, 1.4, '#3b4049', [G.x - G.r, G.y], [G.x + G.r, G.y]); line(g, 1.4, '#3b4049', [G.x, G.y - G.r], [G.x, G.y + G.r]); arc(g, G.x, G.y, G.r, 5, 0, TAU, '#e6e9ee');
  // power and torque
  for (const [D, t] of [[POWER, 'Power'], [TORQUE, 'Torque']]) {
    say(g, t, D.x, 122, 32, INK, 'center', 700); disc(g, D.x, D.y, D.r, '#08090b'); arc(g, D.x, D.y, D.r, 4, 0, TAU, '#c3c8d1'); arc(g, D.x, D.y, D.r - 9, 2, 0, TAU, '#2d3138');
    for (let i = 0; i <= 10; i++) { const a = share(i / 10); line(g, i % 5 ? 2.2 : 4.4, i > 8 ? RED : SOFT, turned(D.x, D.y, D.r - 4, a), turned(D.x, D.y, D.r - (i % 5 ? 14 : 19), a)); }
    say(g, '%', D.x, D.y - 30, 19, SOFT, 'center', 600);
  }
  // tyres: the car from above, a value at every wheel
  { const u = 1173, v = 402; g.strokeStyle = '#8d95a2'; g.lineWidth = 3; g.beginPath(); g.roundRect(u - 20, v - 46, 40, 92, 16); g.stroke(); g.beginPath(); g.moveTo(u - 13, v - 14); g.quadraticCurveTo(u, v - 24, u + 13, v - 14); g.moveTo(u - 13, v + 20); g.quadraticCurveTo(u, v + 27, u + 13, v + 20); g.stroke(); }
  drop(g, 330, 512, 1.35, SOFT); cog(g, 1062, 512, 12, SOFT);
  // head: the station, the way to go
  { const u = 300; line(g, 3, SOFT, [u, 34], [u, 62]); arc(g, u, 34, 9, 2.6, rad(200), rad(340), SOFT); arc(g, u, 34, 15, 2.6, rad(205), rad(335), SOFT); say(g, 'OCEAN FM', u + 24, 48, 31, INK, 'left', 600); } pump(g, 1000, 47, 1.25, SOFT);
  { const u = 1200, v = 47; g.strokeStyle = SOFT; g.lineWidth = 2.6; g.strokeRect(u - 7, v - 14, 14, 28); line(g, 2.6, SOFT, [u - 13, v + 15], [u + 13, v - 15]); }
  still.set(key, c); return c;
}

/** What the car would report, worked out from what the game knows: it warms up when driven hard. */
const log = { t: 0, trip: 0, oil: 92, box: 78, tyre: [34, 34, 36, 36], peak: [0, 0, 0, 0], x: 0, z: 0 };
function remember(s) {
  const dt = clamp(s.t - log.t, 0, 0.1), rf = s.rpm / s.red, v = s.speed / (s.unit === 'MPH' ? 2.237 : 3.6), p = power(s), ease = (a, b, sec) => a + (b - a) * (1 - Math.exp(-dt / sec)); log.t = s.t; log.trip += v * dt;
  log.oil = ease(log.oil, 94 + 26 * p + 8 * rf, 14); log.box = ease(log.box, 80 + 24 * rf * (0.4 + 0.6 * p), 20); log.x = clamp(-s.gx * 1.25, -G.most, G.most); log.z = clamp(s.gz * 0.8, -G.most, G.most);
  const side = [-log.x, log.x, -log.x, log.x]; for (let i = 0; i < 4; i++) log.tyre[i] = ease(log.tyre[i], 34 + v * 0.42 + 24 * clamp(side[i]) + (i > 1 ? 8 * p : s.brake ? 12 : 0), 9); // the outer tyres get warm in a bend, the rear ones under power
  const now = [-log.z, log.x, log.z, -log.x]; for (let i = 0; i < 4; i++) log.peak[i] = Math.max(log.peak[i] * Math.exp(-dt / 30), now[i], 0); // top, right, bottom, left; the largest value of the last bends stands for a while
}
const clock = () => { const d = new Date(); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };

/** The picture of the instrument, all but its needles. */
export function drawDials(g, W, H, s) {
  remember(s); const mph = s.unit === 'MPH', { x, y, r, inner } = REV, n = revs(s), rf = s.rpm / s.red, hot = rf > 0.955 || s.limiter, blink = Math.floor(s.t * 14) % 2 === 0;
  g.drawImage(sheet(Math.round(W), Math.round(H), mph), 0, 0, W, H); g.save(); g.scale(W / DIALS_PX[0], H / DIALS_PX[1]);
  // the scale glows behind the needle; with the paddles it lights up green, amber and red; at the limit all of it flashes
  if (hot && blink) { arc(g, x, y, r * 0.755, r * 0.44, revAngle(-0.2), revAngle(REV.top) + 0.02, '#e0101cd0'); for (let k = 1; k <= REV.top; k++) { const [u, v] = turned(x, y, r * (k === 10 ? 0.715 : 0.745), revAngle(k)); say(g, String(k), u, v + 2, 54, '#ffffff', 'center', 700, { wide: 1.14, lean: 0.12 }); } }
  else { const a = revAngle(n), tail = Math.min(rad(44), a - revAngle(-0.3)); for (let i = 0; i < 9; i++) arc(g, x, y, r * 0.755, r * 0.44, a - tail * (1 - i / 9), a, 'rgba(255,40,52,0.045)'); }
  if (s.manual) for (const [from, to, col] of [[5.6, 7.0, GREEN], [7.0, 8.0, AMBER], [8.0, 8.7, RED]]) if (n > from) arc(g, x, y, r - 1, 11, revAngle(from) + 0.01, revAngle(Math.min(n, to)) - 0.01, col);
  say(g, String(Math.round(s.speed)), x, y - 3, 104, INK, 'center', 700, { wide: 1.08 });
  say(g, s.gear === 'N' || s.gear === 'P' || s.gear === 'D' ? s.gear : (s.manual ? 'M' : s.sport ? 'S' : 'D') + s.gear, x, y + 63, 47, INK, 'center', 700, { wide: 1.08 });
  if (s.boost) { say(g, 'PERFORMANCE', x, y + 101, 18, RED, 'center', 700); flag(g, x - 74, y + 62, 7, RED); } else say(g, s.sport || s.manual ? 'DYNAMIC' : 'AUTO', x, y + 101, 19, s.sport || s.manual ? RED : INK, 'center', 700);
  // head and foot
  const unit = mph ? ' mi' : ' km', len = mph ? 1609 : 1000; say(g, Math.round((40e3 + 500e3 * s.nitro) / len) + unit, 1026, 48, 31, INK, 'left', 600);
  const deg = (c) => (mph ? `${Math.round(c * 1.8 + 32)}°F` : `${Math.round(c)}°C`); say(g, deg(log.oil), 368, 514, 36, log.oil > 122 ? AMBER : INK, 'left', 700); say(g, deg(log.box), 1090, 514, 36, INK, 'left', 700);
  say(g, clock(), 566, 513, 32, SOFT, 'right', 600); say(g, deg(27), 912, 513, 32, SOFT, 'left', 600);
  say(g, Math.round((18240e3 + log.trip) / len) + unit, 560, 449, 23, INK, 'left', 600); say(g, (log.trip / len).toFixed(1) + unit, 920, 449, 23, INK, 'right', 600);
  // G meter: the dot goes where you are thrown
  const f = (v) => v.toFixed(1); [[0, -G.r - 20, 'center'], [G.r + 16, 0, 'left'], [0, G.r + 21, 'center'], [-G.r - 16, 0, 'right']].forEach(([u, v, al], i) => say(g, f(log.peak[i]), G.x + u, G.y + v, 34, RED, al, 700));
  const dx = G.x + (log.x / G.most) * (G.r - 10), dy = G.y + (log.z / G.most) * (G.r - 10); line(g, 4, '#ff2430a0', [G.x, G.y], [dx, dy]); disc(g, dx, dy, 13, '#ffffff'); disc(g, dx, dy, 6, '#c9ced6');
  // power, torque, tyres
  say(g, String(Math.round(power(s) * 100)), POWER.x, POWER.y + 6, 47, INK, 'center', 700); say(g, String(Math.round(torque(s) * 100)), TORQUE.x, TORQUE.y + 6, 47, INK, 'center', 700);
  log.tyre.forEach((t, i) => { const m = i % 2 ? 1 : -1, bar = 2.2 + (t - 30) * 0.0095 + (i > 1 ? 0.1 : 0), v = i > 1 ? 432 : 374, col = t > 78 ? AMBER : INK, X = 1173 + m * 20; g.fillStyle = t > 78 ? AMBER : t < 40 ? '#7fb4ff' : GREEN; g.fillRect(X + (m < 0 ? -8 : 0), v - 14, 8, 28); say(g, mph ? String(Math.round(bar * 14.5)) : bar.toFixed(1), X + m * 20, v, 34, col, m < 0 ? 'right' : 'left', 700); });
  say(g, mph ? 'psi' : 'bar', 1173 - 128, 404, 20, DIM, 'right', 600);
  g.restore();
}

/** The gauges in the glass beside the screen: 0 the coolant on the left, 1 the fuel on the right. They leave the glass clear. */
export function drawSide(g, W, H, i, v) {
  const m = i ? 1 : -1, X = (u) => W / 2 + u * m, n = 15; g.clearRect(0, 0, W, H); const lean = (t) => X(-8 + 44 * t); // t 0 at the top, 1 at the foot
  for (let k = 0; k < n; k++) { const t = k / (n - 1), u = 1 - t, y = 24 + t * (H - 54), hot = i ? u < 0.16 : u > 0.9, on = u <= v + 0.001, x = lean(t) - 9; g.fillStyle = hot ? (on ? '#ff2430' : '#7a121a') : on ? '#f6f7f9' : '#33373e'; g.fillRect(x, y - 4.5, 18, 9); }
  for (const [t, txt] of i ? [[0, '1/1'], [0.5, '1/2'], [1, 'R']] : [[0, '130'], [0.5, '90'], [1, '50']]) say(g, txt, lean(t) - m * 18, 24 + t * (H - 54), 27, txt === 'R' || txt === '130' ? RED : INK, i ? 'right' : 'left', 700);
  if (i) pump(g, lean(0.76) - 36, 24 + 0.76 * (H - 54), 0.95, SOFT); else { say(g, '°C', lean(0.24) + 18, 24 + 0.25 * (H - 54), 21, SOFT, 'left', 600); const x = lean(0.75) + 34, y = 24 + 0.76 * (H - 54); line(g, 3, SOFT, [x, y - 14], [x, y + 3]); disc(g, x, y + 5, 4.5, SOFT); line(g, 2.4, SOFT, [x, y - 11], [x + 7, y - 11]); line(g, 2.4, SOFT, [x, y - 5], [x + 7, y - 5]); line(g, 2.4, SOFT, [x - 13, y + 14], [x - 5, y + 11], [x + 5, y + 14], [x + 13, y + 11]); }
}

/** For gauges.js: the same picture with its needles drawn in. */
export const R8_DIALS = { v10: (g, W, H, c, s) => {
  drawDials(g, W, H, s); g.save(); g.scale(W / DIALS_PX[0], H / DIALS_PX[1]); line(g, 8, RED, turned(REV.x, REV.y, REV.inner + 3, revAngle(revs(s))), turned(REV.x, REV.y, REV.r - 6, revAngle(revs(s))));
  for (const [D, v] of [[POWER, power(s)], [TORQUE, torque(s)]]) line(g, 6, RED, turned(D.x, D.y, 40, share(v)), turned(D.x, D.y, D.r - 8, share(v))); g.restore();
} };

/** The three displays in the climate knobs, driver's side first: fan and air conditioning, temperature, where the air goes. */
export function drawClimate(g, W, i, mph = false) {
  const u = W / 224, m = 112; g.save(); g.scale(u, u); g.fillStyle = '#040506'; g.fillRect(0, 0, 224, 224); const bg = g.createRadialGradient(m, 80, 10, m, m, 112); bg.addColorStop(0, '#17191e'); bg.addColorStop(1, '#040506'); disc(g, m, m, 109, bg); g.lineCap = 'round';
  if (i === 0) {
    g.save(); g.translate(m, m - 26); g.strokeStyle = INK; g.lineWidth = 6; for (let k = 0; k < 4; k++) { g.rotate(PI / 2); g.beginPath(); g.moveTo(3, -7); g.bezierCurveTo(-16, -22, -16, -44, 4, -45); g.bezierCurveTo(24, -44, 22, -22, 3, -7); g.stroke(); } disc(g, 0, 0, 6, INK); g.restore();
    say(g, 'A/C', m, m + 45, 42, INK, 'center', 700);
  } else if (i === 1) { say(g, mph ? '72' : '21.0', m, m - 17, mph ? 92 : 80, INK, 'center', 600); say(g, 'AUTO', m, m + 45, 36, INK, 'center', 700); }
  else { // someone in a seat with the air coming, and the car that keeps its air
    g.strokeStyle = INK; g.lineWidth = 8; disc(g, m + 14, 40, 10, INK); g.beginPath(); g.moveTo(m + 12, 58); g.lineTo(m + 4, 96); g.lineTo(m - 26, 98); g.lineTo(m - 42, 122); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(m - 58, 58); g.lineTo(m - 22, 66); g.moveTo(m - 34, 54); g.lineTo(m - 21, 66); g.lineTo(m - 35, 75); g.stroke();
    g.save(); g.translate(m, 160); g.lineWidth = 6; g.beginPath(); g.moveTo(-44, 9); g.lineTo(-42, -5); g.lineTo(-20, -9); g.lineTo(-7, -24); g.lineTo(18, -24); g.lineTo(36, -5); g.lineTo(44, 9); g.closePath(); g.stroke(); disc(g, -24, 10, 9, INK); disc(g, 25, 10, 9, INK); g.restore();
  }
  g.fillStyle = i === 2 ? '#454a54' : '#ffffff'; g.beginPath(); g.roundRect(m - 27, i === 2 ? 186 : 189, 54, 8, 4); g.fill(); g.restore();
}
