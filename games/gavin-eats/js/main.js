// Gavin EATS: the game loop. Reads your keys, moves you, draws everyone from the shared picture and turns clicks into
// actions for the game (solo: in this tab, online: on the server).
import * as THREE from 'three';
import { Restaurant } from './scene.js';
import { foodGeo, foodMat, makeGavin, makeScissors } from './models.js';
import { Sfx } from './audio.js';
import { LocalSession, NetSession } from './net.js';
import { SERVER_URL } from './config.js';
import { account, refreshAccount, isOwnerAcct } from './account.js';
import { getMap, rayHit, roomAt } from '../shared/map.js';
import { newBody, stepBody } from '../shared/move.js';
import { FOODS, GAVIN, FOOD, SCISSORS, PF } from '../shared/rules.js';
import { clamp, angWrap } from '../shared/util.js';

const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const NOLOCK = Q.has('nolock'), LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const map = getMap();
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------------------------------------------------------------- save
const KEY = 'gavineats.v1';
const save = Object.assign({ name: '', pref: 'turns', bots: 6, set: {} }, (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } })());
save.set = Object.assign({ q: (navigator.hardwareConcurrency || 4) >= 8 ? 'high' : 'med', sens: 1, vol: 0.8, inv: 0 }, save.set);
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode */ } };

// ---------------------------------------------------------------- the pieces
const R = new Restaurant($('gl'), save.set.q), scene = R.scene, cam = R.camera;
const sfx = new Sfx(); sfx.vol = save.set.vol;
let acct = account(), sess = null, inGame = false, locked = false, paused = false;
const G = { id: 0, own: false, online: false, code: '', host: 0, public: false };
const gv = makeGavin(); scene.add(gv.g);
const outline = new THREE.Mesh(foodGeo(0), new THREE.MeshBasicMaterial({ color: 0xffcf33, side: THREE.BackSide, transparent: true, opacity: 0.85, depthWrite: false }));
outline.visible = false; scene.add(outline);
const gvShadow = new THREE.Mesh(new THREE.CircleGeometry(1.0, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }));
gvShadow.rotation.x = -Math.PI / 2; scene.add(gvShadow);

// the local player
const L = { x: 0, y: 0, z: 0, yaw: 0, pitch: -0.15, ry: 0, body: null, kind: 0, lock: false, lockRy: 0, fp: false, zoom: 0, spec: 0, role: 'spec', alive: false, stepT: 0, aimT: 0, actCd: 0 };
const views = new Map();      // id -> { mesh, kind }
const S = {};                 // a sample
const shots = new Map();      // scissors in the air: sid -> { m, x, y, z, vx, vy, vz, t }

// ---------------------------------------------------------------- particles (crumbs, hair, sparks)
const PART_N = 220;
const parts = [], partGeo = new THREE.BoxGeometry(1, 1, 1), partMesh = new THREE.InstancedMesh(partGeo, new THREE.MeshLambertMaterial(), PART_N);
partMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); partMesh.count = 0; partMesh.frustumCulled = false; scene.add(partMesh);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
function burst(x, y, z, n, colors, { speed = 3, up = 3, size = 0.08, life = 0.9, g = 12 } = {}) {
  for (let i = 0; i < n; i++) {
    if (parts.length >= PART_N) parts.shift();
    const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random() * 0.7);
    parts.push({ x, y, z, vx: Math.cos(a) * s, vy: up * (0.4 + Math.random()), vz: Math.sin(a) * s, t: 0, life: life * (0.7 + Math.random() * 0.6), size: size * (0.6 + Math.random() * 0.8), c: colors[i % colors.length], r: Math.random() * 6, g });
  }
}
function stepParts(dt) {
  let n = 0;
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.t += dt;
    if (p.t > p.life) { parts.splice(i, 1); continue; }
    p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += dt * 8;
    if (p.y < 0.03) { p.y = 0.03; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; }
  }
  for (const p of parts) {
    const k = p.size * Math.min(1, (p.life - p.t) * 4);
    _m.compose(_v.set(p.x, p.y, p.z), _q.setFromEuler(_e.set(p.r, p.r * 0.7, 0)), _s.set(k, k, k));
    partMesh.setMatrixAt(n, _m); partMesh.setColorAt(n, _c.set(p.c)); n++;
  }
  partMesh.count = n; partMesh.instanceMatrix.needsUpdate = true; if (partMesh.instanceColor) partMesh.instanceColor.needsUpdate = true;
}
const FOOD_COL = [[0xe0a04e, 0x6b3a1f, 0x5bc24a], [0xf6c544, 0xe0302a], [0xffffff, 0xe0302a], [0xe0a04e, 0xc0502c], [0xd9952e, 0xe0302a], [0xffc42e, 0xb82a22], [0xf0c35a, 0x5bc24a], [0xff8fb8, 0xfff6ee], [0xe0302a], [0xffcc2e], [0xe0a04e, 0xff8fb8], [0x9ff0c8, 0xff8fb8, 0xd9a35b], [0xd9952e, 0xf4ecd8], [0xd9952e, 0xe0302a]];

// ---------------------------------------------------------------- input
const keys = new Set(), pressed = new Set();
let mdx = 0, mdy = 0, clickQ = false, holdAct = false;
const touch = matchMedia('(pointer: coarse)').matches && 'ontouchstart' in window;
const tIn = { mx: 0, mz: 0, jump: false };
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  if (!e.repeat) { keys.add(e.code); pressed.add(e.code); }
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); holdAct = false; });
addEventListener('mousemove', (e) => { if (locked || (NOLOCK && e.buttons)) { mdx += e.movementX; mdy += e.movementY; } });
$('gl').addEventListener('mousedown', (e) => {
  if (!inGame) return;
  sfx.start();
  if (!locked && !NOLOCK && !touch) { if (!paused) relock(); return; }
  if (e.button === 0) { clickQ = true; holdAct = true; }
});
addEventListener('mouseup', (e) => { if (e.button === 0) holdAct = false; });
addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === $('gl'); if (!locked && inGame && !NOLOCK && !touch && $('settings').classList.contains('hidden')) setPause(true); });
addEventListener('resize', () => R.resize());
const relock = () => { if (inGame && !NOLOCK && !touch) $('gl').requestPointerLock?.(); };
const unlock = () => { if (document.pointerLockElement) document.exitPointerLock(); };

