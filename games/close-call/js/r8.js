// The R8's cabin. Its shape comes from Blender (art/r8_dash.py, art/r8_trim.py); what moves or lights up is added here.
// The numbers at the top are those of art/r8_spec.py, which the model was built round.
import * as THREE from 'three';
import { screenPlane } from './cabin-kit.js';
import { carLookEnv } from './models.js';
import { CLIMATE_PX, DIALS_PX, drawClimate } from './r8-screens.js';
import { Finest, studioBest, studioModel, studioReady } from './studio.js';

const PI = Math.PI, EX = 0.362;
const DIALS = { at: [EX, 0.896, 0.527], size: [0.292, 0.118], yaw: 0, rake: 0.34 }, CLIMATE = [1, 0, -1].map((i) => ({ at: [-0.030 + i * 0.082, 0.742, 0.500], yaw: -0.10, rake: 0.34 })), FACE = 0.0180; // from the driver's side
const R = 0.174, TUBE = 0.0168, SQUARE = 2.5, FLAT = 0.77;

/** Where the rim is, at an angle from the top (the hands and the shift lights are placed with this). */
function rimOut(th) {
  const s = Math.sin(th), c = Math.cos(th), k = (Math.abs(s) ** SQUARE + Math.abs(c) ** SQUARE) ** (-1 / SQUARE);
  return [R * s * k, Math.max(R * c * k, -R * FLAT), 0];
}

export const r8Ready = () => studioReady('r8');
export const r8Mirror = () => studioModel('r8').mirror ?? null; // the edge of the left door mirror's glass

export function r8Cabin(group, mats, pivot, hi) {
  const M = studioModel('r8'), q = hi ? 'high' : 'low', plain = [];
  // two more materials: piano black, and the clear covers of lamps. cockpit.js frees all of mats with the cabin
  mats.gloss = hi ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.14, metalness: 0.15, envMap: carLookEnv(), envMapIntensity: 0.7 }) : new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x3a3e46 });
  mats.lens = hi ? new THREE.MeshStandardMaterial({ color: 0xdfe9f4, roughness: 0.06, metalness: 0.1, envMap: carLookEnv(), envMapIntensity: 1.2, transparent: true, opacity: 0.16, depthWrite: false }) : new THREE.MeshLambertMaterial({ color: 0xb9c6d4, transparent: true, opacity: 0.16, depthWrite: false });
  const material = (slot) => mats[{ paint: 'gloss', glass: 'lens', head: 'glow', tail: 'glow' }[slot] ?? slot];
  // cockpit.js frees a cabin's geometry with the cabin, so each one gets its own handle on the shared numbers
  const own = (g) => { const c = new THREE.BufferGeometry(); for (const k in g.attributes) c.setAttribute(k, g.attributes[k]); c.setIndex(g.index); return c; };
  const add = (parent, name) => { for (const slot of M.slots(q, name)) { const m = new THREE.Mesh(own(M.mesh(q, name, slot)), material(slot)); parent.add(m); plain.push(m); } };
  add(group, 'cabin');
  { // between the top of each door's lining and the body's shoulder one would look down at the road
    const g = new THREE.BufferGeometry(), P = [], C = [], I = [];
    for (const s of [1, -1]) for (const z of [-0.5, 0.93]) for (const [x, y] of [[0.784, 0.809], [0.846, 0.805]]) { P.push(s * x, y, z); C.push(0.006, 0.0065, 0.008); }
    for (const o of [0, 4]) I.push(...(o ? [4, 5, 6, 5, 7, 6] : [0, 2, 1, 1, 2, 3]));
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    group.add(new THREE.Mesh(g, mats.soft));
  }
  const screen = ({ at, yaw, rake }, size, px) => {
    const s = screenPlane(...size, ...px, hi);
    s.mesh.rotation.set(-rake, PI + yaw, 0, 'YXZ'); s.mesh.position.set(...at); s.mesh.userData.own = true;
    s.mesh.translateZ(0.0012); group.add(s.mesh);
    return s;
  };
  const cluster = screen(DIALS, DIALS.size, DIALS_PX.map((v) => (hi ? v : v / 2))); cluster.tex.anisotropy = hi ? 8 : 4;
  CLIMATE.forEach((c, i) => { const n = hi ? CLIMATE_PX : CLIMATE_PX / 2, s = screen(c, [1, 1], [n, n]); s.mesh.geometry.dispose(); s.mesh.geometry = new THREE.CircleGeometry(FACE, 48); drawClimate(s.g, n, i); });
  const spin = new THREE.Group(); add(spin, 'wheel'); pivot.add(spin);
  const paddles = ['down', 'up'].map((name, i) => { const g = new THREE.Group(); add(g, name); g.position.set(i ? 0.112 : -0.112, 0, -0.05); pivot.add(g); return g; });
  const leds = [], bar = new THREE.BoxGeometry(0.0098, 0.0052, 0.003);
  for (let i = 0; i < 9; i++) {
    const t = (i - 4) * 0.094, [x, y] = rimOut(t), mat = new THREE.MeshBasicMaterial({ color: 0x16181d }), m = new THREE.Mesh(i ? bar.clone() : bar, mat);
    m.userData.own = true; m.position.set(x * 0.872, y - TUBE - 0.0085 - Math.abs(t) * 0.003, 0.0058); m.rotation.z = -t * 0.4; spin.add(m); leds.push(mat);
  }
  // the finest version (the two top settings), once it is here and you have sat for a moment
  let finest = null;
  const refine = (want = true) => { if (!finest && studioBest('r8')) finest = new Finest(studioBest('r8'), [['cabin', group], ['wheel', spin], ['down', paddles[0]], ['up', paddles[1]]], material, plain); finest?.update(want); return finest; };
  return { light: 2.4, lift: 0.02, cluster, clusterAt: new THREE.Vector3(...DIALS.at), telemetry: null, spin, paddles, leds, rimAt: (th, o) => o.set(...rimOut(th)), refine: hi ? refine : null };
}
