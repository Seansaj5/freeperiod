// The Everglades: a sea of sawgrass on both sides of a low bank, still sloughs with lily pads, cypress domes hung with moss, and
// nothing lit but fireflies and the eyes of alligators. Every few kilometres somebody sells airboat rides.
import * as THREE from 'three';
import { groundAt } from '../land.js';
import { hash, lerp, smooth } from '../util.js';
import { CELLS, signsOf } from './west-atlas.js';
import { shuffle, tuft } from './west-field.js';
import { CARS, OLD, PAINTS, PEOPLE, SHIRTS } from './west-havana.js';
import { S, pick } from './west-site.js';

const WILD = signsOf('wild');
// one-off places by road: [station, side, what, half width along the road, metres of clearing beyond the kerb]
const PLACES = {
  west: [[7330, 1, 'jack', 40, 62], [7760, -1, 'walk', 9, 74], [8230, 1, 'village', 26, 46], [8560, -1, 'moe', 24, 40], [9060, 1, 'walk', 9, 74], [9400, -1, 'village', 26, 46], [9730, 1, 'moe', 24, 40]],
  cardsound: [[430, 1, 'moe', 24, 40], [1110, -1, 'village', 26, 46], [1560, 1, 'walk', 9, 74]],
  krome: [[2230, 1, 'walk', 9, 74], [2830, -1, 'jack', 40, 62], [3560, 1, 'village', 26, 46], [4330, -1, 'moe', 24, 40], [5060, 1, 'walk', 9, 74]],
};
const SIGNS = { west: [[7110, 1, 14], [7560, 1, 12], [8110, -1, 11], [8420, 1, 10], [8900, -1, 15], [9250, 1, 12], [9900, -1, 10], [10110, 1, 13]], cardsound: [[250, 1, 13], [900, -1, 15], [1350, 1, 12]], krome: [[1950, 1, 15], [2560, -1, 14], [3150, 1, 12], [3900, -1, 11], [4700, 1, 13]] };

// ---------------------------------------------------------------- birds in the air, and mist

/** n birds in one mesh, flapping in the vertex shader. aBird: where each flies in the flock, and its beat. */
function flock(n, wing, w) {
  const pos = [], at = [], r = (i, k) => hash(i, k, 77), T = [[0, 0, 0.42, 0.07, 0, 0, -0.07, 0, 0], [0.07, 0, 0, 0, 0, -0.45, -0.07, 0, 0]];
  for (const k of [-1, 1]) T.push([0, 0.02, 0.13, k * wing * 0.5, 0.02, 0.1, 0, 0.02, -0.14], [k * wing * 0.5, 0.02, 0.1, k * wing * 0.5, 0.02, -0.12, 0, 0.02, -0.14], [k * wing * 0.5, 0.02, 0.1, k * wing, 0.02, -0.1, k * wing * 0.5, 0.02, -0.12]);
  for (let i = 0; i < n; i++) { const row = (i >> 1) + (i % 2), side = i % 2 ? 1 : -1, x = side * row * 1.5 + r(i, 1) * 1.6, y = (r(i, 2) - 0.5) * 2.4, z = -row * 1.6 + r(i, 3) * 1.8; for (const t of T) { pos.push(...t); for (let q = 0; q < 3; q++) at.push(x, y, z, r(i, 4) * 6.28); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aBird', new THREE.Float32BufferAttribute(at, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30); return g;
}
function flockMaterial(uT) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => { sh.uniforms.uT = uT; sh.vertexShader = 'uniform float uT; attribute vec4 aBird;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);').replace('#include <begin_vertex>', `vec3 transformed = position; float beat = sin(uT * 7.5 + aBird.w), lift = abs(position.x);
      transformed.y += lift * beat * 0.75 - step(0.9, lift) * beat * 0.12; transformed.x *= 1.0 - 0.18 * abs(beat); transformed += aBird.xyz + vec3(0.0, -0.09 * beat + 0.4 * sin(uT * 0.6 + aBird.w * 2.0), 0.3 * sin(uT * 0.4 + aBird.w));`); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
  return m;
}
/** Low mist: soft cards that stand at fixed places in the world and wrap round the camera, so there are always a few dozen. */
function mistMesh(uT, uNight, fog) {
  const n = 30, R = 320, F = (v) => v.toFixed(1), pos = [], at = [], idx = [];
  for (let i = 0; i < n; i++) { for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos.push(x, y, 0); at.push(hash(i, 1) * R, hash(i, 2) * R, 0.6 + hash(i, 3) * 0.8, hash(i, 4)); } idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 4)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT, uNight, uFog: { value: fog.color }, uK: { value: 0 } },
    vertexShader: `attribute vec4 aAt; uniform float uT; varying vec2 vQ; varying float vA;
      void main(){ vec2 c = aAt.xy + vec2(uT * 0.7, uT * 0.4), d = mod(c - cameraPosition.xz + ${F(R / 2)}, ${F(R)}) - ${F(R / 2)}; float l = length(d); vec2 t = vec2(-d.y, d.x) / max(l, 1.0);
        vQ = vec2(position.x, position.y); vA = smoothstep(26.0, 70.0, l) * (1.0 - smoothstep(${F(R * 0.34)}, ${F(R * 0.5)}, l)) * (0.6 + 0.4 * aAt.w);
        gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition.x + d.x + t.x * position.x * 34.0 * aAt.z, 0.2 + position.y * 5.5 * aAt.z, cameraPosition.z + d.y + t.y * position.x * 34.0 * aAt.z, 1.0); }`,
    fragmentShader: `uniform vec3 uFog; uniform float uNight, uK; varying vec2 vQ; varying float vA;
      void main(){ float a = (1.0 - vQ.x * vQ.x); a *= a * smoothstep(0.0, 0.18, vQ.y) * (1.0 - smoothstep(0.2, 1.0, vQ.y)); gl_FragColor = vec4(mix(uFog * 1.15, uFog * 1.7 + vec3(0.012, 0.018, 0.026), uNight), a * vA * uK * mix(0.26, 0.8, uNight));
        #include <colorspace_fragment>
      }` }));
  m.frustumCulled = false; m.renderOrder = 3; return m;
}

