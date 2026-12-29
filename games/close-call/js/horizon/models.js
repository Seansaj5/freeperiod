// What may stand in the new blocks: buildings from the districts' own files, and trees. Used by plan.js and north.js.

// name: [file, x from, x to, z from, z to, height]. What may stand in the new blocks.
export const MODELS = {
  house_a: ['west', -10, 10, -11, 2, 6], house_b: ['west', -9, 9, -12, 3, 9], house_c: ['west', -8, 9, -10, 2, 6], house_d: ['west', -10, 9, -11, 6, 5], house_e: ['west', -9, 9, -10, 2, 5], house_f: ['west', -5, 6, -10, 1, 5],
  house_f2: ['west', -5, 6, -11, 1, 5], house_g: ['west', -12, 10, -12, 3, 9], house_h: ['west', -9, 9, -11, 3, 7], flats_a: ['west', -11, 13, -10, 2, 7], flats_b: ['west', -9, 10, -12, 2, 10],
  sh_cafe: ['west', -6, 6, -11, 1, 6], sh_records: ['west', -6, 6, -12, 1, 10], sh_bakery: ['west', -5, 5, -12, 1, 6], sh_hotel: ['west', -8, 8, -13, 1, 14], sh_laundry: ['west', -6, 6, -11, 2, 5], sh_bodega: ['west', -7, 7, -12, 1, 5], sh_dance: ['west', -6, 6, -12, 1, 9],
  cinema: ['west', -10, 10, -24, 4, 18], mall: ['west', -23, 24, -14, 4, 10], gas: ['west', -9, 9, -17, 4, 6], church: ['west', -8, 11, -24, 1, 16], school: ['west', -29, 29, -14, 6, 11], water_tower: ['west', -7, 7, -7, 7, 35],
  cargo: ['west', -21, 21, -26, 17, 10], hangar: ['west', -22, 22, -38, 1, 18], tank_farm: ['west', -21, 21, -15, 1, 10], hotel_tall: ['west', -19, 19, -17, 12, 46], motel: ['west', -20, 28, -8, 18, 10], car_park: ['west', -32, 28, -32, 0, 17], packing_house: ['west', -23, 23, -17, 4, 9],
  jet_a: ['west', -18, 18, -20, 19, 12], jet_b: ['west', -18, 18, -22, 20, 12], jumbo: ['west', -30, 30, -33, 31, 18], freighter: ['west', -26, 26, -29, 28, 17], pool: ['west', -5, 5, -5, 3, 1], pool_cage: ['west', -6, 6, 0, 7, 4], shed: ['west', -2, 2, -2, 0, 3],
  condo_a: ['beach', -17, 17, -24, 5, 93], condo_b: ['beach', -18, 18, -24, 5, 85], condo_c: ['beach', -17, 17, -23, 5, 97], condo_d: ['beach', -15, 15, -24, 5, 113], resort_a: ['beach', -43, 43, -28, 13, 62], resort_c: ['beach', -43, 43, -22, 13, 68], resort_d: ['beach', -35, 35, -22, 13, 80],
  block_a: ['beach', -19, 19, -16, 6, 30], block_b: ['beach', -12, 12, -20, 2, 22], low_a: ['beach', -10, 10, -16, 2, 13], low_b: ['beach', -13, 13, -11, 2, 8], low_c: ['beach', -10, 10, -15, 3, 10], villa_a: ['beach', -10, 11, -15, 3, 7], villa_b: ['beach', -11, 11, -15, 3, 10], villa_c: ['beach', -10, 10, -14, 2, 8],
  shed_d: ['downtown', -21, 21, -16, 16, 11], vault: ['downtown', -14, 14, -17, 17, 13], depot: ['downtown', -23, 23, -16, 16, 17], brewery: ['downtown', -21, 21, -17, 17, 15], loft: ['downtown', -18, 18, -15, 19, 30], rowa: ['downtown', -22, 22, -16, 16, 18], rowb: ['downtown', -22, 22, -16, 16, 25],
  deco: ['downtown', -17, 17, -17, 20, 42], bank: ['downtown', -20, 20, -16, 18, 26], skycourt: ['downtown', -25, 25, -12, 18, 87], brise: ['downtown', -24, 24, -14, 18, 117], terrace: ['downtown', -25, 24, -20, 24, 141], marina: ['downtown', -22, 22, -21, 22, 170], drum: ['downtown', -22, 22, -22, 22, 163],
  ballpark: ['downtown', -104, 104, -103, 103, 53], shops_a: ['beach', -12, 12, -14, 2, 6], shops_b: ['beach', -11, 11, -15, 1, 9], shops_c: ['beach', -10, 10, -15, 1, 8], drystack: ['beach', -12, 12, -10, 1, 11], resort_b: ['beach', -43, 43, -22, 13, 90],
  yacht_a: ['beach', -3, 3, -13, 14, 7], yacht_b: ['beach', -2, 2, -8, 9, 5], sport: ['beach', -1, 1, -6, 6, 3], sail_a: ['beach', -2, 2, -6, 7, 16], sail_b: ['beach', -2, 2, -6, 7, 16], cruiser: ['keys', -2, 2, -8, 9, 6], console: ['keys', -1, 1, -5, 5, 3], landing: ['west', -1, 1, -16, 0, 1],
  stilts0: ['keys', -6, 6, -5, 9, 8], stilts2: ['keys', -6, 6, -6, 9, 9], cottage: ['keys', -6, 6, -6, 6, 7],
};
/** What a model is called in its file, where two files use the same name. */
export const FILE_NAME = { low_a: 'flats_a', low_b: 'flats_b', low_c: 'flats_c', shed_d: 'shed', landing: 'dock' };

