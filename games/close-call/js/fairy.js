// Fairy lights: little glass bulbs on a thin cable between two things that hold it, and warm lights wound round the trunk of a palm.
// Every string in sight, wherever it hangs, goes into three draws: the bulbs, the cables and the light they leave on the ground.
//   A bulb is a flat square that always faces you, painted as a glass ball with its cap: clear and dim by day, glowing at night. Too far
//   away to fill a pixel it becomes a soft dot of the same light instead, so a row of them turns into a dotted line and never flickers.
//   Beyond that every second one fades out while the ones between grow as much brighter (see share).
//   A cable is a real catenary, worked out in the vertex shader from four numbers. Bulbs and cable swing round the line between the ends.
//   The light on the ground multiplies what is already drawn there, so paving stays paving.
// The kits say where: string() for one, set() for the ones that belong to a model (SETS), terrace(), street() and trunk().
import * as THREE from 'three';
import { has, model, want } from './assets.js';
import { SKY_AT, light } from './shade.js';
import { S } from './surface.js';
import { hash } from './util.js';

const GLASS = 0.036, GAP = 0.42; // radius of a bulb, metres between two
const NEAR = [95, 145], FAR = [200, 290]; // metres over which every second bulb goes, and then every second of the rest; for a bulb of that radius
const MOST = { bulbs: 15000, cables: 1300, pools: 900 }; // room in the buffers
const W = 12; // numbers per copy in all three
const lin = (hex) => new THREE.Color(hex);
/** Mostly warm white. What a string is made of: one colour after the other. */
const HUES = { warm: [0xff9c56], party: [0xff9c56, 0xff4a3c, 0xffa02a, 0x4fd070, 0x4f9cff, 0xff62a6], sea: [0xff9c56, 0xff9c56, 0x58d8d0, 0xff9c56, 0xff7a9c] };
const MIX = Object.fromEntries(Object.entries(HUES).map(([k, l]) => [k, l.map((h) => { const c = lin(h); return [c.r, c.g, c.b, h === 0xff9c56 ? 0 : 0.5]; })]));

/**
 * The strings that belong to a model, in its own frame (x along the road, z towards it). at: [from x y z, to x y z, sag, kind].
 * posts: [x, z, height] where the model has none. floor: how high the ground under them is. dim: how much of their light reaches it.
 */
