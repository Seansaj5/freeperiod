// Loaded on demand from a room invitation or a flight result. No chat view,
// drafts, presence subscriptions or conversation navigation are involved.
import { h } from '../ui.js';
import { icon } from '../icons.js';
import { trackKeyboard } from '../viewport.js';
import { getToken, userKey, onChange } from '../session.js';
import { ensureChatSession, chatState, onChatState, me } from './client.js';
import * as data from './data.js';
import { newClientId } from './feedlogic.js';
import { passFor, recipients, matching, bounded, sendPass } from './share-pass-model.js';

let styles;
function loadStyles() {
  return styles ||= new Promise((resolve, reject) => {
    const link = h('link', { rel: 'stylesheet', href: new URL('./share-pass.css?v=dust3', import.meta.url).href });
    link.onload = resolve;
    link.onerror = () => { styles = null; link.remove(); reject(new Error('Message styles unavailable')); };
    document.head.append(link);
  });
}

const button = (cls, onclick, ...kids) => h('button', { class: cls, type: 'button', onclick }, ...kids);
const focus = el => el.focus({ preventScroll: true });
const account = () => getToken() && userKey();

function ticket(pass) {
  return h('div', { class: 'sp-ticket', dataset: { art: pass.art } },
    h('div', { class: 'sp-art' }),
    h('div', { class: 'sp-game' },
      h('small', {}, pass.art === 'flight' ? 'Ghost race' : 'Room invite'), h('strong', {}, pass.title)),
    h('div', { class: 'sp-stub' }, h('small', {}, pass.label), h('b', {}, pass.value)));
}

function person(friend) {
  const initials = Array.from(friend.name.trim())[0]?.toUpperCase();
  const tone = [...friend.username].reduce((n, c) => n + c.charCodeAt(0), 0) % 5;
  return [
    h('span', { class: 'sp-avatar', 'aria-hidden': 'true', dataset: { tone } }, initials),
    h('span', { class: 'sp-name' }, friend.name !== friend.username && h('bdi', {}, friend.name),
      h('bdi', {}, '@' + friend.username)),
  ];
}

