// Games-page settings are device-local. Keep them independent of account and
// appearance settings so switching themes never changes the opening game.
import { h } from '../ui.js';
import * as store from '../store.js';
import { onPrefs } from '../theme.js';

const KEY = 'fp.launcher';
let temporary;
export function readHome(games) {
  const pref = temporary || store.json(KEY, {});
  return {
    start: pref.start === 'background' || games.some(game => game.id === pref.start) ? pref.start : 'featured',
    backdrop: pref.backdrop === 'sunset' ? 'sunset' : 'theme',
  };
}

export function openingGame(games, start, { query = '', shown = games, explicit = '' } = {}) {
  if (query.trim()) return shown[0] || games[0];
  const named = games.find(game => game.id === explicit);
  if (named) return named;
  if (start === 'background') return null;
  return games.find(game => game.id === start) || games.find(game => game.featured) || games[0];
}

export function homeOptions(games, preview) {
  const pref = readHome(games);
  const start = h('select', { id: 'fp-start' },
    h('option', { value: 'featured' }, 'Featured game'),
    games.map(g => h('option', { value: g.id }, g.title)),
    h('option', { value: 'background' }, 'Background'));
  start.value = pref.start;

  const sample = h('canvas', { width: 192, height: 76, 'aria-hidden': 'true' });
  import('../flight/scenery.js').then(({ scenery }) => {
    if (sample.isConnected) scenery(sample.width, sample.height)(sample.getContext('2d'), 0);
  }).catch(() => {}); // the static sunset is also a fallback during loading
  const buttons = [['theme', 'Theme background'], ['sunset', 'Sunset skyline']].map(([id, label]) =>
    h('button', { type: 'button', 'data-backdrop': id, 'aria-pressed': String(id === pref.backdrop),
      'data-sfx': 'toggle', onclick: () => {
        pref.backdrop = id;
        buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.backdrop === id)));
        save(null);
      } },
    id === 'theme' ? h('i', { 'aria-hidden': 'true' }) : sample, h('span', {}, label)));
  const notice = h('small', { role: 'status' });
  function save(game) {
    const saved = store.setJson(KEY, pref);
    temporary = saved ? null : pref;
    notice.textContent = saved ? '' : 'Storage is blocked. Your choices apply to this visit.';
    preview(game);
  }
  start.addEventListener('change', () => {
    pref.start = start.value;
    save(openingGame(games, pref.start));
  });
  return h('section', { class: 'fp-theme-sec home-options' },
    h('div', { class: 'fp-pref' }, h('label', { for: start.id }, 'Open Games to'), start),
    h('div', { class: 'home-backdrops', role: 'group', 'aria-label': 'Background' }, buttons),
    notice);
}

// Paint a small pixel surface and pause completely off-screen. The theme sky
// and this panorama share the same stop() lifecycle as the user picks a game.
export function mountSunset(scene) {
  const canvas = h('canvas', { class: 'home-sunset', 'aria-hidden': 'true' });
  scene.append(canvas);
  const c = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let stopped = false, visible = true, timer, scenery, draw, time = 0;
  function frame() {
    clearTimeout(timer);
    if (stopped || !draw || !visible || document.hidden) return;
    draw(c, time);
    if (!reduce.matches && document.documentElement.dataset.fx === 'on') {
      timer = setTimeout(() => { time += .025; frame(); }, 80);
    }
  }
  function resize() {
    if (!scenery || stopped) return;
    const { clientWidth: w, clientHeight: h } = scene;
    if (!w || !h) return;
    const scale = Math.max(1.65, w / 680, h / 340);
    const width = Math.round(w / scale), height = Math.round(h / scale);
    if (draw && width === canvas.width && height === canvas.height) return;
    canvas.width = width;
    canvas.height = height;
    draw = scenery(width, height);
    frame();
  }
  const size = new ResizeObserver(resize);
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; frame(); });
  const unsubscribe = onPrefs(frame);
  document.addEventListener('visibilitychange', frame);
  reduce.addEventListener('change', frame);
  size.observe(scene);
  observer.observe(scene);
  import('../flight/scenery.js').then(module => {
    if (stopped || !c) return;
    scenery = module.scenery;
    resize();
  }).catch(() => {});
  return { stop() {
    stopped = true;
    clearTimeout(timer);
    size.disconnect();
    observer.disconnect();
    unsubscribe();
    document.removeEventListener('visibilitychange', frame);
    reduce.removeEventListener('change', frame);
    canvas.remove();
  } };
}
