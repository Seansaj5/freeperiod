// Models that do not say how far wind moves them must not be drawn by shaders that ask: they would sway by whatever number is lying about.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL('../js/' + f, import.meta.url), 'utf8');

test('models without wind data are sorted into layers of their own', () => {
  const s = read('sunlight.js'), num = (n) => +s.match(new RegExp(`\\b${n} = (\\d+)`))[1];
  const plain = num('PLAIN'), copies = num('COPIES'), tinted = num('TINTED'), bare = num('BARE'), layers = num('LAYERS');
  const crowd = read('crowd-draw.js'), taken = ['ROAD', 'WATER', 'OWN', 'OWN_SHINE', 'CARS', 'CARS_SHINE'].map(num).concat(+crowd.match(/CROWD = (\d+)/)[1], +crowd.match(/CASTS = (\d+)/)[1], plain, copies, tinted);
  for (const k of [plain, copies, tinted]) { assert.ok(!taken.includes(k + bare), `layer ${k + bare} is used for something else`); assert.ok(k + bare < layers); }
  assert.match(s, /attributes\.aux \|\| o\.isBatchedMesh \? 0 : BARE/);
});

test('the shadow and depth shaders of those layers do not read it', () => {
  assert.match(read('sunlight.js'), /k > BARE \? 'const vec4 aux = vec4\(0\.0\);' : 'attribute vec4 aux;'/);
  assert.match(read('rt/view.js'), /kind > TINTED \? 'const vec4 aux = vec4\(0\.0\);' : 'in vec4 aux;'/);
});
