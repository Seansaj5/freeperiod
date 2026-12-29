"""The Vorsa RS7's tail: a light bar from corner to corner with upright segments, the spoiler run out over a sharp edge, the plate in its recess,
a black lower part with two huge oval pipes and a diffuser with a long red reflector. u along the skin from the middle to the car's left, v height."""
from kit.parts import *
from cars.rs7.front import uprights, diamonds, rsbadge

BLACK_ = 0x0c0d10
BAR = Shape([(-1.105, .7660), (-.610, .7660), (-.540, .8080), (.540, .8080), (.610, .7660), (1.105, .7660), (1.135, .8640), (-1.135, .8640)], [.014, .026, .026, .026, .026, .014, .012, .012])
RECESS = Shape([(-.318, .5700), (.318, .5700), (.350, .7220), (-.350, .7220)], .022)
LOWER = Shape([(-.955, .1760), (.955, .1760), (.925, .3000), (.850, .3820), (-.850, .3820), (-.925, .3000)], [.004, .004, .040, .034, .034, .040])
VENT = Shape([(.998, .2960), (1.076, .2960), (1.094, .5160), (1.052, .5300)], [.010, .016, .014, .012])
PIPE = dict(u=.655, v=.2720, a=.1060, b=.0640)
RAMP = .500
GAME = dict(exhausts=[(.6520, .2700, -2.4750, .0550)], lens=0x4a1a20)


def back(s): return tail(s, .165, .93)


def pipe_at(s): p = back(s).at(PIPE['u'], PIPE['v'], 0.0); return frame((p[0], PIPE['v'], p[2] - .012), (-1, 0, 0), (0, 1, 0))


def lightbar(s):
    T = back(s); opening(s, T, across(BAR), depth=.030, slot='gloss', col=JET, name='lamp seal')


def lights(s):
    T = back(s); b = S.LEVEL == 2; panel(T, BAR.ring(.001), -.0240, 'gloss', 0x0a0a0d, name='lamp panel', step=S.pick(.12, .035, .018)); e = 1.108
    lightline(T, [(u, .8530) for u in np.linspace(-e, e, S.pick(24, 60, 200))], w=.0074, d=-.0225, h=.0080, slot='tail', col=RUBY, wide=.0056)
    for sg in (-1, 1):
        segs = []
        for i in range(13):  # upright segments, thirteen a side, that grow towards the corner
            t = i / 12; u = .598 + .484 * t; h = .024 + .037 * float(ease(t * 2.2)); segs.append((sg * u, .8385 - h, sg * (u + .010), .8385, .0215 - .004 * t))
        uprights(T, [q if q[0] < q[2] else (q[0], q[1], q[2], q[3], q[4]) for q in segs], -.0225, .0085, 'tail', RUBY, 0x9a0816)
    n = S.pick(12, 31, 31); uprights(T, [(u, .8230, u, .8390, .0060) for u in np.linspace(-.520, .520, n)], -.0225, .0050, 'tail', 0xb01020, 0x6a0410)
    glasscover(T, BAR, col=0x5a2a30)
    if S.LEVEL:
        for u in (-.655, .655): ribbon(T, [(u, .7690), (u, .8630)], bar(.0036, .0010, .0004, .0002), 'gloss', 0x060607, name='lamp seal')


def recess(s): opening(s, back(s), across(RECESS), depth=.010, slot='trim', col=INK, roll=.0060, name='plate recess')


def plateset(s):
    T = back(s); surround(T, RECESS, [(.0010, -.003), (.0040, -.0200), (.0070, -.0230)] if S.LEVEL else [(.001, -.003), (.005, -.023)], 'gloss', BLACK_, name='plate recess'); panel(T, RECESS.ring(.0068), -.0230, 'trim', 0x0d0e11, name='plate recess', step=S.pick(.3, .1, .05), true=False)
    numberplate(T.frame(0, .6330, -.0150), 'KEYS RS7', .260, .055, 0xf2f3f0, 0x14161c, band=(0x1c3f9e, 'KW')); platelamps(T.frame(0, .7120, -.0130), .11)
    if S.LEVEL: camera(T.frame(0, .7440, .0010))


