// Everything on the road that is not the player. One generator (`car`) draws every four-wheeler from guide curves in
// real metres, the way vorsa.js draws the player's cars but with a traffic-sized triangle budget, and the big vehicles
// and motorbikes reuse its parts. The same description gives three levels of detail, so a car keeps its own shape,
// windows, wheels and lights as it moves away:
//   0 near  every part, a cabin with people in it, separate wheels (7 to 11 thousand triangles, 14 for a lorry with a trailer)
//   1 mid   the same surfaces with fewer cuts, one mesh (1,000 to 1,500; the trailers 2,000)
//   2 far   a car-shaped shell (about 500)
// x is out to the car's left, y up, z forward; z = 0 is the middle. Nothing may leave the hitbox in traffic.js.
import * as THREE from 'three';
import { PAINT, GLASS, TRIM, METAL, white, tau, sides, mix, sat, ease, seq, sorted, grid, rail, pod, pack } from './surfaces.js';
import { occupant } from './occupants.js';
import { glyphs } from './fascia.js';
import { curve } from './vorsa.js';
import { KINDS } from './traffic.js';

const black = 0x08090c, gloss = 0x0d0f13, satin = 0x1b1e25, plastic = 0x25282e, rubber = 0x0e0f12, chrome = 0xd3d8df;
const ice = 0xf2f8ff, warm = 0xffe9c4, amber = 0xff8a1f, red = 0xff1626, plate = 0xe9ebe6;
// Glass carries its own opacity in the vertex colour's alpha, so one material does clear screens, tinted rear
// windows, lamp covers and the printed black border round the screens.
const SCREEN = 0x2b3a44, SIDE = 0x24313a, TINT = 0x10151b, FRIT = 0x07080a, LENS = 0xe4edf5, REDLENS = 0x5e0914, AMBERLENS = 0x9a4a0a, SMOKE = 0x12161c;
const OPACITY = [[SCREEN, 0.5], [SIDE, 0.56], [TINT, 0.88], [FRIT, 1], [LENS, 0.2], [REDLENS, 1], [AMBERLENS, 1], [SMOKE, 0.96]];
const bell = (t, c, w) => Math.exp(-(((t - c) / w) ** 2));
const lerp2 = (p, q, k) => [mix(p[0], q[0], k), mix(p[1], q[1], k)];
const lerp3 = (p, q, k) => [mix(p[0], q[0], k), mix(p[1], q[1], k), mix(p[2], q[2], k)];

// ---------------------------------------------------------------- flat work laid on a surface

/** Extra points on a path so that no step is longer than `step`: a line on a curved panel must not cut through it. */
const fine = (path, step) => path.flatMap((p, i) => { if (!i) return [p]; const a = path[i - 1], n = Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / step); return seq(n).slice(1).map((k) => [mix(a[0], p[0], k), mix(a[1], p[1], k)]); });
/** A flat strip of width w along a path [[a, b], ...]; map(a, b) puts a point of the surface in space. */
function ribbon(B, slot, hex, map, path, w, ctr, closed = false) {
  const n = path.length, rows = path.map((p, i) => {
    const a = closed ? path[(i + n - 1) % n] : path[Math.max(0, i - 1)], c = closed ? path[(i + 1) % n] : path[Math.min(n - 1, i + 1)];
    let ux = p[0] - a[0], uy = p[1] - a[1], vx = c[0] - p[0], vy = c[1] - p[1];
    const lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1;
    ux /= lu; uy /= lu; vx /= lv; vy /= lv;
    let tx = ux + vx, ty = uy + vy; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const m = (w / 2) / Math.max(0.5, i || closed ? Math.abs(tx * (ux || vx) + ty * (uy || vy)) : 1);
    return [map(p[0] - ty * m, p[1] + tx * m), map(p[0] + ty * m, p[1] - tx * m)];
  });
  if (closed) rows.push(rows[0]);
  grid(B, slot, hex, ctr, seq(rows.length - 1, 0, rows.length - 1), 1, (i, k) => rows[i][k]);
}

const extra = { P: ['00087887857404'], T: ['0888', '4840'], H: ['0008', '8088', '0484'], F: ['000888', '0464'], G: ['881807011070818444'], O: ['107081877818070110'], W: ['0820466088'], X: ['0088', '0880'], Z: ['08880080'], B: glyphs[8], J: ['8881701001'], 2: ['07187887850080'], 4: ['60680383'], 6: ['8778180701107081837404'], 9: ['0110708187781807051484'] };
/** Letters on any surface: map(right, up) is where the reader sees the point, size the letter height. */
function letters(B, slot, hex, word, size, weight, map, ctr, wide = 0.72) {
  const w = size * wide, step = w + size * 0.3, total = word.length * step - size * 0.3;
  [...word].forEach((ch, i) => {
    for (const line of glyphs[ch] || extra[ch] || []) {
      const pts = []; for (let k = 0; k < line.length; k += 2) pts.push([-total / 2 + i * step + (+line[k] / 8) * w, (+line[k + 1] / 8 - 0.5) * size]);
      ribbon(B, slot, hex, map, pts, weight, ctr);
    }
  });
}

let coarse = 0; // level of detail being built
/** A box with bevelled edges, so its corners catch the light. size = full lengths; top = [x, z] scale of the lid. */
function crate(B, slot, hex, c, size, bevel = 0.02, top = [1, 1], lean = 0) {
  const [hx, hy, hz] = size.map((v) => v / 2);
  if (coarse) { // from a distance, six plain faces
    const at = (x, y, z) => { const k = y > 0; return [c[0] + x * hx * (k ? top[0] : 1), c[1] + y * hy, c[2] + z * hz * (k ? top[1] : 1) + (k ? lean * 2 * hy : 0)]; };
    return B.hexa([at(-1, -1, -1), at(1, -1, -1), at(1, -1, 1), at(-1, -1, 1), at(-1, 1, -1), at(1, 1, -1), at(1, 1, 1), at(-1, 1, 1)], hex, slot);
  }
  const b = Math.min(bevel, hx * 0.9, hy * 0.9, hz * 0.9);
  // rings from bottom to top; each ring is an octagon with cut corners
  const ring = (y, ix, iz) => {
    const k = (y + hy) / (2 * hy), sx = mix(1, top[0], k), sz = mix(1, top[1], k), X = (hx - ix) * sx, Z = (hz - iz) * sz, e = b;
    return [[X, Z - e], [X - e, Z], [-X + e, Z], [-X, Z - e], [-X, -Z + e], [-X + e, -Z], [X - e, -Z], [X, -Z + e], [X, Z - e]].map(([x, z]) => [c[0] + x, c[1] + y, c[2] + z + lean * (y + hy)]);
  };
  const rings = [ring(-hy, b, b), ring(-hy + b, 0, 0), ring(hy - b, 0, 0), ring(hy, b, b)], mid = [c[0], c[1], c[2] + lean * hy];
  grid(B, slot, hex, mid, seq(8, 0, 8), [0, 1, 2, 3], (i, j) => rings[j][i]);
  for (const j of [0, 3]) { const r = rings[j], o = [mid[0], r[0][1], mid[2]]; for (let i = 0; i < 8; i++) B.quad(o, r[i], r[i + 1], o, new THREE.Color(hex), mid, slot); }
}

// ---------------------------------------------------------------- the body surfaces

/**
 * A body description `c`. Curves are [[z, value], ...] from the tail (-) to the nose (+), heights in metres:
 *   hl, hw, clear, r (wheel), ax [rear .. front axle z], low (top of the sill panel)
 *   plan (half width), shoulder (crease height), belt (window base / top edge), deck (centre line of bonnet and boot)
 *   shelf [door, wheels]   how far the shoulder leans in to the belt
 *   flank [[k, inset]...]  tuck of the door from the shoulder (k = 0) to the sill (1)
 *   nose / tail { len, n, lead, prof [[y, 0..1]...] }  bumper: plan rounding and side profile
 *   cab { a0 a1 (windscreen pillar foot, top), c0 c1 (rear pillar), f0 [z, y] f1 (screen foot, header on the centre
 *         line), r0 [z, y] r1 (rear screen), top (roof line), wide (half width of the roof), bays (side windows) }
 */
function surfaces(c, lod) {
  const { hl, r, ax, clear } = c, R = r + (c.gap ?? 0.052), za = -hl + c.tail.len, zb = hl - c.nose.len;
  const plan = curve(c.plan), S = curve(c.shoulder), T = curve(c.belt), D = curve(c.deck), flank = curve(c.flank ?? [[0, 0], [0.16, 0.014], [0.45, 0.022], [0.72, 0.006], [0.84, 0.014], [1, 0.05]]);
  const lift = c.lift ?? [0.05, 0.03], shelf = c.shelf ?? [0.07, 0.05], pow = c.arch ?? 2;
  const floor = (z) => clear + lift[0] * ease((za + 0.45 - z) / 0.45) + lift[1] * ease((z - zb + 0.35) / 0.35);
  const near = (z, w) => Math.max(...ax.map((a) => bell(z, a, w)));
  const low = (z) => (c.low ?? clear + 0.1) + (floor(z) - clear);
  function X(z, y) {
    const w = plan(z), s = S(z), f = floor(z), n = near(z, 0.5);
    let x = y >= s ? w - mix(shelf[0], shelf[1], n) * (1 - (1 - sat((y - s) / Math.max(0.01, T(z) - s))) ** 1.8)
      : w - flank((s - y) / Math.max(0.01, s - f)) * (1 - 0.55 * n);
    if (c.flare) for (const a of ax) {
      const q = Math.hypot(z - a, y - r);
      if (q < R + 0.14) x += c.flare * (1 - ease((q - R - 0.02) / 0.12)) * sat((s - y) / 0.07);
    }
    return x;
  }
  const far = lod === 2, arch = (z) => { const d = Math.min(...ax.map((a) => Math.abs(z - a))); if (far) return d > R * 0.7 ? 0 : r + R * 0.86; return d >= R ? 0 : r + R * (1 - (d / R) ** pow) ** (1 / pow); };
  const side = (z, y, s = 1, d = 0) => [s * (X(z, y) + d), y, z];
  /** Height for g: 0 floor, 1 top of the sill, 2 shoulder, 3 belt. */
  const rise = (z, g) => (g <= 1 ? mix(floor(z), low(z), g) : g <= 2 ? mix(low(z), S(z), g - 1) : mix(S(z), T(z), g - 2));
  const edge = (z) => X(z, T(z));
  const dome = (z, u) => (z > 0 ? (c.dome ?? 0.012) * (1 - ease((u - (c.vee ?? 0.62)) / 0.12)) : 0);
  /** Bonnet and boot, u: 0 the middle .. 1 the wing edge. */
  const deck = (z, u, s = 1, d = 0) => [s * u * edge(z), mix(D(z), T(z), u ** (c.crown ?? 2.4)) + dome(z, u) + d, z];
  const deckX = (z, x, d = 0) => deck(z, Math.min(1, Math.abs(x) / edge(z)), Math.sign(x) || 1, d);
  return { c, lod, hl, hw: c.hw, r, R, ax, za, zb, plan, S, T, D, floor, low, X, arch, side, rise, edge, deck, deckX };
}

/** One end: the bumper surface and `on`, which lays parts on it d metres proud along its normal. */
function face(Q, dir) {
  const { c, X, S, za, zb, floor, side } = Q, N = [11, 5, c.hw > 1.1 ? 2 : 3][Q.lod], e = dir > 0 ? c.nose : c.tail, z0 = dir > 0 ? zb : za, prof = curve(e.prof), n = e.n ?? 2.8;
  const at = (x, y) => { const k = Math.min(1, Math.abs(x) / X(z0, y)); return [x, y, z0 + dir * e.len * prof(y) * (1 - k ** n) ** (1 / n)]; };
  function on(x, y, d = 0) {
    const over = Math.abs(x) - X(z0, y) * 0.998;
    if (over > 0) return side(z0 - dir * over, y, Math.sign(x), d); // past the corner: carry on along the flank
    const p = at(x, y);
    if (!d) return p;
    const h = 0.004, a = at(x - h, y), b = at(x + h, y), f = at(x, y - h), g = at(x, y + h);
    const ux = b[0] - a[0], uz = b[2] - a[2], wy = g[1] - f[1], wz = g[2] - f[2];
    const nx = -uz * wy, ny = -ux * wz, nz = ux * wy, m = (dir * d) / (Math.hypot(nx, ny, nz) || 1); // (u x w), turned outwards
    return [p[0] + nx * m, p[1] + ny * m, p[2] + nz * m];
  }
  return { ...Q, dir, e, z0, n, N, at, on, roll: (k) => mix(e.lead, S(z0), k ** 3), foot: floor(z0), ctr: [0, 0.45, -dir * 4] };
}

// ---------------------------------------------------------------- the shell

function shell(B, Q) {
  const { c, lod, hl, r, R, ax, za, zb, T, X, arch, side, rise, deck, floor, plan } = Q, h = c.cab;
  const arcs = [10, 5, 3][lod], gap = [0.3, 0.75, 9][lod];
  const zs = [za, zb, ...(lod < 2 ? [h.a0, h.c0] : [h.a0])];
  for (const a of ax) { if (lod === 2) { zs.push(a - R * 1.1, a - R * 0.6, a + R * 0.6, a + R * 1.1); continue; } for (const g of seq(arcs, 0, Math.PI)) zs.push(a + R * Math.cos(g)); zs.push(a - R - 0.0008, a + R + 0.0008); if (!lod) zs.push(a - R - 0.07, a + R + 0.07); }
  let list = sorted(zs.filter((z) => z >= za && z <= zb));
  if (lod < 2) list = sorted(list.flatMap((z, i) => (i ? seq(Math.max(1, Math.round((z - list[i - 1]) / gap)), list[i - 1], z) : [z])));
  const rows = [[1, 1.22, 1.45, 1.68, 1.86, 1.96, 2, 2.12, 2.5, 3], [1, 1.5, 2, 3], [1, 2, 3]][lod], sill = c.sill ?? [TRIM, plastic];
  for (const s of sides) {
    const ctr = [-4 * s, 0.4, 0], cut = (z, g) => side(z, Math.max(rise(z, g), Math.min(arch(z), T(z))), s);
    grid(B, PAINT, white, ctr, list, rows, cut);
    grid(B, sill[0], sill[1], ctr, list, lod ? [0, 1] : [0, 0.5, 1], cut);
    // the wheel openings: a rolled lip, the liner behind it, and cladding round it on the taller cars
    for (const az of ax) {
      if (lod === 2) { const x = s * (plan(az) - 0.24); grid(B, TRIM, black, [0, r, az], [az - R * 1.05, az + R * 1.05], [floor(az), r + R], (z, y) => [x, y, z]); continue; }
      const path = [-1, ...seq(arcs, 0, Math.PI), 4];
      const lip = (a, k, d) => {
        const end = a === -1 ? 1 : a === 4 ? -1 : 0, p = c.arch ?? 2, C = Math.cos(a), N = Math.sin(a);
        const z = end ? az + end * (R + k) : az + (R + k) * C, y = end ? floor(z) : r + (R + k) * Math.max(0, 1 - Math.abs(C) ** p) ** (1 / p);
        return [s * (X(z, Math.max(y, floor(z))) + d), Math.max(y, floor(z)), z];
      };
      if (!lod) grid(B, TRIM, black, [s * plan(az), r + 9, az], path.slice(1, -1), [0.003, -0.05, -0.4], (a, d) => { const p = lip(a, -0.003, d); return p; });
      if (!lod) for (const a of [-1, 4]) grid(B, TRIM, black, [0, 0.3, az + (a < 0 ? 9 : -9)], [0.003, -0.4], 1, (d, k) => { const p = lip(a, -0.003, d); return [p[0], mix(p[1], r, k), p[2]]; });
      const inner = plan(az) - 0.32;
      grid(B, TRIM, black, [0, r, az], path, 1, (a, k) => { const p = lip(a, -0.003, 0); return [s * inner, mix(c.clear, p[1] + (lod ? 0.05 : 0), k), p[2]]; });
      if (c.clad && lod < 2) {
        const [w, hex] = c.clad, cross = lod ? [[-0.004, 0.012], [w, 0.012]] : [[-0.004, -0.02], [-0.004, 0.011], [w * 0.92, 0.014], [w, 0.001]];
        for (let j = 1; j < cross.length; j++) grid(B, TRIM, hex, [s * inner * 0.6, r - 0.2, az], path, [j - 1, j], (a, k) => lip(a, ...cross[k]));
      } else if (!lod && !c.plainArch) grid(B, PAINT, white, [s * inner * 0.6, r - 0.2, az], path.slice(1, -1), [0, 1, 2], (a, k) => lip(a, [-0.002, 0.006, 0.026][k], [0.002, 0.007, 0.001][k]));
    }
    // bonnet and boot; the part behind the screen foot is a black scuttle, seen through the glass
    const across = [[0, 0.32, 0.6, 0.76, 0.9, 1], [0, 0.65, 1], [0, 1]][lod], n = [6, 2, 1][lod];
    if (zb > h.a0) {
      grid(B, PAINT, white, [0, -4, 0], sorted([...seq(n, h.f0[0] - 0.04, zb)]), across, (z, u) => deck(z, u, s));
      grid(B, h.scuttlePaint ? PAINT : TRIM, h.scuttlePaint ? white : black, [0, -4, 0], [h.a0 - 0.02, h.f0[0] - 0.04], across.slice(0, -1).concat(1), (z, u) => deck(z, u, s, -0.002));
      if (!lod) grid(B, PAINT, white, [0, -4, 0], [h.a0 - 0.02, (h.a0 + h.f0[0]) / 2, h.f0[0] - 0.04], [0.9, 1], (z, u) => deck(z, u, s, 0.001));
    }
    const back = c.bed ? null : h.open ? h.c0 : Math.max(za, h.c0 + 0.12);
    if (back && back > za + 0.001) grid(B, PAINT, white, [0, -4, 0], seq([5, 2, 1][lod], za, back), across, (z, u) => deck(z, u, s));
  }
  if (lod < 2 && ax.length > 1) B.box(0, c.clear + 0.05, 0, plan(0) * 2 - 0.12, 0.07, ax[ax.length - 1] - ax[0] - 2 * R, black, TRIM);
  B.box(0, c.clear + 0.11, 0, (plan(0) - 0.33) * 2, 0.2, 2 * hl - 0.5, black, TRIM);
}

function bumper(B, E) {
  const { c, lod, dir, z0, n, at, roll, foot, X, T, S, low, deck, side, ctr, e, N } = E;
  const us = seq(N).map((u) => Math.sin((u * Math.PI) / 2) ** (2 / n)), sill = e.sill ?? c.sill ?? [TRIM, plastic], base = e.low ?? low(z0);
  const vs = [[0, 0.22, 0.45, 0.68, 0.86, 0.96, 1], [0, 0.5, 1], [0, 1]][lod];
  const slope = (deck(z0, 0)[1] - deck(z0 - dir * 0.05, 0)[1]) / 0.05;
  for (const s of sides) {
    // the panel edges follow the side of the car exactly where the two meet, so there is no crack
    const low0 = (k) => mix(base, low(z0), ease((k - 0.8) / 0.2));
    grid(B, PAINT, white, ctr, us, vs, (k, q) => { const y = mix(low0(k), roll(k), q); return at(s * k * X(z0, y), y); });
    grid(B, sill[0], sill[1], ctr, us, lod ? 1 : 2, (k, q) => { const y = mix(foot, low0(k), q); return at(s * k * X(z0, y), y); });
    if (lod < 2) grid(B, TRIM, black, [0, 3, 0], us, 1, (k, q) => { const p = at(s * k * X(z0, foot), foot); return [p[0], p[1], mix(p[2], z0 - dir * 0.1, q)]; });
    // the top edge rolls back into the bonnet or boot, and into the wing's own edge at the corner
    grid(B, PAINT, white, [0, -3, 0], us, [4, 1, 1][lod], (k, q) => {
      const y0 = roll(k), p = at(s * k * X(z0, y0), y0), d = deck(z0, k, s), m1 = [mix(p[0], d[0], 0.5), Math.max(p[1], d[1] + slope * Math.abs(p[2] - d[2]) * 0.8), mix(d[2], p[2], 0.92)];
      const w = 1 - q, b = p.map((v, i) => w * w * v + 2 * w * q * m1[i] + q * q * d[i]), y = mix(S(z0), T(z0), q), m = ease((k - 0.93) / 0.07), o = side(z0, y, s);
      return b.map((v, i) => mix(v, o[i], m));
    });
  }
}

// ---------------------------------------------------------------- glass and roof

function glasshouse(Q) {
  const { c, T, edge } = Q, h = c.cab, top = curve(h.top), wide = curve(h.wide), drop = h.drop ?? 0.05, bow = Q.lod ? 0 : h.bow ?? 0.022, inset = 0.008;
  const rim = (z) => top(z) - drop, hump = (k) => 4 * k * (1 - k), sideX = (z) => edge(z) - inset;
  const pane = (u, k, s = 1, d = 0) => { const z0 = mix(h.a0, h.c0, u), z1 = mix(h.a1, h.c1, u); return [s * (mix(sideX(z0), wide(z1), k) + bow * hump(k) + d), mix(T(z0) - 0.004, rim(z1), k), mix(z0, z1, k)]; };
  const roof = (j, q, s = 1, d = 0) => { const zs = mix(h.c1, h.a1, j), zc = mix(h.r1, h.f1, j), a = Math.abs(q); return [s * q * wide(zs), mix(rim(zs), top(zc), 1 - a ** (h.flat ?? 2.8)) + d, mix(zc, zs, a * a)]; };
  const screen = (end) => (q, k, s = 1, d = 0) => {
    const zp = end > 0 ? h.a0 : h.c0, f = end > 0 ? h.f0 : h.r0, a = Math.abs(q), t = roof(end > 0 ? 1 : 0, q, s), g = h.wrap ?? 2;
    const p = lerp3([s * q * sideX(zp), mix(f[1], T(zp) - 0.004, a ** 2), mix(f[0], zp, a ** g)], t, k);
    p[2] += end * ((end > 0 ? bow * 1.1 : (Q.lod ? 0 : h.backBow ?? bow)) * hump(k) * (1 - a ** 4) + d * 0.8); p[1] += d * 0.6; return p;
  };
  return { top, wide, rim, pane, roof, front: screen(1), back: screen(-1) };
}

function greenhouse(B, Q, G) {
  const { c, lod } = Q, h = c.cab, near = !lod, inner = 0x17191e;
  const glassy = (hex) => (lod ? [GLASS, hex === TINT ? 0x141a22 : 0x26323e] : [GLASS, hex]);
  const kick = h.kick ?? 0, lo0 = h.sillGap ?? 0.05, up = h.header ?? 0.9, frame = h.frame ?? [PAINT, white];
  const back = { q0: 0, q: 0.86, k0: 0.07, k1: 0.93, hex: TINT, edge: true, ...h.back };
  // side windows as [from, to, kind, cuts]; from a distance the posts melt into the glass. The roof uses the same cuts,
  // so the two always meet along the rail.
  const bays = []; let from = 0;
  for (const [to, kind] of h.bays) { const last = bays[bays.length - 1]; if (lod && last && 'bgt'.includes(kind) && 'gt'.includes(last[2])) last[1] = to; else bays.push([from, to, kind]); from = to; }
  for (const b of bays) b.push(sorted([...seq(near ? Math.max(1, Math.round((b[1] - b[0]) * ('gt'.includes(b[2]) ? 5 : 3))) : 1, b[0], b[1]), ...(h.cuts ?? []).filter((u) => u > b[0] && u < b[1])]));
  B.shell = true;
  for (const s of sides) {
    const ctr = [-5 * s, 1, 0], flip = [9 * s, 1, 0];
    const lo = (u) => Math.min(up - 0.05, lo0 + kick * ease((u - 0.55) / 0.45)), row = (u, j) => [0, lo(u), mix(lo(u), up, 0.5), up, 1][j];
    for (const [u0, u1, kind, us] of bays) {
      const glass = kind === 'g' || kind === 't', P = (u, j) => G.pane(u, row(u, j), s);
      if (glass) {
        grid(B, ...(lod === 2 ? [PAINT, white] : h.beltTrim ?? [TRIM, gloss]), ctr, us, [0, 1], P);
        grid(B, ...glassy(kind === 't' ? TINT : SIDE), ctr, us, near ? [1, 2, 3] : [1, 3], P);
        grid(B, ...frame, ctr, us, [3, 4], P);
      } else {
        const post = kind === 'b' ? [TRIM, h.post ?? gloss] : kind === 'v' && h.vinyl ? [TRIM, h.vinyl] : [PAINT, white];
        if (lod === 2) { grid(B, ...post, ctr, us, [0, 4], P); continue; }
        grid(B, ...post, ctr, us, near ? [0, 1, 2, 3] : [0, 1, 3], P); grid(B, ...(kind === 'b' ? frame : post), ctr, us, [3, 4], P);
        if (near) grid(B, TRIM, inner, flip, [u0, u1], [1, 3], (u, j) => G.pane(u, row(u, j), s, -0.03)); // the far pillar as seen through the car
      }
    }
    // the two screens: glass, a printed border, painted pillars
    for (const end of h.noBack ? [1] : [1, -1]) {
      const F = end > 0 ? G.front : G.back, b = end > 0 ? { q0: 0, q: h.screenQ ?? 0.915, k0: 0.05, k1: 0.95, hex: SCREEN, edge: true } : back;
      const qs = near ? sorted([0, b.q0, mix(b.q0, b.q, 0.36), mix(b.q0, b.q, 0.7), b.q, b.edge ? Math.min(0.985, b.q + 0.028) : b.q, 1]) : lod === 1 ? sorted([0, b.q0, mix(b.q0, b.q, 0.6), b.q, 1]) : sorted([0, b.q0, b.q, 1]);
      const ks = near ? sorted([0, b.k0, mix(b.k0, b.k1, 0.35), mix(b.k0, b.k1, 0.7), b.k1, 1]) : sorted([0, b.k0, b.k1, 1]), cc = [0, 0.6, end > 0 ? G.front(0, 0)[2] - 6 : G.back(0, 0)[2] + 6];
      for (let i = 1; i < qs.length; i++) for (let j = 1; j < ks.length; j++) {
        const q = (qs[i] + qs[i - 1]) / 2, k = (ks[j] + ks[j - 1]) / 2, inQ = q > b.q0 && q < b.q, inK = k > b.k0 && k < b.k1, border = b.edge && q < b.q + 0.028 && !(inQ && inK);
        const m = inQ && inK ? glassy(b.hex) : border && near ? [GLASS, FRIT] : border && !lod ? [TRIM, black] : border && lod === 1 ? [TRIM, black] : end < 0 && b.trim ? b.trim : [PAINT, white];
        grid(B, ...m, cc, [qs[i - 1], qs[i]], [ks[j - 1], ks[j]], (a, e) => F(a, e, s));
      }
      if (near) grid(B, TRIM, inner, [0, 1, end * 50], [b.q, 1], 2, (q, k) => { const p = F(q, k, s); return [p[0] - s * 0.012, p[1], p[2] - end * 0.03]; });
    }
    if (!h.open) {
      const js = bays.length ? sorted(bays.flatMap((b) => b[3]).map((u) => 1 - u)) : [0, 1], qs = near ? [0, 0.35, 0.65, 0.85, 0.95, 1] : lod === 1 ? [0, 0.6, 1] : [0, 1], sun = h.sunroof;
      const panel = h.vinyl && [TRIM, h.vinyl];
      for (let i = 1; i < qs.length; i++) for (let j = 1; j < js.length; j++) {
        const q = (qs[i] + qs[i - 1]) / 2, k = (js[j] + js[j - 1]) / 2, m = sun && q < 0.7 && k > sun[0] && k < sun[1] ? (lod ? [TRIM, 0x10141a] : [GLASS, SMOKE]) : panel && q < 0.9 ? panel : [PAINT, white];
        grid(B, ...m, [0, -4, 0], [js[j - 1], js[j]], [qs[i - 1], qs[i]], (a, e) => G.roof(a, e, s));
      }
      if (near) grid(B, TRIM, 0x3a3c40, [0, 9, 0], [0.02, 0.5, 0.98], [0, 0.7, 0.985], (a, e) => G.roof(a, e, s, -0.03)); // headlining
    }
    if (near) {
      if (h.beltLine) ribbon(B, ...h.beltLine, (u, k) => G.pane(u, k, s, 0.005), seq(9, 0.03, h.lineEnd ?? 0.97).map((u) => [u, Math.min(up, lo(u) * 0.62)]), 0.018 / 0.45, ctr);
      if (h.beltLine && h.fullLine) ribbon(B, ...h.beltLine, (u, k) => G.pane(u, k, s, 0.005), seq(8, 0.06, h.lineEnd ?? 0.97).map((u) => [u, up + 0.015]), 0.012 / 0.45, ctr);
    }
  }
  B.shell = false;
}

// ---------------------------------------------------------------- the cabin

function cabin(B, Q, G) {
  const { c, T, edge, D } = Q, h = c.cab, open = h.open, roofY = G.top((h.f1 + h.r1) / 2), seat = c.seat ?? {}, cloth = seat.hex ?? 0x24262d;
  const eye = seat.eye ?? roofY - 0.2, zs = seat.z ?? h.f1 - 0.32, x = seat.x ?? c.hw * 0.4, base = eye - 0.62;
  const back = seat.back ?? h.r1 + 0.05, floorY = open ? base - 0.02 : Math.min(T(zs), T(h.a0)) - 0.09, z0 = h.r0[0] + 0.05;
  // the inside of the car up to the window line; an open car has real door cards and a floor instead
  if (open) {
    for (const s of sides) grid(B, TRIM, cloth, [s * 9, 1, 0], seq(5, h.c0, h.a0), [0, 1], (z, k) => [s * (edge(z) - (k ? 0.025 : 0.06)), k ? T(z) - 0.002 : floorY, z]);
    grid(B, TRIM, 0x14151a, [0, -4, 0], [-edge(0) + 0.06, edge(0) - 0.06], [h.c0, h.a0], (X0, z) => [X0, floorY, z]);
    for (const s of sides) grid(B, PAINT, white, [0, -4, 0], seq(5, h.c0, h.a0), 1, (z, k) => [s * (edge(z) - 0.028 * k), T(z) + 0.001, z]);
  } else grid(B, TRIM, 0x121317, [0, -4, 0], seq(4, h.c0, h.a0), [-1, 1], (z, u) => [u * (edge(z) - 0.025), Math.min(floorY, T(z) - 0.03), z]);
  // dashboard: a hump across the car with a binnacle, and a parcel shelf under the rear screen
  const dy = D(h.f0[0]) - 0.03, dz = h.f0[0] - 0.12;
  grid(B, TRIM, satin, [0, dy - 0.4, dz], [-1, -0.5, 0, 0.5, 1], [0, 1, 2, 3], (u, k) => [u * (edge(h.a0) - 0.05), dy - [0.02, 0, 0.03, 0.3][k], dz - [-0.1, 0.28, 0.44, 0.46][k] - 0.2 * u * u * (k < 1 ? 1 : 0.35)]);
  if (h.shelfY !== null && !open && !c.bed) grid(B, TRIM, 0x1b1c22, [0, -4, 0], [-1, 1], 1, (u, k) => [u * (edge(h.c0) - 0.06), h.r0[1] - 0.03, mix(z0, Math.max(z0 + 0.15, h.r1 - 0.25), k)]);
  const wheelZ = zs + 0.36;
  rail(B, TRIM, black, seq(9, 0, tau).map((a) => [x + 0.175 * Math.cos(a), eye - 0.29 + 0.16 * Math.sin(a), wheelZ + 0.05 * Math.sin(a)]), 0.014, 4);
  for (const s of sides) {
    crate(B, TRIM, cloth, [s * x, base + 0.24, zs - 0.21], [0.45, 0.62, 0.13], 0.045, [0.82, 0.8], -0.16);
    crate(B, TRIM, cloth, [s * x, eye - 0.01, zs - 0.31], [0.25, 0.17, 0.09], 0.035);
  }
  if (back !== null && zs - back > 0.75) { // rear bench
    const bz = Math.max(back, zs - 1.02), bw = Math.min(edge(bz) - 0.1, G.wide(h.r1) + 0.02);
    crate(B, TRIM, cloth, [0, base + 0.22, bz - 0.06], [bw * 2, 0.56, 0.14], 0.05, [0.9, 0.8], -0.12);
    for (const u of [-0.62, 0.62]) crate(B, TRIM, cloth, [u * bw, base + 0.54, bz - 0.14], [0.24, 0.14, 0.08], 0.03);
    if (seat.child) occupant(B, -bw * 0.6, eye - 0.1, bz + 0.09, 0.25, seat.child, false);
  }
  occupant(B, x, eye, zs, 0.33, seat.driver ?? 0, false);
  if (seat.mate != null) occupant(B, -x, eye - 0.03, zs - 0.02, 0.2, seat.mate, false);
  if (!open) crate(B, TRIM, black, [0, G.front(0, 0.86)[1], G.front(0, 0.86)[2] - 0.07], [0.2, 0.05, 0.025], 0.012); // rear-view mirror
}

// ---------------------------------------------------------------- tools for lamps, grilles, seams

