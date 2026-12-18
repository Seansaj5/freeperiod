import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';

const WebSocket = createRequire(new URL('../server/package.json', import.meta.url))('ws');
const users = new Map([
  ['Bearer owner-token', { username: 'Morgan', role: 'owner' }],
  ['Bearer admin-token', { username: 'Saj', role: 'admin' }],
  ['Bearer player-token', { username: 'Taylor', role: 'player' }],
]);

test('anyone can enter a room, signed in or as a guest, and only the owner receives owner tools', { timeout: 10000 }, async (t) => {
  const api = http.createServer((req, res) => {
    if (req.url !== '/api/me') return res.writeHead(404).end();
    const user = users.get(req.headers.authorization);
    res.writeHead(user ? 200 : 401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ user }));
  });
  await new Promise((resolve) => api.listen(0, '127.0.0.1', resolve));
  t.after(() => api.close());

  const probe = http.createServer();
  await new Promise((resolve) => probe.listen(0, resolve));
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  const server = spawn(process.execPath, ['server/index.js'], {
    cwd: new URL('..', import.meta.url),
    env: { ...process.env, PORT: String(port), ACCOUNTS_API: `http://127.0.0.1:${api.address().port}`, OWNER_USERNAMES: 'Saj' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(() => server.kill());
  await once(server.stdout, 'data');

  function enter(token, code) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(`ws://127.0.0.1:${port}`);
      t.after(() => ws.terminate());
      ws.once('error', reject);
      ws.once('open', () => ws.send(JSON.stringify({ t: 'hello', mode: code ? 'join' : 'create', code, name: 'Saj', token })));
      ws.once('message', (raw) => resolve(JSON.parse(raw)));
      ws.once('close', (status, reason) => resolve({ status, reason: reason.toString() }));
    });
  }

  const owner = await enter('owner-token');
  assert.equal(owner.t, 'welcome');
  assert.ok(owner.code);
  assert.equal(owner.name, 'Morgan');
  assert.equal(owner.own, true);
  const player = await enter('player-token', owner.code);
  assert.equal(player.t, 'welcome');
  assert.equal(player.code, owner.code);
  assert.equal(player.name, 'Taylor');
  assert.equal(player.own, false);
  // no sign-in, or one the accounts service rejects: a guest. A guest can't take an owner's name.
  for (const token of [undefined, 'invalid-token']) {
    const guest = await enter(token, owner.code);
    assert.equal(guest.t, 'welcome');
    assert.equal(guest.name, 'Player');
    assert.equal(guest.own, false);
  }
  const admin = await enter('admin-token', owner.code);
  assert.equal(admin.t, 'welcome');
  assert.equal(admin.code, owner.code);
  assert.equal(admin.name, 'Saj');
  assert.equal(admin.own, false);
});
