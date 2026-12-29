// Las Olas: the isles and their canals (fl-olas-isles.js), and the boulevard of shops and cafés (fl-olas-street.js).
// Its models: art/city_olas*.py -> art/city-olas.bin.gz. This file owns what the two share: the models, the names over the shops,
// the lamps, the strings of light in the trees and the boats that move.
import * as THREE from 'three';
import { model, names } from '../assets.js';
import { S } from '../surface.js';
import { rng } from '../util.js';
import { Pictures, Points } from './west-site.js';
import { Stock } from './west-stock.js';
import { paintSigns } from './fl-olas-signs.js';
import { Plot } from './fl-olas-plot.js';
import { Glow } from './fl-olas-glow.js';
import { HULLS, Isles } from './fl-olas-isles.js';
import { Boulevard, FROM, STREETS, TO } from './fl-olas-street.js';

const FILES = {
  get olas() { return names('olas'); }, // known once the file is here
  plants: ['royal', 'coconut', 'fan_palm', 'date_palm', 'sabal', 'oak', 'banyan', 'almond', 'poinciana', 'sea_grape', 'hedge', 'hedge_low', 'bush_flower', 'hibiscus', 'bougainvillea', 'fern', 'philodendron', 'agave', 'croton', 'flowerbed', 'banana'],
  street: ['person_g', 'person_h', 'bench', 'bin', 'bike_rack', 'lamp_deco', 'dumpster', 'parked_a', 'parked_b', 'parked_c', 'parked_e', 'parked_f', 'parked_i'],
};
const BULBS = { oak: 420, royal: 170, banyan: 420, poinciana: 300 }; // lamps in a tree
const TREES = new Set(['royal', 'oak', 'banyan', 'poinciana', 'almond', 'coconut', 'fan_palm', 'date_palm', 'sabal']);
const BIG = new Set(['oak', 'banyan', 'poinciana']); // wide crowns, which would otherwise be drawn for more than a kilometre
// boats under way on the Intracoastal: model, metres east, nearest and furthest from the bridge (north +), metres a second
const UNDERWAY = [['bo_fly', 3066, 46, 330, 2.6], ['bo_console', 3044, 40, 300, 4.2], ['bo_sail', 3078, -380, -52, 1.7], ['bo_picnic', 3036, -340, -44, 3.1]];

