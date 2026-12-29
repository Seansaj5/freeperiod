// Close Call: game flow, input, camera, HUD and menus.
import * as THREE from 'three';
import { GRAPHICS, qualityId, renderScale } from './graphics.js';
import { all, lead, lean, loaded, ready } from './assets.js';
import { World } from './world.js';
import './thrift.js';
import { Pace } from './pace.js';
import { Warm } from './warm.js';
import { CarSim, brakeOf, singleSpeed, TEST_TRACK } from './physics.js';
import { TUNE_PARTS, PART, MAX_STAGE, tuneOf, sportOf, setTune, stageCost, sportCost, tunedSpec, BOTCH, PERFECT_BACK } from './tuning.js';
import { Qte } from './qte.js';
import { Cockpit } from './cockpit.js';
import { Scorer, COMBO_TIME, MIN_KMH, MAX_GAP } from './score.js';
import { updateScore, updateInstruments, resetNotice, scoreNotice } from './hud.js';
import { Sound } from './audio.js';
import { Net } from './net.js';
import { loadGarage, fleet } from './garage.js';
import { setupShowroom, routePreview } from './showroom.js';
import { CARS, DEFAULT_CAR, carById } from './cars.js';
import { buildCar } from './models.js';
import { studioBest, studioFetchBest, studioLoad, studioReady, studioState } from './studio-cars.js';
import { Fx } from './fx.js';
import { Exhaust, temper } from './exhaust.js';
import { Rush } from './rush.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { FilmPass, Glow } from './film.js';
import { Lawn } from './lawn.js';
import { Corners } from './rt/corners.js';
import { RayLight } from './rt/light.js';
import { startName, cityOf, START, AUX } from './city.js';
import { laneKmh, KINDS } from './traffic.js';
const KIND_IDS = KINDS.map((k) => k.id);
import { LANE_MODES, CASH_MULT, WEATHER_GRIP } from './maps.js';
import { Weather } from './weather.js';
import { clamp, damp, fmt } from './util.js';
import { SERVER_URL } from './config.js';
import { Puffs, Wreck, blast } from './wreck.js';
import { account, accountToken, initAccount, saved, logIn, logOut, saveNow, framed } from './account.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
// ?server= is a local-testing override only: on the real site it would let a link send this player's account token to
// any server (the hello message carries it), so it is honored on localhost / 127.0.0.1 alone.
const localHost = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const serverUrl = (localHost && params.get('server')) || SERVER_URL;
const httpUrl = serverUrl.replace(/^ws/, 'http');

// ---------------- save data ----------------
const KEY = 'closecall.v1';
const readStored = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
// lives: two lives mode on; lifeBests: best two-lives run per route; admin: the owner's switches (ignored for anyone else)
// gm: game mode (free, lives, time, zen, hard); taBests: best time attack score per route
const DEFAULTS = () => ({ cash: 0, owned: [...fleet], car: DEFAULT_CAR, paint: {}, best: 0, total: 0, name: '', route: { map: 'keys', lanes: 2 }, bests: {}, lives: false, gm: null, lifeBests: {}, taBests: {}, admin: {}, tune: {} });
const stored = readStored();
const save = Object.assign(DEFAULTS(), stored);
const routeKey = (map, lanes) => `${map}-${lanes}`;
const weak = (navigator.hardwareConcurrency || 4) <= 4 || /CrOS|Android|iPhone|iPad/.test(navigator.userAgent);
// weather: 'map' (the map's own) or clear / rain / snow / fog; cam: 0 chase, 1 bonnet, 2 far chase, 3 cockpit;
// boxes: draw hitboxes; manual: manual gearbox (Q up, E down); rush: what speed does to the picture (rush.js)
save.settings = Object.assign({ vol: 0.7, quality: weak ? 'low' : 'high', units: 'kmh', density: 1, weather: 'map', cam: 0, boxes: false, manual: false, rush: true }, stored.settings || {});
function fixSave() {
  save.settings.quality = qualityId(save.settings.quality, weak);
  save.settings.density = clamp(+save.settings.density || 1, 0.4, 2.4);
  for (const k of ['paint', 'bests', 'lifeBests', 'taBests', 'admin', 'tune']) if (!save[k] || typeof save[k] !== 'object') save[k] = {};
  loadGarage(save);
  if (!Object.hasOwn(GAME_MODES, save.gm)) save.gm = save.lives ? 'lives' : 'free';
  save.lives = save.gm === 'lives';
}
/** Game modes: lives = crashes you can take (0 = endless), cash multiplier, what the HUD says. */
const GAME_MODES = {
  free: { name: 'Free drive', lives: 0, cash: 1 },
  lives: { name: 'Two lives', lives: 2, cash: 1.5 },
  hard: { name: 'Hardcore', lives: 1, cash: 2 },
  time: { name: 'Time attack', lives: 0, cash: 1.25 },
  zen: { name: 'Zen cruise', lives: 0, cash: 0.5 },
};
const TA = { start: 60, every: 1500, add: 25, near: [2, 1, 0.5] }; // time attack: seconds to start, checkpoint gap (m), seconds per checkpoint, per near miss tier
fixSave();
// every save also goes to your Free Period account when you're signed in (account.js)
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode */ } saved(); };
/** One of the owner's admin switches, only when the server has said this account is the owner. */
const cheat = (k) => account.owner && !!save.admin[k];
const paintOf = (id) => save.paint[id] ?? carById(id).color;

// ---------------- renderer + world ----------------
const graphics = GRAPHICS[save.settings.quality];
const hi = graphics.reflections;
// Direct rendering uses canvas MSAA. With bloom the composer owns the multisample buffer.
const renderer = new THREE.WebGLRenderer({ antialias: !graphics.bloom, powerPreference: 'high-performance' });
const initialScale = () => renderScale(graphics, devicePixelRatio, innerWidth, innerHeight);
renderer.toneMapping = THREE.CustomToneMapping; // see shade.js
renderer.setPixelRatio(initialScale());
renderer.setSize(innerWidth, innerHeight);
document.body.prepend(renderer.domElement);
const camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, 0.1, 9000);
lean(!graphics.reflections);
const world = new World(renderer, save.settings.quality);
const scene = world.scene;
// soft fill light riding with the camera so the car you are chasing is never a black silhouette
const FILL = hi ? 4.5 : 10;
const fill = new THREE.PointLight(0xffffff, FILL, 20, 1.4);
fill.position.set(0, 1.5, 0);
camera.add(fill);
scene.add(camera);
const sound = new Sound();
sound.volume = save.settings.vol;
// the view from the driver's seat: the cabin, wheel and arms are their own little scene drawn over the world (so
// they can sit centimetres from the camera without costing the world its depth precision)
const cockpit = new Cockpit(graphics);
const cabPass = new RenderPass(cockpit.scene, cockpit.camera);
cabPass.clear = false; cabPass.clearDepth = true; cabPass.enabled = false;
// high quality: render into a multisampled HDR buffer, then bloom so lights glow
let composer = null, rays = null, ease = 1; // ease: below 1 when the machine cannot keep up, see adaptResolution.  rays: the ray tracer on the top setting, shadows in corners on the one below
const lawn = graphics.lawn ? new Lawn(world, graphics.lawn) : null;
if (graphics.bloom) {
  // 4x MSAA: without it the hairline gaps between a car's panels break up into dots, on sharp screens too
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, resolveDepthBuffer: false }));
  composer.setPixelRatio(1); // it would take the canvas's; fitPicture gives it real pixels
  composer.addPass(new RenderPass(scene, camera));
  if ((graphics.rays || graphics.corners) && RayLight.runsOn(renderer)) {
    rays = graphics.rays ? new RayLight(renderer, world, graphics.rays) : new Corners(renderer, world);
    composer.addPass({ enabled: true, needsSwap: false, clear: false, renderToScreen: false, setSize() {}, dispose() {}, render: (_r, _w, picture) => rays.remember(picture.texture) });
  }
  composer.addPass(cabPass);
  const glow = new Glow(Math.min(renderer.getPixelRatio(), 1.75), new THREE.Vector2(innerWidth, innerHeight), 0.25, 0.30, 1.05);
  composer.addPass(glow); composer.addPass(new FilmPass(graphics.sharpen || 0, glow));
  if (rays) rays.picture = composer.renderTarget1;
  fitPicture();
}
const fx = new Fx(scene, hi), exhaust = new Exhaust(fx, sound), rush = new Rush();
const weather = new Weather(scene, hi);
weather.onThunder = (delay) => sound.play('boom', { gain: 0.32, rate: 0.42 + Math.random() * 0.1, delay });
// fire and smoke for two lives mode, and the light the fireball throws (in the scene from the start, so lighting
// never has to be rebuilt mid-game)
const fire = new Puffs(scene, 170, true), smoke = new Puffs(scene, 260, false);
fx.smoke = smoke;
const boomLight = new THREE.PointLight(0xff8a3a, 0, 42, 1.5);
scene.add(boomLight);
// If a machine cannot keep up, the game asks a little less of it, in steps that are hard to see: [size of the picture, share of the rays, the
// car's millions of triangles while driving]. pace.js says when, in both directions, and the last level that held is where the next visit starts.
const LEVELS = graphics.rays ? [[1, 1, 1], [1, 0.8, 1], [0.93, 0.8, 1], [0.93, 0.62, 0], [0.86, 0.62, 0], [0.79, 0.5, 0], [0.7, 0.4, 0]] : graphics.bloom ? [[1, 1, 1], [0.93, 1, 1], [0.93, 1, 0], [0.86, 1, 0], [0.79, 1, 0], [0.7, 1, 0]] : [[1, 1, 1], [0.88, 1, 1], [0.76, 1, 1], [0.64, 1, 1]];
const paceKey = () => [save.settings.quality, innerWidth, innerHeight, devicePixelRatio].join(' ');
const pace = new Pace(LEVELS.length - 1, save.pace?.at === paceKey() ? save.pace.level : 0);
function setSharpness(pr) { renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight); fitPicture(); }
const warm = new Warm(world, composer?.renderTarget1 ?? null);
/** The 3D picture has fewer pixels than the canvas, see film.js. */
function fitPicture() { if (!composer) return; const k = Math.min(renderer.getPixelRatio(), graphics.picture) * ease; composer.setSize(Math.round(innerWidth * k), Math.round(innerHeight * k)); }
function setLevel(l) {
  const [size, share, fine] = LEVELS[l]; fineDriving = !!fine; rays?.shoot?.(share);
  if (size !== ease) { ease = size; if (composer) fitPicture(); else setSharpness(initialScale() * size); }
}
/** dt: the real time since the last picture. */
function adaptResolution(dt) {
  if (window.__cc.hold || !pace.frame(dt)) return; // hold: a test wants one sharpness
  setLevel(pace.level); save.pace = { at: paceKey(), level: pace.level };
}
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  cockpit.resize();
  setSharpness(initialScale() * (composer ? 1 : ease));
});

// ---------------- the player's car ----------------
let spec = carById(save.car);
const sim = new CarSim(spec);
let carMesh = null, shown = null; // shown: the car and paint on screen
const HEAD = { hi: 22, low: 80 }; // brighter than this and a white car ahead burns out
const headlight = hi ? new THREE.SpotLight(0xfff0d0, HEAD.hi, 130, 0.46, 0.6, 1.5) : new THREE.SpotLight(0xfff0d0, HEAD.low, 120, 0.46, 0.6, 1.2);
const hlTarget = new THREE.Object3D();

