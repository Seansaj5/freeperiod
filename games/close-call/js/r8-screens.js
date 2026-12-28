// The R8's glass: the wide dials screen behind the wheel and the three round displays in the climate dials.
// Laid out on a sheet of 1484 x 600; what never changes is drawn once.
const TAU = Math.PI * 2, PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const INK = '#f3f5f8', SOFT = '#aab3c0', DIM = '#6d7685', LINE = '#2b313b', OFF = '#181c23', RED = '#ff2a36', AMBER = '#ffc02e', GREEN = '#3fe07a', ICE = '#58b7ff';
export const DIALS_PX = [1484, 600], CLIMATE_PX = 224;
const SHEET = [1484, 600];

const say = (g, s, x, y, px, col = INK, align = 'center', w = 600, space = 0) => { g.font = `${w} ${px}px Outfit, system-ui, sans-serif`; if ('letterSpacing' in g) g.letterSpacing = space + 'px'; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); };
const arc = (g, x, y, r, w, a, b, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
const box = (g, x, y, w, h, r, col, line = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (line) { g.strokeStyle = col; g.lineWidth = line; g.stroke(); } else { g.fillStyle = col; g.fill(); } };
const line = (g, w, col, ...pts) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const four = (g) => { g.beginPath(); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 15; g.moveTo(x - 11, 0); g.lineTo(x, -8); g.lineTo(x + 11, 0); g.lineTo(x, 8); g.closePath(); } g.stroke(); }; // the badge: four linked diamonds

// ---- the rev counter: 0 to 10, the red from 8.5
const CX = 742, CY = 322, R = 246, A0 = PI * 0.75, SWEEP = PI * 1.5, TOP = 10, LIMIT = 8.7;
const angle = (n) => A0 + (n / TOP) * SWEEP, on = (r, a) => [CX + Math.cos(a) * r, CY + Math.sin(a) * r];
// power and torque hug it on either side, nitro closes the gap at the foot
const SIDE = [[PI * 0.80, PI * 1.20], [PI * 0.20, -PI * 0.20]], CELLS = 24, BOTTLE = 22;
const G = { x: 196, y: 214, r: 118 }, MAP = [1134, 62, 306, 318], TEMPS = [['OIL', 60, 140], ['COOLANT', 50, 120], ['GEARBOX', 50, 130]];

