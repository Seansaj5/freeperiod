// Player settings and records, kept in localStorage ('brawlperiod.v1', synced to the Free Period account by the hub).
export const SAVE_KEY = 'brawlperiod.v1';

// Control schemes. Values are KeyboardEvent.code; 'Mouse0' = left click / trackpad click, 'Mouse2' = right click /
// two-finger click. Every action can have several keys.
export const SCHEMES = {
  solo: {
    name: 'Keyboard + trackpad',
    hint: 'WASD move · Space jump · J or click attack · K or two-finger click special · L/Shift shield (+ direction = dash) · I grab · arrows or hold attack smash',
    keys: {
      left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'],
      jump: ['Space'], attack: ['KeyJ', 'Mouse0'], special: ['KeyK', 'Mouse2'], shield: ['KeyL', 'ShiftLeft', 'ShiftRight'],
      grab: ['KeyI', 'Semicolon', 'KeyE'], smash: ['KeyU', 'KeyF'], super: ['KeyO', 'KeyQ'], taunt: ['KeyT'],
      cLeft: ['ArrowLeft'], cRight: ['ArrowRight'], cUp: ['ArrowUp'], cDown: ['ArrowDown'],
    },
    mouseAim: true,
  },
  p1: {
    name: 'Keyboard left (P1)',
    hint: 'WASD move/jump · F attack · G special · H shield · T grab · R smash · Y super',
    keys: {
      left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'],
      jump: ['Space'], attack: ['KeyF'], special: ['KeyG'], shield: ['KeyH', 'ShiftLeft'],
      grab: ['KeyT'], smash: ['KeyR'], super: ['KeyY'], taunt: ['KeyV'],
      cLeft: [], cRight: [], cUp: [], cDown: [],
    },
  },
  p2: {
    name: 'Keyboard right (P2)',
    hint: 'Arrows move/jump · , attack · . special · / shield · M grab · \' smash · Enter super (numpad 1 2 3 0 work too)',
    keys: {
      left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'],
      jump: ['Numpad5'], attack: ['Comma', 'Numpad1'], special: ['Period', 'Numpad2'], shield: ['Slash', 'ShiftRight', 'Numpad3'],
      grab: ['KeyM', 'Numpad0'], smash: ['Quote', 'Numpad4'], super: ['Enter', 'NumpadEnter'], taunt: ['Backslash'],
      cLeft: [], cRight: [], cUp: [], cDown: [],
    },
  },
};
export const ACTIONS = [
  ['left', 'Left'], ['right', 'Right'], ['up', 'Up (jumps if Up to jump is on)'], ['down', 'Down / fast fall / drop'],
  ['jump', 'Jump'], ['attack', 'Attack'], ['special', 'Special'], ['shield', 'Shield / dash'], ['grab', 'Grab'],
  ['smash', 'Smash attack (aimed)'], ['super', 'Super move'], ['taunt', 'Taunt'],
  ['cLeft', 'Smash/aerial left'], ['cRight', 'Smash/aerial right'], ['cUp', 'Smash/aerial up'], ['cDown', 'Smash/aerial down'],
];

export const RES = {
  retro: { w: 480, h: 270, label: 'Retro 480p' },
  hd: { w: 640, h: 360, label: 'HD pixel 640' },
  ultra: { w: 960, h: 540, label: 'Ultra 960' },
};

const DEFAULTS = {
  gfx: { res: 'ultra', autoRes: true, filter: 'sharp', fx: 'high', shake: 1, flash: true, scanlines: false, showFps: false, trails: true, glow: true },
  audio: { master: 0.8, music: 0.55, sfx: 0.9 },
  rules: { stocks: 3, time: 0, ratio: 1, supers: true, stage: 'rooftop', items: false },
  controls: { tapJump: true, deadzone: 0.28, hints: true, keys: {} }, // keys: per-scheme overrides
  online: { name: '' },
  lastSetup: null,
  records: { matches: 0, wins: 0, kos: 0, bestCpuWin: 0, playSeconds: 0 },
};

function merge(base, over) {
  if (!over || typeof over !== 'object' || Array.isArray(base)) return over ?? base;
  const out = { ...base };
  for (const k of Object.keys(over)) out[k] = (base && typeof base[k] === 'object' && base[k] && !Array.isArray(base[k])) ? merge(base[k], over[k]) : over[k];
  return out;
}

export const settings = (() => {
  let data;
  try { data = merge(DEFAULTS, JSON.parse(localStorage.getItem(SAVE_KEY) || 'null') || {}); } catch { data = merge(DEFAULTS, {}); }
  return data;
})();

let saveTimer = 0;
export function saveSettings() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(settings)); } catch { /* private mode */ } }, 150);
}

export function schemeKeys(id) {
  const base = SCHEMES[id]?.keys || {};
  const over = settings.controls.keys[id] || {};
  return { ...base, ...over };
}
export function resetScheme(id) { delete settings.controls.keys[id]; saveSettings(); }
