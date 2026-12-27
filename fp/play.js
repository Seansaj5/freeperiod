// Play page: one game full-window in an iframe, plus account features
// (cloud-save sync before load, login hand-off into the frame, recent list, play time).
import { flightFragment } from './flight/fragment.js?v=pf2';
import { startBoot } from './terminal-boot.js?v=term1';
import * as session from './session.js';
import { syncGame, watch } from './saves.js';
import { touchRecent, addPlay, flush as flushMeta } from './meta.js';
import { resolveGame } from './status.js';
import { dailyCheckin } from './streak.js';
import { startActivity, activityRoom, withJoin, friendInRoom } from './chat/activity.js';
import { h } from './ui.js';
import { roomCode, roomInfo, consumeJoin, inviteLink } from './rooms/model.js?v=dust3';
import { hasFullscreenApi } from './viewport.js';
import { armSfx, wireSfx } from './sfx.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
armSfx(); wireSfx(); // ticks and clicks on the play page's own buttons (the game inside the frame stays silent)
const id = params.get('g');
// A friend's Join button (home page): play.html?g=<game>&room=<CODE>. Games that can deep-join (games.js `joins`) get
// ?join=<CODE> on their own URL and go straight into that room, but only when an accepted chat friend is in it right
// now (friendInRoom); any other room link opens the game normally. Only the first load joins: Reload, F5 (the room
// leaves the address once the game has loaded) and New tab open the game's menu.
const joinRoom = activityRoom(id, params.get('room'));
const found = (window.GAMES || []).find((g) => g.id === id);
const stage = $('stage');
// Consume immediately, before save sync. A reload, another game, or *any*
// extra parameter (including a chat ?room=) invalidates this handoff.
let confirmed;
try {
  confirmed = consumeJoin(found, window.sessionStorage, location.href, document.referrer,
    performance.getEntriesByType('navigation')[0]?.type || 'navigate');
} catch { /* no session storage */ }

if (!found) {
  $('now-poster').remove();
  $('title').textContent = 'Game not found';
  document.querySelector('.tools').style.display = 'none';
  const wrap = document.createElement('div');
  wrap.className = 'missing';
  const inner = document.createElement('div');
  const h1 = document.createElement('h1');
  h1.textContent = "That game isn't here";
  const a = document.createElement('a');
  a.className = 'tool main';
  a.href = './';
  a.textContent = 'See all games';
  inner.append(h1, a);
  wrap.append(inner);
  stage.append(wrap);
} else {
  run(found);
}

