// The Marlin's instruments, after those of a Japanese all-wheel-drive coupe of about 2000: a brushed metal plate with water temperature, a rev counter up to ten with the oil
// pressure in a window at its foot, the speedometer with its counter, and fuel (here: nitro). The multi function display on top of the dash turns its own pages: bars, two round
// gauges, a graph, the G meter; when the nitro is used it shows boost and oil. Where all this hangs: GAME in art/cars/marlin/dash.py.
import { text, arc, circle, speedScale, reading, clock } from './kit.js';

const PI = Math.PI, TAU = PI * 2, rad = PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const W = 1300, H = 480, PX = W / 0.364;                                             // picture points per metre: the same numbers as DIALS in dash.py
const at = (x, y, r) => ({ x: W / 2 + x * PX, y: H / 2 - y * PX, r: r * PX });
const REV = at(-0.0625, 0.0048, 0.0512), SPEED = at(0.0625, 0.0048, 0.0512), WATER = at(-0.15, -0.0325, 0.0284), FUEL = at(0.15, -0.0325, 0.0284);
const RED = '#ff4326', INK = '#eceeee', FACE = '#17171a', LEAN = 0.2;

/** A curve through [value, degrees] pairs: these scales are squeezed at the low end. */
const scale = (pts) => (v) => { let i = 1; while (i < pts.length - 1 && v > pts[i][0]) i++; const [a, p] = pts[i - 1], [b, q] = pts[i]; return mix(p, q, clamp((v - a) / (b - a), i === 1 ? 0 : -1, 1)) * rad; };
const revs = scale([[0, 146], [3, 185.5], [10, 395]]);                                // in thousands
const speeds = scale([[0, 146], [2 / 15, 170], [1, 395]]);                            // share of the scale
const kmh = (s) => speedScale(s, 17, [10, 20, 30, 40, 50]);
const temp = scale([[60, 38], [90, 0], [120, -38]]), fuel = scale([[0, 146], [1, 216]]), oil = scale([[0, 124], [8, 56]]);
const OIL = { x: REV.x + 6, y: REV.y + 52 };                                          // the oil needle turns here, hidden under the rev counter
const HUBW = { x: WATER.x - 25, y: WATER.y }, HUBF = { x: FUEL.x + 28, y: FUEL.y };
const bars = (s) => mix(1.4, 7.2, reading.oilPressure(s) * 1.15);                     // x 100 kPa

// ---- one state for all pictures: when the car was switched on, what the engine did in the last seconds, which page is up
const M = { t0: 0, seen: -9, page: 0, since: 0, hold: 0, log: [], peakB: 0, peakT: 0, exh: 380, air: 24, boost: -0.5, gx: 0, gz: 0, far: 0 };
const PAGES = 4, STAY = 13;
function follow(s) {
  const far = s.dist || 0;
  if (M.seen < 0 || s.t < M.seen || far < M.far - 1) Object.assign(M, { t0: s.t, page: 0, since: s.t, hold: 0, log: [], peakB: 0, peakT: 0, exh: reading.exhaust(s), air: 24, seen: s.t });
  else if (s.t - M.seen > 1) { const gap = s.t - M.seen; M.since += gap; M.hold += gap; for (const q of M.log) q.t += gap; M.seen = s.t; } // the game stood still: go on where it stopped
  M.far = far;
  const dt = s.t - M.seen; if (dt <= 0) return; M.seen = s.t;
  const push = s.load ? reading.turbo(s) : 0, want = s.load > 0.03 ? mix(-0.25, 1.2, push) : -0.62, k = (n) => 1 - Math.exp(-dt / n);   // x 100 kPa over the air outside
  M.boost += (want - M.boost) * k(0.12); M.exh += (reading.exhaust(s) - M.exh) * k(2.5); M.air += (24 + 26 * push - M.air) * k(4); M.gx += (s.gx - M.gx) * k(0.1); M.gz += (s.gz - M.gz) * k(0.1);
  M.peakB = Math.max(M.peakB, M.boost); M.peakT = Math.max(M.peakT, reading.oilTemp(s));
  if (!M.log.length || s.t - M.log.at(-1).t > 0.2) { M.log.push({ t: s.t, b: M.boost, l: s.load || 0, r: s.rpm / s.red, gx: M.gx, gz: M.gz }); while (M.log[0].t < s.t - 24) M.log.shift(); }
  if (s.boost) { if (M.page !== 1) { M.page = 1; M.since = s.t; } M.hold = s.t + 3; } else if (s.t > M.hold && s.t - M.since > STAY) { M.page = (M.page + 1) % PAGES; M.since = s.t; }
}

