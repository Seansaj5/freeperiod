import test from 'node:test';
import assert from 'node:assert/strict';
import { seededFlight, replayDistance } from '../fp/flight/replay.js';
import { soar, distance } from '../fp/flight/endless.js';
import { boardLink, readState, formatValue, boardById } from '../fp/boards.js';

test('Paper Flight links to the Endless distance standings', () => {
  assert.equal(boardLink('pf-distance'), 'leaderboards.html?tab=paper-flight');
  assert.equal(readState('?tab=paper-flight').board, 'pf-distance');
  assert.equal(formatValue(boardById('pf-distance'), 1200).title, '1,200 m');
});
test('only completed replays count, regardless of the claimed distance', () => {
  const seed = 9821, run = seededFlight(seed);
  let inputs = '';
  while (!run.crashed && run.tick < 3000) {
    const held = run.tick < 260 && run.y > 500;
    inputs += held ? '1' : '0';
    soar(run, held);
  }
  assert.ok(run.crashed);
  assert.equal(replayDistance({ seed, inputs, v: 99999 }), distance(run));
  for (const invalid of [inputs.slice(1), inputs+'1', 'bad', '0'.repeat(216001)])
    assert.equal(replayDistance({ seed, inputs: invalid }), 0);
});
