// Key West, the Keys, the Seven Mile Bridge, the causeways to the Keys and the Venetian Islands: what stands where.
// The models are made in art/city_keys*.py (and borrowed from the plants, street, beach, west and downtown files).
//
// Two kinds of placing. fill() dresses a chunk while it is alive. The landmarks, the islands in the bay and the ships are set
// out once, in slots of their own, because on the water you see them from roads whose chunks they don't belong to.
import * as THREE from 'three';
import { coastAt, groundAt } from '../land.js';
import { S } from '../surface.js';
import { hash } from '../util.js';
import { Stock, disc, keysMaterial, slab, stillWater, wake, wakeMaterial } from './keys-build.js';
import { beam, beamMaterial, streak, streakMaterial } from './keys-sea.js';

const HOUSE = [0xf7dfa8, 0xf4c6bc, 0xbfe0d2, 0xf6f1e4, 0xc4d9ec, 0xf3cfa6, 0xdccdea, 0xcfe3b4, 0xf5b9a4], FLOWER = [0xe0408a, 0xf4ece4, 0xf08a4a, 0xf2c23a, 0xa85ac8, 0xd83a4a], SAILS = [0xf4f0e4, 0xe86a4a, 0xf0c23a, 0x3a9aa8, 0xf4f0e4, 0x3a5a9a], VILLA = [0xf4d8d0, 0xf4e8c8, 0xd4e6dc, 0xf6f4ee, 0xf2d8bc, 0xdcd8ec];
const CARS = [0xc8483a, 0x4fa09a, 0xf0ece2, 0xe0b04a, 0x2f4668, 0x23262a, 0xa8b4b0], SHIRT = [0xf0ece0, 0xe06a7a, 0x3f8a84, 0xf0b040, 0x5a78b0], PALE = 0xd9d2c2, SHELL = 0xd8cdb4, TAR = 0x716e68, WATER = 0x2a6f78;
/**
 * name: [model, footprint radius, how far it is drawn, most copies in view, metres up to which the finest version is used, and the
 * middle one, options]. moves: it follows a course in the shader. size: a plain block of that size until the model is here.
 */
const STOCK = {
  captain: ['keys/captain', 6.7, 900, 40, 62, 210, { size: [11, 7.5, 10] }], bahama: ['keys/bahama', 7.6, 900, 40, 62, 210, { size: [13, 7.6, 13] }], eyebrow: ['keys/eyebrow', 6.3, 900, 40, 58, 200, { size: [10, 6, 10] }], shotgun: ['keys/shotgun', 4.1, 900, 70, 52, 180, { size: [5.4, 4.4, 11] }], temple: ['keys/temple', 6.2, 900, 40, 60, 200, { size: [9.6, 9, 11] }], turret: ['keys/turret', 6.9, 900, 30, 62, 210, { size: [10, 9, 10] }], cottage: ['keys/cottage', 5.8, 900, 90, 54, 190, { size: [9, 4.6, 9] }],
  inn: ['keys/inn', 9, 900, 20, 64, 220, { size: [17, 8, 9] }], cigar: ['keys/corner_brick', 6.9, 900, 20, 64, 220, { size: [12.4, 9, 11.5] }], gallery: ['keys/gallery', 8.8, 900, 20, 64, 220, { size: [15.6, 8, 11] }], heron: ['keys/heron', 7.1, 900, 20, 66, 220, { size: [13, 5, 11] }], hank: ['keys/hank', 7.9, 900, 20, 66, 220, { size: [14, 8, 10] }], cinema: ['keys/cinema', 12, 1400, 2, 90, 420], church: ['keys/church', 9, 1400, 3, 90, 420],
  tiki: ['keys/tiki', 7.4, 700, 20, 60, 200, { size: [11, 4, 7] }], palapa: ['keys/palapa', 2.1, 320, 60, 36, 120], dive: ['keys/dive', 8.6, 700, 14, 60, 210, { size: [15, 4.2, 8] }], bait: ['keys/bait', 5, 500, 24, 46, 160], motel: ['keys/motel', 15.4, 800, 10, 70, 260, { size: [30, 3.4, 8] }], lodge: ['keys/lodge', 11.4, 900, 10, 66, 260, { size: [21, 6.4, 8] }], pylon0: ['keys/pylon0', 2, 600, 16, 60, 220], pylon1: ['keys/pylon1', 2, 600, 16, 60, 220],
  stilts0: ['keys/stilts0', 6.6, 900, 110, 52, 170, { size: [9, 6, 8] }], stilts1: ['keys/stilts1', 6.4, 900, 110, 52, 170, { size: [8, 8, 9] }], stilts2: ['keys/stilts2', 6.4, 900, 110, 52, 170, { size: [9, 6, 9] }], silver: ['keys/silver', 5, 420, 30, 40, 140], mobile: ['keys/mobile', 6.4, 500, 40, 42, 150, { size: [12, 3, 4] }], fuel: ['keys/fuel', 10.5, 800, 6, 64, 240], pie: ['keys/pie', 3.8, 420, 14, 44, 150], office: ['keys/office', 5.6, 700, 10, 46, 170],
  ad0: ['keys/ad0', 5.6, 700, 8, 60, 260], ad1: ['keys/ad1', 5.6, 700, 8, 60, 260], ad2: ['keys/ad2', 5.6, 700, 8, 60, 260], ad3: ['keys/ad3', 5.6, 700, 8, 60, 260], line: ['keys/line', 0.4, 900, 50, 44, 190], pole: ['street/pole', 0.4, 700, 12, 30, 140],
  lobster: ['keys/lobster', 7, 900, 1, 90, 300], conch: ['keys/conch', 6, 900, 1, 90, 300], buoyMark: ['keys/buoy_mark', 4, 600, 2, 70, 240], mileZero: ['keys/milezero', 1.4, 300, 2, 50, 160], light: ['keys/lighthouse', 4.4, 1900, 6, 110, 520], kiosk: ['keys/kiosk', 2, 420, 14, 44, 150], stage: ['keys/stage', 3.4, 300, 3, 60, 160],
  fence: ['keys/fence', 1.6, 210, 220, 26, 80, { small: true }], traps: ['keys/traps', 1.9, 220, 24, 26, 90], kayaks: ['keys/kayaks', 2.2, 240, 14, 34, 110], deer: ['keys/deer', 1.3, 210, 12, 40, 110], rooster: ['keys/rooster', 0.8, 110, 24, 24, 70, { small: true }], coral: ['keys/coral', 1.5, 200, 120, 30, 90], cart: ['keys/cart', 1.5, 240, 30, 30, 100], anglers: ['keys/anglers', 1.6, 260, 60, 36, 130], gull: ['keys/gull', 0.8, 110, 30, 26, 70, { small: true }],
  mile0: ['keys/mile0', 0.4, 170, 6, 40, 100, { small: true }], mile1: ['keys/mile1', 0.4, 170, 6, 40, 100, { small: true }], mile2: ['keys/mile2', 0.4, 170, 6, 40, 100, { small: true }], mile3: ['keys/mile3', 0.4, 170, 6, 40, 100, { small: true }],
  marina: ['keys/marina', 30, 700, 6, 60, 260], dock: ['keys/dock', 1.5, 700, 60, 50, 200], refuge: ['keys/refuge', 8, 1300, 14, 60, 260],
  arches: ['keys/arches', 20, 1500, 60, 90, 420], truss: ['keys/truss', 20, 1500, 30, 90, 420], broken: ['keys/broken', 20, 1500, 16, 90, 420], stump: ['keys/stump', 20, 1500, 16, 90, 420],
  // plants, shared with the whole map
  coconut: ['plants/coconut', 1.1, 1000, 420, 30, 120], royal: ['plants/royal', 0.9, 1000, 120, 30, 120], sabal: ['plants/sabal', 1.1, 900, 160, 28, 110], poinciana: ['plants/poinciana', 3.6, 1000, 160, 30, 110], banyan: ['plants/banyan', 7, 1000, 30, 34, 130], almond: ['plants/almond', 3.2, 900, 260, 26, 105], grape: ['plants/sea_grape', 2.3, 620, 420, 22, 84], mangrove: ['plants/mangrove', 2.8, 1000, 520, 26, 110], pine: ['plants/pine', 1.6, 1000, 260, 28, 120],
  bush: ['plants/bush', 1.1, 260, 240, 18, 60], bloom: ['plants/bush_flower', 1.1, 260, 260, 18, 60], bougain: ['plants/bougainvillea', 1.4, 300, 120, 22, 76], wall: ['beach/gatewall', 6.4, 420, 60, 40, 140], hibiscus: ['plants/hibiscus', 1, 170, 120, 18, 56], agave: ['plants/agave', 0.7, 170, 200, 18, 60], oats: ['plants/sea_oats', 0.7, 150, 320, 16, 52, { small: true }], tuft: ['plants/grass_tuft', 0.4, 80, 520, 22, 48, { small: true }], bed: ['plants/flowerbed', 1.1, 160, 120, 18, 60, { small: true }], reeds: ['plants/reeds', 0.7, 170, 160, 20, 70, { small: true }], palmetto: ['west/palmetto', 1, 170, 200, 26, 70],
  // people and street things
  walker: ['street/person_a', 0.5, 150, 40, 22, 60], talker: ['street/person_b', 0.5, 150, 40, 22, 60], beachgoer: ['street/person_f', 0.5, 150, 40, 22, 60], carA: ['street/parked_a', 2.5, 420, 40, 24, 90], carB: ['street/parked_h', 2.5, 420, 40, 24, 90], carC: ['street/parked_e', 2.6, 420, 40, 24, 90], scooter: ['street/scooter', 0.8, 150, 40, 20, 60], bike: ['street/bike', 0.8, 130, 40, 18, 50], bench: ['street/bench', 1.1, 150, 30, 22, 60],
  // borrowed houses and landmarks
  villaA: ['beach/villa_a', 12, 1200, 40, 80, 300, { size: [20, 6, 16] }], villaB: ['beach/villa_b', 12.4, 1200, 40, 80, 300, { size: [22, 8, 15] }], villaC: ['beach/villa_c', 12, 1200, 40, 80, 300, { size: [21, 7, 14] }], resort: ['beach/resort_a', 38, 4200, 5, 130, 700, { size: [80, 40, 30] }], tower0: ['beach/condo_a', 20, 4200, 30, 130, 700, { size: [32, 90, 26] }], tower1: ['beach/condo_c', 20, 4200, 30, 130, 700, { size: [32, 94, 26] }], hangar: ['west/hangar', 21, 1200, 2, 100, 400], plane: ['west/dakota', 14, 1200, 2, 100, 300], blimp: ['beach/blimp', 20, 2600, 1, 200, 700], egret: ['west/egret_fishing', 0.6, 130, 40, 26, 70, { small: true }], art: ['downtown/sculpture', 9, 500, 12, 60, 200],
  // afloat
  skiff: ['keys/skiff', 3.4, 700, 60, 46, 170, { moves: true }], console: ['keys/console', 4.6, 800, 50, 46, 180, { moves: true }], cruiser: ['keys/cruiser', 8, 1100, 40, 60, 240, { moves: true }], sloop: ['keys/sloop', 5.6, 1700, 70, 60, 260, { moves: true }], moored: ['keys/moored', 5.6, 1100, 50, 50, 220, { moves: true }], schooner: ['keys/schooner', 14, 1900, 12, 90, 420, { moves: true }], shrimper: ['keys/shrimper', 10, 1400, 12, 80, 320, { moves: true }], charter: ['keys/charter', 9, 1200, 8, 80, 300, { moves: true }],
  jetski: ['keys/jetski', 2, 420, 24, 50, 140, { moves: true }], surfer: ['keys/surfer', 2, 480, 24, 50, 160, { moves: true }], kite: ['keys/kite', 3, 800, 14, 60, 240, { moves: true }], parasail: ['keys/parasail', 6, 1600, 6, 90, 420, { moves: true }], eight: ['keys/eight', 8, 700, 6, 60, 200, { moves: true }], tug: ['keys/tug', 10, 1400, 6, 80, 320, { moves: true }], seaplane: ['keys/seaplane', 7, 1400, 12, 80, 320, { moves: true }],
  dolphin: ['keys/dolphin', 1.6, 420, 50, 60, 160, { moves: true, small: true }], bird: ['keys/bird', 1.4, 420, 60, 40, 140, { moves: true, small: true }], red: ['keys/red', 1, 800, 40, 46, 180, { moves: true }], green: ['keys/green', 1, 800, 40, 46, 180, { moves: true }], buoy: ['keys/buoy', 1.2, 420, 40, 40, 140, { moves: true }], pots: ['keys/pots', 5, 240, 40, 34, 100, { moves: true, small: true }],
  liner: ['keys/liner', 95, 4200, 5, 260, 900, { moves: true }], freighter: ['downtown/freighter', 108, 4200, 3, 260, 900, { moves: true }], cutter: ['keys/cutter', 24, 2200, 3, 120, 500, { moves: true }],
};
/** Names in the plans below that stand for several models: one of them is picked. */
const ANY = {
  stilts: ['stilts0', 'stilts1', 'stilts2'], trailers: ['mobile', 'silver', 'mobile'], motels: ['motel', 'lodge'], pylon: ['pylon0', 'pylon1'], hoarding: ['ad0', 'ad1', 'ad2', 'ad3'], conchs: ['captain', 'cottage', 'eyebrow', 'shotgun', 'temple', 'turret', 'bahama', 'cottage', 'shotgun'], bars: ['heron', 'hank'], shops: ['gallery', 'cigar'],
  car: ['carA', 'carB', 'carC'], people: ['walker', 'talker', 'beachgoer'], tree: ['almond', 'grape', 'poinciana', 'grape', 'almond', 'coconut'], shrub: ['grape', 'bush', 'bloom', 'palmetto'], low: ['agave', 'oats', 'hibiscus', 'oats', 'coral'],
};
/** What the shoreline and the open water are for: how far a wake of each boat trails. [width, length, from the middle to the stern] */
const WAKES = { skiff: [1.8, 13, 2.9], console: [2.6, 20, 4.4], cruiser: [5, 34, 7.4], jetski: [1.4, 12, 1.5], surfer: [0.8, 6, 1.2], kite: [0.7, 6, 0.7], parasail: [3.2, 24, 4.4], tug: [7, 26, 8.6], cutter: [9, 60, 23], sloop: [2, 10, 5], schooner: [4, 20, 11.5], shrimper: [5, 26, 9], charter: [5, 28, 8.2], liner: [26, 150, 94], freighter: [26, 130, 106] };

