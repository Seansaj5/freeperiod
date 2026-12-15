import { h } from '../ui.js';
import { icon } from '../icons.js';
import { countdown, dialMinute } from './model.js';

function control(label, action, cls = '') {
  return h('button', { type: 'button', class: cls, onclick: action }, label);
}

export function createPanel(apply) {
  let minutes = 10, paused = false;
  const number = h('strong');
  const caption = h('span');
  const dial = h('div', { class: 'bt-dial' },
    h('div', { class: 'bt-face' }, number, caption), h('div', { class: 'bt-hand', 'aria-hidden': 'true' }));
  const minus = control('−', () => select(minutes - 1), 'bt-step');
  const plus = control('+', () => select(minutes + 1), 'bt-step');
  minus.setAttribute('aria-label', 'Subtract a minute');
  plus.setAttribute('aria-label', 'Add a minute');
  const presets = [5, 10, 15, 30].map(m => control(m + ' min', () => select(m)));
  const setup = h('div', { class: 'bt-setup' },
    h('div', { class: 'bt-presets' }, presets),
    control('Start timer', () => apply('start', minutes), 'bt-primary'));
  const pause = control('Pause', () => apply(paused ? 'resume' : 'pause'), 'bt-primary');
  const stop = control('Stop timer', () => apply('stop'), 'bt-stop');
  const actions = h('div', { class: 'bt-actions' },
    control('+5 min', () => apply('extend')), pause, stop);
  const close = control(icon('x'), () => dialog.close(), 'bt-close');
  close.setAttribute('aria-label', 'Close');
  const note = h('p', { class: 'bt-note', role: 'status' });
  const dialog = h('dialog', { class: 'bt-panel', 'aria-labelledby': 'bt-title' },
    h('header', {}, h('i', { class: 'bt-icon' }), h('h2', { id: 'bt-title' }, 'Break timer'), close),
    h('div', { class: 'bt-body' }, h('div', { class: 'bt-adjust' }, minus, dial, plus),
      h('div', { class: 'bt-controls' }, setup, actions, note)));
  document.body.append(dialog);
  dialog.addEventListener('keydown', e => e.stopPropagation());
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const b = dialog.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dialog.close();
  });

  function select(value) {
    minutes = Math.max(1, Math.min(60, value));
    dial.setAttribute('aria-valuenow', minutes);
    dial.setAttribute('aria-valuetext', minutes + (minutes === 1 ? ' minute' : ' minutes'));
    dial.style.setProperty('--turn', minutes / 60 + 'turn');
    number.textContent = minutes;
    caption.textContent = minutes === 1 ? 'minute' : 'minutes';
    minus.disabled = minutes === 1;
    plus.disabled = minutes === 60;
    presets.forEach(b => b.setAttribute('aria-pressed', String(parseInt(b.textContent, 10) === minutes)));
  }

  function point(e) {
    const box = dial.getBoundingClientRect();
    const m = dialMinute(e.clientX - box.x - box.width / 2, e.clientY - box.y - box.height / 2, box.width / 2);
    if (m) select(m);
  }
  dial.addEventListener('pointerdown', e => {
    if (setup.hidden || !e.isPrimary || e.button !== 0) return;
    dial.setPointerCapture(e.pointerId);
    point(e);
  });
  dial.addEventListener('pointermove', e => {
    if (!setup.hidden && dial.hasPointerCapture(e.pointerId)) point(e);
  });
  dial.addEventListener('keydown', e => {
    const steps = { ArrowRight: 1, ArrowUp: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5, Home: 1 - minutes, End: 60 - minutes };
    if (setup.hidden || !Object.hasOwn(steps, e.key)) return;
    e.preventDefault();
    select(minutes + steps[e.key]);
  });

  function paint(timer, left, localOnly) {
    setup.hidden = !!timer;
    actions.hidden = !timer;
    minus.hidden = plus.hidden = !!timer;
    note.hidden = !localOnly;
    note.textContent = localOnly ? 'Storage is off. This timer only works on this page.' : '';
    if (!timer) {
      dial.setAttribute('role', 'slider');
      dial.setAttribute('aria-label', 'Break length in minutes');
      dial.setAttribute('aria-valuemin', '1');
      dial.setAttribute('aria-valuemax', '60');
      dial.tabIndex = 0;
      select(minutes);
      return;
    }
    for (const key of ['aria-valuemin', 'aria-valuemax', 'aria-valuenow', 'aria-valuetext', 'aria-label', 'tabindex']) dial.removeAttribute(key);
    dial.setAttribute('role', 'timer');
    dial.style.setProperty('--turn', left / timer.duration + 'turn');
    number.textContent = countdown(left);
    caption.textContent = !left ? 'Time’s up' : timer.paused ? 'Paused' :
      'Ends ' + new Date(timer.end).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    paused = !!timer.paused;
    pause.hidden = !left;
    pause.textContent = timer.paused ? 'Resume' : 'Pause';
    stop.textContent = left ? 'Stop timer' : 'Dismiss';
  }

  return { dialog, paint };
}
