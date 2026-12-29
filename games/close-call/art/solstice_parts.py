"""The pieces that go into and onto the Solstice R's body: lamps, meshes, strakes, engine, tail, aero, mirrors, wheels."""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *

BLACK, INK, GOLD, GOLDL, STEEL, EMBER = 0x0d0e12, 0x07080a, 0xb08d52, 0xe3c890, 0xb9c0c8, 0xff5a24
WHITE, RED, AMBER = 0xeaf3ff, 0xff1626, 0xff8a1c
AXF, AXR, WR, HL = 1.344, -1.395, 0.355, 2.302
SV, FV, RV, TV = SideView(), FrontView(), FrontView(-1), TopView()
LOW = False  # the light version for slow computers leaves the smallest pieces out

AERO = [(-.5, .0), (-.46, .05), (-.25, .10), (.1, .11), (.42, .05), (.5, .0), (.42, -.03), (0, -.05), (-.4, -.04)]  # a wing section, 1 long


def foil(chord, thick, tilt=0.0):
    c, s = math.cos(tilt), math.sin(tilt)
    return [((x * c - y * s * thick / chord) * chord, (x * s + y * c * thick / chord) * chord) for x, y in [(a, b * 6) for a, b in AERO]]


def surf(skin, view, q, off=(0, 0, 0)):
    o = view.at(q); return (skin.hit(o - view.d * 4, view.d) or skin.near(o)) + Vector(off)


def lampwork(s, hv, lamp):
    """Two light blades and three hexagon projectors under a clear cover."""
    b = pchip([0, .33, .72, 1], [hv.uv(Vector(p))[0] for p in lamp[:4]]), pchip([0, .33, .72, 1], [hv.uv(Vector(p))[1] for p in lamp[:4]])
    t = pchip([0, .33, .72, 1], [hv.uv(Vector(p))[0] for p in lamp[7:3:-1]]), pchip([0, .33, .72, 1], [hv.uv(Vector(p))[1] for p in lamp[7:3:-1]])
    at = lambda u, k: (float(b[0](u)) * (1 - k) + float(t[0](u)) * k, float(b[1](u)) * (1 - k) + float(t[1](u)) * k)
    def line(us, ks, w, deep, slot='head', col=WHITE, h=.004):
        P = [surf(s, hv, at(u, k)) for u, k in zip(us, ks)]; N = [s.normal(p) for p in P]
        P = [p - n * deep for p, n in zip(P, N)]
        sweep(P, rounded([(-w / 2, -h), (w / 2, -h), (w / 2, h * .5), (-w / 2, h * .5)], .0015, 2), slot, col, up=[n[:] for n in N])
    n = 9 if LOW else 26
    line(np.linspace(.035, .965, n), [.20 + .02 * math.sin(i) * 0 for i in range(n)], .0095, .016)
    line(np.linspace(.60, .955, n), np.interp(np.linspace(0, 1, n), [0, .25, 1], [.46, .74, .72]), .0062, .016)
    line(np.linspace(.03, .97, n), [.20] * n, .020, .023, 'gloss', 0x262a31, .003)
    for u, k in ((.235, .56), (.385, .60), (.53, .50)):
        p = surf(s, hv, at(u, k)) + Vector((-.006, -.004, -.026))
        M = frame(p, (0, 1, 0), Vector((0, 1, 0)).cross(Vector((.22, .10, 1))) * -1)
        M = frame(p, Vector((1, 0, -.22)), (0, 1, 0))
        r = .0165 if u < .5 else .0145
        lathe([(r * 1.32, -.016), (r * 1.32, .005), (r * 1.18, .009), (r, .004), (r * .92, -.004)], 6, 'metal', 0x8d949e, M, smooth=20)
        lathe([(r * .94, -.004), (r * .7, .003), (0, .006)], 6 if LOW else 12, 'gloss', 0x3a4658, M)
        lathe([(r * .46, .0035), (r * .3, .0065), (0, .0075)], 8, 'head', WHITE, M)
    if not LOW:  # a maker's mark along the housing
        p = surf(s, hv, at(.70, .46)); n_ = s.normal(p)
        text('SOLSTICE', .012, .0006, 'metal', 0x9aa3af, frame(p - n_ * .030, Vector((.62, .22, -.75)), n_.cross(Vector((.62, .22, -.75)))), space=1.25, res=1)


