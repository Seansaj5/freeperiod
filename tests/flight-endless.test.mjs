import test from 'node:test';
import assert from 'node:assert/strict';
import { newEndless, soar, distance, SHIELD_CHAIN } from '../fp/flight/endless.js';
import { TICKS } from '../fp/flight/engine.js';
import { flightProgress, flightLog, flightStatus, endlessBest, saveEndless, saveFlight,
  flightPaint, savePaint } from '../fp/flight/status.js';

const pilot = run => run.y + run.v * .85 > run.stars.find(s => !s.hit && !s.missed).y;

test('takeoff glides, hold climbs, release dives, hitting a gate ends the run', () => {
  const run = newEndless();
  for (let i = 0; i < 60; i++) soar(run, false);
  assert.equal(run.y, 500);
  assert.equal(run.score, 1);
  for (let i = 0; i < 20; i++) soar(run, true);
  assert.ok(run.y < 400);
  for (let i = 0; i < 160; i++) soar(run, false);
  assert.ok(run.crashed);
  assert.equal(run.y, 1000);
  assert.equal(run.passed, 0);
  assert.equal(run.charge, 0);
  const metres = distance(run);
  soar(run, true);
  assert.equal(distance(run), metres);
});

test('six consecutive stars absorb one collision, even across several contact ticks', () => {
  const run = newEndless(() => .7);
  while (run.score < SHIELD_CHAIN && run.tick < 300) soar(run, pilot(run));
  assert.equal(run.shield, true);
  assert.equal(run.passed, 1);
  while (run.tick < 340 && !run.crashed) soar(run, true);
  assert.equal(run.shield, false);
  assert.equal(run.crashed, false);
  assert.equal(run.passed, 2);
  assert.equal(run.charge, 0);
  assert.ok(run.saved > run.charged);
  for (let i = 0; i < 200; i++) soar(run, true);
  assert.equal(run.crashed, true);
});

test('endless gates get closer and narrower, stay reachable and use bounded memory well past the daily finish', () => {
  for (const roll of [0, .5, .999]) {
    const run = newEndless(() => roll);
    const opening = run.gates[0];
    let held = false;
    for (let i = 0; i < 12 * TICKS && !run.crashed; i++) {
      if (i % 6 === 0) held = pilot(run);
      soar(run, held);
      assert.ok(run.gates.length <= 6 && run.stars.length <= 16 && run.trail.length <= 64);
    }
    assert.equal(run.crashed, false);
    assert.equal(distance(run), 10800);
    assert.ok(run.score > 700 && run.passed > 200);
    assert.ok(run.gates[0].radius < opening.radius);
    assert.ok(run.gates[1].tick - run.gates[0].tick < 100);
  }
});

test('endless records share color progress but keep daily records, replays and accounts separate', () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: k => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
  };
  const day = '2026-12-15';
  store.set('fp.flight.1.guest', JSON.stringify({ best: 22, paint: 2 }));
  assert.equal(endlessBest(), 0);
  assert.equal(saveEndless(140, 2).previous, 22);
  assert.equal(flightPaint(), 2);
  assert.equal(flightProgress().best, 22);
  assert.equal(flightStatus(day).played, false);
  saveFlight(day, 15, day, 'replay');
  const daily = flightLog();
  assert.equal(saveEndless(2120, 55).record, true);
  assert.equal(saveEndless(2000, 58).record, false);
  assert.equal(endlessBest(), 2120);
  assert.deepEqual(flightLog(), daily);
  assert.equal(flightStatus(day).best, 15);
  savePaint(3);
  assert.equal(saveFlight(day, 20, day).previous, 58);
  assert.equal(flightProgress().best, 58);
  assert.throws(() => saveEndless(-1, 0));
  store.set('fp.token', 'test');
  store.set('fp.user', JSON.stringify({ username: 'Guest' }));
  assert.equal(endlessBest(), 0);
  assert.equal(flightProgress().finished, false);
  assert.equal(flightPaint(), 0);
  globalThis.localStorage.setItem = () => { throw new Error('Storage full'); };
  assert.equal(saveEndless(610, 30).saved, false);
  assert.equal(endlessBest(), 610);
  assert.deepEqual(flightProgress(), { finished: true, best: 30 });
  store.delete('fp.token');
  assert.equal(endlessBest(), 2120);
  assert.equal(flightPaint(), 3);
});
