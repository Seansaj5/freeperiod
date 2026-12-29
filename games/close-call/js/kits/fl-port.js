// Port Everglades: cruise ships, containers and tanks, the airport behind, the 17th Street bridge and the inlet.
// Its models: art/city_port.py -> art/city-port.bin.gz. What stands there whatever road you are on is placed once (fl-port-basin.js,
// fl-port-field.js); the chunks dress the roadsides (fl-port-road.js).
import * as THREE from 'three';
import { names } from '../assets.js';
import { Pictures, Points, Site } from './west-site.js';
import { dotMaterial } from './west.js';
import { Fixed, Floor, PortStock } from './fl-port-fixed.js';
import { Basin } from './fl-port-basin.js';
import { Field } from './fl-port-field.js';
import { Roads } from './fl-port-road.js';
import { Shore } from './fl-port-shore.js';
import { Green } from './fl-port-green.js';
import { paintAtlas } from './fl-port-atlas.js';

/** Models borrowed from the other files; "a=b": b, known here as a. */
const FILES = {
  plants: ['royal', 'coconut', 'sabal', 'date_palm', 'fan_palm', 'oak', 'almond', 'poinciana', 'sea_grape', 'hedge', 'hedge_low', 'bush', 'bush_flower', 'hibiscus', 'bougainvillea', 'croton', 'agave', 'mangrove', 'flowerbed', 'planter', 'grass_tuft', 'sea_oats', 'banana', 'reeds'],
  street: [...'abcdefghi'].map((k) => 'parked_' + k).concat(['bench', 'bin', 'hydrant', 'bus_stop', 'signal', 'bollard', 'cafe_set', 'umbrella', 'dumpster', 'barrier', 'fence', 'pole', 'billboard_frame', 'person_g', 'person_h']),
  west: ['jet_a', 'jet_b', 'jumbo', 'freighter', 'jet_bridge', 'hangar', 'fuel_truck', 'bag_train', 'stairs_truck', 'apron_bus', 'pushback', 'windsock', 'approach_low', 'approach_high', 'field_light', 'field_sign', 'papi', 'flood_mast', 'trainer', 'palmetto', 'snag', 'egret', 'heron', 'ibis', 'cargo', 'gas'],
  beach: ['guard_a', 'guard_b', 'guard_c', 'guard_d', 'guard_e', 'beach_set', 'lounger', 'towel', 'cabana', 'volley', 'yacht_a', 'yacht_b', 'sport', 'sail_a', 'sail_b', 'drystack', 'garage', 'tiki'],
  keys: ['cutter', 'charter', 'anglers', 'gull', 'bird', 'green', 'red', 'buoy'],
};

function picture(hi) { if (typeof document === 'undefined') return new THREE.Texture(); const t = new THREE.CanvasTexture(paintAtlas(hi ? 1 : 0.5)); t.anisotropy = 4; return t; }

export class Port {
  static kits = ['ftport', 'inlet'];
  static lazy = true; // built, and its models fetched, when you come within a few kilometres
  constructor(ctx) {
    this.x = ctx; const sky = ctx.w.skyMat.uniforms; this.uT = { value: 0 }; this.night = sky.uNight;
    this.stock = new PortStock(ctx, { files: { get port() { return names('port'); }, ...FILES }, cut });
    this.dotMat = ctx.mat(dotMaterial(this.uT, this.night, ctx.w.reach * 3, ctx.hi)); this.lamps = new Points(ctx, this.dotMat);
    this.pictures = new Pictures(ctx, ctx.tex(picture(ctx.hi)), 40);
    this.group = new THREE.Group(); ctx.group.add(this.group);
    this.fixed = new Fixed(this); this.floor = new Floor();
    this.green = new Green(this); this.parts = [new Basin(this), new Field(this), new Shore(this), this.green]; this.roads = new Roads(this);
    this.fixed.finish(this.group); this.floor.finish(ctx, this.group);
  }

  fill(c) {
    const site = new Site(this, c); this.roads.fill(site, c); this.lamps.put(c.slot, site.dots);
    if (site.land.size) { const m = new THREE.Mesh(site.land.geometry(), this.x.skin); m.userData.noShadow = true; c.meshes.push(m); }
  }

  tick(time, cam) {
    this.uT.value = time; this.stock.eye = cam; this.dotMat.uniforms.uH.value = this.x.w.renderer.domElement.height * 0.5;
    this.fixed.tick(); for (const p of this.parts) p.tick?.(time, cam);
  }
  dispose() { for (const p of this.parts) p.dispose?.(); this.fixed.dispose(); this.floor.dispose(); this.x.group.remove(this.group); }
}

/** Metres to which a model is drawn at all; 0 leaves it to its size. */
const FAR = /_(hull|side|fore|aft|top)$|^boxship|^crane|^chimney|^powerhouse|^tank|^silos|^boxes_[ab]|^strad|^terminal|^air_|^biz_|^jumbo|^jet_[ab]$|^hangar|^fbo|^warehouse|^tower17|^condo17|^hotel_m|^conv$/;
const cut = (name) => (FAR.test(name) ? 6500 : 0);
