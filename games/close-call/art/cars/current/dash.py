"""The Current GT's dashboard and steering wheel: a thin shelf that floats from door to door.

On top soft leather the colour of stone; under it one dark line in which every vent hides; then a face of upright slats of pale oak, with a line of blue light
along its foot. Below that cream leather swings back towards the bulkhead and leaves the footwells open. A slim curved pane of glass stands on the shelf in
front of the driver, one tall screen floats in the middle. The wheel is squared, with two broad spokes.
Tools: art/kit/dash.py. The numbers in GAME are where the live pictures hang (notes/pipeline.md)."""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import dash as K
from kit.dash import q, on, at, board, rect

EX, EY, EZ = S.EYE; XI = S.XIN
STONE, CREAM, SAND, SLATE = 0x867a6c, 0xd8cbb8, 0xb6a78f, 0x37393d       # the shelf; the leather below; its darker sister; hard parts and the wheel's ends
OAK, THREAD, ALU, BLUE, PIANO = 0xb08d66, 0x69aaff, 0xaab0b9, 0x69aaff, 0x0b0b0e

D = board((EX, .9760, .4550), 0, .27); DW = .2260; DH = DW * 232 / 512                             # the instruments
C = board((.0060, .8020, .4500), -.11, .32); CW, MH, HH = .2200, .1880, .1040                       # the tall screen: a map above, the climate below, on one glass
MAP, AIR = at(C, 0, .0545, 0), at(C, 0, -.0955, 0)
RIM = K.Rim(r=.168, tube=.0170, sq=3.1, flat=.81, thumb=.5)
GAME = dict(dials=K.glass(D, DW, DH), screens=[K.glass(MAP, CW, MH, show='map'), K.glass(AIR, CW, HH, show='hvac')], rim=RIM.game(), light=1.15)

FOOT_X = [0, .188, .376, .526, .639, .699, .752]                      # the foot of the windscreen, from the body's own glass
FOOT_Z, FOOT_Y = pchip(FOOT_X, [1.267, 1.255, 1.215, 1.163, 1.119, 1.091, 1.067]), pchip(FOOT_X, [.887, .887, .890, .896, .900, .904, .903])


def ends(x, frm): return float(ease((abs(x) / XI - frm) / (1 - frm)))
def nose(x): return .5280 - .070 * ends(x, .40) ** 1.2                 # where the shelf's front edge runs: it comes round to the people at both ends
def crest(x): return .9180 + .0120 * ends(x, .60)                      # and how high it lies


LIP, VENT, SLAT0, SLAT1 = -.0240, -.0308, -.0385, -.1130               # what lies under the crest: the shelf's lip, the middle of the vent, the slats' top and foot


def line(X, dy, dz): return np.array([(x, crest(x) + dy, nose(x) + dz) for x in X])


def shelf():
    """The top: leather over a thin wing with a double seam in blue, slots along the glass, a punched speaker."""
    fy, fz = (lambda x: float(FOOT_Y(abs(x)))), (lambda x: float(FOOT_Z(abs(x))))
    sec = lambda x: [(fy(x) - .0046, fz(x) + .0040), (crest(x) - .0040, nose(x) + .240, .16), (crest(x), nose(x) + .018, .018), (crest(x) - .0080, nose(x), .0080), (crest(x) + LIP + .0020, nose(x) + .0050, .0045), (crest(x) + LIP, nose(x) + .044)]
    s, _, _ = K.across(sec, seg=q(1, 3, 6), arc=q(2, 4, 8)); K.defroster(s, -.56, .56, lambda x: fz(x) - .098, .020); [K.demister(s, sg * .735, .820, .070, .040) for sg in (1, -1)]
    if S.LEVEL:
        P, N = s.trace([(x, crest(x), nose(x) + .040) for x in np.linspace(XI * .985, -XI * .985, 90)], q(10, 70, 240)); K.seam(P + N * .0002, N, rows=2, w=.0052, col=THREAD)
        K.speaker(s, rounded([(-.115, .860), (.115, .860), (.095, .945), (-.095, .945)], .018, q(1, 3, 6)), mesh=0x6d6358)
        lathe([(.0060, -.001), (.0056, .0016), (0, .0024)], q(8, 14, 28), 'gloss', 0x0c0d10, s.board((0, .95, .99), (-1, 0, 0)), name='sun sensor')
    s.part('leather', STONE, name='shelf', smooth=60)


