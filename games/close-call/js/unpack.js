// Reads the packed cars of art/r8.py and art/car.py: the other half of pack() there, number for number. No three.js in here: besides being
// imported, this file is started as a worker (see studio.js), so that unpacking millions of triangles never holds up the game.

/** The list at the front of the file. Every piece: level, group, slot, how much of everything, and where it starts (at). */
export function contents(bytes) {
  const size = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + size)));
  let at = 4 + size;
  for (const m of head.mesh) { m.at = at; at += m.len; }
  if (at !== bytes.length) throw Error('Broken model file');
  return head;
}

const LINEAR = Float64Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const SHADE = Float64Array.from({ length: 64 }, (_, i) => (i / 63) ** 2.2);
const UVMAPPED = { carbon: 1, soft: 1, leather: 1 };

/**
 * One piece: { n vertices, t triangles, pos: Int16 x3 (times step = metres), nor: Float32 x3, col: Float32 x3 (light, not screen colours), axis, index }.
 * Triangles come as steps over an edge of one of the last few, places and normals as how far off a guess from the neighbour was.
 */
export function unpack(bytes, m) {
  const { n, t, p: places, far: nf, d, bits } = m, M = (1 << (bits - 1)) - 1, mask = (1 << bits) - 1, half = 1 << (bits - 1);
  let at = m.at; const take = (k) => { const a = at; at += k; return bytes.subarray(a, at); }, wide = (k) => { const lo = take(k), hi = take(k); return (i) => lo[i] | (hi[i] << 8); };
  const code = take(t), more = take(m.more), xy = take(t), zz = take(t), far = wide(nf), dx = wide(places), dy = wide(places), dz = wide(places), dn = wide(d), dm = wide(d), shade = take(n), tint = take(n), turn = UVMAPPED[m.slot] ? take(n) : null;
  if (at !== m.at + m.len) throw Error('Broken model file');
  const P = new Int16Array(places * 3), first = new Int32Array(places).fill(-1), after = new Int32Array(n).fill(-1), when = new Int32Array(places); // the vertices at a place: a list, the last used first
  const pos = new Int16Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), axis = new Uint8Array(n), index = new Uint16Array(t * 3);
  const O = new Int16Array(n * 2), K = new Uint8Array(n), C = new Uint8Array(n), recent = new Int32Array(16), E = new Int32Array(16 * 5);
  let np = 0, nv = 0, nr = 0, ne = 0, im = 0, iff = 0, idn = 0;
  const zag = (v) => (v & 1 ? -((v + 1) >> 1) : v >> 1), wrap = (v) => ((v + half) & mask) - half;
  /** A place: a new one, one of the last used, or spelled out. */
  const corner = (k, a, b, c) => {
    if (k >= 1 && k <= 14) return recent[(nr - k) & 15];
    let q;
    if (k === 0) {
      q = np++; const o = q * 3, r = [dx(q), dy(q), dz(q)];
      for (let i = 0; i < 3; i++) P[o + i] = (a < 0 ? 0 : P[a * 3 + i]) + (b < 0 ? 0 : P[b * 3 + i]) - (c < 0 ? 0 : P[c * 3 + i]) + zag(r[i]);
    } else q = np - 1 - far(iff++);
    recent[nr++ & 15] = q; return q;
  };
  const F = [0, 0, 0], out = [0, 0], A = [0, 0, 0], B = [0, 0, 0];
  const fold = (x, y, z) => {
    let s = Math.abs(x) + Math.abs(y); s += Math.abs(z); if (s === 0) s = 1; const a = x / s, b = y / s;
    out[0] = Math.floor((z < 0 ? (1 - Math.abs(b)) * (x >= 0 ? 1 : -1) : a) * M + 0.5); out[1] = Math.floor((z < 0 ? (1 - Math.abs(a)) * (y >= 0 ? 1 : -1) : b) * M + 0.5);
  };
  const unfold = (v, r) => {
    let x = O[v * 2] / M, y = O[v * 2 + 1] / M, z = 1 - Math.abs(x); z -= Math.abs(y);
    if (z < 0) { const q = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); y = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = q; }
    const l = Math.sqrt(x * x + y * y + z * z); r[0] = x / l; r[1] = y / l; r[2] = z / l;
  };
  let X = 0, Y = 0, Z = 0, U = 0, V = 0, last = -1, crossed = false;
  /** A vertex at place q: the one the neighbour used, one used here before, or a new one. i: which corner of the triangle. */
  const look = (k, q, same, i) => {
    if (k < 14) {
      if (same >= 0) { if (k === 0) { if (first[q] !== same) lift(q, same); return same; } k--; }
      let v = first[q]; while (k-- > 0) v = after[v]; if (first[q] !== v) lift(q, v); return v;
    }
    if (!crossed) {
      crossed = true; const x = X * 3, y = Y * 3, z = Z * 3, ax = P[y] - P[x], ay = P[y + 1] - P[x + 1], az = P[y + 2] - P[x + 2], bx = P[z] - P[x], by = P[z + 1] - P[x + 1], bz = P[z + 2] - P[x + 2];
      F[0] = ay * bz - az * by; F[1] = az * bx - ax * bz; F[2] = ax * by - ay * bx;
    }
    const v = last + 1; let g0, g1;
    if (i < 2 || m.way === 0) { fold(F[0], F[1], F[2]); [g0, g1] = out; }
    else if (m.way === 1) { let l = Math.sqrt(F[0] * F[0] + F[1] * F[1] + F[2] * F[2]); if (l === 0) l = 1; unfold(U, A); unfold(V, B); fold(3 * (F[0] / l) - A[0] - B[0], 3 * (F[1] / l) - A[1] - B[1], 3 * (F[2] / l) - A[2] - B[2]); [g0, g1] = out; }
    else { g0 = (O[U * 2] + O[V * 2]) >> 1; g1 = (O[U * 2 + 1] + O[V * 2 + 1]) >> 1; }
    if (k === 15) { g0 = wrap(g0 + zag(dn(idn))); g1 = wrap(g1 + zag(dm(idn++))); }
    O[v * 2] = g0; O[v * 2 + 1] = g1;
    const old = first[q], like = same >= 0 ? same : old >= 0 ? old : i === 0 ? last : U, two = i === 2 && old < 0;
    K[v] = (two ? (K[U] + K[V]) >> 1 : like < 0 ? 0 : K[like]) + zag(shade[v]); C[v] = (like < 0 ? 0 : C[like]) + tint[v];
    if (turn) { const a = Math.abs(F[0]), b = Math.abs(F[1]), c = Math.abs(F[2]); axis[v] = ((a >= b && a >= c ? 0 : b >= c ? 1 : 2) + turn[v]) % 3; }
    for (let j = 0; j < 3; j++) pos[v * 3 + j] = P[q * 3 + j];
    after[v] = old; first[q] = v; last = v; return v;
  };
  const lift = (q, v) => { let b = first[q]; while (b >= 0 && after[b] !== v) b = after[b]; if (b >= 0) after[b] = after[v]; after[v] = first[q]; first[q] = v; };
  const push = (a, b, c, d, e) => { const o = (ne++ & 15) * 5; E[o] = a; E[o + 1] = b; E[o + 2] = c; E[o + 3] = d; E[o + 4] = e; };
  for (let i = 0; i < t; i++) {
    const c = code[i], edge = c >> 4, k = c & 15; let sx = -1, sy = -1, w; crossed = false;
    if (edge < 15) { const o = ((ne - 1 - edge) & 15) * 5; X = E[o]; Y = E[o + 1]; const opp = E[o + 2]; sx = E[o + 3]; sy = E[o + 4]; Z = corner(k, X, Y, opp); }
    else { const l = np - 1; X = corner(k, l, l, l); const q = more[im++]; Y = corner(q >> 4, X, X, X); Z = corner(q & 15, Y, Y, Y); }
    U = look(xy[i] & 15, X, sx, 0); V = look(xy[i] >> 4, Y, sy, 1); w = look(zz[i], Z, -1, 2);
    index[i * 3] = U; index[i * 3 + 1] = V; index[i * 3 + 2] = w;
    if (edge < 15) { push(Z, Y, X, w, V); push(X, Z, Y, U, w); } else { push(Y, X, Z, V, U); push(Z, Y, X, w, V); push(X, Z, Y, U, w); }
  }
  if (last + 1 !== n || np !== places) throw Error('Broken model file');
  const pal = m.pal.map((h) => [LINEAR[h >> 16], LINEAR[(h >> 8) & 255], LINEAR[h & 255]]);
  for (let v = 0; v < n; v++) { unfold(v, A); const o = v * 3, s = SHADE[K[v]], c = pal[C[v]]; for (let j = 0; j < 3; j++) { nor[o + j] = A[j]; col[o + j] = c[j] * s; } }
  return { n, t, pos, nor, col, axis, index };
}

