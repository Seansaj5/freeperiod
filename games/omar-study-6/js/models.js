// Everything that moves: people, guns, cars, the police helicopter, plus the small street props.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { carGeometry, buildCar, lightMaterial, TRAFFIC, mergeParts, PAINT, GLASS, TRIM, METAL, carLookEnv, carLookHi, envMat } from './carmodels.js';
import { CARS } from './carbodies.js';
import { VEHICLES, CAR_COLORS, VK } from '../shared/rules.js';

// ---------------------------------------------------------------- helpers
const mats = new Map();
export function flat(hex, o = {}) {
  const k = hex + '|' + (o.e || 0) + '|' + (o.basic ? 1 : 0);
  let m = mats.get(k);
  if (!m) { m = o.basic ? new THREE.MeshBasicMaterial({ color: hex }) : new THREE.MeshLambertMaterial({ color: hex, emissive: o.e || 0 }); mats.set(k, m); }
  return m;
}
/** Paints a whole geometry one colour (for merging into a single vertex-coloured mesh). */
export function tint(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
  return g;
}
const at = (geo, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)); return geo.clone().applyMatrix4(m); };
export const box = (w, h, d, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => tint(at(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz), hex);
export const vmat = () => (mats.get('vc') || (mats.set('vc', new THREE.MeshLambertMaterial({ vertexColors: true })), mats.get('vc')));

// ---------------------------------------------------------------- people (built in people.js)
export { makePerson, dropPerson, pose, setGun, gunMesh, lookFor, outfitLook, muzzleWorld, GUN_LEN } from './people.js';

// ---------------------------------------------------------------- cars
const bodyOf = (K) => (K.body[0] === 't' ? TRAFFIC[K.body.slice(2)] : CARS.find((c) => c.id === K.body.slice(2)).body);
const lite = new Map(), paintMats = new Map();
let restMat = null, glassMat = null, liteLight = null, charMat = null, lampR = null, lampB = null, lampOff = null, blobMat = null;
function paintMat(hex) {
  let m = paintMats.get(hex);
  if (!m) { m = carLookHi() ? envMat(new THREE.MeshStandardMaterial({ color: hex, vertexColors: true, metalness: 0.45, roughness: 0.36, envMap: carLookEnv(), envMapIntensity: 1.1 })) : new THREE.MeshLambertMaterial({ color: hex, vertexColors: true }); paintMats.set(hex, m); }
  return m;
}
function liteGeo(kind) {
  let g = lite.get(kind);
  if (!g) {
    const c = carGeometry(bodyOf(VEHICLES[kind]), { detail: false, bakeWheels: true });
    // with reflections on, the glass is its own mesh so it can mirror the sky; otherwise it rides with the trim
    const hi = carLookHi();
    g = { paint: c.parts[PAINT], glass: hi ? c.parts[GLASS] : null, rest: mergeParts(hi ? [c.parts[TRIM], c.parts[METAL]] : [c.parts[GLASS], c.parts[TRIM], c.parts[METAL]]), lights: mergeParts([c.head, c.tail]), roofH: c.roofH, hl: c.hl, hw: c.hw };
    lite.set(kind, g);
  }
  return g;
}
const paintHex = (kind, col) => (VEHICLES[kind].fixed !== undefined ? VEHICLES[kind].fixed : CAR_COLORS[col] ?? 0x8b9099);
function shared() {
  if (restMat) return;
  restMat = carLookHi() ? envMat(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.3, envMap: carLookEnv(), envMapIntensity: 1.1 })) : new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0c1016 });
  glassMat = carLookHi() ? envMat(new THREE.MeshStandardMaterial({ color: 0xa09c98, metalness: 1, roughness: 0.07, envMap: carLookEnv(), envMapIntensity: 0.55 })) : null;
  liteLight = lightMaterial(carLookHi() ? 1.5 : 1); charMat = new THREE.MeshLambertMaterial({ color: 0x1a1512 });
  lampR = new THREE.MeshBasicMaterial({ color: 0xff2a2a }); lampB = new THREE.MeshBasicMaterial({ color: 0x2a6bff }); lampOff = new THREE.MeshLambertMaterial({ color: 0x3a3f4a });
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 4, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,0.8)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  blobMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
}
const LAMP = new THREE.BoxGeometry(0.34, 0.12, 0.26), BLOB = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

