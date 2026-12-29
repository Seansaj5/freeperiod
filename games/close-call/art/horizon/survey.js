// Step 1 of bake.py, run inside the game: builds every stretch of every road once and writes down what stands on it: copies of
// models, and three maps of the ground (4 m a cell, how high the thing on it reaches): the roads, the old districts, the new ones.
import * as THREE from 'three';
import { model, names, want } from '../../js/assets.js';
import { RayScene } from '../../js/rt/scene.js';
import { KITS } from '../../js/kits/index.js';
import { standing } from '../../js/horizon/far.js';

export const GRID = { nx: 2784, nz: 5632, x0: -4500, z0: -7400, cell: 4 }; // the same as in js/horizon/builder.js
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function run(files) {
  const C = window.__cc; C.save.settings.vol = 0; C.startSolo(); await wait(300);
  const W = C.world, S = W.scenery; for (const f of files) await want(f);
  for (const K of KITS) S.kit(K.kits[0]); await wait(500);
  const kits = [...S.kits.values()]; for (const k of kits) if (k.part) for (const p of k.constructor.kits) try { k.part(p); } catch { /* a part of another name */ }
  for (let i = 0; i < 200 && !kits.every((k) => standing(k).ready); i++) await wait(100); await wait(1500);
  const known = new Map(); for (const f of files) for (const n of names(f)) for (const l of [0, 1, 2]) { const g = model(f, n, l); if (g && !known.has(g.attributes.position.array)) known.set(g.attributes.position.array, f + '/' + n); }
  // the ray tracer knows how to list all that a stretch of road holds
  const R = Object.create(RayScene.prototype), byId = new Map(), shape = R.shape; R.w = W; R.shapes = new Map(); R.sendShape = (s) => s.id; R.shape = function (g) { const s = shape.call(R, g); if (s) byId.set(s.id, g); return s; };

  const { nx: NX, nz: NZ, x0: X0, z0: Z0, cell: CELL } = GRID, maps = { road: new Uint8Array(NX * NZ), old: new Uint8Array(NX * NZ), new: new Uint8Array(NX * NZ) }; let H = maps.road;
  const mark = (x0, z0, x1, z1, x2, z2, y) => { // a triangle seen from above
    const a = Math.max(0, Math.floor((Math.min(x0, x1, x2) - X0) / CELL)), b = Math.min(NX - 1, Math.floor((Math.max(x0, x1, x2) - X0) / CELL)), c = Math.max(0, Math.floor((Math.min(z0, z1, z2) - Z0) / CELL)), d = Math.min(NZ - 1, Math.floor((Math.max(z0, z1, z2) - Z0) / CELL));
    if (b - a > 300 || d - c > 300) return; const D = (x1 - x0) * (z2 - z0) - (x2 - x0) * (z1 - z0), v = Math.max(1, Math.min(255, Math.round((y + 6) * 1.5)));
    for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) {
      const x = X0 + (i + 0.5) * CELL, z = Z0 + (j + 0.5) * CELL; let ok = b - a < 2 && d - c < 2;
      if (!ok && Math.abs(D) > 1e-6) { const u = ((x - x0) * (z2 - z0) - (x2 - x0) * (z - z0)) / D, q = ((x1 - x0) * (z - z0) - (x - x0) * (z1 - z0)) / D; ok = u >= -0.12 && q >= -0.12 && u + q <= 1.12; }
      if (ok) { const k = j * NX + i; if (H[k] < v) H[k] = v; }
    }
  };
  const M = new THREE.Matrix4(), V = new THREE.Vector3(), O = new THREE.Object3D(), items = [], odd = {};
  const add = (name, bb, e, tint, key, more) => {
    M.fromArray(e); const sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]), at = (x, z) => { V.set(x, 0, z).applyMatrix4(M); return [V.x, V.z]; }, y = e[13] + bb.max.y * sy;
    if (name) items.push([name, ...[e[12], e[13], e[14]].map((v) => +v.toFixed(2)), +Math.atan2(e[8], e[10]).toFixed(3), ...[sx, sy, sz].map((v) => +v.toFixed(3)), tint, key, ...(more || [])]);
    if (!(name || '').startsWith('plants') || /hammock|banyan/.test(name)) { const c = [at(bb.min.x, bb.min.z), at(bb.max.x, bb.min.z), at(bb.max.x, bb.max.z), at(bb.min.x, bb.max.z)]; mark(...c[0], ...c[1], ...c[2], y); mark(...c[0], ...c[2], ...c[3], y); } else mark(e[12] - 1.5, e[14] - 1.5, e[12] + 1.5, e[14] - 1.5, e[12], e[14] + 1.5, 4.5);
  };
  const flat = (pos, idx, base) => { for (let q = 0; q + 2 < idx.length; q += 3) { const u = idx[q] * 3, v = idx[q + 1] * 3, t = idx[q + 2] * 3; mark(pos[u] + base[0], pos[u + 2] + base[2], pos[v] + base[0], pos[v + 2] + base[2], pos[t] + base[0], pos[t + 2] + base[2], Math.max(pos[u + 1], pos[v + 1], pos[t + 1]) + base[1]); } };
  const read = ({ parts, base }, key) => {
    for (const p of parts) {
      if (p.shape) {
        const g = byId.get(p.shape), name = known.get(g.attributes.position.array); if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox, k = p.mats.length / 16;
        if (!name) { const id = [bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z].map((v) => v.toFixed(1)).join('x'); odd[id] = (odd[id] || 0) + k; }
        for (let q = 0; q < k; q++) add(name, bb, p.mats.slice(q * 16, q * 16 + 16), p.tints ? [0, 1, 2].map((j) => +p.tints[q * 3 + j].toFixed(3)) : 0, key);
      } else if (p.pos) flat(p.pos, p.idx, p.base || base);
    }
  };

  // ---- the roads, stretch by stretch
  let own = 0, n = 0; const fill = S.fill; S.fill = (c) => { own = c.meshes.length; fill.call(S, c); };
  for (const [k, c] of W.chunks) { W.freeChunk(c); W.chunks.delete(k); }
  for (const r of W.city.roads) for (let i = 0; i * 160 < r.len; i++) {
    const c = W.makeChunk({ road: r.index, i }), all = c.meshes, K = S.kit(c.zone.kit).constructor; for (const m of all) W.scene.remove(m);
    H = maps.road; c.meshes = all.slice(0, own); read(R.chunkParts(c, [W.poles, W.heads]), r.index * 1000 + i);
    H = K.lazy ? maps.new : maps.old; c.meshes = all.slice(own); read(R.chunkParts(c, S.pools), r.index * 1000 + i);
    c.meshes = all; W.freeChunk(c); if (++n % 8 === 0) await wait(0);
  }
  S.fill = fill;

  // ---- what stands there whatever road you are on: towers, ships, quays. Each kit is a number below 0
  const fixed = [];
  for (const k of kits) {
    const { stocks, fields, towns } = standing(k), key = -1 - fixed.length; fixed.push(k.constructor.kits[0]); H = k.constructor.lazy ? maps.new : maps.old; let count = items.length;
    for (const s of stocks) {
      const own = new Map(); for (const f in s.kit.files || { west: names('west') }) for (const e of (s.kit.files || { west: names('west') })[f]) { const [a, b = a] = e.split('='); own.set(a, f + '/' + b); }
      for (const { ids } of s.slots) for (const id of ids) { const name = own.get(s.list[s.kind[id]]), g = name && model(...name.split('/'), 0); if (!g) continue; g.computeBoundingBox(); add(name, g.boundingBox, Array.from(s.at.subarray(id * 16, id * 16 + 16)), [0, 1, 2].map((j) => +s.tint[id * 4 + j].toFixed(3)), key, [s.list[s.kind[id]], Math.round(s.cuts[s.kind[id]] || s.balls[s.kind[id]].radius * 90)]); }
    }
    for (const f of fields) for (const t of f.items) { const g = model(names('downtown').includes(t.of.name) ? 'downtown' : files.find((q) => names(q).includes(t.of.name)), t.of.name, 0); if (!g) continue; g.computeBoundingBox(); add(known.get(g.attributes.position.array), g.boundingBox, Array.from(t.m), t.color.toArray().map((v) => +v.toFixed(3)), key, [t.of.name, t.reach]); }
    for (const T of towns) for (const w of T.view) for (const q of w.part.flat()) { const g = model(q.file, q.name, 0); if (!g) continue; g.computeBoundingBox(); O.position.set(q.x, q.y, q.z); O.rotation.set(0, q.ry, 0); O.scale.set(q.kx * q.k, q.k, q.k); O.updateMatrix(); add(q.file + '/' + q.name, g.boundingBox, O.matrix.toArray(), new THREE.Color(q.tint).toArray().map((c) => +c.toFixed(3)), key, [q.name, 4600]); }
    if (k.constructor.lazy) k.group?.traverse((o) => { const a = o.geometry?.attributes; if (o.isMesh && !o.isBatchedMesh && !o.isInstancedMesh && a?.aux && o.geometry.index) { o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements; flat(a.position.array, o.geometry.index.array, [e[12], e[13], e[14]]); } });
    console.warn(fixed.at(-1) + ': ' + (items.length - count) + ' things at fixed places');
  }

  const send = (name, body) => fetch('/bake/' + name, { method: 'POST', body: new Blob([body]) });
  await send('items.json', JSON.stringify({ items, fixed })); for (const k in maps) await send(`ground-${k}.raw`, maps[k]);
  console.warn(`${n} stretches of road, ${items.length} things; shapes without a name: ${JSON.stringify(Object.entries(odd).sort((a, b) => b[1] - a[1]).slice(0, 8))}`);
}
