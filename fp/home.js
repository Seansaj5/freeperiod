// Game launcher. The backdrop follows the selected game, with direct launch links in the shelf.
import * as session from './session.js';
import { getMeta, toggleFav, pullMerge, flush } from './meta.js';
import { syncAll } from './saves.js';
import { watchStatus, resolveGame } from './status.js';
import { h, openSheet } from './ui.js';
import { icon } from './icons.js';
import { startAmbient } from './ambient.js';
import { mountShell } from './shell.js';
import { startTrophies, refresh as refreshTrophies, metaSettled } from './trophy-data.js';
import { mountSuggest } from './suggest.js?v=pitch1';
import { openPitch } from './pitch.js?v=pitch1';
import { checkin, showPending } from './streak.js';
import { mountFriendsNow } from './chat/activity.js';
import { setLauncherSection } from './theme-sheet.js';
import { readHome, homeOptions, openingGame, mountSunset } from './launcher/preferences.js?v=pf2';
import { mountLauncher } from './launcher/index.js?v=dust3';
import { libraryGames, shelfSelection } from './library.js?v=dust1';

const games = (window.GAMES || []).map(resolveGame);
const $ = (id) => document.getElementById(id);
const search = $('q');
const playLink = game => 'play.html?g=' + encodeURIComponent(game.id);
const genre = game => game.tags.filter(tag => !['3D', 'Multiplayer'].includes(tag)).join(' · ');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const effects = () => motion.matches && document.documentElement.dataset.fx !== 'off';
const live = new Map();
const sky = $('home-sky').content.firstElementChild;
let ambient;
let scope = 'All games', shown = [], active; // null means the player chose the background

function openPreview(game) {
  const video = h('video', { class: 'game-film', poster: game.thumb, controls: true, playsinline: true,
    loop: true, muted: true, 'aria-label': game.title + ' gameplay' },
    game.preview && h('source', { src: game.preview, type: 'video/webm' }),
    game.previewMp4 && h('source', { src: game.previewMp4, type: 'video/mp4' }));
  const instructions = h('div', { class: 'commands' }, game.controls.split(' · ').map(text => h('span', { text })));
  const slot = h('div', { class: 'preview-controls' }, instructions);
  let dispose;
  const sheet = openSheet({ title: game.title, onClose: () => {
    video.pause();
    motion.removeEventListener('change', updateControls);
    observer.disconnect();
    dispose?.();
  } });
  sheet.el.classList.add('preview-sheet');
  sheet.body.append(video,
    h('h3', { text: 'How to play' }),
    slot,
    h('a', { class: 'game-go', href: playLink(game) }, icon('play'), 'Play now'));
  video.muted = true;
  if (effects()) video.play().catch(() => {}); // native controls remain available

  // Keep the text guide in place when decorative effects are off or the bundle is unavailable.
  function updateControls() {
    if (!effects()) {
      dispose?.();
      dispose = null;
      slot.replaceChildren(instructions);
      return;
    }
    import('./preview-practice.js?v=2').then(({ mountPractice }) => {
      if (slot.isConnected && effects() && !dispose) dispose = mountPractice(slot, game.id);
    }).catch(() => {});
  }
  const observer = new MutationObserver(updateControls);
  if (['close-call', 'nova-party', 'brawl-period'].includes(game.id)) {
    motion.addEventListener('change', updateControls);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-fx'] });
    updateControls();
  }
}

// Build a wide composition with the very same pixel sprites as the game.
async function drawParty(scene) {
  const { drawNova, drawAstro, makePlanet } = await import('../games/nova-party/js/pix.js');
  if (!scene.isConnected) return;
  const sky = h('canvas', { class: 'stardust', width: 500, height: 220 });
  const ctx = sky.getContext('2d');
  let seed = 32;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 510; i++) {
    const x = Math.floor(random() * 500), y = Math.floor(random() * 220);
    ctx.fillStyle = ['#cfbfff', '#fff', '#84c3ff', '#ffc090'][i % 4];
    ctx.globalAlpha = .22 + random() * .78;
    if (i % 17 === 0) {
      ctx.fillRect(x - 1, y, 3, 1);
      ctx.fillRect(x, y - 1, 1, 3);
    } else ctx.fillRect(x, y, 1, 1);
  }
  const nova = h('canvas', { class: 'nova' });
  drawNova(nova);
  const planet = makePlanet(27, ['#483172', '#9c488d', '#ee75a7', '#ffafa3', '#ffdfb8'], { bands: 20, ring: ['#e7a97f', '#ffe2cb'] });
  planet.className = 'planet';
  const moon = makePlanet(16, ['#212965', '#4f50c8', '#627ee7', '#85bdf2', '#abcfff'], { craters: 8 });
  moon.className = 'moon';
  const astronauts = [6, 0, 4, 3].map((color, i) => drawAstro(h('canvas', { class: 'pilot pilot-' + i }),
    { c: color, top: [2, 1, 4, 0][i] }, 'idle', i === 3));
  scene.append(sky, h('div', { class: 'orbit' }, planet, moon, ...astronauts, nova));
}

