// Key West, the Keys, the Seven Mile Bridge, the causeways to the Keys and the Venetian Islands.
// The models are in keys-town, keys-wild, keys-sea and keys-grand; this file decides what stands where.
//
// Two kinds of placing. fill() dresses a chunk while it is alive. The landmarks, the islands in the bay and the ships are set
// out once, in slots of their own, because on the water you see them from roads whose chunks they don't belong to.
import * as THREE from 'three';
import { coastAt, groundAt } from '../land.js';
import { hash } from '../util.js';
import { Stock, kitMaterial, model } from './keys-build.js';
import { Art } from './keys-art.js';
import * as T from './keys-town.js';
import * as W from './keys-wild.js';
import * as S from './keys-sea.js';
import * as G from './keys-grand.js';

const { C, HOUSE } = T, FLOWER = [0xff4fa0, 0xffffff, 0xff7a3a, 0xffd23f, 0xc86bff, 0xff4a5e], CROWN = [0xff6a3a, 0xff4f4a, 0xb58aff, 0xffb84a, 0x6aa84a, 0xff7ab0], SAILS = [0xff5f8a, 0xffd34a, 0x2fc8c8, 0xff7a3a, 0xffffff, 0x8a7bff], VILLA = [0xffc9d2, 0xfff0c4, 0xc4ecdf, 0xffffff, 0xffd2b0, 0xd9d0ff], CARS = [0xff8a73, 0x63d6cf, 0xf6f2ea, 0xffd36b, 0x35507a, 0xd8483c, 0x9fd8a8];
const SAND = 0xf6e9c8, LAWN = 0x6fa356, PAVE = 0xc9b8ae, ROAD = 0x55525c, WATER = 0x25c4d0;
/** name: [maker, footprint radius, how far it is drawn, most copies in view, distance of the detailed version (0: only one version), moves] */
const STOCK = {
  cottage: [T.cottage, 6.2, 900, 160, 130], captain: [T.captain, 7.4, 420, 90, 120], eyebrow: [T.eyebrow, 7.2, 420, 90, 120], shops: [T.shops, 9.4, 430, 60, 0], saloon: [T.saloon, 9, 420, 40, 0], tiki: [T.tiki, 9, 350, 24, 0], dive: [T.dive, 10, 330, 16, 0], bait: [T.bait, 6.6, 280, 20, 0],
  motel: [T.motel, 18, 410, 16, 0], pylon: [T.pylon, 2.4, 340, 30], stilts: [T.stilts, 7.6, 900, 140, 130], trailers: [T.trailers, 11, 320, 24, 0], fuel: [T.fuel, 12, 290, 8], pie: [T.pie, 4.4, 220, 14, 0], hoarding: [T.hoarding, 5.8, 370, 24], wires: [T.wires, 0.6, 420, 60, 0], fence: [T.fence, 4.6, 140, 90], festoon: [T.festoon, 1, 340, 60],
  cinema: [T.cinema, 13, 900, 2], church: [T.church, 9, 900, 4], banyan: [W.banyan, 9, 350, 30, 0], blossom: [W.blossom, 3.4, 640, 150, 90], grove: [W.grove, 7.4, 900, 420, 0], mangrove: [W.mangrove, 4, 900, 420, 0], pines: [W.pines, 4, 800, 200, 80], coco: [W.palms, 1.4, 700, 260, 90], royal: [W.royal, 0.8, 600, 160, 0],
  tuft: [W.tuft, 0.9, 120, 260], bed: [W.bed, 1.9, 150, 140], bougain: [W.bougain, 2.8, 210, 90], chickens: [W.chickens, 0.8, 90, 14], deer: [W.deer, 1.6, 150, 16], posts: [W.posts, 1.8, 150, 60], crowd: [W.crowd, 1.9, 130, 24], couple: [W.couple, 0.7, 100, 60], scooters: [W.scooters, 2.4, 150, 24], cart: [W.cart, 1.5, 150, 30], car: [W.car, 2.6, 200, 80], pots: [W.pots, 3.2, 130, 20], gate: [W.gate, 6, 260, 30],
  islet: [W.islet, 30, 960, 30, 170], villaA: [G.villaA, 14, 900, 40], villaB: [G.villaB, 14.5, 900, 40], villaC: [G.villaC, 13, 900, 40], dock: [G.dock, 1.5, 420, 50, 0], marina: [G.marina, 30, 480, 6, 0],
  lightA: [G.lighthouse(false), 5, 960, 2, 220], lightB: [G.lighthouse(true), 5, 960, 4, 220], lobster: [G.lobster, 7, 450, 1], conch: [G.conch, 6, 600, 2], farPoint: [G.farPoint, 11, 420, 1], mileZero: [G.mileZero, 1.4, 300, 2], square: [G.square, 17, 420, 1], lagoon: [G.lagoon, 20, 480, 1, 0], stadium: [G.stadium, 44, 960, 1, 260], refuge: [G.refuge, 9, 960, 4],
  arches: [G.oldArches, 20, 900, 40, 150], truss: [G.oldTruss, 20, 900, 30, 170], broken: [G.oldBreak, 20, 900, 20, 150], toll: [G.tollhouse, 8, 900, 2], art0: [G.sculptures[0], 2.4, 420, 6], art1: [G.sculptures[1], 2.4, 420, 6], art2: [G.sculptures[2], 2.4, 420, 6], art3: [G.sculptures[3], 2.6, 420, 6], station: [G.station, 16, 900, 1], hangar: [G.hangar, 14, 900, 1], base: [G.seaplaneBase, 20, 900, 1], blimp: [G.blimp, 6, 960, 1, 300],
  tower0: [G.tower(0), 20, 980, 40, 260], tower1: [G.tower(1), 18, 980, 40, 260], resort: [G.resort, 34, 980, 6],
  skiff: [S.skiff, 4, 460, 70, 0, 1], cruiser: [S.cruiser, 8, 640, 40, 0, 1], sloop: [S.sloop, 5, 960, 90, 0, 1], schooner: [S.schooner, 14, 960, 8, 0, 1], jetski: [S.jetski, 2, 260, 24, 0, 1], surfer: [S.surfer, 2, 380, 24, 0, 1], kite: [S.kite, 3, 520, 14, 0, 1], parasail: [S.parasail, 6, 700, 6, 0, 1], eight: [S.eight, 8, 520, 8, 0, 1], tug: [S.tug, 10, 900, 6, 0, 1], seaplane: [S.seaplane, 7, 800, 12, 0, 1],
  dolphins: [S.dolphins, 4, 420, 16, 0, 1], flight: [S.flight, 8, 420, 16, 0, 1], red: [S.beacon(false), 1, 560, 40], green: [S.beacon(true), 1, 560, 40], buoy: [S.buoy, 1.2, 220, 40, 0, 1], liner: [S.liner, 95, 980, 5, 300, 1], tanker: [S.tanker, 85, 980, 3, 0, 1], cutter: [G.cutter, 24, 940, 2, 0, 1],
};
const LIGHT = new Set(['grove', 'mangrove']); // hundreds in view: one light version does for near and far
const COARSE = new Set(['cinema', 'church', 'lobster']); // one of a kind and seen from afar: only the full version, whatever the setting

/**
 * Landmarks on the shore: [model, road, station, side, metres beyond the kerb, half length along the road, half depth, extra].
 * The half sizes keep everything else out.
 */
