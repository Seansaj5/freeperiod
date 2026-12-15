import test from 'node:test';
import assert from 'node:assert/strict';
import { isDoomBanner } from '../fp/chat/doom.js';

const id = 'a6daca50-ecda-4c74-81f4-b9511147491a';
const file = 'doom-1f8e9da6-dacd-4375-846d-333f9b700932';
const owner = { role: 'owner', id, banner_path: 'banners/' + id + '/' + file + '.png' };

test('animated panel follows the displayed owner and their own marked banner', () => {
  for (const ext of ['png', 'webp', 'jpg', 'jpeg']) {
    assert.ok(isDoomBanner({ ...owner, banner_path: 'banners/' + id + '/' + file + '.' + ext }));
  }
  for (const role of ['member', 'mod', 'admin', 'player', null, undefined]) {
    assert.equal(isDoomBanner({ ...owner, role, username: 'owner' }), false);
  }
  assert.equal(isDoomBanner({ ...owner, id: '1f8e9da6-dacd-4375-846d-333f9b700932' }), false);
  assert.equal(isDoomBanner(null), false);
});

test('regular uploads, unrelated paths and malformed filenames stay still', () => {
  for (const banner_path of [null, '', owner.banner_path.replace('doom-', ''), owner.banner_path.replace('banners/', 'avatars/'),
    owner.banner_path + '?x', owner.banner_path + '.svg', 'banners/' + id + '/doom-selfie.png', 'banners/' + id + '/other/' + file + '.png']) {
    assert.equal(isDoomBanner({ ...owner, banner_path }), false);
  }
});
