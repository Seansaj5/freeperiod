// How the city is built: a small modeller for buildings, the one material they all share, the material for signs and
// murals, and Field, which draws several hundred buildings from three metres to three kilometres away.
import * as THREE from 'three';
import { smooth } from '../util.js';

// What a surface is, kept in uv.y. 0 and up is a wall of windows: style * 128 + floor, with uv.x counting rooms.
export const TINT = -1; // painted, takes the building's own colour
export const PLAIN = -2; // painted, keeps its colour
export const GLOW = -3; // a light
export const NEON = -4; // a light in the building's own neon colour
export const BEACON = -5; // red aircraft light, blinks
export const RIBS = -6; // corrugated steel, takes the building's colour. uv.x is metres along it
export const FLOOD = -7; // pale stone by day, washed in the building's neon colour at night
export const OFFICE = 0, HOME = 1, PUNCHED = 2, SHOP = 3; // window styles
const PAVE = -1000; // paving slabs: uv.x and -uv.y - 1000 are metres

const C = new THREE.Color();
const V = (x, y, z) => [x, y, z];

export class Mass {
  p = []; n = []; u = []; c = []; i = [];
  ox = 0; oy = 0; oz = 0; co = 1; si = 0;
  /** lo: the model is for the distance. Small parts are left out and round ones get fewer sides, so one description makes both. */
  constructor(lo = false) { this.lo = lo; }
  /** Build a part somewhere else, turned by ry. */
  at(x, y, z, ry, fn) {
    const { ox, oy, oz, co, si } = this, c = Math.cos(ry), s = Math.sin(ry);
    this.ox = ox + x * co + z * si; this.oy = oy + y; this.oz = oz - x * si + z * co;
    this.co = co * c - si * s; this.si = si * c + co * s;
    fn(this);
    Object.assign(this, { ox, oy, oz, co, si });
  }
  vert(x, y, z, nx, ny, nz, r, g, b, u, v) {
    const { co, si } = this;
    this.p.push(this.ox + x * co + z * si, this.oy + y, this.oz - x * si + z * co);
    this.n.push(nx * co + nz * si, ny, -nx * si + nz * co);
    this.c.push(r, g, b); this.u.push(u, v);
    return this.p.length / 3 - 1;
  }
  /** Four corners, anticlockwise seen from outside. uv: one mode for all, or [u0, v0, u1, v1] from corner a to corner c. */
  quad(a, b, c, d, hex, uv = PLAIN) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l;
    const { r, g, b: bl } = C.set(hex), w = typeof uv !== 'number', k = this.p.length / 3;
    this.vert(...a, nx, ny, nz, r, g, bl, w ? uv[0] : 0, w ? uv[1] : uv);
    this.vert(...b, nx, ny, nz, r, g, bl, w ? uv[2] : Math.hypot(ux, uy, uz), w ? uv[1] : uv);
    this.vert(...c, nx, ny, nz, r, g, bl, w ? uv[2] : Math.hypot(ux, uy, uz), w ? uv[3] : uv);
    this.vert(...d, nx, ny, nz, r, g, bl, w ? uv[0] : 0, w ? uv[3] : uv);
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  tri(a, b, c, hex, mode = PLAIN) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l;
    const { r, g, b: bl } = C.set(hex), k = this.p.length / 3;
    for (const q of [a, b, c]) this.vert(...q, nx, ny, nz, r, g, bl, 0, mode);
    this.i.push(k, k + 1, k + 2);
  }
  /** Box standing on y. Sides and top; bottom only when asked for. */
  box(x, y, z, w, h, d, hex, mode = PLAIN, bottom = false) {
    if (this.lo && Math.max(w, h, d) < 1.25) return;
    const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, t = y + h;
    this.quad(V(a, y, f), V(b, y, f), V(b, t, f), V(a, t, f), hex, mode);
    this.quad(V(b, y, e), V(a, y, e), V(a, t, e), V(b, t, e), hex, mode);
    this.quad(V(b, y, f), V(b, y, e), V(b, t, e), V(b, t, f), hex, mode);
    this.quad(V(a, y, e), V(a, y, f), V(a, t, f), V(a, t, e), hex, mode);
    this.quad(V(a, t, f), V(b, t, f), V(b, t, e), V(a, t, e), hex, mode === RIBS ? TINT : mode);
    if (bottom) this.quad(V(a, y, e), V(b, y, e), V(b, y, f), V(a, y, f), hex, mode);
  }
  /** Box with windows on its four sides and a plain roof. room and floor in metres. */
  block(x, y, z, w, h, d, hex, style, room = 3.4, floor = 3.5, roof = 0x6d6f7c, u = 0) {
    this.prism(rect(w, d, 0, 1, x, z), y, y + h, hex, style, { room, floor, u });
    this.cap(rect(w, d, 0, 1, x, z), y + h, roof, roof === hex ? TINT : PLAIN);
  }
  /**
   * Walls round a ring of [x, z] points (anticlockwise from above, as rect() and round() give them) from y0 to y1.
   * mode: a surface, or a window style. top: another ring for walls that lean. soft: smooth shading round the corners.
   */
  prism(ring, y0, y1, hex, mode = PLAIN, { room = 3.4, floor = 3.5, u = 0, v = 0, soft = ring.length > 8, top = ring, open = false } = {}) {
    if (this.lo && ring.length > 10 && !open) { const same = top === ring; ring = half(ring); top = same ? ring : half(top); }
    const n = ring.length, glass = mode >= 0, { r, g, b } = C.set(hex), v0 = glass ? mode * 128 + v + 0.003 : mode, v1 = glass ? v0 + Math.round((y1 - y0) / floor) - 0.006 : mode;
    const side = (k) => { const A = ring[k % n], B = ring[(k + 1) % n], dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz) || 1; return [dz / l, -dx / l, l]; };
    const lean = (k) => (Math.hypot(ring[k % n][0], ring[k % n][1]) - Math.hypot(top[k % n][0], top[k % n][1])) / (y1 - y0);
    for (let k = 0; k < (open ? n - 1 : n); k++) {
      const A = ring[k], B = ring[(k + 1) % n], At = top[k], Bt = top[(k + 1) % n], N = side(k), len = N[2];
      if (len < 0.01) continue;
      let na = N, nb = N;
      if (soft) { const P = side(k + n - 1), Q = side(k + 1), dot = (a, c) => a[0] * c[0] + a[1] * c[1]; if (dot(P, N) > 0.72) na = [P[0] + N[0], P[1] + N[1]]; if (dot(Q, N) > 0.72) nb = [Q[0] + N[0], Q[1] + N[1]]; }
      const w = glass ? len / room : len, U = glass && !soft ? Math.max(1, Math.round(w)) : w, i = this.p.length / 3, ly = lean(k);
      for (const [P, y, m, vv, uu] of [[A, y0, na, v0, u], [B, y0, nb, v0, u + U], [Bt, y1, nb, v1, u + U], [At, y1, na, v1, u]]) { const l = 1 / Math.hypot(m[0], m[1], ly); this.vert(P[0], y, P[1], m[0] * l, ly * l, m[1] * l, r, g, b, uu, vv); }
      this.i.push(i + 1, i, i + 3, i + 1, i + 3, i + 2);
      u += U;
    }
  }
  /** A flat lid on a convex ring, or the underside of something. */
  cap(ring, y, hex, mode = PLAIN, up = true) {
    if (this.lo && ring.length > 10) ring = half(ring);
    const { r, g, b } = C.set(hex), i = this.p.length / 3, n = ring.length, pave = mode === PAVE;
    for (const [x, z] of ring) this.vert(x, y, z, 0, up ? 1 : -1, 0, r, g, b, pave ? x : 0, pave ? PAVE - z : mode);
    for (let k = 1; k < n - 1; k++) if (up) this.i.push(i, i + k + 1, i + k); else this.i.push(i, i + k, i + k + 1);
  }
  /** Something flat sticking out all round: a floor, a canopy, a cornice. */
  slab(ring, y, h, hex, mode = PLAIN, under = true, over = true) { this.prism(ring, y, y + h, hex, mode); if (under && !this.lo) this.cap(ring, y, hex, mode, false); if (over) this.cap(ring, y + h, hex, mode); }
  /** Paved ground. */
  pave(ring, y, hex, drop = 0.9) { this.prism(ring, y - drop, y, 0xb9aeb4, PLAIN); this.cap(ring, y, hex, PAVE); }
  /** Round bar from a to b. */
  rod(a, b, r, hex, mode = PLAIN, n = 6, r2 = r) {
    if (this.lo) { if (r < 0.13 && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 4.2) return; n = r < 0.4 ? 3 : Math.min(n, 6); }
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), e = Math.abs(d.y) > 0.95 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0), s = new THREE.Vector3().crossVectors(d, e).normalize(), t = new THREE.Vector3().crossVectors(s, d), { r: R, g: G, b: B } = C.set(hex), k = this.p.length / 3;
    for (let i = 0; i <= n; i++) { const A = (i / n) * Math.PI * 2, x = s.x * Math.cos(A) + t.x * Math.sin(A), y = s.y * Math.cos(A) + t.y * Math.sin(A), z = s.z * Math.cos(A) + t.z * Math.sin(A); this.vert(a[0] + x * r, a[1] + y * r, a[2] + z * r, x, y, z, R, G, B, 0, mode); this.vert(b[0] + x * r2, b[1] + y * r2, b[2] + z * r2, x, y, z, R, G, B, 0, mode); }
    for (let i = 0; i < n; i++) { const q = k + i * 2; this.i.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  }
  post(x, y, z, r, h, hex, mode = PLAIN, n = 6, r2 = r) { this.rod([x, y, z], [x, y + h, z], r, hex, mode, n, r2); }
  /** A square bar swept along a path of [x, y, z]; w across, t thick. */
  strip(path, w, t, hex, mode = PLAIN) { for (let k = 1; k < path.length; k++) { const a = path[k - 1], b = path[k]; this.beam(a, b, w, t, hex, mode); } }
  beam(a, b, w, t, hex, mode = PLAIN) {
    if (this.lo && w < 0.13 && t < 0.2) return;
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), up = Math.abs(d.y) > 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0), s = new THREE.Vector3().crossVectors(d, up).normalize(), q = new THREE.Vector3().crossVectors(s, d);
    const at = (P, i, j) => [P[0] + (s.x * i * w + q.x * j * t) / 2, P[1] + (s.y * i * w + q.y * j * t) / 2, P[2] + (s.z * i * w + q.z * j * t) / 2], K = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let k = 0; k < 4; k++) { const [i, j] = K[k], [m, l] = K[(k + 1) % 4]; this.quad(at(a, i, j), at(a, m, l), at(b, m, l), at(b, i, j), hex, mode); }
  }
  /** Turned shape: rings of [radius, y]. */
  lathe(x, z, prof, hex, mode = PLAIN, n = 12) { if (this.lo && prof.every((q) => q[0] < 0.6)) return; if (this.lo && n > 7) n = prof[0][0] > 9 ? 10 : 7; for (let k = 1; k < prof.length; k++) { const [r0, y0] = prof[k - 1], [r1, y1] = prof[k]; if (Math.abs(y1 - y0) < 1e-3) { this.cap(round(Math.max(r0, r1), Math.max(r0, r1), n, x, z), y0, hex, mode, r1 < r0); continue; } this.prism(round(r0 || 0.01, r0 || 0.01, n, x, z), y0, y1, hex, mode, { top: round(r1 || 0.01, r1 || 0.01, n, x, z), soft: true }); } }
  ball(x, y, z, w, h, d, hex, mode = PLAIN, n = 8, m = 5) {
    if (this.lo) { if (Math.max(w, h, d) < 0.28) return; n = w < 1.3 ? 4 : 5; m = w < 1.3 ? 2 : 3; }
    const { r, g, b } = C.set(hex), k = this.p.length / 3;
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, e = (j / m) * Math.PI, sx = Math.sin(e) * Math.cos(a), sy = -Math.cos(e), sz = Math.sin(e) * Math.sin(a); this.vert(x + sx * w, y + sy * h, z + sz * d, sx, sy, sz, r, g, b, 0, mode); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const q = k + j * (n + 1) + i; this.i.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); }
  }
  /** A small palm for decks and courtyards, cheap enough to use by the dozen. */
  palm(x, y, z, h = 6, turn = 0) {
    this.post(x, y, z, 0.2, h, 0x6d5946, PLAIN, 4, 0.12);
    const N = this.lo ? 5 : 7; for (let k = 0; k < N; k++) { const a = turn + (k * 6.283) / N, c = Math.cos(a), s = Math.sin(a), l = 2.7 + (k % 3) * 0.3, g = k % 2 ? 0x2f7a4c : 0x215f41, w = 0.55; this.tri([x, y + h, z], [x + c * l * 0.6 - s * w, y + h + 0.5, z + s * l * 0.6 + c * w], [x + c * l, y + h - 1, z + s * l], g); this.tri([x, y + h, z], [x + c * l, y + h - 1, z + s * l], [x + c * l * 0.6 + s * w, y + h + 0.5, z + s * l * 0.6 - c * w], g); }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i);
    return g;
  }
}

