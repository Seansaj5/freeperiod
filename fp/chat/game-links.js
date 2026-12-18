// A preview is local and opt-in via an exact Free Period link. It never
// preflights a room, visits a URL, or uses media supplied by a sender.
import { readInvite, roomInfo, nativeDustInvite } from '../rooms/model.js?v=dust3';
import { readChallenge } from '../flight/engine.js';
import { STAR_COUNT } from '../flight/status.js';

const dateLabel = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

export function gameLink(message, home, games) {
  if (message.deleted || message.failed || message.pending || message.reply_to != null ||
      message.attachments?.length || typeof message.body !== 'string') return null;
  const text = message.body.trim();
  // Route a copied in-game link through the same confirmation as a hub invite.
  const dust = nativeDustInvite(text, home);
  const href = dust ? home + '#room=dust-run.' + dust.code : text;
  // home is the site's own canonical directory URL. Exact prefix plus a
  // fragment rules out userinfo, queries, arbitrary paths and lookalike hosts.
  if (!href.startsWith(home + '#') || href.length > home.length + 330) return null;
  const hash = href.slice(home.length);
  const room = readInvite(hash);
  if (room) {
    const game = games?.find(g => g.id === room.id && roomInfo(g));
    if (!game) return null;
    return { href, art: game.id, title: game.title, action: 'View invite', label: 'Room', value: room.code };
  }
  if (hash === '#flight') {
    return { href, art: 'flight', title: 'Paper Flight', action: 'Play daily', label: 'Stars', value: String(STAR_COUNT) };
  }
  if (!hash.startsWith('#flight=')) return null;
  const ghost = readChallenge(hash);
  if (!ghost) return null;
  return { href, art: 'flight', title: 'Paper Flight', action: 'Race ghost',
    label: dateLabel.format(new Date(ghost.day + 'T00:00Z')), value: ghost.replay.score + '/' + STAR_COUNT };
}
