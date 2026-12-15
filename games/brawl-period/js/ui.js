// Menus (DOM over the game canvas): title, fighter setup, pause + training panel, results, settings, how to play, online.
import { settings, saveSettings, SCHEMES, ACTIONS, RES, schemeKeys, resetScheme } from './settings.js';
import { CHARS, CHAR_IDS } from './chars/index.js';
import { renderPortrait } from './render.js';
import { stageThumb, STAGES } from './stage-art.js';
import { CONTROL_KINDS } from './input.js';
import { audio } from './audio.js';
import { PLAYER_COLORS } from './fx.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEYNAME = { Space: 'SPACE', Mouse0: 'CLICK', Mouse2: '2-FINGER CLICK', ShiftLeft: 'L-SHIFT', ShiftRight: 'R-SHIFT', Semicolon: ';', Comma: ',', Period: '.', Slash: '/', Quote: "'", Backslash: '\\', Enter: 'ENTER', NumpadEnter: 'NUM ENTER', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Backquote: '`', Tab: 'TAB', ControlLeft: 'L-CTRL', AltLeft: 'L-ALT' };
export const keyName = (c) => KEYNAME[c] || c.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'NUM ');
const swatchColor = (p) => p.suit || p.cape || p.jade || p.armor;
const STAGE_IDS = ['rooftop', 'citadel', 'lab'];
const coarse = matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches;

function portraitEl(charId, pal, size, kind = 'full') {
  const c = renderPortrait(CHARS[charId], pal, size, kind);
  c.style.imageRendering = 'pixelated';
  return c;
}

function defaults(mode) {
  const p = (slot, type, char, control, level = 5) => ({ slot, type, char, pal: slot === 2 ? 2 : 0, control, level, name: '' });
  const hum = coarse ? 'touch' : 'solo';
  if (mode === 'versus') return { mode, stage: 'rooftop', rules: { ...settings.rules }, players: [p(0, 'human', 'webdude', 'p1'), { ...p(1, 'human', 'drevil', 'p2') }] };
  if (mode === 'training') return { mode, stage: 'lab', rules: { ...settings.rules, stocks: 99, time: 0 }, players: [p(0, 'human', 'webdude', hum), p(1, 'cpu', 'drevil', '', 1)] };
  return { mode, stage: 'rooftop', rules: { ...settings.rules }, players: [p(0, 'human', 'webdude', hum), p(1, 'cpu', 'drevil', '', 5)] };
}