const still = new Map();
function sheet(W, H) {
  const key = W + 'x' + H; let c = still.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.scale(W / SHEET[0], H / SHEET[1]);
  const bg = g.createRadialGradient(CX, CY, 120, CX, CY, 860); bg.addColorStop(0, '#14171d'); bg.addColorStop(0.42, '#0a0c10'); bg.addColorStop(1, '#040507'); g.fillStyle = bg; g.fillRect(0, 0, 1484, 600);
  // a fine honeycomb, as in the grille, fading towards the middle
  g.save(); g.lineWidth = 1.2; for (let y = 0; y < 27; y++) for (let x = 0; x < 58; x++) {
    const px = x * 26 + (y % 2) * 13, py = y * 22.5, d = Math.hypot(px - CX, py - CY); if (d < 330) continue;
    g.strokeStyle = `rgba(150,170,200,${(0.055 * clamp((d - 330) / 380)).toFixed(3)})`; g.beginPath(); for (let i = 0; i <= 6; i++) { const a = PI / 6 + i * TAU / 6; g.lineTo(px + Math.cos(a) * 13, py + Math.sin(a) * 13); } g.stroke();
  } g.restore();
  // the disc
  const disc = g.createRadialGradient(CX, CY - 60, 20, CX, CY, R + 26); disc.addColorStop(0, '#20242c'); disc.addColorStop(0.62, '#0d0f14'); disc.addColorStop(0.93, '#07080b'); disc.addColorStop(1, '#191d24');
  g.fillStyle = disc; g.beginPath(); g.arc(CX, CY, R + 22, 0, TAU); g.fill(); arc(g, CX, CY, R + 22, 2, 0, TAU, '#3a424f'); arc(g, CX, CY, R + 17, 1, 0, TAU, '#0a0b0e');
  arc(g, CX, CY, R - 5, 30, angle(0), angle(TOP), OFF); arc(g, CX, CY, R - 5, 30, angle(8.5), angle(TOP), '#4b1118');
  for (let i = 0; i <= 100; i++) { // ticks: a long one every thousand
    const n = i / 10, a = angle(n), big = i % 10 === 0, half = i % 5 === 0, hot = n >= 8.5, [x0, y0] = on(R - (big ? 52 : half ? 42 : 34), a), [x1, y1] = on(R - 26, a);
    line(g, big ? 5 : half ? 3 : 1.6, hot ? RED : big ? INK : half ? SOFT : DIM, [x0, y0], [x1, y1]);
  }
  for (let n = 0; n <= TOP; n++) { const [x, y] = on(R - 76, angle(n)); say(g, String(n), x, y + 2, 36, n >= 8.5 ? RED : INK, 'center', 700); }
  arc(g, CX, CY, 142, 2, 0, TAU, '#333b47'); arc(g, CX, CY, 136, 1, 0, TAU, '#1b2028');
  say(g, 'x1000 rpm', CX, CY - 112, 17, DIM, 'center', 500, 1);
  // side scales
  for (const [i, name, unit] of [[0, 'POWER', 'hp'], [1, 'TORQUE', 'Nm']]) {
    const m = i ? 1 : -1, x = CX + m * 330; say(g, name, x, 536, 17, SOFT, i ? 'left' : 'right', 600, 2); say(g, unit, x + (i ? 88 : 0), 568, 18, DIM, i ? 'left' : 'right', 500);
    const [a, b] = SIDE[i]; for (const k of [0, 0.5, 1]) { const q = a + (b - a) * k, c = Math.cos(q), s = Math.sin(q); line(g, 2, DIM, [CX + c * 310, CY + s * 310], [CX + c * 320, CY + s * 320]); say(g, String(k * 100), CX + c * 338, CY + s * 338, 14, DIM, 'center', 500); }
  }
  // the g-meter's grid
  say(g, 'G-FORCE', G.x, 46, 17, SOFT, 'center', 600, 2);
  const well = g.createRadialGradient(G.x, G.y, 6, G.x, G.y, G.r); well.addColorStop(0, '#1b2029'); well.addColorStop(1, '#0a0c10'); g.fillStyle = well; g.beginPath(); g.arc(G.x, G.y, G.r, 0, TAU); g.fill();
  for (const k of [1 / 3, 2 / 3, 1]) arc(g, G.x, G.y, G.r * k, k === 1 ? 3 : 1.4, 0, TAU, k === 1 ? '#4a5463' : LINE);
  line(g, 1.4, LINE, [G.x - G.r, G.y], [G.x + G.r, G.y]); line(g, 1.4, LINE, [G.x, G.y - G.r], [G.x, G.y + G.r]);
  for (let i = 0; i < 36; i++) { const a = i * TAU / 36, c = Math.cos(a), s = Math.sin(a), q = i % 9 ? 6 : 12; line(g, 1.6, '#566070', [G.x + c * (G.r - q), G.y + s * (G.r - q)], [G.x + c * G.r, G.y + s * G.r]); }
  say(g, '0.5', G.x + G.r / 3 + 3, G.y - 10, 12, DIM, 'left', 500); say(g, '1.0', G.x + G.r * 2 / 3 + 3, G.y - 10, 12, DIM, 'left', 500);
  // temperatures
  TEMPS.forEach(([name], i) => { const x = 58 + i * 116; say(g, name, x, 432, 14, DIM, 'left', 600, 1); });
  // map frame, trip
  const [mx, my, mw, mh] = MAP; box(g, mx - 3, my - 3, mw + 6, mh + 6, 17, '#39424f', 2); say(g, 'NAVIGATION', mx + mw / 2, 40, 17, SOFT, 'center', 600, 2);
  say(g, 'TRIP', 1140, 432, 14, DIM, 'left', 600, 1); say(g, 'RANGE', 1262, 432, 14, DIM, 'left', 600, 1); say(g, 'MAX G', 1372, 432, 14, DIM, 'left', 600, 1);
  // two red hairlines tie the panels to the disc
  for (const m of [-1, 1]) { const f = g.createLinearGradient(CX + m * 300, 0, CX + m * 700, 0); f.addColorStop(0, '#ff2a3600'); f.addColorStop(0.3, '#ff2a36c0'); f.addColorStop(1, '#ff2a3600'); g.fillStyle = f; g.fillRect(m < 0 ? 42 : 1112, 410, 330, 2); }
  g.save(); g.translate(CX, CY + 118); g.strokeStyle = '#717b8a'; g.lineWidth = 2.2; g.scale(0.72, 0.72); four(g); g.restore();
  still.set(key, c); return c;
}

