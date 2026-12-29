"""The Barracuda 8's dashboard and steering wheel: a flat dash of the late sixties, black pad over red painted steel.

Two cream dials sit at the ends of deep chromed tunnels in a panel of engine-turned metal, under a stitched double hood. In the middle a
pod is turned to the driver: three small gauges, a chromed radio, a row of bat-handled switches. The passenger has an engine-turned
glovebox with the car's name. Tools: art/kit/dash.py. The numbers in GAME are where the live pictures hang (notes/pipeline.md).
"""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import dash as K
from kit.dash import q, on, at, board, rect, disc

EX, EY, EZ = S.EYE
PAD, RED, UNDER, INK_, CREAM, THREAD = 0x302e34, 0x8c1420, 0x2a2527, 0x15120f, 0xf5ecd7, 0xf1c491      # leather, painted steel, kneeboard, black, dials, thread
METAL, WOOD = 0x9aa1ab, 0x7a4322

# ---- where things are
D = board((EX, S.WHEEL[1] + .044, S.WHEEL[2] + .150), 0, .34)      # the instruments: x to the right, y up
DIAL_R, DIAL_X, RING = .0580, .0785, .0070                         # the big dials, and their chromed collars
PIC_H = DIAL_R / .45; PIC_W = PIC_H * 512 / 232                    # the 'retro' picture this belongs to: dials at -+.24 w, -.02 h
GEAR_V = .0385                                                     # the little window with the gear, between the dials
TOP, FACE, HIGH, LEAN, ROLL = S.WHEEL[1] + .006, S.WHEEL[2] + .192, .118, .06, .036
C = board((-.004, .826, .188), -.30, .16)                           # the pod in the middle
GAUGES = [(-.0730, .0600, 'oil'), (0, .0600, 'water'), (.0730, .0600, 'volt')]; GAUGE_R = .0285
RADIO, RADIO_SIZE = at(C, 0, -.0140, .0024), (.2020, .0560)
RIM = K.Rim(.190, .0145, 2.0, 0, grip=.05, thumb=0)


def _crop(cx, x, v, l, b, r, t):
    """A piece of the retro picture, hung so that what lies at cx (and at the dials' height) comes to lie at x, v."""
    return K.glass(at(D, x + ((l + r) / 2 - cx) * PIC_W, v + ((b + t) / 2 - .48) * PIC_H), (r - l) * PIC_W, (t - b) * PIC_H, crop=(l, b, r, t))


GAME = dict(
    dials=[_crop(.26, -DIAL_X, 0, .055, .025, .465, .935), _crop(.74, DIAL_X, 0, .535, .025, .945, .935), _crop(.5, 0, GEAR_V - .137 * PIC_H, .466, .538, .534, .696)],
    screens=[K.glass(at(C, u, v, .0040), GAUGE_R * 2, show=k) for u, v, k in GAUGES] + [K.radio_glass(RADIO, *RADIO_SIZE, style='classic')],
    rim=RIM.game(), light=2.0)

FOOT = [0, .181, .363, .508, .617, .675, .726]                      # the foot of the windscreen, from the body's own glass
FOOT_Z, FOOT_Y = pchip(FOOT, [.597, .589, .561, .521, .485, .465, .445]), pchip(FOOT, [.923, .921, .919, .919, .916, .915, .914])


_side = lambda x: float(ease((abs(x) - .22) / .26))               # 0 in the middle, 1 towards the doors: there the pad stands a little higher, over the edge of the hood


# ------------------------------------------------------------------------------------------------ engine-turned metal

