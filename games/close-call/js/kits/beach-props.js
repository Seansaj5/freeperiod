// The small things on Miami Beach that repeat: cafe tables, people, parasols, parked convertibles, royal palms, boats.
// White surfaces take the colour of each copy, everything else keeps its own.
import { GLOSS, LAMP, Mason, NEON, PAINT, SKIN, W, WATER, UPLIGHT } from './beach-build.js';

const WHITE = 0xffffff, DARK = 0x2b3044, STEEL = 0xb9c6d2, HAIR = 0x2a1a14, WOOD = 0xb98457;

function person(m, pose) {
  const shorts = pose === 'walk' ? 0x2b3a66 : 0xf2efe8;
  if (pose === 'lie') { // on a towel or a lounger
    m.box(0, 0.2, 0, 0.36, 0.17, 0.62, WHITE, {}, 'u'); m.box(0, 0.2, -0.38, 0.33, 0.15, 0.22, WHITE, {}, 'u');
    for (const k of [-1, 1]) { m.box(k * 0.1, 0.2, -0.88, 0.13, 0.12, 0.85, SKIN, {}, 'u'); m.box(k * 0.27, 0.2, -0.02, 0.09, 0.09, 0.62, SKIN, {}, 'u'); }
    m.ball(0, 0.32, 0.5, 0.12, 0.12, 0.14, SKIN, 6, 4); m.ball(0, 0.33, 0.55, 0.13, 0.12, 0.13, HAIR, 5, 3); return m.geometry();
  }
  const sit = pose === 'sit', y = sit ? 0.48 : 0.86;
  if (sit) for (const k of [-1, 1]) { m.box(k * 0.1, y - 0.06, 0.22, 0.15, 0.15, 0.46, shorts); m.box(k * 0.1, 0, 0.42, 0.11, y - 0.02, 0.12, SKIN, {}, 'ut'); }
  else for (const k of [-1, 1]) { const f = pose === 'walk' ? k * 0.2 : 0; m.bar(k * 0.1, 0.02, f, k * 0.09, 0.5, f * 0.35, 0.065, SKIN); m.bar(k * 0.09, 0.45, f * 0.4, k * 0.08, y, 0, 0.09, shorts); m.box(k * 0.1, 0, f + 0.05, 0.1, 0.07, 0.24, 0xf0f0f0, {}, 'u'); }
  m.tube(0, y - 0.04, 0, 0.15, 0.34, WHITE, 6, 0.17, {}, false); m.tube(0, y + 0.3, 0, 0.17, 0.24, WHITE, 6, 0.1); // shirt
  m.tube(0, y + 0.52, 0, 0.055, 0.1, SKIN, 5, 0.055, {}, false); m.ball(0, y + 0.74, 0.01, 0.1, 0.14, 0.115, SKIN, 6, 4); m.ball(0, y + 0.78, -0.035, 0.112, 0.12, 0.112, HAIR, 6, 3, {}, 0);
  for (const k of [-1, 1]) { const f = pose === 'walk' ? -k * 0.18 : sit ? 0.28 : 0.03; m.bar(k * 0.2, y + 0.46, 0, k * 0.25, y + 0.18, f * 0.5, 0.05, WHITE); m.bar(k * 0.25, y + 0.2, f * 0.45, k * 0.2, y + (sit ? 0.16 : -0.04), f + 0.02, 0.04, SKIN); }
  return m.geometry();
}

