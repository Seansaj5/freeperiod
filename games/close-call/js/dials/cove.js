// The Cove 92's instruments (see kit.js): a hybrid cluster of 1991. Digits for the speed on the left, the analogue rev counter in the middle, two small gauges
// and the telltales on the right, and the same digits once more, thrown on the windscreen by the projector on the dash: the head-up display.
// Everything is drawn in the steps of art/cars/cove/dash.py (PX, px): x 5..1470, y 243..637.
import { reading, clock, text, arc, circle, figures } from './kit.js';

const RAD = Math.PI / 180, X0 = 5, Y0 = 243, W0 = 1465, H0 = 394, MID = [737.5, 518.5]; // MID: middle of the lowest band of the picture, the first of GAME.dials
const REV = { x: 740, y: 453, a0: 160 * RAD, sweep: 221 * RAD, top: 9000 }, revAt = (rpm) => REV.a0 + REV.sweep * Math.max(0, Math.min(REV.top + 150, rpm)) / REV.top;
const SMALL = { x: 1045, cold: -12, hot: -96 }, share = (v) => (SMALL.cold + (SMALL.hot - SMALL.cold) * Math.max(-0.02, Math.min(1.02, v))) * RAD;
const lerp = (a, b, t) => a + (b - a) * t, mix = (a, b, t) => { const f = (k) => Math.round(lerp(a >> k & 255, b >> k & 255, t)); return `rgb(${f(16)},${f(8)},${f(0)})`; };
const night = (s) => Math.round((s.dark ?? 0) * 5) / 5, speed = (s) => Math.min(999, Math.max(0, Math.round(s.speed)));

// ---- digits of seven strokes, leaning a little
const ON = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd', '-': 'g' };
/** One digit, h high, its lower left corner at x, y; w: how wide; t: how thick its strokes are. */
function digit(g, c, x, y, h, w, t, lean = 0.10) {
  const u = t * 0.035, m = h / 2, P = (a, b) => [x + a + b * lean, y - b], on = ON[c] ?? '';
  const flat = (b, k) => [[u + t * 0.5, b], [u + t, b + k * t * 0.5], [w - u - t, b + k * t * 0.5], [w - u - t * 0.5, b], [w - u - t, b - t * 0.5], [u + t, b - t * 0.5]];
  const tall = (a, b0, b1) => [[a, b0 + u + t * 0.35], [a + t * 0.5, b0 + u + t * 0.8], [a + t * 0.5, b1 - u - t * 0.8], [a, b1 - u - t * 0.35], [a - t * 0.5, b1 - u - t * 0.8], [a - t * 0.5, b0 + u + t * 0.8]];
  const S = { a: flat(h - t * 0.5, 1), g: flat(m, 1), d: flat(t * 0.5, 1), f: tall(t * 0.5, m, h - t * 0.3), b: tall(w - t * 0.5, m, h - t * 0.3), e: tall(t * 0.5, t * 0.3, m), c: tall(w - t * 0.5, t * 0.3, m) };
  g.beginPath(); for (const k of on) S[k].forEach(([a, b], i) => { const p = P(a, b); if (i) g.lineTo(...p); else g.moveTo(...p); g[i ? 'lineTo' : 'moveTo'](...p); }), g.closePath(); g.fill();
}
/** A number, set flush right at x. */
function number(g, n, x, y, h, col, { w = h * 0.54, t = h * 0.145, gap = h * 0.17, lean = 0.10 } = {}) { g.fillStyle = col; [...String(n)].reverse().forEach((c, i) => digit(g, c, x - w - i * (w + gap), y, h, w, t, lean)); }

