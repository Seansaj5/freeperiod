/* Brawl Period - stage-art.js
 * Procedural pixel-art stages. Everything is drawn in internal pixels with
 * fillRect / drawImage at integer positions (no paths, no smoothing, no
 * filters). Static layers are pre-rendered once into offscreen canvases;
 * per frame only cached layers plus a few small animated sprites are drawn.
 *
 *   import { STAGES, createStageArt, stageThumb } from './stage-art.js';
 *   const art = createStageArt('rooftop', W, H, 'high');
 *   art.drawBack(ctx, cam, t); art.drawStage(ctx, cam, t); ...fighters...; art.drawFront(ctx, cam, t);
 */

// Every stage comes in three sizes: 2 fighters, 3 fighters, 4 fighters. `half` = half the width of the main platform,
// `view` = how far the camera may zoom out (1 = a 640x360 world view).
const SIZES = {
  rooftop: [
    { half: 300, plats: [[-232, -120, -84], [120, 232, -84], [-58, 58, -164]] },
    { half: 365, plats: [[-292, -172, -84], [172, 292, -84], [-66, 66, -84], [-176, -66, -166], [66, 176, -166]] },
    { half: 435, plats: [[-362, -240, -84], [240, 362, -84], [-66, 66, -84], [-216, -98, -166], [98, 216, -166], [-58, 58, -246]] },
  ],
  citadel: [{ half: 325, plats: [] }, { half: 395, plats: [] }, { half: 470, plats: [] }],
  lab: [
    { half: 340, plats: [[-240, -122, -90], [122, 240, -90]] },
    { half: 410, plats: [[-308, -186, -90], [186, 308, -90], [-64, 64, -156]] },
    { half: 485, plats: [[-384, -258, -90], [258, 384, -90], [-70, 70, -90], [-226, -108, -172], [108, 226, -172]] },
  ],
};
const DEPTH = { rooftop: 64, citadel: 72, lab: 60 };
const VIEW = [1.5, 1.68, 1.86];
export function stageFor(id, players = 2) {
  const key = SIZES[id] ? id : 'rooftop', size = Math.max(0, Math.min(2, players - 2)), Z = SIZES[key][size], e = Z.half + 335;
  return {
    id: key, size, name: STAGES[key].name, music: STAGES[key].music, view: VIEW[size],
    main: { x1: -Z.half, x2: Z.half, y: 0, h: DEPTH[key] },
    plats: Z.plats.map(([x1, x2, y]) => ({ x1, x2, y })),
    blast: { l: -e, r: e, t: [-470, -520, -570][size], b: 340 },
  };
}
export const STAGES = {
  rooftop: { name: 'Neon Rooftop', music: 'rooftop' },
  citadel: { name: 'Storm Citadel', music: 'citadel' },
  lab: { name: 'Test Lab', music: 'lab' },
};

const TYPY = -60; // the typical camera height the layers are composed around
const QMAP = { low: 0, medium: 1, high: 2 };

/* ------------------------------------------------------------------ math */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mod = (a, n) => ((a % n) + n) % n;

function rng(seed) {
  let a = (Math.imul(seed | 0, 2654435761) >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(n) {
  let x = (n | 0) ^ 0x2c1b3c6d;
  x = Math.imul(x ^ (x >>> 16), 0x297a2d39);
  x = Math.imul(x ^ (x >>> 15), 0x85ebca6b);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
// tileable value noise (period `per` lattice cells in x)
function makeNoise(seed) {
  const r = rng(seed), N = 256, T = new Float32Array(N * N);
  for (let i = 0; i < T.length; i++) T[i] = r();
  return (x, y, per = 65536) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const x0 = mod(xi, per), x1 = (x0 + 1) % per;
    const a0 = (yi & 255) * N, a1 = ((yi + 1) & 255) * N;
    const a = T[a0 + (x0 & 255)], b = T[a0 + (x1 & 255)], c = T[a1 + (x0 & 255)], d = T[a1 + (x1 & 255)];
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
function fbm(nf, x, y, oct = 4, per = 65536) {
  let a = 1, f = 1, s = 0, n = 0;
  for (let i = 0; i < oct; i++) { s += a * nf(x * f + i * 17.3, y * f + i * 31.7, per * f); n += a; a *= 0.5; f *= 2; }
  return s / n;
}

/* ----------------------------------------------------------------- color */
function hx(c) { const n = parseInt(c.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function hex(r, g, b) {
  return '#' + ((1 << 24) | (clamp(r | 0, 0, 255) << 16) | (clamp(g | 0, 0, 255) << 8) | clamp(b | 0, 0, 255)).toString(16).slice(1);
}
function mix(a, b, t) { const A = hx(a), B = hx(b); return hex(A[0] + (B[0] - A[0]) * t + 0.5, A[1] + (B[1] - A[1]) * t + 0.5, A[2] + (B[2] - A[2]) * t + 0.5); }
function rgba(c, a) { const [r, g, b] = hx(c); return `rgba(${r},${g},${b},${a})`; }
function c32(c, a = 255) { const [r, g, b] = hx(c); return ((a << 24) | (b << 16) | (g << 8) | r) >>> 0; }

/* ---------------------------------------------------------------- canvas */
function mkCanvas(w, h) {
  w = Math.max(1, Math.ceil(w)); h = Math.max(1, Math.ceil(h));
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
function domCanvas(w, h) {
  if (typeof document === 'undefined') return mkCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
function ctx2d(c) { const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return g; }

// 4x4 ordered dither
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bth = (x, y) => (BAYER[((y & 3) << 2) | (x & 3)] + 0.5) / 16;

function pat(A, color, level) {
  const L = clamp(Math.round(level * 16), 0, 16), key = color + '|' + L;
  let p = A.pats.get(key);
  if (p) return p;
  const c = mkCanvas(4, 4), g = c.getContext('2d');
  g.fillStyle = color;
  for (let i = 0; i < 16; i++) if (BAYER[i] < L) g.fillRect(i & 3, i >> 2, 1, 1);
  p = g.createPattern(c, 'repeat');
  A.pats.set(key, p);
  return p;
}

/* -------------------------------------------------------------- drawing */
function R(g, c, x, y, w, h) { if (w > 0 && h > 0) { g.fillStyle = c; g.fillRect(x, y, w, h); } }
function D(A, g, c, lv, x, y, w, h) { if (w > 0 && h > 0 && lv > 0.02) { g.fillStyle = pat(A, c, lv); g.fillRect(x, y, w, h); } }
// Posterized fog: blends existing pixels toward `col` in a few solid tint
// steps (f0 at y -> f1 at y+rampH, constant below), dithering only the seams
// between adjacent tint steps. Keeps detail solid instead of checkerboarding it.
function fog(g, x, y, w, h, col, f0, f1, rampH, steps = 5, K = 3) {
  const cw = g.canvas.width, ch = g.canvas.height;
  const X0 = Math.max(0, x | 0), Y0 = Math.max(0, y | 0), X1 = Math.min(cw, (x + w) | 0), Y1 = Math.min(ch, (y + h) | 0);
  if (X1 <= X0 || Y1 <= Y0) return;
  const W2 = X1 - X0, img = g.getImageData(X0, Y0, W2, Y1 - Y0), d = img.data, [hr, hg, hb] = hx(col);
  rampH = Math.max(1, rampH || h);
  for (let j = 0, yy = Y0; yy < Y1; j++, yy++) {
    const f = lerp(f0, f1, clamp((yy - y + 0.5) / rampH, 0, 1)) * steps, fi = Math.floor(f), fr = (f - fi - 0.5) * K + 0.5;
    for (let i = 0, xx = X0; xx < X1; i++, xx++) {
      const k = (j * W2 + i) * 4;
      if (!d[k + 3]) continue;
      const lv = Math.min(1, (fr > bth(xx, yy) ? fi + 1 : fi) / steps);
      if (lv <= 0) continue;
      d[k] += (hr - d[k]) * lv; d[k + 1] += (hg - d[k + 1]) * lv; d[k + 2] += (hb - d[k + 2]) * lv;
    }
  }
  g.putImageData(img, X0, Y0);
}
// posterized elliptical light/tint: blend toward col by maxF at the centre, fading out to the rim
function tintRadial(g, cx, cy, rx, ry, col, maxF, steps = 4) {
  const x0 = Math.floor(cx - rx), y0 = Math.floor(cy - ry);
  const cw = g.canvas.width, ch = g.canvas.height, X0 = Math.max(0, x0), Y0 = Math.max(0, y0), X1 = Math.min(cw, Math.ceil(cx + rx)), Y1 = Math.min(ch, Math.ceil(cy + ry));
  if (X1 <= X0 || Y1 <= Y0) return;
  const W2 = X1 - X0, img = g.getImageData(X0, Y0, W2, Y1 - Y0), d = img.data, [hr, hg, hb] = hx(col);
  for (let yy = Y0; yy < Y1; yy++) for (let xx = X0; xx < X1; xx++) {
    const k = ((yy - Y0) * W2 + xx - X0) * 4;
    if (!d[k + 3]) continue;
    const dx = (xx + 0.5 - cx) / rx, dy = (yy + 0.5 - cy) / ry, q = 1 - Math.sqrt(dx * dx + dy * dy);
    if (q <= 0) continue;
    const f = q * steps, fi = Math.floor(f), fr = (f - fi - 0.5) * 3 + 0.5, lv = ((fr > bth(xx, yy) ? fi + 1 : fi) / steps) * maxF;
    if (lv <= 0) continue;
    d[k] += (hr - d[k]) * lv; d[k + 1] += (hg - d[k + 1]) * lv; d[k + 2] += (hb - d[k + 2]) * lv;
  }
  g.putImageData(img, X0, Y0);
}
// fog over a whole layer, ramping between screen-relative v0 and v1
function fogL(L, col, v0, v1, f0, f1, steps = 6) {
  const y0 = L.V(v0), y1 = L.V(v1);
  if (f0 > 0) fog(L.g, 0, 0, L.w, y0, col, f0, f0, 1, steps);
  fog(L.g, 0, y0, L.w, L.h - y0, col, f0, f1, y1 - y0, steps);
}
function disc(g, c, cx, cy, r) {
  g.fillStyle = c;
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    const dy = y + 0.5 - cy, q = r * r - dy * dy;
    if (q < 0) continue;
    const hw = Math.sqrt(q), x0 = Math.round(cx - hw), x1 = Math.round(cx + hw);
    if (x1 > x0) g.fillRect(x0, y, x1 - x0, 1);
  }
}
function line(g, c, x0, y0, x1, y1, t = 1) {
  g.fillStyle = c;
  x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
  const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
  let e = dx + dy;
  for (let n = 0; n < 4000; n++) {
    g.fillRect(x0, y0, t, t);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * e;
    if (e2 >= dy) { e += dy; x0 += sx; }
    if (e2 <= dx) { e += dx; y0 += sy; }
  }
}
// per-pixel painter: fn(x, y) -> uint32 ABGR colour or 0 (transparent)
function field(g, x0, y0, w, h, fn) {
  w |= 0; h |= 0;
  if (w <= 0 || h <= 0) return;
  const img = new ImageData(w, h), u = new Uint32Array(img.data.buffer);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const c = fn(x0 + x, y0 + y); if (c) u[i] = c; }
  const t = mkCanvas(w, h); t.getContext('2d').putImageData(img, 0, 0); g.drawImage(t, x0, y0);
}
// ordered-dither pick in a colour ramp; K sharpens bands (solid bands, dithered seams)
function pick(ramp, v, x, y, K = 2.5) {
  const n = ramp.length - 1;
  if (v <= 0) return ramp[0];
  if (v >= n) return ramp[n];
  const i = v | 0, f = (v - i - 0.5) * K + 0.5;
  return f > bth(x, y) ? ramp[i + 1] : ramp[i];
}

/* --------------------------------------------------------------- clouds */
// union of discs (puffs) clipped at a flat bottom; wrap=true tiles horizontally
function puffMask(w, h, puffs, flat, wrap) {
  const m = new Uint8Array(w * h);
  for (const p of puffs) {
    const ry = p.ry || p.r, y0 = Math.max(0, Math.floor(p.y - ry)), y1 = Math.min(h - 1, Math.ceil(Math.min(p.y + ry, p.flat ?? flat) - 1));
    for (let y = y0; y <= y1; y++) {
      const dy = (y + 0.5 - p.y) * (p.ry ? p.r / p.ry : 1), q = p.r * p.r - dy * dy;
      if (q < 0) continue;
      const hw = Math.sqrt(q), x0 = Math.round(p.x - hw), x1 = Math.round(p.x + hw);
      for (let x = x0; x < x1; x++) { const xx = wrap ? mod(x, w) : x; if (xx >= 0 && xx < w) m[y * w + xx] = 1; }
    }
  }
  return m;
}
// flat-shaded cloud: crisp lit rim, dithered falloff from the top edge, dark belly near the bottom edge
function shadeMask(g, m, w, h, ramp, o) {
  const img = new ImageData(w, h), u = new Uint32Array(img.data.buffer), n = ramp.length - 1;
  const fall = Math.max(2, o.fall), belly = Math.max(2, o.belly), body = o.body ?? 1.6;
  if (o.warm && !o.warmRamps) o.warmRamps = [1, 2, 3].map((k) => o.ramp32src.map((c, j) => c32(mix(c, o.warmCol, k * 0.2 + j * 0.03))));
  // distance (in px) to the cloud's top edge / bottom edge, via running column counters
  const DT = new Uint16Array(w * h), DB = new Uint16Array(w * h);
  for (let i = w; i < w * h; i++) if (m[i] && m[i - w]) DT[i] = DT[i - w] + 1;
  for (let i = w * (h - 1) - 1; i >= 0; i--) if (m[i] && m[i + w]) DB[i] = DB[i + w] + 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!m[i]) continue;
    const dt = Math.min(DT[i], fall), db = Math.min(DB[i], belly);
    if (dt < (o.rim ?? 1)) { u[i] = ramp[n]; continue; }
    const idx = body + (n - 1 - body) * Math.max(0, 1 - dt / fall) * 1.05 - 1.3 * Math.max(0, 1 - db / belly);
    if (o.warm) {
      const wv = clamp(o.warm(x, y, db), 0, 1) * 3, wi = Math.floor(wv), fr = (wv - wi - 0.5) * 3 + 0.5, k = Math.min(3, fr > bth(x, y) ? wi + 1 : wi);
      if (k > 0) { u[i] = pick(o.warmRamps[k - 1], idx + k * 0.35, x, y, 2.6); continue; }
    }
    u[i] = pick(ramp, idx, x, y, 2.6);
  }
  const t = mkCanvas(w, h); t.getContext('2d').putImageData(img, 0, 0); g.drawImage(t, 0, 0);
}

/* ---------------------------------------------------------------- fonts */
const F5 = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31], M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 17, 25, 21, 19, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 21, 10], Y: [17, 17, 10, 4, 4, 4, 4], '!': [4, 4, 4, 4, 4, 0, 4], ' ': [0, 0, 0, 0, 0, 0, 0], '%': [25, 26, 2, 4, 8, 11, 19],
  0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31], 4: [2, 6, 10, 18, 31, 2, 2],
  7: [31, 1, 2, 4, 8, 8, 8],
};
const F3 = {
  0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 3, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7],
  6: [7, 4, 7, 5, 7], 7: [7, 1, 1, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7], '-': [0, 0, 7, 0, 0], ' ': [0, 0, 0, 0, 0],
  A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [3, 4, 4, 4, 3], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4],
  G: [3, 4, 5, 5, 3], H: [5, 5, 7, 5, 5], I: [7, 2, 2, 2, 7], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7], M: [5, 7, 7, 5, 5],
  N: [6, 5, 5, 5, 5], O: [2, 5, 5, 5, 2], P: [6, 5, 6, 4, 4], R: [6, 5, 6, 5, 5], S: [3, 4, 2, 1, 6], T: [7, 2, 2, 2, 2],
  U: [5, 5, 5, 5, 7], V: [5, 5, 5, 5, 2], W: [5, 5, 7, 7, 5], X: [5, 5, 2, 5, 5], Y: [5, 5, 2, 2, 2], '%': [5, 1, 2, 4, 5],
  '.': [0, 0, 0, 0, 2], ':': [0, 2, 0, 2, 0], '/': [1, 1, 2, 4, 4], '+': [0, 2, 7, 2, 0],
};
// rasterize text into a mask. font: F5 (5x7) or F3 (3x5). vertical stacks glyphs.
function textMask(str, font, dot = 1, sp = 1, vertical = false) {
  const fw = font === F5 ? 5 : 3, fh = font === F5 ? 7 : 5, n = str.length;
  const w = vertical ? fw * dot : (n * (fw + sp) - sp) * dot, h = vertical ? (n * (fh + sp) - sp) * dot : fh * dot;
  const m = new Uint8Array(Math.max(1, w * h));
  for (let k = 0; k < n; k++) {
    const gl = font[str[k]] || font[' '], ox = vertical ? 0 : k * (fw + sp) * dot, oy = vertical ? k * (fh + sp) * dot : 0;
    for (let r = 0; r < fh; r++) for (let c = 0; c < fw; c++) {
      if (!((gl[r] >> (fw - 1 - c)) & 1)) continue;
      for (let yy = 0; yy < dot; yy++) for (let xx = 0; xx < dot; xx++) m[(oy + r * dot + yy) * w + ox + c * dot + xx] = 1;
    }
  }
  return { w, h, m, dot };
}
function drawMask(g, c, mk, x, y) {
  g.fillStyle = c;
  for (let yy = 0; yy < mk.h; yy++) {
    let run = -1;
    for (let xx = 0; xx <= mk.w; xx++) {
      const on = xx < mk.w && mk.m[yy * mk.w + xx];
      if (on && run < 0) run = xx;
      else if (!on && run >= 0) { g.fillRect(x + run, y + yy, xx - run, 1); run = -1; }
    }
  }
}
function text(g, c, str, x, y, font, dot = 1, sp = 1) { const mk = textMask(str, font, dot, sp); drawMask(g, c, mk, x, y); return mk; }
// neon sprite from a mask: tube colour + optional core highlight + dithered glow rings
function glowSprite(A, mk, tube, core, glow, pad = 3) {
  const w = mk.w + pad * 2, h = mk.h + pad * 2, c = mkCanvas(w, h), g = ctx2d(c);
  const img = new ImageData(w, h), u = new Uint32Array(img.data.buffer);
  const T = c32(tube), C = c32(core), G = c32(glow), dot = mk.dot || 1;
  const at = (x, y) => x >= 0 && y >= 0 && x < mk.w && y < mk.h && mk.m[y * mk.w + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const mx = x - pad, my = y - pad;
    if (at(mx, my)) { u[y * w + x] = dot >= 2 && !at(mx, my - 1) ? C : dot < 2 ? C : T; continue; }
    let d = 99;
    for (let yy = -pad; yy <= pad; yy++) for (let xx = -pad; xx <= pad; xx++) if (at(mx + xx, my + yy)) d = Math.min(d, Math.max(Math.abs(xx), Math.abs(yy)));
    const lv = d === 1 ? 0.62 : d === 2 ? 0.3 : d === 3 ? 0.12 : 0;
    if (lv > 0 && bth(x, y) < lv) u[y * w + x] = G;
  }
  g.putImageData(img, 0, 0);
  A.canvases.push(c);
  return c;
}

