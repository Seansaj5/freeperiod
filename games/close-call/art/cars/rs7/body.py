"""The Vorsa RS7's body: a very low, wide five-door fastback. One dead straight line runs from the lamps to the light bar; over the wheels the shelf above it opens
to the sky (the family's blisters), in the doors it stands steep. Below it the doors are drawn in, and a blade of light climbs from the front wheel to the rear one.
One continuous surface (see kit/body.py for the lines of the net and every function used here)."""
from kit.body import *

ROWS = [  # name, z in the middle, z at the fender's crest, how the row bends
    ('nose', 2.440, 2.145, 4.0), ('', 2.355, 2.075, 3.5), ('', 2.225, 1.975, 2.95), ('', 1.990, 1.780, 2.3), ('', 1.745, 1.558, 2.1), ('', 1.545, 1.350, 2.0), ('', 1.375, 1.130, 2.0), ('cowl', 1.227, .945, 2.0),
    ('', .925, .690, 2.0), ('', .590, .380, 2.0), ('header', .276, .090, 2.0), ('', -.018, -.160, 2.0), ('', -.330, -.420, 2.0), ('', -.640, -.690, 2.0), ('roofend', -.930, -.930, 2.0), ('', -1.220, -1.160, 2.0),
    ('', -1.520, -1.400, 2.0), ('', -1.820, -1.660, 2.1), ('deck', -2.115, -1.910, 2.6), ('', -2.290, -2.075, 3.6), ('', -2.375, -2.160, 4.3), ('tail', -2.462, -2.232, 5.0)]

LINES = {
    'y0': [(2.440, .700), (2.300, .737), (2.000, .795), (1.700, .842), (1.400, .886), (1.227, .908, 1), (.925, 1.074), (.590, 1.234), (.276, 1.350), (-.018, 1.399), (-.330, 1.411), (-.640, 1.392), (-.930, 1.346), (-1.220, 1.277), (-1.520, 1.190), (-1.820, 1.098), (-2.115, 1.010), (-2.290, .974), (-2.462, .966)],
    'x2': [(2.367, .505), (1.958, .585), (1.558, .655), (1.045, .741, 1), (.781, .690), (.485, .640), (.195, .612), (-.293, .596), (-.898, .592), (-1.486, .604), (-2.000, .640), (-2.330, .640)],
    'y2': [(2.367, .716), (1.958, .806), (1.558, .873), (1.045, .925, 1), (.781, 1.046), (.485, 1.180), (.195, 1.291), (-.293, 1.349), (-.898, 1.297), (-1.486, 1.144), (-2.000, .998), (-2.330, .962)],
    'x4': [(2.229, .730), (1.558, .806), (.945, .846), (-.3, .846), (-.9, .826), (-1.373, .790), (-1.900, .762), (-2.321, .742)],
    'y4': [(2.229, .735), (1.900, .815), (1.558, .872), (1.200, .912), (.945, .938), (-.3, .966), (-.9, .980), (-1.373, .984), (-1.9, .972), (-2.321, .955)],
}
#            5 crest       6 shelf       7 the line    8             9             10 low line   11 sill       12
SECTIONS = {
    2.100: [(.858, .7590), (.910, .734), (.950, .703), (.954, .610), (.955, .455), (.954, .303), (.950, .217), (.944, .164)],
    1.975: [(.872, .7965), (.928, .778), (.967, .746), (.968, .655), (.969, .490), (.968, .319), (.965, .217), (.959, .164)],
    1.780: [(.880, .847), (.940, .833), (.981, .800), (.978, .705), (.978, .520), (.977, .335), (.974, .217), (.968, .164)],
    1.558: [(.882, .886), (.944, .873), (.988, .841), (.983, .740), (.982, .550), (.980, .345), (.977, .217), (.971, .164)],
    1.350: [(.884, .911), (.943, .893), (.985, .857), (.977, .750), (.975, .555), (.974, .345), (.971, .217), (.965, .164)],
    1.130: [(.888, .930), (.936, .905), (.973, .864), (.957, .752), (.946, .555), (.955, .338), (.956, .217), (.952, .164)],
    .945: [(.891, .940), (.927, .911), (.961, .866), (.938, .752), (.917, .555), (.944, .332), (.930, .217), (.936, .164)],
    .690: [(.892, .946), (.921, .915), (.953, .867), (.926, .752), (.899, .556), (.938, .336), (.916, .217), (.928, .164)],
    .090: [(.892, .956), (.920, .922), (.951, .870), (.923, .754), (.894, .560), (.938, .358), (.914, .222), (.928, .164)],
    -.420: [(.891, .964), (.921, .929), (.953, .873), (.926, .757), (.897, .568), (.942, .384), (.916, .228), (.928, .164)],
    -.690: [(.889, .970), (.924, .934), (.960, .875), (.937, .760), (.911, .575), (.950, .402), (.924, .232), (.933, .164)],
    -.930: [(.886, .971), (.934, .936), (.974, .879), (.959, .765), (.944, .582), (.963, .412), (.944, .235), (.943, .164)],
    -1.160: [(.883, .968), (.945, .937), (.988, .883), (.981, .772), (.976, .588), (.977, .404), (.968, .232), (.960, .164)],
    -1.373: [(.880, .964), (.950, .936), (.993, .887), (.989, .778), (.988, .590), (.986, .390), (.980, .230), (.972, .164)],
    -1.660: [(.872, .960), (.943, .934), (.988, .889), (.986, .784), (.985, .592), (.983, .385), (.978, .238), (.971, .170)],
    -1.910: [(.860, .957), (.928, .931), (.974, .889), (.976, .786), (.976, .596), (.974, .392), (.969, .250), (.962, .184)],
    -2.105: [(.845, .953), (.908, .928), (.952, .886), (.960, .786), (.962, .602), (.960, .405), (.956, .266), (.949, .200)],
}
FRONT = dict(corner=[(.790, .7430, 2.145), (.852, .708, 2.156), (.897, .673, 2.162), (.919, .590, 2.170), (.928, .455, 2.178), (.933, .325, 2.182), (.934, .220, 2.184), (.928, .162, 2.178), (.874, .124, 2.130)],
             middle=[(.700, 2.440), (.668, 2.470), (.606, 2.484), (.515, 2.494), (.415, 2.501), (.314, 2.505), (.221, 2.504), (.158, 2.496), (.122, 2.448)], bow=3.6)