// ---------------------------------------------------------------- pieces put together

/** What the game asks for, from what the file holds: [group, side of the car]. Behind null comes the cabin's shell, left out when you sit inside. */
const JOIN = { car: [['half', 1], ['half', -1], ['mid', 1], null, ['halfshell', 1], ['halfshell', -1], ['midshell', 1]] };
const GROUPS = ['car', ...['f', 'r'].flatMap((e) => ['turn', 'turnnear', 'turnfar', 'still', 'near', 'far'].map((g) => e + g)), 'cabin', 'wheel', 'down', 'up', 'lever'];
const CABIN = { cabin: 1, wheel: 1, down: 1, up: 1, lever: 1 }, AS = { soft: 'trim', leather: 'trim', glow: 'head' }; // outside, fewer materials do
const slotOf = (m) => (CABIN[m.group] ? m.slot : AS[m.slot] ?? m.slot);
const TILES = { carbon: 87, soft: 8, leather: 8 }; // texture tiles per metre, as in cabin-kit.js
const uvOf = (g, step, s, uv, o) => { for (let i = 0; i < g.n; i++) { const a = g.axis[i], x = g.pos[i * 3], y = g.pos[i * 3 + 1], z = g.pos[i * 3 + 2]; uv[(o + i) * 2] = (a === 0 ? z : x) * step * s; uv[(o + i) * 2 + 1] = (a === 1 ? z : y) * step * s; } };

