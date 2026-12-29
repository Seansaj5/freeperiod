// Shadows of the sun and the moon: up to four square maps round the camera, each wider and coarser than the last, side by side
// in one depth picture. The near one is drawn every frame, the wide ones take turns.
import * as THREE from 'three';
import { light } from './shade.js';
import { SWAY } from './surface.js';
import { RINGS } from './gfx.js';
import { CASTS, shadowMaterial } from './crowd-draw.js';

// objects that can throw a shadow, by how three.js draws them: one plain material for each kind means no switching
export const PLAIN = 1, COPIES = 2, TINTED = 3;
// for the ray tracer: surfaces with a shine of their own, and things that move
// The same three once more, + BARE, for models that do not say how far wind moves them (`aux`, see surface.js). A shader that asks for it all the same
// gets whatever another program left behind in the graphics chip: cars swayed like palm leaves, in their shadows and in the traced light.
export const BARE = 11;
export const ROAD = 4, WATER = 5, OWN = 6, OWN_SHINE = 7, CARS = 8, CARS_SHINE = 9;
const fleet = (o) => { for (; o; o = o.parent) if (o.userData.fleet) return o.userData.fleet; return null; };
const glossy = (m) => m.clearcoat > 0.4 || (m.isMeshStandardMaterial && m.roughness < 0.4);
const mats = {}; for (const k of [PLAIN, COPIES, TINTED]) mats[k] = mats[k + BARE] = 0;
for (const k in mats) mats[k] = new THREE.ShaderMaterial({
  colorWrite: false, side: THREE.DoubleSide, uniforms: { uHour: light.uHour }, fragmentShader: 'void main(){}',
  vertexShader: `${k > BARE ? 'const vec4 aux = vec4(0.0);' : 'attribute vec4 aux;'} uniform vec4 uHour;
#include <batching_pars_vertex>
void main() { vec3 transformed = position; if (aux.x > 0.0 && aux.z > 0.0) ${SWAY} // leaves move, and so do their shadows
    vec4 at = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      at = instanceMatrix * at;
    #endif
    #ifdef USE_BATCHING
      at = getBatchingMatrix(getIndirectIndex(gl_DrawID)) * at;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * at; }`,
});
mats[CASTS] = shadowMaterial(); // people, who bend

/** Sort new objects in the scene into the layers above. Cheap enough to run every frame. */
export function sortScene(scene) {
  scene.traverseVisible((o) => {
    if (!o.isMesh || o.userData.sorted) return;
    o.userData.sorted = true;
    if (o.userData.water) o.layers.enable(WATER);
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m.transparent || !m.depthWrite || m.isShaderMaterial || m.blending !== THREE.NormalBlending || o.geometry.isInstancedBufferGeometry || m.defines?.MOVES || o.userData.noShadow) return;
    o.layers.enable((o.isInstancedMesh ? (o.instanceColor ? TINTED : COPIES) : PLAIN) + (o.geometry.attributes.aux || o.isBatchedMesh ? 0 : BARE));
    o.userData.solid = true;
    const who = fleet(o);
    if (who) o.layers.enable((who === 'own' ? OWN : CARS) + (glossy(m) ? 1 : 0)); else if (o.geometry.attributes.tex) o.layers.enable(ROAD);
  });
}

/**
 * Lists of what is standing in the scene by layer, made in one walk through it. Every pass (each shadow map, the facts) then draws from
 * its own short list; walking the whole scene again for each of them cost more than some of the drawing.
 */
const LAYERS = 16, found = Array.from({ length: LAYERS }, () => []);
export function gather(scene) {
  for (const l of found) l.length = 0;
  scene.traverseVisible((o) => {
    if (!o.isMesh || o.count === 0) return;
    for (let m = o.layers.mask >> 1, k = 1; m && k < LAYERS; m >>= 1, k++) if (m & 1) found[k].push(o);
  });
  return found;
}
/** A list that can be drawn like a scene. The things in it stay where they are: only the list of children is borrowed. */
export class Troop {
  constructor() { this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = false; this.sent = []; }
  /** simple: which plainer stand-in to use, 0 for none (see dress() in gfx.js and studio.js). part: how much of a big stock, see Pool. */
  fill(list, keep, simple = 0, part = 0) {
    const to = this.scene.children, { sent } = this; to.length = 0;
    for (const o of list) {
      if (keep && !keep(o)) continue;
      const d = o.userData, n = d.parts?.[part]; if (n === 0) continue;
      const g = simple ? d.plainer?.[simple - 1] ?? o.geometry.userData.light ?? null : null;
      if ((g && g !== o.geometry) || n < o.count) { sent.push(o, o.geometry, o.count); if (g) o.geometry = g; if (n < o.count) o.count = n; }
      to.push(o);
    }
    return to.length > 0;
  }
  /** Everything back as it was. */
  back() { const { sent } = this; for (let i = 0; i < sent.length; i += 3) { const o = sent[i]; o.geometry = sent[i + 1]; if (o.isInstancedMesh) o.count = sent[i + 2]; } sent.length = 0; this.scene.children.length = 0; }
}
const own = 1 << OWN | 1 << OWN_SHINE, cars = 1 << CARS | 1 << CARS_SHINE;
const notOwn = (o) => !(o.layers.mask & own), still = (o) => !(o.layers.mask & (own | cars | 1 << CASTS));

