// Step 2 of bake.py: node pack.mjs RAW. Turns the survey into art/horizon.bin.gz (read by js/horizon/survey.js) and says which models
// need pictures. The ground counts as taken where a road or a district has put something, with a little air around it. The new districts
// (static lazy = true) also keep the gaps in what they built, and the strip along the road as deep as they dressed it, 90 m at most:
// a beach or a square is meant to be empty.
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { City } from '../../js/city.js';
import { MAPS } from '../../js/maps.js';
import { coastAt, marshAt } from '../../js/land.js';
import { TREES } from '../../js/horizon/models.js';

const RAW = process.argv[2], ART = new URL('../', import.meta.url), NX = 2784, NZ = 5632, X0 = -4500, Z0 = -7400, CELL = 4, SIZE = NX * NZ;
const { items, fixed } = JSON.parse(readFileSync(RAW + '/items.json')), [road, old, fresh] = ['road', 'old', 'new'].map((k) => readFileSync(`${RAW}/ground-${k}.raw`));
const city = new City(1729, MAPS.keys), at = {}, cellOf = (x, z) => { const i = Math.floor((x - X0) / CELL), j = Math.floor((z - Z0) / CELL); return i < 1 || j < 1 || i >= NX - 1 || j >= NZ - 1 ? 0 : j * NX + i; };
const LINKS = city.roads.filter((r) => ['lauderdale', 'i95n', 'i95s', 'a1an', 'a1as'].includes(r.id));

// ---- the ground that is taken
/** Grow (or, for `on` = 0, shrink) a map by r cells. */
const grow = (a, r, on = 1) => {
  for (const [step, line, lines, long] of [[1, NX, NZ, NX], [NX, 1, NX, NZ]]) { const out = new Uint8Array(SIZE).fill(1 - on); for (let l = 0; l < lines; l++) { let last = -1e9; for (let i = 0; i < long; i++) { const k = l * line + i * step; if (a[k] === on) last = i; if (i - last <= r) out[k] = on; } last = 1e9; for (let i = long - 1; i >= 0; i--) { const k = l * line + i * step; if (a[k] === on) last = i; if (last - i <= r) out[k] = on; } } a = out; }
  return a;
};
const base = new Uint8Array(SIZE), mine = new Uint8Array(SIZE); for (let k = 0; k < SIZE; k++) { base[k] = road[k] || old[k] ? 1 : 0; mine[k] = fresh[k] ? 1 : 0; }
const own = grow(grow(mine, 5), 5, 0); // no gaps of less than 40 m between what a new district built
let strips = 0;
for (const r of LINKS) for (const side of [-1, 1]) {
  const N = Math.floor(r.len / 4), depth = new Float32Array(N);
  for (let i = 0; i < N; i++) for (let s = i * 4, w = r.wallAt(s, side), d = w + 3; d < w + 90; d += 3) { r.toWorld(s, side * d, at); if (mine[cellOf(at.x, at.z)]) depth[i] = d - w; }
  for (let i = 0; i < N; i++) { let deep = 0; for (let q = -10; q <= 10; q++) deep = Math.max(deep, depth[Math.max(0, Math.min(N - 1, i + q))]); if (deep < 8) continue; const s = i * 4, w = r.wallAt(s, side); for (let d = w; d < w + Math.min(93, deep + 5); d += 3) { r.toWorld(s, side * d, at); const k = cellOf(at.x, at.z); if (!own[k]) { own[k] = 2; strips++; } } }
}
const all = new Uint8Array(SIZE); for (let k = 0; k < SIZE; k++) all[k] = base[k] || own[k] ? 1 : 0;
const O = new Uint8Array(all); for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) { const k = j * NX + i; if (!all[k] && (all[k - 1] || all[k + 1] || all[k - NX] || all[k + NX])) O[k] = 1; } // one cell of air round everything
const bits = Buffer.alloc(SIZE / 8), green = Buffer.alloc(SIZE / 8); for (let k = 0; k < SIZE; k++) if (O[k]) bits[k >> 3] |= 1 << (k & 7);

// ---- the green between a road and its ramp: only roadside grass, so trees and flowers may grow there
const busy = new Uint8Array(SIZE); for (const it of items) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) busy[cellOf(it[1] + a * 4, it[3] + b * 4)] = 1;
const roadAt = (x, z, not) => { let hit = 0; city.around(x, z, 70, (r, s) => { if (hit === 2) return; const d = Math.hypot(r.xs[s] - x, r.zs[s] - z); if (d < Math.max(r.wallAt(s, 1), r.wallAt(s, -1)) + 7) hit = r === not || (r.loop && not.loop) ? 1 : 2; }); return hit; };
let lawns = 0;
for (const r of city.roads) for (let s = 0; s < r.len; s += 3) {
  if (r.isDeck(s)) continue;
  for (const side of [-1, 1]) {
    const walk = []; let end = 0; for (let d = r.wallAt(s, side) + 7; d < 120; d += 3) { r.toWorld(s, side * d, at); const h = roadAt(at.x, at.z, r); if (h === 2) { end = 1; break; } if (!h) walk.push([at.x, at.z]); }
    if (end) for (const [x, z] of walk) { const k = cellOf(x, z); if (busy[k] || own[k] || Math.max(road[k], old[k]) > 19 || coastAt(x, z) < 14 || marshAt(x, z) > 0.05) continue; if (!((green[k >> 3] >> (k & 7)) & 1)) { green[k >> 3] |= 1 << (k & 7); lawns++; } }
  }
}

