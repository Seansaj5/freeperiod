// Leaderboards page (leaderboards.html): a tab per game, a chip per board, the podium, searchable standings, my own row
// highlighted (and pinned under the list when I am further down), This week for the counters, a Friends filter from chat, and the
// owner's hide switch. Each game server sorts its boards (fp/boards.js has the catalog and the checks).
// Built with DOM calls (ui.js h()), never innerHTML: names come from other players.
import * as session from './session.js';
import { h, toast, openSheet, errText } from './ui.js';
import { openAuthSheet } from './account-ui.js';
import { mountShell } from './shell.js';
import { CHAT } from './chat/config.js';
import {
  TABS, TIERS, tabById, boardById, formatValue, record, boardView, readState, stateQuery, weekLabel, nameHue,
  fetchBoard, dropCache, setHidden,
} from './boards.js?v=flight2';
import { flightRequest } from './flight/board.js?v=flight2';

const $ = (id) => document.getElementById(id);
const GAMES = Array.isArray(window.GAMES) ? window.GAMES : [];
const gameOf = (tab) => (tab && tab.game ? GAMES.find((g) => g.id === tab.game) || null : null);
const accentOf = (tab) => { const g = gameOf(tab); return g && /^#[0-9a-f]{3,8}$/i.test(g.accent || '') ? g.accent : tab.accent; };

// ---------- icons ----------
const SVG_NS = 'http://www.w3.org/2000/svg';
const ICONS = {
  search: ['M17 10.5a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0', 'M15 15l5 5'],
  trophy: ['M8 4h8v6a4 4 0 0 1-8 0z', 'M8 6H5.5a2.5 2.5 0 0 0 2.6 4.4', 'M16 6h2.5a2.5 2.5 0 0 1-2.6 4.4', 'M12 14v3.5', 'M8.5 20.5h7', 'M10 17.5h4v3h-4z'],
  crown: ['M4 17.5 3 7.5l5 4 4-6.5 4 6.5 5-4-1 10z', 'M4.5 20.5h15'],
  arrow: ['M5 12h14', 'M13 6l6 6-6 6'],
  play: ['M7 4.5v15l12-7.5z'],
  eyeoff: ['M3 3l18 18', 'M10.6 5.1A10.6 10.6 0 0 1 12 5c5.5 0 9.3 4.6 10 7-.3 1-1.1 2.4-2.4 3.7M6.6 6.6C4.2 8 2.6 10.3 2 12c.8 2.4 4.5 7 10 7 1.6 0 3.1-.4 4.4-1', 'M9.9 9.9a3 3 0 0 0 4.2 4.2'],
  eye: ['M2 12c.7-2.4 4.5-7 10-7s9.3 4.6 10 7c-.7 2.4-4.5 7-10 7S2.7 14.4 2 12z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
  users: ['M16 19v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 17.5V19', 'M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 'M20 19v-1.5a3.5 3.5 0 0 0-2.6-3.4', 'M15.5 4.2a3.5 3.5 0 0 1 0 6.6'],
  ghost: ['M5 20V10a7 7 0 0 1 14 0v10l-2.5-2-2.3 2-2.2-2-2.2 2-2.3-2z', 'M9.5 10.5h.01', 'M14.5 10.5h.01'],
};
function icon(name, cls) {
  const s = document.createElementNS(SVG_NS, 'svg');
  for (const [k, v] of [['viewBox', '0 0 24 24'], ['aria-hidden', 'true'], ['class', 'ic' + (cls ? ' ' + cls : '')], ['fill', name === 'play' ? 'currentColor' : 'none'],
    ['stroke', 'currentColor'], ['stroke-width', '2'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round']]) s.setAttribute(k, v);
  for (const d of ICONS[name]) { const p = document.createElementNS(SVG_NS, 'path'); p.setAttribute('d', d); s.append(p); }
  return s;
}
// ---------- state ----------
const state = { ...readState(location.search), friends: false };
let seq = 0, retry = 0, slow = 0, current = null;
let hiddenNames = null;                  // the owner's list (from the last board the owner loaded)
const friendsBox = { status: CHAT && CHAT.url && CHAT.key ? 'idle' : 'off', names: null, data: null, client: null };

const tab = () => tabById(state.tab) || TABS[0];
const board = () => boardById(state.board) || tab().boards[0];
const isOwner = () => { const u = session.getUser(); return !!(u && u.role === 'owner'); };

function go(next, { push = false } = {}) {
  if (next.tab && next.tab !== state.tab) hiddenNames = null;
  Object.assign(state, next);
  const t = tabById(state.tab) || TABS[0];
  if (!t.boards.some((b) => b.id === state.board)) state.board = t.boards[0].id;
  if (!board().weekly) state.window = 'all';
  const url = location.pathname + stateQuery(state);
  try { history[push ? 'pushState' : 'replaceState'](null, '', url); } catch { /* file:// or a sandbox */ }
  paint();
  load();
}
addEventListener('popstate', () => { Object.assign(state, readState(location.search)); paint(); load(); });

// ---------- tabs, chips, tools ----------
function roving(container, onPick) {
  container.addEventListener('keydown', (e) => {
    const items = [...container.querySelectorAll('[role="tab"]')];
    const i = items.indexOf(document.activeElement);
    if (i < 0) return;
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : step ? (i + step + items.length) % items.length : -1;
    if (to < 0) return;
    e.preventDefault();
    onPick(items[to].dataset.id);
    requestAnimationFrame(() => { const el = container.querySelector(`[data-id="${items[to].dataset.id}"]`); if (el) el.focus(); });
  });
}

function paintTabs() {
  $('feature').dataset.game = tab().id;
  $('tabs').replaceChildren(...TABS.map((t) => {
    const on = t.id === state.tab, g = gameOf(t);
    const art = g && g.thumb
      ? h('span', { class: 'lb-tab-art' }, h('img', { src: g.thumb, alt: '', decoding: 'async', loading: 'lazy' }))
      : h('span', { class: 'lb-tab-art fp' }, h('img', { src: 'favicon.svg', alt: '' }));
    return h('button', {
      type: 'button', role: 'tab', class: 'lb-tab' + (on ? ' on' : ''), id: 'tab-' + t.id, dataset: { id: t.id },
      'aria-selected': on ? 'true' : 'false', 'aria-controls': 'panel', tabindex: on ? '0' : '-1', style: '--accent:' + accentOf(t),
      onclick: () => { if (!on) go({ tab: t.id, board: t.boards[0].id }, { push: true }); },
    }, art, t.title);
  }));
}

function seg(label, items, value, onPick, cls = '') {
  return h('div', { class: 'lb-seg ' + cls, role: 'group', 'aria-label': label }, items.map(([v, text, extra = {}]) => h('button', {
    type: 'button', class: 'lb-seg-btn' + (v === value ? ' on' : ''), 'aria-pressed': v === value ? 'true' : 'false',
    onclick: () => { if (v !== value && !extra.disabled) onPick(v); }, disabled: !!extra.disabled, title: extra.title || null,
  }, extra.icon ? icon(extra.icon) : null, text)));
}

function paintBar() {
  const t = tab(), b = board();
  $('panel').style.setProperty('--accent', accentOf(t));
  $('panel').setAttribute('aria-labelledby', 'tab-' + t.id);
  $('body').setAttribute('aria-labelledby', 'board-' + b.id);
  $('chips').replaceChildren(...t.boards.map((x) => {
    const on = x.id === b.id;
    return h('button', {
      type: 'button', role: 'tab', id: 'board-' + x.id, 'aria-controls': 'body', class: 'lb-chip' + (on ? ' on' : ''), dataset: { id: x.id }, 'aria-selected': on ? 'true' : 'false', tabindex: on ? '0' : '-1',
      'aria-label': x.label, onclick: () => { if (!on) go({ board: x.id }); },
    }, h('span', { class: 'lb-long', 'aria-hidden': 'true', text: x.label }), h('span', { class: 'lb-short', 'aria-hidden': 'true', text: x.short }));
  }));
  paintTools();
}

/** The window / Friends / Hidden controls. Redrawn after every board; keyboard focus stays on the same control. */
function paintTools() {
  const b = board(), box = $('tools');
  const had = box.contains(document.activeElement) ? [...box.querySelectorAll('button')].indexOf(document.activeElement) : -1;
  const tools = [];
  if (b.weekly) tools.push(seg('Time', [['all', 'All time'], ['week', 'This week']], state.window, (v) => go({ window: v })));
  const fr = friendsBox.status;
  if (fr !== 'off' && session.getUser()) {
    const ready = fr === 'ready';
    tools.push(seg('Who', [['all', 'Everyone'], ['friends', 'Friends', { icon: 'users', disabled: !ready, title: ready ? null : fr === 'loading' ? 'Loading your friends…' : 'Sign in to chat to compare with friends' }]],
      state.friends && ready ? 'friends' : 'all', (v) => { state.friends = v === 'friends'; paintTools(); load(); }));
  }
  if (isOwner()) {
    tools.push(h('button', { type: 'button', class: 'lb-hidden-btn', onclick: openHidden, title: 'Accounts you took off the boards' }, icon('eyeoff'),
      'Hidden' + (hiddenNames && hiddenNames.length ? ' · ' + hiddenNames.length : '')));
  }
  box.replaceChildren(...tools);
  if (had >= 0) { const btn = box.querySelectorAll('button')[had]; if (btn) btn.focus(); }
}

function paint() {
  const focus = document.activeElement?.id;
  paintTabs(); paintBar();
  if (focus && /^(tab|board)-/.test(focus)) $(focus)?.focus({ preventScroll: true });
}

// Share only public board settings. Friends and player searches are local to this visit.
async function share() {
  const url = new URL(location.pathname + stateQuery(state), location.href).href;
  try { await navigator.clipboard.writeText(url); toast('Board link copied'); }
  catch {
    const sheet = openSheet({ title: 'Copy board link' });
    const field = h('input', { class: 'lb-link-field', readonly: true, value: url, 'aria-label': 'Public board link', onclick: (e) => e.target.select() });
    sheet.body.append(field); field.focus(); field.select();
  }
}

// ---------- the board ----------
const initial = (name) => (String(name || '?').match(/[A-Za-z0-9]/) || ['?'])[0].toUpperCase();
const avatar = (name, cls = '') => h('span', { class: 'lb-av ' + cls, style: '--hue:' + nameHue(name), 'aria-hidden': 'true', text: initial(name) });
function roleBadge(role) {
  if (role === 'owner') return h('span', { class: 'fp-badge owner lb-role' }, 'Owner');
  if (role === 'admin') return h('span', { class: 'fp-badge lb-role' }, 'Admin');
  return null;
}
function tierChip(key) {
  const t = TIERS[key];
  return t ? h('span', { class: 'tier', style: '--tier:' + t[1], text: t[0] }) : null;
}
function value(b, e, cls, unit = true) {
  const f = formatValue(b, e.v);
  return h('span', { class: cls, title: f.title }, h('b', { text: f.text }), unit && f.unit ? h('small', { text: f.unit }) : null);
}
function hideBtn(e) {
  if (!isOwner()) return null;
  return h('button', { type: 'button', class: 'lb-hide', title: 'Take ' + e.name + ' off this leaderboard', 'aria-label': 'Hide ' + e.name + ' from the leaderboards',
    onclick: (ev) => { ev.stopPropagation(); hide(e.name, true); } }, icon('eyeoff'));
}
const meKey = () => { const u = session.getUser(); return u ? u.username.toLowerCase() : ''; };

const profileLink = (e) => h('a', { class: 'lb-name', href: 'profile.html?u=' + encodeURIComponent(e.name), text: e.name, title: e.name });

function pod(b, e, place, friendsView = false) {
  const step = h('span', { class: 'lb-step', 'aria-hidden': 'true', text: String(place) });
  if (!e) {
    return h('li', { class: 'lb-pod open p' + place },
      h('span', { class: 'lb-av big blank', 'aria-hidden': 'true', text: '?' }),
      h('strong', { class: 'lb-name', text: 'Open spot' }), h('span', { class: 'lb-pod-sub', text: place === 1 ? 'Could be you' : 'Up for grabs' }), step);
  }
  const mine = e.name.toLowerCase() === meKey();
  return h('li', { class: 'lb-pod p' + place + (mine ? ' me' : ''), 'aria-label': `${ordinal(e.pos)}: ${e.name}, ${formatValue(b, e.v).title}` },
    h('span', { class: 'lb-laurels', 'aria-hidden': 'true' },
      place === 1 ? icon('crown', 'lb-crown') : null, avatar(e.name, 'big')),
    h('span', { class: 'lb-pod-name' }, profileLink(e), mine ? h('span', { class: 'lb-you', text: 'You' }) : null),
    friendsView ? h('span', { class: 'lb-overall', text: '#' + e.pos.toLocaleString('en-US') + ' overall' }) : null,
    value(b, e, 'lb-pod-val'),
    e.tier ? h('span', { class: 'lb-pod-sub' }, tierChip(e.tier), h('span', { text: record(e) })) : null,
    step);
}

// Rows rise in once per board you look at. A redraw of the same board (your role arrived, the owner hid someone) keeps them shown.
let rowsKey = '';
function row(b, e, i, { pinned = false, shown = false } = {}) {
  const mine = e.name.toLowerCase() === meKey();
  return h('li', { class: 'lb-row' + (mine ? ' me' : '') + (pinned ? ' pinned' : '') + (shown ? ' revealed' : ''), style: '--i:' + Math.min(i, 20), 'data-reveal': true, dataset: { rank: e.pos } }, // rises in as it scrolls into view (fp/motion.js)
    h('span', { class: 'lb-pos', text: String(e.pos) }),
    avatar(e.name),
    h('span', { class: 'lb-who' }, profileLink(e), mine ? h('span', { class: 'lb-you', text: 'You' }) : null, roleBadge(e.role)),
    e.tier ? h('span', { class: 'lb-extra' }, tierChip(e.tier), h('span', { class: 'lb-rec', text: record(e) })) : h('span', { class: 'lb-extra' }),
    value(b, e, 'lb-val', b.kind !== 'rating'),
    hideBtn(e));
}
const podium = (b, view, friends) => h('ol', { class: 'lb-podium', 'aria-label': 'Top three' },
  [0, 1, 2].map((i) => pod(b, view.podium[i], i + 1, friends)));
const ordinal = (n) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };

function skeleton(waking) {
  const body = $('body');
  body.setAttribute('aria-busy', 'true');
  body.replaceChildren(
    h('div', { class: 'lb-stage sk' }, h('h2', {}, icon('trophy'), 'Podium'),
      h('ol', { class: 'lb-podium sk', 'aria-hidden': 'true' }, [1, 2, 3].map((p) => h('li', { class: 'lb-pod sk p' + p },
        h('span', { class: 'lb-av big blank' }), h('i', { class: 'lb-sheen' }), h('i', { class: 'lb-sheen' }), h('span', { class: 'lb-step', text: String(p) }))))),
    h('div', { class: 'lb-sheet sk' },
      h('p', { class: 'lb-wake', role: 'status', text: waking ? 'The server is starting up. Retrying every 15 seconds…' : 'Loading standings…' }),
      h('ol', { class: 'lb-list sk', 'aria-hidden': 'true' }, [1, 2, 3, 4, 5, 6].map((p) => h('li', { class: 'lb-row sk' },
        h('span', { class: 'lb-pos', text: String(p) }), h('span', { class: 'lb-av blank' }), h('i', { class: 'lb-sheen' }))))));
}

function emptyState(b, d, view) {
  const t = tab(), g = gameOf(t);
  let title, text, cta = null;
  if (state.friends) {
    title = 'No friends here yet';
    text = 'None of your chat friends are on this board yet. Add more friends in Messages, or get on it first.';
    cta = h('a', { class: 'lb-cta', href: 'chat.html' }, icon('users'), 'Open Messages');
  } else if (d.window === 'week') {
    title = 'A fresh week';
    text = `Nobody has scored since ${weekLabel(d.week) || 'Monday'}. The week board resets every Monday (New York time).`;
  } else {
    title = 'Nobody here yet';
    text = b.empty || 'Play to get on the board.';
  }
  if (!cta) cta = g ? h('a', { class: 'lb-cta', href: 'play.html?g=' + encodeURIComponent(g.id) }, icon('play'), 'Play ' + g.title) : h('a', { class: 'lb-cta', href: './' }, icon('arrow'), 'Pick a game');
  return h('div', { class: 'lb-empty' }, h('span', { class: 'lb-empty-ic', 'aria-hidden': 'true' }, icon(state.friends ? 'users' : 'ghost')), h('h3', { text: title }), h('p', { text }), cta);
}

// Filter visible names instantly. An explicit search can also look up an exact
// username outside the top 50 through the same names parameter as the Friends view.
function standings(d, view, shown) {
  const b = board(), run = seq;
  const all = [...view.podium.filter(Boolean), ...view.list];
  const list = h('ol', { class: 'lb-list', 'aria-label': 'Rankings' });
  const status = h('p', { class: 'lb-result', role: 'status', hidden: true });
  const search = h('input', { type: 'search', placeholder: 'Find a player', maxlength: 16, autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Find a player by username' });
  const submit = h('button', { type: 'submit', 'aria-label': 'Find player', title: 'Find player' }, icon('search'));
  const form = h('form', { class: 'lb-find', role: 'search', 'aria-label': 'Player rankings' }, search, submit);
  const heading = h('div', { class: 'lb-sheet-top' }, h('h2', { text: 'Standings' }), form);
  const table = h('div', { class: 'lb-sheet' }, heading,
    h('div', { class: 'lb-columns', 'aria-hidden': 'true' }, h('span', { text: 'Rank' }), h('span', { text: 'Player' }), h('span', { text: b.label })),
    status, list);
  let lookup = 0;
  const note = (message) => { status.hidden = !message; status.textContent = message; };
  function filter() {
    lookup++;
    const q = search.value.trim().toLowerCase();
    const matches = (e) => e.name.toLowerCase().includes(q);
    const entries = all.filter(matches);
    const pinned = view.pinned && matches(view.pinned);
    list.replaceChildren(...entries.map((e, i) => row(b, e, i, { shown: shown || !!q })));
    if (pinned) {
      if (!q) list.append(h('li', { class: 'lb-gap', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')));
      list.append(row(b, view.pinned, entries.length, { pinned: !q, shown: true }));
    }
    if (!q) { note(''); return; }
    const found = entries.length + Number(!!pinned);
    let text = found ? found + (found === 1 ? ' match' : ' matches') : 'No matches';
    if (!state.friends && d.total > all.length && ![...entries, view.pinned].some((e) => e && e.name.toLowerCase() === q)) {
      text += ' here. Search an exact username to check all ranks.';
    }
    note(text);
  }
  search.addEventListener('input', filter);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = search.value.trim().toLowerCase();
    filter();
    if (!name || state.friends || d.total <= all.length || [...all, view.pinned].some((e) => e && e.name.toLowerCase() === name)) return;
    if (!/^[a-z0-9_]{3,16}$/.test(name)) { note('Use a full username with 3–16 letters, digits or underscores.'); return; }
    const request = lookup;
    note('Looking up ' + name + '…');
    try {
      const data = await fetchBoard(b.id, { window: state.window, names: [name] });
      if (request !== lookup || run !== seq || !table.isConnected) return;
      const hit = data.named?.find((e) => e.name.toLowerCase() === name);
      if (hit) { list.replaceChildren(row(b, hit, 0, { shown: true })); note(''); }
      else note('No exact match on this board.');
    } catch {
      if (request === lookup && run === seq) note('Couldn’t check all ranks. Try again.');
    }
  });
  filter();
  return { table, showMine() {
    search.value = ''; filter();
    const me = list.querySelector('.me');
    if (me) {
      me.classList.add('revealed');
      me.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      me.querySelector('a')?.focus({ preventScroll: true });
    }
  } };
}

function draw(d) {
  current = d;
  const b = board(), body = $('body');
  body.removeAttribute('aria-busy');
  if (Array.isArray(d.hidden)) hiddenNames = d.hidden;
  const friendNames = state.friends && friendsBox.status === 'ready' ? friendsBox.names : null;
  const view = boardView(d, { friendNames, me: meKey() });
  const rank = view.mine || (view.podium.concat(view.list)).find((e) => e?.name.toLowerCase() === meKey());
  if (!view.count) {
    body.replaceChildren(h('div', { class: 'lb-quiet' }, emptyState(b, d, view), foot(d, view)));
  } else {
    const key = JSON.stringify([state, d.window, d.week, b.id]);
    const { table, showMine } = standings(d, view, key === rowsKey);
    rowsKey = key;
    const count = friendNames ? view.count : d.total;
    const playerCount = count.toLocaleString('en-US') + (count === 1 ? ' player' : ' players');
    const stage = h('div', { class: 'lb-stage' },
      h('div', { class: 'lb-stage-top' }, h('h2', {}, icon('trophy'), 'Podium'), h('span', { text: playerCount })),
      podium(b, view, !!friendNames),
      rank ? h('button', { class: 'lb-jump', type: 'button', onclick: showMine }, 'My rank', h('b', { text: '#' + rank.pos.toLocaleString('en-US') }), icon('arrow')) : null);
    body.replaceChildren(h('div', { class: 'lb-aside' }, stage, foot(d, view)), table);
  }
  paintTools();
}

function foot(d, view) {
  const b = board(), t = tab(), g = gameOf(t), user = session.getUser();
  const play = g ? h('a', { class: 'lb-play', href: 'play.html?g=' + encodeURIComponent(g.id) }, 'Play ' + g.title, icon('arrow'))
    : h('a', { class: 'lb-play', href: './' }, 'All games', icon('arrow'));
  const fc = view.count - (view.mine ? 1 : 0);
  const counts = state.friends ? `${fc} ${fc === 1 ? 'friend' : 'friends'}${view.mine ? ' and you' : ''} of ${d.total.toLocaleString('en-US')} ${d.total === 1 ? 'player' : 'players'}` : `${d.total.toLocaleString('en-US')} ${d.total === 1 ? 'player' : 'players'}`;
  const since = d.window === 'week' && weekLabel(d.week);
  let line;
  const me = d.me && user && d.me.name.toLowerCase() === user.username.toLowerCase() ? d.me : null;
  if (!user) {
    line = h('p', { class: 'lb-me' }, 'Log in to see where you rank. ', h('button', { type: 'button', class: 'link-btn', onclick: () => openAuthSheet('login') }, 'Log in'));
  } else if (me && me.hidden) {
    line = h('p', { class: 'lb-me' }, 'Your account is not shown on the leaderboards right now.');
  } else if (me && me.pos) {
    line = h('p', { class: 'lb-me' }, h('b', { text: `You are #${me.pos.toLocaleString('en-US')}` }), ` on ${b.label}${d.window === 'week' ? ' this week' : ''} · ${formatValue(b, me.v).title}`);
  } else {
    line = h('p', { class: 'lb-me' }, `You are not on ${b.label}${d.window === 'week' ? ' this week' : ''} yet. ${b.empty || ''}`);
  }
  return h('div', { class: 'lb-foot', id: 'foot' },
    h('div', { class: 'lb-foot-text' }, line, h('p', { class: 'lb-count', text: (state.friends ? counts + ' · ' : '') + (since ? 'Since ' + since + ' · ' : '') + (b.id === 'pf-distance' ? 'Updates every 15 seconds' : 'Updates every minute') })), view.count ? play : null);
}

async function load({ force = false } = {}) {
  const my = ++seq, b = board();
  clearTimeout(retry); clearTimeout(slow);
  const names = state.friends && friendsBox.status === 'ready' ? friendsBox.names : null;
  if (!force) { current = null; skeleton(false); }
  slow = setTimeout(() => { if (my === seq) skeleton(true); }, 6000);
  try {
    const d = await fetchBoard(b.id, { window: state.window, names, force });
    if (my !== seq) return;
    clearTimeout(slow);
    draw(d);
  } catch (e) {
    if (my !== seq) return;
    clearTimeout(slow);
    if (e && (e.waking || !e.status || e.status >= 500)) {      // asleep or still booting: keep waiting, never an error
      skeleton(true);
      retry = setTimeout(() => load({ force: true }), b.id === 'pf-distance' ? 3000 : 15000);
    } else if (e && e.status === 429) {
      $('body').removeAttribute('aria-busy');
      $('body').replaceChildren(h('div', { class: 'lb-empty' }, h('h3', { text: 'One moment' }), h('p', { text: 'That was a lot of boards in a minute. Trying again shortly.' })));
      retry = setTimeout(() => load({ force: true }), 20000);
    } else {
      $('body').removeAttribute('aria-busy');
      $('body').replaceChildren(h('div', { class: 'lb-empty' }, h('h3', { text: 'The board is taking a break' }), h('p', { text: errText(e) })));
    }
  }
}

// ---------- the owner's hide switch ----------
async function hide(name, hidden) {
  try {
    if (state.tab === 'paper-flight') {
      hiddenNames = (await flightRequest('hide', { username: name, hidden })).hidden;
      dropCache();
    } else hiddenNames = await setHidden(name, hidden);
    toast(hidden ? `${name} is off the leaderboards` : `${name} is back on the leaderboards`);
    paintTools();
    load({ force: true });
    return true;
  } catch (e) { toast(errText(e), 'err'); return false; }
}
async function openHidden() {
  if (state.tab === 'paper-flight') {
    const request = seq;
    try {
      const d = await flightRequest('board');
      if (request !== seq || !isOwner()) return;
      hiddenNames = d.hidden;
    } catch (e) { toast(errText(e), 'err'); return; }
  }
  const sheet = openSheet({ title: 'Hidden players' });
  const list = h('ul', { class: 'lb-hidden-list' });
  const drawList = () => {
    const names = hiddenNames || [];
    list.replaceChildren(...(names.length ? names.map((n) => h('li', {}, avatar(n), h('span', { class: 'lb-name', text: n }),
      h('button', { type: 'button', class: 'fp-mini', onclick: async () => { if (await hide(n, false)) drawList(); } }, icon('eye'), 'Show'))) : [h('li', { class: 'lb-hidden-none', text: 'Nobody is hidden.' })]));
  };
  drawList();
  sheet.body.append(h('p', { class: 'fp-note', text: state.tab === 'paper-flight' ? 'These accounts are hidden from Paper Flight only.' : 'Hidden accounts are left off the other Free Period boards (their saves are untouched). Use it for scores that are plainly faked.' }), list);
}

// ---------- the Friends filter (chat friends; only when chat is set up and signed in) ----------
async function wireFriends() {
  if (friendsBox.status === 'off') return;
  let client, data;
  try { [client, data] = await Promise.all([import('./chat/client.js'), import('./chat/data.js')]); } catch { friendsBox.status = 'off'; paintTools(); return; }
  friendsBox.client = client; friendsBox.data = data;
  const sync = async (s) => {
    if (s === 'off') { friendsBox.status = 'off'; friendsBox.names = null; if (state.friends) { state.friends = false; load(); } paintTools(); return; }
    if (s !== 'ready') { friendsBox.status = s === 'waking' ? 'loading' : 'idle'; friendsBox.names = null; paintTools(); return; }
    friendsBox.status = 'loading'; paintTools();
    try {
      const rows = await data.listFriends();
      friendsBox.names = rows.filter((r) => r && r.status === 'accepted' && r.profile && typeof r.profile.username === 'string').map((r) => r.profile.username);
      friendsBox.status = 'ready';
    } catch { friendsBox.status = 'idle'; friendsBox.names = null; }
    paintTools();
    if (state.friends) load();
  };
  client.onChatState(sync);
  sync(client.chatState());
  if (session.getToken()) client.ensureChatSession().catch(() => {});
}

// ---------- start ----------
let lastUser = (session.getUser() || {}).username || '';
session.onChange(() => {
  const now = (session.getUser() || {}).username || '';
  if (now === lastUser) { paintTools(); if (current) draw(current); return; }      // (the role the server confirmed: the owner's hide buttons)
  lastUser = now;
  dropCache(); hiddenNames = null; state.friends = false;
  paint();
  load();
});
// Keep the last good standings visible while refreshing. Never interrupt a search.
let refreshing = false;
async function refreshFlight() {
  if (document.hidden || refreshing || board().id !== 'pf-distance' || current?.board !== 'pf-distance') return;
  const request = seq;
  refreshing = true;
  try {
    const names = state.friends && friendsBox.status === 'ready' ? friendsBox.names : null;
    const next = await fetchBoard('pf-distance', { names, force: true });
    if (request !== seq || document.hidden || $('body').querySelector('input')?.value || $('body').contains(document.activeElement)) return;
    if (JSON.stringify({ ...next, at: 0 }) !== JSON.stringify({ ...current, at: 0 })) draw(next);
  } catch { /* retry on the next tick */ }
  finally { refreshing = false; }
}
setInterval(refreshFlight, 15000);
addEventListener('storage', e => { if (e.key === 'fp.flight.updated') refreshFlight(); });
addEventListener('pageshow', e => { if (e.persisted) refreshFlight(); });
document.addEventListener('visibilitychange', () => {
  if (board().id === 'pf-distance') refreshFlight();
  else if (!document.hidden && current && Date.now() - (current.at || 0) > 120000) load({ force: true });
});

$('share').addEventListener('click', share);
mountShell(); // the shared header: accent, account chip, Messages, clock, search (opens the home page filtered), ambient background
roving($('tabs'), (id) => { const t = tabById(id); if (t) go({ tab: t.id, board: t.boards[0].id }, { push: true }); });
roving($('chips'), (id) => { if (boardById(id)) go({ board: id }); });
paint();
load();
wireFriends();
session.resume();
