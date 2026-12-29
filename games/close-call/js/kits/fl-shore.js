// Fort Lauderdale Beach: A1A between a wall of hotels and the sea. The models are made in Blender (art/city_shore.py) and kept in one
// Stock (west-stock.js). fl-shore-plan.js says which building stands where; fl-shore-hotels.js, fl-shore-sand.js and fl-shore-marina.js
// dress a stretch; this file owns what they share: signs, lamps, sea oats, the ribbon of light, boats at sea, and the skyline.
import * as THREE from 'three';
import { SLOTS } from '../gfx-slots.js';
import { coastAt } from '../land.js';
import { light } from '../shade.js';
import { rng } from '../util.js';
import { CELLS, paintAtlas } from './fl-shore-atlas.js';
import { ribbon } from './fl-shore-glow.js';
import { CARS, Hotels } from './fl-shore-hotels.js';
import { Marina } from './fl-shore-marina.js';
import { GATES, PARK, PLOTS, STREETS, WALLS, flat } from './fl-shore-plan.js';
import { Beach, sandAt } from './fl-shore-sand.js';
import { shoreSkin } from './fl-shore-skin.js';
import { fieldMaterial, fieldMesh, shuffle, tuft } from './west-field.js';
import { Pictures, Points, Site } from './west-site.js';
import { Stock } from './west-stock.js';

const Y = 3.2, TALL = PLOTS.filter((p) => p[4].tall);
const FILES = {
  shore: ['sail', 'crown_tower', 'ripple', 'ribbons', 'fins', 'terraces', 'condo_70', 'shell', 'sawtooth', 'pod_shell', 'pod_terrace', 'pod_shops', 'pod_court', 'mid_corner', 'mid_panels', 'mid_grid', 'mid_boxes', 'garage', 'motel_court', 'motel_wing', 'motel_fold', 'bar_corner', 'bar_palapa', 'bar_glass',
    'shop_surf', 'shop_row', 'shop_cone', 'shop_market', 'plaza', 'shades', 'pylon_motel', 'pylon_slab', ...['tidemark', 'savara', 'windrose', 'coralquay', 'breakwater', 'jib', 'elmar', 'lantern'].map((k) => 'name_' + k), 'gate', 'lamp_mast', 'bench_wave', 'cycles', 'rinse', 'notice', 'watch_a', 'watch_b', 'rental', 'beach_hut', 'ropes',
    'pavilion', 'rack_kayaks', 'park_gate', 'ranger', 'picnic', 'dock', 'superyacht', 'flybridge', 'sportfisher', 'harbour', 'pumps'],
  beach: ['flats_a', 'flats_b', 'flats_c', 'block_a', 'block_b', 'hobie', 'volley', 'beach_set', 'towel', 'yacht_a', 'yacht_b', 'sport', 'runabout', 'sail_a', 'sail_b', 'parasail', 'jet', 'drystack', 'liner'],
  plants: ['royal', 'coconut', 'sabal', 'date_palm', 'oak', 'banyan', 'almond', 'poinciana', 'sea_grape', 'hedge_low', 'bush', 'hibiscus', 'bougainvillea', 'fern', 'planter'],
  street: [...CARS, 'bench', 'bin', 'bike', 'scooter', 'cafe_set', 'umbrella'],
};
const CUT = { bench: 220, bin: 160, bike: 180, scooter: 220, cafe_set: 200, umbrella: 320, towel: 260, cycles: 160, notice: 200, ropes: 220, rinse: 260, planter: 300, fern: 180, picnic: 200, bench_wave: 260 };

export class Shore {
  static kits = ['ftbeach'];
  static lazy = true;

  constructor(ctx) {
    this.x = ctx; this.cells = CELLS; this.road = ctx.city.byId.lauderdale; this.live = new Set(); this.uT = { value: 0 };
    this.stock = new Stock(ctx, { files: FILES, slots: SLOTS + TALL.length, cut: (n) => CUT[n] || 0 });
    this.stock.ready.then((ok) => { this.pictures.dirty = true; if (ok && this.stock.batches) for (const m of new Set(this.stock.batches.map((b) => b.material))) shoreSkin(m, ctx); });
    this.pictures = new Pictures(ctx, ctx.tex(typeof document === 'undefined' ? new THREE.Texture() : paintAtlas(ctx.hi ? 2 : 1)), 60);
    this.lamps = new Points(ctx, ctx.mat(lampMaterial(ctx)), 120); this.fieldMat = ctx.mat(fieldMaterial(this.uT));
    this.oats = tuft(9, 0.34, 1.25, rng(37), [0.16, 0.20, 0.07], [0.86, 0.74, 0.42], 0.03);
    this.hotels = new Hotels(this); this.beach = new Beach(this); this.marina = new Marina(this);
    this.skyline(); this.glow = ribbon(ctx, this.road, this.runs(), sandAt); this.sea();
  }
  /** The wave wall without its gates. */
  runs() { return WALLS.flatMap(([a, b]) => { const G = GATES.filter((g) => g > a && g < b), out = []; let s = a; for (const g of G) { if (g - 4 > s) out.push([s, g - 4]); s = g + 4; } out.push([s, b]); return out; }).map(([a, b]) => [a, b]); }

