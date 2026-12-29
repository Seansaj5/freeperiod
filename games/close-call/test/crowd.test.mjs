// The people on the pavements: where they may be, that they stay there, how they walk, and that a seed always gives the same crowd.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { gunzipSync } from 'node:zlib';

registerHooks({ resolve(spec, ctx, next) { return spec === 'three' ? { url: new URL('../../../lib/three.module.min.js', import.meta.url).href, shortCircuit: true } : next(spec, ctx); } });
const { City } = await import('../js/city.js'), { MAPS } = await import('../js/maps.js'), { Chunk } = await import('../js/chunk.js'), { coastAt } = await import('../js/land.js');
const { BODIES, BODY, Way, cellOf, company, fullness, stays, strip, walkers } = await import('../js/crowd-plan.js'), M = await import('../js/crowd-moves.js');
const { Crowd } = await import('../js/crowd.js'), { slab } = await import('../js/crowd-solid.js'), { FIELDS } = await import('../js/crowd-draw.js'), { light } = await import('../js/shade.js');
const city = new City(1729, MAPS.keys), v = {};

/** The road somebody at (x, y, z) stands on, worked out the slow way. */
const roads = city.roads.map((r) => ({ r, s: Array.from({ length: Math.ceil(r.len / 4) }, (_, i) => i * 4) }));
function roadAt(x, y, z) {
  for (const { r, s } of roads) for (const k of s) {
    const dx = x - r.xs[k], dz = z - r.zs[k]; if (dx * dx + dz * dz > 900 || Math.abs(r.Y[k] - y) > 2) continue;
    const d = -Math.cos(r.H[k]) * dx + Math.sin(r.H[k]) * dz; if (dx * dx + dz * dz - d * d < 9 && Math.abs(d) < r.wallAt(k, d > 0 ? 1 : -1)) return r.id + '@' + k;
  }
  return null;
}

test('no pavement anywhere on the map has an open cell on a lane or in the water', () => {
  let open = 0, cells = 0;
  for (const r of city.roads) for (let i = 0; (i + 1) * 160 < r.len; i += r.loop ? 7 : 2) for (const side of [-1, 1]) for (const [a, b] of [[0.5, 4.7], [3, 12]]) {
    const w = strip(new Chunk(r, i, 0), side, a, b, 0.1, { kerb: -1 }).open();
    for (let k = 0; k < w.n; k += 5) for (const l of [0, w.L >> 1, w.L - 1]) { cells++; if (w.shut[k * w.L + l]) continue; open++; w.place(k, w.side(l), v); const x = v.x + w.ox, z = v.z + w.oz; assert.equal(roadAt(x, v.y, z), null, `${r.id} ${i} ${side} ${a}`); assert.ok(coastAt(x, z) > 0, 'in the water'); }
  }
  assert.ok(open > cells * 0.3, `${open} of ${cells} cells are open`);
});

test('whoever is let onto a way has somewhere to go, and a closed way leads nowhere', () => {
  const w = new Way(Array.from({ length: 60 * 3 }, (_, i) => (i % 3 === 2 ? i / 3 | 0 : 0)), 3.6); w.block(0, 30, 9, 0.5, 0); w.open(); // a wall across the middle
  assert.equal(w.good(10, 3), true); assert.equal(w.good(30, 3), false); let far = 0; for (let l = 0; l < w.L; l++) far = Math.max(far, w.on[5 * w.L + l]); assert.ok(far > 20 && far < 26);
  for (const e of walkers(w, 5, 3)) assert.ok(w.good(e.i, e.l));
});

