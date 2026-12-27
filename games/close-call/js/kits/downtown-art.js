// The painted parts of downtown: what is behind the windows, the billboards and signs, and the murals of the design district.
// Everything is drawn once on canvases, a piece at a time (see jobs), so arriving in the city never costs a long frame.
import * as THREE from 'three';
import { rng } from '../util.js';

const BLOCKY = 'Bungee, Impact, "Arial Black", sans-serif', PLAINLY = 'Outfit, "Avenir Next", "Segoe UI", system-ui, sans-serif', HAND = '"Brush Script MT", "Snell Roundhand", "Segoe Script", cursive', SERIF = 'Georgia, "Times New Roman", serif';
const TAU = Math.PI * 2;

function sheet(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return { c, x: c.getContext('2d'), t }; }

// ---------------------------------------------------------------- windows

/**
 * Four kinds of window, 16 x 16 rooms each. Not a picture but a recipe for the shader: red = how brightly the room is lit,
 * green = cold to warm light, blue = how much of the spot is wall instead of glass.
 */
export function roomSheet(sc, jobs) {
  const { x, c, t } = sheet(sc.hi ? 2048 : 1024, sc.hi ? 2048 : 1024), S = 64, r = rng(4127), k = c.width / 2048;
  t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const put = (a, b, w, h, red, green, blue) => { x.fillStyle = `rgb(${red | 0},${green | 0},${blue | 0})`; x.fillRect(a, b, w, h); };
  const lit = (a, b, w, h, red, green) => { const g = x.createLinearGradient(0, b, 0, b + h); g.addColorStop(0, `rgb(${red},${green},0)`); g.addColorStop(0.35, `rgb(${red * 0.8 | 0},${green},0)`); g.addColorStop(1, `rgb(${red * 0.42 | 0},${green},0)`); x.fillStyle = g; x.fillRect(a, b, w, h); };
  x.scale(k, k);
  // the shader counts floors upwards from the bottom of each quarter, so quarter (0,0) is at the bottom left of the canvas
  const at = (style, i, j) => [(style % 2) * 1024 + i * S, 2048 - (style >> 1) * 1024 - (j + 1) * S];
  jobs.push(() => { // offices: whole floors lit together, thin mullions, a strip of wall at each floor
    for (let j = 0; j < 16; j++) {
      const chance = [0.2, 0.85, 0.5, 0.1, 0.65][Math.floor(r() * 5)], warm = r() < 0.4 ? 190 : 30;
      for (let i = 0, run = 0; i < 16; i++) {
        const [a, b] = at(0, i, j); if (r() < 0.3) run = r() < chance ? 1 : 0;
        put(a, b, S, S, 0, 80, 0);
        if (run) { lit(a, b, S, 54, 150 + r() * 90 | 0, warm); put(a + 8, b + 5, 48, 3, 255, warm, 0); for (let n = 0; n < 3; n++) put(a + r() * 50, b + 36 + r() * 8, 8 + r() * 16, 18, 40, warm, 0); }
        else if (r() < 0.25) put(a + 2, b + 2, 60, 10 + r() * 30, 0, 80, 70); // a blind half down
        put(a, b + 54, S, 10, 0, 0, 214); put(a, b, 2.5, S, 0, 0, 255); put(a + 31, b, 1.5, 54, 0, 0, 150);
      }
    }
  });
  jobs.push(() => { // flats: a white floor edge, sliding doors, curtains, warm lamps and the odd television
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const [a, b] = at(1, i, j), on = r() < 0.42, warm = r() < 0.14 ? 10 : 170 + r() * 85;
      put(a, b, S, S, 0, 120, 0);
      if (on) { lit(a, b, S, 50, 130 + r() * 120 | 0, warm | 0); if (r() < 0.6) { const w = 8 + r() * 20, L = r() < 0.5; for (let n = 0; n < w; n += 4) put(L ? a + n : a + S - n - 4, b + 3, 3, 47, 120, warm, 30); } put(a + 10 + r() * 34, b + 30, 9, 9, 255, 220, 0); put(a + r() * 40, b + 38, 22, 12, 50, warm, 0); }
      else if (r() < 0.4) { const w = 14 + r() * 30; put(r() < 0.5 ? a : a + S - w, b + 3, w, 47, 0, 120, 90 + r() * 60); }
      put(a, b + 50, S, 14, 0, 0, 255); put(a + 31, b, 2, 50, 0, 0, 190); if (i % 2 === 0) put(a, b, 5, S, 0, 0, 255);
      put(a, b + 34, S, 1.6, 0, 0, 120); // the balcony rail across the glass
    }
  });
  jobs.push(() => { // windows punched in a wall
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const [a, b] = at(2, i, j), on = r() < 0.36, warm = 120 + r() * 135 | 0;
      put(a, b, S, S, 0, 0, 255); put(a + 12, b + 9, 40, 42, 0, 90, 0);
      if (on) { lit(a + 12, b + 9, 40, 42, 140 + r() * 100 | 0, warm); put(a + 12, b + 9 + r() * 20, 40, 2, 120, warm, 60); } else if (r() < 0.4) put(a + 12, b + 9, 40, 8 + r() * 26, 0, 90, 130);
      put(a + 31, b + 9, 2, 42, 0, 0, 230); put(a + 12, b + 29, 40, 2, 0, 0, 190); put(a + 10, b + 51, 44, 4, 0, 0, 210);
    }
  });
  jobs.push(() => { // shops and lobbies, always lit, with shelves and people in them
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const [a, b] = at(3, i, j), warm = [250, 210, 40, 150][(i >> 2) + j & 3], red = 170 + r() * 60 | 0;
      lit(a, b, S, S, red, warm); put(a, b + 4, S, 4, 255, warm, 0);
      for (let n = 0; n < 5; n++) put(a + 4 + n * 12, b + 10, 5, 3, 255, 255, 0);
      if (r() < 0.5) for (let n = 0; n < 3; n++) { put(a + 4, b + 24 + n * 11, 56, 2, 70, warm, 0); for (let q = 0; q < 8; q++) put(a + 6 + q * 7, b + 17 + n * 11 + r() * 3, 4, 6, 90 + r() * 165, r() * 255, 0); }
      else for (let n = 0; n < 2; n++) if (r() < 0.75) { const px = a + 8 + r() * 44, h = 26 + r() * 5; x.fillStyle = 'rgb(30,120,0)'; x.beginPath(); x.arc(px, b + 60 - h, 4, 0, TAU); x.fill(); x.fillRect(px - 5, b + 65 - h, 10, h); }
      put(a, b, 3, S, 0, 0, 200); put(a, b + 60, S, 4, 0, 0, 230);
    }
    t.needsUpdate = true;
  });
  return t;
}

// ---------------------------------------------------------------- drawing helpers

