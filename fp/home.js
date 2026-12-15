// Free Period library, favorites, gameplay previews and player panels.
import * as session from './session.js';
import { getMeta, toggleFav, pullMerge } from './meta.js';
import { syncAll } from './saves.js';
import { watchStatus, resolveGame } from './status.js';
import { h, fmtTime } from './ui.js';
import { icon } from './icons.js';
import { openAuthSheet } from './account-ui.js';
import { mountShell } from './shell.js';
import { mountTicker } from './ticker.js';
import { mountWhatsNew } from './whatsnew-ui.js';
import { startTrophies, mountTrophyTeaser, refresh as refreshTrophies, metaSettled } from './trophy-data.js';
import { mountSuggest } from './suggest.js';
import { mountStreakCard, onStreak, peekStreak } from './streak.js';
import { mountFriendsNow } from './chat/activity.js';
import { mountTopPlayers } from './top-players.js';
import { pickInView } from './previews.js';

const GAMES = (window.GAMES || []).map(resolveGame);
const $ = (id) => document.getElementById(id);
const mq = (q) => (typeof matchMedia === 'function' ? matchMedia(q) : { matches: false });
const reduced = mq('(prefers-reduced-motion: reduce)');
const noHover = mq('(hover: none)');
const playLink = g => 'play.html?g=' + encodeURIComponent(g.id);
const accentOf = g => /^#[0-9a-f]{6}$/i.test(g.accent) ? g.accent : '#b6a1ff';

// An <img> that quietly hides itself (or tries a fallback) instead of showing a broken-image icon.
function picture(src, fallback, props) {
  const img = h('img', { alt: '', decoding: 'async', ...props, src });
  img.addEventListener('error', () => {
    if (fallback && img.getAttribute('src') !== fallback) img.src = fallback;
    else img.classList.add('broken');
  });
  return img;
}

// ---------- live status ----------
const live = new Map(); // game id -> latest status from watchStatus
function statusView(g, st) {
  if (st?.state === 'online' && st.players > 0) return { k: 'on', text: st.players + ' playing' };
  return { k: 'solo', text: g.tags.filter(t => t !== '3D' && t !== 'Multiplayer').join(' · ') };
}
function paintPill(el, g) {
  const v = statusView(g, live.get(g.id));
  for (const k of ['on', 'solo', 'check', 'wake']) el.classList.toggle('is-' + k, v.k === k);
  el.replaceChildren(h('i', { class: 'dot', 'aria-hidden': 'true' }), h('span', { text: v.text }));
}
function pill(g, cls) {
  const el = h('span', { class: 'live' + (cls ? ' ' + cls : ''), dataset: { live: g.id } });
  paintPill(el, g);
  return el;
}
let ticker = null;
function onStatus(g, st) {
  live.set(g.id, st);
  if (ticker && st) ticker.setStatus(g.id, st);
  document.querySelectorAll('[data-live]').forEach((el) => { if (el.dataset.live === g.id) paintPill(el, g); });
  document.querySelectorAll('[data-wakehint]').forEach((el) => {
    if (el.dataset.wakehint === g.id) el.hidden = !!(st && st.state === 'online');
  });
}

// ---------- favorites + play time (painted in place, so the page never re-renders under the pointer) ----------
function favButton(g, cls) {
  const b = h('button', { type: 'button', class: 'fav' + (cls ? ' ' + cls : ''), dataset: { fav: g.id }, 'aria-label': 'Favorite ' + g.title }, icon('star'));
  b.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const on = toggleFav(g.id);
    b.classList.remove('pop');
    if (on) { void b.offsetWidth; b.classList.add('pop'); }
    refreshMeta();
  });
  return b;
}
function playedTag(g) { return h('span', { class: 'played', dataset: { played: g.id } }, icon('clock'), h('span')); }
function paintMeta() {
  const m = getMeta();
  document.querySelectorAll('[data-fav]').forEach((b) => {
    const on = m.favs.includes(b.dataset.fav);
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.title = on ? 'In your favorites' : 'Add to favorites';
  });
  document.querySelectorAll('[data-played]').forEach((el) => {
    const secs = m.play[el.dataset.played] || 0;
    el.hidden = !(secs >= 60);
    el.lastChild.textContent = fmtTime(secs) + ' played';
  });
}
function refreshMeta() {
  refreshTrophies();
  paintMeta();
  if (tag === 'Favorites') renderGrid();
}

let tag = 'All';
const searchBox = $('q');
function renderChips() {
  $('chips').replaceChildren(...['All', 'Favorites'].map(t => h('button', {
    type: 'button', class: 'scope', 'aria-pressed': String(t === tag),
    onclick() {
      tag = t;
      for (const button of $('chips').children) button.setAttribute('aria-pressed', String(button === this));
      renderGrid();
    },
  }, t === 'Favorites' ? icon('star') : null, t === 'All' ? 'All games' : t)));
}

