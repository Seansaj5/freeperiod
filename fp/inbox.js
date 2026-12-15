// Owner-only inbox: site suggestions, and (once chat is set up) chat reports.
import { call } from './api.js';
import { h, openSheet, toast, errText } from './ui.js';

export const LABELS = { 'fp-site': 'Free Period', 'fp-bingball': 'Archived game', 'fp-closecall': 'Close Call', 'fp-horrorexe': 'Archived game', 'fp-newgame': 'New game idea' };
const isSite = (s) => typeof s.category === 'string' && s.category.startsWith('fp-');

export async function openInbox({ tab = 'suggestions' } = {}) {
  const href = new URL('./inbox.css?v=ideas1', import.meta.url).href;
  if (![...document.styleSheets].some(style => style.href === href)) document.head.append(h('link', { rel: 'stylesheet', href }));
  const sheet = openSheet({ title: 'Inbox' });
  sheet.el.classList.add('fp-inbox-sheet');
  const tabs = h('div', { class: 'fp-tabs', role: 'tablist' });
  const suggestPane = h('div', { class: 'fp-inbox-pane' });
  const reportsPane = h('div', { class: 'fp-inbox-pane', hidden: true });
  sheet.body.append(tabs, suggestPane, reportsPane);
  drawSuggestions(suggestPane);

  // Reports need chat; with no chat config the tab is not offered and nothing chat-related loads.
  let chatOn = false;
  try { const { CHAT } = await import('./chat/config.js'); chatOn = !!(CHAT && CHAT.url && CHAT.key); } catch { chatOn = false; }
  let reportsLoaded = false;
  function setTab(k) {
    tab = chatOn ? k : 'suggestions';
    tabs.hidden = !chatOn;
    tabs.replaceChildren(...[['suggestions', 'Suggestions'], ['reports', 'Reports']].map(([key, label]) =>
      h('button', { type: 'button', role: 'tab', class: 'fp-tab' + (tab === key ? ' on' : ''), 'aria-selected': tab === key ? 'true' : 'false', dataset: { tab: key }, onclick: () => setTab(key) }, label)));
    suggestPane.hidden = tab !== 'suggestions';
    reportsPane.hidden = tab !== 'reports';
    if (tab === 'reports' && !reportsLoaded) { reportsLoaded = true; loadReports(); }
  }
  async function loadReports() {
    reportsPane.replaceChildren(h('p', { class: 'fp-note', role: 'status', text: 'Loading reports…' }));
    try {
      const [client, mod] = await Promise.all([import('./chat/client.js'), import('./chat/views/mod.js'), ensureChatCss()]);
      await client.ensureChatSession();
      if (client.chatState() !== 'ready') { reportsPane.replaceChildren(h('p', { class: 'fp-err', text: client.chatError() || 'Chat isn’t available right now. Try again in a bit.' })); return; }
      const me = client.me();
      const data = await import('./chat/data.js');
      const profile = me ? await data.getProfile(me.id).catch(() => null) : null;
      await mod.renderReports(reportsPane, {
        me: profile,
        onOpen: ({ channel, message }) => {
          if (document.body.classList.contains('chat-page')) {
            sheet.close();
            window.dispatchEvent(new CustomEvent('fp:chat-open', { detail: { channel, message } }));
          } else location.href = 'chat.html?c=' + encodeURIComponent(channel) + '&m=' + encodeURIComponent(message);
        },
      });
    } catch (ex) { reportsPane.replaceChildren(h('p', { class: 'fp-err', text: errText(ex) })); }
  }
  setTab(tab);
  sheet.focus();
}

// chat.css styles the report cards (pictures, names); the home page only has it once chat is on.
function ensureChatCss() {
  const href = new URL('../chat.css?v=messages2', import.meta.url).href;
  if ([...document.querySelectorAll('link[rel="stylesheet"]')].some((l) => l.href === href)) return Promise.resolve();
  return new Promise((res) => { const l = h('link', { rel: 'stylesheet', href }); l.addEventListener('load', res); l.addEventListener('error', res); document.head.append(l); });
}

const isIdea = s => s.category === 'fp-newgame';
const fields = [
  ['genre', 'Genre'], ['players', 'Players'], ['length', 'Round length'],
  ['gameplay', 'How to play'], ['goal', 'Goal'], ['controls', 'Controls'],
  ['style', 'Look and sound'], ['twist', 'The twist'], ['extra', 'Extra notes'],
];

