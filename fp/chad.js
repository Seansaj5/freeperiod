// Chad Rankings page (chad.html): the owner's tier list. Rows down the page, people in order inside each row, one overall place
// per person, and a NEW / moved tag for a week. Signed in only: a guest sees a sign-in card and no request is made for the list.
// The owner (the server says so with `edit`, never the cached account) gets Edit: drag people into place (mouse anywhere on the
// chip, touch by its grip), or pick somebody and use the bar at the bottom or the arrow keys, add / rename / remove people and
// rows, then Save. Nothing is sent until Save. fp/ranks.js has the list rules; the Bing Ball server checks every save again.
// Built with DOM calls (ui.js h()), never innerHTML.
import * as session from './session.js';
import { h, toast, errText } from './ui.js';
import { icon } from './icons.js';
import { openAuthSheet } from './account-ui.js';
import { mountShell } from './shell.js';
import {
  LIMITS, fetchChad, saveChad, placed, countPeople, badgeOf, ago, draftOf, sameList,
  addPerson, renamePerson, removePerson, movePerson, stepPerson, addTier, renameTier, removeTier, rowAt, dropIndex,
} from './ranks.js';

const $ = (id) => document.getElementById(id);
// one color per row, best first (gold, lime, cyan, blue, then cooler and quieter)
const ROW_COLORS = ['#ffd84d', '#c6ff3d', '#3de0ff', '#7aa2ff', '#9fb0c8', '#7f8aa3', '#6b748a', '#5a6275'];

const state = {
  list: null,        // what the server last sent
  canEdit: false,    // the server said this account is the owner
  editing: false,
  draft: null,       // the owner's copy while editing
  picked: '',        // the person the bottom bar acts on
  renaming: '',      // the person whose name is a text box right now
  saving: false,
  cancelArmed: 0,    // a timer: Cancel was pressed once with unsaved changes
};
let seq = 0, retry = 0, slow = 0, loadedAt = 0, focusAfter = null;

const dirty = () => !!(state.editing && state.draft && state.list && !sameList(state.draft, state.list));
const personIn = (d, id) => { for (const t of placed(d)) for (const p of t.people) if (p.id === id) return { ...p, tier: t }; return null; };

// ---------- the bar above the list ----------
function paintMeta() {
  const src = state.editing ? state.draft : state.list;
  if (!src) { $('meta').replaceChildren(); return; }
  const n = countPeople(src);
  const bits = [h('b', { text: n === 1 ? '1 person ranked' : n + ' people ranked' })];
  if (state.editing) bits.push(h('span', { class: 'ck-editing', text: 'Editing' }));
  else if (state.list.at) bits.push(h('span', { text: 'Updated ' + ago(state.list.at) }));
  $('meta').replaceChildren(...bits);
}

let toolsKey = null;
function paintTools() {
  // Only rebuilt when it would look different: a button swapped for its twin mid-click (a quiet refresh landing) would eat the click.
  const key = !state.list || !state.canEdit ? '' : !state.editing ? 'view' : 'edit' + (state.draft.tiers.length >= LIMITS.TIERS ? ' full' : '') + (state.saving ? ' busy' : '');
  if (key === toolsKey) return;
  toolsKey = key;
  const tools = [];
  if (state.canEdit && state.list && !state.editing) {
    tools.push(h('button', { type: 'button', class: 'ck-btn', id: 'ck-edit', 'data-sfx': 'click', onclick: startEdit }, icon('edit'), 'Edit rankings'));
  }
  if (state.editing) {
    const full = state.draft.tiers.length >= LIMITS.TIERS;
    tools.push(h('button', { type: 'button', class: 'ck-btn', id: 'ck-add-row', disabled: full || state.saving, title: full ? `At most ${LIMITS.TIERS} rows` : null, onclick: () => edit((d) => addTier(d, 'NEW ROW')) }, icon('plus'), 'Add row'));
  }
  $('tools').replaceChildren(...tools);
}

