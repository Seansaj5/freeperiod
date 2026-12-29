// What the instruments of a car modelled after a real one are made of. js/dials/CAR.js describes them (see the note at the foot of this file):
// a picture for everything that stands still or is a screen, real needles that turn over it in every frame, more screens, and whatever else moves.
import * as THREE from 'three';

const PI = Math.PI, TAU = PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const css = (n) => (typeof n === 'string' ? n : '#' + n.toString(16).padStart(6, '0'));

// ---- readings. s is what cockpit.js knows: rpm, red, gear ('N' '1' ...), speed (in the player's unit), unit ('KM/H' 'MPH'), max (what the scale must reach), nitro 0..1, boost (nitro on),
// load 0..1 (throttle), brake, steer, gx, gz (sideways and forward force), manual, limiter, sport, dark 0..1 (night), t (seconds), dist (metres driven)
/** The scale of a speedometer that reaches far enough for this car: { top, step, n } in the player's unit. most: the largest number of labels. */
export function speedScale(s, most = 9, steps = [10, 20, 30, 40, 50]) {
  const step = steps.find((k) => Math.ceil(s.max / k) <= most) ?? steps.at(-1), n = Math.ceil(s.max / step); return { step, n, top: n * step };
}
/** Plausible readings of the other gauges, 0..1 of a usual scale or in real units. They follow the engine. */
export const reading = {
  turbo: (s) => clamp((s.load ? clamp((s.rpm / s.red) * 1.5 - 0.35) : 0) * 0.86 + (s.boost ? 0.14 : 0)),  // 0: no pressure, 1: all of it
  oilPressure: (s) => clamp(0.24 + 0.56 * clamp(s.rpm / s.red)), // 0..1
  oilTemp: (s) => 92 + 14 * clamp(s.rpm / s.red), water: (s) => 86 + 5 * clamp(s.rpm / s.red), // degrees C
  volts: (s) => 13.4 + 0.6 * clamp(s.rpm / s.red * 2), fuel: (s) => clamp(0.08 + 0.92 * s.nitro), // the nitro is what runs out in this game
  power: (s) => (s.brake ? -0.55 : s.load ? clamp(0.18 + 0.82 * (s.speed / s.max) + (s.boost ? 0.2 : 0)) * s.load : -0.12 * clamp(s.speed / 40)), // electric: -1..1
  exhaust: (s) => 380 + 470 * clamp(s.rpm / s.red) * (0.4 + 0.6 * (s.load || 0)), // degrees C
};
export const clock = () => { const d = new Date(); return { h: d.getHours(), m: d.getMinutes(), s: d.getSeconds() + d.getMilliseconds() / 1000, text: `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}` }; };

