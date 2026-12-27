// Everything a Vorsa cabin shows on glass: the digital dials (one RS layout per car), the centre touchscreens, the
// climate read-outs and the backlit legends on the steering wheel. Dials are laid out on a 768 x 288 sheet and scaled.
const TAU = Math.PI * 2;
const css = (n, a = 1) => `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const INK = '#eef2f7', DIM = '#7d8796', FAINT = '#2a303a', RED = '#ff2430';

function say(g, s, x, y, px, col = INK, align = 'center', weight = 600) {
  g.font = `${weight} ${px}px Outfit, system-ui, sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y);
}
function box(g, x, y, w, h, r, col) { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
function poly(g, pts, col, line = 0) {
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  if (line) { g.strokeStyle = col; g.lineWidth = line; g.stroke(); } else { g.fillStyle = col; g.fill(); }
}
function arc(g, x, y, r, w, a, b, col) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); }
function sheet(g, W, H) { g.save(); g.scale(W / 768, H / 288); const k = g.createLinearGradient(0, 0, 0, 288); k.addColorStop(0, '#0b0d12'); k.addColorStop(1, '#030406'); g.fillStyle = k; g.fillRect(0, 0, 768, 288); }
const speed = (s) => String(Math.round(s.speed));
/** What the car would report, worked out from what the game knows. */
const boost = (s, rf) => (s.load ? 0.35 + 1.25 * clamp(rf * 1.25 - 0.2) : 0.05).toFixed(1);
function gball(g, x, y, r, s, col) {
  for (const k of [1, 0.55]) arc(g, x, y, r * k, 1.5, 0, TAU, '#46505f');
  g.fillStyle = '#46505f'; g.fillRect(x - r, y - 0.75, r * 2, 1.5); g.fillRect(x - 0.75, y - r, 1.5, r * 2);
  g.fillStyle = col; g.beginPath(); g.arc(x + clamp(s.gx * 0.9, -1) * r * 0.86, y + clamp(s.gz * 0.55, -1) * r * 0.86, r * 0.13, 0, TAU); g.fill();
}
/** Shift lights: green, yellow, red, then the whole row blinks. */
function shiftRow(g, rf, t, y, n = 12, w = 30, gap = 7) {
  const lit = clamp((rf - 0.62) / 0.33) * n, all = rf > 0.965, x0 = 384 - (n * (w + gap) - gap) / 2;
  for (let i = 0; i < n; i++) box(g, x0 + i * (w + gap), y, w, 8, 2, all ? (Math.floor(t * 16) % 2 ? RED : '#2b0c10') : i < lit ? (i < n * 0.42 ? '#38e06a' : i < n * 0.75 ? '#ffd12e' : RED) : '#1a1f27');
}

