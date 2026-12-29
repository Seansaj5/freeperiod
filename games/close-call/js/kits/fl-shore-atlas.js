// Painted signs, murals and flags of Fort Lauderdale Beach, one picture. Every name on it is made up.
// CELLS holds where each picture is, [u0, v0, u1, v1]; it is worked out without a canvas, so tests can build without painting.
import * as THREE from 'three';
import { rng } from '../util.js';

const SIZE = 1024, boxes = {};
export const CELLS = {};
const cell = (name, x, y, w, h, i = 1.5) => { boxes[name] = [x, y, w, h]; CELLS[name] = [(x + i) / SIZE, 1 - (y + h - i) / SIZE, (x + w - i) / SIZE, 1 - (y + i) / SIZE]; };
// words, second line, style, colour of the letters, ground
const N = 'neon', B = 'board', S = 'script', D = 'box';
export const SIGNS = {
  surf: ['SALT & SWELL', 'SURF · SKATE · SUP', B, '#ffffff', '#177f95'], surf2: ['BRINE BROS.', 'BOARDS SINCE 1968', B, '#ffe08a', '#c8452f'], lazy: ['THE LAZY ANCHOR', '', N, '#ff5f9e', '#58e6ff'], mango: ["MANGO MARGE'S", 'CEVICHE · RUM · SUNSETS', N, '#ffc04a', '#ff5a7a'],
  slice: ['PELICAN SLICE', 'PIZZA BY THE BEACH', D, '#d8312a', '#fff3dc'], low: ['LOW TIDE COFFEE', '', S, '#12303a', '#f4ead4'], shell: ['SHELL SHACK', 'GIFTS · HATS · SUNSCREEN', B, '#fff', '#e0761f'], scuba: ['SUNFISH SCUBA', 'DIVES DAILY 8 & 1', D, '#fff', '#1c5fa8'],
  bent: ['THE BENT PALM', 'OPEN AIR · OPEN LATE', N, '#6dffb0', '#ffc04a'], deck: ['DECK SEVENTEEN', 'oysters & champagne', S, '#ffffff', '#1a2c3e'], market: ['BEACH MARKET', 'FRUIT · JUICE · BAKERY', B, '#fff7e0', '#2f7a4a'], scoop: ['TWO SCOOPS', '', S, '#d63a78', '#fff'],
  motel: ['SANDPEBBLE', 'MOTEL · POOL · A/C', N, '#7fe8ff', '#ff5fae'], motel2: ['JOLLY PELICAN', 'MOTEL', N, '#ffc04a', '#58e6ff'], motel3: ['SEA GRAPE INN', 'ROOMS BY THE SEA', N, '#8affc0', '#ff7a5a'], tide: ['TIDEMARK', 'BEACH HOTEL', D, '#12303a', '#e9dfcc'],
  mar: ['MAR LINDA', 'RESORT & SPA', D, '#8a3a5a', '#f4e8dc'], savara: ['SAVARA', 'RESIDENCES', D, '#3a3128', '#e8dcc4'], park: ['SEAGRAPE HAMMOCK', 'STATE PARK', B, '#ffe8b0', '#5a3f28'], marina: ['LANTERN KEY', 'MARINA · FUEL · ICE', D, '#fff', '#17486f'],
  rent: ['CHAIRS · BOARDS', '', B, '#fff', '#1f7f9a'], hut: ['PARASAIL $75', '', B, '#1b2430', '#ffd23a'], tacos: ['TACO CURRENT', '', N, '#ff7a3a', '#ffe08a'], tees: ['3 TEES $15', '', D, '#111', '#ffe14a'],
};
Object.keys(SIGNS).forEach((k, i) => cell(k, (i % 4) * 256, Math.floor(i / 4) * 64, 256, 64));
['wave', 'pelican', 'turtle', 'sunrise'].forEach((k, i) => cell(k, (i % 2) * 512, 384 + (i >> 1) * 256, 512, 256));
['flagA', 'flagB', 'flagC', 'flagD'].forEach((k, i) => cell(k, i * 64, 896, 64, 128));
['menu', 'no', 'warn'].forEach((k, i) => cell(k, 256 + i * 128, 896, 128, 128));

