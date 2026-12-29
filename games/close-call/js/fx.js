// Effects: sparks (wall scrapes, crashes, backfires) and the fire from the exhausts (flames.js).
import * as THREE from 'three';
import { Flames } from './flames.js';
import { BURST } from './exhaust.js';
import { radialTexture } from './gfx.js';

const SPARKS = 320;

export class Fx {
  constructor(scene, hi) {
    this.hi = hi;
    // sparks: short line segments from each spark back along its velocity, fading as they cool
    this.carVel = new THREE.Vector3();
    this.floorY = 0; // road height under the player (sparks bounce off it)
    this.pos = new Float32Array(SPARKS * 6);
    this.col = new Float32Array(SPARKS * 6);
    this.vel = new Float32Array(SPARKS * 3);
    this.life = new Float32Array(SPARKS);
    this.tint = new Float32Array(SPARKS * 3);
    this.small = new Uint8Array(SPARKS); // specks from an exhaust: hardly a tail
    this.next = 0;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.sparks = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.sparks.frustumCulled = false;
    scene.add(this.sparks);
    // detail follows the graphics setting; the picture of the weak ones is not HDR, so it is given less to burn out on
    this.fire = new Flames(hi ? (innerWidth * devicePixelRatio > 2600 ? 1 : 2) : 0, hi ? 1 : 0.62);
    this.boostLight = hi ? new THREE.SpotLight(0x55c8ff, 0, 4, 1.22, 1, 1.6) : null; // shines down: a light at the pipe would sit on the paint as a bright dot
    // weak computers have no such light: a glow lies on the road instead
    this.glow = hi ? null : new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.9), new THREE.MeshBasicMaterial({ map: radialTexture('rgba(255,255,255,1)'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    if (this.glow) this.glow.rotation.x = -Math.PI / 2;
    this.wet = 0; // how much the road mirrors, 0 .. 1 (main.js)
    this.smoke = null; // main.js lends its puffs
    this.flare = 0;
  }

  /** Fire behind each exhaust of a car mesh (call after building the car). */
  attachFlames(car) {
    const pipes = car.userData.exhausts, hl = car.userData.hl; this.car = car;
    this.fire.attach(car, pipes);
    if (this.boostLight) { this.boostLight.intensity = 0; this.boostLight.position.set(0, 0.52, -hl - 0.40); this.boostLight.target.position.set(0, 0, -hl - 0.48); car.add(this.boostLight, this.boostLight.target); }
    if (this.glow) { this.glow.position.set(0, 0.04, -hl - 0.55); this.glow.visible = false; car.add(this.glow); }
  }

  /** A burst of n sparks at p (world), thrown along dir with some spread, on top of a base velocity. last: how long they live, against a crash; under 1 they are specks. */
  burst(p, dir, n, speed = 9, base = null, warm = true, last = 1) {
    for (let k = 0; k < n; k++) {
      const i = this.next; this.next = (this.next + 1) % SPARKS;
      const o = i * 6;
      this.pos[o] = this.pos[o + 3] = p.x; this.pos[o + 1] = this.pos[o + 4] = p.y; this.pos[o + 2] = this.pos[o + 5] = p.z;
      const sp = speed * (0.4 + Math.random() * 0.8);
      this.vel[i * 3] = dir.x * sp + (Math.random() - 0.5) * speed * 0.7 + (base ? base.x : 0);
      this.vel[i * 3 + 1] = Math.abs(dir.y) * sp + Math.random() * speed * 0.45;
      this.vel[i * 3 + 2] = dir.z * sp + (Math.random() - 0.5) * speed * 0.7 + (base ? base.z : 0);
      this.life[i] = (0.35 + Math.random() * 0.45) * last; this.small[i] = last < 1 ? 1 : 0;
      const t = i * 3;
      if (warm) { this.tint[t] = 1; this.tint[t + 1] = 0.55 + Math.random() * 0.35; this.tint[t + 2] = 0.15 + Math.random() * 0.2; }
      else { this.tint[t] = 0.6; this.tint[t + 1] = 0.85; this.tint[t + 2] = 1; }
    }
  }

  /**
   * Per frame. kmh: speed; boosting; carVel: world velocity of the player (sparks inherit it);
   * flames shown when boosting. Backfires: see pop().
   */
  update(dt, kmh, boosting, carVel, playing) {
    this.carVel.copy(carVel);
    // sparks
    const k = this.hi ? 2.2 : 1.2;
    for (let i = 0; i < SPARKS; i++) {
      const o = i * 6;
      if (this.life[i] <= 0) { if (this.col[o] || this.col[o + 3]) { this.col.fill(0, o, o + 6); } continue; }
      this.life[i] -= dt;
      const v = i * 3;
      this.vel[v + 1] -= 18 * dt;
      // tail = where it was a moment ago (in the car's frame, so the streaks read at speed)
      this.pos[o + 3] = this.pos[o] - (this.vel[v] - carVel.x * 0.85) * 0.025;
      this.pos[o + 4] = this.pos[o + 1] - this.vel[v + 1] * 0.025;
      this.pos[o + 5] = this.pos[o + 2] - (this.vel[v + 2] - carVel.z * 0.85) * 0.025;
      this.pos[o] += this.vel[v] * dt; this.pos[o + 1] += this.vel[v + 1] * dt; this.pos[o + 2] += this.vel[v + 2] * dt;
      if (this.small[i]) for (let e = 0; e < 3; e++) this.pos[o + 3 + e] = this.pos[o + e] - (this.vel[v + e] - (e === 1 ? 0 : e ? carVel.z : carVel.x)) * 0.009;
      if (this.pos[o + 1] < this.floorY + 0.02) { this.pos[o + 1] = this.floorY + 0.02; this.vel[v + 1] *= -0.35; this.vel[v] *= 0.7; this.vel[v + 2] *= 0.7; }
      const f = Math.min(1, this.life[i] * 2.5) * k;
      for (let e = 0; e < 2; e++) { const q = o + e * 3, w = e ? 0.25 : 1; this.col[q] = this.tint[v] * f * w; this.col[q + 1] = this.tint[v + 1] * f * w; this.col[q + 2] = this.tint[v + 2] * f * w; }
    }
    this.sparks.geometry.attributes.position.needsUpdate = true;
    this.sparks.geometry.attributes.color.needsUpdate = true;

    // fire from the exhausts, and what it lights up
    this.fire.shine = this.wet * 0.3;
    const [f, blue, x] = this.fire.update(dt, boosting && playing, Math.min(1, kmh / 90));
    this.flare = f > this.flare ? f : this.flare + (f - this.flare) * Math.min(1, dt * 45);
    const light = this.boostLight || this.glow;
    if (light) { // a faint short flash on the bumper and the ground, on the side it comes from
      (this.glow ? this.glow.material : light).color.setRGB(1 - 0.82 * blue, 0.40 + 0.14 * blue, 0.10 + 0.90 * blue); light.position.x = x; if (this.boostLight) light.target.position.x = x;
      if (this.boostLight) light.intensity = this.flare < 0.01 ? 0 : this.flare * 0.65 * (1 - 0.65 * Math.min(1, this.wet)); else { light.visible = this.flare > 0.01; light.material.color.g *= 0.6 + 0.4 * blue; light.material.opacity = Math.min(0.2, this.flare * 0.18); }
    }
  }

  /** A pop you can see (exhaust.js). k: 0 a glow in the pipe .. 1 half a metre of fire; side: 1 left, -1 right, 0 both. A spark or a wisp of smoke may follow. */
  pop(k = 0.5, side = 0) {
    const car = this.car, pipes = this.fire.pipes; if (!car || !pipes.length) return;
    const one = Math.floor(Math.random() * 4); let nth = 0; // of two pipes on one side, a small flame picks one
    pipes.forEach((p, i) => {
      if (side && pipes.length > 1 && p.side !== side) return;
      const own = !(side && pipes.length > 2 && k < BURST) || (nth++ + one) % 2 === 0;
      const q = own ? (side ? k : k * (0.72 + Math.random() * 0.28)) : k * 0.3; this.fire.pop(i, q);
      if (!own || Math.random() > 0.15 + q * 0.6) return;
      P.copy(p.mesh.position); P.z -= 0.05; car.localToWorld(P); D.set((Math.random() - 0.5) * 0.4, 0.10, -1).transformDirection(car.matrixWorld);
      V.copy(this.carVel).multiplyScalar(0.87);
      if (Math.random() < 0.5) this.burst(P, D, q < BURST ? 1 : 2 + Math.floor(Math.random() * 2), 1.4 + q * 1.6, V, true, 0.3);
      if (this.smoke && Math.random() < 0.7) { const w = 1 + Math.random() * 2 * q; this.smoke.emit(P.x, P.y, P.z, V.x + D.x * w, 0.25 + Math.random() * 0.4, V.z + D.z * w, 0.28 + Math.random() * 0.25, 0.05, 0.22 + 0.3 * q, SOOT, HAZE, 0.05 + 0.07 * q, 0.8); }
    });
  }
}
const P = new THREE.Vector3(), D = new THREE.Vector3(), V = new THREE.Vector3(), SOOT = [0.16, 0.16, 0.17], HAZE = [0.30, 0.30, 0.31];
