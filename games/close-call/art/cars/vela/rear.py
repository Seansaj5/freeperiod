"""The Vela LM's tail: the fenders end in the same stacked blades of light as in front, in red; between them the body is open and shows the pipes, the
crash box with the rain light and the plate; below, the floor climbs in two long tunnels; over it all a full-width wing hangs from two swan necks."""
from kit.parts import *

CARB, DARK = 0xffffff, 0x0c0d10
PIPE = dict(x=.330, y=.588, r=.0600, z=-2.350)
GAME = dict(exhausts=[(.330, .588, -2.350, .0550)])


def back(s): return tail(s, .355, .775)


VOID = [(-.560, .400), (.560, .400), (.590, .560), (.560, .706), (0, .724), (-.560, .706), (-.590, .560)]


def void_shape(T): return Shape(T.xy(VOID), [.045, .045, .30, .040, .9, .040, .30])


def lamp_shape(T, s):
    side_ = lambda z, y: (T.find(s.hit((3, y, z), (-1, 0, 0)) or s.near((.95, y, z))), y)
    return Shape([(T.u(.640), .560), (T.u(.660), .515), side_(-2.140, .512), side_(-2.010, .690), (T.u(.880), .752), (T.u(.640), .728)], [.02, .030, .018, .030, .06, .018])


def lamps(s):
    """The slot in the end of each fender and its four blades of red light, amber below the outer ends."""
    T = back(s); L = lamp_shape(T, s); rolledcut(s, T, L); hole = rolled(T, L, roll=(.007, .007, .008), sink=.010, throat=.020, taper=.002, rim=.0035, deep=.045, name='lamp edge')
    panel(T, hole.ring(.001), -.062, 'trim', 0x0a0b0d, step=S.pick(.2, .06, .03), true=False, name='lamp housing'); lo, hi = hole.P[:, 1].min(), hole.P[:, 1].max(); n = 4; p = (hi - lo) / n
    for i in range(n):
        v = lo + p * (i + .62); slats(T, hole, (v,), .0070, .040, -.0060, [(-.5, -1.0), (.5, -1.0), (.5, -.10), (.34, -.03), (0, 0), (-.34, -.03), (-.5, -.10)], slot='gloss', col=0x1a1c20, lean=.006, name='lamp blades'); r = spans(hole.fine(), (0, v - .0100), (1, 0))
        if not r: continue
        a, c = r[0][0] + .006, r[-1][1] - .006; f = lambda t: a + (c - a) * t; lightline(T, [(f(t), v - .0100) for t in np.linspace(0, 1, 9)], w=.0100, d=-.0190, h=.0060, wide=.0076, slot='tail', col=RUBY, taper=[.55, 1, 1, 1, 1, .7])
        if S.LEVEL: lightline(T, [(f(t), v - .0218) for t in np.linspace(.52, .97, 5)], w=.0034, d=-.0225, h=.0030, col=AMBER if i % 3 else 0xf2f6ff, edge=0xc05800 if i % 3 else 0xaab4c4, channel=None, slot='tail' if i % 3 else 'head')
    panel(T, hole.ring(.0004), -.0125, 'lens', 0x5a2a30, step=S.pick(.12, .035, .012), name='lens')


def lower_outlets(s):
    """Behind the wheel the fender is open too: fine mesh behind one upright blade."""
    T = back(s); D = Shape(T.xy([(.700, .400), (.880, .408), (.888, .474), (.690, .474)]), [.014, .020, .012, .016]); rolledcut(s, T, D); h = rolled(T, D, roll=(.005,) * 3, sink=.007, throat=.014, taper=.001, rim=.003, deep=.030, name='outlet edge'); duct(T, h, -.050, -.12, .006)
    if S.LEVEL: honey(T, h, .0170, .0125, -.020, .010, .0011, 'hexup', 0x1b1d22)


