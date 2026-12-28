// The two screens in the Solstice R: the dials behind the wheel and the tablet in the middle. A sunset runs through both.
const TAU = Math.PI * 2, F = (px, w = 700, f = 'Outfit') => `${w} ${px}px ${f}, system-ui, sans-serif`;
const INK = '#f6f1ea', DIM = '#8d8796', EMBER = '#ff6a35', PINK = '#ff3f7f', GOLD = '#ffc26b', TEAL = '#4fe0d8';
export const DIALS_PX = [840, 380], TABLET_PX = [480, 600];
const still = new Map();
/** A picture that never changes, drawn once. */
function backdrop(key, W, H, draw) {
  let c = still.get(key);
  if (!c) { c = document.createElement('canvas'); c.width = W; c.height = H; draw(c.getContext('2d')); still.set(key, c); }
  return c;
}
const say = (g, s, x, y, px, col = INK, align = 'center', w = 700, f) => { g.font = F(px, w, f); g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); };
const hexagon = (g, x, y, r, turn = 0) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = turn + i * TAU / 6; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); };
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const heat = (u) => `rgb(${u < 0.6 ? mix([255, 194, 107], [255, 106, 53], u / 0.6) : mix([255, 106, 53], [255, 40, 110], (u - 0.6) / 0.4)})`;

/** The rev counter's track: up from the left, level across the top, down on the right. u 0..1 -> [x, y, angle]. */
const L = [[64, 300], [104, 128], [184, 62], [656, 62], [736, 128], [776, 300]];
const LEN = L.slice(1).map((p, i) => Math.hypot(p[0] - L[i][0], p[1] - L[i][1])), ALL = LEN.reduce((a, b) => a + b);
function track(u) {
  let d = u * ALL, i = 0;
  while (i < LEN.length - 1 && d > LEN[i]) d -= LEN[i++];
  const [ax, ay] = L[i], [bx, by] = L[i + 1], k = d / LEN[i];
  return [ax + (bx - ax) * k, ay + (by - ay) * k, Math.atan2(by - ay, bx - ax)];
}
const BARS = 54;

function dials(g, W, H, c, s, rf) {
  g.drawImage(backdrop('dials', W, H, (b) => {
    const sky = b.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0c0a14'); sky.addColorStop(0.62, '#1d0f22'); sky.addColorStop(0.80, '#3a1424'); sky.addColorStop(0.81, '#0b0a10'); sky.addColorStop(1, '#050509');
    b.fillStyle = sky; b.fillRect(0, 0, W, H);
    b.strokeStyle = '#ff6a3512'; b.lineWidth = 1.5; for (let y = 0; y < 12; y++) for (let x = 0; x < 22; x++) { hexagon(b, x * 41 + (y % 2) * 20.5, y * 35.5, 23, Math.PI / 6); b.stroke(); }
    b.strokeStyle = '#ff3f7f30'; b.lineWidth = 1.5; for (let i = -9; i <= 9; i++) { b.beginPath(); b.moveTo(W / 2 + i * 18, H * 0.81); b.lineTo(W / 2 + i * 92, H); b.stroke(); }
    for (const y of [0.83, 0.86, 0.905, 0.965]) { b.beginPath(); b.moveTo(0, H * y); b.lineTo(W, H * y); b.stroke(); }
    for (let i = 0; i <= 8; i++) { // figures round the rev counter
      const [x, y, a] = track(0.02 + (i / 8) * 0.96), nx = -Math.sin(a), ny = Math.cos(a); say(b, String(i), x + nx * 40, y + ny * 40, 23, i > 6 ? PINK : '#d9d1dc', 'center', 700);
    }
    say(b, 'x1000 RPM', W / 2, 121, 13, DIM);
    say(b, 'NITRO', 206, H - 37, 13, DIM, 'right');
  }), 0, 0);
  const lit = rf * 0.925;
  for (let i = 0; i < BARS; i++) {
    const u = i / (BARS - 1), on = u <= lit, [x, y, a] = track(0.02 + u * 0.96);
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = on ? (s.limiter && Math.floor(s.t * 16) % 2 ? '#ffffff' : heat(u)) : u > 0.87 ? '#ff286e38' : '#ffffff1c';
    g.beginPath(); g.moveTo(-4, -13); g.lineTo(5, -13); g.lineTo(3, 13); g.lineTo(-6, 13); g.fill(); g.restore();
  }
  // the gear in a hexagon, with a glow that rises with the revs
  const x = W / 2, y = 222, glow = g.createRadialGradient(x, y, 20, x, y, 150); glow.addColorStop(0, `rgba(255,90,60,${0.10 + 0.34 * Math.min(1, rf)})`); glow.addColorStop(1, 'rgba(255,60,90,0)');
  g.fillStyle = glow; g.fillRect(x - 160, y - 130, 320, 260);
  hexagon(g, x, y, 84, Math.PI / 6); g.fillStyle = '#0b0910d8'; g.fill(); g.lineWidth = 4; g.strokeStyle = rf > 0.93 ? '#ffffff' : EMBER; g.stroke();
  hexagon(g, x, y, 74, Math.PI / 6); g.lineWidth = 1.5; g.strokeStyle = '#ffc26b66'; g.stroke();
  say(g, s.gear, x, y + 4, 92, INK, 'center', 400, 'Bungee');
  say(g, String(Math.round(s.speed)), 205, 205, 82, INK, 'center', 800); say(g, s.unit, 205, 260, 19, GOLD, 'center', 700);
  // how hard it is being thrown about
  const gx = 635, gy = 222; g.strokeStyle = '#ffffff30'; g.lineWidth = 2; for (const r of [26, 52]) { g.beginPath(); g.arc(gx, gy, r, 0, TAU); g.stroke(); }
  g.beginPath(); g.moveTo(gx - 58, gy); g.lineTo(gx + 58, gy); g.moveTo(gx, gy - 58); g.lineTo(gx, gy + 58); g.stroke();
  const px = gx + Math.max(-50, Math.min(50, (s.gx || 0) * 46)), py = gy + Math.max(-50, Math.min(50, (s.gz || 0) * 28));
  g.strokeStyle = '#ff6a3588'; g.lineWidth = 5; g.beginPath(); g.moveTo(gx, gy); g.lineTo(px, py); g.stroke(); g.fillStyle = EMBER; g.beginPath(); g.arc(px, py, 9, 0, TAU); g.fill();
  // nitro
  for (let i = 0; i < 26; i++) { g.fillStyle = i / 26 < s.nitro ? (s.boost ? '#ffffff' : TEAL) : '#ffffff1e'; g.beginPath(); const q = 220 + i * 16; g.moveTo(q + 4, H - 45); g.lineTo(q + 15, H - 45); g.lineTo(q + 11, H - 29); g.lineTo(q, H - 29); g.fill(); }
  if (s.manual) say(g, 'MANUAL', 770, H - 37, 16, EMBER, 'right', 800);
  if (s.sport) say(g, 'SPORT', 62, H - 37, 16, EMBER, 'left', 800);
  if (rf > 0.93 && s.gear !== 'N' && Math.floor(s.t * 14) % 2 === 0) { g.strokeStyle = PINK; g.lineWidth = 9; g.strokeRect(4, 4, W - 8, H - 8); }
}
export const SOLSTICE_DIALS = { dusk: dials };

