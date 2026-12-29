// The pictures in the Solstice R: the driver's display, the narrow one in its top edge that is left when it folds flat, the upright centre screen
// and the two windows with warning lamps. js/dials/solstice.js says which hangs where, js/solstice.js folds the display.
import { arc, clock, css, reading, text } from './dials/kit.js';

const PI = Math.PI, TAU = PI * 2, D = PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const INK = '#f4f2ee', SOFT = '#b9bac0', DIM = '#74767e', ORANGE = '#ff6a26', RED = '#ff2f2c', GREEN = '#5fe04a', LINE = '#ffffff30';
export const FACE_H = 374, STRIP_H = 108, FACE_PX = [1000, FACE_H + STRIP_H], CENTRE_PX = [400, 604], LAMPS_PX = [216, 72];
/** The rev counter: its middle and radius in the picture, 30 degrees to a thousand, 6 at the top. */
export const RING = { x: 498, y: 176, r: 146 }, turn = (k) => (90 + 30 * clamp(k, 0, 9.2)) * D;

const still = new Map();
/** What never changes, drawn once, as fine as the picture it goes into. */
function backdrop(g, key, W, H, draw) {
  const f = Math.abs(g.getTransform().a) || 1, k = `${key}|${f}`; let c = still.get(k);
  if (!c) { if (still.size > 14) still.clear(); c = document.createElement('canvas'); c.width = Math.ceil(W * f); c.height = Math.ceil(H * f); const b = c.getContext('2d'); b.scale(f, f); draw(b); still.set(k, c); }
  g.drawImage(c, 0, 0, W, H);
}
const line = (g, pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const left = { align: 'left', w: 500 }, right = { align: 'right', w: 500 };
const thousand = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ' ');

// ---- the trip: what the left column counts
const trip = { from: null, t0: 0, used: 0, last: 0 };
function count(s) {
  if (trip.from === null || s.dist < trip.from) Object.assign(trip, { from: s.dist || 0, t0: s.t || 0, used: 0, last: s.t || 0 });
  const dt = clamp((s.t || 0) - trip.last, 0, 0.5); trip.last = s.t || 0; trip.used += dt * (0.4 + 5.5 * (s.load || 0) + (s.boost ? 4 : 0)) / 1000; // litres
  const m = Math.max(0, (s.dist || 0) - trip.from), secs = Math.max(1, (s.t || 0) - trip.t0), mph = s.unit === 'MPH', far = mph ? m / 1609.344 : m / 1000;
  return { far, mph, min: Math.floor(secs / 60), sec: Math.floor(secs % 60), mean: far / secs * 3600, thirst: m < 60 ? null : mph ? far / (trip.used / 3.785) : trip.used / (m / 1000) * 100, odo: (mph ? 7278 : 11713) + far };
}

