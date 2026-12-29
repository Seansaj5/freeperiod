// The view from the driver's seat. The cabin (dash, dials, wheel, shifter, doors, roof) and the driver's arms are
// their own small scene in the car's own coordinates (+z forward, +x left, y up), drawn over the world after the
// depth buffer is cleared: they can sit centimetres from the camera, and the windows are simply where nothing is
// drawn. The world camera is placed at the driver's head (place); the cabin camera copies it every frame (update).
// Each car's cabin is built from its body shape (models.js) and its interior recipe (interiors.js).
import * as THREE from 'three';
import { lampAt, LAMP_GAP } from './roadway.js';
import { bodyShape } from './models.js';
import { Geo, cabinMaterials, disposeMaterials, shade } from './cabin-kit.js';
import { interiorOf } from './interiors.js';
import { drawCluster } from './gauges.js';
import { buildDashboard } from './dashboard.js';
import { vorsaConsole, vorsaDashboard, vorsaDoor, vorsaSeat, vorsaWheel } from './vorsa-cabin.js';
import { solsticeCabin, solsticeReady } from './solstice.js';
import { r8Cabin, r8Mirror, r8Ready } from './r8.js';
import { cabinNumbers, cabinReady, packedCabin } from './studio-cabin.js';
import { isPacked } from './studio-cars.js';
import { Driver, POSE, blendPose, handQuat } from './driver.js';
import { clamp, damp, smooth } from './util.js';
import { GEAR_TOPS, REDLINE, singleSpeed } from './physics.js';

const PI = Math.PI, GLASSC = 0x1a2433;
const GRIP_A = 1.32; // where the hands hold the rim (radians either side of the top)
const lum = (hex) => (((hex >> 16) & 255) * 0.3 + ((hex >> 8) & 255) * 0.59 + (hex & 255) * 0.11) / 255;

/** A second-order spring: follows a target with a little overshoot, so the head sways like it has weight. */
class Spring {
  constructor(k = 70, c = 11) { this.x = 0; this.v = 0; this.k = k; this.c = c; }
  step(target, dt) { const a = this.k * (target - this.x) - this.c * this.v; this.v += a * dt; this.x += this.v * dt; return this.x; }
}