export class Olas {
  static kits = ['isles', 'olas'];
  static lazy = true; // built, and its models fetched, when you come within a few kilometres
  constructor(ctx) {
    this.x = ctx; this.uT = { value: 0 }; const fine = ctx.graphics.sceneryScale > 1.2, far = 640 * Math.min(1.15, ctx.graphics.sceneryScale); this.stock = new Stock(ctx, { files: FILES, cut: (n) => (BIG.has(n) ? far : 0) });
    this.stock.ready.then((ok) => { if (ok) for (const n of TREES) { const k = this.stock.ids.get(n); if (k !== undefined) { this.stock.near[k * 2] *= fine ? 0.58 : 0.8; this.stock.near[k * 2 + 1] *= fine ? 0.54 : 0.75; } } }); // hundreds of trees stand here: each takes its simpler shape a little sooner
    this.pictures = new Pictures(ctx, ctx.tex(typeof document === 'undefined' ? new THREE.Texture() : paintSigns(ctx.hi ? 1 : 0.5)), 60);
    this.dotMat = ctx.mat(dots(this.uT, ctx.w.skyMat.uniforms.uNight, ctx.w.reach, ctx.hi)); this.lamps = new Points(ctx, this.dotMat, ctx.hi ? 660 : 260); this.glow = new Glow(ctx, ctx.w.skyMat.uniforms.uNight);
    this.isles = new Isles(this); this.street = new Boulevard(this); this.lit = []; this.at = []; this.crowns = new Map(); this.boats = null; this.m = { p: new THREE.Vector3(), q: new THREE.Quaternion(), e: new THREE.Euler(), s: new THREE.Vector3(1, 1, 1) };
  }
  fill(c) {
    const t = (this.at[c.slot] = new Plot(this, c));
    if (c.zone.kit === 'isles') this.isles.fill(t, c); if (c.s1 > 2640) this.street.fill(t, c);
    if (c.s1 > FROM && c.s0 < TO) for (const side of [-1, 1]) this.x.crowd?.walk(c, side, 3.5, 7.95, 0.1, { kerb: -1, busy: 23, road: true, pass: STREETS.filter((q) => q > c.s0 - 6 && q < c.s1 + 6).map((q) => [q - 5.6, q + 5.6]), where: (s) => s > FROM - 2 && s < TO + 2 }); // people (js/crowd.js), between the cafés and the shop fronts
    if (t.trees.length) this.lit.push(t); this.lamps.put(c.slot, t.dots); this.glow.put(c.slot, t.glows);
    if (t.land.size) { const m = new THREE.Mesh(t.land.geometry(), this.x.skin); m.userData.noShadow = true; c.meshes.push(m); }
    if (!this.boats) this.launch(c.road);
  }
  /** Hang lamps in a tree standing at p. They are strung when its model is here, one tree a frame. share: how many of them. */
  tree(t, p, name, share = 1) { t.trees.push({ x: p.x, y: p.y, z: p.z, ry: p.ry, k: p.k ?? 1, name, share }); return p; }
  /** Points along the trunk and boughs of a kind of tree, x y z each. */
  crown(name) {
    if (this.crowns.has(name)) return this.crowns.get(name); const g = model('plants', name, 2); if (!g) return null;
    const P = g.attributes.position, C = g.attributes.color, I = g.index, A = [], v = [0, 1, 2].map(() => new THREE.Vector3()), n = new THREE.Vector3(), e = new THREE.Vector3(), r = rng(name.length * 77 + 5), out = [], palm = name === 'royal'; let sum = 0; g.computeBoundingBox(); const top = g.boundingBox.max.y * (palm ? 0.62 : 0.95);
    const kind = (i) => Math.round(C.getW(i) * (C.normalized ? 255 : 1)), load = (i) => v.forEach((q, k) => q.fromBufferAttribute(P, I.getX(i + k)));
    for (let i = 0; i < I.count; i += 3) { const leaf = kind(I.getX(i)) === S.LEAF; if (palm && leaf) continue; load(i); const y = (v[0].y + v[1].y + v[2].y) / 3; if (y < 0.35 || y > top) continue; n.crossVectors(e.subVectors(v[1], v[0]), v[2].clone().sub(v[0])); sum += palm ? n.length() : Math.sqrt(n.length()) * (leaf ? 0.35 : 2); A.push([sum, i]); } // thin boughs count for more than their skin, leaves for less
    if (!A.length) { this.crowns.set(name, out); return out; }
    for (let q = 0; q < BULBS[name] * (this.x.hi ? 1 : 0.4); q++) {
      const at = r() * sum; let a = 0, b = A.length - 1; while (a < b) { const m = (a + b) >> 1; if (A[m][0] < at) a = m + 1; else b = m; } load(A[a][1]); let u = r(), w = r(); if (u + w > 1) { u = 1 - u; w = 1 - w; }
      n.crossVectors(e.subVectors(v[1], v[0]), v[2].clone().sub(v[0])).normalize(); out.push(v[0].x + (v[1].x - v[0].x) * u + (v[2].x - v[0].x) * w + n.x * 0.05, v[0].y + (v[1].y - v[0].y) * u + (v[2].y - v[0].y) * w + n.y * 0.05, v[0].z + (v[1].z - v[0].z) * u + (v[2].z - v[0].z) * w + n.z * 0.05);
    }
    this.crowns.set(name, out); return out;
  }
  string(t, { x, y, z, ry, k, name, share }) {
    const L = this.crown(name); if (!L) return false; const c = Math.cos(ry) * k, s = Math.sin(ry) * k, n = Math.floor((L.length / 3) * share) * 3;
    for (let i = 0; i < n; i += 3) t.glint(x + c * L[i] + s * L[i + 2], y + L[i + 1] * k, z + c * L[i + 2] - s * L[i], i % 7 ? 0xffc880 : 0xffe6bc, 0.13); return true;
  }

