import * as store from './store.js';

export const limits = {
  title: 60, genre: 60, gameplay: 900, players: 60, length: 60, controls: 400,
  goal: 400, twist: 400, style: 400, extra: 400,
};

export function problem(key, value) {
  if (value.length > limits[key]) return 'Use up to ' + limits[key] + ' characters.';
  if (key === 'title' && !value.trim()) return 'Give your game a working title.';
  if (key === 'gameplay' && value.trim().replace(/\s+/g, ' ').length < 10)
    return 'Describe what players do in at least 10 characters.';
  return '';
}

export function pitchBody(fields) {
  const pitch = Object.fromEntries(Object.keys(limits).map(key => [key, fields[key].trim()]));
  return { category: 'fp-newgame', text: 'Game idea — ' + pitch.title, pitch };
}

// A blocked or full localStorage still allows reopening a draft in this tab.
const memory = new Map();
export function draftFor(user) {
  const key = 'fp.pitch.v1.' + (user ? 'user.' + user : 'guest');
  const raw = memory.get(key) ?? store.json(key, {});
  const fields = Object.fromEntries(Object.keys(limits).map(k =>
    [k, typeof raw.fields?.[k] === 'string' ? raw.fields[k] : '']));
  const draft = { fields, hue: Number.isInteger(raw.hue) ? raw.hue : 0 };
  return {
    draft,
    restored: Object.values(fields).some(Boolean),
    save() {
      if (!Object.values(fields).some(Boolean)) {
        store.del(key); memory.delete(key);
        return true;
      }
      if (store.setJson(key, draft)) { memory.delete(key); return true; }
      memory.set(key, draft);
      return false;
    },
    clearSent() {
      // Another tab may have started a different game while the request was in flight.
      if (JSON.stringify(store.json(key)) === JSON.stringify(draft)) store.del(key);
      if (JSON.stringify(memory.get(key)) === JSON.stringify(draft)) memory.delete(key);
    },
  };
}
