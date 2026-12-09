// fp/ranks.js: the Chad Rankings list. Checking what the server sent, overall places, the NEW / moved tags, the owner's edits
// (each one gives a new draft), and the two calls.
import test from 'node:test';
import assert from 'node:assert/strict';

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
const json = (status, body) => ({ ok: status < 400, status, json: async () => body });
let n = 0;
async function load({ fetch = async () => json(200, {}) } = {}) {
  globalThis.localStorage = fakeStorage();
  globalThis.sessionStorage = fakeStorage();
  globalThis.location = { search: '', hostname: 'seansaj5.github.io' };
  globalThis.fetch = fetch;
  localStorage.setItem('fp.token', 'tok');
  return import('../fp/ranks.js?n=' + (++n));
}
const R = await load();
const row = (id, name, ...people) => ({ id, name, people: people.map((p) => (typeof p === 'string' ? { id: p.toLowerCase(), name: p } : p)) });
const draft = () => ({ tiers: [row('t1', 'GIGACHAD', 'Omar', 'Bing'), row('t2', 'CHAD', 'Sal'), row('t3', 'MID')] });
const shape = (d) => d.tiers.map((t) => t.people.map((p) => p.name));
const DAY = 864e5, NOW = 1e12;

// ---------- what the server sent ----------
test('cleanList keeps rows, people and their marks', () => {
  const l = R.cleanList({ rev: 4, at: 123, tiers: [row('t1', 'TOP', { id: 'a', name: 'Al', was: 3, movedAt: 99, addedAt: 50 })] });
  assert.deepEqual(l, { rev: 4, at: 123, tiers: [{ id: 't1', name: 'TOP', people: [{ id: 'a', name: 'Al', was: 3, movedAt: 99, addedAt: 50 }] }] });
});

test('cleanList is null for an answer that is not a list', () => {
  for (const junk of [null, undefined, 3, 'x', {}, { tiers: 'x' }, { tiers: [] }]) assert.equal(R.cleanList(junk), null);
});

test('cleanList drops rows and people it cannot read and keeps the rest', () => {
  const l = R.cleanList({ rev: 1, at: 1, tiers: [null, row('t1', 'TOP', { id: 'a', name: 'Al' }, { id: 'b' }, null, { id: 'c', name: 7 }), { id: 't2', name: 'NO PEOPLE FIELD' }] });
  assert.deepEqual(shape(l), [['Al']]);
});

test('cleanList ignores marks that are not numbers', () => {
  const l = R.cleanList({ rev: 1, at: 1, tiers: [row('t1', 'TOP', { id: 'a', name: 'Al', was: 'first', movedAt: {}, addedAt: null })] });
  assert.deepEqual(l.tiers[0].people[0], { id: 'a', name: 'Al' });
});

// ---------- places and tags ----------
test('places count straight through the rows', () => {
  const p = R.placed(draft());
  assert.deepEqual(p.map((t) => t.people.map((x) => [x.pos, x.name])), [[[1, 'Omar'], [2, 'Bing']], [[3, 'Sal']], []]);
  assert.equal(R.countPeople(draft()), 3);
});

test('somebody added in the last week is tagged new', () => {
  assert.deepEqual(R.badgeOf({ addedAt: NOW - 2 * DAY }, 4, NOW), { kind: 'new' });
  assert.equal(R.badgeOf({ addedAt: NOW - 8 * DAY }, 4, NOW), null);
});

test('a move in the last week shows how many places up or down', () => {
  assert.deepEqual(R.badgeOf({ was: 5, movedAt: NOW - DAY }, 2, NOW), { kind: 'up', by: 3 });
  assert.deepEqual(R.badgeOf({ was: 2, movedAt: NOW - DAY }, 6, NOW), { kind: 'down', by: 4 });
  assert.equal(R.badgeOf({ was: 5, movedAt: NOW - 8 * DAY }, 2, NOW), null);
});

