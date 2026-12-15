// Profile editor (a sheet with a live preview of the card and of a chat line): basics (display name, pronouns, About me,
// status, picture, banner), name style (color, font, solid / gradient, second color, glow), profile theme, avatar frame
// and profile effect (Nitro-style, free for everyone; the streak-earned ones show a lock until earned), and the block
// list. One updateProfile call per Save with only what changed (profile updates are rate limited); limits are enforced
// before saving.
import { h, openSheet, toast } from '../../ui.js';
import * as data from '../data.js';
import { call } from '../../api.js';
import { AVATARS, BANNERS, PALETTES, pictureFile, ownerPictures } from '../profile-art.js';
import { isDoomBanner, mountDoom } from '../doom.js';
import { planUpload } from '../media.js';
import { FONTS, FRAMES, EFFECTS, FONT_LABELS, FRAME_LABELS, EFFECT_LABELS, cardTheme, isHex, paintName, flairLocked, unlockHint,
  DEFAULT_NAME_COLOR, DEFAULT_NAME_COLOR2 } from '../flair.js';
import { mountEffect } from '../effects.js';
import { checkProfile, profileDiff, PROFILE_FIELDS, LIMITS } from '../perms.js';
import { icon, avatar, nameEl, nameOf, roleMark, stopFrames, finePointer } from './common.js';
import { openEmojiPicker } from './emoji-picker.js';
import { mountCard } from './profile-card.js';

const errText = (e) => { try { return data.chatError(e) || 'Something went wrong'; } catch { return 'Something went wrong'; } };
const SWATCHES = ['#b6a1ff', '#ff95ca', '#c6ff3d', '#3de0ff', '#ffb020', '#62ff8f', '#ffd84a', '#ff7a3d', '#9ee7ff', '#f3f6ff'];
const THEMES = [['#16361f', '#0b1e33', 'Lime night'], ['#0b2b3d', '#071322', 'Deep sea'], ['#3a1408', '#120a0a', 'Ember'], ['#0f3a2c', '#06140f', 'Forest'],
  ['#3a2a06', '#140d03', 'Gold'], ['#12304a', '#0a1420', 'Ice'], ['#1d2433', '#0a0d14', 'Slate'], ['#1a1c22', '#030304', 'Symbiote']];
const TABS = [['profile', 'Profile'], ['gallery', 'Gallery'], ['style', 'Style'], ['frame', 'Frame'], ['effect', 'Effect'], ['blocked', 'Privacy']];

