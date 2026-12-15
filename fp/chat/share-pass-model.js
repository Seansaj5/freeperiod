// The same parser draws received tickets. A generic daily link is not a replay.
import { gameLink } from './game-links.js';

export function passFor(href, home, games) {
  const pass = gameLink({ body: href }, home, games);
  return pass && pass.href === href && href !== home + '#flight' ? pass : null;
}

// Fail closed if either read fails. In particular, a missing block list is not an empty one.
export async function recipients(data, ownId) {
  const [rows, blocks] = await Promise.all([data.listFriends(), data.listBlocks()]);
  if (!ownId || !Array.isArray(rows) || !Array.isArray(blocks)) throw new Error('Friends unavailable');
  const omit = new Set([ownId, ...blocks]);
  const friends = [];
  for (const row of rows) {
    const p = row?.profile;
    if (row?.status !== 'accepted' || !p?.id || p.id !== row.other || omit.has(p.id) ||
        p.is_bot || p.banned || typeof p.username !== 'string' || !p.username.trim()) continue;
    // listFriends uses this placeholder when the profile is unavailable.
    if (p.username === 'someone' && !('is_bot' in p)) continue;
    friends.push({ id: p.id, username: p.username, name: p.display_name || p.username });
    omit.add(p.id);
  }
  return friends.sort((a, b) => a.name.localeCompare(b.name) || a.username.localeCompare(b.username));
}

export function matching(friends, value) {
  const query = value.toLowerCase().trim().replace(/^@/, '');
  return friends.filter(p => p.username.toLowerCase().includes(query) || p.name.toLowerCase().includes(query));
}

// Limit waits for reads / start_dm only. The message queue handles its own insert timeout.
export async function bounded(request) {
  let timeout;
  try {
    return await Promise.race([request, new Promise((_, reject) => {
      timeout = setTimeout(() => reject(new Error('Timeout')), 18000);
    })]);
  } finally { clearTimeout(timeout); }
}

// Called only by the review's Send button. start_dm creates or returns the one-to-one
// conversation. Neither browsing nor reviewing should create a conversation.
export async function sendPass({ data, ownId, active, friend, pass, clientId }) {
  if (!active()) return;
  const fresh = await bounded(recipients(data, ownId));
  if (!active()) return;
  if (!fresh.some(p => p.id === friend.id && p.username === friend.username)) return 'unavailable';
  const dm = await bounded(data.startDM(friend.id));
  if (!active()) return;
  if (typeof dm !== 'string' || !dm) return 'unavailable';
  let pending;
  try {
    await data.sendMessage({ dm }, {
      body: pass.href, clientId, onPending: message => { pending = message.tempId; },
    });
    return 'sent';
  } catch (error) {
    // No composer owns this text-only job. A retry uses the same client_id
    // even if the server saved the message and only the response was lost.
    if (pending) data.discardSend(pending);
    throw error;
  }
}
