// Native menus and server limits for the three games that accept room codes.
// Deliberately separate from the chat activity schema and its friend-only links.
const rules = new Map([
  ['close-call', { pattern: /^[A-Za-z]{4}$/, format: '4 letters', size: 'Up to 8 drivers',
    menu: 'Multiplayer', tip: 'Pick a starting route before you create your room.' }],
  ['nova-party', { pattern: /^[A-Za-z]{4}$/, format: '4 letters', size: 'Up to 8 players',
    menu: '', tip: 'Set the fuse and lives in the lobby, then start the round.' }],
  ['brawl-period', { pattern: /^[A-Za-z0-9]{4,6}$/, format: '4–6 letters or digits', size: 'Up to 4 players',
    menu: 'Online', tip: 'Wait for everyone to join before starting the match.' }],
]);

export function roomInfo(game) {
  if (!game?.joins || !rules.has(game.id) || game.url !== 'games/' + game.id + '/') return null;
  return rules.get(game.id);
}

export function roomCode(id, value) {
  const raw = typeof value === 'string' ? value.trim() : '';
  return rules.get(id)?.pattern.test(raw) ? raw.toUpperCase() : null;
}

export function readInvite(hash) {
  const parts = typeof hash === 'string' && /^#room=([a-z-]+)\.([a-zA-Z0-9]{4,6})$/.exec(hash);
  if (!parts) return null;
  const id = parts[1], code = roomCode(id, parts[2]);
  return code ? { id, code } : null;
}

export function inviteLink(game, value, page) {
  const code = roomInfo(game) && roomCode(game.id, value);
  return code ? new URL('./#room=' + game.id + '.' + code, page).href : null;
}

// Pasted links are data only. Accept our share links and Brawl's existing
// in-game copy button. Never follow a pasted URL or forward its parameters.
export function pastedInvite(value, page) {
  const text = value.trim();
  if (text.startsWith('#')) return readInvite(text);
  try {
    const url = new URL(text), home = new URL('./', page);
    if (url.origin !== home.origin || url.username || url.password) return null;
    if (!url.search && [home.pathname, home.pathname + 'index.html'].includes(url.pathname)) return readInvite(url.hash);
    if (url.pathname === home.pathname + 'games/brawl-period/' && !url.hash && /^\?join=[a-zA-Z0-9]{4,6}$/.test(url.search)) {
      return { id: 'brawl-period', code: roomCode('brawl-period', url.search.slice(6)) };
    }
  } catch { /* not a URL */ }
  return null;
}

export const playPath = game => 'play.html?g=' + game.id;
const HANDOFF = 'fp:confirmed-room';

// One short-lived, same-tab handoff from a user gesture. No room is taken
// from a play URL here. In particular, ?room= belongs solely to friendInRoom.
export function rememberJoin(game, value, storage, now = Date.now()) {
  const code = roomInfo(game) && roomCode(game.id, value);
  if (!code) return false;
  try {
    storage.setItem(HANDOFF, JSON.stringify({ id: game.id, code, at: now }));
    return true;
  } catch { return false; }
}

export function consumeJoin(game, storage, href, referrer, navigationType, now = Date.now()) {
  try {
    const raw = storage.getItem(HANDOFF);
    if (!raw) return null;
    storage.removeItem(HANDOFF);
    const saved = JSON.parse(raw);
    if (!roomInfo(game) || saved.id !== game.id || !Number.isFinite(saved.at) || now < saved.at || now - saved.at > 15000) return null;
    if (navigationType !== 'navigate' || href !== new URL(playPath(game), href).href) return null;
    const code = roomCode(game.id, saved.code);
    if (!code) return null;
    const home = new URL('./', href);
    const from = referrer && new URL(referrer);
    if (from && (from.origin !== home.origin || ![home.pathname, home.pathname + 'index.html'].includes(from.pathname))) return null;
    // Browsers that strip the referrer can still show manual instructions.
    return { code, manual: !from };
  } catch { return null; }
}
