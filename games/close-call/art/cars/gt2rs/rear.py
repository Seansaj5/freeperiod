"""The Zuffen GT2 RS's tail: slim lamps that run round the corners, a band of mesh under the lid's lip, a black lower body with two round pipes and three meshes,
and a big carbon wing on open frames. u along the skin from the middle to the car's left, v height."""
from kit.parts import *

BLACK, FRAME = 0x1b1c1f, 0x101114
BAND = Shape([(-.415, .7620), (.415, .7620), (.392, .8120), (-.392, .8120)], [.012, .012, .016, .016])
MID = Shape([(-.434, .2170), (.434, .2170), (.345, .3140), (-.345, .3140)], [.010, .010, .034, .034])
PLATE = Shape([(-.166, .3560), (.166, .3560), (.166, .5140), (-.166, .5140)], .010)
PIPE = dict(x=.542, y=.2880, r=.0620)
GAME = dict(exhausts=[(.5420, .2880, -2.2300, .0570)], lens=0x4a1a20)


def back(s): return tail(s, .170, .842)
def lampshape(T): return Shape(T.xy([(.452, .7270), (.492, .6520), (.640, .6500), (.806, .6700), (.838, .7180), (.640, .7290)]), [.006, .012, .10, .016, .010, .10])


def lamps(s):
    T = back(s); O = lampshape(T); lampbox(s, T, O, deep=.050, wall=0x14080a, cover=0x6a3036); a, b = T.u(.475), T.u(.815)
    lightline(T, [(u, .7140 - .006 * i / 23) for i, u in enumerate(np.linspace(a, b, 24))], w=.0100, d=-.0160, h=.0060, slot='tail', col=RUBY, wide=.0100)
    lightline(T, [(u, .6660 + .012 * (i / 23) ** 2) for i, u in enumerate(np.linspace(T.u(.505), T.u(.800), 24))], w=.0070, d=-.0180, h=.0050, slot='tail', col=RUBY)
    indicator(T, [(u, .6900) for u in np.linspace(T.u(.500), T.u(.800), 12)], w=.0060, d=-.0220, h=.0024, pitch=.0120)


def band(s): opening(s, back(s), across(BAND), depth=.024, slot='gloss', col=JET)


def pipe_at(s): p = back(s).at(back(s).u(PIPE['x']), PIPE['y'], 0.0); return frame((PIPE['x'], PIPE['y'], p[2] - .014), (-1, 0, 0), (0, 1, 0))


def lower(s):
    """Openings in the black lower body: the middle mesh, one in each corner, and the pipe in its rolled ring."""
    T, q = back(s), s.tub; opening(q, T, across(MID), depth=.026, slot='trim', col=INK, roll=.0040, name='lower lips')
    C = Shape(T.xy([(.690, .2330), (.800, .2330), (.822, .3480), (.676, .3520)]), .014); opening(q, T, C, depth=.022, slot='trim', col=INK, roll=.0040, name='lower lips'); duct(T, C, -.030, -.060, .004)
    if S.LEVEL: honey(T, C, .0150, .0090, -.0160, .005, .0010, 'diamond', 0x2a2c30, lift=0, close=.001)
    M = pipe_at(s); r = PIPE['r']; u = T.u(PIPE['x']); opening(q, T, disc((u, PIPE['y']), .0860), depth=.030, slot='trim', col=INK, roll=.0060, name='lower lips')
    turned([(.0850, -.030), (.0830, .0020), (.0790, .0050), (.0735, .0030), (.0720, -.012), (.0720, -.060)], 'gloss', FRAME, M, S.pick(16, 32, 90), name='pipe ring'); turned([(.0850, -.060), (r, -.066)], 'trim', SHADE, M, S.pick(12, 24, 48), name='duct')
    GAME['exhausts'] = [tailpipe(M, r, long=.22, finish='black', wall=.0045, inner=.82)]; belly(q, T, 0, T.u(.86), .1750, -1.80, meet=(.122, -1.80))
    reflector(T, Shape(T.xy([(.585, .4340), (.790, .4400), (.796, .4720), (.575, .4680)]), .0060))


def fills(s):
    T = back(s); duct(T, BAND, -.024, -.060, .004); duct(T, MID, -.030, -.120, .006)
    if S.LEVEL:
        honey(T, Shape(BAND.ring(.001), smooth=True), .0150, .0090, -.0100, .005, .0010, 'diamond', 0x24262a, lift=0, close=.001); honey(T, Shape(MID.ring(.001), smooth=True), *S.pick((.0230, .0132), (.0230, .0132), (.0200, .0126)), -.0180, .006, .0013, 'diamond', 0x24262a, lift=0, close=.001)
    numberplate(T.frame(0, .4400, .0060), 'KEYS', .1525, .0720, 0xe8edf0, 0x14486e, 0x15171b, top='FLORIDA', bottom='GT2 RS'); platelamps(T.frame(0, .5200, .0010), .070)
    wordmark(T, 0, .6880, 'GT2 RS', .0520, .0022, 'gloss', 0x0b0c0e, bold=.010, space=1.12, shear=.14)


def wing(s):
    w = Wing(.784, .335, 1.150, -1.905, tilt=.17, thick=.085, camber=.060, te=.006, bow=.004, sweep=-.085, taper=.98, slot='carbon', col=0xffffff, gurney=.008)
    out = [(-1.742, 1.156), (-1.762, 1.112), (-1.842, 1.050), (-2.084, 1.060), (-2.108, 1.214), (-1.930, 1.188)]
    for x in (.7880, -.7880): endplate(x, out, [.012, .030, .040, .022, .014, .200], .0070, 'paint', 0xffffff, [(-1.900, 1.110), (-2.030, 1.120)])
    # open frames: a plate with a window in it, bolted to the lid's edge and to the wing's underside
    O = Shape([(1.765, .846), (2.022, .792), (2.074, .905), (2.108, 1.176), (1.955, 1.166), (1.905, 1.100)], [.010, .020, .040, .008, .008, .060]); I = Shape([(1.868, .902), (2.030, .908), (2.066, 1.120), (1.975, 1.118)], [.022, .040, .024, .030])
    for x in (.540, -.540): plate(ccw(O.P), .0090, 'trim', BLACK, frame((x + .0045, 0, 0), (0, 0, -1), (0, 1, 0)), r=S.pick(0, .0010, .0020), seg=1, holes=[I.P], name='wing frame')
    for x in (.5452, -.5452):
        for z, y in ((-1.985, .824), (-1.815, .872), (-2.070, 1.146)): hexbolt(frame((x, y, z), (0, 0, -1 if x > 0 else 1), (0, 1, 0)), .0070, .0040)
    if S.LEVEL:  # the maker's name across the top, to be read from behind
        for i, ch in enumerate('ZUFFEN'):
            x = (2.5 - i) * .205; p = Vector(w.top(x, .50)); d = (Vector(w.top(x, .62)) - Vector(w.top(x, .38))).normalized(); M = frame(p + Vector((0, .0014, 0)), (-1, 0, 0), tuple(-d)); word(ch, .200, .0006, 'gloss', 0x08090b, M, bold=.03, name='letters')


def build(s, c): lamps(s); band(s); lower(s)
def middle(s, c): fills(s); wing(s)