export class Sunlight {
  /** maps: [half width in metres, drawn every n frames], nearest first. size: pixels along one side of a map. */
  constructor(renderer, scene, maps, size) {
    this.r = renderer; this.scene = scene; this.size = size; this.frame = 0;
    const wide = maps.length > 1 ? 2 : 1, tall = maps.length > 2 ? 2 : 1;
    light.uShadowT.value.set(1 / wide, 1 / tall);
    this.rt = new THREE.WebGLRenderTarget(size * wide, size * tall, { depthBuffer: true, stencilBuffer: false, generateMipmaps: false });
    const d = this.rt.depthTexture = new THREE.DepthTexture(this.rt.width, this.rt.height, THREE.UnsignedIntType);
    d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
    this.maps = maps.map(([half, every], i) => {
      const cam = new THREE.OrthographicCamera(-half, half, half, -half, 1, 1500);
      return { half, every, cam, i, fresh: false };
    });
    light.uShadow.value = d;
    light.uShadowK.value.set(maps.length, 1, 1 / size, 1.6);
    this.troop = new Troop(); this.right = new THREE.Vector3(); this.up = new THREE.Vector3(); this.at = new THREE.Vector3();
  }

  /** eye: where the camera is, ahead: which way it looks, sun: towards the light. strength 0 = nothing to draw. */
  update(eye, ahead, sun, strength) {
    const K = light.uShadowK.value, { r, right, up, at, size } = this;
    K.y = strength;
    if (strength < 0.01) { K.x = 0; this.off = true; return; }
    K.x = this.maps.length;
    const all = this.off || !this.maps[0].fresh; this.off = false; this.frame++;
    const target = r.getRenderTarget(), auto = r.autoClear, tone = r.toneMapping, { troop } = this, all_ = gather(this.scene);
    this.scene.updateMatrixWorld(); r.autoClear = false; r.toneMapping = THREE.NoToneMapping;
    right.set(sun.z, 0, -sun.x).normalize(); up.crossVectors(sun, right);
    for (const m of this.maps) {
      if (!all && (this.frame + m.i) % m.every) continue;
      m.fresh = true;
      // stand ahead of the camera, moved in whole pixels so that edges do not crawl
      const px = (2 * m.half) / size;
      at.copy(eye).addScaledVector(ahead, m.half * 0.72);
      const a = Math.round(at.dot(right) / px) * px, b = Math.round(at.dot(up) / px) * px, c = at.dot(sun);
      const cam = m.cam;
      cam.position.set(0, 0, 0).addScaledVector(right, a).addScaledVector(up, b).addScaledVector(sun, c + 800);
      cam.up.copy(up); cam.lookAt(at.copy(cam.position).sub(sun)); cam.updateMatrixWorld(true);
      const x = (m.i & 1) * size, y = (m.i >> 1) * size;
      this.rt.viewport.set(x, y, size, size); this.rt.scissor.set(x, y, size, size); this.rt.scissorTest = true;
      for (const o of all_[PLAIN]) o.ready?.(r, cam); // lists of what this map sees travel before the drawing starts, not in the middle of it
      r.setRenderTarget(this.rt); r.clear(false, true, false);
      // your own car is always inside the near maps, and in the widest one a car is a few pixels that are eight frames old, and a person not even one.
      // A wide map's pixel is a hand wide: plainer models throw the same shadow there. reach: how far off something can stand and still throw its shadow into this map
      const keep = m.half > 400 ? still : m.half > 100 ? notOwn : null, simple = m.half > 100 ? 2 : m.half > 40 ? 1 : 0, low = Math.max(sun.y, 0.02), reach = m.half * (0.72 + Math.hypot(1, 1 / low)) + 16 / low, part = low < 0.35 ? 3 : reach < RINGS[0] ? 0 : reach < RINGS[1] ? 1 : 2;
      for (const k in mats) if (troop.fill(all_[k], keep, simple, part)) { cam.layers.set(+k); troop.scene.overrideMaterial = mats[k]; r.render(troop.scene, cam); troop.back(); }
      light.uShadowS.value.setComponent(m.i, px);
      // world to 0..1 in this map
      light.uShadowM.value[m.i].set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    }
    r.autoClear = auto; r.toneMapping = tone; r.setRenderTarget(target);
  }
}
