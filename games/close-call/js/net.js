// Multiplayer client: joins a room, keeps a shared clock, sends our car 10x a second and
// smooths the other drivers between the server's snapshots.
// The server passes on one number for "how far along": we pack the road into it, ROAD metres apart.
export const ROAD = 1e5;
const near = {};
export class Net {
  constructor(url) {
    this.url = url;
    this.ws = null;
    this.offset = 0; // serverTime = performance.now() + offset
    this.bestRtt = Infinity;
    this.city = null; // the map, set once the room is known
    this.players = new Map(); // id -> { id, name, car, color, snaps: [], sc, pd, m }
    this.on = {}; // join, leave, ev, close
    this.sentAt = 0;
    this.rtt = 0;
  }

  serverNow() { return performance.now() + this.offset; }

  /** Opens the socket and resolves with the welcome message. hello: { name, car, color, mode, code } */
  connect(hello, timeoutMs = 75000) {
    return new Promise((resolve, reject) => {
      let done = false;
      const fail = (msg) => { if (!done) { done = true; reject(new Error(msg)); } try { this.ws && this.ws.close(); } catch {} };
      const timer = setTimeout(() => fail('The multiplayer server did not answer. Try again in a minute.'), timeoutMs);
      let ws;
      try { ws = this.ws = new WebSocket(this.url); } catch { clearTimeout(timer); return fail('Could not reach the multiplayer server.'); }
      ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', ...hello }));
      ws.onerror = () => {};
      ws.onclose = () => {
        clearTimeout(timer);
        clearInterval(this.pinger);
        if (!done) fail('Could not reach the multiplayer server.');
        else this.on.close && this.on.close();
      };
      ws.onmessage = (e) => {
        let m; try { m = JSON.parse(e.data); } catch { return; }
        if (m.t === 'err') { clearTimeout(timer); return fail(m.msg); }
        if (m.t === 'welcome') {
          clearTimeout(timer);
          done = true;
          this.id = m.id; this.room = m;
          this.offset = m.now - performance.now();
          for (const p of m.players) this.addPlayer(p);
          this.ping();
          this.pinger = setInterval(() => this.ping(), 2000);
          resolve(m);
          return;
        }
        this.handle(m);
      };
    });
  }

  ping() { this.send({ t: 'ping', c: performance.now() }); }

  handle(m) {
    switch (m.t) {
      case 'pong': {
        const now = performance.now(), rtt = now - m.c;
        this.rtt = rtt;
        // trust the quickest round trips most; drift slowly toward newer ones
        if (rtt < this.bestRtt * 1.3) {
          const est = m.now + rtt / 2 - now;
          this.offset = this.bestRtt === Infinity ? est : this.offset * 0.7 + est * 0.3;
          this.bestRtt = Math.min(this.bestRtt * 1.05, rtt);
        } else this.bestRtt *= 1.05;
        break;
      }
      case 'join': {
        const known = this.players.get(m.p.id);
        if (known) { Object.assign(known, m.p); this.on.changed && this.on.changed(known); }
        else { this.addPlayer(m.p); this.on.join && this.on.join(this.players.get(m.p.id)); }
        break;
      }
      case 'me': this.on.me && this.on.me(m); break; // the server checked our account: the name we drive under
      case 'leave': {
        const p = this.players.get(m.id);
        this.players.delete(m.id);
        if (p && this.on.leave) this.on.leave(p);
        break;
      }
      case 'snap':
        for (const [id, ts, s, d, y, v, b, sc, pd, mult, alt = 0] of m.p) { // alt: metres above the road (a flying car)
          if (id === this.id) continue;
          const p = this.players.get(id);
          if (!p) continue;
          const last = p.snaps[p.snaps.length - 1];
          if (last && last.ts === ts) continue;
          const at = this.place(s, d, y);
          if (!at) continue;
          if (last && Math.hypot(at.x - last.x, at.z - last.z) > 400) p.snaps.length = 0; // they started again somewhere else
          p.snaps.push({ ts, v, b, alt, ...at });
          if (p.snaps.length > 30) p.snaps.shift();
          p.sc = sc; p.pd = pd; p.m = mult;
        }
        break;
      case 'ev': {
        const p = this.players.get(m.id);
        if (p && this.on.ev) this.on.ev(p, m.k, m.p);
        break;
      }
    }
  }

  addPlayer(p) { this.players.set(p.id, { ...p, snaps: [], sc: 0, pd: 0, m: 1 }); }

