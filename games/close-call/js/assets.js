// Models for the city made in Blender (art/city_*.py). Each file arrives in the background; until then, and wherever it cannot be
// fetched, the simple shapes made in code stand in.
import * as THREE from 'three';

const V = 'r5'; // raise after rebuilding any of the files
const FILES = Object.fromEntries(['plants', 'street', 'beach', 'downtown', 'west', 'keys', 'shore', 'olas', 'flcity', 'port', 'i95', 'a1a', 'crowd'].map((k) => [k, new URL(`../art/city-${k}.bin.gz?v=${V}`, import.meta.url)]));
const asked = new Map(), models = new Map(); // "file/name" -> [far, middle, close]
const begin = new Map(), share = new Map(); // file -> starts its download, how much of it is here (0 to 1)
const first = new Set(['plants', 'street']); // what every district needs; the district of the start line joins them
let line = Promise.resolve(), spare = false;

/** The lower settings never show the finest models: leave them packed. */
export function lean(on) { spare = on; }
/** This file is needed now, the others can wait for it. */
export function lead(file) { if (file === 'lauderdale') file = 'shore'; if (!FILES[file]) return; first.add(file); want(file); begin.get(file)?.(); }
/** Resolves when the first files are in, or after `most` milliseconds. */
export const ready = (most) => Promise.race([Promise.all([...first].map(want)), new Promise((r) => setTimeout(r, most))]);
/** Resolves when every file there is has been unpacked. */
export const all = () => Promise.all(Object.keys(FILES).map(want));
/** How much of the first files is here, 0 to 1. */
export const loaded = () => [...first].reduce((a, f) => a + (share.get(f) || 0), 0) / first.size;

/** Ask for a file. Resolves to true when its models can be used. */
export function want(file) {
  if (!FILES[file] || typeof fetch !== 'function' || typeof DecompressionStream !== 'function') return Promise.resolve(false);
  if (!asked.has(file)) {
    asked.set(file, new Promise((done) => begin.set(file, () => { begin.delete(file); load(file).then(done); })));
    if (first.has(file)) begin.get(file)();
    else line = line.then(() => new Promise((r) => setTimeout(r, 50))).then(() => Promise.all([...first].map((f) => asked.get(f)))).then(() => { begin.get(file)?.(); return asked.get(file); }); // the rest one after the other
  }
  return asked.get(file);
}
function load(file) {
  return fetch(FILES[file]).then(async (r) => {
    if (!r.ok) throw Error('HTTP ' + r.status);
    let bytes = await read(r, (part) => share.set(file, part * 0.9));
    if (new Uint8Array(bytes)[0] === 31) bytes = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); // some hosts unpack gzip on the way
    await unpackAll(file, bytes);
    return true;
  }).catch((e) => { console.warn('Using the simple ' + file + '.', e); return false; }).finally(() => share.set(file, 1));
}
/** The whole answer as one buffer, telling how far it is on the way. */
async function read(r, tell) {
  const size = +r.headers.get('content-length') || 2.2e6, parts = []; let got = 0;
  if (!r.body?.getReader) return r.arrayBuffer();
  for (const from = r.body.getReader(); ;) { const { done, value } = await from.read(); if (done) break; parts.push(value); got += value.length; tell(Math.min(1, got / size)); }
  const all = new Uint8Array(got); let at = 0;
  for (const p of parts) { all.set(p, at); at += p.length; }
  return all.buffer;
}
/** One model as geometry, or null. level: 2 close up, 1 across the street, 0 far away; the nearest one there is. */
export function model(file, name, level = 2) {
  const m = models.get(file + '/' + name);
  if (!m) return null;
  return m[level] || m[level + 1] || m[level + 2] || m[level - 1] || m[level - 2] || null;
}
export const has = (file, name) => models.has(file + '/' + name);
export const names = (file) => [...models.keys()].filter((k) => k.startsWith(file + '/')).map((k) => k.slice(file.length + 1));

