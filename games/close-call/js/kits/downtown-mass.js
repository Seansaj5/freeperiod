// How downtown is drawn: one field for everything big in the city, a way to put many finished models into one mesh, and the
// material for signs and painted walls. The models themselves come from Blender (art/city_downtown*.py, see assets.js).
import * as THREE from 'three';
import { smooth } from '../util.js';
import { S } from '../surface.js';

// ---------------------------------------------------------------- many models in one mesh

const V = new THREE.Vector3(), N = new THREE.Matrix3(), T3 = [1, 1, 1];
/** Finished models, moved and coloured, one after the other in the same buffers. */
export class Pile {
  constructor(verts = 4096, idx = 8192) { this.n = 0; this.m = 0; this.p = new Float32Array(verts * 3); this.q = new Int8Array(verts * 4); this.u = new Float32Array(verts * 2); this.c = new Uint8Array(verts * 4); this.x = new Uint8Array(verts * 4); this.i = new Uint32Array(idx); }
  room(v, i) {
    const more = (a, need) => { if (a.length >= need) return a; const b = new a.constructor(Math.max(need, a.length * 1.6 | 0)); b.set(a); return b; };
    this.p = more(this.p, (this.n + v) * 3); this.q = more(this.q, (this.n + v) * 4); this.u = more(this.u, (this.n + v) * 2); this.c = more(this.c, (this.n + v) * 4); this.x = more(this.x, (this.n + v) * 4); this.i = more(this.i, this.m + i);
  }
  /** tint: a colour for the parts that take one, or null to leave that to the instance. loose: 0..1, how much of the wind stays in. seed: 0..1, which rooms. */
  add(g, M, tint = null, seed = 0) {
    const { position: P, normal: Q, color: C, uv: U, aux: X } = g.attributes, I = g.index.array, n = P.count, at = this.n; this.room(n, I.length);
    N.getNormalMatrix(M); const s = Math.round(seed * 255), { p, q, u, c, x } = this, one = P.isInterleavedBufferAttribute ? null : P.array, qa = Q.array, qw = Q.itemSize, qk = Q.normalized ? 1 / 32767 : 1, e = M.elements, k = N.elements;
    for (let v = 0; v < n; v++) {
      const a = one[v * 3], b = one[v * 3 + 1], d = one[v * 3 + 2], o = at + v;
      p[o * 3] = e[0] * a + e[4] * b + e[8] * d + e[12]; p[o * 3 + 1] = e[1] * a + e[5] * b + e[9] * d + e[13]; p[o * 3 + 2] = e[2] * a + e[6] * b + e[10] * d + e[14];
      const f = qa[v * qw] * qk, h = qa[v * qw + 1] * qk, j = qa[v * qw + 2] * qk; let nx = k[0] * f + k[3] * h + k[6] * j, ny = k[1] * f + k[4] * h + k[7] * j, nz = k[2] * f + k[5] * h + k[8] * j; const l = 127 / (Math.hypot(nx, ny, nz) || 1);
      q[o * 4] = nx * l; q[o * 4 + 1] = ny * l; q[o * 4 + 2] = nz * l;
    }
    u.set(U.array, at * 2); c.set(C.array, at * 4); x.set(X.array, at * 4);
    for (let v = 0; v < n; v++) {
      const o = (at + v) * 4, w = x[o + 1]; if (s) x[o + 3] = (x[o + 3] + s) & 255;
      if (tint && w) { T3[0] = tint.r; T3[1] = tint.g; T3[2] = tint.b; for (let k = 0; k < 3; k++) c[o + k] = Math.min(255, c[o + k] * Math.pow(1 + (T3[k] - 1) * (w / 255), 1 / 2.2)); x[o + 1] = 0; }
    }
    for (let v = 0; v < I.length; v++) this.i[this.m + v] = I[v] + at;
    this.n += n; this.m += I.length; return [this.m - I.length, I.length];
  }
  geometry() {
    const g = new THREE.BufferGeometry(), n = this.n, b = (a, w, z) => new THREE.BufferAttribute(a.slice(0, n * w), w, z);
    g.setAttribute('position', b(this.p, 3)); g.setAttribute('normal', b(this.q, 4, true)); g.setAttribute('uv', b(this.u, 2)); g.setAttribute('color', b(this.c, 4, true)); g.setAttribute('aux', b(this.x, 4, true));
    const i = this.i.subarray(0, this.m); g.setIndex(new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(i) : i.slice(), 1)); g.computeBoundingSphere(); return g;
  }
}
/** A plain box, for whatever could not be fetched. */
export function plainBox(w, h, d, y = 0) {
  const g = new THREE.BoxGeometry(w, h, d).translate(0, y + h / 2, 0), n = 24, c = new Uint8Array(n * 4), x = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { c.set([214, 208, 198, S.PLASTER], i * 4); x.set([255, 160, 0, 0], i * 4); }
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('aux', new THREE.BufferAttribute(x, 4, true)); return g;
}

// ---------------------------------------------------------------- everything big, placed once

