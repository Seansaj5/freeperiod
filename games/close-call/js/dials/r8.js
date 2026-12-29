// The R8's instruments (see kit.js): the pictures are in r8-screens.js, the needles turn here in every frame. js/r8.js puts them into the cabin.
import { CLIMATE_PX, DIALS_PX, POWER, REV, SIDE_PX, TORQUE, drawClimate, drawDials, drawSide, power, revAngle, revs, share, torque } from '../r8-screens.js';
import { reading } from './kit.js';

const small = (D, of) => ({ x: D.x, y: D.y, from: 41, len: D.r - 7, w: 7, tip: 4, col: 0xff2430, lag: 0.12, at: (s) => share(of(s)) });
const knob = (i) => ({ px: [CLIMATE_PX, CLIMATE_PX], fine: 1.2, key: (s) => s.unit, draw: (g, W, H, s) => drawClimate(g, W, i, s.unit === 'MPH') });
const step = (v) => Math.round(v * 14) / 14;
const level = [(s) => step((reading.water(s) - 50) / 80), (s) => step(reading.fuel(s))]; // the nitro is what runs out in this game
export default {
  px: DIALS_PX, fine: 1.25, low: 0.75,
  face: (g, W, H, s) => drawDials(g, W, H, s),
  needles: [{ x: REV.x, y: REV.y, from: REV.inner + 3, len: REV.r - 4, w: 10, tip: 5, col: 0xff2430, lag: 0.035, at: (s) => revAngle(revs(s)) }, small(POWER, power), small(TORQUE, torque)],
  screens: { fan: knob(0), warmth: knob(1), air: knob(2) },
  // the two gauges in the glass beside the screen are turned a little towards the driver
  // and the round buttons on the wheel answer: the ring of the performance programmes lights up red while the nitro burns,
  // the exhaust button when its flaps open under load, and the starter's rim always shines a little
  extra({ THREE, group, spin, hi, picture, glow }) {
    const { at, rake, side } = this.place, base = new THREE.Group(), shows = []; base.rotation.set(-rake, Math.PI, 0, 'YXZ'); base.position.set(...at); group.add(base);
    for (const i of [0, 1]) {
      const p = picture(...SIDE_PX, hi ? 1 : 0.6), mat = Object.assign(glow(), { map: p.tex, transparent: true, depthWrite: false }), m = new THREE.Mesh(new THREE.PlaneGeometry(...side.size), mat), sx = i ? 1 : -1;
      m.position.set(sx * side.x, side.y, side.z); m.rotation.y = -sx * side.turn; m.translateZ(0.0027); m.userData.own = true; m.frustumCulled = false; base.add(m); shows.push({ p, last: null });
    }
    const rim = (x, y, r0, r1, z) => {
      const mat = glow(), m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, hi ? 48 : 20), mat); m.position.set(x, y, 0.001); m.rotation.y = -Math.sign(x) * 0.10; m.translateZ(z); m.userData.own = true; m.frustumCulled = false; spin?.add(m); return mat.color;
    };
    const race = rim(-0.0655, -0.0705, 0.0084, 0.0099, 0.0093), flaps = rim(0.0655, -0.0705, 0.0085, 0.0098, 0.0093), start = rim(0.0820, -0.0372, 0.0138, 0.0146, 0.0093); let heat = 0, open = 0;
    return { tick(s, dt) {
      const k = 1 - Math.exp(-dt * 9), beat = 0.75 + 0.25 * Math.sin(s.t * 9), most = hi ? 1.5 : 1; heat += ((s.boost ? 1 : 0) - heat) * k; open += ((s.load > 0.5 && s.rpm > s.red * 0.45 ? 1 : 0) - open) * k;
      race.setRGB(0.05 + most * heat * beat, 0.05 + 0.03 * heat, 0.05 + 0.04 * heat); flaps.setRGB(0.05 + most * open, 0.05 + 0.24 * open, 0.05); start.setRGB(0.55 + 0.35 * s.dark, 0.05, 0.06);
      shows.forEach((q, i) => { const v = level[i](s); if (v === q.last) return; q.last = v; drawSide(q.p.g, ...SIDE_PX, i, v); q.p.tex.needsUpdate = true; });
    } };
  },
  place: { at: [0.362, 0.904, 0.527], size: [0.296, 0.112], rake: 0.34, side: { x: 0.1690, y: -0.0165, z: 0.0072, turn: 0.20, size: [0.0385, 0.0693] } }, // as in art/r8_dash.py
};
