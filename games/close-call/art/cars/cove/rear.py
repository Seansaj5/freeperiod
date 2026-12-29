"""The Cove 92's tail: four round lamps in a ribbed black band that runs from corner to corner, the plate between them, the rubbing strip under it, a plain
bumper with a black apron and two round pipes, and a small ducktail with the third brake lamp in its edge."""
from kit.parts import *

PANEL = Shape([(-.985, .5720), (.985, .5720), (.975, .7850), (-.975, .7850)], [.022, .022, .030, .030])
LAMPS = [(.7850, .6785, .0800, 'amber', .40), (.5650, .6785, .0800, 'white', .10)]    # u, v, radius, middle, how far it looks outwards
APRON = Shape([(-.700, .1960), (.700, .1960), (.640, .3150), (-.640, .3150)], [.004, .004, .040, .040])
PIPE = dict(u=.500, v=.1950, r=.0430)                       # they hang under the edge of the bumper
GAME = dict(exhausts=[(.500, .1950, -2.140, .0380)])


def back(s): return tail(s, .200, .860)


def units(s): T = back(s); return [(u, v, r, seat(s, T, u, v, r, .0060, aim=(o, 0, -1))) for u, v, r, _, o in LAMPS]


def lamp(M, r, mid):
    """A round lamp of pressed glass: a bright bezel, a broad outer ring of light cut into wedges and grooves, a darker inner ring, a small lamp in the middle."""
    n = sides(r); b = S.LEVEL == 2; low = S.LEVEL == 0; DK, MD, IN = 0x4a040a, RUBY, 0x8c0c18
    turned([(r, -.050), (r, -.0010), (r * .990, .0024), (r * .968, .0036), (r * .950, .0022), (r * .942, -.0040)] if b else [(r, -.03), (r, 0), (r * .970, .0036), (r * .942, -.0040)], 'metal', 0x9aa1ab, M, n, name='lamp rings')
    def glass(f0, f1, k, z0, z1, top, dark):
        rows, cols = [], []
        for i in range(k):
            for t, up, c in ((0, 0, dark), (.22, .0013, top), (.78, .0013, top)): f = f0 + (f1 - f0) * (i + t) / k; rows.append((r * f, z0 + (z1 - z0) * (i + t) / k + up)); cols.append(c)
        turned(rows + [(r * f1, z1)], 'tail', cols + [dark], M, n, name='lit', smooth=50); return z1
    z = glass(.940, .665, S.pick(1, 2, 5), -.0010, .0035, MD, DK); turned([(r * .665, z), (r * .655, z + .0018), (r * .630, z + .0018), (r * .620, -.0060)], 'metal', 0x9aa1ab, M, n, name='lamp rings')
    z = glass(.620, .355, S.pick(1, 2, 5), -.0060, -.0030, IN, DK); q = r * .355; turned([(q, z), (q * .97, z + .0040), (q * .86, z + .0040), (q * .80, z - .0020)] if b else [(q, z), (q * .92, z + .004), (q * .8, z)], 'metal', CHROME, M, n, name='lamp rings'); middle_(shift(M, 0, 0, z - .002), q * .80, mid, RUBY)
    if not low:                                                                    # the wedges: thin dark ribs across the outer ring
        k = S.pick(0, 20, 36); V, F = [], []; X = np.array(M.to_3x3()); o = np.array(M.translation)
        for i in range(k):
            a = TAU * (i + .5) / k; d, e = np.array((math.cos(a), math.sin(a), 0)), np.array((-math.sin(a), math.cos(a), 0)); j = len(V)
            V += [o + X @ (d * r * f + e * w_ * .00085 + (0, 0, h)) for f, h in ((.930, .0012), (.675, .0050)) for w_ in (-1, 1)]; F.append((j, j + 1, j + 3, j + 2))
        p = Part(np.array(V), F, 'tail', DK, name='lamp ribs'); turn_out(p, o + X @ np.array((0, 0, 1.0)))


def lamps(s):
    T = back(s); opening(s, T, across(PANEL), depth=.018, roll=.0030, slot='paint', col=0xffffff, name='lamp seal'); us = units(s); GAME['tailglow'] = [[*M.translation[:2], M.translation[2] - .010] for _, _, _, M in us]   # (counted by the packer, the third brake lamp would draw them inwards)
    for (u, v, r, M), (_, _, _, mid, _) in zip(us, LAMPS): lamp(M, r, mid)


def band(s):
    """The black band with its ribs; the plate stands on it."""
    T = back(s); us = units(s); M2 = Matrix.Diagonal((-1, 1, 1, 1)); both = us + [(-u, v, r, M2 @ M @ M2) for u, v, r, M in us]
    mask(T, PANEL, -.0130, both, 'trim', 0x0e0f12, gap=.0024, edge=.0030, sunk=-.012, inset=.0010, face=-.0020, reach=.30, step=S.pick(.07, .018, .0100), name='lamp panel')
    n = S.pick(5, 9, 9); y0, y1 = .5890, .7680
    for y in np.linspace(y0, y1, n):
        U = .948 - .004 * abs(y - .68) / .1; cuts_ = sorted([(u - math.sqrt(max(0, (r + .0075) ** 2 - (y - v) ** 2)), u + math.sqrt(max(0, (r + .0075) ** 2 - (y - v) ** 2))) for u, v, r, _ in both if abs(y - v) < r + .0075]); a = -U; runs = []
        for lo, hi in cuts_: runs.append((a, lo)); a = hi
        runs.append((a, U))
        for a, e in runs:
            if e - a > .012: ribbon(T, [(u, y) for u in np.linspace(a, e, max(2, int((e - a) / S.pick(.12, .026, .018))))], bar(.0100, .0062, .0022, -.0134) if S.LEVEL else [(-.005, -.0134), (0, -.0070), (.005, -.0134)], 'gloss', 0x15161a, name='lamp ribs')
    M = T.frame(0, .6780, .0010); box((0, 0, -.006), (.330, .176, .012), 'gloss', 0x0b0c0f, r=.004, seg=S.pick(1, 2, 4), M=M, name='plate holder')
    numberplate(M, 'KEYS', top='FLORIDA', bottom='COVE 92', line=0xff4676, topink=0x55e6dc, rim=0x15171b, w=.1525, h=.0740, size=.088); platelamps(T.frame(0, .7730, -.0040), .075)


