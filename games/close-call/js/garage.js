import { CARS, DEFAULT_CAR } from './cars.js';
import { LANE_MODES } from './maps.js';
import { setTune, sportOf, tuneOf } from './tuning.js';

// These are save aliases only. Leave the old paint and tuning entries intact for older clients.
const previous = {
  mango: ['pocket','commuter','hatchr','audytt'],
  marlin: ['ronin','supremo','gtz','porsha','rx7','bmv3','bmv4','caymon','gt3r','lfa','bmv1'],
  barracuda: ['thunder','hellkat','vanta','corvex','masarotti','granturi','amggt','e63'],
  current: ['teslo','tycan','rs6','quattro','ghibla','levanta','gwagen'],
  solstice: ['spectre','audy','uragano','ferrano','mclarson','eclipse','aventa','bugani','jesca','nsx','fordgt','huayro','p919','mc12','claude'],
};
export const fleet = CARS.map(c => c.id);

export function loadGarage(save) {
  const lanes = save.route?.lanes;
  save.route = { map:'keys', lanes:LANE_MODES.includes(lanes) ? lanes : 4 };
  if (save.keysEdition !== 1) {
    // When several cars map to one, keep the best stage of each part and prefer the selected paint.
    for (const id of fleet) {
      const ids = [...(previous[id] || [])].sort((a,b) => Number(b === save.car) - Number(a === save.car));
      const paint = ids.map(old => save.paint[old]).find(Number.isInteger);
      if (paint != null) save.paint[id] ??= paint;
      const levels = tuneOf(save, id);
      let sport = sportOf(save, id);
      for (const old of ids) {
        if (!save.tune[old]) continue;
        tuneOf(save, old).forEach((v,i) => { levels[i] = Math.max(levels[i], v); });
        sport = Math.max(sport, sportOf(save, old));
      }
      setTune(save, id, levels, sport);
    }
    save.keysEdition = 1;
  }
  if (!fleet.includes(save.car)) save.car = fleet.find(id => previous[id]?.includes(save.car)) || DEFAULT_CAR;
  save.owned = [...fleet];
}