/**
 * Landmarks on the shore: [model, road, station, side, metres beyond the kerb, half length along the road, half depth, extra].
 * The half sizes keep everything else out.
 */
const MARKS = [
  ['mileZero', 'keys', 150, 1, 3, 2, 2], ['buoyMark', 'keys', 262, 1, 13, 12, 10, { k: 1.25 }], ['church', 'keys', 372, -1, 22, 8, 15], ['light', 'keys', 520, 1, 34, 12, 12], ['cottage', 'keys', 534, 1, 18, 7, 8, { tint: 0xf6f1e4 }], ['stage', 'keys', 700, -1, 8.4, 18, 5], ['kiosk', 'keys', 710, -1, 8.2, 1, 1, { tint: 0xf4c6bc }], ['kiosk', 'keys', 690, -1, 8.2, 1, 1, { tint: 0xbfe0d2 }], ['cinema', 'keys', 872, 1, 15, 12, 14], ['banyan', 'keys', 968, -1, 13, 11, 11],
  ['lobster', 'keys', 1996, -1, 13, 9, 9], ['hangar', 'keys', 3850, 1, 46, 26, 24], ['conch', 'keys', 4636, -1, 12, 7, 6], ['blimp', 'keys', 10860, -1, 62, 22, 8, { dy: 1, turn: Math.PI / 2 }], ['light', 'keys', 9560, 1, 70, 10, 10],
];
/** The same on the water: ships at the quay, seaplanes on their moorings. extra.turn is measured from facing the road. */
const MOORED = [
  ['liner', 'macarthur', 905, -1, 236, 98, 20, { turn: 1.57, lit: 1 }], ['liner', 'macarthur', 1345, -1, 318, 98, 20, { turn: 1.5, lit: 1 }], ['cutter', 'macarthur', 1292, 1, 142, 26, 8, { turn: 1.6 }], ['tug', 'macarthur', 800, -1, 186, 10, 6, { turn: 1.2 }], ['tug', 'macarthur', 1180, -1, 262, 10, 6, { turn: 1.9 }], ['charter', 'rickenbacker', 840, -1, 62, 18, 10, { turn: 0.7 }], ['schooner', 'rickenbacker', 880, -1, 84, 18, 10, { turn: -0.5, tint: 0xf0c23a }],
  ...[1392, 1414, 1438].map((s, i) => ['seaplane', 'macarthur', s, -1, 138 + i * 5, 7, 7, { turn: 2.6 + i * 0.3, tint: SAILS[i + 1], bob: 0.5 }]), ['seaplane', 'macarthur', 1330, -1, 210, 1, 1, { y: 34, a: 70, b: 260, w: 0.16, turn: 1.57, tint: 0xf0c23a, bob: 1 }], ['dock', 'macarthur', 1426, -1, 119, 2, 9, { turn: Math.PI }], ['dock', 'macarthur', 1302, 1, 122, 2, 9, { turn: Math.PI }],
  ['liner', 'fisher', 1650, 1, 330, 98, 20, { turn: 1.4, lit: 1 }], ['cutter', 'fisher', 1420, -1, 150, 26, 8, { turn: -1.2, a: 60, b: 160, w: 0.05 }],
];
/** Water laid into the land beside the road: [road, station, side, from, to (beyond the kerb), half length]. */
const BASINS = [['keys', 700, -1, 14.5, 96, 72], ['keys', 1690, -1, 24, 78, 44], ['keys', 2560, -1, 20, 72, 30], ['keys', 2750, -1, 22, 84, 52], ['keys', 3640, -1, 22, 80, 50], ['keys', 4210, -1, 24, 74, 40], ['keys', 5480, -1, 22, 66, 46], ['keys', 6240, 1, 20, 62, 40], ['keys', 10220, -1, 22, 78, 50], ['keys', 11330, 1, 22, 84, 52], ['keys', 11830, -1, 24, 74, 40]];
/** What each 160 m of the Keys is, left side and right side, from chunk 8 on (see THEMES). Bridges and the seven miles between are left blank. */
const LEFT = 'tbm.Lsdbh.mctfsbmhwrtbsd.hms.bkt', RIGHT = 'csthfrbsdtwhsbpaah.tscbtr.d.wsmt', LOWL = 'ptdmnhntrbnsctbwt', LOWR = 'nshbtnrdnmsnfhsbc';
/**
 * Things beside the road in each theme: [model, metres into the chunk, beyond the kerb]. layby, sand, pave: [kind, into, out, half
 * length, half depth] of crushed coral, beach sand and concrete; canal and pond: water.
 */
