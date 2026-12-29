"""The Barracuda 8's body: a late-sixties American fastback, rebuilt. A long flat hood with a raised middle between two knife-edged fenders, a brow
that leans forward over the grille, doors drawn in between the wheels, and a line that kicks up over broad hips into a short cut-off tail with a lip.
One continuous surface (see kit/body.py for the lines of the net and every function used here)."""
from kit.body import *

ROWS = [  # name, z in the middle, z at the fender's crest, how the row bends
    ('nose', 2.402, 2.235, 3.2), ('', 2.330, 2.165, 3.0), ('', 2.190, 2.040, 2.7), ('', 2.000, 1.865, 2.4), ('', 1.780, 1.665, 2.2), ('axle', 1.560, 1.457, 2.0), ('', 1.330, 1.225, 2.0), ('', 1.110, 1.000, 2.0),
    ('ramp', .910, .790, 2.0), ('door', .750, .585, 2.0), ('cowl', .600, .385, 2.0), ('', .410, .190, 2.0), ('', .215, .015, 2.0), ('header', .030, -.150, 2.0), ('', -.220, -.340, 2.0), ('', -.480, -.550, 2.0),
    ('', -.760, -.760, 2.0), ('roofend', -1.020, -.970, 2.0), ('haunch', -1.290, -1.190, 2.0), ('', -1.560, -1.420, 2.0), ('deck', -1.830, -1.650, 2.0), ('', -2.030, -1.850, 2.3), ('', -2.200, -2.030, 3.0), ('', -2.335, -2.175, 4.2), ('tail', -2.424, -2.275, 5.0)]

