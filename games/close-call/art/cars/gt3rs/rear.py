"""The Zuffen GT3 RS's tail: one thin line of red light from hip to hip, the name below it, a dark apron with two pipes in the middle over a finned diffuser, and the
wing: painted main plane, a carbon blade behind and above it that lies flat when the nitro is on, side plates, two necks that hold it from above."""
from kit.parts import *
from kit.body import RV, dense, lighten

SATIN, CARB, RED = 0x3f3d3b, 0xffffff, 0xc4141c
PIPE = dict(x=.0745, y=.1720, r=.0490, z=-2.268)
GAME = dict(exhausts=[(.0745, .1720, -2.268, .0440)])
BLADE = dict(pivot=(1.300, -2.012), open=.20)                       # the upper blade hangs from the bolt at the tip of the swan necks (y, z) and turns about it; radians, rear edge down: then it lies flat


def back(s): return tail(s, .175, .790)


# ---------------------------------------------------------------- lamps

def bar_shape(T):
    a, b = float(T.uz(-1.665)), float(T.uz(-1.775)); half = [(.495, .7050), (.540, .6700), (b - .045, .6700), (b, .6790), (a, .7400), (float(T.u(.830)), .7560)]; f = lambda p, i: (float(T.u(p[0])) if i < 2 else p[0], p[1]); h = [f(p, i) for i, p in enumerate(half)]
    return Shape([(-u, v) for u, v in h[::-1]] + h, [.05, .006, .012, .05, .016, .02, .02, .016, .05, .012, .006, .05])


def lamps(s): T = back(s); opening(s, T, across(bar_shape(T)), depth=.034, slot='gloss', col=JET, roll=.0022, name='lamp seal')


def lightbar(s):
    T = back(s); L = bar_shape(T); panel(T, L.ring(.001), -.0230, 'gloss', JET, step=S.pick(.12, .04, .02), name='lamp housing'); e = float(T.uz(-1.690)); f = lambda x: float(T.u(x))
    U = np.linspace(-e, e, S.pick(20, 60, 150)); lightline(T, [(u, .7440) for u in U], w=.0092, d=-.0130, h=.0062, slot='tail', col=RUBY, wide=.0110)
    for sg in (1, -1):  # in the wide outer ends: three fins of dark glass, the brake light's thin lines between them, four points
        u0, u1 = f(.560), float(T.uz(-1.755)) - .010
        for i, y in enumerate((.7180, .7020, .6860)):
            q = [(sg * (u0 + (u1 - u0) * t), y) for t in np.linspace(0, 1, S.pick(5, 12, 36))]; ribbon(T, q, bar(.0070, .0110, .002, -.0230), 'gloss', 0x24262b, name='lamp housing')
            if S.LEVEL: lightline(T, [(sg * (u0 + (u1 - u0) * t), y - .0078) for t in np.linspace(.02, .98, S.pick(4, 10, 30))], w=.0024, d=-.0215, h=.0026, slot='tail', col=0xb80f1c, channel=None)
        for i in range(4):
            u = f(.735) + i * .026; dome(T.frame(sg * u, .7120, -.0165), .0062, .0040, 'tail', RUBY)
    glasscover(T, L, col=0x4a2a30)


# ---------------------------------------------------------------- words, apron

def words(s):
    T = back(s); wordmark(T, 0, .7170, 'ZUFFEN', .0280, .0060, 'metal', 0xd2d7de, -.0170, bold=.05, space=7.6, bevel=.0005); q = word('GT3 RS', .036, .0016, 'gloss', RED, None, bold=.02, shear=.14, space=1.12, name='letters'); q.V[:, 0] *= 2.15; T.bend(q, 0, .6480, .0004)


def recess_shape(T): return Shape([(-.318, .303), (.318, .303), (.300, .478), (-.300, .478)], .014)


def apron(s):
    """The whole lower tail is black: hollow for the plate, reflectors, flicks at the corners."""
    T = back(s); opening(s, T, across(recess_shape(T)), depth=.018, slot='trim', col=SATIN, roll=.0060, name='plate recess')
    A = Shape([(-.02, .4960), (float(T.u(.60)), .4960), (float(T.u(.812)), .4920), (float(T.u(.826)), .4600), (float(T.u(.842)), .1780), (-.02, .1780)], [0, .4, .030, .10, .004, 0]); q = opening(s, T, A, depth=.012, slot='trim', col=INK, roll=.0030, name='apron edge'); lighten(s.patch(q, 'trim', SATIN, -.0030, name='apron'), S.pick(.4, .7, 1))
    reflector(T, Shape([(float(T.u(.655)), .3560), (float(T.u(.800)), .3620), (float(T.u(.800)), .3900), (float(T.u(.655)), .3760)], .0040), d=.0004)
    canard(T, [(float(T.u(.690)), .2160), (float(T.u(.780)), .2060), (float(T.u(.838)), .2300)], .034, .005, 'trim', SATIN, bolts=0)
    if S.LEVEL:
        for u, v in ((.42, .440), (float(T.u(.70)), .440)): sensor(s, T, u, v, .0095, 'trim', 0x232427)


def plate_(s):
    T = back(s); R = recess_shape(T); panel(T, R.ring(-.001), -.0170, 'trim', SATIN, step=S.pick(.3, .1, .05), name='plate recess'); M = T.frame(0, .3850, -.0110)
    numberplate(M, 'KEYS', top='FLORIDA', bottom='GT3 RS', line=RED, topink=RED, rim=0x15171b, w=.1525, h=.0740, size=.088); platelamps(T.frame(0, .4720, -.0080), .075)


