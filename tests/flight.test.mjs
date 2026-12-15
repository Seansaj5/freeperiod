import test from 'node:test';
import assert from 'node:assert/strict';
import { newFlight, course, advance, TICKS, COURSE_METRES, challengeHash, readChallenge, bestChallenge } from '../fp/flight/engine.js';
import { flightDay, flightStatus, saveFlight, flightLog, flightProgress, flightPaint, savePaint } from '../fp/flight/status.js';

const day = '2026-12-15';
const offset = n => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);
function pilot(date, press) {
  const run = newFlight(course(date));
  for (let i = 0; i < TICKS; i++) advance(run, press(i, run));
  return run;
}

test('New York midnight changes the common course, including on daylight saving weekends', () => {
  const ny = iso => flightDay(Date.parse(iso));
  assert.equal(ny('2026-03-08T04:59:59Z'), '2026-03-07');
  assert.equal(ny('2026-03-08T05:00:00Z'), '2026-03-08');
  assert.equal(ny('2026-11-01T03:59:59Z'), '2026-10-31');
  assert.equal(ny('2026-11-01T04:00:00Z'), '2026-11-01');
  assert.deepEqual(course(day), course(day));
  assert.notDeepEqual(course(day), course(offset(1)));
});

test('the daily route ends at 900 m and can be swept with one decision every 100 ms', () => {
  assert.equal(COURSE_METRES, 900);
  assert.equal(TICKS, 1800);
  for (let n = 0; n < 366; n++) {
    let held = false;
    const run = pilot(offset(n), (i, r) => {
      const next = r.stars[r.next];
      if (next && i % 6 === 0) held = r.y + r.v * .95 > next.y;
      return held;
    });
    assert.equal(run.score, 40, offset(n));
    assert.equal(run.longest, 40);
    assert.ok(run.hits.every(t => t > 0 && t < TICKS));
    advance(run, true);
    assert.equal(run.tick, TICKS);
  }
});

test('one-button input lifts, glides at the ceiling and dives to a recoverable floor', () => {
  const r = newFlight(course(day));
  const hold = held => { for (let i = 0; i < 120; i++) advance(r, held); };
  hold(true);
  assert.equal(r.y, 0);
  hold(false);
  assert.equal(r.y, 1000);
  hold(true);
  assert.equal(r.y, 0);
  assert.throws(() => challengeHash(day, r));
});

