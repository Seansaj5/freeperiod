import test from 'node:test';
import assert from 'node:assert/strict';
import { City, ENTRY, LANE_W, AUX, CHUNK, START, ORDER } from '../js/city.js';
import { coastAt, groundAt } from '../js/land.js';
import { SLOTS } from '../js/gfx-slots.js';
import { MAPS, LANE_MODES, DAY_CYCLE_SECONDS, solarAngle, sunlight } from '../js/maps.js';

const city = new City(1729, MAPS.keys), loops = city.roads.filter((r) => r.loop), links = city.roads.filter((r) => !r.loop);

test('the map is a real network: five loops, fourteen links, and every road leads to every other', () => {
  assert.equal(loops.length, 5); assert.equal(links.length, 14);
  assert.ok(city.roads.reduce((n, r) => n + r.len, 0) > 95000, 'at least 95 km of road');
  const seen = new Set([loops[0]]), todo = [loops[0]];
  while (todo.length) for (const j of todo.pop().junctions) if (j.kind === 'exit' && !seen.has(j.ramp.into)) { seen.add(j.ramp.into); todo.push(j.ramp.into); }
  assert.equal(seen.size, 5);
  for (const n of LANE_MODES) { const r = city.start(n); if (n < 5) assert.equal(r.lanes, n); assert.equal(r.id, ENTRY[n].road); assert.equal(r.lanesAt(START), r.lanes); assert.equal(r.districtAt(START).name === undefined, false); }
});

test('loops close, bends are drivable, hills are gentle and links meet the loops exactly', () => {
  for (const r of city.roads) {
    if (r.loop) assert.ok(Math.hypot(r.xs[r.len] - r.xs[0], r.zs[r.len] - r.zs[0]) < 0.01 && Math.abs(r.Y[r.len] - r.Y[0]) < 0.01, r.id);
    for (let s = 0; s < r.len; s++) {
      const step = Math.hypot(r.xs[s + 1] - r.xs[s], r.zs[s + 1] - r.zs[s]);
      assert.ok(step > 0.97 && step < 1.03, `${r.id}@${s} step ${step}`);
      assert.ok(Math.abs(r.K[s]) < 1 / (r.loop ? 150 : 95), `${r.id}@${s} radius ${1 / Math.abs(r.K[s])}`);
      assert.ok(Math.abs(r.grade(s)) < 0.04, `${r.id}@${s} grade`);
    }
  }
  for (const r of links) for (const [road, at, s] of [[r.from, r.fromAt, 0], [r.into, r.intoAt, r.len]]) {
    const a = road.toWorld(at, road.lanes * LANE_W - road.L + LANE_W / 2, {}), b = r.center(s, {});
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.1 && Math.abs(a.y - b.y) < 0.05, r.id);
    assert.ok(Math.abs(Math.sin(a.h - b.h)) < 0.01, `${r.id} heading`);
  }
});

test('around each loop merges and exits take turns, with room for every lane between them', () => {
  for (const r of loops) r.junctions.forEach((j, i) => {
    const next = r.junctions[(i + 1) % r.junctions.length], gap = r.ahead(j.at, next.at);
    assert.notEqual(j.kind, next.kind, r.id);
    assert.ok(gap > AUX.merge + AUX.close + AUX.exit + 20, `${r.id} ${gap}`);
    assert.ok(j.nose > 20 && j.nose < 90);
  });
});

test('roads only cross where one is well above the other', () => {
  for (const r of city.roads) for (let s = 0; s < r.len; s += 8) city.around(r.xs[s], r.zs[s], 24, (o, q, d) => {
    if (o.index <= r.index || Math.abs(d) > r.wallAt(s, 1) + o.wallAt(q, 1) - 2 || Math.abs(o.Y[q] - r.Y[s]) > 5.6) return;
    const joined = [...r.junctions, ...o.junctions].some((j) => (j.ramp === o || j.ramp === r) && (j.main === r || j.main === o) && Math.hypot(j.main.xs[j.at] - r.xs[s], j.main.zs[j.at] - r.zs[s]) < j.nose + 190);
    assert.ok(joined, `${r.id}@${s} and ${o.id}@${q}`);
  });
});