/* ---------------------------------------------------------------- layers */
// A parallax layer: screen = (layerPoint - cam * p) * scale + screenCenter.
class Layer {
  constructor(A, p, py, o = {}) {
    const s = A.s, m = o.margin ?? 34;
    this.A = A; this.s = s; this.p = p; this.py = py;
    // everything the camera can ever show of a layer at this depth, at the widest zoom
    const vw = 320 * A.zoom, vh = 180 * A.zoom, B = A.def.blast;
    const hw = vw * (1 - p) + (B.r + 40) * p + m;
    this.xa = -hw; this.xb = hw;
    this.ya = o.ya ?? (-vh * (1 - py) + (B.t - 30) * py - m);
    this.yb = o.yb ?? (vh * (1 - py) + (B.b + 30) * py + m);
    this.ox = Math.floor(this.xa * s); this.oy = Math.floor(this.ya * s);
    this.w = Math.ceil(this.xb * s) - this.ox; this.h = Math.ceil(this.yb * s) - this.oy;
    this.c = mkCanvas(this.w, this.h); this.g = ctx2d(this.c); A.canvases.push(this.c);
    this.top = 0; this.bot = this.h; this.opaque = !!o.opaque; this.below = o.below || null;
    this.dx = 0; this.dy = 0;
  }
  X(lx) { return Math.round(lx * this.s) - this.ox; }
  Y(ly) { return Math.round(ly * this.s) - this.oy; }
  // v = units from screen centre at the typical camera (platform top is v = 60)
  V(v) { return this.Y(v + TYPY * this.py); }
  place(cam) {
    const A = this.A;
    let dx = this.ox + Math.round(-cam.x * this.p * this.s + A.W / 2);
    let dy = this.oy + Math.round(-cam.y * this.py * this.s + A.H / 2);
    if (dx > 0) dx = 0; else if (dx + this.w < A.W) dx = A.W - this.w;
    if (this.opaque) { if (dy > 0) dy = 0; else if (dy + this.h < A.H) dy = A.H - this.h; }
    this.dx = dx; this.dy = dy;
  }
  draw(ctx, cam) {
    this.place(cam);
    const A = this.A, dx = this.dx, dy = this.dy;
    const sx0 = Math.max(0, -dx), sy0 = Math.max(this.top, -dy);
    const sx1 = Math.min(this.w, A.W - dx), sy1 = Math.min(this.bot, A.H - dy);
    if (sx1 > sx0 && sy1 > sy0) ctx.drawImage(this.c, sx0, sy0, sx1 - sx0, sy1 - sy0, dx + sx0, dy + sy0, sx1 - sx0, sy1 - sy0);
    if (this.below && dy + this.bot < A.H) { const y = Math.max(0, dy + this.bot); R(ctx, this.below, 0, y, A.W, A.H - y); }
  }
  trim() {
    const d = this.g.getImageData(0, 0, this.w, this.h).data, w = this.w;
    let top = this.h, bot = 0;
    for (let y = 0; y < this.h; y++) {
      for (let x = 3, e = w * 4; x < e; x += 8) if (d[y * w * 4 + x]) { top = Math.min(top, y); bot = y + 1; break; }
    }
    this.top = Math.max(0, top - 1); this.bot = Math.min(this.h, Math.max(bot + 1, this.top + 1));
  }
}

// World-anchored sprite. Anchored at a key geometry point so its edges land
// exactly where the game's world->screen formula puts them.
class WSprite {
  constructor(A, ax, ay, x0, y0, x1, y1) {
    const s = A.s;
    this.A = A; this.ax = ax; this.ay = ay;
    this.ox = Math.round((x0 - ax) * s); this.oy = Math.round((y0 - ay) * s);
    this.w = Math.round((x1 - ax) * s) - this.ox; this.h = Math.round((y1 - ay) * s) - this.oy;
    this.c = mkCanvas(this.w, this.h); this.g = ctx2d(this.c); A.canvases.push(this.c);
    this.x = 0; this.y = 0;
  }
  X(wx) { return Math.round((wx - this.ax) * this.A.s) - this.ox; }
  Y(wy) { return Math.round((wy - this.ay) * this.A.s) - this.oy; }
  place(cam) {
    const A = this.A;
    this.x = Math.round((this.ax - cam.x) * A.s + A.W / 2) + this.ox;
    this.y = Math.round((this.ay - cam.y) * A.s + A.H / 2) + this.oy;
  }
  draw(ctx, cam) {
    this.place(cam);
    const A = this.A;
    if (this.x >= A.W || this.y >= A.H || this.x + this.w <= 0 || this.y + this.h <= 0) return;
    ctx.drawImage(this.c, this.x, this.y);
  }
}

// Horizontally tiling band (clouds, haze) that scrolls with time.
class Band {
  constructor(A, p, py, c, vTop, speed) {
    this.A = A; this.p = p; this.py = py; this.c = c; this.vTop = vTop; this.speed = speed;
    this.ly = vTop + TYPY * py;
  }
  draw(ctx, cam, t) {
    const A = this.A, s = A.s, tw = this.c.width;
    const y = Math.round((this.ly - cam.y * this.py) * s + A.H / 2);
    if (y >= A.H || y + this.c.height <= 0) return;
    let x = mod(Math.round(-cam.x * this.p * s + t * this.speed * s + A.W / 2), tw) - tw;
    for (; x < A.W; x += tw) ctx.drawImage(this.c, x, y);
  }
}

/* --------------------------------------------------------------- weather */
function makeRain(A, n, o) {
  const s = A.s, r = rng(o.seed || 9), sprites = [];
  const slope = o.slope ?? 0.22;
  for (let k = 0; k < 6; k++) {
    const depth = k / 5, len = Math.max(3, Math.round(lerp(o.len[0], o.len[1], depth) * s));
    const off = Math.round(len * slope), c = mkCanvas(off + 1, len), g = c.getContext('2d');
    const col = mix(o.far, o.near, depth), a = lerp(o.alpha[0], o.alpha[1], depth);
    for (let i = 0; i < len; i++) {
      const f = (i + 1) / len, x = Math.round((len - 1 - i) * slope);
      g.fillStyle = rgba(i === len - 1 ? o.head : col, a * (0.35 + 0.65 * f));
      g.fillRect(x, i, 1, 1);
    }
    if (s >= 1.4 && depth > 0.6) { g.fillStyle = rgba(col, a * 0.4); for (let i = len >> 1; i < len; i++) g.fillRect(Math.round((len - 1 - i) * slope) + 1, i, 1, 1); }
    sprites.push(c); A.canvases.push(c);
  }
  const drops = [];
  for (let i = 0; i < n; i++) {
    const k = Math.floor(r() * 6), depth = k / 5;
    drops.push({ x: r(), y: r(), k, v: lerp(o.speed[0], o.speed[1], depth) * (0.9 + r() * 0.2), par: lerp(0.5, 1.2, depth) });
  }
  return function draw(ctx, cam, t) {
    const mw = A.WM + 40, mh = A.HM + 40;
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i], fall = t * d.v * s;
      const y = mod(d.y * mh + fall - cam.y * s * d.par * 0.3, mh) - 30;
      const x = mod(d.x * mw - fall * slope - cam.x * s * d.par, mw) - 20;
      if (x < A.W && y < A.H) ctx.drawImage(sprites[d.k], x | 0, y | 0);
    }
  };
}

// skyline: rows of buildings with lit windows, rim light, rooftop clutter
function skyline(A, L, c) {
  const s = A.s, g = L.g, r = rng(c.seed);
  const P = (v) => Math.max(1, Math.round(v * s));
  const blds = [];
  let lx = L.xa - 6;
  while (lx < L.xb + 6) {
    const w = lerp(c.w[0], c.w[1], r());
    const top = lerp(c.top[0], c.top[1], Math.pow(r(), c.topPow || 1));
    blds.push({ lx, w, top, st: r(), seed: (r() * 1e9) | 0 });
    lx += w * lerp(c.step ? c.step[0] : 0.6, c.step ? c.step[1] : 1.0, r());
  }
  for (const f of c.force || []) {
    for (let i = blds.length - 1; i >= 0; i--) {
      const b = blds[i];
      if (b.lx < f.lx + f.w + 4 && b.lx + b.w > f.lx - 4 && b.top < f.top + 6) b.top = Math.max(b.top, f.top + lerp(8, 20, r()));
    }
    blds.push({ lx: f.lx, w: f.w, top: f.top, st: f.st ?? 0.1, seed: f.seed || 77, plain: true });
  }
  blds.sort((a, b) => a.top - b.top);
  // ground
  const yg = L.V(c.ground);
  R(g, c.body, 0, yg, L.w, L.h - yg);
  for (const b of blds) building(A, L, b, c);
  return blds;
}
function building(A, L, b, c) {
  const s = A.s, g = L.g, r = rng(b.seed);
  const P = (v) => Math.max(1, Math.round(v * s));
  const x = L.X(b.lx), w = Math.max(3, Math.round(b.w * s)), y = L.V(b.top), yb = L.h, h = yb - y;
  const yWinEnd = L.V(c.winEnd);
  // rooftop features behind the main body edge
  const feats = [];
  if (!b.plain) {
    if (r() < (c.pSet ?? 0.35)) {
      const sw = Math.max(2, Math.round(w * lerp(0.35, 0.75, r()))), sh = P(lerp(3, c.setH ?? 12, r()));
      const sx = x + Math.round((w - sw) * r());
      feats.push(() => {
        R(g, c.body, sx, y - sh, sw, sh); R(g, c.rimTop, sx, y - sh, sw, 1); R(g, c.rim, sx + sw - 1, y - sh, 1, sh);
        if (r() < 0.4 && sw > P(6)) { // second, smaller tier
          const s2 = Math.max(2, Math.round(sw * 0.5)), h2 = P(lerp(2, 7, r())), x2 = sx + ((sw - s2) >> 1);
          R(g, c.body, x2, y - sh - h2, s2, h2); R(g, c.rimTop, x2, y - sh - h2, s2, 1); R(g, c.rim, x2 + s2 - 1, y - sh - h2, 1, h2);
          if (r() < 0.5) spire(x2 + (s2 >> 1), y - sh - h2);
        }
      });
    }
    if (r() < (c.pAnt ?? 0.3)) {
      const ax = x + Math.round(w * lerp(0.2, 0.8, r())), ah = P(lerp(5, c.antH ?? 18, r()));
      feats.push(() => {
        R(g, c.body, ax, y - ah, P(0.7), ah); R(g, c.rim, ax + P(0.7) - 1, y - ah, 1, ah);
        R(g, '#5a1f33', ax, y - ah - 1, 1, 1);
        if (L.blinks && r() < 0.8) L.blinks.push({ x: ax, y: y - ah - 1, seed: (r() * 999) | 0 });
      });
    }
    if (r() < (c.pTank ?? 0) && w > P(10)) {
      const tw = P(lerp(5, 8, r())), th = P(lerp(5, 8, r())), tx = x + Math.round((w - tw) * r()), lh = P(3);
      feats.push(() => {
        R(g, c.body, tx + 1, y - lh, 1, lh); R(g, c.body, tx + tw - 2, y - lh, 1, lh);
        R(g, c.body, tx, y - lh - th, tw, th); R(g, c.rim, tx + tw - 1, y - lh - th, 1, th);
        for (let i = 0; i < Math.max(1, tw >> 1); i++) R(g, c.body, tx + 1 + i, y - lh - th - 1 - (i < tw / 4 ? i : tw / 2 - i) | 0, Math.max(1, tw - 2 - i * 2), 1);
      });
    }
    if (r() < (c.pBox ?? 0.3)) {
      const n = 1 + ((r() * 3) | 0);
      for (let i = 0; i < n; i++) {
        const bw = P(lerp(2, 5, r())), bh = P(lerp(1, 3, r())), bx = x + Math.round((w - bw) * r());
        feats.push(() => { R(g, c.body, bx, y - bh, bw, bh); R(g, c.rimTop, bx, y - bh, bw, 1); });
      }
    }
  }
  function spire(cx, yy) {
    const sh = P(lerp(6, 16, r()));
    R(g, c.body, cx, yy - sh, 1, sh);
    if (L.blinks) L.blinks.push({ x: cx, y: yy - sh - 1, seed: (r() * 999) | 0 });
  }
  for (const f of feats) f();
  // body
  R(g, c.body, x, y, w, h);
  R(g, c.edge, x, y, 1, h);
  R(g, c.rimTop, x, y, w, 1);
  // moon-side rim light, fading downward
  const rl = Math.min(h, P(c.rimLen ?? 40));
  R(g, c.rim, x + w - 1, y, 1, rl);
  D(A, g, c.rim, 0.5, x + w - 1, y + rl, 1, rl);
  if (c.ledges && r() < 0.5) { // horizontal ledges
    const n = 1 + ((r() * 3) | 0);
    for (let i = 0; i < n; i++) { const ly = y + P(lerp(4, 30, r())); R(g, c.rimTop, x + 1, ly, w - 2, 1); R(g, c.edge, x + 1, ly + 1, w - 2, 1); }
  }
  // windows
  const ww = Math.max(1, Math.round(c.win[0] * s)), wh = Math.max(1, Math.round(c.win[1] * s));
  const gx = Math.max(ww + 1, Math.round(c.grid[0] * s)), gy = Math.max(wh + 1, Math.round(c.grid[1] * s));
  const mx = Math.max(1, Math.round((c.wm ?? 2) * s)), my = Math.max(2, Math.round((c.wmy ?? 3) * s));
  const style = b.st, pLit = lerp(c.lit[0], c.lit[1], r());
  const prim = c.winCols[(r() * c.winCols.length) | 0];
  const cols = Math.floor((w - 2 * mx + (gx - ww)) / gx), x0 = x + Math.floor((w - (cols * gx - (gx - ww))) / 2);
  let colLit = [], rowLit = 0;
  for (let i = 0; i < cols; i++) colLit.push(r() < pLit * 1.3);
  for (let wy = y + my, row = 0; wy + wh < Math.min(yb, yWinEnd); wy += gy, row++) {
    rowLit = r() < pLit * 1.2;
    for (let i = 0; i < cols; i++) {
      const wx = x0 + i * gx;
      let lit;
      if (style < 0.5) lit = r() < pLit;
      else if (style < 0.68) lit = rowLit && r() < 0.92;
      else if (style < 0.8) lit = colLit[i] && r() < 0.9;
      else lit = r() < pLit * 0.5;
      const col = r() < 0.72 ? prim : c.winCols[(r() * c.winCols.length) | 0];
      if (lit) {
        const ew = style >= 0.5 && style < 0.68 && c.bandJoin ? gx : ww;
        R(g, col, wx, wy, Math.min(ew, x + w - 1 - wx), wh);
        if (c.winHi && wh >= 3) R(g, mix(col, '#ffffff', 0.3), wx, wy, ww, 1);
        if (L.tw && r() < c.twinkle) L.tw.push({ x: wx, y: wy, w: ww, h: wh, on: col, off: c.winOff || c.body, seed: (r() * 1e6) | 0, baked: 1 });
      } else if (c.winOff) {
        R(g, c.winOff, wx, wy, ww, wh);
        if (L.tw && r() < c.twinkle * 0.5) L.tw.push({ x: wx, y: wy, w: ww, h: wh, on: col, off: c.winOff, seed: (r() * 1e6) | 0, baked: 0 });
      }
    }
  }
  if (c.crown && r() < c.crown) { // lit crown strip
    const cc = c.crownCols[(r() * c.crownCols.length) | 0];
    R(g, cc, x + 1, y + P(2), w - 2, 1);
  }
}