  send(m) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }

  /** Called every frame; actually sends 10 times a second. */
  sendState(car, scorer) {
    const now = performance.now();
    if (now - this.sentAt < 100) return;
    this.sentAt = now;
    this.send({ t: 'st', s: +(car.road.index * ROAD + car.road.station(car.s)).toFixed(2), d: +car.d.toFixed(3), y: +car.yaw.toFixed(4), v: +car.v.toFixed(2), b: car.boosting ? 1 : 0, sc: scorer.run, pd: Math.round(scorer.pending), m: scorer.mult, ...(car.alt > 0 && { a: +car.alt.toFixed(2) }) });
  }

  /** A packed position as a place in the city: { road, s, d, y, x, up, z, h }, or null if it makes no sense here. */
  place(packed, d, y) {
    const road = this.city?.roads[Math.floor(packed / ROAD)], s = packed % ROAD;
    if (!road || s > road.len + 1) return null;
    const p = road.toWorld(s, d, {});
    return { road, s, d, y, x: p.x, up: p.y, z: p.z, h: p.h + y };
  }

  /** Metres from us to them: + ahead, - behind. Along the road when we share one, straight across the map otherwise. */
  gap(them, car) {
    if (them.road === car.road) return car.road.near(them.s - car.road.station(car.s));
    const dx = them.x - car.x, dz = them.z - car.z, p = car.road.center(car.s, near);
    return Math.hypot(dx, dz) * (dx * Math.sin(p.h) + dz * Math.cos(p.h) < 0 ? -1 : 1);
  }

  /** Other drivers within 250 m, for the traffic to react to. */
  nearby(car) {
    const out = [], ts = this.serverNow() - 180;
    for (const p of this.players.values()) {
      const q = this.sample(p, ts, {});
      if (q && Math.hypot(q.x - car.x, q.z - car.z) < 250) out.push({ road: q.road, s: q.s, d: q.d, v: q.v, yaw: q.y, hl: 2.3, hw: 0.97, alt: q.alt, braking: false });
    }
    return out;
  }

  // Only an active, nearby driver with a fresh scoring combo can give a bonus.
  // Use the same interpolated position as their car on screen. Never stack peers.
  inTandem(car) {
    if (!this.players.size || car.v < 100 / 3.6) return false;
    const ts = this.serverNow(), out = {}, me = car.road.toWorld(car.s, car.d, {});
    for (const p of this.players.values()) {
      const last = p.snaps.at(-1);
      if (!last || ts - last.ts > 600 || p.pd <= 0 || p.m <= 1) continue;
      this.sample(p, ts - 180, out);
      if (out.v < 100 / 3.6) continue;
      car.road.project(out.x, out.z, car.s, near); // where they are as seen from our road
      if (Math.abs(near.s - car.s) <= 25 && Math.abs(near.d - car.d) <= 8 && Math.abs(out.up - me.y) < 3 &&
          out.d >= -out.road.edgeAt(out.s, -1) && out.d <= out.road.edgeAt(out.s, 1)) return true;
    }
    return false;
  }

  /** Where player p was at server time ts (interpolated, or extrapolated a little past the last snapshot). */
  sample(p, ts, out) {
    const sn = p.snaps;
    if (!sn.length) return null;
    let i = sn.length - 1;
    while (i > 0 && sn[i - 1].ts > ts) i--;
    const b = sn[i], a = sn[i - 1];
    out.road = b.road; out.b = b.b;
    if (a && ts >= a.ts && ts <= b.ts) {
      // in world space, so taking an exit between two snapshots is just another step
      const f = (ts - a.ts) / Math.max(1, b.ts - a.ts), mix = (k) => a[k] + (b[k] - a[k]) * f;
      out.x = mix('x'); out.up = mix('up'); out.z = mix('z'); out.v = mix('v'); out.alt = mix('alt');
      out.h = a.h + (b.h - a.h - 2 * Math.PI * Math.round((b.h - a.h) / (2 * Math.PI))) * f;
      if (a.road === b.road) { out.s = b.s - b.road.near(b.s - a.s) * (1 - f); out.d = mix('d'); out.y = mix('y'); } else { out.s = b.s; out.d = b.d; out.y = b.y; }
    } else {
      const late = Math.min(0.5, Math.max(0, (ts - b.ts) / 1000));
      out.s = b.s + b.v * late; out.d = b.d; out.y = b.y; out.v = b.v; out.alt = b.alt;
      const q = b.road.toWorld(out.s, b.d, near);
      out.x = q.x; out.up = q.y; out.z = q.z; out.h = q.h + b.y;
    }
    return out;
  }

  close() { clearInterval(this.pinger); this.on = {}; try { this.ws && this.ws.close(); } catch {} this.ws = null; }
}