const row = (x0, x1, n, y, z, sag, kind) => Array.from({ length: n }, (_, i) => [x0 + ((x1 - x0) * i) / n, y, z, x0 + ((x1 - x0) * (i + 1)) / n, y, z, sag, kind]);
export const SETS = {
  'beach/tiki': { floor: 0.34, at: [...[[-11.6, -0.4, 11.6, -0.4], [11.6, -0.4, 11.6, -14.6], [11.6, -14.6, -11.6, -14.6], [-11.6, -14.6, -11.6, -0.4]].map(([a, b, c, d]) => [a, 4.15, b, c, 4.15, d, 0.62, 'warm']), ...[[-1, -0.4], [1, -0.4], [1, -14.6], [-1, -14.6]].map(([k, z]) => [k * 11.6, 4.15, z, k * 3.3, 4.75, -7.5 + (z + 7.5) * 0.3, 0.45, 'sea'])] },
  'beach/kiosk': { floor: 0.05, posts: [[-4.7, -4.7, 3.4], [4.7, -4.7, 3.4], [4.7, 4.7, 3.4], [-4.7, 4.7, 3.4]], at: [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => [[0.1 * a, 4.06, 0.1 * b, 4.7 * a, 3.34, 4.7 * b, 0.24, 'warm'], [4.7 * a, 3.34, 4.7 * b, -4.7 * b, 3.34, 4.7 * a, 0.5, 'warm']]) },
  'downtown/trucks': { floor: 0.1, at: [[-9.8, -1.6, 0, -1.6, 'party'], [0, -1.6, 9.8, -1.6, 'party'], [-9.8, 8.8, 0, 8.8], [0, 8.8, 9.8, 8.8], [-9.8, -1.6, 0, 8.8], [0, -1.6, 9.8, 8.8], [0, -1.6, -9.8, 8.8], [9.8, -1.6, 0, 8.8]].map(([a, b, c, d, k]) => [a, 4.38, b, c, 4.38, d, 0.7, k || 'warm']) },
  'downtown/conbar': { floor: 0.1, at: [[-9.8, 4.58, 8, -7, 5.62, -4.6, 0.8, 'warm'], [0, 4.58, 8.4, -1, 5.62, -4.6, 0.8, 'warm'], [9.8, 4.58, 8, 4.4, 5.62, -4.6, 0.8, 'warm'], [-9.8, 4.58, 8, 0, 4.58, 8.4, 0.7, 'party'], [0, 4.58, 8.4, 9.8, 4.58, 8, 0.7, 'party']] },
  'downtown/cafe_deck': { floor: 0.12, at: [-1.7, 1.7].flatMap((z) => row(-6.9, 6.9, 2, 3.29, z, 0.13, 'warm')) }, // tight: the parasols reach up to 2.9 m
  'downtown/depot': { floor: 7.86, at: [-18.7, -7.5, 3.7].map((x) => [x, 11.52, 9.1, x, 11.52, -5.5, 0.7, 'warm']).concat([[-18.7, 11.52, 9.1, -7.5, 11.52, 9.1, 0.7, 'warm'], [-7.5, 11.52, 9.1, 3.7, 11.52, 9.1, 0.7, 'warm'], [-18.7, 11.52, 9.1, -7.5, 11.52, -5.5, 0.9, 'warm'], [-7.5, 11.52, 9.1, 3.7, 11.52, -5.5, 0.9, 'warm']]) },
  'downtown/brewery': { floor: 0.1, at: [...row(-18, 4, 2, 3.98, 14.5, 0.6, 'warm'), [-18, 3.98, 14.5, -17, 6, 5.55, 0.5, 'warm'], [-7, 3.98, 14.5, -7, 6, 5.55, 0.5, 'warm'], [4, 3.98, 14.5, 3, 6, 5.55, 0.5, 'warm']] },
  'downtown/market': { floor: 0.12, at: [-1, 1].flatMap((k) => [12, 2, -5].map((z) => [k * 13, 8.2, z, 0, 11, 4, 0.9, 'party'])) },
  'west/dominos': { floor: 0.18, at: [...row(-9.2, 9.2, 3, 3.22, -1.42, 0.3, 'warm'), ...row(-9.2, 9.2, 3, 3.22, -9.58, 0.3, 'warm')] },
  'keys/tiki': { floor: 0.17, at: [...row(-6.7, 6.7, 3, 2.98, 5.14, 0.14, 'sea'), ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * 1.9, 6.62, 0, a * 6.75, 3.12, b * 4.95, 0.05, 'warm'])] }, // along the edge of the thatch and down its corners
  'keys/marina': { floor: 0.57, posts: [-22.5, -7.5, 7.5, 22.5].map((x) => [x, 0.95, 4.1]), at: row(-22.5, 22.5, 3, 4.05, 0.95, 0.9, 'sea') },
  'keys/heron': { floor: 0.1, at: row(-6.5, 6.5, 3, 3.5, 5.03, 0.28, 'warm') },
  'keys/hank': { floor: 0.1, at: row(-7, 7, 4, 6.8, 6.08, 0.26, 'warm') },
  'keys/silver': { floor: 0.05, at: [[-2.8, 2.36, 3.52, 2.3, 2.36, 3.52, 0.2, 'party']] },
  'keys/mobile': { floor: 0.05, at: [[-3.6, 2.78, 4.72, 2.6, 2.78, 4.72, 0.18, 'party']] },
};
/** Where the edge of the porch roof is on the hotels of Ocean Drive, metres in front of the wall. The ones left out have none to tie a string to. */
const EAVES = { coraline: 4.82, starliner: 4.32, seaglass: 4.52, azurea: 4.02, marisol: 4.32, sanderling: 4.52, lunette: 4.52, bellamar: 4.52, calypso: 4.52, palmera: 3.82 };

/** A rope over a gap of L metres whose far end is h higher, hanging `sag` under the straight line half way: y(x) = a cosh((x - x0) / a) + something. */
export function catenary(L, h, sag) {
  sag = Math.max(sag, L * 0.004); let a = (L * L) / (8 * sag);
  for (let i = 0; i < 6; i++) { const u = L / (2 * a); a -= (a * (Math.cosh(u) - 1) - sag) / (Math.cosh(u) - 1 - u * Math.sinh(u)); }
  return { a, x0: L / 2 - a * Math.asinh(h / (2 * a * Math.sinh(L / (2 * a)))) };
}