export class UI {
  constructor(app) {
    this.app = app;
    this.root = document.getElementById('ui');
    this.cur = null; this.prev = null; this.capture = null;
    this.root.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) audio.unlock(); });
  }
  hide() { this.root.innerHTML = ''; this.cur = null; }
  set(html, name) { this.root.innerHTML = html; this.cur = name; this.focusIdx = -1; }
  sfx(n) { audio.play(n, { vol: 0.7 }); }

  back() {
    const c = this.cur;
    if (c === 'settings' || c === 'moves') { this.sfx('ui_back'); if (this.prev) this.prev(); return; }
    if (c === 'setup' || c === 'howto' || c === 'online') { this.sfx('ui_back'); if (c === 'online') this.app.net.leave(); this.title(); return; }
    if (c === 'results') { this.app.quitToMenu(); }
  }
  key(e) {
    const btns = [...this.root.querySelectorAll('.btn:not(:disabled)')];
    if (!btns.length) return;
    const nextK = ['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD', 'Tab'], prevK = ['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA'];
    if (nextK.includes(e.code) || prevK.includes(e.code)) {
      e.preventDefault();
      this.focusIdx = ((this.focusIdx ?? -1) + (nextK.includes(e.code) ? 1 : -1) + btns.length) % btns.length;
      btns.forEach((b, i) => b.classList.toggle('sel', i === this.focusIdx));
      btns[this.focusIdx].focus({ preventScroll: false });
      this.sfx('ui_move');
    } else if ((e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyJ') && this.focusIdx >= 0 && btns[this.focusIdx]) {
      e.preventDefault(); btns[this.focusIdx].click();
    } else if (e.code === 'Enter' && this.cur === 'setup') { this.root.querySelector('[data-fight]')?.click(); }
  }

  // ---- title ----
  title() {
    const app = this.app;
    if (app.scene !== 'title') app.startDemo();
    app.scene = 'title';
    audio.music('menu');
    const r = settings.records;
    const who = app.account ? `Signed in as ${esc(app.account.username)} · ` : '';
    this.set(`
      <div class="title">
        <div class="logo">BRAWL<br><span>PERIOD</span></div>
        <div class="tagline">PIXEL PLATFORM FIGHTER · A FREE PERIOD ORIGINAL</div>
        <div class="menu">
          <button class="btn" data-go="bots">VS BOTS<small>Fight CPUs, levels 1-9</small></button>
          <button class="btn mag" data-go="versus">VERSUS<small>2-4 players, one screen</small></button>
          <button class="btn cyan" data-go="online">ONLINE<small>Play a friend with a room code</small></button>
          <button class="btn gold" data-go="training">TRAINING<small>Hitboxes, frame data, dummy</small></button>
          <button class="btn ghost" data-go="howto">HOW TO PLAY</button>
          <button class="btn ghost" data-go="settings">SETTINGS</button>
        </div>
      </div>
      <div class="footer">${who}${r.matches} matches · ${r.wins} wins · ${r.kos} KOs${r.bestCpuWin ? ' · beat CPU lv ' + r.bestCpuWin : ''}</div>`, 'title');
    this.root.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => {
      this.sfx('ui_select');
      const g = b.dataset.go;
      if (g === 'howto') this.howto();
      else if (g === 'settings') this.settings(() => this.title());
      else if (g === 'online') this.online();
      else this.setup(g);
    }));
  }

  // ---- fighter setup ----
  setup(mode) {
    const saved = settings.lastSetup && settings.lastSetup[mode];
    this.S = saved ? JSON.parse(JSON.stringify(saved)) : defaults(mode);
    this.S.mode = mode;
    if (mode === 'training') this.S.stage = this.S.stage || 'lab';
    this.app.scene = 'setup';
    this.renderSetup();
  }
  renderSetup() {
    const S = this.S, mode = S.mode;
    const title = { versus: 'VERSUS', bots: 'VS <span>BOTS</span>', training: '<span>TRAINING</span>' }[mode];
    const slotHtml = S.players.map((p, i) => {
      const ch = CHARS[p.char], pc = PLAYER_COLORS[i];
      const isDummy = mode === 'training' && i === 1;
      const typeSeg = isDummy ? '' : `<div class="seg" style="--pc:${pc}">
          <button data-type="${i}:human" class="${p.type === 'human' ? 'on' : ''}">PLAYER</button>
          <button data-type="${i}:cpu" class="${p.type === 'cpu' ? 'on' : ''}">CPU</button></div>`;
      let extra = '';
      if (p.type === 'human') {
        extra = `<div class="field">CONTROLS<select data-ctl="${i}">${CONTROL_KINDS.map(([k, n]) => `<option value="${k}" ${p.control === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
          <div class="tiny mute">${esc(SCHEMES[p.control]?.hint || (p.control === 'touch' ? 'On-screen stick and buttons' : 'Stick move · A attack · B special · X/Y jump · RB/triggers shield · LB grab · right stick smash'))}</div>`;
      } else if (isDummy) {
        const beh = [['stand', 'STAND'], ['crouch', 'CROUCH'], ['jump', 'JUMP'], ['shield', 'SHIELD'], ['walk', 'WALK'], ['cpu', 'FIGHT']];
        extra = `<div class="field">DUMMY<div class="seg" style="--pc:${pc};flex-wrap:wrap">${beh.map(([k, n]) => `<button data-dummy="${k}" class="${this.app.tr.dummy === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>`;
      } else {
        extra = `<div class="field">CPU LEVEL <span style="color:${pc}">${p.level}</span><input type="range" min="1" max="9" value="${p.level}" data-lvl="${i}"></div>`;
      }
      return `<div class="slot" style="--pc:${pc}">
        <div class="tag"><span>${isDummy ? 'DUMMY' : p.type === 'cpu' ? 'CPU' : 'P' + (i + 1)}</span>${i >= 2 ? `<button class="btn small red" data-rm="${i}">X</button>` : ''}</div>
        <div class="stage-pic" data-cyc="${i}"><div data-por="${i}"></div><div class="arrows"><button data-prev="${i}" aria-label="previous fighter">◀</button><button data-next="${i}" aria-label="next fighter">▶</button></div></div>
        <div class="cname">${esc(ch.name.toUpperCase())}<small>${esc(ch.tagline)}</small></div>
        <div class="swatches">${ch.palettes.map((pp, k) => `<button class="swatch ${p.pal === k ? 'on' : ''}" style="background:${swatchColor(pp)}" data-pal="${i}:${k}" title="${esc(pp.name)}"></button>`).join('')}</div>
        ${typeSeg}${extra}
      </div>`;
    }).join('');
    const canAdd = mode !== 'training' && S.players.length < 4;
    const R = S.rules;
    const seg = (key, opts) => `<div class="seg">${opts.map(([v, n]) => `<button data-rule="${key}:${v}" class="${String(R[key]) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    const conflict = this.controlConflict();
    this.set(`
      <div class="screen pnl">
        <div class="head"><h2>${title}</h2><div class="row"><button class="btn small ghost" data-howto>CONTROLS</button><button class="btn small ghost" data-back>BACK</button></div></div>
        <div class="slots">${slotHtml}${canAdd ? '<button class="add-slot" data-add>+ ADD PLAYER</button>' : ''}</div>
        <div class="setup-bottom">
          <div><h3>STAGE</h3><div class="stages">${STAGE_IDS.map((id) => `<button class="stage-card ${S.stage === id ? 'on' : ''}" data-stage="${id}"><div data-thumb="${id}"></div><div>${esc(STAGES[id].name.toUpperCase())}</div></button>`).join('')}</div></div>
          ${mode === 'training' ? `<div class="col tiny mute"><h3>TRAINING</h3>Infinite lives. R resets positions, H shows hitboxes, Esc opens the training menu (dummy %, speed, frame advance).</div>` : `<div><h3>RULES</h3><div class="rules">
            <div class="opt">STOCKS${seg('stocks', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']])}</div>
            <div class="opt">TIME${seg('time', [[0, 'OFF'], [2, '2M'], [3, '3M'], [5, '5M'], [8, '8M']])}</div>
            <div class="opt">SUPERS${seg('supers', [[true, 'ON'], [false, 'OFF']])}</div>
            <div class="opt">DAMAGE${seg('ratio', [[1, '1X'], [1.5, '1.5X'], [2, '2X']])}</div>
          </div></div>`}
        </div>
        <div class="go-bar"><span class="tiny" style="color:var(--red)">${conflict ? esc(conflict) : ''}</span><button class="btn" data-fight>FIGHT!</button></div>
      </div>`, 'setup');
    // canvases
    S.players.forEach((p, i) => {
      const holder = this.root.querySelector(`[data-por="${i}"]`);
      if (holder) holder.replaceWith(portraitEl(p.char, p.pal, 112, 'full'));
    });
    for (const id of STAGE_IDS) { const h = this.root.querySelector(`[data-thumb="${id}"]`); if (h) h.replaceWith(stageThumb(id, 192, 108)); }
    const q = (sel, fn) => this.root.querySelectorAll(sel).forEach((el) => el.addEventListener(el.tagName === 'SELECT' || el.type === 'range' ? 'input' : 'click', (e) => { fn(el, e); }));
    const cycle = (i, d) => { const p = S.players[i]; const k = CHAR_IDS.indexOf(p.char); p.char = CHAR_IDS[(k + d + CHAR_IDS.length) % CHAR_IDS.length]; p.pal = this.freePal(i, p.char); this.sfx('ui_move'); this.renderSetup(); };
    q('[data-prev]', (el, e) => { e.stopPropagation(); cycle(+el.dataset.prev, -1); });
    q('[data-next]', (el, e) => { e.stopPropagation(); cycle(+el.dataset.next, 1); });
    q('[data-cyc]', (el) => cycle(+el.dataset.cyc, 1));
    q('[data-pal]', (el) => { const [i, k] = el.dataset.pal.split(':').map(Number); S.players[i].pal = k; this.sfx('ui_move'); this.renderSetup(); });
    q('[data-type]', (el) => { const [i, t] = el.dataset.type.split(':'); const p = S.players[+i]; p.type = t; if (t === 'human' && !p.control) p.control = this.freeControl(); this.sfx('ui_move'); this.renderSetup(); });
    q('[data-ctl]', (el) => { S.players[+el.dataset.ctl].control = el.value; this.renderSetup(); });
    q('[data-lvl]', (el) => { S.players[+el.dataset.lvl].level = +el.value; el.previousElementSibling && (el.parentElement.querySelector('span').textContent = el.value); });
    q('[data-dummy]', (el) => { this.app.tr.dummy = el.dataset.dummy; this.renderSetup(); });
    q('[data-rm]', (el) => { S.players.splice(+el.dataset.rm, 1); S.players.forEach((p, i) => { p.slot = i; }); this.renderSetup(); });
    q('[data-add]', () => { const i = S.players.length; S.players.push({ slot: i, type: 'cpu', char: CHAR_IDS[i % CHAR_IDS.length], pal: this.freePal(i, CHAR_IDS[i % CHAR_IDS.length]), control: '', level: 5, name: '' }); this.sfx('ui_select'); this.renderSetup(); });
    q('[data-stage]', (el) => { S.stage = el.dataset.stage; this.sfx('ui_move'); this.renderSetup(); });
    q('[data-rule]', (el) => { const [k, v] = el.dataset.rule.split(':'); S.rules[k] = v === 'true' ? true : v === 'false' ? false : +v; this.sfx('ui_move'); this.renderSetup(); });
    q('[data-back]', () => this.back());
    q('[data-howto]', () => { this.prev = () => this.renderSetup(); this.howto(true); });
    q('[data-fight]', () => {
      if (this.controlConflict()) { this.sfx('ui_error'); return; }
      this.sfx('ui_start');
      settings.lastSetup = { ...(settings.lastSetup || {}), [S.mode]: JSON.parse(JSON.stringify(S)) };
      if (S.mode !== 'training') settings.rules = { ...settings.rules, ...S.rules, stage: S.stage };
      saveSettings();
      const setup = JSON.parse(JSON.stringify(S));
      this.app.startMatch(setup);
    });
  }
  freePal(i, char) {
    const used = this.S.players.filter((p, k) => k !== i && p.char === char).map((p) => p.pal);
    for (let k = 0; k < 4; k++) if (!used.includes(k)) return k;
    return 0;
  }
  freeControl() {
    const used = this.S.players.filter((p) => p.type === 'human').map((p) => p.control);
    for (const k of ['p1', 'p2', 'pad0', 'pad1', 'solo', 'touch']) if (!used.includes(k)) return k;
    return 'solo';
  }
  controlConflict() {
    const hs = this.S.players.filter((p) => p.type === 'human');
    const c = hs.map((p) => p.control);
    if (new Set(c).size !== c.length) return 'Two players have the same controls.';
    if (c.includes('solo') && (c.includes('p2') || c.includes('p1'))) return 'Keyboard + trackpad uses the whole keyboard: give the others Keyboard left/right or gamepads.';
    if (!hs.length) return '';
    return '';
  }

  // ---- pause ----
  pause(on) {
    if (!on) { this.hide(); return; }
    const app = this.app, m = app.match, tr = app.tr;
    const training = m && m.training;
    const seg = (key, opts) => `<div class="seg">${opts.map(([v, n]) => `<button data-tr="${key}:${v}" class="${String(tr[key]) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    const dummy = training ? m.fighters.find((f) => !f.human) : null;
    const me = training ? m.fighters.find((f) => f.human) : null;
    this.set(`<div class="overlay"><div class="pnl pause">
      <div class="head"><h2>${training ? '<span>TRAINING</span>' : 'PAUSED'}</h2><span class="tiny mute">${app.net?.connected ? 'Online: the match keeps going' : ''}</span></div>
      ${training ? `<div class="grid2">
        <div class="opt">DUMMY${seg('dummy', [['stand', 'STAND'], ['crouch', 'CROUCH'], ['jump', 'JUMP'], ['shield', 'SHIELD'], ['walk', 'WALK'], ['cpu', 'FIGHT']])}</div>
        <div class="opt">SPEED${seg('speed', [[1, '1X'], [0.5, '1/2'], [0.25, '1/4']])}</div>
        <div class="opt">DUMMY DAMAGE <span data-dp>${Math.round(dummy?.percent || 0)}%</span><input type="range" min="0" max="300" value="${Math.round(dummy?.percent || 0)}" data-dpct></div>
        <div class="opt">YOUR DAMAGE <span data-mp>${Math.round(me?.percent || 0)}%</span><input type="range" min="0" max="300" value="${Math.round(me?.percent || 0)}" data-mpct></div>
        <div class="opt">HITBOXES (H)${seg('hitboxes', [[true, 'SHOW'], [false, 'HIDE']])}</div>
        <div class="opt">LAUNCH PATH${seg('trajectory', [[true, 'SHOW'], [false, 'HIDE']])}</div>
        <div class="opt">CPU LEVEL (FIGHT)${seg('dummyLevel', [[1, '1'], [3, '3'], [5, '5'], [7, '7'], [9, '9']])}</div>
        <div class="opt">SUPER METER<button class="btn small gold" data-fill>FILL MY METER</button></div>
      </div>
      <div class="tiny mute">While paused: N steps one frame. R resets positions.</div>` : ''}
      <button class="btn" data-resume>RESUME</button>
      <div class="row" style="flex-wrap:nowrap">
        ${training ? '<button class="btn cyan" data-reset style="flex:1">RESET</button>' : ''}
        ${app.net?.connected ? '' : '<button class="btn ghost" data-restart style="flex:1">RESTART</button>'}
        <button class="btn ghost" data-moves style="flex:1">MOVES</button>
      </div>
      <div class="row" style="flex-wrap:nowrap">
        <button class="btn ghost" data-settings style="flex:1">SETTINGS</button>
        <button class="btn red" data-quit style="flex:1">QUIT</button>
      </div>
    </div></div>`, 'pause');
    const q = (sel, fn, ev = 'click') => this.root.querySelectorAll(sel).forEach((el) => el.addEventListener(ev, () => fn(el)));
    q('[data-resume]', () => app.togglePause());
    q('[data-restart]', () => { this.hide(); app.restart(); });
    q('[data-quit]', () => app.quitToMenu());
    q('[data-reset]', () => { m.resetPositions(); app.fx.clear(); app.renderer.resetVisuals(); app.togglePause(); });
    q('[data-settings]', () => { this.prev = () => this.pause(true); this.settings(() => this.pause(true)); });
    q('[data-moves]', () => { this.prev = () => this.pause(true); this.moves(); });
    q('[data-fill]', () => { if (me) me.meter = 100; this.sfx('super_ready'); });
    q('[data-tr]', (el) => {
      const [k, v] = el.dataset.tr.split(':');
      tr[k] = v === 'true' ? true : v === 'false' ? false : isNaN(+v) ? v : +v;
      if ((k === 'dummy' || k === 'dummyLevel') && dummy) {
        const c = app.ctrls[dummy.slot];
        if (c && c.type === 'cpu') { c.cpu.mode = tr.dummy; if (k === 'dummyLevel') { const L = tr.dummyLevel; Object.assign(c.cpu, new (c.cpu.constructor)(L, dummy.slot + 3, tr.dummy)); } }
      }
      this.pause(true);
    });
    q('[data-dpct]', (el) => { if (dummy) { dummy.percent = +el.value; m.tr.dummyPct = +el.value; } this.root.querySelector('[data-dp]').textContent = el.value + '%'; }, 'input');
    q('[data-mpct]', (el) => { if (me) { me.percent = +el.value; m.tr.myPct = +el.value; } this.root.querySelector('[data-mp]').textContent = el.value + '%'; }, 'input');
  }

  moves() {
    this.set(`<div class="overlay"><div class="pnl screen" style="width:min(900px,96vw)">
      <div class="head"><h2>MOVE LIST</h2><button class="btn small ghost" data-back>BACK</button></div>
      <div class="howto">${CHAR_IDS.map((id) => { const c = CHARS[id]; return `<div class="card"><b>${esc(c.name.toUpperCase())}</b> <span class="mute">${esc(c.tagline)}</span>
        <table class="movelist">${c.moveList.map(([n, how]) => `<tr><td>${esc(n)}</td><td>${esc(how)}</td></tr>`).join('')}</table></div>`; }).join('')}</div>
    </div></div>`, 'moves');
    this.root.querySelector('[data-back]').addEventListener('click', () => this.back());
  }

  // ---- results ----
  results(m) {
    const app = this.app;
    app.scene = 'results';
    const W = m.winner;
    const pc = W ? PLAYER_COLORS[W.slot % 4] : '#fff';
    const rows = (m.ranked || m.fighters).map((f, i) => `<tr><td style="color:${PLAYER_COLORS[f.slot % 4]}">${i + 1}. ${f.cpu ? 'CPU' : 'P' + (f.slot + 1)} ${esc((f.name || f.char.name).toUpperCase())}</td><td>${f.stats.kos}</td><td>${f.stats.falls}</td><td>${Math.round(f.stats.dmg)}%</td><td>${f.stats.maxCombo}</td></tr>`).join('');
    const online = app.net?.connected;
    this.set(`<div class="screen pnl">
      <div class="results">
        <div class="winner"><div data-win></div><div class="wtitle" style="color:${pc}">${W ? esc((W.name || W.char.name).toUpperCase()) + ' WINS!' : 'NO CONTEST'}</div></div>
        <div>
          <h3>RESULTS</h3>
          <table class="stats"><tr><th>PLAYER</th><th>KOS</th><th>FALLS</th><th>DAMAGE</th><th>BEST COMBO</th></tr>${rows}</table>
          <div class="go-bar">
            ${online ? (app.net.host ? '<button class="btn" data-again>REMATCH</button><button class="btn ghost" data-room>BACK TO ROOM</button>' : '<span class="tiny mute">Waiting for the host...</span>') : '<button class="btn" data-again>REMATCH</button><button class="btn ghost" data-change>CHANGE FIGHTERS</button>'}
            <button class="btn red" data-menu>${online ? 'LEAVE' : 'MENU'}</button>
          </div>
        </div>
      </div></div>`, 'results');
    if (W) this.root.querySelector('[data-win]').replaceWith(portraitEl(W.char.id, W.pal, 260, 'victory'));
    const q = (sel, fn) => this.root.querySelectorAll(sel).forEach((el) => el.addEventListener('click', () => fn(el)));
    q('[data-again]', () => { this.sfx('ui_start'); if (online) app.net.rematch(); else app.restart(); });
    q('[data-room]', () => { this.sfx('ui_select'); app.net.toLobby(); });
    q('[data-change]', () => { this.sfx('ui_select'); this.setup(app.setup.mode); });
    q('[data-menu]', () => app.quitToMenu());
  }

  // ---- settings ----
  settings(onBack, tab = 'gfx') {
    this.prev = onBack;
    const g = settings.gfx, a = settings.audio, c = settings.controls;
    const seg = (path, opts) => {
      const [grp, key] = path.split('.');
      const cur = settings[grp][key];
      return `<div class="seg">${opts.map(([v, n]) => `<button data-set="${path}:${v}" class="${String(cur) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    };
    let body = '';
    if (tab === 'gfx') {
      body = `<div class="grid2">
        <div class="opt">PIXEL RESOLUTION${seg('gfx.res', Object.entries(RES).map(([k, r]) => [k, r.label.toUpperCase()]))}<span class="tiny">Higher = finer pixel detail, more work for the computer.</span></div>
        <div class="opt">UPSCALING${seg('gfx.filter', [['sharp', 'SHARP'], ['crisp', 'CRISP'], ['integer', 'PIXEL PERFECT'], ['smooth', 'SOFT']])}<span class="tiny">Sharp keeps every pixel square at any window size.</span></div>
        <div class="opt">EFFECTS${seg('gfx.fx', [['low', 'LOW'], ['medium', 'MEDIUM'], ['high', 'HIGH']])}<span class="tiny">Particles, weather and background animation.</span></div>
        <div class="opt">GLOW LIGHTING${seg('gfx.glow', [[true, 'ON'], [false, 'OFF']])}</div>
        <div class="opt">MOTION TRAILS${seg('gfx.trails', [[true, 'ON'], [false, 'OFF']])}</div>
        <div class="opt">SCREEN SHAKE${seg('gfx.shake', [[0, 'OFF'], [0.5, 'LOW'], [1, 'FULL']])}</div>
        <div class="opt">HIT FLASHES${seg('gfx.flash', [[true, 'ON'], [false, 'OFF']])}</div>
        <div class="opt">CRT SCANLINES${seg('gfx.scanlines', [[false, 'OFF'], [true, 'ON']])}</div>
        <div class="opt">SHOW FPS${seg('gfx.showFps', [[false, 'OFF'], [true, 'ON']])}</div>
        <div class="opt">QUICK PRESETS<div class="row"><button class="btn small ghost" data-preset="low">LAPTOP SAVER</button><button class="btn small ghost" data-preset="mid">BALANCED</button><button class="btn small ghost" data-preset="high">MAX</button></div></div>
      </div>`;
    } else if (tab === 'audio') {
      const sl = (k, n) => `<div class="opt">${n} <span>${Math.round(a[k] * 100)}%</span><input type="range" min="0" max="100" value="${Math.round(a[k] * 100)}" data-vol="${k}"></div>`;
      body = `<div class="grid2">${sl('master', 'MASTER')}${sl('music', 'MUSIC')}${sl('sfx', 'SOUND EFFECTS')}</div>`;
    } else {
      const sid = this.keyScheme || 'solo';
      const K = schemeKeys(sid);
      body = `<div class="grid2" style="margin-bottom:14px">
          <div class="opt">UP TO JUMP${seg('controls.tapJump', [[true, 'ON'], [false, 'OFF']])}<span class="tiny">On: W / Up also jumps (Up + attack still does up attacks).</span></div>
          <div class="opt">GAMEPAD DEADZONE <span>${Math.round(c.deadzone * 100)}%</span><input type="range" min="10" max="50" value="${Math.round(c.deadzone * 100)}" data-dz></div>
        </div>
        <div class="row" style="margin-bottom:10px"><span class="tiny mute">LAYOUT</span><div class="seg">${Object.entries(SCHEMES).map(([k, s]) => `<button data-scheme="${k}" class="${sid === k ? 'on' : ''}">${esc(s.name.toUpperCase())}</button>`).join('')}</div><button class="btn small ghost" data-resetkeys>RESET</button></div>
        <div class="keys">${ACTIONS.map(([act, label]) => `<div class="mute">${esc(label.toUpperCase())}</div><div>${(K[act] || []).map((code, i) => `<button class="chip" data-key="${act}:${i}" title="click to change, right-click to remove">${esc(keyName(code))}</button>`).join('')}<button class="chip add" data-key="${act}:new">+</button></div>`).join('')}</div>
        <p class="tiny mute">Click a key to change it, then press the new key (or click / two-finger click). Right-click a key to remove it. Gamepads: stick move, A attack, B special, X/Y jump, LB grab, RB/triggers shield, right stick smash, Start pause.</p>`;
    }
    this.set(`<div class="overlay"><div class="pnl screen" style="width:min(820px,96vw)">
      <div class="head"><h2>SETTINGS</h2><button class="btn small ghost" data-back>DONE</button></div>
      <div class="tabs"><button data-tab="gfx" class="${tab === 'gfx' ? 'on' : ''}">GRAPHICS</button><button data-tab="audio" class="${tab === 'audio' ? 'on' : ''}">SOUND</button><button data-tab="controls" class="${tab === 'controls' ? 'on' : ''}">CONTROLS</button></div>
      ${body}</div></div>`, 'settings');
    const q = (sel, fn, ev = 'click') => this.root.querySelectorAll(sel).forEach((el) => el.addEventListener(ev, (e) => fn(el, e)));
    q('[data-back]', () => this.back());
    q('[data-tab]', (el) => this.settings(onBack, el.dataset.tab));
    q('[data-set]', (el) => {
      const [path, v] = el.dataset.set.split(':');
      const [grp, key] = path.split('.');
      settings[grp][key] = v === 'true' ? true : v === 'false' ? false : isNaN(+v) ? v : +v;
      if (path === 'gfx.res') settings.gfx.autoRes = false;
      saveSettings(); this.app.applyGfx(); this.sfx('ui_move');
      this.settings(onBack, tab);
    });
    q('[data-preset]', (el) => {
      const p = el.dataset.preset;
      settings.gfx.autoRes = false;
      Object.assign(settings.gfx, p === 'low' ? { res: 'retro', fx: 'low', glow: false, trails: false } : p === 'mid' ? { res: 'hd', fx: 'medium', glow: true, trails: true } : { res: 'ultra', fx: 'high', glow: true, trails: true });
      saveSettings(); this.app.applyGfx(); this.sfx('ui_select'); this.settings(onBack, tab);
    });
    q('[data-vol]', (el) => { settings.audio[el.dataset.vol] = +el.value / 100; el.parentElement.querySelector('span').textContent = el.value + '%'; audio.setVolumes(settings.audio); saveSettings(); }, 'input');
    q('[data-vol]', () => audio.play('hit_m', { vol: 0.8 }), 'change');
    q('[data-dz]', (el) => { settings.controls.deadzone = +el.value / 100; el.parentElement.querySelector('span').textContent = el.value + '%'; saveSettings(); }, 'input');
    q('[data-scheme]', (el) => { this.keyScheme = el.dataset.scheme; this.settings(onBack, 'controls'); });
    q('[data-resetkeys]', () => { resetScheme(this.keyScheme || 'solo'); this.settings(onBack, 'controls'); });
    q('[data-key]', (el, e) => {
      e.stopPropagation();
      const [act, idx] = el.dataset.key.split(':');
      el.classList.add('wait'); el.textContent = 'PRESS...';
      const sid = this.keyScheme || 'solo';
      const assign = (code) => {
        const cur = [...(schemeKeys(sid)[act] || [])];
        if (idx === 'new') { if (!cur.includes(code)) cur.push(code); } else cur[+idx] = code;
        settings.controls.keys[sid] = { ...(settings.controls.keys[sid] || {}), [act]: cur };
        saveSettings(); this.capture = null; removeEventListener('pointerdown', onPtr, true);
        this.settings(onBack, 'controls');
      };
      const onPtr = (ev) => { if (ev.target === el) return; ev.preventDefault(); ev.stopPropagation(); assign(ev.button === 2 || ev.ctrlKey ? 'Mouse2' : 'Mouse0'); };
      setTimeout(() => addEventListener('pointerdown', onPtr, true), 50);
      this.capture = (kev) => { kev.preventDefault(); if (kev.code === 'Escape') { this.capture = null; removeEventListener('pointerdown', onPtr, true); this.settings(onBack, 'controls'); return true; } assign(kev.code); return true; };
    });
    q('[data-key]', (el, e) => {
      e.preventDefault();
      const [act, idx] = el.dataset.key.split(':'); if (idx === 'new') return;
      const sid = this.keyScheme || 'solo';
      const cur = [...(schemeKeys(sid)[act] || [])]; cur.splice(+idx, 1);
      settings.controls.keys[sid] = { ...(settings.controls.keys[sid] || {}), [act]: cur };
      saveSettings(); this.settings(onBack, 'controls');
    }, 'contextmenu');
  }

  // ---- how to play ----
  howto(fromSetup = false) {
    const card = (sid) => {
      const K = schemeKeys(sid), s = SCHEMES[sid];
      const k = (a) => (K[a] || []).map((c) => `<kbd>${esc(keyName(c))}</kbd>`).join('') || '<span class="mute">-</span>';
      return `<div class="card"><b>${esc(s.name.toUpperCase())}</b><br>
        Move ${k('left')}${k('right')} · Up/down ${k('up')}${k('down')}<br>Jump ${k('jump')}${settings.controls.tapJump ? ' (or Up)' : ''}<br>
        Attack ${k('attack')} · Special ${k('special')}<br>Shield ${k('shield')} · Grab ${k('grab')}<br>Smash ${k('smash')} ${sid === 'solo' ? '· or arrows ' + k('cUp') + k('cLeft') + k('cDown') + k('cRight') : ''}<br>Super ${k('super')} · Taunt ${k('taunt')}</div>`;
    };
    this.set(`<div class="screen pnl">
      <div class="head"><h2>HOW TO <span>PLAY</span></h2><button class="btn small ghost" data-back>BACK</button></div>
      <div class="howto">
        <div class="card"><b>THE GOAL</b><br>Hits raise damage %. The higher it is, the farther hits send you. Knock rivals past the edges of the screen to take a stock. Last one standing wins.</div>
        <div class="card"><b>LAPTOP / TRACKPAD</b><br>Hold a direction with WASD, then <b>click</b> to attack or <b>two-finger click</b> for a special. Nothing held? You turn to the nearest rival and jab. Move the pointer and click to aim that way instead. Keep holding the click after a side, up or down attack to charge a smash, or just press an arrow key. Hold Shift to shield.</div>
        ${card('solo')}${card('p1')}${card('p2')}
        <div class="card"><b>BASICS</b><br>Two jumps (Web Dude has three). Tap down in the air to fast fall. <b>Shield + left or right dashes</b>, on the ground or in the air: you can't be hit at the start, and holding shield takes you farther. Attack, jump or grab out of it. Shield + down dodges on the spot. Grab beats shield. Shield before you hit the floor to tech. Hang on a ledge, then press toward the stage, jump, attack or shield to get up.</div>
        <div class="card"><b>COMBOS</b><br>Just keep tapping attack: when a hit lands, the next one follows your target, even up into the air. Add directions to pick your own moves, or go into a smash, a special, a jump or a dash to chase them. Each move works once per combo, the 12th hit always ends it, and swings that miss or hit a shield can't be cut short.</div>
        <div class="card"><b>PARRY AND BURST</b><br><b>Parry:</b> raise your shield just as a hit lands. It costs nothing, freezes the attacker and sends shots back. <b>Burst:</b> stuck in a combo with half a meter or more? Press the Super key to blast the attacker away. From a shield you can also jump, grab or go straight into an up attack.</div>
        <div class="card"><b>SUPERS</b><br>Dealing and taking damage fills the meter under your %. When it flashes SUPER!, press Attack + Special together (or the Super key) for your super move.</div>
        ${CHAR_IDS.map((id) => { const c = CHARS[id]; return `<div class="card"><b>${esc(c.name.toUpperCase())}</b><table class="movelist">${c.moveList.map(([n, how]) => `<tr><td>${esc(n)}</td><td>${esc(how)}</td></tr>`).join('')}</table></div>`; }).join('')}
      </div></div>`, 'howto');
    this.root.querySelector('[data-back]').addEventListener('click', () => { if (fromSetup && this.prev) { this.cur = 'setup'; this.prev(); } else this.back(); });
  }

  // ---- online ----
  online(joinCode = '') {
    const app = this.app, net = app.net;
    app.scene = 'online';
    const L = net.lobby;
    if (!net.connected || !L) {
      const name = settings.online.name || app.account?.username || '';
      this.set(`<div class="screen pnl" style="width:min(640px,96vw)">
        <div class="head"><h2><span>ONLINE</span></h2><button class="btn small ghost" data-back>BACK</button></div>
        <div class="col">
          <div class="field">YOUR NAME<input type="text" maxlength="14" value="${esc(name)}" data-name placeholder="Name"></div>
          <div class="row"><button class="btn cyan" data-create>CREATE ROOM</button><span class="tiny mute">and send your friend the code</span></div>
          <div class="row"><input type="text" maxlength="6" value="${esc(joinCode)}" data-code placeholder="CODE" style="width:120px;font-size:14px;text-transform:uppercase;letter-spacing:4px"><button class="btn" data-join>JOIN</button></div>
          <div class="status" data-status>${esc(net.status || '')}</div>
          <p class="tiny mute">Rooms hold up to 4 players. The room's host runs the match, so the host should be the one with the best connection.</p>
        </div></div>`, 'online');
      const nameEl = this.root.querySelector('[data-name]'), codeEl = this.root.querySelector('[data-code]');
      const saveName = () => { settings.online.name = nameEl.value.trim().slice(0, 14); saveSettings(); return settings.online.name || 'Player'; };
      this.root.querySelector('[data-back]').addEventListener('click', () => this.back());
      this.root.querySelector('[data-create]').addEventListener('click', () => { this.sfx('ui_select'); net.create(saveName()); });
      this.root.querySelector('[data-join]').addEventListener('click', () => { const c = codeEl.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 4) { this.sfx('ui_error'); return; } this.sfx('ui_select'); net.join(c, saveName()); });
      if (joinCode && joinCode.length >= 4) setTimeout(() => net.join(joinCode, saveName()), 300);
      return;
    }
    // in a room
    const me = L.players.find((p) => p.seat === net.seat) || {};
    const host = net.host;
    const rules = L.rules || settings.rules;
    const seg = (key, opts) => `<div class="seg">${opts.map(([v, n]) => `<button data-rule="${key}:${v}" class="${String(rules[key]) === String(v) ? 'on' : ''}" ${host ? '' : 'disabled'}>${n}</button>`).join('')}</div>`;
    const link = location.href.split('?')[0] + '?join=' + L.code;
    this.set(`<div class="screen pnl">
      <div class="head"><h2>ROOM <span class="code">${esc(L.code)}</span></h2><div class="row"><button class="btn small cyan" data-copy>COPY INVITE LINK</button><button class="btn small red" data-leave>LEAVE</button></div></div>
      <div class="setup-bottom">
        <div>
          <h3>PLAYERS (${L.players.length}/4)</h3>
          <div class="plist">${L.players.map((p) => `<div class="p" style="box-shadow:0 0 0 2px #05030a, inset 4px 0 0 ${PLAYER_COLORS[p.seat % 4]}"><div data-pp="${p.seat}"></div><div style="flex:1">${esc(p.name)}${p.seat === 0 ? ' <span class="tiny" style="color:var(--gold)">HOST</span>' : ''}${p.seat === net.seat ? ' <span class="tiny mute">(YOU)</span>' : ''}<div class="tiny mute" style="margin-top:6px">${esc(CHARS[p.char]?.name || '')}</div></div><span class="tiny mute">${p.ping != null ? p.ping + 'ms' : ''}</span></div>`).join('')}</div>
          <h3 style="margin-top:16px">YOUR FIGHTER</h3>
          <div class="row">${CHAR_IDS.map((id) => `<button class="btn small ${me.char === id ? '' : 'ghost'}" data-char="${id}">${esc(CHARS[id].name.toUpperCase())}</button>`).join('')}</div>
          <div class="swatches" style="justify-content:flex-start;margin-top:10px">${(CHARS[me.char || 'webdude'].palettes).map((pp, k) => `<button class="swatch ${me.pal === k ? 'on' : ''}" style="background:${swatchColor(pp)}" data-opal="${k}"></button>`).join('')}</div>
        </div>
        <div>
          <h3>STAGE ${host ? '' : '(HOST PICKS)'}</h3>
          <div class="stages">${STAGE_IDS.map((id) => `<button class="stage-card ${L.stage === id ? 'on' : ''}" data-stage="${id}" ${host ? '' : 'disabled'}><div data-thumb="${id}"></div><div>${esc(STAGES[id].name.toUpperCase())}</div></button>`).join('')}</div>
          <h3 style="margin-top:14px">RULES</h3>
          <div class="rules"><div class="opt">STOCKS${seg('stocks', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']])}</div><div class="opt">SUPERS${seg('supers', [[true, 'ON'], [false, 'OFF']])}</div></div>
          <div class="go-bar">${host ? `<button class="btn" data-start ${L.players.length < 2 ? 'disabled' : ''}>START</button>` : '<span class="tiny mute">Waiting for the host to start...</span>'}</div>
          <div class="status" data-status>${esc(net.status || '')}</div>
        </div>
      </div></div>`, 'online');
    for (const p of L.players) { const h = this.root.querySelector(`[data-pp="${p.seat}"]`); if (h) h.replaceWith(portraitEl(p.char || 'webdude', p.pal || 0, 40, 'bust')); }
    for (const id of STAGE_IDS) { const h = this.root.querySelector(`[data-thumb="${id}"]`); if (h) h.replaceWith(stageThumb(id, 160, 90)); }
    const q = (sel, fn) => this.root.querySelectorAll(sel).forEach((el) => el.addEventListener('click', () => fn(el)));
    q('[data-leave]', () => { net.leave(); this.online(); });
    q('[data-copy]', (el) => { navigator.clipboard?.writeText(link).then(() => { el.textContent = 'COPIED!'; }, () => { el.textContent = L.code; }); });
    q('[data-char]', (el) => { this.sfx('ui_move'); net.pick(el.dataset.char, 0); });
    q('[data-opal]', (el) => { this.sfx('ui_move'); net.pick(me.char || 'webdude', +el.dataset.opal); });
    q('[data-stage]', (el) => { if (host) { this.sfx('ui_move'); net.setRoom({ stage: el.dataset.stage }); } });
    q('[data-rule]', (el) => { if (!host) return; const [k, v] = el.dataset.rule.split(':'); net.setRoom({ rules: { ...rules, [k]: v === 'true' ? true : v === 'false' ? false : +v } }); });
    q('[data-start]', () => { this.sfx('ui_start'); net.start(); });
  }
  setStatus(s) { const el = this.root.querySelector('[data-status]'); if (el) el.textContent = s; }
}