const FINEST = !!(graphics.corners || graphics.rays);
let fineDriving = true; // may the finest version be shown while driving? In the garage, and for everything else that stands still, it always is
function setCarModel(s, paint) {
  const old = carMesh; // goes when the new one has been drawn: until then its shaders are still in use, and need not be made again
  if (old) { old.removeFromParent(); setTimeout(() => old.userData.dispose(), 1500); }
  headlight.intensity = hi ? HEAD.hi : HEAD.low;
  carMesh = buildCar(s, paint); carMesh.userData.fleet = 'own';
  shown = [s, paint];
  if (s.body.studio && !studioReady(s.body.studio, hi)) studioLoad(s.body.studio, hi, !!graphics.rays).then((ok) => ok && studioArrived(s.body.studio));
  else if (FINEST && s.body.studio && !carMesh.userData.finest) fetchFinest(s.body.studio);
  if (graphics.shadowSize) carMesh.traverse(mesh => {
    if (mesh.isMesh && !mesh.material.transparent && !mesh.material.isMeshBasicMaterial) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
  carMesh.rotation.order = 'YXZ';
  carMesh.add(headlight, hlTarget);
  headlight.position.set(0, 0.75, s.body.L / 2 - 0.2);
  hlTarget.position.set(0, -0.6, 30);
  headlight.target = hlTarget;
  fx.attachFlames(carMesh);
  scene.add(carMesh);
  cockpit.setCar(s, paint ?? s.color);
  sound.setEngine(s.engine?.voice || 'i4', s.engine?.pitch || 1);
  applyTuneSound(s);
}
/** The finest version of a car (millions of triangles) comes last, while the game runs on, and only on the two top settings. */
async function fetchFinest(id) {
  await new Promise((r) => setTimeout(r, 1500));
  if (await studioFetchBest(id) && shown[0].body.studio === id && studioReady(id) && !wreck && !carMesh.userData.finest) carMesh.userData.dress(studioBest(id));
}
setCarModel(spec, paintOf(spec.id));

// ---------------- game state ----------------
let mode = 'menu'; // menu | garage | mp | settings | play | pause
let net = null, mpStart = 0, autoRegroupUntil = 0;
let me = { name: '', own: false }; // how the server knows us online (it checks the account before showing OWNER)
let wt = 600; // world clock (seconds): traffic positions are a function of it
const scorer = new Scorer();
const remotes = new Map(); // player id -> { mesh, tag, car, color }
let camLift = 0, camAlt = 0, camMode = 0, camD = 0, fov = 66, shake = 0, menuAng = 0.6, lastV = 0, aLong = 0, playTime = 0;
let revUntil = 0, lastGear = 0, lastBoost = false, prevS = 0, draftT = 0;
// two lives mode: lives left (0 = mode off), the wreck after the second crash, and this run's numbers
let lives = 0, wreck = null, wreckT = 0, wreckAng = 0, trailAcc = 0;
let gm = 'free', timeLeft = 0, nextCp = 0, cpCount = 0, taDone = false; // the mode being played, and time attack's clock
const run = { s0: 0, cash0: 0, best: 0, newBest: false };
const MENU_SEED = 20261107;
/** Taking an exit changes which road the camera follows: it slides from the old view to the new one. */
const camFix = { k: 0, eye: new THREE.Vector3(), aim: new THREE.Vector3() }, C1 = { eye: new THREE.Vector3(), aim: new THREE.Vector3() }, C2 = { eye: new THREE.Vector3(), aim: new THREE.Vector3() };

/** The menus show the chosen route with the car cruising in the second lane. */
function enterMenuWorld() {
  const before = world.mapId;
  world.setRoute({ map: save.route.map, lanes: save.route.lanes, seed: MENU_SEED, density: 1 });
  lead(world.city.start(save.route.lanes).id); // its models come first
  applyWeather();
  sim.reset(START + 120, world.road.laneCenter(1), laneKmh(1) / 3.6, world.road);
  camFix.k = 0;
  if (before !== world.mapId) setCarModel(mode === 'garage' ? CARS[gIdx] : spec, mode === 'garage' ? gPaint : paintOf(spec.id)); // pick up the new reflections
}

// ---------------- input ----------------
const keys = new Set();
const touch = { left: false, right: false, gas: false, brake: false, nitro: false };
addEventListener('keydown', (e) => {
  sound.start();
  if (e.target.tagName === 'INPUT') return;
  keys.add(e.code);
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (mode === 'play') pause(true);
    else if (mode === 'pause') pause(false);
    else if (mode === 'garage') closeGarage();
    else if (mode === 'mp' || mode === 'settings' || mode === 'route' || mode === 'account' || mode === 'admin') show('menu');
    else if (mode === 'over') quitToMenu();
  }
  if (mode === 'over' && (e.code === 'KeyR' || e.code === 'Enter')) driveAgain();
  if (e.code === 'KeyC' && mode === 'play') nextCam();
  if (mode === 'play' && !e.repeat) {
    if (e.code === 'KeyQ') shift(1);
    if (e.code === 'KeyE') shift(-1);
    if (e.code === 'KeyH') setManual(!save.settings.manual, true);
  }
  if (mode === 'tune' && e.code === 'Escape') closeTune();
  if (mode === 'garage') { if (e.code === 'ArrowLeft' || e.code === 'KeyA') browse(-1); if (e.code === 'ArrowRight' || e.code === 'KeyD') browse(1); }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); if (mode === 'play' && !net) pause(true); });
addEventListener('pointerdown', () => sound.start(), { capture: true });

// ---------------- camera choice + the manual gearbox ----------------
const CAM_ORDER = [0, 2, 1, 3], CAM_NAMES = { 0: 'Chase', 1: 'Bonnet', 2: 'Far chase', 3: 'Cockpit' };
function nextCam() {
  camMode = CAM_ORDER[(CAM_ORDER.indexOf(camMode) + 1) % CAM_ORDER.length];
  save.settings.cam = camMode; persist();
  pop(CAM_NAMES[camMode].toUpperCase(), 'camera', '#9fd4ff', false);
}
function setManual(on, say) {
  save.settings.manual = !!on; persist();
  sim.manual = save.settings.manual;
  document.body.classList.toggle('manual', sim.manual);
  $('t-gb').textContent = sim.manual ? 'MANUAL' : 'AUTO';
  if (say) pop(sim.manual ? 'MANUAL' : 'AUTOMATIC', sim.manual ? (singleSpeed(spec) ? 'electric: one gear, nothing to shift' : 'Q shifts up · E shifts down') : 'the car shifts for you', '#ffb020', false);
}
let gearRed = 0;
/** Q / E (and the + / − touch buttons): one gear up or down in manual. */
function shift(dir) {
  if (mode !== 'play' || wreck || !sim.manual) { if (mode === 'play' && !sim.manual && !wreck) pop('AUTOMATIC', 'press H for manual', '#9aa3bd', false); return; }
  const r = dir > 0 ? sim.shiftUp() : sim.shiftDown();
  if (r === 'over') { gearRed = performance.now() + 350; sound.play('clank', { gain: 0.3, rate: 1.5 }); }
}

const isTouch = matchMedia('(pointer: coarse)').matches;
if (isTouch) document.body.classList.add('touch');
for (const [id, k] of [['t-left', 'left'], ['t-right', 'right'], ['t-gas', 'gas'], ['t-brake', 'brake'], ['t-nitro', 'nitro']]) {
  const el = $(id);
  const on = (v) => (e) => { e.preventDefault(); touch[k] = v; el.classList.toggle('on', v); };
  el.addEventListener('pointerdown', on(true)); el.addEventListener('pointerup', on(false)); el.addEventListener('pointercancel', on(false)); el.addEventListener('pointerleave', on(false));
}

for (const [id, fn] of [['t-up', () => shift(1)], ['t-down', () => shift(-1)], ['t-gb', () => setManual(!save.settings.manual, true)], ['t-cam', () => nextCam()]]) {
  $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); if (mode === 'play') fn(); });
}
let padUp = false, padDown = false;

function readInput() {
  const k = (...c) => c.some((x) => keys.has(x));
  const inp = {
    gas: k('KeyW', 'ArrowUp') || touch.gas,
    brake: k('KeyS', 'ArrowDown', 'Space') || touch.brake,
    steer: (k('KeyD', 'ArrowRight') || touch.right ? 1 : 0) - (k('KeyA', 'ArrowLeft') || touch.left ? 1 : 0),
    nitro: k('ShiftLeft', 'ShiftRight', 'KeyN') || touch.nitro,
  };
  const pad = navigator.getGamepads ? [...navigator.getGamepads()].find((p) => p && p.connected) : null;
  if (pad) {
    const ax = pad.axes[0] || 0;
    if (Math.abs(ax) > 0.12) inp.steer = ax;
    if (pad.buttons[7]?.value > 0.1 || pad.buttons[0]?.pressed) inp.gas = true;
    if (pad.buttons[6]?.value > 0.1) inp.brake = true;
    if (pad.buttons[1]?.pressed || pad.buttons[5]?.pressed) inp.nitro = true;
    // manual: Y / triangle shifts up, X / square shifts down
    const up = !!pad.buttons[3]?.pressed, dn = !!pad.buttons[2]?.pressed;
    if (up && !padUp) shift(1);
    if (dn && !padDown) shift(-1);
    padUp = up; padDown = dn;
  }
  return inp;
}

// ---------------- screens ----------------
const SCREENS = ['menu', 'garage', 'mp', 'settings', 'pause', 'route', 'over', 'account', 'admin', 'tune'];
function show(name) {
  mode = name;
  for (const s of SCREENS) $(s).classList.toggle('hidden', s !== name);
  const inGame = name === 'play' || name === 'pause';
  $('hud').classList.toggle('hidden', !inGame);
  $('wallet').classList.toggle('hidden', inGame);
  $('keys').classList.toggle('hidden', name !== 'menu' || isTouch);
  $('touch').classList.toggle('hidden', !(isTouch && name === 'play'));
  $('w-acct').classList.toggle('hidden', inGame || name === 'over');
  if (name === 'menu') { refreshWallet(); pollOnline(); $('b-route').textContent = routeLabel(); }
}
const routeLabel = () => `${startName(save.route.lanes)}${save.gm !== 'free' ? ` · ${GAME_MODES[save.gm].name.toLowerCase()}` : ''}`;
function refreshWallet() {
  $('w-cash').textContent = `$${fmt(save.cash)}`;
  $('w-best').textContent = fmt(save.best);
  $('garage-count').textContent = `All ${CARS.length} unlocked`;
  const current=carById(save.car);
  $('current-name').textContent = current.name;
  $('current-detail').textContent = current.cls+'  ·  '+current.motor;
}

function chooseSolo() { show('route'); paintRoute(); }
$('b-solo').onclick = chooseSolo;
$('b-mp').onclick = () => {
  show('mp'); paintMpRoute();
  // signed in: you drive under your account name
  const u = account.user;
  $('mp-name').value = u ? u.username : save.name || `Driver${100 + Math.floor(Math.random() * 900)}`;
  $('mp-name').disabled = !!u;
  $('mp-status').textContent = ''; $('mp-status').className = 'status';
};
$('show-car').onclick = $('b-garage').onclick = () => openGarage();
$('b-settings').onclick = () => { show('settings'); paintSettings(); };
$('mp-back').onclick = () => show('menu');
$('s-back').onclick = () => show('menu');
$('p-resume').onclick = () => pause(false);
$('p-quit').onclick = () => quitToMenu();
$('p-regroup').onclick = () => { regroup(); pause(false); };
for (const b of document.querySelectorAll('.btn')) b.addEventListener('click', () => sound.click());

// ---------------- route: map + lanes ----------------
function setRoute(map, lanes) {
  save.route = { map: 'keys', lanes: LANE_MODES.includes(lanes) ? lanes : save.route.lanes };
  persist();
  enterMenuWorld();
  $('b-route').textContent = routeLabel();
}
function setMode(gm) { save.gm = GAME_MODES[gm] ? gm : 'free'; save.lives = save.gm === 'lives'; persist(); paintRoute(); paintMpRoute(); $('b-route').textContent = routeLabel(); }
function setLives(on) { setMode(on ? 'lives' : 'free'); }
function paintRoute() {
  const L = save.route.lanes;
  const best = save.bests[routeKey('keys', L)];
  routePreview(L);
  $('r-best').textContent = best ? `${startName(L)} best · ${fmt(best)}` : '';
  for (const b of document.querySelectorAll('#route [data-l], #route [data-gm]')) {
    const active = b.dataset.l ? +b.dataset.l === L : b.dataset.gm === save.gm;
    b.classList.toggle('primary',active);
    b.setAttribute('aria-pressed',String(active));
  }
  const lanesNote = 'Faster, closer passes build up to ×12. Straddle a dashed line for +25%. Narrow roads pay up to 1.5× cash.';
  const lb = save.lifeBests[routeKey(save.route.map, L)] || 0;
  const tb = save.taBests[routeKey(save.route.map, L)] || 0;
  const notes = {
    free: lanesNote,
    lives: `Two lives: crash twice and you blow up. x1.5 cash. ${lb ? `Best run here: ${fmt(lb)}.` : 'No run here yet.'}`,
    hard: 'Hardcore: one crash and you blow up. x2 cash.',
    time: `Time attack: ${TA.start} seconds on the clock. Checkpoints add ${TA.add}s, near misses add a little. x1.25 cash. ${tb ? `Best here: ${fmt(tb)}.` : ''}`,
    zen: 'Zen cruise: crashes never cost you the combo. Half cash. Just drive.',
  };
  $('r-note').textContent = notes[save.gm] || lanesNote;
}
for (const b of document.querySelectorAll('[data-gm]')) b.onclick = () => { sound.click(); setMode(b.dataset.gm); };
for (const b of document.querySelectorAll('[data-l]')) b.onclick = () => { setRoute(null, +b.dataset.l); paintRoute(); };
$('r-go').onclick = () => driveSoon();
$('r-back').onclick = () => show('menu');
function paintMpRoute() {
  for (const b of document.querySelectorAll('[data-ml]')) b.classList.toggle('primary', +b.dataset.ml === save.route.lanes);
  for (const b of document.querySelectorAll('[data-mlv]')) b.classList.toggle('primary', (b.dataset.mlv === '1') === (save.gm === 'lives'));
}
for (const b of document.querySelectorAll('[data-mlv]')) b.onclick = () => setLives(b.dataset.mlv === '1');
for (const b of document.querySelectorAll('[data-ml]')) b.onclick = () => { setRoute(null, +b.dataset.ml); paintMpRoute(); };

// ---------------- settings ----------------
function paintSettings() {
  $('s-vol').value = save.settings.vol;
  for (const b of document.querySelectorAll('[data-q]')) {
    const selected = b.dataset.q === save.settings.quality;
    b.classList.toggle('primary', selected);
    b.setAttribute('aria-pressed', selected);
  }
  $('s-quality-note').textContent = GRAPHICS[save.settings.quality].hint;
  for (const b of document.querySelectorAll('[data-u]')) b.classList.toggle('primary', b.dataset.u === save.settings.units);
  $('s-den').value = save.settings.density; $('s-denv').textContent = densityName(save.settings.density);
  for (const b of document.querySelectorAll('[data-w]')) b.classList.toggle('primary', b.dataset.w === save.settings.weather);
  for (const b of document.querySelectorAll('[data-cam]')) b.classList.toggle('primary', +b.dataset.cam === save.settings.cam);
  for (const b of document.querySelectorAll('[data-hb]')) b.classList.toggle('primary', (b.dataset.hb === '1') === !!save.settings.boxes);
  for (const b of document.querySelectorAll('[data-gb]')) b.classList.toggle('primary', (b.dataset.gb === '1') === !!save.settings.manual);
  for (const b of document.querySelectorAll('[data-sp]')) b.classList.toggle('primary', (b.dataset.sp === '1') === (save.settings.rush !== false));
}
for (const b of document.querySelectorAll('[data-gb]')) b.onclick = () => { setManual(b.dataset.gb === '1', false); paintSettings(); };
for (const b of document.querySelectorAll('[data-w]')) b.onclick = () => { save.settings.weather = b.dataset.w; persist(); paintSettings(); applyWeather(); };
for (const b of document.querySelectorAll('[data-cam]')) b.onclick = () => { save.settings.cam = +b.dataset.cam; camMode = save.settings.cam; persist(); paintSettings(); };
for (const b of document.querySelectorAll('[data-sp]')) b.onclick = () => { save.settings.rush = b.dataset.sp === '1'; persist(); paintSettings(); };
for (const b of document.querySelectorAll('[data-hb]')) b.onclick = () => { save.settings.boxes = b.dataset.hb === '1'; persist(); paintSettings(); };

