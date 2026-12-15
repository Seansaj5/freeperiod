import { h } from '../ui.js';
import { icon } from '../icons.js';
import * as store from '../store.js';
import { changeTimer, countdown, readTimer, remaining, reminderWindow, timerKey } from './model.js';
import { createPanel } from './panel.js';

export function mountTimer(host) {
  if (!host || host.querySelector('.fp-timer-btn')) return;
  const player = host.classList.contains('tools');
  const label = h('span', { class: 'bt-label' }, player ? 'Timer' : 'Break timer');
  const button = h('button', {
    type: 'button', class: (player ? 'tool ' : '') + 'fp-timer-btn', title: 'Break timer',
    'aria-label': 'Break timer', 'aria-haspopup': 'dialog', onclick: open,
  }, h('i', { class: 'bt-icon', 'aria-hidden': 'true' }), label);
  if (host.classList.contains('cx-top')) host.querySelector('.cx-top-link').after(button);
  else host.prepend(button);

  const surface = player ? document.getElementById('stage') : document.body;
  const notice = h('div', { class: 'bt-notice', role: 'status' });
  surface.append(notice);
  let panel, reminder, timeout, timer, localOnly = false;
  const observer = new MutationObserver(placeReminder);
  function open() {
    panel ||= createPanel(apply);
    sync();
    panel.paint(timer, remaining(timer, Date.now()), localOnly);
    panel.dialog.showModal();
  }

  function apply(action, minutes) {
    if (!localOnly) timer = readTimer(store.json(timerKey));
    timer = changeTimer(timer, action, Date.now(), minutes);
    if (timer) localOnly = !store.setJson(timerKey, timer);
    else store.del(timerKey);
    if (action === 'stop' || (action === 'start' && !localOnly)) panel?.dialog.close();
    draw();
  }

  // Native dialogs make the rest of the page inert. Only watch for them while
  // the reminder is up. Keep the notice in the game stage during fullscreen.
  function placeReminder() {
    if (!reminder) return;
    const dialog = document.querySelector('dialog:is(.pf-flight,.fp-rooms)[open]');
    if (reminder.parentElement === (dialog || surface)) return;
    const header = dialog?.querySelector('.rm-head');
    if (header) header.after(reminder);
    else (dialog || surface).append(reminder);
  }

  function showReminder() {
    if (reminder) return;
    reminder = h('div', { class: 'bt-reminder' },
      h('i', { class: 'bt-icon', 'aria-hidden': 'true' }),
      h('strong', {}, 'Break’s over'),
      h('button', { type: 'button', onclick: () => apply('extend') }, '+5 min'),
      h('button', { type: 'button', 'aria-label': 'Dismiss reminder', onclick: () => apply('stop') }, icon('x')));
    // Keep keyboard focus in the game, even if a mouse user adds five minutes.
    reminder.addEventListener('mousedown', e => e.preventDefault());
    placeReminder();
    notice.textContent = 'Break’s over';
    observer.observe(document.body, { childList: true });
  }

  function draw() {
    clearTimeout(timeout);
    const now = Date.now();
    if (timer?.end && now >= timer.end + reminderWindow) timer = null;
    const left = remaining(timer, now);
    button.dataset.running = String(!!timer);
    button.dataset.paused = String(!!timer?.paused);
    label.textContent = timer ? countdown(left) : player ? 'Timer' : 'Break timer';
    button.title = timer ? 'Break timer · ' + label.textContent + (timer.paused ? ' paused' : ' remaining') : 'Break timer';
    button.setAttribute('aria-label', button.title);
    if (panel?.dialog.open) panel.paint(timer, left, localOnly);
    if (timer && !left) {
      showReminder();
      timeout = setTimeout(draw, timer.end + reminderWindow - now);
    } else if (reminder) {
      observer.disconnect();
      reminder.remove();
      reminder = null;
      notice.textContent = '';
    }
    if (timer && left && !timer.paused && !document.hidden) timeout = setTimeout(draw, left % 1000 || 1000);
  }
  function sync() {
    if (!localOnly) timer = readTimer(store.json(timerKey));
    draw();
  }
  addEventListener('storage', e => { if (e.key == null || e.key === timerKey) sync(); });
  addEventListener('pageshow', sync);
  document.addEventListener('visibilitychange', sync);
  sync();
}
