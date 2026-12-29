// node --test games/close-call/test/
// The cars from Blender (art/solstice.bin.gz, art/r8.bin.gz, art/r8-best.bin.gz): the packed files must unpack, fit the car the game
// drives, and leave the view clear.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { registerHooks } from 'node:module';

registerHooks({ resolve(spec, ctx, next) { return spec === 'three' ? { url: new URL('../../../lib/three.module.min.js', import.meta.url).href, shortCircuit: true } : next(spec, ctx); } });
const { studioPut, studioModel, studioReady, studioLoad, studioFetchBest } = await import('../js/studio.js');
const { isPacked } = await import('../js/studio-cars.js'); // the other cars from Blender: see cars.test.mjs
const { contents, lumps, unpack } = await import('../js/unpack.js');
const { carGeometry } = await import('../js/models.js');
const { carById, CARS } = await import('../js/cars.js');

const car = carById('solstice'), b = car.body, tris = (g) => (g ? g.index.count / 3 : 0);
const stand = carGeometry(b, { detail: true }); // made in code: what is used until the file is here
assert.equal(studioReady('solstice'), false);
const raw = gunzipSync(readFileSync(new URL('../art/solstice.bin.gz', import.meta.url)));
studioPut('solstice', raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
const M = studioModel('solstice'), GROUPS = ['car', 'turn', 'still', 'near', 'far', 'cabin', 'wheel', 'down', 'up'];
const sets = { high: carGeometry(b, { detail: true }), low: carGeometry(b, { detail: false }) };

test('every mesh in the file unpacks to sound numbers', () => {
  for (const q of ['high', 'low']) for (const group of GROUPS) for (const slot of M.slots(q, group)) {
    const g = M.mesh(q, group, slot), P = g.attributes.position.array, V = g.attributes.normal.array, C = g.attributes.color.array, name = `${q}/${group}/${slot}`;
    assert.ok(P.every(Number.isFinite) && C.every((v) => v >= 0 && v <= 1), name);
    for (let i = 0; i < V.length; i += 3) assert.ok(Math.abs(Math.hypot(V[i], V[i + 1], V[i + 2]) - 1) < 1e-4, `${name}: normal ${i / 3}`);
    assert.ok(g.index.array.every((i) => i < P.length / 3), `${name}: index`);
    assert.ok(g.userData.outer % 3 === 0 && g.userData.outer <= g.index.count, `${name}: outer`);
  }
});

test('it is the size of the car the game drives', () => {
  for (const [q, geo] of Object.entries(sets)) {
    const lo = [9, 9, 9], hi = [-9, -9, -9];
    for (const g of [...geo.parts, geo.windows, geo.head, geo.tail]) { if (!g) continue; const P = g.attributes.position.array; for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); } }
    const paint = geo.parts[0].attributes.position.array, wide = paint.reduce((m, v, i) => (i % 3 === 0 && paint[i + 1] < 0.8 ? Math.max(m, Math.abs(v)) : m), 0);
    assert.ok(Math.abs(wide * 2 - b.W) < 0.04, `${q}: ${(wide * 2).toFixed(3)} m wide, ${b.W} in cars.js`);
    assert.ok(hi[2] - lo[2] > b.L - 0.05 && hi[2] - lo[2] < b.L + 0.15, `${q}: ${(hi[2] - lo[2]).toFixed(3)} m long`);
    assert.ok(lo[1] > 0.03, `${q}: clears the road by ${(lo[1] * 100).toFixed(1)} cm`);
    assert.ok(Math.abs(geo.roofH - stand.roofH) < 1e-9 && hi[1] < b.cab.h + 0.12);
    assert.equal(geo.wheel.at.length, 4);
    geo.wheel.at.forEach((w, i) => { assert.ok(w[0] * stand.wheel.at[i][0] > 0 && w[3] === stand.wheel.at[i][3]); for (const k of [0, 1, 2]) assert.ok(Math.abs(Math.abs(w[k]) - Math.abs(stand.wheel.at[i][k])) < 0.02, `${q}: wheel ${i} axis ${k}`); });
  }
});

