// Neon Keys uses the same road seed and lane width in solo and multiplayer.
export const LANE_MODES = [2, 3, 4];
/** Fewer lanes is harder, so it pays more. */
export const CASH_MULT = { 2: 1.5, 3: 1.25, 4: 1 };

export const MAPS = {
  keys: {
    id: 'keys', look: 'keys', name: 'Neon Keys', blurb: 'Beach-city boulevard at dusk under a pink sky. Neon hotels, palm rows, flamingos in the shallows and long causeways over the bay.',
    curve: { k: 1 / 330, w: [720, 1900, 300], a: [0.6, 0.4, 0.15], th: 0.3 },
    hills: { base: 5, a: [1.3, 0.6], w: [460, 170] },
    feat: { seg: 1500, tunnel: 0, bridge: 0.5, tunnelLen: [0, 0], bridgeLen: [560, 900] },
    trapEvery: 2000,
    sea: 0,
    sky: { top: [0.023, 0.013, 0.113], mid: [0.365, 0.065, 0.343], glow: [0.83, 0.197, 0.107], cloud: [1.0, 0.48, 0.62], stars: 0.3, sun: { dir: [0.395, 0.137, 0.91], col: [1.1, 0.46, 0.33], size: 0.9985 } },
    fog: [0x874575, 90, 930], bg: 0x4a2a66,
    hemi: [0xc1c7ff, 0x282245, 1.28], light: [0xffad80, 1.07, [260, 45, 440]],
    // lamps: tint = the colour of the heads and their pools of light, power = how hard they light the cars
    lamps: { gap: 26, both: true, color: 0xff7ad0, tint: [1, 0.5, 0.82], power: 18 }, rail: 'guard', tube: 'rock',
    paint: 'white', far: 'neon', work: 0.2, roadGlow: 1.0,
  },
};
export const MAP_LIST = ['keys'];
/** Weather you can pick in settings ('map' = whatever the map has). */
export const WEATHERS = ['map', 'clear', 'rain', 'snow', 'fog'];
/** Grip for each kind of weather (rain and snow make the road slippier). */
export const WEATHER_GRIP = { clear: 1, rain: 0.92, snow: 0.86, fog: 1 };
export const mapById = () => MAPS.keys;
