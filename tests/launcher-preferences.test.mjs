import test from 'node:test';
import assert from 'node:assert/strict';
import { openingGame, readHome } from '../fp/launcher/preferences.js';

const games = [{ id: 'nova-party' }, { id: 'close-call', featured: true }, { id: 'brawl-period' }];
const [nova, racing, brawl] = games;

test('opening selection respects the public game list, featured fallback and the optional background', () => {
  assert.equal(openingGame(games, 'featured'), racing);
  assert.equal(openingGame(games, 'missing'), racing);
  assert.equal(openingGame([brawl, nova], 'missing'), brawl);
  assert.equal(openingGame(games, nova.id), nova);
  assert.equal(openingGame(games, 'background'), null);
});

test('search and explicit game links take priority over saved preferences', () => {
  for (const start of ['background', 'featured', brawl.id]) {
    assert.equal(openingGame(games, start, { explicit: nova.id }), nova);
    assert.equal(openingGame(games, start, { query: 'race', shown: [racing], explicit: nova.id }), racing);
  }
  assert.equal(openingGame(games, 'background', { explicit: 'unknown' }), null);
});

test('stored settings are validated independently and never required to open Games', t => {
  const original = globalThis.localStorage;
  t.after(() => { globalThis.localStorage = original; });
  globalThis.localStorage = { getItem: () => { throw new Error('blocked'); } };
  assert.deepEqual(readHome(games), { start: 'featured', backdrop: 'theme' });
  for (const [start, backdrop, expected] of [
    ['background', 'sunset', { start: 'background', backdrop: 'sunset' }],
    ['brawl-period', 'unknown', { start: 'brawl-period', backdrop: 'theme' }],
    ['other', 'sunset', { start: 'featured', backdrop: 'sunset' }],
  ]) {
    globalThis.localStorage = { getItem: key => key === 'fp.launcher' ? JSON.stringify({ start, backdrop }) : null };
    assert.deepEqual(readHome(games), expected);
  }
});
