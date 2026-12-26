import { DurableObject } from 'cloudflare:workers';
import { replayDistance } from '../../fp/flight/replay.js';

const origin = 'https://freeperiod.seansaj.net';
const headers = {
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Cache-Control': 'no-store',
};
const reply = (body, status = 200) => Response.json(body, { status, headers });
const namePattern = /^[A-Za-z0-9_]{3,16}$/;

export class FlightBoard extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS scores (name TEXT PRIMARY KEY COLLATE NOCASE, role TEXT, v INTEGER, hidden INTEGER DEFAULT 0)');
  }
  record(name, role, v) {
    this.sql.exec(`INSERT INTO scores(name, role, v) VALUES(?,?,?)
      ON CONFLICT(name) DO UPDATE SET v=max(v, excluded.v), role=excluded.role`, name, role, v);
  }
  hide(name, hidden) {
    this.sql.exec('UPDATE scores SET hidden=? WHERE name=?', Number(hidden), name);
    return this.hiddenList();
  }
  hiddenList() {
    return this.sql.exec('SELECT name FROM scores WHERE hidden=1').toArray().map(r => r.name);
  }
  standings(me, names, owner) {
    const top = [], named = [], wanted = new Set(names);
    let mine = null, total = 0;
    for (const row of this.sql.exec('SELECT name,role,v FROM scores WHERE hidden=0 ORDER BY v DESC,name')) {
      const entry = { ...row, pos: ++total };
      const key = row.name.toLowerCase();
      if (total <= 50) top.push(entry);
      if (key === me) mine = entry;
      if (wanted.has(key)) named.push(entry);
    }
    return { board: 'pf-distance', total, top, me: mine, named, at: Date.now(), hidden: owner ? this.hiddenList() : null };
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.headers.get('Origin') && req.headers.get('Origin') !== origin) return reply({}, 403);
    if (req.method === 'OPTIONS') return new Response(null, { headers });
    const board = env.BOARD.getByName('endless');
    const auth = req.headers.get('Authorization');
    let user;
    if (auth) {
      const res = await fetch('https://bing-ball.onrender.com/api/me', {
        headers: { Authorization: auth }, redirect: 'error', signal: AbortSignal.timeout(65000),
      });
      if (!res.ok) return reply({}, res.status === 401 ? 401 : 503);
      user = (await res.json()).user;
      if (!user || !namePattern.test(user.username)) return reply({}, 401);
    }
    if (req.method === 'GET' && url.pathname === '/board') {
      const q = url.searchParams;
      return reply(await board.standings((q.get('me') || '').toLowerCase(),
        (q.get('names') || '').toLowerCase().split(',').slice(0,100), user?.role === 'owner'));
    }
    if (req.method !== 'POST') return reply({}, 404);
    if (!user) return reply({}, 401);
    if (!(Number(req.headers.get('Content-Length')) <= 220000)) return reply({}, 413);
    const body = await req.json().catch(() => null);
    if (!body) return reply({}, 400);
    if (url.pathname === '/hide' && user.role === 'owner' && namePattern.test(body.username) && typeof body.hidden === 'boolean')
      return reply({ hidden: await board.hide(body.username, body.hidden) });
    if (url.pathname !== '/score') return reply({}, 403);
    const v = replayDistance(body);
    if (!v) return reply({}, 400);
    await board.record(user.username, user.role || 'player', v);
    return reply({ v });
  },
};