const BIRDS = ['egret', 'egret_fishing', 'heron', 'ibis', 'spoonbill', 'egret'];

export class Glades {
  constructor(w) {
    this.w = w; const r = (k) => { let i = 0; return () => hash(k, i++, 41); };
    this.grass = tuft(w.x.hi ? 13 : 9, 0.8, 1.5, r(1), [0.045, 0.07, 0.02], [0.40, 0.42, 0.15], 0.034); this.sea = tuft(18, 3.2, 1.7, r(2), [0.06, 0.085, 0.03], [0.36, 0.36, 0.135], 0.14);
    this.movers(w);
  }

  movers(w) {
    const G = (this.group = new THREE.Group()), fog = w.x.w.scene.fog; w.group.add(G);
    this.birdMat = flockMaterial(w.uT); this.flocks = [flock(15, 0.85, w), flock(11, 0.75, w), flock(9, 0.95, w)].map((g) => { const m = new THREE.Mesh(g, this.birdMat); G.add(m); return m; });
    this.boat = new THREE.Object3D(); G.add(this.boat); this.hull = w.stock.mover('airboat', 0x2f7f6a); this.pilot = w.stock.mover('airboat_pilot', 0xf0a03a); const d = []; for (const x of [-0.5, 0.5]) d.push(x, 1.1, 2.6, 1, 0.97, 0.88, 2.6, 0, 0); this.lamp = w.points(d); this.boat.add(this.lamp);
    this.mist = mistMesh(w.uT, w.night, fog); this.mist.visible = false; if (w.x.hi) G.add(this.mist); this.k = 0;
  }
  /** Where birds live: [x, z, y, heading] every 400 m or so of every road through here. */
  sites() {
    const L = [], city = this.w.x.city; if (!city) return L;
    for (const id of ['west', 'cardsound', 'krome']) { const r = city.byId[id]; if (r) for (let s = 200; s < r.len - 100; s += 380) if (r.districtAt(s).kit === 'glades' && !r.isDeck(s)) { const side = hash(s, 5) < 0.5 ? -1 : 1, p = r.toWorld(s, side * (62 + hash(s, 6) * 40), {}); L.push([p.x, p.z, hash(s, 7), s]); } }
    return L;
  }
  tick(time, cam) {
    const L = (this.homes ||= this.sites()), { x, z } = cam.position, F = this.flocks, near = (this.pick ||= []); near.length = 0; let best = 1e9;
    for (const h of L) { const d = Math.hypot(h[0] - x, h[1] - z); if (d < best) best = d; if (d < 620 && near.length < F.length) near.push(h); }
    this.group.visible = best < 900; if (!this.group.visible) { this.hull.shown = this.pilot.shown = false; return; }
    F.forEach((m, i) => {
      const h = near[i]; m.visible = !!h; if (!h) return;
      // round the pond: off the water, up over the road, and down again
      const u = (time / (26 + h[2] * 9) + h[2]) % 1, a = u * 6.2832 + h[2] * 6, R = 78 + h[2] * 30, up = smooth(0.06, 0.4, u) * (1 - smooth(0.72, 0.98, u)); m.position.set(h[0] + Math.cos(a) * R, 1.6 + up * (13 + h[2] * 12), h[1] + Math.sin(a) * R); m.rotation.set(-0.5 * (smooth(0.05, 0.2, u) - smooth(0.25, 0.42, u)), -a, 0.24, 'YXZ');
    });
    // one airboat runs up and down the long eastern pond line
    const road = this.w.x.city?.byId.west; if (road) { const A = 7420, B = 9640, D = B - A, q = (time * 16) % (2 * D), out = q < D, s = out ? A + q : B - (q - D), p = (this.p ||= {}), side = -1, o = road.wallAt(s, side) + 47 + 5 * Math.sin(s * 0.03); road.toWorld(s, side * o, p); this.boat.visible = Math.hypot(p.x - x, p.z - z) < 520; if (this.boat.visible) { const y = Math.max(0.03, (groundAt(p.x, p.z) + groundAt(p.x + 7, p.z) + groundAt(p.x - 7, p.z) + groundAt(p.x, p.z + 7) + groundAt(p.x, p.z - 7)) / 5 + 0.12); this.boat.position.set(p.x, y + 0.05 * Math.sin(time * 5), p.z); this.boat.rotation.set(-0.05, p.h + (out ? 0 : Math.PI) + 0.12 * Math.cos(s * 0.03), 0.02 * Math.sin(time * 3), 'YXZ'); this.lamp.visible = this.w.night.value > 0.03; this.boat.updateMatrix(); this.hull.matrix.copy(this.boat.matrix); this.pilot.matrix.copy(this.boat.matrix); } this.hull.shown = this.pilot.shown = this.boat.visible; }
    this.k += ((best < 330 ? 1 : 0) - this.k) * 0.02; this.mist.visible = this.k > 0.02; this.mist.material.uniforms.uK.value = this.k;
  }
  dispose() { for (const m of [...this.flocks, this.lamp, this.mist]) m.geometry.dispose(); this.birdMat.dispose(); this.mist.material.dispose(); this.w.group.remove(this.group); }

