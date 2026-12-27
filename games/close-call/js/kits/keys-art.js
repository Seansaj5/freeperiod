// Every sign, flag, mural and cut-out trim of the Keys kit, painted once into one texture. All names are made up.
import * as THREE from 'three';
import { rng } from '../util.js';
import { K } from './keys-build.js';

const SIZE = 2048, COL = 512;
const SCRIPT = 'italic 900 {}px "Brush Script MT", "Snell Roundhand", "Segoe Script", Georgia, cursive', FAT = '900 {}px Impact, "Arial Black", "Helvetica Neue", system-ui, sans-serif', SLAB = '900 {}px Rockwell, Georgia, serif', PLAIN = '800 {}px "Trebuchet MS", system-ui, sans-serif';

export const BARS = ['The Tipsy Heron', 'Rum & Rigging', 'Cap’n Conch', 'Sundown Social', 'The Lazy Iguana', 'Hurricane Hank’s', 'Coral Lounge', 'Barnacle Betty'];
const SHOPS = ['KEY LIME PIE', 'CONCH FRITTERS', 'ISLAND CIGARS', 'SCOOTER HIRE', 'SEA SHELLS', 'CAFE CUBANO', 'FLIP FLOP HUT', 'RUM CAKES'];
const MOTELS = [['Coral Sands', 'MOTEL', '#ff5fa8', '#48f0ff'], ['Blue Lagoon', 'MOTOR LODGE', '#49c8ff', '#ffd45a'], ['Sandpiper', 'INN · POOL', '#ffb03a', '#ff5f8a'], ['Palm Court', 'COTTAGES', '#5dffa8', '#ff74d0']];
const NEONS = ['#ff4fa3', '#3fe9ff', '#ffc93c', '#ff6a4a', '#7dff8f', '#c78bff', '#49b6ff', '#ff83c4'];

export class Art {
  constructor(ctx) {
    const c = document.createElement('canvas'), k = ctx.hi ? 1 : 0.5;
    c.width = c.height = SIZE * k;
    this.x = c.getContext('2d'); this.x.scale(k, k); this.x.lineJoin = 'round'; this.x.lineCap = 'round';
    this.at = {}; this.col = [0, 0, 0, 0]; this.shelf = [];
    this.paint();
    this.tex = ctx.tex(new THREE.CanvasTexture(c)); this.tex.anisotropy = ctx.hi ? 8 : 2;
  }
  /** Room for `rows` pictures of w x h under each other; draw(x, i) paints each one with its own origin. */
  add(name, w, h, rows, draw) {
    const need = h * rows; let s = this.shelf.find((q) => q.h === need && q.x + w <= COL);
    if (!s) { let c = 0; for (let i = 1; i < 4; i++) if (this.col[i] < this.col[c]) c = i; s = { c, y: this.col[c], h: need, x: 0 }; this.col[c] += need; this.shelf.push(s); if (this.col[c] > SIZE) console.warn('keys art: no room for', name); }
    const X = s.c * COL + s.x, Y = s.y, x = this.x; s.x += w;
    for (let i = 0; i < rows; i++) { x.save(); x.translate(X, Y + i * h); x.beginPath(); x.rect(0, 0, w, h); x.clip(); draw(x, i, w, h); x.restore(); }
    this.at[name] = { uv: [(X + 1) / SIZE, 1 - (Y + h - 1) / SIZE, (X + w - 1) / SIZE, 1 - (Y + 1) / SIZE], step: rows > 1 ? h / SIZE : 0 };
  }
  uv(name, row = 0) { const { uv, step } = this.at[name]; return row ? [uv[0], uv[1] - row * step, uv[2], uv[3] - row * step] : uv; }
  /** fx for a picture. vary: each copy picks its own row (the v of Stock.put). */
  fx(name, kind = K.pic, glow = 0, vary = false, tint = 0) { return [glow, tint, kind, vary ? this.at[name].step : 0]; }