/** The whole display. */
export function drawFace(g, W, H, s) {
  const { x, y, r } = RING, red = clamp((s.red || 8200) / 1000, 5, 9), mph = s.unit === 'MPH', revs = clamp((s.rpm || 0) / 1000, 0, 9.2), hot = revs >= red - 0.15;
  backdrop(g, `face|${red}|${mph}`, W, H, (b) => {
    const q = b.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#0d0f18'); q.addColorStop(1, '#090a10'); b.fillStyle = q; b.fillRect(0, 0, W, H);
    const c = b.createRadialGradient(x, y, 20, x, y, r); c.addColorStop(0, '#05060a'); c.addColorStop(0.72, '#0b0d14'); c.addColorStop(1, '#1a1d27'); b.fillStyle = c; b.beginPath(); b.arc(x, y, r, 0, TAU); b.fill();
    for (let i = 0; i < 90; i++) { const a = i * TAU / 90, n = 58 + (i % 3) * 4; line(b, [[x + Math.cos(a) * n, y + Math.sin(a) * n], [x + Math.cos(a) * 82, y + Math.sin(a) * 82]], 1, '#ffffff12'); }
    arc(b, x, y, r, 3, 96 * D, turn(red), '#d6d8de'); arc(b, x, y, r - 11, 1.5, 96 * D, turn(red), '#ffffff55'); arc(b, x, y, r - 5, 11, turn(red), turn(9), RED);
    for (let i = 1; i <= 9; i++) {
      const a = turn(i), C = Math.cos(a), S = Math.sin(a), bad = i > red - 0.05; line(b, [[x + C * (r - 17), y + S * (r - 17)], [x + C * (r + 6), y + S * (r + 6)]], 4, bad ? RED : INK);
      text(b, String(i), x + C * (r - 38), y + S * (r - 38) + 1, 27, bad ? RED : INK, { w: 600 });
      if (i < 9) { const h = turn(i + 0.5); line(b, [[x + Math.cos(h) * (r - 11), y + Math.sin(h) * (r - 11)], [x + Math.cos(h) * r, y + Math.sin(h) * r]], 1.5, bad ? RED : '#ffffff88'); }
    }
    text(b, 'RPM', 668, 222, 15, INK); text(b, 'x1000', 668, 236, 10, SOFT);
    // the lines that run out of the ring
    const fade = (x0, x1, yy, lift) => { const f = b.createLinearGradient(x0, 0, x1, 0); f.addColorStop(0, '#ff6a2600'); f.addColorStop(0.35, ORANGE); f.addColorStop(1, ORANGE); b.strokeStyle = f; b.lineWidth = 2.5; b.beginPath(); b.moveTo(x0, yy); b.lineTo(x1 + (x0 < x1 ? -26 : 26), yy); b.lineTo(x1, yy + lift); b.stroke(); };
    fade(88, 356, 86, 14); fade(40, 356, 272, -14); fade(924, 640, 86, 14); fade(940, 640, 272, -14);
    line(b, [[52, 146], [330, 146]], 1, LINE); line(b, [[46, 232], [330, 232]], 1, LINE);
    text(b, 'Trip', 74, 112, 20, INK, left); text(b, 'Vehicle information', 150, 38, 19, INK, left); text(b, 'Navigation', 98, 302, 19, SOFT, left); text(b, 'Odometer', 58, 251, 19, INK, left);
    text(b, 'SOLSTICE', 826, 56, 24, INK, { w: 800, lean: 0.25, align: 'right' }); text(b, 'R', 832, 56, 24, RED, { w: 800, lean: 0.25, align: 'left' });
    // oil and water: two arcs that face each other
    for (const [cx, k] of [[772, 1], [812, -1]]) { const A = (v) => (k > 0 ? 100 + 160 * v : 80 - 160 * v) * D; b.strokeStyle = '#ffffff70'; b.lineWidth = 2; b.beginPath(); b.arc(cx, 170, 66, A(0), A(1), k < 0); b.stroke(); for (const v of [0, 0.25, 0.5, 0.75, 1]) { const a = A(v); line(b, [[cx + Math.cos(a) * 54, 170 + Math.sin(a) * 54], [cx + Math.cos(a) * 66, 170 + Math.sin(a) * 66]], 2, v === 1 ? RED : INK); } }
    text(b, 'OIL', 692, 208, 13, SOFT); text(b, 'H2O', 892, 208, 13, SOFT);
    b.strokeStyle = INK; b.lineWidth = 2; b.strokeRect(694, 239, 11, 17); line(b, [[691, 257], [708, 257]], 2, INK); line(b, [[705, 246], [711, 249], [711, 255]], 1.5, INK);
    line(b, [[722, 257], [848, 257]], 1.5, '#ffffff66'); for (let i = 0; i <= 4; i++) line(b, [[722 + i * 31.5, 257], [722 + i * 31.5, 249]], 1.5, '#ffffff66');
  });
  // the gauges on the right
  const oil = reading.oilTemp(s), water = reading.water(s), fuel = reading.fuel(s);
  for (const [cx, k, v] of [[772, 1, (oil - 50) / 90], [812, -1, (water - 50) / 80]]) { const A = (u) => (k > 0 ? 100 + 160 * u : 80 - 160 * u) * D; g.strokeStyle = v > 0.86 ? RED : GREEN; g.lineWidth = 9; g.beginPath(); g.arc(cx, 170, 60, A(0.02), A(clamp(v, 0.04, 0.99)), k < 0); g.stroke(); }
  text(g, `${Math.round(oil)}°`, 752, 171, 22, INK, { w: 600 }); text(g, `${Math.round(water)}°`, 834, 171, 22, INK, { w: 600 });
  g.fillStyle = fuel < 0.14 ? ORANGE : GREEN; g.fillRect(722, 241, 126 * fuel, 9); g.fillStyle = INK; g.fillRect(720 + 126 * fuel, 238, 3, 17); text(g, `${Math.round((mph ? 255 : 410) * fuel)} ${mph ? 'mi' : 'km'}`, 938, 247, 19, INK, right);
  const mode = s.boost ? 'TRACK' : s.sport ? 'SPORT' : 'COMFORT', c = clock(); text(g, 'H', 722, 294, 17, INK, left); text(g, mode, 744, 294, 17, INK, left); text(g, 'P', 722, 315, 17, GREEN, left); text(g, s.boost ? 'NITRO' : mode === 'COMFORT' ? 'NORMAL' : mode, 744, 315, 17, s.boost ? ORANGE : GREEN, left); text(g, c.text, 934, 324, 20, INK, right);
  // the trip on the left
  const t = count(s); text(g, s.limiter && s.manual ? 'Shift up' : s.boost ? 'Nitro active' : 'No messages', 150, 62, 19, s.boost || s.limiter && s.manual ? ORANGE : INK, left);
  text(g, `${t.far.toFixed(1)} ${mph ? 'mi' : 'km'}`, 52, 172, 21, INK, left); text(g, `${t.min} min ${String(t.sec).padStart(2, '0')}`, 326, 172, 21, INK, right);
  text(g, t.thirst === null ? (mph ? '-- mpg' : '-- l/100') : `${clamp(t.thirst, 0, 99).toFixed(1)} ${mph ? 'mpg' : 'l/100'}`, 48, 208, 21, INK, left); text(g, `${Math.round(clamp(t.mean, 0, 999))} ${mph ? 'mph' : 'km/h'}`, 326, 208, 21, INK, right); text(g, `${thousand(t.odo)} ${mph ? 'mi' : 'km'}`, 326, 251, 20, INK, right);
  text(g, mph ? '81°F' : '27°C', 50, 330, 19, SOFT, left);
  // in the ring: speed and gear, and a glow under the pointer
  if (revs > 0.05) { arc(g, x, y, r - 5.5, 8, turn(0.15), turn(revs), hot ? '#ff3b2f66' : '#ff6a2633'); }
  text(g, String(Math.round(s.speed || 0)), x, y - 8, 78, hot && s.manual && Math.floor((s.t || 0) * 12) % 2 ? RED : INK, { w: 700 }); text(g, s.unit || 'KM/H', x, y + 38, 18, INK, { w: 600 });
  text(g, s.gear === '0' ? 'N' : s.gear, x + 62, y + 92, 54, ORANGE, { w: 700 }); text(g, s.manual ? 'M' : 'A', x + 92, y + 103, 25, ORANGE, { w: 700 });
}

