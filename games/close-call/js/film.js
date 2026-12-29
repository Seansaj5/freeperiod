// The last step of every frame on the settings that render in high dynamic range: film curve, colour, a hint of lens.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FILM, light } from './shade.js';
import { RUSH, uRush } from './rush.js';

/** Is this pixel not a number, or infinite? Asked by its bits, as graphics chips may skip isnan(). The glow would spread one such pixel into a black square. */
export const BROKEN = 'bool broken(vec4 c) { return any(equal(floatBitsToUint(c) & uvec4(0x7f800000u), uvec4(0x7f800000u))); }';
/** Keeps broken pixels out of the glow. bloom: an UnrealBloomPass. */
export function guardGlow(bloom) {
  const m = bloom.materialHighPassFilter, a = 'vec4 texel = texture2D( tDiffuse, vUv );';
  if (!m.fragmentShader.includes(a)) throw new Error('film.js: three.js changed the glow');
  m.fragmentShader = BROKEN + m.fragmentShader.replace(a, a + ' if (broken(texel)) texel = vec4(0.0); texel.rgb = min(texel.rgb, vec3(24.0));'); // one mad pixel on an edge would light up a whole square
  return bloom;
}
/** The glow around bright things. It is not laid over the picture, which would have to be smoothed (MSAA) a second time for it: FilmPass adds it, from `picture`. */
export class Glow extends UnrealBloomPass {
  /** sharp: pixels a CSS pixel the blur was tuned at. The glow keeps that width when the picture is drawn with fewer. */
  constructor(sharp, ...how) { super(...how); this.sharp = sharp; guardGlow(this); }
  get picture() { return this.renderTargetsHorizontal[0].texture; }
  setSize(w, h) {
    super.setSize(w, h); const k = Math.min(1, h / (innerHeight * this.sharp));
    this.separableBlurMaterials.forEach((m, i) => { const n = 3 + 2 * i, s = Math.max(0.6, n * k); m.uniforms.gaussianCoefficients.value = Array.from({ length: n }, (_, j) => Math.exp(-0.5 * j * j / (s * s))); });
  }
  render(r, _write, picture) {
    const auto = r.autoClear, q = this.fsQuad, to = (rt, m) => { q.material = m; r.setRenderTarget(rt); q.render(r); }; r.autoClear = false;
    this.highPassUniforms.tDiffuse.value = picture.texture; this.highPassUniforms.luminosityThreshold.value = this.threshold; to(this.renderTargetBright, this.materialHighPassFilter);
    let from = this.renderTargetBright;
    this.separableBlurMaterials.forEach((m, i) => { const u = m.uniforms, a = this.renderTargetsHorizontal[i], b = this.renderTargetsVertical[i]; u.colorTexture.value = from.texture; u.direction.value = UnrealBloomPass.BlurDirectionX; to(a, m); u.colorTexture.value = a.texture; u.direction.value = UnrealBloomPass.BlurDirectionY; to(b, m); from = b; });
    const c = this.compositeMaterial.uniforms; c.bloomStrength.value = this.strength; c.bloomRadius.value = this.radius; to(this.renderTargetsHorizontal[0], this.compositeMaterial); r.autoClear = auto;
  }
}

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const GRAIN = '(fract(52.9829189 * fract(dot(gl_FragCoord.xy + uT * 5.588, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0'; // no bands in the sky
/**
 * The picture is drawn with fewer pixels than the screen has. This works out the ones between: it finds which way an edge runs from
 * twelve neighbours and stretches the filter along it, so edges stay thin and smooth (the idea of AMD's FSR 1, by Timothy Lottes).
 */
