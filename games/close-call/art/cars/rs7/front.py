"""The Vorsa RS7's face: the family's widest honeycomb grille without any chrome, flat lamps with twelve upright bars of light, and tall corner intakes with blades in them.
Shapes are drawn on the nose laid flat: u along the skin from the middle to the car's left, v height (see notes/parts.md)."""
from kit.parts import *

GAME = dict(lens=0x1a2027)                                   # smoked covers over dark lamps
BLACK_, MESH = 0x0c0d10, 0x17191e

GRILLE = Shape([(-.505, .2020), (.505, .2020), (.648, .4350), (.640, .4800), (.462, .6540), (-.462, .6540), (-.640, .4800), (-.648, .4350)], [.022, .022, .050, .050, .020, .020, .050, .050])
LAMP = Shape([(.594, .5930), (.900, .5800), (1.040, .5990), (1.126, .6830), (1.000, .6690), (.528, .6590)], [.009, .10, .040, .008, .12, .010])
INTAKE = Shape([(.704, .2160), (1.000, .2160), (1.058, .2700), (1.054, .5040), (.975, .5300), (.888, .4100), (.742, .3300)], [.016, .050, .030, .022, .024, .060, .024])
BARS = 12


def face(s): return nose(s, .125, .70)


def uprights(T, bars, d, h, slot, col, edge=None, name='lit'):
    """Upright blocks of light. bars: [(u, v of the foot, u, v of the head, width)], each a little pillow with its foot d proud of the paint and h high."""
    B, C = [], []; rows = [(1, 0, edge or col), (1, .70, col), (.70, 1, col)] if S.LEVEL == 2 else [(1, 0, col), (.85, 1, col)]
    for ua, va, ub, vb, w in bars:
        q = np.array([(ua - w / 2, va), (ua + w / 2, va), (ub + w / 2, vb), (ub - w / 2, vb)]); c = q.mean(0); i = min(w, vb - va) / 2
        for f, z, k in rows: e = np.array([[(-1, 1)[j in (0, 3)] * i * (1 - f), (1, -1)[j > 1] * i * (1 - f)] for j in range(4)]); B.append(np.concatenate([q + e, np.full((4, 1), d + z * h)], 1)); C += [lin(k)] * 4
    m = len(rows); F = [(a * 4 + j, a * 4 + (j + 1) % 4, a * 4 + 4 + (j + 1) % 4, a * 4 + 4 + j) for a in range(m - 1) for j in range(4)] + [tuple((m - 1) * 4 + j for j in range(4))]
    return T.part(np.concatenate(B), [tuple(b * m * 4 + j for j in f) for b in range(len(bars)) for f in F], slot, np.array(C), name=name, smooth=30)


def diamonds(M, size=.056, col=CHROME, slot='metal', name='emblem'):
    """The marque of the Vorsas, four linked diamonds, standing on M (z out): the R8's, on a flat plane."""
    r, step = size * .56, size * .78; base = dense(rounded([(r, 0), (0, r), (-r, 0), (0, -r)], r * .16, S.pick(1, 4, 9)), S.pick(.06, .014, .0022), True); e = size / .056
    prof = [(a * e, b * e) for a, b in ([(-.0036, -.0016), (.0036, -.0016), (.0037, .0002), (.0031, .0011), (.0022, .0016), (-.0022, .0016), (-.0031, .0011), (-.0037, .0002)] if S.LEVEL == 2 else [(-.0036, -.0012), (.0036, -.0012), (.0025, .0015), (-.0025, .0015)])]; R = M.to_3x3()
    for i in range(4):
        P = []
        for a, b in base:  # over on one crossing, under on the next
            w = sum((1 if (b > 0) == (sg > 0) else -1) * float(ease(1 - math.hypot(a - sg * step / 2, abs(b) - (r - step / 2)) / (r * .62))) for sg, end in ((1, 3), (-1, 0)) if i != end)
            P.append((M @ Vector(((i - 1.5) * step + a, b, (.0026 + .0013 * w) * e)))[:])
        sweep(P, prof, slot, col, closed=True, up=[(R @ Vector((0, 0, 1)))[:]] * len(P), name=name, smooth=40)


