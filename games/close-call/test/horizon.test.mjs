// The rest of the city (js/horizon), Miami and all that lies north of it: the blocks between the roads, and the pictures that stand
// in for the city far away.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { City } from '../js/city.js';
import { MAPS } from '../js/maps.js';
import { coastAt } from '../js/land.js';
import { survey } from '../js/horizon/survey.js';
import { FILE_NAME, MODELS, SHRUBS, TREES } from '../js/horizon/models.js';
import { TILE, nearReach, squares } from '../js/horizon/builder.js';
import { AIRPORT, GROUNDS, KEPT, LANES, NORTH, north, within } from '../js/horizon/north.js';
import { partAt, plan } from '../js/horizon/plan.js';

const art = (f) => new URL('../art/' + f, import.meta.url), open = (f) => { const b = gunzipSync(readFileSync(art(f))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const found = survey(open('horizon.bin.gz')), all = (g) => { for (;;) { const s = g.next(); if (s.done) return s.value; } };
const run = () => { const south = all(plan(found.taken, found.green)); return [south, all(north(found.taken, found.green, south.used))]; }, halves = run(), [miami, upper] = halves;
const each = (list, n, fn) => { for (let i = 0; i < list.length; i += n) fn(list.slice(i, i + n)); };

test('the city comes out the same every time', () => {
  run().forEach((again, i) => { for (const k of ['things', 'trees', 'shrubs', 'streets', 'lamps', 'ground', 'cars', 'walls']) assert.deepEqual(again[k], halves[i][k], k); });
});
test('it is full: thousands of buildings, and hardly a bare spot where people live', () => {
  assert.ok(miami.things.length / 8 > 11000 && miami.trees.length / 6 > 18000, 'Miami'); assert.ok(upper.things.length / 8 > 15000 && upper.trees.length / 6 > 35000, 'the north');
  const D = 40, X = -4500, Z = -7400, W = 280, near = new Uint8Array(W * 570), at = (x, z) => Math.floor((z - Z) / D) * W + Math.floor((x - X) / D), mark = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) near[at(x + a * D, z + b * D)] = 1; };
  for (const h of halves) { each(h.things, 8, (t) => mark(t[1], t[3])); each(h.trees, 6, (t) => mark(t[1], t[3])); } for (let i = 0; i < found.count; i++) mark(found.x(i), found.z(i));
  const HOMES = ['havana', 'haiti', 'hialeah', 'lakes', 'grove', 'works', 'gardens', 'aventura', 'hollywood', 'miramar', 'harbordale', 'rio', 'isles', 'harbor', 'plantation', 'manors', 'ridge', 'sunny', 'galt'];
  const land = {}, bare = {}; for (let x = -3900; x < 5200; x += D) for (let z = -2000; z < 11600; z += D) { const p = partAt(x, z); if (coastAt(x, z) < 25 || !HOMES.includes(p)) continue; land[p] = (land[p] || 0) + 1; if (!near[at(x, z)] && !(z > NORTH && found.taken(x, z))) bare[p] = (bare[p] || 0) + 1; } // what a new district laid out open, a beach or a car park, is not bare
  for (const p of HOMES) assert.ok(land[p] > 50 && (bare[p] || 0) / land[p] < 0.06, `${p}: ${bare[p] || 0} of ${land[p]} bare`);
});
/** Metres from a point to a line through several, all [east, north]. */
const off = (e, n, pts) => { let d = Infinity; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], u = pts[i][0] - a, v = pts[i][1] - b, t = Math.max(0, Math.min(1, ((e - a) * u + (n - b) * v) / (u * u + v * v))); d = Math.min(d, Math.hypot(e - a - u * t, n - b - v * t)); } return d; };
test('no new building stands on a road, in a district block, by a landmark, in the airport or in the water', () => {
  const city = new City(1729, MAPS.keys), AFLOAT = /^(yacht|sport|sail|cruiser|console|landing)/; let n = 0;
  for (const h of halves) {
    each(h.things, 8, ([m, x, y, z, ry, k]) => {
      const name = h.names[m], [, x0, x1, z0, z1] = MODELS[name], c = Math.cos(ry), s = Math.sin(ry); assert.ok(Number.isFinite(x + y + z + ry + k), name);
      if (AFLOAT.test(name)) { assert.ok(y < 1 && coastAt(x, z) < 6, `${name} on land at ${x | 0}, ${z | 0}`); assert.ok(!found.taken(x, z), `${name} in a district at ${x | 0}, ${z | 0}`); return; }
      for (const [a, b] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]]) {
        const px = x + (a * c + b * s) * k, pz = z + (b * c - a * s) * k; assert.ok(coastAt(px, pz) > 2, `${name} in the water at ${px | 0}, ${pz | 0}`);
        assert.ok(!found.taken(px, pz) || h === miami, `${name} in a district block at ${px | 0}, ${pz | 0}`); assert.ok(!(-px > AIRPORT[0] && -px < AIRPORT[1] && pz > AIRPORT[2] && pz < AIRPORT[3]), `${name} in the airport`); for (const [e, n, r] of KEPT) assert.ok(Math.hypot(px + e, pz - n) > r - 3, `${name} by a landmark at ${px | 0}, ${pz | 0}`); for (const P of GROUNDS) for (const [u, v] of [[4, 4], [-4, 4], [4, -4], [-4, -4]]) if (within(-px + u, pz + v, P) && within(-px - u, pz - v, P)) assert.fail(`${name} on the port's ground at ${px | 0}, ${pz | 0}`);
        for (const [w, pts] of LANES) assert.ok(off(-px, pz, pts) > w - 3, `${name} on the river or the railway at ${px | 0}, ${pz | 0}`);
        city.around(px, pz, 40, (r, q) => { if (Math.hypot(r.xs[q] - px, r.zs[q] - pz) < Math.min(r.wallAt(q, 1), r.wallAt(q, -1))) assert.fail(`${name} on ${r.id} at ${q}`); });
      }
      n++;
    });
    each(h.trees, 6, ([k, x, , z]) => city.around(x, z, 40, (r, q) => { if (!r.isDeck(q) && Math.hypot(r.xs[q] - x, r.zs[q] - z) < Math.min(r.wallAt(q, 1), r.wallAt(q, -1))) assert.fail(`${TREES[k]} on ${r.id} at ${q}`); }));
  }
  assert.ok(n > 26000);
});
test('the two halves do not overlap', () => {
  const side = []; each(miami.things, 8, (t) => { if (t[3] > 3300 || (t[1] < -2700 && t[3] > 1500)) side.push(t); });
  const inside = ([m, x, , z, ry, k], names, px, pz) => { const [, x0, x1, z0, z1] = MODELS[names[m]], c = Math.cos(ry), s = Math.sin(ry), a = ((px - x) * c - (pz - z) * s) / k, b = ((px - x) * s + (pz - z) * c) / k; return a > x0 && a < x1 && b > z0 && b < z1; };
  each(upper.things, 8, (t) => { if (t[3] > 3900) return; const [, x0, x1, z0, z1] = MODELS[upper.names[t[0]]], c = Math.cos(t[4]), s = Math.sin(t[4]); for (const [a, b] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]]) for (const o of side) { const x = t[1] + (a * c + b * s) * t[5], z = t[3] + (b * c - a * s) * t[5]; assert.ok(!inside(o, miami.names, x, z), `${upper.names[t[0]]} in ${miami.names[o[0]]} at ${x | 0}, ${z | 0}`); } });
});
test('streets, canals and sea walls lie where they should', () => {
  each(upper.streets, 6, ([x0, z0, x1, z1]) => { for (let i = 0; i <= 10; i++) { const e = -(x0 + ((x1 - x0) * i) / 10), n = z0 + ((z1 - z0) * i) / 10; assert.ok(off(e, n, LANES[0][1]) > 55, `a street by the New River at ${e | 0}, ${n | 0}`); } });
  for (const h of halves) each(h.streets, 6, ([x0, z0, x1, z1]) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(l / 10); for (let i = 0; i <= n; i++) assert.ok(coastAt(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n) > 8, `a street in the water at ${x0 | 0}, ${z0 | 0}`); });
  assert.ok(upper.walls.length / 4 > 1500, 'sea walls'); each(upper.walls, 4, ([x0, z0, x1, z1]) => { const l = Math.hypot(x1 - x0, z1 - z0), x = (x0 + x1) / 2, z = (z0 + z1) / 2; assert.ok(coastAt(x - ((z1 - z0) / l) * 6, z + ((x1 - x0) / l) * 6) > coastAt(x + ((z1 - z0) / l) * 6, z - ((x1 - x0) / l) * 6), `a sea wall back to front at ${x | 0}, ${z | 0}`); });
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
  const R = nearReach({ rays: true }) + 90, by = halves.map((h) => all(squares(h))); let most = 0;
  for (const [x, z] of [[-1500, -500], [500, 1000], [-600, 3700], [1500, 3700], [-3300, 1930], [-1500, 8000], [0, 5000], [-3400, 9000]]) { let held = 0; for (const b of by) for (const t of b.values()) if (Math.hypot(Math.max(0, Math.abs(t.x - x) - TILE / 2), Math.max(0, Math.abs(t.z - z) - TILE / 2)) < R) held++; most = Math.max(most, held); }
  assert.ok(most < 110, `${most} squares`);
});
