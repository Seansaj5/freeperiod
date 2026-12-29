// What speed does to the picture (Settings, "Speed effects"): the outer edges smear a little, the view opens up slowly, and the
// camera hums by a few millimetres. Nothing is ever drawn over the road ahead, and switched off nothing of it is left.
import * as THREE from 'three';
import { clamp, damp } from './util.js';

/** For film.js. x, y: the point of the picture we drive towards. z: how strong, 0 .. 1. */
export const uRush = { value: new THREE.Vector4(0.5, 0.5, 0, 0) };

/** GLSL: rush(c) gives the finished colour c of this pixel back, smeared towards the edges. Needs vUv and look(vec2), which reads the picture. The middle costs one comparison. */
export const RUSH = /* glsl */ `
uniform vec4 uRush;
vec3 rush(vec3 c) {
  float k = uRush.z * smoothstep(0.62, 1.08, length((vUv - 0.5) * vec2(2.0, 0.7))); // nothing within an oval that holds the road, the traffic and our own car
  if (k < 0.01) return c;
  vec2 hop = (uRush.xy - vUv) * k * 0.006; // towards the middle: never past the edge of the picture
  vec2 at = vUv + hop * (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5);
  for (int i = 0; i < 5; i++) c += look(at += hop);
  return c / 6.0;
}`;

const V = new THREE.Vector3();

export class Rush {
  constructor() { this.on = true; this.k = 0; this.t = 0; }

  /** How far the view opens: 0 at town speed .. 1 at 320 km/h, a little more on nitro. */
  wide(kmh, boosting) { return this.on ? clamp((kmh - 60) / 260, 0, 1) + (boosting ? 0.25 : 0) : 0; }

  /** Every frame, once the camera stands where it should. outside: false from the driver's seat (the edges are the cabin there) and when not driving. */
  update(dt, camera, vel, kmh, boosting, driving, outside) {
    const want = this.on && driving ? clamp((kmh - 150) / 190, 0, 1) ** 1.3 * 0.85 + (boosting && kmh > 60 ? 0.15 : 0) : 0;
    this.k = this.on ? damp(this.k, want, 2.2, dt) : 0; if (this.k < 0.002) this.k = 0;
    const u = uRush.value; u.z = 0;
    if (!this.k) return;
    this.t = (this.t + dt) % 600; // soft and slow, not a new jolt every frame
    camera.position.y += (Math.sin(this.t * 31) + Math.sin(this.t * 47.3 + 1)) * 0.0016 * this.k;
    if (!outside) return;
    camera.updateMatrixWorld(); V.copy(vel).setLength(400).add(camera.position).project(camera);
    if (V.z < 1 && Math.abs(V.x) < 0.8 && Math.abs(V.y) < 0.8) { u.x = V.x * 0.5 + 0.5; u.y = V.y * 0.5 + 0.5; u.z = this.k; }
  }
}