function card(g) {
  const thumb = h('div', { class: 'thumb' },
    picture(g.thumb, null, { class: 'poster', fetchpriority:'high' }),
    g.id === 'close-call' ? h('div', { class: 'racing-type', 'aria-hidden':'true' }, 'Close', h('b', {}, 'Call')) : null,
    favButton(g),
    h('a', { class:'thumb-go', href:playLink(g), tabindex:'-1', 'aria-hidden':'true' }));
  const el = h('article', { class:'card', style:'--accent:' + accentOf(g), dataset:{ id:g.id } },
    thumb,
    h('div', { class:'card-body' },
      h('div', { class:'game-copy' },
        h('div', { class:'game-info' }, pill(g), playedTag(g)),
        h('h3', {}, h('a', { class:'stretch', href:playLink(g), 'aria-label':'Play ' + g.title, text:g.title })),
        h('p', { text:g.tagline })),
      h('span', { class:'launch-game', 'aria-hidden':'true' }, icon('play'), 'Play')));
  if (g.preview || g.previewMp4) autoPreview(el, g.id, wirePreview(el, thumb, g));
  return el;
}

function renderGrid() {
  const q = searchBox.value.trim().toLowerCase();
  const { favs, recent } = getMeta();
  const list = GAMES.filter(g => (tag !== 'Favorites' || favs.includes(g.id)) &&
    (!q || [g.title, g.tagline, ...g.tags].join(' ').toLowerCase().includes(q)));
  for (const video of $('grid').querySelectorAll('video')) video.pause();
  $('grid').replaceChildren(...list.map(card));
  const last = list.filter(g => recent[g.id]).sort((a, b) => recent[b.id] - recent[a.id])[0];
  if (last) $('grid').querySelector('[data-id="' + last.id + '"] .launch-game').lastChild.textContent = 'Play again';
  $('empty').hidden = !!list.length;
  $('empty').textContent = q ? 'No matching games. Try another search.' : 'Star a game to keep it here.';
  $('count').textContent = list.length + (list.length === 1 ? ' game' : ' games');
  paintMeta();
}

// The card's preview video: <source> webm (Chrome, Firefox) then mp4 (Safari, iPhones). Returns { play, pause } so the phone
// picker below can drive it; the hover/focus wiring is for mice and keyboards.
function wirePreview(el, thumb, g) {
  let timer = null, video = null, wanted = false;
  const allowed = () => !reduced.matches && document.documentElement.dataset.fx !== 'off' && !el.dataset.nopreview;
  function ensure() {
    if (video) return video;
    video = h('video', { class: 'preview', muted: true, loop: true, playsinline: true, preload: 'none', disablepictureinpicture: true, 'aria-hidden': 'true', tabindex: '-1' });
    video.muted = true;
    video.addEventListener('playing', () => thumb.classList.add('previewing'));
    const fail = () => { // no file or no playable format: never try again, the poster stays
      el.dataset.nopreview = '1';
      thumb.classList.remove('previewing');
      if (video) video.remove();
      video = null;
    };
    const srcs = [[g.preview, 'video/webm'], [g.previewMp4, 'video/mp4']].filter(([u]) => u);
    srcs.forEach(([src, type], i) => {
      const so = h('source', { src, type });
      if (i === srcs.length - 1) so.addEventListener('error', fail, { once: true }); // only the last source failing means none played
      video.append(so);
    });
    // A webm that loads but fails to decode (Chrome does this now and then when several previews start one after another)
    // gets one more try as the mp4 before the card gives up; the mp4 failing too leaves the poster for good.
    let retried = false;
    video.addEventListener('error', () => {
      const v = video;
      if (v && !retried && g.preview && g.previewMp4 && v.currentSrc && !v.currentSrc.endsWith(g.previewMp4)) {
        retried = true;
        v.replaceChildren();
        v.src = g.previewMp4;
        v.load();
        if (wanted) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
        return;
      }
      fail();
    });
    thumb.querySelector('.poster').after(video);
    return video;
  }
  function play() {
    if (!allowed() || !el.isConnected) return;
    wanted = true;
    if (video && !video.paused) return;
    const p = ensure().play();
    if (p && p.catch) p.catch(() => {});
  }
  function pause() {
    clearTimeout(timer);
    wanted = false;
    thumb.classList.remove('previewing');
    if (video) video.pause();
  }
  function hover() {
    if (noHover.matches || !allowed()) return;
    clearTimeout(timer);
    timer = setTimeout(play, 250);
  }
  el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover(); });
  // Mouse, pen and keyboard only: on a touch screen a finger lifting (pointerleave) or a scroll starting (pointercancel) must not
  // pause the card; there the phone picker below alone decides.
  el.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && !coarse.matches) pause(); });
  el.addEventListener('focusin', hover);
  el.addEventListener('focusout', (e) => { if (!coarse.matches && !el.contains(e.relatedTarget)) pause(); });
  return { play, pause };
}