export const VORSA_DIALS = {
  // RS3: the "runway". Revs run towards you down both edges of a strip, growing as they come.
  rs3(g, W, H, c, s, rf) {
    sheet(g, W, H);
    const acc = css(c.acc), v = clamp(rf * 0.94);
    poly(g, [[352, 30], [416, 30], [566, 262], [202, 262]], '#0d1117');
    for (let i = 0; i < 15; i++) {
      const k = (i / 15) ** 1.35, k1 = ((i + 0.74) / 15) ** 1.35, y = 34 + 226 * k, y1 = 34 + 226 * k1, e = (q) => 34 + 152 * q, t = (q) => 14 + 52 * q;
      const on = i / 15 < v, hot = i > 11;
      for (const m of [-1, 1]) poly(g, [[384 + m * e(k), y], [384 + m * (e(k) + t(k)), y], [384 + m * (e(k1) + t(k1)), y1], [384 + m * e(k1), y1]], on ? (hot ? RED : i > 8 ? '#ffd12e' : INK) : hot ? '#3a1015' : '#1c222b');
    }
    say(g, speed(s), 384, 178, 84, INK, 'center', 700); say(g, s.unit, 384, 226, 17, DIM);
    say(g, s.gear, 384, 100, 52, acc, 'center', 800);
    say(g, 'BOOST', 92, 70, 15, DIM); say(g, boost(s, rf), 92, 104, 40); say(g, 'bar', 92, 134, 14, DIM);
    box(g, 44, 154, 96, 6, 3, FAINT); box(g, 44, 154, 96 * clamp(boost(s, rf) / 1.7), 6, 3, acc);
    say(g, 'OIL', 52, 200, 15, DIM, 'left'); say(g, '98°', 134, 200, 20, INK, 'right'); say(g, 'REVS', 52, 230, 15, DIM, 'left'); say(g, (s.rpm / 1000).toFixed(1), 134, 230, 20, INK, 'right');
    gball(g, 676, 126, 54, s, acc); say(g, `${Math.hypot(s.gx * 1.1, s.gz * 0.7).toFixed(2)} g`, 676, 206, 22); say(g, 'AWD  4 × 4', 676, 234, 14, DIM);
    shiftRow(g, rf, s.t, 9); g.restore();
  },
  // RS5: one big rev counter with the speed inside, power and torque either side.
  rs5(g, W, H, c, s, rf) {
    sheet(g, W, H);
    const acc = css(c.acc), x = 384, y = 150, r = 122, a0 = Math.PI * 0.78, sweep = Math.PI * 1.44;
    const f = g.createRadialGradient(x, y, 20, x, y, r); f.addColorStop(0, '#151a22'); f.addColorStop(0.8, '#0a0d12'); f.addColorStop(1, '#1d232c'); g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    arc(g, x, y, r, 3, 0, TAU, '#5a6473'); arc(g, x, y, r - 10, 12, a0 + sweep * 0.86, a0 + sweep, '#7a121b');
    arc(g, x, y, r - 10, 12, a0, a0 + sweep * clamp(rf * 0.92), rf > 0.93 ? RED : acc);
    for (let i = 0; i <= 40; i++) { const a = a0 + (i / 40) * sweep, big = i % 5 === 0; g.strokeStyle = big ? INK : '#77818f'; g.lineWidth = big ? 3.4 : 1.4; g.beginPath(); g.moveTo(x + Math.cos(a) * (r - (big ? 26 : 21)), y + Math.sin(a) * (r - (big ? 26 : 21))); g.lineTo(x + Math.cos(a) * (r - 17), y + Math.sin(a) * (r - 17)); g.stroke(); if (big) say(g, String(i / 5), x + Math.cos(a) * (r - 40), y + Math.sin(a) * (r - 40), 17); }
    const a = a0 + clamp(rf * 0.92) * sweep; g.strokeStyle = RED; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + Math.cos(a) * 56, y + Math.sin(a) * 56); g.lineTo(x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6)); g.stroke(); g.lineCap = 'butt';
    say(g, speed(s), x, y + 4, 60, INK, 'center', 700); say(g, s.unit, x, y + 42, 14, DIM); say(g, s.gear, x, y + 84, 34, acc, 'center', 800);
    const power = clamp(s.load ? rf ** 1.25 : 0.04), torque = clamp(s.load ? 0.98 - Math.abs(rf - 0.6) * 0.7 : 0.05);
    for (const [px, name, k, val] of [[104, 'POWER', power, Math.round(power * 100)], [186, 'TORQUE', torque, Math.round(torque * 100)]]) {
      for (let i = 0; i < 14; i++) box(g, px - 24, 214 - i * 11, 48, 7, 1, i / 14 < k ? (i > 11 ? RED : i > 8 ? acc : INK) : '#1b212a');
      say(g, name, px, 236, 13, DIM); say(g, `${val}%`, px, 44, 19);
    }
    gball(g, 624, 120, 60, s, acc); say(g, 'G-METER', 624, 40, 13, DIM);
    say(g, 'BOOST', 566, 214, 14, DIM, 'left'); say(g, `${boost(s, rf)} bar`, 684, 214, 19, INK, 'right'); say(g, 'OIL', 566, 240, 14, DIM, 'left'); say(g, '101°', 684, 240, 19, INK, 'right');
    g.restore();
  },
  // RS7: two swept blades of light, revs left and speed right, with the route between them.
  rs7(g, W, H, c, s, rf) {
    sheet(g, W, H);
    const acc = css(c.acc), n = 22, top = s.max > 320 ? 350 : 220;
    g.save(); g.beginPath(); g.moveTo(262, 40); g.lineTo(506, 40); g.lineTo(560, 262); g.lineTo(208, 262); g.clip();
    g.strokeStyle = '#202834'; g.lineWidth = 3; for (let i = -5; i < 9; i++) { g.beginPath(); g.moveTo(384 + i * 12, 40); g.lineTo(384 + i * 64, 262); g.stroke(); }
    for (const y of [70, 96, 130, 176, 236]) { g.beginPath(); g.moveTo(190, y); g.lineTo(580, y); g.stroke(); }
    g.strokeStyle = acc; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(384, 262); g.lineTo(384, 150); g.lineTo(424, 108); g.lineTo(410, 40); g.stroke(); g.restore();
    poly(g, [[384, 172], [372, 200], [384, 193], [396, 200]], INK);
    for (const m of [-1, 1]) {
      const k = m < 0 ? clamp(rf * 0.93) : clamp(s.speed / top);
      for (let i = 0; i < n; i++) {
        const u = i / n, x = 208 - 160 * Math.sin(u * 2.2 + 0.35) + 30 * u, y = 252 - 212 * u, len = 44 + 26 * u, on = u < k, hot = m < 0 && u > 0.84;
        const X = (v) => (m < 0 ? v : 768 - v);
        poly(g, [[X(x), y], [X(x + len), y - 5], [X(x + len), y + 1.5], [X(x), y + 6]], on ? (hot ? RED : i % 2 ? acc : INK) : hot ? '#3a1015' : '#1b212a');
      }
    }
    say(g, s.gear, 178, 128, 62, INK, 'center', 700); say(g, `${(s.rpm / 1000).toFixed(1)} × 1000`, 178, 178, 15, DIM);
    say(g, speed(s), 590, 128, 62, INK, 'center', 700); say(g, s.unit, 590, 178, 15, DIM);
    say(g, `${boost(s, rf)} bar`, 178, 212, 16, acc); say(g, '21.0 °C', 590, 212, 16, '#aab4c2');
    shiftRow(g, rf, s.t, 10, 10, 20, 6); g.restore();
  },
  // R8: the rev counter fills the middle, as it should with a V10 that spins past eight.
  r8(g, W, H, c, s, rf) {
    sheet(g, W, H);
    const acc = css(c.acc), x = 384, y = 156, r = 130, a0 = Math.PI * 0.76, sweep = Math.PI * 1.48, v = clamp(rf * 0.95), n = 54;
    for (let i = 0; i < n; i++) {
      const u = i / n, a = a0 + u * sweep, b = a + (sweep / n) * 0.68;
      arc(g, x, y, r - 7, 15, a, b, u < v ? (u > 0.9 ? RED : u > 0.76 ? '#ffd12e' : u > 0.6 ? '#47e071' : INK) : u > 0.9 ? '#4a1219' : '#1b212a');
    }
    for (let i = 0; i <= 9; i++) { const a = a0 + (i / 9) * sweep; say(g, String(i), x + Math.cos(a) * (r - 32), y + Math.sin(a) * (r - 32), 21, i > 7 ? RED : INK, 'center', 700); }
    arc(g, x, y, r - 52, 1.5, 0, TAU, '#39424f');
    say(g, s.gear, x, y - 24, 66, INK, 'center', 800); say(g, speed(s), x, y + 36, 42, acc, 'center', 700); say(g, s.unit, x, y + 64, 13, DIM);
    const power = clamp(s.load ? rf ** 1.2 : 0.04), torque = clamp(s.load ? 0.97 - Math.abs(rf - 0.74) * 0.55 : 0.05);
    for (const [px, name, k, m] of [[208, 'POWER', power, -1], [560, 'TORQUE', torque, 1]]) {
      for (let i = 0; i < 16; i++) { const h = 218 - i * 11.4, lean = m * (i * 2.6 - 18); poly(g, [[px + lean - 20, h], [px + lean + 20, h], [px + lean + 20 + m * 2, h - 7.5], [px + lean - 20 + m * 2, h - 7.5]], i / 16 < k ? (i > 13 ? RED : INK) : '#1b212a'); }
      say(g, name, px - m * 18, 238, 13, DIM);
    }
    for (const [i, [name, val]] of [['OIL', '104°'], ['TRANS', '88°'], ['LIMIT', '8700']].entries()) { say(g, name, 34, 78 + i * 50, 13, DIM, 'left'); say(g, val, 34, 99 + i * 50, 23, INK, 'left'); }
    gball(g, 680, 118, 54, s, acc); say(g, `${Math.hypot(s.gx * 1.25, s.gz * 0.8).toFixed(2)} g`, 680, 196, 22);
    shiftRow(g, rf, s.t, 7, 14, 24, 6); g.restore();
  },
};

