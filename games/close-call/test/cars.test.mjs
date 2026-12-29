// node --test games/close-call/test/
// The cars packed by art/car.py (art/cars/*.gz): whichever have files must unpack, fit the car the game drives, leave the view clear, and
// say where their dials, stick and pipes are. And the loader (js/studio-cars.js) must give back what is no longer shown.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { registerHooks } from 'node:module';

registerHooks({ resolve(spec, ctx, next) { return spec === 'three' ? { url: new URL('../../../lib/three.module.min.js', import.meta.url).href, shortCircuit: true } : next(spec, ctx); } });
const { isPacked, studioHold, studioLoad, studioParts, studioPut, studioReady, studioState } = await import('../js/studio-cars.js');
const { PACKED } = await import('../js/studio-files.js');
const { contents, lumps, unpack } = await import('../js/unpack.js');
const { carGeometry } = await import('../js/models.js');
const { CARS } = await import('../js/cars.js');

const NAMES = ['light.bin.gz', 'bin.gz', 'best.bin.gz'], MOST = [1.2e6, 3e6, 12.5e6], WHEELS = ['f', 'r'].flatMap((e) => ['turn', 'turnnear', 'turnfar', 'still', 'near', 'far'].map((g) => e + g)), CABIN = ['cabin', 'wheel', 'down', 'up', 'lever'], OUTSIDE = ['half', 'halfshell', 'mid', 'midshell'];
const place = (id, level) => new URL(`../art/cars/${id}.${NAMES[level]}`, import.meta.url), tris = (g) => (g ? g.index.count / 3 : 0);
const wheels = (w) => [w, w.rear].flatMap((e) => [...e.parts, ...e.partsFar, ...e.stand, ...e.standFar]);

test('cars.js only names cars that have their files, and the list of files is up to date', (t) => {
  for (const c of CARS) if (c.body.studio && !['solstice', 'r8'].includes(c.id)) assert.ok(c.body.studio === c.id && isPacked(c.id) && PACKED[c.id].every(Boolean), `${c.id}: python3 art/car.py ${c.id}`);
  for (const c of CARS) for (const level of [0, 1, 2]) {
    const there = existsSync(place(c.id, level)); if (c.id === 'r8' || c.id === 'solstice') { assert.ok(!there); continue; }
    const mark = PACKED[c.id]?.[level] ?? null; if (there && !mark) { t.diagnostic(`${c.id}.${NAMES[level]} is there but older than the driving version: python3 art/car.py ${c.id}`); continue; }
    assert.equal(there ? createHash('sha1').update(readFileSync(place(c.id, level))).digest('hex').slice(0, 8) : null, mark, `${c.id}, ${NAMES[level]}: python3 art/car.py --list`);
  }
});