def slats():
    """The face: slats of oak standing upright on a dark ground, each a little different, and between two bright lines."""
    X = np.linspace(XI * .985, -XI * .985, 61)
    K.bandvent(line(X, VENT, .0110), (0, 1, 0), .0095, slats=1, deep=.030, dividers=(.19, .37, .63, .81), frame_=('metal', ALU), blade=0x23252b, tabs=(.10, .28, .72, .90))
    face_ = lambda x, v: (crest(x) + SLAT0 + (SLAT1 - SLAT0) * v, nose(x) + .0040 + .0030 * v + .0150 * v ** 3)      # leans back a little, and more towards its foot
    sec = lambda x: [(crest(x) + SLAT0 + .0040, nose(x) + .040), *[(y, z + .0062, 0) for y, z in (face_(x, v) for v in (0, .35, .65, .85, 1))], (crest(x) + SLAT1 - .003, nose(x) + .060)]
    b, _, _ = K.across(sec, seg=q(1, 1, 2), arc=1); b.part('soft', 0x3b2d22, name='slat ground', smooth=40)
    pitch = q(.0250, .0125, .0125); n = int(2 * XI * .982 / pitch); w = pitch * .60; rng = np.random.default_rng(7); base = lin(OAK); vs = np.linspace(0, 1, q(3, 4, 15)); V, F, Q = [], [], []
    prof = [(-w / 2, .0064), (-w / 2, .0010), (-w * .36, 0), (w * .36, 0), (w / 2, .0010), (w / 2, .0064)] if S.LEVEL < 2 else [(-w / 2, .0064), (-w / 2, .0014), (-w * .46, .0005), (-w * .38, 0), (-w * .13, -.0001), (w * .13, -.0001), (w * .38, 0), (w * .46, .0005), (w / 2, .0014), (w / 2, .0064)]
    if not S.LEVEL: prof = [(-w / 2, .0060), (-w / 2, 0), (w / 2, 0), (w / 2, .0060)]
    m = len(prof)
    for i in range(n):
        x0 = (i - (n - 1) / 2) * pitch; tone = base * (1 + rng.uniform(-.15, .13)) * np.array([1, 1 + rng.uniform(-.03, .02), 1 + rng.uniform(-.07, .04)]); ph, k = rng.uniform(0, 6), len(V)
        for v in vs:
            for j, (dx, d) in enumerate(prof): y, z = face_(x0 + dx, v); V.append((x0 + dx, y, z + d)); Q.append(tone * ((.90 + .11 * math.sin(v * 9 + ph + dx * 900) + .05 * math.sin(v * 31 + ph * 3 + dx * 2100)) if d < .002 else .55))
        F += [(k + a * m + j, k + a * m + j + 1, k + (a + 1) * m + j + 1, k + (a + 1) * m + j) for a in range(len(vs) - 1) for j in range(m - 1)]
        F += [tuple(range(k, k + m))[::-1], tuple(range(k + (len(vs) - 1) * m, k + len(vs) * m))]
    K.towards(Part(np.array(V), F, 'soft', np.clip(np.array(Q), 0, 1), name='slats of oak', smooth=35), (EX, 1.0, -1.5))
    bright = [(-.0014, -.002), (.0014, -.002), (.0016, .0006), (.0007, .0016), (-.0007, .0016), (-.0016, .0006)]
    for dy, dz in ((SLAT0 + .0014, .0020), (SLAT1 - .0020, .0180)): sweep(K.even(line(X, dy, dz), q(9, 31, 91)), bright, 'metal', ALU, up=(0, .2, -1), name='bright line', smooth=40)
    K.ambient(line(X, SLAT1 - .0054, .0225), BLUE, r=.0019)
    if S.LEVEL:                                                       # a small plate let into the slats in front of the passenger
        B = board((-.5650, crest(.565) + (SLAT0 + SLAT1) / 2 + .004, nose(.565) + .0010), .11, .10); plate(rect(.0940, .0230, .0030, q(1, 2, 5)), .0040, 'metal', 0x878d96, at(B, 0, 0, -.0020), r=.0008, seg=q(1, 1, 3), name='name plate'); K.legend('CURRENT', .0110, at(B, 0, 0, .0022), 0, 0, 0x1b1e24, 'trim', space=1.35, fat=.012)