export async function openPass({ href, returnFocus, signal }) {
  const owner = account();
  const source = returnFocus?.closest('dialog');
  const valid = () => !signal?.aborted && (!source || source.open) &&
    (!returnFocus || returnFocus.isConnected) && owner && account() === owner;
  if (!valid()) return;
  const pass = passFor(href, new URL('../../', import.meta.url).href, window.GAMES);
  await loadStyles();
  if (!valid() || document.querySelector('.fp-share-pass[open]')) return;
  trackKeyboard();

  const heading = h('h2', { id: 'sp-heading', tabindex: '-1', autofocus: true }, 'Message a friend');
  const body = h('div', { class: 'sp-body' });
  const status = h('p', { class: 'sp-status', role: 'status' });
  const dialog = h('dialog', { class: 'fp-share-pass', 'aria-labelledby': heading.id },
    h('div', { class: 'sp-head' }, icon('chat'), heading,
      h('button', { type: 'button', 'aria-label': 'Close', onclick: close }, icon('x'))),
    pass && ticket(pass), status, body);
  document.body.append(dialog);
  try { dialog.showModal(); } catch (error) { dialog.remove(); throw error; }

  let resolveClose;
  const closed = new Promise(resolve => { resolveClose = resolve; });
  let ownId, finished = false;
  const ids = new Map(); // one message id per friend across retries in this picker
  const stopHub = onChange(active);
  const stopChat = onChatState(active);
  source?.addEventListener('close', close);
  signal?.addEventListener('abort', close);
  window.addEventListener('pagehide', close);
  dialog.addEventListener('close', close);
  dialog.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
    if (!e.isComposing && e.key === 'Escape') { e.preventDefault(); close(); }
  });
  dialog.addEventListener('keyup', e => e.stopPropagation());
  const outside = e => {
    const box = dialog.getBoundingClientRect();
    return e.target === dialog && (e.clientX < box.left || e.clientX > box.right ||
      e.clientY < box.top || e.clientY > box.bottom);
  };
  let backdrop = false;
  dialog.addEventListener('pointerdown', e => { backdrop = outside(e); });
  dialog.addEventListener('click', e => { if (backdrop && outside(e)) close(); });

  function close() {
    if (finished) return;
    finished = true;
    stopHub();
    stopChat();
    source?.removeEventListener('close', close);
    signal?.removeEventListener('abort', close);
    window.removeEventListener('pagehide', close);
    dialog.close();
    dialog.remove();
    if (returnFocus?.isConnected && (!source || source.open)) focus(returnFocus);
    resolveClose();
  }

  function active() {
    if (finished) return false;
    if (dialog.open && valid() && (!ownId || (chatState() === 'ready' &&
        me()?.id === ownId && me().username?.toLowerCase() === owner))) return true;
    close();
    return false;
  }

  function notice(text, retry) {
    status.textContent = text;
    body.replaceChildren(retry ? button('sp-primary', load, 'Try again') : button('sp-primary', close, 'Close'));
  }

  async function load() {
    if (!active()) return;
    body.replaceChildren();
    heading.textContent = 'Message a friend';
    status.textContent = 'Finding your friends…';
    try {
      const state = await bounded(ensureChatSession());
      if (!active()) return;
      if (state !== 'ready' || !me()?.id) {
        notice('Messages is unavailable. You can still share a link by copying it.', state !== 'off');
        return;
      }
      ownId = me().id;
      if (!active()) return;
      const friends = await bounded(recipients(data, ownId));
      if (!active()) return;
      if (!friends.length) {
        notice('No friends available. Add a friend in Messages or copy a link to share it.', false);
        return;
      }
      status.textContent = '';
      choose(friends);
    } catch {
      if (active()) notice('Couldn’t load friends. Check your connection or copy a link instead.', true);
    }
  }

  function choose(friends) {
    const input = h('input', { class: 'sp-search', type: 'search', placeholder: 'Find a friend',
      'aria-label': 'Find a friend', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
    const list = h('div', { class: 'sp-list' });
    function filter() {
      const matches = matching(friends, input.value);
      list.replaceChildren(...matches.map(friend => {
        const row = button('sp-friend', event => review(friend, row, event), ...person(friend), icon('chevR'));
        return row;
      }));
      if (!matches.length) list.append(h('p', { role: 'status' }, 'No friends found.'));
      list.scrollTop = 0;
    }
    input.addEventListener('input', filter);
    filter();
    const picker = h('div', { class: 'sp-picker' }, h('div', { class: 'sp-field' }, input), list);
    body.replaceChildren(picker);
    if (matchMedia('(pointer: fine)').matches && document.activeElement === heading) focus(input);

    function review(friend, row, selection) {
      if (!active()) return;
      heading.textContent = 'Review message';
      const flight = pass.art === 'flight';
      const question = h('p', { class: 'sp-question', tabindex: '-1' },
        flight ? 'Send this ghost link to ' : 'Send this room link to ', h('bdi', {}, '@' + friend.username), '?');
      const details = h('details', {}, h('summary', {}, 'View link'), h('code', {}, pass.href));
      const error = h('p', { class: 'sp-error', role: 'status' });
      const back = button('sp-back', () => {
        heading.textContent = 'Message a friend';
        body.replaceChildren(picker);
        focus(row);
        row.scrollIntoView({ block: 'nearest' });
      }, icon('chevL'), 'Back');
      const send = button('sp-primary sp-send', submit, 'Send', icon('arrow'));
      const actions = h('div', { class: 'sp-actions' }, back, send);
      body.replaceChildren(question, h('p', {}, flight ? 'The link includes the course date and your recorded controls.'
        : 'Anyone with the link can try to join.'), details, error, actions);
      dialog.scrollTop = 0;
      focus(question);

      async function submit(event) {
        if (!event.isTrusted || send.disabled || !send.isConnected || !active()) return;
        // The shorter review may put Send under the same pointer. Don't count
        // a double-click on a friend as a separate confirmation.
        if (event.detail && selection.detail && event.timeStamp - selection.timeStamp < 500 &&
            Math.hypot(event.clientX - selection.clientX, event.clientY - selection.clientY) < 12) return;
        back.disabled = send.disabled = true;
        error.textContent = '';
        send.textContent = 'Sending…';
        if (!ids.has(friend.id)) ids.set(friend.id, newClientId());
        try {
          const result = await sendPass({ data, ownId, active, friend, pass, clientId: ids.get(friend.id) });
          if (!active()) return;
          if (result !== 'sent') {
            notice('This friend is no longer available. Refresh your list to choose a friend.', true);
            focus(heading);
            return;
          }
          heading.textContent = 'Message sent';
          const done = button('sp-primary sp-done', close, 'Done');
          status.replaceChildren(icon('check'), ' Sent to @' + friend.username);
          body.replaceChildren(done);
          focus(done);
        } catch (e) {
          if (!active()) return;
          error.textContent = ['muted', 'banned', 'dm_refused', 'slow_down', 'not_allowed'].includes(e?.code)
            ? data.chatError(e) : 'Couldn’t confirm delivery. Check your connection and try again.';
          back.disabled = send.disabled = false;
          send.textContent = 'Retry send';
          focus(send);
        }
      }
    }
  }

  if (pass) load();
  else notice('This link is invalid. Close this window and create a new link.', false);
  return closed;
}