/* ============================================================ ROOFTOP */
function buildRooftop(A) {
  const s = A.s, q = A.q;
  const P = (v) => Math.max(1, Math.round(v * s));
  const st = A.def, M = st.main;
  const noise = makeNoise(101), noise2 = makeNoise(202);

  /* ---- sky */
  const sky = new Layer(A, 0.03, 0.04, { opaque: true, margin: 40 });
  const skyRamp = ['#07071a', '#0b0b21', '#100f2a', '#151433', '#1b183d', '#221c47', '#2b2051', '#35245a', '#412862', '#4e2c68', '#5c316d', '#6a376f'].map((c) => c32(c));
  const moonRamp = ['#36305a', '#544c7e', '#7b73a6', '#a59ec9', '#cdc8e6', '#eeebfa', '#fbfaff'].map((c) => c32(c));
  const moon = { lx: 168, ly: -108 + TYPY * sky.py, r: 21 };
  const moonCraters = [[moon.lx - 7, moon.ly + 7, 4.6], [moon.lx + 5, moon.ly - 10, 3.4], [moon.lx + 11, moon.ly + 6, 3], [moon.lx - 13, moon.ly - 6, 2.6]];
  field(sky.g, 0, 0, sky.w, sky.h, (x, y) => {
    const lx = (x + sky.ox + 0.5) / s, ly = (y + sky.oy + 0.5) / s, v = ly - TYPY * sky.py;
    const dx = lx - moon.lx, dy = ly - moon.ly, d = Math.sqrt(dx * dx + dy * dy);
    if (d < moon.r) {
      const nx = dx / moon.r, ny = dy / moon.r, nzz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      const lam = nx * 0.42 - ny * 0.36 + nzz * 0.83;
      let idx = 0.4 + lam * 5.4;
      const m = fbm(noise2, lx / 12 + 3, ly / 12, 2);
      if (m > 0.56) idx -= 1.4; else if (m > 0.5) idx -= 0.7;
      for (const [cxm, cym, cr] of moonCraters) {
        const cd = Math.hypot(lx - cxm, ly - cym) / cr;
        if (cd < 1) { idx += cd > 0.72 ? ((lx - cxm) - (ly - cym) > 0 ? 0.9 : -1.2) : -0.6; break; }
      }
      if ((moon.r - d) * s < 1.05 && nx - ny > 0.35) idx = 6;
      return pick(moonRamp, idx, x, y, 4);
    }
    let idx = 11 * Math.pow(clamp((v + 250) / 410, 0, 1), 1.45);
    const n = fbm(noise, lx / 80, ly / 10, 3);
    const band = sstep(-200, -130, v) * (1 - sstep(-20, 40, v));
    idx += (n - 0.47) * 2.6 * band;
    idx += 3.0 * Math.exp(-(d - moon.r) / 18) + 0.8 * Math.exp(-(d - moon.r) / 60);
    return pick(skyRamp, idx, x, y, 2.6);
  });
  // stars
  const twStars = [];
  {
    const r = rng(7), g = sky.g, area = (sky.w * sky.h) / (s * s);
    const starCols = ['#2c2a58', '#4a4882', '#7c7ab8', '#b8b6e6', '#f0efff'];
    for (let i = 0, n = Math.round(area / 650); i < n; i++) {
      const x = (r() * sky.w) | 0, y = (r() * sky.h) | 0;
      const ly = (y + sky.oy) / s, v = ly - TYPY * sky.py, lx = (x + sky.ox) / s;
      if (v > 20 + r() * 40 || r() < sstep(-120, 20, v) * 0.7) continue;
      if (Math.hypot(lx - moon.lx, ly - moon.ly) < moon.r + 14) continue;
      const b = Math.pow(r(), 2.6), ci = Math.min(4, (b * 5) | 0);
      R(g, starCols[ci], x, y, 1, 1);
      if (ci >= 4 && r() < 0.6) { R(g, starCols[1], x - 1, y, 1, 1); R(g, starCols[1], x + 1, y, 1, 1); R(g, starCols[1], x, y - 1, 1, 1); R(g, starCols[1], x, y + 1, 1, 1); }
      if (ci >= 2 && twStars.length < [0, 14, 34][q] && r() < 0.35) twStars.push({ x, y, seed: (r() * 1e6) | 0 });
    }
  }
  /* ---- blimp (sky space) */
  const blimp = (() => {
    const bw = P(46), bh = P(13), c = mkCanvas(bw + 4, bh + P(7)), g = ctx2d(c);
    const cx = (bw + 4) / 2, cy = bh / 2 + 1, rx = bw / 2, ry = bh / 2;
    const bcol = ['#141127', '#1f1a36', '#2b2546', '#3a3358', '#4e4770', '#6a6290'];
    field(g, 0, 0, bw + 4, bh + 2, (x, y) => {
      const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
      if (nx * nx + ny * ny > 1) return 0;
      const lam = -ny * 0.75 + nx * 0.35 + 0.3;
      return pick(bcol.map((q2) => c32(q2)), 1.2 + lam * 3.2, x, y, 2.5);
    });
    // tail fins
    const fx = Math.round(cx - rx + P(2));
    for (let i = 0; i < P(5); i++) { R(g, bcol[1], fx - 1 + (i >> 1), Math.round(cy - ry) - 1 - P(3) + i, 1, 1); R(g, bcol[1], fx - 1 + (i >> 1), Math.round(cy + ry) + P(3) - i, 1, 1); }
    R(g, bcol[1], fx - 1, Math.round(cy - ry) - P(3), P(3), P(3));
    R(g, bcol[1], fx - 1, Math.round(cy + ry), P(3), P(3));
    // gondola
    R(g, '#120f22', Math.round(cx - P(5)), Math.round(cy + ry) - 1, P(10), P(3));
    R(g, '#d8b26a', Math.round(cx - P(3)), Math.round(cy + ry), 1, 1); R(g, '#d8b26a', Math.round(cx), Math.round(cy + ry), 1, 1);
    // side screen
    const sw = Math.round(rx * 0.9), sh = Math.max(3, Math.round(ry * 0.8)), sx = Math.round(cx - sw / 2 + P(2)), sy = Math.round(cy - sh / 2);
    R(g, '#0d1a24', sx, sy, sw, sh);
    D(A, g, '#2b8a8f', 0.5, sx + 1, sy + 1, sw - 2, sh - 2);
    if (s >= 1) text(g, '#8be8e0', 'FP', sx + Math.round((sw - 7) / 2), sy + Math.round((sh - 5) / 2), F3, 1);
    A.canvases.push(c);
    return { c, w: c.width, h: c.height, lightY: Math.round(cy), tailX: fx - 1, noseX: Math.round(cx + rx) - 1 };
  })();

  /* ---- skyline layers */
  const L1 = new Layer(A, 0.08, 0.06, { below: '#2d1a4f' });
  L1.blinks = [];
  skyline(A, L1, {
    seed: 11, w: [12, 34], top: [-8, 50], topPow: 1.2, ground: 120, winEnd: 140,
    body: '#2a1b50', edge: '#251747', rim: '#3d2b6a', rimTop: '#3a2a66', rimLen: 20,
    win: [1, 1], grid: [3, 3], wm: 2, wmy: 3, lit: [0.03, 0.2], winCols: ['#4f4182', '#5c4888', '#6e4c82', '#7c5e70'],
    pAnt: 0.2, antH: 12, pSet: 0.3, setH: 8, pBox: 0.2, twinkle: 0,
  });
  fogL(L1, '#552e6c', -10, 120, 0.34, 0.92);
  L1.trim();

  const L2 = new Layer(A, 0.16, 0.12, { below: '#26163f' });
  L2.blinks = []; L2.tw = [];
  skyline(A, L2, {
    seed: 23, w: [16, 44], top: [-42, 38], topPow: 1.15, ground: 130, winEnd: 150, ledges: true,
    body: '#1e1542', edge: '#1a1239', rim: '#382a6e', rimTop: '#31266a', rimLen: 30,
    win: [1, 2], grid: [3, 4], wm: 2, wmy: 3, lit: [0.04, 0.26], winCols: ['#8c6c58', '#a27a5a', '#5f8a9e', '#7660a0', '#986a62'],
    pAnt: 0.3, antH: 16, pSet: 0.35, setH: 10, pTank: 0.1, pBox: 0.3, twinkle: 0.03, crown: 0.12, crownCols: ['#6b3f86', '#2f6e80', '#7a3060'],
  });
  // elevated train track
  const trackV = 47;
  {
    const g = L2.g, ty = L2.V(trackV);
    for (let lx = L2.xa + 10; lx < L2.xb; lx += 34) {
      const px = L2.X(lx);
      R(g, '#150f30', px, ty, P(3), L2.h - ty); R(g, '#2a2056', px + P(3) - 1, ty, 1, P(10));
    }
    R(g, '#150f30', 0, ty, L2.w, P(3)); R(g, '#3a2d70', 0, ty, L2.w, 1); R(g, '#0e0a22', 0, ty + P(3), L2.w, 1);
  }
  // small dim signs
  {
    const g = L2.g, r = rng(31);
    for (let i = 0; i < 9; i++) {
      const lx = lerp(L2.xa + 30, L2.xb - 30, r()), v = lerp(-10, 38, r());
      const w = P(lerp(3, 8, r())), h = P(lerp(2, 5, r())), cc = ['#7a2f6a', '#2a6c7a', '#7a5a2a', '#5b2f7a'][(r() * 4) | 0];
      R(g, cc, L2.X(lx), L2.V(v), w, h); R(g, mix(cc, '#ffffff', 0.25), L2.X(lx), L2.V(v), w, 1);
    }
  }
  fogL(L2, '#44235f', 0, 150, 0.16, 0.86);
  L2.trim();

  // train sprite (rides on L2's track, occluded by L3)
  const train = (() => {
    const carW = P(26), gap = P(1), n = 4, th = P(6), c = mkCanvas(n * (carW + gap), th + 1), g = ctx2d(c), r = rng(41);
    for (let k = 0; k < n; k++) {
      const x = k * (carW + gap);
      R(g, '#1a1434', x, 0, carW, th); R(g, '#40357a', x, 0, carW, 1); R(g, '#0c0920', x, th - 1, carW, 1);
      const ww = P(2), step = P(3.4);
      for (let wx = x + P(2); wx + ww < x + carW - P(1); wx += step) R(g, r() < 0.82 ? (r() < 0.8 ? '#d9bd78' : '#9fd0dc') : '#2d2550', wx, P(2), ww, Math.max(1, P(1.6)));
    }
    R(g, '#fff0c0', c.width - 1, P(3), 1, P(1.5));
    A.canvases.push(c);
    return { c, w: c.width, h: c.height };
  })();

  const L3 = new Layer(A, 0.3, 0.22, { below: '#1b1036' });
  L3.blinks = []; L3.tw = [];
  const signLX = -150;
  skyline(A, L3, {
    seed: 37, w: [24, 58], top: [-64, 26], topPow: 1.0, ground: 150, winEnd: 180, ledges: true, bandJoin: true,
    body: '#150f33', edge: '#110b2b', rim: '#33296c', rimTop: '#2c2462', rimLen: 50, winOff: '#1b1540',
    win: [2, 3], grid: [5, 6], wm: 3, wmy: 4, lit: [0.03, 0.26], winHi: true, winCols: ['#c99c5e', '#b48656', '#72aabb', '#9a7cba', '#c4806a'],
    pAnt: 0.25, antH: 22, pSet: 0.4, setH: 14, pTank: 0.25, pBox: 0.35, twinkle: 0.05, crown: 0.1, crownCols: ['#8a3a7a', '#2f7f90'],
    force: [{ lx: signLX - 42, w: 84, top: -34 }, { lx: 158, w: 40, top: -64, st: 0.9 }],
  });
  // neon signs (off tubes baked; lit sprites flicker on top)
  const signs = [];
  const dot = s >= 1.25 ? 2 : 1;
  function neon(Lr, str, lx, v, col, o = {}) {
    const mk = textMask(str, F5, dot, 1, !!o.vertical);
    const pad = 3 * dot, bw = mk.w + pad * 2, bh = mk.h + pad * 2;
    const x = Lr.X(lx) - (o.center === false ? 0 : bw >> 1), y = Lr.V(v);
    const g = Lr.g;
    if (o.legs) { R(g, '#0f0a24', x + P(4), y + bh, P(1.5), Lr.V(o.legs) - y - bh); R(g, '#0f0a24', x + bw - P(4) - P(1.5), y + bh, P(1.5), Lr.V(o.legs) - y - bh); }
    R(g, '#0b0820', x, y, bw, bh); R(g, '#2a2050', x, y, bw, 1); R(g, '#2a2050', x + bw - 1, y, 1, bh);
    drawMask(g, o.off || '#3a2343', mk, x + pad, y + pad);
    const spr = glowSprite(A, mk, col[0], col[1], col[2], 3);
    const sg = { L: Lr, spr, x: x + pad - 3, y: y + pad - 3, seed: o.seed || 1, mode: o.mode || 0 };
    signs.push(sg);
    return { x, y, bw, bh, mk, pad, sg };
  }
  const PINK = ['#ff5fae', '#ffd3ec', '#7e2763'], CYAN = ['#4fdcec', '#d9fbff', '#1d5f78'], AMBER = ['#ffb347', '#fff0c8', '#7a4318'], LIME = ['#a8e05a', '#efffd0', '#3d6a22'];
  // FREE PERIOD rooftop sign (easter egg): two lines, the 'I' sputters
  {
    const g = L3.g, mkA = textMask('FREE', F5, dot), mkB = textMask('PERIOD', F5, dot);
    const pad = 3 * dot, gapL = 2 * dot, bw = mkB.w + pad * 2, bh = mkA.h + mkB.h + gapL + pad * 2;
    const x = L3.X(signLX) - (bw >> 1), y = L3.V(-34) - bh - P(5);
    R(g, '#0f0a24', x + P(6), y + bh, P(1.5), L3.V(-34) - y - bh); R(g, '#0f0a24', x + bw - P(6) - P(1.5), y + bh, P(1.5), L3.V(-34) - y - bh);
    R(g, '#0f0a24', x + P(4), y + bh + P(2), bw - P(8), 1);
    R(g, '#0a071c', x, y, bw, bh); R(g, '#2c2254', x, y, bw, 1); R(g, '#2c2254', x + bw - 1, y, 1, bh); R(g, '#06040f', x, y + bh - 1, bw, 1);
    const ax = x + pad + ((mkB.w - mkA.w) >> 1), ay = y + pad, by = y + pad + mkA.h + gapL;
    drawMask(g, '#3a2343', mkA, ax, ay); drawMask(g, '#3a2343', mkB, x + pad, by);
    signs.push({ L: L3, spr: glowSprite(A, mkA, PINK[0], PINK[1], PINK[2], 3), x: ax - 3, y: ay - 3, seed: 5, mode: 0 });
    // PERIOD without the I, plus the I alone
    const fw = 6 * dot, mkNoI = { w: mkB.w, h: mkB.h, m: mkB.m.slice(), dot }, mkI = textMask('I', F5, dot);
    for (let yy = 0; yy < mkB.h; yy++) for (let xx = 3 * fw; xx < 4 * fw - dot; xx++) mkNoI.m[yy * mkB.w + xx] = 0;
    signs.push({ L: L3, spr: glowSprite(A, mkNoI, CYAN[0], CYAN[1], CYAN[2], 3), x: x + pad - 3, y: by - 3, seed: 5, mode: 0 });
    signs.push({ L: L3, spr: glowSprite(A, mkI, CYAN[0], CYAN[1], CYAN[2], 3), x: x + pad + 3 * fw - 3, y: by - 3, seed: 9, mode: 2 });
  }
  neon(L3, 'HOTEL', 178, -60, CYAN, { vertical: true, center: false, seed: 13, mode: 1 });
  neon(L3, '24H', -262, -44, LIME, { seed: 29, mode: 1 });
  neon(L3, 'BAR', -262, -8, PINK, { seed: 17, mode: 1 });
  neon(L3, 'OPEN', 258, 6, AMBER, { seed: 21, mode: 1 });
  fogL(L3, '#2b1647', 20, 190, 0.0, 0.85);
  L3.trim();

  const L4 = new Layer(A, 0.5, 0.38, { below: '#120a26' });
  L4.blinks = []; L4.tw = [];
  skyline(A, L4, {
    seed: 53, w: [40, 86], top: [86, 150], ground: 190, winEnd: 260, ledges: true,
    body: '#0e0a24', edge: '#0b0820', rim: '#2b2260', rimTop: '#262058', rimLen: 60, winOff: '#141032',
    win: [3, 4], grid: [8, 9], wm: 4, wmy: 5, lit: [0.04, 0.22], winHi: true, winCols: ['#c99a58', '#b7834e', '#6aa9ba', '#9a78b8'],
    pAnt: 0.2, antH: 26, pSet: 0.3, setH: 16, pTank: 0.4, pBox: 0.4, twinkle: 0.04,
  });
  fogL(L4, '#1f1037', 120, 300, 0.0, 0.9);
  L4.trim();

  /* ---- stage sprites */
  const C = {
    out: '#08060f', d1: '#17132a', d2: '#221d3a', d3: '#2f2949', d4: '#3e3759', d5: '#4f4769', d6: '#615a7d', d7: '#777093',
    d8: '#938cad', d9: '#b9b2d0', lip: '#f2eeff', warm: '#e6b467', warmHi: '#f8dc9c', warmLo: '#9a6a3c', glass: '#17152f', glassHi: '#34305e',
  };
  const sp = new WSprite(A, M.x1, M.y, M.x1 - 1, -104, M.x2 + 1, 222);
  const tvWins = [], debris = [];
  {
    const g = sp.g, X = (v) => sp.X(v), Y = (v) => sp.Y(v), r = rng(61);
    const xl = X(M.x1), xr = X(M.x2), yt = Y(0), yb = Y(M.h);
    /* props on the roof (background row, recessive) */
    // water tower
    {
      const x0 = X(-203), x1 = X(-175), cx = (x0 + x1) >> 1, legTop = Y(-21), tankTop = Y(-49);
      for (const lxp of [x0 + P(3), x1 - P(4), x0 + P(9), x1 - P(10)]) R(g, '#151127', lxp, legTop, P(1.5), yt - legTop);
      line(g, '#151127', x0 + P(3), legTop + P(2), x1 - P(4), yt - P(3)); line(g, '#151127', x1 - P(4), legTop + P(2), x0 + P(3), yt - P(3));
      R(g, '#1c1731', x0, tankTop, x1 - x0, legTop - tankTop);
      for (let xx = x0 + P(3); xx < x1 - 1; xx += P(4)) R(g, '#171329', xx, tankTop, 1, legTop - tankTop);
      R(g, '#3a3360', x1 - 1, tankTop, 1, legTop - tankTop); R(g, '#2b2549', x1 - 2, tankTop, 1, legTop - tankTop);
      for (const hy of [tankTop + P(6), legTop - P(7)]) { R(g, '#2c2648', x0, hy, x1 - x0, 1); R(g, '#100d1f', x0, hy + 1, x1 - x0, 1); }
      const rh = P(9);
      for (let i = 0; i < rh; i++) { const hw = Math.round(((i + 1) / rh) * ((x1 - x0) / 2 + P(1))); R(g, '#1a1530', cx - hw, tankTop - rh + i, hw * 2, 1); R(g, '#3a3360', cx + hw - 1, tankTop - rh + i, 1, 1); }
      R(g, '#1a1530', cx, tankTop - rh - P(3), 1, P(3));
      R(g, '#100d1f', x0, legTop, x1 - x0, 1);
    }
    // AC units + vents
    for (const [ax, aw, ah] of [[154, 20, 11], [177, 18, 15]]) {
      const x0 = X(ax), w = X(ax + aw) - x0, y0 = Y(-ah);
      R(g, '#1d1832', x0, y0, w, yt - y0); R(g, '#3a3360', x0, y0, w, 1); R(g, '#2c2648', x0 + w - 1, y0, 1, yt - y0);
      for (let yy = y0 + P(3); yy < yt - P(2); yy += Math.max(2, P(2))) R(g, '#141026', x0 + P(2), yy, w - P(4), 1);
      R(g, '#141026', x0 + P(2), y0 - P(2), P(3), P(2));
    }
    for (const vx of [-62, 34, 112]) { const x0 = X(vx); R(g, '#1a1530', x0, Y(-7), P(2), Y(0) - Y(-7)); R(g, '#1a1530', x0 - P(1), Y(-8), P(4), P(2)); R(g, '#3a3360', x0 + P(2) - 1, Y(-7), 1, Y(0) - Y(-7)); }
    // antenna mast (right edge)
    {
      const x0 = X(201), w = P(4), y0 = Y(-98);
      R(g, '#141026', x0, y0, 1, yt - y0); R(g, '#141026', x0 + w - 1, y0, 1, yt - y0);
      for (let yy = y0, k = 0; yy < yt; yy += P(4), k++) line(g, '#141026', x0, yy, x0 + w - 1, yy + P(4));
      R(g, '#2f2850', x0 + w, y0, 1, yt - y0);
      R(g, '#141026', x0 - P(2), y0 + P(10), w + P(4), 1); R(g, '#141026', x0 - P(3), y0 + P(28), w + P(6), 1);
      sp.beacon = { x: x0 + (w >> 1) - 1, y: y0 - P(2) };
      R(g, '#4a1a2a', sp.beacon.x, sp.beacon.y, P(2), P(2));
    }

    /* underside: tapered building chunk */
    const floors = [[64, 94, 12], [94, 121, 30], [121, 146, 54]];
    floors.forEach(([ya, yb2, ins], k) => {
      const fx0 = X(M.x1 + ins), fx1 = X(M.x2 - ins), fy0 = Y(ya), fy1 = Y(yb2);
      R(g, k === 0 ? '#3a3352' : k === 1 ? '#332d4a' : '#2c2742', fx0, fy0, fx1 - fx0, fy1 - fy0);
      R(g, C.d2, fx0, fy0, fx1 - fx0, P(3)); R(g, C.d4, fx0, fy0 + P(3), fx1 - fx0, 1);
      R(g, C.out, fx0, fy0, 1, fy1 - fy0); R(g, C.d6, fx1 - 1, fy0, 1, fy1 - fy0);
      for (let wx = M.x1 + ins + 9; wx + 12 < M.x2 - ins - 5; wx += 24) {
        const x0 = X(wx), w = X(wx + 12) - x0, y0 = Y(ya + 8), h = Y(yb2 - 5) - y0, roll = r();
        R(g, C.d1, x0 - 1, y0 - 1, w + 2, h + 2);
        if (roll < 0.36 - k * 0.1) {
          R(g, C.warm, x0, y0, w, h); R(g, C.warmHi, x0, y0, w, 1); R(g, C.warmLo, x0, y0 + h - 1, w, 1);
          if (r() < 0.4) R(g, '#7a5232', x0 + (w >> 1), y0 + 1, 1, h - 2);
        } else if (roll < 0.42 - k * 0.1 && k < 2) {
          R(g, '#5a7ab8', x0, y0, w, h); tvWins.push({ x: x0, y: y0, w, h });
        } else {
          R(g, C.glass, x0, y0, w, h);
          for (let i = 0; i < Math.min(w, h) - 2; i++) R(g, C.glassHi, x0 + w - 2 - i - (k + 1), y0 + 1 + i, 1, 1);
        }
        R(g, C.d6, x0 - 1, y0 + h + 1, w + 2, 1);
      }
      // pilasters
      for (let px = M.x1 + ins + 2; px < M.x2 - ins - 2; px += 48) { const x0 = X(px); R(g, C.d3, x0, fy0 + P(3), P(3), fy1 - fy0 - P(3)); R(g, C.d5, x0 + P(3) - 1, fy0 + P(3), 1, fy1 - fy0 - P(3)); }
    });
    // broken jagged bottom + rebar
    {
      const yA = Y(146);
      let lx = M.x1 + 54;
      while (lx < M.x2 - 54) {
        const cw = lerp(5, 12, r()), mid = 1 - Math.abs((lx - 0) / 160), dep = lerp(2, 22, r()) * clamp(mid + 0.2, 0.2, 1);
        const x0 = X(lx), x1 = X(Math.min(lx + cw, M.x2 - 54));
        R(g, '#28233c', x0, yA, x1 - x0, Y(146 + dep) - yA);
        R(g, '#1d1930', x0, Y(146 + dep) - 1, x1 - x0, 1);
        if (r() < 0.35) line(g, '#4a4360', x0 + ((x1 - x0) >> 1), Y(146 + dep), x0 + ((x1 - x0) >> 1) + Math.round((r() - 0.5) * P(8)), Y(146 + dep + lerp(4, 10, r())));
        lx += cw;
      }
    }
    // hanging pipes and a cable
    for (const [px, len, bend] of [[-150, 44, 1], [-118, 26, 0], [124, 52, -1], [150, 30, 0]]) {
      const x0 = X(px), w = P(3), y0 = Y(64), y1 = Y(64 + len);
      R(g, '#2a2540', x0, y0, w, y1 - y0); R(g, '#544c72', x0, y0, 1, y1 - y0); R(g, '#141022', x0 + w - 1, y0, 1, y1 - y0);
      R(g, '#3d3656', x0 - 1, y0 + P(6), w + 2, P(1.5)); R(g, '#3d3656', x0 - 1, y1 - P(8), w + 2, P(1.5));
      if (bend) { const bx = bend > 0 ? x0 : x0 - P(8) + w; R(g, '#2a2540', bx, y1 - w, P(8), w); R(g, '#544c72', bx, y1 - w, P(8), 1); }
      else R(g, '#141022', x0, y1 - 1, w, 1);
    }
    {
      const xa = X(-80), xb2 = X(60), ya = Y(94), sag = P(18);
      for (let x = xa; x <= xb2; x++) { const f = (x - xa) / (xb2 - xa); R(g, '#171329', x, ya + Math.round(4 * f * (1 - f) * sag), 1, 1); }
    }
    // darkness fade on underside
    fog(g, 0, Y(65), sp.w, sp.h, '#07060f', 0.12, 0.94, Y(178) - Y(65), 6);

    /* main block */
    R(g, C.d5, xl, yt, xr - xl, yb - yt);
    // facade concrete with panels
    const fT = Y(17), fB = Y(56);
    R(g, '#463f60', xl, fT, xr - xl, fB - fT);
    for (let jy = 17 + 13; jy < 56; jy += 13) { R(g, '#3b3553', xl, Y(jy), xr - xl, 1); R(g, '#544c6f', xl, Y(jy) + 1, xr - xl, 1); }
    // window bays
    for (let wx = M.x1 + 18; wx + 16 <= M.x2 - 14; wx += 30) {
      const x0 = X(wx), w = X(wx + 16) - x0, y0 = Y(24), h = Y(45) - y0, roll = r();
      R(g, C.out, x0 - 1, y0 - 1, w + 2, h + 2);
      R(g, C.d7, x0 - 1, y0 + h + 1, w + 2, 1); R(g, C.d2, x0 - 1, y0 + h + 2, w + 2, 1);
      if (roll < 0.42) {
        R(g, C.warm, x0, y0, w, h); R(g, C.warmHi, x0, y0, w, P(2)); R(g, C.warmLo, x0, y0 + h - P(2), w, P(2));
        R(g, '#b07c46', x0 + (w >> 1), y0, 1, h);
        if (r() < 0.5) { const fx = x0 + P(2) + ((r() * (w - P(6))) | 0); R(g, '#3a2a2a', fx, y0 + h - P(7), P(3), P(7)); R(g, '#3a2a2a', fx - 1 + (P(3) >> 1), y0 + h - P(9), P(2), P(2)); }
      } else if (roll < 0.58) {
        R(g, '#8a6a4a', x0, y0, w, h);
        for (let yy = y0 + 1; yy < y0 + h; yy += 2) R(g, '#5e4838', x0, yy, w, 1);
      } else if (roll < 0.66) {
        R(g, '#4a6aa8', x0, y0, w, h); tvWins.push({ x: x0, y: y0, w, h });
      } else {
        R(g, C.glass, x0, y0, w, h);
        for (let i = 0; i < Math.min(w, h) - 3; i += 1) { R(g, C.glassHi, x0 + w - 3 - i, y0 + 2 + i, 1, 1); if (i < Math.min(w, h) - 6) R(g, '#25224a', x0 + w - 6 - i, y0 + 2 + i, 1, 1); }
      }
    }
    // pilasters between bays
    for (let px = M.x1 + 9; px < M.x2 - 8; px += 30) { const x0 = X(px), w = P(5); R(g, '#544c70', x0, fT, w, fB - fT); R(g, '#6a6287', x0 + w - 1, fT, 1, fB - fT); R(g, '#3a3452', x0, fT, 1, fB - fT); }
    // slab band at bottom
    R(g, C.d4, xl, fB, xr - xl, yb - fB); R(g, C.d7, xl, fB, xr - xl, 1); R(g, C.d3, xl, fB + 1, xr - xl, 1);
    D(A, g, C.d3, 0.5, xl, yb - P(3), xr - xl, P(3) - 1);
    // cornice
    const cT = Y(12), cB = Y(17);
    R(g, C.d6, xl, cT, xr - xl, cB - cT); R(g, C.d8, xl, cT, xr - xl, 1); R(g, C.d2, xl, cB - 1, xr - xl, 1); R(g, C.d4, xl, cB - 2, xr - xl, 1);
    for (let dx = M.x1 + 4; dx < M.x2 - 2; dx += 6) R(g, C.d4, X(dx), cB - 2, P(2), 1);
    // parapet
    const pT = Y(4);
    R(g, C.d5, xl, pT, xr - xl, cT - pT);
    D(A, g, C.d4, 0.25, xl, pT + P(2), xr - xl, cT - pT - P(2));
    for (let jx = M.x1 + 26; jx < M.x2; jx += 35) { R(g, C.d3, X(jx), pT, 1, cT - pT); R(g, C.d6, X(jx) + 1, pT, 1, cT - pT); }
    for (let k = 0; k < 26; k++) { const sx = X(lerp(M.x1 + 12, M.x2 - 12, r())), sl = P(lerp(2, 7, r())); R(g, '#544c6e', sx, pT + 1, 1, sl); if (r() < 0.5) R(g, '#544c6e', sx + 1, pT + 1, 1, sl >> 1); }
    // cap stone + lip
    R(g, C.d7, xl, yt, xr - xl, pT - yt); R(g, C.d8, xl, yt + 1, xr - xl, 1);
    D(A, g, C.d6, 0.25, xl, yt + 2, xr - xl, pT - yt - 2);
    R(g, C.d2, xl, pT, xr - xl, 1);
    R(g, C.lip, xl, yt, xr - xl, 1); R(g, C.d9, xl, yt + 1, xr - xl, 1);
    // corner pilasters
    for (const [x0, right] of [[xl, false], [xr - P(10), true]]) {
      const w = P(10);
      R(g, '#5a5378', x0, yt + 2, w, yb - yt - 2);
      for (let by = 4; by < M.h - 2; by += 8) { R(g, C.d4, x0, Y(by), w, 1); R(g, C.d7, x0, Y(by) + 1, w, 1); }
      R(g, right ? C.d9 : C.d6, right ? x0 + w - 2 : x0 + 1, yt + 2, 1, yb - yt - 2);
      R(g, C.d3, right ? x0 : x0 + w - 1, yt + 2, 1, yb - yt - 2);
    }
    // outline (inside the collision rect)
    R(g, C.out, xl, yt + 1, 1, yb - yt - 1); R(g, C.out, xr - 1, yt + 1, 1, yb - yt - 1); R(g, C.out, xl, yb - 1, xr - xl, 1);
    R(g, C.lip, xl, yt, xr - xl, 1);
    // little neon trim under cornice
    for (let x = xl + P(12); x < xr - P(12); x += P(6)) R(g, '#5a2a5a', x, cB, P(3), 1);
  }
  // floating debris chunks
  {
    const r = rng(71);
    for (const [dx, dy, dw, dh] of [[-96, 176, 9, 6], [-36, 190, 6, 5], [42, 181, 11, 7], [108, 196, 5, 4]]) {
      const w = P(dw), h = P(dh), c = mkCanvas(w + 1, h + 1), g = ctx2d(c);
      for (let yy = 0; yy < h; yy++) { const ins = Math.round(Math.abs(yy - h * 0.35) * 0.5 * r()); R(g, '#211c35', ins, yy, w - ins * 2 + (r() < 0.5 ? 1 : 0), 1); }
      R(g, '#3d3658', 0, 0, w, 1); R(g, '#0b0916', 1, h, w - 1, 1);
      A.canvases.push(c);
      debris.push({ c, wx: dx, wy: dy, ph: r() * 6.28 });
    }
  }

  // billboards (soft platforms)
  const boards = [];
  const ADS = [
    { word: 'BRAWL', bg: ['#6a1f5c', '#3d1648'], fg: '#ffcdea', acc: '#ff6fb5' },
    { word: 'SODA', bg: ['#155866', '#14304d'], fg: '#cffaff', acc: '#5fe0ee' },
    { word: 'KO!', bg: ['#6e4416', '#3a1c22'], fg: '#ffe6b0', acc: '#ffb84d' },
    { word: 'RAMEN', bg: ['#6b2020', '#38121e'], fg: '#ffd9c8', acc: '#ff8a6a' },
    { word: 'ARCADE', bg: ['#2c2a7a', '#1a1848'], fg: '#d8d6ff', acc: '#8f8aff' },
    { word: 'GYM', bg: ['#1f5a34', '#12302a'], fg: '#d6ffe0', acc: '#6fe39a' },
  ];
  // highest first, so the poles of tall billboards stand behind the lower ones
  const BB = st.plats.map((pl, i) => ({ pl, ...ADS[i % ADS.length] })).sort((p, q2) => p.pl.y - q2.pl.y);
  for (const bd of BB) {
    const pl = bd.pl, b = new WSprite(A, pl.x1, pl.y, pl.x1 - 1, pl.y - 1, pl.x2 + 1, 0);
    const g = b.g, X = (v) => b.X(v), Y = (v) => b.Y(v);
    const xl = X(pl.x1), xr = X(pl.x2), yt = Y(pl.y), w = xr - xl, cx = X((pl.x1 + pl.x2) / 2);
    // pole + ladder
    const pw = P(4), poleTop = Y(pl.y + 21), poleBot = Y(0);
    R(g, '#130f24', cx - (pw >> 1), poleTop, pw, poleBot - poleTop);
    R(g, '#2c2550', cx - (pw >> 1) + pw - 1, poleTop, 1, poleBot - poleTop);
    for (let yy = poleTop + P(4); yy < poleBot - P(2); yy += P(5)) R(g, '#221c3e', cx - (pw >> 1) - P(2), yy, P(2), 1);
    R(g, '#130f24', cx - P(7), poleBot - P(2), P(14), P(2));
    // catwalk
    R(g, '#1a1530', xl + P(4), Y(pl.y + 22), w - P(8), P(2)); R(g, '#3a3360', xl + P(4), Y(pl.y + 22), w - P(8), 1);
    for (let xx = xl + P(4); xx < xr - P(4); xx += P(5)) R(g, '#1a1530', xx, Y(pl.y + 22) - P(4), 1, P(4));
    R(g, '#1a1530', xl + P(4), Y(pl.y + 22) - P(4), w - P(8), 1);
    // panel
    const py0 = Y(pl.y + 3), py1 = Y(pl.y + 19), px0 = xl + P(2), px1 = xr - P(2);
    const bgR = [c32(bd.bg[1]), c32(mix(bd.bg[1], bd.bg[0], 0.5)), c32(bd.bg[0]), c32(mix(bd.bg[0], bd.acc, 0.25))];
    field(g, px0, py0, px1 - px0, py1 - py0, (x, y) => pick(bgR, 3.2 * (y - py0 + 0.5) / (py1 - py0) + 0.15 * Math.sin(x * 0.2), x, y));
    D(A, g, '#000000', 0.12, px0, py0, px1 - px0, py1 - py0);
    const mk = textMask(bd.word, F5, dot);
    const tx = px0 + ((px1 - px0 - mk.w) >> 1), ty = py0 + ((py1 - py0 - mk.h) >> 1);
    drawMask(g, mix(bd.bg[1], '#000000', 0.45), mk, tx + 1, ty + 1);
    drawMask(g, bd.fg, mk, tx, ty);
    R(g, bd.acc, px0 + P(3), py1 - P(3), Math.max(2, tx - px0 - P(6)), 1); R(g, bd.acc, tx + mk.w + P(3), py0 + P(3), Math.max(2, px1 - tx - mk.w - P(6)), 1);
    // frame
    R(g, '#3b3558', xl, Y(pl.y), w, py0 - Y(pl.y)); R(g, '#25203d', xl, py0 - 1, w, 1);
    R(g, '#3b3558', xl, py1, w, P(2)); R(g, '#1a1530', xl, py1 + P(2) - 1, w, 1);
    R(g, '#3b3558', xl, py0, P(2), py1 - py0); R(g, '#3b3558', xr - P(2), py0, P(2), py1 - py0);
    R(g, '#6a6290', xr - 1, py0, 1, py1 - py0 + P(2));
    for (let xx = xl + P(4); xx < xr - P(3); xx += P(8)) R(g, '#7a72a0', xx, yt + P(2), 1, 1);
    // lamps
    for (const fx of [0.22, 0.78]) { const lx = xl + Math.round(w * fx); R(g, '#1a1530', lx, py1 + P(2), P(3), P(2)); R(g, '#fff2c4', lx, py1 + P(2), P(3), 1); }
    R(g, '#08060f', xl, yt + 1, 1, py1 + P(2) - yt - 1); R(g, '#08060f', xr - 1, yt + 1, 1, py1 + P(2) - yt - 1);
    // top line
    R(g, '#f4f0ff', xl, yt, w, 1); R(g, '#a39bc4', xl, yt + 1, w, 1);
    boards.push(b);
  }

  const rainN = [0, 45, 100][q];
  const rain = rainN ? makeRain(A, rainN, { seed: 3, len: [5, 11], speed: [3.2, 6.0], slope: 0.18, far: '#5a5890', near: '#9a98cc', head: '#c8c6f0', alpha: [0.35, 0.6] }) : null;
  const surfaces = [{ x1: M.x1, x2: M.x2, y: 0 }, ...st.plats];

  function blinkAll(ctx, L, t) {
    if (!L.blinks) return;
    for (let i = 0; i < L.blinks.length; i++) {
      const b = L.blinks[i], ph = mod(t + b.seed * 7, 150);
      if (ph < 50) R(ctx, ph < 25 ? '#ff4a5a' : '#b52a3e', L.dx + b.x, L.dy + b.y, 1, 1);
    }
  }
  function twinkle(ctx, L, t) {
    if (!L.tw || q === 0) return;
    const n = q === 1 ? L.tw.length >> 1 : L.tw.length;
    for (let i = 0; i < n; i++) {
      const w = L.tw[i], st2 = hash(Math.floor((t + w.seed) / (240 + (w.seed % 300))) * 131 + w.seed) < 0.5 ? 1 : 0;
      if (st2 !== w.baked) R(ctx, st2 ? w.on : w.off, L.dx + w.x, L.dy + w.y, w.w, w.h);
    }
  }
  function signOn(sg, t) {
    if (sg.mode === 2) { const k = Math.floor(t / 4); return hash(k * 3 + 7) > 0.35 && (mod(t, 300) > 60 || hash(k) > 0.6); }
    const k = Math.floor(t / 5);
    if (hash(k * 13 + sg.seed * 101) < 0.025) return false;
    const c = mod(t + sg.seed * 211, 900);
    if (c < 30) return ((c >> 2) & 1) === 0;
    return true;
  }

  return {
    drawBack(ctx, cam, t) {
      sky.draw(ctx, cam);
      for (let i = 0; i < twStars.length; i++) {
        const st2 = twStars[i], ph = mod(t * 0.7 + st2.seed, 240);
        if (ph < 24) { const x = sky.dx + st2.x, y = sky.dy + st2.y; R(ctx, '#ffffff', x, y, 1, 1); if (ph > 6 && ph < 18) { R(ctx, '#8c8ad0', x - 1, y, 3, 1); R(ctx, '#8c8ad0', x, y - 1, 1, 3); R(ctx, '#ffffff', x, y, 1, 1); } }
      }
      // blimp drifts across the sky
      {
        const span = sky.w + blimp.w * 2, bx = mod(Math.round(t * 0.06 * s) + 200, span) - blimp.w;
        const by = sky.V(-142);
        const x = sky.dx + bx, y = sky.dy + by;
        if (x < A.W && x + blimp.w > 0) {
          ctx.drawImage(blimp.c, x, y);
          if (mod(t, 90) < 10) R(ctx, '#ff5060', x + blimp.tailX, y + blimp.lightY, 1, 1);
          if (mod(t + 45, 90) < 10) R(ctx, '#7cff9a', x + blimp.noseX, y + blimp.lightY, 1, 1);
        }
      }
      L1.draw(ctx, cam); blinkAll(ctx, L1, t);
      L2.draw(ctx, cam); blinkAll(ctx, L2, t); twinkle(ctx, L2, t);
      // train on the elevated track
      {
        const cyc = 1500, k = Math.floor(t / cyc), ph = t - k * cyc, dir = k & 1 ? -1 : 1, spd = 1.1;
        const span = (L2.xb - L2.xa) + train.w / s;
        const ux = ph * spd;
        if (ux < span) {
          const lx = dir > 0 ? L2.xa - train.w / s + ux : L2.xb - ux;
          const x = L2.dx + L2.X(lx), y = L2.dy + L2.V(trackV) - train.h + 1;
          if (dir > 0) ctx.drawImage(train.c, x, y);
          else { ctx.save(); ctx.translate(x + train.w, y); ctx.scale(-1, 1); ctx.drawImage(train.c, 0, 0); ctx.restore(); }
        }
      }
      L3.draw(ctx, cam); blinkAll(ctx, L3, t); twinkle(ctx, L3, t);
      for (let i = 0; i < signs.length; i++) { const sg = signs[i]; if (signOn(sg, t)) ctx.drawImage(sg.spr, sg.L.dx + sg.x, sg.L.dy + sg.y); }
      L4.draw(ctx, cam); blinkAll(ctx, L4, t); twinkle(ctx, L4, t);
    },
    drawStage(ctx, cam, t) {
      for (const d of debris) {
        const x = Math.round((d.wx - cam.x) * s + A.W / 2), y = Math.round((d.wy - cam.y) * s + A.H / 2 + Math.sin(t * 0.025 + d.ph) * 1.6 * s);
        if (y < A.H && y + d.c.height > 0) ctx.drawImage(d.c, x, y);
      }
      sp.draw(ctx, cam);
      if (mod(t, 120) < 40) R(ctx, '#ff4a5a', sp.x + sp.beacon.x, sp.y + sp.beacon.y, P(2), P(2));
      if (q > 0) for (let i = 0; i < tvWins.length; i++) {
        const w = tvWins[i], h = hash(Math.floor(t / 7) + i * 31);
        R(ctx, h < 0.3 ? '#3a5aa0' : h < 0.6 ? '#6a8acc' : h < 0.85 ? '#5070b8' : '#a0b8e8', sp.x + w.x, sp.y + w.y, w.w, w.h);
      }
      for (const b of boards) b.draw(ctx, cam);
      if (rain && q === 2) {
        for (let i = 0; i < 10; i++) {
          const per = 22, tt = t + i * 37, k = Math.floor(tt / per), ph = tt - k * per;
          if (ph > 6) continue;
          const sf = surfaces[Math.floor(hash(k * 7 + i) * surfaces.length)], wx = lerp(sf.x1 + 4, sf.x2 - 4, hash(k * 11 + i * 3));
          const x = Math.round((wx - cam.x) * s + A.W / 2), y = Math.round((sf.y - cam.y) * s + A.H / 2);
          if (ph < 3) R(ctx, '#c8c6f0', x, y - 2, 1, 1); else { R(ctx, '#a8a6dc', x - 1, y - 1, 1, 1); R(ctx, '#a8a6dc', x + 1, y - 1, 1, 1); }
        }
      }
    },
    drawFront(ctx, cam, t) { if (rain) rain(ctx, cam, t); },
  };
}

