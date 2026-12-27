// Exterior of the four Vorsa cars (RS3, RS5, RS7, R8). Unlike coachwork.js, which bends one surface into every design,
// these are drawn from guide curves in real metres: plan, shoulder crease, belt, bonnet and roof (cars.js `body.v`).
// Station t runs from the tail (0) to the nose (1); x is out to the car's left, y up, z forward.
// Everything on the nose and tail (grille, lamps, vents, plates) is laid on the bumper surface itself by `on(x, y, d)`,
// which also gives the surface normal, so parts wrap round the corners and sit d metres proud of the paint.
import { PAINT, GLASS, TRIM, METAL, white, tau, sides, mix, sat, ease, seq, sorted, grid, rail, pod, pack } from './surfaces.js';
import { occupant } from './occupants.js';
import { glyphs } from './fascia.js';

const black = 0x08090c, gloss = 0x0d0f13, satin = 0x1b1e25, mesh = 0x23262d, chrome = 0xd5dae1;
const ice = 0xeef8ff, amber = 0xff8a1f, red = 0xff1626, deepRed = 0x5a0712;
const bell = (t, c, w) => Math.exp(-(((t - c) / w) ** 2));
const lerp2 = (p, q, k) => [mix(p[0], q[0], k), mix(p[1], q[1], k)];

/** Monotone cubic through [[x, y], ...]: passes every point, never overshoots between them. */
export function curve(pts) {
  const n = pts.length, slope = [], m = [];
  for (let i = 0; i < n - 1; i++) slope.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) {
    const a = slope[i - 1], b = slope[i];
    m.push(a === undefined ? b : b === undefined ? a : a * b <= 0 ? 0 : (2 * a * b) / (a + b));
  }
  return (x) => {
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0;
    while (x > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], u = (x - pts[i][0]) / h, w = 1 - u;
    return (1 + 2 * u) * w * w * pts[i][1] + u * w * w * h * m[i] + u * u * (3 - 2 * u) * pts[i + 1][1] - u * u * w * h * m[i + 1];
  };
}

// ---------------------------------------------------------------- the surfaces

function surfaces(b, hi) {
  const v = b.v, { L, clear, wheel: wr } = b, hl = L / 2, hw = b.W / 2, R = wr + v.gap, { f0, f1, r0, r1 } = b.cab;
  const z = (t) => t * L - hl, axZ = b.axle.map(z), start = v.rearLen / L, end = 1 - v.frontLen / L;
  const plan = curve(v.plan), S = curve(v.shoulder), B = curve(v.belt), C = curve(v.centre), top = curve(v.roof);
  const floor = (t) => clear + 0.028 * ease((t - end + 0.1) / 0.1) + 0.05 * ease((start + 0.11 - t) / 0.11);
  const near = (t, w) => Math.max(...b.axle.map((a) => bell(t, a, w / L)));
  const shelf = (t) => mix(v.shelf[0], v.shelf[1], near(t, 0.44));
  /** Half width at height y: tucked sill, a light line low on the door, a hollow under the crisp shoulder, then the shelf. */
  function X(t, y) {
    const w = plan(t), s = S(t), f = floor(t);
    let x;
    if (y >= s) x = w - shelf(t) * (1 - (1 - sat((y - s) / (B(t) - s))) ** 1.9);
    else {
      const k = (s - y) / (s - f), door = 1 - near(t, 0.6);
      x = w - (0.008 + 0.03 * door) * (1 - (1 - sat(k / 0.42)) ** 2) + v.low * door * Math.max(0, k < 0.7 ? 1 - ((0.7 - k) / 0.27) : 1 - (k - 0.7) / 0.13) - 0.05 * ease((k - 0.8) / 0.2);
    }
    for (const a of axZ) {
      const r = Math.hypot(z(t) - a, y - wr);
      if (r < R + 0.15) x += v.flare * (1 - ease((r - R - 0.012) / 0.12)) * sat((s - y) / 0.06);
    }
    return x;
  }
  const arch = (t) => { const d = Math.min(...axZ.map((a) => Math.abs(z(t) - a))); return d >= R ? 0 : wr + Math.sqrt(R * R - d * d); };
  const side = (t, y, s = 1, d = 0) => [s * (X(t, y) + d), y, z(t)];
  /** Height for g: 0 sill .. 1 shoulder crease .. 2 belt. */
  const rise = (t, g) => (g <= 1 ? mix(floor(t), S(t), g) : mix(S(t), B(t), g - 1));
  const edge = (t) => X(t, B(t));
  const veeAt = (t) => mix(v.vee[0], v.vee[1], sat((t - f0) / (end - f0)));
  /** Bonnet and boot. q: 0 the middle .. 1 the bonnet crease .. 2 the wing edge. */
  function deck(t, q, s = 1, d = 0) {
    const c = t > 0.6 ? veeAt(t) : 0.5, u = q <= 1 ? q * c : mix(c, 1, q - 1);
    const dome = t > 0.6 ? v.dome * (1 - ease((u - c) / 0.05)) * ease((t - f0) / 0.03) : 0;
    return [s * u * edge(t), mix(C(t), B(t), u ** 2.3) + dome + d, z(t)];
  }
  const deckAt = (t, u, s = 1, d = 0) => { const c = t > 0.6 ? veeAt(t) : 0.5; return deck(t, u <= c ? u / c : 1 + (u - c) / (1 - c), s, d); };

  // the glasshouse: a base line on the belt, a cant rail, and the roof between the rails
  const crown = b.cab.h, midX = edge((f1 + r1) / 2) - 0.012, tuck = midX - hw * b.cab.w;
  function house(t) {
    const gx = edge(t) - 0.012, gy = B(t) - 0.004, y = Math.max(top(t), gy + 0.004), k = sat((y - gy) / (crown - gy));
    return { gx, gy, k, y, rx: gx - tuck * k ** 0.92, ry: y - 0.056 * k ** 0.6 };
  }
  const bow = (t) => (t > f1 ? 0.085 * ease((t - f1) / (f0 - f1)) : t < r1 ? -v.backBow * ease((r1 - t) / (r1 - r0)) : 0);
  const pane = (t, k, s, d = 0) => { const h = house(t); return [s * (mix(h.gx, h.rx, k) + 0.02 * h.k * 4 * k * (1 - k) * 0.6 + d), mix(h.gy, h.ry, k), z(t)]; };
  const roof = (t, u, s = 1, d = 0) => { const h = house(t), a = Math.abs(u); return [s * u * h.rx, h.ry + (h.y - h.ry) * (1 - a ** 2.5) + d, z(t) + bow(t) * (1 - a * a)]; };

  const arcs = hi ? 34 : 14, ts = [...seq(hi ? 78 : 26, start, end), f0, r0, f1, r1];
  for (const a of axZ) {
    for (const g of seq(arcs, 0, Math.PI)) ts.push((a + hl + R * Math.cos(g)) / L);
    for (const s of sides) ts.push((a + hl + s * (R + 0.0008)) / L, (a + hl + s * (R + 0.03)) / L);
  }
  const stations = sorted(ts.filter((t) => t >= start && t <= end));
  const rows = hi ? [0, 0.05, 0.1, 0.155, 0.21, 0.26, 0.3, 0.318, 0.325, 0.332, 0.36, 0.42, 0.5, 0.58, 0.66, 0.74, 0.82, 0.89, 0.94, 0.972, 0.99, 1, 1.015, 1.05, 1.12, 1.24, 1.42, 1.66, 2]
    : [0, 0.12, 0.21, 0.325, 0.5, 0.66, 0.85, 0.97, 1, 1.06, 1.3, 2];
  return { b, v, hi, L, hl, hw, wr, R, axZ, z, start, end, f0, f1, r0, r1, plan, S, B, C, floor, near, X, arch, side, rise, edge, deck, deckAt, veeAt, house, pane, roof, stations, rows, arcs };
}

/** One end of the car: the bumper surface, and the map that lays parts on it. */
function face(Q, dir) {
  const { v, X, S, floor, z, start, end } = Q, front = dir > 0, t = front ? end : start;
  const len = front ? v.frontLen : v.rearLen, n = front ? v.round[0] : v.round[1], prof = curve(front ? v.nose : v.stern), lead = front ? v.lead[0] : v.lead[1];
  const at = (x, y) => { const k = Math.min(1, Math.abs(x) / X(t, y)); return [x, y, z(t) + dir * len * prof(y) * (1 - k ** n) ** (1 / n)]; };
  function on(x, y, d = 0) {
    const p = at(x, y);
    if (!d) return p;
    const e = 0.004, a = at(x - e, y), c = at(x + e, y), f = at(x, y - e), g = at(x, y + e);
    const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], wx = g[0] - f[0], wy = g[1] - f[1], wz = g[2] - f[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    const m = (Math.sign(nz) === dir ? 1 : -1) / (Math.hypot(nx, ny, nz) || 1);
    return [p[0] + nx * m * d, p[1] + ny * m * d, p[2] + nz * m * d];
  }
  const roll = (k) => mix(lead, S(t), k ** 3);
  return { ...Q, dir, front, t, n, lead, at, on, roll, foot: floor(t), ctr: [0, 0.45, -dir * 3] };
}