/** The strip: gear, a straight rev scale, speed. */
export function drawStrip(g, W, H, s) {
  const red = clamp((s.red || 8200) / 1000, 5, 9), revs = clamp((s.rpm || 0) / 1000, 0, 9), X0 = 232, X1 = 742, X = (k) => X0 + (X1 - X0) * k / 9, hot = revs >= red - 0.15;
  backdrop(g, `strip|${red}`, W, H, (b) => {
    b.fillStyle = '#07080c'; b.fillRect(0, 0, W, H); line(b, [[X(0), 34], [X(red), 34]], 3, '#d6d8de'); line(b, [[X(red), 34], [X(9), 34]], 6, RED);
    for (let i = 0; i <= 18; i++) { const bad = i / 2 > red - 0.05; line(b, [[X(i / 2), 34], [X(i / 2), i % 2 ? 26 : 20]], i % 2 ? 2 : 3.5, bad ? RED : INK); if (i % 2 === 0) text(b, String(i / 2), X(i / 2), 76, 34, bad ? RED : INK, { w: 600 }); }
  });
  const q = g.createLinearGradient(X(0), 0, X(Math.max(0.4, revs)), 0); q.addColorStop(0, '#ff6a2600'); q.addColorStop(1, hot ? '#ff2f2cdd' : '#ff6a26cc'); g.fillStyle = q; g.fillRect(X(0), 38, X(revs) - X(0), 15);
  g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(X(revs) - 4, 12); g.lineTo(X(revs) + 4, 12); g.lineTo(X(revs) + 2, 58); g.lineTo(X(revs) - 2, 58); g.fill();
  text(g, s.gear === '0' ? 'N' : s.gear, 82, 57, 100, ORANGE, { w: 700 }); text(g, s.manual ? 'M' : 'A', 134, 80, 40, ORANGE, { w: 700 });
  if (s.boost) text(g, 'NITRO', 184, 32, 20, INK, { w: 800 }); else if (s.sport) text(g, 'SPORT', 184, 32, 20, SOFT, { w: 800 });
  text(g, String(Math.round(s.speed || 0)), 968, 45, 82, hot && Math.floor((s.t || 0) * 12) % 2 ? RED : INK, { w: 700, align: 'right' }); text(g, s.unit || 'KM/H', 966, 94, 19, INK, { w: 600, align: 'right' });
}

