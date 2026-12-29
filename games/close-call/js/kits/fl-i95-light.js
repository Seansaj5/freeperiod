// Light painted on after dark along I-95: colour washing up piers and walls, pools of light on the ground, the beams over the guitar
// hotel and the show that runs across its glass. Nothing here lights anything else; it is all added to the picture.
import * as THREE from 'three';
import { SLOTS } from '../gfx-slots.js';
import { light } from '../shade.js';

const NIGHT = 'uniform vec4 uHour; uniform float uT;';
const add = (o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, ...o });
const _c = new THREE.Color();

/** Glowing patches for each chunk and for what stands for good, one draw call. A patch is a centre and two half axes. */
export class Wash {
  constructor(ctx, uT, per = 40, fixed = 500) {
    this.x = ctx; this.per = per; this.lists = Array.from({ length: SLOTS + 1 }, () => []); this.most = per * SLOTS + fixed; const n = this.most;
    const g = (this.g = new THREE.InstancedBufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = ['aAt', 'aU', 'aV', 'aCol'].map((k) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * (k === 'aCol' ? 4 : 3)), k === 'aCol' ? 4 : 3); g.setAttribute(k, b); return b; });
    const mat = ctx.mat(add({ uniforms: { uHour: light.uHour, uT, uFar: { value: ctx.w.reach * 1.8 } }, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8,
      vertexShader: `${NIGHT} attribute vec3 aAt, aU, aV; attribute vec4 aCol; uniform float uFar; varying vec2 vP; varying vec3 vC; varying float vS;
        void main(){ vP = position.xy; vS = aCol.w; vec4 q = viewMatrix * vec4(aAt + aU * position.x + aV * position.y, 1.0); gl_Position = projectionMatrix * q; vC = aCol.rgb * uHour.z * (1.0 - smoothstep(uFar * 0.5, uFar, -q.z)); }`,
      fragmentShader: `varying vec2 vP; varying vec3 vC; varying float vS;
        void main(){ float side = max(0.0, 1.0 - vP.x * vP.x), up = 0.5 - 0.5 * vP.y, r = max(0.0, 1.0 - dot(vP, vP)); float k = vS < 0.5 ? r * r : side * up * up; gl_FragColor = vec4(vC * k, 1.0); }` }));
    this.m = new THREE.Mesh(g, mat); this.m.frustumCulled = false; this.m.userData.noShadow = true; this.m.renderOrder = 2; g.instanceCount = 0; ctx.group.add(this.m); ctx.pools.push(this);
  }
  /** at, u, v: [x, y, z]. shape 0: a round pool; 1: bright at -v, gone at +v. */
  put(slot, at, u, v, hex, power = 1, shape = 0) { const L = this.lists[slot]; if (slot < SLOTS && L.length >= this.per * 13) return; _c.set(hex); L.push(...at, ...u, ...v, _c.r * power, _c.g * power, _c.b * power, shape); this.dirty = true; }
  clear(slot) { if (this.lists[slot].length) { this.lists[slot].length = 0; this.dirty = true; } }
  update() {
    this.m.visible = light.uHour.value.z > 0.02; if (!this.dirty || !this.m.visible) return; this.dirty = false; let n = 0; const [A, U, V, C] = this.a.map((b) => b.array);
    for (const L of this.lists) for (let i = 0; i < L.length && n < this.most; i += 13, n++) { for (let k = 0; k < 3; k++) { A[n * 3 + k] = L[i + k]; U[n * 3 + k] = L[i + 3 + k]; V[n * 3 + k] = L[i + 6 + k]; } for (let k = 0; k < 4; k++) C[n * 4 + k] = L[i + 9 + k]; }
    this.g.instanceCount = n; for (const b of this.a) { b.clearUpdateRanges(); b.addUpdateRange(0, n * b.itemSize); b.needsUpdate = true; }
  }
  dispose() { this.m.removeFromParent(); this.g.dispose(); }
}