def middle_(s):
    """The open middle: mesh far back, pipes in their shields, crash box, rain light, plate."""
    T = back(s); V = void_shape(T); hole = rolled(T, V, roll=(.010, .010, .010), sink=.014, throat=.028, taper=.002, rim=.005, rimslot='carbon', rimcol=CARB, deep=.060, name='tail edge')
    x, y, r, z = PIPE['x'], PIPE['y'], PIPE['r'], PIPE['z']; F = Flat(frame((0, 0, -2.150), (-1, 0, 0), (0, 1, 0))); o = Shape([(-.62, .36), (.62, .36), (.62, .690), (-.62, .690)], .03)
    if S.LEVEL: honey(F, o, .034 * S.pick(1, 1.55, 1), .024 * S.pick(1, 1.55, 1), 0, .012, .0014, 'hexup', 0x1b1d22, holes=[disc((sg * x, y), r + .020) for sg in (1, -1)] + [Shape([(-.120, .37), (.120, .37), (.100, .70), (-.100, .70)], .01)])
    panel(F, o, -.060, 'trim', 0x050506, step=.4, true=False, name='vent dark')
    for sg in (1, -1):
        M = frame((sg * x, y, z), (-1, 0, 0), (0, 1, 0)); q = tailpipe(M, r, long=.26, finish='burnt', wall=.0050, inner=.80)
        if sg > 0: GAME['exhausts'] = [tuple(q)]
        turned([(r + .0100, -.190), (r + .0100, -.085), (r + .0125, -.080), (r + .0290, -.092), (r + .0300, -.100), (r + .0230, -.180)], 'carbon', CARB, M, S.pick(10, 22, 60), name='pipe shield'); turned([(r + .024, -.21), (.004, -.21)], 'trim', 0x050506, M, S.pick(8, 14, 24), name='duct')
        if S.LEVEL == 2:
            for a in np.arange(6) * TAU / 6 + .3: hexbolt(shift(M, (r + .020) * math.cos(a), (r + .020) * math.sin(a), -.086), .0032, .003)
    # the crash box between them, with the rain light on its end
    rows = []
    for zz, hw, y0, y1 in ((-2.02, .105, .400, .690), (-2.20, .092, .408, .682), (-2.318, .076, .546, .676), (-2.326, .070, .552, .670)):
        rows.append([(a, b, zz) for a, b in rounded([(-hw, y0), (hw, y0), (hw * .92, y1), (-hw * .92, y1)], .016, S.pick(1, 3, 6))])
    solid(rows, 'carbon', CARB, name='crash box', smooth=38); B = Flat(frame((0, .611, -2.3265), (-1, 0, 0), (0, 1, 0)))
    lightblock(B, Shape([(-.056, -.043), (.056, -.043), (.056, .043), (-.056, .043)], .006), .0005, .0070, 'dots' if S.LEVEL else 'plain', size=.0085)
    P_ = frame((0, .470, -2.298), (-1, 0, 0), (0, 1, .10)); slab(Flat(P_), Shape([(-.172, -.094), (.172, -.094), (.172, .094), (-.172, .094)], .012), -.012, -.002, 'gloss', 0x101114, r=.0015, name='plate holder'); numberplate(P_, 'KEYS', top='FLORIDA', bottom='VELA LM', line=0x91f344, topink=0x91f344, rim=0x15171b, w=.1525, h=.0760, size=.088); platelamps(shift(P_, 0, .090, .006), .070)
    if S.LEVEL: M = frame((.215, .440, -2.215), (-1, 0, 0), (0, 1, 0)); towstrap(spin(M, rx=.10), .085, .030)


# ---------------------------------------------------------------- the tunnels

EXIT, Y1, HALF = -2.352, .352, .632


def ramp(z):
    """Height of the tunnels' roof: flat floor, throat, a long climb."""
    t = np.clip((-1.20 - z) / (-1.20 - EXIT), 0, 1); return .092 + (Y1 - .092) * (t ** 1.65 * (1.18 - .18 * t))


def tunnels(s):
    Z = np.linspace(-1.20, EXIT, S.pick(6, 14, 48)); X = np.linspace(-HALF, HALF, S.pick(5, 13, 45)); keel = lambda x: float(ease((.085 - abs(x)) / .045)); G = np.array([[(x, ramp(z) - .55 * (ramp(z) - .092) * keel(x), z) for x in X] for z in Z])
    turn_out(grid(G, 'carbon', CARB, name='diffuser', smooth=50), (0, 1.0, -1.7)); q = np.array(G); lid = q[-1]
    # its rear edge: a rolled lip that stands out behind the body
    e = [[(x, ramp(EXIT) - .55 * (ramp(EXIT) - .092) * keel(x) + a, EXIT + b) for x in X] for a, b in ((0, 0), (.0015, -.0040), (.0060, -.0055), (.0150, -.0050), (.0175, -.0030), (.0175, .0100), (.004, .060))]; turn_out(grid(np.array(e), 'gloss', DARK, name='diffuser', smooth=60), (0, .36, -1.9))
    out = [(-1.30, .088), (EXIT + .02, .105), (EXIT - .012, .150), (EXIT - .020, Y1 + .018)] + [(z, float(ramp(z)) + .004) for z in np.linspace(EXIT, -1.30, 14)]
    for x, h, th in ((HALF, 0, .0065), (.425, 1, .0050), (.225, 1, .0050)):
        o = out if not h else [(-1.62, float(ramp(-1.62)) - .004), (-1.80, .128), (EXIT + .10, .130), (EXIT + .015, .165), (EXIT - .008, Y1 - .02), (EXIT - .008, Y1 + .004)] + [(z, float(ramp(z)) + .004) for z in np.linspace(EXIT, -1.62, 12)]
        for sg in (1, -1): endplate(sg * x, o, [.004, .05, .05, .010] + [.002] * 40 if not h else [.02, .10, .06, .03, .01, .002] + [.002] * 40, th, 'carbon' if not h else 'gloss', CARB if not h else 0x15171b)
    if S.LEVEL:  # stays from the diffuser's edge up into the body
        for x in (.300, .520):
            for sg in (1, -1): a, b = Vector((sg * x, Y1 + .016, EXIT + .004)), Vector((sg * (x - .02), .455, -2.215)); tube([a[:], b[:]], .0045, 'metal', 0x8d939c, n=S.pick(4, 7, 16), name='stays'); lathe([(.0090, -.007), (.0090, .007)], S.pick(5, 9, 20), 'gloss', 0x15161a, frame(a, (0, 0, 1), b - a), name='stays')