function kitOf(x) {
  const say = (s, a, b, size, fill, { font = BLOCKY, glow = 0, glowColor = fill, line = 0, lineColor = '#000', align = 'center', w = 1e4, style = '', skew = 0, gap = 0 } = {}) => {
    x.save(); x.translate(a, b); if (skew) x.transform(1, 0, skew, 1, 0, 0);
    x.font = `${style} ${size}px ${font}`; x.textAlign = align; x.textBaseline = 'middle'; x.lineJoin = 'round'; if (gap && 'letterSpacing' in x) x.letterSpacing = gap + 'px';
    if (line) { x.strokeStyle = lineColor; x.lineWidth = line; x.strokeText(s, 0, 0, w); }
    if (glow) { x.shadowColor = glowColor; x.shadowBlur = glow; }
    x.fillStyle = fill; x.fillText(s, 0, 0, w); if (glow) x.fillText(s, 0, 0, w);
    x.restore();
  };
  const grad = (y0, y1, ...stops) => { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
  const across = (x0, x1, ...stops) => { const g = x.createLinearGradient(x0, 0, x1, 0); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
  const disc = (a, b, r, fill) => { x.fillStyle = fill; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); };
  const oval = (a, b, w, h, turn, fill) => { x.fillStyle = fill; x.beginPath(); x.ellipse(a, b, w, h, turn, 0, TAU); x.fill(); };
  const shape = (pts, fill, stroke, lw = 3) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw; x.stroke(); } };
  const curve = (d, stroke, lw, fill) => { const p = new Path2D(d); if (fill) { x.fillStyle = fill; x.fill(p); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(p); } };
  /** A sun cut by horizontal bars, the way 1986 drew it. */
  const sun = (a, b, r, top = '#ffe36b', low = '#ff2f92', gap = true) => { x.save(); x.beginPath(); x.arc(a, b, r, 0, TAU); x.clip(); x.fillStyle = grad(b - r, b + r, top, low); if (gap) for (let k = 0, y = b - r; y < b + r; k++) { const h = k < 4 ? r * 0.8 : Math.max(2, r * (0.15 - (k - 4) * 0.012)); if (k === 0) { x.fillRect(a - r, y, 2 * r, r * 1.05); y += r * 1.05; } else { y += r * 0.03 + k * 1.2; x.fillRect(a - r, y, 2 * r, r * 0.13); y += r * 0.13; } } else x.fillRect(a - r, b - r, 2 * r, 2 * r); x.restore(); };
  const palm = (a, b, h, color, lean = 0.12) => {
    x.strokeStyle = x.fillStyle = color; x.lineCap = 'round'; const tx = a + h * lean, ty = b - h;
    x.beginPath(); x.moveTo(a - h * 0.03, b); x.quadraticCurveTo(a + h * lean * 0.1, b - h * 0.5, tx - h * 0.012, ty); x.lineTo(tx + h * 0.014, ty); x.quadraticCurveTo(a + h * lean * 0.4, b - h * 0.45, a + h * 0.035, b); x.fill();
    for (let k = 0; k < 9; k++) { const A = -Math.PI * 1.12 + k * 0.155 * Math.PI, l = h * (0.42 + 0.05 * (k % 3)), ex = tx + Math.cos(A) * l, ey = ty + Math.sin(A) * l * 0.55 + l * 0.42, mx = tx + Math.cos(A) * l * 0.6, my = ty + Math.sin(A) * l * 0.75; x.beginPath(); x.moveTo(tx, ty); x.quadraticCurveTo(mx, my - h * 0.05, ex, ey); x.quadraticCurveTo(mx, my + h * 0.07, tx, ty); x.fill(); }
  };
  const flamingo = (a, b, s, pink = '#ff5f9e', dark = '#d93a80', flip = 1) => {
    x.save(); x.translate(a, b); x.scale(s * flip, s);
    curve('M2 40 L0 96 L12 99 M14 40 L26 66 L12 82', dark, 3);
    curve('M-34 26 C-20 2 24 -4 34 18 C40 34 14 48 -6 44 C-22 42 -30 34 -52 40 Z', null, 0, pink); curve('M-40 28 C-20 18 4 18 18 30 C2 40 -18 40 -46 38 Z', null, 0, dark);
    curve('M28 16 C52 6 16 -34 34 -52 C44 -62 58 -54 58 -42', pink, 9); curve('M52 -48 C62 -50 68 -44 66 -34 C64 -28 58 -28 56 -34 Z', null, 0, '#ffe9d8'); curve('M62 -38 C66 -36 66 -28 60 -27 Z', null, 0, '#221019'); disc(50, -47, 2, '#221019');
    x.restore();
  };
  const leaf = (a, b, l, turn, color, vein) => { x.save(); x.translate(a, b); x.rotate(turn); curve(`M0 0 C${l * 0.3} ${-l * 0.34} ${l * 0.8} ${-l * 0.26} ${l} 0 C${l * 0.8} ${l * 0.26} ${l * 0.3} ${l * 0.34} 0 0`, null, 0, color); if (vein) { x.strokeStyle = vein; x.lineWidth = Math.max(1.5, l * 0.02); x.beginPath(); x.moveTo(0, 0); x.lineTo(l * 0.94, 0); for (let k = 1; k < 6; k++) for (const q of [-1, 1]) { x.moveTo(l * 0.15 * k, 0); x.lineTo(l * (0.15 * k + 0.13), q * l * 0.17); } x.stroke(); } x.restore(); };
  const flower = (a, b, r, petal, mid, turn = 0) => { for (let k = 0; k < 5; k++) { const A = turn + (k * TAU) / 5; oval(a + Math.cos(A) * r * 0.55, b + Math.sin(A) * r * 0.55, r * 0.56, r * 0.4, A, petal); } disc(a, b, r * 0.22, mid); for (let k = 0; k < 5; k++) disc(a + r * (0.2 + k * 0.1), b - r * (0.12 + k * 0.08), r * 0.055, '#ffd84a'); };
  const skyline = (y, h, color, x0, x1, r) => { x.fillStyle = color; for (let a = x0; a < x1;) { const w = 14 + r() * 26, H = h * (0.3 + r() * 0.7); x.fillRect(a, y - H, w + 1, H + 2); if (r() < 0.3) x.fillRect(a + w / 2 - 1.5, y - H - h * 0.2, 3, h * 0.2); a += w; } };
  const waves = (y, a0, a1, amp, len, color, lw) => { x.strokeStyle = color; x.lineWidth = lw; x.beginPath(); for (let a = a0; a <= a1; a += 6) { const q = y + Math.sin((a / len) * TAU) * amp; a === a0 ? x.moveTo(a, q) : x.lineTo(a, q); } x.stroke(); };
  return { x, say, grad, across, disc, oval, shape, curve, sun, palm, flamingo, leaf, flower, skyline, waves };
}

// ---------------------------------------------------------------- signs

export const BOARDS = 16, LOGOS = 20, BLADES = 16, SHOPS = 8, MURALS = 16; // how many of each there are
export const board = (n) => n % BOARDS, logo = (n) => BOARDS + (n % LOGOS), blade = (n) => BOARDS + LOGOS + (n % BLADES), shop = (n) => BOARDS + LOGOS + BLADES + (n % SHOPS), mural = (n) => 64 + (n % MURALS);