/** Every mesh of one level, both sides of the car in one, ready for three.js: { group, slot, position, normal, color, uv?, index, outer }. */
export function* whole(bytes, head, level) {
  const all = head.mesh.filter((m) => m.level === level);
  for (const group of GROUPS) for (const slot of new Set(all.map(slotOf))) {
    const list = []; let outer = 0, n = 0, t = 0;
    for (const w of JOIN[group] ?? [[group, 1]]) { if (!w) { outer = t; continue; } for (const m of all) if (m.group === w[0] && slotOf(m) === slot) { list.push([m, w[1]]); n += m.n; t += m.t; } }
    if (!n) continue; if (!JOIN[group]) outer = t;
    const position = new Float32Array(n * 3), normal = new Float32Array(n * 3), color = new Float32Array(n * 3), uv = TILES[slot] ? new Float32Array(n * 2) : null, index = n < 65536 ? new Uint16Array(t * 3) : new Uint32Array(t * 3), made = new Map(); let v = 0, i = 0;
    for (const [m, side] of list) {
      let g = made.get(m); if (!g) made.set(m, (g = unpack(bytes, m)));
      for (let k = 0; k < g.pos.length; k++) position[v * 3 + k] = g.pos[k] * m.step;
      normal.set(g.nor, v * 3); color.set(g.col, v * 3); if (uv) uvOf(g, m.step, TILES[slot], uv, v);
      if (side < 0) for (let k = v * 3; k < (v + g.n) * 3; k += 3) { position[k] = -position[k]; normal[k] = -normal[k]; }
      const I = g.index; for (let k = 0; k < I.length; k += 3) { index[i++] = v + I[k]; index[i++] = v + I[side < 0 ? k + 2 : k + 1]; index[i++] = v + I[side < 0 ? k + 1 : k + 2]; }
      v += g.n;
    }
    yield { group, slot, position, normal, color, uv, index, outer: outer * 3 };
  }
}