/** What the car would report, worked out from what the game knows: it warms up when driven hard, and the map follows the way driven. */
const log = { t: 0, way: 0, trip: 0, oil: 92, water: 88, box: 80, peak: 0, trail: [], max: 0 };
function remember(s, rf, power) {
  const dt = clamp(s.t - log.t, 0, 0.1); log.t = s.t; const v = s.speed / (s.unit === 'MPH' ? 2.237 : 3.6), ease = (k, to, sec) => { log[k] += (to - log[k]) * (1 - Math.exp(-dt / sec)); };
  log.way += v * dt; log.trip += v * dt; ease('oil', 94 + 30 * power + 8 * rf, 14); ease('water', 87 + 14 * power, 18); ease('box', 82 + 26 * rf * (0.4 + 0.6 * power), 20);
  const g = Math.hypot(s.gx * 1.25, s.gz * 0.8); log.max = Math.max(log.max, g); log.trail.push([s.gx, s.gz]); if (log.trail.length > 26) log.trail.shift();
  return g;
}
const bend = (d) => Math.sin(d / 610) * 62 + Math.sin(d / 233 + 1.7) * 21; // how far the drawn road wanders to the side, by the metre

function map(g, s) {
  const [x, y, w, h] = MAP, d0 = log.way, k = 0.34, Y = y + h * 0.74, X = x + w / 2, at = (d) => X + (bend(d) - bend(d0)) * 1.3;
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, 14); g.clip(); g.fillStyle = '#0e1218'; g.fillRect(x, y, w, h);
  g.lineJoin = 'round'; const far = d0 + (Y - y) / k + 60, near = d0 - (y + h - Y) / k - 60;
  const edge = (off) => { const p = []; for (let d = near; d <= far; d += 26) p.push([at(d) + off, Y - (d - d0) * k]); return p; };
  // water along one side, a park now and then, the grid of streets
  g.fillStyle = '#0d2a3d'; g.beginPath(); edge(96).forEach(([a, b]) => g.lineTo(a, b)); g.lineTo(x + w + 90, y - 30); g.lineTo(x + w + 90, y + h + 30); g.fill();
  for (let i = Math.floor(near / 150); i * 150 < far; i++) {
    const d = i * 150, yy = Y - (d - d0) * k, seed = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, m = at(d);
    if (seed > 0.68) { g.fillStyle = '#12281d'; g.fillRect(m - 60 - seed * 60, yy - 46, 48, 42); }
    line(g, i % 4 ? 2 : 4.5, '#2b3440', [x - 20, yy + 16 * seed], [m, yy], [m + 92, yy - 3]); if (seed < 0.4) line(g, 2, '#222a34', [m - 74 * (1 + seed), yy], [m - 74 * (1 + seed), yy - 51]);
  }
  line(g, 2.5, '#2b3440', ...edge(-68)); line(g, 2, '#262e39', ...edge(-122)); line(g, 2, '#262e39', ...edge(48));
  line(g, 15, '#05070a', ...edge(0)); line(g, 10, '#8a1620', ...edge(0)); line(g, 5, RED, ...edge(0).filter((p) => p[1] < Y + 4));
  const turn = (at(d0 + 30) - at(d0)) / (30 * k); g.translate(X, Y); g.rotate(Math.atan(turn)); g.shadowColor = '#000'; g.shadowBlur = 10; g.fillStyle = INK; g.beginPath(); g.moveTo(0, -19); g.lineTo(14, 15); g.lineTo(0, 7); g.lineTo(-14, 15); g.closePath(); g.fill(); g.restore();
  const fade = g.createLinearGradient(0, y, 0, y + 70); fade.addColorStop(0, '#0a0c10f0'); fade.addColorStop(1, '#0a0c1000'); g.save(); g.beginPath(); g.roundRect(x, y, w, h, 14); g.clip(); g.fillStyle = fade; g.fillRect(x, y, w, 70); g.restore();
  // the next bend
  let a = 0, dist = 700; for (let d = 60; d < 1200; d += 30) { const q = bend(d0 + d + 60) - bend(d0 + d); if (Math.abs(q) > 9) { a = Math.sign(q); dist = d; break; } }
  const mph = s.unit === 'MPH', far2 = mph ? Math.round(dist * 3.28 / 50) * 50 + ' ft' : Math.round(dist / 50) * 50 + ' m';
  g.lineCap = 'round'; line(g, 5, INK, [x + 26, y + 38], [x + 26, y + 24], [x + 26 + a * 14, y + 13]); line(g, 5, INK, [x + 26 + a * 14 - 9 * (a || -1) * (a ? 1 : -1), y + (a ? 9 : 22)], [x + 26 + a * 14, y + 13], [x + 26 + a * 14 + (a ? -a * 2 : 9), y + 22]); g.lineCap = 'butt';
  say(g, far2, x + 54, y + 26, 26, INK, 'left', 700);
}