const half = (ring) => ring.filter((_, k) => k % 2 === 0);
/** Ring round a rectangle, with round corners of radius r in n steps. */
export function rect(w, d, r = 0, n = 3, x = 0, z = 0) {
  if (!r) return [[x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2], [x - w / 2, z - d / 2]];
  const out = [];
  for (let j = 0; j < 4; j++) { const a0 = (j - 1) * Math.PI / 2 + Math.PI / 2, cx = x + (j === 0 || j === 3 ? 1 : -1) * (w / 2 - r), cz = z + (j < 2 ? 1 : -1) * (d / 2 - r); for (let k = 0; k <= n; k++) { const t = a0 + (k * Math.PI) / (2 * n); out.push([cx + r * Math.cos(t), cz + r * Math.sin(t)]); } }
  return out;
}
export const round = (a, b, n = 16, x = 0, z = 0) => Array.from({ length: n }, (_, k) => { const t = (k / n) * Math.PI * 2; return [x + a * Math.cos(t), z + b * Math.sin(t)]; });
export const grow = (ring, k) => { let x = 0, z = 0; for (const p of ring) { x += p[0]; z += p[1]; } x /= ring.length; z /= ring.length; return ring.map((p) => { const l = Math.hypot(p[0] - x, p[1] - z) || 1; return [p[0] + ((p[0] - x) / l) * k, p[1] + ((p[1] - z) / l) * k]; }); };
export const turn = (ring, a) => { const c = Math.cos(a), s = Math.sin(a); return ring.map(([x, z]) => [x * c - z * s, x * s + z * c]); };