test('the light version is light, and neither has grown out of hand', () => {
  const all = (geo) => [...geo.parts, geo.windows, geo.lens, geo.head, geo.tail].reduce((s, g) => s + tris(g), 0) + 4 * (geo.wheel.parts.reduce((s, g) => s + tris(g), 0) + tris(geo.wheel.brakes));
  assert.ok(all(sets.high) < 230000, `high ${all(sets.high)}`); assert.ok(all(sets.low) < 56000, `low ${all(sets.low)}`);
  assert.ok(raw.length < 9e6 && readFileSync(new URL('../art/solstice.bin.gz', import.meta.url)).length < 2.8e6);
});

// (further left than 14 degrees is the windscreen pillar)
test('nothing hangs in the way of the road when you sit in it', () => {
  const eye = [0.394, 1.188, 0.012];
  for (const q of ['high', 'low']) {
    const soup = [];
    for (const slot of M.slots(q, 'cabin')) soup.push([M.mesh(q, 'cabin', slot), null, slot]);
    for (const slot of M.slots(q, 'car')) if (slot !== 'lens') { const g = M.mesh(q, 'car', slot); soup.push([g, g.userData.outer, slot]); }
    for (let yaw = -26; yaw <= 14; yaw += 4) for (let pitch = -9; pitch <= 7; pitch += 2) {
      const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180, d = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
      for (const [g, outer, slot] of soup) assert.ok(!hit(g, outer ?? g.index.count, eye, d), `${q}: ${slot} in the way at ${yaw}, ${pitch} degrees`);
    }
  }
});

test('of the cars here only the Solstice R and the R8 ask for a file', async () => {
  for (const c of CARS) if (c.body.studio && !isPacked(c.id)) assert.ok(c.id === c.body.studio && ['solstice', 'r8'].includes(c.id), c.id);
  assert.equal(await studioLoad('marlin'), false); assert.equal(await studioFetchBest('solstice'), false);
});

// ---- the R8: packed tighter (js/unpack.js), with wheels of its own at the back, and a second file for the two top settings
const file = (name) => readFileSync(new URL('../art/' + name, import.meta.url)), r8 = { ...carById('r8'), body: { ...carById('r8').body, studio: undefined } }, stand8 = carGeometry(r8.body, { detail: true });
const packed = { base: file('r8.bin.gz'), best: file('r8-best.bin.gz') }, bytes = { base: new Uint8Array(gunzipSync(packed.base)), best: new Uint8Array(gunzipSync(packed.best)) }, heads = { base: contents(bytes.base), best: contents(bytes.best) };
r8.body = { ...r8.body, studio: 'r8' }; studioPut('r8', bytes.base);
const M8 = studioModel('r8'), W8 = ['f', 'r'].flatMap((e) => ['turn', 'turnnear', 'turnfar', 'still', 'near', 'far'].map((g) => e + g)), CAB = ['cabin', 'wheel', 'down', 'up'];
const sets8 = { high: carGeometry(r8.body, { detail: true }), low: carGeometry(r8.body, { detail: false }) };
const wheels8 = (w) => [w, w.rear].flatMap((e) => [...e.parts, ...e.partsFar, ...e.stand, ...e.standFar]);

test('R8: every mesh of both files unpacks to sound numbers', () => {
  for (const [k, levels] of [['base', [0, 1]], ['best', [2]]]) {
    assert.deepEqual([...new Set(heads[k].mesh.map((m) => m.level))].sort(), levels);
    for (const m of heads[k].mesh) {
      const g = unpack(bytes[k], m), name = `${m.level}/${m.group}/${m.slot}`; let far = 0, off = 0, top = 0, last = 0;
      for (const v of g.pos) far = Math.max(far, Math.abs(v) * m.step); for (const v of g.col) if (!(v >= 0 && v <= 1)) top++; for (const v of g.index) last = Math.max(last, v);
      for (let i = 0; i < g.nor.length; i += 3) off = Math.max(off, Math.abs(Math.hypot(g.nor[i], g.nor[i + 1], g.nor[i + 2]) - 1));
      assert.ok(far < 2.5 && off < 1e-4 && !top && last < g.n && g.index.length === m.t * 3, name);
    }
  }
  assert.throws(() => contents(bytes.base.subarray(0, bytes.base.length - 1)), /Broken/);
});

