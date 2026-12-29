// How the people of the city move: every clip is a function that says where the hips, feet and hands are at a moment of its loop,
// and a little anatomy turns that into bones. No three.js in here, so the tests can walk everybody up and down.
// The bodies come from art/city_street_crowd.py and stand as REST says. Metres for somebody 1.75 m tall; +x is their left, +z ahead.

export const BONES = ['hips', 'waist', 'chest', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR', 'gripR', 'gripL', 'free', 'tail'];
const B = Object.fromEntries(BONES.map((k, i) => [k, i])), PI = Math.PI, TAU = PI * 2, RAD = PI / 180;
/** Ways to be built and to walk. sw: half the shoulders, sway: of the hips, wide: how far the arms hang out, step: length of a step, stoop. */
export const STYLES = [{ sw: 0.186, sway: 1, wide: 0, step: 1, stoop: 0, apart: 1 }, { sw: 0.160, sway: 1.7, wide: 0.008, step: 0.95, stoop: -1, apart: 0.72 }, { sw: 0.186, sway: 0.8, wide: 0.055, step: 0.84, stoop: 5, apart: 1.3 }];

// ---------------- sums ----------------
const mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.sqrt(dot(a, a)), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const across = (v, u) => unit(add(v, u, -dot(v, u))); // the part of v at right angles to u
/** Degrees: yaw to the left, pitch forward, roll tips the top to the right. Three columns: x, y and z of the turned thing. */
export function rot(yaw = 0, pitch = 0, roll = 0) {
  const a = yaw * RAD, b = pitch * RAD, c = roll * RAD, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  return [[ca * cc + sa * sb * sc, cb * sc, -sa * cc + ca * sb * sc], [-ca * sc + sa * sb * cc, cb * cc, sa * sc + ca * sb * cc], [sa * cb, -sb, ca * cb]];
}
const turn = (R, v) => [R[0][0] * v[0] + R[1][0] * v[1] + R[2][0] * v[2], R[0][1] * v[0] + R[1][1] * v[1] + R[2][1] * v[2], R[0][2] * v[0] + R[1][2] * v[1] + R[2][2] * v[2]];
const times = (A, C) => [turn(A, C[0]), turn(A, C[1]), turn(A, C[2])];
const half = (P, Q) => { const y = unit(add(P[1], Q[1])), z = across(add(P[2], Q[2]), y); return [cross(y, z), y, z]; }; // between two turns that are not far apart
const frame = (U, hinge) => [hinge, U, cross(hinge, U)]; // along a limb that bends round `hinge`
/** Where the knee or elbow is when the ends are at a and c, bending towards pole. Gives it, the end, and the axis it bends round. */
function joint(a, c, l1, l2, pole) {
  let d = sub(c, a), L = len(d); const m = (l1 + l2) * 0.9985;
  if (L > m) { c = add(a, d, m / L); d = sub(c, a); L = m; }
  const u = unit(d), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), q = across(pole, u);
  return [add(add(a, u, x), q, h), c, cross(q, u)];
}

// ---------------- a pose, and the bones in it ----------------
/** Somebody standing easy. Clips change what they need. hips, chest, head: turns, each seen from the ground and not from the one below. */
export function ease(s = STYLES[0]) {
  const w = s.wide;
  return {
    pel: [0, 0.915, 0], hips: [0, 0, 0], chest: [0, s.stoop, 0], head: [0, s.stoop * 0.4, 0], shrugL: 0, shrugR: 0,
    ankL: [0.095, 0.085, 0], toeL: [10, 0], bendL: 0, kneeL: [0.12, 0, 1], ankR: [-0.095, 0.085, 0], toeR: [-10, 0], bendR: 0, kneeR: [-0.12, 0, 1],
    wrL: [0.262 + w, 0.868, 0.03], elbL: [0.45, 0, -1], dirL: null, palmL: [-1, 0, 0.12], wrR: [-0.262 - w, 0.868, 0.03], elbR: [-0.45, 0, -1], dirR: null, palmR: [1, 0, 0.12],
    free: null, tail: [0, 0],
  };
}
const REST = (s) => { const p = ease(s), a = 42 * RAD, x = s.sw + Math.sin(a) * 0.52, y = 1.381 - Math.cos(a) * 0.52; Object.assign(p, { pel: [0, 0.918, 0], chest: [0, 0, 0], head: [0, 0, 0], ankL: [0.17, 0.085, 0], ankR: [-0.17, 0.085, 0], toeL: [8, 0], toeR: [-8, 0], wrL: [x, y, 0.02], wrR: [-x, y, 0.02], elbL: [0.3, 0, -1], elbR: [-0.3, 0, -1], palmL: [-1, -0.9, 0], palmR: [1, -0.9, 0] }); return p; };