// ---------------------------------------------------------------- materials

/** Uniforms shared by both materials. lit: 0 by day, 1 once the lights are on. */
export const cityUniforms = (sky) => ({ uSunDir: sky.uSunDir, uSunCol: sky.uSunCol, uSun: sky.uSun, uMid: sky.uMid, uTop: sky.uTop, uGlow: sky.uGlow, uT: sky.uT, uLit: { value: 0 } });
export const updateLit = (u) => { u.uLit.value = 1 - smooth(0.02, 0.3, u.uSunDir.value.y); };

// Haze: near the ground it is the game's fog. Higher up the air is clearer, so the skyline still shows across the bay.
const HAZE = `
  #ifdef USE_FOG
    float haze = smoothstep(fogNear, fogFar, vFogDepth);
    float high = smoothstep(4.0, 70.0, vUp) * smoothstep(620.0, 880.0, fogFar);
    haze *= mix(1.0, mix(0.70, 0.93, smoothstep(800.0, 3000.0, vFogDepth)), high) * mix(1.0, 0.86, glowing * high);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, haze);
  #endif`;
const VERTEX_END = `#include <fog_vertex>
  { vec4 at = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      at = instanceMatrix * at;
    #endif
    vUp = (modelMatrix * at).y; }
  gl_Position.z = min(gl_Position.z, gl_Position.w * 0.99998);`; // nothing in the city is ever cut off by the far plane