def lower():
    """Cream leather under the light: a soft roll that swings back and leaves the footwells open; the glovebox hides in it."""
    y, z = (lambda x, d: crest(x) + d), nose
    sec = lambda x: [(y(x, SLAT1 - .0060), z(x) + .046), (y(x, SLAT1 - .0075), z(x) + .0220, .0050), (y(x, -.1500), z(x) + .0140, .020), (y(x, -.2050), z(x) + .0300, .050), (y(x, -.2750), z(x) + .0900, .050), (y(x, -.3150), z(x) + .1700, .04), (y(x, -.3300), z(x) + .300), (y(x, -.3250), z(x) + .500)]
    s, _, _ = K.across(sec, seg=q(1, 3, 6), arc=q(2, 4, 8))
    if S.LEVEL:
        P, N = s.trace([(x, y(x, -.1330), z(x)) for x in np.linspace(XI * .985, -XI * .985, 80)], q(10, 60, 200)); K.seam(P + N * .0002, N, rows=1, side=-1, w=.0040, col=0x8f8069)
    v = View((0, 0, 1), (0, 1, 0)); v.u = Vector((-1, 0, 0)); K.lid(s, rounded([(.235, .7780), (.715, .7850), (.700, .6780), (.245, .6700)], [.008, .008, .022, .022], q(1, 4, 8)), v, 'leather', CREAM, name='glovebox')
    M = s.board((-.470, .7640, .53)); plate(rect(.0620, .0060, .0030), .0034, 'metal', ALU, at(M, 0, 0, -.0010), r=.0010, seg=q(1, 1, 3), name='latch')
    if S.LEVEL: B = s.board((.690, .745, .50)); K.keys(at(B, 0, 0, -.0006), ['eject', 'rear'], .0230, .0180, high=.0030, col=SLATE, lamps=None, size=.0095)
    s.part('leather', CREAM, name='lower', smooth=60)


def cluster():
    """The instruments: a pane of black glass no thicker than a finger, level in the middle, its ends drawn round the driver, on a foot of brushed metal."""
    half, H, r, t = .1960, .1240, .0240, .0095; flat, R = .1180, .150
    def bend(u):                                                      # where the pane runs at u: x, how far it comes out, and its lean
        a = max(0.0, abs(u) - flat) / R; return math.copysign(min(abs(u), flat) + R * math.sin(a), u), R * (1 - math.cos(a)), math.copysign(a, u)
    def place(u, v=0.0, d=0.0): x, z, a = bend(u); return D @ Matrix.Translation((x, v, z)) @ Matrix.Rotation(-a, 4, 'Y') @ Matrix.Translation((0, 0, d - .0014))
    us = np.unique(np.concatenate([np.linspace(-flat, flat, q(2, 5, 13)), [sg * (half - r * (1 - math.sin(a))) for sg in (1, -1) for a in np.linspace(0, PI / 2, q(3, 6, 12))], [sg * u for sg in (1, -1) for u in np.linspace(flat, half - r, q(3, 7, 16))]]).round(5)); rows = []
    for u in us:
        e = max(0.0, r - (half - abs(u))); h = H / 2 - r + math.sqrt(max(0, r * r - e * e)); f = .0016
        rows.append(np.array([(place(u) @ Vector((0, v, d)))[:] for v, d in ((-h + f, 0), (h - f, 0), (h - f * .3, -f * .3), (h, -f), (h, -t + f), (h - f, -t), (-h + f, -t), (-h, -t + f), (-h, -f), (-h + f * .3, -f * .3))]))
    G = np.array(rows); grid(G, 'gloss', PIANO, wrap=True, name='cluster', smooth=40); m = G.shape[1]; Part(np.concatenate([G[0], G[-1]]), [tuple(range(m)), tuple(range(m, 2 * m))[::-1]], 'gloss', PIANO, name='cluster')
    edge = [(place(u) @ Vector((0, 0, -t * .5)))[:] for u in us]; top = lambda sg: [G[i][3 if sg > 0 else 8] for i in range(len(us))]; loop = np.array([*top(1), *top(-1)[::-1]]); loop = loop + (np.array(D.to_3x3().col[2]) * -.0030)
    sweep(loop, circle(.0011, q(3, 4, 7)), 'metal', ALU, closed=True, up=K.up_of(D), name='cluster', smooth=50)
    # -- what always shines on the ends: lamps on the left, how the energy flows on the right
    if S.LEVEL:
        A = lambda u, v: place(u, v, .0006)
        for i, (k, c) in enumerate((('side', 0x58e08a), ('low', 0x9fc4ff), ('fog', 0x4b525d), ('belt', 0x4b525d))): K.icon(k, .0115, A(-.1560, .0330 - i * .0220), 0, 0, c)
        for i in range(9): K.bar(A(.1560, -.0330 + i * .0083), 0, 0, .0150 - .0008 * abs(i - 4), .0034, BLUE if 2 < i < 7 else 0x2c3542)
    # -- the foot
    P = [tuple(on(D, [(0, v, d)])[0]) for v, d in ((-.030, -.012), (-.062, -.016), (-.085, -.030))]; sweep(spline(P, q(1, 3, 6)), rounded([(-.055, -.0045), (.055, -.0045), (.055, .0045), (-.055, .0045)], .004, q(1, 2, 4)), 'metal', 0x6b7079, up=K.up_of(D), name='cluster foot', smooth=40)
    K.column(SLATE, ('light', 'drive'), style='modern')