const F = BONES.map(() => null), O = BONES.map(() => null); // a frame and a place for every bone
function skeleton(p, s) {
  const Rp = rot(...p.hips), Rc = rot(...p.chest), Rh = rot(...p.head), hipL = add(p.pel, Rp[0], 0.09), hipR = add(p.pel, Rp[0], -0.09);
  const waist = add(p.pel, Rp[1], 0.22), neck = add(add(waist, Rc[1], 0.305), Rc[2], -0.012);
  const put = (k, f, o) => { F[B[k]] = f; O[B[k]] = o; };
  put('hips', Rp, p.pel); put('waist', half(Rp, Rc), waist); put('chest', Rc, waist);
  const pivot = add(neck, Rc[1], 0.045), top = add(add(neck, Rc[1], 0.074), Rc[2], 0.008); put('head', Rh, pivot);
  const band = add(add(top, Rh[1], 0.118 + 0.058), Rh[2], 0.020 - 0.112); put('tail', times(Rh, rot(0, p.tail[1], p.tail[0])), band);
  for (const [k, sg, hip] of [['L', 1, hipL], ['R', -1, hipR]]) {
    const foot = rot(...p['toe' + k]), [knee, ank, q] = joint(hip, p['ank' + k], 0.43, 0.41, p['knee' + k]);
    put('thigh' + k, frame(unit(sub(hip, knee)), q), hip); put('shin' + k, frame(unit(sub(knee, ank)), q), knee); put('foot' + k, foot, ank);
    put('toe' + k, times(foot, rot(0, -p['bend' + k])), add(ank, turn(foot, [0, -0.073, 0.105])));
    const sho = add(neck, turn(Rc, [sg * s.sw, -0.062 + p['shrug' + k], -0.008])), [elb, wr, e] = joint(sho, p['wr' + k], 0.285, 0.25, p['elb' + k]);
    const Ua = unit(sub(sho, elb)), Uf = unit(sub(elb, wr)); put('arm' + k, frame(Ua, e), sho);
    const D = unit(p['dir' + k] || sub(wr, elb)), N = across(p['palm' + k], D), S = cross(D, N).map((v) => v * -sg);
    put('hand' + k, [cross(D, N), D, N], wr);
    // the forearm twists half of the way the hand does
    const flat = frame(Uf, e), n = across(N, Uf), a = Math.atan2(dot(n, flat[0]), dot(n, flat[2])), rest = sg * TWIST; let d = a - rest; d -= Math.round((d + sg) / TAU) * TAU; const f = d * 0.5, z = add([flat[2][0] * Math.cos(f), flat[2][1] * Math.cos(f), flat[2][2] * Math.cos(f)], flat[0], Math.sin(f)); put('fore' + k, [cross(Uf, z), Uf, z], elb);
    const fist = add(add(wr, D, 0.085), N, 0.03);
    if (k === 'R') put('gripR', [S, D, N], wr); else put('gripL', rot(p.chest[0], (p.bag || 0)), fist);
  }
  put('free', p.free ? p.free[1] : rot(), p.free ? p.free[0] : [0, 0, 0]);
}
let TWIST = 0;
const RESTS = STYLES.map((s) => { skeleton(REST(s), s); return { F: F.map((f) => f), O: O.map((o) => o) }; });
{ // how far the palm is turned against the elbow while at rest, so that the forearm starts from there
  const e = RESTS[0].F[B.armL][0], U = RESTS[0].F[B.foreL][1], fl = frame(U, e), n = across(RESTS[0].F[B.handL][2], U);
  TWIST = Math.atan2(dot(n, fl[0]), dot(n, fl[2])); STYLES.forEach((s, i) => { skeleton(REST(s), s); RESTS[i] = { F: F.map((q) => q), O: O.map((o) => o) }; });
}
/** The joints at rest, for the test that compares them with the ones the bodies were built on. */
export const restJoint = (style, bone) => RESTS[style].O[B[bone]];
const HELD = new Set([B.gripR, B.gripL, B.free]);
/** Write the 22 bones of a pose: 12 numbers each, three rows of (x, y, z, move). */
export function bones(p, style, out, at = 0) {
  const s = STYLES[style], r = RESTS[style]; skeleton(p, s);
  for (let b = 0; b < BONES.length; b++) {
    const f = F[b], o = O[b], q = r.F[b], c = r.O[b], held = HELD.has(b);
    for (let i = 0; i < 3; i++) {
      const x = held ? f[0][i] : f[0][i] * q[0][0] + f[1][i] * q[1][0] + f[2][i] * q[2][0], y = held ? f[1][i] : f[0][i] * q[0][1] + f[1][i] * q[1][1] + f[2][i] * q[2][1], z = held ? f[2][i] : f[0][i] * q[0][2] + f[1][i] * q[1][2] + f[2][i] * q[2][2], k = at + b * 12 + i * 4;
      out[k] = x; out[k + 1] = y; out[k + 2] = z; out[k + 3] = o[i] - (held ? 0 : x * c[0] + y * c[1] + z * c[2]);
    }
  }
}

// ---------------- walking ----------------
/** Put a foot down: x, z where the ankle is above when the sole is flat, tip in degrees (above 0 the heel lifts, below 0 the toes). */
function plant(x, z, yaw, tip, lift = 0) {
  const R = rot(yaw, tip), Y = rot(yaw), pivot = tip > 0 ? [0, 0.012, 0.105] : [0, 0, -0.055];
  return add(add([x, lift, z], turn(Y, pivot)), turn(R, tip > 0 ? [0, 0.073, -0.105] : [0, 0.085, 0.055]));
}
const hermite = (a, b, va, vb, t) => { const u = t * t, w = u * t; return a * (2 * w - 3 * u + 1) + va * (w - 2 * u + t) + b * (3 * u - 2 * w) + vb * (w - u); };
/** One foot of a gait at its own phase p (0 = it touches down). S: metres a cycle, g: how. Gives [ankle, tip, bend of the toes]. */
function stepper(p, S, g, x, yaw) {
  const st = g.st, zf = S * st * 0.5 + g.ahead, tipAt = (q) => g.strike * (1 - sm(0, g.flat, q)) + g.off * Math.pow(sm(g.rise, st + 0.06, q), 1.4), at = (q) => plant(x, zf - S * q, yaw, tipAt(q));
  if (p <= st) { const t = tipAt(p); return [at(p), t, Math.max(0, t) * 0.92]; }
  const u = (p - st) / (1 - st), e = 1e-3, a = at(st), b = at(0), va = sub(a, at(st - e)).map((v) => v * (1 - st) / e), vb = sub(at(e), b).map((v) => v * (1 - st) / e), t0 = tipAt(st), k = (1 - st) / e;
  const o = [hermite(a[0], b[0], 0, 0, u) + (x > 0 ? 1 : -1) * g.round * Math.sin(u * PI), hermite(a[1], b[1], va[1] * 0.6, vb[1], u) + g.lift * Math.pow(Math.sin(Math.pow(u, g.early) * PI), 2), hermite(a[2], b[2], va[2], vb[2], u)];
  const tip = hermite(t0, g.strike, (t0 - tipAt(st - e)) * k * 0.55, 0, u); return [o, tip, Math.max(0, t0 * 0.92 * (1 - sm(0, 0.35, u)))];
}
const WALK = { st: 0.62, strike: -20, flat: 0.10, rise: 0.33, off: 46, ahead: 0.015, lift: 0.045, early: 0.75, round: 0.006 };
/** Both feet and the body above them, right foot first. o: speed-dependent sizes. */
function gait(t, s, o) {
  const p = ease(s), S = o.S * s.step, g = { ...WALK, ...o.g }, w = o.w || 0.055, c = (k) => Math.cos(TAU * (t - k)), c2 = (k) => Math.cos(2 * TAU * (t - k)), heavy = s.apart;
  for (const [k, sg, q] of [['R', -1, t % 1], ['L', 1, (t + 0.5) % 1]]) { const [a, tip, bend] = stepper(q, S, g, sg * w * heavy, sg * (o.out ?? 7)); p['ank' + k] = a; p['toe' + k] = [sg * (o.out ?? 7), tip]; p['bend' + k] = bend; }
  p.pel = [-(o.side ?? 0.020) * s.sway ** 0.4 * c(0.30), (o.y ?? 0.905) + o.bob * c2(o.top ?? 0.30), (o.lead ?? 0)]; p.hips = [(o.twist ?? 6) * c(0), (o.lean ?? 2), -(o.drop ?? 2.6) * s.sway * c(0.22)];
  p.chest = [-(o.counter ?? 7) * c(0.02), (o.lean ?? 2) + s.stoop + 0.8 * c2(0.05), (o.drop ?? 2.6) * 0.55 * s.sway * c(0.22)]; p.head = [-(o.counter ?? 7) * 0.15 * c(0.02), 2 + s.stoop * 0.5 - 1.2 * c2(0.10), -0.8 * c(0.25)];
  const A = o.arm ?? 0.2, zc = o.zc ?? 0.03;
  for (const [k, sg, d] of [['R', -1, 0.5], ['L', 1, 0]]) { // the arm goes with the other leg
    const f = c(d + 0.035), z = zc + A * f; p['wr' + k] = [sg * (0.262 + s.wide - 0.018 * Math.max(0, f)), 0.858 + 0.055 * f * A * 5 * 0.55 + 0.10 * A * f * f + p.pel[1] - 0.905, z]; p['elb' + k] = [sg * 0.5, 0.1 * -f, -1]; p['palm' + k] = [-sg, 0, 0.15];
  }
  p.tail = [6 * c(0.30), -5 + 6 * c2(0.1)];
  if (o.also) o.also(p, t, s, c, c2);
  // never stretch a leg: sink a little instead
  for (let i = 0; i < 2; i++) { const R = rot(...p.hips); for (const [k, sg] of [['L', 1], ['R', -1]]) { const d = len(sub(add(p.pel, R[0], sg * 0.09), p['ank' + k])) - 0.8375; if (d > 0) p.pel[1] -= d * 1.04; } }
  return p;
}
const hang = (p, k, sg, x, y, z, dir, palm, elb) => { p['wr' + k] = [sg * x, y, z]; if (dir) p['dir' + k] = dir; if (palm) p['palm' + k] = palm; if (elb) p['elb' + k] = elb; };
const texting = (p, k = 0) => { hang(p, 'R', -1, 0.105, 1.135 + k, 0.255, [0.30, 0.62, 0.62], [0.10, 0.68, -0.72], [-0.75, -1, -0.35]); };
const calling = (p) => { hang(p, 'R', -1, 0.165, 1.485, 0.10, [0.35, 1, -0.15], [1, -0.1, -0.35], [-0.55, -1, 0.25]); };

