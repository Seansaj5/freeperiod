// Draws Port Omar: ground, roads, buildings, walk-in places, props, sky, sea and the day and night cycle.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { getCity, landSd, CURB } from '../shared/city.js';
import { DAY } from '../shared/rules.js';
import { propGeo, UMBRELLA_COLS, CONT_COLS } from './props.js';
import { vmat } from './models.js';
import { setCarLook, setCarEnv } from './carmodels.js';

const PAL = [
  [0xb5674a, 0xc9a27a, 0x9aa0a8, 0xd8c9a8, 0x7d8a99, 0xa8553e, 0xe0d6c4, 0x6f7f8a],   // midtown
  [0x5a6b7d, 0x3f4f63, 0x7b8da0, 0x2e3a4a, 0x8fa3b5, 0x4a5c70],                       // downtown
  [0xf7e3c4, 0xfff1dc, 0xbfe8e0, 0xffd9a8, 0xe9f2f5, 0xf6c9a0, 0xcfe9c8, 0xffffff],   // strip
  [0xf2ead8, 0xe8dcc0, 0xd9c9a8, 0xf7f3ea, 0xcfd8dc, 0xe6cfa9],                       // hills
  [0x7a828c, 0x8c8478, 0x5f6b77, 0x9a8f7f, 0x6d7a6a],                                 // industrial
  [0x6a7888, 0x8c7f70, 0x556270, 0x9a9488, 0x7a8a7a],                                 // docks
  [0], [0xf2f4f6, 0x4a5a78, 0xe0b23a],                                                // (park), landmarks
];
const STYLE = [0, 1, 2, 3, 4, 4, 0, 0];
const GROUND = { grass: 0x4f7d3c, lawn: 0x5d8f45, asphalt: 0x3b3e44, concrete: 0x8d9096, plaza: 0xbcb6a8, pool: 0x3fc3e0 };
// what each surface is made of, for the ground shader
const K = { plain: 0, asphalt: 1, walk: 2, grass: 3, sand: 4, plaza: 5, pool: 6, concrete: 7, floor: 8, wall: 9, paint: 10, kerb: 11, furn: 12 };
const GKIND = { grass: K.grass, lawn: K.grass, asphalt: K.asphalt, concrete: K.concrete, plaza: K.plaza, pool: K.pool };
const SLAB = { midtown: 0xa9acb0, downtown: 0xb4b7bb, strip: 0xd8cdb8, hills: 0xb9b6ab, industrial: 0x8f9296, docks: 0x8f9296, park: 0xa9acb0 };
const POI_WALL = { store: 0xe8e0d0, guns: 0x5f665a, respray: 0x4f7fa8, safehouse: 0xc9b89a, pawn: 0xb89a5a, jewel: 0xf2ede4, bank: 0xd9d4c8, warehouse: 0x7a828c, dealer: 0xe8e0d0 };
const POI_FLOOR = { store: 0xd8d8d0, guns: 0x4a4f4a, respray: 0x55585e, safehouse: 0x9a7a55, pawn: 0x7a6a50, jewel: 0xe8e2d6, bank: 0xcfc8b8, warehouse: 0x6a6d72 };
const BOXC = { counter: 0x6a4a2e, shelf: 0x8b9099, case: 0x9fd8e8, cart: 0xc9a23a, crate: 0x9a7a4a, safe: 0x3a3f4a, bed: 0x4a6fa8, board: 0x2f4a3a, booth: 0xe8e0d0, bench: 0x6a4a2e, term: 0x2ad4a0 };
const SIGNC = [['#1b1d22', '#ffffff'], ['#e23d2e', '#ffffff'], ['#1b1d22', '#ffb53d'], ['#2f7fd6', '#ffffff'], ['#1d7a4a', '#eafff2'], ['#d9a02c', '#1b1d22'], ['#101820', '#7fe9ff'], ['#1d2f55', '#f2d98a'], ['#3a3f4a', '#ffb53d'], ['#b81f24', '#ffffff'], ['#ffffff', '#d92b2b'], ['#1d2f55', '#ffffff'], ['#1b1d22', '#ffd23d']];