REAR = dict(corner=[(.812, .950, -2.232), (.868, .924, -2.240), (.910, .884, -2.246), (.926, .786, -2.254), (.931, .606, -2.276), (.932, .455, -2.300), (.929, .336, -2.310), (.918, .206, -2.302), (.864, .168, -2.260)],
            middle=[(.966, -2.462), (.926, -2.452), (.868, -2.430), (.760, -2.428), (.612, -2.452), (.480, -2.496), (.352, -2.505), (.220, -2.496), (.172, -2.434)], bow=4.6)

CREASES = [
    ('line', 1, [(2.36, 0), (2.20, .55), (1.95, .80), (1.45, .75), (1.25, .30), (1.20, 0)]),
    ('line', 2, [(2.050, 0), (1.80, .30), (1.558, .55), (1.145, .60), (.945, .35), (-.9, .35), (-1.9, .30), (-2.05, .2), (-2.15, 0)]),
    ('line', 4, [(1.445, 0), (1.145, .5), (.95, 1), (-.95, 1), (-1.35, .6), (-1.75, .2), (-1.95, 0)]),
    ('line', 7, [(2.145, .3), (1.98, .80), (1.558, .95), (-1.373, .95), (-2.18, .85)]),
    ('line', 10, [(1.25, 0), (1.05, .5), (.90, .85), (-.80, .85), (-1.0, .4), (-1.16, 0)]),
    ('line', 12, .5),
    ('row', 'cowl', (.95, .95, .8, .2, 0)), ('row', 'nose', (.85, .85, .75, .35, .05)), ('row', 'tail', .92),
    ('front', 7, .5), ('rear', 7, .5), ('rear', 2, .35), ('rear', 4, .25), ('rear', 5, .60)]

D = dict(rows=ROWS, lines=LINES, sections=SECTIONS, front=FRONT, rear=REAR, creases=CREASES, ramp=False, fair=6e-5, bulge=.014)


class Net7(Net):
    """The hood's two power creases: line 1 runs from the grille's upper corner to the foot of the windscreen pillar, the middle stands a little above it."""
    RUN = [(2.440, .392, 0), (2.355, .398, .0030), (2.225, .406, .0075), (1.990, .420, .0110), (1.745, .436, .0115), (1.545, .450, .0095), (1.375, .466, .0060), (1.227, .482, .0010)]   # z, x, how much it stands up

    def across(n, i):
        L = super().across(i); z = n.rows[i][1]
        if i <= n.cowl:
            Z, X, H = zip(*sorted(n.RUN)); x = float(np.interp(z, Z, X)); p0, p2 = L[0], L[2]; f = x / p2[0]; t = x / L[5][0]; _, zc, zs, bow = n.rows[i]
            L[1] = np.array([x, p2[1] + (p0[1] - p2[1]) * (1 - .5178 * f * f) + float(np.interp(z, Z, H)), zc + (zs - zc) * t ** bow])
            up = float(np.interp(z, [1.2, 1.75, 2.0, 2.2, 2.44], [-.004, -.0035, -.001, .003, .004])) + n.valley; d = L[4] - L[2]; l = math.hypot(d[0], d[1])
            L[3] = L[3] + np.array([-d[1], d[0], 0]) / l * up                        # no hollow between hood and fender near the lamps: it opens behind them
        return L


