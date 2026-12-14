// Stations in metres along a compressed Miami Beach → mainland → islands run.
// Keep district boundaries and entry offsets on the 160 m scenery grid. The
// existing 2/3/4 room setting picks a start, so old saves and room codes work.
import { smooth } from './util.js';

export const LANE_W = 3.75;
export const SHOULDER = 1.1;
export const CIRCUIT = 5760;
export const ENTRY = { 2: 0, 3: 1280, 4: 2400 };
export const DISTRICTS = [
  { at: 0,    id: 'ocean',    name: 'Ocean Drive',       area: 'SOUTH BEACH' },
  { at: 800,  id: 'fifth',    name: '5th Street',        area: 'MIAMI BEACH' },
  { at: 1440, id: 'port',     name: 'MacArthur Cswy',    area: 'BISCAYNE BAY' },
  { at: 2560, id: 'downtown', name: 'Biscayne Blvd',     area: 'DOWNTOWN MIAMI' },
  { at: 3680, id: 'islands',  name: 'Venetian Islands',  area: 'VENETIAN WAY' },
  { at: 4480, id: 'venetian', name: 'Venetian Cswy',     area: 'BISCAYNE BAY' },
  { at: 5120, id: 'belle',    name: 'Belle Isle',        area: 'MIAMI BEACH' },
];
export const SIGNALS = [732, 1004, 1304, 2756, 3164, 5624];
export const MOVERS = [2978, 3278];
// Leave room for the player to pull away before the first sign.
export const districtSign = d => d.at + ({ocean:398, port:110, downtown:240}[d.id] ?? 44);
export const BRIDGES = [
  { a: 1504, b: 2192, rise: 10 },
  { a: 4560, b: 5024, rise: 2.6 },
];
export const TAPERS = [
  { a: 896,  b: 1120, from: 2, to: 3 },
  { a: 2320, b: 2544, from: 3, to: 4 },
  { a: 3360, dest: 5344, name: 'Belle Isle', b: 3584, from: 4, to: 3 },
  { a: 3776, dest: 1120, name: '5th Street', b: 4000, from: 3, to: 2 },
  { a: 4224, dest: 2544, name: 'Downtown', b: 4448, from: 2, to: 1 },
  { a: 5120, b: 5344, from: 1, to: 2 },
];
// The Ocean Drive bypass branches without removing a through lane.
// All other exits share the same split as the departing traffic stream.
export const RAMPS = [{ a: 640, from: 2, to: 1, bypass: true, dest: 2544, name: 'Downtown' }, ...TAPERS];
export const EXITS = RAMPS.filter(t => t.dest);
// This junction is continuous. Both levels use the same stations, so
// changing levels never jumps time, mileage or a scoring gate.
export const SKY = { a:1728, b:2320, fork:56, rise:10.8, name:'Biscayne Skyway' };
export const skyDistance = x => Math.min(x-SKY.a,SKY.b-x);
export const skyOpening = x => skyDistance(x)>=0 && skyDistance(x)<SKY.fork;
export const skyApproach = x => x>=SKY.a-240 && x<=SKY.a+44;
export const skyClearance = x => x>=SKY.b-152 && x<=SKY.b+12;
const overhead = [SKY.a-64, SKY.b, ...SIGNALS, ...MOVERS, ...DISTRICTS.map(districtSign),
  ...EXITS.map(t=>t.a-128), ...EXITS.filter(t=>!t.bypass).map(t=>t.a+16)];
export const clearForGantry = x => !feeder(x) && skyDistance(x)<-12 && overhead.every(at => Math.abs(x-at) > 35);

export const station = s => s - CIRCUIT * Math.floor(s / CIRCUIT);
export function district(x) {
  for (let i = DISTRICTS.length - 1; i > 0; i--) if (x >= DISTRICTS[i].at) return DISTRICTS[i];
  return DISTRICTS[0];
}
export const startName = lanes => district(ENTRY[lanes] + 300).name;

export function laneWidthCount(x) {
  for (const t of TAPERS) {
    if (x < t.a) return t.from;
    if (x < t.b) return t.from + (t.to - t.from) * smooth(t.a, t.b, x);
  }
  return 2;
}

// A feeder peels off the right lane just before each drop, or joins just
// beyond a widening. Both the apron mesh and the traffic follow this curve.
export const SLIP = 96;
export const SLIP_WIDTH = 24;
export function upcomingExit(x, ahead = 200) {
  return EXITS.find(t => x >= t.a-SLIP-ahead && x <= t.a-SLIP+46);
}
export function feeder(x) {
  for (const t of RAMPS) {
    const exit = t.from > t.to;
    const u = exit ? 1 + (x - t.a) / SLIP : 1 - (x - t.b) / SLIP;
    if (u >= 0 && u <= 1) return t;
  }
  return null;
}
export function slipOffset(x, t) {
  const u = t.from > t.to ? 1 + (x - t.a) / SLIP : 1 - (x - t.b) / SLIP;
  return SLIP_WIDTH * u * u;
}

// Eased arcs replace square intersections. Opposing bends cancel over one
// circuit so the endless road never curls back over an earlier stretch.
const ARCS = [
  [360, 1180, -0.63], [1190, 1740, 0.32], [1900, 2380, 0.21],
  [2400, 3080, 0.56], [3220, 3760, -0.48], [3890, 4480, 0.42],
  [4940, 5720, -0.40],
];
export function curvature(x) {
  for (const [a, b, angle] of ARCS) {
    if (x < a) break;
    if (x < b) return angle * (1 - Math.cos(2 * Math.PI * (x - a) / (b - a))) / (b - a);
  }
  return 0;
}
