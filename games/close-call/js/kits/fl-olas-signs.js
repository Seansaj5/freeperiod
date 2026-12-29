// The names over the shops of Las Olas, all made up, painted into one picture. CELLS holds where each stands: [u0, v0, u1, v1].
import * as THREE from 'three';

const W = 2048, HIGH = 1152, ROW = 96, COL = 512;
export const CELLS = {};
const boxes = {};
/** Kind of shop -> its names: [words, small words, style, ink, ground]. `by` is the board's width over its height. */
export const SHOPS = {
  ol_galeria: { by: 6.33, signs: [['Maison Corail', 'antiques', 'script', '#e9c987', '#33241a'], ['CASA LIRIO', 'tile & ceramics', 'serif', '#f2dfb4', '#3a261a'], ['ISLA & CO.', 'linen house', 'serif', '#f4ead2', '#2f3a34']] },
  ol_gallery: { by: 6.13, signs: [['GALERIE BANYAN', '', 'thin', '#1a1b1d', '#f7f5f0'], ['ATELIER NINE', '', 'thin', '#1a1b1d', '#f7f5f0'], ['saltmarsh', 'contemporary art', 'thin', '#1a1b1d', '#f7f5f0']] },
  ol_bistro: { by: 8.67, signs: [['Osteria Luma', 'cucina · vino', 'script', '#f0d9a0', '#23403a'], ['BISCUIT & BLOOM', 'all day breakfast', 'serif', '#f4e6c4', '#23403a'], ['Le Petit Pelican', 'brasserie', 'script', '#f6ecd8', '#5a2027']] },
  ol_jewel: { by: 11.1, signs: [['PERLA', 'fine jewelry', 'serif', '#dcb96a', '#17181b'], ['H O R A', 'watches · est. 1962', 'serif', '#dcb96a', '#17181b'], ['MARISOL ROWE', 'diamonds', 'serif', '#e8d3a0', '#17181b']] },
  ol_book: { by: 9.65, signs: [['The Quill & Palm', 'books new and old', 'script', '#ecc978', '#1f2a28'], ['PALMETTO PAPER CO.', '', 'serif', '#f0dcae', '#26324a'], ['ISLE OPTICAL', 'spectacles', 'serif', '#f0dcae', '#3a1f28']] },
  ol_deco: { by: 5.68, signs: [['VERBENA', 'swimwear', 'neon', '#ff9ac0', '#1f2f38'], ['Café Soleado', '', 'neon', '#ffd98a', '#1f2f38'], ['MERIDIAN', 'cocktails', 'neon', '#86f0ff', '#241c38']] },
  ol_brick: { by: 7.71, signs: [['HARBOR & HIDE', 'leather goods', 'block', '#f0e6d0', '#20262a'], ['The Packing House', 'market hall', 'script', '#f2d79a', '#20262a'], ['NORTHLIGHT', 'kitchens & lamps', 'block', '#f0e6d0', '#20262a']] },
  ol_court: { by: 6.8, signs: [['Verde', 'plants', 'script', '#f2dfb4', '#3a2a1e'], ['OLD COURT', 'perfume', 'serif', '#f2dfb4', '#3a2a1e'], ['Tidepool', 'toys', 'script', '#cfeee6', '#25444a'], ['LUNE', 'chocolate', 'serif', '#f2dfb4', '#4a2028']] },
  ol_gelato: { by: 5.33, signs: [['Cielo Gelato', '', 'script', '#d8567a', '#fdf6ea'], ['Dolce Marea', 'gelateria', 'script', '#2f8f96', '#fdf6ea']] },
  ol_loft: { by: 8.4, signs: [['SALT & LINEN', '', 'thin', '#f4f0e6', '#1f2224'], ['form + tide', 'furniture', 'thin', '#f4f0e6', '#1f2224'], ['BLUE CRANE YACHTS', 'brokerage', 'thin', '#a8dcee', '#1f2224'], ['OAK STREET FLORIST', '', 'thin', '#f4e2c4', '#1f2224']] },
  ol_colonial: { by: 7.5, signs: [['The Copper Heron', 'raw bar', 'script', '#f4d9a8', '#20443e'], ['TROPIC OUTFITTERS', 'hats · rods · boots', 'block', '#f4ead2', '#20443e'], ['Conch & Key', 'galley kitchen', 'script', '#f8e8c8', '#234a66']] },
  ol_wine: { by: 5.67, signs: [['Vino Rio', 'enoteca', 'script', '#f2d49a', '#5a3a24'], ['LA PARRA', 'tapas', 'serif', '#f2dcb0', '#4a2024']] },
  ol_corner: { by: 7.81, signs: [['CAFÉ FLORESTA', 'pâtisserie', 'serif', '#f4e4b8', '#33604f'], ['Bellamy’s Corner', 'coffee · papers', 'script', '#f4e4b8', '#33604f'], ['MERCER & VALE', 'tailors', 'serif', '#f0dcae', '#2a3450']] },
  ol_grill: { by: 7.14, signs: [['TIDEWATER GRILL', 'oak fire · oysters', 'block', '#ffc98a', '#1c1c1c'], ['Ember & Rye', 'steaks', 'script', '#ffc98a', '#1c1c1c']] },
};
export const ICONS = ['cup', 'book', 'gem', 'cone', 'glass', 'fish', 'leaf', 'brush', 'bread', 'key'];
{
  let i = 0; const cell = (name, x, y, w, h, e = 1.5) => { boxes[name] = [x, y, w, h]; CELLS[name] = [(x + e) / W, 1 - (y + h - e) / HIGH, (x + w - e) / W, 1 - (y + e) / HIGH]; };
  for (const [m, S] of Object.entries(SHOPS)) S.signs.forEach((_, k) => { cell(m + k, (i % 4) * COL, Math.floor(i / 4) * ROW, COL, Math.round(COL / S.by)); i++; });
  ICONS.forEach((n, k) => cell('icon_' + n, 1024 + k * 100, 1056, 96, 96));
}
const FONT = { script: ['italic 700', '"Snell Roundhand","Brush Script MT","Segoe Script",Georgia,cursive', 0.74], serif: ['700', 'Didot,"Bodoni 72","Playfair Display",Georgia,serif', 0.56], thin: ['300', '"Avenir Next","Helvetica Neue",Avenir,Arial,sans-serif', 0.52], block: ['700', '"Avenir Next Condensed","Arial Narrow",Futura,Arial,sans-serif', 0.62], neon: ['600', 'Futura,"Avenir Next",Arial,sans-serif', 0.56] };