  // ---- the skyline: the towers stand from the moment the kit is there, so that the beach shows from the bridge over the inlet. A tower
  // belongs to its stretch of road while that is on screen (rays look there), and to a slot of its own otherwise.
  skyline() {
    this.tall = TALL.map(([model, s, side, out, o], i) => {
      const st = this.road.station(s), p = this.road.toWorld(st, side * (this.road.wallAt(st, side) + out), {}), k = Array.isArray(o.k) ? o.k : [1, 1, 1];
      return { at: [p.x, Y, p.z, p.h + (side * Math.PI) / 2 + (o.turn || 0), ...k, o.tint ?? 0xffffff], model, s, side, own: SLOTS + i, slot: -1 };
    });
    for (const e of this.tall) this.stand(e, e.own);
    this.x.pools.push({ clear: (slot) => { for (const e of this.tall) if (e.slot === slot) this.stand(e, e.own); }, update() {}, dispose() {} });
  }
  stand(e, slot) { if (slot !== e.own) this.stock.clear(e.own); e.slot = slot === e.own ? -1 : slot; this.stock.put(slot, e.model, ...e.at); }
  raise(t, model, s, side) { const e = this.tall.find((q) => q.model === model && q.s === s && q.side === side); if (e && e.slot < 0) this.stand(e, t.slot); }

  fill(c) {
    const t = new Site(this, c); t.floor = 3.0;
    this.hotels.fill(t, c); this.beach.fill(t, c); this.marina.fill(t, c); this.ways(c); this.lamps.put(c.slot, t.dots);
    if (t.land.size) { const m = new THREE.Mesh(t.land.geometry(), this.x.skin); m.userData.noShadow = true; c.meshes.push(m); }
    if (!t.fields.length) return;
    const mid = c.at((c.s0 + c.s1) / 2, 0), fields = t.fields.map(({ base, list, reach }) => { const m = fieldMesh(base, shuffle(list, t.rnd), this.fieldMat); m.userData.span = reach; m.userData.noShadow = true; c.meshes.push(m); return m; }), e = { fields, x: mid.x, z: mid.z };
    this.live.add(e); fields[0].geometry.addEventListener('dispose', () => this.live.delete(e));
  }

  /** Where people walk (js/crowd.js): the bricks along the wave wall, the pavement before the hotels, the wet sand. */
  ways(c) {
    const { crowd } = this.x, { road } = c, a = flat(c.s0 + 0.01), F = (s) => flat(road.station(s)); if (!crowd || a > 1256 || a + c.length < -590) return;
    const across = (L, r) => L.map((q) => road.station(q)).filter((q) => q > c.s0 - r && q < c.s1 + r).map((q) => [q - r, q + r]);
    crowd.walk(c, -1, 4.45, 7.35, 0, { kerb: -1, busy: 15, road: true, pass: across(STREETS, 5.5), where: (s) => { const f = F(s); return f > -585 && f < 1230 && !(f > PARK[0] - 4 && f < PARK[1] + 4); } });
    if (a > 1240 || a + c.length < -222) return; const open = (s) => { const f = F(s); return f > -222 && f < 1244; };
    crowd.walk(c, 1, 4.45, 7.25, 0, { kind: 'prom', busy: 19, road: true, key: 1, pass: across(GATES, 2.4), where: open });
    const p = {}, L = Array.from({ length: 11 }, (_, i) => { const s = c.s0 + (c.length * i) / 10, w = road.wallAt(s, 1); let x = 60, y = 170; for (let k = 0; k < 9; k++) { const m = (x + y) / 2; road.toWorld(s, w + m, p); if (coastAt(p.x, p.z) > 6.5) x = m; else y = m; } return x; });
    const wet = (s) => { const u = Math.max(0, Math.min(9.999, ((s - c.s0) / c.length) * 10)), i = Math.floor(u); return L[i] + (L[i + 1] - L[i]) * (u - i); };
    crowd.walk(c, 1, (s) => wet(s) - 4, wet, 0.02, { kind: 'sand', busy: 7, key: 2, where: open });
  }

  // ---- out at sea
  sea() {
    const M = (name, n, tints) => Array.from({ length: n }, (_, i) => this.stock.mover(name, tints ? tints[i % tints.length] : 0xffffff));
    this.sails = M('sail_b', 4); this.cats = M('hobie', 4, [0xe8685a, 0x2f9fa6, 0xf0a04a, 0xf6f3ec]); this.para = M('parasail', 2); this.jets = M('jet', 4); this.boats = M('sportfisher', 2); this.liner = M('liner', 1);
    this.all = [...this.sails, ...this.cats, ...this.para, ...this.jets, ...this.boats, ...this.liner]; this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ';
  }
  move(m, e, y, n, ry, rx = 0, rz = 0, k = 1) { const { o } = this; o.position.set(-e, y, n); o.rotation.set(rx, ry, rz); o.scale.setScalar(k); o.updateMatrix(); m.matrix.copy(o.matrix); }

