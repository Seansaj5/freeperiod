// The Barracuda 8's instruments: the four round Rallye dials of a 1970 E-body, side by side in one picture (4000 pixels to the metre).
// Left to right: speedometer with odometer and trip, rev counter (its nought at the lower right), fuel / oil / temperature / amps in one, clock.
import { arc, circle, clock, figures, font, marks, reading, speedScale, text } from './kit.js';

const PI = Math.PI, TAU = PI * 2, RAD = PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const W = 1424, H = 320, Y = 160, X = [160, 528, 896, 1264], R = 150; // the dials' middles and their radius
const RED = 0xf0401c, SPEED = { a0: 137 * RAD, sweep: 267 * RAD }, REVS = { a0: 62 * RAD, sweep: 237 * RAD, top: 8000 };
const mix = (a, b, k) => { const f = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s; return f(16) | f(8) | f(0); };
const NARROW = { wide: 0.74, w: 700 }; // tall narrow figures, as on the real ones
const scale = (s) => speedScale(s, 12, [10, 20, 40, 50]), night = (s) => Math.round(clamp(s.dark * 1.2) * 4) / 4;
const miles = (s) => s.dist / (s.unit === 'MPH' ? 1609.34 : 1000);
// the four gauges in the third dial: where their pointers lie at the low and the high end, and what they read (0..1)
const SMALL = [
  { from: 239, to: 301, at: (s) => reading.fuel(s) },
  { from: 146, to: 206, at: (s) => reading.oilPressure(s) },
  { from: 32, to: -28, at: (s) => clamp((reading.water(s) - 60) / 60) },
  { from: 118, to: 62, at: (s) => clamp(0.5 + (reading.volts(s) - 13.3) * 0.32 - s.dark * 0.05) },
];

