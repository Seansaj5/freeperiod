"""The Current GT's body: a cab-forward electric shooting brake, one bow from the tip of the nose to the end of the roof. A white shell sits on a black keel.
One line of light starts at the lamps, sinks through the doors and swells over the rear wheel into the light bar; under it the side turns in like a hull,
down to the crisp edge where the black begins. Between the two white arches of the roof everything is dark glass, from the hood to the tail.
One continuous surface (see kit/body.py for the lines of the net and the functions used here)."""
from kit.body import *
from kit import parts

ROWS = [  # name, z in the middle, z at the fender's crest, how the row bends
    ('nose', 2.335, 2.045, 4.2), ('', 2.262, 1.985, 3.6), ('', 2.140, 1.885, 3.0), ('', 1.930, 1.705, 2.4), ('', 1.705, 1.505, 2.1), ('', 1.525, 1.315, 2.0), ('', 1.392, 1.150, 2.0), ('cowl', 1.270, .985, 2.0),
    ('', .980, .735, 2.0), ('', .650, .430, 2.0), ('header', .290, .120, 2.0), ('', -.020, -.150, 2.0), ('', -.350, -.430, 2.0), ('', -.690, -.735, 2.0), ('', -1.020, -1.020, 2.0), ('', -1.340, -1.300, 2.0),
    ('', -1.650, -1.565, 2.0), ('roofend', -1.940, -1.790, 2.3), ('', -2.062, -1.880, 2.6), ('', -2.176, -1.968, 3.0), ('deck', -2.275, -2.045, 3.5), ('', -2.330, -2.100, 4.2), ('tail', -2.380, -2.155, 4.8)]