/** Unpack a file piece by piece, with room for frames in between: somebody may be driving. */
export async function unpackAll(file, buffer, pause = () => new Promise((r) => setTimeout(r, 0))) {
  const b = new Uint8Array(buffer), size = new DataView(buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + size)));
  let at = 4 + size, spent = performance.now(); const made = new Map(), plain = new Set(spare ? head.mesh.filter((m) => m.level === 1).map((m) => m.name) : []);
  for (const m of head.mesh) {
    const from = at, key = file + '/' + m.name; at += m.n * ((m.uv ? 22 : 18) + (m.skin ? 8 : 0)) + m.i * 3;
    if (m.level === 2 && plain.has(m.name)) continue;
    const g = unpack(b, from, m);
    if (!made.has(key)) made.set(key, [null, null, null]);
    made.get(key)[m.level] = g;
    if (performance.now() - spent > 4) { await pause(); spent = performance.now(); }
  }
  if (at !== buffer.byteLength) throw Error('Broken model file ' + file);
  for (const [k, v] of made) models.set(k, v);
}

function unpack(b, at, { n, i: count, lo, hi, uv, both, name, skin }) {
  const pos = new Float32Array(n * 3), nor = new Int16Array(n * 4), col = new Uint8Array(n * 4), aux = new Uint8Array(n * 4), run = new Float32Array(n * 2), oct = new Float32Array(n * 2);
  let o = at;
  const plane = (out) => { let v = 0; for (let i = 0; i < n; i++) { v = (v + b[o + i] + (b[o + n + i] << 8)) & 65535; out(i, v); } o += n * 2; };
  for (let k = 0; k < 3; k++) { const s = (hi[k] - lo[k]) / 65535; plane((i, v) => { pos[i * 3 + k] = lo[k] + v * s; }); }
  for (let k = 0; k < 2; k++) plane((i, v) => { oct[i * 2 + k] = (v > 32767 ? v - 65536 : v) / 32767; });
  for (let i = 0; i < n; i++) {
    let x = oct[i * 2], y = oct[i * 2 + 1]; const z = 1 - Math.abs(x) - Math.abs(y);
    if (z < 0) { const t = x; x = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); y = (1 - Math.abs(t)) * (y >= 0 ? 1 : -1); }
    const l = 32767 / (Math.hypot(x, y, z) || 1); nor[i * 4] = x * l; nor[i * 4 + 1] = y * l; nor[i * 4 + 2] = z * l;
  }
  if (uv) for (let k = 0; k < 2; k++) { const s = (uv[k + 2] - uv[k]) / 65535; plane((i, v) => { run[i * 2 + k] = uv[k] + v * s; }); }
  for (const [to, k] of [[col, 0], [col, 1], [col, 2], [col, 3], [aux, 0], [aux, 1], [aux, 2], [aux, 3]]) { for (let i = 0; i < n; i++) to[i * 4 + k] = b[o + i]; o += n; }
  const index = n < 65536 ? new Uint16Array(count) : new Uint32Array(count);
  let v = 0;
  for (let i = 0; i < count; i++) { const z = b[o + i] | (b[o + count + i] << 8) | (b[o + count * 2 + i] << 16); v += z & 1 ? -((z + 1) >> 1) : z >> 1; index[i] = v; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(run, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.setAttribute('aux', new THREE.BufferAttribute(aux, 4, true)); g.setIndex(new THREE.BufferAttribute(index, 1));
  if (skin) { // four bones a point and how much it follows each (see art/city_street_crowd.py)
    const bone = new Uint8Array(n * 4), heft = new Uint8Array(n * 4); o += count * 3;
    for (const to of [bone, heft]) for (let k = 0; k < 4; k++) { for (let i = 0; i < n; i++) to[i * 4 + k] = b[o + i]; o += n; }
    g.setAttribute('bone', new THREE.BufferAttribute(bone, 4)); g.setAttribute('heft', new THREE.BufferAttribute(heft, 4, true));
  }
  g.userData = { both: !!both, name }; g.computeBoundingSphere();
  return g;
}
