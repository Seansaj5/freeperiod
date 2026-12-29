// The Atlas XR's instruments (see kit.js): one wide display for the driver, the screen in the middle, two knobs with displays, the letters on the gear lever.
// With nitro, or in the sport setting, everything turns to the red performance look: a thick arc for the revs, forces on the left, bars on the right; the
// button on the wheel, the paddles' edges and the light in the shelf turn red with it.
import { arc, circle, clock, css, reading, speedScale, text } from './kit.js';

const PI = Math.PI, TAU = PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const PX = [800, 304], RED = '#ff2a22', DIM = '#8d939d', INK = '#eef1f5';
const PEAKS = [[-0.5, -0.34], [-0.06, 0.4], [0.1, 0.14], [0.18, 0.26], [0.5, -0.34], [0.28, -0.34], [0.16, -0.06], [0.08, -0.17], [-0.05, 0.06], [-0.28, -0.34]]; // the maker's sign, as in art/cars/atlas/front.py
const hot = (s) => !!(s.boost || s.sport);
const revTop = (s) => Math.max(8, Math.ceil((s.red + 300) / 1000)), revs = (s) => clamp(s.rpm / 1000 / revTop(s), 0, 1.02);
const speed = (s) => String(Math.round(s.speed)), warm = (s) => (s.unit === 'MPH' ? '°F' : '°C'), deg = (c, s) => Math.round(s.unit === 'MPH' ? c * 1.8 + 32 : c);
const put = (g, t, x, y, px, col = INK, o = {}) => text(g, t, x, y, px, col, { w: 600, wide: 0.88, ...o });

function peaks(g, x, y, w, col) { g.fillStyle = col; g.beginPath(); PEAKS.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * w, y - b * w)); g.closePath(); g.fill(); }
/** The sign of the sport setting: the two peaks in a ring. */
function mode(g, x, y, r, col, w = r * 0.16) { arc(g, x, y, r, w, 0, TAU, col); peaks(g, x, y - r * 0.02, r * 1.25, col); }
function round(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function shade(g, x, y, r, a, b) { const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, a); k.addColorStop(1, b); return k; }

