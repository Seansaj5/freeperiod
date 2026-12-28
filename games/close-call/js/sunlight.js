// Shadows of the sun and the moon: up to four square maps round the camera, each wider and coarser than the last, side by side
// in one depth picture. The near one is drawn every frame, the wide ones take turns.
import * as THREE from 'three';
import { light } from './shade.js';
import { SWAY } from './surface.js';

// objects that can throw a shadow, by how three.js draws them: one plain material for each kind means no switching
export const PLAIN = 1, COPIES = 2, TINTED = 3;
// for the ray tracer: surfaces with a shine of their own, and things that move
export const ROAD = 4, WATER = 5, OWN = 6, OWN_SHINE = 7, CARS = 8, CARS_SHINE = 9;
const fleet = (o) => { for (; o; o = o.parent) if (o.userData.fleet) return o.userData.fleet; return null; };
const glossy = (m) => m.clearcoat > 0.4 || (m.isMeshStandardMaterial && m.roughness < 0.4);
const mats = { [PLAIN]: 0, [COPIES]: 0, [TINTED]: 0 };
for (const k in mats) mats[k] = new THREE.ShaderMaterial({
  colorWrite: false, side: THREE.DoubleSide, uniforms: { uHour: light.uHour }, fragmentShader: 'void main(){}',
  vertexShader: `attribute vec4 aux; uniform vec4 uHour;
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

/** Sort new objects in the scene into the layers above. Cheap enough to run every frame. */
export function sortScene(scene) {
  scene.traverseVisible((o) => {
    if (!o.isMesh || o.userData.sorted) return;
    o.userData.sorted = true;
    if (o.userData.water) o.layers.enable(WATER);
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m.transparent || !m.depthWrite || m.isShaderMaterial || m.blending !== THREE.NormalBlending || o.geometry.isInstancedBufferGeometry || m.defines?.MOVES || o.userData.noShadow) return;
    o.layers.enable(o.isInstancedMesh ? (o.instanceColor ? TINTED : COPIES) : PLAIN);
    o.userData.solid = true;
    const who = fleet(o);
    if (who) o.layers.enable((who === 'own' ? OWN : CARS) + (glossy(m) ? 1 : 0)); else if (o.geometry.attributes.tex) o.layers.enable(ROAD);
  });
}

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
    this.right = new THREE.Vector3(); this.up = new THREE.Vector3(); this.at = new THREE.Vector3();
  }

  /** eye: where the camera is, ahead: which way it looks, sun: towards the light. strength 0 = nothing to draw. */
  update(eye, ahead, sun, strength) {
    const K = light.uShadowK.value, { r, right, up, at, size } = this;
    K.y = strength;
    if (strength < 0.01) { K.x = 0; this.off = true; return; }
    K.x = this.maps.length;
    const all = this.off || !this.maps[0].fresh; this.off = false; this.frame++;
    const target = r.getRenderTarget(), auto = r.autoClear, bg = this.scene.background, over = this.scene.overrideMaterial, tone = r.toneMapping;
    const matrices = this.scene.matrixWorldAutoUpdate; this.scene.updateMatrixWorld(); this.scene.matrixWorldAutoUpdate = false;
    r.autoClear = false; this.scene.background = null; r.toneMapping = THREE.NoToneMapping;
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
      r.setRenderTarget(this.rt); r.clear(false, true, false);
      for (const k in mats) { cam.layers.set(+k); this.scene.overrideMaterial = mats[k]; r.render(this.scene, cam); }
      light.uShadowS.value.setComponent(m.i, px);
      // world to 0..1 in this map
      light.uShadowM.value[m.i].set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    }
    this.scene.matrixWorldAutoUpdate = matrices; this.scene.overrideMaterial = over; this.scene.background = bg; r.autoClear = auto; r.toneMapping = tone; r.setRenderTarget(target);
  }
}