LINES = {
    'y0': [(2.335, .664), (2.200, .700), (1.930, .766), (1.700, .813), (1.450, .857), (1.270, .886, 1), (.980, 1.030), (.650, 1.180), (.290, 1.316), (-.020, 1.374), (-.350, 1.397), (-.690, 1.399), (-1.020, 1.388), (-1.340, 1.364), (-1.650, 1.329), (-1.940, 1.285, 1), (-2.062, 1.196), (-2.176, 1.098), (-2.275, 1.004), (-2.330, .962), (-2.380, .938)],
    'x2': [(2.265, .500), (1.860, .580), (1.500, .652), (1.095, .738, 1), (.840, .690), (.540, .642), (.210, .612), (-.290, .598), (-.900, .596), (-1.500, .594), (-1.845, .588), (-2.080, .612), (-2.180, .640), (-2.290, .655)],
    'y2': [(2.265, .682), (2.060, .741), (1.860, .789), (1.500, .854), (1.095, .896, 1), (.840, 1.012), (.540, 1.138), (.210, 1.250), (-.290, 1.330), (-.700, 1.335), (-1.100, 1.322), (-1.500, 1.292), (-1.845, 1.248, 1), (-2.080, 1.060), (-2.180, .985), (-2.290, .934)],
    'x4': [(2.125, .735), (1.500, .808), (.985, .848), (-.300, .848), (-.900, .840), (-1.500, .816), (-1.950, .786), (-2.230, .768)],
    'y4': [(2.125, .706), (1.800, .784), (1.500, .838), (1.200, .880), (.985, .904), (-.300, .944), (-.900, .962), (-1.500, .978), (-1.900, .972), (-2.230, .928)],
}
#            5 crest       6 shelf       7 the line    8             9             10 the keel   11 its bulge  12
SECTIONS = {
    1.985: [(.858, .7240), (.908, .700), (.944, .668), (.951, .585), (.953, .445), (.953, .310), (.950, .222), (.943, .168)],
    1.885: [(.868, .7560), (.920, .733), (.958, .700), (.962, .612), (.963, .460), (.962, .316), (.959, .222), (.952, .168)],
    1.705: [(.878, .8060), (.934, .782), (.974, .742), (.975, .650), (.975, .485), (.973, .322), (.970, .222), (.963, .168)],
    1.505: [(.884, .8430), (.942, .820), (.982, .775), (.981, .680), (.980, .510), (.977, .326), (.974, .222), (.967, .168)],
    1.315: [(.886, .8680), (.940, .842), (.979, .791), (.976, .690), (.973, .515), (.969, .322), (.970, .222), (.963, .168)],
    1.150: [(.888, .8860), (.934, .856), (.969, .795), (0.958, 0.690), (0.946, 0.505), (0.936, 0.302), (.956, .220), (.950, .168)],
    .985: [(.890, .8980), (.929, .863), (.961, .794), (0.944, 0.690), (0.920, 0.495), (0.900, 0.298), (.938, .210), (.936, .164)],
    .735: [(.892, .9060), (.926, .867), (.956, .792), (0.932, 0.690), (0.902, 0.490), (0.880, 0.296), (.930, .205), (.930, .162)],
    .120: [(.892, .9220), (.925, .877), (.954, .792), (0.929, 0.690), (0.898, 0.492), (0.874, 0.304), (.928, .212), (.930, .162)],
    -.430: [(.892, .9340), (.926, .889), (.956, .798), (0.931, 0.696), (0.900, 0.500), (0.875, 0.318), (.930, .218), (.930, .162)],
    -.735: [(.892, .9410), (.930, .898), (.962, .808), (0.940, 0.704), (0.914, 0.508), (0.889, 0.326), (.936, .222), (.934, .162)],
    -1.020: [(.891, .9500), (.938, .912), (.974, .824), (0.961, 0.718), (0.946, 0.524), (0.932, 0.336), (.956, .228), (.950, .164)],
    -1.300: [(.888, .9570), (.945, .924), (.985, .844), (.982, .728), (.979, .545), (0.974, 0.348), (.976, .235), (.968, .168)],
    -1.565: [(.883, .9600), (.947, .930), (.988, .860), (.987, .744), (.986, .560), (.983, .360), (.980, .240), (.972, .170)],
    -1.790: [(.874, .9570), (.940, .930), (.982, .870), (.983, .752), (.983, .565), (.981, .365), (.977, .245), (.969, .174)],
    -1.968: [(.862, .9500), (.927, .926), (.968, .875), (.972, .758), (.973, .570), (.971, .370), (.966, .252), (.958, .182)],
    -2.100: [(.844, .9400), (.905, .917), (.944, .876), (.953, .760), (.956, .575), (.954, .378), (.949, .262), (.941, .194)],
}
FRONT = dict(corner=[(.796, .7140, 2.045), (.856, .684, 2.056), (.898, .650, 2.062), (.927, .560, 2.078), (.930, .445, 2.076), (.929, .325, 2.072), (.926, .225, 2.068), (.918, .168, 2.060), (.864, .130, 2.012)],
             middle=[(.664, 2.335), (.637, 2.364), (.586, 2.380), (.505, 2.406), (.400, 2.398), (.310, 2.391), (.222, 2.382), (.166, 2.368), (.130, 2.318)], bow=3.8)
REAR = dict(corner=[(.802, .9260, -2.155), (.860, .902, -2.164), (.902, .868, -2.172), (.920, .775, -2.182), (.929, .600, -2.202), (.930, .450, -2.222), (.927, .335, -2.230), (.916, .210, -2.222), (.862, .172, -2.176)],
            middle=[(.938, -2.380), (.906, -2.374), (.856, -2.352), (.755, -2.346), (.612, -2.362), (.480, -2.398), (.350, -2.405), (.222, -2.394), (.176, -2.330)], bow=4.4)

CREASES = [
    ('line', 2, [(2.200, .3), (2.05, .75), (1.505, .88), (1.145, .75), (.945, .35), (-1.5, .35), (-1.80, .55), (-2.05, .5), (-2.15, .3), (-2.25, 0)]),
    ('line', 4, [(1.445, 0), (1.145, .5), (.95, 1), (-1.60, 1), (-1.85, .6), (-2.02, 0)]),
    ('line', 7, [(2.045, .3), (1.90, .80), (1.505, .92), (-1.80, .92), (-2.15, .85)]),
    ('line', 10, [(1.25, 0), (1.08, .5), (.95, .92), (-.90, .92), (-1.1, .5), (-1.24, 0)]),
    ('line', 12, .5),
    ('row', 'cowl', (.95, .95, .8, .2, 0)), ('row', 'nose', (.85, .85, .75, .40, .10)), ('row', 'roofend', (.92, .92, .5, 0, 0)), ('row', 'tail', .92),
    ('front', 7, .5), ('front', 3, .72), ('rear', 7, .5), ('rear', 2, .45), ('rear', 5, .60)]