test('R8: everything in the files has a place in the game', () => {
  for (const q of ['high', 'low']) for (const k of M8.made.keys()) { const [model, group, slot] = k.split('/'); if (model !== q) continue; assert.ok(['car', ...W8, ...CAB].includes(group), k);
    if (group !== 'car' && !CAB.includes(group)) assert.ok((group.slice(1, 5) === 'turn' ? ['paint', 'gloss', 'trim', 'metal', 'carbon'] : ['gloss', 'trim', 'metal']).includes(slot), k); }
  const drawn = (geo) => [...geo.parts, geo.windows, geo.lens, geo.head, geo.tail].reduce((s, g) => s + tris(g), 0);
  for (const q of ['high', 'low']) assert.equal(drawn(sets8[q]), heads.base.mesh.filter((m) => m.level === (q === 'high' ? 1 : 0)).reduce((s, m) => s + m.t * ({ half: 2, halfshell: 2, mid: 1, midshell: 1 }[m.group] ?? 0), 0), q);
  for (const m of heads.best.mesh) assert.ok(['half', 'halfshell', 'mid', 'midshell', ...W8, ...CAB].includes(m.group), m.group);
});

test('R8: it is the size of the car the game drives, at every level', () => {
  const size = (list, name) => {
    const lo = [9, 9, 9], hi = [-9, -9, -9]; let wide = 0;
    for (const [P, s, mirrored, paint] of list) for (let i = 0; i < P.length; i += 3) { const x = P[i] * s, y = P[i + 1] * s; for (let k = 0; k < 3; k++) { const v = P[i + k] * s; lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); } if (mirrored) lo[0] = Math.min(lo[0], -x); if (paint && y < 0.8) wide = Math.max(wide, Math.abs(x)); }
    assert.ok(Math.abs(wide * 2 - r8.body.W) < 0.05, `${name}: ${(wide * 2).toFixed(3)} m wide, ${r8.body.W} in cars.js`);
    assert.ok(hi[2] - lo[2] > r8.body.L - 0.05 && hi[2] - lo[2] < r8.body.L + 0.15, `${name}: ${(hi[2] - lo[2]).toFixed(3)} m long`);
    assert.ok(Math.abs(hi[0] + lo[0]) < 0.03, `${name}: crooked`); assert.ok(lo[1] > 0.03, `${name}: clears the road by ${(lo[1] * 100).toFixed(1)} cm`); assert.ok(hi[1] < r8.body.cab.h + 0.12, `${name}: ${hi[1].toFixed(3)} m high`);
  };
  for (const [q, geo] of Object.entries(sets8)) {
    size([...geo.parts, geo.windows, geo.head, geo.tail].filter(Boolean).map((g) => [g.attributes.position.array, 1, false, g === geo.parts[0]]), q); assert.equal(geo.roofH, stand8.roofH);
    geo.wheel.at.forEach((w, i) => { const s = stand8.wheel.at[i]; assert.ok(w[0] * s[0] > 0 && w[3] === s[3]); for (const k of [0, 1, 2]) assert.ok(Math.abs(Math.abs(w[k]) - Math.abs(s[k])) < 0.03, `${q}: wheel ${i} axis ${k}`); });
    for (const w of [geo.wheel, geo.wheel.rear]) { let r = 0; for (const g of w.parts) if (g) { const P = g.attributes.position.array; for (let i = 0; i < P.length; i += 3) r = Math.max(r, Math.hypot(P[i + 1], P[i + 2])); } assert.ok(Math.abs(r - r8.body.wheel) < 0.008, `${q}: a wheel of ${r.toFixed(3)} m`); }
  }
  size(heads.best.mesh.filter((m) => /^(half|mid)/.test(m.group)).map((m) => [unpack(bytes.best, m).pos, m.step, m.group.startsWith('half'), m.slot === 'paint']), 'best');
});

