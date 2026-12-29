// I-95 between Miami and Fort Lauderdale: the inland way from one city to the other, both directions.
// Its models: art/city_i95.py -> art/city-i95.bin.gz. What stands along the road is a table in fl-i95-plan.js; the interchange, the
// guitar hotel, the park and the stadium stand whether or not the road beside them is loaded, and are in fl-i95-fixed.js.
import * as THREE from 'three';
import { names } from '../assets.js';
import { SLOTS } from '../gfx-slots.js';
import { Pictures, Points, Site } from './west-site.js';
import { Stock } from './west-stock.js';
import { dotMaterial } from './west.js';
import { paintAtlas } from './fl-i95-art.js';
import { Wash } from './fl-i95-light.js';
import { Fixed } from './fl-i95-fixed.js';
import { dress } from './fl-i95-plan.js';

const FIXED = 6; // chunk slots of my own in the Stock, never cleared: what stands for good
const FILES = {
  get i95() { return names('i95'); }, // known once the file is here, and nobody asks sooner
  west: ['house_a', 'house_b', 'house_c', 'house_d', 'house_e', 'house_g', 'house_h', 'pool', 'flats_a', 'flats_b', 'school', 'school_bus', 'container', 'mobile_home', 'boat_trailer', 'tank_farm', 'hangar', 'flood_mast', 'jet_b', 'hoop_house', 'pot_palm', 'barn', 'approach_low', 'board_fence'],
  beach: ['block_a', 'block_b', 'low_a=flats_a', 'low_b=flats_b', 'low_c=flats_c', 'tower_a=condo_a', 'tower_c=condo_c', 'yacht_a', 'yacht_b', 'sport', 'runabout', 'sail_a', 'fountain', 'blimp', 'pooldeck_a'],
  plants: ['royal', 'coconut', 'sabal', 'date_palm', 'fan_palm', 'banana', 'oak', 'banyan', 'almond', 'poinciana', 'sea_grape', 'hedge', 'bush', 'bush_flower', 'hibiscus', 'bougainvillea', 'fern', 'agave', 'croton', 'reeds', 'cypress', 'pine', 'flowerbed'],
  street: [...'abcdefghi'].map((k) => 'parked_' + k).concat(['dumpster', 'fence', 'pole', 'bus_stop', 'umbrella', 'crate']),
};

export class I95 {
  static kits = ['i95'];
  static lazy = true; // built, and its models fetched, when you come within a few kilometres
  constructor(ctx) {
    this.x = ctx; this.uT = { value: 0 }; this.group = new THREE.Group(); ctx.group.add(this.group);
    this.stock = new Stock(ctx, { files: FILES, slots: SLOTS + FIXED });
    const map = typeof document === 'undefined' ? new THREE.Texture() : new THREE.CanvasTexture(paintAtlas(ctx.hi ? 1 : 0.5)); map.anisotropy = 4; ctx.tex(map);
    this.pictures = new Pictures(ctx, map, 60);
    this.dotMat = ctx.mat(dotMaterial(this.uT, ctx.w.skyMat.uniforms.uNight, ctx.w.reach * 1.6, ctx.hi)); this.lamps = new Points(ctx, this.dotMat, 110);
    this.wash = new Wash(ctx, this.uT, 40);
    this.fixed = new Fixed(this, map);
  }
  fill(c) {
    const t = new Site(this, c); t.wash = this.wash; t.hi = this.x.hi; dress(t, c); this.lamps.put(c.slot, t.dots);
    if (t.land.size) { const m = new THREE.Mesh(t.land.geometry(), this.x.skin); m.userData.noShadow = true; c.meshes.push(m); }
  }
  tick(time, cam) { this.stock.eye = cam; this.uT.value = time; this.dotMat.uniforms.uH.value = this.x.w.renderer.domElement.height * 0.5; this.fixed.tick(time, cam); }
  dispose() { this.fixed.dispose(); this.x.group.remove(this.group); }
}