// ---------------- weather ----------------
let weatherKind = 'clear';
/** Rain, snow or fog from settings (or the map's own), with what it does to the road and the grip. */
function applyWeather() {
  if (!world.map) return;
  const w = save.settings.weather === 'map' ? world.map.weather || 'clear' : save.settings.weather;
  weatherKind = w;
  weather.set(w, false);
  world.setWet(w === 'rain' ? 1 : 0);
  world.setFog(w === 'fog' ? 0.32 : w === 'snow' ? 0.72 : w === 'rain' ? 0.85 : 1);
  sim.gripK = WEATHER_GRIP[w] ?? 1;
}
$('s-vol').oninput = (e) => { save.settings.vol = +e.target.value; sound.setVolume(save.settings.vol); persist(); };
let graphicsReload;
for (const b of document.querySelectorAll('[data-q]')) b.onclick = () => {
  if (save.settings.quality === b.dataset.q) return;
  clearTimeout(graphicsReload);
  save.settings.quality = b.dataset.q;
  persist();
  if (readStored().settings?.quality !== b.dataset.q) {
    save.settings.quality = world.quality;
    paintSettings();
    $('s-quality-note').textContent = 'Enable browser storage to save graphics settings.';
    return;
  }
  paintSettings();
  if (save.settings.quality === world.quality) return;
  $('s-quality-note').textContent = 'Applying ' + b.textContent + ' graphics…';
  graphicsReload = setTimeout(() => {
    history.replaceState({ ...history.state, returnToGraphics: mode === 'settings' }, '');
    location.reload();
  }, 350);
};
for (const b of document.querySelectorAll('[data-u]')) b.onclick = () => { save.settings.units = b.dataset.u; persist(); paintSettings(); };
const densityName = (d) => `${d < 0.6 ? 'Empty roads' : d < 0.9 ? 'Light' : d < 1.15 ? 'Normal' : d < 1.5 ? 'Busy' : d < 1.9 ? 'Rush hour' : d < 2.3 ? 'Jammed' : 'Gridlock'} · x${(+d).toFixed(1)}`;
$('s-den').oninput = (e) => { save.settings.density = clamp(+e.target.value, 0.4, 2.4); $('s-denv').textContent = densityName(save.settings.density); persist(); };

// ---------------- garage ----------------
let gIdx = 0, gPaint = 0;
let garageView = 'auto';
const updateShowroom=setupShowroom($('fleet'),$('g-sw'),index=>{
  if(index!==gIdx) { sound.click(); browse(index-gIdx); }
});
function setView(view) {
  garageView = view;
  $('garage').classList.toggle('inside', view === 'seat');
  for (const el of document.querySelectorAll('[data-view]')) el.setAttribute('aria-pressed', String(el.dataset.view === view));
}
for (const el of document.querySelectorAll('[data-view]')) el.onclick = () => setView(el.dataset.view);
function openGarage() { setView('auto'); gIdx = Math.max(0, CARS.findIndex((c) => c.id === save.car)); gPaint = paintOf(CARS[gIdx].id); show('garage'); paintGarage(true); }
function closeGarage() { setCarModel(spec, paintOf(spec.id)); sim.setSpec(spec); show('menu'); }
function browse(dir) { gIdx = (gIdx + dir + CARS.length) % CARS.length; gPaint = paintOf(CARS[gIdx].id); paintGarage(true); revUntil = performance.now() + 800; }
// Measure the same launch a player gets on a level road with automatic shifts.
function sprint(spec,mph) {
  const car=new CarSim(spec), flat=TEST_TRACK;
  const input={gas:true,steer:0}, target=mph ? 62*0.44704 : 100/3.6;
  const hz=120;
  for (let i=1;i<=hz*10;i++) {
    const before=car.v;
    car.step(1/hz,input,flat,[],0);
    if(car.v>=target) return ((i-1+(target-before)/(car.v-before))/hz).toFixed(1)+' s';
  }
  return '10+ s';
}
function paintGarage(rebuild) {
  const c = CARS[gIdx];
  if (rebuild) setCarModel(c, gPaint); else { carMesh.userData.setPaint(gPaint); cockpit.setCar(c, gPaint); }
  $('g-name').textContent = c.name;
  $('g-cls').textContent = c.cls + '  /  ' + c.motor;
  // the numbers count the tuning parts fitted to your own car
  const t = tunedSpec(c, tuneOf(save, c.id), sportOf(save, c.id) === 2), brk = brakeOf(t);
  const top = save.settings.units === 'mph' ? `${Math.round(t.top * 0.6214)} mph` : `${t.top} km/h`;
  $('g-top').style.width = `${Math.min(100, (t.top / 560) * 100)}%`; $('g-topv').textContent = top;
  $('g-acc').style.width = `${Math.min(100, (t.accel / 26) * 100)}%`; $('g-accv').textContent = sprint(t, save.settings.units==='mph');
  $('g-han').style.width = `${Math.min(100, (t.grip / 1.9) * 100)}%`; $('g-hanv').textContent = `${Math.round((t.grip / 1.5) * 100)}`;
  $('g-brk').style.width = `${Math.min(100, (brk / 52) * 100)}%`; $('g-brkv').textContent = `${(Math.min(56, brk) / 9.81).toFixed(1)} g`;
  { const lv = tuneOf(save, c.id).reduce((a, v) => a + v, 0); $('g-tune').textContent = lv ? `Tune · ${lv}/${TUNE_PARTS.length * MAX_STAGE}${sportOf(save, c.id) === 2 ? ' · S' : ''}` : 'Tune'; }
  updateShowroom(gIdx,save,paintOf);
  $('g-sprint').textContent = save.settings.units === 'mph' ? '0–62 MPH' : '0–100 KM/H';
  const comparing=save.car!==c.id;
  const fitted=carById(save.car);
  const ref=tunedSpec(fitted,tuneOf(save,fitted.id),sportOf(save,fitted.id)===2);
  const scales=[['top',ref.top/560],['acc',ref.accel/26],['han',ref.grip/1.9],['brk',brakeOf(ref)/52]];
  for(const [name,ratio] of scales) {
    const bar=$('g-'+name).parentElement;
    bar.classList.toggle('compare',comparing);
    bar.style.setProperty('--reference', Math.min(99,ratio*100)+'%');
  }
  $('g-compare').textContent=comparing?'White marks show your '+fitted.name:'Selected for your next drive';
  $('g-page').textContent=String(gIdx+1).padStart(2,'0')+' / '+String(CARS.length).padStart(2,'0');
  const act = $('g-act');
  act.textContent = comparing ? 'Select car' : 'Drive solo';
  $('g-count').textContent = c.trait;
}
$('g-prev').onclick = () => browse(-1);
$('g-next').onclick = () => browse(1);
$('g-back').onclick = () => closeGarage();
$('g-sw').onclick = (e) => {
  const b = e.target.closest('.sw'); if (!b) return;
  gPaint = +b.dataset.c;
  const c = CARS[gIdx];
  save.paint[c.id] = gPaint; persist();
  paintGarage(false);
};
$('g-act').onclick = () => {
  const c = CARS[gIdx];
  if (save.car===c.id) { chooseSolo(); return; }
  save.car = c.id; persist();
  spec = c; sim.setSpec(driveSpec());
  if (net) net.send({ t: 'car', car: c.id, color: paintOf(c.id) });
  refreshWallet(); paintGarage(false);
};

// ---------------- tuning: buy a part, then fit it with a quick-time game ----------------
const qte = new Qte($('qte'), sound);
function openTune() { show('tune'); $('tu-note').textContent = ''; paintTune(); }
function closeTune() { if (qte.active) return; show('garage'); paintGarage(false); }
function paintTune() {
  const c = CARS[gIdx], lv = tuneOf(save, c.id), sp = sportOf(save, c.id);
  $('tu-name').textContent = c.name;
  $('tu-list').innerHTML = TUNE_PARTS.map((p, i) => {
    const st = lv[i], max = st >= MAX_STAGE, cost = max ? 0 : stageCost(c, st + 1), can = !max && save.cash >= cost;
    return `<div class="tu-row"><div><b>${p.name}</b> <span class="tu-st">${max ? 'Stage 7 · maxed' : st ? `Stage ${st}` : 'Stock'}</span><small>${p.what}</small><div class="tu-pips">${Array.from({ length: MAX_STAGE }, (_, k) => `<i class="${k < st ? 'on' : ''}"></i>`).join('')}</div></div><button class="btn small${can ? ' primary' : ''}" data-part="${i}" ${can ? '' : 'disabled'}>${max ? 'Maxed' : `Stage ${st + 1} · $${fmt(cost)}`}</button></div>`;
  }).join('') + `<div class="tu-row sport${sp === 2 ? ' on' : ''}"><div><b>Sport mode</b> <span class="tu-st">${sp === 2 ? 'ON' : sp === 1 ? 'off' : 'not fitted'}</span><small>A switch that makes the whole car a lot quicker. Fit once and switch it on or off for free.</small></div><button class="btn small${sp || save.cash >= sportCost(c) ? ' primary' : ''}" data-sport="1" ${sp || save.cash >= sportCost(c) ? '' : 'disabled'}>${sp === 2 ? 'Turn off' : sp === 1 ? 'Turn on' : `Buy · $${fmt(sportCost(c))}`}</button></div>`;
  $('tu-cash').textContent = `You have $${fmt(save.cash)}`;
}
/** After any tuning change: the car you drive picks it up, and so does its sound. */
function tuneChanged(c) {
  persist(); refreshWallet(); paintTune();
  if (c.id === save.car) sim.setSpec(driveSpec());
  applyTuneSound(c);
}
/** Tuned cars sound it: louder exhaust, more crackle, turbo whistle. */
function applyTuneSound(c) {
  const lv = tuneOf(save, c.id);
  sound.setTune({ turbo: lv[PART.turbo], engine: lv[PART.engine], ecu: lv[PART.ecu], exhaust: lv[PART.exhaust], sport: sportOf(save, c.id) === 2, stock: !!c.engine?.turbo, ev: singleSpeed(c) });
}
$('g-tune').onclick = () => openTune();
$('tu-back').onclick = () => closeTune();
$('tu-list').onclick = async (e) => {
  const sb = e.target.closest('[data-sport]'), c = CARS[gIdx], note = $('tu-note');
  if (sb && !sb.disabled && !qte.active) { // sport mode: buy it once, then it is a switch
    const sp = sportOf(save, c.id);
    if (!sp) { if (save.cash < sportCost(c)) return; save.cash -= sportCost(c); sound.buy(); note.className = 'status'; note.innerHTML = '<b style="color:var(--green)">Sport mode fitted and switched on.</b>'; }
    setTune(save, c.id, tuneOf(save, c.id), sp === 2 ? 1 : 2);
    tuneChanged(c); revUntil = performance.now() + 800;
    return;
  }
  const b = e.target.closest('[data-part]');
  if (!b || b.disabled || qte.active) return;
  const i = +b.dataset.part, p = TUNE_PARTS[i];
  const stage = tuneOf(save, c.id)[i] + 1, cost = stageCost(c, stage);
  if (stage > MAX_STAGE || save.cash < cost) return;
  const r = await qte.play(p.qte, p.job);
  const lv = tuneOf(save, c.id);
  if (r.ok) {
    const back = r.perfect ? Math.round(cost * PERFECT_BACK) : 0;
    save.cash = Math.max(0, save.cash - cost + back);
    lv[i] = stage; setTune(save, c.id, lv); sound.buy();
    note.className = 'status'; note.innerHTML = `<b style="color:var(--green)">${p.name} stage ${stage} fitted.</b>${back ? ` A perfect job: $${fmt(back)} back.` : ''}`;
    revUntil = performance.now() + 800;
  } else {
    const lost = Math.min(save.cash, Math.round(cost * BOTCH));
    save.cash -= lost;
    note.className = 'status err'; note.textContent = `The job went wrong and $${fmt(lost)} of parts were wasted. Try again.`;
  }
  tuneChanged(c);
};

enterMenuWorld();