def rsbadge(M, size=.036, words='RS7', col=CHROME):
    """The sporting badge: two red slashes and the name, on a thin black plate."""
    lean, k = .22, size / .0375; b = S.LEVEL == 2; w = .0215 * len(words) + .008; q = lambda p, dx: [((dx + x + lean * (y - .5)) * .026 * k, (y - .5) * .026 * k) for x, y in p]
    if S.LEVEL: plate(ccw([((x + .30 * y * .5) * k, y * k) for x, y in ((-w * .5 - .024, -.0205), (w * .5 + .004, -.0205), (w * .5 + .004, .0205), (-w * .5 - .024, .0205))]), .0030, 'gloss', 0x0d0e12, M @ Matrix.Translation((0, 0, -.0030)), r=.0008, seg=1, name='badge')
    for i in (0, 1): plate(q([(0, 0), (.26, 0), (.26, 1), (0, 1)], (-w * .5 - .015) / .026 + i * .42), .0026, 'gloss', 0xd3121f, M, r=.0005 if b else 0, seg=1, name='badge')
    word(words, .0375 * k, .0028, 'metal', col, M @ Matrix.Translation(((.006) * k, 0, 0)), bold=.03, space=1.06, shear=lean, bevel=.0004 if b else 0, name='badge')


def lamps(s):
    T = face(s); lampbox(s, T, LAMP, deep=.070, wall=0x0d0f13, cover=0x36404a); b = S.LEVEL == 2; W = lambda t: float(np.interp(t, [0, .72, 1], [.6035, .5945, .6120]))   # the foot of the bars follows the lamp's lower edge
    # the dark tray: a sill below, a step in the middle, the housings of the low beams above it
    U = np.linspace(.600, 1.046, S.pick(5, 14, 40)); ledge(T, [(u, W((u - .600) / .446) + .0415) for u in U], .0060, -.0300, .0150, 0x20242b, steps=0)
    if S.LEVEL: panel(T, LAMP.ring(.007), -.0320, 'gloss', 0x0b0c10, step=S.pick(.1, .03, .016), true=False, name='lamp housing')
    bars = []
    for i in range(BARS):  # twelve bars, a little narrower and shorter towards the outside, leaning like the grille's flank
        t = i / (BARS - 1); u = .628 + .398 * t; v0 = W((u - .600) / .446) + .0040; h = .0315 - .0035 * t; bars.append((u + .0040, v0, u - .0040, v0 + h, .0128 - .0024 * t))
    uprights(T, bars, -.0300, .0120, 'head', ICE, EDGE)
    if S.LEVEL:  # each bar stands in a dark frame
        for a in (0, 1): uprights(T, [(ua + (a - .5) * .0300 + .0010, va, ub + (a - .5) * .0300 + .0010, vb, .0030) for ua, va, ub, vb, w in bars], -.0310, .0165, 'gloss', 0x1a1d23, name='lamp housing') if a or b else None
    for i, u in enumerate((.640, .735, .830, .925)):  # four flat modules above
        v = W((u - .600) / .446) + .0560; ledmodule(seat(s, T, u, v, .017, .012, aim=(.18, 0, 1)), .0360, .0072, 4 if i < 2 else 3, 1, fins=False)
    indicator(T, [(.985, .6585), (1.030, .6645), (1.078, .6735)], w=.0040, d=-.0150, h=.0024, pitch=.0100)
    if b:
        for u, v in ((.572, .6500), (1.062, .6480)): screw(T.frame(u, v, -.0315), .0026, 0x7d838d)


