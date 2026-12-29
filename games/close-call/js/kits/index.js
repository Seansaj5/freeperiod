// Every district names the kit that dresses it (see zones in city.js). Each kit is a class:
//   static kits = ['ocean', ...]   the names it answers to
//   constructor(ctx)               build models and pools once (ctx is the Scenery: pool, mat, tex, hi, graphics, shared props)
//   fill(c)                        dress one 160 m Chunk; c.zone.kit says which of its districts this is
//   tick(time, cam)                optional, every frame
//   static lazy = true             optional: far from where most people drive, so it is built only when you come near
import { Plain } from './plain.js';
import { Beach } from './beach.js';
import { Downtown } from './downtown.js';
import { West } from './west.js';
import { Keys } from './keys.js';
import { Shore } from './fl-shore.js';
import { Olas } from './fl-olas.js';
import { FlCity } from './fl-city.js';
import { Port } from './fl-port.js';
import { I95 } from './fl-i95.js';
import { A1A } from './fl-a1a.js';

export const KITS = [Beach, Downtown, West, Keys, Shore, Olas, FlCity, Port, I95, A1A];
export const kitFor = (name) => KITS.find((K) => K.kits.includes(name)) || Plain;
