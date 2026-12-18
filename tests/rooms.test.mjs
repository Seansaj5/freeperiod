import test from 'node:test';
import assert from 'node:assert/strict';
import { consumeJoin, inviteLink, pastedInvite, readInvite, rememberJoin, roomCode, roomInfo } from '../fp/rooms/model.js';
import { passFor } from '../fp/chat/share-pass-model.js';
import { NetSession } from '../games/nova-party/js/net.js';

const game = id => ({ id, url: 'games/' + id + '/', joins: true });
const dust = { ...game('dust-run'), url: 'games/dust-run/?v=dust3' };
const close = game('close-call'), nova = game('nova-party'), brawl = game('brawl-period');
const home = 'https://example.org/arcade/';
const play = home + 'play.html?g=nova-party';

test('only known first-party room games use their native code rules', () => {
  for (const g of [close, nova, dust]) {
    assert.equal(roomCode(g.id, ' abCd '), 'ABCD');
    for (const s of ['ABC1', 'ABC', 'ABCDE', 'abß', null, ['ABCD']]) assert.equal(roomCode(g.id, s), null);
  }
  for (const s of ['abcd', 'T2B98', '12vQ56']) assert.equal(roomCode(brawl.id, s), s.toUpperCase());
  for (const s of ['ABC', '1234567', 'XYZ#']) assert.equal(roomCode(brawl.id, s), null);
  for (const g of [{ ...nova, url: 'https://evil.example/' }, { ...brawl, joins: false }, game('other'), null]) {
    assert.equal(roomInfo(g), null);
    assert.equal(inviteLink(g, 'ABCD', play), null);
  }
});

test('only exact invites round trip, without page parameters, credentials or unrelated fragments', () => {
  assert.equal(inviteLink(nova, 'abcd', play + '&room=EFGH#other'), home + '#room=nova-party.ABCD');
  const invite = { id: nova.id, code: 'ABCD' };
  assert.deepEqual(readInvite('#room=nova-party.AbCd'), invite);
  assert.deepEqual(pastedInvite(home + '#room=nova-party.ABCD', home), invite);
  assert.deepEqual(pastedInvite(home + 'games/brawl-period/?join=AB98', home), { id: brawl.id, code: 'AB98' });
  for (const bad of ['#room=secret-game.ABCD', '#room=nova-party.AB98', '#room=nova-party.ABCD&x=1', '#room=brawl-period.%00XYZ', '#room=close-call.↙ABC']) {
    assert.equal(readInvite(bad), null);
  }
  for (const prefix of ['https://evil.example/', 'https://me@example.org/arcade/', 'https://example.org/', home + '?key=1', play]) {
    assert.equal(pastedInvite(prefix + '#room=nova-party.ABCD', home), null);
  }
  assert.equal(pastedInvite(home + 'games/brawl-period/?join=1234&other=5', home), null);
});

test('the Messages picker gets only the active room, even when play opened from an older friend link', () => {
  for (const item of [nova, brawl, close, dust]) {
    const from = home + 'play.html?g=' + item.id + '&room=PAST#other';
    const code = item === brawl ? 'B9Q0NX' : 'NEWT';
    const href = inviteLink(item, code.toLowerCase(), from);
    const pass = passFor(href, home, [item]);
    assert.equal(pass.href, home + '#room=' + item.id + '.' + code);
    assert.equal(pass.value, code);
    assert.equal(passFor(from, home, [item]), null);
    assert.equal(passFor(inviteLink(item, null, from), home, [item]), null);
  }
});

test('a manual room is single-use and never overrides a chat link, another game or a reload', () => {
  const map = new Map();
  const store = { setItem: (k, v) => map.set(k, v), getItem: k => map.get(k), removeItem: k => map.delete(k) };
  const take = (target = play, from = home, nav = 'navigate', time = 4000) => consumeJoin(nova, store, target, from, nav, time);
  for (const args of [[play + '&room=AAAA'], [play + '&room='], [play + '#room=nova-party.ABCD'],
    [play + '&join=ABCD'], [play, home, 'reload'], [play, home, 'back_forward'], [play, 'https://elsewhere.invalid/'],
    [play, home, 'navigate', 20000], [play, home, 'navigate', 1000]]) {
    assert.ok(rememberJoin(nova, 'ABCD', store, 2000));
    assert.equal(take(...args), null);
    assert.equal(take(), null);
  }
  rememberJoin(close, 'abcd', store, 2000);
  assert.equal(take(), null);
  rememberJoin(nova, 'abcd', store, 2000);
  assert.deepEqual(take(), { code: 'ABCD', manual: false });
  assert.equal(take(), null);
  rememberJoin(nova, 'abcd', store, 2000);
  assert.deepEqual(take(play, ''), { code: 'ABCD', manual: true });
  assert.equal(rememberJoin(nova, 'abcd', null), false);
  assert.equal(rememberJoin(brawl, 'X', store), false);
});

test('Nova preserves rejected room reasons and still signals disconnects for established rooms', async t => {
  const original = globalThis.WebSocket;
  t.after(() => { globalThis.WebSocket = original; });
  globalThis.WebSocket = class {
    close() { this.onclose(); }
    message(msg) { this.onmessage({ data: JSON.stringify(msg) }); }
  };
  let drops = 0;
  for (const msg of ['No room with that code.', 'That room is full.', 'You were removed from that room.']) {
    const client = new NetSession('ws://localhost/');
    client.on.close = () => { drops++; };
    const connecting = client.connect({ mode: 'join', code: 'ABCD' });
    client.ws.message({ t: 'err', msg });
    await assert.rejects(connecting, { message: msg });
    assert.equal(drops, 0);
  }
  const connected = new NetSession('ws://localhost/');
  connected.on.close = () => { drops++; };
  const ready = connected.connect({ mode: 'join', code: 'ABCD' });
  connected.ws.message({ t: 'welcome', id: 2, code: 'ABCD' });
  await ready;
  connected.ws.close();
  assert.equal(drops, 1);
});

test('Dust Run accepts only its exact local build and the four-letter native invite', () => {
  assert.equal(roomInfo(dust).size, 'Up to 4 riders');
  for (const url of ['games/dust-run/', 'games/dust-run/?v=dust2', dust.url + '#extra',
    dust.url + '&join=ABCD', 'https://other.example/' + dust.url]) {
    assert.equal(roomInfo({ ...dust, url }), null);
  }
  const direct = home + dust.url + '&dust=COZY';
  const invite = { id: 'dust-run', code: 'COZY' };
  assert.deepEqual(pastedInvite(direct, home), invite);
  assert.deepEqual(pastedInvite(home + '#room=dust-run.cozy', home), invite);
  for (const bad of [direct + '#extra', direct + '&token=x', direct.replace('dust3', 'dust2'),
    direct.replace('COZY', 'XYZ1'), direct.replace('example.org', 'fake.example.org')]) {
    assert.equal(pastedInvite(bad, home), null);
  }
  const map = new Map();
  const tab = { setItem: (k, v) => map.set(k, v), getItem: k => map.get(k), removeItem: k => map.delete(k) };
  assert.equal(rememberJoin(dust, invite.code, tab), true);
  const href = home + 'play.html?g=dust-run';
  assert.deepEqual(consumeJoin(dust, tab, href, home, 'navigate'), { code: 'COZY', manual: false });
  assert.equal(consumeJoin(dust, tab, href, home, 'navigate'), null);
});
