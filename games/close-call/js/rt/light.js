// The top setting's light: for every pixel, rays go out into the real city. One looks for light coming from anywhere (neon, lit
// walls, open sky), one checks a street lamp or the sun, and smooth surfaces send one more for what they mirror. A few rays a pixel
// make a grainy picture, so results are gathered over many frames and smoothed along surfaces before the city is drawn with them.
import * as THREE from 'three';
import { light } from '../shade.js';
import { BROKEN } from '../film.js';
import { SPOT, TRACE } from './trace.js';
import { RayScene } from './scene.js';
import { Facts, U, flat, pass } from './view.js';


const COMMON = `
  in vec2 vUv; uniform highp sampler2D uG; uniform vec3 uRight, uUp, uAhead; uniform float uFrame;
  vec3 placeAt(vec2 uv, float z) { vec2 c = uv * 2.0 - 1.0; return uEye + (uAhead + uRight * c.x + uUp * c.y) * z; }
  float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  vec2 dice(vec2 p, float k, float turn) { return fract(vec2(grain(p + k * 17.3), grain(p.yx * 1.03 + 41.7 + k * 9.1)) + turn * vec2(0.61803399, 0.75487767)); }
  mat3 frameOf(vec3 n) { float s = n.z >= 0.0 ? 1.0 : -1.0, a = -1.0 / (s + n.z), b = n.x * n.y * a; return mat3(vec3(1.0 + s * n.x * n.x * a, s * b, -s * n.x), vec3(b, s + n.y * n.y * a, -n.y), n); }`;

const LOOK = `${TRACE} ${SPOT} ${COMMON}
  uniform vec4 uLamps[12]; uniform vec3 uLampCol[12]; uniform int uLampsOn;
  // The target is half as wide as the picture: every second pixel gets a ray, the others have their turn in the next frame, like the two colours of a chessboard.
  layout(location = 0) out vec4 oLight; layout(location = 1) out vec4 oSun;
  void main() {
    ivec2 at = ivec2(gl_FragCoord.xy); at.x = at.x * 2 + ((at.y + int(uFrame)) & 1); vec2 px = vec2(at) + 0.5; float turn = floor(uFrame * 0.5); vec4 g = texelFetch(uG, at, 0); oLight = vec4(0.0); oSun = vec4(1.0, 0.0, 0.0, 1.0); if (g.w <= 0.0 || g.w > 900.0) return;
    vec3 n = oct(g.xy), p = placeAt(px / vec2(textureSize(uG, 0)), g.w), v = normalize(p - uEye); int skip = g.z >= 3.5 ? 1 : g.z >= 1.5 ? 2 : 0; vec3 o = p + n * (0.012 + 0.0018 * g.w) - v * (0.004 + 0.0008 * g.w);
    // light from anywhere: one ray, more often straight out than along the surface
    vec2 r = dice(px, 0.0, turn); float a = r.x * 6.2831853, s = sqrt(r.y); vec3 d = normalize(frameOf(n) * vec3(cos(a) * s, sin(a) * s, sqrt(max(0.0, 1.0 - r.y))));
    float reach = 260.0; Hit h = shoot(o, d, reach, false, skip); vec3 L = spot(h, o, d, 4.5); float most = 4.5; L *= min(1.0, most / max(max(L.r, max(L.g, L.b)), 1e-4)); vec3 E = L * 3.14159265;
    // street lamps: pick one by how much it could give, ask whether anything stands in between
    if (uLampsOn > 0) {
      float w[12], sum = 0.0; for (int i = 0; i < 12; i++) { w[i] = 0.0; if (i >= uLampsOn) continue; vec3 to = uLamps[i].xyz - p; float d2 = dot(to, to), c = dot(n, to) / sqrt(d2), down = max(to.y / sqrt(d2), 0.0); w[i] = c > 0.0 && d2 < 3600.0 ? uLamps[i].w * c * down / (d2 + 4.0) : 0.0; sum += w[i]; }
      if (sum > 0.012) { /* less than this nobody can see */ float x = dice(px, 1.0, turn).x * sum; int k = 0; for (int i = 0; i < 12; i++) { k = i; x -= w[i]; if (x <= 0.0) break; } vec2 j = dice(px, 2.0, turn) - 0.5; vec3 to = uLamps[k].xyz + vec3(j.x, 0.0, j.y) * 0.7 - o; float l = length(to); Hit b = shoot(o, to / l, l - 0.9, true, skip); if (b.tri < 0) E += uLampCol[k] * sum; }
    }
    // the sun, for what lies beyond the sharp shadow maps
    if (uHour.x > 0.0 && g.w > 34.0 && dot(n, uSunW) > 0.0) { vec2 j = dice(px, 3.0, turn); float q = j.x * 6.2831853, m = sqrt(j.y) * 0.006; vec3 to = normalize(uSunW + frameOf(uSunW) * vec3(cos(q) * m, sin(q) * m, 0.0)); if (shoot(o, to, 700.0, true, skip).tri >= 0) oSun.x = 0.0; }
    oLight = vec4(E, h.tri < 0 ? reach : h.t);
  }`;

