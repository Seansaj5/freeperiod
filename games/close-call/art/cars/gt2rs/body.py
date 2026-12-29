"""The Zuffen GT2 RS's body: a rear-engined track coupe. Round front wings stand higher than the lid between them, one bow runs from the windscreen to the tail,
and wide haunches swell behind the doors. One continuous surface (see kit/body.py for the lines of the net and every function used here)."""
from kit.body import *

ROWS = [  # name, z in the middle, z at the wing's crest, how the row bends
    ('nose', 2.100, 1.765, 4.0), ('', 2.030, 1.695, 3.6), ('', 1.920, 1.600, 3.0), ('', 1.780, 1.480, 2.6), ('', 1.600, 1.360, 2.3), ('axle', 1.420, 1.220, 2.1), ('', 1.220, 1.040, 2.0), ('', 1.070, .870, 2.0), ('', .980, .710, 2.0),
    ('cowl', .900, .550, 2.0), ('', .690, .360, 2.0), ('', .470, .170, 2.0), ('header', .260, -.010, 2.0), ('', .010, -.200, 2.0), ('', -.250, -.400, 2.0), ('', -.500, -.580, 2.0), ('', -.750, -.760, 2.0), ('', -1.000, -.940, 2.0),
    ('', -1.230, -1.120, 2.0), ('', -1.420, -1.280, 2.0), ('deck', -1.580, -1.440, 2.0), ('', -1.740, -1.580, 2.2), ('', -1.880, -1.705, 2.5), ('', -2.005, -1.830, 3.0), ('tail', -2.090, -1.930, 3.6)]