def turned_(M, outline, holes=(), pitch=None, z=0.0, a0=.62, col=METAL, name='engine turning'):
    """A field of engine turning on a board: rows of round spots, each lying over the one before it, brushed in circles so that a light and
    a dark pair of wedges stand in every one. Flat: each spot is only the part of it that shows, with bent normals and shaded colours."""
    L = np.asarray(K.ccw(outline), float); pitch = pitch or q(.0220, .0140, .0125); r = pitch * .76; n = q(8, 16, 52); m_ = q(1, 1, 7); lo, hi = L.min(0), L.max(0); size = hi - lo
    nx, ny = max(1, round(size[0] / pitch)), max(1, round(size[1] / pitch)); px, py = size[0] / nx, size[1] / ny; H = [np.asarray(h, float) for h in holes]
    a = np.arange(n) * TAU / n + .01; U = np.stack([np.cos(a), np.sin(a)], 1); V, F, N, C = [], [], [], []; base = lin(col); X, Y, Z = [np.array(Matrix(M).to_3x3().col[i]) for i in range(3)]
    def first(c, Q):   # how far from c, in every direction, to the first crossing with a closed line
        P0, E = Q - c, np.roll(Q, -1, 0) - Q; den = U[:, None, 0] * E[None, :, 1] - U[:, None, 1] * E[None, :, 0]; den = np.where(abs(den) < 1e-12, 1e-12, den)
        t = (P0[None, :, 0] * E[None, :, 1] - P0[None, :, 1] * E[None, :, 0]) / den; s = (P0[None, :, 0] * U[:, None, 1] - P0[None, :, 1] * U[:, None, 0]) / den; return np.where((t > 0) & (s >= 0) & (s <= 1), t, 9).min(1)
    for j in range(ny):
        for i in range(nx):
            c = lo + ((i + .5) * px, (j + .5) * py)
            if not inside(L, c) or any(inside(h, c) for h in H): continue
            R = np.minimum(np.full(n, r), first(c, L))
            for h in H: R = np.minimum(R, first(c, h))
            for d in ((px, 0), (-px, -py), (0, -py), (px, -py)):     # the spots that were turned later lie over this one
                if not (0 <= i + round(d[0] / px) < nx and 0 <= j + round(d[1] / py) < ny): continue
                b = U @ np.array(d); k = b * b - (d[0] ** 2 + d[1] ** 2 - r * r); R = np.where((k > 0) & (b > 0), np.minimum(R, b - np.sqrt(np.maximum(k, 0))), R)
            m = len(V); w = np.cos(2 * (a - a0)); V.append((*c, z)); N.append(Z); C.append(base)
            for g in range(1, m_ + 1):                               # rings: close up one sees the circles the brush has left
                V += [(*(c + u * k * g / m_), z) for u, k in zip(U, R)]; N += [Z + (X * u[0] + Y * u[1]) * .055 for u in U]; C += [base * (1 + .30 * w_) * (1 if m_ == 1 else 1.07 if g % 2 else .93) for w_ in w]; o = m + 1 + (g - 1) * n
                F += [(m, o + k, o + (k + 1) % n) for k in range(n)] if g == 1 else [f for k in range(n) for f in ((o - n + k, o + k, o + (k + 1) % n), (o - n + k, o + (k + 1) % n, o - n + (k + 1) % n))]
    if V: N = np.array(N); N /= np.linalg.norm(N, axis=1)[:, None]; return Part(on(M, np.array(V)[:, :2], z), F, 'metal', np.clip(np.array(C), 0, 1), N=N, name=name, smooth=180)


def sheetmetal(M, o, holes=(), t=.0022, edge=True, pitch=None):
    """A panel of engine-turned metal with a bright bead round it."""
    plate(K.ccw(o), t, 'metal', 0x7c838d, M, r=.0006, seg=q(1, 1, 2), holes=[K.ccw(h)[::-1] for h in holes], name='panel'); turned_(M, K.grow(K.ccw(o), -.0014), [K.grow(K.ccw(h), .0012) for h in holes], pitch, t + .00025)
    if edge: L = K.ccw(o); K.ringband(M, [(K.grow(L, .0024), -.0004), (K.grow(L, .0022), t + .0008), (K.grow(L, .0010), t + .0018), (K.grow(L, -.0006), t + .0012), (K.grow(L, -.0010), t)], 'metal', K.ALU, name='panel bead')
    return at(M, 0, 0, t)


# ------------------------------------------------------------------------------------------------ the dash

