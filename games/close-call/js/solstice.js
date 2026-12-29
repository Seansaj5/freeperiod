// The Solstice R's cabin. Its shape comes from Blender (art/solstice_cabin.py); what moves or lights up is added here.
// The numbers at the top are the same ones the model was built round.
// The driver's display is a group of its own: on nitro and in the sport setting a motor folds it flat, and its top edge, now facing you, shows gear, revs and speed.
import * as THREE from 'three';
import DIALS from './dials/solstice.js';
import { mount } from './dials/kit.js';
import { carLookEnv } from './models.js';
import { studioModel, studioReady } from './studio.js';

const PI = Math.PI, EX = 0.394;
const POD = [EX, 0.915, 0.598], PIVOT = [EX, 0.924, 0.629], RAKE = 0.36, FLAT_AT = 1.50; // the middle of the glass, the axle, how it leans, how far it folds
const FACE = [0.262, 0.098], STRIP = { size: [0.200, 0.0216], y: 0.0599, z: -0.01825 };
const CUT = [[-0.1325, -0.0500], [0.1325, -0.0500], [0.1312, 0.0060], [0.0970, 0.0455], [0.0850, 0.0500], [-0.0850, 0.0500], [-0.0970, 0.0455], [-0.1312, 0.0060]]; // the opening in its hood
const CENTRE = { show: 'centre', at: [-0.012, 0.748, 0.545], size: [0.118, 0.178], yaw: -0.28, rake: 0.30 };
const LAMPS = [['lampsL', 1], ['lampsR', -1]].map(([show, s]) => ({ show, at: [EX + s * 0.1130, 0.8341, 0.6069], size: [0.0600, 0.0200], rake: 0.337 }));
const R = 0.168, FLAT = 0.80;

/** Where the rim is, at an angle from the top (the hands are placed with this; rim_out in the model). */
function rimOut(th) {
  const s = Math.sin(th), c = Math.cos(th), p = 2 + 0.55 * Math.max(0, -c) ** 0.8, k = (Math.abs(s) ** p + Math.abs(c) ** p) ** (-1 / p), y = R * c * k, f = -R * FLAT, w = 0.012, u = (y - f) / w;
  return [R * s * k, u > 1 ? y : f + w * Math.max(0, u + 1) ** 2 / 4, 0];
}

export const solsticeReady = () => studioReady('solstice');

export function solsticeCabin(group, mats, pivot, hi, look = null, mirror = null) {
  const M = studioModel('solstice'), q = hi ? 'high' : 'low';
  // piano black and the tinted panes in the doors' roof halves. cockpit.js frees all of mats with the cabin
  mats.gloss = hi ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.14, metalness: 0.15, envMap: carLookEnv(), envMapIntensity: 0.7 }) : new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x3a3e46 });
  mats.tint = new THREE.MeshBasicMaterial({ color: 0x0c1016, transparent: true, opacity: 0.42, depthWrite: false });
  const material = (slot) => mats[{ paint: 'gloss', glass: 'tint', lens: 'tint', head: 'glow', tail: 'glow' }[slot] ?? slot];
  // cockpit.js frees a cabin's geometry with the cabin, so each one gets its own handle on the shared numbers
  const own = (g) => { const c = new THREE.BufferGeometry(); for (const k in g.attributes) c.setAttribute(k, g.attributes[k]); c.setIndex(g.index); return c; };
  const add = (parent, name) => { for (const slot of M.slots(q, name)) parent.add(new THREE.Mesh(own(M.mesh(q, name, slot)), material(slot))); return parent; };
  add(group, 'cabin');
  const spin = add(new THREE.Group(), 'wheel'); pivot.add(spin);
  const paddles = ['down', 'up'].map((name, i) => { const g = add(new THREE.Group(), name); g.position.set(i ? 0.112 : -0.112, 0, -0.05); spin.add(g); return g; });
  // the display, about its axle: x to the driver's right, y up, z towards the driver
  const fold = add(new THREE.Group(), 'fold'), pose = (a) => fold.rotation.set(a - RAKE, PI, 0, 'YXZ'); fold.position.set(...PIVOT); pose(0); group.add(fold);
  const dy = PIVOT[1] - POD[1], dz = POD[2] - PIVOT[2], C = Math.cos(RAKE), S = Math.sin(RAKE), axle = [dy * C - dz * S, dy * S + dz * C]; // the axle seen from the middle of the glass
  const dials = mount(DIALS, { planes: [{ at: [0, -axle[0], -axle[1]], size: FACE, yaw: -PI, crop: DIALS.crops.face }, { at: [0, STRIP.y - axle[0], STRIP.z - axle[1]], size: STRIP.size, yaw: -PI, rake: PI / 2, crop: DIALS.crops.strip }], group: fold, mats, hi, R: look, spin });
  const rest = mount({ px: [2, 2], face() {}, screens: DIALS.screens }, { planes: [], screens: [CENTRE, ...LAMPS], group, mats, hi, R: look, mirror });
  { // the glass has the shape of its hood's opening, or its corners would stick out behind
    const glass = fold.children.find((m) => m.userData.own && m.material?.map), g = new THREE.ShapeGeometry(new THREE.Shape(CUT.map(([x, y]) => new THREE.Vector2(x, y)))), p = g.attributes.position, uv = g.attributes.uv, [l, b, r, t] = DIALS.crops.face;
    for (let i = 0; i < p.count; i++) uv.setXY(i, l + (r - l) * Math.min(1, Math.max(0, p.getX(i) / FACE[0] + 0.5)), b + (t - b) * Math.min(1, Math.max(0.002, p.getY(i) / FACE[1] + 0.5)));
    glass.geometry.dispose(); glass.geometry = g;
  }
  let way = 0, wait = 0, first = true; // way: 0 up .. 1 flat, a second from end to end; it stays flat a moment longer, so that a tap on the nitro does not make it nod
  const live = (s, dt) => {
    const want = s.boost || s.sport; wait = want ? 0.7 : Math.max(0, wait - dt); const to = want || wait > 0 ? 1 : 0;
    if (first && s.sport) way = 1; first = false;
    way += Math.max(-dt, Math.min(dt, to - way)); s.fold = way; pose(FLAT_AT * way * way * way * (way * (way * 6 - 15) + 10)); dials.live(s, dt); rest.live?.(s, dt);
  };
  return { light: 2.3, cluster: { draw: (s) => { s.fold = way; dials.cluster.draw(s); } }, telemetry: rest.telemetry, paced: true, slow: true, live, clusterAt: new THREE.Vector3(...POD), spin, paddles, leds: [], rimAt: (th, o) => o.set(...rimOut(th)) }; // leds: the real wheel has no lamps
}