// ---------------- starting, spawning, quitting ----------------
function spawn(s, v, road = world.city.start(world.lanes)) {
  // Look for a gap near the requested start. A car partway through a lane change occupies both lanes.
  world.road = road;
  const traffic = [], n = world.cars ? world.cars.fill(road, wt, s - 112, s + 80, traffic, 0) : 0;
  let best = -Infinity, start = s, offset = road.laneCenter(0, s);
  search: for (let back=0; back<=Math.min(84,s-25); back+=4) {
    for (const lane of [1,2,0,3]) {
      const at = s - back;
      if (lane >= road.lanesAt(at)) continue;
      const d = road.laneCenter(lane, at);
      let clearance = 45;
      for (let i=0; i<n; i++) {
        const car = traffic[i];
        if (Math.abs(car.d-d) > car.hw+1.34) continue;
        const ds = car.s-at, gap = Math.abs(ds)-car.hl-spec.body.L/2;
        const closing = Math.max(0, Math.sign(ds)*(v-car.v));
        clearance = Math.min(clearance, (gap-1.7*closing)*(ds < 0 ? 2.5 : 1));
      }
      if (clearance > best) { best = clearance; start = at; offset = d; }
      if (best >= 45) break search;
    }
  }
  sim.reset(start, offset, v, road);
  sim.ghost = 2; camFix.k = 0; zoneShown = null;
  camD = sim.d;
  prevS = start;
}
/** Start a little behind another driver, on their road (or on the one they came from, right after an exit). */
function spawnNear({ road, s, v }) {
  s -= 45;
  if (!road.loop && s < 70) { s = road.fromAt - 70; road = road.from; }
  spawn(s, Math.max(20, v), road);
}
/** The car as it drives: the owner's Turbo switch makes it quicker. */
const driveSpec = () => { const t = tunedSpec(spec, tuneOf(save, spec.id), sportOf(save, spec.id) === 2); return cheat('turbo') ? { ...t, top: Math.round(t.top * 1.35), accel: t.accel * 1.4 } : t; };
function beginPlay() {
  clearWreck();
  scorer.reset();
  resetNotice();
  gearRed = 0;
  $('p-speed').textContent = save.settings.units === 'mph' ?
    `${(MAX_GAP / 0.3048).toFixed(1)} ft at ${Math.ceil(MIN_KMH * 0.6214)} mph` : `${MAX_GAP} m at ${MIN_KMH} km/h`;
  $('p-tandem').textContent = net ? ' Stay near another driver with an active combo for a 10% tandem bonus.' : '';
  // multiplayer rooms play free drive or two lives; the other modes are solo
  gm = net ? (save.gm === 'lives' ? 'lives' : 'free') : save.gm;
  const G = GAME_MODES[gm];
  $('p-bank').textContent = `Each pass resets the ${COMBO_TIME}-second timer. When it runs out, you bank the points and earn cash. ` +
    (gm === 'zen' ? 'Zen keeps your combo after a crash.' : 'Crashing costs your live points.');
  lives = G.lives;
  timeLeft = gm === 'time' ? TA.start : 0; nextCp = TA.every; cpCount = 0; taDone = false;
  world.checkpointOffset = 0;
  world.checkpointEvery = gm === 'time' ? TA.every : 0;
  if (gm === 'time') nextCp = Math.ceil((sim.s + 50) / TA.every) * TA.every;
  $('h-ta').classList.toggle('hidden', gm !== 'time');
  camMode = save.settings.cam || 0;
  setCarModel(spec, paintOf(spec.id)); sim.setSpec(driveSpec());
  setManual(save.settings.manual, false);
  show('play');
  playTime = 0;
  run.s0 = sim.s; run.cash0 = save.cash; run.best = 0; run.newBest = false;
  paintLives();
  $('h-hint').style.opacity = 1;
  const admin = ['god', 'nitro', 'turbo', 'combo'].some(cheat);
  run.routeExtra = [gm !== 'free' && G.name, weatherKind !== 'clear' && weatherKind,
    sportOf(save, spec.id) === 2 && 'Sport', admin && 'Admin'].filter(Boolean).join(' · ');
  run.routeHud = null;
  updateRouteHud();
  const sub = { lives: 'Two lives · crash twice and you blow up', hard: 'Hardcore · one crash and you blow up', time: `Time attack · reach the checkpoints · ${TA.start}s on the clock`, zen: 'Zen cruise · crashes never cost the combo' }[gm];
  banner('GO', sub || `${world.road.districtAt(sim.s).name} · ${cityOf(world.road)}`, '#ffb020');
}
let zoneShown = null;
function updateRouteHud() {
  const road = sim.road, zone = road.districtAt(sim.s), lanes = Math.max(1, road.lanesAt(sim.s)), taper = road.taperAt(sim.s, 160);
  const exit = road.exitAhead(sim.s, 620), distance = taper ? Math.max(0, Math.ceil(taper.distance / 20) * 20) : 0;
  const hint = !exit ? '' : sim.pull > 0.15 ? `↗ Taking the exit to ${exit.junction.to}` : `↗ ${exit.junction.to} · ${exit.distance > AUX.exit ? `${Math.ceil(exit.distance / 10) * 10} m` : 'Right lane'}`;
  const key = [road.id, zone.name, lanes, taper?.to, distance, hint].join('|');
  if (key === run.routeHud) return;
  run.routeHud = key;
  // more lanes to hide in pays less; a link counts as the loop it leaves
  scorer.cashMult = CASH_MULT[Math.min(4, road.loop ? road.lanes : road.from.lanes)] * GAME_MODES[gm].cash;
  if (zoneShown !== zone.name) { if (zoneShown) showZone(zone); zoneShown = zone.name; }
  $('h-route').textContent = [zone.name, scorer.cashMult !== 1 && `×${+scorer.cashMult.toFixed(2)} cash`, run.routeExtra].filter(Boolean).join(' · ');
  const tag = $('h-lanes'), merging = !hint && taper && taper.from > taper.to;
  tag.classList.toggle('merge', !!merging);
  tag.classList.toggle('exit', !!hint);
  tag.textContent = hint || (merging ? `Lane ends · Merge left${distance ? ` in ${distance} m` : ''}` : lanes === 1 ? '1 lane' : lanes + ' lanes');
}
/** The name of the part of town you just drove into, for a few seconds. */
function showZone(zone) {
  const el = $('h-zone');
  el.innerHTML = `<b>${esc(zone.name)}</b><small>${esc(zone.area)}</small>`;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
}
function paintLives() {
  $('h-lives').classList.toggle('hidden', !GAME_MODES[gm]?.lives || !(mode === 'play' || mode === 'pause'));
  [...$('h-lives').children].forEach((el, i) => el.classList.toggle('gone', i >= lives));
}
function clearWreck() {
  if (!wreck) return;
  wreck.dispose(); wreck = null;
  $('h-dial').classList.remove('hidden');
}
/** The first drive waits for the city's models, but never for long: a slow line gets the simple shapes first. */
let waiting = false;
let settling = 0, calm = 0; // the first pictures of a drive are the slow ones, with a whole district to build: the car sets off when they are through, or at this time at the latest
async function driveSoon() {
  if (waiting) return;
  await getReady();
  if (net || mode === 'play') return; // meanwhile somebody joined a room
  startSolo();
}
/** Behind the loading bar: the city's models, and everything drawn once so that nothing has to be prepared on the road (see warm.js). */
async function getReady() {
  if (waiting) return;
  lead(world.city.start(save.route.lanes).id);
  if (loaded() >= 1 && warm.done) return;
  waiting = true; $('loading').classList.remove('hidden');
  const from = performance.now(); let k = 0;
  const tell = setInterval(() => { k = Math.max(k, 0.6 * Math.max(loaded(), (performance.now() - from) / 9500) + 0.4 * warm.part); $('l-bar').style.width = Math.round(k * 100) + '%'; }, 80);
  await ready(9000);
  await new Promise((r) => setTimeout(r, 350)); // the scenery kits put the models in place
  for (const until = performance.now() + 7000; !warm.done && performance.now() < until && !document.hidden;) await new Promise((r) => setTimeout(r, 30));
  clearInterval(tell); $('loading').classList.add('hidden'); waiting = false;
}
function startSolo() {
  world.setRoute({ map: save.route.map, lanes: save.route.lanes, seed: Math.floor(Math.random() * 1e9), density: save.settings.density });
  applyWeather();
  wt = 300 + Math.random() * 3000;
  spawn(START, 100 / 3.6);
  $('h-mp').classList.add('hidden');
  $('p-regroup').classList.add('hidden');
  $('p-room').textContent = `Solo run · ${world.map.name} · ${startName(world.lanes)} start`;
  beginPlay();
  settling = performance.now() + 2500;
}
function pause(on) {
  if (on) { show('pause'); keys.clear(); } else show('play');
}
function quitToMenu() {
  const ev = [];
  if (!wreck) { scorer.bank(ev); handleEvents(ev); }
  clearWreck();
  leaveNet();
  enterMenuWorld();
  setCarModel(spec, paintOf(spec.id));
  show('menu');
}

// ---------------- multiplayer ----------------
// Free Period's play page shows chat friends which room you're in (their Join button opens ?join=CODE). Nothing when
// the game runs on its own.
function reportRoom(code) {
  if (window.parent === window) return;
  try { window.parent.postMessage({ type: 'fp:room', room: code || null }, location.origin); } catch { /* not framed by Free Period */ }
}
async function joinMp(how, code) {
  const name = $('mp-name').value.replace(/[^\w .\-]/g, '').trim().slice(0, 16) || 'Driver';
  if (!account.user) { save.name = name; persist(); }
  me = { name, own: false };
  const st = $('mp-status');
  st.className = 'status';
  st.textContent = 'Connecting… if nobody has played for a while the server takes up to a minute to wake up.';
  for (const b of ['mp-quick', 'mp-create', 'mp-join']) $(b).disabled = true;
  leaveNet();
  await getReady();
  const n = new Net(serverUrl);
  try {
    if (mode !== 'mp') return;
    const w = await n.connect({ name, car: spec.id, color: paintOf(spec.id), mode: how, code, map: save.route.map, lanes: save.route.lanes, token: account.user ? accountToken() || undefined : undefined });
    if (mode !== 'mp') { n.close(); return; } // backed out while waiting
    net = n; net.city = null;
    if (w.name) me.name = w.name; // the server's version (a guest can't drive under the owner's name)
    wireNet();
    world.setRoute({ map: w.map || 'keys', lanes: w.lanes || 4, seed: w.seed, density: w.density });
    net.city = world.city;
    applyWeather();
    mpStart = w.start;
    wt = (net.serverNow() - mpStart) / 1000;
    spawn(START, 100 / 3.6);
    autoRegroupUntil = performance.now() + 4000;
    $('h-mp').classList.remove('hidden');
    $('h-code').textContent = w.code;
    reportRoom(w.code);
    $('p-regroup').classList.remove('hidden');
    const where = `${world.map.name} · ${startName(world.lanes)} start`;
    $('p-room').innerHTML = w.public ? `Public room <b>${w.code}</b> · ${where}` : `Room code <b>${w.code}</b> · ${where} · send it to your friends`;
    beginPlay();
    if (!w.public) banner(`ROOM ${w.code}`, 'Friends join with this code', '#3de0ff');
  } catch (err) {
    st.className = 'status err';
    st.textContent = err.message;
  } finally {
    for (const b of ['mp-quick', 'mp-create', 'mp-join']) $(b).disabled = false;
  }
}
$('mp-quick').onclick = () => joinMp('quick');
$('mp-create').onclick = () => joinMp('create');
$('mp-join').onclick = () => {
  const code = $('mp-code').value.trim().toUpperCase();
  if (code.length !== 4) { $('mp-status').className = 'status err'; $('mp-status').textContent = 'Room codes are 4 letters.'; return; }
  joinMp('join', code);
};
$('mp-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('mp-join').click(); });

function wireNet() {
  net.on.me = (m) => { me = { name: String(m.name || me.name), own: !!m.own }; };
  net.on.join = (p) => feed(`<b>${esc(p.name)}</b>${p.own ? ' <span class="own">OWNER</span>' : ''} joined`);
  net.on.leave = (p) => { feed(`<b>${esc(p.name)}</b> left`); dropRemote(p.id); };
  net.on.changed = (p) => dropRemote(p.id);
  net.on.ev = (p, k, pts) => {
    if (k === 'bank') feed(`<b>${esc(p.name)}</b> banked <span style="color:#6dff8a">${fmt(pts)}</span>`);
    if (k === 'lost') feed(`<b>${esc(p.name)}</b> crashed and lost ${fmt(pts)}`);
    if (k === 'split') feed(`<b>${esc(p.name)}</b> threaded the needle`);
    if (k === 'boom') { feed(`<b>${esc(p.name)}</b> <span style="color:#ff8a3a">blew up</span>`); remoteBoom(p); }
  };
  net.on.close = () => {
    feed('Disconnected from the server. You are driving solo now.');
    banner('DISCONNECTED', 'still driving solo', '#ff8a95');
    for (const id of [...remotes.keys()]) dropRemote(id);
    net = null;
    $('p-regroup').classList.add('hidden');
    reportRoom(null);
  };
}
function leaveNet() {
  if (net) { net.close(); net = null; reportRoom(null); }
  for (const id of [...remotes.keys()]) dropRemote(id);
  $('h-feed').innerHTML = '';
}
function regroup() {
  if (!net || wreck) return;
  let best = null;
  const tmp = {};
  for (const p of net.players.values()) {
    const smp = net.sample(p, net.serverNow() - 150, tmp), away = smp && Math.hypot(smp.x - sim.x, smp.z - sim.z);
    if (smp && (!best || away < best.away)) best = { s: smp.s, v: smp.v, road: smp.road, away };
  }
  if (!best) return;
  const ev = [];
  scorer.bank(ev); handleEvents(ev);
  scorer.near.clear();
  spawnNear(best);
}

function nameTag(text, owner) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  x.font = 'bold 30px Outfit, system-ui, sans-serif';
  const label = owner ? `★ ${text}` : text;
  const w = Math.min(240, x.measureText(label).width + 28);
  x.fillStyle = owner ? 'rgba(60,40,0,0.85)' : 'rgba(8,12,24,0.75)';
  x.beginPath(); x.roundRect((256 - w) / 2, 8, w, 48, 14); x.fill();
  if (owner) { x.strokeStyle = '#ffc443'; x.lineWidth = 3; x.stroke(); }
  x.fillStyle = owner ? '#ffd27a' : '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(label, 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, sizeAttenuation: false, transparent: true }));
  sp.scale.set(0.16, 0.04, 1);
  sp.renderOrder = 10;
  return sp;
}
/** A car modelled in Blender has finished loading: it takes the place of its stand-in, here and on every other driver. */
async function studioArrived(id) {
  if (shown[0].body.studio === id && !wreck) {
    const first = buildCar(...shown); // one that is never seen: its shaders are made ready while the game runs on
    try { await renderer.compileAsync(first, camera, scene); } catch { /* it will do so when it is drawn */ }
    if (shown[0].body.studio === id && !wreck) setCarModel(...shown);
    requestAnimationFrame(() => first.userData.dispose());
  }
  if (net) for (const p of net.players.values()) if (carById(p.car).body.studio === id) dropRemote(p.id);
}
function dropRemote(id) {
  const r = remotes.get(id);
  if (!r) return;
  scene.remove(r.mesh, r.tag);
  r.mesh.userData.dispose();
  r.tag.material.map.dispose(); r.tag.material.dispose();
  remotes.delete(id);
}
const RS = {}, RP = {};
function updateRemotes(dt) {
  if (!net) return;
  const ts = net.serverNow() - 180;
  for (const p of net.players.values()) {
    let r = remotes.get(p.id);
    if (r?.mesh.userData.outdated()) { dropRemote(p.id); r = null; } // its model has arrived
    if (!r) {
      const m = buildCar(carById(p.car), p.color, true); m.userData.fleet = 'cars';
      m.rotation.order = 'YXZ';
      r = { mesh: m, tag: nameTag(p.name, p.own) };
      remotes.set(p.id, r);
      scene.add(m, r.tag);
    }
    const smp = net.sample(p, ts, RS);
    // a driver who blew up stays hidden until they drive again
    const last = p.snaps[p.snaps.length - 1];
    if (r.boomAt && last && last.ts > r.boomAt + 1500) r.boomAt = 0;
    const vis = !!smp && !r.boomAt && Math.hypot(smp.x - sim.x, smp.z - sim.z) < 650;
    r.mesh.visible = r.tag.visible = vis;
    if (!vis) continue;
    RP.x = smp.x; RP.y = smp.up; RP.z = smp.z;
    r.mesh.userData.flap?.(smp.b ? 1 : 0, dt);
    if (r.mesh.userData.hover) { const alt = smp.alt || 0; r.fold = clamp((r.fold || 0) + (alt > 0.9 ? dt : -dt) / 0.5, 0, 1); r.mesh.userData.hover(r.fold, alt, smp.b ? 1 : 0, ts / 1000); RP.y += alt; }
    r.mesh.position.set(RP.x, RP.y, RP.z);
    r.mesh.rotation.set(-Math.atan(smp.road.grade(smp.s)), smp.h, 0);
    r.mesh.userData.spin(dt, smp.v, 0);
    r.tag.position.set(RP.x, RP.y + 2.3, RP.z);
  }
}

