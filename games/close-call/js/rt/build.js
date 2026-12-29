// Turns triangles into something rays can search quickly: a tree of boxes (a "bounding volume hierarchy", as in RTX cards).
// Pure arithmetic without three.js, so it runs in the background (worker.js) and in the tests.

/** Node: 16 numbers, both children's boxes: [min0, link0, max0, link1, min1, 0, max1, 0]. link >= 0: a node; < 0: -(first * 8 + count) triangles. */
export function tree(bounds, n, most = 4) {
  const order = new Uint32Array(n), nodes = new Float32Array(Math.max(1, n) * 16), cx = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { order[i] = i; for (let k = 0; k < 3; k++) cx[i * 3 + k] = (bounds[i * 6 + k] + bounds[i * 6 + 3 + k]) / 2; }
  const BINS = 12, bin = new Float32Array(BINS * 6), cnt = new Int32Array(BINS), right = new Float32Array(BINS), box = (a, b, out, o) => {
    let x0 = 1e30, y0 = 1e30, z0 = 1e30, x1 = -1e30, y1 = -1e30, z1 = -1e30;
    for (let i = a; i < b; i++) { const q = order[i] * 6; if (bounds[q] < x0) x0 = bounds[q]; if (bounds[q + 1] < y0) y0 = bounds[q + 1]; if (bounds[q + 2] < z0) z0 = bounds[q + 2]; if (bounds[q + 3] > x1) x1 = bounds[q + 3]; if (bounds[q + 4] > y1) y1 = bounds[q + 4]; if (bounds[q + 5] > z1) z1 = bounds[q + 5]; }
    out[o] = x0; out[o + 1] = y0; out[o + 2] = z0; out[o + 4] = x1; out[o + 5] = y1; out[o + 6] = z1;
  };
  const split = (a, b) => { // where to cut a..b in two: the cheapest of a few cuts along each axis (surface area heuristic)
    let best = 1e30, ax = -1, at = 0, lo = 0, k = 0;
    for (let c = 0; c < 3; c++) {
      let m0 = 1e30, m1 = -1e30; for (let i = a; i < b; i++) { const v = cx[order[i] * 3 + c]; if (v < m0) m0 = v; if (v > m1) m1 = v; }
      if (m1 - m0 < 1e-5) continue;
      const s = (BINS * 0.9999) / (m1 - m0); cnt.fill(0); for (let i = 0; i < BINS; i++) { bin[i * 6] = bin[i * 6 + 1] = bin[i * 6 + 2] = 1e30; bin[i * 6 + 3] = bin[i * 6 + 4] = bin[i * 6 + 5] = -1e30; }
      for (let i = a; i < b; i++) { const t = order[i], j = ((cx[t * 3 + c] - m0) * s) | 0, o = j * 6, q = t * 6; cnt[j]++; for (let e = 0; e < 3; e++) { if (bounds[q + e] < bin[o + e]) bin[o + e] = bounds[q + e]; if (bounds[q + 3 + e] > bin[o + 3 + e]) bin[o + 3 + e] = bounds[q + 3 + e]; } }
      let x0 = 1e30, y0 = 1e30, z0 = 1e30, x1 = -1e30, y1 = -1e30, z1 = -1e30, N = 0; const area = () => { const x = x1 - x0, y = y1 - y0, z = z1 - z0; return x < 0 ? 0 : x * y + y * z + z * x; }, take = (j) => { const o = j * 6; x0 = Math.min(x0, bin[o]); y0 = Math.min(y0, bin[o + 1]); z0 = Math.min(z0, bin[o + 2]); x1 = Math.max(x1, bin[o + 3]); y1 = Math.max(y1, bin[o + 4]); z1 = Math.max(z1, bin[o + 5]); N += cnt[j]; };
      for (let j = BINS - 1; j > 0; j--) { take(j); right[j] = area() * N; }
      x0 = y0 = z0 = 1e30; x1 = y1 = z1 = -1e30; N = 0;
      for (let j = 0; j < BINS - 1; j++) { take(j); const cost = area() * N + right[j + 1]; if (N && N < b - a && cost < best) { best = cost; ax = c; at = j; lo = m0; k = s; } }
    }
    if (ax < 0) return (a + b) >> 1;
    let i = a, j = b - 1;
    while (i <= j) { if ((((cx[order[i] * 3 + ax] - lo) * k) | 0) <= at) i++; else { const t = order[i]; order[i] = order[j]; order[j--] = t; } }
    return i > a && i < b ? i : (a + b) >> 1;
  };
  let used = 1; const todo = [[0, 0, n]];
  if (!n) { nodes.fill(0); nodes[0] = nodes[1] = nodes[2] = nodes[8] = nodes[9] = nodes[10] = 1e30; nodes[4] = nodes[5] = nodes[6] = nodes[12] = nodes[13] = nodes[14] = -1e30; return { nodes: nodes.slice(0, 16), order }; }
  while (todo.length) {
    const [me, a, b] = todo.pop(), o = me * 16;
    if (b - a <= most) { // a very small tree: one leaf and nothing beside it
      box(a, b, nodes, o); nodes[o + 3] = -(a * 8 + b - a); nodes[o + 8] = nodes[o + 9] = nodes[o + 10] = 1e30; nodes[o + 12] = nodes[o + 13] = nodes[o + 14] = -1e30; nodes[o + 7] = -(a * 8 + 0) || -0.5; continue;
    }
    const m = split(a, b);
    [[a, m], [m, b]].forEach(([p, q], c) => {
      box(p, q, nodes, o + c * 8);
      if (q - p <= most) nodes[o + 3 + c * 4] = -(p * 8 + q - p); else { nodes[o + 3 + c * 4] = used; todo.push([used++, p, q]); }
    });
  }
  return { nodes: nodes.slice(0, used * 16), order };
}

