// Where the buildings of Fort Lauderdale Beach stand. Stations along the road `lauderdale`, counted from where the road leaves the
// inlet: below 0 is south of it (the loop's last 700 metres). `out`: metres from the kerb to the front of the model.
export const LOOP = 10160;
export const wrap = (s) => (s < 0 ? s + LOOP : s);
export const flat = (s) => (s > 5000 ? s - LOOP : s); // the other way round

/** Side streets on the land side (the crossings of js/roadway.js, and three more). */
export const STREETS = [-616, -384, -205, -38, 136, 360, 500, 656, 792, 920, 1192, 1424, 1688];
/** Gaps in the wave wall. */
export const GATES = [-150, -70, 10, 74, 136, 214, 290, 360, 440, 500, 656, 740, 828, 920, 1010, 1100, 1192];
export const WALLS = [[-214, 536], [584, 1236]]; // the pavilion stands in the opening between

// [model, station, side, out, { turn, k, tint, on: [[model or sign, x, y, z, ...]] }]
const L = -1, R = 1;
export const PLOTS = [
  // the south end: down from the bridge of 17th Street
  ['crown_tower', -652, L, 66, { tall: 1 }],
  ['condo_70', -588, L, 60, { tall: 1, tint: 0xf0dcc0 }],
  ['pod_court', -554, L, 13, { sign: ['mar', 0, 0.2, 9.4] }], ['shell', -554, L, 38, { tall: 1, tint: 0xfaf0e6 }],
  ['pod_shell', -468, L, 12.5, { on: [['name_tidemark', 0, 7.6, -0.2, 0.8]] }], ['ribbons', -468, L, 34, { tall: 1 }],
  ['mid_corner', -418, L, 10, { tint: 0xf7d9c4, on: [['name_jib', -5.5, 29.7, -2, 1]] }],
  // the corner everybody knows, and behind it the first long row
  ['bar_corner', -363, L, 6.4, { sign: 'lazy', at: [0, 4.3, 1.53, 7.5] }],
  ['shop_row', -337, L, 7.6, { sign: 'row' }],
  ['condo_70', -340, L, 62, { tall: 1, tint: 0xbfe0dc }],
  ['motel_fold', -306, L, 10, { tint: 0xfbe6b4, pylon: 'motel3' }],
  ['pod_shops', -270, L, 12, {}], ['fins', -270, L, 32, { tall: 1 }],
  ['shop_surf', -241, L, 7.4, { tint: 0x8fd6d2, sign: 'surf', at: [0, 4.35, 0.24, 6.4] }],
  ['bar_palapa', -223, L, 6, { on: [] }],
  // the wave, the car park with the garden, glass and oysters
  ['pod_terrace', -170, L, 11.5, { on: [['name_breakwater', 13.4, 8.65, -0.4, 0.75]] }], ['ripple', -170, L, 33, { tall: 1 }],
  ['garage', -118, L, 10, {}],
  ['mid_boxes', -76, L, 10, { tall: 1 }],
  ['sawtooth', -112, L, 68, { tall: 1 }],
  // motels round their pools
  ['motel_court', -8, L, 7.6, { tint: 0xf9d9d2, pylon: 'motel' }],
  ['bar_glass', 26, L, 6.6, { sign: 'deck', at: [-5, 4.02, -4.94, 4.6] }],
  ['condo_70', 14, L, 58, { tall: 1, tint: 0xf6e3b0 }],
  ['mid_panels', 62, L, 9, { tint: 0xf4efe6, on: [['name_elmar', -4, 23.1, -1.4, 0.95]] }],
  ['mid_grid', 66, L, 62, { tall: 1 }],
  ['shop_cone', 88, L, 7.5, { sign: 'scoop', at: [0, 3.42, 1.2, 3.6] }],
  ['shop_market', 110, L, 8.4, { tint: 0xf9e2b8, sign: 'market', at: [0, 3.62, 0.22, 5.4] }],
  // the square and the twin sails
  ['plaza', 158, L, 19, {}], ['shades', 178, L, 15, {}],
  ['pod_shell', 216, L, 12.5, { on: [['name_savara', 0, 7.6, -0.2, 0.75]] }], ['sail', 208, L, 41, { tall: 1, turn: -0.62 }],
  ['pod_terrace', 270, L, 11.5, {}], ['sail', 262, L, 47, { tall: 1, turn: -0.62, k: [0.94, 0.83, 0.94] }],
  ['mid_grid', 312, L, 10, { tall: 1 }],
  ['bar_corner', 340, L, 6.4, { sign: 'mango', at: [0, 4.3, 1.53, 7.5] }],
  // the garden steps
  ['terraces', 414, L, 26, { tall: 1 }], ['pod_shops', 392, L, 11, {}],
  ['shop_surf', 423, L, 7.4, { tint: 0xf6b48a, sign: 'surf2', at: [0, 4.35, 0.24, 6.4] }],
  ['motel_wing', 446, L, 7.6, { tint: 0xbfe6de, pylon: 'motel2' }],
  ['mid_corner', 476, L, 9.5, { tint: 0xd4ecec }],
  ['condo_70', 462, L, 60, { tall: 1, tint: 0xf4c8b4 }],
  // glass folded towards the sea
  ['pod_terrace', 534, L, 11.5, {}], ['sawtooth', 534, L, 42, { tall: 1 }],
  ['shop_row', 574, L, 7.6, { sign: 'row' }],
  ['mid_panels', 612, L, 9, { tint: 0xf7ead0 }], ['fins', 596, L, 60, { tall: 1 }],
  ['bar_palapa', 640, L, 6, {}],
  // the second long block
  ['pod_shell', 694, L, 12.5, { on: [['name_windrose', 0, 7.6, -0.2, 0.8]] }], ['ribbons', 694, L, 34, { tall: 1 }],
  ['motel_court', 742, L, 7.6, { tint: 0xd6ebdf, pylon: 'motel2' }],
  ['shop_surf', 772, L, 7.4, { tint: 0xf7dc8f, sign: 'shell', at: [0, 4.35, 0.24, 6.4] }],
  ['ripple', 742, L, 62, { tall: 1 }],
  ['pod_shops', 822, L, 12, { on: [['name_coralquay', 0, 11, -0.6, 0.8]] }], ['mid_boxes', 822, L, 52, { tall: 1 }],
  ['motel_fold', 868, L, 10, { tint: 0xf8d2c4, pylon: 'motel3' }],
  ['shop_market', 896, L, 8.4, { tint: 0xf4efe2, sign: 'low', at: [0, 3.62, 0.22, 5.0] }],
  ['terraces', 872, L, 56, { tall: 1 }],
  // the park: only its gate and a few huts
  ['park_gate', 956, L, 9, { sign: 'park', at: [0, 3.66, 0.22, 3.8] }], ['ranger', 971, L, 14, {}],
  // round the bend to Las Olas
  ['condo_70', 1268, L, 38, { tall: 1, tint: 0xf4efe6 }], ['mid_boxes', 1330, L, 34, { tall: 1 }], ['mid_corner', 1390, L, 20, { tint: 0xf4e0c0 }],
  ['mid_grid', 1458, L, 14, { tall: 1 }], ['shop_row', 1502, L, 8, { sign: 'row' }], ['mid_panels', 1550, L, 12, { tint: 0xf4efe6 }], ['garage', 1604, L, 12, {}], ['shop_market', 1652, L, 9, { tint: 0xf7d9c4, sign: 'market', at: [0, 3.62, 0.22, 5.4] }], ['shop_row', 1716, L, 8, { sign: 'row' }],
  ['pod_court', 1330, R, 16, { sign: ['tide', 0, 0.2, 9.4] }], ['shell', 1330, R, 41, { tall: 1, tint: 0xf4f6f6 }],
  ['sawtooth', 1262, R, 40, { tall: 1 }], ['pod_terrace', 1412, R, 12, {}], ['ripple', 1412, R, 34, { tall: 1 }],
  ['mid_corner', 1462, R, 10, { tint: 0xf4efe6 }], ['condo_70', 1500, R, 44, { tall: 1, tint: 0xd8e6ea }], ['motel_wing', 1492, R, 8, { tint: 0xf9e2b8, pylon: 'motel' }],
  ['mid_boxes', 1536, R, 11, { tall: 1 }], ['pod_shell', 1588, R, 12.5, {}], ['fins', 1588, R, 34, { tall: 1 }], ['mid_grid', 1640, R, 10, { tall: 1 }], ['bar_glass', 1676, R, 7, { sign: 'tacos', at: [-5, 4.02, -4.94, 4.6] }], ['mid_corner', 1712, R, 10, { tint: 0xf7d9c4 }],
  // between the two roads at the south end
  ['mid_panels', -640, R, 34, { tint: 0xf4efe6 }], ['mid_corner', -588, R, 24, { tint: 0xf9e6c8 }], ['bar_glass', -545, R, 12, { sign: 'bent', at: [-5, 4.02, -4.94, 4.6] }], ['motel_fold', -505, R, 12, { tint: 0xcfe8e6, pylon: 'motel2' }], ['bar_palapa', -470, R, 12, {}],
];
/** Dunes with sea oats: [from, to]. */
export const DUNES = [[-140, -84], [84, 126], [300, 350], [676, 730], [752, 816], [940, 1000], [1022, 1088], [1112, 1180]];
/** The park. */
export const PARK = [930, 1184];
