// How other cars drive: the shared plan (traffic.js) and the local reactions to the player (drivers.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../js/city.js';
import { MAPS } from '../js/maps.js';
import { boxGap, CarSim } from '../js/physics.js';
import { CARS } from '../js/cars.js';
import { Traffic, KINDS, MOODS, POLICE, MOTO, laneKmh } from '../js/traffic.js';

const city = new City(119, MAPS.keys);
const cache = new Map(), at = (density) => cache.get(density) || (cache.set(density, new Traffic(city, density)), cache.get(density));
const turn = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
/** Gap between two cars in the world (metres; below 0 they overlap), with the game's own box test. */
const worldGap = (a, b) => boxGap(a.z, -a.x, a.hl, a.hw, a.h + a.yaw, b.z, -b.x, b.hl, b.hw, b.h + b.yaw);
/** Every car in the city at time t, placed in the world. */
function everyone(traffic, t, out = []) {
  let n = 0;
  for (const road of city.roads) n = traffic.fill(road, t, 0, road.len - 1e-6, out, n);
  for (let i = 0; i < n; i++) out[i].road.toWorld(out[i].s, out[i].d, out[i]);
  return out.slice(0, n);
}
/** The closest pair among cars, using a coarse grid. skip: pairs to leave out. */
function closest(cars, skip = () => false) {
  const grid = new Map(), cell = (x, z) => (Math.floor(x / 20) + 4096) * 8192 + Math.floor(z / 20) + 4096;
  let best = { gap: Infinity };
  for (const a of cars) {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of grid.get(cell(a.x + i * 20, a.z + j * 20)) || []) {
      if (Math.abs(a.y - b.y) > 3 || skip(a, b)) continue;
      const gap = worldGap(a, b);
      if (gap < best.gap) best = { gap, text: `${a.road.id} ${a.s.toFixed(1)}, ${a.d.toFixed(2)} ${KINDS[a.kind].id} / ${b.road.id} ${b.s.toFixed(1)}, ${b.d.toFixed(2)} ${KINDS[b.kind].id}` };
    }
    const k = cell(a.x, a.z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(a);
  }
  return best;
}

test('vehicle kinds keep their hitboxes and every density has a sensible amount of traffic', () => {
  assert.equal(KINDS[POLICE].id, 'police'); assert.equal(KINDS[MOTO].id, 'moto'); assert.ok(laneKmh(0) > laneKmh(3));
  assert.deepEqual(KINDS.map((k) => [k.id, k.hl, k.hw]).filter((k) => ['sedan', 'semi', 'moto'].includes(k[0])), [['sedan', 2.35, 0.89], ['moto', 1.1, 0.42], ['semi', 8.3, 1.28]]);
  let before = 0;
  for (const density of [0.4, 1, 1.5, 2.4]) {
    const t0 = performance.now(), traffic = new Traffic(city, density), ms = performance.now() - t0;
    assert.ok(ms < 150, `tables took ${ms} ms`);
    const cars = everyone(traffic, 800), ids = new Set(cars.map((c) => c.id));
    assert.equal(ids.size, cars.length, 'every car has its own id and is in one place');
    assert.ok(cars.length > before * 1.15); before = cars.length;
    for (const road of city.roads) assert.ok(cars.some((c) => c.road === road), `${road.id} is empty`);
  }
});

