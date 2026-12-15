// Brawl Period room relay: one Durable Object per 4-letter room code, up to 4 seats. Seat 0 (the host) runs the match.
// Host frames ("S...") go to every guest as they are; guest controllers ("I...") go to the host tagged with the seat.
// Everything else is small JSON for the lobby.
import { DurableObject } from 'cloudflare:workers';

const VERSION = '1.0.0';
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, OPTIONS', 'cache-control': 'no-store' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', ...CORS } });
const CHARS = new Set(['webdude', 'drevil', 'mantis']);
const STAGES = new Set(['rooftop', 'citadel', 'lab']);

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (url.pathname === '/' || url.pathname === '/health') return json({ ok: true, game: 'brawl-period' });
    if (url.pathname === '/version') return json({ version: VERSION, build: VERSION });
    const m = url.pathname.match(/^\/room\/([A-Z0-9]{4,6})$/);
    if (m) {
      if (req.headers.get('Upgrade') !== 'websocket') return json({ error: 'websocket only' }, 426);
      const stub = env.ROOMS.get(env.ROOMS.idFromName(m[1]));
      return stub.fetch(req);
    }
    return json({ error: 'not found' }, 404);
  },
};

const clean = (s, n) => {
  let out = '';
  for (const ch of String(s || '')) { const c = ch.codePointAt(0); if (c >= 32 && c !== 127 && !'<>"&`'.includes(ch)) out += ch; }
  return out.replace(/ +/g, ' ').trim().slice(0, n);
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.state = null;
  }
  async load() {
    if (!this.state) this.state = (await this.ctx.storage.get('room')) || { code: '', stage: 'rooftop', rules: null, playing: false };
    return this.state;
  }
  save() { return this.ctx.storage.put('room', this.state); }
  sockets() { return this.ctx.getWebSockets().filter((ws) => ws.readyState === 1 || ws.readyState === 0); }
  info(ws) { try { return ws.deserializeAttachment() || null; } catch { return null; } }
  players() {
    return this.sockets().map((ws) => this.info(ws)).filter(Boolean).sort((a, b) => a.seat - b.seat)
      .map((p) => ({ seat: p.seat, name: p.name, char: p.char, pal: p.pal, ping: p.ping ?? null }));
  }
  lobby() { const s = this.state; return { code: s.code, stage: s.stage, rules: s.rules, playing: s.playing, players: this.players() }; }
  broadcast(o, except) { const msg = typeof o === 'string' ? o : JSON.stringify(o); for (const ws of this.sockets()) if (ws !== except) { try { ws.send(msg); } catch { /* gone */ } } }
  host() { return this.sockets().find((ws) => this.info(ws)?.seat === 0) || null; }

  async fetch(req) {
    const url = new URL(req.url);
    const code = url.pathname.split('/').pop();
    const create = url.searchParams.get('create') === '1';
    const name = clean(url.searchParams.get('name'), 14) || 'Player';
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    const st = await this.load();
    const live = this.sockets().filter((ws) => ws !== server);
    const reject = (codeN, why) => { server.close(codeN, why); return new Response(null, { status: 101, webSocket: client }); };
    if (create) {
      if (live.length) return reject(4001, 'taken');
      this.state = { code, stage: 'rooftop', rules: null, playing: false };
      await this.save();
    } else {
      if (!live.length || !live.some((ws) => this.info(ws)?.seat === 0)) return reject(4004, 'no room');
      if (live.length >= 4) return reject(4003, 'full');
      if (st.playing) return reject(4005, 'playing');
    }
    const used = new Set(live.map((ws) => this.info(ws)?.seat));
    let seat = 0; while (used.has(seat)) seat++;
    const chars = ['webdude', 'drevil', 'mantis'];
    const taken = live.map((ws) => this.info(ws)).filter(Boolean);
    const char = chars[seat % chars.length];
    const pal = taken.filter((p) => p.char === char).length % 4;
    server.serializeAttachment({ seat, name, char, pal, ping: null });
    server.send(JSON.stringify({ t: 'welcome', seat, lobby: this.lobby() }));
    this.broadcast({ t: 'lobby', lobby: this.lobby() }, server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > 60000) return;
    const me = this.info(ws);
    if (!me) return;
    const c0 = msg[0];
    if (c0 === 'S') { if (me.seat === 0) this.broadcast(msg, ws); return; }
    if (c0 === 'I') { if (me.seat !== 0) { const h = this.host(); if (h) { try { h.send('I' + me.seat + '|' + msg.slice(1)); } catch { /* */ } } } return; }
    let m; try { m = JSON.parse(msg); } catch { return; }
    const st = await this.load();
    switch (m.t) {
      case 'ping': ws.send(JSON.stringify({ t: 'pong', c: m.c })); break;
      case 'meta': me.ping = Math.max(0, Math.min(9999, m.ping | 0)); ws.serializeAttachment(me); break;
      case 'pick':
        if (CHARS.has(m.char)) me.char = m.char;
        me.pal = Math.max(0, Math.min(3, m.pal | 0));
        ws.serializeAttachment(me);
        this.broadcast({ t: 'lobby', lobby: this.lobby() });
        break;
      case 'room':
        if (me.seat !== 0) return;
        if (STAGES.has(m.stage)) st.stage = m.stage;
        if (m.rules && typeof m.rules === 'object') st.rules = { stocks: Math.max(1, Math.min(5, m.rules.stocks | 0 || 3)), time: 0, supers: m.rules.supers !== false, ratio: [1, 1.5, 2].includes(+m.rules.ratio) ? +m.rules.ratio : 1 };
        await this.save();
        this.broadcast({ t: 'lobby', lobby: this.lobby() });
        break;
      case 'start':
        if (me.seat !== 0 || !m.setup) return;
        st.playing = true; await this.save();
        this.broadcast({ t: 'start', setup: m.setup });
        break;
      case 'lobbyReturn':
        if (me.seat !== 0) return;
        st.playing = false; await this.save();
        this.broadcast({ t: 'lobbyReturn' }, ws);
        this.broadcast({ t: 'lobby', lobby: this.lobby() });
        break;
      default: break;
    }
  }

  async webSocketClose(ws) { await this.gone(ws); }
  async webSocketError(ws) { await this.gone(ws); }
  async gone(ws) {
    const me = this.info(ws);
    try { ws.close(1000, 'bye'); } catch { /* already closed */ }
    await this.load();
    if (me && me.seat === 0) {
      for (const o of this.sockets()) if (o !== ws) { try { o.close(4006, 'host left'); } catch { /* */ } }
      await this.ctx.storage.deleteAll();
      this.state = null;
      return;
    }
    const left = this.sockets().filter((o) => o !== ws);
    if (!left.length) { await this.ctx.storage.deleteAll(); this.state = null; return; }
    if (this.state.playing && left.length < 2) { this.state.playing = false; await this.save(); }
    this.broadcast({ t: 'lobby', lobby: this.lobby() }, ws);
  }
}
