// What hangs on the buildings of downtown (signs, painted walls), and the two things that move: the trains of the people mover
// and the observation wheel.
import * as THREE from 'three';
import { has, model } from '../assets.js';

export const TRACK = 13; // height of the running surface

/**
 * Signs on the models. [side, height, sideways, width, height of the picture, kind]. side: 'z' the street front, 'x' and '-x' the
 * ends, '-z' the back; how far out the wall is there is read from the model. Or a full place: [x, y, z, turn, width, height, kind].
 */
export const SIGNS = {
  fins: [['x', 192, 0, 15, 2.8, 'logo'], ['-x', 192, 0, 15, 2.8, 'logo']], wedge: [['x', 146, 0, 14, 2.6, 'logo'], ['-x', 146, 0, 14, 2.6, 'logo']], brise: [['z', 99, 0, 18, 3.4, 'logo'], ['x', 95, 0, 10, 1.9, 'logo'], ['-x', 95, 0, 10, 1.9, 'logo']], skycourt: [['z', 79, 10, 15, 2.8, 'logo'], ['x', 74, 0, 9, 1.7, 'logo'], ['-x', 74, 0, 9, 1.7, 'logo']],
  needle: [['z', 21, 0, 16, 3, 'logo']], pyramid: [['z', 17, 0, 15, 2.8, 'logo']], prisma: [['z', 19, 0, 15, 2.8, 'logo']], exo: [['z', 20, 0, 13, 2.4, 'logo']], bands: [['z', 19, 0, 15, 2.8, 'logo']], twin: [['z', 19, -9, 12, 2.3, 'logo']], site: [[0, 4.2, 20.6, 0, 12, 6, 'board']],
  bank: [['z', 17.6, 0, 17, 2.1, 'logo']], loft: [['-x', 13, 0, 17, 9, 'mural']], gallery: [[-6, 9.2, 7.75, 0, 9, 1.7, 'logo']], garage: [['z', 23, 0, 14, 2.6, 'logo']], deco: [[0, 7.4, 13.0, 0, 11, 2.1, 'logo']],
  rowa: [['x', 6.2, -4.5, 17, 7.6, 'mural'], ['-x', 5.6, -4.5, 17, 7.2, 'mural']], rowb: [['x', 7.4, -4.5, 17, 8.4, 'mural'], ['-x', 4.2, -4.5, 17, 5.4, 'mural']], theatre: [[0.56, 17.2, 11.75, Math.PI / 2, 2.5, 8.8, 'blade'], [-0.56, 17.2, 11.75, -Math.PI / 2, 2.5, 8.8, 'blade']],
  shed: [['z', 3.65, 0.8, 26, 6.3, 'mural'], ['x', 3.7, -2, 24, 6, 'mural'], ['-x', 3.7, -2, 24, 6, 'mural']], vault: [['z', 2.95, -2, 14.8, 5, 'mural'], ['x', 3.1, -2, 25, 5.4, 'mural'], ['-x', 3.1, -2, 25, 5.4, 'mural']], depot: [['z', 3.75, -1.8, 27.6, 6.6, 'mural'], ['x', 3.9, -2.5, 23.6, 6.4, 'mural'], ['-x', 3.9, -2.5, 23.6, 6.4, 'mural']], brewery: [['-x', 4.6, -4.5, 17, 5.4, 'mural'], [-7, 8.15, 6.0, 0, 9, 1.7, 'logo']],
  arena: [[0, 16.4, 48.34, 0, 27.4, 13.7, 'board'], [48.34 * Math.cos(0.2), 15.3, 48.34 * Math.sin(0.2), Math.PI / 2 - 0.2, 24.4, 12.2, 'board']], ballpark: [[0, 20.6, 68.9, Math.PI, 42, 16, 'board'], [0, 20.6, 71.1, 0, 42, 16, 'board']], halls: [['z', 17, -30, 11, 2.1, 'logo']], museum: [['z', 10.2, -8, 13, 2.4, 'logo']],
  freighter: [[0, 2.4, 15.25, 0, 36, 6.6, 'logo'], [0, 2.4, -15.25, Math.PI, 36, 6.6, 'logo']], terminal: [[0, 8.3, 7.5, 0, 26, 4.9, 'logo']], dock: [[0, 8.75, 15.35, 0, 13, 2.4, 'logo']], station: [[0, TRACK + 4.9, 20.25, 0, 7, 1.3, 'logo'], [0, TRACK + 4.9, -20.25, Math.PI, 7, 1.3, 'logo']],
  billboard: [[0, 11, 0.56, 0, 14.4, 7.2, 'board'], [0, 11, -0.56, Math.PI, 14.4, 7.2, 'board']], totem: [[0, 4.6, 0.23, 0, 2.05, 7.2, 'blade'], [0, 4.6, -0.23, Math.PI, 2.05, 7.2, 'blade']],
  paintwalls: [[-5.3 + 0.25 * Math.sin(0.16), 2.45, -1 + 0.25 * Math.cos(0.16), 0.16, 9.4, 4.5, 'mural'], [5.3 - 0.25 * Math.sin(0.16), 2.45, -1.6 + 0.25 * Math.cos(0.16), -0.16, 9.4, 4.5, 'mural'], [-5.3 - 0.25 * Math.sin(0.16), 2.45, -1 - 0.25 * Math.cos(0.16), 0.16 + Math.PI, 9.4, 4.5, 'mural'], [5.3 + 0.25 * Math.sin(0.16), 2.45, -1.6 - 0.25 * Math.cos(0.16), Math.PI - 0.16, 9.4, 4.5, 'mural']],
  conbar: [[-1.4, 4.0, -4.5, 0, 9, 1.7, 'logo']], motel: [[17.4, 6.4, 8.88, 0, 4.4, 1.65, 'shop'], [17.4, 6.4, 8.32, Math.PI, 4.4, 1.65, 'shop']], fuel: [[9.4, 7.1, 8.64, 0, 2.5, 0.95, 'shop'], [9.4, 7.1, 8.16, Math.PI, 2.5, 0.95, 'shop']], trucks: [[-5.4, 3.55, -3.7, 0, 2.6, 1, 'shop'], [4.2, 3.55, -4.3, 0, 2.6, 1, 'shop']], flats1: [], kiosk: [[0, 3.2, 1.36, 0, 2.4, 0.4, 'logo']],
};

