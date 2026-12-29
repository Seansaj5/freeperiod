// Everything you see except the player cars: sky, roads, barriers, speed traps, street lights and traffic.
// The city never moves. Every road near the camera is built in 160 m chunks, nearest first, and recycled behind.
import * as THREE from 'three';
import { SKY_AT, light } from './shade.js';
import { Sky, domeMaterial } from './sky.js';
import { grainTexture } from './surface.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { Sunlight, sortScene } from './sunlight.js';
import { GRAPHICS } from './graphics.js';
import { City } from './city.js';
import { Chunk } from './chunk.js';
import { Roadway, lampAt, LAMP_GAP } from './roadway.js';
import { Terrain } from './terrain.js';
import * as TRAFFIC from './traffic.js';
import { VARIANTS, paintTable, distantGeometry, midGeometry, trafficGeometry, farMaterial, slotMaterials, lightMaterial, glowMaterial, setCarLook, PAINT } from './models.js';
import { hash, lerp, rng, smooth } from './util.js';
import { mapById, solarAngle, sunlight } from './maps.js';
import { Scenery } from './scenery.js';
import { Horizon } from './horizon/index.js';
import { CHUNK, SLOTS, Pool, mergeGeos, radialTexture } from './gfx.js';

const { POLICE, KINDS } = TRAFFIC;
const DAY_SIDE = new THREE.Vector3(1, 0.93, 0.80);
const LAMP_IN = 2.6; // how far a lamp head reaches in over the road from the barrier
export const LAMP_Y = 11.6;