  fill(t, c) {
    const { road } = c, r = t.rnd, a = c.s0, b = c.s1, X = c.base.x, Z = c.base.z, places = (PLACES[road.id] || []).filter((p) => p[0] + p[3] > a && p[0] - p[3] < b), deck = road.isDeck((a + b) / 2), dry = groundAt(c.at((a + b) / 2, 40).x, c.at((a + b) / 2, 40).z) > 2.4;
    if (deck) return this.shore(t, c, r);
    const list = [], far = [], turn = () => r() * 6.283;
    for (const side of [-1, 1]) {
      const mine = places.filter((p) => p[1] === side), taken = (s, o, w = 0) => mine.some((p) => Math.abs(s - p[0]) < p[3] + w && o < p[4] + w), ok = (s, o, q) => !taken(s, o, q) && t.free(s, side, o, q);
      // --- lie of the land on a coarse grid, then grass by the thousand from it
      const O = [0.5, 3.5, 8, 14, 20, 27, 38, 52, 70, 95, 130, 180], N = 17, G = this.grid ||= new Float32Array(N * O.length * 4), p = {};
      for (let i = 0; i < N; i++) for (let j = 0; j < O.length; j++) { const s = a + ((b - a) * i) / (N - 1), k = (i * O.length + j) * 4; c.spot(Math.min(road.len - 0.1, s), side, O[j], p); G[k] = p.x - X; G[k + 1] = p.y; G[k + 2] = p.z - Z; G[k + 3] = t.free(Math.min(road.len - 0.1, s), side, O[j], 1) ? 1 : 0; }
      // where alligators bask and herons fish: the grass is trodden flat there and as far as the road, or nobody would see them
      const wallow = []; for (let i = 0; i < 3; i++) { const s = a + 12 + i * 50 + r() * 34, o = 4.2 + r() * 3.6; if (ok(s, o, 3) && c.ground(s, side, o) > 0.1) wallow.push([s, o, i]); }
      const sow = (out, n, o0, o1, bias, size, tall) => {
        for (let q = 0; q < n; q++) {
          const u = r() * (N - 1), o = o0 + (o1 - o0) * Math.pow(r(), bias), i = Math.min(N - 2, Math.floor(u)), f = u - i; let j = 0; while (j < O.length - 2 && O[j + 1] < o) j++; const g = Math.max(0, (o - O[j]) / (O[j + 1] - O[j])), k = (i * O.length + j) * 4, m = k + O.length * 4;
          if (!(G[k + 3] && G[k + 7] && G[m + 3] && G[m + 7])) continue; const at = (e) => lerp(lerp(G[k + e], G[k + 4 + e], g), lerp(G[m + e], G[m + 4 + e], g), f), y = at(1); if (y < -0.32 || (y < 0.02 && r() < 0.45)) continue; const s = a + ((b - a) * u) / (N - 1); if (mine.length && taken(s, o, 1) && !(o < 9 && mine[0][2] === 'village')) continue; if (o < 12 && wallow.some((w) => Math.abs(s - w[0]) < 3.1 && o < w[1] + 1.4)) continue;
          const h = r() * 6.283, z = size * (0.75 + r() * 0.5); out.push(at(0), Math.max(y, -0.15) - 0.05, at(2), z, Math.cos(h), Math.sin(h), Math.min(1, Math.max(0, 0.42 + 0.5 * Math.sin(s * 0.021 + o * 0.05 + side) * r() + (r() - 0.5) * 0.3)), z * tall * (0.5 + 0.6 * smooth(0.5, 7, o)) * (dry ? 0.7 : 1));
        }
      };
      sow(list, dry ? 1200 : 2100, 0.8, 42, 1.9, 1, 1); sow(far, dry ? 210 : 520, 24, 178, 1.15, 1, 1);
      // --- trees: domes in the ponds, mangroves on the edges, pines and palmetto where it is dry
      if (dry) {
        for (let s = a + r() * 7; s < b; s += 6 + r() * 7) { const o = 8 + r() * r() * 110; if (ok(s, o, 3)) t.put('pine', s, side, o, { k: 0.75 + r() * 0.5, turn: turn() }); }
        for (let i = 0; i < 34; i++) { const s = a + r() * 160, o = 3.5 + r() * r() * 60; if (ok(s, o, 1.4)) t.put(i % 6 ? 'palmetto' : 'sabal', s, side, o, { k: (i % 6 ? 0.8 : 0.5) + r() * 0.5, turn: turn() }); }
      } else {
        const ds = a + 30 + r() * 100, dO = 62 + r() * 34; if (hash(c.i, side, 3) < 0.78 && ok(ds, dO, 17)) this.dome(t, c, ds, side, dO, 0.85 + r() * 0.3);
        for (let i = 0; i < 3; i++) { const s = a + r() * 160, o = 130 + r() * 170; if (ok(s, o, 16)) t.put('dome', s, side, o, { turn: turn(), k: 0.75 + r() * 0.45, y: 0 }); }
        for (let i = 0; i < 6; i++) { const s = a + r() * 160, o = 15 + r() * 36; if (!ok(s, o, 3)) continue; const y = c.ground(s, side, o); if (y < 0.5) { const cy = y < -0.1 && r() < 0.6; t.put(cy ? 'cypress' : 'mangrove', s, side, o, { y: Math.max(y, -0.35), k: 0.75 + r() * 0.35, turn: turn() }); if (cy) t.put('knees', s, side, o, { y: 0, k: 1 + r() * 0.5, turn: turn() }); } else if (r() < 0.5) t.put('snag', s, side, o, { turn: turn(), k: 0.8 + r() * 0.5 }); else t.put('oak', s, side, o, { turn: turn(), k: 0.5 + r() * 0.2 }); }
        for (let i = 0; i < 9; i++) { const s = a + r() * 160, o = 3 + r() * 24; if (ok(s, o, 1.4) && c.ground(s, side, o) > 0.7) t.put(i % 3 ? 'palmetto' : 'bush', s, side, o, { turn: turn(), k: 0.7 + r() * 0.5 }); }
      }
      for (let s = a + r() * 30; s < b; s += 44) { const o = 210 + r() * 190; if (t.free(s, side, o, 24)) t.put('hammock', s, side, o, { turn: (r() - 0.5) * 0.8, k: 0.8 + r() * 0.5, y: Math.max(0, c.ground(s, side, o)) - 0.1 }); }
      for (let i = 0; i < 5; i++) { const s = a + r() * 160, o = 12 + r() * 46; if (ok(s, o, 2) && c.ground(s, side, o) > 0.35) t.put('sabal', s, side, o, { dy: -0.1, turn: turn(), k: 0.62 + r() * 0.4 }); }
      // --- the water's edge
      for (let i = 0; i < 46; i++) {
        const s = a + r() * 160, o = 8 + r() * 40; if (!ok(s, o, 1)) continue; const y = c.ground(s, side, o);
        if (y < -0.3) { t.put('lilies', s, side, o, { y: 0.01, turn: turn(), k: 0.9 + r() * 0.7 }); if (i % 11 === 0) t.put(i % 2 ? 'log_turtles' : 'anhinga', s, side, o + 2, { y: 0, turn: turn() }); }
        else if (y < 0.15) { if (i % 3 === 0) t.put(pick(BIRDS, r()), s, side, o, { y: Math.max(y, -0.2), turn: turn(), k: 1 + r() * 0.25 }); else t.put(i % 3 === 1 ? 'cattails' : 'reeds', s, side, o, { turn: turn(), k: 0.9 + r() * 0.5 }); }
      }
      for (let i = 0; i < 3; i++) { const s = a + r() * 160, o = 8 + r() * 12, y = c.ground(s, side, o); if (ok(s, o, 2) && y < -0.25) { t.put('gator_swim', s, side, o, { y: 0.02, turn: turn() }); this.eyes(t, s, side, o, 0.14 - y); } }
      for (const [s, o, i] of wallow) {
        if (i === 2) { for (let k = 0; k < 3; k++) t.put(pick(BIRDS, r()), s - 1.2 + k * 1.3, side, o + (k % 2) * 0.9, { turn: 1.2 + r() * 0.8 + k * 2.6, k: 1.1 + r() * 0.25 }); continue; }
        t.put(r() < 0.6 ? 'gator_open' : 'gator', s, side, o, { turn: (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.8), k: 1.0 + r() * 0.4, dy: -0.02 }); this.eyes(t, s, side, o, 0.5);
      }
      for (let i = 0; i < 64; i++) { const s = a + r() * 160, o = 1.5 + r() * r() * 46; if (t.free(s, side, o, 1)) t.dot(s, side, o, 0.7 + r() * 2.4 + Math.max(0, -c.ground(s, side, o)), r() < 0.8 ? 0xe0ff50 : 0xffe860, 0.24, 0.16 + r() * 0.3, 1.6); }
      for (const pl of mine) if (a <= pl[0] && pl[0] < b) this.place(t, c, side, pl, r);
      for (const [s, k, n] of SIGNS[road.id] || []) if (k === side && a <= s && s < b && ok(s, 3, 2)) this.sign(t, s, side, 3.2, n, { turn: side * 0.35, dy: -0.1 });
      const ps = a + 100; if (hash(c.i, side, 9) < 0.3 && ok(ps, 1.4, 1)) { const q = t.put('sign_post', ps, side, 1.4, { turn: side * Math.PI / 2, k: 1.1 }); t.board(q, CELLS[c.i % 2 ? 'panther' : 'gatorx'], 0, 2.18, 0.05, 0.78, 0.78, { glow: 0.1 }); }
      // a culvert where the water comes nearest to the road
      const cs = a + 20 + hash(c.i, side, 12) * 120; let co = 0; for (let o = 6; o < 20; o += 0.5) if (c.ground(cs, side, o) < 0.1) { co = o; break; }
      if (co && ok(cs, co, 3)) t.put('culvert', cs, side, co - 0.6, { y: 0, turn: Math.PI });
    }
    if (list.length) t.fields.push({ base: this.grass, list: shuffle(list, r), reach: 300 }); if (far.length) t.fields.push({ base: this.sea, list: shuffle(far, r), reach: 600 });
    // --- the old power line, leaning, with vultures on it
    const side = road.id === 'west' ? 1 : -1, at = (s, x, y) => { const q = c.spot(Math.min(s, road.len - 1), side, 11 + x, {}); q.y += y; return q; }, lean = (s) => (hash(Math.round(s), 21) - 0.5) * 0.1;
    for (let i = 0; i < 4; i++) { const s = a + i * 40 + 12, e = s + 40, hit = (q) => places.some((p) => p[1] === side && Math.abs(q - p[0]) < p[3] + 2) || !t.free(Math.min(q, road.len - 1), side, 11, 1); if (hit(s)) continue; t.put('pole', s, side, 11, { turn: Math.PI / 2, roll: lean(s) }); if (hash(Math.round(s), 4) < 0.55) for (let q = 0; q < 1 + (i % 2); q++) { const P = at(s, q ? 0.8 : -0.7, 9.86); P.ry = turn(); t.place('vulture', P); } if (!hit(e)) for (const x of [-1.1, 0.45, 1.1]) t.wire(at(s, x, 9.95), at(e, x, 9.95), 1.3); }
  }
  /** Real trees standing in the water near the road; one light model further off (stock.js picks by distance for each). */
  dome(t, c, s, side, out, k) {
    const r = t.rnd, p = c.spot(s, side, out, {}); p.y = 0; p.ry = r() * 6; p.k = 1;
    for (let i = 0; i < 12; i++) { const a = i * 2.4, d = i ? (3 + 3.1 * Math.sqrt(i)) * k : 0; t.by('cypress', p, Math.cos(a) * d * 1.25, -0.4, Math.sin(a) * d, { turn: r() * 6, k: k * (1.25 - d * 0.045 + r() * 0.12) }); if (i % 2) t.by('knees', p, Math.cos(a) * d * 1.25 + 1.2, 0, Math.sin(a) * d, { turn: r() * 6 }); }
  }
  sign(t, s, side, out, n, o) { const p = t.put('tree_sign', s, side, out, o); t.board(p, CELLS['board' + n], 0, 1.12, 0.062, 3.36, 1.66, { glow: 0.25 }); return p; }
  /** Two red points that only show in the dark. */
  eyes(t, s, side, o, h) { for (const k of [-0.1, 0.1]) t.dot(s + k, side, o - 1.2, h, 0xff5a20, 0.24); }
  /** Bridge ends and islands: mangroves with their feet in the sea. */
  shore(t, c, r) { for (const side of [-1, 1]) for (let i = 0; i < 12; i++) { const s = c.s0 + r() * 160, o = 14 + r() * 60, y = c.ground(s, side, o); if (y > -1.2 && y < 1.2 && t.free(s, side, o, 1)) t.put('mangrove', s, side, o, { y: Math.max(y, -0.3), k: 0.8 + r() * 0.5, turn: r() * 6 }); } }

