// Each interior is in car space. Dimensions for the wheel and switchgear are in metres.
const carbon = ['carbon', 0xffffff], nickel = ['metal', 0xd4d7db];
const cockpit = {
  mango: {
    fam:'sport', seat:0x505563, door:0x313442, accent:0xffc317, glow:0xfcc351, trim:nickel,
    cluster:{kind:'tach',tachFace:0xf3da69,tachInk:0x161525,acc:0xff3a21}, bin:'hood',
    screen:['inset','media'], vents:['round',3], shift:'stick', knob:'golf',
    wheel:{hub:'trap',r:0.171,flat:0.82,marker:0xffc317}, console:{type:'plain',hb:true,buttons:3,knobs:2},
    extras:{straps:true,aux:2}, glove:0x444556,
  },
  marlin: {
    fam:'sport', dash:0x12222f, panel:0x1b303f, door:0x164350, seat:0x196970, accent:0x42f9e1, glow:0x26f9ec, trim:carbon,
    cluster:{kind:'twin',face:0x092339,ink:0xe5fff9,acc:0xff5e65}, bin:'twin',
    screen:['inset','nav'], vents:['turbine',2], shift:'stick', knob:'alu',
    wheel:{hub:'round',flat:0.87,marker:0x4ff6ed,rim:'carbon',metalSpokes:true}, console:{type:'bridge',high:true,hb:true,buttons:5,start:'red'},
    extras:{strip:true,clock:'chrono'}, suit:0x162430, glove:0x198b89,
  },
  barracuda: {
    fam:'muscle', dash:0x201921, door:0x631f2a, panel:0x331a23, seat:0x902938, accent:0xf1c491, glow:0xffac53, trim:['metal',0xbca184],
    cluster:{kind:'retro',tachFace:0xf5ecd7,tachInk:0x3c2222,acc:0xd52426}, bin:'twin',
    screen:['radio','radio'],vents:['rect',2], shift:'stick', knob:'cue',
    wheel:{hub:'round',r:0.19,tube:0.015,rim:'wood',metalSpokes:true},console:{type:'plain',buttons:5,knobs:2,hb:true},
    extras:{aux:3},glove:0x7b3433,
  },
  current: {
    fam:'gt',dash:0x24303e,liner:0xe1d8c9,panel:0xbbafa4,seat:0xf3e2ce,door:0xd5cabe,accent:0x69aaff,glow:0x92cfff,trim:nickel,
    cluster:{kind:'ev',acc:0x64fdeb},bin:'flat',screen:['wide','ev'],vents:['slim',0],shift:'none',
    wheel:{spokes:2,sq:3.1,hub:'sq',flat:0.81,rimCol:0xe3d4bf,r:0.168},console:{type:'flat',buttons:2,knobs:1},
    extras:{strip:true},suit:0x364057,glove:0xe6ddcf,
  },
  solstice: {
    fam:'superc',door:0x29252c,seat:0xb2371f,accent:0xff642e,glow:0xff703d,trim:carbon,
    cluster:{kind:'hex',acc:0xff5212},bin:'flat',screen:['portrait','perf'],vents:['hex',2],shift:'paddle',
    wheel:{hub:'hex',sq:2.8,flat:0.77,r:0.168,tube:0.018,marker:0xff642e,rim:'carbon',paddles:'column',leds:true},
    console:{type:'spine',high:true,buttons:5,start:'flip'},extras:{strip:true,straps:true},suit:0x231f24,glove:0xeb4a21,
  },
};
export const INTERIOR_IDS = Object.keys(cockpit);
export function interiorOf(id) {
  const r = cockpit[id] ?? cockpit.marlin;
  const buttons = [-1,1].flatMap(s => [[s*0.095,0,r.glow,'glow',0.006],[s*0.119,0,0xbac0c9,'metal',0.007]]);
  return {
    dash:0x18181d, panel:0x20212b, liner:0x212129, carpet:0x101115, ...r,
    cluster:{glow:r.glow,...r.cluster},
    wheel:{r:0.178,tube:0.017,flat:0,sq:2,spokes:3,rim:'soft',buttons,...r.wheel},
  };
}