export class World {
  constructor(renderer, quality) {
    this.renderer = renderer;
    this.quality = quality;
    this.graphics = GRAPHICS[quality];
    this.hi = this.graphics.reflections;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x0d1226, 80, 700);
    this.scene.background = new THREE.Color(0x0b1224);
    this.city = null;
    this.road = null; // the road the player is on; main.js keeps it up to date
    this.chunks = new Map(); // "road:index" -> chunk on screen
    this.slots = Array.from({ length: SLOTS }, (_, i) => SLOTS - 1 - i); // free parts of the pools
    this.views = []; // stretches of road on screen: { road, s0, s1 }
    this.traffic = []; this.trafficCount = 0; // cars that matter to the player, in the player's road space
    this.eye = { x: 0, z: 0, h: 0 };
    this._v = {}; this._p = {};
    this.envCache = {};
    this.skyColors = new Map();
    this.mapId = null; this.lanes = 0;
    this.grain = grainTexture(renderer, this.graphics.grain, Math.min(this.graphics.filtering, 8));
    this.buildLights();
    this.buildSky();
    this.buildCommon();
    setCarLook(null, this.hi);
    this.buildTraffic();
  }

  /** Start (or restart). Same seed = same traffic, speed traps and road works for everyone; lanes picks where you begin. */
  setRoute({ map, lanes, seed, density = 1 }) {
    const m = mapById(map), fresh = !this.city || this.seed !== seed;
    if (fresh) {
      for (const c of this.chunks.values()) this.freeChunk(c);
      this.chunks.clear(); this.views.length = 0;
      this.seed = seed;
      this.city = new City(seed, m);
    }
    if (this.mapId !== m.id) { this.applyMap(m); }
    this.lanes = lanes;
    if ((fresh || this.density !== density || !this.cars) && TRAFFIC.Traffic) this.cars = new TRAFFIC.Traffic(this.city, density);
    this.density = density;
    this.road = this.city.start(lanes);
    this.checkpointOffset = 0;
  }

  // ---------- one-time setup ----------

  buildLights() {
    this.hemi = new THREE.HemisphereLight(0x7a8fcc, 0x2a1e16, 1.15);
    this.scene.add(this.hemi);
    this.dirLight = new THREE.DirectionalLight(0xa8bcff, 0.5);
    this.scene.add(this.dirLight);
    this.lightDirection = new THREE.Vector3();
    const S = this.graphics.shadows;
    if (S) this.sunlight = new Sunlight(this.renderer, this.scene, S.maps, S.size);
    // Reuse the nearest streetlights along the route.
    this.lamps = Array.from({ length: this.graphics.lamps }, () => {
      const lamp = new THREE.PointLight(0xffc27a, 24, 30, 1.3);
      this.scene.add(lamp);
      return lamp;
    });
  }

  buildSky() {
    const geo = new THREE.SphereGeometry(1500, 48, 24);
    const v3 = () => ({ value: new THREE.Vector3() });
    this.skyMat = domeMaterial({ uT: { value: 0 }, uTop: v3(), uMid: v3(), uGlow: v3(), uCloud: v3(), uStars: { value: 1 }, uSunDir: { value: new THREE.Vector3(0, -1, 0) }, uSunCol: v3(), uSun: { value: 0 }, uNight: { value: 0 } });
    this.clouds = new Sky(this.renderer, this.skyMat.uniforms, this.graphics.fineSky);
    this.sky = new THREE.Mesh(geo, this.skyMat);
    this.sky.renderOrder = -2;
    this.scene.add(this.sky);
  }

  buildCommon() {
    this.aniso = Math.min(this.graphics.filtering, this.renderer.capabilities.getMaxAnisotropy());
    this.matPaint = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    this.matGuard = this.hi ? new THREE.MeshStandardMaterial({ color: 0xa4aab4, metalness: 0.35, roughness: 0.55, side: THREE.DoubleSide }) : new THREE.MeshLambertMaterial({ color: 0x9aa0aa, side: THREE.DoubleSide });
    this.matFrame = new THREE.MeshLambertMaterial({ color: 0x4a505c });
    this.trapTex = trapTexture();
    this.matTrap = new THREE.MeshBasicMaterial({ map: this.trapTex, color: this.hi ? new THREE.Color(1.25, 1.25, 1.25) : 0xffffff });
    this.matTrapLed = new THREE.MeshBasicMaterial({ color: this.hi ? new THREE.Color(3, 0.15, 0.1) : 0xff2a20 });
    // street lights: pole with an arm reaching over the road (+x), a glowing head, and a pool of light on the road
    const poleGeo = mergeGeos([
      new THREE.CylinderGeometry(0.11, 0.17, LAMP_Y + 0.4, 8).translate(0, (LAMP_Y + 0.4) / 2, 0),
      new THREE.CylinderGeometry(0.07, 0.07, LAMP_IN + 0.3, 6).rotateZ(Math.PI / 2 - 0.08).translate((LAMP_IN + 0.3) / 2, LAMP_Y + 0.35, 0),
      new THREE.BoxGeometry(1.1, 0.22, 0.5).translate(LAMP_IN, LAMP_Y + 0.12, 0),
      new THREE.BoxGeometry(0.6, 0.5, 0.6).translate(0, 0.25, 0),
    ]);
    const g = (this.common = new THREE.Group());
    this.scene.add(g);
    const per = 8;
    this.poles = new Pool(g, poleGeo, new THREE.MeshLambertMaterial({ color: 0x3a3f4a }), per);
    // the glowing lenses: one per lamp (ray tracing reads their places from here). They fade to plain glass by day, like the lamps in surface.js
    const lens = new THREE.MeshBasicMaterial({ color: this.hi ? new THREE.Color(3, 2.3, 1.4) : 0xffd28a }), sun = this.skyMat.uniforms.uSunDir;
    lens.onBeforeCompile = (s) => { s.uniforms.uSunDir = sun; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSunDir;').replace('#include <opaque_fragment>', 'outgoingLight *= mix(0.10, 1.0, 1.0 - smoothstep(-0.02, 0.22, uSunDir.y));\n#include <opaque_fragment>'); };
    this.heads = new Pool(g, new THREE.BoxGeometry(0.66, 0.012, 0.25).translate(LAMP_IN + 0.04, LAMP_Y + 0.004, 0), lens, per);
    this.pools = new Pool(g, new THREE.PlaneGeometry(13, 17).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: radialTexture('rgba(255,190,110,0.5)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), per);
    this.halos = new Pool(g, new THREE.PlaneGeometry(4.2, 4.2).rotateX(Math.PI / 2).translate(LAMP_IN, LAMP_Y - 0.08, 0),
      new THREE.MeshBasicMaterial({ map: radialTexture('rgba(255,200,130,0.55)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), per);
    // guard rail posts
    const post = mergeGeos([
      new THREE.BoxGeometry(0.19,1.2,0.148).translate(0,0.6,0),
      new THREE.BoxGeometry(0.39,0.27,0.49).translate(0,0.205,0),
      new THREE.BoxGeometry(0.28,0.083,0.23).translate(0,1.21,0),
      new THREE.BoxGeometry(0.16,0.142,0.169).translate(0,1.017,0),
    ],[0x596073,0xcaced5,0xb6cbdf,0xffc160]);
    this.posts = new Pool(g, post, new THREE.MeshLambertMaterial({vertexColors:true}),4);
  }

  buildTraffic() {
    this.tGroup = new THREE.Group();
    this.scene.add(this.tGroup);
    const mats = (this.tMats = slotMaterials(null, true));
    Object.assign(mats[1],{transparent:true,opacity:1}); // each pane carries its own opacity
    const wheelMaterial=new THREE.MeshPhongMaterial({vertexColors:true,shininess:38,specular:0x414654});
    const head = lightMaterial(this.hi ? 2.2 : 1), tail = lightMaterial(this.hi ? 1.5 : 0.9);
    const headGlow = glowMaterial(0.55), tailGlow = glowMaterial(this.hi ? 0.5 : 0.75);
    const farPaint = farMaterial();
    mats.push(farPaint); // so it gets each map's reflections with the rest
    const tint = (m, n) => { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); return m; };
    const batch = (n, parts) => { // several meshes drawn from one matrix buffer
      const list = parts.filter(([geo]) => geo).map(([geo, mat]) => new THREE.InstancedMesh(geo, mat, n));
      for (const m of list) { m.instanceMatrix = list[0].instanceMatrix; m.count = 0; m.visible = m.frustumCulled = false; this.tGroup.add(m); }
      return { list, matrix: list[0].instanceMatrix, n, paint: tint(list[0], n) };
    };
    // Close up: a body with a cabin, separate wheels and flares. Then one mesh and its lamps.
    const near = (kind, v) => {
      const g = trafficGeometry(kind, true, v), n = 40, at = g.wheel.at;
      const b = batch(n, [[g.parts[PAINT], mats[PAINT]], ...[1, 2, 3].map((i) => [g.parts[i], mats[i]]), [g.head, head], [g.headGlow, headGlow], [g.tailGlow, tailGlow], [g.tail, tail]]);
      const wheels = new THREE.InstancedMesh(g.wheel.geometry, wheelMaterial, n * at.length);
      wheels.count = 0; wheels.visible = wheels.frustumCulled = false; this.tGroup.add(wheels);
      return Object.assign(b, { wheels, axles: at, radius: g.wheel.r, brakes: tint(b.list[b.list.length - 1], n), signals: g.signals, paints: paintTable(kind, v) });
    };
    const plain = (g, n) => { const b = batch(n, [[g.body, farPaint], [g.lights, tail]]); return Object.assign(b, { brakes: tint(b.list[1], n), height: g.height }); };
    this.tMeshes = KINDS.map((k) => VARIANTS[k.id].slice(0, this.hi ? 8 : 2).map((_, v) => Object.assign(near(k.id, v), { mid: plain(midGeometry(k.id, v), 100) })));
    // far away the cars of a kind share one shape; lorries keep their own, their loads show from further
    KINDS.forEach((k, i) => this.tMeshes[i].forEach((m, v, all) => { m.far = v && k.hl < 4 ? all[0].far : plain(distantGeometry(k.id, v), 240); }));
    for (const m of this.tMeshes.flat()) m.paint.castShadow = m.mid.paint.castShadow = this.dirLight.castShadow;
    this.batches = [...new Set(this.tMeshes.flat().flatMap((m) => [m, m.mid, m.far]))];
    this.tShadow = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: radialTexture('rgba(0,0,0,0.85)'), transparent: true, depthWrite: false }), 240);
    this.tShadow.count = 0; this.tShadow.frustumCulled = false;
    this.tGroup.add(this.tShadow);
    // indicator lights for cars changing lanes
    this.blinkers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.11, 0.07), new THREE.MeshBasicMaterial({ color: this.hi ? new THREE.Color(3.2, 1.5, 0.15) : 0xffa020 }), 80);
    this.blinkers.count = 0; this.blinkers.frustumCulled = false;
    // headlight flashes: a driver who has had enough of you
    this.flashes = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: radialTexture('rgba(255,250,235,1)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), 16);
    this.flashes.count = 0; this.flashes.frustumCulled = false; this.flashing = new Map(); // car id -> when it started
    this.tGroup.add(this.flashes);
    this.tGroup.add(this.blinkers);
    // police light bars: a red and a blue lamp on each patrol car, flashing in turn
    this.copLights = [0xff2030, 0x2050ff].map((c) => {
      const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.1, 0.26), new THREE.MeshBasicMaterial({ color: c }), 24);
      m.count = 0; m.frustumCulled = false; this.tGroup.add(m);
      return m;
    });
  }

  // ---------- per map ----------

  applyMap(m) {
    this.mapId = m.id;
    this.map = m;
    this.setFog(1);
    this.hemi.groundColor.setHex(m.hemi[1]);
    for (const palette of Object.values(m.sky)) {
      this.skyColors.set(palette, {
        top: new THREE.Vector3(...palette.top), mid: new THREE.Vector3(...palette.mid),
        glow: new THREE.Vector3(...palette.glow), cloud: new THREE.Vector3(...palette.cloud),
        fog: new THREE.Color(palette.fog),
      });
    }
    this.updateLighting(null);
    // reflections for paint and glass
    if (this.hi) {
      this.clouds.update(true);
      this.street ||= new StreetEnv(this.renderer, m);
      const env = this.envCache[m.id] = this.street.update(this.skyMat.uniforms);
      setCarLook(env, true);
      for (const mt of this.tMats) { mt.envMap = env; mt.needsUpdate = true; }
    } else setCarLook(null, false);
    // street lights: warm white unless the map tints them (the pink lamps of Neon Keys)
    const tint = m.lamps?.tint, head = this.heads.m.material.color;
    if (tint) head.setRGB(tint[0], tint[1], tint[2]).multiplyScalar(this.hi ? 3 : 1);
    else if (this.hi) head.setRGB(3, 2.3, 1.4); else head.setHex(0xffd28a);
    for (const pl of [this.pools, this.halos]) pl.m.material.color.setRGB(1, tint ? tint[1] * 1.15 : 1, tint ? tint[2] * 2.2 : 1); // their glow is drawn warm
    if (this.scenery) this.scenery.dispose();
    this.roadway ||= new Roadway(this);
    this.terrain ||= new Terrain(this);
    this.scenery = new Scenery(this);
    this.horizon?.dispose(); this.horizon = typeof document === 'undefined' ? null : new Horizon(this);
  }

  // ---------- chunks ----------

  /** Where every chunk of the map is: { road, i, x, z, key }. */
  plan() {
    const out = [], p = {};
    for (const r of this.city.roads) for (let i = 0; i * CHUNK < r.len; i++) { r.toWorld(Math.min(r.len, (i + 0.5) * CHUNK), 0, p); out.push({ road: r.index, i, x: p.x, z: p.z, key: `${r.index}:${i}`, d: 0, want: false }); }
    return out;
  }

  /**
   * Keep the roads and ground around a point, looking along h. One new chunk a frame, nearest first, unless it is close enough
   * to be missed. all: build everything in view now (at the start, or after a jump).
   */
  updateChunks(x, z, h, all = false) {
    const P = (this._plan ||= this.plan()), far = this.reach, sx = Math.sin(h), sz = Math.cos(h), eye = this.eye;
    if (Math.hypot(x - eye.x, z - eye.z) > 600) all = true;
    eye.x = x; eye.z = z; eye.h = h;
    let changed = false, best = null;
    for (const c of P) {
      const dx = c.x - x, dz = c.z - z, dist = Math.hypot(dx, dz), f = (dx * sx + dz * sz) / (dist || 1);
      c.d = dist - 80;
      const reach = f > 0.25 ? far : f > -0.2 ? Math.min(far, 420) : 260; // the mirror sees a little way back
      c.want = c.d < reach;
      const live = this.chunks.get(c.key);
      if (live && c.d > reach + 120) { this.freeChunk(live); this.chunks.delete(c.key); changed = true; }
    }
    for (let n = 0; ; n++) {
      best = null;
      for (const c of P) if (c.want && !this.chunks.has(c.key) && (!best || c.d < best.d)) best = c;
      if (!best || (!all && n > 0 && best.d > 330)) break;
      if (!this.slots.length) break;
      this.chunks.set(best.key, this.makeChunk(best)); changed = true;
      if (!all && best.d > 330) break;
    }
    if (changed) this.setViews();
    // fine detail (mesh.userData.reach, metres) is only drawn on the blocks close by
    for (const c of this.chunks.values()) {
      const d = Math.hypot(c.middle.x - x, c.middle.z - z) - 80;
      for (const m of c.meshes) if (m.userData.reach) m.visible = d < m.userData.reach * this.scenery.near;
    }
    this.terrain.update(x, z, h, all);
    if (!best && !all && this.scenery.prepare()) return; // idle: get another district ready
  }

  /** Join neighbouring chunks into stretches, for traffic and road works. */
  setViews() {
    this.views.length = 0;
    const by = new Map();
    for (const c of this.chunks.values()) { if (!by.has(c.road)) by.set(c.road, []); by.get(c.road).push(c.i); }
    for (const [road, list] of by) {
      list.sort((a, b) => a - b);
      for (let k = 0; k < list.length; k++) { let e = k; while (list[e + 1] === list[e] + 1) e++; this.views.push({ road, s0: list[k] * CHUNK, s1: Math.min(road.len, (list[e] + 1) * CHUNK) }); k = e; }
    }
  }

  freeChunk(c) {
    for (const m of c.meshes) { m.parent?.remove(m); m.geometry.dispose(); }
    for (const p of [this.poles, this.heads, this.pools, this.halos, this.posts]) p.clear(c.slot);
    this.scenery.clear(c.slot);
    this.slots.push(c.slot);
  }

  makeChunk({ road: index, i }) {
    const road = this.city.roads[index], c = new Chunk(road, i, this.slots.pop()), p = {}, { slot, s0, s1, base, meshes } = c;
    road.toWorld((s0 + s1) / 2, 0, (c.middle = {}));
    this.roadway.fill(c);
    for (const s of road.trapsIn(s0, s1)) this.buildTrap(road, s, base, meshes);
    this.scenery.fill(c);
    for (const mesh of meshes) { mesh.position.set(base.x, 0, base.z); mesh.matrixAutoUpdate = false; mesh.updateMatrix(); this.scene.add(mesh); }
    for (let k = Math.ceil(s0 / LAMP_GAP); k * LAMP_GAP < s1; k++) {
      const side = lampAt(road, k), s = k * LAMP_GAP;
      if (!side) continue;
      const W = road.wallAt(s, side) + 0.45;
      road.toWorld(s, side * W, p);
      const rot = p.h + (side > 0 ? 0 : Math.PI);
      for (const pl of [this.poles, this.heads, this.halos]) pl.add(slot, p.x, p.y, p.z, rot);
      road.toWorld(s, side * (W - LAMP_IN), p);
      this.pools.add(slot, p.x, p.y + 0.03, p.z, p.h, 1, 1, 1, -Math.atan(road.grade(s))); // lies on the slope
    }
    return c;
  }

  /** Speed trap: a gantry with a camera and a sign over the road at s. */
  buildTrap(road, s, base, meshes) {
    const p = road.toWorld(s, road.midAt(s), {});
    const g = new THREE.Group();
    const span = road.wallAt(s, -1) + road.wallAt(s, 1) + 1.4;
    const add = (geo, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); };
    add(new THREE.BoxGeometry(span, 0.45, 0.45), this.matFrame, 0, 7.0, 0);
    for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.4, 7.4, 0.4), this.matFrame, sx * span / 2, 3.7, 0);
    add(new THREE.BoxGeometry(7.4, 2.5, 0.2), this.matFrame, 0, 8.3, 0);
    add(new THREE.PlaneGeometry(7.2, 2.36), this.matTrap, 0, 8.3, -0.12, Math.PI);
    add(new THREE.BoxGeometry(7.4, 0.1, 0.1), this.matTrapLed, 0, 9.6, -0.1);
    const cameraOffset = Math.min(4.4, span/2 - 0.65);
    for (const x of [-cameraOffset, cameraOffset]) { add(new THREE.BoxGeometry(0.6, 0.5, 0.9), this.matFrame, x, 6.5, -0.2); add(new THREE.BoxGeometry(0.26, 0.26, 0.05), this.matTrapLed, x, 6.5, -0.67); }
    g.position.set(p.x - base.x, p.y, p.z - base.z);
    g.rotation.y = p.h;
    g.updateMatrixWorld(true);
    for (const m of g.children.slice()) { m.geometry = m.geometry.clone().applyMatrix4(m.matrixWorld); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.updateMatrix(); meshes.push(m); }
  }

  // ---------- road works, checkpoints, wet roads ----------

  buildProps() {
    const g = (this.propGroup = new THREE.Group());
    this.scene.add(g);
    // a traffic cone: orange body, white reflective band, black base
    const cone = mergeGeos([
      new THREE.CylinderGeometry(0.047,0.209,0.74,12).translate(0,0.414,0),
      new THREE.CylinderGeometry(0.11,0.139,0.119,12).translate(0,0.444,0),
      new THREE.CylinderGeometry(0.063,0.086,0.094,12).translate(0,0.68,0),
      new THREE.BoxGeometry(0.46,0.059,0.46).translate(0,0.03,0),
      new THREE.CylinderGeometry(0.201,0.229,0.05,12).translate(0,0.076,0),
      new THREE.CylinderGeometry(0.044,0.043,0.017,10).translate(0,0.79,0),
    ],[0xff6a14,0xfff7e4,0xfff7e4,0x15161a,0x363443,0x432324]);
    const coneMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a1400 });
    this.cones = new THREE.InstancedMesh(cone, coneMat, 160); this.cones.count = 0; this.cones.frustumCulled = false; g.add(this.cones);
    this.flyCones = new THREE.InstancedMesh(cone, coneMat, 16); this.flyCones.count = 0; this.flyCones.frustumCulled = false; g.add(this.flyCones);
    this.flying = [];
    this.knocked = new Set();
    // arrow board trailer at the start of each stretch: a dark board with a flashing amber arrow
    const arrowTex = (() => {
      const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d');
      x.fillStyle = '#000'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#ffb020';
      for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(14 + i * 11, 32 + (k - 1) * 9, 3, 0, 7); x.fill(); }
      for (const [dx, dy] of [[0, -18], [10, -9], [20, 0], [10, 9], [0, 18], [-10, 9], [-10, -9]]) { x.beginPath(); x.arc(100 + dx * 0.6, 32 + dy * 0.7, 3.2, 0, 7); x.fill(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    this.arrowMat = new THREE.MeshBasicMaterial({ map: arrowTex, side: THREE.DoubleSide, color: this.hi ? new THREE.Color(2.2, 2.2, 2.2) : 0xffffff });
    this.boards = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.0, 1.0).translate(0, 2.0, 0.08), this.arrowMat, 6); this.boards.count = 0; this.boards.frustumCulled = false; g.add(this.boards);
    this.boardBacks = new THREE.InstancedMesh(mergeGeos([new THREE.BoxGeometry(2.15, 1.15, 0.12).translate(0, 2.0, 0), new THREE.BoxGeometry(0.12, 1.5, 0.12).translate(0, 0.75, 0), new THREE.BoxGeometry(1.6, 0.5, 1.6).translate(0, 0.45, -0.4)], [0x1a1c22, 0x3a3e46, 0xf0a020]), new THREE.MeshLambertMaterial({ vertexColors: true }), 6);
    this.boardBacks.count = 0; this.boardBacks.frustumCulled = false; g.add(this.boardBacks);
    // checkpoint gates (time attack)
    const cpTex = (() => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d');
      const gr = x.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, '#0a5a2a'); gr.addColorStop(0.5, '#12a050'); gr.addColorStop(1, '#0a5a2a');
      x.fillStyle = gr; x.fillRect(0, 0, 512, 64); x.fillStyle = '#eafff0'; x.font = '900 40px Bungee, Outfit, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('CHECKPOINT', 256, 34);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    this.cpBanner = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cpTex, side: THREE.DoubleSide, color: this.hi ? new THREE.Color(1.6, 1.6, 1.6) : 0xffffff }), 2);
    this.cpFrame = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0x2a2e36 }), 8);
    for (const m of [this.cpBanner, this.cpFrame]) { m.count = 0; m.frustumCulled = false; g.add(m); }
    this.checkpointOffset = 0;
    this.checkpointEvery = 0; // set by main.js in time attack
  }

  /** Cones (minus the ones knocked over), arrow boards, flying cones, checkpoint gates near s. */
  updateProps(s, t, dt) {
    if (!this.cones) this.buildProps();
    const road = this.road, eye = this.eye, p = this._p, M = this._M || (this._M = new THREE.Matrix4()), Q = this._Q || (this._Q = new THREE.Quaternion()), E = this._E || (this._E = new THREE.Euler(0, 0, 0, 'YXZ')), V = this._V || (this._V = new THREE.Vector3()), S = this._S || (this._S = new THREE.Vector3(1, 1, 1));
    const o = road.center(s, this._v), ox = o.x, oy = o.y, oz = o.z;
    this.propGroup.position.set(ox, oy, oz);
    let nc = 0, nb = 0;
    const works = (this.works = []);
    for (const v of this.views) if (v.road !== road) for (const w of v.road.worksIn(v.s0, v.s1)) works.push({ ...w, road: v.road });
    for (const w of road.worksIn(s - 80, s + 420)) works.unshift({ ...w, road });
    for (const z of works) {
      const road = z.road, d = z.side * (road.edgeAt(z.a, z.side) + 0.55), gap = road.coneGap;
      for (let i = 0, cs = z.a; cs <= z.b && nc < 160; i++, cs += gap) {
        if (this.knocked.has(`${z.j}:${i}`)) continue;
        road.toWorld(cs, d, p);
        if (Math.abs(p.x - eye.x) + Math.abs(p.z - eye.z) > 560) continue;
        M.compose(V.set(p.x - ox, p.y - oy, p.z - oz), Q.setFromEuler(E.set(0, p.h, 0)), S.set(1, 1, 1));
        this.cones.setMatrixAt(nc++, M);
      }
      if (nb < 6) { // the arrow board a little before the cones, pointing traffic away from the shoulder
        road.toWorld(z.a - 18, z.side * (road.edgeAt(z.a - 18, z.side) + 0.6), p);
        M.compose(V.set(p.x - ox, p.y - oy, p.z - oz), Q.setFromEuler(E.set(0, p.h + Math.PI, 0)), S.set(1, 1, 1));
        this.boardBacks.setMatrixAt(nb, M);
        M.compose(V, Q, S.set(z.side > 0 ? -1 : 1, 1, 1)); // the arrow points away from the closed shoulder
        this.boards.setMatrixAt(nb, M); nb++;
      }
    }
    this.cones.count = nc; this.cones.instanceMatrix.needsUpdate = true;
    this.boards.count = this.boardBacks.count = nb; this.boards.instanceMatrix.needsUpdate = this.boardBacks.instanceMatrix.needsUpdate = true;
    const on = Math.floor(t * 2.2) % 2 === 0;
    this.arrowMat.color.setScalar(on ? (this.hi ? 2.2 : 1) : 0.18);
    // knocked cones tumble away
    let nf = 0;
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const c = this.flying[i];
      c.t += dt; c.vy -= 18 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.rx += c.wx * dt; c.rz += c.wz * dt;
      if (c.y < c.floor) { c.y = c.floor; c.vy = Math.abs(c.vy) * 0.3; c.vx *= 0.7; c.vz *= 0.7; c.wx *= 0.6; c.wz *= 0.6; }
      if (c.t > 2.2) { this.flying.splice(i, 1); continue; }
      M.compose(V.set(c.x - ox, c.y - oy, c.z - oz), Q.setFromEuler(E.set(c.rx, c.ry, c.rz)), S.set(1, 1, 1));
      this.flyCones.setMatrixAt(nf++, M);
    }
    this.flyCones.count = nf; this.flyCones.instanceMatrix.needsUpdate = true;
    // checkpoint gates
    let ng = 0, nfr = 0;
    if (this.checkpointEvery) {
      const E2 = this.checkpointEvery, travelled = s - this.checkpointOffset;
      for (let k = Math.max(1, Math.floor(travelled / E2)); k <= Math.floor((travelled + 500) / E2) && ng < 2; k++) {
        const cs = k * E2 + this.checkpointOffset; if (cs < s - 30) continue;
        const L = road.wallAt(cs, -1) + 0.6, R = road.wallAt(cs, 1) + 0.6, W = (L + R) / 2;
        road.toWorld(cs, (R - L) / 2, p); const base = V.set(p.x - ox, p.y - oy, p.z - oz).clone();
        Q.setFromEuler(E.set(0, p.h + Math.PI, 0)); // facing the driver
        M.compose(V.copy(base).add(new THREE.Vector3(0, 6.6, 0)), Q, S.set(W * 2, 1.4, 1)); this.cpBanner.setMatrixAt(ng, M);
        for (const d of [-L, R]) { road.toWorld(cs, d, p); M.compose(V.set(p.x - ox, p.y - oy + 3.6, p.z - oz), Q, S.set(0.5, 7.2, 0.5)); this.cpFrame.setMatrixAt(nfr++, M); }
        M.compose(V.copy(base).add(new THREE.Vector3(0, 7.45, 0)), Q, S.set(W * 2 + 0.6, 0.3, 0.5)); this.cpFrame.setMatrixAt(nfr++, M);
        ng++;
      }
    }
    this.cpBanner.count = ng; this.cpFrame.count = nfr; this.cpBanner.instanceMatrix.needsUpdate = this.cpFrame.instanceMatrix.needsUpdate = true;
  }

  /** Knock a cone flying (zone z, cone i), thrown along with velocity (vx, vz) in world space. */
  knockCone(z, i, vx, vz) {
    const key = `${z.j}:${i}`;
    if (this.knocked.has(key)) return false;
    this.knocked.add(key);
    if (this.knocked.size > 600) this.knocked.clear();
    const p = z.road.toWorld(z.a + i * z.road.coneGap, z.side * (z.road.edgeAt(z.a, z.side) + 0.55), {});
    if (this.flying.length < 16) this.flying.push({ x: p.x, y: p.y + 0.3, z: p.z, floor: p.y, vx: vx * 0.75 + (Math.random() - 0.5) * 3, vy: 4 + Math.random() * 3, vz: vz * 0.75 + (Math.random() - 0.5) * 3, rx: 0, ry: Math.random() * 6, rz: 0, wx: (Math.random() - 0.5) * 16, wz: (Math.random() - 0.5) * 16, t: 0 });
    return true;
  }

  /** Rain: the road goes dark and glossy and mirrors the lights (Medium and above). 0..1 */
  setWet(k) {
    this.wet = k;
    this.roadway?.setWet(k, this.envCache[this.mapId]);
  }

  /** Thicker fog (fog weather, snow). mult < 1 pulls the fog in. reach: how far the roads themselves are built; you see past that. */
  setFog(mult) { const f = this.map.fog; this.fogMult = mult; this.reach = f[1] * mult; this.scene.fog.near = f[0] * mult; this.scene.fog.far = this.horizon?.sight(this.reach, mult) ?? this.reach; this.haze = 1 / (mult * mult); }

  // ---------- traffic ----------

  /**
   * Move and draw the traffic. player: { road, s, d, v, yaw, hl, hw, braking } or null in menus; others: remote players in the
   * same form. Returns the cars near the player in the player's road space (this.trafficCount of them).
   */
  updateTraffic(t, dt, s, player = null, others = [], skip = 0) {
    const cars = this.cars;
    if (cars) { cars.update({ t, dt, road: this.road, s, player, others, views: this.near560(), skip }); this.traffic = cars.near; this.trafficCount = cars.nearCount; }
    const list = cars ? cars.all : [], n = cars ? cars.count : 0, eye = this.eye;
    // place instances relative to a local origin so far-away coordinates do not jitter
    const o = this.road.center(s, this._v);
    const ox = o.x, oy = o.y, oz = o.z;
    this.tGroup.position.set(ox, oy, oz);
    for (const m of this.batches) {
      m.used=0;
      if (m.wheels) m.wheels.count=0;
    }
    const T = this._t || (this._t = { M: new THREE.Matrix4(), M2: new THREE.Matrix4(), Q: new THREE.Quaternion(), E: new THREE.Euler(0, 0, 0, 'YXZ'), V: new THREE.Vector3(), V2: new THREE.Vector3(), S1: new THREE.Vector3(1, 1, 1), S2: new THREE.Vector3(), C: new THREE.Color() });
    const { M, M2, Q, E, V, V2, S1, S2, C } = T;
    const p = this._p;
    let sh = 0, bl = 0, cop = 0, fl = 0;
    if (cars) for (const e of cars.events) if (e.type === 'flash') this.flashing.set(e.car.id, t);
    for (const [id, at] of this.flashing) if (t - at > 1 || t < at) this.flashing.delete(id);
    for (let i = 0; i < n; i++) {
      const c = list[i];
      const all = this.tMeshes[c.kind], model = all[(c.variant || 0) % all.length], away = Math.hypot(c.x - eye.x, c.z - eye.z);
      const far = away > this.graphics.trafficDistance, m = far ? model.far : away > 45 ? model.mid : model;
      if (m.used >= m.n) continue;
      Q.setFromEuler(E.set(-Math.atan(c.road.grade(c.s)) + (c.pitch || 0), c.h + (c.yaw || 0), c.roll || 0));
      V.set(c.x - ox, c.y - oy, c.z - oz);
      M.compose(V, Q, far ? S2.set(c.hw,m.height,c.hl) : S1);
      M.toArray(m.matrix.array, m.used * 16);
      m.paint.setColorAt(m.used, C.setHex(model.paints[Math.floor(hash(c.id, 57) * 256)]));
      m.brakes.setColorAt(m.used,C.setScalar(0.64 + 1.61 * +c.braking));
      if (m.wheels) {
        const spin=(c.s/m.radius)%(Math.PI*2);
        for (const [x,y,z,front] of m.axles) {
          const angle=(front?c.steer || 0:0)+(x<0 ? Math.PI : 0);
          M2.makeRotationFromEuler(E.set(x<0?-spin:spin,angle,0,'YXZ'));
          M2.setPosition(x,y,z).premultiply(M);
          m.wheels.setMatrixAt(m.wheels.count++,M2);
        }
      }
      m.used++;
      if (far) continue;
      if (sh < 240) { V.y += 0.02; M2.compose(V, Q, S2.set(c.hw * 2 + 0.7, 1, c.hl * 2 + 0.9)); this.tShadow.setMatrixAt(sh++, M2); }
      if (c.kind === POLICE && cop < 24) { // light bar lamps (the bar itself is in the model)
        const roofY = 1.51, zc = -0.29;
        for (const [j, x] of [[0, 0.25], [1, -0.25]]) { V2.set(x, roofY, zc).applyMatrix4(M); M2.copy(M).setPosition(V2); this.copLights[j].setMatrixAt(cop, M2); }
        cop++;
      }
      const since = this.flashing.size ? t - (this.flashing.get(c.id) ?? -9) : 9;
      if (since < 0.7 && since % 0.26 < 0.13 && fl < 15) for (const x of [0.32, -0.32]) { V2.set(x * c.hw * 2, c.hl > 4 ? 1 : 0.68, c.hl + 0.06).applyMatrix4(M); M2.copy(M).setPosition(V2); this.flashes.setMatrixAt(fl++, M2); }
      if (c.blink && bl < 78) {
        for (const side of [1, -1]) if (c.blink === 2 || side === -c.blink) for (const [x, y, z] of model.signals) { V2.set(x * side, y, z).applyMatrix4(M); M2.copy(M).setPosition(V2); this.blinkers.setMatrixAt(bl++, M2); } // the car's left is local +x
      }
    }
    for (const m of this.batches) {
      for (const im of m.list) { im.count = m.used; im.visible = m.used > 0; }
      if (m.wheels) m.wheels.visible = m.used > 0;
      if (!m.used) continue;
      m.matrix.needsUpdate = true;
      m.paint.instanceColor.needsUpdate = true;
      m.brakes.instanceColor.needsUpdate=true;
      if (m.wheels) m.wheels.instanceMatrix.needsUpdate=true;
    }
    this.tShadow.count = sh; this.tShadow.instanceMatrix.needsUpdate = true;
    this.blinkers.count = bl; this.blinkers.instanceMatrix.needsUpdate = true;
    this.flashes.count = fl; this.flashes.visible = fl > 0; this.flashes.instanceMatrix.needsUpdate = true;
    const f = Math.floor(t * 12) % 8; // a double flash of red, then of blue
    this.copLights.forEach((m, j) => {
      m.count = cop; m.instanceMatrix.needsUpdate = true;
      const on = j === 0 ? f === 0 || f === 2 : f === 4 || f === 6, k = on ? (this.hi ? 3.2 : 1) : 0.12;
      m.material.color.setRGB(j === 0 ? k : k * 0.1, k * 0.12, j === 0 ? k * 0.08 : k);
    });
    return this.traffic;
  }

  /** The stretches within 640 m: far enough that nobody sees a car pop up. */
  near560() {
    const out = (this._near ||= []), { x, z } = this.eye, p = this._p;
    out.length = 0;
    for (const v of this.views) {
      let a = -1, b = -1;
      for (let s = v.s0; s <= v.s1; s += 80) { v.road.toWorld(s, 0, p); if (Math.hypot(p.x - x, p.z - z) < 640) { if (a < 0) a = s; b = s; } }
      if (a >= 0) out.push({ road: v.road, s0: Math.max(v.s0, a - 80), s1: Math.min(v.s1, b + 80) });
    }
    return out;
  }

  updateLighting(seconds) {
    const u = this.skyMat.uniforms, sky = this.map.sky;
    const angle = solarAngle(seconds);
    u.uSunDir.value.set(Math.sin(angle), Math.cos(angle) * 0.85, 0.46).normalize();
    const elevation = u.uSunDir.value.y;
    const day = smooth(-0.035, 0.40, elevation);
    const night = 1 - smooth(-0.32, -0.035, elevation);
    const t = Math.max(day, night);
    const from = this.skyColors.get(sky.twilight);
    const to = this.skyColors.get(day > 0 ? sky.day : sky.night);
    u.uTop.value.lerpVectors(from.top, to.top, t);
    u.uMid.value.lerpVectors(from.mid, to.mid, t);
    u.uGlow.value.lerpVectors(from.glow, to.glow, t);
    u.uCloud.value.lerpVectors(from.cloud, to.cloud, t);
    u.uStars.value = night * 0.72;
    u.uNight.value = night;
    u.uSun.value = sunlight(elevation);
    u.uSunCol.value.set(0.96, lerp(0.51, 0.87, day), lerp(0.26, 0.67, day));
    this.scene.fog.color.copy(from.fog).lerp(to.fog, t);
    this.scene.background.copy(this.scene.fog.color);

    // Three sources: the sun or the moon, the sky above, and what the ground throws back up.
    const dusk = smooth(-0.16, 0.03, elevation) * (1 - smooth(0.10, 0.44, elevation)), wet = this.wet || 0, up = sunlight(elevation) * (1 - 0.8 * wet), S = this.dirLight;
    this.clouds.dusk.value = dusk * (1 - 0.7 * wet); this.clouds.cover.value = lerp(0.50, 1, wet);
    this.hemi.color.setRGB(lerp(lerp(0.62, 0.70, dusk), 0.62, day), lerp(lerp(0.70, 0.60, dusk), 0.79, day), lerp(1.12, 1.02, day));
    this.hemi.groundColor.setRGB(lerp(0.30, 0.62, day), lerp(0.24, 0.55, day), lerp(0.40, 0.47, day));
    this.hemi.intensity = lerp(lerp(0.42, 1.02, dusk), 1.62, day);
    this.lightDirection.copy(u.uSunDir.value).multiplyScalar(elevation < -0.02 ? -1 : 1);
    this.lightDirection.y = Math.max(0.10, Math.abs(elevation)); this.lightDirection.normalize();
    const rise = smooth(0.02, 0.55, elevation), moon = smooth(-0.08, -0.30, elevation);
    if (elevation > -0.02) { S.color.setRGB(1, lerp(0.50, 0.92, rise), lerp(0.20, 0.79, rise)); S.intensity = up * lerp(2.9, 3.9, rise); }
    else { S.color.setRGB(0.50, 0.66, 1); S.intensity = moon * 0.42; }
    light.uSunW.value.copy(this.lightDirection);
    light.uSide.value.set(1.0, 0.44, 0.30).multiplyScalar(dusk * 0.95 * (1 - wet)).addScaledVector(DAY_SIDE, day * 0.34);
    light.uAirSun.value.copy(u.uSunCol.value).multiplyScalar(u.uSun.value * lerp(0.95, 0.62, day) * (1 - wet));
    light.uAir.value.x = 0.00042 * (this.haze || 1) * (1 + 1.4 * wet);
    light.uHour.value.set(day, dusk, 1 - smooth(-0.02, 0.22, elevation), u.uT.value % 3600);
    light.uFilm.value.set(lerp(lerp(1.22, 1.06, dusk), 0.94, day), 1.05, dusk * 0.10, 0.012);
    this.scene.fog.color.setRGB(...['x', 'y', 'z'].map((k) => u.uMid.value[k] * 0.35 + u.uGlow.value[k] * 0.65));
    this.lampStrength = light.uHour.value.z; // they come on at dusk and are off by day, like everything else that glows
    this.pools.m.material.opacity = this.lampStrength;
    this.halos.m.material.opacity = this.lampStrength;
  }

  /** Per frame: atmosphere, lights that follow the player, and scenery animation. */
  tick(s, time, cycleSeconds) {
    this.skyMat.uniforms.uT.value = time;
    this.sceneTime = cycleSeconds ?? time; // online everyone shares it, so the same jet lands for all
    if (!this.road) return;
    this.updateLighting(cycleSeconds);
    this.dirLight.position.copy(this.dirLight.target.position).addScaledVector(this.lightDirection, 120);
    if (!this.lamps.length) return;
    const p = this._v, m = this.map, road = this.road, k0 = Math.round(s / LAMP_GAP) - Math.floor((this.lamps.length - 1) / 2);
    for (let i = 0; i < this.lamps.length; i++) {
      const k = k0 + i, side = lampAt(road, k), at = k * LAMP_GAP, lamp = this.lamps[i];
      if (!side) { lamp.intensity = 0; continue; }
      road.toWorld(at, side * (road.wallAt(at, side) + 0.45 - LAMP_IN), p);
      lamp.position.set(p.x, p.y + LAMP_Y - 0.6, p.z);
      lamp.intensity = m.lamps.power * this.lampStrength;
      lamp.color.setHex(side < 0 ? 0x56dcff : m.lamps.color);
    }
  }

  /** Everything light needs before the picture is drawn: clouds, reflections of the hour, shadows. */
  light(cam) {
    const u = this.skyMat.uniforms, a = u.uSunDir.value, now = u.uT.value, jump = !this._lit || this._lit.dot(a) < 0.985;
    (this._lit ||= new THREE.Vector3()).copy(a);
    this.clouds.wind.value = 400 + now * 9;
    this.clouds.update(jump);
    if (this.street && (jump || now - (this._env ?? -9) > 4 || now < this._env)) { this._env = now; this.street.update(u, jump); }
    else this.street?.step();
    sortScene(this.scene);
    cam.getWorldDirection(this._ahead ||= new THREE.Vector3()); for (const p of this.lampPools) p.update(cam.position, this._ahead); this.scenery.follow(cam, this._ahead); // costs nothing unless the camera has moved since follow()
    if (this.sunlight) this.sunlight.update(cam.position, this._ahead, this.lightDirection, this.dirLight.intensity > 0.02 ? 1 : 0);
  }

  /** For the picture itself: of every big stock only what stands ahead (on), or all of it again, for the mirror. See `parts` in gfx.js. */
  ahead(on) { for (const list of [this.lampPools, this.scenery.pools]) for (const p of list) if (p.source) for (const m of [p.m, p.near, p.far]) if (m?.userData?.parts) m.count = m.userData.parts[on ? 2 : 3]; }

  /** Keep sky and far scenery centred on the camera. */
  follow(cam) {
    this.sky.position.copy(cam.position);
    const forward = cam.getWorldDirection(this._forward ??= new THREE.Vector3());
    for (const pool of this.lampPools ||= [this.poles,this.heads,this.halos,this.pools,this.posts]) pool.update(cam.position,forward);
    this.scenery.follow(cam,forward);
    this.horizon?.follow(cam);
    this.scenery.tick(this.sceneTime ?? this.skyMat.uniforms.uT.value,cam);
    this.terrain.tick(this.skyMat.uniforms.uT.value,cam);
  }
}

