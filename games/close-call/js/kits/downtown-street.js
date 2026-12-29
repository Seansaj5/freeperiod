// Street level in downtown: what stands on the pavement and what fills the open ground beside the road. A scene is a piece of
// ground from Blender (art/city_downtown_lots.py) with the people, cars, plants and furniture everybody shares set out on it, all put
// into one model, so a whole terrace costs one draw call. x runs along the road, +z faces it, the ground is y = 0.
import { stays } from '../crowd-plan.js';
import * as THREE from 'three';
import { has, model } from '../assets.js';
import { Pile } from './downtown-mass.js';

const PI = Math.PI, SHIRTS = [0xf2efe8, 0xd9695a, 0x3f8f98, 0xe0b04a, 0x7a9ac4, 0x2f3b52, 0xe9a0b0, 0x7fa06a, 0xc9b8a0];
const PAINT = [0xe9e7e2, 0x24272c, 0xa9adb0, 0x9c2f28, 0x2f5a86, 0xc9b48a, 0x3f6f5c, 0x8a8f96, 0xd8d4cc];
const BLOOM = [0xe0457b, 0xf2b23a, 0xffffff, 0xc04fc0, 0xe8643c], CLOTH = [0xd9d2c2, 0xc9573f, 0x2f7f86, 0xe0b04a, 0x33567f];
const of = (list, k) => list[((k % list.length) + list.length) % list.length];
const street = new Set(['bench', 'bin', 'hydrant', 'meter', 'newsbox', 'mailbox', 'bus_stop', 'bollard', 'bike_rack', 'bike', 'scooter', 'cafe_set', 'umbrella', 'dumpster', 'crate', 'barrier', 'fence', 'pole', 'lamp_deco', 'transformer', 'billboard_frame']);

// [name, x, z, turn, scale, tint, height]
const man = (k, x, z, turn = 0, y = 0.08) => ['person_' + k, x, z, turn, 1, of(SHIRTS, Math.round(x * 7 + z * 3 + k.charCodeAt(0))), y];
const car = (k, x, z, turn = 0, y = 0.08) => ['parked_' + k, x, z, turn, 1, of(PAINT, Math.round(x * 5 + z * 3)), y];
const put = (name, x, z, turn = 0, scale = 1, tint = 0xffffff, y = 0.08) => [name, x, z, turn, scale, tint, y];
const bloom = (name, x, z, k = 0, scale = 1, turn = 0, y = 0.08) => [name, x, z, turn, scale, of(BLOOM, k), y];
const line = (n, x0, x1, make) => Array.from({ length: n }, (_, i) => make(n > 1 ? x0 + ((x1 - x0) * i) / (n - 1) : x0, i));
const rowOf = (name, x0, x1, z) => line(Math.max(1, Math.round((x1 - x0) / 2)), x0 + 1, x1 - 1, (x) => put(name, x, z));

