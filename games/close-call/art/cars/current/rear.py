"""The Current GT's tail: the same pulse in red, from corner to corner in a blade of dark glass; the name in spaced letters on a clean white hatch, and below, in the black keel,
the plate and a diffuser with a line of blue light where other cars have their pipes. u along the skin from the middle to the car's left, v height."""
from kit.parts import *
from cars.current.front import along_bends, etched, halved, BLUE_

BLACK_ = 0x0c0d10
BAR = Shape([(-1.170, .8860), (-.900, .8980), (.900, .8980), (1.170, .8860), (1.070, .8000), (.585, .7900), (.485, .8480), (-.485, .8480), (-.585, .7900), (-1.070, .8000)], [.006, .20, .20, .006, .030, .020, .020, .020, .020, .030])
LINE = [(0, .8650), (.4925, .8650), (.5830, .8080), (1.052, .8160), (1.142, .8770)]
PLATE = Shape([(-.196, .3060), (.196, .3060), (.214, .4800), (-.214, .4800)], .018)
RAMP = Shape([(-.640, .1800), (.640, .1800), (.585, .2740), (-.585, .2740)], [.006, .006, .024, .024])
SLOT = Shape([(.978, .3880), (1.020, .3880), (1.034, .5480), (1.006, .5640)], [.010, .012, .012, .008])
GAME = dict(exhausts=[], lens=0x4a1a20)


def back(s): return tail(s, .170, .925)


def build(s, c):
    T = back(s); opening(s, T, halved(BAR), depth=.030, slot='gloss', col=JET, name='lamp seal'); blocks(s)
    opening(s.keel, T, halved(PLATE), depth=.010, slot='gloss', col=BLACK_, roll=.0050, name='plate recess'); opening(s.keel, T, halved(RAMP), depth=.022, slot='trim', col=INK, roll=.0030, name='lower lips'); belly(s.keel, T, 0, .660, .1800, -1.990, meet=(.140, -1.990))
    rolledcut(s, T, SLOT); h = rolled(T, SLOT, (.005, .005, .006), sink=.008, throat=.020, rim=.0030, deep=.040, taper=.002); duct(T, h, -.045, -.072, .010)
    if S.LEVEL: finon(T, [(1.0060, .3960), (1.0200, .5480)], -.0140, .0040, 'gloss', 0x1a1c20, d=-.0400, foot=False, name='intake blades'); reflector(T, Shape([(.720, .2900), (.900, .2900), (.900, .3030), (.720, .3030)], .0030))
    for q, u, v in ((s, .300, .5700), (s, .790, .5700)): sensor(q, T, u, v, .0096)


def blocks(s):
    """Over the step: six slanting blocks a side, which lean like the riser."""
    T = back(s)
    for i in range(6):
        u = .632 + .072 * i; h = .0300 - .0008 * i; v = .8330 + .0010 * i; lightblock(T, Shape([(u, v), (u + .046, v), (u + .046 - .024, v + h), (u - .024, v + h)], .0030), -.0220, .0060, 'ribs' if S.LEVEL else 'plain', col=0xc01424, dim=0x5c0810)


def lights(s):
    T = back(s); panel(T, BAR.ring(.001), -.0310, 'gloss', 0x0a0a0d, step=S.pick(.12, .035, .018), true=False, name='lamp panel'); etched(T, BAR, -.0310, 0x2c1a1e); q = [LINE[0]] + [tuple(p) for p in along_bends(LINE, [.022, .022, .040])][1:]; q = [(-u, v) for u, v in q[:0:-1]] + q
    lightline(T, dense(q, S.pick(.08, .025, .008)), w=.0100, d=-.0230, h=.0080, slot='tail', col=RUBY, wide=.0078); glasscover(T, BAR, col=0x4a262c)


def lower(s):
    T = back(s); panel(T, PLATE.ring(.0050), -.0220, 'trim', 0x0b0c0f, name='plate recess', step=S.pick(.3, .1, .05), true=False); surround(T, PLATE, [(.0010, -.004), (.0060, -.0220)], 'gloss', BLACK_, name='plate recess')
    numberplate(T.frame(0, .3920, -.0140), 'KEYS', .1525, .076, 0xe8edf0, 0x14486e, 0xb8bec6, top='NEON KEYS', bottom='ZERO EMISSION'); platelamps(T.frame(0, .4740, -.0100), .080)
    if S.LEVEL: camera(T.frame(0, .5200, .0010))
    mid = RAMP; surround(T, mid, [(-.0060, -.0004), (-.0045, .0020), (.0004, .0014), (.0012, -.0500)] if S.LEVEL else [(-.004, .0010), (.001, -.050)], 'gloss', 0x15171b, name='lower panel')
    diffuser(T, .600, .2660, low=.150, run=.42, inset=.028, curve=1.5, fins=(.0, .200, .400), finlow=.150, slot='trim', col=0x15161a, finslot='gloss', fincol=0x1b1d22, lipw=.010, meet=(.140, -1.990))
    lightline(T, [(u, .2700) for u in np.linspace(-.570, .570, S.pick(8, 24, 80))], w=.0042, d=-.0060, h=.0044, slot='glow', col=BLUE_, channel=None)


def middle(s, c):
    lights(s); lower(s); T = back(s); n = 'CURRENT'
    for i, ch in enumerate(n): wordmark(T, (3 - i) * .078, .7400, ch, .0480, .0030, 'metal', 0x4a4f58, lift=0, bold=.012)
    wordmark(T, -.560, .7300, 'GT', .0340, .0026, 'metal', 0x4a4f58, lift=0, bold=.02, space=1.1)
    roofspoiler(c, .530, -1.905, reach=.115, drop=.012, thick=.020, blend=.050, slot='gloss', col=0x0a0b0d)