/** The drawing kit for one end of the car. Quads are [inner bottom, outer bottom, outer top, inner top] in [x, y]. */
function kitFor(B, lit, E) {
  const { lod, ctr, on, dir } = E, K = { E, B, lit, lod, dir };
  const cuts = (q, step, most) => { const w = Math.max(Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), Math.hypot(q[2][0] - q[3][0], q[2][1] - q[3][1])); return Math.min(most, Math.max(1, Math.ceil(w / step))); };
  const inside = (q, u, k) => lerp2(lerp2(q[0], q[1], u), lerp2(q[3], q[2], u), k);
  K.within = inside;
  // where a panel turns the corner it needs extra cuts, or the body would show through its chords
  const bend = (q, n) => {
    if (lod) return n;
    const y = (q[1][1] + q[2][1]) / 2, edge = E.X(E.z0, y), a = (q[0][0] + q[3][0]) / 2, b = (q[1][0] + q[2][0]) / 2;
    return b < edge * 0.9 ? n : sorted([...seq(n), ...[0.9, 0.955, 0.985, 1, 1.03].map((k) => (edge * k - a) / (b - a)).filter((u) => u > 0.02 && u < 0.98)]);
  };
  // from a distance a panel is cut exactly where the bumper behind it is, so the two never cross
  const ks = seq(E.N).map((u) => Math.sin((u * Math.PI) / 2) ** (2 / E.n));
  const along = (q) => { const w = E.X(E.z0, (q[0][1] + q[2][1]) / 2), a = (q[0][0] + q[3][0]) / 2, b = (q[1][0] + q[2][0]) / 2; return sorted([0, 1, ...ks.map((k) => (k * w - a) / (b - a)).filter((u) => u > 0.06 && u < 0.94)]); };
  /** Fill a quad on both sides of the car. */
  K.fill = (slot, hex, q, d = 0.006, nv = Math.min(5, Math.ceil(Math.max(Math.abs(q[3][1] - q[0][1]), Math.abs(q[2][1] - q[1][1])) / 0.065))) => {
    const tiny = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) * Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]);
    if (lod === 2 && tiny < 0.02 || lod === 1 && tiny < 0.004) return;
    if (lod && hex === REDLENS) return K.light(0xa80f1e, q, 0); // from a distance the whole lamp glows
    const nu = lod ? along(q) : bend(q, cuts(q, 0.11, 8));
    for (const s of sides) grid(B, slot, hex, ctr, nu, lod ? 1 : nv, (u, k) => { const [x, y] = inside(q, u, k); return on(s * x, y, d + [0, 0.006, 0.03][lod]); });
  };
  K.light = (hex, q, d = 0.012) => {
    const w = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), t = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]);
    if (lod === 2 && w * t < 0.0055 || lod === 1 && w * t < 0.0012) return;
    for (const s of sides) grid(lit, PAINT, hex, ctr, lod ? along(q) : bend(q, cuts(q, 0.12, 6)), lod ? 1 : Math.min(4, Math.ceil(t / 0.09)), (u, k) => { const [x, y] = inside(q, u, k); return on(s * x, y, d + [0, 0.014, 0.055][lod]); });
  };
  /** A bar of light inside a lamp, in lamp coordinates. */
  K.bar = (hex, q, u0, u1, k0, k1, d = 0.012) => K.light(hex, [inside(q, u0, k0), inside(q, u1, k0), inside(q, u1, k1), inside(q, u0, k1)], d);
  K.part = (slot, hex, q, u0, u1, k0, k1, d = 0.009) => { if (!lod) K.fill(slot, hex, [inside(q, u0, k0), inside(q, u1, k0), inside(q, u1, k1), inside(q, u0, k1)], d); };
  K.line = (slot, hex, path, w = 0.007, d = 0.004, both = true) => {
    if (lod) return;
    const p = fine(path, 0.17).flatMap((q, i, a) => (i && q[0] > E.hw * 0.7 && q[0] - a[i - 1][0] > 0.05 ? [lerp2(a[i - 1], q, 0.5), q] : [q])); // closer together round the corner
    for (const s of both ? sides : [1]) ribbon(B, slot, hex, (x, y) => on(s * x, y, d + 0.001), p, w, ctr);
  };
  K.ring = (slot, hex, path, w = 0.012, d = 0.008, both = true) => { if (!lod) for (const s of both ? sides : [1]) ribbon(B, slot, hex, (x, y) => on(s * x, y, d), path, w, ctr, true); };
  K.disc = (T, slot, hex, x, y, r, d = 0.01, n = 10, both = true) => {
    if (lod === 2 && r < 0.06 || lod === 1 && r < 0.03) return;
    const col = new THREE.Color(hex), m = lod ? 6 : n;
    for (const s of both ? sides : [1]) { const o = on(s * x, y, d + [0, 0.014, 0.065][lod]), P = (i) => { const a = (i / m) * tau; return on(s * x + r * Math.cos(a), y + r * Math.sin(a), d + [0, 0.014, 0.065][lod]); }; for (let i = 0; i < m; i++) T.quad(o, P(i), P(i + 1), o, col, ctr, slot); }
  };
  /** A round lamp: chrome bowl, dark ring, bright middle. */
  K.eye = (x, y, r, hex = ice, d = 0.008) => { K.disc(B, METAL, 0xaab2bc, x, y, r, d); if (!lod) K.disc(B, TRIM, black, x, y, r * 0.78, d + 0.003); K.disc(lit, PAINT, hex, x, y, r * (lod ? 0.9 : 0.55), d + 0.006, 8); };
  /** Bars across a quad: n of them, level ('h') or upright ('v'), t = share of the pitch that is bar. */
  K.bars = (slot, hex, q, n, way = 'h', t = 0.4, d = 0.016) => { if (!lod) for (let i = 0; i < n; i++) { const a = (i + 0.5 - t / 2) / n, b = (i + 0.5 + t / 2) / n; way === 'h' ? K.fill(slot, hex, [inside(q, 0, a), inside(q, 1, a), inside(q, 1, b), inside(q, 0, b)], d) : K.fill(slot, hex, [inside(q, a, 0), inside(q, b, 0), inside(q, b, 1), inside(q, a, 1)], d); } };
  K.text = (slot, hex, word, x, y, size, weight = size * 0.17, d = 0.016, wide = 0.72) => { if (!lod) letters(B, slot, hex, word, size, weight, (r, u) => on(x + dir * r, y + u, d), ctr, wide); };
  K.pod = (slot, hex, x, y, size, d = 0) => { if (!lod) for (const s of sides) pod(B, slot, hex, on(s * x, y, d), size, 8, 0.8); };
  /** Number plate in its recess. */
  K.plate = (y, word = 'KEY 305', w = 0.17, h = 0.075, recess = true) => {
    if (recess && lod < 2) K.fill(TRIM, black, [[0, y - h - 0.022], [w + 0.05, y - h - 0.022], [w + 0.03, y + h + 0.03], [0, y + h + 0.03]], 0.005);
    if (lod) return K.fill(TRIM, 0x9fa3a0, [[0, y - h], [w, y - h], [w, y + h], [0, y + h]], 0.012);
    const p = on(0, y, 0.012), z = p[2] + dir * 0.004, map = (r, u) => [dir * r, y + u, z + dir * 0.003];
    B.box(0, y, z - dir * 0.004, w * 2, h * 2, 0.012, plate, TRIM);
    grid(B, TRIM, 0xf08a5c, ctr, [-w, w], [h - 0.028, h - 0.004], (x, u) => map(x, u));
    const size = h * 0.86; letters(B, TRIM, 0x1d5a4c, word, size, 0.0125, (r, u) => map(r, u - 0.01), ctr, Math.min(0.56, (w * 1.8 / size - 0.3 * (word.length - 1)) / word.length));
  };
  /** A small round maker's badge (made up). */
  K.badge = (y, r = 0.045) => { if (lod) return; K.disc(B, METAL, chrome, 0, y, r, 0.012, 10, false); K.disc(B, TRIM, 0x14233c, 0, y, r * 0.76, 0.0145, 10, false); for (const s of sides) K.fill(METAL, chrome, [[0, y - r * 0.5], [r * 0.14, y - r * 0.5], [r * 0.5, y + r * 0.4], [r * 0.28, y + r * 0.4]], 0.017); };
  /** Exhaust tips. */
  K.pipes = (xs, y, r = 0.036, flat = 1) => { if (!lod) for (const x of xs) for (const s of sides) { const z = on(x, y)[2]; for (const [sl, hex, p, ct] of [[METAL, chrome, [[r, 0.12], [r, -0.012], [r * 0.82, -0.014]], 0], [TRIM, black, [[r * 0.82, -0.014], [r * 0.8, 0.09]], -9]]) for (let i = 1; i < p.length; i++) grid(B, sl, hex, [s * x, y, z + (ct || 0.05)], seq(9, 0, tau), [i - 1, i], (a, k) => [s * x + Math.cos(a) * p[k][0] * flat, y + Math.sin(a) * p[k][0], z + p[k][1]]); if (x === 0) break; } };
  return K;
}

/** Seams, handles and trim on the doors. */
function flankKit(B, Q) {
  const { c, lod, side, S, T, deckX } = Q, F = {};
  F.line = (path, w = 0.008, hex = black, slot = TRIM, d = 0.0035) => { if (!lod) for (const s of sides) ribbon(B, slot, hex, (z, y) => side(z, y, s, d), fine(path, 0.3), w, [-4 * s, 0.4, 0]); };
  F.panel = (slot, hex, z0, z1, y0, y1, d = 0.008, n = 4, nv = 1, only = 0) => {
    if (lod === 2 && Math.abs(z1 - z0) < 0.8) return;
    const f = typeof y0 === 'function' ? y0 : () => y0, g = typeof y1 === 'function' ? y1 : () => y1;
    for (const s of only ? [only] : sides) grid(B, slot, hex, [-4 * s, 0.4, 0], seq(lod ? Math.min(2, n) : n, z0, z1), lod ? 1 : nv, (z, k) => side(z, mix(f(z), g(z), k), s, d + (lod ? 0.006 : 0)));
  };
  /** A door: rear edge, front edge (z at the belt), how far the rear edge sweeps round the arch, sill height. */
  F.door = (z0, z1, bend = 0, y0 = null, handle = {}) => {
    if (lod) return;
    const lowY = (z) => y0 ?? Q.low(z) + 0.015, back = (k) => z0 + bend * ease((0.62 - k) / 0.6), up = (z, k) => mix(lowY(z), T(z) - 0.004, k);
    F.line([...seq(7, 1, 0).map((k) => [back(k), up(back(k), k)]), ...seq(3, back(0), z1).slice(1).map((z) => [z, lowY(z)]), ...seq(5, 0, 1).slice(1).map((k) => [z1 - 0.012 * (1 - k), up(z1, k)])]);
    if (handle === null) return;
    const zh = z0 + (handle.at ?? 0.12), y = S(zh) + (handle.y ?? -0.055), len = handle.len ?? 0.09;
    for (const s of sides) {
      grid(B, TRIM, black, [-4 * s, 0.4, 0], [zh - len * 0.7, zh + len * 0.7], [y - 0.022, y + 0.016], (z, v) => side(z, v, s, 0.002));
      const p = side(zh, y, s, 0.016);
      crate(B, handle.metal ? METAL : handle.dark ? TRIM : PAINT, handle.metal ? chrome : handle.dark ? satin : white, p, [0.026, 0.026, len * 2], 0.009);
    }
  };
  F.deckLine = (path, w = 0.008, d = 0.006) => { if (!lod) for (const s of sides) ribbon(B, TRIM, black, (z, x) => deckX(z, s * x, d), fine(path, 0.13), w, [0, -4, 0]); };
  F.mirror = (z, { y = 0.075, size = [0.062, 0.05, 0.07], hex = null, slot = PAINT, stalk = true, square = false } = {}) => {
    const mx = c.hw - 0.004 - size[0], y0 = T(z), my = y0 + y;
    for (const s of sides) {
      if (lod) { if (lod < 2) B.box(s * mx, my, z, size[0] * 2, size[1] * 2, size[2] * 1.4, hex ?? white, slot); continue; }
      if (stalk) B.hexa([[s * (Q.edge(z) - 0.03), y0 - 0.02, z - 0.035], [s * (mx + 0.03), my - size[1] * 0.9, z - 0.025], [s * (mx + 0.03), my - size[1] * 0.9, z + 0.03], [s * (Q.edge(z) - 0.03), y0 - 0.02, z + 0.06], [s * (Q.edge(z) - 0.035), y0 + 0.02, z - 0.035], [s * (mx + 0.02), my - size[1] * 0.5, z - 0.025], [s * (mx + 0.02), my - size[1] * 0.5, z + 0.03], [s * (Q.edge(z) - 0.035), y0 + 0.03, z + 0.06]], gloss, TRIM);
      square ? crate(B, slot, hex ?? white, [s * mx, my, z], size.map((v) => v * 2), 0.014) : pod(B, slot, hex ?? white, [s * mx, my, z], size, 9, 0.62, 0.006);
      grid(B, TRIM, black, [s * mx, my, z + 5], [-1, 1], [-1, 1], (u, v) => [s * mx + u * size[0] * 0.86, my + v * size[1] * 0.84, z - size[2] * (square ? 1.02 : 0.93)]);
      grid(B, METAL, 0x9fb0c2, [s * mx, my, z + 5], [-1, 1], [-1, 1], (u, v) => [s * mx + u * size[0] * 0.76, my + v * size[1] * 0.72, z - size[2] * (square ? 1.02 : 0.93) - 0.003]);
    }
  };
  F.top = T;
  return F;
}

// ---------------------------------------------------------------- wheels

/**
 * One wheel, outer face +x, all in one batch: tyre, rim, brake disc behind real spokes, hub.
 *   w: { r, width, rim (share of the radius), type 'alloy' | 'steel' | 'cap' | 'truck' | 'dish', n spokes, hex, twin, white (wall) }
 */
function wheelInto(B, w, lod) {
  const { r, width, type = 'alloy', hex = 0xb9bfc8 } = w, f = width / 2, R = r * (w.rim ?? 0.68), n = [w.cut ?? 22, 10, 6][lod], S = TRIM;
  const ring = (prof, h, m = n) => { for (let i = 1; i < prof.length; i++) { const [a, b] = [prof[i - 1], prof[i]], flat = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) * 1.2, cx = flat ? (a[1] + b[1]) / 2 - (a[1] <= -f + 0.001 && b[1] <= -f + 0.001 ? -3 : 3) : (a[1] + b[1]) / 2; grid(B, S, h, [cx, 0, 0], seq(m, 0, tau), [0, 1], (t, k) => { const [q, x] = prof[i - 1 + k]; return [x, q * Math.cos(t), q * Math.sin(t)]; }); } };
  if (lod === 2) { ring([[r, -f], [r, f]], rubber); ring([[r, f], [0, f]], rubber); ring([[R, f + 0.01], [0, f + 0.01]], hex); return; }
  if (lod) { // the middle of a spoked wheel reads as half metal, half shadow
    ring([[r, -f + 0.03], [r, f - 0.02], [R, f]], rubber); if (w.white) ring([[r * 0.93, f + 0.006], [r * 0.79, f + 0.007]], 0xe8e6dd);
    ring([[R, f + 0.002], [R * 0.86, f - 0.006]], w.lip ?? hex); ring([[R * 0.86, f - 0.02], [0, f - 0.02]], ['alloy', 'dish'].includes(type) ? new THREE.Color(w.face ?? hex).lerp(new THREE.Color(black), 0.5).getHex() : hex); return;
  }
  ring([...(w.both ? [] : [[r * 0.12, -f], [r * 0.96, -f]]), [r, -f + 0.03], [r, f - 0.03], [r * 0.955, f - 0.006], [r * 0.86, f], [R, f - 0.004]], rubber);
  if (w.white) ring([[r * 0.93, f + 0.002], [r * 0.79, f + 0.003]], 0xe8e6dd);
  const back = (h) => [h, f - 0.1];
  if (type === 'alloy') {
    ring([[R, f - 0.003], [R * 0.975, f + 0.003], [R * 0.93, f - 0.002]], w.lip ?? hex);
    ring([[R * 0.93, f - 0.002], [R * 0.9, f - 0.1]], 0x2e3138);
    ring([back(R * 0.9), back(0)], 0x0b0c0f);
    ring([[R * 0.78, f - 0.075], [R * 0.42, f - 0.075]], 0x8c9198, 18); // brake disc
    ring([[R * 0.42, f - 0.075], [R * 0.36, f - 0.05], [0, f - 0.05]], 0x3a3d45, 10);
    const N = w.n ?? 5, sw = w.sw ?? 0.05, tilt = w.tilt ?? 0, legs = w.twin ? [-w.twin, w.twin] : [0];
    for (let i = 0; i < N; i++) for (const g of legs) {
      const a0 = (i / N) * tau + g * 0.35, a1 = (i / N) * tau + g + tilt, P = (u, v, x) => { const a = mix(a0, a1, u), q = R * mix(0.2, 0.955, u), t = v * mix(sw * (w.root ?? 1), sw * (w.tip ?? 0.72), u) * (w.twin ? 0.62 : 1); return [x - 0.012 * Math.sin(u * Math.PI), q * Math.cos(a) - t * Math.sin(a), q * Math.sin(a) + t * Math.cos(a)]; };
      const cc = P(0.5, 0, f - 0.03), us = [0, 0.5, 1];
      grid(B, S, w.face ?? hex, [-9, 0, 0], us, [-0.72, 0.72], (u, v) => P(u, v, f - 0.004));
      for (const v of sides) { grid(B, S, hex, cc, us, 1, (u, k) => P(u, v * mix(0.72, 1, k), f - 0.004 - 0.008 * k)); grid(B, S, 0x3b3f47, cc, us, 1, (u, k) => P(u, v, f - 0.012 - 0.04 * k)); }
    }
    ring([[R * 0.27, f - 0.03], [R * 0.24, f - 0.002], [R * 0.13, f + 0.002]], hex, 12); ring([[R * 0.13, f + 0.002], [0, f + 0.003]], w.capHex ?? 0x1a1d23, 10);
  } else if (type === 'steel') { // pressed steel with round holes, or a plastic trim over it
    ring([[R, f - 0.002], [R * 0.93, f - 0.004], [R * 0.86, f - 0.03], [R * 0.6, f - 0.018], [R * 0.3, f - 0.022]], hex);
    ring([[R * 0.3, f - 0.022], [R * 0.24, f + 0.006], [0, f + 0.01]], w.capHex ?? hex, 14);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * tau, q = R * 0.73, C = [f - 0.0215, q * Math.cos(a), q * Math.sin(a)]; for (let j = 0; j < 6; j++) { const P = (k) => { const e = (k / 6) * tau; return [C[0], C[1] + 0.024 * Math.cos(e), C[2] + 0.024 * Math.sin(e)]; }; B.quad(C, P(j), P(j + 1), C, new THREE.Color(black), [-9, 0, 0], S); } }
  } else if (type === 'cap') { // a full wheel trim with slots
    ring([[R, f - 0.001], [R * 0.95, f + 0.003], [R * 0.6, f + 0.004], [0, f + 0.008]], hex);
    const N = w.n ?? 9; for (let i = 0; i < N; i++) { const a = (i / N) * tau; grid(B, S, 0x17191e, [-9, 0, 0], [0.5, 0.88], [-1, 1], (u, v) => [f + 0.0062, R * u * Math.cos(a + v * 0.13 * (0.6 + u * 0.4)), R * u * Math.sin(a + v * 0.13 * (0.6 + u * 0.4))]); }
    ring([[R * 0.2, f + 0.0085], [0, f + 0.012]], w.capHex ?? 0x22252c, 10);
  } else if (type === 'dish') { // deep polished lip with a gold or grey mesh middle, as the eighties liked it
    ring([[R, f - 0.002], [R * 0.97, f + 0.003], [R * 0.93, f - 0.002], [R * 0.76, f - 0.06]], w.lip ?? 0xdfe3e8);
    ring([[R * 0.76, f - 0.06], [0, f - 0.052]], 0x14161b);
    const N = w.n ?? 12; for (let i = 0; i < N; i++) for (const g of sides) { const a = (i / N) * tau; grid(B, S, hex, [-9, 0, 0], [0.12, 0.78], [-1, 1], (u, v) => { const b = a + g * (u - 0.12) * 0.62, t = v * 0.008; return [f - 0.045 + 0.012 * (1 - u), R * u * Math.cos(b) - t * Math.sin(b), R * u * Math.sin(b) + t * Math.cos(b)]; }); }
    ring([[R * 0.2, f - 0.05], [R * 0.17, f - 0.024], [0, f - 0.02]], hex, 10);
  } else { // truck: a deep steel dish with hand holes and a big hub
    const d = w.rear ? 1 : 0;
    ring([[R, f - 0.004], [R * 0.95, f + 0.004], [R * 0.88, f - 0.03]], hex);
    ring([[R * 0.88, f - 0.03], [R * 0.62, f - 0.06 - 0.03 * d], [R * 0.36, f - 0.05]], w.dish ?? hex);
    ring([[R * 0.36, f - 0.05], [R * 0.32, f + 0.004], [R * 0.2, f + 0.01], [0, f + 0.012]], w.capHex ?? 0x8f96a0, 14);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * tau, q = R * 0.74; grid(B, S, black, [-9, 0, 0], [-1, 1], [-1, 1], (u, v) => [f - 0.045 + u * 0.004, (q + u * 0.024) * Math.cos(a) - v * 0.03 * Math.sin(a), (q + u * 0.024) * Math.sin(a) + v * 0.03 * Math.cos(a)]); }
  }
}

// ---------------------------------------------------------------- one car, any level of detail

/** Sum of the slots as one mesh for the lower levels. Alpha says what a corner is: 1 paint (takes the instance colour),
 * 0.5 matt (tyres, plastic, liveries), 0 shiny (glass, chrome). See farMaterial in models.js. */
function fuse(b, angle) {
  const pos = [], nor = [], col = [], idx = [];
  pack(b, angle).forEach((g, slot) => {
    if (!g) return;
    const o = pos.length / 3, { position: p, normal: n, color: k } = g.attributes;
    for (const v of p.array) pos.push(v);
    for (const v of n.array) nor.push(v);
    for (let i = 0; i < k.count; i++) col.push(k.array[i * 3], k.array[i * 3 + 1], k.array[i * 3 + 2], slot === PAINT ? 1 : slot === TRIM ? 0.5 : 0);
    for (const v of g.index.array) idx.push(v + o);
  });
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx); g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}
/** Give the glass its opacity: every pane colour has one (see OPACITY). */
function glaze(g) {
  if (!g) return g;
  const src = g.attributes.color, out = new Float32Array(src.count * 4), keys = OPACITY.map(([h, a]) => [new THREE.Color(h), a]);
  for (let i = 0; i < src.count; i++) {
    const r = src.array[i * 3], v = src.array[i * 3 + 1], b = src.array[i * 3 + 2];
    let best = 9, a = 1;
    for (const [k, o] of keys) { const d = Math.abs(k.r - r) + Math.abs(k.g - v) + Math.abs(k.b - b); if (d < best) { best = d; a = o; } }
    out.set([r, v, b, a], i * 4);
  }
  g.setAttribute('color', new THREE.BufferAttribute(out, 4));
  return g;
}

function car(c, lod, kit, into = null) { // into = { B, lit, stop } to build a cab in the frame of a bigger vehicle
  const { B, lit, stop } = into ?? { B: new kit.Builder(), lit: new kit.Builder(), stop: new kit.Builder() }, Q = surfaces(c, lod), G = glasshouse(Q);
  shell(B, Q);
  const N = face(Q, 1), A = face(Q, -1);
  bumper(B, N); if (lod < 2 || !c.cabOnly) bumper(B, A);
  greenhouse(B, Q, G);
  if (!lod) (c.inside ?? cabin)(B, Q, G);
  const D = flankKit(B, Q), K = kitFor(B, lit, N), T = kitFor(B, stop, A), all = { B, lit, stop, Q, G, D, K, T, lod, c };
  c.front(K, all); c.rear(T, all); c.flanks?.(D, all);
  const w = { r: c.r, width: 0.2, ...c.wheel }, at = [];
  [...c.ax].reverse().forEach((z, i) => { for (const s of sides) at.push([s * (Q.plan(z) - (c.tuck ?? 0.022) - w.width / 2), c.r, z, i === 0]); });
  return { B, lit, stop, at, w, lamp: N.on(...c.lamp), tailLamp: A.on(...c.tailLamp) };
}

// ---------------------------------------------------------------- the fleet: saloons

const SEDAN = {
  hl: 2.35, hw: 0.89, clear: 0.15, r: 0.325, ax: [-1.36, 1.4], low: 0.27, flare: 0.008,
  plan: [[-2.05, 0.826], [-1.36, 0.862], [0, 0.858], [1.4, 0.862], [1.95, 0.832]],
  shoulder: [[-2.05, 0.885], [-1.36, 0.88], [0, 0.835], [1.4, 0.785], [1.95, 0.735]],
  belt: [[-2.05, 0.985], [-1.5, 0.985], [-0.3, 0.94], [0.8, 0.905], [1.4, 0.865], [1.95, 0.785]],
  deck: [[-2.05, 1.03], [-1.6, 1.045], [1, 0.965], [1.5, 0.92], [1.95, 0.825]],
  nose: { len: 0.4, n: 2.7, lead: 0.715, prof: [[0.15, 0.86], [0.26, 0.965], [0.42, 1], [0.56, 0.985], [0.66, 0.955], [0.72, 0.9]] },
  tail: { len: 0.3, n: 3.2, lead: 0.98, low: 0.36, prof: [[0.15, 0.8], [0.3, 0.95], [0.5, 1], [0.66, 0.985], [0.74, 0.935], [0.9, 0.93], [0.98, 0.965]] },
  cab: { a0: 0.8, a1: 0.02, c0: -1.55, c1: -0.88, f0: [1.08, 0.955], f1: 0.16, r0: [-1.78, 1.035], r1: -1, top: [[-1, 1.345], [-0.35, 1.43], [0.2, 1.4]], wide: [[-1, 0.545], [-0.3, 0.585], [0.1, 0.575]],
    bays: [[0.065, 'p'], [0.47, 'g'], [0.53, 'b'], [0.86, 'g'], [1, 'p']], kick: 0.05, beltLine: [METAL, 0xb4bbc4], lineEnd: 0.86, back: { hex: SIDE } },
  wheel: { width: 0.21, n: 5, twin: 0.2, hex: 0xaab0ba }, seat: { driver: 0, z: -0.06 },
  lamp: [0.63, 0.67], tailLamp: [0.62, 0.83],
  front(K) {
    const q = [[0.42, 0.635], [0.8, 0.655], [0.805, 0.71], [0.46, 0.69]], g = [[0, 0.3], [0.5, 0.3], [0.58, 0.5], [0, 0.52]];
    K.fill(TRIM, black, [[0, 0.64], [0.43, 0.635], [0.46, 0.688], [0, 0.692]], 0.004); K.bars(METAL, 0x7c838d, [[0.07, 0.65], [0.4, 0.645], [0.42, 0.68], [0.08, 0.684]], 2, 'h', 0.2, 0.01);
    K.fill(TRIM, black, g, 0.004); K.bars(TRIM, 0x33373f, g, 5, 'h', 0.3, 0.012); K.ring(TRIM, gloss, [...g.slice(1, 3), [-0.58, 0.5], [-0.5, 0.3]], 0.02, 0.012, false);
    K.fill(TRIM, black, [[0.64, 0.3], [0.79, 0.33], [0.79, 0.47], [0.7, 0.46]], 0.004); K.line(TRIM, satin, [[0.66, 0.4], [0.79, 0.41]], 0.012, 0.012);
    K.fill(TRIM, 0x14181e, q, 0.006); K.part(METAL, 0x8b95a1, q, 0.1, 0.9, 0.16, 0.6); for (const u of [0.24, 0.45, 0.64]) K.part(TRIM, black, q, u - 0.07, u + 0.07, 0.12, 0.66, 0.011); for (const u of [0.24, 0.45]) K.bar(ice, q, u - 0.035, u + 0.035, 0.22, 0.56, 0.014);
    K.bar(ice, q, 0.03, 0.97, 0.78, 0.93); K.bar(amber, q, 0.8, 0.93, 0.2, 0.6); K.fill(GLASS, LENS, q, 0.019, 1); K.ring(TRIM, black, q, 0.01, 0.008);
    K.badge(0.665, 0.042); K.plate(0.415, 'MAR 82');
    K.line(TRIM, black, [[0, 0.704], [0.45, 0.7], [0.8, 0.716]], 0.008);
  },
  rear(K) {
    const q = [[0.36, 0.785], [0.81, 0.8], [0.82, 0.895], [0.4, 0.88]];
    K.fill(GLASS, REDLENS, q, 0.005, 2); K.bar(red, q, 0.03, 0.98, 0.76, 0.93); K.bar(red, q, 0.9, 0.98, 0.1, 0.76); for (const u of [0.56, 0.66, 0.76]) K.bar(0xe3142a, q, u, u + 0.055, 0.14, 0.62, 0.011); K.part(TRIM, 0xe9d9d2, q, 0.1, 0.36, 0.2, 0.5, 0.01); K.part(TRIM, 0xb8661a, q, 0.38, 0.52, 0.2, 0.5, 0.01);
    K.ring(TRIM, black, q, 0.009, 0.006);
    K.fill(TRIM, gloss, [[0, 0.822], [0.375, 0.82], [0.395, 0.868], [0, 0.872]], 0.005); K.light(red, [[0, 0.845], [0.38, 0.843], [0.385, 0.858], [0, 0.86]], 0.01);
    K.plate(0.675, '3KEY82'); K.badge(0.93, 0.038);
    K.line(TRIM, black, [[0, 0.575], [0.5, 0.575], [0.58, 0.6], [0.6, 0.785]], 0.008); // boot lid
    K.line(TRIM, black, [[0.6, 0.735], [0.83, 0.745]], 0.007); // bumper joint
    K.fill(TRIM, plastic, [[0, 0.2], [0.7, 0.2], [0.76, 0.36], [0, 0.38]], 0.004); for (const x of [0.16, 0.4]) K.fill(TRIM, black, [[x, 0.2], [x + 0.015, 0.2], [x + 0.015, 0.33], [x, 0.33]], 0.02);
    K.light(0xa00d18, [[0.62, 0.405], [0.79, 0.41], [0.79, 0.43], [0.62, 0.425]], 0.006);
    K.pipes([0.5], 0.27, 0.038, 1.5);
  },
  flanks(F, all) {
    const { B, G, lod } = all;
    F.door(-0.36, 0.76, 0); F.door(-1.3, -0.375, 0.4);
    F.line([[1.0, 0.27], [1.02, 0.5], [0.96, 0.7], [0.84, 0.88]], 0.007); F.line([[-1.95, 0.75], [-1.74, 0.745]], 0.006);
    F.deckLine([[0.98, 0.72], [1.5, 0.71], [1.95, 0.64]]); F.deckLine([[-1.72, 0.66], [-2.0, 0.66], [-2.05, 0.62]]);
    F.mirror(0.6);
    if (!lod) { fin(B, G); wipers(B, G); stopLamp(all); }
  },
};
function fin(B, G, slot = PAINT, hex = white, j = 0.07) {
  grid(B, slot, hex, [0, 1.2, G.roof(j, 0)[2] - 0.05], 5, 4, (u, k) => { const g = (k - 0.5) * Math.PI, p = G.roof(j, 0), h = 0.055 * Math.sin(Math.PI * Math.min(1, u * 0.62 + 0.03)) ** 1.4; return [Math.sin(g) * 0.024 * (1 - u) ** 0.5, p[1] - 0.004 - 0.006 * (1 - u) + h * Math.cos(g), p[2] - 0.02 + u * 0.15]; });
}
function wipers(B, G, flip = false) {
  B.shell = true;
  for (const [a, b] of [[0.05, 0.82], [-0.72, -0.02]]) ribbon(B, TRIM, black, (u, k) => G.front(Math.abs(u), k, (flip ? -1 : 1) * (Math.sign(u) || 1), 0.012), seq(4).map((u) => [mix(a, b, u), 0.03 + 0.035 * u * (1 - 0.4 * u)]), 0.028, [0, 0, -9]);
  B.shell = false;
}
/** The high brake lamp, inside the top (or at the foot) of the rear screen. */
function stopLamp({ stop, G }, k = 0.96, w = 0.13, d = 0.004) {
  const at = (u, v) => G.back(Math.abs(u) * w, k + v, Math.sign(u) || 1, d);
  grid(stop, PAINT, red, [0, 0, 9], [-1, 0, 1], [-0.016, 0.016], at);
}