const GATHER = `precision highp float; ${COMMON.replace('uniform vec3 uRight', 'uniform vec3 uEye; uniform vec3 uRight')}
  uniform sampler2D uNew, uNewSun, uPast, uPastSun; uniform highp sampler2D uOldG; uniform mat4 uOldVP, uOwn; uniform vec3 uOldEye, uOldAhead; uniform float uKeep, uMost;
  layout(location = 0) out vec4 o; layout(location = 1) out vec4 oS;
  vec3 oct(vec2 e) { vec3 v = vec3(e, 1.0 - abs(e.x) - abs(e.y)); if (v.z < 0.0) v.xy = (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0); return normalize(v); }
  void main() {
    ivec2 at = ivec2(gl_FragCoord.xy); vec4 g = texelFetch(uG, at, 0), now, sun; if (g.w <= 0.0) { o = vec4(0.0); oS = vec4(1.0, 0.0, 0.0, 1.0); return; }
    vec3 p = placeAt(vUv, g.w), n = oct(g.xy);
    if (((at.x + at.y + int(uFrame)) & 1) == 0) { now = texelFetch(uNew, ivec2(at.x >> 1, at.y), 0); sun = texelFetch(uNewSun, ivec2(at.x >> 1, at.y), 0); }
    else { // not its turn: what the four pixels round it have just found, as far as they lie on the same surface
      ivec2 top = textureSize(uG, 0) - 1; float all = 0.0; now = sun = vec4(0.0);
      for (int i = 0; i < 4; i++) { ivec2 t = at + ivec2(i == 0 ? -1 : i == 1 ? 1 : 0, i == 2 ? -1 : i == 3 ? 1 : 0); if (any(lessThan(t, ivec2(0))) || any(greaterThan(t, top)) || t.x >> 1 > textureSize(uNew, 0).x - 1) continue; vec4 q = texelFetch(uG, t, 0);
        float w = q.w <= 0.0 ? 0.0 : exp(-abs(q.w - g.w) / (0.02 * g.w + 0.03)) * pow(max(dot(oct(q.xy), n), 0.0), 8.0) + 1e-4; ivec2 h = ivec2(t.x >> 1, t.y); now += texelFetch(uNew, h, 0) * w; sun += texelFetch(uNewSun, h, 0) * w; all += w; }
      if (all > 0.0) { now /= all; sun /= all; } else { now = vec4(0.0); sun = vec4(1.0, 0.0, 0.0, 1.0); } } vec4 q = vec4(p, 1.0); if (g.z >= 3.5) q = uOwn * q; vec4 c = uOldVP * q; vec2 u = c.xy / c.w * 0.5 + 0.5; float z = dot(q.xyz - uOldEye, uOldAhead);
    vec4 past = vec4(0.0), pastSun = vec4(0.0); float sum = 0.0; vec2 size = vec2(textureSize(uOldG, 0)), f = u * size - 0.5, b = floor(f); f -= b;
    if (uKeep > 0.5 && c.w > 0.0 && all(greaterThan(u, vec2(0.0))) && all(lessThan(u, vec2(1.0)))) for (int i = 0; i < 4; i++) {
      ivec2 t = ivec2(i & 1, i >> 1), k = clamp(ivec2(b) + t, ivec2(0), ivec2(size) - 1); vec4 old = texelFetch(uOldG, k, 0); float w = mix(1.0 - f.x, f.x, float(t.x)) * mix(1.0 - f.y, f.y, float(t.y));
      if (abs(old.w - z) > 0.03 * z + 0.06 || dot(oct(old.xy), n) < (g.z >= 1.5 ? 0.7 : 0.86)) continue; past += texelFetch(uPast, k, 0) * w; pastSun += texelFetch(uPastSun, k, 0) * w; sum += w; }
    float many = 0.0; if (sum > 0.02) { past /= sum; pastSun /= sum; many = past.a; } many = min(many + 1.0, g.z >= 1.5 && g.z < 3.5 ? 8.0 : uMost); float k = 1.0 / many;
    o = vec4(mix(past.rgb, now.rgb, k), many); oS = vec4(mix(pastSun.x, sun.x, max(k, 0.12)), now.a, 0.0, 1.0);
  }`;

