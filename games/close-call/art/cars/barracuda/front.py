"""The Barracuda 8's face: a black grille as wide as the car under a brow that leans forward and falls towards the middle, four round lamps deep inside it, a slim
bumper in the car's colour, a wide mouth with the radiator and two brake inlets that share its slanting ends, and a black splitter. On the hood: the raised
black middle, and the scoop on the engine that comes up through it (the shaker)."""
from kit.parts import *
from kit import body as BK, parts as PK

GAME = dict(lens=0xdfe4ea)

GRILLE = [(-.874, .566), (-.500, .550), (0, .542), (.500, .550), (.874, .566), (.882, .741), (.500, .724), (0, .702), (-.500, .724), (-.882, .741)]
GR = [.026, .5, .5, .5, .026, .030, .5, .5, .5, .030]
LAMPS = [(.768, .0705), (.596, .0705)]                                       # x, radius
MOUTH, MR = [(-.606, .214), (.606, .214), (.548, .392), (-.548, .392)], [.030, .030, .040, .040]
INLET, IR = [(.664, .216), (.862, .226), (.878, .392), (.612, .392)], [.026, .030, .034, .036]
SATIN, BLADE_ = 0x1a1b1f, 0x14151a


def face(s): return nose(s, .165, .764)
def top(s): return hood(s, .66, 2.36, .70)


# ---------------------------------------------------------------------------------------------- the grille

def cutout(s, T, pts, r):
    """The hole for a shape across the middle (left half, a little over the centre line, its real height there: the brow dips)."""
    q = Shape(T.xy(pts), r).ring(0, S.pick(2, 4, 9), S.pick(.14, .040, .014)); k = len(q); out = []; e = -.03
    for i in range(k):
        a, b = q[i], q[(i + 1) % k]
        if a[0] >= e: out.append(a)
        if (a[0] >= e) != (b[0] >= e): t = (e - a[0]) / (b[0] - a[0]); out.append(a + (b - a) * t)
    out = np.array(out); P, v = PK._view(T, out); L = np.array([v.uv(Vector(p)) for p in P]); clear(s, L, v); return fastcut(s, L, v, .03)


def lampy(x): return .6415 + .0095 * (x - .6) / .2      # they follow the brow


def units(s):
    T = face(s); return [(T.u(x), lampy(x), r, seat(s, T, T.u(x), lampy(x), r, .040, aim=(.05 + .10 * (x - .55) / .2, -.02, 1))) for x, r in LAMPS]


def lamps(s):
    """Round sealed beams on their own cans, standing free in the dark in front of the teeth."""
    for u, v, r, M in units(s):
        sealed(M, r, WARM, ring=True, rimcol=0x9aa1ab); turned([(r + .0100, -.060), (r + .0100, -.0060), (r + .0085, -.0025), (r + .0050, -.0012), (r + .0005, -.0030)] if S.LEVEL else [(r + .009, -.05), (r + .009, -.003), (r, -.003)], 'gloss', 0x101115, M, name='lamp cans')


def teeth(s, T):
    """The grille: upright blades like a row of teeth from corner to corner, a bright spear across them."""
    us = units(s); p = .0258 * S.pick(2.2, 1.25, 1); n = int(.852 / p); y0 = lambda x: float(np.interp(abs(x), [0, .5, .88], [.537, .545, .560])); y1 = lambda x: float(np.interp(abs(x), [0, .5, .88], [.716, .735, .751]))
    for i in range(-n, n + 1):
        x = i * p; runs = [(y0(x), y1(x))]
        for u, v, r, M in us:
            d = abs(abs(x) - M.translation.x); R = r + .006
            if d < R: h = math.sqrt(R * R - d * d); runs = [(y0(x), M.translation.y - h), (M.translation.y + h, y1(x))]
        for a, b in runs:
            if b - a > .006: u = T.u(x); ribbon(T, [(u, a), (u, (a + b) / 2), (u, b)], [(-.0044, -.090), (-.0030, -.0600), (0, -.0560), (.0030, -.0600), (.0044, -.090)] if S.LEVEL == 2 else [(-.0044, -.085), (0, -.0560), (.0044, -.085)], 'gloss', 0x4b4f59, caps=False, name='teeth', smooth=30)
    for sg in (1, -1):  # the spear
        U = np.linspace(.062, .508, S.pick(4, 10, 32)); P = [(sg * T.u(x), .6290 + .021 * (x / .6) ** 1.4) for x in U]; ribbon(T, P if sg > 0 else P[::-1], [(-.0060, -.062), (-.0060, -.051), (-.0035, -.0480), (.0035, -.0480), (.0060, -.051), (.0060, -.062)], 'metal', 0xa9afb9, name='spear')


