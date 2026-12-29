"""The Zuffen GT2 RS's face: round lamps with two stacked projectors, a slot under the lid, a tall framed intake in each corner with a bar of light across its top,
a wide low mouth between them, and a black splitter. Shapes are drawn on the nose laid flat: u along the skin, v height."""
from kit.parts import *

GAME = dict(lens=0x39424c)
FRAME, BLACK = 0x0e0f12, 0x15161a

MOUTH = Shape([(-.318, .1950), (.318, .1950), (.300, .3420), (-.300, .3420)], [.018, .018, .024, .024])


def face(s): return nose(s, .115, .60)
def corner(T): return Shape(T.xy([(.412, .2080), (.735, .2320), (.762, .4180), (.700, .4700), (.420, .4580)]), [.034, .040, .046, .046, .034])


def top(s): return hood(s, 1.80, 2.12, .60)


def slotshape(s, left=False):
    """The slot before the lid's front edge, parallel to it, its ends turning up round the lid's corners: drawn from above, along the net's own rows (seen from in front the skin there lies almost edge-on)."""
    J = np.linspace(0, 1.66, S.pick(7, 14, 34)); at = lambda row, up: [(s.net.at(row + up * (j / 1.66) ** 2.4, j).x, s.net.at(row + up * (j / 1.66) ** 2.4, j).z) for j in J]; a, b = at(.92, .22), at(.60, .40); half = a + b[::-1]
    if left: return ccw([(-.04, a[0][1])] + half + [(-.04, b[0][1])])                 # the left half, a little over the centre line
    return Shape(half + [(-x, z) for x, z in b[1:]] + [(-x, z) for x, z in a[1:]][::-1], smooth=True)


def slot(s): opening(s, top(s), slotshape(s, True), depth=.030, slot='gloss', col=JET, facing=.02); rolledcut(s, face(s), MOUTH)


def intakes(s):
    """The corner intakes: a black frame that stands a little proud, the light bar under its upper edge, expanded mesh, the cooler behind."""
    T = face(s); C = corner(T); opening(s, T, C, depth=.030, slot='gloss', col=JET)
    surround(T, C, [(-.0120, -.0010), (-.0105, .0050), (-.0040, .0075), (.0060, .0060), (.0130, -.0040), (.0160, -.0300)], 'gloss', FRAME, name='intake frame'); hole = Shape(C.ring(.0160), smooth=True)
    a, b = T.u(.445), T.u(.690); lightline(T, [(a, .4360), (b, .4440)], w=.0085, d=-.0120, h=.0045, wide=.0090, taper=[.7, 1, 1, 1, .7]); indicator(T, [(a, .4230), (b, .4310)], w=.0050, d=-.0130, h=.0022, pitch=.0100)
    if S.LEVEL: honey(T, hole, *S.pick((.0270, .0135), (.0270, .0135), (.0205, .0126)), -.0300, .008, .0014, 'diamond', 0x1b1d22, lift=0, close=.001)
    slats(T, hole, (T.u(.585),), .0060, .030, -.0240, BLADE, axis='v', col=BLACK); duct(T, hole, -.044, -.150, .010)


def mouth(s):
    T = face(s); hole = rolled(T, MOUTH, roll=(.006, .007, .008), sink=.012, throat=.030, taper=.003, slot='gloss', col=FRAME, rim=.004, deep=.030); duct(top(s), slotshape(s), -.014, -.045, .002)
    if S.LEVEL: honey(T, hole, *S.pick((.0270, .0135), (.0270, .0135), (.0205, .0126)), -.0340, .008, .0014, 'diamond', 0x1b1d22, lift=0, close=.001)
    slats(T, hole, (0,), .0060, .030, -.0300, BLADE, axis='v', col=BLACK); duct(T, hole, -.050, -.200, .010)


LC, LR = (.662, .672, 1.775), (.1150, .1260)                # the round lamp: its middle, and its half sizes across and along the wing


