// The sky: clouds with real depth, marched through a block of 3D noise a strip at a time into a panorama. Everything else that
// needs the sky (haze, water, windows, paint) reads that picture, so the whole city agrees on the weather.
import * as THREE from 'three';
import { SKY_AT, light } from './shade.js';

const QUAD = new THREE.PlaneGeometry(2, 2), CAM = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const VS = 'out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const pass = (uniforms, fragmentShader) => { const m = new THREE.Mesh(QUAD, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms, vertexShader: VS, fragmentShader })); m.frustumCulled = false; const s = new THREE.Scene(); s.add(m); s.matrixWorldAutoUpdate = false; return { scene: s, u: uniforms, mat: m.material }; };

const NOISE = `precision highp float; in vec2 vUv; out vec4 o; uniform float uZ;
  vec3 h3(vec3 p, float n) { p = mod(p, n); p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
  float worley(vec3 p, float n) { p *= n; vec3 i = floor(p), f = p - i; float d = 1.0; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 g = vec3(x, y, z), r = g + h3(i + g, n) - f; d = min(d, dot(r, r)); } return 1.0 - sqrt(d); }
  float value(vec3 p, float n) { p *= n; vec3 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); vec2 e = vec2(0, 1);
    #define H(q) h3(i + q, n).x
    return mix(mix(mix(H(e.xxx), H(e.yxx), f.x), mix(H(e.xyx), H(e.yyx), f.x), f.y), mix(mix(H(e.xxy), H(e.yxy), f.x), mix(H(e.xyy), H(e.yyy), f.x), f.y), f.z); }
  void main() { vec3 p = vec3(vUv, uZ);
    float perlin = value(p, 4.0) * 0.53 + value(p + 0.3, 8.0) * 0.27 + value(p + 0.7, 16.0) * 0.14 + value(p, 32.0) * 0.06;
    float w1 = worley(p, 4.0) * 0.625 + worley(p, 8.0) * 0.25 + worley(p, 16.0) * 0.125, w2 = worley(p, 8.0) * 0.625 + worley(p, 16.0) * 0.25 + worley(p, 32.0) * 0.125;
    float pw = clamp((perlin - (w1 - 1.0) * -0.5 * 0.0 - (1.0 - w1) * 0.55) / (1.0 - (1.0 - w1) * 0.55), 0.0, 1.0);
    o = vec4(pw, w1, w2, value(p + 0.13, 6.0) * 0.6 + value(p + 0.41, 12.0) * 0.4); }`;

