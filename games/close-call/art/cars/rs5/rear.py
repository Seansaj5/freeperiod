"""The Vorsa RS5's tail: slim lamps in which red arrows point outwards, a boot lid whose edge kicks up into a lip in the car's colour, the number in its recess,
and a black lower part that climbs in the middle, with two big oval pipes. u along the skin from the middle to the car's left, v height."""
from kit.parts import *
from cars.rs5.front import arrows, diamonds, rsbadge

BLACK_ = 0x0c0d10
LAMP = Shape([(.448, .7360), (.700, .7260), (1.080, .7360), (1.120, .8260), (.900, .8300), (.420, .8180)], [.012, .10, .016, .012, .20, .012])
RECESS = Shape([(-.300, .5440), (.300, .5440), (.330, .6780), (-.330, .6780)], .018)
LOWER = Shape([(-.925, .1720), (.925, .1720), (.905, .2900), (.830, .3560), (.480, .3560), (.410, .4160), (-.410, .4160), (-.480, .3560), (-.830, .3560), (-.905, .2900)], [.004, .004, .036, .036, .036, .030, .030, .036, .036, .036])
VENT = Shape([(.985, .2860), (1.066, .2760), (1.096, .5000), (1.058, .5180), (1.036, .4200)], [.012, .016, .014, .012, .050])
PIPE = dict(u=.622, v=.2620, a=.0960, b=.0600)
RAMP = .455
GAME = dict(exhausts=[(.620, .2600, -2.3200, .0520)], lens=0x4a1a20)


def back(s): return tail(s, .160, .885)


def pipe_at(s): p = back(s).at(PIPE['u'], PIPE['v'], 0.0); return frame((p[0], PIPE['v'], p[2] - .012), (-1, 0, 0), (0, 1, 0))


def lamps(s):
    """A slim wedge: a red line along the upper edge that turns down at the corner, six arrows under it, dark between."""
    T = back(s); lampbox(s, T, LAMP, deep=.050, wall=0x14080a, floor=0x0a0506, cover=0x5a2a30); b = S.LEVEL == 2
    lo = lambda u: float(np.interp(u, [.448, .700, 1.080], [.7360, .7300, .7360])); hi = lambda u: float(np.interp(u, [.420, .900, 1.120], [.8180, .8285, .8260]))
    panel(T, LAMP.ring(.006), -.0280, 'gloss', 0x0a0a0d, step=S.pick(.12, .035, .018), true=False, name='lamp housing')
    lightline(T, [(.436, hi(.436) - .0110), (.700, hi(.70) - .0110), (.930, hi(.93) - .0110), (1.092, hi(1.09) - .0110)], w=.0080, d=-.0260, h=.0090, slot='tail', col=RUBY)
    V = lambda u: (lo(u) + hi(u) - .017) / 2; arrows(T, [(.720 + i * .0700, V(.720 + i * .07), 1.0) for i in range(6)], -.0260, .0100, 'tail', RUBY, 0x9a0816, w=.0120, deep=.0250, tall=.0520, dark=0x120608)
    lightline(T, [(.474, lo(.474) + .0150), (.618, lo(.618) + .0150)], w=.0070, d=-.0260, h=.0070, slot='tail', col=RUBY)
    if S.LEVEL: lightline(T, [(.480, V(.48) + .006), (.612, V(.61) + .006)], w=.0150, d=-.0270, h=.0050, style='cells', pitch=.0120, slot='gloss', col=0x9aa0aa, edge=0x4a4e56)   # the reversing lamp, unlit
    if S.LEVEL:
        ribbon(T, [(.640, lo(.64) - .001), (.640, hi(.64) + .001)], bar(.0050, .0012, .0004, .0002), 'gloss', 0x060607, name='lamp seal')   # where the lid parts the lamp


def lid_line(s):
    """The boot lid's edge on the tail: from the lamp down beside the number, then across."""
    from kit.body import Cuts, shut, RV, fillet
    k = Cuts(s); shut(k, fillet([[(.605, .722), (.565, .575)], [(.565, .575), (.560, .560)], [(.560, .560), (.545, .532)], [(.545, .532), (-.05, .532)]], [.004, .010, .022]), RV, where=lambda q: q.z < -1.9); k.fold()


def recess(s): opening(s, back(s), across(RECESS), depth=.010, slot='trim', col=INK, roll=.0060, name='plate recess')


