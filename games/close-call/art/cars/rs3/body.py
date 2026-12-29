"""The Vorsa RS3's body: a compact five-door hatch, drawn tight. One crisp shoulder line runs from lamp to lamp; under it the doors are calm and barely
bulged, and the side draws in by four centimetres between the wheels, so that the arches swell out under the flat edge of that line. One continuous surface
(kit/body.py has the lines of the net and every function used here)."""
from kit.body import *

ROWS = [  # name, z in the middle, z at the fender's crest, how the row bends
    ('nose', 2.135, 1.880, 4.0), ('', 2.060, 1.815, 3.4), ('', 1.930, 1.712, 2.9), ('', 1.770, 1.585, 2.5), ('', 1.600, 1.445, 2.3), ('axle', 1.430, 1.295, 2.2), ('', 1.250, 1.130, 2.0), ('', 1.110, .990, 2.0),
    ('ramp', 1.005, .860, 2.0), ('door', .938, .725, 2.0), ('cowl', .870, .565, 2.0), ('', .640, .370, 2.0), ('', .390, .150, 2.0), ('header', .130, -.075, 2.0), ('', -.180, -.310, 2.0), ('', -.480, -.525, 2.0),
    ('haunch', -.720, -.705, 2.0), ('haunch2', -.930, -.880, 2.0), ('', -1.180, -1.110, 2.0), ('', -1.400, -1.330, 2.0), ('roofend', -1.660, -1.595, 2.0), ('', -1.825, -1.740, 2.4), ('deck', -1.985, -1.865, 3.5), ('', -2.060, -1.932, 4.2), ('tail', -2.128, -1.990, 5.0)]

