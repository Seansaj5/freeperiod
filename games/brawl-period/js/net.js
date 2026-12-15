// Online play. A small Cloudflare Durable Object relays one room (server/worker.js). Seat 0 is the host: the host
// runs the real match and sends each frame's changes; guests send their controller state and draw what the host sends.
import { Match } from './game.js';
import { Controller, packInput, unpackInput } from './input.js';
import { CHARS } from './chars/index.js';

export const SERVER = (new URLSearchParams(location.search).get('server')) || 'https://brawl-period.seansaj.workers.dev';
const WS = SERVER.replace(/^http/, 'ws');
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');

const SKIP = new Set(['char', 'S', 'move', 'in', 'pin', 'buf', 'stale', 'hitSet', 'hitTimers', 'prevHit', 'chain', 'spawnX', 'bufDir']);
const REF = new Set(['grabbing', 'grabbedBy', 'lastHitBy', 'lastTarget']);
const r2 = (v) => Math.round(v * 100) / 100;

function plain(v, depth = 0) {
  if (v === null || v === undefined) return null;
  const t = typeof v;
  if (t === 'number') return Number.isFinite(v) ? r2(v) : 0;
  if (t === 'boolean' || t === 'string') return v;
  if (t !== 'object' || depth > 3) return null;
  if (v.char && typeof v.slot === 'number') return { $f: v.slot };
  if (v instanceof Set || v instanceof Map) return null;
  if (Array.isArray(v)) return v.map((x) => plain(x, depth + 1));
  const o = {};
  for (const k in v) { const x = v[k]; if (typeof x !== 'function') o[k] = plain(x, depth + 1); }
  return o;
}
function revive(v, M) {
  if (v === null || typeof v !== 'object') return v;
  if (v.$f !== undefined) return M.fighter(v.$f) || null;
  if (Array.isArray(v)) return v.map((x) => revive(x, M));
  const o = {};
  for (const k in v) o[k] = revive(v[k], M);
  return o;
}

function packFighter(F, M) {
  const o = {};
  for (const k in F) {
    if (SKIP.has(k)) continue;
    const v = F[k];
    if (typeof v === 'function') continue;
    if (REF.has(k)) { o['@' + k] = v && typeof v === 'object' ? v.slot : typeof v === 'number' ? v : -1; continue; }
    if (k === 'plat') { o.plat = v === M.stage.main ? -1 : v ? M.stage.plats.indexOf(v) : -2; continue; }
    if (k === 'ledge') { o.ledge = v ? M.stage.ledges.indexOf(v) : -1; continue; }
    if (k === 'dropPlat') { o.dropPlat = v ? M.stage.plats.indexOf(v) : -1; continue; }
    const p = plain(v);
    o[k] = typeof p === 'object' && p !== null ? JSON.stringify(p) : p;
  }
  return o;
}
function applyFighter(F, d, M) {
  for (const k in d) {
    const v = d[k];
    if (k[0] === '@') { const key = k.slice(1); F[key] = v >= 0 ? M.fighter(v) || null : null; continue; }
    if (k === 'plat') { F.plat = v === -1 ? M.stage.main : v >= 0 ? M.stage.plats[v] : null; continue; }
    if (k === 'ledge') { F.ledge = v >= 0 ? M.stage.ledges[v] : null; continue; }
    if (k === 'dropPlat') { F.dropPlat = v >= 0 ? M.stage.plats[v] : null; continue; }
    if (typeof v === 'string' && (v[0] === '{' || v[0] === '[')) { try { F[k] = revive(JSON.parse(v), M); } catch { F[k] = v; } continue; }
    try { F[k] = v; } catch { /* getter */ }
  }
  F.move = F.moveId ? F.char.moves[F.moveId] || null : null;
}

export class Net {
  constructor(app) {
    this.app = app;
    this.ws = null; this.connected = false; this.host = false; this.seat = -1;
    this.lobby = null; this.status = '';
    this.inQ = new Map(); this.lastIn = new Map();
    this.sent = new Map(); this.sentFrame = 0;
    this.snaps = []; this.view = null;
    this.ctrl = null; this.lastPack = ''; this.packAge = 0;
    this.pingMs = null;
  }

  setStatus(s) { this.status = s; this.app.ui.setStatus(s); }