test('new wins over a move, and no marks means no tag', () => {
  assert.deepEqual(R.badgeOf({ addedAt: NOW - DAY, was: 5, movedAt: NOW - DAY }, 2, NOW), { kind: 'new' });
  assert.equal(R.badgeOf({}, 1, NOW), null);
  assert.equal(R.badgeOf({ was: 2, movedAt: NOW - DAY }, 2, NOW), null);
});

test('ago says how long since the last save', () => {
  assert.equal(R.ago(NOW - 20e3, NOW), 'just now');
  assert.equal(R.ago(NOW - 5 * 60e3, NOW), '5 min ago');
  assert.equal(R.ago(NOW - 3 * 3600e3, NOW), '3 h ago');
  assert.equal(R.ago(NOW - DAY, NOW), 'yesterday');
  assert.equal(R.ago(NOW - 4 * DAY, NOW), '4 days ago');
  assert.equal(R.ago(0, NOW), '');
});

// ---------- the owner's edits ----------
test('draftOf copies the list without the marks, and editing it leaves the list alone', () => {
  const list = { rev: 2, at: 5, tiers: [row('t1', 'TOP', { id: 'a', name: 'Al', was: 2, movedAt: 9 })] };
  const d = R.draftOf(list);
  assert.deepEqual(d, { tiers: [{ id: 't1', name: 'TOP', people: [{ id: 'a', name: 'Al' }] }] });
  d.tiers[0].people[0].name = 'changed';
  assert.equal(list.tiers[0].people[0].name, 'Al');
});

test('addPerson puts a tidied name at the end of the row with a fresh id', () => {
  const before = draft();
  const { draft: d, id } = R.addPerson(before, 't2', '  Gavin   B ');
  assert.deepEqual(shape(d), [['Omar', 'Bing'], ['Sal', 'Gavin B'], []]);
  assert.match(id, /^[a-z0-9]{1,10}$/);
  assert.equal(d.tiers.flatMap((t) => t.people).filter((p) => p.id === id).length, 1);
  assert.deepEqual(shape(before), [['Omar', 'Bing'], ['Sal'], []], 'the old draft is untouched');
});

test('addPerson refuses an empty name, a name that is too long and a full list', () => {
  assert.throws(() => R.addPerson(draft(), 't1', '   '), /name/i);
  assert.throws(() => R.addPerson(draft(), 't1', 'x'.repeat(R.LIMITS.NAME + 1)), /name/i);
  const full = { tiers: [{ id: 't1', name: 'TOP', people: Array.from({ length: R.LIMITS.PEOPLE }, (_, i) => ({ id: 'p' + i, name: 'P' + i })) }] };
  assert.throws(() => R.addPerson(full, 't1', 'One More'), /150|full|most/i);
});

test('two people added in a row never share an id', () => {
  let d = draft();
  const ids = new Set();
  for (let i = 0; i < 60; i++) { const r = R.addPerson(d, 't3', 'P' + i); d = r.draft; ids.add(r.id); }
  assert.equal(ids.size, 60);
});

test('renamePerson changes the name and keeps the id and the place', () => {
  const d = R.renamePerson(draft(), 'bing', ' Big  Bing ');
  assert.deepEqual(d.tiers[0].people[1], { id: 'bing', name: 'Big Bing' });
  assert.throws(() => R.renamePerson(draft(), 'bing', ''), /name/i);
});

test('removePerson takes them off', () => {
  assert.deepEqual(shape(R.removePerson(draft(), 'omar')), [['Bing'], ['Sal'], []]);
});

test('movePerson drops them at a spot in any row', () => {
  assert.deepEqual(shape(R.movePerson(draft(), 'sal', 't1', 0)), [['Sal', 'Omar', 'Bing'], [], []]);
  assert.deepEqual(shape(R.movePerson(draft(), 'omar', 't1', 1)), [['Bing', 'Omar'], ['Sal'], []]);
  assert.deepEqual(shape(R.movePerson(draft(), 'omar', 't3', 99)), [['Bing'], ['Sal'], ['Omar']]);
  assert.deepEqual(shape(R.movePerson(draft(), 'nobody', 't3', 0)), shape(draft()));
});