const PAINT = `precision highp float; precision highp sampler3D; in vec2 vUv; out vec4 o;
  uniform sampler3D uNoise; uniform vec3 uTop, uMid, uGlow, uCloud, uSunDir, uSunCol; uniform float uSun, uNight, uWind, uCover, uDusk, uTurn;
  const float R = 640000.0, LOW = 1150.0, HIGH = 3300.0;
  float hit(float y, float h) { return -R * y + sqrt(R * R * y * y + 2.0 * R * h + h * h); }
  float dens(vec3 p, float h, bool fine) {
    vec2 w = vec2(uWind, uWind * 0.35);
    float big = texture(uNoise, vec3((p.xz + w) * 0.0000335, 0.37)).a, cover = smoothstep(0.60 - uCover * 0.42, 0.92 - uCover * 0.42, big);
    if (cover < 0.02) return 0.0;
    vec4 n = texture(uNoise, vec3(p.xz + w, p.y * 1.25) * 0.000128);
    float round_ = smoothstep(0.0, 0.10, h) * smoothstep(0.30 + 0.70 * cover, 0.10 + 0.34 * cover, h); // flat bottoms, heaped tops
    float s = n.r * round_ - (1.0 - cover) * 0.62;
    s = clamp(s / (1.0 - (1.0 - cover) * 0.62), 0.0, 1.0);
    if (fine && s > 0.0) { vec4 d = texture(uNoise, vec3(p.xz + w * 1.3, p.y) * 0.00074); s = clamp((s - (1.0 - d.b) * 0.34 * (1.0 - s * 0.6)) / 0.80, 0.0, 1.0); }
    return s * mix(0.55, 1.25, h);
  }
  float hg(float c, float g) { return (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5) * 0.0796; }
  vec3 clear(vec3 d) {
    float y = d.y, s = max(dot(d, uSunDir), 0.0); vec2 f = normalize(d.xz + 1e-5), sf = normalize(uSunDir.xz + 1e-5); float side = 0.5 + 0.5 * dot(f, sf);
    vec3 c = mix(uMid, uTop, 1.0 - exp(-y * 3.4));
    float low = exp(-y * mix(8.5, 5.5, uDusk)); // the bright band along the horizon, warm and wide on the side the sun sets
    c = mix(c, uGlow * mix(0.72, 1.18, side), low * 0.86);
    c += uDusk * (vec3(1.0, 0.30, 0.055) * exp(-y * 13.0) * pow(side, 3.0) * 0.85 + vec3(0.62, 0.10, 0.30) * exp(-pow(abs(y - 0.16), 2.0) * 42.0) * pow(side, 2.0) * 0.36);
    c += uSunCol * uSun * (pow(s, 5.0) * 0.075 + pow(s, 48.0) * 0.17 + pow(s, 420.0) * 0.55);
    return c;
  }
  void main() {
    float el = clamp((vUv.y - 0.004) / 0.992, 0.0, 1.0); el = el * el * 1.5707963; float az = (vUv.x - 0.5) * 6.2831853;
    vec3 d = vec3(sin(az) * cos(el), sin(el), cos(az) * cos(el)), c = clear(d);
    float s = dot(d, uSunDir);
    { // thin high cloud, streaked by the wind
      vec2 q = d.xz * hit(d.y, 8200.0) * 0.00001 + uWind * 0.0000042; vec2 z = vec2(q.x * 0.8 + q.y * 0.6, (q.y * 0.8 - q.x * 0.6) * 3.4);
      float k = texture(uNoise, vec3(z * 0.55, 0.2)).a * 0.6 + texture(uNoise, vec3(z * 1.9, 0.6)).a * 0.4;
      k = smoothstep(0.50, 0.86, k) * smoothstep(0.02, 0.25, d.y) * 0.46;
      c = mix(c, uCloud * 0.86 + uSunCol * uSun * (0.14 + 0.5 * pow(max(s, 0.0), 6.0)), k);
    }
    float a = hit(d.y, LOW), b = min(hit(d.y, HIGH), a + 15000.0), T = 1.0, seen = 0.0, weight = 0.0; vec3 L = vec3(0.0);
    vec3 sunDir = normalize(vec3(uSunDir.x, max(uSunDir.y, 0.07), uSunDir.z)); if (uNight > 0.5) sunDir = normalize(vec3(-uSunDir.x, max(-uSunDir.y, 0.2), -uSunDir.z));
    vec3 beam = mix(uSunCol * uSun * 3.1, vec3(0.14, 0.18, 0.30), uNight), sky = mix(uTop, uCloud, 0.62);
    float phase = mix(hg(s, 0.72), hg(s, -0.16), 0.55) * 6.3, jit = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))) + uTurn);
    const int N = STEPS; float far_ = (b - a) / 46.0, dt = far_, t = a + dt * mix(0.5, jit, 0.6); bool in_ = false; // two pictures in a row start their steps differently, and the sky fades between them
    if (a < 90000.0) for (int i = 0; i < N && t < b; i++, t += dt) {
      vec3 p = d * t; float h = (length(vec3(p.x, p.y + R, p.z)) - R - LOW) / (HIGH - LOW); if (h < 0.0 || h > 1.0) continue;
      p.y = LOW + h * (HIGH - LOW); float n = dens(p, h, true); if (n < 0.004) { in_ = false; dt = far_; continue; }
      if (FINE && !in_) { in_ = true; dt = far_ * 0.25; t -= far_ * 0.875; continue; } // just went in: back up and take short steps, or the edges fray
      float od = 0.0, st = 70.0; vec3 q = p; for (int j = 0; j < 5; j++) { q += sunDir * st; float qh = (q.y - LOW) / (HIGH - LOW); if (qh > 1.0) break; od += dens(q, qh, j < 2) * st; st *= 1.75; }
      float ex = n * 0.0075, tr = exp(-ex * dt), through = max(exp(-od * 0.0062), exp(-od * 0.0015) * 0.38), powder = 1.0 - exp(-n * 9.0);
      vec3 lit = beam * through * phase * mix(0.55, 1.0, powder) + sky * mix(0.40, 1.0, h) * 0.95;
      L += T * (1.0 - tr) * lit; seen += T * (1.0 - tr) * t; weight += T * (1.0 - tr); T *= tr; if (T < 0.015) { T = 0.0; break; }
    }
    if (weight > 0.0) { float far = 1.0 - exp(-seen / weight * 0.000026), k = 1.0 - T; vec3 col = L / max(k, 1e-3); col = mix(col, c, far); c = mix(c, col, k * smoothstep(0.0, 0.035, d.y)); T = mix(1.0, T, smoothstep(0.0, 0.035, d.y)); }
    o = vec4(c, T);
  }`;