// ---------- the list ----------
function tag(p) {
  const b = badgeOf(p, p.pos);
  if (!b) return null;
  if (b.kind === 'new') return h('span', { class: 'ck-tag new', text: 'NEW', title: 'Joined the list this week' });
  const up = b.kind === 'up', places = b.by === 1 ? '1 place' : b.by + ' places';
  return h('span', { class: 'ck-tag ' + b.kind, title: `${up ? 'Up' : 'Down'} ${places} this week`, 'aria-label': `${up ? 'up' : 'down'} ${places}` }, up ? '▲' : '▼', String(b.by));
}

function chip(p) {
  if (!state.editing) {
    return h('li', { class: 'ck-chip' + (p.pos <= 3 ? ' top top' + p.pos : '') },
      h('span', { class: 'ck-pos', text: String(p.pos), 'aria-label': 'Number ' + p.pos }),
      p.pos === 1 ? icon('crown', 'ck-crown') : null,
      h('span', { class: 'ck-name', text: p.name }),
      tag(p));
  }
  if (state.renaming === p.id) {
    const box = h('input', { class: 'ck-in', type: 'text', value: p.name, maxlength: LIMITS.NAME, 'aria-label': 'New name for ' + p.name, autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done' });
    let done = false;
    const finish = (keep) => {
      if (done) return;
      done = true;
      state.renaming = '';
      focusAfter = { chip: p.id };
      if (keep && box.value.trim() && box.value.trim() !== p.name) edit((d) => renamePerson(d, p.id, box.value)); else draw();
    };
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); finish(true); } else if (e.key === 'Escape') { e.preventDefault(); finish(false); } });
    box.addEventListener('blur', () => finish(true));
    return h('li', { class: 'ck-chip edit renaming', 'data-id': p.id }, h('span', { class: 'ck-pos', text: String(p.pos) }), box);
  }
  const on = state.picked === p.id;
  return h('li', { class: 'ck-chip edit' + (on ? ' picked' : ''), 'data-id': p.id },
    h('button', { type: 'button', class: 'ck-hit', 'aria-pressed': on ? 'true' : 'false', 'aria-label': `${p.name}, number ${p.pos} in ${p.tierName}. Arrow keys move, Delete removes.` },
      h('span', { class: 'ck-grip', 'aria-hidden': 'true' }, icon('grip')),
      h('span', { class: 'ck-pos', text: String(p.pos) }),
      h('span', { class: 'ck-name', text: p.name })));
}

function addBox(t) {
  const box = h('input', { class: 'ck-in', type: 'text', maxlength: LIMITS.NAME, placeholder: 'Add a name', 'aria-label': 'Add somebody to ' + t.name, autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done' });
  const form = h('form', { class: 'ck-add-form', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    if (!box.value.trim()) { box.focus(); return; }
    focusAfter = { add: t.id };
    edit((d) => { const r = addPerson(d, t.id, box.value); state.picked = r.id; return r.draft; });
  } }, box, h('button', { type: 'submit', class: 'ck-mini', 'aria-label': 'Add to ' + t.name, title: 'Add' }, icon('plus')));
  return h('li', { class: 'ck-add', 'data-add': t.id }, form);
}

function rowEl(t, i, count) {
  let label;
  if (state.editing) {
    const box = h('input', { class: 'ck-in ck-label-in', type: 'text', value: t.name, maxlength: LIMITS.TIER_NAME, 'aria-label': 'Row name', autocomplete: 'off', spellcheck: 'false' });
    box.addEventListener('change', () => { if (box.value.trim() === t.name) { box.value = t.name; return; } if (!edit((d) => renameTier(d, t.id, box.value))) box.value = t.name; });
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); box.blur(); } else if (e.key === 'Escape') { box.value = t.name; box.blur(); } });
    label = h('header', { class: 'ck-label' }, box,
      count > 1 ? h('button', { type: 'button', class: 'ck-mini ck-row-x', 'aria-label': `Remove the ${t.name} row`, title: t.people.length ? 'Remove this row (its people join the next row)' : 'Remove this row', onclick: () => edit((d) => removeTier(d, t.id)) }, icon('x')) : null);
  } else {
    label = h('header', { class: 'ck-label' }, h('h2', { class: 'ck-label-name', text: t.name }), h('span', { class: 'ck-label-n', text: String(t.people.length), 'aria-label': t.people.length === 1 ? '1 person' : t.people.length + ' people' }));
  }
  const people = t.people.map((p) => chip({ ...p, tierName: t.name }));
  return h('section', { class: 'ck-row' + (t.people.length ? '' : ' none'), style: '--row:' + ROW_COLORS[Math.min(i, ROW_COLORS.length - 1)], 'data-row': t.id },
    label,
    h('ol', { class: 'ck-people', 'data-tier': t.id, 'aria-label': t.name },
      people,
      !state.editing && !people.length ? h('li', { class: 'ck-none', text: 'Nobody here yet' }) : null,
      state.editing ? addBox(t) : null));
}

