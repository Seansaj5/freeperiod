// The cabin of a car packed by art/car.py. Its shape comes from Blender (dash.py and trim.py of the car); what moves or lights up is
// added here, where GAME in those files says it goes: the live dials and screens, steering wheel, paddles or gear stick, shift lights.
import * as THREE from 'three';
import { drawScreen } from './gauges.js';
import { carLookEnv } from './models.js';
import { Finest } from './studio.js';
import { isPacked, studioBest, studioParts, studioReady } from './studio-cars.js';
import { VORSA_SCREENS } from './vorsa-gauges.js';
import { OWN_DIALS } from './dials/index.js';
import { mount } from './dials/kit.js';

const PI = Math.PI, TAU = PI * 2, css = (n) => '#' + n.toString(16).padStart(6, '0'), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const DIALS = [512, 232], VORSA_DIALS = [768, 288]; // the pictures of gauges.js and vorsa-gauges.js, in their own pixels
const SHOWS = { nav: [384, 190], media: [384, 190], ev: [384, 190], radio: [256, 72], perf: [264, 300] }; // gauges.js: fixed sizes
const WIDTHS = { tiles: 480, monitor: 480, map: 520, hvac: 440, strip: 420 }; // vorsa-gauges.js: as high as the glass asks for
const LIVE = { perf: 1, monitor: 1 };

export const cabinReady = (id, hi) => isPacked(id) && studioReady(id, hi);
/** Where things are in this car (spec.py and GAME in its pieces): eye, wheel, rake, dials, screens, rim, lights, lever ... And mirror: the edge of the left door mirror's glass. */
export const cabinNumbers = (id, hi) => { const P = studioParts(id, hi); return { ...P.car, mirror: P.mirror }; };