def grille(s):
    T = face(s); hole = rolled(T, Shape(T.xy(GRILLE), GR), roll=(.012, .012, .012), sink=.014, throat=.044, taper=.004, rim=.005, deep=.040, name='rolled lip')
    duct(T, hole, -.080, -.125, .004); teeth(s, T); sign(T.frame(0, .626, -.040), .042)


def sign(M, h, back_=True):
    """The car's own sign: a leaning 8 made of two bars bent into slanted boxes, chrome, red between them."""
    k = .34; up = lambda y: y * k; P = lambda w, y0, y1: [(-w + up(y0), y0), (w + up(y0), y0), (w + up(y1), y1), (-w + up(y1), y1)]; n = S.pick(1, 3, 6)
    a, b = h * .98, h * .80; lo, hi = P(a * .80, -h, -h * .02), P(b * .80, h * .02, h * .90)
    for q, r in ((lo, h * .30), (hi, h * .26)):
        O = Shape(q, r); I = O.ring(h * .215); O_ = O.ring(0)
        plate([tuple(p) for p in O_], h * .16, 'metal', 0xb6bcc6, M, r=S.pick(0, h * .02, h * .045), seg=S.pick(1, 1, 3), holes=[[tuple(p) for p in I][::-1]], name='badge')
        plate([tuple(p) for p in O.ring(h * .20)], h * .05, 'gloss', 0xb3141f, M, name='badge')


# ---------------------------------------------------------------------------------------------- the lower half

def mouths(s):
    T = face(s); hole = rolled(T, Shape(T.xy(MOUTH), MR), roll=(.010, .012, .018), sink=.018, throat=.042, taper=.005, rim=.005, deep=.030)
    honey(T, hole, .050 * S.pick(1.4, 1, 1), .026 * S.pick(1.4, 1, 1), -.048, .012, .0024, 'brick', col=0x17181c, name='mouth mesh'); duct(T, hole, -.066, -.260, .010)
    if S.LEVEL: core(Matrix.Translation((0, .303, 2.262)), 1.02, .165, col=0x8a9099, bars=0x767c86)


def inlets(s):
    T = face(s); q = Shape(T.xy(INLET), IR); hole = rolled(T, q, roll=(.008, .010, .014), sink=.014, throat=.034, taper=.004, rim=.004, deep=.030)
    duct(T, hole, -.058, -.140, .010); slats(T, hole, (.262, .306, .350), .0095, .040, -.026, BLADE, lean=.012, col=BLADE_)
    if S.LEVEL: M = T.frame(T.u(.745), .300, -.072); turned([(.052, -.004), (.052, .002), (.044, .003), (.040, -.004), (.036, -.05)], 'trim', 0x15161a, M, name='brake duct')


def markers(s):
    """Amber lamps in the bumper's own edge, and the side marker."""
    T = face(s); q = Shape(T.xy([(.690, .424), (.868, .428), (.872, .452), (.690, .448)]), .006); lampbox(s, T, q, deep=.022, cover=0xd98a3a, name='indicator'); a, b = T.u(.700), T.u(.862)
    lightline(T, [(a, .4365), (b, .4400)], .010, -.012, .004, 'cells', pitch=.0125, slot='head', col=AMBER)


def chin(s):
    T = face(s); splitter(s, T, .152, out=.050, corner=.034, back=.075, thick=.011, slot='gloss', col=0x0f1013, rim=0x0c0d10, stays=0, screws=0)


# ---------------------------------------------------------------------------------------------- the hood