LINES = {
    'y0': [(2.100, .497), (2.030, .523), (1.900, .567), (1.750, .624), (1.600, .682), (1.300, .767), (1.100, .809), (.900, .850, 1), (.678, .973), (.516, 1.074), (.353, 1.152), (.203, 1.207), (.028, 1.249), (-.100, 1.262), (-.230, 1.266), (-.430, 1.260), (-.590, 1.246), (-.750, 1.218), (-.920, 1.182), (-1.080, 1.144), (-1.240, 1.102), (-1.400, 1.052), (-1.580, .985, 1), (-1.740, .940), (-1.880, .910), (-2.000, .889), (-2.090, .876)],
    'x2': [(2.080, .340), (1.900, .410), (1.700, .455), (1.500, .492), (1.300, .533), (1.100, .586), (.900, .650), (.655, .692, 1), (.500, .668), (.350, .626), (.150, .572), (0, .546), (-.200, .530), (-.600, .520), (-1.000, .508), (-1.300, .490), (-1.520, .475, 1), (-1.800, .480), (-2.060, .490)],
    'y2': [(2.060, .512), (1.900, .562), (1.700, .645), (1.500, .718), (1.300, .762), (1.100, .800), (.900, .828), (.655, .848, 1), (.500, .932), (.350, 1.037), (.150, 1.163), (0, 1.218), (-.200, 1.240), (-.430, 1.234), (-.600, 1.220), (-.800, 1.187), (-1.000, 1.142), (-1.200, 1.082), (-1.400, 1.008), (-1.520, .962, 1), (-1.750, .915), (-1.900, .889), (-2.060, .866)],
    'x4': [(1.900, .600), (1.700, .632), (1.500, .656), (1.300, .676), (1.100, .702), (.900, .744), (.700, .784), (.500, .806), (0, .814), (-.400, .805), (-.700, .783), (-1.000, .738), (-1.300, .684), (-1.600, .636), (-2.000, .600)],
    'y4': [(1.900, .575), (1.810, .655), (1.700, .722), (1.572, .766), (1.454, .789), (1.300, .808), (1.100, .824), (.900, .832), (.700, .836), (.500, .844), (0, .862), (-.400, .879), (-.700, .899), (-1.000, .916), (-1.300, .902), (-1.600, .866), (-1.800, .840), (-2.000, .818)],
}
#             5 crest       6 shelf       7 shoulder    8             9             10 low line   11 sill       12
SECTIONS = {
    1.695: [(.748, .708), (.800, .672), (.842, .618), (.866, .530), (.875, .420), (.876, .310), (.874, .215), (.866, .155)],
    1.572: [(.756, .752), (.814, .720), (.864, .664), (.893, .565), (.903, .430), (.903, .310), (.900, .215), (.892, .155)],
    1.420: [(.762, .783), (.826, .751), (.883, .694), (.915, .590), (.924, .450), (.922, .320), (.918, .215), (.910, .155)],
    1.270: [(.766, .801), (.833, .769), (.892, .711), (.923, .605), (.930, .460), (.928, .325), (.924, .215), (.916, .155)],
    1.100: [(.773, .815), (.839, .783), (.892, .722), (.920, .611), (.927, .470), (.925, .325), (.921, .215), (.914, .155)],
    .950: [(.786, .823), (.844, .790), (.888, .728), (.912, .616), (.918, .472), (.915, .322), (.916, .213), (.911, .154)],
    .800: [(.805, .829), (.851, .796), (.886, .734), (.904, .620), (.906, .474), (.902, .320), (.912, .210), (.912, .152)],
    .500: [(.825, .837), (.858, .803), (.886, .739), (.900, .626), (.899, .480), (.893, .322), (.912, .206), (.915, .150)],
    0.000: [(.832, .853), (.862, .816), (.888, .751), (.901, .636), (.899, .490), (.893, .335), (.914, .210), (.917, .150)],
    -.400: [(.826, .869), (.860, .831), (.888, .763), (.901, .646), (.900, .500), (.896, .350), (.916, .220), (.918, .150)],
    -.600: [(.813, .882), (.857, .844), (.893, .776), (.912, .656), (.914, .510), (.912, .360), (.922, .230), (.920, .152)],
    -.800: [(.797, .894), (.853, .856), (.902, .788), (.926, .666), (.930, .520), (.929, .366), (.928, .240), (.922, .154)],
    -1.000: [(.781, .901), (.846, .863), (.906, .793), (.934, .673), (.939, .526), (.938, .368), (.935, .246), (.926, .157)],
    -1.200: [(.766, .896), (.836, .858), (.903, .789), (.934, .671), (.940, .528), (.939, .370), (.935, .250), (.924, .162)],
    -1.450: [(.746, .868), (.819, .831), (.890, .767), (.928, .660), (.937, .520), (.936, .372), (.930, .260), (.918, .170)],
    -1.650: [(.731, .834), (.801, .799), (.870, .742), (.912, .648), (.925, .510), (.925, .376), (.917, .270), (.903, .180)],
    -1.800: [(.722, .808), (.785, .776), (.846, .722), (.888, .634), (.905, .502), (.906, .380), (.898, .280), (.884, .190)],
}
FRONT = dict(corner=[(.745, .628, 1.765), (.790, .600, 1.762), (.825, .555, 1.757), (.848, .480, 1.750), (.858, .390, 1.745), (.862, .300, 1.745), (.861, .215, 1.748), (.853, .152, 1.748), (.800, .112, 1.710)],
             middle=[(.497, 2.100), (.474, 2.136), (.446, 2.160), (.410, 2.178), (.355, 2.198), (.290, 2.206), (.220, 2.210), (.155, 2.205), (.112, 2.155)], bow=4.0)
REAR = dict(corner=[(.720, .788, -1.930), (.774, .764, -1.936), (.814, .714, -1.944), (.844, .620, -1.960), (.864, .500, -1.982), (.870, .390, -1.988), (.864, .290, -1.975), (.848, .200, -1.945), (.796, .162, -1.905)],
            middle=[(.876, -2.090), (.826, -2.098), (.752, -2.112), (.640, -2.168), (.530, -2.235), (.420, -2.262), (.310, -2.256), (.212, -2.236), (.166, -2.172)], bow=3.6)