const THEMES = {
  t: [['layby', 62, 7.6, 34, 3.6], ['sand', 38, 17, 22, 12], ['tiki', 38, 17], ['palapa', 24, 11], ['palapa', 52, 11], ['pylon', 64, 6.5], ['pie', 84, 12], ['car', 74, 8], ['cart', 94, 7], ['bait', 112, 15], ['traps', 124, 10], ['hoarding', 146, 13], ['stilts', 30, 44], ['stilts', 52, 46], ['stilts', 86, 40], ['stilts', 108, 42], ['stilts', 134, 38], ['people', 46, 8], ['people', 80, 8]],
  h: [['layby', 70, 7.4, 22, 3.4], ['motels', 38, 26], ['pylon', 62, 6.5], ['car', 72, 7.6], ['car', 78, 7.6], ['scooter', 86, 6], ['dive', 104, 17], ['poinciana', 122, 9], ['tiki', 142, 16], ['stilts', 92, 44], ['stilts', 118, 42], ['stilts', 144, 44], ['banyan', 78, 34], ['people', 90, 7]],
  s: [['stilts', 12, 18], ['stilts', 32, 17], ['stilts', 54, 19], ['stilts', 76, 17], ['stilts', 98, 18], ['stilts', 120, 17], ['stilts', 144, 19], ['car', 22, 9], ['cart', 65, 9], ['car', 88, 9], ['car', 132, 9], ['canal', 80, 41, 78, 7], ['stilts', 20, 64], ['stilts', 42, 65], ['stilts', 66, 64], ['stilts', 90, 66], ['stilts', 112, 64], ['stilts', 136, 65], ['bloom', 43, 8], ['hibiscus', 109, 8]],
  d: [['layby', 36, 7.6, 32, 3.6], ['dive', 22, 18], ['car', 36, 7.6], ['car', 44, 7.6], ['bait', 48, 17], ['kayaks', 60, 11], ['tiki', 86, 18], ['sand', 86, 18, 16, 11], ['shops', 122, 15], ['pave', 122, 6.2, 10, 2.4], ['cart', 104, 7], ['scooter', 134, 6], ['cottage', 148, 18], ['stilts', 30, 46], ['stilts', 60, 44], ['trailers', 104, 44], ['stilts', 140, 46], ['people', 118, 6]],
  b: [['sand', 80, 26, 70, 16], ['layby', 110, 7, 20, 3.2], ['palapa', 20, 20], ['palapa', 36, 26], ['tiki', 62, 26], ['people', 34, 16], ['people', 50, 14], ['people', 98, 22], ['pie', 108, 13], ['car', 118, 7.4], ['kayaks', 128, 14], ['palapa', 90, 24], ['palapa', 140, 24], ['cart', 74, 8], ['stilts', 24, 52], ['stilts', 54, 54], ['stilts', 100, 52], ['stilts', 132, 52]],
  r: [['silver', 16, 12], ['mobile', 32, 17], ['silver', 50, 12], ['mobile', 68, 17], ['silver', 84, 12], ['car', 24, 7.4], ['car', 60, 7.4], ['trailers', 30, 40], ['trailers', 52, 42], ['trailers', 76, 40], ['poinciana', 96, 10], ['pie', 108, 12], ['pylon', 120, 6.5], ['bait', 134, 15], ['traps', 148, 11], ['trailers', 100, 40], ['trailers', 122, 42], ['rooster', 58, 6]],
  f: [['fuel', 26, 17], ['pave', 26, 12, 13, 9], ['shops', 62, 15], ['bars', 86, 15], ['pave', 74, 6, 24, 2.6], ['scooter', 98, 6], ['cottage', 112, 17], ['eyebrow', 130, 18], ['captain', 148, 18], ['stilts', 40, 46], ['stilts', 74, 44], ['stilts', 104, 46], ['stilts', 136, 44], ['people', 70, 5.6]],
  c: [['captain', 14, 17], ['eyebrow', 32, 16], ['poinciana', 45, 8], ['shotgun', 56, 15], ['cottage', 72, 16], ['bars', 98, 15], ['pave', 98, 6, 9, 2.6], ['temple', 122, 17], ['cottage', 144, 16], ['fences', 14, 6], ['fences', 32, 6], ['fences', 72, 6], ['fences', 122, 6], ['fences', 144, 6], ['stilts', 24, 44], ['cottage', 48, 42], ['stilts', 78, 44], ['cottage', 108, 42], ['stilts', 136, 44]],
  m: [['layby', 80, 7.4, 60, 3.4], ['office', 14, 14], ['tiki', 146, 17], ['car', 40, 7.4], ['car', 52, 7.4], ['car', 96, 7.4], ['pylon', 134, 6.5], ['traps', 30, 12], ['people', 64, 11], ['people', 74, 9], ['cart', 90, 11], ['kayaks', 116, 13], ['bench', 104, 11]],
  w: [['layby', 60, 7, 22, 3.2], ['anglers', 60, 11], ['car', 52, 7.2], ['mangrove', 34, 15], ['mangrove', 130, 14], ['hoarding', 146, 13], ['pond', 82, 34, 52, 16], ['egret', 70, 16], ['egret', 96, 17], ['mangrove', 50, 56], ['mangrove', 80, 58], ['mangrove', 112, 56], ['bait', 8, 18]],
  n: [['deer', 24, 8], ['pine', 12, 12], ['pine', 34, 14], ['pine', 48, 10], ['cottage', 70, 28], ['deer', 88, 9], ['pine', 96, 14], ['pine', 110, 11], ['trailers', 132, 26], ['pine', 150, 12], ['deer', 122, 9], ['stilts', 40, 42], ['stilts', 104, 44], ['pine', 60, 13], ['pine', 82, 16], ['pine', 24, 24], ['pine', 146, 38]],
  a: [['layby', 80, 7, 62, 3], ['car', 60, 7.2], ['car', 66, 7.2], ['office', 116, 15], ['cart', 104, 8]],
  p: [['pie', 14, 10], ['banyan', 36, 16], ['shops', 62, 15], ['poinciana', 78, 8], ['bars', 94, 15], ['pave', 78, 6, 26, 2.6], ['scooter', 107, 6], ['temple', 122, 18], ['dive', 146, 17], ['stilts', 30, 46], ['stilts', 64, 46], ['stilts', 98, 44], ['stilts', 134, 46], ['people', 70, 5.6], ['people', 86, 5.6]],
  k: [['hoarding', 12, 13], ['layby', 78, 7, 30, 3.2], ['tiki', 40, 19], ['sand', 56, 22, 40, 12], ['palapa', 26, 16], ['bait', 66, 17], ['traps', 80, 13], ['pylon', 90, 6.5], ['car', 74, 7.2], ['anglers', 112, 10], ['kayaks', 122, 14], ['stilts', 28, 46], ['stilts', 60, 46]],
  L: [['pie', 28, 10], ['layby', 46, 7, 16, 3.2], ['car', 40, 7.2], ['pave', 80, 7, 22, 4], ['people', 66, 6], ['people', 88, 6], ['shops', 118, 15], ['tiki', 146, 16], ['stilts', 34, 42], ['stilts', 112, 44], ['stilts', 140, 42]],
};
/** Islands out in the water, east and north of downtown: what is on them, and how big. */
const ISLANDS = [
  ['towers', 2330, -2230, 150], ['towers', 2560, -2080, 100], ['wild', 1080, -2240, 66], ['wild', -150, -2300, 110], ['village', -60, -2150, 74], ['villas', 2060, 760, 58], ['wild', 1700, -560, 90], ['village', 1900, -640, 80], ['light', 3080, -2250, 66], ['village', -1650, -4080, 90], ['wild', -1960, -4420, 130],
  ['wild', -450, -4400, 160], ['village', 250, -4750, 200], ['wild', 560, -4600, 140], ['village', 900, -5350, 110], ['wild', -200, -5750, 104], ['resort', 1500, -4200, 130], ['wild', 2850, -4300, 96], ['village', 2760, -5300, 130], ['resort', 650, -7000, 120], ['light', -1500, -6500, 110],
];
/** Open water: [model, east, north, heading in degrees, extra]. Nothing checks these against the roads, so keep the whole course clear of them (now 90 m or more). */
const AFLOAT = [
  ['freighter', 260, -7060, 80, { a: 420, b: 60, w: 0.016 }], ['freighter', 3560, -2620, 20, {}], ['liner', -420, -6860, 105, { a: 60, b: 260, w: -0.02 }], ['liner', 3900, -1500, 10, { a: 40, b: 380, w: 0.018 }], ['cutter', 2240, 640, 70, {}], ['cutter', 60, -6250, 95, { a: 120, b: 60, w: 0.05 }],
  ['tug', 1760, -1580, 60, { a: 90, b: 40, w: 0.05 }], ['tug', 3300, -2560, 20, {}], ['schooner', 1500, -2280, 60, { a: 110, b: 70, w: 0.035 }], ['schooner', -660, -6040, 30, { a: 90, b: 60, w: 0.04 }], ['schooner', 1150, 760, 0, { a: 80, b: 120, w: 0.03 }], ['shrimper', -900, -5900, 30, { a: 60, b: 140, w: 0.03 }], ['shrimper', 1700, -6200, 200, { a: 60, b: 140, w: 0.03 }],
];

const P = {}, Q = {}, LEAP = 1, FLAP = 2, BLINK = 3, DOES = { dolphin: LEAP, bird: FLAP, red: BLINK, green: BLINK, buoy: BLINK };
/** What stands in for what on the settings below the finest, and more of the same on the lowest. */
const SAME = { bush: 'bloom', palmetto: 'bloom', talker: 'beachgoer', carB: 'carC', tower1: 'tower0', pylon1: 'pylon0', eyebrow: 'cottage', reeds: 'oats', tug: 'shrimper', ad3: 'ad1', ad2: 'ad0' };
const SAMER = { turret: 'bahama', temple: 'captain', inn: 'gallery', cigar: 'gallery', stilts1: 'stilts0', stilts2: 'stilts0', lodge: 'motel', sabal: 'coconut', almond: 'grape', hibiscus: 'bloom', bed: 'bloom', talker: 'walker', beachgoer: 'walker', carB: 'carA', carC: 'carA', scooter: 'bike', villaB: 'villaA', villaC: 'villaA', moored: 'console', ad1: 'ad0', ad3: 'ad0', egret: 'gull', mile1: 'mile0', mile2: 'mile0', mile3: 'mile0', royal: 'coconut' };
export class Keys {
  static kits = ['keys', 'keywest', 'overseas', 'causeway', 'islands'];

