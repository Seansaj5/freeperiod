"""The Current GT's face: no grille, a sealed white nose. A blade of dark glass runs across it with one line of light that steps down on each side like a pulse
on a screen; under the step sit four small lamps. Low in the black keel stand the shutters that let air in only when the battery asks for it.
Shapes are drawn on the nose laid flat: u along the skin from the middle to the car's left, v height (see notes/parts.md)."""
from kit.parts import *

GAME = dict(lens=0x1c232b)                                   # smoked covers
BLACK_, SMOKE, BLUE_ = 0x0c0d10, 0x343e49, 0x3fbdff
STEP = (.500, .572)                                          # where the line steps down (u)
BAND = Shape([(-1.176, .6800), (-.960, .6620), (-.500, .6420), (.500, .6420), (.960, .6620), (1.176, .6800), (1.090, .5800), (.960, .5520), (.590, .5400), (.485, .6020), (-.485, .6020), (-.590, .5400), (-.960, .5520), (-1.090, .5800)],
             [.006, .20, .06, .06, .20, .006, .050, .060, .020, .020, .020, .020, .060, .050])
LINE = [(0, .6180), (.4925, .6180), (.5880, .5575), (.950, .5670), (1.062, .5885), (1.148, .6660)]                              # the line of light, left half
SLOT = Shape([(.944, .3400), (.990, .3400), (1.024, .5080), (.990, .5250)], [.010, .012, .012, .008])
SHUT = Shape([(-.455, .2020), (.455, .2020), (.512, .3400), (-.512, .3400)], [.012, .012, .016, .016])


def face(s): return nose(s, .150, .700)


def halved(shape):
    """The left half of a shape across the middle, a little over the centre line (across() in the kit starts at the wrong place when the lower edge has a step in it)."""
    q = shape.fine(); i = next(i for i in range(len(q)) if q[i - 1][0] <= 1e-6 < q[i][0]); q = np.roll(q, -i, 0); q = q[q[:, 0] > 1e-6]; return np.concatenate([[(-.04, q[0][1])], q, [(-.04, q[-1][1])]])


def pulse(sg=None):
    """The line of light with rounded corners; both sides in one piece, or the left half."""
    q = [LINE[0]] + [tuple(p) for p in along_bends(LINE, [.022, .022, .10, .050])][1:]; return [(-u, v) for u, v in q[:0:-1]] + q


def along_bends(P, r):
    out = [np.array(P[0], float)]
    for a, b, c, q in zip(P, P[1:], P[2:], r):
        a, b, c = (np.array(t, float) for t in (a, b, c)); u, v = (a - b) / np.linalg.norm(a - b), (c - b) / np.linalg.norm(c - b); q = min(q, np.linalg.norm(a - b) * .48, np.linalg.norm(c - b) * .48)
        out += [(1 - t) ** 2 * (b + u * q) + 2 * t * (1 - t) * b + t * t * (b + v * q) for t in np.linspace(0, 1, S.pick(3, 5, 9))]
    return out + [np.array(P[-1], float)]


def lamps(s):
    """What stands in the outer, deeper part of the glass: four small modules on a shelf, each in a frame of its own."""
    T = face(s); b = S.LEVEL == 2; top = lambda u: float(np.interp(u, [.5, .96, 1.176], [.6420, .6620, .6800])); low = lambda u: float(np.interp(u, [.588, .950, 1.062], [.5575, .5670, .5885]))
    for i, u in enumerate((.632, .728, .824, .918)):
        v = (top(u) + low(u)) / 2 + .0045; M = seat(s, T, u, v, .020, .010, aim=(.12, 0, 1)); ledmodule(M, .0390, .0200 + .0012 * i, 3 if S.LEVEL else 2, 1, fins=False, lens=b, frame_=0x1c2026, cup=0x8e98a6)
    if S.LEVEL: U = np.linspace(.600, .985, S.pick(5, 14, 40)); ledge(T, [(u, low(u) + .0085) for u in U], .0080, -.0300, .0110, 0x20252c, steps=0); indicator(T, [(.990, .6060), (1.036, .6220), (1.084, .6470)], w=.0060, d=-.0230, h=.0030, pitch=.0110)


def slot(s):
    """The air curtain: an upright slot at the corner, whose inner edge glows by day."""
    T = face(s); rolledcut(s, T, SLOT); h = rolled(T, SLOT, (.005, .005, .006), sink=.008, throat=.020, rim=.0030, deep=.040, taper=.002); duct(T, h, -.045, -.072, .010)
    lightline(T, [(.9640, .3560), (1.0000, .5060)], w=.0052, d=-.0200, h=.0070, wide=.0040)
    if S.LEVEL: finon(T, [(.9800, .3480), (1.0110, .5080)], -.0140, .0040, 'gloss', 0x1a1c20, d=-.0400, foot=False, name='intake blades')


