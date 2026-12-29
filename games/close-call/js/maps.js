import { smooth } from './util.js';

// Neon Keys uses the same road seed and lane width in solo and multiplayer.
export const LANE_MODES = [2, 3, 4, 5]; // starting points, see ENTRY in city.js
/** Fewer lanes is harder, so it pays more. */
export const CASH_MULT = { 1: 1.75, 2: 1.5, 3: 1.25, 4: 1 };

export const DAY_CYCLE_SECONDS = 240;

/** Start in late afternoon. A null clock holds the menu at golden hour. */
export function solarAngle(seconds) {
  return seconds === null ? 1.39 : 0.84 + seconds * (Math.PI * 2 / DAY_CYCLE_SECONDS);
}
export const sunlight = elevation => smooth(0.0, 0.11, elevation);

export const MAPS = {
  keys: {
    id: 'keys', look: 'keys', name: 'Neon Keys', blurb: 'Miami from daylight to neon-lit night. Run Ocean Drive, cross Biscayne Bay to downtown and return via the Venetian Islands.',
    curve: { k: 1 / 330, w: [720, 1900, 300], a: [0.6, 0.4, 0.15], th: 0.3 },
    hills: { base: 3.2, a: [1.3, 0.6], w: [460, 170] },
    feat: { seg: 1500, tunnel: 0, bridge: 0.5, tunnelLen: [0, 0], bridgeLen: [464, 688] },
    trapEvery: 2000,
    sea: 0,
    sky: {
      day: { top: [0.093, 0.29, 0.56], mid: [0.29, 0.48, 0.69], glow: [0.52, 0.62, 0.72], cloud: [0.75, 0.81, 0.88], fog: 0xadc7db },
      twilight: { top: [0.027, 0.034, 0.14], mid: [0.20, 0.095, 0.23], glow: [0.53, 0.22, 0.16], cloud: [0.49, 0.26, 0.30], fog: 0x98708b },
      night: { top: [0.005, 0.010, 0.033], mid: [0.013, 0.026, 0.068], glow: [0.043, 0.062, 0.122], cloud: [0.050, 0.062, 0.115], fog: 0x303e60 },
    },
    fog: [90, 930],
    hemi: [0xc1c7ff, 0x282245, 1.28],
    // lamps: tint = the colour of the heads and their pools of light, power = how hard they light the cars
    lamps: { gap: 26, both: true, color: 0xff98d4, tint: [1, 0.5, 0.82], power: 18 }, rail: 'guard', tube: 'rock',
    paint: 'white', far: 'neon', work: 0.2, roadGlow: 1.0,
  },
};
export const MAP_LIST = ['keys'];
/** Weather you can pick in settings ('map' = whatever the map has). */
export const WEATHERS = ['map', 'clear', 'rain', 'snow', 'fog'];
/** Grip for each kind of weather (rain and snow make the road slippier). */
export const WEATHER_GRIP = { clear: 1, rain: 0.92, snow: 0.86, fog: 1 };
export const mapById = () => MAPS.keys;