function cafe(m, shade) {
  const g = { g: 0xffb066, g0: 0.7 };
  m.tube(0, 0, 0, 0.26, 0.04, DARK, 7); m.tube(0, 0.04, 0, 0.045, 0.68, DARK, 5, 0.045, {}, false); m.tube(0, 0.72, 0, 0.46, 0.05, 0xfaf6ee, 10, 0.46, g); m.tube(0, 0.77, 0, 0.05, 0.1, 0xffc877, 5, 0.04, { kind: LAMP });
  for (const k of [-1, 1]) { const x = k * 0.8; m.box(x, 0.44, 0, 0.42, 0.06, 0.44, 0xfaf6ee, g); m.box(x + k * 0.19, 0.5, 0, 0.05, 0.44, 0.44, 0xfaf6ee, {}, 'u'); for (const a of [-0.17, 0.17]) for (const b of [-0.18, 0.18]) m.box(x + a, 0, b, 0.035, 0.44, 0.035, STEEL, {}, 'ut'); }
  if (shade) { m.tube(0, 0.7, 0, 0.03, 1.9, WOOD, 5, 0.03, {}, false); dome(m, 0, 2.05, 0, 1.55, 0.55, 8, { g: 0xffb066, g0: 0.7 }); }
  return m.geometry();
}
/** A parasol canopy: panels in turn the copy's colour and off-white, with a pale underside. */
function dome(m, x, y, z, r, h, n, o = {}) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, c = i % 2 ? WHITE : 0xfaf3e8, p = [Math.sin(a), Math.cos(a)], q = [Math.sin(b), Math.cos(b)], e = 0.55, f = y + h * 0.72;
    m.quad(x + p[0] * r, y, z + p[1] * r, x + q[0] * r, y, z + q[1] * r, x + q[0] * r * e, f, z + q[1] * r * e, x + p[0] * r * e, f, z + p[1] * r * e, c); m.quad(x + p[0] * r * e, f, z + p[1] * r * e, x + q[0] * r * e, f, z + q[1] * r * e, x, y + h, z, x, y + h, z, c);
    m.quad(x + q[0] * r, y, z + q[1] * r, x + p[0] * r, y, z + p[1] * r, x, y + h * 0.86, z, x, y + h * 0.86, z, c, { ao0: 0.72, ao1: 0.55, g: o.g, g0: o.g0, g1: o.g0 });
    m.quad(x + p[0] * r, y - 0.16, z + p[1] * r, x + q[0] * r, y - 0.16, z + q[1] * r, x + q[0] * r, y, z + q[1] * r, x + p[0] * r, y, z + p[1] * r, c, { ao0: 0.9 });
  }
}
function parasol(m) {
  { const n = m.n; m.v(0.5, 0.07, 0.3, 0, 1, 0, 0xf3dfbb, 0.6, PAINT, 0, 0, 0, 0); for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI * 2; m.v(0.5 + Math.sin(a) * 2.2, 0.05, 0.3 + Math.cos(a) * 2, 0, 1, 0, 0xf3dfbb, 1, PAINT, 0, 0, 0, 0); if (i) { m.I[m.k++] = n; m.I[m.k++] = n + i; m.I[m.k++] = n + i + 1; } } } // its shade on the sand
  m.tube(0, -0.2, 0, 0.035, 2.75, 0xf4ead8, 5, 0.035, {}, false); dome(m, 0, 2.05, 0, 1.75, 0.62, 8);
  for (const k of [-1, 1]) { const x = k * 1.05; m.box(x, 0.26, 0.25, 0.68, 0.09, 1.45, 0xfaf6ee, {}, ''); m.quad(x - 0.34, 0.35, -0.48, x + 0.34, 0.35, -0.48, x + 0.34, 0.86, -1.02, x - 0.34, 0.86, -1.02, 0xfaf6ee); m.quad(x + 0.34, 0.3, -0.48, x - 0.34, 0.3, -0.48, x - 0.34, 0.8, -1.04, x + 0.34, 0.8, -1.04, 0xd8cfc2); m.box(x, 0.352, 0.3, 0.6, 0.02, 1.3, WHITE, {}, 'u'); for (const z of [-0.4, 0.85]) m.box(x, 0, z, 0.6, 0.27, 0.06, 0xd9d2c8, {}, 'ut'); }
  return m.geometry();
}

