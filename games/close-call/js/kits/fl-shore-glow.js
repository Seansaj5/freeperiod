// The ribbon of light in the wave wall along A1A: it runs the whole length of the beach and slowly changes colour. One mesh, one draw
// call: the tube itself, what it throws on the wall, and what falls on the bricks and the sand.
import * as THREE from 'three';
import { light } from '../shade.js';

/** Height of the wall's top above the promenade at station s: it rolls like a swell. */
export const wallTop = (s) => 0.76 + 0.13 * Math.sin(s * 0.698) + 0.05 * Math.sin(s * 0.273 + 1);
export const WALL = 8.6, HALF = 0.21; // metres from the kerb to the middle of the wall, half its thickness

/** runs: [[from, to], ...] stations with a wall; sand(s, out): height of the sand there. */
export function ribbon(ctx, road, runs, sand) {
  const pos = [], aux = [], idx = [], p = {}, O = road.toWorld(300, 0, {}), ox = O.x, oz = O.z;
  const at = (s, out, y) => { road.toWorld(s, road.wallAt(s, 1) + out, p); pos.push(p.x - ox, y, p.z - oz); };
  const put = (s, e, P) => { // P: [out, height(s), brightness] at both edges
    for (let k = 0; k < P.length; k += 2) {
      const n = pos.length / 3; for (const [q, [o, y, b]] of [[s, P[k]], [e, P[k]], [e, P[k + 1]], [s, P[k + 1]]]) { at(q, o, y(q)); aux.push(q, b); }
      idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
  };
  const Y = 3.2, a = WALL - HALF, b = WALL + HALF;
  for (const [s0, s1] of runs) for (let s = s0; s < s1 - 0.1;) {
    const e = Math.min(s1, s + 2), top = (q) => Y + wallTop(q);
    put(s, e, [[a - 0.045, (q) => top(q) - 0.17, 3], [a - 0.045, (q) => top(q) - 0.07, 3], [a - 0.012, () => Y + 0.03, 0.12], [a - 0.012, (q) => top(q) - 0.17, 0.62], [a - 0.02, () => Y + 0.025, 0.34], [a - 3.1, () => Y + 0.025, 0],
      [b + 0.045, (q) => top(q) - 0.17, 3], [b + 0.045, (q) => top(q) - 0.07, 3], [b + 0.05, (q) => sand(q, b + 0.1) + 0.05, 0.40], [b + 3.4, (q) => sand(q, b + 3.4) + 0.05, 0]]);
    s = e;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aux', new THREE.Float32BufferAttribute(aux, 2)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, ctx.mat(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, uniforms: { uHour: light.uHour },
    vertexShader: 'attribute vec2 aux; varying vec3 vR; void main(){ vec4 q = modelViewMatrix * vec4(position, 1.0); vR = vec3(aux, -q.z); gl_Position = projectionMatrix * q; }',
    fragmentShader: `varying vec3 vR; uniform vec4 uHour; void main(){
      float h = vR.x / 260.0 - uHour.w * 0.022; vec3 c = 0.5 + 0.5 * cos(6.2832 * (h + vec3(0.02, 0.36, 0.64))); c = mix(vec3(dot(c, vec3(0.333))), c, 1.45); c = max(c, vec3(0.0)); c *= c;
      float core = step(1.0, vR.y), k = core > 0.5 ? 1.0 : vR.y * vR.y;
      gl_FragColor = vec4((c * mix(1.0, ${ctx.hi ? '2.6' : '1.1'}, core) + core * 0.35) * k * uHour.z * exp(-max(vR.z, 0.0) * 0.0011) * ${ctx.hi ? '1.25' : '0.8'}, 1.0); }`,
  })));
  m.position.set(ox, 0, oz); m.userData.noShadow = true; ctx.group.add(m); return m;
}
