import test from 'node:test';
import assert from 'node:assert/strict';
import { _inject, searchMessages, loadMessages } from '../fp/chat/data.js';
import { dayRange } from '../fp/chat/feedlogic.js';

// Only the injected client is used. Keep a log of the exact PostgREST operations.
function fakeClient(data = []) {
  const calls = [];
  const client = {};
  for (const method of ['from', 'select', 'eq', 'gte', 'lt', 'ilike', 'order', 'limit']) {
    client[method] = (...args) => { calls.push([method, ...args]); return method === 'limit' ? { data } : client; };
  }
  _inject({ client, me: () => ({ id: 'me' }) });
  return calls;
}

test('conversation search combines local date bounds, a literal string and private DM scope', async () => {
  const calls = fakeClient([{ id: 3, body: '1_0%\\done', author_id: 'friend' }, { id: 2, author_id: 'blocked' }, { id: 1, deleted: true }]);
  const opts = { date: '2026-03-08', text: ' 1_0%\\done ', isBlocked: (id) => id === 'blocked', before: 4 };
  const page = await searchMessages({ dm: 'abc' }, opts);
  assert.deepEqual(page.items.map((m) => m.id), [3]);
  assert.equal(page.before, null);
  const { start, end } = dayRange(opts.date);
  assert.deepEqual(calls.filter(([method]) => method !== 'select'), [
    ['from', 'messages'], ['eq', 'dm_id', 'abc'], ['eq', 'deleted', false],
    ['gte', 'created_at', start], ['lt', 'created_at', end],
    ['ilike', 'body', '%1\\_0\\%\\\\done%'], ['lt', 'id', 4],
    ['order', 'id', { ascending: false }], ['limit', 26],
  ]);
});

test('channel history can page past blocked results and handles literal asterisks', async () => {
  const calls = fakeClient(Array.from({ length: 26 }, (_, i) => ({ id: 30 - i, author_id: 'blocked' })));
  const page = await searchMessages({ channel: 12 }, { date: '2026-10-10', isBlocked: () => true });
  assert.deepEqual(page, { items: [], before: 6 });
  assert.deepEqual(calls.filter(([name]) => name === 'eq'), [['eq', 'channel_id', 12], ['eq', 'deleted', false]]);
  assert.ok(!calls.some(([name]) => name === 'ilike'));
  fakeClient([{ id: 1, body: 'a*b' }, { id: 2, body: 'acb' }]);
  const hits = await searchMessages({ channel: 12 }, { text: 'A*B' });
  assert.deepEqual(hits.items.map((m) => m.id), [1]);
});

test('empty, invalid or unscoped searches never issue a request', async () => {
  const calls = fakeClient();
  await searchMessages({ channel: 2 }, { text: '    ' });
  await searchMessages({ channel: 2 }, { date: '2026-02-30', text: 'hello' });
  await assert.rejects(() => searchMessages({}, { text: 'hi' }), { code: 'not_allowed' });
  assert.deepEqual(calls, []);
});

test('a jump gets the match and following messages in ascending order, and prior rows in reverse', async () => {
  const calls = fakeClient([{ id: 8 }, { id: 9 }]);
  const next = await loadMessages({ channel: 2 }, { fromId: 8, limit: 2 });
  assert.deepEqual(next.map((m) => m.id), [8, 9]);
  assert.deepEqual(calls.slice(-3), [['gte', 'id', 8], ['order', 'id', { ascending: true }], ['limit', 2]]);
  const more = fakeClient([{ id: 7 }, { id: 6 }]);
  const prev = await loadMessages({ dm: 'abc' }, { before: 8, limit: 2 });
  assert.deepEqual(prev.map((m) => m.id), [6, 7]);
  assert.deepEqual(more.slice(-3), [['lt', 'id', 8], ['order', 'id', { ascending: false }], ['limit', 2]]);
});