export class Cockpit {
  constructor(graphics) {
    this.graphics = graphics;
    this.hi = graphics.reflections;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.03, 14);
    this.camera.matrixAutoUpdate = false;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 0.5);
    this.dir = new THREE.DirectionalLight(0xffffff, 0.4);
    this.lamps = [0, 1].map(() => new THREE.PointLight(0xffc27a, 0, 46, 1.2));
    this.glow = new THREE.PointLight(0x3de0ff, 0, 1.4, 1.4);
    const bounce = new THREE.DirectionalLight(0xffeee0,1.28);
    bounce.position.set(0.66,0.95,-0.43);
    this.scene.add(bounce, this.hemi, this.dir, this.dir.target, ...this.lamps, this.glow);
    this.pending = null; this.cab = null; this.car = null;
    this.eye = new THREE.Vector3(0.36, 1.1, 0);
    // the head: springs for the sway (sideways, fore-aft) so it lags and settles
    this.sx = new Spring(60, 9); this.sz = new Spring(70, 10); this.kick = 0;
    this.wheelAng = 0; this.lastGear = -1; this.frame = 0;
    this.shiftT = -1; this.padT = -1; this.padSide = 1; this.leverFrom = [0, 1]; this.leverTo = [0, 1]; this.leverNow = [0, 1]; this.still = 0;
    this.pose = [POSE.grip.map((f) => f.slice()), POSE.grip.map((f) => f.slice())];
  }

  /** Which car to sit in. The cabin is only built when the view is first used. */
  setCar(spec, paint) { this.pending = { spec, paint }; }
  // A single small render target follows the selected car. Stop rendering it outside cockpit view.
  rearView(renderer, scene, now) {
    if (!this.rear) {
      this.rear = new THREE.PerspectiveCamera(24, 4.6, 0.4, 7000);
      const height = this.graphics.mirrorHeight;
      this.reflection = new THREE.WebGLRenderTarget(Math.round(height * this.rear.aspect), height);
      this.reflection.texture.repeat.x = -1;
      this.reflection.texture.offset.x = 1;
    }
    const glass = this.cab.mirror.material;
    if (!glass.map) {
      glass.map = this.reflection.texture;
      glass.needsUpdate = true;
      this.nextRear = 0;
    }
    if (now < this.nextRear) return;
    this.nextRear = now + this.graphics.mirrorInterval;
    const car = this.car, camera = this.rear;
    camera.position.set(0, car.userData.roofH - 0.055, -car.userData.hl - 0.15).applyMatrix4(car.matrixWorld);
    camera.quaternion.copy(car.quaternion);
    camera.rotateX(-0.035);
    const target = renderer.getRenderTarget();
    renderer.setRenderTarget(this.reflection);
    renderer.render(scene, camera);
    renderer.setRenderTarget(target);
  }
  resize() { /* the cabin camera copies the world camera every frame */ }

  build() {
    const { spec, paint } = this.pending; this.pending = null;
    if (this.cab) {
      this.scene.remove(this.cab.group);
      this.cab.driver.dispose();
      this.cab.group.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && !o.userData.shared) { o.geometry.dispose(); if (o.material.map && o.userData.own && !o.material.map.isRenderTargetTexture) o.material.map.dispose(); if (o.userData.own) o.material.dispose(); } });
      disposeMaterials(this.cab.mats);
    }
    this.cab = buildCabin(spec, paint, this.hi);
    this.scene.add(this.cab.group);
    this.eye.copy(this.cab.eye);
    this.glow.position.set(this.cab.eye.x, this.cab.eye.y - 0.34, this.cab.eye.z + 0.22); this.glow.color.setHex(this.cab.R.glow);
    this.lastGear = -1; this.shiftT = -1; this.padT = -1; this.wheelAng = 0;
  }

  /**
   * Put the world camera at the driver's eyes. The head has weight: it is thrown outward in a turn, forward under
   * braking and back on the throttle, and the view tips and rolls with it.
   */
  place(camera, car, dt, sim, aLong) {
    if (this.pending) this.build();
    this.car = car;
    const lat = sim.steer * clamp(sim.v / 42, 0, 1) * (0.55 + clamp(sim.v / 90, 0, 0.6)); // + = turning right
    const lon = clamp(aLong / 13, -2.2, 1.4); // + = speeding up
    const gx = this.sx.step(lat, Math.min(dt, 0.033)), gz = this.sz.step(lon, Math.min(dt, 0.033));
    this.gx = gx; this.gz = gz;
    this.kick = damp(this.kick, 0, 9, dt);
    const buzz = this.hum === false ? 0 : Math.sin(performance.now() * 0.071) * 0.0004 * clamp(sim.v / 70, 0, 1.6) + Math.sin(performance.now() * 0.0329) * 0.0004 * clamp(sim.rpm / 7000, 0, 1); // hum: Settings, speed effects
    E.set(-0.14 + gz * 0.03 - this.kick * 0.02, PI - gx * 0.085, -gx * 0.045, 'YXZ');
    Q1.setFromEuler(E);
    V1.set(this.eye.x + gx * 0.032, this.eye.y - Math.abs(gz) * 0.006 + buzz, this.eye.z - gz * 0.034 + this.kick * 0.012);
    car.updateMatrixWorld(true);
    camera.position.copy(V1).applyMatrix4(car.matrixWorld);
    camera.quaternion.copy(car.quaternion).multiply(Q1);
  }

  /** Every frame the seat view is on: match the cameras, turn the wheel, move the hands, light the cabin, draw the dials. */
  update(dt, st) {
    if (this.pending) this.build();
    const { sim, world, camera, now } = st, cab = this.cab, R = cab.R, car = this.car;
    if (!car) return;
    this.frame++;
    // --- the cabin camera is the world camera, seen from the car
    camera.updateMatrixWorld(true); car.updateMatrixWorld(true);
    M1.copy(car.matrixWorld).invert();
    this.camera.matrix.multiplyMatrices(M1, camera.matrixWorld);
    this.camera.matrixWorld.copy(this.camera.matrix); this.camera.matrixWorldInverse.copy(this.camera.matrix).invert();
    this.camera.matrixWorldAutoUpdate = false;
    if (this.camera.fov !== camera.fov || this.camera.aspect !== camera.aspect) { this.camera.fov = camera.fov; this.camera.aspect = camera.aspect; this.camera.updateProjectionMatrix(); }

    // --- steering wheel
    const want = -sim.steer * 1.42 + Math.sin(now * 41) * 0.004 * clamp(sim.v / 80, 0, 1);
    this.wheelAng = damp(this.wheelAng, want, 16, dt);
    cab.spin.rotation.z = this.wheelAng;
    cab.spin.updateWorldMatrix(true, false);

    // --- gear changes: the lever, the paddles, and the hand that works them
    const ev1 = singleSpeed(st.spec);
    if (this.lastGear < 0) { this.lastGear = sim.gear; this.leverNow = gate(sim.gear); this.leverFrom = this.leverTo = this.leverNow; }
    if (sim.gear !== this.lastGear && !ev1) {
      const dir = sim.gear > this.lastGear ? 1 : -1;
      if (R.shift === 'stick' || (R.shift === 'tip' && sim.manual)) {
        this.leverFrom = this.leverNow.slice(); this.leverTo = R.shift === 'tip' ? [0, dir] : gate(sim.gear);
        this.shiftT = this.shiftT < 0 || this.shiftT > T_A + T_B ? 0 : Math.min(this.shiftT, T_A);
      } else if (R.shift === 'paddle') { this.padT = 0; this.padSide = dir > 0 ? 1 : 0; }
      this.kick = dir > 0 ? 1 : -0.6;
    }
    this.lastGear = sim.gear;
    let reach = 0; // 0 = right hand on the wheel, 1 = on the gear lever
    if (this.shiftT >= 0) {
      this.shiftT += dt;
      const t = this.shiftT;
      if (t < T_A) reach = smooth(0, T_A, t);
      else if (t < T_A + T_B) {
        reach = 1;
        const u = (t - T_A) / T_B, a = this.leverFrom, b = this.leverTo;
        if (R.shift === 'tip') this.leverNow = [0, b[1] * Math.sin(PI * u)];
        else if (a[0] === b[0]) this.leverNow = [a[0], a[1] + (b[1] - a[1]) * smooth(0, 1, u)];
        else this.leverNow = u < 0.38 ? [a[0], a[1] * (1 - u / 0.38)] : u < 0.62 ? [a[0] + (b[0] - a[0]) * ((u - 0.38) / 0.24), 0] : [b[0], b[1] * ((u - 0.62) / 0.38)];
      } else if (t < T_A + T_B + T_C) { reach = 1 - smooth(T_A + T_B, T_A + T_B + T_C, t); this.leverNow = R.shift === 'tip' ? [0, 0] : this.leverTo.slice(); }
      else { this.shiftT = -1; this.leverNow = R.shift === 'tip' ? [0, 0] : this.leverTo.slice(); }
    }
    if (cab.lever) { cab.lever.rotation.x = this.leverNow[1] * 0.19; cab.lever.rotation.z = this.leverNow[0] * 0.14; cab.lever.updateWorldMatrix(true, false); }
    let pull = 0;
    if (this.padT >= 0) { this.padT += dt; pull = Math.sin(PI * clamp((this.padT - 0.04) / 0.16, 0, 1)); if (this.padT > 0.32) this.padT = -1; }
    for (let i = 0; i < cab.paddles.length; i++) cab.paddles[i].rotation.y = (i === this.padSide ? pull : 0) * 0.2 * (i ? 1 : -1);

    // --- hands and arms
    this.still = sim.v < 0.4 ? this.still + dt : 0;
    for (let i = 0; i < 2; i++) {
      const th = (i ? 1 : -1) * GRIP_A, o = V1.set(Math.sin(th), Math.cos(th), 0), rim = cab.rimAt(th, V2);
      const cg = Math.cos(0.68), sg = Math.sin(0.68);
      BACK.set(o.x * cg, o.y * cg, sg); FING.set(o.x * sg, o.y * sg, -cg);
      // The wrist is lower than the knuckles. Both hands rise slightly into their grip.
      FING.multiplyScalar(0.9656);
      FING.x -= (i ? 1 : -1)*0.26*o.y;
      FING.y += (i ? 1 : -1)*0.26*o.x;
      WRIST.copy(rim).addScaledVector(BACK, 0.033).addScaledVector(FING, -0.074).applyMatrix4(cab.spin.matrixWorld);
      BACK.transformDirection(cab.spin.matrixWorld); FING.transformDirection(cab.spin.matrixWorld);
      handQuat(BACK, FING, Q1);
      let fingers = POSE.grip;
      if (i === 1 && reach > 0 && cab.lever) { // off to the gear lever and back, in an arc
        KNOB.set(0, cab.leverLen, 0).applyMatrix4(cab.lever.matrixWorld);
        BACK.set(0.12, 0.93, 0.3); FING.set(-0.32, -0.22, 0.92).normalize();
        handQuat(BACK, FING, Q2);
        V3.copy(KNOB).addScaledVector(BACK.normalize(), 0.05).addScaledVector(FING, -0.058);
        WRIST.lerp(V3, reach); WRIST.y += Math.sin(PI * reach) * 0.035;
        Q1.slerp(Q2, reach);
        // Relax the fingertips to clear the rim, curl them again as the palm settles on the knob.
        fingers = blendPose(POSE.grip, POSE.knob, reach, this.pose[1]);
        blendPose(fingers,POSE.open,Math.sin(PI*reach)*0.57,fingers);
      } else if (this.padT >= 0 && i === this.padSide) {
        fingers = this.padT < 0.06 ? blendPose(POSE.grip, POSE.reach, this.padT / 0.06, this.pose[i]) : this.padT < 0.18 ? blendPose(POSE.reach, POSE.pull, (this.padT - 0.06) / 0.12, this.pose[i]) : blendPose(POSE.pull, POSE.grip, (this.padT - 0.18) / 0.14, this.pose[i]);
      } else if (i === 1 && sim.boosting) fingers = POSE.press;
      else if (i === 0 && this.still > 1.5) { // waiting: the left hand drums on the rim
        fingers = this.pose[0];
        for (let f = 0; f < 5; f++) { const k = f < 4 ? Math.max(0, Math.sin(now * 9 - f * 0.95)) : 0; for (let s = 0; s < 3; s++) fingers[f][s] = POSE.grip[f][s] + (POSE.lift[f][s] - POSE.grip[f][s]) * k; }
      }
      cab.driver.pose(i, cab.shoulders[i], WRIST, Q1, fingers, 1 - Math.exp(-28 * dt));
    }

    // --- shift lights on the wheel
    if (cab.leds.length) {
      const rf = sim.rpm / REDLINE, n = cab.leds.length, lit = ev1 ? 0 : Math.floor(clamp((rf - 0.6) / 0.36, 0, 1) * n + 0.001), flash = sim.limiter || rf > 0.985;
      cab.leds.forEach((m, k) => m.color.setHex(flash ? (Math.floor(now * 16) % 2 ? 0x4a90ff : 0x101622) : k < lit ? (k < n * 0.45 ? 0x3dff6a : k < n * 0.75 ? 0xffd23a : 0xff3020) : 0x16181d).multiplyScalar(this.hi && (flash || k < lit) ? 1.8 : 1));
    }

    cab.refine?.();

    // --- dials: needles move in every frame, the pictures behind them are drawn every other one
    if ((this.frame % 2 === 0 || !cab.initialized || cab.live) && cab.cluster) {
      const mph = st.mph, k = mph ? 2.237 : 3.6, sp = st.spec;
      // In the garage the car cruises without running the gearbox simulation.
      const ratio=sim.v*3.6/sp.top;
      let gear=sim.gear;
      if (st.demo) {
        gear=0;
        while (gear<GEAR_TOPS.length-1 && GEAR_TOPS[gear]*0.58<ratio) gear++;
      }
      const rpm=st.demo ? clamp(REDLINE*ratio/GEAR_TOPS[gear],950,REDLINE) : sim.rpm;
      const state = {
        rpm: ev1 ? 900 + ratio * 6200 : rpm, red: REDLINE,
        gear: ev1 ? (sim.v < 0.5 ? 'P' : 'D') : sim.manual || sim.v >= 0.5 ? String(gear + 1) : 'N',
        speed: sim.v * k, unit: mph ? 'MPH' : 'KM/H', max: sp.top * (mph ? 0.6214 : 1) * 1.06, nitro: sim.nitro, boost: sim.boosting, manual: sim.manual && !ev1, limiter: sim.limiter,
        t: now, sport: !!sp.tuned?.sport, gx: this.gx || 0, gz: this.gz || 0, load: sim.load,
        brake: !!sim.braking, steer: sim.steer, dark: clamp(world.lampStrength ?? 0), fly: sim.fold || 0, alt: sim.alt || 0, dist: (this.dist = (this.dist ?? 0) + sim.v * Math.min(dt, 0.1)),
      };
      cab.live?.(state, dt);
      if ((cab.slow ? this.frame % 4 === 3 : this.frame % 2 === 0) || !cab.initialized) { // slow: a large picture that is never the same twice, with real needles in front of it
      if (cab.cluster.draw) cab.cluster.draw(state); else { drawCluster(cab.cluster.g,cab.cluster.canvas.width,cab.cluster.canvas.height,R.cluster,state); cab.cluster.tex.needsUpdate = true; }
      }
      // the other screens on the frames in between: two large pictures in one frame make it late
      if (cab.telemetry && (!cab.initialized || (cab.paced ? this.frame % 4 === 1 : this.frame % 6 === 0))) cab.telemetry(state);
      cab.initialized = true;
    }

    // --- light: the sky and sun (or moon) as the world has them, street lamps sweeping over, the dials' own glow
    const m = world.map, wh = world.hemi, wd = world.dirLight;
    this.hemi.color.copy(wh.color); this.hemi.groundColor.copy(wh.groundColor); this.hemi.intensity = wh.intensity * 0.55 + (st.demo ? 0.62 : 0.12); // the garage turns the cabin light on
    this.hemi.intensity *= 1 + ((this.cab.light ?? 1) - 1) * Math.min(1, wh.intensity / 1.6); // a cabin all in black needs more daylight to show its shapes
    this.dir.color.copy(wd.color); this.dir.intensity = wd.intensity * 0.31;
    Q2.copy(car.quaternion).invert();
    this.dir.position.copy(world.lightDirection).applyQuaternion(Q2).multiplyScalar(8);

    for (let i = 0; i < 2; i++) {
      const L = this.lamps[i];
      const road = sim.road || world.road, k = Math.ceil((sim.s - 1.5) / LAMP_GAP) + i, at = k * LAMP_GAP, dz = at - sim.s, side = lampAt(road, k);
      if (!side) { L.intensity = 0; continue; }
      L.position.set(sim.d - side * (road.wallAt(at, side) - 2.6), 11, dz);
      // a lamp lights the cabin through the windscreen as it comes, and the roof cuts it off as it passes overhead
      L.intensity = (this.hi ? 46 : 70) * world.lampStrength * smooth(-0.6, 3.5, dz) * (1 - smooth(24, 44, dz));
      L.color.setHex(side < 0 ? 0x56dcff : m.lamps.color);
    }
    this.glow.intensity = this.hi ? 0.035 : 0.06; // the dials' light on the hands: faint, it sits close to them
  }
}

