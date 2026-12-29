// West of downtown: Little Havana, the airport, the suburbs, the Everglades and the farms of the Redland.
// The things that stand here are Blender models (art/city_west.py), kept in one Stock (west-stock.js). Each district decides what
// goes where, through a Site (west-site.js); this file owns what they share: the signs, the lamps, the grass and the marsh water.
import * as THREE from 'three';
import { Pictures, Points, Site } from './west-site.js';
import { Stock } from './west-stock.js';
import { Marsh } from './west-marsh.js';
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
    this.uT = { value: 0 }; this.night = ctx.w.skyMat.uniforms.uNight;
    this.stock = new Stock(ctx); this.marsh = new Marsh(this); this.pictures = new Pictures(ctx, ctx.tex(typeof document === 'undefined' ? new THREE.Texture() : paintAtlas(ctx.hi ? 1 : 0.5)));
    this.fieldMat = ctx.mat(fieldMaterial(this.uT)); this.dotMat = ctx.mat(dotMaterial(this.uT, this.night, ctx.w.reach, ctx.hi)); this.lamps = new Points(ctx, this.dotMat);
    this.group = new THREE.Group(); ctx.group.add(this.group); // things that move
    this.live = new Set(); // fields, thinned out with distance
    this.parts = {};
  }
  /** A district, built when first needed or when there is an idle frame (tick). */
  part(name) { return (this.parts[name] ||= new PARTS[name](this)); }

  /** What is left to build for a chunk is the ground, the wires and the grass. */
  fill(c) {
    const site = new Site(this, c); this.part(c.zone.kit).fill(site, c); this.lamps.put(c.slot, site.dots);
    if (site.land.size) { const m = new THREE.Mesh(site.land.geometry(), this.x.skin); m.userData.noShadow = true; c.meshes.push(m); }
    if (!site.fields.length) return;
    const mid = c.at((c.s0 + c.s1) / 2, 0), fields = site.fields.map(({ base, list, reach }) => { const m = fieldMesh(base, list, this.fieldMat); m.userData.span = reach; c.meshes.push(m); return m; }), e = { fields, x: mid.x, z: mid.z };
    this.live.add(e); fields[0].geometry.addEventListener('dispose', () => this.live.delete(e));
  }

  tick(time, cam) {
    this.stock.eye = cam; this.marsh.tick(time);
    this.uT.value = time;
    const { x, z } = cam.position, { hi, graphics } = this.x; this.dotMat.uniforms.uH.value = (this.x.w.pictureH ?? this.x.w.renderer.domElement.height) * 0.5;
    for (const e of this.live) {
      const d = Math.hypot(e.x - x, e.z - z) - 60;
      for (const f of e.fields) { const k = d / (f.userData.span * graphics.sceneryScale); f.visible = k < 1; f.geometry.instanceCount = Math.ceil(f.userData.count * (hi ? 1 : 0.4) * (k < 0.3 ? 1 : Math.max(0.12, 1 - (k - 0.3) * 1.3))); }
    }
    for (const k in this.parts) this.parts[k].tick?.(time, cam);
    // one more district's models whenever a second has gone by quietly, so none of it happens in the middle of a drive
    if ((this.idle = (this.idle || 0) + 1) % 45 === 0) for (const k in PARTS) if (!this.parts[k]) { this.part(k); break; }
  }
  /** Lights that move with something: nine numbers each, as Site.dot writes them. */
  points(list) { return new THREE.Points(dotGeometry(list), this.dotMat); }
  dispose() { this.marsh.dispose(); this.x.group.remove(this.group); for (const k in this.parts) this.parts[k].dispose?.(); }
}

// ---------------------------------------------------------------- points of light

export function dotGeometry(d) {
  const n = d.length / 9, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { p[i * 3 + j] = d[i * 9 + j]; c[i * 3 + j] = d[i * 9 + 3 + j]; a[i * 3 + j] = d[i * 9 + 6 + j]; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aDot', new THREE.BufferAttribute(a, 3));
  g.computeBoundingSphere(); g.boundingSphere.radius += 6;
  return g;
}
/** Lamps, runway lights and fireflies: soft round points that never shrink below two pixels. aDot = size, blink, wander. */
export function dotMaterial(uT, uNight, far, hi) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT, uNight, uH: { value: 400 }, uFar: { value: far } },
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
