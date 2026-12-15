// Trophies on the page: gathers the facts (fp/trophies.js reads them), keeps each account's record on this device
// (fp.trophies: which trophies are won, so a toast plays only once per account), celebrates new ones, and draws the
// home teaser. Facts arrive in steps (this device at once, then the streak and chat), and
// each step re-evaluates.
import * as store from './store.js';
import * as session from './session.js';
import { flightProgress } from './flight/status.js';
import { getMeta, pullMerge } from './meta.js';
import { peekStreak, onStreak, checkin } from './streak.js';
import { saveFacts } from './profile.js';
import { CHAT } from './chat/config.js';
import { evaluate, mergeRecord, progressText, TROPHIES } from './trophies.js';
import { h } from './ui.js';
import { icon } from './icons.js';
import { setTrophyDot } from './shell.js';

const KEY = 'fp.trophies';
const games = () => (Array.isArray(window.GAMES) ? window.GAMES.map((g) => g.id) : []);
const reduced = () => document.documentElement.dataset.fx === 'off' ||
  (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

// ---------- the record: { [account or '' for a guest]: { got, src, unseen } } ----------
function records() { const r = store.json(KEY, null); return r && typeof r === 'object' && !Array.isArray(r) ? r : {}; }
export function getRecord(user = session.userKey()) { const r = records()[user || '']; return r && typeof r === 'object' ? r : null; }
function putRecord(rec, user = session.userKey()) { const all = records(); all[user || ''] = rec; store.setJson(KEY, all); }
/** The Trophies page was opened: no more dot. */
export function clearUnseen() { const r = getRecord(); if (r && r.unseen) { r.unseen = 0; putRecord(r); } setTrophyDot(false); }

// ---------- facts ----------
const facts = { chat: null };
let factsFor = null;
let localReady = true;      // false while a signed-in page waits for the account's favorites / play time (pullMerge)
function localFacts() {
  const m = getMeta(), s = saveFacts(), st = peekStreak(), ids = games();
  return {
    games: ids, play: m.play, favs: m.favs.filter((id) => ids.includes(id)), recent: m.recent, times: ids.map((id) => m.recent[id]),
    cc: s.cc, flight: flightProgress(), signedIn: !!session.getToken(),
    streak: st ? { days: st.days, best: st.best } : null,
    chat: facts.chat, localReady,
  };
}

// ---------- celebration ----------
let toastBox = null;
function trophyToast(t, { summary = 0 } = {}) {
  if (!toastBox) { toastBox = h('div', { class: 'tr-toasts', role: 'status', 'aria-live': 'polite' }); document.body.append(toastBox); }
  const el = h('a', { class: 'tr-toast tier-' + (t ? t.tier : 'gold') + (reduced() ? '' : ' tr-shine'), href: 'trophies.html' },
    h('span', { class: 'tr-medal', 'aria-hidden': 'true' }, icon(t ? t.icon : 'trophy')),
    h('span', { class: 'tr-toast-text' },
      h('small', { text: summary ? 'Trophies' : 'Trophy unlocked' }),
      h('b', { text: summary ? `${summary} ${summary === 1 ? 'trophy' : 'trophies'} unlocked` : t.title }),
      h('span', { text: summary ? 'See them all on your Trophies page.' : t.desc })));
  if (reduced()) {
    el.style.animation = 'none';
    el.firstElementChild.style.animation = 'none';
  }
  toastBox.append(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 5200);
}
// Facts arrive in steps, so unlocks are gathered for a moment and celebrated together: up to 3 toasts, then one line for
// the rest and for trophies found already won (a new device, or a source seen for the first time).
const pending = { fresh: [], quiet: [], timer: 0, user: null, deferred: null };
function celebrate(fresh, quiet, results) {
  const user = session.userKey();
  if (pending.user !== user) {
    pending.user = user;
    pending.fresh = [];
    pending.quiet = [];
  }
  pending.fresh.push(...fresh); pending.quiet.push(...quiet);
  clearTimeout(pending.timer);
  if (pending.deferred) removeEventListener('fp:flight-close', pending.deferred);
  pending.timer = setTimeout(flush, 1200);

  function announce(t, delay, summary = 0) {
    function show() {
      if (user !== session.userKey()) return;
      if (document.querySelector('.pf-flight[open]')) addEventListener('fp:flight-close', show, { once: true });
      else trophyToast(t, { summary });
    }
    setTimeout(show, delay);
  }

  function flush() {
    if (user !== session.userKey()) return;
    // Record each medal immediately, but gather wins across retries before displaying them.
    if (document.querySelector('.pf-flight[open]')) {
      pending.deferred = flush;
      addEventListener('fp:flight-close', flush, { once: true });
      return;
    }
    pending.deferred = null;
    const byId = new Map(results.map(t => [t.id, t]));
    const wins = ids => [...new Set(ids)].map(id => byId.get(id)).filter(Boolean);
    const items = wins(pending.fresh), found = wins(pending.quiet);
    pending.fresh = []; pending.quiet = [];
    const all = [...items, ...found];
    if (all.length > 1 && all.some(t => t.group === 'Paper Flight') &&
        matchMedia('(max-width: 820px), (max-height: 500px)').matches) {
      const rank = { bronze: 1, silver: 2, gold: 3 };
      const top = all.reduce((a, b) => rank[a.tier] >= rank[b.tier] ? a : b);
      announce(top, 0, all.length);
      return;
    }
    items.slice(0, 3).forEach((t, i) => announce(t, i * 900));
    const rest = Math.max(0, items.length - 3) + found.length;
    const at = Math.min(3, items.length) * 900;
    if (rest === 1 && !items.length && found.length) announce(found[0], at);
    else if (rest > 0) announce(null, at, rest);
  }
}

// ---------- evaluate + listeners ----------
const listeners = new Set();
let last = null;
export function onTrophies(fn) { listeners.add(fn); if (last) fn(last); return () => listeners.delete(fn); }
export function refresh({ celebrateNew = true } = {}) {
  const user = session.userKey();
  if (factsFor !== user) { facts.chat = null; factsFor = user; localReady = !session.getToken(); }
  const f = localFacts();
  const before = getRecord(user);
  const results = evaluate(f, before && before.got);
  const { record, fresh, quiet } = mergeRecord(before, results, f);
  const changed = JSON.stringify(record) !== JSON.stringify(before);
  if (changed) putRecord(record, user);
  last = { results: evaluate(f, record.got), record, facts: f };
  if (celebrateNew && (fresh.length || quiet.length)) celebrate(fresh, quiet, last.results);
  setTrophyDot(record.unseen > 0 && !document.body.classList.contains('page-trophies'));
  for (const fn of [...listeners]) { try { fn(last); } catch { /* ignore */ } }
  return last;
}

function watchChat() {
  if (!CHAT || !CHAT.url || !CHAT.key) return;
  Promise.all([import('./chat/client.js')]).then(([client]) => {
    const on = (s) => {
      const was = facts.chat;
      facts.chat = s === 'ready' ? !!client.me() : null;      // only a signed-in chat profile says yes; anything else is unknown
      if (facts.chat !== was) refresh();
    };
    client.onChatState(on);
    on(client.chatState());
  }).catch(() => {});
}

/** The signed-in account's favorites / play time are in (the home page calls this after its own pull). */
export function metaSettled() { localReady = true; refresh(); }

/** Starts trophies on a page: evaluates now, then again as the streak, chat and sign-in arrive. */
export function startTrophies({ sync = true } = {}) {
  refresh();
  // pages other than home: bring this account's favorites / play time down and ask for today's streak (both cheap and
  // once per page; the home page does its own)
  if (sync && session.getToken()) {
    pullMerge().then(metaSettled, metaSettled);
    checkin().catch(() => {});
  }
  onStreak(() => refresh());
  session.onChange(() => {
    refresh();
    if (sync && session.getToken()) pullMerge().then(metaSettled, metaSettled);
  });
  addEventListener('fp:flight', () => refresh());
  addEventListener('storage', (e) => {
    if (e.key === 'fp.meta' || e.key === 'closecall.v1') refresh();
    // The tab running the game owns the unlock toasts.
    if (e.key === KEY || e.key?.startsWith('fp.flight.')) refresh({ celebrateNew: false });
  });
  watchChat();
}

// ---------- the home teaser ----------
export function trophyMedal(t, size = '') {
  return h('span', { class: 'tr-medal tier-' + t.tier + (t.done ? ' won' : '') + (size ? ' ' + size : ''), 'aria-hidden': 'true' },
    icon(t.icon), t.done || size === 'xs' ? null : h('span', { class: 'tr-lock' }, icon('lock')));
}
export function mountTrophyTeaser(el) {
  if (!el) return;
  onTrophies(({ results, record }) => {
    const won = results.filter((t) => t.done);
    const total = results.length;
    const pct = Math.round((won.length / total) * 100);
    const latest = won.slice().sort((a, b) => (record.got[b.id] || 0) - (record.got[a.id] || 0)).slice(0, 4);
    // up next: the two closest (started ones first, then any that can be tracked)
    const open = results.filter((t) => !t.done && t.known);
    const nexts = [...open.filter((t) => t.pct > 0).sort((a, b) => b.pct - a.pct), ...open.filter((t) => !t.pct)].slice(0, 2);
    el.hidden = false;
    el.replaceChildren(
      h('div', { class: 'hp-head' },
        h('span', { class: 'hp-ic tr-ic', 'aria-hidden': 'true' }, icon('trophy')),
        h('h2', { id: 'trophy-teaser-h', text: 'Trophies' }),
        h('a', { class: 'hp-link', href: 'trophies.html' }, 'See all', icon('arrow'))),
      h('div', { class: 'tt-sum' },
        h('div', { class: 'tt-ring', style: `--p:${pct}`, role: 'img', 'aria-label': `${won.length} of ${total} trophies` },
          h('b', { text: String(won.length) }), h('small', { text: 'of ' + total })),
        h('div', { class: 'tt-latest' },
          won.length ? h('p', { class: 'tt-cap', text: 'Latest' }) : h('p', { class: 'tt-empty', text: 'None yet. Play any game to win your first trophy.' }),
          latest.length ? h('div', { class: 'tt-medals' }, latest.map((t) => h('span', { class: 'tt-m', title: t.title }, trophyMedal(t, 'sm')))) : null)),
      // the whole case: every trophy as a small medal, won ones lit
      h('ul', { class: 'tt-case', 'aria-label': 'All trophies' }, results.map((t) => h('li', { class: 'tt-cell' + (t.done ? ' won' : ''), title: t.title + (t.done ? ' (won)' : '') },
        h('a', { href: 'trophies.html#' + t.id, 'aria-label': t.title + (t.done ? ', won' : ', locked') }, trophyMedal(t, 'xs'))))),
      nexts.length ? h('div', { class: 'tt-nexts' }, nexts.map((next, i) => h('a', { class: 'tt-next', href: 'trophies.html#' + next.id },
        trophyMedal(next, 'sm'),
        h('span', { class: 'tt-next-text' },
          h('small', { text: i ? 'Then' : 'Up next' }),
          h('b', { text: next.title }),
          h('span', { class: 'tr-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(next.pct), 'aria-label': next.title + ' progress' }, h('i', { style: `width:${Math.max(3, next.pct)}%` }))),
        h('span', { class: 'tt-next-num', text: progressText(next) })))) : null);
  });
}
export { TROPHIES };