export class Fairy {
  noRays = true; // the ray tracer does without them: the light on the ground stands in
  slots = new Map(); trees = new Map(); late = []; last = new THREE.Vector3(1e9, 0, 0); dirty = false; lit = false;

  constructor(ctx) {
    this.x = ctx; this.direct = !ctx.graphics.bloom; this.far = 430 * Math.min(1.15, Math.max(0.62, ctx.graphics.sceneryScale));
    this.uH = { value: 400 }; const u = { uHour: light.uHour, uAir: light.uAir, uSkyMap: light.uSkyMap, uSunW: light.uSunW, uH: this.uH, uFar: { value: this.far } }, g = this.direct ? 1 : 0;
    const make = (geo, n, names, vertexShader, fragmentShader, order, blend) => {
      const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(n * W), W).setUsage(THREE.DynamicDrawUsage); names.forEach((k, i) => geo.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
      const mat = ctx.mat(new THREE.ShaderMaterial({ uniforms: u, vertexShader: HEAD + vertexShader, fragmentShader: HEAD + fragmentShader, defines: { DIRECT: g }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...blend }));
      const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = order; m.userData.noShadow = m.userData.noRays = true; ctx.group.add(m);
      // the mirror draws the same strings into a much smaller picture, and a pixel is what everything is measured in
      m.onBeforeRender = (r) => { const t = r.getRenderTarget(), h = t ? t.height : r.domElement.height; if (h !== this.uH.value) this.uH.value = h; mat.uniformsNeedUpdate = true; };
      return { m, buf, n: 0, most: n };
    };
    const soft = { blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
    this.bulbs = make(quad(), MOST.bulbs, ['aAt', 'aHow', 'aHue'], BULB_V, BULB_F, 4, soft);
    this.cables = make(ribbon(ctx.hi ? 14 : 8), MOST.cables, ['aFrom', 'aTo', 'aHow'], CABLE_V, CABLE_F, 3, soft);
    this.pools = make(quad(), MOST.pools, ['aMid', 'aLong', 'aHue'], POOL_V, POOL_F, 1, { blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor });
    this.posts = ctx.pool(post(), ctx.skin, 60, true, 260);
    ctx.pools.push(this);
    want('plants').then(() => { if (!ctx.disposed) for (const [slot, was, q] of this.late.splice(0)) if (this.slots.get(slot) === was) this.trunk(slot, q); });
  }

  // ---------------------------------------------------------------- hanging them up

  at(slot) { let s = this.slots.get(slot); if (!s) this.slots.set(slot, (s = [])); this.dirty = true; return s; }
  /** One string from a to b (world, metres). floor: height of the ground under it, or null to leave no light there. o: gap, r, wide, k. */
  string(slot, ax, ay, az, bx, by, bz, sag = 0.4, kind = 'warm', floor = null, o = null) {
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), h = by - ay; if (L < 0.4) return;
    const { a, x0 } = catenary(L, h, sag), s0 = Math.sinh(-x0 / a), len = a * (Math.sinh((L - x0) / a) - s0), r = o?.r || GLASS, n = Math.max(2, Math.round(len / (o?.gap || GAP))), seed = hash(Math.round(ax * 10), Math.round(az * 10), Math.round(bx * 10)) * 0.996, sx = -dz / L, sz = dx / L, hues = MIX[kind], B = new Float32Array(n * W), N = [0, 0, 0]; let p = 0;
    for (let share = 0; share < 3; share++) for (let i = share === 2 ? 1 : share * 2; i < n; i += share === 2 ? 2 : 4, N[share]++) {
      const x = x0 + a * Math.asinh((((i + 0.5) / n) * len) / a + s0), u = x / L, y = a * (Math.cosh((x - x0) / a) - Math.cosh(x0 / a)), c = hues[i % hues.length];
      B[p] = ax + dx * u; B[p + 1] = ay + h * u; B[p + 2] = az + dz * u; B[p + 3] = Math.max(0.001, h * u - y); B[p + 4] = sx; B[p + 5] = sz; B[p + 6] = Math.floor(hash(i, seed * 997) * 255) + seed; B[p + 7] = r; B[p + 8] = c[0]; B[p + 9] = c[1]; B[p + 10] = c[2]; B[p + 11] = share + c[3]; p += W;
    }
    const e = { x: ax + dx / 2, y: ay, z: az + dz / 2, half: L / 2, q: r / GLASS, B, N, C: new Float32Array([ax, ay, az, a, dx, h, dz, x0, sx, sz, seed, L]), P: null };
    if (floor !== null) { const c = kind === 'party' ? [1, 0.46, 0.30] : [1, 0.52, 0.22]; e.P = new Float32Array([e.x, floor + 0.03, e.z, (o?.k ?? 1) * 1.8, dx / 2 + (dx / L) * 1.6, 0, dz / 2 + (dz / L) * 1.6, o?.wide || 2.6, c[0], c[1], c[2], 0]); }
    this.at(slot).push(e);
  }
  /** A slim post to tie strings to, h metres high. */
  post(slot, x, y, z, h, tint = 0x3a3632, ry = 0) { this.posts.add(slot, x, y, z, ry, 1, h / 4, 1, 0, tint); }
  /** The strings that belong to a model standing at x y z, turned by ry. */
  set(slot, name, x, y, z, ry, k = 1, kx = k, ky = k) {
    const q = SETS[name]; if (!q) return; const c = Math.cos(ry), s = Math.sin(ry), X = (a, b) => x + a * kx * c + b * k * s, Z = (a, b) => z - a * kx * s + b * k * c;
    for (const [px, pz, h] of q.posts || []) this.post(slot, X(px, pz), y, Z(px, pz), h * ky, 0x5a4636, ry);
    for (const [ax, ay, az, bx, by, bz, sag, kind] of q.at) this.string(slot, X(ax, az), y + ay * ky, Z(ax, az), X(bx, bz), y + by * ky, Z(bx, bz), sag * k, kind, y + q.floor * ky, q);
  }
  /** Over the tables in front of a hotel: from the edge of its porch roof out to a row of posts and back, and along the posts. f: where the hotel stands, w: its width. */
  terrace(slot, f, name, w, floor) {
    const zi = EAVES[name], zo = 6.45, bay = 7.4, x0 = -w / 2 + 0.55, n = Math.floor((w - 1.2) / bay); if (!zi || n < 1) return; const c = Math.cos(f.h), s = Math.sin(f.h), X = (a, b) => f.x + a * c + b * s, Z = (a, b) => f.z - a * s + b * c, hi = f.y + 3.92, lo = f.y + 3.74, g = f.y + floor;
    for (let i = 0; i <= n; i++) {
      const x = x0 + i * bay; this.post(slot, X(x, zo), f.y + 0.05, Z(x, zo), 3.92, 0x2c4a4c, f.h); if (i === n) break;
      this.string(slot, X(x, zo), hi, Z(x, zo), X(x + bay, zo), hi, Z(x + bay, zo), 0.42, 'warm', g, { wide: 3.2 });
      this.string(slot, X(x, zo), hi, Z(x, zo), X(x + bay / 2, zi), lo, Z(x + bay / 2, zi), 0.2); this.string(slot, X(x + bay / 2, zi), lo, Z(x + bay / 2, zi), X(x + bay, zo), hi, Z(x + bay, zo), 0.2);
    }
  }
  /** Along a pavement or a quay: posts every 7 m, `len` metres in the direction ry (as a model's x axis). */
  street(slot, x, y, z, ry, len = 21, kind = 'warm', h = 4.1) {
    const n = Math.max(1, Math.round(len / 7)), dx = Math.cos(ry) * (len / n), dz = -Math.sin(ry) * (len / n); x -= (dx * n) / 2; z -= (dz * n) / 2;
    for (let i = 0; i <= n; i++) { this.post(slot, x + dx * i, y, z + dz * i, h, 0x4a3a2c, ry); if (i < n) this.string(slot, x + dx * i, y + h - 0.04, z + dz * i, x + dx * (i + 1), y + h - 0.04, z + dz * (i + 1), 0.55, kind, y + 0.1); }
  }
  /** Small warm lights wound round the trunk of the palm that was planted last (see Palms in scenery.js), or of the one in q: { name, x, y, z, ry, sx, sy, sz }. */
  trunk(slot, q) {
    if (!q?.name) return; const T = shapeOf(q.name); if (!T) { if (!has('plants', q.name)) this.late.push([slot, this.at(slot), { ...q }]); q.name = ''; return; } q.name = ''; // never twice round the same one
    const c = Math.cos(q.ry), s = Math.sin(q.ry), top = Math.min(5.4, T.top * q.sy * 0.86), P = [], step = this.x.hi ? 0.125 : 0.2, r = 0.0145, col = MIX.warm[0]; let a = hash(Math.round(q.x), Math.round(q.z), 9) * 6.28, y = 0.34;
    for (let i = 0; y < top; i++) {
      const [lx, lz, R] = T.at(y / q.sy), d = R * q.sx + 0.014, m = hash(i, Math.round(q.x), 5), b = a + (m - 0.5) * 0.25, X = lx * q.sx + Math.sin(b) * d, Z = lz * q.sz + Math.cos(b) * d; P.push(q.x + X * c + Z * s, q.y + y + (hash(i, 7) - 0.5) * 0.07, q.z - X * s + Z * c, m);
      a += step / d; y += (0.25 * step) / (6.283 * d);
    }
    const n = P.length / 4, B = new Float32Array(n * W), N = [0, 0, 0]; let p = 0;
    for (let share = 0; share < 3; share++) for (let i = share === 2 ? 1 : share * 2; i < n; i += share === 2 ? 2 : 4, N[share]++) { B[p] = P[i * 4]; B[p + 1] = P[i * 4 + 1]; B[p + 2] = P[i * 4 + 2]; B[p + 6] = Math.floor(P[i * 4 + 3] * 255) + 0.5; B[p + 7] = r; B[p + 8] = col[0]; B[p + 9] = col[1]; B[p + 10] = col[2]; B[p + 11] = share; p += W; }
    const [mx, mz] = T.at((top * 0.5) / q.sy), [ex, ez] = T.at(top / q.sy), wx = (u, v) => q.x + u * q.sx * c + v * q.sz * s, wz = (u, v) => q.z - u * q.sx * s + v * q.sz * c, X = wx(mx, mz), Z = wz(mx, mz), up = [X, q.y + top / 2 + 0.1, Z, 3.4, (wx(ex, ez) - X) * 1.1, top / 2 + 0.7, (wz(ex, ez) - Z) * 1.1, 0.62, 1, 0.52, 0.22, 1], down = [q.x, q.y + 0.1, q.z, 1.3, 1.9, 0, 0, 1.9, 1, 0.52, 0.22, 0];
    this.at(slot).push({ x: q.x, y: q.y, z: q.z, half: 2, q: 0.5, B, N, C: null, P: new Float32Array([...up, ...down]) });
  }

