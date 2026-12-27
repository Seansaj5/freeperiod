// Each interior is in car space. Dimensions for the wheel and switchgear are in metres.
const carbon = ['carbon', 0xffffff], nickel = ['metal', 0xd4d7db];
const cockpit = {
  mango: {
    fam:'sport', seat:0x505563, door:0x313442, accent:0xffc317, glow:0xfcc351, trim:nickel,
    cluster:{kind:'tach',tachFace:0xf3da69,tachInk:0x161525,acc:0xff3a21}, bin:'hood',
    screen:'media', vent:'round', shift:'stick', knob:'golf',
    wheel:{hub:'trap',r:0.171,flat:0.82,marker:0xffc317}, console:{type:'plain',hb:true,buttons:3,knobs:2},
    extras:{straps:true},
  },
  cove: {
    fam:'sport',dash:0x201d30,door:0x48263e,panel:0x382a45,seat:0x962955,accent:0xff7898,glow:0x7dffe6,trim:nickel,
    cluster:{kind:'retro',tachFace:0x1b2630,tachInk:0x92ffeb,acc:0xfb487a},bin:'twin',
    screen:'radio',vent:'rect',shift:'stick',knob:'alu',
    wheel:{hub:'round',r:0.174,tube:0.016,marker:0xff5588},console:{type:'plain',buttons:4,knobs:2,hb:true},
    extras:{straps:true},suit:0x272034,
  },
  atlas: {
    fam:'gt',dash:0x142237,panel:0x482b25,seat:0xb5663d,door:0x683524,liner:0xdfcbb2,accent:0xe0b68d,glow:0xa1c6ff,trim:nickel,
    cluster:{kind:'twin',face:0x142344,ink:0xfff9eb,acc:0xff9f37},bin:'hood',screen:'nav',vent:'slim',shift:'paddle',
    wheel:{hub:'sq',r:0.19,sq:2.36,tube:0.018,paddles:'column'},console:{type:'bridge',high:true,buttons:6,knobs:2,start:'red'},
    extras:{strip:true},suit:0x152032,
  },
  vela: {
    fam:'superc',dash:0x12191d,panel:0x202726,seat:0x3f5146,door:0x151e22,accent:0xb6ff3b,glow:0xd9ff43,trim:carbon,
    cluster:{kind:'hex',acc:0xc4ff35},bin:'flat',screen:'perf',vent:'turbine',shift:'paddle',
    wheel:{hub:'trap',sq:3.65,flat:0.742,r:0.16,tube:0.017,marker:0xc4ff35,rim:'carbon',paddles:'column',leds:true},
    console:{type:'spine',high:true,buttons:6,start:'red'},extras:{strip:true,straps:true},suit:0x2e3830,
  },
  marlin: {
    fam:'sport', dash:0x12222f, panel:0x1b303f, door:0x164350, seat:0x196970, accent:0x42f9e1, glow:0x26f9ec, trim:carbon,
    cluster:{kind:'twin',face:0x092339,ink:0xe5fff9,acc:0xff5e65}, bin:'twin',
    screen:'nav', vent:'turbine', shift:'stick', knob:'alu',
    wheel:{hub:'round',flat:0.87,marker:0x4ff6ed,rim:'carbon'}, console:{type:'bridge',high:true,hb:true,buttons:5,start:'red'},
    extras:{strip:true}, suit:0x162430,
  },
  barracuda: {
    fam:'muscle', dash:0x201921, door:0x631f2a, panel:0x331a23, seat:0x902938, accent:0xf1c491, glow:0xffac53, trim:['metal',0xbca184],
    cluster:{kind:'retro',tachFace:0xf5ecd7,tachInk:0x3c2222,acc:0xd52426}, bin:'twin',
    screen:'radio',vent:'rect', shift:'stick', knob:'cue',
    wheel:{hub:'round',r:0.19,tube:0.015,rim:'wood'},console:{type:'plain',buttons:5,knobs:2,hb:true},
    extras:{},
  },
  current: {
    fam:'gt',dash:0x24303e,liner:0xe1d8c9,panel:0xbbafa4,seat:0xf3e2ce,door:0xd5cabe,accent:0x69aaff,glow:0x92cfff,trim:nickel,
    cluster:{kind:'ev',acc:0x64fdeb},bin:'flat',screen:'ev',vent:'slim',shift:'none',
    wheel:{spokes:2,sq:3.1,hub:'sq',flat:0.81,rimCol:0xe3d4bf,r:0.168},console:{type:'flat',buttons:2,knobs:1},
    extras:{strip:true},suit:0x364057,
  },
  solstice: {
    fam:'superc',door:0x29252c,seat:0xb2371f,accent:0xff642e,glow:0xff703d,trim:carbon,
    cluster:{kind:'hex',acc:0xff5212},bin:'flat',screen:'perf',vent:'hex',shift:'paddle',
    wheel:{hub:'hex',sq:2.8,flat:0.77,r:0.168,tube:0.018,marker:0xff642e,rim:'carbon',paddles:'column',leds:true},
    console:{type:'spine',high:true,buttons:5,start:'flip'},extras:{strip:true,straps:true},suit:0x231f24,
  },
};
// The Vorsas have cabins of their own (vorsa-cabin.js); these set the materials and which layout to build.
const vorsa = (id, r) => ({ fam:'sport', vorsa:id, trim:carbon, shift:'paddle', bin:'flat', screen:'none', vent:'none', console:{type:'own'}, extras:{}, ...r,
  cluster:{kind:id, acc:r.accent}, wheel:{r:0.18, tube:0.0162, sq:2.3, flat:0.79, hub:'own', marker:r.accent, ...r.wheel} });
Object.assign(cockpit, {
  rs3: vorsa('rs3', { dash:0x202228, panel:0x2a2d34, door:0x2b2e35, seat:0x30333b, accent:0x8bdc2b, glow:0x9cf03a, suit:0x20242b }),
  rs5: vorsa('rs5', { dash:0x1f222a, panel:0x2d323c, door:0x323845, seat:0x414856, accent:0x4d95ff, glow:0x62a6ff, suit:0x1c2433 }),
  rs7: vorsa('rs7', { fam:'gt', dash:0x262223, panel:0x4a2d28, door:0x663830, seat:0x854639, liner:0x2a2628, accent:0xe0b08c, glow:0xff5a4a, trim:['metal',0x545963], wheel:{r:0.184, sq:2.45, flat:0.8}, suit:0x2a2023 }),
  r8: vorsa('r8', { fam:'superc', dash:0x1d1f24, panel:0x292b31, door:0x2d2f36, seat:0x31333a, accent:0xe0202c, glow:0xff3b40, wheel:{r:0.174, sq:2.5, flat:0.77, tube:0.0168}, suit:0x1b1c20 }),
});
export const INTERIOR_IDS = Object.keys(cockpit);
export function interiorOf(id) {
  const r = cockpit[id] ?? cockpit.marlin;
  return {
    dash:0x18181d, panel:0x20212b, liner:0x212129, carpet:0x101115, ...r,
    cluster:{glow:r.glow,...r.cluster},
    wheel:{r:0.178,tube:0.017,flat:0,sq:2,spokes:3,rim:'soft',...r.wheel},
  };
}
