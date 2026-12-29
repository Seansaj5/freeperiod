// The strings of fairy lights: do they hang like a rope, from the things that hold them, and clear of the traffic?
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

registerHooks({resolve(spec,ctx,next) {
  return spec==='three' ? {url:new URL('../../../lib/three.module.min.js',import.meta.url).href, shortCircuit:true} : next(spec,ctx);
}});
const THREE=await import('three');
const { Fairy, SETS, catenary }=await import('../js/fairy.js');

/** Just enough of Scenery to hang lights in. */
function stage(bloom=true) {
  const posts=[]; const ctx={graphics:{bloom,sceneryScale:1},hi:bloom,group:new THREE.Group(),pools:[],mat:m=>m,pool:()=>({add:(...a)=>posts.push(a)}),skin:null,disposed:true};
  return { fairy:new Fairy(ctx), posts, ctx };
}
/** Every bulb of a string: x, y, z of the glass, y worked out from how far it hangs under the straight line. */
const bulbs=e=>Array.from({length:e.B.length/12},(_,i)=>[e.B[i*12],e.B[i*12+1]-e.B[i*12+3],e.B[i*12+2]]);

test('a string is a catenary: it meets both ends and hangs as far as asked', () => {
  for (const [L,h,sag] of [[7,0,.55],[21,0,1.1],[16,2.4,.8],[9.6,-3,.62],[4,1.5,.05],[30,0,3]]) {
    const {a,x0}=catenary(L,h,sag), y=x=>a*(Math.cosh((x-x0)/a)-Math.cosh(x0/a));
    assert.ok(Number.isFinite(a)&&a>0&&Number.isFinite(x0),`${L} ${h} ${sag}`);
    assert.ok(Math.abs(y(L)-h)<1e-3,`far end of ${L} ${h} ${sag}: ${y(L)}`);
    // level strings hang by `sag` exactly; on a slope it is measured half way and comes out a little more
    const mid=h/2-y(L/2); assert.ok(mid>sag*.97&&mid<sag*1.25,`${L} ${h}: ${mid} for ${sag}`);
  }
});

test('the bulbs keep their distance, hang under the line and come in three shares', () => {
  const { fairy }=stage(); fairy.string('a',0,6,0,12,7,5,.6,'warm',0);
  const [e]=fairy.slots.get('a'), P=bulbs(e); assert.equal(e.N[0]+e.N[1]+e.N[2],P.length); assert.ok(Math.abs(e.N[2]-P.length/2)<=1);
  for (const [x,y] of P) { assert.ok(y<6+x/12+.001,'above the line'); assert.ok(y>5,'too low'); }
  P.sort((a,b)=>a[0]-b[0]); const gaps=P.slice(1).map((p,i)=>Math.hypot(p[0]-P[i][0],p[1]-P[i][1],p[2]-P[i][2]));
  assert.ok(Math.max(...gaps)<Math.min(...gaps)*1.1&&Math.min(...gaps)>.35,`${Math.min(...gaps)} to ${Math.max(...gaps)}`);
});

test('the strings over Calle Ocho leave more than a lorry room, even in the wind', () => {
  // as in kits/west-havana.js: tied 7.9 m up, 1.1 m of sag; the glass hangs 0.11 m lower still
  const { fairy }=stage(); fairy.string('a',0,7.9,0,24,7.9,16,1.1,'party',0,{wide:4,gap:.5});
  assert.ok(Math.min(...bulbs(fairy.slots.get('a')[0]).map(p=>p[1]))-.11>5.5);
});

test('every set is made of real numbers, over its own floor and above a head', () => {
  for (const [name,q] of Object.entries(SETS)) {
    const { fairy, posts }=stage(); fairy.set('a',name,0,0,0,0); const l=fairy.slots.get('a');
    assert.equal(l.length,q.at.length,name); assert.equal(posts.length,(q.posts||[]).length,name); let n=0;
    for (const e of l) { n+=e.B.length/12; assert.ok(e.B.every(Number.isFinite)&&e.C.every(Number.isFinite)&&e.P.every(Number.isFinite),name); for (const p of bulbs(e)) assert.ok(p[1]>q.floor+1.95,`${name}: a bulb ${(p[1]-q.floor).toFixed(2)} m over the floor`); }
    assert.ok(n>=8&&n<=420,`${name}: ${n} bulbs`);
  }
});

test('all of them are drawn at once, near ones whole and far ones thinned, and gone when the chunk goes', () => {
  const { fairy, ctx }=stage(); for (let i=0;i<20;i++) fairy.string(i,0,5,i*25,8,5,i*25,.4,'warm',0);
  assert.equal(ctx.group.children.length,3); const all=[...fairy.slots.values()].reduce((n,[e])=>n+e.B.length/12,0);
  fairy.update(new THREE.Vector3(0,2,0)); assert.ok(fairy.bulbs.n>0&&fairy.bulbs.n<all*.5,`${fairy.bulbs.n} of ${all}`); assert.ok(fairy.cables.n<=5);
  for (let i=0;i<20;i++) fairy.clear(i); fairy.update(new THREE.Vector3(0,2,0));
  assert.equal(fairy.bulbs.n+fairy.cables.n+fairy.pools.n,0); assert.ok(ctx.group.children.every(m=>!m.visible));
});
