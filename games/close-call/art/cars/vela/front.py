"""The Vela LM's face: no grille at all. Each front fender carries a tall dark slot that wraps round its corner, with four stacked blades of light in it;
between the fenders and the narrow nose hang two carbon wing elements over the splitter. Dive planes, louvres over the wheels, tow strap, kill-switch signs."""
from kit.parts import *
from cars.vela.forms import SAIL

CARB = 0xffffff
GAME = dict(lens=0x20262c)


def hits(k, pts):
    """Points of a skin: ('f', x, y) seen from the front, ('s', z, y) from the left, ('t', x, z) from above."""
    out = []
    for w, a, b in pts:
        o, d = {'f': ((a, b, 4), (0, 0, -1)), 's': ((3, b, a), (-1, 0, 0)), 't': ((a, 3, b), (0, -1, 0))}[w]; out.append(k.hit(o, d) or k.near((a, b, 2.3) if w == 'f' else (1.0, b, a) if w == 's' else (a, .8, b)))
    return out


def corner(s):
    """A board that looks at the left fender's front corner from half outside. Returns it and what turns points in space into (u, v) on it."""
    look = Vector((-.42, -.05, -.906)).normalized(); U = Vector((0, 1, 0)).cross(-look).normalized(); V = (-look).cross(U).normalized()
    T = _board(s.wing, 'corner', lambda: Cast(s.wing, look, U, V, -.62, .20, .02, .76, straight=True)); T.crosses = False; return T, lambda ps: [(Vector(p).dot(U), Vector(p).dot(V)) for p in ps]


def _board(k, key, make):
    if not hasattr(k, 'boards'): k.boards = {}
    if key not in k.boards: k.boards[key] = make()
    return k.boards[key]


def lamp_shape(s):
    T, uv = corner(s); q = uv(hits(s.wing, [('f', .820, .250), ('f', .925, .250), ('s', 2.150, .290), ('s', 1.965, .500), ('f', .860, .505), ('f', .712, .455)])); return T, Shape(q, [.012, .05, .03, .012, .09, .012]), uv


def lamps(s):
    """The slot, and in it four blades one over the other, each with a line of light along its lower edge."""
    T, L, uv = lamp_shape(s); rolledcut(s.wing, T, L); hole = rolled(T, L, roll=(.007, .007, .009), sink=.010, throat=.020, taper=.002, rim=.0035, deep=.050, name='lamp edge'); b = S.LEVEL == 2
    panel(T, hole.ring(.001), -.070, 'trim', 0x0a0b0d, step=S.pick(.2, .06, .03), true=False, name='lamp housing'); lo, hi = hole.P[:, 1].min(), hole.P[:, 1].max(); n = 4; p = (hi - lo) / n
    for i in range(n):
        v = lo + p * (i + .60); slats(T, hole, (v,), .0075, .046, -.0060, [(-.5, -1.0), (.5, -1.0), (.5, -.10), (.34, -.03), (0, 0), (-.34, -.03), (-.5, -.10)], slot='gloss', col=0x1a1d22, lean=.006, name='lamp blades')
        r = spans(hole.fine(), (0, v - .0095), (1, 0))
        if not r: continue
        a, c = r[0][0] + .006, r[-1][1] - .006; path = [(a + (c - a) * t, v - .0095) for t in np.linspace(0, 1, 9)]; lightline(T, path, w=.0088, d=-.0190, h=.0060, wide=.0066, taper=[.55, 1, 1, 1, 1, .7])
        if S.LEVEL: lightline(T, [(a + (c - a) * t, v - .0205) for t in np.linspace(.50, .98, 5)], w=.0034, d=-.0225, h=.0030, col=AMBER, edge=0xc05800, channel=None)
    panel(T, hole.ring(.0004), -.0125, "lens", 0x3a434d, step=S.pick(.12, .035, .012), name="lens")


