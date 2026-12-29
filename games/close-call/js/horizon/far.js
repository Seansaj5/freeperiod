// The city as far as the eye reaches. Real models stand only near the car; everything beyond is a picture of itself: a box with
// one small picture on each side for a building, a single upright card for a tree, a ribbon for a road or a bridge, a point for
// a lamp or a pair of headlights. When the real thing appears its picture fades out, so nothing pops in or goes missing.
import * as THREE from 'three';
import { coastAt, groundAt, marshAt } from '../land.js';
import { SHINE } from '../ground.js';
import { light } from '../shade.js';
import { hash } from '../util.js';
import { FILE_NAME, MODELS, TREES, partAt } from './plan.js';

const SQUARE = 800, FACES = [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4]];
export const REACH = 6400; // metres you can see on a clear day

/** Shared by everything here: is the real one standing? live: one texel for each chunk of road; uNear: what near.js covers. */
const WHO = `
  uniform sampler2D uLive; uniform vec4 uNear; // x, z of the car, how far the real city reaches, 1 = it is there
  float shown(float who, vec2 at, float reach) { // 1 = draw the picture
    float d = distance(at, uNear.xy);
    if (who < 0.0) return uNear.w > 0.5 ? smoothstep(uNear.z - 24.0, uNear.z, d) : 1.0;
    float live = texelFetch(uLive, ivec2(int(who + 0.5), 0), 0).r;
    return max(1.0 - live, smoothstep(reach - 60.0, reach, d));
  }`;
const DITHER = 'float dither(vec2 p) { return fract(52.9829189 * fract(dot(floor(p), vec2(0.06711056, 0.00583715)))); }';