// ---------------------------------------------------------------- laying parts on the bumpers

/** A four-cornered panel [bottom inner, bottom outer, top outer, top inner], each [x, y]. */
function patch(B, slot, hex, E, s, q, d, nu = 6, nv = 2) {
  if (!E.hi) { nu = Math.ceil(nu / 2); nv = Math.ceil(nv / 2); }
  grid(B, slot, hex, E.ctr, nu, nv, (u, k) => { const [x, y] = lerp2(lerp2(q[0], q[1], u), lerp2(q[3], q[2], u), k); return E.on(s * x, y, d); });
}
/** A raised rim round a closed outline. */
function rim(B, slot, hex, E, s, poly, r, d, close = true) {
  const pts = [], n = poly.length;
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const a = poly[i], c = poly[(i + 1) % n], k = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / (E.hi ? 0.045 : 0.12)));
    for (let j = 0; j < k; j++) pts.push(lerp2(a, c, j / k));
  }
  pts.push(close ? pts[0] : poly[n - 1]);
  if (close) pts.push(pts[1]);
  rail(B, slot, hex, pts.map(([x, y]) => E.on(s * x, y, d)), r, E.hi && r > 0.004 ? 6 : 4);
}
const inside = (poly, x, y) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = poly[i], [c, d] = poly[j];
    if ((b > y) !== (d > y) && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit;
  }
  return hit;
};
/** Fill an outline (its rows run between the left and right edges at each height) with a flat dark backing. */
function backing(B, E, s, poly, d, slot = TRIM, hex = black) {
  const ys = poly.map((p) => p[1]), lo = Math.min(...ys) + 1e-4, hiY = Math.max(...ys) - 1e-4;
  const cross = (y) => { const xs = []; poly.forEach(([a, b], i) => { const [c, e] = poly[(i + 1) % poly.length]; if ((b > y) !== (e > y)) xs.push(a + ((c - a) * (y - b)) / (e - b)); }); return [Math.min(...xs), Math.max(...xs)]; };
  const rows = sorted([lo, hiY, ...ys.filter((y) => y > lo && y < hiY), ...seq(E.hi ? 12 : 4, lo, hiY)]);
  grid(B, slot, hex, E.ctr, E.hi ? 26 : 8, rows, (u, y) => { const [a, c] = cross(y); return E.on(s * mix(a, c, u), y, d); });
}
/** RS honeycomb: real cell walls with a front edge, on a dark backing. cell = [width, height]. */
function honeycomb(B, E, s, poly, cell, { d = 0.012, bar = 0.0032, hex = mesh, back = true } = {}) {
  if (back) backing(B, E, s, poly, 0.005);
  const grow = E.hi ? 1 : 2.1, cw = cell[0] * grow, ch = cell[1] * grow, w = bar * (E.hi ? 1 : 1.7);
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const corner = [[0, 0.5], [0.5, 0.25], [0.5, -0.25], [0, -0.5], [-0.5, -0.25], [-0.5, 0.25]];
  const drawn = new Set(), key = (p) => Math.round(p[0] * 4000) + ',' + Math.round(p[1] * 4000);
  for (let j = 0, y = y0; y <= y1 + ch; j++, y = y0 + j * ch * 0.75) for (let x = x0 + (j % 2 ? cw / 2 : 0); x <= x1 + cw; x += cw) {
    for (let i = 0; i < 6; i++) {
      const p = corner[i], q = corner[(i + 1) % 6], a = [x + p[0] * cw, y + p[1] * ch], c = [x + q[0] * cw, y + q[1] * ch];
      if (!inside(poly, a[0], a[1]) || !inside(poly, c[0], c[1])) continue;
      const id = [key(a), key(c)].sort().join('|');
      if (drawn.has(id)) continue;
      drawn.add(id);
      const dx = c[0] - a[0], dy = c[1] - a[1], m = w / 2 / Math.hypot(dx, dy), nx = -dy * m, ny = dx * m;
      const P = (o, k, h) => E.on(s * (o[0] + nx * k), o[1] + ny * k, h);
      grid(B, TRIM, hex, E.ctr, 1, 1, (u, k) => P(u ? c : a, 2 * k - 1, d));
      if (E.hi) for (const k of sides) {
        const mid = P([a[0] - nx * k * 9, a[1] - ny * k * 9], 0, d / 2);
        grid(B, TRIM, black, mid, 1, 1, (u, h) => P(u ? c : a, k, h ? d : 0.002));
      }
    }
  }
}
/** Stamped letters. map(right, up) places a point as the reader sees it; size is the letter height. */
function lettering(B, slot, hex, word, map, size, weight, ctr) {
  const w = size * 0.74, gap = size * 0.3, total = word.length * w + (word.length - 1) * gap;
  [...word].forEach((ch, i) => {
    const o = -total / 2 + i * (w + gap), p = (k, line) => [o + (+line[k] / 8) * w, (+line[k + 1] / 8 - 0.5) * size];
    for (const line of glyphs[ch]) for (let k = 2; k < line.length; k += 2) {
      const a = p(k - 2, line), c = p(k, line), dx = c[0] - a[0], dy = c[1] - a[1], m = weight / 2 / Math.hypot(dx, dy);
      grid(B, slot, hex, ctr, 1, [-1, 1], (u, e) => map(a[0] + dx * u + m * (dx * (2 * u - 1) - dy * e), a[1] + dy * u + m * (dy * (2 * u - 1) + dx * e)));
    }
  });
}
/** The marque: four linked diamonds. */
function emblem(B, E, y, size, d) {
  const step = size * 0.78;
  for (let i = 0; i < 4; i++) {
    const c = (i - 1.5) * step, pts = seq(E.hi ? 12 : 4, 0, tau).map((a) => { const r = 1 / (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a))); return E.on(c + Math.cos(a) * r * size * 0.56, y + Math.sin(a) * r * size * 0.56, d + (i % 2) * 0.002); });
    rail(B, METAL, chrome, [...pts, pts[1]], size * 0.058, 5);
  }
}
function badge(B, E, x, y, word, size, d) {
  const map = (r, u) => E.on(x + E.dir * r, y + u, d); // the reader's right is +x at the nose and -x at the tail
  const wide = (word.length * 0.74 + (word.length - 1) * 0.3) * size;
  // two red slashes, then the name
  for (const o of [0, 0.42]) grid(B, TRIM, 0xd3121f, E.ctr, 1, 1, (u, k) => map(-wide / 2 + size * (o - 0.98 + u * 0.24 + k * 0.32), (k - 0.5) * size));
  lettering(B, METAL, chrome, word, (r, u) => map(r + size * 0.3, u), size, size * 0.17, E.ctr);
}

// ---------------------------------------------------------------- body

