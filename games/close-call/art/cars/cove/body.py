"""The Cove 92's body: an early-nineties wedge coupe. One straight line runs round the whole car at bumper height and carries a thin black rubbing strip;
above it the side leans in to a crisp shoulder, below it the side is tucked under. Low nose, windscreen far forward, a big glasshouse whose rear window
wraps round to black B-pillars, a long flat tail. (See kit/body.py for the lines of the net and every function used here.)"""
from kit.body import *

ROWS = [  # name, z in the middle, z at the fender's crest, how the row bends
    ('nose', 2.085, 1.850, 3.6), ('', 2.010, 1.778, 3.2), ('', 1.885, 1.680, 2.9), ('', 1.730, 1.545, 2.5), ('', 1.560, 1.400, 2.3), ('axle', 1.390, 1.240, 2.2), ('', 1.210, 1.060, 2.0),
    ('ramp', 1.060, .840, 2.0), ('door', .990, .735, 2.0), ('cowl', .930, .640, 2.0), ('', .720, .440, 2.0), ('', .430, .180, 2.0), ('header', .100, -.080, 2.0), ('', -.150, -.280, 2.0), ('', -.390, -.460, 2.0),
    ('haunch', -.620, -.640, 2.0), ('haunch2', -.860, -.840, 2.0), ('', -1.140, -1.050, 2.0), ('deck', -1.460, -1.270, 2.0), ('', -1.660, -1.490, 2.2), ('', -1.860, -1.710, 2.6), ('', -2.030, -1.880, 3.6), ('tail', -2.115, -1.970, 5.0)]

LINES = {
    'y0': [(2.085, .556), (1.95, .590), (1.60, .676), (1.25, .757), (1.05, .802), (.93, .828, 1), (.72, .948), (.43, 1.090), (.10, 1.214), (-.15, 1.262), (-.39, 1.270), (-.62, 1.244), (-.86, 1.184), (-1.14, 1.080), (-1.46, .934, 1), (-1.66, .918), (-1.86, .910), (-2.115, .904)],
    'x2': [(2.03, .500), (1.70, .560), (1.30, .620), (1.00, .672), (.729, .705, 1), (.50, .667), (.25, .622), (.02, .588), (-.20, .573), (-.42, .570), (-.62, .573), (-.86, .584), (-1.10, .604), (-1.364, .640, 1), (-1.60, .648), (-2.05, .630)],
    'y2': [(2.03, .570), (1.70, .664), (1.30, .755), (1.00, .812), (.729, .847, 1), (.50, .974), (.25, 1.092), (.02, 1.172), (-.20, 1.212), (-.42, 1.218), (-.62, 1.196), (-.86, 1.140), (-1.10, 1.058), (-1.364, .942, 1), (-1.60, .922), (-2.05, .904)],
    'x4': [(1.95, .640), (1.60, .700), (1.20, .747), (.90, .774), (.50, .796), (-.30, .802), (-.62, .798), (-.90, .790), (-1.20, .778), (-1.46, .770), (-1.95, .735)],
    'y4': [(1.90, .588), (1.60, .668), (1.20, .760), (.90, .808), (.50, .838), (-.30, .868), (-.62, .880), (-.90, .892), (-1.20, .901), (-1.46, .904), (-1.95, .891)],
}
#             5 crest       6 shelf       7 shoulder    8             9 the strip   10 low line   11 sill       12
SECTIONS = {
    1.778: [(.752, .622), (.800, .607), (.833, .580), (.853, .535), (.869, .478), (.863, .345), (.858, .235), (.851, .165)],
    1.680: [(.772, .655), (.822, .640), (.855, .612), (.874, .556), (.888, .482), (.884, .340), (.880, .228), (.873, .162)],
    1.545: [(.789, .697), (.840, .682), (.873, .653), (.888, .582), (.898, .487), (.894, .337), (.890, .222), (.883, .160)],
    1.400: [(.803, .737), (.855, .722), (.886, .692), (.898, .607), (.904, .492), (.899, .334), (.896, .218), (.889, .159)],
    1.240: [(.813, .772), (.865, .757), (.894, .727), (.902, .630), (.906, .497), (.901, .332), (.897, .216), (.890, .158)],
    1.060: [(.821, .797), (.870, .782), (.896, .752), (.901, .645), (.905, .500), (.899, .332), (.895, .216), (.888, .158)],
    .840: [(.830, .822), (.872, .807), (.891, .776), (.893, .658), (.900, .503), (.890, .333), (.886, .216), (.882, .158)],
    .680: [(.836, .836), (.870, .821), (.884, .789), (.886, .667), (.895, .505), (.874, .335), (.872, .216), (.876, .158)],
    .440: [(.840, .848), (.870, .833), (.882, .801), (.885, .674), (.895, .507), (.868, .338), (.868, .217), (.874, .158)],
    -.280: [(.842, .862), (.872, .847), (.884, .814), (.887, .683), (.897, .512), (.868, .348), (.870, .222), (.876, .159)],
    -.640: [(.844, .874), (.876, .858), (.890, .823), (.893, .690), (.901, .515), (.880, .352), (.878, .226), (.880, .160)],
    -.840: [(.846, .882), (.881, .866), (.899, .830), (.903, .695), (.908, .517), (.897, .352), (.892, .228), (.889, .161)],
    -1.050: [(.848, .891), (.885, .874), (.906, .837), (.911, .700), (.914, .520), (.909, .350), (.905, .230), (.898, .162)],
    -1.270: [(.848, .898), (.886, .881), (.908, .843), (.912, .703), (.914, .522), (.909, .350), (.905, .232), (.898, .164)],
    -1.490: [(.843, .897), (.882, .879), (.905, .842), (.910, .702), (.913, .524), (.907, .358), (.902, .242), (.895, .172)],
    -1.710: [(.832, .893), (.872, .875), (.897, .839), (.903, .698), (.909, .526), (.901, .376), (.895, .270), (.887, .203)],
    -1.880: [(.817, .889), (.858, .872), (.886, .836), (.893, .692), (.903, .528), (.895, .396), (.888, .298), (.879, .234)],
}
FRONT = dict(corner=[(.732, .590, 1.850), (.780, .575, 1.856), (.814, .550, 1.863), (.836, .515, 1.872), (.852, .475, 1.881), (.846, .350, 1.876), (.840, .245, 1.870), (.832, .168, 1.862), (.784, .124, 1.825)],
             middle=[(.556, 2.085), (.545, 2.108), (.522, 2.130), (.498, 2.144), (.470, 2.156), (.360, 2.150), (.250, 2.136), (.170, 2.125), (.122, 2.080)], bow=3.6)