NET = Net7(**D)


def skin(level): return NET.skin(level)
def canopy(level): return NET.canopy(level)


FD = [(1.005, .852), (1.010, .78), (1.012, .60), (1.004, .40)], [(-.055, .965), (-.066, .85), (-.074, .70), (-.076, .52), (-.066, .36)]   # the front door's front and rear edge (z, y), from the top
BD = [(-.063, .965), (-.074, .85), (-.082, .70), (-.084, .52), (-.074, .36)]                                                         # the rear door's front edge; its rear edge runs round the wheel arch
B = S.BELT


def innerwall(s, W):
    """What one sees of the doors' inner side through the windows from outside: the cabin's own door cards stand too close to the skin and are left out of that view, and a skin is
    not drawn from behind. Without this one looks through the car's far side at the road. W: the side windows (z, y). In the shell, so it is not there when you sit inside."""
    W = np.array(W, float); low = W[W[:, 1] < np.interp(W[:, 0], [W[:, 0].min(), W[:, 0].max()], [B + .06, B + .06])]; low = low[np.argsort(low[:, 0])]
    Z = np.linspace(low[0, 0] - .06, low[-1, 0] + .03, S.pick(7, 15, 31)); top = np.interp(Z, low[:, 0], low[:, 1]) - .016
    at = lambda y, d: np.array([(min(.90, side(s, max(.30, yy), z).x) - d, yy, z) for yy, z in zip(y, Z)])
    G = np.array([at(top - .004, .034), at(top - .010, .056), at(np.full(len(Z), .78), .062), at(np.full(len(Z), .56), .066), at(np.full(len(Z), .30), .058)])
    turned(grid(G, 'trim', 0x30333a, name='inner wall', smooth=60), (-1, 0, 0)).group = 'shell'


def build(s, c):
    k, g = Cuts(s), Cuts(c)
    # ---- the body: arches, shut lines
    arches(k); hood(k, 2.65, front=.35, r=.05); tailgate(k, g, line=2.15, end=5, top='roofend')
    door(k, *FD, bottom=.262, over=[(.936, 1.005), (.912, 1.004), (.885, .985), (.862, .925)], kc=g)
    door(k, BD, [(-1.075, B + .020), (-1.082, .90), (-1.060, .84)] + arch_side(S.AXR, .050, y1=.735), bottom=.262)
    fuel_flap(s, -1.640, .800, .066, 'square', .014)
    k.fold(edges=[('cowl', 2.65, dict(r=.0025, d=.020, wall='trim', wallcol=0x08090b, name='hoodedge'))])   # a black wall: it faces the driver, and the packer keeps only half of its triangles (in paint: teeth)
    for z in (S.AXF, S.AXR): arch_band(s, z, 'flat'); arch_feet(s, z); liner(s, z)
    for z, y, key in ((.085, .792, True), (-.955, .800, False)): handle(s, z, y, 'pull' if S.LEVEL else 'flap', w=.215 if S.LEVEL else .170, h=.040, key=key and S.LEVEL > 0)   # (the bowl behind a pull handle crumples when the smallest version is thinned)
    skirt(s, 'blade', 'gloss', 0x0b0c0e, fin=.03); under(s)
    # ---- the glasshouse
    L, v = screen_outline(NET, 'front', gap=.055, pillar=.044); pane(c, g, L, v); scuttle(c, g, .055)
    L, v = screen_outline(NET, 'rear', gap=.045, pillar=.064, top=.05, head='roofend', r=(.08, .06)); pane(c, g, L, v, name='rearwindow', heater=14)
    W = dlo(NET, [(.900, B), (.60, 1.16)], [(-1.530, B + .030), (-1.360, 1.075), (-1.10, 1.200)], sill=.012, rail=.034, r=(.012, .014, .05, .02))
    sidewindows(c, g, W, [('sail', (.665, .1)), ('glass', (-.040, -.07)), ('post', (-.100, -.07)), ('glass', (-1.040, -.10)), ('post', (-1.066, -.10)), ('fixed', None)])
    roof_panel(c, g, kind='glass', i1=12.75, drop=(.055, .010), line=1.80, r=(.045, .035))
    g.fold(); innerwall(s, W)
    for p in Part.all:                                                                # the air's tray before the glass is not drawn from the seat: the packer keeps only every
        if p.name in ('scuttle', 'scuttleedge', 'hoodedge'): p.group = 'shell'        # other triangle of its walls, and from there they stood before the hood like teeth
    mirror(s, c, (1.035, 1.005, .690), 'blade', cap=('gloss', 0x0c0d10))


def middle(s, c):
    fuel_flap_fit(s); wipers(c); antenna(c, -.800, 'fin')


def finish(s, c): finish_parts(s, c)