function shell(B, Q) {
  const { b, hi, hw, wr, R, axZ, L, hl, z, X, arch, side, rise, deck, stations, rows, start, end, f0, r0, floor, arcs, plan } = Q;
  const across = hi ? [0, 0.3, 0.6, 0.86, 0.96, 1, 1.05, 1.1, 1.2, 1.38, 1.58, 1.76, 1.9, 1.97, 2] : [0, 0.6, 1, 1.12, 1.5, 2];
  const span = (a, e) => sorted([a, ...stations.filter((t) => t > a && t < e), e]);
  for (const s of sides) {
    const back = (axZ[0] + hl - R) / L, low = b.v.lower, body = (list, gs, y) => grid(B, y ? TRIM : PAINT, y ? gloss : white, [-4 * s, 0.42, 0], list, gs, y ? (t, g) => side(t, y(t, g), s) : (t, g) => side(t, Math.max(rise(t, g), Math.min(arch(t), Q.B(t))), s));
    body(stations.filter((t) => t >= back - 0.0002), rows);
    const tail = stations.filter((t) => t <= back + 0.0002), split = (t) => (low - floor(t)) / (Q.S(t) - floor(t));
    body(tail, 3, (t, g) => mix(floor(t), low, g)); // the black lower bumper wraps round to the arch
    grid(B, PAINT, white, [-4 * s, 0.42, 0], tail, rows, (t, g) => side(t, g <= 1 ? rise(t, mix(split(t), 1, g)) : rise(t, g), s));
    for (const [a, e] of [[start, r0], [f0, end]]) if (e - a > 1e-4) grid(B, PAINT, white, [0, -3, 0], span(a, e), across, (t, q) => deck(t, q, s));
    B.shell = true; // the ledge under the side glass
    grid(B, TRIM, gloss, [0, -4, 0], span(Math.max(start, r0), f0), 1, (t, u) => { const p = side(t, Q.B(t), s); return [p[0] - s * 0.09 * u, p[1] - 0.004 * u, p[2]]; });
    B.shell = false;
    for (const [i, az] of axZ.entries()) {
      // the arch: a rolled lip that turns in to the liner. -1 and 4 are the straight drops to the sill at each side.
      const path = [-1, ...seq(arcs, 0, Math.PI), 4];
      const lip = (a, k, d) => {
        const low = a === -1 || a === 4, g = low ? (a === -1 ? 0 : Math.PI) : a, zz = az + (R + k) * Math.cos(g), t = (zz + hl) / L;
        const y = low ? floor(t) : wr + (R + k) * Math.sin(g);
        return [s * (X(sat(t), y) + d), y, zz];
      };
      const cross = [[-0.004, -0.06], [-0.005, -0.004], [0, 0.005], [0.009, 0.006], [0.015, -0.002]];
      const dark = b.v.archTrim;
      for (let j = 1; j < cross.length; j++) for (const [list, trim] of [[path.slice(0, -1), dark], [path.slice(-2), dark || i === 0]]) grid(B, trim || j < 2 ? TRIM : PAINT, trim || j < 2 ? gloss : white, [s * hw * 0.4, wr, az], list, [j - 1, j], (a, k) => lip(a, ...cross[k]));
      for (let j = 1; j < path.length; j++) { // each strip faces the wheel, so its 'inside' is a point beyond the arch
        const g = Math.min(Math.PI, Math.max(0, (path[j - 1] + path[j]) / 2));
        grid(B, TRIM, 0x0b0c0f, [s * hw, wr + 3 * Math.sin(g), az + 3 * Math.cos(g)], [path[j - 1], path[j]], 1, (a, k) => lip(a, -0.004, -0.05 - k * 0.46)); // runs on past the inner wall, so no gap shows the cabin
      }
      const inner = plan((az + hl) / L) - 0.36;
      grid(B, TRIM, black, [0, wr, az], path, 1, (a, k) => { const p = lip(a, -0.004, 0); return [s * inner, mix(b.clear, p[1], k), p[2]]; });
      for (const a of [-1, 4]) { const p = lip(a, -0.004, 0); grid(B, TRIM, black, [0, wr, az + (a < 0 ? 9 : -9)], 1, 1, (u, k) => [s * mix(inner, Math.abs(p[0]), u), mix(b.clear, p[1], k), p[2]]); }
      if (hi && i === 1) for (let j = 0; j < 5; j++) { // louvres in the front liner
        const g = 0.5 + j * 0.42;
        B.box(s * (hw - 0.17), wr + (R - 0.012) * Math.sin(g), az + (R - 0.012) * Math.cos(g), 0.2, 0.006, 0.012, satin, TRIM);
      }
    }
  }
  // the scuttle: closes the gap under the windscreen, which the driver looks down on over the dash
  for (const s of sides) for (const lit of [0, 1]) grid(B, TRIM, lit ? 0x15171c : black, [0, 0.4, z(f0) + 9], hi ? 12 : 5, 1, (u, k) => { const p = deck(f0, u * 2, s); return [p[0], p[1] - (lit ? 0.012 * k : 0.012 + 0.6 * k), p[2] + 0.001]; });
  B.box(0, b.clear + 0.17, 0, b.W - 0.72, 0.32, L - 0.55, black, TRIM);
  B.box(0, b.clear + 0.016, 0, b.W - 0.16, 0.034, axZ[1] - axZ[0] - 2 * R, black, TRIM);
}

function bumper(B, E) {
  const { hi, dir, t, n, at, roll, foot, X, B: belt, deckAt, side, ctr } = E, N = hi ? 40 : 14;
  const us = seq(N, 0, 1).map((u) => Math.sin((u * Math.PI) / 2) ** (2 / n)), vs = hi ? seq(26) : seq(8);
  const slope = (deckAt(t, 0)[1] - deckAt(t - dir * 0.02, 0)[1]) / (0.02 * E.L);
  for (const s of sides) {
    const low = E.v.lower, base = E.front ? foot : low;
    grid(B, PAINT, white, ctr, us, vs, (k, q) => { const y = mix(base, roll(k), q); return at(s * k * X(t, y), y); });
    if (!E.front) grid(B, TRIM, gloss, ctr, us, 4, (k, q) => { const y = mix(foot, low, q); return at(s * k * X(t, y), y); });
    // the leading edge rolls back into the bonnet (or the boot lid), and into the wing's own edge at the corner
    grid(B, PAINT, white, [0, -3, 0], us, hi ? 10 : 4, (k, q) => {
      const y0 = roll(k), p = at(s * k * X(t, y0), y0), e = deckAt(t, k, s), c = [mix(p[0], e[0], 0.5), Math.max(p[1], e[1] + slope * Math.abs(p[2] - e[2]) * 0.85), mix(e[2], p[2], 0.93)];
      const w = 1 - q, r = p.map((v, i) => w * w * v + 2 * w * q * c[i] + q * q * e[i]), y = mix(E.S(t), belt(t), q), m = ease((k - 0.93) / 0.07), o = side(t, y, s);
      return r.map((v, i) => mix(v, o[i], m));
    });
    grid(B, TRIM, black, [0, 3, 0], us, 1, (k, q) => { const p = at(s * k * X(t, foot), foot); return [p[0], p[1], mix(p[2], E.z(t), q)]; });
  }
}

// ---------------------------------------------------------------- shut lines, sills, handles, mirrors

function flanks(B, Q) {
  const { b, v, hi, L, hl, R, axZ, S, B: belt, side, rise, deckAt, veeAt, f0, end, X, floor, z } = Q;
  const cut = (pts, s) => rail(B, TRIM, black, pts, 0.0032, hi ? 5 : 3);
  const a = (axZ[0] + hl + R + 0.012) / L, e = (axZ[1] + hl - R - 0.012) / L;
  const at = (t, g, s, d = 0.0012) => side(t, rise(t, g), s, d);
  for (const s of sides) {
    // doors: [rear edge, front edge]; the rear edge of the last one bends round the wheel arch
    v.doors.forEach(([t0, t1], i) => {
      const last = i === 0, bend = (g) => t0 + (last && v.doors.length > 1 ? 0.055 * (1 - sat(g / 0.85)) ** 1.6 : -0.004 * (1 - g / 2));
      const front = (g) => t1 - 0.006 * (1 - g / 2);
      const down = seq(hi ? 22 : 8, 2, 0.2).map((g) => at(bend(g), g, s)), along = seq(hi ? 14 : 5, bend(0.2), front(0.2)).map((t) => at(t, 0.2, s));
      cut([...down, ...along, ...(i === v.doors.length - 1 ? seq(hi ? 22 : 8, 0.2, 2).map((g) => at(front(g), g, s)) : [])]);
      // the bar handle, on the shoulder with a finger dish behind it
      const th = t0 + 0.032, hy = S(th) - 0.036, [x, y, zz] = side(th, hy, s, 0);
      pod(B, TRIM, black, [x - s * 0.004, y, zz], [0.008, 0.021, 0.082], hi ? 14 : 8, 0.7);
      rail(B, PAINT, white, seq(hi ? 10 : 4, -1, 1).map((u) => [x + s * (0.02 - 0.016 * u ** 4), y + 0.004, zz + u * 0.088]), 0.0082, hi ? 8 : 5, 0.62);
      rail(B, METAL, chrome, seq(3, -1, 1).map((u) => [x + s * (0.028 - 0.016 * u ** 4), y + 0.004, zz + u * 0.075]), 0.0016, 4);
    });
    // the sill blade: a deep black step with a bright inlay, standing off the tucked body
    const cuts = seq(hi ? 26 : 9, a, e), low = (t, k, d) => { const y = floor(t) - 0.008 + 0.074 * k; return [s * (X(t, floor(t) + 0.17) + d), y, z(t)]; };
    const flick = (t) => 0.028 * ease((a + 0.05 - t) / 0.05);
    const sect = [[0, -0.06], [0, 0.006], [0.14, 0.016], [0.3, 0.011], [0.66, -0.004], [1.05, -0.016]];
    for (let j = 1; j < sect.length; j++) grid(B, TRIM, j === 2 ? satin : gloss, [s * X(0.5, 0.3) * 0.6, 0.25, 0], cuts, [j - 1, j], (t, k) => { const [h, d] = sect[k]; const p = low(t, h, d); p[1] += flick(t) * h; return p; });
    for (const t of [a, e]) grid(B, TRIM, gloss, [0, 0.2, 0], [0, 1, 2, 3, 4, 5], 1, (j, u) => { const p = low(t, sect[j][0], sect[j][1]); p[1] += flick(t) * sect[j][0]; p[0] -= s * 0.07 * u; return p; });
    rail(B, METAL, v.sill ?? 0x8b929c, cuts.map((t) => low(t, 0.21, 0.0152)), 0.0035, 4);
    // bonnet shut line along the wing top, and across the nose
    const hood = seq(hi ? 26 : 9, f0 + 0.004, end - 0.004).map((t) => deckAt(t, 0.9 - 0.05 * sat((t - f0) / (end - f0)), s, 0.0008));
    cut(hood);
// the fuel flap, right-hand side
    if (s < 0 && !v.mid) { const tf = b.axle[0] + 0.016; rail(B, TRIM, black, seq(hi ? 32 : 12, 0, tau).map((g) => { const c = Math.cos(g), k = Math.sin(g); return side(tf + (Math.sign(c) * Math.abs(c) ** 0.6 * 0.078) / L, S(tf) - 0.056 + Math.sign(k) * Math.abs(k) ** 0.6 * 0.037, s, 0.001); }), 0.0022, 4); }
    // wing badge
    if (hi) { const tb = e + 0.004 - 0.03, yb = S(tb) - 0.16; lettering(B, METAL, chrome, v.badge, (r, u) => side(tb - (s * r) / L, yb + u, s, 0.003), 0.034, 0.0058, [0, yb, z(tb)]); }

    // mirrors: a gloss stalk on the door shoulder, an aluminium cap split from a black lower shell, glass and a repeater
    const tm = f0 - v.mirror[0], [mx0, my0, mz] = side(tm, belt(tm), s), mx = mx0 + s * 0.128, my = my0 + v.mirror[1];
    rail(B, TRIM, gloss, [[mx0 - s * 0.03, my0 - 0.022, mz + 0.03], [mx0 + s * 0.03, my0 + 0.004, mz + 0.018], [mx0 + s * 0.082, my - 0.036, mz + 0.006]], (u) => 0.03 - 0.012 * u, hi ? 10 : 6, 0.6);
    pod(B, TRIM, gloss, [mx, my - 0.012, mz], [0.112, 0.052, 0.066], hi ? 20 : 8, 0.62, 0.006);
    pod(B, v.cap === 'carbon' ? TRIM : METAL, v.cap === 'carbon' ? 0x15171c : 0xc9ced6, [mx + s * 0.002, my + 0.006, mz + 0.007], [0.112, 0.05, 0.064], hi ? 20 : 8, 0.62, 0.006);
    pod(B, GLASS, 0x6d7f92, [mx, my - 0.002, mz - 0.053], [0.094, 0.04, 0.017], hi ? 14 : 8, 0.55);
    rail(B, METAL, 0xffb35a, seq(hi ? 10 : 4, 0.25, 1.35).map((g) => [mx + s * 0.112 * Math.sin(g), my - 0.004, mz + 0.071 * Math.cos(g)]), 0.0034, 4);
  }
}

