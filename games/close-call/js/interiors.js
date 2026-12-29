// Each interior is in car space. Dimensions for the wheel and switchgear are in metres.
const carbon = ['carbon', 0xffffff], nickel = ['metal', 0xd4d7db];
const cockpit = {
  mango: {
    fam:'sport', seat:0x39393a, door:0x39393a, accent:0xffc317, glow:0xfcc351, trim:nickel,
    cluster:{kind:'twin',face:0x0c0c0d,ink:0xf6d01e,acc:0xff3a21}, bin:'hood',
    screen:'radio', vent:'rect', shift:'stick', knob:'leather',
    wheel:{hub:'trap',r:0.177}, console:{type:'plain',hb:true,buttons:3,knobs:2},
    extras:{},
  },
  cove: {
    fam:'sport',dash:0x474544,door:0x474544,panel:0x302f2e,seat:0x5a504e,liner:0x9a938b,accent:0x83757a,glow:0x9fffc0,trim:['trim',0x302f2e],
    cluster:{kind:'retro',tachFace:0x2a2b2e,tachInk:0xf1f3ee,acc:0xff5a34},bin:'twin',
    screen:'radio',vent:'rect',shift:'stick',knob:'leather',
    wheel:{hub:'round',r:0.177,tube:0.015},console:{type:'plain',buttons:4,knobs:2,hb:true},
    extras:{},suit:0x34363c,
  },
  atlas: {
    fam:'gt',dash:0x3b3936,panel:0x45423e,seat:0x7f5a4a,door:0x45423e,liner:0x4b4944,accent:0xb08a74,glow:0xe9ecf2,trim:nickel,
    cluster:{kind:'twin',face:0x08080a,ink:0xeef1f5,acc:0xff2a22},bin:'hood',screen:'nav',vent:'slim',shift:'paddle',
    wheel:{hub:'sq',r:0.187,sq:2,tube:0.0172,paddles:'column'},console:{type:'bridge',high:true,buttons:6,knobs:2,start:'red'},
    extras:{strip:true},suit:0x2a2c31,
  },
  vela: {
    fam:'superc',dash:0x12191d,panel:0x202726,seat:0x3f5146,door:0x151e22,accent:0xb6ff3b,glow:0xd9ff43,trim:carbon,
    cluster:{kind:'hex',acc:0xc4ff35},bin:'flat',screen:'perf',vent:'turbine',shift:'paddle',
    wheel:{hub:'trap',sq:3.65,flat:0.742,r:0.16,tube:0.017,marker:0xc4ff35,rim:'carbon',paddles:'column',leds:true},
    console:{type:'spine',high:true,buttons:6,start:'red'},extras:{strip:true,straps:true},suit:0x2e3830,
  },
  marlin: {
    fam:'sport', dash:0x3b3b3c, panel:0x2d2d2f, door:0x37373a, seat:0x343437, accent:0xc4161c, glow:0xffb98a, trim:nickel,
    cluster:{kind:'twin',face:0x17171a,ink:0xeceeee,acc:0xff4326}, bin:'twin',
    screen:'nav', vent:'rect', shift:'stick', knob:'leather',
    wheel:{hub:'round',marker:0xa5a5a2}, console:{type:'plain',high:true,hb:true},
    extras:{}, suit:0x26272b,
  },
  barracuda: {
    fam:'muscle', dash:0x35322f, door:0x393736, panel:0x35322f, seat:0x393736, accent:0x7d4522, glow:0xffb45e, trim:['trim',0x7d4522],
    cluster:{kind:'retro',tachFace:0x22262a,tachInk:0xf1eee4,acc:0xf0401c}, bin:'twin',
    screen:'radio',vent:'rect', shift:'stick', knob:'wood',
    wheel:{hub:'round',r:0.19,tube:0.0132,rim:'wood'},console:{type:'plain',buttons:5,knobs:2,hb:false},
    extras:{},
  },
  current: { // black over limestone beige, a round wheel (dash.py and trim.py in art/cars/current)
    fam:'gt',dash:0x514f4d,liner:0x4c4a49,panel:0xaea08e,seat:0xaea08e,door:0x514f4d,accent:0x5cc3ff,glow:0x92cfff,trim:nickel,
    cluster:{kind:'ev',acc:0x5cc3ff},bin:'flat',screen:'ev',vent:'slim',shift:'none',
    wheel:{spokes:3,sq:2,hub:'round',flat:0,rimCol:0x514f4d,r:0.1745,tube:0.0165},console:{type:'flat',buttons:2,knobs:1},
    extras:{strip:true},suit:0x364057,
  },
  solstice: {
    fam:'superc',dash:0x4a4a4c,panel:0x424245,door:0x424245,seat:0x4a4a4c,accent:0xff642e,glow:0xff703d,trim:carbon,
    cluster:{kind:'hex',acc:0xff5212},bin:'flat',screen:'perf',vent:'round',shift:'paddle',
    wheel:{hub:'trap',sq:2.3,flat:0.8,r:0.168,tube:0.018,marker:0xff642e,rim:'carbon',paddles:'column'},
    console:{type:'spine',high:true,buttons:5,start:'flip'},extras:{strip:true,straps:true},suit:0x3c3c43,
  },
};
// The Vorsas have cabins of their own (vorsa-cabin.js); these set the materials and which layout to build.
const vorsa = (id, r) => ({ fam:'sport', vorsa:id, trim:carbon, shift:'paddle', bin:'flat', screen:'none', vent:'none', console:{type:'own'}, extras:{}, ...r,
  cluster:{kind:id, acc:r.accent}, wheel:{r:0.18, tube:0.0162, sq:2.3, flat:0.79, hub:'own', marker:r.accent, ...r.wheel} });