test('traffic is the same for everyone: any window, any instance, any order, any time', () => {
  const a = at(1.6), b = new Traffic(new City(119, MAPS.keys), 1.6), other = new Traffic(new City(120, MAPS.keys), 1.6);
  const fields = ['id', 'kind', 'color', 'variant', 's', 'd', 'v', 'yaw', 'roll', 'pitch', 'steer', 'lane', 'blink', 'braking'];
  b.fill(b.city.roads[2], 9999, 0, 500, []);
  for (const i of [0, 1, 4, 9]) {
    const road = city.roads[i], t = 5000 + i * 77.7, wide = [], narrow = [], L = road.loop ? road.len : 0;
    const n = a.fill(road, t, 0, road.len, wide), lookup = new Map(wide.slice(0, n).map((c) => [c.id, c]));
    // two laps on, and only part of the road
    const m = b.fill(b.city.roads[i], t, 2 * L + 300, 2 * L + 1100, narrow);
    assert.ok(m > 5);
    for (const c of narrow.slice(0, m)) {
      assert.ok(c.s >= 2 * L + 300 && c.s <= 2 * L + 1100);
      const w = lookup.get(c.id);
      for (const f of fields) assert.ok(Math.abs(c[f] - (f === 's' ? 2 * L : 0) - w[f]) < 1e-6, `${f} differs`);
    }
    assert.equal(m, wide.slice(0, n).filter((c) => c.s >= 300 && c.s <= 1100).length);
    const away = [], k = other.fill(other.city.roads[i], t, 0, road.len, away);
    assert.ok(k !== n || away.some((c, j) => Math.abs(c.s - wide[j].s) > 0.1), 'another seed is other traffic');
  }
  // appending
  const out = [], n = a.fill(city.roads[0], 50, 0, 900, out), m = a.fill(city.roads[1], 50, 0, 900, out, n);
  assert.ok(m > n && out[n - 1].road === city.roads[0] && out[n].road === city.roads[1]);
});

test('cars never jump: each one drives its whole circuit at the speed it shows, through every junction', () => {
  const traffic = at(1), dt = 0.05, q = {}, o = {}, w = {}, seen = new Set();
  for (const st of traffic.streams) {
    const c = st.cars.find(Boolean);
    let px, pz, ph, pv, pr;
    for (let t = 1000; t < 1000 + st.P + 1; t += dt) {
      st.plan(c, t, q); st.pose(c, q.p, q.v, q.a, t, o); o.road.toWorld(o.s, o.d, w);
      const h = w.h + o.yaw, name = `car ${c.id} at ${o.road.id} ${o.s.toFixed(0)}`;
      if (px !== undefined) {
        const went = Math.hypot(w.x - px, w.z - pz), v = (o.v + pv) / 2;
        assert.ok(Math.abs(went / dt / v - 1) < 0.09, `${name} moved ${went} at ${v} m/s`); // the inside of a bend is a little shorter
        assert.ok(Math.abs(turn(h - ph)) < 0.35 * dt + 0.012, `${name} snapped round`);
        assert.ok(Math.abs(turn(Math.atan2(w.x - px, w.z - pz) - ph - turn(h - ph) / 2)) < 0.03, `${name} slides sideways`);
        assert.ok(Math.abs((o.v - pv) / dt - o.accel) < 0.5 && Math.abs(o.accel) < 3.6, `${name} changes speed oddly`);
        if (o.road !== pr) seen.add(`${pr.id}>${o.road.id}`);
      }
      px = w.x; pz = w.z; ph = h; pv = o.v; pr = o.road;
      // between the kerbs, with the paint of its own lane or the next one under it
      const wide = c.hw * Math.cos(o.yaw) + c.hl * Math.abs(Math.sin(o.yaw));
      assert.ok(o.d + wide < o.road.wallAt(o.s, 1) - 0.4 && -o.d + wide < o.road.wallAt(o.s, -1) - 0.4, `${name} is in the wall`);
      assert.ok(o.d + c.hw < Math.max(o.road.edgeAt(o.s, 1), 0) + 0.05, `${name} is off the road`);
      assert.ok(Math.abs(o.roll) <= 0.29 && Math.abs(o.pitch) < 0.05 && o.braking >= 0 && o.braking <= 1);
    }
  }
  assert.equal(seen.size, 28, 'all fourteen links are entered and left');
});

test('no two cars ever overlap, on any road, in any merge, at any density', () => {
  for (const density of [0.4, 1, 1.5, 2.1, 2.4]) for (let i = 0; i < 9; i++) {
    const t = 300 + i * 211.7, { gap, text } = closest(everyone(at(density), t));
    assert.ok(gap > 0.3, `density ${density}, t ${t}: ${gap.toFixed(2)} m between ${text}`);
  }
});

