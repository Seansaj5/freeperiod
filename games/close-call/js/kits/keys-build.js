// How the Keys kit draws its models: one material that knows the light of their own lamps and how boats move, and instanced stock.
// The models come from art/city_keys*.py, city_plants.py and city_street.py through assets.js.
import * as THREE from 'three';
import { has, model, want } from '../assets.js';
import { Faces, S, surfaceMaterial } from '../surface.js';
import { SETS } from '../fairy.js';

// Colours of the lamplight that is baked into the models (city_keys_kit.py, WASH), in the order of their numbers there.
const WASH = [[1, 0.62, 0.3], [1, 0.1, 0.42], [0.08, 0.7, 1], [0.42, 0.18, 1], [0.1, 1, 0.55], [1, 0.34, 0.05], [0.95, 0.9, 0.85], [1, 0.06, 0.05]];
const DULL = [S.PLASTER, S.PAINT, S.CONCRETE, S.STONE, S.BRICK, S.WOOD, S.METAL, S.FABRIC, S.TILES, S.DECK, S.LEAF, S.BARK, S.SKIN, S.SAND];

/**
 * Movement in the vertex shader. iMo: half axes of the ellipse a thing follows, radians a second, where it starts.
 * iV: a number of its own, what it does (0 floats, 1 leaps like a dolphin, 2 flaps, 3 blinks), how much it bobs.
 */
const MOVE = `
  float kA = iMo.w + uHour.w * iMo.z, kH = 0.0; vec2 kO = vec2(0.0);
  if (abs(iMo.z) > 1e-4) { kO = vec2(iMo.x * cos(kA), iMo.y * sin(kA)); vec2 q = vec2(-iMo.x * sin(kA), iMo.y * cos(kA)) * sign(iMo.z); kH = atan(q.x, q.y); }
  if (iV.y > 0.5 && iV.y < 1.5) { float q = uHour.w * 1.9 + iV.x * 40.0; mat3 r = spin(0.0, -cos(q) * 0.75, 0.0); kP = r * kP + vec3(0.0, sin(q) * 2.1 - 0.75, 0.0); objectNormal = r * objectNormal; }
  else if (iV.y > 1.5 && iV.y < 2.5) { float q = max(0.0, sin(uHour.w * 0.45 + iV.x * 30.0)); kP.y += (sin(uHour.w * 6.5 + iV.x * 50.0) * 0.5 * q + 0.10) * max(0.0, abs(kP.x) - 0.12); }
  float kB = uHour.w * 1.15 + iV.x * 40.0;
  mat3 kR = spin(kH, sin(kB) * 0.035 * iV.z, sin(kB * 0.77 + 1.0) * 0.05 * iV.z);
  kP = kR * kP + vec3(kO.x, sin(kB * 0.9) * 0.11 * iV.z, kO.y); objectNormal = kR * objectNormal;`;
const SPIN = `attribute vec4 iMo; attribute vec3 iV;
  mat3 spin(float a, float p, float r) { float c = cos(a), s = sin(a), d = cos(p), e = sin(p), f = cos(r), g = sin(r); return mat3(c, 0., -s, 0., 1., 0., s, 0., c) * mat3(1., 0., 0., 0., d, e, 0., -e, d) * mat3(f, g, 0., -g, f, 0., 0., 0., 1.); }\n`;

