// Brawl Period — boot, the fixed 60 Hz loop, match flow, events -> audio/effects, and the glue to the menus.
import { settings, saveSettings, SAVE_KEY } from './settings.js';
import { Renderer } from './render.js';
import { FX, PLAYER_COLORS } from './fx.js';
import { Hud } from './hud.js';
import { Input, Controller } from './input.js';
import { CPU } from './ai.js';
import { Match } from './game.js';
import { audio } from './audio.js';
import { UI } from './ui.js';
import { Touch } from './touch.js';
import { Net } from './net.js';
import { CHAR_IDS } from './chars/index.js';

const STEP = 1 / 60;
const canvas = document.getElementById('screen');
const fpsEl = document.getElementById('fps');

export const app = {
  renderer: null, fx: new FX(), hud: new Hud(), input: null, touch: null, ui: null, net: null,
  scene: 'title', match: null, setup: null, ctrls: {}, paused: false, demo: false,
  tr: { speed: 1, hitboxes: false, trajectory: true, dummy: 'stand', dummyLevel: 5, advance: 0 },
  tick: 0, resultsShown: false, loops: new Map(), guest: false,
};
window.__bp = app; // handy for testing in the console

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
}
addEventListener('resize', resize);
resize();

app.renderer = new Renderer(canvas);
app.input = new Input(canvas);
app.touch = new Touch(document.getElementById('touch'), app.input.touch, () => app.togglePause());
app.fx.setQuality(settings.gfx.fx, settings.gfx.glow);
audio.setVolumes(settings.audio);

app.view = {
  toWorld(px, py) {
    const R = app.renderer, vr = R.viewRect;
    if (!vr) return null;
    const dpr = canvas.width / canvas.clientWidth;
    const ix = (px * dpr - vr.x) / vr.w * R.W, iy = (py * dpr - vr.y) / vr.h * R.H;
    return [(ix - R.W / 2) / R.s + R.cam.x, (iy - R.H / 2) / R.s + R.cam.y];
  },
};

// ---- starting matches ----
app.applyGfx = () => {
  const R = app.renderer;
  if (R.resKey !== settings.gfx.res) R.setRes(settings.gfx.res);
  if (app.match) { R.stageId = null; R.setStage(app.match.stage.id); }
  app.fx.setQuality(settings.gfx.fx, settings.gfx.glow);
  fpsEl.hidden = !settings.gfx.showFps;
};

app.startMatch = (setup, opts = {}) => {
  stopAllLoops();
  app.setup = setup;
  app.demo = !!opts.demo;
  const players = setup.players.filter((p) => p.type !== 'off');
  const m = new Match({
    mode: setup.mode === 'training' ? 'training' : setup.mode,
    stage: setup.stage, rules: setup.rules,
    players: players.map((p, i) => ({ slot: p.slot ?? i, char: p.char, pal: p.pal, cpu: p.type === 'cpu' ? p.level : 0, name: p.name || '', team: p.slot ?? i })),
    skipIntro: !!opts.demo || setup.mode === 'training',
    tapJump: settings.controls.tapJump, deadzone: settings.controls.deadzone,
    training: setup.mode === 'training' ? { infinite: true, dummyPct: 0, resetPct: true } : null,
  });
  app.match = m;
  app.ctrls = {};
  players.forEach((p, i) => {
    const slot = p.slot ?? i;
    if (p.type === 'cpu') {
      const mode = setup.mode === 'training' && !opts.demo ? app.tr.dummy : 'cpu';
      app.ctrls[slot] = { type: 'cpu', cpu: new CPU(mode === 'cpu' && setup.mode === 'training' ? app.tr.dummyLevel : p.level, slot + 1 + (Date.now() & 255), mode) };
    } else if (p.type === 'net') app.ctrls[slot] = { type: 'net' };
    else app.ctrls[slot] = { type: 'local', ctrl: new Controller(p.control || 'solo', app.input) };
  });
  const usesTouch = players.some((p) => p.type === 'human' && p.control === 'touch');
  app.touch.show(usesTouch && !opts.demo);
  app.renderer.resetVisuals();
  app.renderer.setStage(m.stage.id);
  app.fx.clear(); app.hud.reset();
  app.paused = false; app.menuOpen = false; app.resultsShown = false;
  app.scene = opts.demo ? 'title' : 'match';
  audio.music(opts.demo ? 'menu' : m.stage.music);
  if (!opts.demo) app.ui.hide();
};