test('indicators come on before exits, merges and lane changes', () => {
  const traffic = at(1), q = {}, o = {};
  let exits = 0, passes = 0, twitches = 0;
  for (const st of traffic.streams) for (const c of st.cars.filter(Boolean).slice(0, 6)) {
    let since = 0, side = 0, lane = null, road = null, moving = false;
    for (let t = 2000; t < 2160; t += 0.1) {
      st.plan(c, t, q); st.pose(c, q.p, q.v, q.a, t, o);
      since = o.signal === side ? since + 0.1 : 0; side = o.signal;
      const base = o.lanePlan + o.want, dir = lane === null || o.road !== road ? 0 : Math.abs(base - lane) > 0.02 ? Math.sign(base - lane) : 0;
      if (dir && !moving && t > 2003) {
        const asked = Math.abs(o.laneV) > 0.01; // the road's own change of lane, or a wish to pass?
        if (asked || !c.lazy) {
          const ok = side === dir && since >= 0.7;
          if (asked) { assert.ok(ok, `car ${c.id} moved ${dir} with signal ${side} for ${since.toFixed(1)} s at ${road.id} ${o.s.toFixed(0)}`); exits++; } else if (ok) passes++; else twitches++; // a driver who starts to move over and at once thinks better of it
        }
      }
      moving = dir !== 0; lane = base; road = o.road;
    }
  }
  assert.ok(exits > 60 && passes > 30 && twitches < 0.04 * passes, `${exits} exits and merges, ${passes} passes, ${twitches} without a signal`);
});

// ---------------------------------------------------------------- reactions

const dt = 1 / 60;
/**
 * Drive a scripted player through the traffic and check that no car jumps, brakes impossibly or overlaps another.
 * drive(p, t) changes p, and returns 'out' once the player has wrecked; look(traffic, t, p, cars) checks more.
 */
function play(density, p, seconds, drive, look, { t0 = 900, others = [], hitch = 0 } = {}) {
  const traffic = new Traffic(city, density), last = new Map();
  let slowest = 0, now = t0, out = 0;
  Object.assign(p, { yaw: 0, hl: 2.3, hw: 0.95, braking: false, ...p });
  for (let i = 0; i < seconds * 60; i++) {
    const t = i * dt, was = now;
    const step = hitch && i % hitch === 0 ? 0.2 : dt; // hitch: a slow frame online
    if (drive(p, t, traffic, step) === 'out') out += dt; else p.s += p.v * dt;
    now += step * Math.max(0, 1 - out / 1.6); // as main.js does after a wreck
    const views = [{ road: p.road, s0: p.s - 150, s1: p.s + 560 }];
    if (p.road.loop) for (const j of p.road.junctions) { const u = p.road.near(j.at - p.s); if (Math.abs(u) < 500) views.push(j.kind === 'exit' ? { road: j.ramp, s0: 0, s1: 300 } : { road: j.ramp, s0: j.ramp.len - 300, s1: j.ramp.len }); }
    const b = performance.now(); traffic.update({ t: now, dt, road: p.road, s: p.s, player: out ? null : p, others, views }); const ms = performance.now() - b;
    if (i > 60) slowest += ms;
    const cars = traffic.all.slice(0, traffic.count);
    for (const c of cars) {
      const q = last.get(c.id), name = `t ${t.toFixed(2)}: car ${c.id} (${KINDS[c.kind].id}, ${MOODS[c.c.mood].id}) at ${c.road.id} ${c.s.toFixed(1)}`;
      if (q && q.i === i - 1) {
        const went = Math.hypot(c.x - q.x, c.z - q.z);
        assert.ok(went < Math.max(Math.abs(c.v), Math.abs(q.v)) * Math.max(dt, now - was) * 1.09 + (out ? 0.3 : 0.06), `${name} teleported ${went.toFixed(2)} m`);
        if (!(c.bumpT > 0) && !out) assert.ok((c.v - q.v) / (now - was) > -13.8 && (c.v - q.v) / (now - was) < 4, `${name} changed speed by ${((c.v - q.v) / (now - was)).toFixed(1)} m/s²`);
      }
      last.set(c.id, { i, x: c.x, z: c.z, v: c.v });
    }
    if (i % 4 === 0) { const { gap, text } = closest(cars, (a, c) => !a.awake && !c.awake); assert.ok(gap > -0.02, `t ${t.toFixed(2)}: ${text} overlap by ${(-gap).toFixed(2)}`); }
    look?.(traffic, t, p, cars);
  }
  assert.ok(slowest / (seconds * 60 - 60) < 1, 'an update takes too long');
  return traffic;
}
const byId = city.byId;
/** A station near s where a lane is clear for `gap` metres each way. */
function clearSpot(density, road, lane, s, gap = 28, t0 = 900) {
  const out = [], traffic = at(density), d = road.laneCenter(lane);
  for (; gap > 10; gap -= 4) for (let x = s; x < s + 2500; x += 5) { const n = traffic.fill(road, t0, x - gap, x + gap, out); if (!out.slice(0, n).some((c) => Math.abs(c.d - d) < 2.6)) return x; }
  return s;
}

