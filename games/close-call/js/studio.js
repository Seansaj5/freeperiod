// Cars modelled in Blender (art/solstice.py, art/r8.py). The packed file arrives in the background: until it does, and wherever
// it cannot be fetched, the car made in code (coachwork.js) stands in.
import * as THREE from 'three';
import { contents, fetched, lumps, whole } from './unpack.js';

const FILES = { solstice: new URL('../art/solstice.bin.gz?v=r3', import.meta.url) };
const PARTS = { r8: new URL('../art/r8.bin.gz?v=r4', import.meta.url) }; // packed tighter, unpacked in a worker
const BEST = { r8: new URL('../art/r8-best.bin.gz?v=r4', import.meta.url) }; // a second file with millions of triangles, for the top settings
const got = new Map(), asked = new Map(), best = new Map(), bestAsked = new Map();

/** Ask for a car's model. Resolves to true once it can be used. detail: which version to have unpacked by then. */
export function studioLoad(id, detail = true) {
  if (PARTS[id] && typeof fetch === 'function' && typeof DecompressionStream === 'function') {
    if (!asked.has(id)) {
      const parts = new Parts();
      asked.set(id, apart(PARTS[id], { whole: detail ? [1, 0] : [0] }, (level, m) => parts.put(level, m)).then((extra) => { Object.assign(parts, extra); got.set(id, parts); return true; }).catch((e) => { console.warn('Using the lighter ' + id + '.', e); return false; }));
    }
    return asked.get(id);
  }
  if (!FILES[id] || typeof fetch !== 'function' || typeof DecompressionStream !== 'function') return Promise.resolve(false);
  if (!asked.has(id)) {
    asked.set(id, fetch(FILES[id]).then(async (r) => {
      if (!r.ok) throw Error('HTTP ' + r.status);
      let bytes = await r.arrayBuffer();
      // some hosts unpack gzip on the way
      if (new Uint8Array(bytes)[0] === 31) bytes = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      const model = new Model(bytes);
      await model.warm(detail ? 'high' : 'low');
      got.set(id, model);
      return true;
    }).catch((e) => { console.warn('Using the lighter ' + id + '.', e); return false; }));
  }
  return asked.get(id);
}
/** Use these (unpacked) bytes for a car. */
export function studioPut(id, bytes) { got.set(id, PARTS[id] ? Parts.from(new Uint8Array(bytes)) : new Model(bytes)); return true; }
export const studioReady = (id) => got.has(id);
export const studioModel = (id) => got.get(id) ?? null;

/** The finest version of a car, once it is here (see Finest). Ask for it after the lighter one is in use. */
export const studioBest = (id) => best.get(id) ?? null;
export function studioFetchBest(id) {
  if (!BEST[id] || typeof fetch !== 'function' || typeof DecompressionStream !== 'function') return Promise.resolve(false);
  if (!bestAsked.has(id)) {
    const list = [];
    bestAsked.set(id, apart(BEST[id], { lumps: [2], options: { priority: 'low' } }, (level, m) => list.push(lump(m))).then(() => { best.set(id, list); return true; }).catch((e) => { console.warn('Staying with the lighter ' + id + '.', e); return false; }));
  }
  return bestAsked.get(id);
}

/** Fetch and unpack a file away from the game's own thread. each(level, mesh) is called as they come. Resolves to what else is in the file. job.stop() gives up. */
export function apart(url, ask, each, job = {}) {
  return new Promise((done, fail) => {
    job.stop = () => { job.stopped = true; w?.terminate(); fail(Error('no longer wanted')); };
    const here = async () => { // no worker to be had: do it here, with room for a frame after every piece
      const bytes = await fetched(url, ask.options), head = contents(bytes);
      for (const [levels, read] of [[ask.whole ?? [], whole], [ask.lumps ?? [], lumps]]) for (const level of levels) for (const m of read(bytes, head, level)) { if (job.stopped) return null; each(level, m); await new Promise((r) => setTimeout(r, 4)); }
      const { mesh, ...extra } = head; return extra;
    };
    let w = null, first = true;
    try { w = new Worker(new URL('./unpack.js' + new URL(import.meta.url).search, import.meta.url), { type: 'module' }); } catch { here().then(done, fail); return; }
    w.onmessage = ({ data }) => { first = false; if (data.m) { each(data.level, data.m); return; } w.terminate(); if (data.done) done(data.extra); else fail(Error(data.failed)); };
    w.onerror = (e) => { e.preventDefault?.(); w.terminate(); if (first) here().then(done, fail); else fail(Error(e.message)); };
    w.postMessage({ url: String(url), ...ask });
  });
}