function dials(g, W, H, c, s, rf) {
  const now = clamp(rf * LIMIT, 0, TOP), torque = clamp(s.load ? 0.97 - Math.abs(rf - 0.74) * 0.55 : 0.04), power = clamp(s.load ? Math.min(1.05, rf * torque * 1.16) : 0.03), hot = rf > 0.955, blink = Math.floor(s.t * 16) % 2;
  const pull = remember(s, rf, power);
  g.drawImage(sheet(W, H), 0, 0); g.save(); g.scale(W / SHEET[0], H / SHEET[1]);
  // revs: a band of light behind the needle, white, then amber, then red
  const a = angle(now), band = g.createConicGradient(A0 - 0.03, CX, CY); for (const [n, col] of [[0, '#5d6878'], [4, '#e8edf4'], [6.6, '#ffffff'], [7.6, AMBER], [8.5, RED], [TOP, RED]]) band.addColorStop((n / TOP) * 0.75, col); band.addColorStop(1, RED);
  arc(g, CX, CY, R - 5, 30, angle(0), a, hot && blink ? '#ffffff' : band);
  g.fillStyle = '#05060899'; for (let n = 0.2; n < now; n += 0.2) { const q = angle(n), [x0, y0] = on(R - 20, q), [x1, y1] = on(R + 10, q); line(g, 2.4, '#0a0c10', [x0, y0], [x1, y1]); }
  const [nx, ny] = on(150, a), [tx, ty] = on(R + 12, a); g.save(); g.shadowColor = RED; g.shadowBlur = 16; line(g, 7, RED, [nx, ny], [tx, ty]); g.restore(); line(g, 2.4, '#ffd9dc', [nx, ny], [tx, ty]);
  const glow = g.createRadialGradient(CX, CY, 30, CX, CY, 140); glow.addColorStop(0, `rgba(255,42,54,${(0.04 + 0.30 * clamp(rf * 1.6 - 0.7)).toFixed(3)})`); glow.addColorStop(1, 'rgba(255,42,54,0)'); g.fillStyle = glow; g.beginPath(); g.arc(CX, CY, 140, 0, TAU); g.fill();
  // gear and speed
  box(g, CX - 38, CY - 98, 76, 66, 12, hot ? (blink ? '#ffffff' : RED) : '#c2121e'); say(g, s.gear, CX, CY - 63, 58, hot && blink ? '#c2121e' : '#ffffff', 'center', 800);
  say(g, String(Math.round(s.speed)), CX, CY + 30, 104, INK, 'center', 700, -2); say(g, s.unit === 'MPH' ? 'mph' : 'km/h', CX, CY + 90, 22, SOFT, 'center', 500, 1);
  // power and torque
  for (const [i, k] of [[0, power], [1, torque]]) {
    const [p, q] = SIDE[i], cell = (q - p) / CELLS;
    for (let j = 0; j < CELLS; j++) { const u = p + cell * j, lit = j / CELLS < k; arc(g, CX, CY, 292, 26, Math.min(u, u + cell * 0.74), Math.max(u, u + cell * 0.74), lit ? (j > CELLS * 0.84 ? RED : j > CELLS * 0.66 ? AMBER : INK) : OFF); }
    const v = String(Math.round(i ? k * 580 : k * 620)), x = CX + (i ? 330 : -330); say(g, v, x + (i ? 0 : -34), 564, 40, INK, i ? 'left' : 'right', 700);
  }
  // nitro, in the gap at the foot
  for (let j = 0; j < BOTTLE; j++) { const u = PI * 0.70 - (j / BOTTLE) * PI * 0.40, lit = j / BOTTLE < s.nitro; arc(g, CX, CY, R - 5, 18, u - (PI * 0.40 / BOTTLE) * 0.7, u, lit ? (s.boost ? '#ffffff' : ICE) : OFF); }
  say(g, s.boost ? 'BOOST' : 'NITRO', CX, CY + R - 40, 17, s.boost ? '#ffffff' : ICE, 'center', 700, 2);
  // shift lights along the top
  const n = 15, lit = clamp((rf - 0.6) / 0.35) * n; for (let i = 0; i < n; i++) { const x = CX + (i - 7) * 34; box(g, x - 13, 12, 26, 12, 4, hot ? (blink ? RED : '#33090e') : i < lit ? (i < 6 ? GREEN : i < 11 ? AMBER : RED) : '#151920'); }
  // g-meter: a trail behind the dot
  const place = ([x, z]) => [G.x + clamp(x * 0.9, -1) * G.r * 0.88, G.y + clamp(z * 0.55, -1) * G.r * 0.88]; g.lineCap = 'round';
  for (let i = 1; i < log.trail.length; i++) line(g, 2 + i * 0.22, `rgba(255,42,54,${(i / log.trail.length * 0.7).toFixed(2)})`, place(log.trail[i - 1]), place(log.trail[i])); g.lineCap = 'butt';
  const [gx, gy] = place([s.gx, s.gz]); g.save(); g.shadowColor = RED; g.shadowBlur = 18; g.fillStyle = RED; g.beginPath(); g.arc(gx, gy, 13, 0, TAU); g.fill(); g.restore(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(gx, gy, 5, 0, TAU); g.fill();
  say(g, pull.toFixed(2), G.x + 6, 372, 38, INK, 'right', 700); say(g, 'g', G.x + 16, 376, 22, SOFT, 'left', 500);
  // temperatures
  [log.oil, log.water, log.box].forEach((t, i) => {
    const [, lo, hi] = TEMPS[i], x = 58 + i * 116, k = clamp((t - lo) / (hi - lo)), warm = k > 0.9; say(g, `${Math.round(s.unit === 'MPH' ? t * 1.8 + 32 : t)}°`, x, 464, 34, warm ? AMBER : INK, 'left', 700);
    for (let j = 0; j < 10; j++) box(g, x + j * 9, 490, 6.4, 12, 1.5, j / 10 < k ? (j > 8 ? RED : j > 7 ? AMBER : j < 2 ? ICE : SOFT) : OFF);
  });
  map(g, s);
  const mph = s.unit === 'MPH', unit = mph ? ' mi' : ' km', len = mph ? 1609 : 1000; say(g, (log.trip / len).toFixed(1) + unit, 1140, 464, 26, INK, 'left', 700); say(g, Math.max(9, Math.round((430e3 - log.trip * 1.3) / len)) + unit, 1262, 464, 26, INK, 'left', 700); say(g, log.max.toFixed(2), 1372, 464, 26, INK, 'left', 700);
  // what is switched on
  let x = 58; const tag = (t, bg, col = '#ffffff') => { g.font = '700 17px Outfit, system-ui, sans-serif'; const w = g.measureText(t).width + 30; box(g, x, 20, w, 30, 8, bg); say(g, t, x + w / 2, 36, 17, col, 'center', 700, 1); x += w + 10; };
  x = 1140 - 8; if (s.manual) { x = 40; tag('MANUAL', '#c2121e'); } if (s.sport) { x = 1430 - 96; tag('SPORT', '#c2121e'); }
  if (hot && blink && s.gear !== 'N') { g.strokeStyle = RED; g.lineWidth = 10; g.strokeRect(5, 5, 1474, 590); }
  g.restore();
}
export const R8_DIALS = { v10: dials };

/** The three climate displays, driver's side first: temperature, fan, air conditioning. They are seen from half a metre: few, large signs. */
export function drawClimate(g, W, i) {
  const c = W / 2, u = W / 224; g.save(); g.scale(u, u); g.fillStyle = '#040506'; g.fillRect(0, 0, 224, 224); const m = 112, bg = g.createRadialGradient(m, 80, 10, m, m, 112); bg.addColorStop(0, '#1a1e26'); bg.addColorStop(1, '#05060a'); g.fillStyle = bg; g.beginPath(); g.arc(m, m, 108, 0, TAU); g.fill();
  const a0 = PI * 0.78, sw = PI * 1.44;
  if (i === 0) {
    for (let k = 0; k < 40; k++) { const t = k / 39, a = a0 + t * sw, lit = t <= 0.52, col = `rgb(${Math.round(63 + 192 * t)},${Math.round(140 - 82 * t)},${Math.round(255 - 207 * t)})`; arc(g, m, m, 94, 13, a, a + sw / 40 * 0.62, lit ? col : '#262b34'); }
    say(g, '21', m - 8, m - 4, 82, INK, 'center', 600, -2); say(g, '°', m + 54, m - 14, 60, INK, 'center', 500); say(g, 'AUTO', m, m + 58, 22, RED, 'center', 700, 2);
  } else if (i === 1) {
    for (let k = 0; k < 12; k++) { const a = a0 + (k / 12) * sw; arc(g, m, m, 94, 13, a, a + sw / 12 * 0.74, k < 5 ? INK : '#262b34'); }
    g.save(); g.translate(m, m - 4); g.fillStyle = INK; for (let k = 0; k < 4; k++) { g.rotate(PI / 2); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-10, -22, -16, -48, 8, -54); g.bezierCurveTo(30, -50, 26, -22, 0, 0); g.fill(); } g.fillStyle = '#0a0c10'; g.beginPath(); g.arc(0, 0, 8, 0, TAU); g.fill(); g.restore(); say(g, '5', m, m + 78, 26, SOFT, 'center', 700);
  } else {
    arc(g, m, m, 94, 3, 0, TAU, '#3a424f'); g.save(); g.translate(m, m - 18); g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = 'round'; for (let k = 0; k < 6; k++) { g.rotate(PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -46); g.moveTo(-11, -40); g.lineTo(0, -28); g.lineTo(11, -40); g.stroke(); } g.restore();
    say(g, 'A/C', m, m + 58, 30, INK, 'center', 700, 1); box(g, m - 22, m + 80, 44, 7, 3, GREEN);
  }
  g.restore(); return c;
}