// ---- small drawings
const word = (g, t, x, y, px, col = INK, o = {}) => text(g, t, x, y, px, col, { w: 600, lean: LEAN, ...o });
function lines(g, col, w, ...paths) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); for (const p of paths) p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.lineCap = 'butt'; }
const ICONS = { // in a square from -1 to 1
  water: (g, c, w) => { lines(g, c, w, [[0, -1], [0, 0.35]], [[0, -0.9], [0.4, -0.9]], [[0, -0.45], [0.4, -0.45]], [[-1, 0.55], [-0.6, 0.35], [-0.25, 0.55], [0.1, 0.35], [0.5, 0.55], [1, 0.35]], [[-1, 0.95], [-0.6, 0.75], [-0.25, 0.95], [0.1, 0.75], [0.5, 0.95], [1, 0.75]]); circle(g, 0, 0.2, 0.24, c); },
  can: (g, c, w) => lines(g, c, w, [[-1, -0.25], [-0.75, 0.1], [-0.45, 0.6], [0.35, 0.6], [1, -0.2], [0.6, -0.1], [0.3, -0.2], [-0.45, -0.2], [-0.6, 0.05], [-1, -0.25]], [[-0.1, -0.2], [-0.1, -0.5]], [[-0.35, -0.5], [0.15, -0.5]], [[1, 0.15], [1, 0.4]]),
  pump: (g, c, w) => { lines(g, c, w, [[-0.75, 0.9], [-0.75, -0.9], [0.25, -0.9], [0.25, 0.9], [-0.75, 0.9]], [[0.25, 0.1], [0.55, 0.1], [0.55, 0.7], [0.85, 0.7], [0.85, -0.4], [0.5, -0.75]]); g.fillStyle = c; g.fillRect(-0.55, -0.7, 0.6, 0.5); },
  engine: (g, c, w) => lines(g, c, w, [[-0.65, -0.35], [-0.3, -0.35], [-0.15, -0.6], [0.3, -0.6], [0.45, -0.35], [0.7, -0.1], [0.95, -0.1], [0.95, 0.6], [0.7, 0.6], [0.5, 0.75], [-0.3, 0.75], [-0.65, 0.4], [-0.65, -0.35]], [[-0.95, -0.25], [-0.95, 0.4]], [[-0.95, 0.05], [-0.65, 0.05]], [[-0.2, -0.9], [0.4, -0.9]], [[0.1, -0.9], [0.1, -0.6]]),
  battery: (g, c, w) => lines(g, c, w, [[-0.95, -0.4], [0.95, -0.4], [0.95, 0.7], [-0.95, 0.7], [-0.95, -0.4]], [[-0.65, -0.4], [-0.65, -0.7], [-0.3, -0.7], [-0.3, -0.4]], [[0.65, -0.4], [0.65, -0.7], [0.3, -0.7], [0.3, -0.4]], [[-0.65, 0.12], [-0.25, 0.12]], [[0.25, 0.12], [0.65, 0.12]], [[0.45, -0.08], [0.45, 0.32]]),
  brake: (g, c, w) => { arc(g, 0, 0, 0.62, w, 0, TAU, c); arc(g, 0, 0, 0.95, w, 2.5, 3.8, c); arc(g, 0, 0, 0.95, w, -0.65, 0.65, c); lines(g, c, w * 1.2, [[0, -0.35], [0, 0.08]], [[0, 0.33], [0, 0.34]]); },
  belt: (g, c, w) => { circle(g, 0.05, -0.65, 0.26, c); lines(g, c, w * 1.4, [[-0.35, 0.9], [-0.35, 0], [0, -0.25], [0.4, 0], [0.4, 0.9]], [[-0.5, 0.75], [0.6, -0.25]]); },
  beam: (g, c, w) => { lines(g, c, w, [[0, -0.6], [0, 0.6]], [[-0.95, -0.45], [-0.25, -0.45]], [[-0.95, 0], [-0.25, 0]], [[-0.95, 0.45], [-0.25, 0.45]]); arc(g, 0, 0, 0.6, w, -PI / 2, PI / 2, c); },
  turbo: (g, c, w) => { arc(g, 0, 0.05, 0.62, w, -0.4, 4.4, c); arc(g, 0, 0.05, 0.22, w, 0, TAU, c); lines(g, c, w, [[0, -0.57], [0.95, -0.57], [0.95, -0.15], [0.57, -0.15]]); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; lines(g, c, w * 0.8, [[Math.cos(a) * 0.24, 0.05 + Math.sin(a) * 0.24], [Math.cos(a + 0.5) * 0.46, 0.05 + Math.sin(a + 0.5) * 0.46]]); } },
  flap: (g, c, w) => lines(g, c, w, [[-0.7, -0.8], [-0.45, -0.4], [-0.45, 0.4], [-0.7, 0.8]], [[0.7, -0.8], [0.45, -0.4], [0.45, 0.4], [0.7, 0.8]], [[-0.28, -0.35], [0.28, 0.35]]),
  squirt: (g, c, w) => lines(g, c, w * 1.2, [[0.9, -0.8], [0.35, -0.3], [0.1, -0.35], [-0.35, 0.15], [-0.2, 0.35], [0.3, -0.1], [0.35, -0.3]], [[-0.35, 0.3], [-0.55, 0.5]], [[-0.7, 0.35], [-0.95, 0.5]], [[-0.5, 0.65], [-0.65, 0.9]]),
  oiltemp: (g, c, w) => { lines(g, c, w, [[0, -1], [0, 0.1]], [[0, -0.9], [0.4, -0.9]], [[0, -0.5], [0.4, -0.5]], [[-1, 0.1], [-0.7, 0.8], [0.45, 0.8], [1, 0.05]]); circle(g, 0, 0.2, 0.24, c); },
  pipe: (g, c, w) => { lines(g, c, w, [[-0.9, 0.35], [-0.4, 0.35], [-0.4, 0.8], [0.4, 0.8], [0.4, 0.35], [0.9, 0.35]], [[-0.4, 0.35], [-0.4, 0.05], [0.4, 0.05], [0.4, 0.35]]); for (const x of [-0.35, 0, 0.35]) lines(g, c, w * 0.8, [[x, -0.2], [x + 0.12, -0.45], [x - 0.05, -0.65], [x + 0.08, -0.95]]); },
  air: (g, c, w) => { arc(g, 0, 0.2, 0.68, w, 0, TAU, c); lines(g, c, w, [[0, -1], [0, 0.35]], [[0, -0.8], [0.35, -0.8]]); circle(g, 0, 0.35, 0.2, c); },
};
const icon = (g, name, x, y, r, col, w = 0.17) => { g.save(); g.translate(x, y); g.scale(r, r); ICONS[name](g, col, w); g.restore(); };