def pipes(s):
    """Two round pipes side by side in a black housing, the diffuser with six hanging fins."""
    x, y, r, z = PIPE['x'], PIPE['y'], PIPE['r'], PIPE['z']; F = Flat(frame((0, y, -2.236), (-1, 0, 0), (0, 1, 0)))
    H = Shape([(-.152, -.062), (.152, -.062), (.146, .058), (-.146, .058)], .030); rows = [(H.ring(0), .0), (H.ring(-.002), -.004), (H.ring(-.004), -.120)]; F.rings([(H.ring(.008), -.004), (H.ring(.003), .001)] + rows, 'trim', SATIN, name='pipe housing', smooth=40)
    mask(F, H.ring(.007), -.004, [(sg * x, 0, r + .004, shift(F.frame(sg * x, 0, 0), 0, 0, .0)) for sg in (1, -1)], 'trim', 0x111214, gap=.001, sunk=-.030, name='pipe housing')
    for sg in (1, -1):
        q = tailpipe(frame((sg * x, y, z), (-1, 0, 0), (0, 1, 0)), r, long=.20, finish='black', wall=.0045, inner=.82)
        if sg > 0: GAME['exhausts'] = [tuple(q)]
        turned([(r + .0002, -.012), (r + .0008, -.001), (r - .0010, .0016), (r - .0044, .0006)], 'metal', 0xc3c8d0, frame((sg * x, y, z), (-1, 0, 0), (0, 1, 0)), name='pipes')


def under(s):
    T = back(s); D = dict(low=.112, run=.50, curve=1.75, finlow=.082, slot='trim', col=SATIN, finslot='trim', fincol=SATIN, lipw=.012, bolts=False); belly(s, T, 0, float(T.u(.64)), .1800, -1.72, floor=False)
    diffuser(T, .640, .1880, fins=(.182, .330, .485), **D)


# ---------------------------------------------------------------- the wing

def ducktail_(s): ducktail(deck(s, -1.80, -2.14, .74), .640, -1.930, -2.112, h=.052, over=.030, tip=.78)


def neck(x):
    """A swan neck: from the engine lid up and back over the main plane, with a slim second leg; brackets to both planes and the ram that turns the blade."""
    k = S.pick(1, 4, 8); up = [(-1.540, .968), (-1.690, 1.222), (-1.728, 1.272), (-1.780, 1.296), (-1.900, 1.306), (-2.030, 1.318), (-2.052, 1.300), (-2.040, 1.286), (-1.930, 1.268), (-1.800, 1.254), (-1.762, 1.232), (-1.744, 1.196), (-1.655, .925)]
    leg = [(-1.698, 1.082), (-1.724, 1.120), (-1.812, .866), (-1.772, .884)]; M = lambda t: frame((x - t / 2, 0, 0), (0, 0, -1), (0, 1, 0)); f = lambda o, r: ccw(np.array([(-z, y) for z, y in rounded(o, r, k)]))
    plate(f(up, [.004, .06, .04, .05, .2, .012, .008, .02, .1, .05, .02, .05, .004]), .026, 'trim', SATIN, M(.026), r=S.pick(0, .003, .005), seg=S.pick(1, 2, 3), name='necks'); plate(f(leg, .006), .018, 'trim', SATIN, M(.018), r=S.pick(0, .002, .003), seg=S.pick(1, 1, 3), name='necks')
    for o in ([(-1.800, 1.262), (-1.836, 1.266), (-1.832, 1.196), (-1.806, 1.196)], [(-1.930, 1.274), (-1.972, 1.280), (-1.956, 1.196), (-1.930, 1.196)], [(-1.986, 1.290), (-2.020, 1.296), (-2.012, 1.244), (-1.990, 1.244)]): plate(f(o, .004), .016, 'trim', SATIN, M(.016), r=S.pick(0, .001, .002), seg=1, name='necks')
    if S.LEVEL:
        tube([(x, 1.2440, -1.845), (x, 1.2440, -1.925)], .0115, 'trim', 0x232427, n=S.pick(5, 10, 26), name='necks'); tube([(x, 1.2440, -1.920), (x, 1.2470, -1.992)], .0045, 'metal', 0xb9bec6, n=S.pick(4, 8, 18), name='necks')
        for sg in (1, -1):
            for z, y in ((-1.795, 1.276), (-1.930, 1.288), (-2.012, 1.300), (-1.708, 1.215), (-1.640, 1.080)): hexbolt(frame((x + sg * .0131, y, z), (0, 0, -sg), (0, 1, 0)), .0050, .0024, 0x4a4d54)


def wing(s):
    """The blade is the only thing of bare carbon behind z -1.95 and above y 1.15: the game finds it by that and turns it about BLADE['pivot']."""
    Wing(.914, .262, 1.1720, -1.775, tilt=.085, thick=.105, camber=.060, te=.006, bow=-.004, slot='paint', col=0xffffff); Wing(.912, .186, 1.2380, -1.985, tilt=.170, thick=.090, camber=.060, te=.004, bow=.0, slot='carbon', col=CARB, name='wing blade')
    o = [(-1.742, 1.196), (-1.722, 1.108), (-1.760, 1.098), (-1.950, 1.104), (-2.080, 1.136), (-2.190, 1.206), (-2.202, 1.300), (-2.180, 1.316), (-1.930, 1.292), (-1.790, 1.246)]
    for sg in (1, -1):
        endplate(sg * .9180, o, [.04, .012, .02, .10, .10, .05, .016, .016, .2, .06], .0075, 'trim', SATIN, [(-1.850, 1.160), (-1.985, 1.150)]); neck(sg * .340)
    X = np.linspace(-.17, .17, S.pick(3, 9, 41)); T = deck(s, -1.80, -2.14, .74)


def build(s, c): lamps(s); apron(s); ducktail_(s)


def middle(s, c): lightbar(s); words(s); plate_(s); pipes(s); under(s); wing(s)