// The clipboard and the reader share the same labels and order. Never render arbitrary submitted keys.
export function pitchSections(s) {
  const p = s.pitch;
  if (!isIdea(s) || !p || typeof p.title !== 'string' || !p.title.trim() || typeof p.gameplay !== 'string' || !p.gameplay.trim()) return null;
  const section = ([key, label]) => ({ label, value: typeof p[key] === 'string' ? p[key].trim() : '' });
  const filled = rows => rows.map(section).filter(row => row.value);
  return { title: p.title.trim(), facts: filled(fields.slice(0, 3)), details: filled(fields.slice(3)) };
}

export function pitchText({ title, facts, details }) {
  return [title, ...[...facts, ...details].map(({ label, value }) => label + ': ' + value)].join('\n\n');
}

async function copyPitch(pitch) {
  try {
    await navigator.clipboard.writeText(pitchText(pitch));
    toast('Pitch copied');
  } catch { toast('Couldn’t copy. Select the pitch text to copy it manually.', 'err'); }
}

function pitchReader({ title, facts, details }) {
  return h('details', { class: 'fp-idea-reader' },
    h('summary', {},
      h('strong', { text: title }),
      facts.length ? h('span', { class: 'fp-idea-facts' }, facts.map(({ label, value }) =>
        h('span', { title: label, text: value }))) : null,
      h('span', { class: 'fp-idea-preview', text: details[0].value }),
      h('span', { class: 'fp-idea-toggle' }, h('span', {}, 'Read full pitch'), h('span', {}, 'Collapse pitch'))),
    h('dl', {}, details.map(({ label, value }) => h('div', {}, h('dt', { text: label }), h('dd', { text: value })))));
}

async function drawSuggestions(pane) {
  let items = [], filter = 'site';
  const chips = h('div', { class: 'fp-chips' });
  const status = h('p', { class: 'fp-note', role: 'status' }, 'Loading...');
  const err = h('p', { class: 'fp-err', role: 'alert' });
  const list = h('ul', { class: 'fp-inbox' });
  pane.append(chips, err, status, list);

  function draw() {
    chips.replaceChildren(...[['site', 'Site'], ['ideas', 'Game ideas (' + items.filter(isIdea).length + ')'], ['all', 'All']].map(([k, label]) =>
      h('button', { type: 'button', class: 'fp-pick' + (filter === k ? ' on' : ''), 'aria-pressed': filter === k ? 'true' : 'false',
        onclick: () => { filter = k; draw(); } }, label)));
    const shown = filter === 'all' ? items : items.filter(filter === 'ideas' ? isIdea : isSite);
    status.textContent = shown.length ? '' : 'Nothing here.';
    list.replaceChildren(...shown.map(row));
  }
  async function act(s, action, button) {
    err.textContent = '';
    try {
      await call('/api/suggestion', { body: { id: s.id, action }, auth: true });
      if (action === 'delete') {
        items = items.filter(x => x.id !== s.id);
        draw();
      } else {
        s.done = action === 'done' ? Date.now() : 0;
        // Keep the pitch open and the reader's place in the list.
        if (!button.isConnected) return draw();
        button.closest('.fp-item').classList.toggle('done', !!s.done);
        button.textContent = s.done ? 'Undo' : 'Done';
      }
    } catch (ex) { err.textContent = errText(ex); toast(errText(ex), 'err'); }
  }
  function row(s) {
    const pitch = pitchSections(s);
    const when = s.at ? new Date(s.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
    return h('li', { class: 'fp-item' + (s.done ? ' done' : '') },
      h('div', { class: 'fp-item-meta' },
        h('span', { class: 'fp-tag', text: LABELS[s.category] || s.category || 'other' }),
        h('span', { text: (s.from || 'guest') + (s.role && s.role !== 'player' ? ` (${s.role})` : '') }),
        h('time', { text: when })),
      pitch ? pitchReader(pitch) : h('p', { class: 'fp-item-text', text: s.text || '' }),
      h('div', { class: 'fp-item-actions' },
        pitch && h('button', { type: 'button', class: 'fp-mini fp-idea-copy', onclick: () => copyPitch(pitch) }, 'Copy pitch'),
        h('button', { type: 'button', class: 'fp-mini', onclick: e => act(s, s.done ? 'undone' : 'done', e.currentTarget) }, s.done ? 'Undo' : 'Done'),
        h('button', { type: 'button', class: 'fp-mini danger', onclick: () => act(s, 'delete') }, 'Delete')));
  }

  try {
    const d = await call('/api/suggestions?limit=200', { auth: true });
    items = Array.isArray(d.suggestions) ? d.suggestions : [];
    items.sort((a, b) => (b.at || 0) - (a.at || 0));
    draw();
  } catch (ex) {
    status.textContent = '';
    err.textContent = errText(ex);
    draw();
    status.textContent = '';
  }
}