const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g' };
/** Figures of liquid crystal, right aligned at x. */
function crystal(g, t, x, y, h, col) {
  const w = h * 0.52, k = h * 0.115, c = String(t).split('').reverse(); g.save(); g.translate(x, y); g.transform(1, 0, -0.1, 1, 0, 0); g.fillStyle = col; let p = 0;
  for (const d of c) {
    if (d === '.' || d === ':') { p -= h * 0.2; if (d === '.') g.fillRect(p + k * 0.3, h - k, k, k); else { g.fillRect(p + k * 0.3, h * 0.27, k, k); g.fillRect(p + k * 0.3, h * 0.65, k, k); } continue; }
    p -= w; const b = SEG[d] ?? '', q = { a: [k * 0.6, 0, w - k * 1.2, k], g: [k * 0.6, h / 2 - k / 2, w - k * 1.2, k], d: [k * 0.6, h - k, w - k * 1.2, k], f: [0, k * 0.6, k, h / 2 - k * 0.8], b: [w - k, k * 0.6, k, h / 2 - k * 0.8], e: [0, h / 2 + k * 0.2, k, h / 2 - k * 0.8], c: [w - k, h / 2 + k * 0.2, k, h / 2 - k * 0.8] };
    for (const n of b) g.fillRect(p + q[n][0], q[n][1], q[n][2], q[n][3]); p -= h * 0.17;
  }
  g.restore();
}

