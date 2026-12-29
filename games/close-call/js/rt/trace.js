// GLSL: how a ray finds what it hits, and how that spot is lit.
import { AIR, SHADOW, SKY_AT } from '../shade.js';

export const TRACE = `
  precision highp float; precision highp int; precision highp sampler2DArray; precision highp usampler2D; precision highp sampler2DShadow;
  uniform highp sampler2D uNodes; uniform highp usampler2D uTris; uniform int uTop, uCars; uniform float uCarsOn;
  struct Hit { float t; int tri; vec2 b; int car; };
  vec4 nd(int i) { return texelFetch(uNodes, ivec2(i & 2047, i >> 11), 0); }
  uvec4 tr(int i) { return texelFetch(uTris, ivec2(i & 2047, i >> 11), 0); }
  /** Search one tree. first: stop at anything in the way. */
  void walk(int root, vec3 o, vec3 d, inout Hit h, bool first, int car) {
    vec3 inv = 1.0 / (abs(d) + 1e-9) * vec3(d.x < 0.0 ? -1.0 : 1.0, d.y < 0.0 ? -1.0 : 1.0, d.z < 0.0 ? -1.0 : 1.0); int stack[30]; int sp = 0, n = root;
    for (int guard = 0; guard < 420; guard++) {
      if (n >= 0) {
        int q = n * 4; vec4 a = nd(q), b = nd(q + 1), c = nd(q + 2), e = nd(q + 3);
        vec3 u = (a.xyz - o) * inv, v = (b.xyz - o) * inv, lo = min(u, v), hi = max(u, v); float n0 = max(max(lo.x, lo.y), max(lo.z, 0.0)), f0 = min(min(hi.x, hi.y), min(hi.z, h.t));
        u = (c.xyz - o) * inv; v = (e.xyz - o) * inv; lo = min(u, v); hi = max(u, v); float n1 = max(max(lo.x, lo.y), max(lo.z, 0.0)), f1 = min(min(hi.x, hi.y), min(hi.z, h.t));
        bool h0 = n0 <= f0, h1 = n1 <= f1; int l0 = int(a.w), l1 = int(b.w);
        if (h0 && h1) { bool near0 = n0 <= n1; if (sp < 30) stack[sp++] = near0 ? l1 : l0; n = near0 ? l0 : l1; continue; }
        if (h0) { n = l0; continue; } if (h1) { n = l1; continue; }
      } else {
        int m = -n, s = m >> 3, k = m & 7;
        for (int i = 0; i < k; i++) {
          int q = (s + i) * 4; vec3 p = uintBitsToFloat(tr(q).xyz), e1 = uintBitsToFloat(tr(q + 1).xyz), e2 = uintBitsToFloat(tr(q + 2).xyz), pv = cross(d, e2); float det = dot(e1, pv);
          if (abs(det) < 1e-11) continue; float inv1 = 1.0 / det; vec3 tv = o - p; float bu = dot(tv, pv) * inv1; if (bu < 0.0 || bu > 1.0) continue; vec3 qv = cross(tv, e1); float bv = dot(d, qv) * inv1; if (bv < 0.0 || bu + bv > 1.0) continue;
          float t = dot(e2, qv) * inv1; if (t > 1e-4 && t < h.t) { if (car < 0 && t < 0.6 && det < 0.0) continue; h.t = t; h.tri = s + i; h.b = vec2(bu, bv); h.car = car; if (first) return; }
        }
      }
      if (sp == 0) return; n = stack[--sp];
    }
  }
  /** skip: 0 none, 1 leave out the player's own car, 2 leave out cars closer than a metre (the ray starts on one). */
  Hit shoot(vec3 o, vec3 d, float far, bool first, int skip) {
    Hit h = Hit(far, -1, vec2(0.0), -1);
    if (uCarsOn > 0.5) { // the cars: a small tree whose leaves are cars, each searched in its own space
      vec3 inv = 1.0 / (abs(d) + 1e-9) * vec3(d.x < 0.0 ? -1.0 : 1.0, d.y < 0.0 ? -1.0 : 1.0, d.z < 0.0 ? -1.0 : 1.0); int stack[12]; int sp = 0, n = 0;
      for (int guard = 0; guard < 80; guard++) {
        if (n >= 1000) {
          int q = uCars * 4 + 256 + (n - 1000) * 4; vec4 a = nd(q), b = nd(q + 1), c = nd(q + 2), e = nd(q + 3);
          if (!(skip == 1 && e.z > 0.5)) { vec4 p = vec4(o, 1.0); vec3 lo = vec3(dot(a, p), dot(b, p), dot(c, p)), ld = vec3(dot(a.xyz, d), dot(b.xyz, d), dot(c.xyz, d)); Hit was = h; walk(int(e.x), lo, ld, h, first, n - 1000); if (skip == 2 && h.car == n - 1000 && h.t < 1.0) h = was; if (first && h.tri >= 0) return h; }
        } else if (n >= 0) {
          int q = (uCars + n) * 4; vec4 a = nd(q), b = nd(q + 1), c = nd(q + 2), e = nd(q + 3);
          vec3 u = (a.xyz - o) * inv, v = (b.xyz - o) * inv, lo = min(u, v), hi = max(u, v); bool h0 = max(max(lo.x, lo.y), max(lo.z, 0.0)) <= min(min(hi.x, hi.y), min(hi.z, h.t));
          u = (c.xyz - o) * inv; v = (e.xyz - o) * inv; lo = min(u, v); hi = max(u, v); bool h1 = max(max(lo.x, lo.y), max(lo.z, 0.0)) <= min(min(hi.x, hi.y), min(hi.z, h.t));
          if (h0 && h1) { if (sp < 12) stack[sp++] = int(b.w); n = int(a.w); continue; } if (h0) { n = int(a.w); continue; } if (h1) { n = int(b.w); continue; }
        }
        if (sp == 0) break; n = stack[--sp];
      }
    }
    walk(uTop, o, d, h, first, -1);
    return h;
  }`;