function card(iconName, title, text, ...actions) {
  return h('div', { class: 'lb-empty ck-card' }, h('div', { class: 'lb-empty-ic' }, icon(iconName)), h('h3', { text: title }), h('p', { text }), actions.length ? h('div', { class: 'ck-card-actions' }, actions) : null);
}

function skeleton(waking) {
  $('body').setAttribute('aria-busy', 'true');
  $('body').replaceChildren(
    ...[5, 7, 4, 6].map((n) => h('div', { class: 'ck-row ck-skel', 'aria-hidden': 'true' }, h('div', { class: 'ck-label' }), h('div', { class: 'ck-people' }, Array.from({ length: n }, () => h('i', { class: 'ck-skel-chip' }))))),
    h('p', { class: 'ck-wait', role: 'status', text: waking ? 'Waking the server up. This can take a minute.' : 'Loading the rankings' }));
}

function locked() {
  clearTimeout(retry); clearTimeout(slow);
  seq++;
  state.list = null; state.canEdit = false; leaveEdit();
  $('body').removeAttribute('aria-busy');
  $('body').replaceChildren(card('lock', 'Sign in to see the rankings', 'This list is only for people with a Free Period account.',
    h('button', { type: 'button', class: 'fp-btn', id: 'ck-login', onclick: () => openAuthSheet('login') }, 'Log in'),
    h('button', { type: 'button', class: 'ck-btn', onclick: () => openAuthSheet('signup') }, 'Sign up')));
  paintMeta(); paintTools(); paintDock();
}

function draw() {
  if (!state.list) return;
  const src = state.editing ? state.draft : state.list;
  $('body').removeAttribute('aria-busy');
  paintMeta(); paintTools();
  if (!state.editing && !countPeople(src)) {
    $('body').replaceChildren(state.canEdit
      ? card('crown', 'Nobody is ranked yet', 'Add people, drag them into place, and save. Everybody signed in sees it right away.', h('button', { type: 'button', class: 'fp-btn', id: 'ck-start', onclick: startEdit }, 'Start the list'))
      : card('crown', 'Nobody is ranked yet', 'The list is still empty. Check back soon.'));
  } else {
    const rows = placed(src);
    $('body').replaceChildren(...rows.map((t, i) => rowEl(t, i, rows.length)));
  }
  $('body').classList.toggle('editing', state.editing);
  $('body').setAttribute('aria-live', state.editing ? 'off' : 'polite');
  paintDock();
  const f = focusAfter;
  focusAfter = null;
  if (f && f.add) { const el = $('body').querySelector(`[data-add="${CSS.escape(f.add)}"] input`); if (el) el.focus(); }
  else if (f && f.chip) { const el = $('body').querySelector(`[data-id="${CSS.escape(f.chip)}"] .ck-hit`); if (el) el.focus(); }
  else if (state.renaming) { const el = $('body').querySelector('.ck-chip.renaming input'); if (el) { el.focus(); el.select(); } }
}

