import test from 'node:test';
import assert from 'node:assert/strict';
import { launcherRoute } from '../fp/launcher/index.js';

test('the launcher accepts only explicit feature fragments and leaves auth callbacks alone', () => {
  for (const hash of ['', '#', '#access_token=abc&token_type=bearer', '#room', '#flight-log',
    '#room=abc&access_token=xyz', '#flight=xyz?next=abc', '#inbox', '#flight?code=XYZ', '#whats-new=', '#whats-new-more', '#whats-new?code=callback']) {
    assert.equal(launcherRoute(hash), null);
  }
  assert.deepEqual(launcherRoute('#whats-new'), { name: 'updates', hash: '#whats-new' });
  for (const hash of ['#flight', '#flight=1.20261215.abcABC-_01234', '#flight=']) {
    assert.deepEqual(launcherRoute(hash), { name: 'flight', hash });
  }
  for (const hash of ['#room=close-call.ABCD', '#room=nova-party.PLAY', '#room=brawl-period.AB13N6', '#room=']) {
    assert.deepEqual(launcherRoute(hash), { name: 'rooms', hash });
  }
});

test('oversized links reach the feature as invalid rather than partially valid invites', () => {
  for (const [prefix, name] of [['#flight=', 'flight'], ['#room=', 'rooms']]) {
    assert.deepEqual(launcherRoute(prefix + 'x'.repeat(5000)), { name, hash: prefix });
  }
});

test('legacy challenge redirects carry only safe replay characters into the player', () => {
  for (const hash of ['#flight=abc%26token', '#flight=abc#extra', '#flight=../path', '#flight=abc=123']) {
    assert.deepEqual(launcherRoute(hash), { name: 'flight', hash: '#flight=' });
  }
});