/** surfaceMaterial, plus the baked lamplight and, with `moves`, the movement above. */
export function keysMaterial(ctx, { side = THREE.FrontSide, moves = false } = {}) {
  const mat = ctx.mat(surfaceMaterial(ctx.look, { side })), base = mat.onBeforeCompile, key = mat.customProgramCacheKey, rays = !!ctx.graphics.rays;
  mat.defines = { ...mat.defines, ...(moves ? { MOVES: 1 } : {}) };
  mat.onBeforeCompile = (sh, r) => {
    base(sh, r);
    const put = (part, from, to) => { if (!sh[part].includes(from)) throw Error('keys-build: surface.js changed near ' + from); sh[part] = sh[part].replace(from, to); };
    put('vertexShader', 'vAux = aux;', 'vAux = aux; { float b = floor(aux.w * 255.0 + 0.5); vHue = floor(b / 32.0); vWash = (b - vHue * 32.0) / 31.0; }' + (moves ? ' vBlink = iV.y > 2.5 ? step(0.62, fract(uHour.w * 0.34 + iV.x * 7.0)) : 1.0;' : ''));
    sh.vertexShader = `flat varying float vHue; varying float vWash;\n${moves ? 'flat varying float vBlink;\n' + SPIN : ''}` + sh.vertexShader;
    if (moves) {
      put('vertexShader', '#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n vec3 kP = position; ${MOVE}`);
      put('vertexShader', '#include <begin_vertex>', 'vec3 transformed = kP;');
    }
    put('fragmentShader', 'totalEmissiveRadiance += glowOwn;', `
      if (${DULL.map((k) => 'kind == ' + k).join(' || ')}) glowOwn += diffuseColor.rgb * KW[int(vHue + 0.5)] * vWash * vWash * eve * ${rays ? '0.62' : '1.0'};
      ${moves ? `if (kind == ${S.LAMP}) glowOwn *= vBlink;` : ''}
      totalEmissiveRadiance += glowOwn;`);
    sh.fragmentShader = `flat varying float vHue; varying float vWash; ${moves ? 'flat varying float vBlink;' : ''} const vec3 KW[8] = vec3[](${WASH.map((c) => `vec3(${c.map((v) => v.toFixed(3)).join(',')})`).join(',')});\n` + sh.fragmentShader;
  };
  mat.customProgramCacheKey = () => key() + 'keys' + moves + rays;
  return mat;
}

/** Still water in a harbour or a pond: a swimming pool without its underwater lamps. */
export function stillWater(ctx) {
  const o = keysMaterial(ctx), base = o.onBeforeCompile, key = o.customProgramCacheKey();
  o.onBeforeCompile = (sh, r) => { base.call(o, sh, r); sh.fragmentShader = sh.fragmentShader.replace('glowOwn = vPaint.rgb * eve * (0.9', 'glowOwn = vPaint.rgb * eve * 0.05 * (0.9'); };
  o.customProgramCacheKey = () => key + ' still'; return o;
}
/** Foam behind a boat under way: a fan on the water that follows the same course. */
export function wakeMaterial(ctx) {
  const mat = ctx.mat(new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false }));
  mat.defines = { MOVES: 1 };
  mat.customProgramCacheKey = () => 'keys-wake';
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = `uniform vec4 uHour; varying vec2 vK; varying vec2 vS; ${SPIN}` + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n vec3 kP = position; ${MOVE.replace('sin(kB) * 0.035 * iV.z, sin(kB * 0.77 + 1.0) * 0.05 * iV.z', '0.0, 0.0').replace('sin(kB * 0.9) * 0.11 * iV.z', '0.0')} vK = uv; vS = position.xz * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz));`)
      .replace('#include <begin_vertex>', 'vec3 transformed = kP;');
    sh.fragmentShader = `uniform vec4 uHour; varying vec2 vK; varying vec2 vS;
      float kh(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 91.7); }
      float kn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(kh(i), kh(i + vec2(1., 0.)), f.x), mix(kh(i + vec2(0., 1.)), kh(i + 1.), f.x), f.y); }
      ` + sh.fragmentShader.replace('#include <color_fragment>', `
      float edge = abs(vK.x), arm = smoothstep(0.55, 0.85, edge) * smoothstep(1.0, 0.92, edge), mid = smoothstep(0.42, 0.1, edge) * 0.9, f = kn(vS * 1.6 + vec2(0.0, uHour.w * 1.2)) * 0.6 + kn(vS * 4.5 - uHour.w) * 0.4;
      float a = max(arm, mid) * smoothstep(0.25, 0.75, f + (1.0 - vK.y) * 0.45) * pow(max(1.0 - vK.y, 0.0), 1.3); if (a < 0.02) discard; /* max: at the edge of a triangle MSAA reads a little past the end */ diffuseColor = vec4(vec3(0.82, 0.90, 0.92), a * 0.85);`);
  };
  return mat;
}
/** One metre wide at the stern, one long; uv.x -1..1 across, uv.y 0..1 along. */
export function wake() {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= 6; j++) for (let i = 0; i <= 4; i++) { const v = j / 6, u = i / 2 - 1; pos.push(u * (0.22 + 0.78 * v), 0.07, -v); uv.push(u, v); }
  for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) { const a = j * 5 + i; idx.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

const box = (w, h, d, kind = S.PLASTER) => { const f = new Faces(), x = w / 2, z = d / 2, c = 0xffffff, o = { tint: 1 };
  for (const [a, b] of [[[-x, z], [x, z]], [[x, z], [x, -z]], [[x, -z], [-x, -z]], [[-x, -z], [-x, z]]]) f.quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], h, b[1]], [a[0], h, a[1]], c, kind, o);
  f.quad([-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z], c, kind, o); return f.geometry(); };
/** Flat pieces of ground one metre in half size, to be stretched: the grain is laid in metres whatever the size. */
export const slab = (kind) => { const f = new Faces(), o = { tint: 1, uv: [0, 0, 0, 0] }; f.quad([-1, 0, 1], [1, 0, 1], [1, 0, -1], [-1, 0, -1], 0xffffff, kind, o); for (const [a, b] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) f.quad([a[0], -0.5, a[1]], [b[0], -0.5, b[1]], [b[0], 0, b[1]], [a[0], 0, a[1]], 0xffffff, kind, o); return level(f.geometry()); };
export const disc = (kind, n = 28) => { const f = new Faces(), o = { tint: 1, uv: [0, 0, 0, 0] }, at = (i, r, y) => { const a = (i / n) * Math.PI * 2, k = r * (1 + 0.05 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 5)); return [Math.sin(a) * k, y, Math.cos(a) * k]; };
  for (let i = 0; i < n; i++) { f.quad([0, 0, 0], at(i, 0.8, 0), at(i + 0.5, 0.8, 0), at(i + 1, 0.8, 0), 0xffffff, kind, o); f.quad(at(i, 1, -0.16), at(i + 1, 1, -0.16), at(i + 1, 0.8, 0), at(i, 0.8, 0), 0xffffff, kind, o); } return level(f.geometry()); };
const level = (g) => { const uv = g.attributes.uv; if (uv) uv.array.fill(0); return g; };

const SLOTS = 40, W = 26; // numbers kept per copy: matrix 16, tint 3, [seed, doing, bob] 3, movement 4 (the ray tracer reads the first 19)
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), Z = new THREE.Vector3(), C = new THREE.Color();
/**
 * Instanced copies of one model, like Pool in gfx.js but with a movement per copy, three versions by distance, culling by
 * direction, and extra slots (40 and up) for landmarks that stand in the world whatever chunks are alive.
 * from: 'file/name' of a Blender model, or a geometry of its own. far, near, mid: metres it is drawn, and the reach of its two finer versions.
 */
export class Stock {
  constructor(ctx, from, mat, { r = 5, far = 900, max = 200, near = 70, mid = 220, moves = false, size = null, order = 0, small = false, both = null, levels = null } = {}) {
    const own = typeof from !== 'string', use = levels || (ctx.hi ? [0, 1, 2] : [0, 1]), count = own ? 1 : use.length; // the versions of the model it is drawn with, coarse first
    this.crowd = own ? null : ctx.crowd; this.name = from; this.slots = []; this.far = far; this.reach = 1; this.moves = moves; this.max = max; this.r = r; this.back = (r < 5 ? 70 : 170) ** 2;
    this.near2 = count > 2 ? near * near : 0; this.mid2 = count > 1 ? mid * mid : 0; this.N = new Int32Array(3); this.ready = own;
    const stand = own ? from : box(...(size || [0.02, 0.02, 0.02])); // never without points: the ray tracer reads it before the file is here
    this.meshes = Array.from({ length: count }, (_, i) => {
      const m = new THREE.InstancedMesh(this.fit(stand), mat, max);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
      m.count = 0; m.visible = false; m.frustumCulled = false; m.renderOrder = order; if (small) m.userData.noShadow = true;
      ctx.group.add(m); return m;
    });
    this.last = new THREE.Vector3(1e9, 0, 0); this.facing = new THREE.Vector3(); this.dirty = true; this.lights = SETS[from] && ((slot, ...at) => ctx.fairy.set(slot, from, ...at)); // strings of bulbs that belong to it
    ctx.pools.push(this);
    if (own) return;
    const [file, name] = from.split('/');
    want(file).then((ok) => {
      if (!ok || ctx.disposed || !has(file, name)) return;
      const g = use.map((l) => model(file, name, l));
      this.meshes.forEach((m, i) => { if (both && g[i].userData.both) m.material = both; m.geometry = this.fit(g[i]); m.userData.sorted = false; });
      this.ready = true; this.dirty = true;
    });
  }
  /** Things that move carry their movement in the geometry, so they need one of their own around the shared arrays. */
  fit(g) {
    if (!this.moves) return g;
    const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(g.index); o.userData = { ...g.userData, own: true };
    o.setAttribute('iV', new THREE.InstancedBufferAttribute(new Float32Array(this.max * 3), 3)); o.setAttribute('iMo', new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4)); return o;
  }
  clear(slot) { const s = this.slots[slot]; if (s && s.n) { s.n = 0; this.dirty = true; } }
  /** v: what it does (see MOVE). o: { sx, sy, sz, rx, bob, a, b, w, ph } where a, b, w, ph describe the ellipse it follows. */
  put(slot, x, y, z, ry = 0, k = 1, tint = 0xffffff, v = 0, o = null) {
    if (this.crowd?.takes(slot, this.name, x, y, z, ry, tint, k, o?.sx || 1)) return;
    const s = (this.slots[slot] ||= { n: 0, a: new Float32Array(W * 8), x0: 0, x1: 0, z0: 0, z1: 0 });
    if ((s.n + 1) * W > s.a.length) { const a = new Float32Array(s.a.length * 2); a.set(s.a); s.a = a; }
    if (!s.n) { s.x0 = s.x1 = x; s.z0 = s.z1 = z; } else { s.x0 = Math.min(s.x0, x); s.x1 = Math.max(s.x1, x); s.z0 = Math.min(s.z0, z); s.z1 = Math.max(s.z1, z); }
    const i = s.n++ * W, a = s.a; this.lights?.(slot, x, y, z, ry, k);
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(o?.rx || 0, ry, 0)), Z.set(k * (o?.sx || 1), k * (o?.sy || 1), k * (o?.sz || 1))).toArray(a, i);
    C.set(tint).toArray(a, i + 16);
    a[i + 19] = ((Math.abs(Math.floor(x)) * 7 + Math.abs(Math.floor(z)) * 13) % 97) / 97; a[i + 20] = v; a[i + 21] = o?.bob ?? 1;
    a[i + 22] = (o?.a || 0) / (k * (o?.sx || 1)); a[i + 23] = (o?.b || 0) / (k * (o?.sz || 1)); a[i + 24] = o?.w || 0; a[i + 25] = o?.ph || 0;
    this.dirty = true;
  }
  update(cam, fwd) {
    if (!this.dirty && this.last.distanceToSquared(cam) < 36 && this.facing.dot(fwd) > 0.992) return;
    this.facing.copy(fwd); this.last.copy(cam); this.dirty = false;
    const far = this.far * this.reach, { N, meshes, max, near2, mid2, moves } = this, r = this.r + 14, l = Math.hypot(fwd.x, fwd.z) || 1, fx = fwd.x / l, fz = fwd.z / l; N.fill(0);
    for (const s of this.slots) {
      if (!s || !s.n) continue;
      const cx = Math.max(s.x0 - cam.x, 0, cam.x - s.x1), cz = Math.max(s.z0 - cam.z, 0, cam.z - s.z1);
      if (cx * cx + cz * cz > far * far) continue;
      const a = s.a;
      for (let i = 0, e = s.n * W; i < e; i += W) {
        const dx = a[i + 12] - cam.x, dz = a[i + 14] - cam.z, d2 = dx * dx + dz * dz;
        if (d2 > far * far) continue;
        const f = dx * fx + dz * fz, wide = moves ? r + a[i + 22] + a[i + 23] : r;
        if (d2 > this.back && f < Math.sqrt(d2) * 0.42 - wide) continue; // out of the picture; the mirror still sees a way back
        const k = d2 < near2 && f > -20 ? 2 : d2 < mid2 ? 1 : 0, m = meshes[k], n = N[k];
        if (n >= max) continue;
        N[k]++;
        const mm = m.instanceMatrix.array, mc = m.instanceColor.array; let p = n * 16;
        for (let j = 0; j < 16; j++) mm[p + j] = a[i + j];
        p = n * 3; mc[p] = a[i + 16]; mc[p + 1] = a[i + 17]; mc[p + 2] = a[i + 18];
        if (moves) { const v = m.geometry.attributes.iV.array, q = m.geometry.attributes.iMo.array; for (let j = 0; j < 3; j++) v[p + j] = a[i + 19 + j]; p = n * 4; for (let j = 0; j < 4; j++) q[p + j] = a[i + 22 + j]; }
      }
    }
    for (let k = 0; k < meshes.length; k++) {
      const m = meshes[k], n = N[k]; m.count = n; m.visible = n > 0;
      if (!n) continue;
      send(m.instanceMatrix, n); send(m.instanceColor, n); if (moves) { send(m.geometry.attributes.iV, n); send(m.geometry.attributes.iMo, n); }
    }
  }
  dispose() { for (const m of this.meshes) { m.removeFromParent(); if (m.geometry.userData.own) m.geometry.dispose(); m.dispose(); } }
}
function send(t, n) { t.clearUpdateRanges(); t.addUpdateRange(0, n * t.itemSize); t.needsUpdate = true; }