export function paintAtlas(scale = 1) {
  const can = document.createElement('canvas'); can.width = can.height = SIZE * scale; const x = can.getContext('2d'), r = rng(612); x.scale(scale, scale); x.fillStyle = '#d8d0c2'; x.fillRect(0, 0, SIZE, SIZE); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  const into = (k, fn) => { const [a, b, w, h] = boxes[k]; x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.translate(a, b); fn(w, h); x.restore(); };
  const rect = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); }, text = (s, a, b, f, c, m) => { x.font = f; x.fillStyle = c; x.fillText(s, a, b, m); }, poly = (c, P) => { x.fillStyle = c; x.beginPath(); P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
  const glow = (c, k, fn) => { x.shadowColor = c; x.shadowBlur = k * scale; fn(); x.shadowBlur = 0; };
  for (const k in SIGNS) into(k, (w, h) => {
    const [a, b, st, c, g] = SIGNS[k], y = b ? h * 0.42 : h * 0.54;
    if (st === N) { rect('#141021', 0, 0, w, h); glow(g, 8, () => { x.strokeStyle = g; x.lineWidth = 2.4; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, 10); x.stroke(); }); glow(c, 10, () => text(a, w / 2, y, "italic 800 30px 'Outfit', sans-serif", c, w - 26)); x.globalAlpha = 0.7; text(a, w / 2, y, "italic 800 30px 'Outfit', sans-serif", '#fff', w - 26); x.globalAlpha = 1; if (b) text(b, w / 2, h * 0.8, "700 11px 'Outfit', sans-serif", g, w - 40); return; }
    rect(g, 0, 0, w, h);
    if (st === D) { x.strokeStyle = c; x.lineWidth = 2; x.strokeRect(4, 4, w - 8, h - 8); } else if (st === B) for (let i = 0; i < 30; i++) { x.globalAlpha = 0.06; rect(r() < 0.5 ? '#000' : '#fff', r() * w, r() * h, 20 + r() * 60, 1 + r() * 2); x.globalAlpha = 1; }
    text(a, w / 2, y, st === S ? "italic 700 34px 'Brush Script MT', 'Snell Roundhand', Georgia, serif" : st === D ? "700 27px 'Outfit', sans-serif" : "400 25px 'Bungee', Impact, sans-serif", c, w - 24); if (b) text(b, w / 2, h * 0.79, `${st === S ? 'italic ' : ''}600 12px 'Outfit', sans-serif`, c, w - 40);
  });
  const sky = (w, h, a, b) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, w, h); };
  const swell = (c, w, h, y, k, p, amp) => { const P = [[0, h]]; for (let i = 0; i <= 40; i++) P.push([(w * i) / 40, y + Math.sin((i / 40) * k + p) * amp]); P.push([w, h]); poly(c, P); };
  into('wave', (w, h) => { sky(w, h, '#f7d9a0', '#f2a07a'); x.fillStyle = '#fff3cf'; x.beginPath(); x.arc(380, 90, 44, 0, 7); x.fill(); ['#7fd3d0', '#3fb0bd', '#1f86a0', '#155f80', '#0f3f5e'].forEach((c, i) => swell(c, w, h, 110 + i * 28, 7 + i, i * 1.3, 22 - i * 2)); x.strokeStyle = '#fff'; x.lineWidth = 7; x.beginPath(); x.moveTo(40, 190); x.bezierCurveTo(90, 60, 210, 50, 236, 116); x.bezierCurveTo(250, 160, 190, 170, 184, 136); x.stroke(); });
  into('pelican', (w, h) => { sky(w, h, '#8fd8e6', '#e8f6ee'); swell('#2f9fa6', w, h, 206, 9, 0, 8); poly('#fdf6e6', [[150, 200], [170, 110], [250, 70], [300, 90], [290, 150], [230, 205]]); poly('#7a5a48', [[170, 120], [280, 100], [330, 170], [220, 170]]); poly('#f0a03a', [[296, 74], [420, 104], [300, 112]]); x.fillStyle = '#fdf6e6'; x.beginPath(); x.arc(290, 82, 24, 0, 7); x.fill(); x.fillStyle = '#1b2430'; x.beginPath(); x.arc(298, 77, 4.5, 0, 7); x.fill(); rect('#7a5a40', 180, 200, 60, 56); });
  into('turtle', (w, h) => { sky(w, h, '#1f8fb0', '#0d4a6e'); for (let i = 0; i < 9; i++) { x.globalAlpha = 0.1; poly('#fff', [[60 * i - 40, 0], [60 * i, 0], [60 * i + 90, h], [60 * i + 20, h]]); } x.globalAlpha = 1; x.fillStyle = '#5f8f5a'; x.beginPath(); x.ellipse(256, 130, 92, 62, -0.2, 0, 7); x.fill(); x.strokeStyle = '#c8d89a'; x.lineWidth = 5; for (const a of [-50, 0, 50]) { x.beginPath(); x.moveTo(256 + a, 78); x.lineTo(256 + a * 1.2, 182); x.stroke(); } for (const [a, b, c, d] of [[180, 96, 90, 50], [190, 170, 120, 220], [320, 90, 400, 36], [330, 160, 390, 196]]) poly('#7aa86a', [[a, b], [c, d], [a + 26, b + 16]]); x.fillStyle = '#7aa86a'; x.beginPath(); x.ellipse(362, 116, 30, 20, -0.3, 0, 7); x.fill(); });
  into('sunrise', (w, h) => { sky(w, h, '#ff8f6b', '#ffd98a'); for (let i = 0; i < 14; i++) { const a = Math.PI + (i / 14) * Math.PI; poly(i % 2 ? '#ffb45a' : '#ff9a5f', [[256, 190], [256 + Math.cos(a) * 420, 190 + Math.sin(a) * 420], [256 + Math.cos(a + 0.224) * 420, 190 + Math.sin(a + 0.224) * 420]]); } x.fillStyle = '#fff3cf'; x.beginPath(); x.arc(256, 190, 66, Math.PI, 0); x.fill(); swell('#1f86a0', w, h, 192, 12, 0, 5); text('GREETINGS FROM', 256, 40, "700 20px 'Outfit', sans-serif", '#fff', 400); text('THE BEACH', 256, 76, "400 44px 'Bungee', Impact, sans-serif", '#fff', 420); });
  [['#1f86a0', '#fff', 'BEACH'], ['#f08a5a', '#fff', 'SURF'], ['#f4ead4', '#1f5f80', 'SAIL'], ['#2f9f8a', '#fff', 'SHORE']].forEach(([g, c, t], i) => into('flag' + 'ABCD'[i], (w, h) => { rect(g, 0, 0, w, h); x.strokeStyle = c; x.lineWidth = 4; x.beginPath(); for (let k = 0; k < 3; k++) { x.moveTo(8, 26 + k * 12); x.bezierCurveTo(22, 14 + k * 12, 38, 40 + k * 12, 56, 26 + k * 12); } x.stroke(); x.save(); x.translate(w / 2, 90); text(t, 0, 0, "800 16px 'Outfit', sans-serif", c, 54); x.restore(); }));
  into('menu', (w, h) => { rect('#22282a', 0, 0, w, h); x.strokeStyle = '#9a6a42'; x.lineWidth = 7; x.strokeRect(0, 0, w, h); text('TODAY', 64, 22, "700 17px 'Outfit', sans-serif", '#ffd98a', 100); for (let i = 0; i < 6; i++) { rect('#e8e4da', 16, 42 + i * 13, 44 + r() * 26, 3); rect('#e8e4da', 100, 42 + i * 13, 12, 3); } });
  into('no', (w, h) => { rect('#f4f4f0', 0, 0, w, h); rect('#1f6fb0', 0, 0, w, 30); text('BEACH RULES', 64, 16, "800 14px 'Outfit', sans-serif", '#fff', 110); for (let i = 0; i < 6; i++) { x.strokeStyle = '#d8312a'; x.lineWidth = 3; x.beginPath(); x.arc(24 + (i % 3) * 40, 56 + (i > 2 ? 42 : 0), 14, 0, 7); x.stroke(); } });
  into('warn', (w, h) => { rect('#1d8a4a', 0, 0, w, h); text('WATER', 64, 34, "800 20px 'Outfit', sans-serif", '#fff', 110); text('82°F', 64, 66, "800 34px 'Outfit', sans-serif", '#fff', 110); text('GREEN FLAG', 64, 102, "700 14px 'Outfit', sans-serif", '#fff', 110); });
  const t = new THREE.CanvasTexture(can); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t;
}