test('drivers brake for a car that stops, go round it, and never hit each other', () => {
  for (const density of [1, 2.4]) {
    const road = byId.downtown, p = { road, s: clearSpot(density, road, 1, 2900), d: road.laneCenter(1), v: 29 };
    let braked = 0, round = 0, hit = 0; const behind = new Set();
    play(density, p, 34, (q, t) => { q.braking = t > 2; if (t > 2) q.v = Math.max(0, q.v - 9 * dt); }, (traffic, t, q, cars) => {
      for (const c of cars) {
        if (c.road !== road) continue;
        if (Math.abs(c.s - q.s) < 14 && boxGap(q.s, q.d, q.hl, q.hw, 0, c.s, c.d, c.hl, c.hw, c.yaw) < -0.05) hit++;
        if (Math.abs(c.d - q.d) < 1.2 && c.s < q.s && q.s - c.s < 90) { behind.add(c.id); if (c.braking > 0.5) braked++; }
        else if (behind.has(c.id) && c.s > q.s + 6) { round++; behind.delete(c.id); }
      }
    });
    assert.equal(hit, 0, 'nobody ran into the stopped car');
    assert.ok(braked > 60 && round >= 2, `${braked} braking, ${round} went round`);
  }
});

test('after a scare every driver goes back to the shared plan', () => {
  const road = byId.west, p = { road, s: clearSpot(1, road, 1, 4000), d: road.laneCenter(1), v: 27 };
  let most = 0;
  const traffic = play(1, p, 75, (q, t) => { q.braking = t > 2 && t < 4; if (t > 2 && t < 4) q.v = Math.max(8, q.v - 10 * dt); else if (t > 7) { q.v = Math.min(27, q.v + 6 * dt); q.d += Math.max(-2 * dt, -road.L + 0.2 - q.d); } }, (T) => { most = Math.max(most, T.drivers.active.length); });
  assert.ok(most >= 1, 'someone reacted');
  const pure = [], n = traffic.fill(road, traffic.drivers.at, p.s - 150, p.s + 560, pure);
  let same = 0;
  for (const c of traffic.all.slice(0, traffic.count)) { const q = pure.slice(0, n).find((x) => x.id === c.id); if (q && !c.awake) { assert.ok(Math.abs(q.s - c.s) < 1e-6 && Math.abs(q.d - c.d) < 1e-6); same++; } }
  assert.ok(same >= traffic.count * 0.5, `${same} of ${traffic.count} are on plan again`);
});

test('drivers let you in when you cut across, and complain about it', () => {
  // cut in close ahead of cars in the next lane, slower than they are
  let noises = 0, eased = 0, tries = 0;
  for (let k = 0; k < 5; k++) {
    const road = byId.keys, t0 = 900 + k * 40, out = [], n = at(1).fill(road, t0, 8000, 9500, out), target = out.slice(0, n).find((c) => Math.abs(c.d - road.laneCenter(2)) < 0.5 && c.hl < 4);
    const p = { road, s: target.s + target.hl + 2.3 + 7, d: road.laneCenter(1), v: target.v };
    let v0 = target.v, low = 99;
    tries++;
    play(1, p, 8, (q, t) => { if (t > 0.5) q.d = Math.min(road.laneCenter(2), q.d + 3.2 * dt); q.yaw = q.d < road.laneCenter(2) - 0.01 && t > 0.5 ? -0.12 : 0; if (t > 1.5) q.v = Math.max(v0 - 6, q.v - 6 * dt); }, (T, t, q, cars) => {
      noises += T.events.filter((e) => e.type === 'honk' || e.type === 'flash').length;
      const c = cars.find((x) => x.id === target.id); if (c) low = Math.min(low, c.v);
    }, { t0 });
    if (low < v0 - 3) eased++;
  }
  assert.ok(eased >= tries - 1, `${eased} of ${tries} eased off`);
  assert.ok(noises >= 1, 'somebody honked or flashed');
});

