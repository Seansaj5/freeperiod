// Profile sheet and player lookup. Only active games are shown.
import * as store from './store.js';
import * as session from './session.js';
import { call } from './api.js';
import { getMeta } from './meta.js';
import { h, openSheet, fmtTime } from './ui.js';
import { getStreak, bestBadge } from './streak.js';

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : null);
const fmt = (v) => { const n = num(v); return n == null ? null : n.toLocaleString(); };

function stat(label, value) { return value == null || value === '' ? null : h('div', { class: 'fp-stat' }, h('dt', { text: label }), h('dd', { text: String(value) })); }

function saved(key) {
  let d = null;
  try { d = JSON.parse(store.get(key)); } catch { /* none */ }
  return d && typeof d === 'object' && !Array.isArray(d) ? d : null;
}
export function closeCall() {
  const d = saved('closecall.v1');
  if (!d) return null;
  return {
    cash: fmt(d.cash),
    cars: Array.isArray(d.owned) ? String(new Set(d.owned).size) : null, // owned so far (the garage keeps growing)
    best: fmt(d.best),
  };
}
const CARD_TTL = 5 * 60000;
const cards = new Map();      // lowercase name -> { at, p: Promise }
export const validName = (name) => typeof name === 'string' && /^[A-Za-z0-9_]{3,16}$/.test(name);
/**
 * The public profile for `name`, or null (no such account). Kept for 5 minutes per page; a failed look is not kept.
 * Throws like api.call (e.waking when the server is asleep).
 */
export function careerCard(name, { timeout = 20000 } = {}) {
  if (!validName(name)) return Promise.resolve(null);
  const key = name.toLowerCase(), hit = cards.get(key);
  if (hit && Date.now() - hit.at < CARD_TTL) return hit.p;
  const p = call('/api/player/' + encodeURIComponent(name), { timeout })
    .then((d) => (d && d.profile && typeof d.profile === 'object' ? d.profile : null))
    .catch((e) => { cards.delete(key); if (e && e.status === 404) return null; throw e; });
  cards.set(key, { at: Date.now(), p });
  return p;
}
/** Raw numbers from this device's saves (trophies and the profile page). */
export function saveFacts() {
  const cc = saved('closecall.v1');
  const n = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);
  return {
    cc: cc ? { best: n(cc.best), cars: Array.isArray(cc.owned) ? new Set(cc.owned).size : 0, cash: n(cc.cash) } : null,
  };
}

export async function openProfile() {
  const user = session.getUser();
  const sheet = openSheet({ title: user ? user.username : 'Profile' });
  const sv = session.getToken() ? getStreak() : null;
  if (sv) {
    const bb2 = bestBadge(sv.badges);
    sheet.body.append(h('section', { class: 'fp-sec' }, h('h3', { text: 'Daily streak' }),
      h('dl', { class: 'fp-stats' }, stat('Current', '\u{1F525} ' + sv.days + (sv.days === 1 ? ' day' : ' days')), stat('Best', sv.best + (sv.best === 1 ? ' day' : ' days')), stat('Badge', bb2 ? bb2.label : 'None yet'))));
  }

  const cc = closeCall();
  sheet.body.append(h('section', { class: 'fp-sec' }, h('h3', { text: 'Close Call' }),
    cc ? h('dl', { class: 'fp-stats' }, stat('Cash', cc.cash), stat('Cars owned', cc.cars), stat('Best', cc.best))
      : h('p', { class: 'fp-note', text: 'No Close Call save on this device yet.' })));

  const play = getMeta().play || {};
  const games = (window.GAMES || []).map(g => [g.title, play[g.id] || 0]);
  sheet.body.append(h('section', { class: 'fp-sec' }, h('h3', { text: 'Play time' }),
    games.length ? h('dl', { class: 'fp-stats' }, ...games.map(([t, s]) => stat(t, fmtTime(s)))) : h('p', { class: 'fp-note', text: 'No games listed.' })));
  sheet.focus();
}
