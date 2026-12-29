// The map: five one-way loops (four in Miami, one in Fort Lauderdale) and the fourteen causeways, highways and ramps between them, all in one fixed place.
// Drive any loop forever, or leave by a real exit lane and arrive somewhere else with no cut and no loading.
//
// Authoring is in metres east and north of downtown. The game's x axis points west, so x = -east, z = north.
// Every exit and every merge is on the right. Around each loop they must alternate (merge, exit, merge, exit):
// that is what lets traffic leave one road, cross the bay and join the next without a car ever appearing from nowhere.
import { Road } from './road.js';
import { hash, smooth } from './util.js';

export const LANE_W = 3.75;
export const SHOULDER = 1.1;
export const CHUNK = 160; // metres of road per scenery chunk
export const GROUND = 3.2; // height of a road that stands on land
export const AUX = { open: 60, exit: 230, merge: 170, close: 90 }; // exit lane opens over 60 m, 230 m before the split
const FLY = 10.9; // a road crossing over another

// zones: where each district begins, as a point on the road. The kit names the scenery that dresses it.
// high: [east, north, height] keys for roads that leave the ground (smooth ramps between keys).
const LOOPS = [
  { id: 'beach', name: 'Ocean Drive', lanes: 2, zero: [3580, 560],
    pts: [[3560, 1750, 300], [3620, 900, 900], [3540, 0, 900], [3600, -900, 900], [3500, -1560, 280], [2900, -1610, 270], [2960, -700, 900], [2880, 200, 900], [2950, 1200, 900], [2900, 1830, 270]],
    zones: [[3590, 1330, 'ocean', 'Ocean Drive', 'SOUTH BEACH'], [3590, -1130, 'belle', 'South Pointe', 'MIAMI BEACH'], [2950, -760, 'marina', 'Sunset Harbour', 'BISCAYNE BAY'], [2925, 860, 'resort', 'Collins Avenue', 'MID BEACH']] },
  { id: 'downtown', name: 'Biscayne Blvd', lanes: 4, zero: [880, -1000],
    pts: [[850, -1300, 320], [900, -500, 900], [820, 300, 900], [880, 1000, 900], [800, 1600, 320], [0, 1700, 900], [-850, 1600, 320], [-960, 700, 900], [-920, -300, 900], [-980, -1200, 320], [-300, -1480, 900], [330, -1430, 900]],
    zones: [[880, -1000, 'downtown', 'Biscayne Blvd', 'DOWNTOWN MIAMI'], [850, 780, 'arts', 'Edgewater', 'ARTS DISTRICT'], [420, 1650, 'wynwood', 'Wynwood', 'DESIGN DISTRICT'], [-900, 1330, 'express', 'I-95 Express', 'ELEVATED'], [-950, -900, 'brickell', 'Brickell Avenue', 'FINANCIAL DISTRICT']],
    high: [[-560, 1660, 3.2], [-960, 1120, 11.4], [-940, -560, 11.4], [-700, -1330, 3.2]] },
  { id: 'west', name: 'Calle Ocho', lanes: 3, zero: [-2960, -1290],
    pts: [[-1720, -1080, 320], [-1700, -200, 900], [-1760, 700, 900], [-1700, 1750, 360], [-2600, 2060, 900], [-3900, 1950, 900], [-4850, 1700, 380], [-4950, 600, 900], [-4700, -500, 900], [-4850, -1250, 360], [-3800, -1400, 900], [-2700, -1250, 900]],
    zones: [[-3000, -1290, 'havana', 'Calle Ocho', 'LITTLE HAVANA'], [-1720, 60, 'airport', 'Airport Expwy', 'MIAMI INTL'], [-3000, 2020, 'suburb', 'Hialeah', 'NORTHWEST'], [-4700, 1700, 'glades', 'Tamiami Trail', 'EVERGLADES'], [-4600, -1290, 'farms', 'The Redland', 'HOMESTEAD']] },
  { id: 'keys', name: 'Overseas Hwy', lanes: 3, zero: [2250, -4400],
    pts: [[2300, -3350, 380], [1300, -2960, 1200], [-300, -3060, 1200], [-1050, -3330, 360], [-1200, -4300, 900], [-900, -5300, 900], [-1050, -6150, 380], [0, -6500, 1200], [1300, -6350, 900], [2150, -5950, 380], [2300, -4800, 900]],
    zones: [[2290, -4300, 'keywest', 'Duval Street', 'KEY WEST'], [2000, -3230, 'keys', 'Key Largo', 'UPPER KEYS'], [-1160, -3900, 'keys', 'Islamorada', 'MIDDLE KEYS'], [-1000, -5700, 'overseas', 'Seven Mile Bridge', 'OVERSEAS HWY'], [1500, -6280, 'keys', 'Big Pine Key', 'LOWER KEYS']],
    high: [[-960, -5560, 3.2], [-1000, -5900, 6.5], [-300, -6440, 6.5], [150, -6490, 15], [500, -6460, 15], [900, -6410, 6.5], [1280, -6350, 3.2]] },
  { id: 'lauderdale', name: 'Fort Lauderdale Beach', lanes: 3, zero: [3590, 8000],
    pts: [[1500, 6850, 900], [2300, 6900, 900], [2900, 6950, 900], [3540, 6960, 330], [3600, 7800, 900], [3545, 8700, 900], [3590, 9520, 330], [2900, 9560, 900], [2200, 9480, 900], [1500, 9560, 900], [880, 9500, 330], [820, 8700, 900], [900, 7800, 900], [850, 6880, 330]],
    zones: [[3590, 7300, 'ftbeach', 'A1A', 'FORT LAUDERDALE BEACH'], [3250, 9540, 'isles', 'Las Olas Isles', 'VENICE OF AMERICA'], [2150, 9490, 'olas', 'Las Olas Blvd', 'FORT LAUDERDALE'], [1500, 9550, 'riverwalk', 'Riverwalk', 'DOWNTOWN FORT LAUDERDALE'], [830, 9150, 'broward', 'I-95 Express', 'BROWARD'], [1250, 6850, 'ftport', '17th Street', 'PORT EVERGLADES']],
    high: [[850, 9200, 3.2], [822, 8800, 11.4], [860, 8300, 11.4], [890, 7900, 3.2], [2230, 6897, 3.2], [2880, 6945, 16], [3060, 6955, 16], [3570, 7420, 3.2]] },
];