// ---- what can be seen from afar
const dim = {}, files = new Set(items.map((i) => i[0].split('/')[0])); for (const f of files) { const b = gunzipSync(readFileSync(new URL(`city-${f}.bin.gz`, ART))), n = b.readUInt32LE(0); for (const m of JSON.parse(b.subarray(4, 4 + n)).mesh) if (!dim[f + '/' + m.name] || m.level === 0) dim[f + '/' + m.name] = m; }
const TREE = new Set(TREES), SKIP = /lamp_road|parked|bulbs|blade_box|pole$|line$|festoon|gator|heron|egret|person|boat_trailer|shed$|swing|hoop$|track|column|jack_sign|tree_sign|ranch_fence|gatewall|lilies/, OLD = new Set(['beach', 'downtown', 'west', 'keys', 'street']);
const keep = [], n = {}, spot = (i) => `${i[0]} ${Math.round(i[1])} ${Math.round(i[3])}`, always = new Set(items.filter((i) => i[9] < 0).map(spot));
for (const it of items) {
  if (it[9] >= 0 && always.has(spot(it))) continue; // a tower that belongs to its stretch of road only while that is there
  const [name, x, , z, , , sy, , , key, , reach] = it, [f, k] = name.split('/'), d = dim[name]; if (!d) continue;
  if (f === 'plants') { if (!TREE.has(k)) continue; const h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1; if ((k === 'sea_grape' || k === 'mangrove') && h > 0.45) continue; if (k === 'pine' && h > 0.7) continue; } else {
    const w = d.hi[0] - d.lo[0], l = d.hi[2] - d.lo[2], h = d.hi[1]; if (SKIP.test(k)) continue; if (!(h > 3.2 && Math.max(w, l) > 4.5) && h < 9) continue;
    // the new districts are never replaced by their pictures nearer than 860 m, and what they keep standing not nearer than 2800 m
    if (!OLD.has(f) && !(key < 0 ? (h > 8 && h * Math.max(w, l) > 160) || (h > 5 && Math.max(w, l) > 45) : (h > 4 && Math.max(w, l) > 10) || (h > 12 && Math.min(w, l) > 3))) continue;
  }
  if (key < 0) { const h = (d.hi[1] - Math.max(0, d.lo[1])) * sy; if (f === 'plants' || (fixed[-1 - key] === 'downtown' && h < 14) || reach < 500) continue; } // what draws itself for kilometres
  else if (f === 'downtown' && fixed.length) continue; // the towers of downtown are all at fixed places
  keep.push(it); n[name] = (n[name] || 0) + 1;
}
const kinds = [...new Set(keep.map((i) => i[0]))].sort(), place = new Map(kinds.map((k, i) => [k, i])), N = keep.length, A = Buffer.alloc(N * 15), cl = (v) => Math.max(0, Math.min(255, Math.round(v)));
const order = (a) => (a[9] < 0 ? 1e9 - a[9] : a[9]); keep.sort((a, b) => order(a) - order(b) || (a[11] || 0) - (b[11] || 0) || place.get(a[0]) - place.get(b[0]));
keep.forEach(([name, x, y, z, ry, sx, sy, sz, t], i) => {
  const k = place.get(name), X = Math.round(x * 4) & 65535, Z = Math.round((z - Z0) * 4), Y = Math.max(0, Math.round((y + 8) * 10)), c = t || [1, 1, 1];
  [k & 255, k >> 8, X & 255, X >> 8, Z & 255, (Z >> 8) & 255, Z >> 16, Y & 255, Y >> 8, cl((((ry / (2 * Math.PI)) % 1) + 1) % 1 * 256) & 255, cl(((sx + sz) / 2) * 50), cl(sy * 50), ...c.map((v) => cl(Math.sqrt(v) * 255))].forEach((v, q) => { A[q * N + i] = v; });
});
const runs = []; keep.forEach((it, i) => { const last = runs.at(-1); if (last && last[0] === it[9] && (it[9] >= 0 || last[2] === it[11])) return; runs.push(it[9] < 0 ? [it[9], i, it[11]] : [it[9], i]); });
const head = Buffer.from(JSON.stringify({ v: 2, kinds, count: N, runs, fixed, grid: { nx: NX, nz: NZ, x0: X0, z0: Z0, cell: CELL } })), L = Buffer.alloc(4); L.writeUInt32LE(head.length);
const z = gzipSync(Buffer.concat([L, head, bits, green, A]), { level: 9 }); writeFileSync(new URL('horizon.bin.gz', ART), z);
// which of them are only ever seen from beyond a kilometre: a coarser picture will do
const near = new Set(keep.filter((i) => i[9] >= 0).map((i) => i[0])); writeFileSync(RAW + '/kinds.json', JSON.stringify(kinds.map((k) => [k, near.has(k) ? (OLD.has(k.split('/')[0]) || k.startsWith('plants') ? 1 : 0.5) : 0.4])));
console.log(`kept ${N} of ${items.length}, ${kinds.length} kinds, ${runs.length} runs, ${strips} cells of strips, ${lawns} of green, file ${z.length}`);
console.log(Object.entries(n).filter(([k]) => !OLD.has(k.split('/')[0]) && !k.startsWith('plants')).sort((a, b) => b[1] - a[1]).map((e) => e.join(' ')).join(', '));