def words(s):
    T = back(s); wordmark(T, .600, .4640, 'COVE 92', .0460, .0026, 'metal', 0xb4b9c2, 0, bold=.010, space=1.18, shear=.22, bevel=.0005); wordmark(T, -.600, .4640, 'TURBO', .0460, .0026, 'metal', 0xb4b9c2, 0, bold=.010, space=1.57, shear=.22, bevel=.0005)


def pipe_at(s): p = back(s).at(PIPE['u'], .3000, 0.0); return frame((PIPE['u'], PIPE['v'], p[2] - .006), (-1, 0, 0), (0, 1, 0))


def reflex(T, shape):
    """A plain ruby reflector in a black frame (the kit's has a clear face that goes pale under a bright sky)."""
    surround(T, shape, [(-.0022, -.002), (-.0022, .0024), (-.0014, .0034), (-.0002, .0034), (.0004, .0022), (.0006, 0)] if S.LEVEL == 2 else [(-.0022, -.001), (-.0012, .0032), (.0004, .0008)], 'gloss', 0x0b0c0f, name='reflectors'); panel(T, shape.ring(.0002), .0010 + S.pick(.003, 0, 0), 'gloss', 0x8a0c18, true=False, name='reflectors', step=S.pick(.035, .035, .014))
    if S.LEVEL == 2: pillows(T, shape.ring(.0012), .0026, .0011, .0009, 'gloss', 0xa81020, 0x7a0a14, 1, name='reflectors')


def apron(s):
    T = back(s); panel(T, Shape([(.480, .2060), (.830, .2060), (.830, .3300), (.480, .3300)], .0040), -.0235, 'trim', 0x0b0c0e, true=False, name='belly', step=S.pick(.045, .035, .025))   # behind the apron's slanting end, where you could look through beside it
    for u in (.725, .775): w = T.at(u, .2600, -.020); Part([(w[0], .216, -1.720), (w[0], .325, -1.720), (w[0], .325, w[2]), (w[0], .216, w[2] + .012)], [(0, 1, 2, 3)], 'trim', 0x0b0c0e, name='belly')   # (looks towards the middle of the car)
    opening(s, T, across(APRON), depth=.022, slot='trim', col=0x15161b, roll=.0040, name='lower lips'); r = PIPE['r']; M = pipe_at(s); n0 = len(Part.all); GAME['exhausts'] = [tailpipe(M, r, long=.24, finish='steel', wall=.0045, inner=.82)]
    for p in Part.all[n0:]: p.C = p.C * (1 - .93 * np.clip((p.V[:, 2] - M.translation[2] - .045) / .035, 0, 1))[:, None]   # only the tip shines: the pipe behind it is sooty
    P_ = np.array(T.at(np.linspace(.58, .955, S.pick(4, 8, 14)), .2400, -.012)); Q = P_.copy(); Q[:, 2] = np.maximum(P_[:, 2], -1.715); g_ = grid(np.array([P_, Q]), 'trim', 0x0b0c0e, name='belly'); a, b, c_ = (Vector(g_.V[i]) for i in g_.F[len(g_.F) // 2][:3]); g_.F = g_.F if (b - a).cross(c_ - b).y < 0 else [f[::-1] for f in g_.F]   # closes the corner of the bumper from below
    Part([(0, .115, -1.718), (0, .300, -1.718), (.720, .300, -1.718), (.720, .115, -1.718)], [(0, 1, 2, 3)], 'trim', 0x0b0c0e, name='belly')   # and a wall in front of it, so that nobody looks into the painted inside
    belly(s, T, 0, .70, .2400, -1.76, up=.010, meet=(.1055, -1.70)); reflex(T, Shape([(.690, .3480), (.860, .3480), (.860, .3780), (.690, .3780)], .0050))


def apron_(s):
    T = back(s)
    mask(T, APRON, -.0160, [], 'trim', 0x0e0f12, gap=.001, edge=.0040, sunk=-.035, inset=.0020, face=-.001, reach=.40, name='apron', step=S.pick(.08, .020, .011))
    for y in np.linspace(.222, .290, S.pick(2, 4, 4)): ribbon(T, [(a, y) for a in np.linspace(-.560, .560, S.pick(4, 16, 48))], bar(.0090, .0060, .0020, -.0165) if S.LEVEL else [(-.0045, -.0165), (0, -.0100), (.0045, -.0165)], 'gloss', 0x15161a, name='apron')


def duck(s):
    T = deck(s, -2.112, -1.70, .84); ducktail(T, .650, -1.955, -2.100, h=.032, over=.014, tip=.60)


def stop(s):
    T = back(s); P = [T.skin.hit((x, .905, -4), (0, 0, 1)) for x in np.linspace(-.21, .21, S.pick(3, 9, 31))]
    brakelight([Vector((x, .9215, -2.1165)) for x in np.linspace(-.21, .21, S.pick(3, 9, 31))], .0060, 34)


def build(s, c): lamps(s); apron(s); duck(s)


def middle(s, c):
    band(s); apron_(s); stop(s)
    if S.LEVEL: words(s)