// ---------------------------------------------------------------- glass, roof, cabin seen from outside

function greenhouse(B, windows, Q) {
  const { b, v, hi, hw, z, house, pane, roof, f0, f1, r0, r1, start, stations, deckAt, L } = Q, c = b.cab;
  const rear = Math.max(start, r0), [a, e] = v.glass, posts = v.posts;
  const ts = sorted([rear, r1, f1, f0, a, e, ...posts.flatMap((p) => [p[0] - p[1], p[0] + p[1]]), ...seq(hi ? 46 : 18, rear, f0), ...seq(hi ? 8 : 3, a, a + 0.05), ...seq(hi ? 8 : 3, e - 0.05, e), ...(hi ? stations.filter((t) => t > rear && t < f0 && t > 0.9) : [])]);
  B.shell = true;
  for (const s of sides) {
    const ctr = [-4 * s, 0.8, 0];
    const lines = (t) => { // fractions up the pane: belt trim, glass, header trim
      const h = house(t), H = Math.max(0.02, h.ry - h.gy), kick = v.kick * (1 - ease((t - a) / 0.05));
      const lo = Math.min(0.94, 0.02 / H + kick), up = Math.max(lo + 0.01, 1 - (0.038 + 0.03 * (1 - ease((e - t) / 0.03))) / H);
      return [0, lo, mix(lo, up, 0.34), mix(lo, up, 0.7), up, Math.min(0.995, up + 0.012 / H), 1];
    };
    for (let i = 1; i < ts.length; i++) {
      const p = ts[i - 1], q = ts[i], m = (p + q) / 2, open = m > a && m < e && house(m).ry - house(m).gy > 0.07;
      const post = posts.some(([c0, w]) => Math.abs(m - c0) < w);
      if (!open) { grid(B, PAINT, white, ctr, [p, q], hi ? 5 : 2, (t, k) => pane(t, k, s)); }
      else for (let j = 1; j < 7; j++) {
        const glass = !post && j >= 2 && j <= 4, trim = j === 1 || j === 5 || post;
        if (j === 6) grid(B, PAINT, white, ctr, [p, q], [5, 6], (t, k) => pane(t, lines(t)[k], s));
        else grid(glass ? windows : B, glass ? GLASS : TRIM, glass ? 0x2c3a52 : gloss, ctr, [p, q], [j - 1, j], (t, k) => pane(t, lines(t)[k], s, trim ? 0.0025 : 0));
      }
      // across the roof: screen glass with a printed black border, body-colour rails, a glass or black panel between
      const wind = m > f1, back = m < r1, cuts = hi ? [0, 0.22, 0.44, 0.64, 0.8, 0.88, 0.93, 0.97, 1] : [0, 0.44, 0.88, 0.93, 1];
      for (let j = 1; j < cuts.length; j++) {
        const u = (cuts[j - 1] + cuts[j]) / 2, screen = wind || back, edge = u > 0.93, frit = screen && u > 0.88 && !edge;
        const border = screen && (Math.abs(m - f1) < 0.009 || Math.abs(m - r1) < 0.008 || (wind && f0 - m < 0.012));
        const glass = screen && !edge && !frit && !border && !(back && v.engineCover && u > 0.62);
        const slot = glass || (frit || border) && !(back && v.engineCover) ? GLASS : edge && !(v.roofBlack && !screen) ? PAINT : back && v.engineCover ? TRIM : v.roofGlass && u < 0.8 && m < v.roofGlass[1] && m > v.roofGlass[0] ? GLASS : v.roofBlack ? TRIM : PAINT;
        const hex = glass ? 0x364459 : frit || border ? 0x050608 : slot === GLASS ? 0x0f141c : slot === PAINT ? white : gloss;
        grid(glass ? windows : B, slot, hex, [0, -3, z(m)], [p, q], [cuts[j - 1], cuts[j]], (t, k) => roof(t, k, s));
      }
    }
    for (const t of [rear, f0]) grid(B, TRIM, black, [0, 0.7, 0], seq(hi ? 14 : 6), 1, (u, k) => { const p = roof(t, u, s); return [p[0], p[1] - 0.05 * k + 0.002, p[2]]; });
    // the window line: one bright (or black) strip round the whole opening
    const strip = v.chromeLine ? [METAL, 0xb9c0ca] : [TRIM, 0x171a20], line = seq(hi ? 40 : 14, a + 0.002, e - 0.002);
    rail(B, ...strip, line.map((t) => pane(t, lines(t)[1] * 0.55, s, 0.004)), 0.0046, 5);
    rail(B, ...strip, line.map((t) => pane(t, lines(t)[5], s, 0.003)), 0.0036, 4);
    if (v.roofGrooves) rail(B, TRIM, black, seq(hi ? 20 : 8, r1 + 0.005, f1 - 0.005).map((t) => roof(t, 0.95, s, 0.0012)), 0.0045, 4);
    // wipers parked at the foot of the screen
    rail(B, TRIM, black, seq(10, -0.1, 0.8).map((u) => roof(f0 - 0.014 - 0.012 * u, Math.abs(u), s * Math.sign(u || 1), 0.007)), 0.0055, 5);
    // sculpted seats with a headrest cut-out
    const sx = s * hw * 0.4, base = c.h - 0.5, zs = z(v.seat);
    pod(B, TRIM, 0x14151a, [sx, base + 0.03, zs], [0.225, 0.25, 0.088], hi ? 14 : 8, 0.55, -0.07);
    pod(B, TRIM, 0x1c1d24, [sx, base + 0.27, zs - 0.075], [0.125, 0.105, 0.06], hi ? 12 : 8, 0.62, -0.02);
    if (hi) for (const u of sides) rail(B, TRIM, v.stitch, [[sx + u * 0.15, base - 0.08, zs + 0.108], [sx + u * 0.152, base + 0.14, zs + 0.036], [sx + u * 0.09, base + 0.2, zs + 0.004]], 0.006, 4);
    if (!v.mid) pod(B, TRIM, 0x101116, [sx, base - 0.02, z(v.seat) - 0.78], [0.26, 0.2, 0.09], hi ? 12 : 8, 0.6, -0.05);
  }
  const eyeZ = z(v.seat) + 0.16;
  occupant(B, hw * 0.4, c.h - 0.2, eyeZ, Math.max(0.24, z(f0) - 0.62 - eyeZ), v.driver, hi);
  pod(B, TRIM, black, [0, deckAt(f0, 0)[1] - 0.045, z(f0) - 0.25], [hw * 0.76, 0.062, 0.24], 16, 0.57);
  if (!v.mid) pod(B, TRIM, black, [0, deckAt(rear, 0)[1] - 0.03, z(rear) + 0.22], [hw * 0.68, 0.05, 0.22], 12, 0.54);
  rail(B, TRIM, 0x0d0e12, seq(hi ? 24 : 12, 0, tau).map((g) => [hw * 0.4 + 0.17 * Math.cos(g), c.h - 0.47 + Math.max(-0.12, 0.158 * Math.sin(g)), z(f0) - 0.6 + 0.04 * Math.sin(g)]), 0.017, 6);
  // shark fin
  if (!v.mid) grid(B, v.roofBlack ? TRIM : PAINT, v.roofBlack ? gloss : white, [0, c.h, z(r1 + 0.05)], hi ? 12 : 6, hi ? 8 : 4, (u, k) => {
    const h = 0.056 * Math.sin(Math.PI * Math.min(1, u * 0.62 + 0.02)) ** 1.4, g = (k - 0.5) * Math.PI, p = roof(r1 + 0.028 + (0.17 * u) / L, 0, 1, 0);
    return [Math.sin(g) * 0.026 * (1 - u) ** 0.5 * (1 - 0.5 * Math.cos(g)), p[1] - 0.004 + h * Math.cos(g), p[2]];
  });
  if (hi && !v.mid) for (let i = 1; i <= 9; i++) { const t = mix(rear, r1, i / 10.5); rail(B, TRIM, 0x2b2526, seq(8, -0.84, 0.84).map((u) => roof(t, Math.abs(u), Math.sign(u || 1), 0.0015)), 0.0012, 3); }
  if (v.rearWiper) { rail(B, TRIM, black, seq(9, -0.1, 0.62).map((u) => roof(rear + 0.008 + 0.006 * u, Math.abs(u), Math.sign(u || 1), 0.012)), 0.007, 5); pod(B, TRIM, gloss, roof(rear + 0.006, 0, 1, 0.012), [0.026, 0.02, 0.018], 8); }
  if (v.engineCover) { // louvres over the engine bay glass, and the hinge spine
    for (let i = 0; i < 6; i++) { const t = mix(rear + 0.02, r1 - 0.05, i / 5); const slat = (u, k) => roof(t + 0.018 * k, Math.abs(u), Math.sign(u || 1), 0.004 + 0.02 * (1 - k)); grid(B, TRIM, satin, [0, -3, z(t)], seq(hi ? 14 : 6, -0.6, 0.6), 1, slat); rail(B, TRIM, 0x3a3e47, seq(hi ? 14 : 6, -0.6, 0.6).map((u) => slat(u, 0)), 0.004, 4); }
  }
  B.shell = false;
}