/* ============================================================ CITADEL */
function buildCitadel(A) {
  const s = A.s, q = A.q;
  const P = (v) => Math.max(1, Math.round(v * s));
  const st = A.def, M = st.main;

  /* sky: gradient + stacked puff-cloud banks (normal + lightning-lit variant) */
  const sky = new Layer(A, 0.02, 0.03, { opaque: true, margin: 40 });
  const skyLit = new Layer(A, 0.02, 0.03, { opaque: true, margin: 40 });
  {
    const gr = ['#050409', '#08060f', '#0b0915', '#0f0c1c', '#140f24', '#19132c', '#1f1735', '#261c3f'].map((c) => c32(c));
    const grL = ['#151230', '#1c183c', '#242048', '#2d2856', '#373064', '#433a72', '#504582', '#5e5292'].map((c) => c32(c));
    const gi = (y) => { const v = (y + sky.oy + 0.5) / s - TYPY * sky.py; return 0.3 + 7 * sstep(-230, 120, v); };
    field(sky.g, 0, 0, sky.w, sky.h, (x, y) => pick(gr, gi(y), x, y, 2.2));
    field(skyLit.g, 0, 0, sky.w, sky.h, (x, y) => pick(grL, gi(y) + 0.6, x, y, 2.2));
    const r = rng(4242), U = (v) => v * s;
    const glowX = sky.X(50);
    const nzB = makeNoise(4343);
    const banks = [
      { v: -176, rr: [6, 14], wave: 10, gap: 0.38, tall: 0.05, fall: 6, belly: 6, ramp: ['#09070f', '#0c0a16', '#110d1e', '#161127', '#1c1630', '#3a3060'] },
      { v: -120, rr: [10, 26], wave: 22, gap: 0.3, tall: 0.18, fall: 10, belly: 9, ramp: ['#0b0914', '#100c1d', '#161128', '#1e1633', '#281e42', '#4c3f78'] },
      { v: -52, rr: [13, 34], wave: 26, gap: 0.22, tall: 0.25, fall: 12, belly: 10, warm: 0.7, ramp: ['#0d0a18', '#130f22', '#1b142e', '#251c3c', '#31254c', '#5a4a88'] },
      { v: 22, rr: [16, 42], wave: 18, gap: 0.0, tall: 0.2, fall: 14, belly: 12, warm: 1, ramp: ['#100c1d', '#171127', '#201834', '#2b2043', '#392a55', '#665494'] },
    ];
    const warmR = ['#1c0a1a', '#2e0e28', '#441334', '#5e1a40', '#7c2249', '#a02e52'].map((c) => c32(c));
    banks.forEach((bk, bi) => {
      const puffs = [];
      const flats = [];
      for (let x = -U(30); x < sky.w + U(30);) {
        const nx = (x + sky.ox) / s;
        const gapN = fbm(nzB, nx / 120 + bi * 7, bi * 3.1, 2);
        let rad = U(lerp(bk.rr[0], bk.rr[1], r()));
        if (gapN < bk.gap) { x += rad * 0.8; continue; }
        const base = sky.V(bk.v + (fbm(nzB, nx / 90, 10 + bi, 2) - 0.5) * bk.wave * 2);
        if (r() < bk.tall) { // towering mass
          const tr = rad * lerp(1.2, 1.6, r());
          puffs.push({ x, y: base - tr * 0.9, r: tr, flat: base + U(5) });
          puffs.push({ x: x + tr * 0.5, y: base - tr * 1.6, r: tr * 0.6, flat: base });
          rad = tr;
        } else {
          puffs.push({ x, y: base - rad * lerp(0.1, 0.65, r()), r: rad, flat: base + U(lerp(3, 8, r())) });
          if (r() < 0.4) puffs.push({ x: x + rad * lerp(-0.4, 0.4, r()), y: base - rad * lerp(0.8, 1.25, r()), r: rad * lerp(0.35, 0.6, r()), flat: base });
        }
        x += rad * lerp(0.75, 1.35, r());
      }
      const m = puffMask(sky.w, sky.h, puffs, sky.h, false);
      const rp = bk.ramp.map((c) => c32(c)), rpL = bk.ramp.map((c) => c32(mix(c, '#cfc6f6', 0.45)));
      const warmAt = bk.warm ? (x, y, db) => (db < U(16) ? bk.warm * Math.max(0, 1 - Math.abs(x - glowX) / U(190)) * (1 - db / U(16)) * 1.1 : 0) : null;
      shadeMask(sky.g, m, sky.w, sky.h, rp, { rim: 1, fall: U(bk.fall), belly: U(bk.belly), warm: warmAt, ramp32src: bk.ramp, warmCol: '#b0285a' });
      shadeMask(skyLit.g, m, sky.w, sky.h, rpL, { rim: 1, fall: U(bk.fall + 4), belly: U(4) });
    });
  }

  /* lightning bolts */
  const bolts = [];
  for (let k = 0; k < 3; k++) {
    const r = rng(900 + k), pts = [[0, 0]], branches = [];
    let x = 0, y = 0;
    while (y < 190) { x += (r() - 0.5) * 22; y += lerp(6, 16, r()); pts.push([x, y]); if (r() < 0.22 && y < 150) branches.push(pts.length - 1); }
    let minX = 0, maxX = 0;
    const segs = [];
    for (let i = 1; i < pts.length; i++) segs.push([pts[i - 1], pts[i], 2]);
    for (const bi of branches) {
      let [bx, by] = pts[bi]; const dir = r() < 0.5 ? -1 : 1;
      for (let j = 0; j < 3 + ((r() * 3) | 0); j++) { const nx = bx + dir * lerp(4, 12, r()), ny = by + lerp(5, 12, r()); segs.push([[bx, by], [nx, ny], 1]); bx = nx; by = ny; }
    }
    for (const sg of segs) for (const p of [sg[0], sg[1]]) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); }
    const pad = 4, w = Math.round((maxX - minX) * s) + pad * 2, h = Math.round(200 * s) + pad * 2, c = mkCanvas(w, h), g = ctx2d(c);
    const tx = (p) => Math.round((p[0] - minX) * s) + pad, ty = (p) => Math.round(p[1] * s) + pad;
    for (const [a, b] of segs) line(g, pat(A, '#6a5fc0', 0.5), tx(a) - 2, ty(a) - 2, tx(b) - 2, ty(b) - 2, 5);
    for (const [a, b, wgt] of segs) { const t2 = wgt > 1 ? 3 : 2, o2 = t2 >> 1; line(g, '#a79cf2', tx(a) - o2, ty(a) - o2, tx(b) - o2, ty(b) - o2, t2); }
    for (const [a, b, wgt] of segs) line(g, wgt > 1 ? '#ffffff' : '#e6e0ff', tx(a), ty(a), tx(b), ty(b), wgt > 1 && s >= 1.25 ? 2 : 1);
    A.canvases.push(c);
    bolts.push({ c, ox: Math.round(minX * s) - pad });
  }

  /* cloud bands (tileable, animated scroll) */
  // tileable puff-cloud band; rows are drawn back to front
  function puffBand(seed, wU, hU, rows) {
    const w = Math.round(wU * s), h = Math.round(hU * s), c = mkCanvas(w, h), g = ctx2d(c), r = rng(seed), U = (v) => v * s;
    for (const o of rows) {
      const base0 = Math.round(h * o.base), puffs = [], nzp = makeNoise(seed + 5), cells = Math.max(2, Math.round(wU / 110));
      for (let x = 0; x < w;) {
        const rad = U(lerp(o.rr[0], o.rr[1], r())), u = (x / w) * cells;
        if (o.gap && fbm(nzp, u, 1.5, 2, cells) < o.gap) { x += rad * 0.8; continue; }
        const base = base0 + Math.round((fbm(nzp, u * 2, 4.5, 2, cells * 2) - 0.5) * U(o.wave || 0) * 2);
        puffs.push({ x, y: base - rad * lerp(0.1, 0.7, r()), r: rad, flat: o.solid ? h : base + U(lerp(3, o.flatOff ?? 6, r())) });
        if (r() < 0.5) puffs.push({ x: x + rad * lerp(-0.4, 0.4, r()), y: base - rad * lerp(0.8, 1.3, r()), r: rad * lerp(0.4, 0.65, r()), flat: base });
        x += rad * lerp(0.6, 1.2, r());
      }
      const m = puffMask(w, h, puffs, h, true);
      if (o.solid) m.fill(1, Math.round(base0 + U(o.wave || 0)) * w, h * w);
      shadeMask(g, m, w, h, o.ramp.map((q2) => c32(q2)), { rim: 1, fall: U(o.fall ?? 10), belly: U(o.belly ?? 8), body: o.body });
    }
    A.canvases.push(c);
    return c;
  }
  // wind-driven scud streaks (fast, thin) give the storm its motion
  function streakBand(seed, wU, hU, n, ramp) {
    const w = Math.round(wU * s), h = Math.round(hU * s), c = mkCanvas(w, h), g = ctx2d(c), r = rng(seed), U = (v) => v * s, puffs = [];
    for (let i = 0; i < n; i++) {
      const cx = r() * w, cy = U(lerp(10, hU - 8, r())), rx = U(lerp(24, 60, r())), ry = U(lerp(3, 6, r()));
      puffs.push({ x: cx, y: cy, r: rx, ry, flat: cy + ry * 0.6 });
      for (let k = 0; k < 5; k++) { const px = cx + (r() - 0.5) * rx * 1.2, pr = U(lerp(4, 10, r())); puffs.push({ x: px, y: cy - ry * lerp(0.2, 0.9, r()), r: pr, ry: pr * 0.75, flat: cy + ry * 0.6 }); }
    }
    const m = puffMask(w, h, puffs, h, true);
    shadeMask(g, m, w, h, ramp.map((q2) => c32(q2)), { rim: 1, fall: U(6), belly: U(4), body: 1.8 });
    A.canvases.push(c);
    return c;
  }
  const hiBand = new Band(A, 0.06, 0.05, streakBand(611, 900, 64, 7, ['#0b0913', '#100c1b', '#161125', '#1d1630', '#261c3c', '#34274e']), -150, 0.22);
  const midBand = new Band(A, 0.1, 0.07, streakBand(612, 1000, 56, 6, ['#0d0a17', '#130f20', '#1a142b', '#231a37', '#2e2245', '#3d2e58']), -70, 0.34);
  const seaBand = new Band(A, 0.26, 0.22, puffBand(622, 760, 230, [
    { base: 0.2, rr: [12, 28], solid: true, fall: 16, belly: 4, body: 1.2, ramp: ['#0e0a1b', '#151026', '#1d1632', '#271e41', '#342852', '#463565'] },
    { base: 0.42, rr: [14, 30], solid: true, fall: 18, belly: 4, body: 1.0, ramp: ['#0c0917', '#120e21', '#19132c', '#221a39', '#2e2349', '#3d2f5c'] },
  ]), 84, -0.08);
  const nearBand = new Band(A, 0.55, 0.5, puffBand(633, 820, 260, [
    { base: 0.16, rr: [18, 40], solid: true, fall: 20, belly: 4, body: 0.9, ramp: ['#09070f', '#0e0b18', '#141022', '#1b152d', '#251c3a', '#31264a'] },
  ]), 168, -0.16);

  /* mountains */
  const mtn = new Layer(A, 0.07, 0.05, { below: '#120e20' });
  {
    const g = mtn.g;
    for (const [vBase, hMin, hMax, col, lit, rim, seed, n] of [[34, 30, 92, '#191329', '#251d3c', '#3b3160', 1, 13], [60, 18, 56, '#110d1d', '#1a142b', '#2c2448', 2, 17]]) {
      const r = rng(800 + seed), nz = makeNoise(800 + seed), peaks = [];
      for (let i = 0; i < n; i++) peaks.push({ x: lerp(mtn.xa, mtn.xb, (i + r()) / n), h: lerp(hMin, hMax, r() * r() * 0.6 + r() * 0.4), sl: lerp(0.7, 1.5, r()), sr: lerp(0.8, 1.7, r()) });
      for (let x = 0; x < mtn.w; x++) {
        const lx = (x + mtn.ox) / s;
        let best = -1e9, side = 0, pk = null;
        for (const p of peaks) { const d = lx - p.x, hh = p.h - Math.abs(d) * (d < 0 ? p.sl : p.sr); if (hh > best) { best = hh; side = d < 0 ? -1 : 1; pk = p; } }
        best = Math.max(0, best + (nz(lx / 5, seed * 3) - 0.5) * 5 + (nz(lx / 17, seed * 5) - 0.5) * 8);
        const y = mtn.V(vBase - best);
        R(g, col, x, y, 1, mtn.h - y);
        if (side < 0) {
          const depth = Math.round((pk.h - (pk.x - lx) * pk.sl * 0.2) * s * 0.35 * (0.6 + nz(lx / 9, 9) * 0.8));
          R(g, lit, x, y, 1, Math.max(1, depth)); R(g, rim, x, y, 1, 1);
        }
      }
    }
    fogL(mtn, '#2a2142', 30, 120, 0, 0.8);
    mtn.trim();
  }

  /* citadel */
  const cit = new Layer(A, 0.15, 0.1, { below: '#0b0913' });
  const citWin = [], orb = {};
  {
    const g = cit.g, r = rng(909), X = (v) => cit.X(v), V = (v) => cit.V(v);
    const K = { body: '#0d0a16', b2: '#120e1d', edge: '#08060e', rim: '#2b2342', rim2: '#1e182e', win: '#ff3d6e', win2: '#d73cff', winD: '#5a1830', banner: '#7d1430', bannerD: '#4e0c22', sig: '#e04cff' };
    const cx0 = 50;
    // rock spire base: craggy cliff, lit on the left, strata ledges, a few carved windows
    {
      const nz = makeNoise(919), rows = [];
      for (let y = V(-4); y < cit.h; y++) {
        const v = (y + cit.oy) / s - TYPY * cit.py, f = clamp((v + 4) / 120, 0, 1);
        const jag = (q) => (fbm(nz, v / 7, q, 3) - 0.5) * 34 + (nz(v / 2.5, q + 3) - 0.5) * 6;
        const x0 = X(cx0 - (96 + f * 120 + jag(1))), x1 = X(cx0 + (96 + f * 120 + (fbm(nz, v / 14, 7, 2) - 0.5) * 30));
        rows.push([y, x0, x1]);
        R(g, '#120e1c', x0, y, x1 - x0, 1);
        const band = Math.max(1, Math.round((P(10) + (nz(v / 4, 21) - 0.5) * P(10))));
        R(g, '#1b1529', x0, y, band, 1); R(g, '#2f2749', x0, y, 1, 1);
        R(g, '#0e0b16', x1 - P(4), y, P(4), 1);
      }
      for (let i = 0; i < 30; i++) {
        const row = rows[Math.floor(r() * rows.length * 0.8)], yy = row[0], w = P(lerp(8, 30, r()));
        const xx = Math.round(lerp(row[1] + P(6), row[2] - P(6) - w, r()));
        R(g, '#1f1830', xx, yy, w, 1); R(g, '#09070e', xx + 1, yy + 1, w - 1, 1);
      }
      for (let i = 0; i < 7; i++) {
        const row = rows[Math.floor(lerp(0.1, 0.55, r()) * rows.length)], xx = Math.round(lerp(row[1] + P(14), row[2] - P(14), r()));
        R(g, '#060409', xx - 1, row[0] - 1, P(2) + 2, P(3) + 2); R(g, r() < 0.6 ? '#c8304e' : '#8a2a9a', xx, row[0], P(2), P(3));
      }
    }
    function tower(cx, w, top, bot, o = {}) {
      const x0 = X(cx - w / 2), x1 = X(cx + w / 2), y0 = V(top), y1 = V(bot);
      R(g, K.body, x0, y0, x1 - x0, y1 - y0);
      R(g, K.rim, x0, y0, 1, y1 - y0); R(g, K.edge, x1 - 1, y0, 1, y1 - y0);
      if (o.cren) { const mw = P(3); for (let x = x0; x < x1 - 1; x += mw * 2) R(g, K.body, x, y0 - P(3), Math.min(mw, x1 - x), P(3)); R(g, K.rim, x0, y0 - P(3), 1, P(3)); }
      if (o.roof) {
        const rh = P(o.roof), ov = P(2), wpx = x1 - x0 + ov * 2;
        for (let i = 0; i < rh; i++) { const hw = Math.max(1, Math.round(((i + 1) / rh) * wpx / 2)); const mx = (x0 + x1) >> 1; R(g, K.b2, mx - hw, y0 - rh + i, hw * 2, 1); R(g, K.rim, mx - hw, y0 - rh + i, 1, 1); }
        R(g, K.b2, ((x0 + x1) >> 1), y0 - rh - P(5), 1, P(5));
        if (o.flag) { const fx = ((x0 + x1) >> 1) + 1, fy = y0 - rh - P(5); R(g, K.banner, fx, fy, P(5), P(2)); R(g, K.bannerD, fx + P(3), fy + P(2), P(2), 1); }
      }
      // windows: narrow slits
      const n = o.wins ?? 3;
      for (let i = 0; i < n; i++) {
        const wy = V(lerp(top + 6, bot - 8, (i + 0.5) / n)), wx = ((x0 + x1) >> 1) - (w > 14 ? P(4) : 0);
        for (let j = 0; j < (w > 14 ? 2 : 1); j++) {
          const xx = wx + j * P(8), lit = r() < 0.6, col = r() < 0.7 ? K.win : K.win2;
          R(g, lit ? col : K.winD, xx, wy, P(1.4), P(4));
          if (lit) { R(g, mix(col, '#ffffff', 0.4), xx, wy, P(1.4), 1); citWin.push({ x: xx, y: wy, w: P(1.4), h: P(4), c: col, seed: (r() * 1e6) | 0 }); }
        }
      }
    }
    // outer wall
    {
      const x0 = X(cx0 - 120), x1 = X(cx0 + 120), y0 = V(-8), y1 = V(14);
      R(g, K.body, x0, y0, x1 - x0, y1 - y0); R(g, K.rim, x0, y0, x1 - x0, 1);
      for (let x = x0; x < x1; x += P(6)) R(g, K.body, x, y0 - P(3), P(3), P(3));
      for (let x = x0 + P(10); x < x1 - P(10); x += P(16)) { const lit = r() < 0.4; R(g, lit ? K.win : K.winD, x, y0 + P(6), P(1.4), P(3)); }
    }
    // side towers
    tower(cx0 - 118, 22, -72, 14, { roof: 30, flag: true, wins: 4 });
    tower(cx0 + 118, 22, -66, 14, { roof: 28, flag: true, wins: 4 });
    tower(cx0 - 74, 18, -50, 0, { cren: true, wins: 3 });
    tower(cx0 + 76, 18, -56, 0, { cren: true, wins: 3 });
    // connecting walls with arches
    for (const [a, b, vt] of [[-107, -83, -30], [83, 107, -34], [-65, -36, -40], [36, 67, -44]]) {
      const x0 = X(cx0 + a), x1 = X(cx0 + b), y0 = V(vt);
      R(g, K.body, x0, y0, x1 - x0, V(4) - y0); R(g, K.rim, x0, y0, x1 - x0, 1);
      for (let x = x0; x < x1; x += P(5)) R(g, K.body, x, y0 - P(2), P(2.5), P(2));
    }
    // keep
    tower(cx0, 64, -104, 2, { cren: true, wins: 0 });
    {
      // keep windows: rows of arched windows
      for (let row = 0; row < 4; row++) for (let i = -2; i <= 2; i++) {
        const wx = X(cx0 + i * 11 - 1.5), wy = V(-92 + row * 22), lit = r() < 0.55, col = r() < 0.6 ? K.win : K.win2;
        R(g, lit ? col : K.winD, wx, wy + 1, P(3), P(6)); R(g, lit ? col : K.winD, wx + 1, wy, Math.max(1, P(3) - 2), 1);
        if (lit) { R(g, mix(col, '#ffffff', 0.45), wx + 1, wy + 1, Math.max(1, P(3) - 2), 1); citWin.push({ x: wx, y: wy + 1, w: P(3), h: P(6), c: col, seed: (r() * 1e6) | 0 }); }
      }
      // banners on the keep face
      for (const bx of [-25, 25]) {
        const x0 = X(cx0 + bx - 5), w = P(10), y0 = V(-98), h = P(50);
        R(g, K.edge, x0 - P(1), y0 - P(2), w + P(2), P(2));
        R(g, K.banner, x0, y0, w, h);
        R(g, K.bannerD, x0 + w - P(2), y0, P(2), h); R(g, mix(K.banner, '#ffffff', 0.15), x0, y0, 1, h);
        for (let i = 0; i < P(5); i++) { R(g, K.body, x0 + (w >> 1) - i, y0 + h - P(5) + i, i * 2 + 1, 1); }
        const sy = y0 + P(10);
        R(g, K.sig, x0 + (w >> 1) - P(2), sy, P(4), 1); R(g, K.sig, x0 + (w >> 1) - P(2), sy + P(2), P(4), 1); R(g, K.sig, x0 + (w >> 1) - P(2), sy + P(4), P(4), 1); R(g, K.sig, x0 + (w >> 1) - P(2), sy, 1, P(4) + 1);
        R(g, '#8a1c64', x0 + (w >> 1) - P(2), sy + P(6), P(4), 1);
      }
    }
    // keep gate: arched door with a hot glow
    {
      const gx = X(cx0 - 8), gw = X(cx0 + 8) - gx, gy = V(-16), gb = V(2), ar = gw >> 1;
      for (let y = gy; y < gb; y++) {
        const dy = y - gy, hw = dy < ar ? Math.round(Math.sqrt(Math.max(0, ar * ar - (ar - dy) * (ar - dy)))) : ar;
        R(g, '#1a0610', gx + ar - hw, y, hw * 2, 1);
        if (hw > 1) R(g, dy > (gb - gy) * 0.45 ? '#7a1630' : '#3e0a1e', gx + ar - hw + 1, y, hw * 2 - 2, 1);
      }
      R(g, '#c02a48', gx + 1, gb - P(2), gw - 2, 1);
      for (let x = gx + P(3); x < gx + gw - 1; x += P(3)) R(g, '#1a0610', x, gy + ar, 1, gb - gy - ar);
    }
    // central spire
    tower(cx0, 20, -150, -104, { roof: 34, wins: 2 });
    orb.x = X(cx0); orb.y = V(-150) - P(34) - P(9);
    disc(g, '#3a0f44', orb.x + 0.5, orb.y + 0.5, P(4));
    // big rose window on keep
    {
      const rx = X(cx0) + 0.5, ry = V(-120) + 0.5;
      disc(g, K.edge, rx, ry, P(7)); disc(g, '#6a1250', rx, ry, P(6)); disc(g, '#b02a8a', rx, ry, P(4)); disc(g, '#f070e0', rx, ry, P(1.6));
      R(g, K.edge, Math.round(rx) - P(6), Math.round(ry), P(12), 1); R(g, K.edge, Math.round(rx), Math.round(ry) - P(6), 1, P(12));
    }
    fogL(cit, '#2a2142', 4, 96, 0, 0.62, 6);
    cit.trim();
  }
  // lightning rim overlay for mountains + citadel
  function rimOverlay(L, col) {
    const d = L.g.getImageData(0, 0, L.w, L.h).data, c = mkCanvas(L.w, L.h), g = ctx2d(c);
    const img = new ImageData(L.w, L.h), u = new Uint32Array(img.data.buffer), C1 = c32(col), C2 = c32(mix(col, '#000000', 0.45));
    for (let y = 1; y < L.h; y++) for (let x = 1; x < L.w - 1; x++) {
      const i = y * L.w + x;
      if (!d[i * 4 + 3]) continue;
      if (!d[(i - L.w) * 4 + 3]) u[i] = C1;
      else if (!d[(i - 1) * 4 + 3] || !d[(i + 1) * 4 + 3]) u[i] = C2;
      else if (y > 1 && !d[(i - 2 * L.w) * 4 + 3] && bth(x, y) < 0.5) u[i] = C2;
    }
    g.putImageData(img, 0, 0); A.canvases.push(c);
    return c;
  }
  const mtnRim = rimOverlay(mtn, '#8c82c8'), citRim = rimOverlay(cit, '#9a8fd8');
  const orbSpr = [0, 1, 2].map((k) => {
    const r0 = P(4) + 3, c = mkCanvas(r0 * 2 + 1, r0 * 2 + 1), g = ctx2d(c);
    field(g, 0, 0, c.width, c.height, (x, y) => {
      const d = Math.hypot(x - r0, y - r0) / (P(4));
      if (d < 0.45) return c32('#ffe0ff'); if (d < 0.8) return c32('#ff6af0'); if (d < 1.05) return c32('#c02ac8');
      if (d < 1.05 + 0.25 * (k + 1) && bth(x, y) < 0.5 - d * 0.2) return c32('#7a1c8a');
      return 0;
    });
    A.canvases.push(c);
    return c;
  });

  /* ---- stage */
  const C = { out: '#07060c', top: '#d8d1e6', top2: '#9c94b2', flag: '#6b6580', flagD: '#3c3750', s1: '#4b465c', s2: '#524c64', s3: '#463f57', hi: '#6f6886', hi2: '#615b78', sh: '#2c2839', mort: '#1c1925', iron: '#2b2f3b', ironHi: '#5f6678', rivet: '#9aa1b4' };
  const sp = new WSprite(A, M.x1, M.y, M.x1 - 1, -44, M.x2 + 1, 260);
  {
    const g = sp.g, X = (v) => sp.X(v), Y = (v) => sp.Y(v), r = rng(1001);
    const xl = X(M.x1), xr = X(M.x2), yt = Y(0), yb = Y(M.h);
    // keel (stepped inverted courses)
    const courses = [[72, 88, 14], [88, 103, 34], [103, 117, 62], [117, 130, 96], [130, 142, 134], [142, 152, 170], [152, 160, 200]];
    for (const [ya, yb2, ins] of courses) {
      const x0 = X(M.x1 + ins), x1 = X(M.x2 - ins), y0 = Y(ya), y1 = Y(yb2);
      R(g, C.s3, x0, y0, x1 - x0, y1 - y0);
      let bx = M.x1 + ins + r() * 10;
      while (bx < M.x2 - ins) { const bw2 = lerp(16, 26, r()); R(g, C.mort, X(bx), y0, 1, y1 - y0); bx += bw2; }
      R(g, C.hi2, x0, y0, x1 - x0, 1); R(g, C.mort, x0, y1 - 1, x1 - x0, 1);
      R(g, C.out, x0, y0, 1, y1 - y0); R(g, C.out, x1 - 1, y0, 1, y1 - y0);
    }
    // tip spike
    for (let i = 0, tw = X(40) - X(-40); i < P(26); i++) { const hw = Math.round(tw / 2 * (1 - i / P(26))); R(g, C.s3, X(0) - hw, Y(160) + i, hw * 2, 1); R(g, C.out, X(0) - hw, Y(160) + i, 1, 1); R(g, C.out, X(0) + hw - 1, Y(160) + i, 1, 1); }
    // chains hang from the lowest course that covers them
    const lw = Math.max(3, P(4)), lh = Math.max(4, P(6)), step = lh - Math.max(1, P(1.5));
    for (const [cxw, len] of [[-219, 64], [-163, 104], [163, 90], [219, 50]]) {
      let ya = M.h;
      for (const [ca, cb, ins] of courses) if (Math.abs(cxw) < (M.x2 - ins) - 3) ya = cb;
      const x = X(cxw), x0 = x - (lw >> 1);
      R(g, C.iron, x - P(3), Y(ya) - 1, P(6), P(3)); R(g, C.ironHi, x - P(3), Y(ya) - 1, P(6), 1);
      for (let y = Y(ya) + P(2), k = 0; y < Y(ya + len); y += step, k++) {
        if (k % 2 === 0) { // face-on link: hollow ring
          R(g, '#5a6072', x0, y, lw - 1, 1); R(g, '#5a6072', x0, y, 1, lh - 1);
          R(g, '#2a2d38', x0 + lw - 1, y + 1, 1, lh - 1); R(g, '#2a2d38', x0 + 1, y + lh - 1, lw - 1, 1);
          R(g, '#3c4150', x0 + lw - 1, y, 1, 1); R(g, '#3c4150', x0, y + lh - 1, 1, 1);
        } else { R(g, '#2a2d38', x, y - 1, 1, lh + 2); R(g, '#6a7084', x - 1 + (lw & 1), y, 1, lh); }
      }
    }
    fog(g, 0, Y(73), sp.w, sp.h, '#06050b', 0.12, 0.95, Y(190) - Y(73), 6);
    // glowing cracks (after the fog so they keep glowing)
    for (let i = 0; i < 5; i++) {
      let x = X(lerp(-110, 110, r())), y = Y(lerp(76, 112, r()));
      const n = P(lerp(8, 18, r()));
      for (let j = 0; j < n; j++) { R(g, j < n * 0.3 ? '#d24ad0' : '#7a2280', x, y, 1, 1); y++; if (r() < 0.45) x += r() < 0.5 ? -1 : 1; }
    }
    // braziers' warm light on the walkway top (baked)
    // main block: flagstone walk + stone face
    R(g, C.s1, xl, yt, xr - xl, yb - yt);
    const fT = Y(5);
    R(g, C.flag, xl, yt, xr - xl, fT - yt);
    for (let jx = M.x1 + 14; jx < M.x2; jx += 19) R(g, C.flagD, X(jx), yt + 2, 1, fT - yt - 2);
    R(g, C.top2, xl, yt + 1, xr - xl, 1);
    R(g, C.sh, xl, fT, xr - xl, P(2));
    // stone courses
    const rowsY = [7, 20, 33, 46, 58];
    for (let ri = 0; ri < rowsY.length - 1; ri++) {
      const y0 = Y(rowsY[ri]), y1 = Y(rowsY[ri + 1]);
      let bx = M.x1 + (ri % 2 ? -11 : 0);
      while (bx < M.x2) {
        const bw2 = lerp(20, 30, r()), x0 = Math.max(xl, X(bx)), x1 = Math.min(xr, X(bx + bw2));
        const tone = [C.s1, C.s2, C.s3][(r() * 3) | 0];
        R(g, tone, x0, y0, x1 - x0, y1 - y0);
        R(g, C.hi, x0, y0, x1 - x0, 1); R(g, C.hi2, x0, y0, 1, y1 - y0);
        R(g, C.sh, x0, y1 - 2, x1 - x0, 1); R(g, C.sh, x1 - 2, y0, 1, y1 - y0);
        R(g, C.mort, x0, y1 - 1, x1 - x0, 1); R(g, C.mort, x1 - 1, y0, 1, y1 - y0);
        if (r() < 0.22) { let cxp = x0 + P(4) + ((r() * (x1 - x0 - P(8))) | 0), cyp = y0 + 2; for (let j = 0; j < y1 - y0 - 4; j++) { R(g, C.mort, cxp, cyp + j, 1, 1); if (r() < 0.35) cxp += r() < 0.5 ? -1 : 1; } }
        if (r() < 0.35) R(g, mix(tone, C.sh, 0.35), x0 + 1, y1 - 2 - Math.max(1, (y1 - y0) >> 2), x1 - x0 - 3, Math.max(1, (y1 - y0) >> 2));
        for (let k = 0, nk = (r() * 3) | 0; k < nk; k++) { const px = x0 + 2 + ((r() * (x1 - x0 - 5)) | 0), py = y0 + 2 + ((r() * (y1 - y0 - 5)) | 0); R(g, C.mort, px, py, 1, 1); R(g, C.hi, px, py + 1, 1, 1); }
        bx += bw2;
      }
    }
    // iron band with rivets
    const iT = Y(58), iB = Y(65);
    R(g, C.iron, xl, iT, xr - xl, iB - iT); R(g, C.ironHi, xl, iT, xr - xl, 1); R(g, '#14161c', xl, iB - 1, xr - xl, 1);
    for (let rx = M.x1 + 6; rx < M.x2 - 3; rx += 12) { const x = X(rx), y = Y(61) - (P(2) >> 1); R(g, '#14161c', x, y, P(2) + 1, P(2) + 1); R(g, C.rivet, x, y, P(2), P(2)); R(g, '#e0e4ee', x, y, 1, 1); }
    R(g, C.s3, xl, iB, xr - xl, yb - iB); R(g, C.sh, xl, iB, xr - xl, 1); D(A, g, C.mort, 0.5, xl, yb - P(3), xr - xl, P(3));
    // end buttresses with iron corner caps
    for (const right of [false, true]) {
      const w = P(16), x0 = right ? xr - w : xl;
      for (let k = 0, by = 0; by < M.h - 6; by += 13, k++) {
        const y0 = Y(by + (by ? 0 : 5)), y1 = Y(Math.min(M.h - 7, by + 13)), ww = k % 2 ? w : w - P(5), xx = right ? xr - ww : xl;
        R(g, '#5a546d', xx, y0, ww, y1 - y0); R(g, '#7d7792', xx, y0, ww, 1); R(g, C.mort, xx, y1 - 1, ww, 1);
        R(g, right ? '#8a84a0' : '#6a6480', right ? xx + ww - 2 : xx + 1, y0, 1, y1 - y0); R(g, C.mort, right ? xx : xx + ww - 1, y0, 1, y1 - y0);
      }
      R(g, C.iron, x0, iT, w, iB - iT); R(g, C.ironHi, x0, iT, w, 1);
    }
    // central sigil plaque
    {
      const cxp = X(0) + 0.5, cyp = Y(31) + 0.5;
      disc(g, C.mort, cxp, cyp, P(15)); disc(g, C.iron, cxp, cyp, P(14)); disc(g, '#3d4250', cxp - 1, cyp - 1, P(13)); disc(g, C.iron, cxp, cyp, P(12)); disc(g, '#1a1022', cxp, cyp, P(10));
      for (let a = 0; a < 8; a++) { const ang = a * Math.PI / 4, rx2 = Math.round(cxp + Math.cos(ang) * P(13)) - 1, ry2 = Math.round(cyp + Math.sin(ang) * P(13)) - 1; R(g, C.rivet, rx2, ry2, P(1.5), P(1.5)); }
      sp.sig = { x: Math.round(cxp), y: Math.round(cyp) };
    }
    // walkway lip + outline
    R(g, C.out, xl, yt + 1, 1, yb - yt - 1); R(g, C.out, xr - 1, yt + 1, 1, yb - yt - 1); R(g, C.out, xl, yb - 1, xr - xl, 1);
    R(g, C.top, xl, yt, xr - xl, 1);
    // brazier stands (fire animated separately)
    sp.braz = [];
    for (const bxw of [-226, 226]) {
      const cxp = X(bxw), bw2 = P(14), y0 = Y(-12);
      R(g, '#15171e', cxp - P(1.5), Y(-5), P(3), yt - Y(-5));
      line(g, '#15171e', cxp - P(1), Y(-5), cxp - P(5), yt - 1, P(1.4)); line(g, '#15171e', cxp + P(1), Y(-5), cxp + P(5), yt - 1, P(1.4));
      for (let i = 0; i < Y(-5) - y0; i++) { const hw = Math.round(bw2 / 2 - i * 0.5); R(g, i === 0 ? '#6a7082' : '#2b2f3b', cxp - hw, y0 + i, hw * 2, 1); R(g, '#14161c', cxp + hw - 1, y0 + i, 1, 1); }
      R(g, '#ff9a3a', cxp - Math.round(bw2 / 2) + 1, y0 - 1, bw2 - 2, 1);
      sp.braz.push({ x: cxp, y: y0 });
      tintRadial(g, cxp + 0.5, yt, P(34), P(26), '#ff8a3a', 0.3, 4);
    }
  }
  // fire frames (doom-fire)
  const fireW = Math.max(8, P(14)), fireH = Math.max(12, P(26));
  const fireFrames = (() => {
    const w = fireW, h = fireH, N = 8, F = new Uint8Array(w * h), r = rng(77), frames = [];
    const pal = ['#5a1530', '#8e1e3a', '#c2333a', '#e8612e', '#f59a3a', '#ffcd5e', '#fff2b8'].map((c) => c32(c));
    const maxI = Math.round(h * 0.62);
    const step = () => {
      for (let x = 0; x < w; x++) { const prof = 1 - Math.pow(Math.abs((x + 0.5) / w - 0.5) * 2, 2); F[(h - 1) * w + x] = Math.round(maxI * clamp(prof * 1.25, 0, 1) * (0.8 + r() * 0.2)); }
      for (let y = 1; y < h; y++) for (let x = 0; x < w; x++) {
        const v = F[y * w + x], rn = (r() * 3.2) | 0, dx = clamp(x - rn + 1, 0, w - 1);
        F[(y - 1) * w + dx] = Math.max(0, v - (rn & 1) - (r() < 0.22 ? 1 : 0));
      }
    };
    for (let i = 0; i < 80; i++) step();
    for (let f = 0; f < N; f++) {
      step(); step();
      const c = mkCanvas(w, h), g = ctx2d(c), img = new ImageData(w, h), u = new Uint32Array(img.data.buffer);
      for (let i = 0; i < w * h; i++) {
        const v = F[i];
        if (v <= 0) continue;
        const x = i % w, nb = (x > 0 && F[i - 1] > 0) + (x < w - 1 && F[i + 1] > 0) + (i >= w && F[i - w] > 0) + (i < w * (h - 1) && F[i + w] > 0);
        if (nb >= 2) u[i] = pal[Math.min(6, Math.floor((v / maxI) * 7.2))];
      }
      g.putImageData(img, 0, 0); A.canvases.push(c); frames.push(c);
    }
    return frames;
  })();
  const sigSpr = [0, 1, 2].map((k) => {
    const rr = P(9), c = mkCanvas(rr * 2 + 2, rr * 2 + 2), g = ctx2d(c), m = rr + 1;
    const col = ['#7a1a7a', '#b02aa8', '#ff5ae8'][k], hi = ['#b02aa8', '#ff5ae8', '#ffd0ff'][k];
    // horned sigil: ring + horns + eye
    field(g, 0, 0, c.width, c.height, (x, y) => {
      const dx = x + 0.5 - m, dy = y + 0.5 - m, d = Math.hypot(dx, dy) / rr;
      if (d > 0.62 && d < 0.8) return c32(col);
      if (Math.abs(dy + rr * 0.05) < rr * 0.12 && Math.abs(dx) < rr * 0.42) return c32(Math.abs(dx) < rr * 0.14 ? hi : col);
      if (dy < -rr * 0.15 && dy > -rr * 0.6 && Math.abs(Math.abs(dx) - (rr * 0.36 + (dy + rr * 0.15) * 0.5)) < rr * 0.09) return c32(col);
      if (k > 0 && d >= 0.8 && d < 0.92 && bth(x, y) < 0.35 * k) return c32('#5a1060');
      return 0;
    });
    A.canvases.push(c);
    return c;
  });

  const rainN = [0, 90, 190][q];
  const rain = rainN ? makeRain(A, rainN, { seed: 5, len: [7, 16], speed: [4.5, 8.5], slope: 0.3, far: '#4a4478', near: '#8c86bc', head: '#c4c0ea', alpha: [0.3, 0.55] }) : null;
  const flashCurve = [1, 0.85, 0.35, 0.15, 0.9, 0.75, 0.55, 0.42, 0.32, 0.24, 0.18, 0.13, 0.09, 0.06, 0.04, 0.02];
  const art = { flash: 0 };
  function strike(t) {
    const SLOT = 600, k = Math.floor(t / SLOT);
    for (let j = k; j >= k - 1; j--) {
      const st0 = j * SLOT + 90 + Math.floor(hash(j * 31 + 7) * 240);
      const age = t - st0;
      if (age >= 0 && age < flashCurve.length * 2) return { age, j };
    }
    return null;
  }
  Object.assign(art, {
    drawBack(ctx, cam, t) {
      t = Math.floor(t);
      const sk = strike(t);
      const fl = sk ? flashCurve[sk.age >> 1] : 0;
      art.flash = fl;
      sky.draw(ctx, cam);
      if (fl > 0.03) { ctx.globalAlpha = Math.round(fl * 4) / 4 * 0.85; skyLit.draw(ctx, cam); ctx.globalAlpha = 1; }
      hiBand.draw(ctx, cam, t);
      if (sk && (sk.age < 6 || (sk.age >= 8 && sk.age < 14))) {
        const b = bolts[Math.floor(hash(sk.j * 17) * bolts.length)], hb = hash(sk.j * 13 + 1);
        const blx = hb < 0.5 ? lerp(-300, -120, hb * 2) : lerp(210, 300, hb * 2 - 1);
        const x = sky.dx + sky.X(blx) + b.ox, y = sky.dy + sky.V(-186);
        ctx.drawImage(b.c, x, y);
      }
      mtn.draw(ctx, cam);
      if (fl > 0.1) { ctx.globalAlpha = fl * 0.8; ctx.drawImage(mtnRim, mtn.dx, mtn.dy); ctx.globalAlpha = 1; }
      midBand.draw(ctx, cam, t);
      cit.draw(ctx, cam);
      if (fl > 0.1) { ctx.globalAlpha = fl; ctx.drawImage(citRim, cit.dx, cit.dy); ctx.globalAlpha = 1; }
      // window flicker + orb pulse
      const n = [0, citWin.length >> 1, citWin.length][q];
      for (let i = 0; i < n; i++) { const w = citWin[i], h = hash(Math.floor((t + w.seed) / 9) + w.seed); if (h < 0.12) R(ctx, '#5a1830', cit.dx + w.x, cit.dy + w.y, w.w, w.h); else if (h > 0.93) R(ctx, '#ffb0c8', cit.dx + w.x, cit.dy + w.y, w.w, 1); }
      const pk = Math.floor((Math.sin(t * 0.05) + 1) * 1.49);
      const os = orbSpr[pk];
      ctx.drawImage(os, cit.dx + orb.x - (os.width >> 1), cit.dy + orb.y - (os.height >> 1));
      seaBand.draw(ctx, cam, t);
      nearBand.draw(ctx, cam, t);
    },
    drawStage(ctx, cam, t) {
      t = Math.floor(t);
      sp.draw(ctx, cam);
      const sk = sigSpr[Math.floor((Math.sin(t * 0.04) + 1) * 1.49)];
      ctx.drawImage(sk, sp.x + sp.sig.x - (sk.width >> 1), sp.y + sp.sig.y - (sk.height >> 1));
      for (let i = 0; i < sp.braz.length; i++) {
        const b = sp.braz[i], fr = fireFrames[mod((t >> 2) + i * 3, fireFrames.length)];
        const x = sp.x + b.x - (fireW >> 1), y = sp.y + b.y - fireH + P(2);
        ctx.drawImage(fr, x, y);
        if (q > 0) for (let e = 0; e < 4; e++) {
          const per = 70 + e * 9, ph = mod(t + e * 23 + i * 40, per), f = ph / per;
          const ex = x + (fireW >> 1) + Math.round(Math.sin((t + e * 40) * 0.06) * P(3) + (hash(Math.floor((t + e * 23 + i * 40) / per) * 5 + e) - 0.5) * P(8));
          const ey = y + P(6) - Math.round(f * P(34));
          R(ctx, f < 0.4 ? '#ffcd5e' : f < 0.75 ? '#e8612e' : '#8e1e3a', ex, ey, 1, 1);
        }
      }
      if (rain && q === 2) {
        for (let i = 0; i < 12; i++) {
          const per = 20, tt = t + i * 29, k = Math.floor(tt / per), ph = tt - k * per;
          if (ph > 6) continue;
          const wx = lerp(M.x1 + 4, M.x2 - 4, hash(k * 11 + i * 3));
          const x = Math.round((wx - cam.x) * s + A.W / 2), y = Math.round((0 - cam.y) * s + A.H / 2);
          if (ph < 3) R(ctx, '#c4c0ea', x, y - 2, 1, 1); else { R(ctx, '#9a94cc', x - 1, y - 1, 1, 1); R(ctx, '#9a94cc', x + 1, y - 1, 1, 1); }
        }
      }
    },
    drawFront(ctx, cam, t) {
      if (rain) rain(ctx, cam, Math.floor(t));
      if (art.flash > 0.05) { ctx.fillStyle = `rgba(190,180,255,${(art.flash * 0.12).toFixed(3)})`; ctx.fillRect(0, 0, A.W, A.H); }
    },
  });
  return art;
}

