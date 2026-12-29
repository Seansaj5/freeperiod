// Draws the living people: one draw call for each body and closeness, however many wear it. Their bones for every moment of every
// clip lie in one picture (crowd-moves.js), and one row per person in another says where they are, what they do and what they wear.
import * as THREE from 'three';
import { model } from './assets.js';
import { BONES, ROWS, STYLES, WIDE, bake } from './crowd-moves.js';
import { BODIES } from './crowd-plan.js';
import { SWAY, surfaceMaterial } from './surface.js';

export const CROWD = 10, CASTS = 11; // their layers: in the facts pass (rt/view.js), and in the shadow maps (sunlight.js), where simpler bodies stand in for them
export const FIELDS = 20; // numbers per person: five pixels
export const uniforms = { uBones: { value: null }, uFolk: { value: null } };
const HEAD_AT = [0, 1.488, -0.02];

/** Everything a shader needs to stand a person up: crowdRead() first, then crowdAt(point) and crowdTo(direction). */
export const POSE = `
  attribute vec4 bone; attribute vec4 heft; attribute float iRow;
  uniform highp sampler2D uBones; uniform highp sampler2D uFolk;
  vec4 fP, fT, fS, fL, fC; vec4 cX, cY, cZ; int fZone; vec2 fTurn;
  vec4 folk(int k) { return texelFetch(uFolk, ivec2(k, int(iRow + 0.5)), 0); }
  void crowdRead(float zone) {
    fP = folk(0); fT = folk(1); fS = folk(2); fL = folk(3); fC = folk(4); fZone = int(zone * 255.0 + 0.5); fTurn = vec2(sin(fP.w), cos(fP.w));
    cX = cY = cZ = vec4(0.0); if (fZone == 24) return;
    float style = fT.w * ${WIDE}.0; vec2 size = 1.0 / vec2(${WIDE * STYLES.length}.0, ${ROWS}.0);
    vec2 a = vec2(style, (fT.x + 0.5) * size.y), b = vec2(style, (fT.y + 0.5) * size.y);
    float cl = cos(fL.x), sl = sin(fL.x), cq = cos(fL.y), sq = sin(fL.y), hs = fS.z; vec3 pv = vec3(${HEAD_AT.map((v) => v.toFixed(3)).join(', ')});
    mat3 look = mat3(cl, 0.0, -sl, sl * sq, cq, cl * sq, sl * cq, -sq, cl * cq) * hs; vec3 off = pv - look * pv; // the head turns on its neck, whatever the clip does
    for (int i = 0; i < 4; i++) {
      float w = heft[i]; if (w <= 0.0) continue; int id = int(bone[i] + 0.5); float x = float(id * 3) + 0.5; vec4 r0, r1, r2;
      #define ROW(k, at) textureLod(uBones, vec2((at.x + x + k) * size.x, at.y), 0.0)
      r0 = ROW(0.0, a); r1 = ROW(1.0, a); r2 = ROW(2.0, a);
      if (fT.z > 0.0) { r0 = mix(r0, ROW(0.0, b), fT.z); r1 = mix(r1, ROW(1.0, b), fT.z); r2 = mix(r2, ROW(2.0, b), fT.z); }
      if (id == 3 && fZone != 25) { r0 = vec4(r0.xyz * look, dot(r0.xyz, off) + r0.w); r1 = vec4(r1.xyz * look, dot(r1.xyz, off) + r1.w); r2 = vec4(r2.xyz * look, dot(r2.xyz, off) + r2.w); }
      cX += r0 * w; cY += r1 * w; cZ += r2 * w;
    }
  }
  vec3 crowdTurn(vec3 v) { float c = cos(fL.z), s = sin(fL.z); v.xy = vec2(c * v.x - s * v.y, s * v.x + c * v.y); return vec3(v.x * fTurn.y + v.z * fTurn.x, v.y, v.z * fTurn.y - v.x * fTurn.x); }
  vec3 crowdAt(vec3 p) {
    if (fZone >= 16 && fZone < 24 && ((int(fS.w + 0.5) >> (fZone - 16)) & 1) == 0) return vec3(0.0, -50.0, 0.0); // not in this one's hands
    if (fZone == 9 && (int(fL.w + 0.5) & 16) == 0) return vec3(0.0, -50.0, 0.0);
    vec3 q;
    if (fZone == 24) { if (fL.w < 0.5) return vec3(0.0, -50.0, 0.0); vec3 a = vec3(0.0, 0.565, 0.26) * fS.x, b = fC.xyz; q = mix(a, b, p.z); q.y -= 0.16 * p.z * (1.0 - p.z) * 4.0; q.xy += p.xy; return fP.xyz + crowdTurn(q); } // the dog's lead
    vec4 v = vec4(p, 1.0); q = vec3(dot(cX, v), dot(cY, v), dot(cZ, v)); q *= vec3(fS.y, fS.x, fS.y); return fP.xyz + crowdTurn(q);
  }
  vec3 crowdTo(vec3 n) { if (fZone == 24) return crowdTurn(vec3(n.x, 1.0, n.y)); return crowdTurn(vec3(dot(cX.xyz, n), dot(cY.xyz, n), dot(cZ.xyz, n))); }
`;
/** Colours per person: skin, hair, trousers and shirt take the place of the ones on the body. */
const PAINT = `
  vec3 dye(float v) { vec3 c = vec3(floor(v / 65536.0), mod(floor(v / 256.0), 256.0), mod(v, 256.0)) / 255.0; return c * c * (c * 0.305306 + 0.682171) + c * 0.012523; }
  vec3 worn(vec3 c, float tint) {
    int f = int(fL.w + 0.5); vec3 shirt = dye(fC.x), legs = dye(fC.y), skin = dye(fC.z) * 1.25;
    if (fS.w < 0.0) return fZone == 25 ? c * dye(fC.w) * vec3(2.06, 4.48, 13.7) : tint > 0.5 ? c * dye(fL.w) : c; // a dog, its collar and its lead
    if (fZone == 1) return c * skin; if (fZone == 2) return c * dye(fC.w) * 1.15; if (fZone == 3) return c * legs;
    if (fZone >= 16) return c * mix(vec3(1.0), legs * 0.6 + 0.35, tint);
    if (fZone == 0) return c * mix(vec3(1.0), shirt, tint);
    vec3 top = (f & 32) != 0 ? skin * 0.8 : (f & 64) != 0 ? legs : shirt, low = (f & 32) != 0 ? shirt : legs; // the far figure
    if (fZone == 10) return c * top; if (fZone == 4) return (f & 1) != 0 ? top : skin * 0.8; if (fZone == 5) return (f & 2) != 0 ? top : skin * 0.8;
    if (fZone == 6) return (f & 4) != 0 ? low : skin * 0.8; if (fZone == 7) return (f & 8) != 0 ? low : skin * 0.8; if (fZone == 9) return shirt; return c;
  }`;