test('R8: neither file has grown out of hand, and ray tracing has room for the light version', () => {
  const all = (geo) => [...geo.parts, geo.windows, geo.lens, geo.head, geo.tail].reduce((s, g) => s + tris(g), 0) + [geo.wheel, geo.wheel.rear].reduce((s, w) => s + 2 * [...w.parts, ...w.stand].reduce((n, g) => n + tris(g), 0), 0);
  assert.ok(packed.base.length < 3e6, `r8.bin.gz ${packed.base.length}`); assert.ok(packed.best.length < 12.5e6, `r8-best.bin.gz ${packed.best.length}`);
  assert.ok(all(sets8.high) < 400000, `high ${all(sets8.high)}`); assert.ok(all(sets8.low) < 130000, `low ${all(sets8.low)}`); // 130000: the limit in rt/scene.js
  const H = sets8.high, L = sets8.low; [...H.parts, H.head, H.tail, ...wheels8(H.wheel)].forEach((g, i) => { if (g) assert.equal(tris(g.userData.light), tris([...L.parts, L.head, L.tail, ...wheels8(L.wheel)][i])); });
});

test('R8: the finest version comes in lumps the graphics card can take one at a time', () => {
  let n = 0, t = 0; for (const l of lumps(bytes.best, heads.best, 2)) { assert.ok(l.data.length / 12 < 65536); assert.equal(l.index.reduce((m, v) => Math.max(m, v), 0) < l.data.length / 12, true); assert.ok(l.ball[3] > 0 && l.step * 32767 < 2.6); if (['carbon', 'soft', 'leather'].includes(l.slot)) assert.equal(l.uv.length, l.data.length / 6); n++; t += l.index.length / 3; }
  assert.equal(t, heads.best.mesh.reduce((s, m) => s + m.t, 0)); assert.ok(n < 120, `${n} lumps`);
});

// (further left than 14 degrees is the windscreen pillar)
test('R8: nothing hangs in the way of the road when you sit in it', () => {
  const eye = [0.362, 1.188, -0.053], own = heads.best.mesh.filter((m) => m.group === 'cabin').map((m) => { const g = unpack(bytes.best, m); return [{ attributes: { position: { array: Float32Array.from(g.pos, (v) => v * m.step) } }, index: { array: g.index, count: g.index.length } }, null, 'best ' + m.slot]; });
  for (const q of ['high', 'low', 'best']) {
    const soup = q === 'best' ? own : M8.slots(q, 'cabin').map((slot) => [M8.mesh(q, 'cabin', slot), null, slot]);
    if (q !== 'best') for (const slot of M8.slots(q, 'car')) if (slot !== 'lens' && slot !== 'glass') { const g = M8.mesh(q, 'car', slot); soup.push([g, g.userData.outer, slot]); }
    for (let yaw = -26; yaw <= 14; yaw += 4) for (let pitch = -9; pitch <= 7; pitch += 2) {
      const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180, d = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
      for (const [g, outer, slot] of soup) assert.ok(!hit(g, outer ?? g.index.count, eye, d), `${q}: ${slot} in the way at ${yaw}, ${pitch} degrees`);
    }
  }
});

test('R8: the door mirror shows the view behind on the glass of the model', () => {
  assert.ok(M8.mirror.length > 11); for (const [x, y, z] of M8.mirror) assert.ok(x > 0.8 && x < 1.12 && y > 0.78 && y < 1 && z > 0.45 && z < 0.8);
});

/** Does a ray hit the front of any of the first `count` corners' triangles? */
function hit(g, count, o, d) {
  const P = g.attributes.position.array, I = g.index.array;
  for (let i = 0; i < count; i += 3) {
    const a = I[i] * 3, b2 = I[i + 1] * 3, c = I[i + 2] * 3;
    if (P[a + 2] < o[2] && P[b2 + 2] < o[2] && P[c + 2] < o[2]) continue;
    const e1x = P[b2] - P[a], e1y = P[b2 + 1] - P[a + 1], e1z = P[b2 + 2] - P[a + 2], e2x = P[c] - P[a], e2y = P[c + 1] - P[a + 1], e2z = P[c + 2] - P[a + 2];
    const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz;
    if (det < 1e-12) continue;
    const tx = o[0] - P[a], ty = o[1] - P[a + 1], tz = o[2] - P[a + 2], u = (tx * px + ty * py + tz * pz) / det;
    if (u < 0 || u > 1) continue;
    const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
    if (v >= 0 && u + v <= 1 && (e2x * qx + e2y * qy + e2z * qz) / det > 0.02) return true;
  }
  return false;
}