async function run(rawGame) {
  const game = resolveGame(rawGame);
  // first: the header poster is where the clicked card's poster lands (the page's first frame is the transition's end)
  const poster = $('now-poster');
  poster.addEventListener('error', () => poster.classList.add('broken'), { once: true });
  if (game.thumb) poster.src = game.thumb; else poster.remove();
  // Only Paper Flight accepts a launcher fragment. Never forward auth or room data.
  if (game.id === 'paper-flight') $('game-board').href = 'leaderboards.html?tab=paper-flight&v=flight2';
  const gameUrl = game.url + (game.id === 'paper-flight' ? '?v=flight2' + flightFragment(location.hash) : '');
  let joinUrl = '';   // set when the Join link's room checks out; used by the first load only
  let gameOrigin = '';
  try { gameOrigin = new URL(gameUrl, location.href).origin; } catch { /* leave empty: no hand-off */ }

  // Only a current, first-party game frame can enable Invite. Joining a room
  // is not proof of membership. Wait for the game's own report.
  const invite = $('room-invite');
  let currentRoom = null, rooms, joinTimer, fallback, roomRequest = 0;
  const waiting = $('room-wait');
  waiting.querySelector('button').addEventListener('click', () => start());
  waiting.querySelector('.dismiss').addEventListener('click', () => { waiting.hidden = true; });
  function reportRoom(value, reset = false) {
    clearTimeout(joinTimer);
    waiting.hidden = true;
    const code = roomInfo(game) && gameOrigin === location.origin ? roomCode(game.id, value) : null;
    if (currentRoom === code && !reset) return;
    roomRequest++;
    rooms?.closeRooms();
    fallback?.close();
    currentRoom = code;
    invite.hidden = !code;
  }
  // The player can always start, even if the optional room UI is unavailable.
  async function openRoomTools(code, manual = false) {
    const request = ++roomRequest;
    let panel;
    try {
      rooms = await import('./rooms/index.js?v=dust3');
      if (request !== roomRequest) return;
      panel = await (manual ? rooms.manualJoin(game, code) : rooms.shareRoom(game, code));
    } catch {
      if (request !== roomRequest) return;
      const menu = roomInfo(game).menu;
      const field = h('textarea', { readonly: true, autofocus: true, rows: manual ? 1 : 2,
        'aria-label': manual ? 'Room code' : 'Invite link' });
      field.value = manual ? code : inviteLink(game, code, location.href);
      panel = fallback = h('dialog', { class: 'room-backup', 'aria-labelledby': 'room-backup-title' },
        h('h2', { id: 'room-backup-title' }, manual ? 'Enter your room code' : 'Room ' + code),
        h('p', {}, manual ? (menu ? 'Choose ' + menu + ', then enter' : 'On the title screen, enter') + ' this code and press Join.'
          : 'Copy the invite link or share the room code with a friend.'),
        field, h('form', { method: 'dialog' }, h('button', { class: 'tool main' }, 'Back to game')));
      document.body.append(panel);
      panel.showModal();
      field.select();
      panel.addEventListener('close', () => {
        panel.remove();
        if (fallback === panel) fallback = null;
      }, { once: true });
    }
    panel?.addEventListener('close', () => {
      if (chatOverlay.isOpen || document.querySelector('dialog[open]')) return;
      if (manual || invite.hidden) frame?.focus();
      else invite.focus({ preventScroll: true });
    }, { once: true });
  }
  invite.addEventListener('click', () => { if (currentRoom) openRoomTools(currentRoom); });

  // Chat overlay: only loaded once chat is set up (an empty config means nothing else is fetched).
  let chatOverlay = { isOpen: false };
  import('./chat/config.js')
    .then(({ CHAT }) => (CHAT && CHAT.url && CHAT.key ? import('./chat/overlay.js') : null))
    .then((m) => { if (m) chatOverlay = m.mountChatOverlay(document.querySelector('.bar')); })
    .catch(() => { /* chat is optional */ });
  // Friends' activity: chat friends see what is being played here, and the room once the game reports one (fp:room).
  const activity = startActivity(game.id);
  document.title = `${game.title} · Free Period`;
  $('title').textContent = game.title;
  mountRotateHint(game);
  $('controls').textContent = game.controls || '';
  $('newtab').href = gameUrl;

  // Loader overlay: a terminal that boots while the game loads behind it (fp/terminal-boot.js).
  const loader = document.createElement('div');
  loader.className = 'loader';
  stage.append(loader);
  const bootUp = () => startBoot(loader, game, { user: session.getUser()?.username });
  let boot = bootUp();

  // Account bits. Everything here tolerates a missing token or an unreachable API.
  const settled = session.getToken()
    ? session.resume().catch(() => null).then(() => {})
    : Promise.resolve();
  settled.then(() => dailyCheckin()).catch(() => {}); // once a day per device, quiet (never blocks or covers the game)
  let frame = null;
  let helloSeen = false;
  let tokenSent = false; // hub has sent fp:token to the current frame
  let ready = false;     // frame creation allowed (after the save sync)

  const postToken = () => {
    if (!frame || !frame.contentWindow || !gameOrigin) return;
    const token = session.getToken() || null;
    // No login here and nobody logged out here: the frame may keep a login of its own and hand it over (fp:session).
    const msg = token || session.wasLoggedOut() ? { type: 'fp:token', token } : { type: 'fp:token', token: null, offer: true };
    try {
      frame.contentWindow.postMessage(msg, gameOrigin);
      tokenSent = true;
    } catch { /* frame gone */ }
  };

  window.addEventListener('message', (e) => {
    if (!frame || !gameOrigin || e.origin !== gameOrigin || e.source !== frame.contentWindow) return;
    const d = e.data;
    if (!d || typeof d !== 'object') return;
    if (d.type === 'fp:hello') {
      settled.then(() => {
        if (!frame || e.source !== frame.contentWindow) return; // reloaded meanwhile
        helloSeen = true;
        postToken();
      });
    } else if (d.type === 'fp:session') {
      if (!tokenSent) return; // hub token wins until it has told the frame
      const u = d.user;
      if (typeof d.token === 'string' && d.token && u && typeof u === 'object' && typeof u.username === 'string') {
        session.adopt(d.token, { username: u.username, role: u.role });
      } else if (d.token === null && session.getToken()) {
        session.logout();
      }
    } else if (d.type === 'fp:room') {
      reportRoom(d.room);
      activity.setRoom(activityRoom(id, d.room)); // the room code the game is in now (null = none)
    }
  });
  session.onChange(() => { if (helloSeen) postToken(); });

  let timer;
  function start() {
    clearInterval(timer);
    helloSeen = false;
    tokenSent = false;
    reportRoom(null, true);
    activity.setRoom(null); // a reloaded game starts outside any room until it says otherwise
    if (frame) {
      boot.destroy();
      frame.remove();
      boot = bootUp();
    }
    boot.step('Loading ' + game.title);
    frame = document.createElement('iframe');
    frame.src = joinUrl || gameUrl;
    // A Brawl socket can open without returning a welcome or close code.
    // Offer an exit without guessing the result or interrupting the game.
    if (joinUrl && confirmed && game.id === 'brawl-period') {
      frame.addEventListener('load', () => {
        if (frame === current && !currentRoom) joinTimer = setTimeout(() => { waiting.hidden = false; }, 12000);
      }, { once: true });
    }
    joinUrl = '';
    frame.title = game.title;
    frame.allow = 'fullscreen; autoplay; gamepad; clipboard-read; clipboard-write; microphone';
    frame.allowFullscreen = true;
    const t0 = Date.now();
    timer = setInterval(() => {
      const s = Math.round((Date.now() - t0) / 1000);
      if (s >= 4) {
        boot.note(game.wakes ? 'Waking up the server' : 'Still loading ' + game.title, s);
        boot.why(game.wakes
          ? 'The game runs on a free server that naps when nobody is playing. The first load can take up to a minute, then it is fast.'
          : '');
      }
      if (s >= 90) boot.why('Taking longer than usual. Try Reload, or New tab up top.');
    }, 1000);

    const current = frame;
    // The boot lines must be on screen first: once the game starts it can block this page for seconds.
    boot.painted().then(() => { if (frame === current) stage.prepend(current); });
    frame.addEventListener('load', async () => {
      if (frame !== current) return;
      if (!playing) { playing = true; playTimer = setInterval(() => { if (document.visibilityState === 'visible') addPlay(game.id, 15); }, 15000); }
      clearInterval(timer);
      boot.done(`${game.title} loaded in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
      boot.why('');
      await boot.finish();
      if (frame !== current) return;
      loader.classList.add('gone');
      // Refocusing an already active iframe can clear the game's focused Start button.
      if (document.activeElement !== frame && !chatOverlay.isOpen && !document.querySelector('dialog[open]')) frame.focus();
    }, { once: true });
  }
  let playing = false, playTimer;
  // Play time is counted locally and goes up every few minutes; what is left goes up as the page closes.
  addEventListener('pagehide', () => { flushMeta({ keepalive: true }).catch(() => {}); });

  $('reload').addEventListener('click', () => { if (ready) start(); });

  // Fullscreen: the Fullscreen API where there is one (desktop, Android, iPad). iPhone Safari has none (and a home-screen
  // app has no browser bar anyway), so there the bar folds away and the game gets the whole screen (body.immersive).
  const canFull = hasFullscreenApi(document, stage);
  function fullscreen() {
    if (!canFull) { setImmersive(!document.body.classList.contains('immersive')); return; }
    if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else {
      const go = (stage.requestFullscreen || stage.webkitRequestFullscreen).call(stage);
      if (go && go.catch) go.catch(() => setImmersive(true)); // refused (an iframe without permission, a kiosk...): fold the bar instead
    }
    frame && !chatOverlay.isOpen && frame.focus();
  }
  function setImmersive(on) {
    if (on && chatOverlay.isOpen) chatOverlay.close();
    document.body.classList.toggle('immersive', on);
    $('full').setAttribute('aria-pressed', String(on));
    if (on) $('unfull').focus({ preventScroll: true });
    else $('full').focus({ preventScroll: true });
    if (frame && !on) setTimeout(() => frame && frame.focus(), 0);
  }
  if (!canFull) { $('full').title = 'Full screen: hide this bar'; $('full').setAttribute('aria-pressed', 'false'); }
  $('full').addEventListener('click', fullscreen);
  $('unfull').addEventListener('click', () => setImmersive(false));
  document.querySelector('.bar').addEventListener('mouseup', () => setTimeout(() => frame && document.activeElement === document.body && !chatOverlay.isOpen && frame.focus(), 0));

  // Show the loader straight away; the save sync (max 4 s) runs behind it.
  touchRecent(game.id);
  const syncing = game.saveKey && session.getToken();
  if (syncing) {
    boot.step('Syncing your save');
    const synced = await Promise.race([
      syncGame(game, { pullBy: Date.now() + 4000 }).catch(() => 'none'),
      new Promise((r) => setTimeout(r, 4000)),
    ]);
    // 'none' is both "already in step" and "could not reach the server": either way the game starts on this device's save
    boot.done({ pull: 'Save restored from your account', push: 'Save backed up to your account', clear: 'New save started for this account' }[synced]
      || 'Using the save on this device', !!synced);
  }
  if (game.saveKey) { try { watch(game); } catch { /* sync is optional */ } }
  if (game.joins && joinRoom) {
    boot.step('Finding your friend\u2019s room');
    if (await friendInRoom(game.id, joinRoom)) joinUrl = withJoin(game.url, joinRoom);
    boot.done(joinUrl ? 'Found your friend\u2019s room' : 'That room isn\u2019t open, starting at the menu', !!joinUrl);
    // the room leaves the address bar: F5 must not drop the player back into it
    try { const u = new URL(location.href); u.searchParams.delete('room'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch { /* keep it */ }
  }
  // An explicit Join in Play together uses the same native game flow.
  // The chat friend check above is the only handler for ?room= links.
  const handoff = confirmed && !params.has('room') && roomInfo(game) && gameOrigin === location.origin;
  if (handoff && !confirmed.manual) joinUrl = withJoin(game.url, confirmed.code);
  ready = true;
  start();
  if (handoff && confirmed.manual) openRoomTools(confirmed.code, true);
}

// "Rotate your phone" over the stage for a game that plays sideways (games.js orientation: 'landscape'). play.html's CSS
// shows it only on a touch phone held upright; turning the phone hides it, and "Play anyway" hides it for this visit.
function mountRotateHint(game) {
  if (game.orientation !== 'landscape') return;
  document.body.dataset.orient = 'landscape';
  const box = document.createElement('div');
  box.className = 'rotate';
  box.setAttribute('role', 'note');
  const inner = document.createElement('div');
  inner.className = 'box';
  const phone = document.createElement('div');
  phone.className = 'phone';
  phone.setAttribute('aria-hidden', 'true');
  const h2 = document.createElement('h2');
  h2.textContent = 'Rotate your phone';
  const p = document.createElement('p');
  p.textContent = `${game.title} plays sideways. Turn your phone to landscape for the full view.`;
  const anyway = document.createElement('button');
  anyway.type = 'button';
  anyway.className = 'tool';
  anyway.textContent = 'Play anyway';
  anyway.addEventListener('click', () => document.body.classList.add('rot-ok'));
  inner.append(phone, h2, p, anyway);
  box.append(inner);
  document.querySelector('.player').append(box);
}
