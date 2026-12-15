// Opened from the footer or a direct #whats-new link. Open the same controls used elsewhere on Games.
import { h, openSheet } from './ui.js';
import { icon } from './icons.js';
import { latestUpdates, dayTime } from './whatsnew.js?v=break1';

const shortcuts = {
  flight: ['#flight-ticket', 'sparkle'],
  rooms: ['#feature:not([inert]) .game-together, #mast:not([hidden]) .game-together', 'users'],
  timer: ['.fp-timer-btn', 'clock'],
  themes: ['.fp-theme-btn', 'palette'],
};

export function openWhatsNew() {
  const sheet = openSheet({ title: 'What’s new' });
  sheet.el.classList.add('updates-sheet');
  const date = latestUpdates[0].date;
  const label = new Date(dayTime(date)).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  });
  sheet.body.append(h('time', { datetime: date }, label),
    h('ul', {}, latestUpdates.map(({ action, title, text, href }) => {
      const [selector, glyph] = shortcuts[action] || [];
      const control = selector && document.querySelector(selector);
      const row = control ? h('button', { type: 'button', 'aria-haspopup': 'dialog',
        onclick: () => { sheet.close(); control.focus({ preventScroll: true }); control.click(); } }) : href ? h('a', { href }) : h('div');
      row.className = 'update-row';
      row.append(h('span', { class: 'update-icon', 'aria-hidden': 'true' },
        action === 'flight' ? h('img', { src: 'fp/launcher/plane.svg', alt: '' }) : icon(glyph || 'sparkle')),
        h('span', { class: 'update-note' }, h('strong', {}, title), text));
      if (control || href) row.append(icon('chevR'));
      return h('li', {}, row);
    })));
  return sheet.close;
}