// ---------- helpers ----------



function trapTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 84;
  const x = c.getContext('2d');
  x.fillStyle = '#0d0f14'; x.fillRect(0, 0, 256, 84);
  x.strokeStyle = '#ffb020'; x.lineWidth = 4; x.strokeRect(5, 5, 246, 74);
  x.fillStyle = '#ffb020'; x.font = 'bold 30px system-ui, sans-serif'; x.textAlign = 'center';
  x.fillText('SPEED TRAP', 128, 40);
  x.fillStyle = '#e8ecf4'; x.font = 'bold 17px system-ui, sans-serif';
  x.fillText('FASTER = MORE POINTS', 128, 66);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const G = (1 + Math.sqrt(5)) / 2, AXES = [[-G, 1 / G, 0], [G, 1 / G, 0], [-1 / G, 0, G], [1 / G, 0, G], [0, G, -1 / G], [0, G, 1 / G], [-1, 1, -1], [1, 1, -1], [-1, 1, 1], [1, 1, 1]].map((v) => new THREE.Vector3(...v)); // the directions three.js blurs along
/** What paint and glass mirror on settings that do not trace rays: the real sky, over a street of dark fronts and neon. */
class StreetEnv {
  constructor(renderer, m) {
    this.pm = new THREE.PMREMGenerator(renderer); this.r = renderer;
    const s = (this.scene = new THREE.Scene()), r = rng(11);
    const dome = new THREE.ShaderMaterial({
      side: THREE.BackSide, uniforms: { uGround: (this.ground = { value: new THREE.Vector3() }) },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `varying vec3 vP; uniform vec3 uGround; ${SKY_AT} void main(){ vec3 d = normalize(vP); gl_FragColor = vec4(mix(uGround, skyAt(d, 0.0), smoothstep(-0.03, 0.01, d.y)), 1.0); }`,
    });
    s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), dome));
    this.neon = []; this.walls = [];
    const glow = (geo, col, x, y, z) => { const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), mm = new THREE.Mesh(geo, mat); mm.position.set(x, y, z); s.add(mm); this.neon.push([mat, col]); return mm; };
    const lamp = m.lamps.tint ? [2.6 * m.lamps.tint[0], 2.6 * m.lamps.tint[1], 2.6 * m.lamps.tint[2]] : [2.6, 1.9, 1.15];
    for (const x of [-7, 7]) glow(new THREE.BoxGeometry(0.5, 0.15, 90), lamp, x, 11, 0); // lamps overhead, stretched so they reflect as streaks
    const cols = [[2.4, 0.4, 1.4], [0.3, 1.9, 2.3], [1.5, 0.7, 2.4], [2.3, 1.7, 0.5]];
    for (let i = 0; i < 46; i++) {
      const a = r() * Math.PI * 2, d = 36 + r() * 9, h = r() * 7, wide = r() < 0.6;
      glow(new THREE.PlaneGeometry(wide ? 3 + r() * 7 : 0.35, wide ? 0.3 : 2 + r() * 5), cols[i % 4], Math.cos(a) * d, h, Math.sin(a) * d).lookAt(0, h, 0);
    }
    for (const side of [-1, 1]) for (let i = -4; i <= 4; i++) { // fronts with gaps between them
      const h = 5 + r() * 9, mat = new THREE.MeshBasicMaterial(), w = new THREE.Mesh(new THREE.BoxGeometry(1, h, 5 + r() * 3), mat);
      w.position.set(side * (21 + r() * 5), h / 2 - 1, i * 9.5); s.add(w); this.walls.push([mat, 0.5 + r() * 0.5, side]);
      if (r() < 0.6) glow(new THREE.BoxGeometry(0.2, 0.5, 5), cols[(r() * 4) | 0], w.position.x - side * 0.7, h - 2, w.position.z);
    }
  }
  /** Draw it again for this hour, at once or a little each frame: in one go it held everything up for 7 ms every few seconds.
   *  The texture stays the same object, so materials never notice. */
  update(u, now = true) {
    const night = u.uNight.value, day = Math.max(0, Math.min(1, u.uSunDir.value.y * 2.6)), dark = Math.max(night, 1 - day);
    this.ground.value.copy(u.uMid.value).multiplyScalar(0.30).addScalar(0.02);
    for (const [mat, c] of this.neon) mat.color.setRGB(...c).multiplyScalar(0.05 + 0.95 * dark);
    for (const [mat, k] of this.walls) mat.color.setRGB(u.uMid.value.x + 0.10, u.uMid.value.y + 0.06, u.uMid.value.z).multiplyScalar(k * (0.35 + 0.6 * day));
    if (!this.rt) { // three.js makes the first one, and with it everything the steps below need
      const tone = this.r.toneMapping; this.r.toneMapping = THREE.NoToneMapping; this.rt = this.pm.fromScene(this.scene, 0.012); this.work = this.pm._allocateTargets(); this.work.depthBuffer = true; this.r.toneMapping = tone; this.at = -1;
    } else { this.at = 0; if (now) while (this.at >= 0) this.step(); }
    return this.rt.texture;
  }
  /** One piece of what PMREMGenerator.fromScene does: a side of the cube, one blur, or the copy to the texture in use. */
  step() {
    if (!(this.at >= 0)) return;
    const { r, pm, work, at } = this, { _lodPlanes: L, _sigmas: g, _cubeSize: n } = pm, was = r.getRenderTarget(), tone = r.toneMapping, auto = r.autoClear, blur = at - 6; r.toneMapping = THREE.NoToneMapping; r.autoClear = false; this.at++;
    if (at < 6) { // up and look for each side as three.js lays them out
      const c = this.eye ||= new THREE.PerspectiveCamera(90, 1, 0.1, 100), k = at % 3, back = at > 2 ? -1 : 1; c.up.set(0, k === 1 ? 0 : 1, k === 1 ? -back : 0); c.lookAt(k === 0 ? back : 0, k === 1 ? back : 0, k === 2 ? back : 0);
      work.viewport.set(k * n, at > 2 ? n : 0, n, n); work.scissor.copy(work.viewport); work.scissorTest = true; r.setRenderTarget(work); r.clear(true, true, false); r.render(this.scene, c); work.scissorTest = false;
    } else if (blur === 0) pm._blur(work, 0, 0, 0.012);
    else if (blur < L.length) pm._blur(work, blur - 1, blur, Math.sqrt(g[blur] * g[blur] - g[blur - 1] * g[blur - 1]), AXES[(L.length - blur - 1) % AXES.length]);
    else {
      this.copy ||= new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 v; uniform sampler2D t; void main(){ gl_FragColor = textureLod(t, v, 0.0); }' }));
      this.copy.material.uniforms.t.value = work.texture; this.rt.viewport.set(0, 0, this.rt.width, this.rt.height); this.rt.scissorTest = false; r.setRenderTarget(this.rt); this.copy.render(r); this.at = -1;
    }
    r.setRenderTarget(was); r.toneMapping = tone; r.autoClear = auto;
  }
}