Object.assign(cockpit, {
  rs3: vorsa('rs3', { dash:0x202228, panel:0x2a2d34, door:0x2b2e35, seat:0x30333b, accent:0x8bdc2b, glow:0x9cf03a, suit:0x20242b }),
  rs5: vorsa('rs5', { dash:0x1f222a, panel:0x2d323c, door:0x323845, seat:0x414856, accent:0x4d95ff, glow:0x62a6ff, suit:0x1c2433 }),
  rs7: vorsa('rs7', { fam:'gt', dash:0x262223, panel:0x4a2d28, door:0x663830, seat:0x854639, liner:0x2a2628, accent:0xe0b08c, glow:0xff5a4a, trim:['metal',0x545963], wheel:{r:0.184, sq:2.45, flat:0.8}, suit:0x2a2023 }),
  r8: vorsa('r8', { fam:'superc', dash:0x373738, panel:0x313132, door:0x353536, seat:0x2f2f30, accent:0xe0202c, glow:0xff3b40, wheel:{r:0.174, sq:2.2, flat:0.87, tube:0.0168}, suit:0x2b2b2c }),
});
// Zuffen GT3 RS and GT2 RS, and the Tempo 88 (dash.py and trim.py in art/cars)
for (const [id, r] of Object.entries({
  gt3rs: { dash:0x343434, panel:0x2d2d2e, door:0x323233, seat:0x343435, accent:0xd01822, glow:0xf2f4f6, trim:carbon, shift:'paddle', suit:0x2a2b2e },
  gt2rs: { dash:0x343333, panel:0x2d2d2e, door:0x323233, seat:0x7a1c1f, accent:0xd81e24, glow:0xf2f4f6, trim:carbon, shift:'paddle', suit:0x2b2729 },
  tempo: { dash:0x6d6f71, panel:0x333335, door:0x77797c, seat:0x7b7d80, accent:0xff9a2e, glow:0xffb060, trim:nickel, shift:'stick', knob:'leather', suit:0x3b3f46 },
})) cockpit[id] = { ...cockpit.marlin, screen:'none', ...r };
export const INTERIOR_IDS = Object.keys(cockpit);
export function interiorOf(id) {
  const r = cockpit[id] ?? cockpit.marlin;
  return {
    dash:0x18181d, panel:0x20212b, liner:0x212129, carpet:0x101115, ...r,
    cluster:{glow:r.glow,...r.cluster},
    wheel:{r:0.178,tube:0.017,flat:0,sq:2,spokes:3,rim:'soft',...r.wheel},
  };
}