def body():
    """The pad with its roll along the edge, the painted steel under it from door to door, the kneeboard. Returns the board finder of the steel."""
    s, face = K.slab(TOP, FACE, high=HIGH, lean=LEAN, roll=ROLL, over=.036, knee=.026, crisp=.016, sweep_=.0, foot=(lambda x: FOOT_Z(abs(x)) + .003 - .022 * _side(x), lambda x: FOOT_Y(abs(x)) + .003 + .013 * _side(x)))
    for u in s.bm.verts:                                             # beyond its edge the pad drops away steeply: lying along the driver's line of sight it would fray into teeth
        k = u.co.z - (FOOT_Z(abs(u.co.x)) + .013 - .022 * _side(u.co.x))
        if k > 0: u.co.y -= min(.060, k * 3)
    for sg in (1, -1): K.bore(s, face(sg * .6440, .002), disc(.0385, q(12, 28, 60)))
    v = View(tuple(-K.up_of(face(0)))); v.o = Vector(face(0).translation); v.u, v.v = Vector((-1, 0, 0)), Vector(face(0).to_3x3().col[1]); X = S.XIN - .001
    steel = s.cut([(-X, -HIGH / 2 + .0015), (X, -HIGH / 2 + .0015), (X, HIGH / 2 - .0020), (-X, HIGH / 2 - .0020)], v, where=lambda c: abs((Matrix(face(0)).inverted() @ c).z) < .004); s.patch(steel, 'gloss', RED, name='steel')
    K.defroster(s, .12, .57, lambda x: FOOT_Z(abs(x)) - .066 - .012 * _side(x), .020); K.defroster(s, -.57, -.12, lambda x: FOOT_Z(abs(x)) - .066 - .012 * _side(x), .020)
    K.speaker(s, rounded([(-.085, .400), (.085, .400), (.085, .485), (-.085, .485)], .012, q(1, 4, 8)), mesh=0x2a2a2f)
    for d, n_ in ((.0, 2),):                                         # the seam along the roll
        P, N = s.trace([(x, TOP + .001, FACE - .018) for x in np.linspace(.715, -.715, 80)], q(12, 90, 300)); K.seam(P + N * .0002, N, rows=n_, col=THREAD, w=.0045)
    s.part('leather', PAD, name='pad', smooth=60)
    for y in (-HIGH / 2 + .0015, HIGH / 2 - .0020):                  # bright beads where steel and pad meet
        for a, b in ((S.XIN - .002, .56), (.205, -S.XIN + .002)): K.sweep([on(face(x), [(0, y, .0010)])[0] for x in (a, (a + b) / 2, b)], [(-.0016, -.002), (.0016, -.002), (.0014, .0010), (0, .0018), (-.0014, .0010)], 'metal', K.ALU, up=K.up_of(face(0)), name='bead')
    return face


def ball(M, r=.037):
    """An eyeball vent of the time in a chromed ring."""
    n = q(18, 36, 90); lathe([(r + .0060, -.002), (r + .0062, .0030), (r + .0046, .0062), (r + .0020, .0068), (r - .0008, .0040), (r - .0010, -.010)], n, 'metal', K.ALU, M, name='vent'); T = K.tipped(at(M, 0, 0, -.016), .14); a = np.linspace(.28, 1.12, q(4, 8, 16))
    lathe([(math.cos(t) * r * 1.04, math.sin(t) * r * 1.04 - .004) for t in a[::1]] + [(r * .42, r * .84)], n, 'gloss', 0x1d1b1e, T, name='vent'); lathe([(r * .47, r * .905), (r * .45, r * .955), (r * .40, r * .945), (r * .39, r * .40), (0, r * .38)], n, 'metal', 0x7d848e, T, name='vent')
    for y in (-.45, 0, .45): box((0, y * r * .40, r * .80), (r * .78 * math.sqrt(1 - (y * .9) ** 2), .0013, .010), 'trim', 0x26262b, r=.0003, seg=1, M=T, name='vent')