def plateset(s):
    T = back(s); surround(T, RECESS, [(.0010, -.003), (.0040, -.0200), (.0070, -.0230)] if S.LEVEL else [(.001, -.003), (.005, -.023)], 'gloss', BLACK_, name='plate recess'); panel(T, RECESS.ring(.0068), -.0230, 'trim', 0x0d0e11, name='plate recess', step=S.pick(.3, .1, .05), true=False)
    numberplate(T.frame(0, .6030, -.0150), 'KEYS RS5', .260, .055, 0xf2f3f0, 0x14161c, band=(0x1c3f9e, 'KW')); platelamps(T.frame(0, .6700, -.0130), .11)
    if S.LEVEL: camera(T.frame(0, .7000, .0010))


def lower(s):
    T = back(s); opening(s, T, across(LOWER), depth=.022, slot='trim', col=INK, roll=.0030, name='lower lips'); M = pipe_at(s); u, v, a, b = (PIPE[k] for k in 'uvab')
    with gather() as g: GAME['exhausts'] = [tailpipe(M, a, b, long=.22, finish='steel', squarer=2.2, cut=(.12, .10), wall=.0060, inner=.82)]
    for p in g: p.C = p.C * (.34 if p.slot == 'metal' else 1)                     # smoked steel: bright metal turns white in the game's sun
    rolledcut(s, T, VENT); h = rolled(T, VENT, (.004, .005, .006), sink=.006, throat=.022, rim=.0035); duct(T, h, -.046, -.090, .004); slats(T, h, (.320, .360, .400, .440), .0060, .030, -.0150, BLADE, axis='h', col=0x15161b, lean=.010)
    if S.LEVEL: reflector(T, Shape([(.800, .4060), (.962, .4090), (.968, .4220), (.796, .4190)], .0030))
    for u_, v_ in ((.300, .4520), (.740, .4400)): sensor(s, T, u_, v_, .0092) if S.LEVEL else None
    belly(s, T, 0, .920, .1740, -1.800, meet=(.114, -1.720))


def under(s):
    """The black lower panel with a bezel round each pipe, honeycomb over the diffuser, its fins, the red reflector."""
    T = back(s); b = S.LEVEL == 2; u, v, a_, b_ = (PIPE[k] for k in 'uvab'); L = LOWER.ring(.0040); hole = lambda sg, g=0: np.array([(sg * u + x, v + y) for x, y in lobe(a_ + .012 + g, b_ + .012 + g, 2.4, S.pick(16, 32, 80))])
    mid = Shape([(-RAMP + .02, .1660), (RAMP - .02, .1660), (RAMP - .06, .3000), (-RAMP + .06, .3000)], [.004, .004, .030, .030]); net = Shape([(-.372, .3240), (.372, .3240), (.396, .3480), (.372, .3960), (-.372, .3960), (-.396, .3480)], .010)
    panel(T, L, -.0160, 'gloss', 0x111217, holes=[hole(-1), hole(1), mid.fine(), net.fine()], name='lower panel', step=S.pick(.12, .03, .016))
    for sg in (-1, 1): surround(T, Shape(hole(sg), smooth=True), [(-.0080, -.0164), (-.0060, -.0125), (-.0010, -.0120), (.0010, -.0150), (.0014, -.0900)] if S.LEVEL else [(-.006, -.015), (.001, -.080)], 'gloss', BLACK_, name='pipe bezel')
    surround(T, mid, [(-.0060, -.0164), (-.0045, -.0130), (.0004, -.0135), (.0012, -.0600)] if S.LEVEL else [(-.004, -.015), (.001, -.060)], 'gloss', BLACK_, name='lower panel')
    surround(T, net, [(-.0050, -.0164), (-.0036, -.0136), (.0004, -.0142), (.0012, -.0400)] if S.LEVEL else [(-.004, -.015), (.001, -.040)], 'gloss', BLACK_, name='lower panel')
    if S.LEVEL: honey(T, net, .0330, .0200, -.0220, .010, .0018, 'hex', 0x17191e, name='mouth mesh')
    duct(T, net, -.034, -.070, .004)
    diffuser(T, RAMP - .024, .2920, low=.160, run=.46, inset=.034, curve=1.6, fins=(0, .150, .300), finlow=.146, slot='carbon', col=0xffffff, finslot='gloss', fincol=0x15161b, lipw=.012, meet=(.114, -1.720))


def lip(s): ducktail(deck(s, -2.300, -1.850, .72), .640, -2.130, -2.276, h=.026, over=.010, tip=.62)


def badges(s):
    T = back(s); diamonds(T.frame(0, .7900, .0002), .0440); rsbadge(T.frame(-.4700, .6900, .0010), .034)
    if S.LEVEL: X = np.linspace(-.230, .230, S.pick(3, 11, 41)); T2 = back(s); brakelight([T2.at(x, .8740, .0012) for x in X], .0046, 48)


def build(s, c):
    lamps(s); recess(s); lid_line(s); lower(s); lip(s)


def middle(s, c):
    plateset(s); under(s); badges(s)