const ICONS = {
  home: 'M-8 7V-1L0 -8L8 -1V7Z', nav: 'M-7 7L0 -8L7 7L0 3Z', music: 'M-5 6V-6L7 -8V4M-9 6H-4M3 4H8', phone: 'M-7 -7Q-6 7 7 7L8 2L3 0L1 3Q-2 1 -3 -2L0 -4L-2 -9Z',
  car: 'M-9 4V0L-6 -1L-3 -6H4L7 -1L9 0V4ZM-6 4V7M6 4V7', sound: 'M-8 -3H-4L1 -7V7L-4 3H-8ZM4 -4Q7 0 4 4M7 -7Q12 0 7 7', cog: 'M0 -4A4 4 0 1 0 0.1 -4M0 -8V-5M0 8V5M-8 0H-5M8 0H5M-6 -6L-4 -4M6 6L4 4M6 -6L4 -4M-6 6L-4 4',
  fan: 'M0 0Q-2 -9 5 -7Q5 -2 0 0Q9 2 5 7Q0 5 0 0Q-5 7 -8 2Q-5 -2 0 0', seat: 'M-4 -8L-2 3H6M-5 6H6M3 -8Q6 -5 3 -2', screen: 'M-9 5Q0 -9 9 5M-5 8Q-7 4 -5 0M0 7Q-2 3 0 -1M5 8Q3 4 5 0', gauge: 'M-8 5A9 9 0 1 1 8 5M0 2L5 -4', mic: 'M-3 -8H3V1H-3ZM-6 -1Q-6 5 0 5Q6 5 6 -1M0 5V8', star: 'M0 -8L2 -2H8L3 1L5 7L0 3L-5 7L-3 1L-8 -2H-2Z',
  up: 'M-6 3L0 -4L6 3', down: 'M-6 -3L0 4L6 -3', left: 'M4 -7L-4 0L4 7', right: 'M-4 -7L4 0L-4 7', plus: 'M-6 0H6M0 -6V6', minus: 'M-6 0H6', ac: 'M0 -8V8M-7 -4L7 4M-7 4L7 -4', view: 'M-9 -6H9V6H-9ZM-3 -6V6M3 -6V6', power: 'M0 -8V0M-5 -5A7 7 0 1 0 5 -5', flag: 'M-6 8V-8H7V1H-6M-6 -4H7M0 -8V1',
};
function icon(g, name, x, y, k, col, w = 1.6) { g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = col; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke(new Path2D(ICONS[name])); g.restore(); }