  // ---------------------------------------------------------------- what every pool in Scenery can do

  clear(slot) { if (this.slots.delete(slot)) this.dirty = true; }
  /** Put what is near enough into the buffers, whenever something changed or the camera has moved on a little. */
  update(cam) {
    const on = light.uHour.value.z > 0.02, { bulbs: b, cables: c, pools: p } = this;
    if (!this.dirty && on === this.lit && this.last.distanceToSquared(cam) < 144) return;
    this.dirty = false; this.lit = on; this.last.copy(cam); b.n = c.n = p.n = 0; const far = (on ? this.far : 105) + 14;
    for (const s of this.slots.values()) for (const e of s) {
      const d = Math.hypot(e.x - cam.x, e.y - cam.y, e.z - cam.z) - e.half, q = e.q; if (d > far * (q < 1 ? 0.8 : 1)) continue;
      const n = d > FAR[1] * q + 14 ? e.N[0] : d > NEAR[1] * q + 14 ? e.N[0] + e.N[1] : e.B.length / W;
      put(b, e.B, n); if (e.C && d < 100) put(c, e.C, 1); if (e.P && on && d < 260) put(p, e.P, e.P.length / W);
    }
    for (const t of [b, c, p]) { t.m.visible = t.n > 0; t.m.geometry.instanceCount = t.n; if (t.n) { t.buf.clearUpdateRanges(); t.buf.addUpdateRange(0, t.n * W); t.buf.needsUpdate = true; } }
  }
  dispose() { for (const t of [this.bulbs, this.cables, this.pools]) { t.m.removeFromParent(); t.m.geometry.dispose(); } }
}
function put(t, a, n) { n = Math.min(n, t.most - t.n); if (n <= 0) return; t.buf.array.set(n * W === a.length ? a : a.subarray(0, n * W), t.n * W); t.n += n; }