// from / to: the loop, and the point where the lane splits off or arrives. via: the way between, with corner radius and height.
const LINKS = [
  { id: 'macarthur', name: 'MacArthur Causeway', to: 'Downtown', lanes: 3, a: ['beach', 2890, 60], b: ['downtown', 850, 130],
    via: [[2995, 330, 170], [2930, 590, 170, FLY], [2650, 575, 400, FLY], [2120, 470, 900, GROUND], [1840, 350, 900, 7.5], [1500, 150, 700, GROUND], [1240, -260, 420, 5], [960, -400, 230]],
    zones: [[2800, 560, 'causeway', 'MacArthur Cswy', 'BISCAYNE BAY'], [1700, 270, 'port', 'PortMiami', 'DODGE ISLAND']] },
  { id: 'venetian', name: 'Venetian Causeway', to: 'South Beach', lanes: 2, a: ['downtown', 850, 640], b: ['beach', 3600, 690],
    via: [[960, 950, 240], [1250, 1085, 400, 5.4], [1590, 1106, 900, GROUND], [2330, 1112, 900, GROUND], [2680, 1090, 700, FLY], [3120, 1090, 400, FLY], [3530, 1080, 250]],
    zones: [[1150, 1070, 'islands', 'Venetian Islands', 'BISCAYNE BAY']] },
  { id: 'dolphin', name: 'Dolphin Expwy', to: 'Downtown', lanes: 2, a: ['west', -1745, 760], b: ['downtown', -960, 820],
    via: [[-1660, 1130, 260], [-1350, 1330, 300, 8], [-1050, 1130, 260]], zones: [[-1660, 1130, 'interchange', 'Dolphin Expwy', 'INTERCHANGE']] },
  { id: 'flagler', name: 'Flagler Street', to: 'Little Havana', lanes: 2, a: ['downtown', -925, -180], b: ['west', -1705, -60],
    via: [[-1010, -520, 260], [-1330, -720, 300, 7], [-1620, -440, 260]], zones: [[-1010, -520, 'interchange', 'Flagler Street', 'INTERCHANGE']] },
  { id: 'rickenbacker', name: 'Rickenbacker Cswy', to: 'The Keys', lanes: 2, a: ['downtown', 250, -1440], b: ['keys', 480, -3010],
    via: [[520, -1530, 220], [690, -1900, 500, 9], [740, -2450, 700, 9], [735, -2930, 230]], zones: [[640, -1720, 'causeway', 'Rickenbacker Cswy', 'VIRGINIA KEY']] },
  { id: 'overtown', name: 'Bayshore Drive', to: 'Downtown', lanes: 2, a: ['keys', -200, -3055], b: ['downtown', -290, -1475],
    via: [[-440, -2960, 220], [-620, -2550, 500, 9], [-690, -2000, 700, 7], [-720, -1590, 230]], zones: [[-560, -2700, 'causeway', 'Bayshore Drive', 'COCONUT GROVE']] },
  { id: 'fisher', name: 'Fisher Island Bridge', to: 'Miami Beach', lanes: 2, a: ['keys', 1220, -2965], b: ['beach', 2950, -560],
    via: [[930, -2890, 230], [950, -2450, 420, 8], [1400, -2010, 700, 14], [2150, -1880, 900, 14], [2760, -1760, 420, 12], [3130, -1400, 240, FLY], [3090, -960, 260]],
    zones: [[950, -2600, 'causeway', 'Fisher Island Bridge', 'GOVERNMENT CUT']] },
  { id: 'overseas', name: 'Overseas Highway', to: 'The Keys', lanes: 3, a: ['beach', 3585, -640], b: ['keys', 1830, -3150],
    via: [[3500, -960, 400], [3480, -1560, 500, FLY], [3400, -2150, 700, 12], [2950, -2720, 700, 7], [2330, -2965, 500, 4.4]],
    zones: [[3480, -1700, 'overseas', 'Overseas Highway', 'ATLANTIC OCEAN']] },
  { id: 'cardsound', name: 'Card Sound Road', to: 'The Keys', lanes: 2, a: ['west', -3170, -1310], b: ['keys', -1165, -4020],
    via: [[-2850, -1370, 230], [-2700, -1900, 600], [-2350, -2700, 700, 3.4], [-1750, -3250, 600, 8], [-1330, -3600, 300, 5]],
    zones: [[-2850, -1560, 'glades', 'Card Sound Road', 'MANGROVE COAST']] },
  { id: 'krome', name: 'Krome Avenue', to: 'The Everglades', lanes: 2, a: ['keys', -1070, -4760], b: ['west', -3820, -1395],
    via: [[-1200, -5120, 260], [-1650, -5240, 400, 6], [-2500, -4800, 900, 3.4], [-3300, -3700, 900], [-4050, -2650, 700], [-4300, -1900, 400], [-4240, -1500, 240]],
    zones: [[-1150, -5000, 'overseas', 'Florida Bay', 'WEST BRIDGE'], [-2500, -4800, 'glades', 'Krome Avenue', 'EVERGLADES']] },
  // Miami to Fort Lauderdale and back: I-95 inland, A1A along the ocean. Each pair changes sides once, one over the other.
  { id: 'i95n', name: 'I-95 North', to: 'Fort Lauderdale', lanes: 3, a: ['downtown', -250, 1695], b: ['lauderdale', 1560, 6855],
    via: [[-640, 1765, 260], [-690, 2400, 900], [-620, 3200, 900], [-300, 3900, 900, GROUND], [420, 4860, 900, 12], [960, 5700, 900, GROUND], [1130, 6300, 700], [1190, 6800, 260]],
    zones: [[-640, 1765, 'i95', 'I-95 North', 'NORTH MIAMI'], [-300, 3900, 'i95', 'Golden Glades', 'INTERCHANGE'], [960, 5700, 'i95', 'I-95 North', 'HOLLYWOOD']] },
  { id: 'i95s', name: 'I-95 South', to: 'Miami', lanes: 3, a: ['lauderdale', 880, 7560], b: ['downtown', 430, 1690],
    via: [[640, 7000, 500], [560, 6300, 900], [540, 5400, 900], [520, 4700, 900], [600, 3700, 900], [680, 2500, 700], [700, 1765, 240]],
    zones: [[640, 7000, 'i95', 'I-95 South', 'DANIA BEACH'], [540, 5400, 'i95', 'Golden Glades', 'INTERCHANGE'], [600, 3700, 'i95', 'I-95 South', 'NORTH MIAMI']] },
  { id: 'a1an', name: 'A1A North', to: 'Fort Lauderdale', lanes: 2, a: ['beach', 2920, 1375], b: ['lauderdale', 3600, 7760],
    via: [[3040, 1620, 300], [3070, 1815, 400, FLY], [3110, 2150, 500, GROUND], [3210, 2460, 500, GROUND], [3390, 2850, 500, FLY], [3560, 3330, 700, GROUND], [3560, 4600, 900], [3590, 5750, 900, GROUND], [3680, 6560, 900, 19], [3690, 7330, 900, GROUND], [3680, 7480, 500]],
    zones: [[3040, 1620, 'a1a', 'Collins Avenue', 'BAL HARBOUR'], [3500, 3250, 'a1a', 'A1A North', 'SUNNY ISLES'], [3575, 4700, 'a1a', 'Ocean Drive', 'HOLLYWOOD BEACH'], [3640, 6250, 'inlet', 'Inlet Bridge', 'PORT EVERGLADES']] },
  { id: 'a1as', name: 'A1A South', to: 'Miami Beach', lanes: 2, a: ['lauderdale', 2130, 6890], b: ['beach', 2945, 850],
    via: [[2400, 6850, 200], [2430, 6500, 400, GROUND], [2700, 6120, 500, 9], [3130, 5800, 500, 9], [3340, 5450, 500, GROUND], [3330, 4600, 900], [3340, 3500, 900], [3400, 2700, 700], [3260, 2150, 600, GROUND], [3225, 1800, 500, FLY], [3235, 1330, 500, GROUND], [3240, 575, 150], [2972, 575, 150]],
    zones: [[2400, 6850, 'ftport', 'Dania Beach Blvd', 'PORT EVERGLADES'], [3340, 5450, 'a1a', 'A1A South', 'HOLLYWOOD BEACH'], [3340, 3600, 'a1a', 'Collins Avenue', 'SUNNY ISLES']] },
];