D = dict(rows=ROWS, lines=LINES, sections=SECTIONS, front=FRONT, rear=REAR, creases=CREASES, ramp=False, fair=6e-5, bulge=.014)
NET = Net(**D)


def skin(level): return NET.skin(level)
def canopy(level): return NET.canopy(level)


KEEL, BLUE = 0x0c0d10, 0x3fbdff                       # the black lower half; the line of light that runs round the car in the joint above it
JOINT, B = .0115, S.BELT                              # width of that joint; the belt line
PIL = .036                                            # how wide the white arches of the roof are beside the glass
NOSE_, TAIL_ = [(1.2, .302), (.640, .302), (.560, .372), (-.05, .372)], [(1.2, .350), (.600, .350), (.500, .498), (-.05, .498)]   # the joint seen from the front and from behind (x, y): a step with a slanting riser
FD = [(1.010, .852), (1.016, .78), (1.018, .60), (1.010, .40), (1.004, .27)], [(-.318, .962), (-.329, .85), (-.336, .70), (-.336, .52), (-.328, .36), (-.320, .27)]   # the front door's edges (z, y), from the top
BD = [(-1.262, B + .030), (-1.266, .86), (-1.264, .74)]                                                                              # the rear door's rear edge, before it follows the wheel


def joint(z0=1.16, z1=-1.24): return [SV.uv(NET.at(i, 10)) for i in np.linspace(NET.rowat(z0, 10), NET.rowat(z1, 10), 40)]   # on the sides: the net's line 10


def split_low(p, y, slot, col):
    """The faces of a piece below the height y in another finish, with a clean edge."""
    bm = bmesh.new(); la = bm.verts.layers.float_vector.new('n'); N = p.N if p.N is not None else np.zeros_like(p.V); vs = [bm.verts.new(v) for v in p.V]
    for v, n in zip(vs, N): v[la] = n
    for f in p.F:
        try: bm.faces.new([vs[i] for i in f])
        except ValueError: pass
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-6, plane_co=(0, y, 0), plane_no=(0, 1, 0)); bm.verts.index_update(); col0 = p.C[0].copy(); Part.all.remove(p); out = []
    for low, sl in ((False, p.slot), (True, slot)):
        fs = [f for f in bm.faces if (f.calc_center_median().y < y) == low]; idx = {}; V, M = [], []
        for f in fs:
            for v in f.verts:
                if v not in idx: idx[v] = len(V); V.append(v.co[:]); M.append(v[la][:])
        if not fs: continue
        M = np.array(M); q = Part(V, [[idx[v] for v in f.verts] for f in fs], sl, 0xffffff, p.group, p.smooth, p.name, None if p.N is None else M / np.maximum(1e-9, np.linalg.norm(M, axis=1))[:, None]); q.C = np.tile(lin(col) if low else col0, (len(V), 1)); out.append(q)
    bm.free(); return out


def keel(k):
    """Everything below the joint leaves the white skin and becomes a skin of its own (s.keel), which front.py and rear.py cut their openings into."""
    s = k.skin; J = joint(); st = dict(facing=-2, r=.0014, d=.014, wall='paint', wallcol=P, name='shelledge'); side_ = lambda q: q.x > .6; V, F = [], []
    for L, v, w in ((J + [(-1.29, .02), (1.215, .02)], SV, side_), (NOSE_ + [(-.05, .02), (1.2, .02)], FV, None), (TAIL_ + [(-.05, .02), (1.2, .02)], RV, None)):
        a, b = k.take(L, v, where=w, **st); F += [[i + len(V) for i in f] for f in b]; V += a
    q = s.keel = loose((V, F), s); q.net = s.net; m = Cuts(q); arches(m, slot='gloss', col=KEEL)
    for L, v, w in ((J, SV, side_), (NOSE_, FV, None), (TAIL_, RV, None)): m.take(ribbon(L, JOINT * 2), v, where=w, facing=-2, r=.0014, d=.014, slot='gloss', col=KEEL, wall='trim', wallcol=0x08090b, name='keeledge')
    m.fold()


