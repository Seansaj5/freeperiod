// Downtown Fort Lauderdale: the towers and the Riverwalk along the New River, and I-95 past them down to 17th Street.
// Its models: art/city_flcity.py -> art/city-flcity.bin.gz. Three parts dress it: fl-city-town.js holds what stands at fixed places and
// is seen from far away (skyline, river, bridges, railway), fl-city-walk.js the street, fl-city-i95.js both sides of the motorway.
import * as THREE from 'three';
import { names } from '../assets.js';
import { SLOTS } from '../gfx-slots.js';
import { Pictures, Points, Site } from './west-site.js';
import { Stock } from './west-stock.js';
import { dotMaterial } from './west.js';
import { paintArt } from './fl-city-art.js';
import { TOWERS, Town } from './fl-city-town.js';
import { Walk } from './fl-city-walk.js';
import { Broward } from './fl-city-i95.js';

const PLANTS = ['royal', 'coconut', 'sabal', 'date_palm', 'fan_palm', 'oak', 'banyan', 'almond', 'poinciana', 'sea_grape', 'hedge', 'hedge_low', 'bush', 'bush_flower', 'hibiscus', 'bougainvillea', 'agave', 'croton', 'reeds', 'flowerbed', 'planter', 'grass_tuft', 'philodendron'];
const STREET = ['person_g', 'person_h', ...[...'abcdefghi'].map((k) => 'parked_' + k), 'bench', 'bin', 'hydrant', 'newsbox', 'bus_stop', 'signal', 'bollard', 'bike', 'scooter', 'cafe_set', 'umbrella', 'dumpster', 'crate', 'fence'];

export class FlCity {
  static kits = ['riverwalk', 'broward'];
  static lazy = true; // built, and its models fetched, when you come within a few kilometres
  constructor(ctx) {
    this.x = ctx; this.uT = { value: 0 }; this.night = ctx.w.skyMat.uniforms.uNight;
    this.stock = new Stock(ctx, { // one slot more than there are chunks: what stands in it stays
      slots: SLOTS + 1, cut: (name) => (TOWERS[name] ? (ctx.hi ? 7500 : 5200) : 0),
      files: { get flcity() { return names('flcity'); }, plants: PLANTS, street: STREET, west: ['house_a', 'house_b', 'house_c', 'house_d', 'house_e', 'house_g', 'house_h'] },
    });
    this.pictures = new Pictures(ctx, ctx.tex(typeof document === 'undefined' ? new THREE.Texture() : paintArt(ctx.hi ? 1 : 0.5)), 24);
    this.dotMat = ctx.mat(dotMaterial(this.uT, this.night, 6500, ctx.hi)); this.lamps = new Points(ctx, this.dotMat);
    this.group = new THREE.Group(); ctx.group.add(this.group);
    this.town = new Town(this); this.parts = { riverwalk: new Walk(this), broward: new Broward(this) };
  }
  fill(c) {
    const site = new Site(this, c); for (const k in this.parts) if (k === c.zone.kit || (k === 'riverwalk' && c.s0 < 4376)) this.parts[k].fill(site, c); this.lamps.put(c.slot, site.dots);
    if (site.land.size) { const m = new THREE.Mesh(site.land.geometry(), this.x.skin); m.userData.noShadow = true; c.meshes.push(m); }
  }
  tick(time, cam) {
    this.stock.eye = cam; this.uT.value = time; this.dotMat.uniforms.uH.value = this.x.w.renderer.domElement.height * 0.5;
    this.town.tick(time, cam);
  }
  dispose() { this.town.dispose(); this.x.group.remove(this.group); }
}