  fit(text, font, size, max) { const x = this.x; do x.font = font.replace('{}', size); while (x.measureText(text).width > max && (size -= 3) > 10); return size; }
  tube(text, px, py, font, size, max, color, w = 5) { // neon lettering
    const x = this.x; this.fit(text, font, size, max); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.shadowColor = color; x.shadowBlur = 16; x.strokeStyle = color; x.lineWidth = w; x.strokeText(text, px, py); x.shadowBlur = 0; x.fillStyle = '#fff4ee'; x.fillText(text, px, py);
  }
  text(t, px, py, font, size, max, color, line = null, lw = 6) {
    const x = this.x; this.fit(t, font, size, max); x.textAlign = 'center'; x.textBaseline = 'middle'; if (line) { x.strokeStyle = line; x.lineWidth = lw; x.strokeText(t, px, py); } x.fillStyle = color; x.fillText(t, px, py);
  }
  sunset(x, w, h, a = '#ff5f7e', b = '#ffc46b', sea = '#1c7f96') {
    const g = x.createLinearGradient(0, 0, 0, h * 0.7); g.addColorStop(0, '#5b2a86'); g.addColorStop(0.5, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fff1b8'; x.beginPath(); x.arc(w * 0.72, h * 0.62, h * 0.2, 0, 7); x.fill(); x.fillStyle = sea; x.fillRect(0, h * 0.68, w, h); x.fillStyle = '#ffd99a88'; for (let i = 0; i < 6; i++) x.fillRect(w * 0.72 - 40 + i * 5, h * (0.71 + i * 0.045), 80 - i * 10, 3);
  }
  leaf(x, px, py, n, r, color) { x.strokeStyle = color; for (let i = 0; i < n; i++) { const a = -2.9 + (i / (n - 1)) * 2.6; x.lineWidth = r * 0.09; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * r * 0.6, py + Math.sin(a) * r * 0.7 - r * 0.2, px + Math.cos(a) * r, py + Math.sin(a) * r * 0.7 + r * 0.12); x.stroke(); } }

