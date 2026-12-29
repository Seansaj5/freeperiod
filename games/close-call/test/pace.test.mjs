import test from 'node:test';
import assert from 'node:assert/strict';
import { Pace } from '../js/pace.js';

/** A machine that needs cost(level) seconds for a picture, on a screen with hz pictures a second. */
function play(pace, hz, cost, seconds) {
  let t = 0, last = 0, steps = 0, shown = 0; const gaps = [];
  while (t < seconds) {
    if (!pace.due()) { t += 1 / hz; continue; }
    const n = Math.max(1, Math.ceil(cost(pace.level, t) * hz - 1e-6)); // it misses the turns it is still working through
    if (last) { gaps.push(t - last); if (pace.frame(t - last)) steps++; } last = t; shown++; t += n / hz;
    if (pace.every > 1 && n > 1) pace.turn += n - 1; // those turns are asked for too
  }
  return { steps, shown, gaps };
}

test('a machine that keeps up is left alone', () => { const p = new Pace(6), r = play(p, 60, () => 0.012, 60); assert.equal(p.level, 0); assert.equal(r.steps, 0); assert.equal(p.every, 1); });
test('one long picture now and then changes nothing', () => { const p = new Pace(6); let n = 0; play(p, 60, () => (++n % 200 === 0 ? 0.07 : 0.012), 60); assert.equal(p.level, 0); });
test('too slow: it steps down in a few seconds to the first level that holds, and stays there', () => {
  const p = new Pace(6), cost = (l) => 0.0205 - l * 0.0015; play(p, 60, cost, 9); assert.ok(p.level >= 3, 'level ' + p.level); assert.ok(p.level <= 4, 'level ' + p.level);
  const r = play(p, 60, cost, 120); assert.ok(p.level >= 2); assert.ok(r.gaps.filter((g) => g > 0.025).length < r.gaps.length * 0.05);
});
test('when the heavy place is behind you, everything comes back', () => { const p = new Pace(6); play(p, 60, () => 0.03, 12); assert.equal(p.level, 6); play(p, 60, () => 0.01, 110); assert.equal(p.level, 0); });
test('a fast screen: 120 where it holds, an even 60 where it does not, and never less quality for it', () => {
  const p = new Pace(6); play(p, 120, () => 0.007, 30); assert.equal(p.every, 1); assert.equal(p.level, 0);
  let k = 0; const q = new Pace(6), r = play(q, 120, () => (++k % 3 ? 0.0078 : 0.0095), 20); assert.equal(q.every, 2); assert.equal(q.level, 0); assert.ok(r.gaps.slice(-300).every((g) => Math.abs(g - 1 / 60) < 1e-6));
  const s = new Pace(6); play(s, 120, () => 0.012, 20); assert.equal(s.level, 0);
});
test('it starts where the last visit ended, inside what there is', () => { assert.equal(new Pace(3, 9).level, 3); assert.equal(new Pace(3, undefined).level, 0); });