// ---------- the owner's bar at the bottom ----------
function paintDock() {
  const dock = $('dock');
  dock.hidden = !state.editing;
  document.body.classList.toggle('ck-docked', state.editing);
  if (!state.editing) { dock.replaceChildren(); return; }
  const p = state.picked ? personIn(state.draft, state.picked) : null;
  const total = countPeople(state.draft), busy = state.saving;
  const act = (label, ic, fn, extra = {}) => h('button', { type: 'button', class: 'ck-mini' + (extra.danger ? ' danger' : ''), 'aria-label': label, title: label, disabled: busy || extra.off || null, 'data-act': extra.act || null, onclick: fn }, icon(ic), extra.text ? h('span', { text: extra.text }) : null);
  const left = p
    ? h('div', { class: 'ck-dock-pick' },
      h('span', { class: 'ck-dock-who' }, h('b', { text: '#' + p.pos }), h('span', { text: p.name })),
      act('Move up one place', 'chevU', () => { focusAfter = { chip: p.id }; edit((d) => stepPerson(d, p.id, -1)); }, { off: p.pos === 1 && p.tier.id === state.draft.tiers[0].id, act: 'up' }),
      act('Move down one place', 'chevD', () => { focusAfter = { chip: p.id }; edit((d) => stepPerson(d, p.id, 1)); }, { off: p.pos === total && p.tier.id === state.draft.tiers[state.draft.tiers.length - 1].id, act: 'down' }),
      act('Rename', 'edit', () => { state.renaming = p.id; draw(); }, { text: 'Rename', act: 'rename' }),
      act('Take off the list', 'trash', () => { state.picked = ''; edit((d) => removePerson(d, p.id)); }, { text: 'Remove', danger: true, act: 'remove' }))
    : h('p', { class: 'ck-dock-hint', text: total ? 'Drag people into place, or tap somebody to move, rename or remove them.' : 'Type a name into a row and press Enter.' });
  const changed = dirty();
  const cancel = h('button', { type: 'button', class: 'ck-btn', id: 'ck-cancel', disabled: busy || null, onclick: cancelEdit, text: state.cancelArmed ? 'Throw away changes?' : changed ? 'Cancel' : 'Done' });
  const save = h('button', { type: 'button', class: 'fp-btn', id: 'ck-save', disabled: busy || !changed || null, onclick: save_, text: busy ? 'Saving…' : 'Save' });
  dock.replaceChildren(h('div', { class: 'wrap ck-dock-in' }, left, h('div', { class: 'ck-dock-end' }, h('span', { class: 'ck-dock-state' + (changed ? ' on' : ''), text: changed ? 'Unsaved changes' : 'No changes yet' }), cancel, save)));
}

// ---------- editing ----------
function startEdit() {
  if (!state.canEdit || !state.list) return;
  state.editing = true;
  state.draft = draftOf(state.list);
  state.picked = ''; state.renaming = '';
  draw();
}
function leaveEdit() {
  clearTimeout(state.cancelArmed);
  state.editing = false; state.draft = null; state.picked = ''; state.renaming = ''; state.cancelArmed = 0;
}
/** Apply one edit to the draft. An edit that is not allowed (a name too long, the list full) says why and changes nothing. */
function edit(fn) {
  if (!state.editing || state.saving) return false;
  clearTimeout(state.cancelArmed); state.cancelArmed = 0;
  try { state.draft = fn(state.draft); } catch (e) { toast(errText(e), 'err'); draw(); return false; }
  if (state.picked && !personIn(state.draft, state.picked)) state.picked = '';
  draw();
  return true;
}
function cancelEdit() {
  if (state.saving) return;
  if (dirty() && !state.cancelArmed) {      // a second press within 4 s throws the changes away (no browser dialog)
    state.cancelArmed = setTimeout(() => { state.cancelArmed = 0; paintDock(); }, 4000);
    paintDock();
    const b = $('ck-cancel'); if (b) b.focus();
    return;
  }
  leaveEdit();
  draw();
  load({ quiet: true });      // somebody else may have saved meanwhile
}
async function save_() {
  if (state.saving || !dirty()) return;
  state.saving = true;
  paintTools(); paintDock();
  try {
    const r = await saveChad(state.draft, state.list.rev);
    state.list = r.list; state.canEdit = r.edit; loadedAt = Date.now();
    leaveEdit();
    toast('Rankings saved');
  } catch (e) {
    toast(e && e.status === 409 ? 'The rankings were changed somewhere else. Cancel to load the newest list.'
      : e && e.status === 401 ? 'You were signed out. Log in again, then save.' : errText(e), 'err');
  }
  state.saving = false;
  draw();
}

