// Gavin EATS online: rooms of up to 8 people, bots fill the rest. The server runs each room with the same shared code the
// browser uses for solo, so bites, scissors and scores are decided in one place. People move themselves.
// Rounds loop on their own (hide, seek, scores, next Gavin), so there is no lobby: join and you're in the next round.
import http from 'node:http';
import { WebSocketServer } from 'ws';
import { Game } from '../shared/game.js';
import { getMap } from '../shared/map.js';
import { navGrid } from '../shared/nav.js';
import { NET, GAVIN } from '../shared/rules.js';

const PORT = process.env.PORT || 8799;
const TICK_MS = 1000 / NET.TICK;
const SNAP_EVERY = 2;                 // 15 snapshots a second
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const ACCOUNTS_API = (process.env.ACCOUNTS_API || 'https://bing-ball.onrender.com').replace(/\/+$/, '');
const OWNER_NAMES = new Set((process.env.OWNER_USERNAMES || 'Saj,Sean_0,Sean0').split(',').map((n) => n.trim().toLowerCase()).filter(Boolean));

// build the restaurant and the bots' walk grids once at startup
{ const m = getMap(); navGrid(m, GAVIN.R, GAVIN.H); navGrid(m, 0.45, 0.9); }

const rooms = new Map();
let nextId = 1;

const verified = new Map();
async function verifyToken(token) {
  if (typeof token !== 'string' || token.length < 8 || token.length > 400) return null;
  const hit = verified.get(token);
  if (hit && Date.now() - hit.at < 3600e3) return hit.user;
  try {
    const r = await fetch(ACCOUNTS_API + '/api/me', { headers: { Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(75000) });
    if (!r.ok) return null;
    const d = await r.json(), u = d && d.user;
    if (!u || typeof u.username !== 'string') return null;
    const user = { username: u.username.slice(0, 24), role: typeof u.role === 'string' ? u.role : 'player' };
    if (verified.size > 2000) verified.clear();
    verified.set(token, { user, at: Date.now() });
    return user;
  } catch { return null; }
}

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.url === '/health') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok'); }
  if (req.url === '/stats') {
    let players = 0; for (const r of rooms.values()) players += r.players.size;
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ players, rooms: rooms.size }));
  }
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Gavin EATS online server');
});
const wss = new WebSocketServer({ server, maxPayload: 4096 });

const makeCode = () => { for (;;) { let c = ''; for (let i = 0; i < 4; i++) c += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]; if (!rooms.has(c)) return c; } };
function makeRoom(isPublic) {
  const room = { code: makeCode(), public: isPublic, players: new Map(), game: new Game({ seed: (Math.random() * 2 ** 31) >>> 0 }), ticks: 0, last: Date.now(), rvSent: -1, rosterAt: 0, kicked: new Set(), host: 0 };
  rooms.set(room.code, room);
  return room;
}
const cleanName = (n) => String(n || '').replace(/[^\w .\-]/g, '').trim().slice(0, 16) || 'Player';
const guestName = (n) => { const c = cleanName(n); return OWNER_NAMES.has(c.toLowerCase()) ? 'Player' : c; };
const whoKey = (p) => (p.acct ? 'a:' + p.acct.toLowerCase() : 'n:' + p.name.toLowerCase());
const send = (ws, m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
const broadcast = (room, m) => { const s = JSON.stringify(m); for (const p of room.players.values()) if (p.ws.readyState === 1) p.ws.send(s); };

function tickRoom(room) {
  const now = Date.now(), G = room.game;
  const dt = Math.min(0.1, (now - room.last) / 1000);
  room.last = now;
  G.update(dt);
  const ev = G.drain();
  if (ev.length) broadcast(room, { t: 'ev', ev });
  room.ticks++;
  if (room.ticks % SNAP_EVERY === 0) {
    const s = G.snapshot();
    if (s.rv !== room.rvSent || now - room.rosterAt > 3000) { s.ro = G.roster(); room.rvSent = s.rv; room.rosterAt = now; }
    s.host = room.host; s.ts = now; s.t = 'snap';
    broadcast(room, s);
  }
}
setInterval(() => {
  for (const room of rooms.values()) {
    try { tickRoom(room); } catch (e) { console.error('room', room.code, e); }
  }
}, TICK_MS);

function leave(room, p) {
  room.players.delete(p.id);
  room.game.removePlayer(p.id);
  if (!room.players.size) { rooms.delete(room.code); return; }
  if (room.host === p.id) room.host = room.players.keys().next().value;
}

wss.on('connection', (ws) => {
  let room = null, me = null;
  ws.on('message', async (raw) => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m.t !== 'string') return;
    if (m.t === 'ping') return send(ws, { t: 'pong', c: m.c, now: Date.now() });
    if (m.t === 'hello' && !me) {
      me = { pending: true };
      const user = m.token ? await verifyToken(m.token) : null;
      if (ws.readyState !== 1) return;
      const own = !!(user && (user.role === 'owner' || OWNER_NAMES.has(user.username.toLowerCase())));
      me = { id: nextId++, ws, name: user ? cleanName(user.username) : guestName(m.name), acct: user ? user.username : null, own };
      if (m.mode === 'join') {
        room = rooms.get(String(m.code || '').toUpperCase().slice(0, 4));
        if (!room) { me = null; return send(ws, { t: 'err', msg: 'No room with that code.' }); }
        if (room.kicked.has(whoKey(me))) { me = null; room = null; return send(ws, { t: 'err', msg: 'You were removed from that room.' }); }
      } else if (m.mode === 'create') room = makeRoom(false);
      else room = [...rooms.values()].find((r) => r.public && r.players.size < NET.MAX_PEOPLE) || makeRoom(true);
      if (room.players.size >= NET.MAX_PEOPLE) { me = null; room = null; return send(ws, { t: 'err', msg: 'That room is full.' }); }
      room.players.set(me.id, me);
      if (!room.host) room.host = me.id;
      room.game.addPlayer({ id: me.id, name: me.name, own, acct: me.acct });
      const G = room.game;
      // the welcome carries the whole picture (t last: never let a spread overwrite it)
      send(ws, { ...G.full(), snap: G.snapshot(), id: me.id, code: room.code, public: room.public, now: Date.now(), name: me.name, own, host: room.host, t: 'welcome' });
      return;
    }
    if (!me || me.pending || !room) return;
    switch (m.t) {
      case 'st': room.game.state(me.id, m); break;
      case 'a': if (m.a && typeof m.a === 'object') {
        // the host of a private room may set the bot count and skip; owner tools need the owner
        if (m.a.k === 'admin' && !me.own && !(room.host === me.id && !room.public && (m.a.cmd === 'bots' || m.a.cmd === 'skip'))) break;
        if (m.a.k === 'admin') { const P = room.game.players.get(me.id); if (P) { const was = P.own; P.own = true; room.game.action(me.id, m.a); P.own = was; } }
        else room.game.action(me.id, m.a);
      } break;
      case 'kick': {
        if (room.host !== me.id && !me.own) break;
        const v = room.players.get(m.id | 0);
        if (!v || v === me || v.own) break;
        room.kicked.add(whoKey(v));
        send(v.ws, { t: 'err', msg: 'You were removed from the room.' });
        leave(room, v);
        try { v.ws.close(); } catch { /* closed */ }
        break;
      }
      case 'leave': leave(room, me); room = null; me = null; try { ws.close(); } catch { /* closed */ } break;
    }
  });
  ws.on('close', () => { if (room && me && !me.pending) leave(room, me); });
});

server.listen(PORT, () => console.log('Gavin EATS server on', PORT));