REAR = dict(corner=[(.796, .888, -1.970), (.838, .871, -1.978), (.868, .836, -1.984), (.878, .690, -1.990), (.892, .530, -2.010), (.884, .408, -2.006), (.876, .312, -1.996), (.866, .248, -1.985), (.812, .218, -1.950)],
            middle=[(.904, -2.115), (.870, -2.121), (.830, -2.119), (.690, -2.114), (.530, -2.150), (.408, -2.146), (.312, -2.130), (.240, -2.112), (.212, -2.050)], bow=5.0)

CREASES = [
    ('line', 2, [(1.85, 0), (1.65, .4), (1.0, .6), (.75, .6), (.5, .4), (-.4, .35), (-.7, .25), (-1.25, .25), (-1.45, .3), (-1.9, 0)]),
    ('line', 4, [(1.0, 0), (.8, .5), (.6, 1), (-1.15, 1), (-1.3, .6), (-1.5, 0)]),
    ('line', 7, [(1.86, .2), (1.72, .6), (1.4, .85), (-1.75, .85), (-1.95, .7)]),
    ('line', 9, .75),
    ('line', 10, [(.85, 0), (.65, .5), (-.45, .5), (-.70, 0)]),
    ('line', 12, .5),
    ('row', 'cowl', (.95, .95, .8, .2, 0)), ('row', 'deck', (.75, .75, .4, 0, 0)), ('row', 'nose', .85), ('row', 'tail', .92),
    ('front', 4, .75), ('rear', 4, .75), ('front', 7, .5), ('rear', 7, .5), ('rear', 1, .5)]



def rise(co):
    """Behind the rear wheel the underside climbs to the edge of the bumper (the kit's net would hang down to the floor's height there)."""
    if co[2] > -1.700 or co[1] > .24: return co
    k = min(1.0, max(0.0, (-1.722 - co[2]) / .15)); return Vector((co[0], max(co[1], .118 + .098 * k * k * (3 - 2 * k)), co[2]))


