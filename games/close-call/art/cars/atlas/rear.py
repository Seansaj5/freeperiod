"""The Atlas XR's tail: upright, with tall block-shaped lamps on the corners in which four upright bars burn, the name spaced out across the split tailgate, a number
plate in the lower half, and a cladding bumper with a satin skid plate between two squared pipes. A black spoiler with the third brake light over the window.
Drawn on the tail laid flat: u along the skin from the middle to the car's left, v height."""
from kit.parts import *
from cars.atlas.front import sign, skid, hook, CLAD, BLACK_, SATIN, DARKMETAL, HOOK

GAME = dict(exhausts=[(.6300, .3480, -2.4500, .0420)])
LAMP = Shape([(.708, .812), (1.090, .812), (1.120, .840), (1.120, 1.026), (1.090, 1.052), (.708, 1.052)], [.012, .016, .016, .016, .016, .012])
RECESS = Shape([(-.236, .630), (.236, .630), (.224, .786), (-.224, .786)], .014)
PIPES = Shape([(.505, .292), (.770, .292), (.752, .412), (.523, .412)], .018)


def upper(s): return tail(s, .555, 1.080)
def lower(s): return tail(s, .290, .530)


def lamps(s):
    """A dark block of glass: four thick upright bars of red light in frames, under them a low band with the indicator and the reversing lamp."""
    T = upper(s); lampbox(s, T, LAMP, deep=.062, wall=0x120d10, cover=0x6a3a40 if S.LEVEL else None, floor=0x0c0a0c)   # (the smallest version's glass has too few points round the corner and dipped below the last bar)
    b = S.LEVEL == 2; v0, v1 = .864, 1.0385
    for u in (.7640, .8490, .9340, 1.0190):
        w = .0290; q = Shape([(u - w, v0), (u + w, v0), (u + w, v1), (u - w, v1)], .007)
        T.rings([(q.ring(-.0050), -.056), (q.ring(-.0050), -.0210), (q.ring(-.0040), -.0185), (q.ring(-.0005), -.0185), (q.ring(.0002), -.0260)], 'gloss', 0x1b1619, name='lamp housing')
        lightblock(T, Shape(q.ring(.0008), smooth=True), -.0420, .0190, 'ribs' if S.LEVEL else 'plain', 'tail', RUBY, 0x7c0a14, size=.0062)
    ledge(T, [(.722, .8530), (.90, .8530), (1.060, .8530)], .0070, -.056, .038, 0x1a1518, steps=3)
    lightblock(T, Shape([(.727, .8235), (.8850, .8235), (.8850, .8450), (.727, .8450)], .003), -.0400, .016, 'ribs', 'gloss', 0xc9ced6, 0x6d737c, size=.0085); lightblock(T, Shape([(.8950, .8235), (1.0540, .8235), (1.0540, .8450), (.8950, .8450)], .003), -.0400, .016, 'cells', 'gloss', 0xff8a18, 0x7a3a06, size=.0075)
    side_ = Shape([(1.0640, .8280), (1.0980, .8280), (1.1060, .8480), (1.1060, 1.0200), (1.0980, 1.0360), (1.0640, 1.0360)], .006); lightblock(T, side_, -.0460, .020, 'dots' if b else 'plain', 'tail', RUBY, 0x5c0810, size=.0070)
    if b: T.bend(word('ATLAS XR', .0070, .0005, 'metal', 0x8d7f84, None, space=1.4, name='letters'), .800, 1.0445, -.0100)


def frame_(s):
    T = upper(s); w, h = .0055, .0032; prof = [(-w, -.003), (-w, h * .6), (-w * .6, h), (w * .6, h), (w, h * .6), (w, -.003)] if S.LEVEL else [(-w, -.003), (-w * .7, h), (w * .7, h), (w, -.003)]
    q = LAMP.ring(-.0050); ribbon(T, q, prof, 'gloss', BLACK_, closed=True, name='lamp frame')


