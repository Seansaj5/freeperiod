"""The Tempo 88's body: a wedge of flat steel sheets. A black moulding in a groove runs right round the car at bumper height; above it the side leans in, flat, to a
crisp shoulder, below it the side is tucked under to a black sill. Flat lid, very flat windscreen, one straight line from the roof down over black louvres to
an upright tail; black bumpers at both ends. (See kit/body.py for the lines of the net and every function used here.)"""
from kit.body import *

ROWS = [  # name, z in the middle, z at the shoulder, how the row bends
    ('nose', 2.000, 1.930, 4.5), ('', 1.930, 1.860, 4.0), ('', 1.800, 1.730, 3.4), ('', 1.620, 1.550, 3.0), ('', 1.400, 1.330, 2.6), ('axle', 1.250, 1.183, 2.4), ('', 1.090, 1.000, 2.2),
    ('ramp', .960, .815, 2.0), ('door', .880, .690, 2.0), ('cowl', .800, .570, 2.0), ('', .560, .380, 2.0), ('', .280, .160, 2.0), ('header', .000, -.060, 2.0), ('', -.260, -.280, 2.0), ('roofend', -.600, -.560, 2.0),
    ('haunch', -.840, -.760, 2.0), ('haunch2', -1.020, -.900, 2.0), ('', -1.200, -1.070, 2.0), ('', -1.420, -1.270, 2.0), ('', -1.650, -1.500, 2.2), ('deck', -1.820, -1.690, 2.4), ('', -1.930, -1.830, 3.4), ('tail', -2.000, -1.915, 5.0)]
