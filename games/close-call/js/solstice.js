// The Solstice R's cabin. Its shape comes from Blender (art/solstice_cabin.py); what moves or lights up is added here.
// The numbers at the top are the same ones the model was built round.
import * as THREE from 'three';
import { screenPlane } from './cabin-kit.js';
import { DIALS_PX, TABLET_PX, drawTablet } from './solstice-screens.js';
import { studioModel, studioReady } from './studio.js';

const PI = Math.PI, EX = 0.394;
const POD = { at: [EX, 0.914, 0.592], size: [0.300, 0.136], yaw: 0, rake: 0.34 }, TABLET = { at: [-0.030, 0.826, 0.560], size: [0.196, 0.245], yaw: -0.24, rake: 0.30 };
const R = 0.168, TUBE = 0.018, SQUARE = 2.8, FLAT = 0.77;

/** Where the rim is, at an angle from the top (the hands and the shift lights are placed with this). */
function rimOut(th) {
  const s = Math.sin(th), c = Math.cos(th), k = (Math.abs(s) ** SQUARE + Math.abs(c) ** SQUARE) ** (-1 / SQUARE);
  return [R * s * k, Math.max(R * c * k, -R * FLAT), 0];
}

export const solsticeReady = () => studioReady('solstice');

export function solsticeCabin(group, mats, pivot, hi) {
  const M = studioModel('solstice'), q = hi ? 'high' : 'low';
  // cockpit.js frees a cabin's geometry with the cabin, so each one gets its own handle on the shared numbers
  const own = (g) => { const c = new THREE.BufferGeometry(); for (const k in g.attributes) c.setAttribute(k, g.attributes[k]); c.setIndex(g.index); return c; };
  const add = (parent, name) => { for (const slot of M.slots(q, name)) parent.add(new THREE.Mesh(own(M.mesh(q, name, slot)), mats[slot === 'gloss' ? 'trim' : slot])); };
  add(group, 'cabin');
  const screen = (at, px) => {
    const s = screenPlane(...at.size, ...px, hi);
    s.mesh.rotation.set(-at.rake, PI + at.yaw, 0, 'YXZ'); s.mesh.position.set(...at.at); s.mesh.userData.own = true;
    s.mesh.translateZ(0.0012); group.add(s.mesh);
    return s;
  };
  const cluster = screen(POD, DIALS_PX), tablet = screen(TABLET, TABLET_PX);
  drawTablet(tablet.g);
  const spin = new THREE.Group(); add(spin, 'wheel'); pivot.add(spin);
  const paddles = ['down', 'up'].map((name, i) => { const g = new THREE.Group(); add(g, name); g.position.set(i ? 0.112 : -0.112, 0, -0.05); pivot.add(g); return g; });
  const leds = [], bar = new THREE.BoxGeometry(0.0098, 0.0052, 0.003);
  for (let i = 0; i < 9; i++) {
    const t = (i - 4) * 0.098, [x, y] = rimOut(t), mat = new THREE.MeshBasicMaterial({ color: 0x16181d }), m = new THREE.Mesh(i ? bar.clone() : bar, mat);
    m.userData.own = true; m.position.set(x * 0.872, y - TUBE - 0.0085 - Math.abs(t) * 0.003, 0.0058); m.rotation.z = -t * 0.4; spin.add(m); leds.push(mat);
  }
  return { cluster, clusterAt: new THREE.Vector3(...POD.at), telemetry: (s) => { drawTablet(tablet.g, s); tablet.tex.needsUpdate = true; }, spin, paddles, leds, rimAt: (th, o) => o.set(...rimOut(th)) };
}