def nosework(s, corner, mouth, P):
    dep = lambda d: (lambda q, k: surf(s, FV, q, (0, 0, -d + k)))
    comb(corner, .021, .0042, dep(.095)); comb(mouth, .021, .0042, dep(.075))
    # blind panels behind the mesh
    for o, d in ((corner, .127), (mouth, .097)):
        lo, hi = o.min(0) - .01, o.max(0) + .01
        G = [[surf(s, FV, (x, y), (0, 0, -d)) for x in np.linspace(max(0, lo[0]), min(.90, hi[0]), 7)] for y in np.linspace(lo[1], hi[1], 4)]
        grid(np.array([[v[:] for v in r] for r in G]), 'trim', 0x050507)
    def blade(q, deep, prof, slot, col, up=(0, 1, 0), **kw):
        pts = [surf(s, FV, x, (0, 0, -deep)) for x in dense(q, .03)]
        return sweep(pts, prof, slot, col, up=up, **kw)
    # two fins across each corner intake, one body-coloured blade standing in it
    for v, dv, tilt in ((.318, .030, .10), (.238, .022, .06)):
        a, b = span(corner, v)[0], span(corner, v + dv)[1]
        blade([(a + .006, v), (b - .050, v + dv)], .034, foil(.055, .010, tilt), 'gloss', 0x15171c)
    prof = rounded([(-.010, -.045), (.010, -.045), (.007, .012), (-.007, .012)], .004, 3)
    pts = [surf(s, FV, q, (0, 0, -.020)) for q in spline([(.612, .405), (.590, .33), (.600, .25), (.640, .176)], 5)]
    sweep(pts, prof, 'paint', P, up=(0, 0, 1))
    # the upright light at the outer edge: the old car's signature, kept
    pts = [surf(s, FV, q, (-.004, 0, -.012)) for q in dense([(.868, .388), (.862, .30), (.846, .222)], .03)]
    sweep(pts, rounded([(-.0055, -.006), (.0055, -.006), (.0055, .004), (-.0055, .004)], .002, 2), 'head', WHITE, up=(.35, 0, 1))
    sweep(pts, rounded([(-.012, -.016), (.012, -.016), (.012, -.004), (-.012, -.004)], .003, 2), 'gloss', 0x1c1f25, up=(.35, 0, 1))
    # mouth: a blade, and the radar's flat cover in the middle
    blade([(0, .232), (.375, .226)], .022, foil(.05, .011, .05), 'gloss', 0x16181d)
    box((0, .258, HL - .052), (.15, .032, .02), 'gloss', 0x0b0c10, r=.006)
    # the badge on the nose, and a camera under it
    c = surf(s, FV, (0, .437)); n = s.normal(c)
    badge(frame(c + n * .001, (1, 0, 0), Vector((0, 1, 0))), .030)
    # side markers
    q, m = s.drape(dense([(1.80, .505), (1.70, .540)], .02), SV); trail(q, m, .012, 'head', AMBER, lift=.0, h=.003); trail(q, m, .020, 'gloss', INK, lift=-.001, h=.002)


def badge(M, r):
    """A hexagon with three slashes: the Solstice mark."""
    lathe([(r * 1.0, -.002), (r * 1.0, .003), (r * .93, .0052), (r * .86, .0045)], 6, 'metal', 0xd6dae0, M @ Matrix.Rotation(PI / 6, 4, 'Z'), smooth=20)
    lathe([(r * .87, .0044), (0, .0044)], 6, 'gloss', 0x101217, M @ Matrix.Rotation(PI / 6, 4, 'Z'))
    for i, col in ((-1, 0xf3f4f6), (0, 0xf3f4f6), (1, EMBER)):
        h = r * (.92 - abs(i) * .22)
        plate([(i * r * .40 - r * .20 - r * .095, -h / 2), (i * r * .40 - r * .20 + r * .095, -h / 2), (i * r * .40 + r * .20 + r * .095, h / 2), (i * r * .40 + r * .20 - r * .095, h / 2)], .0018, 'trim' if i > 0 else 'metal', col, M @ Matrix.Translation((0, 0, .0044)))


def hoodwork(s, vent, piece, P):
    s.patch(piece, 'trim', 0x050507, shift=Vector((0, -.93, .36)) * .066)
    for z0, z1, x0, x1 in ((1.775, 1.835, .118, .492), (1.690, 1.735, .118, .488), (1.605, 1.625, .125, .480)):
        pts = [surf(s, TV, q, (0, -.015, 0)) for q in dense([(x0, z0), (x1, z1)], .05)]
        sweep(pts, foil(.075, .007, .30), 'carbon', 0xffffff, up=(0, 1, 0))
    # a fine crease of trim down the middle of the hood: the camera wash cover and two jets
    for x in (.24,):
        p = surf(s, TV, (x, 1.33)); box(p[:], (.05, .008, .016), 'trim', 0x101216, r=.003)


def span(outline, v):
    """Where a level line enters and leaves an outline."""
    L = np.asarray(outline); xs = []
    for a, b in zip(L, np.roll(L, -1, 0)):
        if (a[1] > v) != (b[1] > v): xs.append(a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]))
    return min(xs), max(xs)


def ductwork(s, duct, piece, P):
    """Behind the doors: a deep duct, the radiator, and five strakes across it in the paint."""
    In = Vector((-.80, 0, -.60))
    s.patch(piece, 'trim', 0x050507, shift=In * .146)
    comb(duct, .0235, .0045, lambda q, k: surf(s, SV, q) + In * (.115 - k))
    for y in (.332, .424, .516, .608, .700):
        z0, z1 = span(duct, y)
        pts = [surf(s, SV, (z, y), (-.012, 0, 0)) for z in np.linspace(z0 - .004, z1 + .004, 5 if LOW else 12)]
        N = [(0, 1, 0)] * len(pts)
        sweep(pts, rounded([(.042, -.007), (-.004, -.0095), (-.004, .0095), (.042, .007)], [.004, .006, .006, .004], 3), 'paint', P, up=N)
        sweep([p + Vector((-.030, 0, 0)) for p in pts], rounded([(.040, -.004), (-.016, -.0085), (-.016, .0085), (.040, .004)], .003, 2), 'gloss', 0x0c0d11, up=N)
    # a carbon guide vane at the leading edge
    pts = [surf(s, SV, q, (-.004, 0, 0)) for q in spline([(-.415, .275), (-.565, .505), (-.485, .745)], 7)]
    sweep(pts, rounded([(-.006, -.05), (.006, -.05), (.004, .006), (-.004, .006)], .002, 2), 'carbon', 0xffffff, up=(1, 0, 0))