// ---------------------------------------------------------------- shapes

function flat(pos, idx) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.instanceCount = 0; return g; }
const quad = () => flat([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], [0, 1, 2, 0, 2, 3]);
/** x: share of the way along, y: which edge. */
function ribbon(n) { const p = [], i = []; for (let k = 0; k <= n; k++) { p.push(k / n, -1, 0, k / n, 1, 0); if (k < n) i.push(k * 2, k * 2 + 2, k * 2 + 1, k * 2 + 1, k * 2 + 2, k * 2 + 3); } return flat(p, i); }
/** A turned post 4 m high with a foot and a ball on top; the copy's tint is its colour. */
function post() {
  const g = new THREE.LatheGeometry([[0.11, 0], [0.11, 0.03], [0.05, 0.05], [0.042, 0.5], [0.032, 3.93], [0.05, 3.94], [0.05, 3.97], [0.018, 3.99], [0.03, 4.03], [0.001, 4.06]].map(([x, y]) => new THREE.Vector2(x, y)), 8), n = g.attributes.position.count, c = new Uint8Array(n * 4), x = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { c.set([255, 255, 255, S.PAINT], i * 4); x.set([255, 255, 0, 0], i * 4); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('aux', new THREE.BufferAttribute(x, 4, true)); return g;
}
const SHAPES = new Map();
/** Where the middle of a palm's trunk is and how thick it is at each height, measured on the model itself. */
function shapeOf(name) {
  if (SHAPES.has(name)) return SHAPES.get(name); if (!has('plants', name)) return null;
  const g = model('plants', name, 2), P = g.attributes.position, K = g.attributes.color; let low = 0; for (let i = 1; i < P.count; i++) if (P.getY(i) < P.getY(low)) low = i;
  const kind = Math.round(K.getW(low) * 255), B = []; for (let i = 0; i < P.count; i++) { if (Math.round(K.getW(i) * 255) !== kind) continue; const y = P.getY(i), k = Math.floor(y / 0.6); if (k < 0) continue; const x = P.getX(i), z = P.getZ(i), b = (B[k] ||= [1e9, -1e9, 1e9, -1e9, 0, 0]); b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); b[2] = Math.min(b[2], z); b[3] = Math.max(b[3], z); b[4] += y; b[5]++; }
  const R = []; for (const b of B) if (b && b[5] > 3) R.push([b[4] / b[5], (b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[1] - b[0] + b[3] - b[2]) / 4]);
  const out = [0, 0, 0.2], T = R.length < 2 ? null : { top: R[R.length - 1][0], at(y) { let i = 1; while (i < R.length - 1 && R[i][0] < y) i++; const a = R[i - 1], b = R[i], t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0] || 1))); for (let k = 0; k < 3; k++) out[k] = a[k + 1] + (b[k + 1] - a[k + 1]) * t; return out; } };
  SHAPES.set(name, T); return T;
}

