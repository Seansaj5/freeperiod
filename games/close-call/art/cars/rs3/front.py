"""The Vorsa RS3's face: a wide, low six-sided honeycomb grille whose points reach under the lamps, a slim black lip round it, wedge lamps with a chequered
flag of light in them, and big side intakes with upright blades that lie parallel to the grille's flanks. Shapes are drawn on the nose laid flat: u along the skin, v height."""
from kit.parts import *

GAME = dict(lens=0x232a32)   # smoked covers

GRILLE = Shape([(-.445, .226), (.445, .226), (.618, .478), (.470, .640), (-.470, .640), (-.618, .478)], [.022, .022, .016, .030, .030, .016])
LAMP = Shape([(.528, .652), (.668, .536), (.905, .548), (1.052, .604), (1.112, .690), (.930, .676)], [.012, .016, .060, .030, .016, .200])
INTAKE = Shape([(.508, .206), (.905, .206), (.985, .262), (.968, .470), (.690, .472)], [.022, .050, .030, .030, .022])
RED = 0xd3121f


def face(s): return nose(s, .150, .690)


# ------------------------------------------------------------------------------------------------ the family's signs (as on the R8), used by rear.py too

GLYPH = {'R': ([(0, 0), (.25, 0), (.25, .34), (.52, .34), (.80, 0), (1.12, 0), (.80, .37), (.94, .466), (1.06, .52), (1.06, .84), (.90, 1), (0, 1)], [[(.25, .55), (.25, .79), (.76, .79), (.81, .74), (.81, .60), (.76, .55)]], 1.12),
         'S': ([(0, 0), (.88, 0), (1.04, .16), (1.04, .45), (.90, .59), (.24, .59), (.24, .79), (1.02, .79), (1.02, 1), (.16, 1), (0, .84), (0, .54), (.14, .40), (.80, .40), (.80, .21), (0, .21)], [], 1.04),
         '3': ([(0, 0), (.90, 0), (1.06, .16), (1.06, .42), (.98, .505), (1.06, .59), (1.06, .84), (.90, 1), (0, 1), (0, .79), (.82, .79), (.82, .60), (.28, .60), (.28, .40), (.82, .40), (.82, .21), (0, .21)], [], 1.06)}


def diamonds(M, size, depth, wide, slot, col, **kw):
    """The marque: four linked diamonds. size: half the width of one."""
    step = size * 1.40
    for i in range(4):
        q = rounded([(size, 0), (0, size), (-size, 0), (0, -size)], size * .10, S.pick(1, 2, 5)); path = np.array([(p[0] + (i - 1.5) * step, p[1], (i % 2) * depth * .35) for p in q])
        prof = [(-wide, 0), (-wide, depth * .55), (-wide * .55, depth * .95), (0, depth), (wide * .55, depth * .95), (wide, depth * .55), (wide, 0)] if S.LEVEL == 2 else [(-wide, 0), (-wide * .6, depth), (wide * .6, depth), (wide, 0)]
        sweep(path, prof, slot, col, True, up=(0, 0, 1), **{'name': 'emblem', 'smooth': 28, **kw}).move(M)


def rsname(place_, size, slot='metal', col=0xb9bfc8, h=.0032, txt='RS3', name='letters'):
    """Two red strokes and the car's name. place_(x) gives the matrix for the letter x metres to the right of the middle."""
    space, shear = .16, .20; w = sum(GLYPH[c][2] for c in txt) + space * (len(txt) - 1); at = -(w + .92) / 2; skew = lambda q: [((p[0] + p[1] * shear) * size, (p[1] - .5) * size) for p in q]; bev = dict(r=S.pick(0, .0002, .0006), seg=S.pick(1, 1, 3))
    for o in (0, .40): plate(skew([(0, 0), (.24, 0), (.24, 1), (0, 1)]), h, 'gloss', RED, place_((at + o) * size), name=name, **bev)
    at += .92
    for ch in txt: o, holes, gw = GLYPH[ch]; plate(skew(o), h, slot, col, place_(at * size), holes=[skew(q) for q in holes], name=name, smooth=28, **bev); at += gw + space


