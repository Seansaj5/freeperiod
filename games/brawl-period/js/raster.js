// Software pixel rasterizer for the fighters. Characters are built from shaded primitives (tapered capsules,
// ellipses, polygons) drawn straight into a low-resolution buffer with no antialiasing, toon-shaded into 4-tone
// ramps with ordered dithering, then given a 1-px selective outline and inner contour lines where a front part
// overlaps a back part. Because it is drawn at the game's internal resolution every frame, poses animate smoothly
// while every pixel stays on the grid (the "3D-to-pixel" look of games like Dead Cells).
import { hexToU32, ramp, mixHex, bayer, makeCanvas } from './util.js';

const L = (() => { const x = -0.55, y = -0.68, z = 0.5, n = Math.hypot(x, y, z); return [x / n, y / n, z / n]; })();

// mat(base, opts): a 4-tone material. opts.tones overrides the ramp; spec = specular highlight color; emit = no shading.
export function mat(base, opts = {}) {
  const tones = opts.tones || ramp(base, 4, opts);
  const outline = opts.outline || mixHex(tones[0], '#07040e', 0.55);
  return {
    hex: base,
    t: tones.map((h) => hexToU32(h)),
    o: hexToU32(outline),
    spec: opts.spec ? hexToU32(opts.spec) : 0,
    emit: !!opts.emit,
    bias: opts.bias ?? 0,
    dither: opts.dither ?? 0.5,
    noEdge: !!opts.noEdge,
    glow: opts.glow || null,
  };
}