function sceneFor(game) {
  if (game.id === 'paper-flight') {
    const scene = h('div', { class: 'flight-art' });
    ambient = mountSunset(scene);
    scene.append(h('img', { src: 'assets/paper-flight-glide.png', alt: '', width: 360, height: 160 }));
    return scene;
  }
  if (game.id === 'nova-party') {
    const scene = h('div', { class: 'party-art' });
    drawParty(scene).catch(() => { scene.style.backgroundImage = 'url("' + game.thumb + '")'; });
    return scene;
  }
  const img = h('img', { class: 'poster-art', alt: '', src: game.hero || game.thumb, fetchpriority: 'high' });
  if (game.hero) img.addEventListener('error', () => {
    img.parentElement?.querySelector('.poster-fx')?.remove();
    img.src = game.thumb;
  }, { once: true });
  const overlay = { 'close-call': 'race-lights', 'brawl-period': 'castle-storm', 'dust-run': 'sea-breeze' }[game.id];
  if (!game.hero || !overlay) return img;
  const fx = h('div', { class: 'poster-fx ' + overlay });
  if (game.id === 'dust-run') {
    // Sunlight catches the waves on either side of the horse.
    for (let i = 0; i < 10; i++) {
      const x = i < 8 ? 33 + i * 3.6 : 86 + (i - 8) * 1.8;
      const y = 50.3 + (i * 2.4) % 4.3;
      fx.append(h('i', { style: `left:${x}%; top:${y}%; animation-delay:-${i * .61}s` }));
    }
  } else if (game.id === 'close-call') {
    fx.append(h('i', { class: 'road-streak' }), h('i', { class: 'road-streak' }));
  } else {
    // Stagger the rain so the first frame already has drops in flight.
    for (let i = 0; i < 18; i++) {
      fx.append(h('i', { class: 'rain-drop',
        style: `left:${14 + i * 5}%; animation-delay:-${(i * 37) % 97 / 50}s` }));
    }
  }
  return h('div', { class: 'poster-frame' }, h('div', { class: 'poster-shot' }, img, fx));
}

function gameTitle(game) {
  const title = h('h1', { class: 'game-title', 'aria-label': game.title });
  if (['close-call', 'paper-flight', 'dust-run'].includes(game.id)) {
    const src = game.id === 'close-call' ? 'assets/close-call-title.svg' : 'assets/' + game.id + '-title.png';
    const mark = h('img', { alt: game.title, src });
    mark.addEventListener('error', () => { title.textContent = game.title; });
    title.append(mark);
  } else if (game.id === 'nova-party') {
    title.classList.add('pixel-title');
    title.append(h('span', { text: 'NOVA' }), ' ', h('span', { text: 'PARTY' }));
  } else if (game.id === 'brawl-period') {
    title.classList.add('pixel-title', 'brawl-title');
    title.append(h('span', { text: 'BRAWL' }), ' ', h('span', { text: 'PERIOD' }));
  } else title.textContent = game.title;
  return title;
}

function paintActivity() {
  if (!active) return;
  const current = $('playing');
  const status = live.get(active.id);
  current.hidden = !status;
  current.textContent = status || '';
}

function paintFavorite() {
  const fav = $('favorite');
  if (!fav || !active) return;
  const on = getMeta().favs.includes(active.id);
  fav.setAttribute('aria-pressed', String(on));
  fav.title = on ? 'Remove from favorites' : 'Add to favorites';
}