/** A fifties convertible, nose towards +z, 5.2 m long. fine: more sections and chrome. */
function classic(m, fine) {
  const half = fine ? [[0.86, 0.3], [0.95, 0.46], [0.94, 0.66], [0.86, 0.8], [0.6, 0.87], [0, 0.89]] : [[0.9, 0.3], [0.95, 0.6], [0.8, 0.83], [0, 0.89]], prof = [...half.map(([x, y]) => [-x, y]), ...half.slice(0, -1).reverse()], e = prof.length - 1, sh = { kind: GLOSS };
  // station z, width, belt height, top height
  const Z = [[2.62, 0.78, 0.9, 0.8], [2.5, 0.93, 0.98, 0.93], [1.9, 1, 1.02, 1.02], [0.75, 1, 1, 1.0], [0.6, 1, 0.99, 0.93], [-1.1, 1, 0.98, 0.93], [-1.3, 1, 1.02, 1], [-2.1, 0.98, 1.08, 1], [-2.62, 0.86, 1.06, 0.9]].filter((_, i) => fine || [0, 2, 5, 8].includes(i));
  const rows = Z.map(([z, w, belt, top]) => prof.map(([x, y]) => [x * w, y * (Math.abs(x) > 0.75 ? belt : top), z]));
  m.quad(-0.98, 0.03, 2.6, 0.98, 0.03, 2.6, 0.98, 0.03, -2.65, -0.98, 0.03, -2.65, 0x17161d); // the dark underneath
  m.loft(rows, WHITE, sh);
  for (const [z, f] of [[2.62, 1], [-2.62, -1]]) { const r = rows[f > 0 ? 0 : rows.length - 1], j = fine ? 2 : 1; m.quad(f * r[0][0], 0.3, z, f * r[e][0], 0.3, z, f * r[e - j][0], r[e - j][1], z, f * r[j][0], r[j][1], z, WHITE, sh); m.box(0, 0.36, z + f * 0.06, 1.8, 0.16, 0.16, 0xe6ebf2, sh, fine ? '' : 'ulr'); }
  m.quad(-0.66, 0.845, 0.62, 0.66, 0.845, 0.62, 0.66, 0.845, -1.2, -0.66, 0.845, -1.2, 0x2a1a22);
  for (const z of [0.0, -0.95]) for (const k of fine ? [-1, 1] : [0]) { if (fine) m.box(k * 0.33, 0.8, z, 0.58, 0.16, 0.5, 0xf3e6dc, {}, 'u'); m.box(k * 0.33, 0.84, z - 0.27, k ? 0.58 : 1.2, 0.46, 0.13, 0xe2574c, {}, 'u'); }
  m.quad(-0.74, 0.87, 0.78, 0.74, 0.87, 0.78, 0.66, 1.3, 0.42, -0.66, 1.3, 0.42, 0x9fd0dc, sh); m.quad(0.74, 0.87, 0.77, -0.74, 0.87, 0.77, -0.66, 1.3, 0.41, 0.66, 1.3, 0.41, 0x7fb0bc, sh);
  for (const k of [-1, 1]) {
    if (!fine) { m.box(k * 0.86, 0.72, -2.66, 0.16, 0.32, 0.06, 0xff3b3b, { kind: LAMP }, 'ulrf'); m.box(k * 0.7, 0.58, 2.6, 0.24, 0.2, 0.06, 0xfff4d8, { kind: LAMP }, 'ulrb'); for (const z of [1.62, -1.6]) for (const [q, c, o] of [[0.36, 0x17171d, 0], [0.24, 0xf4f0ea, 0.01]]) { const x = k * (0.955 + o); m.quad(x, 0.34, z + q * k, x, 0.34 - q, z, x, 0.34, z - q * k, x, 0.34 + q, z, c); } continue; }
    m.quad(k * 0.9, 0.84, -1.5, k * 0.86, 0.84, -2.6, k * 0.86, 1.14, -2.66, k * 0.89, 0.92, -1.9, WHITE, sh); m.quad(k * 0.86, 0.84, -2.6, k * 0.9, 0.84, -1.5, k * 0.89, 0.92, -1.9, k * 0.86, 1.14, -2.66, WHITE, sh); m.box(k * 0.86, 0.78, -2.66, 0.12, 0.3, 0.06, 0xff3b3b, { kind: LAMP }); m.ball(k * 0.7, 0.68, 2.58, 0.13, 0.13, 0.08, 0xfff4d8, 7, 4, { kind: LAMP });
    for (const z of [1.62, -1.6]) m.wheel(k * 0.84, 0.34, z, 0.34, 0.2, 0x17171d, 0xe8e8ee, 12); m.box(k * 0.965, 0.6, -0.1, 0.02, 0.05, 4.4, 0xeef2f6, sh, 'u'); m.bar(k * 0.72, 0.87, 0.77, k * 0.66, 1.3, 0.41, 0.03, 0xe6ebf2, sh);
  }
  if (fine) { m.bar(-0.67, 1.31, 0.41, 0.67, 1.31, 0.41, 0.03, 0xe6ebf2, sh); for (let i = 0; i < 7; i++) m.box(0, 0.5 + i * 0.035, 2.64, 1.0, 0.016, 0.05, 0xeef2f6, sh, 'u'); m.bar(0, 0.93, 1.1, 0, 0.98, 2.4, 0.02, 0xeef2f6, sh); m.tube(-0.32, 1.0, 0.38, 0.17, 0.02, 0x222228, 9); }
  return m.geometry();
}

