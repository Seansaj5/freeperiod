import * as session from './session.js';
import { call, WAKE_TIMEOUT } from './api.js';
import { h, openSheet, toast, errText } from './ui.js';
import { icon } from './icons.js';
import { depthSleeve, landscape } from './pitch-cover.js?v=pitch1';
import { draftFor, limits, pitchBody, problem } from './pitch-model.js?v=pitch1';

const steps = ['Idea', 'Play', 'Vibe', 'Review'];
const groups = [['title', 'genre', 'gameplay'], ['players', 'length', 'controls', 'goal'], ['twist', 'style', 'extra']];
const labels = {
  title: 'Game title', genre: 'Genre', gameplay: 'What do players do?',
  players: 'Players', length: 'Round length', controls: 'Device & controls', goal: 'How do you win or progress?',
  twist: 'What makes it fun?', style: 'Look & sound', extra: 'Inspiration or extra ideas',
};
const examples = {
  title: 'Skybound', genre: 'Pick or type a genre', gameplay: 'Surf between floating islands, collect storm clouds and trade them for faster boards.',
  controls: 'Swipe on a phone or steer with the arrow keys.',
  goal: 'Reach the last island before the storm catches you.',
  twist: 'Ride closer to lightning for a risky speed boost.',
  style: 'Bright pixel skies, synth beats and rolling thunder.',
  extra: 'Any games, maps or moments you’d love to see?',
};
const options = {
  genre: ['Arcade', 'Adventure', 'Party', 'Puzzle', 'Racing', 'Sports', 'Strategy', 'Survival'],
  players: ['Solo', '1 vs 1', 'Co-op', 'Teams', 'Free-for-all'],
  length: ['Under 1 min', '1–5 min', '5–15 min', '15+ min', 'Endless'],
};
const palettes = [['Sunset', 0], ['Glacier', -68], ['Ember', 65], ['Lagoon', 190]];
const pending = new Set();
const button = (cls, onclick, ...kids) => h('button', { type: 'button', class: cls, onclick }, kids);

