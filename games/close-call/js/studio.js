// Cars modelled in Blender (art/solstice.py). The packed file arrives in the background: until it does, and wherever it
// cannot be fetched, the car made in code (coachwork.js) stands in.
import * as THREE from 'three';

const FILES = { solstice: new URL('../art/solstice.bin.gz?v=r1', import.meta.url) };
const got = new Map(), asked = new Map();

/** Ask for a car's model. Resolves to true once it can be used. detail: which version to have unpacked by then. */
export function studioLoad(id, detail = true) {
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
export function studioPut(id, bytes) { got.set(id, new Model(bytes)); return true; }
export const studioReady = (id) => got.has(id);
export const studioModel = (id) => got.get(id) ?? null;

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

const NAMES = ['paint', 'gloss', 'trim', 'metal', 'carbon']; // in the order of the materials in models.js

/** The outside, in the shape buildCar expects (see playerGeometry in coachwork.js). */
export function studioCar(b, detail, flareQuads) {
  const M = studioModel(b.studio), q = detail ? 'high' : 'low', hl = b.L / 2;
  const some = (group) => NAMES.map((s) => M.mesh(q, group, s));
  const lettered = (side) => merge([M.mesh(q, 'still', 'trim'), M.mesh(q, side, 'trim')]);
  return {
    parts: some('car'), windows: M.mesh(q, 'car', 'glass'), lens: M.mesh(q, 'car', 'lens'), head: M.mesh(q, 'car', 'head'), tail: M.mesh(q, 'car', 'tail'),
    headGlow: flareQuads(1, [-0.70, 0.70], 0.50, 0.36, 0xcce5ff, hl - 0.16), tailGlow: flareQuads(-1, [-0.66, 0.66], 0.745, 0.36, 0xff1b25, hl),
    wheel: { parts: some('turn'), brakes: lettered('near'), brakesFar: lettered('far'), r: b.wheel, at: [[0.853, b.axle[0]], [0.849, b.axle[1]]].flatMap(([x, t], i) => [-1, 1].map((s) => [s * x, b.wheel, (t - 0.5) * b.L, !!i])) },
    exhausts: [[-0.124, 0.572, -hl], [0.124, 0.572, -hl]], hl, hw: b.W / 2, roofH: b.cab.h,
  };
}

/** Join indexed geometries that carry the same attributes. */
function merge(list) {
  const all = list.filter(Boolean);
  if (all.length < 2) return all[0];
  const g = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) {
    const out = new Float32Array(all.reduce((s, q) => s + q.attributes[name].array.length, 0)); let o = 0;
    for (const q of all) { out.set(q.attributes[name].array, o); o += q.attributes[name].array.length; }
    g.setAttribute(name, new THREE.BufferAttribute(out, 3));
  }
  const idx = []; let base = 0;
  for (const q of all) { for (const v of q.index.array) idx.push(v + base); base += q.attributes.position.count; }
  g.setIndex(idx); g.computeBoundingSphere();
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
