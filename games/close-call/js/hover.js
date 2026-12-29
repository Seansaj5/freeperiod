// What a flying car shows (Tempo 88): the wheels swing out and fold flat under the car with their outer faces down, each with a ring
// of light beneath it, and the soft shadow under the car stays on the road and fades.
import * as THREE from 'three';
import { clamp, smooth } from './util.js';

let ring;
/** A glowing ring with a bright middle, as a picture. */
function ringTexture() {
  if (ring || typeof document === 'undefined') return ring;
  const c = document.createElement('canvas'), x = (c.width = c.height = 128, c.getContext('2d')), g = x.createRadialGradient(64, 64, 2, 64, 64, 64);
  for (const [at, col] of [[0, 'rgba(255,250,235,0.95)'], [0.2, 'rgba(255,214,140,0.55)'], [0.46, 'rgba(255,150,50,0.28)'], [0.62, 'rgba(255,206,120,0.95)'], [0.74, 'rgba(255,120,30,0.45)'], [1, 'rgba(255,90,10,0)']]) g.addColorStop(at, col);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); ring = new THREE.CanvasTexture(c); return ring;
}

let soft = null;
/** The car's shadow from the air: soft all round, worked out here because Safari cannot blur a canvas (on the ground the car hides that). */
function softShadow() {
  if (soft) return soft;
  const c = document.createElement('canvas'), w = c.width = 64, h = c.height = 96, x = c.getContext('2d'), im = x.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = Math.max(0, Math.abs(i + 0.5 - w / 2) - 14), v = Math.max(0, Math.abs(j + 0.5 - h / 2) - 28), k = clamp(1 - Math.hypot(u, v) / 17, 0, 1);
    im.data[(j * w + i) * 4 + 3] = 205 * k * k * (3 - 2 * k);
  }
  x.putImageData(im, 0, 0);
  return soft = new THREE.CanvasTexture(c);
}

export class Hover {
  /** group: the car. wheels: [{ pivot, front }] as built. r: their radius; floor: how high the underside is; shadow: the soft one. */
  constructor(group, wheels, r, floor, shadow) {
    this.wheels = wheels.map((w) => ({ w, x: w.pivot.position.x, y: w.pivot.position.y, side: Math.sign(w.pivot.position.x) })); this.shadow = shadow; this.dark = shadow.material.opacity; this.map = shadow.material.map; this.at = shadow.position.y; this.flatY = floor - 0.14; this.fold = 0;
    this.mat = new THREE.MeshBasicMaterial({ map: ringTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    this.geo = new THREE.PlaneGeometry(r * 3, r * 3);
    this.rings = this.wheels.map(({ x, side, w }) => { const m = new THREE.Mesh(this.geo, this.mat); m.rotation.x = -Math.PI / 2; m.position.set(x + side * 0.1, this.flatY - 0.17, w.pivot.position.z); m.visible = false; group.add(m); return m; });
  }
  /** fold: 0 on the road .. 1 flat; alt: metres above the road; power: 0 gliding .. 1 nitro; t: seconds. */
  set(fold, alt, power, t) {
    if (fold === 0 && alt === 0 && this.fold === 0) return;
    this.fold = fold; const out = smooth(0, 0.6, fold), turn = smooth(0.2, 1, fold);
    for (const { w, x, y, side } of this.wheels) { w.pivot.position.x = x + side * 0.1 * out; w.pivot.position.y = y + (this.flatY - y) * out; w.pivot.rotation.z = -side * turn * Math.PI / 2; if (w.front) w.pivot.rotation.y *= 1 - out; }
    const glow = smooth(0.55, 1, fold) * (0.42 + 0.5 * power + 0.08 * Math.sin(t * 41) * Math.sin(t * 23)); this.mat.opacity = glow; for (const m of this.rings) m.visible = glow > 0.01;
    this.shadow.material.map = alt > 0.15 ? softShadow() : this.map;
    this.shadow.position.y = this.at - alt; this.shadow.material.opacity = this.dark * (1 - clamp(alt / 7, 0, 1)); this.shadow.visible = alt < 7;
  }
  dispose() { this.mat.dispose(); this.geo.dispose(); }
}