# ------------------------------------------------------------------------------------------------ lamps

def lamps(s):
    """A dark wedge: two square modules above, below them a chequered flag of light that ends in a hook round the corner."""
    T = face(s); lampbox(s, T, LAMP, deep=.066, wall=0x14161b, cover=0x4a545f); b = S.LEVEL == 2
    lo = lambda u: float(np.interp(u, [.668, .905, 1.052], [.536, .548, .604])); hi = lambda u: float(np.interp(u, [.528, .930, 1.112], [.652, .676, .690]))
    # the flag: three rows of cells, every other one lit
    A, B, n, m = .690, .912, S.pick(6, 12, 12), 3; ch = .0112; V, F, C = [], [], []; at = lambda i, j: (A + (B - A) * i / n + .0052 * j, lo(A + (B - A) * i / n) + .0135 + ch * j); e = .0011
    ribbon(T, [(A - .008, lo(A) + .0305), (B + .012, lo(B) + .0305)], bar(.046, .010, .001, -.040), 'gloss', 0x0d0f13, name='lamp housing')
    for i in range(n):
        for j in range(m):
            lit = (i + j) % 2 == 0; q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; c = np.mean(q, 0); q = [c + (np.array(p) - c) * (1 - 2 * e / ch) for p in q]; d0, d1 = -.0310, -.0235 if lit else -.0275; o = len(V)
            V += [(*p, d0) for p in q] + [(*p, d1) for p in q] + [(*(c + (p - c) * .72), d1 + (.0016 if lit else -.0012)) for p in q]; col = (0x7c8896, ICE, 0xffffff) if lit else (0x171b21, 0x2a3039, 0x11141a)
            for k_, c_ in enumerate(col): C += [lin(c_)] * 4
            f_ = quads(3, 4, True) + [(8, 9, 10, 11)]; (F if lit else F).extend([tuple(v + o for v in f) for f in f_]) if lit else DARK.append((V[-12:], f_, C[-12:]))
            if not lit: del V[-12:], C[-12:]
    T.part(V, F, 'head', np.array(C), name='lit', smooth=25)
    if S.LEVEL:
        V2 = [v for v_, _, _ in DARK for v in v_]; C2 = [c for _, _, c_ in DARK for c in c_]; F2 = [tuple(v + 12 * i for v in f) for i, (_, f_, _) in enumerate(DARK) for f in f_]; T.part(V2, F2, 'gloss', np.array(C2), name='lamp housing', smooth=25)
    DARK.clear()
    # the hook round the corner, and a thin line along the upper edge
    lightline(T, [(.936, lo(.936) + .017), (1.030, lo(1.030) + .020), (1.078, hi(1.078) - .022)], w=.0085, d=-.022, h=.0055, taper=[1, 1, .7]); lightline(T, [(.566, hi(.566) - .0145), (.700, hi(.70) - .0135), (.905, hi(.905) - .0130)], w=.0034, d=-.020, h=.0030, wide=.0036, taper=[.6, 1, 1, .5])
    indicator(T, [(.945, hi(.945) - .0145), (1.052, hi(1.052) - .0175)], w=.0062, d=-.020, h=.0024, pitch=.0098)
    # low and high beam: square modules, stepping back as the lamp turns the corner
    ms = []
    for u, a in ((.706, .0170), (.768, .0185), (.8325, .0195)):
        v = (lo(u) + .0475 + hi(u) - .017) / 2; M = seat(s, T, u, v, a, .022, aim=(.12, 0, 1)); ledmodule(M, a * 1.42, a * .92, 3, 2); ms.append((u, v))
    mask(T, LAMP, -.046, [], col=0x101216, inset=.0135, follow=.9, name='lamp housing')
    if b:
        for i in range(7): u = .905 + i * .021; ribbon(T, [(u, lo(u) + .034), (u + .010, hi(u + .01) - .026)], bar(.0030, .0060, .0006, -.046), 'gloss', 0x1d222a, name='lamp housing')
        for u, v in ((.600, .632), (.668, .556), (.930, .584)): screw(T.frame(u, v, -.0455), .0024, 0x7d838d)


DARK = []