_slope = lambda z: 1.122 + (z + .600) * (1.122 - .893) / (-.600 + 1.900)              # the straight line of the back
LINES = {
    'y0': [(2.000, .700, 1), (1.62, .748), (1.25, .797), (.96, .845), (.800, .870, 1), (.560, .952), (.280, 1.045), (.000, 1.122, 1), (-.26, 1.140), (-.600, 1.122, 1), (-.95, _slope(-.95)), (-1.40, _slope(-1.40)), (-1.820, _slope(-1.82), 1), (-2.000, .885)],
    'x2': [(1.95, .700), (1.55, .705), (1.20, .712), (.90, .722), (.640, .735, 1), (.440, .682), (.200, .618), (-.040, .560, 1), (-.28, .552), (-.58, .556, 1), (-.95, .590), (-1.35, .640), (-1.72, .690, 1), (-1.95, .700)],
    'y2': [(1.95, .704), (1.55, .752), (1.20, .798), (.90, .842), (.640, .872, 1), (.440, .950), (.200, 1.036), (-.040, 1.106, 1), (-.28, 1.120), (-.58, 1.104, 1), (-.95, _slope(-.95) - .016), (-1.35, _slope(-1.35) - .012), (-1.72, _slope(-1.72) - .008, 1), (-1.95, .884)],
    'x4': [(1.93, .770), (1.55, .782), (1.20, .790), (.86, .800), (.45, .806), (-.30, .808), (-.80, .806), (-1.20, .802), (-1.60, .790), (-1.90, .770)],
    'y4': [(1.93, .702), (1.55, .750), (1.20, .796), (.86, .838), (.45, .862), (-.30, .876), (-.80, .884), (-1.20, .890), (-1.60, .892), (-1.90, .880)],
}
#             5 crest       6 shelf       7 shoulder    8             9 moulding    10 low line   11 sill       12
SECTIONS = {
    1.860: [(.800, .706), (.832, .702), (.856, .688), (.880, .640), (.898, .585), (.888, .430), (.872, .290), (.858, .200)],
    1.730: [(.806, .722), (.842, .718), (.868, .703), (.892, .648), (.908, .585), (.900, .425), (.886, .280), (.872, .196)],
    1.550: [(.812, .746), (.850, .742), (.878, .726), (.902, .660), (.918, .585), (.911, .420), (.898, .270), (.884, .194)],
    1.330: [(.816, .775), (.856, .771), (.884, .754), (.908, .676), (.924, .585), (.918, .415), (.905, .265), (.891, .193)],
    1.183: [(.818, .794), (.858, .790), (.886, .772), (.910, .686), (.925, .585), (.919, .412), (.906, .262), (.892, .193)],
    1.000: [(.820, .814), (.859, .810), (.886, .791), (.909, .696), (.924, .585), (.917, .410), (.904, .260), (.890, .193)],
    .815: [(.822, .834), (.859, .830), (.884, .810), (.907, .706), (.923, .585), (.910, .408), (.896, .258), (.884, .193)],
    .690: [(.823, .846), (.859, .842), (.883, .821), (.906, .712), (.923, .585), (.906, .407), (.892, .257), (.881, .193)],
    .380: [(.824, .860), (.859, .855), (.882, .833), (.906, .718), (.924, .585), (.903, .407), (.889, .257), (.879, .193)],
    -.280: [(.825, .873), (.860, .867), (.883, .843), (.907, .723), (.925, .585), (.903, .409), (.889, .258), (.879, .193)],
    -.760: [(.824, .882), (.860, .876), (.885, .850), (.909, .727), (.926, .585), (.911, .411), (.897, .260), (.884, .194)],
    -1.070: [(.822, .888), (.861, .881), (.888, .855), (.912, .729), (.927, .585), (.921, .414), (.908, .264), (.894, .196)],
    -1.270: [(.820, .890), (.860, .883), (.888, .857), (.912, .730), (.927, .585), (.922, .417), (.909, .268), (.895, .200)],
    -1.500: [(.815, .891), (.856, .884), (.885, .858), (.910, .730), (.925, .585), (.919, .424), (.905, .285), (.891, .222)],
    -1.690: [(.808, .890), (.848, .883), (.878, .857), (.904, .729), (.920, .585), (.912, .436), (.897, .315), (.883, .262)],
    -1.830: [(.798, .886), (.836, .879), (.866, .853), (.894, .726), (.912, .585), (.902, .448), (.886, .345), (.872, .300)],
}
FRONT = dict(corner=[(.805, .698, 1.930), (.832, .692, 1.937), (.852, .672, 1.944), (.872, .600, 1.952), (.892, .572, 1.985), (.888, .470, 1.996), (.872, .395, 1.985), (.846, .250, 1.935), (.800, .212, 1.880)],
             middle=[(.700, 2.000), (.688, 2.012), (.655, 2.022), (.598, 2.034), (.574, 2.112), (.480, 2.1335), (.398, 2.122), (.250, 2.050), (.212, 1.985)], bow=4.5)
REAR = dict(corner=[(.785, .880, -1.915), (.818, .866, -1.924), (.842, .820, -1.936), (.868, .640, -1.965), (.890, .598, -1.990), (.886, .500, -2.002), (.874, .410, -1.990), (.850, .345, -1.950), (.800, .318, -1.890)],
            middle=[(.885, -2.000), (.868, -2.012), (.815, -2.026), (.630, -2.052), (.600, -2.112), (.500, -2.1335), (.408, -2.122), (.342, -2.070), (.316, -1.990)], bow=5.0)
CREASES = [
    ('line', 2, [(1.93, .3), (1.6, .5), (.85, .7), (.60, .85), (-.04, .8), (-.58, .8), (-1.6, .8), (-1.9, .4)]),
    ('line', 4, [(1.9, .2), (.95, .5), (.70, 1), (-1.55, 1), (-1.8, .5)]),
    ('line', 7, [(1.92, .6), (1.7, .92), (-1.75, .92), (-1.9, .7)]),
    ('line', 9, .92), ('line', 12, .6),
    ('row', 'cowl', (.95, .95, .8, .2, 0)), ('row', 'header', (.75, .75, .6, 0, 0)), ('row', 'roofend', (.8, .8, .6, 0, 0)), ('row', 'deck', (.5, .5, .3, 0, 0)), ('row', 'nose', .95), ('row', 'tail', .95),
    ('front', 3, .9), ('front', 4, .9), ('front', 6, .6), ('front', 7, .8), ('rear', 3, .9), ('rear', 4, .9), ('rear', 6, .6), ('rear', 7, .8)]