LINES = {
    'y0': [(2.402, .776), (2.24, .806), (2.0, .838), (1.6, .868), (1.2, .891), (.85, .909), (.600, .920, 1), (.410, 1.066), (.215, 1.198), (.030, 1.294), (-.220, 1.346), (-.480, 1.357), (-.760, 1.336), (-1.020, 1.282), (-1.290, 1.194), (-1.560, 1.085), (-1.830, .972, 1), (-2.03, .960), (-2.20, .960), (-2.335, .970), (-2.424, .985)],
    'x2': [(2.35, .585), (2.0, .610), (1.5, .650), (1.0, .692), (.440, .738, 1), (.24, .690), (.04, .628), (-.12, .590), (-.34, .568), (-.58, .562), (-.80, .568), (-1.0, .582), (-1.24, .608), (-1.46, .634), (-1.70, .660, 1), (-1.95, .668), (-2.36, .655)],
    'y2': [(2.35, .781), (2.0, .813), (1.5, .846), (1.0, .876), (.440, .912, 1), (.24, 1.040), (.04, 1.160), (-.12, 1.236), (-.34, 1.285), (-.58, 1.297), (-.80, 1.281), (-1.0, 1.235), (-1.24, 1.150), (-1.46, 1.058), (-1.70, .974, 1), (-1.95, .962), (-2.36, .966)],
    'x4': [(2.28, .745), (2.0, .770), (1.5, .795), (1.0, .812), (.4, .838), (-.3, .842), (-.76, .838), (-1.0, .826), (-1.25, .808), (-1.6, .788), (-2.32, .748)],
    'y4': [(2.28, .780), (2.0, .808), (1.5, .852), (1.0, .879), (.55, .904), (.2, .923), (-.3, .931), (-.60, .940), (-.90, .965), (-1.2, .990), (-1.5, .998), (-1.8, .991), (-2.32, .967)],
}
#             5 crest       6 shelf       7 shoulder    8             9             10 low line   11 sill       12
SECTIONS = {
    2.165: [(.846, .795), (.898, .783), (.936, .763), (.928, .665), (.922, .555), (.938, .478), (.930, .270), (.906, .176)],
    2.040: [(.853, .815), (.911, .800), (.955, .775), (.947, .672), (.940, .552), (.954, .474), (.944, .262), (.919, .175)],
    1.865: [(.860, .841), (.922, .823), (.968, .792), (.961, .680), (.954, .548), (.965, .466), (.954, .254), (.930, .175)],
    1.457: [(.868, .867), (.931, .845), (.977, .808), (.974, .690), (.969, .530), (.972, .390), (.961, .242), (.940, .175)],
    1.000: [(.870, .886), (.928, .859), (.972, .815), (.961, .690), (.955, .520), (.965, .352), (.946, .236), (.916, .175)],
    .585: [(.868, .902), (.914, .872), (.955, .818), (.938, .690), (.930, .515), (.946, .346), (.923, .235), (.893, .175)],
    .190: [(.866, .917), (.906, .884), (.944, .820), (.924, .692), (.916, .515), (.936, .346), (.912, .236), (.882, .175)],
    -.340: [(.866, .925), (.905, .892), (.943, .826), (.922, .696), (.914, .520), (.935, .350), (.911, .237), (.881, .176)],
    -.760: [(.867, .943), (.912, .910), (.955, .846), (.938, .712), (.929, .532), (.945, .357), (.921, .239), (.892, .178)],
    -.970: [(.868, .965), (.922, .932), (.970, .872), (.958, .735), (.950, .548), (.960, .366), (.938, .242), (.911, .178)],
    -1.190: [(.869, .986), (.932, .953), (.986, .896), (.979, .758), (.973, .562), (.975, .376), (.957, .246), (.932, .180)],
    -1.420: [(.869, .998), (.938, .966), (.995, .910), (.993, .772), (.989, .574), (.988, .388), (.974, .254), (.953, .184)],
    -1.650: [(.867, .999), (.936, .967), (.995, .913), (.993, .776), (.989, .584), (.988, .420), (.975, .272), (.954, .191)],
    -1.850: [(.861, .991), (.926, .961), (.984, .909), (.980, .774), (.974, .594), (.979, .472), (.966, .298), (.944, .201)],
    -2.030: [(.854, .981), (.914, .953), (.969, .904), (.963, .770), (.955, .604), (.965, .498), (.954, .318), (.930, .210)],
    -2.175: [(.846, .971), (.901, .945), (.949, .899), (.942, .766), (.934, .608), (.948, .510), (.937, .334), (.912, .219)],
}
FRONT = dict(corner=[(.836, .786, 2.235), (.882, .775, 2.243), (.915, .757, 2.250), (.907, .660, 2.222), (.900, .556, 2.210), (.920, .478, 2.242), (.914, .335, 2.228), (.894, .205, 2.200), (.846, .158, 2.14)],
             middle=[(.776, 2.402), (.760, 2.430), (.727, 2.436), (.640, 2.402), (.545, 2.380), (.470, 2.420), (.330, 2.406), (.205, 2.378), (.158, 2.31)], bow=3.2)
REAR = dict(corner=[(.838, .962, -2.275), (.886, .942, -2.289), (.924, .897, -2.294), (.918, .764, -2.262), (.912, .612, -2.250), (.930, .516, -2.290), (.922, .375, -2.283), (.900, .245, -2.256), (.850, .195, -2.19)],
            middle=[(.985, -2.424), (.957, -2.437), (.902, -2.426), (.762, -2.385), (.612, -2.370), (.518, -2.418), (.378, -2.410), (.245, -2.375), (.195, -2.30)], bow=5.0)

CREASES = [
    ('line', 2, [(.60, 0), (.42, .6), (.2, .35), (-.5, .35), (-1.1, .45), (-1.6, .35), (-1.75, 0)]),
    ('line', 4, [(.75, 0), (.55, .5), (.40, 1), (-.90, 1), (-1.1, .6), (-1.35, 0)]),
    ('line', 5, [(2.24, .75), (2.0, .8), (1.0, .75), (.55, .3), (.3, 0), (-1.0, 0), (-1.3, .35), (-2.2, .5)]),                       # the fender's knife edge
    ('line', 7, [(2.24, .86), (2.0, .88), (-1.9, .88), (-2.2, .86)]),
    ('line', 10, [(2.24, .85), (1.85, .85), (1.3, .2), (1.0, .5), (.7, .7), (-.8, .7), (-1.2, .3), (-1.6, .2), (-1.9, .85), (-2.24, .85)]),
    ('line', 12, .4),
    ('row', 'cowl', (.95, .95, .8, .2, 0)), ('row', 'deck', (.75, .75, .4, 0, 0)), ('row', 'nose', .8), ('row', 'tail', .9),
    ('front', 2, .92), ('front', 5, .85), ('front', 7, .4), ('rear', 2, .85), ('rear', 5, .85), ('rear', 7, .4)]