/** How far out the wall of a model stands around a place on one of its sides, or null where there is none. */
export function wallOf(g, side, y, u, w, h) {
  const { position: P } = g.attributes, I = g.index.array, z = side.endsWith('z') ? 2 : 0, o = z ? 0 : 2, s = side[0] === '-' ? -1 : 1; let best = null;
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, A = P.array; const y0 = Math.min(A[a + 1], A[b + 1], A[c + 1]), y1 = Math.max(A[a + 1], A[b + 1], A[c + 1]); if (y1 < y - h * 0.3 || y0 > y + h * 0.3) continue;
    const u0 = Math.min(A[a + o], A[b + o], A[c + o]), u1 = Math.max(A[a + o], A[b + o], A[c + o]); if (u1 < u - w * 0.45 || u0 > u + w * 0.45) continue;
    const d = Math.max(A[a + z] * s, A[b + z] * s, A[c + z] * s); if (best === null || d > best) best = d;
  }
  return best;
}
const TURN = { z: 0, x: Math.PI / 2, '-x': -Math.PI / 2, '-z': Math.PI }, places = new Map();
/** The signs of a model as full places. */
export function signsOf(name) {
  if (places.has(name)) return places.get(name);
  const out = [], file = has('downtown', name) ? model('downtown', name, 1) : null;
  for (const p of SIGNS[name] || []) {
    if (typeof p[0] === 'number') { out.push(p); continue; }
    if (!file) continue;
    const [side, y, u, w, h, kind] = p, d = wallOf(file, side, y, u, w, h); if (d === null) continue; const o = d + (kind === 'logo' ? 0.22 : 0.06), s = side[0] === '-' ? -1 : 1;
    out.push(side.endsWith('z') ? [u, y, o * s, TURN[side], w, h, kind] : [o * s, y, u, TURN[side], w, h, kind]);
  }
  places.set(name, out); return out;
}

const M = new THREE.Matrix4();
export class Movers {
  constructor(group, mat, lines, wheel) {
    this.lines = lines; this.mat = mat; const get = (n, l) => model('downtown', n, l);
    const cars = get('car', 1), rim = get('rim', 1), cab = get('cabin', 1); if (!cars || !rim || !cab) return;
    this.cars = new THREE.InstancedMesh(cars, mat, 14); this.cars.frustumCulled = false; group.add(this.cars);
    const g = (this.wheel = new THREE.Group()); g.applyMatrix4(M.fromArray(wheel.m)); g.position.y += 31.5; g.updateMatrixWorld(true);
    this.rim = new THREE.Mesh(rim, mat); this.cabs = new THREE.InstancedMesh(cab, mat, 20); this.cabs.frustumCulled = false; g.add(this.rim, this.cabs); group.add(g);
  }
  /** Trains of two cars: six round the loop, one going back and forth over the boulevard. */
  trains(time) {
    const [loop, span] = this.lines, set = (path, at) => { const L = path.length, i = Math.floor(at), w = (k) => path[((k % L) + L) % L], a = w(i - 4), b = w(i + 4), f = at - i, c = w(i), d = w(i + 1); M.makeRotationY(Math.atan2(b[0] - a[0], b[1] - a[1])).setPosition(c[0] + (d[0] - c[0]) * f, 3.1 + TRACK, c[1] + (d[1] - c[1]) * f); this.cars.setMatrixAt(n++, M); }; let n = 0;
    for (let k = 0; k < 6; k++) { const at = time * 13 + (k * loop.path.length) / 6; set(loop.path, at); set(loop.path, at + 12.1); }
    const L = span.path.length - 44, t = (time * 11) % (2 * L), at = 16 + (t < L ? t : 2 * L - t); set(span.path, at); set(span.path, at + 12.1);
    this.cars.count = n; this.cars.instanceMatrix.needsUpdate = true;
  }
  tick(time, eye) {
    if (!this.cars) return;
    const from = (x, z) => Math.hypot(eye.x - x, eye.z - z);
    if ((this.cars.visible = from(-700, 0) < 1250)) this.trains(time);
    if (!(this.wheel.visible = from(this.wheel.position.x, this.wheel.position.z) < 2400)) return;
    const a = time * 0.07; this.rim.rotation.z = a;
    for (let k = 0; k < 20; k++) this.cabs.setMatrixAt(k, M.makeTranslation(27 * Math.cos(a + (k * Math.PI) / 10), 27 * Math.sin(a + (k * Math.PI) / 10), 0)); // the cabins hang level all the way round
    this.cabs.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.cars?.dispose(); this.cabs?.dispose(); }
}
