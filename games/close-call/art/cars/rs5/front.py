"""The Vorsa RS5's face: the family's six-sided honeycomb mouth, lower and wider than the others', a slim slot with three openings above it, wedge lamps in which
arrows of light point outwards between dark blades, and corner intakes cut on the slant. The arrow comes back in the tail lamps.
Shapes are drawn on the nose laid flat: u along the skin from the middle to the car's left, v height (see notes/parts.md)."""
from kit.parts import *

GAME = dict(lens=0x1c232b)                                   # smoked covers over dark lamps
BLACK_, MESH = 0x0c0d10, 0x17191e

GRILLE = Shape([(-.520, .1860), (.520, .1860), (.640, .4180), (.632, .4560), (.505, .5980), (-.505, .5980), (-.632, .4560), (-.640, .4180)], [.020, .020, .036, .036, .018, .018, .036, .036])
SLOTS = [Shape([(-.118, .6270), (.118, .6270), (.122, .6490), (-.122, .6490)], .0050), Shape([(.142, .6270), (.372, .6245), (.352, .6465), (.146, .6490)], .0050)]
LAMP = Shape([(.612, .5580), (.800, .5400), (1.046, .5560), (1.118, .6500), (.960, .6440), (.548, .6330)], [.010, .080, .030, .009, .14, .010])
INTAKE = Shape([(.700, .2000), (1.000, .2000), (1.070, .2460), (1.076, .4600), (1.022, .4860), (.800, .4080), (.742, .3300)], [.016, .050, .030, .018, .022, .040, .040])


def face(s): return nose(s, .125, .668)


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


def rsbadge(M, size=.036, words='RS5', col=CHROME):
    """The sporting badge: two red slashes and the name, on a thin black plate."""
    lean, k = .22, size / .0375; b = S.LEVEL == 2; w = .0215 * len(words) + .008; q = lambda p, dx: [((dx + x + lean * (y - .5)) * .026 * k, (y - .5) * .026 * k) for x, y in p]
    M = M if S.LEVEL else M @ Matrix.Translation((0, 0, .0022))                  # (the light skin is coarse: the letters would sink into it)
    plate(ccw([((x + .30 * y * .5) * k, y * k) for x, y in ((-w * .5 - .024, -.0205), (w * .5 + .004, -.0205), (w * .5 + .004, .0205), (-w * .5 - .024, .0205))]), .0030, 'gloss', 0x0d0e12, M @ Matrix.Translation((0, 0, -.0030)), r=.0008, seg=1, name='badge')
    for i in (0, 1): plate(q([(0, 0), (.26, 0), (.26, 1), (0, 1)], (-w * .5 - .015) / .026 + i * .42), .0026, 'gloss', 0xd3121f, M, r=.0005 if b else 0, seg=1, name='badge')
    word(words, .0375 * k, .0028, 'metal', col, M @ Matrix.Translation(((.006) * k, 0, 0)), bold=.03, space=1.06, shear=lean, bevel=.0004 if b else 0, name='badge')


def arrows(T, at, d, h, slot, col, edge, w=.0085, deep=.0190, tall=.0480, dark=0x14161b, blades=True):
    """Arrows of light. at: [(u, v of the point, size)]; each is a chevron that points outwards: tall high, its point deep ahead of its ends, w thick; between them dark blades of the same form."""
    b = S.LEVEL == 2
    for u, v, k in at:
        t, dp = tall * k / 2, deep * k; path = [(u - dp, v - t), (u, v), (u - dp, v + t)]
        prof = [(-.5, 0), (-.46, .60), (-.30, .92), (0, 1), (.30, .92), (.46, .60), (.5, 0)] if b else [(-.5, 0), (-.34, .9), (.34, .9), (.5, 0)] if S.LEVEL else [(-.5, .3), (0, 1), (.5, .3)]
        p = ribbon(T, path, [(x * w * k, d + y * h) for x, y in prof], slot, col, name='lit')
        if b and p is not None: j = np.arange(len(p.V)) % len(prof); q = (j == 0) | (j == len(prof) - 1); p.C[q] = lin(edge)
        if blades and S.LEVEL: x = w * k * .5 + .0062; ribbon(T, [(a + x, c) for a, c in path], [(-.0016, d - .006), (-.0012, d + h * 1.5), (.0012, d + h * 1.5), (.0016, d - .006)], 'gloss', dark, name='lamp housing')


def lamps(s):
    T = face(s); lampbox(s, T, LAMP, deep=.068, wall=0x0d0f13, cover=0x36404a); b = S.LEVEL == 2
    lo = lambda u: float(np.interp(u, [.612, .800, 1.046], [.5580, .5440, .5560])); hi = lambda u: float(np.interp(u, [.548, .960, 1.118], [.6330, .6440, .6500]))
    if S.LEVEL: panel(T, LAMP.ring(.007), -.0330, 'gloss', 0x0b0c10, step=S.pick(.1, .03, .016), true=False, name='lamp housing')
    # a line of light along the lower edge that ends in the first arrow; five arrows to the corner, a little smaller each
    A_ = [(.878 + i * .0400, lo(.878 + i * .0400) + .0490 - i * .0004, 1.0 - i * .045) for i in range(5)]
    arrows(T, A_, -.0300, .0120, 'head', ICE, EDGE, w=.0098, deep=.0200, tall=.0560)
    lightline(T, [(.632, lo(.632) + .0135), (.720, lo(.72) + .0125), (.800, lo(.80) + .0125), (.858, lo(.858) + .0205)], w=.0085, d=-.0290, h=.0100)
    for i, (u, a) in enumerate(((.655, .0150), (.728, .0165), (.802, .0175))):   # three flat modules above, under dark blades
        v = (lo(u) + hi(u)) / 2 + .0135; ledmodule(seat(s, T, u, v, a * 1.4, .014, aim=(.16, 0, 1)), a * 1.85, a * .80, 4, 2 if b else 1, fins=False)
    if S.LEVEL:  # the dark blades: they lie over the modules like half-closed lids and run out behind the arrows
        for dv, w_ in ((-.0150, .0085), (-.0290, .0030)): U = np.linspace(.585 if dv > -.02 else .600, .850, S.pick(4, 12, 40)); ledge(T, [(u, hi(u) + dv) for u in U], w_, -.0330, .0190, 0x1b1f26, steps=0)
    indicator(T, [(.900, hi(.90) - .0085), (1.000, hi(1.0) - .0090), (1.082, hi(1.082) - .0100)], w=.0042, d=-.0150, h=.0024, pitch=.0100)
    if b:
        for u, v in ((.585, .6250), (1.070, .5900)): screw(T.frame(u, v, -.0325), .0026, 0x7d838d)


