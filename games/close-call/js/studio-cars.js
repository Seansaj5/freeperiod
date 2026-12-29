// The cars modelled in Blender and packed by art/car.py: which of their files are fetched, how long they are kept, and the outside in
// the shape buildCar expects (the cabin is in studio-cabin.js). Everything that differs between the cars - wheels, pipes, lamps, dials,
// screens, stick - is written at the front of each file by art/car.py, so shape and numbers always belong together.
//
// A car has three files: light (level 0: slow computers, other players), driving (1), best (2, the two top settings). It is used once
// cars.js says studio: '<id>'. To see one before that, on this computer only: ?studio=marlin,rs3 or ?studio=all.
//
// The Solstice R and the R8 came first and have their own loader (studio.js). The functions here serve both kinds.
import * as THREE from 'three';
import { carById } from './cars.js';
import { PACKED } from './studio-files.js';
import { apart, lump, merge, NAMES, Parts, STILL, studioBest as oldBest, studioCar as oldCar, studioFetchBest as oldFetchBest, studioLoad as oldLoad, studioReady as oldReady } from './studio.js';

const FILES = ['light.bin.gz', 'bin.gz', 'best.bin.gz'];
const IDLE = 45, STOP = 2; // seconds a version nobody shows is kept, and until its download is given up
const ROOM = 120e6; // bytes of such versions kept at most
let rays = false; // ray tracing draws the light version of your own car: it has room for 130,000 triangles

/** One version of one car. users: how many cars on screen show it. */
class Version {
  constructor(id, level) { this.id = id; this.level = level; this.users = 0; this.since = 0; this.clear(); }
  clear() { this.parts = this.list = this.asked = this.job = this.outside = this.light = null; this.bytes = 0; }
  get ready() { return !!(this.parts || this.list); }
  load() {
    if (this.ready) return Promise.resolve(true);
    if (this.asked) return this.asked;
    const mark = PACKED[this.id]?.[this.level]; if (!mark || typeof fetch !== 'function' || typeof DecompressionStream !== 'function') return Promise.resolve(false);
    const best = this.level === 2, parts = new Parts(), list = [], job = this.job = {}, url = new URL(`../art/cars/${this.id}.${FILES[this.level]}?v=${mark}`, import.meta.url);
    let bytes = 0; this.since = performance.now();
    const each = (level, m) => { for (const a of [m.position, m.normal, m.color, m.data, m.uv, m.index]) bytes += a?.byteLength ?? 0; if (best) list.push(lump(m)); else parts.put(level, m); };
    return this.asked = apart(url, best ? { lumps: [2], options: { priority: 'low' } } : { whole: [this.level] }, each, job).then(({ car, mirror }) => { this.put(best ? list : Object.assign(parts, { car, mirror }), bytes); return true; })
      .catch((e) => { if (this.job === job) this.asked = this.job = null; if (!job.stopped) console.warn(`Using the lighter ${this.id}.`, e); return false; });
  }
  put(what, bytes) { if (this.level === 2) this.list = what; else this.parts = what; this.bytes = bytes; this.job = null; this.since = performance.now(); later(); }
  /** Nobody shows it: hand everything back. */
  free() {
    if (this.parts) for (const g of this.parts.made.values()) g.dispose();
    if (this.list) for (const l of this.list) l.geometry.dispose();
    if (this.outside) for (const g of this.outside.extra) g.dispose();
    this.light?.(); this.clear();
  }
}
const versions = new Map();
const version = (id, level) => { const k = id + level; let v = versions.get(k); if (!v) versions.set(k, v = new Version(id, level)); return v; };

let timer = 0;
const later = () => { if (!timer && typeof window !== 'undefined') timer = setTimeout(sweep, STOP * 1000); };
/** Give up downloads nobody waits for any more, and free what has not been on screen for a while, the longest unused first. */
function sweep() {
  timer = 0; const now = performance.now(), idle = []; let waiting = false;
  for (const v of versions.values()) {
    if (wanted(v) || !(v.ready || v.job)) continue;
    const s = (now - v.since) / 1000;
    if (v.ready) idle.push(v); else if (v.level === 2 && s > STOP * 0.9) { v.job.stop(); v.job = v.asked = null; } else waiting = true;
  }
  let sum = idle.reduce((n, v) => n + v.bytes, 0);
  for (const v of idle.sort((a, b) => a.since - b.since)) if (sum > ROOM || now - v.since > IDLE * 1000) { sum -= v.bytes; v.free(); } else waiting = true;
  if (waiting) later();
}
/** The finest version lives as long as the driving version beside it is shown. */
const wanted = (v) => v.users > 0 || (v.level === 2 && version(v.id, 1).users > 0);

/** Says that a car on screen uses a version; returns what to call when it no longer does. */
function hold(id, level) {
  const all = [version(id, level), ...(level === 1 ? [version(id, 2)] : [])]; all[0].users++; let held = true;
  return () => { if (!held) return; held = false; all[0].users--; for (const v of all) v.since = performance.now(); later(); };
}
export const studioHold = (id, detail = true) => (isPacked(id) ? hold(id, detail ? 1 : 0) : null);

/** Is it one of the cars this file is about? */
export const isPacked = (id) => !!id && Object.hasOwn(PACKED, id);
const needs = (detail) => (!detail ? [0] : rays ? [1, 0] : [1]);