export const HOUSES = ['house_a', 'house_b', 'house_c', 'house_d', 'house_e', 'house_g', 'house_h', 'house_c', 'house_h'], SMALL = ['house_f', 'house_f2', 'house_e', 'house_c', 'house_f'], RICH = ['house_g', 'house_b', 'villa_a', 'villa_b', 'villa_c', 'house_d'];
export const FLATS = ['flats_a', 'flats_b', 'low_a', 'low_b', 'low_c'], SHOPS = ['sh_cafe', 'sh_records', 'sh_bakery', 'sh_laundry', 'sh_bodega', 'sh_dance', 'sh_bodega', 'sh_laundry', 'sh_hotel'], SHEDS = ['cargo', 'shed_d', 'depot', 'vault', 'packing_house', 'brewery'];
export const MID = ['block_a', 'block_b', 'rowa', 'rowb', 'loft', 'low_a', 'hotel_tall', 'deco'], OFFICE = ['skycourt', 'bank', 'hotel_tall', 'brise', 'deco', 'condo_a'], CONDO = ['condo_a', 'condo_b', 'condo_c', 'condo_d', 'resort_d', 'resort_a', 'resort_c'], HIGH = ['terrace', 'marina', 'drum', 'brise', 'condo_d', 'condo_c', 'skycourt'];
export const TREES = ['oak', 'royal', 'coconut', 'almond', 'poinciana', 'sabal', 'banyan', 'fan_palm', 'date_palm', 'pine', 'cypress', 'mangrove', 'sea_grape'];
export const SHRUBS = ['bush', 'bush_flower', 'hibiscus', 'bougainvillea', 'fern', 'croton', 'bush', 'agave'];
export const LEAFY = ['oak', 'oak', 'banyan', 'almond', 'poinciana', 'royal', 'oak'], STREET = ['oak', 'royal', 'coconut', 'almond', 'poinciana', 'sabal', 'royal'], SPARSE = ['sabal', 'royal', 'fan_palm', 'coconut', 'almond'], SHORE = ['coconut', 'coconut', 'sabal', 'sea_grape', 'royal'];
export const WALLS = [0xf4ead8, 0xf6d9c6, 0xd6e8df, 0xf3e2a9, 0xe9c9c4, 0xcfe0ec, 0xfaf4ea, 0xe6d3ee, 0xf2c8a2, 0xc9dcc0], TOWERS = [0xffffff, 0xf4eadc, 0xe6eef4, 0xf6e2d6, 0xe4f0ea], METAL = [0xe8e6e2, 0xc9d3d6, 0xe0cfae, 0xb9c8c4, 0xd9b29f, 0xd7d9de];
