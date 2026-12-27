// The water off Miami Beach and everything that moves on or over it: surf, jet skis, a parasail, a banner plane, a cruise ship,
// a blimp, and the downtown skyline across the bay.
import * as THREE from 'three';
import { BANNER, GLOSS, LAMP, Mason, NEON, WATER, word } from './beach-build.js';
import { coastAt, groundAt } from '../land.js';
import { hash, rng } from '../util.js';

const NOISE = `float h1(vec2 p){ p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float n1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }`;

export class Sea {
  constructor(ctx, mat) {
    this.x = ctx; this.mat = mat;
    const u = ctx.w.skyMat.uniforms, fog = ctx.w.scene.fog;
    this.uT = { value: 0 };
    // shallow water over sand, breakers rolling in and the swash on the wet beach, blended over the deep sea
    this.surf = ctx.mat(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      uniforms: { uT: this.uT, uNight: u.uNight, uGlow: u.uGlow, uSun: u.uSun, uFog: { value: fog.color }, uRange: (this.range = { value: new THREE.Vector2(fog.near, fog.far) }) },
      vertexShader: 'attribute vec3 aSea; varying vec3 vS; varying float vD; varying vec2 vP; void main(){ vS = aSea; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xz; vec4 v = viewMatrix * w; vD = -v.z; gl_Position = projectionMatrix * v; }',
      fragmentShader: `uniform float uT, uNight, uSun; uniform vec3 uFog, uGlow; uniform vec2 uRange; varying vec3 vS; varying float vD; varying vec2 vP; ${NOISE}
        void main(){
          float d = vS.x, wave = vS.z; // metres off the shore, how much surf there is here
          float wob = n1(vec2(vS.y * 0.05, 3.0)) * 7.0 + n1(vP * 0.16) * 2.2;
          vec3 shallow = mix(vec3(0.20, 0.66, 0.62), vec3(0.020, 0.30, 0.38), smoothstep(0.0, 62.0, d + wob));
          float ripple = n1(vP * vec2(0.5, 0.33) + uT * 0.35) + n1(vP * 1.1 - uT * 0.5) * 0.5;
          shallow *= 0.84 + 0.28 * ripple;
          float a = (1.0 - smoothstep(26.0, 175.0, d + wob * 2.0)) * 0.94 * smoothstep(-0.8, 3.0, d);
          // breakers: bright lines that run in and fade as they reach the sand
          float ph = d / 13.0 + uT * 0.16 + wob * 0.09, line = fract(ph), id = floor(ph);
          float crest = smoothstep(0.30, 0.0, line) * smoothstep(0.0, 0.035, line);
          float brk = n1(vec2(vS.y * 0.045 + id * 7.3, id)); // each wave breaks in places, not all along
          float foam = crest * smoothstep(0.30, 0.62, brk) * (1.0 - smoothstep(30.0, 52.0, d)) * smoothstep(-1.0, 4.0, d);
          foam *= 0.55 + 0.6 * n1(vP * 1.7 + vec2(0.0, uT * 0.8));
          float reach = -2.2 + 2.6 * sin(uT * 0.55 + n1(vec2(vS.y * 0.03, 9.0)) * 9.0) + n1(vec2(vS.y * 0.32, 1.0)) * 1.8;
          float wash = smoothstep(reach - 0.35, reach + 0.25, d) * (1.0 - smoothstep(reach + 0.4, reach + 4.6, d));
          float lace = smoothstep(0.42, 0.62, n1(vP * 1.4 + uT * 0.12)) * smoothstep(reach, reach + 1.0, d) * (1.0 - smoothstep(4.0, 13.0, d));
          float f = clamp((foam * 1.15 + wash * 0.9 + lace * 0.55) * wave, 0.0, 1.0);
          float film = smoothstep(reach - 0.2, reach + 1.2, d) * 0.62 * wave;
          vec3 light = mix(vec3(0.86, 0.90, 0.92), vec3(0.055, 0.085, 0.15), uNight) * (0.72 + 0.28 * uSun);
          vec3 col = mix(shallow * light + uGlow * 0.10, vec3(1.0, 0.98, 0.95) * mix(light, vec3(0.20, 0.26, 0.40), uNight), f);
          a = max(max(a, film), f * 0.96);
          float haze = smoothstep(uRange.x, uRange.y, vD);
          gl_FragColor = vec4(mix(col, uFog, haze), a * (1.0 - haze * 0.85));
          #include <colorspace_fragment>
        }`,
    }));
    this.movers = [];
    this.build();
    this.buildSkyline(u, fog);
  }

  /** Water beside the left of a chunk: outs = metres beyond the kerb; surf 1 on the ocean, 0 on the bay. */
  shore(c, outs, surf) {
    const { road } = c, step = 10, n = Math.round(c.length / step), pos = [], sea = [], idx = [], p = {}, w = outs.length;
    for (let i = 0; i <= n; i++) {
      const s = c.s0 + (i * c.length) / n;
      for (const o of outs) { road.toWorld(s, -(road.wallAt(s, -1) + o), p); const d = -coastAt(p.x, p.z), y = d < 4 ? Math.max(0.10, groundAt(p.x, p.z) + 0.36) : 0.10; pos.push(p.x - c.base.x, y, p.z - c.base.z); sea.push(d, s, surf); }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j + 1 < w; j++) { const a = i * w + j, b = a + w; idx.push(a, b + 1, a + 1, a, b, b + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aSea', new THREE.Float32BufferAttribute(sea, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, this.surf); m.renderOrder = 1; m.userData.reach = 560; c.meshes.push(m);
  }

  // ---------------------------------------------------------------- things that move

  mover(name, geo, n, mat = this.mat) { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.visible = false; this.x.group.add(m); this.movers.push(m); return (this[name] = m); }
  build() {
    const m = new Mason(12000), g = (fn) => { fn(m.begin(0, 0)); return m.geometry(); };
    this.mover('plane', g((m) => { // a high-wing tow plane, nose +z, with the banner behind it
      m.loft([[4.2, 0.2, 0.1], [3.6, 0.62, 0], [1.5, 0.7, 0.1], [-1.5, 0.55, 0.15], [-4.6, 0.14, 0.45]].map(([z, r, y]) => [-1, -0.7, 0, 0.7, 1, 0.7, 0, -0.7, -1].map((_, i) => { const a = (i / 8) * Math.PI * 2; return [Math.sin(a) * r, y + Math.cos(a) * r, z]; })), 0xffd23a, { kind: GLOSS });
      m.box(0, 0.75, 1.1, 11, 0.16, 1.6, 0xffd23a, {}, ''); m.box(0, 0.5, -4.3, 3.6, 0.1, 0.9, 0xffd23a, {}, ''); m.box(0, 0.5, -4.4, 0.1, 1.5, 0.9, 0xff4f7d, {}, ''); m.box(0, 0.42, 1.9, 1.1, 0.4, 1.3, 0x1c3a52, { kind: GLOSS }, ''); m.disc(0, 0, 0, 0, 0); for (const k of [-1, 1]) { m.bar(k * 0.5, -0.3, 1.6, k * 1.1, -1.1, 1.8, 0.05, 0xdddddd); m.wheel(k * 1.15, -1.1, 1.8, 0.3, 0.16, 0x17171d, 0x999999, 7); m.box(k * 5.5, 0.72, 1.1, 0.2, 0.14, 0.2, k > 0 ? 0xff3030 : 0x30ff60, { kind: NEON }, ''); }
      const h = 3, L = h * 24, a = -16; m.bar(0, 0.1, -4.6, 0, -0.6, a, 0.03, 0xdddddd); const N = 10; for (let i = 0; i < N; i++) { const z0 = a - (i / N) * L, z1 = a - ((i + 1) / N) * L, x0 = 0.5 * Math.sin(i * 0.8), x1 = 0.5 * Math.sin((i + 1) * 0.8), [ua, va, ub, vb] = BANNER, u = (t) => ua + (ub - ua) * t; m.quad(x1, -2.2, z1, x0, -2.2, z0, x0, h - 2.2, z0, x1, h - 2.2, z1, 0xfff8ee, { kind: 253, uv: [u(1 - (i + 1) / N), va, u(1 - i / N), vb] }); m.quad(x0, -2.2, z0, x1, -2.2, z1, x1, h - 2.2, z1, x0, h - 2.2, z0, 0xfff8ee, { kind: 253, uv: [u(i / N), va, u((i + 1) / N), vb] }); }
    }), 1);
    this.mover('jets', g((m) => { // jet ski with a rider and its wake
      m.loft([[1.5, 0.05, 0.5], [0.9, 0.42, 0.55], [-0.6, 0.5, 0.45], [-1.5, 0.45, 0.4]].map(([z, w, y]) => [[-w, 0, z], [-w, y * 0.7, z], [0, y, z], [w, y * 0.7, z], [w, 0, z]]), 0xffffff, { kind: GLOSS });
      m.box(0, 0.45, -0.4, 0.34, 0.3, 1.2, 0x22242e, {}, 'u'); m.bar(0, 0.5, 0.6, 0, 1.0, 0.35, 0.05, 0x22242e); m.bar(-0.4, 1.0, 0.35, 0.4, 1.0, 0.35, 0.03, 0x22242e); m.tube(0, 0.74, -0.35, 0.17, 0.5, 0xff5f3a, 6, 0.2); m.ball(0, 1.42, -0.3, 0.12, 0.15, 0.13, 0x8a5a3c, 6, 4); for (const k of [-1, 1]) m.bar(k * 0.2, 1.15, -0.3, k * 0.32, 1.0, 0.3, 0.05, 0x8a5a3c);
      for (const k of [-1, 1]) m.quad(k > 0 ? 0.2 : -1.9, 0.06, k > 0 ? -1.4 : -13, k > 0 ? 1.9 : -0.2, 0.06, k > 0 ? -13 : -1.4, k > 0 ? 1.1 : -0.7, 0.06, k > 0 ? -13 : -1.4, k > 0 ? 0.0 : -1.1, 0.06, k > 0 ? -1.4 : -13, 0xeafcff); m.ball(0, 0, -1.9, 0.5, 0.9, 0.9, 0xf4ffff, 6, 3, {}, 0);
    }), 8);
    this.mover('sails', g((m) => { // parasail: a launch, a long line and a striped wing
      m.loft([[3.6, 0.05, 1.1], [2, 1, 1], [-3, 1.15, 0.85]].map(([z, w, y]) => [[w, y, z], [w * 0.8, 0, z], [-w * 0.8, 0, z], [-w, y, z]]), 0xffffff, { kind: GLOSS }); m.quad(-1.1, 0.8, -3, 1.1, 0.8, -3, 1, 0.9, 2, -1, 0.9, 2, 0xd9b48c); m.box(0, 0.9, 0.2, 1.4, 0.9, 1.4, 0x1c3a52, { kind: GLOSS }, 'u'); m.bar(0, 1, -2.4, 0, 3, -2.4, 0.06, 0xdddddd); m.quad(-1.2, 0.05, -3, 1.2, 0.05, -3, 3, 0.05, -26, -3, 0.05, -26, 0xe4fbff);
      const X = 0, Y = 38, Z = -46; m.bar(0, 3, -2.4, X, Y, Z, 0.035, 0xf4f4f4); for (const k of [-0.5, 0.5]) { m.tube(k, Y - 1, Z, 0.17, 0.6, k > 0 ? 0xff5a8a : 0x35c9d8, 5); m.ball(k, Y - 0.25, Z, 0.12, 0.14, 0.12, 0x8a5a3c, 5, 3); m.bar(k, Y - 1, Z, k, Y - 1.8, Z + 0.2, 0.08, 0x8a5a3c); }
      const N = 12, C = [0xff3f7f, 0xffd23a, 0x23c6d8, 0xff7a3a]; for (let i = 0; i < N; i++) { const a = (i / N - 0.5) * 2.5, b = ((i + 1) / N - 0.5) * 2.5, p = (t, z, r = 6.4) => [Math.sin(t) * r, Y + 1.5 + Math.cos(t) * r * 0.86, Z + z], c = C[i % 4]; m.quad(...p(a, 2.4), ...p(b, 2.4), ...p(b, -1.6, 6), ...p(a, -1.6, 6), c); m.quad(...p(b, 2.4), ...p(a, 2.4), ...p(a, -1.6, 6), ...p(b, -1.6, 6), c, { ao0: 0.8, ao1: 0.75 }); if (i % 3 === 0) m.bar(...p(a, 0), i < N / 2 ? -0.4 : 0.4, Y - 0.4, Z, 0.02, 0xf4f4f4); }
    }), 2);
    this.mover('ship', g((m) => { // the liner seen from far off, until (or unless) the detailed one arrives; bow +x like the library's
      m.loft([[-74, 13, 8.5], [-40, 14, 8.2], [30, 14, 8.6], [60, 8, 10], [77, 0.2, 12.5]].map(([x, w, y]) => [[x, y, w], [x - (x > 50 ? 6 : 0), 0, w * 0.86], [x - (x > 50 ? 6 : 0), 0, -w * 0.86], [x, y, -w]]), (i, j) => (j % 3 ? 0x1d2f5c : 0xfdfbf6), { kind: GLOSS });
      for (let j = 0; j < 7; j++) { const w = 118 - Math.max(0, j - 2) * 7; m.box(-6, 8 + j * 3.1, 0, w, 3.1, 24, 0xfffaf2, { kind: 7, uv: [0, 0, 24, 1], g: 0xffc070, g0: 0.6, g1: 0.6 }, 'u'); } m.box(-28, 29, 0, 12, 12, 8, 0xe2503f, {}, 'u'); m.box(40, 29, 0, 14, 4, 30, 0xffffff, {}, 'u'); for (const k of [-1, 1]) m.box(-6, 29.6, k * 12.1, 104, 0.4, 0.3, 0xffd48a, { kind: NEON }, '');
    }), 1);
    this.mover('blimp', g((m) => {
      const S = 12, rows = []; for (let i = 0; i <= S; i++) { const t = i / S, z = 19 - 38 * t, r = 5.2 * Math.sqrt(Math.max(0.0004, Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.03)))); rows.push(Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI * 2; return [Math.sin(a) * r, Math.cos(a) * r, z]; })); }
      m.loft(rows, (i, j) => (j === 3 || j === 9 ? 0x23c6d8 : i > 9 ? 0xff4f8f : 0xfff6ee), { kind: GLOSS, g: 0xff9ad0, g0: 0.9 }); m.box(0, -6.6, 2, 2, 1.6, 6, 0xfff6ee, {}, ''); m.box(0, -6.1, 2, 2.06, 0.6, 5.4, 0xffd9a0, { kind: LAMP }, 'tu'); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; m.bar(Math.sin(a) * 2, Math.cos(a) * 2, -15, Math.sin(a) * 6.4, Math.cos(a) * 6.4, -17.5, 1.4, 0xff4f8f); }
      const w = 19; for (const k of [1, 3]) m.sign(k === 1 ? 5.3 : -5.3, -2.6, 1, w, w / 4.25, word('Solara'), 0xfff6ee, k);
    }), 1);
    const later = () => { const L = this.x.library.get('Liner'); if (L && !this.x.disposed) { this.ship.geometry.dispose(); this.ship.geometry = L; this.ship.material = this.x.surface; this.shared = true; } };
    if (this.x.ready) later(); else (this.x.later ||= []).push(later);
    this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ';
  }
  set(m, i, x, y, z, ry, rx = 0, rz = 0, s = 1) { const { o } = this; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.instanceMatrix.needsUpdate = true; }

  tick(t, cam) {
    this.uT.value = t;
    const x = cam.position.x, z = cam.position.z, near = x < -2300 && x > -5600 && Math.abs(z) < 3000;
    this.range.value.set(this.x.w.scene.fog.near, this.x.w.scene.fog.far);
    this.skyline.visible = x < -1500;
    for (const m of this.movers) m.visible = near;
    if (!near) return;
    { // the plane: south along the sand, out, and back far off shore
      const u = (t * 27) % 9000, A = 3300, R = 380, half = Math.PI * R; let px, pz, h;
      if (u < A) { px = -3770; pz = 1650 - u; h = Math.PI; } else if (u < A + half) { const a = (u - A) / R; px = -3770 - R + R * Math.cos(a); pz = 1650 - A - R * Math.sin(a); h = Math.PI + a; } else if (u < 2 * A + half) { px = -3770 - 2 * R; pz = 1650 - A + (u - A - half); h = 0; } else { const a = Math.min(Math.PI, (u - 2 * A - half) / R); px = -3770 - R - R * Math.cos(a); pz = 1650 + R * Math.sin(a); h = a; }
      this.set(this.plane, 0, px, 62 + 3 * Math.sin(t * 0.3), pz, h, 0, u < A || (u > A + half && u < 2 * A + half) ? 0.03 * Math.sin(t * 0.7) : -0.25);
    }
    for (let i = 0; i < 8; i++) { const cz = 1500 - i * 400, r = 26 + 9 * (i % 3), a = t * (0.42 + 0.05 * (i % 4)) * (i % 2 ? 1 : -1) + i * 2, k = i % 2 ? 1 : -1; this.set(this.jets, i, -3766 - (i % 3) * 16 + Math.cos(a) * r, 0.12 + 0.12 * Math.sin(t * 5 + i), cz + Math.sin(a) * r * 1.7, Math.atan2(-Math.sin(a) * k, Math.cos(a) * 1.7 * k), -0.1 + 0.07 * Math.sin(t * 6 + i), -0.2 * k); }
    for (let i = 0; i < 2; i++) { const a = t * 0.028 + i * 3.14, k = 780; this.set(this.sails, i, -3830 - 60 * Math.cos(a), 0.1, (i ? 500 : -300) + Math.sin(a) * k, Math.atan2(60 * Math.sin(a), k * Math.cos(a))); }
    { const a = t * 0.0105 + 4.0, X = 4340, Z = -760, ax = 520, az = 1080; this.set(this.ship, 0, -X + ax * Math.cos(a), 0, Z + az * Math.sin(a), Math.atan2(-ax * Math.sin(a), az * Math.cos(a)) - Math.PI / 2, 0, 0, 0.95); }
    { const a = t * 0.02 + 1; this.set(this.blimp, 0, -3260 + 210 * Math.cos(a), 128 + 4 * Math.sin(t * 0.13), -60 + 700 * Math.sin(a), Math.atan2(-210 * Math.sin(a), 700 * Math.cos(a)), 0, 0, 1.15); }
  }

  // ---------------------------------------------------------------- downtown, two kilometres away

  /** The towers stand where downtown really is, pulled in to 1.2 km along the line of sight so they stay inside the sky. */
  buildSkyline(u, fog) {
    const pos = [], nor = [], uv = [], tone = [], idx = [], r = rng(905);
    const face = (a, b, y0, y1, n, k, seed) => { const i = pos.length / 3, w = Math.hypot(b[0] - a[0], b[1] - a[1]); pos.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]); for (let q = 0; q < 4; q++) { nor.push(...n); tone.push(k, seed); } uv.push(0, y0, w, y0, w, y1, 0, y1); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const block = (x, z, w, d, y0, y1, k, s) => { const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2; face([a, e], [b, e], y0, y1, [0, 0, 1], k, s); face([b, c], [a, c], y0, y1, [0, 0, -1], k, s); face([b, e], [b, c], y0, y1, [1, 0, 0], k, s); face([a, c], [a, e], y0, y1, [-1, 0, 0], k, s); };
    for (let i = 0; i < 92; i++) {
      const n = -1450 + (i % 46) * 70 + r() * 34, row = i < 46 ? 0 : 1, core = Math.exp(-(((n + 700) / 560) ** 2)) + 0.75 * Math.exp(-(((n - 420) / 420) ** 2)), e = 930 - row * 190 - r() * 120, h = (38 + r() * 62) + core * (70 + r() * 125), w = 26 + r() * 22, d = 24 + r() * 20, k = r(), s = r();
      block(-e, n, w, d, 0, h, k, s);
      if (h > 95) { const t = h * (0.1 + r() * 0.12); block(-e, n, w * 0.66, d * 0.66, h, h + t, k, s + 0.1); if (r() < 0.5) block(-e, n, 1.6, 1.6, h + t, h + t + 26, 2, s); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aTone', new THREE.Float32BufferAttribute(tone, 2)); g.setIndex(idx);
    const m = this.x.mat(new THREE.ShaderMaterial({
      transparent: true, fog: false,
      uniforms: { uT: this.uT, uNight: u.uNight, uSun: u.uSun, uSunDir: u.uSunDir, uSunCol: u.uSunCol, uMid: u.uMid, uGlow: u.uGlow, uFog: { value: fog.color }, uHot: { value: this.x.hi ? 1 : 0 } },
      vertexShader: `attribute vec2 aTone; varying vec2 vT, vU; varying vec3 vN; varying float vD, vY;
        void main(){ vT = aTone; vU = uv; vN = normal; vY = position.y; vec3 v = position - cameraPosition; vD = length(v.xz); float k = min(1.0, 1200.0 / vD); gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + v * k, 1.0); }`,
      fragmentShader: `uniform float uT, uNight, uSun, uHot; uniform vec3 uSunDir, uSunCol, uMid, uGlow, uFog; varying vec2 vT, vU; varying vec3 vN; varying float vD, vY; ${NOISE}
        void main(){
          vec3 wall = vT.x > 1.5 ? vec3(0.6) : mix(vec3(0.42, 0.52, 0.62), vec3(0.86, 0.80, 0.76), step(0.5, fract(vT.y * 7.0)));
          float lit = 0.42 + 0.5 * max(0.0, dot(vN, uSunDir)) * uSun;
          vec2 q = floor(vU / vec2(4.2, 5.2)), f = fract(vU / vec2(4.2, 5.2)); float on = step(0.60, h1(q + vT.y * 91.0)), pane = step(0.16, f.x) * step(0.24, f.y);
          vec3 day = mix(wall * (lit * uSunCol * 0.9 + 0.12) * (0.86 + 0.14 * pane), mix(uFog, uGlow, 0.35), 0.60);
          vec3 lamp = fract(vT.y * 13.0) < 0.6 ? vec3(1.0, 0.72, 0.42) : vec3(0.62, 0.80, 1.0);
          vec3 night = mix(vec3(0.030, 0.034, 0.075), uFog, 0.22) + lamp * on * pane * 0.62 * step(vT.x, 1.5);
          float crown = vT.x < 1.5 ? smoothstep(0.0, 1.0, 1.0 - abs(fract(vY * 0.011 + vT.y) - 0.5) * 34.0) : 0.0;
          vec3 neon = fract(vT.y * 5.0) < 0.34 ? vec3(1.0, 0.18, 0.62) : fract(vT.y * 5.0) < 0.67 ? vec3(0.15, 0.85, 1.0) : vec3(0.62, 0.35, 1.0);
          night += neon * crown * 1.5; if (vT.x > 1.5) night += vec3(1.4, 0.10, 0.10) * step(0.5, fract(uT * 0.5 + vT.y)) * step(0.985, fract(vU.y / 26.0 + 0.02) + 0.6 * step(20.0, vU.y));
          vec3 c = mix(day, night, uNight); c = mix(c, uFog, 0.25 * (1.0 - smoothstep(0.0, 60.0, vY)));
          gl_FragColor = vec4(c, smoothstep(960.0, 1250.0, vD));
          #include <colorspace_fragment>
        }`,
    }));
    this.skyline = new THREE.Mesh(g, m); this.skyline.frustumCulled = false; this.skyline.renderOrder = -1; this.skyline.visible = false;
    this.x.group.add(this.skyline);
  }

  dispose() { for (const m of this.movers) { m.removeFromParent(); if (!(m === this.ship && this.shared)) m.geometry.dispose(); m.dispose(); } this.skyline.removeFromParent(); this.skyline.geometry.dispose(); }
}
void hash; void WATER;