HOLE = dict(x=.232, z0=.800, z1=1.372, r=(.085, .060))                       # the opening for the shaker
def half(z): return float(np.interp(z, [.55, 1.2, 1.9, 2.35], [.405, .372, .318, .268]))    # half the width of the raised middle
def rise(z): return .0010 + .0235 * float(ease((2.325 - z) / .52)) * (1 - .35 * float(ease((1.1 - z) / .5)))


def rear_edge(s, x): n = s.net; return float(np.interp(abs(x), [n.at('cowl', j).x for j in np.linspace(0, 2, 24)], [n.at('cowl', j).z for j in np.linspace(0, 2, 24)]))


def bulge(s, x, z, under=0.0):
    """A point of the raised black middle of the hood."""
    w = half(z); a = abs(x); e = float(ease((w - a) / .030)); y = s.hit((x, 3, z), (0, -1, 0)) or s.near((x, .9, z)); return Vector((x, y.y + .0008 + (rise(z) - .0008) * e + .004 * (1 - (a / w) ** 2) - under, z))


def ringpath(d=0.0, n=None):
    """The outline of the hole for the scoop, moved out by d, as (x, z)."""
    h = HOLE; r0, r1 = h['r']; x, z0, z1 = h['x'], h['z0'], h['z1']; q = Shape([(-x * .80, z0), (x * .80, z0), (x, z1), (-x, z1)], [r1, r1, r0, r0]); return np.array(shrink(q.ring(0, S.pick(3, 6, 14), S.pick(.09, .04, .016)), -d))


def middlehood(s):
    """The raised middle: a skin of its own over the hood, satin black, open round the shaker."""
    L = ringpath(.0085); nx, nz = S.pick(4, 9, 22), S.pick(8, 22, 64); V, F, C = [], [], []
    zb = lambda x: rear_edge(s, x) + .004; Z1 = 2.338
    U = np.concatenate([-np.array([1.0, .992, .97, .945, .915])[:S.pick(3, 5, 5)], np.linspace(-.88, .88, 2 * nx + 1), np.array([.915, .945, .97, .992, 1.0])[-S.pick(3, 5, 5):]])
    G = [[(u, t) for u in U] for t in np.linspace(0, 1, nz + 1)]
    def at(u, t): z_ = zb(u * .40) + (Z1 - zb(u * .40)) * t; return bulge(s, u * half(z_), z_)
    b = bmesh.new(); W = [[b.verts.new(at(u, t)) for u, t in row] for row in G]
    for i in range(nz):
        for j in range(len(U) - 1): b.faces.new((W[i][j], W[i][j + 1], W[i + 1][j + 1], W[i + 1][j]))
    b.normal_update()
    if sum(f.normal.y for f in b.faces) < 0: bmesh.ops.reverse_faces(b, faces=b.faces[:]); b.normal_update()
    q = Skin.__new__(Skin); q.bm, q.tag = b, None; q.ref = b.copy(); q.ref.verts.ensure_lookup_table(); q.ref.faces.ensure_lookup_table(); q.ref.normal_update(); q.tree = BVHTree.FromBMesh(q.ref)
    v = TopView(); q.cut(L, v); q.part('trim', SATIN, name='hood middle')
    B = [Vector((x, bulge(s, x, z).y, z)) for x, z in L]                      # its rolled edge round the hole, and a wall down into the engine bay
    rows = [[(p + Vector((0, a, 0)))[:] for p in B] for a in (0, -.002, -.05)]; R = [rows[0]]
    for d, a in ((.0022, -.0006), (.0032, -.0030), (.0034, -.0600)): L2 = ringpath(.0085 - d); R.append([(x, p.y + a, z) for (x, z), p in zip(L2, B)])
    c = np.array([0, .8, (HOLE['z0'] + HOLE['z1']) / 2]); turn_in(grid(np.array(R), 'trim', SATIN, wrap=True, name='hood middle', smooth=50), c)
    # the rear edge turns down over the scuttle, the sides end in a hairline of a step
    X = np.linspace(-half(.6), half(.6), S.pick(6, 15, 41)); E = [bulge(s, x, zb(x)) for x in X]; R = [[(p.x, p.y + a, p.z + d) for p in E] for a, d in ((0, 0), (-.0015, -.0018), (-.020, -.0022))]; turned_to(grid(np.array(R), 'trim', SATIN, name='hood middle', smooth=50), (0, 0, -1))