/** A copy of a body with its length, width and height scaled (parts laid on it keep their own size). */
function scaled(c, kz, kx, ky = 1) {
  const f = (list, k) => list.map(([z, v]) => [z * kz, v * k]), h = c.cab, zy = (p) => [p[0] * kz, p[1] * ky];
  return { ...c, hl: c.hl * kz, hw: c.hw * kx, ax: c.ax.map((z) => z * kz), plan: f(c.plan, kx), shoulder: f(c.shoulder, ky), belt: f(c.belt, ky), deck: f(c.deck, ky),
    cab: { ...h, a0: h.a0 * kz, a1: h.a1 * kz, c0: h.c0 * kz, c1: h.c1 * kz, f1: h.f1 * kz, r1: h.r1 * kz, f0: zy(h.f0), r0: zy(h.r0), top: f(h.top, ky), wide: f(h.wide, kx) } };
}
/** A bumper bar standing off the body: across the end, then along the side to z1. sect [[y, out]...] from bottom to top. */
function bar(B, E, sect, slot, hex, z1 = null) {
  if (E.lod === 2) { const out = Math.max(...sect.map((p) => p[1])); sect = [[sect[0][0], out], [sect[sect.length - 1][0], out]]; }
  const { lod, X, side, z0, dir, ctr, n, hw } = E, keep = ([x, y, z]) => [Math.sign(x) * Math.min(Math.abs(x), hw - 0.003), y, z], on = (...a) => keep(E.on(...a)), us = seq([7, 3, 2][lod]).map((u) => Math.sin((u * Math.PI) / 2) ** (2 / n) * 0.999), js = seq(sect.length - 1, 0, sect.length - 1), mid = (sect[0][0] + sect[sect.length - 1][0]) / 2;
  for (const s of sides) {
    grid(B, slot, hex, [0, mid, ctr[2]], us, js, (k, j) => on(s * k * X(z0, sect[j][0]), sect[j][0], sect[j][1]));
    if (z1 !== null) grid(B, slot, hex, [0, mid, z0 - dir * 0.2], lod ? 1 : 3, js, (u, j) => keep(side(mix(z0, z1, u), sect[j][0], s, Math.max(0.002, sect[j][1] * (1 - 0.55 * u)))));
  }
}
/** Rails along the roof: q across (1 = the edge), from j0 to j1 (0 = rear .. 1 = front). */
function roofRails(B, G, lod, { q = 0.9, j0 = 0.1, j1 = 0.92, up = 0.045, slot = METAL, hex = 0x8e959e, r = 0.016 } = {}) {
  if (lod === 2) return;
  for (const s of sides) {
    const pts = seq(lod ? 1 : 6, j0, j1).map((j, i, a) => { const p = G.roof(j, q, s); return [p[0], p[1] + (!lod && (i === 0 || i === a.length - 1) ? 0 : up), p[2]]; });
    rail(B, slot, hex, pts, r, lod ? 3 : 5, 1.3);
  }
}
/** A hatchback's roof spoiler, with the high brake lamp in its edge. */
function lid({ B, stop, G, lod }, { out = 0.16, slot = PAINT, hex = white, fall = 0.02, w = 0.93, thick = 0.03, lamp = true } = {}) {
  const at = (q, k, up) => { const p = G.roof(0.03, Math.abs(q) * w, Math.sign(q) || 1), e = 1 - 0.25 * Math.abs(q) ** 3; return [p[0], p[1] + 0.004 - fall * k + (up ? 0.004 : -thick * k), p[2] - out * k * e]; };
  const qs = lod ? [-1, 0, 1] : seq(8, -1, 1), z = G.roof(0, 0)[2];
  grid(B, slot, hex, [0, -9, z], qs, lod ? 1 : [0, 0.6, 1], (q, k) => at(q, k, 1));
  if (lod < 2) grid(B, TRIM, gloss, [0, 99, z], qs, 1, (q, k) => at(q, k, 0));
  grid(B, slot, hex, [0, 1, z + 5], qs, 1, (q, k) => at(q, 1, k));
  if (!lod) for (const q of sides) grid(B, slot, hex, [0, 1, z], [0, 1], 1, (k, u) => at(q, k, u));
  if (lamp && lod < 2) grid(stop, PAINT, red, [0, 1, z + 5], [-0.24, 0, 0.24], 1, (q, k) => { const a = at(q, 1, 0), b = at(q, 1, 1); return [a[0], mix(a[1], b[1], 0.2 + 0.6 * k), a[2] - 0.004]; });
}
function rearWiper(B, G, to = 0.55) {
  B.shell = true; ribbon(B, TRIM, black, (u, k) => G.back(Math.abs(u), k, Math.sign(u) || 1, 0.014), seq(4).map((u) => [mix(-0.05, to, u), 0.1 + 0.07 * u]), 0.04, [0, 1, 9]); pod(B, TRIM, black, G.back(0.03, 0.09, -1, 0.012), [0.03, 0.022, 0.018], 7); B.shell = false;
}
/** A thin aerial on the front wing or the roof. */
function aerial(B, x, y, z, h = 0.7, lean = -0.12) { rail(B, METAL, 0x6a7078, [[x, y, z], [x, y + h * 0.5, z + lean * 0.45], [x, y + h, z + lean]], 0.0035, 3); }

// The executive saloon: longer bonnet, upright chrome grille, L-shaped lamps.
const EXEC = {
  ...SEDAN, r: 0.335, ax: [-1.37, 1.46], flare: 0.012,
  shoulder: [[-2.05, 0.9], [-1.36, 0.89], [0, 0.85], [1.4, 0.82], [2.05, 0.77]], belt: [[-2.05, 1.0], [-1.5, 1.0], [-0.3, 0.965], [0.6, 0.945], [1.4, 0.905], [2.05, 0.83]], deck: [[-2.05, 1.045], [-1.6, 1.065], [0.85, 1.01], [1.5, 0.975], [2.05, 0.885]],
  nose: { len: 0.3, n: 3.1, lead: 0.79, prof: [[0.15, 0.84], [0.27, 0.97], [0.45, 1], [0.7, 0.985], [0.79, 0.93]] },
  tail: { len: 0.27, n: 3.4, lead: 1.0, low: 0.34, prof: [[0.15, 0.82], [0.3, 0.97], [0.5, 1], [0.7, 0.97], [0.8, 0.95], [1, 0.985]] },
  cab: { ...SEDAN.cab, a0: 0.62, a1: -0.08, c0: -1.5, c1: -0.86, f0: [0.9, 1.0], f1: 0.07, r0: [-1.72, 1.055], r1: -1.0, top: [[-1, 1.375], [-0.38, 1.455], [0.1, 1.43]], bays: [[0.065, 'p'], [0.45, 'g'], [0.505, 'b'], [0.87, 'g'], [1, 'p']], kick: 0.0, fullLine: true, beltLine: [METAL, chrome], sunroof: [0.5, 0.86] },
  wheel: { width: 0.23, n: 10, sw: 0.026, hex: 0x868d97, face: 0xc9ced5, rim: 0.71 }, seat: { driver: 1, z: -0.2, hex: 0x4a3426 }, lamp: [0.68, 0.72], tailLamp: [0.62, 0.86],
  front(K) {
    const g = [[0, 0.42], [0.3, 0.42], [0.37, 0.735], [0, 0.745]], q = [[0.45, 0.655], [0.81, 0.665], [0.81, 0.75], [0.46, 0.745]];
    K.fill(TRIM, black, g, 0.006); K.bars(METAL, 0xa7aeb7, g, 7, 'v', 0.22, 0.016); K.ring(METAL, chrome, [[0.3, 0.41], [0.38, 0.745], [-0.38, 0.745], [-0.3, 0.41]], 0.026, 0.02, false); K.badge(0.66, 0.05);
    K.fill(TRIM, 0x13171d, q, 0.005); K.part(METAL, 0x8e98a3, q, 0.1, 0.95, 0.2, 0.75); for (const u of [0.25, 0.5]) { const [x, y] = K.within(q, u, 0.48); K.eye(x, y, 0.031, ice, 0.012); }
    K.bar(ice, q, 0.03, 0.97, 0.86, 0.97, 0.014); K.bar(ice, q, 0.9, 0.97, 0.1, 0.86, 0.014); K.bar(amber, q, 0.68, 0.84, 0.3, 0.6, 0.013); K.fill(GLASS, LENS, q, 0.022, 1); K.ring(TRIM, black, q, 0.01, 0.008);
    K.fill(TRIM, black, [[0, 0.27], [0.42, 0.27], [0.4, 0.37], [0, 0.37]], 0.006); K.fill(TRIM, black, [[0.5, 0.28], [0.79, 0.3], [0.79, 0.42], [0.56, 0.38]], 0.006); K.line(METAL, chrome, [[0.52, 0.3], [0.8, 0.315]], 0.014, 0.014); K.plate(0.33, 'OCE 71', 0.17, 0.06, false);
    K.line(TRIM, black, [[0.4, 0.775], [0.82, 0.79]], 0.008);
  },
  rear(K) {
    const q = [[0.4, 0.79], [0.815, 0.8], [0.82, 0.92], [0.42, 0.915]];
    K.fill(GLASS, REDLENS, q, 0.005, 2); K.bar(red, q, 0.03, 0.97, 0.8, 0.95); K.bar(red, q, 0.87, 0.97, 0.08, 0.8); K.bar(0xd8101f, q, 0.4, 0.84, 0.3, 0.44, 0.011); K.part(TRIM, 0xe6d8d0, q, 0.05, 0.34, 0.12, 0.34, 0.01); K.part(TRIM, 0xa85a16, q, 0.05, 0.34, 0.42, 0.62, 0.01); K.ring(TRIM, black, q, 0.009, 0.006);
    K.fill(METAL, chrome, [[0, 0.812], [0.395, 0.808], [0.395, 0.83], [0, 0.834]], 0.012); K.plate(0.7, 'GRV 905'); K.badge(0.9, 0.042);
    K.line(TRIM, black, [[0, 0.585], [0.5, 0.585], [0.6, 0.62], [0.61, 0.79]], 0.008); K.line(TRIM, black, [[0.61, 0.74], [0.85, 0.745]], 0.007);
    K.fill(TRIM, gloss, [[0, 0.2], [0.72, 0.2], [0.78, 0.34], [0, 0.34]], 0.004); K.line(METAL, chrome, [[0, 0.355], [0.8, 0.36]], 0.012, 0.012); K.light(0xa00d18, [[0.6, 0.43], [0.8, 0.435], [0.8, 0.455], [0.6, 0.45]], 0.006); K.pipes([0.55], 0.265, 0.034, 1.9);
    K.text(METAL, chrome, 'E90', -0.55, 0.735, 0.034);
  },
  flanks(F, all) {
    const { B, G, lod } = all;
    F.door(-0.42, 0.6, 0, null, { metal: true }); F.door(-1.33, -0.435, 0.38, null, { metal: true });
    F.line([[0.9, 0.27], [0.95, 0.5], [0.9, 0.72], [0.7, 0.925]], 0.007); F.line([[-1.0, 0.33], [1.02, 0.33]], 0.016, chrome, METAL, 0.012);
    F.deckLine([[0.8, 0.74], [1.4, 0.73], [2.0, 0.68]]); F.deckLine([[-1.7, 0.66], [-2.04, 0.65]]); F.mirror(0.42, { hex: null });
    if (!lod) { fin(B, G); wipers(B, G); stopLamp(all); }
  },
};

// A big square saloon from the eighties: quad lamps, chrome bumpers, vinyl roof, hubcaps.
const BARGE = {
  hl: 2.27, hw: 0.89, clear: 0.19, r: 0.325, ax: [-1.3, 1.4], low: 0.3, gap: 0.06, arch: 2.7, plainArch: true, shelf: [0.035, 0.03], flank: [[0, 0], [0.1, 0.006], [0.5, 0.008], [0.85, 0.02], [1, 0.05]], sill: [PAINT, white], crown: 5, dome: 0.018, vee: 0.45, lift: [0.08, 0.05],
  plan: [[-2.13, 0.85], [-1.3, 0.866], [1.4, 0.866], [2.15, 0.852]], shoulder: [[-2.13, 0.87], [0, 0.87], [2.15, 0.84]], belt: [[-2.13, 0.925], [0, 0.925], [2.15, 0.885]], deck: [[-2.13, 0.945], [-1.5, 0.955], [0.75, 0.96], [2.15, 0.905]],
  nose: { len: 0.12, n: 7, lead: 0.865, prof: [[0.15, 0.7], [0.3, 0.85], [0.45, 0.92], [0.8, 1], [0.87, 0.95]] }, tail: { len: 0.14, n: 6, lead: 0.91, prof: [[0.15, 0.7], [0.3, 0.85], [0.5, 0.95], [0.8, 1], [0.91, 0.93]] },
  cab: { a0: 0.55, a1: 0.12, c0: -1.36, c1: -0.98, f0: [0.72, 0.965], f1: 0.2, r0: [-1.42, 0.955], r1: -1.03, top: [[-1.05, 1.39], [-0.4, 1.425], [0.2, 1.4]], wide: [[-1, 0.6], [0.1, 0.615]], drop: 0.04, bow: 0.012, bays: [[0.05, 'p'], [0.45, 'g'], [0.49, 'b'], [0.8, 'g'], [1, 'v']], header: 0.88, sillGap: 0.06, beltLine: [METAL, chrome], fullLine: true, lineEnd: 0.8, vinyl: 0x2a2522, back: { q: 0.76, hex: SIDE, trim: [TRIM, 0x2a2522] }, frame: [METAL, 0xaab1b9] },
  wheel: { width: 0.19, type: 'steel', hex: 0xb9bfc6, capHex: 0xd9dde2, rim: 0.6, white: true }, seat: { driver: 2, z: -0.18, hex: 0x5b2a26, mate: 3 }, lamp: [0.6, 0.71, 0.03], tailLamp: [0.66, 0.74, 0.02],
  front(K, { B }) {
    const g = [[0, 0.6], [0.4, 0.6], [0.4, 0.835], [0, 0.835]];
    K.fill(TRIM, black, g, 0.006); K.bars(METAL, 0xb9bfc7, g, 9, 'v', 0.3, 0.016); K.bars(METAL, chrome, g, 3, 'h', 0.1, 0.02); K.ring(METAL, chrome, [[0.4, 0.595], [0.4, 0.845], [-0.4, 0.845], [-0.4, 0.595]], 0.026, 0.022, false);
    for (const [a, b] of [[0.44, 0.6], [0.625, 0.785]]) { const q = [[a, 0.645], [b, 0.645], [b, 0.76], [a, 0.76]]; K.fill(METAL, 0xc4cad1, q, 0.006); K.bar(warm, q, 0.14, 0.86, 0.14, 0.86, 0.012); K.fill(GLASS, LENS, q, 0.02, 1); K.ring(METAL, chrome, q, 0.012, 0.016); }
    K.fill(TRIM, 0xc87418, [[0.8, 0.645], [0.845, 0.645], [0.845, 0.76], [0.8, 0.76]], 0.008); K.fill(TRIM, 0xc9b9a4, [[0.46, 0.575], [0.78, 0.575], [0.78, 0.62], [0.46, 0.62]], 0.006);
    bar(B, K.E, [[0.33, 0.02], [0.35, 0.075], [0.4, 0.085], [0.5, 0.085], [0.53, 0.07], [0.54, 0.02]], METAL, chrome, 1.86); bar(B, K.E, [[0.42, 0.087], [0.425, 0.094], [0.465, 0.094], [0.47, 0.087]], TRIM, black, 1.88); K.plate(0.44, 'BIS 84', 0.16, 0.06, false); K.pod(METAL, chrome, 0.32, 0.44, [0.035, 0.1, 0.02], 0.08);
  },
  rear(K, { B }) {
    const q = [[0.44, 0.67], [0.845, 0.67], [0.845, 0.815], [0.44, 0.815]];
    K.fill(METAL, 0xb5bbc3, [[0, 0.66], [0.85, 0.66], [0.85, 0.825], [0, 0.825]], 0.005); K.fill(GLASS, REDLENS, q, 0.009); for (const [a, b] of [[0.04, 0.3], [0.36, 0.62], [0.68, 0.96]]) K.bar(0xe0162a, q, a, b, 0.12, 0.88, 0.014); K.part(TRIM, 0xe2d6cc, q, 0.04, 0.3, 0.12, 0.4, 0.016);
    K.fill(TRIM, 0x3a3f47, [[0, 0.685], [0.42, 0.685], [0.42, 0.8], [0, 0.8]], 0.008); K.plate(0.745, 'KEY 84', 0.16, 0.062, false); K.badge(0.875, 0.03);
    K.line(TRIM, black, [[0, 0.63], [0.78, 0.63], [0.8, 0.66]], 0.008); K.line(TRIM, black, [[0.78, 0.83], [0.78, 0.9]], 0.008);
    bar(B, K.E, [[0.34, 0.02], [0.36, 0.075], [0.41, 0.085], [0.52, 0.085], [0.55, 0.07], [0.56, 0.02]], METAL, chrome, -1.82); bar(B, K.E, [[0.44, 0.087], [0.445, 0.094], [0.485, 0.094], [0.49, 0.087]], TRIM, black, -1.84); K.pod(METAL, chrome, 0.34, 0.45, [0.035, 0.1, 0.02], 0.08); K.pipes([0.56], 0.29, 0.026);
  },
  flanks(F, all) {
    const { B, G, lod } = all;
    F.door(-0.4, 0.62, 0, 0.32, { metal: true, y: -0.02, len: 0.075 }); F.door(-1.12, -0.415, 0.24, 0.32, { metal: true, y: -0.02, len: 0.075 });
    F.panel(TRIM, black, -0.92, 1.02, 0.55, 0.59, 0.014, 6); F.line([[-0.92, 0.595], [1.02, 0.595]], 0.012, chrome, METAL, 0.016); F.line([[-0.98, 0.3], [1.0, 0.3]], 0.02, chrome, METAL, 0.01);
    F.deckLine([[0.6, 0.76], [2.1, 0.76]]); F.deckLine([[-1.4, 0.76], [-2.12, 0.76]]); F.mirror(0.4, { slot: METAL, hex: chrome, square: true, size: [0.055, 0.045, 0.045], y: 0.07 });
    if (!lod) { wipers(B, G); aerial(B, -0.78, 0.92, 0.95, 0.75); for (const s of sides) rail(B, METAL, chrome, [[s * 0.28, 0.962, 2.2], [s * 0.0, 0.972, 2.22]], 0.006, 3); }
  },
};

// ---------------------------------------------------------------- hatchbacks

const HATCH = {
  hl: 2, hw: 0.87, clear: 0.15, r: 0.32, ax: [-1.26, 1.27], low: 0.27, flare: 0.01, shelf: [0.085, 0.06],
  plan: [[-1.7, 0.82], [-1.26, 0.845], [0, 0.838], [1.27, 0.845], [1.65, 0.82]], shoulder: [[-1.7, 0.92], [-1.2, 0.895], [0, 0.835], [1.27, 0.79], [1.65, 0.75]], belt: [[-1.7, 1.01], [-1.2, 0.985], [0, 0.945], [0.8, 0.925], [1.27, 0.88], [1.65, 0.815]], deck: [[-1.7, 1.03], [0.95, 0.985], [1.27, 0.945], [1.65, 0.86]],
  nose: { len: 0.35, n: 2.7, lead: 0.755, prof: [[0.15, 0.86], [0.27, 0.97], [0.45, 1], [0.62, 0.985], [0.755, 0.9]] }, tail: { len: 0.3, n: 3, lead: 0.985, low: 0.38, prof: [[0.15, 0.82], [0.32, 0.97], [0.5, 1], [0.66, 0.985], [0.76, 0.92], [0.99, 0.88]] },
  cab: { a0: 0.8, a1: 0.05, c0: -1.68, c1: -1.36, f0: [1.05, 0.975], f1: 0.18, r0: [-1.9, 1.0], r1: -1.5, top: [[-1.5, 1.385], [-0.6, 1.455], [-0.2, 1.465], [0.2, 1.44]], wide: [[-1.45, 0.555], [-0.4, 0.6], [0.1, 0.59]],
    bays: [[0.06, 'p'], [0.42, 'g'], [0.465, 'b'], [0.76, 't'], [0.785, 'b'], [0.83, 't'], [1, 'p']], kick: 0.1, vinyl: 0x0e1014, back: { q: 0.86, hex: TINT }, frame: [TRIM, gloss] },
  wheel: { width: 0.215, n: 5, twin: 0.16, sw: 0.045, hex: 0x3a3e46, face: 0xc4c9d1, rim: 0.7 }, seat: { driver: 3, z: 0, back: -0.95 }, lamp: [0.64, 0.7], tailLamp: [0.64, 0.86],
  front(K) {
    const q = [[0.44, 0.655], [0.8, 0.665], [0.79, 0.755], [0.42, 0.72]], g = [[0, 0.29], [0.48, 0.29], [0.56, 0.46], [0, 0.49]];
    K.fill(TRIM, black, [[0, 0.655], [0.44, 0.655], [0.42, 0.715], [0, 0.72]], 0.004); K.line(METAL, 0xc2262f, [[0, 0.662], [0.44, 0.662]], 0.009, 0.012); K.badge(0.69, 0.04);
    K.fill(TRIM, black, g, 0.005); K.bars(TRIM, 0x373b43, g, 4, 'h', 0.28, 0.014); for (let i = 0; i < 2; i++) K.fill(TRIM, 0x2b2f36, [[0.64, 0.33 + i * 0.07], [0.79, 0.34 + i * 0.07], [0.79, 0.37 + i * 0.07], [0.62, 0.36 + i * 0.07]], 0.008);
    K.fill(TRIM, 0x14181e, q, 0.006); const [x, y] = K.within(q, 0.42, 0.5); K.eye(x, y, 0.034, ice, 0.011); const [x2, y2] = K.within(q, 0.68, 0.52); K.eye(x2, y2, 0.028, ice, 0.011); K.bar(ice, q, 0.04, 0.96, 0.06, 0.2, 0.013); K.bar(ice, q, 0.88, 0.96, 0.2, 0.9, 0.013); K.bar(amber, q, 0.05, 0.22, 0.5, 0.72, 0.012); K.fill(GLASS, LENS, q, 0.021); K.ring(TRIM, black, q, 0.009, 0.008);
    K.plate(0.38, 'SOL 46', 0.17, 0.06, false);
  },
  rear(K, all) {
    const q = [[0.48, 0.79], [0.81, 0.8], [0.79, 0.93], [0.42, 0.92]];
    K.fill(GLASS, REDLENS, q, 0.005, 2); K.bar(red, q, 0.05, 0.95, 0.78, 0.93); K.bar(red, q, 0.05, 0.95, 0.08, 0.2); K.bar(red, q, 0.86, 0.95, 0.2, 0.78); K.part(TRIM, 0xe6dad4, q, 0.1, 0.34, 0.32, 0.64, 0.01); K.part(TRIM, 0xb0601a, q, 0.4, 0.62, 0.32, 0.64, 0.01); K.ring(TRIM, black, q, 0.009, 0.006);
    K.badge(0.9, 0.042); K.plate(0.52, 'WAV 305'); K.line(TRIM, black, [[0, 0.63], [0.56, 0.63], [0.62, 0.7], [0.63, 0.8]], 0.008); K.line(TRIM, black, [[0.62, 0.74], [0.83, 0.745]], 0.007);
    K.fill(TRIM, plastic, [[0, 0.21], [0.66, 0.21], [0.72, 0.38], [0, 0.4]], 0.005); for (const x of [0.14, 0.34]) K.fill(TRIM, black, [[x, 0.22], [x + 0.016, 0.22], [x + 0.016, 0.34], [x, 0.34]], 0.018); K.light(0xa00d18, [[0.6, 0.45], [0.78, 0.455], [0.78, 0.475], [0.6, 0.47]], 0.006); K.pipes([0.48], 0.285, 0.044);
    lid(all, { out: 0.17, slot: TRIM, hex: 0x0e1014 }); if (!all.lod) rearWiper(all.B, all.G); K.text(METAL, chrome, 'G5', -0.56, 0.72, 0.036);
  },
  flanks(F, { B, G, lod }) {
    F.door(-0.36, 0.76, 0); F.door(-1.14, -0.375, 0.34); F.line([[0.93, 0.27], [0.96, 0.5], [0.9, 0.72], [0.82, 0.905]], 0.007); F.deckLine([[0.96, 0.7], [1.3, 0.69], [1.65, 0.6]]); F.mirror(0.58, { slot: TRIM, hex: 0x101216 });
    if (!lod) { fin(B, G, TRIM, 0x0e1014, 0.12); wipers(B, G); }
  },
};
// A tiny round city car with a contrast roof: the runabout every beach hotel rents out.
const BUBBLE = {
  ...HATCH, clear: 0.17, r: 0.3, ax: [-1.24, 1.26], low: 0.27, flare: 0.014, shelf: [0.11, 0.08], sill: [TRIM, plastic], crown: 2,
  plan: [[-1.6, 0.81], [-1.24, 0.838], [0, 0.832], [1.26, 0.838], [1.55, 0.8]], shoulder: [[-1.6, 0.88], [0, 0.86], [1.26, 0.82], [1.55, 0.78]], belt: [[-1.6, 1.02], [-0.6, 1.0], [0.8, 0.98], [1.26, 0.94], [1.55, 0.87]], deck: [[-1.6, 1.05], [0.95, 1.065], [1.26, 1.03], [1.55, 0.94]],
  nose: { len: 0.45, n: 2.35, lead: 0.8, prof: [[0.15, 0.88], [0.27, 0.985], [0.42, 1], [0.6, 0.97], [0.8, 0.86]] }, tail: { len: 0.4, n: 2.6, lead: 1.0, low: 0.33, prof: [[0.15, 0.86], [0.3, 0.985], [0.45, 1], [0.65, 0.96], [0.85, 0.89], [1, 0.84]] },
  cab: { a0: 0.86, a1: 0.24, c0: -1.55, c1: -1.18, f0: [1.05, 1.045], f1: 0.34, r0: [-1.83, 1.03], r1: -1.34, top: [[-1.35, 1.42], [-0.5, 1.5], [0, 1.505], [0.35, 1.47]], wide: [[-1.3, 0.54], [-0.3, 0.6], [0.3, 0.585]], bow: 0.035, bays: [[0.055, 'p'], [0.55, 'g'], [0.6, 'b'], [0.86, 'g'], [1, 'p']], kick: 0.12, vinyl: 0xf2efe6, beltLine: [METAL, chrome], lineEnd: 0.86, back: { q: 0.84, hex: SIDE }, header: 0.89 },
  wheel: { width: 0.19, type: 'cap', n: 12, hex: 0xe8e8e4, rim: 0.66, capHex: chrome }, seat: { driver: 1, z: 0.04, hex: 0x7a3a34, back: -0.85, eye: 1.28 }, lamp: [0.6, 0.76, 0.02], tailLamp: [0.66, 0.84, 0.02],
  front(K) {
    K.disc(K.B, METAL, chrome, 0.6, 0.755, 0.105, 0.008, 16); K.disc(K.B, TRIM, 0x20262e, 0.6, 0.755, 0.09, 0.013, 16); K.disc(K.lit, PAINT, warm, 0.6, 0.755, 0.062, 0.018, 12); K.ring(METAL, 0xe9f2ff, seq(12, 0, tau).slice(1).map((a) => [0.6 + 0.082 * Math.cos(a), 0.755 + 0.082 * Math.sin(a)]), 0.008, 0.02);
    K.disc(K.B, METAL, chrome, 0.58, 0.555, 0.05, 0.008, 12); K.disc(K.B, TRIM, 0xd98a3a, 0.58, 0.555, 0.038, 0.012, 12); K.badge(0.735, 0.042); K.line(METAL, chrome, [[0.06, 0.733], [0.4, 0.725]], 0.014, 0.01);
    const g = [[0, 0.32], [0.42, 0.32], [0.5, 0.43], [0, 0.44]]; K.fill(TRIM, black, g, 0.005); K.bars(TRIM, 0x3c4048, g, 3, 'h', 0.25, 0.012); K.line(METAL, chrome, [[0, 0.475], [0.5, 0.468], [0.78, 0.455]], 0.018, 0.014); K.plate(0.4, 'LIMA 5', 0.16, 0.058, false);
  },
  rear(K, all) {
    const q = [[0.6, 0.69], [0.76, 0.695], [0.755, 0.905], [0.6, 0.9]]; K.fill(GLASS, REDLENS, q, 0.008, 4); K.bar(red, q, 0.14, 0.86, 0.62, 0.9, 0.014); K.bar(red, q, 0.14, 0.86, 0.1, 0.3, 0.014); K.part(TRIM, 0xe8ddd2, q, 0.14, 0.86, 0.36, 0.55, 0.013); K.ring(METAL, chrome, q, 0.014, 0.012);
    K.plate(0.67, 'SUN 7', 0.16, 0.066); K.badge(0.9, 0.04); K.line(TRIM, black, [[0, 0.51], [0.5, 0.51], [0.57, 0.6], [0.58, 0.96]], 0.008); K.line(METAL, chrome, [[0, 0.47], [0.52, 0.465], [0.8, 0.45]], 0.02, 0.014); K.light(0xa00d18, [[0.58, 0.37], [0.74, 0.375], [0.74, 0.4], [0.58, 0.395]], 0.006); K.pipes([0.45], 0.27, 0.026);
    if (!all.lod) { rearWiper(all.B, all.G, 0.5); stopLamp(all, 0.965, 0.13, 0.006); }
  },
  flanks(F, { B, G, lod }) {
    F.door(-0.52, 0.8, 0.05, null, { metal: true, y: -0.05, at: 0.11 }); F.line([[0.95, 0.27], [0.97, 0.5], [0.92, 0.75], [0.86, 0.96]], 0.007); F.deckLine([[0.98, 0.66], [1.3, 0.6], [1.55, 0.48]]); F.mirror(0.62, { slot: METAL, hex: chrome, y: 0.08, size: [0.06, 0.052, 0.045] }); F.panel(METAL, chrome, -0.86, 0.9, 0.44, 0.46, 0.01, 6);
    if (!lod) { wipers(B, G); aerial(B, 0.05, G.roof(0.96, 0)[1], G.roof(0.96, 0)[2], 0.3, -0.16); }
  },
};

// ---------------------------------------------------------------- crossovers and SUVs