const LOGO = [['CORALUNE', '#7df3ff', BLOCKY], ['Marezul', '#ff8fd0', SERIF, 'italic bold'], ['VANTORRE', '#ffffff', PLAINLY, '800'], ['TIDEROSE', '#8cc8ff', PLAINLY, '800'], ['Orquidea', '#ff5fb4', HAND], ['NOVAMAR', '#6dffd0', BLOCKY], ['SOLENNE', '#ffd27a', SERIF, 'bold'], ['ZENOLA', '#c79bff', PLAINLY, '800'], ['BAYLINE ONE', '#ffffff', PLAINLY, '800'], ['PELICANO', '#ffb35a', BLOCKY],
  ['Azulejo', '#5fd6ff', HAND], ['MERIDIO', '#ff6b7f', PLAINLY, '800'], ['CASSATA', '#ff9ed0', SERIF, 'bold'], ['GULFSONG', '#a8ffde', PLAINLY, '800'], ['FLAMENCO', '#ff4f9a', BLOCKY], ['HALCIONA', '#ffe9c0', SERIF, 'bold'], ['KEYSTAR', '#5ff0ff', BLOCKY], ['PALMAVISTA', '#8dff9e', PLAINLY, '800'], ['OCEANTE', '#8fb4ff', SERIF, 'italic bold'], ['VICEROL', '#ff7ad8', BLOCKY]];
const BLADE = [['HOTEL', '#ff3aa8', '#3de0ff'], ['MOTEL', '#3de0ff', '#ff3aa8'], ['ARCADE', '#b56bff', '#ffd23a'], ['DINER', '#ffd23a', '#ff3aa8'], ['CINEMA', '#ff5a4a', '#ffe08a'], ['SUSHI', '#ff4a6a', '#e8f4ff'], ['CAFE', '#6dffb4', '#ff8fd0'], ['DISCO', '#ff5fd8', '#6df0ff'], ['BOWLING', '#5fe8ff', '#ffb04a'], ['RECORDS', '#ffb04a', '#7dffe0'], ['PIZZA', '#ff6a3a', '#a8ff7a'], ['TATTOO', '#ff4f9a', '#fff0c0'], ['GALLERY', '#ffffff', '#ff5fb4'], ['MUSIC', '#7da8ff', '#ff6ac8'], ['BAKERY', '#ffc078', '#ff7a9a'], ['SKATE', '#8dff6a', '#ff4ad0']];
const SHOP_SIGN = [['MERCADO', '#ffd23a', '#16343a'], ['Café Lola', '#ffe7d0', '#7a1f45'], ['SURF & SOL', '#ffffff', '#0c6c86'], ['VINYL DEN', '#ff7ad8', '#1b1236'], ['PRONTO', '#ffffff', '#c23b2e'], ['BIKES', '#142a2a', '#7dffcf'], ['Panadería', '#5a2412', '#ffce8a'], ['PHOTO 1 HR', '#ffef5a', '#2340a8']];