/** One car on screen. It starts as a light model and becomes the detailed one (spinning, steering wheels) when a player drives it. */
export class CarView {
  constructor(kind, col) { shared(); this.kind = kind; this.col = col; this.g = new THREE.Group(); this.inner = new THREE.Group(); this.g.add(this.inner); this.detail = null; this.wreck = false; this.lamps = null; this.build(); }
  build() {
    const K = VEHICLES[this.kind], G = liteGeo(this.kind);
    this.paint = new THREE.Mesh(G.paint, paintMat(paintHex(this.kind, this.col)));
    this.rest = new THREE.Mesh(G.rest, restMat); this.lights = new THREE.Mesh(G.lights, liteLight);
    this.liteG = new THREE.Group(); this.liteG.add(this.paint, this.rest, this.lights);
    this.glass = G.glass ? new THREE.Mesh(G.glass, glassMat) : null; if (this.glass) this.liteG.add(this.glass);
    const blob = new THREE.Mesh(BLOB, blobMat); blob.scale.set(K.W + 0.8, 1, K.L + 1); blob.position.y = 0.03; this.liteG.add(blob);
    this.inner.add(this.liteG);
    for (const m of [this.paint, this.rest]) m.castShadow = true;
    if (this.kind === VK.cop || this.kind === VK.riot) {
      const y = G.roofH + (this.kind === VK.riot ? 0.1 : 0.12);
      this.lamps = [new THREE.Mesh(LAMP, lampOff), new THREE.Mesh(LAMP, lampOff)];
      this.lamps[0].position.set(0.3, y, this.kind === VK.riot ? 1 : -0.1); this.lamps[1].position.set(-0.3, y, this.kind === VK.riot ? 1 : -0.1);
      this.inner.add(...this.lamps);
    }
  }
  setColor(col) { if (col === this.col) return; this.col = col; const hex = paintHex(this.kind, col); if (!this.wreck) this.paint.material = paintMat(hex); if (this.detail) this.detail.userData.setPaint(hex); }
  setDetail(on) {
    if (!!this.detail === on || this.wreck) return;
    if (on) { const K = VEHICLES[this.kind]; this.detail = buildCar({ body: bodyOf(K), color: paintHex(this.kind, this.col) }, paintHex(this.kind, this.col)); this.detail.traverse((o) => { if (o.isMesh && o.material.color && !o.material.transparent) o.castShadow = true; }); this.inner.add(this.detail); this.liteG.visible = false; }
    else { this.inner.remove(this.detail); this.detail.userData.dispose(); this.detail = null; this.liteG.visible = true; }
  }
  setWreck() { if (this.wreck) return; this.setDetail(false); this.wreck = true; this.paint.material = charMat; this.rest.material = charMat; if (this.glass) this.glass.material = charMat; this.lights.visible = false; if (this.lamps) for (const l of this.lamps) l.material = lampOff; this.inner.rotation.z = 0.06; }
  /** siren: flash the roof lamps. t = time in seconds. */
  tick(dt, sp, steer, siren, brake, t) {
    if (this.detail) { this.detail.userData.spin(dt, sp, steer); this.detail.userData.setBrake(brake); }
    if (this.lamps && !this.wreck) { const a = siren && Math.floor(t * 5) % 2 === 0, b = siren && !a; this.lamps[0].material = a ? lampR : lampOff; this.lamps[1].material = b ? lampB : lampOff; }
  }
  dispose() { if (this.detail) this.detail.userData.dispose(); }
}

export function makeHeli() {
  const g = new THREE.Group(), dark = 0x1b2230;
  const hull = mergeGeometries([
    tint(at(new THREE.CapsuleGeometry(0.9, 1.9, 4, 12), 0, 0, 0.3, Math.PI / 2, 0, 0, 1, 1, 1.05), dark), box(0.26, 0.3, 3.4, dark, 0, 0.35, -2.9), box(0.08, 1.0, 0.5, dark, 0, 0.8, -4.4),
    box(0.1, 0.1, 2.8, 0x8b9099, 0.75, -1.15, 0.2), box(0.1, 0.1, 2.8, 0x8b9099, -0.75, -1.15, 0.2), box(0.07, 0.4, 0.07, 0x8b9099, 0.75, -0.95, 0.9), box(0.07, 0.4, 0.07, 0x8b9099, -0.75, -0.95, 0.9), box(0.07, 0.4, 0.07, 0x8b9099, 0.75, -0.95, -0.5), box(0.07, 0.4, 0.07, 0x8b9099, -0.75, -0.95, -0.5),
    tint(at(new THREE.SphereGeometry(0.8, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), 0, 0.05, 1.05, Math.PI / 2.4), 0x2a4a6a), box(0.2, 0.3, 0.2, 0x8b9099, 0, 1.0, 0.2), box(1.84, 0.12, 0.6, 0xf4f6fa, 0, -0.3, 0.2),
  ]);
  const body = new THREE.Mesh(hull, vmat()); body.castShadow = true; g.add(body);
  const rotor = new THREE.Mesh(mergeGeometries([box(7.4, 0.04, 0.24, 0x16181d), box(0.24, 0.04, 7.4, 0x16181d)]), vmat()); rotor.position.set(0, 1.2, 0.2); g.add(rotor);
  const tail = new THREE.Mesh(box(0.04, 1.3, 0.14, 0x16181d), vmat()); tail.position.set(0.14, 0.9, -4.4); g.add(tail);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(7, 36, 20, 1, true).translate(0, -18, 0), new THREE.MeshBasicMaterial({ color: 0xcfe4ff, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.set(0, -1, 0.6); g.add(beam);
  g.userData = { rotor, tail, beam };
  return g;
}

// ---------------------------------------------------------------- street props (built in props.js)
export { propGeo, UMBRELLA_COLS, CONT_COLS } from './props.js';