const CROSS = {
  hl: 2.4, hw: 0.97, clear: 0.2, r: 0.37, ax: [-1.42, 1.42], low: 0.36, gap: 0.06, flare: 0.012, shelf: [0.08, 0.055], clad: [0.055, 0x1c1e22], lift: [0.08, 0.06],
  plan: [[-2.05, 0.89], [-1.42, 0.925], [0, 0.918], [1.42, 0.925], [2.0, 0.89]], shoulder: [[-2.05, 1.06], [-1.4, 1.03], [0, 0.96], [1.42, 0.93], [2.0, 0.89]], belt: [[-2.05, 1.18], [-1.4, 1.15], [0, 1.085], [0.8, 1.065], [1.42, 1.03], [2.0, 0.955]], deck: [[-2.05, 1.2], [1.0, 1.135], [1.45, 1.1], [2.0, 1.01]],
  nose: { len: 0.4, n: 2.9, lead: 0.9, prof: [[0.2, 0.86], [0.35, 0.97], [0.52, 1], [0.75, 0.985], [0.9, 0.91]] }, tail: { len: 0.32, n: 3, lead: 1.16, low: 0.5, prof: [[0.2, 0.84], [0.42, 0.98], [0.58, 1], [0.8, 0.965], [0.9, 0.92], [1.16, 0.88]] },
  cab: { a0: 0.86, a1: 0.12, c0: -2.02, c1: -1.5, f0: [1.12, 1.12], f1: 0.27, r0: [-2.27, 1.18], r1: -1.68, top: [[-1.7, 1.57], [-0.6, 1.67], [0, 1.69], [0.3, 1.665]], wide: [[-1.6, 0.6], [-0.4, 0.66], [0.2, 0.65]], bays: [[0.06, 'p'], [0.4, 'g'], [0.44, 'b'], [0.74, 't'], [0.765, 'b'], [0.88, 't'], [1, 'p']], kick: 0.08, back: { q: 0.86, hex: TINT }, frame: [TRIM, gloss], beltLine: [METAL, 0xaeb5be], lineEnd: 0.88, sunroof: [0.35, 0.86] },
  wheel: { width: 0.24, n: 5, twin: 0.2, sw: 0.055, hex: 0x33373f, face: 0xb9bec7, rim: 0.7 }, seat: { driver: 1, z: 0.02, back: -1.05, eye: 1.45 }, lamp: [0.7, 0.72], tailLamp: [0.66, 1.0],
  front(K) {
    const top = [[0.44, 0.86], [0.86, 0.865], [0.85, 0.9], [0.44, 0.895]], q = [[0.6, 0.64], [0.87, 0.65], [0.87, 0.78], [0.58, 0.77]], g = [[0, 0.5], [0.46, 0.5], [0.54, 0.79], [0, 0.81]];
    K.fill(TRIM, black, g, 0.005); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) if (!K.lod) K.fill(METAL, 0x9aa2ac, [[0.05 + j * 0.095 + (i % 2) * 0.045, 0.535 + i * 0.065], [0.09 + j * 0.095 + (i % 2) * 0.045, 0.535 + i * 0.065], [0.08 + j * 0.095 + (i % 2) * 0.045, 0.553 + i * 0.065], [0.06 + j * 0.095 + (i % 2) * 0.045, 0.553 + i * 0.065]], 0.014, 1); K.badge(0.735, 0.055);
    K.fill(TRIM, black, top, 0.005); K.bar(ice, top, 0.03, 0.97, 0.3, 0.75); K.fill(TRIM, 0x15191f, q, 0.006); for (const u of [0.26, 0.6]) { const [x, y] = K.within(q, u, 0.5); K.eye(x, y, 0.036, ice, 0.011); } K.bar(amber, q, 0.84, 0.95, 0.2, 0.8); K.fill(GLASS, LENS, q, 0.021); K.ring(TRIM, black, q, 0.01, 0.009);
    K.fill(TRIM, 0x17191d, [[0, 0.34], [0.7, 0.34], [0.8, 0.47], [0, 0.47]], 0.005); K.fill(METAL, 0xa6adb6, [[0, 0.3], [0.44, 0.3], [0.5, 0.36], [0, 0.36]], 0.014); K.plate(0.44, 'TID 928', 0.17, 0.062, false); K.line(TRIM, black, [[0, 0.9], [0.44, 0.905]], 0.008);
  },
  rear(K, all) {
    const q = [[0.4, 0.95], [0.87, 0.955], [0.86, 1.06], [0.44, 1.05]];
    K.fill(GLASS, REDLENS, q, 0.005, 2); K.bar(red, q, 0.02, 0.97, 0.72, 0.92); K.bar(red, q, 0.88, 0.97, 0.08, 0.72); K.bar(0xd8101f, q, 0.5, 0.84, 0.2, 0.5, 0.011); K.part(TRIM, 0xe6dad4, q, 0.1, 0.42, 0.2, 0.5, 0.01); K.fill(TRIM, gloss, [[0, 1.0], [0.42, 1.0], [0.44, 1.05], [0, 1.05]], 0.005); K.light(red, [[0, 1.024], [0.44, 1.026], [0.44, 1.041], [0, 1.039]], 0.01); K.ring(TRIM, black, q, 0.009, 0.006);
    K.plate(0.85, 'CRL 18'); K.badge(1.1, 0.045); K.line(TRIM, black, [[0, 0.7], [0.6, 0.7], [0.68, 0.76], [0.69, 0.95]], 0.008); K.line(TRIM, black, [[0.68, 0.82], [0.9, 0.83]], 0.007);
    K.fill(TRIM, 0x1c1e22, [[0, 0.3], [0.78, 0.31], [0.84, 0.5], [0, 0.56]], 0.006); K.fill(METAL, 0xa6adb6, [[0, 0.3], [0.5, 0.3], [0.54, 0.38], [0, 0.38]], 0.014); K.light(0xa00d18, [[0.6, 0.52], [0.84, 0.525], [0.84, 0.55], [0.6, 0.545]], 0.008); K.pipes([0.64], 0.36, 0.036, 1.7);
    lid(all, { out: 0.2, w: 0.92 }); if (!all.lod) rearWiper(all.B, all.G);
  },
  flanks(F, { B, G, lod }) {
    F.door(-0.4, 0.84, 0, 0.38); F.door(-1.38, -0.415, 0.5, 0.38); F.panel(TRIM, 0x1c1e22, -0.98, 0.98, 0.34, 0.44, 0.012, 6); F.line([[-0.98, 0.45], [0.98, 0.45]], 0.012, 0xa6adb6, METAL, 0.012);
    F.line([[1.02, 0.5], [1.08, 0.7], [1.0, 0.92], [0.9, 1.06]], 0.007); F.deckLine([[1.0, 0.8], [1.5, 0.78], [2.0, 0.68]]); F.mirror(0.66, { y: 0.09, size: [0.072, 0.058, 0.07] }); roofRails(B, G, lod, { q: 0.93, hex: 0x9aa1ab });
    if (!lod) { fin(B, G, PAINT, white, 0.1); wipers(B, G); }
  },
};
// The big square one: chrome, running boards, three rows of tinted glass.
const LODGE = {
  ...CROSS, clear: 0.24, r: 0.385, ax: [-1.4, 1.5], low: 0.38, clad: null, flare: 0.01, arch: 2.5, shelf: [0.06, 0.045], sill: [PAINT, white], crown: 3.4, dome: 0.03, vee: 0.6,
  plan: [[-2.2, 0.915], [-1.4, 0.93], [1.5, 0.93], [2.15, 0.905]], shoulder: [[-2.2, 1.1], [1.5, 1.07], [2.15, 1.04]], belt: [[-2.2, 1.185], [0.8, 1.165], [1.5, 1.14], [2.15, 1.1]], deck: [[-2.2, 1.2], [0.9, 1.215], [1.5, 1.2], [2.15, 1.15]],
  nose: { len: 0.24, n: 4, lead: 1.06, prof: [[0.24, 0.8], [0.38, 0.96], [0.55, 1], [0.9, 0.98], [1.06, 0.92]] }, tail: { len: 0.18, n: 4.4, lead: 1.17, low: 0.48, prof: [[0.24, 0.8], [0.4, 0.97], [0.6, 1], [0.7, 0.9], [1.17, 0.82]] },
  cab: { ...CROSS.cab, a0: 0.72, a1: 0.18, c0: -2.17, c1: -2.0, f0: [0.95, 1.2], f1: 0.3, r0: [-2.33, 1.18], r1: -2.13, top: [[-2.15, 1.745], [-1, 1.785], [0, 1.785], [0.32, 1.755]], wide: [[-2.1, 0.7], [-0.4, 0.725], [0.2, 0.715]], drop: 0.045, bow: 0.02, bays: [[0.05, 'p'], [0.33, 'g'], [0.365, 'p'], [0.62, 't'], [0.66, 'p'], [0.94, 't'], [1, 'p']], kick: 0, frame: [PAINT, white], beltLine: [METAL, chrome], lineEnd: 0.94, fullLine: true, sunroof: [0.6, 0.88], back: { q: 0.86, k0: 0.06, hex: TINT }, header: 0.88 },
  wheel: { width: 0.25, n: 6, twin: 0.17, sw: 0.075, hex: 0xc9ced6, rim: 0.7, tip: 0.9 }, seat: { driver: 0, z: -0.12, back: -1.05, eye: 1.52, hex: 0x3a2b22, mate: 1 }, lamp: [0.72, 0.9], tailLamp: [0.82, 0.92],
  front(K) {
    const g = [[0, 0.62], [0.5, 0.62], [0.52, 1.02], [0, 1.03]], q = [[0.58, 0.8], [0.89, 0.8], [0.88, 1.01], [0.57, 1.02]];
    K.fill(TRIM, black, g, 0.006); K.bars(METAL, chrome, g, 5, 'h', 0.34, 0.022); K.ring(METAL, chrome, [[0.51, 0.61], [0.53, 1.03], [-0.53, 1.03], [-0.51, 0.61]], 0.03, 0.024, false); K.badge(0.83, 0.06);
    K.fill(TRIM, 0x12161b, q, 0.006); K.part(METAL, 0x9099a4, q, 0.06, 0.94, 0.5, 0.92); for (const u of [0.27, 0.66]) { const [x, y] = K.within(q, u, 0.7); K.eye(x, y, 0.042, ice, 0.013); } K.bar(ice, q, 0.04, 0.96, 0.32, 0.42, 0.013); K.bar(ice, q, 0.88, 0.96, 0.42, 0.95, 0.013); K.bar(amber, q, 0.06, 0.94, 0.08, 0.22, 0.012); K.fill(GLASS, LENS, q, 0.022); K.ring(METAL, 0xb9c0c8, q, 0.012, 0.011);
    K.fill(TRIM, black, [[0, 0.4], [0.62, 0.4], [0.66, 0.52], [0, 0.54]], 0.006); K.fill(METAL, 0xb4bbc4, [[0, 0.33], [0.66, 0.33], [0.72, 0.38], [0, 0.38]], 0.012); K.fill(TRIM, black, [[0.72, 0.43], [0.88, 0.44], [0.88, 0.55], [0.75, 0.53]], 0.006); K.plate(0.47, 'BIG 777', 0.17, 0.065, false); K.line(TRIM, black, [[0, 1.045], [0.86, 1.03]], 0.008);
  },
  rear(K, all) {
    const { B, stop, G, lod } = all, q = [[0.765, 0.74], [0.895, 0.74], [0.89, 1.1], [0.775, 1.1]];
    K.fill(GLASS, REDLENS, q, 0.006, 3); K.bar(red, q, 0.12, 0.42, 0.06, 0.94, 0.014); K.bar(red, q, 0.55, 0.9, 0.62, 0.94, 0.014); K.bar(red, q, 0.55, 0.9, 0.06, 0.3, 0.014); K.part(TRIM, 0xe6dad4, q, 0.55, 0.9, 0.35, 0.58, 0.013); K.ring(METAL, chrome, q, 0.012, 0.01);
    if (lod < 2) for (const s of sides) grid(stop, PAINT, red, [0, 1, 9], [0.02, 0.1], lod ? [0.1, 0.85] : [0.1, 0.45, 0.85], (a, k) => { const p = G.back(1 - a, k, s, 0.01); return p; }); // the lamps run on up the pillars
    K.fill(METAL, chrome, [[0, 0.985], [0.74, 0.985], [0.74, 1.02], [0, 1.02]], 0.014); K.plate(0.875, 'KEY 1ST'); K.badge(1.095, 0.05); K.line(TRIM, black, [[0, 0.665], [0.7, 0.665], [0.745, 0.7], [0.745, 1.17]], 0.008);
    K.fill(TRIM, 0x1b1d21, [[0, 0.5], [0.86, 0.5], [0.88, 0.62], [0, 0.63]], 0.006); K.fill(METAL, 0xa6adb6, [[0, 0.34], [0.5, 0.34], [0.54, 0.44], [0, 0.44]], 0.01); K.light(0xa00d18, [[0.68, 0.41], [0.86, 0.415], [0.86, 0.445], [0.68, 0.44]], 0.008); K.pipes([0.66], 0.36, 0.036, 1.6);
    K.text(METAL, chrome, 'GRAND KEY', -0.46, 1.055, 0.042, 0.008, 0.012, 0.6); lid(all, { out: 0.12, w: 0.95, thick: 0.045 }); if (!lod) rearWiper(B, G);
  },
  flanks(F, { B, G, lod }) {
    F.door(-0.36, 0.68, 0, 0.42, { metal: true, y: -0.09 }); F.door(-1.24, -0.375, 0.26, 0.42, { metal: true, y: -0.09 }); F.line([[1.0, 0.45], [1.0, 0.8], [0.88, 1.0], [0.76, 1.16]], 0.007);
    if (lod < 2) for (const s of sides) crate(B, TRIM, 0x1a1c20, [s * 0.9, 0.335, 0.05], [0.13, 0.05, 1.95], 0.015); F.line([[-0.9, 0.48], [1.02, 0.48]], 0.022, chrome, METAL, 0.012);
    F.deckLine([[0.85, 0.82], [1.5, 0.82], [2.15, 0.8]]); F.mirror(0.52, { y: 0.11, size: [0.075, 0.075, 0.07], square: true }); roofRails(B, G, lod, { q: 0.95, hex: chrome, up: 0.05 });
    if (!lod) { fin(B, G, PAINT, white, 0.1); wipers(B, G); }
  },
};
// The trail wagon: flat glass, round lamps, hinges on show and a spare wheel on the back door.
const TRAIL = {
  ...CROSS, hl: 2.2, clear: 0.3, r: 0.41, ax: [-1.28, 1.42], low: 0.42, gap: 0.06, arch: 2.8, clad: [0.065, 0x17191c], flare: 0, crown: 6, dome: 0.03, vee: 0.5, shelf: [0.03, 0.03], flank: [[0, 0], [0.1, 0.004], [0.9, 0.008], [1, 0.03]], sill: [TRIM, 0x17191c], lift: [0.06, 0.08],
  plan: [[-2.12, 0.87], [0.9, 0.87], [1.42, 0.855], [2.1, 0.8]], shoulder: [[-2.12, 1.14], [2.1, 1.1]], belt: [[-2.12, 1.18], [0.9, 1.18], [2.1, 1.14]], deck: [[-2.12, 1.19], [0.9, 1.205], [2.1, 1.16]],
  nose: { len: 0.1, n: 7, lead: 1.1, prof: [[0.3, 0.3], [0.62, 0.5], [0.66, 1], [1.1, 0.94]] }, tail: { len: 0.08, n: 8, lead: 1.17, low: 0.5, prof: [[0.3, 0.6], [0.5, 0.96], [0.7, 1], [1.17, 0.98]] },
  cab: { a0: 0.7, a1: 0.42, c0: -2.12, c1: -2.05, f0: [0.78, 1.215], f1: 0.47, r0: [-2.17, 1.185], r1: -2.09, top: [[-2.1, 1.8], [-0.8, 1.82], [0.5, 1.8]], wide: [[-2.1, 0.735], [0.4, 0.735]], drop: 0.035, bow: 0.004, bays: [[0.045, 'p'], [0.37, 'g'], [0.42, 'p'], [0.66, 't'], [0.71, 'p'], [0.95, 't'], [1, 'p']], frame: [PAINT, white], header: 0.87, sillGap: 0.07, screenQ: 0.92, vinyl: 0x16181b, back: { q: 0.8, k0: 0.1, k1: 0.86, hex: TINT }, wrap: 3 },
  wheel: { width: 0.27, n: 5, sw: 0.085, hex: 0x26292f, face: 0x4a4e57, rim: 0.58, tip: 1.05 }, seat: { driver: 3, z: 0.1, back: -0.95, eye: 1.55 }, lamp: [0.56, 0.92, 0.03], tailLamp: [0.77, 0.86, 0.03],
  front(K, { B, lod }) {
    const g = [[0, 0.74], [0.42, 0.74], [0.42, 1.06], [0, 1.06]]; if (!lod) for (let i = 0; i < 4; i++) K.fill(TRIM, black, [[0.018 + i * 0.105, 0.76], [0.084 + i * 0.105, 0.76], [0.084 + i * 0.105, 1.05], [0.018 + i * 0.105, 1.05]], 0.006); else K.fill(TRIM, black, g, 0.006);
    K.disc(B, METAL, 0xbfc6ce, 0.57, 0.925, 0.115, 0.008, 16); K.disc(B, TRIM, 0x1b2026, 0.57, 0.925, 0.1, 0.012, 16); K.disc(K.lit, PAINT, ice, 0.57, 0.925, 0.07, 0.018, 12); K.disc(B, TRIM, 0xc06a14, 0.72, 0.8, 0.034, 0.008, 8);
    // steel bumper with a winch and tow hooks
    crate(B, TRIM, 0x191b1f, [0, 0.58, 2.27], [1.66, 0.2, 0.24], 0.04); if (lod < 2) { crate(B, TRIM, 0x2c3037, [0, 0.72, 2.25], [0.5, 0.12, 0.2], 0.03); for (const s of sides) { rail(B, TRIM, 0x191b1f, [[s * 0.33, 0.66, 2.33], [s * 0.3, 0.92, 2.35], [0, 0.93, 2.36]], 0.024, lod ? 3 : 6); crate(B, TRIM, 0xb3202a, [s * 0.5, 0.56, 2.385], [0.05, 0.07, 0.03], 0.01); } }
    if (!lod) for (const s of sides) pod(K.lit, PAINT, warm, [s * 0.68, 0.6, 2.385], [0.045, 0.045, 0.008], 8, 1); if (!lod) { B.box(0, 0.57, 2.39, 0.3, 0.12, 0.008, plate, TRIM); letters(B, TRIM, 0x1d5a4c, 'MUD 4', 0.07, 0.012, (r, u) => [r, 0.57 + u, 2.396], [0, 0, 0], 0.5); }
  },
  rear(K, { B, stop, lod }) {
    const q = [[0.7, 0.74], [0.85, 0.74], [0.85, 0.98], [0.7, 0.98]]; K.fill(TRIM, 0x15171a, q, 0.012); K.bar(red, q, 0.12, 0.88, 0.55, 0.92, 0.02); K.bar(red, q, 0.12, 0.88, 0.08, 0.26, 0.02); K.part(TRIM, 0xe6dad4, q, 0.12, 0.88, 0.32, 0.5, 0.019);
    K.line(TRIM, black, [[0.66, 0.56], [0.66, 1.17]], 0.012); K.line(TRIM, black, [[-0.68, 0.58], [0.66, 0.58]], 0.012, 0.004, false);
    crate(B, TRIM, 0x191b1f, [0, 0.52, -2.27], [1.68, 0.17, 0.2], 0.04); // step bumper, then the spare on its carrier
    const W = [0.04, 0.99, -2.27], ring = (prof, hex) => { for (let i = 1; i < prof.length; i++) grid(B, TRIM, hex, [W[0], W[1], W[2] + (Math.abs(prof[i][0] - prof[i - 1][0]) > 0.04 ? 3 : 0)], seq([22, 12, 8][lod], 0, tau), [i - 1, i], (a, k) => [W[0] + prof[k][0] * Math.cos(a), W[1] + prof[k][0] * Math.sin(a), W[2] - prof[k][1]]); };
    if (lod === 2) { ring([[0.385, -0.06], [0.385, 0.1], [0, 0.1]], rubber); return; }
    ring([[0.36, -0.1], [0.385, -0.06], [0.385, 0.08], [0.36, 0.115], [0.24, 0.12]], rubber); ring([[0.24, 0.12], [0.19, 0.07], [0.09, 0.09], [0, 0.1]], 0x2c2f36);
    if (!lod) { for (let i = 0; i < 5; i++) { const a = (i / 5) * tau; grid(B, TRIM, 0x555a63, [W[0], W[1], 9], [0.08, 0.22], [-0.03, 0.03], (r, t) => [W[0] + r * Math.cos(a) - t * Math.sin(a), W[1] + r * Math.sin(a) + t * Math.cos(a), W[2] - 0.105]); } B.box(0, 1.41, -2.2, 0.24, 0.03, 0.03, black, TRIM); stop.box(0, 1.41, -2.217, 0.2, 0.018, 0.01, red, PAINT); B.box(-0.42, 0.58, -2.383, 0.3, 0.13, 0.008, plate, TRIM); letters(B, TRIM, 0x1d5a4c, 'MUD 4', 0.075, 0.012, (r, u) => [-0.42 - r, 0.58 + u, -2.389], [0, 0, 0], 0.5); for (const y of [0.72, 1.04]) for (const s of [-1]) crate(B, TRIM, black, [s * 0.74, y, -2.19], [0.16, 0.05, 0.03], 0.01); }
  },
  flanks(F, { B, G, lod }) {
    F.door(-0.52, 0.66, 0, 0.46, { dark: true, y: -0.06 }); F.door(-1.2, -0.535, 0.3, 0.46, { dark: true, y: -0.06 }); F.deckLine([[0.74, 0.74], [2.1, 0.69]]);
    if (lod < 2) { for (const s of sides) crate(B, TRIM, 0x191b1f, [s * 0.86, 0.4, 0.05], [0.12, 0.07, 1.6], 0.02); roofRails(B, G, lod, { q: 0.93, slot: TRIM, hex: 0x1a1c20, up: 0.075, r: 0.02 }); }
    if (!lod) { for (const s of sides) { for (const [z, y] of [[0.68, 0.7], [0.68, 1.04], [-0.51, 0.7], [-0.51, 1.04]]) crate(B, PAINT, white, [s * 0.882, y, z], [0.02, 0.05, 0.1], 0.006); crate(B, TRIM, black, [s * 0.6, 1.2, 1.72], [0.04, 0.03, 0.09], 0.008); } for (const j of [0.2, 0.5, 0.8]) rail(B, TRIM, 0x1a1c20, seq(4, -1, 1).map((q) => { const p = G.roof(j, Math.abs(q) * 0.93, Math.sign(q) || 1); return [p[0], 1.862, p[2]]; }), 0.014, 4); wipers(B, G); aerial(B, -0.72, 1.18, 0.95, 0.6, -0.05); }
    F.mirror(0.52, { slot: TRIM, hex: 0x17191c, square: true, size: [0.062, 0.08, 0.045], y: 0.12 });
  },
};

/** A point on the side of a tall vehicle at (z, y), whether that is door or upper body: for liveries and roof-height seams. */
function wallOf({ Q, G, c }) {
  const h = c.cab;
  return (s, z, y, d) => {
    const t = Q.T(z); if (y <= t) return Q.side(z, y, s, d);
    let k = (y - t) / (G.rim(z) - t); const A = mix(h.a0, h.a1, k), C = mix(h.c0, h.c1, k), u = (z - A) / (C - A);
    k = Math.min(1, k); return G.pane(u, k, s, d);
  };
}

// ---------------------------------------------------------------- sports cars

const COUPE = {
  hl: 2.25, hw: 0.96, clear: 0.11, r: 0.345, ax: [-1.3, 1.36], low: 0.2, gap: 0.045, flare: 0.012, shelf: [0.13, 0.06], crown: 2, dome: -0.02, vee: 0.6, lift: [0.07, 0.03],
  flank: [[0, 0], [0.14, 0.02], [0.45, 0.055], [0.7, 0.02], [0.85, 0.01], [1, 0.05]], sill: [TRIM, gloss],
  plan: [[-1.95, 0.9], [-1.3, 0.938], [-0.3, 0.9], [0.6, 0.895], [1.36, 0.93], [1.8, 0.88]], shoulder: [[-1.95, 0.8], [-1.3, 0.8], [-0.3, 0.7], [0.7, 0.67], [1.36, 0.69], [1.8, 0.58]], belt: [[-1.95, 0.9], [-1.3, 0.9], [-0.5, 0.815], [0.6, 0.775], [1.36, 0.755], [1.8, 0.635]], deck: [[-1.95, 0.915], [-1.4, 0.93], [0.7, 0.82], [1.36, 0.735], [1.8, 0.62]],
  nose: { len: 0.45, n: 2.5, lead: 0.52, prof: [[0.1, 0.92], [0.18, 1], [0.32, 0.985], [0.45, 0.93], [0.56, 0.8]] }, tail: { len: 0.3, n: 2.9, lead: 0.87, low: 0.34, prof: [[0.1, 0.84], [0.28, 0.96], [0.5, 0.985], [0.7, 0.95], [0.87, 1]] },
  cab: { a0: 0.62, a1: -0.12, c0: -1.35, c1: -0.62, f0: [0.95, 0.795], f1: 0.02, r0: [-1.72, 0.915], r1: -0.8, top: [[-0.9, 1.13], [-0.35, 1.185], [0.1, 1.165]], wide: [[-0.8, 0.5], [0, 0.54]], drop: 0.055, bow: 0.03, bays: [[0.065, 'p'], [0.6, 'g'], [0.64, 'b'], [0.84, 't'], [1, 'p']], kick: 0.12, frame: [TRIM, gloss], vinyl: 0x0d0f13, back: { q: 0.78, k0: 0.05, k1: 0.9, hex: TINT, trim: [PAINT, white] } },
  wheel: { width: 0.27, n: 5, twin: 0.17, sw: 0.042, hex: 0x26292f, face: 0x8b9099, rim: 0.74, capHex: 0xd3121f }, seat: { driver: 2, z: -0.3, back: null, eye: 0.99, hex: 0x7a1a20 }, lamp: [0.68, 0.53], tailLamp: [0.62, 0.755],
  front(K) {
    const q = [[0.5, 0.47], [0.83, 0.5], [0.85, 0.575], [0.56, 0.535]], g = [[0, 0.16], [0.4, 0.16], [0.46, 0.34], [0, 0.36]], w = [[0.5, 0.17], [0.85, 0.2], [0.84, 0.4], [0.54, 0.36]];
    K.fill(TRIM, black, g, 0.004); K.bars(TRIM, 0x343841, g, 5, 'h', 0.24, 0.012); K.fill(TRIM, black, w, 0.005); K.bars(TRIM, 0x2a2d34, w, 3, 'h', 0.24, 0.014); K.line(TRIM, gloss, [[0, 0.13], [0.86, 0.14]], 0.03, 0.02);
    K.fill(TRIM, 0x10141a, q, 0.005); for (const u of [0.3, 0.52, 0.72]) { const [x, y] = K.within(q, u, 0.42); K.eye(x, y, 0.02, ice, 0.01); } K.bar(ice, q, 0.02, 0.97, 0.78, 0.94, 0.012); K.fill(GLASS, LENS, q, 0.019); K.badge(0.46, 0.035);
    K.line(TRIM, black, [[0, 0.41], [0.5, 0.42], [0.6, 0.45]], 0.007);
  },
  rear(K, { B, stop, lod }) {
    const q = [[0, 0.71], [0.85, 0.72], [0.86, 0.8], [0, 0.8]];
    K.fill(TRIM, gloss, q, 0.005); K.fill(GLASS, REDLENS, [[0.3, 0.722], [0.85, 0.73], [0.855, 0.79], [0.3, 0.788]], 0.008); K.bar(red, q, 0, 0.98, 0.6, 0.82, 0.013); for (let i = 0; i < 4; i++) K.bar(0xdf1226, q, 0.6 + i * 0.09, 0.655 + i * 0.09, 0.14, 0.48, 0.013); K.bar(red, q, 0.94, 0.985, 0.12, 0.6, 0.013);
    K.fill(TRIM, black, [[0.5, 0.45], [0.86, 0.47], [0.86, 0.6], [0.56, 0.58]], 0.005); K.bars(TRIM, 0x2c3037, [[0.5, 0.45], [0.86, 0.47], [0.86, 0.6], [0.56, 0.58]], 3, 'h', 0.3, 0.012); K.plate(0.5, 'FAST 1');
    K.fill(TRIM, gloss, [[0, 0.14], [0.76, 0.16], [0.84, 0.36], [0, 0.38]], 0.004); for (const x of [0.1, 0.3, 0.52]) if (!lod) for (const s of sides) crate(B, TRIM, 0x202329, [s * x, 0.25, -2.14], [0.014, 0.12, 0.2], 0.004); K.pipes([0.32, 0.44], 0.3, 0.043); K.light(0xa00d18, [[0.66, 0.4], [0.86, 0.405], [0.86, 0.422], [0.66, 0.415]], 0.006);
    const wing = (u, k) => [u * 0.8, 0.93 + 0.07 * (1 - k) - 0.02 * Math.abs(u) ** 3, -2.12 + 0.26 * k + 0.05 * u * u]; // the lip across the tail
    grid(B, TRIM, gloss, [0, -3, 0], seq(lod ? 2 : 6, -1, 1), [0, 0.4, 1], wing); grid(B, TRIM, gloss, [0, 0.95, 0], seq(lod ? 2 : 6, -1, 1), 1, (u, k) => { const p = wing(u, 0); return [p[0], p[1] - 0.05 * k, p[2] - 0.004]; });
    if (!lod) grid(stop, PAINT, red, [0, 0.95, 0], [-0.3, 0, 0.3], 1, (u, k) => { const p = wing(u, 0); return [p[0], p[1] - 0.014 - 0.014 * k, p[2] - 0.009]; });
  },
  flanks(F, { B, G, lod }) {
    F.door(-0.62, 0.7, 0.06, 0.24, { y: -0.03, len: 0.07 }); F.panel(TRIM, black, -0.88, -0.66, (z) => 0.36 + 0.4 * (z + 0.88), (z) => 0.7 - 0.25 * (z + 0.88), 0.006, 3, 2); F.line([[-0.64, 0.45], [-0.62, 0.68]], 0.02, white, PAINT, 0.02);
    F.panel(TRIM, black, 0.86, 0.95, 0.46, 0.58, 0.005, 2); F.deckLine([[0.85, 0.68], [1.36, 0.68], [1.75, 0.5]]); F.mirror(0.42, { y: 0.09, size: [0.07, 0.042, 0.055], slot: TRIM, hex: gloss });
    if (!lod) { wipers(B, G); for (const s of sides) for (let i = 0; i < 4; i++) ribbon(B, TRIM, black, (z, x) => { const p = G.back(x, z, s, 0.008); return p; }, [[0.16 + i * 0.16, 0.05], [0.14 + i * 0.16, 0.7]], 0.02, [0, 0, 9]); }
  },
};
// The eighties wedge: strakes down the doors, pop-up lamps, louvres, gold mesh wheels.
const WEDGE = {
  ...COUPE, clear: 0.12, r: 0.335, ax: [-1.24, 1.32], low: 0.2, flare: 0.006, shelf: [0.06, 0.05], crown: 6, dome: 0, arch: 2.3, sill: [TRIM, 0x15171b],
  flank: [[0, 0], [0.1, 0.012], [0.5, 0.03], [0.9, 0.05], [1, 0.07]], plan: [[-2.05, 0.93], [-1.24, 0.948], [0, 0.9], [1.32, 0.88], [1.9, 0.845]], shoulder: [[-2.05, 0.8], [-1.24, 0.79], [0.5, 0.7], [1.32, 0.63], [1.9, 0.52]], belt: [[-2.05, 0.865], [-1.24, 0.86], [0.5, 0.765], [1.32, 0.7], [1.9, 0.565]], deck: [[-2.05, 0.87], [-1.24, 0.875], [0.7, 0.78], [1.32, 0.705], [1.9, 0.57]],
  nose: { len: 0.33, n: 4.2, lead: 0.47, prof: [[0.12, 0.86], [0.24, 0.97], [0.34, 1], [0.42, 0.97], [0.5, 0.86]] }, tail: { len: 0.17, n: 6, lead: 0.84, low: 0.3, prof: [[0.12, 0.7], [0.3, 0.94], [0.5, 1], [0.84, 0.96]] },
  cab: { ...COUPE.cab, a0: 0.72, a1: -0.02, c0: -1.05, c1: -0.62, f0: [0.98, 0.775], f1: 0.08, r0: [-1.1, 0.875], r1: -0.66, top: [[-0.7, 1.1], [-0.2, 1.125], [0.15, 1.1]], wide: [[-0.7, 0.56], [0, 0.57]], bow: 0.01, bays: [[0.05, 'p'], [0.68, 'g'], [0.72, 'b'], [0.88, 't'], [1, 'p']], kick: 0, vinyl: null, frame: [TRIM, 0x15171b], back: { q: 0.7, hex: TINT, trim: null } },
  wheel: { width: 0.27, type: 'dish', n: 12, hex: 0xc9a24a, rim: 0.7 }, seat: { driver: 1, z: -0.26, back: null, eye: 0.93, hex: 0xd8cbb2 }, lamp: [0.55, 0.34], tailLamp: [0.6, 0.66],
  front(K) {
    const g = [[0, 0.2], [0.82, 0.2], [0.82, 0.29], [0, 0.29]], q = [[0.36, 0.315], [0.72, 0.315], [0.72, 0.385], [0.36, 0.385]];
    K.fill(TRIM, black, g, 0.006); K.bars(TRIM, 0x33373e, g, 4, 'h', 0.3, 0.013); K.fill(TRIM, black, [[0, 0.305], [0.84, 0.305], [0.84, 0.395], [0, 0.395]], 0.006); K.bar(warm, q, 0.05, 0.62, 0.12, 0.88, 0.013); K.bar(amber, q, 0.68, 1, 0.12, 0.88, 0.013); K.fill(GLASS, LENS, q, 0.019); K.line(TRIM, black, [[0, 0.44], [0.86, 0.445]], 0.009); K.badge(0.418, 0.022); K.plate(0.245, 'VICE', 0.15, 0.05, false);
  },
  rear(K, { B, lod }) {
    const q = [[0, 0.57], [0.9, 0.57], [0.9, 0.76], [0, 0.76]];
    K.fill(TRIM, black, q, 0.006); K.bar(red, [[0.36, 0.58], [0.6, 0.58], [0.6, 0.75], [0.36, 0.75]], 0, 1, 0, 1, 0.01); K.bar(red, [[0.62, 0.58], [0.8, 0.58], [0.8, 0.75], [0.62, 0.75]], 0, 1, 0, 1, 0.01); K.bar(amber, [[0.82, 0.58], [0.9, 0.58], [0.9, 0.75], [0.82, 0.75]], 0, 1, 0, 1, 0.01);
    for (let i = 0; i < 6; i++) K.fill(TRIM, 0x111317, [[0, 0.585 + i * 0.03], [0.905, 0.585 + i * 0.03], [0.905, 0.598 + i * 0.03], [0, 0.598 + i * 0.03]], 0.024, 1); // slats across the lamps
    K.plate(0.47, 'VICE 86'); K.fill(TRIM, 0x15171b, [[0, 0.16], [0.86, 0.16], [0.9, 0.33], [0, 0.33]], 0.005); K.pipes([0.4, 0.5], 0.28, 0.034); K.text(METAL, chrome, 'STILETTO', -0.52, 0.8, 0.042, 0.008, 0.01, 0.6);
    // a flat wing on two posts
    crate(B, PAINT, white, [0, 1.06, -2.05], [1.7, 0.035, 0.3], 0.012, [1, 0.9], -0.3); if (lod < 2) for (const s of sides) { crate(B, PAINT, white, [s * 0.62, 0.95, -2.02], [0.04, 0.2, 0.2], 0.012, [1, 0.8]); crate(B, PAINT, white, [s * 0.85, 1.05, -2.05], [0.03, 0.12, 0.32], 0.01); }
  },
  flanks(F, { B, G, lod, Q }) {
    F.door(-0.58, 0.78, 0, 0.23, null);
    for (let i = 0; i < 5; i++) { const y = 0.33 + i * 0.075; if (!lod) for (const s of sides) { const zs = seq(6, -0.86, 0.42), d = (z) => 0.03 * ease((0.44 - z) / 0.35); grid(B, PAINT, white, [0, y - 1, 0], zs, [0, 1], (z, k) => Q.side(z, y + 0.012, s, d(z) * k)); grid(B, PAINT, white, [0, y, 0], zs, [0, 1], (z, k) => Q.side(z, y + 0.012 * (k ? 1 : -1.2), s, k ? d(z) : d(z) * 0.8)); } } // the strakes
    F.panel(TRIM, black, -0.88, 0.3, 0.315, 0.67, 0.003, 5, 2);
    F.deckLine([[1.0, 0.28], [1.0, 0.74], [1.86, 0.66]]); for (const x of [0.36, 0.7]) F.deckLine([[1.42, x], [1.76, x]]); F.deckLine([[1.42, 0.36], [1.42, 0.7]]); F.deckLine([[1.76, 0.36], [1.76, 0.7]]); // pop-up lamp lids
    if (!lod) { for (let i = 0; i < 7; i++) for (const s of sides) { const z = -1.2 - i * 0.11; grid(B, TRIM, black, [0, -3, 0], [0, 0.62], [0, 1], (x, k) => { const p = Q.deckX(z - 0.075 * k, s * Math.max(0.001, x), 0.004 + 0.02 * k); return p; }); } wipers(B, G); aerial(B, -0.8, 0.86, -1.3, 0.55, -0.25); }
    F.mirror(0.5, { y: 0.1, size: [0.075, 0.045, 0.06], square: true });
  },
};
// The convertible, roof down, with cream leather.
const DROPTOP = {
  ...COUPE, clear: 0.14, r: 0.335, ax: [-1.3, 1.42], low: 0.24, flare: 0.012, shelf: [0.075, 0.055], crown: 2.6, dome: 0.018, vee: 0.4, flank: [[0, 0], [0.16, 0.012], [0.45, 0.026], [0.75, 0.01], [0.86, 0.016], [1, 0.05]], sill: [PAINT, white],
  plan: [[-1.95, 0.87], [-1.3, 0.925], [0, 0.9], [1.42, 0.925], [1.9, 0.87]], shoulder: [[-1.95, 0.83], [-1.3, 0.84], [0, 0.79], [1.42, 0.77], [1.9, 0.7]], belt: [[-1.95, 0.915], [-1.3, 0.92], [-0.2, 0.875], [0.7, 0.86], [1.42, 0.84], [1.9, 0.755]], deck: [[-1.95, 0.955], [-1.0, 0.97], [0.8, 0.925], [1.42, 0.89], [1.9, 0.79]],
  nose: { len: 0.35, n: 2.7, lead: 0.69, prof: [[0.14, 0.85], [0.26, 0.97], [0.42, 1], [0.58, 0.98], [0.7, 0.88]] }, tail: { len: 0.3, n: 2.9, lead: 0.9, low: 0.32, prof: [[0.14, 0.84], [0.28, 0.97], [0.5, 1], [0.7, 0.97], [0.9, 0.93]] },
  cab: { open: true, noBack: true, a0: 0.62, a1: 0.16, c0: -0.98, c1: -0.98, f0: [0.86, 0.91], f1: 0.28, r0: [-1.0, 0.96], r1: -1, top: [[-1, 1.285], [0.3, 1.285]], wide: [[-1, 0.6], [0.3, 0.6]], drop: 0.045, bays: [], screenQ: 0.93, scuttlePaint: true },
  wheel: { width: 0.23, n: 14, sw: 0.02, hex: 0xb4bac3, face: 0xe6e9ed, rim: 0.7, capHex: 0xe6e9ed }, seat: { driver: 0, mate: 3, z: -0.22, eye: 1.12, hex: 0xe6dac0, back: null }, lamp: [0.68, 0.61], tailLamp: [0.66, 0.76],
  front(K) {
    const q = [[0.5, 0.545], [0.84, 0.56], [0.84, 0.67], [0.5, 0.665]], g = [[0, 0.5], [0.36, 0.5], [0.4, 0.66], [0, 0.665]];
    K.fill(TRIM, black, g, 0.005); K.bars(METAL, 0xb7bec7, g, 5, 'h', 0.24, 0.014); K.ring(METAL, chrome, [[0.36, 0.495], [0.41, 0.668], [-0.41, 0.668], [-0.36, 0.495]], 0.018, 0.016, false); K.badge(0.58, 0.045);
    K.fill(TRIM, 0x141920, q, 0.006); for (const u of [0.24, 0.6]) { const [x, y] = K.within(q, u, 0.5); K.eye(x, y, 0.042, ice, 0.011); } K.bar(amber, q, 0.84, 0.96, 0.15, 0.85); K.fill(GLASS, LENS, q, 0.021); K.ring(METAL, chrome, q, 0.01, 0.012);
    K.fill(TRIM, black, [[0, 0.22], [0.6, 0.22], [0.68, 0.36], [0, 0.37]], 0.005); K.plate(0.4, 'SUNNY', 0.16, 0.058, false); K.line(TRIM, black, [[0, 0.685], [0.42, 0.69], [0.86, 0.695]], 0.007);
  },
  rear(K, { B, stop, lod, Q }) {
    const q = [[0.5, 0.69], [0.87, 0.695], [0.87, 0.83], [0.46, 0.825]];
    K.fill(GLASS, REDLENS, q, 0.006, 2); K.bar(red, q, 0.04, 0.96, 0.68, 0.92, 0.013); K.bar(red, q, 0.04, 0.96, 0.08, 0.26, 0.013); K.part(TRIM, 0xe6dad4, q, 0.08, 0.4, 0.34, 0.6, 0.012); K.part(TRIM, 0xb0601a, q, 0.48, 0.9, 0.34, 0.6, 0.012); K.ring(METAL, chrome, q, 0.01, 0.01);
    K.plate(0.64, 'BREEZE'); K.badge(0.82, 0.04); K.line(METAL, chrome, [[0, 0.865], [0.8, 0.86]], 0.012, 0.012); K.line(TRIM, black, [[0, 0.52], [0.5, 0.52], [0.6, 0.57], [0.61, 0.69]], 0.008); K.fill(TRIM, gloss, [[0, 0.18], [0.66, 0.19], [0.72, 0.32], [0, 0.33]], 0.005); K.pipes([0.5], 0.26, 0.038, 1.3);
    if (!lod) { for (const s of sides) grid(stop, PAINT, red, [0, 0.9, 9], [0, 0.14], [0, 1], (x, k) => { const p = Q.deckX(-2.02, s * x, 0.012 + 0.018 * k); return [p[0], p[1], -2.03]; }); }
    // the folded hood under its cover, behind the seats
    crate(B, TRIM, 0x2c2824, [0, 0.965, -1.12], [1.32, 0.11, 0.34], 0.045, [0.95, 0.8]);
  },
  flanks(F, { B, G, lod }) {
    F.door(-0.72, 0.64, 0.05, 0.27, { metal: true, y: -0.05 }); F.deckLine([[0.92, 0.68], [1.42, 0.68], [1.88, 0.58]]); F.deckLine([[-1.32, 0.66], [-1.94, 0.62]]); F.line([[-0.98, 0.93], [0.6, 0.875]].map(([z]) => [z, F.top(z) - 0.012]), 0.014, chrome, METAL, 0.006); F.line([[-0.86, 0.29], [0.98, 0.29]], 0.016, chrome, METAL, 0.012);
    F.mirror(0.46, { y: 0.075 });
    if (!lod) { wipers(B, G); const T = (q, k) => G.front(Math.abs(q), k, Math.sign(q) || 1, 0.006); ribbon(B, METAL, chrome, (q, k) => T(q, k), seq(6, -0.98, 0.98).map((q) => [q, 0.985]), 0.05, [0, 0, -9]); for (const s of sides) crate(B, TRIM, 0xe6dac0, [s * 0.36, 0.72, -0.86], [0.56, 0.42, 0.14], 0.05, [0.9, 0.9], -0.2); crate(B, TRIM, 0x3a2f26, [0, 0.7, -0.15], [0.2, 0.14, 0.7], 0.03); }
  },
};

