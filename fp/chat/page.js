// Messages page entry (chat.html): header account chip + the chat app.
// chat.html?c=<channel id>&m=<message id> or ?dm=<dm id> opens that conversation (links from the owner Inbox's Reports).
import * as session from '../session.js';
import { mountAccount } from '../account-ui.js';
import { mountChatApp } from './app.js';
import { trackKeyboard } from '../viewport.js';
import { h, openSheet } from '../ui.js';
import { getEffects, getTheme, onPrefs } from '../theme.js';
import * as store from '../store.js';
import { icon } from './views/common.js';
import { chatState, me, onChatState } from './client.js';
import { BANNERS } from './profile-art.js';

trackKeyboard(); // phones: the page shrinks to what the on-screen keyboard leaves, so the message box stays in view
mountAccount(document.getElementById('account'));
const root = document.getElementById('chat');
const ribbon = h('div', { class: 'cx-ribbons', 'aria-hidden': 'true' });
const app = mountChatApp(root, { ribbon });
mountRibbon();
mountAppearance();
session.resume();

const q = new URLSearchParams(location.search);
const num = (v) => (/^\d{1,18}$/.test(v || '') ? Number(v) : null);
if (num(q.get('c')) != null) app.open({ channel: num(q.get('c')), message: num(q.get('m')) ?? undefined });
else if (/^[0-9a-f-]{36}$/i.test(q.get('dm') || '')) app.open({ dm: q.get('dm') });
// The owner Inbox (opened on this page) asks to show a reported message.
addEventListener('fp:chat-open', (e) => { if (e.detail) app.open(e.detail); });

// One canvas travels from the guest banner to the server header. Pause it whenever that
// header is out of view (DMs, a narrow layout or a different theme). createRibbons
// handles reduced motion, loss of WebGL and background tabs.
function mountRibbon() {
  let visible = false, effect = null, starting = false;
  const enabled = () => visible && getEffects() && getTheme() === 'neon';
  async function refresh() {
    if (!enabled()) {
      effect?.destroy();
      effect = null;
    } else if (!effect && !starting) {
      starting = true;
      try {
        const { createRibbons } = await import('../interference-ribbons.js');
        if (enabled() && ribbon.isConnected) effect = createRibbons(ribbon);
      } catch { /* the static color wash stays in place */ }
      finally { starting = false; }
    }
  }
  if (typeof IntersectionObserver !== 'function') return;
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; refresh(); }).observe(ribbon);
  onPrefs(refresh);
}

function mountAppearance() {
  const button = h('button', { type: 'button', class: 'cx-look-btn', title: 'Chat appearance',
    'aria-label': 'Chat appearance', 'aria-haspopup': 'dialog', onclick: open }, icon('palette'), h('span', { text: 'Appearance' }));
  document.querySelector('.cx-top-link').before(button);
  const wallpapers = [{ id: 'none', label: 'Plain' }, ...BANNERS];
  let key, density, wallpaper, sheet;
  function sync() {
    const id = chatState() === 'ready' && me()?.id;
    const next = 'fp.chat.appearance.' + (id || 'guest');
    if (key === next) return;
    sheet?.close();
    key = next;
    const prefs = store.json(key, {});
    density = prefs.density === 'compact' ? 'compact' : 'comfortable';
    wallpaper = wallpapers.find(w => w.id === prefs.wallpaper) || wallpapers[0];
    paint();
  }
  function paint() {
    root.dataset.density = density;
    // Only use artwork from the local catalog. No URLs from storage.
    if (wallpaper.src) root.style.setProperty('--cx-wallpaper', 'url("' + wallpaper.src + '")');
    else root.style.removeProperty('--cx-wallpaper');
  }
  function open() {
    sheet = openSheet({ title: 'Chat appearance', onClose: () => { sheet = null; } });
    sheet.el.classList.add('cx-sheet', 'cx-look');
    const group = (name, items) => h('fieldset', {}, h('legend', { text: name }), ...items);
    const densityOptions = ['comfortable', 'compact'].map(mode => h('button', {
      type: 'button', class: 'cx-spacing', 'aria-pressed': String(mode === density), onclick: () => {
        if (mode === density) return;
        // When changing spacing partway up a thread, keep the same message in view.
        const feed = root.querySelector('.cx-feed');
        const top = feed.getBoundingClientRect().top;
        const atEnd = feed.scrollHeight - feed.clientHeight - feed.scrollTop < 5;
        const row = !atEnd && [...feed.querySelectorAll('.cx-msg')].find(m => m.getBoundingClientRect().bottom > top);
        const before = row && row.getBoundingClientRect().top;
        density = mode;
        apply();
        if (atEnd) feed.scrollTop = feed.scrollHeight;
        else if (row) feed.scrollTop += row.getBoundingClientRect().top - before;
      },
    }, icon('check'), mode === 'compact' ? 'Compact' : 'Comfortable'));
    const tiles = wallpapers.map(w => {
      const swatch = h('span', { class: 'cx-wall-preview' }, icon('check'));
      if (w.src) swatch.style.backgroundImage = 'url("' + w.src + '")';
      return h('button', { type: 'button', class: 'cx-wallpaper', 'aria-pressed': String(w === wallpaper),
        onclick: () => { wallpaper = w; apply(); } }, swatch, w.label);
    });
    const note = h('p', { class: 'cx-look-note', role: 'status', text: 'These settings apply only on this device.' });
    function apply() {
      paint();
      densityOptions[0].setAttribute('aria-pressed', String(density === 'comfortable'));
      densityOptions[1].setAttribute('aria-pressed', String(density === 'compact'));
      tiles.forEach((tile, i) => tile.setAttribute('aria-pressed', String(wallpapers[i] === wallpaper)));
      if (!store.setJson(key, { density, wallpaper: wallpaper.id })) note.textContent = 'Storage is blocked. These settings will last until you reload.';
    }
    sheet.body.append(group('Message spacing', densityOptions), group('Wallpaper', tiles));
    sheet.el.append(h('div', { class: 'cx-look-foot' },
      note, h('button', { type: 'button', class: 'cx-btn', text: 'Done', onclick: sheet.close })));
  }
  sync();
  onChatState(sync);
}