// ---- the driver's display, normal look: two round dials, the road between them
const A0 = PI * 0.75, SWEEP = PI * 1.5;
function dial(g, x, y, r, { count, minor, label, red = 2, at, big, small, unit }) {
  g.fillStyle = shade(g, x, y, r, '#16080a', '#050507'); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); arc(g, x, y, r, 1.6, 0, TAU, '#5d626b');
  g.fillStyle = shade(g, x, y, r * 0.98, 'rgba(150,16,18,0)', 'rgba(120,14,16,.34)'); g.beginPath(); g.arc(x, y, r * 0.97, 0, TAU); g.fill();
  if (red < 1) arc(g, x, y, r - 7, 8, A0 + SWEEP * red, A0 + SWEEP, '#d41d1a');
  const n = count * minor; g.lineCap = 'butt';
  for (let i = 0; i <= n; i++) { const a = A0 + SWEEP * i / n, c = Math.cos(a), q = Math.sin(a), long = i % minor === 0, from = r - (long ? 15 : 9); g.strokeStyle = i / n > red - 1e-6 ? '#ffb5ae' : long ? '#f4f6f9' : '#9aa0aa'; g.lineWidth = long ? 2.6 : 1.3; g.beginPath(); g.moveTo(x + c * from, y + q * from); g.lineTo(x + c * (r - 3), y + q * (r - 3)); g.stroke(); }
  for (let i = 0; i <= count; i++) { const a = A0 + SWEEP * i / count; put(g, label(i), x + Math.cos(a) * (r - 28), y + Math.sin(a) * (r - 28), count > 9 ? 14 : 17, i / count > red - 1e-6 ? '#ff5a50' : INK); }
  const a = A0 + SWEEP * clamp(at, 0, 1.01), c = Math.cos(a), q = Math.sin(a), ri = r * 0.46; // the lit wake behind the needle, then the needle
  g.save(); g.globalAlpha = 0.55; const wake = Math.min(at, 0.22); for (let i = 0; i < 14; i++) { g.globalAlpha = 0.045 * i / 14 * 4; arc(g, x, y, (r - 15 + ri) / 2, r - 15 - ri, a - SWEEP * wake * (1 - i / 14), a - SWEEP * wake * (1 - (i + 1) / 14) + 0.004, RED); } g.restore();
  g.strokeStyle = RED; g.lineWidth = 4.4; g.beginPath(); g.moveTo(x + c * ri, y + q * ri); g.lineTo(x + c * (r - 5), y + q * (r - 5)); g.stroke(); g.strokeStyle = '#ffd9d4'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x + c * (ri + 6), y + q * (ri + 6)); g.lineTo(x + c * (r - 7), y + q * (r - 7)); g.stroke();
  circle(g, x, y, ri, '#08080a'); arc(g, x, y, ri, 2, 0, TAU, '#a81a1a'); put(g, big, x, y - 2, big.length > 2 ? 44 : 52, '#ffffff', { w: 700 }); put(g, unit, x, y + 31, 13, DIM); if (small) put(g, small, x, y - 33, 13, DIM);
}
function level(g, x, y, r, a0, a1, v, col) { const piece = (b, c) => arc(g, x, y, r, 4, Math.min(a0, b), Math.max(a0, b), c); piece(a1, '#3a3e46'); piece(a0 + (a1 - a0) * clamp(v), col); }
function normal(g, W, H, s) {
  const b = g.createLinearGradient(0, 0, 0, H); b.addColorStop(0, '#0b0c11'); b.addColorStop(0.5, '#07080a'); b.addColorStop(1, '#030304'); g.fillStyle = b; g.fillRect(0, 0, W, H);
  // the road, seen as from the seat: its dashes run towards you with the distance driven
  const cx = W / 2, hz = 108, ft = 236, w = 226, sky = g.createLinearGradient(0, 30, 0, hz); sky.addColorStop(0, 'rgba(66,82,122,0)'); sky.addColorStop(1, 'rgba(96,116,168,.55)'); g.fillStyle = sky; g.fillRect(cx - w / 2, 30, w, hz - 30);
  const land = g.createLinearGradient(0, hz, 0, ft); land.addColorStop(0, '#5a6782'); land.addColorStop(0.5, '#222833'); land.addColorStop(1, 'rgba(8,9,12,0)'); g.fillStyle = land; g.fillRect(cx - w / 2, hz, w, ft - hz);
  const line = (x0, x1, wd, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(cx + x0 * 0.05 - 0.6, hz); g.lineTo(cx + x1 * 0.05 + 0.6, hz); g.lineTo(cx + x1 + wd, ft); g.lineTo(cx + x0 - wd, ft); g.closePath(); g.fill(); };
  line(-78, 78, 0, 'rgba(12,14,18,.82)'); g.strokeStyle = '#c9d3e6'; for (const e of [-1, 1]) { g.lineWidth = 2.4; g.beginPath(); g.moveTo(cx + e * 4, hz); g.lineTo(cx + e * 80, ft); g.stroke(); }
  for (let i = 0; i < 7; i++) { const z = ((i / 7 + 1 - (s.dist * 0.035) % 1 + 1) % 1), y0 = hz + (ft - hz) * (1 / (1 + z * 9) - 0.1) / 0.9, y1 = hz + (ft - hz) * (1 / (1 + (z + 0.035) * 9) - 0.1) / 0.9; g.fillStyle = 'rgba(210,220,238,.8)'; for (const e of [-1, 1]) { const x = (y) => cx + e * 27 * (y - hz) / (ft - hz); g.beginPath(); g.moveTo(x(y0) - 1.6, y0); g.lineTo(x(y0) + 1.6, y0); g.lineTo(x(y1) + 0.8, y1); g.lineTo(x(y1) - 0.8, y1); g.closePath(); g.fill(); } }
  g.fillStyle = s.brake ? RED : '#dfe5ee'; round(g, cx - 17, 196, 34, 19, 4); g.fill(); g.fillStyle = '#10131a'; round(g, cx - 12, 199, 24, 7, 2); g.fill(); g.fillStyle = s.brake ? '#fff' : '#b01a18'; g.fillRect(cx - 16, 208, 6, 3); g.fillRect(cx + 10, 208, 6, 3);
  const L = speedScale(s, 9, [20, 30, 40, 50]), top = revTop(s);
  dial(g, 150, 154, 119, { count: L.n, minor: 4, label: (i) => String(i * L.step), at: s.speed / L.top, big: speed(s), unit: s.unit === 'MPH' ? 'mph' : 'km/h' });
  dial(g, W - 150, 154, 119, { count: top, minor: 5, label: String, red: s.red / 1000 / top, at: revs(s), big: s.gear, unit: 'x1000', small: s.gear === 'N' ? '' : s.manual ? 'M' : 'D' });
  const fuel = reading.fuel(s); level(g, 150, 154, 128, PI * 0.86, PI * 1.14, fuel, fuel < 0.2 ? '#ffa21f' : INK); level(g, W - 150, 154, 128, PI * 0.14, -PI * 0.14, (reading.water(s) - 50) / 80, '#5aa8ff');
  for (const [t, x, y] of [['E', 24, 212], ['F', 24, 96], ['C', W - 24, 212], ['H', W - 24, 96]]) put(g, t, x, y, 12, DIM);
  put(g, clock().text, cx, 47, 22); put(g, `${deg(24, s)}${warm(s)}`, cx + 78, 47, 17, DIM); put(g, 'COMFORT', cx - 76, 47, 14, DIM);
  put(g, `${deg(reading.oilTemp(s), s)}${warm(s)}`, cx - 58, 262, 17); put(g, 'OIL', cx - 58, 282, 12, DIM); put(g, (s.dist / (s.unit === 'MPH' ? 1609 : 1000)).toFixed(1), cx + 58, 262, 17); put(g, s.unit === 'MPH' ? 'mi' : 'km', cx + 58, 282, 12, DIM); mode(g, cx, 268, 11, '#5b606a');
}