/* ============================================================ LAB */
function buildLab(A) {
  const s = A.s, q = A.q;
  const P = (v) => Math.max(1, Math.round(v * s));
  const st = A.def, M = st.main;

  /* back wall: slate with grid + measurement markings */
  const wall = new Layer(A, 0.12, 0.08, { opaque: true, margin: 40 });
  {
    const g = wall.g;
    const ramp = ['#0c0f14', '#0f1218', '#12161d', '#151a22', '#181e27'].map((c) => c32(c));
    field(g, 0, 0, wall.w, wall.h, (x, y) => {
      const v = (y + wall.oy + 0.5) / s - TYPY * wall.py;
      const idx = 4.2 - Math.abs(v - 10) / 70 - Math.max(0, v - 120) / 40;
      return pick(ramp, idx, x, y, 2);
    });
    const minor = Math.max(4, Math.round(16 * s)), major = minor * 4;
    const x0 = mod(-wall.ox, minor), y0 = mod(-wall.oy, minor);
    for (let x = x0; x < wall.w; x += minor) { const isM = mod(x + wall.ox, major) === 0; R(g, isM ? '#1f2630' : '#171c24', x, 0, 1, wall.h); }
    for (let y = y0; y < wall.h; y += minor) { const isM = mod(y + wall.oy, major) === 0; R(g, isM ? '#1f2630' : '#171c24', 0, y, wall.w, 1); }
    // cross marks at major intersections
    for (let x = mod(-wall.ox, major); x < wall.w; x += major) for (let y = mod(-wall.oy, major); y < wall.h; y += major) {
      R(g, '#2c3846', x - P(2), y, P(4) + 1, 1); R(g, '#2c3846', x, y - P(2), 1, P(4) + 1);
    }
    // horizontal ruler
    const ry = wall.V(-128);
    R(g, '#24303c', 0, ry, wall.w, 1);
    for (let x = mod(-wall.ox, minor); x < wall.w; x += minor) {
      const ux = Math.round((x + wall.ox) / s), isM = mod(x + wall.ox, major) === 0;
      R(g, isM ? '#3a4a5a' : '#28323e', x, ry + 1, 1, isM ? P(5) : P(2));
      if (isM) text(g, '#34424f', String(Math.abs(Math.round((x + wall.ox) / major))), x + 2, ry + P(3), F3, 1);
    }
    // vertical ruler at left and right
    for (const vx of [-300, 300]) {
      const xx = wall.X(vx);
      R(g, '#24303c', xx, 0, 1, wall.h);
      for (let y = mod(-wall.oy, minor); y < wall.h; y += minor) { const isM = mod(y + wall.oy, major) === 0; R(g, isM ? '#3a4a5a' : '#28323e', xx + (vx < 0 ? 1 : -(isM ? P(5) : P(2))), y, isM ? P(5) : P(2), 1); }
    }
    // painted lab label
    const lbl = 'TEST LAB 01', mk = textMask(lbl, F5, s >= 1.25 ? 3 : 2);
    drawMask(g, '#1a2129', mk, wall.X(-110) - (mk.w >> 1) + 2, wall.V(-150) + 2);
    drawMask(g, '#222b35', mk, wall.X(-110) - (mk.w >> 1), wall.V(-150));
    // architecture: wainscot band with a dim light strip, two structural pillars
    {
      const wy = wall.V(66), hy2 = wall.V(150);
      R(g, '#10141a', 0, wy, wall.w, hy2 - wy); R(g, '#24323c', 0, wy, wall.w, 1); R(g, '#173640', 0, wy + P(3), wall.w, 1);
      for (let x = mod(-wall.ox, major); x < wall.w; x += major) { R(g, '#0b0e12', x, wy + P(5), 1, hy2 - wy - P(5)); R(g, '#171d25', x + 1, wy + P(5), 1, hy2 - wy - P(5)); }
      for (const px of [-306, 306]) {
        const x0 = wall.X(px) - P(9), w = P(18);
        R(g, '#12171e', x0, 0, w, hy2); R(g, '#1f2731', x0, 0, 1, hy2); R(g, '#0a0d11', x0 + w - 1, 0, 1, hy2);
        R(g, '#1d5a66', x0 + (w >> 1), 0, 1, hy2); R(g, '#13343c', x0 + (w >> 1) - 1, 0, 1, hy2); R(g, '#13343c', x0 + (w >> 1) + 1, 0, 1, hy2);
        for (let y = mod(-wall.oy, major) + P(8); y < hy2; y += major) { R(g, '#2a333e', x0 + P(3), y, w - P(6), P(3)); R(g, '#46d08a', x0 + P(4), y + 1, 1, 1); }
      }
    }
    // soft posterized light spill behind the arena
    tintRadial(g, wall.X(0), wall.V(10), P(330), P(170), '#2a3a48', 0.55, 4);
    tintRadial(g, wall.X(0), wall.V(40), P(190), P(80), '#2f4656', 0.35, 3);
    // floor horizon far below
    const hy = wall.V(150);
    R(g, '#0d1015', 0, hy, wall.w, wall.h - hy);
    R(g, '#1b4650', 0, hy, wall.w, 1); D(A, g, '#1b4650', 0.5, 0, hy + 1, wall.w, 1); D(A, g, '#1b4650', 0.25, 0, hy + 2, wall.w, P(2));
    for (let k = 1; k < 9; k++) { const yy = hy + Math.round(Math.pow(k, 1.7) * s * 2.2); if (yy < wall.h) R(g, '#141a21', 0, yy, wall.w, 1); }
    const vpx = wall.X(0);
    for (let k = -14; k <= 14; k++) line(g, '#141a21', vpx + k * P(30), hy, vpx + k * P(30) * 5, hy + P(120));
  }

  /* holo panels (mid layer) */
  const holo = new Layer(A, 0.26, 0.18);
  const holoP = [];
  {
    const g = holo.g, r = rng(1301);
    const panel = (lx, v, wU, hU, kind) => {
      const x = holo.X(lx), y = holo.V(v), w = P(wU), h = P(hU);
      D(A, g, '#1a4a56', 0.25, x, y, w, h);
      for (let yy = y + 1; yy < y + h; yy += 2) D(A, g, '#1f5866', 0.25, x, yy, w, 1);
      R(g, '#2e8796', x, y, w, 1); R(g, '#225f6c', x, y + h - 1, w, 1); R(g, '#225f6c', x, y, 1, h); R(g, '#225f6c', x + w - 1, y, 1, h);
      for (const [cx2, cy2, sx, sy] of [[x, y, 1, 1], [x + w - 1, y, -1, 1], [x, y + h - 1, 1, -1], [x + w - 1, y + h - 1, -1, -1]]) { R(g, '#5fd6e6', sx > 0 ? cx2 : cx2 - P(3) + 1, cy2, P(3), 1); R(g, '#5fd6e6', cx2, sy > 0 ? cy2 : cy2 - P(3) + 1, 1, P(3)); }
      const ix = x + P(4), iy = y + P(4), iw = w - P(8), ih = h - P(8), C1 = '#58c8d8', C2 = '#2f7f8e';
      if (kind === 'bars') {
        const n = 7, bw = Math.max(1, Math.floor(iw / n) - 1);
        for (let i = 0; i < n; i++) { const bh = Math.round(ih * lerp(0.2, 0.95, r())); R(g, i === 4 ? '#9af0f8' : C2, ix + i * (bw + 1), iy + ih - bh, bw, bh); R(g, C1, ix + i * (bw + 1), iy + ih - bh, bw, 1); }
      } else if (kind === 'rows') {
        for (let yy = iy, k = 0; yy + 5 <= iy + ih; yy += Math.max(4, P(7)), k++) { text(g, C1, ['STARTUP', 'ACTIVE', 'RECOVER', 'DAMAGE', 'KNOCK'][k % 5].slice(0, Math.max(3, Math.floor(iw / 8))), ix, yy, F3, 1); R(g, C2, ix + iw - P(14), yy + 2, Math.round(P(12) * r()) + 1, 1); }
      } else if (kind === 'fig') {
        const cxp = ix + (iw >> 1), cyp = iy + P(6);
        for (let a = 0; a < 24; a++) { const ang = a / 24 * Math.PI * 2; R(g, C1, Math.round(cxp + Math.cos(ang) * P(4)), Math.round(cyp + Math.sin(ang) * P(4)), 1, 1); }
        line(g, C1, cxp, cyp + P(4), cxp, cyp + P(17)); line(g, C1, cxp, cyp + P(8), cxp - P(8), cyp + P(4)); line(g, C1, cxp, cyp + P(8), cxp + P(9), cyp + P(11));
        line(g, C1, cxp, cyp + P(17), cxp - P(6), cyp + P(27)); line(g, C1, cxp, cyp + P(17), cxp + P(6), cyp + P(27));
        R(g, '#d06a7a', cxp + P(9) - P(3), cyp + P(11) - P(3), P(6), 1); R(g, '#d06a7a', cxp + P(9) - P(3), cyp + P(11) + P(3), P(6), 1); R(g, '#d06a7a', cxp + P(9) - P(3), cyp + P(11) - P(3), 1, P(6)); R(g, '#d06a7a', cxp + P(9) + P(3), cyp + P(11) - P(3), 1, P(6) + 1);
        for (let yy = iy; yy < iy + ih; yy += 3) R(g, '#1f5866', ix, yy, 1, 1);
      } else if (kind === 'pct') {
        const mk = textMask('0%', F5, s >= 1.25 ? 3 : 2); drawMask(g, '#7ce4f0', mk, ix + ((iw - mk.w) >> 1), iy + ((ih - mk.h) >> 1));
      } else if (kind === 'wave') {
        let py = iy + (ih >> 1);
        for (let xx = 0; xx < iw; xx++) { const ny = iy + (ih >> 1) + Math.round(Math.sin(xx / (P(5))) * ih * 0.3 * Math.sin(xx / iw * Math.PI)); line(g, C1, ix + xx - 1, py, ix + xx, ny); py = ny; }
        R(g, C2, ix, iy + (ih >> 1), iw, 1);
      }
      holoP.push({ x, y, w, h, seed: (r() * 1e5) | 0 });
    };
    panel(-262, -150, 70, 42, 'rows');
    panel(-185, -40, 46, 56, 'fig');
    panel(190, -138, 64, 40, 'bars');
    panel(250, -30, 52, 30, 'wave');
    panel(30, -178, 44, 26, 'pct');
    holo.trim();
  }

  /* ---- stage */
  const C = { out: '#06080c', lip: '#eef8ff', top: '#8a9aac', top2: '#6a7a8c', face: '#2a313c', face2: '#252b35', seam: '#1b2028', seamHi: '#38414e', cyan: '#5fe8f8', cyan2: '#2bb4cc', cyan3: '#1b6878', tick: '#9cb0c2', tickM: '#e2eef8', end: '#3c4552', endHi: '#5c6878' };
  const sp = new WSprite(A, M.x1, M.y, M.x1 - 1, -2, M.x2 + 1, 150);
  const emitters = [];
  {
    const g = sp.g, X = (v) => sp.X(v), Y = (v) => sp.Y(v), r = rng(1401);
    const xl = X(M.x1), xr = X(M.x2), yt = Y(0), yb = Y(M.h);
    // underside hull
    const hull = [[60, 76, 18], [76, 90, 52], [90, 100, 104], [100, 108, 160]];
    hull.forEach(([ya, yb2, ins], k) => {
      const x0 = X(M.x1 + ins), x1 = X(M.x2 - ins), y0 = Y(ya), y1 = Y(yb2);
      R(g, k % 2 ? '#1c222b' : '#20262f', x0, y0, x1 - x0, y1 - y0);
      R(g, '#323b47', x0, y0, x1 - x0, 1); R(g, C.out, x0, y0, 1, y1 - y0); R(g, C.out, x1 - 1, y0, 1, y1 - y0);
      for (let px = M.x1 + ins + 20; px < M.x2 - ins - 10; px += 40) R(g, '#151a21', X(px), y0 + 1, 1, y1 - y0 - 1);
      if (k === 0) for (let vx = M.x1 + ins + 30; vx < M.x2 - ins - 30; vx += 80) for (let i = 0; i < 3; i++) R(g, '#11151b', X(vx), y0 + P(4) + i * P(3), P(14), 1);
    });
    for (const ex of [-150, 0, 150]) {
      const y0 = ex === 0 ? Y(108) : Y(90), cxp = X(ex), w = P(ex === 0 ? 26 : 18);
      R(g, '#2a323d', cxp - (w >> 1), y0, w, P(4)); R(g, '#46515f', cxp - (w >> 1), y0, w, 1);
      R(g, C.cyan3, cxp - (w >> 1) + P(2), y0 + P(4), w - P(4), 1);
      emitters.push({ x: cxp, y: y0 + P(4) + 1, w: w - P(4) });
    }
    fog(g, 0, Y(61), sp.w, sp.h, '#06080c', 0.0, 0.6, Y(112) - Y(61), 4);
    // main body
    R(g, C.face, xl, yt, xr - xl, yb - yt);
    // top face
    const tB = Y(3);
    R(g, C.top, xl, yt, xr - xl, tB - yt); R(g, C.top2, xl, tB - 1, xr - xl, 1);
    // cyan strip
    R(g, C.cyan, xl, tB, xr - xl, 1); R(g, C.cyan2, xl, tB + 1, xr - xl, 1); D(A, g, C.cyan3, 0.5, xl, tB + 2, xr - xl, 1);
    // ruler band
    const rT = tB + 2 + 1, rB = Y(15);
    R(g, '#1a1f27', xl, rT, xr - xl, rB - rT); R(g, '#2f3742', xl, rB, xr - xl, 1);
    for (let tx = -260; tx <= 260; tx += 20) {
      const big = tx % 100 === 0, x = X(tx) - (tx === 260 ? 1 : 0);
      R(g, big ? C.tickM : C.tick, x, rT, big && s >= 1.25 ? 2 : 1, big ? Math.max(3, rB - rT - P(1)) : Math.max(2, (rB - rT) >> 1));
      if (big) { const lbl = String(Math.abs(tx)); text(g, '#7d92a6', lbl, x + P(3), rT + Math.max(1, ((rB - rT - 5) >> 1)), F3, 1); }
    }
    // face panels
    const pT = rB + 1, pB = Y(54);
    R(g, C.face2, xl, Y(36), xr - xl, pB - Y(36));
    R(g, C.seamHi, xl, Y(36), xr - xl, 1); R(g, C.seam, xl, Y(36) - 1, xr - xl, 1);
    for (let px = M.x1 + 20, k = 0; px < M.x2 - 12; px += 40, k++) {
      R(g, C.seam, X(px), pT, 1, pB - pT); R(g, C.seamHi, X(px) + 1, pT, 1, pB - pT);
      for (const by of [pT + P(2), Y(36) + P(2), pB - P(3)]) { R(g, '#4a5462', X(px) + P(3), by, 1, 1); R(g, '#4a5462', X(px) - P(3), by, 1, 1); }
      if (k % 2 === 1) { const lbl = 'B' + ((k >> 1) + 1); text(g, '#1c2129', lbl, X(px) + P(6), Y(44) - 2, F3, 1); }
      if (k % 2 === 0 && px < M.x2 - 40) R(g, '#22495a', X(px) + P(8), Y(48), P(24), 1);
    }
    for (let px = M.x1 + 32; px < M.x2 - 30; px += 80) {
      const x = X(px), y = Y(24);
      for (let i = 0; i < 3; i++) R(g, '#151a21', x, y + i * P(3), P(18), 1);
      R(g, r() < 0.5 ? '#46d08a' : C.cyan2, x + P(24), y + P(2), P(2), P(2));
      R(g, '#3a4350', x + P(30), y, P(8), P(6)); R(g, '#1a1f27', x + P(31), y + P(1), P(6), P(4));
    }
    // bottom strip
    R(g, '#1a1f27', xl, pB, xr - xl, yb - pB); R(g, C.cyan2, xl, Y(57), xr - xl, 1); D(A, g, C.cyan3, 0.5, xl, Y(57) + 1, xr - xl, 1);
    // end caps with hazard chevrons
    for (const right of [false, true]) {
      const w = P(12), x0 = right ? xr - w : xl;
      R(g, C.end, x0, tB + 2, w, yb - tB - 2); R(g, C.endHi, right ? x0 + w - 2 : x0 + 1, tB + 2, 1, yb - tB - 2);
      for (let y = Y(18); y < Y(50); y++) for (let x = x0 + P(2); x < x0 + w - P(2); x++) { const k = mod(x - y, P(8)); if (k < P(4)) R(g, '#b08a2e', x, y, 1, 1); else R(g, '#1c1f24', x, y, 1, 1); }
      R(g, '#0f1216', x0 + P(2), Y(18) - 1, w - P(4), 1); R(g, '#0f1216', x0 + P(2), Y(50), w - P(4), 1);
    }
    R(g, C.out, xl, yt + 1, 1, yb - yt - 1); R(g, C.out, xr - 1, yt + 1, 1, yb - yt - 1); R(g, C.out, xl, yb - 1, xr - xl, 1);
    R(g, C.lip, xl, yt, xr - xl, 1); R(g, '#c2d2e0', xl, yt + 1, xr - xl, 1);
  }
  const pads = [];
  for (const pl of st.plats) {
    const b = new WSprite(A, pl.x1, pl.y, pl.x1 - 1, pl.y - 1, pl.x2 + 1, pl.y + 26);
    const g = b.g, X = (v) => b.X(v), Y = (v) => b.Y(v);
    const xl = X(pl.x1), xr = X(pl.x2), yt = Y(pl.y), w = xr - xl, cx = X((pl.x1 + pl.x2) / 2), h = P(7);
    // projector beam below (very faint)
    for (let i = 0, n = P(18); i < n; i++) { const hw = Math.round(P(5) + i * 0.8); R(g, `rgba(90,220,240,${i < n / 3 ? 0.11 : i < (2 * n) / 3 ? 0.07 : 0.04})`, cx - hw, yt + h + P(4) + i, hw * 2, 1); }
    // emitter puck
    R(g, '#2a323d', cx - P(8), yt + h + 1, P(16), P(3)); R(g, '#46515f', cx - P(8), yt + h + 1, P(16), 1); R(g, C.cyan2, cx - P(4), yt + h + P(3), P(8), 1);
    // body
    D(A, g, '#2bb4cc', 0.5, xl + 1, yt + 2, w - 2, h - 3);
    for (let yy = yt + 3; yy < yt + h - 1; yy += 2) R(g, '#1f8ea4', xl + 1, yy, w - 2, 1);
    R(g, '#2bb4cc', xl, yt + h - 1, w, 1);
    R(g, '#7ff0ff', xl, yt + 1, w, 1);
    R(g, '#e8ffff', xl, yt, w, 1);
    // end nodes
    for (const ex of [xl, xr - P(5)]) { R(g, '#3a4552', ex, yt + 1, P(5), h); R(g, '#5c6878', ex, yt + 1, P(5), 1); R(g, C.cyan, ex + P(2), yt + P(3), P(1.5), P(1.5)); }
    R(g, '#e8ffff', xl, yt, w, 1);
    b.shimmer = { x0: xl + P(5), x1: xr - P(5), y: yt + 2, h: h - 3 };
    pads.push(b);
  }
  const motes = [];
  if (q === 2) { const r = rng(1501); for (let i = 0; i < 18; i++) motes.push({ x: r(), y: r(), v: lerp(0.05, 0.15, r()), ph: r() * 6.28 }); }
  return {
    drawBack(ctx, cam, t) {
      wall.draw(ctx, cam);
      holo.draw(ctx, cam);
      if (q > 0) for (let i = 0; i < holoP.length; i++) {
        const p = holoP[i], per = 200 + (p.seed % 120), ph = mod(t + p.seed, per);
        if (ph < p.h) R(ctx, 'rgba(120,230,245,0.22)', holo.dx + p.x + 1, holo.dy + p.y + Math.floor(ph), p.w - 2, 1);
        if (hash(Math.floor((t + p.seed) / 3)) < 0.01) R(ctx, 'rgba(10,14,20,0.5)', holo.dx + p.x, holo.dy + p.y, p.w, p.h);
      }
    },
    drawStage(ctx, cam, t) {
      sp.draw(ctx, cam);
      const pulse = (Math.sin(t * 0.06) + 1) / 2;
      for (const e of emitters) {
        const x = sp.x + e.x - (e.w >> 1), y = sp.y + e.y;
        R(ctx, pulse > 0.5 ? '#7ff0ff' : '#2bb4cc', x, y - 1, e.w, 1);
        if (q > 0) { ctx.fillStyle = pat(A, '#2bb4cc', 0.25 + pulse * 0.25); ctx.fillRect(x + 1, y, e.w - 2, P(2)); ctx.fillStyle = pat(A, '#1b6878', 0.25); ctx.fillRect(x + P(2), y + P(2), e.w - P(4), P(3)); }
      }
      for (let i = 0; i < pads.length; i++) {
        const b = pads[i];
        b.draw(ctx, cam);
        if (q > 0) { const sh = b.shimmer, span = sh.x1 - sh.x0, ph = mod(Math.floor(t * 0.8 * s) + i * 97, span + P(120)); if (ph < span) R(ctx, 'rgba(200,255,255,0.45)', b.x + sh.x0 + ph, b.y + sh.y, P(2), sh.h); }
      }
    },
    drawFront(ctx, cam, t) {
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i], x = Math.round(mod(m.x * (A.WM + 20) + Math.sin(t * 0.01 + m.ph) * 8 * s - cam.x * s * 0.9, A.WM + 20)) - 10;
        const y = Math.round(mod(m.y * (A.HM + 20) - t * m.v * s - cam.y * s * 0.9, A.HM + 20)) - 10;
        R(ctx, 'rgba(140,220,235,0.35)', x, y, 1, 1);
      }
    },
  };
}