/** The driver's display: only the face that can be seen is drawn (fold: 0 up .. 1 flat). */
export function drawDials(g, W, H, s) {
  const f = s.fold ?? 0;
  if (f < 0.97) { g.save(); g.beginPath(); g.rect(0, 0, W, FACE_H); g.clip(); drawFace(g, W, FACE_H, s); g.restore(); }
  if (f > 0.03 || !drawDials.once) { drawDials.once = true; g.save(); g.translate(0, FACE_H); g.beginPath(); g.rect(0, 0, W, STRIP_H); g.clip(); drawStrip(g, W, STRIP_H, s); g.restore(); }
}

// ---- the centre screen: the way ahead by default, what the car is doing in the sport setting or on nitro; the climate below both
const bar = (g, x, y, w, h, k, col) => { g.fillStyle = '#ffffff1c'; g.fillRect(x, y, w, h); g.fillStyle = col; g.fillRect(x, y, w * clamp(k), h); };
export function drawCentre(g, W, H, s) {
  const live = s.sport || s.boost, mph = s.unit === 'MPH';
  backdrop(g, `centre|${live}|${mph}`, W, H, (b) => {
    b.fillStyle = '#0b0c11'; b.fillRect(0, 0, W, H); const f = b.createLinearGradient(0, 0, W, 0); f.addColorStop(0, '#ff6a2600'); f.addColorStop(0.5, ORANGE); f.addColorStop(1, '#ff6a2600'); b.fillStyle = f; b.fillRect(20, 74, W - 40, 2.5); b.fillRect(20, 520, W - 40, 2);
    text(b, live ? 'Vehicle dynamics' : 'Navigation', W / 2, 52, 25, INK, { w: 500 });
    text(b, mph ? '68°' : '20°', 62, 562, 44, INK, { w: 500 }); text(b, mph ? '68°' : '20°', W - 62, 562, 44, INK, { w: 500 });
    b.strokeStyle = SOFT; b.lineWidth = 2.5; for (const u of [148, 252]) for (let i = 0; i < 3; i++) { b.beginPath(); b.moveTo(u - 9 + i * 9, 574); b.quadraticCurveTo(u - 15 + i * 9, 562, u - 9 + i * 9, 550); b.stroke(); }
    b.save(); b.translate(W / 2, 562); for (let i = 0; i < 3; i++) { b.rotate(TAU / 3); b.beginPath(); b.ellipse(0, -9, 5, 9, 0.5, 0, TAU); b.stroke(); } b.restore();
    if (live) {
      const x = 200, y = 214; for (const r of [36, 72, 108]) arc(b, x, y, r, r === 108 ? 2.5 : 1.2, 0, TAU, r === 108 ? '#d6d8de' : '#ffffff44'); line(b, [[x - 118, y], [x + 118, y]], 1, '#ffffff44'); line(b, [[x, y - 118], [x, y + 118]], 1, '#ffffff44');
      text(b, '1.5 g', x + 140, y - 96, 16, DIM); ['Throttle', 'Brake', 'Revs'].forEach((k, i) => text(b, k, 34, 368 + i * 46, 19, SOFT, left));
    }
  });
  const c = clock(); text(g, c.text, W - 26, 24, 20, INK, right); text(g, mph ? '81°F' : '27°C', 26, 24, 20, SOFT, left);
  if (live) {
    const x = 200, y = 214, px = x + clamp((s.gx || 0) / 1.5, -1, 1) * 108, py = y + clamp((s.gz || 0) / 1.5, -1, 1) * 108; line(g, [[x, y], [px, py]], 4, '#ff6a2699'); g.fillStyle = ORANGE; g.beginPath(); g.arc(px, py, 11, 0, TAU); g.fill();
    [[s.load || 0, ORANGE], [s.brake ? clamp(+s.brake || 1) : 0, RED], [clamp((s.rpm || 0) / 9000), INK]].forEach(([k, col], i) => bar(g, 132, 361 + i * 46, 234, 13, k, col));
    text(g, s.boost ? 'H  TRACK    P  NITRO' : 'H  SPORT    P  SPORT', W / 2, 498, 18, s.boost ? ORANGE : GREEN, { w: 600 }); return;
  }
  // a made-up town that slides past as you drive: no real map, but the way you have come is counted right
  g.save(); g.beginPath(); g.rect(14, 82, W - 28, 430); g.clip(); g.fillStyle = '#142024'; g.fillRect(14, 82, W - 28, 430);
  const go = ((s.dist || 0) * 0.55), X = (z) => 200 + Math.sin(z * 0.0042) * 46 + Math.sin(z * 0.0111 + 1) * 16, at = 420, base = X(go);
  g.fillStyle = '#17414a'; g.beginPath(); g.moveTo(400, 82); for (let y = 82; y <= 512; y += 14) g.lineTo(326 + X(go + at - y) - base + Math.sin((go - y) * 0.021) * 7, y); g.lineTo(400, 512); g.fill();
  for (let i = Math.floor((go - 100) / 62); i * 62 < go + 350; i++) { const y = at - (i * 62 - go), h = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1, m = X(i * 62) - base + 200; g.fillStyle = '#22312f'; g.fillRect(m - 170 + h * 30, y - 48, 88, 34); g.fillStyle = h > 0.7 ? '#1d4a33' : '#253431'; g.fillRect(m - 66, y - 48, 46, 34); g.fillRect(m + 24, y - 48, 56 + h * 20, 34); line(g, [[m - 220, y + 14 * (h - 0.5)], [m + 104, y]], h > 0.62 ? 7 : 4, '#5a6a6c'); }
  const road = []; for (let y = 520; y >= 76; y -= 8) road.push([X(go + at - y) - base + 200, y]); line(g, road, 17, '#7d8c8e'); line(g, road, 12, '#aab6b6'); line(g, road.filter(([, y]) => y <= at), 8, ORANGE);
  g.fillStyle = '#ffffff'; g.strokeStyle = '#0b0c11'; g.lineWidth = 3; g.beginPath(); g.moveTo(200, at - 20); g.lineTo(215, at + 15); g.lineTo(200, at + 7); g.lineTo(185, at + 15); g.closePath(); g.stroke(); g.fill();
  const next = 900 - ((s.dist || 0) % 900), far = mph ? (next > 160 ? `${(next / 1609.344).toFixed(1)} mi` : `${Math.round(next * 3.281 / 50) * 50} ft`) : `${Math.max(10, Math.round(next / 10) * 10)} m`; g.fillStyle = '#0b0c11e0'; g.fillRect(14, 82, W - 28, 62); line(g, [[52, 130], [52, 96]], 5, INK); line(g, [[42, 106], [52, 95], [62, 106]], 5, INK); text(g, far, 84, 113, 30, INK, left); text(g, `${Math.round(s.speed || 0)} ${mph ? 'mph' : 'km/h'}`, W - 34, 113, 24, SOFT, right);
  g.restore();
}