/** Shafts of light into the sky. Each: { at, dir, len, w0, w1, hex, power, sway (how far it swings), rate }. */
export function beams(ctx, uT, list) {
  const P = [], D = [], K = [], C = [], W = [], I = [];
  for (const b of list) { const n = P.length / 3; _c.set(b.hex); for (const [e, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(...b.at); D.push(...b.dir, b.len); K.push(e, t, b.w0, b.w1); C.push(_c.r * b.power, _c.g * b.power, _c.b * b.power); W.push(b.sway || 0, b.rate || 0); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', P, 3); f('aDir', D, 4); f('aK', K, 4); f('aCol', C, 3); f('aSway', W, 2); g.setIndex(I);
  const m = new THREE.Mesh(g, ctx.mat(add({ uniforms: { uHour: light.uHour, uT },
    vertexShader: `${NIGHT} attribute vec4 aDir, aK; attribute vec3 aCol; attribute vec2 aSway; varying vec2 vP; varying vec3 vC;
      void main(){ vec3 d = normalize(aDir.xyz + aSway.x * vec3(sin(uT * aSway.y + position.x), 0.0, cos(uT * aSway.y * 0.77 + position.z))), p = position + d * aDir.w * aK.y, e = cross(d, p - cameraPosition); e /= max(length(e), 1e-4);
        vP = aK.xy; vC = aCol * uHour.z; gl_Position = projectionMatrix * viewMatrix * vec4(p + e * aK.x * mix(aK.z, aK.w, aK.y), 1.0); }`,
    fragmentShader: `varying vec2 vP; varying vec3 vC; void main(){ float e = max(0.0, 1.0 - abs(vP.x)), t = max(0.0, 1.0 - vP.y); gl_FragColor = vec4(vC * e * e * t * sqrt(t) * smoothstep(0.0, 0.004, vP.y + 0.002), 1.0); }` })));
  m.frustumCulled = false; m.userData.noShadow = true; m.renderOrder = 3; return m;
}

/** The colours running over the guitars. uv: 0..1 across and up a face. */
export function showMaterial(uT) {
  return add({ side: THREE.FrontSide, uniforms: { uHour: light.uHour, uT }, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -24,
    vertexShader: 'varying vec2 vP; varying float vD; void main(){ vP = uv; vec4 q = modelViewMatrix * vec4(position, 1.0); vD = -q.z; gl_Position = projectionMatrix * q; }',
    fragmentShader: `${NIGHT} varying vec2 vP; varying float vD;
      vec3 hue(float h){ return 0.5 + 0.5 * cos(6.2832 * (h + vec3(0.0, 0.36, 0.68))); }
      float h1(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.55); }
      vec3 act(float k, vec2 p, float t){
        if (k < 0.5) return hue(p.y * 0.9 - t * 0.16 + 0.25 * abs(p.x - 0.5)); // a rainbow climbing the body
        if (k < 1.5) { float c = floor(p.x * 26.0), a = 0.30 + 0.34 * abs(sin(t * 2.1 + c * 1.7)) + 0.26 * abs(sin(t * 3.4 + c * 0.9)); return p.y < a ? mix(vec3(0.05, 1.0, 0.7), vec3(1.0, 0.12, 0.5), clamp(p.y / 0.85, 0.0, 1.0)) : vec3(0.03, 0.0, 0.08); } // the music, in bars
        if (k < 2.5) { float r = length((p - vec2(0.5, 0.24)) * vec2(0.74, 1.0)); return hue(r * 0.8 - t * 0.1) * (0.12 + 0.88 * smoothstep(0.45, 1.0, sin(r * 26.0 - t * 4.0))); } // rings from the bridge
        if (k < 3.5) { float s = abs(p.x - 0.5) * 2.0, w = exp(-14.0 * abs(s - fract(t * 0.35))); return mix(vec3(1.0, 0.30, 0.04), vec3(0.6, 0.02, 0.5), p.y) * 0.5 + vec3(1.0, 0.8, 0.4) * w; } // a chord struck: outwards from the strings
        float s = step(0.93, h1(floor(p * vec2(52.0, 38.0)) + floor(t * 5.0))); return mix(vec3(0.02, 0.10, 0.6), vec3(0.0, 0.75, 0.75), p.y + 0.15 * sin(p.x * 9.0 + t)) * 0.55 + s * vec3(1.0); // the sea, with sparks
      }
      void main(){ float fl = fract((vP.y * 141.0 - 3.0) / 3.6), k0 = mix(smoothstep(0.24, 0.17, fl) * 2.6 + 0.42, 1.0, smoothstep(250.0, 800.0, vD)); // the edge of every floor shines, the glass above it glows
        float n = uT / 11.0, k = mod(floor(n), 5.0), f = smoothstep(0.88, 1.0, fract(n)); vec3 c = mix(act(k, vP, uT), act(mod(k + 1.0, 5.0), vP, uT), f); gl_FragColor = vec4(c * k0 * uHour.z * 1.7 * exp(-vD / 5200.0), 1.0); }` });
}
