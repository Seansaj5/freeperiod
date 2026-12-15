import test from 'node:test';
import assert from 'node:assert/strict';
import { draftFor, limits, pitchBody, problem } from '../fp/pitch-model.js';

function local(t) {
  const values = new Map();
  globalThis.localStorage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
  t.after(() => { delete globalThis.localStorage; });
  return values;
}

test('a title and a gameplay loop suffice, but whitespace cannot pad the loop', () => {
  assert.ok(problem('title', ' \n  '));
  assert.ok(problem('gameplay', 'Jump     up!'));
  assert.equal(problem('gameplay', 'Fly a kite'), '');
  for (const [key, max] of Object.entries(limits)) {
    assert.equal(problem(key, 'x'.repeat(max)), '');
    assert.ok(problem(key, 'x'.repeat(max + 1)));
    if (!['title', 'gameplay'].includes(key)) assert.equal(problem(key, ''), '');
  }
});

test('structured submission keeps long text, newlines and every field separate from its short summary', () => {
  const full = Object.fromEntries(Object.entries(limits).map(([key, n]) => [key, 'x'.repeat(n)]));
  full.title = '  Skybound  ';
  full.twist = 'Ride lightning.\n\nAvoid storms.';
  const { category, text, pitch } = pitchBody(full);
  assert.equal(category, 'fp-newgame');
  assert.equal(text, 'Game idea — Skybound');
  assert.deepEqual(pitch, { ...full, title: 'Skybound' });
});

test('drafts restore per user, isolate guests, and a late response leaves a newer draft intact', t => {
  local(t);
  const first = draftFor('guest');
  first.draft.fields.title = 'Bright Sky';
  first.draft.hue = 65;
  assert.equal(first.save(), true);
  assert.equal(draftFor('').restored, false);
  assert.equal(draftFor('someone').restored, false);
  const next = draftFor('guest');
  assert.deepEqual(next.draft, first.draft);
  next.draft.fields.title = 'Night Sky';
  next.save();
  first.clearSent();
  assert.deepEqual(draftFor('guest').draft, next.draft);
  next.clearSent();
  assert.equal(draftFor('guest').restored, false);
});

test('invalid local data is ignored and disabled storage keeps a draft in the current tab', t => {
  const values = local(t);
  const first = draftFor('test');
  first.draft.fields.title = 'Flight';
  first.save();
  values.set([...values.keys()][0], 'bad-json');
  assert.equal(draftFor('test').restored, false);
  delete globalThis.localStorage;
  assert.equal(first.save(), false);
  const second = draftFor('test');
  assert.equal(second.draft.fields.title, 'Flight');
  second.clearSent();
  assert.equal(draftFor('test').restored, false);
});