const MARKS = [
  ['mileZero', 'keys', 150, 1, 3, 2, 2], ['farPoint', 'keys', 262, 1, 15, 12, 10], ['church', 'keys', 372, -1, 20, 8, 15], ['lightA', 'keys', 520, 1, 34, 12, 12], ['cottage', 'keys', 534, 1, 20, 7, 8], ['square', 'keys', 700, -1, 8.4, 18, 5], ['cinema', 'keys', 872, 1, 13, 12, 14], ['banyan', 'keys', 968, -1, 13, 11, 11],
  ['lobster', 'keys', 1996, -1, 13, 9, 9], ['lagoon', 'keys', 2560, -1, 17, 22, 26], ['hangar', 'keys', 3850, 1, 40, 18, 12], ['conch', 'keys', 4636, -1, 12, 7, 6], ['blimp', 'keys', 10860, -1, 62, 10, 8],
  ['lightB', 'keys', 9560, 1, 70, 10, 10, { tint: 0xe0342c }],
  ['toll', 'venetian', 852, 1, 13, 9, 7], ['station', 'macarthur', 1300, 1, 34, 18, 18], ['base', 'macarthur', 1420, -1, 40, 22, 14],
];
/** The same on the water: the stadium in its lagoon, ships at the quay, seaplanes on their moorings. extra.turn is measured from facing the road. */
const MOORED = [
  ['stadium', 'rickenbacker', 850, -1, 58, 46, 26, {}], ['liner', 'macarthur', 905, -1, 236, 98, 20, { turn: 1.57, lit: 1 }], ['liner', 'macarthur', 1345, -1, 318, 98, 20, { turn: 1.5, lit: 1 }], ['cutter', 'macarthur', 1292, 1, 142, 26, 8, { turn: 1.6 }], ['tug', 'macarthur', 800, -1, 186, 10, 6, { turn: 1.2 }], ['tug', 'macarthur', 1180, -1, 262, 10, 6, { turn: 1.9 }],
  ...[1392, 1414, 1438].map((s, i) => ['seaplane', 'macarthur', s, -1, 138 + i * 5, 7, 7, { turn: 2.6 + i * 0.3, tint: SAILS[i], bob: 0.5 }]), ['seaplane', 'macarthur', 1330, -1, 210, 1, 1, { y: 34, a: 70, b: 260, w: 0.16, turn: 1.57, tint: 0xffd34a, bob: 1 }], ['dock', 'macarthur', 1426, -1, 119, 2, 9, { turn: Math.PI }], ['dock', 'macarthur', 1302, 1, 122, 2, 9, { turn: Math.PI }],
  ['liner', 'fisher', 1650, 1, 330, 98, 20, { turn: 1.4, lit: 1 }], ['cutter', 'fisher', 1420, -1, 150, 26, 8, { turn: -1.2, a: 60, b: 160, w: 0.05 }],
];
/** Water laid into the land beside the road: [road, station, side, from, to (beyond the kerb), half length]. */
const BASINS = [['keys', 700, -1, 14.5, 96, 72], ['keys', 1690, -1, 24, 78, 44], ['keys', 2750, -1, 22, 84, 52], ['keys', 3640, -1, 22, 80, 50], ['keys', 4210, -1, 24, 74, 40], ['keys', 5480, -1, 22, 66, 46], ['keys', 6240, 1, 20, 62, 40], ['keys', 10220, -1, 22, 78, 50], ['keys', 11330, 1, 22, 84, 52], ['keys', 11830, -1, 24, 74, 40]];
/** What each 160 m of the Keys is, left side and right side, from chunk 8 on (see THEMES). Bridges and the seven miles between are left blank. */
const LEFT = 'tbm.Lsdbh.mctfsbmhwrtbsd.hms.bkt', RIGHT = 'csthfrbsdtwhsbpaah.tscbtr.d.wsmt', LOWL = 'ptdmnhntrbnsctbwt', LOWR = 'nshbtnrdnmsnfhsbc';
/** Things beside the road in each theme: [model, metres into the chunk, beyond the kerb, scale]. sand, lawn, pave: [kind, into, out, half length, half depth]. */
const THEMES = {
  t: [['sand', 40, 16, 26, 13], ['tiki', 38, 14], ['coco', 20, 9], ['coco', 58, 11], ['couple', 24, 6], ['pylon', 64, 6.5], ['pie', 84, 9], ['car', 74, 9.5], ['cart', 95, 7], ['bait', 112, 14], ['pots', 126, 12], ['hoarding', 146, 11], ['stilts', 30, 44], ['stilts', 52, 46], ['stilts', 86, 40], ['stilts', 108, 42], ['stilts', 134, 38]],
  h: [['motel', 40, 24], ['pylon', 66, 6.5], ['car', 74, 12], ['car', 78, 12], ['scooters', 88, 6], ['dive', 104, 15], ['blossom', 122, 9], ['tiki', 142, 14], ['stilts', 92, 44], ['stilts', 118, 42], ['stilts', 144, 44], ['banyan', 78, 34]],
  s: [['stilts', 12, 18], ['stilts', 32, 17], ['stilts', 54, 19], ['stilts', 76, 17], ['stilts', 98, 18], ['stilts', 120, 17], ['stilts', 144, 19], ['car', 22, 11], ['cart', 65, 10], ['car', 88, 10], ['car', 132, 11], ['canal', 80, 41, 78, 7], ['stilts', 20, 64], ['stilts', 42, 65], ['stilts', 66, 64], ['stilts', 90, 66], ['stilts', 112, 64], ['stilts', 136, 65], ['bougain', 43, 8], ['bougain', 109, 8]],
  d: [['dive', 22, 15], ['pave', 22, 6, 13, 4], ['car', 36, 9], ['bait', 48, 13], ['pots', 60, 11], ['tiki', 86, 15], ['sand', 86, 16, 18, 12], ['shops', 122, 14], ['cart', 107, 7], ['scooters', 134, 6], ['cottage', 148, 16], ['stilts', 30, 46], ['stilts', 60, 44], ['trailers', 104, 44], ['stilts', 140, 46]],
  b: [['sand', 80, 24, 72, 17], ['coco', 14, 10], ['coco', 26, 18], ['coco', 40, 9], ['tiki', 62, 24], ['couple', 34, 14], ['crowd', 50, 12], ['coco', 82, 11], ['coco', 96, 20], ['pie', 108, 9], ['coco', 124, 10], ['posts', 116, 20], ['coco', 140, 17], ['couple', 132, 13], ['cart', 74, 8], ['stilts', 24, 50], ['stilts', 54, 52], ['stilts', 100, 50], ['stilts', 132, 50]],
  r: [['trailers', 18, 17], ['trailers', 46, 19], ['trailers', 74, 17], ['car', 32, 9], ['car', 61, 9], ['trailers', 30, 42], ['trailers', 60, 44], ['lawn', 46, 20, 46, 16], ['blossom', 90, 10], ['pie', 104, 9], ['pylon', 116, 6.5], ['bait', 134, 14], ['pots', 148, 11], ['trailers', 92, 40], ['trailers', 122, 42], ['chickens', 58, 6]],
  f: [['fuel', 26, 15], ['car', 20, 13], ['car', 30, 19], ['shops', 62, 14], ['saloon', 86, 14], ['pave', 74, 6, 24, 3.4], ['scooters', 98, 6], ['cottage', 112, 16], ['eyebrow', 130, 16], ['captain', 148, 17], ['stilts', 40, 46], ['stilts', 74, 44], ['stilts', 104, 46], ['stilts', 136, 44]],
  c: [['captain', 14, 18], ['fence', 14, 7], ['eyebrow', 34, 17], ['blossom', 46, 8], ['cottage', 58, 16], ['fence', 58, 7], ['cottage', 74, 16], ['fence', 74, 7], ['saloon', 98, 14], ['pave', 98, 6, 11, 3], ['captain', 122, 17], ['fence', 122, 7], ['cottage', 144, 16], ['fence', 144, 7], ['stilts', 24, 44], ['cottage', 48, 42], ['stilts', 78, 44], ['cottage', 108, 42], ['stilts', 136, 44]],
  m: [['bait', 14, 14], ['tiki', 146, 14], ['car', 26, 9], ['pylon', 134, 6.5], ['coco', 30, 14], ['coco', 128, 12], ['posts', 44, 12], ['posts', 116, 12], ['couple', 60, 9], ['cart', 90, 8], ['crowd', 74, 9]],
  w: [['posts', 20, 10], ['mangrove', 34, 15], ['mangrove', 130, 14], ['coco', 60, 9], ['hoarding', 146, 11], ['posts', 104, 11], ['pond', 82, 34, 58, 18], ['mangrove', 50, 54], ['mangrove', 80, 56], ['mangrove', 112, 54], ['bait', 8, 16]],
  n: [['deer', 24, 8], ['pines', 12, 12], ['pines', 34, 14], ['pines', 48, 10], ['cottage', 70, 26], ['deer', 88, 9], ['pines', 96, 14], ['pines', 110, 11], ['trailers', 132, 24], ['pines', 150, 12], ['deer', 122, 9], ['stilts', 40, 40], ['stilts', 104, 42], ['pines', 60, 13], ['pines', 82, 16], ['pines', 24, 24], ['pines', 146, 38]],
  a: [['pave', 80, 6, 70, 3], ['coco', 20, 10], ['coco', 140, 10], ['car', 60, 12], ['car', 66, 12], ['bait', 110, 14], ['fence', 30, 14], ['fence', 42, 14]],
  p: [['pie', 14, 9], ['banyan', 36, 15], ['shops', 62, 14], ['blossom', 78, 8], ['saloon', 94, 14], ['pave', 78, 6, 26, 3], ['scooters', 107, 6], ['captain', 122, 18], ['dive', 146, 15], ['stilts', 30, 44], ['stilts', 64, 46], ['stilts', 98, 44], ['stilts', 134, 46]],
  k: [['hoarding', 12, 11], ['tiki', 40, 15], ['sand', 60, 18, 44, 15], ['bait', 66, 14], ['pots', 80, 12], ['pylon', 90, 6.5], ['coco', 24, 9], ['coco', 54, 24], ['coco', 100, 12], ['posts', 112, 10], ['skiffyard', 120, 14], ['stilts', 28, 46], ['stilts', 60, 44]],
  L: [['pie', 28, 9], ['car', 40, 9], ['pave', 76, 8, 22, 6], ['crowd', 66, 6], ['couple', 88, 6], ['shops', 118, 14], ['tiki', 146, 14], ['coco', 56, 14], ['coco', 96, 13], ['stilts', 34, 42], ['stilts', 112, 44], ['stilts', 140, 42]],
};
/** Islands out in the water, east and north of downtown: what is on them, and how big. */
const ISLANDS = [
  ['towers', 2330, -2230, 150], ['towers', 2560, -2080, 100], ['wild', 1080, -2240, 66], ['wild', -150, -2300, 110], ['village', -60, -2150, 74], ['villas', 2060, 760, 58], ['wild', 1700, -560, 90], ['village', 1900, -640, 80], ['light', 3080, -2250, 66], ['village', -1650, -4080, 90], ['wild', -1960, -4420, 130],
  ['wild', -450, -4400, 160], ['village', 250, -4750, 200], ['wild', 560, -4600, 140], ['village', 900, -5350, 110], ['wild', -200, -5750, 104], ['resort', 1500, -4200, 130], ['wild', 2850, -4300, 96], ['village', 2760, -5300, 130], ['resort', 650, -7000, 120], ['light', -1500, -6500, 110],
];
/** Open water: [model, east, north, heading in degrees, extra]. Nothing checks these against the roads, so keep the whole course clear of them (now 90 m or more). */
const AFLOAT = [
  ['tanker', 260, -7060, 80, { a: 420, b: 60, w: 0.016, tint: 0 }], ['tanker', 3560, -2620, 20, {}], ['liner', -420, -6860, 105, { a: 60, b: 260, w: -0.02 }], ['liner', 3900, -1500, 10, { a: 40, b: 380, w: 0.018 }], ['cutter', 2240, 640, 70, {}], ['cutter', 60, -6250, 95, { a: 120, b: 60, w: 0.05 }],
  ['tug', 1760, -1580, 60, { a: 90, b: 40, w: 0.05 }], ['tug', 3300, -2560, 20, {}], ['schooner', 1500, -2280, 60, { a: 110, b: 70, w: 0.035 }], ['schooner', -660, -6040, 30, { a: 90, b: 60, w: 0.04 }], ['schooner', 1150, 760, 0, { a: 80, b: 120, w: 0.03 }],
];