test('the same seed gives the same people; another one gives others; no two neighbours are twins', () => {
  const way = () => strip(new Chunk(city.byId.beach, 5, 0), 1, 3.55, 7.05, 0.18, { kerb: -1, busy: 20 }).open(), tell = (L) => JSON.stringify(L.map((e) => [e.i, e.l, e.dir, e.type, e.rank, e.who, e.mates]));
  const a = walkers(way(), 99), b = walkers(way(), 99), c = walkers(way(), 100); assert.ok(a.length > 12); assert.equal(tell(a), tell(b)); assert.notEqual(tell(a), tell(c));
  const all = a.flatMap((e) => [e.who, ...(e.mates || [])]); assert.equal(new Set(all.map((p) => [p.body, p.shirt, p.skin, p.k.toFixed(3)].join())).size, all.length);
  for (const [d, k, n] of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) for (const kind of ['pave', 'prom', 'sand', 'calm']) { const f = fullness(kind, d, k, n); assert.ok(f > 0.1 && f <= 1.1); }
  assert.ok(fullness('pave', 0, 1, 0) > fullness('pave', 1, 0, 0) && fullness('pave', 0, 0, 1) > fullness('pave', 1, 0, 0), 'busier in the evening');
});

test('a planted foot stays where it is: steps are as long as the way they carry', () => {
  const out = new Float32Array(M.WIDE * 4), at = (b, p) => { const o = M.BONES.indexOf(b) * 12; return [0, 4, 8].map((r) => out[o + r] * p[0] + out[o + r + 1] * p[1] + out[o + r + 2] * p[2] + out[o + r + 3]); };
  for (const clip of ['stroll', 'walk', 'brisk', 'jog', 'carry', 'scroll', 'ring', 'leadon', 'board']) for (let s = 0; s < M.STYLES.length; s++) for (const k of ['L', 'R']) {
    const S = M.strideOf(clip, s), rest = M.restJoint(s, 'foot' + k), heel = [rest[0], 0.005, rest[2] - 0.055], ball = [rest[0], 0.005, rest[2] + 0.105], n = 200, long = clip === 'jog' ? 0.34 : 0.58; let was = null, slide = 0, low = 1; // the share of a loop that a foot carries
    for (let i = 0; i <= n * long; i++) {
      M.bonesAt(clip, (i / n + (k === 'L' ? 0.5 : 0)) % 1, s, out); const spots = [at('foot' + k, heel), at('foot' + k, ball)]; for (const p of spots) low = Math.min(low, p[1]);
      const now = spots.map((p) => [p[0], p[1], p[2] + S * (i / n)]); // on the pavement, not on the spot
      if (was) { const j = now[0][1] < now[1][1] ? 0 : 1, d = Math.hypot(now[j][0] - was[j][0], now[j][2] - was[j][2]); slide += d; } was = now;
    }
    assert.ok(slide < 0.03, `${clip} ${s}: slides ${(slide * 100).toFixed(1)} cm a step`); assert.ok(low > -0.02, `${clip} ${s}: a foot ${low} below the ground`);
  }
});

test('every clip is made of numbers, and comes round to where it began', () => {
  const { data, wide, rows } = M.bake(); assert.equal(data.length, wide * rows * 4); assert.ok(data.every(Number.isFinite)); assert.ok(Object.keys(M.CLIPS).length >= 20);
  const a = new Float32Array(M.WIDE * 4), b = new Float32Array(M.WIDE * 4);
  for (const [name, c] of Object.entries(M.CLIPS)) if (!c.once) { M.bonesAt(name, 0, 0, a); M.bonesAt(name, 0.9999, 0, b); for (let i = 0; i < a.length; i++) assert.ok(Math.abs(a[i] - b[i]) < 0.03, name); }
});