/** Another driver's car blew up: a (smaller) fireball where we last saw it. */
function remoteBoom(p) {
  const r = remotes.get(p.id);
  if (!r) return;
  r.boomAt = net ? net.serverNow() : 0;
  if (!r.mesh.visible) return;
  const q = r.mesh.position;
  blast(fire, smoke, hi, q.x, q.y + 0.7, q.z, 0, 0, 0.7);
  FD.set(0, 0.6, 0); fx.burst(q, FD, 50, 13);
  const dist = q.distanceTo(camera.position);
  if (dist < 260) sound.boom(Math.max(0.15, 1 - dist / 260) * 0.8);
}

// ---------------- HUD ----------------
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let popN = 0;
function pop(title, sub, color, big) {
  const el = document.createElement('div');
  el.className = 'pop';
  el.style.color = color;
  el.style.fontSize = big ? '34px' : '24px';
  el.style.marginLeft = `${((popN++ % 3) - 1) * 70}px`;
  el.innerHTML = `${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ''}`;
  $('pops').appendChild(el);
  setTimeout(() => el.remove(), 1150);
}
function banner(title, sub, color) {
  const b = $('banner');
  b.style.color = color;
  b.innerHTML = `${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ''}`;
  b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
}
function feed(html) {
  const f = $('h-feed');
  const d = document.createElement('div'); d.innerHTML = html;
  f.prepend(d);
  while (f.children.length > 4) f.lastChild.remove();
  setTimeout(() => d.remove(), 6000);
}
const TIER_COL = ['#ff82a9', '#ffca87', '#ffffff'];
function handleEvents(ev) {
  // One readout per frame, even if two cars clear at the same time.
  let gain = 0;
  for (const e of ev) {
    switch (e.type) {
      case 'near':
        gain += e.pts;
        $('h-hint').style.opacity = 0;
        if (e.bonus) { scoreNotice(e.name, '+' + fmt(gain), '#ffbd80'); break; }
        {
          const tags = [e.cockpit && 'FPV', e.tandem && 'TANDEM'].filter(Boolean);
          const gap = save.settings.units === 'mph' ? Math.round(e.gap / 0.0254) + ' in' : Math.round(e.gap * 100) + ' cm';
          scoreNotice([e.name, gap, ...tags].join(' · '), '+' + fmt(gain), e.line ? '#67ffea' : TIER_COL[e.tier]);
        }
        sound.whoosh(e.side, e.tier, sim.v * 3.6); sound.near(e.tier);
        if (e.tier === 0 && Math.random() < 0.35) sound.horn(e.side), world.scenery.crowd.honk(world.eye.x, world.eye.z); // they didn't like that
        break;
      case 'trap':
        if (e.pts > 0) { pop('SPEED TRAP', `${Math.round(save.settings.units === 'mph' ? e.kmh * 0.6214 : e.kmh)} ${save.settings.units === 'mph' ? 'mph' : 'km/h'} · +${fmt(e.pts)}`, '#ffd27a', true); sound.trap(); }
        else pop('SPEED TRAP', save.settings.units === 'mph' ? 'beat 87 mph' : 'beat 140 km/h', '#9aa3bd', false);
        break;
      case 'split':
        gain += e.pts;
        scoreNotice(e.name, '+' + fmt(gain), '#67ffea'); sound.split();
        if (net) net.send({ t: 'ev', k: 'split', p: e.pts });
        break;
      case 'bank':
        run.best = Math.max(run.best, e.pts);
        save.cash += e.cash; save.total += e.pts; save.best = Math.max(save.best, e.pts);
        { const k = routeKey(world.map.id, world.lanes); save.bests[k] = Math.max(save.bests[k] || 0, e.pts); }
        persist();
        scoreNotice(`${fmt(e.pts)} BANKED`, `+$${fmt(e.cash)}`, '#6dffb1'); sound.bank();
        $('h-hint').style.opacity = 0;
        if (net && e.pts >= 2000) net.send({ t: 'ev', k: 'bank', p: e.pts });
        break;
      case 'lost':
        scoreNotice(e.reason === 'crash' ? 'CRASHED' : 'COMBO LOST', `−${fmt(e.pts)}`, '#ff7393'); sound.lost();
        if (net && e.pts >= 2000) net.send({ t: 'ev', k: 'lost', p: e.pts });
        break;
    }
  }
}
const hudCache = {};
function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
let boardAt = 0;
function updateHud(now) {
  if (gm === 'time') { const t = Math.max(0, timeLeft); setText('h-ta', `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}.${Math.floor((t % 1) * 10)}`); $('h-ta').classList.toggle('low', t < 10); }
  updateScore(scorer, save.best);
  if (hudCache.cash !== save.cash) {
    hudCache.cash = save.cash;
    setText('h-cash', '$' + fmt(save.cash));
  }
  const mph = save.settings.units === 'mph';
  if (camMode !== 3 && !wreck) updateInstruments(sim, mph, now < gearRed);
  // the next speed trap, once it is close
  const next = sim.road.trapsIn(sim.s, sim.s + 700)[0], tEl = $('h-trap');
  tEl.classList.toggle('on', next != null);
  if (next != null) {
    const d = Math.round((next - sim.s) / 10) * 10, html = `<small>SPEED TRAP</small>${mph ? `${Math.round(d * 1.094)} yd` : `${d} m`}`;
    if (hudCache.trap !== html) { hudCache.trap = html; tEl.innerHTML = html; }
  }
  if (net && now - boardAt > 250) {
    boardAt = now;
    const rows = [{ name: me.name || save.name || 'You', own: me.own, sc: scorer.run, pd: scorer.pending, me: true, dist: 0 }];
    const tmp = {};
    for (const p of net.players.values()) {
      const smp = net.sample(p, net.serverNow() - 180, tmp);
      rows.push({ name: p.name, own: !!p.own, sc: p.sc, pd: p.pd, dist: smp ? net.gap(smp, sim) : null });
    }
    for (const r of rows) r.total = r.sc + Math.round(r.pd);
    rows.sort((a, b) => b.total - a.total);
    $('h-board').innerHTML = rows.map((r, i) => `<div class="p${r.me ? ' me' : ''}"><span>${i + 1}</span><span>${esc(r.name)}${r.own ? ' <span class="own">OWNER</span>' : ''}</span><span class="dist">${r.me ? 'you' : r.dist == null ? '' : `${r.dist > 0 ? '+' : ''}${Math.round(r.dist)}m`}</span><span class="${r.pd > 0 ? 'running' : ''}">${fmt(r.total)}</span></div>`).join('');
  }
}

// ---------------- online counter on the menu ----------------
let pollTimer = 0;
async function pollOnline() {
  clearTimeout(pollTimer);
  const el = $('online');
  try {
    const ctl = new AbortController();
    const to = setTimeout(() => ctl.abort(), 70000);
    const r = await fetch(`${httpUrl}/stats`, { cache: 'no-store', signal: ctl.signal });
    clearTimeout(to);
    const s = await r.json();
    el.classList.add('up');
    el.querySelector('span').textContent = s.players ? `${s.players} driver${s.players === 1 ? '' : 's'} online now` : 'Multiplayer server is up · nobody online yet';
  } catch {
    el.classList.remove('up');
    el.querySelector('span').textContent = 'Multiplayer server is asleep or unreachable (it wakes up when you join)';
  }
  if (mode === 'menu') pollTimer = setTimeout(pollOnline, 30000);
}