def lower(s):
    T = back(s); opening(s, T, across(LOWER), depth=.022, slot='trim', col=INK, roll=.0030, name='lower lips'); M = pipe_at(s); u, v, a, b = (PIPE[k] for k in 'uvab')
    with gather() as g: GAME['exhausts'] = [tailpipe(M, a, b, long=.22, finish='steel', squarer=2.5, cut=(.12, .10), wall=.0060, inner=.82)]
    for p in g: p.C = p.C * (.34 if p.slot == 'metal' else 1)                     # smoked steel: bright metal turns white in the game's sun
    rolledcut(s, T, VENT); h = rolled(T, VENT, (.004, .005, .006), sink=.006, throat=.022, rim=.0035); duct(T, h, -.046, -.090, .004); slats(T, h, (1.0290, 1.0560), .0060, .030, -.0170, BLADE, axis='v', col=0x15161b)
    if S.LEVEL: reflector(T, Shape([(.800, .4240), (.978, .4270), (.982, .4400), (.796, .4370)], .0030))
    for u_, v_ in ((.300, .4750), (.760, .4750)): sensor(s, T, u_, v_, .0098) if S.LEVEL else None
    belly(s, T, 0, .950, .1780, -1.960, meet=(.116, -1.880))


def under(s):
    """The black lower panel with a bezel round each pipe, the diffuser and its fins, the long red reflector."""
    T = back(s); b = S.LEVEL == 2; u, v, a_, b_ = (PIPE[k] for k in 'uvab'); L = LOWER.ring(.0040); hole = lambda sg, g=0: np.array([(sg * u + x, v + y) for x, y in lobe(a_ + .012 + g, b_ + .012 + g, 2.7, S.pick(16, 32, 80))])
    mid = Shape([(-RAMP + .02, .1700), (RAMP - .02, .1700), (RAMP - .06, .3180), (-RAMP + .06, .3180)], [.004, .004, .030, .030]); panel(T, L, -.0160, 'gloss', 0x111217, holes=[hole(-1), hole(1), mid.fine()], name='lower panel', step=S.pick(.12, .03, .016))
    for sg in (-1, 1): surround(T, Shape(hole(sg), smooth=True), [(-.0080, -.0164), (-.0060, -.0125), (-.0010, -.0120), (.0010, -.0150), (.0014, -.0900)] if S.LEVEL else [(-.006, -.015), (.001, -.080)], 'gloss', BLACK_, name='pipe bezel')
    surround(T, mid, [(-.0060, -.0164), (-.0045, -.0130), (.0004, -.0135), (.0012, -.0600)] if S.LEVEL else [(-.004, -.015), (.001, -.060)], 'gloss', BLACK_, name='lower panel')
    diffuser(T, RAMP - .024, .3100, low=.165, run=.50, inset=.034, curve=1.6, fins=(.095, .275), finlow=.150, slot='gloss', col=0x0f1014, finslot='gloss', fincol=0x15161b, lipw=.012, meet=(.116, -1.880))
    reflector(T, Shape([(-.255, .3440), (.255, .3440), (.262, .3580), (-.262, .3580)], .0040), d=-.0195)


def spoiler(s):
    """The blade that rises out of the tail's edge at speed: painted on top, black below, on two short arms, the third brake light in its rear edge."""
    w = Wing(.640, .150, 1.004, -2.318, tilt=-.045, thick=.090, camber=.040, te=.0070, bow=.012, sweep=.026, taper=.93, slot='paint', col=0xffffff, name='spoiler')
    struts(s, w, (.330,), -2.345, -2.405, .22, .60, .0100, .06, 'gloss', BLACK_); X = np.linspace(-.300, .300, S.pick(3, 11, 61)); brakelight([w.rear(x) + [0, .0004, -.0006] for x in X], .0050, 56)


def badges(s):
    T = back(s); diamonds(T.frame(0, .9080, .0002), .0600); rsbadge(T.frame(-.520, .6900, .0010), .038)


def build(s, c):
    lightbar(s); recess(s); lower(s)


def middle(s, c):
    lights(s); plateset(s); under(s); spoiler(s); badges(s)
