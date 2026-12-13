// Lightweight vector instruments. The fixed dial geometry is shared between
// the rev counter and the single-speed car's unit-aware speed scale.
import { REDLINE, GEAR_TOPS, singleSpeed } from './physics.js';
import { clamp, fmt } from './util.js';
import { COMBO_TIME, MAX_MULT } from './score.js';

const $ = id => document.getElementById(id);
const dial = $('h-dial');
const radius = 128, start = -132, sweep = 264, nitroSweep = 78;
function point(angle, r) {
  const a = Math.PI * angle / 180;
  return (radius + r * Math.sin(a)).toFixed(2) + ' ' + (radius - r * Math.cos(a)).toFixed(2);
}
const arc = (r, from, to) => 'M' + point(from, r) + 'A' + r + ' ' + r + ' 0 ' +
  (Math.abs(to - from) > 180 ? 1 : 0) + ' ' + (to > from ? 1 : 0) + ' ' + point(to, r);
const revPath = arc(111, start, start + sweep);
const nitroPath = arc(111, 180 + nitroSweep / 2, 180 - nitroSweep / 2);
const redAngle = start + sweep * REDLINE / 8000;
let ticks = '', scale = '';
for (let i = 0; i <= 40; i++) {
  const angle = start + sweep * i / 40, big = i % 5 === 0;
  ticks += '<path class="' + (angle >= redAngle ? 'hot' : '') + '" stroke-width="' + (big ? 2.4 : 1.1) +
    '" d="M' + point(angle, 103) + 'L' + point(angle, big ? 93 : 98) + '"/>';
  if (big) {
    const [x, y] = point(angle, 82).split(' ');
    scale += '<text x="' + x + '" y="' + y + '">' + i / 5 + '</text>';
  }
}
dial.innerHTML = `
  <defs>
    <radialGradient id="pod">
      <stop stop-color="#0b0c21" stop-opacity=".9"/>
      <stop offset=".64" stop-color="#100f27" stop-opacity=".78"/>
      <stop offset=".88" stop-color="#0b0a1e" stop-opacity=".91"/>
      <stop offset=".942" stop-color="#090c21" stop-opacity=".72"/>
      <stop offset="1" stop-color="#050920" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="band" x1="0" x2="1">
      <stop stop-color="#41fbe5"/><stop offset=".43" stop-color="#80efff"/>
      <stop offset=".78" stop-color="#bd9cff"/><stop offset="1" stop-color="#ff5c9b"/>
    </linearGradient>
  </defs>
  <circle cx="128" cy="128" r="128" fill="url(#pod)"/>
  <g fill="none">
    <path d="${arc(118,start,-start)}" stroke="#d6faff" opacity=".34"/>
    <path d="${revPath}" stroke="#414157" stroke-width="7"/>
    <path d="${revPath}" stroke="url(#band)" stroke-width="7" pathLength="100" stroke-dasharray="100" id="h-rev"/>
    <path id="h-danger" d="${arc(111,redAngle,-start)}" stroke="#ff325b" stroke-width="7"/>
    <g stroke="#e9f0ff">${ticks}</g>
    <path d="${nitroPath}" stroke="#224358" stroke-width="8"/>
    <path d="${nitroPath}" stroke="currentColor" stroke-width="8" pathLength="100" stroke-dasharray="100" id="h-nitro"/>
    <path d="${nitroPath}" stroke="#070921" stroke-width="9" pathLength="100" stroke-dasharray="1.3 8.7" stroke-dashoffset=".65"/>
  </g>
  <g id="h-scale" text-anchor="middle" dominant-baseline="central">${scale}</g>
  <path id="h-needle" d="M124 5H132L129 36L128 42L127 36Z" fill="#fff" stroke="#080f24" stroke-width=".7"/>
  <g class="dial-type" text-anchor="middle">
    <text id="h-axis" x="128" y="64">RPM × 1000</text>
    <text id="h-kmh" x="128" y="155" transform="translate(128 0) skewX(-8) translate(-111 0)">0</text>
    <text id="h-unit" x="128" y="176">KM/H</text>
    <path d="M90 195H99L94 202H99L87 215L91 205H86Z" fill="currentColor"/>
    <text id="h-charge" x="137" y="208">NITRO 35%</text>
  </g>
  <g transform="translate(128 82) skewX(-9)" text-anchor="middle">
    <rect id="h-box" x="-34" y="-12" width="25" height="25" rx="5"/>
    <text id="h-gear" x="-21.5" y="8">1</text>
    <text id="h-gb" x="15" y="5">AUTO</text>
  </g>`;

