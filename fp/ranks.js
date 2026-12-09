// The Chad Rankings list (chad.html): one tier list kept by the owner on the Bing Ball server (its server/fpchad.js has the same
// limits and does the real checking). Here: reading the answer, overall places, the NEW / moved tags, and the owner's edits.
// A list is { rev, at, tiers: [{ id, name, people: [{ id, name, was?, movedAt?, addedAt? }] }] }; a draft is the same without
// rev, at and the marks. Every edit returns a NEW draft, so the page can always compare it with what was loaded.
import { call } from './api.js';

export const LIMITS = Object.freeze({ TIERS: 8, PEOPLE: 150, NAME: 24, TIER_NAME: 18, MOVE_MS: 7 * 864e5 });

const INVISIBLE = /[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁩﻿]/g;
const tidy = (v) => (typeof v === 'string' ? v.replace(INVISIBLE, ' ').replace(/\s+/g, ' ').trim() : '');
const num = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);

// ---------- what the server sent ----------
/** The server's list with everything unreadable dropped, or null when it is not a list at all. */
export function cleanList(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.tiers)) return null;
  const tiers = [];
  for (const t of d.tiers) {
    if (!t || typeof t !== 'object' || typeof t.id !== 'string' || typeof t.name !== 'string' || !Array.isArray(t.people)) continue;
    const people = [];
    for (const p of t.people) {
      if (!p || typeof p !== 'object' || typeof p.id !== 'string' || typeof p.name !== 'string' || !p.name) continue;
      const out = { id: p.id, name: p.name };
      if (num(p.was) && num(p.movedAt)) { out.was = p.was; out.movedAt = p.movedAt; }
      if (num(p.addedAt)) out.addedAt = p.addedAt;
      people.push(out);
    }
    tiers.push({ id: t.id, name: t.name, people });
  }
  return tiers.length ? { rev: num(d.rev), at: num(d.at), tiers } : null;
}

// ---------- places and tags ----------
export const countPeople = (list) => list.tiers.reduce((n, t) => n + t.people.length, 0);

/** The rows with everybody's overall place (`pos`, 1 = the top of the first row). */
export function placed(list) {
  let pos = 0;
  return list.tiers.map((t) => ({ ...t, people: t.people.map((p) => ({ ...p, pos: ++pos })) }));
}

/** The tag next to a name: { kind: 'new' }, { kind: 'up' | 'down', by } for a move in the last week, or null. */
export function badgeOf(p, pos, now = Date.now()) {
  if (p.addedAt && now - p.addedAt < LIMITS.MOVE_MS) return { kind: 'new' };
  if (p.was && p.movedAt && now - p.movedAt < LIMITS.MOVE_MS && p.was !== pos) return p.was > pos ? { kind: 'up', by: p.was - pos } : { kind: 'down', by: pos - p.was };
  return null;
}

/** "5 min ago" for the last save ('' when the list was never saved). */
export function ago(at, now = Date.now()) {
  if (!at) return '';
  const s = Math.max(0, now - at) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + ' min ago';
  if (s < 86400) return Math.floor(s / 3600) + ' h ago';
  const days = Math.floor(s / 86400);
  return days === 1 ? 'yesterday' : days + ' days ago';
}

// ---------- the owner's edits ----------
/** A copy of a list (or draft) to edit: rows, ids and names only. */
export function draftOf(list) {
  return { tiers: list.tiers.map((t) => ({ id: t.id, name: t.name, people: t.people.map((p) => ({ id: p.id, name: p.name })) })) };
}

function personName(v) {
  const name = tidy(v);
  if (!name || name.length > LIMITS.NAME) throw new Error(`A name is 1 to ${LIMITS.NAME} characters`);
  return name;
}
function tierName(v) {
  const name = tidy(v);
  if (!name || name.length > LIMITS.TIER_NAME) throw new Error(`A row name is 1 to ${LIMITS.TIER_NAME} characters`);
  return name;
}
/** A short id no row or person in the draft has yet. */
function freshId(d, prefix = '') {
  const used = new Set(d.tiers.flatMap((t) => [t.id, ...t.people.map((p) => p.id)]));
  for (;;) {
    const id = prefix + Math.random().toString(36).slice(2, 8);
    if (id.length > prefix.length && !used.has(id)) return id;
  }
}
/** Where a person is: { t: row index, i: index in the row }, or null. */
function find(d, id) {
  for (let t = 0; t < d.tiers.length; t++) { const i = d.tiers[t].people.findIndex((p) => p.id === id); if (i >= 0) return { t, i }; }
  return null;
}