  tick(time, cam) {
    this.stock.eye = cam; this.uT.value = time; const { x, z } = cam.position, near = z > 5200 && z < 11500 && x < -1500, eve = light.uHour.value.z;
    this.glow.visible = eve > 0.02 && near && z > 6400 && z < 10500; const u = this.lamps.m.material.uniforms; u.uT.value = time; u.uH.value = this.x.w.renderer.domElement.height * 0.5;
    for (const m of this.all) m.shown = near; if (!this.stock.batches) this.pictures.m.visible = this.lamps.m.visible = false; // no signs and lamps in the air while the models are still on their way
    if (near) {
      // west is +x, so a boat heading by angle a goes (sin a, cos a) in (x, z); east is minus x
      this.sails.forEach((m, i) => { const a = time * 0.006 * (i % 2 ? 1 : -1) + i * 1.7, R = 700 + i * 160, e = 4150 + i * 130 + 60 * Math.sin(a * 2), n = 8300 + Math.sin(a) * R; this.move(m, e, 0.1 + 0.1 * Math.sin(time * 0.8 + i), n, Math.cos(a) * (i % 2 ? 1 : -1) > 0 ? 0.15 : Math.PI - 0.15, 0.02 * Math.sin(time * 0.7 + i), 0.1, 1.1); });
      this.cats.forEach((m, i) => { const a = time * 0.03 * (i % 2 ? 1 : -1) + i * 2.1, e = 3880 + i * 26 + 40 * Math.cos(a), n = 7950 + i * 260 + 110 * Math.sin(a), d = i % 2 ? 1 : -1; this.move(m, e, 0.05 + 0.08 * Math.sin(time * 1.4 + i), n, Math.atan2(40 * Math.sin(a) * d, 110 * Math.cos(a) * d), 0, 0.12); });
      this.para.forEach((m, i) => { const a = time * 0.02 + i * 3, k = 620; this.move(m, 3960 + i * 90 - 50 * Math.cos(a), 0.1, 8250 + i * 500 + Math.sin(a) * k, Math.atan2(-50 * Math.sin(a), k * Math.cos(a))); });
      this.jets.forEach((m, i) => { const a = time * (0.4 + 0.05 * i) * (i % 2 ? 1 : -1) + i * 2, k = i % 2 ? 1 : -1, n = 7900 + i * 330; this.move(m, 3850 + (i % 3) * 18 + Math.cos(a) * 28, 0.12 + 0.12 * Math.sin(time * 5 + i), n + Math.sin(a) * 46, Math.atan2(28 * Math.sin(a) * k, 46 * Math.cos(a) * k), -0.06, -0.16 * k); });
      this.boats.forEach((m, i) => { const v = (time * (9 + i * 2) + i * 2100) % 4600; this.move(m, 4040 + i * 170, 0.12 + 0.1 * Math.sin(time * 2 + i), i ? 10400 - v : 5900 + v, i ? Math.PI : 0, -0.05); });
      { const v = (time * 3.2) % 5200; this.move(this.liner[0], 4900, 0, 10800 - v, Math.PI); }
    }
    for (const e of this.live) { const d = Math.hypot(e.x - x, e.z - z) - 60; for (const f of e.fields) { const k = d / (f.userData.span * this.x.graphics.sceneryScale); f.visible = k < 1; f.geometry.instanceCount = Math.ceil(f.userData.count * (k < 0.3 ? 1 : Math.max(0.12, 1 - (k - 0.3) * 1.3))); } }
  }
  dispose() { this.glow.removeFromParent(); this.glow.geometry.dispose(); }
}

/** Lamps: soft round points that never shrink below two pixels, out by day. aDot = size, flashes a second, metres it drifts (as Site.dot writes them). */
function lampMaterial(ctx) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uHour: light.uHour, uH: { value: 400 } },
    vertexShader: `attribute vec3 aDot, color; uniform float uT, uH; uniform vec4 uHour; varying vec3 vC;
      void main(){ vec4 q = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * q; float px = aDot.x * uH * projectionMatrix[1][1] / max(1.0, -q.z), k = max(px, 2.2); gl_PointSize = min(k, 80.0);
        float on = aDot.y > 0.0 ? smoothstep(0.2, 0.75, sin(uT * aDot.y * 6.283)) : 1.0; vC = color * color * on * uHour.z * min(1.0, 0.3 + px / k) * exp(-max(-q.z, 0.0) * 0.0012) * ${ctx.hi ? '1.7' : '1.0'}; }`,
    fragmentShader: 'varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, g = max(0.0, 1.0 - r); gl_FragColor = vec4(vC * (g * g * 0.55 + smoothstep(0.42, 0.2, r)), 1.0); }',
  });
}
