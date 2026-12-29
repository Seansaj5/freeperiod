// Fire from the exhausts, as a camera behind a real car sees it: mostly a lick of a hand's length that is gone in two to five
// frames, blue-white in the pipe, orange outside, torn and different every time; now and then a burst of half a metre; on nitro a
// short blue cone. Every pipe has a small invisible box behind it whose pixels walk through thin glowing gas, so there is nothing
// solid and no edge. A box is only drawn while something burns in it.
import * as THREE from 'three';
import { GLOW, BURST } from './exhaust.js';

const POPS = 2; // pops that can burn in one pipe at a time
const SIDE = 0.24, UP = 0.26, DOWN = 0.17, LONG = 0.86, OUT = 0.03; // the box, in metres from the mouth of the pipe

const VERT = /* glsl */ `
varying vec3 vP; varying vec3 vEye;
void main() {
  vP = position; vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const FRAG = /* glsl */ `
varying vec3 vP; varying vec3 vEye;
uniform float uT, uJet, uR, uWind, uGlow, uBright, uReach, uLong; uniform vec4 uPop[${POPS}]; // a pop: age, length, a number of its own, how bright now

float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1130, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) {
  vec3 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}

void main() {
  vec3 d = normalize(vP - vEye), sum = vec3(0.0);
  if (uGlow > 0.004 && d.z > 0.05) { // light on the inside of the pipe, seen through its mouth
    vec3 q = vP + d * ((0.02 - vP.z) / d.z); float r = length(q.xy) / uR;
    sum += mix(vec3(1.3, 0.36, 0.06), vec3(0.08, 0.20, 0.8), uJet) * uGlow * exp(-r * r * 1.3) * 0.36 * (0.35 + 1.1 * noise(vec3(q.xy / uR * 1.7, uT * 47.0))) * smoothstep(0.05, 0.45, d.z);
  }
  // only the stretch of the ray that runs through the gas is worth walking
  float a2 = dot(d.xy, d.xy), start = 0.0, end = 3.0;
  if (abs(d.z) > 1e-4) { float x = -vP.z / d.z, y = -(vP.z + uLong) / d.z; start = max(start, min(x, y)); end = max(x, y); }
  if (a2 > 1e-5) { float b = dot(vP.xy, d.xy), h = b * b - a2 * (dot(vP.xy, vP.xy) - uReach * uReach); if (h < 0.0) end = 0.0; else { h = sqrt(h); start = max(start, (-b - h) / a2); end = min(end, (-b + h) / a2); } }
  float ds = (end - start) / float(STEPS);
  if (ds > 0.0) {
    float t = start + ds * fract(52.9829189 * fract(dot(gl_FragCoord.xy + uT * 61.0, vec2(0.06711056, 0.00583715))));
    for (int i = 0; i < STEPS; i++, t += ds) {
      vec3 p = vP + d * t; float a = max(-p.z, 0.0); p.y -= a * a * mix(0.7, 0.0, uWind); vec3 glow = vec3(0.0); // standing still, hot gas climbs
      for (int k = 0; k < ${POPS}; k++) {
        vec4 P = uPop[k]; if (P.w <= 0.0) continue;
        float s = a / P.y; if (s > 1.2) continue;
        float big = smoothstep(0.28, 0.45, P.y);
        vec2 c = p.xy - (vec2(fract(P.z * 7.31), fract(P.z * 3.77)) - 0.5) * (a * 0.34 + uR * 0.8); // no two leave the pipe quite the same way
        c += (vec2(noise(vec3(a * 11.0 - P.x * 60.0, P.z * 17.0, 1.5)), noise(vec3(a * 11.0 - P.x * 60.0, P.z * 17.0, 8.5))) - 0.5) * uR * 2.6 * s;
        vec3 at = vec3(c * mix(34.0, 19.0, big) + P.z * 31.0, a * mix(15.0, 8.0, big) - P.x * 80.0);
        float n = noise(at) * 0.64 + noise(at * 2.3 + 4.1) * 0.36, lump = noise(vec3(P.z * 53.0, a * 10.0 - P.x * 46.0, 2.0));
        float f = length(c) / (uR * (0.32 + mix(0.75, 2.0, big) * sqrt(s) * (1.0 - 0.4 * s) + (lump - 0.5) * 0.9 * s));
        float thin = exp(-f * f * 1.8) * (0.45 + 0.55 * smoothstep(0.0, 0.2, s)) * pow(max(1.0 - s / 1.2, 0.0), mix(1.2, 0.9, big)) * smoothstep(0.24 + 0.24 * s, 0.70 + 0.14 * s, n + 0.16 * (1.0 - s)) * mix(1.0, 0.25 + 1.4 * lump, min(1.0, s * 2.5));
        vec3 tone = mix(vec3(0.55, 0.72, 2.0), vec3(2.5, 0.98, 0.20), smoothstep(0.004, 0.05, a + (n - 0.5) * 0.03));
        glow += mix(tone, vec3(1.7, 0.36, 0.045), smoothstep(0.18, 0.85, s + (n - 0.5) * 0.7)) * thin * P.w;
        glow += vec3(0.10, 0.24, 1.3) * exp(-f * f * 0.7 - a * 34.0) * P.w * 0.5; // blue round the mouth, where there is air
      }
      if (uJet > 0.01) { // nitro: a thin blue cone, with a paler one inside it
        float s = a / (0.27 * uJet); if (s < 1.15) {
          float r = length(p.xy) / uR, n = noise(vec3(p.xy * 40.0, a * 16.0 - uT * 46.0));
          glow += vec3(0.13, 0.46, 1.9) * exp(-pow(r / (0.56 - 0.30 * s), 2.0) * 1.7) * (0.35 + 0.65 * smoothstep(0.0, 0.3, s)) * pow(max(1.0 - s / 1.15, 0.0), 1.1) * (0.45 + 0.9 * n) * uJet;
          glow += vec3(0.42, 0.80, 1.6) * exp(-r * r * 16.0) * smoothstep(0.55, 0.1, s) * 0.3 * uJet;
        }
      }
      sum += glow * ds;
    }
    sum *= 9.5 - 4.0 * d.z * d.z; // looking straight in, all of it lines up
  }
  sum *= uBright; float most = max(sum.r, max(sum.g, sum.b));
  if (most < 0.004) discard;
  gl_FragColor = vec4(sum, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #ifdef TONE_MAPPING // drawn straight to the screen (low, medium), where faint edges would come out far too strong
    gl_FragColor.rgb *= smoothstep(0.0, 0.6, most);
  #endif
  gl_FragColor.a = min(0.30, most * 0.12); // it hides next to nothing of what is behind it
}`;

/** The fire of one car. detail: 0 (weak computers) .. 2. */
export class Flames {
  constructor(detail, bright) {
    this.bright = bright; this.shine = 0; // shine: how much of it the road mirrors
    this.t = 0; this.pipes = []; this.jet = 0; this.group = null; this.held = null; this.out = [0, 0, 0];
    const g = (this.box = new THREE.BoxGeometry(SIDE * 2, UP + DOWN, LONG + OUT)); g.translate(0, (UP - DOWN) / 2, (OUT - LONG) / 2);
    this.make = () => new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, defines: { STEPS: [9, 15, 20][detail] },
      uniforms: { uT: { value: 0 }, uJet: { value: 0 }, uR: { value: 0.045 }, uWind: { value: 1 }, uGlow: { value: 0 }, uBright: { value: bright }, uReach: { value: 0.1 }, uLong: { value: 0.3 }, uPop: { value: Array.from({ length: POPS }, () => new THREE.Vector4(0, 0.1, 0, 0)) } },
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
  }

  /** pipes: [[x, y, z, radius of the mouth], ...] in the frame of `car`. */
  attach(car, pipes) {
    this.detach(); this.shine = 0; const g = (this.group = new THREE.Group());
    this.pipes = pipes.map(([x, y, z, r = 0.045], i) => {
      const m = new THREE.Mesh(this.box, this.make()); m.position.set(x, y, z); m.renderOrder = 7; m.userData.noShadow = true; m.castShadow = false;
      m.material.uniforms.uR.value = r; g.add(m);
      // the same fire upside down under the road, drawn only where the road hides it: what a wet street mirrors
      const own = m.material.uniforms, twin = this.make(); for (const k in own) if (k !== 'uBright' && k !== 'uGlow') twin.uniforms[k] = own[k];
      twin.depthFunc = THREE.GreaterDepth; const w = new THREE.Mesh(this.box, twin); w.position.set(x, 0.06 - y, z); w.scale.y = -1; w.renderOrder = 6; w.userData.noShadow = true; w.visible = false; g.add(w);
      return { mesh: m, twin: w, u: m.material.uniforms, glow: 0, heat: 0, warm: 2, side: Math.sign(x) || (i ? -1 : 1), next: 0, last: new Float32Array(POPS * 2) };
    });
    car.add(g); return g;
  }
  detach() { for (const p of this.pipes) { p.mesh.material.dispose(); p.twin.material.dispose(); } this.group?.removeFromParent(); this.pipes = []; this.group = null; }

  /** One pop out of pipe i, k = 0 .. 1: up to GLOW only a light inside the pipe, then a lick of 10 to 25 cm, from BURST on 40 to 70 cm. */
  pop(i, k) {
    const p = this.pipes[i]; if (!p) return;
    p.glow = Math.max(p.glow, k < GLOW ? 0.2 + k * 1.3 : 0.55 + k * 0.4); p.heat = Math.min(1, p.heat + k * 0.12);
    if (k < GLOW) return;
    const burst = k >= BURST, u = burst ? (k - BURST) / (1 - BURST) : (k - GLOW) / (BURST - GLOW), odd = 0.8 + Math.random() * 0.35;
    p.u.uPop.value[p.next].set(0.003 + Math.random() * 0.006, (burst ? 0.44 + 0.24 * u : 0.11 + 0.13 * u) * odd, Math.random(), 1e-3);
    p.last[p.next * 2] = burst ? 0.095 + 0.05 * u * odd : 0.038 + 0.045 * u * odd; p.last[p.next * 2 + 1] = burst ? 0.85 + 0.35 * u : 0.65 + 0.4 * u; // how long it burns, and how bright
    p.next = (p.next + 1) % POPS;
  }

  /** boost: is nitro burning? wind: 0 standing .. 1 fast. Returns [how much fire there is, how blue it is, where across the car]. */
  update(dt, boost, wind) {
    this.t = (this.t + dt) % 600; let fire = 0, blue = 0, x = 0, sum = 0;
    this.jet += ((boost ? 1 : 0) - this.jet) * Math.min(1, dt * (boost ? 14 : 18)); if (this.jet < 0.02) this.jet = 0;
    for (const p of this.pipes) {
      const u = p.u; let long = this.jet * 0.31, wide = this.jet ? 1.2 : 0, own = 0;
      for (let i = 0; i < POPS; i++) {
        const v = u.uPop.value[i]; if (v.w <= 0) continue; const left = 1 - v.x / p.last[i * 2];
        if (left <= 0) { v.w = 0; continue; }
        if (dt || v.w === 1e-3) v.w = p.last[i * 2 + 1] * Math.sqrt(left) * (0.62 + Math.random() * 0.6); // uneven from one frame to the next
        long = Math.max(long, v.y * 1.2); wide = Math.max(wide, v.y > 0.3 ? 4.2 : 2.6); own = Math.max(own, v.w * (v.y > 0.3 ? 1 : 0.3)); if (!this.held) v.x += dt;
      }
      p.heat = Math.max(0, Math.min(1, p.heat + (boost ? dt * 0.16 : -dt * 0.22))); p.glow = Math.max(0, p.glow - dt * 11);
      u.uT.value = this.t; u.uJet.value = this.jet * (0.93 + Math.random() * 0.1); u.uWind.value = wind; u.uGlow.value = Math.max(p.glow * p.glow, this.jet * 0.3, p.heat * p.heat * 0.3); u.uLong.value = long; u.uReach.value = u.uR.value * wide;
      const burning = long > 0;
      p.mesh.visible = burning || u.uGlow.value > 0.004 || p.warm > 0; p.twin.visible = (burning && this.shine > 0.03) || p.warm > 0; p.twin.material.uniforms.uBright.value = this.shine * this.bright; if (p.warm > 0) p.warm--; // drawn once at the start, empty, so that its program is ready before the first pop
      own = Math.max(own, p.glow * p.glow * 0.07); fire = Math.max(fire, own); sum += own; x += own * p.mesh.position.x;
    }
    if (this.jet > 0) { blue = this.jet * 0.12 / (this.jet * 0.12 + fire); fire = Math.max(fire, this.jet * 0.12); }
    const o = this.out; o[0] = fire; o[1] = blue; o[2] = sum > 0 ? x / sum : 0; return o;
  }
}
