// Neon Keys waterfront. Each 160 metre chunk reuses a fixed slot in the scenery pools.
import * as THREE from 'three';
import { Landmarks } from './landmarks.js';
import { feeder } from './miami.js';
import { CHUNK, Pool, triMesh, mergeGeos } from './gfx.js';
import { rng, hash, smooth, lerp } from './util.js';

const ROW = 8; // metres between terrain rows

/** Smooth value noise in [0, 1). */
function vnoise(seed, x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(seed, xi, yi), b = hash(seed, xi + 1, yi), c = hash(seed, xi, yi + 1), d = hash(seed, xi + 1, yi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}

export class Scenery {
  constructor(world, m) {
    this.w = world; this.m = m; this.hi = world.hi;
    this.group = new THREE.Group();
    world.scene.add(this.group);
    this.pools = [];
    this.mats = [];
    this.texs = [];
    this.time = 0;
    this.buildKeys();
    this.landmarks = new Landmarks(this);
  }

  pool(geo, mat, per, colors = false) { const p = new Pool(this.group, geo, mat, per, colors); this.pools.push(p); return p; }
  mat(m) { this.mats.push(m); return m; }
  tex(t) { this.texs.push(t); return t; }
  clearSlot(slot) {
    this.landmarks.clear(slot);
    if (slot === this.pierSlot) this.pier.visible = false;
    for (const p of this.pools) p.clear(slot);
  }

  dispose() {
    this.landmarks.dispose();
    for (const p of this.pools) p.dispose();
    this.cabs.geometry.dispose(); this.cabs.dispose();
    this.group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) o.geometry.dispose(); });
    this.w.scene.remove(this.group);
    for (const m of this.mats) m.dispose();
    for (const t of this.texs) t.dispose();
  }

  /** A ring of far silhouettes just inside the sky. */
  farRing(tex, y, h) {
    tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = 3;
    this.far = new THREE.Mesh(new THREE.CylinderGeometry(1300, 1300, h, 64, 1, true), this.mat(new THREE.MeshBasicMaterial({ map: this.tex(tex), transparent: true, side: THREE.BackSide, fog: false, depthWrite: false })));
    this.far.renderOrder = -1;
    this.farY = y;
    this.group.add(this.far);
  }
  fillChunk(i, slot, s0, s1, base, meshes, feats) {
    this.keysChunk(i, slot, s0, s1, base, meshes, feats);
  }

  tick(time) {
    this.time = time;
    if (this.pier.visible) {
      this.rim.rotation.z = time * 0.084;
      // The gondolas hang level, even at the top of the wheel.
      for (let i=0;i<42;i++) {
        const a = this.rim.rotation.z + i*Math.PI/21;
        this.cabs.setMatrixAt(i,this.cabTransform.makeTranslation(27*Math.cos(a),36.8+27*Math.sin(a),0));
      }
      this.cabs.instanceMatrix.needsUpdate=true;
    }
    if (this.beaconMat) { const on = Math.sin(time * 3.2) > 0.3 ? (this.hi ? 2.5 : 1) : 0.1; this.beaconMat.color.setRGB(on, on * 0.06, on * 0.06); }
    if (this.seaMat) this.seaMat.uniforms.uT.value = time;
    if (this.flickMat) { const on = Math.sin(time * 2.1) > 0.82 && Math.sin(time * 37) > 0.2 ? 0.25 : 1; this.flickMat.color.setScalar(on * this.flickK); }
  }

  follow(cam) {
    if (this.far) this.far.position.set(cam.position.x, this.farY, cam.position.z);
    if (this.sea) { this.sea.position.x = cam.position.x; this.sea.position.z = cam.position.z; }
  }

  // ---------------------------------------------------------------- terrain strips

  /**
   * Terrain beside the road on one side (side -1 left, 1 right) from s0 to s1.
   * prof(s) -> [[dOffset, y], ...] with dOffset measured outward from the barrier; color(s, dOff, y, k) -> [r, g, b].
   */
  strip(s0, s1, side, base, prof, color, mat, meshes) {
    const road = this.w.road, p = {};
    const rows = Math.round((s1 - s0) / ROW) + 1;
    let cols = 0;
    const pos = [], col = [], idx = [], uv = [];
    for (let r = 0; r < rows; r++) {
      const s = s0 + r * ROW;
      const k = road.kappa(s), inside = side * k < 0 && Math.abs(k) > 1e-5 ? 0.62 / Math.abs(k) : 1e9; // never fold over the inside of a bend
      const pr = prof(s);
      cols = pr.length;
      pr.forEach(([dd, y], j) => {
        const d = Math.min(road.wallAt(s) + dd, inside);
        road.toWorld(s, side * d, p);
        pos.push(p.x - base.x, y, p.z - base.z);
        col.push(...color(s, dd, y, j));
        uv.push(Math.min(1,dd/8),s/8);
      });
    }
    for (let r = 1; r < rows; r++) for (let j = 1; j < cols; j++) {
      const a = (r - 1) * cols + j - 1, b = r * cols + j - 1, c = r * cols + j, d = (r - 1) * cols + j;
      idx.push(a, b, c, a, c, d);
    }
    let g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g = g.toNonIndexed(); // faceted: every triangle catches the light on its own
    g.computeVertexNormals();
    meshes.push(new THREE.Mesh(g, mat));
  }

  /** How much of the shoreline sinks below the water at a bridge. */
  bridgeAmt(s, feats) { let k = 0; for (const f of feats) if (f.kind === 'bridge') k = Math.max(k, smooth(f.a - 90, f.a + 40, s) * (1 - smooth(f.b - 40, f.b + 90, s))); return k; }
  addSea(deep, sky) {
    const hi = this.hi, m = this.m, sun = m.sky.sun, fog = this.w.scene.fog;
    this.seaMat = this.mat(new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uDeep: { value: new THREE.Vector3(...deep) }, uSky: { value: new THREE.Vector3(...sky) }, uSunDir: { value: new THREE.Vector3(...sun.dir).normalize() }, uSunCol: { value: new THREE.Vector3(...sun.col) }, uFog: { value: fog.color }, uNear: { value: fog.near }, uFar: { value: fog.far * 1.6 }, uHi: { value: hi ? 1 : 0 } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uT, uNear, uFar, uHi; uniform vec3 uDeep, uSky, uSunDir, uSunCol, uFog; varying vec3 vW;
        void main(){
          vec2 p = vW.xz; float t = uT;
          float a = p.x * 0.045 + t * 0.8, b = p.y * 0.052 - t * 0.7, c = (p.x + p.y) * 0.13 + t * 1.3, d = (p.x * 0.6 - p.y) * 0.31 - t * 1.9, e = (p.y * 0.8 + p.x * 0.3) * 0.7 + t * 2.6;
          vec2 g = vec2(cos(a) * 0.5 + cos(c) * 0.3 + cos(d) * 0.18 * 0.6 + cos(e) * 0.08, cos(b) * 0.5 + cos(c) * 0.3 - cos(d) * 0.18 + cos(e) * 0.1);
          vec3 N = normalize(vec3(-g.x * 0.11, 1.0, -g.y * 0.11));
          vec3 V = normalize(cameraPosition - vW);
          float fr = pow(1.0 - max(dot(N, V), 0.0), 4.0);
          vec3 R = reflect(-V, N);
          float sd = max(dot(R, uSunDir), 0.0);
          vec3 col = mix(uDeep, uSky, 0.1 + fr * 0.75) + uSunCol * (pow(sd, 260.0) * (uHi > 0.5 ? 1.9 : 1.15) + pow(sd, 10.0) * 0.17 + pow(sd, 3.0) * 0.08);
          float dist = length(cameraPosition.xz - vW.xz);
          col = mix(col, uFog, smoothstep(uNear, uFar, dist) * 0.92);
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), this.seaMat);
    this.sea.rotation.x = -Math.PI / 2;
    this.sea.position.y = m.sea;
    this.group.add(this.sea);
  }

  /** Low concrete causeway deck and paired piers. */
  bridge(f, sa, sb, slot, base, meshes) {
    if (sb <= sa) return;
    const road = this.w.road, W = road.wallAt(f.a), sea = this.m.sea, p = {};
    const local = (s, d, y) => { road.toWorld(s, d, p); return [p.x - base.x, y, p.z - base.z]; };
    const ry = (s) => road.center(s, p).y;
    // deck slab under the road
    const slab = [], n = Math.max(1, Math.ceil((sb - sa) / 4));
    for (let r = 0; r < n; r++) {
      const a = sa + ((sb - sa) * r) / n, b = sa + ((sb - sa) * (r + 1)) / n;
      for (const [d0, y0, d1, y1] of [[-(W + 0.6), -0.05, -(W + 0.6), -1.5], [W + 0.6, -0.05, W + 0.6, -1.5], [-(W + 0.6), -1.5, W + 0.6, -1.5]]) {
        const A = local(a, d0, ry(a) + y0), B = local(b, d0, ry(b) + y0), C = local(b, d1, ry(b) + y1), D = local(a, d1, ry(a) + y1);
        slab.push(A, B, C, A, C, D);
      }
    }
    meshes.push(triMesh(slab, this.matConcrete));
    // piers
    for (let s = Math.ceil((f.a - 40) / 45) * 45; s <= f.b + 40; s += 45) {
      if (s < sa || s >= sb) continue;
      const top = ry(s) - 1.5;
      for (const sx of [-1, 1]) { road.toWorld(s, sx * (W - 1.5), p); this.piers.add(slot, p.x, sea - 14, p.z, p.h, 1, top - sea + 14, 1); }
    }
  }

  // ---------------------------------------------------------------- keys (a neon beach city at dusk)

  buildPier() {
    const pier = this.pier = new THREE.Group();
    pier.visible = false;
    this.group.add(pier);
    const rim = this.rim = new THREE.Group();
    rim.position.y = 37;
    pier.add(rim);
    const bars=[], colors=[];
    function part(g, color) { bars.push(g); colors.push(color); }
    part(new THREE.BoxGeometry(64,1.4,21).translate(0,3.4,0),0x22213a);
    for (const side of [-1,1]) {
      for (let j=-3;j<=3;++j) part(new THREE.CylinderGeometry(0.62,0.86,5,6).translate(j*9,1,side*8),0x241837);
      part(new THREE.BoxGeometry(64,0.38,0.5).translate(0,3.6,side*10.6),0xff4289);
      for (const x of [-1,1]) part(new THREE.BoxGeometry(1.1,36,0.9).rotateZ(x*0.35).translate(x*6,20,side*2.9),0x659fb3);
    }
    const mat = this.mat(new THREE.MeshBasicMaterial({vertexColors:true,color:new THREE.Color().setScalar(this.hi ? 1.9 : 1)}));
    pier.add(new THREE.Mesh(mergeGeos(bars,colors),mat));
    bars.length=colors.length=0;
    for (const side of [-1,1]) {
      part(new THREE.TorusGeometry(27,0.28,5,64).translate(0,0,side*1.8),0xff3caa);
      part(new THREE.TorusGeometry(24,0.18,4,64).translate(0,0,side*1.8),0x35ecff);
    }
    part(new THREE.TorusGeometry(5,0.65,6,30),0xffbb55);
    part(new THREE.CylinderGeometry(2,2,7,16).rotateX(Math.PI*0.5),0xff598f);
    for (let i=0;i<12;i++) part(new THREE.BoxGeometry(0.21,54,0.25).rotateZ(i*Math.PI/12),i%2?0xf55386:0x95e4f8);
    rim.add(new THREE.Mesh(mergeGeos(bars,colors),mat));
    const cab = mergeGeos([new THREE.BoxGeometry(2.8,2.4,3),new THREE.BoxGeometry(3,0.47,3.3).translate(0,1.12,0),
      new THREE.BoxGeometry(2.9,0.37,3.1).translate(0,-1.2,0)],[0x34254b,0xffc058,0xff4e81]);
    // All cabins share a shape and an instance buffer.
    this.cabs = new THREE.InstancedMesh(cab,mat,42);
    this.cabs.frustumCulled=false;
    pier.add(this.cabs);
    this.cabTransform = new THREE.Matrix4();
  }

  buildKeys() {
    const hi = this.hi, m = this.m, glow = hi ? 2.4 : 1;
    this.buildPier();
    this.farRing(neonSkylineTexture(), m.sea + 58, 150);
    this.addSea([0.0, 0.085, 0.145], [0.32, 0.1, 0.33]);
    this.landMat = this.mat(new THREE.MeshLambertMaterial({ map:this.tex(paverTexture()), vertexColors: true, side: THREE.DoubleSide }));
    const streetMat = this.mat(new THREE.MeshLambertMaterial({vertexColors:true}));
    this.beds = this.pool(planterGeometry(),streetMat,18);
    this.seats = this.pool(benchGeometry(),streetMat,8);
    this.bollards = this.pool(mergeGeos([
      new THREE.CylinderGeometry(0.104,0.14,0.84,8).translate(0,0.36,0),
      new THREE.CylinderGeometry(0.115,0.115,0.17,8).translate(0,0.69,0),
    ],[0x272337,0xffc583]),this.mat(new THREE.MeshBasicMaterial({vertexColors:true})),28);
    this.palms = this.pool(palmGeometry(), this.mat(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), 36);
    this.matConcrete = this.mat(new THREE.MeshLambertMaterial({ color: 0xb4a8b0, side: THREE.DoubleSide }));
    this.piers = this.pool(new THREE.BoxGeometry(2.2, 1, 3.2).translate(0, 0.5, 0), this.matConcrete, 10);
    this.matNeon = [[1, 0.16, 0.6], [0.1, 0.85, 1]].map((c) => this.mat(new THREE.MeshBasicMaterial({ color: new THREE.Color(c[0] * glow, c[1] * glow, c[2] * glow), side: THREE.DoubleSide })));
    // hotels: pastel walls (each its own colour), lit windows, and a matching set of neon lines
    const winTex = this.tex(windowTexture());
    winTex.anisotropy = 4;
    const wall = this.mat(new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: hi ? 0.85 : 0.8 }));
    const neon = this.mat(new THREE.MeshBasicMaterial({ color: new THREE.Color(glow, glow, glow) }));
    this.hShapes = [[34, 21, 22], [26, 31.5, 20]];
    this.hotels = this.hShapes.map(([w, h, d]) => this.pool(hotelGeometry(w, h, d), wall, 8, true));
    this.hotelNeon = this.hShapes.map(([w, h, d]) => this.pool(hotelNeonGeometry(w, h, d), neon, 8, true));
    // glass towers behind them, each with a lit crown
    const glass = this.mat(new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: hi ? 1.0 : 0.9 }));
    this.towers = this.pool(mergeUV([boxWithTiledUV(29, 26, 28),boxWithTiledUV(24, 48, 24).translate(0,26,0),boxWithTiledUV(20, 10, 20).translate(0,74,0)]), glass, 12, true);
    this.crowns = this.pool(mergeGeos([new THREE.BoxGeometry(20.4, 0.62, 20.4).translate(0, 84.3, 0), new THREE.BoxGeometry(24.6, 0.42, 24.6).translate(0, 74.2, 0), new THREE.BoxGeometry(29.4, 0.46, 28.4).translate(0,26,0), new THREE.BoxGeometry(0.5, 9, 0.5).translate(0, 89, 0)]), neon, 12, true);
    // roadside neon: tall motel signs and billboards for made-up brands
    this.signTex = [['MOTEL', '#ff3aa8', '#3de0ff'], ['HOTEL', '#3de0ff', '#ff3aa8'], ['DINER', '#ffd23a', '#ff3aa8'], ['ARCADE', '#b56bff', '#3de0ff']].map((a) => this.tex(pylonTexture(...a)));
    const signMats = this.signTex.map((t) => this.mat(new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(hi ? 1.7 : 1, hi ? 1.7 : 1, hi ? 1.7 : 1), side: THREE.DoubleSide })));
    this.flickMat = signMats[0]; this.flickK = hi ? 1.7 : 1;
    this.signFaces = signMats.map((mt) => this.pool(new THREE.PlaneGeometry(3.4, 10.2).translate(0, 9.4, 0), mt, 2));
    this.signPosts = this.pool(mergeGeos([new THREE.BoxGeometry(3.9, 10.7, 0.5).translate(0, 9.4, 0), new THREE.BoxGeometry(0.55, 4.2, 0.55).translate(0, 2.1, 0)]), this.mat(new THREE.MeshLambertMaterial({ color: 0x2a2233 })), 3);
    this.adTex = [['CORAL COLA', '#ff5a8a', 'taste the sunset'], ['FLAMINGO FM', '#ff3aa8', '99.9 · beach all night'], ['WAVE RIDER', '#3de0ff', 'surf · skate · arcade'], ['NEON PALMS', '#6dff8a', 'motel · pool · vacancy']].map((a) => this.tex(adTexture(...a)));
    this.adFaces = this.adTex.map((t) => this.pool(new THREE.PlaneGeometry(12, 5.2), this.mat(new THREE.MeshBasicMaterial({ map: t, color: hi ? new THREE.Color(1.5, 1.5, 1.5) : 0xffffff, side: THREE.DoubleSide })), 2));
    this.adFrames = this.pool(mergeGeos([new THREE.BoxGeometry(12.6, 5.8, 0.4).translate(0, 0, -0.25), new THREE.BoxGeometry(0.6, 1, 0.6).translate(0, -3.4, -0.3)]), this.mat(new THREE.MeshLambertMaterial({ color: 0x2a2233 })), 2);
    this.adPoles = this.pool(new THREE.CylinderGeometry(0.45, 0.6, 1, 8).translate(0, 0.5, 0), this.mat(new THREE.MeshLambertMaterial({ color: 0x3a3144 })), 2);
    // the beach: flamingos in the shallows, umbrellas, lifeguard huts, boats out on the bay
    this.flamingos = this.pool(flamingoGeometry(), this.mat(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a0c1c })), 9);
    this.umbrellas = this.pool(umbrellaGeometry(), this.mat(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), 8, true);
    this.boats = this.pool(boatGeometry(), this.mat(new THREE.MeshLambertMaterial({ vertexColors: true })), 2);
  }

  keysProfile(s, side, ry, feats) {
    const seed = this.w.seed, sea = this.m.sea;
    const n = (k) => vnoise(seed + side * 5 + k, s * 0.02, k * 0.9);
    const area = this.w.road.districtAt(s).id;
    const city = side > 0 || area === 'fifth' || area === 'downtown' && this.w.road.station(s) >= 2976;
    let pr;
    if (city) pr = [[0.25, ry-0.08], [3, ry-0.07], [9, ry-0.06], [40, ry-0.11], [95, ry+0.5*n(1)], [180, ry], [300, ry-1.5], [420, sea-3]];
    else if (area === 'ocean') pr = [[0.25, ry-0.06], [3, ry-0.04], [8, ry-0.16], [14, sea+2.1+0.3*n(1)], [30, sea+0.55+0.25*n(2)], [44, sea-0.5], [70, sea-3], [420, sea-9]];
    else pr = [[0.25, ry-0.06], [3, ry-0.04], [7, ry-0.13], [10, ry-0.22], [11, sea-0.8], [22, sea-3], [70, sea-4], [420, sea-9]];
    const bk = this.bridgeAmt(s, feats);
    if (bk > 0) pr = pr.map(([dd, y], j) => [dd, j === 0 ? y : lerp(y, sea - 9, bk)]);
    return pr;
  }

  keysChunk(i, slot, s0, s1, base, meshes, feats) {
    const road = this.w.road, p = {}, sea = this.m.sea, seed = this.w.seed;
    const x = road.station(s0), area = road.districtAt(s0).id;
    const beach = area === 'ocean', fifth = area === 'fifth', downtown = area === 'downtown';
    this.landmarks.fill(slot,s0,CHUNK);
    const q = {}, ryAt = (s) => road.center(s, q).y; // its own scratch point: p holds the spot a prop is being placed at
    const land = (s) => this.bridgeAmt(s, feats) < 0.03;
    const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
    const kerb = [0.66, 0.6, 0.64], walk = [0.72, 0.58, 0.62], sand = [0.84, 0.7, 0.54], wet = [0.5, 0.42, 0.38], bed = [0.1, 0.3, 0.32], lot = [0.17, 0.15, 0.2], lawn = [0.14, 0.3, 0.17];
    for (const side of [-1, 1]) {
      this.strip(s0, s1, side, base, (s) => this.keysProfile(s, side, ryAt(s), feats), (s, dd, y, j) => {
        if (j === 0) return kerb;
        if (y < sea + 0.3) return mix3(wet, bed, Math.min(1, (sea + 0.3 - y) / 2.5));
        if (dd < 4) return walk;
        if (side > 0 && ['islands','belle'].includes(road.districtAt(s).id)) return lawn;
        if (side < 0 && dd <= 9) return lawn;
        if (dd < 9.5) return walk;
        const tint = 0.92 + hash(Math.round(s), Math.round(dd)) * 0.16;
        if (side < 0 && road.districtAt(s).id === 'ocean') return [sand[0] * tint, sand[1] * tint, sand[2] * tint];
        const c = vnoise(seed + 17, s * 0.02, dd * 0.03) > 0.55 ? lawn : lot;
        return [c[0] * tint, c[1] * tint, c[2] * tint];
      }, this.landMat, meshes);
    }
    // Skyviews on the Bayside waterfront, visible from the downtown approach.
    if (x === 2720) {
      road.toWorld(s0+125,-57,p);
      this.pierSlot = slot;
      this.pier.visible = true;
      this.pier.position.set(p.x,sea,p.z);
      this.pier.rotation.y = p.h-0.62;
    }
    const r = rng(i * 92821 + seed * 13);
    for (let s = s0+6; s < s1; s += beach ? 12 : downtown ? 22 : 16) {
      if (!land(s)) continue;
      for (const side of [-1,1]) {
        if (side>0 && feeder(road.station(s))) continue;
        const h = hash(seed+41,Math.round(s),side), k = (downtown ? 0.88 : 0.75) + h*0.38;
        road.toWorld(s,side*(road.wallAt(s)+(side<0 ? 4.75 : 2.35)),p);
        this.palms.add(slot,p.x,p.y-0.2,p.z,h*6.28,k,k*(0.89+h*0.33),k);
        if (beach && side < 0 && h>0.48) {
          road.toWorld(s+3,-(road.wallAt(s+3)+9),p);
          this.palms.add(slot,p.x,p.y-0.5,p.z,h*3,k,k*0.76,k);
        }
      }
    }
    for (let j=0;j<8;j++) {
      const s = s0 + 10 + j*20;
      if (!land(s)) continue;
      for (const side of [-1,1]) {
        if (side>0 && (feeder(road.station(s-3)) || feeder(road.station(s+3)))) continue;
        const d = side*(road.wallAt(s)+1.6);
        road.toWorld(s,d,p);
        if (side>0 || j%2===0) this.beds.add(slot,p.x,p.y-0.1,p.z,p.h,1,0.8+r()*0.38,1);
        else this.seats.add(slot,p.x,p.y-0.1,p.z,p.h);
      }
      if (!fifth) for (let n=-1; n<=1; n++) {
        const at = s+n*6.67;
        road.toWorld(at,-road.wallAt(at)-3.22,p);
        this.bollards.add(slot,p.x,p.y-0.06,p.z,p.h);
      }
    }
    // Retail blocks on both sides of Fifth Street. Downtown opens onto
    // Bayside on the left before closing into a canyon of glass towers.
    for (const side of [-1,1]) {
      const retail = fifth || side>0 && (x===2240 || x===2400 || x===5600);
      if (retail) for (let j=0;j<4;j++) {
        const s = s0+20+j*40, which = r()<0.6 ? 0 : 1;
        if (!land(s-20) || !land(s+20) || side>0 && (feeder(road.station(s-20)) || feeder(road.station(s+20)))) continue;
        const rot = road.toWorld(s,side*(road.wallAt(s)+20+r()*4),p).h+side*Math.PI/2;
        const sy = 0.76+r()*0.38;
        this.hotels[which].add(slot,p.x,p.y-0.4,p.z,rot,1,sy,1,0,PASTEL[Math.floor(r()*PASTEL.length)]);
        this.hotelNeon[which].add(slot,p.x,p.y-0.4,p.z,rot,1,sy,1,0,NEON[Math.floor(r()*NEON.length)]);
      }
      if (side<0 && !fifth && !(downtown && x>=2880)) continue;
      if (!downtown && !fifth && !beach && !(x>=2240 && x<2560) && area!=='belle') continue;
      for (let j=0;j<(downtown ? 6 : 3);j++) {
        const s = s0+(j%3+0.5)*53+5*r();
        if (!land(s) || side<0 && downtown && road.station(s)<2996) continue;
        const front = downtown && j<3;
        const nearRamp = side>0 && (feeder(road.station(s-22)) || feeder(road.station(s+22)));
        const dd = front ? (nearRamp ? 57 : 25)+6*r() : 74+64*r();
        const scale = 0.89+r()*0.42, height = downtown ? 0.65+1.13*r() : (beach ? 0.24 : 0.38)+r()*0.47;
        road.toWorld(s,side*(road.wallAt(s)+dd),p);
        const rot = p.h+0.35*(r()-0.5);
        this.towers.add(slot,p.x,p.y-0.7,p.z,rot,scale,height,scale,0,GLASS_TINT[Math.floor(r()*GLASS_TINT.length)]);
        this.crowns.add(slot,p.x,p.y-0.7,p.z,rot,scale,height,scale,0,NEON[Math.floor(r()*NEON.length)]);
      }
    }
    if (beach || fifth) {
      const s = s0+40+(i%3)*40, which = beach ? i%2 : 2+i%2;
      if (land(s) && !feeder(road.station(s))) {
        road.toWorld(s,road.wallAt(s)+6.4,p);
        const y = p.y-0.1, rot = p.h+Math.PI-0.26;
        this.signPosts.add(slot,p.x,y,p.z,rot);
        this.signFaces[which].add(slot,p.x+Math.sin(rot)*0.27,y,p.z+Math.cos(rot)*0.27,rot);
        this.signFaces[which].add(slot,p.x-Math.sin(rot)*0.27,y,p.z-Math.cos(rot)*0.27,rot+Math.PI);
      }
    }
    if (fifth || downtown || x === 2400) {
      const s = s0+114, which = i%4;
      if (land(s) && !feeder(road.station(s))) {
        road.toWorld(s,road.wallAt(s)+11,p);
        const g = p.y-0.3, rot = p.h-0.4, top = g+12+r()*4;
        this.adPoles.add(slot,p.x,g,p.z,rot,1,top-3.4-g,1);
        this.adFrames.add(slot,p.x,top,p.z,rot+Math.PI);
        this.adFaces[which].add(slot,p.x,top,p.z,rot+Math.PI);
      }
    }
    // the beach side: umbrellas, a lifeguard hut, flamingos wading, a boat out on the bay
    if (beach) for (let j = 0; j < 8; j++) {
      const s = s0 + r() * CHUNK, dd = 11 + r() * 16, col = BEACH[Math.floor(r() * BEACH.length)], k = 0.9 + r() * 0.3, a = r() * 6.28;
      if (!land(s)) continue;
      road.toWorld(s, -(road.wallAt(s) + dd), p);
      this.umbrellas.add(slot, p.x, profileY(this.keysProfile(s, -1, ryAt(s), feats), dd) - 0.05, p.z, a, k, k, k, (r() - 0.5) * 0.2, col);
    }
    if (beach) {
      const s = s0 + 20 + r() * (CHUNK - 40), n = 5 + Math.floor(r() * 5);
      for (let j = 0; j < n; j++) {
        const sj = s + (r() - 0.5) * 16, dd = 36.5 + r() * 6, k = 0.85 + r() * 0.35;
        if (!land(sj)) continue;
        road.toWorld(sj, -(road.wallAt(sj) + dd), p);
        this.flamingos.add(slot, p.x, sea - 0.22, p.z, r() * 6.28, k, k, k);
      }
    }
    for (let j = 0; j < 2; j++) {
      if (r() < 0.55) continue;
      const s = s0 + r() * CHUNK, bk = this.bridgeAmt(s, feats), side = bk > 0.9 && r() < 0.5 ? 1 : -1, dd = 80 + r() * 190;
      if (side > 0 && bk < 0.9) continue;
      road.toWorld(s, side * (road.wallAt(s) + dd), p);
      this.boats.add(slot, p.x, sea - 0.05, p.z, r() * 6.28, 1, 1, 1 + r() * 0.6);
    }
    // causeways: the bridge itself, with a line of neon along each rail
    for (const f of feats) if (f.kind === 'bridge') {
      this.bridge(f, Math.max(s0, f.a - 60), Math.min(s1, f.b + 60), slot, base, meshes);
      const a = Math.max(s0, f.a - 40), b = Math.min(s1, f.b + 40);
      if (b <= a) continue;
      [-1, 1].forEach((side, k) => {
        const tube = [];
        for (let s = a; s < b; s += 4) {
          const e = Math.min(b, s + 4), d = side * (road.wallAt(s) + 0.62);
          const P = (ss, y) => { road.toWorld(ss, d, p); return [p.x - base.x, p.y + y, p.z - base.z]; };
          const A = P(s, 0.98), B = P(e, 0.98), C = P(e, 1.12), D = P(s, 1.12);
          tube.push(A, B, C, A, C, D);
        }
        meshes.push(triMesh(tube, this.matNeon[k]));
      });
    }
  }

}

