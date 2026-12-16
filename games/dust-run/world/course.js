export const LENGTH = 3000;

const points = [
  [-200,0,0], [100,0,0], [210,15,0], [324,2,.5], [435,35,5],
  [520,77,17], [648,42,27], [740,-12,20], [845,14,15], [973,78,30],
  [1060,86,32], [1150,40,21], [1290,91,19], [1360,96,23], [1455,41,22],
  [1530,24,25], [1665,-3,44], [1810,19,61], [1925,69,45], [2020,30,32],
  [2245,-60,32], [2340,-47,40], [2465,17,56], [2550,5,54], [2675,-61,55],
  [2780,-52,67], [2880,6,75], [2950,16,76], [3030,16,76], [3200,16,76]
];
const zones = [
  [0,'San Diego Beach'], [420,'Goldgrass Hills'], [1000,'Redrock Pass'],
  [1530,'Devil’s Cut'], [1810,'Coyote Canyon'], [2050,'Trestle Bridge'],
  [2220,'Mission Hill'], [2740,'Bell Plaza']
];

export function smooth(a,b,x) {
  let t = Math.min(1,Math.max(0,(x-a)/(b-a)));
  return t*t*(3-2*t);
}

function tangent(i,k){
  if (i<1 || i>=points.length-1) return 0;
  const a=points[i-1], b=points[i], c=points[i+1];
  if ((b[k]-a[k])*(c[k]-b[k])<=0) return 0;
  return (c[k]-a[k])/(c[0]-a[0]);
}

// Hermite curves keep the horse and the tracking camera on the same continuous grade.
function curve(i,k,t,h){
  const a=points[i][k], b=points[i+1][k];
  const u=tangent(i,k)*h, v=tangent(i+1,k)*h;
  const r=3*(b-a)-2*u-v, q=2*(a-b)+u+v;
  return [a+t*(u+t*(r+t*q)), (u+t*(2*r+t*3*q))/h];
}

export function sample(s,lane=0){
  let i=0;
  while (i<points.length-2 && points[i+1][0]<s) i++;
  const h=points[i+1][0]-points[i][0], t=(s-points[i][0])/h;
  const [x,dx]=curve(i,1,t,h), [y,dy]=curve(i,2,t,h);
  const yaw=-Math.atan(dx);
  const width=9+1.5*(1-smooth(50,150,s))-2*(smooth(2010,2050,s)-smooth(2220,2260,s));
  let zone=0;
  while (zone<zones.length-1 && zones[zone+1][0]<=s) zone++;
  return {x:x+Math.cos(yaw)*lane,y,z:-s-Math.sin(yaw)*lane,yaw,
    pitch:Math.atan(dy/Math.hypot(1,dx)),width,zone:zones[zone][1]};
}

export function terrain(s,lane){
  return s>=1530 && s<=1810 && lane < -3 ? 1.14 : 1;
}

export const obstacles = [
  [142, 2.8,5.8,.83,'hay'], [214,-4,5,.8,'rock'], [279,0,13,.8,'log'],
  [384,4.5,7,1,'rock'], [473,-5,7,.85,'hay'], [516,3,6,.9,'hay'],
  [610,0,17,.85,'log'], [735,-2,6,.8,'hay'], [811,4.2,7,1,'log'],
  [911,-2.4,12,.92,'log'], [997,4,6,.95,'rock'],
  [1105,-4,7,1.1,'rock'], [1167,1.5,8,.9,'rock'], [1270,0,17,.94,'log'],
  [1356,4,7,1,'rock'], [1422,-5,6,.8,'rock'],
  [1567,-6,6,.92,'log'], [1641,-6,6,1,'log'], [1713,-6,6,1,'rock'],
  [1780,-6,6,1,'log'], [1880,1,10,1,'rock'], [1943,-4,7,.9,'rock'],
  [2109,-2.5,9,.86,'log'], [2174,3,7,.91,'hay'],
  [2280,-1,8,1,'rock'], [2366,4,8,.94,'log'], [2442,-4,9,.9,'hay'],
  [2520,0,17,1,'log'], [2635,3,10,.88,'hay'], [2702,-4,8,.84,'log'],
  [2794,0,6,.8,'hay'], [2874,0,16,.95,'log']
].map(([s,lane,w,h,type])=>({s,lane,w,h,type}));