/** The tablet: the car from above with its tyres, live bars, a sunset, the climate. s is missing before the first drive. */
export function drawTablet(g, s = {}) {
  const [W, H] = TABLET_PX;
  g.drawImage(backdrop('tablet', W, H, (b) => {
    const sky = b.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#171027'); sky.addColorStop(0.42, '#4a1c3f'); sky.addColorStop(0.62, '#a8374a'); sky.addColorStop(0.7, '#ff7a45'); sky.addColorStop(0.701, '#160d1c'); sky.addColorStop(1, '#0a0810');
    b.fillStyle = sky; b.fillRect(0, 0, W, H);
    const sun = b.createLinearGradient(0, 250, 0, 420); sun.addColorStop(0, '#ffd98a'); sun.addColorStop(1, '#ff4f6d'); b.fillStyle = sun; b.beginPath(); b.arc(W / 2, 372, 104, 0, TAU); b.fill();
    b.fillStyle = '#8c2f49'; for (let i = 0; i < 6; i++) b.fillRect(W / 2 - 110, 346 + i * 13, 220, 2 + i * 1.3);
    b.fillStyle = '#160d1c'; b.fillRect(0, 421, W, H);
    b.fillStyle = '#1c1026'; for (const [x, w, h] of [[0, 34, 60], [36, 26, 96], [64, 40, 44], [106, 20, 74], [342, 28, 66], [372, 36, 112], [410, 24, 52], [436, 44, 84]]) b.fillRect(x, 421 - h, w, h);
    b.fillStyle = '#ffc26b88'; for (let i = 0; i < 46; i++) { const k = i * 37 % 480, y = 340 + i * 53 % 78; if ((k < 125 || k > 343) && b.getImageData(k, y, 1, 1).data[0] < 40) b.fillRect(k, y, 3, 4); }
    b.strokeStyle = '#140a18'; b.lineCap = 'round'; for (const [x, y, k] of [[70, 424, 1], [418, 424, -1]]) { // palms
      b.lineWidth = 7; b.beginPath(); b.moveTo(x, y); b.quadraticCurveTo(x + 8 * k, y - 80, x + 26 * k, y - 142); b.stroke(); b.lineWidth = 5;
      for (let i = 0; i < 8; i++) { const a = -Math.PI * 0.08 - i * Math.PI * 0.12, X = x + 26 * k, Y = y - 142; b.beginPath(); b.moveTo(X, Y); b.quadraticCurveTo(X + Math.cos(a) * 34, Y + Math.sin(a) * 34 - 8, X + Math.cos(a) * 58, Y + Math.sin(a) * 40 + 20); b.stroke(); }
    }
    b.fillStyle = '#0a0812c8'; b.beginPath(); b.roundRect(16, 56, W - 32, 344, 20); b.fill(); b.strokeStyle = '#ffffff1c'; b.lineWidth = 2; b.stroke();
    say(b, 'SOLSTICE R', 24, 30, 21, INK, 'left', 800); say(b, '9:41', W - 24, 30, 21, INK, 'right'); for (let i = 0; i < 4; i++) { b.fillStyle = INK; b.fillRect(W - 122 + i * 8, 36 - i * 4, 5, 4 + i * 4); }
    // the car from above
    const X = 128, Y = 226; b.save(); b.translate(X, Y); b.fillStyle = '#ff6a3518'; b.strokeStyle = '#ff8a55'; b.lineWidth = 3; b.beginPath(); b.moveTo(-30, -122); b.quadraticCurveTo(0, -136, 30, -122); b.quadraticCurveTo(50, -108, 50, -76); b.lineTo(45, -20); b.lineTo(53, 56); b.quadraticCurveTo(54, 112, 42, 124); b.lineTo(-42, 124); b.quadraticCurveTo(-54, 112, -53, 56); b.lineTo(-45, -20); b.lineTo(-50, -76); b.quadraticCurveTo(-50, -108, -30, -122); b.closePath(); b.fill(); b.stroke();
    b.lineWidth = 2; b.beginPath(); b.moveTo(-34, -48); b.quadraticCurveTo(0, -66, 34, -48); b.lineTo(28, -8); b.lineTo(28, 34); b.lineTo(22, 92); b.lineTo(-22, 92); b.lineTo(-28, 34); b.lineTo(-28, -8); b.closePath(); b.stroke(); for (let i = 0; i < 5; i++) { b.beginPath(); b.moveTo(-26 + i, 44 + i * 10); b.lineTo(26 - i, 44 + i * 10); b.stroke(); } b.restore();
    ['THROTTLE', 'BRAKE', 'NITRO', 'REVS'].forEach((k, i) => say(b, k, 244, 92 + i * 60, 15, '#c9bfca', 'left'));
    // climate
    b.fillStyle = '#ffffff0d'; b.beginPath(); b.roundRect(16, 512, W - 32, 72, 18); b.fill(); say(b, '20°', 66, 548, 32, INK); say(b, '20°', W - 66, 548, 32, INK);
    b.strokeStyle = '#ffffff'; b.lineWidth = 3; b.save(); b.translate(W / 2, 548); for (let i = 0; i < 3; i++) { b.rotate(TAU / 3); b.beginPath(); b.ellipse(0, -11, 6, 11, 0.5, 0, TAU); b.stroke(); } b.restore();
    for (const x of [150, 330]) for (let i = 0; i < 3; i++) { b.strokeStyle = i ? '#ffffff88' : EMBER; b.beginPath(); b.moveTo(x - 9 + i * 9, 560); b.quadraticCurveTo(x - 17 + i * 9, 548, x - 9 + i * 9, 536); b.stroke(); }
    b.fillStyle = '#ffffff10'; b.beginPath(); b.roundRect(16, 434, W - 32, 64, 18); b.fill(); say(b, 'Night Drive', 96, 456, 21, INK, 'left'); say(b, 'Neon Keys FM', 96, 480, 15, '#c9bfca', 'left', 500); const q = b.createLinearGradient(28, 442, 76, 492); q.addColorStop(0, '#ffb35c'); q.addColorStop(1, '#ff2f7a'); b.fillStyle = q; b.beginPath(); b.roundRect(28, 442, 48, 48, 9); b.fill();
  }), 0, 0);
  const v = Math.min(1, (s.speed || 0) / (s.max || 1)), brake = Math.max(0, Math.min(1, -(s.gz || 0) / 1.2));
  // tyres warm up with speed and with how hard they are leaned on
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const load = Math.max(0, Math.min(1, 0.30 + v * 0.35 + sx * (s.gx || 0) * -0.35 - sz * (s.gz || 0) * 0.12)), x = 128 + sx * 55, y = 226 + (sz < 0 ? -80 : 74);
    g.fillStyle = heat(load); g.beginPath(); g.roundRect(x - 9, y - 23, 18, 46, 6); g.fill(); say(g, `${Math.round(62 + load * 48)}°`, x + sx * 27, y, 15, INK);
  });
  [[s.load || 0, GOLD], [brake, PINK], [s.nitro || 0, TEAL], [Math.min(1, (s.rpm || 0) / (s.red || 1)), EMBER]].forEach(([k, col], i) => {
    const y = 112 + i * 60; g.fillStyle = '#ffffff1a'; g.beginPath(); g.roundRect(244, y, 200, 14, 7); g.fill(); if (k > 0.02) { g.fillStyle = col; g.beginPath(); g.roundRect(244, y, Math.max(14, 200 * Math.min(1, k)), 14, 7); g.fill(); }
  });
  for (let i = 0; i < 22; i++) { const h = 5 + 26 * Math.abs(Math.sin(i * 1.7 + (s.t || 0) * 5) * Math.cos(i * 0.6 + (s.t || 0) * 2.3)); g.fillStyle = heat(i / 22); g.fillRect(262 + i * 8.6, 466 - h / 2, 4, h); }
  say(g, `MODE  ${s.sport ? 'SPORT' : 'STREET'}`, 344, 352, 17, GOLD);
}