const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), EU = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
const seedAt = (m) => { const f = Math.floor(m[12]) * 0.1371 + Math.floor(m[14]) * 0.3173; return f - Math.floor(f); };
/**
 * Unlike a Pool this does not come and go with the road chunks: a tower is there whenever it is near enough to see. Close up and
 * across the street each design is an instanced mesh; the rest of the city is one single mesh of the simplest versions, from
 * which every frame picks what is in sight. Something is always drawn, so nothing appears or vanishes on the way.
 */
export class Field {
  models = new Map(); list = []; items = []; last = new THREE.Vector3(1e9, 0, 0); face = new THREE.Vector3();
  /** cut: metres from which the coarsest versions do, and without shadows. */
  constructor(group, mat, cut = 1000) { this.group = group; this.mat = mat; this.cut = cut; }
  /** near, mid: metres up to which the finest and the middle version are used. reach: how far the simple one is drawn. size: radius on the ground. */
  model(name, { near = 80, mid = 280, reach = 3600, size = 30, box = null } = {}) { const m = { name, near, mid, reach, size, box, items: [] }; this.models.set(name, m); this.list.push(m); }
  add(name, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, color = 0xffffff, reach = 0) {
    const m = this.models.get(name); if (!m) return;
    const t = { x, z, reach: reach || m.reach, color: color.isColor ? color : new THREE.Color(color), m: M4.compose(P3.set(x, y, z), Q4.setFromEuler(EU.set(0, ry, 0)), S3.set(sx, sy, sz)).toArray(new Float32Array(16)) };
    m.items.push(t); t.id = this.items.push(t) - 1; t.of = m;
  }
  /** Everything is placed and the shapes are here: make the meshes. get(name, level) gives a geometry or null. pause: called between pieces of work. */
  async open(get, pause, shadows = true) {
    const used = this.list.filter((m) => m.items.length), pile = new Pile(1 << 17, 1 << 18); let spent = performance.now();
    for (const m of used) {
      const far = get(m.name, 0) || (m.box && plainBox(...m.box)); if (!far) continue;
      const thin = get(m.name + '_x', 0); // the coarsest version, for whatever is beyond `cut`
      for (const t of m.items) { t.part = pile.add(far, M4.fromArray(t.m), t.color, seedAt(t.m)); t.bare = thin ? pile.add(thin, M4, t.color, seedAt(t.m)) : t.part; if (performance.now() - spent > 5) { await pause(); spent = performance.now(); if (this.gone) return; } }
    }
    const g = new THREE.BufferGeometry(), b = (a, w, z) => new THREE.BufferAttribute(a.slice(0, pile.n * w), w, z);
    g.setAttribute('position', b(pile.p, 3)); g.setAttribute('normal', b(pile.q, 4, true)); g.setAttribute('uv', b(pile.u, 2)); g.setAttribute('color', b(pile.c, 4, true)); g.setAttribute('aux', b(pile.x, 4, true));
    this.source = pile.i.slice(0, pile.m); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const part = (dark) => { // two meshes over the same buffers: what is far out does not have to be drawn again for the shadows
      const q = new THREE.BufferGeometry(); for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); q.boundingSphere = g.boundingSphere; q.setIndex(new THREE.BufferAttribute(new Uint32Array(pile.m), 1)); q.index.setUsage(THREE.DynamicDrawUsage);
      const m = new THREE.Mesh(q, this.mat); m.frustumCulled = false; m.visible = false; m.userData.noShadow = !dark; this.group.add(m); return m;
    };
    const bulk = [part(shadows), part(false)]; for (const m of used) for (const t of m.items) if (t.part) t.view = [t.part, t.bare].map(([a, n]) => this.source.subarray(a, a + n));
    for (const m of used) {
      const box = m.box && !get(m.name, 1), n = m.items.length; if (box) continue;
      if (m.near) { const f = get(m.name, 2); if (f) m.fine = this.make(f, Math.min(n, 24)); }
      if (m.mid) { const f = get(m.name, 1); if (f) m.half = this.make(f, Math.min(n, 80)); }
    }
    await pause(); if (this.gone) return; this.bulk = bulk; this.used = used; this.last.x = 1e9;
  }
  make(geo, n) {
    const mesh = new THREE.InstancedMesh(geo, this.mat, n); mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false; this.group.add(mesh); return mesh;
  }
  update(cam, dir) {
    if (!this.bulk || (this.last.distanceToSquared(cam) < 25 && this.face.dot(dir) > 0.986)) return;
    this.last.copy(cam); this.face.copy(dir);
    const l = Math.hypot(dir.x, dir.z) || 1, fx = dir.x / l, fz = dir.z / l, far = (this.on ||= [[], []]); far[0].length = far[1].length = 0; let key = 0;
    for (const m of this.used) {
      let a = 0, b = 0; const { fine, half, size } = m, A = fine ? fine.instanceMatrix.count : 0, B = half ? half.instanceMatrix.count : 0;
      for (const t of m.items) {
        const dx = t.x - cam.x, dz = t.z - cam.z, d2 = dx * dx + dz * dz; if (d2 > t.reach * t.reach) continue;
        const f = dx * fx + dz * fz, d = Math.sqrt(d2);
        if (d > 170 + size && f < d * 0.42 - size && (d > 2200 || f > -0.6 * d)) continue; // beside us, or too far back for the mirror
        const front = f > -size - 12;
        if (fine && front && d < m.near + size * 0.5 && a < A) { fine.instanceMatrix.array.set(t.m, a * 16); t.color.toArray(fine.instanceColor.array, a++ * 3); }
        else if (half && d < (front ? m.mid : m.mid * 0.4) + size * 0.5 && b < B) { half.instanceMatrix.array.set(t.m, b * 16); t.color.toArray(half.instanceColor.array, b++ * 3); }
        else if (t.part) { const o = d < this.cut ? 0 : 1; far[o].push(t); key = (key * 31 + t.id * 2 + o + 1) | 0; }
      }
      for (const [q, n] of [[fine, a], [half, b]]) if (q) {
        q.count = n; q.visible = n > 0;
        if (n) for (const [at, w] of [[q.instanceMatrix, 16], [q.instanceColor, 3]]) { at.clearUpdateRanges(); at.addUpdateRange(0, n * w); at.needsUpdate = true; }
      }
    }
    if (key === this.shown) return; this.shown = key;
    for (let o = 0; o < 2; o++) {
      const mesh = this.bulk[o], { index } = mesh.geometry; let n = 0; for (const t of far[o]) { index.array.set(t.view[o], n); n += t.view[o].length; }
      index.clearUpdateRanges(); index.addUpdateRange(0, n); index.needsUpdate = true; mesh.geometry.setDrawRange(0, n); mesh.visible = n > 0;
    }
  }
  dispose() { this.gone = true; for (const m of this.bulk || []) m.geometry.dispose(); for (const m of this.list) { m.fine?.dispose(); m.half?.dispose(); } }
}