def build(s, c):
    T = face(s); opening(s, T, halved(BAND), depth=.030, slot='gloss', col=JET, name='lamp seal'); lamps(s); slot(s); rolledcut(s.keel, T, SHUT); lip(s)
    for u, v in ((.300, .4400), (.790, .4300)): sensor(s, T, u, v, .0096)
    sensor(s.keel, T, .690, .2450, .0090, 'gloss', BLACK_)


def lip(s):
    T = face(s); z = S.AXF + math.sqrt(S.ARCH ** 2 - (S.WR - .165) ** 2) + .014; splitter(s, T, .1560, out=.022, corner=.018, rise=.0, back=.12, at=.180, thick=.0090, slot='trim', col=0x17181c, rim=0x17181c, u1=float(T.uz(z)))


def shutters(s):
    """Five flaps, closed, in a frame; the light runs along their upper edge."""
    T = face(s); h = rolled(T, SHUT, (.006, .006, .007), sink=.008, throat=.016, taper=.003, slot='gloss', col=BLACK_, rim=.0045, rimslot='gloss', rimcol=0x08090b, deep=.030); lo, hi = h.P[:, 1].min(), h.P[:, 1].max(); n = 5; p = (hi - lo - .008) / n
    slats(T, h, [lo + p * (i + .5) for i in range(n)], p * .84, .010, -.0205, [(-.5, -.9), (.5, -.9), (.5, -.55), (.30, 0), (-.40, -.10), (-.5, -.35)], slot='gloss', col=0x23262c, lean=0, name='shutters'); duct(T, h, -.034, -.060, .002)
    lightline(T, [(u, hi - .0035) for u in np.linspace(-.488, .488, S.pick(8, 24, 80))], w=.0040, d=-.0200, h=.0040, slot='glow', col=BLUE_, channel=None)
    if S.LEVEL:
        for u in (-.255, 0, .255): finon(T, [(u, lo + .001), (u, hi - .009)], -.0150, .0050, 'gloss', 0x101216, d=-.0240, foot=False, name='shutters')


def etched(T, shape, d, col=0x2b3038, gap=.0030):
    """Fine upright ribs on the dark ground of a lamp, close together: they catch the line of light and give the glass depth."""
    if not S.LEVEL: return
    L = np.asarray(shape.ring(.0045), float); a, b = L, np.roll(L, -1, 0); p = S.pick(1, .0120, .0050); U = np.arange(L[:, 0].min() + .004, L[:, 0].max() - .003, p); V, F = [], []
    for u in U:
        q = (a[:, 0] > u) != (b[:, 0] > u); v = np.sort(a[q, 1] + (b[q, 1] - a[q, 1]) * (u - a[q, 0]) / (b[q, 0] - a[q, 0]))
        if len(v) < 2 or v[-1] - v[0] < .008: continue
        vs = np.linspace(v[0] + gap, v[-1] - gap, S.pick(2, 3, 7)); prof = [(-p * .34, d - .0004), (-p * .14, d + .0018), (p * .14, d + .0018), (p * .34, d - .0004)]; k = len(V); V += [(u + du, y, h) for y in vs for du, h in prof]
        F += [(k + 4 * i + j, k + 4 * i + j + 1, k + 4 * i + j + 5, k + 4 * i + j + 4) for i in range(len(vs) - 1) for j in range(3)]
    V = np.array(V); q = Part(T.at(V[:, 0], V[:, 1], V[:, 2]), F, 'gloss', col, name='etched ribs', smooth=20); f = q.F[0]; n = np.cross(q.V[f[1]] - q.V[f[0]], q.V[f[2]] - q.V[f[0]])
    if n @ T.normals(V[0, 0], V[0, 1]) < 0: q.F = [f[::-1] for f in q.F]


def blade(s):
    """The glass across the nose with its line of light."""
    T = face(s); panel(T, BAND.ring(.001), -.0310, 'gloss', 0x0a0b0e, step=S.pick(.12, .035, .018), true=False, name='lamp panel'); etched(T, BAND, -.0310); q = pulse()
    lightline(T, dense(q, S.pick(.08, .025, .008)), w=.0098, d=-.0230, h=.0075, slot='head', col=ICE, wide=.0076)
    glasscover(T, BAND, col=SMOKE)


def middle(s, c):
    blade(s); shutters(s); T = face(s); roundel(T.frame(0, .4980, .0004), .0300, 'bolt', 0x0d0f13, 0xc9d2da, 0x9aa1ab, size=.86)