/** Height of a profile at dOffset dd (linear between columns). */
function profileY(pr, dd) {
  for (let j = 1; j < pr.length; j++) if (dd <= pr[j][0]) { const u = (dd - pr[j - 1][0]) / (pr[j][0] - pr[j - 1][0]); return lerp(pr[j - 1][1], pr[j][1], u); }
  return pr[pr.length - 1][1];
}

// ---------------------------------------------------------------- prop geometry

function paverTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d'), r = rng(51);
  ctx.fillStyle = '#949494'; ctx.fillRect(0,0,256,256);
  for (let i=0;i<8;i++) for (let j=0;j<8;j++) {
    const c = 212+Math.floor(r()*24);
    ctx.fillStyle = 'rgb('+[c,c,c]+')';
    ctx.fillRect(i*32+0.8,j*32+0.8,30.4,30.4);
  }
  const fade = ctx.createLinearGradient(0,0,256,0);
  fade.addColorStop(0,'#0009'); fade.addColorStop(0.17,'#0000');
  fade.addColorStop(0.57,'#ddd0'); fade.addColorStop(0.98,'#ddd');
  ctx.fillStyle = fade; ctx.fillRect(0,0,256,256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function planterGeometry() {
  const parts=[new THREE.BoxGeometry(1.1,0.44,4.5).translate(0,0.22,0),
    new THREE.BoxGeometry(1.19,0.1,4.59).translate(0,0.46,0)];
  const colors=[0xb38d87,0xffefd0], r=rng(71);
  for (let i=0;i<7;i++) {
    const z=i*0.61-1.84;
    parts.push(new THREE.DodecahedronGeometry(0.57).scale(1,0.62+r()*0.46,1).translate(0,0.62,z));
    colors.push(i%2 ? 0x217058 : 0x345742);
    if (i%2) {
      parts.push(new THREE.IcosahedronGeometry(0.22).translate(0.23,1,z));
      colors.push(0xff609b);
    }
  }
  return mergeGeos(parts,colors);
}

function benchGeometry() {
  const parts=[], colors=[];
  for (const z of [-1.14,1.14]) {
    parts.push(new THREE.BoxGeometry(0.58,0.51,0.12).translate(0,0.26,z),
      new THREE.BoxGeometry(0.07,0.66,0.12).translate(-0.29,0.75,z));
    colors.push(0x272943,0x272943);
  }
  for (let j=0;j<4;j++) {
    parts.push(new THREE.BoxGeometry(0.15,0.085,2.9).translate(j*0.17-0.27,0.54,0),
      new THREE.BoxGeometry(0.09,0.094,2.9).translate(-0.24,j*0.118+0.69,0));
    colors.push(0xb87c55,0xc48a64);
  }
  return mergeGeos(parts,colors);
}

function palmGeometry() {
  const pos = [], col = [];
  const tri = (a, b, c, k) => { pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) col.push(...k); };
  // trunk: rings bending out to one side
  const H = 9, segs = 7, sides = 6, bend = (y) => 1.1 * (y / H) ** 2;
  const ring = (y, r) => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * Math.PI * 2; return [Math.cos(a) * r + bend(y), y, Math.sin(a) * r]; });
  for (let k = 0; k < segs; k++) {
    const y0 = (k / segs) * H, y1 = ((k + 1) / segs) * H, r0 = 0.27 - (k / segs) * 0.1, r1 = 0.27 - ((k + 1) / segs) * 0.1;
    const A = ring(y0, r0), B = ring(y1, r1), c = k % 2 ? [0.42, 0.33, 0.24] : [0.36, 0.28, 0.2];
    for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; tri(A[i], A[j], B[j], c); tri(A[i], B[j], B[i], c); }
  }
  // Alternating raised and drooping crowns with a split fringe down each blade.
  const top = [bend(H), H, 0];
  for (let f = 0; f < 12; f++) {
    const a = f * 2.4, dx = Math.cos(a), dz = Math.sin(a);
    const L = 3.9 + (f%3)*0.46, rise = 1.4 + (f%4)*1.18;
    const point = (u,w) => [top[0]+dx*L*u-dz*w, H+rise*u-3.35*u*u-0.35*Math.abs(w), dz*L*u+dx*w];
    for (let i=0; i<7; i++) {
      const u=i/7, v=(i+1)/7, width=0.61*Math.sin(Math.PI*(u+0.065));
      const A=point(u,0), D=point(v,0);
      for (const side of [-1,1]) {
        const c = [0.029+i*0.006,0.145+0.035*(f%4)+i*0.008,0.114];
        const B=point(u+0.111,side*width), C=point(v+0.091,side*width*0.71);
        tri(A,B,C,c); tri(A,C,D,c);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- textures

function windowTexture() {
  const S = 512;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const x = c.getContext('2d');
  x.scale(2,2); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256);
  const r = rng(99);
  const cols = ['#ffd58a', '#fff1c9', '#9fe7ff', '#ffb36b', '#e9f0ff', '#ffe2a8'];
  // 12 bays x 16 floors per tile; some floors are dark, some lit floors share one colour (offices)
  for (let gy = 0; gy < 16; gy++) {
    const floorLit = 0.3 + r() * 0.7, office = r() < 0.3 ? cols[Math.floor(r() * cols.length)] : null;
    for (let gx = 0; gx < 12; gx++) {
      if (r() > floorLit * 0.95) continue;
      x.globalAlpha = 0.3 + r() * 0.7;
      x.fillStyle = office || cols[Math.floor(r() * cols.length)];
      const left=gx*21.33+3, top=gy*16+3;
      x.fillRect(left,top,15,10);
      x.fillStyle='#141329'; x.fillRect(left+7,top,1,10);
      x.fillRect(left,top+2,15,0.7);
      if (r() < 0.25) { x.globalAlpha *= 0.5; x.fillStyle = '#000'; x.fillRect(gx * 21.33 + 4, gy * 16 + 4, 13, 4); } // half-drawn blinds
    }
  }
  x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Box whose side UVs repeat with the wall size, so windows keep their size on any building. */
function boxWithTiledUV(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(0, h / 2, 0);
  const uv = g.getAttribute('uv');
  const dims = [[d, h], [d, h], [0, 0], [0, 0], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) {
    const i = f * 4 + v;
    const [a, b] = dims[f];
    uv.setXY(i, a ? uv.getX(i) * a / 42 : 0.01, b ? uv.getY(i) * b / 56 : 0.01);
  }
  return g;
}

/** A glowing billboard for a made-up brand. */
function adTexture(title, color, tag) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 222;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 222); g.addColorStop(0, '#10131c'); g.addColorStop(1, '#05060a');
  x.fillStyle = g; x.fillRect(0, 0, 512, 222);
  x.strokeStyle = color; x.lineWidth = 6; x.shadowColor = color; x.shadowBlur = 18;
  x.strokeRect(14, 14, 484, 194);
  x.fillStyle = color; x.font = 'bold 64px system-ui, sans-serif'; x.textAlign = 'center';
  x.fillText(title, 256, 112);
  x.shadowBlur = 0; x.fillStyle = '#e8ecf4'; x.font = '600 26px system-ui, sans-serif';
  x.fillText(tag, 256, 166);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---------------------------------------------------------------- keys: colours, buildings, beach props, signs

const PASTEL = [0xff8fb0, 0x6fe0d0, 0xffd77a, 0x8fbaff, 0xfff3e6, 0xffab78, 0xc09bff]; // hotel walls, lifeguard huts
const NEON = [0xff2f9e, 0x2fe6ff, 0xb56bff, 0xffd23a, 0x5dff9a]; // the lines of light on them
const GLASS_TINT = [0x6f86b8, 0x7fa3b8, 0x8a7fb0, 0x5d7396, 0x9aa6c4]; // the towers behind
const BEACH = [0xff5a8a, 0x3de0ff, 0xffd23a, 0xffffff, 0xff8a3a, 0x6dff8a]; // umbrellas

/** A box whose faces all sample one dark corner of the window texture: plain wall, no windows. */
function plainBox(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.008, 0.008);
  return g;
}

/** Merge geometries that all carry position, normal and uv. */
function mergeUV(list) {
  const pos = [], nor = [], uv = [];
  for (let g of list) {
    if (g.index) g = g.toNonIndexed();
    pos.push(...g.getAttribute('position').array); nor.push(...g.getAttribute('normal').array); uv.push(...g.getAttribute('uv').array);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return out;
}

/**
 * A beach-front hotel in the streamline style: a block with ledges over each pair of floors, a set-back penthouse,
 * a fin up the middle of the front and a canopy over the door. The front faces +z.
 */
function hotelGeometry(w, h, d) {
  const parts = [boxWithTiledUV(w, h, d), boxWithTiledUV(w * 0.56, h * 0.17, d * 0.7).translate(0, h, -d * 0.08)];
  for (let y = 7; y < h + 0.5; y += 7) parts.push(plainBox(w + 1.2, 0.4, 1.5).translate(0, Math.min(y, h), d / 2 + 0.3)); // eyebrow ledges
  parts.push(plainBox(w * 0.13, h * 1.34, 1.6).translate(0, h * 0.67, d / 2 + 0.75)); // the fin
  parts.push(plainBox(w * 0.34, 0.45, 4.2).translate(0, 4.1, d / 2 + 2.1)); // the canopy
  for (const side of [-1,1]) {
    for (const off of [0.094,0.38]) parts.push(plainBox(0.55,4,0.55).translate(side*w*off,2,d/2+2.2));
    for (let i=1;i<=3;i++) parts.push(plainBox(0.38,h*0.92,0.48).translate(side*(w/2-i*0.84),h*0.46,d/2+0.16));
  }
  for (let y=3.5; y<h; y+=3.5) {
    parts.push(plainBox(w+0.4,0.22,2.4).translate(0,y,d/2+0.81));
    parts.push(plainBox(w,0.085,0.1).translate(0,y+0.98,d/2+1.94));
  }
  return mergeUV(parts);
}

/** The neon that goes with hotelGeometry: along the roof and the canopy, up both edges of the fin, round the penthouse. */
function hotelNeonGeometry(w, h, d) {
  const t = 0.24, zf = d / 2 + 1.12, fw = w * 0.13;
  const parts = [
    new THREE.BoxGeometry(w + 1.3, t, t).translate(0, h + 0.32, zf),
    new THREE.BoxGeometry(w * 0.34 + 0.2, t, t).translate(0, 4.45, d / 2 + 4.25),
    new THREE.BoxGeometry(w * 0.58, t, t).translate(0, h * 1.17 + 0.2, d * 0.27),
    new THREE.BoxGeometry(fw + 0.5, t, t).translate(0, h * 1.34 + 0.15, d / 2 + 1.6),
  ];
  for (const sx of [-1, 1]) parts.push(new THREE.BoxGeometry(t, h * 1.34 - 4.6, t).translate(sx * (fw / 2 + 0.12), 4.6 + (h * 1.34 - 4.6) / 2, d / 2 + 1.6));
  for (const side of [-1,1]) {
    parts.push(new THREE.BoxGeometry(t,h*0.94,t).translate(side*(w/2-1.6),h*0.47,d/2+0.58));
    for (let i=0; i<3; ++i) parts.push(new THREE.BoxGeometry(w*0.355,t*0.7,t).translate(side*w*0.31,3.2+i*0.35,d/2+2.33));
  }
  if (h > 14) parts.push(new THREE.BoxGeometry(w + 1.3, t * 0.8, t).translate(0, 7.3, zf));
  return mergeGeos(parts);
}

/** A flamingo standing on one leg and a bit, about 1.5 m tall. */
function flamingoGeometry() {
  const pink = 0xff6f9f, pale = 0xff9dbd, dark = 0x1c1418;
  const neck = [[0, 1.12, 0.3], [0, 1.38, 0.5], [0, 1.6, 0.42], [0, 1.74, 0.5]], parts = [], cols = [];
  parts.push(new THREE.SphereGeometry(0.3, 7, 5).scale(0.8, 0.72, 1.5).translate(0, 1.05, 0)); cols.push(pink);
  parts.push(new THREE.ConeGeometry(0.16, 0.5, 5).rotateX(-Math.PI / 2 - 0.3).translate(0, 1.0, -0.55)); cols.push(pale); // tail
  for (let k = 1; k < neck.length; k++) {
    const a = new THREE.Vector3(...neck[k - 1]), b = new THREE.Vector3(...neck[k]), mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(0.05, 0.065, len + 0.05, 5);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())).translate(mid.x, mid.y, mid.z);
    parts.push(g); cols.push(pink);
  }
  parts.push(new THREE.SphereGeometry(0.085, 6, 4).translate(0, 1.76, 0.54)); cols.push(pink);
  parts.push(new THREE.ConeGeometry(0.05, 0.2, 4).rotateX(Math.PI / 2 + 0.7).translate(0, 1.7, 0.68)); cols.push(dark); // beak
  parts.push(new THREE.CylinderGeometry(0.022, 0.022, 0.95, 4).translate(0.07, 0.47, 0)); cols.push(pale);
  parts.push(new THREE.CylinderGeometry(0.022, 0.022, 0.5, 4).rotateX(0.5).translate(-0.07, 0.72, -0.1)); cols.push(pale);
  return mergeGeos(parts, cols);
}