// ---------------------------------------------------------------- signs

/** lit: 0 by day, 1 once the lights are on. */
export const cityUniforms = (sky) => ({ uSunDir: sky.uSunDir, uT: sky.uT, uLit: { value: 0 } });
export const updateLit = (u) => { u.uLit.value = 1 - smooth(0.02, 0.3, u.uSunDir.value.y); };
/**
 * Flat pictures from the drawn sheets. The instance colour says which: red the number, green how bright, blue the kind:
 * 0 a printed panel with lamps on it, 1 letters that glow (black is cut away), 2 paint on a wall.
 */
export function signMaterial(sc, sheets, rects, uniforms) {
  const mat = sc.mat(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }));
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, { uA: { value: sheets[0] }, uB: { value: sheets[1] }, uRect: { value: rects } });
    s.vertexShader = `uniform vec4 uRect[${rects.length}]; varying vec3 vPic; varying vec3 vSay;\n` + s.vertexShader.replace('#include <color_vertex>', `
      vec4 box = uRect[int(instanceColor.r + 0.5)];
      vPic = vec3(box.xy + uv * box.zw, instanceColor.r);
      vSay = vec3(instanceColor.gb, fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5));`);
    s.fragmentShader = 'uniform sampler2D uA, uB; uniform float uLit, uT; varying vec3 vPic, vSay;\n' + s.fragmentShader.replace('#include <map_fragment>', `
        vec3 pic = vPic.z > 63.5 ? texture2D(uB, vPic.xy).rgb : texture2D(uA, vPic.xy).rgb;
        if (vSay.y > 0.5 && vSay.y < 1.5 && max(pic.r, max(pic.g, pic.b)) < 0.10) discard;
        diffuseColor.rgb = pic * (vSay.y > 1.5 ? 0.82 : vSay.y > 0.5 ? 0.70 : 0.75);
        if (vSay.y > 1.5) totalEmissiveRadiance += pic * uLit * vec3(0.30, 0.25, 0.22) * vSay.x; // the lamps over the wall
        else {
          float buzz = vSay.z > 0.88 && sin(uT * 1.7 + vSay.z * 90.0) > 0.86 && sin(uT * 41.0) > 0.0 ? 0.35 : 1.0; // one sign in eight has a bad tube
          totalEmissiveRadiance += pic * vSay.x * buzz * uLit * (vSay.y > 0.5 ? ${(sc.hi ? 1.7 : 1).toFixed(2)} : ${(sc.hi ? 1.0 : 0.8).toFixed(2)}) * (1.0 - 0.34 * smoothstep(0.6, 0.95, min(pic.r, min(pic.g, pic.b)))); // white paper would glare
        }`).replace('#include <color_pars_fragment>', '').replace('#include <color_fragment>', '');
  };
  return mat;
}
const say = [];
/** The colour that makes a copy of the sign model show picture n. */
export const sign = (n, bright = 1, kind = 0) => { const key = n * 4 + kind + bright * 4096; return (say[key] ||= Object.assign(new THREE.Color(), { r: n, g: bright, b: kind })); };