export function packedCabin(id, group, mats, pivot, hi, R, mirror = null, paint = 0xffffff) {
  const M = studioParts(id, hi), E = M.car, q = hi ? 'high' : 'low', plain = [];
  // two more materials: piano black, and clear covers. cockpit.js frees all of mats with the cabin
  mats.gloss = hi ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.14, metalness: 0.15, envMap: carLookEnv(), envMapIntensity: 0.7 }) : new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x3a3e46 });
  mats.lens = hi ? new THREE.MeshStandardMaterial({ color: 0xdfe9f4, roughness: 0.06, metalness: 0.1, envMap: carLookEnv(), envMapIntensity: 1.2, transparent: true, opacity: 0.16, depthWrite: false }) : new THREE.MeshLambertMaterial({ color: 0xb9c6d4, transparent: true, opacity: 0.16, depthWrite: false });
  mats.paint = mats.gloss.clone(); mats.paint.color.set(paint); // metal in the cabin that has the car's own paint
  const material = (slot) => mats[{ glass: 'lens', head: 'glow', tail: 'glow' }[slot] ?? slot];
  // cockpit.js frees a cabin's geometry with the cabin, so each one gets its own handle on the shared numbers
  const own = (g) => { const c = new THREE.BufferGeometry(); for (const k in g.attributes) c.setAttribute(k, g.attributes[k]); c.setIndex(g.index); return c; };
  const add = (parent, name) => { const all = M.slots(q, name); for (const slot of all) { const m = new THREE.Mesh(own(M.mesh(q, name, slot)), material(slot)); parent.add(m); plain.push(m); } return all.length > 0; };
  add(group, 'cabin');

  if (E.sill?.length > 1) { // between the lining of each door and the body's shoulder one would look down at the road
    const g = new THREE.BufferGeometry(), P = [], C = [], I = [], n = E.sill.length * 2;
    for (const s of [1, -1]) for (const [z, x, y] of E.sill) { P.push(s * (E.xin - 0.02), Math.min(E.belt - 0.012, y + 0.004), z, s * (x + 0.002), y, z); C.push(0.006, 0.0065, 0.008, 0.006, 0.0065, 0.008); }
    for (const o of [0, n]) for (let i = o; i < o + n - 2; i += 2) I.push(...(o ? [i, i + 1, i + 2, i + 1, i + 3, i + 2] : [i, i + 2, i + 1, i + 1, i + 2, i + 3]));
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); group.add(new THREE.Mesh(g, mats.soft));
  }

  // ---- glass with something on it. A picture is drawn in its own pixels (w, h) on a canvas `fine` times as large
  const picture = (w, h, fine) => {
    const canvas = document.createElement('canvas'); canvas.width = Math.round(w * fine); canvas.height = Math.round(h * fine);
    const tex = new THREE.CanvasTexture(canvas), g = canvas.getContext('2d'); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = hi ? 8 : 4; g.scale(canvas.width / w, canvas.height / h);
    return { g, tex, canvas: { width: w, height: h } };
  };
  const glass = (p, at) => { // at: { at, size, rake, yaw, round, crop: [left, bottom, right, top] as shares of the picture }
    const mat = new THREE.MeshBasicMaterial({ map: p.tex, color: new THREE.Color(0.94, 0.94, 0.94) }), g = at.round ? new THREE.CircleGeometry(0.5, 48) : new THREE.PlaneGeometry(1, 1), m = new THREE.Mesh(g, mat);
    g.scale(at.size[0], at.size[1], 1);
    if (at.crop) { const [l, b, r, t] = at.crop, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, l + uv.getX(i) * (r - l), b + uv.getY(i) * (t - b)); }
    m.rotation.set(-(at.rake ?? 0), PI + (at.yaw ?? 0), 0, 'YXZ'); m.position.set(...at.at); m.translateZ(0.0012); m.userData.own = true; group.add(m); return m;
  };
  const mine = OWN_DIALS[id], planes = mine ? [] : [E.dials ?? []].flat(), vorsa = !!R.vorsa, size = vorsa ? (hi ? VORSA_DIALS : [512, 192]) : DIALS, cluster = planes.length ? picture(...size, hi ? (vorsa ? 1.5 : 2) : 1) : null;
  for (const p of planes) glass(cluster, p);
  const acc = css(R.accent), style = { glow: R.glow, acc: R.cluster.acc, name: id.toUpperCase() }, live = [];
  for (const s of mine ? [] : E.screens ?? []) {
    let p, draw;
    if (SHOWS[s.show]) { p = picture(...SHOWS[s.show], hi ? 2 : 1); draw = (st) => drawScreen(p.g, p.canvas.width, p.canvas.height, s.show, style, st); }
    else if (VORSA_SCREENS[s.show]) { const w = WIDTHS[s.show] ?? 256; p = picture(w, Math.round(w * s.size[1] / s.size[0]), hi ? 1.5 : 1); draw = (st) => VORSA_SCREENS[s.show](p.g, p.canvas.width, p.canvas.height, s.show === 'monitor' ? css(R.glow) : acc, st); }
    else if (SMALL[s.show]) { p = picture(128, 128, hi ? 2 : 1); let was; draw = (st) => { const v = Math.round(SMALL[s.show].at(st) * 150); if (v === was) return false; was = v; small(p.g, SMALL[s.show], v / 150, { face: s.face ?? R.cluster.tachFace ?? R.cluster.face ?? 0x0b0d12, ink: s.ink ?? R.cluster.tachInk ?? R.cluster.ink ?? 0xe8ecf5, acc: R.cluster.acc }); }; }
    else { console.warn(`${id}: no picture called ${s.show}`); continue; }
    glass(p, s); draw(null); p.tex.needsUpdate = true;
    if (LIVE[s.show] || SMALL[s.show]?.live) live.push([p, draw]);
  }
  let turn = 0;
  const telemetry = live.length ? (state) => { // the first one of all, then two at a time
    for (let i = 0; i < (turn ? Math.min(2, live.length) : live.length); i++) { const [p, draw] = live[turn++ % live.length]; if (draw(state) !== false) p.tex.needsUpdate = true; }
  } : null;

  // ---- what moves
  const spin = new THREE.Group(); add(spin, 'wheel'); pivot.add(spin);
  const paddles = M.slots(q, 'down').length + M.slots(q, 'up').length ? ['down', 'up'].map((name, i) => { const g = new THREE.Group(); add(g, name); g.position.set(i ? 0.112 : -0.112, 0, -0.05); spin.add(g); return g; }) /* they turn with the wheel */ : [];
  let lever = null; if (E.lever) { const g = new THREE.Group(); if (add(g, 'lever')) { g.position.set(...E.lever.at); group.add(g); lever = g; } }

  const rim = { r: R.wheel.r, tube: R.wheel.tube, sq: R.wheel.sq || 2, flat: R.wheel.flat || 0, ...E.rim };
  /** Where the rim is, at an angle from the top (the hands and the shift lights are placed with this). */
  const rimOut = (th) => { const s = Math.sin(th), c = Math.cos(th), k = (Math.abs(s) ** rim.sq + Math.abs(c) ** rim.sq) ** (-1 / rim.sq), y = rim.r * c * k; return [rim.r * s * k, rim.flat ? Math.max(y, -rim.r * rim.flat) : y, 0]; };
  const leds = [], lights = { step: 0.094, in: 0.0085, z: 0.0058, size: [0.0098, 0.0052], ...E.lights, n: E.lights ? E.lights.n ?? 9 : 0 };
  for (let i = 0; i < lights.n; i++) {
    const t = (i - (lights.n - 1) / 2) * lights.step, [x, y] = rimOut(t), mat = new THREE.MeshBasicMaterial({ color: 0x16181d }), m = new THREE.Mesh(new THREE.BoxGeometry(...lights.size, 0.003), mat);
    m.userData.own = true; m.position.set(x * 0.872, y - rim.tube - lights.in - Math.abs(t) * 0.003, lights.z); m.rotation.z = -t * 0.4; spin.add(m); leds.push(mat);
  }

  const own_ = mine ? mount(mine, { planes: [E.dials ?? []].flat(), screens: E.screens ?? [], group, mats, hi, R, mirror, spin, parts: E }) : null; // made like the real car's (js/dials/)

  // the finest version (the two top settings), once it is here and you have sat for a moment
  let finest = null;
  const refine = (want = true) => { const best = finest ? null : studioBest(id); if (best) finest = new Finest(best, [['cabin', group], ['wheel', spin], ['down', paddles[0]], ['up', paddles[1]], ['lever', lever]].filter((p) => p[1]), material, plain); finest?.update(want); return finest; };
  return { light: E.light ?? 1.6, cluster, clusterAt: new THREE.Vector3(...([E.dials ?? []].flat()[0]?.at ?? E.wheel)), telemetry, ...own_, spin, paddles, leds, lever, leverLen: E.lever?.len ?? 0, rimAt: (th, o) => o.set(...rimOut(th)), refine: hi ? refine : null };
}

