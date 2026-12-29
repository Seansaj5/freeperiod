// Where the big things of Port Everglades stand, as [east, north] in metres (x in the world is minus east). Numbers only, so that the
// map, the far view and the tests can read them without loading a model.
export const ZERO = 3.2; // the height of the ground
/** Moored ships. turn: where the bow points, in degrees (0 north, 90 east). side: middles of the stretches of balconies. */
export const SHIPS = {
  coralinda: { e: 2792, n: 6852, turn: 90, L: 290, B: 38, top: 43.9, high: 68, side: [-68, -36, -4, 28, 60] },
  solana: { e: 3059, n: 6718, turn: 0, L: 312, B: 40, top: 46.6, high: 76, side: [-75, -41, -7, 27, 61] },
  lady: { e: 3299, n: 6136, turn: 12.5, L: 262, B: 32, top: 38.4, high: 57, side: [-62, -34, -6, 22, 50] },
};
/** Under way off the coast, for the view from the beach and the inlet: slow, never near a bridge. */
export const AT_SEA = [{ ship: 'solana', e: 5600, n: 6900, turn: 196 }, { ship: 'lady', e: 4700, n: 5350, turn: 20 }];
export const BOXSHIP = { e: 2647, n: 6482, turn: 180, L: 236, B: 32, high: 48 };
/** Gantry cranes on the container quay, their booms over the ship. up: boom raised. Highest point 76 m, or 92 m with the boom up. */
export const CRANES = [{ e: 2624, n: 6398 }, { e: 2624, n: 6462 }, { e: 2624, n: 6526 }, { e: 2624, n: 6610, up: true }];
/** The power station's striped chimneys, 104 m high, red lights on top. */
export const CHIMNEYS = [[2318, 6282], [2352, 6282], [2386, 6282], [2420, 6282]];
export const POWERHOUSE = [2369, 6322];
/** Fuel tanks: east, north, radius. */
export const TANKS = [[2362, 6652, 19], [2362, 6604, 19], [2362, 6556, 19], [2312, 6652, 19], [2312, 6604, 19], [2312, 6556, 15], [2268, 6640, 15], [2268, 6600, 15], [2362, 6512, 13], [2328, 6512, 13], [2294, 6512, 13]];
/** Runways: the long one along the south of the field, and the short one jets reach low over 17th Street. */
export const RUNWAYS = [{ a: [1300, 6080], b: [2400, 6080], w: 46 }, { a: [1476, 6694], b: [1990, 6170], w: 38 }];
export const TERMINAL = { e: 1890, n: 6612 }, TOWER = [2138, 6700];

/** Made ground at the water's edge: outlines, with their height. */
export const QUAYS = [
  [[2590, 6322], [2628, 6322], [2628, 6791], [3000, 6791], [3000, 6556], [3037, 6556], [3037, 6831], [2612, 6831], [2612, 6905], [2530, 6905], [2530, 6440], [2552, 6376]], // the container quay, pier 1 and the arm of pier 2
  [[3282.8, 5982], [3336, 5970], [3412, 6300], [3392, 6352], [3353.3, 6312]], // the island side, where the Lady lies
];
/** Breakwaters: from, to. y: how low they lie (along the banks only their top looks out). */
export const JETTIES = [{ from: [3716, 6326], to: [3930, 6322] }, { from: [3796, 6757], to: [3956, 6752] }, { from: [3600, 6331], to: [3702, 6329], y: -0.7 }, { from: [3345, 6759], to: [3785, 6759], y: -0.7 }];
/** Hotels and flats that everybody sees: model, east, north, the way the front looks, tint, more. */
export const TOWERS = [
  ['tower17', 2545, 6992, 180, 0xffffff], ['hotel_m1', 2466, 6976, 180, 0xffffff], // west of the bridge
  ['condo17', 3352, 6836, 0, 0xf2d3b0], ['condo17', 3410, 6826, 0, 0xb4dcdc], ['hotel_m3', 3470, 6840, 0, 0xffd890], ['condo17', 3530, 6832, 0, 0xffffff], ['hotel_m1', 3600, 6850, 0, 0xffb898, { k: 0.92 }], // the tip of the island
  ['hotel_m1', 3330, 7030, 180, 0xbfe4e2], ['hotel_m3', 3402, 7062, 180, 0xf4bfa4], ['condo17', 3330, 7100, 180, 0xf0e0b8], ['hotel_m2', 3462, 7120, 180, 0xffb0a0],
];
/** All land and water this kit dresses by itself, beyond the reach of any one road: nothing else should be put here. */
export const CLAIMED = [
  [[1240, 5990], [2440, 5990], [2560, 6240], [2660, 6240], [2660, 6540], [3090, 6540], [3090, 6910], [2300, 6890], [2190, 6860], [1600, 6830], [1450, 6800], [1240, 6620]], // the airport, the tanks and the port
  [[3240, 5980], [3400, 5980], [3420, 6340], [3330, 6340]], // the Lady's berth and the Coast Guard
];