def dials():
    """The engine-turned panel with the two tunnels, the gear's window and four little lamps, and the double hood over it."""
    R = DIAL_R + RING; o = rounded([(-.1720, -.0740), (.1720, -.0740), (.1720, .0560), (-.1720, .0560)], [.022, .022, .040, .040], q(2, 5, 10)); win = rect(.0212, .0225, .0025, q(1, 3, 5), y=GEAR_V)
    n = q(20, 48, 120); holes = [disc(R - .0022, n, sg * DIAL_X, 0) for sg in (-1, 1)] + [win]; F = sheetmetal(D, o, holes, t=.0110, pitch=q(.0220, .0135, .0120))
    for sg in (-1, 1):                                               # the tunnels: a heavy chromed mouth, dark walls narrowing to the dial
        M = at(D, sg * DIAL_X); lathe([(R - .0030, .0100), (R + .0004, .0110), (R + .0010, .0180), (R + .0002, .0232), (R - .0022, .0252), (R - .0044, .0246), (R - .0054, .0222)], n, 'metal', 0xb4bac4, M, name='tunnel', smooth=55)
        lathe([(R - .0052, .0226), (DIAL_R + .0008, .0120), (DIAL_R + .0004, .0105)], n, 'trim', 0x121114, M, name='tunnel'); lathe([(DIAL_R + .0004, .0106), (DIAL_R - .0004, .0098), (DIAL_R + .0002, .0085)], n, 'metal', 0x7c838d, M, name='tunnel')
        lathe([(DIAL_R + .0004, .0088), (DIAL_R - .0002, .0004), (DIAL_R - .0004, -.0016)], n, 'trim', 0x0e0d10, M, name='tunnel'); lathe([(R - .001, -.0022), (0, -.0022)], q(12, 24, 48), 'trim', 0x07080a, M, name='tunnel')
    K.ringband(F, [(K.grow(win, .0030), -.0004), (K.grow(win, .0028), .0014), (K.grow(win, .0016), .0024), (K.grow(win, .0004), .0016), (K.grow(win, -.0004), -.0040), (K.grow(win, -.0004), -.0104)], 'metal', K.ALU, name='window')
    plate(K.grow(win, .0010), .0005, 'gloss', 0x050608, at(D, 0, 0, -.0026), name='window')
    for x, v, c in ((-.0095, -.0400, 0x1d5a34), (.0095, -.0400, 0x1d5a34), (-.0095, -.0580, 0x7a1016), (.0095, -.0580, 0x24508e)):   # jewels: two arrows, oil, high beam
        M = at(F, x, v, .0002); lathe([(.0058, 0), (.0056, .0016), (.0046, .0022), (.0040, .0014)], q(8, 16, 36), 'metal', K.ALU, M, name='jewel'); lathe([(.0041, .0010), (.0030, .0030), (.0016, .0038), (0, .0040)], q(6, 6, 12), 'gloss', c, M, smooth=20, name='jewel')
    for x in (-.158, .158): K.screw(at(F, x, -.0610, .0002), .0040, 'cross' if x < 0 else 'cross')
    K.hood(D, K.twin(.360, .1560, .0130, -.0880), thick=.018, front=.074, back=.19, slot='leather', col=PAD, r=.006, stitch=THREAD)
    u = rounded([(-.1780, -.1060), (.1780, -.1060), (.1780, -.0700), (-.1780, -.0700)], [.010, .010, .002, .002], q(1, 3, 6)); K.pillow(K.ccw(u), at(D, 0, 0, -.004), .026, 'leather', PAD, r=.010, dome=.001, deep=.07, name='hood foot')


def pod():
    """The box in the middle, turned to the driver: gauges, radio, switches."""
    s = K.stack(C, .246, .238, .214, deep=.13, r=.012, slot='gloss', col=RED, name='pod', foot=.012); s.part('gloss', RED, name='pod', smooth=60)
    o = rounded([(-.1130, .0215), (.1130, .0215), (.1130, .0985), (-.1130, .0985)], .010, q(1, 4, 8)); F = sheetmetal(at(C, 0, 0, -.0004), o, [disc(GAUGE_R + .0035, q(16, 36, 96), u, v) for u, v, _ in GAUGES], t=.0026)
    for u, v, k in GAUGES:
        M = at(C, u, v, .0040); lathe([(GAUGE_R + .0052, -.003), (GAUGE_R + .0056, .0030), (GAUGE_R + .0046, .0072), (GAUGE_R + .0026, .0086), (GAUGE_R + .0010, .0074), (GAUGE_R + .0002, .0004), (GAUGE_R - .0004, -.0014)], q(16, 36, 96), 'metal', 0xb4bac4, M, name='gauge', smooth=55)
        lathe([(GAUGE_R + .002, -.0020), (0, -.0020)], q(12, 24, 48), 'trim', 0x07080a, M, name='gauge')
    K.radio(RADIO, *RADIO_SIZE, 'classic', body=0x171416)
    o = rounded([(-.1130, -.0970), (.1130, -.0970), (.1130, -.0500), (-.1130, -.0500)], .008, q(1, 4, 8)); G = sheetmetal(at(C, 0, 0, -.0004), o, t=.0022)
    for i, (k, up) in enumerate((('lamp', True), ('wipe', False), ('fan', True), ('heat', False), ('fuel', True))): M = at(G, -.0880 + i * .0440, -.0650, .0004); lathe([(.0125, -.0006), (.0124, .0006), (.0118, .0010), (0, .0010)], q(12, 24, 48), 'gloss', 0x121013, M, name='switch'); K.toggle(at(M, 0, 0, .0009), up, 1.30); K.icon(k, .0085, at(M, 0, 0, .0002), .0205 if i < 4 else -.0205, .0030, INK_, 'trim') if S.LEVEL else None


