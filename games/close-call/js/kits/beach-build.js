// How Miami Beach is put on screen. Buildings, boats, people, parked cars and garden plants are models from art/. Drawing them kind by
// kind would take hundreds of calls, so everything on one 160 m stretch is joined: one mesh for far away, one for across the street,
// and only what stands right beside the road is drawn from its finest model. Ground, kerbs and low walls are made here as well.
import * as THREE from 'three';
import { model, want } from '../assets.js';
import { Faces, S, surfaceMaterial } from '../surface.js';

/** Colours of light on a wall, by number: warm, pink, cyan, violet, mint, amber, white, red. The same list as WASH in art/city_beach_kit.py. */
export const GLOW = { warm: 0, pink: 1, cyan: 2, violet: 3, mint: 4, amber: 5, white: 6, red: 7 };
const WASH = [[1, 0.62, 0.30], [1, 0.10, 0.42], [0.08, 0.70, 1], [0.42, 0.18, 1], [0.10, 1, 0.55], [1, 0.34, 0.05], [0.95, 0.90, 0.85], [1, 0.06, 0.05]];
/** What goes in the seed of a vertex that is lit by a tube or a lamp at night: k 0..1. */
export const lit = (hue, k) => (k > 0 ? (hue * 32 + Math.max(0.4, Math.min(1, k) * 30) + 0.01) / 255 : 0);

/** The city's material, plus the light that neon throws on the walls around it (worked out in Blender, kept in each vertex's seed). */
export function beachSkin(ctx, side = THREE.FrontSide) {
  const m = surfaceMaterial(ctx.look, { side }), first = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    first(sh, r); // where rays are traced, most of this light comes by itself
    sh.vertexShader = sh.vertexShader.replace('vAux.w = fract(', 'if (abs(vPaint.a - 8.0) < 0.5) vAux.w = fract(');
    // taken apart at the corners: between a cyan corner and a dark one the packed number would run through pink, a bright hairline along the wall
    sh.vertexShader = `centroid varying vec4 vNeon;\n` + sh.vertexShader.replace('vAux = aux;', `vAux = aux; { const vec3 WASH[8] = vec3[](${WASH.map((c) => `vec3(${c.map((v) => v.toFixed(3)).join(',')})`).join(',')});
        float w = aux.w * 255.0 + 0.004, h = floor(w / 32.0), k = clamp((w - h * 32.0) / 30.0, 0.0, 1.0); vNeon = vec4(WASH[int(min(h, 7.0))] * k, k); }`);
    sh.fragmentShader = `centroid varying vec4 vNeon;\n` + sh.fragmentShader.replace('totalEmissiveRadiance += glowOwn;', `
      if (kind < ${S.ROOM} || kind == ${S.FABRIC} || kind == ${S.TILES} || kind == ${S.LEAF} || kind == ${S.BARK} || kind >= ${S.RUBBER} && kind != ${S.POOL}) {
        glowOwn += (diffuseColor.rgb + 0.012) * vNeon.rgb * vNeon.a * eve * ${ctx.graphics.rays ? '1.1' : ctx.hi ? '1.9' : '1.1'};
      }
      ${ctx.hi ? `if (kind == ${S.ROOM} && vAux.y > 0.5) { // from afar a wall of windows is one face: floors, walls between the rooms, and rooms that are dark
        vec2 f = fract(vRun), cell = floor(vRun); float b = hs(cell * 1.7 + 7.0 + vAux.w * 13.0), pane = step(0.09, min(f.x, 1.0 - f.x)) * step(0.24, f.y);
        glowOwn *= mix(pane, 0.6, clamp((fwidth(vRun.x) + fwidth(vRun.y)) * 1.2 - 0.25, 0.0, 1.0)) * mix(1.0, smoothstep(0.30, 1.0, b), eve); }` : `if (kind == ${S.ROOM}) { // the plain window: a frame, and rooms that are not all lit alike
        vec2 f = fract(vRun), cell = floor(vRun); float b = hs(cell * 1.7 + 7.0 + vAux.w * 13.0), blur = clamp(fwidth(vRun.x) * 3.0, 0.0, 1.0), pane = mix(step(0.07, min(f.x, 1.0 - f.x)) * step(0.10, f.y), 0.8, blur);
        glowOwn = mix(vec3(0.05, 0.07, 0.09), mix(vec3(1.0, 0.60, 0.28), vec3(0.72, 0.80, 0.92), step(0.82, b)) * (0.16 + 0.5 * b * b) * step(0.6, hs(cell + vAux.w * 91.0)), eve) * pane; }`}
      totalEmissiveRadiance += glowOwn;`);
  };
  m.customProgramCacheKey = () => 'close-call-beach' + ctx.hi + !!ctx.graphics.rays;
  return ctx.mat(m);
}