/** What unpack.js makes of the first file, under the same names as in Model: level 1 is 'high', level 0 'low'. */
export class Parts {
  constructor() { this.made = new Map(); }
  static from(bytes) { const p = new Parts(), { mesh, car, mirror } = contents(bytes); for (const level of [1, 0]) for (const m of whole(bytes, { mesh }, level)) p.put(level, m); return Object.assign(p, { car, mirror }); }
  put(level, m) {
    const g = new THREE.BufferGeometry();
    for (const [k, size] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) if (m[k]) g.setAttribute(k, new THREE.BufferAttribute(m[k], size));
    g.setIndex(new THREE.BufferAttribute(m.index, 1)); g.userData.outer = m.outer; g.computeBoundingSphere();
    this.made.set(`${level ? 'high' : 'low'}/${m.group}/${m.slot}`, g);
  }
  mesh(model, group, slot) { return this.made.get(`${model}/${group}/${slot}`) ?? null; }
  slots(model, group) { const p = `${model}/${group}/`; return [...this.made.keys()].filter((k) => k.startsWith(p)).map((k) => k.slice(p.length)); }
}

const LINEAR = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const SCALE = { carbon: 87, soft: 8, leather: 8 }; // texture tiles per metre, as in cabin-kit.js

/** The packed file: a list of meshes, then their numbers. Meshes are unpacked when first asked for. */
export class Model {
  constructor(buffer) {
    this.bytes = new Uint8Array(buffer);
    const size = new DataView(buffer).getUint32(0, true);
    this.head = JSON.parse(new TextDecoder().decode(this.bytes.subarray(4, 4 + size)));
    let at = 4 + size;
    for (const m of this.head.mesh) { m.at = at; at += m.n * 14 + m.i * 3; }
    if (at !== buffer.byteLength) throw Error('Broken model file');
    this.made = new Map();
  }
  /** One material of one group ('car', 'turn', 'cabin' ...) as geometry, or null. model: 'high' | 'low'. */
  mesh(model, group, slot) {
    const key = `${model}/${group}/${slot}`;
    if (!this.made.has(key)) {
      const m = this.head.mesh.find((q) => q.model === model && q.group === group && q.slot === slot);
      this.made.set(key, m ? this.unpack(m) : null);
    }
    return this.made.get(key);
  }
  /** Unpack one version piece by piece, with room for a frame in between: somebody may be driving. */
  async warm(model) {
    for (const m of this.head.mesh) if (m.model === model) { this.mesh(model, m.group, m.slot); await new Promise((r) => setTimeout(r, 4)); }
  }
  slots(model, group) { return this.head.mesh.filter((q) => q.model === model && q.group === group).map((q) => q.slot); }

  unpack({ at, n, i: count, lo, hi, slot, outer }) {
    const b = this.bytes, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), rgb = new Float32Array(n * 3);
    let o = at;
    const plane = (out) => { let v = 0; for (let i = 0; i < n; i++) { v = (v + b[o + i] + (b[o + n + i] << 8)) & 65535; out(i, v); } o += n * 2; };
    for (let k = 0; k < 3; k++) { const s = (hi[k] - lo[k]) / 65535; plane((i, v) => { pos[i * 3 + k] = lo[k] + v * s; }); }
    for (let k = 0; k < 2; k++) plane((i, v) => { nor[i * 3 + k] = (v > 32767 ? v - 65536 : v) / 32767; });
    for (let i = 0; i < n * 3; i += 3) { // unfold the octahedron
      let x = nor[i], y = nor[i + 1]; const z = 1 - Math.abs(x) - Math.abs(y);
      if (z < 0) { const t = x; x = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); y = (1 - Math.abs(t)) * (y >= 0 ? 1 : -1); }
      const l = Math.hypot(x, y, z) || 1; nor[i] = x / l; nor[i + 1] = y / l; nor[i + 2] = z / l;
    }
    for (let k = 0; k < 3; k++) { for (let i = 0; i < n; i++) rgb[i * 3 + k] = LINEAR[b[o + i]]; o += n; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    if (SCALE[slot]) { // each face is mapped flat along the axis it looks along
      const uv = new Float32Array(n * 2), s = SCALE[slot];
      for (let i = 0; i < n; i++) { const a = b[o + i], x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; uv[i * 2] = (a === 0 ? z : x) * s; uv[i * 2 + 1] = (a === 1 ? z : y) * s; }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    o += n;
    const index = n < 65536 ? new Uint16Array(count) : new Uint32Array(count);
    let v = 0;
    for (let i = 0; i < count; i++) { const z = b[o + i] | (b[o + count + i] << 8) | (b[o + count * 2 + i] << 16); v += z & 1 ? -((z + 1) >> 1) : z >> 1; index[i] = v; }
    g.setIndex(new THREE.BufferAttribute(index, 1));
    g.userData.outer = outer;
    g.computeBoundingSphere();
    return g;
  }
}