const ENLARGE = `precision highp float; uniform sampler2D uS; uniform float uT;
  float lum(vec3 c) { return dot(c, vec3(0.5, 1.0, 0.5)); }
  void lean(inout vec2 dir, inout float len, float w, float a, float b, float c, float d, float e) { // a above, b left, c here, d right, e below
    float x = d - b, k = max(abs(d - c), abs(c - b)), l = clamp(abs(x) / max(k, 1e-5), 0.0, 1.0); dir.x += x * w; len += l * l * w;
    float y = e - a; k = max(abs(e - c), abs(c - a)); l = clamp(abs(y) / max(k, 1e-5), 0.0, 1.0); dir.y += y * w; len += l * l * w; }
  void tap(inout vec4 sum, vec2 at, vec2 dir, vec2 len, float lob, float end, vec3 c) {
    vec2 v = vec2(dot(at, dir), dot(at, vec2(-dir.y, dir.x))) * len; float d = min(dot(v, v), end), a = lob * d - 1.0, b = 0.4 * d - 1.0; b = 1.5625 * b * b - 0.5625; float w = a * a * b; sum += vec4(c * w, w); }
  void main() {
    ivec2 top = textureSize(uS, 0) - 1; vec2 p = gl_FragCoord.xy * uK - 0.5, fp = floor(p); p -= fp; ivec2 o = ivec2(fp);
    #define AT(x, y) texelFetch(uS, clamp(o + ivec2(x, y), ivec2(0), top), 0).rgb
    vec3 f = AT(0, 0), g = AT(1, 0), j = AT(0, 1), k = AT(1, 1), lo = min(min(f, g), min(j, k)), hi = max(max(f, g), max(j, k)), c = mix(mix(f, g, p.x), mix(j, k, p.x), p.y);
    vec3 b = AT(0, -1), cc = AT(1, -1), e = AT(-1, 0), h = AT(2, 0), i = AT(-1, 1), l = AT(2, 1), n = AT(0, 2), q = AT(1, 2);
    float B = lum(b), C = lum(cc), E = lum(e), F = lum(f), G = lum(g), H = lum(h), I = lum(i), J = lum(j), K = lum(k), L = lum(l), N = lum(n), O = lum(q);
    vec2 dir = vec2(0.0); float len = 0.0;
    lean(dir, len, (1.0 - p.x) * (1.0 - p.y), B, E, F, G, J); lean(dir, len, p.x * (1.0 - p.y), C, F, G, H, K); lean(dir, len, (1.0 - p.x) * p.y, F, I, J, K, N); lean(dir, len, p.x * p.y, G, J, K, L, O);
    float r = dot(dir, dir); if (r > 6e-5) { // else as good as flat: the plain mix does
      dir *= inversesqrt(r); len *= 0.5; len *= len; float s = 1.0 / max(abs(dir.x), abs(dir.y)), lob = 0.5 - 0.29 * len, end = 1.0 / lob; vec2 two = vec2(1.0 + (s - 1.0) * len, 1.0 - 0.5 * len); vec4 sum = vec4(0.0);
      tap(sum, vec2(0.0, -1.0) - p, dir, two, lob, end, b); tap(sum, vec2(1.0, -1.0) - p, dir, two, lob, end, cc); tap(sum, vec2(-1.0, 0.0) - p, dir, two, lob, end, e); tap(sum, -p, dir, two, lob, end, f);
      tap(sum, vec2(1.0, 0.0) - p, dir, two, lob, end, g); tap(sum, vec2(2.0, 0.0) - p, dir, two, lob, end, h); tap(sum, vec2(-1.0, 1.0) - p, dir, two, lob, end, i); tap(sum, vec2(0.0, 1.0) - p, dir, two, lob, end, j);
      tap(sum, vec2(1.0, 1.0) - p, dir, two, lob, end, k); tap(sum, vec2(2.0, 1.0) - p, dir, two, lob, end, l); tap(sum, vec2(0.0, 2.0) - p, dir, two, lob, end, n); tap(sum, vec2(1.0, 2.0) - p, dir, two, lob, end, q);
      c = clamp(sum.rgb / max(sum.a, 1e-4), lo, hi); }
    gl_FragColor = vec4(c + ${GRAIN}, 1.0);
  }`;
