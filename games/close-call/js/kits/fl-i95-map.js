// Where the big things along I-95 stand, as [east, north, height above the sea] in metres (x in the world is minus east). Numbers
// only, so that tests, the map and the far view can read them.

/** The Six String: the guitar hotel. Broad faces look north and south; its casino hall is 150 by 76 m. Highest point 147 m. */
export const HOTEL = { e: 765, n: 5752, turn: 4, high: 147 };
/** Lagoon pool south of the hall: middle, half axes. */
export const LAGOON = { e: 742, n: 5648, a: 52, b: 25 };
export const STADIUM = { e: 352, n: 6030, turn: 78, high: 62 };
/** Funlagoon Park: roller coaster, drop tower and star flyer. turn: where a front looks, in degrees (0 north, 90 east). */
export const PARK = { coaster: { e: 1074, n: 5812, turn: -73 }, drop: { e: 1036, n: 5672, high: 63 }, flyer: { e: 1096, n: 5648, high: 56 }, gate: { e: 986, n: 5704, turn: -73 }, tents: [[1020, 5735], [1068, 5700], [1128, 5706]] };
/** Everything above is dressed by this kit, as are the ramps of the interchange: circles [east, north, radius] nothing else should enter. */
export const CLAIMED = [[765, 5752, 110], [742, 5640, 70], [352, 6030, 135], [1074, 5770, 115], [500, 4930, 330]];

/**
 * The ramps of the Golden Glades that are scenery. p: points along the middle, w: half width, lanes, twin: a second deck that far to
 * each side. Where one passes over a real road there are at least 11 m of air, which leaves room for that road's lamp posts.
 */
export const FLY = {
  main: { p: [[-190, 4956, 3], [-60, 4948, 11], [90, 4940, 21], [260, 4937, 27], [480, 4941, 27.6], [690, 4949, 26.5], [860, 4966, 20], [1010, 4982, 11], [1160, 4994, 3]], w: 5.4, twin: 6.4, glow: 0x2f9bff },
  west: { p: [[770, 4300, 3], [712, 4460, 12], [646, 4630, 23.5], [560, 4796, 32.5], [430, 4934, 36], [262, 5044, 34], [96, 5126, 24], [-60, 5190, 13], [-200, 5248, 3]], w: 4.8, twin: 0, glow: 0xff3fa8 },
  north: { p: [[222, 5600, 3], [276, 5440, 12.5], [334, 5276, 24], [408, 5116, 35], [502, 4984, 42.5], [628, 4876, 43.5], [776, 4796, 36], [932, 4744, 24.5], [1080, 4716, 13], [1230, 4700, 3]], w: 4.8, twin: 0, glow: 0x35e0b0 },
  low: { p: [[868, 5330, 3], [840, 5196, 9], [806, 5060, 13.6], [774, 4930, 14.6], [716, 4798, 12.6], [658, 4680, 8], [622, 4566, 3]], w: 4.4, twin: 0, glow: 0xffa03a },
};
/** A smooth path through such points: [east, north, height], n steps between two. */
export function pathOf(P, n = 6) {
  const o = [], g = (j) => P[Math.max(0, Math.min(P.length - 1, j))];
  for (let i = 0; i < P.length - 1; i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); for (let k = 0; k < n; k++) { const t = k / n; o.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); } }
  o.push(P[P.length - 1].slice()); return o;
}