// pick, keys and double-click on a chip
$('body').addEventListener('click', (e) => {
  if (!state.editing) return;
  if (swallowClick) { swallowClick = false; return; }
  const hit = e.target.closest('.ck-hit');
  if (!hit) return;
  const id = hit.closest('.ck-chip').dataset.id;
  state.picked = state.picked === id ? '' : id;
  focusAfter = { chip: id };
  draw();
});
$('body').addEventListener('dblclick', (e) => {
  const hit = state.editing && e.target.closest('.ck-hit');
  if (!hit) return;
  state.picked = state.renaming = hit.closest('.ck-chip').dataset.id;
  draw();
});
$('body').addEventListener('keydown', (e) => {
  const hit = state.editing && !state.saving && e.target.closest && e.target.closest('.ck-hit');
  if (!hit || e.metaKey || e.ctrlKey || e.altKey) return;
  const id = hit.closest('.ck-chip').dataset.id;
  const step = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : 0;
  if (step) { e.preventDefault(); state.picked = id; focusAfter = { chip: id }; edit((d) => stepPerson(d, id, step)); }
  else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); state.picked = ''; edit((d) => removePerson(d, id)); }
  else if (e.key === 'F2') { e.preventDefault(); state.picked = state.renaming = id; draw(); }
});

// ---------- drag and drop (pointer events: mouse, touch and pen alike) ----------
let drag = null, swallowClick = false;
const marker = h('li', { class: 'ck-marker', 'aria-hidden': 'true' });

/** Where a drop at (x, y) lands: the row it is over (or the nearest one: a drop in a gap or just past the list still counts) and the
 *  index among that row's other chips. null when the pointer is far from every row (letting go there changes nothing). */
function dropAt(x, y) {
  const rowEls = [...$('body').querySelectorAll('.ck-row')];
  const i = rowAt(rowEls.map((r) => r.getBoundingClientRect()), y);
  if (i < 0) return null;
  const listEl = rowEls[i].querySelector('.ck-people');
  const chips = [...listEl.querySelectorAll('.ck-chip')].filter((c) => c !== drag.chip);
  const index = dropIndex(chips.map((c) => c.getBoundingClientRect()), x, y);
  return { tier: listEl.dataset.tier, index, listEl, before: chips[index] || listEl.querySelector('.ck-add') };
}
function dragMove() {
  if (!drag || !drag.live) return;
  drag.ghost.style.transform = `translate(${drag.x - drag.dx}px, ${drag.y - drag.dy}px)`;
  const at = dropAt(drag.x, drag.y);
  drag.at = at;
  if (!at) { marker.remove(); return; }
  if (marker.parentNode !== at.listEl || marker.nextSibling !== at.before) at.listEl.insertBefore(marker, at.before);
}
function dragLoop() {
  if (!drag || !drag.live) return;
  const edge = 80, bottom = innerHeight - ($('dock').offsetHeight || 0) - edge;
  const dy = drag.y < edge ? -Math.ceil((edge - drag.y) / 6) : drag.y > bottom ? Math.ceil((drag.y - bottom) / 6) : 0;
  if (dy) { scrollBy(0, Math.max(-18, Math.min(18, dy))); dragMove(); }
  drag.raf = requestAnimationFrame(dragLoop);
}
function dragEnd(drop) {
  const d = drag;
  if (!d) return;
  drag = null;
  removeEventListener('pointermove', onDragMove);
  removeEventListener('pointerup', onDragUp);
  removeEventListener('pointercancel', onDragCancel);
  removeEventListener('keydown', onDragKey, true);
  if (!d.live) return;
  cancelAnimationFrame(d.raf);
  d.ghost.remove(); marker.remove();
  d.chip.classList.remove('lifted');
  document.body.classList.remove('ck-dragging');
  swallowClick = true;
  setTimeout(() => { swallowClick = false; }, 0);
  if (drop && d.at) { state.picked = d.id; focusAfter = { chip: d.id }; edit((dr) => movePerson(dr, d.id, d.at.tier, d.at.index)); }
}
function onDragMove(e) {
  if (!drag || e.pointerId !== drag.pointer) return;
  drag.x = e.clientX; drag.y = e.clientY;
  if (!drag.live) {
    if (Math.hypot(drag.x - drag.x0, drag.y - drag.y0) < 6) return;
    const r = drag.chip.getBoundingClientRect();
    drag.live = true;
    drag.dx = drag.x0 - r.left; drag.dy = drag.y0 - r.top;
    drag.ghost = drag.chip.cloneNode(true);
    drag.ghost.classList.add('ck-ghost');
    drag.ghost.style.width = r.width + 'px';
    document.body.append(drag.ghost);
    drag.chip.classList.add('lifted');
    document.body.classList.add('ck-dragging');
    drag.raf = requestAnimationFrame(dragLoop);
  }
  e.preventDefault();
  dragMove();
}
function onDragUp(e) { if (drag && e.pointerId === drag.pointer) dragEnd(true); }
function onDragCancel(e) { if (drag && e.pointerId === drag.pointer) dragEnd(false); }
function onDragKey(e) { if (e.key === 'Escape' && drag && drag.live) { e.preventDefault(); e.stopPropagation(); dragEnd(false); } }
$('body').addEventListener('pointerdown', (e) => {
  if (!state.editing || state.saving || state.renaming || drag || e.button > 0) return;
  const chipEl = e.target.closest('.ck-chip.edit');
  if (!chipEl || chipEl.classList.contains('renaming')) return;
  if (e.pointerType !== 'mouse' && !e.target.closest('.ck-grip')) return;      // a finger drags by the grip only, so the page still scrolls
  drag = { id: chipEl.dataset.id, chip: chipEl, pointer: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, live: false, at: null };
  addEventListener('pointermove', onDragMove, { passive: false });
  addEventListener('pointerup', onDragUp);
  addEventListener('pointercancel', onDragCancel);
  addEventListener('keydown', onDragKey, true);
});