if (touch) {
  document.body.classList.add('touch');
  const st = $('stick'), knob = st.firstChild; let sid = null, lid = null, lx = 0, ly = 0;
  st.addEventListener('touchstart', (e) => { sid = e.changedTouches[0].identifier; e.preventDefault(); }, { passive: false });
  addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === sid) { const r = st.getBoundingClientRect(); let x = (t.clientX - r.left - 62) / 50, y = (t.clientY - r.top - 62) / 50; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } tIn.mx = x; tIn.mz = y; knob.style.transform = `translate(${x * 37}px, ${y * 37}px)`; }
      else if (t.identifier === lid) { mdx += (t.clientX - lx) * 2.2; mdy += (t.clientY - ly) * 2.2; lx = t.clientX; ly = t.clientY; }
    }
  }, { passive: true });
  addEventListener('touchend', (e) => { for (const t of e.changedTouches) { if (t.identifier === sid) { sid = null; tIn.mx = tIn.mz = 0; knob.style.transform = ''; } if (t.identifier === lid) lid = null; } });
  $('gl').addEventListener('touchstart', (e) => { sfx.start(); const t = e.changedTouches[0]; if (lid === null) { lid = t.identifier; lx = t.clientX; ly = t.clientY; } }, { passive: true });
  const kmap = { become: 'KeyE', lock: 'KeyR', taunt: 'KeyT', cam: 'KeyV' };
  for (const b of document.querySelectorAll('.tb')) {
    const k = b.dataset.k;
    b.addEventListener('touchstart', (e) => {
      e.preventDefault(); sfx.start();
      if (k === 'act') { clickQ = true; holdAct = true; } else if (k === 'jump') tIn.jump = true; else if (k === 'menu') setPause(!paused); else pressed.add(kmap[k]);
    }, { passive: false });
    b.addEventListener('touchend', (e) => { e.preventDefault(); if (k === 'act') holdAct = false; if (k === 'jump') tIn.jump = false; });
  }
}

// ---------------------------------------------------------------- menus
const screens = ['loading', 'menu', 'solo', 'online', 'settings', 'help'];
function show(id) { for (const s of screens) $(s).classList.toggle('hidden', s !== id); }
for (const b of document.querySelectorAll('[data-back]')) b.onclick = () => { sfx.ui(); if (inGame) { show(null); setPause(true); } else show('menu'); };
function whoLine() { $('who').innerHTML = acct.user ? `Signed in as <b>${esc(acct.user.username)}</b>` + (isOwnerAcct(acct) ? ' (owner)' : '') : 'Playing as a guest. Sign in on Free Period to use your name.'; }
function segs() {
  const set = (id, get, put) => { for (const b of $(id).children) { b.classList.toggle('on', String(get()) === b.dataset.v); b.onclick = () => { put(b.dataset.v); segs(); sfx.ui(); }; } };
  set('s-q', () => save.set.q, (v) => { save.set.q = v; persist(); R.setQuality(v); });
  set('s-inv', () => save.set.inv, (v) => { save.set.inv = +v; persist(); });
  set('s-pref', () => save.pref, (v) => { save.pref = v; persist(); });
  set('s-bots', () => save.bots, (v) => { save.bots = +v; persist(); });
  $('s-sens').value = save.set.sens; $('s-vol').value = save.set.vol;
}
$('s-sens').oninput = (e) => { save.set.sens = +e.target.value; persist(); };
$('s-vol').oninput = (e) => { save.set.vol = +e.target.value; sfx.setVol(save.set.vol); persist(); };
$('b-set').onclick = () => { sfx.start(); sfx.ui(); segs(); show('settings'); };
$('b-help').onclick = () => { sfx.start(); sfx.ui(); show('help'); };
$('b-solo').onclick = () => { sfx.start(); sfx.ui(); segs(); show('solo'); };
$('b-online').onclick = () => { sfx.start(); sfx.ui(); $('i-name').value = acct.user ? acct.user.username : save.name || ''; $('i-name').disabled = !!acct.user; $('o-err').textContent = ''; show('online'); };
const myName = () => (acct.user ? acct.user.username : ($('i-name').value.trim() || save.name || 'Player'));
function startSolo(o = {}) {
  sfx.start();
  const s = new LocalSession({ name: acct.user ? acct.user.username : save.name || 'You', own: isOwnerAcct(acct), acct: acct.user ? acct.user.username : null, bots: o.bots ?? save.bots, pref: o.pref ?? save.pref });
  begin(s); s.begin();
}
$('b-go').onclick = () => { sfx.ui(); startSolo(); };
async function goOnline(mode) {
  sfx.start(); sfx.ui();
  const h = { name: myName(), token: acct.token, mode, code: $('i-code').value.trim().toUpperCase() };
  if (!acct.user) { save.name = h.name; persist(); }
  if (mode === 'join' && h.code.length !== 4) { $('o-err').textContent = 'Type the 4-letter code.'; return; }
  $('o-err').textContent = 'Connecting. A sleeping server takes up to a minute to wake.';
  const url = LOCAL && Q.get('server') ? Q.get('server') : SERVER_URL, ns = new NetSession(url);
  try { const w = await ns.connect(h); begin(ns); ns.begin(w); } catch (e) { $('o-err').textContent = e.message; }
}
$('b-quick').onclick = () => goOnline('quick'); $('b-create').onclick = () => goOnline('create'); $('b-join').onclick = () => goOnline('join');

// pause
function setPause(on) {
  paused = on; $('pause').classList.toggle('hidden', !on);
  if (!on) return;
  holdAct = false; keys.clear();
  $('p-code').innerHTML = G.online ? (G.public ? 'Quick play room' : `Room code <b>${G.code}</b>. Friends join with it.`) : 'Solo game against bots.';
  const canHost = !G.online || G.own || (G.host === G.id && !G.public);
  $('p-bots').classList.toggle('hidden', !canHost); $('p-skip').classList.toggle('hidden', !canHost);
  for (const b of $('p-botseg').children) { b.classList.toggle('on', +b.dataset.v === (G.bots || save.bots)); b.onclick = () => { G.bots = +b.dataset.v; if (!G.online) { save.bots = G.bots; persist(); } act({ k: 'admin', cmd: 'bots', n: G.bots }); setPause(true); sfx.ui(); }; }
}
$('p-resume').onclick = () => { setPause(false); relock(); };
$('p-skip').onclick = () => { act({ k: 'admin', cmd: 'skip' }); setPause(false); relock(); };
$('p-set').onclick = () => { setPause(false); segs(); show('settings'); };
$('p-quit').onclick = () => leave();