/** The dark windows either side of the wheel's hub. side: -1 left, 1 right. */
export function drawLamps(g, W, H, s, side) {
  g.fillStyle = '#08080a'; g.fillRect(0, 0, W, H); const on = (v, col) => (v ? col : '#1b1b1f');
  const beam = (x, y, col) => { g.strokeStyle = col; g.lineWidth = 3.5; g.beginPath(); g.arc(x, y, 11, -PI / 2, PI / 2); g.closePath(); g.stroke(); for (const d of [-8, 0, 8]) line(g, [[x - 6, y + d], [x - 22, y + d + 5]], 3, col); };
  if (side > 0) {
    const a = on(s.brake, RED); arc(g, 106, 26, 13, 3.5, 0, TAU, a); arc(g, 106, 26, 20, 3.5, 2.4, 3.9, a); arc(g, 106, 26, 20, 3.5, -0.75, 0.75, a); text(g, '!', 106, 27, 20, a, { w: 800 });
    beam(170, 26, on((s.dark || 0) > 0.3, GREEN)); text(g, 'N2O', 44, 25, 25, on(s.boost, ORANGE), { w: 800 });
  } else {
    const b = on(s.limiter, RED); line(g, [[62, 44], [80, 10], [98, 44], [62, 44]], 3.5, b); text(g, '!', 80, 33, 20, b, { w: 800 }); // revs on the limiter
    text(g, 'SPORT', 160, 25, 24, on(s.sport, ORANGE), { w: 800 });
  }
}
export const lampsKey = (s) => `${!!s.brake}|${(s.dark || 0) > 0.3}|${!!s.boost}|${!!s.limiter}|${!!s.sport}`;
/** gauges.js still asks for this: the same picture for a cabin without a model. */
export const SOLSTICE_DIALS = { dusk: (g, W, H, c, s) => { g.save(); g.scale(W / 1000, H / FACE_H); drawFace(g, 1000, FACE_H, s); g.restore(); } };