def turned_to(p, d): return turn_out(p, np.array([0, .8, 0]) - np.array(d) * -9.0) if False else _look(p, d)


def _look(p, d):
    t = sum(float(np.dot(np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]]), d)) for f in p.F)
    if t < 0: p.F = [f[::-1] for f in p.F]
    return p


def shaker(s):
    """The scoop stands on the engine and shakes with it: a base plate with a rubber skirt in the hole, and on it the hood scoop in the car's colour, its mouth to the front."""
    h = HOLE; L = ringpath(-.002); zc = (h['z0'] + h['z1']) / 2; b = S.LEVEL
    y_ = lambda x, z: bulge(s, x, z).y
    # base: a black dished tray that fills the hole a finger lower than the hood
    B = [(x, y_(x, z) - .006, z) for x, z in L]; I = ringpath(-.030); R = [[(x, y - .05, z) for x, y, z in B], [(x, y - .0015, z) for x, y, z in B], B, [(x, y_(x, z) - .0045, z) for x, z in ringpath(-.010)], [(x, y_(x, z) - .012, z) for x, z in I], [(x * .001, y_(0, zc) - .012, zc + (z - zc) * .001) for x, z in I]]
    _look(grid(np.array(R), 'trim', 0x141518, wrap=True, name='shaker tray', smooth=40), (0, 1, 0))
    sweep([(x, y_(x, z) - .0045, z) for x, z in ringpath(.0015)], circle(.0052, S.pick(4, 6, 10)), 'soft', 0x101114, closed=True, name='shaker seal')
    # the scoop itself: sections from the rear foot to the lip
    z0, z1 = h['z0'] + .050, h['z1'] - .040; n, m = S.pick(5, 12, 40), S.pick(9, 19, 57); A = np.linspace(-1, 1, m); H = .043
    def sec(t, sh=0.0, out=0.0):
        z = z0 + (z1 - z0) * t; w = (.120 + .062 * float(ease(t * 1.15))) - sh; hh = H * (.16 + .84 * float(ease(t * 1.35 + .02)) ** .9) - sh; row = []
        for a in A:
            e = (1 - abs(a) ** 4.6) ** (1 / 2.6); d = .030 * e * float(ease((t - .55) / .45)) * (1 - .35 * a * a); x = w * a * (1 - .10 * e); base = y_(x, z) - .010; mid = .0035 * (1 - a * a) * float(ease((t - .3) * 2)); row.append((x, base + (hh + .010) * e + mid, z + d))
        return row
    T_ = np.linspace(0, 1, n); O = np.array([sec(t) for t in T_]); outer = _look(grid(O, 'paint', 0xffffff, name='shaker', smooth=50), (0, 1, 0)); In = np.array([sec(t, .0060) for t in T_])
    lipz = In[-1] + np.array([0, 0, -.004]); mid_ = (O[-1] + In[-1]) / 2 + np.array([0, .0004, .0045]); _look(grid(np.array([O[-1], O[-1] * .7 + mid_ * .3 + [0, 0, .0022], mid_, In[-1] * .7 + mid_ * .3 + [0, 0, .0022], lipz]), 'paint', 0xffffff, name='shaker', smooth=60), (0, 0, 1))
    i0 = int(n * .45); _look(grid(In[i0:], 'trim', INK, name='shaker', smooth=50), (0, -1, 0)); E = In[i0]; g = E.mean(0); _look(Part(np.concatenate([E, [[0, E[0][1], g[2]]]]), [(j, j + 1, m) for j in range(m - 1)], 'trim', SHADE, name='shaker'), (0, 0, 1))
    e0 = O[0]; e1 = O[1]; back = np.stack([e0[:, 0] * .985, np.maximum(e0[:, 1] - .004, [y_(x, z0) - .013 for x in e0[:, 0]]), e0[:, 2] - .0045], 1); foot_ = np.stack([e0[:, 0] * .97, [y_(x, z0) - .0135 for x in e0[:, 0]], e0[:, 2] - .0065], 1)      # the rear edge rolls down onto the tray
    _look(grid(np.array([e0, e0 * .3 + back * .7 + [0, .0012, 0], back, foot_]), 'paint', 0xffffff, name='shaker', smooth=70), (0, .3, -1))
    if b:  # a mesh of upright bars in the mouth and one web in the middle
        for x in (-.108, -.054, 0, .054, .108): y0 = y_(x, z1) - .010; y1 = y0 + (H + .010) * (1 - abs(x / .182) ** 4.6) ** (1 / 2.6) - .005; box((x, (y0 + y1) / 2, z1 - .006), (.007 if x == 0 else .0035, y1 - y0, .030), 'gloss', 0x16171b, r=.0010, seg=1, name='shaker')
    lip_ = [(x, y_(x, z1) - .0045 + .0010, z1 + .0010) for x in np.linspace(-.172, .172, S.pick(3, 9, 25))]; sweep(lip_, rounded([(-.010, -.006), (.008, -.006), (.008, .0035), (-.010, .0050)], .003, S.pick(1, 2, 4)), 'paint', 0xffffff, up=(0, 1, 0), name='shaker')