/** Billboards, one painter each: (K, r) draws in 512 x 256. */
const BOARD = [
  (K) => { const { x } = K; x.fillStyle = K.across(0, 512, '#0a8f96', '#22c3b0', '#ffe58a'); x.fillRect(0, 0, 512, 256); for (let k = 0; k < 3; k++) K.waves(196 + k * 20, 0, 512, 13, 250, ['#ff9ac0', '#ffd0dc', '#ff5f92'][k], 14); K.say('GUAVA POP', 246, 98, 74, '#fff8ee', { line: 12, lineColor: '#0b4a56', w: 380 }); K.say('TASTE THE SUNSET', 200, 166, 25, '#0b4a56', { gap: 4 }); K.curve('M430 60 L470 60 L466 88 C478 112 476 200 470 236 L430 236 C424 200 422 112 434 88 Z', '#fff4e6', 5, '#0b4a56'); x.fillStyle = '#fff4e6'; x.fillRect(427, 128, 46, 44); K.disc(450, 150, 14, '#ff5f92'); x.fillRect(434, 44, 32, 14); },
  (K) => { const { x } = K; x.fillStyle = K.grad(0, 256, '#2a0a4a', '#ff4a9a', '#ffb067'); x.fillRect(0, 0, 512, 256); K.sun(120, 150, 90, '#fff07a', '#ff3a8a'); K.flamingo(118, 138, 1.35, '#ff3f92', '#b31767'); K.say('99.9', 352, 88, 104, '#ffffff', { line: 14, lineColor: '#5a0a5e', w: 290 }); K.say('FLAMINGO FM', 352, 160, 36, '#7df7ff', { line: 8, lineColor: '#2a0a4a', w: 290 }); K.say('beach all night', 352, 208, 40, '#fff2c0', { font: HAND }); },
  (K) => { const { x } = K; x.fillStyle = '#070620'; x.fillRect(0, 0, 512, 256); x.strokeStyle = '#ff3ad0'; x.lineWidth = 2; for (let k = -12; k <= 12; k++) { x.beginPath(); x.moveTo(256 + k * 14, 140); x.lineTo(256 + k * 80, 256); x.stroke(); } for (let k = 0; k < 8; k++) { const y = 140 + k * k * 2.3; x.beginPath(); x.moveTo(0, y); x.lineTo(512, y); x.stroke(); } K.sun(256, 128, 84, '#fff15a', '#ff2fa0'); x.fillStyle = '#070620'; x.fillRect(150, 140, 212, 2); K.curve('M60 200 C120 120 190 130 226 196 C190 170 160 180 150 210 Z', '#e9ffff', 4, '#19c8e8'); K.say('WAVE RIDER', 256, 66, 62, '#6df3ff', { glow: 14, glowColor: '#1aa0ff', line: 8, lineColor: '#10104a', w: 480 }); K.say('ARCADE · 40 MACHINES', 256, 226, 24, '#ffe95a', { gap: 2 }); },
  (K) => { const { x } = K; x.fillStyle = K.grad(0, 256, '#063a4a', '#0f8a8a', '#ffd9a0'); x.fillRect(0, 0, 512, 256); K.disc(420, 60, 30, '#fff3c0'); K.palm(70, 256, 210, '#04242e'); K.palm(140, 262, 150, '#07343c', -0.1); K.palm(470, 262, 170, '#04242e', -0.14); K.say('NEON PALMS', 280, 96, 54, '#a8ffb8', { glow: 16, glowColor: '#20ff80', w: 330 }); K.say('MOTEL · POOL · AIR COND.', 284, 146, 22, '#ffffff', { w: 320 }); x.strokeStyle = '#ff5fb4'; x.lineWidth = 4; x.strokeRect(190, 172, 186, 44); K.say('VACANCY', 283, 196, 32, '#ffd0ea', { glow: 9, glowColor: '#ff2f9a' }); },
  (K) => { const { x } = K; x.fillStyle = K.across(0, 512, '#ffc83a', '#ff8a2a'); x.fillRect(0, 0, 512, 256); for (let k = 0; k < 16; k++) { const a = (k * TAU) / 16; K.shape([[400, 128], [400 + Math.cos(a) * 400, 128 + Math.sin(a) * 400], [400 + Math.cos(a + 0.2) * 400, 128 + Math.sin(a + 0.2) * 400]], '#ffe07a88'); } K.disc(400, 128, 74, '#fff2a8'); K.disc(376, 116, 20, '#201028'); K.disc(424, 116, 20, '#201028'); x.fillStyle = '#201028'; x.fillRect(360, 100, 80, 8); K.curve('M372 152 Q400 180 428 152', '#d8451f', 8); K.say('SOLARA', 170, 92, 74, '#8a1f4a', { line: 10, lineColor: '#fff2c8', w: 300 }); K.say('sun lotion', 170, 152, 56, '#c2255a', { font: HAND }); K.say('STAY GOLDEN', 170, 206, 26, '#5a1538', { gap: 5 }); },
  (K) => { const { x } = K; x.fillStyle = K.grad(0, 256, '#3a1a8a', '#ff6ab0', '#ffd0a0'); x.fillRect(0, 0, 512, 256); for (let k = 0; k < 5; k++) K.oval(60 + k * 110, 236 - (k % 2) * 14, 90, 20, 0, '#ffffff99'); K.curve('M120 170 L330 96 C366 84 400 86 408 96 C400 112 370 122 344 128 L262 156 L180 226 L150 230 L196 172 L148 184 L112 210 L92 210 L108 178 Z', '#5a2a9a', 3, '#ffffff'); K.curve('M330 96 L352 40 L374 40 L366 88 Z', null, 0, '#ff3a92'); K.say('PALOMA AIR', 160, 60, 56, '#ffffff', { style: 'italic', line: 8, lineColor: '#4a1a86', w: 300 }); K.say('fly the pink sky', 372, 214, 42, '#6a1a7a', { font: HAND }); },
  (K) => { const { x } = K; x.fillStyle = K.grad(0, 256, '#0b1030', '#26326e', '#ff7a5a'); x.fillRect(0, 0, 512, 256); K.sun(256, 190, 90, '#ffd36a', '#ff3a6a'); x.fillStyle = '#0a0d1c'; x.fillRect(0, 206, 512, 50); K.curve('M70 206 C76 178 118 172 158 168 L206 136 C230 126 300 126 322 138 L366 166 C420 170 446 180 446 206 Z', '#6df3ff', 4, '#0d2238'); K.disc(140, 208, 26, '#05070f'); K.disc(376, 208, 26, '#05070f'); K.disc(140, 208, 13, '#c8d8f0'); K.disc(376, 208, 13, '#c8d8f0'); x.fillStyle = '#ff2a4a'; x.fillRect(70, 184, 30, 7); K.say('MARLIN MOTORS', 256, 52, 46, '#ffffff', { style: 'italic', w: 470 }); K.say('0 to gone.', 256, 98, 40, '#ffb0d8', { font: HAND }); },
  (K, r) => { const { x } = K; x.fillStyle = '#12061f'; x.fillRect(0, 0, 512, 256); for (let k = 0; k < 9; k++) { x.fillStyle = `hsla(${280 + k * 22},100%,60%,0.32)`; K.shape([[256, -40], [k * 74 - 60, 270], [k * 74 - 4, 270]], x.fillStyle); } K.disc(256, 60, 40, '#cfd6ff'); for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) { x.fillStyle = `hsl(${r() * 360},80%,${45 + r() * 45}%)`; const w = 40 * Math.cos(j / 4.2); if (Math.abs(i * 9) < w) x.fillRect(256 + i * 9, 57 + j * 11, 8, 10); } K.say('CLUB ZAZU', 256, 152, 74, '#ff5fd8', { glow: 20, w: 480 }); K.say('DANCE TILL THE TIDE COMES IN', 256, 214, 22, '#8df7ff', { gap: 2, w: 480 }); },
  (K) => { const { x } = K; x.fillStyle = '#0fb8a8'; x.fillRect(0, 0, 512, 256); K.shape([[0, 256], [0, 120], [512, 20], [512, 256]], '#ffe14a'); K.shape([[0, 256], [0, 180], [512, 90], [512, 256]], '#ff4f9a'); x.save(); x.translate(404, 126); x.rotate(-0.16); x.fillStyle = '#15121e'; x.fillRect(-74, -50, 148, 100); x.fillStyle = '#b8f0a0'; x.fillRect(-60, -36, 120, 42); K.say('555-0142', 0, -14, 25, '#16301a', { font: 'Menlo, monospace', style: 'bold' }); for (let k = 0; k < 4; k++) { x.fillStyle = '#e84a5a'; x.fillRect(-58 + k * 31, 18, 22, 16); } x.restore(); K.say('BUZZ-ME', 168, 84, 64, '#ffffff', { line: 12, lineColor: '#15121e', w: 300 }); K.say('PAGERS', 168, 142, 48, '#15121e', { w: 300 }); K.say('be somebody', 150, 206, 46, '#ffffff', { font: HAND }); },
  (K) => { const { x } = K; x.fillStyle = K.across(0, 512, '#cdf24a', '#4ad8a0'); x.fillRect(0, 0, 512, 256); for (let k = 0; k < 14; k++) K.disc(20 + (k * 97) % 512, 20 + (k * 61) % 256, 12 + (k % 4) * 6, '#ffffff66'); K.curve('M350 28 L460 28 L470 250 L424 250 L406 110 L388 250 L340 250 Z', '#ffd23a', 4, '#2350b8'); x.strokeStyle = '#ffd23a'; x.setLineDash([6, 5]); x.strokeRect(360, 50, 34, 30); x.strokeRect(416, 50, 34, 30); x.setLineDash([]); K.say('KEYLIME', 164, 86, 62, '#1a4a2a', { w: 300 }); K.say('JEANS', 164, 146, 62, '#ffffff', { line: 10, lineColor: '#1a4a2a' }); K.say('Extra bleached.', 164, 208, 30, '#1a4a2a', { font: PLAINLY, style: 'bold' }); },
  (K) => { const { x } = K; x.fillStyle = K.grad(0, 256, '#ffb8c8', '#ffe6d0'); x.fillRect(0, 0, 512, 256); x.fillStyle = '#ffffff'; x.fillRect(300, 70, 180, 186); x.fillStyle = '#ff7aa8'; for (let j = 0; j < 4; j++) x.fillRect(300, 92 + j * 40, 180, 8); x.fillStyle = '#2a6a8a'; for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) x.fillRect(310 + i * 34, 106 + j * 40, 24, 20); x.fillStyle = '#ffffff'; x.fillRect(372, 24, 36, 60); K.shape([[366, 24], [390, 4], [414, 24]], '#ff7aa8'); K.palm(292, 256, 150, '#2f8a6a', -0.1); K.say('Hotel', 146, 66, 44, '#c23a78', { font: HAND }); K.say('CASSATA', 146, 120, 54, '#8a1a50', { font: SERIF, style: 'bold', w: 270 }); K.say('ROOMS LIKE ICE CREAM', 146, 180, 20, '#8a1a50', { gap: 2, w: 270 }); },
  (K) => { const { x } = K; x.fillStyle = '#f4c000'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#14203f'; x.fillRect(0, 186, 512, 70); K.oval(420, 150, 66, 84, 0, '#e8b088'); x.fillStyle = '#14203f'; x.fillRect(348, 186, 146, 70); K.curve('M352 116 C356 50 484 50 488 116 C470 92 380 88 352 116', null, 0, '#3a2418'); K.disc(398, 142, 6, '#1a1016'); K.disc(442, 142, 6, '#1a1016'); K.curve('M392 178 Q420 200 448 178', '#ffffff', 8); K.shape([[420, 206], [408, 256], [432, 256]], '#c81f3a'); K.say('CRUNCHED?', 176, 58, 58, '#14203f', { w: 330 }); K.say('CALL VOLT!', 176, 120, 50, '#c81f3a', { w: 330 }); K.say('DENTS OUT IN A DAY · 555-0199', 176, 220, 21, '#ffffff', { w: 330 }); },
  (K) => { const { x } = K; x.fillStyle = K.grad(0, 256, '#ff4a2a', '#ff9a2a'); x.fillRect(0, 0, 512, 256); for (let k = 0; k < 9; k++) K.shape([[k * 60, 0], [k * 60 + 30, 0], [k * 60 + 15, 26]], k % 2 ? '#ffe14a' : '#2ad0b0'); K.curve('M290 200 C290 90 480 90 480 200 Z', '#8a4a10', 5, '#ffcf5a'); for (let k = 0; k < 8; k++) K.disc(306 + k * 23, 124 - Math.sin((k / 7) * Math.PI) * 26 + 12, 15, ['#5ad04a', '#e83a3a', '#fff2c0'][k % 3]); K.curve('M296 200 C296 104 474 104 474 200 Z', null, 0, '#ffcf5a'); K.say('TURBO', 150, 98, 68, '#ffffff', { style: 'italic', line: 12, lineColor: '#6a0f1a', w: 270 }); K.say('TACO', 150, 160, 68, '#ffe95a', { style: 'italic', line: 12, lineColor: '#6a0f1a', w: 270 }); K.say('open 25 hours', 150, 216, 34, '#ffffff', { font: HAND }); },
  (K, r) => { const { x } = K; x.fillStyle = K.grad(0, 256, '#0a0a2a', '#2a1a6a', '#ff5a8a'); x.fillRect(0, 0, 512, 256); K.skyline(200, 130, '#0a0820', 0, 512, r); x.fillStyle = '#ffd98a'; for (let k = 0; k < 90; k++) x.fillRect(r() * 512, 100 + r() * 96, 3, 4); x.fillStyle = '#0a0820'; x.fillRect(0, 200, 512, 56); K.say('NEON TIDE', 256, 82, 74, '#5ff2ff', { glow: 18, glowColor: '#ff3ac0', line: 6, lineColor: '#ff3ac0', w: 480 }); K.say('FRIDAYS AT 9 · CHANNEL 9', 256, 230, 27, '#ffffff', { w: 480 }); },
  (K) => { const { x } = K; x.fillStyle = K.across(0, 512, '#ff8a1a', '#ffd23a'); x.fillRect(0, 0, 512, 256); for (const [a, b, s] of [[400, 150, 1], [330, 190, 0.7], [470, 210, 0.7]]) { K.oval(a, b, 66 * s, 52 * s, -0.5, K.grad(b - 50, b + 50, '#ff5a2a', '#ffc02a')); K.leaf(a + 20 * s, b - 46 * s, 60 * s, -0.7, '#2f9a4a', '#bff29a'); } K.say('MANGO', 164, 82, 72, '#ffffff', { line: 12, lineColor: '#b83a0a', w: 290 }); K.say('MANIA', 164, 146, 72, '#2f7a3a', { line: 12, lineColor: '#fff2b0', w: 290 }); K.say('100% juice, 200% loud', 180, 214, 26, '#8a2a0a', { font: PLAINLY, style: 'bold', w: 320 }); },
  (K) => { const { x } = K; x.fillStyle = K.grad(0, 256, '#0a2a5a', '#0a5a7a'); x.fillRect(0, 0, 512, 256); x.fillStyle = '#10121c'; x.fillRect(284, 74, 200, 116); x.fillStyle = '#f0e8d8'; x.fillRect(300, 86, 168, 54); K.disc(344, 160, 20, '#e8eef8'); K.disc(424, 160, 20, '#e8eef8'); K.disc(344, 160, 8, '#10121c'); K.disc(424, 160, 8, '#10121c'); for (let k = 0; k < 4; k++) { x.fillStyle = ['#ff4a6a', '#ffb02a', '#4ae0a0', '#4aa0ff'][k]; x.fillRect(300, 96 + k * 8, 168, 5); } K.say('TAPE', 146, 84, 74, '#ffe14a', { line: 12, lineColor: '#ff3a92', w: 240 }); K.say('PLANET', 146, 154, 48, '#ffffff', { w: 250 }); K.say('be kind, rewind', 256, 224, 38, '#8df7ff', { font: HAND }); },
];