// ---------------------------------------------------------------- pickups

const bedOf = (B, Q, { z1, floor = 0.74, cap = 0x1a1c20, wall = 0x1b1d22, slot = TRIM, load = null }) => {
  const { lod, za, edge, T, c } = Q, zs = seq(lod ? 1 : 4, za, z1), wIn = 0.075;
  for (const s of sides) {
    grid(B, slot, slot === PAINT ? white : cap, [0, -4, 0], zs, [0, 1], (z, k) => [s * (edge(z) - wIn * k), T(z) + 0.004, z]);
    grid(B, TRIM, wall, [s * 9, 1, 0], zs, 1, (z, k) => [s * (edge(z) - wIn), mix(floor, T(z) + 0.004, k), z]);
    if (lod < 2) crate(B, TRIM, wall, [s * (edge(c.ax[0]) - 0.2), floor + 0.12, c.ax[0]], [0.26, 0.24, 0.86], 0.06);
  }
  const w = edge(z1) - wIn;
  grid(B, TRIM, 0x16181c, [0, -4, 0], [-w, w], [za + 0.02, z1], (x, z) => [x, floor, z]);
  if (!lod) for (let i = -4; i <= 4; i++) grid(B, TRIM, 0x2b2e35, [0, -4, 0], [i * 0.15 - 0.03, i * 0.15 + 0.03], [za + 0.03, z1 - 0.02], (x, z) => [x, floor + 0.012, z]);
  grid(B, PAINT, white, [0, 1, z1 + 9], [-edge(z1) + 0.01, edge(z1) - 0.01], 1, (x, k) => [x, mix(floor, T(z1), k), z1]); // back of the cab
  grid(B, TRIM, wall, [0, 1, za - 9], [-w, w], 1, (x, k) => [x, mix(floor, T(za), k), za + 0.02]);
  load?.(B, lod, floor);
};
const TRUCKLET = {
  hl: 2.64, hw: 0.99, clear: 0.27, r: 0.405, ax: [-1.58, 1.72], low: 0.42, gap: 0.07, arch: 2.5, flare: 0.012, shelf: [0.05, 0.04], crown: 3.6, dome: 0.035, vee: 0.62, clad: null, bed: true, sill: [TRIM, 0x1a1c20], lift: [0.1, 0.05],
  plan: [[-2.58, 0.92], [-1.58, 0.945], [0, 0.93], [1.72, 0.945], [2.4, 0.9]], shoulder: [[-2.58, 1.1], [1.72, 1.08], [2.4, 1.04]], belt: [[-2.58, 1.19], [-0.8, 1.19], [-0.78, 1.17], [1.0, 1.165], [1.72, 1.15], [2.4, 1.09]], deck: [[-2.58, 1.19], [1.0, 1.215], [1.72, 1.205], [2.4, 1.13]],
  nose: { len: 0.25, n: 4, lead: 1.04, prof: [[0.27, 0.8], [0.42, 0.97], [0.58, 1], [0.9, 0.97], [1.05, 0.9]] }, tail: { len: 0.07, n: 9, lead: 1.17, low: 0.62, sill: [TRIM, 0x1a1c20], prof: [[0.27, 0.2], [0.55, 0.9], [0.7, 0.92], [1.0, 1], [1.17, 0.9]] },
  cab: { a0: 0.88, a1: 0.34, c0: -0.76, c1: -0.6, f0: [1.1, 1.2], f1: 0.46, r0: [-0.8, 1.17], r1: -0.64, top: [[-0.7, 1.8], [0, 1.86], [0.5, 1.83]], wide: [[-0.7, 0.67], [0.3, 0.68]], drop: 0.05, bow: 0.018, bays: [[0.055, 'p'], [0.48, 'g'], [0.535, 'b'], [0.93, 't'], [1, 'p']], back: { q: 0.8, k0: 0.12, k1: 0.86, hex: TINT }, beltLine: [TRIM, gloss], frame: [TRIM, gloss], header: 0.9, shelfY: null },
  wheel: { width: 0.26, n: 6, sw: 0.075, twin: 0.14, hex: 0x3a3e46, face: 0xb4b9c1, rim: 0.66 }, seat: { driver: 0, z: 0.2, eye: 1.6, back: -0.45 }, lamp: [0.76, 0.9], tailLamp: [0.86, 0.98],
  front(K, { B, lod }) {
    const g = [[0, 0.68], [0.6, 0.68], [0.64, 1.0], [0, 1.01]], q = [[0.67, 0.78], [0.92, 0.79], [0.91, 1.0], [0.69, 1.0]];
    K.fill(TRIM, black, g, 0.006); K.bars(TRIM, 0x3b3f47, g, 4, 'h', 0.36, 0.02); K.fill(TRIM, 0x17191d, [[0, 0.81], [0.62, 0.81], [0.625, 0.88], [0, 0.88]], 0.026); K.text(METAL, chrome, 'PALMETTO', 0, 0.845, 0.05, 0.01, 0.034, 0.8); K.ring(TRIM, gloss, [[0.62, 0.67], [0.66, 1.015], [-0.66, 1.015], [-0.62, 0.67]], 0.035, 0.02, false);
    K.fill(TRIM, 0x14181e, q, 0.006); for (const k of [0.3, 0.68]) { const [x, y] = K.within(q, 0.44, k); K.eye(x, y, 0.042, ice, 0.012); } K.bar(ice, q, 0.06, 0.94, 0.9, 0.98, 0.013); K.bar(ice, q, 0.86, 0.95, 0.06, 0.9, 0.013); K.bar(amber, q, 0.1, 0.8, 0.03, 0.12, 0.013); K.fill(GLASS, LENS, q, 0.022); K.ring(TRIM, black, q, 0.012, 0.01);
    K.fill(METAL, 0x9fa6af, [[0, 0.5], [0.92, 0.51], [0.93, 0.63], [0, 0.63]], 0.014); K.fill(TRIM, black, [[0, 0.44], [0.5, 0.44], [0.46, 0.55], [0, 0.55]], 0.02); K.disc(K.lit, PAINT, warm, 0.74, 0.56, 0.032, 0.02, 8); if (!lod) { B.box(0, 0.565, 2.645, 0.34, 0.12, 0.006, plate, TRIM); letters(B, TRIM, 0x1d5a4c, 'CORAL 9', 0.07, 0.012, (r, u) => [r, 0.565 + u, 2.6495], [0, 0, 0], 0.45); } K.line(TRIM, black, [[0, 1.03], [0.9, 1.035]], 0.009);
  },
  rear(K, all) {
    const { B, lod, stop, G, Q } = all, q = [[0.79, 0.8], [0.925, 0.8], [0.925, 1.14], [0.79, 1.14]];
    bedOf(B, Q, { z1: -0.86 }); K.fill(GLASS, REDLENS, q, 0.008, 2); K.bar(red, q, 0.1, 0.9, 0.6, 0.94, 0.014); K.bar(red, q, 0.1, 0.9, 0.04, 0.22, 0.014); K.part(TRIM, 0xe6dad4, q, 0.1, 0.9, 0.28, 0.42, 0.013); K.part(TRIM, 0xb0601a, q, 0.1, 0.9, 0.44, 0.56, 0.013); K.ring(TRIM, black, q, 0.012, 0.01);
    K.line(TRIM, black, [[0, 0.7], [0.765, 0.7], [0.765, 1.18]], 0.012); K.fill(TRIM, black, [[0, 1.04], [0.13, 1.04], [0.13, 1.1], [0, 1.1]], 0.007); if (!lod) K.fill(TRIM, satin, [[0, 1.05], [0.1, 1.05], [0.1, 1.08], [0, 1.08]], 0.018); K.text(TRIM, 0x14161a, 'PALMETTO', 0, 0.9, 0.085, 0.017, 0.006, 0.9);
    crate(B, METAL, 0xaab1b9, [0, 0.55, -2.58], [1.78, 0.16, 0.14], 0.025); if (lod < 2) { crate(B, TRIM, black, [0, 0.632, -2.56], [1.0, 0.02, 0.15], 0.006); crate(B, TRIM, 0x202329, [0, 0.44, -2.52], [0.12, 0.08, 0.22], 0.02); }
    if (!lod) { B.box(0, 0.55, -2.648, 0.32, 0.125, 0.006, plate, TRIM); letters(B, TRIM, 0x1d5a4c, 'PAL 88', 0.075, 0.012, (r, u) => [-r, 0.55 + u, -2.6515], [0, 0, 0], 0.5); }
    if (!lod) { B.box(0, G.top(-0.68) - 0.055, G.roof(0, 0)[2] - 0.022, 0.32, 0.034, 0.03, black, TRIM); stop.box(0, G.top(-0.68) - 0.055, G.roof(0, 0)[2] - 0.039, 0.2, 0.02, 0.004, red, PAINT); } K.pipes([0.62], 0.36, 0.036);
  },
  flanks(F, { B, G, lod }) {
    F.door(0.02, 0.9, 0, 0.46, { metal: false, dark: true, y: -0.05 }); F.door(-0.72, 0.005, 0, 0.46, { dark: true, y: -0.05 }); F.line([[-0.85, 0.42], [-0.85, 1.185]], 0.022); F.line([[1.16, 0.5], [1.2, 0.85], [1.05, 1.05], [0.92, 1.16]], 0.007);
    F.deckLine([[1.0, 0.82], [1.72, 0.82], [2.4, 0.78]]); F.mirror(0.7, { y: 0.12, size: [0.08, 0.1, 0.06], slot: TRIM, hex: 0x17191d, square: true }); if (lod < 2) for (const s of sides) crate(B, TRIM, 0x17191d, [s * 0.9, 0.4, 0.1], [0.13, 0.05, 1.7], 0.015);
    F.panel(TRIM, 0x1a1c20, -0.86, -0.84, 0.42, 1.18, 0.002, 1);
    if (!lod) { wipers(B, G); fin(B, G, TRIM, gloss, 0.12); }
  },
};
// The farm truck: one bench seat, two-tone paint, chrome all round, surfboards in the back.
const OLDTIMER = {
  ...TRUCKLET, hl: 2.58, clear: 0.27, r: 0.38, ax: [-1.5, 1.66], low: 0.4, arch: 2.3, plainArch: true, flare: 0, shelf: [0.04, 0.035], crown: 5, dome: 0.02, vee: 0.5, sill: [PAINT, white], flank: [[0, 0], [0.1, 0.012], [0.2, 0.022], [0.3, 0.012], [0.85, 0.02], [1, 0.05]],
  plan: [[-2.52, 0.93], [-1.5, 0.94], [1.66, 0.94], [2.4, 0.915]], shoulder: [[-2.52, 1.02], [2.4, 0.99]], belt: [[-2.52, 1.09], [1.0, 1.09], [2.4, 1.045]], deck: [[-2.52, 1.09], [1.0, 1.125], [2.4, 1.075]],
  nose: { len: 0.13, n: 7, lead: 1.02, prof: [[0.27, 0.6], [0.45, 0.8], [0.6, 0.95], [0.9, 1], [1.02, 0.95]] }, tail: { len: 0.05, n: 10, lead: 1.075, low: 0.5, prof: [[0.27, 0.2], [0.5, 0.9], [0.7, 1], [1.07, 0.95]] },
  cab: { ...TRUCKLET.cab, a0: 0.78, a1: 0.42, c0: -0.22, c1: -0.1, f0: [0.9, 1.115], f1: 0.52, r0: [-0.26, 1.085], r1: -0.13, top: [[-0.2, 1.71], [0.2, 1.735], [0.55, 1.71]], wide: [[-0.2, 0.68], [0.5, 0.68]], bays: [[0.07, 'p'], [0.86, 'g'], [1, 'p']], frame: [METAL, 0xb2b9c1], beltLine: [METAL, chrome], lineEnd: 0.88, vinyl: 0xf1ece0, back: { q: 0.84, k0: 0.12, k1: 0.86, hex: SIDE } },
  wheel: { width: 0.22, type: 'cap', n: 16, hex: 0xd2d7dd, rim: 0.6, white: true, capHex: 0xc6313a }, seat: { driver: 2, z: 0.24, eye: 1.5, back: null, hex: 0x6d2f26 }, lamp: [0.72, 0.86, 0.03], tailLamp: [0.845, 0.86, 0.02],
  front(K, { B }) {
    const g = [[0, 0.76], [0.56, 0.76], [0.56, 0.96], [0, 0.96]]; K.fill(METAL, 0xbfc5cc, [[0, 0.73], [0.9, 0.73], [0.9, 0.985], [0, 0.985]], 0.006); K.fill(TRIM, black, g, 0.01); K.bars(METAL, chrome, g, 4, 'h', 0.3, 0.018); K.bars(METAL, chrome, g, 5, 'v', 0.1, 0.02);
    K.disc(B, METAL, chrome, 0.72, 0.865, 0.1, 0.012, 14); K.disc(K.lit, PAINT, warm, 0.72, 0.865, 0.075, 0.018, 12); K.fill(TRIM, 0xc87418, [[0.6, 0.67], [0.84, 0.67], [0.84, 0.71], [0.6, 0.71]], 0.008); K.fill(GLASS, LENS, [[0.63, 0.775], [0.81, 0.775], [0.81, 0.955], [0.63, 0.955]], 0.024);
    bar(B, K.E, [[0.46, 0.0], [0.48, 0.055], [0.53, 0.065], [0.6, 0.065], [0.64, 0.05], [0.65, 0]], METAL, chrome, 2.2); K.plate(0.55, 'FARM 3', 0.16, 0.06, false); K.text(TRIM, 0x9a1f28, 'SABAL', 0, 1.03, 0.045, 0.009, 0.012, 0.9);
  },
  rear(K, all) {
    const { B, Q } = all, q = [[0.76, 0.7], [0.925, 0.7], [0.925, 0.98], [0.76, 0.98]];
    bedOf(B, Q, { z1: -0.34, floor: 0.7, slot: PAINT, wall: 0x6e7278, load: surfboards }); K.ring(METAL, chrome, q, 0.014, 0.014); K.fill(GLASS, REDLENS, q, 0.008); K.bar(red, q, 0.08, 0.92, 0.4, 0.95, 0.014); K.bar(amber, q, 0.08, 0.92, 0.22, 0.36, 0.014); K.part(TRIM, 0xe6dad4, q, 0.08, 0.92, 0.04, 0.18, 0.013);
    K.line(TRIM, black, [[0, 0.62], [0.735, 0.62], [0.735, 1.08]], 0.012); K.fill(TRIM, 0xf1ece0, [[0, 0.72], [0.7, 0.72], [0.7, 0.96], [0, 0.96]], 0.004); K.text(TRIM, 0x9a1f28, 'SABAL', 0, 0.84, 0.15, 0.028, 0.009, 0.95);
    bar(B, K.E, [[0.42, 0.0], [0.44, 0.055], [0.49, 0.065], [0.55, 0.065], [0.58, 0.05], [0.59, 0]], METAL, chrome, null); K.plate(0.5, 'KEYS 79', 0.16, 0.06, false); K.pipes([0.6], 0.32, 0.028);
  },
  flanks(F, { B, G, lod, Q }) {
    F.panel(TRIM, 0xf1ece0, -2.51, 2.42, (z) => Math.min(0.86, Math.max(0.58, Q.arch(z) + 0.035)), 0.86, 0.009, 46); F.line([[-2.51, 0.87], [2.42, 0.87]], 0.02, chrome, METAL, 0.014); // the cream band, cut round the wheels
    for (const [a, b] of [[-2.51, -1.95], [-1.05, 1.2], [2.12, 2.42]]) F.line([[a, 0.57], [b, 0.57]], 0.02, chrome, METAL, 0.014);
    F.door(-0.2, 0.86, 0, 0.42, { metal: true, y: -0.04 }); F.line([[-0.32, 0.4], [-0.32, 1.08]], 0.022); F.deckLine([[0.95, 0.8], [2.38, 0.8]]); F.mirror(0.62, { slot: METAL, hex: chrome, square: true, size: [0.06, 0.09, 0.03], y: 0.16 });
    if (!lod) { wipers(B, G); aerial(B, -0.8, 1.09, 1.05, 0.7); }
  },
};
function surfboards(B, lod, floor) {
  for (const [x, hex, stripe, tilt] of [[-0.2, 0xf4e9cf, 0xe4572e, 0.02], [0.16, 0x58c4c0, 0xffffff, -0.03]]) {
    const P = (u, v, d = 0) => { const w = 0.25 * Math.sin(Math.PI * Math.min(1, u * 0.93 + 0.05)) ** 0.55; return [x + v * w + tilt * u, floor + 0.12 + (x > 0 ? 0.1 : 0) + 0.52 * u + 0.05 * u * u + d, -2.56 + 2.12 * u]; };
    grid(B, TRIM, hex, [0, -4, 0], seq(lod ? 3 : 8), [-1, 0, 1], (u, v) => P(u, v)); if (!lod) { grid(B, TRIM, hex, [0, 9, 0], seq(8), [-1, 1], (u, v) => P(u, v, -0.05)); grid(B, TRIM, hex, [0, -1, -9], seq(8), [0, 1], (u, v) => P(u, x > 0 ? 1 : -1, -0.05 * v)); grid(B, TRIM, stripe, [0, -4, 0], seq(8), [-0.1, 0.1], (u, v) => P(u, v, 0.004)); }
  }
}

// ---------------------------------------------------------------- vans

const COURIER = {
  hl: 2.585, hw: 0.99, clear: 0.2, r: 0.36, ax: [-1.6, 1.72], low: 0.36, gap: 0.065, flare: 0.006, arch: 2.2, shelf: [0.012, 0.012], crown: 2.4, dome: 0.01, flank: [[0, 0], [0.2, 0.004], [0.5, 0.012], [0.85, 0.016], [1, 0.045]], lift: [0.06, 0.05],
  plan: [[-2.45, 0.93], [-1.6, 0.945], [1.2, 0.94], [1.72, 0.925], [2.15, 0.86]], shoulder: [[-2.45, 1.08], [1.2, 1.05], [2.15, 0.93]], belt: [[-2.45, 1.16], [0.9, 1.15], [1.5, 1.12], [2.15, 0.99]], deck: [[-2.45, 1.16], [1.6, 1.225], [1.8, 1.17], [2.15, 1.04]],
  nose: { len: 0.45, n: 2.8, lead: 0.92, prof: [[0.2, 0.88], [0.34, 0.98], [0.5, 1], [0.75, 0.96], [0.92, 0.85]] }, tail: { len: 0.1, n: 6, lead: 1.14, low: 0.42, prof: [[0.2, 0.6], [0.4, 0.95], [0.6, 1], [1.14, 0.96]] },
  cab: { a0: 1.55, a1: 0.82, c0: -2.46, c1: -2.4, f0: [1.88, 1.19], f1: 1.0, r0: [-2.555, 1.155], r1: -2.49, top: [[-2.5, 2.07], [-1, 2.12], [0.6, 2.12], [1.05, 2.07]], wide: [[-2.45, 0.8], [0.6, 0.8], [1, 0.76]], drop: 0.075, bow: 0.03, flat: 4, bays: [[0.035, 'p'], [0.28, 'g'], [1, 'p']], beltLine: [TRIM, gloss], lineEnd: 0.28, frame: [TRIM, gloss], header: 0.86, back: { q0: 0.09, q: 0.8, k0: 0.2, k1: 0.82, hex: TINT }, screenQ: 0.94, shelfY: null },
  wheel: { width: 0.22, type: 'steel', hex: 0x9aa0a8, capHex: 0x2b2e34, rim: 0.64 }, seat: { driver: 0, z: 0.72, back: null, eye: 1.62 }, lamp: [0.68, 0.82], tailLamp: [0.86, 0.95],
  front(K) {
    const q = [[0.5, 0.7], [0.82, 0.73], [0.84, 0.92], [0.6, 0.86]], g = [[0, 0.62], [0.46, 0.62], [0.5, 0.76], [0, 0.78]];
    K.fill(TRIM, plastic, [[0, 0.34], [0.9, 0.35], [0.9, 0.6], [0, 0.6]], 0.005); K.fill(TRIM, black, g, 0.006); K.bars(TRIM, 0x40444c, g, 3, 'h', 0.35, 0.014); K.fill(TRIM, black, [[0, 0.4], [0.5, 0.4], [0.5, 0.5], [0, 0.5]], 0.01); K.disc(K.lit, PAINT, warm, 0.68, 0.46, 0.032, 0.014, 8);
    K.fill(TRIM, 0x1a1f26, q, 0.006); const [x, y] = K.within(q, 0.48, 0.45); K.eye(x, y, 0.058, warm, 0.012); K.bar(amber, q, 0.78, 0.94, 0.2, 0.8, 0.013); K.bar(ice, q, 0.05, 0.7, 0.06, 0.15, 0.013); K.fill(GLASS, LENS, q, 0.022); K.ring(TRIM, black, q, 0.011, 0.01); K.badge(0.86, 0.05); K.plate(0.545, 'MNG 20', 0.17, 0.06, false); K.line(TRIM, black, [[0, 0.93], [0.6, 0.945], [0.86, 0.95]], 0.009);
  },
  rear(K, all) {
    const { B, stop, lod, G } = all, q = [[0.83, 0.72], [0.935, 0.72], [0.935, 1.14], [0.83, 1.14]];
    K.fill(GLASS, REDLENS, q, 0.007, 3); K.bar(red, q, 0.12, 0.88, 0.62, 0.95, 0.013); K.bar(red, q, 0.12, 0.88, 0.05, 0.22, 0.013); K.part(TRIM, 0xe6dad4, q, 0.12, 0.88, 0.26, 0.4, 0.012); K.part(TRIM, 0xb0601a, q, 0.12, 0.88, 0.43, 0.58, 0.012); K.ring(TRIM, black, q, 0.011, 0.009);
    K.line(TRIM, black, [[0, 0.5], [0, 1.16]], 0.016, 0.004, false); K.line(TRIM, black, [[0, 0.5], [0.8, 0.5], [0.8, 1.16]], 0.011); K.fill(TRIM, plastic, [[0, 0.3], [0.9, 0.3], [0.9, 0.46], [0, 0.46]], 0.01); K.fill(TRIM, black, [[0.06, 0.86], [0.12, 0.86], [0.12, 0.97], [0.06, 0.97]], 0.012);
    if (!lod) { for (const s of sides) { ribbon(B, TRIM, black, (a, k) => G.back(a, k, s, 0.006), [[0.02, 0], [0.02, 0.97]], 0.02, [0, 1, 9]); ribbon(B, TRIM, black, (a, k) => G.back(a, k, s, 0.006), [[0.93, 0], [0.93, 0.97], [0, 0.97]], 0.014, [0, 1, 9]); for (const y of [0.62, 1.05]) crate(B, TRIM, satin, [s * 0.86, y, -2.555], [0.12, 0.04, 0.03], 0.008); ribbon(B, TRIM, black, (a, k) => G.back(a, k, s, 0.012), [[0.4, 0.16], [0.2, 0.42]], 0.03, [0, 1, 9]); }
      B.box(-0.42, 0.72, -2.592, 0.33, 0.13, 0.008, plate, TRIM); letters(B, TRIM, 0x1d5a4c, 'MNG 20', 0.075, 0.012, (r, u) => [-0.42 - r, 0.72 + u, -2.5965], [0, 0, 0], 0.5); }
    if (lod < 2) grid(stop, PAINT, red, [0, 1, 9], [-0.1, 0, 0.1], [0.9, 0.93], (a, k) => G.back(Math.abs(a), k, Math.sign(a) || 1, 0.01));
    this.livery?.(all);
  },
  flanks(F, all) {
    const { B, G, lod } = all, wall = wallOf(all);
    F.door(0.52, 1.5, 0, 0.4, { dark: true, y: -0.02 }); F.door(-0.55, 0.5, 0, 0.4, null); F.mirror(1.32, { y: 0.16, size: [0.075, 0.13, 0.06], slot: TRIM, hex: 0x17191d, square: true }); F.panel(TRIM, plastic, -1.1, 1.2, 0.5, 0.6, 0.01, 6);
    if (!lod) { for (const s of sides) for (const [path, w] of [[[[0.5, 1.15], [0.5, 1.98]], 0.012], [[[-0.55, 1.15], [-0.55, 1.98]], 0.012], [[[-0.55, 1.98], [0.5, 1.98]], 0.01], [[[-1.75, 1.13], [-0.5, 1.13]], 0.026]]) ribbon(B, TRIM, black, (z, y) => wall(s, z, y, 0.004), path.flatMap((p, i) => (i ? seq(4).slice(1).map((k) => lerp2(path[i - 1], p, k)) : [p])), w, [-4 * s, 1, 0]); wipers(B, G); for (const s of sides) crate(B, TRIM, satin, [s * 0.955, 1.02, 0.4], [0.03, 0.12, 0.035], 0.008); }
  },
  // Mango Mail: a made-up courier. A sweep of orange and magenta over whatever colour the van is.
  livery({ B, lod, G, Q, c }) {
    if (lod === 2) return;
    const wall = wallOf({ Q, G, c });
    for (const s of sides) {
      const ctr = [-4 * s, 1, 0], sweep = (z, k) => { const u = (0.48 - z) / 2.9, y0 = 0.62 + 0.32 * u ** 1.6; return [y0, y0 + 0.16 + 0.34 * u][k]; };
      const band = (hex, a, b, d) => grid(B, TRIM, hex, ctr, seq(lod ? 3 : 18, 0.46, -2.42), lod ? 1 : [0, 0.5, 1], (z, k) => { const y0 = sweep(z, 0), h = sweep(z, 1) - y0; return wall(s, z, Math.max(y0 + h * mix(a, b, k), lod ? 0 : Q.arch(z) + 0.07), d + (lod ? 0.03 : 0)); });
      band(0xff8a1f, 0, 0.62, 0.012); band(0xe0357c, 0.62, 1, 0.012);
      if (!lod) { const text = (word, z, y, size, hex) => letters(B, TRIM, hex, word, size, size * 0.17, (r, u) => wall(s, z + s * -r, y + u, 0.009), ctr, 0.8); text('MANGO', -1.0, 1.72, 0.3, 0xe0357c); text('MAIL', -1.0, 1.4, 0.2, 0xff8a1f); }
    }
  },
};
const TRADE = {
  ...COURIER, seat: { driver: 1, mate: 2, z: 0.72, back: null, eye: 1.62 },
  livery({ B, lod, G, Q, c }) { // roof rack with ladders and a pipe tube
    if (lod === 2) return;
    const wall = wallOf({ Q, G, c });
    for (const z of [0.3, -0.75, -1.8]) { rail(B, METAL, 0x8d949d, [[-0.74, 2.05, z], [-0.72, 2.2, z], [0.72, 2.2, z], [0.74, 2.05, z]], 0.017, lod ? 3 : 5); }
    for (const x of [-0.5, -0.12]) rail(B, METAL, 0xb9bfc7, [[x, 2.245, 0.75], [x, 2.245, -2.4]], 0.025, 4);
    if (!lod) for (let i = 0; i < 11; i++) B.box(-0.31, 2.245, 0.6 - i * 0.28, 0.38, 0.022, 0.03, 0xb9bfc7, METAL);
    rail(B, TRIM, 0xe4e4de, [[0.42, 2.27, 0.7], [0.42, 2.27, -2.3]], 0.065, lod ? 5 : 8); for (const z of [0.7, -2.3]) crate(B, TRIM, 0x2a63a8, [0.42, 2.27, z], [0.15, 0.15, 0.06], 0.02);
    if (!lod) for (const s of sides) { const text = (word, y, size, hex) => letters(B, TRIM, hex, word, size, size * 0.18, (r, u) => wall(s, -1.05 - s * r, y + u, 0.008), [-4 * s, 1, 0], 0.72); text('KEYS COOL AIR', 1.62, 0.17, 0x1f5fa6); text('305 555 0142', 1.36, 0.11, 0x4a4f57); }
  },
};
// The family minivan: long glass, sliding doors, roof rails.
const MINI = {
  ...COURIER, clear: 0.17, r: 0.35, ax: [-1.5, 1.6], low: 0.3, gap: 0.055, flare: 0.01, shelf: [0.06, 0.045], sill: [PAINT, white], arch: 2, flank: undefined,
  plan: [[-2.25, 0.915], [-1.5, 0.94], [1.0, 0.935], [1.6, 0.935], [2.15, 0.87]], shoulder: [[-2.25, 1.0], [0, 0.94], [1.6, 0.87], [2.15, 0.8]], belt: [[-2.25, 1.1], [0, 1.05], [1.0, 1.02], [1.6, 0.96], [2.15, 0.865]], deck: [[-2.25, 1.12], [1.3, 1.08], [1.6, 1.03], [2.15, 0.91]],
  nose: { len: 0.45, n: 2.6, lead: 0.8, prof: [[0.17, 0.88], [0.3, 0.98], [0.46, 1], [0.65, 0.97], [0.8, 0.88]] }, tail: { len: 0.3, n: 3.2, lead: 1.08, low: 0.4, prof: [[0.17, 0.84], [0.34, 0.97], [0.5, 1], [0.8, 0.955], [1.08, 0.9]] },
  cab: { a0: 1.15, a1: 0.3, c0: -2.24, c1: -1.9, f0: [1.45, 1.06], f1: 0.44, r0: [-2.48, 1.1], r1: -2.05, top: [[-2.05, 1.7], [-0.8, 1.775], [0, 1.775], [0.5, 1.74]], wide: [[-2, 0.66], [-0.4, 0.71], [0.4, 0.69]], bays: [[0.055, 'p'], [0.13, 'g'], [0.15, 'b'], [0.4, 'g'], [0.43, 'b'], [0.68, 't'], [0.71, 'b'], [0.93, 't'], [1, 'p']], frame: [TRIM, gloss], beltLine: [METAL, chrome], lineEnd: 0.93, back: { q: 0.88, hex: TINT }, header: 0.88 },
  wheel: { width: 0.22, n: 10, sw: 0.036, hex: 0x9298a2, face: 0xc3c8d0, rim: 0.69 }, seat: { driver: 3, z: 0.28, eye: 1.46, back: -0.8, child: 2, hex: 0x4c4a48 }, lamp: [0.72, 0.72], tailLamp: [0.84, 0.98],
  front(K) {
    const q = [[0.48, 0.66], [0.84, 0.69], [0.86, 0.79], [0.5, 0.745]], g = [[0, 0.33], [0.54, 0.33], [0.6, 0.6], [0, 0.63]];
    K.fill(TRIM, black, g, 0.005); K.bars(METAL, 0x9ba3ad, g, 5, 'h', 0.2, 0.014); K.fill(TRIM, black, [[0, 0.67], [0.48, 0.665], [0.5, 0.74], [0, 0.745]], 0.005); K.line(METAL, chrome, [[0, 0.68], [0.5, 0.676]], 0.012, 0.012); K.badge(0.708, 0.045);
    K.fill(TRIM, 0x14181e, q, 0.006); for (const u of [0.3, 0.54]) { const [x, y] = K.within(q, u, 0.42); K.eye(x, y, 0.032, ice, 0.011); } K.bar(ice, q, 0.03, 0.95, 0.8, 0.94, 0.013); K.bar(amber, q, 0.74, 0.92, 0.2, 0.55, 0.012); K.fill(GLASS, LENS, q, 0.021); K.fill(TRIM, black, [[0.66, 0.36], [0.84, 0.39], [0.83, 0.5], [0.7, 0.48]], 0.006); K.plate(0.47, 'MOM 305', 0.17, 0.06, false); K.line(TRIM, black, [[0, 0.79], [0.5, 0.795], [0.85, 0.815]], 0.008);
  },
  rear(K, all) {
    const q = [[0.62, 0.92], [0.9, 0.925], [0.88, 1.05], [0.6, 1.045]];
    K.fill(GLASS, REDLENS, q, 0.006, 2); K.bar(red, q, 0.03, 0.97, 0.72, 0.92, 0.013); K.bar(red, q, 0.03, 0.97, 0.08, 0.24, 0.013); K.part(TRIM, 0xe6dad4, q, 0.05, 0.4, 0.32, 0.62, 0.012); K.part(TRIM, 0xb0601a, q, 0.46, 0.9, 0.32, 0.62, 0.012); K.ring(TRIM, black, q, 0.01, 0.009); K.line(METAL, chrome, [[0, 0.955], [0.6, 0.96]], 0.03, 0.012); K.plate(0.82, 'MOM 305'); K.badge(1.03, 0.045);
    K.line(TRIM, black, [[0, 0.54], [0.66, 0.54], [0.74, 0.6], [0.75, 0.92]], 0.009); K.line(TRIM, black, [[0.74, 0.72], [0.93, 0.73]], 0.008); K.fill(TRIM, plastic, [[0, 0.24], [0.8, 0.25], [0.86, 0.4], [0, 0.42]], 0.006); K.light(0xa00d18, [[0.66, 0.46], [0.88, 0.465], [0.88, 0.49], [0.66, 0.485]], 0.007); K.pipes([0.6], 0.3, 0.034); lid(all, { out: 0.16, w: 0.92 }); if (!all.lod) rearWiper(all.B, all.G);
    for (const [x, h] of [[-0.52, 0.09], [-0.455, 0.08], [-0.4, 0.055], [-0.355, 0.045]]) { K.line(TRIM, 0xf4f4ef, [[x, 0.67], [x, 0.67 + h * 0.75]], 0.022, 0.006, false); K.line(TRIM, 0xf4f4ef, [[x, 0.67 + h * 0.83], [x, 0.67 + h]], 0.018, 0.006, false); } // the family, as stickers
  },
  flanks(F, { B, G, lod }) {
    F.door(0.14, 1.1, 0, null); F.door(-1.12, 0.125, 0.18, null); F.line([[-2.2, 0.98], [-1.05, 0.965]], 0.016); F.line([[1.24, 0.3], [1.28, 0.6], [1.22, 0.86], [1.16, 1.01]], 0.007); F.deckLine([[1.36, 0.72], [1.65, 0.68], [2.15, 0.56]]); F.mirror(0.9, { y: 0.095, size: [0.075, 0.06, 0.07] }); roofRails(B, G, lod, { q: 0.93, j0: 0.08, j1: 0.86, hex: 0x9aa1ab }); F.panel(METAL, chrome, -0.96, 1.16, 0.31, 0.33, 0.01, 5);
    if (!lod) { fin(B, G, PAINT, white, 0.1); wipers(B, G); }
  },
};