// ---------------- camera ----------------
const P = {}, P2 = {};
function chasePose(road, s, d, side, out) {
  const kmh = sim.v * 3.6, far = camMode === 2, dist = (far ? 9.4 : 5.98) + kmh * (far ? 0.012 : 0.007), h = (far ? 3.3 : 1.87) + kmh * 0.0026;
  road.toWorld(s - dist, side, P2); out.eye.set(P2.x, P2.y + h, P2.z);
  road.toWorld(s + 14, d * 0.55 + side * 0.45, P2); out.aim.set(P2.x, P2.y + 0.85, P2.z);
  out.dist = dist; out.h = h;
  return out;
}
function changeRoad(e) {
  chasePose(e.from, sim.s - e.skip, e.d, camD, C1);
  e.to.project(C1.eye.x, C1.eye.z, sim.s - C1.dist, P2); camD = P2.d;
  chasePose(e.to, sim.s, sim.d, camD, C2);
  camFix.eye.multiplyScalar(camFix.k).add(C1.eye).sub(C2.eye); camFix.aim.multiplyScalar(camFix.k).add(C1.aim).sub(C2.aim); camFix.k = 1;
}
const fwd = new THREE.Vector3(), right = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), look = new THREE.Vector3();
function updateCamera(dt) {
  const road = sim.road;
  if (camera.view?.enabled) camera.clearViewOffset();
  const kmh = sim.v * 3.6;
  road.toWorld(sim.s, sim.d, P);
  if (wreck) {
    // watch the wreck: drop back, rise up, then slowly circle it
    const b = wreck.body;
    if (wreckT > 1.3) wreckAng += dt * 0.2;
    const back = 11 + Math.min(4, wreckT * 1.5);
    const camS = b.s - Math.cos(wreckAng) * back;
    road.toWorld(camS, clamp(b.d - Math.sin(wreckAng) * 8, 0.5 - road.wallAt(camS, -1), road.wallAt(camS, 1) - 0.5), P2);
    look.set(P2.x, P2.y + 4 + Math.min(2.2, wreckT), P2.z);
    camera.position.lerp(look, 1 - Math.exp(-2.6 * dt));
    wreckLook.lerp(wreck.pos, 1 - Math.exp(-5 * dt));
    // once the results card is up (on the left), keep the wreck to the right of it
    wreckOff = damp(wreckOff, mode === 'over' ? -3.2 : 0, 2, dt);
    fwd.subVectors(wreckLook, camera.position).normalize();
    right.crossVectors(fwd, UP).normalize();
    camera.lookAt(look.copy(wreckLook).addScaledVector(right, wreckOff));
    fov = damp(fov, 62, 2, dt);
  } else if (mode === 'menu' || mode === 'route' || mode === 'garage' || mode === 'tune' || mode === 'mp' || mode === 'settings' || mode === 'account' || mode === 'admin') {
    const garage = mode === 'garage', preview = garage || mode === 'tune';
    if (garage && garageView === 'seat') {
      cockpit.place(camera, carMesh, dt, sim, aLong);
      fov = 73;
    } else {
      menuAng += dt * (preview ? 0.33 : 0.125);
      const angle = garage && garageView !== 'auto' ? {front:0.39,side:Math.PI/2,rear:2.75}[garageView]
        : preview ? 1.57 + Math.sin(menuAng)*1.18 : 2.31 + Math.sin(menuAng)*0.27;
      // Keep the car centred in the unobstructed portion of the viewport, including short phones.
      const portrait = camera.aspect < 0.98;
      const width = preview ? 6.36 : 6.52;
      const r = portrait ? 7.2 : 6.42;
      road.toWorld(sim.s+r*Math.cos(angle),sim.d-Math.min(road.wallAt(sim.s,-1)-0.55+sim.d,r*Math.sin(angle)),P2);
      camera.position.set(P2.x,P2.y+(preview ? 1.32 : 1.18)+0.16*Math.sin(menuAng*1.7),P2.z);
      look.set(P.x,P.y+(portrait ? 0.48 : 0.78),P.z);
      const offset = portrait ? 0 : Math.min(0.25,(preview ? 212 : 173)/innerWidth + 0.019);
      const span = width / (1 - 2*offset);
      const length = camera.position.distanceTo(look);
      fov = THREE.MathUtils.radToDeg(2*Math.atan(span/(2*length*camera.aspect)));
      camera.lookAt(look);
      // Shift the projection, keeping the car's proportions intact all the way around the orbit.
      const dy = portrait ? (garage ? 0.238 : 0.02) : garage ? 0.066 : -0.058;
      camera.setViewOffset(innerWidth,innerHeight,-offset*innerWidth,dy*innerHeight,innerWidth,innerHeight);
    }
  } else if (camMode === 0 || camMode === 2) {
    camD = damp(camD, sim.d, 7, dt);
    const { dist, h } = chasePose(road, sim.s, sim.d, camD, C2);
    // rise over any vehicle parked where the camera wants to be (after a rear-end shunt)
    let lift = 0;
    for (let i = 0; i < world.trafficCount; i++) {
      const c = world.traffic[i];
      if (sim.alt < 3 && Math.abs(c.s - (sim.s - dist)) < c.hl + 1.4 && Math.abs(c.d - camD) < c.hw + 1) lift = Math.max(lift, (c.hl > 4 ? 3.7 : 2.1) + 0.8 - h);
    }
    camLift = damp(camLift, lift, lift > camLift ? 9 : 3, dt);
    camFix.k = Math.max(0, damp(camFix.k, 0, 3.4, dt) - dt * 0.05);
    camAlt = damp(camAlt, sim.alt, 7, dt); // a flying car: the camera goes up with it, a little late
    camera.position.copy(C2.eye).addScaledVector(camFix.eye, camFix.k); camera.position.y += camLift + camAlt;
    look.copy(C2.aim).addScaledVector(camFix.aim, camFix.k); look.y += sim.alt * 0.94;
    camera.lookAt(look);
    fov = damp(fov, 64 + rush.wide(kmh, sim.boosting) * 16, 3, dt);
  } else if (camMode === 3) {
    // from the driver's seat: the cockpit works out where the head is and which way it looks
    cockpit.place(camera, carMesh, dt, sim, aLong);
    fov = damp(fov, 70 + rush.wide(kmh, sim.boosting) * 8, 3, dt);
  } else {
    const hd = P.h + sim.yaw;
    fwd.set(Math.sin(hd), 0, Math.cos(hd));
    // Anchor the bonnet camera at the base of this car's windscreen. Mounting it
    // at the middle of the cabin reveals the inside of the wings on low cars.
    camera.position.set(0,carMesh.userData.roofH-0.147,(spec.body.cab.f0-0.5)*spec.body.L+0.043);
    carMesh.localToWorld(camera.position);
    camera.lookAt(P.x + fwd.x * 30, road.center(sim.s + 30, P2).y + 0.9 + sim.alt, P.z + fwd.z * 30);
    fov = damp(fov, 72 + rush.wide(kmh, sim.boosting) * 10, 3, dt);
  }
  // shake: crashes only (speed: rush.js)
  const sk = shake * 0.35;
  if (sk > 0.001) { camera.position.x += (Math.random() - 0.5) * sk; camera.position.y += (Math.random() - 0.5) * sk; }
  shake = damp(shake, 0, 5, dt);
  rush.on = cockpit.hum = save.settings.rush !== false;
  rush.update(mode === 'pause' ? 0 : dt, camera, CV, kmh, sim.boosting, (mode === 'play' || mode === 'pause') && !wreck, camMode !== 3);
  if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
}

// ---------------- other drivers ----------------
let hornAt = 0;
/** Drivers you cut up, block or squeeze let you know. */
function hearDrivers() {
  const now = performance.now();
  for (const e of world.cars?.events || []) {
    if (e.type === 'flash') continue; // world.js lights it
    const c = e.car, dx = c.x - camera.position.x, dz = c.z - camera.position.z, away = Math.hypot(dx, dz);
    if (away > 90 || now < hornAt) continue;
    hornAt = now + 260; // a jam is a few horns, not a wall of noise
    right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    world.scenery.crowd.honk(c.x, c.z); // people look round
    sound.driver(e.type, 1 - away / 100, clamp((dx * right.x + dz * right.z) / (away + 4), -0.9, 0.9), e.why === 'blocked');
  }
}

// ---------------- main loop ----------------
const clock = new THREE.Clock();
let fpsAvg = 60, frameAvg = 1 / 60;
let seatWas = false, seatCar = null, shellHidden = false;
let inputNow = { gas: false }, lastGas = false, limiterOn = false, boostP = 0;
const CV = new THREE.Vector3(), FV = new THREE.Vector3(), FD = new THREE.Vector3(), BV = new THREE.Vector3(), FP = {};
function frame() {
  if (!pace.due()) return;
  const real = clock.getDelta(), dt = Math.min(0.05, real);
  frameAvg += (dt - frameAvg) * 0.04; fpsAvg = 1 / Math.max(frameAvg, 1e-3); // the average time, not the average rate: quick frames must not hide slow ones
  const now = performance.now();
  const playing = mode === 'play' || mode === 'pause';
  if (settling) { calm = real < 0.03 ? calm + 1 : 0; if (calm > 3 || now > settling || net) settling = calm = 0; }
  const frozen = (mode === 'pause' || settling > 0) && !net; // solo pauses the world; multiplayer keeps going

  // after a solo wreck the traffic brakes to a stop (its positions are a function of the clock, so slow the clock)
  if (!frozen) wt = net ? (net.serverNow() - mpStart) / 1000 : wt + dt * (wreck ? Math.max(0, 1 - wreckT / 1.6) : 1);
  const inCar = playing && !wreck ? sim : null, others = net ? net.nearby(sim) : [];
  let traffic = world.updateTraffic(wt, frozen ? 0 : dt, sim.s, inCar, others, playing || wreck ? 0 : 0b0011);
  let n = world.trafficCount;
  if (playing) hearDrivers();

  if (playing && !frozen && !wreck) {
    playTime += dt;
    if (mode === 'pause') sim.ghost = Math.max(sim.ghost, 0.3);
    const inp = mode === 'play' ? readInput() : { gas: false, brake: false, steer: 0, nitro: false };
    inputNow = inp;
    sim.noHit = cheat('god');
    if (cheat('nitro')) sim.nitro = 1;
    const ev = [];
    let hitNow = null;
    for (const e of sim.step(dt, inp, world.road, traffic, n)) {
      if (e.type === 'road') {
        // Same spot, new road: carry on counting from here.
        world.road = e.to;
        prevS += e.skip; run.s0 += e.skip;
        if (gm === 'time') { nextCp += e.skip; world.checkpointOffset += e.skip; }
        changeRoad(e);
        traffic = world.updateTraffic(wt, 0, sim.s, sim, others); n = world.trafficCount;
        continue;
      }
      if (e.type === 'crash') {
        hitNow = e;
        if (gm === 'zen') pop('BUMP', 'combo kept', '#9fd4ff', false);
        else { scorer.lose(ev, 'crash'); if (!ev.length) pop('CRASH', '', '#ff3b4e', true); }
        sound.crash(e.impact); shake = 1; flash();
        // sparks where the cars touched
        sim.road.toWorld(sim.s + (e.side ? 0 : Math.sign(e.ds) * sim.hl), sim.d + (e.side ? -Math.sign(e.dd) * sim.hw : 0), FP);
        FV.set(FP.x, FP.y + 0.5, FP.z);
        fx.burst(FV, FD.set(0, 0.5, 0), 26 + Math.min(40, e.impact * 2), 10, BV.copy(CV).multiplyScalar(0.6));
        if (net) net.send({ t: 'ev', k: 'crash', p: 0 });
      } else if (e.type === 'land') { shake = Math.max(shake, 0.22); touchdown();
      } else if (e.type === 'wall') { scorer.scrape(); sound.wall(e.impact); shake = Math.max(shake, 0.3); if (scorer.timer > 0) pop('WALL', '-1.5s', '#ff8a95'); }
    }
    updateRouteHud();
    // speed traps between last frame and this one
    if (!hitNow && sim.s > prevS && sim.road.trapsIn(prevS, sim.s).length) scorer.trap(sim.v * 3.6, ev);
    prevS = sim.s;
    // slipstream: tuck in close behind a car for a moment to pull harder and refill nitro
    let behind = false;
    for (let i = 0; i < n; i++) { const c = traffic[i], gap = c.s - sim.s - sim.hl - c.hl; if (gap > 0.5 && gap < 16 && sim.alt < 1 && Math.abs(c.d - sim.d) < 1.1) behind = true; }
    draftT = behind && sim.v > 22 && sim.ghost <= 0 ? draftT + dt : 0;
    sim.draft = draftT > 0.4;
    if (sim.draft) sim.nitro = Math.min(1, sim.nitro + dt * 0.08);
    scorer.update(dt, sim, traffic, n, ev, sim.road, camMode === 3, net?.inTandem(sim));
    // road works: clip the cones on the shoulder and they go flying (a little bonus, a little slower)
    for (const z of world.works || []) {
      if (z.road !== sim.road || sim.alt > 0.8) continue;
      if (sim.s < z.a - sim.hl - 1 || sim.s > z.b + sim.hl + 1 || sim.d * z.side + sim.hwEff < sim.road.edgeAt(sim.s, z.side) + 0.38) continue;
      const i0 = Math.max(0, Math.floor((sim.s - sim.hl - z.a) / sim.road.coneGap)), i1 = Math.floor((sim.s + sim.hl + 0.3 - z.a) / sim.road.coneGap);
      for (let i = i0; i <= i1; i++) {
        if (z.a + i * sim.road.coneGap > z.b) break;
        if (world.knockCone(z, i, CV.x, CV.z)) { sim.v *= 0.985; if (!hitNow) scorer.bonus(60, 'CONE!', z.side, ev); sound.play('clank', { gain: 0.45, rate: 1.2 + Math.random() * 0.3 }); }
      }
    }
    // time attack: the clock runs down; checkpoints and near misses buy time
    if (gm === 'time') {
      timeLeft -= dt;
      for (const e of ev) if (e.type === 'near' && !e.bonus && TA.near[e.tier]) timeLeft += TA.near[e.tier];
      if (sim.s >= nextCp) { cpCount++; nextCp += TA.every; timeLeft += TA.add; banner('CHECKPOINT', `+${TA.add}s · ${cpCount} reached`, '#6dff8a'); sound.play('chaching', { gain: 0.5 }); }
      if (timeLeft <= 0 && !taDone) { timeLeft = 0; endTimeAttack(ev); }
    }
    handleEvents(ev);
    if (hitNow && lives) loseLife(hitNow, ev);
    if (cheat('combo') && scorer.timer > 0) scorer.timer = COMBO_TIME;
    if (lives === 1 && !wreck) trail(dt);
    if (net) {
      net.sendState(sim, scorer);
      if (autoRegroupUntil && now < autoRegroupUntil && net.players.size) {
        const anySnap = [...net.players.values()].some((p) => p.snaps.length);
        if (anySnap) { regroup(); autoRegroupUntil = 0; }
      }
    }
    if (playTime > 9) $('h-hint').style.opacity = 0;
  } else if (wreck && !frozen) {
    updateWreck(dt);
  } else if (!playing && !wreck) {
    // menu: the car cruises in lane 2 with the two left lanes cleared for the camera
    sim.s += sim.v * dt;
    sim.d = sim.road.laneCenter(1);
    sim.yaw = 0; sim.ghost = 0; sim.draft = false;
  }
  sim.road.toWorld(sim.s, sim.d, P); sim.x = P.x; sim.z = P.z;
  {
    const jump = !world.chunks.size || Math.hypot(P.x - world.eye.x, P.z - world.eye.z) > 600, dir = camera.getWorldDirection(look);
    world.updateChunks(P.x, P.z, jump ? P.h : Math.atan2(dir.x, dir.z), jump);
  }

  // place the player's car (a wreck places itself)
  if (!wreck) {
    sim.road.toWorld(sim.s, sim.d, P);
    carMesh.position.set(P.x, P.y + sim.alt + (sim.alt > 3 ? 0.07 * Math.sin(now / 420) : 0), P.z);
    fx.floorY = P.y;
    const acc = (sim.v - lastV) / Math.max(dt, 1e-3); lastV = sim.v;
    aLong = damp(aLong, acc, 6, dt);
    carMesh.rotation.set(clamp(-aLong * 0.0035, -0.035, 0.035) - Math.atan(sim.road.grade(sim.s)) - 0.7 * Math.atan2(sim.climb, Math.max(sim.v, 14)), P.h + sim.yaw, sim.steer * clamp(sim.v / 70, 0, 1) * (0.045 + 0.2 * sim.fold)); // in the air: nose up or down, and it banks
    carMesh.visible = !(playing && camMode !== 3 && camMode !== 1 && sim.ghost > 0 && Math.floor(now / 90) % 2 === 0);
    carMesh.userData.setBrake(sim.braking);
    if (!frozen) carMesh.userData.flap?.(sim.boosting ? 1 : sim.braking && sim.v > 14 ? -1 : 0, dt);
    carMesh.userData.spin(dt, frozen ? 0 : sim.v * (1 - sim.fold), sim.steer);
    carMesh.userData.hover?.(sim.fold, sim.alt, sim.boosting ? 1 : 0, now / 1000);
    // sparks off the barrier while scraping it, backfire pops when lifting off at high revs
    CV.set(Math.sin(P.h + sim.yaw) * sim.v, 0, Math.cos(P.h + sim.yaw) * sim.v);
  } else CV.set(0, 0, 0);
  if (playing && !frozen && !wreck) {
    if (sim.scrape && sim.v > 8) {
      sim.road.toWorld(sim.s + (Math.random() - 0.3) * sim.hl, sim.scrape * (sim.d * sim.scrape + sim.hwEff), FP);
      FV.set(FP.x, FP.y + 0.35 + Math.random() * 0.25, FP.z); FD.set(0, 0.3, 0); BV.copy(CV).multiplyScalar(0.72);
      fx.burst(FV, FD, 2 + Math.floor(sim.v / 25), 6, BV);
    }
    const ev1 = singleSpeed(spec); // electric cars have no exhaust to pop and no gears to change
    const hot = temper(spec, sound.crackle); // how readily this car spits fire (engine, ECU tune, exhaust, sport mode)
    exhaust.update(dt, { ev: ev1, gas: inputNow.gas || sim.boosting, rpm: sim.rpm, v: sim.v, hot, limiter: sim.limiter, boost: sim.boosting });
    // turbo: boost builds with the revs on the throttle and dumps through the blow-off valve when you lift
    {
      const want = !ev1 && (inputNow.gas || sim.boosting) && !sim.limiter ? clamp((sim.rpm - 2000) / 3000, 0, 1) : 0;
      if (want > 0 && boostP < 0.12 && !lastGas && sim.rpm > 2400) sound.spoolUp();
      if (want === 0 && boostP > 0.5) { sound.blowoff(boostP); boostP *= 0.2; }
      boostP = damp(boostP, want, want > boostP ? 2.4 + (sim.spec.tuned?.lv?.[PART.turbo] || 0) * 0.3 : 8, dt);
      sound.turbo(boostP);
    }
    lastGas = inputNow.gas;
    // gear changes dip the engine note (and sometimes crackle); nitro kicks in with a rush
    if (sim.gear !== lastGear) {
      if (sim.v > 3 && !ev1) { sound.shift(); exhaust.shift(sim.gear > lastGear, inputNow.gas, hot, sim.manual); }
      lastGear = sim.gear;
    }
    // manual: the engine stutters on the rev limiter until you shift
    if (sim.limiter) { limiterOn = true; sound.cut(Math.floor(now / 42) % 2 ? 1 : 0.28); } else if (limiterOn) { limiterOn = false; sound.cut(1); }
    if (sim.boosting && !lastBoost) sound.nitro();
    lastBoost = sim.boosting;
    if (sim.spec.fly) takeoff(dt);
    // tyres squeal when the car is pointed well off the road's line at speed or braking hard
    const slide = clamp((Math.abs(sim.yaw) - 0.12) / 0.12, 0, 1) * clamp((sim.v - 25) / 20, 0, 1) * 0.8 + (sim.braking && sim.v > 30 ? 0.45 : 0);
    sound.tires(mode === 'play' ? Math.min(1, slide) : 0);
    sound.scrape(sim.scrape && sim.v > 5 ? Math.min(1, sim.v / 30) : 0);
  } else { sound.tires(0); sound.scrape(0); if (boostP) { boostP = 0; sound.turbo(0); } }
  $('h-slip').classList.toggle('on', playing && sim.draft && !wreck);
  fx.wet = world.wet || 0; // only rain makes the road mirror the fire
  fx.update(frozen ? 0 : dt, sim.v * 3.6, sim.boosting && !wreck, CV, playing && !wreck);
  const pScale = (world.pictureH = composer?.renderTarget1.height ?? renderer.domElement.height) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  const pDt = frozen ? 0 : wreck ? dt * wreckScale : dt;
  fire.update(pDt, pScale); smoke.update(pDt, pScale);

  updateRemotes(dt);
  updateCamera(dt);
  world.follow(camera);
  const runScene = playing || mode === 'over' || wreck;
  world.tick(sim.s, now / 1000, net ? wt : runScene ? playTime : null);
  headlight.intensity = (hi ? HEAD.hi : HEAD.low) * world.lampStrength;
  world.updateProps(sim.s, now / 1000, frozen ? 0 : dt);
  weather.update(frozen ? 0 : dt, camera, CV, now / 1000);
  if (weather.flash > 0) { world.hemi.intensity += weather.flash * 3.2; world.dirLight.intensity += weather.flash * 2; }
  sound.rain(weatherKind === 'rain' ? 1 : 0);
  drawHitboxes(playing && save.settings.boxes && !wreck);
  if (playing) updateHud(now);
  if (mode === 'play' && !settling) adaptResolution(real);
  // in the garage, switching cars gives a quick rev so you hear each engine
  const rev = now < revUntil ? Math.sin(Math.PI * (1 - (revUntil - now) / 800)) : 0;
  sound.engine(playing ? sim.rpm : 1500 + rev * 5200, playing ? sim.load : rev > 0.05 ? 1 : 0, playing ? sim.v : 0, (mode === 'play' && !wreck) || rev > 0.05, sim.boosting);
  // the driver's seat view: cabin, dials, wheel and arms, drawn over the world
  const demo = mode === 'garage' && garageView === 'seat';
  const seat = demo || (camMode === 3 && playing && !wreck);
  fill.intensity = seat ? FILL * 0.2 : FILL;
  cabPass.enabled = seat;
  if (seat !== seatWas) { seatWas = seat; document.body.classList.toggle('seat', seat); seatCar = null; }
  // Both forward cameras are inside the car. Hide the tinted glass and exterior cabin in both.
  const inside = seat || (camMode === 1 && playing && !wreck);
  if (seatCar !== carMesh || shellHidden !== inside) {
    seatCar = carMesh; shellHidden = inside; carMesh.userData.seat(inside);
  }
  if (seat) cockpit.update(frozen ? 0 : dt, { sim, input: inputNow, world, camera, now: now / 1000, mph: save.settings.units === 'mph', demo, spec: demo ? CARS[gIdx] : sim.spec, weather: weatherKind, flash: weather.flash, crash: shake });
  if (seat && !frozen) cockpit.rearView(renderer, scene, now);
  carMesh.userData.finest?.update(!inside && (fineDriving || mode !== 'play'));
  if (lawn) lawn.update(camera.position);
  world.light(camera);
  if (rays) rays.update(camera, carMesh);
  world.ahead(true);
  const early = waiting || !(playing || mode === 'over'); if (early) warm.before(waiting);
  if (composer) { composer.render(dt); if (rays) rays.off(); }
  else {
    renderer.render(scene, camera);
    if (seat) { renderer.autoClear = false; renderer.clearDepth(); renderer.render(cockpit.scene, cockpit.camera); renderer.autoClear = true; }
  }
  world.ahead(false);
  if (early) warm.after();
}
// ---------------- time attack ----------------
/** The clock ran out: bank what's pending, then the results card. */
function endTimeAttack(ev) {
  taDone = true;
  scorer.bank(ev);
  sim.ghost = 3;
  banner('TIME UP', `${cpCount} checkpoint${cpCount === 1 ? '' : 's'} reached`, '#ffb020');
  sound.play('register', { gain: 0.5 });
  setTimeout(() => {
    if (mode !== 'play' && mode !== 'pause') return;
    const k = routeKey(world.map.id, world.lanes);
    run.newBest = scorer.run > 0 && scorer.run > (save.taBests[k] || 0);
    if (run.newBest) { save.taBests[k] = scorer.run; persist(); }
    showOver();
  }, 1400);
}