def pins(s):
    T = top(s)
    for x in (.470,): hoodpin(T.frame(x, 2.195, .0), .0150)


def cutmiddle(s):
    """Take the painted hood away under the raised middle (left half)."""
    zb = [(x, rear_edge(s, x) - .02) for x in np.linspace(-.05, half(.6) - .006, 9)]; side_ = [(half(z) - .0055, z) for z in np.linspace(.64, 2.330, 24)]; L = dense(zb + side_ + [(-.05, 2.330)], .04, True); fastcut(s, np.array(L), TopView(), .1, where=lambda q: q.y > .72)


def black(name, ok, slot='trim', col=SATIN):
    """Painted pieces with that name inside the stripe turn black."""
    for p in [p for p in Part.all if p.name == name and p.slot == 'paint']:
        F = [f for f in p.F if all(ok(p.V[i]) for i in f)]
        if not F: continue
        gone = set(F); q = p.copy(); q.F, q.slot, q.C = F, slot, np.tile(lin(col), (len(q.V), 1)); p.F = [f for f in p.F if f not in gone]


def browstripe(s):
    """The black of the hood runs on over the brow into the grille."""
    w = half(2.35); v = View((0, -.72, -.69), (0, 1, 0)); L = dense([v.uv(Vector((x, y, z))) for x, y, z in ((-.03, .80, 2.300), (w, .80, 2.300), (w + .001, .70, 2.44), (-.03, .70, 2.44))], .03, True)
    s.patch(fastcut(s, L, v, .02, where=lambda q: q.z > 2.28 and q.y > .69), 'trim', SATIN, name='stripe'); black('edges', lambda p: abs(p[0]) < w + .001 and p[2] > 2.28 and p[1] > .72)


def build(s, c):
    T = face(s); cutout(s, T, GRILLE, GR); lamps(s); cutout(s, T, MOUTH, MR); rolledcut(s, T, Shape(T.xy(INLET), IR)); inlets(s); markers(s); chin(s); pins(s); cutmiddle(s); browstripe(s)


def badges(s, c):
    """The engine's size behind the front wheels, the car's sign on the rear pillars."""
    for sg in (1, -1):
        p = s.hit((sg * 3, .515, .845), (-sg, 0, 0)); n = s.normal(p); q = text('6.4', .062, .0030, 'metal', 0xb6bcc6, bevel=S.pick(0, 0, .0006), shear=.24, space=1.02, res=S.pick(2, 3, 8), name='badge'); BK.wrap(q, s, BK.stand(p + n * .0002, n))
        p = c.hit((sg * 3, 1.052, -1.335), (-sg, 0, 0)); sign(BK.stand(p - c.normal(p) * .0012, c.normal(p)), .034)


def middle(s, c):
    BK.fuel_flap_fit(s, slot='metal', col=0x9aa1ab, screws=8); badges(s, c)
    grille(s); black('rolled lip', lambda p: abs(p[0]) < half(2.35) + .001 and p[1] > .68); mouths(s); middlehood(s); shaker(s); [black(n_, lambda p: abs(p[0]) < half(.6) + .002 and .40 < p[2] < .72 and p[1] > .80) for n_ in ('scuttleedge', 'hoodedge')]
