import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { libraryGames } from '../fp/library.js';

const games = Object.freeze([
  { id: 'close-call', title: 'Close Call', tagline: 'Dodge traffic.', tags: ['Racing', 'Multiplayer'] },
  { id: 'nova-party', title: 'Nova Party', tagline: 'Race the clock.', tags: ['Party', 'Multiplayer', 'Trivia'] },
]);
const meta = { favs: ['close-call', 'retired'], recent: { 'close-call': 100, 'nova-party': 250, retired: 410 } };

test('the library searches titles, genres and descriptions across the public catalog', () => {
  assert.deepEqual(libraryGames(games, meta, 'All games', ' multiplayer '), games);
  assert.deepEqual(libraryGames(games, meta, 'All games', '  TrIvIa   clock   Nova  '), [games[1]]);
  assert.deepEqual(libraryGames(games, meta, 'All games', 'wrong'), []);
});

test('favorites and recent games respect search, omit retired games and keep catalog order intact', () => {
  assert.deepEqual(libraryGames(games, meta, 'Favorites', ''), [games[0]]);
  assert.deepEqual(libraryGames(games, meta, 'Favorites', 'Party'), []);
  assert.deepEqual(libraryGames(games, meta, 'Recent', ''), [games[1], games[0]]);
  assert.deepEqual(libraryGames(games, meta, 'Recent', 'traffic'), [games[0]]);
  assert.deepEqual(libraryGames(games, { favs: [], recent: {} }, 'Recent', ''), []);
});

test('home leaves Leaderboards in navigation only', () => {
  const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  const html = read('index.html');
  assert.equal(html.match(/href="leaderboards\.html"/g)?.length, 1);
  assert.match(html, /href="chad\.html" aria-label="Chads"/);
  assert.doesNotMatch(html.replace(/<nav\b[^]*?<\/nav>/, '') + read('fp/home.js'), /leaderboards?|top[- ]?players|rankings?|mountStreakCard/i);
});