export class Sky {
  /** uniforms: the colours of the hour (uTop, uMid, uGlow, uCloud, uSunDir, uSunCol, uSun, uNight). fine: a sharper picture. */
  constructor(renderer, uniforms, fine) {
    this.r = renderer; this.w = fine ? 3072 : 1024; this.h = fine ? 640 : 256; this.parts = fine ? 96 : 48; this.row = 0; this.fine = fine;
    const n = 64, noise = this.noise = new THREE.WebGL3DRenderTarget(n, n, n, { depthBuffer: false });
    Object.assign(noise.texture, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat });
    const make = pass({ uZ: { value: 0 } }, NOISE);
    this.keep(() => { for (let z = 0; z < n; z++) { make.u.uZ.value = (z + 0.5) / n; renderer.setRenderTarget(noise, z); renderer.render(make.scene, CAM); } });
    make.mat.dispose();
    const rt = (mips) => { const t = new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: mips, minFilter: mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter }); t.texture.wrapS = THREE.RepeatWrapping; return t; };
    this.sets = [rt(false), rt(false), rt(false)]; this.out = rt(true); // two finished skies to fade between, and the one being painted
    this.wind = { value: 0 }; this.cover = { value: 0.5 }; this.dusk = { value: 0 };
    // the colours are frozen while a picture is painted, or it would have stripes
    this.now = {}; this.live = uniforms;
    for (const k of ['uTop', 'uMid', 'uGlow', 'uCloud', 'uSunDir', 'uSunCol']) this.now[k] = { value: new THREE.Vector3() };
    for (const k of ['uSun', 'uNight', 'uWind', 'uCover', 'uDusk']) this.now[k] = { value: 0 };
    this.paint = pass({ uNoise: { value: noise.texture }, uTurn: { value: 0 }, ...this.now }, PAINT.replace('STEPS', fine ? '110' : '46').replace('FINE', fine ? 'true' : 'false'));
    this.blend = pass({ uA: { value: null }, uB: { value: null }, uK: { value: 0 } }, 'precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uA, uB; uniform float uK; void main(){ o = mix(texture(uA, vUv), texture(uB, vUv), uK); }');
    light.uSkyMap.value = this.out.texture;
  }
  /** Run a few draws without leaving a trace in the renderer's settings. */
  keep(fn) { const r = this.r, t = r.getRenderTarget(), a = r.autoClear, m = r.toneMapping; r.autoClear = false; r.toneMapping = THREE.NoToneMapping; fn(); r.autoClear = a; r.toneMapping = m; r.setRenderTarget(t); }
  /** Take over the colours of the hour. Returns how much they changed since the last time. */
  freeze() { let d = 0; for (const k in this.now) { const from = this.live[k] || { uWind: this.wind, uCover: this.cover, uDusk: this.dusk }[k], to = this.now[k]; if (to.value.isVector3) { if (k !== 'uSunDir') d = Math.max(d, Math.abs(to.value.x - from.value.x), Math.abs(to.value.y - from.value.y), Math.abs(to.value.z - from.value.z)); to.value.copy(from.value); } else { if (k !== 'uWind') d = Math.max(d, Math.abs(to.value - from.value)); to.value = from.value; } } return d; }
  strip(rt, y0, y1) { rt.scissorTest = true; rt.scissor.set(0, y0, this.w, y1 - y0); this.r.setRenderTarget(rt); this.r.render(this.paint.scene, CAM); }
  /** Call once a frame. The first call, and jump = true, paint the whole sky at once. */
  update(jump = false) {
    const { sets, h } = this;
    const show = !this.ready || jump || (this.turn = ((this.turn || 0) + 1) % 3) === 0; // the fade takes a second and a half: a third of its steps are plenty
    this.keep(() => {
      if (!this.ready || jump) { this.ready = true; this.freeze(); for (const s of sets.slice(0, 2)) this.strip(s, 0, h); this.row = 0; }
      else {
        // at noon and at night it can take its time
        if (this.row === 0) { this.parts = (this.fine ? 96 : 48) * (this.freeze() < 0.012 ? 2 : 1); this.paint.u.uTurn.value = (this.paint.u.uTurn.value + 0.5) % 1; }
        this.strip(sets[2], Math.round((this.row / this.parts) * h), Math.round(((this.row + 1) / this.parts) * h));
        if (++this.row === this.parts) { this.row = 0; sets.push(sets.shift()); }
      }
      if (!show) return;
      const u = this.blend.u; u.uA.value = sets[0].texture; u.uB.value = sets[1].texture; u.uK.value = this.row / this.parts;
      this.r.setRenderTarget(this.out); this.r.render(this.blend.scene, CAM);
    });
  }
}

