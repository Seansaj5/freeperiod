// Collection filters only change the view. Trophy evaluation, dates and unseen counts stay in trophy-data.
import * as session from './session.js';
import { mountShell } from './shell.js';
import { startTrophies, onTrophies, clearUnseen } from './trophy-data.js';
import { progressText } from './trophies.js';
import { collection } from './trophy-collection.js';
import { h, openSheet, toast } from './ui.js';
import { icon } from './icons.js';
import { openAuthSheet } from './account-ui.js';

mountShell();
const root = document.getElementById('tp-root');
const summary = document.getElementById('case-progress');
const options = { status: 'all', category: '', sort: 'group' };
const statuses = [['all', 'All'], ['won', 'Unlocked'], ['locked', 'Locked']];
const tiers = ['gold', 'silver', 'bronze'];
const login = () => openAuthSheet('login');
let data, lastSig = '', detail = null;

function medal(t) {
  return h('span', { class: 'case-medal ' + t.tier + (t.done ? ' won' : ''), 'aria-hidden': 'true' },
    h('i', { class: 'case-ribbon' }), h('span', { class: 'case-coin' }, icon(t.icon)));
}
function bar(label, pct, total = false) {
  return h('span', { class: 'case-bar' + (total ? ' total' : ''), role: 'progressbar', 'aria-label': label,
    'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pct }, h('i', { style: 'width:' + pct + '%' }));
}
function overview(results) {
  const won = results.filter(t => t.done), total = results.length;
  const pct = total ? Math.round(won.length * 100 / total) : 0;
  summary.replaceChildren(
    h('div', { class: 'case-score' },
      h('span', {}, h('b', { text: won.length }), ' of ' + total + ' unlocked'),
      h('strong', { text: pct + '%' })),
    bar('Collection completion', pct, true),
    h('div', { class: 'case-totals' }, tiers.map(tier =>
      h('div', { class: 'case-stat' }, medal({ tier, done: true, icon: 'star' }),
        h('b', { text: won.filter(t => t.tier === tier).length }), h('span', { text: tier })))));
}

function progress(t) {
  if (t.done) {
    const date = new Date(data.record.got[t.id]);
    return h('span', { class: 'case-won' }, icon('check'), 'Unlocked',
      Number.isFinite(date.getTime()) ? h('time', { datetime: date.toISOString(), text: date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) }) : null);
  }
  if (!t.known) return h('span', { class: 'case-unknown', text: t.src === 'chat'
    ? (session.getToken() ? 'Open Messages to join' : 'Log in and open Messages')
    : (session.getToken() ? 'Waiting for streak data' : 'Log in to count your streak') });
  return h('div', { class: 'case-progress' }, bar(t.title + ' progress', t.pct), h('span', { text: progressText(t) }));
}

function openTrophy(t) {
  const sheet = openSheet({ title: t.title, onClose: () => { detail = null; } });
  detail = sheet;
  sheet.el.classList.add('case-detail');
  const requiresLogin = !session.getToken() && t.src !== 'local';
  const flight = t.group === 'Paper Flight';
  const destination = flight ? './#flight' : t.game ? 'play.html?g=' + encodeURIComponent(t.game) : t.src === 'chat' ? 'chat.html' : './';
  const action = flight || t.game ? 'Play ' + t.group : t.src === 'chat' ? 'Open Messages' : 'Browse games';
  const link = new URL('trophies.html#' + t.id, location.href).href;
  sheet.body.append(medal(t),
    h('span', { class: 'case-detail-meta', text: t.group + ' · ' + t.tier + ' · ' + (t.done ? 'unlocked' : 'locked') }),
    h('p', { text: t.desc }), progress(t),
    h('div', { class: 'case-actions' },
      h('button', { type: 'button', class: 'fp-mini', onclick: async () => {
        try { await navigator.clipboard.writeText(link); toast('Trophy link copied'); }
        catch { toast(link); }
      } }, 'Copy link'),
      requiresLogin ? h('button', { type: 'button', class: 'fp-btn', onclick: () => { sheet.close(); login(); } }, 'Log in')
        : h('a', { class: 'fp-btn', href: destination }, action, icon('arrow'))));
}

function card(t) {
  return h('article', { class: 'tro-card case-card ' + t.tier + (t.done ? ' done' : ''), id: t.id },
    medal(t),
    h('div', { class: 'case-card-text' },
      h('div', { class: 'case-meta' }, h('span', { text: t.tier }), t.done ? null : icon('lock')),
      h('h3', {}, h('button', { type: 'button', 'aria-haspopup': 'dialog', 'aria-label': t.title + (t.done ? ', unlocked' : ', locked'), onclick: () => openTrophy(t) }, t.title)),
      h('p', { text: t.desc })),
    progress(t));
}

function select(label, entries, key) {
  const field = h('select', { 'aria-label': label, onchange: () => { options[key] = field.value; renderList(); } },
    entries.map(([value, text]) => h('option', { value, text })));
  return { field, el: h('label', { class: 'case-select' }, field, icon('chevD')) };
}
const filters = h('div', { class: 'case-filters', role: 'group', 'aria-label': 'Trophy status' },
  statuses.map(([key, label]) => h('button', { type: 'button', dataset: { status: key }, onclick: () => {
    options.status = key;
    if ((key === 'won' && options.sort === 'closest') || (key === 'locked' && options.sort === 'recent')) options.sort = 'group';
    renderList();
  } }, label, h('span'))));
const category = select('Category', [['', 'All categories']], 'category');
const order = select('Sort trophies', [['group', 'By category'], ['closest', 'Closest to unlock'], ['recent', 'Recent wins']], 'sort');
const notice = h('p', { class: 'case-login' }, icon('key'), h('span', {},
  h('button', { type: 'button', onclick: login }, 'Log in'), ' to track streak and chat trophies.'));
const count = h('span', { class: 'case-announce', role: 'status' });
const list = h('div', { class: 'case-list' });
root.append(h('div', { class: 'case-toolbar' }, filters, category.el, order.el), count, notice, list);

function renderList() {
  const { groups, counts, count: n } = collection(data.results, data.record.got, options);
  for (const b of filters.children) {
    b.setAttribute('aria-pressed', String(options.status === b.dataset.status));
    b.lastChild.textContent = counts[b.dataset.status];
  }
  category.field.value = options.category;
  order.field.value = options.sort;
  order.field.options[1].disabled = options.status === 'won';
  order.field.options[2].disabled = options.status === 'locked';
  count.textContent = n + (n === 1 ? ' trophy shown' : ' trophies shown');
  if (!n) {
    list.replaceChildren(h('div', { class: 'case-empty' }, icon(options.status === 'won' ? 'trophy' : 'check'),
      h('h2', { text: options.status === 'won' ? 'No trophies unlocked here yet' : 'All trophies unlocked here' }),
      h('button', { type: 'button', class: 'fp-mini', onclick: () => {
        options.status = 'all'; renderList(); filters.firstChild.focus();
      } }, 'Show all trophies')));
    return;
  }
  list.replaceChildren(...groups.map(group =>
    h('section', { class: 'case-group', 'aria-label': group.name },
      h('h2', {}, group.name, h('span', { text: group.won + ' / ' + group.total, 'aria-label': group.won + ' of ' + group.total + ' unlocked' })),
      h('div', { class: 'case-grid' }, group.list.map(card)))));
}

function followLink() {
  const id = location.hash.slice(1);
  if (!id || !data?.results.some(t => t.id === id)) return;
  if (!document.getElementById(id)) {
    options.category = ''; options.status = 'all'; renderList();
  }
  document.getElementById(id)?.scrollIntoView({ block: 'center' });
}
addEventListener('hashchange', followLink);
session.onChange(() => detail?.close());
startTrophies();
onTrophies(next => {
  clearUnseen();
  const sig = JSON.stringify([!!session.getToken(), next.results.map(t => [t.id, t.done, t.have, t.known, next.record.got[t.id]])]);
  if (sig === lastSig) return;
  const first = !data;
  data = next; lastSig = sig;
  if (first) {
    for (const value of new Set(data.results.map(t => t.group))) category.field.append(h('option', { value, text: value }));
  }
  const focusId = list.contains(document.activeElement) && document.activeElement.closest('article')?.id;
  notice.hidden = !!session.getToken();
  overview(next.results);
  renderList();
  if (focusId) document.getElementById(focusId)?.querySelector('button')?.focus({ preventScroll: true });
  if (first) followLink();
});
session.resume();