/** Royal palm: a pale straight trunk lit from below at night, green shaft, feathery crown. Drawn with the two-sided material. */
function royal(m, fine) {
  const H = 10.5, n = fine ? 9 : 4, g = UPLIGHT, F = fine ? 19 : 9, S = fine ? 7 : 2;
  m.tube(0, 0, 0, 0.36, 1, 0xb7a896, n, 0.25, { g, g0: 0.95, g1: 0.8 }, false); if (fine) { m.tube(0, 1, 0, 0.25, 4, 0xd3c6b2, n, 0.3, { g, g0: 0.8, g1: 0.42 }, false); m.tube(0, 5, 0, 0.3, 4, 0xcbbda8, n, 0.2, { g, g0: 0.42, g1: 0.2 }, false); } else m.tube(0, 1, 0, 0.27, 8, 0xcfc1ac, n, 0.2, { g, g0: 0.8, g1: 0.2 }, false);
  m.tube(0, 9, 0, 0.22, H - 8.9, 0x86b552, n, 0.12, { g, g0: 0.3, g1: 0.2 }, false);
  for (let f = 0; f < F; f++) {
    const a = f * 2.4 + 0.3, sx = Math.sin(a), cz = Math.cos(a), t0 = f / F, L = 3.5 + (f % 3) * 0.35, rise = 0.2 + 3.1 * t0, fall = 3.5 - 0.7 * t0, tone = [0x3f8f49, 0x357f43, 0x5aa552][f % 3], width = fine ? 0.62 : 0.8;
    const at = (t, w) => { const r = L * t * (1 - 0.14 * t), y = H + rise * t * 1.35 - fall * t * t * 0.95 - Math.abs(w) * 0.55; return [sx * r + cz * w, y, cz * r - sx * w]; };
    for (let i = 0; i < S; i++) {
      const t = 0.04 + (0.96 * i) / S, u = 0.04 + (0.96 * (i + 1)) / S, wide = (q) => width * Math.sin(Math.PI * Math.min(1, q * 0.80 + 0.17)), o = { ao0: 0.78 + 0.28 * t, ao1: 0.95 + 0.25 * u, g, g0: 0.26, g1: 0.12 };
      for (const k of [-1, 1]) if (fine) { // two leaflets a step, swept towards the tip, with sky between them
        for (const h of [0, 0.5]) { const q = t + (u - t) * h, e = q + (u - t) * 0.47; m.quad(...at(q, 0), ...at(e, 0), ...at(e + 0.10, k * wide(e)), ...at(q + 0.115, k * wide(q) * 0.94), tone, o); }
      } else m.quad(...at(t, 0), ...at(u, 0), ...at(Math.min(1, u + 0.03), k * wide(u) * (i ? 0.35 : 1)), ...at(t + 0.08, k * wide(t) * (i ? 1 : 0.8)), tone, o);
    }
  }
  return m.geometry();
}