// ---- drawing. Angles as on a canvas: radians, clockwise, 0 = to the right, y down. a(v) = a0 + v * sweep
export const font = (px, w = 700, f = 'Outfit') => `${w} ${px}px ${f}, system-ui, sans-serif`;
export function text(g, t, x, y, px, col, { w = 700, f = 'Outfit', align = 'center', base = 'middle', turn = 0, wide = 1, lean = 0 } = {}) {
  g.save(); g.translate(x, y); if (turn) g.rotate(turn); if (wide !== 1 || lean) g.transform(wide, 0, -lean, 1, 0, 0);
  g.font = font(px, w, f); g.textAlign = align; g.textBaseline = base; g.fillStyle = css(col); g.fillText(t, 0, 0); g.restore();
}
export const arc = (g, x, y, r, w, a, b, col) => { g.strokeStyle = css(col); g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
export const circle = (g, x, y, r, col) => { g.fillStyle = css(col); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
/** Marks round a dial. from, to: radii. count marks over the sweep; skip(i): leave some out. */
export function marks(g, x, y, { a0, sweep, count, from, to, w = 2, col = '#fff', skip = null }) {
  g.strokeStyle = css(col); g.lineWidth = w; g.beginPath();
  for (let i = 0; i <= count; i++) if (!skip?.(i)) { const a = a0 + sweep * i / count, c = Math.cos(a), s = Math.sin(a); g.moveTo(x + c * from, y + s * from); g.lineTo(x + c * to, y + s * to); }
  g.stroke();
}
/** Figures round a dial. list: what to write, evenly spread over the sweep. radial: figures turn with the scale. */
export function figures(g, x, y, r, list, { a0, sweep, px, col = '#fff', radial = false, ...how }) {
  list.forEach((t, i) => { if (t === '' || t == null) return; const a = a0 + sweep * i / (list.length - 1); text(g, String(t), x + Math.cos(a) * r, y + Math.sin(a) * r, px, col, { turn: radial ? a + PI / 2 : 0, ...how }); });
}

// ---- glass with a picture
export function picture(w, h, fine, hi) {
  const canvas = document.createElement('canvas'); canvas.width = Math.round(w * fine); canvas.height = Math.round(h * fine);
  const tex = new THREE.CanvasTexture(canvas), g = canvas.getContext('2d'); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = hi ? 8 : 4; g.scale(canvas.width / w, canvas.height / h);
  return { g, tex, w, h };
}
/** at: { at, size, rake, yaw, round, crop: [left, bottom, right, top] as shares of the picture }. The plane's own axes: x to the driver's right, y up, z towards the driver. */
export function pane(at, material) {
  const g = at.round ? new THREE.CircleGeometry(0.5, 64) : new THREE.PlaneGeometry(1, 1), m = new THREE.Mesh(g, material); g.scale(at.size[0], at.size[1], 1);
  if (at.crop) { const [l, b, r, t] = at.crop, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, l + uv.getX(i) * (r - l), b + uv.getY(i) * (t - b)); }
  m.rotation.set(-(at.rake ?? 0), PI + (at.yaw ?? 0), 0, 'YXZ'); m.position.set(...at.at); m.translateZ(0.0012); return m;
}

// ---- a needle: a thin raised blade pointing along +x, its hub, and a soft shadow on the dial
function blade(len, tail, w, tip, high, taper = 1) { // taper: where along its length it starts to narrow
  const s = new THREE.Shape(); s.moveTo(-tail, -w * 0.5); s.lineTo(len * (1 - taper), -w * 0.5); s.lineTo(len, -tip * 0.5); s.lineTo(len, tip * 0.5); s.lineTo(len * (1 - taper), w * 0.5); s.lineTo(-tail, w * 0.5); s.closePath();
  return high ? new THREE.ExtrudeGeometry(s, { depth: high, bevelEnabled: false }) : new THREE.ShapeGeometry(s);
}
const paintAll = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
/**
 * n: { x, y (middle, in the picture's pixels), len, tail = len * .16, w = len * .045, tip = w * .35, taper = 1, col, dim = 0 (how much darker by day), hub (radius, 0 = none), hubCol, cap (colour of a smaller disc on it),
 *      lift = 0 (metres above the glass, for a dial with depth), from (needle starts this far from the middle: a stub behind a ring), lag = .05 (seconds it takes to follow), at(s): the angle }
 */
function needle(n, k, mats, hi) {
  const turn = new THREE.Group(), own = (m) => { m.userData.own = true; m.frustumCulled = false; return m; }, w = n.w ?? n.len * 0.045, tip = n.tip ?? w * 0.35, z = 0.0009 + (n.lift ?? 0);
  const shape = (high) => { const g = blade((n.len - (n.from ?? 0)) * k, (n.from ? 0 : n.tail ?? n.len * 0.16) * k, w * k, tip * k, high, n.taper ?? 1); if (n.from) g.translate(n.from * k, 0, 0); return g; };
  const m = own(new THREE.Mesh(shape(hi ? 0.0006 : 0), new THREE.MeshBasicMaterial({ color: n.col ?? 0xff4a1c }))); m.position.z = z; turn.add(m);
  let shade = null; if (hi) { shade = own(new THREE.Mesh(shape(0), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }))); shade.position.z = 0.0003; }
  if (n.hub) for (const [r, h, c] of [[n.hub, 0.0016, n.hubCol ?? 0x121317], ...(n.cap ? [[n.hub * 0.55, 0.0022, n.cap]] : [])]) { const g = new THREE.CylinderGeometry(r * k * 0.93, r * k, h, hi ? 40 : 18); g.rotateX(PI / 2); g.translate(0, 0, z + h / 2 + 0.0002); const d = new THREE.Mesh(paintAll(g, c), mats.trim); d.frustumCulled = false; turn.add(d); }
  let a = null;
  return { turn, shade, tick(s, dt) { const to = n.at(s); if (!Number.isFinite(to)) return; a = a === null ? to : a + (to - a) * (1 - Math.exp(-dt / (n.lag ?? 0.05))); turn.rotation.z = -a; if (shade) shade.rotation.z = -a; } };
}

/**
 * Puts a car's instruments into its cabin. M: what js/dials/CAR.js exports; planes: where the picture of the dials hangs (one, or several with a crop each); screens: [{ show, at, size, rake, yaw }].
 * Returns what cockpit.js wants of a cabin: { cluster, telemetry, live }.
 */