/** How a spot a ray found looks from where the ray came from. Needs TRACE. */
export const SPOT = `
  uniform vec3 uSunW, uSide, uSunLight, uSkyUp, uSkyDown; uniform vec4 uHour; uniform float uFar; uniform vec3 uEye;
  ${SKY_AT} ${AIR} ${SHADOW}
  uniform highp sampler2D uOldG; uniform sampler2D uOld; uniform mat4 uOldVP; uniform vec3 uOldEye, uOldAhead; uniform float uOldOn;
  float hs(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 91.7); }
  /** The last picture, where it happens to show this very spot: it has all the detail the triangles here leave out. */
  vec4 seen(vec3 p) {
    if (uOldOn < 0.5) return vec4(0.0);
    vec4 c = uOldVP * vec4(p, 1.0); if (c.w < 0.3) return vec4(0.0); vec2 u = c.xy / c.w * 0.5 + 0.5; vec2 e = min(u, 1.0 - u); if (min(e.x, e.y) < 0.004) return vec4(0.0);
    float z = texelFetch(uOldG, ivec2(u * vec2(textureSize(uOldG, 0))), 0).w, at = dot(p - uOldEye, uOldAhead); float ok = 1.0 - smoothstep(0.010, 0.022, abs(z - at) / max(at, 1.0));
    return vec4(min(textureLod(uOld, u, 0.0).rgb, vec3(24.0)), ok * smoothstep(0.004, 0.05, min(e.x, e.y)));
  }
  vec3 oct(vec2 e) { vec3 v = vec3(e, 1.0 - abs(e.x) - abs(e.y)); if (v.z < 0.0) v.xy = (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0); return normalize(v); }
  vec3 spot(Hit h, vec3 o, vec3 d, float cone) {
    if (h.tri < 0) return skyAt(normalize(vec3(d.x, max(d.y, 0.0), d.z)), cone) * (d.y < -0.02 ? 0.35 : 1.0);
    vec3 p = o + d * h.t; int q = h.tri * 4; uvec4 A = tr(q), B = tr(q + 1), C = tr(q + 2), D = tr(q + 3); vec3 e1 = uintBitsToFloat(B.xyz), e2 = uintBitsToFloat(C.xyz), n = normalize(cross(e1, e2)); vec3 paint = vec3(1.0);
    if (h.car >= 0) { int k = uCars * 4 + 256 + h.car * 4; mat3 inv = mat3(nd(k).xyz, nd(k + 1).xyz, nd(k + 2).xyz); n = normalize(inv * n); float c = nd(k + 3).y; paint = vec3(mod(c, 256.0), mod(floor(c / 256.0), 256.0), floor(c / 65536.0)) / 255.0; }
    bool back = dot(n, d) > 0.0; if (back) n = -n;
    vec4 own = seen(p); vec3 L; float kindF = float(A.w >> 24u); int kind = int(kindF); vec3 col = pow(vec3(float(A.w & 255u), float((A.w >> 8u) & 255u), float((A.w >> 16u) & 255u)) / 255.0, vec3(2.2)); float open = float((D.y >> 8u) & 255u) / 255.0, eve = uHour.z;
    if (own.a < 0.99) {
      if (kind == 201 && h.car >= 0 && min(col.r, min(col.g, col.b)) > 0.8) col *= paint * paint;
      float sun = max(dot(n, uSunW), 0.0); sun = sun > 0.0 ? sun * sunShade(p, n) : 0.0;
      vec3 sky = mix(uSkyDown, uSkyUp, 0.5 + 0.5 * n.y) * (0.35 + 0.65 * open) + uSide * pow(max(0.5 + 0.5 * dot(n, normalize(vec3(uSunW.x, 0.25, uSunW.z))), 0.0), 2.0);
      L = col * 0.3183 * (uSunLight * sun + sky);
      if (kind == 254) L = col * float((D.y >> 16u) & 255u) / 32.0;
      else if (kind == 14) L += col * mix(0.25, 5.0, eve); else if (kind == 15) L += col * mix(0.22, 3.4, eve); else if (kind == 16) L += col * mix(0.10, 0.95, eve); else if (kind == 22) L += col * eve;
      else if (kind == 8 || kind == 9) {
        vec2 uv = uintBitsToFloat(uvec2(B.w, C.w)) + unpackHalf2x16(D.x) * h.b.x + unpackHalf2x16(D.z) * h.b.y; float seed = float(D.y & 255u) / 255.0; vec2 cell = floor(uv); float a = hs(cell + seed * 57.0), b = hs(cell.yx * 1.7 + seed * 31.0 + 4.0), c = hs(cell + 19.0 + seed * 13.0);
        vec3 lamp = mix(vec3(1.0, 0.63, 0.30), b > 0.86 ? vec3(0.45, 0.65, 1.0) : vec3(1.0, 0.80, 0.56), b); vec3 r = reflect(d, n); float f = 0.10 + 0.9 * pow(max(1.0 - abs(dot(d, n)), 0.0), 5.0);
        L = skyAt(normalize(vec3(r.x, abs(r.y), r.z)), 3.0) * f + (kind == 8 ? lamp * step(0.42, a) * mix(0.55, 1.0, c) * 0.55 * eve : vec3(0.0));
      } else if (kind == 201 || kind == 7) { vec3 r = reflect(d, n); L += skyAt(normalize(vec3(r.x, abs(r.y), r.z)), 3.0) * (kind == 7 ? 0.7 : 0.05 + 0.5 * pow(max(1.0 - abs(dot(d, n)), 0.0), 5.0)); }
      L = mix(L, own.rgb, own.a);
    } else L = own.rgb;
    return mix(L, airColour(d * h.t), hazeOver(d * h.t, o.y, uFar) * uAir.w);
  }`;