const T_A = 0.15, T_B = 0.12, T_C = 0.2; // hand to the lever, the throw, hand back
/** Where the lever sits for a gear, as [left (-1) .. right (1), back (-1) .. forward (1)]: an H pattern. */
const gate = (g) => [[-1, -1, 0, 0, 1, 1][g] ?? 0, g % 2 === 0 ? 1 : -1];
const E = new THREE.Euler(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M1 = new THREE.Matrix4();
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), BACK = new THREE.Vector3(), FING = new THREE.Vector3(), WRIST = new THREE.Vector3(), KNOB = new THREE.Vector3();

// ================================================================= building a cabin

function buildCabin(spec, paint, hi) {
  const R = interiorOf(spec.id), b = spec.body, sh = bodyShape(b), cab = b.cab, L = b.L, hl = L / 2, hw = b.W / 2;
  const mats = cabinMaterials(hi), group = new THREE.Group(), G = new Geo();
  const tZ = (t) => -hl + t * L, zT = (z) => clamp((z + hl) / L, cab.r0 + 0.012, cab.f0 - 0.004);
  const [trimSlot, trimCol] = R.trim, dark = shade(R.panel, -0.35);

  // ---- where the driver sits
  const eyeT = cab.f1 - Math.min(0.38, (cab.f1 - cab.r1) * L * 0.45) / L;
  const secE = sh.section(eyeT), belt = secE.pts[6][1];
  const ex = clamp(0.385 * hw, 0.24, secE.pts[7][0] - 0.2), ez = tZ(eyeT);
  const zb = tZ(cab.f0) - 0.015, yb = sh.section(cab.f0 - 0.004).pts[6][1]; // the windscreen base
  // Eye height: a third of a metre over the windscreen base, whatever the roof. The low cars have a tall hood line
  // at the screen and little glass above it, and an eye squeezed under their real roof sees only a slit. From the
  // seat the outside of the roof is never drawn, so the cabin's own roof is simply lifted to give the head room.
  const ey = Math.max(Math.min(cab.h - 0.17, belt + 0.36), yb + 0.33);
  const lift = Math.max(0, ey + 0.21 - cab.h);
  const eye = new THREE.Vector3(ex, ey, ez);
  const floorY = b.clear + 0.07, zRear = ez - 0.55;
  const xin = (z) => sh.section(zT(z)).pts[6][0] - 0.035, beltAt = (z) => sh.section(zT(z)).pts[6][1];
  // the dash runs back from the windscreen base to a brow in front of the driver
  let zd = ez + 0.6; if (zb - zd < 0.1) zd = zb - 0.1;
  const yd = clamp(ey - 0.33, yb - 0.06, yb + 0.26);
  let X = 0; for (let z = zd - 0.05; z <= zb; z += 0.1) X = Math.max(X, xin(z));
  X += 0.04;
  const rf1 = sh.section(cab.f1).pts, rx = rf1[7][0], yr = rf1[7][1] + lift;

  if (b.studio && (isPacked(b.studio) ? cabinReady(b.studio, hi) : b.studio === 'r8' ? r8Ready() : solsticeReady())) return studioCabin({ spec, R, b, G, group, mats, paint, hi, eye, hw, yb, yr, zf: tZ(cab.f1), zb, xin });

  // ---- floor, back wall
  G.box(0, floorY - 0.02, (zRear + zb) / 2, hw * 2 + 0.1, 0.04, zb - zRear + 0.3, R.carpet, 'soft');
  G.box(0, (floorY + cab.h + lift) / 2, zRear - 0.02, hw * 2 + 0.1, cab.h + lift - floorY + 0.2, 0.04, shade(R.seat, -0.4), 'soft');

  // ---- doors: a rolled top, a card, an armrest, down to the floor
  for (const sx of [1, -1]) {
    const st = [];
    for (let z = zRear; z < zb + 0.11; z += 0.11) {
      const zz = Math.min(z, zb + 0.02), xb = xin(zz), y = beltAt(zz);
      st.push([[sx * (xb + 0.05), y + 0.004, zz], [sx * xb, y - 0.004, zz], [sx * (xb - 0.022), y - 0.055, zz], [sx * (xb - 0.036), y - 0.17, zz], [sx * (xb - 0.1), y - 0.2, zz], [sx * (xb - 0.105), y - 0.25, zz], [sx * (xb - 0.05), y - 0.29, zz], [sx * (xb - 0.045), floorY, zz]]);
    }
    const cols = [R.dash, R.dash, R.door, R.seat, R.seat, R.door, shade(R.door, -0.3)];
    G.loft(st, (i, j) => cols[j], 'soft', { loop: false, ctr: [sx * (hw + 2), belt, ez] });
    if (R.vorsa) { vorsaDoor({ G, R, hi, sx, xin, beltAt, ez, zb }); continue; }
    // handle, speaker, light strip
    const zh = ez + 0.3, xh = xin(zh), yh = beltAt(zh);
    if (R.extras.straps) G.rbox(sx * (xh - 0.045), yh - 0.12, zh, 0.012, 0.03, 0.16, 0.005, R.accent, 'soft');
    else G.rbox(sx * (xh - 0.042), yh - 0.1, zh, 0.016, 0.022, 0.11, 0.007, 0x6a6f7a, 'metal');
    G.at(sx * (xh - 0.05), yh - 0.36, ez + 0.42, 0, sx * PI / 2, 0, () => G.lathe([[0.07, 0], [0.07, 0.006], [0.062, 0.008], [0, 0.008]], 14, dark, 'trim'));
    G.rbox(sx * (xh - 0.103), yh - 0.193, ez + 0.2, 0.05, 0.012, 0.13, 0.005, PIANO, 'trim'); // window switches
    if (R.extras.strip) G.box(sx * (xh - 0.04), yh - 0.172, ez + 0.2, 0.004, 0.005, 0.5, R.glow, 'glow');
  }

  // ---- roof: lining (or tinted glass), side rails, header, visors, pillars
  const tR = Math.max(cab.r0 + 0.012, (zRear + hl) / L), glassRoof = b.roofCol === GLASSC;
  const roofSt = [], railL = [], railR = [];
  for (let i = 0; i <= 10; i++) {
    const t = tR + (cab.f1 - tR) * (i / 10), p = sh.section(t).pts, z = tZ(t);
    const y7 = p[7][1] + lift, y8 = p[8][1] + lift;
    roofSt.push([[-(p[7][0] - 0.01), y7 - 0.03, z], [0, y8 - 0.034, z], [p[7][0] - 0.01, y7 - 0.03, z]]);
    railL.push([p[7][0] - 0.02, y7 - 0.035, z]); railR.push([-(p[7][0] - 0.02), y7 - 0.035, z]);
  }
  const pillar = lum(R.liner) > 0.4 ? shade(R.liner, -0.12) : shade(R.liner, 0.04);
  const head = lum(R.liner) > 0.4 ? shade(R.liner, -0.5) : pillar; // header and visors: dark even under a pale lining, so they do not glare
  if (!glassRoof) G.loft(roofSt, R.liner, 'soft', { loop: false, ctr: [0, cab.h + lift + 3, ez] });
  else G.rbox(0, yr - 0.02, ez - 0.12, 2 * rx, 0.03, 0.07, 0.012, pillar, 'soft', 'x'); // one cross beam under the glass
  for (const rail of [railL, railR]) G.tube(rail, 0.032, 8, pillar, 'soft', { squash: [1.1, 0.7] });
  G.rbox(0, yr - 0.022, tZ(cab.f1) - 0.02, 2 * rx + 0.02, 0.04, 0.08, 0.016, head, 'soft', 'x');
  for (const sx of [1, -1]) {
    G.at(sx * Math.min(ex, rx - 0.2), yr - 0.05, tZ(cab.f1) - 0.125, 0.06, 0, 0, () => G.rbox(0, 0, 0, 0.3, 0.012, 0.12, 0.005, head, 'soft', 'x'));
    // A pillar: from the corner of the header down to the corner of the dash
    const top = [sx * (rx - 0.012), yr - 0.03, tZ(cab.f1)], bot = [sx * (xin(zb) + 0.02), yb + 0.005, zb + 0.01], path = [];
    for (let i = 0; i <= 8; i++) { const u = i / 8, bow = Math.sin(u * PI) * 0.018; path.push([top[0] + (bot[0] - top[0]) * u + sx * bow * 0.4, top[1] + (bot[1] - top[1]) * u + bow, top[2] + (bot[2] - top[2]) * u]); }
    G.tube(path,(i,u)=>0.023+u**3*0.02,16,pillar,'leather',{squash:[1.25,0.83]});
    G.tube(path.map(([x,y,z],i)=>[x-sx*(0.018+0.015*(i/8)**3),y-0.011,z-0.011]),
      0.005,8,0x101015,'trim');
    G.tube(path.map(([x,y,z])=>[x+sx*0.013,y-0.012,z-0.013]),0.002,6,shade(R.liner,0.055),'soft');
    // B pillar and the wall behind it
    const zB = cab.b != null ? Math.min(ez - 0.16, tZ(cab.b)) : ez - 0.26, xB = xin(zB), yB = beltAt(zB), t2 = sh.section(zT(zB)).pts[7], top2 = [t2[0], t2[1] + lift];
    G.tube([[sx * (xB + 0.01), yB - 0.02, zB], [sx * (top2[0] - 0.01), top2[1] - 0.03, zB]], 0.05, 8, pillar, 'soft', { squash: [0.6, 1.2] });
    G.quad([sx * (xB + 0.03), yB, zB - 0.03], [sx * (top2[0]), top2[1], zB - 0.03], [sx * (top2[0]), top2[1], zRear], [sx * (xB + 0.03), yB, zRear], shade(pillar, -0.3), [sx * (hw + 2), yB, zB], 'soft');
  }
  const mirror = buildMirrors({ G, group, paint, hw, yb, yr, zf: tZ(cab.f1), zm: Math.max(ez + 0.53, zb - 0.217), xin });

  const { cluster, clusterAt, telemetry } = (R.vorsa ? vorsaDashboard : buildDashboard)({G,group,R,hi,X,yd,zd,zb,yb,ex,floorY});

  // ---- steering: the column and stalks stay still, the wheel turns
  const rake = R.fam === 'superc' || R.fam === 'track' ? 0.3 : R.fam === 'suv' ? 0.46 : 0.38;
  const pivot = steeringPivot(ex, yd + 0.01, ez + 0.473, rake);
  G.in(pivot.matrix, () => {
    G.at(0,-0.02,0,0,0,0,()=>G.lathe([[0.032,-0.03],[0.037,-0.105],[0.04,-0.32],[0,-0.32]],28,dark,'soft'));
    for (const s of [1, -1]) { G.tube([[s * 0.045, 0.004, -0.085], [s * 0.15, 0.012, -0.07]], 0.0075, 6, dark, 'trim'); G.rbox(s * 0.16, 0.013, -0.068, 0.03, 0.02, 0.02, 0.006, dark, 'trim'); }
  });
  const wheel = R.vorsa ? vorsaWheel(R, mats, hi) : buildWheel(R, mats, trimSlot, trimCol, dark, hi);
  pivot.add(wheel.spin);
  for (const p of wheel.fixed) pivot.add(p);
  group.add(pivot);

  // ---- centre console, shifter, switches
  let lever = null, leverLen = 0;
  if (R.vorsa) vorsaConsole({ G, group, R, hi, ex, ey, ez, yd, zd, zRear, floorY });
  else {
  const c = R.console, cw = c.type === 'spine' ? 0.07 : 0.13;
  const ch = ey - (c.type === 'flat' ? 0.64 : c.high || c.type === 'bridge' || c.type === 'spine' ? 0.5 : 0.56);
  const zs = Math.min(ez + 0.4, zd - 0.14); // where the shifter stands
  const z1 = zs + 0.1, front = c.type === 'bridge' ? yd - 0.12 : c.type === 'flat' ? ch + 0.02 : yd - 0.22;
  const topY = (z) => (z <= z1 ? ch : ch + (front - ch) * ((z - z1) / (zd + 0.04 - z1)));
  G.slab([[zRear, floorY], [zRear, ch], [z1, ch], [zd + 0.04, front], [zd + 0.06, floorY]], -cw, cw, (i) => (i === 1 ? R.seat : i === 2 ? R.panel : shade(R.panel, -0.15)), 'soft');
  G.rbox(0, ch + 0.003, (z1 + ez) / 2 + 0.06, cw * 2 - 0.03, 0.008, z1 - ez - 0.04, 0.003, trimCol, trimSlot);
  G.rbox(0, ch + 0.025, ez - 0.2, cw * 2 - 0.01, 0.05, 0.34, 0.02, R.seat, 'soft'); // armrest
  if (c.type !== 'spine' && c.type !== 'flat') for (const x of [-0.045, 0.045]) G.at(x, ch + 0.004, ez + 0.08, -PI / 2, 0, 0, () => G.lathe([[0.038, 0], [0.038, 0.006], [0.033, 0.006], [0.033, -0.02], [0, -0.02]], 14, 0x08090b, 'trim'));
  if (c.type === 'wall') { // a divider between the driver and the passenger, switches along its top
    const wx = -cw + 0.01;
    G.slab([[ez + 0.02, ch], [zd + 0.04, yd - 0.06], [zd + 0.05, ch]], wx - 0.02, wx + 0.02, R.panel, 'soft');
    const n = c.buttons || 0;
    for (let i = 0; i < n; i++) { const u = (i + 1) / (n + 1), z = ez + 0.02 + (zd + 0.02 - ez) * u, y = ch + (yd - 0.06 - ch) * ((z - ez - 0.02) / (zd + 0.02 - ez)) + 0.006; G.rbox(wx + 0.006, y, z, 0.03, 0.006, Math.min(0.02, (zd - ez) / (n + 1) - 0.004), 0.002, PIANO, 'trim'); G.box(wx + 0.006, y + 0.004, z, 0.012, 0.002, 0.004, i % 3 ? R.glow : 0xff5a30, 'glow'); }
  } else {
    const n = c.buttons || 0, zbn = Math.min(zd - 0.03, z1 + 0.06);
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * Math.min(0.03, (cw * 2 - 0.04) / n); G.rbox(x, topY(zbn) + 0.005, zbn, 0.02, 0.008, 0.016, 0.003, PIANO, 'trim'); G.box(x, topY(zbn) + 0.0095, zbn, 0.01, 0.002, 0.004, i === 0 ? 0xff5a30 : R.glow, 'glow'); }
  }
  for (let i = 0; i < (c.knobs || 0); i++) {
    const n = c.knobs, per = n > 4 ? 4 : n, row = Math.floor(i / per), x = ((i % per) - (Math.min(n, per) - 1) / 2) * 0.042, z = zs - 0.11 - row * 0.05;
    G.at(x, topY(z) + 0.004, z, -PI / 2, 0, 0, () => { G.lathe([[0.017, 0], [0.017, 0.016], [0.014, 0.019], [0, 0.019]], 14, 0xc8ccd4, 'metal'); G.lathe([[0.019, 0], [0.019, 0.003], [0.017, 0.003]], 14, R.glow, 'glow'); });
  }
  if (c.start) {
    const z = Math.min(zd - 0.03, z1 + 0.11), x = c.type === 'spine' ? 0 : 0.07;
    if (c.start === 'flip') G.at(0, topY(z) + 0.012, z, -0.5, 0, 0, () => { G.rbox(0, 0, 0, 0.04, 0.014, 0.05, 0.005, 0xd01a1a, 'trim'); G.box(0, -0.008, 0.01, 0.02, 0.003, 0.02, 0xff3020, 'glow'); });
    else G.at(x, topY(z) + 0.004, z, -PI / 2, 0, 0, () => { G.lathe([[0.017, 0], [0.017, 0.006], [0.013, 0.008]], 14, 0xc8ccd4, 'metal'); G.lathe([[0.013, 0.008], [0, 0.009]], 14, 0xff3020, 'glow'); });
  }
  if (c.hb) { G.tube([[-0.075, ch + 0.01, ez + 0.02], [-0.075, ch + 0.085, ez + 0.19]], 0.009, 6, 0x8a8f99, 'metal'); G.at(-0.075, ch + 0.07, ez + 0.155, -0.42, 0, 0, () => G.rbox(0, 0, 0.03, 0.03, 0.03, 0.1, 0.012, 0x15161a, 'soft')); }
  if (R.extras.cline) { const p = []; for (let i = 0; i <= 12; i++) { const a = -0.5 + (i / 12) * 2.6; p.push([-cw - 0.03, ch + 0.2 + Math.sin(a) * 0.26, ez - 0.1 + Math.cos(a) * 0.3]); } G.tube(p, 0.006, 6, R.glow, 'glow'); }

  // the shifter: a lever that moves, or (paddle cars) a little row of drive buttons
  const pv = [0.005, topY(zs) + 0.004, zs];
  if (R.shift === 'stick' || R.shift === 'tip') {
    const sft = buildShifter(R, mats);
    lever = sft.group; leverLen = sft.len; lever.position.set(...pv); group.add(lever);
    if (R.knob === 'gate') { // an open metal gate
      G.rbox(pv[0], pv[1] + 0.006, pv[2], 0.1, 0.006, 0.1, 0.004, 0xc8ccd4, 'metal');
      for (const x of [-0.026, 0, 0.026]) G.box(pv[0] + x, pv[1] + 0.0095, pv[2], 0.008, 0.002, 0.07, 0x050506, 'trim');
      G.box(pv[0], pv[1] + 0.0095, pv[2], 0.06, 0.002, 0.008, 0x050506, 'trim');
    } else if (R.shift === 'tip') { G.rbox(pv[0], pv[1] + 0.003, pv[2], 0.06, 0.006, 0.13, 0.004, PIANO, 'trim'); for (let i = 0; i < 4; i++) G.box(pv[0] + 0.04, pv[1] + 0.004, pv[2] + 0.04 - i * 0.027, 0.008, 0.002, 0.008, i === 3 ? 0xff5a30 : 0xf1f1ee, 'glow'); }
  } else if (R.shift === 'paddle') {
    for (let i = 0; i < 3; i++) { G.rbox(pv[0] + (i - 1) * 0.036, pv[1] + 0.004, pv[2], 0.028, 0.01, 0.028, 0.006, PIANO, 'trim'); G.box(pv[0] + (i - 1) * 0.036, pv[1] + 0.01, pv[2], 0.012, 0.002, 0.012, i === 2 ? R.glow : 0xf1f1ee, 'glow'); }
  }
  }

  // ---- the other seat
  if (R.vorsa) vorsaSeat({ G, R, hi, x: -ex, y: floorY + 0.1, z: ez - 0.3 });
  else { const sx = -ex, sy = floorY + 0.16;
    G.rbox(sx, sy, ez + 0.02, 0.46, 0.13, 0.5, 0.05, R.seat, 'leather');
    G.at(sx, sy + 0.37, ez - 0.27, -0.22, 0, 0, () => {
      // Sculpted bolsters, a perforated centre insert, and fine piping give the cabin seat a tailored shape.
      G.rbox(0, 0, 0, 0.46, 0.66, 0.13, 0.05, R.seat, 'leather');
      G.rbox(-0.165, 0.01, 0.012, 0.11, 0.48, 0.12, 0.045, shade(R.seat, -0.07), 'leather');
      G.rbox(0.165, 0.01, 0.012, 0.11, 0.48, 0.12, 0.045, shade(R.seat, -0.07), 'leather');
      G.rbox(0, 0.02, 0.071, 0.22, 0.47, 0.018, 0.008, shade(R.seat, -0.12), 'leather');
      G.rbox(0, 0.4, 0.01, 0.24, 0.17, 0.1, 0.04, R.seat, 'leather');
      for (const side of [-1, 1]) G.tube([[side * 0.11, -0.16, 0.083], [side * 0.11, 0.14, 0.083], [side * 0.095, 0.2, 0.083]], 0.0022, 5, shade(R.seat, 0.22), 'soft');
      G.box(0, 0.1, 0.083, 0.012, 0.36, 0.004, R.accent, 'soft');
    });
  }

  // ---- roll cage
  if (R.extras.cage) {
    // The front hoops hug the A pillars and the header: standing out in the windscreen they read as a beam across
    // the view. A shade under the paint, so the tubes sit back in the cabin.
    const cc = shade(lum(paint) < 0.12 ? 0xc8ccd4 : paint, -0.3), r = 0.017;
    const zt = tZ(cab.f1) - 0.045, yt = yr - 0.05;
    for (const sx of [1, -1]) {
      const a = [sx * (xin(zb) - 0.03), yb - 0.005, zb - 0.03], t = [sx * (rx - 0.05), yt, zt], e = [sx * (rx - 0.05), yt - 0.005, zRear];
      G.tube([a, [(a[0] + t[0]) / 2, (a[1] + t[1]) / 2 + 0.014, (a[2] + t[2]) / 2], t, e], r, 8, cc, 'trim');
      const zq = zd + 0.12, x0 = xin(zq) - 0.075, zr = ez - 0.3;
      G.tube([[sx * x0, beltAt(zq) - 0.03, zq], [sx * (xin(zr) - 0.075), floorY + 0.14, zr]], r, 8, cc, 'trim');
      G.tube([[sx * x0, floorY + 0.2, zq], [sx * (xin(zr) - 0.075), beltAt(zr) - 0.04, zr]], r, 8, cc, 'trim');
    }
    G.tube([[rx - 0.05, yt, zt], [-(rx - 0.05), yt, zt]], r, 8, cc, 'trim');
  }

  for (const m of G.meshes(mats)) group.add(m);
  // tinted glass overhead
  if (glassRoof) {
    const pos = [];
    for (let i = 0; i < roofSt.length - 1; i++) { const A = roofSt[i], B = roofSt[i + 1]; for (const [p, q, r2] of [[A[0], A[2], B[2]], [A[0], B[2], B[0]]]) pos.push(p[0], p[1] + 0.02, p[2], q[0], q[1] + 0.02, q[2], r2[0], r2[1] + 0.02, r2[2]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const tint = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x06090f, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
    tint.userData.own = true; tint.frustumCulled = false; group.add(tint);
  }

  const driver = new Driver(mats, { accent:R.accent, suit:R.suit ?? 0x252835 },hi);
  group.add(driver.group);
  const shoulders = [new THREE.Vector3(ex + 0.19, ey - 0.2, ez - 0.07), new THREE.Vector3(ex - 0.19, ey - 0.2, ez - 0.07)];

  group.traverse((o) => { o.frustumCulled = false; });
  return { group, mats, mirror, R, eye, clusterAt, cluster, telemetry, spin: wheel.spin, rimAt: wheel.rimAt, leds: wheel.leds, paddles: wheel.paddles, lever, leverLen, driver, shoulders };
}

/** A cabin modelled in Blender: only the mirrors, the screens, the driver's arms and the moving parts are made here. */
function studioCabin({ b, R: base, G, group, mats, paint, hi, eye, hw, yb, yr, zf, zb, xin }) {
  const E = isPacked(b.studio) ? cabinNumbers(b.studio, hi) : null; // where art/car.py says things are; the other two have it in their own files
  const R = E ? base : { ...base, cluster: { ...base.cluster, kind: b.studio === 'r8' ? 'v10' : 'dusk' } };
  if (E) eye = new THREE.Vector3(...E.eye).setY(E.eye[1] + (E.lift ?? 0));
  const mirror = buildMirrors({ G, group, paint, hw, yb, yr, zf, zm: Math.max(eye.z + 0.53, zb - 0.217), xin, doors: E ? E.mirror : b.studio === 'r8' ? r8Mirror() : null });
  for (const m of G.meshes(mats)) group.add(m);
  const pivot = E ? steeringPivot(...E.wheel, E.rake) : steeringPivot(eye.x, eye.y - 0.32, eye.z + 0.473, 0.3);
  group.add(pivot);
  const made = E ? packedCabin(b.studio, group, mats, pivot, hi, R, mirror.material, paint) : (b.studio === 'r8' ? r8Cabin : solsticeCabin)(group, mats, pivot, hi, R, mirror.material);
  const driver = new Driver(mats, { accent: R.accent, suit: R.suit ?? 0x252835 }, hi);
  group.add(driver.group);
  group.traverse((o) => { o.frustumCulled = false; });
  const shoulders = [1, -1].map((s) => new THREE.Vector3(eye.x + s * 0.19, eye.y - 0.2, eye.z - 0.07));
  return { group, mats, mirror, R, eye: made.lift ? eye.clone().setY(eye.y + made.lift) : eye, driver, shoulders, lever: null, leverLen: 0, ...made };
}

/** The frame a steering wheel turns in: x to the driver's right, y up the wheel, z towards the driver. */
function steeringPivot(x, y, z, rake) {
  const pivot = new THREE.Group(); pivot.position.set(x, y, z);
  pivot.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, Math.cos(rake), Math.sin(rake)), new THREE.Vector3(0, Math.sin(rake), -Math.cos(rake))));
  pivot.updateMatrix();
  return pivot;
}