// ---- shapes of the face
const pill = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function label(g, t, x, y, w, h, ink, paper) { g.fillStyle = paper; pill(g, x - w / 2, y - h / 2, w, h, 3); g.fill(); text(g, t, x, y + 1, h * 0.92, ink, { w: 800, wide: 1.18 }); }
function kidney(g, dy) { // as kidney() in dash.py
  g.beginPath(); g.arc(985, 326 + dy, 26, 90 * RAD, 270 * RAD); g.arc(1052, 391 + dy, 91, -88 * RAD, -4 * RAD); g.arc(1116, 380 + dy, 26, 0, 160 * RAD); g.arc(1046, 390 + dy, 38, -18 * RAD, -84 * RAD, true); g.closePath();
}
const DRAW = { // telltales, in a square from -1 to 1
  lamp: [[[-0.1, -0.7], [-0.1, 0.7]], 'D', [[-0.35, -0.5], [-1, -0.5]], [[-0.35, 0], [-1, 0]], [[-0.35, 0.5], [-1, 0.5]]],
  door: [[[-0.45, -0.7], [0.45, -0.7], [0.45, 0.8], [-0.45, 0.8], [-0.45, -0.7]], [[-0.45, -0.1], [-1, 0.35]], [[0.45, -0.1], [1, 0.35]], [[-0.3, -0.3], [0.3, -0.3]]],
  fuel: [[[-0.7, 0.85], [-0.7, -0.85], [0.2, -0.85], [0.2, 0.85], [-0.7, 0.85]], [[-0.45, -0.55], [-0.05, -0.55], [-0.05, -0.15], [-0.45, -0.15], [-0.45, -0.55]], [[0.2, 0.1], [0.5, 0.1], [0.5, 0.6], [0.8, 0.6], [0.8, -0.3], [0.45, -0.65]]],
  belt: ['o', [[-0.5, 0.9], [-0.45, -0.05], [0.45, -0.05], [0.5, 0.9]], [[-0.4, -0.05], [0.45, 0.7]]],
  oil: [[[-0.8, -0.05], [-0.4, -0.05], [-0.3, -0.25], [0.1, -0.25], [0.2, 0], [0.9, -0.35], [0.35, 0.5], [-0.6, 0.5], [-0.65, 0.1], [-0.95, 0.05]], [[-0.1, -0.25], [-0.1, -0.5]], [[-0.35, -0.5], [0.15, -0.5]]],
  battery: [[[-0.85, -0.4], [0.85, -0.4], [0.85, 0.55], [-0.85, 0.55], [-0.85, -0.4]], [[-0.55, -0.4], [-0.55, -0.62]], [[0.55, -0.4], [0.55, -0.62]], [[-0.55, 0.05], [-0.2, 0.05]], [[0.2, 0.05], [0.55, 0.05]], [[0.375, -0.12], [0.375, 0.22]]],
  water: [[[0, 0.35], [0, -0.9]], [[0, -0.75], [0.35, -0.75]], [[0, -0.45], [0.28, -0.45]], [[0, -0.15], [0.35, -0.15]], [[-0.95, 0.45], [-0.6, 0.62], [-0.3, 0.45]], [[0.3, 0.45], [0.6, 0.62], [0.95, 0.45]], [[-0.6, 0.9], [-0.2, 0.78], [0.2, 0.9], [0.6, 0.78]], '.'],
  blinkl: [[[-0.9, 0], [0, -0.75], [0, -0.35], [0.85, -0.35], [0.85, 0.35], [0, 0.35], [0, 0.75], [-0.9, 0]]],
};
function icon(g, name, x, y, r, col, w = r * 0.17, flip = 1) {
  g.save(); g.translate(x, y); g.scale(flip, 1); g.strokeStyle = g.fillStyle = col; g.lineWidth = w; g.lineJoin = g.lineCap = 'round';
  for (const p of DRAW[name]) {
    g.beginPath(); if (p === 'D') g.arc(-0.1 * r, 0, 0.7 * r, -Math.PI / 2, Math.PI / 2); else if (p === 'o') g.arc(0, -0.62 * r, 0.27 * r, 0, 7); else if (p === '.') { g.arc(0, 0.4 * r, 0.2 * r, 0, 7); g.fill(); continue; } else p.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a * r, b * r)); g.stroke();
  }
  g.restore();
}

