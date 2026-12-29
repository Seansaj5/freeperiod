// node --test games/close-call/test/
// When the exhaust pops: a pop is as loud as its flame is big, many are only heard, electric cars are silent, and what shows depends on the car.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Exhaust, temper, GLOW, BURST } from '../js/exhaust.js';
import { CARS } from '../js/cars.js';

const DT = 1 / 60, car = (id) => CARS.find((c) => c.id === id);
function drive(hot, steps, runs = 1, extra = {}) {
  const flames = [], sounds = [], e = new Exhaust({ pop: (k, side) => flames.push([k, side, sounds.length]) }, { pop: (k, side) => sounds.push([k, side]) });
  for (let r = 0; r < runs; r++) for (const [secs, now] of steps) for (let t = 0; t < secs; t += DT) e.update(DT, { ev: false, gas: false, rpm: 1000, v: 40, hot, limiter: false, boost: false, ...now, ...extra });
  for (const [k, side, i] of flames) assert.deepEqual([k, side], sounds[i], 'every flame is heard, as loud as it is big');
  for (const [k, side] of sounds) assert.ok(k > 0 && k <= 1 && [-1, 0, 1].includes(side));
  return { heard: sounds.length, seen: flames.length, licks: flames.filter(([k]) => k >= GLOW && k < BURST).length, bursts: flames.filter(([k]) => k >= BURST).length, loudest: Math.max(0, ...sounds.map(([k]) => k)) };
}
const LIFT = [[0.5, { gas: true, rpm: 7000 }], [0.05, { rpm: 6900 }], [1.8, { rpm: 3000 }]];

test('a small standard car hardly glows, a tuned supercar spits fire, and neither shows every pop', () => {
  for (const id of ['mango', 'marlin']) {
    const plain = drive(temper(car(id)), LIFT, 200);
    assert.ok(plain.heard > 100, `${id}: ${plain.heard} pops in 200 runs`); assert.ok(plain.licks < 20 && !plain.bursts, `${id}: ${plain.licks} licks`); assert.ok(plain.seen < plain.heard * 0.5);
  }
  const r8 = drive(temper(car('r8')), LIFT, 200), tuned = drive(temper(car('r8'), 1.6), LIFT, 200);
  assert.ok(tuned.heard > r8.heard * 1.3 && tuned.licks > r8.licks * 1.6, `${tuned.licks} licks tuned, ${r8.licks} standard`);
  assert.ok(tuned.bursts > 30 && tuned.bursts < tuned.heard * 0.15, `${tuned.bursts} bursts of ${tuned.heard}`); assert.ok(tuned.seen < tuned.heard * 0.85);
});

test('how hot a car runs: parts add to it, electric cars have none', () => {
  for (const c of CARS) {
    const ev = c.engine.voice === 'ev', plain = temper(c), tuned = temper(c, 1.6);
    if (ev) assert.equal(tuned, 0); else assert.ok(plain > 0 && plain < tuned && tuned <= 1, c.id);
  }
  for (const id of ['rs3', 'rs5', 'rs7', 'r8']) assert.ok(temper(car(id)) > 0.45 && temper(car(id)) > temper(car('mango'), 0.6), id);
});

test('no pops at low revs, on the throttle, or from an electric car', () => {
  assert.equal(drive(0.05, [[0.5, { gas: true, rpm: 3000 }], [1, { rpm: 2500 }]], 40).heard, 0);
  assert.equal(drive(1, [[5, { gas: true, rpm: 7000 }]]).heard, 0);
  assert.equal(drive(1, [...LIFT, [1, { boost: true, gas: true }], [1, {}]], 20, { ev: true }).heard, 0);
});

test('nitro lights with a pop, and the limiter stutters', () => {
  assert.ok(drive(0.6, [[0.1, { gas: true, rpm: 5000 }], [1, { gas: true, rpm: 5000, boost: true }]]).heard === 1);
  const n = drive(0.6, [[2, { gas: true, rpm: 7600, limiter: true }]]).heard; assert.ok(n > 14 && n < 32, `${n} in two seconds`);
});