const SMOOTH = `precision highp float; ${COMMON.replace('uniform vec3 uRight', 'uniform vec3 uEye; uniform vec3 uRight')} uniform sampler2D uNew, uNewSun; uniform float uStep;
  layout(location = 0) out vec4 o; layout(location = 1) out vec4 oS;
  vec3 oct(vec2 e) { vec3 v = vec3(e, 1.0 - abs(e.x) - abs(e.y)); if (v.z < 0.0) v.xy = (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0); return normalize(v); }
  void main() {
    ivec2 at = ivec2(gl_FragCoord.xy), top = textureSize(uG, 0) - 1; vec4 g = texelFetch(uG, at, 0), c = texelFetch(uNew, at, 0), s = texelFetch(uNewSun, at, 0); o = c; oS = s; if (g.w <= 0.0) return;
    vec3 n = oct(g.xy), p = placeAt(vUv, g.w); float sum = 1.0, sumS = 1.0, young = 1.0 - smoothstep(2.0, 20.0, c.a), wide = uStep * mix(1.0, 1.7, young), slack = 0.010 * g.w + 0.03; vec3 E = c.rgb; float S = s.x; float lc = dot(c.rgb, vec3(0.3, 0.6, 0.1));
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { if (x == 0 && y == 0) continue;
      ivec2 t = clamp(at + ivec2(round(vec2(x, y) * wide)), ivec2(0), top); vec4 q = texelFetch(uG, t, 0); if (q.w <= 0.0) continue; vec3 d = placeAt((vec2(t) + 0.5) / vec2(top + 1), q.w) - p; vec4 e = texelFetch(uNew, t, 0);
      float w = (x == 0 || y == 0 ? 0.66 : 0.44) * exp(-abs(dot(d, n)) / slack * 2.0) * pow(max(dot(oct(q.xy), n), 0.0), 24.0), l = dot(e.rgb, vec3(0.3, 0.6, 0.1)); float we = w * exp(-abs(l - lc) / (0.30 + 1.6 * young + 0.5 * lc));
      E += e.rgb * we; sum += we; float ws = w * (uStep < 2.5 ? 1.0 : 0.0); S += texelFetch(uNewSun, t, 0).x * ws; sumS += ws; }
    o = vec4(E / sum, c.a); oS = vec4(S / sumS, s.yzw);
  }`;

const MIRROR = `${TRACE} ${SPOT} ${COMMON} out vec4 o;
  void main() {
    vec4 g = texelFetch(uG, ivec2(gl_FragCoord.xy), 0); o = vec4(0.0); if (g.w <= 0.0 || g.w > 700.0) return; float gl = g.z >= 3.5 ? g.z - 4.0 : g.z >= 1.5 ? g.z - 2.0 : g.z; if (gl < 0.24) return;
    vec3 n = oct(g.xy), p = placeAt(vUv, g.w), v = normalize(p - uEye); int skip = g.z >= 3.5 ? 1 : g.z >= 1.5 ? 2 : 0; if (dot(n, v) > -0.02) n = normalize(n - v * (dot(n, v) + 0.03));
    float rough = (1.0 - gl) * 0.9; rough *= rough; vec2 r = dice(gl_FragCoord.xy, 5.0, uFrame); float a = r.x * 6.2831853, t2 = rough * rough * r.y / max(1.0 - r.y, 0.08), c = 1.0 / sqrt(1.0 + t2), s = sqrt(max(0.0, 1.0 - c * c)); vec3 m = frameOf(n) * vec3(cos(a) * s, sin(a) * s, c), d = reflect(v, m); if (dot(d, n) < 0.004) d = normalize(d + n * (0.01 - dot(d, n)));
    vec3 q = p + n * (0.012 + 0.0016 * g.w); Hit h = shoot(q, d, 900.0, false, skip); vec3 L = min(spot(h, q, d, rough * 6.0), vec3(12.0)); o = vec4(L, h.tri < 0 ? 900.0 : h.t);
  }`;
