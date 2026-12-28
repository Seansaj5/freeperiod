// node --test games/close-call/test/
// The Solstice R from Blender (art/solstice.bin.gz): the packed file must unpack, fit the car the game drives, and leave the view clear.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { registerHooks } from 'node:module';

registerHooks({ resolve(spec, ctx, next) { return spec === 'three' ? { url: new URL('../../../lib/three.module.min.js', import.meta.url).href, shortCircuit: true } : next(spec, ctx); } });
const { studioPut, studioModel, studioReady, studioLoad } = await import('../js/studio.js');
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

test('only the Solstice R asks for a file', async () => {
  for (const c of CARS) if (c.body.studio) assert.equal(c.id, 'solstice');
  assert.equal(await studioLoad('marlin'), false);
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