// ---- small round gauges. at(state): the needle, 0 .. 1; state is null before the car runs
const SMALL = {
  boost: { name: 'BOOST', marks: ['-1', '0', '1', '2'], red: 0.86, live: true, at: (s) => (s ? clamp((s.load ? 0.36 + 0.55 * clamp(s.rpm / s.red * 1.3 - 0.15) : 0.1) + (s.boost ? 0.09 : 0)) : 0.33) },
  oil: { name: 'OIL °C', marks: ['50', '100', '150'], red: 0.88, live: true, at: (s) => 0.46 + (s ? 0.08 * clamp(s.rpm / s.red) : 0) },
  water: { name: 'WATER', marks: ['60', '90', '120'], red: 0.86, live: true, at: (s) => 0.5 + (s ? 0.03 * clamp(s.rpm / s.red) : 0) },
  volt: { name: 'VOLT', marks: ['10', '13', '16'], red: 0, live: true, at: (s) => (s ? 0.66 : 0.4) },
  fuel: { name: 'FUEL', marks: ['E', '½', 'F'], red: 0, low: 0.12, live: true, at: (s) => (s ? 0.3 + 0.6 * s.nitro : 0.7) }, // it is the nitro that runs out in this game
  clock: { name: '', clock: true, at: () => 0 },
};
function small(g, k, v, c) {
  const x = 64, y = 64, r = 62, a0 = PI * 0.78, sweep = PI * 1.44, ink = css(c.ink), acc = css(c.acc), say = (t, px, py, size, col = ink) => { g.font = `700 ${size}px Outfit, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, px, py); };
  const line = (a, r0, r1, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); g.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); g.stroke(); };
  const arc = (r1, w, a, b, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, r1, a, b); g.stroke(); };
  g.fillStyle = '#05060a'; g.fillRect(0, 0, 128, 128); g.fillStyle = css(c.face); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.lineCap = 'butt';
  if (k.clock) {
    for (let i = 0; i < 60; i++) line((i / 60) * TAU, r * (i % 5 ? 0.88 : 0.78), r * 0.93, i % 5 ? 1 : 3, ink);
    g.lineCap = 'round'; line((9 + 41 / 60) / 12 * TAU - PI / 2, -6, r * 0.48, 5, ink); line(41 / 60 * TAU - PI / 2, -8, r * 0.74, 3.4, ink); g.lineCap = 'butt';
  } else {
    if (k.red) arc(r * 0.87, 6, a0 + sweep * k.red, a0 + sweep, acc); if (k.low) arc(r * 0.87, 6, a0, a0 + sweep * k.low, acc);
    const n = (k.marks.length - 1) * 5;
    for (let i = 0; i <= n; i++) line(a0 + sweep * i / n, r * (i % 5 ? 0.82 : 0.72), r * 0.92, i % 5 ? 1.2 : 3, ink);
    k.marks.forEach((m, i) => { const a = a0 + sweep * i / (k.marks.length - 1); say(m, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, 15); });
    say(k.name, x, y + r * 0.62, 12); g.lineCap = 'round'; line(a0 + sweep * clamp(v), -9, r * 0.8, 3.6, acc); g.lineCap = 'butt';
  }
  g.fillStyle = '#14161b'; g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill(); g.fillStyle = '#8d929c'; g.beginPath(); g.arc(x, y, 3.4, 0, TAU); g.fill();
}