const POLISH = `precision highp float; ${COMMON.replace('uniform vec3 uRight', 'uniform vec3 uEye; uniform vec3 uRight')} uniform sampler2D uNew, uPast; uniform highp sampler2D uOldG; uniform mat4 uOldVP, uOwn; uniform vec3 uOldEye, uOldAhead; uniform float uKeep; out vec4 o;
  vec3 oct(vec2 e) { vec3 v = vec3(e, 1.0 - abs(e.x) - abs(e.y)); if (v.z < 0.0) v.xy = (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0); return normalize(v); }
  float shine(float z) { return z >= 3.5 ? z - 4.0 : z >= 1.5 ? z - 2.0 : z; }
  void main() {
    ivec2 at = ivec2(gl_FragCoord.xy), top = textureSize(uG, 0) - 1; vec4 g = texelFetch(uG, at, 0), c = texelFetch(uNew, at, 0); o = vec4(0.0); if (g.w <= 0.0 || c.a <= 0.0) return; float gl = shine(g.z), rough = 1.0 - gl; vec3 n = oct(g.xy), p = placeAt(vUv, g.w);
    // neighbours on the same surface saw nearly the same thing: the rougher it is and the farther the mirrored thing, the more of them count
    float wide = clamp(rough * 9.0 * c.a / (c.a + g.w * 0.25) , 0.0, 3.2) + 0.9, sum = 1.0; vec3 L = c.rgb, lo = c.rgb, hi = c.rgb; float turn = grain(gl_FragCoord.xy + uFrame) * 6.283; L /= 1.0 + max(L.r, max(L.g, L.b)) * 0.3; sum = 1.0 / (1.0 + max(c.r, max(c.g, c.b)) * 0.3); L = c.rgb * sum;
    for (int i = 0; i < 8; i++) { float a = turn + float(i) * 2.39996, r = sqrt((float(i) + 0.7) / 8.0) * wide * 1.6; ivec2 t = clamp(at + ivec2(round(vec2(cos(a), sin(a)) * r)), ivec2(0), top); vec4 q = texelFetch(uG, t, 0), e = texelFetch(uNew, t, 0); if (q.w <= 0.0 || e.a <= 0.0) continue; vec3 d = placeAt((vec2(t) + 0.5) / vec2(top + 1), q.w) - p;
      lo = min(lo, e.rgb); hi = max(hi, e.rgb); float w = exp(-abs(dot(d, n)) / (0.008 * g.w + 0.02)) * pow(max(dot(oct(q.xy), n), 0.0), 60.0) * step(abs(shine(q.z) - gl), 0.2) / (1.0 + max(e.r, max(e.g, e.b)) * 0.3); L += e.rgb * w; sum += w; }
    L /= sum; float keep = 0.0;
    if (uKeep > 0.5) { // where the mirrored thing was in the last picture: as far behind the surface as it is in front
      vec3 v = normalize(p - uEye); vec4 q = vec4(p + v * c.a * step(0.86, gl), 1.0); if (g.z >= 3.5) q = uOwn * vec4(p, 1.0); vec4 k = uOldVP * q; vec2 u = k.xy / k.w * 0.5 + 0.5; if (k.w > 0.0 && all(greaterThan(u, vec2(0.002))) && all(lessThan(u, vec2(0.998)))) { vec4 old = textureLod(uPast, u, 0.0); if (old.a > 0.0) { vec3 mid = (lo + hi) * 0.5, half_ = (hi - lo) * 0.65 + 0.02; keep = 0.86; L = mix(L, clamp(old.rgb, mid - half_, mid + half_), keep); } } }
    o = vec4(L, 1.0);
  }`;

