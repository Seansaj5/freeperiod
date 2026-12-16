import test from 'node:test';
import assert from 'node:assert/strict';
import { collection } from '../fp/trophy-collection.js';
import { evaluate } from '../fp/trophies.js';

const got = { favorite: 20, 'first-game': 10, 'old-game': 50 };
const results = evaluate({ games: ['close-call', 'nova-party'], play: { 'close-call': 1800 }, cc: { best: 12499, cars: 4 } }, got);

test('trophy groups preserve earned dates and counts independently of status filters', () => {
  const all = collection(results, got);
  assert.deepEqual(all.counts, { all: 20, won: 2, locked: 18 });
  assert.deepEqual(all.groups.map(g => [g.name, g.won, g.total]), [['Free Period', 2, 14], ['Close Call', 0, 2], ['Paper Flight', 0, 3], ['Dust Run', 0, 1]]);
  const won = collection(results, got, { status: 'won' });
  assert.equal(won.count, 2);
  assert.equal(won.groups[0].total, 14);
  const empty = collection(results, got, { category: 'Close Call', status: 'won' });
  assert.equal(empty.count, 0);
  assert.deepEqual(empty.counts, { all: 2, won: 0, locked: 2 });
  assert.deepEqual(got, { favorite: 20, 'first-game': 10, 'old-game': 50 });
});

test('closest to unlock uses actual progress, with unknown and completed trophies last', () => {
  const before = results.map(t => t.id);
  const sorted = collection(results, got, { sort: 'closest' }).groups[0].list;
  assert.deepEqual(sorted.slice(0, 4).map(t => t.id), ['cc-garage', 'try-all', 'hour-1', 'cc-speed']);
  assert.ok(!sorted.at(-3).known);
  assert.ok(sorted.at(-2).done && sorted.at(-1).done);
  assert.deepEqual(results.map(t => t.id), before);
});

test('recent wins use the saved date and leave locked trophies in the catalog', () => {
  const { groups, count } = collection(results, got, { sort: 'recent' });
  assert.equal(count, 20);
  assert.deepEqual(groups[0].list.slice(0, 2).map(t => t.id), ['favorite', 'first-game']);
  assert.ok(groups[0].list.slice(2).every(t => !t.done));
});