/** A motor yacht about 16 m long, bow towards +z, waterline at y = 0. */
function yacht(m, fine) {
  const S = [[-7.6, 2.0, 1.7], [-6, 2.25, 1.75], [-2, 2.35, 1.85], [2, 2.2, 2.05], [5, 1.5, 2.35], [7, 0.7, 2.6], [8.4, 0.04, 2.8]].filter((_, i) => fine || i % 2 === 0);
  const hull = S.map(([z, w, y]) => [[-w, y, z], [-w * 0.93, 0.9, z - (z > 4 ? 0.4 : 0)], [-w * 0.7, -0.3, z - (z > 4 ? 1.2 : 0)], [w * 0.7, -0.3, z - (z > 4 ? 1.2 : 0)], [w * 0.93, 0.9, z - (z > 4 ? 0.4 : 0)], [w, y, z]]);
  m.loft(hull, (i, j) => (j === 2 || j === 3 ? 0x243a66 : 0xf7f5f2), { kind: GLOSS });
  for (let i = 0; i + 1 < S.length; i++) { const [a, p, y] = S[i], [b, q, t] = S[i + 1]; m.quad(-q, t, b, q, t, b, p, y, a, -p, y, a, 0xd9b48c); for (const k of [-1, 1]) m.bar(k * p, y + 0.05, a, k * q, t + 0.05, b, 0.07, WHITE); }
  m.quad(2, -0.3, -7.6, -2, -0.3, -7.6, -2, 1.7, -7.6, 2, 1.7, -7.6, 0xf0ece6);
  for (const [z, d, w, y, h] of [[-1.4, 8.4, 3.5, 1.8, 1.75], [-2.2, 5.6, 2.9, 3.65, 1.5]]) { m.box(0, y, z, w, 0.4, d, 0xf7f5f2, {}, 'u'); m.box(0, y + 0.4, z - 0.1, w - 0.16, h - 0.7, d - 0.5, 0x1c3a52, { kind: GLOSS, g: 0xffc070, g0: 0.9, g1: 0.9 }, 'ut'); m.box(0, y + h - 0.3, z - 0.4, w + 0.3, 0.22, d + 0.7, 0xf7f5f2, {}, ''); m.box(0, y + h - 0.24, z - 0.4, w + 0.36, 0.07, d + 0.76, 0x35d8ff, { kind: NEON }, 'tu'); }
  m.box(0, 5.1, -3, 0.3, 1.5, 0.8, 0xf7f5f2, {}, 'u'); m.bar(-1.2, 6.2, -3.1, 1.2, 6.2, -3.1, 0.06, STEEL); m.tube(0, 6.5, -3, 0.03, 1.8, STEEL, 4, 0.02); m.box(0, 1.9, -6.6, 2.6, 0.45, 0.8, WHITE, {}, 'u'); m.ball(0, 8.4, -3, 0.1, 0.1, 0.1, 0xffffff, 5, 3, { kind: LAMP });
  return m.geometry();
}
/** A sailing boat at anchor or under way, 11 m, bow towards +z. up: sails set. */
function sail(m, up) {
  const S = [[-4.6, 1.2, 1], [-1, 1.65, 1], [2.5, 1.2, 1.15], [5.6, 0.04, 1.4]];
  m.loft(S.map(([z, w, y]) => [[-w, y, z], [-w * 0.8, 0.2, z], [0, -0.4, z - (z > 4 ? 1 : 0)], [w * 0.8, 0.2, z], [w, y, z]]), (i, j) => (j === 2 ? 0xd1495b : 0xfdfaf4), { kind: GLOSS });
  for (let i = 0; i < 3; i++) { const [a, p, y] = S[i], [b, q, t] = S[i + 1]; m.quad(-q, t, b, q, t, b, p, y, a, -p, y, a, 0xd6ab7c); }
  m.box(0, 1, -0.3, 1.9, 0.6, 3.6, 0xfdfaf4, {}, 'u'); m.box(0, 1.2, -0.3, 1.94, 0.26, 3, 0x1c3a52, { kind: GLOSS, g: 0xffc070, g0: 0.8, g1: 0.8 }, 'ut'); m.tube(0, 1.2, 0.7, 0.08, 13, 0xe9edf2, 5, 0.05); m.bar(0, 2.2, 0.6, 0, 2.2, -4.2, 0.06, 0xe9edf2); m.ball(0, 14.3, 0.7, 0.1, 0.1, 0.1, 0xffffff, 5, 3, { kind: LAMP });
  if (up) { const N = 6; for (const [z0, z1, y0, y1, k] of [[0.62, -4.1, 2.4, 13.6, 1], [5.3, 0.8, 1.5, 11.6, 1]]) for (let i = 0; i < N; i++) { const t = i / N, u = (i + 1) / N, bz = (q) => z1 + (z0 - z1) * 1 * q, y = (q) => y0 + (y1 - y0) * q, lead = (q) => (z0 > 3 ? z0 + (z1 - z0) * q : z0), tail = (q) => (z0 > 3 ? z1 + 0.1 : z1 + (z0 - z1) * q), b = (q) => 0.7 * (1 - q) * k, c = i === 4 ? WHITE : 0xfffdf6; void bz;
    const A = [0, y(t), lead(t)], B = [b(t), y(t), (lead(t) + tail(t)) / 2], C = [0.25 * (1 - t), y(t), tail(t)], D = [0, y(u), lead(u)], E = [b(u), y(u), (lead(u) + tail(u)) / 2], G = [0.25 * (1 - u), y(u), tail(u)]; for (const [p, q, r, s] of [[A, B, E, D], [B, C, G, E]]) { m.quad(...p, ...q, ...r, ...s, c); m.quad(...q, ...p, ...s, ...r, c, { ao0: 0.92, ao1: 0.92 }); } } } else m.box(0, 2.25, -1.8, 0.3, 0.3, 4.4, 0x3a6fd0);
  return m.geometry();
}
/** Pool club bed: a white frame with curtains. */
function cabana(m) {
  m.box(0, 0, 0, 3, 0.16, 3, 0xc9a27c, {}, 'u'); for (const a of [-1, 1]) for (const b of [-1, 1]) { m.box(a * 1.4, 0.16, b * 1.4, 0.12, 2.5, 0.12, 0xfdfaf4, {}, 'ut'); m.box(a * 1.36, 0.2, b * 1.2, 0.05, 2.4, 0.42, 0xfaf6f0, { g: 0xffb066, g0: 0.8, g1: 0.4 }, 'ut'); }
  m.box(0, 2.66, 0, 3.2, 0.16, 3.2, WHITE, {}, ''); m.box(0, 2.5, 1.56, 3.2, 0.2, 0.06, WHITE, {}, 'u'); m.box(0, 0.16, -0.1, 2.2, 0.45, 2.1, 0xfaf6f0, { g: 0xffb066, g0: 0.6, g1: 0.6 }, 'u'); m.box(0, 0.61, -0.95, 2.1, 0.3, 0.35, WHITE, {}, 'u'); m.box(0, 2.6, 0, 0.3, 0.05, 0.3, 0xffd9a0, { kind: LAMP }, 't');
  return m.geometry();
}
function torch(m) { m.tube(0, 0, 0, 0.05, 2, WOOD, 5, 0.06, { g: 0xff9a3c, g0: 0.2, g1: 1 }, false); m.tube(0, 2, 0, 0.07, 0.22, DARK, 6, 0.12); m.ball(0, 2.36, 0, 0.1, 0.22, 0.1, 0xffa23c, 5, 4, { kind: NEON }); return m.geometry(); }

