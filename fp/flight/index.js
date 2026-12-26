import { h } from '../ui.js';
import { icon } from '../icons.js';
import { getToken, onChange, userKey } from '../session.js';
import { getEffects, getSounds, onPrefs } from '../theme.js';
import { flightDay, flightLog, flightStatus, flightProgress, flightPaint, savePaint, saveFlight, saveEndless, endlessBest, STAR_COUNT } from './status.js';
import { HZ, TICKS, course, newFlight, advance, readChallenge, bestChallenge, challengeHash } from './engine.js';
import { renderer, liveries, planeSprite } from './art.js?v=pf2';
import { seededFlight } from './replay.js';
import { flightRequest } from './board.js?v=flight2';
import { soar, distance, SHIELD_CHAIN } from './endless.js';

const home = new URL('../../', import.meta.url).href;
let dispose;
function openRoute(hash = '', personal = null) {
  dispose?.();
  dispose = mount(hash, personal);
}

const dateLabel = day => new Date(day + 'T12:00Z').toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', timeZone: 'UTC',
});
const button = (cls, label, onclick, name) => h('button', { type: 'button', class: cls, onclick },
  name && icon(name), label);
const tool = (label, onclick, child) => h('button', {
  type: 'button', class: 'pf-tool', 'aria-label': label, title: label, onclick,
}, child);
const star = () => h('span', { class: 'pf-star', 'aria-hidden': 'true' }, '★');
const focus = el => el.focus({ preventScroll: true });
const ghostURL = hash => home + hash;

// A little map of the actual run for the results ticket. Rings are missed stars.
function trace(run, ghost) {
  const chart = h('canvas', { width: 720, height: 112, class: 'pf-chart', 'aria-hidden': 'true' });
  const c = chart.getContext('2d');
  const x = tick => 8 + tick * 704 / TICKS;
  const y = value => 8 + value * .096;
  function line(pilot, color) {
    c.beginPath();
    for (let t = 1; t <= TICKS; t += 2) c.lineTo(x(t), y(pilot.trail[t]));
    c.strokeStyle = color;
    c.lineWidth = 3;
    c.stroke();
  }
  if (ghost) line(ghost, '#56ede9');
  line(run, '#f7ecff');
  run.stars.forEach((s, i) => {
    c.beginPath();
    c.arc(x(s.tick), y(s.y), 5, 0, Math.PI * 2);
    c.fillStyle = run.hits[i] ? '#ffdc53' : '#281c46';
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = run.hits[i] ? '#ffdc53' : '#ad94c8';
    c.stroke();
  });
  return chart;
}