const TROT = { st: 0.36, strike: -4, flat: 0.06, rise: 0.12, off: 52, ahead: -0.035, lift: 0.30, early: 0.62, round: 0.004 };
const MOVES = {
  stroll: { S: 1.16, v: 1.0, bob: 0.013, arm: 0.135, out: 9, g: { off: 40, strike: -15 } },
  walk: { S: 1.38, v: 1.38, bob: 0.017, arm: 0.20 },
  brisk: { S: 1.60, v: 1.85, y: 0.892, bob: 0.022, arm: 0.27, twist: 8, counter: 10, lean: 4, w: 0.045, g: { st: 0.60, off: 50, strike: -24 } },
  jog: { S: 2.10, v: 2.75, y: 0.905, bob: 0.030, top: 0.43, arm: 0, w: 0.040, out: 3, side: 0.012, twist: 9, counter: 10, lean: 7, drop: 3, g: TROT, also(p, t, s, c, c2) {
    for (const [k, sg, d] of [['R', -1, 0.5], ['L', 1, 0]]) { const f = c(d + 0.02), u = f * 0.5 + 0.5; p['wr' + k] = [sg * mix(0.285, 0.150, u), mix(1.005, 1.175, u) + p.pel[1] - 0.905, mix(-0.06, 0.30, u)]; p['elb' + k] = [sg * 0.5, mix(0.2, -0.6, u), -1]; p['dir' + k] = [sg * -mix(0.05, 0.45, u), mix(-0.45, 0.45, u), 0.85]; p['palm' + k] = [-sg, -0.1, -0.15]; }
    p.head = [0, 3, 0]; p.tail = [16 * c(0.30), -14 + 16 * c2(0.22)];
  } },
  carry: { S: 1.30, v: 1.25, bob: 0.015, arm: 0.17, also(p, t, s, c) { hang(p, 'L', 1, 0.275 + s.wide, 0.862, 0.02 + 0.05 * c(0.03), null, [-1, 0, 0]); p.chest[2] -= 2.5; p.bag = -6 * c(0.10); p.shrugL = -0.008; } },
  scroll: { S: 1.02, v: 0.92, bob: 0.012, arm: 0.12, also(p, t, s, c, c2) { texting(p, 0.006 * c2(0.1)); p.chest[1] += 3; p.head = [2, 27, 0]; } },
  ring: { S: 1.14, v: 1.05, bob: 0.013, arm: 0.15, also(p, t, s, c) { calling(p); p.head = [6 + 2 * c(0), 4, -7]; p.chest[0] *= 0.6; } },
  leadon: { S: 1.20, v: 1.12, bob: 0.014, arm: 0.17, also(p, t, s, c) { hang(p, 'R', -1, 0.26 + s.wide * 0.5, 1.0 + 0.012 * c(0.2), 0.235, [0.05, -0.15, 1], [1, 0.1, 0], [-0.5, 0, -1]); } },
  board: { S: 1.30, v: 1.25, bob: 0.015, arm: 0.17, also(p, t, s, c) { const y = 0.004 * c(0.3), a = -2 * c(0.05); hang(p, 'L', 1, 0.335, 0.905, 0.02, [-0.18, -1, 0.05], [-1, 0.1, 0], [1, 0, -0.35]); p.chest[2] -= 2; const R = rot(p.chest[0] * 0.4, a, 0); p.free = [add(turn(R, [0.264, 1.012, 0.06]), [0, y, 0]), times(R, [[0, 1, 0.1], [-1, 0, 0], [0, -0.1, 1]].map(unit))]; } },
};