/** Rooms and saves keep a number as their setting; it picks where you start. 2, 3 and 4 are also the lanes there; 5 is Fort Lauderdale. */
export const ENTRY = {
  2: { road: 'beach', title: 'Ocean Drive', text: 'Two lanes along South Beach. The first exit is the Overseas Highway, south to the Keys.' },
  3: { road: 'west', title: 'Little Havana', text: 'Three lanes down Calle Ocho, then the airport and the Everglades.' },
  4: { road: 'downtown', title: 'Downtown Miami', text: 'Four lanes through the towers. Causeways lead to the beach and the Keys, I-95 to Fort Lauderdale.' },
  5: { road: 'lauderdale', title: 'Fort Lauderdale', text: 'Three lanes along the beach, over the canals and past the port. I-95 and A1A lead back to Miami.' },
};
export const startName = (lanes) => ENTRY[lanes].title;
/** The city a loop belongs to. */
export const cityOf = (road) => (road.id === 'lauderdale' ? 'Fort Lauderdale' : 'Miami');
/** Where a run begins on its road. */
export const START = 300;

// ---------------------------------------------------------------- geometry

/** Straight lines with round corners through pts, as points about a metre apart. */
function trace(pts, closed) {
  const n = pts.length, out = [], line = (x0, z0, x1, z1) => {
    const L = Math.hypot(x1 - x0, z1 - z0), k = Math.max(1, Math.round(L));
    for (let i = 0; i < k; i++) out.push([x0 + ((x1 - x0) * i) / k, z0 + ((z1 - z0) * i) / k]);
  };
  const cut = pts.map((_, i) => {
    if (!closed && (i === 0 || i === n - 1)) return 0;
    const A = pts[(i + n - 1) % n], B = pts[i], C = pts[(i + 1) % n];
    const la = Math.hypot(B[0] - A[0], B[1] - A[1]), lc = Math.hypot(C[0] - B[0], C[1] - B[1]);
    const cos = ((B[0] - A[0]) * (C[0] - B[0]) + (B[1] - A[1]) * (C[1] - B[1])) / (la * lc);
    return (B[2] || 300) * Math.tan(Math.acos(Math.min(1, Math.max(-1, cos))) / 2);
  });
  // where two corners want more than the straight between them, they share it in proportion
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n, L = Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]) * 0.98, t = cut[i] + cut[j];
    if (t > L) { cut[i] *= L / t; cut[j] *= L / t; }
  }
  const toward = (P, Q, d) => { const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]); return [P[0] + ((Q[0] - P[0]) * d) / L, P[1] + ((Q[1] - P[1]) * d) / L]; };
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const B = pts[i], C = pts[(i + 1) % n], a = toward(B, C, cut[i]), b = toward(C, B, cut[(i + 1) % n]);
    line(a[0], a[1], b[0], b[1]);
    if (!closed && i === n - 2) { out.push(b); break; }
    // the corner: a quadratic arc from one straight to the next, close to a circle at these angles and simple to sample
    const D = pts[(i + 2) % n], e = toward(C, D, cut[(i + 1) % n]), k = Math.max(2, Math.round(Math.hypot(e[0] - b[0], e[1] - b[1]) * 1.05));
    for (let j = 0; j < k; j++) { const u = j / k, v = 1 - u; out.push([v * v * b[0] + 2 * u * v * C[0] + u * u * e[0], v * v * b[1] + 2 * u * v * C[1] + u * u * e[1]]); }
  }
  return out;
}