const cache = Object.create(null);
function write(id, value) {
  if (cache[id] === value) return;
  cache[id] = value;
  $(id).textContent = value;
}

export function updateInstruments(sim, mph, over) {
  const electric = singleSpeed(sim.spec), manual = sim.manual && !electric;
  const speed = sim.v * (mph ? 2.237 : 3.6);
  const step = electric ? Math.ceil(sim.spec.top * (mph ? 0.6214 : 1) * 1.12 / 80) * 10 : 1;
  if (cache.step !== step) {
    cache.step = step;
    dial.classList.toggle('electric', electric);
    Array.from($('h-scale').children).forEach((t, i) => { t.textContent = i * step; });
  }
  const shift = manual && sim.gear < GEAR_TOPS.length - 1 && sim.rpm >= REDLINE * 0.94;
  dial.classList.toggle('limit', shift || (manual && (sim.limiter || over)));
  dial.classList.toggle('boost', sim.boosting);
  write('h-kmh', Math.round(speed));
  write('h-unit', mph ? 'MPH' : 'KM/H');
  write('h-axis', electric ? 'ELECTRIC' : 'RPM × 1000');
  write('h-gear', electric ? (sim.v < 0.5 ? 'P' : 'D') : !manual && sim.v < 0.5 ? 'N' : sim.gear + 1);
  write('h-gb', shift ? 'SHIFT' : manual ? 'MAN' : 'AUTO');
  const charge = Math.round(sim.nitro * 100);
  if (charge !== cache.charge) {
    cache.charge = charge;
    $('h-nitro').style.strokeDashoffset = 100 - charge;
    write('h-charge', 'NITRO ' + charge + '%');
  }
  const arcValue = Math.round(clamp(electric ? speed / (8 * step) : sim.rpm / 8000, 0, 1) * 1000);
  if (arcValue !== cache.arcValue) {
    cache.arcValue = arcValue;
    $('h-rev').style.strokeDashoffset = (1000 - arcValue) / 10;
    $('h-needle').setAttribute('transform', 'rotate(' + (start + sweep * arcValue / 1000) + ' 128 128)');
  }
}

const panel = $('h-combo'), notice = $('h-notice');
let animation;
export function resetNotice() {
  animation?.cancel();
  notice.replaceChildren();
}
export function scoreNotice(label, detail, color) {
  resetNotice();
  notice.style.color = color;
  const value = document.createElement('b');
  value.textContent = detail;
  notice.append(label, value);
  animation = notice.animate([
    { opacity: 0, transform: 'translateY(-5px)' },
    { opacity: 1, transform: 'translateY(0)', offset: 0.09 },
    { opacity: 1, offset: 0.8 },
    { opacity: 0 }
  ], { duration: 1600 });
}

export function updateScore(scorer, best) {
  const live = scorer.pending > 0, total = scorer.total;
  panel.classList.toggle('live', live);
  panel.classList.toggle('max', scorer.mult >= MAX_MULT);
  if (total !== cache.total) {
    cache.total = total;
    write('h-run', fmt(total));
    $('h-run').classList.toggle('long', total >= 1e6);
  }
  if (!live) {
    if (cache.best !== best) { cache.best = best; write('h-best', fmt(best)); }
    return;
  }
  const pending = Math.round(scorer.pending);
  if (pending !== cache.pending || cache.run !== scorer.run) {
    cache.run = scorer.run;
    cache.pending = pending;
    write('h-pend', scorer.run ? '+' + fmt(pending) + ' LIVE' : '● LIVE');
  }
  write('h-mult', '×' + scorer.mult.toFixed(1));
  write('h-chain', scorer.chain ? scorer.chain + (scorer.chain === 1 ? ' PASS' : ' PASSES') : 'BONUS');
  $('h-timer').style.transform = 'scaleX(' + clamp(scorer.timer / COMBO_TIME, 0, 1) + ')';
}