test('a ghost contains only input and route, including the worst-case alternating trace', () => {
  for (const press of [() => false, () => true, i => i % 2, i => i % 39 >= 19]) {
    const run = pilot(day, press);
    const hash = challengeHash(day, run);
    assert.match(hash, /^#flight=1\.20261215\.[A-Za-z0-9_-]+$/);
    assert.ok(hash.length <= 330);
    assert.deepEqual(readChallenge(hash, offset(4)), { day, replay: run });
    assert.equal(challengeHash(day, { ...run, score: 999, name: 'Hidden' }), hash);
  }
});

test('old links survive changes to art and new attempts, invalid ghosts are rejected', () => {
  const raw = '#flight=1.20261215.AH9_f39_f39_f39_f39_Foeb';
  assert.equal(readChallenge(raw, day).replay.score, 0);
  assert.equal(readChallenge(raw, offset(-1)), null);
  for (const bad of [null, '#flight', raw + 'x', raw.slice(0, -1), raw.replace('1.', '2.'),
    raw.replace('20261215', '20260230'), raw.replace('AH9', 'QH9'), raw + '0'.repeat(50000), raw + '&token=oops']) {
    assert.equal(readChallenge(bad, day), null);
  }
});

function fakeDevice() {
  const values = new Map();
  globalThis.localStorage = {
    getItem: k => values.get(k) ?? null,
    setItem: (k, v) => values.set(k, String(v)),
    removeItem: k => values.delete(k),
  };
  return user => {
    if (user) { values.set('fp.token', 'test'); values.set('fp.user', JSON.stringify({ username: user })); }
    else { values.delete('fp.token'); values.delete('fp.user'); }
  };
}

test('no cross-account progress, unlock, paint or run leaks, including guest and named guest', () => {
  const use = fakeDevice();
  saveFlight(day, 0, day);
  savePaint(1);
  use('Guest');
  assert.deepEqual(flightProgress(), { finished: false, best: 0 });
  assert.equal(flightPaint(), 0);
  saveFlight(day, 23, day);
  use('Someone');
  assert.deepEqual(flightLog(), []);
  saveFlight(day, 36, day);
  savePaint(3);
  use('guest');
  assert.deepEqual(flightProgress(), { finished: true, best: 23 });
  assert.equal(flightPaint(), 0);
  use(null);
  assert.deepEqual(flightStatus(day), { played: true, best: 0, streak: 1 });
  assert.deepEqual(flightProgress(), { finished: true, best: 0 });
  assert.equal(flightPaint(), 1);
});

test('retries keep best, archived challenges do not backfill a streak, progress outlives 90 routes', () => {
  fakeDevice();
  saveFlight(day, 39, day);
  saveFlight(day, 4, day);
  assert.deepEqual(flightStatus(day), { played: true, best: 39, streak: 1 });
  assert.equal(flightLog()[0].runs, 2);
  for (let n = 1; n < 100; n++) saveFlight(offset(n), 12, offset(n));
  assert.equal(flightLog().length, 90);
  assert.deepEqual(flightProgress(), { finished: true, best: 39 });
  assert.deepEqual(flightStatus(offset(100)), { played: false, best: 0, streak: 100 });
  saveFlight(offset(100), 20, offset(101));
  assert.equal(flightStatus(offset(101)).streak, 0);
  saveFlight(offset(101), 20, offset(101));
  assert.equal(flightStatus(offset(101)).streak, 1);
});

test('malformed or blocked storage keeps play available', () => {
  fakeDevice();
  globalThis.localStorage.setItem('fp.flight.1.guest', '{"rows":[null,{},{"day":"foo"}],"best":123}');
  assert.deepEqual(flightLog(), []);
  assert.deepEqual(flightProgress(), { finished: false, best: 0 });
  globalThis.localStorage = null;
  assert.equal(saveFlight(day, 11, day).saved, false);
  assert.deepEqual(flightStatus(day), { played: true, best: 11, streak: 1 });
});

test('solo races preserve the seven most recent valid best replays and reject bad or mismatched logs', () => {
  const use = fakeDevice();
  use('solo');
  const run = pilot(day, i => i % 40 >= 20);
  const hash = challengeHash(day, run);
  assert.ok(run.score > 0);
  saveFlight(day, run.score, day, hash);
  saveFlight(day, 0, day, challengeHash(day, pilot(day, () => false)));
  const row = flightLog()[0];
  assert.deepEqual(bestChallenge(row, day), { day, replay: run });
  assert.equal(bestChallenge({ ...row, best: 0 }, day), null);
  assert.equal(bestChallenge({ ...row, day: offset(-1) }, day), null);
  assert.equal(bestChallenge({ ...row, ghost: hash + 'broken' }, day), null);
  for (let i = 1; i <= 7; i++) {
    const date = offset(i);
    const next = pilot(date, () => false);
    saveFlight(date, next.score, date, challengeHash(date, next));
  }
  assert.equal(flightLog().filter(r => bestChallenge(r, offset(7))).length, 7);
  assert.equal(flightLog().at(-1).ghost, undefined);
  assert.equal(flightLog().at(-1).best, run.score);
  use('other');
  assert.deepEqual(flightLog(), []);
});

test('a run crossing New York midnight keeps its route and cannot fill either daily streak slot', () => {
  const use = fakeDevice();
  use('midnight');
  const before = flightDay(Date.parse('2026-12-16T04:59:55Z'));
  const after = flightDay(Date.parse('2026-12-16T05:00:25Z'));
  const attempt = pilot(before, i => i % 32 < 16);
  const share = challengeHash(before, attempt);
  saveFlight(before, attempt.score, after, share);
  const row = flightLog()[0];
  assert.equal(row.daily, false);
  assert.equal(row.day, before);
  assert.equal(bestChallenge(row, after).day, before);
  assert.equal(readChallenge(share, after).day, before);
  assert.deepEqual(flightStatus(after), { played: false, best: 0, streak: 0 });
  const retry = pilot(after, i => i % 32 < 16);
  assert.notDeepEqual(retry.stars, attempt.stars);
  saveFlight(after, retry.score, after, challengeHash(after, retry));
  assert.deepEqual(flightStatus(after), { played: true, best: retry.score, streak: 1 });
});