// ---------- loading ----------
async function load({ quiet = false } = {}) {
  clearTimeout(retry); clearTimeout(slow);
  if (!session.getToken()) { locked(); return; }
  const my = ++seq;
  if (!quiet || !state.list) skeleton(false);
  slow = setTimeout(() => { if (my === seq && !state.list) skeleton(true); }, 6000);
  try {
    const r = await fetchChad();
    clearTimeout(slow);
    if (my !== seq || state.editing) return;      // never swap the list under an edit in progress
    state.list = r.list; state.canEdit = r.edit; loadedAt = Date.now();
    draw();
  } catch (e) {
    clearTimeout(slow);
    if (my !== seq) return;
    if (e && e.status === 401) { locked(); return; }
    if (state.list) return;                        // a quiet refresh failed: keep what is on screen
    if (e && (e.waking || !e.status || e.status >= 500)) {      // asleep or still booting: keep waiting, never an error
      skeleton(true);
      retry = setTimeout(() => load(), 15000);
    } else {
      $('body').removeAttribute('aria-busy');
      $('body').replaceChildren(card('crown', 'The rankings are taking a break', errText(e), h('button', { type: 'button', class: 'ck-btn', onclick: () => load() }, 'Try again')));
      if (e && e.status === 429) retry = setTimeout(() => load(), 20000);
    }
  }
}

// ---------- start ----------
let lastUser = (session.getUser() || {}).username || '', hadToken = !!session.getToken();
session.onChange(() => {
  const now = (session.getUser() || {}).username || '', token = !!session.getToken();
  if (now === lastUser && token === hadToken) return;
  lastUser = now; hadToken = token;
  state.list = null; state.canEdit = false; leaveEdit();      // another account (or nobody): nothing of the last one stays on screen
  paintMeta(); paintTools(); paintDock();
  load();
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && state.list && !state.editing && Date.now() - loadedAt > 120000) load({ quiet: true }); });
addEventListener('beforeunload', (e) => { if (dirty()) { e.preventDefault(); e.returnValue = ''; } });

mountShell(); // the shared header: accent, account chip, Messages, clock, search (opens the home page filtered), ambient background
load();
session.resume();