/** The city's own material, on people that move. */
function folkMaterial(look, night) {
  const mat = surfaceMaterial(look), was = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    was(sh, r); Object.assign(sh.uniforms, uniforms);
    const swap = (from, to) => { if (!sh.vertexShader.includes(from)) throw Error('crowd-draw.js: the city material changed near ' + from.slice(0, 40)); sh.vertexShader = sh.vertexShader.replace(from, to); };
    swap('#include <begin_vertex>\n' + SWAY, 'vec3 transformed = crowdAt(position);');
    swap('#include <beginnormal_vertex>', 'vec3 objectNormal = crowdTo(normal);');
    swap('vAux = aux;', 'crowdRead(aux.z); vPaint.rgb = worn(vPaint.rgb, aux.y); vAux = vec4(aux.xy, 0.0, 0.5);');
    sh.vertexShader = sh.vertexShader.replace('void main() {', POSE + PAINT + '\nvoid main() {');
  };
  mat.customProgramCacheKey = () => 'crowd' + (look.hi ? 1 : 0);
  return mat;
}
/** For the shadow maps. */
export const shadowMaterial = () => new THREE.ShaderMaterial({ colorWrite: false, side: THREE.DoubleSide, uniforms, fragmentShader: 'void main(){}', vertexShader: `attribute vec4 aux; ${POSE} void main() { crowdRead(aux.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(crowdAt(position), 1.0); }` });
/** For the facts pass (rt/view.js): something matt that moves. */
export const factsMaterial = (fold) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms, vertexShader: `attribute vec4 aux; varying vec3 vN; varying float vZ; ${POSE} void main() { crowdRead(aux.z); vN = crowdTo(normal); vec4 v = modelViewMatrix * vec4(crowdAt(position), 1.0); vZ = -v.z; gl_Position = projectionMatrix * v; }`,
  fragmentShader: `varying vec3 vN; varying float vZ; ${fold} void main() { float l = dot(vN, vN); vec3 n = l > 1e-12 ? vN * inversesqrt(l) : vec3(0.0, 1.0, 0.0); gl_FragColor = vec4(fold(gl_FrontFacing ? n : -n), 2.0, vZ); }` });