app.startDemo = () => {
  const chars = CHAR_IDS;
  const a = chars[Math.floor(Math.random() * chars.length)], b = chars[Math.floor(Math.random() * chars.length)];
  const stages = ['rooftop', 'citadel'];
  app.startMatch({
    mode: 'versus', stage: stages[Math.floor(Math.random() * stages.length)], rules: { stocks: 99, time: 0, supers: true, ratio: 1.3 },
    players: [{ slot: 0, char: a, pal: Math.floor(Math.random() * 4), type: 'cpu', level: 8 }, { slot: 1, char: b, pal: Math.floor(Math.random() * 4), type: 'cpu', level: 8 }],
  }, { demo: true });
  for (const F of app.match.fighters) F.meter = 60;
};

app.quitToMenu = () => {
  stopAllLoops();
  if (app.net) app.net.leave();
  app.touch.show(false);
  app.paused = false;
  app.startDemo();
  app.ui.title();
};

app.togglePause = () => {
  if (app.scene !== 'match' || !app.match || app.match.phase === 'end') return;
  if (app.guest || (app.net && app.net.connected)) { app.menuOpen = !app.menuOpen; app.ui.pause(app.menuOpen); return; }
  app.paused = !app.paused;
  app.ui.pause(app.paused);
  if (app.paused) stopAllLoops();
};

app.restart = () => { if (app.setup) app.startMatch(app.setup); };

// ---- events -> sound & effects (also used for online guests) ----
function pan(x) { return Math.max(-0.6, Math.min(0.6, (x - app.renderer.cam.x) / 320 * 0.6)); }
export function handleEvents(evs, match) {
  const R = app.renderer;
  for (const e of evs) {
    switch (e.k) {
      case 'sfx': {
        if (app.demo && !['hit_l', 'hit_xl', 'ko_blast', 'web_shoot', 'plasma_fire', 'elec'].includes(e.n)) break;
        const o = e.o || {};
        const vol = (o.vol ?? 1) * (app.demo ? 0.35 : 1);
        if (o.loop) { startLoop(e.s, e.n, { vol }); break; }
        audio.play(e.n, { vol, pitch: o.pitch ?? 1, pan: pan(e.x || 0) });
        break;
      }
      case 'stop': stopLoop(e.s, e.n); break;
      case 'fx': app.fx.spawn(e.n, e.x, e.y, e.o || {}); break;
      case 'shake': R.shake(e.a); break;
      case 'ko':
        app.fx.spawn('ko', e.x, e.y, { s: e.s, ang: e.ang });
        R.flash(0.3, PLAYER_COLORS[e.s % 4]); R.shake(12);
        if (!app.demo) audio.duck(0.6, 1.2);
        stopLoopsFor(e.s);
        break;
      case 'kohit': {
        R.zoomPunch = 0.12; R.zoomAt = [R.X(e.x), R.Y(e.y)];
        R.flash(0.28, '#ffffff');
        app.fx.spawn('kohit', e.x, e.y, { a: e.a });
        break;
      }
      case 'count': app.hud.countdown(e.n); audio.play(e.n > 0 ? 'countdown' : 'go'); break;
      case 'game':
        app.hud.showBanner('GAME!', '#ffe36b', 160); audio.play('game'); audio.duck(0.85, 2.2);
        stopAllLoops();
        break;
      case 'cine': audio.duck(0.5, 0.8); R.flash(0.25, '#ffffff'); break;
      default: break;
    }
  }
  void match;
}

function startLoop(slot, name, o) {
  const key = slot + ':' + name;
  if (app.loops.has(key)) return;
  const h = audio.loop(name, o);
  app.loops.set(key, { h, slot, name, t: 0 });
}
function stopLoop(slot, name) { const key = slot + ':' + name; const l = app.loops.get(key); if (l) { l.h.stop(); app.loops.delete(key); } }
function stopLoopsFor(slot) { for (const [k, l] of app.loops) if (l.slot === slot) { l.h.stop(); app.loops.delete(k); } }
function stopAllLoops() { for (const l of app.loops.values()) l.h.stop(); app.loops.clear(); }
function checkLoops(match) {
  for (const [k, l] of app.loops) {
    const F = match.fighter(l.slot);
    l.t++;
    let ok = !!F && !F.dead;
    if (ok && l.name === 'smash_charge') { ok = F.state === 'attack' && F.charge > 0 && F.mf === F.move?.charge; if (ok) l.h.setPitch(1 + F.charge / 60); }
    if (ok && l.name === 'plasma_charge') { ok = F.state === 'attack' && F.moveId === 'nspecial' && F.mf === 10; if (ok) l.h.setPitch(1 + Math.min(1, (F.data?.ch || 0) / 75)); }
    if (ok && l.name === 'jet') ok = F.state === 'attack' && F.moveId === 'uspecial' && F.mf <= 36;
    if (!ok || app.paused) { l.h.stop(); app.loops.delete(k); }
  }
}
app.handleEvents = handleEvents;
app.checkLoops = checkLoops;