def tall():
    """The screen in the middle: a slab of glass on an arm, a bright edge round it, a rest for the hand and three real switches at its foot."""
    W, H, dy = .2380, .3140, -.0035; o = rect(W, H, .0120, q(2, 5, 9), y=dy); deep = .0120
    K.ringband(C, [(K.grow(o, -.0020), -deep), (o, -deep + .0030), (o, -.0012), (K.grow(o, -.0006), .0005), (K.grow(o, -.0018), .0009)], 'gloss', 0x101115, name='screen'); plate(K.ccw(K.grow(o, -.0012)), .0010, 'gloss', PIANO, at(C, 0, 0, -.0026), r=0, name='screen'); plate(K.ccw(K.grow(o, -.0016)), .0010, 'trim', 0x1c1e23, at(C, 0, 0, -deep - .0004), name='screen')
    sweep(on(C, K.grow(o, .0004), -.0050), [(-.0012, -.0016), (.0012, -.0016), (.0012, .0014), (-.0012, .0018)], 'metal', ALU, closed=True, up=K.up_of(C), name='screen', smooth=40)
    # its arm: from the back of the slab into the shelf
    box((0, .0600, -deep - .0350), (.0900, .0700, .0700), 'trim', 0x24272d, r=.012, seg=q(1, 2, 4), M=C, name='screen arm')
    F = at(C, 0, dy - H / 2 - .0165, -.0050) @ Matrix.Rotation(-.30, 4, 'X'); plate(rect(W - .010, .0270, .0070, q(1, 3, 6)), .0085, 'metal', 0x858b95, at(F, 0, 0, -.0060), r=.0018, seg=q(1, 2, 4), name='bar')
    K.keys(at(F, -.0640, 0, .0024), ['hazard', 'defrost', 'rear'], .0260, .0170, .0020, high=.0022, col=0x202329, lamps=None, size=.0092, ink=0xe9ecf2); ridged_roller(at(F, .0560, 0, .0024))
    if S.LEVEL: K.icon('mute', .0085, at(F, .0215, 0, .0028), 0, 0, 0x20232a, 'trim'); K.icon('voice', .0085, at(F, .0900, 0, .0028), 0, 0, 0x20232a, 'trim')


def ridged_roller(M):
    """A knurled roller lying in a slot: the volume."""
    plate(rect(.0420, .0150, .0070, q(1, 3, 6)), .0014, 'gloss', 0x0c0d10, at(M, 0, 0, -.0006), name='roller'); n = q(8, 18, 40); L = np.linspace(-.0165, .0165, q(2, 9, 34)); R = Matrix.Rotation(PI / 2, 4, 'Y')
    rows = [(.0045, L[0] - .0006)] + [(.0060 - (.0006 if i % 2 else 0), z) for i, z in enumerate(L)] + [(.0045, L[-1] + .0006)]; lathe([(0, rows[0][1])] + rows + [(0, rows[-1][1])], n, 'metal', 0xb9bec7, at(M, 0, 0, .0008) @ R, name='roller', smooth=25)


