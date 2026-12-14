// A second drivable ribbon over Biscayne Bay. The local lateral coordinate
// is relative to the upper centre line, just like d on the main road.
import { LANE_W, SHOULDER, SKY, skyDistance } from './miami.js';
import { smooth } from './util.js';

const span = x => smooth(112,184,skyDistance(x));
export const skyWidth = x => LANE_W*(1+span(x))/2;
export const skyLift = x => SKY.rise*smooth(SKY.fork,204,skyDistance(x));

export class Skyway {
  constructor(base) { this.base=base; }
  station(s) { return this.base.station(s); }
  halfAt(s) { return skyWidth(this.station(s)); }
  wallAt(s) { return this.halfAt(s)+SHOULDER; }
  lanesAt(s) { return span(this.station(s))>=1 ? 2 : 1; }
  offset(s) {
    const x=this.station(s);
    const outside=this.base.halfAt(s)-LANE_W/2;
    return outside + 23*smooth(0,156,skyDistance(x)) + 1.5*smooth(156,296,skyDistance(x));
  }
  // Plan-view derivative accounts for the shorter inside of a bend.
  heading(s) {
    const forward=1+this.offset(s)*this.base.kappa(s);
    return -Math.atan2(this.offset(s+0.5)-this.offset(s-0.5),forward);
  }
  kappa(s) { return this.base.kappa(s) + (this.heading(s+2)-this.heading(s-2))/4; }
  grade(s) {
    return this.base.grade(s)+skyLift(this.station(s+0.5))-skyLift(this.station(s-0.5));
  }
  center(s,out) { return this.toWorld(s,0,out); }
  toWorld(s,d,out={}) {
    this.base.toWorld(s,this.offset(s)+d,out);
    out.y+=skyLift(this.station(s));
    out.h+=this.heading(s);
    return out;
  }
  // At the relief lanes both roads are level. Everywhere above grade the
  // upper deck is far enough to the right to identify a remote driver's road.
  contains(s,d) {
    return skyDistance(this.station(s))>=0 && d>this.base.wallAt(s) &&
      Math.abs(d-this.offset(s))<this.wallAt(s)+0.6;
  }
}
