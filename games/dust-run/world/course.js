export const LENGTH=9200;
export const CAMP={s:-45,lane:0,radius:2.7,spawn:-55,min:-60,max:-41,width:8,
  horse:{s:-48,lane:4.4,angle:2.05}};
export const checkpoints=[912,2060,3580,4910,6580,8050];
export const bridgeStart=3060, bridgeEnd=3280;
export const forks=[
  [232,628,-1,'Surf Run'],
  [1080,1430,1,'Mill Race'],
  [2220,2610,-1,'Devil’s Cut',true],
  [3870,4540,1,'Sunset Spur'],
  [5100,5700,-1,'Lost Mine',true],
  [5880,6380,1,'Pine Hollow'],
  [6860,7610,-1,'Ghost Gulch',true],
  [8260,8810,1,'Bell Run'],
].map(([start,end,side,name,secret=false],i)=>({start,end,side,name,secret,id:i*2+1}));

// A broken rock rack spills onto the main trail. A broken support closes the
// corresponding branch. IDs are also the bit positions in a room's race state.
export const targets=[
  [78,10],[740,-11],[1840,11],[2820,-11],[4720,11],[5780,-11],[6730,11],[7830,-11],
].flatMap(([s,lane],i)=>{
  const fork=forks[i];
  return [{id:2*i,s,lane,y:2.4,w:3,fork:null},
    {id:fork.id,s:fork.start+26,lane:fork.side*6.8,y:2.4,w:3,fork}];
});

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
  [3830,.91],[3980,-.78],[4050,-.84],[4190,.62],[4240,.62],[4320,0],
  [4420,-.33],[4600,.66],[4690,.85],[4830,.13],[4980,.13],[5100,-.73],
  [5320,.24],[5450,.76],[5670,-.39],[5790,-.97],[5940,.05],[6150,.77],
  [6350,-.62],[6410,-.73],[6510,-.05],[6660,-.05],[6820,.87],[6990,.07],
  [7180,-.83],[7270,-.86],[7480,.32],[7590,.88],[7800,-.84],[7980,0],
  [8130,0],[8280,-.61],[8430,-.01],[8570,.81],[8700,.63],[8910,-.91],
  [9010,-.78],[9110,0],[9550,0]
];
const grades=[
  [0,0],[338,0],[495,13],[635,38],[795,25],[852,28],[972,28],[1170,16],
  [1400,36],[1500,42],[1740,19],[1998,32],[2122,32],[2370,56],[2660,77],
  [2790,71],[3040,31],[3300,31],[3520,49],[3640,49],[3850,76],[4050,69],
  [4300,90],[4520,57],[4830,102],[4980,102],[5230,67],[5410,47],
  [5770,96],[6080,129],[6220,125],[6430,87],[6510,90],[6660,90],
  [6880,64],[7010,70],[7290,42],[7520,74],[7670,67],[7970,106],
  [8140,106],[8340,137],[8530,120],[8730,137],[8890,124],[9110,149],[9550,149]
];
const zones=[
  [0,'San Diego Beach'], [440,'Goldgrass Hills'], [1050,'Windmill Flats'],
  [1470,'Redrock Pass'], [2190,'Devil’s Cut'], [2650,'Coyote Pines'],
  [bridgeStart,'Trestle Bridge'], [bridgeEnd,'Mission Hill'], [4090,'Sunset Ridge'],
  [4550,'Copper Basin'], [5080,'Prospector Pass'], [5780,'Timberline'],
  [6390,'High Meadow'], [6760,'Dry River'], [7410,'Ghost Town'],
  [7840,'Sagebrush Flats'], [8230,'Las Palmas'], [8890,'Bell Plaza']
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

export function split(s,broken=0){
  for(const f of forks){
    if(s<f.start||s>f.end)continue;
    const depth=smooth(0,110,Math.min(s-f.start,f.end-s));
    return {...f,depth,center:f.side*(9+20*depth),half:6,closed:!!(broken & (1<<f.id))};
  }
  return null;
}

// The island grows from a point between the two lines and tapers back to
// nothing at the merge. Closing an entrance never strands anyone past it.
export function routeLane(s,lane,broken=0){
  const f=split(s,broken);
  if(!f)return lane;
  const d=f.side*lane;
  if(d<0)return f.side*Math.max(-14.24,d);
  const inner=Math.abs(f.center)-f.half+.45;
  const approach=s-f.start;
  // Ease incoming riders around the fallen gate. A player already past the
  // crossbar on the fast line may carry on when a rival breaks it behind them.
  if(f.closed&&approach<=54&&(approach<=28||d<=10)){
    const limit=5.1+9.14*(1-smooth(0,23,approach))+3.9*smooth(29,51,approach);
    return f.side*Math.min(limit,d);
  }
  if(d>9&&d<inner)return f.side*(d<(9+inner)/2?9:inner);
  return lane;
}

export function roadWidth(s){
  if(s<120)return 10.5+4.5*smooth(46,120,s);
  if(s>8930)return 15-5.5*smooth(8930,9130,s);
  if(s>=2970&&s<=3370)return 9+6*smooth(0,90,Math.max(bridgeStart-s,s-bridgeEnd));
  for(const c of checkpoints){
    if(Math.abs(s-c)<118)return 30-15*smooth(55,118,Math.abs(s-c));
  }
  return 15+21*(split(s)?.depth??0);
}

export function edgeWidth(s,side){
  const f=split(s);
  return f&&side*f.side<0?15:roadWidth(s);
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

export function terrain(s,lane,broken=0){
  if(broken)for(const t of targets){
    if(t.fork||!(broken&(1<<t.id))||s<t.s-1||s>t.s+28)continue;
    const x=lane*Math.sign(t.lane);
    if(x>=-4&&x<=Math.abs(t.lane)+2)return .46;
  }
  const f=split(s,broken);
  if(!f)return 1;
  if(Math.abs(lane-f.center)<=f.half)return f.closed&&s-f.start<=28?.55:f.secret?1.31:1.19;
  return lane*f.side>7 && lane*f.side<Math.abs(f.center)-f.half?.68:1;
}

export const obstacles=[
  [142,2.8,6,.82,'hay'], [228,-5,8,.81,'rock'], [316,-26,11,.8,'log'],
  [401,6,10,1,'rock'], [493,-29,9,.93,'hay'], [596,4,12,.84,'log'],
  [702,-3,8,.95,'rock'], [788,0,19,.9,'log'], [1024,-4,10,.8,'hay'],
  [1125,16,9,.83,'hay'], [1214,29,10,.92,'log'], [1302,0,10,.88,'hay'],
  [1382,17.1,9,.93,'log'], [1470,1,15,.88,'rock'],
  [1557,-7,9,1.1,'rock'], [1651,4,12,.9,'rock'], [1766,0,21,.94,'log'],
  [1860,6,11,1,'rock'], [1946,-5,9,.8,'rock'], [2170,2,12,.9,'log'],
  [2265,-15,10,.92,'log'], [2344,-29,10,1,'log'], [2433,0,10,1,'rock'],
  [2528,-26,10,1,'log'], [2601,-9.2,8,.86,'rock'],
  [2715,2,15,1,'rock'], [2817,-5,10,.9,'log'], [2926,4,9,1,'rock'],
  [3020,-2,10,.9,'log'], [3132,-3,10,.86,'log'], [3222,4,8,.91,'hay'],
  [3340,-2,11,1,'rock'], [3452,5,12,.94,'log'], [3702,-5,12,.9,'hay'],
  [3810,0,21,1,'log'], [3915,16,11,.88,'hay'], [4014,-6,10,.84,'log'],
  [4130,29,11,.8,'hay'], [4254,0,18,.95,'log'],
  [4360,29,10,1,'hay'], [4466,1,12,.93,'log'], [4580,0,15,.9,'rock'],
  [4675,-3,8,.94,'log'], [4780,5,10,1,'rock'], [5020,3,12,1,'rock'],
  [5162,-21,10,.91,'log'], [5250,1,17,.83,'rock'], [5380,-29,10,1,'rock'],
  [5460,2,12,.91,'log'], [5570,-29,11,.85,'log'], [5660,5,9,.8,'rock'],
  [5750,-6,10,.84,'rock'], [5850,0,20,1.1,'log'], [5960,26,10,1,'log'],
  [6060,2,12,.85,'rock'], [6190,29,10,1,'log'], [6280,0,15,.97,'log'],
  [6370,-4,10,.9,'rock'], [6467,2,13,.94,'hay'], [6690,-4,12,.89,'hay'],
  [6800,0,16,1,'log'], [6910,-18,10,.8,'rock'], [7020,6,9,.8,'hay'],
  [7150,0,19,.84,'rock'], [7280,-29,11,.92,'log'], [7390,-2,12,1,'log'],
  [7500,-29,10,.9,'hay'], [7600,5,11,1,'rock'], [7710,0,15,.89,'log'],
  [7800,6,12,.85,'hay'], [7920,0,14,1,'log'], [8180,-5,10,.86,'hay'],
  [8310,18,11,.9,'hay'], [8420,-1,16,1,'log'], [8530,29,10,.94,'rock'],
  [8640,0,17,1,'hay'], [8760,18,10,1,'log'], [8890,5,11,.89,'rock'],
  [9000,0,12,.9,'log'], [9100,0,19,1,'hay']
].map(([s,lane,w,h,type])=>({s,lane,w,h,type}));