def intakes(s):
    """The corner intakes: the skin rolls in, fine honeycomb far back, two upright blades and a lower ledge in gloss black."""
    T = face(s); rolledcut(s, T, INTAKE); hole = rolled(T, INTAKE, roll=(.008, .009, .012), sink=.014, throat=.030, taper=.004, rim=.0045, deep=.045); c = S.pick(2.2, 1.55, 1) * .0215
    if S.LEVEL: honey(T, hole, c, c, -.0420, .010, .0014, 'hexup', MESH, name='mouth mesh')
    duct(T, hole, -.056, -.150, .010)
    n = S.pick(4, 10, 30); t = np.linspace(0, 1, n); up = lambda u0, v0, u1, v1, h, w: finon(T, [(u0 + (u1 - u0) * q + .008 * math.sin(PI * q), v0 + (v1 - v0) * q) for q in t], h, w, 'gloss', BLACK_, d=-.0400, foot=False, name='intake blades')
    up(.8880, .2640, .9010, .4060, .0290, .0085); up(.9740, .2640, .9870, .5080, .0320, .0085)   # they stand on the lower ledge and end in the upper edge
    finon(T, [(.7330 + .3060 * q, .2560 - .0060 * math.sin(PI * q)) for q in t], .0300, .0080, 'gloss', BLACK_, d=-.0400, foot=False, name='intake blades')


def grille(s):
    T = face(s); hole = rolled(T, GRILLE, (.0065, .0070, .0085), sink=.010, throat=.020, taper=.003, slot='gloss', col=BLACK_, rim=.0060, rimslot='gloss', rimcol=0x08090b, deep=.040)
    surround(T, GRILLE, [(-.0075, -.0010), (-.0072, .0014), (-.0058, .0024), (-.0008, .0022), (.0010, -.0004)] if S.LEVEL == 2 else [(-.0074, -.0006), (-.0058, .0022), (.0006, .0002)], 'gloss', BLACK_, name='grille frame')
    c = S.pick(1.75, 1, 1); honey(T, hole, .0600 * c, .0370 * c, -.0150, .022, S.pick(.0055, .0031, .0028), 'hex', MESH, dark=0x07080a, lift=.0048, close=.0050, tilt=.0036 if S.LEVEL else 0, name='grille mesh'); duct(T, hole, -.066, -.160, .010)
    if S.LEVEL:
        n = T.frame(0, .5650, -.0110); plate(rrect(.128, .0385, .012), .0060, 'gloss', 0x0a0b0e, n @ Matrix.Translation((0, 0, -.0040)), r=.001, seg=1, name='emblem'); diamonds(shift(n, 0, 0, .0020), .0660)
        rsbadge(T.frame(-.4130, .5480, -.0040), .036)
        if S.LEVEL == 2: core(Matrix.Translation((0, .415, 2.300)), .86, .34)
    else: diamonds(T.frame(0, .5650, -.0060), .0660)
    if S.LEVEL: uprightplate = rrect(.062, .0280, .008); M = T.frame(0, .3300, -.0130); plate(uprightplate, .0050, 'gloss', 0x101217, M, r=.0010, seg=1, name='radar'); plate(rrect(.054, .0215, .005), .0008, 'gloss', 0x07080a, shift(M, 0, 0, .0050), name='radar')


def lip(s):
    T = face(s); z = S.AXF + math.sqrt(S.ARCH ** 2 - (S.WR - .16) ** 2) + .014; u1 = float(T.uz(z))
    splitter(s, T, .1440, out=.040, corner=.036, rise=.030, rise_at=(.68, .92), back=.14, at=.160, thick=.0105, rim=BLACK_, u1=u1, stays=2 if S.LEVEL else 0)
    U = np.linspace(0, u1, S.pick(8, 24, 80)); k = 1 - .9 * ease((U - .86) / (u1 - .88)); rows = [(.1450, -.010), (.1455, .0120 * k), (.1500, .0150 * k), (.1580, .0145 * k), (.1700, .0072 * k), (.1790, .0010), (.1800, -.0012)]; loft(T, U, rows if S.LEVEL == 2 else rows[::2], 'gloss', BLACK_, name='chin', smooth=50)


def small(s):
    T = face(s)
    if not S.LEVEL: return
    sensor(s, T, .790, .5450, .0098); sensor(s, T, .690, .3750, .0098)


def build(s, c):
    rolledcut(s, face(s), GRILLE); lamps(s); intakes(s); lip(s); small(s)


def middle(s, c):
    grille(s)
    if S.LEVEL: T = face(s); lid(T, Shape([(-.752, .4900), (-.700, .4900), (-.700, .5420), (-.752, .5420)], .010))