export function mount(M, { planes, screens = [], group, mats, hi, R, mirror = null, spin = null, parts = null }) {
  const [W, H] = M.px, main = picture(W, H, hi ? M.fine ?? 1.5 : M.low ?? 0.75, hi), needles = [], add = (m, own = true) => { m.userData.own = own; m.frustumCulled = false; group.add(m); return m; };
  const lit = () => new THREE.MeshBasicMaterial({ color: new THREE.Color(0.94, 0.94, 0.94) }), dials = lit(); dials.map = main.tex;
  planes.forEach((p, i) => {
    const m = add(pane(p, i ? Object.assign(lit(), { map: main.tex }) : dials)), [l, b, r, t] = p.crop ?? [0, 0, 1, 1], k = p.size[1] / ((t - b) * H);
    for (const n of M.needles ?? []) { const u = n.x / W, v = 1 - n.y / H; if (u < l || u > r || v < b || v > t) continue; const q = needle(n, k, mats, hi), x = ((u - l) / (r - l) - 0.5) * p.size[0], y = ((v - b) / (t - b) - 0.5) * p.size[1]; q.turn.position.set(x, y, 0); m.add(q.turn); if (q.shade) { q.shade.position.set(x + 0.0006, y - 0.0009, 0.0003); m.add(q.shade); } needles.push(q); }
  });
  let was = null; const draw = (s) => { const key = M.key?.(s) ?? null; if (key !== null && key === was) return; was = key; main.g.save(); M.face(main.g, W, H, s, { R, hi }); main.g.restore(); main.tex.needsUpdate = true; };
  const shows = []; let turn = 0;
  for (const at of screens) {
    const S = M.screens?.[at.show]; if (!S) { console.warn(`dials: no picture called ${at.show}`); continue; }
    const p = picture(...S.px, hi ? S.fine ?? 1.5 : 1, hi), mat = lit(); mat.map = p.tex; add(pane(at, mat)); let last = null;
    const paint = (s) => { const key = S.key?.(s) ?? null; if (key !== null && key === last) return false; last = key; p.g.save(); S.draw(p.g, p.w, p.h, s, { R, hi }); p.g.restore(); p.tex.needsUpdate = true; return true; };
    shows.push({ paint, still: !!S.still, done: false });
  }
  const telemetry = shows.length ? (s) => { const all = shows.filter((q) => !q.done); if (!turn) { for (const q of all) q.paint(s); turn = 1; } else for (let i = 0; i < all.length; i++) { const q = all[turn++ % all.length]; if (q.paint(s)) { q.done = q.still; break; } } } : null; // the first time all of them, then one at a time: the next that has changed
  /** The view behind on a flat screen. side: 1 left, -1 right, 0 what the inner mirror shows. */
  const rear = (at, side = 0) => { if (!mirror) return null; const m = add(pane({ ...at, crop: null }, mirror), false), uv = m.geometry.attributes.uv, u0 = side ? 0.5 - side * 0.304 : 0.5, wide = side ? 0.178 : 0.39; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (uv.getX(i) - 0.5) * 2 * wide, 0.51 + (uv.getY(i) - 0.5) * 0.7); return m; };
  const more = M.extra?.({ THREE, group, mats, hi, R, spin, parts, planes, screens, add, pane, picture: (w, h, fine = hi ? 1.5 : 1) => picture(w, h, fine, hi), rear, glow: lit }) ?? null;
  return { cluster: { draw }, telemetry, paced: true, slow: !M.key, live: (s, dt) => { for (const n of needles) n.tick(s, dt); more?.tick?.(s, dt); } };
}

/* js/dials/CAR.js:
export default {
  px: [W, H],                       // the picture's own pixels; the same shape as the glass (dials.size in GAME of art/cars/CAR/dash.py)
  key: (s) => `${s.unit}|${s.max}|${s.gear}`, // draw the picture again only when this changes. Leave out: every fourth frame (a screen)
  face(g, W, H, s, { R, hi }) {},  // draws everything but the needles; fill the whole picture first
  needles: [{ x, y, len, col, hub, at: (s) => a0 + sweep * value }], // real ones, moved in every frame; angles as on a canvas
  screens: { mfd: { px: [w, h], draw(g, W, H, s) {}, key, still } }, // for GAME.screens with show='mfd'. still: drawn once
  extra(c) { return { tick(s, dt) {} }; },       // anything else that moves or lights up; c.add(mesh) puts it into the car
};
*/