export function addPerson(d, tierId, name) {
  const clean = personName(name);
  if (countPeople(d) >= LIMITS.PEOPLE) throw new Error(`The list is full (at most ${LIMITS.PEOPLE} people)`);
  const next = draftOf(d), id = freshId(d);
  const row = next.tiers.find((t) => t.id === tierId) || next.tiers[next.tiers.length - 1];
  row.people.push({ id, name: clean });
  return { draft: next, id };
}

export function renamePerson(d, id, name) {
  const clean = personName(name), next = draftOf(d), at = find(next, id);
  if (at) next.tiers[at.t].people[at.i].name = clean;
  return next;
}

export function removePerson(d, id) {
  const next = draftOf(d), at = find(next, id);
  if (at) next.tiers[at.t].people.splice(at.i, 1);
  return next;
}

/** Put a person at `index` of a row (counted with them already lifted out; past the end = last). */
export function movePerson(d, id, tierId, index) {
  const next = draftOf(d), at = find(next, id), to = next.tiers.find((t) => t.id === tierId);
  if (!at || !to) return next;
  const [p] = next.tiers[at.t].people.splice(at.i, 1);
  to.people.splice(Math.max(0, Math.min(Math.floor(Number(index)) || 0, to.people.length)), 0, p);
  return next;
}

/** One step up (dir -1) or down (dir 1): one place inside the row, or across into the next row from its edge. */
export function stepPerson(d, id, dir) {
  const next = draftOf(d), at = find(next, id);
  if (!at) return next;
  const row = next.tiers[at.t].people, up = dir < 0;
  if (up ? at.i > 0 : at.i < row.length - 1) {
    const j = at.i + (up ? -1 : 1);
    [row[at.i], row[j]] = [row[j], row[at.i]];
    return next;
  }
  const other = next.tiers[at.t + (up ? -1 : 1)];
  if (!other) return next;
  const [p] = row.splice(at.i, 1);
  if (up) other.people.push(p); else other.people.unshift(p);
  return next;
}

export function addTier(d, name) {
  const clean = tierName(name);
  if (d.tiers.length >= LIMITS.TIERS) throw new Error(`At most ${LIMITS.TIERS} rows`);
  const next = draftOf(d);
  next.tiers.push({ id: freshId(d, 't'), name: clean, people: [] });
  return next;
}

export function renameTier(d, tierId, name) {
  const clean = tierName(name), next = draftOf(d), row = next.tiers.find((t) => t.id === tierId);
  if (row) row.name = clean;
  return next;
}

/** Take a row out. Its people join the row above (the row below for the top row), so nobody's overall place changes. */
export function removeTier(d, tierId) {
  if (d.tiers.length <= 1) throw new Error('The list needs at least one row');
  const next = draftOf(d), i = next.tiers.findIndex((t) => t.id === tierId);
  if (i < 0) return next;
  const [gone] = next.tiers.splice(i, 1);
  if (i > 0) next.tiers[i - 1].people.push(...gone.people); else next.tiers[0].people.unshift(...gone.people);
  return next;
}

/** Do two lists hold the same rows and people in the same order? (rev, at and the marks do not count.) */
export const sameList = (a, b) => JSON.stringify(draftOf(a)) === JSON.stringify(draftOf(b));

// ---------- where a dragged chip lands (the page hands in plain rectangles) ----------
/** Which row a drop at height `y` belongs to: the one it is over, else the nearest within `reach` px, else -1. `rows` = [{ top, bottom }]. */
export function rowAt(rows, y, reach = 140) {
  let best = -1, gap = Infinity;
  rows.forEach((r, i) => {
    const d = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
    if (d < gap) { gap = d; best = i; }
  });
  return gap <= reach ? best : -1;
}
/** The index a drop at (x, y) takes among a row's chips, read like text across its wrapped lines. `chips` = their rectangles, in order. */
export function dropIndex(chips, x, y) {
  for (let i = 0; i < chips.length; i++) {
    const r = chips[i];
    if (y < r.top || (y <= r.top + r.height && x < r.left + r.width / 2)) return i;
  }
  return chips.length;
}

// ---------- the calls ----------
function answer(d) {
  const list = cleanList(d && d.chad);
  if (!list) throw new Error('Could not read the rankings');
  return { list, edit: d.edit === true };
}
/** The list (signed in only: a guest gets err.status 401) and whether this account may edit it. 75 s: the server may be napping. */
export async function fetchChad({ timeout = 75000 } = {}) {
  return answer(await call('/api/fp/chad', { auth: true, timeout }));
}
/** The owner's save. `rev` = the rev the draft was made from (err.status 409 when the list changed meanwhile). */
export async function saveChad(draft, rev, { timeout = 75000 } = {}) {
  return answer(await call('/api/fp/chad', { body: { rev, tiers: draftOf(draft).tiers }, auth: true, timeout }));
}