/* ================================================================ API */
const BUILDERS = { rooftop: buildRooftop, citadel: buildCitadel, lab: buildLab };

// `def` comes from stageFor(). W x H is the view at zoom 1; art.view(w, h) tells it how much is being shown right now.
export function createStageArt(def, W, H, quality = 'high') {
  const id = def.id;
  const A = { id, def, zoom: def.view, W: W | 0, H: H | 0, WM: Math.ceil(W * def.view) + 2, HM: Math.ceil(H * def.view) + 2, s: W / 640, q: QMAP[quality] ?? 2, canvases: [], pats: new Map() };
  const impl = BUILDERS[id](A);
  const art = impl.flash !== undefined ? impl : Object.assign(impl, { flash: 0 });
  const prep = (ctx) => { ctx.imageSmoothingEnabled = false; };
  const drawBack = impl.drawBack, drawStage = impl.drawStage, drawFront = impl.drawFront;
  art.drawBack = (ctx, cam, t) => { prep(ctx); drawBack(ctx, cam, t); };
  art.drawStage = (ctx, cam, t) => { drawStage(ctx, cam, t); };
  art.drawFront = (ctx, cam, t) => { drawFront(ctx, cam, t); };
  art.dispose = () => {
    for (const c of A.canvases) { try { c.width = 0; c.height = 0; } catch (e) { /* ignore */ } }
    A.canvases.length = 0; A.pats.clear();
  };
  art.stageId = id;
  art.view = (w, h) => { A.W = w; A.H = h; };
  return art;
}