const P = {}, Q = {};
export class Keys {
  static kits = ['keys', 'keywest', 'overseas', 'causeway', 'islands'];

  constructor(ctx) {
    this.x = ctx; this.scale = ctx.graphics.sceneryScale; this.used = []; this.gap = Math.max(1, 1 / this.scale); // the lower settings plant thinner and see less far
    const see = Math.min(1, 0.45 + 0.55 * this.scale);
    const art = (this.art = new Art(ctx)), still = kitMaterial(ctx, art.tex), moving = kitMaterial(ctx, art.tex, true);
    for (const [name, [make, , far, max, near = 0, moves = 0]] of Object.entries(STOCK)) {
      const lod = near && !COARSE.has(name);
      this[name] = new Stock(ctx, model(make(art), !lod && !LIGHT.has(name)), moves ? moving : still, { far: far > 900 ? far : far * see, max, moves: !!moves, near: near * Math.min(1.3, 0.55 + 0.45 * this.scale), fine: lod ? model(make(art), true) : null, shadow: far > 600 && !moves });
    }
    this.craft = Object.entries(STOCK).filter(([, d]) => d[5] && d[1] < 20).map(([n]) => [this[n], 0.42]);
    for (const [n, k] of Object.entries({ red: 0.42, green: 0.42, islet: 0.42, refuge: 0.42, dock: 0.5, villaA: 0.4, villaB: 0.4, villaC: 0.4, mangrove: 0.55, grove: 0.72, coco: 0.75, stilts: 0.72, cottage: 0.66, blossom: 0.8 })) this.craft.push([this[n], k]);
    // ground: a slab and a disc one metre across, stretched to fit; water to lay in it; streaks of light
    this.slab = new Stock(ctx, model((b) => b.box(0, -0.5, 0, 1, 0.62, 1, 0xffffff, [0, 1, 9, 0])), still, { far: 520, max: 420 });
    this.disc = new Stock(ctx, model((b) => { b.oval(0, 0.1, 0, 1, 1, 0xffffff, [0, 1, 9, 0], 20, 0); }), still, { far: 520, max: 200 });
    this.pool = new Stock(ctx, model((b) => { b.quad([-1, 0.17, 1], [1, 0.17, 1], [1, 0.17, -1], [-1, 0.17, -1], 0xffffff, [0.08, 1, 7, 0]); }), still, { far: 700, max: 30 });
    this.pond = new Stock(ctx, model((b) => { b.oval(0, 0.17, 0, 1, 1, 0xffffff, [0.08, 1, 7, 0], 24, 0.25); }), still, { far: 700, max: 30 });
    this.streak = new Stock(ctx, S.streak(), S.streakMaterial(ctx), { far: 900, max: this.scale < 0.7 ? 160 : 420, order: 1 });
    this.beams = new Stock(ctx, S.beam(), S.beamMaterial(ctx), { far: 960, max: 6, order: 2 });
    this.shallows = new S.Shallows(ctx);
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
    c.road.toWorld(s, side * (c.road.wallAt(s, side) + out), Q);
    for (const u of this.used) if ((u[0] - Q.x) ** 2 + (u[1] - Q.z) ** 2 < (u[2] + r) ** 2) return false;
    if (!c.free(s, side, out, r, tall, water)) return false;
    this.used.push([Q.x, Q.z, r]);
    return true;
  }
  /** Stand a model beside the road, facing it. turn: radians away from that. Returns true if there was room. */
  stand(c, name, s, side, out, o = {}) {
    const r = STOCK[name][1] * (o.k || 1);
    if (!o.sure && !this.room(c, s, side, out, r, o.tall ?? 14)) return false;
    c.spot(s, side, out, P);
    this[name].put(c.slot, P.x, P.y + (o.dy || 0), P.z, P.h + (side * Math.PI) / 2 + (o.turn || 0), o.k || 1, o.tint ?? 0xffffff, o.v || 0, o);
    if (r > 3.5 && r < 16 && out < 60 && !o.sure) this.x.contact(c, s, side, out, r * 1.25, r * 1.25);
    return true;
  }
  /** Something on or above the water. o: tint, bob, and a, b, w, ph for the course it follows. */
  float(c, name, s, side, out, o = {}) {
    const wide = STOCK[name][1] + (o.a || 0), long = o.b || 0; // courses are long and narrow, along the road
    for (let d = -long; d <= long; d += long || 1) if (this.taken(c, s + d, side, out, wide) || !c.free(s + d, side, out, wide, 60, true)) return false;
    c.road.toWorld(s, side * (c.road.wallAt(s, side) + out), P);
    this[name].put(c.slot, P.x, o.y || 0, P.z, P.h + (o.turn || 0), o.k || 1, o.tint ?? 0xffffff, 0, o);
    if (o.lamp) this.streak.put(c.slot, P.x, 0, P.z, 0, 1, o.lamp, 0, { sx: 0.9, sy: o.high || 3 });
    return true;
  }
  ground(c, s, side, out, l, d, tint, round = false, stock = null) {
    c.spot(s, side, out, P); (stock || (round ? this.disc : this.slab)).put(c.slot, P.x, Math.min(P.y, 3.12), P.z, P.h + (side * Math.PI) / 2, 1, tint, 0, round ? { sx: l, sz: d } : { sx: l * 2, sz: d * 2 });
  }
  pick(c, list) { return list[Math.floor(c.rnd() * list.length) % list.length]; }
  /** Metres beyond the kerb to the shore (out to `most`), or 0 if there is none or the road itself is over water. */
  shore(c, s, side, most = 230) { const w = c.road.wallAt(s, side); c.road.toWorld(s, side * (w + 6), Q); if (coastAt(Q.x, Q.z) < 7) return 0; for (let out = 16; out < most; out += 8) { c.road.toWorld(s, side * (w + out), Q); if (coastAt(Q.x, Q.z) < 5) return out; } return 0; }