// ---- far models: a handful of triangles with the right colours
function farPerson(m) { m.box(0, 0, 0, 0.3, 0.86, 0.2, 0x2b3a66, {}, 'ut'); m.box(0, 0.86, 0, 0.42, 0.52, 0.26, WHITE, {}, 'u'); m.box(0, 1.42, 0, 0.2, 0.3, 0.22, SKIN, {}, 'u'); return m.geometry(); }
function cone(m, y, r, h, n = 6) { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; m.quad(Math.sin(a) * r, y, Math.cos(a) * r, Math.sin(b) * r, y, Math.cos(b) * r, 0, y + h, 0, 0, y + h, 0, i % 2 ? WHITE : 0xfaf3e8); m.k -= 3; } }
function farParasol(m) { cone(m, 2, 1.75, 0.66); m.quad(-1.5, 0.05, 2, 2.4, 0.05, 2, 2.4, 0.05, -1.5, -1.5, 0.05, -1.5, 0xc4b08f); for (const k of [-1, 1]) m.quad(k * 1.05 - 0.34, 0.36, 0.95, k * 1.05 + 0.34, 0.36, 0.95, k * 1.05 + 0.34, 0.8, -1, k * 1.05 - 0.34, 0.8, -1, 0xfaf6ee); return m.geometry(); }
function farCafe(m) { const g = { g: 0xffb066, g0: 0.7, g1: 0.7 }; m.quad(-0.4, 0.76, 0.4, 0.4, 0.76, 0.4, 0.4, 0.76, -0.4, -0.4, 0.76, -0.4, 0xfaf6ee, g); for (const k of [-1, 1]) m.box(k * 0.85, 0.2, 0, 0.4, 0.6, 0.42, 0xe9e4da, g, 'ub'); cone(m, 2, 1.55, 0.6); return m.geometry(); }
function farClassic(m) { m.box(0, 0.3, 0, 1.86, 0.62, 5.2, WHITE, { kind: GLOSS }, 'u'); m.box(0, 0.9, -0.55, 1.3, 0.34, 1.3, 0xe2574c, {}, 'u'); m.quad(-0.95, 0, 2.5, 0.95, 0, 2.5, 0.95, 0.3, 2.6, -0.95, 0.3, 2.6, 0x17171d); m.quad(0.8, 0.6, -2.62, -0.8, 0.6, -2.62, -0.8, 0.75, -2.62, 0.8, 0.75, -2.62, 0xff3b3b, { kind: LAMP }); return m.geometry(); }
function farRoyal(m) {
  const g = UPLIGHT; m.tube(0, 0, 0, 0.3, 10.4, 0xcfc1ac, 4, 0.18, { g, g0: 0.85, g1: 0.2 }, false);
  for (let f = 0; f < 8; f++) { const a = f * 2.4 + 0.3, sx = Math.sin(a), cz = Math.cos(a), up = 0.4 + (f / 8) * 1.7, at = (r, y, w) => [sx * r + cz * w, 10.5 + y, cz * r - sx * w], tone = [0x3f8f49, 0x357f43, 0x5aa552][f % 3], o = { g, g0: 0.26, g1: 0.12 }; m.quad(...at(0.1, 0, -0.1), ...at(0.1, 0, 0.1), ...at(2, up, 0.75), ...at(2, up, -0.75), tone, o); m.quad(...at(2, up, -0.75), ...at(2, up, 0.75), ...at(3.6, up - 1.7, 0.12), ...at(3.6, up - 1.7, -0.12), tone, o); }
  return m.geometry();
}