// ---------------------------------------------------------------- cabs and patrol cars

/** Dress a saloon as a taxi: roof sign, chequers down the doors, a number on the wing. */
function taxi(base, sign) {
  return { ...base, seat: { ...base.seat, driver: 3, mate: null, child: sign ? 1 : undefined },
    flanks(F, all) {
      base.flanks.call(this, F, all);
      const { B, G, lod, lit, Q } = all, [, y, z] = G.roof(0.62, 0), n = 22, y0 = sign ? 0.62 : 0.68, h = 0.055;
      if (!lod) for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = mix(-0.9, 0.95, i / n), b = mix(-0.9, 0.95, (i + 1) / n); F.panel(TRIM, (i + j) % 2 ? 0xf3efe2 : 0x101114, a, b, y0 + j * h, y0 + (j + 1) * h, 0.007, 1); }
      else F.panel(TRIM, 0x5e5a50, -0.9, 0.95, y0, y0 + 2 * h, 0.007, 1);
      crate(B, TRIM, black, [0, y + 0.012, z], [0.66, 0.04, 0.24], 0.012);
      if (lod) lit.box(0, y + 0.1, z, 0.58, 0.14, 0.16, 0xffeeb0, PAINT); else { crate(lit, PAINT, 0xffe9a0, [0, y + 0.1, z], [0.58, 0.14, 0.19], 0.03, [0.94, 0.7]); for (const s of sides) letters(B, TRIM, 0x141518, 'TAXI', 0.085, 0.017, (r, u) => [s * r, y + 0.1 + u, z + s * (0.0985 - 0.2 * (u + 0.07))], [0, y, z], 0.95); }
      if (!lod) for (const s of sides) letters(B, TRIM, 0x141518, '305', 0.1, 0.018, (r, u) => Q.side(-1.67 - s * r, 0.818 + u, s, 0.006), [-4 * s, 0.4, 0], 0.7);
    } };
}
/** Dress a saloon as a patrol car. world.js lights the two lamps on the bar at (x +-0.25, y 1.51, z -0.29). */
function patrol(base, two) {
  return { ...scaled(base, two ? 1 : 0.992, 1.03), sill: [TRIM, plastic], wheel: { width: 0.22, type: 'steel', hex: 0x23262b, capHex: chrome, rim: 0.66 }, seat: { ...base.seat, driver: 2, mate: 0, hex: 0x1c1d22 }, front(K, all) {
    base.front.call(this, K, all);
    const { B, lod } = all, z = 2.377; if (lod === 2) return; // push bar
    for (const s of sides) { crate(B, TRIM, 0x15171b, [s * 0.3, 0.5, z], [0.05, 0.44, 0.04], 0.012); if (!lod) rail(B, TRIM, 0x15171b, [[s * 0.3, 0.69, z], [s * 0.6, 0.64, z - 0.07], [s * 0.66, 0.5, z - 0.12], [s * 0.6, 0.38, z - 0.07], [s * 0.3, 0.34, z]], 0.017, 5); }
    for (const y of [0.4, 0.62]) crate(B, TRIM, 0x15171b, [0, y, z], [0.6, 0.05, 0.036], 0.012);
  }, flanks(F, all) {
    base.flanks.call(this, F, all);
    const { B, lod, Q } = all, navy = 0x14284f, gold = 0xe0aa3a, top = (z) => Q.S(z) - 0.03, z0 = -1.95, z1 = 1.98;
    F.panel(TRIM, navy, z0, z1, (z) => Math.min(top(z) - 0.001, Math.max(top(z) - 0.2 - 0.05 * ease((z + 1) / 2), Q.arch(z) + 0.05)), top, 0.007, 40, 1);
    F.line(seq(20, z0, z1).map((z) => [z, top(z) + 0.012]), 0.014, gold, TRIM, 0.007);
    if (!lod) for (const s of sides) letters(B, TRIM, 0xf4f4ee, 'PATROL', 0.13, 0.024, (r, u) => Q.side(0.16 - s * r, top(0.1) - 0.115 + u, s, 0.011), [-4 * s, 0.4, 0], 0.85);
    const y = 1.462, z = -0.29; // the bar: a tray, a middle hub and clear ends either side of the flashing lamps
    crate(B, TRIM, 0x0f1013, [0, y, z], [1.08, 0.03, 0.3], 0.012); crate(B, TRIM, 0x1a1c21, [0, 1.51, z], [0.07, 0.09, 0.27], 0.02); for (const s of sides) { crate(B, METAL, 0xb9c4d2, [s * 0.5, 1.51, z], [0.07, 0.085, 0.24], 0.025); if (!lod) crate(B, TRIM, black, [s * 0.42, y - 0.03, z], [0.07, 0.07, 0.16], 0.01); }
    if (lod < 2) for (const s of sides) grid(B, METAL, 0xd2dae4, [s * 0.25, 1.4, z], [-0.2, 0.2], [-0.13, 0.13], (x, k) => [s * 0.25 + x, 1.563, z + k]);
  } };
}

// ---------------------------------------------------------------- lorries

const TRUCK_WHEEL = { type: 'truck', hex: 0xc3c8cf, dish: 0x9aa0a8, rim: 0.6, width: 0.3 };
/** The inner tyre of a pair of twins; it never needs to turn. */
function twin(B, lod, x, r, z, w = 0.28) {
  if (lod) return;
  for (const s of sides) grid(B, TRIM, rubber, [s * x, r, z], seq(16, 0, tau), [-w / 2, w / 2], (a, d) => [s * x + d, r + r * Math.cos(a), z + r * Math.sin(a)]);
}
function flaps(B, z, x = 0.94, y0 = 0.2, y1 = 0.98, w = 0.5) { for (const s of sides) B.box(s * x, (y0 + y1) / 2, z, w, y1 - y0, 0.02, black, TRIM); }
/** Alternating red and white reflective tape. map(a) runs along it in metres. */
function tape(B, lod, a0, a1, at, ctr) { const n = lod ? 1 : Math.round(Math.abs(a1 - a0) / 0.6); for (let i = 0; i < n; i++) grid(B, TRIM, lod ? 0xb7656a : i % 2 ? 0xeceae4 : 0xc3202e, ctr, [mix(a0, a1, i / n), mix(a0, a1, (i + 0.94) / n)], [-0.028, 0.028], at); }
/** A cargo body with aluminium corner posts, roof rails and seams. */
function cargo(B, lod, { z0, z1, y0, y1, w, hex = 0xe9ebee, seams = 8, trim = 0xb3bac2 }) {
  const cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, h = w / 2;
  if (lod) B.box(0, cy, cz, w, y1 - y0, z1 - z0, hex, TRIM); else crate(B, TRIM, hex, [0, cy, cz], [w, y1 - y0, z1 - z0], 0.05);
  if (lod === 2) return;
  for (const s of sides) {
    for (const y of [y0 + 0.05, y1 - 0.045]) crate(B, METAL, trim, [s * (h - 0.012), y, cz], [0.05, 0.1, z1 - z0 - 0.02], 0.014);
    if (lod) continue;
    for (const z of [z0 + 0.06, z1 - 0.06]) crate(B, METAL, trim, [s * (h - 0.014), cy, z], [0.05, y1 - y0 - 0.16, 0.11], 0.014);
    for (let i = 1; i < seams; i++) { const z = mix(z0, z1, i / seams); B.box(s * (h + 0.001), cy, z, 0.008, y1 - y0 - 0.2, 0.03, 0xcfd3d8, TRIM); }
  }
}
/** Small marker lamps along the top or the sides. */
const markers = (T, list, hex, size = [0.09, 0.035, 0.03]) => {
  if (coarse === 2) return;
  for (const [x, y, z] of list) {
    if (!coarse) T.box(x, y, z, size[0], size[1], size[2], hex, PAINT);
    else if (size[0] < size[2]) grid(T, PAINT, hex, [0, y, z], [z - size[2] / 2, z + size[2] / 2], [y - size[1] / 2, y + size[1] / 2], (b, a) => [x + Math.sign(x) * size[0] / 2, a, b]);
    else grid(T, PAINT, hex, [x, y, 0], [x - size[0] / 2, x + size[0] / 2], [y - size[1] / 2, y + size[1] / 2], (b, a) => [b, a, z + Math.sign(z) * size[2] / 2]);
  }
};
const round = (T, slot, hex, x, y, z, r, n = 10, dir = -1) => { const col = new THREE.Color(hex), P = (i) => [x + r * Math.cos((i / n) * tau), y + r * Math.sin((i / n) * tau), z]; for (let i = 0; i < n; i++) T.quad([x, y, z], P(i), P(i + 1), [x, y, z], col, [x, y, z - dir], slot); };
/** Three round LED lamps in a steel panel, each side: stop, tail, indicator. */
function lampPanel(B, stop, lod, x, y, z) {
  const lamp = (cx, w, hex) => grid(stop, PAINT, hex, [cx, y, z + 9], [cx - w / 2, cx + w / 2], [y - 0.055, y + 0.055], (a, b) => [a, b, z - 0.018]);
  for (const s of sides) {
    if (lod === 2) { lamp(s * (x - 0.09), 0.3, red); continue; }
    crate(B, TRIM, 0x1c1e23, [s * x, y, z + 0.02], [0.56, 0.18, 0.05], 0.012);
    [[-0.17, red], [0, red], [0.17, amber]].forEach(([d, hex]) => { if (lod) return lamp(s * (x + d), 0.11, hex); round(B, METAL, 0xaab1ba, s * (x + d), y, z - 0.007, 0.074, 12); round(stop, PAINT, hex, s * (x + d), y, z - 0.011, 0.058, 10); round(stop, PAINT, hex === red ? 0xff5a55 : 0xffc070, s * (x + d), y, z - 0.014, 0.022, 6); });
  }
}
const plateAt = (B, lod, x, y, z, word) => { B.box(x, y, z, 0.31, 0.15, 0.01, plate, TRIM); if (!lod) letters(B, TRIM, 0x1d5a4c, word, 0.08, 0.013, (r, u) => [x - r, y + u, z - 0.007], [x, y, z + 1], Math.min(0.5, (0.27 / 0.08 - 0.3 * (word.length - 1)) / word.length)); };

const CABOVER = {
  cabOnly: true,  hl: 1.03, hw: 1.22, clear: 0.46, r: 0.46, ax: [0.02], low: 0.62, gap: 0.07, arch: 2.4, plainArch: true, tuck: 0.03, shelf: [0.03, 0.03], crown: 4, dome: 0, lift: [0, 0.04], sill: [TRIM, 0x1a1c20], flank: [[0, 0], [0.12, 0.012], [0.5, 0.012], [1, 0.03]],
  plan: [[-0.99, 1.06], [0.3, 1.06], [0.83, 1.02]], shoulder: [[-0.99, 1.42], [0.83, 1.36]], belt: [[-0.99, 1.52], [0.3, 1.5], [0.83, 1.44]], deck: [[-0.99, 1.52], [0.83, 1.47]],
  nose: { len: 0.2, n: 4.6, lead: 1.4, prof: [[0.46, 0.86], [0.62, 1], [0.95, 1], [1.4, 0.9]] }, tail: { len: 0.04, n: 9, lead: 1.5, prof: [[0.4, 1], [1.5, 1]] },
  cab: { a0: 0.78, a1: 0.52, c0: -0.99, c1: -0.97, f0: [0.97, 1.46], f1: 0.68, r0: [-1.02, 1.52], r1: -1.0, top: [[-1, 2.38], [0, 2.43], [0.7, 2.36]], wide: [[-1, 0.9], [0.6, 0.9]], drop: 0.06, bow: 0.025, bays: [[0.06, 'p'], [0.62, 'g'], [1, 'p']], frame: [TRIM, gloss], beltLine: [TRIM, gloss], lineEnd: 0.62, header: 0.86, screenQ: 0.94, back: { q0: 0.02, q: 0.4, k0: 0.25, k1: 0.75, hex: TINT }, shelfY: null },
  wheel: TRUCK_WHEEL, seat: { driver: 0, z: 0.02, eye: 1.98, back: null, x: 0.52 }, lamp: [0.8, 0.84, 0.02], tailLamp: [0.6, 1.2],
  front(K) {
    const g = [[0, 1.0], [0.6, 1.0], [0.68, 1.26], [0, 1.26]], q = [[0.62, 0.74], [1.0, 0.76], [1.01, 0.93], [0.66, 0.92]];
    K.fill(TRIM, 0x191b1f, [[0, 0.5], [1.02, 0.5], [1.03, 0.7], [0, 0.7]], 0.016); K.fill(TRIM, black, g, 0.006); K.bars(METAL, 0x9aa2ab, g, 4, 'h', 0.3, 0.016); K.fill(TRIM, black, [[0, 0.76], [0.56, 0.76], [0.56, 0.9], [0, 0.9]], 0.006);
    K.fill(TRIM, 0x1b2027, q, 0.008); const [x, y] = K.within(q, 0.4, 0.5); K.eye(x, y, 0.06, warm, 0.014); K.bar(amber, q, 0.74, 0.95, 0.15, 0.85, 0.015); K.fill(GLASS, LENS, q, 0.024); K.ring(METAL, 0xb5bcc4, q, 0.012, 0.012); K.badge(1.12, 0.07); K.plate(0.6, 'HAUL 6', 0.16, 0.062, false);
  },
  rear() {},
  flanks(F, { B, G, lod }) {
    F.door(-0.78, 0.7, 0, 0.98, { dark: true, y: -0.06 }); if (lod < 2) { for (const s of sides) { crate(B, TRIM, 0x17191d, [s * 1.13, 1.94, 0.66], [0.15, 0.4, 0.09], 0.03); rail(B, TRIM, black, [[s * 1.02, 1.6, 0.72], [s * 1.12, 1.66, 0.7], [s * 1.13, 2.2, 0.68], [s * 0.94, 2.26, 0.6]], 0.014, lod ? 3 : 4); if (!lod) grid(B, METAL, 0x9fb0c2, [0, 1.94, 9], [s * 1.07, s * 1.19], [1.77, 2.11], (x, y) => [x, y, 0.612]); crate(B, TRIM, 0x1a1c20, [s * 1.0, 0.5, 0.72], [0.2, 0.06, 0.3], 0.015); } }
    if (!lod) { wipers(B, G); }
  },
};
/** Frame rails, tank, battery box and rear axles for a rigid lorry. */
function chassis(B, lod, z0, z1) {
  if (lod === 2) return B.box(0, 0.86, (z0 + z1) / 2, 0.94, 0.24, z1 - z0, 0x17191d, TRIM);
  for (const s of sides) B.box(s * 0.42, 0.86, (z0 + z1) / 2, 0.1, 0.24, z1 - z0, 0x17191d, TRIM);
  const tank = (x, z, len, r) => { grid(B, METAL, 0xb4bbc3, [x, 0.66, z], seq(lod ? 6 : 12, 0, tau), [-len / 2, len / 2], (a, d) => [x + r * 1.1 * Math.cos(a), 0.66 + r * Math.sin(a), z + d]); if (!lod) for (const d of sides) grid(B, METAL, 0x8d949c, [x, 0.66, z], seq(12, 0, tau), [0, 1], (a, k) => [x + r * 1.1 * k * Math.cos(a), 0.66 + r * k * Math.sin(a), z + (d * len) / 2]); };
  tank(0.86, 0.95, 1.1, 0.25); crate(B, TRIM, 0x22252b, [-0.88, 0.68, 1.2], [0.46, 0.42, 0.62], 0.03); crate(B, TRIM, 0x5a606a, [-0.88, 0.66, 0.4], [0.42, 0.36, 0.7], 0.03);
}
function rigid(body, seat) {
  return (lod, kit) => {
    const B = new kit.Builder(), lit = new kit.Builder(), stop = new kit.Builder(), O = 3.53;
    for (const b of [B, lit, stop]) b.off = [0, 0, O];
    const cab = car({ ...CABOVER, seat: { ...CABOVER.seat, ...seat } }, lod, kit, { B, lit, stop });
    for (const b of [B, lit, stop]) b.off = [0, 0, 0];
    chassis(B, lod, -4.45, 2.6);
    const at = cab.at.map(([x, y, z, f]) => [x, y, z + O, f]), axles = [-2.55, -3.6];
    for (const z of axles) { for (const s of sides) at.push([s * 1.055, 0.46, z, false]); twin(B, lod, 0.73, 0.46, z); if (!lod) B.box(0, 0.46, z, 1.5, 0.16, 0.16, black, TRIM); }
    if (lod < 2) flaps(B, -4.16, 0.92, 0.18, 0.9, 0.56);
    body(B, lit, stop, lod);
    return { B, lit, stop, at, w: cab.w, lamp: [cab.lamp[0], cab.lamp[1], cab.lamp[2] + O], tailLamp: [0.95, 0.8, -4.58] };
  };
}
const boxBody = (B, lit, stop, lod) => {
  const z0 = -4.5, z1 = 2.36, y0 = 1.02, y1 = 3.46, w = 2.44;
  cargo(B, lod, { z0, z1, y0, y1, w, seams: 7 });
  // a sunset over the bay, painted down both sides
  for (const s of sides) {
    const x = s * (w / 2 + 0.006), ctr = [0, 2, 0];
    ['0xf26d5b', '0xf59a6b', '0xf7c17e'].forEach((h, i) => grid(B, TRIM, +h, ctr, seq(lod ? 2 : 10, z0 + 0.14, z1 - 0.14), 1, (z, k) => [x, 1.2 + 0.17 * (i + k) + 0.12 * Math.sin(z * 0.9 + i * 0.5) * (lod ? 0 : 1) + (k && lod ? 0.0 : 0), z]));
    if (lod === 2) continue;
    if (!lod) { letters(B, TRIM, 0x1e6f78, 'BAYSIDE', 0.62, 0.11, (r, u) => [x + s * 0.004, 2.72 + u, -1.05 - s * r], ctr, 0.86); letters(B, TRIM, 0xe4572e, 'MOVING CO', 0.26, 0.045, (r, u) => [x + s * 0.004, 2.1 + u, -1.05 - s * r], ctr, 0.8); }
    markers(stop, [[s * (w / 2 + 0.012), y1 - 0.05, z0 + 0.3], [s * (w / 2 + 0.012), y1 - 0.05, -1], [s * (w / 2 + 0.012), y1 - 0.05, z1 - 0.3]], amber, [0.016, 0.035, 0.1]);
    if (!lod) tape(B, lod, z0 + 0.2, z1 - 0.2, (a, d) => [s * (w / 2 + 0.017), y0 + 0.05 + d, a], ctr);
  }
  // roll-up door
  const n = lod ? 1 : 11, dy0 = y0 + 0.16, dy1 = y1 - 0.2;
  if (lod < 2) B.box(0, (dy0 + dy1) / 2, z0 - 0.004, 2.16, dy1 - dy0, 0.02, 0x9da3ab, TRIM);
  for (let i = 0; i < n && !lod; i++) { const a = mix(dy0, dy1, i / n), b = mix(dy0, dy1, (i + 0.93) / n); grid(B, TRIM, 0xd9dcdf, [0, (a + b) / 2, 0], [-1.07, 1.07], [0, 0.18, 0.82, 1], (x, k) => [x, mix(a, b, k), z0 - 0.016 - (k > 0 && k < 1 ? 0.014 : 0)]); }
  if (lod === 0) { crate(B, METAL, 0x8d949c, [0, dy0 + 0.13, z0 - 0.045], [0.34, 0.07, 0.03], 0.01); letters(B, TRIM, 0x1e6f78, 'BAYSIDE', 0.24, 0.042, (r, u) => [-r, 2.6 + u, z0 - 0.034], [0, 2, 0], 0.8); tape(B, lod, -1.05, 1.05, (a, d) => [a, dy0 - 0.06 + d, z0 - 0.012], [0, 1, 0]); }
  for (const s of sides) crate(B, METAL, 0xb3bac2, [s * 1.15, (y0 + y1) / 2, z0 - 0.012], [0.13, y1 - y0, 0.05], 0.012);
  crate(B, METAL, 0xb3bac2, [0, y1 - 0.09, z0 - 0.012], [2.4, 0.18, 0.05], 0.012);
  markers(stop, [-0.98, -0.16, 0, 0.16, 0.98].map((x) => [x, y1 - 0.08, z0 - 0.045]), red);
  crate(B, TRIM, 0x26292f, [0, 0.62, -4.5], [2.3, 0.16, 0.12], 0.02); lampPanel(B, stop, lod, 0.86, 0.86, -4.5); if (lod < 2) plateAt(B, lod, 0, 0.8, -4.52, 'MOVE 1');
};
// A small powerboat on a flat deck: hull, stripe, screen, outboard.
const boatBody = (B, lit, stop, lod) => {
  const y = 1.12; crate(B, TRIM, 0x2a2d33, [0, y - 0.08, -1.05], [2.44, 0.16, 6.9], 0.02);
  grid(B, TRIM, 0x7a5a3c, [0, -4, 0], [-1.17, 1.17], seq(lod ? 1 : 6, -4.45, 2.35), (x, z) => [x, y + 0.004, z]);
  if (!lod) { for (let i = -3; i <= 3; i++) grid(B, TRIM, 0x4d3826, [0, -4, 0], [i * 0.33 - 0.01, i * 0.33 + 0.01], [-4.45, 2.35], (x, z) => [x, y + 0.007, z]); for (const s of sides) { for (let i = 0; i < 9; i++) crate(B, TRIM, 0x17191d, [s * 1.228, y - 0.08, 2.0 - i * 0.78], [0.03, 0.09, 0.08], 0.006); tape(B, lod, -4.3, 2.2, (a, d) => [s * 1.224, y - 0.12 + d * 0.7, a], [0, y, 0]); } }
  crate(B, METAL, 0x8d949c, [0, y + 0.55, 2.28], [2.36, 1.1, 0.06], 0.02); // headboard
  const zb = (u) => mix(-3.75, 1.95, u), half = (u) => 1.0 * (1 - 0.18 * (1 - u) ** 2) * (1 - ease((u - 0.45) / 0.56) ** 1.7) + 0.01, keel = (u) => y + 0.34 + 0.55 * ease((u - 0.6) / 0.4) ** 1.5, gun = (u) => y + 1.16 + 0.2 * u * u, us = seq([14, 6, 3][lod]);
  for (const s of sides) {
    const at = (u, k) => (k <= 1 ? [s * half(u) * 0.8 * k, mix(keel(u), mix(keel(u), gun(u), 0.36), k), zb(u)] : [s * half(u) * mix(0.8, 1, Math.min(1, (k - 1) * 1.4)), mix(mix(keel(u), gun(u), 0.36), gun(u), k - 1), zb(u)]);
    grid(B, TRIM, 0xf3f1ea, [0, y + 0.9, -1], us, lod ? [0, 1, 2] : [0, 1, 1.3, 1.62], at); if (!lod) grid(B, TRIM, 0xff5fa2, [0, y + 0.9, -1], us, [1.62, 1.8], at); grid(B, TRIM, lod ? 0xff8fb8 : 0x27b6b9, [0, y + 0.9, -1], us, lod ? [1.6, 2] : [1.8, 2], (u, k) => { const p = at(u, k); return [p[0] + s * (lod ? 0.01 : 0), p[1], p[2]]; });
    grid(B, TRIM, 0xe9e4d6, [0, -4, 0], us, [0, 1], (u, k) => [s * half(u) * (u > 0.52 ? k : mix(0.72, 1, k)), gun(u) + (u > 0.52 ? 0.05 * (1 - k) : 0), zb(u)]);
    if (!lod) grid(B, TRIM, 0xc9bfa8, [s * 9, y + 1, 0], seq(6, 0, 0.52), 1, (u, k) => [s * half(u) * 0.72, gun(u) - 0.4 * (1 - k), zb(u)]);
    grid(B, TRIM, 0xf3f1ea, [0, y + 0.9, 0], [0, 1], [0, 0.5, 1], (x, k) => { const p = at(0, k * 2); return [p[0] * x, p[1], p[2]]; });
    grid(B, GLASS, SIDE, [0, y + 0.5, -2], [0, 0.5, 1], 1, (x, k) => [s * x * (0.72 - 0.06 * k), gun(0.55) + 0.02 + 0.32 * k, zb(0.56) - 0.42 * x * x - 0.2 * k]);
    crate(B, TRIM, 0x15171b, [s * 0.62, y + 0.34, -2.6], [0.16, 0.5, 0.6], 0.02); crate(B, TRIM, 0x15171b, [s * 0.62, y + 0.34, -0.2], [0.16, 0.5, 0.6], 0.02);
    if (!lod) { for (const z of [-2.6, 0.1]) ribbon(B, TRIM, 0xe0a02c, (a, b) => [s * a, b, z], [[0, gun(0.4) + 0.03], [half(0.4) + 0.015, gun(0.4) + 0.02], [1.16, y + 0.02]].map(([a, b]) => [a, b]), 0.05, [0, y, z + 4]); crate(B, TRIM, 0xf6f2e6, [s * 0.4, gun(0.3) + 0.02, -1.7], [0.44, 0.5, 0.14], 0.05, [1, 0.8], -0.2); }
  }
  if (!lod) grid(B, TRIM, 0x8a8378, [0, -4, 0], [-0.7, 0.7], [zb(0.01), zb(0.5)], (x, z) => [x, gun(0.2) - 0.4, z]);
  crate(B, TRIM, 0x1b1d22, [0, y + 1.32, -3.98], [0.42, 0.5, 0.5], 0.1, [0.8, 0.8]); crate(B, TRIM, 0x2a2d33, [0, y + 0.72, -3.95], [0.16, 0.8, 0.22], 0.03); if (!lod) B.box(0, y + 1.36, -4.232, 0.24, 0.07, 0.005, 0xff5fa2, TRIM);
  crate(B, TRIM, 0x26292f, [0, 0.66, -4.5], [2.3, 0.16, 0.12], 0.02); lampPanel(B, stop, lod, 0.86, 0.88, -4.5); if (lod < 2) { plateAt(B, lod, 0, 0.86, -4.52, 'BOAT 7'); if (!lod) { B.box(0, 1.03, -4.51, 1.3, 0.16, 0.01, 0xf0a81c, TRIM); letters(B, TRIM, black, 'WIDE LOAD', 0.11, 0.02, (r, u) => [-r, 1.03 + u, -4.517], [0, 1, 0], 0.8); } }
};

