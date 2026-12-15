// Original 128px cartridge illustration. Draw once, then recolor with a CSS filter.
import { h } from './ui.js';

export function landscape() {
  const layers = ['sky', 'peaks', 'forest'].map(name =>
    h('canvas', { class: 'pitch-' + name, width: 128, height: 156, 'aria-hidden': 'true' }));
  let ctx = layers[0].getContext('2d');
  let seed = 234;
  const rand = n => Math.floor((seed = seed * 16807 % 2147483647) / 2147483647 * n);
  const rect = (color, x, y, w, height) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, height);
  };
  const sky = ctx.createLinearGradient(0, 0, 0, 108);
  ['#171446', '#472296', '#a14cde', '#ff678c', '#ffb558'].forEach((c, i) => sky.addColorStop(i / 4, c));
  rect(sky, 0, 0, 128, 156);
  for (let i = 0; i < 95; i++) rect('#ffefff9e', rand(128), rand(79), 1, 1);
  for (const [x,y] of [[15,46],[111,15],[66,63],[32,19],[105,55]]) {
    rect('#ffebf4', x-1, y, 3, 1);
    rect('#ffebf4', x, y-2, 1, 5);
  }
  for (let i = 0; i < 16; i++) {
    const x = rand(146)-16, y = 57+rand(36);
    rect('#ffb7cd66', x, y, rand(32)+4, 1);
    rect('#ffb7cd66', x+6, y-1, rand(16), 1);
  }
  for (let y = -17; y < 17; y++) {
    if (y > 1 && y % 4 === 0) continue;
    const r = Math.round(Math.sqrt(289-y*y));
    rect('#fff6a5', 82-r, 87+y, r*2, 1);
  }
  // Parallax silhouettes, with warm highlights along the facing slopes.
  function ridge(points, color, edge) {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i-1], [c, d] = points[i];
      for (let x = a; x < c; x++) {
        const y = Math.floor(b + (d-b)*(x-a)/(c-a))+rand(2);
        rect(color, x, y, 1, 156-y);
        if ((d>b) === (x<82)) rect(edge, x, y, 1, rand(4));
      }
    }
  }
  ctx = layers[1].getContext('2d');
  ridge([[0,81],[18,70],[45,96],[57,84],[75,101],[91,98],[115,76],[128,88]], '#b14c9c', '#ff96a4');
  ridge([[0,77],[16,89],[28,86],[65,108],[93,102],[104,90],[110,95],[128,81]], '#69368f', '#ce58a1');
  rect('#ed789d', 0, 107, 128, 49);
  for (let y = 107; y < 156; y++) {
    rect('#ffdd8e', 73+rand(10), y, 5+rand(10), 1);
    rect('#a8459a', rand(128), y, rand(23), 1);
  }
  ridge([[0,93],[20,97],[35,111],[51,117],[74,128],[90,137],[109,116],[128,103]], '#392467', '#873889');
  ctx = layers[2].getContext('2d');
  const ink = '#171438';
  function tree(x, y, height) {
    rect(ink, x, y-height, 1, height);
    for (let i = 2; i < height-2; i++) {
      const w = Math.floor(i*.17 + (i%5)*.46);
      rect(ink, x-w, y-height+i, w*2+1, 1);
    }
  }
  for (let i = 0; i < 8; i++) {
    tree(i*4, 122, 44-i*4+rand(8));
    tree(99+i*4, 136-i*3, 15+i*2+rand(9));
  }
  ridge([[0,112],[18,118],[32,122],[60,122],[68,124],[71,134],[80,145],[102,130],[128,108]], ink, '#633576');
  // A tiny traveler with a windswept scarf.
  rect(ink, 44, 102, 10, 10);
  rect(ink, 46, 100, 6, 2);
  rect(ink, 45, 112, 8, 10);
  rect('#ffac65', 49, 106, 5, 4);
  rect(ink, 51, 107, 1, 2);
  rect('#ed3658', 43, 111, 11, 2);
  rect('#ed3658', 36, 109, 8, 3);
  rect('#ff6a62', 30, 111, 7, 2);
  rect('#86479d', 44, 114, 3, 5);
  rect('#633576', 48, 119, 2, 4);
  for (let i = 0; i < 32; i++) rect('#f493ae', rand(65), 123+rand(10), rand(3), 1);
  return layers;
}

// Native adaptation of the Depth Card interaction. Keep the hit area still
// as the cover tilts. CSS interpolates the three planes without an idle RAF.
export function depthSleeve(cover) {
  const sleeve = h('div', { class: 'pitch-sleeve' }, cover);
  const motion = matchMedia('(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  function reset() {
    sleeve.classList.remove('tilting');
    sleeve.style.removeProperty('--pitch-x');
    sleeve.style.removeProperty('--pitch-y');
  }
  sleeve.addEventListener('pointermove', e => {
    if (!motion.matches || e.pointerType !== 'mouse' || document.documentElement.dataset.fx !== 'on') return reset();
    const box = sleeve.getBoundingClientRect();
    sleeve.style.setProperty('--pitch-x', 2 * (e.clientX - box.left) / box.width - 1);
    sleeve.style.setProperty('--pitch-y', 2 * (e.clientY - box.top) / box.height - 1);
    sleeve.classList.add('tilting');
  });
  sleeve.addEventListener('pointerleave', reset);
  sleeve.addEventListener('pointercancel', reset);
  return sleeve;
}