def lampboard(s):
    look = Vector((.10, .36, .93)).normalized(); U = Vector((0, 1, 0)).cross(look).normalized(); V = look.cross(U).normalized(); u, v = Vector(LC).dot(U), Vector(LC).dot(V)
    return Cast(s, tuple(-look), tuple(U), tuple(V), u - .20, u + .20, v - .22, v + .22), u, v


def lamps(s):
    T, u, v = lampboard(s); r = Shape([(u + LR[0] * math.cos(a), v + LR[1] * math.sin(a)) for a in np.linspace(0, TAU, S.pick(20, 40, 112), endpoint=False)], smooth=True)
    lampbox(s, T, r, deep=.085, wall=0x0b0c0f, cover=0x4a545f); units = [(u - .004, v + .054, .041), (u + .004, v - .046, .043)]
    ms = [(a, b, q, seat(s, T, a, b, q, .012, aim=(.14, .46, 1))) for a, b, q in units]; mask(T, r, -.040, ms, slot='trim', col=0x141517, inset=.012, sunk=-.012, follow=.9, name='lamp housing'); surround(T, r, [(-.0012, .0004), (0, .0026), (.0030, .0034), (.0085, .0030), (.0105, .0010)], 'gloss', JET, name='lamp rim')
    for a, b, q, M in ms: projector(M, q, deep=.050, halo=None, ratio=.66, bezel=0x26282d, cone=0x2b2f37)
    ring = [(u + (LR[0] - .020) * math.cos(a), v + (LR[1] - .022) * math.sin(a)) for a in np.linspace(0, TAU, 73)]
    for i in range(4): lightline(T, ring[i * 18 + 3:i * 18 + 16], w=.0070, d=-.0230, h=.0045, wide=.0080)                # four short arcs, one in each quarter


def nozzle(s):
    """The washer's small black lid under each lamp, towards the middle."""
    T = face(s); slab(T, Shape([(.496, .548), (.524, .546), (.527, .562), (.499, .565)], .005), -.003, .0065, 'gloss', JET, r=.003, name='washer')


def chin(s):
    T = face(s); splitter(s, T, .1300, out=.058, corner=.040, rise=.012, rise_at=(.70, 1.0), back=.16, at=.150, thick=.0120, slot='trim', col=BLACK, rim=FRAME, screws=0)


def blades(s):
    """Before the front wheel a black upright blade with a slot of mesh; over it the clear side marker."""
    F = flank(s, 1.55, 1.86, .10, .62); B = Shape([(1.790, .135), (1.655, .135), (1.640, .436), (1.722, .430)], [.010, .008, .010, .016]); slab(F, B, -.004, .010, 'trim', BLACK, r=.004, name='blade')
    M = Shape([(1.735, .185), (1.690, .185), (1.678, .395), (1.706, .392)], .006); panel(F, M, .0106, 'gloss', 0x050608, name='blade')
    if S.LEVEL == 2: honey(F, M, .0120, .0070, .0124, .003, .0009, 'diamond', 0x1b1d22, lift=0, close=.0005)
    slab(F, Shape([(1.700, .550), (1.655, .540), (1.570, .562), (1.576, .578), (1.692, .578)], .005), -.006, .0030, 'gloss', 0xc6ccd3, r=.002, name='marker')


def wings(s):
    """Three fins over a slot on top of each front wing: they let the air out of the wheel house."""
    W = hood(s, .98, 1.56, .93); louvres(s, W, Shape([(.716, 1.112), (.846, 1.092), (.852, 1.262), (.738, 1.322)], [.008, .010, .030, .012]), 4, axis='h', rise=.009, deep=.026, thick=.0060, lean=.046, slot='carbon', col=0xa39d95, frame_=dict(col=FRAME), dark=-.034)