def lightring(s):
    """The thin line of light in the joint, on the sides, across the nose and across the tail."""
    prof = [(-.0036, -.004), (.0036, -.004), (.0036, .0008), (.0014, .0018), (-.0014, .0018), (-.0036, .0008)] if S.LEVEL else [(-.0036, -.002), (.0036, -.002), (0, .0018)]
    def run(ways):  # ways: [(points on the board, board), ...], one after another
        p, n = [np.concatenate(q) for q in zip(*[s.drape([(a, b - JOINT / 2) for a, b in dense(L, S.pick(.12, .04, .015))], v) for L, v in ways])]; i = [0] + [i for i in range(1, len(p)) if np.linalg.norm(p[i] - p[i - 1]) > .002]; p, n = p[i], n[i]
        sweep(p - n * .0038, prof, 'glow', BLUE, up=n, name='lightring', smooth=60)
        if S.LEVEL: sweep(p - n * .0100, [(-JOINT * .52, -.001), (JOINT * .52, -.001), (JOINT * .52, .001), (-JOINT * .52, .001)], 'trim', 0x08090b, up=n, name='joint')
    lim = lambda y, z, d: z + d * (math.sqrt(S.ARCH ** 2 - (S.WR - y) ** 2) + .010); J = joint(); run([([q for q in J if lim(.35, S.AXR, 1) < q[0] < lim(.30, S.AXF, -1)], SV)])
    for L, v, z in ((NOSE_, FV, S.AXF), (TAIL_, RV, S.AXR)):  # across the end as far as the corner, then along the side to the wheel
        y = L[1][1]; h = s.hit(v.at((.90, y)) - v.d * 4, v.d); run([(bend([(0, L[2][1]), L[2], L[1], (.90, y)], (.016, .016)), v), ([(h.z - (.01 if z > 0 else -.01), y), (lim(y, z, 1 if z > 0 else -1), y)], SV)])


def glassroof(c, g):
    """Windscreen, roof and rear window as one dark strip between the two white arches: three panes, and gloss black between them."""
    n = NET; edge = lambda a, b, m=30: [n.off(i, 2, 0, -PIL) for i in np.linspace(a, b, m)]; h, e = n.names['header'], n.names['roofend']
    L, v = screen_outline(n, 'front', gap=.050, pillar=PIL, top=.020, r=(.040, .030)); pane(c, g, L, v, frit=(.026, .040))
    F, R = [n.off(h, j, .020, 0) for j in np.linspace(0, 2 - .001, 12)], [n.off(e, j, -.165, 0) for j in np.linspace(2 - .001, 0, 12)]; a, b = meet(flat(TV, F), flat(TV, edge(h - .2, e + .2))); b, d = meet(b, flat(TV, R)); a[0][0] = d[-1][0] = -.05
    pane(c, g, dense(fillet([a, b, d], .030), .025, True), TV, tint=0x2a313a, frit=(.024, .024), dots=False, name='roof')
    L, v = screen_outline(n, 'rear', gap=.030, pillar=PIL, top=.045, head='roofend', r=(.045, .030)); pane(c, g, L, v, tint=0x3c4550, name='rearwindow', heater=12)
    rest = c.cut(np.array(flat(TV, edge(n.cowl + .6, n.deck - .9, 40)).tolist() + [(-.05, -2.12), (-.05, 1.02)]), TV, facing=.02); c.patch(rest, 'gloss', 0x07080a, name='roofband', group='shell')


def blade_handle(s, z, y, w=.215, h=.031):
    """A handle that lies level with the door in a clearly drawn gap, with a dark hollow for the thumb at its front end."""
    a, b = w / 2, h / 2; at = lambda pts: [(z + u, y + v) for u, v in pts]; L = dense(rounded(at([(a, b), (a, -b), (-a, -b), (-a, b)]), b * .96, S.pick(2, 4, 8)), .012, True); piece, _ = s.hole(L, SV, .016, 'gloss', KEEL, roll=.0014, name='handle'); s.patch(piece, 'trim', 0x050608, -.0155, name='handle')
    q = loose(piece, s); i = .0042; F = dense(rounded(at([(a - .047, b - i), (a - .054, -b + i), (-a + i, -b + i), (-a + i, b - i)]), [.004, .004, b * .8, b * .8], S.pick(2, 4, 8)), .012, True); V, F = q.cut(F, SV); panel((V, F), s, 'paint', P, .0004, r=.0016, d=.0130, name='handle')