  constructor(ctx) {
    this.x = ctx; this.scale = ctx.graphics.sceneryScale; this.used = []; const rich = this.scale > 1.5; this.gap = rich ? 1 : 1.12 / Math.min(1, this.scale) ** 0.8; // the lower settings plant thinner and see less far
    const k = this.scale, see = Math.min(1, 0.4 + 0.45 * k), fine = rich ? 1.05 : 0.56 * Math.min(1, k) ** 1.6, still = keysMaterial(ctx), moving = keysMaterial(ctx, { moves: true }), leaves = ctx.leaf, plain = ctx.skin;
    // Every version of every model is a draw call. Small things come in one or two versions, and the lower settings share models.
    const use = (far, small) => (rich ? (small || far <= 420 ? [1, 2] : null) : small || far <= 240 ? [1] : far <= 620 || k < 0.9 ? [0, 1] : null);
    this.same = rich ? { tower1: 'tower0', pylon1: 'pylon0', ad2: 'ad0', ad3: 'ad1', tug: 'shrimper', bush: 'bloom', carB: 'carC' } : k < 0.7 ? { ...SAME, ...SAMER } : SAME;
    for (const [name, [from, r, far, max, near, mid, o = {}]] of Object.entries(STOCK)) {
      if (this.same[name]) continue;
      const own = from.startsWith('keys/'), levels = use(far, o.small); // only our own models carry baked lamplight
      this[name] = new Stock(ctx, from, o.moves ? moving : own ? still : plain, { r, far: far >= 1000 ? far : far * see * (k < 0.7 && far <= 260 ? 0.66 : 1), max: Math.round(max * (k < 0.7 ? 1.3 : 1)), near: near * fine, mid: (levels && levels[0] ? near : mid) * fine, both: leaves, levels, ...o });
    }
    for (const n in this.same) this[n] = this[this.same[n]];
    this.craft = [...['skiff', 'console', 'cruiser', 'sloop', 'moored', 'refuge', 'dock', 'shrimper', 'schooner', 'charter', 'parasail', 'tug', 'cutter', 'seaplane'].map((n) => [this[n], 0.25]), ...['jetski', 'surfer', 'kite', 'eight', 'buoy', 'red', 'green', 'pots', 'bird'].map((n) => [this[n], 0.05]), [this.dolphin, 0.25]];
    for (const [n, v] of Object.entries({ mangrove: 0.34, almond: 0.5, grape: 0.5, coconut: 0.8, pine: 0.8, stilts0: 0.6, stilts1: 0.6, stilts2: 0.6, cottage: 0.6, poinciana: 0.8 })) this.craft.push([this[n], v]);
    // ground: a slab and a disc one metre in half size, stretched to fit, of crushed coral, sand, concrete or tar; water to lay in it; light on it
    this.sand = new Stock(ctx, disc(S.SAND), plain, { r: 30, far: 620, max: 220, small: true }); this.shell = this.sand; // crushed coral
    this.pave = new Stock(ctx, slab(S.CONCRETE), plain, { r: 40, far: 620, max: 260, small: true }); this.tar = new Stock(ctx, slab(S.ASPHALT), plain, { r: 40, far: 620, max: 60, small: true });
    const calm = stillWater(ctx); this.pool = new Stock(ctx, slab(S.POOL), calm, { r: 60, far: 900, max: 30, small: true }); this.pond = new Stock(ctx, disc(S.POOL), calm, { r: 50, far: 700, max: 20, small: true });
    this.wakes = new Stock(ctx, wake(), wakeMaterial(ctx), { r: 20, far: 900, max: 120, moves: true, order: 1, small: true });
    this.streak = new Stock(ctx, streak(), streakMaterial(ctx), { far: 900, max: k < 0.7 ? 160 : 420, order: 1, moves: true });
    this.beams = new Stock(ctx, beam(), beamMaterial(ctx), { r: 80, far: 1900, max: 8, order: 2, moves: true });
    this.setOut();
  }

  // ---------------------------------------------------------------- helpers

  /** Is there room here? Keeps clear of roads, water, landmarks and what this chunk already has. Remembers the spot if so. */
  taken(c, s, side, out, r) {
    const st = c.road.station(s);
    for (const m of this.kept) if (m.road === c.road.id && m.side === side && Math.abs(c.road.near(st - m.s)) < m.l + r && out + r > m.a && out - r < m.b) return true;
    return false;
  }
  room(c, s, side, out, r, tall = 12, water = false) {
    if (s - r < c.s0 - 3 || s + r > c.s1 + 3 || this.taken(c, s, side, out, r)) return false;
    c.road.toWorld(s, side * (c.road.wallAt(s, side) + out), Q); const { x, z } = Q;
    for (const u of this.used) if ((u[0] - x) ** 2 + (u[1] - z) ** 2 < (u[2] + r) ** 2) return false;
    if (!c.free(s, side, out, r, tall, water)) return false;
    this.used.push([x, z, r]);
    return true;
  }
  one(c, name) { const l = ANY[name]; if (l) name = l[Math.floor(c.rnd() * l.length) % l.length]; return this.same[name] || name; }
  /** Stand a model beside the road, facing it. turn: radians away from that. Returns true if there was room. */
  stand(c, name, s, side, out, o = {}) {
    name = this.one(c, name); if (name === 'pine' && this.scale < 1.5 && c.rnd() > this.scale * 0.7) name = 'palmetto' in this.same ? this.same.palmetto : 'palmetto'; // pines are dear, even far off
    const r = STOCK[name][1] * (o.k || 1);
    if (!this.room(c, s, side, out, r, o.tall ?? 14)) return false;
    c.spot(s, side, out, P); if (r > 3.5 && P.y < 1.4 && !WILD.has(name) && !name.startsWith('stilts')) { this.used.pop(); return false; } // in a marsh only what stands on legs
    this[name].put(c.slot, P.x, P.y - 0.02 + (o.dy || 0), P.z, P.h + (side * Math.PI) / 2 + (o.turn || 0), o.k || 1, o.tint ?? 0xffffff, 0, o);
    if (r > 3.5 && r < 13 && out < 40 && !WILD.has(name)) this.x.contact(c, s, side, out, r * 1.15, r * 1.15);
    return true;
  }
  /** Any plant: turned and sized at random, so no two look alike. */
  grow(c, name, s, side, out, k = 1, tall = 12) { const h = c.rnd(); name = this.one(c, name); return this.stand(c, name, s, side, out, { k: k * (0.8 + h * 0.4), turn: h * 40, tint: name === 'bloom' || name === 'bougain' || name === 'bed' ? this.pick(c, FLOWER) : 0xffffff, tall }); }
  /** Something on or above the water. o: tint, bob, and a, b, w, ph for the course it follows. */
  float(c, name, s, side, out, o = {}) {
    const wide = STOCK[name][1] * (o.k || 1) + (o.a || 0), long = o.b || 0; // courses are long and narrow, along the road
    for (let d = -long; d <= long; d += long || 1) if (this.taken(c, s + d, side, out, wide) || !c.free(s + d, side, out, wide, 60, true)) return false;
    c.road.toWorld(s, side * (c.road.wallAt(s, side) + out), P);
    this.sail(name, c.slot, P.x, o.y || 0, P.z, P.h + (o.turn || 0), o);
    if (o.lamp) this.streak.put(c.slot, P.x, 0, P.z, 0, 1, o.lamp, 0, { sx: 0.9, sy: o.high || 3 });
    return true;
  }
  /** Put a boat (or a bird) on its course, with its wake behind it. */
  sail(name, slot, x, y, z, ry, o) {
    this[name].put(slot, x, y, z, ry, o.k || 1, o.tint ?? 0xffffff, DOES[name] || 0, o);
    const w = WAKES[name], speed = Math.abs(o.w || 0) * Math.max(o.a || 0, o.b || 0); if (!w || speed < 0.8 || y > 1) return;
    const k = o.k || 1, fast = Math.min(1, speed / 5); // the wake is a unit fan: it is stretched, and its own offset to the stern is part of the course
    this.wakes.put(slot, x, 0, z, ry, 1, 0xffffff, 0, { sx: w[0] * k * 0.5, sz: w[1] * k * (0.35 + 0.65 * fast), a: o.a, b: o.b, w: o.w, ph: (o.ph || 0) - Math.sign(o.w) * (w[2] * k) / Math.max(4, Math.max(o.a || 0, o.b || 0)), bob: 0 });
  }
  /** A flat piece of ground beside the road. l along it, d away from it, both from the middle. Only where no other road runs. */
  ground(c, s, side, out, l, d, stock, tint) {
    const r = Math.min(l, d); for (let u = -l + r; u <= l - r + 0.01; u += Math.max(2, r)) if (!c.free(s + u, side, out, r * 0.8, 1)) return false;
    c.spot(s, side, out, P); if (P.y < 1.6) return false; this[stock].put(c.slot, P.x, Math.min(P.y, 3.12) + 0.07, P.z, P.h + (side * Math.PI) / 2, 1, tint, 0, { sx: l, sz: d }); return true;
  }
  pick(c, list) { return list[Math.floor(c.rnd() * list.length) % list.length]; }
  /** Metres beyond the kerb to the shore (out to `most`), or 0 if there is none or the road itself is over water. */
  shore(c, s, side, most = 230) { const w = c.road.wallAt(s, side); c.road.toWorld(s, side * (w + 6), Q); if (coastAt(Q.x, Q.z) < 7) return 0; for (let out = 16; out < most; out += 8) { c.road.toWorld(s, side * (w + out), Q); if (coastAt(Q.x, Q.z) < 5) return out; } return 0; }

  // ---------------------------------------------------------------- set out once

