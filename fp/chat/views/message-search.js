// The search panel belongs to a single open conversation. Results are previews only.
// Opening a result always uses the normal message feed, including its moderation rules.
import { h } from '../../ui.js';
import { searchMessages } from '../data.js';
import { dayKey, fullStamp, icon, nameOf } from './common.js';

export function messageSearch(host, { target, isBlocked, authorOf, jump }) {
  const input = h('input', { type: 'search', placeholder: 'Search messages', 'aria-label': 'Search messages', maxlength: 200, autocomplete: 'off' });
  const date = h('input', { type: 'date', 'aria-label': 'Sent on', title: 'Sent on' });
  const clear = h('button', { type: 'button', class: 'cx-iconbtn', title: 'Clear date', 'aria-label': 'Clear date', hidden: true,
    onclick: () => { date.value = ''; changed(); input.focus(); } }, icon('x'));
  const dismiss = h('button', { type: 'button', class: 'cx-iconbtn', 'aria-label': 'Close search', title: 'Close search', onclick: () => close() }, icon('x'));
  const status = h('div', { class: 'cx-find-status', role: 'status' });
  const results = h('div', { class: 'cx-find-results' });
  const more = h('button', { type: 'button', class: 'cx-find-more', hidden: true, onclick: () => run() }, 'Show older matches');
  const scroll = h('div', { class: 'cx-find-scroll' }, results, more);
  const panel = h('div', { class: 'cx-findbar', role: 'search', 'aria-label': 'Find in conversation', hidden: true },
    h('div', { class: 'cx-find-line' }, icon('search'), input, dismiss),
    h('div', { class: 'cx-find-line cx-find-date' }, h('label', {}, icon('calendar'), 'Sent on', date), clear),
    status, scroll);
  host.append(panel);

  let opener, timer, before = null, version = 0;
  const idle = 'Enter a word or choose a date.';
  function count() {
    const n = results.childElementCount;
    status.textContent = n ? n + (before != null ? '+' : '') + (n === 1 && before == null ? ' match' : ' matches')
      : before != null ? 'No matches on this page.' : 'No messages found.';
  }

  function preview(m, text) {
    const stamp = h('time', { datetime: m.created_at, text: fullStamp(m.created_at) });
    const body = m.body || 'Picture';
    const at = text ? body.toLowerCase().indexOf(text.toLowerCase()) : -1;
    const line = h('span', { class: 'cx-find-snippet' });
    if (at === -1) line.textContent = body;
    else {
      const start = Math.max(0, at - 36);
      line.append((start ? '…' : '') + body.slice(start, at), h('mark', { text: body.slice(at, at + text.length) }), body.slice(at + text.length));
    }
    return h('button', { class: 'cx-find-hit', type: 'button', dataset: { id: m.id, author: m.author_id },
      onclick: async () => {
        const v = version;
        status.textContent = 'Opening message…';
        const ok = await jump(m.id, () => version === v);
        if (v !== version) return;
        if (ok) close(false);
        else count();
      } },
    h('span', { class: 'cx-find-meta' }, h('b', { text: nameOf(authorOf(m)) }), stamp), line);
  }
  async function run() {
    clearTimeout(timer);
    const v = ++version, text = input.value.trim();
    if (!text && !date.value) { status.textContent = idle; return; }
    status.textContent = 'Searching…';
    more.disabled = true;
    try {
      const page = await searchMessages(target(), { text, date: date.value, before, isBlocked });
      if (v !== version) return;
      const next = page.items.map((m) => preview(m, text));
      const onMore = document.activeElement === more;
      results.append(...next);
      before = page.before;
      count();
      more.textContent = 'Show older matches';
      more.hidden = before == null;
      if (onMore && next.length) next[0].focus();
    } catch {
      if (v !== version) return;
      status.textContent = 'Couldn’t search this conversation.';
      more.textContent = 'Try again'; more.hidden = false;
    } finally {
      if (v === version) more.disabled = false;
    }
  }
  function changed(delay = 0) {
    clearTimeout(timer); version++; before = null;
    results.replaceChildren(); more.hidden = true; clear.hidden = !date.value;
    scroll.scrollTop = 0;
    if (!date.value && !input.value.trim()) { status.textContent = idle; return; }
    status.textContent = 'Searching…';
    timer = setTimeout(run, delay);
  }
  function outside(e) { if (!panel.contains(e.target) && !opener?.contains(e.target)) close(false); }
  function close(restore = true) {
    if (panel.hidden) return;
    clearTimeout(timer); version++;
    document.removeEventListener('pointerdown', outside, true);
    panel.hidden = true;
    opener?.setAttribute('aria-expanded', 'false');
    if (restore && opener?.isConnected) opener.focus({ preventScroll: true });
    opener = null;
    results.replaceChildren(); input.value = ''; date.value = '';
  }
  function open(button, day = '') {
    if (!panel.hidden) { close(); return; }
    if (!target()) return;
    opener = button;
    opener?.setAttribute('aria-expanded', 'true');
    panel.hidden = false; date.max = dayKey(new Date()); date.value = day;
    changed();
    document.addEventListener('pointerdown', outside, true);
    input.focus({ preventScroll: true });
  }
  input.addEventListener('input', () => changed(300));
  date.addEventListener('change', () => changed());
  panel.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.target === input && (e.key === 'Enter' || e.key === 'ArrowDown')) {
      e.preventDefault();
      const first = results.firstElementChild;
      if (first) first.focus(); else if (e.key === 'Enter') run();
    } else if (results.contains(e.target) && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      if (e.key === 'ArrowUp') (e.target.previousElementSibling || input).focus();
      else (e.target.nextElementSibling || (more.hidden ? e.target : more)).focus();
    }
  });
  function refresh(m) {
    if (panel.hidden) return;
    let dirty = false;
    for (const hit of [...results.children]) {
      if (isBlocked(hit.dataset.author)) { hit.remove(); dirty = true; }
      else if (m && String(m.id) === hit.dataset.id) { changed(); return; }
    }
    if (dirty) count();
  }
  return { open, close, refresh };
}