/** One lump of the finest version as geometry. Its numbers are whole ones: -1 .. 1 stands for `size` metres either way. */
export function lump({ group, slot, data, uv, index, step, ball }) {
  const g = new THREE.BufferGeometry(), all = new THREE.InterleavedBuffer(data, 12);
  ['position', 'normal', 'color'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(all, 3, i * 4, true)));
  if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(ball[0], ball[1], ball[2]).divideScalar(32767), ball[3] / 32767);
  return { group, slot, geometry: g, size: step * 32767, warm: false };
}

/**
 * The finest version beside the meshes it stands in for. places: [group in the file, what to hang it on, mirrored?]; plain: the meshes to
 * hide meanwhile. They leave only the picture: shadows and ray tracing go on using them. It takes a moment to get ready: one lump a frame
 * goes to the graphics card, by drawing a single triangle of it, so that nothing stutters when the whole is shown.
 */
export class Finest {
  constructor(list, places, material, plain) {
    this.meshes = []; this.plain = plain; this.at = 0; this.on = false;
    for (const [group, parent, mirrored] of places) for (const l of list) if (l.group === group) {
      const m = new THREE.Mesh(l.geometry, material(l.slot)); m.scale.set(mirrored ? -l.size : l.size, l.size, l.size); m.visible = false; m.userData.noShadow = m.userData.finest = m.userData.shared = true; m.userData.lump = l; parent.add(m); this.meshes.push(m);
    }
  }
  get ready() { return this.at >= this.meshes.length; }
  /** Once a frame. want: may it be seen? */
  update(want) {
    if (want && !this.ready) {
      while (!this.ready && this.meshes[this.at].userData.lump.warm) this.at++;
      if (!this.ready) { const m = this.meshes[this.at++], l = m.userData.lump; l.warm = true; m.geometry.setDrawRange(0, 3); m.frustumCulled = false; m.visible = true; return; }
    }
    const on = want && this.ready; if (on === this.on) return; this.on = on;
    for (const m of this.meshes) { m.geometry.setDrawRange(0, Infinity); m.visible = on; m.frustumCulled = true; }
    for (const m of this.plain) if (on) m.layers.disable(0); else m.layers.enable(0);
  }
}

export const NAMES = ['paint', 'gloss', 'trim', 'metal', 'carbon']; // in the order of the materials in models.js

/** The outside, in the shape buildCar expects (see playerGeometry in coachwork.js). */
export function studioCar(b, detail, flareQuads) {
  if (b.studio === 'r8') return r8Car(b, detail, flareQuads);
  const M = studioModel(b.studio), q = detail ? 'high' : 'low', hl = b.L / 2;
  const some = (group) => NAMES.map((s) => M.mesh(q, group, s));
  const lettered = (side) => merge([M.mesh(q, 'still', 'trim'), M.mesh(q, side, 'trim')]), turning = (side) => NAMES.map((s) => merge([M.mesh(q, 'turn', s), M.mesh(q, side, s)]) ?? null);
  return {
    parts: some('car'), windows: M.mesh(q, 'car', 'glass'), lens: M.mesh(q, 'car', 'lens'), head: M.mesh(q, 'car', 'head'), tail: M.mesh(q, 'car', 'tail'),
    headGlow: flareQuads(1, [-0.70, 0.70], 0.50, 0.36, 0xcce5ff, hl - 0.16), tailGlow: flareQuads(-1, [-0.66, 0.66], 0.745, 0.36, 0xff1b25, hl),
    wheel: { parts: turning('turnnear'), partsFar: turning('turnfar'), brakes: lettered('near'), brakesFar: lettered('far'), r: b.wheel, at: [[0.853, b.axle[0]], [0.849, b.axle[1]]].flatMap(([x, t], i) => [-1, 1].map((s) => [s * x, b.wheel, (t - 0.5) * b.L, !!i])) },
    exhausts: [[-0.124, 0.572, -hl], [0.124, 0.572, -hl]], hl, hw: b.W / 2, roofH: b.cab.h,
  };
}