/** The sheet of signs, and where each picture is on it: [u, v, width, height] with v from the bottom. */
export function signSheet(sc, rects, jobs) {
  const { x, c, t } = sheet(sc.hi ? 2048 : 1024, sc.hi ? 2048 : 1024), k = c.width / 2048, K = kitOf(x), r = rng(88);
  t.colorSpace = THREE.SRGBColorSpace; x.scale(k, k); x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 2048);
  const place = (n, a, b, w, h, paint, inset = 1) => {
    rects[n] = new THREE.Vector4((a + inset) / 2048, 1 - (b + h - inset) / 2048, (w - 2 * inset) / 2048, (h - 2 * inset) / 2048);
    jobs.push(() => { x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.translate(a, b); paint(); x.restore(); });
  };
  BOARD.forEach((fn, i) => place(board(i), (i % 4) * 512, (i >> 2) * 256, 512, 256, () => fn(K, r), 3));
  LOGO.forEach(([word, color, font, style = ''], i) => place(logo(i), (i % 4) * 512, 1024 + (i >> 2) * 96, 512, 96, () => K.say(word, 256, 51, font === HAND ? 92 : 72, color, { font, style, w: 490 })));
  BLADE.forEach(([word, a, b], i) => place(blade(i), i * 128, 1504, 128, 448, () => {
    x.fillStyle = K.grad(0, 448, '#190d2b', '#080510'); x.fillRect(0, 0, 128, 448); x.strokeStyle = b; x.lineWidth = 6; x.shadowColor = b; x.shadowBlur = 14; x.strokeRect(10, 10, 108, 428); x.shadowBlur = 0;
    const step = Math.min(66, 372 / word.length); [...word].forEach((ch, q) => K.say(ch, 64, 224 - ((word.length - 1) * step) / 2 + q * step, step * 0.96, a, { glow: 12 }));
    for (const y of [24, 424]) for (let q = 0; q < 5; q++) K.disc(28 + q * 18, y, 3.4, '#fff3c8');
  }));
  SHOP_SIGN.forEach(([word, ink, back], i) => place(shop(i), i * 256, 1952, 256, 96, () => { x.fillStyle = back; x.fillRect(0, 0, 256, 96); x.strokeStyle = ink; x.lineWidth = 3; x.strokeRect(7, 7, 242, 82); K.say(word, 128, 51, 46, ink, { font: i % 3 === 1 ? HAND : BLOCKY, w: 222 }); }));
  jobs.push(() => { t.needsUpdate = true; });
  return t;
}

// ---------------------------------------------------------------- murals