  connect(code, name, create) {
    this.leave(true);
    const url = `${WS}/room/${encodeURIComponent(code)}?name=${encodeURIComponent(name)}${create ? '&create=1' : ''}`;
    this.setStatus(create ? 'Making a room...' : 'Joining ' + code + '...');
    let ws;
    try { ws = new WebSocket(url); } catch { this.setStatus('Could not reach the game server.'); return; }
    this.ws = ws;
    const timer = setTimeout(() => { if (!this.connected) { this.setStatus('The game server did not answer. Try again in a moment.'); try { ws.close(); } catch { /* */ } } }, 9000);
    ws.onopen = () => { clearTimeout(timer); };
    ws.onmessage = (e) => this.onMessage(e.data, create, name);
    ws.onclose = (e) => {
      clearTimeout(timer);
      if (this.ws !== ws) return;
      const was = this.connected;
      this.connected = false; this.ws = null;
      if (e.code === 4001 && create) { this.connect(newCode(), name, true); return; }
      const why = e.code === 4004 ? 'No room with that code.' : e.code === 4003 ? 'That room is full.' : e.code === 4005 ? 'That match already started.' : e.code === 4006 ? 'The host left the room.' : was ? 'Disconnected.' : 'Could not reach the game server.';
      this.onDrop(why);
    };
    clearInterval(this.pingT);
    this.pingT = setInterval(() => { if (this.connected) this.send({ t: 'ping', c: performance.now() }); }, 2000);
  }
  create(name) { this.connect(newCode(), name, true); }
  join(code, name) { this.connect(code.toUpperCase(), name, false); }

  onDrop(why) {
    const app = this.app;
    this.lobby = null; this.host = false;
    if (app.guest || (app.scene === 'match' && this.wasOnline)) {
      app.guest = false; this.wasOnline = false; this.view = null;
      app.quitToMenu();
      app.ui.online();
    } else if (app.scene === 'online') app.ui.online();
    this.setStatus(why);
    this.roomMsg(null);
  }

  leave(silent) {
    clearInterval(this.pingT);
    const ws = this.ws;
    this.ws = null; this.connected = false; this.lobby = null; this.host = false; this.seat = -1;
    this.wasOnline = false; this.app.guest = false; this.view = null;
    if (ws) { try { ws.close(1000); } catch { /* */ } }
    if (!silent) this.roomMsg(null);
  }

  send(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(typeof o === 'string' ? o : JSON.stringify(o)); }

  roomMsg(code) { try { if (window.parent !== window) window.parent.postMessage({ type: 'fp:room', room: code }, '*'); } catch { /* */ } }

  onMessage(raw, create, name) {
    const app = this.app;
    if (typeof raw !== 'string') return;
    const c0 = raw[0];
    if (c0 === 'S') { if (app.guest) this.snaps.push(raw.slice(1)); return; }
    if (c0 === 'I') {
      if (!this.host) return;
      const bar = raw.indexOf('|');
      const seat = +raw.slice(1, bar);
      const inp = unpackInput(JSON.parse(raw.slice(bar + 1)));
      if (!inp) return;
      let q = this.inQ.get(seat); if (!q) this.inQ.set(seat, q = []);
      q.push(inp); if (q.length > 8) q.splice(0, q.length - 3);
      return;
    }
    let m; try { m = JSON.parse(raw); } catch { return; }
    switch (m.t) {
      case 'welcome':
        this.connected = true; this.seat = m.seat; this.host = m.seat === 0; this.lobby = m.lobby;
        this.setStatus(this.host ? 'Room ready. Send your friend the code!' : 'Joined! Waiting for the host to start.');
        this.roomMsg(m.lobby.code);
        if (this.host && !m.lobby.rules) this.setRoom({ stage: app.setup?.stage || 'rooftop', rules: { stocks: 3, time: 0, supers: true, ratio: 1 } });
        if (app.scene !== 'match') app.ui.online();
        break;
      case 'lobby':
        this.lobby = m.lobby;
        if (!this.lobby.players.some((p) => p.seat === 0) && !this.host) { this.onDrop('The host left the room.'); return; }
        if (app.scene === 'online') app.ui.online();
        else if (this.host && app.scene === 'match') {
          // someone left mid-match: their fighter stops moving
          for (const F of app.match?.fighters || []) if (!this.lobby.players.some((p) => p.seat === F.slot) && app.ctrls[F.slot]?.type === 'net') this.inQ.set(F.slot, []);
        }
        break;
      case 'pong': this.pingMs = Math.round(performance.now() - m.c); this.send({ t: 'meta', ping: this.pingMs }); break;
      case 'start': this.beginMatch(m.setup); break;
      case 'lobbyReturn': if (!this.host) { app.guest = false; this.view = null; this.wasOnline = false; app.touch.show(false); app.startDemo(); app.ui.online(); } break;
      default: break;
    }
    void create; void name;
  }

  pick(char, pal) { this.send({ t: 'pick', char, pal }); }
  setRoom(o) { this.send({ t: 'room', ...o }); }

  setupFromLobby() {
    const L = this.lobby;
    return {
      mode: 'online', stage: L.stage || 'rooftop', rules: { stocks: 3, time: 0, supers: true, ratio: 1, ...(L.rules || {}) },
      players: L.players.sort((a, b) => a.seat - b.seat).map((p) => ({ slot: p.seat, char: CHARS[p.char] ? p.char : 'webdude', pal: p.pal || 0, name: p.name, type: p.seat === this.seat ? 'human' : 'net', control: 'solo', level: 0 })),
    };
  }
  start() {
    if (!this.host || !this.lobby || this.lobby.players.length < 2) return;
    this.send({ t: 'start', setup: this.setupFromLobby() });
  }
  rematch() { if (this.host) this.start(); }
  toLobby() {
    if (!this.host) return;
    this.send({ t: 'lobbyReturn' });
    this.wasOnline = false;
    this.app.touch.show(false);
    this.app.startDemo();
    this.app.ui.online();
  }