  place(t, c, side, [s, , what, w], r) {
    if (!t.free(s, side, 16, 12)) return; const Y = 3.17, sand = 0xc4b08a, who = (q, x, y, z, turn) => t.by(pick(PEOPLE, r()), q, x, y, z, { turn, tint: pick(SHIRTS, r()), k: 0.96 + r() * 0.08 }), car = (x, o, g) => t.put(r() < 0.5 ? pick(OLD, r()) : pick(CARS, r()), x, side, o, { tint: pick(PAINTS, r()), ...g });
    if (what === 'walk') {
      const y0 = c.spot(s, side, 1.5, {}).y, n = 11, q = c.spot(s, side, 1.6, {}); q.ry = q.h + side * Math.PI / 2; q.k = 1; const drop = Math.max(0, y0 - 1.1); q.y = 0;
      for (let i = 0; i < n; i++) t.by('boardwalk', q, 0, drop * Math.max(0, 1 - i / 3), -6 * i, { lean: i < 3 ? Math.atan2(drop / 3, 6) * -1 : 0 }); const e = t.by('lookout', q, 0, 0, -6 * n); for (const [x, z, a] of [[-1.4, -4.4, 3], [1.2, -3, 1.4], [0.3, -5.2, 3.3]]) who(e, x, 1.1, z, a); who(q, 0.3, 1.1, -26, 0.2); who(q, -0.4, 1.1, -27, 3);
      this.sign(t, s + 5, side, 3, 12, { turn: side * 0.5 }); car(s - 6, 3.4, { turn: Math.PI / 2 }); return;
    }
    if (what === 'village') {
      t.plot(s, side, 21, 50, 38, 1.35, 0xc2ae84, S.SAND); const g = { y: 1.35 };
      for (const [x, o, k] of [[-14, 15, 0], [0, 12, 1], [14, 16, 0], [-8, 31, 1], [9, 33, 0], [19, 27, 0]]) { t.put(k ? 'chickee_long' : 'chickee', s + x, side, o, { ...g, turn: (r() - 0.5) * 0.7 }); t.dot(s + x, side, o, 2.5 - c.ground(s + x, side, o), 0xffa040, 3); }
      const f = t.put('campfire', s + 2, side, 22, g); t.dot(s + 2, side, 22, 2.1 - c.ground(s + 2, side, 22), 0xff8a2a, 7, 1.3); for (let i = 0; i < 7; i++) who(f, Math.cos(i * 0.9) * 2.6, 0, Math.sin(i * 0.9) * 2.6, -i * 0.9 - Math.PI / 2);
      for (const [x, o] of [[-22, 34], [22, 37], [-20, 6], [23, 8]]) t.put('sabal', s + x, side, o, { ...g, turn: r() * 6, k: 0.7 + r() * 0.3 }); for (const [x, o, a] of [[-18, 39, 1.5], [6, 41, 1.8]]) t.put('canoe', s + x, side, o, { y: x < 0 ? 0.6 : 0.02, turn: a }); for (let i = 0; i < 9; i++) t.put(i % 2 ? 'palmetto' : 'banana', s - 22 + i * 5.5, side, 36 + r() * 3, { y: 1.3, turn: r() * 6, k: 0.8 + r() * 0.3 }); return;
    }
    const J = what === 'jack', L = J ? 26 : 20, g = { y: Y }; t.plot(s, side, L / 2 + 0.6, w * 2 - 4, L, Y, sand, S.SAND);
    const p = t.put(what, s + (J ? 8 : 4) * side, side, L - (J ? 9 : 8), { ...g, tint: 0xffffff }); for (let i = 0; i < (J ? 6 : 3); i++) car(s - w + 9 + i * 4.4, 7 + (i % 2), { ...g, turn: r() < 0.5 ? 0 : Math.PI });
    if (J) {
      const q = t.put('jack_sign', s - w + 6, side, 5, { ...g, turn: side * 0.7 }); t.board(q, CELLS.gator, 0, 2.42, 0.1, 8.06, 4.03, { glow: 0.8 }); t.dot(s - w + 6, side, 6, 6, 0xffe0a0, 5); t.board(p, WILD[0], 0, 4.05, 3.35, 6.4, 1.2, { glow: 0.6 });
      for (let i = 0; i < 3; i++) { t.put('dock', s - 18 + i * 9, side, L + 1, { y: 0 }); t.put('airboat', s - 14.6 + i * 9, side, L + 9 + i * 2, { y: 0.03, turn: Math.PI + (r() - 0.5) * 0.4, tint: [0xc23a34, 0xf0b43a, 0x2f6fa8][i] }); }
      for (const [x, z, a] of [[6, 4.6, 3], [6.9, 5.4, 2.8], [5.2, 6, 3.4], [-6, 1.8, 0.4], [-2, 5, 1]]) who(p, x, z < 3.2 ? 0.5 : 0, z, a);
    } else { t.board(p, WILD[7], 0, 3.6, 0.862, 6.5, 1.2, { glow: 0.6 }); t.put('dock', s + 13, side, L + 1, { y: 0 }); t.put('airboat', s + 9, side, L + 9, { y: 0.03, turn: 2.8, tint: 0x3f8f9a }); this.sign(t, s - w + 5, side, 4, 11, { ...g, turn: side * 0.5 }); for (const [x, z, a] of [[3.4, 1.6, 3], [0.7, 5.2, 3.4], [-0.8, 3.5, 0.2], [-4.2, 4.6, 3]]) who(p, x, 0, z, a); }
    for (const x of [-4, 6]) t.dot(s + x + 6, side, L - 6, 3.1, 0xffc27a, 3); t.put('gator_open', s - 3, side, L - 1.5, { ...g, turn: 2.6, k: 1.2 });
    for (let i = 0; i < 5; i++) t.put(pick(['sabal', 'coconut', 'palmetto'], r()), s - w + 5 + i * (w / 2.7), side, L - 1 + r(), { y: Y - 0.1, turn: r() * 6, k: 0.65 + r() * 0.3 });
  }
}