  setOut() {
    const { city } = this.x, kept = (this.kept = []); let slot = 40;
    const put = (name, at, x, y, z, ry, o = {}) => (STOCK[name][6]?.moves ? this.sail(name, at, x, y, z, ry, o) : this[name].put(at, x, y + (o.dy || 0), z, ry, o.k || 1, o.tint ?? 0xffffff, 0, o));
    const lamp = (at, x, z, h, tint, w = 1.4, y = 0) => this.streak.put(at, x, y, z, 0, 1, tint, 0, { sx: w, sy: h });
    const shine = (at, x, z) => { for (const f of [0, 1]) this.beams.put(at, x, 29.1, z, 0, 1, 0xffffff, f); };
    for (const [name, id, s, side, out, l, d, o = {}] of MARKS) {
      const r = city.byId[id], p = r.toWorld(s, side * (r.wallAt(s, side) + out), {}); kept.push({ road: id, s, side, a: out - d, b: out + d, l });
      put(name, slot, p.x, 3.08, p.z, p.h + (side * Math.PI) / 2 + (o.turn || 0), { ...o, k: name === 'light' ? 1.12 : o.k });
      if (name === 'light') shine(slot, p.x, p.z);
      if (name === 'buoyMark' || name === 'stage') for (let i = 0; i < 5; i++) { const q = r.toWorld(s + (i - 2) * 2.6, side * (r.wallAt(s, side) + (name === 'stage' ? 4.6 : 6 + (i % 2) * 1.6)), {}); put(['walker', 'talker', 'beachgoer'][i % 3], slot, q.x, 3.12, q.z, q.h + (side * Math.PI) / 2 + Math.PI + (i - 2) * 0.3, { tint: SHIRT[i] }); }
    }
    slot++;
    for (const [name, id, s, side, out, l, d, o] of MOORED) {
      const r = city.byId[id], p = r.toWorld(s, side * (r.wallAt(s, side) + out), {}), ry = p.h + (side * Math.PI) / 2 + (o.turn || 0); kept.push({ road: id, s, side, a: out - d, b: out + d, l });
      put(name, slot, p.x, o.y || 0, p.z, ry, { bob: name === 'liner' ? 0 : 0.4, ...o });
      if (o.lit) for (let i = -2; i <= 2; i++) lamp(slot, p.x + Math.sin(ry) * i * 34, p.z + Math.cos(ry) * i * 34, 22, [0xffc070, 0xff8fb0, 0xffe2b0][(i + 2) % 3], 3);
    }
    slot++;
    for (const [id, s, side, a, b, l] of BASINS) { // a harbour or a pond let into the land, with a quay round it
      const r = city.byId[id], at = (ds, out) => r.toWorld(s + ds, side * (r.wallAt(s, side) + out), {}), m = at(0, (a + b) / 2), ry = m.h + (side * Math.PI) / 2; kept.push({ road: id, s, side, a, b, l: l + 1 });
      const X = Math.cos(ry), Z = -Math.sin(ry), fx = Math.sin(ry), fz = Math.cos(ry), D = (b - a) / 2, spot = (x, z) => [m.x + X * x + fx * z, m.z + Z * x + fz * z];
      this.pool.put(slot, m.x, 3.16, m.z, ry, 1, WATER, 0, { sx: l, sz: D });
      for (const [x, z, sx, sz] of [[0, D + 1.2, l + 2.4, 1.2], [0, -D - 1.2, l + 2.4, 1.2], [l + 1.2, 0, 1.2, D], [-l - 1.2, 0, 1.2, D]]) { const [px, pz] = spot(x, z); this.pave.put(slot, px, 3.56, pz, ry, 1, PALE, 0, { sx, sz }); } // the quay stands half a metre above the water
      const big = l > 60, lagoon = l < 32, [px, pz] = spot(0, D - 3.4);
      if (lagoon) { for (let i = 0; i < 4; i++) { const [x, z] = spot((i - 1.5) * 9, -4 + (i % 2) * 7); this.sail('dolphin', slot, x, 3.2, z, ry, { a: 7, b: 12, w: 0.3, ph: i * 1.6, bob: 0 }); } for (const u of [-14, 0, 14]) { const [x, z] = spot(u, D + 5); put('kiosk', slot, x, 3.1, z, ry, { tint: HOUSE[(u + 14) / 7] }); } continue; }
      if (!big) put('marina', slot, px, 3.14, pz, ry, { k: Math.min(1, l / 33) });
      const n = big ? 10 : 10, f = Math.min(1, l / 33); for (let i = 0; i < n; i++) { // boats in their berths
        const u = big ? (i - 4.5) * (l / 5) : (-26 + (i >> 1) * 13) * f + (i % 2 ? 3.4 : -3.4) * f, v = big ? D - 20 - (i % 3) * 17 : D - 14 * f - (i % 3) * 2, [x, z] = spot(u, v), kind = big ? ['moored', 'charter', 'shrimper', 'schooner', 'console', 'shrimper', 'moored', 'cruiser', 'moored', 'console'][i] : ['cruiser', 'console', 'moored', 'skiff', 'console'][i % 5];
        put(kind, slot, x, 3.24, z, ry + (big ? Math.PI / 2 + (i % 2) * Math.PI + 0.1 * i : i % 2 ? 0 : Math.PI), { tint: SAILS[(i + (s | 0)) % 6], bob: 0.5, k: kind === 'schooner' ? 0.9 : kind === 'cruiser' ? 0.86 : 1 });
      }
      if (big) for (let i = -3; i <= 3; i++) { const [x, z] = spot(i * 20, D + 0.8); this.x.fairy.street(slot, x, 3.52, z, ry, 20, 'sea'); if (i % 2) { const [x1, z1] = spot(i * 21, D + 1.3); put('bench', slot, x1, 3.56, z1, ry + Math.PI); } }
      else for (const i of [-1, 1]) { const [x, z] = spot(i * l * 0.8, D + 1.3); put('bench', slot, x, 3.56, z, ry + Math.PI); }
    }
    slot++;
    { // the airstrip, beside the straight on Key Largo
      const r = city.byId.keys, p = r.toWorld(3990, r.wallAt(3990, 1) + 84, {}), sx = Math.sin(p.h), sz = Math.cos(p.h); kept.push({ road: 'keys', s: 3990, side: 1, a: 72, b: 96, l: 210 });
      this.tar.put(slot, p.x, 3.16, p.z, p.h, 1, TAR, 0, { sx: 8.5, sz: 200 }); for (let i = -9; i <= 9; i++) this.pave.put(slot, p.x + sx * i * 20, 3.18, p.z + sz * i * 20, p.h, 1, 0xf4f2ea, 0, { sx: 0.3, sz: 4.5 });
      const q = r.toWorld(3916, r.wallAt(3990, 1) + 56, {}); this.plane.put(slot, q.x, 3.08, q.z, p.h + 2.2); this.sail('seaplane', slot, p.x, 62, p.z, p.h, { a: 210, b: 120, w: 0.17, tint: 0xe86a4a, bob: 1 });
    }
    for (const [kind, e, n, R] of ISLANDS) this.island(++slot, kind, -e, n, R, put, lamp, shine);
    slot++;
    for (const [name, e, n, deg, o] of AFLOAT) { const ry = (-deg * Math.PI) / 180 + (name === 'freighter' && !o.a ? Math.PI / 2 : 0); put(name, slot, -e, 0, n, ry, { bob: STOCK[name][1] > 60 ? 0.02 : 0.4, tint: 0xf4ecd8, ...o }); if (!o.a && STOCK[name][1] > 60) for (let i = -2; i <= 2; i++) lamp(slot, -e + Math.sin((-deg * Math.PI) / 180) * i * 34, n + Math.cos((-deg * Math.PI) / 180) * i * 34, 22, [0xffc070, 0xff8fb0, 0xffe2b0][(i + 2) % 3], 3); }
    slot++;
    this.oldBridge(slot);
  }