def pipes(s):
    """One wide squared pipe a side, divided in two, in a dark opening of the cladding."""
    T = lower(s); opening(s, T, PIPES, depth=.030, slot='trim', col=INK, roll=.002)
    surround(T, PIPES, [(-.0120, .0060), (-.0110, .0125), (-.0050, .0145), (.0020, .0120), (.0050, .0020), (.0055, -.060)] if S.LEVEL else [(-.012, .006), (-.006, .0140), (.005, .002), (.0055, -.060)], 'trim', CLAD, name='pipe frame')
    duct(T, Shape(PIPES.ring(.0055), smooth=True), -.055, -.220, .004); p = T.at(.6420, .3500, 0); X = float(p[0]); e = []
    for dx in (-.0560, .0560): x = X + dx; z = float(T.at(float(T.u(x)), .350, 0)[2]) - .010; e.append(tailpipe(frame((x, .3480, z), (-1, 0, 0), (0, 1, 0)), .0500, .0440, finish='steel', squarer=5.0, long=.24, wall=.0045))
    GAME['exhausts'] = [(q[0], q[1], q[2], .0400) for q in e]


def lowerlamps(s):
    T = lower(s); q = Shape([(.800, .448), (1.020, .448), (1.032, .482), (.800, .482)], .006); surround(T, q, [(-.0060, .0040), (-.0050, .0100), (-.0010, .0110), (.0010, .0090)], 'gloss', JET, name='reflectors'); panel(T, q.ring(.0004), .0086, 'gloss', 0x7c0c18, true=False, name='reflectors', step=.014)
    if S.LEVEL == 2: pillows(T, q.ring(.0014), .0023, .0088, .0012, 'gloss', 0xa81020, 0xc41828, 2, name='reflectors')
    [sensor(s, T, u, .500, .0100, 'trim', 0x1a1c20) for u in ()]


def build(s, c):
    g = upper(s).at(.9000, .9500, 0); GAME['tailglow'] = [[float(g[0]), float(g[1]), float(g[2]) - .020]]; lamps(s); frame_(s); rolledcut(s, upper(s), RECESS); pipes(s); lowerlamps(s); hook(lower(s), .4550, .3720)


def middle(s, c):
    T = upper(s); h = rolled(T, RECESS, (.008, .008, .006), sink=.012, throat=.018, rim=.003); panel(T, h.ring(-.001), -.0240, 'trim', 0x101114, true=False, name='plate recess')
    numberplate(T.frame(0, .7000, -.0170), 'KEYS XR', top='FLORIDA', bottom='BUILT TO CLIMB' if S.LEVEL == 2 else '', base=0xf0f1ee, ink=0x14264f, line=0x14264f, topink=0xd07a10, rim=0x15171b, w=.1525, h=.0680, size=.074); platelamps(T.frame(0, .7800, -.0120), .075)
    grip = Shape([(-.634, .8300), (.634, .8300), (.634, .8560), (-.634, .8560)], .008); slab(T, grip, -.002, .0130, 'gloss', BLACK_, r=.004, name='tailgate grip')
    U = np.linspace(-.628, .628, S.pick(9, 31, 91)); ribbon(T, [(u, .8430) for u in U], [(-.0022, .0120), (-.0018, .0142), (.0018, .0142), (.0022, .0120)], 'metal', DARKMETAL, name='tailgate grip')
    x = .3600
    for ch in 'ATLAS': T.bend(word(ch, .1000, .0060, 'metal', 0x9aa0a9, None, bold=.02, res=S.pick(1, 2, 5), name='letters'), x, .9240, .0002); x -= .1800
    sign(T.frame(0, 1.0260, .0002), .0800, 0x9aa0a9, h=.0045); wordmark(T, -float(T.u(.5650)), .7300, 'XR', .0680, .0050, 'metal', HOOK, 0.0, bold=.03); wordmark(T, float(T.u(.5650)), .7300, 'V8', .0540, .0045, 'metal', 0x9aa0a9, 0.0, bold=.02)
    B = lower(s); skid(B, .400, (.3050, .4150)); roofspoiler(c, .655, -2.012, .150, .006, slot='gloss', col=0x0d0e11, thick=.024)