// ---- the performance look
let gx = 0, gz = 0, kick = 0;
function performance_(g, W, H, s) {
  g.fillStyle = '#0a0203'; g.fillRect(0, 0, W, H); const b = g.createLinearGradient(0, 0, W, 0); b.addColorStop(0, 'rgba(120,10,14,.30)'); b.addColorStop(0.32, 'rgba(70,6,9,.62)'); b.addColorStop(0.5, 'rgba(20,3,4,.2)'); b.addColorStop(0.68, 'rgba(120,8,12,.85)'); b.addColorStop(1, 'rgba(70,5,8,.45)'); g.fillStyle = b; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,60,50,.05)'; for (let y = 6; y < H; y += 6) g.fillRect(0, y, W, 1);
  // forces (gx, gz come in g): a cross in a ring, the diamond goes where the car is pulled: up on the throttle, right in a right turn
  gx += (clamp(s.gx, -1.3, 1.3) - gx) * 0.25; gz += (clamp(s.gz, -1.3, 1.3) - gz) * 0.25; const x = 142, y = 152, r = 86, q = clamp(Math.hypot(gx, gz), 0, 1.25), a = Math.atan2(-gz, gx), dx = Math.cos(a) * q / 1.25 * (r - 16), dy = Math.sin(a) * q / 1.25 * (r - 16);
  g.fillStyle = shade(g, x, y, r, 'rgba(255,50,40,.20)', 'rgba(30,2,4,.55)'); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); for (const k of [1, 0.66, 0.33]) arc(g, x, y, r * k, k === 1 ? 2 : 1, 0, TAU, k === 1 ? '#a53c38' : '#6d2422'); g.strokeStyle = '#6d2422'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - r - 12, y); g.lineTo(x + r + 12, y); g.moveTo(x, y - r - 12); g.lineTo(x, y + r + 12); g.stroke();
  g.fillStyle = '#ffe9e6'; g.beginPath(); g.moveTo(x + dx, y + dy - 15); g.lineTo(x + dx + 11, y + dy); g.lineTo(x + dx, y + dy + 15); g.lineTo(x + dx - 11, y + dy); g.closePath(); g.fill(); put(g, Math.hypot(gx, gz).toFixed(1), 40, 48, 25, '#fff', { align: 'left', w: 700 }); put(g, 'G', 76, 50, 16, '#c98f8b', { align: 'left' });
  // the revs: a broad grey arc that fills, figures on it, red at the end
  const cx = W / 2, cy = 158, R = 109, wd = 31, top = revTop(s), a0 = PI * 0.80, sw = PI * 1.40, red = s.red / 1000 / top, v = revs(s), lim = s.limiter && Math.floor(s.t * 14) % 2;
  circle(g, cx, cy, R + wd / 2 + 9, '#080304'); arc(g, cx, cy, R, wd, a0, a0 + sw, '#33353a'); arc(g, cx, cy, R, wd, a0 + sw * red, a0 + sw, '#7a1210'); const lit = g.createLinearGradient(cx - R, cy + R, cx + R, cy - R); lit.addColorStop(0, '#7b8088'); lit.addColorStop(1, '#e3e6ea'); g.strokeStyle = lim || v > red ? RED : lit; g.lineWidth = wd; g.beginPath(); g.arc(cx, cy, R, a0, a0 + sw * clamp(v)); g.stroke();
  for (let i = 0; i <= top; i++) { const t = a0 + sw * i / top, on = v > i / top + 0.01; put(g, String(i), cx + Math.cos(t + (i === 0 ? 0.11 : i === top ? -0.11 : 0)) * R, cy + Math.sin(t + (i === 0 ? 0.11 : i === top ? -0.11 : 0)) * R, 21, on ? '#15161a' : i / top >= red - 0.01 ? '#ff8a80' : '#e9ecf1', { w: 700 }); }
  arc(g, cx, cy, R + wd / 2 + 4, 2.4, a0, a0 + sw, '#8f2a27'); const t = a0 + sw * clamp(v, 0, 1); g.strokeStyle = '#ff3a30'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx + Math.cos(t) * (R - wd / 2 - 8), cy + Math.sin(t) * (R - wd / 2 - 8)); g.lineTo(cx + Math.cos(t) * (R + wd / 2 + 7), cy + Math.sin(t) * (R + wd / 2 + 7)); g.stroke();
  put(g, (s.manual ? 'M' : 'S') + s.gear, cx, cy - 41, 30, '#ff6a60', { w: 700 }); put(g, speed(s), cx, cy + 8, 68, '#ffffff', { w: 700 }); put(g, s.unit === 'MPH' ? 'mph' : 'km/h', cx, cy + 49, 18, '#d9b4b1'); mode(g, cx, 252, 12, '#ffffff');
  // power and torque as a row of bars
  const n = 15, x0 = W - 226, x1 = W - 34, yb = 206, h = 116, load = clamp((s.load ?? 0) * (0.35 + 0.65 * clamp(s.rpm / s.red)) + (s.boost ? 0.18 : 0), 0.04, 1); kick += (load - kick) * 0.22;
  put(g, s.boost ? 'BOOST' : 'POWER', x0, 56, 20, '#ffd6d2', { align: 'left', w: 700 }); put(g, `${Math.round(kick * 100)}%`, x1, 56, 24, '#fff', { align: 'right', w: 700 }); g.fillStyle = 'rgba(255,90,80,.25)'; g.fillRect(x0, yb + 6, x1 - x0, 1.5);
  for (let i = 0; i < n; i++) { const w = (x1 - x0) / n, k = 0.30 + 0.70 * Math.sin((i + 0.5) / n * PI) ** 0.8, live = clamp(kick * k * (0.90 + 0.10 * Math.sin(s.t * 9 + i * 1.9))), hh = Math.max(4, h * live); g.fillStyle = 'rgba(255,60,50,.13)'; g.fillRect(x0 + i * w, yb - h * k, w * 0.52, h * k); g.fillStyle = i % 5 === 2 ? '#ffffff' : live > 0.7 ? '#ff3a30' : '#d8413a'; g.fillRect(x0 + i * w, yb - hh, w * 0.52, hh); }
  put(g, `${deg(reading.oilTemp(s), s)}${warm(s)}`, x0, 234, 19, '#ffe2df', { align: 'left' }); put(g, 'OIL', x0, 252, 12, '#c98f8b', { align: 'left' }); put(g, `${(reading.turbo(s) * 1.6).toFixed(1)}`, x1, 234, 19, '#ffe2df', { align: 'right' }); put(g, 'BAR', x1, 252, 12, '#c98f8b', { align: 'right' }); put(g, clock().text, 40, 252, 19, '#ffe2df', { align: 'left' });
}

