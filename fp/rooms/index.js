import { h } from '../ui.js';
import { icon } from '../icons.js';
import * as session from '../session.js';
import { trackKeyboard } from '../viewport.js';
import { roomInfo, roomCode, readInvite, pastedInvite, inviteLink, playPath, rememberJoin } from './model.js?v=dust3';

let styles, current, generation = 0;
function loadStyles() {
  return styles ||= new Promise((resolve, reject) => {
    const link = h('link', { rel: 'stylesheet', href: new URL('./rooms.css?v=dust3', import.meta.url).href });
    link.onload = resolve;
    link.onerror = () => { styles = null; link.remove(); reject(new Error('Room styles did not load')); };
    document.head.append(link);
  });
}

export function closeRooms() {
  generation++;
  // Dismiss any child picker before closing its parent and returning focus.
  current?.controller.abort();
  current?.dialog.close();
}

async function show(title, build) {
  closeRooms();
  const request = generation;
  await loadStyles();
  if (request !== generation) return;
  const heading = h('h2', { id: 'rm-heading', tabindex: '-1', autofocus: true }, title);
  const content = h('div', { class: 'rm-body' });
  const dialog = h('dialog', { class: 'fp-rooms', 'aria-labelledby': heading.id },
    h('header', { class: 'rm-head' }, icon('users'), heading,
      h('button', { type: 'button', 'aria-label': 'Close', onclick: closeRooms }, icon('x'))), content);
  const setGame = game => dialog.style.setProperty('--rm-accent', game.accent);
  const controller = new AbortController();
  build({ content, heading, setGame, dialog, signal: controller.signal });
  dialog.addEventListener('close', () => {
    controller.abort();
    if (current?.dialog === dialog) current = null;
    dialog.remove();
  }, { once: true });
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
  });
  current = { dialog, controller };
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

function button(label, glyph, action, variant = '') {
  return h('button', { class: 'rm-action ' + variant, type: 'button', onclick: action },
    label, glyph && icon(glyph));
}

function partyArt() {
  const sky = h('div', { class: 'rm-orbit', 'aria-hidden': 'true' });
  import('../../games/nova-party/js/pix.js').then(({ drawAstro, drawNova }) => {
    if (!sky.isConnected) return;
    const nova = h('canvas');
    drawNova(nova);
    sky.append(drawAstro(h('canvas'), { c: 4, top: 1 }), nova,
      drawAstro(h('canvas'), { c: 6, top: 2 }));
  }).catch(() => {}); // the starfield works without canvas
  return sky;
}

function ticket(game, code) {
  return h('div', { class: 'rm-ticket' },
    h('div', { class: 'rm-game' },
      game.id === 'nova-party' ? partyArt() : h('img', { src: game.hero || game.thumb, alt: '' }),
      h('strong', {}, game.title), h('span', {}, roomInfo(game).size)),
    h('div', { class: 'rm-stub' }, h('span', {}, 'Room code'), h('strong', {}, code),
      h('i', { 'aria-hidden': 'true' })));
}

function enter(game, code, event) {
  if (!event.isTrusted) return;
  try {
    if (rememberJoin(game, code, window.sessionStorage)) {
      location.assign(playPath(game));
      return;
    }
  } catch { /* storage can be disabled */ }
  // Keep the code visible even when the browser won't pass it to the player.
  manualJoin(game, code, true);
}