// Free Period's play page shows chat friends which room you're in (their Join button opens ?join=CODE).
function reportRoom(code) { if (window.parent === window) return; try { window.parent.postMessage({ type: 'fp:room', room: code || null }, location.origin); } catch { /* not framed */ } }

// ---------------------------------------------------------------- a session starts and ends
const act = (a) => sess && sess.action(a);
function begin(s) {
  if (sess) sess.close();
  sess = s;
  s.on.start = (m) => {
    G.id = m.id; G.own = !!m.own; G.online = s.online; G.code = m.code || ''; G.host = m.host; G.public = !!m.public; G.bots = s.online ? 6 : save.bots;
    inGame = true; show(null); $('hud').classList.remove('hidden'); if (touch) $('touch').classList.remove('hidden');
    $('feed').innerHTML = ''; $('ends').classList.add('hidden');
    L.role = 'spec'; L.alive = false; L.body = null;
    const me = s.latest && s.latest.pm.get(G.id); if (me) { L.x = me[1]; L.y = me[2]; L.z = me[3]; }
    feed(G.online ? (G.public ? 'Quick play: you are in the next round' : 'Room ' + G.code + ': send the code to friends') : 'Welcome to Big Chomp', 'gold');
    if (G.online) reportRoom(G.code);
    if (!touch && !NOLOCK) relock();
  };
  s.on.ev = onEvent;
  s.on.close = () => { if (inGame) { leave(); $('o-err').textContent = 'Lost the connection to the room.'; show('online'); } };
}
function leave() {
  if (sess && sess.online) reportRoom(null);
  if (sess) sess.close(); sess = null; inGame = false; setPause(false);
  for (const v of views.values()) scene.remove(v.mesh); views.clear();
  for (const s of shots.values()) scene.remove(s.m); shots.clear();
  outline.visible = false;
  $('hud').classList.add('hidden'); $('touch').classList.add('hidden'); $('ends').classList.add('hidden'); $('board').classList.add('hidden');
  unlock(); whoLine(); show('menu');
}