const LIN = new Float32Array(256).map((_, i) => (i / 255) ** 2.2);
const tone = (v) => Math.round(255 * Math.min(1, v) ** (1 / 2.2));
const C = new THREE.Color();

const FILES = ['beach', 'plants', 'street'], ROOM_FOR = 40; // finest models of one kind drawn at once
const D = new THREE.Vector3(), O = new THREE.Object3D();

/** A version below the simplest: a box with bands of windows. It costs a tenth, and from a kilometre away it is the same tower. */
export const PLAIN = 9;
const boxes = new Map();
const plainly = (name, [w, d, h]) => {
  let g = boxes.get(name); if (g) return g;
  const l = new Lay({ base: { x: 0, z: 0 } }); l.house({ x: 0, y: 0, z: 0, h: 0 }, 0, -2, w, d, Math.round(h / 3.4), 0xffffff, h > 40 ? 4 : 2);
  g = l.geometry(); const n = g.attributes.normal.array, N = new Int16Array(l.size * 4); for (let i = 0; i < l.size; i++) for (let k = 0; k < 3; k++) N[i * 4 + k] = n[i * 3 + k] * 32767;
  g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); boxes.set(name, g); return g;
};

/** Joins models into one mesh, a few at a time so that no frame has to wait for it. */
class Weld {
  /** level(item): which version goes in (below 0: none). keep(item): remember where its triangles are, so it can be left out later. */
  constructor(items, base, sizes, level, keep = null) {
    this.q = items; this.base = base; this.keep = keep; this.j = this.v = this.i = 0; let nv = 0, ni = 0;
    this.g = items.map((q) => { const l = level(q), g = l < 0 ? null : l === PLAIN ? plainly(q.name, sizes[q.name]) : model(q.file, q.name, l); if (g) { nv += g.attributes.position.count; ni += g.index.count; } return g; }); this.empty = !ni;
    this.pos = new Float32Array(nv * 3); this.nor = new Int16Array(nv * 4); this.uv = new Float32Array(nv * 2); this.col = new Uint8Array(nv * 4); this.aux = new Uint8Array(nv * 4); this.idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  }
  /** Work for so many milliseconds. True when everything is in. */
  run(ms) {
    const { q: Q, g: G, base, pos, nor, uv, col, aux, idx, keep } = this, stop = performance.now() + ms;
    while (this.j < Q.length) {
      const q = Q[this.j], g = G[this.j++]; if (!g) continue;
      const P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array, n = g.attributes.position.count, c = Math.cos(q.ry), s = Math.sin(q.ry), X = q.x - base.x, Z = q.z - base.z, kx = q.kx * q.k, k = q.k, v = this.v;
      for (let a = 0, p = v * 3, m = v * 4, o = 0; a < n * 3; a += 3, p += 3, m += 4, o += 4) {
        const x = P[a] * kx, z = P[a + 2] * k, u = N[o], w = N[o + 2];
        pos[p] = X + x * c + z * s; pos[p + 1] = q.y + P[a + 1] * k; pos[p + 2] = Z - x * s + z * c; nor[m] = u * c + w * s; nor[m + 1] = N[o + 1]; nor[m + 2] = w * c - u * s;
      }
      uv.set(g.attributes.uv.array, v * 2); col.set(g.attributes.color.array, v * 4); aux.set(g.attributes.aux.array, v * 4);
      if (q.tint !== 0xffffff) { C.set(q.tint); for (let e = v * 4, end = (v + n) * 4; e < end; e += 4) { const t = aux[e + 1] / 255; if (!t) continue; col[e] = tone(LIN[col[e]] * (1 - t + t * C.r)); col[e + 1] = tone(LIN[col[e + 1]] * (1 - t + t * C.g)); col[e + 2] = tone(LIN[col[e + 2]] * (1 - t + t * C.b)); } }
      if (keep?.(q)) { q.at = this.i; q.n = I.length; }
      for (let e = 0, i = this.i; e < I.length; e++) idx[i + e] = I[e] + v;
      this.v += n; this.i += I.length;
      if (performance.now() > stop) break;
    }
    return this.j >= Q.length;
  }
  geometry() {
    const g = new THREE.BufferGeometry(), A = (n, a, k, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, k, norm));
    A('position', this.pos, 3, false); A('normal', this.nor, 4, true); A('uv', this.uv, 2, false); A('color', this.col, 4, true); A('aux', this.aux, 4, true); g.setIndex(new THREE.BufferAttribute(this.idx, 1)); g.computeBoundingSphere(); return g;
  }
}