/** The dome you see: the picture, plus what must stay sharp: the sun, the moon and the stars. */
export function domeMaterial(uniforms) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; uniform float uT, uStars, uSun, uNight; uniform vec3 uSunDir, uSunCol; ${SKY_AT}
      float h(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      void main(){
        vec3 d = normalize(vP); float v = sqrt(clamp(asin(clamp(d.y, 0.0, 1.0)) / 1.5707963, 0.0, 1.0));
        vec4 s = textureLod(uSkyMap, vec2(atan(d.x, d.z) * 0.15915494 + 0.5, v * 0.992 + 0.004), 0.0); vec3 c = s.rgb;
        float open = s.a * s.a, y = d.y;
        if (uStars > 0.01) { // a few bright ones, many faint ones, all twinkling a little
          vec3 q = d * 190.0, i = floor(q), f = fract(q) - 0.5; float r = h(i), k = smoothstep(0.991, 1.0, r);
          float b = k * smoothstep(0.30, 0.02, length(f - (vec3(h(i + 3.0), h(i + 7.0), h(i + 11.0)) - 0.5) * 0.5));
          c += b * b * 2.6 * uStars * open * smoothstep(0.05, 0.4, y) * (0.75 + 0.25 * sin(uT * 3.0 + r * 900.0)) * mix(vec3(0.7, 0.82, 1.0), vec3(1.0, 0.86, 0.7), h(i + 5.0));
        }
        float z = distance(d, uSunDir), low = 1.0 - smoothstep(0.02, 0.35, uSunDir.y);
        float disc = 1.0 - smoothstep(0.0125 + low * 0.008, 0.0145 + low * 0.009, z);
        c += uSunCol * uSun * disc * mix(9.0, 3.2, low) * open * smoothstep(-0.004, 0.004, y);
        float m = distance(d, -uSunDir), moon = (1.0 - smoothstep(0.0125, 0.0140, m)) * uNight * smoothstep(0.0, 0.01, y);
        if (m < 0.09) { vec3 a = normalize(cross(uSunDir, vec3(0, 1, 0))), b = cross(a, uSunDir); vec2 p = vec2(dot(d, a), dot(d, b)) / 0.014; float sea = 0.5 + 0.5 * sin(p.x * 5.0 + 2.0 * sin(p.y * 4.0)) * sin(p.y * 6.0 + p.x * 2.0);
          c = mix(c, vec3(1.25, 1.22, 1.12) * (0.72 + 0.28 * smoothstep(0.35, 0.65, sea)) * sqrt(max(1.0 - dot(p, p) * 0.75, 0.05)), moon * open); c += vec3(0.20, 0.24, 0.34) * uNight * open * exp(-m * 42.0) * 0.5; }
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