// ---------------------------------------------------------------- HUD helpers
let toastT = 0, bigT = 0;
function feed(text, c = '') { const d = document.createElement('div'); d.className = c; d.innerHTML = text; $('feed').prepend(d); while ($('feed').children.length > 6) $('feed').lastChild.remove(); setTimeout(() => d.remove(), 9000); }
function toast(t, secs = 3) { $('toast').textContent = t; $('toast').style.opacity = 1; toastT = secs; }
function big(t, sub = '', c = 'gold', secs = 2.6) { $('big').className = c; $('big').querySelector('b').textContent = t; $('big').querySelector('span').textContent = sub; $('big').style.opacity = 1; bigT = secs; }
const nameOf = (id) => { const r = sess && sess.roster.get(id); return r ? r.name : 'Someone'; };
const fmtT = (t) => { t = Math.max(0, Math.ceil(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
const pops = [];
function popText(x, y, z, text, color) { const d = document.createElement('div'); d.textContent = text; d.style.cssText = `color:${color};font:22px Bungee,sans-serif;transition:none`; $('names').append(d); pops.push({ d, x, y, z, t: 0 }); }
const SNIP_SVG = '<svg viewBox="0 0 40 40"><g fill="none" stroke-width="3.4" stroke-linecap="round"><circle cx="11" cy="29" r="5.5" stroke="#ff5a2b"/><circle cx="29" cy="29" r="5.5" stroke="#ff5a2b"/><path d="M14 25 L30 5 M26 25 L10 5" stroke="#e8eef6"/></g></svg>';

// ---------------------------------------------------------------- events from the game
function myEntry() { return sess && sess.latest && sess.latest.pm.get(G.id); }
function onEvent(e) {
  const d = e.x !== undefined ? Math.hypot(e.x - cam.position.x, e.z - cam.position.z) : 0;
  switch (e.e) {
    case 'join': if (e.id !== G.id && !e.bot) feed(esc(e.name) + ' came in', 'mint'); break;
    case 'leave': if (!e.bot) feed(esc(e.name) + ' left'); break;
    case 'round': {
      $('ends').classList.add('hidden');
      L.lock = false; L.fp = false; L.body = null;
      sfx.bell();
      if (e.gavin === G.id) big('YOU ARE GAVIN', 'The food is hiding. Get ready to eat.', 'red', 3.5);
      else big('HIDE!', `${e.name} is Gavin. Look at a food and press ${touch ? 'BECOME' : 'E'} to turn into it.`, 'gold', 4);
      feed(`Round ${e.n}: <b>${esc(e.name)}</b> is Gavin`, 'gold');
      break;
    }
    case 'seek': sfx.horn(); if (L.role === 'gavin') big('GO EAT!', 'Bite the food that moves. Wrong bites give you a bellyache.', 'red', 3); else big('GAVIN IS LOOSE!', 'Keep still. Throw scissors if he gets close.', 'red', 3); break;
    case 'tp':
      if (e.id === G.id) {
        L.x = e.x; L.y = e.y; L.z = e.z; L.body = null;
        if (!e.fix) { L.yaw = e.ry; L.pitch = -0.15; L.ry = e.ry; }
        if (e.k >= 0) L.kind = e.k;
      }
      break;
    case 'bite': {
      sfx.chomp(e.r === 1, d);
      if (e.r >= 0) burst(e.x, e.y, e.z, e.r === 1 ? 26 : 12, e.r === 1 ? FOOD_COL[e.k] || [0xffffff] : FOOD_COL[map.props[e.d] ? map.props[e.d].k : 0], { speed: 3.2, up: 3.5 });
      if (e.r === 0) { R.wobble(e.d); popText(e.x, e.y + 0.8, e.z, 'BLEH', '#c8f07a'); if (e.by === G.id) { toast(`That was just food. Bellyache ${e.ache}%`, 2.5); $('hurt').style.opacity = 0.6; setTimeout(() => ($('hurt').style.opacity = 0), 250); } }
      else if (e.r === 1) popText(e.x, e.y + 0.9, e.z, 'CHOMP!', '#ff6a3b');
      break;
    }
    case 'eaten':
      feed(`<b>${esc(e.gname)}</b> ate <b>${esc(e.name)}</b> (${FOODS[e.k].name})`, 'red');
      if (e.id === G.id) { big('YOU GOT EATEN', 'Watch the others. Click to switch who you follow.', 'red', 3.5); sfx.eaten(); L.spec = 0; }
      else if (e.by === G.id) big('+50', `You ate ${e.name}`, 'red', 1.6);
      break;
    case 'throw': {
      const m = makeScissors(); m.position.set(e.x, e.y, e.z); scene.add(m);
      shots.set(e.s, { m, x: e.x, y: e.y, z: e.z, vx: e.vx, vy: e.vy, vz: e.vz, t: 0, yaw: Math.atan2(e.vx, e.vz) });
      sfx.whoosh(d);
      break;
    }
    case 'sx': {
      const s = shots.get(e.s); if (s) { scene.remove(s.m); shots.delete(e.s); }
      if (e.hit === 'clink') { sfx.clink(d); burst(e.x, e.y, e.z, 10, [0x9fe8ff, 0xffffff], { speed: 4, up: 2, size: 0.05, life: 0.4 }); popText(e.x, e.y + 0.4, e.z, 'CLINK', '#9fe8ff'); }
      else if (e.hit === 'wall') { sfx.clink(d * 2.5); burst(e.x, e.y, e.z, 5, [0xdfe5ee], { speed: 2, up: 1.5, size: 0.04, life: 0.35 }); }
      break;
    }
    case 'snip': {
      sfx.snip(d); sfx.stun(d);
      const hx = gv.g.position.x, hy = gv.g.position.y + 3.2, hz = gv.g.position.z;
      burst(hx, hy, hz, 34, [0x3a2616, 0x2a1a0e, 0x4a3020], { speed: 2.2, up: 2.5, size: 0.1, life: 1.6, g: 6 });
      popText(hx, hy + 0.3, hz, 'SNIP!', '#ffcf33');
      feed(`<b>${esc(e.name || 'Someone')}</b> cut Gavin's hair!`, 'gold');
      if (e.by === G.id) big('SNIP!', 'Gavin is stunned. +25', 'gold', 1.8);
      else if (e.id === G.id) big('SNIPPED!', 'Stunned for a moment. Scissors bounce off you for a while after.', 'gold', 2.2);
      break;
    }
    case 'coma': sfx.coma(); feed('Gavin ate too much plain food: <b>food coma!</b>', 'ice'); if (e.id === G.id) big('FOOD COMA', 'Too many wrong bites. Lie down for a sec.', 'ice', 3); break;
    case 'disguise': if (e.id === G.id) { sfx.disguise(); L.kind = e.k; if (L.body) { L.body.r = FOODS[e.k].r; L.body.h = FOODS[e.k].h; } toast('You are a ' + FOODS[e.k].name + ' now', 1.6); } break;
    case 'taunt': sfx.taunt(e.n, d); popText(e.x, e.y + 1.2, e.z, '♪', '#7dffb0'); break;
    case 'end': showEnd(e); break;
  }
}

let endT = 0;
function showEnd(e) {
  const mineFood = L.role === 'food';
  const title = e.win === 'food' ? 'THE FOOD SURVIVED!' : e.win === 'gavin' ? 'GAVIN ATE EVERYONE!' : 'GAVIN LEFT THE RESTAURANT';
  $('ends').className = 'veil ' + (e.win === 'gavin' ? 'gavin' : 'food');
  $('e-h').textContent = title;
  $('e-s').textContent = e.win === 'food' ? `${e.surv.length} left uneaten. ${e.gname} is still hungry.` : e.win === 'gavin' ? `${e.gname} cleaned the plate.` : 'No winner this round.';
  $('e-b').innerHTML = e.board.map((p) => `<tr class="${p.id === G.id ? 'me' : ''}"><td>${esc(p.name)}${p.bot ? '<span class="bot">BOT</span>' : ''}</td><td>${p.role === 'gavin' ? '<span class="gv">Gavin</span>' + (p.eats ? ` · ate ${p.eats}` : '') : p.role === 'food' ? (p.alive ? '<span class="fd">Survived</span>' : '<span class="out">Eaten</span>') + (p.snips ? ` · ${p.snips} snip${p.snips > 1 ? 's' : ''}` : '') : 'Watching'}</td><td class="n">${p.pts ? '+' + p.pts : ''}</td><td class="n">${p.score}</td></tr>`).join('');
  endT = 9;
  $('e-n').innerHTML = `Next Gavin: <b>${esc(e.next)}</b>`;
  $('ends').classList.remove('hidden');
  const won = (e.win === 'food' && mineFood) || (e.win === 'gavin' && L.role === 'gavin');
  if (e.win !== 'left') { if (won) sfx.win(); else sfx.lose(); }
}

// ---------------------------------------------------------------- picking what's under the crosshair
const fwd = new THREE.Vector3();
function rayBox(o, d, b, maxT) {
  let t0 = 0, t1 = maxT;
  for (const [oo, dd, lo, hi] of [[o.x, d.x, b.x0, b.x1], [o.y, d.y, b.y0, b.y1], [o.z, d.z, b.z0, b.z1]]) {
    if (Math.abs(dd) < 1e-9) { if (oo < lo || oo > hi) return Infinity; continue; }
    let a = (lo - oo) / dd, c = (hi - oo) / dd; if (a > c) { const s = a; a = c; c = s; }
    if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) return Infinity;
  }
  return t0;
}
function pick(maxD = 30) {
  cam.getWorldDirection(fwd);
  const o = cam.position, gateOpen = phase() !== 'hide';
  const tw = rayHit(map, o.x, o.y, o.z, o.x + fwd.x * maxD, o.y + fwd.y * maxD, o.z + fwd.z * maxD, { props: false, gateOpen });
  let best = null, bt = Math.min(tw, maxD);
  map.props.forEach((p, i) => { const t = rayBox(o, fwd, p.b, bt); if (t < bt) { bt = t; best = { t: 'd' + i, k: p.k, x: p.x, y: p.y, z: p.z, ry: p.ry }; } });
  const sn = sess && sess.latest;
  if (sn) for (const e of sn.p) {
    if (e[0] === G.id || !(e[7] & PF.ALIVE) || (e[7] & PF.GAVIN)) continue;
    const f = FOODS[e[6]], v = views.get(e[0]), x = v ? v.mesh.position.x : e[1], y = v ? v.mesh.position.y : e[2], z = v ? v.mesh.position.z : e[3], r = f.r * 0.8;
    const t = rayBox(o, fwd, { x0: x - r, x1: x + r, y0: y, y1: y + f.h, z0: z - r, z1: z + r }, bt);
    if (t < bt) { bt = t; best = { t: 'p' + e[0], k: e[6], x, y, z, ry: v ? v.mesh.rotation.y : e[4] }; }
  }
  return { hit: best, dist: bt, o: o.clone(), d: fwd.clone() };
}
function inReach(x, y, z, r, h) {
  const dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz);
  if (d - r > GAVIN.BITE_RANGE || y > L.y + GAVIN.H + 0.6 || y + h < L.y - 0.6) return false;
  return d < 0.9 || Math.abs(angWrap(Math.atan2(dx, dz) - L.ry)) <= GAVIN.BITE_CONE;
}

// ---------------------------------------------------------------- the frame
const phase = () => (sess && sess.latest ? sess.latest.ph : 'wait');
let last = performance.now(), hudT = 0, menuT = 0, fps = 60;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  fps = fps * 0.95 + (1 / Math.max(dt, 1e-3)) * 0.05;
  if (inGame && sess) play(dt); else menuView(dt);
  stepParts(dt);
  R.update(dt);
  for (let i = pops.length - 1; i >= 0; i--) {
    const p = pops[i]; p.t += dt; _v.set(p.x, p.y + p.t * 1.2, p.z).project(cam);
    if (p.t > 1 || _v.z > 1) { p.d.remove(); pops.splice(i, 1); continue; }
    p.d.style.left = ((_v.x + 1) / 2) * innerWidth + 'px'; p.d.style.top = ((1 - _v.y) / 2) * innerHeight + 'px'; p.d.style.opacity = String(1 - p.t);
  }
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').style.opacity = 0; }
  if (bigT > 0) { bigT -= dt; if (bigT <= 0) $('big').style.opacity = 0; }
  R.render();
  pressed.clear(); mdx = mdy = 0; clickQ = false;
}