const BIG = (q) => !q.small, SMALL = (q) => q.small, coarse = (q) => (q.small ? -1 : q.far === PLAIN ? PLAIN : 0), middle = (q) => (q.small ? q.far : q.lv), fine = (q) => (q.small ? q.lv : -1), plain = (q) => (q.small ? 0 : -1);

/**
 * Everything of the beach that stands still. Big things (buildings, boats) and small ones (people, cars, tables, plants) go by their own
 * distances. For every stretch there are up to three pairs of meshes, one-sided and two-sided surfaces:
 *   far   big things at their simplest
 *   mid   big things as seen from across the street, with the small ones at their simplest behind them in the index
 *   close small things as seen from across the street
 * Only the far meshes belong to the chunk, for ray tracing and the grass to read: they are light and never change.
 * On the plainest setting nothing is finer than that but the front row beside you, and small things only stand on the stretch you are on.
 */
export class Town {
  constructor(ctx, sizes) {
    this.x = ctx; this.sizes = sizes; this.live = new Map(); this.there = new Set(); this.kinds = new Map(); this.last = new THREE.Vector3(1e9, 0, 0); this.was = new THREE.Vector3(); this.skins = [beachSkin(ctx), beachSkin(ctx, THREE.DoubleSide)];
    const k = ctx.graphics.sceneryScale; this.scale = k; this.view = []; this.fine = ctx.hi; this.mid = ctx.hi ? 110 * k : 36; this.near = ctx.hi ? 30 * k : 6;
    Promise.all(FILES.map(want)).then(([ok]) => { if (!ok || ctx.disposed) return; this.ready = true; this.last.x = 1e9; for (const b of this.live.values()) { const m = b.far[0]; if (m) { m.geometry.dispose(); m.geometry = this.weld(b, 0, coarse) || new THREE.BufferGeometry(); } this.lay(b, 1); } });
  }
  begin(c) { this.now = { c, q: [[], []], far: [null, null], mid: null, close: null, x: 0, z: 0, r: 0 }; }
  /**
   * Stand a model at a place in the world. ry: which way its front (+z) looks, kx: stretch along the front, near: metres up to which its
   * finest version is drawn, lv: version used across the street, far: version used further away (-1: none).
   */
  add(name, x, y, z, ry, { file = 'beach', small = file !== 'beach', kx = 1, k = 1, tint = 0xffffff, near = 62, lv = 1, far = 0 } = {}) { if (this.x.crowd?.takes(this.now.c.slot, file + '/' + name, x, y, z, ry, tint, k, kx)) return; this.now.q[file === 'plants' ? 1 : 0].push({ file, name, small, x, y, z, ry, kx, k, tint, near: near * this.scale, lv, far, on: false, at: 0, n: 0, r: 0, cx: 0, cz: 0 }); }
  /** Everything of a chunk has been added: make its far mesh. */
  finish(c) {
    const b = this.now, big = [...b.q[0], ...b.q[1]].filter(BIG); for (const L of b.q) L.sort((p, q) => p.small - q.small);
    for (const q of big) { b.x += q.x / big.length; b.z += q.z / big.length; } for (const q of big) b.r = Math.max(b.r, Math.hypot(q.x - b.x, q.z - b.z) + 10);
    const old = this.live.get(c.slot); if (old) this.drop(old);
    this.live.set(c.slot, b); this.last.x = 1e9; this.lay(b, 0); if (this.ready) this.lay(b, 1);
  }
  weld(b, i, level) { const w = new Weld(b.q[i], b.c.base, this.sizes, level); if (w.empty) return null; w.run(1e9); return w.geometry(); }
  lay(b, i) { const g = this.ready ? this.weld(b, i, coarse) : this.boxes(b); if (g) this.mesh(b, (b.far[i] = new THREE.Mesh(g, this.skins[i]))); else if (!i) this.mesh(b, (b.far[0] = new THREE.Mesh(new THREE.BufferGeometry(), this.skins[0]))); }
  /** Add a far mesh to a stretch, also when it is on screen already. */
  mesh(b, m) { const home = b.far[0]; if (home && home !== m && home.parent) { m.position.copy(home.position); home.parent.add(m); } b.c.meshes.push(m); }
  drop(b) { for (const L of b.q) for (const q of L) if (q.on) this.close(q, false); for (const L of [b.mid, b.close]) for (const p of L || []) if (p) { p.m.removeFromParent(); p.m.geometry.dispose(); } b.mid = b.close = b.midW = b.closeW = null; }
  /** Make a pair of meshes for a stretch, a little every frame. True when it is there. */
  grow(b, what, level, keep, ms) {
    if (b[what]) return true;
    const key = what + 'W', W = (b[key] ||= b.q.map((L) => new Weld(L, b.c.base, this.sizes, level, keep))); if (!W.every((w) => w.empty || w.run(ms))) return false;
    b[what] = W.map((w, i) => { if (w.empty) return null; const m = new THREE.Mesh(w.geometry(), this.skins[i]); m.userData.noRays = true; m.position.copy(b.far[0].position); b.far[0].parent.add(m); return { m, idx: this.fine ? w.idx.slice() : null, big: b.q[i].reduce((n, q) => (q.small ? n : Math.max(n, q.at + q.n)), 0), all: w.idx.length }; });
    b[key] = null; return true;
  }