test('a wreck stops the traffic round it, and nobody snaps back to plan', () => {
  for (const density of [1, 2.2]) {
    const road = byId.downtown, p = { road, s: clearSpot(density, road, 1, 5200), d: road.laneCenter(1), v: 40 };
    let moved = 0, last = null;
    play(density, p, 16, (q, t) => { if (t > 5 && t < 8) { q.braking = true; q.v = Math.max(12, q.v - 14 * dt); } if (t > 8) return 'out'; }, (traffic, t, q, cars) => {
      if (t > 8) assert.equal(traffic.nearCount, 0);
      if (t > 14) { for (const c of cars) { assert.ok(c.v < 0.5, `still doing ${c.v}`); const w = last?.get(c.id); if (w) moved = Math.max(moved, Math.hypot(c.x - w.x, c.z - w.z)); } last = new Map(cars.map((c) => [c.id, { x: c.x, z: c.z }])); }
    });
    assert.ok(last.size > 5 && moved < 0.03, `cars creep ${moved}`);
  }
});

test('other players are looked out for too, and a slow frame online does no harm', () => {
  const road = byId.keys, d = road.laneCenter(1), friend = { road, s: clearSpot(1.5, road, 1, 9000), d, v: 28, yaw: 0, hl: 2.3, hw: 0.97, braking: false }; // someone else, who stops in lane 1
  let braked = 0, through = 0;
  play(1.5, { road, s: friend.s - 60, d: -road.L + 0.6, v: 28, ghost: 1 }, 20, (q, t, _, step) => { friend.v = q.v = t < 2 ? 28 : Math.max(0, q.v - 9 * step); friend.s += friend.v * step; }, (traffic, t, q, cars) => {
    const s = friend.s;
    for (const c of cars) if (c.road === road && Math.abs(c.d - d) < 1.4) { if (c.s < s && c.s > s - 90 && c.braking > 0.5) braked++; if (boxGap(s, d, 2.3, 0.97, 0, c.s, c.d, c.hl, c.hw, c.yaw) < -0.05) through++; }
  }, { others: [friend], hitch: 90 });
  assert.ok(braked > 60 && through === 0, `${braked} braking, ${through} drove through`);
});

test('near misses stay possible: at 200 km/h nobody dodges before you are past', () => {
  for (const density of [1, 2]) {
    const road = byId.keys, p = { road, s: 7600, d: 0, v: 55.6, ghost: 1 }, start = new Map();
    let passes = 0;
    // ride the line between lanes 1 and 2 and watch how far each car moves aside
    play(density, p, 40, (q) => { q.d = road.laneCenter(1) + 1.875; }, (T, t, q) => {
      for (const c of T.near.slice(0, T.nearCount)) {
        const rel = c.s - q.s; if (c.road !== road) continue;
        if (rel < 60 && rel > 40) start.set(c.id, { d: c.d, want: c.want + c.lanePlan });
        if (rel < 1 && start.has(c.id)) {
          const a = start.get(c.id), side = Math.sign(a.d - q.d), dodge = (c.d - a.d) * side; start.delete(c.id);
          if (Math.abs(c.want + c.lanePlan - a.want) > 0.05) continue; // was changing lanes anyway
          passes++; assert.ok(dodge < 0.45, `car ${c.id} moved ${dodge.toFixed(2)} m out of the way`);
        }
      }
    });
    assert.ok(passes > 10, `${passes} passes`);
  }
});