function menuView(dt) {
  menuT += dt;
  // Gavin in the dining room, the camera swinging round in front of him (he sits right of the menu)
  const a = Math.sin(menuT * 0.13) * 0.5, gx = 9, gz = 8.5;
  cam.position.set(gx + Math.sin(a) * 5.6, 2.6 + Math.sin(menuT * 0.21) * 0.2, gz + Math.cos(a) * 5.6);
  cam.lookAt(gx, 2.2, gz); cam.rotateY(innerWidth > innerHeight ? 0.3 : 0);
  gv.g.visible = true; gv.g.position.set(gx, 0, gz); gv.g.rotation.y = a * 0.6 + Math.sin(menuT * 0.5) * 0.25;
  gv.setHair(0); gv.cube.visible = true; gv.head.visible = true;
  gv.update(dt, { moving: false, bite: (menuT % 4) < 0.35, t: menuT });
  gvShadow.position.set(gx, 0.01, gz); gvShadow.visible = true;
  R.setGate(false, dt);
}

const sendS = { x: 0, y: 0, z: 0, ry: 0, p: 0 };
function play(dt) {
  sess.update(dt);
  const sn = sess.latest; if (!sn) return;
  const me = sn.pm.get(G.id);
  const ph = sn.ph;
  // who am I right now
  const fl = me ? me[7] : PF.SPEC;
  const role = fl & PF.GAVIN ? 'gavin' : fl & PF.SPEC ? 'spec' : 'food';
  const alive = !!(fl & PF.ALIVE);
  if (role !== L.role || alive !== L.alive) { L.role = role; L.alive = alive; L.body = null; if (me && alive && !L.body) { L.x = me[1]; L.y = me[2]; L.z = me[3]; } }
  if (me && role === 'food' && L.kind !== me[6] && alive) L.kind = me[6];
  if (sess.host) G.host = sess.host;
  R.setGate(ph === 'hide', dt);
  const blind = role === 'gavin' && ph === 'hide';
  $('blind').classList.toggle('hidden', !blind);
  if (blind) $('bt').textContent = Math.ceil(sn.pt);

  // ---- look
  const sens = 0.0022 * save.set.sens;
  if (!paused) { L.yaw -= mdx * sens; L.pitch = clamp(L.pitch - mdy * sens * (save.set.inv ? -1 : 1), -1.25, 1.2); }
  // ---- move
  const stun = !!(fl & PF.STUN), canMove = alive && !paused && (ph === 'hide' || ph === 'seek') && !(role === 'gavin' && (ph === 'hide' || stun));
  if (alive && (ph === 'hide' || ph === 'seek')) {
    const isG = role === 'gavin', f = FOODS[L.kind];
    if (!L.body) L.body = isG ? newBody(L.x, L.z, GAVIN.R, GAVIN.H, GAVIN.SPEED, GAVIN.JUMP) : newBody(L.x, L.z, f.r, f.h, FOOD.SPEED, FOOD.JUMP);
    const b = L.body; b.x = L.x; b.y = L.y; b.z = L.z;
    if (!isG) { b.r = f.r; b.h = f.h; }
    let fw = 0, st = 0;
    if (canMove) {
      fw = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - tIn.mz;
      st = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + tIn.mx;
    }
    const sy = Math.sin(L.yaw), cy = Math.cos(L.yaw);
    const mx = sy * fw - cy * st, mz = cy * fw + sy * st;
    const jump = canMove && (keys.has('Space') || tIn.jump);
    stepBody(map, b, mx, mz, jump, dt, ph !== 'hide', isG && fl & PF.SLOW ? GAVIN.SLOW_MUL : 1);
    if (isG && b.ground && Math.hypot(mx, mz) > 0.1 && canMove) { L.stepT -= dt; if (L.stepT <= 0) { L.stepT = 0.36; sfx.thud(3); } }
    L.x = b.x; L.y = b.y; L.z = b.z;
    if (isG) L.ry = L.yaw; else L.ry = L.lock ? L.lockRy : L.yaw;
    if (!paused) { sendS.x = L.x; sendS.y = L.y; sendS.z = L.z; sendS.ry = L.ry; sendS.p = L.pitch; sess.sendState(sendS); }
  }

  // ---- camera
  let px, py, pz, dist;
  const spectating = !alive;
  if (spectating) {
    const alivePl = sn.p.filter((e) => e[7] & PF.ALIVE && e[0] !== G.id);
    if (clickQ || pressed.has('Space')) { const i = alivePl.findIndex((e) => e[0] === L.spec); L.spec = alivePl.length ? alivePl[(i + 1) % alivePl.length][0] : 0; }
    if (!alivePl.some((e) => e[0] === L.spec)) L.spec = (alivePl.find((e) => e[7] & PF.GAVIN) || alivePl[0] || [0])[0];
    const s = L.spec && sess.sample(L.spec, S);
    if (s) { const isG = s.e[7] & PF.GAVIN; px = s.x; py = s.y + (isG ? 3.0 : FOODS[s.e[6]].h + 0.5); pz = s.z; dist = isG ? 6 : 4; }
    else { px = 4; py = 3; pz = 6; dist = 8; }
    $('specbar').classList.remove('hidden');
    $('specbar').textContent = L.spec ? `Watching ${nameOf(L.spec)} · ${touch ? 'tap ACT' : 'click'} for the next player` : 'Waiting for the next round';
  } else {
    $('specbar').classList.add('hidden');
    if (role === 'gavin') { px = L.x; py = L.y + (L.fp ? 2.55 : 3.2); pz = L.z; dist = L.fp ? 0 : 5.2; }
    else { const f = FOODS[L.kind]; px = L.x; py = L.y + f.h + 0.45; pz = L.z; dist = L.zoom ? 5.5 : 3.2; }
  }
  const cp = Math.cos(L.pitch);
  const dx = Math.sin(L.yaw) * cp, dy = Math.sin(L.pitch), dz = Math.cos(L.yaw) * cp;
  if (dist > 0) {
    // a little over the shoulder for Gavin so the crosshair isn't on his head
    const sh = role === 'gavin' && !spectating ? 1.0 : 0;
    const ox = -Math.cos(L.yaw) * sh, oz = Math.sin(L.yaw) * sh;
    px += ox; pz += oz;
    const cx = px - dx * dist, cy = py - dy * dist, cz = pz - dz * dist;
    const t = rayHit(map, px, py, pz, cx, cy, cz, { props: false, gateOpen: ph !== 'hide' });
    const dd = Math.max(0.25, Math.min(dist, t - 0.25));
    cam.position.set(px - dx * dd, Math.max(0.25, py - dy * dd), pz - dz * dd);
  } else cam.position.set(px + dx * 0.35, py - 0.1, pz + dz * 0.35);
  cam.lookAt(cam.position.x + dx * 10, cam.position.y + dy * 10, cam.position.z + dz * 10);
  if (cam.fov !== 70) { cam.fov = 70; cam.updateProjectionMatrix(); }

  // ---- actions
  const target = alive && !paused && (ph === 'hide' || ph === 'seek') ? pick() : null;
  outline.visible = false; $('cross').className = ''; $('tgt').textContent = '';
  if (alive && role === 'food' && target) {
    const h = target.hit;
    if (h && h.t[0] === 'd' && Math.hypot(h.x - L.x, h.z - L.z) <= FOOD.DISGUISE_RANGE && h.k !== L.kind) {
      showOutline(h, 0xffcf33); $('cross').className = 't'; $('tgt').textContent = `${touch ? 'BECOME' : 'E'}: become ${FOODS[h.k].name}`;
      if (pressed.has('KeyE')) act({ k: 'disguise', d: +h.t.slice(1) });
    } else if (pressed.has('KeyE')) toast('Look at a food near you to become it', 1.5);
    if (pressed.has('KeyR')) { L.lock = !L.lock; L.lockRy = L.ry; toast(L.lock ? 'Rotation locked: look around freely' : 'Rotation unlocked', 1.4); sfx.ui(); }
    if (pressed.has('KeyT')) act({ k: 'taunt' });
    if (pressed.has('KeyV')) L.zoom = L.zoom ? 0 : 1;
    if (clickQ && ph === 'seek') throwAt(target);
    else if (clickQ && ph === 'hide') toast('Scissors are for when Gavin comes out', 1.5);
  }
  if (alive && role === 'gavin') {
    if (pressed.has('KeyV')) L.fp = !L.fp;
    let tg = null;
    if (target && target.hit) { const h = target.hit, f = FOODS[h.k]; if (inReach(h.x, h.y, h.z, f.r * 0.8, f.h)) tg = h; }
    if (tg && ph === 'seek') { showOutline(tg, 0xff4a2b); $('cross').className = 'bite'; }
    L.actCd -= dt;
    if ((clickQ || (holdAct && L.actCd <= 0)) && ph === 'seek' && !stun) { act(tg ? { k: 'bite', t: tg.t } : { k: 'bite' }); L.actCd = GAVIN.BITE_CD + 0.05; }
  }

  // ---- draw everyone
  drawPlayers(dt, sn, me);
  stepShots(dt);

  // ---- HUD
  if (keys.has('Tab')) { $('board').classList.remove('hidden'); boardTable(sn); } else $('board').classList.add('hidden');
  if (endT > 0) { endT -= dt; }
  hudT -= dt;
  if (hudT <= 0) { hudT = 0.1; drawHud(sn, me, role, alive); }
  if (pressed.has('Escape') && (NOLOCK || touch)) setPause(!paused);
}

