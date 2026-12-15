import { mountShell } from './shell.js';
import * as session from './session.js';
import { apiBase, call, WAKE_TIMEOUT } from './api.js';
import { openAuthSheet } from './account-ui.js';
import { h } from './ui.js';
import { icon } from './icons.js';

mountShell();
const root = document.getElementById('archive');
const endpoint = '/api/fp/archive';
const number = n => String(n).padStart(2, '0');

let active = true;
let view = null;

function clearView() {
  root.replaceChildren();
  if (!view) return;
  view.controller?.abort();
  for (const url of view.covers.values()) URL.revokeObjectURL(url);
  view = null;
}

function current(v) {
  return v === view && v.token === session.getToken();
}

function notice(message, action, handler) {
  clearView();
  root.append(h('section', { class: 'ar-notice' },
    icon('lock'), h('h1', {}, 'Archives'),
    h('p', { role: 'status' }, message),
    action && h('button', { class: 'ar-action', type: 'button', onclick: handler }, action),
    h('a', { href: './' }, 'Back to games')));
}

function denied(status) {
  if (status === 401) {
    notice('Log in with an admin account to continue.', 'Log in', () => openAuthSheet());
  } else {
    notice('Only admins can open the archives.');
  }
}

// Each server-authorized collection owns its requests and temporary image URLs.
// Neither account details in local storage nor an earlier response can grant access.
async function load() {
  if (!active) return;
  const token = session.getToken();
  if (!token) return denied(401);
  notice('Checking access…');
  const v = view = { token, controller: null, covers: new Map() };
  try {
    const { ok, games } = await call(endpoint, { auth: true, timeout: WAKE_TIMEOUT });
    if (!current(v)) return;
    if (!ok || !Array.isArray(games)) throw new Error();
    if (!games.length) return notice('There are no archived games yet.');
    collection(v, games);
  } catch (error) {
    if (!current(v)) return;
    if (error.status === 401 || error.status === 403) return denied(error.status);
    notice('Couldn’t load the archives. Check your connection and try again.', 'Retry', load);
  }
}

async function cover(v, game, frame) {
  const { id } = game;
  v.controller?.abort();
  const controller = v.controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), WAKE_TIMEOUT);
  try {
    if (!v.covers.has(id)) {
      const response = await fetch(apiBase() + endpoint + '/cover/' + encodeURIComponent(id), {
        headers: { Authorization: 'Bearer ' + v.token },
        signal: controller.signal, cache: 'no-store', redirect: 'error',
      });
      if (!current(v)) return;
      if (response.status === 401 || response.status === 403) return denied(response.status);
      if (!response.ok) return;
      const blob = await response.blob();
      if (!current(v) || !frame.isConnected) return;
      v.covers.set(id, URL.createObjectURL(blob));
    }
    const img = h('img', { alt: '', decoding: 'async' });
    img.onload = () => img.classList.add('ready');
    img.onerror = () => img.remove();
    img.src = v.covers.get(id);
    frame.append(img);
  } catch { /* Leave the decorative fallback in place. Play is still available. */ }
  finally {
    clearTimeout(timer);
    if (v.controller === controller) v.controller = null;
  }
}

async function launch(v, game, play, error) {
  if (!current(v) || play.disabled) return;
  play.disabled = true;
  play.textContent = 'Opening…';
  error.textContent = '';
  try {
    const { ok, ticket } = await call(endpoint + '/launch', {
      auth: true, body: { id: game.id }, timeout: WAKE_TIMEOUT,
    });
    if (!current(v) || !play.isConnected) return;
    if (!ok || typeof ticket !== 'string' || !ticket) throw new Error();
    const form = h('form', { method: 'post', target: '_top', action: apiBase() + '/archive/open', hidden: true },
      h('input', { type: 'hidden', name: 'ticket', value: ticket }));
    document.body.append(form);
    try { form.submit(); } finally { form.remove(); }
  } catch (e) {
    if (!current(v)) return;
    if (e.status === 401 || e.status === 403) return denied(e.status);
    if (!play.isConnected) return;
    error.textContent = 'Couldn’t open this game. Please try again.';
  } finally {
    play.disabled = false;
    play.replaceChildren(icon('play'), 'Play');
  }
}

function collection(v, games) {
  const title = h('h1', {}, 'Archives');
  const count = h('span', { class: 'ar-count', 'aria-hidden': 'true' });
  const list = h('div', { class: 'ar-list', role: 'radiogroup', 'aria-label': 'Archived games' });
  const details = h('div', { class: 'ar-details' });
  const error = h('p', { class: 'ar-error', role: 'alert' });
  const panel = h('section', { class: 'ar-panel', 'aria-labelledby': 'ar-title' }, details, error);
  const buttons = games.map((game, i) => {
    const button = h('button', {
      type: 'button', role: 'radio', class: 'ar-game',
      onclick: () => select(i),
      onkeydown: e => {
        if (e.altKey || e.metaKey || e.ctrlKey) return;
        const next = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1,
          ArrowLeft: i - 1, Home: 0, End: games.length - 1 }[e.key];
        if (next == null) return;
        e.preventDefault();
        const index = (next + games.length) % games.length;
        select(index);
        buttons[index].focus();
      },
    }, h('span', { class: 'ar-index', 'aria-hidden': 'true' }, number(i + 1)),
    h('span', {}, game.title), icon('chevR'));
    // Bend the column toward the poster, keeping the hit targets level.
    const pos = (i * 2 / Math.max(1, games.length - 1)) - 1;
    button.style.setProperty('--bend', (1 - pos * pos) * 9 + '%');
    return button;
  });
  list.append(...buttons);
  root.replaceChildren(
    h('div', { class: 'ar-head' }, h('div', {},
      h('div', { class: 'ar-label' }, icon('lock'), 'Admin only'), title), count),
    h('div', { class: 'ar-layout' }, list, panel));

  let selected = -1;
  function select(index) {
    if (selected === index || !current(v)) return;
    selected = index;
    const game = games[index];
    buttons.forEach((button, i) => {
      button.tabIndex = i === index ? 0 : -1;
      button.setAttribute('aria-checked', String(i === index));
    });
    count.replaceChildren(h('strong', {}, number(index + 1)), ' / ', number(games.length));
    const frame = h('div', { class: 'ar-cover' }, icon('games'));
    if (/^#[0-9a-f]{6}$/i.test(game.accent)) frame.style.setProperty('--poster', game.accent);
    details.replaceChildren(frame, h('div', { class: 'ar-copy' },
      h('div', { class: 'ar-tags' }, (game.tags || []).join('  ·  ')),
      h('h2', { id: 'ar-title' }, game.title), h('p', {}, game.tagline)));
    error.textContent = '';
    const play = h('button', {
      type: 'button', class: 'ar-action', 'data-sfx': 'play', 'aria-label': 'Play ' + game.title,
      onclick: () => launch(v, game, play, error),
    }, icon('play'), 'Play');
    panel.replaceChildren(details, play, error);
    cover(v, game, frame);
  }
  select(0);
}

function start() {
  active = true;
  if (!session.getToken()) return denied(401);
  notice('Checking access…');
  // resume emits a change on success. A sleeping server can time out without emitting.
  session.resume().then(() => { if (active && !view && session.getToken()) load(); });
}

session.onChange(load);
window.addEventListener('storage', e => {
  if (view && (e.key === null || e.key === 'fp.token') && !current(view)) load();
});
window.addEventListener('pagehide', () => { active = false; clearView(); });
window.addEventListener('pageshow', e => { if (e.persisted) start(); });
start();