// visual-only extras derived from the simulation
function sideEffects(match) {
  for (const F of match.fighters) {
    if (F.state === 'hitstun' && F.hitlag === 0) {
      const sp = Math.hypot(F.kbx, F.kby);
      if (sp > 4.5 && (app.tick & 1)) app.fx.part({ x: F.x + (Math.random() - 0.5) * 6, y: F.y - F.S.height * 0.5 + (Math.random() - 0.5) * 6, vx: 0, vy: 0, drag: 0.9, life: 26, size: 2 + Math.min(4, sp * 0.3), c: '#e9e4f5', c2: '#8d86a3', kind: 'puff' });
    }
    if ((F.state === 'run' || F.state === 'dash') && F.char.id === 'drevil' && (app.tick % 3 === 0)) app.fx.spawn('jetfire', F.x - F.facing * 4, F.y + 1, { pal: F.pal, n: 1 });
    if (F.state === 'run' && F.char.id === 'webdude' && (app.tick % 9 === 0)) app.fx.spawn('dust', F.x - F.facing * 6, F.y, { n: 1, dir: -F.facing });
  }
}

// ---- the loop ----
let last = performance.now(), acc = 0, fpsN = 0, fpsT = 0;
function gatherInputs(match) {
  const inputs = {};
  for (const F of match.fighters) {
    const c = app.ctrls[F.slot];
    if (!c) continue;
    if (c.type === 'local') inputs[F.slot] = c.ctrl.read(F, app.view);
    else if (c.type === 'cpu') inputs[F.slot] = c.cpu.think(F, match);
    else if (c.type === 'net' && app.net) inputs[F.slot] = app.net.inputFor(F.slot);
  }
  return inputs;
}

function tick() {
  const m = app.match;
  if (!m) return;
  app.tick++;
  if (app.guest) { app.net.guestTick(); app.fx.update(); checkLoops(app.net.view); return; }
  if (app.paused) {
    if (!(m.training && app.tr.advance > 0)) return;
    app.tr.advance--;
  } else {
    if (m.slow > 0) { m.slow--; if (app.tick & 1) return; }
    if (m.training) {
      const sp = app.tr.speed;
      if (sp === 0.5 && (app.tick & 1)) return;
      if (sp === 0.25 && (app.tick & 3)) return;
    }
  }
  const inputs = gatherInputs(m);
  m.step(inputs);
  handleEvents(m.ev, m);
  if (app.net && app.net.host && app.net.wasOnline && !app.demo) app.net.hostAfterStep(m);
  sideEffects(m);
  checkLoops(m);
  app.fx.update();
  app.renderer.updateCamera(m);
  if (m.phase === 'end' && m.endT > 150 && !app.resultsShown && !app.demo) {
    app.resultsShown = true;
    recordResults(m);
    audio.music('results');
    app.ui.results(m);
  }
  if (app.demo) {
    const out = m.fighters.some((f) => f.stocks < 96) || m.frame > 60 * 75;
    if (out && app.scene === 'title') app.startDemo();
  }
}

function recordResults(m) {
  const rec = settings.records;
  rec.matches++;
  const me = m.fighters.find((f) => app.ctrls[f.slot]?.type === 'local');
  if (me && m.winner === me) {
    rec.wins++;
    const cpu = m.fighters.filter((f) => f.cpu).map((f) => f.cpu);
    if (cpu.length) rec.bestCpuWin = Math.max(rec.bestCpuWin, ...cpu);
  }
  if (me) rec.kos += me.stats.kos;
  saveSettings();
}