/** Paint them. scale: 1 on the high settings, 0.5 below. */
export function paintSigns(scale = 1) {
  const can = document.createElement('canvas'); can.width = W * scale; can.height = HIGH * scale; const x = can.getContext('2d'); x.scale(scale, scale); x.fillStyle = '#2a2c30'; x.fillRect(0, 0, W, HIGH); x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const [m, S] of Object.entries(SHOPS)) S.signs.forEach(([big, small, style, ink, ground], k) => {
    const [a, b, w, h] = boxes[m + k], [weight, family, size] = FONT[style], put = (text, px, cx, cy, wide, fam = family, we = weight) => { x.font = `${we} ${px}px ${fam}`; const l = x.measureText(text).width; if (l > wide) x.font = `${we} ${(px * wide) / l}px ${fam}`; x.fillText(text, cx, cy); };
    x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.fillStyle = ground; x.fillRect(a, b, w, h);
    if (style === 'serif' || style === 'script') { x.strokeStyle = ink; x.globalAlpha = 0.55; x.lineWidth = 1.5; x.strokeRect(a + 5, b + 5, w - 10, h - 10); x.globalAlpha = 1; }
    x.fillStyle = ink; if (style === 'neon') { x.shadowColor = ink; x.shadowBlur = 14 * scale; }
    const two = small && h > 40, y = b + h * (two ? 0.42 : 0.53); put(big, h * size * (two ? 0.92 : 1.08), a + w / 2, y, w - 44); if (style === 'neon') put(big, h * size * (two ? 0.92 : 1.08), a + w / 2, y, w - 44);
    x.shadowBlur = 0; if (two) { x.globalAlpha = 0.85; put(small.toUpperCase().split('').join('\u200a'), h * 0.17, a + w / 2, b + h * 0.82, w - 60, FONT.thin[1], '500'); x.globalAlpha = 1; } x.restore();
  });
  const draw = { // white on a dark round board
    cup: () => { x.fillRect(28, 40, 30, 22); x.beginPath(); x.arc(60, 49, 8, -1.5, 1.5); x.stroke(); for (const q of [36, 44, 52]) { x.beginPath(); x.moveTo(q, 34); x.quadraticCurveTo(q + 5, 28, q, 22); x.stroke(); } x.fillRect(24, 66, 40, 4); },
    book: () => { x.beginPath(); x.moveTo(48, 32); x.quadraticCurveTo(34, 24, 20, 30); x.lineTo(20, 66); x.quadraticCurveTo(34, 60, 48, 68); x.quadraticCurveTo(62, 60, 76, 66); x.lineTo(76, 30); x.quadraticCurveTo(62, 24, 48, 32); x.lineTo(48, 68); x.stroke(); },
    gem: () => { x.beginPath(); x.moveTo(28, 30); x.lineTo(68, 30); x.lineTo(78, 44); x.lineTo(48, 74); x.lineTo(18, 44); x.closePath(); x.moveTo(18, 44); x.lineTo(78, 44); x.moveTo(38, 44); x.lineTo(48, 74); x.lineTo(58, 44); x.stroke(); },
    cone: () => { x.beginPath(); x.moveTo(34, 46); x.lineTo(48, 78); x.lineTo(62, 46); x.fill(); x.beginPath(); x.arc(48, 34, 16, 0, 7); x.fill(); },
    glass: () => { x.beginPath(); x.moveTo(32, 20); x.quadraticCurveTo(30, 50, 48, 50); x.quadraticCurveTo(66, 50, 64, 20); x.closePath(); x.fill(); x.fillRect(46, 50, 4, 20); x.fillRect(34, 70, 28, 4); },
    fish: () => { x.beginPath(); x.ellipse(44, 48, 24, 13, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(62, 48); x.lineTo(80, 34); x.lineTo(80, 62); x.fill(); },
    leaf: () => { x.beginPath(); x.moveTo(26, 72); x.quadraticCurveTo(20, 24, 74, 22); x.quadraticCurveTo(76, 70, 26, 72); x.fill(); },
    brush: () => { x.beginPath(); x.ellipse(48, 48, 28, 22, -0.3, 0, 7); x.fill(); x.fillStyle = '#26302e'; for (const [q, r] of [[36, 42], [50, 36], [62, 44], [40, 58]]) { x.beginPath(); x.arc(q, r, 4.5, 0, 7); x.fill(); } },
    bread: () => { x.beginPath(); x.ellipse(48, 48, 30, 13, -0.5, 0, 7); x.fill(); x.strokeStyle = '#26302e'; for (const q of [-14, 0, 14]) { x.beginPath(); x.moveTo(44 + q, 38 - q * 0.5); x.lineTo(54 + q, 54 - q * 0.5); x.stroke(); } },
    key: () => { x.beginPath(); x.arc(34, 48, 12, 0, 7); x.stroke(); x.fillRect(46, 46, 32, 5); x.fillRect(66, 50, 4, 10); x.fillRect(74, 50, 4, 8); },
  };
  for (const n of ICONS) { const [a, b, w, h] = boxes['icon_' + n]; x.save(); x.translate(a, b); x.fillStyle = '#26302e'; x.fillRect(0, 0, w, h); x.fillStyle = x.strokeStyle = '#f0dcae'; x.lineWidth = 4; draw[n](); x.restore(); }
  const t = new THREE.CanvasTexture(can); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