/** Ease every bend in and out (a moving average), then space the points evenly. Ends of an open road stay put. */
function relax(pts, closed) {
  let P = pts;
  const n = P.length;
  for (let pass = 0; pass < 2; pass++) {
    const X = new Float64Array(n + 1), Z = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) { X[i + 1] = X[i] + P[i][0]; Z[i + 1] = Z[i] + P[i][1]; }
    const sum = (S, a, b) => (closed ? (a < 0 ? S[n] - S[a + n] + S[b] : b > n ? S[n] - S[a] + S[b - n] : S[b] - S[a]) : S[b] - S[a]);
    P = P.map((_, i) => { const w = closed ? 34 : Math.min(26, i, n - 1 - i), k = 2 * w + 1; return [sum(X, i - w, i + w + 1) / k, sum(Z, i - w, i + w + 1) / k]; });
  }
  const m = closed ? n + 1 : n, len = new Float64Array(m);
  for (let i = 1; i < m; i++) len[i] = len[i - 1] + Math.hypot(P[i % n][0] - P[i - 1][0], P[i % n][1] - P[i - 1][1]);
  const N = Math.round(len[m - 1] / 16) * 16, xs = new Float64Array(N + 1), zs = new Float64Array(N + 1);
  for (let i = 0, j = 0; i <= N; i++) {
    const at = (len[m - 1] * i) / N;
    while (j < m - 2 && len[j + 1] < at) j++;
    const u = (at - len[j]) / (len[j + 1] - len[j] || 1), A = P[j % n], B = P[(j + 1) % n];
    xs[i] = A[0] + (B[0] - A[0]) * u; zs[i] = A[1] + (B[1] - A[1]) * u;
  }
  return { xs, zs, N };
}