test('stepPerson moves one place inside a row', () => {
  assert.deepEqual(shape(R.stepPerson(draft(), 'bing', -1)), [['Bing', 'Omar'], ['Sal'], []]);
  assert.deepEqual(shape(R.stepPerson(draft(), 'omar', 1)), [['Bing', 'Omar'], ['Sal'], []]);
});

test('stepPerson at the edge of a row crosses into the next row', () => {
  assert.deepEqual(shape(R.stepPerson(draft(), 'sal', -1)), [['Omar', 'Bing', 'Sal'], [], []]);
  assert.deepEqual(shape(R.stepPerson(draft(), 'bing', 1)), [['Omar'], ['Bing', 'Sal'], []]);
  assert.deepEqual(shape(R.stepPerson(draft(), 'sal', 1)), [['Omar', 'Bing'], [], ['Sal']]);
});

test('stepPerson at the very top or bottom changes nothing', () => {
  assert.deepEqual(shape(R.stepPerson(draft(), 'omar', -1)), shape(draft()));
  const d = R.movePerson(draft(), 'sal', 't3', 0);
  assert.deepEqual(shape(R.stepPerson(d, 'sal', 1)), shape(d));
});

test('addTier adds a named row at the bottom, up to the limit', () => {
  let d = R.addTier(draft(), ' BENCH ');
  assert.deepEqual(d.tiers.map((t) => t.name), ['GIGACHAD', 'CHAD', 'MID', 'BENCH']);
  assert.equal(new Set(d.tiers.map((t) => t.id)).size, 4);
  while (d.tiers.length < R.LIMITS.TIERS) d = R.addTier(d, 'ROW');
  assert.throws(() => R.addTier(d, 'ONE MORE'), /rows/i);
});

test('renameTier renames a row and refuses an empty or over-long name', () => {
  assert.equal(R.renameTier(draft(), 't2', ' ALPHA ').tiers[1].name, 'ALPHA');
  assert.throws(() => R.renameTier(draft(), 't2', ' '), /name/i);
  assert.throws(() => R.renameTier(draft(), 't2', 'x'.repeat(R.LIMITS.TIER_NAME + 1)), /name/i);
});

test('removeTier hands its people to the row above, keeping everybody in order', () => {
  const d = R.removeTier(draft(), 't2');
  assert.deepEqual(d.tiers.map((t) => t.name), ['GIGACHAD', 'MID']);
  assert.deepEqual(shape(d), [['Omar', 'Bing', 'Sal'], []]);
});

test('removing the top row hands its people to the front of the next row', () => {
  assert.deepEqual(shape(R.removeTier(draft(), 't1')), [['Omar', 'Bing', 'Sal'], []]);
});

test('the last row cannot be removed', () => {
  const one = { tiers: [row('t1', 'ONLY', 'Omar')] };
  assert.throws(() => R.removeTier(one, 't1'), /row/i);
});

test('sameList is true only when rows, names and order all match', () => {
  assert.equal(R.sameList(draft(), draft()), true);
  assert.equal(R.sameList(draft(), R.stepPerson(draft(), 'bing', -1)), false);
  assert.equal(R.sameList(draft(), R.renameTier(draft(), 't1', 'TOP')), false);
  assert.equal(R.sameList(draft(), R.renamePerson(draft(), 'sal', 'Sally')), false);
  assert.equal(R.sameList({ rev: 9, at: 9, tiers: [row('t1', 'TOP', { id: 'a', name: 'Al', was: 2, movedAt: 3 })] }, { tiers: [row('t1', 'TOP', { id: 'a', name: 'Al' })] }), true);
});

// ---------- the calls ----------
test('fetchChad asks with the session token and returns the checked list and whether I may edit', async () => {
  const seen = [];
  const M = await load({ fetch: async (url, opts) => { seen.push([url, opts]); return json(200, { ok: true, chad: { rev: 2, at: 7, tiers: [row('t1', 'TOP', 'Omar')] }, edit: true }); } });
  const r = await M.fetchChad();
  assert.equal(seen[0][0], 'https://bing-ball.onrender.com/api/fp/chad');
  assert.equal(seen[0][1].method, 'GET');
  assert.equal(seen[0][1].headers.Authorization, 'Bearer tok');
  assert.equal(r.edit, true);
  assert.deepEqual(shape(r.list), [['Omar']]);
});

