// Two ways to play with the same interface:
//   LocalSession runs the shared Game right here (solo with bots, no server needed);
//   NetSession talks to the online server.
// Both call on.start / on.ev / on.close and keep `latest` (the newest snapshot, players indexed by id) and a roster.
// sample(id, out) gives where someone is, smoothed between snapshots.
import { Game } from '../shared/game.js';

const index = (s) => { s.pm = new Map(); for (const e of s.p) s.pm.set(e[0], e); return s; };
const rosterMap = (ro) => new Map(ro.map((r) => [r[0], { id: r[0], name: r[1], score: r[2], bot: !!r[3], own: !!r[4], gavinN: r[5] }]));

function lerpEntry(a, b, f, out) {
  out.x = a[1] + (b[1] - a[1]) * f; out.y = a[2] + (b[2] - a[2]) * f; out.z = a[3] + (b[3] - a[3]) * f;
  let d = b[4] - a[4]; d = Math.atan2(Math.sin(d), Math.cos(d)); out.ry = a[4] + d * f;
  out.pitch = a[5] + (b[5] - a[5]) * f;
  out.e = b;
  return out;
}

export class LocalSession {
  constructor(hello) { this.online = false; this.on = {}; this.hello = hello; this.meId = 1; this.acc = 0; this.snaps = []; this.latest = null; this.roster = new Map(); this.rv = -1; this.host = 1; }
  begin() {
    const h = this.hello;
    this.game = new Game({ seed: (Math.random() * 2 ** 31) >>> 0, bots: h.bots, solo: true, pref: h.pref });
    this.game.addPlayer({ id: 1, name: h.name, own: h.own, acct: h.acct });
    this.game.fillBots(true);
    this.snap();
    this.on.start && this.on.start({ id: 1, code: '', online: false, own: !!h.own, host: 1 });
  }
  serverNow() { return performance.now(); }
  snap() {
    const s = this.game.snapshot(); s.ts = performance.now(); index(s);
    if (s.rv !== this.rv) { this.rv = s.rv; this.roster = rosterMap(this.game.roster()); }
    this.snaps.push(s); if (this.snaps.length > 6) this.snaps.shift();
    this.latest = s;
  }
  update(dt) {
    if (!this.game) return;
    this.acc = Math.min(0.25, this.acc + dt);
    while (this.acc >= 1 / 30) {
      this.acc -= 1 / 30;
      this.game.update(1 / 30);
      for (const e of this.game.drain()) this.on.ev && this.on.ev(e);
      this.snap();
    }
  }
  sendState(s) { this.game && this.game.state(1, s); }
  action(a) {
    if (!this.game) return false;
    if (a && a.k === 'admin') { const P = this.game.players.get(1); if (!P) return false; const was = P.own; P.own = true; const r = this.game.action(1, a); P.own = was; return r; }
    return this.game.action(1, a);
  }
  sample(id, out) {
    // solo runs at 30 Hz right here: blend the last two steps
    const sn = this.snaps; if (!sn.length) return null;
    const b = sn[sn.length - 1].pm.get(id); if (!b) return null;
    const a = sn.length > 1 ? sn[sn.length - 2].pm.get(id) || b : b;
    return lerpEntry(a, b, Math.min(1, this.acc * 30), out);
  }
  close() { this.game = null; this.on = {}; }
}