  /** The boats that go up and down the Intracoastal. */
  launch(road) {
    const p = {}; let s = 1936; for (let q = 1800; q < 2070; q += 4) { road.toWorld(q, 0, p); if (Math.abs(p.x + 3053) < 3) s = q; } road.toWorld(s, 0, p); this.mid = p.z;
    this.boats = UNDERWAY.map(([name, e, a, b, v], i) => ({ m: this.stock.mover(name, HULLS[(i * 3 + 1) % HULLS.length]), e, a, b, v, u: i * 71 }));
  }
  sail(time) {
    const { p, q, e, s } = this.m;
    for (const b of this.boats) { // out and back on two lanes, turning round at the ends
      const L = b.b - b.a, R = 9, T = 2 * L + 2 * Math.PI * R; let d = (time * b.v + b.u * 5) % T, n, x, h;
      if (d < L) { n = b.a + d; x = R; h = 0; } else if ((d -= L) < Math.PI * R) { h = d / R; n = b.b + Math.sin(h) * R; x = Math.cos(h) * R; } else if ((d -= Math.PI * R) < L) { n = b.b - d; x = -R; h = Math.PI; } else { h = Math.PI + (d - L) / R; n = b.a + Math.sin(h) * R; x = Math.cos(h) * R; }
      p.set(-(b.e + x), 0.03 * Math.sin(time * 0.9 + b.u), this.mid + n); e.set(-0.012 * b.v + 0.012 * Math.sin(time * 0.8 + b.u), h, 0.02 * Math.sin(time * 0.7 + b.u * 2)); q.setFromEuler(e); b.m.matrix.compose(p, q, s);
    }
  }
  tick(time, cam) {
    this.stock.eye = cam; this.uT.value = time; this.dotMat.uniforms.uH.value = this.x.w.renderer.domElement.height * 0.5; if (this.boats) this.sail(time);
    const t = this.lit[0]; if (!t) return; // one tree a frame
    if (this.at[t.slot] !== t || !this.stock.slots[t.slot].ids.length) { this.lit.shift(); return; } // its chunk is gone
    const L = t.trees; if (L.length && !this.string(t, L[0])) return; L.shift(); if (!L.length) { this.lit.shift(); this.lamps.put(t.slot, t.dots); }
  }
}

/** Soft round lights that never shrink below two pixels and glitter a little when they are small. aDot: size, blinks a second. */
function dots(uT, uNight, far, hi) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT, uNight, uH: { value: 400 }, uFar: { value: far } },
    vertexShader: `attribute vec3 aDot, color; uniform float uT, uNight, uH, uFar; varying vec3 vC;
      void main(){
        float id = fract(position.x * 1.7 + position.z * 2.3 + position.y * 3.1), on = aDot.y > 0.0 ? smoothstep(0.2, 0.75, sin(uT * aDot.y * 6.283)) : aDot.x < 0.2 ? 0.85 + 0.15 * sin(uT * (1.0 + id * 2.0) + id * 40.0) : 1.0;
        vec4 q = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * q;
        float px = aDot.x * uH * projectionMatrix[1][1] / max(1.0, -q.z), k = max(px, 2.2); gl_PointSize = min(k, 90.0);
        vC = color * color * on * uNight * min(1.0, 0.42 + px / k) * (1.0 - smoothstep(uFar * 0.5, uFar, -q.z)) * ${hi ? '2.4' : '1.5'};
      }`,
    fragmentShader: 'varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, g = max(0.0, 1.0 - r); gl_FragColor = vec4(vC * (g * g * 0.55 + smoothstep(0.42, 0.2, r)), 1.0); }',
  });
}
