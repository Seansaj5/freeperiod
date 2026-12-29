// node --test games/close-call/test/
// The GT3 RS's rear wing: the flap is found in each of the car's files, nothing gets lost when it is cut out, and it turns the right way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { registerHooks } from 'node:module';

registerHooks({ resolve(spec, ctx, next) { return spec === 'three' ? { url: new URL('../../../lib/three.module.min.js', import.meta.url).href, shortCircuit: true } : next(spec, ctx); } });
const THREE = await import('three');
const { studioPut } = await import('../js/studio-cars.js');
const { cutFlap, Flap } = await import('../js/flap.js');
const { carGeometry, buildCar } = await import('../js/models.js');
const { carById } = await import('../js/cars.js');

const car = carById('gt3rs'), F = car.body.flap;
for (const [level, file] of [[0, 'light.bin.gz'], [1, 'bin.gz']]) {
  test(`version ${level}: the flap is a wide blade on its hinge, and the rest stays whole`, () => {
    const raw = gunzipSync(readFileSync(new URL(`../art/cars/gt3rs.${file}`, import.meta.url)));
    studioPut('gt3rs', level, new Uint8Array(raw));
    const g = carGeometry(car.body, { detail: level === 1 }).parts[4], cut = cutFlap(g, F);
    assert.ok(cut, 'no flap found');
    assert.equal(cut[0].index.count + cut[1].index.count, g.index.count);
    assert.equal(cut[0].userData.outer + cut[1].userData.outer, g.userData.outer);
    assert.equal(cutFlap(g, F), cut, 'cut only once');
    const box = new THREE.Box3(), v = new THREE.Vector3(), p = g.attributes.position; for (const i of cut[1].index.array) box.expandByPoint(v.fromBufferAttribute(p, i));
    const s = box.getSize(v); assert.ok(s.x > 1.6 && s.x < 2 && s.y < 0.1 && s.z > 0.1 && s.z < 0.3, `${s.x} ${s.y} ${s.z}`);
    assert.ok(box.max.z < F.at[1] + 0.05 && F.at[0] - box.max.y < 0.06, 'the hinge is not at the blade');
  });
}
test('it lies down with nitro, stands up for braking and comes back', () => {
  const flap = new Flap(new THREE.Group(), F), end = flap.hang(new THREE.Object3D()), tip = new THREE.Object3D(); tip.position.set(0, 1.26, -2.16); end.add(tip);
  const y = (want) => { for (let i = 0; i < 90; i++) flap.set(want, 1 / 60); flap.hinge.parent.updateMatrixWorld(true); return tip.getWorldPosition(new THREE.Vector3()).y; };
  const rest = y(0), open = y(1), up = y(-1); assert.ok(Math.abs(rest - 1.26) < 1e-3); assert.ok(open < rest - 0.02 && up > rest + 0.03, `${open} ${rest} ${up}`); assert.ok(Math.abs(y(0) - rest) < 1e-3);
});