# ---------------------------------------------------------------- the wing

def wing(s):
    w = Wing(.982, .305, 1.066, -2.085, tilt=.115, thick=.115, camber=.075, te=.006, bow=.0, sweep=.0, taper=1.0, slot='carbon', col=CARB); f = Wing(.980, .108, 1.121, -2.362, tilt=.62, thick=.115, camber=.085, te=.005, slot='gloss', col=0x101114, name='wing flap', gurney=.010)
    o = [(-2.060, 1.112), (-2.050, 1.040), (-2.110, .905), (-2.200, .868), (-2.400, .872), (-2.468, .930), (-2.478, 1.180), (-2.440, 1.214), (-2.300, 1.176), (-2.130, 1.134)]
    for sg in (1, -1):
        endplate(sg * .9850, o, [.02, .05, .06, .06, .05, .06, .022, .018, .3, .3], .0065, 'carbon', CARB, [(-2.115, 1.075), (-2.250, 1.105), (-2.360, 1.130), (-2.430, 1.170)])
        # a painted corner with the car's class on it, a vertical strip of light in the rear edge
        M = frame((sg * .9886, 0, 0), (0, 0, -sg), (0, 1, 0)); g = -sg; plate(ccw(rounded([(-2.120 * g, .925), (-2.205 * g, .882), (-2.392 * g, .886), (-2.440 * g, .934), (-2.446 * g, 1.020)], .02, S.pick(1, 2, 5))), .0006, 'paint', 0xffffff, M, name='endplates')
        word('LM', .078, .0006, 'gloss', DARK, shift(M, -2.300 * g, .925, .0008), bold=.02, shear=.16, name='letters')
        brakelight([(sg * .985, y, -2.4745) for y in np.linspace(.965, 1.165, S.pick(2, 5, 13))], .0062, 26)
    struts(s, w, (.300,), -1.800, -1.985, .10, .52, .0120, .06, 'carbon', CARB, style='swan')
    X = np.linspace(-.24, .24, S.pick(3, 9, 41)); brakelight([w.rear(x) + [0, .0004, -.0006] for x in X], .0056, 46)
    if S.LEVEL:
        for x in (-.62, 0, .62):
            a, c = w.top(x, .84), f.low(x, .25); d = f.low(x, .75); e = w.top(x, .985); plate(ccw([(-a[2], a[1] - .002), (-e[2], e[1] - .002), (-d[2], d[1] + .002), (-c[2], c[1] + .002)]), .0042, 'gloss', 0x101114, frame((x - .0021, 0, 0), (0, 0, -1), (0, 1, 0)), r=S.pick(0, .0004, .0010), seg=1, name='wing flap')


def lipstrip(s):
    """A low carbon strip along the edge of the deck."""
    from cars.vela.forms import FLANKF
    G = FLANKF.G[-1][:6]; P_ = spline(G, S.pick(3, 6, 16)); P_ = np.concatenate([P_[::-1] * [-1, 1, 1], P_[1:]]); P_ = P_ + [0, -.003, .006]
    sweep(P_, [(-.0028, -.004), (.0028, -.004), (.0022, .0165), (.0008, .0180), (-.0012, .0175), (-.0022, .0160)], 'carbon', CARB, up=(0, 1, -.25), name='gurney', smooth=40)


def build(s, c):
    T = back(s); rolledcut(s, T, void_shape(T)); lamps(s); lower_outlets(s)


def middle(s, c):
    middle_(s); tunnels(s); wing(s); lipstrip(s)