function showOutline(h, color) {
  const f = FOODS[h.k];
  outline.geometry = foodGeo(h.k); outline.material.color.setHex(color);
  outline.position.set(h.x, h.y - f.h * 0.05, h.z); outline.rotation.y = h.ry; outline.scale.setScalar(1.1); outline.visible = true;
}

function throwAt(target) {
  const me = myEntry(); if (!me || me[9] <= 0) { toast('Out of scissors. A new pair comes every 22 s', 1.8); return; }
  const f = FOODS[L.kind], ox = L.x, oy = L.y + f.h + 0.25, oz = L.z;
  const D = Math.min(target.dist, 40), ax = target.o.x + target.d.x * D, ay = target.o.y + target.d.y * D, az = target.o.z + target.d.z * D;
  const tx = ax - ox, ty = ay - oy, tz = az - oz, flat = Math.max(0.5, Math.hypot(tx, tz)), tt = flat / SCISSORS.SPEED;
  const drop = 0.5 * SCISSORS.GRAV * tt * tt - 1.2 * tt;
  act({ k: 'throw', yaw: Math.atan2(tx, tz), pitch: Math.atan2(ty + drop, flat) });
}

function viewFor(id, k) {
  let v = views.get(id);
  if (!v) { v = { mesh: new THREE.Mesh(foodGeo(k), foodMat), kind: k }; scene.add(v.mesh); views.set(id, v); }
  if (v.kind !== k) { v.kind = k; v.mesh.geometry = foodGeo(k); }
  return v;
}
const seen = new Set();
const tagEls = new Map();
function tag(id, html, cls, x, y, z) {
  let d = tagEls.get(id);
  if (!d) { d = document.createElement('div'); $('names').append(d); tagEls.set(id, d); }
  _v.set(x, y, z).project(cam);
  if (_v.z > 1 || Math.abs(_v.x) > 1.1 || Math.abs(_v.y) > 1.1) { d.style.display = 'none'; return; }
  d.style.display = ''; d.className = cls; if (d._h !== html) { d.innerHTML = html; d._h = html; }
  d.style.left = ((_v.x + 1) / 2) * innerWidth + 'px'; d.style.top = ((1 - _v.y) / 2) * innerHeight + 'px';
  seen.add(id);
}
let gvStepT = 0;
function drawPlayers(dt, sn, me) {
  seen.clear();
  let gavinShown = false;
  const ph = sn.ph;
  const iAmFood = L.role === 'food';
  for (const e of sn.p) {
    const id = e[0], fl = e[7], alive = !!(fl & PF.ALIVE), isG = !!(fl & PF.GAVIN), mine = id === G.id;
    if (isG && alive) {
      let x, y, z, ry;
      if (mine) { x = L.x; y = L.y; z = L.z; ry = L.ry; }
      else { const s = sess.sample(id, S); if (!s) continue; x = s.x; y = s.y; z = s.z; ry = s.ry; }
      gv.g.visible = !(mine && L.fp) && !(ph === 'hide' && !mine && false);
      gv.g.position.set(x, y, z); gv.g.rotation.y = ry;
      gv.setHair(e[8]);
      const moving = mine ? (keys.has('KeyW') || keys.has('KeyA') || keys.has('KeyS') || keys.has('KeyD') || Math.hypot(tIn.mx, tIn.mz) > 0.1) && !(fl & PF.STUN) && ph === 'seek' : !!(fl & PF.MOVE);
      gv.update(dt, { moving, stun: !!(fl & PF.STUN), bite: !!(fl & PF.BITE), immune: !!(fl & PF.IMMUNE), slow: !!(fl & PF.SLOW), t: performance.now() / 1000 });
      gvShadow.position.set(x, y + 0.02, z); gvShadow.visible = true;
      gavinShown = true;
      if (!mine && moving) { gvStepT -= dt; if (gvStepT <= 0) { gvStepT = 0.38; sfx.thud(Math.hypot(x - cam.position.x, z - cam.position.z)); } }
      if (!mine) {
        const see = Math.hypot(x - cam.position.x, z - cam.position.z) < 40 && rayHit(map, cam.position.x, cam.position.y, cam.position.z, x, y + 3.1, z, { props: false }) > Math.hypot(x - cam.position.x, y + 3.1 - cam.position.y, z - cam.position.z) - 0.6;
        if (see) tag(id, `<i>GAVIN</i> ${esc(nameOf(id))}`, 'gv', x, y + 3.75, z);
      }
      continue;
    }
    if (!alive || isG || fl & PF.SPEC) continue;
    // food
    let x, y, z, ry;
    if (mine) { x = L.x; y = L.y; z = L.z; ry = L.ry; }
    else { const s = sess.sample(id, S); if (!s) continue; x = s.x; y = s.y; z = s.z; ry = s.ry; }
    const v = viewFor(id, mine ? L.kind : e[6]);
    v.mesh.visible = true; v.mesh.position.set(x, y, z); v.mesh.rotation.y = ry;
    v.seen = true;
    if (!mine && (iAmFood || !L.alive) && L.role !== 'gavin') tag(id, esc(nameOf(id)), '', x, y + FOODS[v.kind].h + 0.35, z);
    if (!mine && fl & PF.REVEAL) tag('r' + id, '!', 'rv', x, y + FOODS[v.kind].h + 0.9, z);
  }
  for (const [id, v] of views) { if (!v.seen) v.mesh.visible = false; v.seen = false; }
  if (!gavinShown) { gv.g.visible = false; gvShadow.visible = false; }
  for (const [id, d] of tagEls) if (!seen.has(id)) d.style.display = 'none';
}