/** Bring back the crispness that smoothing takes, as far as it goes without halos. */
const CRISP = `precision highp float; uniform sampler2D uS; uniform float uSharp, uT;
  void main() {
    ivec2 o = ivec2(gl_FragCoord.xy), top = textureSize(uS, 0) - 1;
    #define AT(x, y) texelFetch(uS, clamp(o + ivec2(x, y), ivec2(0), top), 0).rgb
    vec3 c = AT(0, 0), a = AT(1, 0), b = AT(-1, 0), d = AT(0, 1), e = AT(0, -1), lo = min(min(a, b), min(d, e)), hi = max(max(a, b), max(d, e));
    vec3 k = max(-lo / max(4.0 * hi, vec3(1e-3)), (1.0 - hi) / min(4.0 * lo - 4.0, vec3(-1e-3))); float w = max(-0.1875, min(max(k.r, max(k.g, k.b)), 0.0)) * uSharp;
    gl_FragColor = vec4((c + (a + b + d + e) * w) / (1.0 + 4.0 * w) + ${GRAIN}, 1.0);
  }`;

export class FilmPass extends Pass {
  /** sharp: how much to sharpen, 0 to 1. glow: a Glow, whose light is added here. */
  constructor(sharp = 0, glow = null) {
    super(); this.glow = glow; this.size = new THREE.Vector2(); this.small = this.big = null;
    const make = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: VS, fragmentShader }), uT = { value: 0 };
    this.u = { tDiffuse: { value: null }, uGlow: { value: null }, uFilm: light.uFilm, uRush, uT };
    this.film = make(this.u, `varying vec2 vUv; uniform sampler2D tDiffuse, uGlow; uniform float uT; ${FILM} ${BROKEN}
        vec3 look(vec2 at) { vec4 c = texture2D(tDiffuse, at); if (broken(c)) c = texture2D(tDiffuse, at + vec2(0.0, 2.0 / float(textureSize(tDiffuse, 0).y))); return broken(c) ? vec3(0.0) : film(c.rgb + texture2D(uGlow, at).rgb); }
        ${RUSH}
        void main(){
          vec2 q = vUv - 0.5; vec3 c = rush(look(vUv));
          c *= 1.0 - smoothstep(0.30, 0.95, length(q * vec2(1.05, 0.9))) * 0.20;
          gl_FragColor = vec4(sRGBTransferOETF(vec4(c, 1.0)).rgb + ${GRAIN}, 1.0);
        }`);
    this.grow = make({ uS: { value: null }, uK: { value: new THREE.Vector2(1, 1) }, uT }, 'uniform vec2 uK;\n' + ENLARGE); this.crisp = make({ uS: { value: null }, uSharp: { value: sharp }, uT }, CRISP);
    this.quad = new FullScreenQuad(this.film);
  }
  target(old, w, h) { if (old && old.width === w && old.height === h) return old; old?.dispose(); return new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); }
  render(renderer, writeBuffer, readBuffer) {
    const { u, quad } = this, to = (rt, m, from) => { if (from) m.uniforms.uS.value = from.texture; quad.material = m; renderer.setRenderTarget(rt); quad.render(renderer); }, auto = renderer.autoClear; renderer.autoClear = false;
    u.tDiffuse.value = readBuffer.texture; u.uGlow.value = this.glow?.picture ?? null; u.uT.value = (u.uT.value + 1) % 64;
    const { x: w, y: h } = renderer.getDrawingBufferSize(this.size), out = this.renderToScreen ? null : writeBuffer, grow = readBuffer.width < w * 0.99;
    let last = this.small = this.target(this.small, readBuffer.width, readBuffer.height); to(last, this.film);
    if (grow) { this.big = this.target(this.big, w, h); this.grow.uniforms.uK.value.set(last.width / w, last.height / h); to(this.big, this.grow, last); last = this.big; }
    to(out, this.crisp, last); renderer.autoClear = auto;
  }
  dispose() { for (const m of [this.film, this.grow, this.crisp]) m.dispose(); this.small?.dispose(); this.big?.dispose(); this.quad.dispose(); }
}