export function openRooms({ games, active, hash } = {}) {
  const choices = (games || []).filter(roomInfo);
  const invite = readInvite(hash);
  const byId = id => choices.find(game => game.id === id);
  let game = byId(invite?.id) || byId(active?.id) || choices[0];
  if (!game) return;
  trackKeyboard();
  return show('Play together', ({ content, heading, setGame }) => {
    function confirm(room) {
      game = byId(room.id);
      setGame(game);
      heading.textContent = 'Room invitation';
      const actions = h('div', { class: 'rm-actions' },
        button('Other rooms', null, () => { choose(); heading.focus(); }),
        button('Join room', 'arrow', event => enter(game, room.code, event), 'rm-go'));
      content.replaceChildren(ticket(game, room.code),
        h('p', {}, game.id === 'brawl-period' ? 'Join before the match starts. If it’s underway, wait for the host to return to the lobby.'
          : 'Join while the room is open and there’s space. If the code has expired, ask the host for a new one.'),
        actions);
    }

    function choose(badLink = false) {
      heading.textContent = 'Play together';
      const cards = choices.map(item => {
        const card = h('button', { class: 'rm-card', type: 'button', onclick: () => select(item) },
          h('div', { class: 'rm-art' }, h('img', { src: item.thumb, alt: '' }), icon('check')),
          h('strong', {}, item.title), h('span', {}, roomInfo(item).size));
        card.style.setProperty('--rm-accent', item.accent);
        return card;
      });
      const gamesRow = h('div', { class: 'rm-games', role: 'group', 'aria-label': 'Choose a game' }, cards);
      const join = button('Join a room', 'door', () => switchMode(false));
      const host = button('Host a room', 'plus', () => switchMode(true));
      const modes = h('div', { class: 'rm-mode', role: 'group', 'aria-label': 'Room options' }, join, host);
      const input = h('input', { id: 'rm-code', placeholder: 'Code or invite link', type: 'text', autocomplete: 'off',
        autocorrect: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'go', 'aria-describedby': 'rm-help' });
      const hint = h('span', { id: 'rm-help' });
      const error = h('p', { class: 'rm-error', role: 'alert' });
      const send = button('Join', 'arrow', submit, 'rm-go');
      const row = h('div', { class: 'rm-actions' }, input, send);
      const joining = h('div', { class: 'rm-join' },
        h('label', { for: input.id }, 'Room code', hint), row, error);
      const hosting = h('div', { class: 'rm-host' });

      function warn(text) {
        error.textContent = text;
        input.setAttribute('aria-invalid', String(!!text));
      }
      function select(item) {
        game = item;
        setGame(game);
        cards.forEach((card, i) => card.setAttribute('aria-pressed', String(choices[i] === game)));
        const info = roomInfo(game);
        hint.textContent = info.format;
        warn('');
        const steps = h('div', { class: 'rm-steps' }, info.menu && [info.menu, icon('chevR')], 'Create room', icon('chevR'), 'Invite');
        hosting.replaceChildren(steps, h('p', {}, info.tip, ' Use Invite in the top bar to share the link.'),
          h('a', { class: 'rm-action rm-go', href: playPath(game) }, 'Open ' + game.title, icon('arrow')));
      }
      function switchMode(isHost) {
        join.setAttribute('aria-pressed', String(!isHost));
        host.setAttribute('aria-pressed', String(isHost));
        joining.hidden = isHost;
        hosting.hidden = !isHost;
      }
      function submit(event) {
        const code = roomCode(game.id, input.value);
        if (code) return enter(game, code, event);
        const looksLikeLink = /[:/#]/.test(input.value);
        warn(looksLikeLink ? 'Use a Free Period invite link or type the code instead.'
          : 'Enter ' + roomInfo(game).format + ' for ' + game.title + '.');
        input.focus();
      }
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submit(e); }
      });
      input.addEventListener('input', () => {
        warn('');
        const room = pastedInvite(input.value, location.href);
        if (room && byId(room.id)) {
          confirm(room);
          heading.focus();
        }
      });
      select(game);
      switchMode(false);
      content.replaceChildren(gamesRow, modes, joining, hosting);
      if (badLink) warn('This invitation is invalid. Ask for a new link or enter a room code.');
    }

    if (invite && byId(invite.id)) confirm(invite);
    else choose(!!hash);
  });
}