/** cx: { me(), blockedProfiles() -> Profile[], unblock(id) -> Promise, applyProfile(row) } */
export function openProfileEditor(cx, { tab: startTab = 'profile' } = {}) {
  const me = cx.me();
  if (!me) return null;
  const isOwner = () => {
    const current = cx.me();
    return me.role === 'owner' && current?.role === 'owner' && current.id === me.id;
  };
  let usedOwnerOption = false;
  const ownerAllowed = () => {
    if (!isOwner()) { toast('This look is only available to the owner.', 'err'); return false; }
    usedOwnerOption = true;
    return true;
  };
  const orig = Object.fromEntries(PROFILE_FIELDS.map((k) => [k, me[k] ?? null]));
  if (!orig.name_fill) orig.name_fill = 'solid';
  if (!orig.dm_policy) orig.dm_policy = 'everyone';
  orig.name_glow = !!orig.name_glow;
  orig.show_activity = me.show_activity !== false; // 0010: on unless turned off
  const draft = { ...orig };
  const files = { avatar: null, banner: null }; // { file, url } of the person's own picked file
  const pending = new Map(); // discard obsolete conversions when a newer selection wins
  const lifetime = new AbortController();
  const effects = []; // mounted effect previews, stopped on close
  let saving = false;
  let tab = startTab;

  const sheet = openSheet({ title: 'Edit profile', onClose: cleanup });
  sheet.signal = lifetime.signal;
  sheet.el.classList.add('cx-sheet', 'cx-editor');
  const tabs = h('div', { class: 'cx-ed-tabs', role: 'tablist', 'aria-label': 'Profile sections' });
  const panes = {};
  const prefix = sheet.el.getAttribute('aria-labelledby');
  for (const [k] of TABS) panes[k] = h('div', { class: 'cx-ed-pane', role: 'tabpanel', id: prefix + '-' + k, 'aria-labelledby': prefix + '-tab-' + k, dataset: { pane: k } });
  const previewCard = h('div');
  const chatLine = h('div', { class: 'cx-ed-line' });
  const preview = h('aside', { class: 'cx-ed-preview', 'aria-label': 'Preview' }, h('p', { class: 'cx-ed-cap', text: 'Preview' }), previewCard, h('p', { class: 'cx-ed-cap', text: 'In chat' }), chatLine);
  const expand = h('button', { type: 'button', class: 'cx-ed-expand', 'aria-expanded': 'false' }, 'Show full preview');
  expand.addEventListener('click', () => { const on = preview.classList.toggle('open'); expand.setAttribute('aria-expanded', on ? 'true' : 'false'); expand.textContent = on ? 'Show less' : 'Show full preview'; });
  const errEl = h('p', { class: 'fp-err cx-ed-err', role: 'alert' });
  const saveBtn = h('button', { type: 'button', class: 'fp-btn cx-ed-save' }, 'Save');
  const foot = h('div', { class: 'cx-ed-foot' }, errEl, h('button', { type: 'button', class: 'fp-mini', onclick: () => sheet.close() }, 'Cancel'), saveBtn);
  sheet.body.append(h('div', { class: 'cx-ed-grid' }, h('div', { class: 'cx-ed-main' }, tabs, ...Object.values(panes)), h('div', { class: 'cx-ed-side' }, preview, expand)), foot);
  if (me.banned) sheet.body.prepend(h('p', { class: 'cx-ed-banned' }, icon('block'), 'You’re banned from chat, so your profile can’t change right now.'));

  const view = () => ({ ...me, ...draft });
  const fieldErr = new Map(); // field -> <p>
  const errSlot = (field) => { const p = h('p', { class: 'cx-field-err', role: 'alert', dataset: { field } }); fieldErr.set(field, p); return p; };
  const set = (k, v) => { draft[k] = v; refresh(); };

  // ---------- preview ----------
  const card = mountCard(previewCard, view(), { online: true, effectSeed: 7 });
  function drawLine() {
    const p = view();
    const loc = files.avatar ? files.avatar.url : '';
    stopFrames(chatLine);
    chatLine.replaceChildren(h('div', { class: 'cx-msg head cx-ed-msg' },
      h('div', { class: 'cx-gutter' }, avatar(p, { size: 40, frame: 'auto', localSrc: loc })),
      h('div', { class: 'cx-msg-main' }, h('div', { class: 'cx-meta' }, nameEl(p, 'span', 'cx-name'), roleMark(p), h('time', { class: 'cx-time', text: 'Today' })),
        h('div', { class: 'cx-body', text: 'this is how my messages look 😎' }))));
  }

  // ---------- validation + save state ----------
  let raf = 0;
  function refresh() {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      card.update(view(), { localAvatar: files.avatar ? files.avatar.url : '', localBanner: files.banner?.url || '', localPanel: files.banner?.preset === 'doom' });
      drawLine();
      if (tab === 'style') { drawFonts(); drawPalettes(); }
      validate();
    });
  }
  function validate() {
    const errs = checkProfile(draft);
    for (const [f, p] of fieldErr) { const e = errs.find((x) => x.field === f); p.textContent = e ? e.message : ''; }
    const dirty = Object.keys(profileDiff(orig, draft)).length > 0 || !!files.avatar || !!files.banner;
    saveBtn.disabled = saving || pending.size > 0 || !!errs.length || !dirty || !!me.banned;
    saveBtn.textContent = saving ? 'Saving…' : pending.size ? 'Preparing…' : 'Save';
    return errs;
  }

  // ---------- small form helpers ----------
  function text(field, label, max, { area = false, placeholder = '' } = {}) {
    const input = h(area ? 'textarea' : 'input', { class: area ? 'cx-field-ta' : 'cx-field', maxlength: String(max), placeholder, 'aria-label': label, dataset: { field }, rows: area ? '4' : null });
    input.value = draft[field] || '';
    const count = h('span', { class: 'cx-count' });
    const draw = () => { const n = [...input.value].length; count.textContent = n + ' / ' + max; count.classList.toggle('bad', n > max); };
    input.addEventListener('input', () => { draw(); set(field, input.value.trim() || null); });
    draw();
    return h('div', { class: 'cx-ed-field' }, h('label', { class: 'cx-label' }, label, count), input, errSlot(field));
  }
  function colorField(field, label, { fallback = DEFAULT_NAME_COLOR, none = 'Default', swatches = SWATCHES } = {}) {
    const input = h('input', { type: 'color', class: 'cx-color', 'aria-label': label, dataset: { field } });
    const reset = h('button', { type: 'button', class: 'cx-chip', 'aria-pressed': 'false' }, none);
    const sw = h('div', { class: 'cx-swatches' }, ...swatches.map((c) => h('button', { type: 'button', class: 'cx-swatch', style: '--sw:' + c, title: c, 'aria-label': label + ' ' + c, dataset: { color: c }, onclick: () => { set(field, c); draw(); } })));
    const draw = () => {
      input.value = isHex(draft[field]) ? draft[field] : fallback;
      reset.setAttribute('aria-pressed', draft[field] ? 'false' : 'true');
      reset.classList.toggle('on', !draft[field]);
      for (const b of sw.children) {
        const active = b.dataset.color === draft[field];
        b.classList.toggle('on', active);
        b.setAttribute('aria-pressed', String(active));
      }
    };
    input.addEventListener('input', () => { set(field, input.value.toLowerCase()); draw(); });
    reset.addEventListener('click', () => { set(field, null); draw(); });
    draw();
    const wrap = h('div', { class: 'cx-ed-field' }, h('label', { class: 'cx-label', text: label }), h('div', { class: 'cx-color-row' }, input, reset, sw.childElementCount ? sw : null), errSlot(field));
    wrap._draw = draw;
    return wrap;
  }
  // ---------- Gallery ----------
  const pictureTools = {};
  function pictureField(kind, presets) {
    const isAv = kind === 'avatar', field = kind + '_path';
    const label = isAv ? 'Profile picture' : 'Banner';
    const input = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', hidden: true, 'aria-hidden': 'true', tabindex: '-1', dataset: { upload: kind } });
    const err = h('p', { class: 'cx-field-err', role: 'alert' });
    const remove = h('button', { type: 'button', class: 'cx-chip', 'aria-label': isAv ? 'Remove picture' : 'Remove banner' }, 'Remove');
    const undo = h('button', { type: 'button', class: 'cx-chip', 'aria-label': 'Undo ' + label.toLowerCase() + ' change' }, 'Undo');
    const choices = h('div', { class: 'cx-ed-gallery', role: 'group', 'aria-label': label + ' presets', dataset: { kind } });
    const buttons = [];
    const draw = () => {
      const savedPanel = !isAv && !files.banner && isDoomBanner(view());
      const selected = savedPanel ? 'doom' : files[kind]?.preset;
      for (const b of buttons) {
        const active = b.dataset.preset === selected;
        b.setAttribute('aria-pressed', String(active));
        if (b.dataset.preset === 'doom') b.querySelector('.cx-ed-feature-btn').textContent = active ? 'Selected' : 'Use banner';
        b.setAttribute('aria-busy', String(b.dataset.preset === pending.get(kind)?.id));
      }
      remove.hidden = !(files[kind] || draft[field]);
      undo.hidden = !pending.has(kind) && !files[kind] && draft[field] === orig[field];
      validate();
    };
    function replace(file, preset) {
      pending.delete(kind);
      err.textContent = '';
      if (files[kind]) URL.revokeObjectURL(files[kind].url);
      files[kind] = file ? { file, url: URL.createObjectURL(file), preset } : null;
      draw();
      refresh();
    }
    async function choose(preset) {
      const restricted = !presets.includes(preset);
      if (restricted && !ownerAllowed()) return;
      err.textContent = '';
      const request = { id: preset.id };
      pending.set(kind, request);
      draw();
      try {
        const file = await pictureFile(preset);
        if (pending.get(kind) !== request) return;
        if (restricted && !isOwner()) throw new Error('Owner required');
        replace(file, preset.id);
      } catch {
        if (pending.get(kind) !== request) return;
        pending.delete(kind);
        err.textContent = 'Couldn’t prepare this image. Try another or upload your own.';
        draw();
      }
    }
    function option(preset) {
      const button = h('button', { type: 'button', class: 'cx-ed-art', title: preset.label, 'aria-label': preset.label,
        dataset: { preset: preset.id }, onclick: () => choose(preset) },
      h('img', { src: preset.src, alt: '', decoding: 'async' }),
      h('span', { class: 'cx-ed-tick', 'aria-hidden': 'true' }, icon('check')));
      buttons.push(button);
      return button;
    }
    choices.append(...presets.map(option));
    pictureTools[kind] = { option, choose, draw };
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      input.value = '';
      if (!file || lifetime.signal.aborted) return;
      const plan = planUpload({ type: file.type, size: file.size }, kind);
      if (!plan.ok) { err.textContent = plan.reason; return; }
      replace(file);
    });
    remove.addEventListener('click', () => { draft[field] = null; replace(null); });
    undo.addEventListener('click', () => { draft[field] = orig[field]; replace(null); });
    const pick = h('button', { type: 'button', class: 'cx-ed-upload', 'aria-label': isAv ? 'Upload picture' : 'Upload banner', onclick: () => input.click() }, icon('camera'), 'Upload');
    draw();
    return h('div', { class: 'cx-ed-field' },
      h('div', { class: 'cx-ed-art-head' }, h('h3', { class: 'cx-label', text: label }), undo, remove, pick, input), choices,
      h('p', { class: 'cx-hint', text: isAv ? 'PNG, JPEG, WebP or GIF. GIFs up to 4 MB.' : '1500 × 600 works best. GIFs up to 6 MB.' }), err);
  }
  const bannerColor = colorField('banner_color', 'Banner color', { fallback: '#362657', none: 'None', swatches: ['#7252be', '#506fc2', '#158e95', '#c25473', '#bf672f', '#12304a', '#1d2433', '#07080b'] });
  panes.gallery.append(pictureField('avatar', AVATARS), pictureField('banner', BANNERS), bannerColor,
    h('p', { class: 'cx-hint cx-ed-color-note', text: 'Remove your banner to show its solid color.' }));

  // ---------- Profile ----------
  const statusBtn = h('button', { type: 'button', class: 'cx-emoji-pick', 'aria-label': 'Status emoji', 'aria-haspopup': 'dialog', dataset: { field: 'status_emoji' } });
  const statusClear = h('button', { type: 'button', class: 'cx-iconbtn sm', 'aria-label': 'Clear status emoji', title: 'Clear' }, icon('x'));
  const drawStatus = () => { statusBtn.replaceChildren(draft.status_emoji ? document.createTextNode(draft.status_emoji) : icon('react')); statusClear.hidden = !draft.status_emoji; };
  statusBtn.addEventListener('click', () => openEmojiPicker(statusBtn, { label: 'Status emoji', onPick: (e) => { set('status_emoji', e); drawStatus(); } }));
  statusClear.addEventListener('click', () => { set('status_emoji', null); drawStatus(); });
  drawStatus();
  const statusText = text('status_text', 'Custom status', LIMITS.status_text, { placeholder: 'What are you up to?' });
  statusText.querySelector('input').before(h('div', { class: 'cx-ed-status' }, statusBtn, statusClear));
  statusText.querySelector('.cx-ed-status').append(statusText.querySelector('input'));
  panes.profile.append(
    h('button', { type: 'button', class: 'cx-ed-gallery-link', onclick: () => { setTab('gallery'); tabs.querySelector('.on').focus(); } },
      h('span', { class: 'cx-ed-samples', 'aria-hidden': 'true' }, AVATARS.slice(0, 3).map(a => h('img', { src: a.src, alt: '' }))),
      h('span', {}, h('b', { text: 'Pictures & banners' }), h('small', { text: 'Browse the gallery or upload your own' })), icon('chev')),
    text('display_name', 'Display name', LIMITS.display_name, { placeholder: me.name || me.username }),
    text('pronouns', 'Pronouns', LIMITS.pronouns, { placeholder: 'they/them' }),
    text('about', 'About me', LIMITS.about, { area: true, placeholder: 'A little about you' }),
    statusText, errSlot('status_emoji'));

  // ---------- Style ----------
  const fillSeg = h('div', { class: 'cx-seg', role: 'radiogroup', 'aria-label': 'Name fill' });
  const second = colorField('name_color2', 'Second color', { fallback: DEFAULT_NAME_COLOR2, none: 'Cyan' });
  const drawFill = () => {
    fillSeg.replaceChildren(...[['solid', 'Solid'], ['gradient', 'Gradient']].map(([k, label]) => h('button', { type: 'button', role: 'radio', class: 'cx-seg-b' + (draft.name_fill === k ? ' on' : ''),
      'aria-checked': draft.name_fill === k ? 'true' : 'false', dataset: { fill: k }, onclick: () => { set('name_fill', k); drawFill(); } }, label)));
    second.hidden = draft.name_fill !== 'gradient';
  };
  drawFill();
  const glow = h('input', { type: 'checkbox', role: 'switch', dataset: { field: 'name_glow' } });
  glow.checked = !!draft.name_glow;
  glow.addEventListener('change', () => set('name_glow', glow.checked));
  const fonts = h('div', { class: 'cx-ed-fonts', role: 'radiogroup', 'aria-label': 'Name font' });
  const fontHint = h('p', { class: 'cx-hint cx-ed-fonthint', text: 'Symbiote paints your name in living black goo. Your name color is its accent (with Gradient, it runs into the second color).' });
  // built once; the samples repaint in place (keeps keyboard focus) whenever the name style changes
  const drawFonts = () => {
    if (!fonts.childElementCount) {
      fonts.append(...FONTS.map((f) => h('button', { type: 'button', role: 'radio', class: 'cx-ed-font', dataset: { font: f }, onclick: () => set('name_font', f) },
        h('span', { class: 'cx-ed-font-name' }), h('small', { text: FONT_LABELS[f] }))));
    }
    const cur = draft.name_font || 'outfit';
    for (const b of fonts.children) {
      const f = b.dataset.font, sample = b.firstChild;
      sample.textContent = nameOf(view());
      sample.removeAttribute('style');
      paintName(sample, { ...view(), name_font: f });
      b.classList.toggle('on', f === cur);
      b.setAttribute('aria-checked', f === cur ? 'true' : 'false');
    }
    fontHint.hidden = cur !== 'symbiote';
  };
  const themeRow = h('div', { class: 'cx-ed-themes' });
  const drawThemes = () => {
    themeRow.replaceChildren(h('button', { type: 'button', class: 'cx-ed-theme none' + (!draft.theme_a && !draft.theme_b ? ' on' : ''), onclick: () => { draft.theme_a = null; draft.theme_b = null; refresh(); drawThemes(); drawThemeColors(); } }, h('span', { text: 'None' })),
      ...THEMES.map(([a, b, label]) => h('button', { type: 'button', class: 'cx-ed-theme' + (draft.theme_a === a && draft.theme_b === b ? ' on' : ''), style: `--ta:${a};--tb:${b}`, title: label, 'aria-label': 'Theme ' + label,
        onclick: () => { draft.theme_a = a; draft.theme_b = b; refresh(); drawThemes(); drawThemeColors(); } }, h('span', { text: label }))));
  };
  const themeA = colorField('theme_a', 'Top color', { fallback: '#16361f', none: 'None', swatches: [] });
  const themeB = colorField('theme_b', 'Bottom color', { fallback: '#0b1e33', none: 'None', swatches: [] });
  const drawThemeColors = () => { themeA._draw(); themeB._draw(); };
  for (const el of [themeA, themeB]) el.querySelector('input').addEventListener('input', () => drawThemes());
  const primary = colorField('name_color', 'Name color');
  const palettes = h('div', { class: 'cx-ed-palettes', role: 'group', 'aria-label': 'Color palettes' });
  const emerald = { label: 'Emerald Sovereign', values: {
    name_color: '#64ffad', name_color2: '#fbd97b', name_fill: 'gradient', theme_a: '#0c443c', theme_b: '#06131e', banner_color: '#08644e',
  } };
  const paletteOptions = isOwner() ? [emerald, ...PALETTES] : PALETTES;
  function applyColors(values) {
    Object.assign(draft, values);
    for (const field of [primary, second, bannerColor]) field._draw();
    drawFill(); drawThemes(); drawThemeColors(); refresh();
  }
  for (const { label, values } of paletteOptions) {
    palettes.append(h('button', { type: 'button', class: 'cx-ed-palette', dataset: { palette: label },
      style: `--ta:${values.theme_a};--tb:${values.theme_b};--a:${values.name_color};--b:${values.name_color2};--c:${values.banner_color}`,
      onclick: () => {
        if (values !== emerald.values || ownerAllowed()) applyColors(values);
      } }, h('span', { text: label }), h('i', { 'aria-hidden': 'true' })));
  }
  function drawPalettes() {
    paletteOptions.forEach(({ values }, i) => {
      const on = Object.entries(values).every(([k, v]) => draft[k] === v);
      palettes.children[i].setAttribute('aria-pressed', String(on));
    });
  }
  panes.style.append(
    h('div', { class: 'cx-ed-field' }, h('h3', { class: 'cx-label', text: 'Color palettes' }), palettes,
      h('p', { class: 'cx-hint', text: 'Match your name gradient, card and banner color. Your images stay in place.' })),
    primary,
    h('div', { class: 'cx-ed-field' }, h('label', { class: 'cx-label', text: 'Fill' }), fillSeg),
    second,
    h('label', { class: 'cx-check cx-switch' }, glow, h('span', {}, h('b', { text: 'Glow' }), ' A soft neon glow around your name')),
    h('div', { class: 'cx-ed-field' }, h('label', { class: 'cx-label', text: 'Font' }), fonts, fontHint, errSlot('name_font')),
    h('div', { class: 'cx-ed-field' }, h('label', { class: 'cx-label', text: 'Profile theme' }), themeRow, h('div', { class: 'cx-ed-two' }, themeA, themeB)));

  // ---------- Frame ----------
  const frames = h('div', { class: 'cx-ed-frames', role: 'radiogroup', 'aria-label': 'Avatar frame' });
  // Earned flair still shows (so people see what a streak gets them), dimmed, with a lock and what unlocks it; picking it
  // only says so. The database refuses it too until the Bing Ball server has recorded it as earned.
  const lockedTile = (id, label, art, kind) => h('button', { type: 'button', role: 'radio', class: 'cx-ed-tile locked' + (kind === 'effect' ? ' fx' : ''), 'aria-checked': 'false',
    'aria-disabled': 'true', title: unlockHint(id), 'aria-label': label + ', locked. ' + unlockHint(id) + ' to unlock it.', dataset: { [kind]: id, locked: '' },
    onclick: () => toast(unlockHint(id) + ' to unlock ' + label + '.') },
  art, h('span', { class: 'cx-ed-lock', 'aria-hidden': 'true' }, icon('lock')), h('small', { text: label }), h('small', { class: 'cx-ed-unlock', text: unlockHint(id) }));
  const drawFrames = () => {
    const loc = files.avatar ? files.avatar.url : '';
    stopFrames(frames);
    frames.replaceChildren(...[null, ...FRAMES].map((id) => {
      const on = (draft.frame || null) === id;
      const art = h('span', { class: 'cx-ed-tile-art' }, avatar({ ...view(), frame: id }, { size: 64, frame: 'auto', localSrc: loc }));
      if (id && !on && flairLocked(me, id)) return lockedTile(id, FRAME_LABELS[id], art, 'frame');
      return h('button', { type: 'button', role: 'radio', class: 'cx-ed-tile' + (on ? ' on' : ''), 'aria-checked': on ? 'true' : 'false', dataset: { frame: id || 'none' },
        onclick: () => { set('frame', id); for (const b of frames.children) { if ('locked' in b.dataset) continue; const yes = b.dataset.frame === (id || 'none'); b.classList.toggle('on', yes); b.setAttribute('aria-checked', yes ? 'true' : 'false'); } } },
      art, h('small', { text: id ? FRAME_LABELS[id] : 'None' }));
    }));
  };
  panes.frame.append(h('p', { class: 'cx-hint', text: 'Frames animate on your card. In chat they move when someone hovers your messages.' }), frames, errSlot('frame'));

  // ---------- Effect ----------
  const fx = h('div', { class: 'cx-ed-effects', role: 'radiogroup', 'aria-label': 'Profile effect' });
  let fxDrawn = false;
  const drawEffects = () => {
    for (const e of effects.splice(0)) e.stop();
    const theme = cardTheme(view());
    fx.replaceChildren(...[null, ...EFFECTS].map((id, i) => {
      const on = (draft.effect || null) === id;
      const art = h('span', { class: 'cx-ed-fx-art', style: theme ? 'background:' + theme : '' });
      const b = id && !on && flairLocked(me, id) ? lockedTile(id, EFFECT_LABELS[id], art, 'effect')
        : h('button', { type: 'button', role: 'radio', class: 'cx-ed-tile fx' + (on ? ' on' : ''), 'aria-checked': on ? 'true' : 'false', dataset: { effect: id || 'none' },
          onclick: () => { set('effect', id); for (const x of fx.children) { if ('locked' in x.dataset) continue; const yes = x.dataset.effect === (id || 'none'); x.classList.toggle('on', yes); x.setAttribute('aria-checked', yes ? 'true' : 'false'); } } },
        art, h('small', { text: id ? EFFECT_LABELS[id] : 'None' }));
      if (id) effects.push(mountEffect(art, id, { seed: 11 + i, role: me.role, accent: isHex(draft.name_color) ? draft.name_color : undefined }));
      return b;
    }));
    fxDrawn = true;
  };
  panes.effect.append(h('p', { class: 'cx-hint', text: 'Effects play over your profile card when someone opens it.' }), fx, errSlot('effect'));

  // Owner-only variants use the profile's existing frame/effect and accent fields. The server separately
  // checks ownership before releasing any images. A failed image request never blocks the editor.
  let loadOwnerArt = null;
  if (isOwner()) {
    const feature = h('section', { class: 'cx-ed-feature', 'aria-label': emerald.label });
    const art = h('div', { class: 'cx-ed-private-art' });
    const apply = h('button', { type: 'button', class: 'cx-ed-feature-btn', disabled: true }, 'Apply look');
    const description = h('p', { class: 'cx-hint', text: 'Helmet, citadel, colors, frame and lightning' });
    const retry = h('button', { type: 'button', class: 'cx-chip', hidden: true, onclick: () => loadOwnerArt() }, 'Retry');
    feature.append(art, h('div', { class: 'cx-ed-feature-copy' }, h('strong', { text: emerald.label }), description), apply, retry);
    panes.gallery.prepend(feature);
    let pictures;
    loadOwnerArt = async () => {
      if (!isOwner()) return;
      loadOwnerArt = null;
      retry.hidden = true;
      apply.hidden = false;
      art.setAttribute('aria-busy', 'true');
      try {
        const response = await call('/api/fp/owner-art', { auth: true, timeout: 18000 });
        if (!isOwner() || lifetime.signal.aborted) return;
        pictures = ownerPictures(response);
        for (const kind of ['banner', 'avatar']) {
          const button = pictureTools[kind].option(pictures[kind]);
          button.dataset.kind = kind;
          art.append(button);
          pictureTools[kind].draw();
        }
        if (pictures.panel) {
          const panel = pictureTools.banner.option(pictures.panel);
          panel.classList.add('cx-ed-panel');
          const thumb = h('span', { class: 'cx-ed-panel-thumb', 'aria-hidden': 'true' }, panel.querySelector('img'));
          panel.prepend(thumb, h('span', { class: 'cx-ed-feature-copy' }, h('strong', { text: 'Doom' }),
            h('span', { class: 'cx-hint', text: 'Animated banner' })), h('span', { class: 'cx-ed-feature-btn' }));
          feature.after(panel);
          pictureTools.banner.draw();
          mountDoom(thumb);
        }
        description.textContent = 'Pick either image or apply the full set with lightning and a frame.';
        apply.disabled = false;
      } catch {
        if (lifetime.signal.aborted) return;
        description.textContent = 'Art unavailable. Colors, frame and effect still work.';
        retry.hidden = false;
        apply.hidden = true;
        loadOwnerArt = retryLoad;
      } finally { art.setAttribute('aria-busy', 'false'); }
    };
    const retryLoad = loadOwnerArt;
    apply.addEventListener('click', () => {
      if (!pictures || !ownerAllowed()) return;
      applyColors(emerald.values);
      Object.assign(draft, { name_font: 'orbitron', name_glow: true, frame: 'circuit', effect: 'lightning' });
      glow.checked = true;
      pictureTools.avatar.choose(pictures.avatar);
      pictureTools.banner.choose(pictures.banner);
    });
    for (const [field, id, label] of [['frame', 'circuit', 'Use frame'], ['effect', 'lightning', 'Use effect']]) {
      const use = h('button', { type: 'button', class: 'cx-ed-feature-btn', dataset: { sovereign: field }, onclick: () => {
        if (!ownerAllowed()) return;
        draft.name_color = emerald.values.name_color;
        primary._draw();
        set(field, id);
        if (field === 'frame') drawFrames(); else drawEffects();
      } }, label);
      panes[field].prepend(h('div', { class: 'cx-ed-feature' }, h('div', { class: 'cx-ed-feature-copy' },
        h('strong', { text: emerald.label }), h('p', { class: 'cx-hint', text: 'Also sets your name accent to emerald.' })), use));
    }
  }

  // ---------- Blocked ----------
  const blockedList = h('div', { class: 'cx-ed-blocked' });
  function drawBlocked() {
    const list = cx.blockedProfiles();
    if (!list.length) { blockedList.replaceChildren(h('p', { class: 'cx-hint', text: 'You haven’t blocked anyone. Blocked people can’t DM you or add you to groups, and their messages are hidden for you.' })); return; }
    blockedList.replaceChildren(...list.map((p) => {
      const b = h('button', { type: 'button', class: 'fp-mini' }, 'Unblock');
      b.addEventListener('click', async () => { b.disabled = true; try { await cx.unblock(p.id); toast('Unblocked ' + nameOf(p)); drawBlocked(); } catch (e) { b.disabled = false; toast(errText(e), 'err'); } });
      return h('div', { class: 'cx-ed-brow', dataset: { uid: p.id } }, avatar(p, { size: 32 }), h('span', { class: 'cx-pp-text' }, nameEl(p, 'span', 'cx-name', { plain: true }), h('small', { text: '@' + (p.username || '') })), b);
    }));
  }
  const dmSeg = h('div', { class: 'cx-seg cx-ed-dmseg', role: 'radiogroup', 'aria-label': 'Who can DM you' });
  const dmNote = h('p', { class: 'cx-hint' });
  const drawDm = () => {
    dmSeg.replaceChildren(...[['everyone', 'Everyone'], ['friends', 'Friends only']].map(([k, label]) => h('button', { type: 'button', role: 'radio', class: 'cx-seg-b' + (draft.dm_policy === k ? ' on' : ''),
      'aria-checked': draft.dm_policy === k ? 'true' : 'false', dataset: { dm: k }, onclick: () => { set('dm_policy', k); drawDm(); } }, label)));
    dmNote.textContent = draft.dm_policy === 'friends' ? 'Only your friends can start a DM or add you to a group. Hallpass can always message you back.' : 'Anyone can start a DM with you (people you block can’t).';
  };
  drawDm();
  // Friends' activity (0010): the home page's "Friends playing now" row and its Join button
  const act = h('input', { type: 'checkbox', role: 'switch', dataset: { field: 'show_activity' } });
  act.checked = draft.show_activity !== false;
  const actNote = h('p', { class: 'cx-hint' });
  const drawAct = () => {
    actNote.textContent = draft.show_activity !== false
      ? 'Your friends see the game you have open on Free Period, and can join your room.'
      : 'Nobody sees what you’re playing.';
  };
  act.addEventListener('change', () => { set('show_activity', act.checked); drawAct(); });
  drawAct();
  panes.blocked.append(h('div', { class: 'cx-ed-field' }, h('label', { class: 'cx-label', text: 'DMs from' }), dmSeg, dmNote, errSlot('dm_policy')),
    h('div', { class: 'cx-ed-field' }, h('label', { class: 'cx-check cx-switch' }, act, h('span', {}, h('b', { text: 'Show friends what I’m playing' }))), actNote, errSlot('show_activity')),
    h('h3', { class: 'cx-sheet-sub', text: 'Blocked people' }), h('p', { class: 'cx-hint', text: 'Unblocking takes effect right away.' }), blockedList);

  // ---------- tabs ----------
  tabs.append(...TABS.map(([key, label]) => h('button', { type: 'button', role: 'tab', class: 'cx-ed-tab',
    id: prefix + '-tab-' + key, 'aria-controls': prefix + '-' + key, dataset: { tab: key }, onclick: () => setTab(key) }, label)));
  tabs.addEventListener('keydown', (e) => {
    const index = TABS.findIndex(([key]) => key === tab);
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: TABS.length - 1 }[e.key];
    if (next == null) return;
    e.preventDefault();
    const button = tabs.children[(next + TABS.length) % TABS.length];
    setTab(button.dataset.tab);
    button.focus();
  });
  function setTab(k) {
    if (tab !== k) sheet.body.querySelector('.cx-ed-grid').scrollTop = 0;
    tab = k;
    if (k === 'gallery' && loadOwnerArt) loadOwnerArt();
    for (const b of tabs.children) {
      const active = b.dataset.tab === k;
      b.setAttribute('aria-selected', String(active));
      b.tabIndex = active ? 0 : -1;
      b.classList.toggle('on', active);
    }
    for (const [key, pane] of Object.entries(panes)) pane.hidden = key !== k;
    if (k === 'style') { drawFonts(); drawThemes(); drawPalettes(); }
    if (k !== 'frame' && frames.childElementCount) { stopFrames(frames); frames.replaceChildren(); }
    if (k === 'frame') drawFrames();
    if (k === 'effect') drawEffects();
    else if (fxDrawn) { for (const e of effects.splice(0)) e.stop(); fxDrawn = false; fx.replaceChildren(); }
    if (k === 'blocked') drawBlocked();
  }
  setTab(tab);
  drawLine();
  validate();

  saveBtn.addEventListener('click', async () => {
    if (saving || pending.size || me.banned || validate().length || saveBtn.disabled) return;
    sheet.body.querySelector('.cx-ed-grid').inert = true;
    saving = true; errEl.textContent = ''; validate();
    try {
      if (usedOwnerOption) {
        const current = isOwner() ? await data.getProfile(me.id) : null;
        if (!isOwner() || current?.id !== me.id || current.role !== 'owner') {
          throw { reason: 'This look requires the owner account. Reopen the editor to continue.' };
        }
      }
      const patch = profileDiff(orig, draft);
      if (files.avatar) patch.avatar_path = (await data.uploadAvatar(files.avatar.file)).path;
      if (files.banner) patch.banner_path = (await data.uploadBanner(files.banner.file, { panel: files.banner.preset === 'doom' })).path;
      let row = null;
      if (Object.keys(patch).length) row = await data.updateProfile(patch);
      cx.applyProfile(row && row.id ? row : { ...me, ...patch });
      saving = false;
      sheet.close();
      toast('Profile saved');
    } catch (e) {
      saving = false;
      sheet.body.querySelector('.cx-ed-grid').inert = false;
      errEl.textContent = (e && e.reason) || errText(e);
      validate();
    }
  });

  function cleanup() {
    lifetime.abort();
    pending.clear();
    stopFrames(chatLine);
    stopFrames(frames);
    if (raf) cancelAnimationFrame(raf);
    card.stop();
    for (const e of effects.splice(0)) e.stop();
    for (const k of ['avatar', 'banner']) if (files[k]) URL.revokeObjectURL(files[k].url);
  }
  if (finePointer()) { const f = panes[tab].querySelector('input:not([hidden]), textarea') || panes[tab].querySelector('button:not([hidden])'); if (f) f.focus(); }
  return sheet;
}