def brakeduct(s):
    """The low mouth under each lamp feeds the brakes."""
    T = _board(s.wing, 'low', lambda: Cast(s.wing, (0, 0, -1), (1, 0, 0), (0, 1, 0), .60, 1.02, .125, .34)); T.crosses = False
    D = Shape([(.716, .148), (.900, .148), (.872, .208), (.726, .208)], [.010, .012, .030, .014]); rolledcut(s.wing, T, D); h = rolled(T, D, roll=(.006, .006, .006), sink=.010, throat=.022, taper=.002, rim=.003, deep=.030, name='duct edge')
    duct(T, h, -.050, -.22, .010)
    if S.LEVEL: honey(T, h, .0170, .0125, -.026, .010, .0011, 'hexup', 0x1b1d22)


def louvre(s):
    """Over the wheel: eight carbon blades in the top of the fender, the tyre behind them."""
    T = hood(s.wing, 1.02, 1.86, 1.0); G = Shape([(.716, 1.205), (.880, 1.180), (.888, 1.560), (.722, 1.585)], [.030, .030, .040, .040]); rolledcut(s.wing, T, G); h = rolled(T, G, roll=(.006,) * 3, sink=.006, throat=.010, taper=.001, rim=.004, rimslot='carbon', rimcol=CARB, deep=.008, name='louvre edge')
    lo, hi = h.P[:, 1].min(), h.P[:, 1].max(); n = 8; p = (hi - lo) / n; slats(T, h, [lo + p * (i + .28) for i in range(n)], .0042, .017, .0010, [(-.5, -1.0), (.5, -1.0), (.5, -.12), (.2, 0), (-.2, 0), (-.5, -.12)], slot='carbon', col=CARB, lean=.020, name='louvres')
    panel(T, ccw(h.ring(-.003)), -.0225, 'trim', 0x0b0c0e, step=S.pick(.2, .06, .03), name='louvre floor')   # dark underneath: nothing bright may flash between the blades
    if S.LEVEL: ribbon(T, [(.803, lo + .004), (.807, hi - .004)], bar(.0050, .008, .0008, -.016), 'gloss', 0x101114, name='louvres')


def foils(s):
    """Two wing elements between the nose and the fender, and the stays of the splitter."""
    m = S.pick(4, 8, 44)
    for z, y, c, tilt, th in ((2.262, .222, .150, .16, .10), (2.118, .268, .092, .46, .11)):
        sec = foil(m, th, .07, .03); X = np.linspace(.150, .700, S.pick(2, 5, 56)); ct, st = math.cos(tilt), math.sin(tilt); V = np.empty((len(X), len(sec), 3))
        for i, x in enumerate(X): V[i] = np.stack([np.full(len(sec), x), y + sec[:, 1] * c * ct + sec[:, 0] * c * st + .012 * ((x - .43) / .25) ** 2, z - sec[:, 0] * c * ct + sec[:, 1] * c * st - .02 * (x - .4)], 1)
        solid(V, 'carbon', CARB, name='front wing', smooth=38)
    if S.LEVEL:
        for x in (.360, .560): plate(ccw([(-2.250, .216), (-2.030, .286), (-2.010, .330), (-2.040, .338), (-2.110, .300), (-2.240, .240)]), .0035, 'gloss', 0x101114, frame((x, 0, 0), (0, 0, -1), (0, 1, 0)), r=S.pick(0, .0004, .001), seg=1, name='front wing')
        for x, z in ((.105, 2.300), (.180, 2.200)):
            a, b_ = Vector((x, .190, z)), Vector((x + .035, .094, z + .030)); tube([a[:], b_[:]], .0045, 'metal', 0x8d939c, n=S.pick(4, 7, 16), name='stays')
            for q in (a, b_): lathe([(.0085, -.007), (.0085, .007)], S.pick(5, 9, 20), 'gloss', 0x15161a, frame(q, (0, 0, 1), b_ - a), name='stays')


def divers(s):
    """Two dive planes on the outside of each fender."""
    T = _board(s.wing, 'out', lambda: Cast(s.wing, (-1, 0, 0), (0, 0, 1), (0, 1, 0), 1.60, 2.30, .10, .72)); T.crosses = False
    canard(T, [(2.205, .200), (2.08, .212), (1.95, .250), (1.835, .312)], .060, .005, lipup=.35, bolts=3); canard(T, [(2.060, .335), (1.99, .362), (1.90, .418), (1.835, .480)], .044, .0045, lipup=.35, bolts=2)