  /** Until the models are here: plain boxes of the right size. */
  boxes(b) {
    const f = new Faces();
    for (const q of b.q[0]) { const size = this.sizes[q.name]; if (!size) continue; const [w, d, h] = size, c = Math.cos(q.ry), s = Math.sin(q.ry), X = q.x - b.c.base.x, Z = q.z - b.c.base.z, P = (x, y, z) => [X + x * c + z * s, q.y + y, Z - x * s + z * c]; for (const [x0, z0, x1, z1] of [[-w / 2, 0, w / 2, 0], [w / 2, 0, w / 2, -d], [w / 2, -d, -w / 2, -d], [-w / 2, -d, -w / 2, 0]]) f.quad(P(x0, 0, z0), P(x1, 0, z1), P(x1, h, z1), P(x0, h, z0), q.tint, S.PLASTER); f.quad(P(-w / 2, h, 0), P(w / 2, h, 0), P(w / 2, h, -d), P(-w / 2, h, -d), 0xb9b2a8, S.CONCRETE); }
    return f.geometry();
  }

  /** list[i]: the tall buildings of stretch i of the road. They stay on the horizon, except where the stretch itself is there. */
  skyline(list, n = this.fine ? 6 : 16) {
    for (let a = 0; a < list.length; a += n) {
      const part = list.slice(a, a + n), q = part.flat(); if (!q.length) continue;
      const base = { x: q.reduce((v, e) => v + e.x, 0) / q.length, z: q.reduce((v, e) => v + e.z, 0) / q.length }; this.view.push({ a, part, base, w: new Weld(q, base, this.sizes, (e) => (!this.fine || e.name.startsWith('block') ? PLAIN : 0), () => true), m: null, on: part.map(() => true) });
    }
    this.last.x = 1e9;
  }
  horizon(x, z) {
    const { there } = this; there.clear(); for (const b of this.live.values()) there.add(b.c.i);
    for (const v of this.view) {
      if (!v.m) {
        if (!v.w.run(2)) { this.more = true; return; }
        v.m = new THREE.Mesh(v.w.geometry(), this.skins[0]); v.idx = v.w.idx.slice(); v.w = null; v.m.position.set(v.base.x, 0, v.base.z); v.m.userData.noShadow = v.m.userData.noRays = true; this.x.group.add(v.m); this.more = true;
      }
      v.m.visible = Math.hypot(v.base.x - x, v.base.z - z) < 4600; const I = v.m.geometry.index;
      v.part.forEach((L, k) => {
        const on = !there.has(v.a + k); if (on === v.on[k] || !L.length) return;
        v.on[k] = on; const at = L[0].at, e = L[L.length - 1], to = e.at + e.n; if (on) I.array.set(v.idx.subarray(at, to), at); else I.array.fill(0, at, to); I.addUpdateRange(at, to - at); I.needsUpdate = true;
      });
    }
  }