D = dict(rows=ROWS, lines=LINES, sections=SECTIONS, front=FRONT, rear=REAR, creases=CREASES, ramp=False, fair=3e-5)
NET = Net(**D)


def skin(level): return NET.skin(level)
def canopy(level): return NET.canopy(level)


def lid(k, L, where): shut(k, L, TV, facing=.05, where=where)   # (kept to the top of the car: the bumpers' ledges look up, too)


def hoodline(k, line=2.75, front=.25, r=.05):
    n = k.skin.net; b = n.cowl; A = n.path([(b + .02, line), ((b + front) / 2, line), (front, line)], 14); B = [n.at(front, j) for j in np.linspace(line, 0, 14)]; B[-1] = Vector((-.05, B[-1].y, B[-1].z)); lid(k, fillet([flat(TV, A), flat(TV, B)], r), lambda q: q.y > .72)


def trunkline(k, line=2.3, start=.02, end=-.3, r=.05):
    n = k.skin.net; e = n.N - 1 + end; d = n.deck; F = [n.off(d, j, start, 0) for j in np.linspace(0, line, 12)]; F[0] = Vector((-.05, F[0].y, F[0].z)); A = [n.off(d, line, start, 0)] + n.path([(d + .5, line), ((d + e) / 2, line), (e, line)], 10)
    B = [n.at(e, j) for j in np.linspace(line, 0, 12)]; B[-1] = Vector((-.05, B[-1].y, B[-1].z)); lid(k, fillet([flat(TV, F), flat(TV, A), flat(TV, B)], r), lambda q: q.y > .85)


GILLS = [(.985, .0), (.918, .0), (.851, .0), (.784, .0)]


def gills_(k):
    """Four slanting slots behind the front wheel, each with a blade of the skin turned in behind it."""
    for i, (z, _) in enumerate(GILLS):
        a = .034; w = .0155; y0, y1 = .585 + .012 * i, .748; L = rounded([(z - w, y0), (z + w, y0), (z + w - a, y1), (z - w - a, y1)], [.010, .010, .010, .010], S.pick(2, 3, 6)); L = dense(L, .02, True); piece = k.take(L, SV, r=.0030, d=.030, slot='paint', col=P, wall='trim', wallcol=INK, name='gills')
        s = k.skin; s.patch(piece, 'trim', 0x060709, -.030, name='gills'); T_ = np.linspace(.04, .96, S.pick(2, 5, 14)); R = []
        for d, e in ((-.0010, .82), (-.0060, .10), (-.026, -.75)):
            row = []
            for t in T_: y = y0 + (y1 - y0) * t; q = side(s, y, z - a * t + w * e); row.append((q + s.normal(q) * d)[:])
            R.append(row)
        turned(grid(np.array(R), 'gloss', 0x101115, name='gills', smooth=50), (1, 0, -.4))


def around(k, y, z, ends, sg):
    """The gap between a fender and the bumper: from the wheel arch at z round the corner of the car, and up into the grille's (lamp panel's) lower corner."""
    s = k.skin; C = Vector((.62, y, z - sg * .05)); Q = [side(s, y, z)]
    for a in np.linspace(.12, 1.10, 12): d = Vector((math.cos(a), 0, sg * math.sin(a))); q = s.hit(C + d * 2, -d); Q.append(q)
    Q = [q for q in Q if q is not None and q.x > ends[0][0] + .006]; Q += [s.hit((x, y_, sg * 4), (0, 0, -sg)) for x, y_ in ends]; seam(k, spline([q[:] for q in Q if q is not None], 4), .0045, bend_=20)


