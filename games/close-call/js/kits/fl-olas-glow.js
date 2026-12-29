// Light that lies on things after dark: under a street lamp, out of a shop window over the pavement, round a pool. Flat soft patches
// that brighten what is already there by its own colour, all of them one draw call and no real light among them.
import * as THREE from 'three';
import { SLOTS } from '../gfx-slots.js';

const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();
export class Glow {
  constructor(x, uNight, per = 60) {
    this.x = x; this.night = uNight; this.lists = Array.from({ length: SLOTS }, () => null); this.dirty = true; this.most = per * SLOTS;
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.look = new THREE.InstancedBufferAttribute(new Float32Array(this.most * 4), 4); g.setAttribute('aLook', this.look);
    const mat = x.mat(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, uniforms: { uNight, uFar: { value: Math.min(520, x.w.reach || 520) } },
      vertexShader: 'attribute vec4 aLook; varying vec4 vLook; varying vec2 vQ; varying float vZ; void main(){ vLook = aLook; vQ = position.xz * 2.0; vec4 q = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vZ = -q.z; gl_Position = projectionMatrix * q; }',
      // aLook.w 0: a round patch; 1: brightest along the edge at -z, thinning out towards +z
      fragmentShader: `uniform float uNight, uFar; varying vec4 vLook; varying vec2 vQ; varying float vZ; void main(){ float d = max(0.0, 1.0 - dot(vQ, vQ)), e = 0.5 - 0.5 * vQ.y, side = 1.0 - smoothstep(0.7, 1.0, abs(vQ.x)); float a = mix(d * d, e * e * side * smoothstep(1.0, 0.92, e), vLook.w); gl_FragColor = vec4(vLook.rgb * a * ${x.hi ? '14.0' : '4.5'} * uNight * (1.0 - smoothstep(uFar * 0.5, uFar, vZ)), 1.0); }`,
    }));
    this.m = new THREE.InstancedMesh(g, mat, this.most); this.m.frustumCulled = false; this.m.count = 0; this.m.userData.noShadow = true; this.m.renderOrder = 2; x.group.add(this.m); x.pools.push(this);
  }
  put(slot, list) { this.lists[slot] = list.length ? list : null; this.dirty = true; }
  clear(slot) { if (this.lists[slot]) { this.lists[slot] = null; this.dirty = true; } }
  update() {
    this.m.visible = this.m.count > 0 && this.night.value > 0.02; if (!this.dirty) return; this.dirty = false; let n = 0; const A = this.look.array, M = this.m.instanceMatrix;
    for (const L of this.lists) if (L) for (const { x, y, z, ry, w, l, col, k, edge } of L) { if (n >= this.most) break; _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.set(w, 1, l)).toArray(M.array, n * 16); _c.set(col); A[n * 4] = _c.r * k; A[n * 4 + 1] = _c.g * k; A[n * 4 + 2] = _c.b * k; A[n * 4 + 3] = edge; n++; }
    this.m.count = n; this.m.visible = n > 0 && this.night.value > 0.02; for (const [a, k] of [[M, 16], [this.look, 4]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * k); a.needsUpdate = true; }
  }
  dispose() { this.m.removeFromParent(); this.m.geometry.dispose(); this.m.dispose(); }
}