export class RayLight {
  /** Needs textures of real numbers to draw into: every desktop graphics chip of the last ten years has them. */
  static runsOn(renderer) { return renderer.extensions.has('EXT_color_buffer_float') && renderer.capabilities.maxTextureSize >= 4096 && typeof Worker === 'function'; }
  constructor(renderer, world, { share = 0.5, most = 1.0e6 } = {}) {
    world.tGroup.userData.fleet = 'cars'; // lamps light the road by rays near you; the glow painted under them takes over farther off
    world.pools.m.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= uLK.x > 1.5 ? smoothstep(70.0, 125.0, vFogDepth) : 1.0;'); };
    this.r = renderer; this.w = world; this.scene = world.scene; this.share = share; this.most = most; this.rays = new RayScene(renderer, world); this.frame = 0;
    const R = this.rays.uniforms, V = { uEye: U(new THREE.Vector3()), uRight: U(new THREE.Vector3()), uUp: U(new THREE.Vector3()), uAhead: U(new THREE.Vector3()), uFrame: U(0), uG: U() };
    const O = { uOldG: U(), uOldVP: U(new THREE.Matrix4()), uOldEye: U(new THREE.Vector3()), uOldAhead: U(new THREE.Vector3()), uOwn: U(new THREE.Matrix4()), uKeep: U(0) };
    const spotU = { uSunW: light.uSunW, uSide: light.uSide, uHour: light.uHour, uSkyMap: light.uSkyMap, uAir: light.uAir, uAirSun: light.uAirSun, uShadow: light.uShadow, uShadowM: light.uShadowM, uShadowK: light.uShadowK, uShadowS: light.uShadowS, uShadowT: light.uShadowT, uSunLight: U(new THREE.Vector3()), uSkyUp: U(new THREE.Vector3()), uSkyDown: U(new THREE.Vector3()), uFar: U(930), uOld: U(), uOldOn: U(0) };
    this.V = V; this.O = O; this.spotU = spotU; this.lampU = { uLamps: U(Array.from({ length: 12 }, () => new THREE.Vector4())), uLampCol: U(Array.from({ length: 12 }, () => new THREE.Vector3())), uLampsOn: U(0) };
    this.look = pass({ ...R, ...V, ...O, ...spotU, ...this.lampU }, LOOK); this.mirror = pass({ ...R, ...V, ...O, ...spotU }, MIRROR);
    this.gather = pass({ ...V, ...O, uNew: U(), uNewSun: U(), uPast: U(), uPastSun: U(), uMost: U(28) }, GATHER);
    this.smooth = pass({ ...V, uNew: U(), uNewSun: U(), uStep: U(1) }, SMOOTH); this.polish = pass({ ...V, ...O, uNew: U(), uPast: U() }, POLISH);
    this.facts = new Facts(world);
    this.oldVP = new THREE.Matrix4(); this.vp = new THREE.Matrix4(); this.oldCar = new THREE.Matrix4(); this.size = new THREE.Vector2(); this.eye = new THREE.Vector3(1e9, 0, 0);
  }
  resize(w, h) {
    const k = Math.min(this.share, Math.sqrt(this.most / (w * h))), W = Math.max(16, Math.round(w * k)), H = Math.max(16, Math.round(h * k)); light.uLK.value.z = 1 / w; light.uLK.value.w = 1 / h;
    if (this.W === W && this.H === H) return; this.W = W; this.H = H;
    const rt = this.make = (n, type = THREE.HalfFloatType, depth = false, filter = THREE.NearestFilter) => new THREE.WebGLRenderTarget(W, H, { count: n, type, depthBuffer: depth, minFilter: filter, magFilter: filter, generateMipmaps: false }), half = () => new THREE.WebGLRenderTarget((W + 1) >> 1, H, { count: 2, type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
    // Another number of rays while driving: what was gathered so far is still good, though its pixels are of another size. See renew().
    if (this.g) { for (const t of [this.raw, ...this.tmp, this.rawR]) t.dispose(); this.raw = half(); this.tmp = [0, 1].map(() => rt(2, THREE.HalfFloatType, false, THREE.LinearFilter)); this.rawR = rt(1); return; }
    this.g = [rt(1, THREE.FloatType, true), rt(1, THREE.FloatType, true)]; this.raw = half(); this.acc = [rt(2), rt(2)]; this.tmp = [rt(2, THREE.HalfFloatType, false, THREE.LinearFilter), rt(2, THREE.HalfFloatType, false, THREE.LinearFilter)]; this.rawR = rt(1); this.mir = [rt(1, THREE.HalfFloatType, false, THREE.LinearFilter), rt(1, THREE.HalfFloatType, false, THREE.LinearFilter)];
    this.old = rt(1, THREE.HalfFloatType, false, THREE.LinearFilter); this.keep = false;
  }
  /** Shoot at fewer points, or at all of them again: share of what the setting asks for. */
  shoot(share) { this.most = (this.all ||= this.most) * share; }
  /** The buffers this frame fills, in today's size. The ones of the last frame are only read, and may still have the old one. */
  renew(cur) { const { W, make: rt } = this, one = (list, ...how) => { if (list[cur].width === W && list[cur].height === this.H) return; list[cur].dispose(); list[cur] = rt(...how); }, soft = [THREE.HalfFloatType, false, THREE.LinearFilter]; one(this.g, 1, THREE.FloatType, true); one(this.acc, 2); one(this.mir, 1, ...soft); }
  dispose() { for (const t of [...(this.g || []), this.raw, ...(this.acc || []), ...(this.tmp || []), this.rawR, ...(this.mir || []), this.old]) t?.dispose(); }
  run(p, target) { this.r.setRenderTarget(target); this.r.render(p.s, flat); }
  /** Before the picture is drawn. cam: the camera; car: the player's. */
  update(cam, car) {
    const { r, scene, V, O } = this; if (this.picture) this.size.set(this.picture.width, this.picture.height); else r.getDrawingBufferSize(this.size); this.resize(this.size.x, this.size.y); this.rays.update(car, cam.position);
    const K = light.uLK.value; if (this.rays.broken || !this.rays.count) { K.x = 0; K.y = 0; this.keep = false; return; }
    this.frame++; const cur = this.frame & 1, old = 1 - cur; this.renew(cur); const G = this.g[cur], was = r.getRenderTarget(), tone = r.toneMapping, auto = r.autoClear; K.x = 0; K.y = 0;
    const jump = this.eye.distanceTo(cam.position) > 25; this.eye.copy(cam.position); if (jump) this.keep = false;
    // 1. what each pixel shows
    this.facts.draw(r, cam, G); r.autoClear = false; r.toneMapping = THREE.NoToneMapping;
    // 2. the camera, now and before
    const t = Math.tan((cam.fov * Math.PI) / 360) / cam.zoom, e = cam.matrixWorld.elements; V.uEye.value.setFromMatrixPosition(cam.matrixWorld); V.uRight.value.set(e[0], e[1], e[2]).multiplyScalar(t * cam.aspect); V.uUp.value.set(e[4], e[5], e[6]).multiplyScalar(t); V.uAhead.value.set(-e[8], -e[9], -e[10]); V.uFrame.value = this.frame % 512; V.uG.value = G.texture;
    if (cam.view?.enabled) { const v = cam.view, sx = v.width / v.fullWidth, sy = v.height / v.fullHeight, ox = (2 * (v.offsetX + v.width / 2)) / v.fullWidth - 1, oy = 1 - (2 * (v.offsetY + v.height / 2)) / v.fullHeight; V.uAhead.value.addScaledVector(V.uRight.value, ox).addScaledVector(V.uUp.value, oy); V.uRight.value.multiplyScalar(sx); V.uUp.value.multiplyScalar(sy); }
    this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); O.uOldG.value = this.g[old].texture; O.uOldVP.value.copy(this.oldVP); O.uKeep.value = this.keep ? 1 : 0; if (car) O.uOwn.value.copy(car.matrixWorld).invert().premultiply(this.oldCar);
    const S2 = this.spotU, d = this.w.dirLight, hemi = this.w.hemi; S2.uSunLight.value.set(d.color.r, d.color.g, d.color.b).multiplyScalar(d.intensity); S2.uSkyUp.value.set(hemi.color.r, hemi.color.g, hemi.color.b).multiplyScalar(hemi.intensity); S2.uSkyDown.value.set(hemi.groundColor.r, hemi.groundColor.g, hemi.groundColor.b).multiplyScalar(hemi.intensity); S2.uFar.value = scene.fog.far; S2.uOld.value = this.old.texture; S2.uOldOn.value = this.keep && this.hasOld ? 1 : 0;
    const L = this.lampU; this.streetLamps(cam, L);
    // 3. rays, gathering, smoothing
    this.run(this.look, this.raw); const a = this.gather.u; a.uNew.value = this.raw.textures[0]; a.uNewSun.value = this.raw.textures[1]; a.uPast.value = this.acc[old].textures[0]; a.uPastSun.value = this.acc[old].textures[1]; this.run(this.gather, this.acc[cur]);
    let from = this.acc[cur]; [1, 2, 4, 8].forEach((step, i) => { const s = this.smooth.u, to = this.tmp[i & 1]; s.uNew.value = from.textures[0]; s.uNewSun.value = from.textures[1]; s.uStep.value = step; this.run(this.smooth, to); from = to; });
    this.run(this.mirror, this.rawR); const m = this.polish.u; m.uNew.value = this.rawR.texture; m.uPast.value = this.mir[old].texture; this.run(this.polish, this.mir[cur]);
    light.uLB.value = from.textures[0]; light.uLS.value = from.textures[1]; light.uLR.value = this.mir[cur].texture; light.uLG.value = G.texture; K.x = 2; K.y = 1;
    this.oldVP.copy(this.vp); O.uOldEye.value.copy(V.uEye.value); O.uOldAhead.value.copy(this.ahead0 ||= new THREE.Vector3()); this.keep = true; if (car) this.oldCar.copy(car.matrixWorld);
    this.next = { eye: V.uEye.value.clone(), ahead: new THREE.Vector3(-e[8], -e[9], -e[10]) };
    r.autoClear = auto; r.toneMapping = tone; r.setRenderTarget(was);
  }
  /** The nearest twelve street lamps, wherever they stand. Farther ones keep the glow painted on the road. */
  streetLamps(cam, L) {
    const { heads, map, lampStrength } = this.w, near = [], b = heads.m.geometry.boundingBox || (heads.m.geometry.computeBoundingBox(), heads.m.geometry.boundingBox), hx = (b.min.x + b.max.x) / 2, hy = b.min.y - 0.05, hz = (b.min.z + b.max.z) / 2, a = heads.source, fx = this.V.uAhead.value.x * 16, fz = this.V.uAhead.value.z * 16, e = cam.position;
    if (lampStrength > 0.13) for (let s = 0; s < heads.used.length; s++) for (let i = 0; i < heads.used[s]; i++) { const o = (s * heads.per + i) * 16, x = a[o] * hx + a[o + 4] * hy + a[o + 8] * hz + a[o + 12], y = a[o + 1] * hx + a[o + 5] * hy + a[o + 9] * hz + a[o + 13], z = a[o + 2] * hx + a[o + 6] * hy + a[o + 10] * hz + a[o + 14], d = Math.hypot(x - e.x - fx, z - e.z - fz); if (d < 130) near.push([d, x, y, z, s * 97 + i]); }
    near.sort((p, q) => p[0] - q[0]); const n = Math.min(12, near.length), edge = near.length > 12 ? near[12][0] : 130; this.lampEdge = edge; L.uLampsOn.value = n;
    for (let i = 0; i < n; i++) { const [d, x, y, z] = near[i]; L.uLamps.value[i].set(x, y, z, 1.7 * map.lamps.power * lampStrength * Math.min(1, Math.max(0, (edge - d) / 22))); const c = (this._c ||= new THREE.Color()).setHex(map.lamps.color); L.uLampCol.value[i].set(c.r, c.g, c.b); }
  }
  /** After the picture is drawn: keep it, small, for the next frame's rays. texture: the picture in light, before the film curve. */
  remember(texture) { if (!this.next || !light.uLK.value.x) return;
 this.copy ||= pass({ t: U() }, 'precision highp float; in vec2 vUv; uniform sampler2D t; out vec4 o; ' + BROKEN + 'void main(){ vec4 c = texture(t, vUv); o = vec4(broken(c) ? vec3(0.0) : min(c.rgb, vec3(60.0)), 1.0); }'); const was = this.r.getRenderTarget(); this.copy.u.t.value = texture; this.run(this.copy, this.old); this.r.setRenderTarget(was); this.hasOld = true; this.O.uOldEye.value.copy(this.next.eye); this.O.uOldAhead.value.copy(this.next.ahead); }
  /** The picture is done: other cameras (the mirror, the sky picture) must not read what this one saw. */
  off() { light.uLK.value.x = light.uLK.value.y = 0; }
}
