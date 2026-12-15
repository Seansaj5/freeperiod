// SpotlightCard and ClickSpark adapted for the launcher from React Bits by David Haz.
// https://github.com/DavidHDev/react-bits — see lib/REACT-BITS-LICENSE.md.
const hero = document.querySelector('#spotlight');
const scene = document.querySelector('#scene');
const grid = document.querySelector('#grid');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const enabled = () => motion.matches && document.documentElement.dataset.fx === 'on';

// One spotlight follows the active card, including after filters rebuild the shelf.
let card;
function unlight() {
  card?.classList.remove('lit');
  card = null;
}
function light(event) {
  if (!enabled() || !event.isPrimary) return;
  const next = event.target.closest('.shelf-game');
  if (next !== card) unlight();
  if (!next) return;
  card = next;
  const rect = card.getBoundingClientRect();
  card.style.setProperty('--light-x', (event.clientX - rect.left) + 'px');
  card.style.setProperty('--light-y', (event.clientY - rect.top) + 'px');
  card.classList.add('lit');
}
grid.addEventListener('pointermove', light);
grid.addEventListener('pointerdown', light);
grid.addEventListener('pointerleave', unlight);
grid.addEventListener('pointercancel', unlight);
grid.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') unlight(); });

// Small, temporary canvases keep redraws local even on a large display.
const bursts = new Set();
let frame;
function starPath(ctx, x, y, radius, rotation) {
  const pinch = radius * .16;
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(rotation) * radius, y + Math.sin(rotation) * radius);
  for (let i = 1; i <= 4; i++) {
    const a = rotation + i * Math.PI / 2;
    const mid = a - Math.PI / 4;
    ctx.quadraticCurveTo(x + Math.cos(mid) * pinch, y + Math.sin(mid) * pinch,
      x + Math.cos(a) * radius, y + Math.sin(a) * radius);
  }
  ctx.closePath();
}
function remove(burst) {
  burst.ctx.canvas.remove();
  bursts.delete(burst);
}
function draw(now) {
  frame = 0;
  for (const burst of bursts) {
    const { ctx, half, start, sparks } = burst;
    ctx.clearRect(-half, -half, half * 2, half * 2);
    let alive = false;
    for (const spark of sparks) {
      const p = Math.max(0, now - start) / spark.life;
      if (p >= 1) continue;
      alive = true;
      const distance = spark.reach * (1 - (1 - p) ** 3);
      const twinkle = Math.sin(Math.PI * Math.min(p * 1.1, 1)) ** .7;
      const rotation = spark.angle + spark.spin * p * Math.PI * .5;
      ctx.fillStyle = spark.color;
      starPath(ctx, Math.cos(spark.angle) * distance, Math.sin(spark.angle) * distance,
        spark.size * twinkle, rotation);
      ctx.fill();
    }
    if (!alive) remove(burst);
  }
  if (bursts.size) frame = requestAnimationFrame(draw);
}
function spark(x, y, favorite = false) {
  const half = favorite ? 76 : 36;
  const canvas = document.createElement('canvas');
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = canvas.height = Math.ceil(half * 2 * ratio);
  canvas.className = 'arcade-sparks';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { left: (x - half) + 'px', top: (y - half) + 'px',
    width: half * 2 + 'px', height: half * 2 + 'px' });
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(ratio, ratio);
  ctx.translate(half, half);
  const colors = favorite ? ['#ffcf58', '#fff9da', '#ffac42'] :
    hero.dataset.game === 'nova-party' ? ['#fff', '#ffdf63', '#ff8be9'] : ['#fff', '#7ef6ff', '#ff9280'];
  const count = favorite ? 11 : 3;
  const sparks = Array.from({ length: count }, (_, i) => ({
    angle: (i + Math.random() * .45) * 2 * Math.PI / count,
    reach: (favorite ? 54 : 20) * (.7 + Math.random() * .45),
    size: (favorite ? 9 : 6) * (.54 + Math.random() * .55),
    life: (favorite ? 670 : 420) * (.74 + Math.random() * .26),
    spin: Math.random() - .5, color: colors[i % colors.length]
  }));
  if (bursts.size >= 12) remove(bursts.values().next().value);
  document.body.append(canvas);
  bursts.add({ ctx, half, start: performance.now(), sparks });
  if (!frame) frame = requestAnimationFrame(draw);
}
hero.addEventListener('click', event => {
  const fav = event.target.closest('#favorite[aria-pressed=true]');
  if (!fav || !enabled()) return;
  const rect = fav.getBoundingClientRect();
  spark(rect.left + rect.width / 2, rect.top + rect.height / 2, true);
});

// Leave taps to home's background switch. Only claim a deliberate drag on the art.
let pen;
function rest() {
  scene.classList.remove('panning', 'drawing');
  pen = null;
}
hero.addEventListener('pointerdown', e => {
  if (!enabled() || !hero.dataset.game || !e.isPrimary || e.button || e.target.closest('#feature')) return;
  // Dragging empty stage space can otherwise select the entire title and block dismissal.
  if (e.pointerType === 'mouse') e.preventDefault();
  pen = { id: e.pointerId, x: e.clientX, y: e.clientY, drawing: false };
});
hero.addEventListener('pointermove', e => {
  if (!enabled() || !hero.dataset.game || !e.isPrimary) return;
  const x = e.clientX, y = e.clientY;
  if (pen?.id === e.pointerId && e.buttons) {
    const distance = Math.hypot(x - pen.x, y - pen.y);
    if (!pen.drawing && distance >= 10) {
      pen.drawing = true;
      hero.setPointerCapture(e.pointerId);
      scene.classList.add('drawing');
    }
    if (pen.drawing && distance >= 24) {
      spark(x, y);
      pen.x = x;
      pen.y = y;
    }
  }
  if (!pen?.drawing && (e.pointerType !== 'mouse' || e.buttons)) return;
  const rect = hero.getBoundingClientRect();
  const pan = fraction => Math.max(-1, Math.min(1, 1 - fraction * 2)) * (pen?.drawing ? 2 : 1.1) + '%';
  scene.style.setProperty('--pan-x', pan((x - rect.left) / rect.width));
  scene.style.setProperty('--pan-y', pan((y - rect.top) / rect.height));
  scene.classList.add('panning');
});
hero.addEventListener('pointerleave', rest);
hero.addEventListener('pointercancel', rest);
hero.addEventListener('pointerup', e => {
  if (pen?.id !== e.pointerId) return;
  if (pen.drawing) {
    // A drag can synthesize a click on release. home.js honors defaultPrevented.
    const skip = event => { if (event.detail && !event.target.closest("#feature")) event.preventDefault(); };
    hero.addEventListener('click', skip, { capture: true, once: true });
    setTimeout(() => hero.removeEventListener('click', skip, true), 0);
  }
  rest();
});
function resetScene() {
  rest();
  cancelAnimationFrame(frame);
  frame = 0;
  for (const burst of bursts) remove(burst);
}
function reset() {
  unlight();
  resetScene();
}
motion.addEventListener('change', reset);
new MutationObserver(reset).observe(document.documentElement, { attributes: true, attributeFilter: ['data-fx'] });
new MutationObserver(resetScene).observe(hero, { attributes: true, attributeFilter: ['data-game'] });
window.addEventListener('blur', reset);
window.addEventListener('scroll', reset, { passive: true });
