import test from 'node:test';
import assert from 'node:assert/strict';
import { gameLink } from '../fp/chat/game-links.js';
import { course, newFlight, TICKS, advance, challengeHash } from '../fp/flight/engine.js';
import { STAR_COUNT } from '../fp/flight/status.js';

const home = 'https://example.org/playground/';
const games = ['close-call', 'brawl-period', 'nova-party'].map(id => ({
  id, title: id, joins: true, url: 'games/' + id + '/',
}));
games.push({ id: 'dust-run', title: 'Dust Run', url: 'games/dust-run/?v=dust3', joins: true });
const card = (body, extra = {}) => gameLink({ body, ...extra }, home, games);

test('plain standalone home links can become tickets, with no presence check or automatic join', () => {
  for (const item of games) {
    const link = home + '#room=' + item.id + '.abcd';
    assert.deepEqual(card(link), {
      href: link, title: item.title, art: item.id, value: 'ABCD', label: 'Room', action: 'View invite',
    });
    assert.equal(gameLink({ body: link }, home, []), null);
  }
  assert.equal(card(home + '#room=brawl-period.AJ29QL').value, 'AJ29QL');
  assert.deepEqual(card(home + '#flight'), { href: home + '#flight', title: 'Paper Flight', art: 'flight',
    action: 'Play daily', label: 'Stars', value: String(STAR_COUNT) });
});

test('leave other links, markup and unconfirmed messages alone', () => {
  const room = '#room=nova-party.ABCD', link = home + room;
  for (const prefix of ['https://evil.example/', 'http://example.org/playground/', 'https://me@example.org/playground/',
    'https://example.org@evil.example/playground/', 'https://example.org/', home + '?key=value', home + '../playground/',
    home + 'play.html?g=nova-party&room=ABCD', '']) {
    assert.equal(card(prefix + room), null);
  }
  for (const text of [null, '', 123, 'Go ' + link, link + '!', '||' + link + '||', '`' + link + '`',
    '**' + link + '**', '> ' + link, link + '\n' + link, link + '&arg', link + '#x', link + '<svg>',
    home + '#room=more-games.ABCD', home + '#room=close-call.X1Q2', home + '#room=brawl-period.1234567',
    home + '#flight=1.20261201.123456', home + '#flight=' + 'a'.repeat(500)]) {
    assert.equal(card(text), null);
  }
  for (const extra of [{ deleted: true }, { pending: true }, { failed: true }, { attachments: [{}] }, { reply_to: 12 }]) {
    assert.equal(card(link, extra), null);
  }
});

test('race tickets use the decoded day and replay score, ignoring invalid checksums', () => {
  const day = '2025-11-09';
  const run = newFlight(course(day));
  for (let i = 0; i < TICKS; i++) advance(run, i % 105 < 52);
  const link = home + challengeHash(day, run);
  assert.deepEqual(card(link), { href: link, title: 'Paper Flight', art: 'flight',
    action: 'Race ghost', label: 'Nov 9', value: run.score + '/' + STAR_COUNT });
  assert.equal(card(link.slice(0, -1) + (link.endsWith('A') ? 'B' : 'A')), null);
});

test('standalone Dust Run copies open a local confirmation ticket, never the game directly', () => {
  const url = home + 'games/dust-run/?v=dust3&dust=MESA';
  assert.deepEqual(card(url), card(home + '#room=dust-run.MESA'));
  assert.equal(card(url).href, home + '#room=dust-run.MESA');
  for (const bad of [url + '&x=1', url + '#extra', url.replace('dust3', 'dust2'),
    url.replace('MESA', 'ME5A'), url.replace('example.org', 'other.example.org')]) {
    assert.equal(card(bad), null);
  }
});