JET, SATIN, BUMPER = 0x101114, 0x2b2c2e, 0x47433d
MOULD = .585


def skin(level): return NET.skin(level)
def canopy(level): return NET.canopy(level)


def rise(co):
    """Behind the rear wheel, and in front of the front one, the underside climbs to the bumpers."""
    if co[1] > .335 or -1.56 < co[2] < 1.52: return co
    k = min(1.0, (abs(co[2]) - (1.52 if co[2] > 0 else 1.56)) / .20); lo = .192 + (.045 if co[2] > 0 else .125) * k * k * (3 - 2 * k); return Vector((co[0], max(co[1], lo), co[2]))


NET = Net(ROWS, LINES, SECTIONS, FRONT, REAR, creases=CREASES, shape=rise, crown=(.95, .92), bulge=.004, valley=.001, fair=2e-5)
BUMPF, BUMPR, SILL = 1.785, -1.790, .268                   # where the black bumpers begin (z), and the top of the black sill (y)


def moulding(s):
    """The black strip in its groove, from bumper to bumper, broken by the wheels and the gaps of the door."""
    a = math.sqrt((S.ARCH + .020) ** 2 - (MOULD - S.WR) ** 2)
    for z1, z0 in ((BUMPF, S.AXF + a), (S.AXF - a, .5505), (.5395, -.6345), (-.6455, S.AXR + a), (S.AXR - a, BUMPR)): rub_strip(s, [(z1, MOULD), (z0, MOULD)], h=.024, out=.0065, col=SATIN, name='moulding')


def louvres(s, c):
    """Five broad black slats over the engine and the rear window, in a black frame."""
    kw = dict(name='louvres', group='shell'); half = lambda z: float(np.interp(-z, [.62, 1.80], [.500, .640]))
    def on(x, z, d):
        p = c.hit((abs(x), 3, z), (0, -1, 0)); k = c
        if p is None or p.y < .80: p, k = s.hit((abs(x), 3, z), (0, -1, 0)), s
        return p + k.normal(p) * d
    for z in np.linspace(-.760, -1.690, 5):
        X = half(z) - .010; U = np.linspace(-X, X, S.pick(5, 13, 40)); R = []
        for x in U:
            p, q = on(x, z + .082, .010), on(x, z - .078, .046); p.x = q.x = x; t = (q - p).normalized(); m = t.cross(Vector((1, 0, 0))).normalized(); m = m if m.y > 0 else -m; h = .0030
            R.append([p - m * h, p + m * h * .3, p.lerp(q, .2) + m * h, p.lerp(q, .93) + m * h, q + m * h * .3, q - m * .0110, q - m * .0110 - t * .0030, q - t * .0050 - m * h, p.lerp(q, .4) - m * h])
        R = np.array([[v[:] for v in r] for r in R]); outward(grid(R, 'trim', 0x36373a, wrap=True, smooth=34, **kw)); m_ = R.shape[1]
        for r in (R[0], R[-1]): e = Part(r, [tuple(range(m_))], 'trim', SATIN, **kw); s_ = 1 if r[0][0] > 0 else -1; e.F = e.F if np.cross(r[2] - r[0], r[5] - r[0])[0] * s_ > 0 else [f[::-1] for f in e.F]
    for sx in (1, -1):                                                          # the rails they stand on
        P_ = [on(half(z), z, .0010) for z in np.linspace(-.640, -1.790, S.pick(5, 14, 44))]
        sweep([(sx * p.x, p.y, p.z) for p in P_], rounded([(-.012, 0), (.012, 0), (.010, .030), (-.010, .030)], .004, S.pick(1, 2, 4)), 'trim', SATIN, up=[(0, 1, .16)] * len(P_), **kw)


