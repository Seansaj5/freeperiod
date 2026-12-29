// The R8's cabin. Its shape comes from Blender (art/r8_dash.py, art/r8_trim.py); what moves or lights up is added here.
// The numbers at the top are those of art/r8_spec.py, which the model was built round.
import * as THREE from 'three';
import DIALS from './dials/r8.js';
import { mount } from './dials/kit.js';
import { carLookEnv } from './models.js';
import { Finest, studioBest, studioModel, studioReady } from './studio.js';

const CLIMATE = [1, 0, -1].map((i, k) => ({ show: ['fan', 'warmth', 'air'][k], at: [-0.030 + i * 0.082, 0.742, 0.500], size: [0.0360, 0.0360], yaw: -0.10, rake: 0.34, round: true })); // from the driver's side
const R = 0.174, SQUARE = 2.2, FLAT = 0.87, RISE = 0.008; // the rim: its middle line, how square it is, its flat foot, and how far its middle lies above the hub's

/** Where the rim is, at an angle from the top (the hands are placed with this). */
function rimOut(th) {
  const s = Math.sin(th), c = Math.cos(th), k = (Math.abs(s) ** SQUARE + Math.abs(c) ** SQUARE) ** (-1 / SQUARE);
  return [R * s * k, Math.max(R * c * k, -R * FLAT) + RISE, 0];
}

export const r8Ready = () => studioReady('r8');
export const r8Mirror = () => studioModel('r8').mirror ?? null; // the edge of the left door mirror's glass

export function r8Cabin(group, mats, pivot, hi, look = null, mirror = null) {
  const M = studioModel('r8'), q = hi ? 'high' : 'low', plain = [];
  // two more materials: piano black, and the clear covers of lamps. cockpit.js frees all of mats with the cabin
  mats.gloss = hi ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.14, metalness: 0.15, envMap: carLookEnv(), envMapIntensity: 0.7 }) : new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x3a3e46 });
  mats.lens = hi ? new THREE.MeshStandardMaterial({ color: 0xdfe9f4, roughness: 0.06, metalness: 0.1, envMap: carLookEnv(), envMapIntensity: 1.2, transparent: true, opacity: 0.16, depthWrite: false }) : new THREE.MeshLambertMaterial({ color: 0xb9c6d4, transparent: true, opacity: 0.16, depthWrite: false });
  mats.carbon.color.setRGB(1, 0.95, 0.80); if (hi) mats.carbon.envMapIntensity = 0.55; // the weave looks blue under this sky
  // smooth black leather with a little sheen: its holes are modelled where the real car has them, so the dotted picture of the other cars goes
  mats.leather.map = null; if (hi) Object.assign(mats.leather, { bumpMap: mats.soft.bumpMap, bumpScale: 0.006, roughness: 0.5, envMapIntensity: 0.24 });
  else for (const k of ['leather', 'soft']) mats[k].color.setScalar(1.4); // no sheen on the low setting: lighter instead, or its shapes drown in black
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
  const spin = new THREE.Group(); add(spin, 'wheel'); pivot.add(spin);
  const paddles = ['down', 'up'].map((name, i) => { const g = new THREE.Group(); add(g, name); g.position.set(i ? 0.112 : -0.112, 0, -0.05); spin.add(g); return g; }); // they turn with the wheel, as in the real car
  const dials = mount(DIALS, { planes: [DIALS.place], screens: CLIMATE, group, mats, hi, R: look, mirror, spin });
  // the finest version (the two top settings), once it is here and you have sat for a moment
  let finest = null;
  const refine = (want = true) => { if (!finest && studioBest('r8')) finest = new Finest(studioBest('r8'), [['cabin', group], ['wheel', spin], ['down', paddles[0]], ['up', paddles[1]]], material, plain); finest?.update(want); return finest; };
  return { light: 3.2, lift: 0.03, ...dials, clusterAt: new THREE.Vector3(...DIALS.place.at), spin, paddles, leds: [], rimAt: (th, o) => o.set(...rimOut(th)), refine: hi ? refine : null }; // leds: the real car has no lamps in its rim, its rev counter flashes
}