/** kind: 'MOVING' for things that travel, 'MERGED' for the one-offs (see Field.seal). The rest pick their windows and neon by where they stand. */
export function cityMaterial(sc, rooms, uniforms, kind = '') {
  const mat = sc.mat(new THREE.MeshLambertMaterial({ vertexColors: true })), k = sc.hi ? 1 : 0.62;
  if (kind) mat.defines = { [kind]: '' };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, { uRooms: { value: rooms } });
    s.vertexShader = `varying vec4 vWin; varying vec3 vNeon; varying float vUp; uniform float uT;\n${kind === 'MERGED' ? 'attribute vec4 tag;\n' : ''}` + s.vertexShader.replace('#include <color_vertex>', `
      vColor = color;
      vec3 own = vec3(1.0); float seed = 0.31;
      #if defined(USE_INSTANCING) && !defined(MOVING)
        seed = fract(sin(dot(floor(instanceMatrix[3].xz), vec2(12.9898, 78.233))) * 43758.5453);
      #endif
      #ifdef USE_INSTANCING_COLOR
        own = instanceColor;
      #endif
      #ifdef MERGED
        own = tag.rgb; seed = tag.a;
      #endif
      if (uv.y > -1.5 || (uv.y < -5.5 && uv.y > -7.5) || uv.y < -900.0) vColor *= own;
      float pick = floor(fract(seed * 7.13) * 6.0);
      vNeon = pick < 1.0 ? vec3(1.0, 0.10, 0.52) : pick < 2.0 ? vec3(0.06, 0.78, 1.0) : pick < 3.0 ? vec3(0.55, 0.22, 1.0) : pick < 4.0 ? vec3(1.0, 0.5, 0.12) : pick < 5.0 ? vec3(0.16, 1.0, 0.66) : vec3(1.0, 0.16, 0.24);
      if (uv.y < -4.5 && uv.y > -5.5) vColor *= step(0.2, sin(uT * 2.6 + seed * 40.0));
      vWin = vec4(uv, seed, 0.0);`).replace('#include <fog_vertex>', VERTEX_END);
    s.fragmentShader = `uniform sampler2D uRooms; uniform float uSun, uLit; uniform vec3 uSunDir, uSunCol, uMid, uTop, uGlow; varying vec4 vWin; varying vec3 vNeon; varying float vUp;
      float hash2(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 9371.7); }
      ` + s.fragmentShader.replace('#include <opaque_fragment>', `
        float glowing = 0.0, m = vWin.y;
        vec2 rx = dFdx(vWin.xy), ry = dFdy(vWin.xy);
        vec3 base = diffuseColor.rgb;
        // light thrown up from the street, and a little sky light everywhere
        outgoingLight += base * (mix(vec3(0.27, 0.25, 0.27), vec3(0.09), uLit) + uLit * mix(vec3(0.17, 0.09, 0.16), vec3(0.035, 0.04, 0.075), smoothstep(2.0, 42.0, vUp)));
        if (m >= 0.0) {
          float style = floor(m / 128.0);
          vec2 r = vec2(vWin.x, m - style * 128.0) + floor(vWin.z * vec2(61.0, 37.0)), cell = floor(r);
          vec2 q = (vec2(mod(style, 2.0), floor(style * 0.5)) + fract(r / 16.0)) * 0.5;
          vec3 t = textureGrad(uRooms, q, rx * 0.022, ry * 0.022).rgb;
          float pane = hash2(cell + style * 7.0);
          vec3 v = normalize(vViewPosition), n = normalize(normal + (pane - 0.5) * vec3(0.05, 0.03, 0.0));
          vec3 ray = inverseTransformDirection(reflect(-v, n), viewMatrix);
          // what the glass reflects: the sky, and the dark tops of the buildings across the street
          float a = atan(ray.x, ray.z) * 7.0, roof = 0.03 + 0.17 * hash2(vec2(floor(a), 3.0)) * hash2(vec2(floor(a * 0.31), 9.0)) * 2.0;
          vec3 sky = mix(uGlow, uMid, smoothstep(0.0, 0.22, ray.y)); sky = mix(sky, uTop, smoothstep(0.18, 0.8, ray.y));
          float up = smoothstep(roof - 0.012, roof + 0.012, ray.y);
          sky = mix(uMid * 0.42 + vec3(0.02, 0.025, 0.04), sky, up);
          float rim = pow(1.0 - abs(dot(n, v)), 3.0), sun = uSun * up * (pow(max(dot(ray, uSunDir), 0.0), 900.0) * 3.2 + pow(max(dot(ray, uSunDir), 0.0), 26.0) * 0.42);
          vec3 tint = mix(vec3(0.62, 0.72, 0.80), base, 0.42);
          vec3 glass = sky * tint * (0.50 + 0.50 * rim) * mix(0.82, 1.1, pane) + uSunCol * sun;
          float on = t.r * mix(0.55, 1.35, hash2(cell + 17.0));
          vec3 lamp = mix(vec3(0.62, 0.82, 1.0), vec3(1.0, 0.60, 0.27), t.g);
          glass += lamp * on * (style > 2.5 ? mix(0.38, 1.05, uLit) : mix(0.05, 1.12, uLit)) * ${k.toFixed(2)};
          outgoingLight = mix(glass, outgoingLight, t.b);
          glowing = on * uLit * (1.0 - t.b);
        } else if (m < -900.0) {
          vec2 p = vec2(vWin.x, -m - 1000.0), g = abs(fract(p / 1.6) - 0.5), w = max(abs(rx), abs(ry)) / 1.6;
          float line = 1.0 - smoothstep(0.0, 0.5, max(w.x, w.y)), e = step(0.482, max(g.x, g.y)) * line;
          outgoingLight *= (1.0 - 0.28 * e) * mix(1.0, 0.9 + 0.2 * hash2(floor(p / 1.6)), line);
        } else if (m < -6.5) {
          outgoingLight += base * vNeon * uLit * mix(0.34, 0.8, smoothstep(12.0, 60.0, vUp)); glowing = uLit * 0.6;
        } else if (m < -5.5) {
          float w = max(abs(rx.x), abs(ry.x)) / 0.38;
          outgoingLight *= 1.0 + 0.24 * sin(vWin.x * 16.53) * (1.0 - smoothstep(0.2, 0.7, w));
        } else if (m < -2.5) {
          outgoingLight = (m < -3.5 && m > -4.5 ? vNeon : base) * mix(0.92, ${(sc.hi ? 1.95 : 1).toFixed(2)}, uLit); glowing = uLit;
        }
        #include <opaque_fragment>`).replace('#include <fog_fragment>', HAZE);
  };
  return mat;
}