// ---------------- hitbox outlines (settings) ----------------
let boxLines = null;
const HB_H = { truck: 3.4, bus: 3.3, semi: 4.1, van: 2.1, moto: 1.5, suv: 1.8, pickup: 1.9 };
/** Draw every car's hitbox (the exact turned box collisions use) as a wire frame. */
function drawHitboxes(on) {
  if (!on) { if (boxLines) boxLines.visible = false; return; }
  if (!boxLines) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(40 * 24 * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(40 * 24 * 3), 3));
    boxLines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true }));
    boxLines.frustumCulled = false; boxLines.renderOrder = 5; scene.add(boxLines);
  }
  boxLines.visible = true;
  const pos = boxLines.geometry.attributes.position.array, col = boxLines.geometry.attributes.color.array, road = sim.road, q = {};
  let n = 0;
  const box = (s, d, hl, hw, yaw, h, r, g, b) => {
    if (n >= 40) return;
    const f = [Math.cos(yaw), -Math.sin(yaw)], rt = [Math.sin(yaw), Math.cos(yaw)], c = [];
    for (const [lx, ly] of [[hl, hw], [hl, -hw], [-hl, -hw], [-hl, hw]]) { road.toWorld(s + f[0] * lx + rt[0] * ly, d + f[1] * lx + rt[1] * ly, q); c.push([q.x, q.y + 0.04, q.z], [q.x, q.y + h, q.z]); }
    const edges = [[0, 2], [2, 4], [4, 6], [6, 0], [1, 3], [3, 5], [5, 7], [7, 1], [0, 1], [2, 3], [4, 5], [6, 7]];
    let o = n * 72;
    for (const [a, bb] of edges) for (const v of [c[a], c[bb]]) { pos[o] = v[0]; pos[o + 1] = v[1]; pos[o + 2] = v[2]; col[o] = r; col[o + 1] = g; col[o + 2] = b; o += 3; }
    n++;
  };
  box(sim.s, sim.d, sim.hl, sim.hw, sim.yaw, 1.3, 0.3, 1, 0.5);
  for (let i = 0; i < world.trafficCount; i++) {
    const c = world.traffic[i];
    if (Math.abs(c.s - sim.s) > 60) continue;
    box(c.s, c.d, c.hl, c.hw, c.yaw || 0, HB_H[KIND_IDS[c.kind]] || 1.45, 1, 0.35, 0.3);
  }
  boxLines.geometry.setDrawRange(0, n * 24);
  boxLines.geometry.attributes.position.needsUpdate = boxLines.geometry.attributes.color.needsUpdate = true;
}

