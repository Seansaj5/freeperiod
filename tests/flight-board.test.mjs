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

test('every hub page links to the current leaderboard and the flight tab exists before JS loads', async () => {
  const { readFileSync } = await import('node:fs');
  const page = name => readFileSync(new URL('../' + name + '.html', import.meta.url), 'utf8');
  for (const name of ['index','archives','profile','trophies','leaderboards','chat','play','chad'])
    assert.match(page(name), /href="leaderboards\.html\?v=flight2"/, name);
  assert.match(page('leaderboards'), /tab=paper-flight">Paper Flight<\/a>/);
});

test('successive Paper Flight reads bypass both caches and do not wait for owner verification', async t => {
  const { fetchBoard } = await import('../fp/boards.js');
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push(options);
    return Response.json({ board: 'pf-distance', total: requests.length });
  });
  assert.equal((await fetchBoard('pf-distance')).total, 1);
  assert.equal((await fetchBoard('pf-distance')).total, 2);
  assert.equal(requests[0].cache, 'no-store');
  assert.equal(requests[0].headers.Authorization, undefined);
});