/** The view behind on a door mirror's own glass. pts: its edge, on the left door; side 1 left, -1 right. */
function doorGlass(pts, side) {
  const lo = [9, 9], hi = [-9, -9]; for (const p of pts) for (const k of [0, 1]) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); }
  const c = [0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k], 0) / pts.length), pos = [], uv = [], idx = [], n = pts.length;
  for (const [x, y, z] of [c, ...pts]) { pos.push(side * x, y, z); uv.push(0.5 - side * 0.304 - side * (2 * x - lo[0] - hi[0]) / (hi[0] - lo[0]) * 0.178, 0.51 + (2 * y - lo[1] - hi[1]) / (hi[1] - lo[1]) * 0.355); }
  let area = 0; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; area += (p[0] - c[0]) * (q[1] - c[1]) - (q[0] - c[0]) * (p[1] - c[1]); }
  const back = area * side < 0; for (let i = 0; i < n; i++) idx.push(0, 1 + (back ? i : (i + 1) % n), 1 + (back ? (i + 1) % n : i)); // to be seen from behind
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}

/** The mirror under the header and the two on the doors. Returns the first: its material shows the view behind. */
function buildMirrors({ G, group, paint, hw, yb, yr, zf, zm, xin, doors = null }) { // doors: the edge of the left one's glass, when the car's own model has the rest of it
  // Three mirrors share a single low-resolution rear pass. The door mirrors use
  // the outer edges of the field of view and have their own shaped glass.
  const blackMirror=0x101116;
  const glass = new THREE.MeshBasicMaterial({color:0xdee7fe});
  function reflection(width,height,side) {
    const pos=[0,0,0], uv=[side?0.5-side*0.304:0.5,0.5], indices=[], outline=[];
    const span=side?0.178:0.39, n=48;
    for(let i=0;i<n;i++) {
      const a=i*2*PI/n, c=Math.cos(a), s=Math.sin(a);
      const round=q=>Math.sign(q)*Math.abs(q)**(side?0.64:0.36);
      const u=round(c), v=round(s)*(1-side*u*0.087);
      const x=u*width/2, y=(v+side*u*0.066)*height/2;
      pos.push(x,y,0);
      outline.push([x,y,-0.004]);
      uv.push(uv[0]+u*span,0.51+v*(side?0.355:0.39));
      indices.push(0,i+1,(i+1)%n+1);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    const mesh=new THREE.Mesh(geo,glass);
    group.add(mesh);
    return {mesh,outline};
  }
  const main=reflection(0.193,0.044,0), mirror=main.mesh;
  const mz=zf+0.07, my=yr-0.07;
  mirror.rotation.y=PI-0.13;
  mirror.position.set(0,my,mz-0.013);
  mirror.userData.own=true;
  mirror.updateMatrix();
  G.in(mirror.matrix,()=>{
    G.rbox(0,0,-0.015,0.202,0.052,0.019,0.015,blackMirror,'trim');
    G.tube(main.outline,0.006,9,blackMirror,'trim',{closed:true});
    G.box(0,-0.027,-0.005,0.025,0.008,0.01,blackMirror,'trim');
    G.box(0.058,-0.024,0.002,0.003,0.001,0.001,0x61fbb7,'glow');
    G.tube([[0,0,-0.017],[0,0.019,-0.059],[0,0.078,-0.042]],0.011,10,blackMirror,'soft');
  });
  if (doors) { for (const side of [-1,1]) group.add(new THREE.Mesh(doorGlass(doors,side),glass)); return mirror; }
  for(const side of [-1,1]) {
    const {mesh,outline}=reflection(0.176,0.08,side);
    const z=zm;
    mesh.position.set(side*(hw+0.055),yb+0.089,z);
    mesh.rotation.set(-0.048,PI+0.30*side,0,'YXZ');
    mesh.updateMatrix();
    G.in(mesh.matrix,()=>{
      G.tube(outline,0.009,10,blackMirror,'trim',{closed:true});
      const body=[1.12,1.14,1.03,0.81,0.49,0.14].map((k,i)=>outline.map(([x,y])=>[
        k*x,k*y+0.003,-0.011-i*0.012]));
      G.loft(body,(i,j)=>i===0 || j>24?blackMirror:paint,'trim',{capB:true});
    });
    G.tube([[side*(xin(z)-0.035),yb-0.017,z-0.012],[side*(hw-0.084),yb+0.024,z+0.005],
      [side*(hw-0.014),yb+0.069,z+0.008]],0.019,12,blackMirror,'trim');
    G.tube([[side*(xin(z)-0.046),yb-0.01,z-0.007],[side*(hw-0.085),yb+0.031,z+0.001]],
      0.025,12,blackMirror,'soft');
  }
  return mirror;
}

const PIANO = 0x0b0b0d;

/**
 * The steering wheel, in its own frame: x to the driver's right, y up the wheel, z towards the driver.
 * Returns { spin (the part that turns), fixed (column paddles), rimAt(angle, out), leds, paddles }.
 */
function buildWheel(R, mats, trimSlot, trimCol, dark, hi) {
  const w = R.wheel, W = new Geo(), rr = w.r, tr = w.tube, p = w.sq || 2, yoke = !!w.yoke;
  const out = (th) => {
    const s = Math.sin(th), c = Math.cos(th), k = (Math.abs(s) ** p + Math.abs(c) ** p) ** (-1 / p);
    let x = rr * s * k, y = rr * c * k * (yoke ? 0.72 : 1);
    if (w.flat && y < -rr * w.flat) y = -rr * w.flat;
    return [x, y, 0];
  };
  const classic=R.fam==='muscle', ev=R.fam==='gt', race=R.fam==='superc', hatch=w.hub==='trap';
  const inset=ev?0x504a48:0x17191e;
  const rimCol=w.rimCol ?? 0x22232a, grip=ev?0xcac0b0:0x292c31;
  const fancy=w.rim==='carbon'?['carbon',0xf2f3f6]:classic?['trim',0x753e20]:['leather',rimCol];
  const D=PI/180;
  // A continuous rim with palm swells, thumb rests and a centre index sewn into the covering.
  const rimPoint=(th,a,lift=0)=>{
    const [x,y]=out(th), [xa,ya]=out(th-0.001), [xb,yb]=out(th+0.001);
    const len=Math.hypot(yb-ya,xb-xa), phi=Math.abs(Math.atan2(Math.sin(th),Math.cos(th)));
    const pad=Math.exp(-(((phi-1.39)/0.52)**2));
    const thumb=Math.exp(-(((phi-1.02)/0.155)**2));
    const r=tr*(1+0.13*pad)+lift;
    const u=Math.cos(a)*r-0.005*thumb*(1-Math.cos(a));
    return [x-(yb-ya)*u/len,y+(xb-xa)*u/len,Math.sin(a)*r*(1+0.035*pad)];
  };
  const count=hi?180:112, steps=hi?20:12;
  const ring=Array.from({length:count+1},(_,i)=>Array.from({length:steps},(_,j)=>rimPoint(i*2*PI/count,j*2*PI/steps)));
  for(let i=0;i<count;i++) {
    const t=(i+0.5)*2*PI/count, deg=Math.abs(Math.atan2(Math.sin(t),Math.cos(t)))/D;
    const [slot,col]=deg<4.1 && w.marker?['soft',w.marker]
      :deg>50 && deg<128?['leather',grip]:fancy;
    const ctr=out(t);
    for(let j=0;j<steps;j++){
      const next=(j+1)%steps;
      W.quad(ring[i][j],ring[i][next],ring[i+1][next],ring[i+1][j],col,ctr,slot);
    }
  }
  for(const sign of [-1,1]) {
    for(const deg of [50,128,...(w.marker?[4.2]:[])]) {
      const loop=Array.from({length:16},(_,i)=>rimPoint(deg*D*sign,i*PI/8,0.0006));
      W.tube(loop,deg===4.2?0.00076:0.0011,5,deg===4.2?inset:0x0c0d10,'soft',{closed:true});
    }
    if(hi) for(let deg=52;deg<126;deg+=2.65) {
      const a=rimPoint(deg*D*sign,2.07,0.0007);
      const b=rimPoint((deg+1.4)*D*sign,1.78,0.0007);
      const c=rimPoint((deg+2.5)*D*sign,2.07,0.0007);
      W.tube([a,b,c],0.00067,4,classic?0xb3845c:R.accent,'soft',{caps:false});
    }
  }
  const metal=classic?0xe2cfb1:0xc5cbd2;
  const spokeFace=classic?0xb7a789:ev?0xf1e7db:0x262a32;
  const yB=out(PI)[1];
  for(const sig of [-1,1]){
    // Neck, waist and the flared roots where the spoke meets the rim.
    const lines=[
      [0.029,0.014,-0.053,-0.009],[0.058,0.011,-0.043,-0.005],
      [0.086,0.010,-0.039,-0.003],[0.114,0.012,-0.035,-0.001],
      [rr-0.038,0.014,-0.036,0],[rr-0.016,0.022,-0.046,0],[rr-0.007,0.031,-0.052,0]
    ];
    const ribs=lines.map(([x,t,b,z])=>{
      if(classic){ t-=0.009; b+=0.007; }
      return [[t-0.005,0.01],[t,0.006],[t,-0.008],[t-0.007,-0.017],[b+0.01,-0.016],
        [b,-0.007],[b+0.001,0.005],[b+0.008,0.01],[(b+t)/2,0.012]].map(([y,d])=>[x*sig,y,z+d]);
    });
    W.loft(ribs,spokeFace,classic?'metal':'leather',{capA:true,capB:true});
    const path=lines.map(([x,t,b,z])=>[sig*x,b+(classic?0.012:0.005),z+0.0084]);
    W.tube(path,classic?0.0018:0.0028,7,metal,'metal');
    if(classic) {
      for(const x of [0.08,0.109,0.138]) W.at(sig*x,-0.013,0.01,0,0,0,()=>{
        W.lathe([[0.010,0],[0.009,0.002],[0.007,0.003]],24,0x68686b,'metal');
        W.lathe([[0.007,0.0025],[0,0.0025]],24,0x0b0d12,'trim');
      });
    } else {
      // Thumb controls with raised bezels, backlit legends and a stepped scroll roller.
      W.at(sig*0.097,-0.012,0.011,0,sig*-0.045,sig*0.047,()=>{
        W.rbox(0,0,0,0.076,0.038,0.006,0.014,metal,'metal');
        W.rbox(0,0,0.002,0.072,0.035,0.006,0.012,0x0d1016,'trim');
        W.rbox(0,0,0.006,0.023,0.028,0.004,0.006,0x313742,'trim');
        W.at(0,0,0.007,0,PI/2,0,()=>{
          W.lathe([[0,-0.009],[0.006,-0.009],[0.006,0.009],[0,0.009]],12,metal,'metal');
          for(let i=-3;i<=3;i++)W.lathe([[0.0063,i*0.002-0.00045],[0.0063,i*0.002+0.00045]],12,0x555866,'trim');
        });
        for(const k of [-1,1]) {
          const x=k*0.023;
          W.rbox(x,0,0.006,0.018,0.025,0.004,0.005,0x22252c,'trim');
          if(sig<0) W.tube([[x-k*0.0019,0.003,0.0084],[x+k*0.0014,0,0.0084],[x-k*0.0019,-0.003,0.0084]],0.00072,4,0xb9c9d3,'glow');
          else {
            W.box(x,0,0.0086,0.007,0.0013,0.0006,0xccd7ec,'glow');
            if(k>0)W.box(x,0,0.0086,0.0013,0.007,0.0006,0xccd7ec,'glow');
          }
        }
      });
      if (race) W.at(0.074*sig,-0.043,0.001,0,0,0,()=>{
        W.lathe([[0.016,-0.009],[0.017,0.006],[0.015,0.011],[0.011,0.011]],20,0x101216,'trim');
        W.lathe([[0.012,0.009],[0.012,0.014],[0.009,0.016],[0,0.016]],20,sig>0?0xe12a12:0xffa223,'soft');
        W.box(0,0.007,0.017,0.002,0.005,0.002,0xf9f9f9,'glow');
      });
    }
    if(!ev) {
      const arm=[[0.044,-0.027],[0.036,-0.048],[0.022,-0.078],[0.018,yB+0.046],[0.025,yB+0.023],[0.042,yB+0.009]];
      const path=arm.map(([x,y])=>[x*sig,y,-0.007]);
      W.tube(path,0.012,10,classic?metal:inset,classic?'metal':'soft',{up:[0,0,1],squash:[1.16,0.78]});
      W.tube(path.map(([x,y])=>[x,y,0.0021]),0.004,7,metal,'metal',{up:[0,0,1],squash:[1.55,0.49]});
    }
  }
  // Sculpted airbag cover with a raised metal perimeter and stitched inset.
  const hubColor=ev?0x403c3a:classic?0x291d19:race?0x242932:0x25282d;
  const profile=(r,z)=>Array.from({length:56},(_,i)=>{
    const a=i*PI/28,s=Math.sin(a),c=Math.cos(a);
    const p=ev?3.55:hatch?3.1:2.08;
    const d=(Math.abs(c)**p+Math.abs(s)**p)**(-1/p);
    const f=race?1-0.058*Math.cos(6*a):1;
    return [c*d*r*f*(hatch?1.19:ev?1.21:1)*(1+(hatch?0.12:0.045)*s),s*d*r*f*0.92-0.015,z];
  });
  const scale=classic?0.86:1, cap=(r,z)=>profile(r*scale,z);
  const body=[[0.052,-0.048],[0.064,-0.023],[0.062,0.003],[0.057,0.014],[0.052,0.018],[0.038,0.022],[0.018,0.023]];
  W.loft(body.map(([r,z])=>cap(r,z)),i=>i<2?0x16171a:hubColor,'leather',{capA:true,capB:true});
  W.tube(cap(0.061,0.0065),0.0024,6,metal,'metal',{closed:true});
  W.tube(cap(0.053,0.0178),0.0012,6,0x0c1015,'soft',{closed:true});
  if(hi) {
    const seam=cap(0.049,0.0196);
    for(let j=0;j<seam.length;j++){
      const a=seam[j],b=seam[(j+1)%seam.length];
      W.tube([a,a.map((v,i)=>v+(b[i]-v)*0.58)],0.00056,4,0x85858c,'soft',{caps:false});
    }
  }
  W.at(0,-0.012,0.023,0,0,0,()=>{
    W.lathe([[0.022,-0.002],[0.021,0.002],[0.018,0.004],[0,0.004]],40,0x06080c,'trim');
    W.lathe([[0.021,0.002],[0.02,0.005],[0.018,0.005]],40,metal,'metal');
    for(let i=-1;i<=1;i++) W.at(i*0.0058,0,0.005,0,0,-0.36,()=>
      W.rbox(0,0,0,0.0032,0.018-i*0.004,0.0018,0.0007,i===1?R.accent:0xf4f4f4,i===1?'glow':'metal'));
    if(classic || race) for(let j=0;j<6;j++) W.at(0,-0.003,0,0,0,j*PI/3,()=>{
      W.at(0,0.029,0,0,0,0,()=>W.lathe([[0.0026,-0.003],[0.0025,0],[0.0014,0.001],[0,0.001]],6,metal,'metal'));
    });
  });

  const spin = new THREE.Group();
  for (const m of W.meshes(mats)) spin.add(m);
  // shift lights along the top of the rim
  const leds = [];
  if (w.leds) for (let i = 0; i < 7; i++) {
    const th = (i - 3) * 6.6 * D, o = out(th), mat = new THREE.MeshBasicMaterial({ color: 0x16181d });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.006, 0.004), mat); m.userData.own = true;
    m.position.set(o[0] * 0.87, o[1] - tr - 0.011 - Math.abs(i - 3) * 0.0006, 0.004); m.rotation.z = -th; spin.add(m); leds.push(mat);
  }
  // paddles: behind the spokes, turning with the wheel, or long blades fixed to the column
  const paddles = [], fixed = [];
  if (w.paddles) {
    const col = w.paddles === 'column';
    for (const s of [-1, 1]) { // left = down, right = up
      const P = new Geo(), g = new THREE.Group();
      if (col) { P.rbox(s * 0.02, 0.03, 0, 0.036, 0.17, 0.005, 0.002, trimSlot === 'carbon' ? 0xffffff : 0xc8ccd4, trimSlot === 'carbon' ? 'carbon' : 'metal'); g.position.set(s * 0.112, 0.0, -0.05); }
      else { P.rbox(s * 0.03, 0.036, 0, 0.056, 0.07, 0.005, 0.002, 0x4a4e57, 'metal'); P.box(s * 0.036, 0.052, 0.003, 0.01, 0.0025, 0.001, s > 0 ? 0xf1f1ee : 0xff5a30, 'glow'); if (s > 0) P.box(s * 0.036, 0.052, 0.003, 0.0025, 0.01, 0.001, 0xf1f1ee, 'glow'); g.position.set(s * 0.082, 0.0, -0.04); }
      for (const m of P.meshes(mats)) g.add(m);
      if (col) fixed.push(g); else spin.add(g);
      paddles.push(g);
    }
  }
  return { spin, fixed, leds, paddles, rimAt: (th, o) => { const q = out(th); return o.set(q[0], q[1], q[2]); } };
}