CREASES = [
    ('line', 4, [(.80, 0), (.60, .5), (.45, .9), (-.50, .9), (-.85, .5), (-1.10, 0)]),
    ('line', 10, [(.95, 0), (.70, .5), (-.50, .5), (-.75, 0)]),
    ('line', 12, .5),
    ('row', 'cowl', (.95, .95, .8, .2, 0)), ('row', 'deck', (.5, .5, .3, 0, 0)), ('row', 'nose', (.4, .4, .3, 0, 0)), ('row', 'tail', (.92, .92, .92, .85, .7)),
    ('rear', 5, .3)]

D = dict(rows=ROWS, lines=LINES, sections=SECTIONS, front=FRONT, rear=REAR, creases=CREASES, ramp=False, fair=6e-5)
NET = Net(**D)


def skin(level): return NET.skin(level)
def canopy(level): return NET.canopy(level)


DOOR = [(.613, .835), (.690, .800), (.750, .742), (.772, .632), (.768, .479), (.748, .327)], [(-.458, .878), (-.506, .815), (-.518, .754), (-.500, .662), (-.402, .449), (-.323, .357)]   # its front and rear edge (z, y), from the top
SCOOP = [(-.641, .796), (-.700, .828), (-.861, .837), (-.897, .820), (-.826, .700), (-.735, .588), (-.700, .566), (-.572, .562)]                                                    # the turbos' intake in the haunch
STRIPE = [(2.20, .118), (1.90, .130), (.95, .158), (.30, .170), (-.90, .176)]                                                                                                        # half width of the body-colour stripe over lid and roof


LOW_BACK = [(-.05, .527), (.158, .527), (.213, .392), (1.20, .392), (1.20, .02), (-.05, .02)]                                    # the black lower body from behind (x, y): a step up round the number plate
LOW_SIDE = [(-1.20, .607), (-1.650, .607), (-1.775, .392), (-2.40, .392), (-2.40, .02), (-1.20, .02)]                                  # and behind the rear wheel (z, y)


def lowerbody(k):
    """The unpainted lower part of the tail leaves the skin and becomes a skin of its own (s.tub), which rear.py cuts its openings into."""
    s = k.skin; V, F = [], []
    for L, v, w in ((LOW_BACK, RV, lambda q: q.z < -1.80), (LOW_SIDE, SV, lambda q: q.x > .5 and q.z < -1.20)):
        a, b = k.take(L, v, where=w, r=.0014, d=.012, wall='paint', wallcol=P, name='tubedge'); F += [[i + len(V) for i in f] for f in b]; V += a
    s.tub = loose((V, F), s); s.tub.net = s.net


def blackened(p):
    """Behind the rear wheel the arch's edge belongs to the black lower body: those faces of a painted piece change over to it."""
    if p.slot != 'paint': return
    low = [f for f in p.F if (lambda c: c[2] < S.AXR - .20 and c[1] < .607)(np.asarray(p.V)[list(f)].mean(0))]
    if not low: return
    use = sorted({i for f in low for i in f}); at = {i: n for n, i in enumerate(use)}; gone = {tuple(f) for f in low}
    q = Part(np.asarray(p.V)[use], [[at[i] for i in f] for f in low], 'trim', 0x1b1c1f, p.group, p.smooth, p.name, None if p.N is None else np.asarray(p.N)[use]); p.F = [f for f in p.F if tuple(f) not in gone]
    if not p.F: Part.all.remove(p)


def striped(g, skin, name, **kw):
    """A carbon panel with the stripe of paint down its middle. g: the piece cut out of the skin."""
    q = loose(g, skin); Z = np.linspace(2.3, -1.2, 60); z, w = zip(*sorted(STRIPE)); mid = q.cut([(-.05, 2.3)] + [(float(np.interp(a, z, w)), a) for a in Z] + [(-.05, -1.2)], TV, facing=.02); q.bm.verts.index_update()
    rest = ([v.co.copy() for v in q.bm.verts], [[v.index for v in f.verts] for f in q.bm.faces])
    for piece, slot, col in ((mid, 'paint', P), (rest, 'carbon', 0xffffff)):
        if len(piece[1]): panel(piece, skin, slot, col, 0, r=.0010, d=.010, name=name, **kw)