def signs(s):
    """What scrutineering wants to see on the nose: kill switch and extinguisher pulls with their signs."""
    T = hood(s.hull, 1.13, 2.30, .40); L = .0004
    def flat(o, col, slot='trim', d=L): panel(T, ccw(o), d, slot, col, step=S.pick(.2, .05, .02), name='signs')
    a, z = .285, 1.300; flat([(a - .024, z - .018), (a + .024, z - .018), (a, z + .024)], 0x1c56c8)
    if S.LEVEL: flat([(a + .002, z + .012), (a - .007, z - .001), (a - .001, z - .001), (a - .003, z - .013), (a + .007, z + .002), (a + .001, z + .002)], 0xf2f4f6, d=L * 2)
    a = .285; z = 1.225; flat(disc((a, z), .021).P, 0xc4141c)
    for x_, z_, c in ((.232, 1.300, 0x15161a), (.232, 1.225, 0xc4141c)):  # ring pulls
        M = T.frame(x_, z_, 0); lathe([(.0125, -.002), (.0125, .0015), (.0085, .003), (.0085, .010), (.0030, .011), (0, .011)], S.pick(6, 12, 32), 'gloss', c, M, name='pulls')
        if S.LEVEL: sweep([(math.cos(t) * .012, math.sin(t) * .012 - .010, .010) for t in np.linspace(0, TAU, S.pick(6, 12, 32), endpoint=False)], circle(.0016, S.pick(3, 5, 9)), 'gloss', c, closed=True, name='pulls').move(M)


MOUTH = [(-.058, .216), (.058, .216), (.050, .243), (-.050, .243)]


def mouth(s, fit=False):
    """A slot in the tip of the nose: air for the driver."""
    T = nose(s.hull, .195, .262); q = Shape(T.xy(MOUTH), .008)
    if not fit: return rolledcut(s.hull, T, q)
    h = rolled(T, q, roll=(.004,) * 3, sink=.005, throat=.012, taper=.001, rim=.0022, deep=.018, name='nose slot'); duct(T, h, -.020, -.070, .004)
    if S.LEVEL: honey(T, h, .0120, .0090, -.014, .006, .0009, 'hexup', 0x1b1d22)


def middle(s, c):
    """The nose's badge, its number, the tow strap."""
    mouth(s, True); T = hood(s.hull, 1.13, 2.30, .40); roundel(T.frame(0, 2.155, 0), .026, SAIL, 0x0c0d10, size=.82)
    if S.LEVEL:
        [lay(word('E', .026, .0002, 'trim', 0xf2f4f6, None, bold=.02, name='signs'), s.hull, spin(T.frame(x, 1.225, 0), rz=PI)) for x in (.285, -.285)]
    n = word('38', .240, .0004, 'gloss', 0xf2f4f6, None, bold=.030, shear=.10, space=.96, name='number'); M = spin(T.frame(0, 1.62, 0), rz=PI)
    lay(n, s.hull, M)
    f = s.hull.hit((-.085, .232, 4), (0, 0, -1)) or s.hull.hit((.085, .232, 4), (0, 0, -1)); f = Vector((-abs(f.x), f.y, f.z)); towstrap(spin(frame(f, (1, 0, 0), (0, 1, 0)), rx=.15), .060, .028)


def lay(q, k, M):
    """Lay a flat piece made on the board M on the skin k, also on the half that is not there (k is the left half)."""
    n = Vector((M[0][2], M[1][2], M[2][2]))
    for i, v in enumerate(q.V):
        o = M @ Vector((v[0], v[1], 0)); sg = -1 if o.x < 0 else 1; o.x = abs(o.x); d = Vector((n.x * sg, n.y, n.z)); h = k.hit(o + d * .08, -d) or k.near(o); a = h + k.normal(h) * (v[2] + .0003); q.V[i] = (sg * a.x, a.y, a.z)
    return q


def build(s, c):
    mouth(s); lamps(s); brakeduct(s); louvre(s); foils(s); divers(s); signs(s)
