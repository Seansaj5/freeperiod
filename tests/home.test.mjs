import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { libraryGames, shelfSelection } from '../fp/library.js';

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

test('the initial shelf features a game and a dismissed preview stays off while filtering', () => {
  const [close, nova] = games;
  assert.equal(shelfSelection(games, undefined), close);
  assert.equal(shelfSelection(games, nova), nova);
  assert.equal(shelfSelection(games, nova, { first: true }), close);
  assert.equal(shelfSelection([nova], close), nova);
  assert.equal(shelfSelection([], close), close);
  assert.equal(shelfSelection([nova], null), null);
  assert.equal(shelfSelection(games, null, { first: true }), null);
  assert.equal(shelfSelection([], null), null);
});

test('arrows return from the background at either end of the current results, then wrap', () => {
  const [close, nova] = games;
  assert.equal(shelfSelection(games, null, { step: -1 }), nova);
  assert.equal(shelfSelection(games, null, { step: 1 }), close);
  assert.equal(shelfSelection([nova], null, { step: 1 }), nova);
  assert.equal(shelfSelection(games, nova, { step: 1 }), close);
  assert.equal(shelfSelection(games, close, { step: -1 }), nova);
  assert.equal(shelfSelection([], null, { step: 1 }), null);
});

test('home leaves Leaderboards in navigation only', () => {
  const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  const html = read('index.html');
  assert.equal(html.match(/href="leaderboards\.html\?v=flight2"/g)?.length, 1);
  assert.match(html, /href="chad\.html" aria-label="Chads"/);
  assert.doesNotMatch(html.replace(/<nav\b[^]*?<\/nav>/, '') + read('fp/home.js'), /leaderboards?|top[- ]?players|rankings?|mountStreakCard/i);
});

test('Paper Flight is a solo shelf game that can be found by its joined name, starred and revisited', () => {
  const window = {};
  Function('window', readFileSync(new URL('../games.js', import.meta.url), 'utf8'))(window);
  const games = window.GAMES;
  const flight = games.find(game => game.id === 'paper-flight');
  assert.equal(flight.url, 'games/paper-flight/');
  assert.ok(!flight.joins && !flight.tags.includes('Multiplayer'));
  const meta = { favs: [flight.id], recent: { [flight.id]: 100 } };
  for (const scope of ['All games', 'Favorites', 'Recent']) {
    for (const query of ['paper flight', 'paper-flight', 'PaperFlight', 'solo arcade']) {
      assert.deepEqual(libraryGames(games, meta, scope, query), [flight]);
    }
  }
  assert.equal(games.find(game => game.featured).id, 'close-call');
});

test('Dust Run is a searchable race with optional multiplayer and can open as the preferred game', async () => {
  const { openingGame } = await import('../fp/launcher/preferences.js');
  const window = {};
  Function('window', readFileSync(new URL('../games.js', import.meta.url), 'utf8'))(window);
  const games = window.GAMES;
  const race = games.find(game => game.id === 'dust-run');
  assert.equal(race.url, 'games/dust-run/?v=dust3');
  assert.equal(race.joins, true);
  assert.ok(race.tags.includes('Multiplayer') && race.tags.includes('Solo'));
  assert.ok(!race.saveKey && !race.status && !race.orientation);
  const meta = { favs: [race.id], recent: { [race.id]: 250 } };
  for (const scope of ['All games', 'Favorites', 'Recent']) {
    for (const query of ['DustRun', 'dust-run', 'solo racing', 'horse race', 'western', 'San Diego', 'multiplayer horse', 'secret trails', 'revolver', 'dynamite', 'outlaws']) {
      assert.deepEqual(libraryGames(games, meta, scope, query), [race]);
    }
  }
  assert.equal(openingGame(games, race.id), race);
  assert.equal(openingGame(games, 'featured'), games[0]);
});