function draw() {
  const m = app.guest ? app.net.view : app.match;
  const R = app.renderer;
  if (!m) { R.dctx.fillStyle = '#05030a'; R.dctx.fillRect(0, 0, canvas.width, canvas.height); return; }
  if (app.guest) R.updateCamera(m);
  const showHud = (app.scene === 'match' || app.scene === 'results') && !app.noHud;
  R.render(m, app.fx, showHud ? app.hud : null, { training: m.training ? app.tr : null, noTags: app.noHud || app.demo });
  if (m.training && app.scene === 'match') app.hud.drawTraining(R, m, app.tr, app.paused ? ['PAUSED: N = NEXT FRAME'] : ['R RESET  ESC MENU']);
  if (app.scene === 'title' && !app.noHud) { R.ctx.fillStyle = 'rgba(8,4,20,0.35)'; R.ctx.fillRect(0, 0, R.W, R.H); }
  R.present();
}

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000; last = now;
  if (dt > 0.25) dt = 0.25;
  acc += dt;
  let n = 0;
  while (acc >= STEP && n < 5) { tick(); acc -= STEP; n++; }
  if (n === 5) acc = 0;
  draw();
  autoQuality(dt);
  fpsN++; fpsT += dt;
  if (fpsT >= 0.5) { if (!fpsEl.hidden) fpsEl.textContent = Math.round(fpsN / fpsT) + ' FPS · ' + app.renderer.W + 'x' + app.renderer.H; fpsN = 0; fpsT = 0; }
}

// lower the pixel resolution by itself if this computer can't keep up (only until the player picks one)
let aqN = 0, aqT = 0;
function autoQuality(dt) {
  if (app.scene !== 'match' || app.paused || !settings.gfx.autoRes || document.hidden) { aqN = 0; aqT = 0; return; }
  aqN++; aqT += dt;
  if (aqT < 4) return;
  const fps = aqN / aqT; aqN = 0; aqT = 0;
  if (fps >= 50) return;
  const next = settings.gfx.res === 'ultra' ? 'hd' : settings.gfx.res === 'hd' ? 'retro' : null;
  if (!next) { settings.gfx.autoRes = false; return; }
  settings.gfx.res = next; saveSettings(); app.applyGfx();
  app.hud.toast('LOWERED QUALITY FOR SMOOTHER PLAY (SETTINGS)', 200);
}

// ---- keys that aren't gameplay ----
app.input.onKey = (e) => {
  audio.unlock();
  if (app.ui.capture && app.ui.capture(e)) return;
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (app.scene === 'match') { app.togglePause(); e.preventDefault(); return; }
    app.ui.back();
    return;
  }
  if (app.scene === 'match' && app.match && app.match.training) {
    if (e.code === 'KeyR') { app.match.resetPositions(); app.fx.clear(); app.renderer.resetVisuals(); }
    if (e.code === 'KeyN' && app.paused) app.tr.advance = 1;
    if (e.code === 'KeyH') app.tr.hitboxes = !app.tr.hitboxes;
  }
  if (app.scene !== 'match') app.ui.key(e);
};
addEventListener('pointerdown', () => audio.unlock(), { capture: true });
addEventListener('touchstart', () => audio.unlock(), { capture: true, passive: true });

// gamepad start = pause; gamepad menu navigation is basic (A = click focused)
let padPrev = {};
setInterval(() => {
  for (const p of app.input.pads()) {
    const st = !!p.buttons[9]?.pressed, prev = padPrev[p.index];
    if (st && !prev) { audio.unlock(); if (app.scene === 'match') app.togglePause(); else app.ui.back(); }
    padPrev[p.index] = st;
  }
}, 50);

document.addEventListener('visibilitychange', () => { if (document.hidden && app.scene === 'match' && !app.paused && !app.net?.connected) app.togglePause(); });

// ---- Free Period hub: say hello so it can hand over the sign-in, and report rooms ----
app.account = (() => {
  try { const u = JSON.parse(localStorage.getItem('fp.user') || 'null'); return u && u.username ? u : null; } catch { return null; }
})();
try { if (window.parent !== window) window.parent.postMessage({ type: 'fp:hello', game: 'brawl-period' }, '*'); } catch { /* not framed */ }
addEventListener('storage', (e) => { if (e.key === SAVE_KEY) { /* another tab changed settings */ } });

app.ui = new UI(app);
app.net = new Net(app);
app.startDemo();
const params = new URLSearchParams(location.search);
const join = (params.get('join') || params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
if (join) app.ui.online(join);
else if (params.get('mode') === 'training') app.ui.setup('training');
else app.ui.title();
requestAnimationFrame(frame);