// ---------------------------------------------------------------- lamps

/** Dark lens housing with a rim: q as in patch. */
function housing(B, E, s, q, { fill = 0x0b1019, lip = 0x07080b, r = 0.007 } = {}) {
  patch(B, GLASS, fill, E, s, q, 0.005, 22, 6);
  rim(B, TRIM, lip, E, s, q, r, 0.005);
}
/** A point in a lamp: u inner..outer, k bottom..top. */
const within = (q) => (u, k) => lerp2(lerp2(q[0], q[1], u), lerp2(q[3], q[2], u), k);
/** A bar of light in lamp coordinates. */
function bar(lit, E, s, q, u0, u1, k0, k1, hex, d = 0.011, slant = 0) {
  const M = within(q), n = Math.max(1, Math.ceil((u1 - u0) * (E.hi ? 20 : 7)));
  grid(lit, PAINT, hex, E.ctr, n, 1, (u, k) => { const [x, y] = M(mix(u0, u1, u) + slant * k, mix(k0, k1, k)); return E.on(s * x, y, d); });
}
/** A square LED projector: bezel, chrome bowl, lens. */
function projector(B, lit, E, s, q, u, k, w, h, hex) {
  const M = within(q), box = (o) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => M(u + a * w * o, k + c * h * o));
  patch(B, METAL, 0x6f7885, E, s, box(1.14), 0.009, 2, 1);
  patch(B, TRIM, 0x05070b, E, s, box(1), 0.0105, 2, 1);
  patch(B, GLASS, 0x5d7ba4, E, s, box(0.8), 0.013, 2, 2);
  patch(lit, PAINT, hex, E, s, box(0.42), 0.0145, 1, 1);
}

function headlamps(B, lit, E) {
  const { v, hi } = E, k = v.kind;
  for (const s of sides) {
    const q = v.lamp;
    housing(B, E, s, q);
    if (k === 'rs3') {
      projector(B, lit, E, s, q, 0.3, 0.6, 0.085, 0.2, ice);
      projector(B, lit, E, s, q, 0.53, 0.6, 0.085, 0.2, ice);
      bar(lit, E, s, q, 0.06, 0.94, 0.9, 0.965, ice);                                        // brow
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) if (i + j > 0) bar(lit, E, s, q, 0.68 + i * 0.054, 0.718 + i * 0.054, 0.2 + j * 0.2, 0.34 + j * 0.2, ice, 0.012, 0.012); // the pixel flag
      bar(lit, E, s, q, 0.12, 0.62, 0.1, 0.17, amber);
    } else if (k === 'rs5') {
      for (let i = 0; i < 4; i++) projector(B, lit, E, s, q, 0.2 + i * 0.155, 0.56, 0.056, 0.2, ice);
      bar(lit, E, s, q, 0.04, 0.95, 0.09, 0.2, ice);
      bar(lit, E, s, q, 0.86, 0.95, 0.2, 0.84, ice);
      bar(lit, E, s, q, 0.1, 0.8, 0.88, 0.94, 0xa9d6ff);
    } else if (k === 'rs7') {
      for (let i = 0; i < 12; i++) bar(lit, E, s, q, 0.1 + i * 0.07, 0.136 + i * 0.07, 0.6 - 0.014 * i, 0.93, ice, 0.012, 0.014); // digital day light
      for (let i = 0; i < 5; i++) projector(B, lit, E, s, q, 0.18 + i * 0.145, 0.3, 0.048, 0.17, i % 2 ? 0xbfe2ff : ice);
      bar(lit, E, s, q, 0.88, 0.96, 0.14, 0.46, amber);
    } else {
      for (let i = 0; i < 6; i++) { const u = 0.13 + i * 0.125; projector(B, lit, E, s, q, u, 0.63, 0.044, 0.17, ice); }
      bar(lit, E, s, q, 0.03, 0.95, 0.09, 0.2, ice);
      for (let i = 0; i < 5; i++) bar(lit, E, s, q, 0.2 + i * 0.15, 0.226 + i * 0.15, 0.2, 0.39, ice, 0.012, 0.03);         // upright struts off the light bar
      bar(lit, E, s, q, 0.9, 0.955, 0.2, 0.86, ice);
    }
    if (hi) rail(B, METAL, 0x59616d, seq(12, 0.04, 0.96).map((u) => { const [x, y] = within(q)(u, 0.5); return E.on(s * x, y, 0.0065); }), 0.0018, 4);
  }
}

function taillamps(B, lit, E) {
  const { v } = E, k = v.kind;
  if (k === 'rs7') { // one blade of light across the car
    const [y0, y1] = [v.tail[0][1], v.tail[3][1]], x = v.tail[0][0];
    for (const s of sides) { patch(B, GLASS, 0x1c060b, E, s, [[0, y0 + 0.012], [x, y0 + 0.006], [x, y1], [0, y1]], 0.004, 14, 3); patch(lit, PAINT, red, E, s, [[0, y0 + 0.046], [x, y0 + 0.044], [x, y0 + 0.06], [0, y0 + 0.062]], 0.01, 14, 1); }
  }
  for (const s of sides) {
    const q = v.tail;
    housing(B, E, s, q, { fill: 0x24060c, lip: 0x0a0506 });
    if (k === 'rs3') {
      bar(lit, E, s, q, 0.05, 0.95, 0.83, 0.93, red);
      for (let i = 0; i < 3; i++) { const u = 0.2 + i * 0.25; bar(lit, E, s, q, u, u + 0.045, 0.2, 0.83, red, 0.012, 0.03); bar(lit, E, s, q, u, u + 0.17, 0.12, 0.21, red, 0.012); }
      patch(B, GLASS, deepRed, E, s, [within(q)(0.05, 0.1), within(q)(0.17, 0.1), within(q)(0.19, 0.76), within(q)(0.05, 0.76)], 0.0105, 6, 3);
    } else if (k === 'rs5') {
      bar(lit, E, s, q, 0.04, 0.96, 0.74, 0.88, red);
      bar(lit, E, s, q, 0.88, 0.96, 0.16, 0.74, red);
      bar(lit, E, s, q, 0.3, 0.96, 0.1, 0.2, red);
      for (let i = 0; i < 7; i++) bar(lit, E, s, q, 0.34 + i * 0.072, 0.366 + i * 0.072, 0.3, 0.64, 0xd0101f, 0.01, 0.018);
    } else if (k === 'rs7') {
      for (let i = 0; i < 12; i++) bar(lit, E, s, q, 0.1 + i * 0.07, 0.132 + i * 0.07, 0.12 + 0.012 * i, 0.9, i > 8 ? 0xff3040 : red, 0.012, 0.018);
    } else {
      bar(lit, E, s, q, 0.04, 0.96, 0.8, 0.93, red);
      bar(lit, E, s, q, 0.04, 0.96, 0.08, 0.17, red);
      for (let i = 0; i < 9; i++) bar(lit, E, s, q, 0.09 + i * 0.096, 0.122 + i * 0.096, 0.28, 0.7, 0xe01424, 0.011, 0.02);
      bar(lit, E, s, q, 0.91, 0.96, 0.17, 0.8, red);
    }
  }
}

// ---------------------------------------------------------------- nose and tail