/** Every shared prop as a Pool, by name. */
export function propPools(ctx, mat) {
  const m = new Mason(9000), k = ctx.graphics.sceneryScale, make = (fn, ...a) => fn(m.begin(0, 0), ...a), P = {};
  const add = (name, fn, args, per, far, fine = null, near = 0) => { const M = fn === royal ? mat.leaf : mat; P[name] = ctx.pool(make(fn, ...args), M, per, true, far); if (fine) P[name].detail(make(fn, ...fine), M, near * k); };
  const reach = (d) => d * (0.55 + 0.45 * Math.min(1.2, k));
  add('table', cafe, [false], 46, reach(170)); add('parasolTable', cafe, [true], 34, reach(300));
  add('stand', person, ['stand'], 26, reach(210)); add('walk', person, ['walk'], 26, reach(230)); add('sit', person, ['sit'], 48, reach(150)); add('lie', person, ['lie'], 30, reach(170));
  add('parasol', parasol, [], 60, reach(460));
  add('classic', classic, [false], 22, reach(420), [true], 62);
  add('royal', royal, [false], 60, 720, [true], 88);
  add('yacht', yacht, [false], 12, 900, [true], 170); add('sail', sail, [true], 5, 930); add('moored', sail, [false], 16, 640);
  add('cabana', cabana, [], 14, reach(420)); add('torch', torch, [], 20, reach(260));
  if (k < 0.9) for (const [names, fn, args, at] of [[['parasolTable'], farCafe, [], 80], [['walk'], farPerson, [], 60], [['parasol'], farParasol, [], 95], [['classic'], farClassic, [], 110], [['royal'], farRoyal, [], 130]])
    for (const name of names) P[name].thin(make(fn, ...args), fn === farRoyal ? mat.leaf : mat, at); // the lower settings swap in simple models early
  return P;
}
void W; void WATER; void PAINT;