/** The gear lever, standing on its pivot (y up). */
function buildShifter(R, mats) {
  const S = new Geo(), k = R.knob, tip = R.shift === 'tip';
  const len = tip ? 0.085 : k === 'tall' ? 0.2 : k === 'gate' ? 0.15 : k === 'alu' ? 0.115 : 0.135;
  const ball = (r, hex, slot) => S.at(0, len, 0, -PI / 2, 0, 0, () => S.lathe([[0, -r], [r * 0.6, -r * 0.8], [r * 0.95, -r * 0.3], [r, 0.1 * r], [r * 0.8, r * 0.6], [r * 0.4, r * 0.92], [0, r]], 32, hex, slot));
  S.at(0, 0, 0, -PI / 2, 0, 0, () => {
    if (!tip && k !== 'gate') S.lathe([[0.052, 0], [0.034, 0.03], [0.014, 0.078], [0.011, 0.082]], 10, 0x17181c, 'soft'); // the leather boot
    S.lathe([[tip ? 0.012 : 0.0065, 0.0], [tip ? 0.012 : 0.0065, len - 0.012]], 8, 0xc8ccd4, 'metal');
  });
  if (tip) { S.rbox(0, len + 0.02, 0, 0.052, 0.075, 0.062, 0.02, 0x17181c, 'soft'); S.rbox(0, len + 0.035, -0.032, 0.03, 0.03, 0.006, 0.003, 0xc8ccd4, 'metal'); }
  else if (k === 't') { S.rbox(0, len + 0.012, 0, 0.095, 0.036, 0.046, 0.016, 0x17181c, 'soft'); S.box(0.05, len + 0.012, 0, 0.004, 0.014, 0.014, 0xc8ccd4, 'metal'); }
  else if (k === 'cue') ball(0.028, 0xf1f1ee, 'trim');
  else if (k === 'golf') ball(0.027, 0xe9e9e6, 'soft');
  else if (k === 'gate') ball(0.021, 0xc8ccd4, 'metal');
  else if (k === 'tall') ball(0.02, 0x17181c, 'trim');
  else if (k === 'alu') S.at(0, len, 0, -PI / 2, 0, 0, () => S.lathe([[0.011,-0.032],[0.015,-0.024],[0.023,-0.01],[0.025,0.004],[0.024,0.013],[0.021,0.021],[0.016,0.025],[0,0.025]],32,0xc8ccd4,'metal'));
  else if (k === 'leather') S.at(0, len, 0, -PI / 2, 0, 0, () => { S.lathe([[0.012, -0.036], [0.024, -0.006], [0.026, 0.014], [0.016, 0.03], [0, 0.034]], 12, 0x17181c, 'soft'); S.lathe([[0.0125, -0.036], [0.015, -0.03], [0.0125, -0.028]], 12, R.accent, 'soft'); });
  else { ball(0.026, 0x17181c, 'trim'); S.at(0, len + 0.024, 0, -PI / 2, 0, 0, () => S.lathe([[0.012, 0], [0.012, 0.003], [0, 0.003]], 10, 0xc8ccd4, 'metal')); }
  if (!tip) S.at(0,len+0.025,0,-PI/2,0,0,()=>{
    S.lathe([[0.016,-0.004],[0.017,0.001],[0.014,0.004],[0,0.004]],32,0x151821,'trim');
    for(let i=-1;i<=1;i++) S.box(i*0.006,0,0.0045,0.0011,0.014,0.0006,0xdddde5,'soft');
    S.box(0,0,0.0045,0.012,0.001,0.0006,0xdddde5,'soft');
  });
  const group = new THREE.Group();
  for (const m of S.meshes(mats)) group.add(m);
  return { group, len: tip ? len + 0.03 : len };
}