  // ---------------------------------------------------------------- set out once

  setOut() {
    const { city } = this.x, kept = (this.kept = []); let slot = 40;
    const put = (name, at, x, y, z, ry, o = {}) => this[name].put(at, x, y, z, ry, o.k || 1, o.tint ?? 0xffffff, o.v || 0, o);
    const lamp = (at, x, z, h, tint, w = 1.4, y = 0) => this.streak.put(at, x, y, z, 0, 1, tint, 0, { sx: w, sy: h });
    for (const [name, id, s, side, out, l, d, o = {}] of MARKS) {
      const r = city.byId[id], p = r.toWorld(s, side * (r.wallAt(s, side) + out), {}); kept.push({ road: id, s, side, a: out - d, b: out + d, l });
      put(name, slot, p.x, 3.08, p.z, p.h + (side * Math.PI) / 2, o);
      if (name.startsWith('light')) for (const f of [0, 1]) this.beams.put(slot, p.x, 31.5, p.z, 0, 1, 0xffffff, f);
    }
    slot++;
    for (const [name, id, s, side, out, l, d, o] of MOORED) {
      const r = city.byId[id], p = r.toWorld(s, side * (r.wallAt(s, side) + out), {}), ry = p.h + (side * Math.PI) / 2 + (o.turn || 0); kept.push({ road: id, s, side, a: out - d, b: out + d, l });
      put(name, slot, p.x, o.y || 0, p.z, ry, { bob: name === 'liner' || name === 'stadium' ? 0 : 0.4, ...o });
      if (o.lit) for (let i = -2; i <= 2; i++) lamp(slot, p.x + Math.sin(ry) * i * 34, p.z + Math.cos(ry) * i * 34, 22, [0xffc070, 0xff6fb0, 0xffe2b0][(i + 2) % 3], 3); else if (name === 'stadium') for (const i of [-24, 0, 24]) lamp(slot, p.x + Math.cos(ry) * i, p.z - Math.sin(ry) * i, 8, 0xff9ad0, 2);
    }
    slot++;
    for (const [id, s, side, a, b, l] of BASINS) { // a harbour or a pond let into the land, with a quay round it
      const r = city.byId[id], at = (ds, out) => r.toWorld(s + ds, side * (r.wallAt(s, side) + out), {}), m = at(0, (a + b) / 2), ry = m.h + (side * Math.PI) / 2; kept.push({ road: id, s, side, a, b, l: l + 1 });
      const X = Math.cos(ry), Z = -Math.sin(ry), fx = Math.sin(ry), fz = Math.cos(ry), D = (b - a) / 2, spot = (x, z) => [m.x + X * x + fx * z, m.z + Z * x + fz * z];
      this.slab.put(slot, m.x, 3.02, m.z, ry, 1, 0xd8cbb8, 0, { sx: l * 2 + 5, sz: D * 2 + 5 }); this.pool.put(slot, m.x, 3.02, m.z, ry, 1, WATER, 0, { sx: l, sz: D });
      const big = l > 60, [px, pz] = spot(0, D - 3); if (!big) put('marina', slot, px, 2.35, pz, ry, { k: Math.min(1, l / 34) });
      const n = big ? 9 : 10; for (let i = 0; i < n; i++) { // boats in their berths
        const u = big ? (i - 4) * (l / 5) : -26 * (l / 34) + (i >> 1) * 13 * Math.min(1, l / 34) + (i % 2 ? 3.3 : -3.3) + 0, v = big ? D - 22 - (i % 3) * 17 : D - 12 - ((i * 7) % 3) * 6, [x, z] = spot(u, v), kind = big ? ['sloop', 'cruiser', 'schooner', 'sloop', 'skiff'][i % 5] : ['cruiser', 'skiff', 'sloop', 'skiff', 'cruiser'][i % 5];
        put(kind, slot, x, 3.2, z, ry + (big ? 1.2 + i * 0.5 : i % 2 ? 0 : Math.PI), { tint: SAILS[(i + (s | 0)) % 6], bob: 0.5, k: kind === 'schooner' ? 0.9 : 1 }); if (i % 2) lamp(slot, x, z, 4, 0xffc88a, 0.7, 3.12);
      }
      if (big) for (let i = -3; i <= 3; i++) { const [x, z] = spot(i * 20, D + 0.6); put('festoon', slot, x, 3.1, z, ry); if (i % 2) { const [a1, a2] = spot(i * 21, D - 2); put('posts', slot, a1, 3.1, a2, ry); } }
    }
    slot++;
    { // the airstrip, beside the straight on Key Largo
      const r = city.byId.keys, p = r.toWorld(3990, r.wallAt(3990, 1) + 82, {}), sx = Math.sin(p.h), sz = Math.cos(p.h); kept.push({ road: 'keys', s: 3990, side: 1, a: 66, b: 98, l: 215 });
      this.slab.put(slot, p.x, 3.04, p.z, p.h, 1, 0x6a6872, 0, { sx: 17, sz: 400 }); for (let i = -9; i <= 9; i++) this.slab.put(slot, p.x + sx * i * 20, 3.08, p.z + sz * i * 20, p.h, 1, 0xffffff, 0, { sx: 0.6, sz: 9 });
      for (let i = 0; i < 4; i++) { const q = r.toWorld(3890 + i * 17, r.wallAt(3990, 1) + 58, {}); put('seaplane', slot, q.x, 2.9, q.z, p.h + 2.2, { tint: SAILS[i], bob: 0, k: 0.85 }); } put('seaplane', slot, p.x, 62, p.z, p.h, { a: 210, b: 120, w: 0.17, tint: 0xff5f8a, bob: 1 });
    }
    for (const [kind, e, n, R] of ISLANDS) this.island(++slot, kind, -e, n, R, put, lamp);
    slot++;
    for (const [name, e, n, deg, o] of AFLOAT) { put(name, slot, -e, 0, n, (-deg * Math.PI) / 180, { bob: name === 'liner' || name === 'tanker' ? 0.02 : 0.4, ...o, tint: o.tint ?? 0xf6e2bc }); if (!o.a && STOCK[name][1] > 60) for (let i = -2; i <= 2; i++) lamp(slot, -e + Math.sin((-deg * Math.PI) / 180) * i * 34, n + Math.cos((-deg * Math.PI) / 180) * i * 34, 22, [0xffc070, 0xff6fb0, 0xffe2b0][(i + 2) % 3], 3); }
    slot++;
    this.oldBridge(slot);
  }

