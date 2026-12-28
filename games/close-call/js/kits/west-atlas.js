// The one picture every western district shares: shop signs, murals, shop windows, billboards and hand-painted boards.
// Every name on it is made up. CELLS holds where each picture is, [u0, v0, u1, v1]; it is worked out without a canvas,
// so models can be built before (or without) painting.
import * as THREE from 'three';
import { rng } from '../util.js';

const SIZE = 2048, INK = '#1d1626';
export const CELLS = {};
const boxes = {}; // name -> [x, y, w, h] in pixels
const cell = (name, x, y, w, h, inset = 2) => { boxes[name] = [x, y, w, h]; CELLS[name] = [(x + inset) / SIZE, 1 - (y + h - inset) / SIZE, (x + w - inset) / SIZE, 1 - (y + inset) / SIZE]; };

// [words, second line, style, colour, colour 2]. style: board, neon, box, script, deco
const P = 'board', N = 'neon', B = 'box', S = 'script', D = 'deco';
export const SIGNS = {
  havana: [['LA PALOMITA', 'cafetería', S, '#c8202f', '#fff4d8'], ['El Trigal', 'PANADERÍA · DULCERÍA', S, '#7a3b12', '#ffd98a'], ['DON RAMIRO', 'TABACOS A MANO', D, '#f6c65a', '#4a1f16'], ['BURBUJAS', 'LAVANDERÍA 24 HORAS', B, '#0b6fb8', '#dff6ff'],
    ['EL GALLO DORADO', 'cocina criolla', N, '#ffd23a', '#ff3b5c'], ['Lucero', 'JOYERÍA', N, '#6ff2ff', '#ff6fd0'], ['DISCOS GUAGUANCÓ', 'vinilo · cassette', P, '#ffef9a', '#0f7a6c'], ['BARBERÍA CHÉVERE', 'cortes $12', P, '#ffffff', '#1f3f9a'],
    ['LA ESQUINA', 'VÍVERES · HIELO · LOTERÍA', B, '#0d8a4c', '#f2fff4'], ['MI TIERRA', 'FRUTAS · VIANDAS · JUGOS', P, '#fff2c0', '#1c7a3c'], ['Coco Frío', 'HELADERÍA', S, '#e2428c', '#d8fff6'], ['CLUB CAIMÁN', 'SALSA HASTA LAS 5', N, '#5dff9a', '#ff2f9e'],
    ['Mueblería Bahía', 'crédito fácil', P, '#fff', '#c2591c'], ['MALECÓN', 'RESTAURANTE', N, '#2fe6ff', '#ff8a3a'], ['BOTÁNICA LUZ Y MAR', 'velas · santos · hierbas', P, '#ffe08a', '#6a2a8c'], ['FLORES AMAPOLA', '', S, '#ff4f79', '#fff'],
    ['CAFÉ COLAO', 'VENTANITA · 75¢', D, '#fff1d6', '#8a1f1f'], ['GUAYABERAS PALMAR', 'desde 1961', D, '#143a5a', '#fbe9c4'], ['SON Y RITMO', 'academia de baile', N, '#ff5ab8', '#ffd23a'], ['EL CLAVO', 'FERRETERÍA', P, '#ffd34a', '#20252f']],
  strip: [['TROPI MART', 'OPEN 24 HRS', B, '#d4152c', '#fff7e0'], ['COIN LAUNDRY', '', B, '#1267b0', '#e8f8ff'], ['NAIL PALACE', '', N, '#ff7ad0', '#b56bff'], ['PAWN & GOLD', 'CASH TODAY', B, '#ffd400', '#1a1a22'],
    ['DONUT LAGOON', '', S, '#ff5a9a', '#fff0d8'], ['BAIT · TACKLE · BEER', '', P, '#ffffff', '#0d5c63'], ['VIDEO LAGOON', 'RENT 2 GET 1', N, '#2fe6ff', '#ff2f9e'], ['LLANTAS TIRES', 'nuevas y usadas', P, '#ffdf3a', '#111418'], ['PELÍCANO', 'GAS · DIESEL · ICE', B, '#ff6a1a', '#fff'], ['WING COUNTER', '', N, '#ffb02a', '#ff3b2a']],
  air: [['AEROLUNA', 'AIRPORT HOTEL', N, '#8fe9ff', '#ff6fd0'], ['RUNWAY INN', 'VACANCY · POOL · TV', N, '#ff5a5a', '#ffd23a'], ['ZIPPY', 'RENT-A-CAR', B, '#fff', '#e01f4f'], ['SOLMAR', 'CAR RENTAL', B, '#10316b', '#ffc93a'], ['CARGOMAR', 'AIR FREIGHT', P, '#fff', '#14406e'],
    ['BAYSIDE INTL', 'DEPARTURES · SALIDAS', B, '#ffffff', '#10467a'], ['AERO FLAMINGO', '', P, '#e6186e', '#ffffff'], ['SUNBIRD', '', P, '#d84a00', '#ffffff'], ['CORALAIR', '', P, '#0a7f8c', '#ffffff'], ['TROPIJET', '', P, '#1c3f9e', '#ffffff']],
  wild: [["GATOR JACK'S", 'AIRBOAT TOURS', D, '#ffe14a', '#14532d'], ['CORAL KEEP', 'ONE MAN · 1100 TONS · NO CRANE', D, '#fff0d0', '#5a4632'], ['PALMS WHOLESALE', 'royals · coconuts · fan palms', P, '#fff', '#2d6b34'], ['REDLAND FRUIT CO.', 'fresh from the field', P, '#ffe8b0', '#8a3a1c'],
    ['FLAMINGO COURT', 'MOBILE HOMES', N, '#ff7fb6', '#5dffd8'], ['LUNA DRIVE-IN', '2 HITS · TONITE', N, '#ffe08a', '#ff3b8c'], ['HIALEAH', 'the city of progress', P, '#13547a', '#dff3f7'], ["CAPT. MOE'S", 'FROG LEGS · GATOR TAIL', P, '#ffd98a', '#6b2f16'], ['ORCHID BARN', '', S, '#b0318a', '#fff'], ['ICE COLD COCO', '', P, '#1c6b4a', '#fff6cf']],
};
const flat = Object.values(SIGNS).flat();
flat.forEach((_, i) => cell('sign' + i, (i % 5) * 384, Math.floor(i / 5) * 72, 384, 72));
/** The cells of one group of signs. */
export const signsOf = (group) => { const at = Object.keys(SIGNS).indexOf(group), first = Object.values(SIGNS).slice(0, at).reduce((n, g) => n + g.length, 0); return SIGNS[group].map((_, i) => CELLS['sign' + (first + i)]); };