for (const [id, marks] of Object.entries(PACKED)) {
  const car = CARS.find((c) => c.id === id); if (!car) continue;
  const code = { ...car.body, studio: undefined }, b = { ...car.body, studio: id }, stand = carGeometry(code, { detail: true }), eyeOf = (E) => [E.eye[0], E.eye[1] + (E.lift ?? 0), E.eye[2]];
  const levels = [0, 1, 2].filter((l) => marks[l]), packed = levels.map((l) => readFileSync(place(id, l))), bytes = {}, heads = {};
  levels.forEach((l, i) => { bytes[l] = new Uint8Array(gunzipSync(packed[i])); heads[l] = contents(bytes[l]); });
  if (marks[0]) studioPut(id, 0, bytes[0]); if (marks[1]) studioPut(id, 1, bytes[1]);
  const sets = Object.fromEntries([0, 1].filter((l) => marks[l]).map((l) => [l, carGeometry(b, { detail: !!l })]));

  test(`${id}: every mesh unpacks to sound numbers and has a place in the game`, () => {
    for (const l of levels) for (const m of heads[l].mesh) {
      const g = unpack(bytes[l], m), name = `${NAMES[l]} ${m.group}/${m.slot}`; let far = 0, off = 0, top = 0, last = 0;
      for (const v of g.pos) far = Math.max(far, Math.abs(v) * m.step); for (const v of g.col) if (!(v >= 0 && v <= 1)) top++; for (const v of g.index) last = Math.max(last, v);
      for (let i = 0; i < g.nor.length; i += 3) off = Math.max(off, Math.abs(Math.hypot(g.nor[i], g.nor[i + 1], g.nor[i + 2]) - 1));
      assert.ok(m.level === l && far < 2.8 && off < 1e-4 && !top && last < g.n && g.index.length === m.t * 3, name);
      assert.ok([...OUTSIDE, ...WHEELS, ...CABIN].includes(m.group), name);
      if (WHEELS.includes(m.group)) assert.ok((m.group.slice(1, 5) === 'turn' ? ['paint', 'gloss', 'trim', 'metal', 'carbon', 'soft', 'leather'] : ['gloss', 'trim', 'metal', 'soft', 'leather']).includes(m.slot), name);
    }
  });

  test(`${id}: it is the size of the car the game drives`, () => {
    for (const l of levels) {
      const lo = [9, 9, 9], hi = [-9, -9, -9]; let wide = 0;
      for (const m of heads[l].mesh) if (OUTSIDE.includes(m.group)) { const P = unpack(bytes[l], m).pos, s = m.step; for (let i = 0; i < P.length; i += 3) { for (let k = 0; k < 3; k++) { const v = P[i + k] * s; lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); } if (m.slot === 'paint' && P[i + 1] * s < 0.62 * b.cab.h) wide = Math.max(wide, Math.abs(P[i]) * s); } }
      assert.ok(Math.abs(wide * 2 - b.W) < 0.06, `${NAMES[l]}: ${(wide * 2).toFixed(3)} m wide, ${b.W} in cars.js`);
      assert.ok(hi[2] - lo[2] > b.L - 0.08 && hi[2] - lo[2] < b.L + 0.18, `${NAMES[l]}: ${(hi[2] - lo[2]).toFixed(3)} m long, ${b.L} in cars.js`);
      assert.ok(lo[1] > 0.03, `${NAMES[l]}: clears the road by ${(lo[1] * 100).toFixed(1)} cm`); assert.ok(Math.abs(hi[1] - b.cab.h) < 0.2, `${NAMES[l]}: ${hi[1].toFixed(3)} m high, ${b.cab.h} in cars.js`);
    }
    for (const geo of Object.values(sets)) {
      assert.equal(geo.roofH, stand.roofH); assert.equal(geo.wheel.at.length, 4);
      geo.wheel.at.forEach((w, i) => { const s = stand.wheel.at[i]; assert.ok(w[0] * s[0] > 0 && w[3] === s[3]); for (const k of [0, 1, 2]) assert.ok(Math.abs(Math.abs(w[k]) - Math.abs(s[k])) < 0.06, `wheel ${i} axis ${k}: ${w[k]}, ${s[k]} today`); });
      for (const w of [geo.wheel, geo.wheel.rear]) { let r = 0; for (const g of w.parts) if (g) { const P = g.attributes.position.array; for (let i = 0; i < P.length; i += 3) r = Math.max(r, Math.hypot(P[i + 1], P[i + 2])); } if (r) assert.ok(Math.abs(r - b.wheel) < 0.012, `a wheel of ${r.toFixed(3)} m, ${b.wheel} in cars.js`); }
    }
  });

  test(`${id}: no version has grown out of hand, and ray tracing has room for the light one`, () => {
    levels.forEach((l, i) => assert.ok(packed[i].length < MOST[l], `${NAMES[l]}: ${(packed[i].length / 1e6).toFixed(2)} MB`));
    const all = (geo) => [...geo.parts, geo.windows, geo.lens, geo.head, geo.tail].reduce((s, g) => s + (g?.index ? tris(g) : 0), 0) + [geo.wheel, geo.wheel.rear].reduce((s, w) => s + 2 * [...w.parts, ...w.stand].reduce((n, g) => n + tris(g), 0), 0);
    if (sets[1]) assert.ok(all(sets[1]) < 400000, `driving ${all(sets[1])}`); if (sets[0]) assert.ok(all(sets[0]) < 130000, `light ${all(sets[0])}`); // 130000: the limit in rt/scene.js
    if (sets[0] && sets[1]) { const [H, L] = [sets[1], sets[0]].map((s) => [...s.parts, s.head, s.tail, ...wheels(s.wheel)]); H.forEach((g, i) => { if (g?.index && L[i]) assert.equal(g.userData.light, L[i]); }); }
    if (marks[2]) { let n = 0, t = 0; for (const p of lumps(bytes[2], heads[2], 2)) { assert.ok(p.data.length / 12 < 65536 && p.ball[3] > 0); n++; t += p.index.length / 3; } assert.equal(t, heads[2].mesh.reduce((s, m) => s + m.t, 0)); assert.ok(n < 140, `${n} lumps`); }
  });

  // (further left than 14 degrees is the windscreen pillar)
  test(`${id}: nothing hangs in the way of the road when you sit in it`, () => {
    for (const l of levels) {
      const eye = eyeOf(heads[l].car), soup = [];
      if (l < 2) { const M = studioParts(id, !!l), q = l ? 'high' : 'low'; for (const group of ['cabin', 'car']) for (const slot of M.slots(q, group)) if (group === 'cabin' || !['lens', 'glass'].includes(slot)) { const g = M.mesh(q, group, slot); soup.push([g.attributes.position.array, g.index.array, group === 'car' ? g.userData.outer : g.index.count, group + ' ' + slot]); } }
      else for (const m of heads[2].mesh) if (m.group === 'cabin') { const g = unpack(bytes[2], m); soup.push([Float32Array.from(g.pos, (v) => v * m.step), g.index, g.index.length, 'cabin ' + m.slot]); }
      for (let yaw = -26; yaw <= 14; yaw += 4) for (let pitch = -9; pitch <= 7; pitch += 2) {
        const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180, d = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
        for (const [P, I, count, name] of soup) assert.ok(!hit(P, I, count, eye, d), `${NAMES[l]}: ${name} in the way at ${yaw} degrees to the left, ${pitch} up`);
      }
    }
  });

  test(`${id}: it says where its dials, stick, lamps and pipes are`, () => {
    for (const l of levels) {
      const E = heads[l].car, near = (p, name) => assert.ok(p.length === 3 && p.every(Number.isFinite) && Math.abs(p[0]) < b.W / 2 && p[1] > 0.3 && p[1] < Math.max(1.4, b.cab.h) && p[2] > -0.8 && p[2] < 1.2, `${name}: ${p}`);
      near(E.eye, 'eye'); near(E.wheel, 'wheel'); assert.ok(Math.abs(E.wr - b.wheel) < 1e-6 && E.at.length === 2);
      for (const p of [E.dials ?? []].flat()) { near(p.at, 'dials'); assert.ok(p.size.length === 2); }
      for (const s of E.screens ?? []) { near(s.at, s.show); assert.ok(typeof s.show === 'string'); }
      if (heads[l].mesh.some((m) => m.group === 'lever')) { near(E.lever.at, 'lever'); assert.ok(E.lever.len > 0.05 && E.lever.len < 0.4); }
      for (const p of E.exhausts) assert.ok(p.length >= 3 && p[0] >= 0 && p[2] < 0 && p[2] > -b.L / 2 - 0.2, `pipe: ${p}`);
      if (heads[l].mirror) { assert.ok(heads[l].mirror.length > 7); for (const [x, y, z] of heads[l].mirror) assert.ok(x > b.W / 2 - 0.25 && x < b.W / 2 + 0.4 && y > 0.6 && y < 1.5 && z > -0.2 && z < 1.4, `mirror ${x}, ${y}, ${z}`); }
    }
  });
}

