// node --test games/close-call/test/
// The view from the driver's seat: nothing of the car's own roof or glass may draw across it. And the map list.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

// models.js imports 'three' through the page's import map; point node at the same file
registerHooks({ resolve(spec, ctx, next) { return spec === 'three' ? { url: new URL('../../../lib/three.module.min.js', import.meta.url).href, shortCircuit: true } : next(spec, ctx); } });
const { carGeometry, bodyShape, GLASS } = await import('../js/models.js');
const { buildHand } = await import('../js/glove.js');
const { MeshBasicMaterial, Vector3 } = await import('three');
const { CARS } = await import('../js/cars.js');
const { MAPS, MAP_LIST } = await import('../js/maps.js');

test('the roof meets the windscreen and the rear screen without a step', () => {
  // A step up at the top of the windscreen faces the driver's seat and shows as a line across the view.
  for (const car of CARS) {
    const b = car.body, sh = bodyShape(b), top = (t) => sh.section(t).pts[8][1];
    for (const [name, t] of [['windscreen', b.cab.f1], ['rear screen', b.cab.r1]]) {
      const step = Math.abs(top(t + 1e-4) - top(t - 1e-4));
      assert.ok(step < 0.003, `${car.id}: ${(step * 100).toFixed(1)} cm step where the roof meets the ${name}`);
    }
  }
});

test('every car keeps its roof and glass apart, so the seat view can leave them out', () => {
  for (const car of CARS) {
    const b = car.body, sh = bodyShape(b), hl = b.L / 2, geo = carGeometry(b, { detail: true });
    const clampT = (z) => Math.min(b.cab.f0 - 0.004, Math.max(b.cab.r0 + 0.012, (z + hl) / b.L));
    let shellGlass = 0;
    geo.parts.forEach((g, slot) => {
      if (!g) return;
      const P = (g.index ? g.toNonIndexed() : g).getAttribute('position'), outer = g.userData.outer;
      assert.ok(Number.isInteger(outer) && outer % 3 === 0 && outer <= P.count, `${car.id}: slot ${slot} has a whole number of triangles before the shell`);
      if (slot === GLASS) shellGlass = P.count - outer;
      // What is still drawn from the seat: no triangle of it may sit over the front of the cabin, above the base
      // of the glass. (The mirrors hang outside the glass line, the hood is beyond the screen, and roof spoilers
      // and fins are behind the driver's head.)
      for (let i = 0; i < outer; i += 3) {
        const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3;
        const t = (z + hl) / b.L;
        if (t <= (b.cab.r1 + b.cab.f1) / 2 || t >= b.cab.f0 - 0.01) continue;
        const s = sh.section(clampT(z)).pts;
        const overCabin = Math.abs(x) < s[6][0] - 0.06 && y > s[6][1] + 0.05;
        assert.ok(!overCabin, `${car.id}: slot ${slot} still draws a triangle over the cabin at x ${x.toFixed(2)} y ${y.toFixed(2)} z ${z.toFixed(2)}`);
      }
    });
    assert.ok(shellGlass > 0, `${car.id}: its windows are in the cabin shell`);
  }
});