def lampwords(s):
    T = face(s)
    for sg in (1, -1): T.bend(word('VORSA MATRIX', .0062, .0005, 'metal', 0x98a1ad, None, space=1.35, name='letters'), sg * .640, .6250, -.0440)


# ------------------------------------------------------------------------------------------------ grille

LIP = dict(roll=(.0100, .0100, .0130), sink=.012, throat=.020, taper=.004, slot='gloss', col=0x0b0c0f, rim=.0040, deep=.050)


def grille(s):
    """The slim black lip, a deep honeycomb set back in it, coolers behind; the marque and the name on the mesh."""
    T = face(s); hole = rolled(T, GRILLE, **LIP)
    if S.LEVEL: honey(T, hole, .0560, .0390, -.0240, .020, .0040, 'hexup', 0x16181d, lift=.0050, close=.0050, name='grille mesh')
    else: honey(T, hole, .0980, .0680, -.0240, .012, .0060, 'hexup', 0x16181d, name='grille mesh')
    duct(T, hole, -.050, -.150, .010); core(Matrix.Translation((0, .330, 2.055)), .84, .20)
    M = T.frame(0, .5720, -.0215); panel(T, Shape([(-.150, .5400), (.150, .5400), (.166, .5720), (.150, .6040), (-.150, .6040), (-.166, .5720)], .006), -.0228, 'gloss', 0x0b0c0f, name='grille mesh'); diamonds(shift(M, 0, 0, .0002), .0400, .0060, .0036, 'metal', 0xa9b0ba)
    rsname(lambda x: T.frame(-.330 + x * T.hand, .5720, -.0200), .0360, col=0xc3c8d0); slab(T, Shape([(-.418, .5480), (-.246, .5480), (-.238, .5960), (-.410, .5960)], .004), -.0260, -.0202, 'gloss', 0x0d0e12, name='grille mesh')


def grillecut(s): rolledcut(s, face(s), GRILLE)


def intakes(s):
    """The corner intakes: the same slim lip, fine honeycomb far back, two upright blades in the car's colour, parallel to the grille."""
    T = face(s); rolledcut(s, T, INTAKE); hole = rolled(T, INTAKE, **{**LIP, 'deep': .060})
    if S.LEVEL: honey(T, hole, .0300, .0210, -.0600, .010, .0018, 'hexup', 0x15171b, lift=.002, name='grille mesh')
    duct(T, hole, -.074, -.150, .010); q = hole.ring(0); lo, hi = q[:, 1].min(), q[:, 1].max()
    lean = (.690 - .508) / (.472 - .206)
    for u0, sl, col in ((.690, 'paint', 0xffffff), (.800, 'paint', 0xffffff)):
        V = np.linspace(lo - .004, hi + .004, S.pick(3, 9, 25)); path = [(u0 + lean * .62 * (v - lo), v) for v in V]
        ribbon(T, path, [(-.0060, -.050), (-.0060, -.0125), (-.0040, -.0070), (.0010, -.0050), (.0060, -.0085), (.0066, -.0150), (.0050, -.050)] if S.LEVEL else [(-.006, -.050), (-.004, -.007), (.006, -.009), (.005, -.050)], sl, col, name='intake blades', smooth=32)


def chin(s):
    """A black splitter whose ends turn up in front of the wheels, and a thin blade above it."""
    T = face(s); z = S.AXF + S.ARCH + .020; u1 = float(T.uz(z)); splitter(s, T, .152, out=.040, corner=.032, rise=.020, rise_at=(.62, .98), back=.17, at=.170, screws=0, stays=0, thick=.0120, slot='gloss', col=0x0b0c0f, rim=0x0c0d10, u1=u1)


def smalls(s):
    T = face(s)
    for u in (.255, .930): sensor(s, T, u, .1900 if u < .5 else .5080, r=.0095)
    lid(T, Shape([(.300, .172), (.352, .172), (.352, .208), (.300, .208)], .006))


def build(s, c):
    lamps(s); grillecut(s); intakes(s); chin(s); smalls(s)


def middle(s, c):
    grille(s)
    if S.LEVEL == 2: lampwords(s)