export class NetSession {
  constructor(url) { this.online = true; this.url = url; this.ws = null; this.offset = 0; this.bestRtt = Infinity; this.rtt = 0; this.snaps = []; this.latest = null; this.roster = new Map(); this.on = {}; this.sentAt = 0; this.host = 0; }
  serverNow() { return performance.now() + this.offset; }
  /** Opens the socket and resolves with the welcome. hello: { name, token, mode: 'quick'|'create'|'join', code } */
  connect(hello, timeoutMs = 75000) {
    return new Promise((resolve, reject) => {
      let done = false;
      const fail = (msg) => { if (!done) { done = true; reject(new Error(msg)); } try { this.ws && this.ws.close(); } catch { /* closed */ } };
      const timer = setTimeout(() => fail('The online server did not answer. Try again in a minute, or play solo.'), timeoutMs);
      let ws;
      try { ws = this.ws = new WebSocket(this.url); } catch { clearTimeout(timer); return fail('Could not reach the online server.'); }
      ws.onopen = () => ws.send(JSON.stringify({ ...hello, t: 'hello' }));
      ws.onerror = () => {};
      ws.onclose = () => { clearTimeout(timer); clearInterval(this.pinger); if (!done) fail('Could not reach the online server.'); else this.on.close && this.on.close(); };
      ws.onmessage = (e) => {
        let m; try { m = JSON.parse(e.data); } catch { return; }
        if (m.t === 'err') { clearTimeout(timer); if (!done) return fail(m.msg); this.on.err && this.on.err(m.msg); return; }
        if (m.t === 'welcome') {
          clearTimeout(timer); done = true;
          this.meId = m.id; this.code = m.code; this.public = m.public; this.name = m.name; this.own = !!m.own; this.host = m.host;
          this.offset = m.now - performance.now();
          this.roster = rosterMap(m.roster);
          if (m.snap) { m.snap.ts = m.now; this.latest = index(m.snap); this.snaps = [this.latest]; }
          this.ping(); this.pinger = setInterval(() => this.ping(), 2000);
          resolve(m);
          return;
        }
        this.handle(m);
      };
    });
  }
  begin(w) { this.on.start && this.on.start({ id: w.id, code: w.code, online: true, own: !!w.own, host: w.host, public: w.public }); }
  ping() { this.send({ t: 'ping', c: performance.now() }); }
  handle(m) {
    switch (m.t) {
      case 'pong': {
        const now = performance.now(), rtt = now - m.c; this.rtt = rtt;
        if (rtt < this.bestRtt * 1.3) { const est = m.now + rtt / 2 - now; this.offset = this.bestRtt === Infinity ? est : this.offset * 0.7 + est * 0.3; this.bestRtt = Math.min(this.bestRtt * 1.05, rtt); } else this.bestRtt *= 1.05;
        break;
      }
      case 'snap':
        index(m);
        if (m.ro) this.roster = rosterMap(m.ro);
        if (m.host) this.host = m.host;
        this.snaps.push(m); if (this.snaps.length > 30) this.snaps.shift();
        this.latest = m;
        break;
      case 'ev': for (const e of m.ev) this.on.ev && this.on.ev(e); break;
    }
  }
  send(m) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
  sendState(s) {
    const now = performance.now(); if (now - this.sentAt < 45) return; this.sentAt = now;
    this.send({ t: 'st', x: +s.x.toFixed(2), y: +s.y.toFixed(2), z: +s.z.toFixed(2), ry: +s.ry.toFixed(3), p: +s.p.toFixed(3) });
  }
  action(a) { this.send({ t: 'a', a }); return true; }
  kick(id) { this.send({ t: 'kick', id }); }
  update() {}
  /** Where player id was ~110 ms ago (between two snapshots), so motion looks smooth. */
  sample(id, out) {
    const ts = this.serverNow() - 110, sn = this.snaps;
    if (!sn.length) return null;
    let a = null, b = null;
    for (let i = sn.length - 1; i >= 0; i--) {
      const e = sn[i].pm.get(id); if (!e) continue;
      if (sn[i].ts <= ts) { a = { ts: sn[i].ts, e }; break; }
      b = { ts: sn[i].ts, e };
    }
    if (a && b) return lerpEntry(a.e, b.e, Math.min(1, (ts - a.ts) / Math.max(1, b.ts - a.ts)), out);
    const s = a || b; if (!s) return null;
    return lerpEntry(s.e, s.e, 0, out);
  }
  close() { clearInterval(this.pinger); this.on = {}; try { this.send({ t: 'leave' }); this.ws && this.ws.close(); } catch { /* closed */ } this.ws = null; }
}