def carbonroof(c, k, line=1.80):
    n = c.net; a, b = n.names['header'], n.rowat(-.800, 1); F = [n.off(a, j, .020, 0) for j in np.linspace(0, line, 10)]; M = n.path([(a + .1, line), ((a + b) / 2, line), (b - .1, line)], 10); B = [n.at(b, j) for j in np.linspace(line, 0, 10)]
    A_, B_ = meet(flat(TV, F), flat(TV, M)); B_, C_ = meet(B_, flat(TV, B)); A_[0][0] = C_[-1][0] = -.05; L = dense(fillet([A_, B_, C_], (.05, .05)), .025, True)
    g = c.cut(L, TV); k.take(grow(L, .0050), TV, r=.0020, d=.012, **SHELL, name='roofedge'); striped(g, c, 'roof', **SHELL); bead(c, [q for q in grow(L, .0025) if q[0] > -.02], TV, .0036, lift=-.0060, closed=False, **SHELL)


def build(s, c):
    k, g = Cuts(s), Cuts(c)
    # ---- the body: arches, shut lines
    arches(k); lowerbody(k); H = hood(k, 2.0, front=1.45, r=.07); door(k, *DOOR, bottom=.262, r=(.030, .120), kc=g)
    e = NET.N - 1; seam(k, NET.path([(NET.deck + .08, 2.55), (NET.deck + 2, 2.55), (e, 2.55)], 10))
    fuel_flap(s, .925, .762, .056, 'round')
    side_vent(s, rounded(SCOOP, [.022, .03, .022, .022, .05, .03, .02, .022], 5), slats=0, depth=.070, frame_=('carbon', 0xffffff))
    k.fold(edges=[('cowl', 2.0, dict(r=.0030, d=.020, wall='paint', wallcol=P, name='hoodedge'))])
    back = flat(TV, [NET.at('cowl', j) for j in np.linspace(0, 2.0, 14)]); back[0][0] = -.05                             # hood() leaves its line open at the windscreen: close it along the skin's edge
    lid = s.cut(np.concatenate([grow(H, -GAP * .5), back]), TV, facing=.05); striped(lid, s, 'hood')
    arch_band(s, S.AXF, 'flat'); arch_feet(s, S.AXF); [liner(s, z) for z in (S.AXF, S.AXR)]
    with gather() as a: arch_band(s, S.AXR, 'flat'); arch_feet(s, S.AXR)
    for p in list(a): blackened(p)
    handle(s, -.333, .688, 'flap', w=.232, h=.040, tilt=.10); skirt(s, 'blade', 'gloss', 0x0b0c0e, fin=.01); under(s)
    # ---- the glasshouse
    L, v = screen_outline(NET, 'front', gap=.050, pillar=.036, top=.020); pane(c, g, L, v); scuttle(c, g, .050)
    L, v = screen_outline(NET, 'rear', gap=.028, pillar=.030, top=.030, head=int(round(NET.rowat(-.86, 1))), r=(.05, .06)); pane(c, g, L, v, name='rearwindow', frit=(.026, .040), heater=14)
    carbonroof(c, g)
    W = dlo(NET, [(.600, .845), (.400, 1.000), (.280, 1.090)], [(-1.060, .925), (-1.150, .965), (-1.000, 1.065)], sill=.010, rail=.034, r=(.012, .02, .05, .03))
    sidewindows(c, g, W, [('sail', (.470, .10)), ('glass', (-.414, -.38)), ('post', (-.590, -.30)), ('fixed', None)]); g.fold()
    mirror(s, c, (.895, .912, .330), 'gt90', cap=('carbon', 0xffffff), size=(.096, .0640, .150))


def middle(s, c): fuel_flap_fit(s); wipers(c)
def finish(s, c): lighten(s.tub.part('trim', 0x1b1c1f, name='tub'), S.pick(.5, .7, 1)); finish_parts(s, c)