// ---------------------------------------------------------------- articulated lorries

const TRACTOR = {
  cabOnly: true,  hl: 2.0, hw: 1.27, clear: 0.34, r: 0.52, ax: [0.68], low: 0.52, gap: 0.075, arch: 2.3, flare: 0.05, tuck: 0.02, shelf: [0.05, 0.16], crown: 2.6, dome: 0.06, vee: 0.5, lift: [0, 0.03], sill: [TRIM, 0x1b1d21], flank: [[0, 0], [0.12, 0.02], [0.5, 0.03], [1, 0.05]],
  plan: [[-1.95, 1.19], [-0.6, 1.19], [0.1, 1.13], [0.68, 1.12], [1.6, 1.0]], shoulder: [[-1.95, 1.7], [0, 1.6], [0.68, 1.42], [1.6, 1.22]], belt: [[-1.95, 1.92], [0.0, 1.9], [0.68, 1.66], [1.6, 1.34]], deck: [[-1.95, 1.92], [0.45, 2.02], [1.0, 1.9], [1.6, 1.62]],
  nose: { len: 0.4, n: 3.2, lead: 1.42, prof: [[0.34, 0.93], [0.5, 1], [0.72, 1], [0.8, 0.86], [1.42, 0.76]] }, tail: { len: 0.05, n: 9, lead: 1.9, prof: [[0.3, 1], [1.9, 1]] },
  cab: { a0: 0.36, a1: -0.02, c0: -1.95, c1: -1.93, f0: [0.62, 2.0], f1: 0.13, r0: [-1.99, 1.92], r1: -1.97, top: [[-1.95, 3.96], [-1.1, 3.9], [-0.75, 3.5], [-0.42, 2.98], [-0.1, 2.88], [0.2, 2.78]], wide: [[-1.9, 1.1], [-0.6, 1.08], [0, 0.98]], drop: 0.08, bow: 0.03, flat: 4, cuts: [0.21, 0.29, 0.38, 0.47, 0.565], bays: [[0.05, 'p'], [0.2, 'g'], [0.215, 'b'], [0.4, 'g'], [1, 'p']], frame: [TRIM, gloss], beltLine: [METAL, chrome], lineEnd: 0.4, header: 0.86, sillGap: 0.06, screenQ: 0.93, back: { q0: 0.5, q: 0.5, k0: 0.4, k1: 0.41, hex: TINT, edge: false }, shelfY: null },
  wheel: { ...TRUCK_WHEEL, cut: 16, width: 0.32, hex: 0xd6dae0, dish: 0xb2b8c0, capHex: chrome }, seat: { driver: 2, z: -0.42, eye: 2.45, back: null, x: 0.55 }, lamp: [0.86, 1.0], tailLamp: [1, 1],
  front(K) {
    const g = [[0, 0.82], [0.46, 0.82], [0.54, 1.38], [0, 1.4]], q = [[0.68, 0.86], [1.04, 0.9], [1.04, 1.12], [0.72, 1.06]];
    K.fill(TRIM, black, g, 0.008); K.bars(METAL, chrome, g, 9, 'h', 0.42, 0.022); K.ring(METAL, chrome, [[0.47, 0.81], [0.56, 1.4], [-0.56, 1.4], [-0.47, 0.81]], 0.05, 0.03, false); K.badge(1.34, 0.07);
    K.fill(METAL, 0xc3c9d0, [[0, 0.42], [1.05, 0.42], [1.06, 0.7], [0, 0.7]], 0.018); K.fill(TRIM, black, [[0, 0.46], [0.5, 0.46], [0.5, 0.6], [0, 0.6]], 0.024); K.disc(K.lit, PAINT, warm, 0.8, 0.55, 0.05, 0.028, 10); K.fill(TRIM, 0x1a1f26, q, 0.008); for (const u of [0.3, 0.6]) { const [x, y] = K.within(q, u, 0.5); K.eye(x, y, 0.055, ice, 0.014); } K.bar(amber, q, 0.82, 0.96, 0.1, 0.9, 0.015); K.bar(ice, q, 0.04, 0.8, 0.04, 0.14, 0.015); K.fill(GLASS, LENS, q, 0.026); K.ring(METAL, chrome, q, 0.016, 0.014); K.plate(0.55, 'BIG RIG', 0.16, 0.062, false);
  },
  rear() {},
  flanks(F, { B, G, lod, lit }) {
    F.door(-0.62, 0.3, 0, 0.98, { metal: true, y: -0.08, len: 0.12 }); F.deckLine([[0.55, 0.92], [1.2, 0.8], [1.6, 0.7]]);
    if (lod < 2) {
      for (const s of sides) { crate(B, METAL, chrome, [s * 1.185, 2.36, 0.2], [0.15, 0.62, 0.12], 0.04); rail(B, TRIM, black, [[s * 1.03, 1.98, 0.3], [s * 1.17, 2.0, 0.22]], 0.02, 3); if (!lod) { grid(B, METAL, 0x9fb0c2, [0, 2.4, 9], [s * 1.125, s * 1.245], [2.1, 2.6], (x, y) => [x, y, 0.137]); rail(B, METAL, chrome, [[s * 1.2, 1.05, -0.72], [s * 1.23, 1.4, -0.72], [s * 1.2, 1.9, -0.72]], 0.016, 5); } }
      const roofY = G.top(-0.05) + 0.02; for (const x of [-0.62, -0.31, 0, 0.31, 0.62]) lit.box(x, roofY, -0.02, 0.11, 0.05, 0.09, amber, PAINT);
    }
    if (!lod) { wipers(B, G); for (const s of sides) rail(B, METAL, chrome, [[s * 0.42, 2.98, -0.6], [s * 0.42, 2.98, -0.1]], (u) => 0.022 + 0.035 * u ** 4, 8); }
  },
};
const highBox = (B, lit, stop, lod) => {
  const z0 = -8.24, z1 = 4.0, y0 = 1.2, y1 = 4.02, w = 2.5, ctr = [0, 2.5, 0];
  cargo(B, lod, { z0, z1, y0, y1, w, seams: 12, hex: 0xeef0f2 });
  for (const s of sides) {
    const x = s * (w / 2 + 0.006);
    // the livery: a teal wave, three speed lines, big letters
    grid(B, TRIM, 0x0f7c86, ctr, seq(lod ? 2 : 16, z0 + 0.12, z1 - 0.12), 1, (z, k) => [x, k ? y0 + 0.42 + 0.3 * (lod ? 0.5 : 0.5 + 0.5 * Math.sin(z * 0.62 + s)) : y0 + 0.11, z]);
    if (lod < 2) for (const [i, h] of [[0, 0xff7fb0], [1, 0xffb35a]]) grid(B, TRIM, h, ctr, seq(lod ? 2 : 16, z0 + 0.12, z1 - 0.12), 1, (z, k) => [x, y0 + 0.49 + i * 0.13 + 0.085 * k + 0.3 * (lod ? 0.5 : 0.5 + 0.5 * Math.sin(z * 0.62 + s)), z]);
    if (!lod) { letters(B, TRIM, 0x0f7c86, 'GULFSTAR', 0.95, 0.17, (r, u) => [x + s * 0.004, 3.05 + u, -2.1 - s * r], ctr, 0.86); letters(B, TRIM, 0xe0457f, 'FRESH FRUIT', 0.32, 0.055, (r, u) => [x + s * 0.004, 2.28 + u, -2.1 - s * r], ctr, 0.84); }
    if (lod < 2) { markers(stop, seq(4, z0 + 0.5, z1 - 0.5).map((z) => [s * (w / 2 + 0.012), y1 - 0.05, z]), amber, [0.016, 0.04, 0.12]); tape(B, lod, z0 + 0.3, z1 - 0.3, (a, d) => [s * (w / 2 + 0.018), y0 + 0.05 + d, a], ctr); }
  }
  // swing doors with lock rods
  const back = z0 - 0.02; if (lod < 2) { crate(B, TRIM, 0xe3e5e8, [0, (y0 + y1) / 2, z0], [2.36, y1 - y0 - 0.16, 0.05], 0.012); B.box(0, (y0 + y1) / 2, back - 0.008, 0.022, y1 - y0 - 0.2, 0.012, black, TRIM); }
  if (!lod) for (const s of sides) {
    for (const d of [0.32, 0.86]) { rail(B, METAL, 0x9aa1aa, [[s * d, y0 + 0.08, back - 0.03], [s * d, y1 - 0.1, back - 0.03]], 0.017, 5); for (const y of [y0 + 0.16, 2.0, 3.0, y1 - 0.18]) B.box(s * d, y, back - 0.022, 0.12, 0.07, 0.035, 0x7d848d, METAL); B.box(s * (d - 0.12), 1.78, back - 0.03, 0.26, 0.035, 0.02, 0x7d848d, METAL); }
    for (const y of [1.45, 2.1, 2.75, 3.4, 3.85]) B.box(s * 1.12, y, back - 0.012, 0.2, 0.07, 0.03, 0x868c95, TRIM);
    letters(B, TRIM, 0x0f7c86, s < 0 ? 'STAR' : 'GULF', 0.24, 0.044, (r, u) => [s * 0.59 - r, 3.35 + u, back - 0.012], [0, 3, 0], 0.72);
  }
  for (const s of sides) crate(B, METAL, 0xb3bac2, [s * 1.2, (y0 + y1) / 2, z0 - 0.004], [0.1, y1 - y0, 0.07], 0.014); crate(B, METAL, 0xb3bac2, [0, y1 - 0.06, z0 - 0.004], [2.48, 0.12, 0.07], 0.014);
  markers(stop, [-1.12, -0.18, 0, 0.18, 1.12].map((x) => [x, y1 - 0.06, z0 - 0.045]), red, [0.1, 0.045, 0.03]); if (!lod) tape(B, lod, -1.1, 1.1, (a, d) => [a, y0 + 0.02 + d, z0 - 0.042], [0, 1, 0]);
};
const tanker = (B, lit, stop, lod) => {
  const z0 = -8.0, z1 = 3.95, cy = 2.3, rx = 1.21, ry = 1.02, n = [28, 12, 8][lod], zs = [z0, z0 + 0.05, z0 + 0.16, z0 + 0.34, z1 - 0.34, z1 - 0.16, z1 - 0.05, z1], k = [0, 0.55, 0.85, 1, 1, 0.85, 0.55, 0], ctr = [0, cy, -2];
  const at = (a, i) => [rx * k[i] * Math.cos(a), cy + ry * k[i] * Math.sin(a), zs[i]];
  grid(B, METAL, 0xdfe3e8, ctr, seq(n, 0, tau), lod ? [0, 2, 3, 4, 5, 7] : [0, 1, 2, 3, 4, 5, 6, 7], at);
  const hoop = (z, hex, slot, w, d) => grid(B, slot, hex, [0, cy, z], seq(n, 0, tau), lod ? [0, 1] : [0, 1, 2, 3], (a, j) => { const e = lod ? d : [0, d, d, 0][j], zz = lod ? z + (j - 0.5) * w : z + [-w / 2, -w / 2, w / 2, w / 2][j]; return [(rx + e) * Math.cos(a), cy + (ry + e) * Math.sin(a), zz]; });
  if (lod < 2) for (const z of [-7.6, -5.3, -3, -0.7, 1.6, 3.5]) hoop(z, 0xb7bec7, METAL, 0.07, 0.018);
  for (const s of sides) { // a painted band with the maker's name
    grid(B, TRIM, 0x1b8f6a, ctr, [-7.5, 3.4], lod ? 1 : 4, (z, u) => { const a = mix(-0.2, 0.32, u); return [s * (rx + 0.022) * Math.cos(a), cy + (ry + 0.022) * Math.sin(a), z]; });
    if (!lod) letters(B, TRIM, 0xf6f3e6, 'KEY LIME JUICE', 0.4, 0.07, (r, u) => { const a = 0.06 + u / ry; return [s * (rx + 0.048) * Math.cos(a), cy + (ry + 0.048) * Math.sin(a), -2.05 - s * r]; }, ctr, 0.8);
    crate(B, TRIM, 0x23262c, [s * 0.5, 1.16, -2.0], [0.12, 0.2, 11.4], 0.02); if (lod < 2) { grid(B, METAL, 0x9aa1aa, [s * 0.9, 5, -2], [0.98, 1.2], [-7.4, 3.3], (x, z) => [s * x, 1.36, z]); tape(B, lod, -7.6, 3.4, (a, d) => [s * 1.225, 1.33 + d, a], [0, 1.3, 0]); markers(stop, seq(3, -7.2, 3.2).map((z) => [s * 1.215, 1.44, z]), amber, [0.02, 0.05, 0.12]); }
  }
  if (lod < 2) { crate(B, METAL, 0x8d949c, [0, cy + ry + 0.05, -2], [0.62, 0.05, 9.6], 0.01); for (const z of [-5.6, -2, 1.6]) { crate(B, METAL, 0xaab1ba, [0, cy + ry + 0.14, z], [0.5, 0.16, 0.5], 0.06); } }
  if (!lod) { for (const s of sides) { rail(B, METAL, 0xb7bec7, [[s * 0.34, cy + ry + 0.05, -6.9], [s * 0.34, cy + ry + 0.42, -6.8], [s * 0.34, cy + ry + 0.42, 2.7], [s * 0.34, cy + ry + 0.05, 2.8]], 0.016, 5); rail(B, METAL, 0xb7bec7, [[s * 0.2 + 0.6, 1.3, -8.2], [s * 0.2 + 0.6, 2.9, -8.2], [s * 0.2 + 0.5, 3.42, -7.7]], 0.017, 5); } for (let i = 0; i < 6; i++) B.box(0.6, 1.5 + i * 0.27, -8.2, 0.38, 0.03, 0.03, 0xb7bec7, METAL);
    for (const [x, y] of [[-0.5, 2.5]]) { const P = [[0, 0.2], [0.2, 0], [0, -0.2], [-0.2, 0]]; for (let i = 0; i < 4; i++) B.quad([x, y, -8.075], [x + P[i][0], y + P[i][1], -8.07], [x + P[(i + 1) % 4][0], y + P[(i + 1) % 4][1], -8.07], [x, y, -8.075], new THREE.Color(0x1b8f6a), [x, y, 0], TRIM); } }
  crate(B, METAL, 0xb3bac2, [0, 1.12, -8.18], [2.4, 0.2, 0.12], 0.03);
};
function artic(trailer) {
  return (lod, kit) => {
    const B = new kit.Builder(), lit = new kit.Builder(), stop = new kit.Builder(), O = 6.3;
    for (const b of [B, lit, stop]) b.off = [0, 0, O];
    const cab = car(TRACTOR, lod, kit, { B, lit, stop });
    for (const b of [B, lit, stop]) b.off = [0, 0, 0];
    const at = cab.at.map(([x, y, z, f]) => [x, y, z + O, f]);
    for (const z of [4.0, 2.72, -5.5, -6.78]) { for (const s of sides) at.push([s * 1.09, 0.52, z, false]); twin(B, lod, 0.75, 0.52, z, 0.3); if (!lod) B.box(0, 0.52, z, 1.5, 0.18, 0.18, black, TRIM); }
    for (const s of sides) {
      if (lod === 2) { // just the wings, tanks and skirts as one dark block a side
        B.box(s * 0.94, 0.72, 5.17, 0.6, 0.56, 0.9, 0xb7bec7, METAL); grid(B, TRIM, 0xc9ced4, [0, 0.83, 0], [-4.3, 1.1], [0.53, 1.13], (z, y) => [s * 1.21, y, z]); continue;
      }
      B.box(s * 0.42, 0.92, 3.6, 0.1, 0.22, 3.2, 0x17191d, TRIM); // tractor frame
      grid(B, METAL, 0xd0d5db, [s * 0.94, 0.72, 5.15], seq(lod ? 8 : 14, 0, tau), [4.72, 5.62], (a, z) => [s * 0.93 + 0.3 * Math.cos(a), 0.7 + 0.28 * Math.sin(a), z]); // polished tanks with steps
      for (const z of lod ? [] : [4.72, 5.62]) grid(B, METAL, 0xb7bec7, [s * 0.93, 0.7, 5.17], seq(14, 0, tau), [0, 1], (a, k) => [s * 0.93 + 0.3 * k * Math.cos(a), 0.7 + 0.28 * k * Math.sin(a), z]);
      if (!lod) for (const z of [4.95, 5.4]) crate(B, TRIM, black, [s * 1.12, 0.94, z], [0.24, 0.03, 0.2], 0.008);
      grid(B, METAL, chrome, [s * 1.06, 2.4, 4.16], seq(lod ? 5 : 10, 0, tau), [1.05, 3.95], (a, y) => [s * 1.06 + 0.075 * Math.cos(a), y, 4.16 + 0.075 * Math.sin(a) - (y > 3.9 ? 0.05 : 0)]); // exhaust stacks
      if (!lod) grid(B, METAL, 0x8d949c, [s * 1.06, 2.4, 4.16], seq(10, 0, tau), [1.5, 2.7], (a, y) => [s * 1.06 + 0.1 * Math.cos(a), y, 4.16 + 0.1 * Math.sin(a)]);
      crate(B, TRIM, 0x1a1c21, [s * 1.05, 1.13, 3.36], [0.38, 0.05, 2.5], 0.015); // drive-axle wings
      B.box(s * 1.2, 0.83, -1.6, 0.03, 0.6, 5.4, 0xc9ced4, TRIM); // aero skirts
      if (!lod) { crate(B, TRIM, 0x6f757f, [s * 0.8, 0.66, 1.5], [0.13, 1.1, 0.13], 0.015); B.box(s * 0.8, 0.13, 1.5, 0.3, 0.03, 0.3, 0x6f757f, TRIM); }
    }
    lod === 2 ? B.box(0, 1.0, -1.5, 1.1, 0.3, 13, 0x17191d, TRIM) : B.box(0, 1.08, -3.6, 1.1, 0.2, 8.8, 0x17191d, TRIM);
    if (lod < 2) { flaps(B, -7.42, 0.95, 0.16, 0.98, 0.58); flaps(B, 2.02, 0.95, 0.2, 0.98, 0.58); }
    trailer(B, lit, stop, lod);
    lampPanel(B, stop, lod, 0.9, 1.0, -8.22); crate(B, METAL, 0x9aa1aa, [0, 0.55, -8.2], [2.3, 0.12, 0.1], 0.02); if (lod < 2) { for (const s of sides) B.box(s * 0.5, 0.78, -8.2, 0.09, 0.42, 0.07, 0x9aa1aa, METAL); if (!lod) tape(B, lod, -1.1, 1.1, (a, d) => [a, 0.55 + d, -8.254], [0, 0.55, 0]); plateAt(B, lod, 0, 0.97, -8.24, 'TRL 305'); }
    return { B, lit, stop, at, w: cab.w, lamp: [cab.lamp[0], cab.lamp[1], cab.lamp[2] + O], tailLamp: [0.9, 1.0, -8.24] };
  };
}

// ---------------------------------------------------------------- buses

const rider = (B, x, y, z, i) => { const shirt = [0x526f74, 0xb5533c, 0x7a4d86, 0xd8b45a, 0x3e5a8a][i % 5], skin = [0x8d5a3f, 0xd9a07a, 0x5f3d2c][i % 3]; pod(B, TRIM, shirt, [x, y, z], [0.2, 0.26, 0.13], 7, 0.75); pod(B, TRIM, skin, [x, y + 0.36, z], [0.088, 0.115, 0.1], 7, 0.9); pod(B, TRIM, [0x231a17, 0x4a2f1c, 0x15141a][i % 3], [x, y + 0.42, z - 0.02], [0.1, 0.08, 0.108], 6, 0.8); };
function saloonOf({ rows, floor, eye }) { // rows of seats, poles, people, and the driver
  return (B, Q, G) => {
    const { edge, T, c } = Q, h = c.cab;
    grid(B, TRIM, 0x34373e, [0, -4, 0], [-1, 1], [h.c0, h.a0], (u, z) => [u * (edge(z) - 0.04), floor, z]);
    for (const s of sides) grid(B, TRIM, 0x6b6f77, [s * 9, 1, 0], [h.c0, h.a0], [0, 1], (z, k) => [s * (edge(z) - 0.05), mix(floor, T(z), k), z]);
    rows.forEach((z, i) => { for (const s of sides) { if (s < 0 && c.doors?.some(([a, b]) => z > a - 0.3 && z < b + 0.3)) continue; crate(B, TRIM, i % 2 ? 0x2f6f86 : 0x2a5f74, [s * 0.76, floor + 0.62, z], [0.84, 0.9, 0.12], 0.05, [1, 0.8], -0.1); if ((i * 7 + (s > 0 ? 3 : 0)) % 5 < 3) rider(B, s * (0.58 + 0.36 * ((i * 3) % 2)), floor + 0.72, z + 0.2, i * 2 + (s > 0 ? 1 : 0)); } if (i % 2) for (const s of sides) rail(B, METAL, 0xe8b532, [[s * 0.32, floor, z], [s * 0.32, G.top(0) - 0.12, z]], 0.018, 4); });
    const z = h.f1 - 0.95; crate(B, TRIM, 0x202329, [0.62, eye - 0.36, z - 0.24], [0.5, 0.9, 0.14], 0.05, [0.9, 0.8], -0.1); occupant(B, 0.62, eye, z, 0.36, 2, false);
    crate(B, TRIM, satin, [0.1, eye - 0.52, h.f0[0] - 0.38], [2.0, 0.34, 0.5], 0.08, [1, 0.7]); rail(B, TRIM, black, seq(10, 0, tau).map((a) => [0.62 + 0.23 * Math.cos(a), eye - 0.34 + 0.1 * Math.sin(a), z + 0.44 + 0.2 * Math.sin(a)]), 0.017, 4);
  };
}
const CITYBUS = {
  hl: 5.77, hw: 1.24, clear: 0.3, r: 0.49, ax: [-3.2, 3.75], low: 0.46, gap: 0.07, arch: 2.6, plainArch: true, tuck: 0.03, shelf: [0.006, 0.006], crown: 4, dome: 0, lift: [0.1, 0.05], sill: [TRIM, 0x1a1c20], flank: [[0, 0], [1, 0.02]], doors: [[-0.7, 0.55], [4.45, 5.4]],
  plan: [[-5.6, 1.205], [5.45, 1.205]], shoulder: [[-5.6, 1.02], [5.45, 1.02]], belt: [[-5.6, 1.2], [5.45, 1.2]], deck: [[-5.6, 1.2], [5.45, 1.2]],
  nose: { len: 0.32, n: 4.2, lead: 1.19, prof: [[0.3, 0.92], [0.5, 1], [0.8, 1], [1.2, 0.93]] }, tail: { len: 0.17, n: 5, lead: 1.19, prof: [[0.3, 0.8], [0.5, 1], [1.2, 1]] },
  cab: { a0: 5.38, a1: 5.3, c0: -5.58, c1: -5.54, f0: [5.71, 1.2], f1: 5.56, r0: [-5.75, 1.2], r1: -5.69, top: [[-5.7, 2.98], [-5.2, 3.04], [5.2, 3.04], [5.6, 2.97]], wide: [[-5.6, 1.12], [5.4, 1.12]], drop: 0.1, bow: 0.012, flat: 5, wrap: 2.6, bays: [[0.012, 'p'], [0.085, 'g'], [0.097, 'b'], [0.215, 'g'], [0.227, 'b'], [0.345, 'g'], [0.357, 'b'], [0.475, 'g'], [0.487, 'b'], [0.605, 'g'], [0.617, 'b'], [0.735, 'g'], [0.747, 'b'], [0.865, 'g'], [0.94, 'p'], [1, 'p']], frame: [PAINT, white], header: 0.76, sillGap: 0.05, beltTrim: [TRIM, gloss], screenQ: 0.95, back: { q0: 0.3, q: 0.301, k0: 0.3, k1: 0.31, hex: TINT, edge: false } },
  wheel: { ...TRUCK_WHEEL, rim: 0.62, hex: 0xb4bac2 }, lamp: [0.94, 0.72], tailLamp: [1.02, 0.86],
  inside: saloonOf({ rows: seq(9, -4.6, 3.5), floor: 0.72, eye: 1.98 }),
  front(K, all) {
    const { B, lit, G, lod } = all, q = [[0.74, 0.62], [1.12, 0.63], [1.12, 0.83], [0.78, 0.83]];
    K.fill(TRIM, black, [[0, 0.95], [1.1, 0.95], [1.12, 1.17], [0, 1.17]], 0.006); K.fill(TRIM, 0x1b1d21, [[0, 0.34], [1.15, 0.34], [1.16, 0.55], [0, 0.55]], 0.016); K.fill(TRIM, 0x1a1f26, q, 0.007); for (const u of [0.26, 0.58]) { const [x, y] = K.within(q, u, 0.5); K.eye(x, y, 0.06, ice, 0.012); } K.bar(amber, q, 0.8, 0.95, 0.12, 0.88, 0.014); K.fill(GLASS, LENS, q, 0.022); K.plate(0.45, 'BUS 305', 0.16, 0.062, false); K.badge(0.78, 0.07);
    sign(B, lit, G, lod, 1, '7 OCEAN DR', 0.085);
    if (lod < 2) for (const s of sides) { rail(B, TRIM, black, [[s * 1.0, 2.86, 5.6], [s * 1.1, 2.7, 5.72], [s * 1.12, 2.3, 5.72]], 0.02, lod ? 3 : 5); crate(B, TRIM, 0x17191d, [s * 1.12, 2.1, 5.71], [0.2, 0.42, 0.09], 0.03); }
    if (!lod) { for (const x of [-0.5, 0.5]) rail(B, METAL, 0x9aa1aa, [[x, 0.62, 5.775], [x, 0.9, 5.78]], 0.012, 4); }
  },
  rear(K, all) {
    const { B, stop, G, lod } = all; const q = [[0.93, 0.6], [1.16, 0.6], [1.16, 1.12], [0.93, 1.12]];
    K.fill(TRIM, 0x15181d, q, 0.007); for (const [k, hex] of [[0.16, red], [0.5, red], [0.84, amber]]) { const [x, y] = K.within(q, 0.48, k); K.disc(B, METAL, 0x8d949c, x, y, 0.078, 0.01, 12); K.disc(stop, PAINT, hex, x, y, 0.064, 0.014, 10); }
    const g = [[0, 0.62], [0.84, 0.62], [0.84, 1.1], [0, 1.1]]; K.fill(TRIM, black, g, 0.006); K.bars(TRIM, 0x4a4f58, g, 9, 'h', 0.45, 0.016); K.fill(TRIM, 0x1b1d21, [[0, 0.33], [1.15, 0.33], [1.16, 0.54], [0, 0.54]], 0.012); K.plate(0.44, 'BUS 305', 0.16, 0.062, false);
    // the back wall: an advert, a route number, a high lamp bar
    if (lod < 2) for (const s of sides) { const wall = (slot, hex, a, b, k0, k1, d = 0.008) => grid(B, slot, hex, [0, 2, 9], lod ? [a, 0.3, b] : seq(3, a, b), [k0, k1], (u, k) => G.back(u, k, s, d + (lod ? 0.02 : 0))); wall(TRIM, 0xff7fb0, 0, 0.86, 0.06, 0.24); wall(TRIM, 0xff9f6b, 0, 0.86, 0.24, 0.4); wall(TRIM, 0xffd08a, 0, 0.86, 0.4, 0.6); wall(TRIM, 0x14161a, 0, 0.86, 0.68, 0.94); for (const [a, b] of [[0.88, 0.96]]) grid(stop, PAINT, red, [0, 2, 9], [a, b], [0.84, 0.92], (u, k) => G.back(u, k, s, 0.012)); }
    if (!lod) { const at = (x, k, d) => G.back(Math.abs(x) / 1.12, k, Math.sign(x) || 1, d); letters(B, TRIM, 0x17455c, 'STAY SUNNY', 0.2, 0.036, (r, u) => at(-r, 0.33 + u / 1.75, 0.013), [0, 2, 9], 0.72); sign(B, stop, G, lod, -1, '7', 0.13, 0xffb648); grid(stop, PAINT, red, [0, 2, 9], [-0.28, 0, 0.28], [0.965, 0.985], (x, k) => at(x, k, 0.01)); }
  },
  flanks(F, all) {
    const { B, lit, stop, G, lod, c } = all, wall = wallOf(all), put = (s, slot, hex, z0, z1, y0, y1, d0 = 0.01, n = 1, m = 1, d = d0 + (lod ? 0.016 : 0)) => grid(B, slot, hex, [-4 * s, 1.6, 0], seq(n, z0, z1), typeof y0 === 'function' ? 1 : seq(m, y0, y1), typeof y0 === 'function' ? (z, k) => wall(s, z, k ? y1(z) : y0(z), d) : (z, y) => wall(s, z, y, d));
    c.paintwork(put, all);
    for (const [a, b] of c.doors) { // on the kerb side
      if (lod === 2) continue;
      put(-1, TRIM, 0x111317, a, b, 0.4, 2.56, 0.014, 1, 2); const m = (a + b) / 2;
      for (const [p, q] of [[a + 0.07, m - 0.03], [m + 0.03, b - 0.07]]) { put(-1, lod ? TRIM : GLASS, lod ? 0x26323e : 0x1d2a36, p, q, 0.55, 2.42, 0.02, 1, 3); if (!lod) put(-1, METAL, 0xe8b532, q - 0.06, q - 0.035, 1.0, 1.7, 0.05); }
    }
    if (lod < 2) { for (const s of sides) markers(stop, [-5.3, -1.8, 1.8].map((z) => [s * 1.13, 2.985, z]), amber, [0.03, 0.04, 0.12]); crate(B, TRIM, 0xc9cdd3, [0, 3.13, -2.6], [1.7, 0.2, 2.5], 0.06, [0.94, 0.96]); crate(B, TRIM, 0xb9bec5, [0, 3.1, 2.3], [1.4, 0.14, 1.5], 0.05, [0.94, 0.94]); if (!lod) for (let i = 0; i < 5; i++) B.box(0, 3.235, -3.5 + i * 0.44, 1.3, 0.012, 0.2, 0x4a4f58, TRIM); }
    if (!lod) { wipers(B, G); sideSign(lit, B, wall, '7 BEACH'); }
  },
  paintwork(put, { lod, B, Q }) {
    const wave = (z) => 0.92 + 0.12 * Math.sin(z * 0.75), clip = (z, y) => Math.max(y, Q.arch(z) + 0.02), n = lod ? 4 : 34;
    for (const s of sides) { put(s, TRIM, 0x0fa3a3, -5.5, 5.36, (z) => clip(z, 0.5), (z) => clip(z, lod ? 0.9 : wave(z)), 0.007, n); put(s, TRIM, 0xff7fb0, -5.5, 5.36, (z) => clip(z, lod ? 0.9 : wave(z)), (z) => clip(z, (lod ? 0.9 : wave(z)) + 0.085), 0.008, n); if (!lod) letters(B, TRIM, 0x0b7f86, 'BAYLINE', 0.26, 0.047, (r, u) => wallOf({ Q, G: { rim: () => 2.94, pane: (u2, k, ss, d) => [ss * (1.2 - 0.08 * k + d), mix(1.196, 2.94, k), mix(5.38, -5.58, u2)] }, c: { cab: { a0: 5.38, a1: 5.38, c0: -5.58, c1: -5.58 } } })(s, -1.1 - s * r, 2.72 + u, 0.012), [-4 * s, 1.6, 0], 0.85); }
  },
};
/** The lit destination board behind the top of a screen. */
function sign(B, lit, G, lod, end, word, size, hex = 0xffb648) {
  const F = end > 0 ? G.front : G.back, k0 = end > 0 ? 0.84 : 0.75, k1 = end > 0 ? 0.965 : 0.9, half = end > 0 ? 0.72 : 0.22, W = G.wide(end > 0 ? 5.3 : -5.5);
  for (const s of sides) grid(B, TRIM, black, [0, 1, -end * 99], lod ? [0, half] : seq(3, 0, half), [k0, k1], (q, k) => F(q, k, s, 0.012));
  if (lod) return lod === 1 && grid(lit, PAINT, 0x9c6a24, [0, 1, -end * 99], [-half * 0.7, half * 0.7], [mix(k0, k1, 0.35), mix(k0, k1, 0.65)], (q, k) => F(Math.abs(q), k, Math.sign(q), 0.02));
  const H = F(0, 1)[1] - F(0, 0)[1]; letters(lit, PAINT, hex, word, size * 1.5, size * 0.24, (r, u) => F(Math.abs(r) / W, (k0 + k1) / 2 + u / H, Math.sign(end * r) || 1, 0.02), [0, 1, -end * 99], 0.72);
}
function sideSign(lit, B, wall, word) { grid(B, TRIM, black, [4, 2, 4], [3.2, 4.3], [2.48, 2.7], (z, y) => wall(-1, z, y, 0.02)); letters(lit, PAINT, 0xffb648, word, 0.11, 0.02, (r, u) => wall(-1, 3.75 + r, 2.59 + u, 0.026), [4, 2, 4], 0.66); }
// The tour coach: higher floor, black glass, luggage doors and a sunset down the side.
const COACH = {
  ...CITYBUS, low: 0.44, doors: [[4.5, 5.36]], shoulder: [[-5.6, 1.3], [5.45, 1.3]], belt: [[-5.6, 1.62], [5.0, 1.62], [5.45, 1.42]], deck: [[-5.6, 1.62], [5.45, 1.42]], sill: [PAINT, white],
  nose: { len: 0.36, n: 3.4, lead: 1.38, prof: [[0.3, 0.94], [0.5, 1], [0.9, 0.99], [1.4, 0.9]] }, tail: { len: 0.2, n: 4.5, lead: 1.6, prof: [[0.3, 0.85], [0.5, 1], [1.6, 0.97]] },
  plan: [[-5.6, 1.205], [5.41, 1.205]], cab: { ...CITYBUS.cab, a0: 5.3, a1: 5.0, f0: [5.66, 1.41], f1: 5.3, r0: [-5.72, 1.61], r1: -5.6, c1: -5.45, top: [[-5.7, 3.2], [-5.0, 3.3], [4.8, 3.3], [5.4, 3.2]], bays: [[0.012, 'p'], [0.075, 'g'], [0.082, 'b'], [0.9, 't'], [1, 'p']], header: 0.84, frame: [TRIM, gloss], back: { q0: 0, q: 0.8, k0: 0.35, k1: 0.86, hex: TINT }, vinyl: null }, lamp: [0.92, 0.78],
  wheel: { ...CITYBUS.wheel, hex: 0xd9dde2, dish: 0xc3c9d0 }, inside: saloonOf({ rows: seq(9, -4.8, 3.6), floor: 1.1, eye: 2.16 }),
  front(K, all) {
    const { B, lit, G, lod } = all, q = [[0.6, 0.72], [1.1, 0.76], [1.12, 0.92], [0.7, 0.88]]; K.fill(TRIM, black, [[0, 0.7], [0.62, 0.7], [0.72, 0.9], [0, 0.9]], 0.006); K.line(METAL, chrome, [[0, 0.8], [0.66, 0.8]], 0.02, 0.014); K.fill(TRIM, 0x14181e, q, 0.007); for (const u of [0.34, 0.6]) { const [x, y] = K.within(q, u, 0.5); K.eye(x, y, 0.05, ice, 0.012); } K.bar(ice, q, 0.05, 0.95, 0.84, 0.96, 0.014); K.bar(amber, q, 0.84, 0.96, 0.15, 0.7, 0.014); K.fill(GLASS, LENS, q, 0.022); K.fill(TRIM, 0x1b1d21, [[0, 0.34], [1.1, 0.34], [1.12, 0.52], [0, 0.52]], 0.012); K.plate(0.6, 'TOUR 88', 0.16, 0.06, false); K.badge(1.12, 0.09);
    sign(B, lit, G, lod, 1, 'SUNSET TOURS', 0.075); if (lod < 2) for (const s of sides) { rail(B, TRIM, black, [[s * 0.94, 3.08, 5.2], [s * 1.08, 3.0, 5.6], [s * 1.12, 2.7, 5.7]], 0.026, lod ? 3 : 5); crate(B, TRIM, 0x17191d, [s * 1.12, 2.45, 5.69], [0.2, 0.5, 0.1], 0.035); }
  },
  rear(K, all) {
    const { stop, G, lod } = all, q = [[0.96, 0.74], [1.16, 0.74], [1.15, 1.4], [0.98, 1.4]]; K.fill(GLASS, REDLENS, q, 0.007, 3); K.bar(red, q, 0.12, 0.88, 0.05, 0.3, 0.013); K.bar(red, q, 0.12, 0.88, 0.7, 0.95, 0.013); K.bar(amber, q, 0.12, 0.88, 0.4, 0.58, 0.013); K.ring(TRIM, black, q, 0.014, 0.01);
    const g = [[0, 0.68], [0.8, 0.68], [0.8, 0.98], [0, 0.98]]; K.fill(TRIM, black, g, 0.006); K.bars(TRIM, 0x4a4f58, g, 6, 'h', 0.45, 0.016); K.fill(TRIM, 0x1b1d21, [[0, 0.33], [1.14, 0.33], [1.15, 0.54], [0, 0.54]], 0.012); K.plate(0.44, 'TOUR 88', 0.16, 0.062, false); K.text(TRIM, 0xe0457f, 'SUNSET TOURS', 0, 1.26, 0.14, 0.026, 0.01, 0.68); K.line(TRIM, black, [[0, 1.1], [0.9, 1.1], [0.9, 0.62]], 0.012);
    if (lod < 2) grid(stop, PAINT, red, [0, 2, 9], [-0.3, 0, 0.3], [0.92, 0.945], (x, k) => G.back(Math.abs(x), k, Math.sign(x) || 1, 0.012));
  },
  paintwork(put, { lod, B, Q, G, c, D }) {
    const wall = wallOf({ Q, G, c }), clip = (z, y) => Math.max(y, Q.arch(z) + 0.03), n = lod ? 4 : 30, rise = (z) => 0.62 + 0.75 * ease((3.4 - z) / 8.5) ** 1.4;
    for (const s of sides) { [0xe0457f, 0xff8f5a, 0xffd07a].forEach((hex, i) => { if (lod < 2 || i === 1) put(s, TRIM, hex, -5.45, 4.2, (z) => clip(z, rise(z) + i * 0.09), (z) => clip(z, rise(z) + 0.085 + i * 0.09), 0.008, n); }); if (!lod) letters(B, TRIM, 0xf4f1e8, 'SUNSET TOURS', 0.3, 0.05, (r, u) => wall(s, -0.8 - s * r, 2.4 + u, 0.012), [-4 * s, 1.6, 0], 0.85); }
    for (let i = 0; i < 5; i++) D.line([[2.75 - i * 1.02, 0.5], [2.75 - i * 1.02, 1.28]], 0.012); D.line([[-2.35, 1.28], [2.9, 1.28]], 0.012); D.line([[-2.35, 0.5], [2.9, 0.5]], 0.012);
  },
};
CITYBUS.cab.vinyl = null;