def tailwork(s, panel, ppiece, low, lpiece, P):
    In = (0, 0, .0725)
    s.patch(ppiece, 'trim', 0x050507, shift=In)
    zone = rounded([(-.02, .690), (.475, .690), (.375, .500), (-.02, .500)], .02)
    comb(zone, .0235, .0046, lambda q, k: surf(s, RV, q, (0, 0, .052 - k)))
    def strip(q, w, deep, slot, col, h=.005, n=.03):
        pts = [surf(s, RV, x, (0, 0, deep)) for x in dense(q, n)]
        return sweep(pts, rounded([(-w / 2, -h), (w / 2, -h), (w / 2, h), (-w / 2, h)], min(w, h) * .4, 2), slot, col, up=(0, 0, -1))
    # one blade of light right across, folding back on itself at each end
    hook = rounded([(0, .8185), (.60, .817), (.835, .798), (.888, .768), (.866, .712), (.795, .697), (.545, .681)], [0, .3, .05, .012, .012, .05, 0], 5)
    strip(hook, .0125, .016, 'tail', RED); strip(hook, .030, .027, 'gloss', 0x15161b, .007)
    inner = [(0, .7945), (.60, .793), (.812, .777), (.838, .766)]
    strip(inner, .0045, .020, 'tail', RED, .003)
    # a row of hexagon lamps between the blades
    for i in range(6):
        x, y = .575 + i * .0465, .742 - i * .0012 + (.0135 if i % 2 else -.0135)
        F = frame(surf(s, RV, (x, y), (0, 0, .030)), (-1, 0, 0), (0, 1, 0)); r = .0205
        lathe([(r * 1.2, -.012), (r * 1.2, .004), (r * 1.05, .0065), (r * .95, .003)], 6, 'gloss', 0x24262d, F, smooth=20)
        lathe([(r * .95, .002), (r * .5, .004), (0, .004)], 6, 'tail', (0xd81426, 0x8d0d1c)[i % 2], F, smooth=20)
    # twin exhausts, high in the middle
    x, y = .124, .572; z = surf(s, RV, (x, y))[2]
    M = Matrix.Translation((x, y, z - .004)) @ Matrix.Rotation(PI, 4, 'Y')
    n = 14 if LOW else 40; hexa = lambda a: .93 / math.cos((a % (TAU / 6)) - TAU / 12)
    lathe([(.076, -.06), (.082, .010), (.087, .020), (.084, .026), (.074, .022), (.069, .010)], n, 'metal', 0x51545c, M, shape=hexa, smooth=30)
    lathe([(.0635, -.10), (.0635, .026), (.0615, .033), (.0570, .033), (.0545, .026), (.0535, -.08)], n, 'metal', 0xc9b9a2, M)
    lathe([(.0538, -.045), (.030, -.06), (0, -.06)], n, 'trim', 0x040405, M)
    if not LOW: lathe([(.0541, .016), (.0540, -.03)], n, 'metal', 0x4d5f86, M)
    # the lower bumper: number plate, fog light, diffuser roof
    s.patch(lpiece, 'trim', 0x08090b, shift=(0, 0, .086))
    q, m = s.drape(dense([(-2.025, .352), (-1.93, .346)], .02), SV); trail(q, m, .013, 'tail', 0xc01020, lift=.0, h=.003); trail(q, m, .021, 'gloss', INK, lift=-.001, h=.002)
    for a in (.66,):
        q, m = s.drape(dense([(.655, .375), (.835, .392)], .03), RV); trail(q, m, .014, 'tail', 0x8d0d1a, lift=.0, h=.003)


def outlet(s, out, piece, P):
    """Hot air leaves through the rear corners, past three blades."""
    s.patch(piece, 'trim', 0x050507, shift=(0, 0, .057))
    for i in range(3):
        a, b = span(out, .492 + i * .040)
        pts = [surf(s, RV, (x, .492 + i * .040), (0, 0, .012)) for x in np.linspace(a + .003, b - .012, 4 if LOW else 9)]
        sweep(pts, foil(.040, .008, .35), 'gloss', 0x17191e, up=(0, 1, 0))