export function openPitch() {
  const user = session.userKey();
  if (pending.has(user)) return toast('Still sending your game idea…');
  const storage = draftFor(user);
  const { draft } = storage;
  const data = draft.fields;
  const sheet = openSheet({ title: 'Suggest a game', onClose: () => unsubscribe() });
  const unsubscribe = session.onChange(() => { if (session.userKey() !== user) sheet.close(); });
  sheet.el.classList.add('pitch-sheet');

  const title = h('strong');
  const category = h('small');
  const swatches = h('div', { class: 'pitch-swatches', role: 'group', 'aria-label': 'Preview colors' });
  const cover = h('div', { class: 'pitch-cover', 'aria-hidden': 'true' }, landscape(), title, category);
  const status = h('span', {}, storage.restored ? 'Draft restored' : 'Drafts stay on this device');
  const clear = button('pitch-clear', () => {
    const cancel = button('pitch-clear', () => { draftLine.replaceChildren(status, clear); clear.focus(); }, 'Keep');
    const discard = button('pitch-clear', () => {
      for (const key of Object.keys(data)) data[key] = '';
      draft.hue = 0;
      draftLine.replaceChildren(status, clear);
      save();
      go(0);
    }, 'Discard');
    draftLine.replaceChildren('Clear draft?', cancel, discard);
    cancel.focus();
  }, 'Clear');
  clear.hidden = !storage.restored;
  const draftLine = h('div', { class: 'pitch-status' }, status, clear);
  const side = h('div', { class: 'pitch-side' }, depthSleeve(cover), swatches, draftLine);
  palettes.forEach(([name, hue]) => {
    const swatch = button('', () => { draft.hue = hue; save(); });
    swatch.title = name;
    swatch.setAttribute('aria-label', name + ' preview');
    swatch.style.setProperty('--hue', hue + 'deg');
    swatches.append(swatch);
  });
  function preview() {
    title.textContent = data.title.trim() || 'Your game';
    title.classList.toggle('long', title.textContent.length > 20);
    category.textContent = data.genre.trim() || 'Free Period';
    cover.style.setProperty('--hue', draft.hue + 'deg');
    [...swatches.children].forEach((el, i) => el.setAttribute('aria-pressed', String(palettes[i][1] === draft.hue)));
  }
  function save() {
    preview();
    const local = storage.save();
    clear.hidden = !Object.values(data).some(Boolean);
    status.textContent = clear.hidden ? 'Drafts stay on this device' :
      local ? 'Draft saved locally' : 'Draft in this tab only';
  }

  let step = 0, sending = false;
  const track = h('div', { class: 'pitch-track', role: 'group', 'aria-label': 'Pitch steps' });
  const page = h('div', { class: 'pitch-page' });
  const error = h('p', { class: 'fp-err', role: 'alert' });
  const actions = h('div', { class: 'pitch-actions' });
  const form = h('form', { class: 'pitch-form', novalidate: true, onsubmit: e => {
    e.preventDefault();
    if (step < 3) go(step + 1);
  } }, track, page, error, actions);
  sheet.body.append(side, form);
  const nodes = steps.map((name, i) => {
    const node = button('', () => go(i), h('span', {}, i+1), name);
    track.append(node);
    return node;
  });

  function field(key) {
    const id = 'pitch-' + key;
    const count = h('small');
    const warning = h('span', { class: 'fp-err', id: id+'-error', role: 'alert' });
    const label = h('label', { for: id }, labels[key]);
    const required = key === 'title' || key === 'gameplay';
    const input = h(['title','genre'].includes(key) ? 'input' : 'textarea', {
      id, name: key, autocomplete: 'off', placeholder: examples[key], rows: key === 'gameplay' ? 4 : 2,
      required, 'aria-describedby': id+'-error', list: key === 'genre' ? 'genres' : null,
    });
    input.value = data[key];
    function refresh() {
      const bad = problem(key, input.value);
      count.textContent = input.value.length + '/' + limits[key];
      if (!bad || input.getAttribute('aria-invalid') === 'true' || input.value.length > limits[key]) {
        warning.textContent = bad;
        input.setAttribute('aria-invalid', String(!!bad));
      }
    }
    input.addEventListener('input', () => { data[key] = input.value; refresh(); save(); });
    refresh();
    const list = key === 'genre' && h('datalist', { id: 'genres' }, options.genre.map(value => h('option', { value })));
    return h('div', { class: 'pitch-field' }, h('div', {}, label, key === 'genre' ? h('small', {}, 'Optional') : count), input, list, warning);
  }

  function choices(key) {
    const row = h('div', { class: 'pitch-options', role: 'group', 'aria-label': labels[key] });
    for (const value of options[key]) {
      const chip = button('', () => {
        data[key] = data[key] === value ? '' : value;
        for (const option of row.children) option.setAttribute('aria-pressed', String(option.textContent === data[key]));
        save();
      }, value);
      chip.setAttribute('aria-pressed', String(data[key] === value));
      row.append(chip);
    }
    return h('div', { class: 'pitch-field' }, h('b', {}, labels[key]), row);
  }

  function review() {
    const summary = h('dl', { class: 'pitch-review' });
    groups.forEach((keys, i) => {
      for (const key of keys) {
        if (!data[key].trim()) continue;
        const edit = button('', () => go(i), icon('edit'));
        edit.setAttribute('aria-label', 'Edit ' + labels[key]);
        summary.append(h('dt', {}, labels[key], edit), h('dd', {}, data[key].trim()));
      }
    });
    return summary;
  }

  function go(target, initial = false) {
    if (sending) return;
    const invalid = groups.slice(0, target).flat().find(key => problem(key, data[key]));
    step = invalid ? groups.findIndex(keys => keys.includes(invalid)) : target;
    track.style.setProperty('--progress', (step / 3 * 100) + '%');
    nodes.forEach((node, i) => {
      node.setAttribute('aria-current', i === step ? 'step' : 'false');
      node.classList.toggle('past', i < step);
      node.firstChild.replaceChildren(i < step ? icon('check') : String(i+1));
    });
    const heading = h('h3', { tabindex: '-1' }, ['Pitch your idea', 'How it plays', 'Give it personality', 'Ready to send?'][step]);
    const note = ['Start with a title and the basics. You can add details next.', 'Optional · Pick what fits your game.', 'Optional · Help Sean picture a round.', 'Sean will get these details. The cover is just a preview.'][step];
    const content = step === 3 ? review() : groups[step].map(key => ['players', 'length'].includes(key) ? choices(key) : field(key));
    page.replaceChildren(h('div', { class: 'pitch-slide' }, h('div', {}, heading, h('p', {}, note)), content));
    error.textContent = '';
    const primary = button('pitch-next', () => step === 3 ? send() : go(step+1),
      ['Add details', 'Next', 'Review', 'Send idea'][step], icon(step === 3 ? 'megaphone' : 'arrow'));
    actions.replaceChildren(step ? button('pitch-back', () => go(step-1), icon('chevL'), 'Back') :
      button('pitch-back', () => go(3), 'Skip to review'), primary);
    sheet.el.scrollTop = page.scrollTop = 0;
    if (invalid) {
      const input = form.elements.namedItem(invalid);
      input.setAttribute('aria-invalid', 'true');
      form.querySelector('#pitch-' + invalid + '-error').textContent = problem(invalid, data[invalid]);
      input.focus();
    } else if (!initial) heading.focus({ preventScroll: true });
  }

  async function send() {
    if (sending || session.userKey() !== user) return;
    sending = true;
    pending.add(user);
    error.textContent = '';
    const submit = actions.lastChild;
    submit.textContent = 'Sending…';
    form.setAttribute('aria-busy', 'true');
    for (const item of sheet.body.querySelectorAll('button')) item.disabled = true;
    try {
      const result = await call('/api/suggest', { body: pitchBody(data), auth: true, timeout: WAKE_TIMEOUT });
      if (!result.suggestion?.pitchSaved) throw new Error('Couldn’t confirm that the full idea was saved. Your draft is still here.');
      storage.clearSent();
      if (!sheet.el.isConnected) return toast('Game idea sent to Sean');
      const words = ['Idea', 'sent!'].map(text => h('span', {}, text));
      const done = h('h3', { tabindex: '-1' }, words[0], ' ', words[1]);
      sheet.body.replaceChildren(h('div', { class: 'pitch-done' }, cover, done,
        h('p', {}, 'Sean has your game idea. Thanks for sharing it!'), button('pitch-next', sheet.close, icon('check'), 'Done')));
      done.focus();
    } catch (ex) {
      if (!sheet.el.isConnected) return toast('Game idea not confirmed. Reopen your draft to try again.', 'err');
      submit.replaceChildren('Try again', icon('arrow'));
      for (const item of sheet.body.querySelectorAll('button')) item.disabled = false;
      form.removeAttribute('aria-busy');
      error.textContent = errText(ex);
      submit.focus();
    } finally {
      pending.delete(user);
      sending = false;
    }
  }
  preview();
  go(0, true);
}