def sides(face):
    """What else is on the steel: vents at the doors, the light knob, the engine-turned glovebox with the car's name, a chromed handle."""
    for sg in (1, -1): ball(face(sg * .6440, .002), .036)
    L = face(.5830, -.030) if False else at(face(.5660, .012), 0, 0, 0); lathe([(.0150, -.001), (.0148, .0012), (.0136, .0020), (.0100, .0020)], q(12, 24, 48), 'metal', K.ALU, at(face(.5790, -.040)), name='lights')
    K.knob(at(face(.5790, -.040), 0, 0, .0016), .0118, .020, 'skirt', INK_, collar=None); K.icon('lamp', .0100, face(.5790, -.040), 0, .0225, CREAM, 'trim')
    x0, x1 = -.150, -.590; w = x0 - x1; M = face((x0 + x1) / 2, .0010); o = rounded([(-w / 2, -.0480), (w / 2, -.0480), (w / 2, .0480), (-w / 2, .0480)], .009, q(1, 4, 8)); F = sheetmetal(at(M, 0, 0, -.0006), o, t=.0030)
    b = rounded([(-.1400, -.0300), (.1400, -.0300), (.1400, .0300), (-.1400, .0300)], .010, q(1, 4, 8)); B = at(F, -.036, 0, 0); plate(b, .0022, 'gloss', INK_, B, r=.0006, seg=q(1, 1, 2), name='name panel'); K.ringband(B, [(K.grow(b, .0016), -.0002), (K.grow(b, .0014), .0024), (K.grow(b, .0004), .0030), (K.grow(b, -.0008), .0022)], 'metal', K.ALU, name='name panel')
    K.nameplate(at(B, 0, .0040, .0023), 'Barracuda', .0400, col=0xc3c8d0, shear=.35, fat=.03); K.latch(at(F, w / 2 - .034, 0, .0002), 'push', col=0xb4bac4)
    if S.LEVEL: K.legend('SIX POINT FOUR LITRE', .0056, B, 0, -.0215, 0xc62a34, 'trim', space=1.5, fat=.02)
    if S.LEVEL: [K.screw(at(F, sg * (w / 2 - .0090), v, .0002), .0028, 'cross') for sg in (-1, 1) for v in (-.0390, .0390)]


def cabin():
    """Everything in front of you that stays still."""
    face = body(); dials(); pod(); sides(face); K.column(0x2b2528, ('light',), style='classic', key_side=1, tag=0x902938, stitch=THREAD, tip=K.ALU); K.facing(GAME['dials'] + GAME['screens'])


# ------------------------------------------------------------------------------------------------ steering wheel

def wheel():
    """A thin wooden rim with rivets on three drilled spokes, a deep chromed boss, the maker's sign on the horn button."""
    RIM.cover([(0, 180, 'wood', WOOD)], cuts=False); RIM.rivets(12)
    for d in (90, 180, 270): K.spoke(RIM, d, .048, .036, .82, .0030, 'metal', 0xaab0ba, holes=4, hole=.35, r0=.034, z0=-.030, z1=0)
    F = K.hornbutton(.031, -.004, K.ALU, ('gloss', 0x8e141b)); S.piece('front').sign(at(F, 0, 0, .0002), .030)