export class PixBuf {
  constructor(w, h) { this.resize(w, h); this.scale = 1; this.ox = 0; this.oy = 0; }
  resize(w, h) {
    this.w = w; this.h = h;
    this.col = new Uint32Array(w * h);
    this.part = new Uint16Array(w * h);
    this.out = new Uint32Array(w * h);
    [this.canvas, this.ctx] = makeCanvas(w, h);
    this.img = this.ctx.createImageData(w, h);
    this.u32 = new Uint32Array(this.img.data.buffer);
    this.partMat = [null];
    this.partGroup = [0];
  }
  // scale: internal pixels per world unit; (ox, oy): buffer pixel of the local origin (the fighter's feet)
  begin(scale, ox, oy) {
    this.scale = scale; this.ox = ox; this.oy = oy;
    this.col.fill(0); this.part.fill(0);
    this.partMat.length = 1; this.partGroup.length = 1;
    this.minX = this.w; this.minY = this.h; this.maxX = -1; this.maxY = -1;
  }
  _newPart(m, group) {
    this.partMat.push(m);
    this.partGroup.push(group || this.partMat.length);
    return this.partMat.length - 1;
  }
  _box(x0, y0, x1, y1) {
    const ax = Math.max(0, Math.floor(x0)), ay = Math.max(0, Math.floor(y0));
    const bx = Math.min(this.w - 1, Math.ceil(x1)), by = Math.min(this.h - 1, Math.ceil(y1));
    if (ax < this.minX) this.minX = ax; if (ay < this.minY) this.minY = ay;
    if (bx > this.maxX) this.maxX = bx; if (by > this.maxY) this.maxY = by;
    return [ax, ay, bx, by];
  }
  _shade(m, px, py, nx, ny, nz) {
    if (m.emit) return m.t[nz > 0.75 ? 3 : nz > 0.4 ? 2 : 1];
    const d = nx * L[0] + ny * L[1] + nz * L[2];
    if (m.spec && d > 0.93) return m.spec;
    let t = d * 2.2 + 0.83 + m.bias + (bayer(px, py) - 0.5) * m.dither;
    t = t < 0 ? 0 : t > 3 ? 3 : t;
    return m.t[Math.round(t)];
  }
  // Tapered capsule from a to b (local units). opts: group, pat(u,v)->tone index or -1, ny bias
  capsule(ax, ay, bx, by, ra, rb, m, opts = {}) {
    const s = this.scale;
    ax = this.ox + ax * s; ay = this.oy + ay * s; bx = this.ox + bx * s; by = this.oy + by * s;
    ra = Math.max(0.5, ra * s); rb = Math.max(0.5, rb * s);
    const id = this._newPart(m, opts.group);
    const rm = Math.max(ra, rb);
    const [x0, y0, x1, y1] = this._box(Math.min(ax, bx) - rm, Math.min(ay, by) - rm, Math.max(ax, bx) + rm, Math.max(ay, by) + rm);
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-6;
    const W = this.w, col = this.col, part = this.part, pat = opts.pat;
    for (let py = y0; py <= y1; py++) {
      const cy = py + 0.5;
      for (let px = x0; px <= x1; px++) {
        const cx = px + 0.5;
        let t = ((cx - ax) * dx + (cy - ay) * dy) / L2;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const r = ra + (rb - ra) * t;
        const ex = cx - (ax + dx * t), ey = cy - (ay + dy * t);
        const d2 = ex * ex + ey * ey;
        if (d2 > r * r) continue;
        const nx = ex / r, ny = ey / r, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
        const i = py * W + px;
        let c;
        if (pat) {
          const v = (ex * dy - ey * dx) / Math.sqrt(L2) / r; // -1..1 across the limb
          const k = pat(t, v, px, py);
          c = k >= 0 ? (k > 3 ? k : m.t[k]) : this._shade(m, px, py, nx, ny, nz);
        } else c = this._shade(m, px, py, nx, ny, nz);
        col[i] = c; part[i] = id;
      }
    }
    return id;
  }
  // Rotated ellipse (rot in radians). opts.pat(u,v) with u,v in -1..1 local coordinates
  ellipse(cx, cy, rx, ry, rot, m, opts = {}) {
    const s = this.scale;
    cx = this.ox + cx * s; cy = this.oy + cy * s; rx = Math.max(0.5, rx * s); ry = Math.max(0.5, ry * s);
    const id = this._newPart(m, opts.group);
    const R = Math.max(rx, ry);
    const [x0, y0, x1, y1] = this._box(cx - R, cy - R, cx + R, cy + R);
    const c = Math.cos(rot), sn = Math.sin(rot);
    const W = this.w, col = this.col, part = this.part, pat = opts.pat, flatTop = opts.flatTop;
    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        const dx = px + 0.5 - cx, dy = py + 0.5 - cy;
        const u = (dx * c + dy * sn) / rx, v = (-dx * sn + dy * c) / ry;
        const q = u * u + v * v;
        if (q > 1) continue;
        if (flatTop != null && v < flatTop) continue;
        const nlx = u, nly = v;
        const nx = nlx * c - nly * sn, ny = nlx * sn + nly * c;
        const nz = Math.sqrt(Math.max(0, 1 - q));
        const i = py * W + px;
        let k = -1;
        if (pat) k = pat(u, v, px, py);
        col[i] = k >= 0 ? (k > 3 ? k : m.t[k]) : this._shade(m, px, py, nx * 0.9, ny * 0.9, nz);
        part[i] = id;
      }
    }
    return id;
  }
  // Filled polygon (local units). opts.grad: shading from top (light) to bottom (dark); opts.normal(u,v) optional
  poly(pts, m, opts = {}) {
    const s = this.scale, n = pts.length / 2;
    const P = new Float32Array(pts.length);
    let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
    for (let i = 0; i < n; i++) {
      const x = this.ox + pts[i * 2] * s, y = this.oy + pts[i * 2 + 1] * s;
      P[i * 2] = x; P[i * 2 + 1] = y;
      if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y;
    }
    const id = this._newPart(m, opts.group);
    const [x0, y0, x1, y1] = this._box(minx, miny, maxx, maxy);
    const W = this.w, col = this.col, part = this.part, hgt = Math.max(1, maxy - miny), wid = Math.max(1, maxx - minx);
    const grad = opts.grad ?? 0.6, tilt = opts.tilt ?? 0;
    for (let py = y0; py <= y1; py++) {
      const cy = py + 0.5;
      for (let px = x0; px <= x1; px++) {
        const cx = px + 0.5;
        let inside = false;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const yi = P[i * 2 + 1], yj = P[j * 2 + 1];
          if ((yi > cy) !== (yj > cy)) {
            const xi = P[i * 2], xj = P[j * 2];
            if (cx < xi + (cy - yi) * (xj - xi) / (yj - yi)) inside = !inside;
          }
        }
        if (!inside) continue;
        const i = py * W + px;
        let k = -1;
        if (opts.pat) k = opts.pat((cx - minx) / wid, (cy - miny) / hgt, px, py);
        if (k >= 0) col[i] = k > 3 ? k : m.t[k];
        else {
          const v = (cy - miny) / hgt, u = (cx - minx) / wid;
          const ny = -0.75 + v * grad * 2, nx = -0.3 + tilt * (u - 0.5) * 2;
          col[i] = this._shade(m, px, py, nx, ny, 0.55);
        }
        part[i] = id;
      }
    }
    return id;
  }
  // Paint a flat color over already-filled pixels of the buffer (details like seams, emblems, eye slits).
  // shape: capsule from a to b with radius r (local units). keepPart: does not change part ids.
  paint(ax, ay, bx, by, r, color, onlyPart = 0) {
    const s = this.scale;
    ax = this.ox + ax * s; ay = this.oy + ay * s; bx = this.ox + bx * s; by = this.oy + by * s; r = Math.max(0.5, r * s);
    const [x0, y0, x1, y1] = this._box(Math.min(ax, bx) - r, Math.min(ay, by) - r, Math.max(ax, bx) + r, Math.max(ay, by) + r);
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-6, W = this.w;
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      const i = py * W + px;
      if (!this.part[i] || (onlyPart && this.part[i] !== onlyPart)) continue;
      const cx = px + 0.5, cy = py + 0.5;
      let t = ((cx - ax) * dx + (cy - ay) * dy) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = cx - (ax + dx * t), ey = cy - (ay + dy * t);
      if (ex * ex + ey * ey <= r * r) this.col[i] = color;
    }
  }
  // Single pixel (local units -> pixel), only on filled pixels unless force
  dot(x, y, color, force = false) {
    const px = Math.floor(this.ox + x * this.scale), py = Math.floor(this.oy + y * this.scale);
    if (px < 0 || py < 0 || px >= this.w || py >= this.h) return;
    const i = py * this.w + px;
    if (!force && !this.part[i]) return;
    this.col[i] = color;
  }
  // Outline passes + write to the canvas. fx: { flash 0..1, tint [r,g,b,a], alpha 0..1, dark 0..1 }
  finish(fx = null) {
    const W = this.w, H = this.h, col = this.col, part = this.part, out = this.out, pm = this.partMat, pg = this.partGroup;
    const x0 = Math.max(1, this.minX - 1), y0 = Math.max(1, this.minY - 1), x1 = Math.min(W - 2, this.maxX + 1), y1 = Math.min(H - 2, this.maxY + 1);
    out.fill(0);
    if (this.maxX < 0) { this.ctx.clearRect(0, 0, W, H); this.empty = true; return; }
    this.empty = false;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = y * W + x, p = part[i];
        if (p) {
          // inner contour: a neighbor belongs to a part drawn later (in front) from another group
          let c = col[i];
          const g = pg[p];
          const a = part[i - 1], b = part[i + 1], u = part[i - W], d = part[i + W];
          if ((a > p && pg[a] !== g && !pm[a].noEdge) || (b > p && pg[b] !== g && !pm[b].noEdge) ||
              (u > p && pg[u] !== g && !pm[u].noEdge) || (d > p && pg[d] !== g && !pm[d].noEdge)) {
            c = pm[p].emit ? pm[p].t[1] : pm[p].o;
          }
          // rim light: the top edge of every silhouette catches a little light, so fighters pop off the background
          else if (!u && !pm[p].emit) {
            const r = c & 255, gg = (c >> 8) & 255, bb = (c >> 16) & 255;
            c = (0xff000000 | (Math.min(255, bb + (255 - bb) * 0.34) << 16) | (Math.min(255, gg + (255 - gg) * 0.3) << 8) | Math.min(255, r + (255 - r) * 0.3)) >>> 0;
          }
          out[i] = c;
        } else {
          const n = part[i - 1] || part[i + 1] || part[i - W] || part[i + W];
          if (n) out[i] = pm[n].o;
        }
      }
    }
    const u32 = this.u32;
    u32.fill(0);
    let flash = 0, tr = 0, tg = 0, tb = 0, ta = 0, alpha = 255, dark = 0;
    if (fx) {
      flash = fx.flash || 0; dark = fx.dark || 0;
      if (fx.tint) [tr, tg, tb, ta] = fx.tint;
      if (fx.alpha != null) alpha = Math.round(255 * fx.alpha);
    }
    const plain = !flash && !ta && alpha === 255 && !dark;
    for (let y = y0 - 1; y <= y1 + 1; y++) {
      for (let x = x0 - 1; x <= x1 + 1; x++) {
        const i = y * W + x, c = out[i];
        if (!c) continue;
        if (plain) { u32[i] = c | 0xff000000; continue; }
        let r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255;
        if (dark) { r *= 1 - dark; g *= 1 - dark; b *= 1 - dark * 0.6; }
        if (ta) { r += (tr - r) * ta; g += (tg - g) * ta; b += (tb - b) * ta; }
        if (flash) { r += (255 - r) * flash; g += (255 - g) * flash; b += (255 - b) * flash; }
        u32[i] = ((alpha << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0;
      }
    }
    this.ctx.putImageData(this.img, 0, 0);
  }
}