function togetherButton() {
  return h('button', { type: 'button', class: 'game-together', 'aria-haspopup': 'dialog', title: 'Host or join a room',
    onclick: showRooms }, icon('users'), 'Play together');
}

function select(game, refresh = false) {
  for (const choice of $('grid').querySelectorAll('[data-choice]')) {
    const selected = choice.dataset.choice === game?.id;
    choice.setAttribute('aria-pressed', String(selected));
    choice.title = selected ? 'Return to background' : 'Show ' + choice.querySelector('strong').textContent;
  }
  if (game === active && !refresh) return;
  active = game;
  const spotlight = $('spotlight');
  ambient?.stop();
  ambient = null;
  sky.remove();
  delete spotlight.dataset.backdrop;
  spotlight.setAttribute('aria-label', game ? 'Featured game' : 'Free Period');
  $('mast').hidden = !!game;
  $('feature').inert = !game;
  if (!game) {
    delete spotlight.dataset.game;
    $('scene').replaceChildren();
    if (readHome(games).backdrop === 'sunset') {
      spotlight.dataset.backdrop = 'sunset';
      ambient = mountSunset($('scene'));
      return;
    }
    // The shell checks for a permanent sky on its first frame. Mount ours only on demand.
    requestAnimationFrame(() => {
      if (active || sky.isConnected || spotlight.dataset.backdrop) return;
      document.body.prepend(sky);
      ambient = startAmbient({ parent: sky });
    });
    return;
  }
  spotlight.dataset.game = game.id;
  $('scene').replaceChildren(sceneFor(game));
  const favorite = h('button', { type: 'button', id: 'favorite', class: 'game-fav', 'aria-label': 'Favorite ' + game.title,
    onclick: () => { toggleFav(game.id); refreshMeta(); } }, icon('star'));
  const facts = h('div', { class: 'game-facts' },
    h('span', {}, icon(game.id === 'close-call' ? 'car' : 'sparkle'), genre(game)),
    game.tags.includes('Multiplayer') && h('span', {}, icon('users'), 'Multiplayer'),
    h('span', { id: 'playing', hidden: true }));
  const actions = h('div', { class: 'launch-actions' },
    h('a', { class: 'game-go', href: playLink(game) }, icon('play'),
      h('span', {}, 'Play', h('span', { class: 'play-now' }, ' now'), h('span', { class: 'sr-only' }, ' ' + game.title))),
    game.joins && togetherButton(),
    (game.preview || game.previewMp4) && h('button', { type: 'button', class: 'game-more', 'aria-haspopup': 'dialog',
      onclick: () => openPreview(game) }, icon('eye'), 'Preview'));
  $('feature').replaceChildren(h('div', { class: 'feature-copy' }, gameTitle(game), facts,
    h('p', { class: 'game-description', text: game.tagline }), actions, favorite));
  paintFavorite();
  paintActivity();
}

function tile(game) {
  const pick = h('button', { class: 'choose-game', type: 'button', dataset: { choice: game.id },
    'aria-controls': 'spotlight',
    onclick: () => {
      select(game === active ? null : game);
      const target = active && matchMedia('(max-width: 620px)').matches ? $('spotlight') : $('feature');
      if (target.getBoundingClientRect().top < 0) window.scrollTo({ top: 0, behavior: effects() ? 'smooth' : 'auto' });
    } },
    h('span', { class: 'sr-only' }, 'Show '),
    h('img', { src: game.thumb, alt: '', width: 160, height: 90 }),
    h('span', { class: 'tile-copy' }, h('strong', { text: game.title }), h('span', { text: genre(game) })));
  return h('article', { class: 'shelf-game', dataset: { id: game.id } }, pick,
    h('a', { class: 'quick-play', href: playLink(game), title: 'Play ' + game.title, 'aria-label': 'Launch ' + game.title }, icon('play')));
}

const tabs = ['All games', 'Favorites', 'Recent'].map((label, i) => h('button', {
  type: 'button', class: 'shelf-filter', 'aria-pressed': String(!i),
  onclick: () => {
    scope = label;
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.textContent === scope));
    render({ first: true });
  },
}, i ? icon(i === 1 ? 'star' : 'clock') : null, label));