/**
 * Signs, billboards and murals: flat pictures cut out of two sheets. Each copy says which picture it shows with its colour:
 * r = number, g = brightness, b = kind (0 lit panel, 1 letters with nothing behind them, 2 paint on a wall). sign() makes one.
 */
export function signMaterial(sc, sheets, rects, uniforms) {
  const mat = sc.mat(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }));
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, { uA: { value: sheets[0] }, uB: { value: sheets[1] }, uRect: { value: rects } });
    s.vertexShader = `uniform vec4 uRect[${rects.length}]; varying vec3 vPic; varying vec3 vSay; varying float vUp;\n` + s.vertexShader.replace('#include <color_vertex>', `
      vec4 box = uRect[int(instanceColor.r + 0.5)];
      vPic = vec3(box.xy + uv * box.zw, instanceColor.r);
      vSay = vec3(instanceColor.gb, fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5));`).replace('#include <fog_vertex>', VERTEX_END);
    s.fragmentShader = 'uniform sampler2D uA, uB; uniform float uLit, uT; varying vec3 vPic, vSay; varying float vUp;\n' + s.fragmentShader.replace('#include <map_fragment>', `
        vec3 pic = vPic.z > 63.5 ? texture2D(uB, vPic.xy).rgb : texture2D(uA, vPic.xy).rgb;
        float glowing = 0.0;
        if (vSay.y > 0.5 && vSay.y < 1.5 && max(pic.r, max(pic.g, pic.b)) < 0.10) discard;`).replace('#include <opaque_fragment>', `
        if (vSay.y > 1.5) outgoingLight = pic * (outgoingLight * 1.18 + 0.12 + uLit * vec3(0.50, 0.42, 0.47) * vSay.x);
        else {
          float buzz = vSay.z > 0.88 && sin(uT * 1.7 + vSay.z * 90.0) > 0.86 && sin(uT * 41.0) > 0.0 ? 0.35 : 1.0; // one sign in eight has a bad tube
          outgoingLight = pic * vSay.x * buzz * mix(0.86, ${(sc.hi ? 1.42 : 1).toFixed(2)}, uLit) * (1.0 - 0.34 * uLit * smoothstep(0.6, 0.95, min(pic.r, min(pic.g, pic.b)))); glowing = uLit; // white paper would glare
        }
        #include <opaque_fragment>`).replace('#include <fog_fragment>', HAZE);
    s.fragmentShader = s.fragmentShader.replace('#include <color_pars_fragment>', '').replace('#include <color_fragment>', '');
  };
  return mat;
}
const say = [];
/** The colour that makes a copy of the sign model show picture n. */
export const sign = (n, bright = 1, kind = 0) => { const key = n * 4 + kind + bright * 4096; return (say[key] ||= Object.assign(new THREE.Color(), { r: n, g: bright, b: kind })); };

