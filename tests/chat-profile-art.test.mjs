import test from 'node:test';
import assert from 'node:assert/strict';
import { AVATARS, BANNERS, PALETTES, pictureFile, ownerPictures } from '../fp/chat/profile-art.js';
import { checkProfile, profileDiff } from '../fp/chat/perms.js';

test('profile gallery contains distinct, self-contained public illustrations at upload resolution', () => {
  for (const [items, w, h] of [[AVATARS, 512, 512], [BANNERS, 1500, 600]]) {
    assert.ok(items.length >= (w === 512 ? 12 : 9));
    assert.equal(new Set(items.map(item => item.id)).size, items.length);
    assert.equal(new Set(items.map(item => item.src)).size, items.length);
    for (const item of items) {
      assert.ok(Object.isFrozen(item));
      assert.ok(item.label);
      assert.match(item.src, /^data:image\/svg\+xml;charset=utf-8,/);
      const svg = decodeURIComponent(item.src.split(',')[1]);
      assert.ok(svg.includes(`width="${w}" height="${h}"`));
      assert.doesNotMatch(svg, /<script|href=|foreignObject|<image|<style|onload=/i);
      assert.doesNotMatch(item.id + item.label, /sovereign|citadel/i);
    }
  }
});

test('public palettes use valid profile columns and leave photos, earned flair and privacy unchanged', () => {
  assert.ok(PALETTES.length >= 6);
  for (const { label, values } of PALETTES) {
    assert.doesNotMatch(label, /sovereign/i);
    assert.deepEqual(checkProfile(values), []);
    assert.deepEqual(profileDiff({}, values), values);
    assert.deepEqual(Object.keys(values).sort(), ['banner_color', 'name_color', 'name_color2', 'name_fill', 'theme_a', 'theme_b']);
  }
});

test('arbitrary image objects and malformed owner artwork never reach the canvas', async () => {
  await assert.rejects(pictureFile({ ...AVATARS[0] }), /Unknown picture/);
  const avatar = { ...AVATARS[0], id: 'sovereign' }, banner = { ...BANNERS[0], id: 'citadel' };
  assert.throws(() => ownerPictures({ ok: false, avatar, banner }), /Unknown artwork/);
  assert.throws(() => ownerPictures({ ok: true, avatar, banner: { ...banner, src: 'https://example.invalid/' } }), /Unknown artwork/);
  assert.throws(() => ownerPictures({ ok: true, avatar: banner, banner: avatar }), /Unknown artwork/);
  const art = ownerPictures({ ok: true, avatar, banner });
  assert.ok(Object.isFrozen(art.avatar) && Object.isFrozen(art.banner));
});

test('the optional private PNG is never required to open the older owner gallery', async () => {
  const response = { ok: true, avatar: { ...AVATARS[0], id: 'sovereign' }, banner: { ...BANNERS[0], id: 'citadel' } };
  assert.equal(ownerPictures(response).panel, undefined);
  const panel = { id: 'doom', label: 'Animated banner', src: 'data:image/png;base64,' };
  for (const src of ['https://example.invalid/', panel.src + '1234', AVATARS[0].src]) {
    assert.equal(ownerPictures({ ...response, panel: { ...panel, src } }).panel, undefined);
  }
  // Synthetic PNG header only. The original image stays on the owner-authenticated server.
  const header = Buffer.alloc(32);
  Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').copy(header);
  header.writeUInt32BE(750, 16);
  header.writeUInt32BE(252, 20);
  header[24] = 8; header[25] = 2;
  panel.src += header.toString('base64');
  const item = ownerPictures({ ...response, panel }).panel;
  assert.ok(Object.isFrozen(item));
  const file = await pictureFile(item);
  assert.equal(file.type, 'image/png');
  assert.deepEqual(Buffer.from(await file.arrayBuffer()), header);
  assert.ok(![...AVATARS, ...BANNERS].some(art => art.id === panel.id));
});