def sail(c):
    """The steel pillar behind the door has two upright black slats, and the quarter window's rear tip three small ones."""
    n, m = S.pick(2, 3, 5), S.pick(4, 10, 24)
    for z in (-.752, -.832):
        R = []
        for y in np.linspace(.912, 1.030, m):
            row = []
            for w in np.linspace(-.021, .021, n): q = z + w + (y - .912) * .10; p = c.hit((3, y, q), (-1, 0, 0)); row.append((p + c.normal(p) * .0032)[:])
            R.append(row)
        g_ = grid(np.array(R), 'gloss', JET, name='sail slats', group='shell'); a, b, d = (Vector(g_.V[i]) for i in g_.F[0][:3]); g_.F = g_.F if (b - a).cross(d - b).x > 0 else [f[::-1] for f in g_.F]


def framelet(c):
    """The small pane that opens in the door glass, in its black frame."""
    L = [(.250, .895), (.190, .968), (.120, .985), (-.210, .985), (-.250, .965), (-.262, .895)]; P_ = []
    for z, y in L: p = c.hit((3, y, z), (-1, 0, 0)); P_.append(p + c.normal(p) * .0015)
    sweep([p[:] for p in P_], rounded([(-.0075, -.001), (.0075, -.001), (.0065, .0040), (-.0065, .0040)], .0012, S.pick(1, 2, 3)), 'trim', JET, up=[c.normal(p)[:] for p in P_], name='toll window', group='shell')


def split(s):
    """The skin is cut along level and upright lines, so that sill and bumpers can be black and the rest bare steel."""
    for co, no in (((0, MOULD, 0), (0, 1, 0)), ((0, SILL, 0), (0, 1, 0)), ((0, 0, BUMPF), (0, 0, 1)), ((0, 0, BUMPR), (0, 0, 1))):
        g = list(s.bm.faces) + list(s.bm.edges) + list(s.bm.verts); bmesh.ops.bisect_plane(s.bm, geom=g, dist=1e-5, plane_co=co, plane_no=no)
    def dark(f): m = f.calc_center_median(); return m.y < SILL or (m.y < MOULD and (m.z > BUMPF or m.z < BUMPR))
    s.part('trim', BUMPER, where=dark, name='bumpers and sill'); return dark


def build(s, c):
    n = NET; k, g = Cuts(s), Cuts(c)
    arches(k); hood(k, 2.0, front=.35, r=.012)
    door(k, [(.560, .860), (.556, .72), (.545, .585), (.505, .40), (.470, .275)], [(-.680, .885), (-.668, .74), (-.640, .585), (-.545, .40), (-.450, .275)], r=(.012, .012))
    k.fold(edges=[('cowl', 2.5, dict(r=.0030, d=.020, wall='paint', wallcol=P, name='hoodedge'))])
    for z in (S.AXF, S.AXR): arch_band(s, z, 'roll'); arch_feet(s, z); liner(s, z)
    under(s)
    L, v = screen_outline(n, 'front', gap=.040, pillar=.034, top=.022); pane(c, g, L, v); scuttle(c, g, .040)
    L, v = screen_outline(n, 'rear', gap=.030, pillar=.045, top=.030, head='roofend', r=(.02, .02)); pane(c, g, L, v, name='rearwindow', tint=0x14171a)
    W = dlo(n, [(.500, .885), (.030, 1.075)], [(-1.800, .892), (-.640, 1.086)], sill=.010, rail=.036, r=(.006, .02, .008, .012))
    sidewindows(c, g, W, [('glass', (-.655, -.10)), ('paint', (-.965, -.10)), ('fixed', None)], waistcol=('trim', JET)); g.fold()
    sail(c); framelet(c); moulding(s); handle(s, -.300, .545, 'pocket', w=.10, h=.028, key=False); lock(s, -.600, .745, .010)
    mirror(s, c, (.945, .935, .430), 'hatch', cap=('trim', SATIN), lamp=None, size=(.086, .0540, .085), sq=(.46, .50), taper=.08, sweep=.10)


def middle(s, c): wipers(c); louvres(s, c)


def finish(s, c):
    dark = split(s); lighten(s.part('paint', P, name='skin', where=lambda q: not dark(q)), S.pick(.46, .55, 1)); c.part('paint', P, name='pillars', group='shell')