const nearest = (g, x, z) => { let best = Infinity, at = 0; for (let i = 0; i < g.N; i++) { const q = (g.xs[i] - x) ** 2 + (g.zs[i] - z) ** 2; if (q < best) { best = q; at = i; } } return at; };

/** Heights along a road from sorted [station, y] keys, with level tangents at every key. */
function heights(g, keys, closed) {
  const Y = new Float64Array(g.N + 1).fill(GROUND);
  if (!keys.length) return Y;
  const K = closed ? [[keys.at(-1)[0] - g.N, keys.at(-1)[1]], ...keys, [keys[0][0] + g.N, keys[0][1]]] : keys;
  for (let i = 0, j = 0; i <= g.N; i++) {
    while (j < K.length - 2 && K[j + 1][0] <= i) j++;
    const [a, ya] = K[j], [b, yb] = K[j + 1] || K[j];
    Y[i] = ya + (yb - ya) * (b > a ? smooth(a, b, i) : 0);
  }
  return Y;
}

/** Every road's number. It never changes: online players send it as part of where they are, and signs, bus stops and road works are drawn by it. New roads go at the end. */
export const ORDER = ['beach', 'downtown', 'west', 'keys', 'macarthur', 'venetian', 'dolphin', 'flagler', 'rickenbacker', 'overtown', 'fisher', 'overseas', 'cardsound', 'krome', 'lauderdale', 'i95n', 'i95s', 'a1an', 'a1as'];
let plan = null;
/** The whole map, worked out once: road shapes, junctions, traffic circuits and a grid for "what is near here?". */
function build() {
  const roads = [], byId = {};
  const add = (spec, g, Y, loop) => {
    const r = { ...spec, index: ORDER.indexOf(spec.id), loop, len: g.N, xs: g.xs, zs: g.zs, Y, aux: [], junctions: [] };
    r.zones = spec.zones.map(([e, n, kit, name, area]) => ({ at: nearest(g, -e, n), kit, id: kit, name, area })).sort((a, b) => a.at - b.at);
    if (!loop) r.zones[0].at = 0;
    roads[r.index] = r; byId[r.id] = r;
    return r;
  };
  for (const spec of LOOPS) {
    let g = relax(trace(spec.pts.map(([e, n, r]) => [-e, n, r]), true), true);
    const z = nearest(g, -spec.zero[0], spec.zero[1]), turn = (a) => { const b = new Float64Array(g.N + 1); for (let i = 0; i <= g.N; i++) b[i] = a[(i + z) % g.N]; return b; };
    g = { N: g.N, xs: turn(g.xs), zs: turn(g.zs) };
    const keys = (spec.high || []).map(([e, n, y]) => [nearest(g, -e, n), y]).sort((a, b) => a[0] - b[0]);
    add(spec, g, heights(g, keys, true), true);
  }
  // Where a link meets a loop: the middle of the extra lane on the loop's right, and the loop's heading there.
  const lane = (loop, at) => {
    const r = byId[loop], i = Math.min(r.len - 1, Math.max(1, at)), h = Math.atan2(r.xs[i + 1] - r.xs[i - 1], r.zs[i + 1] - r.zs[i - 1]);
    const d = (r.lanes - 0.5) * LANE_W; // lane 0's left line is one lane left of the reference line
    return { x: r.xs[i] - Math.cos(h) * d, z: r.zs[i] + Math.sin(h) * d, h, y: r.Y[i], road: r, at: i };
  };
  const step = (p, h, d) => [p[0] + Math.sin(h) * d, p[1] + Math.cos(h) * d];
  for (const spec of LINKS) {
    const at = ([id, e, n]) => lane(id, Math.round(nearest({ N: byId[id].len, xs: byId[id].xs, zs: byId[id].zs }, -e, n) / 8) * 8);
    const A = at(spec.a), B = at(spec.b), P = [A.x, A.z], Q = [B.x, B.z];
    // leave the exit lane at about nine degrees, and join the other road the same way
    const p1 = step(P, A.h, 34), p2 = step(p1, A.h - 0.155, 96), q1 = step(Q, B.h, -34), q2 = step(q1, B.h + 0.155, -96);
    const via = spec.via.map(([e, n, r]) => [-e, n, r]);
    const g = relax(trace([P, [...p1, 420], [...p2, 300], ...via, [...q2, 300], [...q1, 420], Q], false), false);
    const keys = [[0, A.y], [70, A.y]];
    for (const [e, n, , y] of spec.via) if (y) keys.push([nearest(g, -e, n), y]);
    keys.push([g.N - 70, B.y], [g.N, B.y]);
    const r = add({ ...spec, lanes: 1, wide: spec.lanes }, g, heights(g, keys, false), false);
    if (spec.lanes > 1) r.aux.push({ a0: 150, a1: 250, b0: g.N - 330, b1: g.N - 210, n: spec.lanes - 1 });
    A.road.aux.push({ a0: A.at - AUX.exit, a1: A.at - AUX.exit + AUX.open, b0: A.at, b1: A.at, n: 1 });
    B.road.aux.push({ a0: B.at, a1: B.at, b0: B.at + AUX.merge, b1: B.at + AUX.merge + AUX.close, n: 1 });
    A.road.junctions.push({ kind: 'exit', at: A.at, main: A.road.index, ramp: r.index, name: spec.name, to: spec.to });
    B.road.junctions.push({ kind: 'merge', at: B.at, main: B.road.index, ramp: r.index, name: spec.name, to: B.road.name });
  }
  for (const r of roads) if (r.loop) r.junctions.sort((a, b) => a.at - b.at);
  // Circuits: from each link, along the loop's right lane to the next exit, down that link, and so on until it closes.
  const flows = [], used = new Set();
  for (const first of roads) {
    if (first.loop || used.has(first.index)) continue;
    const legs = [];
    for (let link = first; !used.has(link.index);) {
      used.add(link.index);
      legs.push({ road: link.index, a: 0, b: link.len });
      const loop = byId[link.b[0]], i = loop.junctions.findIndex((j) => j.kind === 'merge' && j.ramp === link.index);
      const out = loop.junctions[(i + 1) % loop.junctions.length], a = loop.junctions[i].at;
      legs.push({ road: loop.index, a, b: out.at > a ? out.at : out.at + loop.len });
      link = roads[out.ramp];
    }
    flows.push(legs);
  }
  // a coarse grid over the whole map holding a sample of every road every 8 m
  const CELL = 64, grid = new Map(), key = (x, z) => (Math.floor(x / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512;
  for (const r of roads) for (let i = 0; i < r.len; i += 8) { const k = key(r.xs[i], r.zs[i]); let c = grid.get(k); if (!c) grid.set(k, (c = [])); c.push(r.index, i); }
  return { roads, flows, grid, CELL, key };
}
export const mapPlan = () => plan || (plan = build());

// ---------------------------------------------------------------- the city as one game sees it

export class City {
  /** Same seed = same traffic, speed traps and road works for everyone. The roads themselves never change. */
  constructor(seed, map) {
    this.seed = seed; this.map = map;
    const p = mapPlan();
    this.roads = p.roads.map((r) => new Road(this, r));
    for (const r of this.roads) r.link();
    this.flows = p.flows;
    this.byId = Object.fromEntries(this.roads.map((r) => [r.id, r]));
  }
  start(lanes) { return this.byId[(ENTRY[lanes] || ENTRY[4]).road]; }

  /** Calls fn(road, station, d, distance) for road samples within r metres of (x, z). d is measured like the road's own. */
  around(x, z, r, fn) {
    const { grid, CELL, key } = mapPlan(), k = Math.ceil(r / CELL);
    for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) {
      const c = grid.get(key(x + i * CELL, z + j * CELL));
      if (c) for (let n = 0; n < c.length; n += 2) {
        const road = this.roads[c[n]], s = c[n + 1], dx = x - road.xs[s], dz = z - road.zs[s], dist = Math.hypot(dx, dz);
        if (dist <= r) fn(road, s, -Math.cos(road.H[s]) * dx + Math.sin(road.H[s]) * dz, dist);
      }
    }
  }
  /**
   * Is a circle at (x, z) clear of every road? Use it before placing anything solid. skip: a road to ignore.
   * low / high: only roads whose surface is between these heights count (a hut may stand under a flyover, a tower may not).
   */
  clear(x, z, r, { skip = null, low = -Infinity, high = Infinity } = {}) {
    let ok = true;
    this.around(x, z, r + 34, (road, s, d) => {
      if (!ok || road === skip) return;
      const y = road.Y[s];
      if (y < low || y > high) return;
      const along = Math.hypot(x - road.xs[s], z - road.zs[s]) ** 2 - d * d;
      if (along < (r + 6) ** 2 && d > -(road.wallAt(s, -1) + r) && d < road.wallAt(s, 1) + r) ok = false;
    });
    return ok;
  }
  /** Random but fixed number for a road and station. */
  hash(road, s, salt = 0) { return hash(this.seed + salt, road.index * 131071 + Math.round(s)); }
}