class Quads {
  constructor(kind = 0) { this.p = []; this.c = []; this.k = []; this.col = new THREE.Color(); this.kind = kind; }
  tri(a, b, c, hex) { this.col.setHex(hex); const { r, g, b: bl } = this.col; for (const v of [a, b, c]) { this.p.push(v[0], v[1], v[2]); this.c.push(r, g, bl); this.k.push(this.kind); } }
  quad(a, b, c, d, hex) { this.tri(a, b, c, hex); this.tri(a, c, d, hex); }
  flat(x0, z0, x1, z1, y, hex) { this.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], hex); }
  box(x0, z0, x1, z1, y0, y1, hex, top = true) {
    if (top) this.flat(x0, z0, x1, z1, y1, hex);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex); this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], hex);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex); this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex);
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aKind', new THREE.Float32BufferAttribute(this.k, 1)); g.computeVertexNormals();
    return new THREE.Mesh(g, mat || vmat());
  }
}
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const mix = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- shader pieces
const NOISE = `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ return vn(p) * 0.55 + vn(p * 2.13 + 7.1) * 0.3 + vn(p * 4.7 + 3.3) * 0.15; }
float box2(vec2 p, vec2 lo, vec2 hi, vec2 w){ vec2 a = smoothstep(lo - w, lo + w, p) * (1.0 - smoothstep(hi - w, hi + w, p)); return a.x * a.y; }
float line1(float x, float c, float hw, float w){ return 1.0 - smoothstep(hw - w, hw + w, abs(x - c)); }
#ifdef OS6_LOW
  #define dvn(p) 0.5
  #define dfbm(p) 0.5
#else
  #define dvn(p) vn(p)
  #define dfbm(p) fbm(p)
#endif
`;
// roads, pavements, grass, sand, floors: flat colours given grain, joints, cracks and wear
const GROUND_GLSL = `
{
  vec2 p = vWp.xz; float k = floor(vKind + 0.5), px = max(fwidth(p.x), fwidth(p.y)), up = step(0.5, vOn.y);
  float near = 1.0 - smoothstep(0.03, 0.2, px), mid = 1.0 - smoothstep(0.2, 1.2, px);
  vec3 c = diffuseColor.rgb;
  if (k == 1.0 || k == 10.0) {
    vec3 road = k == 1.0 ? c : vec3(0.066, 0.07, 0.078);
    float big = dfbm(p * 0.07), med = dfbm(p * 0.45 + 11.0);
    road *= 0.8 + 0.32 * big + 0.14 * (med - 0.5) * mid;
    road *= 1.0 + ((dvn(p * 9.0) - 0.5) * 0.14 + (dvn(p * 33.0) - 0.5) * 0.22) * near;
    float cr = abs(dvn(p * 0.22 + 3.7) - 0.5); road *= 1.0 - 0.32 * (1.0 - smoothstep(0.0, 0.012 + px * 0.2, cr)) * mid * step(0.55, dvn(p * 0.03));
    vec2 mc = floor(p / 26.0), mf = fract(p / 26.0) * 26.0;
    if (h21(mc) > 0.62) { vec2 mp = vec2(6.0 + 14.0 * h21(mc + 3.1), 6.0 + 14.0 * h21(mc + 7.7)); float d = length(mf - mp); road = mix(road, vec3(0.03, 0.03, 0.033) * (0.7 + 0.6 * step(0.5, fract(d * 7.0))), (1.0 - smoothstep(0.42, 0.42 + px, d)) * mid); }
    if (k == 1.0) c = road; else c = mix(road, c * (0.82 + 0.18 * dvn(p * 2.0)), mix(0.88, 0.62 + 0.38 * smoothstep(0.16, 0.34, dvn(p * 3.3) + 0.25 * dvn(p * 11.0)), near));       // worn paint
  } else if (k == 2.0) {
    if (up > 0.5) {
      vec2 g = fract(p / 1.4), e = min(g, 1.0 - g) * 1.4; float j = 1.0 - smoothstep(0.012, 0.012 + px * 1.2, min(e.x, e.y));
      c *= 0.93 + 0.12 * h21(floor(p / 1.4)) * mid + 0.1 * (dfbm(p * 0.3) - 0.5);
      c *= 1.0 - 0.32 * j * mid;
      c *= 1.0 + (dvn(p * 27.0) - 0.5) * 0.12 * near;
      c *= 1.0 - 0.2 * smoothstep(0.6, 0.8, dfbm(p * 0.11 + 40.0));
    } else c *= 1.1;
  } else if (k == 3.0) {
    float big = dfbm(p * 0.05 + 5.0), med = dfbm(p * 0.6);
    c *= 0.76 + 0.36 * big + 0.18 * (med - 0.5) * mid;
    c = mix(c, c * vec3(1.18, 1.08, 0.66), smoothstep(0.55, 0.85, dfbm(p * 0.13 + 20.0)) * 0.38);
    c *= 1.0 + ((dvn(p * 6.0) - 0.5) * 0.22 + (dvn(vec2(p.x * 31.0, p.y * 13.0)) - 0.5) * 0.3) * near;
  } else if (k == 4.0) {
    c *= 0.9 + 0.16 * dfbm(p * 0.04 + 9.0);
    c *= 1.0 + 0.05 * sin(p.x * 1.7 + dfbm(p * 0.2) * 9.0) * mid;
    c *= 1.0 + (dvn(p * 21.0) - 0.5) * 0.14 * near;
    c = mix(c * vec3(0.6, 0.56, 0.48), c, smoothstep(-0.62, -0.2, vWp.y));
  } else if (k == 5.0) {
    vec2 ti = floor(p / 0.9), g = fract(p / 0.9), e = min(g, 1.0 - g) * 0.9; float j = 1.0 - smoothstep(0.01, 0.01 + px * 1.2, min(e.x, e.y));
    c *= mix(1.0, mod(ti.x + ti.y, 2.0) < 0.5 ? 0.93 : 1.05, mid) * (1.0 - 0.25 * j * mid) * (0.96 + 0.08 * dfbm(p * 0.4));
  } else if (k == 6.0) {
    vec2 q = p * 0.9 + vec2(uTime * 0.25, uTime * 0.18); float ca = vn(q) + vn(q * 1.9 - uTime * 0.3); ca = 1.0 - abs(ca - 1.0);
    c = mix(c * 0.78, vec3(0.75, 1.0, 1.0), pow(ca, 6.0) * 0.6);
  } else if (k == 7.0) {
    vec2 g = fract(p / 5.0), e = min(g, 1.0 - g) * 5.0; float j = 1.0 - smoothstep(0.02, 0.02 + px * 1.2, min(e.x, e.y));
    c *= 0.9 + 0.16 * dfbm(p * 0.12 + 2.0); c *= 1.0 - 0.24 * j * mid; c *= 1.0 - 0.2 * smoothstep(0.6, 0.85, dfbm(p * 0.08 + 60.0));
    c *= 1.0 + (dvn(p * 23.0) - 0.5) * 0.12 * near;
  } else if (k == 8.0) {
    vec2 ti = floor(p / 0.6), g = fract(p / 0.6), e = min(g, 1.0 - g) * 0.6; float j = 1.0 - smoothstep(0.008, 0.008 + px, min(e.x, e.y));
    if (up > 0.5) c *= (0.95 + 0.09 * h21(ti)) * (1.0 - 0.22 * j * mid);
  } else if (k == 9.0) {          // the walls of places you can walk into: boarded cladding on a stone footing
    float y = vWp.y - 0.15, u = abs(vOn.x) > 0.5 ? p.y : p.x, wy = fwidth(y) + 0.0004;
    c *= 0.93 + 0.14 * dfbm(vec2(u, y) * 0.7);
    if (up < 0.5) {
      c *= 1.0 - 0.14 * (1.0 - smoothstep(0.012, 0.012 + wy * 1.5, abs(fract(y / 0.42) - 0.5) * 0.42 - 0.0)) * 0.0;
      float board = fract(y / 0.42); c *= 1.0 - 0.16 * smoothstep(0.86, 0.98, board) * mid;                                           // the shadow line under each board
      float joint = abs(fract(u / 2.4 + 0.5 * floor(y / 0.42)) - 0.5) * 2.4; c *= 1.0 - 0.14 * (1.0 - smoothstep(0.01, 0.01 + px * 1.5, joint)) * mid;
      c = mix(c, vec3(0.16, 0.16, 0.165) * (0.85 + 0.3 * dfbm(vec2(u, y) * 1.3)), 1.0 - smoothstep(0.55 - wy, 0.55 + wy, y));         // footing
      c *= 1.0 - 0.2 * (1.0 - smoothstep(0.0, 1.8, y)) * dvn(vec2(u * 0.9, 3.0));
    }
  } else if (k == 12.0) {
    c *= 0.93 + 0.14 * dfbm(vec2(p.x + p.y, vWp.y) * 0.9);
  } else if (k == 11.0) {
    vec2 g = fract(p / 1.2), e = min(g, 1.0 - g) * 1.2; c *= (0.95 + 0.08 * h21(floor(p / 1.2))) * (1.0 - 0.3 * (1.0 - smoothstep(0.012, 0.012 + px * 1.2, min(e.x, e.y))) * mid);
  }
  diffuseColor.rgb = c;
}`;
// building fronts: every wall is a flat box side, so the windows, frames, shopfronts, balconies and brick are painted here
const FACADE_GLSL = `
vec3 oLit = vec3(0.0);
{
  vec3 base = diffuseColor.rgb; float H = vS.y, yy = vL.y * H, st = vInfo.y, seed = vInfo.x;
  if (abs(vN.y) < 0.5) {
    bool xf = abs(vN.x) > 0.5; float W = xf ? vS.z : vS.x, u = (xf ? vL.z : vL.x) * W;
    vec2 fw = vec2(fwidth(u), fwidth(yy)) * 0.7 + 0.0005; float px = max(fw.x, fw.y), near = 1.0 - smoothstep(0.02, 0.1, px), mid = 1.0 - smoothstep(0.1, 0.7, px);
    float fres = pow(1.0 - abs(dot(normalize(vViewPosition), normalize(vNormal))), 2.5);
    vec3 refl = mix(uSkyHor, uSkyTop, clamp(0.1 + yy / 240.0, 0.0, 0.5)); refl = mix(refl, vec3(dot(refl, vec3(0.3333))), 0.3) * (0.8 + 0.22 * dvn(vec2(u * 0.11 + seed * 9.0, yy * 0.07)) + 0.16 * smoothstep(0.5, 0.8, dfbm(vec2(u * 0.025 + seed * 5.0, yy * 0.035))));
    float tone = dfbm(vec2(u, yy) * 0.3 + seed * 31.0);
    vec3 plain = base * (0.92 + 0.16 * tone), wall = plain;
    if (st == 0.0 && base.r > base.g * 1.22) {
      float row = floor(yy / 0.085), bu = u / 0.26 + 0.5 * mod(row, 2.0); vec2 bq = vec2(fract(bu), fract(yy / 0.085));
      float mo = max(1.0 - smoothstep(0.0, 0.07, min(bq.x, 1.0 - bq.x) * 3.0), 1.0 - smoothstep(0.0, 0.16, min(bq.y, 1.0 - bq.y)));
      wall = mix(plain, mix(plain * (0.88 + 0.24 * h21(vec2(floor(bu), row))), plain * 1.2 + 0.03, mo * 0.7), near);
    } else if (st == 4.0) {
      wall *= mix(1.0, 0.86 + 0.14 * (0.5 + 0.5 * sin(u * 19.04)), mid);
      wall = mix(wall, vec3(0.16, 0.07, 0.03), 0.32 * smoothstep(0.58, 0.85, dfbm(vec2(u * 0.25, yy * 0.06) + seed * 9.0)));
    } else if (st == 3.0) wall *= 1.0 - 0.1 * near * step(0.84, fract(yy / 0.22));
    else wall *= 1.0 + (h21(floor(vec2(u, yy) * 12.0)) - 0.5) * 0.05 * near;
    vec3 trim = mix(base, vec3(0.83, 0.8, 0.74), 0.62);
    float par = st == 3.0 ? 0.3 : st == 4.0 ? 0.7 : 1.0, gh = (st == 3.0 || st == 4.0) ? 0.0 : st == 1.0 ? 5.2 : 4.3;
    if (st != 3.0 && st != 4.0 && H < gh + par + 2.6) gh = H - par;
    float fhT = st == 1.0 ? 3.6 : st == 3.0 ? 2.9 : 3.3, bodyH = max(H - gh - par, 0.01), nf = max(1.0, floor(bodyH / fhT + 0.3)), fh = bodyH / nf;
    float cwT = st == 1.0 ? 1.75 : st == 2.0 ? 3.9 : st == 3.0 ? 3.6 : 3.3, nb = max(1.0, floor(W / cwT + 0.3)), cw = W / nb;
    vec2 cell = vec2(floor(u / cw), floor((yy - gh) / fh)), f = vec2(fract(u / cw) * cw, fract((yy - gh) / fh) * fh);
    float r = h21(cell + seed * 91.7), r2 = h21(cell * 1.7 + seed * 13.3);
    vec3 col = wall, inside = mix(vec3(0.006, 0.008, 0.012), vec3(0.03, 0.04, 0.055), r), ovC = vec3(0.0), lightC = mix(vec3(1.0, 0.84, 0.58), vec3(0.74, 0.88, 1.0), step(0.88, r));
    float glassK = 0.0, litK = 0.0, gRefl = 0.3, ovK = 0.0, shadeK = 0.0, litPat = 1.0;
    if (st == 4.0) {
      col = mix(col, vec3(0.2, 0.2, 0.19) * (0.85 + 0.3 * tone), 1.0 - smoothstep(1.0 - fw.y, 1.0 + fw.y, yy));
      float nbi = max(1.0, floor(W / 13.0 + 0.4)), cwi = W / nbi, fx2 = fract(u / cwi) * cwi, ri = h21(vec2(floor(u / cwi), 3.0) + seed * 5.1);
      if (H > 6.5 && ri > 0.35) {
        float dr = box2(vec2(fx2, yy), vec2(cwi * 0.5 - 2.3, -1.0), vec2(cwi * 0.5 + 2.3, 4.6), fw), dfr = box2(vec2(fx2, yy), vec2(cwi * 0.5 - 2.5, -1.0), vec2(cwi * 0.5 + 2.5, 4.8), fw);
        col = mix(col, vec3(0.03, 0.03, 0.035), dfr); col = mix(col, mix(vec3(0.33, 0.35, 0.37), base * 1.1, 0.35) * (0.86 + 0.14 * step(0.5, fract(yy / 0.3)) * mid), dr);
      }
      if (H > 7.5) { float gl = box2(vec2(u, yy), vec2(1.0, H - 2.7), vec2(W - 1.0, H - 1.5), fw); glassK = gl * (1.0 - line1(fract(u / 1.6) * 1.6, 0.8, 0.04, fw.x) * mid); inside = vec3(0.035, 0.05, 0.055); litK = step(0.5, h21(vec2(floor(u / 1.6), seed))) * 0.45; gRefl = 0.2; }
    } else if (yy > gh && yy < H - par && bodyH > 2.0) {
      col *= 1.0 - 0.1 * line1(f.y, 0.0, 0.07, fw.y) * mid;
      if (st == 1.0) {
        float vm = 1.0 - smoothstep(0.04, 0.04 + fw.x, min(f.x, cw - f.x)), sp = 1.0 - smoothstep(0.9 - fw.y, 0.9 + fw.y, f.y), hm = line1(f.y, 0.9, 0.035, fw.y);
        float tv = fract(seed * 7.31); vec3 gt = tv < 0.28 ? vec3(0.72, 1.0, 0.94) : tv < 0.46 ? vec3(1.06, 0.9, 0.68) : tv < 0.68 ? vec3(0.62, 0.68, 0.8) : vec3(0.95, 1.0, 1.05);
        refl *= mix(vec3(1.0), base * 2.4, 0.4) * gt;
        col = mix(base * 0.7, refl * 0.5, 0.2 + 0.3 * fres) * gt; glassK = 1.0 - sp; gRefl = 0.5;
        inside = mix(inside, vec3(0.2, 0.2, 0.18), step(0.72, r2) * 0.5);
        ovC = base * 0.3 * gt; ovK = max(vm, hm) * mid;
        litK = step(0.62, h21(vec2(cell.y, seed * 7.0)) * 0.45 + r * 0.6) * (0.45 + 0.5 * r2); litPat = 0.3 + 0.7 * smoothstep(1.0, fh - 0.2, f.y) + 0.5 * line1(f.y, fh - 0.5, 0.1, fw.y) * mid;
      } else if (st == 2.0 && H >= 9.0) {
        float fin = 1.0 - smoothstep(0.1, 0.1 + fw.x, min(f.x, cw - f.x)), gl = box2(f, vec2(0.5, 0.18), vec2(cw - 0.5, 2.45), fw);
        col = mix(col, trim, fin * 0.5); col *= 1.0 - 0.22 * smoothstep(fh - 0.7, fh, f.y);
        glassK = gl * (1.0 - line1(f.x, cw * 0.5, 0.03, fw.x) * mid);
        inside = mix(inside, vec3(0.5, 0.47, 0.4), step(0.6, r2) * step(cw * (0.3 + 0.4 * fract(r2 * 5.1)), f.x) * 0.8);          // a curtain part-drawn
        float rail = box2(f, vec2(0.12, 0.16), vec2(cw - 0.12, 1.08), fw), bars = mix(0.55, step(0.42, fract(f.x / 0.13)), near), slab = 1.0 - smoothstep(0.16 - fw.y, 0.16 + fw.y, f.y);
        ovC = vec3(0.82, 0.82, 0.8); ovK = max(max(slab, rail * (0.3 + 0.7 * bars)), line1(f.y, 1.08, 0.035, fw.y) * rail);
        litK = step(0.52, r); litPat = 0.65 + 0.35 * smoothstep(0.2, 2.4, f.y);
      } else if (st == 3.0) {
        bool isDoor = !xf && cell.y == 0.0 && cell.x == floor(nb * 0.5);
        if (isDoor) {
          col = mix(col, vec3(0.86), box2(f, vec2(cw * 0.5 - 0.62, -1.0), vec2(cw * 0.5 + 0.62, 2.22), fw));
          col = mix(col, mix(vec3(0.28, 0.07, 0.05), vec3(0.04, 0.12, 0.2), step(0.5, seed)) , box2(f, vec2(cw * 0.5 - 0.5, -1.0), vec2(cw * 0.5 + 0.5, 2.1), fw));
          col = mix(col, vec3(0.6, 0.5, 0.2), box2(f, vec2(cw * 0.5 + 0.3, 0.98), vec2(cw * 0.5 + 0.4, 1.1), fw));
        } else {
          float ww = min(1.3, cw - 1.6), wh = 1.25; vec2 c0 = vec2((cw - ww) * 0.5, 0.95), c1 = c0 + vec2(ww, wh);
          float shut = max(box2(f, vec2(c0.x - 0.42, c0.y), vec2(c0.x - 0.1, c1.y), fw), box2(f, vec2(c1.x + 0.1, c0.y), vec2(c1.x + 0.42, c1.y), fw));
          col = mix(col, (base * 0.3 + vec3(0.01, 0.03, 0.05)) * (0.85 + 0.15 * step(0.5, fract(f.y / 0.1)) * near), shut);
          col = mix(col, vec3(0.86), box2(f, c0 - 0.08, c1 + 0.08, fw));
          glassK = box2(f, c0, c1, fw) * (1.0 - max(line1(f.x, cw * 0.5, 0.025, fw.x), line1(f.y, c0.y + wh * 0.5, 0.025, fw.y)) * mid);
          inside = mix(inside, vec3(0.5, 0.48, 0.42), step(0.5, r2) * 0.7); litK = step(0.5, r);
        }
      } else {
        float ww = min(1.9, cw - 1.1), wh = min(1.75, fh - 1.35); vec2 c0 = vec2((cw - ww) * 0.5, 0.95), c1 = c0 + vec2(ww, wh);
        float fr = box2(f, c0 - 0.1, c1 + 0.1, fw), sill = box2(f, vec2(c0.x - 0.18, c0.y - 0.22), vec2(c1.x + 0.18, c0.y - 0.09), fw);
        col *= 1.0 - 0.16 * box2(f, vec2(c0.x - 0.12, c0.y - 0.5), vec2(c1.x + 0.12, c0.y - 0.2), fw) * mid;
        col = mix(col, trim, max(fr, sill));
        glassK = box2(f, c0, c1, fw) * (1.0 - max(line1(f.x, cw * 0.5, 0.028, fw.x), line1(f.y, c0.y + wh * 0.6, 0.028, fw.y)) * mid);
        float blind = step(0.5, r2) * step(c1.y - wh * (0.25 + 0.6 * fract(r2 * 7.3)), f.y);
        inside = mix(inside, vec3(0.46, 0.44, 0.38), blind * 0.85); inside *= 1.0 - 0.5 * smoothstep(c1.y - 0.22, c1.y, f.y);
        litK = step(0.62, r) * (1.0 - blind * 0.4); litPat = 0.6 + 0.4 * smoothstep(c0.y, c1.y, f.y) + 0.25 * (1.0 - smoothstep(0.0, 0.5, length(f - vec2(c0.x + ww * (0.25 + 0.5 * r2), c0.y + 0.35))));
      }
    } else if (yy <= gh && gh > 0.0) {
      if (st == 1.0) {
        float cs = W / max(1.0, floor(W / 5.4 + 0.3)), fx3 = fract(u / cs) * cs, jd = min(fract(yy / 0.9), 1.0 - fract(yy / 0.9)) * 0.9;
        col = mix(vec3(0.5, 0.49, 0.47), base, 0.22) * (0.86 + 0.26 * tone) * (1.0 - 0.18 * (1.0 - smoothstep(0.012, 0.012 + fw.y, jd)) * mid);
        col = mix(col, vec3(0.06, 0.06, 0.065), 1.0 - smoothstep(0.34 - fw.y, 0.34 + fw.y, yy));
        float lg = box2(vec2(fx3, yy), vec2(0.55, 0.34), vec2(cs - 0.55, gh - 0.95), fw);
        col = mix(col, vec3(0.03, 0.03, 0.035), box2(vec2(fx3, yy), vec2(0.47, 0.3), vec2(cs - 0.47, gh - 0.87), fw));
        glassK = lg * (1.0 - max(line1(fract(fx3 / 1.44) * 1.44, 0.72, 0.03, fw.x), line1(yy, 2.75, 0.03, fw.y)) * mid); gRefl = 0.36;
        inside = mix(vec3(0.05, 0.045, 0.04), vec3(0.17, 0.15, 0.115), h21(vec2(floor(u / cs), seed * 3.0))) * (0.6 + 0.4 * smoothstep(0.3, gh, yy)); litK = 0.7; litPat = (0.4 + 0.6 * smoothstep(0.4, gh - 1.0, yy)) * (0.75 + 0.35 * dvn(vec2(u * 0.6, yy * 1.4 + seed * 4.0))) * (1.0 - 0.45 * (1.0 - smoothstep(1.0, 1.15, yy)) * step(0.35, fract(u / 4.3 + seed)));
        ovC = vec3(0.03, 0.03, 0.034); ovK = box2(vec2(u, yy), vec2(-1.0, gh - 0.6), vec2(W + 1.0, gh - 0.34), fw);
      } else {
        float ns = max(1.0, floor(W / 5.2 + 0.3)), cs = W / ns; vec2 sc = vec2(floor(u / cs), -1.0), sf = vec2(fract(u / cs) * cs, yy);
        float rs = h21(sc + seed * 57.3), rs2 = h21(sc * 3.1 + seed * 21.0), top = min(gh - 1.35, 2.85);
        float sg = box2(sf, vec2(0.36, 0.5), vec2(cs - 0.36, top), fw), dr = box2(sf, vec2(cs * 0.5 - 0.55, 0.06), vec2(cs * 0.5 + 0.55, top), fw) * step(0.4, rs);
        float mul = line1(fract(sf.x / 1.3) * 1.3, 0.65, 0.03, fw.x) * (1.0 - dr) + (dr - box2(sf, vec2(cs * 0.5 - 0.47, 0.14), vec2(cs * 0.5 + 0.47, top - 0.08), fw) * step(0.4, rs));
        col = mix(wall, trim, 0.3 * smoothstep(top + 0.9, top + 1.0, yy));
        col = mix(col, mix(base * 0.12, vec3(0.014, 0.016, 0.02), 0.6), box2(sf, vec2(0.26, -1.0), vec2(cs - 0.26, top + 0.1), fw));
        glassK = max(sg, dr) * (1.0 - clamp(mul, 0.0, 1.0) * mid); gRefl = 0.2;
        vec2 gq = floor(sf * vec2(2.2, 1.6)) + sc * 7.0;
        inside = mix(vec3(0.03, 0.026, 0.02), vec3(0.15, 0.13, 0.1), rs2) + vec3(h21(gq), h21(gq + 5.0), h21(gq + 9.0)) * 0.035 * mid * step(sf.y, top * 0.8);
        litK = step(0.2, rs) * 0.9; lightC = mix(vec3(1.0, 0.84, 0.58), vec3(0.78, 0.93, 1.0), step(0.7, rs2));
        float dcell = floor(sf.x / 0.95), dh = 0.9 + 1.1 * h21(vec2(dcell, sc.x * 3.7 + seed)), disp = (1.0 - smoothstep(dh - 0.03, dh + 0.03, sf.y)) * smoothstep(0.1, 0.16, fract(sf.x / 0.95)) * step(0.3, h21(vec2(dcell + 9.0, sc.x)));
        litPat = (0.42 + 0.58 * smoothstep(0.3, top, sf.y)) * (0.82 + 0.3 * dvn(sf * vec2(0.9, 1.7) + sc * 7.0)) * (1.0 - 0.6 * disp);
        inside *= (0.55 + 0.75 * smoothstep(0.3, top, sf.y)) * (1.0 - 0.6 * disp * mid);
        if (rs2 < 0.72 && gh > 3.9) {
          vec3 ac = rs < 0.2 ? vec3(0.52, 0.03, 0.02) : rs < 0.4 ? vec3(0.015, 0.12, 0.075) : rs < 0.6 ? vec3(0.02, 0.06, 0.26) : rs < 0.8 ? vec3(0.69, 0.32, 0.02) : vec3(0.033, 0.033, 0.04);
          ac = mix(ac, vec3(0.88, 0.85, 0.75), step(0.5, fract(sf.x / 0.56)) * step(0.36, rs2));
          ovC = ac * (0.8 + 0.34 * smoothstep(top + 0.12, top + 0.82, sf.y)); ovK = box2(sf, vec2(0.12, top + 0.12), vec2(cs - 0.12, top + 0.82), fw);
          shadeK = 0.3 * box2(sf, vec2(0.12, top - 0.35), vec2(cs - 0.12, top + 0.12), fw);
        }
      }
    }
    vec3 glass = mix(inside, refl, clamp(gRefl + 0.6 * fres, 0.0, 0.95)) * (1.0 - uNight * 0.5);
    col = mix(col, glass, glassK); col *= 1.0 - shadeK; col = mix(col, ovC, ovK);
    if (st != 3.0) {
      col = mix(col, st == 1.0 ? base * 0.5 : wall * 1.05, smoothstep(H - par - fw.y, H - par + fw.y, yy));
      col *= 1.0 - 0.32 * line1(yy, H - par, 0.07, fw.y) * mid;
      col = mix(col, col * 1.2 + 0.015, smoothstep(H - 0.22 - fw.y, H - 0.22 + fw.y, yy));
      col *= 1.0 - 0.22 * (1.0 - smoothstep(0.0, 0.45, yy));
    } else col = mix(col, vec3(0.2, 0.2, 0.2) * (0.85 + 0.3 * tone), 1.0 - smoothstep(0.38 - fw.y, 0.38 + fw.y, yy));
    col *= 1.0 - 0.18 * (1.0 - smoothstep(0.0, 2.4, yy)) * (0.4 + 0.6 * dvn(vec2(u * 0.8, seed)));
    col *= 1.0 - 0.1 * smoothstep(H - 3.2, H - par, yy) * dvn(vec2(u * 1.7, seed * 3.0));
    oLit = lightC * litK * litPat * uNight * glassK * 0.34;
    if (st == 2.0 && vInfo.z >= 0.0 && yy > H - 0.7) { vec3 nc = vInfo.z < 1.0 ? vec3(0.1, 1.0, 0.9) : vInfo.z < 2.0 ? vec3(1.0, 0.55, 0.1) : vInfo.z < 3.0 ? vec3(1.0, 0.9, 0.2) : vInfo.z < 4.0 ? vec3(0.3, 1.0, 0.4) : vec3(1.0, 1.0, 1.0); oLit += nc * uNight * 1.25; col = mix(col, nc, 0.5); }
    diffuseColor.rgb = col;
  } else if (vN.y > 0.5) {
    vec2 e2 = min(vL.xz, 1.0 - vL.xz) * vS.xz; float edge = min(e2.x, e2.y);
    vec3 roof = mix(vec3(0.1, 0.105, 0.11), base * 0.5, 0.3) * (0.8 + 0.4 * dfbm(vW.xz * 0.4));
    roof *= 1.0 - 0.3 * (1.0 - smoothstep(0.45, 1.8, edge));
    diffuseColor.rgb = mix(base * 0.9 + 0.02, roof, smoothstep(0.32, 0.42, edge));
  }
}`;
const GRADE = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, 1.12); c = mix(c, c * c * (3.0 - 2.0 * c), 0.32);
      vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.42; gl_FragColor = vec4(c, 1.0); }`,
};

export class City3D {
  constructor(canvas, quality) {
    this.q = quality;       // 'low' | 'med' | 'high'
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.02;
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog(0xbfe0f5, 160, 900);
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.2, 1700);
    this.night = { value: 0 }; this.time = { value: 0 };
    this.hemi = new THREE.HemisphereLight(0xbfd9ff, 0x8a8f80, 1.1); this.sun = new THREE.DirectionalLight(0xfff4e0, 2.2);
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.sunDir = new THREE.Vector3(0.5, 0.8, 0.3);
    this.roofs = new Map(); this.gateMeshes = []; this.rings = []; this.lampPts = []; this.detailMats = [];
    this.sky(); this.build(); this.setQuality(quality); this.resize();
  }
  setQuality(q) {
    this.q = q; const sh = q !== 'low';
    this.r.shadowMap.enabled = sh; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.sun.castShadow = sh;
    if (sh) {
      const s = this.sun.shadow, size = q === 'high' ? 4096 : 2048, half = q === 'high' ? 70 : 62;
      if (s.mapSize.x !== size) { s.mapSize.set(size, size); if (s.map) { s.map.dispose(); s.map = null; } }
      const c = s.camera; c.left = c.bottom = -half; c.right = c.top = half; c.near = 20; c.far = 420; c.updateProjectionMatrix(); s.bias = -0.0003; s.normalBias = 0.035;
    }
    for (const m of this.detailMats) m.defines = q === 'low' ? { OS6_LOW: 1 } : {};
    this.scene.traverse((o) => { if (o.material && o.material.needsUpdate !== undefined) o.material.needsUpdate = true; });
    if (q === 'high' && !this.composer) {
      this.composer = new EffectComposer(this.r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.4, 0.45, 1.0); this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass()); this.composer.addPass(new ShaderPass(GRADE));
    }
    for (const l of this.pts) l.visible = q !== 'low';
    this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, this.q === 'high' ? 1.5 : this.q === 'med' ? 1.25 : 1) * (this.scale || 1);
    this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    if (this.composer) { this.composer.setPixelRatio(dpr); this.composer.setSize(w, h); }
  }

  sky() {
    this.skyU = { top: { value: new THREE.Color(0x2f7fd6) }, hor: { value: new THREE.Color(0xbfe0f5) }, sun: { value: new THREE.Vector3(0, 1, 0) }, moon: { value: new THREE.Vector3(-0.45, 0.8, 0.35).normalize() }, sunCol: { value: new THREE.Color(0xfff4e0) }, night: this.night, uTime: this.time, sunset: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = (projectionMatrix * p).xyww; }',
      fragmentShader: `uniform vec3 top, hor, sun, moon, sunCol; uniform float night, uTime, sunset; varying vec3 vD;
        float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        ${NOISE}
        void main(){ vec3 d = normalize(vD); float h = clamp(d.y, 0.0, 1.0);
          vec3 c = mix(hor, top, pow(h, 0.5)); float s = max(dot(d, sun), 0.0), day = 1.0 - night;
          c += sunCol * pow(s, 5.0) * 0.3 * sunset * (1.0 - h);
          c += sunCol * (smoothstep(0.99945, 0.9997, s) * 5.0 + pow(s, 260.0) * 0.7 + pow(s, 20.0) * 0.16) * day;
          float m = max(dot(d, moon), 0.0); c += vec3(0.8, 0.88, 1.0) * (smoothstep(0.9995, 0.9997, m) * 1.4 + pow(m, 300.0) * 0.22) * night;
          vec3 sq = d * 230.0, g = floor(sq); float sr = length(fract(sq) - 0.5), sb = h3(g + 7.0); c += vec3(step(0.994, h3(g)) * (1.0 - smoothstep(0.05 + 0.12 * sb, 0.12 + 0.2 * sb, sr)) * night * smoothstep(0.02, 0.25, d.y) * (0.55 + 0.45 * sb) * (0.75 + 0.25 * sin(uTime * 3.0 + sb * 40.0)));
          if (d.y > 0.0) {
            vec2 p = d.xz / (d.y + 0.1) * 1.5 + vec2(uTime * 0.006, uTime * 0.0025);
            float n = fbm(p) * 0.62 + fbm(p * 2.7 + 4.0) * 0.38, cov = smoothstep(0.5, 0.72, n) * smoothstep(0.0, 0.14, d.y), thick = smoothstep(0.5, 0.92, n);
            vec3 lit = mix(vec3(1.0), sunCol, 0.3 + 0.6 * sunset) * (1.0 - night * 0.86), shade = mix(hor, top, 0.45) * (0.8 - 0.35 * night);
            vec3 cc = mix(lit, shade, thick * 0.65) + sunCol * pow(s, 8.0) * 0.35 * day;
            c = mix(c, cc, cov * 0.92);
          }
          if (d.y < 0.0) c = mix(hor, hor * 0.7, clamp(-d.y * 4.0, 0.0, 1.0));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 18), mat); this.skyMesh.frustumCulled = false; this.skyMesh.renderOrder = -10;
    this.scene.add(this.skyMesh);
    // a daytime copy of the sky for the reflections on car paint
    const pm = new THREE.PMREMGenerator(this.r), es = new THREE.Scene(); es.add(this.skyMesh.clone());
    const gnd = new THREE.Mesh(new THREE.CircleGeometry(900, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x4a4d52 })); gnd.position.y = -4; es.add(gnd);
    this.env = pm.fromScene(es, 0.03).texture; pm.dispose();
    setCarLook(this.env, this.q !== 'low');
  }
  /** The material for ground and plain built surfaces: flat colours, with the detail added by the shader. */
  surfMat(o = {}) {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = this.time;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aKind; varying float vKind; varying vec3 vWp; varying vec3 vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = aKind; vWp = position; vOn = normal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying float vKind; varying vec3 vWp; varying vec3 vOn;\n' + NOISE).replace('#include <color_fragment>', '#include <color_fragment>\n' + GROUND_GLSL);
    };
    m.customProgramCacheKey = () => 'os6-surf'; this.detailMats.push(m);
    return m;
  }
  /** Leaves that move a little in the wind. */
  leafMat() {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = this.time; sh.uniforms.uNight = this.night;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.14 * (1.0 - uNight * 0.85);');
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float wph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;
        #else
          float wph = 0.0;
        #endif
        float wk = max(0.0, transformed.y - 1.5) * 0.011, wo = length(transformed.xz);
        transformed.x += sin(uTime * 1.3 + wph + transformed.y * 0.3) * wk * (1.0 + 0.5 * sin(uTime * 3.1 + wph));
        transformed.z += cos(uTime * 1.1 + wph * 1.3) * wk * 0.7;
        transformed.y += sin(uTime * 2.3 + wph + wo * 2.0) * 0.035 * wo * step(3.0, transformed.y);`);
    };
    m.customProgramCacheKey = () => 'os6-leaf';
    return m;
  }

  build() {
    const C = getCity(), S = this.scene, surf = this.surfMat();
    // ---- sea and land
    const cx = -55, cz = -20, sx = 300, sz = 250, sd = new Uint16Array(sx * sz), bx0 = cx - 960, bz0 = cz - 800, bw = 1920, bh = 1600;
    for (let j = 0; j < sz; j++) for (let i = 0; i < sx; i++) sd[j * sx + i] = THREE.DataUtils.toHalfFloat(Math.max(-40, Math.min(400, landSd(bx0 + ((i + 0.5) / sx) * bw, bz0 + ((j + 0.5) / sz) * bh))));
    const sdTex = new THREE.DataTexture(sd, sx, sz, THREE.RedFormat, THREE.HalfFloatType); sdTex.magFilter = sdTex.minFilter = THREE.LinearFilter; sdTex.needsUpdate = true;
    this.seaU = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTop: this.skyU.top, uHor: this.skyU.hor, uSun: this.skyU.sun, uSunCol: this.skyU.sunCol, uDeep: { value: new THREE.Color(0x0f5a8a) }, uShallow: { value: new THREE.Color(0x38c7c0) }, uTime: this.time, uNight: this.night, uSd: { value: sdTex }, uSdBox: { value: new THREE.Vector4(bx0, bz0, 1 / bw, 1 / bh) } };
    const seaMat = new THREE.ShaderMaterial({
      uniforms: this.seaU, fog: true,
      vertexShader: `varying vec3 vWp;
        #include <common>
        #include <fog_pars_vertex>
        void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vWp = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform vec3 uTop, uHor, uSun, uSunCol, uDeep, uShallow; uniform float uTime, uNight; uniform sampler2D uSd; uniform vec4 uSdBox; varying vec3 vWp;
        #include <common>
        #include <fog_pars_fragment>
        ${NOISE}
        float wave(vec2 p){ return vn(p * 0.09 + vec2(uTime * 0.11, uTime * 0.06)) * 0.55 + vn(p * 0.23 - vec2(uTime * 0.16, -uTime * 0.1)) * 0.3 + vn(p * 0.71 + vec2(uTime * 0.3, uTime * 0.22)) * 0.15; }
        void main(){
          vec2 p = vWp.xz; vec3 toCam = cameraPosition - vWp; float dist = length(toCam); vec3 V = toCam / dist;
          float farK = exp(-dist * 0.0035), e = 0.5 + dist * 0.004, h0 = wave(p), amp = 2.4 * farK;
          vec3 N = normalize(vec3((h0 - wave(p + vec2(e, 0.0))) * amp / e, 1.0, (h0 - wave(p + vec2(0.0, e))) * amp / e));
          float sd = texture2D(uSd, (p - uSdBox.xy) * uSdBox.zw).r - 5.5, shallow = 1.0 - smoothstep(0.0, 75.0, sd);
          vec3 body = mix(uDeep, uShallow, shallow * shallow) * mix(1.0, 0.85 + 0.3 * h0, farK);
          float fres = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
          vec3 R = reflect(-V, N); R.y = abs(R.y);
          vec3 c = mix(body, mix(uHor, uTop, pow(clamp(R.y, 0.0, 1.0), 0.5)), fres * 0.85);
          c += uSunCol * pow(max(dot(R, uSun), 0.0), 180.0) * 1.8 * (1.0 - uNight * 0.75);
          float surf = sin(sd * 0.5 - uTime * 1.2 + vn(p * 0.05) * 6.0) * 0.5 + 0.5;
          float foam = (1.0 - smoothstep(0.0, 11.0, sd)) * smoothstep(0.62, 0.98, surf * 0.62 + vn(p * 0.7 + uTime * 0.2) * 0.55) * (1.0 - smoothstep(1.2, 4.0, fwidth(sd)));
          foam = max(foam, (1.0 - smoothstep(0.0, 1.8, sd)) * (0.6 + 0.4 * vn(p * 1.3 - uTime * 0.3)));
          c = mix(c, vec3(0.9, 0.95, 1.0) * (1.0 - uNight * 0.7), clamp(foam, 0.0, 1.0) * 0.85);
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), seaMat);
    sea.position.set(0, -0.55, 0); S.add(sea); this.sea = sea;
    const land = new Quads(K.sand), pts = [], N = 280;
    for (let k = 0; k < N; k++) { const a = (k / N) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a); let lo = 300, hi = 1000; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (landSd(cx + dx * m, cz + dz * m) < 0) lo = m; else hi = m; } pts.push([cx + dx * lo, cz + dz * lo, dx, dz]); }
    for (let k = 0; k < N; k++) {
      const a = pts[k], b = pts[(k + 1) % N];
      land.tri([cx, 0, cz], [b[0], 0, b[1]], [a[0], 0, a[1]], 0xe6d5a6);
      land.quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0] + b[2] * 14, -1.3, b[1] + b[3] * 14], [a[0] + a[2] * 14, -1.3, a[1] + a[3] * 14], 0xdccb9a);
    }
    const lm = land.mesh(surf); lm.receiveShadow = true; S.add(lm);
    // ---- roads, markings, pavements, lots
    const rd = new Quads(K.asphalt), mk = new Quads(K.paint), sl = new Quads(K.walk), gr = new Quads(), kb = new Quads(K.kerb);
    for (const x of C.cross) rd.flat(x.x - x.w / 2, x.z - x.d / 2, x.x + x.w / 2, x.z + x.d / 2, 0.012, 0x45484d);
    for (const r of C.roads) {
      rd.flat(r.x0, r.z0, r.x1, r.z1, 0.012, 0x484b50);
      const len = r.vert ? r.z1 - r.z0 : r.x1 - r.x0, m = r.vert ? (r.x0 + r.x1) / 2 : (r.z0 + r.z1) / 2, s0 = r.vert ? r.z0 : r.x0, wide = r.w > 13;
      const line = (off, a, b, w, hex) => (r.vert ? mk.flat(m + off - w / 2, s0 + a, m + off + w / 2, s0 + b, 0.022, hex) : mk.flat(s0 + a, m + off - w / 2, s0 + b, m + off + w / 2, 0.022, hex));
      if (wide) { line(-0.18, 4, len - 4, 0.14, 0xd9b23a); line(0.18, 4, len - 4, 0.14, 0xd9b23a); for (let t = 5; t < len - 6; t += 8) { line(r.w / 4, t, t + 3, 0.13, 0xe2e2e2); line(-r.w / 4, t, t + 3, 0.13, 0xe2e2e2); } }
      else for (let t = 5; t < len - 6; t += 8) line(0, t, t + 3.2, 0.14, 0xd9b23a);
      for (const e of [1.1, len - 3.3]) for (let o = -r.w / 2 + 0.7; o < r.w / 2 - 0.9; o += 1.15) line(o + 0.25, e, e + 2.2, 0.5, 0xe2e2e2);
      for (const e of [3.7, len - 3.9]) line(0, e, e + 0.2, r.w - 1.2, 0xe2e2e2);                  // stop lines
    }
    for (const s of C.slabs) {
      sl.box(s.x0, s.z0, s.x1, s.z1, 0, CURB, SLAB[s.di] || 0xa9acb0);
      const y = CURB + 0.004, w = 0.26, c = 0xc6c8c9;                                              // kerb stones round the edge
      kb.flat(s.x0, s.z0, s.x1, s.z0 + w, y, c); kb.flat(s.x0, s.z1 - w, s.x1, s.z1, y, c); kb.flat(s.x0, s.z0 + w, s.x0 + w, s.z1 - w, y, c); kb.flat(s.x1 - w, s.z0 + w, s.x1, s.z1 - w, y, c);
    }
    for (const g of C.grounds) { gr.kind = GKIND[g.k] ?? 0; gr.flat(g.x0, g.z0, g.x1, g.z1, g.y, GROUND[g.k]); }
    for (const m of [rd, sl, gr, kb]) { const q = m.mesh(surf); q.receiveShadow = true; S.add(q); }
    const mm = mk.mesh(this.surfMat({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); mm.receiveShadow = true; S.add(mm); this.marks = mm;

    // ---- buildings: one box drawn many times, with the whole front painted by the shader
    const bm = new THREE.MeshLambertMaterial();
    bm.onBeforeCompile = (sh) => {
      sh.uniforms.uNight = this.night; sh.uniforms.uSkyTop = this.skyU.top; sh.uniforms.uSkyHor = this.skyU.hor;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aInfo; varying vec3 vW; varying vec3 vN; varying vec4 vInfo; varying vec3 vL; varying vec3 vS;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 wp4 = instanceMatrix * vec4(position, 1.0); vW = wp4.xyz; vN = normal; vInfo = aInfo; vL = position + vec3(0.5, 0.0, 0.5); vS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; uniform vec3 uSkyTop, uSkyHor; varying vec3 vW; varying vec3 vN; varying vec4 vInfo; varying vec3 vL; varying vec3 vS;\n' + NOISE)
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + FACADE_GLSL)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += oLit;');
    };
    bm.customProgramCacheKey = () => 'os6-facade'; this.detailMats.push(bm);
    const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), B = C.buildings;
    const im = new THREE.InstancedMesh(unit, bm, B.length), info = new Float32Array(B.length * 4), M = new THREE.Matrix4(), col = new THREE.Color();
    const houses = B.filter((b) => b.house), tops = B.filter((b) => b.top);
    B.forEach((b, k) => {
      M.makeScale(b.x1 - b.x0, b.h, b.z1 - b.z0).setPosition((b.x0 + b.x1) / 2, CURB, (b.z0 + b.z1) / 2); im.setMatrixAt(k, M);
      im.setColorAt(k, col.setHex(PAL[b.di][b.c % PAL[b.di].length]));
      info[k * 4] = b.s; info[k * 4 + 1] = b.di === 7 ? (b.c === 2 ? 2 : 0) : STYLE[b.di]; info[k * 4 + 2] = b.neon !== undefined ? b.neon : b.di === 7 && b.c === 2 ? 2 : -1;
    });
    unit.setAttribute('aInfo', new THREE.InstancedBufferAttribute(info, 4));
    im.castShadow = im.receiveShadow = true; S.add(im);
    // pitched roofs for houses, plant rooms on towers
    const prism = new THREE.BufferGeometry();
    prism.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0.5, 0.5, 0, 0.5, 0, 1, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5, 0, 1, -0.5, -0.5, 0, 0.5, 0, 1, 0.5, 0, 1, -0.5, -0.5, 0, 0.5, 0, 1, -0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, 0, 1, -0.5, 0.5, 0, 0.5, 0, 1, -0.5, 0, 1, 0.5], 3)); prism.computeVertexNormals();
    const roofMat = new THREE.MeshLambertMaterial();
    roofMat.onBeforeCompile = (sh) => {        // rows of tiles
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRp = (instanceMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRp;').replace('#include <color_fragment>', '#include <color_fragment>\n{ float w = fwidth(vRp.y) * 1.5, t = fract(vRp.y / 0.3), k = 1.0 - smoothstep(0.3, 1.2, w); diffuseColor.rgb *= 1.0 - 0.28 * smoothstep(0.75, 0.95, t) * k - 0.12 * step(0.5, fract((vRp.x + vRp.z) / 0.42 + floor(vRp.y / 0.3) * 0.5)) * k * (1.0 - smoothstep(0.1, 0.5, w)); }');
    };
    const rm = new THREE.InstancedMesh(prism, roofMat, houses.length), RC = [0xa8553e, 0x6f6a66, 0x8a4a3a, 0x4a5560, 0xb86a4a];
    houses.forEach((b, k) => { M.makeScale(b.x1 - b.x0 + 1, 2.3, b.z1 - b.z0 + 1).setPosition((b.x0 + b.x1) / 2, CURB + b.h, (b.z0 + b.z1) / 2); rm.setMatrixAt(k, M); rm.setColorAt(k, col.setHex(RC[k % 5])); });
    rm.castShadow = true; rm.receiveShadow = true; S.add(rm);
    const tm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0x6a7078 }), tops.length);
    tops.forEach((b, k) => { M.makeScale((b.x1 - b.x0) * 0.42, 3.4, (b.z1 - b.z0) * 0.42).setPosition((b.x0 + b.x1) / 2 + ((b.s * 7) % 1 - 0.5) * 4, CURB + b.h, (b.z0 + b.z1) / 2); tm.setMatrixAt(k, M); });
    tm.castShadow = true; S.add(tm);

    // ---- places you can walk into
    const pw = new Quads(K.wall), type = (id) => C.poi[id].type;
    for (const b of C.pboxes) {
      if (b.g) { const q = new Quads(); q.box(b.x0, b.z0, b.x1, b.z1, CURB + b.y0, CURB + b.y1, 0xc9ced8); const m = q.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.4, envMap: this.env, emissive: 0x2a3038 })); m.userData.g = b.g; S.add(m); this.gateMeshes.push(m); continue; }
      const hex = b.c === 'wall' ? POI_WALL[type(b.poi)] : b.c === 'trim' ? 0x3a3f4a : BOXC[b.c] || 0x8b9099; pw.kind = b.c === 'wall' ? K.wall : K.furn;
      pw.box(b.x0, b.z0, b.x1, b.z1, CURB + b.y0, CURB + b.y1, hex);
      if (b.y0 > 0) pw.quad([b.x0, CURB + b.y0, b.z0], [b.x1, CURB + b.y0, b.z0], [b.x1, CURB + b.y0, b.z1], [b.x0, CURB + b.y0, b.z1], hex);
    }
    pw.kind = K.floor;
    for (const p of C.pois) if (!p.solid && !p.open) pw.flat(p.rect[0], p.rect[1], p.rect[2], p.rect[3], CURB + 0.015, POI_FLOOR[p.type] || 0x8b9099);
    const pm = pw.mesh(surf); pm.castShadow = pm.receiveShadow = true; S.add(pm);
    for (const r of C.roofs) {
      const q = new Quads(K.concrete); q.box(r.rect[0] - 0.15, r.rect[1] - 0.15, r.rect[2] + 0.15, r.rect[3] + 0.15, CURB + r.y, CURB + r.y + 0.3, 0x5a5f66);
      q.box(r.rect[0] + 2, r.rect[1] + 2, r.rect[0] + 4.5, r.rect[1] + 4, CURB + r.y + 0.3, CURB + r.y + 1.3, 0x8b9099);
      const m = q.mesh(surf); m.castShadow = true; S.add(m); this.roofs.set(r.poi, m);
    }
    for (const s of C.signs) {
      const cv = document.createElement('canvas'), k = 64; cv.width = Math.round(s.w * k); cv.height = Math.round(s.h * k);
      const g = cv.getContext('2d'), [bg, fg] = SIGNC[s.col] || SIGNC[0];
      g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height); g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(4, 4, cv.width - 8, cv.height - 8);
      g.fillStyle = fg; g.font = `${Math.round(cv.height * 0.56)}px Bungee, Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.text, cv.width / 2, cv.height / 2 + 2, cv.width - 20);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), new THREE.MeshBasicMaterial({ map: tex }));
      m.position.set(s.x, CURB + s.y, s.z); m.rotation.y = s.ry; S.add(m);
    }

    // ---- props
    const by = {}; for (const p of C.props) (by[p.t] ||= []).push(p);
    // Props are grouped by patch of city, so a patch that is out of view (or outside the shadow box) is not drawn at all.
    const CELL = 230;
    const inst = (geo, mat, list, fn, shadow = true) => {
      const cells = new Map();
      for (const p of list) { const key = Math.floor(p.x / CELL) + ',' + Math.floor(p.z / CELL); let c = cells.get(key); if (!c) cells.set(key, (c = [])); c.push(p); }
      for (const part of cells.values()) { const m = new THREE.InstancedMesh(geo, mat, part.length); part.forEach((p, k) => fn(p, k, m)); m.castShadow = shadow; m.receiveShadow = shadow; m.computeBoundingSphere(); S.add(m); }
    };
    const E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3();
    const place = (p, y = 0, s = 1) => M.compose(V.set(p.x, y, p.z), Q.setFromEuler(E.set(0, p.ry || 0, 0)), Sc.setScalar(s));
    const gy = (p) => C.groundY(p.x, p.z), leaf = this.leafMat();
    for (const t of ['palm', 'tree']) if (by[t]) inst(propGeo(t), leaf, by[t], (p, k, m) => m.setMatrixAt(k, place(p, gy(p), p.s)));
    if (by.bench) inst(propGeo('bench'), vmat(), by.bench, (p, k, m) => m.setMatrixAt(k, place(p, gy(p), p.s)));
    if (by.lamp) {
      inst(propGeo('lamp'), vmat(), by.lamp, (p, k, m) => m.setMatrixAt(k, place(p, gy(p))), false);
      this.bulbMat = new THREE.MeshBasicMaterial({ color: 0x555555 });
      inst(propGeo('bulb'), this.bulbMat, by.lamp, (p, k, m) => m.setMatrixAt(k, place(p, gy(p))), false);
      const gc = document.createElement('canvas'); gc.width = gc.height = 64; const gx = gc.getContext('2d'), gg = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gg.addColorStop(0, 'rgba(255,214,150,0.55)'); gg.addColorStop(0.5, 'rgba(255,200,130,0.18)'); gg.addColorStop(1, 'rgba(255,200,130,0)'); gx.fillStyle = gg; gx.fillRect(0, 0, 64, 64);
      this.glowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      inst(new THREE.PlaneGeometry(15, 15).rotateX(-Math.PI / 2), this.glowMat, by.lamp, (p, k, m) => { const fx = Math.sin(p.ry), fz = Math.cos(p.ry); m.setMatrixAt(k, M.makeTranslation(p.x + fx * 1.7, 0.035, p.z + fz * 1.7)); this.lampPts.push([p.x + fx * 1.7, p.z + fz * 1.7]); }, false);
    }
    if (by.umbrella) inst(propGeo('umbrella'), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), by.umbrella, (p, k, m) => { m.setMatrixAt(k, place(p)); m.setColorAt(k, col.setHex(UMBRELLA_COLS[p.c])); });
    if (by.towel) inst(propGeo('towel'), vmat(), by.towel, (p, k, m) => { m.setMatrixAt(k, place(p)); m.setColorAt(k, col.setHex(UMBRELLA_COLS[(p.c + 2) % 6])); }, false);
    if (by.cont) { const all = []; for (const p of by.cont) for (let n = 0; n < p.n; n++) all.push({ ...p, y: gy(p) + n * 2.6, c: (p.c + n) % 6 }); inst(propGeo('cont'), vmat(), all, (p, k, m) => { m.setMatrixAt(k, place(p, p.y)); m.setColorAt(k, col.setHex(CONT_COLS[p.c])); }); }

    // ---- extra street furniture and rooftop plant (for looks: nothing here blocks the way)
    const bins = [], hyds = [], sigs = [], acs = [], tanks = [], vents = [];
    (by.lamp || []).forEach((p, k) => {
      const fx = Math.sin(p.ry), fz = Math.cos(p.ry), ax = fz, az = -fx;
      if (k % 4 === 1) bins.push({ x: p.x + ax * 2.6 - fx * 0.5, z: p.z + az * 2.6 - fz * 0.5, ry: p.ry });
      if (k % 6 === 3) hyds.push({ x: p.x - ax * 3.2 + fx * 0.05, z: p.z - az * 3.2 + fz * 0.05, ry: p.ry });
    });
    for (const x of C.cross) for (const s of [1, -1]) { const px = x.x + s * (x.w / 2 + 0.85), pz = x.z + s * (x.d / 2 + 0.85); if (landSd(px, pz) < -4 && C.groundY(px, pz) > 0.1) sigs.push({ x: px, z: pz, ry: (-s * Math.PI) / 2, k: s > 0 ? 0 : 2 }); }
    B.forEach((b) => {
      const w = b.x1 - b.x0, d = b.z1 - b.z0, y = CURB + b.h, r = (n) => hash(b.s * 97 + n);
      if (b.house || b.di === 3 || b.top || w < 9 || d < 9) return;
      const n = b.di === 4 || b.di === 5 ? 1 : 1 + Math.floor(r(1) * 3);
      for (let i = 0; i < n; i++) acs.push({ x: mix(b.x0 + 2.4, b.x1 - 2.4, r(2 + i)), z: mix(b.z0 + 2.4, b.z1 - 2.4, r(7 + i)), y, ry: (Math.floor(r(11 + i) * 4) * Math.PI) / 2 });
      if (b.di === 0 && b.h > 11 && r(20) > 0.5) tanks.push({ x: mix(b.x0 + 3, b.x1 - 3, r(21)), z: mix(b.z0 + 3, b.z1 - 3, r(22)), y, ry: 0 });
      if (r(30) > 0.35) vents.push({ x: mix(b.x0 + 1.5, b.x1 - 1.5, r(31)), z: mix(b.z0 + 1.5, b.z1 - 1.5, r(32)), y, ry: 0 });
    });
    if (bins.length) inst(propGeo('bin'), vmat(), bins, (p, k, m) => m.setMatrixAt(k, place(p, gy(p))));
    if (hyds.length) inst(propGeo('hydrant'), vmat(), hyds, (p, k, m) => m.setMatrixAt(k, place(p, gy(p))));
    if (sigs.length) {
      inst(propGeo('signal'), vmat(), sigs, (p, k, m) => m.setMatrixAt(k, place(p, gy(p))));
      inst(propGeo('signalLamps'), new THREE.MeshBasicMaterial({ vertexColors: true }), sigs, (p, k, m) => m.setMatrixAt(k, place(p, gy(p))), false);
    }
    for (const [t, list] of [['ac', acs], ['tank', tanks], ['vent', vents]]) if (list.length) inst(propGeo(t), vmat(), list, (p, k, m) => m.setMatrixAt(k, place(p, p.y)));

    // ---- lights that follow you at night, and glowing rings for places and objectives
    this.pts = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffd9a0, 0, 26, 1.6); l.position.y = 5.6; S.add(l); return l; });
    const rc = document.createElement('canvas'); rc.width = 4; rc.height = 64; const rx = rc.getContext('2d'), rg = rx.createLinearGradient(0, 0, 0, 64); rg.addColorStop(0, 'rgba(255,255,255,0)'); rg.addColorStop(1, 'rgba(255,255,255,0.85)'); rx.fillStyle = rg; rx.fillRect(0, 0, 4, 64);
    const rt = new THREE.CanvasTexture(rc), rgeo = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, 0.5, 0);
    for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(rgeo, new THREE.MeshBasicMaterial({ map: rt, color: 0xffd23d, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.visible = false; S.add(m); this.rings.push(m); }
  }

  /** list: [{ x, z, r, col, h }] */
  markers(list, t) {
    const C = getCity();
    this.rings.forEach((m, k) => { const q = list[k]; m.visible = !!q; if (!q) return; m.position.set(q.x, C.groundY(q.x, q.z) + 0.03, q.z); const p = 1 + Math.sin(t * 3 + k) * 0.05; m.scale.set(q.r * p, q.h || 1.6, q.r * p); m.material.color.setHex(q.col); });
  }

  /** clock = seconds into the day. */
  setTime(clock) {
    const h = (clock / DAY) * 24, a = ((h - 5) / 16) * Math.PI, d = Math.min(1, Math.max(0, Math.sin(a) * 1.7 + 0.12)), n = 1 - sstep(0.02, 0.4, d);
    this.night.value = n;
    const low = sstep(0.0, 0.3, d) * (1 - sstep(0.3, 0.75, d));
    if (Math.sin(a) > -0.08) this.sunDir.set(Math.cos(a) * 0.85, Math.max(Math.sin(a), 0.12), 0.42).normalize(); else this.sunDir.set(-0.45, 0.8, 0.35).normalize();
    const c = (x, y, t) => new THREE.Color(x).lerp(new THREE.Color(y), t);
    this.sun.color.copy(c(0xffa060, 0xfff2de, sstep(0.1, 0.6, d))).lerp(new THREE.Color(0x8fa8d8), n); this.sun.intensity = 0.95 * n + 2.6 * (1 - n) * (0.45 + 0.55 * d);
    this.hemi.color.copy(c(0x5468a2, 0xbfd9ff, 1 - n)); this.hemi.groundColor.copy(c(0x2c3348, 0x8a8f80, 1 - n)); this.hemi.intensity = 1.5 + 0.3 * (1 - n);
    const top = c(0x060b1c, 0x2470d0, 1 - n).lerp(new THREE.Color(0x3a5a9a), low * 0.35), hor = c(0x1c2740, 0xbfe0f5, 1 - n).lerp(new THREE.Color(0xff9a5a), low * 0.7);
    this.skyU.top.value.copy(top); this.skyU.hor.value.copy(hor); this.skyU.sun.value.copy(this.sunDir); this.skyU.sunCol.value.copy(c(0xffb070, 0xfff4e0, d)).multiplyScalar(n > 0.9 ? 0.5 : 1); this.skyU.sunset.value = low;
    this.scene.fog.color.copy(hor); this.scene.fog.near = 150 - 40 * n; this.scene.fog.far = 900 - 250 * n;
    this.seaU.uDeep.value.copy(c(0x04121f, 0x0e5486, 1 - n)); this.seaU.uShallow.value.copy(c(0x0a2c3a, 0x35c4bd, 1 - n));
    if (this.bulbMat) { this.bulbMat.color.setScalar(0.33 + n * 1.1); this.bulbMat.color.b *= 0.75; this.glowMat.opacity = n * 0.9; }
    if (this.bloom) this.bloom.strength = 0.12 + n * 0.3;
    this.r.toneMappingExposure = 0.96 + n * 0.1;
    setCarEnv(0.14 + 0.86 * (1 - n) * (0.55 + 0.45 * d));      // car reflections fade with the daylight
  }

  /** Each frame: move the shadow box and night lights with the player, hide the roof of the place they are in. */
  update(x, z, poiId, gates) {
    this.time.value = (performance.now() / 1000) % 3600;
    this.skyMesh.position.set(x, 0, z);
    // the shadow box moves in whole steps, so shadow edges do not crawl as you walk
    const half = this.q === 'high' ? 70 : 62, step = (half * 2) / (this.q === 'high' ? 4096 : 2048) * 8, sx = Math.round(x / step) * step, sz = Math.round(z / step) * step;
    this.sun.target.position.set(sx, 0, sz); this.sun.position.set(sx + this.sunDir.x * 200, this.sunDir.y * 200, sz + this.sunDir.z * 200);
    for (const [id, m] of this.roofs) m.visible = id !== poiId;
    for (const m of this.gateMeshes) m.visible = !((gates >> m.userData.g) & 1);
    const n = this.night.value;
    if (n > 0.05 && this.q !== 'low') {
      const near = this.lampPts.map((p) => [(p[0] - x) ** 2 + (p[1] - z) ** 2, p]).filter((q) => q[0] < 1600).sort((a, b) => a[0] - b[0]);
      this.pts.forEach((l, k) => { const q = near[k]; l.intensity = q ? 16 * n : 0; if (q) { l.position.x = q[1][0]; l.position.z = q[1][1]; } });
    } else for (const l of this.pts) l.intensity = 0;
  }
  render() { if (this.composer && this.q === 'high') this.composer.render(); else this.r.render(this.scene, this.camera); }
}