// ---- the screen in the middle: three tiles between two columns of small signs
const step = (v, n) => Math.round(v * n) / n;
let heading = 0, wasT = 0;
function sideCar(g, x, y, k, col) { g.fillStyle = col; g.beginPath(); [[-62, 10], [-62, -8], [-54, -12], [-51, -34], [18, -36], [31, -14], [60, -9], [63, 10]].forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * k, y + b * k)); g.closePath(); g.fill(); g.fillStyle = '#0c0d11'; g.beginPath(); [[-46, -15], [-44, -30], [-8, -31], [-8, -15]].forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * k, y + b * k)); g.closePath(); g.fill(); g.beginPath(); [[-3, -15], [-3, -31], [14, -31], [23, -15]].forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * k, y + b * k)); g.closePath(); g.fill(); for (const a of [-38, 40]) { circle(g, x + a * k, y + 10 * k, 13 * k, '#0c0d11'); circle(g, x + a * k, y + 10 * k, 10 * k, col); circle(g, x + a * k, y + 10 * k, 5.5 * k, '#0c0d11'); } }
function tile(g, x, w, H, name, on, col) { const b = g.createLinearGradient(0, 0, 0, H); b.addColorStop(0, on ? '#2a0709' : '#24272d'); b.addColorStop(0.45, on ? '#14080a' : '#14161a'); b.addColorStop(1, '#08090b'); g.fillStyle = b; g.fillRect(x, 0, w, H); g.fillStyle = 'rgba(255,255,255,.035)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w * 0.62, 0); g.lineTo(x + w * 0.22, H * 0.36); g.lineTo(x, H * 0.24); g.closePath(); g.fill(); put(g, name, x + w / 2, 92, 18, col, { w: 600 }); }
const main = {
  px: [768, 432], fine: 1.2, key: (s) => [hot(s), s.unit, clock().text, step(s.steer ?? 0, 6), step(s.load ?? 0, 5), !!s.brake, step(clamp(s.gx, -1, 1), 8), step(clamp(s.gz, -1, 1), 8), Math.round(s.speed / 4), Math.round(s.t * 2)].join('|'),
  draw(g, W, H, s) {
    const on = hot(s), acc = on ? RED : '#d9a24e', ink = on ? '#ffd9d5' : '#d6dae0', L = 62, w = (W - 2 * L) / 3, mid = (i) => L + w * (i + 0.5); heading += clamp(s.t - wasT, 0, 0.5) * (s.steer ?? 0) * 0.5; wasT = s.t;
    g.fillStyle = '#08090b'; g.fillRect(0, 0, W, H); ['COMPASS', on ? 'PERFORMANCE' : 'WHEEL INFO', on ? 'FORCES' : 'VEHICLE'].forEach((n, i) => tile(g, L + w * i, w - 2, H, n, on, on ? '#c98f8b' : '#a8adb6')); peaks(g, mid(0), 58, 32, acc); mode(g, mid(1), 56, 15, acc); sideCar(g, mid(2), 58, 0.30, acc);
    // compass
    let x = mid(0), y = 226; arc(g, x, y, 70, 1.5, 0, TAU, '#4b5058'); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU - heading, k = i % 6 ? 62 : 56; g.strokeStyle = i % 6 ? '#6a6f78' : ink; g.lineWidth = i % 6 ? 1.4 : 3; g.beginPath(); g.moveTo(x + Math.cos(a) * k, y + Math.sin(a) * k); g.lineTo(x + Math.cos(a) * 69, y + Math.sin(a) * 69); g.stroke(); } ['E', 'S', 'W', 'N'].forEach((c, i) => { const a = i / 4 * TAU - heading; put(g, c, x + Math.cos(a) * 42, y + Math.sin(a) * 42, 21, c === 'N' ? acc : ink, { w: 700 }); }); g.fillStyle = acc; g.beginPath(); g.moveTo(x, y - 84); g.lineTo(x - 7, y - 74); g.lineTo(x + 7, y - 74); g.closePath(); g.fill(); put(g, `${Math.round(((heading * 180 / PI) % 360 + 360) % 360)}°`, x, 330, 23, ink);
    x = mid(1);
    if (!on) { // what each wheel is given
      const p = clamp(s.load ?? 0), f = s.brake ? 0.7 : 0.18 + 0.30 * p, q = s.brake ? 0.4 : 0.22 + 0.62 * p; g.strokeStyle = '#7b818b'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 172); g.lineTo(x, 286); g.moveTo(x - 46, 172); g.lineTo(x + 46, 172); g.moveTo(x - 46, 286); g.lineTo(x + 46, 286); g.stroke(); circle(g, x, 172, 8, '#9aa0aa'); circle(g, x, 286, 8, '#9aa0aa'); circle(g, x, 226, 11, acc);
      for (const [a, b, v, turn] of [[-1, 172, f, 1], [1, 172, f, 1], [-1, 286, q, 0], [1, 286, q, 0]]) { g.save(); g.translate(x + a * 58, b); if (turn) g.rotate((s.steer ?? 0) * 0.45); g.fillStyle = '#24272d'; round(g, -10, -27, 20, 54, 5); g.fill(); g.fillStyle = s.brake ? RED : '#57d58a'; round(g, -10, 27 - 54 * v, 20, 54 * v, 4); g.fill(); g.strokeStyle = '#8b919b'; g.lineWidth = 1.5; round(g, -10, -27, 20, 54, 5); g.stroke(); g.restore(); }
      put(g, `${Math.round(q / (f + q) * 100)}% REAR`, x, 344, 18, ink);
    } else { // a winding track in red light, the sign over it
      g.lineCap = 'round'; for (const [k, c] of [[15, 'rgba(255,42,34,.14)'], [7, 'rgba(255,42,34,.35)'], [2.6, '#ff5a50']]) { g.strokeStyle = c; g.lineWidth = k; for (const e of [-1, 1]) { g.beginPath(); g.moveTo(x + e * 86, 372); g.bezierCurveTo(x + e * 30 + 50, 300, x + e * 26 - 60, 262, x + e * 7 + 6, 168); g.stroke(); } } g.lineCap = 'butt'; mode(g, x, 246, 40, '#ffffff', 7);
    }
    x = mid(2);
    if (!on) { g.save(); g.translate(x, 236); g.rotate(clamp(-(s.gz ?? 0), -1, 1) * 0.10); sideCar(g, 0, 0, 1.22, '#c4c9d1'); g.restore(); g.fillStyle = acc; g.fillRect(x - 86, 266, 172, 2); put(g, 'RIDE  NORMAL', x, 300, 18, ink); put(g, `${deg(24, s)}${warm(s)}`, x, 330, 20, ink); } else { const b = clamp(s.gx, -1, 1), c = clamp(s.gz, -1, 1); arc(g, x, 232, 66, 2, 0, TAU, '#a53c38'); arc(g, x, 232, 34, 1, 0, TAU, '#6d2422'); g.fillStyle = '#6d2422'; g.fillRect(x - 78, 231.5, 156, 1); g.fillRect(x - 0.5, 154, 1, 156); circle(g, x + b * 56, 232 - c * 56, 9, '#fff'); put(g, Math.hypot(s.gx, s.gz) ? (Math.hypot(s.gx, s.gz)).toFixed(1) + ' G' : '0.0 G', x, 336, 23, ink); }
    // the columns at both sides
    const sign = (x, y, i) => { g.strokeStyle = i === 2 ? acc : '#a9aeb7'; g.fillStyle = g.strokeStyle; g.lineWidth = 2; if (i === 0) { g.strokeRect(x - 8, y - 6, 16, 14); g.beginPath(); g.moveTo(x - 11, y - 5); g.lineTo(x, y - 14); g.lineTo(x + 11, y - 5); g.stroke(); } else if (i === 1) { round(g, x - 6, y - 11, 12, 22, 3); g.stroke(); } else if (i === 2) { g.beginPath(); g.moveTo(x, y - 11); g.lineTo(x + 9, y + 10); g.lineTo(x, y + 5); g.lineTo(x - 9, y + 10); g.closePath(); g.fill(); } else if (i === 3) { g.beginPath(); g.moveTo(x - 4, y + 8); g.lineTo(x - 4, y - 10); g.lineTo(x + 8, y - 12); g.lineTo(x + 8, y + 5); g.stroke(); circle(g, x - 7, y + 8, 4, g.strokeStyle); circle(g, x + 5, y + 6, 4, g.strokeStyle); } else for (const a of [-5, 5]) for (const b of [-5, 5]) g.fillRect(x + a - 3.5, y + b - 3.5, 7, 7); };
    [70, 146, 222, 298, 374].forEach((y_, i) => sign(L / 2, y_, i)); put(g, clock().text, W - L / 2, 34, 20, ink); put(g, 'LTE', W - L / 2, 62, 13, '#8d939d'); [372, 318].forEach((y_, i) => { arc(g, W - L / 2, y_, 9, 2, 0, TAU, '#a9aeb7'); if (!i) circle(g, W - L / 2, y_, 3, '#a9aeb7'); });
    for (let i = 0; i < 5; i++) circle(g, W / 2 + (i - 2) * 16, H - 22, 3, i === 2 ? ink : '#4b5058');
  },
};