// ---- the plate: metal brushed upright, darker towards its ends
let metal = null;
function plate() {
  if (metal) return metal; metal = document.createElement('canvas'); metal.width = W; metal.height = H; const g = metal.getContext('2d'), f = g.createLinearGradient(0, 0, W, 0); let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (const [t, c] of [[0, '#55534f'], [0.1, '#8d8b86'], [0.24, '#7a7874'], [0.5, '#a19f99'], [0.76, '#7a7874'], [0.9, '#8d8b86'], [1, '#55534f']]) f.addColorStop(t, c); g.fillStyle = f; g.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 1) for (let k = 0; k < 3; k++) { const y = rnd() * H, l = 60 + rnd() * 260; g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${0.05 + rnd() * 0.11})` : `rgba(255,255,255,${0.04 + rnd() * 0.1})`; g.fillRect(x, y - l / 2, 1, l); }
  const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(0,0,0,.38)'); v.addColorStop(0.25, 'rgba(0,0,0,.05)'); v.addColorStop(0.7, 'rgba(255,255,255,.05)'); v.addColorStop(1, 'rgba(0,0,0,.30)'); g.fillStyle = v; g.fillRect(0, 0, W, H); return metal;
}
const path = (g, pts, r = 14) => { g.beginPath(); const n = pts.length; pts.forEach((p, i) => { const q = pts[(i + 1) % n], o = pts[(i + n - 1) % n]; if (!i) g.moveTo((o[0] + p[0]) / 2, (o[1] + p[1]) / 2); g.arcTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, p[2] ?? r); g.lineTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }); g.closePath(); };
const mirror = (p) => p.map(([x, y, r]) => [W - x, y, r]);
const check = (s) => s.t - M.t0 < 2.2;                                                // all lamps light for a moment when you get in
const odo = (s) => Math.floor(61234 + (s.dist || 0) / (s.unit === 'MPH' ? 1609.3 : 1000));

function lampfields(g, s) {
  const on = check(s), off = '#2b2b2e', a = (c, v = on) => (v ? c : off), amber = '#ffb02e', red = '#ff3a34', still = s.speed < 0.5;
  word(g, '4WS', 182, 174, 19, a(amber), { lean: 0.1 }); icon(g, 'engine', 66, 219, 14, a(amber)); icon(g, 'belt', 104, 217, 13, a(red)); icon(g, 'can', 142, 219, 14, a(red)); icon(g, 'beam', 182, 217, 13, s.dark > 0.45 ? '#4f8dff' : a('#4f8dff'));
  word(g, '4WD', 612, 43, 18, a(amber), { lean: 0.1 }); word(g, 'A-LSD', 692, 43, 16, a(amber), { lean: 0.1 }); icon(g, 'brake', W - 180, 217, 14, a(red, on || still)); icon(g, 'battery', W - 136, 217, 14, a(red));
}

function dialface(g, D, s) {
  const f = g.createRadialGradient(D.x, D.y - D.r * 0.3, D.r * 0.1, D.x, D.y, D.r * 1.05); f.addColorStop(0, '#232326'); f.addColorStop(0.75, FACE); f.addColorStop(1, '#0c0c0e'); circle(g, D.x, D.y, D.r + 4, '#060607'); circle(g, D.x, D.y, D.r, f);
}
const tick = (g, D, a, from, to, w, col) => { const c = Math.cos(a), n = Math.sin(a); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(D.x + c * D.r * from, D.y + n * D.r * from); g.lineTo(D.x + c * D.r * to, D.y + n * D.r * to); g.stroke(); };
const fig = (g, D, a, r, t, px, col) => word(g, t, D.x + Math.cos(a) * D.r * r, D.y + Math.sin(a) * D.r * r + px * 0.05, px, col);
const screws = (g, D, list) => { for (const [x, y] of list) { circle(g, D.x + x * D.r, D.y + y * D.r, 6, '#08080a'); circle(g, D.x + x * D.r, D.y + y * D.r, 4, '#4a4a4d'); circle(g, D.x + x * D.r, D.y + y * D.r, 1.6, '#0c0c0e'); } };

function face(g, w, h, s) {
  const night = s.dark; g.fillStyle = '#09090a'; g.fillRect(0, 0, W, H);
  // the metal, cut out for the lamp fields left, right and in the middle of the top; its foot dips for the column
  const L = [[14, 478, 4], [14, 292, 10], [20, 246, 8], [196, 242, 22], [244, 80, 6], [360, 30, 30], [520, 14, 6], [548, 62, 16], [W - 548, 62, 16]], R = mirror(L.slice(0, 7)).reverse(), foot = [[W - 14, 478, 4], [W - 300, 446, 10], [W - 505, 404, 40], [W - 795, 404, 40], [300, 446, 10]];
  g.save(); path(g, [...L, ...R.slice(0, -1), ...foot]); g.fillStyle = '#000'; g.save(); g.shadowColor = '#000'; g.shadowBlur = 8; g.fill(); g.restore(); g.clip(); g.drawImage(plate(), 0, 0); g.fillStyle = `rgba(6,6,8,${0.66 * night})`; g.fillRect(0, 0, W, H); g.restore();
  for (const D of [REV, SPEED, WATER, FUEL]) dialface(g, D, s); lampfields(g, s);
  // rev counter
  const red = Math.round(s.red / 250) / 4;
  for (let i = 0; i <= 40; i++) { const v = i / 4, major = i % 4 === 0; if (v < 3 && i % 2) continue; tick(g, REV, revs(v), major ? 0.85 : 0.90, 0.965, major ? 6.5 : 3, v >= red - 0.01 ? '#e0342a' : INK); }
  for (let i = 0; i <= 10; i++) fig(g, REV, revs(i) + (i === 0 ? -0.10 : i < 3 ? -0.05 : i === 10 ? 0.02 : 0), i < 3 ? 0.72 : i === 10 ? 0.66 : 0.69, String(i), i < 3 ? 21 : 36, i >= red ? '#ffb3a8' : INK);
  word(g, 'x1000r/min', REV.x + 4, REV.y - 57, 21); screws(g, REV, [[-0.28, 0], [0.31, 0], [-0.41, 0.33]]);
  // the window of the oil pressure gauge at its foot
  g.save(); g.beginPath(); g.arc(REV.x, REV.y, REV.r * 0.955, 0.17 * PI, 0.83 * PI); g.lineTo(REV.x - 98, REV.y + 104); g.quadraticCurveTo(REV.x - 84, REV.y + 97, REV.x - 70, REV.y + 97); g.lineTo(REV.x + 78, REV.y + 97); g.quadraticCurveTo(REV.x + 92, REV.y + 97, REV.x + 104, REV.y + 106); g.closePath(); g.clip(); g.fillStyle = '#0e0e10'; g.fillRect(REV.x - 130, REV.y + 97, 260, 90); g.strokeStyle = '#2f2f33'; g.lineWidth = 3; g.stroke();
  for (let i = 0; i <= 16; i++) { const a = oil(i / 2), c = Math.cos(a), n = Math.sin(a), major = i % 8 === 0 || i === 0; g.strokeStyle = INK; g.lineWidth = major ? 5 : 2; g.beginPath(); g.moveTo(OIL.x + c * (major ? 97 : 103), OIL.y + n * (major ? 97 : 103)); g.lineTo(OIL.x + c * 113, OIL.y + n * 113); g.stroke(); }
  for (const [v, r, d] of [[0, 84, 0.13], [4, 82, 0], [8, 88, -0.16]]) word(g, String(v), OIL.x + Math.cos(oil(v) + d) * r, OIL.y + Math.sin(oil(v) + d) * r, 21); g.restore(); icon(g, 'can', REV.x + 8, REV.y + 113, 12, INK); word(g, 'x100kPa', REV.x + 50, REV.y + 108, 11);
  // speedometer
  const { step, n, top } = kmh(s), half = n > 11 ? 2 : step / 5; for (let i = 0; i <= n * half; i++) { const v = i / half / n, major = i % half === 0; if (!major && v < 2 / 15 && half > 2) continue; tick(g, SPEED, speeds(v), major ? 0.86 : 0.90, 0.965, major ? 6 : 3, INK); }
  for (let i = 0; i <= n; i++) { const v = i / n, t = String(i * step); fig(g, SPEED, speeds(v) + (i === 0 ? -0.07 : 0), (n > 14 ? 0.735 : n > 11 ? 0.71 : 0.68) - 0.014 * (t.length - 2), t, n > 14 ? 19.5 : n > 11 ? 23 : 30, INK); }
  word(g, s.unit === 'MPH' ? 'mph' : 'km/h', SPEED.x - 1, SPEED.y - 57, 22); screws(g, SPEED, [[-0.32, 0], [0.28, 0], [-0.44, 0.33]]);
  g.beginPath(); g.moveTo(SPEED.x - 104, SPEED.y + 128); g.lineTo(SPEED.x - 88, SPEED.y + 104); g.lineTo(SPEED.x + 88, SPEED.y + 104); g.lineTo(SPEED.x + 104, SPEED.y + 128); g.lineTo(SPEED.x + 86, SPEED.y + 151); g.quadraticCurveTo(SPEED.x, SPEED.y + 166, SPEED.x - 86, SPEED.y + 151); g.closePath(); g.fillStyle = '#0d0d0f'; g.fill(); g.strokeStyle = '#38383c'; g.lineWidth = 3; g.stroke();
  g.fillStyle = night > 0.4 ? '#c9874a' : '#8f9080'; g.fillRect(SPEED.x - 84, SPEED.y + 111, 168, 34); word(g, 'ODO', SPEED.x - 62, SPEED.y + 134, 14, '#22231f', { w: 700 }); crystal(g, odo(s), SPEED.x + 80, SPEED.y + 115, 25, '#1c1d1a');
  // water temperature and fuel
  const small = (D, hub, f, list, word_) => { for (const [v, m] of list) { const a = f(v), q = { x: hub.x, y: hub.y, r: 1 }, c = Math.cos(a), n_ = Math.sin(a); let e = 0; while (Math.hypot(q.x + c * e - D.x, q.y + n_ * e - D.y) < D.r * 0.93) e++; tick(g, q, a, e - (m ? 24 : 15), e, m ? 5 : 3, INK); } word_(); };
  small(WATER, HUBW, temp, [[60, 1], [115, 0], [120, 1]], () => { word(g, 'H', WATER.x + 29, WATER.y - 74, 27); word(g, 'C', WATER.x + 32, WATER.y + 70, 27); icon(g, 'water', WATER.x + 30, WATER.y - 37, 13, INK, 0.2); });
  small(FUEL, HUBF, fuel, [[0, 1], [0.13, 0], [0.5, 1], [0.8, 0], [1, 1]], () => { word(g, 'F', FUEL.x - 31, FUEL.y - 71, 27); word(g, 'E', FUEL.x - 29, FUEL.y + 74, 27); icon(g, 'pump', FUEL.x - 32, FUEL.y - 34, 13, INK, 0.2); });
  screws(g, WATER, [[-0.46, -0.46], [0.22, 0.44]]); screws(g, FUEL, [[0.5, -0.46]]);
}

// ---- the multi function display
const MW = 632, MH = 360, CREAM = '#d9cdbd', LIVE = '#2fc044';
const ROWS = [
  ['BOOST', 'turbo', (s) => [clamp((M.boost + 1) / 2.4), Math.round(M.boost * 750), 'mmHg']], ['THROTTLE', 'flap', (s) => [s.load || 0, Math.round((s.load || 0) * 100), '%']],
  ['INJECTOR', 'squirt', (s) => { const v = clamp(0.016 + (s.load || 0) * (s.rpm / s.red) * 0.9); return [v, (v * 100).toFixed(1), '%']; }], ['OIL-TEMP', 'oiltemp', (s) => { const v = reading.oilTemp(s); return [clamp((v - 50) / 100), Math.round(v), '°C']; }],
  ['W-TEMP', 'water', (s) => { const v = reading.water(s); return [clamp((v - 50) / 70), Math.round(v), '°C']; }], ['EXH-TEMP', 'pipe', () => [clamp(M.exh / 1000), Math.round(M.exh), '°C']], ['INT-TEMP', 'air', () => [clamp(M.air / 80), Math.round(M.air), '°C']]];
const pages = [
  (g, s) => { // seven bars
    g.fillStyle = '#0c0a0a'; g.fillRect(0, 0, MW, MH); const x0 = 14, x1 = MW - 12, y0 = 32, h = 45, b = x0 + 196, v = x1 - 158;
    ROWS.forEach(([name, pic, f], i) => {
      const y = y0 + i * h, [k, val, unit] = f(s); g.fillStyle = LIVE; g.fillRect(b, y + 3, Math.max(3, (v - b - 3) * k), h - 8); g.strokeStyle = CREAM; g.lineWidth = 2.4; g.strokeRect(x0, y, x1 - x0, h - 3); lines(g, CREAM, 2, [[x0 + 146, y], [x0 + 146, y + h - 3]], [[b - 2, y], [b - 2, y + h - 3]], [[v, y], [v, y + h - 3]]);
      word(g, name, x0 + 9, y + h / 2 - 1, 23, '#efe8df', { align: 'left' }); icon(g, pic, x0 + 170, y + h / 2 - 1, 15, '#efe8df', 0.16); const small = unit === 'mmHg' ? 17 : 21; word(g, unit, x1 - 8, y + h / 2 + 3, small, '#efe8df', { align: 'right' }); word(g, String(val), x1 - (unit === 'mmHg' ? 70 : unit === '%' ? 32 : 36), y + h / 2 - 1, 30, '#ffffff', { align: 'right' });
    });
  },
  (g, s) => { // boost and oil temperature as round gauges
    const f = g.createRadialGradient(MW / 2, MH * 0.62, 20, MW / 2, MH * 0.55, 370); f.addColorStop(0, '#b3261a'); f.addColorStop(0.45, '#7a1f16'); f.addColorStop(1, '#2b1410'); g.fillStyle = f; g.fillRect(0, 0, MW, MH);
    const T = reading.oilTemp(s), dial = (x, y, r, list, a0, sweep, k, pk, unit, pic, warn) => {
      arc(g, x, y, r - 13, 26, a0, a0 + sweep + 0.32, 'rgba(236,190,186,.34)'); if (warn) arc(g, x, y, r - 13, 24, a0 + sweep * warn, a0 + sweep, '#e23a26'); arc(g, x, y, r, 2.5, a0, a0 + sweep + 0.32, '#f0d9d4'); const n = (list.length - 1) * (list.length > 8 ? 2 : 5), big = list.length > 8 ? 2 : 5;
      for (let i = 0; i <= n; i++) { const a = a0 + sweep * i / n, m = i % big === 0, q = { x, y, r }; tick(g, q, a, m ? 0.80 : 0.87, 0.985, m ? 7 : 2.5, '#fff6ef'); }
      list.forEach((t, i) => { const a = a0 + sweep * i / (list.length - 1); word(g, t, x + Math.cos(a) * (r + 25), y + Math.sin(a) * (r + 19), list.length > 8 ? 20 : 24, '#ffffff'); });
      const v = a0 + sweep * clamp(k), p = a0 + sweep * clamp(pk); g.fillStyle = 'rgba(255,214,120,.16)'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * 0.78, a0, v); g.closePath(); g.fill(); lines(g, '#ff6a4a', 3, [[x, y], [x + Math.cos(p) * r * 0.97, y + Math.sin(p) * r * 0.97]]); lines(g, '#ffffff', 5, [[x, y], [x + Math.cos(v) * r * 0.95, y + Math.sin(v) * r * 0.95]]); circle(g, x, y, 30, '#d98f88'); circle(g, x, y, 26, '#b3625b');
      icon(g, pic, x + 62, y + 34, 21, '#fff2ea', 0.15); g.fillStyle = 'rgba(40,14,20,.72)'; g.fillRect(x + 26, y + 61, 98, 34); word(g, unit[1], x + 116, y + 79, 27, '#ffffff', { align: 'right' }); word(g, 'PEAK', x + 72, y + 112, 21, '#ffffff'); word(g, unit[0], x - 62, y + 154, 20, '#ffffff');
    };
    dial(170, 178, 106, ['-0.5', '0', '0.5', '1.0', '1.5', '2.0'], 90 * rad, 270 * rad, (M.boost + 0.5) / 2.5, (M.peakB + 0.5) / 2.5, ['[ x100 kPa ]', M.peakB.toFixed(2)], 'turbo', 0); dial(478, 178, 106, ['50', '60', '70', '80', '90', '100', '110', '120', '130', '140', '150'], 90 * rad, 270 * rad, (T - 50) / 100, (M.peakT - 50) / 100, ['[ °C ]', String(Math.round(M.peakT))], 'oiltemp', 0.8);
  },
  (g, s) => { // the last 24 seconds
    g.fillStyle = '#0b0d10'; g.fillRect(0, 0, MW, MH); const x0 = 66, x1 = MW - 20, now = s.t, plot = (y0, y1, lo, hi, labels, name, unit, col, f, val) => {
      g.strokeStyle = 'rgba(217,205,189,.30)'; g.lineWidth = 1.5; g.beginPath(); for (const v of labels) { const y = mix(y1, y0, (v - lo) / (hi - lo)); g.moveTo(x0, y); g.lineTo(x1, y); } for (let i = 0; i <= 6; i++) { const x = mix(x0, x1, i / 6); g.moveTo(x, y0); g.lineTo(x, y1); } g.stroke(); for (const v of labels) word(g, String(v), x0 - 9, mix(y1, y0, (v - lo) / (hi - lo)), 18, CREAM, { align: 'right' });
      g.strokeStyle = CREAM; g.lineWidth = 2.4; g.strokeRect(x0, y0, x1 - x0, y1 - y0); word(g, name, x0 + 2, y0 - 15, 21, '#efe8df', { align: 'left' }); word(g, `${val} ${unit}`, x1, y0 - 15, 23, '#ffffff', { align: 'right' }); const P = M.log.map((q) => [x1 - (now - q.t) / 24 * (x1 - x0), mix(y1, y0, clamp((f(q) - lo) / (hi - lo)))]).filter((p) => p[0] >= x0); if (P.length > 1) lines(g, col, 3.5, P);
    };
    plot(36, 168, -1, 1.5, [-1, 0, 1], 'BOOST', 'x100kPa', '#4fe06a', (q) => q.b, M.boost.toFixed(2)); plot(212, 330, 0, 1, [0, 0.5, 1], 'THROTTLE', '%', '#ffb43c', (q) => q.l, Math.round((s.load || 0) * 100));
    [-24, -16, -8, 0].forEach((t, i) => word(g, String(t), mix(x0, x1, i / 3) + (i === 3 ? -8 : 0), 346, 17, CREAM));
  },
  (g, s) => { // sideways and forward force: a point in a circle, and its trail
    g.fillStyle = '#0b0d10'; g.fillRect(0, 0, MW, MH); const x = 196, y = 180, r = 146, k = r / 1.5, to = (q) => [x - clamp(q.gx, -1.5, 1.5) * k, y + clamp(q.gz, -1.5, 1.5) * k];
    for (const v of [0.5, 1, 1.5]) { arc(g, x, y, v * k, v === 1.5 ? 2.6 : 1.6, 0, TAU, v === 1.5 ? CREAM : 'rgba(217,205,189,.45)'); word(g, v.toFixed(1), x + v * k * 0.71 + 5, y - v * k * 0.71 - 6, 15, CREAM); } lines(g, 'rgba(217,205,189,.45)', 1.6, [[x - r, y], [x + r, y]], [[x, y - r], [x, y + r]]);
    const P = M.log.slice(-22).map(to); if (P.length > 1) lines(g, 'rgba(79,224,106,.55)', 4, P); const [px, py] = to(M); circle(g, px, py, 11, '#ffffff'); circle(g, px, py, 7.5, '#ff4326');
    const row = (i, name, v, col) => { const Y = 60 + i * 96; word(g, name, 390, Y, 22, '#efe8df', { align: 'left' }); word(g, `${Math.abs(v).toFixed(2)} G`, MW - 18, Y, 29, '#ffffff', { align: 'right' }); g.strokeStyle = CREAM; g.lineWidth = 2.4; g.strokeRect(390, Y + 20, MW - 408, 26); const m = 390 + (MW - 408) / 2, w = clamp(v / 1.5, -1, 1) * (MW - 412) / 2; g.fillStyle = col; g.fillRect(Math.min(m, m + w), Y + 23, Math.max(2, Math.abs(w)), 20); lines(g, CREAM, 2, [[m, Y + 20], [m, Y + 46]]); };
    row(0, 'LATERAL', -M.gx, LIVE); row(1, 'FORE/AFT', -M.gz, LIVE); const best = M.log.reduce((a, q) => Math.max(a, Math.hypot(q.gx, q.gz)), 0); word(g, 'PEAK', 390, 268, 22, '#efe8df', { align: 'left' }); word(g, `${best.toFixed(2)} G`, MW - 18, 268, 29, '#ffffff', { align: 'right' }); lines(g, CREAM, 2, [[390, 296], [MW - 18, 296]]); word(g, 'G-FORCE', MW - 18, 322, 20, CREAM, { align: 'right' });
  }];

export default {
  px: [W, H], fine: 1.6,
  key: (s) => { follow(s); return `${s.unit}|${s.max}|${Math.round(s.dark * 8)}|${check(s)}|${s.speed < 0.5}|${odo(s)}`; },
  face,
  needles: [
    { ...REV, len: 158, tail: 32, w: 9, tip: 4, taper: 0.9, col: 0xff4326, hub: 25, hubCol: 0x1a1a1c, lift: 0.0006, at: (s) => revs(clamp(s.rpm / 1000, 0, 10)) },
    { ...SPEED, len: 158, tail: 32, w: 9, tip: 4, taper: 0.9, col: 0xff4326, hub: 25, hubCol: 0x1a1a1c, lift: 0.0006, at: (s) => speeds(clamp(s.speed / kmh(s).top)) },
    { ...HUBW, len: 104, tail: 18, w: 7, tip: 3.5, taper: 0.9, col: 0xff4326, hub: 20, hubCol: 0x1a1a1c, lift: 0.0006, lag: 1.2, at: (s) => temp(reading.water(s)) },
    { ...HUBF, len: 104, tail: 18, w: 7, tip: 3.5, taper: 0.9, col: 0xff4326, hub: 20, hubCol: 0x1a1a1c, lift: 0.0006, lag: 0.5, at: (s) => fuel(clamp(s.nitro)) },
    { ...OIL, len: 102, from: 50, w: 5.5, tip: 3.5, col: 0xff4326, lag: 0.35, at: (s) => oil(bars(s)) }],
  screens: {
    mfd: { px: [MW, MH], fine: 1.6, draw(g, w, h, s) { follow(s); g.clearRect(0, 0, w, h); pages[M.page](g, s); if (s.t - M.since < 0.16 && M.since > M.t0) { g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(0, 0, w, h); } } },
    climate: { px: [492, 54], fine: 1.5, key: (s) => `${clock().h}:${clock().m}|${s.dark > 0.4}`, draw(g, w, h, s) {
      const lit = s.dark > 0.4, ink = lit ? '#2c1a08' : '#23251f'; g.fillStyle = lit ? '#d98d3c' : '#7c8468'; g.fillRect(0, 0, w, h); const c = clock(); crystal(g, `${c.h % 12 || 12}:${String(c.m).padStart(2, '0')}`, 104, 11, 32, ink); text(g, c.h < 12 ? 'AM' : 'PM', 124, 36, 13, ink, { w: 700 });
      for (let i = 0; i < 4; i++) { g.save(); g.translate(204, 27); g.rotate(i * PI / 2 + 0.4); g.fillStyle = ink; g.beginPath(); g.ellipse(9, 0, 9, 5, 0.3, 0, TAU); g.fill(); g.restore(); } for (let i = 0; i < 4; i++) { g.fillStyle = i < 2 ? ink : 'rgba(35,37,31,.22)'; g.fillRect(230 + i * 9, 38 - i * 6, 6, 6 + i * 6); } text(g, 'AUTO', 330, 27, 17, ink, { w: 700 }); crystal(g, '22.0', 446, 11, 32, ink); text(g, '°C', 466, 18, 14, ink, { w: 700 }); } },
    radio: { px: [350, 70], fine: 1.5, key: (s) => Math.floor(s.t * 5), draw(g, w, h, s) {
      const c = '#ffb14a'; g.fillStyle = '#120a04'; g.fillRect(0, 0, w, h); text(g, 'FM 1', 14, 20, 17, c, { align: 'left' }); text(g, 'STEREO', 14, 50, 13, c, { align: 'left', w: 600 }); crystal(g, '97.5', 196, 15, 40, c); text(g, 'MHz', 206, 49, 15, c, { align: 'left' }); text(g, 'P2', 206, 23, 17, c, { align: 'left' });
      for (let i = 0; i < 10; i++) { const v = Math.abs(Math.sin(s.t * (2.1 + i * 0.37) + i * 1.7) * Math.sin(s.t * 1.3 + i)) * (1 - i * 0.045); for (let j = 0; j < 7; j++) { g.fillStyle = j < v * 7.5 ? c : 'rgba(255,177,74,.10)'; g.fillRect(252 + i * 9, 56 - j * 7, 7, 5); } } } },
  },
};
