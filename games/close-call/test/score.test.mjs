import test from 'node:test';
import assert from 'node:assert/strict';
import { Scorer, MAX_MULT, COMBO_TIME, onDivider, rateCut } from '../js/score.js';
import { Net } from '../js/net.js';
import { City, LANE_W } from '../js/city.js';
import { MAPS } from '../js/maps.js';

const city = new City(1, MAPS.keys), road = city.byId.beach;
const car = { road, s: 300, d: 0, v: 45, hw: 0.94, hl: 2.1, yaw: 0, nitro: 0, ghost: 0 };
function pass({ scorer = new Scorer(), gap = 0.2, d = 0.8, kmh = 180, cockpit = false,
  tandem = false, side = -1, id = 1, ghostAt = -1, path = [-5,-2,0,3,5,7], exit, trafficSpeed = 25 } = {}) {
  const ev = [], player = { ...car, v: kmh / 3.6 };
  const c = { id, s: 300, d: d + (car.hw + 0.95 + gap) * side, hw: 0.95, hl: 2.3, v: trafficSpeed };
  for (const [i, rel] of path.entries()) {
    player.d = rel >= 5 && exit != null ? exit : d;
    player.ghost = i === ghostAt ? 1 : 0;
    player.s = c.s + rel;
    scorer.update(1 / 60, player, [c], 1, ev, road, cockpit === true || (cockpit === 'late' && i > 1), tandem);
  }
  return { scorer, ev, player };
}

test('tight and fast passes earn both more points and more multiplier', () => {
  const wide = pass({gap:1.3}), close = pass(), fast = pass({kmh:270});
  assert.ok(wide.scorer.mult < close.scorer.mult && close.scorer.mult < fast.scorer.mult);
  assert.ok(wide.scorer.pending < close.scorer.pending && close.scorer.pending < fast.scorer.pending);
  assert.ok(close.player.nitro > wide.player.nitro);
  assert.equal(close.ev[0].tier, 0);
  assert.equal(wide.ev[0].tier, 2);
  assert.ok(Math.abs(close.ev[0].gap - 0.2) < 1e-6);
  assert.ok(rateCut(.349, 170).base - rateCut(.351, 170).base < 2);
});

test('only complete, clean, forward passes count, with no duplicate points', () => {
  for (const opts of [{kmh:79, trafficSpeed:10},{gap:1.51},{gap:-0.06},{trafficSpeed:51},
    {ghostAt:2},{ghostAt:5},{path:[5,3,0,-2,-4,-7]},{path:[0,2,4,6]},{path:[-4,2,3]},
    {d:3.9},{d:3.9,exit:3.7}]) {
    assert.equal(pass(opts).ev.length, 0, JSON.stringify(opts));
  }
  const {scorer} = pass({kmh:80,trafficSpeed:10});
  assert.equal(scorer.chain, 1);
  assert.equal(pass({scorer}).ev.length, 0);
  scorer.update(16, car, [], 0, [], road);
  assert.equal(scorer.passed.size, 0);
  assert.equal(pass({scorer}).ev.length, 1);
});

test('white lines follow the painted lane boundaries, including tapers', () => {
  for (const lanes of [1,1.2,1.6,2,2.5,3,3.8,4]) {
    const half = lanes * LANE_W / 2;
    assert.equal(onDivider(half, half, half), false);
    assert.equal(onDivider(half, half, -half), false);
    for (let j=1; j < lanes; j++) {
      const x = j*LANE_W - half;
      assert.equal(onDivider(half, half, x), half - x > 1.2);
      assert.equal(onDivider(half, half, x - 0.7), false);
    }
  }
  const line = pass({d:0.1}), late = pass({d:0.8,exit:0.1});
  assert.equal(line.ev[0].line, true);
  assert.equal(late.ev[0].line, false);
  assert.ok(line.scorer.mult > late.scorer.mult);
  assert.ok(line.scorer.pending > late.scorer.pending);
});

