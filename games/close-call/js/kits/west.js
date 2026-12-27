// West of downtown: Little Havana, the airport, the suburbs, the Everglades and the farms of the Redland.
// Each district builds its models once and copies them into merged meshes chunk by chunk (see west-forge.js); this file
// owns what they share (one material, the lights, the grass) and decides what is drawn from how far.
import * as THREE from 'three';
import { DETAIL, Mass, Site, plain, westMaterial } from './west-forge.js';
import { paintAtlas } from './west-atlas.js';
import { fieldMaterial, fieldMesh } from './west-field.js';
import { Havana } from './west-havana.js';
import { Airport } from './west-airport.js';
import { Suburb } from './west-suburb.js';
import { Glades } from './west-glades.js';
import { Farms } from './west-farms.js';

const PARTS = { havana: Havana, airport: Airport, suburb: Suburb, glades: Glades, farms: Farms };

export class West {
  static kits = ['havana', 'airport', 'suburb', 'glades', 'farms'];
  constructor(ctx) {
    this.x = ctx;
    const u = ctx.w.skyMat.uniforms;
    this.mat = ctx.mat(westMaterial(u, ctx.tex(typeof document === 'undefined' ? new THREE.Texture() : paintAtlas(ctx.hi ? 1 : 0.5)), ctx.hi));
    this.uT = { value: 0 }; this.night = u.uNight;
    this.fieldMat = ctx.mat(fieldMaterial(this.uT));
    this.dotMat = ctx.mat(dotMaterial(this.uT, u.uNight, ctx.w.scene.fog, ctx.hi));
    this.mass = [new Mass(), new Mass(), new Mass(20000, 40000)]; this.dots = []; // scratch, one chunk at a time
    this.group = new THREE.Group(); ctx.group.add(this.group); // things that move
    this.live = new Set(); // meshes whose detail depends on distance
    this.parts = {};
    this.reach = ctx.hi ? DETAIL * Math.min(1.25, ctx.graphics.sceneryScale) : 150;
  }
  /** A district's models, built when first needed or when there is an idle frame (tick). */
  part(name) { if (!this.parts[name]) { plain(!this.x.hi); try { this.parts[name] = new PARTS[name](this); } finally { plain(false); } } return this.parts[name]; }

  fill(c) {
    const site = new Site(this, c), part = this.part(c.zone.kit);
    site.fields = [];
    part.fill(site, c);
    const [all, near, far] = this.mass.map((m) => (m.n ? new THREE.Mesh(m.geometry(), this.mat) : null));
    for (const m of [all, near, far]) if (m) c.meshes.push(m);
    if (all) all.receiveShadow = this.x.w.dirLight.castShadow;
    const mid = c.at((c.s0 + c.s1) / 2, 0), fields = site.fields.map(({ base, list, reach }) => { const m = fieldMesh(base, list, this.fieldMat); m.userData.span = reach; c.meshes.push(m); return m; });
    let dots = null;
    if (site.dots.length) { dots = new THREE.Points(dotGeometry(site.dots), this.dotMat); c.meshes.push(dots); }
    if (near || far || fields.length || dots) {
      const e = { near, far, fields, dots, x: mid.x, z: mid.z, glow: 0 };
      for (let i = 6; i < site.dots.length; i += 9) e.glow = Math.max(e.glow, site.dots[i] > 1 ? 620 : 300); // how far its lights carry: a lamp further than a firefly
      this.live.add(e);
      (near || far || fields[0] || dots).geometry.addEventListener('dispose', () => this.live.delete(e));
    }
  }

  tick(time, cam) {
    this.uT.value = time;
    const { x, z } = cam.position, night = this.night.value > 0.03, scale = this.x.graphics.sceneryScale;
    if (!this.x.hi || this.dotMat.uniforms) this.dotMat.uniforms.uH.value = this.x.w.renderer.domElement.height * 0.5;
    for (const e of this.live) {
      const d = Math.hypot(e.x - x, e.z - z) - 60, close = d < this.reach;
      if (e.near) e.near.visible = close;
      if (e.far) e.far.visible = !close;
      if (e.dots) e.dots.visible = night && d < e.glow;
      for (const f of e.fields) { const k = d / (f.userData.span * scale); f.visible = k < 1; f.geometry.instanceCount = Math.ceil(f.userData.count * (this.x.hi ? 1 : 0.4) * (k < 0.3 ? 1 : Math.max(0.12, 1 - (k - 0.3) * 1.3))); }
    }
    for (const k in this.parts) this.parts[k].tick?.(time, cam);
    // one more district's models whenever a second has gone by quietly, so none of them is built in the middle of a drive
    if ((this.idle = (this.idle || 0) + 1) % 45 === 0) for (const k in PARTS) if (!this.parts[k]) { this.part(k); break; }
  }
  /** Lights that move with something: nine numbers each, as Site.dot writes them. */
  points(list) { return new THREE.Points(dotGeometry(list), this.dotMat); }
  dispose() { this.x.group.remove(this.group); for (const k in this.parts) this.parts[k].dispose?.(); }
}

// ---------------------------------------------------------------- points of light

function dotGeometry(d) {
  const n = d.length / 9, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { p[i * 3 + j] = d[i * 9 + j]; c[i * 3 + j] = d[i * 9 + 3 + j]; a[i * 3 + j] = d[i * 9 + 6 + j]; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aDot', new THREE.BufferAttribute(a, 3));
  g.computeBoundingSphere(); g.boundingSphere.radius += 6;
  return g;
}
/** Lamps, runway lights and fireflies: soft round points that never shrink below two pixels. aDot = size, blink, wander. */
function dotMaterial(uT, uNight, fog, hi) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT, uNight, uH: { value: 400 }, uFar: { value: fog.far } },
    vertexShader: `attribute vec3 aDot, color; uniform float uT, uNight, uH, uFar; varying vec3 vC;
      void main(){
        vec3 p = position; float id = position.x * 1.7 + position.z * 2.3;
        p += aDot.z * vec3(sin(uT * 0.7 + id), 0.4 * sin(uT * 1.1 + id * 1.3), cos(uT * 0.6 + id * 0.7));
        float on = aDot.y > 0.0 ? smoothstep(aDot.z > 0.0 ? -0.3 : 0.2, 0.75, sin(uT * aDot.y * 6.283 + (aDot.z > 0.0 ? id * 3.1 : 0.0))) : 1.0;
        vec4 q = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q;
        float px = aDot.x * uH * projectionMatrix[1][1] / max(1.0, -q.z), k = max(px, 2.4);
        gl_PointSize = min(k, 90.0);
        vC = color * color * on * uNight * min(1.0, 0.35 + px / k) * (1.0 - smoothstep(uFar * 0.55, uFar * 1.1, -q.z)) * ${hi ? '2.2' : '1.2'};
      }`,
    fragmentShader: 'varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, g = max(0.0, 1.0 - r); gl_FragColor = vec4(vC * (g * g * 0.55 + smoothstep(0.42, 0.2, r)), 1.0); }',
  });
}
