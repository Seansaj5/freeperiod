// Profile stats and suggestion routing for the active catalog.
import test from 'node:test';
import assert from 'node:assert/strict';

function fakeStorage() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
}
globalThis.localStorage = fakeStorage();
globalThis.sessionStorage = fakeStorage();
globalThis.location = { search: '', hostname: 'seansaj5.github.io' };
const profile = await import('../fp/profile.js');

test('M4: Close Call shows how many cars are owned, with no fixed total', () => {
  localStorage.setItem('closecall.v1', JSON.stringify({ cash: 1234, owned: ['pocket', 'a', 'b', 'a'], best: 99 }));
  const cc = profile.closeCall();
  assert.equal(cc.cars, '3');
  assert.equal(cc.cash, (1234).toLocaleString());
  localStorage.removeItem('closecall.v1');
  assert.equal(profile.closeCall(), null);
});

test('profile stats skip archived saves without changing their contents', () => {
  const raw = JSON.stringify({ stats: { rounds: 12, wins: 5 } });
  localStorage.setItem('horrorexe.v1', raw);
  assert.deepEqual(profile.saveFacts(), { cc: null });
  assert.equal(localStorage.getItem('horrorexe.v1'), raw);
});

test('feedback lists current games and uses supported server categories', async () => {
  const { ABOUT, suggestionBody } = await import('../fp/suggest.js');
  const { LABELS } = await import('../fp/inbox.js');
  assert.deepEqual(ABOUT.map(([name]) => name), ['Free Period', 'Close Call', 'Nova Party', 'Brawl Period', 'New game idea']);
  assert.deepEqual(suggestionBody('fp-novaparty', 'more rounds'), { category: 'fp-site', text: '[Nova Party] more rounds' });
  assert.deepEqual(suggestionBody('fp-brawlperiod', 'more stages'), { category: 'fp-site', text: '[Brawl Period] more stages' });
  assert.deepEqual(suggestionBody('fp-closecall', 'more cars'), { category: 'fp-closecall', text: 'more cars' });
  assert.equal(LABELS['fp-horrorexe'], 'Archived game');
});