D = dict(shape=rise, rows=ROWS, lines=LINES, sections=SECTIONS, front=FRONT, rear=REAR, creases=CREASES, ramp=True, fair=6e-5)
NET = Net(**D)


def skin(level): return NET.skin(level)
def canopy(level): return NET.canopy(level)


DOOR = [(.742, .812), (.744, .74), (.744, .60), (.738, .45), (.728, .30)], [(-.640, .88), (-.640, .80), (-.632, .66), (-.612, .50), (-.585, .36)]   # its front and rear edge (z, y), from the top
POST = (-.636, .34)                                        # where the door glass ends: z at the belt, and how far it leans forward per metre of height
BELT0 = .868
JET = 0x07080a
RISE = 14.48                                               # the row of the net at which the painted roof ends


def cutline(y, d=0.0): return POST[0] + d + POST[1] * (y - BELT0)   # one slanting line: rear edge of the door glass, and over the roof


def roofline(c):
    """Points along that line, from the belt up the side and over the roof to the middle."""
    o = Vector((0, .93, 0)); out = []
    for a in np.linspace(-.075, PI / 2, S.pick(40, 70, 130)):
        d = Vector((math.cos(a), math.sin(a), POST[1] * math.sin(a))); p = c.hit(Vector((0, o.y, cutline(o.y))) + d * 1.6, -d)
        if p is not None and p.y > .872: out.append(p)
    out[-1].x = 0; return out


def waistline(s):
    """Points along the car's widest line, from the middle of the nose round the side to the middle of the tail."""
    if NET.G is None: NET.cage()
    G = NET.G; K = [G[('f', j, 4)] for j in range(5)] + [G[(i, 9)] for i in range(NET.N)] + [G[('r', j, 4)] for j in range(4, -1, -1)]
    K = [K[1] * (-1, 1, 1)] + K + [K[-2] * (-1, 1, 1)]; Q = spline(K, S.pick(4, 8, 20)); Q = Q[S.pick(4, 8, 20):len(Q) - S.pick(4, 8, 20)]
    return [s.near(q) for q in Q]


STRIP = .0125   # half its height


def strip(s):
    """The thin black rubbing strip that runs round the whole car, broken by the wheels and the gaps of the doors."""
    Q = waistline(s); D_ = lambda z, y: math.hypot(z, y - S.WR) - S.ARCH - .0165; a = .0032
    runs = [lambda p: p.z > S.AXF and D_(p.z - S.AXF, p.y) > 0, lambda p: p.z < S.AXF and D_(p.z - S.AXF, p.y) > 0 and p.z > .7405 + a, lambda p: -.6135 + a < p.z < .7405 - a, lambda p: p.z < -.6135 - a and p.z > S.AXR and D_(p.z - S.AXR, p.y) > 0, lambda p: p.z < S.AXR and D_(p.z - S.AXR, p.y) > 0]
    fine = []
    for p, q in zip(Q, Q[1:]): m = max(1, int((q - p).length / .004)); fine += [p.lerp(q, i / m) for i in range(m)]
    fine.append(Q[-1]); b, o = STRIP, .0095
    prof = rounded([(-b, -.003), (-b * .96, o * .70), (-b * .66, o), (-b * .30, o), (-b * .22, o * .86), (b * .22, o * .86), (b * .30, o), (b * .66, o), (b * .96, o * .70), (b, -.003)], .0012, S.pick(1, 1, 3)) if S.LEVEL else [(-b, -.003), (-b * .8, o), (b * .8, o), (b, -.003)]
    for ok in runs:
        R = [p for p in fine if ok(p)]; R = [R[0]] + sparse(R, False, S.pick(.0015, .0006, .0002))[1:-1] + [R[-1]]
        if S.LEVEL: R = dense([p[:] for p in R], S.pick(.08, .05, .02)); R = [s.near(p) for p in R]
        sweep([p[:] for p in R], prof, 'trim', 0x131418, up=[s.normal(p)[:] for p in R], name='rubstrip')


TEAL, VIOLET = 0x12c4bd, 0x5a35d6