/** A beach umbrella: white panels that take the instance colour on every other one, on a pole. */
function umbrellaGeometry() {
  const pos = [], col = [], N = 8, R = 1.7, y0 = 2.0, y1 = 2.65;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, b = ((i + 1) / N) * Math.PI * 2, c = i % 2 ? [1, 1, 1] : [0.38, 0.38, 0.38];
    pos.push(0, y1, 0, Math.cos(b) * R, y0, Math.sin(b) * R, Math.cos(a) * R, y0, Math.sin(a) * R);
    for (let k = 0; k < 3; k++) col.push(...c);
  }
  const top = new THREE.BufferGeometry();
  top.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  top.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  top.computeVertexNormals();
  const pole = mergeGeos([new THREE.CylinderGeometry(0.035, 0.035, 2.7, 5).translate(0, 1.32, 0), new THREE.BoxGeometry(0.62, 0.1, 1.9).translate(0.95, 0.28, 0.2)], [0x8c8c96, 0xa9a9b4]); // a lounger beside it
  const g = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) g.setAttribute(name, new THREE.Float32BufferAttribute([...top.getAttribute(name).array, ...pole.getAttribute(name).array], 3));
  return g;
}

/** A white motor yacht, bow towards +z. */
function boatGeometry() {
  const parts = [new THREE.BoxGeometry(3.4, 1.5, 8.5).translate(0, 0.45, -0.6), new THREE.ConeGeometry(2.4, 4.4, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2).scale(1, 0.44, 1).translate(0, 0.45, 5.8),
    new THREE.BoxGeometry(2.7, 1.2, 4.4).translate(0, 1.8, -0.7), new THREE.BoxGeometry(2.75, 0.5, 3.6).translate(0, 1.95, -0.5), new THREE.BoxGeometry(2.1, 0.9, 2.3).translate(0, 2.85, -1.1), new THREE.BoxGeometry(3.5, 0.14, 8.6).translate(0, 0.15, -0.6)];
  return mergeGeos(parts, [0xf4f1f6, 0xf4f1f6, 0xe9e4ee, 0x10202e, 0xf4f1f6, 0x1f5f8a]);
}