test('the bodies in the file stand on the same bones as the moves', () => {
  const raw = gunzipSync(readFileSync(new URL('../art/city-crowd.bin.gz', import.meta.url))), n = raw.readUInt32LE(0), head = JSON.parse(raw.subarray(4, 4 + n)); assert.deepEqual(head.bones, M.BONES);
  const JOINT = { sho: 'arm', elb: 'fore', wr: 'hand', hip: 'thigh', knee: 'shin', ank: 'foot' };
  for (const b of BODIES) { const p = head.people['walk_' + b] || head.people[b]; for (const [k, q] of Object.entries(p.rest)) { const j = M.restJoint(BODY[b].style, JOINT[k.slice(0, -1)] + k.slice(-1)); for (let i = 0; i < 3; i++) assert.ok(Math.abs(j[i] - q[i]) < 0.008, `${b} ${k}`); } assert.ok(Math.abs(p.k - BODY[b].k) < 1e-3); }
  assert.deepEqual([...'abcdefghijkl'].filter((k) => stays('person_' + k)), ['i', 'j']); // only who lies on a towel stays a statue
  assert.deepEqual(slab([-1, 0, -2, 1, 0, -2, 0, 3, 2], [0, 1, 2]), slab([-1, 0, -2, 1, 0, -2, 0, 3, 2], [0, 1, 2])); assert.equal(slab([-1, 0, -2, 1, 0, -2, 0, 0.1, 2], [0, 1, 2]), null);
});