test('fetchChad says edit: false for anybody the server did not mark', async () => {
  const M = await load({ fetch: async () => json(200, { ok: true, chad: { rev: 0, at: 0, tiers: [row('t1', 'TOP')] } }) });
  assert.equal((await M.fetchChad()).edit, false);
});

test('fetchChad throws when the answer holds no list', async () => {
  const M = await load({ fetch: async () => json(200, { ok: true }) });
  await assert.rejects(M.fetchChad(), /rankings/i);
});

test('fetchChad passes on the 401 a guest gets', async () => {
  const M = await load({ fetch: async () => json(401, { ok: false, error: 'Not logged in' }) });
  await assert.rejects(M.fetchChad(), (e) => e.status === 401);
});

test('saveChad posts the rev and only ids and names', async () => {
  const seen = [];
  const M = await load({ fetch: async (url, opts) => { seen.push([url, opts]); return json(200, { ok: true, chad: { rev: 3, at: 9, tiers: [row('t1', 'TOP', 'Omar')] }, edit: true }); } });
  const d = { tiers: [row('t1', 'TOP', { id: 'omar', name: 'Omar', was: 4, movedAt: 1, extra: true })] };
  const r = await M.saveChad(d, 2);
  assert.equal(seen[0][1].method, 'POST');
  assert.deepEqual(JSON.parse(seen[0][1].body), { rev: 2, tiers: [{ id: 't1', name: 'TOP', people: [{ id: 'omar', name: 'Omar' }] }] });
  assert.equal(r.list.rev, 3);
});

// ---------- where a dragged chip lands ----------
const rect = (left, top, width = 100, height = 40) => ({ left, top, width, height, right: left + width, bottom: top + height });

test('rowAt picks the row the pointer is over', () => {
  const rws = [{ top: 100, bottom: 180 }, { top: 190, bottom: 270 }, { top: 280, bottom: 360 }];
  assert.equal(R.rowAt(rws, 120), 0);
  assert.equal(R.rowAt(rws, 200), 1);
  assert.equal(R.rowAt(rws, 360), 2);
});

test('rowAt snaps to the nearest row from a gap, from above and from below', () => {
  const rws = [{ top: 100, bottom: 180 }, { top: 190, bottom: 270 }];
  assert.equal(R.rowAt(rws, 183), 0);
  assert.equal(R.rowAt(rws, 188), 1);
  assert.equal(R.rowAt(rws, 40), 0);
  assert.equal(R.rowAt(rws, 380), 1);
});

test('rowAt gives up when the pointer is far from every row', () => {
  const rws = [{ top: 100, bottom: 180 }];
  assert.equal(R.rowAt(rws, 600), -1);
  assert.equal(R.rowAt([], 100), -1);
});

test('dropIndex reads a wrapped row like text: before the chip whose left half the pointer is in', () => {
  const chips = [rect(0, 0), rect(110, 0), rect(220, 0), rect(0, 50), rect(110, 50)];      // two lines: 3 chips, then 2
  assert.equal(R.dropIndex(chips, 10, 20), 0);
  assert.equal(R.dropIndex(chips, 60, 20), 1, 'past the middle of the first chip');
  assert.equal(R.dropIndex(chips, 215, 20), 2);
  assert.equal(R.dropIndex(chips, 400, 20), 3, 'past the end of line 1 = in front of line 2');
  assert.equal(R.dropIndex(chips, 20, 70), 3);
  assert.equal(R.dropIndex(chips, 400, 70), 5, 'past the last chip = the end');
  assert.equal(R.dropIndex(chips, 50, 200), 5, 'below everything = the end');
  assert.equal(R.dropIndex(chips, 50, -30), 0, 'above everything = the front');
  assert.equal(R.dropIndex([], 5, 5), 0);
});