// ---------------- standing, sitting and the rest ----------------
/** A loop through [when, value] steps, eased from each to the next. */
function keyed(t, list) {
  t -= Math.floor(t); let i = list.length - 1; while (i > 0 && list[i][0] > t) i--;
  const a = list[i], b = list[(i + 1) % list.length]; let t0 = a[0], t1 = b[0]; if (t < t0) t0 -= 1; if (t1 <= t0) t1 += 1;
  const k = sm(t0, t1, t); return Array.isArray(a[1]) ? a[1].map((v, j) => mix(v, b[1][j], k)) : mix(a[1], b[1], k);
}
const wave = (t, n, k = 0) => Math.sin(TAU * (t * n + k));
/** Weight on one leg: k = 1 the left one, -1 the right one. */
function lean(p, s, k, much = 1) { p.pel = [0.036 * k * much, 0.915 - 0.004 * Math.abs(k), 0]; p.hips = [-3 * k, 0, 4.6 * k * much * Math.min(1.4, s.sway)]; p.chest = [2 * k, s.stoop, -2.4 * k * much]; p.head = [0, 2 + s.stoop * 0.5, 0.8 * k]; }
const breathe = (p, t, n) => { p.chest[1] -= 0.7 * wave(t, n); p.shrugL += 0.003 * wave(t, n); p.shrugR += 0.003 * wave(t, n); p.wrL[1] += 0.003 * wave(t, n); p.wrR[1] += 0.003 * wave(t, n); };
const feet = (p, l, r) => { [p.ankL[0], p.ankL[2], p.toeL[0]] = l; [p.ankR[0], p.ankR[2], p.toeR[0]] = r; };
const onhip = (p, k, sg) => hang(p, k, sg, 0.218, 1.055 , 0.075, [-sg * 0.55, -0.55, 0.45], [-sg * 0.6, 0.1, -0.7], [sg, 0, -0.35]);
const folded = (p) => { hang(p, 'L', 1, -0.075, 1.125, 0.205, [-1, 0.12, -0.05], [0, 0.1, -1], [1, -0.7, -0.05]); hang(p, 'R', -1, -0.055, 1.165, 0.235, [1, 0.10, -0.10], [0, 0, -1], [-1, -0.75, 0.0]); };
const pocket = (p, k, sg) => hang(p, k, sg, 0.228, 0.945, 0.055, [-sg * 0.25, -1, 0.15], [-sg, 0.2, 0], [sg, 0, -0.75]);
function seated(p, s) {
  p.pel = [0, 0.545, 0]; p.hips = [0, -13, 0]; p.chest = [0, 5 + s.stoop * 0.5, 0]; p.head = [0, 3, 0];
  p.ankL = [0.135, 0.085, 0.42]; p.toeL = [12, 0]; p.kneeL = [0.25, 1, 0.4]; p.ankR = [-0.125, 0.085, 0.38]; p.toeR = [-12, 0]; p.kneeR = [-0.25, 1, 0.4];
  hang(p, 'L', 1, 0.150, 0.655, 0.325, [-0.10, -0.18, 1], [0, -1, -0.1], [1, -0.3, -0.6]); hang(p, 'R', -1, 0.150, 0.655, 0.305, [0.10, -0.18, 1], [0, -1, -0.1], [-1, -0.3, -0.6]);
}
const crossed = (p) => { p.ankR = [-0.055, 0.085, 0.43]; p.toeR = [-4, 0]; p.kneeR = [-0.1, 1, 0.5]; p.ankL = [-0.120, 0.320, 0.600]; p.toeL = [-10, 24]; p.kneeL = [0, 1, 0.3]; };
/** A foot that takes steps on the spot: list of [from, to, x, z] within the loop, ending where it began. */
function hop(p, k, t, spots, yaw, lift) {
  let at = spots[spots.length - 1], y = 0, tip = 0;
  let x = at[2], z = at[3];
  for (const [a, b, nx, nz] of spots) if (t >= a) { const u = Math.min(1, (t - a) / (b - a)), e = sm(0, 1, u); x = mix(at[2], nx, e); z = mix(at[3], nz, e); y = lift * Math.sin(u * PI) ** 1.5; tip = 16 * Math.sin(u * PI); at = [a, b, nx, nz]; }
  p['ank' + k] = plant(x, z, yaw, tip, y); p['toe' + k] = [yaw, tip]; p['bend' + k] = tip * 0.6;
}
const SIT_CUP = [[0, 0], [0.10, 0], [0.20, 1], [0.33, 1], [0.44, 0]];
/** Clips that stay on the spot. T: seconds a loop, n: how many moments are kept. */
const SPOTS = {
  still: { T: 1, n: 2, f(t, s) { return ease(s); } },
  idle: { T: 9, n: 40, f(t, s) { const p = ease(s), k = keyed(t, [[0, -1], [0.38, -0.8], [0.50, 1], [0.86, 0.8]]); lean(p, s, k); feet(p, [0.105, 0.045, 16], [-0.100, -0.015, -13]); p.head[0] = keyed(t, [[0, -14], [0.2, -10], [0.3, 22], [0.55, 26], [0.66, 0]]); p.wrL[2] += 0.02 * k; breathe(p, t, 3); return p; } },
  hip: { T: 10, n: 40, f(t, s) { const p = ease(s), k = keyed(t, [[0, -1], [0.55, -1.1], [0.68, -0.35], [0.80, -0.4]]); lean(p, s, k, 1.15); feet(p, [0.135, 0.070, 24], [-0.080, -0.010, -10]); onhip(p, 'L', 1); p.wrR[0] += 0.004; p.head = [keyed(t, [[0, 24], [0.24, 28], [0.36, -12], [0.60, -18], [0.74, 6]]), 3 + 2 * wave(t, 2), -3]; breathe(p, t, 3); return p; } },
  look: { T: 11, n: 44, f(t, s) { const p = ease(s), a = keyed(t, [[0, 0], [0.12, 38], [0.32, 42], [0.46, -30], [0.68, -40], [0.84, 0]]); lean(p, s, keyed(t, [[0, 0.6], [0.30, 0.8], [0.50, -0.8], [0.80, -0.7]])); feet(p, [0.115, 0.02, 14], [-0.115, 0.03, -14]); p.head[0] = a; p.head[1] -= 3; p.chest[0] += a * 0.22; pocket(p, 'R', -1); breathe(p, t, 4); return p; } },
  text: { T: 8, n: 32, f(t, s) { const p = ease(s); lean(p, s, keyed(t, [[0, 0.8], [0.45, 0.9], [0.58, -0.6], [0.9, -0.7]]), 0.8); feet(p, [0.10, 0.05, 14], [-0.105, 0, -12]); texting(p, 0.004 * wave(t, 6)); hang(p, 'L', 1, -0.005, 1.095, 0.265, [-0.62, 0.42, 0.45], [-0.15, 0.75, -0.6], [0.8, -1, -0.35]); p.wrL[0] += 0.006 * wave(t, 9); p.chest[1] += 4; p.head = [3, keyed(t, [[0, 30], [0.62, 30], [0.72, 6], [0.82, 8], [0.92, 30]]), 0]; breathe(p, t, 2); return p; } },
  call: { T: 9, n: 36, f(t, s) { const p = ease(s), k = keyed(t, [[0, 0.9], [0.40, 0.8], [0.54, -0.8], [0.9, -0.6]]); lean(p, s, k); feet(p, [0.085, 0, 12], [-0.125, 0.07, -26]); calling(p); const g = keyed(t, [[0, 0], [0.12, 1], [0.20, 0.7], [0.27, 1], [0.40, 0]]); p.wrL = mix3([0.262 + s.wide, 0.87, 0.03], [0.27, 1.09, 0.30], g); p.elbL = [0.6, -0.4 * g, -1]; p.dirL = mix3([0, -1, 0.15], [0.15, 0.30, 1], g); p.palmL = mix3([-1, 0, 0.12], [-0.4, 0.9, 0.1], g); p.head = [keyed(t, [[0, 8], [0.4, -6], [0.6, 18]]), 5 + 2 * wave(t, 3), -8]; p.chest[0] += 5; breathe(p, t, 3); return p; } },
  talk: { T: 7, n: 48, f(t, s) { const p = ease(s); lean(p, s, keyed(t, [[0, 0.5], [0.45, 0.7], [0.6, -0.5], [0.9, -0.4]]), 0.9); feet(p, [0.110, -0.01, 12], [-0.135, 0.08, -22]); pocket(p, 'R', -1); const h = keyed(t, [[0, [0.235, 1.10, 0.28]], [0.10, [0.31, 1.17, 0.30]], [0.19, [0.22, 1.12, 0.31]], [0.28, [0.33, 1.21, 0.27]], [0.40, [0.20, 1.03, 0.29]], [0.52, [0.28, 1.15, 0.31]], [0.62, [0.25, 1.05, 0.26]], [0.80, [0.24, 1.02, 0.24]]]); p.wrL = h; p.elbL = [0.55, -0.5, -1]; p.dirL = [0.25, 0.2 + 0.6 * (h[1] - 1.05), 1]; p.palmL = [-0.35, 0.9, 0.1]; p.chest[0] = 5 * wave(t, 2); p.head = [4 * wave(t, 2, 0.1), 2 + 3 * wave(t, 5) * sm(0, 0.1, t) * (1 - sm(0.6, 0.8, t)), 3 * wave(t, 1)]; breathe(p, t, 2); return p; } },
  chat: { T: 6, n: 48, f(t, s) { const p = ease(s); lean(p, s, 0.7 * wave(t, 1), 0.8); feet(p, [0.110, 0.02, 14], [-0.105, 0.0, -14]); const o = keyed(t, [[0, 0.3], [0.09, 1], [0.17, 0.5], [0.25, 1], [0.36, 0.1], [0.55, 0.1], [0.66, 0.9], [0.76, 0.4], [0.86, 0.8]]), y = 1.07 + 0.08 * o; for (const [k, sg] of [['L', 1], ['R', -1]]) hang(p, k, sg, 0.11 + 0.17 * o, y + 0.02 * wave(t, 3, sg * 0.2), 0.27 + 0.03 * o, [sg * (-0.45 + 0.75 * o), 0.25, 0.9], [-sg * 0.65, 0.5 * o + 0.1, 0.05], [sg * 0.7, -0.6, -0.9]); p.chest[1] += 2 * o; p.head = [6 * wave(t, 2), 1 + 4 * wave(t, 4), 3 * wave(t, 1, 0.2)]; breathe(p, t, 2); return p; } },
  listen: { T: 8, n: 48, f(t, s) { const p = ease(s); lean(p, s, keyed(t, [[0, -0.9], [0.44, -0.9], [0.58, 0.7], [0.92, 0.6]])); feet(p, [0.105, 0.035, 16], [-0.105, 0.01, -14]); folded(p); const nod = Math.max(0, wave(t, 8)) * (sm(0.18, 0.22, t) - sm(0.40, 0.44, t) + sm(0.72, 0.75, t) - sm(0.86, 0.9, t)); p.head = [5 * wave(t, 1), 2 + 8 * nod, 4 * wave(t, 1, 0.3)]; breathe(p, t, 3); return p; } },
  nod: { T: 7, n: 42, f(t, s) { const p = ease(s); lean(p, s, keyed(t, [[0, 1], [0.5, 0.9], [0.64, -0.4], [0.9, -0.2]])); feet(p, [0.085, -0.01, 10], [-0.13, 0.07, -24]); onhip(p, 'R', -1); const laugh = sm(0.55, 0.62, t) - sm(0.80, 0.9, t); p.chest[1] -= 4 * laugh + 1.2 * laugh * wave(t, 21); p.head = [-6 + 5 * wave(t, 1), 3 + 5 * Math.max(0, wave(t, 7)) * (1 - laugh) - 9 * laugh, -4]; breathe(p, t, 3); return p; } },
  photo: { T: 7, n: 32, f(t, s) { const p = ease(s), k = keyed(t, [[0, 0], [0.3, 0.15], [0.5, 1], [0.85, 1]]); feet(p, [0.125, 0.09, 16], [-0.13, -0.07, -22]); p.pel = [0, 0.895 - 0.02 * k, -0.01]; p.kneeL = [0.2, 0, 1]; p.chest = [2 + 8 * (k - 0.5), -4, 0]; const y = 1.35 + 0.03 * k; hang(p, 'R', -1, 0.115 - 0.05 * (k - 0.5), y, 0.41, [0.72, 0.70, 0.06], [0.05, 0, -1], [-0.8, -1, -0.2]); hang(p, 'L', 1, 0.105 + 0.05 * (k - 0.5), y, 0.41, [-0.72, 0.70, 0.06], [-0.05, 0, -1], [0.8, -1, -0.2]); p.head = [6 * (k - 0.5), 2, 2]; breathe(p, t, 2); return p; } },
  wave: { T: 2.4, n: 32, f(t, s) { const p = ease(s), a = wave(t, 3); lean(p, s, 0.5); feet(p, [0.095, 0.02, 12], [-0.115, 0.04, -16]); hang(p, 'R', -1, 0.355 + 0.045 * a, 1.635 - 0.01 * Math.abs(a), 0.10, [-0.42 * a - 0.05, 1, 0.06], [0.1, 0, 1], [-1, -0.75, -0.1]); p.shrugR = 0.028; p.chest = [2, -2, 2.5 + 0.8 * a]; p.head = [0, -3, -3]; p.wrL[2] += 0.02; return p; } },
  dance: { T: 1.9, n: 40, f(t, s) { // four beats: hips from side to side, arms loose in front
    const p = ease(s), a = wave(t, 1), d = Math.cos(TAU * t * 4); p.pel = [0.062 * a, 0.872 + 0.020 * d, 0.012 * wave(t, 2)]; p.hips = [9 * wave(t, 1, 0.12), 3, 8.5 * a]; p.chest = [-9 * wave(t, 1, 0.08), 5 + 2 * d, -6 * a]; p.head = [6 * a, 3 + 5 * Math.cos(TAU * t * 4 + 0.6), -4 * a]; feet(p, [0.150, 0.02, 18], [-0.150, 0.0, -18]);
    for (const [k, sg, h] of [['L', 1, 0], ['R', -1, 0.5]]) { const q = Math.cos(TAU * (t * 2 + h)); hang(p, k, sg, 0.25 - 0.03 * q, 1.12 + 0.075 * q + 0.03 * a * sg, 0.24 + 0.04 * q, [-sg * 0.35, 0.25 + 0.2 * q, 0.9], [-sg, -0.2, 0], [sg * 0.8, -0.5, -0.8]); const up = sg * a < -0.25 ? (-sg * a - 0.25) / 0.75 : 0; p['ank' + k] = plant(sg * 0.150, k === 'L' ? 0.02 : 0, sg * 18, 26 * up); p['toe' + k] = [sg * 18, 26 * up]; p['bend' + k] = 22 * up; } p.tail = [-14 * a, 6 * d]; return p;
  } },
  salsa: { T: 3.8, n: 72, f(t, s) { // out with the left foot, back; out with the right, back
    const p = ease(s), b = t * 8, h = wave(t, 4), d = Math.cos(TAU * t * 8); hop(p, 'L', t, [[0.00, 0.10, 0.12, 0.24], [0.25, 0.36, 0.085, 0.0]], 10, 0.045); hop(p, 'R', t, [[0.50, 0.60, -0.12, -0.24], [0.75, 0.86, -0.085, 0.0]], -10, 0.045);
    const z = 0.10 * keyed(t, [[0, 0], [0.12, 1], [0.24, 1], [0.38, 0], [0.50, 0], [0.62, -1], [0.74, -1], [0.88, 0]]); p.pel = [0.030 * h, 0.880 + 0.010 * d, z]; p.hips = [12 * wave(t, 2), 2, 8 * h]; p.chest = [-10 * wave(t, 2), 3, -5 * h]; const up = keyed(t, [[0, 0], [0.42, 0], [0.55, 1], [0.86, 1]]);
    hang(p, 'L', 1, mix(0.27, 0.30, up), mix(1.08, 1.60, up) + 0.02 * h, mix(0.24, 0.10, up), [mix(-0.4, -0.15, up), mix(0.2, 1, up), mix(0.9, 0.1, up)], [-1, -0.1, mix(0, 0.5, up)], [1, -0.7, -0.6]); hang(p, 'R', -1, 0.25, 1.09 - 0.03 * h, 0.23, [0.4, 0.25, 0.9], [1, -0.1, 0], [-1, -0.6, -0.7]); p.head = [10 * wave(t, 2, 0.1), 0, -3 * h]; p.tail = [-12 * h, 5 * d]; return p; } },
  sweep: { T: 2.6, n: 36, f(t, s) { const p = ease(s), k = keyed(t, [[0, 0], [0.42, 1], [0.55, 1], [0.95, 0]]), up = Math.sin(PI * sm(0.55, 0.97, t)) * 0.05, head = [-0.10, 0.012 + up, mix(0.98, 0.50, k)], top = [0.05, 1.36, mix(0.30, 0.10, k)], y = unit(sub(top, head)); feet(p, [0.12, 0.14, 14], [-0.13, -0.16, -26]); p.pel = [0.01, 0.885, mix(0.05, -0.03, k)]; p.hips = [-10, 6, 0]; p.chest = [mix(-14, -4, k), mix(17, 11, k), 0]; p.head = [-6, 24, 0];
    const X = across([1, 0, 0], y); p.free = [head, [X, y, cross(X, y)]]; const a = add(head, y, 0.80), b = add(head, y, 1.20); hang(p, 'R', -1, -(a[0] - 0.05), a[1] - 0.02, a[2] - 0.055, [0.75, -0.15, 0.55], [0.5, 0, 0.7], [-1, -0.4, -0.6]); hang(p, 'L', 1, b[0] + 0.045, b[1] - 0.02, b[2] - 0.05, [-0.75, -0.1, 0.5], [-0.5, 0, 0.7], [1, -0.3, -0.5]); return p; } },
  sit: { T: 10, n: 40, f(t, s) { const p = ease(s); seated(p, s); p.head = [keyed(t, [[0, 10], [0.25, 14], [0.38, -24], [0.62, -28], [0.76, 4]]), 3 + 2 * wave(t, 1), 0]; p.chest[0] = p.head[0] * 0.12; breathe(p, t, 3); return p; } },
  gab: { T: 7, n: 48, f(t, s) { const p = ease(s); seated(p, s); p.chest[1] = 10 + 3 * wave(t, 1); const h = keyed(t, [[0, 0], [0.08, 1], [0.16, 0.6], [0.24, 1], [0.34, 0.5], [0.42, 1], [0.54, 0]]); p.wrL = mix3([0.15, 0.665, 0.325], [0.25, 0.97 , 0.36], h); p.dirL = mix3([-0.1, -0.18, 1], [0.2, 0.45, 0.9], h); p.palmL = mix3([0, -1, -0.1], [-1, 0.05, 0.1], h); p.wrR = mix3([-0.15, 0.665, 0.305], [-0.22, 0.90, 0.36], h * 0.55); p.palmR = mix3([0, -1, -0.1], [1, 0, 0.1], h * 0.55); p.head = [7 * wave(t, 1, 0.1), 3 + 4 * wave(t, 4) * h, 3 * wave(t, 2)]; p.chest[0] = 4 * wave(t, 1); breathe(p, t, 2); return p; } },
  sip: { T: 12, n: 60, f(t, s) { const p = ease(s); seated(p, s); if (s.sw < 0.18) crossed(p); const k = keyed(t, SIT_CUP); p.hips = [0, -10, 2]; p.chest = [6, 3 - 3 * k, -2]; p.wrR = mix3([-0.19, 0.985, 0.30], [-0.105, 1.235, 0.205], k); p.elbR = [-1, -0.6, -0.2]; p.dirR = mix3([0.45, 0.05, 0.9], [0.75, 0.30, 0.30], k); p.palmR = mix3([0.85, 0.1, -0.35], [0.4, 0.1, -0.9], k); hang(p, 'L', 1, 0.04, 0.70, 0.285, [-0.75, -0.12, 0.6], [0, -1, 0], [1, -0.4, -0.5]); p.head = [keyed(t, [[0, 14], [0.12, 6], [0.36, 6], [0.50, 22], [0.70, -14], [0.88, 4]]), 3 - 7 * k + 2 * wave(t, 4) * (1 - k), 2]; breathe(p, t, 3); return p; } },
  skate: { T: 5, n: 36, f(t, s) { const p = ease(s), a = wave(t, 1), d = 0.018 * wave(t, 2, 0.1), R = rot(0, 0, 5 * a); p.free = [[0, 0, 0], R]; p.pel = [0.050 + 0.03 * a, 0.845 + d, -0.03]; p.hips = [-72 + 4 * a, 14, 0]; p.chest = [-58 + 9 * a, 20 - 4 * a, 0]; p.head = [-10 + 3 * a, 6, 0]; p.ankL = [0.030, 0.197, 0.245]; p.toeL = [-52, 0]; p.kneeL = [-1, 0, 0.55]; p.ankR = [0.030, 0.197, -0.265]; p.toeR = [-88, 0]; p.kneeR = [-1, 0, -0.35];
    hang(p, 'L', 1, -0.14 + 0.04 * a, 1.075 + 0.05 * a, 0.56, [-0.35, -0.1, 0.9], [0, -1, -0.1], [0.5, -0.4, 0.3]); hang(p, 'R', -1, -0.02 - 0.05 * a, 1.12 - 0.06 * a, -0.59, [0.05, 0.15, -1], [0, -1, 0], [0.5, -0.6, -0.4]); return p; } },
  ride: { T: 1, n: 24, S: 4.14, f(t, s) { const p = ease(s); p.pel = [0.010 * wave(t, 1), 1.045, -0.245]; p.hips = [0, 9, 1.6 * wave(t, 1)]; p.chest = [0, 13, 0]; p.head = [0, 3, 0];
    for (const [k, sg, o] of [['L', 1, 0], ['R', -1, 0.5]]) { const a = TAU * (t + o), tip = 8 + 10 * Math.sin(a), R = rot(sg * 4, tip); p['ank' + k] = add([sg * 0.115, 0.30 - 0.15 * Math.cos(a) + 0.011, -0.10 - 0.15 * Math.sin(a)], turn(R, [0, 0.085, -0.100])); p['toe' + k] = [sg * 4, tip]; p['knee' + k] = [sg * 0.16, 0.2, 1]; hang(p, k, sg, 0.340, 1.052, 0.040, [-sg * 0.10, -0.42, 1], [-sg * 0.35, -1, -0.2], [sg * 0.8, -0.7, -0.6]); } p.tail = [4 * wave(t, 1), -20]; return p; } },
  bump: { T: 2.8, n: 48, f(t, s) { // the ball comes at 0; the other half of the loop it is somewhere else
    const p = ease(s), hit = keyed(t, [[0, 1], [0.12, 0.4], [0.26, 0], [0.74, 0], [0.88, 0.25]]), low = keyed(t, [[0, 0.35], [0.10, 0], [0.30, 0.5], [0.72, 0.6], [0.90, 1.4]]), a = wave(t, 5) * 0.012 * (1 - hit) * sm(0.2, 0.3, t); feet(p, [0.20, 0.06, 16], [-0.20, -0.08, -18]); p.pel = [a, 0.875 - 0.075 * low, -0.03]; p.hips = [0, 10 + 5 * low, 0]; p.chest = [0, 14 + 9 * low, 0]; const up = keyed(t, [[0, 0], [0.10, -26], [0.28, -20], [0.5, -10], [0.72, -22], [0.95, -2]]); p.head = [0, up, 0]; const b = Math.max(hit, sm(0.78, 0.94, t));
    for (const [k, sg] of [['L', 1], ['R', -1]]) hang(p, k, sg, mix(0.24, 0.035, b), mix(1.02, 0.90 + 0.22 * hit, b), mix(0.30, 0.46, b), [-sg * mix(0.25, 0.1, b), mix(0.3, -0.25, b), 1], [-sg, mix(0, 0.7, b), 0], [sg * 0.8, -0.7, -0.6]); p.tail = [0, 20 * hit]; return p; } },
  shuffle: { T: 0.95, n: 20, f(t, s) { const p = ease(s); hop(p, 'L', t, [[0.02, 0.44, 0.095, 0.0]], 8, 0.05); hop(p, 'R', t, [[0.52, 0.94, -0.095, 0.0]], -8, 0.05); p.pel = [-0.022 * wave(t, 1), 0.905 + 0.006 * wave(t, 2), 0]; p.hips = [0, 1, 2 * wave(t, 1)]; p.wrL[2] += 0.03 * wave(t, 1); p.wrR[2] -= 0.03 * wave(t, 1); return p; } },
  // one step away from the kerb: it goes BACK metres backwards while the loop runs, and starts and ends standing easy
  back: { T: 1.15, n: 32, once: true, f(t, s) { const p = ease(s), D = -BACK, k = sm(0.10, 0.80, t), up = sm(0.02, 0.22, t) - sm(0.55, 1, t); for (const [q, sg, a, b] of [['L', 1, 0.08, 0.40], ['R', -1, 0.42, 0.76]]) { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); const tip = 14 * Math.sin(u * PI); p['ank' + q] = plant(sg * 0.095, D * sm(0, 1, u), sg * 10, tip, 0.05 * Math.sin(u * PI)); p['toe' + q] = [sg * 10, tip]; p['bend' + q] = tip * 0.5; }
    p.pel = [0, 0.915 - 0.030 * up, D * k]; p.chest = [0, s.stoop - 6 * up, 0]; p.head = [0, s.stoop * 0.4 + 6 * up, 0]; for (const [q, sg] of [['L', 1], ['R', -1]]) { p['wr' + q] = [sg * (0.262 + s.wide + 0.03 * up), 0.868 + 0.20 * up, 0.03 + 0.20 * up + D * k]; p['elb' + q] = [sg * 0.45, -0.3 * up, -1]; p['dir' + q] = mix3([0, -1, 0.12], [-sg * 0.2, 0.55, 0.8], up); p['palm' + q] = mix3([-sg, 0, 0.12], [-sg, -0.35, 0.2], up); } return p; } },
};
export const BACK = 0.42;

