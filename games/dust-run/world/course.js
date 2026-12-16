export const LENGTH=4400;
export const checkpoints=[912,2060,3580];
export const bridgeStart=3060, bridgeEnd=3280;
export const forks=[
  {start:1080,end:1430,side:1},
  {start:2220,end:2610,side:-1}
];

export function smooth(a,b,x){
  const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
  return t*t*(3-2*t);
}

// Bearings at surveyed distances. Integrating the bearing keeps the speed along
// the centre line constant even as the road winds almost perpendicular to -Z.
const bearings=[
  [0,0],[94,0],[192,-.38],[308,.34],[424,-.52],[536,-1.01],[676,.67],
  [760,.86],[850,-.06],[976,-.06],[1100,-.72],[1240,.21],[1380,-.53],
  [1510,-.94],[1660,.86],[1720,1.03],[1890,-.85],[1990,-.16],[2130,-.16],
  [2250,.77],[2410,-.26],[2580,.62],[2720,.98],[2880,-.73],[2940,-.78],
  [3040,.08],[3300,.08],[3420,-.9],[3520,-.19],[3640,-.19],[3750,.83],
  [3830,.91],[3980,-.78],[4050,-.84],[4190,.62],[4240,.62],[4320,0],[4600,0]
];
const grades=[
  [0,0],[338,0],[495,13],[635,38],[795,25],[852,28],[972,28],[1170,16],
  [1400,36],[1500,42],[1740,19],[1998,32],[2122,32],[2370,56],[2660,77],
  [2790,71],[3040,31],[3300,31],[3520,49],[3640,49],[3850,76],[4050,69],
  [4300,90],[4600,90]
];
const zones=[
  [0,'San Diego Beach'], [440,'Goldgrass Hills'], [1050,'Windmill Flats'],
  [1470,'Redrock Pass'], [2190,'Devil’s Cut'], [2650,'Coyote Pines'],
  [bridgeStart,'Trestle Bridge'], [bridgeEnd,'Mission Hill'], [4090,'Bell Plaza']
];

function interpolate(points,s){
  let i=1;
  while(i<points.length-1 && s>points[i][0])i++;
  const [a,v]=points[i-1],[b,w]=points[i];
  return v+(w-v)*smooth(a,b,s);
}
const path=[{x:0,z:0,yaw:0,y:0}];
for(let s=1;s<=LENGTH+560;s++){
  const p=path[s-1],a=interpolate(bearings,s-.5);
  path.push({x:p.x-Math.sin(a),z:p.z-Math.cos(a),yaw:interpolate(bearings,s),y:interpolate(grades,s)});
}

export function split(s){
  for(const f of forks){
    if(s<f.start||s>f.end)continue;
    const depth=smooth(0,90,Math.min(s-f.start,f.end-s));
    return {side:f.side,depth,center:f.side*(9+12*depth),half:5};
  }
  return null;
}

export function roadWidth(s){
  if(s<120)return 10.5+4.5*smooth(46,120,s);
  if(s>4130)return 15-5.5*smooth(4130,4330,s);
  if(s>=2970&&s<=3370)return 9+6*smooth(0,90,Math.max(bridgeStart-s,s-bridgeEnd));
  for(const c of checkpoints){
    if(Math.abs(s-c)<118)return 30-15*smooth(55,118,Math.abs(s-c));
  }
  return 15+13*(split(s)?.depth??0);
}

export function sample(s,lane=0){
  const i=Math.max(0,Math.min(path.length-2,Math.floor(s)));
  const a=path[i],b=path[i+1],t=s-i;
  const yaw=a.yaw+t*(b.yaw-a.yaw);
  let zone=0;
  while(zone<zones.length-1 && zones[zone+1][0]<=s)zone++;
  return {
    x:a.x+t*(b.x-a.x)+Math.cos(yaw)*lane,
    z:a.z+t*(b.z-a.z)-Math.sin(yaw)*lane,
    y:a.y+t*(b.y-a.y), yaw, curvature:b.yaw-a.yaw, pitch:Math.atan(b.y-a.y),
    width:roadWidth(s),zone:zones[zone][1]
  };
}

export function terrain(s,lane){
  const f=split(s);
  if(!f)return 1;
  if(Math.abs(lane-f.center)<=f.half)return 1.17;
  return lane*f.side>5 && lane*f.side<Math.abs(f.center)-f.half?.68:1;
}

export const obstacles=[
  [142,2.8,6,.82,'hay'], [228,-5,8,.81,'rock'], [316,0,16,.8,'log'],
  [401,6,10,1,'rock'], [493,-5,9,.93,'hay'], [596,4,12,.84,'log'],
  [702,-3,8,.95,'rock'], [788,0,19,.9,'log'], [1024,-4,10,.8,'hay'],
  [1125,15,9,.83,'hay'], [1214,21,10,.92,'log'], [1302,21,10,.88,'hay'],
  [1382,15.6,9,.93,'log'], [1470,1,15,.88,'rock'],
  [1557,-7,9,1.1,'rock'], [1651,4,12,.9,'rock'], [1766,0,21,.94,'log'],
  [1860,6,11,1,'rock'], [1946,-5,9,.8,'rock'], [2170,2,12,.9,'log'],
  [2265,-15,10,.92,'log'], [2344,-21,10,1,'log'], [2433,-21,10,1,'rock'],
  [2528,-20,10,1,'log'], [2601,-8.6,8,.86,'rock'],
  [2715,2,15,1,'rock'], [2817,-5,10,.9,'log'], [2926,4,9,1,'rock'],
  [3020,-2,10,.9,'log'], [3132,-3,10,.86,'log'], [3222,4,8,.91,'hay'],
  [3340,-2,11,1,'rock'], [3452,5,12,.94,'log'], [3702,-5,12,.9,'hay'],
  [3810,0,21,1,'log'], [3915,5,12,.88,'hay'], [4014,-6,10,.84,'log'],
  [4130,0,11,.8,'hay'], [4254,0,18,.95,'log']
].map(([s,lane,w,h,type])=>({s,lane,w,h,type}));