function nose(B, E) {
  const { v, hi, on, ctr, foot } = E, g = v.grille, half = [...g, ...g.map(([x, y]) => [-x, y]).reverse()];
  // the single hexagon grille: a thick gloss frame, cell walls, and a bright inner line
  const frame = half.map(([x, y]) => [x * 1.055 + Math.sign(x) * 0.006, y + (y - (g[0][1] + g[g.length - 1][1]) / 2) * 0.075]);
  backing(B, E, 1, frame, 0.006, TRIM, gloss);
  honeycomb(B, E, 1, half, v.cell, { d: 0.017 });
  rim(B, TRIM, gloss, E, 1, half, 0.0125, 0.011);
  rim(B, TRIM, satin, E, 1, frame, 0.0065, 0.005);
  if (v.grilleLine) rim(B, METAL, v.grilleLine, E, 1, half.map(([x, y]) => [x * 1.022, y + (y - 0.5) * 0.012]), 0.0022, 0.022);
  const badgeY = v.emblemY;
  emblem(B, E, badgeY, v.kind === 'r8' ? 0.052 : 0.06, v.kind === 'r8' ? 0.004 : 0.024);
  if (hi) badge(B, E, -g[1][0] * 0.62, g[0][1] - 0.075, v.badge, 0.036, 0.024);
  for (const s of sides) {
    // corner intakes: honeycomb behind blades
    const q = v.intake;
    backing(B, E, s, q, 0.006, TRIM, black);
    honeycomb(B, E, s, q, [v.cell[0] * 0.9, v.cell[1] * 0.9], { d: 0.012, back: false });
    rim(B, TRIM, gloss, E, s, q, 0.0095, 0.008);
    for (const [u, w] of v.blades) grid(B, TRIM, satin, ctr, 1, hi ? 8 : 3, (a, k) => { const [x, y] = within(q)(u + (a - 0.5) * w, 0.02 + 0.96 * k); return on(s * x, y, 0.03 - 0.012 * a); });
    if (v.slits) for (const [x0, x1] of v.slits) patch(B, TRIM, black, E, s, [[x0, v.slitY], [x1, v.slitY], [x1, v.slitY + 0.017], [x0, v.slitY + 0.017]], 0.003, 4, 1);
    // the splitter: a blade under the whole nose that turns up into the arch
    const t = E.t, us = hi ? seq(30, 0, 1).map((u) => Math.sin((u * Math.PI) / 2) ** (2 / E.n)) : seq(8);
    const lip = (k, out, up) => { const w = E.X(t, foot + 0.05), p = E.at(s * k * w, foot + 0.05); return [p[0] * (1 + out * 0.35), foot - 0.03 + up + 0.02 * k ** 8, p[2] + out]; };
    const sect = [[-0.12, 0], [0.036, 0], [0.041, 0.004], [0.034, 0.009], [-0.004, 0.015], [-0.03, 0.05]];
    for (let j = 1; j < sect.length; j++) grid(B, TRIM, j === 2 ? 0x2a2d35 : 0x050608, [0, foot - 0.02 + 0.03, 0], us, [j - 1, j], (k, i) => lip(k, ...sect[i]));
    // a second blade across the lower intake
    patch(B, TRIM, satin, E, s, [[0, foot + 0.052], [q[0][0] - 0.02, foot + 0.05], [q[0][0] - 0.035, foot + 0.066], [0, foot + 0.068]], 0.016, 8, 1);
    if (hi) { // parking sensors and the radar plate
      for (const [x, y] of v.sensors) { const p = on(s * x, y, 0.001); pod(B, TRIM, 0x20232a, p, [0.011, 0.011, 0.004], 10, 1); }
    }
  }
  patch(B, GLASS, 0x11151c, E, 1, [[-0.075, g[g.length - 1][1] + 0.012], [0.075, g[g.length - 1][1] + 0.012], [0.07, g[g.length - 1][1] + 0.07], [-0.07, g[g.length - 1][1] + 0.07]], 0.022, 2, 1);
}

/** An oval pipe along z. */
function pipe(B, x, y, zz, rx, ry, hi) {
  const n = hi ? 36 : 14;
  const ring = (slot, hex, list, c) => { for (let i = 1; i < list.length; i++) grid(B, slot, hex, c, seq(n, 0, tau), [i - 1, i], (a, k) => { const [q, d] = list[k]; return [x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q, zz + d]; }); };
  ring(METAL, chrome, [[1, 0.13], [1, -0.012], [0.985, -0.02], [0.94, -0.022]], [x, y, zz + 0.05]);
  ring(METAL, 0x5b6069, [[0.94, -0.022], [0.885, -0.012]], [x, y, zz + 0.4]);
  ring(TRIM, 0x111216, [[0.885, -0.012], [0.86, 0.1]], [x, y * 1, zz - 9]);
  ring(TRIM, 0x050506, [[0.86, 0.06], [0, 0.06]], [x, y, zz + 1]);
}

function stern(B, lit, E, exhausts) {
  const { v, hi, on, ctr, foot } = E, clear = E.b.clear, dy = v.diffuser;
  for (const s of sides) {
    // diffuser: a black lower bumper with fins, a honeycomb corner vent, and one big oval pipe
    const wide = E.X(E.t, foot + 0.1) * 0.965;
    patch(B, TRIM, gloss, E, s, [[0, foot + 0.004], [wide, foot + 0.004], [wide * 0.985, dy - 0.03], [0, dy]], 0.005, 16, 4);
    rim(B, TRIM, satin, E, s, [[0, dy], [wide * 0.985, dy - 0.03]], 0.005, 0.006, false);
    for (const u of v.fins) { const x = s * u, p = on(x, foot + 0.06, 0), q = [[x - 0.006, clear + 0.01, p[2] + 0.34], [x + 0.006, clear + 0.01, p[2] + 0.34]]; B.hexa([[x - 0.006, foot - 0.03, p[2] + 0.012], [x + 0.006, foot - 0.03, p[2] + 0.012], q[1], q[0], [x - 0.006, dy - 0.05, p[2] - 0.034], [x + 0.006, dy - 0.05, p[2] - 0.034], [x + 0.006, clear + 0.09, p[2] + 0.34], [x - 0.006, clear + 0.09, p[2] + 0.34]], satin, TRIM); }
    honeycomb(B, E, s, v.vent, [v.cell[0] * 0.86, v.cell[1] * 0.86], { d: 0.013 });
    rim(B, TRIM, gloss, E, s, v.vent, 0.0085, 0.009);
    const [px, py, rx, ry] = v.pipe, zp = on(s * px, py)[2] - 0.026;
    const surround = seq(hi ? 24 : 10, 0, tau).map((a) => { const x = s * px + Math.cos(a) * (rx + 0.016), y = py + Math.sin(a) * (ry + 0.014); return on(x, y, 0.008); });
    rail(B, TRIM, satin, [...surround, surround[1]], 0.008, 5);
    pipe(B, s * px, py, zp, rx, ry, hi);
    exhausts.push([s * px, py, zp - 0.03]);
    patch(lit, PAINT, 0xb30d1a, E, s, [[v.reflector[0], v.reflector[2]], [v.reflector[1], v.reflector[2] + 0.004], [v.reflector[1], v.reflector[2] + 0.02], [v.reflector[0], v.reflector[2] + 0.016]], 0.006, 5, 1);
    if (v.lid) rim(B, TRIM, black, E, s, v.lid, 0.003, 0.0012, false);
    if (v.grilleRear) { honeycomb(B, E, s, v.grilleRear, [v.cell[0], v.cell[1]], { d: 0.013 }); rim(B, TRIM, gloss, E, s, v.grilleRear, 0.008, 0.008); }
    if (hi) for (const [x, y] of [[0.36, dy + 0.035], [0.66, dy + 0.03]]) pod(B, TRIM, 0x20232a, on(s * x, y, 0.001), [0.011, 0.011, 0.004], 10, 1);
    // the trailing edge of the boot, or a hatchback's roof spoiler
    spoiler(B, lit, E, s);
  }
  emblem(B, E, v.emblemRear, 0.056, 0.006);
  badge(B, E, -v.badgeRear[0], v.badgeRear[1], v.badge, 0.042, 0.005);
  // long European plate with a blue band
  const py = v.plate, w = 0.26, h = 0.055, p = Math.min(...[-1, 0, 1].map((k) => on(0, py + k * h, 0.006)[2])) - 0.004, put = (x, y, d) => [x, py + y, p - d];
  B.box(0, py, p + 0.012, w * 2 + 0.03, h * 2 + 0.026, 0.03, gloss, TRIM);
  grid(B, TRIM, 0xf1f2ee, ctr, 1, 1, (u, k) => put(mix(-w, w, u), mix(-h, h, k), 0.005));
  grid(B, TRIM, 0x1238a5, ctr, 1, 1, (u, k) => put(mix(w - 0.042, w, u), mix(-h, h, k), 0.0068));
  lettering(B, TRIM, 0x14161b, 'KEYS ' + v.badge.slice(0, 3), (r, u) => put(-r - 0.022, u, 0.0085), 0.056, 0.0088, ctr);
  B.box(0, py + h + 0.024, p - 0.002, 0.34, 0.012, 0.026, satin, TRIM);
}