test('models no longer shown are freed, and only what is needed is fetched', async (t) => {
  const id = Object.keys(PACKED).find((k) => PACKED[k][0]); if (!id) return t.skip('no packed car yet');
  t.mock.timers.enable({ apis: ['setTimeout'] }); globalThis.window ??= {}; let now = 0; t.mock.method(performance, 'now', () => now); const wait = (s) => { for (let i = 0; i < s; i++) { now += 1000; t.mock.timers.tick(1000); } };
  studioPut(id, 0, new Uint8Array(gunzipSync(readFileSync(place(id, 0)))));
  const one = studioHold(id, false), two = studioHold(id, false); wait(120); assert.ok(studioReady(id, false), 'in use');
  one(); one(); wait(120); assert.ok(studioReady(id, false), 'still used by the other'); assert.equal(studioState()[id + 0].users, 1);
  two(); wait(10); assert.ok(studioReady(id, false), 'kept for a moment'); wait(120); assert.ok(!studioReady(id, false), 'freed');
  const file = readFileSync(place(id, 0)), net = t.mock.method(globalThis, 'fetch', async () => new Response(file)); let came = null; studioLoad(id, false).then((ok) => { came = ok; });
  for (let i = 0; i < 3000 && came === null; i++) { t.mock.timers.tick(5); await new Promise(setImmediate); }
  assert.equal(came, true); assert.ok(studioParts(id, false).slots('low', 'car').length > 2 && studioParts(id, false).car.eye && !studioReady(id), 'fetched and unpacked'); net.mock.restore(); wait(120); assert.ok(!studioReady(id, false));
  const asked = []; t.mock.method(globalThis, 'fetch', async (u) => { asked.push(String(u)); throw Error('offline'); }); t.mock.method(console, 'warn', () => {});
  assert.equal(await studioLoad(id, false), false); assert.equal(asked.length, 1); assert.match(asked[0], new RegExp(`/art/cars/${id}\\.light\\.bin\\.gz\\?v=${PACKED[id][0]}$`));
});

/** Does a ray hit the front of any of the first `count` corners' triangles? */
function hit(P, I, count, o, d) {
  for (let i = 0; i < count; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
    if (P[a + 2] < o[2] && P[b + 2] < o[2] && P[c + 2] < o[2]) continue;
    const e1x = P[b] - P[a], e1y = P[b + 1] - P[a + 1], e1z = P[b + 2] - P[a + 2], e2x = P[c] - P[a], e2y = P[c + 1] - P[a + 1], e2z = P[c + 2] - P[a + 2];
    const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz;
    if (det < 1e-12) continue;
    const tx = o[0] - P[a], ty = o[1] - P[a + 1], tz = o[2] - P[a + 2], u = (tx * px + ty * py + tz * pz) / det;
    if (u < 0 || u > 1) continue;
    const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
    if (v >= 0 && u + v <= 1 && (e2x * qx + e2y * qy + e2z * qz) / det > 0.02) return true;
  }
  return false;
}