function render({ first = false, opening = false } = {}) {
  const query = search.value.trim();
  shown = libraryGames(games, getMeta(), scope, query);
  $('count').textContent = shown.length + (shown.length === 1 ? ' game' : ' games');
  $('grid').replaceChildren(...shown.map(tile));
  $('empty').hidden = !!shown.length;
  if (!shown.length) {
    const text = query ? 'No matches for “' + query + '”.' : scope === 'Recent' ? 'Games you play will appear here.' : 'Star a game to add it to your favorites.';
    $('empty').replaceChildren(h('span', { text }), h('button', { type: 'button', text: 'Show all games', onclick: () => {
      search.value = ''; tabs[0].click(); tabs[0].focus();
    } }));
  }
  select(opening ? openingGame(games, readHome(games).start, {
    query, shown, explicit: new URLSearchParams(location.search).get('g'),
  }) : shelfSelection(shown, active, { first }));
}

function refreshMeta() {
  refreshTrophies();
  paintFavorite();
  if (scope !== 'All games') render();
}

search.addEventListener('input', () => render());
search.addEventListener('keydown', e => {
  if (e.key === 'Enter' && shown.length) location.href = playLink(active || shown[0]);
  if (e.key === 'Escape') { search.value = ''; render(); search.blur(); }
});
// Handle a completed click only. A menu can close on pointerdown before the click arrives.
let closingMenu = false;
addEventListener('pointerdown', () => {
  closingMenu = !!document.querySelector('.fp-backdrop,.fp-me,dialog[open]');
}, { capture: true, passive: true });
document.addEventListener('click', e => {
  if (!active || closingMenu || e.defaultPrevented || getSelection()?.isCollapsed === false) return;
  if (e.target.matches('body, main, .top, .top-in, .spotlight, .stage, .collection, .shelf-tools, .shelf-tabs, .shelf, .arcade-footer') ||
      e.target.closest('#scene')) select(null);
});

addEventListener('keydown', e => {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || document.querySelector('.fp-backdrop,.fp-me,dialog[open]')) return;
  if (e.key === '/') { e.preventDefault(); search.focus(); return; }
  if (e.key === 'Escape' && active) {
    if ($('feature').contains(document.activeElement)) {
      ($('grid').querySelector('[aria-pressed="true"]') || tabs[0]).focus({ preventScroll: true });
    }
    select(null);
    return;
  }
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key) || !shown.length) return;
  e.preventDefault();
  select(shelfSelection(shown, active, { step: e.key === 'ArrowLeft' ? -1 : 1 }));
  if (e.target.closest('#grid')) $('grid').querySelector('[aria-pressed="true"]').focus();
});

const suggest = h('div');
$('suggest-game').prepend(icon('sparkle'));
$('suggest-game').addEventListener('click', openPitch);
mountSuggest(suggest, openPitch);
$('feedback').addEventListener('click', () => {
  const sheet = openSheet({ title: 'Send feedback' });
  sheet.el.classList.add('feedback-sheet');
  sheet.body.append(suggest);
});

// Keep favorites, recent games, daily check-ins and cloud saves in sync across accounts.
let syncedToken = null;
function syncAccount() {
  const token = session.getToken();
  if (!token) { syncedToken = null; return; }
  if (token === syncedToken) return;
  syncedToken = token;
  syncAll(window.GAMES || []).catch(() => {});
  pullMerge().then(() => { refreshMeta(); metaSettled(); }, metaSettled);
  checkin().then(showPending);
}
session.onChange(() => { syncAccount(); refreshMeta(); });
addEventListener('storage', e => { if (e.key === 'fp.meta') refreshMeta(); });
addEventListener('pagehide', () => flush({ keepalive: true }));
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkin(); });

const showRooms = mountLauncher({ games, getActive: () => active });
$('mast').append(togetherButton());
setLauncherSection(() => homeOptions(games, game => {
  if (!game || shown.includes(game)) select(game, !game);
}));
mountShell({ search: 'home' });
mountFriendsNow($('friends-now'), { games });
startTrophies({ sync: false });
$('chips').replaceChildren(...tabs);
search.value = (new URLSearchParams(location.search).get('q') || '').slice(0, 60);
render({ opening: true });
for (const game of games) if (game.status) watchStatus(game, status => {
  live.set(game.id, status?.state === 'online' && status.players > 0 ? status.players + ' playing' : '');
  if (game === active) paintActivity();
});
syncAccount();
session.resume();
