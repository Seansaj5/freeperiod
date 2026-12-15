import test from 'node:test';
import assert from 'node:assert/strict';
import { changeTimer, countdown, dialMinute, readTimer, remaining, reminderWindow } from '../fp/timer/model.js';

const time = Date.UTC(2026, 11, 15, 14, 12, 53, 926);
const start = minutes => changeTimer(null, 'start', time, minutes);

test('presets and custom times use an absolute deadline through reload and background suspension', () => {
  for (const m of [1, 5, 10, 14, 15, 30, 60]) {
    const timer = readTimer(JSON.parse(JSON.stringify(start(m))), time + 123);
    assert.equal(timer.end, time + m * 60000);
    assert.equal(remaining(timer, time + 45123), m * 60000 - 45123);
    assert.equal(remaining(timer, timer.end + 17), 0);
    assert.equal(remaining(timer, time - 10), timer.duration);
  }
  for (const m of [0, -2, null, '3', 61, 5.5, Infinity]) assert.equal(start(m), null);
});

test('pause, extend and resume preserve subsecond precision, including after navigation', () => {
  const timer = start(10);
  const paused = changeTimer(timer, 'pause', time + 555);
  assert.equal(remaining(paused, time + 60_000), 599445);
  const extended = changeTimer(readTimer(paused), 'extend', time + 60_000);
  assert.deepEqual(extended, { duration: 900000, paused: 899445 });
  const resumed = changeTimer(extended, 'resume', time + 72_031);
  assert.equal(resumed.end, time + 72031 + 899445);
  assert.equal(changeTimer(resumed, 'extend', time + 80987).end, resumed.end + 300_000);
  assert.equal(changeTimer(resumed, 'stop', time + 86000), null);
});

test('expiry can be dismissed or extended from now, stale and malformed records are ignored', () => {
  const timer = start(5);
  const now = timer.end + 1234;
  assert.equal(readTimer(timer, now).end, timer.end);
  assert.deepEqual(changeTimer(timer, 'extend', now), { duration: 300000, end: now + 300000 });
  assert.equal(changeTimer(timer, 'stop', now), null);
  assert.equal(readTimer(timer, timer.end + reminderWindow), null);
  for (const item of [null, {}, { duration: 30 }, { duration: 30, paused: 31 },
    { duration: 20, paused: 5, end: now }, { duration: '23', end: now }, { duration: 13, end: NaN }]) {
    assert.equal(readTimer(item, now), null);
  }
});

test('countdowns round up to the last second and the dial maps clockwise to one hour', () => {
  assert.equal(countdown(0), '00:00');
  assert.equal(countdown(1), '00:01');
  assert.equal(countdown(59_001), '01:00');
  assert.equal(countdown(3599999), '60:00');
  assert.equal(dialMinute(0, 0, 50), null);
  for (let i = 1; i <= 60; i++) {
    const a = i * Math.PI / 30;
    assert.equal(dialMinute(Math.sin(a) * 50, -Math.cos(a) * 50, 50), i);
  }
});
