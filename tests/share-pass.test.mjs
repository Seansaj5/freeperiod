import test from 'node:test';
import assert from 'node:assert/strict';
import { passFor, recipients, matching, sendPass } from '../fp/chat/share-pass-model.js';
import { launcherRoute } from '../fp/launcher/index.js';
import { flightFragment } from '../fp/flight/fragment.js';
import { course, newFlight, advance, TICKS, challengeHash, readChallenge } from '../fp/flight/engine.js';

const home = 'https://example.org/arcade/';
const games = [{ id: 'nova-party', title: 'Nova Party', joins: true, url: 'games/nova-party/' }];
const href = home + '#room=nova-party.ABCD';
const pass = passFor(href, home, games);
const accepted = (id, fields) => ({ status: 'accepted', other: id, profile: { id, username: id, ...fields } });
const row = accepted('sam', { display_name: 'Star Runner' });
const friend = { id: 'sam', name: 'Star Runner', username: 'sam' };

function fixture() {
  const calls = [];
  const data = {
    listFriends: async () => [row],
    listBlocks: async () => [],
    startDM: async id => { calls.push(['start', id]); return 'direct-id'; },
    sendMessage: async (target, message) => {
      calls.push(['message', target, message.body, message.clientId]);
      message.onPending({ tempId: 'temporary' });
    },
    discardSend: id => calls.push(['discard', id]),
  };
  return { calls, data, ownId: 'me', active: () => true, friend, pass, clientId: 'one-intent' };
}

test('only a complete, first-party invitation or verified replay can be offered for sending', () => {
  assert.equal(pass.value, 'ABCD');
  const day = '2026-12-01', flight = newFlight(course(day));
  for (let i = 0; i < TICKS; i++) advance(flight, i % 73 < 30);
  const ghost = home + challengeHash(day, flight);
  assert.equal(passFor(ghost, home, games).value, flight.score + '/40');
  for (const invalid of [null, ' ' + href, href + '\n', home + '#flight', ghost + 'X',
    'https://example.org/#room=nova-party.ABCD', href + '&token=abc', href.replace('example.org', 'example.net')]) {
    assert.equal(passFor(invalid, home, games), null);
  }
});

test('a shared daily replay survives the launcher and player without a game list in the frame', () => {
  const day = '2025-11-09', run = newFlight(course(day));
  for (let i = 0; i < TICKS; i++) advance(run, i % 48 < 24);
  const hash = challengeHash(day, run);
  const pass = passFor(home + hash, home, undefined);
  assert.equal(pass.value, run.score + '/40');
  const route = launcherRoute(new URL(pass.href).hash);
  const challenge = readChallenge(flightFragment(route.hash));
  assert.equal(challenge.day, day);
  assert.deepEqual(challenge.replay.input, run.input);
  assert.equal(passFor(home + 'games/paper-flight/' + hash, home, undefined), null);
  assert.equal(flightFragment(hash + '&access_token=private'), '');
  assert.equal(flightFragment('#room=nova-party.ABCD'), '');
});

test('search uses only accepted, unblocked people with matching profiles, with no DM activity', async () => {
  const f = fixture();
  f.data.listFriends = async () => [
    row, row, accepted('me'), accepted('blocked'), accepted('bot', { is_bot: true }),
    { ...accepted('asking'), status: 'pending' }, accepted('banned', { banned: true }),
    accepted('missing', { username: 'someone' }), accepted('wrong', { id: 'someone-else' }),
    { other: 'hidden', status: 'accepted' }, accepted('alex'),
  ];
  f.data.listBlocks = async () => ['blocked'];
  const list = await recipients(f.data, f.ownId);
  assert.deepEqual(list.map(p => p.id), ['alex', 'sam']);
  assert.deepEqual(matching(list, ' @SAM '), [friend]);
  assert.deepEqual(matching(list, 'run'), [friend]);
  assert.deepEqual(matching(list, 'blocked'), []);
  assert.deepEqual(f.calls, []);
});

test('fresh friendship, handle and block checks must still pass on confirmation', async () => {
  for (const changes of [
    { listFriends: async () => [] },
    { listFriends: async () => [accepted('sam', { username: 'different' })] },
    { listBlocks: async () => ['sam'] },
  ]) {
    const f = fixture();
    Object.assign(f.data, changes);
    assert.equal(await sendPass(f), 'unavailable');
    assert.deepEqual(f.calls, []);
  }
  for (const fn of [async () => null, async () => { throw new Error('offline'); }]) {
    const f = fixture();
    f.data.listBlocks = fn;
    await assert.rejects(sendPass(f));
    assert.deepEqual(f.calls, []);
  }
});

test('account change, aborted parent, or missing direct conversation stop before insert', async () => {
  for (const step of ['initial', 'recipients', 'dm']) {
    const f = fixture();
    let valid = step !== 'initial';
    f.active = () => valid;
    f.data.listFriends = async () => { if (step === 'recipients') valid = false; return [row]; };
    f.data.startDM = async id => { f.calls.push(['start', id]); valid = false; return 'direct-id'; };
    await sendPass(f);
    assert.deepEqual(f.calls, step === 'dm' ? [['start', 'sam']] : []);
  }
  const f = fixture();
  f.data.startDM = async () => null;
  assert.equal(await sendPass(f), 'unavailable');
  assert.deepEqual(f.calls, []);
});

test('only the reviewed link goes to a single DM, with the same client ID on an explicit retry', async () => {
  const f = fixture();
  const send = f.data.sendMessage;
  f.data.sendMessage = async (...args) => { await send(...args); throw new Error('response lost'); };
  await assert.rejects(sendPass(f), /response lost/);
  f.data.sendMessage = send;
  assert.equal(await sendPass(f), 'sent');
  const expected = [['start', 'sam'], ['message', { dm: 'direct-id' }, href, 'one-intent']];
  assert.deepEqual(f.calls, [...expected, ['discard', 'temporary'], ...expected]);
});