const ODO = 74086;                                        // what it had run when you bought it
const far = (s) => (s.dist ?? 0) / (s.unit === 'MPH' ? 1609.34 : 1000);
/** Which telltales burn. The hand brake holds the car while it stands. */
const burning = (s) => ({ high: (s.dark ?? 0) > 0.45, brake: s.speed < 0.5, fuel: reading.fuel(s) < 0.12 });

function face(g, W, H, s) {
  const k = night(s), base = mix(0x373735, 0x15171a, k), deep = mix(0x242422, 0x0d0e10, k), dial = mix(0x282826, 0x101214, k), ink = mix(0xf1f3ee, 0xc4f2d6, k), dim = mix(0xc9cbc8, 0x93bfa5, k), red = mix(0xff5a34, 0xf0502c, k), on = burning(s), now = clock();
  g.scale(W / W0, H / H0); g.translate(-X0, -Y0); g.fillStyle = base; g.fillRect(X0, Y0, W0, H0);
  // a soft fall of light from above on the matt panel
  const l = g.createLinearGradient(0, Y0, 0, Y0 + H0); l.addColorStop(0, `rgba(0,0,0,${0.30 - 0.1 * k})`); l.addColorStop(0.45, 'rgba(0,0,0,0)'); l.addColorStop(1, 'rgba(255,255,255,0.035)'); g.fillStyle = l; g.fillRect(X0, Y0, W0, H0);
  // ---- speed: the window alone, the digits lie on a glass of their own (extra)
  g.fillStyle = deep; pill(g, 236, 326, 252, 148, 26); g.fill(); g.fillStyle = '#07090a'; pill(g, 250, 354, 226, 112, 14); g.fill();
  // ---- the head-up display's knob
  g.fillStyle = mix(0x45474b, 0x1d2023, k); pill(g, 46, 421, 140, 66, 5); g.fill(); arc(g, 118, 441, 20, 2, -160 * RAD, 10 * RAD, ink); text(g, 'MPH', 84, 461, 13, ink, { w: 700, wide: 1.1 }); text(g, 'km/h', 151, 461, 13, ink, { w: 700, wide: 1.1 }); text(g, 'HEAD UP DISPLAY', 116, 480, 13, ink, { w: 700, wide: 1.0 });
  // ---- the counters
  g.fillStyle = deep; pill(g, 100, 520, 386, 58, 13); g.fill(); label(g, 'ODO', 174, 531, 60, 17, mix(0x17181a, 0x0c0e0e, k), mix(0xd6d8d6, 0x9fcdb2, k)); label(g, 'TRIP', 367, 531, 60, 17, mix(0x17181a, 0x0c0e0e, k), mix(0xd6d8d6, 0x9fcdb2, k));
  const wheels = (n, x, w, last) => [...n].forEach((c, i) => { const p = last && i === n.length - 1; g.fillStyle = p ? mix(0xe4e5e0, 0x9cc8ae, k) : '#0b0c0d'; g.fillRect(x + i * w, 543, w - 1.6, 21); const q = g.createLinearGradient(0, 543, 0, 564); q.addColorStop(0, 'rgba(0,0,0,.6)'); q.addColorStop(0.5, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.6)'); text(g, c, x + i * w + w / 2 - 0.8, 554.5, 19, p ? '#141516' : ink, { w: 600 }); g.fillStyle = q; g.fillRect(x + i * w, 543, w - 1.6, 21); });
  const d = far(s); wheels(String(Math.floor(ODO + d) % 1e6).padStart(6, '0'), 138, 22.6, false); wheels(String(Math.floor(d * 10) % 1e4).padStart(4, '0'), 332, 29, true);
  // ---- the rev counter: a round cut off below
  g.save(); g.beginPath(); g.arc(740, 453, 187, 128 * RAD, 412 * RAD); g.closePath(); g.fillStyle = dial; g.fill(); g.restore();
  const R = 180, a = (v) => REV.a0 + REV.sweep * v / 9, redAt = (s.red ?? 7400) / 1000; arc(g, 740, 453, 161, 10, a(redAt), a(9), red);
  for (let i = 0; i <= 90; i++) { const v = i / 10, big = i % 10 === 0, half = i % 5 === 0, t = a(v), c = Math.cos(t), z = Math.sin(t), r1 = big ? 154 : half ? 160 : 164; g.strokeStyle = v > redAt - 0.01 && !big ? red : ink; g.lineWidth = big ? 4.6 : half ? 3 : 2; g.beginPath(); g.moveTo(740 + c * r1, 453 + z * r1); g.lineTo(740 + c * R, 453 + z * R); g.stroke(); }
  figures(g, 740, 455, 130, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], { a0: REV.a0, sweep: REV.sweep, px: 31, col: ink, w: 700 }); text(g, 'x1000r/min', 738, 386, 20, ink, { w: 700, wide: 1.02 });
  for (const x of [679, 798]) { circle(g, x, 456, 7, mix(0x4a4437, 0x1a1916, k)); circle(g, x, 456, 3.4, '#121212'); }
  // the clock in its foot
  g.fillStyle = mix(0x8d957f, 0x3f8a66, k); pill(g, 618, 553, 112, 40, 4); g.fill(); g.strokeStyle = '#141516'; g.lineWidth = 3; g.stroke(); const hh = ((now.h + 11) % 12) + 1, ink2 = mix(0x1c211b, 0x07140d, k), O = { lean: 0.08 }; number(g, String(now.m).padStart(2, '0'), 718, 587, 27, ink2, O); number(g, hh, 672, 587, 27, ink2, O); g.fillStyle = ink2; g.fillRect(676.5, 567, 4, 4.4); g.fillRect(675.7, 578, 4, 4.4);
  text(g, 'PUSH', 790, 568, 13, ink, { w: 700 }); text(g, 'RESET', 790, 582, 13, ink, { w: 700 }); text(g, 'H', 824, 573, 13, ink, { w: 700 }); text(g, 'M', 872, 573, 13, ink, { w: 700 }); arc(g, 848, 570, 16, 2, -160 * RAD, -20 * RAD, ink);
  // ---- temperature over fuel
  for (const [dy, hi, lo, sign, name] of [[0, 'H', 'C', 'water', 'TEMP'], [173, 'F', 'E', 'fuel', 'FUEL']]) {
    kidney(g, dy); g.fillStyle = deep; g.fill(); icon(g, sign, 984, 325 + dy, 13.5, ink, 2.6); const y = 385 + dy, P = (deg, r) => [SMALL.x + Math.cos(deg * RAD) * r, y + Math.sin(deg * RAD) * r]; text(g, hi, ...P(-107, 75), 19, ink, { w: 700 }); text(g, lo, 1121, y - 6 + (dy ? -4 : 0), 17, ink, { w: 700 });
    if (dy) for (const e of [-96, -68, -42]) circle(g, ...P(e, 73), 4, ink); else { for (const e of [-96, -83, -22]) circle(g, ...P(e, 73), 3.7, ink); arc(g, SMALL.x, y, 73, 5.5, -76 * RAD, -29 * RAD, ink); }
    g.strokeStyle = dim; g.lineWidth = 1.6; pill(g, 970, 375 + dy - (dy ? 1 : 0), 71, 21, 8); g.stroke(); text(g, name, 1005.5, 386.5 + dy - (dy ? 1 : 0), 18.5, ink, { w: 800, wide: 1.15 });
  }
  // ---- telltales
  const box = (x, y, w, h) => { g.fillStyle = deep; pill(g, x, y, w, h, 7); g.fill(); g.strokeStyle = `rgba(255,255,255,${0.05 * (1 - k * 0.5)})`; g.lineWidth = 1.5; g.stroke(); }, glow = (x, y, r, c) => { const q = g.createRadialGradient(x, y, 1, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  box(1156, 324, 102, 32); text(g, 'BRAKE', 1207, 341, 19, on.brake ? '#ff4a34' : mix(0x4b4c50, 0x24272a, k), { w: 700 }); if (on.brake) glow(1207, 340, 56, 'rgba(255,50,30,.25)');
  box(1158, 405, 192, 58); box(1170, 515, 244, 58); const bulb = (x, y, lit, halo) => { circle(g, x, y, 7.5, mix(0x111214, 0x08090a, k)); circle(g, x, y, 4.8, lit ?? mix(0x77716a, 0x2f2f2f, k)); if (lit) glow(x, y, 24, halo); };
  [1176, 1226, 1277, 1327].forEach((x, i) => bulb(x, 420, i === 0 && on.high ? '#8cc6ff' : null, 'rgba(120,190,255,.5)')); [1187, 1239, 1289, 1340, 1387].forEach((x, i) => bulb(x, 528, i === 0 && on.fuel ? '#ff8a1c' : null, 'rgba(255,130,20,.5)'));
  icon(g, 'lamp', 1177, 447, 11, ink, 2); icon(g, 'door', 1226, 446, 11, ink, 2); text(g, 'CRUISE', 1327, 448, 14.5, ink, { w: 700 }); icon(g, 'fuel', 1190, 557, 12, ink, 2.2); icon(g, 'belt', 1239, 557, 12, ink, 2.2); icon(g, 'oil', 1342, 557, 13, ink, 2.2); icon(g, 'battery', 1391, 555, 13, ink, 2.2);
  // the round lamps of the indicators, dark
  for (const [x, f] of [[557, 1], [915, -1]]) { circle(g, x, 294, 27, mix(0x2b2c30, 0x111315, k)); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(x, 294, 27, 0, 7); g.stroke(); icon(g, 'blinkl', x, 294, 13, mix(0x35453a, 0x18221c, k), 2.4, f); }
}

// ---- the radio's display
const radio = { px: [256, 72], key: () => clock().text, draw(g, W, H) { g.fillStyle = '#07110d'; g.fillRect(0, 0, W, H); const c = '#7dffb0'; number(g, '9', 152, 56, 38, c, { lean: 0.08 }); number(g, '101', 120, 56, 38, c, { lean: 0.08 }); g.fillStyle = c; g.fillRect(123, 50.5, 5.5, 5.5); text(g, 'MHz', 178, 50, 15, c, { w: 600 }); text(g, 'FM 1', 30, 18, 15, c, { w: 700 }); text(g, 'ST', 224, 18, 15, c, { w: 700 }); text(g, 'CH 3', 222, 50, 16, c, { w: 700 }); } };

// ---- the head-up display. Where the driver's eye sees it: AWAY metres off, that is well beyond the glass, SIDE to the left and DOWN from straight ahead (tangents), low over the
// cowl on the outer side, clear of the lane in front. The windscreen carries a coated patch behind it.
const EYE = [0.352, 1.152, -0.257], HUD = { away: 2.1, side: 0.178, down: 0.158, h: 0.088 }, GLASS = { away: 0.875, w: 0.150, h: 0.070, lean: 1.0 };
const DIG = { w: 300, h: 128, x: 214, y: 116, tall: 100 };   // the picture of the digits: they end at x, y; the unit stands right of them (only the cluster shows that part)

export default {
  px: [W0, H0], fine: 1.15, low: 0.6,
  key: (s) => { const o = burning(s); return `${night(s)}|${s.unit}|${s.red}|${clock().text}|${Math.floor(far(s) * 10)}|${o.high}${o.brake}${o.fuel}`; },
  face,
  needles: [
    { x: REV.x - X0, y: REV.y - Y0, len: 166, tail: 44, w: 9, tip: 4.5, col: 0xf4f6f0, hub: 23, hubCol: 0x55565a, lift: 0.0006, lag: 0.035, at: (s) => revAt(s.rpm) },
    { x: SMALL.x - X0, y: 385 - Y0, from: 42, len: 82, w: 5, tip: 4, col: 0xf4f6f0, lag: 0.4, at: (s) => share((reading.water(s) - 50) / 80) },
    { x: SMALL.x - X0, y: 558 - Y0, from: 42, len: 82, w: 5, tip: 4, col: 0xf4f6f0, lag: 0.4, at: (s) => share(reading.fuel(s)) },
  ],
  screens: { radio },
  extra({ THREE, add, planes, picture }) {
    const p = picture(DIG.w, DIG.h), own = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, ...o }), k = planes[0].size[0] / W0, order = (m, n) => { m.renderOrder = n; return m; };
    const cut = (m, u0, u1) => { const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + uv.getX(i) * (u1 - u0)); return m; };
    // in the cluster: on the dark window, a hair above the picture
    const small = new THREE.Mesh(new THREE.PlaneGeometry(212 * k, 212 * DIG.h / DIG.w * k), own({ map: p.tex })); small.rotation.set(-planes[0].rake, Math.PI + (planes[0].yaw ?? 0), 0, 'YXZ'); small.position.set(...planes[0].at); small.translateX((363 - MID[0]) * k); small.translateY((MID[1] - 411) * k); small.translateZ(0.0018); add(order(small, 3));
    // on the windscreen
    const place = (m, away) => { m.position.set(EYE[0] + HUD.side * away, EYE[1] - HUD.down * away, EYE[2] + away); return m; }, share_ = (DIG.x + 14) / DIG.w, hud = cut(new THREE.Mesh(new THREE.PlaneGeometry(HUD.h * DIG.w * share_ / DIG.tall, HUD.h * DIG.h / DIG.tall), own({ map: p.tex, blending: THREE.AdditiveBlending })), 0, share_);
    place(hud, HUD.away); hud.lookAt(...EYE); hud.translateX(HUD.h * 0.03); add(order(hud, 6));
    const r = 0.012, sh = new THREE.Shape(), a = GLASS.w / 2, b = GLASS.h / 2; sh.moveTo(-a + r, -b); sh.lineTo(a - r, -b); sh.quadraticCurveTo(a, -b, a, -b + r); sh.lineTo(a, b - r); sh.quadraticCurveTo(a, b, a - r, b); sh.lineTo(-a + r, b); sh.quadraticCurveTo(-a, b, -a, b - r); sh.lineTo(-a, -b + r); sh.quadraticCurveTo(-a, -b, -a + r, -b);
    const patch = place(new THREE.Mesh(new THREE.ShapeGeometry(sh, 5), own({ color: 0x0c1a16, opacity: 0.2, side: THREE.DoubleSide })), GLASS.away); patch.lookAt(...EYE); add(order(patch, 5));
    let was = null; const col = new THREE.Color();
    return { tick(s) {
      const v = speed(s), key = `${v}|${s.unit}`; if (key !== was) { was = key; const g = p.g; g.clearRect(0, 0, DIG.w, DIG.h); number(g, v, DIG.x, DIG.y, DIG.tall, '#ffffff'); text(g, s.unit === 'MPH' ? 'MPH' : 'km/h', DIG.x + 54, DIG.y - 12, 26, '#ffffff', { w: 700 }); p.tex.needsUpdate = true; }
      const d = Math.min(1, Math.max(0, s.dark ?? 0)); hud.material.color.copy(col.setHex(0x62ff98)).multiplyScalar(lerp(1.5, 1.15, d)); small.material.color.copy(col.setHex(0xa6ffd6)).multiplyScalar(lerp(1.0, 0.72, d)); patch.material.opacity = lerp(0.24, 0.16, d);
    } };
  },
};