def decal(s):
    """The stripes along the side: two rows of slanting bars that thin out towards the front."""
    n = 15; z = -1.085
    for i in range(n):
        f = i / (n - 1); w = .165 * (1 - f) ** 1.5 + .012; gap = .010 + .050 * f ** .8
        for (y0, h, col, off) in ((.5385, .046, VIOLET, 0.0), (.5905, .034, TEAL, .052)):
            hh = h * (1 - .55 * f); y1 = y0 + (h - hh) * .5; a, b = z + off, z + off + w; L = [(a, y1), (b, y1), (b + hh, y1 + hh), (a + hh, y1 + hh)]
            if b + hh > .82: continue
            L = [(q, v) for q, v in L]; R2 = lambda q, v: math.hypot(q - S.AXR, v - S.WR) < S.ARCH + .020
            if R2(*L[0]) or R2(*L[3]): L[0] = (S.AXR + math.sqrt((S.ARCH + .022) ** 2 - (L[0][1] - S.WR) ** 2), L[0][1]); L[3] = (S.AXR + math.sqrt((S.ARCH + .022) ** 2 - (L[3][1] - S.WR) ** 2), L[3][1])
            piece = s.cut(dense(L, .03, True), SV, facing=.3, where=lambda q: q.x > .6); s.patch(piece, 'gloss', col, S.pick(.0004, .0002, .0002), name='stripes')
        z += w + gap


def louvres(c):
    """Black slats over the middle of the rear window, on two rails."""
    zs = np.linspace(-.630, -1.330, 8); X = .455; b = S.LEVEL == 2
    def on(x, z, d): p = c.hit((x, 3, z), (0, -1, 0)); return p + c.normal(p) * d
    kw = dict(name='louvres', group='shell')
    for z in zs:
        U = np.linspace(-X, X, S.pick(5, 11, 36)); R = []
        for x in U:
            o = lambda dz, d: on(abs(x), z + dz - (x / X) ** 2 * -.018, d)
            p, q = o(.040, .013), o(-.048, .040); p.x = q.x = x; t = (q - p).normalized(); m = t.cross(Vector((1, 0, 0))).normalized(); m = m if m.y > 0 else -m; h = .0022
            R.append([p - m * h, p + m * h * .2, p.lerp(q, .15) + m * h, p.lerp(q, .5) + m * (h + .0035), p.lerp(q, .93) + m * h, q + m * h * .2 , q - m * .0085 + t * .0010, q - m * .0085 - t * .0022, q - t * .0045 - m * h, p.lerp(q, .5) + m * (-h + .0035)])
        R = np.array([[v[:] for v in r] for r in R]); outward(grid(R, 'trim', 0x17181c, wrap=True, smooth=34, **kw)); m_ = R.shape[1]
        for r in (R[0], R[-1]): e = Part(r, [tuple(range(m_))], 'trim', 0x17181c, **kw); s_ = 1 if r[0][0] > 0 else -1; e.F = e.F if np.cross(r[2] - r[0], r[5] - r[0])[0] * s_ > 0 else [f[::-1] for f in e.F]
    for sx in (1, -1):
        for x in (X - .012, .160):
            Z = np.linspace(-.575, -1.392, S.pick(5, 12, 40)); P_ = [on(x, z, .0010) for z in Z]
            sweep([(sx * p.x, p.y, p.z) for p in P_], rounded([(-.0075, 0), (.0075, 0), (.0060, .016), (-.0060, .016)], .003, S.pick(1, 2, 4)), 'trim', 0x121317, up=[(sx * c.normal(p).x, c.normal(p).y, c.normal(p).z) for p in P_], **kw)
        if S.LEVEL:
            for z in (-.592, -1.378): p = on(X - .012, z, .017); lathe([(.013, -.018), (.013, 0), (.0115, .0022), (.006, .0030), (0, .0030)], S.pick(8, 14, 32), 'trim', 0x0e0f12, stand((sx * p.x, p.y, p.z), (sx * c.normal(p).x, c.normal(p).y, c.normal(p).z)), **kw)


def behind(f): m = f.calc_center_median(); return m.z < cutline(m.y)


