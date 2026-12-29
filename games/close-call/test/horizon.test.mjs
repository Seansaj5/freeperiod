// The rest of Miami (js/horizon): the blocks between the roads, and the pictures that stand in for the city far away.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { City } from '../js/city.js';
import { MAPS } from '../js/maps.js';
import { coastAt } from '../js/land.js';
import { survey } from '../js/horizon/survey.js';
import { FILE_NAME, MODELS, SHRUBS, TILE, TREES, partAt, plan } from '../js/horizon/plan.js';

const art = (f) => new URL('../art/' + f, import.meta.url), open = (f) => { const b = gunzipSync(readFileSync(art(f))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const found = survey(open('horizon.bin.gz')), run = () => { const g = plan(found.taken, found.green); for (;;) { const s = g.next(); if (s.done) return s.value; } }, town = run();
const each = (list, n, fn) => { for (let i = 0; i < list.length; i += n) fn(list.slice(i, i + n)); };

test('the city comes out the same every time', () => {
  const again = run(); for (const k of ['things', 'trees', 'shrubs', 'streets', 'lamps', 'ground', 'cars']) assert.deepEqual(again[k], town[k], k);
});
test('it is full: thousands of buildings, and hardly a bare spot where people live', () => {
  assert.ok(town.things.length / 8 > 10000 && town.trees.length / 6 > 20000);
  const D = 40, near = new Set(), mark = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) near.add((Math.floor(x / D) + a) * 4096 + Math.floor(z / D) + b); };
  each(town.things, 8, (t) => mark(t[1], t[3])); each(town.trees, 6, (t) => mark(t[1], t[3])); for (let i = 0; i < found.count; i++) mark(found.x(i), found.z(i));
  const all = {}, bare = {}; for (let x = -3900; x < 5200; x += D) for (let z = -2000; z < 3700; z += D) { const p = partAt(x, z); if (coastAt(x, z) < 25 || !['havana', 'haiti', 'hialeah', 'lakes', 'grove', 'works'].includes(p)) continue; all[p] = (all[p] || 0) + 1; if (!near.has(Math.floor(x / D) * 4096 + Math.floor(z / D))) bare[p] = (bare[p] || 0) + 1; }
  for (const p in all) assert.ok((bare[p] || 0) / all[p] < 0.06, `${p}: ${bare[p]} of ${all[p]} bare`);
});
test('no new building stands on a road, in a district block or in the water', () => {
  const city = new City(1729, MAPS.keys); let n = 0;
  each(town.things, 8, ([m, x, , z, ry, k]) => {
    const [, x0, x1, z0, z1] = MODELS[town.names[m]], c = Math.cos(ry), s = Math.sin(ry);
    for (const [a, b] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]]) {
      const px = x + (a * c + b * s) * k, pz = z + (b * c - a * s) * k; assert.ok(coastAt(px, pz) > 2, `${town.names[m]} in the water at ${px | 0}, ${pz | 0}`);
      city.around(px, pz, 40, (r, q) => { if (Math.hypot(r.xs[q] - px, r.zs[q] - pz) < Math.min(r.wallAt(q, 1), r.wallAt(q, -1))) assert.fail(`${town.names[m]} on ${r.id} at ${q}`); });
    }
    n++;
  });
  each(town.trees, 6, ([k, x, , z]) => city.around(x, z, 40, (r, q) => { if (!r.isDeck(q) && Math.hypot(r.xs[q] - x, r.zs[q] - z) < Math.min(r.wallAt(q, 1), r.wallAt(q, -1))) assert.fail(`${TREES[k]} on ${r.id} at ${q}`); }));
  assert.ok(n > 10000);
});
test('every model it uses is in its file, and has its pictures', () => {
  const files = {}, info = JSON.parse(readFileSync(art('horizon.json'))), pictures = new Map(info.models.map((m) => [m[0], m]));
  const has = (file, name) => { if (!files[file]) { const b = new Uint8Array(open(`city-${file}.bin.gz`)), n = new DataView(b.buffer).getUint32(0, true); files[file] = new Set(JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))).mesh.map((m) => m.name)); } return files[file].has(name); };
  for (const [k, [file]] of Object.entries(MODELS)) { const name = FILE_NAME[k] || k; assert.ok(has(file, name), k); assert.equal(pictures.get(`${file}/${name}`)?.[4].length, 5, 'pictures of ' + k); }
  for (const k of TREES) { assert.ok(has('plants', k), k); assert.ok(pictures.has('plants/' + k), 'picture of ' + k); }
  for (const k of SHRUBS) assert.ok(has('plants', k), k); assert.ok(has('street', 'lamp'));
  for (const k of found.kinds) assert.ok(pictures.has(k), 'picture of ' + k);
  for (const [name, , , , rects] of info.models) for (const [x, y, w, h] of rects) assert.ok(x >= 0 && y >= 0 && x + w <= info.w && y + h <= info.h, name);
});
test('the squares around the car never run out of places', () => {
  const R = 500 + 90, held = Math.PI * (R + TILE * 0.71) ** 2 / TILE ** 2; assert.ok(held < 110, `${held | 0} squares`);
});
