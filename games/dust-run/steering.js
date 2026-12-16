import {sample,split} from './world/course.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export function angleError(s,heading){
  const delta=(heading??0)-sample(s).yaw;
  return Math.atan2(Math.sin(delta),Math.cos(delta));
}

// Steering sets a compass bearing. Releasing the reins locks that bearing.
// Resolve the velocity into travel along the road and motion across the road.
// The inside of a bend covers less ground per metre of centreline progress.
export function ride(r,b,input,dt){
  const p=r.stage.sample(b.s);
  const steer=clamp(input.steer||0,-1,1);
  b.heading??=p.yaw;
  const agility=(r.mount?.turn??10)/10;
  const rate=(1.32-.011*Math.min(42,b.speed))*agility*(b.air>0?.78:1);
  const roll=steer*(b.stun>0?.6:1);
  b.lean+=((roll||0)-b.lean)*(1-Math.exp(-12*dt));
  if(steer){
    const delta=-roll*rate*dt;
    // At full lock the horse can still move ahead. Always allow countersteer,
    // even when the road has turned away from a previously held bearing.
    if((b.heading-p.yaw)*Math.sign(delta)<1.14)b.heading=clamp(b.heading+delta,-1.68,1.68);
  }
  const angle=b.heading-p.yaw;
  // At the rail the rider must point back onto the trail. Turning works even
  // while stopped, and the camera hint tells the player which rein to pull.
  const outward=-Math.sin(angle)*Math.sign(b.lane);
  b.blocked=Math.abs(b.lane)>=p.width-.77 && outward>(b.blocked?0:.055);
  if(b.blocked){
    b.speed=0;
    b.side=0;
    b.offRoad=true;
    b.penalty=.5;
    return;
  }
  const scale=clamp(1+b.lane*p.curvature,.76,1.32);
  const forward=Math.max(.31,Math.cos(angle))*b.speed/scale;
  b.s+=forward*dt;
  const {width}=r.stage.sample(b.s);
  const edge=width-.76;
  const across=-Math.sin(angle)*b.speed;
  const lane=clamp(b.lane+across*dt,-edge,edge);
  b.side=(lane-b.lane)/dt;
  b.lane=lane;
  const distance=edge-Math.abs(lane);
  b.offRoad=distance<1.55;
  b.penalty=1-.5*clamp(1-distance/1.55,0,1);
}

// Aim through the bend; preserve the rider's choice of route at a fork.
export function turnHint(r){
  const {p:b,stage}=r;
  if(b.blocked)return b.lane>0?'Left':'Right';
  const here=stage.sample(b.s,b.lane);
  const look=clamp(b.speed*1.34,29,57), f=split(b.s), next=split(b.s+look);
  const fast=f&&Math.abs(b.lane-f.center)<7.5;
  const lane=fast&&next?next.center:0;
  const target=stage.sample(b.s+look,lane);
  const yaw=Math.atan2(here.x-target.x,here.z-target.z);
  const error=(b.heading??here.yaw)-yaw;
  if(Math.abs(error)<(b.offRoad?.065:.125))return '';
  return error>0?'Right':'Left';
}