  paint() {
    this.add('ads', 512, 256, 6, (x, i, w, h) => {
      if (i === 0) { this.sunset(x, w, h); this.text('SUNSET SAILS', 180, 78, FAT, 70, 310, '#fff', '#5b2a86'); this.text('two masts, one bar', 170, 132, PLAIN, 28, 290, '#ffe9c9'); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(400, 190); x.lineTo(400, 60); x.lineTo(470, 180); x.fill(); x.beginPath(); x.moveTo(392, 180); x.lineTo(392, 80); x.lineTo(345, 180); x.fill(); x.fillStyle = '#7a3b2a'; x.fillRect(345, 190, 125, 14); }
      if (i === 1) { x.fillStyle = '#ffe26b'; x.fillRect(0, 0, w, h); x.fillStyle = '#ff5b4a'; x.beginPath(); x.moveTo(w, 0); x.lineTo(w, h); x.lineTo(300, h); x.lineTo(380, 0); x.fill(); this.text('GIANT', 160, 62, FAT, 82, 260, '#c8281e', '#fff'); this.text('LOBSTER', 165, 138, FAT, 82, 290, '#c8281e', '#fff'); this.text('you can’t miss him', 160, 206, PLAIN, 30, 270, '#223'); x.fillStyle = '#fff2c4'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(435 + s * 34, 90, 20, 36, s * 0.5, 0, 7); x.fill(); } x.fillRect(420, 110, 30, 110); }
      if (i === 2) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#49dfe0'); g.addColorStop(1, '#063d6b'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let k = 0; k < 14; k++) { x.fillStyle = NEONS[k % 8]; const px = 40 + k * 34, py = 170 + 50 * Math.sin(k * 2.1); x.beginPath(); x.ellipse(px, py, 16, 9, 0, 0, 7); x.moveTo(px - 14, py); x.lineTo(px - 28, py - 9); x.lineTo(px - 28, py + 9); x.fill(); } this.text('SNORKEL THE REEF', 256, 70, FAT, 66, 470, '#fff', '#0b4a78'); this.text('glass-bottom boats · mile 4', 256, 118, PLAIN, 27, 420, '#eaffff'); }
      if (i === 3) { x.fillStyle = '#10273a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ff5fa8'; x.lineWidth = 7; x.strokeRect(12, 12, w - 24, h - 24); this.tube('Last Rum', 256, 92, SCRIPT, 110, 440, '#ff5fa8'); this.tube('FOR SEVEN MILES', 256, 188, FAT, 48, 430, '#46eaff', 4); }
      if (i === 4) { x.fillStyle = '#f7f1df'; x.fillRect(0, 0, w, h); x.fillStyle = '#7fc24a'; x.fillRect(0, 196, w, 60); x.fillStyle = '#d8ec8a'; x.beginPath(); x.moveTo(330, 180); x.lineTo(490, 150); x.lineTo(470, 90); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(330, 180); x.lineTo(470, 90); x.lineTo(440, 60); x.fill(); x.fillStyle = '#c98a4a'; x.fillRect(332, 180, 150, 10); this.text('AUNT FLO’S', 180, 66, SLAB, 48, 300, '#2f7a4a'); this.text('KEY LIME PIE', 180, 128, FAT, 62, 310, '#3f8f3c'); this.text('worth the U-turn', 256, 226, PLAIN, 34, 400, '#fff'); }
      if (i === 5) { this.sunset(x, w, h, '#ff8a5a', '#ffe08a', '#12606f'); x.fillStyle = '#17384a'; this.leaf(x, 80, 240, 9, 150, '#17384a'); this.leaf(x, 470, 250, 9, 120, '#17384a'); this.text('PELICAN CAY', 270, 84, FAT, 74, 400, '#fff', '#c24b5a'); this.text('rooms on the water', 270, 142, PLAIN, 32, 360, '#fff7e0'); }
    });
    this.add('bars', 512, 128, 8, (x, i, w, h) => { x.fillStyle = '#1b1024'; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, 26); x.fill(); x.strokeStyle = NEONS[(i + 1) % 8]; x.lineWidth = 6; x.beginPath(); x.roundRect(11, 11, w - 22, h - 22, 20); x.stroke(); this.tube(BARS[i], 256, 68, i % 3 === 1 ? FAT : SCRIPT, 80, 440, NEONS[i]); });
    this.add('shops', 512, 96, 8, (x, i, w, h) => { const c = ['#2f7a4a', '#d2503c', '#5b3a26', '#1f7f9c', '#e27aa0', '#8a3b2e', '#e0a030', '#4b3b8a'][i]; x.fillStyle = c; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff3d8'; x.lineWidth = 5; x.strokeRect(9, 9, w - 18, h - 18); this.text(SHOPS[i], 256, 51, i % 2 ? FAT : SLAB, 58, 450, '#fff6e2'); });
    this.add('motels', 512, 192, 4, (x, i, w, h) => { const [a, b, c, d] = MOTELS[i]; x.fillStyle = '#12142c'; x.fillRect(0, 0, w, h); this.tube(a, 256, 72, SCRIPT, 104, 460, c); this.tube(b, 256, 148, FAT, 46, 420, d, 3); });
    this.add('graffiti', 512, 192, 4, (x, i, w, h) => { // sprayed concrete
      const r = rng(900 + i), C = [['#ff3f8e', '#ffd23f', '#20c8e8'], ['#3fe07a', '#7a3fff', '#ffffff'], ['#ff7a2f', '#28e0d0', '#ffe25a'], ['#b04bff', '#ff5a5a', '#5affc0']][i];
      x.fillStyle = '#b9b2ab'; x.fillRect(0, 0, w, h); for (let k = 0; k < 40; k++) { x.fillStyle = `rgba(${60 + r() * 90},${60 + r() * 80},${70 + r() * 80},.16)`; x.fillRect(r() * w, r() * h, 20 + r() * 90, 10 + r() * 80); }
      for (let k = 0; k < 7; k++) { x.fillStyle = C[k % 3]; x.globalAlpha = 0.75; x.beginPath(); x.ellipse(r() * w, 40 + r() * h * 0.8, 30 + r() * 70, 24 + r() * 50, r() * 3, 0, 7); x.fill(); } x.globalAlpha = 1;
      const t = ['NEON', 'TIDE', 'SALTY', 'WAVES'][i]; x.save(); x.translate(256, 104); x.rotate(-0.05); x.transform(1, 0, -0.18, 1, 0, 0); this.fit(t, FAT, 170, 430); x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeStyle = '#17131f'; x.lineWidth = 22; x.strokeText(t, 0, 0); x.strokeStyle = '#fff'; x.lineWidth = 9; x.strokeText(t, 0, 0); const g = x.createLinearGradient(0, -70, 0, 70); g.addColorStop(0, C[0]); g.addColorStop(1, C[1]); x.fillStyle = g; x.fillText(t, 0, 0); x.restore();
      x.strokeStyle = C[2]; x.lineWidth = 5; for (let k = 0; k < 4; k++) { const px = r() * w; x.beginPath(); x.moveTo(px, 150); x.bezierCurveTo(px + 40, 110, px + 60, 190, px + 100, 140); x.stroke(); }
    });
    this.add('mural', 512, 256, 1, (x, i, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5fe0e0'); g.addColorStop(1, '#0a4d86'); x.fillStyle = g; x.fillRect(0, 0, w, h); // a turtle, a ray and a reef
      const r = rng(77); for (let k = 0; k < 30; k++) { x.fillStyle = ['#ff7a8a', '#ffb347', '#c86bd8', '#ff5f6b', '#f7d154'][k % 5]; x.beginPath(); x.ellipse(k * 18 + r() * 10, 250 - r() * 14, 16, 18 + r() * 34, 0, 0, 7); x.fill(); }
      x.fillStyle = '#2f7a4a'; for (const [a, b, c] of [[-70, -40, -0.6], [70, -30, 0.7], [-60, 46, 0.7], [62, 44, -0.6]]) { x.beginPath(); x.ellipse(200 + a, 110 + b, 46, 17, c, 0, 7); x.fill(); } x.beginPath(); x.ellipse(290, 100, 28, 20, 0, 0, 7); x.fill(); x.fillStyle = '#8fae3c'; x.beginPath(); x.ellipse(200, 110, 78, 56, 0, 0, 7); x.fill(); x.strokeStyle = '#4b6b26'; x.lineWidth = 6; for (const a of [-40, 0, 40]) { x.beginPath(); x.moveTo(200 + a, 62); x.lineTo(200 + a * 0.5, 158); x.stroke(); }
      x.fillStyle = '#ffd34a'; for (let k = 0; k < 9; k++) { const px = 350 + (k % 3) * 46 + r() * 16, py = 50 + (k / 3 | 0) * 40; x.beginPath(); x.ellipse(px, py, 15, 9, 0, 0, 7); x.moveTo(px - 12, py); x.lineTo(px - 24, py - 8); x.lineTo(px - 24, py + 8); x.fill(); } });
    this.add('dive', 256, 192, 1, (x, i, w, h) => { x.fillStyle = '#e8242c'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 46; x.lineCap = 'butt'; x.beginPath(); x.moveTo(-20, -15); x.lineTo(w + 20, h + 15); x.stroke(); x.lineCap = 'round'; });
    this.add('mile', 256, 192, 1, (x, i, w, h) => { x.fillStyle = '#0d6b45'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 7; x.beginPath(); x.roundRect(10, 10, w - 20, h - 20, 18); x.stroke(); this.text('MILE', 128, 58, PLAIN, 54, 200, '#fff'); this.text('0', 128, 132, PLAIN, 104, 200, '#fff'); });
    // cut-outs: anything left clear is not drawn
    this.add('lace', 256, 48, 1, (x, i, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, 9); for (let k = 0; k < 8; k++) { const px = k * 32 + 16; x.beginPath(); x.moveTo(px - 16, 6); x.quadraticCurveTo(px - 12, 26, px, 40); x.quadraticCurveTo(px + 12, 26, px + 16, 6); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(px, 19, 6, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; } });
    this.add('rail', 256, 48, 1, (x, i, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, 7); x.fillRect(0, 40, w, 6); for (let k = 0; k < 16; k++) x.fillRect(k * 16 + 4, 0, 6, h); });
    this.add('picket', 256, 96, 1, (x, i, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 34, w, 9); x.fillRect(0, 70, w, 9); for (let k = 0; k < 10; k++) { const px = k * 25.6 + 5; x.beginPath(); x.moveTo(px, h); x.lineTo(px, 14); x.lineTo(px + 8, 2); x.lineTo(px + 16, 14); x.lineTo(px + 16, h); x.fill(); } });
    this.add('mesh', 256, 96, 1, (x, i, w, h) => { x.strokeStyle = '#fff'; x.lineWidth = 4; for (let k = -6; k < 20; k++) { x.beginPath(); x.moveTo(k * 16, h); x.lineTo(k * 16 + 96, 0); x.moveTo(k * 16, 0); x.lineTo(k * 16 + 96, h); x.stroke(); } x.fillStyle = '#fff'; x.fillRect(0, 0, w, 7); });
    this.add('truss', 256, 192, 1, (x, i, w, h) => { x.strokeStyle = '#fff'; x.lineWidth = 22; x.strokeRect(6, 11, w - 12, h - 22); x.lineWidth = 15; x.beginPath(); x.moveTo(8, h - 14); x.lineTo(128, 14); x.lineTo(w - 8, h - 14); x.moveTo(128, 10); x.lineTo(128, h); x.stroke(); });
    const board = (name, w, h, bg, lines, edge = '#fff') => this.add(name, w, h, 1, (x) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); if (edge) { x.strokeStyle = edge; x.lineWidth = 6; x.strokeRect(9, 9, w - 18, h - 18); } for (const [t, y, f, s, c] of lines) this.text(t, w / 2, y, f, s, w - 44, c); });
    const neon = (name, w, h, lines, edge) => this.add(name, w, h, 1, (x) => { x.fillStyle = '#160f26'; x.fillRect(0, 0, w, h); if (edge) { x.strokeStyle = edge; x.lineWidth = 6; x.strokeRect(10, 10, w - 20, h - 20); } for (const [t, y, f, s, c] of lines) this.tube(t, w / 2, y, f, s, w - 50, c, 4); });
    board('buoy', 256, 192, '#f4efe2', [['THE VERY END', 40, FAT, 36, '#c22a2a'], ['OF THE ROAD', 82, FAT, 36, '#c22a2a'], ['next stop', 122, PLAIN, 22, '#223'], ['OPEN SEA', 158, FAT, 38, '#15507a']], null);
    neon('cinema', 512, 128, [['CORAL PALACE', 66, FAT, 84, '#ff5fa8']], '#ffd45a');
    board('marquee', 512, 96, '#fff6de', [['TONIGHT · NIGHT TIDE', 34, FAT, 34, '#c22a4a'], ['& THE LAST MARLIN', 70, FAT, 30, '#223']], '#c22a4a');
    board('seaplanes', 512, 96, '#ffc93c', [['BAYSIDE SEAPLANES', 50, FAT, 58, '#123a5c']], '#123a5c');
    board('rescue', 512, 96, '#f7f7f5', [['HARBOUR RESCUE', 50, FAT, 60, '#d2301e']], null);
    board('bait', 256, 192, '#e9dcc0', [['BAIT', 52, FAT, 76, '#b02a20'], ['ICE · BEER', 112, FAT, 44, '#1d5f7c'], ['& ADVICE', 156, SLAB, 32, '#3b2c20']], '#7a5a3c');
    neon('fuel', 256, 192, [['SUNSET', 62, SCRIPT, 80, '#ff6a4a'], ['FUEL', 140, FAT, 60, '#46eaff']], '#ffc93c');
    neon('dolphins', 512, 128, [['Dolphin Lagoon', 66, SCRIPT, 92, '#46eaff']], '#ff5fa8');
    board('trailer', 512, 96, '#6cc9bd', [['PELICAN PALMS PARK', 50, SLAB, 50, '#fff8e6']]);
    neon('stay', 256, 48, [['VACANCY', 25, FAT, 38, '#ff4a4a']], null);
    board('dock', 512, 96, '#17476b', [['MARINA · CHARTERS', 50, SLAB, 50, '#fff3d0']]);
    board('air', 256, 96, '#f3efe4', [['AIRSTRIP', 36, FAT, 44, '#1b4a72'], ['fly the keys', 72, PLAIN, 24, '#d2503c']], '#1b4a72');
    board('menu', 256, 192, '#22332c', [['TODAY', 34, SCRIPT, 44, '#ffe9a8'], ['snapper', 78, PLAIN, 30, '#fff'], ['conch chowder', 114, PLAIN, 30, '#fff'], ['cold beer', 150, PLAIN, 30, '#ffb3a0']], '#8a6a44');
    board('villas', 512, 96, '#12353a', [['Isla Serena', 50, SCRIPT, 70, '#ffe6b0']], '#d9b36a');
    board('pinch', 512, 96, '#1d3560', [['BIG PINCH', 50, FAT, 66, '#ffd45a']], '#ffd45a');
    board('ship', 512, 48, '#ffffff', [['FLAMINGO STAR', 26, FAT, 42, '#c2286a']], null);
    this.add('clock', 128, 96, 1, (x, i, w, h) => { x.fillStyle = '#fff7e2'; x.beginPath(); x.arc(64, 48, 45, 0, 7); x.fill(); x.strokeStyle = '#1b2c3c'; x.lineWidth = 6; x.stroke(); x.beginPath(); x.moveTo(64, 48); x.lineTo(64, 16); x.moveTo(64, 48); x.lineTo(86, 60); x.stroke(); });
    this.add('anchor', 128, 96, 1, (x) => { x.strokeStyle = '#fff'; x.lineWidth = 9; x.beginPath(); x.arc(64, 16, 8, 0, 7); x.moveTo(64, 26); x.lineTo(64, 84); x.moveTo(42, 38); x.lineTo(86, 38); x.moveTo(28, 58); x.quadraticCurveTo(36, 84, 64, 85); x.quadraticCurveTo(92, 84, 100, 58); x.stroke(); });
    this.add('fern', 256, 192, 1, (x, i, w, h) => { const r = rng(5); for (let k = 0; k < 15; k++) { const a = -2.95 + (k / 14) * 2.75, L = 90 + r() * 40, ex = 128 + Math.cos(a) * L * 1.05, ey = 188 + Math.sin(a) * L * 1.25; x.strokeStyle = k % 2 ? '#8fc26a' : '#5f9a4a'; x.lineWidth = 5; x.beginPath(); x.moveTo(128, 192); x.quadraticCurveTo(128 + (ex - 128) * 0.4, 188 + (ey - 188) * 0.85, ex, ey); x.stroke(); for (let q = 0.25; q < 1; q += 0.11) { const px = 128 + (ex - 128) * q, py = 188 + (ey - 188) * (q * (1.35 - 0.35 * q)); x.lineWidth = 7 * (1.15 - q); x.beginPath(); x.moveTo(px - 11 * (1.1 - q), py - 5); x.lineTo(px, py); x.lineTo(px + 11 * (1.1 - q), py - 5); x.stroke(); } } });
    this.add('blades', 256, 192, 1, (x) => { const r = rng(8); for (let k = 0; k < 34; k++) { const px = 40 + r() * 176, L = 90 + r() * 95, b = (r() - 0.5) * 110; x.fillStyle = ['#c9c07a', '#9db45e', '#7f9f4c', '#e0cf94'][k % 4]; x.beginPath(); x.moveTo(px - 4, 192); x.quadraticCurveTo(px + b * 0.3 - 2, 192 - L * 0.6, px + b, 192 - L); x.quadraticCurveTo(px + b * 0.3 + 5, 192 - L * 0.55, px + 5, 192); x.fill(); } });
    this.add('bloom', 256, 192, 1, (x) => { const r = rng(12); for (let k = 0; k < 70; k++) { const px = 20 + r() * 216, py = 60 + r() * 130, s = Math.hypot(px - 128, (py - 150) * 1.1); if (s > 118) continue; x.fillStyle = ['#3f7f3c', '#5a9a48', '#2f6a34'][k % 3]; x.beginPath(); x.ellipse(px, py, 15, 9, r() * 3, 0, 7); x.fill(); } for (let k = 0; k < 46; k++) { const px = 24 + r() * 208, py = 56 + r() * 110; if (Math.hypot(px - 128, (py - 140) * 1.2) > 104) continue; x.fillStyle = k % 4 ? '#ffffff' : '#fff0c0'; x.beginPath(); x.arc(px, py, 5 + r() * 5, 0, 7); x.fill(); } });
  }
}