/** base: the ground. parts: things put into the model. trees: [kind, x, z, scale], drawn by pools of their own. per: most copies in 160 m. close: a scene right beside the kerb, where people are drawn in full. */
export const SCENES = {
  // --- along the pavement, middle 5.7 m from the kerb
  cafe: { base: 'cafe_deck', close: true, parts: [put('cafe_set', -4.7, -0.1), put('cafe_set', -1.0, -0.4, 0.3), put('cafe_set', 2.5, 0.1, -0.2), put('cafe_set', 5.1, -0.5, 0.2), put('umbrella', -4.7, -0.1, 0.4, 1, CLOTH[1], 0.1), put('umbrella', 2.6, 0.1, 0.2, 1, CLOTH[0], 0.1), man('g', -4.1, -0.1, -PI / 2, 0.1), man('b', -1.1, -2.6, 0.4, 0), man('c', 0.2, -2.7, -1.2, 0), man('a', 5.4, -3.6, -PI / 2, 0)] },
  stop: { close: true, parts: [put('bus_stop', 0, 0.4, 0, 1, 0xffffff, 0), put('bin', 3.6, 0.6, 0, 1, 0xffffff, 0), put('newsbox', -4.2, 1.2, 0, 1, 0xc9483a, 0), put('newsbox', -4.8, 1.2, 0, 1, 0x2f6f9f, 0), man('d', 2.6, 1.6, 0.2, 0), man('c', -2.6, 1.7, 1.2, 0), man('l', 6.6, -3.4, -PI / 2, 0)] },
  rest: { close: true, parts: [put('bench', -3, 0.6, 0, 1, 0xffffff, 0), put('bench', 3, 0.6, 0, 1, 0xffffff, 0), man('h', -3.2, 0.55, 0, 0), put('planter', -5.6, 0.4, 0, 1, 0xffffff, 0), put('planter', 0, 0.4, 0, 1, 0xffffff, 0), put('planter', 5.6, 0.4, 0, 1, 0xffffff, 0), put('bin', 1.6, 0.8, 0, 1, 0xffffff, 0), man('a', 2.4, -3.4, PI / 2, 0), man('b', -6.4, -2.6, 0.9, 0)] },
  stroll: { close: true, parts: [man('a', -4, -2.6, PI / 2, 0), man('f', 5.4, -1.2, -PI / 2, 0), man('l', 0.8, -3.6, PI / 2, 0), man('d', -6.4, 1.2, 0.6, 0), put('hydrant', -2.6, 3.0, 0, 1, 0xffffff, 0), put('mailbox', 3.8, 2.6, 0, 1, 0xffffff, 0), put('bike_rack', 0, 2.2, 0, 1, 0xffffff, 0), put('bike', 0.4, 2.2, 0.1, 1, 0x2f7f86, 0)] },
  kiosk: { base: 'kiosk', close: true, parts: [man('c', -0.7, 2.3, PI - 0.3, 0), man('b', 2.8, 1.2, -1.2, 0), put('newsbox', -2.6, 0.9, 0, 1, 0xd9a53a, 0), put('bench', 5, 0.2, 0, 1, 0xffffff, 0), man('g', 5.2, 0.2, 0, 0), put('planter', -5, 0.2, 0, 1, 0xffffff, 0), put('scooter', -3.8, 1.8, 0.5, 1, 0x4fb0a8, 0)] },
  bikes: { close: true, parts: [...line(3, -3, 3, (x) => put('bike_rack', x, 0.6, 0, 1, 0xffffff, 0)), put('bike', -2.8, 0.6, 0, 1, 0xc9483a, 0), put('bike', 0.3, 0.6, PI, 1, 0x2f6f9f, 0), put('bike', 3.3, 0.6, 0.05, 1, 0xe0b04a, 0), put('scooter', 5.6, 0.8, 0.3, 1, 0x4fb0a8, 0), put('scooter', 6.3, 0.8, 0.35, 1, 0x4fb0a8, 0), man('k', -4.8, -2.9, PI / 2, 0), man('d', -5.6, 1.5, 0.6, 0)] },
  green: { close: true, parts: [...line(5, -4.4, 4.4, (x, i) => (i % 2 ? put('planter', x, 0.4, 0, 1, 0xffffff, 0) : bloom('flowerbed', x, 0.4, i, 1, 0, 0.02))), put('lamp_deco', -6, 0.6, 0, 1, 0xffffff, 0), put('lamp_deco', 6, 0.6, 0, 1, 0xffffff, 0), man('a', -1.6, -3.2, -PI / 2, 0), man('b', 0.2, -2.2, 0.3, 0)] },
  sign: { base: 'totem', close: true, parts: [bloom('flowerbed', -2.6, 0.2, 1, 1, 0, 0.02), bloom('flowerbed', 2.6, 0.2, 3, 1, 0, 0.02), put('meter', -5, 2.6, 0, 1, 0xffffff, 0), put('meter', 5, 2.6, 0, 1, 0xffffff, 0), put('newsbox', 5.4, 0.2, 0, 1, 0x3f7f5a, 0), man('d', -4.4, -1.8, 2.2, 0)] },
  works: { close: true, parts: [...line(4, -4.8, 4.8, (x) => put('barrier', x, 1.9, 0, 1, 0xffffff, 0)), put('crate', -3.4, 0.2, 0.2, 1, 0xffffff, 0), put('crate', -2.4, 0.1, 0, 1, 0xffffff, 0), put('crate', -2.9, 0.15, 0.4, 1, 0xffffff, 0.32), put('transformer', 2.6, -0.2, 0, 1, 0xffffff, 0), man('c', 0.4, 0.6, -0.8, 0)] },
  fig: { close: true, parts: [put('bench', -3.2, 1.6, 0, 1, 0xffffff, 0), man('h', -3.4, 1.55, 0, 0), ...line(4, 2.2, 6.2, (x, i) => put(i % 2 ? 'fern' : 'philodendron', x, 0.6, i, 1, 0xffffff, 0)), man('f', -6, -2.8, PI / 2, 0)], trees: [['banyan', 0.6, -0.4, 0.62]] },

  // --- open ground, 21 x 20 m
  garden: { base: 'garden', parts: [...[[-3.4, 3.4, -0.8], [3.4, 3.4, 0.8], [3.4, -3.4, 2.3], [-3.4, -3.4, -2.3]].map(([x, z, r]) => put('bench', x, z, r + PI, 1, 0xffffff, 0.12)), ...line(3, -9, -5, (x, i) => bloom('flowerbed', x, 8.6, i)), ...line(3, 5, 9, (x, i) => bloom('flowerbed', x, 8.6, i + 1)), bloom('hibiscus', -8.6, 3, 0), bloom('bush_flower', 8.4, 3.4, 2), bloom('bush_flower', -8.8, -3.8, 4), put('croton', 8.6, -4), man('g', -3.45, 3.35, PI - 0.8, 0.12), man('b', 1.4, 6.4, 2.6, 0.12), man('l', -0.6, -5.8, 0.2, 0.12), put('lamp_deco', -1.9, 8), put('lamp_deco', 1.9, -8)], trees: [['oak', -7, -6.4, 0.8], ['almond', 7, 6, 0.85], ['poinciana', 7.2, -6.6, 0.8]] },
  basin: { base: 'basin', parts: [put('bench', -5, 5.6, PI, 1), put('bench', 5, 5.6, PI, 1), put('bench', -5, -5.8), man('h', 5.2, 5.6, PI), man('c', -1.2, 6.8, 1.4), man('b', 0.2, 6.9, -1.5), ...line(2, -9, 9, (x, i) => bloom('flowerbed', x, 1.8, i, 1, PI / 2, 0.56)), put('planter', -9, 7.6), put('planter', 9, 7.6), put('lamp_deco', 0, -7)], trees: [['date_palm', -9, -2.6, 0.8], ['date_palm', 9, -2.6, 0.8], ['almond', -6, -8.2, 0.7], ['almond', 6, -8.2, 0.7]] },
  pavilion: { base: 'pavilion', parts: [put('cafe_set', -5.6, 1.6), put('cafe_set', -1.6, 2.2, 0.3), put('cafe_set', 2.6, 1.4, -0.2), put('cafe_set', 5.8, -1.4), man('g', -5.0, 1.6, -PI / 2), man('b', -1.6, -0.4, PI), man('c', 4.4, 3.4, 2), man('d', 7.8, 6, -2), ...line(4, -9, 9, (x) => put('planter', x, 8.4)), put('bin', 8.6, -4)], trees: [['poinciana', -8.6, -8, 0.7], ['almond', 8.6, -8.4, 0.75]] },
  court: { base: 'court', parts: [man('f', -3, 1.6, 1.2, 0.1), man('a', 2.4, -1.4, -2, 0.1), man('k', 6, 5, PI / 2, 0.1), man('c', -5.6, -2.6, 0.8, 0.1), put('bench', -4, 8.7, PI), put('bench', 4, 8.7, PI), put('bin', 0, 8.8)] },
  play: { base: 'play', parts: [put('bench', -6.4, 7.8, PI), put('bench', 0, 7.8, PI), man('h', -6.6, 7.8, PI), man('b', 1.4, 0.6, 1.2), man('d', 0.4, 6.4, 2.8), ...rowOf('hedge_low', -10, 10, 9.6)], trees: [['almond', -9, -7.6, 0.8], ['oak', 9, -8, 0.7]] },
  parking: { base: 'parking', parts: [car('a', -8.2, 7, PI), car('c', -5.4, 7.1), car('b', 0.1, 7, PI), car('g', 5.6, 7), car('d', 8.3, 7.1, PI), car('e', -8.2, -7), car('f', -2.7, -7, PI), car('h', 0.1, -7.1), car('i', 2.8, -7), car('a', 8.3, -7, PI), man('d', -1.2, 2.6, 1)] },
  sculpture: { base: 'sculpture', parts: [man('b', -2.6, 3.6, 2.7), man('c', -3.8, 3.4, 2.2), man('d', 3, -4, 0.4), put('planter', -9, 8), put('planter', 9, -8), bloom('flowerbed', 0, -8.8, 1), bloom('flowerbed', -2, -8.8, 0), bloom('flowerbed', 2, -8.8, 3)], trees: [['date_palm', -8.6, -7.6, 0.8], ['almond', 8.6, 8, 0.7]] },
  trucks: { base: 'trucks', parts: [man('b', -5.6, -2.7, PI), man('d', -4.6, -2.0, PI - 0.4), man('c', 4.2, -3.2, PI), man('a', 1.6, 0, 2.2), man('g', -6.4, 0.95, 0), man('h', 3.6, 5.7, 0), man('g', -4, 6.95, PI), put('bin', 0, -4.4), put('bin', 9.2, 3), put('crate', -9, -5.4, 0.3)] },
  bar: { base: 'conbar', parts: [man('b', -5, -2.4, PI), man('c', -2.4, -2.2, PI - 0.5), man('d', 3.2, 2.5, -2), man('a', -7.8, 5, 1.4), man('b', 1.2, 6.4, 1.2), put('planter', -9.4, 9), put('planter', 9.4, 9), put('planter', 6.8, -1.8)] },
  yard: { base: 'yard', parts: [put('dumpster', 1.4, -8.2), put('crate', 3, -7.2), put('crate', 3.6, -7.3), ...line(9, -9.4, 9, (x, i) => put('grass_tuft', x, i % 2 ? 9 : -9, i, 1 + (i % 3) * 0.3)), put('pole', -10.1, 8.6, PI / 2)] },
  walls: { base: 'paintwalls', parts: [man('b', -4.4, 3.4, PI), man('d', 4.6, 2.6, PI + 0.3), man('c', 1, 6.8, 0.4), man('g', -6, 7.62, PI), ...line(3, -9, 9, (x, i) => bloom('bush_flower', x, -6 - (i % 2), i)), put('agave', -9.6, 3), put('agave', 9.6, 3.2)], trees: [['almond', 0, -8, 0.85]] },
  fuel: { base: 'fuel', parts: [car('c', -7.2, 3.6), car('h', 0.8, 4.2, PI), car('g', 4.2, 3.0), man('d', -6, 5.6, 1), put('bin', -9.2, -1.6), put('dumpster', 9.2, -8.6, PI / 2), ...rowOf('hedge_low', 5, 9, 9.8)] },
  motel: { base: 'motel', per: 2, parts: [car('b', 11.8, 3.4), car('i', 14.5, 3.4), car('d', -10.4, -1.2, PI / 2), man('i', -4.6, 2.4, 0, 0.42), man('b', 6.9, 5.4, -2, 0.1), ...line(3, -9, -3, (x, i) => bloom('flowerbed', x, 9.4, i)), put('croton', 15.2, 9), put('croton', 19.4, 9.2)], trees: [['coconut', -7.6, 7.4, 0.9], ['coconut', 9.4, -0.6, 0.85], ['coconut', 10, 8.6, 1]] },
  grove: { parts: [...line(4, -8, 8, (x, i) => put(i % 2 ? 'croton' : 'philodendron', x, 7 - (i % 3), i, 1.1, 0xffffff, 0)), bloom('bush_flower', -3, -7.4, 0, 1.1, 0, 0), put('bush', 5.4, -7, 1, 1.2, 0xffffff, 0), ...line(6, -9, 9, (x, i) => put('grass_tuft', x, 9 - (i % 3) * 6, i, 1.5, 0xffffff, 0))], trees: [['oak', -5.4, -2, 1], ['almond', 5.8, -4.2, 0.95], ['poinciana', 3, 5, 0.9]] },
  oasis: { parts: [...line(5, -8, 8, (x, i) => put(['agave', 'philodendron', 'fern', 'croton', 'agave'][i], x, 4.4 + (i % 2) * 2.4, i, 1.3, 0xffffff, 0)), ...line(3, -5, 5, (x, i) => bloom('bush_flower', x, -5.6, i, 1.3, 0, 0)), ...line(6, -9, 9, (x, i) => put('grass_tuft', x, 8.6 - (i % 3) * 5, i, 1.6, 0xffffff, 0))], trees: [['coconut', -6, 0, 1], ['coconut', -3.4, 2.4, 0.85], ['date_palm', 5.4, 0.4, 0.95], ['sabal', 1.4, -3.4, 1.2]] },
  pond: { base: 'pond', parts: [...line(5, 0, 4, (k, i) => put('reeds', 8.6 * Math.cos(k * 1.25), 6.8 * Math.sin(k * 1.25), i, 1.1, 0xffffff, 0.1)), ...line(4, 0, 3, (k, i) => put('philodendron', 9.6 * Math.cos(k * 1.5 + 0.7), 7.8 * Math.sin(k * 1.5 + 0.7), i, 1.2, 0xffffff, 0.1))], trees: [['cypress', -8.6, -5.8, 0.75], ['sabal', 8.4, -6, 1.1], ['cypress', 7.6, 6.4, 0.6]] },
  rigs: { base: 'rigs', parts: [man('c', 0.2, 6.6, 0.8), put('barrier', -8, 9.4), put('barrier', 8, 9.4)] },
  cargo: { base: 'cargo', parts: [car('g', 1.6, 6.8, PI / 2), man('b', 5.4, 6.6, -1.6), put('barrier', 9, 9.4)] },
  house0: { base: 'house0', parts: [car('c', 7.2, 3.8, PI), ...rowOf('hedge', -10, -4, 9.4), bloom('hibiscus', -8.8, 5.2, 0), bloom('bush_flower', 2.8, 6.2, 1), put('mailbox', 5.2, 9.7)], trees: [['oak', -6.8, 7, 0.6], ['almond', 3, -8, 0.6]] },
  house1: { base: 'house1', parts: [car('h', 7.2, 5.4), ...rowOf('hedge_low', -10, -3, 9.5), bloom('bougainvillea', -8.6, 3.4, 0), put('croton', 3.4, 6), put('mailbox', 5.2, 9.7), put('bush', 9.6, -5)], trees: [['coconut', -7.4, 6.4, 0.9], ['poinciana', 7.4, -7, 0.6]] },
  house2: { base: 'house2', parts: [...line(3, -9, -4.6, (x, i) => bloom('flowerbed', x, 9.3, i)), bloom('hibiscus', 3.2, 6.6, 4), put('agave', -8.8, 5.4), man('b', -1.6, 6.8, 0.6), put('mailbox', 5.2, 9.7)], trees: [['sabal', -6.6, 6.8, 1.1], ['oak', -6, -8.4, 0.55]] },
  flats0: { base: 'flats0', parts: [car('a', -7.6, 7.1, PI), car('d', -4.9, 7.2), car('i', 0.5, 7.1), car('b', 5.9, 7.1, PI), put('dumpster', 9.2, -7, PI / 2)], trees: [['coconut', 9.6, 3, 0.95]] },
  flats1: { base: 'flats1', parts: [car('f', -7, 8, PI / 2), car('g', 6.6, 8, PI / 2), ...rowOf('hedge_low', -8, -2.4, 5.2), ...rowOf('hedge_low', 2.4, 8, 5.2), bloom('bougainvillea', -8.8, 3.9, 0), man('a', 0.4, 8.2, 2.4)], trees: [['sabal', 9.6, 2, 1.1], ['oak', -9, -8.4, 0.6]] },

  // --- single things
  quay: { base: 'quay', per: 8, far: 700, parts: [put('bench', -4, 1.4, PI), put('bench', 5, 1.4, PI), man('a', 1, -0.8, PI / 2), man('f', -7, 0.2, -PI / 2), put('lamp_deco', -9, 2.4), put('lamp_deco', 1, 2.4), put('planter', 8.6, 2.4), put('bin', -2, 1.6)] },
  billboard: { base: 'billboard', per: 6, far: 1400, mid: 170 }, pylon: { base: 'pylon', per: 4, far: 1100 }, mast: { base: 'mast', per: 6, far: 1100 },
};

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
const plants = new Set(['bush', 'bush_flower', 'hibiscus', 'bougainvillea', 'fern', 'philodendron', 'agave', 'croton', 'grass_tuft', 'reeds', 'hedge', 'hedge_low', 'flowerbed', 'planter', 'lawn_patch']);
const fileOf = (name) => (plants.has(name) ? 'plants' : street.has(name) || /^(person|parked)_/.test(name) ? 'street' : 'downtown');
/** How fine a thing is drawn in the model of a scene for a distance (2 close, 1 middle, 0 far), or null when it is left out. */
function finenessOf(name, level, close) {
  if (level === 2) return name.startsWith('parked_') || plants.has(name) || !close ? 1 : 2;
  if (level === 1) return close && !/^(bike|scooter)$/.test(name) ? 1 : 0;
  return /^person_|bench|cafe_set|bin|newsbox|meter|hydrant|crate|grass_tuft|bike|scooter|mailbox|bollard/.test(name) ? null : 0;
}
/** The model of a scene at one level, or null when nothing of it could be fetched. */
export function compose(def, level) {
  const pile = new Pile(1 << 14, 1 << 15), g = def.base && has('downtown', def.base) ? model('downtown', def.base, level) : null;
  if (g) pile.add(g, M.identity());
  for (const [name, x, z, turn, scale, tint, y] of def.parts || []) {
    if (name.startsWith('person_') && !stays(name)) continue; // they live: see scene() in downtown.js
    const file = fileOf(name), f = has(file, name) ? finenessOf(name, level, def.close) : null; if (f === null) continue;
    pile.add(model(file, name, f), M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, turn, 0)), S.setScalar(scale)), C.set(tint), Math.abs(x * 0.37 + z * 0.71) % 1);
  }
  return pile.m ? pile.geometry() : null;
}
