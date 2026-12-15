// Pure helpers for the message feed (no DOM): client ids, matching a server row to the temp it came from,
// which unsent messages survive an account change, and the 500-message window per conversation.
export const CAP = 500;

const HEX = '0123456789abcdef';
// A fresh id for one send. The server echoes it back on the row (`client_id`, unique per author) so a row can be matched to its temp.
export function newClientId(cryptoObj = globalThis.crypto) {
  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') return cryptoObj.randomUUID();
  let out = '';
  for (let i = 0; i < 36; i++) {
    if (i === 8 || i === 13 || i === 18 || i === 23) out += '-';
    else if (i === 14) out += '4';
    else { const r = Math.floor(Math.random() * 16); out += HEX[i === 19 ? (r & 3) | 8 : r]; }
  }
  return out;
}

// The temp a server row came from: same client_id, nothing else (two identical or picture-only messages are different sends).
export function matchTemp(temps, row) {
  const id = row && row.client_id;
  if (!id) return null;
  return temps.find((t) => t.client_id === id) || null;
}

// After a restart: unsent messages of the signed-in account stay, anyone else's are dropped.
export function splitPending(temps, uid) {
  const keep = [], drop = [];
  for (const t of temps) (uid && t.author_id === uid ? keep : drop).push(t);
  return { keep, drop };
}

// msgs sorted oldest -> newest. Over max: drop the oldest, or the newest when the reader is up in the history.
// The row with id keepId (the one being edited) is never dropped; the window keeps its size by dropping the next row instead.
export function capWindow(msgs, max, trimNewest, keepId = null) {
  const over = msgs.length - max;
  if (over <= 0) return { keep: msgs, dropped: [] };
  const order = trimNewest ? msgs.slice().reverse() : msgs;
  const dropped = [];
  for (const m of order) { if (dropped.length >= over) break; if (keepId == null || m.id !== keepId) dropped.push(m); }
  const gone = new Set(dropped);
  return { keep: msgs.filter((m) => !gone.has(m)), dropped: trimNewest ? dropped.reverse() : dropped };
}

// Use the reader's calendar throughout (including the date picker). An ISO timestamp's
// first ten characters describe the UTC date, which can differ from the local one.
export function dayKey(t) {
  const d = t instanceof Date ? t : new Date(t);
  return [String(d.getFullYear()).padStart(4, '0'), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}

// A local day can have 23 or 25 hours. Advance the calendar, not the timestamp.
export function dayRange(key) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const start = new Date(key + 'T00:00:00');
  if (dayKey(start) !== key) return null;
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
  return { start: start.toISOString(), end: end.toISOString() };
}

export function relativeDay(t, now = new Date()) {
  const key = dayKey(t);
  if (key === dayKey(now)) return 'Today';
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  return key === dayKey(yesterday) ? 'Yesterday' : '';
}

// Extra headers at midnight and the unread boundary keep the next sender identifiable.
export function groupWithPrevious(a, b, blocked = false) {
  return !!a && !blocked && !a.failed && !b.reply_to && a.author_id === b.author_id
    && b._t >= a._t && b._t - a._t < 5 * 60e3 && dayKey(a._t) === dayKey(b._t);
}