// ---- the two knobs, the lever
const heat = { px: [128, 128], fine: 1.3, key: (s) => s.unit, draw(g, W, H, s) {
  g.fillStyle = '#030304'; g.fillRect(0, 0, W, H); const f = s.unit === 'MPH'; put(g, f ? '70°' : '21.0', 64, 66, f ? 46 : 42, '#ffffff', { w: 600 }); put(g, 'PUSH', 64, 96, 13, '#d6dae0');
  const m = (x, col, e) => { const b = g.createLinearGradient(x - 16, 0, x + 16, 0); b.addColorStop(e > 0 ? 0 : 1, 'rgba(0,0,0,0)'); b.addColorStop(e > 0 ? 1 : 0, col); g.fillStyle = b; g.fillRect(x - 16, 25, 32, 13); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x + e * 9, 31.5); g.lineTo(x + e * 1, 26.5); g.lineTo(x + e * 1, 36.5); g.closePath(); g.fill(); }; m(38, '#1f5cff', -1); m(90, '#f02a22', 1);
} };
const gear = { px: [96, 192], fine: 1.2, key: (s) => `${s.gear}|${s.manual}|${hot(s)}`, draw(g, W, H, s) {
  g.fillStyle = '#060608'; g.fillRect(0, 0, W, H); const d = s.gear === 'N' ? 1 : s.gear === 'R' ? 0 : 2; ['R', 'N', 'D'].forEach((c, i) => { put(g, c, 40, 34 + i * 38, 32, i === d ? '#ffffff' : '#8d939d', { w: 700 }); if (i === d) circle(g, 66, 35 + i * 38, 6, '#ff2a22'); });
  g.strokeStyle = '#5b606a'; g.lineWidth = 2; round(g, 18, 132, 60, 44, 8); g.stroke(); put(g, s.manual ? 'M' : 'S', 34, 155, 26, s.manual || hot(s) ? '#ff4a40' : '#8d939d', { w: 700 }); put(g, '+', 60, 145, 20, '#b9bec8'); put(g, '−', 60, 164, 20, '#b9bec8');
} };