function spoiler(B, lit, E, s) {
  const { v, hi, b, hw, z, roof, deckAt, start, r1 } = E, us = seq(hi ? 22 : 8, 0, 1);
  if (v.spoiler === 'roof') {
    // extends the roof over the hatch glass, with side fins down to the glass and the high brake light in its lip
    B.shell = true;
    const base = roof(r1 + 0.004, 0), P = (u, k, h) => { const p = roof(r1 + 0.004, u, s); return [p[0] * (1 + 0.02 * k), p[1] + 0.006 - 0.012 * k + h, p[2] - 0.235 * k + 0.05 * u ** 3 * k]; };
    const sect = [[0, 0.004], [0.55, 0.012], [0.96, 0.017], [1, 0.012], [0.99, -0.004], [0.6, -0.014], [0, -0.02]];
    for (let j = 1; j < sect.length; j++) grid(B, j < 3 && !v.roofBlack ? PAINT : TRIM, j < 3 && !v.roofBlack ? white : gloss, [0, base[1] - 0.002, base[2] - 0.11], us, [j - 1, j], (u, i) => P(u * 0.985, ...sect[i]));
    grid(B, TRIM, gloss, [0, base[1], base[2] - 0.1], 6, 1, (k, i) => { const p = P(0.985, k, 0.012 * k); return [p[0], p[1] - i * (0.02 + 0.05 * k), p[2]]; });
    grid(lit, PAINT, red, [0, base[1], base[2] + 1], hi ? 8 : 3, 1, (u, k) => { const p = P(u * 0.36, 1, 0); return [p[0], p[1] - 0.001 + 0.009 * k, p[2] - 0.003]; });
    B.shell = false;
    return;
  }
  const wing = v.spoiler === 'wing', t = start + 0.012, w = wing ? 0.93 : 0.955, lift = wing ? 0.118 : 0.0;
  const P = (u, k, h) => { const p = deckAt(t, Math.min(1, u * w), s), curl = wing ? 0.02 * u ** 3 : 0; return [s * u * w * (wing ? hw * 0.965 : E.edge(t)), (wing ? deckAt(t, 0)[1] : p[1]) + lift - curl + h, p[2] + (wing ? 0.07 : 0.05) - (wing ? 0.27 : v.lipDepth) * k + (wing ? 0.06 : 0.1) * u ** 3.2]; };
  const sect = wing ? [[0, 0], [0.12, 0.014], [0.5, 0.02], [1, 0.03], [1, 0.024], [0.5, 0.002], [0.1, -0.008], [0, 0]] : [[0, 0.001], [0.5, 0.008], [0.93, v.lipRise], [1, v.lipRise], [1, v.lipRise - 0.012], [0.86, -0.02]];
  const mid = P(0, 0.5, wing ? 0.008 : -0.03), paint = v.lipPaint && !wing;
  for (let j = 1; j < sect.length; j++) grid(B, paint ? PAINT : TRIM, paint ? white : j < 4 ? 0x14161b : gloss, [0, mid[1], mid[2]], us, [j - 1, j], (u, i) => P(u, ...sect[i]));
  if (wing) {
    grid(B, TRIM, 0x14161b, [0, mid[1], mid[2]], sect.map((q, i) => i), 1, (i, u) => { const p = P(1, ...sect[i]); return u ? P(1, 0.4, 0.008) : p; });
    { const e = P(1, 0, 0), y = e[1]; B.hexa([[e[0] - 0.004, y - 0.03, e[2] - 0.275], [e[0] + 0.004, y - 0.03, e[2] - 0.275], [e[0] + 0.004, y - 0.022, e[2] + 0.005], [e[0] - 0.004, y - 0.022, e[2] + 0.005], [e[0] - 0.004, y + 0.036, e[2] - 0.275], [e[0] + 0.004, y + 0.036, e[2] - 0.275], [e[0] + 0.004, y + 0.01, e[2] + 0.005], [e[0] - 0.004, y + 0.01, e[2] + 0.005]], gloss, TRIM); }
    for (const x of [0.5]) { const p = P(x, 0.45, 0), y = deckAt(t + 0.02, x * w)[1]; B.hexa([[p[0] - 0.009, y - 0.03, p[2] + 0.1], [p[0] + 0.009, y - 0.03, p[2] + 0.1], [p[0] + 0.009, y - 0.03, p[2] - 0.05], [p[0] - 0.009, y - 0.03, p[2] - 0.05], [p[0] - 0.007, p[1] + 0.004, p[2] + 0.055], [p[0] + 0.007, p[1] + 0.004, p[2] + 0.055], [p[0] + 0.007, p[1] + 0.004, p[2] - 0.07], [p[0] - 0.007, p[1] + 0.004, p[2] - 0.07]].map((q) => q), gloss, TRIM); }
  }
  const y = b.cab.h, at = wing ? P(0, 1, 0.027) : null;
  if (wing) grid(lit, PAINT, red, [0, y - 1, at[2] + 1], hi ? 8 : 3, 1, (u, k) => { const p = P(u * 0.3, 1, 0.0245 + 0.0045 * k); return [p[0], p[1], p[2] - 0.002]; });
  else { B.shell = true; grid(lit, PAINT, red, [0, 0, 9], hi ? 6 : 2, 1, (u, k) => roof(r1 - 0.012 - 0.003 * k, u * 0.2, s, 0.004)); B.shell = false; }
}

/** Mid-engine only: the carbon side blade behind the door, and the intake cut into its leading edge. */
function blade(B, Q) {
  const { v, hi, S, side, z } = Q, [t0, t1] = v.blade, n = hi ? 18 : 6;
  for (const s of sides) {
    const ctr = [-4 * s, 0.5, 0];
    for (const [lo, up, upper] of [[0.2, 0.93, false], [1.12, 1.97, true]]) {
      const lean = (g) => (upper ? 0.012 : -0.014) * (g - lo), P = (u, g, d) => { const t = mix(t0 + lean(g), t1 + lean(g) * 1.6, u); return side(t, Q.rise(t, g), s, d); };
      const swell = (u) => 0.006 + 0.03 * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.5) ** 1.5;
      grid(B, TRIM, 0x15171c, ctr, hi ? 14 : 5, seq(n, lo, up), (u, g) => P(u, g, swell(u)));
      grid(B, TRIM, black, [s * 0.4, 0.5, z(t1) - 1], 1, seq(n, lo, up), (u, g) => P(1, g, swell(1) * (1 - u) - 0.03 * u));       // the open front edge
      for (const g of [lo, up]) grid(B, TRIM, gloss, [s * 0.6, g === lo ? 9 : -9, 0], hi ? 14 : 5, 1, (u, k) => P(u, g, swell(u) * k));
      rail(B, TRIM, 0x3a3e47, seq(n, lo + 0.02, up - 0.02).map((g) => P(1, g, swell(1))), 0.0034, 4);
      // the duct ahead of the blade
      grid(B, TRIM, black, ctr, hi ? 6 : 2, seq(n, lo + 0.03, up - 0.03), (u, g) => { const t = mix(t1 + lean(g) * 1.6, t1 + 0.026 + lean(g), u); return side(t, Q.rise(t, g), s, 0.0025); });
    }
    if (hi) lettering(B, METAL, chrome, 'V10', (r, u) => side((t0 + t1) / 2 - (s * r) / Q.L, S(0.3) - 0.26 + u, s, 0.0385), 0.03, 0.005, [0, 0.5, z((t0 + t1) / 2)]);
  }
}

// ---------------------------------------------------------------- wheels, tyres, ceramic brakes