def pearl(p):
    """Shading laid into the paint itself: in the game's sun white burns out to one flat tone. A step under the light line, the hollow of the doors, and a shade towards the road.
    It goes by place alone, not by the mesh's own normals: large triangles would make rags of those."""
    z = np.array(sorted(SECTIONS)); yl = np.interp(p.V[:, 2], z, [SECTIONS[k][2][1] for k in z]); y, zz = p.V[:, 1], p.V[:, 2]; mid = ease((zz + 1.50) / .30) * ease((1.45 - zz) / .30); up = lambda a, b: ease((y - a) / (b - a))
    side_ = ease((np.abs(p.V[:, 0]) - .80) / .06); k = 1 - side_ * (.24 + .26 * mid) * ease((yl - y - .002) / .030) + side_ * mid * .10 * ease((yl - y - .06) / .20) - .30 * (1 - up(.34, .62)); p.C = p.C * np.clip(k, 0, 1)[:, None]; return p


def curtains():
    """Two narrow black arcs over each tyre, one behind the arch's edge and one inboard of the tyre. In the best version the pipeline takes away what sees
    nothing but the road, and with it parts of the wheel house's ceiling: these look outwards, stay, and close the view."""
    for z, x in ((S.AXF, S.XWF - S.TYREF / 2 - .012), (S.AXR, S.XWR - S.TYRER / 2 - .012)):
        for x_, r0 in ((.900, .3680), (x, .345)):
            turn = np.linspace(math.radians(22), math.radians(158), 25); g = grid(np.array([[(x_, S.WR + r * math.sin(a), z + r * math.cos(a)) for a in turn] for r in (r0, (r0 + .420) / 2, .420)]), 'trim', 0x050506, name='curtain')
            parts.turn_out(g, (0, S.WR, z))


def lining(s):
    """What one sees through all this glass from outside. The pipeline's small cabin has no doors, and cuts the headrests off at the driver's eyes: behind it stood the white back of
    the body's own skin, full of holes. So: the insides of the doors in the cabin's colours, whole headrests, and the front of the dashboard. All 'shell': gone when you sit inside."""
    out = []; Z = np.linspace(1.000, -2.020, S.pick(8, 16, 40)); bx = [NET.at(NET.rowat(z, 4), 4)[0] - .016 for z in Z]
    for col, rows, low in ((0xd8cbb8, [(None, .9300), (.7440, .9270), (.7440, .8460)], False), (0x7d6146, [(.7460, .8460), (.7460, .7710)], False), (0xa3a6aa, [(.7450, .7710), (.7400, .6100)], True), (0x6f665b, [(.7440, .6100), (.7440, .2400)], True)):
        out.append(turned(grid(np.array([[(b if x is None else x, y if z > -1.09 else max(y, .806), z) for x, y in rows] for z, b in zip(Z, bx) if z > -1.09 or not low]), 'trim', col, name='lining', smooth=30), (-1, .2, 0)))       # nothing low down behind the rear doors: the wheel house is there
    pad = lambda c, size, lean: box((0, 0, 0), size, 'trim', 0xd8cbb8, r=min(size) * .40, seg=S.pick(1, 3, 6), M=Matrix.Translation(c) @ Matrix.Rotation(lean, 4, 'X'), name='lining')
    out += [pad((.379, 1.2180, -.398), (.292, .166, .138), -.10), pad((.402, 1.1420, -1.344), (.252, .124, .090), -.10)]
    X = np.linspace(0, .690, S.pick(5, 9, 24)); fz = np.interp(X, [0, .188, .376, .526, .639, .699], [1.258, 1.246, 1.206, 1.154, 1.110, 1.082]); out.append(turned(grid(np.array([[(x, .8960, .900), (x, .8900, 1.040), (x, .8840, z - .012), (x, .8700, z - .006)] for x, z in zip(X, fz)]), 'trim', 0x867a6c, name='lining', smooth=60), (0, 1, 0)))
    for p in out: p.group = 'shell'


def flapring(s):
    """The charging flap's ring of light, in its shut line (left side only)."""
    L = [(-2.140 + .0520 * math.cos(a), .690 + .0520 * math.sin(a)) for a in np.linspace(0, TAU, S.pick(16, 32, 80), endpoint=False)]; p, n = s.drape(L, SV); tube(p - n * .0010, .0022, 'glow', BLUE, n=S.pick(3, 5, 8), closed=True, name='flapring')