test('a full cockpit pass and a tandem each add 10% to the pass only', () => {
  const base = pass(), fpv = pass({cockpit:true}), both = pass({cockpit:true,tandem:true});
  assert.equal(fpv.scorer.mult, base.scorer.mult);
  assert.ok(Math.abs(fpv.scorer.pending - base.scorer.pending * 1.1) <= 1);
  assert.ok(Math.abs(both.scorer.pending - base.scorer.pending * 1.2) <= 1);
  assert.equal(pass({cockpit:'late'}).scorer.pending, base.scorer.pending);
});

test('a two-sided split pays once and cannot cross a crash, bank or long gap', () => {
  const {scorer} = pass();
  const {ev} = pass({scorer,id:2,side:1});
  assert.deepEqual(ev.map(e=>e.type), ['near','split']);
  assert.equal(pass({scorer,id:3}).ev.length, 1);
  scorer.lose([], 'crash');
  assert.equal(pass({scorer,id:4,side:1}).ev.length, 1);
  scorer.bank([]);
  assert.equal(pass({scorer,id:5}).ev.length, 1);
  scorer.update(.4, car, [], 0, [], road);
  assert.equal(pass({scorer,id:6,side:1}).ev.length, 1);
});

test('run score includes live points once, caps multiplier and banks cash only once', () => {
  const scorer = new Scorer(), events = [];
  for (let id = 1; id < 30; id++) pass({scorer,id,kmh:260,d:0.15});
  assert.equal(scorer.mult, MAX_MULT);
  assert.equal(scorer.chain, 29);
  assert.equal(scorer.run, 0);
  const total = scorer.total;
  scorer.cashMult = 1.25;
  for (let i=0; i<COMBO_TIME*60; i++) scorer.update(1/60, car, [], 0, events, road);
  scorer.bank(events);
  assert.equal(events.length, 1);
  assert.equal(events[0].cash, Math.floor(total / 10 * 1.25));
  assert.equal(scorer.total, total);
  assert.equal(scorer.run, total);
  assert.equal(scorer.bestCombo, total);
  assert.equal(scorer.mult, 1);
  pass({scorer, id:31});
  scorer.lose(events,'crash');
  assert.equal(events.at(-1).type, 'lost');
  assert.equal(scorer.total, total);
  assert.equal(scorer.pending, 0);
});

test('speed accrues only with an active pass and valid road position', () => {
  const scorer = new Scorer(), fast = {...car,v:70};
  scorer.update(2,fast,[],0,[],road);
  assert.equal(scorer.total, 0);
  scorer.bonus(60, 'CONE', 1, []);
  scorer.trap(150, []);
  scorer.update(1,fast,[],0,[],road);
  assert.equal(scorer.total, 150);
  pass({scorer});
  const initial = scorer.total;
  scorer.update(.5,{...fast,ghost:1},[],0,[],road);
  scorer.update(.5,{...fast,d:4},[],0,[],road);
  assert.equal(scorer.total, initial);
  scorer.update(.5,fast,[],0,[],road);
  assert.ok(scorer.total > initial);
  scorer.scrape();
  assert.equal(scorer.timer, 2);
});

test('tandem requires an active scoring peer at speed, on the road and nearby', () => {
  const net = new Net(''), p = {id:2};
  net.city = city;
  net.serverNow = () => 1000;
  net.addPlayer(p);
  const eligible = ({ts=900,s=309,d=1.8,v=39,pd=130,m=1.5}={}) => {
    net.players.get(p.id).snaps.length=0;
    net.handle({t:'snap',p:[[p.id,ts,s,d,0,v,0,0,pd,m]]});
    return net.inTandem(car);
  };
  assert.equal(eligible(), true);
  for (const bad of [{pd:0},{m:1},{ts:300},{s:330},{d:4},{v:15}]) assert.equal(eligible(bad), false);
  eligible();
  assert.equal(net.inTandem({...car,v:20}), false);
});

test('bank timing and fast driving points agree across frame rates', () => {
  const runs = [];
  for (const fps of [20, 30, 60, 120]) {
    const {scorer} = pass(), ev = [];
    const fast = {...car, v:65};
    for (let i=0; i<COMBO_TIME*fps; i++) scorer.update(1/fps,fast,[],0,ev,road);
    assert.equal(ev.length, 1);
    assert.equal(ev[0].type, 'bank');
    runs.push(scorer.run);
  }
  assert.equal(new Set(runs).size, 1);
});