cell('white', 1936, 8, 96, 80, 24);
cell('pave', 1920, 96, 128, 128, 1); cell('lot', 1920, 224, 128, 128, 1);
['win', 'win2', 'jal', 'door', 'french', 'shut'].forEach((n, i) => cell(n, 1920 + (i % 2) * 64, 352 + (i >> 1) * 64, 64, 64, 1));
cell('curtain', 1920, 544, 128, 128, 1); // airport and hotel glass
cell('field', 1920, 672, 128, 48, 1);
['rooster', 'sunset', 'domino', 'flowers', 'trumpet'].forEach((n, i) => cell(n, i * 384, 720, 384, 216));
export const BLADES = ['HOTEL', 'CAFE', 'SALSA', 'CINE', 'BAR', 'TACOS', 'DISCO', 'PIZZA', 'MOTEL', 'RUMBA', 'JUGOS', 'POLLO', 'LICOR', 'ABIERTO'];
BLADES.forEach((n, i) => cell('blade' + i, i * 64, 936, 64, 256));
const SHOPS = ['cakes', 'washers', 'cigars', 'dresses', 'barber', 'records', 'tables', 'grocer'];
SHOPS.forEach((n, i) => cell(n, 896 + (i % 4) * 256, 936 + (i >> 2) * 128, 256, 128));
cell('marquee', 0, 1192, 512, 160); cell('movies', 0, 1352, 512, 96); cell('screen', 512, 1192, 384, 256); cell('gator', 896, 1192, 512, 256);
['tail0', 'tail1', 'tail2', 'tail3'].forEach((n, i) => cell(n, 1408 + (i % 2) * 128, 1192 + (i >> 1) * 128, 128, 128));
cell('menu', 1664, 1192, 256, 128); cell('departures', 1664, 1320, 256, 128); cell('slats', 1920, 1192, 128, 256);
['ad0', 'ad1', 'ad2', 'ad3'].forEach((n, i) => cell(n, i * 512, 1448, 512, 256));
export const BOARDS = [['MANGOES', '3 for $2', '#e8501c'], ['U-PICK', 'STRAWBERRIES', '#c21a2e'], ['SWEET CORN', 'picked today', '#1f6b2c'], ['AVOCADOS', '$1 each', '#2c6a24'], ['COCO FRÍO', 'ice cold!', '#0c6c78'], ['BOILED', 'PEANUTS', '#7a3f16'], ['HONEY', 'wildflower', '#b86a00'], ['ORCHIDS', '1/4 mile →', '#8a2478'],
  ['KEY LIME', 'PIE', '#3c7a14'], ['TOMATOES', 'u-pick 50¢ lb', '#c4281c'], ['AIRBOAT', 'RIDES $20', '#c21a1a'], ['LIVE', 'GATORS', '#1f6b2c'], ['DO NOT FEED', 'THE GATORS', '#111'], ['LAST GAS', '30 MILES', '#b0331a'], ["GATOR JACK'S", '2 MI AHEAD', '#1c5a7a'], ['PANTHER', 'COUNTRY', '#5a3a1a']];
BOARDS.forEach((_, i) => cell('board' + i, (i % 8) * 256, 1704 + (i >> 3) * 128, 256, 128));
['stop', 'panther', 'gatorx', 'oneway', 'parking', 'ocho', 'speed', 'bus', 'fish', 'roof'].forEach((n, i) => cell(n, i * 88, 1960, 88, 88));

// ---------------------------------------------------------------- painting