// ---------------------------------------------------------------- how they look

const HEAD = `
  uniform vec4 uHour, uAir; uniform float uH, uFar;
  // how far the string has swung, in radians: slow, with a little shiver, each string in its own time
  float swing(float seed) { float t = uHour.w; return 0.060 * sin(t * 1.05 + seed * 39.0) + 0.028 * sin(t * 2.3 + seed * 91.0) + 0.05 * sin(t * 0.31 + seed * 7.0); }
  // they come on one after the other when it gets dark
  float lit(float seed) { return smoothstep(0.30, 0.62, uHour.z + (seed - 0.5) * 0.24); }
`;
const BULB_V = `
  attribute vec4 aAt, aHow, aHue; varying vec2 vP; varying vec3 vRel; varying vec4 vHue; varying vec4 vHow; varying vec2 vUp;
  void main() {
    float seed = fract(aHow.z), own = floor(aHow.z) / 255.0, r = aHow.w, big = r / ${GLASS}, hangs = min(1.0, dot(aHow.xy, aHow.xy)), a = swing(seed);
    vec3 at = aAt.xyz + vec3(aHow.x, 0.0, aHow.y) * aAt.w * sin(a) - vec3(0.0, aAt.w * cos(a) + hangs * r * 2.05, 0.0), rel = at - cameraPosition, v = mat3(viewMatrix) * rel;
    float d = max(0.05, -v.z), px = uH * 0.5 * projectionMatrix[1][1] / d, R = r * px, on = lit(seed), share = floor(aHue.w);
    // every second bulb hands its light to the others
    float t2 = smoothstep(${NEAR[0].toFixed(1)}, ${NEAR[1].toFixed(1)}, d / big), t1 = smoothstep(${FAR[0].toFixed(1)}, ${FAR[1].toFixed(1)}, d / big);
    float k = share > 1.5 ? 1.0 - t2 : (1.0 + t2) * (share > 0.5 ? 1.0 - t1 : 1.0 + t1);
    if (own < 0.10) k *= 0.86 + 0.14 * sin(uHour.w * (2.0 + own * 40.0) + seed * 50.0);
    float reach = mix(100.0, uFar, on) * (big < 1.0 ? 0.78 : 1.0); k *= 1.0 - smoothstep(reach * 0.72, reach, d); k *= exp(-uAir.x * uAir.w * d * 0.8) * smoothstep(0.25, 0.7, d);
    // room for the glow round it and for the cap; never less than a soft dot three pixels wide
    float ext = max(r * mix(3.3, big < 1.0 ? 9.0 : 7.0, on), 2.9 / px);
    vP = position.xy * ext / r; vRel = rel; vHue = vec4(aHue.rgb, fract(aHue.w)); vHow = vec4(on, R, k, big); vUp = viewMatrix[1].xy;
    v.xy += position.xy * ext;
    gl_Position = projectionMatrix * vec4(v, 1.0);
    // a little nearer than it is, so the wall behind doesn't cut its glow in half
    float push = min((big < 1.0 ? 0.045 : 0.16) + d * 0.002, d * 0.4); vec4 q = projectionMatrix * vec4(v.xy, v.z + push, 1.0); gl_Position.z = q.z / q.w * gl_Position.w;
    if (k < 0.004 || -v.z < 0.12 || (on < 0.01 && R < 0.12)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
const BULB_F = `
  uniform vec3 uSunW; ${SKY_AT}
  varying vec2 vP; varying vec3 vRel; varying vec4 vHue; varying vec4 vHow; varying vec2 vUp;
  void main() {
    float rr = dot(vP, vP), l = sqrt(rr), on = vHow.x, R = vHow.y, near = smoothstep(0.7, 2.4, R); vec3 hue = vHue.rgb, col = vec3(0.0); float cover = 0.0;
    if (near > 0.0) {
      float edge = clamp((1.0 - l) * R + 0.5, 0.0, 1.0), nz = sqrt(max(0.0, 1.0 - rr)), rim = 1.0 - nz;
      vec3 N = vec3(vP / max(l, 1.0), nz) * mat3(viewMatrix), V = normalize(vRel), F = reflect(V, N), up = skyAt(vec3(0.0, 1.0, 0.0), 6.0) * uAir.z;
      // the cap above the glass, seen shorter from below
      float tall = max(0.25, length(vUp)); vec2 u = vUp / max(length(vUp), 1e-3); float along = dot(vP, u) / tall, side = abs(dot(vP, vec2(-u.y, u.x))), cap = vHow.w < 0.9 ? 0.0 : clamp((0.46 - side) * R + 0.5, 0.0, 1.0) * step(0.72, along) * step(along, 2.15);
      // glass: clear in the middle, denser at the rim, with the sky in it
      float a = (vHue.w > 0.1 ? 0.62 : 0.16) + 0.4 * rim * rim, back = 0.06 + 0.6 * rim * rim * rim; vec3 g = mix(vec3(0.75), hue, vHue.w > 0.1 ? 0.9 : 0.18) * up * a * 0.4 + skyAt(vec3(F.x, abs(F.y), F.z), 3.0) * uAir.z * back + vec3(1.0, 0.95, 0.85) * uHour.x * 2.0 * smoothstep(2.0, 6.0, R) * pow(clamp(dot(F, uSunW), 0.0, 1.0), 220.0);
      a += (1.0 - a) * back; // what it mirrors hides what is behind it: a whole row of them never adds up to a glow
      if (vHow.w < 0.9) { g *= 0.35; a *= 0.35; } // the tiny ones on a trunk are hardly there by day
      // at night the thread inside is nearly white and the glass takes its colour
      vec2 w = vec2(dot(vP, vec2(-u.y, u.x)) * 1.5, dot(vP, u) * 0.8); float thread = exp(-dot(w, w) * 5.0); vec3 glow = hue * (0.34 + 0.34 * nz + 0.95 * exp(-rr * 1.8)) + mix(hue, vec3(1.0, 0.84, 0.58), 0.75) * thread * ${'GLOW'};
      col = mix(g, glow, on * 0.94) * edge; cover = mix(a, 0.92, on) * edge;
      col = mix(col, (vec3(0.016) + up * 0.07) * (0.35 + 1.1 * sqrt(max(0.0, 1.0 - side * side * 4.4))) * (along > 1.75 ? 0.6 : 1.0) + hue * on * 0.10 * exp(-max(0.0, along - 0.8) * 3.0), cap); cover = max(cover, cap);
      // and a little light in the air round it
      float h = max(0.0, 1.0 - l / (vHow.w < 0.9 ? 9.0 : 7.0)); col += (DIRECT == 1 ? mix(hue, vec3(1.0, 0.66, 0.36), 0.3) * h * h * h * h * 0.085 : hue * h * h * 0.11) * on * (1.0 - edge) * (1.0 - cap); // low and medium add it to the finished picture, where a little is a lot
      col *= near * min(1.0, vHow.z); cover *= near * min(1.0, vHow.z);
    }
    // from afar: a round dot of the light it sends, a pixel and a bit wide however small the bulb is
    if (near < 1.0) { float w = max(1.0, 1.25 / max(R, 0.02)); col += hue * on * (1.0 - near) * vHow.z * (DIRECT == 1 ? 1.1 : 3.1) * pow(min(1.0, R * 0.95), 0.85) * exp(-rr / (w * w)); cover += (1.0 - near) * (1.0 - on) * min(1.0, R * R * 0.6) * 0.35 * exp(-rr / (w * w)) * vHow.z; }
    gl_FragColor = vec4(col, min(cover, 1.0));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`.replace('GLOW', '(DIRECT == 1 ? 1.5 : 3.4)');
const CABLE_V = `
  attribute vec4 aFrom, aTo, aHow; varying float vA; varying float vS;
  vec3 on(float u, float s, float c) { float a = aFrom.w, x0 = aTo.w, y = a * (cosh((u * aHow.w - x0) / a) - cosh(x0 / a)), drop = max(0.0, aTo.y * u - y); return aFrom.xyz + aTo.xyz * u + vec3(aHow.x * drop * s, -drop * c, aHow.y * drop * s); }
  void main() {
    float g = swing(aHow.z), s = sin(g), c = cos(g), u = position.x; vec3 at = on(u, s, c) - cameraPosition, way = on(min(1.0, u + 0.02), s, c) - on(max(0.0, u - 0.02), s, c), side = cross(way, at);
    float d = max(0.05, length(at)), px = uH * 0.5 * projectionMatrix[1][1] / d, half_ = 0.0055, w = max(half_, 0.62 / px); side /= max(length(side), 1e-5);
    vA = half_ / w * (1.0 - smoothstep(55.0, 88.0, d)); vS = position.y;
    gl_Position = projectionMatrix * viewMatrix * vec4(at + cameraPosition + side * w * position.y, 1.0);
  }`;
const CABLE_F = `
  ${SKY_AT} varying float vA; varying float vS;
  void main() { gl_FragColor = vec4((vec3(0.018) + skyAt(vec3(0.0, 1.0, 0.0), 6.0) * uAir.z * 0.05) * vA, vA);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
// aHue.w: 0 lies on the ground, 1 stands up along a trunk and turns to the camera
const POOL_V = `
  attribute vec4 aMid, aLong, aHue; varying vec2 vP; varying vec3 vC;
  void main() {
    vec3 rel = aMid.xyz - cameraPosition, side = aHue.w > 0.5 ? cross(aLong.xyz, rel) : vec3(-aLong.z, 0.0, aLong.x); side *= aLong.w / max(length(side), 1e-4);
    vec3 v = mat3(viewMatrix) * (rel + aLong.xyz * position.y + side * position.x); vP = position.xy; float d = max(0.1, -v.z);
    vC = aHue.rgb * aMid.w * lit(0.5) * (1.0 - smoothstep(170.0, 250.0, d)) * exp(-uAir.x * uAir.w * d);
    gl_Position = projectionMatrix * vec4(v, 1.0); float push = min((aHue.w > 0.5 ? 0.42 : 0.07) + d * 0.003, d * 0.4); vec4 q = projectionMatrix * vec4(v.xy, v.z + push, 1.0); gl_Position.z = q.z / q.w * gl_Position.w;
  }`;
const POOL_F = `
  varying vec2 vP; varying vec3 vC;
  void main() { vec2 e = max(vec2(0.0), 1.0 - vP * vP); vec3 c = vC * e.x * e.x * e.y; // times what is there already
    if (DIRECT == 1) c = pow(1.0 + c * 0.65, vec3(0.4545)) - 1.0;
    gl_FragColor = vec4(c, 0.0); }`;