/** Looking along -x at the outer face, as in wheels.js: the right-hand wheels are mirrored copies. */
function wheels(Q, Builder) {
  const { b, hi, wr: r, axZ, hl, L, plan } = Q, W = new Builder(), brakes = [1, -1].map(() => new Builder()), st = b.rim;
  const width = st.width, f = width / 2, R = r * st.size, n = hi ? 60 : 24;
  const at = axZ.flatMap((z, i) => sides.map((s) => [s * (plan((z + hl) / L) - 0.012 - f), r, z, !!i]));
  const ring = (prof, hex, slot = METAL, N = n, T = W) => T.lathe(0, 0, 0, 'x', prof, N, hex, slot);
  // tyre: tread, rounded shoulder, a proud rim protector and a raised lettering band
  ring([[R * 0.99, -f], [r * 0.9, -f - 0.004], [r * 0.975, -f + 0.012], [r, -f + 0.036], [r, f - 0.036], [r * 0.988, f - 0.016], [r * 0.95, f - 0.002], [r * 0.9, f + 0.005], [R * 1.05, f + 0.006], [R * 1.02, f + 0.009], [R, f + 0.004]], 0x111216, TRIM);
  if (hi) {
    ring([[r * 0.945, f + 0.0015], [r * 0.935, f + 0.004], [r * 0.925, f + 0.0045]], 0x24262c, TRIM);
    for (const x of [-0.3, -0.1, 0.1, 0.3]) ring([[r + 0.0008, x * width], [r + 0.0008, x * width + 0.01]], 0x050506, TRIM);
    for (const s of sides) for (let j = 0; j < 46; j++) grid(W, TRIM, 0x07080a, [0, 0, 0], 1, 1, (u, k) => { const a = (tau * j) / 46 + 0.02 * u + 0.06 * k; return [s * (f - 0.04 - 0.05 * k), r * 1.002 * Math.sin(a), r * 1.002 * Math.cos(a)]; });
  }
  ring([[R, -f], [0, -f]], black, TRIM);
  // barrel and lip
  ring([[R * 1.005, f - 0.008], [R, f + 0.007], [R * 0.978, f + 0.009], [R * 0.955, f + 0.005]], st.face);
  ring([[R * 0.955, f + 0.005], [R * 0.93, f - 0.02], [R * 0.915, f - 0.1]], st.color);
  ring([[R * 0.915, f - 0.112], [0, f - 0.112]], black, TRIM);
  // carbon-ceramic disc: friction ring, vent gap, bell, cross drilling in curved rows
  const D = R * 0.86;
  ring([[D, f - 0.108], [D, f - 0.098], [D * 0.985, f - 0.096], [D * 0.56, f - 0.096]], 0x6f7178, METAL);
  ring([[D * 0.56, f - 0.096], [D * 0.54, f - 0.084], [D * 0.4, f - 0.076], [0, f - 0.076]], 0x2a2d34, METAL, hi ? 40 : 16);
  if (hi) for (let i = 0; i < 60; i++) { const row = i % 5, a = ((i - row) / 60) * tau + row * 0.085, d = D * (0.62 + row * 0.08); W.lathe(f - 0.0955, d * Math.cos(a), d * Math.sin(a), 'x', [[0.0052, 0.0006], [0, 0.0006]], 6, black, TRIM); }
  if (hi) for (let i = 0; i < 10; i++) { const a = (i / 10) * tau; W.lathe(f - 0.084, D * 0.49 * Math.cos(a), D * 0.49 * Math.sin(a), 'x', [[0.006, 0], [0.006, 0.006], [0, 0.006]], 6, chrome, METAL); }
  // six-piston caliper: a curved body with a bridge, bolts and the RS mark. The right-hand wheels are drawn mirrored,
  // so they get their own copy with the letters turned round.
  const arc = (a, q, d) => [f - 0.092 + d, D * q * Math.sin(a), -D * q * Math.cos(a)], cs = seq(hi ? 14 : 5, -0.56, 0.56);
  const sect = [[1.045, -0.05], [1.045, 0.018], [1.0, 0.032], [0.78, 0.034], [0.69, 0.024], [0.68, -0.05]];
  brakes.forEach((K, i) => {
    for (let j = 1; j < sect.length; j++) grid(K, TRIM, b.caliper, [f - 0.1, 0, -D * 0.86], cs, [j - 1, j], (a, k) => arc(a, ...sect[k]));
    for (const a of [-0.56, 0.56]) grid(K, TRIM, b.caliper, [f - 0.1, 0, -D * 0.84], [0, 1, 2, 3, 4, 5], 1, (k, u) => { const p = arc(a, ...sect[k]), c = arc(a, 0.87, -0.02); return p.map((q, n) => mix(q, c[n], u)); });
    if (!hi) return;
    for (const a of [-0.36, 0.36]) grid(K, TRIM, dim(b.caliper), [f - 0.3, 0, -D], [-0.045, 0.045], [0.74, 0.99], (u, q) => arc(a + u, q, 0.0352));
    lettering(K, TRIM, 0xf4f5f7, 'RS', (x, y) => [f - 0.0565, i ? x : -x, -D * 0.875 - y], 0.032, 0.0062, [f - 0.3, 0, -D * 0.86]);
  });
  // ---- forged spokes. An arm runs from (radius, angle) to (radius, angle) with a bevelled section.
  function arm(a0, r0, a1, r1, w0, w1, x0, x1, bright = true) {
    const m = hi ? 5 : 2, at2 = (u) => { const a = mix(a0, a1, u), q = R * mix(r0, r1, u); return [q * Math.cos(a), q * Math.sin(a)]; };
    const [ya, za] = at2(0), [yb, zb] = at2(1), len = Math.hypot(yb - ya, zb - za), ty = (yb - ya) / len, tz = (zb - za) / len;
    const P = (u, e, d) => { const [y, z] = at2(u), w = mix(w0, w1, u) * e; return [f + mix(x0, x1, u) + 0.012 * Math.sin(u * Math.PI) * -1 + d, y - tz * w, z + ty * w]; };
    grid(W, METAL, bright ? st.face : st.color, [-4, 0, 0], m, [-0.62, 0.62], (u, e) => P(u, e, 0));
    for (const e of sides) {
      grid(W, METAL, st.color, [-4, 0, 0], m, 1, (u, k) => P(u, e * mix(0.62, 1, k), -0.007 * k));
      const c = P(0.5, 0, -0.03);
      grid(W, METAL, st.wall, c, m, 1, (u, k) => P(u, e * (1 + 0.1 * k), -0.007 - 0.04 * k));
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * tau;
    if (st.kind === 'y') { // RS3: five Y arms, each splitting twice as it meets the rim
      arm(a, 0.16, a, 0.52, 0.026, 0.021, -0.018, -0.02);
      for (const s of sides) { arm(a + s * 0.012, 0.5, a + s * 0.2, 0.955, 0.0165, 0.011, -0.02, -0.002); arm(a + s * 0.628, 0.3, a + s * 0.4, 0.955, 0.012, 0.0095, -0.034, -0.005, false); }
    } else if (st.kind === 'v') { // RS5: five open V pairs, trapezoid windows between them
      for (const s of sides) { arm(a + s * 0.16, 0.2, a + s * 0.33, 0.955, 0.019, 0.0145, -0.014, -0.002); arm(a + s * 0.33, 0.62, a + s * 0.14, 0.955, 0.0085, 0.0075, -0.02, -0.006, false); }
    } else if (st.kind === 'blade') { // RS7: five broad twin blades with a milled slot
      for (const s of sides) arm(a + s * 0.12, 0.2, a + s * 0.21 + 0.07, 0.955, 0.024, 0.0205, -0.012, -0.001);
      arm(a + 0.628, 0.2, a + 0.7, 0.955, 0.0125, 0.0085, -0.034, -0.012, false);
    } else { // R8: ten slim spokes in swept pairs
      for (const s of sides) arm(a + s * 0.13, 0.2, a + s * 0.17 + 0.16, 0.955, 0.0165, 0.0125, -0.016, -0.001);
      arm(a + 0.628, 0.24, a + 0.628 + 0.14, 0.955, 0.0095, 0.008, -0.036, -0.012, false);
    }
  }
  // hub, cap with the marque, lug bolts
  ring([[R * 0.33, f - 0.06], [R * 0.32, f - 0.022], [R * 0.27, f - 0.013], [0, f - 0.013]], st.color, METAL, hi ? 36 : 14);
  ring([[R * 0.135, f - 0.013], [R * 0.13, f - 0.002], [R * 0.115, f], [0, f]], gloss, TRIM, hi ? 28 : 12);
  if (hi) for (let i = 0; i < 4; i++) { const c = (i - 1.5) * 0.0098, m = 0.007; W.lathe(f + 0.0004, 0, c, 'x', [[m, 0], [m, 0.0012], [m * 0.66, 0.0012]], 4, chrome, METAL); }
  for (let j = 0; j < 5; j++) {
    const a = ((j + 0.5) * tau) / 5, y = R * 0.222 * Math.cos(a), z = R * 0.222 * Math.sin(a);
    W.lathe(f - 0.0128, y, z, 'x', [[0.0125, 0.0006], [0, 0.0006]], hi ? 12 : 6, black, TRIM);
    W.lathe(f - 0.0128, y, z, 'x', [[0.0085, 0], [0.0085, 0.008], [0, 0.008]], 6, 0x9aa1ab, METAL);
  }
  return { wheel: W, brakes, at };
}
const dim = (hex) => ((((hex >> 16) & 255) * 0.62) << 16) | ((((hex >> 8) & 255) * 0.62) << 8) | ((hex & 255) * 0.62);

export function vorsaGeometry(b, hi, bakeWheels, { Builder, bake, flareQuads }) {
  const Q = surfaces(b, hi), B = new Builder(), head = new Builder(), tail = new Builder(), windows = new Builder(), exhausts = [];
  const N = face(Q, 1), T = face(Q, -1);
  shell(B, Q);
  bumper(B, N); bumper(B, T);
  flanks(B, Q);
  greenhouse(B, windows, Q);
  nose(B, N); headlamps(B, head, N);
  stern(B, tail, T, exhausts); taillamps(B, tail, T);
  if (b.v.blade) blade(B, Q);
  const { wheel, brakes, at } = wheels(Q, Builder);
  if (bakeWheels) for (const [x, y, z] of at) { bake(B, wheel, x, y, z); bake(B, brakes[+(x < 0)], x, y, z); }
  const mid = (q) => [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[2][1]) / 2], [hx, hy] = mid(b.v.lamp), [tx, ty] = mid(b.v.tail);
  return {
    parts: pack(B, 40, true), windows: pack(windows, 58)[GLASS], head: pack(head)[PAINT], tail: pack(tail)[PAINT],
    headGlow: flareQuads(1, [-hx, hx], hy, 0.36, 0xcfe6ff, Q.hl), tailGlow: flareQuads(-1, [-tx, tx], ty, 0.3, 0xff1b25, Q.hl),
    wheel: bakeWheels ? null : { parts: pack(wheel, 34), brakes: pack(brakes[0])[TRIM], brakesFar: pack(brakes[1])[TRIM], r: b.wheel, at },
    exhausts, hl: Q.hl, hw: Q.hw, roofH: b.cab.h,
  };
}