// ---- the same questions as in studio.js, for every car from Blender. detail: the version for driving, not the light one

export const studioReady = (id, detail = true) => (isPacked(id) ? needs(detail).every((l) => version(id, l).ready) : oldReady(id));
/** Ask for a car's model. Resolves to true once it can be used. withRays: your own car will be ray traced. */
export function studioLoad(id, detail = true, withRays = false) {
  if (!isPacked(id)) return oldLoad(id, detail);
  if (withRays) rays = true;
  return Promise.all(needs(detail).map((l) => version(id, l).load())).then((all) => all.every(Boolean));
}
export const studioBest = (id) => (isPacked(id) ? version(id, 2).list : oldBest(id));
/** The finest version, for a car that is on screen. */
export function studioFetchBest(id) { return !isPacked(id) ? oldFetchBest(id) : wanted(version(id, 2)) ? version(id, 2).load() : Promise.resolve(false); }
/** The meshes of one version (Parts in studio.js), with what the game must know: car, mirror. */
export const studioParts = (id, detail = true) => version(id, detail ? 1 : 0).parts;
export const studioCar = (b, detail, flareQuads) => (isPacked(b.studio) ? outside(b, detail, flareQuads) : oldCar(b, detail, flareQuads));
/** Use these (unpacked) bytes for a version of a car. */
export function studioPut(id, level, bytes) { version(id, level).put(Parts.from(bytes), bytes.length); return studioParts(id, level === 1); }
/** What is in memory: { 'marlin1': { users, bytes } }. For tests and window.__cc. */
export const studioState = () => Object.fromEntries([...versions].filter(([, v]) => v.ready || v.job).map(([k, v]) => [k, { users: v.users, bytes: v.bytes, loading: !!v.job }]));

// ---- the outside

const both = (list) => list.flatMap((p) => (Math.abs(p[0]) < 0.02 ? [p] : [-1, 1].map((s) => [s * p[0], ...p.slice(1)])));

/** The outside of a packed car, in the shape buildCar expects (see playerGeometry in coachwork.js). Made once for each version. */
function outside(b, detail, flareQuads) {
  const V = version(b.studio, detail ? 1 : 0); if (V.outside) return V.outside.car;
  const M = V.parts, q = detail ? 'high' : 'low', E = M.car, extra = [];
  const some = (group) => NAMES.map((s) => M.mesh(q, group, s));
  const own = (list) => { const g = merge(list) ?? null; if (g && !list.includes(g)) extra.push(g); return g; };
  const wheel = (end) => {
    // near, far: lettering for a wheel on the left, and for one on the right, which is mirrored. Some of it turns with the tyre
    const lettered = (group, letters, names) => names.map((s) => own([M.mesh(q, end + group, s), M.mesh(q, end + letters, s)]));
    return { parts: lettered('turn', 'turnnear', NAMES), partsFar: lettered('turn', 'turnfar', NAMES), stand: lettered('still', 'near', STILL), standFar: lettered('still', 'far', STILL) };
  };
  const glow = (list, dir, hex) => { // one soft light for each lamp
    const quads = both(list ?? []).map(([x, y, z]) => flareQuads(dir, [x], y, list.length > 1 ? 0.27 : 0.36, hex, Math.abs(z) - 0.02)), g = new THREE.BufferGeometry();
    for (const [k, size] of [['position', 3], ['uv', 2], ['color', 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(quads.flatMap((f) => [...f.attributes[k].array]), size));
    extra.push(g); return g;
  };
  const empty = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([], 3)); extra.push(g); return g; }; // a car that is not finished
  const car = {
    parts: some('car'), windows: M.mesh(q, 'car', 'glass') ?? empty(), lens: M.mesh(q, 'car', 'lens'), head: M.mesh(q, 'car', 'head') ?? empty(), tail: M.mesh(q, 'car', 'tail') ?? empty(),
    headGlow: glow(E.headglow, 1, 0xcce5ff), tailGlow: glow(E.tailglow, -1, 0xff1b25), lensTint: E.lens,
    wheel: { ...wheel('f'), rear: wheel('r'), r: E.wr, at: E.at.flatMap(([x, z], i) => [-1, 1].map((s) => [s * x, E.wr, z, !!i])) },
    exhausts: both(E.exhausts), hl: b.L / 2, hw: b.W / 2, roofH: b.cab.h,
  };
  V.outside = { car, extra };
  if (detail && version(b.studio, 0).ready) { // what ray tracing uses instead (rt/scene.js)
    const low = outside(b, false, flareQuads), all = (c) => [...c.parts, c.head, c.tail, ...[c.wheel, c.wheel.rear].flatMap((w) => [...w.parts, ...w.partsFar, ...w.stand, ...w.standFar])], L = all(low);
    all(car).forEach((g, i) => { if (g && L[i]) g.userData.light = L[i]; }); V.light = hold(b.studio, 0);
  }
  return car;
}

// ---- the switch for testing, ignored on the real site
if (typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  const ask = new URLSearchParams(location.search).get('studio');
  for (const id of ask === 'all' ? Object.keys(PACKED) : (ask ?? '').split(',')) if (isPacked(id) && carById(id).id === id) carById(id).body.studio = id;
}