export class Far {
  constructor(world, survey, pics) {
    this.w = world; this.s = survey; this.p = pics; this.group = new THREE.Group(); this.group.matrixAutoUpdate = false; this.lean = !world.hi;
    // a number for every chunk of road on the map
    this.first = []; let n = 0; for (const r of world.city.roads) { this.first.push(n); n += Math.ceil(r.len / 160); }
    this.now = new Float32Array(n); this.live = new THREE.DataTexture(new Uint8Array(n), n, 1, THREE.RedFormat); this.live.needsUpdate = true;
    this.u = { uLive: { value: this.live }, uNear: { value: new THREE.Vector4(0, 0, 400, 0) }, uDay: { value: pics.day.texture }, uNight: { value: pics.night.texture }, uSheet: { value: new THREE.Vector2(1 / pics.w, 1 / pics.h) }, uKinds: { value: this.kinds() } };
  }
  /** Sizes and places in the sheet of every model, eight texels a row. */
  kinds() {
    const M = this.p.models, a = new Float32Array(M.length * 8 * 4); this.id = new Map(M.map((m, i) => [m[0], i])); this.size = M.map(([, lo, hi]) => [Math.max(hi[0] - lo[0], hi[2] - lo[2]), hi[1]]);
    M.forEach(([, lo, hi, top, rects], i) => { a.set([...lo, top, ...hi, 0], i * 32); rects.forEach((r, k) => a.set(r, i * 32 + 8 + k * 4)); });
    const t = new THREE.DataTexture(a, 8, M.length, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return (this.table = t);
  }

  /** Put everything together. A generator, like plan(): stops for breath. */
  * build(city) {
    this.green = []; const box = [], card = [], S = this.s, near = this.w.scenery?.near ?? 1;
    const name = S.kinds.map((k) => this.id.get(k)), plant = S.kinds.map((k) => k.startsWith('plants/')), reach = S.kinds.map((k) => (k.startsWith('plants/') ? 700 * near : /flood_mast|tower|cargo|terminal|hangar|condo/.test(k) ? 1000 : 860));
    let run = 0;
    for (let i = 0; i < S.count; i++) {
      while (run + 1 < S.runs.length && S.runs[run + 1][1] <= i) run++;
      const k = S.kind[i], key = S.runs[run][0], who = this.first[Math.floor(key / 1000)] + (key % 1000); if (name[k] === undefined) continue;
      if (plant[k]) { if (this.lean && i % 2) continue; card.push([S.x(i), S.y(i), S.z(i), S.turn(i), S.wide(i) * (this.lean ? 1.15 : 1), S.high(i), name[k], who, reach[k], 1, 1, 1]); }
      else box.push([S.x(i), S.y(i), S.z(i), S.turn(i), S.wide(i), S.high(i), name[k], who, reach[k], S.tint(i, 0), S.tint(i, 1), S.tint(i, 2)]);
      if (i % 4000 === 3999) yield;
    }
    const C = new THREE.Color(), T = city.things, own = city.names.map((k) => this.id.get(MODELS[k][0] + '/' + (FILE_NAME[k] || k)));
    for (let i = 0; i < T.length; i += 8) { const k = own[T[i]]; if (k === undefined || this.size[k][1] < 1.5) continue; C.setHex(T[i + 7]); box.push([T[i + 1], T[i + 2], T[i + 3], T[i + 4], T[i + 5], T[i + 6], k, -1, 0, Math.sqrt(C.r), Math.sqrt(C.g), Math.sqrt(C.b)]); if (i % 16000 === 0) yield; }
    const G = city.trees, kind = TREES.map((k) => this.id.get('plants/' + k));
    for (let i = 0; i < G.length; i += 6) { if (this.lean && (i / 6) % 2) continue; card.push([G[i + 1], G[i + 2], G[i + 3], G[i + 4], G[i + 5] * (this.lean ? 1.15 : 1), G[i + 5], kind[G[i]], -1, 0, 1, 1, 1]); }
    yield;
    const boxes = this.material(false), cards = this.material(true); this.mats = [boxes, cards];
    yield* this.lay(box, this.boxShape(), boxes); yield* this.lay(card, this.cardShape(), cards);
    this.group.add(this.roads(), this.land(city)); yield;
    this.group.add(this.lights(city)); this.ready = true;
  }
  boxShape() { // a box without a floor: which corner, and which side it belongs to
    const c = [], f = [], i = [];
    for (const [k] of FACES) { const n = c.length / 2; c.push(0, 0, 1, 0, 1, 1, 0, 1); f.push(k, k, k, k); i.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    return { corner: new THREE.Float32BufferAttribute(c, 2), side: new THREE.Float32BufferAttribute(f, 1), index: i };
  }
  cardShape() { return { corner: new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2), side: new THREE.Float32BufferAttribute([0, 0, 0, 0], 1), index: [0, 1, 2, 0, 2, 3] }; }
  /** Copies by square, one draw call for each square in sight. */
  * lay(list, shape, mat) {
    const by = new Map(); for (const e of list) { const k = Math.floor(e[0] / SQUARE) * 512 + Math.floor(e[2] / SQUARE); if (!by.has(k)) by.set(k, []); by.get(k).push(e); }
    let spent = performance.now(); const index = new THREE.Uint16BufferAttribute(shape.index, 1), dummy = new THREE.Float32BufferAttribute(new Float32Array(shape.side.count * 3), 3);
    for (const L of by.values()) {
      const n = L.length, a = new Float32Array(n * 4), b = new Float32Array(n * 4), c = new Float32Array(n * 4), s = new THREE.Box3(), V = new THREE.Vector3();
      L.forEach((e, i) => { a.set([e[0], e[1], e[2], e[3]], i * 4); b.set([e[4], e[5], e[6], e[7]], i * 4); c.set([e[9], e[10], e[11], e[8]], i * 4); s.expandByPoint(V.set(e[0], e[1], e[2])); V.y += this.size[e[6]][1] * e[5]; s.expandByPoint(V); });
      const g = new THREE.InstancedBufferGeometry(); g.setIndex(index); g.setAttribute('position', dummy); g.setAttribute('corner', shape.corner); g.setAttribute('side', shape.side);
      g.setAttribute('iAt', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('iSize', new THREE.InstancedBufferAttribute(b, 4)); g.setAttribute('iTint', new THREE.InstancedBufferAttribute(c, 4)); g.instanceCount = n;
      g.boundingSphere = s.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 50;
      const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.userData.noShadow = m.userData.noRays = true; this.group.add(m); if (mat === this.mats[1]) this.green.push(m);
      if (performance.now() - spent > 5) { yield; spent = performance.now(); }
    }
  }
  /** The picture material. Lit by the same sun, sky and haze as the rest of the city. */
  material(card) {
    const m = new THREE.MeshLambertMaterial({ side: card ? THREE.DoubleSide : THREE.FrontSide }), { hi } = this.w; m.alphaToCoverage = this.w.graphics.bloom || !hi ? true : true;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u, { uHour: light.uHour });
      s.vertexShader = `attribute vec2 corner; attribute float side; attribute vec4 iAt, iSize, iTint; uniform highp sampler2D uKinds; uniform vec2 uSheet; varying vec3 vPic; varying vec3 vTint; varying float vSeed; ${WHO}\n` + s.vertexShader
        .replace('#include <beginnormal_vertex>', `
          int kind = int(iSize.z + 0.5); vec4 lo = texelFetch(uKinds, ivec2(0, kind), 0), hi = texelFetch(uKinds, ivec2(1, kind), 0); int f = int(side + 0.5); float shy = shown(iSize.w, iAt.xz, iTint.w);
          vec3 K = vec3(iSize.x, iSize.y, iSize.x), P, objectNormal; vec2 q = corner; vSeed = fract(dot(floor(iAt.xz), vec2(0.1371, 0.3173)));
          ${card ? `
          f = vSeed > 0.5 ? 1 : 0; float wide = f == 0 ? hi.x - lo.x : hi.z - lo.z; vec2 to = normalize(cameraPosition.xz - iAt.xz + 1e-4); vec3 along = vec3(to.y, 0.0, -to.x);
          P = iAt.xyz + along * (corner.x - 0.5) * wide * K.x + vec3(0.0, mix(lo.y, hi.y, corner.y) * K.y, 0.0); if (fract(vSeed * 7.0) > 0.5) q.x = 1.0 - q.x;
          objectNormal = normalize(vec3(to.x, 0.0, to.y) * 0.7 + along * (corner.x - 0.5) * 1.6 + vec3(0.0, 0.35 + corner.y * 0.9, 0.0));` : `
          vec3 u = f == 0 ? vec3(q.x, q.y, 1.0) : f == 1 ? vec3(1.0, q.y, 1.0 - q.x) : f == 2 ? vec3(1.0 - q.x, q.y, 0.0) : f == 3 ? vec3(0.0, q.y, q.x) : vec3(q.x, 1.0, 1.0 - q.y);
          vec3 L = mix(lo.xyz, hi.xyz, u); if (f == 4) L.y = lo.w; L *= K;
          vec3 N = f == 0 ? vec3(0.0, 0.0, 1.0) : f == 1 ? vec3(1.0, 0.0, 0.0) : f == 2 ? vec3(0.0, 0.0, -1.0) : f == 3 ? vec3(-1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
          float cs = cos(iAt.w), sn = sin(iAt.w); P = iAt.xyz + vec3(L.x * cs + L.z * sn, L.y, L.z * cs - L.x * sn); objectNormal = vec3(N.x * cs + N.z * sn, N.y, N.z * cs - N.x * sn);`}
          vec4 rect = texelFetch(uKinds, ivec2(2 + f, kind), 0); vPic = vec3((rect.xy + q * rect.zw) * uSheet, shy); vTint = iTint.rgb * iTint.rgb;`)
        .replace('#include <begin_vertex>', 'vec3 transformed = P;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n if (shy < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);');
      s.fragmentShader = `uniform sampler2D uDay, uNight; uniform vec4 uHour; varying vec3 vPic; varying vec3 vTint; varying float vSeed; ${DITHER}\n` + s.fragmentShader
        .replace('#include <map_fragment>', `
          vec4 pic = texture2D(uDay, vPic.xy), lit = texture2D(uNight, vPic.xy); if (vPic.z < 0.99 && dither(gl_FragCoord.xy) > vPic.z) discard;
          float edge = clamp((pic.a - 0.42) / max(fwidth(pic.a), 0.08) + 0.5, 0.0, 1.0); if (edge < 0.05) discard; diffuseColor.a = edge;
          float paint = lit.a < 0.49 ? lit.a / 0.48 : 0.0, glass = smoothstep(0.55, 0.9, lit.a);
          diffuseColor.rgb = pow(pic.rgb, vec3(2.2)) * mix(vec3(1.0), vTint, clamp(paint, 0.0, 1.0));`)
        .replace('#include <emissivemap_fragment>', card ? '' : `
          vec3 glow = lit.rgb * lit.rgb * 4.0; float some = 0.72 + 0.56 * fract(vSeed * 13.0);
          totalEmissiveRadiance += glow * uHour.z * some * ${hi ? '1.9' : '1.1'} + diffuseColor.rgb * vec3(1.0, 0.72, 0.62) * 0.075 * uHour.z;`)
        .replace('#include <opaque_fragment>', card ? '#include <opaque_fragment>' : `
          { vec3 v = normalize(vAir), n = inverseTransformDirection(normal, viewMatrix), r = reflect(v, n); outgoingLight += skyAt(normalize(vec3(r.x, abs(r.y) + 0.02, r.z)), 3.0) * glass * (0.20 + 0.60 * pow(max(1.0 - abs(dot(v, n)), 0.0), 4.0)); }
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'close-call-far' + card + hi; return m;
  }

  /** Every road as a ribbon, with sides and legs where it is a bridge. */
  roads() {
    const p = [], nrm = [], col = [], who = [], idx = [], STEP = 20, L = {}, R = {};
    const quad = (a, b, c, d, n, k, id) => { const o = p.length / 3; for (const q of [a, b, c, d]) { p.push(...q); nrm.push(...n); col.push(...k); who.push(id); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    this.w.city.roads.forEach((r, ri) => {
      for (let s = 0; s + 1 < r.len; s += STEP) {
        const e = Math.min(r.len - 0.01, s + STEP), id = this.first[ri] + Math.floor(s / 160), at = (q, side, y) => { const t = r.toWorld(q, side * (r.wallAt(q, side) + 0.5), side < 0 ? L : R); return [t.x, t.y + y, t.z]; };
        const l0 = at(s, -1, -0.05), r0 = at(s, 1, -0.05), l1 = at(e, -1, -0.05), r1 = at(e, 1, -0.05), dx = r1[0] - l1[0], dz = r1[2] - l1[2], w = Math.hypot(dx, dz) || 1, high = r.isDeck(s) || r.isDeck(e);
        quad(l0, r0, r1, l1, [0, 1, 0], [0.180, 0.172, 0.160], id);
        if (!high) continue;
        const down = (a, y) => [a[0], a[1] + y, a[2]], n = [dx / w, 0, dz / w], C = [0.52, 0.50, 0.46];
        quad(down(l0, -1.7), down(l1, -1.7), down(l1, 0.9), down(l0, 0.9), [-n[0], 0, -n[2]], C, id); quad(down(r1, -1.7), down(r0, -1.7), down(r0, 0.9), down(r1, 0.9), n, C, id);
        if ((s / STEP) % 2 === 0 && l0[1] > 3.6) { // legs down to the ground or the water
          const mx = (l0[0] + r0[0]) / 2, mz = (l0[2] + r0[2]) / 2, y = l0[1] - 1.6, f = groundAt(mx, mz) - 0.5, hw = w * 0.3, ax = dx / w, az = dz / w;
          for (const g of [-1, 1]) for (const [tx, tz, nx, nz] of [[ax, az, -az, ax], [-ax, -az, az, -ax], [az, -ax, ax, az], [-az, ax, -ax, -az]]) {
            const cx = mx + ax * hw * g + nx * 0.8, cz = mz + az * hw * g + nz * 0.8; quad([cx - tx * 0.8, f, cz - tz * 0.8], [cx + tx * 0.8, f, cz + tz * 0.8], [cx + tx * 0.8, y, cz + tz * 0.8], [cx - tx * 0.8, y, cz - tz * 0.8], [nx, 0, nz], C, id);
          }
        }
      }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('who', new THREE.Float32BufferAttribute(who, 1)); g.setIndex(idx);
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u, { uHour: light.uHour });
      s.vertexShader = `attribute float who; varying float vShy; ${WHO}\n` + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vShy = shown(who, position.xz, 1e5);').replace('#include <project_vertex>', '#include <project_vertex>\n if (vShy < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);');
      s.fragmentShader = `varying float vShy; uniform vec4 uHour; uniform float uWet; ${DITHER}\n` + s.fragmentShader.replace('#include <map_fragment>', 'if (vShy < 0.99 && dither(gl_FragCoord.xy) > vShy) discard; diffuseColor.rgb *= 1.0 - 0.44 * uWet;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(0.95, 0.45, 0.78) * 0.028 * uHour.z;'); // the pink of its lamps on the road
    };
    m.customProgramCacheKey = () => 'close-call-far-road'; const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.userData.noShadow = mesh.userData.noRays = true; this.mats.push(m); return mesh;
  }

  /** The ground beyond the terrain tiles: one coarse sheet, coloured from a map of streets, lawns and lakes. */
  land(city) {
    const D = 10, X0 = -4500, Z0 = -7400, W = 1112, H = 1400, a = new Uint8Array(W * H * 4), put = (x, z, r, g, b) => { const i = Math.floor((x - X0) / D), j = Math.floor((z - Z0) / D); if (i < 0 || j < 0 || i >= W || j >= H) return; const o = (j * W + i) * 4; a[o] = r; a[o + 1] = g; a[o + 2] = b; };
    const TONE = [[80, 108, 52], [102, 112, 74], [126, 124, 116]], SAND = [214, 196, 160]; // lawns, small yards, concrete; as on a screen
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = X0 + (i + 0.5) * D, z = Z0 + (j + 0.5) * D, c = coastAt(x, z), o = (j * W + i) * 4, sandy = -x > 1040 || z < -2000; a[o + 3] = Math.max(0, Math.min(255, 128 + c * 4));
      if (c < -20) { const k = sandy ? SAND : TONE[1]; a[o] = k[0]; a[o + 1] = k[1]; a[o + 2] = k[2]; continue; } // never seen itself, but blended into the shore from far away
      const wild = marshAt(x, z) > 0.04, part = wild ? 'wild' : partAt(x, z), k = part === 'field' || part === 'farms' ? [94, 112, 60] : wild ? [104, 104, 62] : part === 'sea' && (sandy || c < 9) ? SAND : part === 'isle' ? (c < 24 ? SAND : TONE[0]) : (part === 'sands' || part === 'beach') && c < 60 ? SAND : TONE[city.lawn(x, z)], n = 0.88 + 0.24 * hash(i, j);
      if (wild && groundAt(x, z) < 0) a[o + 3] = 0; // the pools of the Everglades
      a[o] = k[0] * n; a[o + 1] = k[1] * n; a[o + 2] = k[2] * n;
    }
    const G = city.ground; for (let i = 0; i < G.length; i += 6) for (let u = -G[i + 2]; u <= G[i + 2]; u += 8) for (let v = -G[i + 3]; v <= G[i + 3]; v += 8) put(G[i] + u, G[i + 1] + v, ...(G[i + 5] === 4 ? [52, 104, 128] : G[i + 5] === 3 ? [92, 90, 86] : [106, 103, 98]));
    const S = city.streets; for (let i = 0; i < S.length; i += 6) { const n = Math.ceil(Math.hypot(S[i + 2] - S[i], S[i + 3] - S[i + 1]) / 8); for (let k = 0; k <= n; k++) put(S[i] + ((S[i + 2] - S[i]) * k) / n, S[i + 1] + ((S[i + 3] - S[i + 1]) * k) / n, 114, 111, 105); }
    const t = new THREE.DataTexture(a, W, H); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; this.map = t;
    // light: what every lamp throws on the ground around it
    const b = new Float32Array(W * H * 3), shine = (x, z, R, c) => { const i0 = (x - X0) / D - 0.5, j0 = (z - Z0) / D - 0.5, q = Math.ceil(R); for (let j = Math.max(0, Math.ceil(j0 - q)); j <= Math.min(H - 1, j0 + q); j++) for (let i = Math.max(0, Math.ceil(i0 - q)); i <= Math.min(W - 1, i0 + q); i++) { const f = 1 - Math.hypot(i - i0, j - j0) / R; if (f <= 0) continue; const o = (j * W + i) * 3; for (let k = 0; k < 3; k++) b[o + k] += c[k] * f * f; } };
    const L = city.lamps; for (let i = 0; i < L.length; i += 4) shine(L[i], L[i + 2], 4.5, L[i + 3] ? [0.74, 0.55, 0.29] : [0.52, 0.57, 0.66]);
    const p = {}; for (const r of this.w.city.roads) for (let s = 13; s < r.len; s += 26) if (!r.isDeck(s)) { r.toWorld(s, 0, p); shine(p.x, p.z, 9, [0.085, 0.092, 0.11]); }
    const lit = new Uint8Array(W * H * 4); for (let i = 0; i < W * H; i++) { for (let k = 0; k < 3; k++) lit[i * 4 + k] = 255 * Math.min(1, Math.sqrt(b[i * 3 + k] / 4)); lit[i * 4 + 3] = 255; }
    const l = new THREE.DataTexture(lit, W, H); l.minFilter = THREE.LinearMipmapLinearFilter; l.magFilter = THREE.LinearFilter; l.generateMipmaps = true; l.needsUpdate = true; this.shine = l;
    const G2 = this.w.ground; G2.uCity.value = t; G2.uShine.value = l; G2.uCityAt.value.set(X0, Z0, 1 / (W * D), 1 / (H * D));
    const g = new THREE.PlaneGeometry(26000, 22000, 130, 110).rotateX(-Math.PI / 2).translate(1000, 0, -800), P = g.attributes.position, from = new Float32Array(P.count);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), wet = marshAt(x, z) > 0.02; P.setY(i, wet ? 0.35 : 1.3); from[i] = wet ? 900 : 270; }
    g.setAttribute('from', new THREE.BufferAttribute(from, 1));
    const m = new THREE.MeshLambertMaterial({ map: t });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u, { uHour: light.uHour, uShine: this.w.ground.uShine });
      s.vertexShader = 'attribute float from; varying vec3 vGo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGo = vec3(position.xz, from);');
      s.fragmentShader = 'varying vec3 vGo; uniform vec4 uNear, uHour; uniform sampler2D uShine;\n' + s.fragmentShader.replace('#include <map_fragment>', `
        if (distance(vGo.xy, uNear.xy) < vGo.z) discard; vec2 cu = (vGo.xy - vec2(${X0}.0, ${Z0}.0)) / vec2(${W * D}.0, ${H * D}.0); vec4 tone = texture2D(map, cu); if (tone.a < 0.5) discard; diffuseColor.rgb = tone.rgb;`)
        .replace('#include <emissivemap_fragment>', '{ vec3 q = texture2D(uShine, cu).rgb; totalEmissiveRadiance += (diffuseColor.rgb * 1.1 + 0.015) * q * q * 4.0 * SHINE * uHour.z; }'.replace('SHINE', SHINE)); // a city lights its own ground
    };
    m.customProgramCacheKey = () => 'close-call-far-land'; const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.userData.noShadow = mesh.userData.noRays = true; this.mats.push(m); return mesh;
  }

  /** Lamps along every road and street, headlights and tail lights moving along them, runway lights, beacons on the towers. */
  lights(city) {
    const A = [], B = [], C = [], D = [], add = (a, b, c, size, who, kind, phase = 0, speed = 0) => { A.push(...a); B.push(...b); C.push(...c, size); D.push(who, kind, phase, speed); }; // kind: 0 lamp, 1 car, 2 beacon
    const p = {}, q = {}, WARM = [1, 0.66, 0.34], COOL = [0.82, 0.90, 1], PINK = [1, 0.46, 0.80], lean = this.lean;
    this.w.city.roads.forEach((r, ri) => {
      for (let s = 13; s < r.len; s += 26) { const side = (s / 26) & 1 ? 1 : -1; r.toWorld(s, side * (r.wallAt(s, side) - 2), p); add([p.x, p.y + 11.6, p.z], [p.x, p.y + 11.6, p.z], PINK, 1.5, this.first[ri] + Math.floor(s / 160), 0); }
      for (let i = 0; i * 160 + 160 <= r.len; i++) { r.toWorld(i * 160, 0, p); r.toWorld(i * 160 + 159.9, 0, q); const n = lean ? 1 : 3; for (let k = 0; k < n; k++) { const o = ((k % 3) - 1) * 3; r.toWorld(i * 160, o, p); r.toWorld(i * 160 + 159.9, o, q); add([p.x, p.y + 0.8, p.z], [q.x, q.y + 0.8, q.z], [1, 1, 1], 1.0, this.first[ri] + i, 1, (k + 0.3 * k * k) / n, 24 / 160); } }
    });
    const L = city.lamps; for (let i = 0; i < L.length; i += 4) { if (lean && (i / 4) % 2) continue; const a = [L[i], L[i + 1] + 8.4, L[i + 2]]; add(a, a, L[i + 3] ? WARM : COOL, 1.25, -2, 0); }
    const S = city.streets; for (let i = 0; i < S.length; i += 6) { const [x0, z0, x1, z1, , main] = S.slice(i, i + 6), len = Math.hypot(x1 - x0, z1 - z0); if (len < 120) continue; const n = Math.floor(len / (main ? 90 : 420)); for (let k = 0; k < n; k++) for (const dir of main ? [1, -1] : [k & 1 ? 1 : -1]) { const o = dir * 2.4, nx = (z1 - z0) / len * o, nz = -(x1 - x0) / len * o, a = [x0 + nx, groundAt(x0, z0) + 0.8, z0 + nz], b = [x1 + nx, groundAt(x1, z1) + 0.8, z1 + nz]; add(dir > 0 ? a : b, dir > 0 ? b : a, [1, 1, 1], 0.9, -2, 1, (k + 0.6 * hash(i, k, dir)) / n, 13 / len); } }
    const G = city.ground; for (let i = 0; i < G.length; i += 6) if (G[i + 5] === 3 || G[i + 5] === 2) { const [x, z, w, h] = G.slice(i, i + 4), long = w > h, l = long ? w : h, b = long ? h : w; if (l < 100) continue; for (let u = -l; u <= l; u += 44) for (const e of [-1, 1]) { const px = x + (long ? u : e * b), pz = z + (long ? e * b : u), a = [px, groundAt(px, pz) + 0.5, pz]; add(a, a, G[i + 5] === 3 ? [1, 0.93, 0.76] : [0.18, 0.38, 1], 0.55, -3, 0); } }
    const T = city.things; for (let i = 0; i < T.length; i += 8) { const top = MODELS[city.names[T[i]]][5] * T[i + 6]; if (top > 62) { const a = [T[i + 1], T[i + 2] + top + 4, T[i + 3]]; add(a, a, [1, 0.10, 0.08], 1.7, -3, 2, hash(i)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('to', new THREE.Float32BufferAttribute(B, 3)); g.setAttribute('tone', new THREE.Float32BufferAttribute(C, 4)); g.setAttribute('how', new THREE.Float32BufferAttribute(D, 4));
    const m = (this.dots = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...this.u, uHour: light.uHour, uH: { value: 400 }, uAir: light.uAir, uFar: { value: REACH } },
      vertexShader: `attribute vec3 to; attribute vec4 tone, how; uniform vec4 uHour, uAir; uniform float uH, uFar; varying vec3 vC; ${WHO}
        void main(){
          float k = fract(how.z + uHour.w * how.w); vec3 at = how.y > 0.5 && how.y < 1.5 ? mix(position, to, k) : position, c = tone.rgb;
          float on = how.x < -2.5 ? 1.0 : how.x < -1.5 ? max(how.y < 0.5 ? 0.55 : 0.0, shown(-1.0, at.xz, 0.0)) : shown(how.x, at.xz, 1e5);
          if (how.y > 0.5 && how.y < 1.5) { float to_ = dot(normalize(to - position), normalize(cameraPosition - at)); c = to_ > 0.0 ? vec3(1.0, 0.95, 0.86) * (0.35 + 0.9 * to_ * to_) : vec3(1.0, 0.07, 0.05) * 0.62; on *= smoothstep(0.0, 0.03, k) * smoothstep(1.0, 0.97, k); }
          if (how.y > 1.5) on *= smoothstep(0.55, 0.9, sin((uHour.w * 0.45 + how.z) * 6.2832));
          vec4 q = viewMatrix * vec4(at, 1.0); gl_Position = projectionMatrix * q; float d = max(1.0, -q.z), px = tone.a * uH * projectionMatrix[1][1] / d, s = max(px, 2.8);
          gl_PointSize = min(s, 64.0); if (on * uHour.z < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          vC = c * on * uHour.z * (0.42 + 0.58 * min(1.0, px / s)) * exp(-d * uAir.x * 0.30) * (1.0 - smoothstep(uFar * 0.8, uFar, d)) * ${this.w.hi ? '3.2' : '1.3'};
        }`,
      fragmentShader: 'varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, g = max(0.0, 1.0 - r); gl_FragColor = vec4(vC * (g * g * 0.6 + smoothstep(0.5, 0.15, r)), 1.0); }',
    }));
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.matrixAutoUpdate = false; pts.renderOrder = 2; return pts;
  }

  /** eye: where the car is. near: how far the real city reaches from here, 0 while it is not there yet. */
  update(eye, dt, near, chunks) {
    if (!this.ready) return;
    const G = this.w.ground; G.uCityK.value = Math.min(1, G.uCityK.value + dt); G.uNear.value.copy(this.u.uNear.value);
    this.u.uNear.value.set(eye.x, eye.z, near || 1, near ? 1 : 0); this.dots.uniforms.uH.value = (this.w.pictureH ?? this.w.renderer.domElement.height) * 0.5;
    for (const m of this.green) { const { center: c, radius: r } = m.geometry.boundingSphere; m.visible = Math.hypot(c.x - eye.x, c.z - eye.z) - r < (this.lean ? 1500 : 2600); } // a palm further off is thinner than a pixel
    const on = (this._on ||= new Uint8Array(this.now.length)), a = this.live.image.data; on.fill(0); for (const c of chunks.values()) on[this.first[c.road.index] + c.i] = 1;
    let changed = false; for (let i = 0; i < on.length; i++) { const v = this.now[i], to = on[i]; if (v === to) continue; this.now[i] = to > v ? Math.min(1, v + dt * 2.5) : Math.max(0, v - dt * 6); a[i] = Math.round(this.now[i] * 255); changed = true; }
    if (changed) this.live.needsUpdate = true;
  }
  dispose() {
    this.group.removeFromParent(); this.group.traverse((o) => o.geometry?.dispose()); for (const m of this.mats || []) m.dispose(); this.dots?.dispose(); this.live.dispose(); this.table.dispose(); this.map?.dispose(); this.shine?.dispose(); if (this.shine) this.w.ground.uCityK.value = 0; this.p.day.dispose(); this.p.night.dispose();
  }
}
