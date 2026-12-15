// Only the owner's chosen banner carries this marker. No panel image ships with the renderer.
import { h, openSheet } from '../ui.js';

const artwork = /^doom-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\.(?:webp|png|jpe?g)$/i;
export function isDoomBanner(profile) {
  if (profile?.role !== 'owner' || !profile.id || typeof profile.banner_path !== 'string') return false;
  const path = profile.banner_path.split('/');
  return path.length === 3 && path[0] === 'banners' && path[1] === profile.id && artwork.test(path[2]);
}

function svg(tag, attrs, ...children) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  node.append(...children);
  return node;
}

// A stepped, two-tone sprite, with a white core and four ice-blue rays.
function glint(x, y, size, delay, eye = false) {
  return svg('g', { transform: 'translate(' + x + ' ' + y + ') scale(' + size + ')' },
    svg('g', { class: eye ? 'doom-glint eye' : 'doom-glint', style: '--phase:' + delay + 's' },
      svg('path', { fill: '#4df7ff', d: 'M-2-17H2V-8H5V-5H8V-2H20V2H8V5H5V8H2V17H-2V8H-5V5H-8V2H-20V-2H-8V-5H-5V-8H-2Z' }),
      svg('path', { fill: '#fff', d: 'M-1.5-10H1.5V-4H4V-1.5H13V1.5H4V4H1.5V10H-1.5V4H-4V1.5H-13V-1.5H-4V-4H-1.5Z' })));
}

let serial = 0;
function reflections() {
  // All coordinates follow the supplied panel. Keep the dialogue column (x >= 610) clear.
  const id = 'visor-light-' + ++serial;
  const layer = svg('svg', { viewBox: '0 0 750 252', class: 'doom-light', 'aria-hidden': 'true', display: 'none' },
    svg('defs', {}, svg('radialGradient', { id },
      svg('stop', { 'stop-color': '#efffff' }),
      svg('stop', { offset: '.28', 'stop-color': '#38ffda', 'stop-opacity': '.84' }),
      svg('stop', { offset: '1', 'stop-color': '#009fff', 'stop-opacity': '0' }))));
  for (const [cx, cy, size, phase] of [[205, 92, 1.03, -.39], [493, 80, 1.22, -.24]]) {
    layer.append(svg('ellipse', { class: 'doom-aura', cx, cy, rx: size * 63, ry: size * 35,
      fill: 'url(#' + id + ')', style: '--phase:' + phase + 's' }), glint(cx, cy, size, phase, true));
  }
  // Light catches the bent metal rim in sequence. These paths trace only the visor.
  for (const [d, start] of [
    ['M92 19L166 47L252 69L255 103', -.6],
    ['M349 76L461 59L545 41L591 29', -1.3],
    ['M361 120L364 175L449 169L516 158L586 137', 1.25],
    ['M99 115L165 139L235 157', 2.3],
  ]) {
    layer.append(svg('path', { class: 'doom-trace', d, pathLength: 100, style: '--phase:' + start + 's' }));
  }
  for (const point of [[253, 88, .68, -.09], [558, 45, .9, -.85], [363, 153, .54, -1.52], [420, 27, .48, -2.55],
    [185, 145, .66, -3.05], [563, 145, .78, -3.9], [323, 97, .53, -4.65], [119, 32, .52, -5.32]]) {
    layer.append(glint(...point));
  }
  for (const [i, x] of [66, 123, 157, 238, 289, 333, 386, 470, 525, 557, 591].entries()) {
    layer.append(svg('rect', { class: 'doom-spark', x, y: 80 + i * 59 % 153, width: 4, height: 4,
      fill: i % 2 ? '#a6ffed' : '#78d6ff', style: '--phase:' + (-i * 1.34) + 's' }));
  }
  return layer;
}

let styled = false;
export function mountDoom(container) {
  const img = container.querySelector('img');
  if (!img || container.classList.contains('fp-doom')) return;
  if (!styled) {
    document.head.append(h('link', { rel: 'stylesheet', href: new URL('./doom.css?v=panel1', import.meta.url).href }));
    styled = true;
  }
  container.classList.add('fp-doom');
  const show = () => {
    if (container.contains(img) && img.naturalWidth) container.append(reflections());
  };
  if (img.complete) show();
  else img.addEventListener('load', show, { once: true });
}

function enlarge(src) {
  const sheet = openSheet({ title: 'Doctor Doom' });
  sheet.el.classList.add('doom-view');
  const panel = h('div', { class: 'doom-panel' }, h('img', { src, alt: 'Doctor Doom behind his metal mask' }));
  sheet.body.append(panel, h('p', { class: 'doom-copy',
    text: '“Because even the worst of us, however scarred, are still human. Still feel. Still mourn the random death of innocents.”' }));
  mountDoom(panel);
}

export function putBanner(container, src, panel) {
  const img = h('img', { alt: '', src, decoding: 'async' });
  img.addEventListener('error', () => {
    if (!container.contains(img)) return;
    container.replaceChildren();
    container.classList.remove('fp-doom');
  });
  container.append(img);
  if (panel) {
    mountDoom(container);
    container.append(h('button', { type: 'button', class: 'doom-enlarge', title: 'Enlarge banner',
      'aria-label': 'Enlarge Doctor Doom banner', 'aria-haspopup': 'dialog', onclick: () => enlarge(src) }));
  }
}