// ---------------- the dog and the bicycle, in the same texture ----------------
const DOG = [[0.066, 0.17, -0.012, 0.010, -1], [-0.066, 0.17, -0.012, 0.010, -1], [0.066, -0.24, 0.030, -0.035, 1], [-0.066, -0.24, 0.030, -0.035, 1]];
const dogRest = DOG.map(([x, z, b, c]) => ({ hip: [x, 0.38, z], knee: [x * 1.06, 0.21, z + b], paw: [x * 1.06, 0.025, z + c] }));
function dogPose(kind, t, out, at) {
  const go = kind === 'pad', w = (n, k = 0) => wave(t, n, k), S = MORE.pad.S, body = kind === 'heel' ? { y: -0.055, z: 0, pitch: -24 } : { y: go ? 0.008 * w(2, 0.1) : 0.002 * w(3), z: 0, pitch: go ? 1.2 * w(1) : 0 }, R = rot(go ? 2 * w(1) : 0, body.pitch, go ? 1.5 * w(1, 0.25) : 0), hub = [0, 0.42, -0.04], move = add(hub, [0, body.y, body.z]);
  const M = (b, f, o, c) => { for (let i = 0; i < 3; i++) { const k = at + b * 12 + i * 4; for (let j = 0; j < 3; j++) out[k + j] = f[j][i]; out[k + 3] = o[i] - (f[0][i] * c[0] + f[1][i] * c[1] + f[2][i] * c[2]); } };
  M(0, R, move, hub); const on = (v) => add(move, turn(R, sub(v, hub)));
  const neck = [0, 0.50, 0.21], look = go ? [5 * w(1, 0.2), 3 + 3 * w(2), 0] : kind === 'sniff' ? [keyed(t, [[0, -20], [0.3, -26], [0.45, 24], [0.75, 30]]), 46 + 5 * w(6), 0] : [keyed(t, [[0, 0], [0.2, 30], [0.45, 34], [0.6, -28], [0.85, -20]]), -6 + 3 * w(2), 8 * w(1)]; M(1, rot(...look), on(neck), neck);
  const root = [0, 0.50, -0.33]; M(10, times(R, rot((go ? 16 : 24) * w(go ? 2 : 14), 0, 0)), on(root), root);
  DOG.forEach(([x, z, b, c, pole], i) => {
    const r = dogRest[i], hip = on(r.hip), l1 = len(sub(r.hip, r.knee)), l2 = len(sub(r.knee, r.paw)); let paw = r.paw.slice();
    if (go) { const q = (t + [0, 0.5, 0.75, 0.25][i]) % 1, st = 0.60, zf = S * st / 2; paw = q < st ? add(r.paw, [0, 0, zf - S * q]) : add(r.paw, [0, 0.055 * Math.sin(PI * (q - st) / (1 - st)), hermite(-zf, zf, -S * (1 - st), -S * (1 - st), (q - st) / (1 - st))]); }
    if (kind === 'heel' && i > 1) { paw = add(r.paw, [Math.sign(x) * 0.03, 0, 0.20]); }
    const [knee, foot, q] = joint(hip, paw, l1, l2, [0, 0, pole]), rq = joint(r.hip, r.paw, l1, l2, [0, 0, pole])[2], A = (u, f) => frame(unit(u), f), rel = (a, d) => [0, 1, 2].map((j) => add(add([a[0][0] * d[0][j], a[0][1] * d[0][j], a[0][2] * d[0][j]], a[1], d[1][j]), a[2], d[2][j]));
    M(2 + i * 2, rel(A(sub(hip, knee), q), A(sub(r.hip, r.knee), rq)), hip, r.hip); M(3 + i * 2, rel(A(sub(knee, foot), q), A(sub(r.knee, r.paw), rq)), knee, r.knee);
  });
}
function bikePose(t, out, at) {
  const M = (b, f, o, c) => { for (let i = 0; i < 3; i++) { const k = at + b * 12 + i * 4; for (let j = 0; j < 3; j++) out[k + j] = f[j][i]; out[k + 3] = o[i] - (f[0][i] * c[0] + f[1][i] * c[1] + f[2][i] * c[2]); } }, a = 360 * t, W = rot(0, a * 2), I = rot();
  M(0, I, [0, 0, 0], [0, 0, 0]); M(1, W, [0, 0.33, 0.56], [0, 0.33, 0.56]); M(2, W, [0, 0.33, -0.56], [0, 0.33, -0.56]); M(3, rot(0, a), [0, 0.30, -0.10], [0, 0.30, -0.10]);
  for (const [b, s] of [[4, 1], [5, -1]]) M(b, I, [0, 0.30 - s * 0.15 * Math.cos(a * RAD), -0.10 - s * 0.15 * Math.sin(a * RAD)], [0, 0.30 - s * 0.15, -0.10]);
}
const MORE = { pad: { T: 0.62, S: 0.74, n: 24, dog: 1 }, sniff: { T: 7, n: 84, dog: 1 }, heel: { T: 8, n: 96, dog: 1 }, bike: { T: 1, S: 4.14, n: 48, bike: 1 } };

