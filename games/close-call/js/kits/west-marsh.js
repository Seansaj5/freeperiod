// The still water of the Everglades: the sea's own shader (light, sky, reflections) over a bed of peat instead of sand, with
// hardly a ripple and no surf. One sheet just above the sea covers every slough, out to the horizon.
import * as THREE from 'three';
import { marshAt } from '../land.js';
import { seaMaterial } from '../ground.js';

const UP = 0.03, CELL = 80, BOX = [1900, 6640, -5200, 1920]; // x and z of the marsh in land.js

export function marshMaterial(world) {
  const m = seaMaterial(world), swap = (from, to) => { m.fragmentShader = m.fragmentShader.replace(from, to); };
  swap(/float shore = [^;]*;/, 'float shore = 30.0, calm = 0.13;');
  swap(/vec3 bed = [^;]*;/, 'vec3 bed = vec3(0.085, 0.060, 0.028) * (0.55 + 0.9 * vn(p * 0.31) * vn(p * 0.07 + 3.0)) * exp(-1.1 * vec3(0.35, 0.6, 1.3));');
  swap(/vec3 body = [^;]*;/, 'vec3 body = mix(vec3(0.010, 0.011, 0.005), vec3(0.022, 0.030, 0.010), smoothstep(0.45, 0.8, vn(p * 0.045)));'); // tea, and here and there a green bloom
  swap('foam *= ', 'foam *= 0.0 * ');
  m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -16; // it lies on the sea, and must win far away too
  return m;
}

export class Marsh {
  constructor(w) {
    this.world = w.x.w; const pos = [], idx = [], [x0, x1, z0, z1] = BOX, wet = (x, z) => marshAt(x, z) > 0.3;
    for (let z = z0; z < z1; z += CELL) for (let x = x0, a = null; x <= x1; x += CELL) { // each row in runs as long as they go
      const on = x < x1 && (wet(x, z) || wet(x + CELL, z) || wet(x, z + CELL) || wet(x + CELL, z + CELL)); if (on && a === null) a = x;
      if (!on && a !== null) { const i = pos.length / 3; pos.push(a, UP, z, x, UP, z, x, UP, z + CELL, a, UP, z + CELL); idx.push(i, i + 2, i + 1, i, i + 3, i + 2); a = null; }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx); g.computeBoundingSphere();
    this.mat = marshMaterial(this.world); this.own = [this.mat.uniforms.uCoast.value]; this.mesh = new THREE.Mesh(g, this.mat); this.mesh.userData.water = this.mesh.userData.noShadow = this.mesh.userData.noRays = true; w.x.group.add(this.mesh);
  }
  tick(time) {
    const u = this.mat.uniforms, { dirLight: s, hemi: h } = this.world;
    u.uT.value = time % 7200; u.uSunLight.value.set(s.color.r, s.color.g, s.color.b).multiplyScalar(s.intensity); u.uSkyLight.value.set(h.color.r, h.color.g, h.color.b).multiplyScalar(h.intensity);
  }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mat.dispose(); for (const t of this.own) t.dispose(); }
}