export function stageThumb(stageId, w = 160, h = 90) {
  // zoomed out far enough to show the whole two-player stage
  const SW = 832, SH = 468;
  const art = createStageArt(stageFor(stageId, 2), 640, 360, 'low');
  art.view(SW, SH);
  const src = mkCanvas(SW, SH), g = ctx2d(src);
  const cam = { x: 0, y: -76, W: SW, H: SH, scale: 1 };
  art.drawBack(g, cam, 240); art.drawStage(g, cam, 240); art.drawFront(g, cam, 240);
  // area-average downscale (thumbnails are UI chrome, not gameplay pixels)
  const d = g.getImageData(0, 0, SW, SH).data, out = domCanvas(w, h), og = ctx2d(out);
  const img = og.createImageData(w, h), o = img.data, fx = SW / w, fy = SH / h;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const xa = Math.floor(x * fx), xb = Math.max(xa + 1, Math.floor((x + 1) * fx)), ya = Math.floor(y * fy), yb = Math.max(ya + 1, Math.floor((y + 1) * fy));
    let r = 0, gg = 0, b = 0, n = 0;
    for (let yy = ya; yy < yb; yy++) for (let xx = xa; xx < xb; xx++) { const i = (yy * SW + xx) * 4; r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
    const i = (y * w + x) * 4; o[i] = r / n; o[i + 1] = gg / n; o[i + 2] = b / n; o[i + 3] = 255;
  }
  og.putImageData(img, 0, 0);
  art.dispose(); src.width = 0; src.height = 0;
  return out;
}