// ---------------------------------------------------------------- drawing it all

const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), EU = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
/**
 * Everything big in the city, placed once. Unlike a Pool it does not come and go with the road chunks: a tower is there
 * whenever it is near enough to see, and has a detailed model up close and a light one for the rest of the way.
 */
export class Field {
  models = new Map(); count = 0; last = new THREE.Vector3(1e9, 0, 0); face = new THREE.Vector3();
  constructor(group, mat) { this.group = group; this.mat = mat; }
  /** far: light geometry. near: function that builds the detailed one, called later. radius: where they swap. reach: how far it is drawn. */
  model(name, far, { near = null, nearMat = null, radius = 230, reach = 930, size = 30, mat = this.mat } = {}) { this.models.set(name, { name, far, near, nearMat, radius, reach, size, mat, items: [] }); }
  has(name) { return this.models.has(name); }
  add(name, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, color = 0xffffff, reach = 0, close = true) {
    const m = this.models.get(name); if (!m) return;
    m.items.push({ x, z, reach: reach || m.reach, close, color, m: M4.compose(P3.set(x, y, z), Q4.setFromEuler(EU.set(0, ry, 0)), S3.set(sx, sy, sz)).toArray(new Float32Array(16)) });
    this.count++;
  }
  /** Everything is placed: make the meshes. Models with only a few copies share one mesh for the distance (mat: its material). */
  seal(mat) {
    const all = [...this.models.values()].filter((m) => m.items.length), B = { p: [], n: [], c: [], u: [], t: [], i: [] }, V3 = new THREE.Vector3(), N3 = new THREE.Matrix3();
    this.rare = [];
    for (const m of all) {
      m.rgb = m.items.map((t) => (t.color.isColor ? t.color : new THREE.Color(t.color)));
      if (m.items.length > 6 || m.mat !== this.mat) { m.mesh = this.make(m.far, m.mat, m.items.length); continue; }
      const { position: P, normal: N, color: C3, uv: U } = m.far.attributes, I = m.far.index.array;
      m.items.forEach((t, k) => {
        M4.fromArray(t.m); N3.getNormalMatrix(M4); const base = B.p.length / 3, seed = Math.sin(Math.floor(t.m[12]) * 12.9898 + Math.floor(t.m[14]) * 78.233) * 43758.5453, tag = [...m.rgb[k].toArray(), seed - Math.floor(seed)];
        for (let v = 0; v < P.count; v++) { V3.fromBufferAttribute(P, v).applyMatrix4(M4); B.p.push(V3.x, V3.y, V3.z); V3.fromBufferAttribute(N, v).applyMatrix3(N3).normalize(); B.n.push(V3.x, V3.y, V3.z); B.c.push(C3.getX(v), C3.getY(v), C3.getZ(v)); B.u.push(U.getX(v), U.getY(v)); B.t.push(...tag); }
        t.part = { at: B.i.length, n: I.length }; for (const v of I) B.i.push(v + base); t.rare = this.rare.push(t) - 1;
      });
    }
    const g = new THREE.BufferGeometry(); for (const [name, a, w] of [['position', B.p, 3], ['normal', B.n, 3], ['color', B.c, 3], ['uv', B.u, 2], ['tag', B.t, 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, w));
    this.source = Uint32Array.from(B.i); g.setIndex(new THREE.BufferAttribute(new Uint32Array(B.i.length), 1)); this.bulk = new THREE.Mesh(g, mat); this.bulk.frustumCulled = false; this.bulk.visible = false; this.group.add(this.bulk);
    this.list = all; this.todo = all.filter((m) => m.near); this.last.x = 1e9;
  }
  /** Draw these of the one-offs. */
  showRare(on) {
    const key = on.join(); if (key === this.shown) return; this.shown = key;
    const { index } = this.bulk.geometry; let n = 0; for (const k of on) { const { at, n: c } = this.rare[k].part; index.array.set(this.source.subarray(at, at + c), n); n += c; }
    index.clearUpdateRanges(); index.addUpdateRange(0, n); index.needsUpdate = true; this.bulk.geometry.setDrawRange(0, n); this.bulk.visible = n > 0;
  }
  make(geo, mat, n) {
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false;
    this.group.add(mesh); return mesh;
  }
  /** Build one more detailed model. The nearest kind first would be nicer, but they are all there within half a second. */
  step() { const m = this.todo?.shift(), g = m?.near(); if (g) { m.fine = this.make(g, m.nearMat || m.mat, Math.min(m.items.length, 40)); this.last.x = 1e9; } else if (m) this.todo.push(m); return !!m; }
  update(cam, dir) {
    if (this.last.distanceToSquared(cam) < 25 && this.face.dot(dir) > 0.986) return;
    this.last.copy(cam); this.face.copy(dir);
    const l = Math.hypot(dir.x, dir.z) || 1, fx = dir.x / l, fz = dir.z / l;
    const rare = [];
    for (const m of this.list) {
      let a = 0, b = 0;
      const { mesh, fine, items, size } = m, cap = fine ? fine.instanceMatrix.count : 0, r2 = m.radius * m.radius;
      for (let k = 0; k < items.length; k++) {
        const t = items[k], dx = t.x - cam.x, dz = t.z - cam.z, d2 = dx * dx + dz * dz;
        if (d2 > t.reach * t.reach) continue;
        const f = dx * fx + dz * fz, d = Math.sqrt(d2);
        if (d > 150 + size && f < d * 0.45 - size && (d > 380 || f > -0.55 * d)) continue; // beside us, or too far back for the mirror
        const close = fine && t.close && d2 < r2 && f > -size && b < cap; if (!close && !mesh) { rare.push(t.rare); continue; }
        const to = close ? fine : mesh, n = close ? b++ : a++;
        to.instanceMatrix.array.set(t.m, n * 16); m.rgb[k].toArray(to.instanceColor.array, n * 3);
      }
      for (const [q, n] of [[mesh, a], [fine, b]]) if (q) {
        q.count = n; q.visible = n > 0;
        if (n) for (const [at, w] of [[q.instanceMatrix, 16], [q.instanceColor, 3]]) { at.clearUpdateRanges(); at.addUpdateRange(0, n * w); at.needsUpdate = true; }
      }
    }
    this.showRare(rare);
  }
  dispose() { this.bulk?.geometry.dispose(); for (const m of this.models.values()) { m.far.dispose(); m.mesh?.dispose(); if (!m.nearMat) m.fine?.geometry.dispose(); m.fine?.dispose(); } }
}
export { UP };