/** A tall roadside sign: a word in neon letters down the middle, a neon frame and an arrow. */
function pylonTexture(word, color, color2) {
  const W = 160, H = 480;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#140b1f'); g.addColorStop(1, '#07050c');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.lineWidth = 6; x.strokeStyle = color2; x.shadowColor = color2; x.shadowBlur = 16;
  x.strokeRect(11, 11, W - 22, H - 22);
  x.fillStyle = color; x.shadowColor = color; x.shadowBlur = 20; x.textAlign = 'center'; x.textBaseline = 'middle';
  const step = Math.min(64, (H - 130) / word.length);
  x.font = `bold ${Math.round(step * 0.95)}px system-ui, sans-serif`;
  [...word].forEach((ch, i) => { x.fillText(ch, W / 2, 50 + step * (i + 0.5)); x.fillText(ch, W / 2, 50 + step * (i + 0.5)); });
  // the arrow pointing in off the road
  x.strokeStyle = color2; x.shadowColor = color2; x.lineWidth = 7; x.lineCap = 'round'; x.lineJoin = 'round';
  const ay = H - 52;
  x.beginPath(); x.moveTo(34, ay); x.lineTo(W - 38, ay); x.moveTo(W - 62, ay - 20); x.lineTo(W - 36, ay); x.lineTo(W - 62, ay + 20); x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** The far shore at dusk: hazy towers in two layers with lit windows and a few neon roof lines. */
function neonSkylineTexture() {
  const W = 2048, H = 256;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const r = rng(7117);
  const neon = ['#ff3aa8', '#3de0ff', '#b56bff', '#ffd23a'];
  for (const [layer, shade, k] of [[0, 'rgba(112,62,124,0.8)', 0.75], [1, 'rgba(44,22,66,0.97)', 1]]) {
    for (let px = 0; px < W;) {
      const w = 12 + r() * 40, gap = r() < 0.22 ? 30 + r() * 90 : 0; // gaps: open water between the islands
      const h = (16 + r() ** 2.2 * 120) * k;
      x.fillStyle = shade; x.fillRect(px, H - 62 - h, w, h + 62);
      if (layer) {
        for (let wy = H - 62 - h + 4; wy < H - 64; wy += 5) for (let wx = px + 2; wx < px + w - 2; wx += 4) {
          if (r() < 0.74) continue;
          x.fillStyle = r() < 0.6 ? `rgba(255,${190 + r() * 50},${140 + r() * 60},${0.45 + r() * 0.5})` : r() < 0.5 ? `rgba(150,230,255,${0.4 + r() * 0.4})` : `rgba(255,120,200,${0.4 + r() * 0.4})`;
          x.fillRect(wx, wy, 2, 2);
        }
        if (h > 46 && r() < 0.55) { x.fillStyle = neon[Math.floor(r() * neon.length)]; x.fillRect(px, H - 62 - h - 2, w, 2); }
      }
      px += w * (0.7 + r() * 0.5) + gap;
    }
  }
  // the low shore the towers stand on
  x.fillStyle = 'rgba(40,20,60,0.97)'; x.fillRect(0, H - 64, W, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
