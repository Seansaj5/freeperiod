// Neon Keys. Body coordinates in metres, t = 0 at the back. The price is a tuning reference only.
const black = 0x10121b, graphite = 0x272938, alloy = 0xe4e8ee;
const blade = (x, y, X, Y, w) => [[x,y], [X,Y], [X,Y+w], [x,y+w]];
const ticks = (n, x, y, gap, lean, h, w) => Array.from({length:n}, (_, i) => {
  const a = x + i * gap;
  return [[a,y], [a+w,y], [a+w+lean,y+h], [a+lean,y+h]];
});
const road = { pillar: black, sill: black, skirt: true, arch: 0.033, splitter: true, diffuser: true, lift: 0.072, chin: 0.055 };
export const CARS = [
  {
    id: 'mango', name: 'Mango RS', cls: 'Hot hatch', motor: '1.8 L turbo four', trait: 'Quickest turn-in',
    price: 24000, top: 248, accel: 10.3, brake: 21, grip: 1.43, color: 0xffc317,
    engine: { voice: 'i4', pitch: 1.14, turbo: true },
    body: {
      ...road, design: 'rally', L: 3.94, W: 1.82, clear: 0.135, wheel: 0.318, axle: [0.165,0.811],
      nose: 0.19, tail: 0.13, flare: [0.042,0.06], fender: [0.047,0.053], tumble: 0.032,
      top: [[0,0.88],[0.05,0.95],[0.28,0.92],[0.63,0.87],[0.86,0.805],[1,0.7]],
      cab: { r0:0.03, r1:0.158, f1:0.565, f0:0.765, h:1.442, w:0.8, gw:0.865, b:0.35, fast:0.22 },
      roofCol: black, roofSpoiler: true, grille: [0.43,0.23,0.52],
      lamps: { lens: [blade(0.355,0.515,0.792,0.574,0.113)], lit: [blade(0.39,0.588,0.775,0.635,0.018), ...ticks(3,0.5,0.572,0.078,0.008,0.041,0.05)] },
      tails: { lens: [blade(0.46,0.594,0.79,0.65,0.198)], lit: [blade(0.49,0.751,0.78,0.8,0.027), ...ticks(3,0.52,0.659,0.083,0.038,0.098,0.034)] },
      tlx:[0.46,0.79], tly:[0.61,0.83], plateY:0.505,
      rim:{spokes:8, size:0.707, sw:0.045, sweep:0.08, color:alloy, cap:black}, caliper:0xed2e35, exhaust:'center', exR:0.051, exY:0.259,
    },
  },
  {
    id:'cove',name:'Cove 92',cls:'Retro coupe',motor:'2.0 L turbo four',trait:'Light and agile',
    price:32500,top:281,accel:11.1,brake:22.5,grip:1.39,color:0xff4676,
    engine:{voice:'i4',pitch:1.27,turbo:true},
    body:{
      ...road,design:'wedge',L:4.32,W:1.829,clear:0.113,wheel:0.316,axle:[0.181,0.787],
      nose:0.183,tail:0.103,flare:[0.059,0.067],fender:[0.052,0.06],tumble:0.028,
      top:[[0,0.822],[0.118,0.878],[0.304,0.866],[0.608,0.797],[0.803,0.714],[1,0.538]],
      cab:{r0:0.101,r1:0.336,f1:0.526,f0:0.724,h:1.274,w:0.709,gw:0.858,b:0.381,fast:0.16},
      grille:[0.39,0.188,0.444],tly:[0.544,0.799],tlx:[0.397,0.803],plateY:0.44,
      rim:{spokes:14,size:0.676,sweep:0.28,color:0xcac9bf,cap:black},caliper:0xe83044,exhaust:'dual',exR:0.053,exY:0.224,
    },
  },
  {
    id:'marlin', name:'Marlin S6', cls:'Street coupe', motor:'3.2 L turbo six', trait:'Balanced grip',
    price:42000, top:302, accel:11.4, brake:24, grip:1.27, color:0x12d2c5,
    engine:{voice:'i6', pitch:1.07, turbo:true},
    body:{
      ...road, design:'six', L:4.48, W:1.94, clear:0.102, wheel:0.345, axle:[0.19,0.79],
      nose:0.205, noseLen:0.136, tail:0.13, tailLen:0.08, flare:[0.058,0.095], fender:[0.093,0.064], hoodCrown:0.018,
      top:[[0,0.821],[0.056,0.884],[0.2,0.87],[0.51,0.809],[0.736,0.751],[0.905,0.68],[1,0.572]],
      cab:{r0:0.12,r1:0.362,f1:0.533,f0:0.681,h:1.306,w:0.691,gw:0.82,fast:0.36},
      wing:{h:0.155,t:0.061,w:0.822,chord:0.217,color:graphite,light:true},
      grille:[0.362,0.182,0.382],
      lamps:{lens:[blade(0.331,0.406,0.798,0.491,0.102)], lit:[blade(0.353,0.477,0.784,0.561,0.018),blade(0.418,0.436,0.535,0.457,0.032),blade(0.598,0.474,0.736,0.5,0.03)]},
      roundTails:{xs:[0.482,0.718],y:0.666,r:0.082}, tlx:[0.363,0.848], tly:[0.557,0.772],plateY:0.444,
      rim:{spokes:5, fork:0.17, size:0.746, color:alloy, cap:0x222932}, caliper:0xf94a1c, exhaust:'dual', exR:0.063,exY:0.242,
    },
  },
  {
    id:'barracuda', name:'Barracuda 8', cls:'Muscle', motor:'6.4 L V8', trait:'Strong launch',
    price:51000, top:319, accel:13.8, brake:22.5, grip:1.05, color:0xe42041,
    engine:{voice:'v8',pitch:0.81},
    body:{
      ...road, design:'eight', L:4.872,W:1.992,clear:0.125,wheel:0.358,axle:[0.188,0.799],
      nose:0.092,tail:0.081,noseLen:0.08,tailLen:0.069,flare:[0.033,0.069],fender:[0.059,0.093],tumble:0.017,
      top:[[0,0.91],[0.073,0.966],[0.238,0.894],[0.45,0.872],[0.732,0.866],[0.955,0.811],[1,0.758]],
      cab:{r0:0.107,r1:0.323,f1:0.497,f0:0.644,h:1.359,w:0.69,gw:0.803,fast:0.33},
      grille:[0.46,0.231,0.414], ducktail:0.069, vents:[0.722,0.439],
      lamps:{lens:[blade(0.456,0.49,0.867,0.51,0.165)],lit:[blade(0.49,0.609,0.847,0.629,0.027),blade(0.547,0.534,0.813,0.55,0.038)]},
      tails:{lens:[blade(0,0.551,0.888,0.6,0.224)],lit:[...ticks(3,0.425,0.617,0.143,0.047,0.149,0.072)]},
      tlx:[0.42,0.866],tly:[0.56,0.8],plateY:0.438,
      rim:{spokes:5,sw:0.085,size:0.69,deep:true,color:0x61636e,cap:alloy},caliper:0xd42128,exhaust:'quad',exR:0.05,exY:0.264,
    },
  },
  {
    id:'current', name:'Current GT', cls:'Sport wagon', motor:'Dual motor EV', trait:'Instant torque',
    price:67000,top:288,accel:15.1,brake:26.3,grip:1.17,color:0xf2efff,
    engine:{voice:'ev',pitch:1},
    body:{
      ...road,design:'arc', L:4.812,W:1.971,clear:0.134,wheel:0.362,axle:[0.172,0.814],
      nose:0.237,tail:0.176,flare:[0.037,0.069],fender:[0.074,0.075],crown:0.048,
      top:[[0,0.854],[0.095,0.946],[0.323,0.912],[0.71,0.815],[0.868,0.746],[1,0.599]],
      cab:{r0:0.034,r1:0.209,f1:0.552,f0:0.764,h:1.408,w:0.763,gw:0.847,b:0.423,fast:0.3},
      roofCol:0x1a2433,roofSpoiler:true,beltChrome:true,grille:false,
      lamps:{lens:[blade(0,0.467,0.812,0.496,0.082)],lit:[blade(0,0.52,0.773,0.548,0.013),...ticks(5,0.399,0.499,0.075,0.022,0.025,0.05)]},
      tails:{lens:[blade(0,0.644,0.88,0.676,0.136)],lit:[blade(0,0.737,0.849,0.772,0.017),blade(0.372,0.686,0.849,0.739,0.014), ...ticks(6,0.51,0.716,0.05,-0.012,0.034,0.017)]},
      tly:[0.65,0.8],tlx:[0.476,0.854],plateY:0.485,
      rim:{spokes:10,sw:0.052,sweep:0.24,size:0.758,color:0xadb4ca,cap:black},caliper:0x07f0db,exhaust:'none',
    },
  },
  {
    id:'atlas',name:'Atlas XR',cls:'Sport SUV',motor:'4.4 L turbo V8',trait:'Stable at speed',
    price:81000,top:313,accel:12.6,brake:25,grip:1.115,color:0x507af7,
    engine:{voice:'v8',pitch:0.91,turbo:true},
    body:{
      ...road,design:'utility',L:4.918,W:2.011,clear:0.194,wheel:0.397,axle:[0.19,0.805],
      nose:0.148,tail:0.102,flare:[0.078,0.071],fender:[0.041,0.051],tumble:0.027,
      top:[[0,1.061],[0.111,1.118],[0.371,1.07],[0.692,1.033],[0.924,0.979],[1,0.918]],
      cab:{r0:0.036,r1:0.152,f1:0.579,f0:0.781,h:1.709,w:0.803,gw:0.899,b:0.428,fast:0.26},
      roofCol:black,roofSpoiler:true,beltChrome:true,grille:[0.41,0.273,0.71],
      tly:[0.676,0.962],tlx:[0.37,0.894],plateY:0.548,
      rim:{spokes:6,fork:0.183,size:0.693,color:0x5b6274,cap:black},caliper:0xffac2d,exhaust:'dual',exR:0.071,exY:0.316,
    },
  },
  {
    id:'solstice',name:'Solstice R',cls:'Mid-engine exotic',motor:'4.0 L twin turbo V8',trait:'Mid-engine balance',
    price:98000,top:367,accel:13.3,brake:29.5,grip:1.233,color:0xff5422,
    engine:{voice:'v8',pitch:1.29,turbo:true},
    body:{
      ...road,design:'r',L:4.604,W:2.046,clear:0.093,wheel:0.355,axle:[0.197,0.792],
      nose:0.29,noseLen:0.166,tail:0.135,flare:[0.068,0.115],fender:[0.144,0.122],hoodCrown:0.006,tumble:0.052,
      top:[[0,0.789],[0.063,0.84],[0.223,0.797],[0.49,0.739],[0.746,0.707],[0.931,0.571],[1,0.455]],
      cab:{r0:0.135,r1:0.418,f1:0.572,f0:0.776,h:1.195,w:0.627,gw:0.804,fast:0.1,rearGlass:false},
      roofCol:black,grille:false,ducktail:0.036,
      lamps:{lens:[blade(0.386,0.341,0.827,0.487,0.082)],lit:[blade(0.409,0.393,0.813,0.531,0.017),blade(0.594,0.432,0.793,0.497,0.018)]},
      tails:{lens:[blade(0.179,0.568,0.876,0.602,0.139)],lit:[blade(0.213,0.674,0.86,0.708,0.025),blade(0.484,0.607,0.861,0.692,0.018),blade(0.387,0.595,0.487,0.607,0.018)]},
      tly:[0.567,0.728], tlx:[0.24,0.875],plateY:0.4,
      rim:{spokes:7, fork:0.102, sweep:0.09, size:0.765,color:0xb79c71,cap:black},caliper:0xff4f19,exhaust:'dual',exR:0.072,exY:0.418,
    },
  },
  {
    id:'vela',name:'Vela LM',cls:'Track hypercar',motor:'3.8 L twin turbo V8',trait:'Highest top speed',
    price:146000,top:386,accel:13.8,brake:30.8,grip:1.168,color:0x91f344,
    engine:{voice:'v8',pitch:1.46,turbo:true},
    body:{
      ...road,design:'aero',L:4.771,W:2.047,clear:0.081,wheel:0.362,axle:[0.212,0.793],
      nose:0.267,noseLen:0.193,tail:0.161,flare:[0.094,0.128],fender:[0.139,0.137],hoodCrown:0.004,tumble:0.047,
      top:[[0,0.729],[0.117,0.819],[0.228,0.793],[0.483,0.713],[0.777,0.641],[0.9,0.555],[1,0.437]],
      cab:{r0:0.103,r1:0.391,f1:0.544,f0:0.804,h:1.145,w:0.585,gw:0.754,fast:0.09,rearGlass:false},
      roofCol:black,grille:false,wing:true,tly:[0.539,0.69],tlx:[0.137,0.917],plateY:0.37,
      rim:{spokes:9,sweep:0.13,size:0.786,color:0x444854,cap:black},caliper:0xdbfc20,exhaust:'dual',exR:0.068,exY:0.412,
    },
  },
];
export const DEFAULT_CAR = 'marlin';
export const PAINT_SWATCHES = [...CARS.map(c => c.color), 0x201d29,0x646a7c,0xaec2cc,0x962857,0xb4fa47,0x165441,0x2064f9,0x7941da,0xfe76bc];
export const carById = id => CARS.find(c => c.id === id) || CARS.find(c => c.id === DEFAULT_CAR);