  /** Choose what is drawn how finely from here. */
  tick(cam) {
    if (!this.ready) return;
    const { x, z } = cam.position; cam.getWorldDirection(D);
    if (this.last.distanceToSquared(cam.position) < 9 && this.was.dot(D) > 0.98 && !this.more) return;
    this.last.copy(cam.position); this.was.copy(D); this.more = false; let time = 2.5;
    const show = (L, on) => { if (L) for (const p of L) if (p) p.m.visible = on; };
    for (const [slot, b] of this.live) {
      if (!b.far[0].parent) { this.drop(b); this.live.delete(slot); continue; }
      const p = b.c.middle, d = Math.hypot(b.x - x, b.z - z) - b.r, e = Math.hypot(p.x - x, p.z - z) - 80, near = this.fine ? Math.min(d, e) : e; // to its buildings, to its road
      const t = performance.now(), here = near < 20;
      if (near < this.mid + 40 && !b.mid) { if (time > 0) { if (!this.grow(b, 'mid', middle, BIG, here ? 14 : time)) this.more = true; } else this.more = true; }
      if (e < this.near + 60 && !b.close) { if (time > 0) { if (!this.grow(b, 'close', this.fine ? fine : plain, SMALL, e < 20 ? 14 : time)) this.more = true; } else this.more = true; }
      time -= performance.now() - t;
      const mid = !!b.mid && near < this.mid + (b.midOn ? 20 : 0), close = mid && !!b.close && e < this.near + (b.closeOn ? 12 : 0); b.midOn = mid; b.closeOn = close;
      for (const m of b.far) if (m) m.visible = !mid; show(b.mid, mid); show(b.close, close); if (b.mid) for (const p of b.mid) if (p) p.m.geometry.setDrawRange(0, close ? p.big : p.all);
      if (!this.fine || !b.mid) continue;
      for (let i = 0; i < 2; i++) for (const q of b.q[i]) {
        if (!q.near) continue;
        if (!q.r) { const g = model(q.file, q.name, 2); if (!g) { q.near = 0; continue; } const o = g.boundingSphere, c = Math.cos(q.ry), s = Math.sin(q.ry); q.cx = q.x + (o.center.x * c + o.center.z * s) * q.k; q.cz = q.z + (o.center.z * c - o.center.x * s) * q.k; q.r = Math.min(o.radius * q.k, 34) * 0.8; }
        const dx = q.cx - x, dz = q.cz - z, far = Math.sqrt(dx * dx + dz * dz) - q.r, near = (q.small ? close : mid) && far < (dx * D.x + dz * D.z > -q.r ? q.near : q.near * 0.35) + (q.on ? 4 : 0);
        if (near === q.on || !this.close(q, near) || !q.n) continue;
        const h = (q.small ? b.close : b.mid)[i], I = h.m.geometry.index; if (near) I.array.fill(0, q.at, q.at + q.n); else I.array.set(h.idx.subarray(q.at, q.at + q.n), q.at); I.addUpdateRange(q.at, q.n); I.needsUpdate = true; // the finest copy stands there now, or does no longer
      }
    }
    this.horizon(x, z);
    for (const k of this.kinds.values()) if (k.dirty) {
      k.dirty = false; k.m.count = k.on.length; k.m.visible = k.on.length > 0;
      k.on.forEach((q, j) => { O.position.set(q.x, q.y, q.z); O.rotation.set(0, q.ry, 0); O.scale.set(q.kx * q.k, q.k, q.k); O.updateMatrix(); k.m.setMatrixAt(j, O.matrix); k.m.setColorAt(j, C.set(q.tint)); }); k.m.instanceMatrix.needsUpdate = k.m.instanceColor.needsUpdate = true; if (k.on.length) k.m.computeBoundingSphere();
    }
  }
  close(q, on) {
    const key = q.file + q.name; let k = this.kinds.get(key);
    if (!k) { const g = model(q.file, q.name, 2), m = new THREE.InstancedMesh(g, this.skins[g.userData.both ? 1 : 0], ROOM_FOR); m.setColorAt(0, C.set(0xffffff)); m.visible = false; this.x.group.add(m); this.kinds.set(key, (k = { m, on: [], dirty: false })); }
    if (on) { if (k.on.length >= ROOM_FOR) return false; k.on.push(q); } else k.on.splice(k.on.indexOf(q), 1);
    q.on = on; k.dirty = true; return true;
  }
  dispose() { for (const v of this.view) if (v.m) { v.m.removeFromParent(); v.m.geometry.dispose(); } for (const k of this.kinds.values()) { k.m.removeFromParent(); k.m.dispose(); } }
}