const F = new Float32Array(1), U = new Uint32Array(F.buffer);
export function half(v) { F[0] = v; const x = U[0], s = (x >>> 16) & 0x8000, e = ((x >>> 23) & 255) - 112, m = x & 0x7fffff; return e <= 0 ? s : e >= 31 ? s | 0x7bff : s | (e << 10) | (m >> 13); }
const SRGB = new Uint8Array(4097); for (let i = 0; i <= 4096; i++) { const c = i / 4096; SRGB[i] = Math.round((c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055) * 255); }
const byte = (v) => SRGB[Math.max(0, Math.min(4096, (v * 4096) | 0))];

// what a triangle can be made of besides the kinds in surface.js
export const MATT = 200, SHINY = 201, GLOW = 254;

/**
 * parts: [{ pos, idx, col, size, aux, uv, kind, glow, mats, tints }]; positions become world positions by mats (16 numbers a copy) or by base.
 * Returns { nodes, tris, count }. Triangle: 16 whole numbers, see GLSL in trace.js.
 */
export function block(parts, base, limit = 60000) {
  let n = 0; for (const p of parts) n += (p.idx.length / 3) * (p.mats ? p.mats.length / 16 : 1);
  const skip = n > limit ? n / limit : 0, T = new Uint32Array(Math.min(n, Math.ceil(limit)) * 16 + 16), f = new Float32Array(T.buffer), B = new Float32Array(T.length / 16 * 6); let k = 0, due = 0;
  for (const p of parts) {
    const { pos, idx, col, size, aux, uv, mats, tints } = p, step = p.pos.length / p.count, copies = mats ? mats.length / 16 : 1, surface = !!aux, kind = p.kind ?? MATT;
    for (let c = 0; c < copies; c++) {
      const m = c * 16, r = tints ? tints[c * 3] : 1, g = tints ? tints[c * 3 + 1] : 1, b = tints ? tints[c * 3 + 2] : 1;
      const seat = mats ? Math.floor(mats[m + 12]) * 0.1371 + Math.floor(mats[m + 14]) * 0.3173 : 0;
      const X = (i, o, q) => { const x = pos[i * step], y = pos[i * step + 1], z = pos[i * step + 2]; if (!mats) { q[o] = x + base[0]; q[o + 1] = y + base[1]; q[o + 2] = z + base[2]; } else { q[o] = mats[m] * x + mats[m + 4] * y + mats[m + 8] * z + mats[m + 12]; q[o + 1] = mats[m + 1] * x + mats[m + 5] * y + mats[m + 9] * z + mats[m + 13]; q[o + 2] = mats[m + 2] * x + mats[m + 6] * y + mats[m + 10] * z + mats[m + 14]; } };
      for (let t = 0; t < idx.length; t += 3) {
        if (skip) { due += 1; if (due < skip) continue; due -= skip; }
        const i0 = idx[t], i1 = idx[t + 1], i2 = idx[t + 2], o = k * 16; X(i0, 0, V); X(i1, 3, V); X(i2, 6, V);
        const ex = V[3] - V[0], ey = V[4] - V[1], ez = V[5] - V[2], gx = V[6] - V[0], gy = V[7] - V[1], gz = V[8] - V[2];
        if (Math.abs(ey * gz - ez * gy) + Math.abs(ez * gx - ex * gz) + Math.abs(ex * gy - ey * gx) < 1e-7) continue;
        f[o] = V[0]; f[o + 1] = V[1]; f[o + 2] = V[2]; f[o + 4] = ex; f[o + 5] = ey; f[o + 6] = ez; f[o + 8] = gx; f[o + 9] = gy; f[o + 10] = gz;
        let R, G, Q, what = kind, seed = 0, ao = 255;
        if (surface) {
          const a = i0 * 4, w = aux[a + 1] / 255; what = col[a + 3]; ao = (aux[a] + aux[i1 * 4] + aux[i2 * 4]) / 3; let s = aux[a + 3] / 255 + seat; seed = Math.floor((s - Math.floor(s)) * 255);
          const tint = (v, x) => (w ? byte((v / 255) ** 2.2 * (1 + (x - 1) * w)) : v); R = tint(col[a], r); G = tint(col[a + 1], g); Q = tint(col[a + 2], b);
        } else if (col) { const a = i0 * size, d = i1 * size, e = i2 * size, z = (p.scale || 1) / (col.BYTES_PER_ELEMENT === 1 ? 255 : 1); /* the road keeps its colours as bytes */ R = byte(((col[a] + col[d] + col[e]) / 3) * r * z); G = byte(((col[a + 1] + col[d + 1] + col[e + 1]) / 3) * g * z); Q = byte(((col[a + 2] + col[d + 2] + col[e + 2]) / 3) * b * z); }
        else { R = byte(r); G = byte(g); Q = byte(b); }
        T[o + 3] = (R | (G << 8) | (Q << 16) | (what << 24)) >>> 0;
        if (uv) { const u0 = uv[i0 * 2], v0 = uv[i0 * 2 + 1]; f[o + 7] = u0; f[o + 11] = v0; T[o + 12] = (half(uv[i1 * 2] - u0) | (half(uv[i1 * 2 + 1] - v0) << 16)) >>> 0; T[o + 14] = (half(uv[i2 * 2] - u0) | (half(uv[i2 * 2 + 1] - v0) << 16)) >>> 0; }
        T[o + 13] = (seed | (ao << 8) | (Math.min(255, (p.glow || 0) * 32) << 16) | ((p.both ? 1 : 0) << 24)) >>> 0;
        for (let e = 0; e < 3; e++) { B[k * 6 + e] = Math.min(V[e], V[3 + e], V[6 + e]) - 1e-3; B[k * 6 + 3 + e] = Math.max(V[e], V[3 + e], V[6 + e]) + 1e-3; }
        if (++k * 16 >= T.length) { t = idx.length; c = copies; }
      }
    }
  }
  const { nodes, order } = tree(B, k), tris = new Uint32Array(k * 16);
  for (let i = 0; i < k; i++) tris.set(T.subarray(order[i] * 16, order[i] * 16 + 16), i * 16);
  return { nodes, tris, count: k };
}
const V = new Float32Array(9);
