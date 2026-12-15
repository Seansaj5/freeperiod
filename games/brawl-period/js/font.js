// A 5x7 bitmap font drawn pixel by pixel, so canvas text stays crisp at the internal resolution.
import { makeCanvas, hexToRgb } from './util.js';

const G = {
  'A': [' ### ', '#   #', '#   #', '#####', '#   #', '#   #', '#   #'],
  'B': ['#### ', '#   #', '#   #', '#### ', '#   #', '#   #', '#### '],
  'C': [' ####', '#    ', '#    ', '#    ', '#    ', '#    ', ' ####'],
  'D': ['#### ', '#   #', '#   #', '#   #', '#   #', '#   #', '#### '],
  'E': ['#####', '#    ', '#    ', '#### ', '#    ', '#    ', '#####'],
  'F': ['#####', '#    ', '#    ', '#### ', '#    ', '#    ', '#    '],
  'G': [' ####', '#    ', '#    ', '#  ##', '#   #', '#   #', ' ####'],
  'H': ['#   #', '#   #', '#   #', '#####', '#   #', '#   #', '#   #'],
  'I': ['###', ' # ', ' # ', ' # ', ' # ', ' # ', '###'],
  'J': ['  ###', '    #', '    #', '    #', '    #', '#   #', ' ### '],
  'K': ['#   #', '#  # ', '# #  ', '##   ', '# #  ', '#  # ', '#   #'],
  'L': ['#    ', '#    ', '#    ', '#    ', '#    ', '#    ', '#####'],
  'M': ['#   #', '## ##', '# # #', '# # #', '#   #', '#   #', '#   #'],
  'N': ['#   #', '##  #', '# # #', '#  ##', '#   #', '#   #', '#   #'],
  'O': [' ### ', '#   #', '#   #', '#   #', '#   #', '#   #', ' ### '],
  'P': ['#### ', '#   #', '#   #', '#### ', '#    ', '#    ', '#    '],
  'Q': [' ### ', '#   #', '#   #', '#   #', '# # #', '#  # ', ' ## #'],
  'R': ['#### ', '#   #', '#   #', '#### ', '# #  ', '#  # ', '#   #'],
  'S': [' ####', '#    ', '#    ', ' ### ', '    #', '    #', '#### '],
  'T': ['#####', '  #  ', '  #  ', '  #  ', '  #  ', '  #  ', '  #  '],
  'U': ['#   #', '#   #', '#   #', '#   #', '#   #', '#   #', ' ### '],
  'V': ['#   #', '#   #', '#   #', '#   #', '#   #', ' # # ', '  #  '],
  'W': ['#   #', '#   #', '#   #', '# # #', '# # #', '## ##', '#   #'],
  'X': ['#   #', '#   #', ' # # ', '  #  ', ' # # ', '#   #', '#   #'],
  'Y': ['#   #', '#   #', ' # # ', '  #  ', '  #  ', '  #  ', '  #  '],
  'Z': ['#####', '    #', '   # ', '  #  ', ' #   ', '#    ', '#####'],
  '0': [' ### ', '#   #', '#  ##', '# # #', '##  #', '#   #', ' ### '],
  '1': ['  #  ', ' ##  ', '  #  ', '  #  ', '  #  ', '  #  ', ' ### '],
  '2': [' ### ', '#   #', '    #', '   # ', '  #  ', ' #   ', '#####'],
  '3': ['#####', '   # ', '  #  ', '   # ', '    #', '#   #', ' ### '],
  '4': ['   # ', '  ## ', ' # # ', '#  # ', '#####', '   # ', '   # '],
  '5': ['#####', '#    ', '#### ', '    #', '    #', '#   #', ' ### '],
  '6': ['  ## ', ' #   ', '#    ', '#### ', '#   #', '#   #', ' ### '],
  '7': ['#####', '    #', '   # ', '  #  ', ' #   ', ' #   ', ' #   '],
  '8': [' ### ', '#   #', '#   #', ' ### ', '#   #', '#   #', ' ### '],
  '9': [' ### ', '#   #', '#   #', ' ####', '    #', '   # ', ' ##  '],
  '%': ['##   ', '##  #', '   # ', '  #  ', ' #   ', '#  ##', '   ##'],
  '!': ['#', '#', '#', '#', '#', ' ', '#'],
  '.': [' ', ' ', ' ', ' ', ' ', ' ', '#'],
  ',': ['  ', '  ', '  ', '  ', '  ', ' #', '# '],
  ':': [' ', '#', ' ', ' ', ' ', '#', ' '],
  '-': ['    ', '    ', '    ', '####', '    ', '    ', '    '],
  '+': ['     ', '  #  ', '  #  ', '#####', '  #  ', '  #  ', '     '],
  '/': ['    #', '    #', '   # ', '  #  ', ' #   ', '#    ', '#    '],
  '?': [' ### ', '#   #', '    #', '   # ', '  #  ', '     ', '  #  '],
  "'": ['#', '#', ' ', ' ', ' ', ' ', ' '],
  '"': ['# #', '# #', '   ', '   ', '   ', '   ', '   '],
  '(': ['  #', ' # ', '#  ', '#  ', '#  ', ' # ', '  #'],
  ')': ['#  ', ' # ', '  #', '  #', '  #', ' # ', '#  '],
  '#': [' # # ', '#####', ' # # ', ' # # ', ' # # ', '#####', ' # # '],
  'x': ['     ', '     ', '#   #', ' # # ', '  #  ', ' # # ', '#   #'],
  '<': ['   #', '  # ', ' #  ', '#   ', ' #  ', '  # ', '   #'],
  '>': ['#   ', ' #  ', '  # ', '   #', '  # ', ' #  ', '#   '],
  '_': ['     ', '     ', '     ', '     ', '     ', '     ', '#####'],
  '=': ['     ', '     ', '#####', '     ', '#####', '     ', '     '],
  '*': ['     ', '# # #', ' ### ', '#####', ' ### ', '# # #', '     '],
  '[': ['##', '# ', '# ', '# ', '# ', '# ', '##'],
  ']': ['##', ' #', ' #', ' #', ' #', ' #', '##'],
  ' ': ['  ', '  ', '  ', '  ', '  ', '  ', '  '],
};
const GLYPHS = {};
for (const [k, rows] of Object.entries(G)) {
  GLYPHS[k] = { w: rows[0].length, rows: rows.map((r) => [...r].map((c) => c === '#')) };
}
const glyph = (ch) => GLYPHS[ch] || GLYPHS[ch.toUpperCase()] || GLYPHS['?'];