// ---------------- everything in one table ----------------
/** name -> { row: first row in the picture, n: moments, T: seconds a loop, S: metres a loop, v: a good speed, once } */
export const CLIPS = {};
{
  let row = 0;
  for (const [k, c] of Object.entries({ ...MOVES, ...SPOTS, ...MORE })) { const n = c.n || 28; CLIPS[k] = { name: k, row, n, T: c.T || c.S / c.v, S: c.S || 0, v: c.v || 0, once: !!c.once }; row += n + 1; }
}
export const ROWS = Object.values(CLIPS).reduce((a, c) => Math.max(a, c.row + c.n + 1), 0), WIDE = BONES.length * 3; // pixels per person across
/** The pose of a clip at t (0..1), for the tests and the maker of the picture. */
export function poseAt(name, t, style = 0) { const s = STYLES[style]; return MOVES[name] ? gait(t, s, MOVES[name]) : SPOTS[name].f(t, s); }
export function bonesAt(name, t, style, out, at = 0) {
  const m = MORE[name]; if (m?.dog) return dogPose(name, t, out, at); if (m?.bike) return bikePose(t, out, at);
  bones(poseAt(name, t, style), style, out, at);
}
/** Metres a loop of this clip carries somebody of this build, for a person of size 1. */
export const strideOf = (name, style) => CLIPS[name].S * (MOVES[name] ? STYLES[style].step : 1);
/** All of it as one picture: a row per moment, the builds side by side, three pixels a bone. */
export function bake() {
  const wide = WIDE * STYLES.length, data = new Float32Array(wide * ROWS * 4);
  for (const c of Object.values(CLIPS)) for (let i = 0; i <= c.n; i++) for (let s = 0; s < STYLES.length; s++) bonesAt(c.name, c.once ? i / c.n : (i % c.n) / c.n, s, data, ((c.row + i) * wide + s * WIDE) * 4);
  return { data, wide, rows: ROWS };
}
/** Where a hand is in a moment of a clip (for the dog's lead). */
export function handAt(name, t, style, side = 'L') { skeleton(poseAt(name, t, style), STYLES[style]); return add(O[B['hand' + side]], F[B['hand' + side]][1], 0.085); }