  /** Dress an island that no road serves. */
  island(slot, kind, x, z, R, put, lamp) {
    const { city } = this.x, seed = Math.round(x) * 31 + Math.round(z), h = (i, k = 0) => hash(seed, i, k), land = (px, pz, r) => coastAt(px, pz) > r && city.clear(px, pz, r + 3), taken = [];
    const spot = (i, r, spread = 1) => { for (let k = 0; k < 7; k++) { const a = h(i, k) * 6.283, d = Math.sqrt(h(i, k + 20)) * R * spread, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (land(px, pz, r + 4) && !taken.some((t) => (t[0] - px) ** 2 + (t[1] - pz) ** 2 < (t[2] + r) ** 2)) { taken.push([px, pz, r]); return [px, groundAt(px, pz) - 0.05, pz, a]; } } return null; };
    const rim = (n, fn) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + h(i, 9) * 0.3; for (let d = R * 1.5; d > R * 0.3; d -= 5) { const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (coastAt(px, pz) > -1) { fn(px, pz, a, i); break; } } } };
    if (kind === 'towers') for (let i = 0; i < R / 15; i++) { const p = spot(i, 19, 0.85); if (p) { put(i % 3 ? 'tower0' : 'tower1', slot, p[0], p[1], p[2], h(i, 40) * 6.28, { tint: VILLA[i % 6], k: 0.62 + h(i, 41) * 0.5, sy: 0.8 + h(i, 42) * 0.6 }); lamp(slot, p[0], p[2], 40, [0xffc070, 0xff6fb0, 0x5fe0ff][i % 3], 5); } }
    if (kind === 'resort') { const p = spot(1, 34, 0.3); if (p) { put('resort', slot, p[0], p[1], p[2], Math.atan2(-900 - p[0], -4900 - p[2]) + (z < -6000 ? 0.4 : 0), { tint: 0xffd9c4 }); lamp(slot, p[0], p[2], 24, 0xff6fb0, 5); lamp(slot, p[0] + 22, p[2], 24, 0xffc070, 4); } }
    if (kind === 'light') { put('lightB', slot, x, 3, z, 0, { tint: 0xe0342c }); taken.push([x, z, 8]); lamp(slot, x, z, 29, 0xfff0c0, 4); for (const f of [0, 1]) this.beams.put(slot, x, 31.5, z, 0, 1, 0xffffff, f); }
    if (kind === 'villas') for (let i = 0; i < 4; i++) { const p = spot(i, 14, 0.7); if (p) put(['villaA', 'villaB', 'villaC'][i % 3], slot, p[0], p[1], p[2], p[3], { tint: VILLA[i] }); }
    if (kind === 'village' || kind === 'light' || kind === 'resort') { for (let i = 10; i < 10 + R / 9; i++) { const p = spot(i, 9, 0.95); if (p) { put('stilts', slot, p[0], p[1], p[2], Math.atan2(p[0] - x, p[2] - z), { tint: HOUSE[i % 9] }); if (i % 2) lamp(slot, p[0], p[2], 6, 0xffb870, 1.6); } } rim(4, (px, pz, a) => put('dock', slot, px, 0, pz, Math.atan2(Math.cos(a), Math.sin(a)))); }
    for (let i = 40; i < 40 + R / (kind === 'wild' ? 3.4 : 5.5); i++) { const p = spot(i, 6.4, 1); if (p) put(kind === 'wild' && i % 5 === 0 ? 'pines' : 'grove', slot, p[0], p[1], p[2], p[3], { k: 0.9 + h(i, 43) * 0.5 }); }
    rim(Math.round(R / 7), (px, pz, a, i) => { if (i % 3) put('mangrove', slot, px, Math.min(0.2, groundAt(px, pz)), pz, a, { k: 0.8 + h(i, 44) * 0.6 }); else put('coco', slot, px - Math.cos(a) * 8, groundAt(px - Math.cos(a) * 8, pz - Math.sin(a) * 8) - 0.1, pz - Math.sin(a) * 8, a); });
  }

  /** The railway that a storm took, beside the seven miles: arches, trusses and holes, on the left of the road. */
  oldBridge(slot) {
    const r = this.x.city.byId.keys, p = {};
    for (let s = 6900, i = 0; s < 9440; s += 40, i++) {
      const h = hash(41, i), k = i % 23 === 11 || h < 0.1 ? null : i % 9 > 5 ? 'truss' : h > 0.8 ? 'broken' : 'arches';
      if (!k) continue;
      r.toWorld(s, -(r.wallAt(s, -1) + 40), p); if (coastAt(p.x, p.z) > -8) continue;
      this[k].put(slot + (i >> 3), p.x, -2.5, p.z, p.h + (k === 'broken' && i % 2 ? Math.PI : 0), 1, 0xffffff);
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

  /** The strip right beside the kerb: palms, flower beds, grass, and the small life of the place. */
  verge(c, side, kit) {
    const { x } = this, town = kit === 'keywest', smart = kit === 'islands', dense = this.scale > 0.7;
    for (let s = c.s0 + 6, n = 0; s < c.s1; s += 6.5, n++) {
      if (c.road.isDeck(s)) continue;
      const h = c.rnd(), q = n % 4;
      if (q === 1) {
        const out = smart ? 2.6 : 3.2 + h * 0.8;
        if (this.room(c, s, side, out, 0.7, 4)) { c.spot(s, side, out, P); if (smart) this.royal.put(c.slot, P.x, P.y, P.z, h * 6.28, 0.9 + h * 0.2); else if (town ? n % 8 === 1 : h < 0.62) x.palms.add(c.slot, P.x, P.y - 0.15, P.z, h * 6.28, 0.8 + h * 0.35, 0.8 + h * 0.35, 0.8 + h * 0.35); else this.coco.put(c.slot, P.x, P.y, P.z, h * 6.28, 0.75 + h * 0.3); }
      } else if (q === 3) this.stand(c, 'bed', s, side, 2.9 + h, { tint: this.pick(c, FLOWER), tall: 2, turn: h * 0.4 - 0.2 });
      else if (dense) { for (const out of town ? [3.4] : [2.6 + h * 1.4, 5.6 + h * 3, 9.5 + h * 4]) if (c.rnd() < (town ? 0.3 : 0.75)) this.stand(c, 'tuft', s + h * 3, side, out, { k: 0.8 + h * 0.7, tall: 2, turn: h * 6 }); }
      if (h > 0.93 && town) this.stand(c, 'chickens', s + 3, side, 2, { tall: 1, turn: h * 40 });
      if (h > 0.6 && h < 0.72 && (town || smart)) this.stand(c, 'couple', s + 2.4, side, 2.2, { tint: this.pick(c, HOUSE), tall: 2, turn: h * 50 });
    }
  }
  /** Everything between the buildings and the sea: groves, back gardens, more houses, and the shore itself. */
  back(c, side, from, { wild = 0.7, tree = 'grove', homes = 'stilts' } = {}) {
    for (let s = c.s0 + 9; s < c.s1 - 4; s += 15.5 * this.gap) {
      const end = this.shore(c, s, side); if (!end) continue;
      for (let out = from + c.rnd() * 6; out < end - 16; out += 16 * this.gap) {
        const h = c.rnd();
        if (h < wild) this.stand(c, h < wild * 0.16 ? 'blossom' : h < wild * 0.3 ? 'coco' : tree, s + h * 5, side, out, { k: 0.85 + h * 0.4, turn: h * 40, tint: this.pick(c, CROWN) });
        else this.stand(c, h > 0.9 && homes === 'stilts' ? 'cottage' : homes, s, side, out, { tint: this.pick(c, HOUSE), turn: h > 0.85 ? Math.PI / 2 : h * 0.2 });
      }
      // the shore: mangroves with their feet in the water, or sand, palms and a dock
      const h = c.rnd(), p = c.road.toWorld(s, side * (c.road.wallAt(s, side) + end + 4), Q), y = Math.min(0.3, groundAt(p.x, p.z));
      // Miami Beach dresses its own shore
      let beach = false; c.road.city.around(p.x, p.z, 125, (road) => { if (road.id === 'beach') beach = true; });
      if (beach) continue;
      if (h < 0.62) for (const d of [0, 7]) this.mangrove.put(c.slot, p.x + Math.sin(p.h) * d, y, p.z + Math.cos(p.h) * d, h * 40 + d, 0.8 + h * 0.6);
      else { c.spot(s, side, end - 8, P); this.coco.put(c.slot, P.x, P.y - 0.1, P.z, h * 30, 0.9); if (h > 0.84) { this.dock.put(c.slot, p.x, 0, p.z, p.h - (side * Math.PI) / 2, 1); this.streak.put(c.slot, p.x, 0, p.z, 0, 1, 0xffc88a, 0, { sx: 0.8, sy: 2.2 }); } }
    }
  }

  /** Key West: shops and saloons shoulder to shoulder on Duval Street, conch houses round them, lanes running back to the sea. */
  town(c, side) {
    const lane = c.s0 + (side < 0 ? 112 : 50) + (c.i % 3) * 6, kinds = { shops: 17.6, saloon: 16.4, cottage: 10.6, captain: 13.6, eyebrow: 14 };
    // a lane with houses down both sides
    if (this.room(c, lane, side, 8, 4, 4)) {
      for (const out of [26, 74]) this.ground(c, lane, side, out, 3, 24, ROAD);
      for (let k = 0; k < 6; k++) for (const e of [-1, 1]) { const out = 33 + k * 15, h = c.rnd(); this.stand(c, h < 0.5 ? 'cottage' : h < 0.75 ? 'eyebrow' : 'captain', lane + e * 13.4, side, out, { turn: -e * side * -1.5708 * 1, tint: this.pick(c, HOUSE) }); if (h > 0.4) this.stand(c, h > 0.8 ? 'cart' : 'car', lane + e * 1.6, side, out - 7, { turn: 1.5708 + (h > 0.7 ? 0 : 3.14), tint: this.pick(c, CARS), tall: 3 }); }
      this.stand(c, 'scooters', lane + 6.4, side, 4, { tall: 2 });
    }
    const busy = c.i > 1 && c.i < 7;
    for (let s = c.s0 + 1, last = ''; s < c.s1 - 9;) {
      const h = c.rnd(); let k = busy ? (h < 0.4 ? 'shops' : h < 0.66 ? 'saloon' : h < 0.82 ? 'captain' : 'cottage') : h < 0.18 ? 'shops' : h < 0.3 ? 'saloon' : h < 0.56 ? 'captain' : h < 0.78 ? 'cottage' : 'eyebrow';
      if (k === last && k !== 'shops') k = k === 'cottage' ? 'eyebrow' : 'cottage'; if (s + kinds[k] > c.s1) k = 'cottage';
      const w = kinds[k], m = s + w / 2;
      if (Math.abs(m - lane) < w / 2 + 4) { s = lane + 5; continue; }
      const shop = w > 15, ok = this.stand(c, k, m, side, shop ? 10.2 : k === 'captain' ? 15 : 14, { tint: this.pick(c, HOUSE), v: Math.floor(c.rnd() * (k === 'shops' ? 6 : 8)), turn: 0 });
      if (ok) {
        last = k;
        if (shop) { this.ground(c, m, side, 4.6, w / 2 + 0.6, 1.9, PAVE); if (h < 0.4) this.stand(c, 'scooters', m + 3, side, 2.6, { tall: 2 }); else this.stand(c, 'crowd', m - 4, side, 2.9, { tall: 2, turn: h * 9 }); this.stand(c, 'couple', m + 7, side, 2.6, { tall: 2, tint: this.pick(c, HOUSE), turn: h * 20 }); }
        else { for (const d of w > 12 ? [-3.4, 3.4] : [0]) this.stand(c, 'fence', m + d, side, 5.6, { tint: this.pick(c, FLOWER), tall: 2, k: w > 12 ? 0.66 : 0.96 }); }
        if (h > 0.55) this.stand(c, h > 0.8 ? 'cart' : 'car', s + 0.2, side, 9, { turn: 0, tint: this.pick(c, CARS), tall: 2 });
      } else if (this.stand(c, 'blossom', s + 4, side, 9, { tint: this.pick(c, CROWN), k: 1.15 })) this.stand(c, 'bougain', s + 9, side, 6.4, { tint: this.pick(c, FLOWER), tall: 3 });
      s += (ok ? w : 9) + c.rnd() * 1.6;
    }
    if (busy) for (let s = c.s0 + 12; s < c.s1 - 8; s += 21) if (this.room(c, s, side, 3.7, 0.3, 3)) { c.spot(s, side, 3.7, P); this.festoon.put(c.slot, P.x, P.y, P.z, P.h + Math.PI / 2, 1); }
    for (let s = c.s0 + 12; s < c.s1 - 6; s += 14.6) { const h = c.rnd(); this.stand(c, h < 0.24 ? 'captain' : h < 0.55 ? 'cottage' : h < 0.7 ? 'blossom' : h < 0.78 ? 'banyan' : 'eyebrow', s, side, 34 + h * 4, { tint: h > 0.55 && h < 0.7 ? this.pick(c, CROWN) : this.pick(c, HOUSE), turn: h > 0.4 ? 3.14 : 0 }); }
    this.verge(c, side, 'keywest'); this.back(c, side, 50, { wild: 0.62, homes: 'cottage' });
  }

  /** A stretch of the Keys: what its letter says, then whatever grows in between. */
  key(c, side, letter) {
    const theme = THEMES[letter], low = c.i > 50, extra = { sand: [SAND, true], lawn: [LAWN, false], pave: [PAVE, false] };
    if (theme) for (const [name, ds, out, a, b] of theme) {
      const s = side < 0 ? c.s0 + ds : c.s0 + 160 - ds; if (s > c.s1 - 1) continue;
      if (extra[name]) { if (this.room(c, s, side, out, 1, 2)) { this.used.pop(); this.ground(c, s, side, out, a, b, extra[name][0], extra[name][1]); } } else if (name === 'canal' || name === 'pond') {
        if (!c.free(s, side, out, b + 2, 8)) continue;
        if (name === 'pond') { this.ground(c, s, side, out, a + 3, b + 3, SAND, true); this.ground(c, s, side, out, a, b, 0x3fb8b0, true, this.pond); for (let k = -3; k <= 3; k++) this.used.push([...this.world(c, s + (k * a) / 4, side, out), b * 0.8]); } else for (const e of [-0.5, 0.5]) { this.ground(c, s + e * a, side, out, a / 2 + 0.4, b + 1.2, 0xd8cbb8); c.spot(s + e * a, side, out, P); this.pool.put(c.slot, P.x, Math.min(P.y, 3.12), P.z, P.h + (side * Math.PI) / 2, 1, WATER, 0, { sx: a / 2 + 0.5, sz: b }); for (let k = -1; k <= 1; k++) { const [x, z] = this.world(c, s + e * a + k * 17, side, out - b + 2.4); this[k ? 'skiff' : 'cruiser'].put(c.slot, x, 3.22, z, P.h + (k ? 0 : Math.PI), k ? 1 : 0.8, this.pick(c, SAILS), 0, { bob: 0.4 }); } for (let k = -3; k <= 3; k++) this.used.push([...this.world(c, s + e * a + k * 11, side, out), b * 0.9]); }
      } else if (name === 'skiffyard') { for (let k = 0; k < 3; k++) if (this.room(c, s + k * 5, side, out, 2.4, 4)) { c.spot(s + k * 5, side, out, P); this.skiff.put(c.slot, P.x, P.y + 0.7, P.z, P.h + side * 1.9, 1, SAILS[k], 0, { bob: 0 }); } } else this.stand(c, name, s, side, out, { tint: this.pick(c, name === 'bougain' || name === 'bed' || name === 'fence' ? FLOWER : name === 'car' || name === 'cart' ? CARS : name === 'blossom' ? CROWN : HOUSE), v: Math.floor(c.rnd() * (name === 'pylon' || name === 'motel' ? 4 : name === 'shops' || name === 'hoarding' ? 6 : 8)), turn: name === 'hoarding' ? side * -0.9 : name === 'pylon' ? Math.PI / 2 : name === 'car' ? c.rnd() < 0.5 ? 1.57 : 0 : (c.rnd() - 0.5) * 0.16, tall: name === 'tuft' ? 2 : 12 });
    }
    if (side < 0) for (let s = Math.ceil(c.s0 / 40) * 40; s < c.s1; s += 40) if (!c.road.isDeck(s) && !c.road.isDeck(s + 40)) { // the power line follows the road from pole to pole
      const w = 1.9, q = c.road.toWorld(s + 40, -(c.road.wallAt(s + 40, -1) + w), {}); c.spot(s, -1, w, P); this.wires.put(c.slot, P.x, P.y, P.z, Math.atan2(q.x - P.x, q.z - P.z), 1, 0xffffff, 0, { sz: Math.hypot(q.x - P.x, q.z - P.z) / 40 });
    }
    this.verge(c, side, 'keys');
    for (let s = c.s0 + 10; s < c.s1 - 5; s += 13 * this.gap) { const h = c.rnd(), n = h < 0.3 ? 'coco' : h < 0.5 ? 'blossom' : h < 0.6 ? 'bougain' : h < 0.75 ? (low ? 'pines' : 'mangrove') : 'grove'; this.stand(c, n, s, side, 16 + h * 14, { k: 0.8 + h * 0.4, turn: h * 30, tint: this.pick(c, n === 'bougain' ? FLOWER : CROWN) }); }
    this.back(c, side, 30, { wild: low ? 0.86 : 0.76, tree: low && c.i % 3 ? 'pines' : 'grove' });
  }
  world(c, s, side, out) { c.road.toWorld(s, side * (c.road.wallAt(s, side) + out), Q); return [Q.x, Q.z]; }

  /** Causeway islands: villas behind gates, royal palms, docks with a boat at the end. smart: the Venetian Islands. */
  villas(c, side, smart) {
    const V = ['villaA', 'villaC', 'villaB'];
    for (let s = c.s0 + 16, n = c.i * 2 + (side > 0 ? 1 : 0); s < c.s1 - 10; s += 34, n++) {
      if (c.road.isDeck(s) && c.road.elev(s) > 5.6) continue;
      const end = this.shore(c, s, side, 200); if (!end && !c.free(s, side, 30, 14)) continue;
      const garden = smart && n % 5 === 4, out = end ? Math.min(34, Math.max(26, end - 34)) : 32;
      if (garden) { this.ground(c, s, side, 20, 15, 14, LAWN); for (let k = 0; k < 4; k++) this.stand(c, `art${(n + k) % 4}`, s - 11 + k * 7.4, side, 10 + (k % 2) * 11, { k: 1.25, turn: k }); this.stand(c, 'couple', s, side, 15, { tall: 2, tint: C.pink }); this.stand(c, 'banyan', s + 2, side, 40); continue; }
      if (!this.stand(c, V[n % 3], s, side, out, { tint: VILLA[(n * 5 + c.i) % 6] })) { this.stand(c, 'grove', s, side, 22, { turn: n }); continue; }
      this.ground(c, s, side, 12, 15, 8, LAWN); this.ground(c, s + 6, side, 11, 2.4, 9, PAVE); this.stand(c, 'gate', s + 6, side, 4.6, { tall: 3 }); this.stand(c, 'car', s + 6, side, 13, { turn: 0, tint: this.pick(c, CARS), tall: 2 });
      for (const d of [-15, -10.6, -6.2]) this.stand(c, 'bougain', s + d, side, 5.4, { tint: this.pick(c, FLOWER), tall: 3, k: 0.58 }); for (const d of [-16.4, 16.4]) this.stand(c, 'royal', s + d, side, 18, { sure: false, tall: 12 });
      if (end) { const p = c.road.toWorld(s + 5, side * (c.road.wallAt(s, side) + end + 1), {}); this.dock.put(c.slot, p.x, 0, p.z, p.h - (side * Math.PI) / 2); this[n % 2 ? 'cruiser' : 'skiff'].put(c.slot, p.x + Math.sin(p.h) * 5.6 - Math.cos(p.h) * side * 9, 0, p.z + Math.cos(p.h) * 5.6 + Math.sin(p.h) * side * 9, p.h - (side * Math.PI) / 2, 1, this.pick(c, SAILS), 0, { bob: 0.7 }); for (const k of [-3, 4]) this.streak.put(c.slot, p.x + k, 0, p.z, 0, 1, k < 0 ? 0xffc88a : 0x7fe8ff, 0, { sx: 0.9, sy: 2.4 }); }
    }
    this.verge(c, side, smart ? 'islands' : 'causeway');
    for (let s = c.s0 + 8; s < c.s1 - 4; s += 14 * this.gap) { const h = c.rnd(); this.stand(c, h < 0.5 ? 'grove' : h < 0.75 ? 'coco' : 'blossom', s, side, 16 + h * 30, { k: 0.8 + h * 0.3, turn: h * 30, tint: this.pick(c, CROWN) }); }
    this.back(c, side, 54, { wild: 0.9 });
  }

  /** Whatever is on, in and over the sea beside a bridge. */
  water(c, side, kit) {
    const deck = c.road.isDeck((c.s0 + c.s1) / 2), key = c.road.loop, h = () => c.rnd(), tint = () => this.pick(c, SAILS);
    if (!deck) return;
    const old = key && kit === 'overseas' && side < 0, near = old ? 62 : 24;
    // channel markers in pairs, a pelican on each, lights that blink and lie on the water
    for (let s = c.s0 + 26; s < c.s1; s += 80) { const g = Math.round(s / 80) % 2 === 0; if (this.float(c, g ? 'green' : 'red', s, side, near - 4 + (g ? 0 : 3), { bob: 0, turn: Math.PI })) this.streak.put(c.slot, P.x, 0, P.z, 0, 1, g ? 0x36ff7a : 0xff3a2a, 0, { sx: 0.7, sy: 4 }); }
    const r = c.i % 6 + (side > 0 ? 3 : 0), busy = kit !== 'overseas';
    this.float(c, 'dolphins', c.s0 + 60 + h() * 50, side, near + 12, { a: 16, b: 34, w: 0.13 * (r % 2 ? 1 : -1), ph: h() * 6, bob: 0 });
    this.float(c, 'flight', c.s0 + 80, side, near + 6, { a: 12, b: 60, w: 0.16 * (side > 0 ? 1 : -1), ph: h() * 6, bob: 0.6, y: c.road.elev(c.s0) + 3.5 + h() * 3 });
    this.float(c, 'skiff', c.s0 + 20 + h() * 40, side, near + 30 + h() * 30, { tint: tint(), turn: h() * 6, lamp: 0xffe6b8, bob: 1 }); this.float(c, 'cruiser', c.s0 + 110, side, near + 74 + h() * 40, { a: 26, b: 58, w: 0.1 * (r % 2 ? -1 : 1), ph: h() * 6, tint: tint() });
    for (let k = 0; k < 3; k++) this.float(c, 'sloop', c.s0 + 24 + k * 52, side, near + 96 + h() * 130, { a: 22 + h() * 20, b: 30 + h() * 26, w: 0.05 + h() * 0.03, ph: h() * 6, tint: tint(), lamp: k ? 0 : 0xffe6b8, high: 12, k: 1 + h() * 0.3 });
    for (let k = 0; k < 3; k++) this.float(c, 'buoy', c.s0 + 30 + k * 44 + h() * 9, side, near + 6 + h() * 26, { tint: [0xff7a3a, 0xffd34a, 0xf4f4f0][k], bob: 1.6 });
    if (r % 3 === 0 || busy) for (let k = 0; k < 2; k++) this.float(c, 'jetski', c.s0 + 50 + k * 40, side, near + 26 + k * 12, { a: 15 + k * 6, b: 22 + k * 8, w: 0.6 - k * 0.14, ph: k * 2.4, tint: tint(), bob: 1.4 });
    if (r % 3 === 1 || busy) for (let k = 0; k < 3; k++) this.float(c, 'surfer', c.s0 + 40 + k * 30, side, near + 40 + k * 16, { a: 24, b: 16, w: 0.26 + k * 0.04, ph: k * 2, tint: tint(), bob: 1.2 });
    if (r % 3 === 2) for (let k = 0; k < 2; k++) this.float(c, 'kite', c.s0 + 50 + k * 60, side, near + 60 + k * 30, { a: 20, b: 34, w: 0.2 + k * 0.05, ph: k * 3, tint: tint(), bob: 1 });
    if (busy && r % 3 === 1) this.float(c, 'eight', c.s0 + 90, side, near + 16, { a: 9, b: 56, w: 0.08, ph: 1, tint: tint(), bob: 0.4 });
    if (r === 2 || r === 6) this.float(c, 'parasail', c.s0 + 80, side, near + 130, { a: 60, b: 80, w: 0.08, ph: h() * 6, tint: tint() });
    // farther out: mangrove islets, houses on piles, a storm refuge
    if (r % 4 === 1) this.float(c, 'islet', c.s0 + 70, side, near + 150 + h() * 90, { bob: 0, turn: h() * 6 });
    if (r % 4 === 3) this.float(c, 'refuge', c.s0 + 40, side, near + 90 + h() * 60, { bob: 0, turn: h() * 6, tint: this.pick(c, HOUSE), lamp: 0xff4a3a, high: 14 });
    if (r % 2 === 0) for (let k = 0; k < 2; k++) this.float(c, 'stilts', c.s0 + 60 + k * 50, side, near + 70 + h() * 80, { bob: 0, y: -0.6, turn: h() * 6, tint: this.pick(c, HOUSE), lamp: 0xffb870, high: 5 });
    for (let k = 0; k < 2; k++) { const s = c.s0 + 34 + k * 84 + h() * 20, out = near + 40 + h() * 130, n = 2 + Math.floor(h() * 4); for (let j = 0; j < n; j++) this.float(c, 'mangrove', s + (j - n / 2) * 5.4 + h() * 2, side, out + h() * 9 - 4, { turn: h() * 6, k: 0.6 + h() * 0.9 }); } // mangroves come up in clumps
  }

  tick(time, cam) {
    this.shallows.tick(cam);
    // from a street behind the trees nobody sees the boats and the islands half a mile out
    const { x, y, z } = cam.position, inland = coastAt(x, z) > 60 && groundAt(x, z) + 9 > y; if (inland !== this.inland) { this.inland = inland; for (const [s, k] of this.craft) { s.reach = inland ? k : 1; s.dirty = true; } }
  }
  dispose() { this.shallows.dispose(); }
}