function copyTools(note) {
  const manual = h('textarea', { readonly: true, rows: 2, hidden: true, 'aria-label': 'Invitation to copy' });
  async function copy(value, success) {
    note.hidden = false;
    try {
      await navigator.clipboard.writeText(value);
      note.textContent = success;
      manual.hidden = true;
    } catch {
      if (!manual.isConnected) return;
      note.textContent = 'Select and copy the text below.';
      manual.value = value;
      manual.hidden = false;
      manual.focus();
      manual.select();
    }
  }
  return { manual, copy };
}

function friendAction(href, note, dialog, signal) {
  const signedIn = () => session.getToken() && session.userKey();
  const account = signedIn();
  if (!account) return null;
  const unsubscribe = session.onChange(() => {
    if (dialog.open && account !== signedIn()) closeRooms();
  });
  signal.addEventListener('abort', unsubscribe, { once: true });

  const label = h('span', {}, 'Message a friend');
  const message = h('button', { type: 'button', class: 'rm-action rm-message', 'aria-haspopup': 'dialog', onclick: pick },
    icon('chat'), label, icon('chevR'));
  function active() { return dialog.open && !signal.aborted && account === signedIn(); }
  async function pick(event) {
    if (!event.isTrusted || message.hasAttribute('aria-busy') || !active()) return;
    message.focus({ preventScroll: true });
    message.setAttribute('aria-busy', 'true');
    label.textContent = 'Opening…';
    try {
      const { openPass } = await import('../chat/share-pass.js?v=dust3');
      if (active()) await openPass({ href, returnFocus: message, signal });
    } catch {
      if (active()) note.textContent = 'Couldn’t open Messages. Try Copy invite.';
    } finally {
      message.removeAttribute('aria-busy');
      label.textContent = 'Message a friend';
    }
  }
  return message;
}

// Only opened from the player after a validated fp:room event.
export function shareRoom(game, code) {
  const url = inviteLink(game, code, location.href);
  if (!url) return;
  return show('Invite friends', ({ content, setGame, dialog, signal }) => {
    setGame(game);
    const note = h('p', { role: 'status' }, 'Anyone with the link can try to join. Share it with people you trust.');
    const { manual, copy } = copyTools(note);
    const message = friendAction(url, note, dialog, signal);
    const actions = h('div', { class: message ? 'rm-actions rm-invite' : 'rm-actions' }, message,
      button('Copy code', null, () => copy(code, 'Room code copied.')),
      button('Copy invite', 'arrow', () => copy(url, 'Invite link copied.'), 'rm-go'));
    if (typeof navigator.share === 'function') {
      actions.append(button('Share', null, async () => {
        try { await navigator.share({ title: game.title + ' · Free Period', url }); }
        catch (e) { if (e.name !== 'AbortError') note.textContent = 'Sharing is unavailable. Try Copy invite.'; }
      }));
    }
    content.append(ticket(game, code), note, manual, actions);
  });
}

export function manualJoin(game, code, launch = false) {
  return show('Enter your code', ({ content, setGame }) => {
    setGame(game);
    const menu = roomInfo(game).menu;
    const note = h('p', { role: 'status', hidden: true });
    const { manual, copy } = copyTools(note);
    manual.rows = 1;
    manual.setAttribute('aria-label', 'Room code to copy');
    content.append(ticket(game, code),
      h('p', {}, 'Your browser couldn’t pass the code to the game. ',
        menu ? 'Choose ' + menu + ', then enter ' : 'On the title screen, enter ', h('strong', {}, code), ' and press Join.'),
      note, manual, h('div', { class: 'rm-actions' },
        button('Copy code', null, () => copy(code, 'Room code copied.')),
        launch ? h('a', { class: 'rm-action rm-go', href: playPath(game), target: '_blank', rel: 'noopener noreferrer' },
          'Open in new tab', icon('arrow'))
          : button('Continue to game', 'arrow', closeRooms, 'rm-go')));
  });
}