function stepShots(dt) {
  for (const [id, s] of shots) {
    s.t += dt;
    s.vy -= SCISSORS.GRAV * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
    s.m.position.set(s.x, s.y, s.z);
    s.m.rotation.set(0, s.yaw, 0); s.m.rotateX(s.t * 22);
    if (s.t > SCISSORS.LIFE + 0.4) { scene.remove(s.m); shots.delete(id); }
  }
}

function boardTable(sn) {
  const rows = [...sess.roster.values()].sort((a, b) => b.score - a.score);
  $('b-b').innerHTML = rows.map((r) => {
    const e = sn.pm.get(r.id), fl = e ? e[7] : 0;
    const st = fl & PF.GAVIN ? '<span class="gv">Gavin</span>' : fl & PF.SPEC ? 'Next round' : fl & PF.ALIVE ? '<span class="fd">Hiding</span>' : '<span class="out">Eaten</span>';
    return `<tr class="${r.id === G.id ? 'me' : ''}"><td>${esc(r.name)}${r.bot ? '<span class="bot">BOT</span>' : ''}</td><td>${st}</td><td class="n">${r.score}</td></tr>`;
  }).join('');
}

let lastTick = -1;
function drawHud(sn, me, role, alive) {
  const ph = sn.ph;
  $('ph').className = 'pill ' + ph + (ph === 'seek' && sn.pt < 15 ? ' low' : '');
  $('ph-l').textContent = ph === 'hide' ? 'HIDE' : ph === 'seek' ? 'SEEK' : ph === 'end' ? 'NEXT ROUND' : 'STARTING';
  $('ph-t').textContent = fmtT(sn.pt);
  if (ph !== 'end' && sn.pt <= 5 && Math.ceil(sn.pt) !== lastTick) { lastTick = Math.ceil(sn.pt); if (lastTick > 0) sfx.tick(lastTick <= 3); }
  $('fl').textContent = sn.ft ? `${sn.fl}/${sn.ft}` : '-';
  // Gavin's card
  const ge = sn.pm.get(sn.gv);
  $('gname').textContent = ge ? nameOf(sn.gv) + (sn.gv === G.id ? ' (you)' : '') : '';
  if (ge) {
    const fl = ge[7], st = $('gstate');
    if (ph === 'hide') { st.className = ''; st.textContent = 'IN THE OFFICE'; }
    else if (fl & PF.STUN) { st.className = 'stun'; st.textContent = (ge[12] > 0 ? 'SNIPPED ' : 'FOOD COMA ') + (ge[11] / 10).toFixed(1); }
    else if (fl & PF.IMMUNE) { st.className = 'imm'; st.textContent = 'NO SNIPS ' + Math.ceil(ge[12] / 10) + 's'; }
    else if (fl & PF.SLOW) { st.className = 'slow'; st.textContent = 'BELLYACHE'; }
    else if (ph === 'seek') { st.className = 'hunt'; st.textContent = 'HUNTING'; }
    else { st.className = ''; st.textContent = 'FULL'; }
    $('ache').firstChild.style.width = ge[10] + '%';
    $('achel').textContent = `bellyache ${ge[10]}% · haircut ${ge[8]}/4`;
    $('ghair').style.height = Math.max(4, 18 - ge[8] * 4) + 'px';
  }
  // me
  const rb = $('role');
  if (role === 'gavin') { rb.className = 'gavin'; $('role-b').textContent = 'GAVIN'; $('role-s').textContent = 'Bite the food that is really a person'; }
  else if (role === 'food' && alive) { rb.className = ''; $('role-b').textContent = FOODS[L.kind].name.toUpperCase(); $('role-s').textContent = L.lock ? 'Rotation locked' : roomAt(L.x, L.z)?.name || ''; }
  else { rb.className = 'dead'; $('role-b').textContent = role === 'spec' ? 'WATCHING' : 'EATEN'; $('role-s').textContent = 'You play next round'; }
  // scissors
  const showAmmo = role === 'food' && alive;
  $('ammo').classList.toggle('hidden', !showAmmo);
  if (showAmmo && me) {
    const n = me[9]; let h = '';
    for (let i = 0; i < SCISSORS.MAX; i++) h += SNIP_SVG.replace('<svg', `<svg class="${i < n ? '' : 'empty'}"`);
    if ($('snips')._n !== n) { $('snips').innerHTML = h; $('snips')._n = n; }
    $('regen').firstChild.style.width = (n >= SCISSORS.MAX ? 0 : (me[13] / SCISSORS.REGEN) * 100) + '%';
  }
  // key hints
  const hs = [];
  const k = (key, text, cls = '') => hs.push(`<div class="${cls}"><kbd>${key}</kbd>${text}</div>`);
  if (role === 'food' && alive) {
    k('E', 'Become a food'); k('R', L.lock ? 'Unlock rotation' : 'Lock rotation', L.lock ? 'on' : '');
    k('T', 'Taunt', me && sess.latest ? '' : ''); k('Click', 'Throw scissors', ph === 'seek' && me && me[9] > 0 ? '' : 'off'); k('V', 'Camera');
  } else if (role === 'gavin') { k('Click', 'Bite', ph === 'seek' ? '' : 'off'); k('V', L.fp ? 'Third person' : 'First person'); }
  k('Tab', 'Scores');
  const html = hs.join('');
  if ($('hints')._h !== html) { $('hints').innerHTML = html; $('hints')._h = html; }
  if (!$('ends').classList.contains('hidden')) $('e-n').innerHTML = $('e-n').innerHTML.replace(/ in \d+s$/, '') + (endT > 0 ? ` in ${Math.ceil(endT)}s` : '');
}

// ---------------------------------------------------------------- go
whoLine();
show('menu');
requestAnimationFrame(frame);
refreshAccount(acct).then((a) => { acct = a; whoLine(); });
if (Q.get('join')) { $('i-code').value = Q.get('join').toUpperCase().slice(0, 4); $('b-online').click(); setTimeout(() => $('b-join').click(), 300); }

window.__ge = {
  G, L, R, gv, views, shots, map, save,
  get sess() { return sess; }, get fps() { return fps; },
  keys, pressed, startSolo, goOnline: (mode, code) => { if (code) $('i-code').value = code; return goOnline(mode); }, leave,
  click() { clickQ = true; }, press(code) { pressed.add(code); }, look(yaw, pitch) { L.yaw = yaw; if (pitch !== undefined) L.pitch = pitch; }, pick,
  act,
  /** solo only: run the game ahead by `secs` (events still reach the page). */
  ff(secs) { const s = sess; if (!s || s.online) return; for (let t = 0; t < secs; t += 1 / 30) { s.game.update(1 / 30); for (const e of s.game.drain()) onEvent(e); } s.snap(); },
};
