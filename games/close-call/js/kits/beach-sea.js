// Everything that moves on or over the water off Miami Beach: jet skis, parasails, a banner plane, a cruise ship and a blimp (models
// from art/city_beach.py), and, on the plainest setting, the downtown skyline across the bay. The water itself is drawn by js/ground.js.
import * as THREE from 'three';
import { model, want } from '../assets.js';
import { rng } from '../util.js';

const NOISE = `float h1(vec2 p){ p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float n1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }`;

export class Sea {
  constructor(ctx, mat) {
    this.x = ctx; this.mat = mat;
    const u = ctx.w.skyMat.uniforms, fog = ctx.w.scene.fog;
    this.uT = { value: 0 };
    this.movers = [];
    this.build();
    if (!ctx.hi) this.buildSkyline(u, fog); // the better settings draw the real towers from here (js/kits/downtown-mass.js)
  }

  // ---------------------------------------------------------------- things that move

  /** n copies of a model that moves. */
  mover(name, n) { const m = new THREE.InstancedMesh(new THREE.BufferGeometry(), this.mat, n); m.frustumCulled = false; m.visible = false; m.userData.noShadow = true; this.x.group.add(m); return (this[name] = m); }
  build() {
    for (const [name, n] of [['plane', 1], ['jets', 8], ['sails', 2], ['ship', 1], ['blimp', 1]]) this.mover(name, n);
    want('beach').then((ok) => { if (!ok || this.x.disposed) return; for (const [m, name] of [[this.plane, 'plane'], [this.jets, 'jet'], [this.sails, 'parasail'], [this.ship, 'liner'], [this.blimp, 'blimp']]) { m.geometry = model('beach', name, this.x.hi ? 2 : 1); this.movers.push(m); } });
    this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ';
  }
  set(m, i, x, y, z, ry, rx = 0, rz = 0, s = 1) { const { o } = this; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.instanceMatrix.needsUpdate = true; }

  tick(t, cam) {
    this.uT.value = t;
    const x = cam.position.x, z = cam.position.z, near = x < -2300 && x > -5600 && Math.abs(z) < 3000;
    if (this.skyline) this.skyline.visible = x < -1500;
    for (const m of this.movers) m.visible = near;
    if (!near) return;
    { // the plane: south along the sand, out, and back far off shore
      const u = (t * 27) % 9000, A = 3300, R = 380, half = Math.PI * R; let px, pz, h;
      if (u < A) { px = -3770; pz = 1650 - u; h = Math.PI; } else if (u < A + half) { const a = (u - A) / R; px = -3770 - R + R * Math.cos(a); pz = 1650 - A - R * Math.sin(a); h = Math.PI + a; } else if (u < 2 * A + half) { px = -3770 - 2 * R; pz = 1650 - A + (u - A - half); h = 0; } else { const a = Math.min(Math.PI, (u - 2 * A - half) / R); px = -3770 - R - R * Math.cos(a); pz = 1650 + R * Math.sin(a); h = a; }
      this.set(this.plane, 0, px, 62 + 3 * Math.sin(t * 0.3), pz, h, 0, u < A || (u > A + half && u < 2 * A + half) ? 0.03 * Math.sin(t * 0.7) : -0.25);
    }
    for (let i = 0; i < 8; i++) { const cz = 1500 - i * 400, r = 26 + 9 * (i % 3), a = t * (0.42 + 0.05 * (i % 4)) * (i % 2 ? 1 : -1) + i * 2, k = i % 2 ? 1 : -1; this.set(this.jets, i, -3766 - (i % 3) * 16 + Math.cos(a) * r, 0.12 + 0.12 * Math.sin(t * 5 + i), cz + Math.sin(a) * r * 1.7, Math.atan2(-Math.sin(a) * k, Math.cos(a) * 1.7 * k), -0.1 + 0.07 * Math.sin(t * 6 + i), -0.2 * k); }
    for (let i = 0; i < 2; i++) { const a = t * 0.028 + i * 3.14, k = 780; this.set(this.sails, i, -3830 - 60 * Math.cos(a), 0.1, (i ? 500 : -300) + Math.sin(a) * k, Math.atan2(60 * Math.sin(a), k * Math.cos(a))); }
    { const a = t * 0.0105 + 4.0, X = 4340, Z = -760, ax = 520, az = 1080; this.set(this.ship, 0, -X + ax * Math.cos(a), 0, Z + az * Math.sin(a), Math.atan2(-ax * Math.sin(a), az * Math.cos(a)), 0, 0, 0.95); }
    { const a = t * 0.02 + 1; this.set(this.blimp, 0, -3260 + 210 * Math.cos(a), 128 + 4 * Math.sin(t * 0.13), -60 + 700 * Math.sin(a), Math.atan2(-210 * Math.sin(a), 700 * Math.cos(a)), 0, 0, 1.15); }
  }

  // ---------------------------------------------------------------- downtown, two kilometres away

  /** Stands in for the real towers where those are too far away to be drawn: they stand where downtown really is, pulled in to 1.2 km along the line of sight so they stay inside the sky. */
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
          // the feet dissolve in the haze over the bay: more of them the higher you look down from, and the lights sooner than the walls
          float up = max(0.0, cameraPosition.y - 4.0), low = vY - up * 0.6 - 24.0 * fract(vT.y * 31.0), foot = smoothstep(0.0, 52.0, low), shine = smoothstep(18.0, 80.0, low);
          vec3 day = mix(wall * (lit * uSunCol * 0.9 + 0.12) * (0.86 + 0.14 * pane), mix(uFog, uGlow, 0.35), 0.60);
          vec3 lamp = fract(vT.y * 13.0) < 0.6 ? vec3(1.0, 0.72, 0.42) : vec3(0.62, 0.80, 1.0);
          vec3 night = mix(vec3(0.030, 0.034, 0.075), uFog, 0.22) + lamp * on * pane * 0.62 * step(vT.x, 1.5);
          float crown = vT.x < 1.5 ? smoothstep(0.0, 1.0, 1.0 - abs(fract(vY * 0.011 + vT.y) - 0.5) * 34.0) : 0.0;
          vec3 neon = fract(vT.y * 5.0) < 0.34 ? vec3(1.0, 0.18, 0.62) : fract(vT.y * 5.0) < 0.67 ? vec3(0.15, 0.85, 1.0) : vec3(0.62, 0.35, 1.0);
          night += neon * crown * 1.5; night = mix(vec3(0.030, 0.034, 0.075), night, shine); if (vT.x > 1.5) night += vec3(1.4, 0.10, 0.10) * step(0.5, fract(uT * 0.5 + vT.y)) * step(0.985, fract(vU.y / 26.0 + 0.02) + 0.6 * step(20.0, vU.y));
          vec3 c = mix(day, night, uNight); c = mix(c, uFog, 0.25 * (1.0 - smoothstep(0.0, 60.0, vY)));
          gl_FragColor = vec4(c, smoothstep(1900.0, 2300.0, vD) * foot);
          #include <colorspace_fragment>
        }`,
    }));
    this.skyline = new THREE.Mesh(g, m); this.skyline.frustumCulled = false; this.skyline.renderOrder = -1; this.skyline.visible = false;
    this.x.group.add(this.skyline);
  }

  dispose() { for (const m of [this.plane, this.jets, this.sails, this.ship, this.blimp]) { m.removeFromParent(); m.dispose(); } if (this.skyline) { this.skyline.removeFromParent(); this.skyline.geometry.dispose(); } }
}