/** Paint the atlas. scale: 1 = 2048 pixels, 0.5 = 1024 for slower machines. */
export function paintAtlas(scale = 1) {
  const can = document.createElement('canvas'); can.width = can.height = SIZE * scale;
  const x = can.getContext('2d'), r = rng(811); x.scale(scale, scale);
  x.fillStyle = '#2a2430'; x.fillRect(0, 0, SIZE, SIZE);
  x.textBaseline = 'middle'; x.lineJoin = 'round';
  const inCell = (name, fn) => { const [a, b, w, h] = boxes[name]; x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.translate(a, b); fn(w, h); x.restore(); };
  const rect = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  const text = (s, a, b, font, c, max, align = 'center') => { x.font = font; x.textAlign = align; x.fillStyle = c; x.fillText(s, a, b, max); };
  const blob = (c, a, b, w, h, t = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, w, h, t, 0, 7); x.fill(); };
  const poly = (c, pts) => { x.fillStyle = c; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.fill(); };
  const line = (c, w, pts) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); };
  const glow = (c, blur, fn) => { x.shadowColor = c; x.shadowBlur = blur * scale; fn(); x.shadowBlur = 0; };

  flat.forEach(([word, sub, style, c1, c2], i) => inCell('sign' + i, (w, h) => {
    const y = sub ? h * 0.42 : h * 0.54;
    if (style === N) {
      rect('#130d1c', 0, 0, w, h);
      glow(c2, 10, () => { x.strokeStyle = c2; x.lineWidth = 3; x.beginPath(); x.roundRect(6, 6, w - 12, h - 12, 12); x.stroke(); });
      glow(c1, 12, () => { text(word, w / 2, y, "italic 800 42px 'Outfit', sans-serif", c1, w - 44); x.globalAlpha = 0.85; text(word, w / 2, y, "italic 800 42px 'Outfit', sans-serif", '#fff', w - 44); x.globalAlpha = 1; if (sub) text(sub, w / 2, h * 0.79, "700 15px 'Outfit', sans-serif", c2, w - 60); });
    } else if (style === B) {
      rect(c2, 0, 0, w, h); rect(c1, 0, h - 8, w, 8); rect(c1, 0, 0, w, 4);
      text(word, w / 2, y, "400 36px 'Bungee', Impact, sans-serif", c1, w - 30); if (sub) text(sub, w / 2, h * 0.76, "700 14px 'Outfit', sans-serif", c1, w - 60);
    } else if (style === S) {
      rect(c2, 0, 0, w, h); x.strokeStyle = c1; x.lineWidth = 3; x.strokeRect(5, 5, w - 10, h - 10);
      text(word, w / 2, y, "italic 700 46px 'Brush Script MT', 'Snell Roundhand', Georgia, serif", c1, w - 40); if (sub) text(sub, w / 2, h * 0.8, "700 14px 'Outfit', sans-serif", c1, w - 70);
    } else if (style === D) {
      rect(c2, 0, 0, w, h); for (const k of [6, 11]) { x.strokeStyle = c1; x.lineWidth = 1.5; x.strokeRect(k, k, w - 2 * k, h - 2 * k); }
      text(word, w / 2, y, "700 36px Georgia, 'Times New Roman', serif", c1, w - 50); if (sub) text(sub, w / 2, h * 0.76, 'italic 15px Georgia, serif', c1, w - 60);
    } else {
      rect(c2, 0, 0, w, h); for (let k = 0; k < 40; k++) { x.globalAlpha = 0.06; rect(r() < 0.5 ? '#000' : '#fff', r() * w, r() * h, 30 + r() * 80, 1 + r() * 3); } x.globalAlpha = 1;
      text(word, w / 2 + 2, y + 2, "800 38px 'Outfit', sans-serif", 'rgba(0,0,0,.35)', w - 36); text(word, w / 2, y, "800 38px 'Outfit', sans-serif", c1, w - 36); if (sub) text(sub, w / 2, h * 0.79, "italic 600 16px 'Outfit', sans-serif", c1, w - 60);
    }
  }));

  { const [a, b, w, h] = boxes.white; rect('#fff', a - 16, b - 8, w + 32, h + 16); }
  inCell('pave', (w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 176 + r() * 34; rect(`rgb(${v},${v - 8},${v - 6})`, i * 32 + 0.7, j * 32 + 0.7, 30.6, 30.6); } for (let k = 0; k < 260; k++) rect(`rgba(${r() < 0.5 ? '60,50,60' : '255,250,240'},.12)`, r() * w, r() * h, 2, 2); });
  inCell('lot', (w, h) => { rect('#56555d', 0, 0, w, h); for (let k = 0; k < 1100; k++) { const v = 60 + r() * 60; rect(`rgba(${v},${v},${v + 6},.5)`, r() * w, r() * h, 1.6, 1.6); } });
  // windows: red = what shows inside, blue = frame
  const frame = (w, h, t = 4) => { x.strokeStyle = 'rgb(40,40,255)'; x.lineWidth = t * 2; x.strokeRect(0, 0, w, h); };
  const bar = (a, b, w, h) => rect('rgb(40,40,255)', a, b, w, h);
  const room = (w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgb(150,0,0)'); g.addColorStop(0.5, 'rgb(215,0,0)'); g.addColorStop(1, 'rgb(90,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); };
  inCell('win', (w, h) => { room(w, h); rect('rgba(60,0,0,.7)', 6, 6, 12, 52); rect('rgba(60,0,0,.7)', 46, 6, 12, 52); bar(30, 0, 4, h); bar(0, 30, w, 3); frame(w, h, 5); });
  inCell('win2', (w, h) => { room(w, h); rect('rgba(40,0,0,.8)', 0, 44, w, 20); blob('rgb(30,0,0)', 40, 40, 6, 8); bar(20, 0, 3, h); bar(42, 0, 3, h); frame(w, h, 4); });
  inCell('jal', (w, h) => { room(w, h); for (let j = 6; j < 60; j += 6) rect('rgba(30,0,60,.75)', 4, j, w - 8, 2.4); bar(30, 0, 4, h); frame(w, h, 5); });
  inCell('door', (w, h) => { room(w, h); bar(30, 0, 4, h); rect('rgb(20,0,0)', 25, 30, 3, 10); rect('rgb(20,0,0)', 36, 30, 3, 10); bar(0, 12, w, 3); frame(w, h, 4); });
  inCell('french', (w, h) => { room(w, h); for (const a of [16, 31, 46]) bar(a, 0, 2.4, h); for (const b of [16, 32, 48]) bar(0, b, w, 2.4); frame(w, h, 4); });
  inCell('shut', (w, h) => { room(w, h); for (const a of [0, 46]) { bar(a, 0, 18, h); for (let j = 4; j < 60; j += 5) rect('rgb(10,10,150)', a + 3, j, 12, 1.6); } bar(31, 0, 2.4, h); frame(w, h, 3); });
  inCell('curtain', (w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { rect(`rgb(${90 + r() * 150 | 0},0,0)`, i * 32, j * 32, 32, 32); if (r() < 0.5) rect('rgba(20,0,0,.6)', i * 32 + r() * 18, j * 32 + 16, 8, 16); } for (let i = 0; i <= 4; i++) { bar(i * 32 - 1.2, 0, 2.4, h); bar(0, i * 32 - 1.6, w, 3.2); } });
  inCell('field', (w, h) => { rect('#4a3524', 0, 0, w, h); for (let i = 0; i < 16; i++) rect(i % 2 ? '#3a281a' : '#5a4230', i * 8, 0, 5, h); });

  // --- murals
  const sky = (a, b, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, w, h); };
  inCell('rooster', (w, h) => {
    sky('#ff8a3a', '#ffd34a', w, h); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; poly('rgba(255,90,60,.35)', [[150, 110], [150 + 400 * Math.cos(a), 110 + 400 * Math.sin(a)], [150 + 400 * Math.cos(a + 0.2), 110 + 400 * Math.sin(a + 0.2)]]); }
    for (let i = 0; i < 6; i++) { x.strokeStyle = ['#0a6b5a', '#0d4f8a', '#12806b', '#1c2f7a', '#0a8a7a', '#26206a'][i]; x.lineWidth = 15; x.beginPath(); x.moveTo(110, 130); x.quadraticCurveTo(50 - i * 4, 20 + i * 14, 18 + i * 6, 90 + i * 20); x.stroke(); }
    blob('#c8281e', 152, 138, 56, 40, -0.3); blob('#e8721c', 186, 96, 24, 44, 0.35); blob('#e8a01c', 192, 62, 20, 21); for (const [a, b] of [[182, 40], [193, 34], [204, 40]]) blob('#d81e2e', a, b, 8, 11); poly('#ffcf3a', [[209, 58], [230, 66], [208, 72]]); blob('#d81e2e', 206, 80, 6, 11); blob('#111', 197, 58, 3, 3);
    for (const a of [140, 164]) line('#d98a10', 5, [[a, 172], [a, 202], [a + 14, 204]]); blob('#8a1a18', 140, 132, 36, 22, -0.4);
    text('¡Bienvenidos!', 304, 74, "italic 700 32px 'Brush Script MT', Georgia, serif", '#fff', 148); text('CALLE', 304, 116, "400 34px 'Bungee', Impact", '#7a1230', 140); text('OCHO', 304, 152, "400 42px 'Bungee', Impact", '#7a1230', 140);
  });
  inCell('sunset', (w, h) => { sky('#4a1a7a', '#ff5a8a', w, h); blob('#ffd34a', 192, 130, 70, 70); for (let i = 0; i < 6; i++) rect('#ff5a8a', 110, 112 + i * 14, 170, 2 + i * 1.6); rect('#1c5a9a', 0, 168, w, 60); for (let i = 0; i < 24; i++) rect('#ffb06a', 192 - 80 + r() * 160, 170 + r() * 40, 12 + r() * 20, 2); for (const [a, k] of [[60, 1], [330, -1], [96, 0.7]]) { line('#180a2a', 8, [[a, 216], [a + 8 * k, 130], [a + 22 * k, 66]]); for (let i = 0; i < 7; i++) { const t = -0.4 + i * 0.62; x.strokeStyle = '#180a2a'; x.lineWidth = 6; x.beginPath(); x.moveTo(a + 22 * k, 66); x.quadraticCurveTo(a + 22 * k + Math.cos(t) * 30, 46 - Math.sin(t) * 26, a + 22 * k + Math.cos(t) * 54, 74 - Math.sin(t) * 26); x.stroke(); } } });
  inCell('domino', (w, h) => { rect('#0f8a80', 0, 0, w, h); for (let i = 0; i < 9; i++) rect(i % 2 ? '#0c7a72' : '#12998e', i * 44, 0, 22, h); [[70, 90, -0.3, 3, 5], [160, 120, 0.2, 6, 1], [250, 86, -0.12, 4, 4], [330, 128, 0.35, 2, 6]].forEach(([a, b, t, m, n]) => { x.save(); x.translate(a, b); x.rotate(t); rect('#0006', -30, -50, 66, 112); x.fillStyle = '#fff8e6'; x.beginPath(); x.roundRect(-33, -56, 66, 112, 9); x.fill(); rect('#1d1626', -26, -2, 52, 4); for (const [c, y] of [[m, -28], [n, 28]]) { const d = c > 3 ? [[-15, -14], [15, -14], [-15, 14], [15, 14], [-15, 0], [15, 0]].slice(0, c - (c % 2)) : c > 1 ? [[-15, -14], [15, 14]] : []; if (c % 2) d.push([0, 0]); for (const [u, v] of d) blob('#1d1626', u, y + v, 5, 5); } x.restore(); }); });
  inCell('flowers', (w, h) => { rect('#ffe9c8', 0, 0, w, h); for (let i = 0; i < 26; i++) blob(['#1f7a4a', '#2c9a5a', '#14603c'][i % 3], r() * w, r() * h, 40, 11, r() * 6); for (const [a, b, c, k] of [[80, 90, '#ff3b7a', 1.2], [200, 130, '#ff8a2a', 1], [310, 80, '#e81e5a', 1.25], [140, 180, '#ffc23a', 0.8], [270, 186, '#ff6fae', 0.9]]) { for (let i = 0; i < 5; i++) { const t = i * 1.257 + k; blob(c, a + Math.cos(t) * 26 * k, b + Math.sin(t) * 26 * k, 28 * k, 20 * k, t); } blob('#8a0f3a', a, b, 13 * k, 13 * k); line('#ffe14a', 5, [[a, b], [a + 26 * k, b - 26 * k]]); } });
  inCell('trumpet', (w, h) => { rect('#231a5a', 0, 0, w, h); for (let i = 0; i < 7; i++) { x.strokeStyle = ['#ff2f6e', '#ff9a2a', '#ffe14a', '#2fe6c8'][i % 4]; x.lineWidth = 11; x.beginPath(); for (let t = 0; t <= w; t += 12) x.lineTo(t, 30 + i * 28 + Math.sin(t * 0.02 + i * 0.8) * 26); x.stroke(); } line('#ffcf3a', 15, [[60, 110], [250, 110]]); poly('#ffcf3a', [[245, 102], [320, 58], [320, 162], [245, 118]]); blob('#c98a10', 320, 110, 11, 52); line('#ffcf3a', 11, [[110, 110], [110, 150], [200, 150], [200, 110]]); for (const a of [130, 152, 174]) { rect('#ffe08a', a, 80, 12, 62); blob('#fff', a + 6, 78, 9, 5); } blob('#ffe08a', 56, 110, 7, 13); });

  BLADES.forEach((word, i) => inCell('blade' + i, (w, h) => {
    const [c1, c2] = [['#ff4fb0', '#2fe6ff'], ['#ffd23a', '#ff5a3a'], ['#5dffb0', '#ff2f9e'], ['#ff5a5a', '#ffe08a'], ['#6ff2ff', '#b56bff']][i % 5];
    rect('#170f22', 0, 0, w, h); glow(c2, 8, () => { x.strokeStyle = c2; x.lineWidth = 3; x.beginPath(); x.roundRect(5, 5, w - 10, h - 10, 12); x.stroke(); });
    const step = Math.min(44, (h - 30) / word.length); glow(c1, 9, () => [...word].forEach((ch, k) => { for (let q = 0; q < 2; q++) text(ch, w / 2, h / 2 + (k - (word.length - 1) / 2) * step, `400 ${step * 0.84 | 0}px 'Bungee', Impact, sans-serif`, q ? '#ffffffb0' : c1, 46); }));
  }));

  // --- shop windows: painted as lit rooms in full colour
  const shop = (name, wall, floor, fn) => inCell(name, (w, h) => { rect(wall, 0, 0, w, h); rect(floor, 0, h * 0.8, w, h); rect('rgba(255,255,255,.55)', 20, 8, 60, 3); rect('rgba(255,255,255,.55)', 150, 8, 60, 3); fn(w, h); for (const a of [0, 84, 168, 252]) rect('#d8d2cc', a, 0, 4, h); rect('#d8d2cc', 0, 0, w, 4); rect('#d8d2cc', 0, h - 5, w, 5); });
  const person = (a, b, c, k = 1) => { blob('#a8694a', a, b - 34 * k, 6 * k, 7 * k); rect(c, a - 9 * k, b - 26 * k, 18 * k, 28 * k); rect('#23304a', a - 7 * k, b, 14 * k, 26 * k); };
  shop('cakes', '#ffd9a0', '#b06a3a', (w) => { for (let j = 0; j < 2; j++) { rect('#fff6e4', 8, 58 + j * 28, w - 16, 5); for (let i = 0; i < 10; i++) { const c = ['#ff8ab0', '#fff', '#7a3f1c', '#ffe08a'][(i + j) % 4]; rect(c, 14 + i * 24, 42 + j * 28, 16, 16); blob('#e8203a', 22 + i * 24, 40 + j * 28, 3, 3); } } person(70, 44, '#fff'); });
  shop('washers', '#d8f2f4', '#8aa', (w) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 7; i++) { rect('#fff', 10 + i * 35, 34 + j * 38, 31, 35); blob('#8fb4c4', 25 + i * 35, 53 + j * 38, 11, 11); blob(['#e8507a', '#3a7ac8', '#ffcf3a'][(i + j) % 3], 25 + i * 35, 56 + j * 38, 8, 7); } person(200, 92, '#ff7a3a'); });
  shop('cigars', '#8a4a24', '#4a2414', (w) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { rect('#c98a4a', 10 + i * 27, 18 + j * 20, 23, 14); rect('#f6c65a', 10 + i * 27, 23 + j * 20, 23, 3); } person(128, 92, '#fff4dc', 1.1); blob('#e8d8b0', 128, 48, 13, 3); });
  shop('dresses', '#ffe4ec', '#c89aa8', () => { ['#ff3b7a', '#2fb8c8', '#ffd23a', '#fff', '#8a4ad0'].forEach((c, i) => { const a = 30 + i * 49; blob('#e8c8b0', a, 34, 6, 8); poly(c, [[a - 10, 44], [a + 10, 44], [a + 18, 100], [a - 18, 100]]); rect('#888', a - 1, 100, 2, 14); }); });
  shop('barber', '#e8f0f4', '#6a7a8a', () => { for (const a of [44, 128, 212]) { rect('#bcd4e0', a - 22, 22, 44, 36); rect('#c8202f', a - 14, 70, 28, 22); rect('#888', a - 2, 92, 4, 16); person(a + 22, 84, '#fff'); } });
  shop('records', '#2c1a4a', '#1a1030', (w) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) rect(['#ff5a8a', '#ffd23a', '#2fe6c8', '#fff', '#ff8a2a', '#5a7aff'][(i * 5 + j * 3) % 6], 8 + i * 20.4, 16 + j * 22, 17, 17); person(190, 100, '#e8e23a'); });
  shop('tables', '#ffb060', '#7a2f1c', () => { for (const a of [40, 122, 206]) { rect('#fff4e0', a - 22, 84, 44, 5); rect('#5a2a1a', a - 2, 88, 4, 24); person(a - 24, 86, '#3a8ac8', 0.9); person(a + 24, 86, '#e84a6a', 0.9); blob('#fff2b0', a, 30, 11, 6); } });
  shop('grocer', '#f4ffe0', '#8a9a6a', (w) => { for (let j = 0; j < 3; j++) { rect('#a87a4a', 6, 44 + j * 25, w - 12, 5); for (let i = 0; i < 16; i++) blob(['#ff8a1a', '#e8301c', '#6ab82a', '#ffe03a'][(i >> 2) + j & 3], 14 + i * 15, 38 + j * 25, 7, 7); } });

  // --- cinema, drive-in, tour shack, liveries, menus
  inCell('marquee', (w, h) => { rect('#5a0f2c', 0, 0, w, h); glow('#ffd23a', 16, () => { for (let q = 0; q < 2; q++) text('CARIBE', w / 2, h * 0.5, "400 104px 'Bungee', Impact, sans-serif", q ? '#fff6d0' : '#ffb52a', w - 60); }); for (let i = 0; i < 40; i++) for (const y of [8, h - 8]) blob(i % 2 ? '#fff6c8' : '#ffb52a', 8 + i * 12.8, y, 3.6, 3.6); });
  inCell('movies', (w, h) => { rect('#fffbe8', 0, 0, w, h); x.fillStyle = '#c9c2ae'; for (let j = 1; j < 3; j++) x.fillRect(0, (j * h) / 3, w, 1.6); text('NOCHES DE NEÓN', w / 2, 18, "400 25px 'Bungee', Impact", '#1a1420', w - 40); text('EL TIBURÓN CANTA', w / 2, 50, "400 25px 'Bungee', Impact", '#b81430', w - 40); text('DOBLE FUNCIÓN  8:00 PM', w / 2, 81, "400 21px 'Bungee', Impact", '#1a1420', w - 40); });
  inCell('screen', (w, h) => { sky('#ff9a5a', '#5a2a7a', w, h); blob('#fff0b0', 250, 96, 38, 38); poly('#2a1640', [[0, 190], [90, 120], [170, 180], [270, 130], [384, 200], [384, 256], [0, 256]]); blob('#1a0f26', 116, 128, 32, 38); rect('#1a0f26', 74, 162, 84, 100); blob('#e8b090', 230, 150, 26, 32); rect('#c8203a', 196, 182, 70, 80); text('I LOVED YOU, CORAL…', w / 2, 236, "italic 600 17px 'Outfit', sans-serif", '#fff', w); });
  inCell('gator', (w, h) => { rect('#f6e2a0', 0, 0, w, h); x.strokeStyle = '#b81e1e'; x.lineWidth = 12; x.strokeRect(6, 6, w - 12, h - 12); text("GATOR JACK'S", w / 2, 62, "400 58px 'Bungee', Impact", '#1c6b34', w - 60); text('AIRBOAT TOURS', w / 2, 122, "400 46px 'Bungee', Impact", '#b81e1e', w - 60); text('SEE \'EM JUMP! · LIVE SHOWS 11, 1 & 3', w / 2, 168, "700 24px 'Outfit', sans-serif", INK, w - 60); text('COLD DRINKS   ★   T-SHIRTS   ★   GATOR BITES', w / 2, 210, "700 20px 'Outfit', sans-serif", '#1c5a7a', w - 60); });
  inCell('tail0', (w, h) => { rect('#e6186e', 0, 0, w, h); line('#fff', 9, [[40, 112], [44, 70], [70, 56], [84, 34], [74, 20]]); blob('#fff', 56, 72, 26, 15, -0.4); blob('#fff', 72, 20, 8, 7); });
  inCell('tail1', (w, h) => { sky('#ffb52a', '#ff5a1a', w, h); blob('#fff3c0', 64, 64, 26, 26); for (let i = 0; i < 10; i++) { const a = i * 0.628; line('#fff3c0', 7, [[64 + 36 * Math.cos(a), 64 + 36 * Math.sin(a)], [64 + 52 * Math.cos(a), 64 + 52 * Math.sin(a)]]); } });
  inCell('tail2', (w, h) => { rect('#0a7f8c', 0, 0, w, h); for (let i = 0; i < 4; i++) { x.strokeStyle = ['#fff', '#7fe8e0', '#ff8a7a', '#fff'][i]; x.lineWidth = 9; x.beginPath(); for (let t = -10; t < 140; t += 8) x.lineTo(t, 30 + i * 24 + Math.sin(t * 0.06 + i) * 12); x.stroke(); } });
  inCell('tail3', (w, h) => { rect('#1c3f9e', 0, 0, w, h); poly('#ffd23a', [[20, 110], [108, 20], [80, 110]]); poly('#ff3b5c', [[50, 110], [116, 44], [104, 110]]); });
  inCell('menu', (w, h) => { rect('#1c3a2c', 0, 0, w, h); text('CAFÉ COLAO', w / 2, 18, "700 19px 'Outfit'", '#ffe08a', 220); ['COLADA', 'CORTADITO', 'PASTELITO', 'CROQUETA', 'MEDIANOCHE'].forEach((s, i) => { text(s, 18, 42 + i * 18, "600 15px 'Outfit'", '#fff', 150, 'left'); text(['1.25', '1.50', '.95', '1.00', '6.50'][i], 236, 42 + i * 18, "600 15px 'Outfit'", '#ffd23a', 60, 'right'); }); });
  inCell('departures', (w, h) => { rect('#0f3d6e', 0, 0, w, h); text('↑ TERMINALS D E F', w / 2, 34, "700 23px 'Outfit'", '#fff', 236); text('RENTAL CARS →', w / 2, 68, "700 23px 'Outfit'", '#ffd23a', 236); text('CARGO · CARGA →', w / 2, 100, "700 21px 'Outfit'", '#fff', 236); });
  inCell('slats', (w, h) => { rect('#b98a5c', 0, 0, w, h); for (let i = 0; i < 8; i++) { const v = 150 + r() * 50; rect(`rgb(${v},${v * 0.74 | 0},${v * 0.5 | 0})`, i * 16 + 1, 0, 14, h); for (let k = 0; k < 8; k++) rect('rgba(50,25,10,.18)', i * 16 + 2 + r() * 10, r() * h, 1.4, 20 + r() * 60); } });

  // --- billboards
  inCell('ad0', (w, h) => { sky('#ff5aa8', '#ffb35a', w, h); for (let i = 0; i < 18; i++) blob('rgba(255,255,255,.28)', r() * w, r() * h, 4 + r() * 12, 4 + r() * 12); x.fillStyle = '#12a08a'; x.beginPath(); x.roundRect(392, 30, 74, 196, 16); x.fill(); rect('#fff', 392, 84, 74, 84); text('COCO', 429, 114, "400 22px 'Bungee'", '#e6186e', 66); text('FRIZZ', 429, 140, "400 22px 'Bungee'", '#12a08a', 66); text('COCO FRIZZ', 196, 98, "italic 800 72px 'Outfit'", '#fff', 340); text('la burbuja del trópico', 196, 160, "italic 600 30px 'Outfit'", '#5a0f3c', 330); });
  inCell('ad1', (w, h) => { rect('#ffe03a', 0, 0, w, h); rect('#1a1a22', 0, 178, w, 78); text('WRECKED?', 170, 60, "400 58px 'Bungee', Impact", '#c81420', 300); text('CALL LENNY LAWLESS', 184, 122, "800 32px 'Outfit'", '#1a1a22', 330); text('1-800-555-0188', w / 2, 218, "400 48px 'Bungee', Impact", '#ffe03a', 470); blob('#e8b090', 434, 86, 34, 42); rect('#24304a', 388, 128, 96, 52); poly('#fff', [[422, 128], [448, 128], [435, 160]]); rect('#c81420', 431, 134, 8, 34); rect('#2a1a10', 400, 42, 68, 18); rect('#111', 410, 76, 20, 11); rect('#111', 438, 76, 20, 11); });
  inCell('ad2', (w, h) => { rect('#180f34', 0, 0, w, h); for (let i = 0; i < 26; i++) { const v = 20 + r() * 110; rect(['#ff2f9e', '#2fe6ff', '#b56bff'][i % 3], 20 + i * 18.4, 244 - v, 13, v); } glow('#ff2f9e', 18, () => text('CALIENTE 97.9', w / 2, 74, "italic 800 66px 'Outfit'", '#fff', 460)); text('SALSA · FREESTYLE · TRÁFICO CADA 10', w / 2, 126, "700 22px 'Outfit'", '#ffd23a', 460); });
  inCell('ad3', (w, h) => { sky('#58b8e8', '#d8f4ff', w, h); rect('#e8d8a8', 0, 200, w, 56); for (const [a, b, c] of [[300, 130, 70], [360, 90, 56], [410, 120, 80], [250, 160, 40]]) { rect('#c8b48a', a, b, c, 210 - b); for (let i = 0; i < c; i += 18) rect('#c8b48a', a + i, b - 10, 10, 12); } blob('#5a4632', 390, 188, 14, 22); text('CORAL KEEP', 150, 76, "700 46px Georgia, serif", '#4a2f16', 270); text('Built by hand. Nobody knows how.', 152, 122, 'italic 21px Georgia, serif', '#4a2f16', 270); text('THE REDLAND · NEXT RIGHT', 152, 226, "800 23px 'Outfit'", '#8a2a14', 280); });

  BOARDS.forEach(([a, b, c], i) => inCell('board' + i, (w, h) => {
    rect(['#f4ead0', '#fff6e0', '#e8dcb8'][i % 3], 0, 0, w, h); for (let j = 0; j < 4; j++) rect('rgba(110,80,40,.28)', 0, j * 32, w, 1.6); for (let k = 0; k < 14; k++) rect('rgba(110,80,40,.12)', r() * w, r() * h, 60, 1.4);
    x.save(); x.translate(w / 2, h / 2); x.rotate((r() - 0.5) * 0.06); text(a, 0, -22, "800 50px 'Comic Sans MS', 'Chalkboard SE', 'Outfit', sans-serif", c, w - 26); text(b, 0, 30, "700 38px 'Comic Sans MS', 'Chalkboard SE', 'Outfit', sans-serif", c, w - 40); x.restore();
  }));
  const plate = (name, bg, fn) => inCell(name, (w, h) => { rect(bg, 0, 0, w, h); fn(w, h); });
  plate('stop', '#c81a22', (w, h) => { x.strokeStyle = '#fff'; x.lineWidth = 4; x.strokeRect(4, 4, w - 8, h - 8); text('PARE', w / 2, h / 2 + 2, "800 28px 'Outfit'", '#fff', w - 14); });
  for (const n of ['panther', 'gatorx']) plate(n, '#ffc414', (w, h) => { x.strokeStyle = '#1a1a1a'; x.lineWidth = 3; x.strokeRect(5, 5, w - 10, h - 10); if (n === 'panther') { blob('#1a1a1a', 44, 44, 24, 9); blob('#1a1a1a', 68, 36, 9, 8); for (const a of [26, 36, 54, 62]) line('#1a1a1a', 5, [[a, 48], [a - 3, 64]]); line('#1a1a1a', 4, [[22, 42], [10, 34], [14, 22]]); } else { blob('#1a1a1a', 40, 50, 26, 8); poly('#1a1a1a', [[60, 46], [82, 38], [82, 44], [62, 51]]); poly('#1a1a1a', [[60, 52], [80, 54], [62, 57]]); poly('#1a1a1a', [[18, 46], [4, 58], [20, 55]]); for (const a of [28, 52]) line('#1a1a1a', 5, [[a, 54], [a - 4, 66]]); } });
  plate('oneway', '#15151c', (w, h) => { poly('#fff', [[8, 34], [56, 34], [56, 22], [80, 44], [56, 66], [56, 54], [8, 54]]); text('UNA VÍA', 34, 45, "800 13px 'Outfit'", '#15151c', 46); });
  plate('parking', '#1c5ab0', (w, h) => text('P', w / 2, h / 2 + 3, "800 66px 'Outfit'", '#fff', w));
  plate('ocho', '#0f6b4a', (w, h) => { text('SW 8', w / 2, 30, "800 28px 'Outfit'", '#fff', w - 10); text('CALLE OCHO', w / 2, 62, "800 15px 'Outfit'", '#fff', w - 8); });
  plate('speed', '#fff', (w, h) => { x.strokeStyle = '#111'; x.lineWidth = 3; x.strokeRect(4, 4, w - 8, h - 8); text('SPEED', w / 2, 20, "800 18px 'Outfit'", '#111', 70); text('LIMIT', w / 2, 37, "800 18px 'Outfit'", '#111', 70); text('55', w / 2, 64, "800 38px 'Outfit'", '#111', 70); });
  plate('bus', '#1c6ab8', (w, h) => { text('BUS', w / 2, 30, "800 32px 'Outfit'", '#fff', w - 10); text('RUTA 8', w / 2, 64, "800 20px 'Outfit'", '#ffd23a', w - 8); });
  plate('fish', '#3a2414', (w, h) => { blob('#8fd0b8', 40, 44, 26, 13); poly('#8fd0b8', [[60, 44], [80, 28], [80, 60]]); blob('#111', 24, 41, 3, 3); });
  plate('roof', '#fff', () => {});
  const t = new THREE.CanvasTexture(can); t.anisotropy = 4;
  return t;
}