export default {
  px: PX, fine: 1.4, low: 0.8,
  face(g, W, H, s) { (hot(s) ? performance_ : normal)(g, W, H, s); },
  screens: { main, warm: heat, warm2: heat, gear },
  extra({ THREE, group, hi, spin }) {
    const own = (m) => { m.userData.own = true; m.frustumCulled = false; return m; }, flat = (col, o = {}) => new THREE.MeshBasicMaterial({ color: col, ...o });
    const glow = (o = {}) => flat(0xffffff, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...o }), soft = document.createElement('canvas'); soft.width = soft.height = 64;
    { const g = soft.getContext('2d'); g.fillStyle = shade(g, 32, 32, 32, 'rgba(255,255,255,.9)', 'rgba(255,255,255,0)'); g.fillRect(0, 0, 64, 64); } const halo = new THREE.CanvasTexture(soft);
    // the button on the wheel: a ring with the two peaks, in light
    const sign = flat(0x9aa0a8), at = [0, -0.108, 0.0046], add = (geo, mat, z = 0) => { const m = own(new THREE.Mesh(geo, mat)); m.position.set(at[0], at[1], at[2] + z); spin.add(m); return m; }, shape = new THREE.Shape(PEAKS.map(([a, b]) => new THREE.Vector2(a * 0.0165, b * 0.0165)));
    add(new THREE.RingGeometry(0.0104, 0.0124, hi ? 48 : 24), sign); add(new THREE.ShapeGeometry(shape), sign); const bloom = glow({ map: halo, opacity: 0 }); add(new THREE.PlaneGeometry(0.066, 0.05), bloom, 0.0004);
    // the clear edge of each paddle
    const edge = flat(0x3a3d43), V = [[-0.013, 0], [-0.018, 0.1], [-0.0205, 0.34], [-0.0225, 0.55], [-0.0262, 0.85], [-0.0245, 0.955], [-0.02, 1], [0.008, 1], [0.019, 0.94], [0.0258, 0.81], [0.0272, 0.52], [0.0205, 0.2], [0.0165, 0.1]]; // (x, share of its height)
    for (const p of [...spin.children, ...(spin.parent?.children ?? [])]) { if (p === spin || !p.isGroup || Math.abs(Math.abs(p.position.x) - 0.112) > 1e-3) continue; const e = Math.sign(p.position.x), line = new THREE.CatmullRomCurve3(V.map(([x, t]) => { const u = clamp((x + 0.0265) / 0.0535); return new THREE.Vector3(e * x, -0.026 + 0.072 * t, 0.009 * u ** 3 + 0.006 * Math.max(0, t - 0.72) / 0.28 * (1 - u * 0.4) + 0.0012); })); p.add(own(new THREE.Mesh(new THREE.TubeGeometry(line, hi ? 48 : 20, 0.0011, hi ? 6 : 4), edge))); }
    // light in the shelf: it falls down its back from under the upper roll
    const fade = document.createElement('canvas'); fade.width = 128; fade.height = 64; { const g = fade.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 64); k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(0.18, 'rgba(255,255,255,.55)'); k.addColorStop(0.5, 'rgba(255,255,255,.16)'); k.addColorStop(1, 'rgba(255,255,255,.02)'); g.fillStyle = k; g.fillRect(0, 0, 128, 64); g.globalCompositeOperation = 'destination-in'; const e = g.createLinearGradient(0, 0, 128, 0); [[0, 0], [0.09, 1], [0.91, 1], [1, 0]].forEach(([at_, a]) => e.addColorStop(at_, `rgba(0,0,0,${a})`)); g.fillStyle = e; g.fillRect(0, 0, 128, 64); }
    const lamp = glow({ map: new THREE.CanvasTexture(fade), opacity: 0, side: THREE.DoubleSide }), n = 32, P = [], U = [], I = [], nose = (x) => { const t = clamp((Math.abs(x) / 0.818 - 0.5) / 0.5), e = t * t * (3 - 2 * t); return 0.67 - 0.06 * e ** 1.3; };
    for (let i = 0; i <= n; i++) { const x = -0.722 + 1.444 * i / n; P.push(x, 1.099, nose(x) + 0.0775, x, 1.012, nose(x) + 0.0685); U.push(i / n, 1, i / n, 0); if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const strip = new THREE.BufferGeometry(); strip.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); strip.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); strip.setIndex(I); group.add(own(new THREE.Mesh(strip, lamp)));
    const c = { off: new THREE.Color(0xa6abb3), red: new THREE.Color(0xff2a1e), edge: new THREE.Color(0x3a3d43), hotEdge: new THREE.Color(0xff2a1e), calm: new THREE.Color(0xd8dcff), glowRed: new THREE.Color(0xff1a10) }; let k = 0;
    return { tick(s, dt) {
      k += ((hot(s) ? 1 : 0) - k) * (1 - Math.exp(-dt * 7)); const beat = s.boost ? 0.82 + 0.18 * Math.sin(s.t * 11) : 1, dark = s.dark ?? 0;
      sign.color.copy(c.off).multiplyScalar(mix(0.75, 1, dark)).lerp(c.red, k); edge.color.copy(c.edge).lerp(c.hotEdge, k * beat); bloom.color.copy(c.glowRed); bloom.opacity = (0.22 + 0.16 * dark) * k * beat; lamp.color.copy(c.calm).lerp(c.glowRed, k); lamp.opacity = mix(0.02 + 0.16 * dark, (0.26 + 0.30 * dark) * beat, k);
    } };
  },
};