def ducts(s):
    """On each side of the lid a recess that deepens towards a dark opening at its rear end."""
    H = hood(s, 1.20, 1.98, .66); f0, f1, r0, r1 = (.352, 1.722), (.392, 1.722), (.300, 1.472), (.452, 1.472); N = Shape([r1, f1, f0, r0], [.010, .008, .008, .010])
    opening(s, H, N, depth=.030, slot='carbon', col=0xffffff); k = .60; A, B_ = np.array([f0, f1]), np.array([r0, r1]); n = S.pick(3, 7, 15); rows = []
    for t in np.linspace(0, 1, S.pick(3, 6, 14)):                          # the ramp: carbon, level with the lid in front, 30 mm deep where the opening begins
        a, b = A + (B_ - A) * t * k; u = np.linspace(a[0] - .003, b[0] + .003, n); rows.append(H.at(u, np.full(n, a[1]), -.0010 - .0300 * t ** 1.3))
    turn_out(grid(np.array(rows), 'carbon', 0xffffff, name='duct ramp', smooth=50), (0, 1, 0)); duct(H, N, -.034, -.060, .004)
    surround(H, N, [(-.0050, .0004), (-.0042, .0016), (-.0004, .0018), (.0012, .0004), (.0014, -.0400)], 'carbon', 0xffffff, name='duct lip')


def shield(s):
    """The maker's badge: a plain shield with a Z."""
    T = hood(s, 1.55, 2.02, .30); M = T.frame(0, 1.880, .0006); o = Shape([(-.021, .026), (.021, .026), (.021, -.004), (0, -.029), (-.021, -.004)], [.003, .003, .010, .003, .010]); F = Flat(M)
    slab(F, o, -.002, .0022, 'metal', 0xc3c8d0, r=.001, name='badge'); slab(F, Shape(o.ring(.0026), smooth=True), .0020, .0027, 'gloss', 0x0c0d11, r=.0003, name='badge'); word('Z', .030, .0008, 'metal', 0xe3e6ea, shift(M, 0, -.0085, .0027), bold=.03, name='badge')


def build(s, c): slot(s); intakes(s); lamps(s); nozzle(s); chin(s); blades(s); wings(s); slit(s); ducts(s)
def slit(s):
    """The narrow finned slot that runs on from the wing's fins down behind the wheel arch."""
    F = flank(s, .78, 1.16, .44, .82); at = lambda r, a: (S.AXF - r * math.sin(a), S.WR + r * math.cos(a)); A = np.linspace(.40, 1.24, S.pick(6, 14, 34)); wide = lambda a: .0025 + .0340 * max(0, 1 - (a - .40) / .84) ** .62; O = Shape([at(.4100, a) for a in A] + [at(.4100 + wide(a), a) for a in A[::-1]], smooth=True)
    opening(s, F, O, depth=.018, slot='gloss', col=JET); duct(F, O, -.010, -.030, .001)
    if S.LEVEL:
        for a in np.linspace(.46, 1.14, 10): ribbon(F, [at(.4105, a), at(.4095 + wide(a), a + .045)], bar(.0030, .0090, .0006, -.0100), 'trim', BLACK, name='slit fins')


def script(s):
    """GT2 RS low on both doors, laid on the skin."""
    for sg in (1, -1):
        p = word('GT2 RS', .0680, .0010, 'gloss', 0x0b0c0e, Matrix(), bold=.012, space=1.12, shear=.16, name='letters'); out = []
        for x, y, d in np.array(p.V):  # it reads towards the tail on the left, towards the nose on the right; the skin is asked where the letter really stands
            z, h = .595 - sg * x, .300 + y; q = s.hit((3, h, z), (-1, 0, 0)); out.append((sg * ((q.x if q is not None else .90) + .0004 + d), h, z))
        p.V = np.array(out, float); turn_out(p, (0, .3, .6))


def lipscript(s):
    """The name again on the splitter, black on black, to be read from in front."""
    z = s.hit((0, .150, 4), (0, 0, -1)).z; word('GT2 RS', .0420, .0012, 'gloss', 0x4c4e54, frame((0, .1330, z + .0290), (1, 0, 0), (0, 0, -1)), bold=.012, space=1.14, shear=.16, name='letters')


def middle(s, c): mouth(s); shield(s); script(s); lipscript(s)