/**
 * One level in lumps small enough to hand to the graphics card one at a time, in half the room: whole numbers instead of fractions, and of the car
 * only its left half (`half`, `halfshell`: draw them twice). Each { group, slot, data: place x3 _ normal x3 _ colour x3 _, uv?, index, step, ball }.
 */
export function* lumps(bytes, head, level) {
  const groups = new Map(); for (const m of head.mesh) if (m.level === level) { const k = m.group + '/' + slotOf(m); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m); }
  for (const all of groups.values()) {
    all.sort((a, b) => b.n - a.n);
    while (all.length) {
      const list = [all.shift()]; let n = list[0].n; for (let i = 0; i < all.length;) if (n + all[i].n < 65535) { n += all[i].n; list.push(...all.splice(i, 1)); } else i++;
      const { group, step } = list[0], slot = slotOf(list[0]), t = list.reduce((s, m) => s + m.t, 0), data = new Int16Array(n * 12), uv = TILES[slot] ? new Float32Array(n * 2) : null, index = new Uint16Array(t * 3), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; let v = 0, i = 0;
      for (const m of list) {
        const g = unpack(bytes, m); if (uv) uvOf(g, step, TILES[slot], uv, v);
        for (let k = 0, o = v * 12; k < g.n; k++, o += 12) for (let j = 0; j < 3; j++) { const p = g.pos[k * 3 + j]; data[o + j] = p; if (p < lo[j]) lo[j] = p; if (p > hi[j]) hi[j] = p; data[o + 4 + j] = Math.round(g.nor[k * 3 + j] * 32767); data[o + 8 + j] = Math.round(g.col[k * 3 + j] * 32767); }
        for (const q of g.index) index[i++] = q + v; v += g.n;
      }
      const c = lo.map((q, j) => (q + hi[j]) / 2); let r = 0; for (let o = 0; o < data.length; o += 12) r = Math.max(r, (data[o] - c[0]) ** 2 + (data[o + 1] - c[1]) ** 2 + (data[o + 2] - c[2]) ** 2);
      yield { group, slot, data, uv, index, step, ball: [...c, Math.sqrt(r)] };
    }
  }
}

/** The bytes of a file, unpacked if the host has not done so on the way. */
export async function fetched(url, options) {
  const r = await fetch(url, options); if (!r.ok) throw Error('HTTP ' + r.status);
  let b = await r.arrayBuffer();
  if (new Uint8Array(b, 0, 1)[0] === 31) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return new Uint8Array(b);
}

// ---- as a worker: { url, whole: [levels], lumps: [levels] } comes in, one message for each mesh goes out, then { done, extra: the rest of the list at the front }
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) onmessage = async ({ data: { url, ...ask } }) => {
  try {
    const bytes = await fetched(url, ask.options), head = contents(bytes), send = (level, kind, m) => postMessage({ level, kind, m }, [m.position, m.normal, m.color, m.data, m.uv, m.index].filter(Boolean).map((a) => a.buffer));
    for (const level of ask.whole ?? []) for (const m of whole(bytes, head, level)) send(level, 'whole', m);
    for (const level of ask.lumps ?? []) for (const m of lumps(bytes, head, level)) send(level, 'lumps', m);
    const { mesh, ...extra } = head; postMessage({ done: true, extra });
  } catch (e) { postMessage({ failed: String(e?.message ?? e) }); }
};