def enginework(c, bay, P):
    """The V8 under its louvres."""
    n = 8 if LOW else 20
    with gather() as g:
        box((0, .62, -1.03), (.50, .16, .98), 'trim', 0x16181c, r=.02)
        cam = place((.205, .800, -1.02), rz=-.50)
        box((0, 0, 0), (.150, .085, .60), 'trim', 0xc8391a, r=.018, seg=3, M=cam)
        for i in range(4):
            z = -.21 + i * .14
            box((0, .046, z), (.050, .020, .062), 'gloss', 0x14161a, r=.006, M=cam @ Matrix.Translation((0, 0, 0)))
            tube([(cam @ Vector((-.02, .055, z)))[:], (cam @ Vector((-.06, .075, z + .01)))[:], (cam @ Vector((-.10, .055, z + .02)))[:]], .006, 'trim', 0x202329, n=6)
        if not LOW:
            for i in range(7): box((.052, .044, -.24 + i * .08), (.024, .008, .058), 'trim', 0xdb4a26, r=.002, M=cam)
            for i in range(6): lathe([(.006, -.004), (.006, .004), (0, .004)], 6, 'metal', STEEL, cam @ Matrix.Translation((-.064, .043, -.27 + i * .108)) @ Matrix.Rotation(-PI / 2, 4, 'X'), smooth=20)
            text('V8', .060, .003, 'metal', 0xe7e9ec, cam @ Matrix.Translation((.012, .058, .0)) @ Matrix.Rotation(-PI / 2, 4, 'X') @ Matrix.Rotation(PI, 4, 'Z'), shear=.2, res=2)
        # intake: a carbon plenum on eight runners
        box((0, .905, -.98), (.165, .085, .60), 'carbon', 0xffffff, r=.028, seg=4, taper=(.84, .97))
        for i in range(4):
            z = -1.19 + i * .14
            tube(spline([(.07, .885, z), (.125, .875, z), (.150, .835, z)], 4), .024, 'metal', 0x8b9098, n=n // 2 + 4)
        # turbo and its gold-wrapped pipe
        T = place((.250, .770, -1.43))
        lathe([(.0, -.05), (.055, -.05), (.068, -.03), (.068, .02), (.050, .045), (.030, .055), (.030, .09)], n, 'metal', 0xa3a8b0, T, axis='x')
        tube(spline([(.31, .77, -1.43), (.37, .765, -1.36), (.36, .77, -1.15), (.33, .765, -.85)], 5), .032, 'metal', GOLD, n=n // 2 + 4)
        tube(spline([(.25, .80, -1.38), (.24, .865, -1.28), (.17, .915, -1.20), (.09, .915, -1.19)], 5), .028, 'metal', 0x9298a1, n=n // 2 + 4)
        # strut brace
        tube([(.47, .945, -.60), (.10, .985, -1.02), (.0, .985, -1.04)], .014, 'metal', GOLDL, n=n // 2)
        tube([(.44, .885, -1.46), (.10, .985, -1.02)], .014, 'metal', GOLDL, n=n // 2)
        tube(spline([(.40, .80, -.62), (.38, .87, -.80), (.30, .86, -1.0)], 5), .010, 'trim', 0x1c1e23, n=6)
        box((.36, .80, -.66), (.12, .09, .10), 'trim', 0x1a1c21, r=.015); lathe([(.034, 0), (.034, .02), (.026, .026), (0, .026)], 12, 'trim', 0xe8c03a, place((.36, .845, -.66), rx=-PI / 2))
    # gold foil heat shield round the walls
    pts = dense([(.462, -.52), (.486, -.60), (.448, -1.50), (.40, -1.575), (.0, -1.60)], .06); w = []
    for y in (.60, .80):
        w.append([(x - .012, y, z + (.012 if z < -1.5 else 0)) for x, z in pts])
    w.append([(x - .012, (surf(c, TV, (x, z))[1] - .035), z + (.012 if z < -1.5 else 0)) for x, z in pts])
    grid(np.array(w), 'metal', 0x9c7b43, flip=False)
    # louvres: six carbon slats laid level on the falling deck
    for i in range(6):
        z = -.60 - i * .170
        pts = [surf(c, TV, (x, z), (0, .0, 0)) for x in np.linspace(0, .476 - max(0, i - 4) * .012 - i * .003, 5 if LOW else 9)]
        sweep(pts, foil(.098, .009, .06), 'carbon', 0xffffff, up=(0, 1, 0))
    # frame and spine
    edge = dense([(.0, -.503), (.452, -.503), (.485, -.56), (.450, -1.50), (.398, -1.572), (.0, -1.597)], .05)
    q, m = c.drape(edge, TV); trail(q, m, .020, 'gloss', 0x101216, lift=.0005, h=.004)
    q, m = c.drape(dense([(0, -.51), (0, -1.59)], .06), TV); sweep(q, rounded([(-.022, -.020), (.022, -.020), (.017, .010), (-.017, .010)], .005, 3), 'carbon', 0xffffff, up=m)


def aero(s, P):
    # ---- splitter: a carbon blade that follows the nose, an ember line along its edge, end fences
    xs = np.linspace(0, .905, 6 if LOW else 22); nose = []
    for x in xs:
        p = surf(s, FV, (x, .15)); n = s.normal(p); n.y = 0; n.normalize(); nose.append((p + n * (.030 + .018 * ease((x - .4) / .4)))[:])
    side = [(.968, .15, 1.90), (.990, .15, 1.80), (.985, .15, 1.735)]
    rim = [(p[0], p[2]) for p in nose] + [(p[0], p[2]) for p in side]
    plate(rim + [(.70, 1.735), (0, 1.90)], .012, 'carbon', 0xffffff, frame((0, .096, 0), (1, 0, 0), (0, 0, 1)), r=.003)
    tube([(x, .0905, z) for x, z in rim[:-1]], .0036, 'trim', EMBER, n=6)
    plate(rounded([(1.745, .096), (1.965, .096), (1.90, .150), (1.80, .215), (1.752, .222)], [.004, .02, .05, .03, .012]), .008, 'carbon', 0xffffff, frame((.990, 0, 0), (0, 0, 1), (0, 1, 0)), r=.002)
    # ---- skirts
    path = [(x, .098, z) for x, z in spline([(.965, .925), (.972, .60), (.968, .1), (.975, -.45), (.990, -.80), (.985, -.960)], 5)]
    sweep(path, [(-.12, -.004), (.030, -.006), (.036, .000), (.028, .006), (-.03, .022), (-.12, .030)], 'carbon', 0xffffff, up=(0, 1, 0)) if False else skirt(path)
    plate(rounded([(-.965, .100), (-.70, .100), (-.80, .135), (-.90, .205), (-.965, .212)], [.004, .02, .06, .02, .01]), .008, 'carbon', 0xffffff, frame((1.000, 0, 0), (0, 0, 1), (0, 1, 0)), r=.002)
    # ---- floor and diffuser
    grid(np.array([[(x, .100, z) for x in (0, .40, .80)] for z in (1.86, .9, 0, -.9, -1.86)]), 'trim', 0x08090b)
    D = np.array([[(x, .100 + .150 * float(ease((-1.84 - z) / .55)) ** .9, z) for x in np.linspace(0, .775, 6)] for z in np.linspace(-1.84, -2.225, 7)])
    grid(D, 'carbon', 0xffffff); grid(D + np.array([0, .012, 0]), 'trim', 0x0c0d10, flip=True)
    tube([D[-1][i] + (0, .004, 0) for i in range(6)], .0065, 'carbon', 0xffffff, n=6)
    for x, e in ((.150, 0), (.330, .012), (.510, .035), (.690, .085)):
        plate(rounded([(-1.90, .108), (-2.20 + e, .082), (-2.268 + e, .096), (-2.252 + e, .262), (-2.18, .240), (-2.0, .165)], [.01, .02, .015, .01, .1, .1]), .009, 'carbon', 0xffffff, frame((x - .0045, 0, 0), (0, 0, 1), (0, 1, 0)), r=.002)
    # ---- the wing: a swept carbon blade on two stalks, tips turned down
    xs = np.linspace(0, 1, 8 if LOW else 30); path, sc = [], []
    for u in xs:
        x = .850 * u; tip = float(ease((u - .84) / .16))
        path.append((x - .012 * tip, 1.052 - .010 * u * u - .075 * tip, -2.075 - .055 * u * u + .02 * tip)); sc.append(1 - .16 * u - .30 * tip)
    tan = np.gradient(np.array(path), axis=0); up = np.cross((0, 0, 1.0), tan)
    sweep(path, foil(.250, .024, -.12), 'carbon', 0xffffff, up=up, scale=lambda t: (sc[min(len(sc) - 1, int(round(t * (len(sc) - 1))))],) * 2)
    tube([(p[0], p[1] + .012, p[2] - .124 * k) for p, k in zip(path[:-2], sc)], .0042, 'trim', EMBER, n=6)
    x = .40; base = surf(s, TV, (x, -2.02))
    plate(rounded([(-2.115, base[1] - .02), (-1.955, base[1] - .02), (-1.985, 1.035), (-2.145, 1.050)], [.01, .03, .03, .01]), .014, 'gloss', 0x101216, frame((x - .007, 0, 0), (0, 0, 1), (0, 1, 0)), r=.004, seg=3)
    # third brake light in the ducktail's edge
    q = [surf(s, RV, (x, .905), (0, 0, -.001))[:] for x in np.linspace(0, .16, 4)]
    sweep(q, rounded([(-.005, -.003), (.005, -.003), (.005, .003), (-.005, .003)], .001, 1), 'tail', RED, up=(0, 0, -1))


def skirt(path):
    prof = [(-.12, -.002), (.026, -.006), (.034, -.001), (.030, .005), (-.02, .020), (-.12, .032)]
    a = sweep(path, prof, 'carbon', 0xffffff, up=(0, 1, 0))
    if a.V[:, 0].max() < 1.0: a.V[:, 0] = 2 * np.array(path)[:, 0].mean() - a.V[:, 0]; a.F = [f[::-1] for f in a.F]
    tube([(x + .032, y - .001, z) for x, y, z in path], .0036, 'trim', EMBER, n=6)


def mirrors(s, P):
    n = 14 if LOW else 28
    foot = surf(s, TV, (.822, .735))
    sweep(spline([foot + Vector((-.01, -.012, 0)), foot + Vector((.030, .055, -.004)), foot + Vector((.090, .100, -.012)), foot + Vector((.150, .112, -.016))], 5), foil(.050, .013), 'gloss', 0x101216, up=(-.6, .8, 0)) 
    M = place((1.000, .915, .700), ry=-.10)
    def shell(k0, k1, slot, col, grow=1.0, y0=-9, y1=9):
        R = []
        for u in np.linspace(k0, k1, 9 if LOW else 14):
            t = math.sin(max(0, u) * PI / 2) ** .62 if u > 0 else 0; z = .070 - .118 * u
            R.append([(np.sign(math.cos(a)) * abs(math.cos(a)) ** .62 * .104 * t * grow * (1 + .10 * math.cos(a)), max(y0, min(y1, np.sign(math.sin(a)) * abs(math.sin(a)) ** .66 * .058 * t * grow * (1 + .16 * math.cos(a)))), z) for a in np.linspace(0, TAU, n, endpoint=False)])
        return grid(np.array(R), slot, col, wrap=True).move(M)
    outward(shell(0.02, 1.0, 'paint', P))
    outward(shell(0.30, 1.02, 'gloss', 0x0e1014, 1.03, y1=-.012))
    R = [[(np.sign(math.cos(a)) * abs(math.cos(a)) ** .62 * .104 * k * (1 + .10 * math.cos(a)), np.sign(math.sin(a)) * abs(math.sin(a)) ** .66 * .058 * k * (1 + .16 * math.cos(a)), z) for a in np.linspace(0, TAU, n, endpoint=False)] for k, z in ((1.0, -.048), (.96, -.052), (.90, -.050), (.88, -.040), (.02, -.040))]
    outward(grid(np.array(R[:4]), 'gloss', 0x0c0d11, wrap=True).move(M)); q = grid(np.array(R[3:]), 'metal', 0x9fb0c4, wrap=True).move(M)
    if np.mean([np.cross(q.V[f[1]] - q.V[f[0]], q.V[f[2]] - q.V[f[0]])[2] for f in q.F]) > 0: q.F = [f[::-1] for f in q.F]
    tube([(M @ Vector((x, .016, .060 - .22 * max(0, x) ** 1.5 - .02 * abs(x))))[:] for x in np.linspace(.0, .104, 6)], .0032, 'head', AMBER, n=5)


def meet(a, b, along, probe):
    """Where two surfaces cross: for each step along, walk the probe line and stop where a comes out over b."""
    out = []
    for t in along:
        last = None
        for q in probe(t):
            pa, pb = a.hit(Vector((q[0], 4, q[1])), (0, -1, 0)), b.hit(Vector((q[0], 4, q[1])), (0, -1, 0))
            if pa and pb and pa.y > pb.y: last = pb; break
        if last is not None: out.append(last)
    return out


def trims(s, c, P):
    # the seal where the glasshouse meets the body
    side = meet(c, s, np.linspace(.90, -1.55, 12 if LOW else 34), lambda z: [(x, z) for x in np.arange(.90, .60, -.002)])
    tube([p + Vector((0, .001, 0)) for p in side], lambda t: .0065 if t < .62 else .0032, 'gloss', 0x0c0d11, n=6)
    front = meet(c, s, np.linspace(0, .70, 8 if LOW else 18), lambda x: [(x, z) for z in np.arange(1.36, .92, -.002)])
    tube([p + Vector((0, .001, 0)) for p in front + side[:1]], .0075, 'gloss', 0x0c0d11, n=6)
    # wiper: one arm, one blade, parked low
    cv = View((0, -.62, -.78)); lay = lambda q, h: (lambda p: p + c.normal(p) * h)(surf(c, cv, cv.uv(Vector(q))))
    if not LOW:
        tube([lay(q, .017) for q in dense([(.0, .80, 1.19), (.33, .855, 1.05)], .06)], .0052, 'trim', 0x0e0f12, n=6)
        tube([lay(q, .008) for q in dense([(.06, .845, 1.08), (.60, .835, .98)], .05)], .0042, 'trim', 0x0e0f12, n=6)


# ------------------------------------------------------------------------------------------------ one side only

def middle(s, c, P):
    """Lettering and other pieces that must not be mirrored."""
    z = lambda y, d: surf(s, RV, (0, y))[2] + d
    q = surf(s, SV, (.925, .640)); q = q + s.normal(q) * .001
    for sg in (1, -1) if not LOW else ():  # the fender badge reads the right way on both sides, its three bars behind the R
        M = frame((sg * q.x, q.y, q.z), (0, 0, -sg), (0, 1, 0)); text('R', .046, .003, 'metal', 0xdfe3e8, M, shear=.22, bevel=.0006, res=3)
        for i in range(3): u = .030 + i * .013 if sg > 0 else -.043 - i * .013; plate([(u, -.016), (u + .005, -.016), (u + .013, .016), (u + .008, .016)], .0025, 'trim', EMBER, M)
    if not LOW: text('SOLSTICE', .043, .004, 'tail', 0xff3a3a, frame((0, .733, z(.733, .030)), (-1, 0, 0), (0, 1, 0)), space=1.75, res=2)
    zp = z(.300, -.004)
    box((0, .302, zp + .020), (.40, .128, .030), 'gloss', 0x0e0f13, r=.008)
    F = frame((0, .302, zp + .0045), (-1, 0, 0), (0, 1, 0))
    plate(rounded([(-.178, -.050), (.178, -.050), (.178, .050), (-.178, .050)], .009), .003, 'trim', 0x20243a, F, r=.001)
    F = F @ Matrix.Translation((0, 0, .003))
    text('SLSTC R', .062, .0016, 'trim', 0xff8a5c, F @ Matrix.Translation((0, -.008, 0)), res=2, space=1.05)
    text('FLORIDA', .017, .0012, 'trim', 0x7fe3e0, F @ Matrix.Translation((0, .034, 0)), res=1, space=1.3)
    for x in (-.155, .155): lathe([(.005, 0), (.005, .002), (0, .003)], 6, 'metal', STEEL, F @ Matrix.Translation((x, .034, 0)))
    tube([(-.12, .372, zp + .012), (.12, .372, zp + .012)], .006, 'head', 0x9fb4cc, n=6)
    plate(rounded([(-1.90, .108), (-2.22, .082), (-2.270, .10), (-2.250, .262), (-2.0, .165)], .01), .016, 'gloss', 0x0d0e12, frame((-.008, 0, 0), (0, 0, 1), (0, 1, 0)), r=.003)
    lathe([(.026, -.012), (.026, .006), (.021, .008), (.019, .005), (0, .005)], 6, 'tail', 0xa00f1d, frame((0, .168, -2.268), (-1, 0, 0), (0, 1, 0)), smooth=20)
    badge(frame((0, .888, surf(s, RV, (0, .872))[2] - .001), (-1, 0, 0), (0, 1, 0)), .024) if False else None
    # shark-fin aerial
    p = surf(c, TV, (0, -.34)); plate(rounded([(-.40, p[1] - .01), (-.28, p[1] - .004), (-.36, p[1] + .028), (-.405, p[1] + .036)], [.004, .02, .03, .01]), .010, 'gloss', 0x0d0e12, frame((-.005, 0, 0), (0, 0, 1), (0, 1, 0)), r=.003)


# ------------------------------------------------------------------------------------------------ wheels

def wheel(P=None):
    """One wheel, outer face towards +x. Returns what turns and what stays (the caliper)."""
    r, f, R = WR, .1535, .2820; N = 30 if LOW else 72
    X = lambda prof, slot, col, n=N, **kw: lathe([(a, b) for a, b in prof], n, slot, col, axis='x', **kw)
    with gather() as turn:
        # tyre: bead, bulging sidewall, square shoulder, four rain grooves
        g = lambda x, w=.0045, d=.007: [(r - .0002, x - w), (r - d, x - w * .7), (r - d, x + w * .7), (r - .0002, x + w)]
        X([(R * .99, -f + .010), (R * 1.03, -f + .002), (.318, -f - .003), (.338, -f + .003), (.350, -f + .016), (r, -f + .032)] + (g(-.075) + g(-.028) + g(.028) + g(.075) if not LOW else []) +
          [(r, f - .032), (.350, f - .016), (.3455, f - .0085), (.3435, f - .0085), (.338, f - .003), (.330, f + .001), (.318, f + .0025), (.303, f + .002), (.300, f + .0005), (.297, f + .0005), (.2905, f - .001), (R * 1.012, f - .004), (R * .995, f - .010)], 'trim', 0x15161a, smooth=28)
        if not LOW:
            for i in range(60):  # shoulder blocks
                a = TAU * i / 60
                for sx in (-1, 1):
                    M = Matrix.Rotation(a, 4, 'X') @ Matrix.Translation((sx * (f - .045), r - .0004, 0)) @ Matrix.Rotation(sx * .30, 4, 'Y')
                    p = Part([(-.022, 0, -.0022), (.024, 0, -.0022), (.024, 0, .0022), (-.022, 0, .0022), (-.022, .001, 0), (.024, .001, 0)], [(0, 1, 5, 4), (4, 5, 2, 3)], 'trim', 0x050506, smooth=10); p.F = [q[::-1] for q in p.F]; p.move(M)
        # rim: outer lip, barrel, and the well behind the spokes
        X([(R * .995, f - .008), (R * 1.004, f + .001), (R * .992, f + .0035), (R * .972, f + .002), (R * .962, f - .006), (R * .952, f - .022), (R * .930, f - .050), (R * .925, -f + .05), (R * .96, -f + .012)], 'metal', GOLD, smooth=32)
        X([(R * .9935, f + .0033), (R * .972, f + .0025)], 'metal', 0xf1dcae)
        X([(R * .93, -f + .03), (.10, -f + .03), (.0, -f + .03)], 'trim', 0x08090b, n=24)
        # carbon-ceramic disc with its bell
        d = .214
        X([(d, .020), (d, .052), (d - .004, .054), (.128, .054), (.126, .050)], 'metal', 0x6c6a6b, n=N if LOW else 60)
        X([(d - .001, .034), (d + .001, .036), (d - .001, .038)], 'trim', INK, n=24)
        X([(.128, .050), (.124, .066), (.095, .074), (.05, .074)], 'trim', 0x22242a, n=24)
        if not LOW:
            for i in range(48):
                a = TAU * i / 48; q = (.150, .172, .194)[i % 3]
                lathe([(.0042, 0), (0, 0)], 6, 'trim', 0x0a0a0c, Matrix.Translation((.0546, q * math.cos(a), q * math.sin(a))) @ Matrix.Rotation(PI / 2, 4, 'Y'))
            for i in range(10):
                a = TAU * i / 10; lathe([(.006, 0), (.006, .005), (0, .006)], 6, 'metal', GOLDL, Matrix.Translation((.066, .112 * math.cos(a), .112 * math.sin(a))) @ Matrix.Rotation(PI / 2, 4, 'Y'), smooth=20)
        # seven forged spokes, each splitting in two on its way out, dished towards the hub
        def spoke(a, path, w, t, col, edge):
            pts = []; ups = []
            for rr, da, x in path:
                t_ = a + da; pts.append((x, rr * math.cos(t_), rr * math.sin(t_)))
            pts = np.array(pts); n = len(pts)
            def sect(k): return (np.interp(k, *w), np.interp(k, *t))
            prof = [(-.5, -.10), (-.40, .0), (.40, .0), (.5, -.10), (.36, -1.0), (-.36, -1.0)]
            p = sweep(pts, prof, 'metal', col, up=(1, 0, 0), scale=sect, smooth=24)
            q = sweep(pts + np.array([.0006, 0, 0]), [(-.5, -.10), (-.40, .0), (-.33, .0), (-.43, -.10)], 'metal', edge, up=(1, 0, 0), scale=sect, smooth=24, caps=False) if not LOW else None
            q2 = sweep(pts + np.array([.0006, 0, 0]), [(.43, -.10), (.33, .0), (.40, .0), (.5, -.10)], 'metal', edge, up=(1, 0, 0), scale=sect, smooth=24, caps=False) if not LOW else None
        k = 3 if LOW else 9
        for i in range(7):
            a = TAU * i / 7
            for sg in (-1, 1):
                u = np.linspace(0, 1, k + 1)
                rr = .052 + (R * .965 - .052) * u
                da = sg * (.030 + .185 * np.clip((u - .22) / .78, 0, 1) ** 1.25) + .05 * u
                x = f - .062 + .052 * u ** 1.9
                spoke(a, list(zip(rr, da, x)), ([0, .25, .6, 1], [.030, .026, .021, .030]), ([0, .5, 1], [.034, .026, .020]), GOLD, GOLDL)
        # hub and centre lock
        X([(.066, f - .10), (.066, f - .066), (.060, f - .058), (.044, f - .056)], 'metal', GOLD, n=21 if LOW else 42)
        X([(.044, f - .057), (.040, f - .050), (.034, f - .048)], 'metal', 0x2a2c32, n=28)
        X([(.034, f - .052), (.034, f - .030), (.030, f - .025), (.021, f - .025), (.020, f - .032), (0, f - .032)], 'metal', EMBER, n=6, smooth=20)
        X([(.014, f - .032), (.012, f - .028), (0, f - .027)], 'metal', 0xe9ebee, n=12)
        tube([(f - .010, (R * .95) * math.cos(.45), (R * .95) * math.sin(.45)), (f + .010, (R * .93) * math.cos(.45), (R * .93) * math.sin(.45))], .0035, 'trim', INK, n=6)
    with gather() as still:
        # six-piston caliper hugging the disc from the front
        A = np.linspace(-.56, .56, 6 if LOW else 14); q = []
        for a in A:
            e = 1 - .22 * abs(a / .56) ** 3; b = a + PI   # behind the axle at the front, seen from outside: z < 0
            c_, s_ = math.sin(b + PI / 2 + PI / 2), math.cos(b + PI / 2 + PI / 2)
            sect = rounded([(.012, .150), (.082, .150 + .008), (.092, .175), (.090, .222 * e + .222 * (1 - e) * .9), (.070, .240 * e + .02), (.012, .240 * e + .02)], .006, 2 if LOW else 3)
            q.append([(x, rr * math.sin(a), -rr * math.cos(a)) for x, rr in sect])
        p = grid(np.array(q), 'trim', EMBER, wrap=True, smooth=40); m = len(q[0])
        cap = Part([*q[0], *q[-1]], [tuple(range(m)), tuple(range(m, 2 * m))[::-1]], 'trim', EMBER); outward(p)
        if not LOW:
            for a in (-.34, 0, .34): lathe([(.017, 0), (.017, .003), (.013, .0045), (0, .0045)], 14, 'trim', 0xd9421a, Matrix.Translation((.0905, .200 * math.sin(a), -.200 * math.cos(a))) @ Matrix.Rotation(PI / 2, 4, 'Y'))
    def letters(flip):
        """The name on the caliper. flip: for the wheels the game mirrors, so that it still reads the right way."""
        with gather() as g:
            if not LOW:
                for i, ch in enumerate('SOLSTICE'):
                    a = (i - 3.5) * .118
                    M = Matrix.Translation((.0955, .200 * math.sin(a), -.200 * math.cos(a))) @ Matrix.Rotation(-a, 4, 'X').inverted() @ frame((0, 0, 0), (0, 1, 0), (0, 0, 1))
                    text(ch, .026, .0012, 'trim', 0xffffff, M, res=1)
        return g.move(np.diag([1.0, -1, 1, 1])) if flip else g
    def tyre(flip):
        """The words on the tyre, which turn with it. flip: as above; a quarter turn on, clear of the others while the shadows are baked."""
        with gather() as g:
            for k, word in enumerate(('SOLSTICE R', 'APEX·S 315') if not LOW else ()):
                for i, ch in enumerate(word):
                    if ch == ' ': continue
                    a = k * PI + (i - (len(word) - 1) / 2) * .086 + (PI / 2 if flip else 0)
                    M = Matrix.Rotation(-a, 4, 'X') @ frame((f + .0023, .3165, 0), (0, 0, -1), (0, 1, 0))
                    text(ch, .0235, .0012, 'trim', 0x9a9da3 if k == 0 else 0x4a4c52, M, res=1)
        return g.move(np.diag([1.0, 1, -1, 1])) if flip else g
    return turn, still, letters, tyre