f = steps
LINES = {
    'y0': [(2.135, .700), (2.000, .751), (1.700, .838), (1.300, .905), (1.050, .927), (.870, .938, 1), (.640, 1.093), (.390, 1.249), (.130, 1.383), (-.100, 1.420), (-.400, 1.433), (-.850, 1.424), (-1.250, 1.396), (-1.660, 1.348, 1), (-1.770, 1.254), (-1.880, 1.130), (-1.985, 1.000, 1), (-2.060, .990), (-2.128, .986)],
    'x2': [(2.080, .500), (1.750, .545), (1.350, .600), (1.000, .662), (.670, .725, 1), (.480, .676), (.260, .634), (.030, .606), (-.200, .597), (-.600, .590), (-1.100, .580), (-1.625, .570, 1), (-1.775, .622), (-1.905, .672, 1), (-2.040, .664)],
    'y2': [(2.080, .722), (1.750, .824), (1.350, .894), (1.000, .932), (.670, .955, 1), (.480, 1.090), (.260, 1.220), (.030, 1.322), (-.200, 1.366), (-.600, 1.380), (-1.100, 1.357), (-1.625, 1.296, 1), (-1.775, 1.160), (-1.905, 1.006, 1), (-2.040, .984)],
    'x4': [(1.950, .690), (1.600, .745), (1.295, .775), (.900, .792), (.500, .800), (-.300, .800), (-.900, .792), (-1.335, .782), (-1.700, .770), (-2.010, .755)],
    'y4': [(1.950, .742), (1.600, .868), (1.295, .918), (.900, .942), (.500, .953), (-.300, .978), (-.900, 1.002), (-1.335, 1.013), (-1.700, 1.002), (-2.010, .974)],
    # the side: crest, shoulder line, three more down to the low line, the sill. Few points each: every extra one shows as a dent in the reflections
    'x5': f([(1.815, .780), (1.585, .816), (1.295, .832), (.860, .842), (.500, .846), (-.500, .846), (-.900, .846), (-1.335, .840), (-1.700, .828), (-1.925, .802)]),
    'y5': f([(1.815, .768), (1.585, .860), (1.295, .912), (.860, .932), (.500, .941), (-.500, .966), (-.900, .982), (-1.335, .990), (-1.700, .981), (-1.925, .963)]),
    'x6': f([(1.815, .842), (1.585, .899), (1.295, .923), (.860, .914), (.300, .898), (-.400, .898), (-.900, .911), (-1.335, .925), (-1.700, .905), (-1.925, .864)]),
    'y6': f([(1.815, .735), (1.585, .818), (1.295, .862), (.860, .886), (.500, .897), (-.500, .918), (-.900, .926), (-1.335, .930), (-1.700, .926), (-1.925, .916)]),
    'x7': f([(1.815, .893), (1.585, .924), (1.295, .935), (.860, .919), (.300, .897), (-.400, .896), (-.900, .916), (-1.335, .936), (-1.700, .926), (-1.925, .907)]),
    'y7': f([(1.815, .688), (1.585, .755), (1.295, .795), (.860, .812), (.500, .825), (-.500, .846), (-.900, .852), (-1.335, .855), (-1.700, .848), (-1.925, .834)]),
    'x8': f([(1.815, .905), (1.585, .930), (1.295, .938), (.860, .921), (.300, .900), (-.400, .900), (-.900, .919), (-1.335, .939), (-1.700, .931), (-1.925, .910)]),
    'y8': f([(1.815, .585), (1.585, .655), (1.295, .690), (.860, .680), (.500, .672), (-.500, .690), (-.900, .712), (-1.335, .720), (-1.700, .712), (-1.925, .692)]),
    'x9': f([(1.815, .909), (1.585, .929), (1.295, .935), (.860, .919), (.300, .901), (-.400, .901), (-.900, .917), (-1.335, .936), (-1.700, .929), (-1.925, .911)]),
    'y9': f([(1.815, .455), (1.585, .490), (1.295, .500), (.860, .470), (.500, .462), (-.500, .495), (-.900, .525), (-1.335, .560), (-1.700, .555), (-1.925, .538)]),
    'x10': f([(1.815, .910), (1.585, .926), (1.295, .931), (.860, .919), (.300, .906), (-.400, .906), (-.900, .918), (-1.335, .931), (-1.700, .924), (-1.925, .908)]),
    'y10': f([(1.815, .330), (1.585, .335), (1.295, .340), (.900, .340), (.500, .352), (-.500, .402), (-.900, .420), (-1.335, .410), (-1.700, .405), (-1.925, .402)]),
    'x11': f([(1.815, .908), (1.585, .922), (1.295, .926), (.860, .902), (.300, .880), (-.400, .880), (-.900, .902), (-1.335, .926), (-1.700, .918), (-1.925, .903)]),
    'y11': f([(1.815, .225), (1.295, .222), (.500, .225), (-.500, .245), (-.900, .250), (-1.335, .250), (-1.700, .262), (-1.925, .278)]),
    'x12': f([(1.815, .898), (1.585, .912), (1.295, .915), (.860, .888), (.300, .864), (-.400, .864), (-.900, .888), (-1.335, .915), (-1.700, .906), (-1.925, .890)]),
    'y12': f([(1.815, .166), (1.295, .168), (-.900, .168), (-1.335, .172), (-1.700, .185), (-1.925, .208)]),
}
SECTIONS = {z: [(float(LINES['x%d' % j](z)), float(LINES['y%d' % j](z))) for j in range(5, 13)] for z in (1.815, 1.295, .5, -.5, -1.335, -1.925)}
FRONT = dict(corner=[(.757, .744, 1.880), (.815, .708, 1.887), (.862, .650, 1.893), (.880, .562, 1.897), (.889, .448, 1.900), (.894, .330, 1.904), (.894, .225, 1.908), (.885, .165, 1.903), (.830, .122, 1.860)],
             middle=[(.705, 2.135), (.672, 2.162), (.600, 2.174), (.505, 2.182), (.405, 2.187), (.305, 2.191), (.215, 2.195), (.158, 2.188), (.120, 2.140)], bow=4.0)
REAR = dict(corner=[(.780, .952, -1.990), (.838, .914, -1.997), (.886, .814, -2.000), (.892, .685, -2.006), (.895, .532, -2.016), (.894, .400, -2.024), (.890, .282, -2.022), (.878, .208, -2.012), (.826, .172, -1.980)],
            middle=[(.986, -2.128), (.948, -2.160), (.855, -2.140), (.705, -2.126), (.560, -2.166), (.440, -2.188), (.310, -2.192), (.215, -2.178), (.175, -2.120)], bow=5.0, spread=(0, .41, .76, .86, .935))