function map(g, W, H, acc) {
  g.fillStyle = '#0e1319'; g.fillRect(0, 0, W, H);
  poly(g, [[W * 0.66, 0], [W, 0], [W, H], [W * 0.82, H], [W * 0.72, H * 0.5]], '#10283a');
  poly(g, [[W * 0.1, H * 0.2], [W * 0.26, H * 0.12], [W * 0.3, H * 0.4], [W * 0.13, H * 0.46]], '#13241c');
  g.save(); g.translate(W * 0.42, H * 0.6); g.rotate(-0.36); g.strokeStyle = '#2a323d';
  for (let i = -9; i < 7; i++) { g.lineWidth = i % 3 ? 1.6 : 4; g.beginPath(); g.moveTo(-W * 0.62, i * H * 0.115); g.lineTo(W * 0.3 + i * 5, i * H * 0.115); g.moveTo(i * W * 0.068, -H); g.lineTo(i * W * 0.068, H); g.stroke(); }
  g.restore(); g.lineJoin = 'round';
  const way = [[W * 0.46, H], [W * 0.46, H * 0.62], [W * 0.56, H * 0.44], [W * 0.53, H * 0.2], [W * 0.61, 0]];
  for (const [w, col] of [[W * 0.03, '#05070a'], [W * 0.018, acc]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); way.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
  const x = W * 0.46, y = H * 0.7, k = H * 0.05; poly(g, [[x, y - k], [x - k * 0.75, y + k], [x, y + k * 0.55], [x + k * 0.75, y + k]], INK);
}
function glassShine(g, W, H) { const k = g.createLinearGradient(W * 0.15, 0, W * 0.62, H); k.addColorStop(0, '#ffffff14'); k.addColorStop(0.36, '#ffffff0a'); k.addColorStop(0.37, '#ffffff02'); k.addColorStop(1, '#ffffff00'); g.fillStyle = k; g.fillRect(0, 0, W, H); }

/** Centre screens. acc is a css colour; s is the live state (only `monitor` moves). */
export const VORSA_SCREENS = {
  // RS3: the MMI home page, a dock and two rows of tiles
  tiles(g, W, H, acc) {
    const k = g.createLinearGradient(0, 0, W, H); k.addColorStop(0, '#12161d'); k.addColorStop(1, '#07090c'); g.fillStyle = k; g.fillRect(0, 0, W, H);
    box(g, 0, 0, 46, H, 0, '#0a0c10'); for (const [i, n] of ['nav', 'music', 'phone', 'car'].entries()) icon(g, n, 23, 48 + i * 44, 1.05, i ? '#aeb7c4' : acc);
    say(g, '9:41', W - 14, 17, 15, INK, 'right'); say(g, '21°', 62, 17, 15, INK, 'left'); say(g, 'RS MODE', W / 2 + 20, 17, 13, acc);
    const names = [['Navigation', 'nav'], ['Media', 'music'], ['Phone', 'phone'], ['RS Monitor', 'gauge'], ['Drive select', 'car'], ['Sound', 'sound'], ['Settings', 'cog'], ['Favourites', 'star']];
    const w = (W - 46 - 50) / 4, h = (H - 34 - 26) / 2;
    names.forEach(([n, ic], i) => { const x = 56 + (i % 4) * (w + 10), y = 34 + Math.floor(i / 4) * (h + 10), f = g.createLinearGradient(0, y, 0, y + h); f.addColorStop(0, i === 3 ? '#4a1a1f' : '#262d38'); f.addColorStop(1, '#12161d'); box(g, x, y, w, h, 8, f); icon(g, ic, x + w / 2, y + h * 0.4, 1.7, i === 3 ? RED : INK, 1.3); say(g, n, x + w / 2, y + h * 0.8, 12, '#c4ccd8'); });
    glassShine(g, W, H);
  },
  // RS5: the RS monitor, live
  monitor(g, W, H, acc, s) {
    g.fillStyle = '#07090d'; g.fillRect(0, 0, W, H); box(g, 0, 0, W, 30, 0, '#10141b');
    say(g, 'RS MONITOR', 14, 16, 14, acc, 'left', 700); say(g, '9:41', W - 14, 16, 15, INK, 'right');
    const rf = clamp((s?.rpm || 0) / (s?.red || 7400)), load = s?.load ? 1 : 0, col = W / 3;
    [['BOOST', boost(s || {}, rf), 'bar', boost(s || {}, rf) / 1.7], ['ENGINE OIL', '101', '°C', 0.62], ['GEARBOX', '86', '°C', 0.48]].forEach(([n, v, u, k], i) => {
      const x = col * (i + 0.5), y = 92; arc(g, x, y, 42, 8, Math.PI * 0.8, Math.PI * 2.2, '#1f2630'); arc(g, x, y, 42, 8, Math.PI * 0.8, Math.PI * (0.8 + 1.4 * clamp(k)), i ? INK : acc);
      say(g, String(v), x, y - 2, 28, INK, 'center', 700); say(g, u, x, y + 21, 12, DIM); say(g, n, x, 150, 12, DIM);
    });
    [['Throttle', load ? 1 : 0.04], ['Revs', rf]].forEach(([n, k], i) => { const y = 178 + i * 22; say(g, n, 16, y, 13, '#b8c1ce', 'left'); box(g, 92, y - 5, W - 110, 10, 3, '#1a2029'); box(g, 92, y - 5, (W - 110) * clamp(k), 10, 3, i ? (rf > 0.93 ? RED : INK) : acc); });
    glassShine(g, W, H);
  },
  // RS7, upper glass
  map(g, W, H, acc) {
    map(g, W, H, acc); box(g, 10, 36, 168, 56, 8, '#070a0ee6'); icon(g, 'right', 34, 64, 1.5, acc, 2.4); say(g, 'Neon Keys', 58, 55, 18, INK, 'left'); say(g, 'Ocean Drive · 400 m', 58, 76, 13, '#aab4c2', 'left');
    box(g, 0, 0, W, 26, 0, '#07090de0'); say(g, '9:41', W - 14, 14, 15, INK, 'right'); for (const [i, n] of ['home', 'nav', 'music', 'phone', 'car'].entries()) icon(g, n, 26 + i * 40, 13, 0.85, i === 1 ? acc : '#aeb7c4');
    box(g, W - 122, H - 44, 112, 34, 8, '#070a0ee6'); say(g, '12 min', W - 66, H - 27, 17); glassShine(g, W, H);
  },
  // RS7, lower glass: climate and seats
  hvac(g, W, H, acc) {
    g.fillStyle = '#080a0e'; g.fillRect(0, 0, W, H);
    for (const x of [0.16, 0.84]) { say(g, '21.0', W * x, H * 0.34, 40, INK, 'center', 500); say(g, '°C', W * x, H * 0.52, 14, DIM); icon(g, 'up', W * x, H * 0.13, 1, '#c4ccd8'); icon(g, 'down', W * x, H * 0.64, 1, '#c4ccd8'); }
    icon(g, 'fan', W / 2, H * 0.24, 1.7, INK, 1.3); for (let i = 0; i < 7; i++) box(g, W / 2 - 62 + i * 18, H * 0.44, 14, 6, 2, i < 4 ? acc : '#252c36');
    say(g, 'AUTO', W / 2, H * 0.6, 17, acc, 'center', 700);
    box(g, 0, H * 0.75, W, H * 0.25, 0, '#10141b'); for (const [i, n] of ['seat', 'ac', 'screen', 'view', 'seat'].entries()) icon(g, n, W * (0.1 + i * 0.2), H * 0.875, 1.15, i === 1 ? acc : '#c4ccd8', 1.5);
    glassShine(g, W, H);
  },
  // the slim read-out between the climate buttons
  strip(g, W, H, acc) {
    g.fillStyle = '#06080b'; g.fillRect(0, 0, W, H);
    say(g, '21.0', W * 0.03, H * 0.5, H * 0.42, INK, 'left', 500); say(g, '21.0', W * 0.97, H * 0.5, H * 0.42, INK, 'right', 500);
    const k = H / 40; icon(g, 'seat', W * 0.25, H / 2, k, '#c4ccd8'); icon(g, 'fan', W * 0.37, H / 2, k, INK); for (let i = 0; i < 6; i++) box(g, W * 0.425 + i * W * 0.024, H * (0.64 - i * 0.05), W * 0.015, H * (0.08 + i * 0.05), 1, i < 4 ? acc : '#2a313c'); icon(g, 'screen', W * 0.64, H / 2, k, acc); icon(g, 'seat', W * 0.75, H / 2, k, '#c4ccd8');
  },
  // R8: the face of one climate dial
  dial0(g, W, H) { g.fillStyle = '#050608'; g.fillRect(0, 0, W, H); say(g, '21°', W / 2, H * 0.5, 46, INK, 'center', 600); arc(g, W / 2, H / 2, W * 0.44, 5, Math.PI * 0.8, Math.PI * 1.5, '#3f8cff'); arc(g, W / 2, H / 2, W * 0.44, 5, Math.PI * 1.5, Math.PI * 2.2, '#ff3a30'); },
  dial1(g, W, H, acc) { g.fillStyle = '#050608'; g.fillRect(0, 0, W, H); icon(g, 'fan', W / 2, H * 0.4, 2.6, INK, 1.2); for (let i = 0; i < 5; i++) box(g, W * 0.2 + i * W * 0.125, H * 0.74, W * 0.085, 7, 2, i < 3 ? acc : '#2a313c'); },
  dial2(g, W, H, acc) { g.fillStyle = '#050608'; g.fillRect(0, 0, W, H); icon(g, 'ac', W / 2, H * 0.36, 2, INK, 1.4); say(g, 'AUTO', W / 2, H * 0.76, 22, acc, 'center', 700); },
};

/** Backlit legends on a steering wheel pad: left phones and pages, right volume and voice. */
export function wheelLegend(g, W, H, side, acc) {
  g.fillStyle = '#07080a'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a1e25'; g.fillRect(W * 0.335, H * 0.08, 2, H * 0.84); g.fillRect(W * 0.655, H * 0.08, 2, H * 0.84);
  const col = '#dfe6ef', k = H / 62, at = (n, x, y, c = col) => icon(g, n, W * x, H * y, k, c, 1.5);
  if (side < 0) { at('view', 0.17, 0.27); at('star', 0.17, 0.73); at('left', 0.78, 0.5); at('right', 0.9, 0.5); say(g, 'RS', W * 0.5, H * 0.87, H * 0.17, acc, 'center', 800); } else { at('left', 0.1, 0.5); at('right', 0.22, 0.5); at('mic', 0.83, 0.27); at('phone', 0.83, 0.73); }
}