// ---------------------------------------------------------------- motorbikes

/** A rider leaning at `lean` from the seat, hands on the bars at `grip`, feet on the pegs at `peg` ([x, y, z] each). */
function biker(B, lod, { seat, lean, grip, peg, jacket, trousers, helmet = [PAINT, white], bag = null, bare = false }) {
  const n = lod ? 5 : 9, [sy, sz] = seat, sh = [sy + 0.5 * Math.cos(lean), sz + 0.5 * Math.sin(lean)], head = [sh[0] + 0.21 * Math.cos(lean * 0.55), sh[1] + 0.21 * Math.sin(lean * 0.55) + 0.02];
  rail(B, TRIM, jacket, [[0, sy - 0.02, sz - 0.02], [0, mix(sy, sh[0], 0.5) + 0.02, mix(sz, sh[1], 0.5) - 0.05], [0, sh[0] - 0.02, sh[1] - 0.01], [0, sh[0] + 0.05, sh[1] + 0.02]], (u) => 0.15 + 0.045 * Math.sin(u * 2.6) - 0.1 * ease((u - 0.8) / 0.2), n, 0.74);
  for (const s of sides) {
    rail(B, TRIM, jacket, [[s * 0.15, sh[0] - 0.03, sh[1]], [s * 0.29, mix(sh[0], grip[1], 0.55), mix(sh[1], grip[2], 0.42)], [s * grip[0], grip[1] + 0.02, grip[2] - 0.03]], (u) => 0.068 - 0.028 * u, lod ? 4 : 7);
    if (!lod) pod(B, TRIM, bare ? 0xc78964 : 0x15161a, [s * grip[0], grip[1] + 0.015, grip[2]], [0.045, 0.036, 0.05], 7);
    const knee = [s * 0.21, sy - 0.05, sz + 0.4];
    rail(B, TRIM, trousers, [[s * 0.09, sy - 0.01, sz], [s * 0.17, sy + 0.01, sz + 0.2], knee, [s * 0.2, mix(knee[1], peg[1], 0.5), mix(knee[2], peg[2], 0.55)], [s * peg[0], peg[1] + 0.05, peg[2] - 0.02]], (u) => 0.088 - 0.04 * u, lod ? 4 : 7);
    crate(B, TRIM, 0x121316, [s * peg[0], peg[1] + 0.02, peg[2] + 0.05], [0.09, 0.09, 0.25], 0.025);
  }
  pod(B, ...helmet, [0, head[0], head[1]], [0.125, 0.14, 0.145], lod ? 7 : 16, 0.94, 0.02);
  if (!lod) { grid(B, GLASS, SMOKE, [0, head[0], head[1]], seq(6, -1, 1), [0, 1, 2], (u, k) => { const a = u * 1.15, y = [-0.045, 0.01, 0.062][k], r = Math.sqrt(1 - (y / 0.15) ** 2) * 1.03; return [0.127 * r * Math.sin(a), head[0] + y, head[1] + 0.147 * r * Math.cos(a) + 0.02 * (y / 0.14)]; }); rail(B, TRIM, skinTone, [[0, sh[0] + 0.02, sh[1] + 0.01], [0, head[0] - 0.08, head[1] - 0.01]], 0.055, 6); }
  if (bag) { const m = [mix(sy, sh[0], 0.62), mix(sz, sh[1], 0.62)]; crate(B, TRIM, bag, [0, m[0] + 0.055, m[1] - 0.268], [0.3, 0.4, 0.17], 0.05, [0.85, 0.8], Math.tan(lean) * 0.75); }
}
const skinTone = 0xc78964;
const bikePlate = (B, lod, y, z) => { B.box(0, y, z, 0.18, 0.11, 0.008, plate, TRIM); if (!lod) letters(B, TRIM, 0x1d5a4c, 'MC 7', 0.055, 0.01, (r, u) => [-r, y + u, z - 0.006], [0, y, 1], 0.5); };
function bikeOut(B, lit, stop, w, zs, lamp, tailLamp) { return { B, lit, stop, w: { ...w, both: true }, at: [[0, w.r, zs[0], true], [0, w.r, zs[1], false]], lamp, tailLamp }; }
const sportbike = (lod, kit) => {
  const B = new kit.Builder(), lit = new kit.Builder(), stop = new kit.Builder(), r = 0.31, zf = 0.72, zr = -0.68, far = lod === 2;
  // one skin from the nose over the tank to the tail: [z, half width, top, bottom]
  const cuts = [[0.98, 0.03, 0.88, 0.82], [0.9, 0.12, 0.98, 0.72], [0.7, 0.19, 1.05, 0.5], [0.45, 0.2, 1.04, 0.36], [0.22, 0.19, 0.98, 0.34], [-0.02, 0.17, 0.93, 0.36]], tank = [[0.42, 0.07, 0.98, 0.8], [0.28, 0.15, 1.07, 0.78], [0.08, 0.17, 1.09, 0.78], [-0.14, 0.11, 0.95, 0.76], [-0.24, 0.07, 0.88, 0.76]], stern = [[-0.2, 0.1, 0.88, 0.78], [-0.45, 0.12, 0.94, 0.8], [-0.75, 0.1, 1.0, 0.86], [-0.96, 0.05, 1.03, 0.94]];
  const skin = (list, slot, hex, e = 2.6) => { for (let i = 1; i < list.length; i++) grid(B, slot, hex, [0, (list[i][2] + list[i][3]) / 2, (list[i][0] + list[i - 1][0]) / 2], seq(lod ? 6 : 18, 0, tau), [i - 1, i], (a, k) => { const [z, w, t, b] = list[k], p = (v) => Math.sign(v) * Math.abs(v) ** (2 / e); return [w * p(Math.cos(a)), mix(b, t, 0.5 + 0.5 * p(Math.sin(a))), z]; }); };
  skin(cuts, PAINT, white); if (!far) { skin(tank, PAINT, white, 2.2); skin(stern, PAINT, white); }
  if (!lod) for (const s of sides) { grid(B, TRIM, black, [0, 0.7, 0.4], [0.6, 0.34], [0.5, 0.6], (z, y) => [s * 0.2, y + (z - 0.4) * 0.55, z - (y - 0.55) * 0.7]); rail(B, TRIM, 0xd3d6da, [[s * 0.2, 0.92, 0.7], [s * 0.207, 0.78, 0.35], [s * 0.19, 0.6, 0.05]], 0.012, 4); }
  crate(B, METAL, 0x3a3e46, [0, 0.5, -0.02], [0.28, 0.34, 0.46], 0.05); crate(B, TRIM, 0x15161a, [0, 0.92, -0.38], [0.22, 0.06, 0.4], 0.02);
  for (const s of sides) {
    if (far) continue;
    rail(B, METAL, 0xb98a3a, [[s * 0.1, 0.92, 0.5], [s * 0.1, 0.31, zf + 0.01]], 0.022, lod ? 3 : 6); rail(B, METAL, 0x8d949c, [[s * 0.1, 0.42, -0.2], [s * 0.1, 0.31, zr]], 0.03, lod ? 3 : 5);
    if (!lod) { grid(B, METAL, 0xb4b9c0, [0, r, zf], seq(14, 0, tau), [0.09, 0.16], (a, q) => [s * 0.082, r + q * Math.cos(a), zf + q * Math.sin(a)]); rail(B, TRIM, 0x15161a, [[s * 0.1, 0.98, 0.52], [s * 0.36, 0.97, 0.44]], 0.017, 5); crate(B, TRIM, 0x15161a, [s * 0.335, 1.12, 0.62], [0.13, 0.07, 0.04], 0.015); rail(B, TRIM, 0x15161a, [[s * 0.18, 1.0, 0.7], [s * 0.3, 1.1, 0.63]], 0.009, 3); stop.box(s * 0.15, 0.9, -0.93, 0.05, 0.025, 0.02, amber, PAINT); }
  }
  if (lod < 2) { rail(B, METAL, 0xaab1ba, [[0.12, 0.4, 0.05], [0.16, 0.42, -0.35], [0.17, 0.55, -0.78]], (u) => 0.028 + 0.024 * u, lod ? 4 : 8); grid(B, TRIM, black, [0, 0.5, zr], seq(5, 0.5, 2.2), [-0.09, 0.09], (a, x) => [x, r + 0.335 * Math.sin(a), zr + 0.335 * Math.cos(a)]); grid(B, PAINT, white, [0, r, zf], seq(5, 0.4, 2.4), [-0.075, 0, 0.075], (a, x) => [x, r + (0.335 - 2 * x * x) * Math.sin(a), zf + (0.335 - 2 * x * x) * Math.cos(a)]); }
  if (!lod) grid(B, GLASS, SIDE, [0, 0.8, 0.4], seq(4, -1, 1), [0, 1], (u, k) => [u * (0.15 - 0.03 * k), 1.03 + 0.13 * k - 0.03 * u * u, 0.8 - 0.2 * k - 0.1 * u * u]);
  biker(B, lod, { seat: [0.95, -0.34], lean: 0.72, grip: [0.31, 0.98, 0.42], peg: [0.17, 0.42, -0.28], jacket: 0x22252c, trousers: 0x17181c, bag: 0x6b3340 });
  for (const s of sides) lit.box(s * 0.055, 0.86, 0.955, 0.06, 0.03, 0.03, ice, PAINT); grid(stop, PAINT, red, [0, 0.98, 0], [-0.045, 0.045], [0.96, 1.02], (x, y) => [x, y, -0.975]);
  if (lod < 2) { rail(B, TRIM, black, [[0, 0.88, -0.85], [0, 0.72, -1.0]], 0.02, 4); bikePlate(B, lod, 0.68, -1.02); }
  return bikeOut(B, lit, stop, { r, width: 0.15, type: 'alloy', n: 6, sw: 0.03, hex: 0x2c3037, face: 0xc49a3e, rim: 0.7 }, [zf, zr], [0, 0.86, 0.98], [0, 0.98, -0.98]);
};
// A long low cruiser with ape-ish bars, panniers and a rider in shirtsleeves.
const cruiser = (lod, kit) => {
  const B = new kit.Builder(), lit = new kit.Builder(), stop = new kit.Builder(), r = 0.32, zf = 0.76, zr = -0.62;
  const drop = (c, d, slot, hex, m = lod ? 6 : 12, e = 0.8) => pod(B, slot, hex, c, d, m, e);
  drop([0, 0.8, 0.12], [0.15, 0.13, 0.3], PAINT, white, lod ? 7 : 13, 0.88); crate(B, METAL, 0xc3c9d0, [0, 0.48, 0.0], [0.3, 0.26, 0.42], 0.05);
  const arc = (z, a0, a1, w, R = 0.365) => grid(B, PAINT, white, [0, r, z], seq(lod ? 4 : 8, a0, a1), lod ? [-w, w] : [-w, -w * 0.6, 0, w * 0.6, w], (a, x) => { const q = R - 1.6 * x * x; return [x, r + q * Math.sin(a), z + q * Math.cos(a)]; });
  arc(zf, 0.5, 2.5, 0.085); arc(zr, 0.7, 3.2, 0.1); crate(B, TRIM, 0x5a3322, [0, 0.72, -0.26], [0.3, 0.09, 0.44], 0.04); crate(B, TRIM, 0x5a3322, [0, 0.79, -0.6], [0.22, 0.07, 0.26], 0.03);
  for (const s of sides) {
    crate(B, TRIM, 0x4a2a1c, [s * 0.24, 0.56, -0.68], [0.15, 0.3, 0.44], 0.04); if (lod === 2) continue;
    rail(B, METAL, chrome, [[s * 0.1, 0.98, 0.44], [s * 0.1, 0.32, zf + 0.01]], 0.025, lod ? 3 : 7); rail(B, METAL, chrome, [[s * 0.03, 1.0, 0.44], [s * 0.2, 1.17, 0.4], [s * 0.36, 1.16, 0.24]], 0.014, lod ? 3 : 5);
    if (!lod) { drop([s * 0.05, 0.62, 0.0 + s * 0.09], [0.07, 0.15, 0.08], METAL, 0xa7aeb7, 8); rail(B, METAL, chrome, [[s * 0.1, 0.5, 0.18], [s * 0.18, 0.32, 0.1], [s * 0.19, 0.3, -0.5], [s * 0.19, 0.32, -0.98]], 0.032, 7); rail(B, TRIM, black, [[s * 0.33, 1.16, 0.3], [s * 0.38, 1.155, 0.19]], 0.019, 5); drop([s * 0.35, 1.29, 0.33], [0.055, 0.035, 0.015], METAL, chrome, 8); rail(B, METAL, chrome, [[s * 0.3, 1.17, 0.33], [s * 0.35, 1.27, 0.33]], 0.006, 3); lit.box(s * 0.135, 0.86, 0.55, 0.045, 0.045, 0.04, amber, PAINT); stop.box(s * 0.105, 0.74, -0.94, 0.045, 0.045, 0.04, amber, PAINT); rail(B, METAL, chrome, [[0, 0.74, -0.93], [s * 0.1, 0.74, -0.935]], 0.008, 3); rail(B, METAL, chrome, [[0, 0.88, 0.55], [s * 0.13, 0.86, 0.545]], 0.008, 3); }
  }
  drop([0, 0.93, 0.56], [0.095, 0.095, 0.1], METAL, chrome, lod ? 6 : 12, 0.95); round(lit, PAINT, warm, 0, 0.93, 0.665, 0.075, lod ? 6 : 12, 1); round(stop, PAINT, red, 0, 0.74, -0.985, 0.05, lod ? 6 : 10); if (!lod) drop([0, 0.74, -0.94], [0.06, 0.06, 0.05], METAL, chrome, 9, 0.9);
  if (!lod) grid(B, GLASS, SIDE, [0, 1.0, 0.2], seq(4, -1, 1), seq(2), (u, k) => [u * (0.19 - 0.03 * k), 1.06 + 0.3 * k - 0.06 * u * u * k, 0.56 - 0.14 * k - 0.09 * u * u]);
  biker(B, lod, { seat: [0.8, -0.3], lean: 0.1, grip: [0.355, 1.17, 0.24], peg: [0.2, 0.36, 0.3], jacket: 0xf2ede0, trousers: 0x2f4666, helmet: [TRIM, 0xe9e1cc], bare: true });
  if (lod < 2) bikePlate(B, lod, 0.6, -1.0);
  return bikeOut(B, lit, stop, { r, width: 0.17, type: 'alloy', n: 16, sw: 0.009, hex: 0xc9cfd6, rim: 0.68, white: true }, [zf, zr], [0, 0.93, 0.68], [0, 0.74, -0.99]);
};

// ---------------------------------------------------------------- what is on the road

const CAB = taxi(SEDAN), OLDCAB = taxi({ ...BARGE, cab: { ...BARGE.cab, vinyl: null, back: { q: 0.76, hex: SIDE } }, wheel: { ...BARGE.wheel, white: false, hex: 0x2a2d33, capHex: chrome } }, true);
const COP = patrol(EXEC), OLDCOP = patrol({ ...BARGE, hl: 2.29, cab: { ...BARGE.cab, vinyl: null, back: { q: 0.76, hex: SIDE } } }, true);
const LORRY = [0xf0f1ef, 0xf0f1ef, 0xf0f1ef, 0x8f1d26, 0x1f3f7a, 0x14161a, 0x1d5a4c, 0xd9dcdf, 0xc4571f];
/**
 * Variants by kind, in the order trafficGeometry(kind, moving, variant) counts them; any whole number will do, it wraps.
 * `paint` is a taste from TASTES or a fixed list of colours (see paintTable).
 */
export const VARIANTS = {
  sedan: [{ id: 'saloon', name: 'Mid-size saloon', car: SEDAN }, { id: 'executive', name: 'Executive saloon', car: EXEC, paint: 'sober' }, { id: 'barge', name: 'Eighties full-size saloon', car: BARGE, paint: 'vintage' }],
  taxi: [{ id: 'cab', name: 'Taxi', car: CAB, paint: [0xf2b705] }, { id: 'oldcab', name: 'Old-school taxi', car: OLDCAB, paint: [0xf2b705] }],
  hatch: [{ id: 'hot', name: 'Five-door hatch', car: HATCH, paint: 'lively' }, { id: 'bubble', name: 'City runabout', car: BUBBLE, paint: 'pastel' }],
  suv: [{ id: 'cross', name: 'Crossover', car: CROSS }, { id: 'lodge', name: 'Full-size SUV', car: LODGE, paint: 'sober' }, { id: 'trail', name: 'Trail wagon', car: TRAIL, paint: 'lively' }],
  pickup: [{ id: 'crew', name: 'Crew-cab pickup', car: TRUCKLET }, { id: 'oldtimer', name: 'Two-tone farm truck', car: OLDTIMER, paint: 'vintage' }],
  van: [{ id: 'courier', name: 'Mango Mail delivery van', car: COURIER, paint: [0xf1f2f0] }, { id: 'trade', name: 'Tradesman van', car: TRADE, paint: [0xf1f2f0, 0xf1f2f0, 0xf1f2f0, 0xc3c7cc, 0x9fc4d2] }, { id: 'mini', name: 'Minivan', car: MINI }],
  truck: [{ id: 'box', name: 'Bayside box lorry', build: rigid(boxBody, { driver: 0 }), paint: LORRY }, { id: 'boat', name: 'Flatbed with a boat', build: rigid(boatBody, { driver: 3, mate: 1 }), paint: LORRY }],
  bus: [{ id: 'city', name: 'Bayline city bus', car: CITYBUS, paint: [0xf1f2f0] }, { id: 'coach', name: 'Sunset Tours coach', car: COACH, paint: [0xf1f2f0, 0xe9e0c8, 0xc3c7cc] }],
  sport: [{ id: 'coupe', name: 'Sports coupe', car: COUPE, paint: 'loud' }, { id: 'droptop', name: 'Convertible', car: DROPTOP, paint: 'beach' }, { id: 'wedge', name: 'Eighties wedge', car: WEDGE, paint: [0xf1f2f0, 0xf1f2f0, 0xc3141f, 0xc3141f, 0x111317, 0xf4b400, 0xf28fb1, 0xc3c7cc] }],
  police: [{ id: 'patrol', name: 'Patrol car', car: COP, paint: [0xf2f4f8] }, { id: 'classic', name: 'Eighties patrol car', car: OLDCOP, paint: [0xf2f4f8] }],
  moto: [{ id: 'sport', name: 'Sports bike', build: sportbike, paint: 'loud' }, { id: 'cruiser', name: 'Cruiser', build: cruiser, paint: 'vintage' }],
  semi: [{ id: 'box', name: 'Gulfstar box trailer', build: artic(highBox), paint: LORRY }, { id: 'tanker', name: 'Key Lime tanker', build: artic(tanker), paint: LORRY }],
};

/** Paints and how common each is on an ordinary modern car, in percent (they add up to 100). */
export const PAINTS = [
  { name: 'white', hex: 0xf1f2f0, share: 19, set: 'plain' }, { name: 'pearl', hex: 0xe6e3da, share: 5, set: 'plain' }, { name: 'silver', hex: 0xb9bec5, share: 13, set: 'plain' },
  { name: 'mid grey', hex: 0x7b818a, share: 9, set: 'plain' }, { name: 'graphite', hex: 0x3f444c, share: 9, set: 'plain' }, { name: 'black', hex: 0x111317, share: 17, set: 'plain' },
  { name: 'navy', hex: 0x1b2f57, share: 5, set: 'colour' }, { name: 'royal blue', hex: 0x1f5aa8, share: 4, set: 'colour' }, { name: 'red', hex: 0xb01c25, share: 5, set: 'colour' }, { name: 'burgundy', hex: 0x5e1822, share: 2, set: 'colour' },
  { name: 'forest', hex: 0x24473a, share: 1.5, set: 'colour' }, { name: 'champagne', hex: 0xb7a585, share: 2, set: 'colour' }, { name: 'bronze', hex: 0x6d4a31, share: 1, set: 'colour' },
  { name: 'orange', hex: 0xe2641e, share: 1, set: 'loud' }, { name: 'yellow', hex: 0xf0b81c, share: 1, set: 'loud' }, { name: 'electric blue', hex: 0x2a8cff, share: 1, set: 'loud' }, { name: 'lime', hex: 0xa9d432, share: 0.5, set: 'loud' },
  { name: 'seafoam', hex: 0x9fd6c4, share: 0.8, set: 'pastel' }, { name: 'flamingo', hex: 0xf28fb1, share: 0.6, set: 'pastel' }, { name: 'powder blue', hex: 0x9cc7e0, share: 0.8, set: 'pastel' }, { name: 'butter', hex: 0xf2dc93, share: 0.6, set: 'pastel' }, { name: 'coral', hex: 0xf0866a, share: 0.6, set: 'pastel' },
  { name: 'cream', hex: 0xe8dfc6, share: 0.2, set: 'vintage' }, { name: 'turquoise', hex: 0x2f9a9c, share: 0.2, set: 'vintage' }, { name: 'mustard', hex: 0xb98a2c, share: 0.1, set: 'vintage' }, { name: 'tan', hex: 0x9c7550, share: 0.1, set: 'vintage' },
];
// How many times likelier each set is for some models than on the ordinary car.
const TASTES = {
  sober: { plain: 1.3, colour: 0.8, loud: 0, pastel: 0, vintage: 0 }, lively: { plain: 0.8, colour: 1.6, loud: 4, pastel: 1.5, vintage: 1 }, loud: { plain: 0.45, colour: 1.4, loud: 13, pastel: 1, vintage: 0 },
  pastel: { plain: 0.45, colour: 0.6, loud: 2, pastel: 14, vintage: 12 }, beach: { plain: 0.6, colour: 1, loud: 3, pastel: 9, vintage: 10 }, vintage: { plain: 0.3, colour: 1.3, loud: 0.3, pastel: 8, vintage: 40 },
};
/** 256 colours for one model in the right proportions: colour = table[Math.floor(hash * 256)]. */
export function paintTable(kind, variant = 0) {
  const taste = pick(kind, variant).paint, out = new Uint32Array(256);
  const list = Array.isArray(taste) ? taste.map((hex) => [hex, 1]) : PAINTS.map((p) => [p.hex, p.share * (TASTES[taste]?.[p.set] ?? 1)]), total = list.reduce((a, p) => a + p[1], 0);
  let i = 0, sum = list[0][1];
  for (let k = 0; k < 256; k++) { while (i < list.length - 1 && ((k + 0.5) / 256) * total > sum) sum += list[++i][1]; out[k] = list[i][0]; }
  return out;
}
const pick = (kind, variant) => { const list = VARIANTS[kind], n = list.length; return list[((variant % n) + n) % n]; };

const packed = (b, slot = 0) => pack(b, 40)[slot];
/** Stretch or shrink a finished vehicle by a centimetre or so, each end on its own, until it fills its hitbox exactly. */
function fit({ B, lit, stop, at, w, lamp, tailLamp }, { hl, hw }) {
  const lists = [B, lit, stop].flatMap((b) => b.s.flatMap((s) => [s.p, s.sp]));
  let nose = 0, tail = 0, wide = 0;
  for (const p of lists) for (let i = 0; i < p.length; i += 3) { nose = Math.max(nose, p[i + 2]); tail = Math.max(tail, -p[i + 2]); wide = Math.max(wide, Math.abs(p[i])); }
  for (const [x, , z] of at) { nose = Math.max(nose, z + w.r); tail = Math.max(tail, w.r - z); wide = Math.max(wide, Math.abs(x) + w.width / 2); }
  const kx = Math.min(1, (hw - 0.001) / wide), kf = (hl - 0.001) / nose, kb = (hl - 0.001) / tail, z = (v) => v * (v > 0 ? kf : kb);
  for (const p of lists) for (let i = 0; i < p.length; i += 3) { p[i] *= kx; p[i + 2] = z(p[i + 2]); }
  for (const p of [...at, lamp, tailLamp]) { p[0] *= kx; p[2] = z(p[2]); }
}
function finish(v, lod, moving, box, kit) {
  fit(v, box);
  const { B, lit, stop, at, w, lamp, tailLamp } = v, { hl, hw } = box;
  let W = new kit.Builder(); wheelInto(W, w, lod);
  if (w.both) { const one = W; W = new kit.Builder(); for (const x of [1e-9, -1e-9]) kit.bake(W, one, x, 0, 0); } // a bike shows both faces of its wheels
  if (lod || !moving) for (const [x, y, z] of at) kit.bake(B, W, x, y, z);
  if (lod) { // every lamp goes in one mesh; the headlamps are brighter to make up for the dimmer tail lamp material
    lit.s.forEach((from, i) => { for (const [a, k] of [['p', 1], ['c', 2], ['sp', 1], ['sc', 2]]) for (const v of from[a]) stop.s[i][a].push(v * k); });
    const body = fuse(B, 40), lights = packed(stop), height = body.boundingBox.max.y;
    if (lod === 2) for (const g of [body, lights]) g.scale(1 / hw, 1 / height, 1 / hl); // a unit box, as before
    return { body, lights, height };
  }
  const parts = pack(B, 40); glaze(parts[GLASS]);
  const height = parts.reduce((a, g) => { g?.computeBoundingBox(); return Math.max(a, g?.boundingBox.max.y ?? 0); }, 0);
  const flare = (dir, [x, y, z], s, hex) => kit.flareQuads(dir, x ? [-x, x] : [0], y, s, hex, Math.abs(z) + 0.04);
  return {
    parts, head: packed(lit), tail: packed(stop), headGlow: flare(1, lamp, 0.38, 0xffe6b8), tailGlow: flare(-1, tailLamp, 0.3, 0xff2a3a),
    wheel: moving ? { geometry: packed(W, TRIM), r: w.r, at } : null, exhausts: [], hl, hw, height,
    signals: [lamp, tailLamp].map(([x, y, z]) => [x ? Math.min(hw - 0.1, x + 0.1) : 0.15, y, z]), // where an indicator flashes: front and rear, on the +x side
  };
}
/** One vehicle at one level of detail (0 near, 1 mid, 2 far). kit = the builder from models.js, which imports this file. */
export function buildTraffic(kind, variant, lod, moving, kit) {
  const spec = pick(kind, variant);
  coarse = lod;
  return finish(spec.build ? spec.build(lod, kit) : car(spec.car, lod, kit), lod, moving, KINDS.find((k) => k.id === kind), kit);
}