CREASES = [
    ('line', 1, [(1.86, .3), (1.70, .85), (1.20, .85), (.95, .5), (.70, 0)]),
    ('line', 2, [(1.10, 0), (.90, .2), (.60, .40), (-.40, .40), (-1.50, .55), (-1.85, .50), (-1.93, .2), (-1.99, 0)]),
    ('line', 4, [(1.10, 0), (.80, .5), (.58, 1), (-1.30, 1), (-1.55, .5), (-1.80, 0)]),
    ('line', 6, [(1.86, .6), (1.60, .95), (-1.70, .95), (-1.95, .8)]),   # the shoulder: one crease from lamp to lamp
    ('line', 10, [(1.05, 0), (.45, .6), (-.45, .6), (-1.10, 0)]),
    ('line', 12, .5),
    ('row', 'cowl', (.95, .95, .8, .2, 0)), ('row', 'deck', (.80, .80, .5, 0, 0)), ('row', 'roofend', (.85, .85, .5, 0, 0)), ('row', 'nose', .88), ('row', 'tail', .92),
    ('front', 7, .5), ('rear', 7, .5), ('rear', 1, .85), ('rear', 4, .85)]

D = dict(rows=ROWS, lines=LINES, sections=SECTIONS, front=FRONT, rear=REAR, creases=CREASES, fair=6e-5, bulge=.012)


