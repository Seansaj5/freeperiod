// What the camera sees, as facts instead of colours: which way each surface faces, how it shines, whether it moves, how far it is.
// The ray tracer and the soft corner shadows both start from this.
import * as THREE from 'three';
import { light } from '../shade.js';
import { ROAD_TX, SHEEN } from '../roadway.js';
import { DAMP, S, SWAY } from '../surface.js';
import { BARE, CARS, CARS_SHINE, COPIES, OWN, OWN_SHINE, PLAIN, ROAD, TINTED, Troop, WATER, gather } from '../sunlight.js';
import { CROWD, factsMaterial } from '../crowd-draw.js';

const VS = 'out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const GLOSS = [0, 0.45, 0, 0.72, 0, 0, 0.5, 0.95, 0.97, 0.97, 0, 0, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0, 0.96, 0]; // by kind, see surface.js
const FOLD = 'vec2 fold(vec3 n) { n /= abs(n.x) + abs(n.y) + abs(n.z); vec2 e = n.xy; if (n.z < 0.0) e = (1.0 - abs(n.yx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0); return e; }';

/** What is where: folded normal, shine (+2 on something that moves, +4 on your own car), distance along the view. */
function depthMaterial(kind) {
  const fixed = { [WATER]: '0.97', [OWN]: '4.0', [OWN_SHINE]: '4.93', [CARS]: '2.0', [CARS_SHINE]: '2.93' }[kind]; // shine, and who moves
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uHour: light.uHour, uWet: light.uWet, ...(kind === ROAD ? { uTex: { value: null } } : {}) },
    vertexShader: `${kind > TINTED ? 'const vec4 aux = vec4(0.0);' : 'in vec4 aux;'} ${kind === ROAD ? 'in vec3 tex; in vec4 color; out vec3 vTex; out vec3 vW; out float vShine;' : 'in vec4 color;'} out vec3 vN; out float vZ; flat out float vG, vLeaf; uniform vec4 uHour; uniform float uWet;
#include <batching_pars_vertex>
      void main() { vec3 transformed = position;
        if (aux.x > 0.0 && aux.z > 0.0) ${SWAY}
        vec4 at = vec4(transformed, 1.0); vec3 n = normal;
        #ifdef USE_INSTANCING
          at = instanceMatrix * at; mat3 m = mat3(instanceMatrix); n /= vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2])); n = m * n;
        #endif
        #ifdef USE_BATCHING
          mat4 place = getBatchingMatrix(getIndirectIndex(gl_DrawID)); at = place * at; mat3 bm = mat3(place); n /= vec3(dot(bm[0], bm[0]), dot(bm[1], bm[1]), dot(bm[2], bm[2])); n = bm * n;
        #endif
        at = modelMatrix * at; vN = mat3(modelMatrix) * n; vec4 v = viewMatrix * at; vZ = -v.z; gl_Position = projectionMatrix * v; vG = 0.0; vLeaf = 0.0;
        ${fixed ? `vG = ${fixed};` : kind === ROAD ? 'vTex = tex; vW = at.xyz; vShine = color.a;' : `if (aux.x > 0.0) { const float G[24] = float[](${GLOSS.map((v) => v.toFixed(2)).join(',')}); int kind = clamp(int(color.a * 255.0 + 0.5), 0, 23); vG = G[kind]; if (vN.y > 0.9) vG = max(kind == ${S.STONE} ? 0.15 : vG, uWet * ${DAMP('kind')}); vLeaf = kind == ${S.LEAF} ? 1.0 : 0.0; }`} }`,
    fragmentShader: `precision highp float; precision highp sampler2DArray; in vec3 vN; in float vZ; flat in float vG, vLeaf; ${kind === ROAD ? 'in vec3 vTex; in vec3 vW; in float vShine; uniform sampler2DArray uTex; uniform float uWet; ' + ROAD_TX + SHEEN : ''} out vec4 o; ${FOLD}
      void main() { float long_ = dot(vN, vN); vec3 n = long_ > 1e-12 ? vN * inversesqrt(long_) : vec3(0.0, 1.0, 0.0); /* glowing shapes may come without normals */ if (!gl_FrontFacing && vLeaf < 0.5${kind === WATER ? ' && false' : ''}) n = -n; float g = vG;
        ${kind === ROAD ? 'float big = texture(uTex, vec3(vW.xz * 0.013, 10.0)).a; g = sheen(roadTx(vTex, big).a, vShine, soaked(vTex, big, vShine, vN.y / max(sqrt(long_), 1e-6))) * 0.96;' : ''}
        o = vec4(fold(n), g, vZ); }`,
  });
}
const quad = new THREE.PlaneGeometry(2, 2);
export const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
export const pass = (uniforms, fragmentShader) => { const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms, vertexShader: VS, fragmentShader })), s = new THREE.Scene(); m.frustumCulled = false; s.add(m); s.matrixWorldAutoUpdate = false; return { s, u: uniforms }; };
export const U = (value = null) => ({ value });


/** Fold and unfold a direction to two numbers, and where a pixel lies in the world. */
export const UNFOLD = 'vec3 oct(vec2 e) { vec3 v = vec3(e, 1.0 - abs(e.x) - abs(e.y)); if (v.z < 0.0) v.xy = (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0); return normalize(v); }';

const special = 1 << ROAD | 1 << WATER | 1 << OWN | 1 << OWN_SHINE | 1 << CARS | 1 << CARS_SHINE, once = (o) => !(o.layers.mask & special);
export class Facts {
  constructor(world) { this.w = world; this.troop = new Troop(); this.mats = {}; for (const k of [PLAIN, COPIES, TINTED, PLAIN + BARE, COPIES + BARE, TINTED + BARE, ROAD, WATER, OWN, OWN_SHINE, CARS, CARS_SHINE]) this.mats[k] = depthMaterial(k); this.mats[CROWD] = factsMaterial(FOLD); }
  /** Draw them into target. Leaves the renderer as it was. */
  draw(r, cam, target) {
    const { scene } = this.w, was = r.getRenderTarget(), auto = r.autoClear, tone = r.toneMapping, mask = cam.layers.mask, all = gather(scene), { troop } = this;
    cam.updateMatrixWorld(); scene.updateMatrixWorld(); r.autoClear = false; r.toneMapping = THREE.NoToneMapping;
    for (const o of all[PLAIN]) o.ready?.(r, cam, 2); // here, and again in the picture itself
    r.setRenderTarget(target); r.setClearColor(0x000000, 0); r.clear(true, true, false);
    const road = this.w.roadway.uniforms, u = this.mats[ROAD].uniforms; u.uTex = road.uTex;
    // the road, your car and the traffic have a list of their own besides the plain one: once is enough. part 2: not what stands behind you
    for (const k in this.mats) if (troop.fill(all[k], +k > TINTED && +k <= BARE ? null : once, 0, 2)) { cam.layers.set(+k); troop.scene.overrideMaterial = this.mats[k]; r.render(troop.scene, cam); troop.back(); }
    cam.layers.mask = mask; r.autoClear = auto; r.toneMapping = tone; r.setRenderTarget(was);
  }
}