/** The R8: its front and rear wheels differ, and its lamps, pipes and axles are where art/r8_spec.py has them. */
function r8Car(b, detail, flareQuads) {
  const M = studioModel(b.studio), q = detail ? 'high' : 'low', hl = b.L / 2;
  const some = (group) => NAMES.map((s) => M.mesh(q, group, s));
  const wheel = (end) => {
    // near, far: lettering for a wheel on the left, and for one on the right, which is mirrored. Some of it turns with the tyre
    const lettered = (group, letters, names) => names.map((s) => merge([M.mesh(q, end + group, s), M.mesh(q, end + letters, s)]) ?? null);
    return { parts: lettered('turn', 'turnnear', NAMES), partsFar: lettered('turn', 'turnfar', NAMES), stand: lettered('still', 'near', STILL), standFar: lettered('still', 'far', STILL) };
  };
  const car = {
    parts: some('car'), windows: M.mesh(q, 'car', 'glass'), lens: M.mesh(q, 'car', 'lens'), head: M.mesh(q, 'car', 'head'), tail: M.mesh(q, 'car', 'tail'),
    headGlow: flareQuads(1, [-0.72, 0.72], 0.575, 0.36, 0xcce5ff, 2.0), tailGlow: flareQuads(-1, [-0.70, 0.70], 0.71, 0.36, 0xff1b25, 2.06),
    lensTint: 0x1c2228, // clear covers over deep dark lamps: the usual light tint would lie on them like mist
    wheel: { ...wheel('f'), rear: wheel('r'), r: b.wheel, at: [[0.814, -1.373], [0.810, 1.276]].flatMap(([x, z], i) => [-1, 1].map((s) => [s * x, b.wheel, z, !!i])) },
    exhausts: [[-0.615, 0.29, 0.09 - hl, 0.048], [0.615, 0.29, 0.09 - hl, 0.048]], hl, hw: b.W / 2, roofH: b.cab.h,
  };
  if (detail) { // what ray tracing uses instead (rt/scene.js): it has room for 130,000 triangles
    const low = r8Car(b, false, flareQuads), all = (c) => [...c.parts, c.head, c.tail, ...[c.wheel, c.wheel.rear].flatMap((w) => [...w.parts, ...w.partsFar, ...w.stand, ...w.standFar])], L = all(low);
    all(car).forEach((g, i) => { if (g) g.userData.light = L[i]; });
  }
  return car;
}
export const STILL = ['gloss', 'trim', 'metal'];

/** Join indexed geometries that carry the same attributes. */
export function merge(list) {
  const all = list.filter(Boolean);
  if (all.length < 2) return all[0];
  const g = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) {
    const out = new Float32Array(all.reduce((s, q) => s + q.attributes[name].array.length, 0)); let o = 0;
    for (const q of all) { out.set(q.attributes[name].array, o); o += q.attributes[name].array.length; }
    g.setAttribute(name, new THREE.BufferAttribute(out, 3));
  }
  const many = all.reduce((s, q) => s + q.attributes.position.count, 0), idx = new (many < 65536 ? Uint16Array : Uint32Array)(all.reduce((s, q) => s + q.index.count, 0)); let base = 0, o = 0;
  for (const q of all) { for (const v of q.index.array) idx[o++] = v + base; base += q.attributes.position.count; }
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
  return g;
}

let weave;
/** A 2x2 carbon twill, for bodywork. */
export function carbonTexture() {
  if (weave) return weave;
  const c = document.createElement('canvas'), n = 128, q = n / 8; c.width = c.height = n;
  const g = c.getContext('2d'); g.fillStyle = '#15171b'; g.fillRect(0, 0, n, n);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const over = ((x + y) & 3) < 2, l = g.createLinearGradient(x * q, y * q, over ? (x + 1) * q : x * q, over ? y * q : (y + 1) * q);
    l.addColorStop(0, over ? '#24262b' : '#0f1013'); l.addColorStop(0.5, over ? '#3c3f47' : '#1a1c20'); l.addColorStop(1, over ? '#202227' : '#0c0d0f');
    g.fillStyle = l; g.fillRect(x * q, y * q, q, q);
  }
  weave = new THREE.CanvasTexture(c); weave.wrapS = weave.wrapT = THREE.RepeatWrapping; weave.repeat.set(0.26, 0.26); weave.anisotropy = 8; weave.colorSpace = THREE.SRGBColorSpace;
  return weave;
}