class Body(Net):
    def across(n, i):
        """The hood carries a flat dome with a crisp edge that runs from the grille's upper corners to the pillars."""
        p = Net.across(n, i); z0, zs, bow = n.ZC[i], n.ZS[i], n.rows[i][3]
        if i < n.cowl: x = float(np.interp(z0, [.87, 1.05, 2.135], [.500, .480, .350])); up = float(np.interp(z0, [.87, 1.05, 1.95, 2.135], [0, .005, .006, .001])); p[1] = np.array([x, float(n.T['y0'](z0)) - .010 * float(np.interp(z0, [.87, 1.05], [1, 0])) + up, z0 + (zs - z0) * (x / p[5][0]) ** bow])
        return p

    def surface(n, level, glasshouse):
        """As in the kit, but the faces of the glasshouse remember on which side of the roof's edge they lie: 1 roof, screens and their frames, 2 side."""
        if n.done is None: V, F, c, tag = n.cage(); tag = [2 if t and k % (len(F) // 2) % 13 >= 2 else t for k, t in enumerate(tag)]; n.done = settle(V, F, c), F, c, tag
        V, F, c, tag = n.done; s = Skin(V, F, c, level, None, tag); s.net = n
        for bm in (s.bm, s.ref):
            t = bm.faces.layers.int.get('tag'); bmesh.ops.delete(bm, geom=[f for f in bm.faces if (f[t] > 0) != glasshouse], context='FACES')
        s.ref.verts.ensure_lookup_table(); s.ref.faces.ensure_lookup_table(); s.tree = BVHTree.FromBMesh(s.ref); return s


NET = Body(**D)


def skin(level): return NET.skin(level)
def canopy(level): return NET.canopy(level)


B = S.BELT
BPOST = [(-.352, B + .05), (-.364, .80), (-.370, .60), (-.362, .42), (-.352, .32)]     # the line between the doors (z, y), from the top
FRONTEDGE = [(.742, .862), (.748, .74), (.752, .56), (.748, .32)]
SEAM = .615                                                                         # height where the bumpers part from the fenders
JET = 0x0a0b0d


def hatch(k, kc, line=2.28, end=4, r=.05):
    """The tailgate's shut line: down beside the rear window as in the kit, but from its foot on drawn on one flat board, so that it crosses the edge of the tail in a straight, clean cut."""
    n = k.skin.net; view = Board((0, -.55, .83)); top = n.names['roofend']
    row = [n.at(top, j) for j in np.linspace(0, line, 12)]; cab = turn3(row, n.path([(top, line), ((top + n.deck) / 2, line), (n.deck, line)], 12), r)
    cab = [kc.skin.near(Vector(p)) for p in dense([p[:] for p in cab], .012)]; foot = k.skin.near(cab[-1])
    cab = [p for p in cab if (p - foot).length > .012] + [foot]; m = next(i for i, p in enumerate(cab) if p[0] > .555)
    slit(kc, cab[:m + 1], group='shell', slot='gloss', col=JET); slit(kc, cab[m:], group='shell')   # over the black roof its rolled edge is black too
    f = [n.G[('r', j, end)] for j in range(5)]; low = [(u, float(np.interp(u, [q[0] for q in f], [q[1] for q in f])), float(np.interp(u, [q[0] for q in f], [q[2] for q in f]))) for u in np.linspace(.712, 0, 14)]
    a, b = view.uv(foot), view.uv(Vector(low[0])); side_ = [(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u) for u in np.linspace(-.012, 1, 9)]
    shut(k, fillet([side_, [view.uv(Vector(p)) for p in low]], r), view, where=lambda q: q.z < -1.7)


def build(s, c):
    k, g = Cuts(s), Cuts(c); n = s.net
    # ---- the body: arches, shut lines
    arches(k); hood(k, 2.45, front=.32, r=.05)
    door(k, FRONTEDGE, BPOST, over=[(.906, .742), (.888, .742), (.866, .728), (.846, .690), (.836, .630), (.826, .575)], kc=g)
    door(k, BPOST, [(-1.060, B + .05), (-1.068, .90)] + arch_side(S.AXR, .040, y1=.72), shared=True)
    hatch(k, g)
    shut(k, [(1.885, SEAM + .022), (1.78, SEAM + .014), (1.60, SEAM - .004)], SV, .0045); shut(k, [(-1.655 - .197 * u, SEAM + .020 + .052 * u + .028 * u * u) for u in np.linspace(0, 1, 8)], SV, .0045)
    fuel_flap(s, -1.600, .775, .058, 'square', .014)
    k.fold(edges=[('cowl', 2.45, dict(r=.0035, d=.020, wall='paint', wallcol=P, name='hoodedge'))])
    for z in (S.AXF, S.AXR):
        arch_band(s, z, 'flat'); arch_feet(s, z); n0 = len(Part.all); liner(s, z)
        for p in Part.all[n0:] if not S.LEVEL else ():   # the pipeline thins the lightest version once more and pulls the liner's edge out from behind the arch lip: let it reach 18 mm further out, well above the lip
            V = np.array(p.V, float); r_ = np.hypot(V[:, 1] - S.WR, V[:, 2] - z); q = (r_ < S.ARCH + .0075) & (V[:, 0] > .82) & (V[:, 1] > S.WR); V[q, 0] += .018; V[q, 1:] += (V[q, 1:] - (S.WR, z)) * (.008 / r_[q])[:, None]; p.V = V
    if not S.LEVEL:   # a dark ring behind the skin round each arch: skin that is seen from the wheel house too is doubled by the pipeline, and its thinning then may keep the wrong side
        for z in (S.AXF, S.AXR):
            rows = [[s.hit((3, S.WR + r * math.sin(a), z + r * math.cos(a)), (-1, 0, 0)) for r in (S.ARCH + .003, S.ARCH + .07, S.ARCH + .15)] for a in np.linspace(math.radians(-14), math.radians(194), 22)]; rows = [q for q in rows if None not in q]
            turned(grid(np.array([[(h.x - .012, S.WR + (h.y - S.WR) * k, z + (h.z - z) * k) for h, k in zip(q, (.975, 1, 1))] for q in rows]), 'trim', 0x0b0c0f, name='liner'), (-1, 0, 0))
    for z, y, key in ((-.222, .802, True), (-.800, .808, False)): handle(s, z, y, 'pull', w=.205, h=.038, key=key)
    skirt(s, 'blade', 'gloss', JET, fin=.03); under(s)
    # ---- the glasshouse: black roof, black pillars
    L, v = screen_outline(n, 'front', gap=.055, pillar=.046, top=.022); pane(c, g, L, v); scuttle(c, g, .055)
    L, v = screen_outline(n, 'rear', gap=.045, pillar=.085, top=.075, head='roofend', view=Board((0, -.6, .8)), r=(.06, .05)); pane(c, g, L, v, name='rearwindow', heater=12)
    W = dlo(n, [(.548, B), (.330, 1.10)], [(-1.480, B + .08), (-1.360, 1.13), (-1.250, 1.28)], sill=.012, rail=.034, r=(.012, .02, .035, .02))
    sidewindows(c, g, W, [('sail', (.345, .10)), ('glass', (-.322, -.06)), ('post', (-.402, -.06)), ('glass', (-1.030, .10)), ('post', (-1.062, .10)), ('fixed', None)])
    g.fold()
    for p in Part.all: p.group = 'shell' if p.name in ('scuttle', 'scuttleedge') else p.group   # left out of the driver's view: from there scraps of the tray's edge would stand up like teeth
    mirror(s, c, (.958, .995, .400), 'blade', cap=('gloss', JET))


def middle(s, c):
    fuel_flap_fit(s); wipers(c); rear_wiper(c, 1.02, .30); antenna(c, -1.30, 'fin')


def dip(p, y, where, col):
    """The faces of a painted part below the height y become gloss black (a part of their own: the game gives all paint one colour); a face that crosses the line is cut in two."""
    V, C, N, F, D = list(p.V), list(p.C), None if p.N is None else list(p.N), [], []
    def add(v, c, n):
        V.append(v); C.append(c)
        if N is not None: N.append(n)
        return len(V) - 1
    for f in p.F:
        if not where(np.mean([V[i] for i in f], 0)) or all(V[i][1] >= y for i in f): F.append(f); continue
        for low in (False, True):
            out = []
            for a, b in zip(f, list(f[1:]) + [f[0]]):
                da, db = V[a][1] - y, V[b][1] - y
                if (da < 0) == low: out.append(add(V[a], lin(col) if low else C[a], N[a] if N is not None else 0))
                if (da < 0) != (db < 0): k = da / (da - db); out.append(add(V[a] + (V[b] - V[a]) * k, lin(col) if low else C[a], N[a] + (N[b] - N[a]) * k if N is not None else 0))
            if len(out) > 2: (D if low else F).append(tuple(out))
    p.V, p.C, p.F = np.array(V), np.array(C), F
    if N is not None: p.N = np.array(N)
    if D: Part(p.V.copy(), D, 'gloss', p.C.copy(), p.group, p.smooth, 'lower panel', None if p.N is None else p.N.copy())
    if not len(F): Part.all.remove(p)


def finish(s, c):
    """The roof, the windscreen's pillars and the rail over the doors are black; the paint ends in a slanting line at the rear pillar."""
    foot = lambda q: q.x > .6 and 1.56 < q.z < 1.70   # in front of the front wheel the lip's black runs on round the bumper's foot
    under_lip = lambda q: q.z > 1.70   # and what shows of the bumper's own underside below the lip
    dark = lambda f: (lambda q: foot(q) and q.y < .170 or under_lip(q) and q.y < .142)(f.calc_center_median())
    s.split((0, .170, 0), (0, 1, 0), where=foot)
    if S.LEVEL: s.split((0, .142, 0), (0, 1, 0), where=under_lip)
    s.part('gloss', JET, where=dark, name='lower panel')
    for p in [p for p in Part.all if p.name in ('archfoot', 'archlip') and p.slot == 'paint']:
        dip(p, .170, lambda q: 1.56 < q[2] < 1.70, JET)
    lighten(s.part('paint', P, where=lambda f: not dark(f), name='skin'), S.pick(1, .62, 1)); tag = c.bm.faces.layers.int.get('tag')
    c.split((0, 1.268, -1.262), (0, -.482, .876), where=lambda q: q.x > .4 and q.z < -1.0)
    def black(f):
        m = f.calc_center_median(); return f[tag] == 1 or m.z + 1.262 - .55 * (m.y - 1.268) > 0
    c.part('gloss', JET, where=black, name='roof', group='shell'); c.part('paint', P, where=lambda f: not black(f), name='pillars', group='shell')