/** A crowd without a picture: the real one, on a real street. */
function street(id, i, a, b, hour) {
  light.uHour.value.set(...hour); const group = { position: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.z = z; } }, updateMatrixWorld() {} }, w = { eye: { x: 0, z: 0 }, wet: 0 };
  const k = new Crowd({ graphics: null, hi: true, w }); [k.share, k.most, k.near, k.mid, k.here] = [1, 360, 16, 62, 250]; const set = { n: 0 }; k.folk = { data: new Float32Array(k.most * FIELDS), group, fine: true, byName: new Map([...BODIES].flatMap((q) => [[q + 1, set], [q + 2, set]])), begin() {}, put() {}, end() {}, send() {}, dispose() {} }; k.start();
  const c = new Chunk(city.byId[id], i, 0); c.middle = c.at((c.s0 + c.s1) / 2, 0); k.begin(c); for (const side of [-1, 1]) k.walk(c, side, a, b, 0.1, { kerb: -1, busy: 20 }); const p = c.at((c.s0 + c.s1) / 2, 0); for (let q = 0; q < 12; q++) k.solid(0, ...(({ x, z }) => [x, z])(c.spot(c.s0 + 8 + q * 12, q % 2 ? 1 : -1, a + 1 + (q % 3) * 0.7)), 0.4);
  k.update(p, { x: 0, y: 0, z: 1 }); const cam = { position: { x: p.x, y: 5, z: p.z } }; w.eye.x = p.x; w.eye.z = p.z; let t = 0; return { k, w, c, run(secs, each) { for (const end = t + secs; t < end; t += 1 / 30) { k.tick(t, cam); each?.(t); } } };
}
test('two minutes on a busy street: they walk, stop and talk, and nobody steps on the road or into a post', () => {
  const { k, w, c, run } = street('west', 2, 0.5, 4.6, [0, 1, 0]), far = new Map(), did = new Set(), start = c.at(c.s0 + 20, 0); let n = 0;
  run(120, (t) => {
    if (t > 40 && t < 80) { const at = c.at(Math.min(c.s1 - 1, c.s0 + (t - 40) * 20), 5); w.eye.x = at.x; w.eye.z = at.z; } if (Math.abs(t - 60) < 0.02) k.honk(start.x, start.z);
    if (n++ % 15) return; const g = k.folk.group.position;
    for (const p of k.live) {
      did.add(p.clip.name); const x = p.at.x + g.x, z = p.at.z + g.z; assert.ok(Number.isFinite(x + z + p.h + p.a) && p.a >= 0 && p.a < 1); if (n % 60 === 1) assert.equal(roadAt(x, p.at.y, z), null, `${p.clip.name} on the road after ${t.toFixed(0)} s`);
      for (let i = 0; i < k.blocks.get(0).solids.length; i += 7) { const S = k.blocks.get(0).solids; assert.ok(Math.hypot(S[i + 1] - x, S[i + 3] - z) > 0.38, `${p.clip.name} ${p.state} inside a post`); }
      const q = far.get(p) || far.set(p, { x, z, d: 0, who: p.who }).get(p); if (q.who === p.who) q.d = Math.max(q.d, Math.hypot(x - q.x, z - q.z));
    }
  });
  const L = [...far.values()]; assert.ok(L.length > 40, `${L.length} people`); assert.ok(L.filter((q) => q.d > 25).length > L.length * 0.6, 'most get somewhere'); assert.ok(did.size >= 10, [...did].join(' '));
});
test('company: whoever waits, dances or sweeps stands on open pavement, off every road, and never where somebody is already', () => {
  let bus = 0, club = 0, work = 0, sat = 0;
  for (const id of ['beach', 'downtown', 'west', 'keys']) for (let i = 1; i < 12; i++) {
    const c = new Chunk(city.byId[id], i, 0), w = strip(c, 1, 0.5, 4.7, 0.1, { kerb: -1, busy: 20 }), props = []; for (let k = 0; k < 5; k++) { const q = c.spot(c.s0 + 20 + k * 28, 1, 3.6), h = c.at(c.s0 + 20 + k * 28, 0).h ?? 0; props.push(k % 2 ? 'street/bench' : 'west/bus_stop', q.x, w.y[20], q.z, h, 1, 1); }
    w.open(); const taken = (x, z, r) => Math.hypot(x - props[1], z - props[3]) < r, L = company([w], props, 7 * i, taken); assert.equal(JSON.stringify(L), JSON.stringify(company([w], props, 7 * i, taken)));
    for (const { still: q, clip, kind } of L) { if (kind === 'club') club++; else if (clip === 'sweep') work++; else if (q.name === 'person_g' || q.name === 'person_h') sat++; else bus++; assert.equal(roadAt(q.x, q.y, q.z), null, `${id} ${i} ${clip}`); assert.ok(!taken(q.x, q.z, 0.75)); if (kind) assert.ok(cellOf([w], q.x, q.z), `${id} ${i} ${clip} off the pavement`); }
  }
  assert.ok(bus > 5 && club > 10 && work > 5 && sat > 5, [bus, club, work, sat].join(' '));
});
test('a car close by, a horn: some step back, some wave, heads turn, and everybody keeps off the road', () => {
  const { k, w, c, run } = street('west', 2, 0.5, 4.7, [0, 1, 0]), b = k.blocks.get(0), did = new Set(); let turned = 0;
  for (let i = 0; i < 14; i++) { const s = c.s0 + 12 + i * 9, q = c.spot(s, 1, 1.2 + (i % 3) * 0.5), m = c.at(s, 0); b.stills.push({ name: 'person_' + 'bcd'[i % 3], x: q.x, y: q.y + 0.1, z: q.z, ry: Math.atan2(m.x - q.x, m.z - q.z), k: 1 }); }
  run(8); run(40, (t) => { const at = c.at(c.s0 + ((t * 22) % 158), 8); w.eye.x = at.x; w.eye.z = at.z; for (const p of k.live) if (p.state === 4) { did.add(p.clip.name); assert.equal(roadAt(p.at.x + k.group.x, p.at.y, p.at.z + k.group.z), null); } });
  assert.ok(did.has('back') && did.has('wave'), [...did].join(' ')); w.eye.x += 900; run(3); k.honk(c.at(c.s0 + 70, 8).x, c.at(c.s0 + 70, 8).z); run(1.2); for (const p of k.live) if (Math.abs(p.look) > 0.25) turned++; assert.ok(turned > 8, `${turned} heads turned`);
});
test('the same street twice: the same people at the same place', () => {
  const tell = () => { const s = street('keys', 3, 2.05, 6.85, [0, 0, 1]); s.run(20); return JSON.stringify(s.k.live.map((p) => [p.who.body, p.who.shirt, p.clip.name, p.at.x.toFixed(3), p.at.z.toFixed(3)])); }; const a = tell(); assert.ok(a.length > 400); assert.equal(a, tell());
});