def intakes(s):
    """The corner intakes: the skin rolls in, fine honeycomb far back, one broad blade that climbs outwards with the upper edge, and a small upright one."""
    T = face(s); rolledcut(s, T, INTAKE); hole = rolled(T, INTAKE, roll=(.008, .009, .012), sink=.014, throat=.030, taper=.004, rim=.0045, deep=.045); c = S.pick(2.2, 1.55, 1) * .0215
    if S.LEVEL: honey(T, hole, c * 1.2, c * .8, -.0420, .010, .0014, 'hex', MESH, name='mouth mesh')
    duct(T, hole, -.056, -.150, .010); t = np.linspace(0, 1, S.pick(4, 10, 30))
    up = lambda u0, v0, u1, v1, h, w, sag=.0: finon(T, [(u0 + (u1 - u0) * q, v0 + (v1 - v0) * q - sag * math.sin(PI * q)) for q in t], h, w, 'gloss', BLACK_, d=-.0400, foot=False, name='intake blades')
    up(.7100, .2500, 1.0680, .3560, [-.0200, -.0100, -.0100, -.0180], .0100, .010); up(.7340, .3080, 1.0700, .4160, [-.0220, -.0120, -.0120, -.0200], .0080, .008)   # (their edges stay 1 cm behind the paint, their ends run into the walls)


SLOT = dict(roll=(.0030, .0030, .0040), sink=.004, throat=.012, taper=.0006, rim=None)


def slotfill(T, q): h = rolled(T, q, **SLOT); duct(T, h, -.012, -.050, .002)
def slots(s): T = face(s); [rolledcut(s, T, q) for q in SLOTS]; slotfill(T, SLOTS[1])


def grille(s):
    T = face(s); hole = rolled(T, GRILLE, (.0065, .0070, .0085), sink=.010, throat=.020, taper=.003, slot='gloss', col=BLACK_, rim=.0060, rimslot='gloss', rimcol=0x08090b, deep=.040); slotfill(T, SLOTS[0])
    surround(T, GRILLE, [(-.0095, -.0010), (-.0092, .0020), (-.0070, .0034), (-.0008, .0028), (.0010, -.0004)] if S.LEVEL == 2 else [(-.0094, -.0006), (-.0070, .0032), (.0006, .0002)], 'gloss', BLACK_, name='grille frame')
    c = S.pick(1.75, 1, 1); honey(T, hole, .0520 * c, .0310 * c, -.0150, .022, S.pick(.0055, .0030, .0027), 'hex', MESH, dark=0x07080a, lift=.0044, close=.0048, tilt=.0034 if S.LEVEL else 0, name='grille mesh'); duct(T, hole, -.066, -.160, .010)
    if S.LEVEL:
        n = T.frame(0, .5330, -.0110); plate(rrect(.094, .0300, .010), .0060, 'gloss', 0x0a0b0e, n @ Matrix.Translation((0, 0, -.0010)), r=.001, seg=1, name='emblem'); diamonds(shift(n, 0, 0, .0052), .0480)
        rsbadge(T.frame(-.4060, .5250, -.0010), .034)
        if S.LEVEL == 2: core(Matrix.Translation((0, .390, 2.150)), .84, .30)
        M = T.frame(0, .2920, -.0060); plate(rrect(.056, .0250, .008), .0050, 'gloss', 0x101217, M, r=.0010, seg=1, name='radar'); plate(rrect(.048, .0190, .005), .0008, 'gloss', 0x07080a, shift(M, 0, 0, .0050), name='radar')
    else: diamonds(T.frame(0, .5330, -.0060), .0480)


def lip(s):
    T = face(s); z = S.AXF + math.sqrt(S.ARCH ** 2 - (S.WR - .16) ** 2) + .014; u1 = float(T.uz(z))
    splitter(s, T, .1420, out=.042, corner=.036, rise=.026, rise_at=(.66, .92), back=.14, at=.158, thick=.0105, rim=BLACK_, u1=u1, stays=2 if S.LEVEL else 0)
    U = np.linspace(0, u1, S.pick(8, 24, 80)); k = 1 - .9 * ease((U - .84) / (u1 - .86)); rows = [(.1430, -.010), (.1435, .0110 * k), (.1480, .0140 * k), (.1550, .0135 * k), (.1650, .0066 * k), (.1730, .0010), (.1740, -.0012)]; loft(T, U, rows if S.LEVEL == 2 else rows[::2], 'gloss', BLACK_, name='chin', smooth=50)


def small(s):
    T = face(s)
    if not S.LEVEL: return
    sensor(s, T, .765, .4900, .0092); sensor(s, T, .668, .3400, .0092)


def build(s, c):
    rolledcut(s, face(s), GRILLE); lamps(s); intakes(s); slots(s); lip(s); small(s)


def middle(s, c): grille(s)