test('every map in the list is complete, and the room server allows the same maps', () => {
  assert.deepEqual(MAP_LIST, ['keys']);
  for (const id of MAP_LIST) {
    const m = MAPS[id];
    assert.ok(m && m.id === id, `${id} is in MAPS under its own id`);
    for (const k of ['name', 'blurb', 'curve', 'hills', 'feat', 'trapEvery', 'sky', 'fog', 'hemi', 'rail', 'tube', 'paint']) assert.ok(m[k] != null, `${id} has ${k}`);
    for (const phase of ['day', 'twilight', 'night']) {
      for (const key of ['top', 'mid', 'glow', 'cloud']) assert.equal(m.sky[phase][key].length, 3);
      assert.ok(Number.isInteger(m.sky[phase].fog));
    }
    assert.ok(m.blurb.length <= 150, `${id}: the blurb fits its card`);
    if (m.feat.bridge > 0) assert.ok(m.sea != null && m.feat.bridgeLen, `${id}: bridges need a sea to cross`);
  }
  assert.equal(new Set(MAP_LIST).size, MAP_LIST.length);
  const server = readFileSync(new URL('../server/index.js', import.meta.url), 'utf8');
  const list = /const MAPS = \[([^\]]*)\]/.exec(server)[1].split(',').map((s) => s.trim().replace(/'/g, ''));
  assert.deepEqual(list, MAP_LIST, 'server MAPS matches MAP_LIST');
});

for (const hi of [false, true]) {
  test(`the ${hi ? 'high' : 'low'} detail glove is a closed surface with an independently animated grip`, () => {
    const material = new MeshBasicMaterial();
    const hand = buildHand(material, hi), other = buildHand(material, hi);
    const { geometry, skeleton } = hand.root;
    assert.equal(geometry, other.root.geometry);
    assert.notEqual(skeleton, other.root.skeleton);
    assert.equal(skeleton.bones.length, 16);
    const { position, skinWeight, skinIndex } = geometry.attributes;
    const idx = geometry.index.array, edges = new Set();
    for (let i = 0; i < idx.length; i++) {
      const a = idx[i], b = idx[i % 3 === 2 ? i - 2 : i + 1];
      assert.ok(a !== b && !edges.has(a * position.count + b));
      edges.add(a * position.count + b);
    }
    for (const edge of edges) {
      const a = Math.floor(edge / position.count), b = edge % position.count;
      assert.ok(edges.has(b * position.count + a), 'glove has an open seam');
    }
    assert.equal(position.count - edges.size / 2 + idx.length / 3, 2);
    hand.joints[0][1].rotation.x = -0.6;
    hand.root.updateMatrixWorld();
    const a = new Vector3(), b = new Vector3();
    let moved = 0;
    for (let i = 0; i < position.count; i++) {
      const weight = skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i);
      assert.ok(Math.abs(weight - 1) < 1e-6);
      hand.root.getVertexPosition(i, a);
      other.root.getVertexPosition(i, b);
      const displacement = a.distanceTo(b);
      assert.ok(Number.isFinite(displacement));
      if (skinIndex.getX(i) === 3 && displacement > 0.01) moved++;
      if (skinWeight.getX(i) === 1 && skinIndex.getX(i) === 0) assert.ok(displacement < 1e-6);
    }
    assert.ok(moved > 0, 'bending the index finger moves its tip');
  });
}

test('each drivable car has complete indexed bodywork and a lighter version of the same running gear', () => {
  for (const car of CARS) {
    let highCount;
    for (const detail of [true, false]) {
      const g = carGeometry(car.body, { detail });
      const { wheel } = g;
      assert.equal(wheel.at.length, 4);
      assert.equal(wheel.at.filter(([, , , front]) => front).length, 2);
      for (const [x, y, z] of wheel.at) {
        assert.ok(Math.abs(x) < g.hw && Math.abs(z) < g.hl);
        assert.equal(y, wheel.r);
      }
      assert.equal(g.exhausts.length, { mango: 2, marlin: 2, current: 0, barracuda: 4, solstice: 2, cove: 2, atlas: 2, vela: 2, rs3: 2, rs5: 2, rs7: 2, r8: 2, gt3rs: 2, gt2rs: 2, tempo: 2 }[car.id]);
      const body = [...g.parts, g.windows, g.head, g.tail];
      const rolling = [...wheel.parts.filter(Boolean), wheel.brakes];
      if (wheel.brakesFar) assert.equal(wheel.brakesFar.index.count, wheel.brakes.index.count, `${car.id}: both sides have the same caliper`);
      let triangles = 0;
      for (const geo of [...body, ...rolling]) {
        const { position, normal, color } = geo.attributes;
        assert.ok(geo.index.count > 0 && geo.index.count % 3 === 0);
        assert.ok(geo.index.array.every(i => i < position.count));
        assert.equal(position.count, normal.count);
        assert.equal(position.count, color.count);
        for (const attr of [position, normal, color]) assert.ok(attr.array.every(Number.isFinite), car.id);
        triangles += (rolling.includes(geo) ? 4 : 1) * geo.index.count / 3;
      }
      if (detail) highCount = triangles;
      else assert.ok(triangles < highCount * 0.65, car.id);
    }
  }
});