  localControl() {
    const coarse = matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches;
    const pads = this.app.input.pads();
    return coarse ? 'touch' : pads.length ? 'pad0' : 'solo';
  }

  beginMatch(setup) {
    const app = this.app;
    const ctl = this.localControl();
    for (const p of setup.players) {
      if (p.slot === this.seat) { p.type = 'human'; p.control = ctl; } else p.type = 'net';
    }
    this.wasOnline = true;
    this.inQ.clear(); this.lastIn.clear(); this.sent.clear(); this.snaps = [];
    if (this.host) {
      app.guest = false;
      app.startMatch(setup);
      this.sentFrame = 0;
    } else {
      app.startMatch(setup); // builds a local copy for drawing; the host's frames overwrite it
      app.guest = true;
      this.view = app.match;
      this.ctrl = new Controller(ctl, app.input);
      this.lastPack = ''; this.packAge = 0;
    }
    app.touch.show(ctl === 'touch');
  }

  // host: next input from a guest's queue
  inputFor(slot) {
    const q = this.inQ.get(slot);
    if (q && q.length) { const v = q.shift(); this.lastIn.set(slot, v); return v; }
    return this.lastIn.get(slot) || null;
  }

  hostAfterStep(M) {
    if (!this.connected) return;
    this.sentFrame++;
    const key = this.sentFrame % 120 === 1;
    const fs = [];
    for (const F of M.fighters) {
      const cur = packFighter(F, M);
      const prev = key ? null : this.sent.get(F.slot);
      const d = {};
      let n = 0;
      for (const k in cur) if (!prev || prev[k] !== cur[k]) { d[k] = cur[k]; n++; }
      this.sent.set(F.slot, cur);
      fs.push(n ? [F.slot, d] : [F.slot]);
    }
    const projs = M.projs.map((p) => { const o = {}; for (const k in p) { if (k === 'hitSet') continue; const v = plain(p[k]); if (v !== null || p[k] === null) o[k] = v; } return o; });
    const snap = {
      f: M.frame, ph: M.phase, it: M.introT, tl: M.timeLeft, sl: M.slow, et: M.endT,
      c: M.cine ? [M.cine.s, M.cine.t, M.cine.total] : 0,
      w: M.winner ? M.winner.slot : -1, rk: M.ranked ? M.ranked.map((f) => f.slot) : 0,
      F: fs, P: projs, E: M.ev.length ? safeEvents(M.ev) : 0, k: key ? 1 : 0,
    };
    this.send('S' + JSON.stringify(snap));
  }

  // guest: send my controller, apply what the host sent
  guestTick() {
    const app = this.app, V = this.view;
    if (!V) return;
    const me = V.fighter(this.seat);
    if (this.ctrl && me) {
      const inp = app.menuOpen ? { x: 0, y: 0, cx: 0, cy: 0, ax: 0, ay: 0 } : this.ctrl.read(me, app.view);
      const p = JSON.stringify(packInput(inp));
      this.packAge++;
      if (p !== this.lastPack || this.packAge >= 6) { this.send('I' + p); this.lastPack = p; this.packAge = 0; }
    }
    let n = this.snaps.length > 4 ? this.snaps.length - 2 : Math.min(this.snaps.length, 2);
    if (this.snaps.length === 1) n = 1;
    while (n-- > 0 && this.snaps.length) this.applySnap(JSON.parse(this.snaps.shift()));
    app.renderer.updateCamera(V);
    if (V.phase === 'end' && V.endT > 150 && !app.resultsShown) { app.resultsShown = true; app.ui.results(V); }
  }

  applySnap(s) {
    const V = this.view, app = this.app;
    V.frame = s.f; V.phase = s.ph; V.introT = s.it; V.timeLeft = s.tl; V.slow = s.sl; V.endT = s.et;
    V.cine = s.c ? { s: s.c[0], t: s.c[1], total: s.c[2] } : null;
    V.winner = s.w >= 0 ? V.fighter(s.w) : null;
    V.ranked = s.rk ? s.rk.map((i) => V.fighter(i)) : null;
    for (const [slot, d] of s.F) { const F = V.fighter(slot); if (F && d) applyFighter(F, d, V); }
    V.projs = s.P.map((p) => ({ ...p, hitSet: new Set() }));
    if (s.E) { app.handleEvents(s.E, V); }
  }
}

function safeEvents(evs) {
  const out = [];
  for (const e of evs) { const o = {}; for (const k in e) o[k] = plain(e[k]); out.push(o); }
  return out;
}