const HOT = ['#ff3a8c', '#ff7a2f', '#ffd23a', '#2fd6c8', '#2f7bff', '#7a3aff', '#ff5a5a', '#19b37a'];
/** Each paints 1024 x 256 of wall. */
const MURAL = [
  (K, r) => { // flamingos in the leaves
    const { x } = K; x.fillStyle = '#0d3b4f'; x.fillRect(0, 0, 1024, 256); K.disc(500, 120, 150, '#ffb14a'); K.disc(500, 120, 118, '#ff7a5a');
    for (let k = 0; k < 34; k++) K.leaf(r() * 1024, r() * 300, 90 + r() * 90, r() * TAU, ['#0f6a5a', '#1a8f6a', '#0b4f52', '#2fb07a'][k % 4], '#7fe0a8');
    for (const [a, s, f] of [[180, 1.25, 1], [470, 1.5, -1], [620, 1.3, 1], [880, 1.2, -1]]) K.flamingo(a, 130, s, '#ff5fa2', '#c92a78', f);
    for (let k = 0; k < 9; k++) K.flower(60 + k * 118, 226 + (k % 2) * 16, 34, ['#ffd23a', '#ff5a5a', '#ffffff'][k % 3], '#7a1f4a', k); },
  (K) => { // the sunset
    const { x } = K; x.fillStyle = K.grad(0, 256, '#2a0f5e', '#b82a8a', '#ff7a4a', '#ffd06a'); x.fillRect(0, 0, 1024, 256); for (let k = 0; k < 7; k++) K.oval(90 + k * 150, 46 + (k % 3) * 24, 90, 8, 0, '#ff9ac888');
    K.sun(512, 170, 126, '#fff27a', '#ff3a7a'); x.fillStyle = '#1b0b3e'; x.fillRect(0, 214, 1024, 42); for (let k = 0; k < 5; k++) K.waves(222 + k * 8, 330 - k * 26, 694 + k * 26, 2, 60, '#ff8a5a', 3);
    for (const [a, h, l] of [[70, 230, 0.12], [150, 170, -0.1], [250, 200, 0.16], [800, 210, -0.14], [900, 240, 0.1], [980, 160, -0.1]]) K.palm(a, 256, h, '#12062e', l); },
  (K, r) => { // hard shapes
    const { x } = K; const S = 64; for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) { const a = i * S, b = j * S, p = HOT[Math.floor(r() * 8)], q = HOT[Math.floor(r() * 8)], t = Math.floor(r() * 6); x.fillStyle = p; x.fillRect(a, b, S + 1, S + 1); if (t === 0) K.disc(a + 32, b + 32, 26, q); else if (t === 1) K.shape([[a, b], [a + S, b], [a, b + S]], q); else if (t === 2) { x.fillStyle = q; x.beginPath(); x.moveTo(a, b); x.arc(a, b, S, 0, Math.PI / 2); x.fill(); } else if (t === 3) for (let k = 0; k < 4; k++) { x.fillStyle = q; x.fillRect(a + k * 16, b, 8, S); } else if (t === 4) { K.disc(a + 32, b + 32, 32, q); K.disc(a + 32, b + 32, 18, '#fff6e6'); } else K.shape([[a + 32, b], [a + S, b + 32], [a + 32, b + S], [a, b + 32]], q); } },
  (K) => { // the face with the sunglasses
    const { x } = K; x.fillStyle = K.across(0, 1024, '#12b8c8', '#6a4aff', '#ff4aa0'); x.fillRect(0, 0, 1024, 256); for (let k = 0; k < 26; k++) K.shape([[k * 44 - 60, 256], [k * 44 - 30, 256], [k * 44 + 70, 0], [k * 44 + 40, 0]], '#ffffff14');
    K.curve('M250 260 C200 120 280 -70 520 -70 C770 -70 830 110 770 260 Z', null, 0, '#ff8a4a'); K.curve('M250 260 C200 120 280 -70 520 -70 C420 40 400 160 430 260 Z', null, 0, '#ff5a6a'); K.curve('M200 90 C220 -80 420 -120 560 -90 C760 -90 850 10 820 110 C760 20 640 0 520 10 C400 6 270 30 200 90 Z', null, 0, '#2a0f4e');
    for (const [a, f] of [[380, 1], [640, -1]]) { x.save(); x.beginPath(); x.ellipse(a, 116, 116, 62, 0.06 * f, 0, TAU); x.clip(); x.fillStyle = K.grad(54, 178, '#2a0f5e', '#ff3a8a', '#ffd06a'); x.fillRect(a - 130, 40, 260, 150); K.sun(a, 146, 34, '#fff7a0', '#ff8a4a', false); K.palm(a - 60, 186, 90, '#160830'); K.palm(a + 54, 190, 70, '#160830', -0.12); x.restore(); x.strokeStyle = '#fff3e0'; x.lineWidth = 9; x.beginPath(); x.ellipse(a, 116, 116, 62, 0.06 * f, 0, TAU); x.stroke(); }
    K.curve('M492 104 Q510 88 528 104', '#fff3e0', 9); K.curve('M440 224 Q512 252 590 220 Q516 206 440 224', null, 0, '#c8184a'); K.say('NEON', 118, 128, 92, '#ffe95a', { line: 14, lineColor: '#2a0f4e', w: 200 }); K.say('KEYS', 912, 128, 92, '#7dfff0', { line: 14, lineColor: '#2a0f4e', w: 200 }); },
  (K, r) => { // rolling scales of water with fish
    const { x } = K; x.fillStyle = '#0a2a6a'; x.fillRect(0, 0, 1024, 256); for (let j = 0; j < 9; j++) for (let i = -1; i < 17; i++) { const a = i * 64 + (j % 2) * 32, b = 20 + j * 32; for (let k = 0; k < 4; k++) K.disc(a, b, 34 - k * 9, ['#e8fbff', '#1a6ad0', '#8fe0ff', '#0d3a90'][k]); }
    for (const [a, b, s, c1, c2] of [[200, 110, 1, '#ff5a2a', '#ffffff'], [520, 160, 1.2, '#ffffff', '#ff3a5a'], [820, 90, 1.05, '#ffc02a', '#ff5a2a']]) { x.save(); x.translate(a, b); x.scale(s, s); x.rotate(-0.12); K.curve('M-130 0 C-90 -56 40 -60 96 0 C40 56 -90 54 -130 0', '#10204a', 5, c1); K.curve('M-120 0 C-160 -52 -190 -50 -196 -40 C-176 -14 -176 14 -196 40 C-184 52 -156 48 -120 0', '#10204a', 5, c1); K.oval(-40, -14, 34, 20, 0.3, c2); K.oval(26, 14, 26, 16, -0.3, c2); K.disc(66, -10, 7, '#10204a'); K.curve('M-20 -46 C-10 -80 40 -76 40 -40', '#10204a', 5, c1); x.restore(); } },
  (K, r) => { // wild style lettering
    const { x } = K; x.fillStyle = K.across(0, 1024, '#241a4e', '#5a1f7a', '#0f5a7a'); x.fillRect(0, 0, 1024, 256); for (let k = 0; k < 60; k++) K.disc(r() * 1024, r() * 256, 4 + r() * 40, `hsla(${r() * 360},90%,60%,0.22)`);
    const W = 'BISCAYNE'; [...W].forEach((ch, i) => { const a = 80 + i * 123, b = 132 + (i % 2 ? -10 : 12); x.save(); x.translate(a, b); x.rotate((i % 2 ? 1 : -1) * 0.09); K.say(ch, 9, 12, 226, '#0b0618', { line: 34, lineColor: '#0b0618' }); K.say(ch, 0, 0, 220, K.grad(-100, 100, HOT[i % 8], HOT[(i + 3) % 8]), { line: 16, lineColor: '#ffffff' }); x.restore(); K.curve(`M${a - 30} ${b - 70} l26 -10`, '#ffffff', 8); });
    for (let k = 0; k < 22; k++) { const a = r() * 1024, h = 20 + r() * 50; x.fillStyle = HOT[k % 8]; x.fillRect(a, 214, 5, h); K.disc(a + 2.5, 214 + h, 5, HOT[k % 8]); } },
  (K, r) => { // a big cat in the grass
    const { x } = K; x.fillStyle = '#ff9f2f'; x.fillRect(0, 0, 1024, 256); x.fillStyle = K.grad(0, 256, '#ff5a3a', '#ffb52f'); x.fillRect(0, 0, 1024, 256);
    for (const m of [0, 1]) { x.save(); x.translate(512, 128); if (m) x.scale(-1, 1); K.curve('M0 -96 C60 -104 110 -86 124 -120 C168 -124 176 -70 150 -48 C190 20 150 110 60 124 C30 130 10 130 0 130 Z', null, 0, '#ffd27a'); K.curve('M130 -104 C150 -104 152 -76 138 -66 Z', null, 0, '#ff6a7a'); K.curve('M34 -20 C60 -46 96 -40 106 -14 C80 0 54 2 34 -20', '#1a0c1a', 6, '#5affd0'); K.oval(70, -20, 9, 20, 0, '#1a0c1a'); for (const d of ['M18 -92 L30 -56 L42 -90', 'M58 -92 L58 -62 L78 -84', 'M150 -30 L112 -8 L158 0', 'M156 20 L110 24 L150 46', 'M130 74 L92 60 L104 92']) K.curve(d, null, 0, '#1a0c1a'); K.curve('M0 16 L26 14 Q18 40 0 44 Z', null, 0, '#ff4a7a'); K.curve('M0 44 L0 62 Q30 84 60 60', '#1a0c1a', 7); for (let k = 0; k < 3; k++) K.curve(`M60 ${46 + k * 10} L160 ${34 + k * 18}`, '#fff6e0', 4); x.restore(); }
    for (let k = 0; k < 120; k++) { const a = r() * 1024; if (Math.abs(a - 512) > 170 || r() < 0.3) K.leaf(a, 270, 90 + r() * 130, -Math.PI / 2 + (r() - 0.5) * 0.9, ['#0f5a4a', '#1a8a5a', '#0a3f44', '#4ab85a'][k % 4]); } for (let k = 0; k < 8; k++) K.flower([70, 160, 250, 330, 700, 790, 880, 970][k], 200 - (k % 3) * 30, 30, k % 2 ? '#ff3a8c' : '#ffffff', '#7a1f4a', k); },
  (K, r) => { // hibiscus, huge
    const { x } = K; x.fillStyle = '#ff6fa8'; x.fillRect(0, 0, 1024, 256); for (let k = 0; k < 24; k++) K.leaf(r() * 1024, r() * 256, 120 + r() * 80, r() * TAU, ['#0e7a6a', '#18a080', '#0a5a5e'][k % 3], '#8ff0c0'); for (const [a, b, s, p, m] of [[130, 120, 120, '#ff2f5a', '#8a0f3a'], [360, 150, 104, '#ffd23a', '#e8501a'], [580, 110, 124, '#ffffff', '#ff3a7a'], [800, 150, 110, '#ff7a2f', '#9a1f3a'], [970, 90, 90, '#c86aff', '#4a1a8a']]) K.flower(a, b, s, p, m, a); },
  (K) => { // rings that seem to move
    const { x } = K; x.fillStyle = '#fff6ea'; x.fillRect(0, 0, 1024, 256); for (const [a, b, c] of [[170, 128, '#ff2f7a'], [512, 128, '#111133'], [850, 128, '#00a8b8']]) for (let k = 14; k > 0; k--) K.disc(a + Math.sin(k * 0.6) * 12, b + Math.cos(k * 0.5) * 8, k * 13, k % 2 ? c : '#fff6ea'); K.shape([[330, 256], [345, 256], [360, 0], [345, 0]], '#ffc02a'); K.shape([[676, 256], [691, 256], [676, 0], [661, 0]], '#ffc02a'); },
  (K, r) => { // parrots
    const { x } = K; x.fillStyle = K.across(0, 1024, '#ffd84a', '#ffb02f', '#ff7a4a'); x.fillRect(0, 0, 1024, 256); for (let k = 0; k < 18; k++) K.leaf(r() * 1024, 256 - r() * 60, 130, -1.57 + (r() - 0.5) * 2, k % 2 ? '#0f8a6a' : '#0a5a5a', '#8fe8b0');
    for (const [a, f, c1, c2, c3] of [[210, 1, '#e8203a', '#ffd23a', '#1a5ad8'], [510, -1, '#1a6ae8', '#ffc02a', '#0fa088'], [800, 1, '#19b860', '#ff4a4a', '#2a3ad0']]) { x.save(); x.translate(a, 120); x.scale(f, 1); K.curve('M-30 -100 C40 -120 74 -60 60 0 C50 60 0 96 -60 150 C-60 80 -86 -60 -30 -100', null, 0, c1); for (let k = 0; k < 7; k++) K.leaf(-10 - k * 4, -30 + k * 14, 130 - k * 6, 2.0 - k * 0.09, [c1, c2, c3][k % 3], '#00000030'); K.oval(8, -70, 26, 22, 0, '#ffffff'); K.disc(12, -74, 8, '#14121e'); K.curve('M36 -86 C76 -84 74 -44 48 -34 C52 -54 44 -64 32 -66 Z', null, 0, '#1c1824'); x.restore(); } },
  (K, r) => { // tentacles
    const { x } = K; x.fillStyle = K.grad(0, 256, '#0a1a4e', '#0f6a8a'); x.fillRect(0, 0, 1024, 256); for (let k = 0; k < 50; k++) { x.strokeStyle = '#9ff4ff88'; x.lineWidth = 2; x.beginPath(); x.arc(r() * 1024, r() * 256, 3 + r() * 10, 0, TAU); x.stroke(); }
    for (let k = 0; k < 8; k++) { const f = k < 4 ? -1 : 1, n = k % 4, e = 512 + f * (150 + n * 110), y = 60 + ((n * 67) % 170); const d = `M${512 + f * 30} 150 C${512 + f * (90 + n * 40)} ${n % 2 ? 300 : 20} ${e - f * 40} ${y + 90} ${e} ${y} C${e + f * 20} ${y - 50} ${e - f * 50} ${y - 50} ${e - f * 34} ${y - 8}`; K.curve(d, '#7a0f4a', 44); K.curve(d, '#ff4a8a', 34); x.setLineDash([2, 17]); K.curve(d, '#ffd6e4', 12); x.setLineDash([]); }
    K.oval(512, 96, 92, 100, 0, '#ff4a8a'); K.oval(490, 60, 40, 30, -0.4, '#ff86b0'); for (const q of [-1, 1]) { K.disc(512 + q * 44, 122, 22, '#fff4c0'); K.oval(512 + q * 44, 122, 6, 18, 0, '#1a0a2a'); } },
  (K, r) => { // mountains of colour
    const { x } = K; x.fillStyle = '#ffe9c8'; x.fillRect(0, 0, 1024, 256); K.disc(760, 80, 56, '#ff5a3a'); for (let j = 0; j < 7; j++) { x.fillStyle = ['#ffb8a0', '#ff8a8a', '#e8508a', '#9a3a9a', '#5a2f9a', '#2f2a7a', '#16184a'][j]; x.beginPath(); x.moveTo(0, 256); for (let a = 0; a <= 1024; a += 16) x.lineTo(a, 70 + j * 27 - 34 * Math.sin(a * 0.008 + j * 1.7) - 16 * Math.sin(a * 0.021 + j * 2.3)); x.lineTo(1024, 256); x.fill(); } for (let k = 0; k < 7; k++) K.curve(`M${120 + k * 46} ${60 + (k % 3) * 12} q12 -12 22 0 q10 -12 22 0`, '#3a1f4a', 4); },
  (K) => { // love, miami
    const { x } = K; x.fillStyle = K.across(0, 1024, '#ff3a8c', '#ff7a4a', '#ffc83a', '#2fd6b8', '#2f8aff'); x.fillRect(0, 0, 1024, 256); for (let k = 0; k < 40; k++) K.shape([[k * 28 - 100, 256], [k * 28 - 88, 256], [k * 28 + 40, 0], [k * 28 + 28, 0]], '#ffffff26'); K.say('Miami, mi amor', 520, 140, 170, '#1a0f38', { font: HAND, w: 940 }); K.say('Miami, mi amor', 512, 130, 170, '#ffffff', { font: HAND, w: 940 }); },
  (K, r) => { // night bloom: moth and moon
    const { x } = K; x.fillStyle = '#1a1238'; x.fillRect(0, 0, 1024, 256); for (let k = 0; k < 90; k++) K.disc(r() * 1024, r() * 256, r() * 2.4, '#ffe9c0'); K.disc(512, 128, 112, '#ffe9a8'); for (const m of [-1, 1]) { x.save(); x.translate(512, 128); x.scale(m, 1); K.curve('M6 -20 C60 -120 210 -120 224 -60 C214 0 110 20 10 14 Z', '#1a0a2a', 5, '#ff5a8a'); K.curve('M8 14 C70 20 150 50 130 100 C90 130 30 90 8 40 Z', '#1a0a2a', 5, '#7a4aff'); K.disc(150, -60, 26, '#ffd23a'); K.disc(150, -60, 14, '#1a0a2a'); K.disc(86, 66, 15, '#5affd8'); for (let k = 0; k < 5; k++) K.curve(`M20 -12 Q${80 + k * 20} ${-90 + k * 18} ${204 - k * 8} ${-70 + k * 16}`, '#ffb8d0', 3); x.restore(); } K.oval(512, 134, 12, 52, 0, '#1a0a2a'); for (let k = 0; k < 14; k++) { const a = k < 7 ? 20 + k * 40 : 740 + (k - 7) * 42; K.leaf(a, 260, 120, -1.57 + (k % 3 - 1) * 0.3, '#2a5a8a', '#8fd0ff'); K.flower(a + 10, 150 + (k % 3) * 26, 26, ['#ff7ac8', '#7ad8ff', '#fff0a0'][k % 3], '#3a1a5a', k); } },
  (K, r) => { // stripes and a boombox
    const { x } = K; for (let k = 0; k < 9; k++) { x.fillStyle = ['#0f2a4a', '#ff4a6a', '#ff8a3a', '#ffc83a', '#fff0d0', '#4ad8c0', '#2a9ad8', '#5a4ad8', '#0f2a4a'][k]; x.beginPath(); x.moveTo(0, k * 29); x.bezierCurveTo(340, k * 29 + 90, 660, k * 29 - 90, 1024, k * 29); x.lineTo(1024, 256); x.lineTo(0, 256); x.fill(); } x.fillStyle = '#17162a'; x.fillRect(322, 50, 380, 176); x.strokeStyle = '#17162a'; x.lineWidth = 14; x.strokeRect(392, 22, 240, 40); for (const a of [410, 614]) { K.disc(a, 142, 68, '#e8ecf8'); K.disc(a, 142, 56, '#3a3a5a'); K.disc(a, 142, 24, '#ff4a8a'); } x.fillStyle = '#ffd23a'; x.fillRect(484, 80, 56, 40); for (let k = 0; k < 9; k++) { x.fillStyle = HOT[k % 8]; x.fillRect(350 + k * 38, 62, 26, 8); } for (let k = 0; k < 6; k++) for (const m of [-1, 1]) K.curve(`M${512 + m * (230 + k * 34)} ${90 - k * 6} q${m * 26} 46 0 ${100 + k * 12}`, '#ffffff', 8); },
  (K, r) => { // hands holding a heart
    const { x } = K; x.fillStyle = '#2fd0c0'; x.fillRect(0, 0, 1024, 256); for (let k = 0; k < 28; k++) { const a = (k * TAU) / 28; K.shape([[512, 128], [512 + Math.cos(a) * 700, 128 + Math.sin(a) * 700], [512 + Math.cos(a + 0.11) * 700, 128 + Math.sin(a + 0.11) * 700]], '#ffe14a'); } K.curve('M512 226 C380 150 396 40 470 44 C500 46 510 70 512 84 C514 70 524 46 554 44 C628 40 644 150 512 226', '#ffffff', 10, '#ff2f6a'); for (const m of [-1, 1]) { x.save(); x.translate(512, 0); x.scale(m, 1); K.curve('M512 70 L250 84 C190 88 150 110 130 140 L150 152 L200 134 L120 190 L136 204 L210 160 L140 224 L160 236 L236 178 L200 236 L222 244 L280 190 L512 190 Z', '#3a1530', 6, m < 0 ? '#8a4a2a' : '#ffb88a'); for (let k = 0; k < 4; k++) { x.fillStyle = HOT[(k + 2) % 8]; x.fillRect(330 + k * 40, 74, 22, 116); } x.restore(); } },
];
export function muralSheet(sc, rects, jobs) {
  const { x, c, t } = sheet(sc.hi ? 2048 : 1024, sc.hi ? 2048 : 1024), k = c.width / 2048, K = kitOf(x), r = rng(612);
  t.colorSpace = THREE.SRGBColorSpace; x.scale(k, k);
  MURAL.forEach((fn, i) => {
    const a = (i % 2) * 1024, b = (i >> 1) * 256;
    rects[mural(i)] = new THREE.Vector4((a + 3) / 2048, 1 - (b + 253) / 2048, 1018 / 2048, 250 / 2048);
    jobs.push(() => { x.save(); x.beginPath(); x.rect(a, b, 1024, 256); x.clip(); x.translate(a, b); fn(K, r); x.restore(); });
  });
  jobs.push(() => { t.needsUpdate = true; });
  return t;
}
/** Every number that has no picture yet shows picture 0. */
export function fillRects(rects, n = 80) { for (let i = 0; i < n; i++) rects[i] ||= rects[0] || new THREE.Vector4(0, 0, 1, 1); return rects; }