// ---------------- two lives ----------------
let wreckScale = 1, wreckOff = 0;
const wreckLook = new THREE.Vector3();
function loseLife(e, ev) {
  if (wreck || !lives) return;
  lives -= 1;
  paintLives();
  const h = $('h-lives'); h.classList.remove('hit'); void h.offsetWidth; h.classList.add('hit');
  if (lives > 0) {
    const lost = ev.find((x) => x.type === 'lost');
    banner('LAST LIFE', lost ? `-${fmt(lost.pts)} lost · crash again and you blow up` : 'crash again and you blow up', '#ff3b4e');
  } else blowUp(e);
}
/** Second crash: the car goes up in a fireball and flies. */
function blowUp(e) {
  sim.road.toWorld(sim.s + 14, sim.d, FP);
  wreckLook.set(FP.x, FP.y + 0.85, FP.z); // where the chase camera was looking, so the turn to the wreck is smooth
  sim.road.toWorld(sim.s, sim.d, FP);
  $('h-dial').classList.add('hidden');
  wreck = new Wreck(scene, sim.road, fire, smoke, boomLight, hi);
  wreck.onLand = (k, pos, small) => {
    sound.thud(k, small);
    if (!small) { shake = Math.max(shake, Math.min(0.9, k / 14)); FD.set(0, 0.4, 0); fx.burst(pos, FD, 14 + Math.floor(k), 8); }
  };
  carMesh.visible = true;
  wreck.start(carMesh, sim, e);
  FV.set(FP.x, FP.y + 0.8, FP.z); FD.set(0, 1, 0);
  fx.burst(FV, FD, 110, 16, BV.copy(CV).multiplyScalar(0.4));
  wreckT = 0; wreckAng = 0; wreckScale = 1; wreckOff = 0;
  sim.v = 0; sim.boosting = false; sim.braking = false; sim.draft = false;
  sound.boom(); shake = 1.8; flash();
  const k = routeKey(world.map.id, world.lanes);
  run.newBest = scorer.run > 0 && scorer.run > (save.lifeBests[k] || 0);
  if (run.newBest) { save.lifeBests[k] = scorer.run; persist(); }
  banner('WRECKED', run.newBest ? `New best run · ${fmt(scorer.run)}` : `${fmt(scorer.run)} this run`, '#ff5a3d');
  if (net) net.send({ t: 'ev', k: 'boom', p: scorer.run });
}
function updateWreck(dt) {
  wreckT += dt;
  // a moment of slow motion as it goes up
  wreckScale = wreckT < 0.06 ? 1 : wreckT < 0.95 ? 0.33 : Math.min(1, 0.33 + (wreckT - 0.95) * 1.6);
  wreck.update(dt * wreckScale);
  sim.s = wreck.body.s; sim.d = wreck.body.d; // the road and traffic stay built around the wreck
  sim.road.toWorld(sim.s, sim.d, FP); fx.floorY = FP.y;
  if (wreckT > 3.4 && mode === 'play') showOver();
}
/** Down to the last life: smoke pours off the bonnet, with the odd lick of flame. */
/** The Tempo 88 takes off: at 88 mph and over it leaves two burning tracks on the road, in a crackle of blue sparks. */
let tracks = 0, flew = false, trackAt = 0;
function takeoff(dt) {
  const up = sim.alt > 0;
  if (up && !flew && sim.v > 39.3) { tracks = 0.7; trackAt = sim.s; FV.set(Math.sin(P.h), 0.3, Math.cos(P.h)); for (const k of [-1, 1]) { sim.road.toWorld(sim.s + sim.hl, sim.d + k * 0.6, FP); FD.set(FP.x, FP.y + 0.6, FP.z); fx.burst(FD, FV, hi ? 26 : 12, 7, CV, false); } }
  flew = up;
  if (tracks <= 0) return;
  tracks -= dt;
  for (; trackAt < sim.s; trackAt += hi ? 0.36 : 0.9) for (const k of [-1, 1]) {
    sim.road.toWorld(trackAt - sim.hl * 0.5, sim.d + k * 0.78, FP);
    fire.emit(FP.x + (Math.random() - 0.5) * 0.12, FP.y + 0.03, FP.z + (Math.random() - 0.5) * 0.12, 0, 0.5 + Math.random() ** 2 * 1.6, 0, 0.25 + Math.random() * 0.5, 0.09 + Math.random() * 0.15, 0.03, hi ? [4.4, 2.3, 0.7] : [1, 0.8, 0.35], hi ? [1.5, 0.2, 0.03] : [0.75, 0.12, 0.02], 0.85, 1);
  }
}
/** And lands again: a puff from each tyre. */
function touchdown() {
  for (const [a, k] of [[1.18, 1], [1.18, -1], [-1.23, 1], [-1.23, -1]]) { sim.road.toWorld(sim.s + a, sim.d + k * 0.8, FP); for (let i = 0; i < 4; i++) smoke.emit(FP.x, FP.y + 0.1, FP.z, CV.x * 0.4 + (Math.random() - 0.5) * 1.6, 0.5 + Math.random() * 0.6, CV.z * 0.4 + (Math.random() - 0.5) * 1.6, 0.5 + Math.random() * 0.3, 0.3, 1.2, [0.62, 0.61, 0.6], [0.7, 0.7, 0.7], 0.22, 0); }
}
function trail(dt) {
  trailAcc += dt * (9 + sim.v * 0.18);
  const roof = carMesh.userData.roofH;
  while (trailAcc > 1) {
    trailAcc -= 1;
    sim.road.toWorld(sim.s + sim.hl * 0.45, sim.d + (Math.random() - 0.5) * sim.hw, FP);
    // carried along a little by the air over the car, so it streams back over the roof
    smoke.emit(FP.x, FP.y + roof * 0.8, FP.z, CV.x * 0.35 + (Math.random() - 0.5) * 0.6, 2.2 + Math.random() * 1.2, CV.z * 0.35 + (Math.random() - 0.5) * 0.6, 0.8 + Math.random() * 0.5, 0.5, 1.7 + Math.random() * 0.6, [0.4, 0.38, 0.36], [0.15, 0.145, 0.14], 0.6, 1.4);
    if (Math.random() < 0.07) fire.emit(FP.x, FP.y + roof * 0.55, FP.z, 0, 1.2, 0, 0.22, 0.25, 0.55, hi ? [4.2, 2.2, 0.7] : [1, 0.8, 0.35], hi ? [1.4, 0.18, 0.03] : [0.75, 0.12, 0.02], 0.8, 1);
  }
}
function showOver() {
  show('over');
  const mph = save.settings.units === 'mph';
  const dist = (Math.max(0, (wreck ? wreck.body.s : sim.s) - run.s0) / 1000) * (mph ? 0.6214 : 1);
  const secs = Math.floor(playTime);
  $('o-score').textContent = fmt(scorer.run);
  $('o-combo').textContent = fmt(run.best);
  $('o-dist').textContent = `${dist.toFixed(dist < 10 ? 2 : 1)} ${mph ? 'mi' : 'km'}`;
  $('o-cash').textContent = `+$${fmt(Math.max(0, save.cash - run.cash0))}`;
  $('o-time').textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  const lb = (gm === 'time' ? save.taBests : save.lifeBests)[routeKey(world.map.id, world.lanes)] || 0;
  $('o-sub').textContent = `${world.map.name} · ${startName(world.lanes)} start · ${GAME_MODES[gm].name.toLowerCase()}${gm === 'time' ? ` · ${cpCount} checkpoint${cpCount === 1 ? '' : 's'}` : ''}`;
  $('over').querySelector('h2').textContent = gm === 'time' ? 'Time up' : 'Wrecked';
  $('o-note').innerHTML = run.newBest ? '<b style="color:var(--green)">New best run on this route!</b>' : lb ? `Best run here: ${fmt(lb)}` : '';
  $('o-again').innerHTML = `${net ? 'Back in' : 'Drive again'} <small>R</small>`;
}
function driveAgain() {
  if (mode !== 'over') return;
  if (net) {
    // back in next to the others
    clearWreck();
    let best = null;
    const tmp = {};
    for (const p of net.players.values()) {
      const smp = net.sample(p, net.serverNow() - 150, tmp), away = smp && Math.hypot(smp.x - sim.x, smp.z - sim.z);
      if (smp && (!best || away < best.away)) best = { s: smp.s, v: smp.v, road: smp.road, away };
    }
    if (best) spawnNear(best); else spawn(sim.s + 60, 100 / 3.6, sim.road);
    beginPlay();
  } else driveSoon();
}
$('o-again').onclick = () => driveAgain();
$('o-menu').onclick = () => quitToMenu();

// ---------------- Free Period account + the owner's admin panel ----------------
function paintAccount() {
  const u = account.user;
  const chip = $('w-acct');
  chip.classList.toggle('in', !!u);
  $('w-acct-name').textContent = u ? u.username : 'Sign in';
  $('w-acct-role').classList.toggle('hidden', !account.owner);
  $('w-acct-sync').textContent = u ? ({ saved: 'saved', pending: 'saving…', saving: 'saving…' }[account.sync] || '') : 'to save';
  $('ac-in').classList.toggle('hidden', !u);
  $('ac-outv').classList.toggle('hidden', !!u);
  if (u) {
    $('ac-av').textContent = u.username.slice(0, 1).toUpperCase();
    $('ac-name').textContent = u.username;
    $('ac-role').textContent = account.owner ? 'Owner · every car is yours, and the admin panel is on the menu' : u.role === 'admin' ? 'Admin' : 'Free Period account · all five cars included';
    $('ac-sync').textContent = { saved: 'Your cash, cars, paint and best scores are saved to this account.', pending: 'Saving to your account…', saving: 'Saving to your account…' }[account.sync] || 'Checking your account…';
  }
  $('b-admin').classList.toggle('hidden', !account.owner);
}
/** The account had a newer save than this device: swap it in (only ever on the menus). */
function reloadSave() {
  const st = readStored(), settings = save.settings;
  for (const k of Object.keys(save)) delete save[k];
  Object.assign(save, DEFAULTS(), st);
  save.settings = settings;
  fixSave();
  spec = carById(save.car); sim.setSpec(driveSpec());
  enterMenuWorld(); setCarModel(spec, paintOf(spec.id));
  refreshWallet();
  $('b-route').textContent = routeLabel();
  if (mode === 'route') paintRoute();
  if (mode === 'mp') paintMpRoute();
}
$('w-acct').onclick = () => { if (['menu', 'route', 'mp', 'settings', 'admin'].includes(mode)) { show('account'); paintAccount(); $('ac-msg').textContent = ''; } };
$('ac-back').onclick = () => show('menu');
async function doLogin(signUp) {
  const name = $('ac-user').value.trim(), pass = $('ac-pass').value, msg = $('ac-msg');
  if (!name || !pass) { msg.className = 'status err'; msg.textContent = 'Type your username and password first.'; return; }
  msg.className = 'status';
  msg.textContent = `${signUp ? 'Making your account' : 'Logging in'}… if nobody has played for a while the server takes up to a minute to wake up.`;
  $('ac-login').disabled = $('ac-signup').disabled = true;
  try {
    await logIn(name, pass, signUp);
    $('ac-pass').value = ''; msg.textContent = '';
  } catch (err) {
    msg.className = 'status err';
    msg.textContent = err.waking ? 'The account server did not answer. Try again in a minute.' : err.message;
  } finally { $('ac-login').disabled = $('ac-signup').disabled = false; }
}
$('ac-login').onclick = () => doLogin(false);
$('ac-signup').onclick = () => doLogin(true);
$('ac-pass').addEventListener('keydown', (e) => { if (e.key === 'Enter') doLogin(false); });
$('ac-out').onclick = async () => { $('ac-out').disabled = true; try { await logOut(); } finally { $('ac-out').disabled = false; } };
$('ac-save').onclick = () => saveNow();

function paintAdmin() {
  $('a-cash').textContent = `$${fmt(save.cash)}`;
  for (const b of document.querySelectorAll('[data-k]')) b.classList.toggle('on', !!save.admin[b.dataset.k]);
  $('a-cars').textContent = `All ${CARS.length} cars are in your garage, in any paint.`;
}
$('b-admin').onclick = () => { if (!account.owner) return; show('admin'); paintAdmin(); };
$('a-back').onclick = () => show('menu');
for (const b of document.querySelectorAll('[data-cash]')) b.onclick = () => {
  if (!account.owner) return;
  const v = +b.dataset.cash;
  save.cash = v ? save.cash + v : 0;
  persist(); sound.buy(); paintAdmin(); refreshWallet();
};
for (const b of document.querySelectorAll('[data-k]')) b.onclick = () => {
  if (!account.owner) return;
  save.admin[b.dataset.k] = !save.admin[b.dataset.k];
  persist(); paintAdmin();
};
account.on(paintAccount);
// Grant the fleet after the initial account pull. Never push a stale save over a newer one.
function saveFleet() {
  const local = readStored();
  if (local.keysEdition !== 1 || local.car !== save.car || local.route?.map !== 'keys' ||
      !Array.isArray(local.owned) || local.owned.join() !== fleet.join()) persist();
}
initAccount({ reload: reloadSave, ready: saveFleet, pullOk: () => !['play', 'pause', 'garage', 'tune', 'over'].includes(mode) });

function flash() { const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }

show('menu');
if (history.state?.returnToGraphics) {
  history.replaceState({ ...history.state, returnToGraphics: false }, '');
  show('settings');
  paintSettings();
}
setLevel(pace.level); renderer.setAnimationLoop(frame);
Promise.all([all(), world.horizon?.ready]).then(() => setTimeout(() => { warm.all = true; }, 300));

// A friend's Join button on Free Period: ?join=CODE opens Multiplayer and joins that room (solo play is unchanged).
// Only inside Free Period's play page, which first checks that a chat friend is in that room: a bare game link with
// ?join= just opens the menu. It waits for the page to finish loading: a socket opened while the first frames compile
// can miss the server's pings.
const joinCode = (params.get('join') || '').trim().toUpperCase();
if (framed && /^[A-Z]{4}$/.test(joinCode)) {
  const deepJoin = () => setTimeout(() => { if (mode !== 'menu' || net) return; $('b-mp').onclick(); $('mp-code').value = joinCode; joinMp('join', joinCode); }, 0);
  if (document.readyState === 'complete') deepJoin(); else addEventListener('load', deepJoin, { once: true });
}

// handy for testing in the console
window.__cc = { studioState, cockpit, fx, exhaust, rush, get car() { return carMesh; }, qte, setManual, shift, nextCam, openGarage, openTune, setCar: (id) => { spec = carById(id); sim.setSpec(driveSpec()); setCarModel(spec, paintOf(id)); }, get camMode() { return camMode; }, set camMode(v) { camMode = v; }, get spec() { return spec; }, sim, scorer, world, save, persist, sound, setRoute, get timeLeft() { return timeLeft; }, set timeLeft(v) { timeLeft = v; }, weather, get fps() { return fpsAvg; }, get mode() { return mode; }, startSolo, quitToMenu, get net() { return net; }, account, get lives() { return lives; }, get wreck() { return wreck; }, blowUp, loseLife, driveAgain, fire, smoke,
  /** For testing: put the car on any road, at a station and lane, at a speed (km/h). clock = seconds into the day. */
  at(id, s, lane = 0, kmh = 100, clock = null) { const r = world.city.byId[id]; world.road = r; sim.reset(s, r.laneCenter(lane), kmh / 3.6, r); sim.ghost = 1; camD = sim.d; prevS = s; camFix.k = 0; if (clock !== null) playTime = clock; return r.len; },
  /** Draw calls and triangles of one whole frame, every pass included. */
  async cost() { const i = renderer.info; i.autoReset = false; const next = () => new Promise((r) => requestAnimationFrame(r)); await next(); i.reset(); await next(); const c = { calls: i.render.calls, tris: i.render.triangles }; i.autoReset = true; return c; },
  info() { const i = renderer.info; return { road: sim.road.id, s: Math.round(sim.s), d: +sim.d.toFixed(2), kmh: Math.round(sim.v * 3.6), fps: Math.round(fpsAvg), calls: i.render.calls, tris: i.render.triangles, geos: i.memory.geometries, chunks: world.chunks.size, tiles: world.terrain.tiles.size, cars: world.cars?.count || 0, zone: sim.road.districtAt(sim.s).name }; } };
Object.assign(window.__cc, { frame, renderer, scene, camera, composer, rays, lawn, warm }); // what a speed test wants to hold