function ground(g, x, k) { // dark charcoal, lighter by day, a little shade from the top of the tunnel
  const f = g.createRadialGradient(x, Y + 20, 10, x, Y, R + 6); f.addColorStop(0, `#${mix(0x3c4045, 0x171b1e, k).toString(16)}`); f.addColorStop(1, `#${mix(0x2c2f33, 0x0f1214, k).toString(16).padStart(6, '0')}`);
  g.fillStyle = f; g.beginPath(); g.arc(x, Y, R + 8, 0, TAU); g.fill();
}
function shade(g, x) { const f = g.createLinearGradient(0, Y - R - 8, 0, Y - R * 0.45); f.addColorStop(0, 'rgba(0,0,0,.42)'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.beginPath(); g.arc(x, Y, R + 9, 0, TAU); g.fill(); }
function rings(g, x, r, ink, a = 0, b = TAU) { arc(g, x, Y, r, 2.4, a, b, ink); arc(g, x, Y, r - 7, 1.5, a, b, ink); }
function drum(g, x, y, digits, w, h, k) { // number wheels behind a slot; the last one is pale
  const n = digits.length; g.fillStyle = '#050607'; g.fillRect(x - n * w / 2 - 3, y - h / 2 - 2, n * w + 6, h + 4);
  digits.forEach((d, i) => { const cx = x + (i - (n - 1) / 2) * w, last = i === n - 1; g.fillStyle = last ? `#${mix(0xdedbd0, 0x8d9a92, k).toString(16)}` : '#17191b'; g.fillRect(cx - w / 2 + 1, y - h / 2, w - 2, h); text(g, d, cx, y + 1, h * 0.92, last ? 0x15171a : mix(0xe6e3d8, 0xb9cdbf, k), { w: 700, wide: 0.86 }); });
}

function speedometer(g, s, ink, k) {
  const x = X[0], c = scale(s), list = Array.from({ length: c.n + 1 }, (_, i) => i * c.step), sub = c.step === 40 ? 8 : 10; ground(g, x, k);
  marks(g, x, Y, { ...SPEED, count: c.n * sub, from: R * 0.88, to: R * 0.985, w: 2.5, col: ink, skip: (i) => i % (sub / 2) === 0 }); marks(g, x, Y, { ...SPEED, count: c.n * 2, from: R * 0.85, to: R * 0.985, w: 3.2, col: ink, skip: (i) => i % 2 === 0 }); marks(g, x, Y, { ...SPEED, count: c.n, from: R * 0.82, to: R * 0.985, w: 4.6, col: ink });
  figures(g, x, Y, R * 0.68, list, { ...SPEED, px: 30, col: ink, ...NARROW, wide: 0.76 }); rings(g, x, R * 0.47, ink, 128 * RAD, 412 * RAD);
  const d = miles(s), o = String(Math.floor(40483 + d) % 100000).padStart(5, '0'), t = String(Math.floor(d * 10) % 10000).padStart(4, '0');
  drum(g, x, Y - R * 0.215, [...o], 15, 20, k); drum(g, x, Y + R * 0.40, [...t], 15, 20, k); text(g, s.unit === 'MPH' ? 'M.P.H.' : 'KM / H', x, Y + R * 0.80, 17, ink, { w: 600, wide: 0.9 }); shade(g, x);
}
function revs(g, s, ink, k) {
  const x = X[1], red = s.red / 1000, amber = mix(0xe3ae22, 0xb8901f, k), hot = mix(0xf04a28, 0xd8381c, k), col = (v) => (v >= red - 0.45 ? hot : v >= 5 ? amber : ink); ground(g, x, k);
  for (let i = 0; i <= 40; i++) { const v = i / 5, big = i % 5 === 0; marks(g, x, Y, { a0: REVS.a0 + REVS.sweep * v / 8, sweep: 0, count: 0, from: R * (big ? 0.82 : 0.87), to: R * 0.985, w: big ? 4.6 : 2.8, col: col(v) }); }
  for (let v = 0; v <= 8; v++) { const a = REVS.a0 + REVS.sweep * v / 8; text(g, String(v), x + Math.cos(a) * R * 0.70, Y + Math.sin(a) * R * 0.70, 33, col(v), NARROW); }
  rings(g, x, R * 0.56, ink); text(g, 'R.P.M.', x + R * 0.755, Y - 11, 17, ink, { w: 700, wide: 0.84 }); text(g, 'X1000', x + R * 0.755, Y + 9, 17, ink, { w: 700, wide: 0.84 }); shade(g, x);
}
function four(g, s, ink, k) {
  const x = X[2], put = (t, deg, r, px) => text(g, t, x + Math.cos(deg * RAD) * R * r, Y + Math.sin(deg * RAD) * R * r, px, ink, NARROW); ground(g, x, k);
  for (const q of SMALL) { const a = Math.min(q.from, q.to) * RAD - 0.13, b = Math.max(q.from, q.to) * RAD + 0.13; g.beginPath(); g.arc(x, Y, R * 0.99, a, b); g.arc(x, Y, R * 0.62, b, a, true); g.closePath(); g.fillStyle = `#${mix(0x202327, 0x0a0c0e, k).toString(16).padStart(6, '0')}`; g.fill(); }
  SMALL.forEach((q, i) => { const a0 = q.from * RAD, sweep = (q.to - q.from) * RAD, n = i === 2 ? 0 : 8; if (n) { marks(g, x, Y, { a0, sweep, count: n, from: R * 0.885, to: R * 0.97, w: 2.4, col: ink }); marks(g, x, Y, { a0, sweep, count: 2, from: R * 0.84, to: R * 0.97, w: 4.4, col: ink }); } });
  // the temperature has a long box between cold and hot instead of marks
  for (const r of [0.86, 0.96]) arc(g, x, Y, R * r, 2.4, -17 * RAD, 17 * RAD, ink); for (const d of [-17, 17]) marks(g, x, Y, { a0: d * RAD, sweep: 0, count: 0, from: R * 0.855, to: R * 0.965, w: 2.4, col: ink }); for (const d of [-28, 32]) marks(g, x, Y, { a0: d * RAD, sweep: 0, count: 0, from: R * 0.85, to: R * 0.97, w: 4.4, col: ink });
  put('E', 236, 0.735, 25); put('F', 304, 0.735, 25); put('H', 208, 0.735, 25); put('L', 149, 0.735, 25); put('H', -30, 0.735, 25); put('C', 34, 0.735, 25); put('D', 122, 0.735, 25); put('C', 58, 0.735, 25);
  rings(g, x, R * 0.58, ink); put('FUEL', 270, 0.36, 26); put('ALT', 90, 0.36, 26); put('OIL', 180, 0.35, 26); put('TEMP', 0, 0.31, 26); shade(g, x);
}
function hours(g, s, ink, k) {
  const x = X[3], round = { a0: -PI / 2, sweep: TAU }; ground(g, x, k);
  marks(g, x, Y, { ...round, count: 60, from: R * 0.90, to: R * 0.985, w: 2.6, col: ink, skip: (i) => i % 5 === 0 }); marks(g, x, Y, { ...round, count: 12, from: R * 0.86, to: R * 0.985, w: 4.6, col: ink });
  figures(g, x, Y, R * 0.735, ['', 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, ''], { ...round, px: 29, col: ink, ...NARROW }); g.strokeStyle = `#${ink.toString(16)}`; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, Y - R * 0.80); g.lineTo(x + 9.5, Y - R * 0.685); g.lineTo(x - 9.5, Y - R * 0.685); g.closePath(); g.stroke();
  rings(g, x, R * 0.585, ink); marks(g, x, Y, { ...round, count: 60, from: R * 0.475, to: R * 0.525, w: 1.6, col: ink, skip: (i) => i % 5 === 0 }); marks(g, x, Y, { ...round, count: 12, from: R * 0.445, to: R * 0.525, w: 2.8, col: ink });
  figures(g, x, Y, R * 0.345, [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, ''], { ...round, px: 19, col: ink, w: 500, wide: 0.72 }); shade(g, x);
}