test('the cars near you are in your own coordinates, also while you change roads', () => {
  const traffic = new Traffic(city, 2), rel = (road, s, d) => {
    traffic.update({ t: 1234, dt: 0, player: { road, s, d, v: 30, yaw: 0, hl: 2.3, hw: 0.95 }, views: [{ road, s0: s - 100, s1: s + 300 }] });
    return new Map(traffic.near.slice(0, traffic.nearCount).filter((c) => Math.abs(c.s - s) < 45).map((c) => [c.id, { s: c.s - s, d: c.d - d, yaw: c.yaw }]));
  };
  let shared = 0;
  for (const link of city.roads.filter((r) => !r.loop)) {
    for (const [a, b] of [[rel(link.from, link.fromAt - 1e-3, link.from.laneCenter(link.from.lanes)), rel(link, 1e-3, 0)], [rel(link, link.len - 1e-3, 0), rel(link.into, link.intoAt + 1e-3, link.into.laneCenter(link.into.lanes))]]) {
      for (const [id, x] of a) { const y = b.get(id); if (!y) continue; shared++; assert.ok(Math.abs(x.s - y.s) < 0.2 + Math.abs(x.s) * 0.03 + Math.abs(x.d) * 0.04 && Math.abs(x.d - y.d) < 0.1 + x.s * x.s * 0.0025 && Math.abs(turn(x.yaw - y.yaw)) < 0.04 + Math.abs(x.s) * 0.005, `${link.id}: car ${id} went from ${JSON.stringify(x)} to ${JSON.stringify(y)}`); }
    }
  }
  assert.ok(shared > 40);
});

test('menus: no player, and the skipped lanes stay empty', () => {
  const traffic = new Traffic(city, 1), road = byId.downtown;
  for (let t = 0; t < 20; t += 0.5) {
    traffic.update({ t: 600 + t, dt: 0.016, road, s: 420 + t * 28, skip: 0b0011 });
    assert.ok(traffic.count > 3 && traffic.nearCount === 0 && !traffic.events.length);
    for (const c of traffic.all.slice(0, traffic.count)) if (c.road === road) assert.ok(c.d > road.laneCenter(1) + 1.9);
  }
});

test('no car near you is ever without a place, and nothing can throw you off the map', () => {
  const traffic = new Traffic(city, 1.6), sim = new CarSim(CARS[0]); let r = 11, seen = 0;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, pick = (a) => a[Math.floor(rnd() * a.length)];
  for (let run = 0; run < 150; run++) { // land in the middle of traffic all over the city, also where roads meet and part
    const road = pick(city.roads), j = run % 2 && road.junctions?.length ? pick(road.junctions) : null, s = j ? Math.max(20, j.at - 200 + rnd() * 400) : rnd() * road.len, t = 400 + rnd() * 4000;
    sim.reset(s, road.laneCenter(Math.floor(rnd() * road.lanesAt(s)), s), 20 + rnd() * 50, road); sim.ghost = 0;
    for (let i = 0; i < 24; i++) {
      const dt = i % 7 === 3 ? 0 : 1 / 60;
      traffic.update({ t: t + i / 60, dt, road: sim.road, s: sim.s, player: sim, others: [], views: [] });
      for (let k = 0; k < traffic.nearCount; k++) { const c = traffic.near[k]; seen++; for (const f of ['s', 'd', 'v', 'yaw']) assert.ok(Number.isFinite(c[f]), `${f} of car ${c.id} near ${sim.road.id} ${sim.s.toFixed(0)} is ${c[f]}`); }
      sim.step(dt, { gas: true, brake: false, steer: 0, nitro: false }, sim.road, traffic.near, traffic.nearCount);
      assert.ok([sim.s, sim.d, sim.v, sim.yaw].every(Number.isFinite));
    }
  }
  assert.ok(seen > 5000);
  // and if a bad number ever does get in, it does no harm
  sim.reset(500, 0, 30, city.roads[0]); sim.ghost = 0;
  sim.step(1 / 60, { gas: true, brake: false, steer: 0, nitro: false }, sim.road, [{ s: NaN, d: NaN, v: 20, yaw: NaN, hl: 2.3, hw: 0.9 }], 1);
  assert.ok(Math.abs(sim.s - 500) < 5 && Number.isFinite(sim.d));
  assert.deepEqual(city.roads[0].worksIn(Infinity, Infinity), []); assert.deepEqual(city.roads[0].worksIn(NaN, NaN), []);
});