  /** Dress an island that no road serves. */
  island(slot, kind, x, z, R, put, lamp, shine) {
    const { city } = this.x, seed = Math.round(x) * 31 + Math.round(z), h = (i, k = 0) => hash(seed, i, k), land = (px, pz, r) => coastAt(px, pz) > r && city.clear(px, pz, r + 3), taken = [];
    const spot = (i, r, spread = 1) => { for (let k = 0; k < 7; k++) { const a = h(i, k) * 6.283, d = Math.sqrt(h(i, k + 20)) * R * spread, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (land(px, pz, r + 4) && !taken.some((t) => (t[0] - px) ** 2 + (t[1] - pz) ** 2 < (t[2] + r) ** 2)) { taken.push([px, pz, r]); return [px, groundAt(px, pz) - 0.05, pz, a]; } } return null; };
    const rim = (n, fn) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + h(i, 9) * 0.3; for (let d = R * 1.5; d > R * 0.3; d -= 5) { const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (coastAt(px, pz) > -1) { if (city.clear(px, pz, 9)) fn(px, pz, a, i); break; } } } };
    if (kind === 'towers') for (let i = 0; i < R / 15; i++) { const p = spot(i, 21, 0.85); if (p) { put(i % 3 ? 'tower0' : 'tower1', slot, p[0], p[1], p[2], h(i, 40) * 6.28, { tint: VILLA[i % 6], k: 0.62 + h(i, 41) * 0.4, sy: 0.8 + h(i, 42) * 0.5 }); lamp(slot, p[0], p[2], 40, [0xffc070, 0xff8fb0, 0x8fe0ff][i % 3], 5); } }
    if (kind === 'resort') { const p = spot(1, 40, 0.3) || spot(2, 34, 0.5); if (p) { put('resort', slot, p[0], p[1], p[2], Math.atan2(-900 - p[0], -4900 - p[2]) + (z < -6000 ? 0.4 : 0), { tint: 0xf4d8c4, k: 0.86 }); lamp(slot, p[0], p[2], 24, 0xff8fb0, 5); lamp(slot, p[0] + 22, p[2], 24, 0xffc070, 4); } }
    if (kind === 'light') { put('light', slot, x, 3, z, 0, { k: 1.12 }); taken.push([x, z, 8]); lamp(slot, x, z, 26, 0xfff0c0, 4); shine(slot, x, z); }
    if (kind === 'villas') for (let i = 0; i < 4; i++) { const p = spot(i, 14, 0.7); if (p) put(['villaA', 'villaB', 'villaC'][i % 3], slot, p[0], p[1], p[2], p[3], { tint: VILLA[i] }); }
    if (kind === 'village' || kind === 'light' || kind === 'resort') { for (let i = 10; i < 10 + R / 9; i++) { const p = spot(i, 8, 0.95); if (p) { put(ANY.stilts[i % 3], slot, p[0], p[1], p[2], Math.atan2(p[0] - x, p[2] - z), { tint: HOUSE[i % 9] }); if (i % 2) lamp(slot, p[0], p[2], 6, 0xffb870, 1.6); } } rim(4, (px, pz, a) => put('dock', slot, px, 0, pz, Math.atan2(Math.cos(a), Math.sin(a)))); }
    for (let i = 40; i < 40 + (R / (kind === 'wild' ? 2.6 : 4.2)) / this.gap; i++) { const p = spot(i, 3.6, 1), t = kind === 'wild' ? ['pine', 'almond', 'grape', 'almond', 'poinciana'] : ['almond', 'coconut', 'grape', 'coconut', 'poinciana']; if (p) put(t[i % 5], slot, p[0], p[1], p[2], p[3], { k: 1 + h(i, 43) * 0.6 }); }
    rim(Math.round(R / 5.4 / this.gap), (px, pz, a, i) => { if (i % 3) put('mangrove', slot, px, Math.min(0.2, groundAt(px, pz)), pz, a, { k: 0.9 + h(i, 44) * 0.6 }); else put('coconut', slot, px - Math.cos(a) * 8, groundAt(px - Math.cos(a) * 8, pz - Math.sin(a) * 8) - 0.1, pz - Math.sin(a) * 8, a); });
  }

  /** The railway that a storm took, beside the seven miles: arches, trusses and holes, on the left of the road. People still fish from it. */
  oldBridge(slot) {
    const r = this.x.city.byId.keys, p = {}, OUT = 40, plan = [];
    for (let s = 6900, i = 0; s < 9440; s += 40, i++) { const h = hash(41, i); plan.push(i % 23 === 11 || i % 23 === 12 ? null : i % 23 === 10 ? 'broken' : i % 23 === 13 ? 'stump' : i % 9 > 5 ? 'truss' : h < 0.06 ? 'stump' : 'arches'); }
    for (let i = 0; i < plan.length; i++) {
      const k = plan[i], s = 6900 + i * 40; if (!k) continue;
      r.toWorld(s, -(r.wallAt(s, -1) + OUT), p); if (coastAt(p.x, p.z) > -8 || !this.x.city.clear(p.x, p.z, 6)) continue;
      const { x, z, h } = p, a = r.toWorld(s - 20, -(r.wallAt(s - 20, -1) + OUT), {}), b = r.toWorld(s + 20, -(r.wallAt(s + 20, -1) + OUT), {}), ry = Math.atan2(b.x - a.x, b.z - a.z), at = slot + (i >> 3), side = [Math.cos(ry), -Math.sin(ry)], on = [Math.sin(ry), Math.cos(ry)];
      this[k].put(at, x, 0, z, ry, 1, 0xffffff, 0, { sz: Math.hypot(b.x - a.x, b.z - a.z) / 40 });
      if (k === 'arches' && hash(42, i) < 0.55) for (const u of [-9, 6]) { const e = hash(43, i, u) < 0.5 ? 1 : -1; this.anglers.put(at, x + side[0] * e * 2.1 + on[0] * u, 7.2, z + side[1] * e * 2.1 + on[1] * u, ry + (e * Math.PI) / 2, 1); }
      if (k !== 'truss' && hash(44, i) < 0.4) this.gull.put(at, x + on[0] * -14, k === 'stump' ? 5.2 : 7.2, z + on[1] * -14, h);
    }
  }

  // ---------------------------------------------------------------- one chunk

  fill(c) {
    this.used.length = 0;
    const kit = c.zone.kit, i = c.i;
    if (kit === 'keywest') for (const side of [-1, 1]) this.town(c, side);
    else if (kit === 'keys') for (const side of [-1, 1]) this.key(c, side, i < 43 ? (side < 0 ? LEFT : RIGHT)[i - 8] : (side < 0 ? LOWL : LOWR)[i - 59]);
    else if (kit === 'islands') for (const side of [-1, 1]) this.villas(c, side, true);
    else if (kit === 'causeway') for (const side of [-1, 1]) this.villas(c, side, false);
    else for (const side of [-1, 1]) if (c.road.isDeck((c.s0 + c.s1) / 2)) this.verge(c, side, 'overseas'); else this.key(c, side, 'bwbt'[(i + (side > 0 ? 1 : 0)) % 4]); // where a bridge comes ashore
    for (const side of [-1, 1]) this.water(c, side, kit);
  }

  /** The strip right beside the kerb: palms, sea grape, agave, sea oats, and the small life of the place. */
  verge(c, side, kit) {
    const town = kit === 'keywest', smart = kit === 'islands', dense = this.scale > 0.7;
    for (let s = c.s0 + 6, n = 0; s < c.s1; s += 6.5, n++) {
      if (c.road.isDeck(s)) continue;
      const h = c.rnd(), q = n % 4;
      if (q === 1) this.grow(c, smart ? 'royal' : town ? (n % 8 === 1 ? 'coconut' : 'sabal') : h < 0.7 ? 'coconut' : 'sabal', s, side, smart ? 2.6 : 3.2 + h * 0.8, smart ? 0.8 : 0.85);
      else if (q === 3) { if (smart || town) this.stand(c, 'bed', s, side, 2.9 + h * 0.6, { tint: this.pick(c, FLOWER), tall: 2, turn: h * 0.2 - 0.1 }); else this.grow(c, h < 0.5 ? 'grape' : h < 0.75 ? 'bloom' : 'palmetto', s, side, 4.4 + h * 2, 0.8, 3); }
      else if (!town) for (const out of [2.4 + h * 1.2, 5.2 + h * 2.6, 9 + h * 4]) if (c.rnd() < 0.62) this.grow(c, 'low', s + h * 3, side, out, 1, 2);
      if (!town && !smart && h < 0.6) this.grow(c, h < 0.36 ? 'shrub' : 'low', s + 2 + h * 3, side, 8 + c.rnd() * 9, 0.95, 3); // no bare lawn behind the rail
      if (dense) for (let k = 0; k < (town ? 1 : 4); k++) { const out = 1.9 + c.rnd() * (town ? 2 : 11); this.grow(c, 'tuft', s + c.rnd() * 6, side, out, 1.3, 1); }
      if (h > 0.9 && town) this.stand(c, 'rooster', s + 3, side, 2.2, { tall: 1, turn: h * 40 });
      if (h > 0.55 && h < 0.72 && (town || smart)) this.stand(c, 'people', s + 2.4, side, 2.2, { tint: this.pick(c, SHIRT), tall: 2, turn: Math.PI / 2 + (h > 0.63 ? Math.PI : 0) });
      if (h < 0.05 && town) this.stand(c, h < 0.025 ? 'bench' : 'bike', s + 2, side, 2.4, { tall: 2, turn: h < 0.025 ? Math.PI : 1.4, tint: this.pick(c, FLOWER) });
    }
    if (kit === 'keys' || kit === 'overseas') { const s = Math.ceil(c.s0 / 400) * 400; if (side > 0 && s < c.s1 && !c.road.isDeck(s) && this.room(c, s, 1, 1.3, 0.3, 2)) { c.spot(s, 1, 1.3, P); this['mile' + Math.min(3, Math.floor((s / c.road.len) * 4))].put(c.slot, P.x, P.y, P.z, P.h + Math.PI, 1); } }
  }
  /** Everything between the buildings and the sea: groves, back gardens, more houses, and the shore itself. */
  back(c, side, from, { wild = 0.7, tree = 'tree', homes = 'stilts' } = {}) {
    const { city } = c.road;
    for (let s = c.s0 + 9; s < c.s1 - 4; s += 11.5 * this.gap) {
      const end = this.shore(c, s, side); if (!end) continue;
      for (let out = from + c.rnd() * 6; out < end - 14; out += 12 * this.gap) {
        const h = c.rnd();
        if (h < wild) { this.grow(c, h < wild * 0.24 ? 'coconut' : tree, s + h * 5, side, out, 1.15); if (h < wild * 0.6) this.grow(c, 'shrub', s + 4 + h * 5, side, out + 5, 1, 4); }
        else this.stand(c, h > 0.92 && homes === 'stilts' ? 'cottage' : homes, s, side, out, { tint: this.pick(c, HOUSE), turn: h > 0.85 ? Math.PI / 2 : h * 0.2 });
      }
      // the shore: mangroves with their feet in the water, or sand, palms and a dock
      const h = c.rnd(), p = c.road.toWorld(s, side * (c.road.wallAt(s, side) + end + 4), {}), y = Math.min(0.3, groundAt(p.x, p.z));
      // Miami Beach dresses its own shore, and no other road may get a tree on it
      let beach = false; city.around(p.x, p.z, 125, (road) => { if (road.id === 'beach') beach = true; });
      if (beach) continue;
      if (h < 0.62) for (const d of [0, 6]) { const x = p.x + Math.sin(p.h) * d, z = p.z + Math.cos(p.h) * d; if (city.clear(x, z, 4)) this.mangrove.put(c.slot, x, y, z, h * 40 + d, 0.8 + h * 0.6); }
      else { this.grow(c, 'coconut', s, side, end - 8, 0.95); if (h > 0.84 && city.clear(p.x, p.z, 4) && city.clear(p.x + Math.cos(p.h) * -side * 14, p.z + Math.sin(p.h) * side * 14, 4)) { this.dock.put(c.slot, p.x, 0, p.z, p.h - (side * Math.PI) / 2, 1); this.streak.put(c.slot, p.x, 0, p.z, 0, 1, 0xffc88a, 0, { sx: 0.8, sy: 2.2 }); } }
    }
  }

  /** Key West: shops and saloons shoulder to shoulder on Duval Street, conch houses round them, lanes running back to the sea. */
  town(c, side) {
    const lane = c.s0 + (side < 0 ? 112 : 50) + (c.i % 3) * 6, front = { gallery: [17.8, 10.4], cigar: [14, 10.8], heron: [14.4, 9.6], hank: [16, 10.4], inn: [18.6, 10.2], captain: [13.6, 14.6], bahama: [15.4, 14.8], eyebrow: [12.8, 14.6], shotgun: [8.6, 14.6], temple: [12.8, 14.8], turret: [14, 14.8], cottage: [11.9, 14] };
    // a lane with houses down both sides
    if (this.room(c, lane, side, 8, 4, 4)) {
      for (const out of [26, 74]) this.ground(c, lane, side, out, 3, 24, 'tar', TAR);
      for (let k = 0; k < 6; k++) for (const e of [-1, 1]) { const out = 33 + k * 15, h = c.rnd(); this.stand(c, 'conchs', lane + e * 13.4, side, out, { turn: e * side * 1.5708, tint: this.pick(c, HOUSE) }); if (h > 0.4) this.stand(c, h > 0.85 ? 'cart' : 'car', lane + e * 1.5, side, out - 7, { turn: h > 0.7 ? 0 : Math.PI, tint: this.pick(c, CARS), tall: 3 }); if (k < 5) this.grow(c, h < 0.4 ? 'poinciana' : 'coconut', lane + e * 6, side, out + 7, 0.9); }
      this.stand(c, 'scooter', lane + 6.4, side, 4, { tall: 2, tint: this.pick(c, CARS) });
    }
    const paved = [], busy = c.i > 1 && c.i < 7, big = busy ? ['gallery', 'heron', 'cigar', 'hank', 'inn', 'gallery', 'captain', 'bahama', 'temple'] : ['gallery', 'heron', 'captain', 'cottage', 'eyebrow', 'shotgun', 'turret', 'temple', 'bahama', 'shotgun'];
    for (let s = c.s0 + 1, last = ''; s < c.s1 - 7;) {
      let k = this.pick(c, big); if (k === last) k = big[(big.indexOf(k) + 3) % big.length];
      if (s + front[k][0] > c.s1) k = s + 11.9 > c.s1 ? 'shotgun' : 'cottage';
      k = this.same[k] || k; const [w, out] = front[k], m = s + w / 2, h = c.rnd();
      if (Math.abs(m - lane) < w / 2 + 4) { s = lane + 5; continue; }
      const shop = out < 12, ok = this.stand(c, k, m, side, out, { tint: this.pick(c, HOUSE) });
      if (ok) {
        last = k;
        if (shop) { if (this.ground(c, m, side, 4.4, w / 2 + 0.3, 2.5, 'pave', PALE)) paved.push(m - w / 2 - 1, m + w / 2 + 1); this.stand(c, 'people', m - w * 0.36, side, 2.5, { tall: 2, tint: this.pick(c, SHIRT), turn: 1.57 }); if (h < 0.5) this.stand(c, h < 0.25 ? 'scooter' : 'bike', m + 1, side, 2.4, { tall: 2, turn: 0.3, tint: this.pick(c, CARS) }); this.stand(c, 'people', m + w * 0.3, side, 2.7, { tall: 2, tint: this.pick(c, SHIRT), turn: h * 20 }); }
        else { // a picket fence with a gap for the path, something in flower on both sides
          for (let u = -w / 2 + 1.6; u < w / 2 - 1.2; u += 3) if (Math.abs(u) > 1.4 && c.free(m + u, side, 5.4, 1, 1.5)) { c.spot(m + u, side, 5.4, P); this.fence.put(c.slot, P.x, P.y, P.z, P.h + (side * Math.PI) / 2, 1, h < 0.75 ? 0xf6f4ee : HOUSE[(c.i + 2) % 9]); }
          for (const u of [-w / 2 + 1.4, w / 2 - 1.4]) this.grow(c, h < 0.5 ? 'bloom' : 'hibiscus', m + u, side, 7, 0.9, 3); this.grow(c, 'bloom', m + 2.6, side, 6.8, 0.7, 2); this.grow(c, h < 0.5 ? 'coconut' : 'sabal', m - w / 2, side, 8.4, 0.8);
        }
      } else if (this.grow(c, 'poinciana', s + 4, side, 9, 1.1)) this.grow(c, 'bloom', s + 9, side, 6.4, 0.9, 3);
      s += (ok ? w : 9) + c.rnd() * 1.4;
    }
    this.x.crowd?.walk(c, side, 2.05, 6.85, (s) => { for (let k = 0; k < paved.length; k += 2) if (s > paved[k] && s < paved[k + 1]) return 0.115; return 0.02; }, { kerb: -1, busy: busy ? 21 : 6, cap: 3.12, pass: [[lane - 4, lane + 4]] });
    if (busy && (c.i + (side > 0 ? 1 : 0)) % 2) for (let s = c.s0 + 12; s < c.s1 - 8; s += 21) if (c.free(s, side, 3.5, 0.3, 6)) { c.spot(s, side, 3.5, P); this.x.fairy.street(c.slot, P.x, P.y, P.z, P.h + Math.PI / 2, 21); }
    for (let s = c.s0 + 12; s < c.s1 - 6; s += 14.6) { const h = c.rnd(); if (h < 0.62) this.stand(c, 'conchs', s, side, 35 + h * 4, { tint: this.pick(c, HOUSE), turn: h > 0.4 ? 3.14 : 0 }); else this.grow(c, h < 0.76 ? 'poinciana' : h < 0.84 ? 'banyan' : 'almond', s, side, 34 + h * 4, 1.1); }
    this.verge(c, side, 'keywest'); this.back(c, side, 50, { wild: 0.6, homes: 'conchs' });
  }

  /** The power line follows the road from pole to pole, wherever there is ground of our own to stand on: a link starts and ends inside another road. */
  power(c) {
    const w = 1.9, ok = (s) => s >= 0 && s <= c.road.len && !c.road.isDeck(s) && c.free(s, -1, w, 0.4, 14), wire = (s) => ok(s) && ok(s + 20) && ok(s + 40);
    for (let s = Math.ceil(c.s0 / 40) * 40; s < c.s1; s += 40) {
      if (!ok(s)) continue;
      const on = wire(s); if (!on && !wire(s - 40)) continue;
      const q = c.road.toWorld(s + 40, -(c.road.wallAt(Math.min(s + 40, c.road.len), -1) + w), {}); c.spot(s, -1, w, P); const ry = Math.atan2(q.x - P.x, q.z - P.z);
      if (on) this.line.put(c.slot, P.x, P.y, P.z, ry, 1, 0xffffff, 0, { sz: Math.hypot(q.x - P.x, q.z - P.z) / 40 }); else this.pole.put(c.slot, P.x, P.y, P.z, ry);
      this.used.push([P.x, P.z, 0.5]);
    }
  }

  /** A stretch of the Keys: what its letter says, then whatever grows in between. */
  key(c, side, letter) {
    const theme = THEMES[letter], low = c.i > 50, flat = { sand: ['sand', 0xffffff], layby: ['shell', SHELL], pave: ['pave', PALE] };
    if (side < 0) this.power(c);
    if (theme) for (const [name, ds, out, a, b] of theme) {
      const s = side < 0 ? c.s0 + ds : c.s0 + 160 - ds; if (s > c.s1 - 1) continue;
      if (flat[name]) { if (!this.taken(c, s, side, out, b)) this.ground(c, s, side, out, a, b, ...flat[name]); }
      else if (name === 'fences') { for (let u = -4.5; u <= 4.5; u += 3) if (Math.abs(u) > 1 && c.free(s + u, side, out, 1, 1.5)) { c.spot(s + u, side, out, P); this.fence.put(c.slot, P.x, P.y, P.z, P.h + (side * Math.PI) / 2, 1, 0xf6f4ee); } }
      else if (name === 'canal' || name === 'pond') {
        if (!c.free(s, side, out, b + 2, 8)) continue;
        if (name === 'pond') { this.ground(c, s, side, out, a + 3, b + 3, 'sand', 0xd8c8a4); if (this.ground(c, s, side, out, a, b, 'pond', 0x2f6a5c)) { for (let k = 0; k < 9; k++) this.reeds.put(c.slot, ...this.edge(c, s, side, out, a, b, k * 0.7), k, 1.2); } for (let k = -3; k <= 3; k++) this.used.push([...this.world(c, s + (k * a) / 4, side, out), b * 0.8]); }
        else for (const e of [-0.5, 0.5]) {
          if (!this.ground(c, s + e * a, side, out, a / 2, b, 'pool', WATER)) continue;
          c.spot(s + e * a, side, out, P); const ry = P.h + (side * Math.PI) / 2, y = Math.min(P.y, 3.12) + 0.4, fx = Math.sin(ry), fz = Math.cos(ry); for (const f of [-1, 1]) this.pave.put(c.slot, P.x + fx * f * (b + 0.4), y, P.z + fz * f * (b + 0.4), ry, 1, PALE, 0, { sx: a / 2, sz: 0.4 });
          for (let k = -1; k <= 1; k++) { const [x, z] = this.world(c, s + e * a + k * 17, side, out - b + 2.4), kind = k ? (k > 0 ? 'skiff' : 'console') : 'cruiser'; this[kind].put(c.slot, x, 3.26, z, P.h + (k ? 0 : Math.PI), k ? 1 : 0.8, this.pick(c, SAILS), 0, { bob: 0.4 }); } for (let k = -3; k <= 3; k++) this.used.push([...this.world(c, s + e * a + k * 11, side, out), b * 0.9]);
        }
      } else this.stand(c, name, s, side, out, { tint: this.pick(c, name === 'car' || name === 'cart' || name === 'scooter' ? CARS : name === 'people' ? SHIRT : name === 'bougain' ? FLOWER : HOUSE), turn: name === 'hoarding' ? side * 0.9 : name === 'pylon' ? Math.PI / 2 : name === 'car' ? 1.5708 : name === 'people' ? c.rnd() * 6 : name === 'anglers' ? Math.PI : name === 'bench' ? Math.PI : (c.rnd() - 0.5) * 0.14, tall: name === 'people' || name === 'car' ? 2 : 12 });
    }
    this.verge(c, side, 'keys');
    for (let s = c.s0 + 8; s < c.s1 - 5; s += 9 * this.gap) { const h = c.rnd(), n = h < 0.3 ? 'coconut' : h < 0.4 ? 'poinciana' : h < 0.52 ? 'bloom' : h < 0.72 ? (low ? 'pine' : 'grape') : h < 0.86 ? 'shrub' : 'tree'; this.grow(c, n, s, side, 12 + h * 16, 1.05); if (c.rnd() < 0.6) this.grow(c, 'shrub', s + 4, side, 14 + c.rnd() * 14, 1, 4); }
    this.back(c, side, 30, { wild: low ? 0.86 : 0.76, tree: low && c.i % 3 ? 'pine' : 'tree' });
  }
  world(c, s, side, out) { c.road.toWorld(s, side * (c.road.wallAt(s, side) + out), Q); return [Q.x, Q.z]; }
  edge(c, s, side, out, a, b, t) { c.spot(s + Math.cos(t) * a, side, out + Math.sin(t) * b, Q); return [Q.x, Math.min(Q.y, 3.12), Q.z]; }

  /** Causeway islands: villas behind walls, royal palms, docks with a boat at the end. smart: the Venetian Islands. */
  villas(c, side, smart) {
    const V = ['villaA', 'villaC', 'villaB'], { city } = c.road;
    for (let s = c.s0 + 16, n = c.i * 2 + (side > 0 ? 1 : 0); s < c.s1 - 10; s += 34, n++) {
      if (c.road.isDeck(s) && c.road.elev(s) > 5.6) continue;
      const end = this.shore(c, s, side, 200); if (!end && !c.free(s, side, 30, 14)) continue;
      const garden = smart && n % 5 === 4, out = end ? Math.min(34, Math.max(26, end - 34)) : 32;
      if (garden) { this.stand(c, 'art', s, side, 16, { k: 0.8 }); this.stand(c, 'people', s + 9, side, 9, { tall: 2, tint: SHIRT[1], turn: 2 }); this.stand(c, 'banyan', s + 2, side, 40); for (const d of [-12, -8, 8, 12]) this.grow(c, 'bloom', s + d, side, 12, 1, 3); continue; }
      if (!this.stand(c, V[n % 3], s, side, out, { tint: VILLA[(n * 5 + c.i) % 6] })) { this.grow(c, 'tree', s, side, 22, 1.2); continue; }
      this.ground(c, s + 6, side, 9.6, 2, 7, 'pave', PALE); this.stand(c, 'car', s + 6, side, 11, { turn: Math.PI, tint: this.pick(c, CARS), tall: 2 });
      for (const d of [-8.4, 15.4]) { const a = d < 0 ? 6 : 3; if (this.stand(c, 'wall', s + d, side, 6.6, { tint: VILLA[n % 6], tall: 3 })) for (const u of [-a, a - 3]) { c.spot(s + d + u, side, 6.1, P); this.bougain.put(c.slot, P.x, P.y - 0.02, P.z, P.h + (side * Math.PI) / 2, 0.8, this.pick(c, FLOWER)); } else this.grow(c, 'bloom', s + d, side, 5.4, 0.9, 3); } for (const d of [-16.4, 1.4, 16.4]) this.grow(c, 'royal', s + d, side, 13, 0.85);
      const p = c.road.toWorld(s + 5, side * (c.road.wallAt(s, side) + end + 1), {}), X = -Math.cos(p.h) * side, Z = Math.sin(p.h) * side; // out to sea
      if (end && [0, 9, 18].every((d) => city.clear(p.x + X * d, p.z + Z * d, 8))) { this.dock.put(c.slot, p.x, 0, p.z, p.h - (side * Math.PI) / 2); this[['cruiser', 'console', 'moored'][n % 3]].put(c.slot, p.x + Math.sin(p.h) * 5.6 + X * 10, 0, p.z + Math.cos(p.h) * 5.6 + Z * 10, p.h - (side * Math.PI) / 2, 1, this.pick(c, SAILS), 0, { bob: 0.7 }); for (const k of [-3, 4]) this.streak.put(c.slot, p.x + k, 0, p.z, 0, 1, k < 0 ? 0xffc88a : 0xa0e8ff, 0, { sx: 0.9, sy: 2.4 }); }
    }
    this.verge(c, side, smart ? 'islands' : 'causeway');
    for (let s = c.s0 + 8; s < c.s1 - 4; s += 10 * this.gap) { const h = c.rnd(); this.grow(c, h < 0.5 ? 'tree' : h < 0.75 ? 'coconut' : 'shrub', s, side, 14 + h * 30, 1.05); }
    this.back(c, side, 54, { wild: 0.9 });
  }

  /** Whatever is on, in and over the sea beside a bridge. */
  water(c, side, kit) {
    const deck = c.road.isDeck((c.s0 + c.s1) / 2), key = c.road.loop, h = () => c.rnd(), tint = () => this.pick(c, SAILS);
    if (!deck) return;
    const old = key && kit === 'overseas' && side < 0, near = old ? 62 : 24;
    // channel markers in pairs, lights that blink and lie on the water
    for (let s = c.s0 + 26; s < c.s1; s += 80) { const g = Math.round(s / 80) % 2 === 0; if (this.float(c, g ? 'green' : 'red', s, side, near - 4 + (g ? 0 : 3), { bob: 0 })) this.streak.put(c.slot, P.x, 0, P.z, 0, 1, g ? 0x36ff7a : 0xff3a2a, 0, { sx: 0.7, sy: 4 }); }
    const r = c.i % 6 + (side > 0 ? 3 : 0), busy = kit !== 'overseas', pod = h() * 6, way = r % 2 ? 1 : -1, at = c.s0 + 60 + h() * 50, line = h() * 6, high = c.road.elev(c.s0) + 2.2 + h() * 3;
    for (let k = 0; k < 4; k++) this.float(c, 'dolphin', at + (k % 2) * 3, side, near + 12 + k * 1.7, { a: 16, b: 34, w: 0.13 * way, ph: pod + k * 0.07, bob: 0 });
    for (let k = 0; k < 6; k++) this.float(c, 'bird', c.s0 + 80, side, near + 4, { a: 12, b: 60, w: 0.16 * (side > 0 ? 1 : -1), ph: line - k * 0.042 * (side > 0 ? 1 : -1), bob: 0.6, y: high + (k % 3) * 0.25, k: 1.25 }); // pelicans in a line
    this.float(c, 'skiff', c.s0 + 20 + h() * 40, side, near + 30 + h() * 30, { tint: tint(), turn: h() * 6, lamp: 0xffe6b8, bob: 1 }); this.float(c, r % 2 ? 'cruiser' : 'console', c.s0 + 110, side, near + 74 + h() * 40, { a: 26, b: 58, w: 0.1 * -way, ph: h() * 6, tint: tint() });
    for (let k = 0; k < 3; k++) this.float(c, 'sloop', c.s0 + 24 + k * 52, side, near + 96 + h() * 130, { a: 22 + h() * 20, b: 30 + h() * 26, w: 0.05 + h() * 0.03, ph: h() * 6, tint: tint(), lamp: k ? 0 : 0xffe6b8, high: 12, k: 1 + h() * 0.3 });
    if (r === 4) this.float(c, 'shrimper', c.s0 + 70, side, near + 170, { a: 20, b: 50, w: 0.03, ph: h() * 6, lamp: 0xffe6b8, high: 8 });
    if (r === 1) this.float(c, 'charter', c.s0 + 80, side, near + 110, { a: 24, b: 60, w: 0.06, ph: h() * 6, lamp: 0xffc070, high: 5 });
    for (let k = 0; k < 2; k++) { this.float(c, 'pots', c.s0 + 30 + k * 60 + h() * 9, side, near + 8 + h() * 26, { turn: h(), bob: 1 }); } this.float(c, 'buoy', c.s0 + 74, side, near + 20 + h() * 16, { tint: [0xe8702a, 0xf0c23a, 0xd83a2a][r % 3], bob: 1.6 });
    if (r % 3 === 0 || busy) for (let k = 0; k < 2; k++) this.float(c, 'jetski', c.s0 + 50 + k * 40, side, near + 26 + k * 12, { a: 15 + k * 6, b: 22 + k * 8, w: 0.6 - k * 0.14, ph: k * 2.4, tint: tint(), bob: 1.4 });
    if (r % 3 === 1 || busy) for (let k = 0; k < 3; k++) this.float(c, 'surfer', c.s0 + 40 + k * 30, side, near + 40 + k * 16, { a: 24, b: 16, w: 0.26 + k * 0.04, ph: k * 2, tint: tint(), bob: 1.2 });
    if (r % 3 === 2) for (let k = 0; k < 2; k++) this.float(c, 'kite', c.s0 + 50 + k * 60, side, near + 60 + k * 30, { a: 20, b: 34, w: 0.2 + k * 0.05, ph: k * 3, tint: tint(), bob: 1 });
    if (busy && r % 3 === 1) this.float(c, 'eight', c.s0 + 90, side, near + 16, { a: 9, b: 56, w: 0.08, ph: 1, tint: 0x9a3a2a, bob: 0.4 });
    if (r === 2 || r === 6) this.float(c, 'parasail', c.s0 + 80, side, near + 130, { a: 60, b: 80, w: 0.08, ph: h() * 6, tint: tint() });
    // farther out: mangrove islets on a sandbar, houses on piles, a storm refuge
    const id = c.road.id.length * 7 + c.road.id.charCodeAt(1), fix = (k) => hash(id, c.i * 2 + (side > 0 ? 1 : 0), k); // bars of sand lie in the same place on every setting: the sea knows where
    if (r % 4 === 1) this.islet(c, c.s0 + 70, side, near + 150 + fix(1) * 90);
    if (r % 4 === 3) this.float(c, 'refuge', c.s0 + 40, side, near + 90 + h() * 60, { turn: h() * 6, tint: this.pick(c, HOUSE), lamp: 0xff4a3a, high: 14 });
    for (let k = 0; k < 2; k++) { const s = c.s0 + 34 + k * 84 + fix(2) * 20, out = near + 40 + fix(3) * 130, n = 2 + Math.floor(fix(4) * 3); if (k === r % 2) continue; if (c.free(s, side, out, 11, 8, true)) { c.road.toWorld(s, side * (c.road.wallAt(s, side) + out), P); this.sand.put(c.slot, P.x, 0.16, P.z, P.h, 1, 0xf4ecd8, 0, { sx: 4.6, sz: 9.5, sy: 2 }); } else continue; for (let j = 0; j < n; j++) this.float(c, 'mangrove', s + (j - n / 2) * 4.4 + h() * 2, side, out + h() * 7 - 3, { turn: h() * 6, k: 0.6 + h() * 0.7, y: -0.1 }); } // mangroves come up in clumps
  }
  /** A bar of sand with mangroves, palms and birds on it. */
  islet(c, s, side, out) {
    if (!c.free(s, side, out, 26, 20, true) || this.taken(c, s, side, out, 26)) return;
    c.road.toWorld(s, side * (c.road.wallAt(s, side) + out), P); const { x, z, h } = P, u = c.rnd() * 6; this.sand.put(c.slot, x, 0.34, z, h, 1, 0xffffff, 0, { sx: 11, sz: 22, sy: 3.4 });
    for (let k = 0; k < 9; k++) { const a = u + k * 0.7, d = 5 + (k % 3) * 3; this[k % 4 === 3 ? 'coconut' : 'mangrove'].put(c.slot, x + Math.cos(a) * d * 0.7, 0.1, z + Math.sin(a) * d * 1.4, a * 3, 0.8 + (k % 4) * 0.16); }
    this.egret.put(c.slot, x + Math.cos(h) * 8.6, 0.3, z - Math.sin(h) * 8.6, u);
  }

  tick(time, cam) {
    // from a street behind the trees nobody sees the boats and the islands half a mile out
    const { x, y, z } = cam.position, inland = coastAt(x, z) > 60 && groundAt(x, z) + 9 > y; if (inland !== this.inland) { this.inland = inland; for (const [s, k] of this.craft) if (s) { s.reach = inland ? k : 1; s.dirty = true; } }
  }
}
const WILD = new Set(['coconut', 'royal', 'sabal', 'poinciana', 'banyan', 'almond', 'grape', 'mangrove', 'pine', 'art']);