def build(s, c):
    n = s.net; k, g = Cuts(s), Cuts(c); arches(k); hoodline(k); trunkline(k); b = S.BELT
    door(k, [(.560, .88), (.565, .60), (.565, .34)], [(-.840, b + .03), (-.845, .70), (-.830, .50), (-.800, .34)], bottom=.262, over=[(.930, .560), (.905, .560), (.880, .545), (.850, .50)], kc=g)
    around(k, .556, 1.848, [(.905, .554), (.886, .557), (.868, .574)], 1); around(k, .612, -1.905, [(.905, .613), (.886, .622), (.868, .644)], -1)
    fuel_flap(s, -2.020, .770, .058, 'round'); gills_(k); k.fold(edges=[('cowl', 2.75, dict(r=.0035, d=.020, wall='paint', wallcol=P, name='hoodedge'))])
    for z in (S.AXF, S.AXR): arch_band(s, z, 'roll'); arch_feet(s, z); liner(s, z)
    under(s); skirt(s, 'blade', 'gloss', 0x0e0f12, wide=.9); handle(s, -.700, .778, 'chrome', w=.165)
    with gather() as m:
        marker(s, rounded([(2.000, .488), (2.105, .491), (2.105, .517), (2.000, .514)], .006), 0xd06a12, 0xc04a00); marker(s, rounded([(-2.165, .546), (-2.060, .542), (-2.060, .568), (-2.165, .572)], .006), 0x9a101c, 0x8a0c14)
    for p in m:                                                      # solid coloured glass: a clear cover only mirrors the sky
        if p.slot == 'lens': p.slot = 'gloss'
    L, v = screen_outline(n, 'front', gap=.050, pillar=.040); pane(c, g, L, v, edge=('metal', S.ALU)); scuttle(c, g, .050)
    Q = [n.off('cowl', j, -.0015, 0) for j in np.linspace(0, 1.86, S.pick(8, 20, 60))]; tube([(q + s.normal(q) * .0012)[:] for q in (s.near(p) for p in Q)], .0046, 'soft', 0x101114, n=S.pick(4, 6, 10), name='hood seal', group='shell')      # the rubber along the hood's rear edge; not drawn from the seat, where scraps of it would show over the pad
    L, v = screen_outline(n, 'rear', gap=.030, pillar=.080, top=.05, head='roofend', r=(.07, .06)); pane(c, g, L, v, name='rearwindow', heater=12, edge=('metal', S.ALU))
    W = dlo(n, [(.37, b), (.10, 1.15)], [(-1.14, b + .03), (-1.05, 1.06), (-.96, 1.20)], sill=.014, rail=.034, r=(.012, .02, .05, .03))
    sidewindows(c, g, W, [('glass', (-.82, -.10)), ('post', (-.845, -.10)), ('fixed', None)], waistcol=('metal', S.ALU)); bead(c, grow(W, .0045), SV, .0052, 'metal', S.ALU, lift=.0004, flat=.7, name='brightwork', **SHELL); g.fold()
    mirror(s, c, (.985, .990, .300), 'bullet', cap=('paint', P))


def middle(s, c):
    wipers(c, reach=.92); antenna(s, 1.02, 'whip', x=-.70, group='body')     # (fuel flap and badges are set in by front.py: of this module's pieces the light version keeps only a share, which leaves scraps of small ones)


def doormiddle(f):
    """The middle of the door, away from every edge (light version only). Thinned like the rest it keeps so few corners that its reflection folds into a star; rear.py hands it over whole."""
    q = f.calc_center_median(); return S.LEVEL == 0 and q.x > .5 and -.74 < q.z < .50 and .335 < q.y < .845


def finish(s, c):
    y0 = .189; s.split((0, y0, 0), (0, 1, 0), where=lambda q: q.z < -1.70 and q.y < .30); low = lambda f: f.calc_center_median().y < y0 and f.calc_center_median().z < -1.70
    s.part('trim', 0x131417, where=low, name='valance')               # what hangs below the rear blade is black: seen from the side the car ends at the blade
    lighten(s.part('paint', P, where=lambda f: not low(f) and not doormiddle(f), name='skin'), S.pick(.50, .70, 1)); c.part('paint', P, name='pillars', group='shell')      # as finish_parts, with more of the flanks kept for driving: their long reflections show every facet
