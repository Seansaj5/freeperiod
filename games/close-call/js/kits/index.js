// Every district names the kit that dresses it (see zones in city.js). Each kit is a class:
//   static kits = ['ocean', ...]   the names it answers to
//   constructor(ctx)               build models and pools once (ctx is the Scenery: pool, mat, tex, hi, graphics, shared props)
//   fill(c)                        dress one 160 m Chunk; c.zone.kit says which of its districts this is
//   tick(time, cam)                optional, every frame
import { Plain } from './plain.js';
import { Beach } from './beach.js';
import { Downtown } from './downtown.js';
import { West } from './west.js';
import { Keys } from './keys.js';

export const KITS = [Beach, Downtown, West, Keys];
export const kitFor = (name) => KITS.find((K) => K.kits.includes(name)) || Plain;