def cabin():
    """Everything in front of you that stays still."""
    shelf(); slats(); lower(); cluster(); tall(); K.facing([GAME['dials']] + GAME['screens'])


# ------------------------------------------------------------------------------------------------ steering wheel

def wheel():
    """Squared, in cream leather with darker ends; two broad spokes in brushed metal, a slim cushion, two rollers, a thread of light under it."""
    RIM.cover([(0, 42, 'leather', SLATE), (42, 132, 'punched', CREAM), (132, 180, 'leather', SLATE)], stitch=THREAD)
    K.arm([(.040, .0060, -.0140, .0150), (.085, .0060, -.0040, .0125), (.128, .0040, .0000, .0120), (.163, .0020, .0010, .0170)], 'metal', 0x8b919b, shine=0xd0d4da)
    K.arm([(.040, -.0230, -.0150, .0090), (.085, -.0260, -.0060, .0065), (.128, -.0270, -.0020, .0060), (.160, -.0290, .0000, .0100)], 'metal', 0x6e747e)
    for sg in (-1, 1):
        o = rounded(K.ccw([(sg * x, y) for x, y in ((.0660, .0200), (.1240, .0170), (.1330, .0040), (.1230, -.0110), (.0660, -.0130))]), [.004, .007, .007, .007, .004], q(1, 3, 6)); M = Matrix.Translation((0, 0, .0020)); plate(o, .0050, 'gloss', 0x101216, M, r=.0014, seg=q(1, 2, 4), name='pod')
        F = at(M, sg * .0940, .0030, .0052); wheel_roller(F); [K.icon(k, .0080, at(M, sg * x, .0025, .0053), 0, 0, 0xdfe6ef) for x, k in ((.0750, 'back' if sg < 0 else 'mute'), (.1140, 'phone' if sg < 0 else 'cruise'))]
    o = K.mirrored([(0, .0320), (.0480, .0330), (.0640, .0230), (.0660, .0040), (.0600, -.0240), (.0420, -.0360), (0, -.0380)]); o = rounded(K.ccw(o), [.012 if abs(x) > 1e-6 else .02 for x, y in K.ccw(o)], q(2, 5, 10)); F = K.hubpad(o, .0180, 0, .0080, .0040, SLATE, stitch=THREAD)
    bolt_mark(at(F, 0, -.001, .0002), .0175)
    P = [(x, -.0445 + .0060 * (x / .060) ** 2, .0040) for x in np.linspace(-.0600, .0600, q(5, 15, 41))]; K.ambient(P, BLUE, r=.0012); lathe([(.044, -.046), (.050, -.040), (.052, -.022), (.040, -.018)], q(16, 32, 72), 'trim', 0x15181c, name='boss')


def wheel_roller(M):
    n = q(10, 20, 48); lathe([(.0105, -.0004), (.0105, .0010), (.0096, .0016)], n, 'metal', 0x8b919b, M, name='roller'); Z = np.linspace(-.0052, .0052, q(3, 7, 15)); lathe([(0, Z[0])] + [(.0072 - (.0005 if i % 2 else 0), z) for i, z in enumerate(Z)] + [(0, Z[-1])], n, 'metal', 0xb9bec7, at(M, 0, 0, -.0022) @ Matrix.Rotation(PI / 2, 4, 'Y'), name='roller', smooth=25)


def bolt_mark(M, h):
    """The maker's mark: a bolt in a ring, as on nose and wheels."""
    lathe([(h * .98, 0), (h * .98, .0009), (h * .90, .0014), (h * .82, .0009), (h * .82, 0)], q(16, 32, 72), 'metal', 0xc3c8d0, M, name='mark'); Z = [(.10, .62), (-.34, -.08), (-.04, -.08), (-.12, -.62), (.34, .10), (.04, .10)]
    plate(K.ccw([(x * h, y * h) for x, y in Z]), .0012, 'metal', 0xc3c8d0, M, r=0, name='mark')


def paddle(sg): K.paddle(sg, h=.060, col=0x8b919b, inlay=None)