const at = (i, more) => ({ x: X[i], y: Y, col: RED, ...more }), hub = { hub: 13, hubCol: 0x17181a };
export default {
  px: [W, H], fine: 1.35, low: 0.8,
  key: (s) => `${s.unit}|${s.max}|${Math.floor(miles(s) * 10)}|${night(s)}`,
  face(g, w, h, s) { const k = night(s), ink = mix(0xf1eee4, 0xc9dccd, k); g.fillStyle = '#0b0b0c'; g.fillRect(0, 0, w, h); speedometer(g, s, ink, k); revs(g, s, ink, k); four(g, s, ink, k); hours(g, s, ink, k); },
  needles: [
    at(0, { len: R * 0.83, tail: R * 0.30, w: 6.5, tip: 3.4, ...hub, lift: 0.0012, at: (s) => SPEED.a0 + SPEED.sweep * clamp(s.speed / scale(s).top, 0, 1.02) }),
    at(1, { len: R * 0.90, tail: R * 0.34, w: 6.5, tip: 3.4, ...hub, lift: 0.0012, at: (s) => REVS.a0 + REVS.sweep * clamp(s.rpm / REVS.top, 0, 1.02) }),
    ...SMALL.map((q) => at(2, { from: R * 0.615, len: R * 0.93, w: 7, tip: 5, lag: 0.35, at: (s) => (q.from + (q.to - q.from) * q.at(s)) * RAD })),
    at(3, { len: R * 0.27, tail: 12, w: 7, tip: 3.6, lag: 0.001, at: () => { const c = clock(); return ((c.h % 12) + c.m / 60) / 12 * TAU - PI / 2; } }),
    at(3, { len: R * 0.50, tail: 14, w: 5.6, tip: 3, lag: 0.001, lift: 0.0005, at: () => { const c = clock(); return (c.m + c.s / 60) / 60 * TAU - PI / 2; } }),
    at(3, { len: R * 0.90, tail: R * 0.20, w: 3, tip: 2, col: 0xf1eee4, hub: 6, hubCol: 0x17181a, lag: 0.001, lift: 0.001, at: () => (Math.floor(clock().s * 5) / 5) / 60 * TAU - PI / 2 }), // it moves in small steps, five in a second
  ],
  screens: {
    radio: { px: [460, 84], key: (s) => night(s), draw(g, w, h, s) { // the scale of the wireless: AM above, FM below, a red pointer
      const k = night(s), ink = mix(0xd9d6c6, 0xd8ecc8, k); g.fillStyle = `#${mix(0x23241f, 0x10160f, k).toString(16)}`; g.fillRect(0, 0, w, h); const line = (x, a, b, t) => { g.fillStyle = `#${ink.toString(16)}`; g.fillRect(x - t / 2, a, t, b - a); };
      g.fillStyle = `#${ink.toString(16)}`; g.fillRect(16, 41, w - 32, 2); [['5½', 30], ['7', 108], ['9', 186], ['11', 262], ['14', 350], ['16', 424]].forEach(([t, x]) => { text(g, t, x, 21, 25, ink, { w: 600, wide: 0.8 }); line(x, 35, 41, 2); }); [['88', 40], ['94', 138], ['98', 216], ['103', 296], ['108', 412]].forEach(([t, x]) => { text(g, t, x, 65, 25, ink, { w: 600, wide: 0.8 }); line(x, 43, 49, 2); });
      g.fillStyle = '#e8371b'; g.fillRect(184, 4, 5, h - 8);
    } },
  },
  extra({ THREE, parts, pane, add }) { // the little lamps between the dials: two green ones for the indicators (the game has none, so they stay dark), a red one for the brakes
    const lamps = (parts?.lamps ?? []).map((p, i) => { const m = new THREE.MeshBasicMaterial({ color: i < 2 ? 0x16301f : 0x54160f }); add(pane({ at: p, size: [0.0098, 0.0098], rake: parts.lean, round: true }, m)); return m; });
    return { tick(s) { lamps[2]?.color.setHex(s.brake ? 0xff3a22 : 0x54160f); } };
  },
};