export function textWidth(text, scale = 1, spacing = 1) {
  let w = 0;
  for (const ch of String(text)) w += (glyph(ch).w + spacing) * scale;
  return Math.max(0, w - spacing * scale);
}

const cache = new Map();
// Renders text to a cached canvas. opts: scale, colors [top..bottom] (gradient by glyph row), outline color,
// outlineW (px), shadow color (drop 1 px down-right of the outline), spacing.
export function textCanvas(text, opts = {}) {
  const key = text + '|' + JSON.stringify(opts);
  let c = cache.get(key);
  if (c) return c;
  const s = opts.scale || 1, ow = opts.outline ? (opts.outlineW ?? Math.max(1, Math.round(s / 2))) : 0;
  const sh = opts.shadow ? Math.max(1, Math.round(s / 2)) : 0;
  const sp = opts.spacing ?? 1;
  const tw = textWidth(text, s, sp), th = 7 * s;
  const W = tw + ow * 2 + sh, H = th + ow * 2 + sh;
  const [cv, ctx] = makeCanvas(W, H);
  const cols = (opts.colors || ['#ffffff']).map(hexToRgb);
  const rowColor = (r) => {
    if (cols.length === 1) return cols[0];
    const t = r / 6 * (cols.length - 1);
    const i = Math.min(cols.length - 2, Math.floor(t)), f = t - i;
    return cols[i].map((v, k) => Math.round(v + (cols[i + 1][k] - v) * f));
  };
  const draw = (dx, dy, pad, color, perRow) => {
    let x = ow;
    for (const ch of String(text)) {
      const g = glyph(ch);
      for (let r = 0; r < 7; r++) {
        if (perRow) { const c = rowColor(r); ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; }
        else ctx.fillStyle = color;
        for (let q = 0; q < g.w; q++) {
          if (!g.rows[r][q]) continue;
          ctx.fillRect(x + q * s + dx - pad, ow + r * s + dy - pad, s + pad * 2, s + pad * 2);
        }
      }
      x += (g.w + sp) * s;
    }
  };
  if (sh) draw(sh, sh, ow, opts.shadow, false);
  if (ow) draw(0, 0, ow, opts.outline, false);
  draw(0, 0, 0, null, true);
  if (cache.size > 400) cache.delete(cache.keys().next().value);
  cache.set(key, cv);
  return cv;
}

// align: 'left' | 'center' | 'right'; (x, y) is the top of the glyphs (outline extends beyond it)
export function drawText(ctx, text, x, y, opts = {}) {
  const c = textCanvas(String(text), opts);
  const ow = opts.outline ? (opts.outlineW ?? Math.max(1, Math.round((opts.scale || 1) / 2))) : 0;
  let dx = x - ow;
  if (opts.align === 'center') dx = x - Math.floor((c.width - (opts.shadow ? Math.max(1, Math.round((opts.scale || 1) / 2)) : 0)) / 2);
  else if (opts.align === 'right') dx = x - c.width + ow;
  if (opts.alpha != null && opts.alpha < 1) {
    const a = ctx.globalAlpha; ctx.globalAlpha = a * opts.alpha;
    ctx.drawImage(c, Math.round(dx), Math.round(y - ow));
    ctx.globalAlpha = a;
  } else ctx.drawImage(c, Math.round(dx), Math.round(y - ow));
  return c.width;
}