/** Ground and low walls of a chunk, laid beside its road. Everything goes into one mesh. */
export class Lay extends Faces {
  constructor(chunk) { super(); this.chunk = chunk; }
  /** A strip between two distances from the kerb (numbers or functions of s). glow: [hue, at a, at b]. level: fixed height. slope: metres the b side is lifted. */
  strip(side, a, b, color, kind, { s0 = this.chunk.s0, s1 = this.chunk.s1, lift = 0.09, step = 8, glow = null, level = null, slope = 0, ao = 1 } = {}) {
    const c = this.chunk, { base } = c, A = typeof a === 'function' ? a : () => a, B = typeof b === 'function' ? b : () => b, n = Math.max(1, Math.round((s1 - s0) / step)), g0 = glow ? lit(glow[0], glow[1]) : 0, g1 = glow ? lit(glow[0], glow[2]) : 0; let p = -1;
    for (let i = 0; i <= n; i++) {
      const s = s0 + ((s1 - s0) * i) / n, oa = A(s), ob = B(s), u = c.spot(s, side, oa), v = c.spot(s, side, ob), k = this.size;
      this.v(u.x - base.x, (level ?? u.y) + lift, u.z - base.z, 0, 1, 0, color, kind, s, oa, ao, 0, 0, g0); this.v(v.x - base.x, (level ?? v.y) + lift + slope, v.z - base.z, 0, 1, 0, color, kind, s, ob, ao, 0, 0, g1);
      if (p >= 0) { if (side < 0) this.i.push(p, k, k + 1, p, k + 1, p + 1); else this.i.push(p, k + 1, k, p, p + 1, k + 1); }
      p = k;
    }
  }
  /** A wall, kerb or rail that follows the road at out(s): h high, t thick. */
  curb(side, out, h, t, color, kind, { s0 = this.chunk.s0, s1 = this.chunk.s1, step = 8, y = 0, glow = null, level = null, ends = false } = {}) {
    const c = this.chunk, { base } = c, f = typeof out === 'function' ? out : () => out, n = Math.max(1, Math.round((s1 - s0) / step)), g = glow ? lit(glow[0], glow[1]) : 0, h2 = glow ? lit(glow[0], glow[2] ?? glow[1] * 0.5) : 0; let p = null;
    const put = (P, N, u) => { const k = this.size; for (let j = 0; j < 4; j++) this.v(P[j][0], P[j][1], P[j][2], N[0], N[1], N[2], color, kind, u[j][0], u[j][1], 1, 0, 0, j > 1 ? h2 : g); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    for (let i = 0; i <= n; i++) {
      const s = s0 + ((s1 - s0) * i) / n, a = c.spot(s, side, f(s) - t / 2), b = c.spot(s, side, f(s) + t / 2), ya = (level ?? a.y) + y, q = { a: [a.x - base.x, a.z - base.z], b: [b.x - base.x, b.z - base.z], y: ya, s };
      const L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) || 1, ox = (q.b[0] - q.a[0]) / L, oz = (q.b[1] - q.a[1]) / L; q.o = [ox, oz];
      const V = (e, up) => [e[0], q.y + (up ? h : 0), e[1]], W = (e, up) => [e[0], p.y + (up ? h : 0), e[1]];
      if (p) {
        const [i0, i1, F, G] = side > 0 ? [q, p, V, W] : [p, q, W, V], o = [-ox, 0, -oz], s2 = Math.abs(q.s - p.s);
        put([F(i0.a, 0), G(i1.a, 0), G(i1.a, 1), F(i0.a, 1)], o, [[0, 0], [s2, 0], [s2, h], [0, h]]); put([G(i1.b, 0), F(i0.b, 0), F(i0.b, 1), G(i1.b, 1)], [ox, 0, oz], [[0, 0], [s2, 0], [s2, h], [0, h]]); put([F(i0.a, 1), G(i1.a, 1), G(i1.b, 1), F(i0.b, 1)], [0, 1, 0], [[0, 0], [s2, 0], [s2, t], [0, t]]);
      }
      if (ends && (i === 0 || i === n)) { const e = (i === 0) === (side > 0) ? [V(q.b, 0), V(q.a, 0), V(q.a, 1), V(q.b, 1)] : [V(q.a, 0), V(q.b, 0), V(q.b, 1), V(q.a, 1)], N = [(e[1][2] - e[0][2]) * -1, 0, e[1][0] - e[0][0]]; const l = Math.hypot(N[0], N[2]) || 1; put(e, [N[0] / l, 0, N[2] / l], [[0, 0], [t, 0], [t, h], [0, h]]); }
      p = q;
    }
  }
  /** A flat piece in the frame of `at` ({ x, y, z, h }): corners [x, z] anticlockwise from above, y above the ground. */
  flat(at, pts, y, color, kind, { glow = 0, uv = 1 } = {}) {
    const { base } = this.chunk, c = Math.cos(at.h), s = Math.sin(at.h), k = this.size; for (const [x, z] of pts) this.v(at.x - base.x + x * c + z * s, at.y + y, at.z - base.z - x * s + z * c, 0, 1, 0, color, kind, x * uv, z * uv, 1, 0, 0, glow);
    for (let i = 1; i + 1 < pts.length; i++) this.i.push(k, k + i, k + i + 1);
  }
  /** A plain house of w x d with bands of windows, for where only its outline and its lights count: front wall at z, body behind it. band: storeys in one row. */
  house(at, x, z, w, d, floors, color, band = 1) {
    const { base } = this.chunk, c = Math.cos(at.h), s = Math.sin(at.h), P = (a, b, e) => [at.x - base.x + a * c + e * s, at.y + b, at.z - base.z - a * s + e * c], a = x - w / 2, b = x + w / 2, e = z - d, h = floors * 3.4 + 0.9, id = Math.abs(at.x * 7 + at.z * 3 + x) % 97 | 0, wall = { tint: 1 };
    for (const [x0, z0, x1, z1, l] of [[a, z, b, z, w], [b, z, b, e, d], [b, e, a, e, w], [a, e, a, z, d]]) {
      const n = Math.max(2, Math.round(l / 3.4)); let y = 0;
      for (let f = 0; f < floors; f += band) { const k = Math.min(band, floors - f), lo = f * 3.4 + 1, hi = lo + k * 3.4 - 1.7; this.quad(P(x0, y, z0), P(x1, y, z1), P(x1, lo, z1), P(x0, lo, z0), color, S.PLASTER, wall); this.quad(P(x0, lo, z0), P(x1, lo, z1), P(x1, hi, z1), P(x0, hi, z0), 0xffffff, S.ROOM, { uv: [id, f, id + n, f + k], ao: 0.3, tint: 1 }); y = hi; }
      this.quad(P(x0, y, z0), P(x1, y, z1), P(x1, h, z1), P(x0, h, z0), color, S.PLASTER, wall);
    }
    this.quad(P(a, h, z), P(b, h, z), P(b, h, e), P(a, h, e), 0xbdb6aa, S.CONCRETE);
  }
  /** An upright box in the frame of `at`: centre x, z on the ground, w wide, h high, d deep. */
  box(at, x, y, z, w, h, d, color, kind, { glow = 0, top = color, topKind = kind } = {}) {
    const { base } = this.chunk, c = Math.cos(at.h), s = Math.sin(at.h), P = (a, b, e) => [at.x - base.x + a * c + e * s, at.y + b, at.z - base.z - a * s + e * c], a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, o = { seed: glow };
    this.quad(P(a, y, f), P(b, y, f), P(b, y + h, f), P(a, y + h, f), color, kind, o); this.quad(P(b, y, e), P(a, y, e), P(a, y + h, e), P(b, y + h, e), color, kind, o); this.quad(P(b, y, f), P(b, y, e), P(b, y + h, e), P(b, y + h, f), color, kind, o); this.quad(P(a, y, e), P(a, y, f), P(a, y + h, f), P(a, y + h, e), color, kind, o); this.quad(P(a, y + h, f), P(b, y + h, f), P(b, y + h, e), P(a, y + h, e), top, topKind, o);
  }
}