def eased(L, r=.045):
    """The rear door's edge, rounded where it turns to follow the wheel."""
    P = np.array(L, float); d = np.diff(P, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; k = int((d[1:] * d[:-1]).sum(1).argmin()) + 1; c = P[k]; far = np.linalg.norm(P - c, axis=1)
    way = lambda q: next((c + (p - c) * r / np.linalg.norm(p - c) for p in q if np.linalg.norm(p - c) > r), q[-1]); a, b = way(P[:k][::-1]), way(P[k + 1:]); i = np.arange(len(P)); f = far > r * 1.15
    mid = [(1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * b for t in np.linspace(0, 1, S.pick(4, 6, 10))]; return np.concatenate([P[(i < k) & f], mid, P[(i > k) & f]]).tolist()


def build(s, c):
    import kit.body; kit.body.GAP = .0076                                             # shut lines a little wider than usual: on white, finer ones break up into dots
    k, g = Cuts(s), Cuts(c)
    arches(k); keel(k); hood(k, 2.62, front=.42, r=.06); tailgate(k, g, line=2.10, end=6, top='roofend')
    shut(k, FD[0], SV); shut(k, FD[1], SV); shut(k, eased(spline(BD, 5).tolist() + arch_side(S.AXR, .050, y0=.30, y1=.67)), SV)
    for q_, kw in ((k, {}), (g, SHELL)): shut(q_, spline([(.940, 1.010), (.916, 1.009), (.889, .992), (.862, .935)], 5), TV, facing=.12, where=lambda q: q.x > .5 and q.y > .84, **kw)
    fuel_flap(s, -2.140, .690, .052, 'round', sg=1)
    k.fold(edges=[('cowl', 2.62, dict(r=.0025, d=.020, wall='trim', wallcol=0x08090b, name='hoodedge'))])
    with gather() as a:
        for z in (S.AXF, S.AXR): arch_band(s, z, 'flat')
    for p, y in zip(list(a), (.302 - JOINT / 2, .350 - JOINT / 2)): split_low(p, y, 'gloss', KEEL)
    for z in (S.AXF, S.AXR): arch_feet(s, z, 'gloss', KEEL)
    lv = S.LEVEL; S.LEVEL = min(1, lv)                                                # the finest liner is made of pieces so small that the pipeline loses more of them in the slit over the tyre
    for z in (S.AXF, S.AXR): liner(s, z)
    S.LEVEL = lv
    if lv == 2: curtains()
    skirt(s, 'blade', 'trim', 0x15161a); under(s); lightring(s); lining(s)
    for z in (-.105, -1.005): blade_handle(s, z, .742)
    # ---- the glasshouse
    glassroof(c, g); scuttle(c, g, .050)
    W = dlo(NET, [(.945, B), (.62, 1.16)], [(-1.660, B + .034), (-1.830, 1.055), (-1.930, 1.150)], sill=.012, rail=.034, r=(.012, .014, .014, .05))
    sidewindows(c, g, W, [('sail', (.700, .1)), ('glass', (-.297, -.05)), ('post', (-.372, -.05)), ('glass', (-1.225, -.08)), ('post', (-1.262, -.08)), ('fixed', None)]); g.fold()
    for p in Part.all:
        if p.name in ('scuttle', 'scuttleedge', 'hoodedge'): p.group = 'shell'
    mirror(s, c, (.985, .985, .700), 'camera', cap=('gloss', 0x0c0d10), lamp='strip', size=(.074, .0290, .130), mount='sail')


def middle(s, c):
    with gather() as g: fuel_flap_fit(s)
    for p in g: pearl(p) if p.slot == 'paint' else None                                # finish() does not see these
    box((0, 1.1360, -1.340), (.182, .112, .070), 'trim', 0xd8cbb8, r=.026, seg=S.pick(1, 3, 6), name='lining').group = 'shell'
    flapring(s); wipers(c, 'opposed'); antenna(c, -1.700, 'fin')


def finish(s, c):
    lighten(s.keel.part('gloss', KEEL, name='keel'), S.pick(.5, .6, 1)); finish_parts(s, c)
    for p in Part.all:
        if p.slot == 'paint': pearl(p)