test('lane 0 never moves, lanes open and close smoothly, and the kerb is always outside the lanes', () => {
  for (const r of city.roads) {
    let last = r.countAt(0);
    for (let s = 1; s < r.len; s++) {
      const n = r.countAt(s), split = r.junctions.some((j) => Math.abs(r.near(s - j.at)) <= 1);
      if (!split) assert.ok(Math.abs(n - last) < 0.06, `${r.id}@${s} ${last} to ${n}`);
      assert.ok(n >= r.lanes - 1e-9);
      assert.ok(r.wallAt(s, 1) >= r.edgeAt(s, 1) && r.wallAt(s, -1) >= r.edgeAt(s, -1));
      last = n;
    }
    assert.equal(r.laneCenter(0), r.loop ? -LANE_W / 2 : 0);
  }
});

test('road space and world space agree everywhere, on every lap', () => {
  const p = {}, q = {};
  for (const r of city.roads) for (let s = 3; s < r.len; s += 61) for (const d of [-r.wallAt(s, -1), 0, r.wallAt(s, 1)]) {
    r.toWorld(s, d, p); r.project(p.x, p.z, s + 4, q);
    assert.ok(Math.abs(q.s - s) < 0.02 && Math.abs(q.d - d) < 0.02, `${r.id}@${s}`);
    if (r.loop) { const o = r.toWorld(s + 3 * r.len, d, {}); assert.ok(Math.hypot(o.x - p.x, o.z - p.z) < 1e-6); }
  }
});

test('streets stand on land or on a deck, and bridges have water or air below', () => {
  for (const r of city.roads) for (let s = 0; s < r.len; s += 8) {
    const g = groundAt(r.xs[s], r.zs[s]);
    if (!r.isDeck(s)) assert.ok(coastAt(r.xs[s], r.zs[s]) > 2, `${r.id}@${s} is in the sea`);
    assert.ok(r.Y[s] > g - 0.1, `${r.id}@${s} is under ground`);
  }
});

test('speed traps and road works stay off bridges, exits and merges, and repeat every lap', () => {
  for (const r of loops) {
    const all = r.trapsIn(0, r.len), parts = [];
    for (let s = 0; s < r.len; s += CHUNK) parts.push(...r.trapsIn(s, Math.min(r.len, s + CHUNK)));
    assert.deepEqual(parts, all); assert.ok(all.length, r.id);
    assert.deepEqual(r.trapsIn(r.len, 2 * r.len), all.map((s) => s + r.len));
    for (const w of r.worksIn(0, r.len)) for (let s = w.a; s <= w.b; s += 4) assert.equal(r.lanesAt(s), r.lanes);
    for (const s of all) for (const j of r.junctions) assert.ok(Math.abs(r.near(s - j.at)) > 50);
  }
});

test('there are always enough scenery slots for the roads in view', () => {
  const C = [], p = {};
  for (const r of city.roads) for (let i = 0; i * CHUNK < r.len; i++) { r.toWorld(Math.min(r.len, (i + 0.5) * CHUNK), 0, p); C.push([p.x, p.z]); }
  let most = 0;
  for (const r of city.roads) for (let s = 0; s < r.len; s += 80) {
    r.toWorld(s, 0, p); let n = 0;
    for (const [x, z] of C) { const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz), f = (dx * Math.sin(p.h) + dz * Math.cos(p.h)) / (l || 1); if (l - 80 < (f > 0.25 ? 930 : f > -0.2 ? 420 : 260)) n++; }
    most = Math.max(most, n);
  }
  assert.ok(most <= SLOTS - 6, `${most} chunks in view, ${SLOTS} slots`);
});

test('sunlight fades at the horizon, switches off overnight, and returns the next day', () => {
  const amountAt = (seconds) => sunlight(Math.cos(solarAngle(seconds)));
  assert.equal(amountAt(0), 1); assert.equal(amountAt(84), 0);
  assert.equal(amountAt(DAY_CYCLE_SECONDS), amountAt(0));
  assert.equal(sunlight(-0.0001), 0); assert.equal(sunlight(0), 0);
});

test('a road keeps its number for ever: somebody online may still have yesterday\'s page open', () => {
  assert.deepEqual(city.roads.slice(0, 14).map((r) => r.id), ['beach', 'downtown', 'west', 'keys', 'macarthur', 'venetian', 'dolphin', 'flagler', 'rickenbacker', 'overtown', 'fisher', 'overseas', 'cardsound', 'krome']);
  assert.equal(city.roads.length, ORDER.length); city.roads.forEach((r, i) => { assert.equal(r.index, i); assert.equal(r.id, ORDER[i]); });
});