// Phones: no hover, so the card most in view (at least 60% of it) plays its preview and the others pause. Not with Data
// Saver or reduced motion, and everything pauses while the tab is hidden.
const coarse = mq('(pointer: coarse)');
const ratios = new Map();       // card element -> { id, ratio, ctl }
let seen = null;
function autoPlayOk() {
  return coarse.matches && !reduced.matches && !(typeof navigator !== 'undefined' && navigator.connection && navigator.connection.saveData);
}
function pickPlaying() {
  const live = [...ratios.entries()].filter(([el]) => el.isConnected);
  for (const [el] of ratios) if (!el.isConnected) { seen && seen.unobserve(el); ratios.delete(el); }
  const want = autoPlayOk() && !document.hidden ? pickInView(live.map(([, c]) => ({ id: c.id, ratio: c.ratio }))) : null;
  for (const [, c] of live) { if (c.id === want) c.ctl.play(); else c.ctl.pause(); }
}
function autoPreview(el, id, ctl) {
  if (typeof IntersectionObserver === 'undefined' || !coarse.matches) return;
  if (!seen) {
    seen = new IntersectionObserver((entries) => {
      for (const e of entries) { const c = ratios.get(e.target); if (c) c.ratio = e.isIntersecting ? e.intersectionRatio : 0; }
      pickPlaying();
    }, { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] });
    document.addEventListener('visibilitychange', pickPlaying);
  }
  ratios.set(el, { id, ratio: 0, ctl });
  seen.observe(el);
}

// ---------- search, keys ----------
searchBox.addEventListener('input', renderGrid);
{ // another page's search box sends you here with ?q=
  const q = new URLSearchParams(location.search).get('q');
  if (q) { searchBox.value = q.slice(0, 60); requestAnimationFrame(() => document.querySelector('.games').scrollIntoView({ block: 'start' })); }
}
addEventListener('keydown', (e) => {
  const t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey && !document.querySelector('.fp-backdrop')) {
    e.preventDefault();
    searchBox.focus();
  }
  if (e.key === 'Escape' && t === searchBox) { searchBox.value = ''; renderGrid(); searchBox.blur(); }
});

// ---------- account: cloud saves + meta, once per sign-in (not on every render) ----------
let syncedToken = null;
function syncAccount() {
  const t = session.getToken();
  if (!t) { syncedToken = null; return; }
  if (t === syncedToken) return;
  syncedToken = t;
  syncAll(window.GAMES || []).catch(() => {});
  pullMerge().then(() => { refreshMeta(); metaSettled(); }, metaSettled); // trophies count this account's play time from here
}
session.onChange(() => {
  syncAccount();
  refreshMeta(); // meta belongs to an account: logout clears it, another account reads as empty until its copy arrives
});
addEventListener('storage', (e) => { if (e.key === 'fp.meta') refreshMeta(); });

// ---------- start ----------
mountShell({ search: 'home' }); // accent, account chip, Messages, clock, header, ambient background
mountFriendsNow($('friends-now'), { games: GAMES }); // "Friends playing now": hidden unless a chat friend is playing
mountSuggest($('suggest'));
mountStreakCard($('streak'), { onLogin: () => openAuthSheet('login') }); // daily check-in + the streak card
ticker = mountTicker($('ticker'), { games: GAMES });
const streakDays = () => { const v = peekStreak(); ticker.setStreak(v ? v.days : 0); };
onStreak(streakDays);
session.onChange(streakDays);
streakDays();
mountWhatsNew($('whatsnew'), { games: GAMES });
mountTrophyTeaser($('trophy-teaser'));
startTrophies({ sync: false }); // evaluates now, then as the streak, the career card and chat come in (toasts for new trophies)
renderChips();
renderGrid();
mountTopPlayers($('tops'), { games: GAMES }); // every game's top 3, linking to leaderboards.html
$('foot-count').textContent = `${GAMES.length} game${GAMES.length === 1 ? '' : 's'} and counting`;

for (const g of GAMES) if (g.status) watchStatus(g, (st) => onStatus(g, st));
// Free servers nap after ~15 idle minutes: poke the ones nothing else is checking, so they wake before Play.
GAMES.filter((g) => (g.wakes || g.wake) && !g.status)
  .forEach((g) => fetch(g.wake || g.url, { mode: 'no-cors', cache: 'no-store' }).catch(() => {}));

syncAccount();
session.resume();