const blob = () => { // a soft dark patch under everybody, for the settings without shadow maps
  const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms, vertexShader: 'attribute float iRow; uniform highp sampler2D uFolk; varying vec2 vAt; void main() { vec4 p = texelFetch(uFolk, ivec2(0, int(iRow + 0.5)), 0); vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(p.xyz + position * vec3(0.85, 0.0, 0.85) + vec3(0.0, 0.035, 0.0), 1.0); }', fragmentShader: 'varying vec2 vAt; void main() { float d = 1.0 - dot(vAt, vAt); if (d <= 0.0) discard; gl_FragColor = vec4(0.03, 0.02, 0.05, 0.42 * d); }' });
  return [g, m];
};

export class Folk {
  /** most: people at once. */
  constructor(ctx, most) {
    this.x = ctx; this.most = most; this.group = new THREE.Group(); this.group.matrixAutoUpdate = true; ctx.group.add(this.group); this.fine = ctx.hi;
    this.data = new Float32Array(most * FIELDS); const t = (this.rows = new THREE.DataTexture(this.data, FIELDS / 4, most, THREE.RGBAFormat, THREE.FloatType)); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false;
    const { data, wide, rows } = bake(), half = new Uint16Array(data.length); for (let i = 0; i < data.length; i++) half[i] = THREE.DataUtils.toHalfFloat(data[i]);
    const b = (this.bones = new THREE.DataTexture(half, wide, rows, THREE.RGBAFormat, THREE.HalfFloatType)); b.minFilter = b.magFilter = THREE.LinearFilter; b.generateMipmaps = false; b.needsUpdate = true;
    uniforms.uBones.value = b; uniforms.uFolk.value = t; this.mat = folkMaterial(ctx.look); this.sets = []; this.byName = new Map();
    for (const k of BODIES) { if (this.fine) this.add(k + 2, model('crowd', 'walk_' + k, 2), 48); this.add(k + 1, model('crowd', 'walk_' + k, 1), 96); }
    this.far = this.add('far', model('crowd', 'far', 0), most); this.things = this.add('things', model('crowd', 'things', 2), 64); this.dogs = this.add('dog', model('crowd', 'dog', this.fine ? 2 : 1), 32); this.bikes = this.add('bike', model('crowd', 'bike', this.fine ? 2 : 1), 32);
    if (!ctx.graphics.shadows && !ctx.hi) { const [g, m] = blob(); this.blobMat = m; this.blobs = this.add('blob', g, most, m); this.blobs.m.renderOrder = 1; }
    this.casts = null; if (ctx.graphics.shadows) { this.casts = new Map(); for (const k of BODIES) this.casts.set(k, this.cast('cast' + k, model('crowd', 'walk_' + k, 1), 48)); this.casts.set('far', this.cast('castfar', model('crowd', 'far', 0), most)); for (const s of [this.things, this.dogs, this.bikes]) s.m.layers.enable(CASTS); }
  }
  add(name, from, most, mat = this.mat) {
    const g = new THREE.InstancedBufferGeometry(); g.index = from.index; for (const k in from.attributes) g.setAttribute(k, from.attributes[k]);
    const row = new THREE.InstancedBufferAttribute(new Uint16Array(most), 1); row.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iRow', row); g.instanceCount = 0;
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.visible = false; m.userData.sorted = m.userData.noRays = m.userData.solid = true; m.matrixAutoUpdate = false; if (mat === this.mat) m.layers.enable(CROWD); this.group.add(m);
    const set = { m, g, row, list: row.array, most, n: 0, was: 0 }; this.sets.push(set); this.byName.set(name, set); return set;
  }
  /** A stand-in that only throws a shadow. */
  cast(name, from, most) { const s = this.add(name, from, most); s.m.layers.set(CASTS); return s; }
  /** Start the lists of who is drawn how afresh. */
  begin() { for (let i = 0; i < this.sets.length; i++) this.sets[i].n = 0; }
  put(set, row) { if (set.n < set.most) set.list[set.n++] = row; }
  end() { for (let i = 0; i < this.sets.length; i++) { const s = this.sets[i]; s.g.instanceCount = s.n; s.m.visible = s.n > 0; if (s.n) s.row.needsUpdate = true; } }
  /** The rows have changed: hand them to the graphics card. */
  send() { this.rows.needsUpdate = true; }
  dispose() { for (const s of this.sets) { s.g.index = null; for (const k of Object.keys(s.g.attributes)) if (k !== 'iRow') s.g.deleteAttribute(k); s.g.dispose(); } this.mat.dispose(); this.blobMat?.dispose(); this.rows.dispose(); this.bones.dispose(); this.group.removeFromParent(); }
}