def build(s, c):
    k, g = Cuts(s), Cuts(c); n = NET
    # ---- the body: arches, shut lines
    arches(k); hood(k, over=[(n.cowl + .02, 2.5), (n.names['axle'] + 1, 2.10), (n.names['axle'] - 1, 1.72), (2, 1.45), (.45, 1.40)], front=.45, r=.045); trunk(k, 2.10, start=.030, end=-.42, r=.045)
    door(k, *DOOR, over=[(.866, .742), (.846, .742), (.824, .732), (.804, .70), (.790, .655)], kc=g)
    fuel_flap(s, -1.600, .765, .052, 'square', .012)
    k.fold(edges=[('cowl', 2.5, dict(r=.0035, d=.020, wall='paint', wallcol=P, name='hoodedge'))])
    for z in (S.AXF, S.AXR): arch_band(s, z, 'flat'); arch_feet(s, z)
    best, S.LEVEL = S.LEVEL, min(1, S.LEVEL); [liner(s, z) for z in (S.AXF, S.AXR)]; S.LEVEL = best   # (the finest liner is cut so small that the pipeline drops pieces of it)
    skirt(s, 'lip', 'trim', 0x121317); under(s)
    # ---- the glasshouse: windscreen, door glass, black post, and glass from the post right round the back
    L, v = screen_outline(n, 'front', gap=.050, pillar=.036, top=.022); pane(c, g, L, v); scuttle(c, g, .050)
    slit(g, roofline(c), .0050, group='shell', slot='gloss', col=JET, wall='trim', wallcol=JET, name='roofedge')
    L, v = screen_outline(n, 'rear', gap=.024, pillar=.026, top=.045, head=RISE, r=(.05, .035)); pane(c, g, L, v, name='rearwindow', frit=(.022, .034), heater=14)
    W = dlo(n, [(.625, .85), (.425, 1.05)], [(-1.235, .90), (-1.180, 1.03)], sill=.012, rail=.026, r=(.010, .015, .02, .012))
    sidewindows(c, g, W, [('sail', (.455, .10)), ('glass', (cutline(BELT0, .004), POST[1])), ('post', (cutline(BELT0, -.105), POST[1])), ('fixed', None)])
    g.fold(); c.part('gloss', JET, where=behind, name='canopy', group='shell'); decal(s); strip(s)
    handle(s, -.470, .728, 'flap', w=.150, h=.044, slot='trim', col=0x15161a)
    mirror(s, c, (.930, .938, .470), 'hatch')


def middle(s, c):
    fuel_flap_fit(s); wipers(c); louvres(c); antenna(s, -1.72, 'whip', x=.70, group='body', h=.36)


VALANCE = .3020


def valance(s):
    """The lower part of the rear bumper is black from wheel to wheel: the skin is split along one level line."""
    f = [f for f in s.bm.faces if f.calc_center_median().z < -1.55]; g = set(f)
    for q in f: g.update(q.edges); g.update(q.verts)
    bmesh.ops.bisect_plane(s.bm, geom=list(g), dist=1e-5, plane_co=(0, VALANCE, 0), plane_no=(0, 1, 0)); low = lambda q: q.calc_center_median().z < -1.55 and q.calc_center_median().y < VALANCE
    s.part('trim', 0x15161b, where=low, name='valance'); return low


def black_arch():
    """The folded edge of the rear arch is black too where it runs down beside the black valance."""
    for p in [p for p in Part.all if p.name in ('archlip', 'archfoot') and p.slot == 'paint']:
        F = [f for f in p.F if p.V[list(f), 2].mean() < S.AXR - .10 and p.V[list(f), 1].mean() < VALANCE + .004]
        if not F: continue
        g = set(F); rest = [f for f in p.F if f not in g]; q = p.copy(); q.F, q.slot, q.name = F, 'trim', 'archlip black'; q.C = np.tile(lin(0x15161b), (len(q.V), 1)); p.F = rest
        for o in (p, q):   # only the corners that are still used
            if not o.F: Part.all.remove(o); continue
            use = np.unique(np.concatenate([np.array(f) for f in o.F])); new = np.zeros(len(o.V), int); new[use] = np.arange(len(use)); o.V, o.C = o.V[use], o.C[use]; o.N = None if o.N is None else o.N[use]; o.F = [tuple(int(new[i]) for i in f) for f in o.F]


def finish(s, c):
    black_arch(); low = valance(s); lighten(s.part('paint', P, name='skin', where=lambda q: not low(q)), S.pick(.46, .55, 1)); c.part('paint', P, where=lambda f: not behind(f), name='pillars', group='shell')   # (behind the slanting line the glasshouse is black: see build)