function mount(hash, personal) {
  const owner = userKey();
  const challenge = personal || readChallenge(hash);
  const endless = !hash && !personal;
  const invalid = !!hash && hash !== '#flight' && !challenge;
  let day = challenge?.day || flightDay();
  let dateTimer;
  const ghostInput = challenge?.replay.input;
  const canvas = h('canvas', { class: 'pf-art', 'aria-hidden': 'true' });
  const game = h('main', { class: 'pf-flight', 'aria-label': 'Paper Flight' });
  const stage = h('div', { class: 'pf-stage', tabindex: '-1' });
  stage.dataset.course = endless ? 'endless' : 'daily';
  const exit = window === window.top && tool('Free Period home', () => location.assign(home), icon('games'));
  const menu = () => button('pf-link pf-menu', 'Main menu', () => openRoute(), 'chevL');
  const daily = () => openRoute('#flight');
  const sound = tool('Flight sounds', toggleSound);
  const hangar = tool('Plane colors', showHangar, icon('palette'));
  const pauseButton = tool('Pause flight (P)', pause, h('i', { class: 'pf-pause' }));
  const route = endless ? h('div', { class: 'pf-route' }, icon('trophy'),
    endlessBest() ? 'Best ' + endlessBest() + ' m' : 'Endless') : h('div', { class: 'pf-route' }, icon(challenge ? 'ghost' : 'calendar'),
    (personal ? 'My best' : challenge ? 'Challenge' : 'Daily') + ' · ' + dateLabel(day));
  const todayLink = button('pf-link pf-today', 'Today’s flight', daily, 'sunrise');
  const score = h('b');
  const rival = h('b');
  const counter = h('div', { class: 'pf-count' }, star(), score, !endless && h('small', {}, '/' + STAR_COUNT),
    challenge && h('span', { class: 'pf-rival' }, icon('ghost'), rival));
  const metres = h('div', { class: 'pf-distance' });
  const shield = h('div', { class: 'pf-shield' }, icon('bolt'), h('b'));
  const bar = h('div', { class: 'pf-bar' }, route, counter, endless && shield, metres, hangar, sound, pauseButton, exit);
  const panel = h('div', { class: 'pf-panel' });
  const announce = h('span', { class: 'sr-only', role: 'status' });
  const hint = h('div', { class: 'pf-hint' });
  const touch = matchMedia('(pointer: coarse)').matches;
  const controls = touch ? 'Hold anywhere to climb. Release to dive.' : 'Hold Space or click to climb. Release to dive.';
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const stop = new AbortController();
  const listen = (el, type, fn) => el.addEventListener(type, fn, { signal: stop.signal });
  let picker;
  const unsubscribe = onChange(() => {
    if (owner !== userKey()) openRoute(hash);
    else if (picker && picker.session !== getToken()) dismissPicker();
  });
  const unprefs = onPrefs(preferences);
  let seed, inputs, syncNote;
  let mode = 'ready', run, ghost, result, pointer = null, space = false;
  let art, bounds, frame, last = 0, elapsed = 0, drift = 0;
  let soundOn = false, audio, fx = false;
  let returnTo, paintIndex = flightPaint();
  function unlocked() {
    const { best, finished } = flightProgress();
    return finished ? best : -1;
  }
  if (!liveries[paintIndex] || liveries[paintIndex].threshold > unlocked()) paintIndex = 0;

  function preferences() {
    fx = getEffects() && !media.matches;
    sound.hidden = !getSounds() || !(window.AudioContext || window.webkitAudioContext);
    if (sound.hidden) soundOn = false;
    sound.replaceChildren(icon(soundOn ? 'speaker' : 'speakerOff'));
    sound.setAttribute('aria-pressed', String(soundOn));
    paint();
  }

  function toggleSound() {
    soundOn = !soundOn;
    if (soundOn) {
      try {
        audio ||= new (window.AudioContext || window.webkitAudioContext)();
        audio.resume().catch(() => {});
      } catch { soundOn = false; }
    }
    preferences();
    note(0);
    if (mode === 'play') focus(stage);
  }

  function note(index) {
    if (!soundOn || !audio) return;
    try {
      const oscillator = audio.createOscillator(), gain = audio.createGain();
      const t = audio.currentTime;
      oscillator.frequency.value = [523, 659, 784, 880, 1047, 1319][index % 6];
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(.049, t + .009);
      gain.gain.exponentialRampToValueAtTime(.0001, t + .24);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(t);
      oscillator.stop(t + .26);
    } catch { /* keep playing silently */ }
  }

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const pixel = Math.max(1.55, w / 456, h / 480);
    canvas.width = Math.round(w / pixel);
    canvas.height = Math.round(h / pixel);
    art = renderer(canvas);
    art.select(liveries[paintIndex]);
    bounds = {
      top: Math.round(Math.max(bar.offsetHeight + 16, .17 * h) / pixel),
      bottom: Math.round(Math.max(42, .145 * h) / pixel),
    };
    paint();
  }

  function paint() {
    if (!art) return;
    const time = fx ? drift : 0;
    if (mode === 'ready') art.ready(time);
    else if (mode === 'play' || mode === 'paused' || mode === 'impact' || (endless && mode === 'finished')) art.play(run, ghost, time, fx, bounds);
    else art.background(time);
    cancelAnimationFrame(frame);
    if (!document.hidden && (mode === 'play' || mode === 'impact' || (fx && mode === 'ready'))) frame = requestAnimationFrame(loop);
  }

  function loop(now) {
    const dt = last ? Math.max(0, now - last) : 0;
    last = now;
    if (dt > 600 && mode === 'play') return pause();
    drift += Math.min(dt, 100) / 1000;
    if (mode === 'impact') {
      elapsed += dt;
      if (elapsed >= 380) return finish();
    }
    if (mode === 'play') {
      elapsed += dt * HZ / 1000;
      while (elapsed >= 1 && (endless ? !run.crashed : run.tick < TICKS)) {
        const before = run.score;
        if (endless) {
          const held = space || pointer !== null;
          if (owner && inputs.length <= 216000) inputs += held ? '1' : '0';
          soar(run, held);
        }
        else advance(run, space || pointer !== null);
        if (ghost) advance(ghost, ghostInput[ghost.tick]);
        if (run.score > before) note(run.combo - 1);
        if (run.charged === run.tick) note(5);
        if (run.saved === run.tick) note(1);
        elapsed--;
      }
      hud();
      if ((run.crashed || (!endless && run.tick === TICKS)) && owner !== userKey()) return openRoute(hash);
      if (run.crashed) {
        result = saveEndless(distance(run), run.score);
        const status = syncNote = h('p', { role: 'status' }, owner ? 'Updating leaderboard…' : 'Sign in to rank your next flight.');
        if (owner) flightRequest('score', { seed, inputs }).then(() => {
          status.textContent = 'Flight submitted · Longest flight counts';
          try { localStorage.setItem('fp.flight.updated', String(Date.now())); } catch { /* storage blocked */ }
        }).catch(() => { status.textContent = 'Couldn’t submit this flight to the leaderboard.'; });
        route.replaceChildren(icon('trophy'), 'Best ' + result.best + ' m');
        note(0);
        if (!fx) return finish();
        elapsed = 0;
        return show('impact');
      }
      if (!endless && run.tick === TICKS) {
        result = saveFlight(day, run.score, flightDay(), challengeHash(day, run));
        return finish();
      }
    }
    paint();
  }

  function hud() {
    const set = (el, text) => { if (el.textContent !== text) el.textContent = text; };
    set(score, String(run.score));
    if (ghost) set(rival, String(ghost.score));
    set(metres, distance(run) + ' m');
    if (endless) {
      set(shield.lastChild, run.shield ? 'Shield' : run.charge + '/' + SHIELD_CHAIN);
      shield.classList.toggle('pf-charged', run.shield);
    }
    const hit = endless ? run.pickup : run.hits[run.next - 1];
    const pickup = hit && run.tick - hit < 29;
    counter.classList.toggle('pf-hit', !!pickup);
    set(hint, run.tick < 3 * HZ ? controls :
      run.tick - run.saved < 75 ? 'Shield saved you!' :
      run.tick - run.charged < 75 ? 'Shield ready!' :
      endless && run.tick < 5 * HZ ? 'Chain 6 stars for a shield' :
      pickup ? (run.combo > 1 ? run.combo + ' in a row!' : '+1 star') : '');
  }

  function show(next, content, first) {
    dismissPicker();
    mode = next;
    watchDay();
    stage.dataset.state = mode;
    last = 0;
    pointer = null;
    space = false;
    hangar.hidden = mode !== 'ready' && mode !== 'finished';
    const flying = mode === 'play' || mode === 'impact';
    route.hidden = flying;
    if (exit) exit.hidden = flying;
    counter.hidden = metres.hidden = shield.hidden = pauseButton.hidden = hint.hidden = !flying;
    if (content) panel.replaceChildren(content);
    else panel.replaceChildren();
    panel.hidden = !content;
    panel.scrollTop = 0;
    // The player toolbar or another tab may have taken focus. Leave it there
    // until the pilot explicitly returns to the game.
    if (mode !== 'paused' || document.hasFocus()) focus(first || stage);
    paint();
  }

  // Only a fresh launch may change course. Paused runs, results (including their
  // share links), and both kinds of ghost keep their date across New York midnight.
  function syncDay() {
    if (endless) return;
    const today = flightDay();
    if (!challenge && day !== today) {
      day = today;
      route.replaceChildren(icon('calendar'), 'Daily · ' + dateLabel(day));
    }
    todayLink.hidden = day === today;
  }

  function watchDay() {
    clearTimeout(dateTimer);
    if (endless || document.hidden || mode !== 'ready') return;
    syncDay();
    // Check on the minute even with effects off. Start also checks synchronously
    // because a sleeping browser can delay this timer.
    dateTimer = setTimeout(watchDay, 60000 - Date.now() % 60000);
  }

  function ready() {
    const start = button('pf-primary', 'Start flight', startFlight, 'play');
    const log = button('pf-second', 'Flight log', showLog, 'calendar');
    const target = challenge?.replay.score;
    const goal = target === STAR_COUNT ? 'Match ' : 'Beat ';
    const objective = challenge
      ? h('strong', { class: 'pf-target' }, icon('ghost'), goal + (personal ? 'your best' : 'the ghost') +
        ' · ' + target + (target === 1 ? ' star' : ' stars'))
      : h('strong', {}, endless ? 'Fly through the gaps. Catch stars.' : 'Catch 40 stars before the finish line.');
    const content = h('div', { class: 'pf-ready' },
      invalid && h('p', { class: 'pf-alert' }, 'Invalid ghost link. Try today’s flight.'),
      objective, h('p', {}, controls), h('div', { class: 'pf-flight-actions' }, start,
        endless ? button('pf-second pf-daily', 'Daily course', daily, 'calendar') : log),
      !endless && h('div', { class: 'pf-links' }, menu(), challenge && todayLink));
    announce.textContent = objective.textContent + ' ' + controls;
    show('ready', content, start);
  }

  function startFlight() {
    syncDay();
    if (endless) {
      seed = crypto.getRandomValues(new Uint32Array(1))[0];
      inputs = '';
      syncNote = null;
    }
    run = endless ? seededFlight(seed) : newFlight(course(day));
    ghost = challenge ? newFlight(run.stars) : null;
    elapsed = 0;
    resume();
  }

  function resume() {
    hud();
    announce.textContent = 'Flying. ' + controls + ' Press P to pause.';
    show('play');
    last = performance.now();
  }

  function pause() {
    if (mode !== 'play') return;
    const go = button('pf-primary', 'Resume', resume, 'play');
    show('paused', h('div', { class: 'pf-flight-card' },
      h('h2', {}, 'Paused'), h('strong', {}, star(), ' ' + run.score + ' · ' + distance(run) + ' m'),
      h('p', {}, controls), h('div', { class: 'pf-flight-actions' }, go,
        button('pf-second', 'Restart', startFlight)), menu()), go);
    announce.textContent = 'Flight paused.';
  }

  function showHangar() {
    returnTo = mode === 'finished' ? finish : ready;
    const best = unlocked();
    const picks = liveries.map((livery, i) => {
      const locked = livery.threshold > best;
      const label = locked ? (livery.threshold ? livery.threshold + ' stars' : 'Finish a flight')
        : i === paintIndex ? 'Selected' : 'Choose';
      return h('button', { class: 'pf-color', type: 'button', disabled: locked,
        'aria-pressed': String(i === paintIndex), onclick: () => {
          paintIndex = i;
          art.select(livery);
          savePaint(i);
          returnTo();
        } }, planeSprite(livery.colors), h('b', {}, livery.name), h('small', {}, locked && icon('lock'), label));
    });
    const back = button('pf-second', 'Back', returnTo, 'chevL');
    show('hangar', h('div', { class: 'pf-flight-card pf-hangar' },
      h('h2', {}, 'Plane colors'),
      h('div', { class: 'pf-paints' }, picks),
      h('p', {}, 'Unlock colors on this device. Every plane flies the same.'), back), picks[paintIndex]);
  }

  // Cancel even a pending import when the originating screen goes away.
  function dismissPicker() {
    picker?.controller.abort();
    picker = null;
  }

  function messageAction(href, feedback, bestDay) {
    if (!owner) return null;
    const label = bestDay ? 'Message a friend with your best flight for ' + dateLabel(bestDay) : 'Message a friend';
    const action = button(bestDay ? 'pf-send' : 'pf-message', bestDay ? h('span', {}, 'Send') : label, async () => {
      if (picker || !action.isConnected || owner !== userKey()) return;
      const controller = new AbortController();
      const { signal } = controller;
      picker = { controller, session: getToken() };
      action.setAttribute('aria-busy', 'true');
      try {
        const { openPass } = await import('../chat/share-pass.js?v=pf2');
        if (signal.aborted || owner !== userKey() || !action.isConnected) return;
        await openPass({ href, returnFocus: action, signal });
      } catch {
        if (!signal.aborted && action.isConnected) {
          feedback.textContent = bestDay ? 'Couldn’t open Messages. Try again later.'
            : 'Couldn’t open Messages. Copy the ghost link instead.';
          focus(action);
        }
      } finally {
        action.removeAttribute('aria-busy');
        if (picker?.controller === controller) picker = null;
      }
    }, 'chat');
    action.setAttribute('aria-haspopup', 'dialog');
    if (bestDay) {
      action.setAttribute('aria-label', label);
      action.title = label;
    }
    return action;
  }

  function showLog() {
    returnTo = mode === 'finished' ? finish : ready;
    const back = button('pf-second', 'Back', returnTo, 'chevL');
    const rows = flightLog().sort((a, b) => b.day.localeCompare(a.day));
    const streak = flightStatus().streak;
    const feedback = h('div', { class: 'pf-send-note', role: 'status' });
    show('log', h('div', { class: 'pf-flight-card pf-log' },
      h('h2', {}, 'Flight log'),
      h('strong', {}, icon('flame'), streak + ' day streak'),
      rows.length ? h('ol', {}, rows.map(row => {
        const race = bestChallenge(row);
        const play = race && button('pf-race', 'Race best', () => openRoute('', race), 'ghost');
        if (play) play.setAttribute('aria-label', 'Race best for ' + dateLabel(row.day));
        return h('li', {},
          h('span', {}, dateLabel(row.day), h('small', {}, row.runs + (row.runs === 1 ? ' run' : ' runs'))),
          h('b', {}, star(), ' ' + row.best + '/40'), play,
          race && owner && messageAction(ghostURL(row.ghost), feedback, row.day));
      })) :
        h('p', {}, 'Finish a flight to start your log.'),
      owner && feedback,
      h('p', {}, 'Bests stay on this device. Daily routes change at midnight in New York.'),
      h('div', { class: 'pf-flight-actions' }, back,
        challenge && button('pf-link', 'Today’s flight', daily, 'sunrise'))), back);
  }

  function finish() {
    const retry = button('pf-primary', 'Fly again', startFlight, 'play');
    const gained = liveries.filter(l => l.threshold > result.previous && l.threshold <= run.score);
    const unlock = gained.length === 1 ? gained[0].name + ' unlocked!' : gained.length + ' colors unlocked!';
    const award = gained.length > 0 && button('pf-link pf-unlock', unlock, showHangar, 'palette');
    const unavailable = !result.saved && h('p', {}, 'Storage unavailable. Progress kept for this tab only.');
    if (endless) {
      const heading = result.record ? 'New best!' : 'Flight over';
      const card = h('div', { class: 'pf-flight-card pf-result' },
        h('h2', {}, heading), h('div', { class: 'pf-total' }, distance(run) + ' m'),
        award, h('p', { class: 'pf-stats' }, h('b', {}, star(), ' ' + run.score),
          h('b', {}, run.passed + (run.passed === 1 ? ' gate' : ' gates')), h('b', {}, 'Best ' + result.best + ' m')),
        h('p', {}, run.passed === 0 ? 'Stay between the striped barriers.' :
          run.longest < SHIELD_CHAIN ? 'Catch 6 stars in a row for a shield.' : 'Best chain · ' + run.longest + ' stars'),
        h('div', { class: 'pf-flight-actions' }, retry, menu()), syncNote, unavailable);
      show('finished', card, retry);
      announce.textContent = heading + '. ' + distance(run) + ' metres. ' + run.score + ' stars.';
      return;
    }
    const href = ghostURL(challengeHash(day, run));
    const feedback = h('div', { class: 'pf-feedback', role: 'status' },
      owner ? 'The ghost link contains only the route and controls.' : 'Your link replays this flight without your name.');
    function manual() {
      const input = h('input', { readonly: true, 'aria-label': 'Ghost link', value: href });
      feedback.replaceChildren(input);
      input.select();
    }
    const copy = button('pf-second', 'Copy ghost link', async () => {
      try {
        await navigator.clipboard.writeText(href);
        feedback.textContent = 'Copied! Send the link to race your ghost.';
      } catch { manual(); }
    }, 'users');
    const share = navigator.share && tool('Share ghost link', async () => {
      try {
        await navigator.share({ title: 'Paper Flight', text: 'I caught ' + run.score + ' stars. Race my ghost!', url: href });
      } catch (e) { if (e.name !== 'AbortError') manual(); }
    }, icon('arrow'));
    const heading = personal ? (run.score === ghost.score ? 'Best matched!' : run.score > ghost.score ? 'New best!' : 'Best stands')
      : ghost ? (run.score === ghost.score ? 'A tie!' : run.score > ghost.score ? 'Ghost beaten!' : 'Ghost wins')
      : run.score === STAR_COUNT ? 'Perfect flight!' : result.record ? 'New best!' : 'Flight complete';
    const summary = ghost ? (personal ? 'My ghost ' : 'Ghost ') + ghost.score : 'Best chain ' + run.longest;
    const card = h('div', { class: 'pf-flight-card pf-result' },
      h('h2', {}, heading),
      h('div', { class: 'pf-total' }, star(), String(run.score), h('small', {}, '/40')),
      award,
      trace(run, ghost),
      h('p', { class: 'pf-stats' }, h('b', {}, 'Best ' + result.best), h('b', { class: ghost ? 'pf-target' : '' }, summary),
        h('b', {}, flightStatus().streak + ' day streak')),
      h('div', { class: 'pf-flight-actions' }, retry, copy, share),
      messageAction(href, feedback), feedback,
      h('div', { class: 'pf-links' }, menu(), button('pf-link', 'Flight log', showLog, 'calendar'),
        (challenge || day !== flightDay()) && button('pf-link', 'Today’s flight', daily, 'sunrise')),
      unavailable);
    show('finished', card, retry);
    announce.textContent = heading + '. ' + run.score + ' of 40 stars. ' + summary;
  }

  listen(stage, 'pointerdown', e => {
    if (mode !== 'play' || pointer !== null || e.button !== 0 || e.target.closest('button')) return;
    e.preventDefault();
    pointer = e.pointerId;
    stage.setPointerCapture(pointer);
    focus(stage);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    listen(stage, type, e => { if (pointer === e.pointerId) pointer = null; });
  }
  listen(stage, 'contextmenu', e => { if (mode === 'play') e.preventDefault(); });
  listen(game, 'keydown', e => {
    e.stopPropagation();
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.matches('input')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (e.repeat) return;
      if (mode === 'play') pause();
      else if (mode === 'log' || mode === 'hangar') returnTo();
      else if (mode === 'paused') resume();
      else if (mode === 'finished' || (mode === 'ready' && !endless)) openRoute();
    } else if (e.code === 'KeyP' && !e.repeat) {
      if (mode === 'play') pause();
      else if (mode === 'paused') resume();
    } else if (e.code === 'Space' && (e.target === stage || e.target.classList.contains('pf-primary'))) {
      e.preventDefault();
      if (e.repeat) return;
      if (mode === 'ready' || mode === 'finished') startFlight();
      else if (mode === 'paused') resume();
      if (mode === 'play') space = true;
    }
  });
  listen(game, 'keyup', e => { if (e.code === 'Space') space = false; });
  listen(window, 'blur', pause);
  listen(window, 'focus', () => {
    if (!picker && document.activeElement === document.body) focus(panel.querySelector('.pf-primary') || stage);
  });
  listen(window, 'pagehide', () => { dismissPicker(); pause(); });
  listen(document, 'visibilitychange', () => {
    if (document.hidden) pause();
    watchDay();
    last = 0;
    paint();
  });
  listen(media, 'change', preferences);
  stage.append(canvas, panel, hint, bar, announce);
  game.append(stage);
  document.body.append(game);
  preferences();
  ready();
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(stage);

  return () => {
    dispose = null;
    dismissPicker();
    observer.disconnect();
    unsubscribe();
    unprefs();
    stop.abort();
    clearTimeout(dateTimer);
    cancelAnimationFrame(frame);
    audio?.close().catch(() => {});
    game.remove();
  };
}

openRoute(location.hash);
document.getElementById('pf-loading')?.remove();
window.addEventListener('hashchange', () => openRoute(location.hash));
