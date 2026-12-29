"""The Atlas XR's dashboard and steering wheel: an open structure, bolted together where you can see it.

A beam runs from door to door, wrapped in burnt sienna leather above and below an open shelf, and ends at each door in a dark frame with a grab opening and four
bolts. It climbs over the driver's display. In front of the shelf floats a wide screen; under it a panel carries the stubby gear lever, two knobs with displays
and small keys. On the wheel, below the pad, sits the round-signed button for the sport setting: js/dials/atlas.js lights it.
Tools: art/kit/dash.py. The numbers in GAME are where the live pictures hang (notes/pipeline.md). What is where in the real car: car-notes/atlas-real.md."""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import dash as K
from kit.dash import q, on, at, board, rect, disc
from cars.atlas.front import sign

EX, EY, EZ = S.EYE; XI = S.XIN
SIENNA, EBONY, DECK_, BEAM, PLASTIC, PIANO = 0x7f5446, 0x42413f, 0x393837, 0x4d4b48, 0x2f2e2c, 0x0b0b0e       # (the greys are warm: the sky turns a neutral one navy)
THREAD, SATIN, STEEL, WHITE, AMBER = 0xa07a66, 0x94928e, 0x64625f, 0xdfe3ea, 0xffa21f

D = board((EX, 1.1830, .6140), 0, .30); DW = .2860; DH = DW * 304 / 800                             # the driver's display
SC = board((-.0150, 1.0450, .6260), 0, .16); SW = .2900; SH = SW * 432 / 768                       # the screen in the middle
CL = board((0, .8920, .5850), 0, .60)                                                             # the panel with the knobs
KNOBS = (.0140, .0930); KY, KR = -.0020, .0252                                                    # places and size of the two knobs on it
G = board((.0910, .9500, .5520), 0, -.12)                                                         # the grip of the gear lever
GL = at(G, 0, .0080, .0232)                                                                       # its glass
RIM = K.Rim(r=.187, tube=.0172, sq=2.0, flat=0, grip=.16, thumb=1.0)
GAME = dict(dials=K.glass(D, DW, DH), rim=RIM.game(), light=2.6,
            screens=[K.glass(SC, SW, SH, z=.0040, show='main')] + [K.glass(at(CL, x, KY, .0186), .0410, show=k, round=True) for x, k in zip(KNOBS, ('warm', 'warm2'))] + [K.glass(at(GL, 0, -.0070, .0006), .0240, .0480, show='gear')])

FOOT_Z = pchip([0, .204, .409, .573, .695, .761, .818], [1.139, 1.131, 1.115, 1.095, 1.075, 1.063, 1.051])     # the foot of the windscreen, from the body's own glass
FOOT_Y = pchip([0, .204, .409, .573, .695, .761, .818], [1.116, 1.116, 1.113, 1.117, 1.126, 1.131, 1.131])


def fz(x): return float(FOOT_Z(abs(x)))
def fy(x): return float(FOOT_Y(abs(x)))
def ends(x, frm): return float(ease((abs(x) / XI - frm) / (1 - frm)))
def nose(x): return .6700 - .0600 * ends(x, .50) ** 1.3                # the front of the beam: it comes round to the people at the doors


ROLL0, ROLL1 = 1.1030, 1.1450                                         # the upper roll: underside, top
RISE = .1380                                                          # how far it climbs over the driver's display
SHELF0 = 1.0020                                                       # floor of the shelf
END = .7300                                                           # where the rolls run into the frames at the doors


def climb(x):
    """0 .. 1: the flat-topped hump over the display, with soft corners."""
    t = (.288 - abs(x - EX)) / .138; k = .085; f = lambda v: k * math.log1p(math.exp(min(60, v / k))); return min(1.0, max(0.0, f(t) - f(t - 1)))


def deckline(z): return float(pchip([.700, .770, .900, 1.05, 1.139], [1.170, 1.172, 1.163, 1.138, 1.112])(z))


# ------------------------------------------------------------------------------------------------ bolts

def torx(M, r=.0085, cup=0x1b1c20, col=0x6a6f78):
    """An exposed bolt: a dished washer, a domed head and its six-lobed socket."""
    n = q(6, 12, 40); lathe([(r * 1.35, -.0004), (r * 1.32, .0010), (r * 1.15, .0012), (r * 1.02, -.0002)], n, 'trim', cup, M, name='bolt')
    if S.LEVEL < 2: lathe([(r, -.0002), (r * .80, .0018), (r * .42, .0022)], n, 'metal', col, M, name='bolt'); lathe([(r * .42, .0022), (0, .0010)], q(5, 6, 12), 'trim', 0x08090b, M, name='bolt'); return
    lathe([(r, -.0004), (r * .97, .0010), (r * .80, .0020), (r * .46, .0023)], n, 'metal', col, M, name='bolt'); lathe([(r * .46, .0023), (r * .42, .0002), (0, .0002)], 36, 'trim', 0x08090b, M, shape=lambda a: 1 + .15 * math.cos(6 * a), smooth=25, name='bolt')


# ------------------------------------------------------------------------------------------------ what lies under the windscreen

def deck():
    """The dark upper deck behind the beam, its speaker mesh, two ribs before the passenger."""
    sec = lambda x: [(fy(x) - .0046, fz(x) + .0040), (1.1590, fz(x) - .215, .10), (1.1720, nose(x) + .096, .018), (1.1380, nose(x) + .056, .006), (1.1180, nose(x) + .050)]
    s, _, _ = K.across(sec, seg=q(1, 3, 6), arc=q(2, 3, 8)); K.defroster(s, -.54, .54, lambda x: fz(x) - .055, .016); [K.demister(s, sg * .735, .860, .070, .036) for sg in (1, -1)]
    s.part('soft', DECK_, name='deck', smooth=60)
    for x in (-.3650, -.5350): box((x, 1.1620, .7450), (.0300, .0220, .0520), 'soft', 0x45433f, r=.005 if S.LEVEL else 0, seg=q(1, 2, 4), name='deck rib')


def ventblock(x0, x1, z, vents, w, h, key=None):
    """A block standing on the deck with vents in its slanting front."""
    top = 1.1900; back = lambda x: z(x) + .230; sec = lambda x: [(1.1380, z(x) - .0010), (top - .0010, z(x) + .0300, .0055), (top - .0060, z(x) + .1500, .030), (deckline(back(x)) - .004, back(x))]
    xs = np.linspace(x0, x1, 5); s, _, P = K.across(sec, xs=np.sort(xs), n=q(5, 9, 25), seg=q(1, 2, 5), arc=q(1, 3, 7)); lean = math.atan2(.030, .052)
    for x in vents:
        yaw = math.atan((z(x + .02) - z(x - .02)) / .04); M = board((x, 1.1650, z(x) + .0155), -yaw, lean); K.bore(s, M, rect(w + .003, h + .003, .005)); K.boxvent(M, w, h, 2, 6, frame_=('trim', 0x191a1d), blade=0x2a2c31, tab=SATIN, r=.0045, tip=-.26, wheel=False)
        if S.LEVEL: K.thumbwheel(at(M, (w / 2 + .0110) * (1 if x <= 0 else -1), 0, -.0050), mark=0xc9ced6)
    if key is not None:
        M = board((key, 1.1650, z(key) + .0155), 0, lean); K.keys(M, ['hazard'], .0220, .0220, high=.0020, col=0x202226, ink=0xff3a2c, lamps=None, size=.0110)
    if x1 - x0 > .2: K.speaker(s, rounded([(x0 + .030, z(0) + .055), (x1 - .030, z(0) + .055), (x1 - .040, z(0) + .165), (x0 + .040, z(0) + .165)], .014, q(1, 3, 6)), mesh=0x45433f, rim_=0x302e2c)
    s.part('soft', 0x42413f, name='vent block', smooth=45)
    for row, sg in ((P[0], -1), (P[-1], 1)): K.fan(row, 'soft', 0x42413f, (float(row[0][0]) + sg * 1.0, 1.17, .80), name='vent block')


def binnacle():
    """The dark hump behind the driver's display, with the slot of the head-up display."""
    X = np.linspace(EX + .300, EX - .300, q(9, 21, 61)); T_ = np.linspace(0, 1, q(3, 6, 16)); rows = []
    for x in X:
        c = climb(x); z0 = nose(x) - .085 * c + .108 + .006 * c; y0 = ROLL1 + RISE * c - .30 * (.108 * c) - .0080; z1 = 1.0; y1 = deckline(z1) - .006
        rows.append([(x, (y0 + (y1 - y0) * t) + .0 * t if c > .02 else min(y0, deckline(z0 + (z1 - z0) * t) - .004), z0 + (z1 - z0) * t) for t in T_])
    K.towards(grid(np.array(rows), 'soft', DECK_, name='binnacle', smooth=60), (EX, 2.6, .5))
    if S.LEVEL:
        y = lambda z: ROLL1 + RISE - .30 * .108 - .008 + (deckline(1.0) - .006 - (ROLL1 + RISE - .30 * .108 - .008)) * (z - .699) / (1.0 - .699); a = math.atan2(y(.80) - y(.90), .10); M = Matrix.Translation((EX, y(.835) + .0016, .835)) @ Matrix(((-1, 0, 0, 0), (0, 0, 1, 0), (0, 1, 0, 0), (0, 0, 0, 1))) @ Matrix.Rotation(-a, 4, 'X')
        o = rect(.2000, .0860, .0120, q(1, 3, 7)); K.ringband(M, [(K.grow(o, .0100), -.0030), (K.grow(o, .0070), .0016), (K.grow(o, .0010), .0020), (o, .0002), (K.grow(o, -.004), -.0010)], 'soft', 0x42413f, name='head-up slot'); plate(K.ccw(K.grow(o, -.003)), .0004, 'gloss', 0x08090b, at(M, 0, 0, -.0008), name='head-up slot')


# ------------------------------------------------------------------------------------------------ the beam

def upper_roll():
    """The upper beam: a leather roll from frame to frame that climbs over the driver's display, a double seam along its edge."""
    X = np.unique(np.round(np.concatenate([np.linspace(-END, END, q(9, 23, 73)), EX + np.linspace(-.33, .33, q(13, 31, 97)) * .999]), 5)); X = X[(X >= -END) & (X <= END)][::-1]; C = np.array([climb(x) for x in X]); t = ROLL1 - ROLL0; r = .0165
    y = ROLL0 + RISE * C; e = np.gradient(y, X); nx, ny = -e / np.hypot(e, 1), 1 / np.hypot(e, 1); m = q(2, 4, 9); a = np.linspace(0, PI / 2, m + 1); sec = []
    prof = lambda d: [(0.0, d, 0), (0.0, r + .010, 0)] + [(r - r * math.cos(b), r - r * math.sin(b), 0) for b in a] + ([(t * .5, -.0014, 0)] if S.LEVEL else []) + [(t - r + r * math.sin(b), r - r * math.cos(b), 0) for b in a] + [(t + .0004, (r + d) * .5, 0), (t, d - .006, 0), (t - .010, d, 0)]
    put = lambda i, v, w: (X[i] + nx[i] * v, y[i] + ny[i] * v - .30 * w * C[i], nose(X[i]) - .085 * C[i] + w)
    P = np.array([[put(i, v, w) for v, w, _ in prof(.060 + .054 * C[i])] for i in range(len(X))])
    p = K.towards(grid(P, 'leather', SIENNA, name='roll', smooth=60), (EX, 1.3, -1.0))
    if S.LEVEL:
        s = K.even(np.array([put(i, t + .0003, r + .009) for i in range(len(X))]), q(10, 90, 300)); N = np.stack([np.interp(s[:, 0], X[::-1], nx[::-1]), np.interp(s[:, 0], X[::-1], ny[::-1]), np.full(len(s), -.10)], 1); K.seam(s, N, rows=2, w=.0050, col=THREAD)
    return p


def shelf():
    """The open shelf between the two rolls: a dark back with the name pressed into it, two long ridges, a rubber floor."""
    sec = lambda x: [(ROLL0 + .012, nose(x) + .030), (ROLL0 + .003, nose(x) + .0850, .006), (SHELF0 + .003, nose(x) + .0720, .010), (SHELF0, nose(x) + .008)]
    s, _, _ = K.across(sec, xs=np.linspace(-XI * .985, XI * .985, 15), seg=q(1, 2, 5), arc=q(1, 3, 6), face=(0, 1.2, -1)); s.part('soft', 0x55524d, name='shelf', smooth=50)
    for y0 in (.0180, .0300): line = np.array([(x, SHELF0 + y0, nose(x) + .0726) for x in np.linspace(-.720, -.030, q(5, 15, 41))]); sweep(line, [(-.0028, -.003), (.0028, -.003), (.0020, .0026), (-.0020, .0026)], 'trim', 0x3b3936, up=(0, .1, -1), name='shelf ridge', smooth=30)
    if S.LEVEL:
        for i, ch in enumerate('ATLAS'): x = -.2850 - i * .0780; yaw = -math.atan((nose(x + .02) - nose(x - .02)) / .04); K.legend(ch, .0330, board((x, 1.0660, nose(x) + .0782), yaw, .13), 0, 0, 0x7a766f, 'soft', shear=0, fat=.016, depth=.0014, name='pressed name')
        for x in np.linspace(-.60, -.24, q(0, 4, 10)): box((x, SHELF0 + .0008, nose(x) + .040), (.0280, .0012, .0040), 'soft', 0x32302d, r=0, seg=1, name='shelf mat')


def lower_roll():
    """The lower beam: a fat leather roll, and under it the dark panel with the glovebox and the plate of its button."""
    sec = lambda x: [(SHELF0 - .0010, nose(x) + .0300), (SHELF0 + .0010, nose(x) - .0040, .020), (.9630, nose(x) - .0210, .034), (.9240, nose(x) - .0040, .020), (.9190, nose(x) + .0300)]
    s, _, _ = K.across(sec, xs=np.linspace(-END, END, 15), seg=q(1, 2, 5), arc=q(3, 5, 9), face=(0, 1.2, -1)); s.part('leather', SIENNA, name='lower roll', smooth=65)
    if S.LEVEL: P, N = s.trace([(x, SHELF0, nose(x) + .012) for x in np.linspace(END - .004, -END + .004, 60)], q(10, 50, 160)); K.seam(P + N * .0002, N, rows=1, w=.0048, col=THREAD)
    sec = lambda x: [(.9260, nose(x) + .0300), (.9200, nose(x) + .0060, .006), (.8100, nose(x) + .0260, .040), (.7300, nose(x) + .1000, .040), (.7050, nose(x) + .2600)]
    s, _, _ = K.across(sec, seg=q(1, 3, 6), arc=q(1, 3, 8), face=(0, .86, -3)); v = View((0, 0, 1), (0, 1, 0)); v.u = Vector((-1, 0, 0)); L = rounded([(.235, .9100), (.700, .9100), (.700, .7800), (.300, .7800), (.235, .8300)], [.010, .010, .022, .030, .020], q(1, 4, 8)); K.lid(s, L, v, 'soft', EBONY, name='glovebox')
    M = s.board((-.4650, .8780, .60)); o = rounded([(-.0620, -.0240), (.0420, -.0240), (.0620, .0200), (-.0420, .0200)], .006, q(1, 3, 6)); plate(o, .0060, 'trim', 0x5a5752, at(M, 0, 0, -.0025), r=.0016 if S.LEVEL else 0, seg=q(1, 2, 3), name='glovebox latch'); lathe([(.0120, .0030), (.0118, .0050), (.0100, .0056), (.0094, .0044), (0, .0040)], q(8, 18, 40), 'metal', SATIN, M, name='glovebox latch')
    s.part('soft', EBONY, name='lower', smooth=60)


def beamend(sg):
    """Where the beam ends at a door: a closed frame with a grab opening, held by four bolts anyone can see."""
    M = board((sg * .7640, .9850, .6040), sg * .32, 0); f = lambda pts: K.ccw([(-sg * o, y) for o, y in pts])
    out = f(rounded([(-.0520, .1580), (.0280, .1520), (.0420, .1250), (.0420, -.1250), (.0200, -.2150), (-.0300, -.2150), (-.0480, -.1500), (-.0540, -.0860), (-.0300, -.0500), (-.0300, .0850), (-.0560, .1120)], [.010, .018, .014, .03, .014, .014, .03, .012, .022, .022, .012], q(1, 4, 8))); slot_ = f(rounded([(-.0080, .0800), (.0220, .0800), (.0250, .0660), (.0250, -.0360), (.0160, -.0520), (-.0100, -.0520), (-.0100, .0600)], [.009, .010, .010, .010, .009, .009, .012], q(1, 4, 8)))
    plate(out, .0560, 'trim', BEAM, at(M, 0, 0, -.0300), r=.0060 if S.LEVEL else 0, seg=q(1, 3, 6), holes=[slot_[::-1]], name='beam end')
    plate(K.ccw(K.grow(slot_, .004)), .0020, 'trim', 0x17181b, at(M, 0, 0, -.0290), name='beam end'); F = at(M, 0, 0, .0262)
    for o, y in ((-.0330, .1310), (.0300, .1080), (-.0330, -.0950), (.0040, -.1900)): torx(at(F, -sg * o, y), .0076)


# ------------------------------------------------------------------------------------------------ glass

def instruments():
    """The driver's display: one wide pane in a black surround with cut lower corners, under the hump of the beam."""
    o = rounded([(-.1500, .0820), (-.2100, .0060), (-.2100, -.0320), (-.1680, -.0700), (.1680, -.0700), (.2100, -.0320), (.2100, .0060), (.1500, .0820)], [.01, .02, .012, .012, .012, .012, .02, .01], q(1, 3, 7)); o = K.ccw(o); h = rect(DW, DH, .0030, q(1, 2, 5))
    K.mask(D, o, [h], t=.0060, slot='gloss', col=PIANO, r=.0010, name='mask'); K.ringband(D, [(o, .0050), (K.grow(o, .0040), .0040), (K.grow(o, .0050), -.0040), (K.grow(np.asarray(o) * .98, .0), -.0700)], 'trim', PLASTIC, name='display case', to=(0, -2, .5)); plate(K.ccw(K.grow(h, .001)), .0004, 'gloss', 0x030304, at(D, 0, 0, -.0018), name='mask')
    X = np.linspace(EX + .320, EX - .320, q(9, 19, 45)); wall = lambda x, v: (x, 1.0 + (ROLL0 + RISE * climb(x) + .0300 - 1.0) * v, nose(x) + .083 - .061 * climb(x)); T_ = K.towards(grid(np.array([[wall(x, v) for v in (0, .5, 1)] for x in X]), 'soft', PLASTIC, name='display wall'), (EX, 1.2, -1))
    K.column(PLASTIC, ('light', 'wiper'), style='modern')


def middle_screen():
    """The wide screen that floats before the shelf, on a foot nobody sees."""
    o = rect(SW + .0140, SH + .0150, .0065, q(1, 4, 8)); plate(K.ccw(o), .0110, 'gloss', PIANO, at(SC, 0, 0, -.0075), r=.0012 if S.LEVEL else 0, seg=q(1, 2, 4), name='screen'); K.ringband(SC, [(o, -.0085), (K.grow(o, .0014), -.0080), (K.grow(o, .0014), .0008), (K.grow(o, .0004), .0016)], 'metal', STEEL, name='screen', to=(0, 1.2, .5))
    box((0, -.010, -.0220), (.200, .090, .0300), 'trim', 0x15161a, r=.004 if S.LEVEL else 0, seg=q(1, 1, 3), M=SC, name='screen foot'); box((0, .9300, .7050), (.300, .150, .070), 'soft', PLASTIC, r=0, seg=1, name='screen foot')


def field(M, pts, col=0x0c0d0f, w=.0009): return K.ribbon([pts], w, M, col, 'trim', name='key line')


def lower_panel():
    """The panel under the screen: START and the volume knob in its upper corners, an inlaid field with the lever's dish, two knobs that are displays, and small keys."""
    n = q(1, 4, 8); o = rounded([(-.1740, .0580), (.1740, .0580), (.1740, -.0080), (.1430, -.0580), (-.1430, -.0580), (-.1740, -.0080)], [.010, .010, .016, .016, .016, .016], n); o = K.ccw(o); K.mask(CL, o, [], t=.0060, slot='trim', col=0x57544f, r=.0022, name='climate')
    K.ringband(CL, [(o, .0030), (K.grow(o, .0010), -.0010), (K.grow(o, -.0020), -.0350), (K.grow(np.asarray(o) * .96, -.004), -.1100)], 'trim', BEAM, name='climate', to=(0, -2.0, .5))
    F = at(CL, 0, 0, .0060); f = rounded([(-.1310, .0400), (.1200, .0400), (.1310, .0290), (.1310, -.0350), (.1200, -.0460), (-.1200, -.0460), (-.1310, -.0350)], [.004, .010, .010, .010, .010, .010, .010], n); f = K.ccw(f)
    plate(f, .0014, 'trim', 0x3f3d39, at(F, 0, 0, -.0004), r=.0005 if S.LEVEL else 0, seg=q(1, 1, 3), name='climate field'); K.ribbon([np.concatenate([K.grow(f, .0006), K.grow(f, .0006)[:1]])], .0013, at(F, 0, 0, .0003), 0x0a0b0d, 'trim', name='key line'); A = at(F, 0, 0, .0012)
    if S.LEVEL:
        for p in ([(-.0480, .0400), (-.0480, -.0460)], [(-.0480, .0230), (.1310, .0230)], [(-.0480, -.0270), (.1310, -.0270)], [(-.0480, -.0020), (-.0200, -.0020)], [(.0000, .0400), (.0000, .0230)], [(.0000, -.0270), (.0000, -.0460)], [(.0880, .0400), (.0880, .0230)], [(.0880, -.0270), (.0880, -.0460)]): K.ribbon([p], .0009, A, 0x0a0b0d, 'trim', name='key line')
        ic = lambda k, x, y, s=.0085, c=WHITE: K.icon(k, s, A, x, y, c)
        for k, x, y, c in (('esc', -.0360, .0315, WHITE), ('defrost', .0230, .0315, WHITE), ('fan', .0450, .0315, WHITE), ('rear', .0670, .0315, WHITE), ('face', .1080, .0315, WHITE), ('heat', .0535, .0090, WHITE), ('snow', .0535, -.0120, WHITE), ('esc', -.0360, -.0365, WHITE), ('launch', -.0140, -.0365, WHITE), ('recirc', .1090, -.0365, AMBER)): ic(k, x, y, .0085, c)
        for s_, x, c in (('AUTO', .0170, WHITE), ('A/C', .0440, AMBER), ('AUTO', .0710, WHITE)): K.legend(s_, .0052, A, x, -.0365, c)
        K.legend('OFF', .0036, A, -.0140, .0315, WHITE); [K.ribbon([[(-.0400, .0080 * sg + .0020), (-.0360, .0080 * sg + .0020 + .0036 * sg), (-.0320, .0080 * sg + .0020), (-.0400, .0080 * sg + .0020)]], .0007, A, WHITE if sg > 0 else AMBER, name='legend') for sg in (1, -1)]
    # the two knobs: a dark bright ring round a display that does not turn
    for x in KNOBS:
        k = at(F, x, KY, 0); r = KR; m = q(14, 28, 84); lathe([(r * 1.10, .0008), (r * 1.10, .0016), (r * 1.02, .0018)], m, 'trim', 0x0c0d0f, k, name='knob'); lathe([(r * .985, .0010), (r, .0030), (r, .0095), (r * .985, .0110)], m, 'trim', 0x1a1b1f, k, name='knob'); lathe([(r * .985, .0108), (r * 1.0, .0122), (r * .965, .0140), (r * .88, .0142), (r * .845, .0128)], m, 'metal', 0x9298a2, k, name='knob'); lathe([(r * .85, .0126), (0, .0126)], m, 'gloss', 0x030304, k, name='knob')
    # corners: START on the left, volume on the right
    k = at(F, -.1510, .0370); m = q(12, 24, 64); lathe([(.0150, -.0010), (.0150, .0012), (.0138, .0020), (.0128, .0012)], m, 'metal', STEEL, k, name='start button'); lathe([(.0128, .0010), (.0122, .0022), (0, .0024)], m, 'gloss', 0x101114, k, name='start button'); [K.legend(w, .0046 if w != 'ENGINE' else .0032, at(k, 0, 0, .0025), 0, y, WHITE) for w, y in (('START', .0052), ('ENGINE', 0), ('STOP', -.0052))] if S.LEVEL else None
    k = at(F, .1510, .0370); lathe([(.0155, -.0010), (.0155, .0008), (.0140, .0010)], m, 'trim', 0x0c0d0f, k, name='volume knob'); K.ridged(k, .0132, .0008, .0130, q(12, 28, 44), 'trim', 0x24262b, h=.05, name='volume knob'); lathe([(.0131, .0128), (.0120, .0142), (.0100, .0144), (0, .0138)], m, 'metal', STEEL, k, name='volume knob'); K.icon('power', .0070, at(k, 0, 0, .0142), 0, 0, WHITE) if S.LEVEL else None
    # the dish the lever stands in
    k = at(F, -.0910, -.0030); lathe([(.0360, .0012), (.0350, .0024), (.0330, .0022), (.0310, -.0010), (.0250, -.0040), (0, -.0040)], q(14, 30, 72), 'trim', 0x17181b, k, name='lever dish'); lathe([(.0240, -.0040), (.0225, .0030), (.0160, .0100), (.0110, .0130)], q(10, 22, 48), 'trim', 0x26282d, k, name='lever dish')


def lever():
    """The stubby lever: leather sides, a face of black glass with P on top; the letters are live."""
    from kit.trim import squircle, bodied
    X, Y = squircle(q(10, 18, 56), .58); st = np.array([(-.0600, .0130, .0130, .004), (-.0520, .0180, .0165, .002), (-.0300, .0215, .0195, 0), (.0100, .0250, .0225, 0), (.0380, .0262, .0228, -.001), (.0520, .0250, .0205, -.003), (.0585, .0205, .0155, -.004), (.0610, .0110, .0080, -.005), (.0612, .0004, .0004, -.005)]); st = spline(st, q(1, 2, 6))
    bodied(grid(np.array([on(G, [(x * a, y, z * b + d) for x, z in zip(X, Y)]) for y, a, b, d in st]), 'leather', SIENNA, wrap=True, name='gear lever', smooth=70)); a = np.array(at(CL, -.0910, -.0030, .0060).translation); b = on(G, [(0, -.0520, .002)])[0]; tube([a, (a + b) / 2 + (0, -.004, -.004), b], .0098, 'trim', 0x1a1b1f, n=q(6, 12, 24), name='gear lever')
    o = K.ccw(rounded([(-.0170, -.0430), (.0170, -.0430), (.0200, .0400), (-.0200, .0400)], [.007, .007, .009, .009], q(1, 4, 8))); plate(o, .0026, 'gloss', 0x060608, at(GL, 0, 0, -.0020), r=.0006 if S.LEVEL else 0, seg=q(1, 1, 3), name='lever glass'); K.ringband(GL, [(K.grow(o, .0016), -.0024), (K.grow(o, .0014), .0004), (K.grow(o, .0002), .0006), (o, 0)], 'metal', SATIN, name='lever glass')
    B = at(GL, 0, .0280, .0006); plate(rect(.0240, .0110, .0030, q(1, 2, 5)), .0018, 'metal', 0xb4b9c2, B, r=.0004 if S.LEVEL else 0, seg=1, name='lever glass'); K.legend('P', .0070, at(B, 0, 0, .0019), 0, 0, 0x15161a, 'trim') if S.LEVEL else None


def cabin():
    """Everything in front of you that stays still."""
    deck(); ventblock(-.1720, .1260, lambda x: .7140, (-.0950, .0490), .1060, .0350, key=-.0230); [ventblock(*sorted((sg * .6560, sg * .7860)), lambda x: nose(x) + .0440, (sg * .7180,), .0980, .0350) for sg in (1, -1)]; binnacle()
    upper_roll(); shelf(); lower_roll(); [beamend(sg) for sg in (1, -1)]; instruments(); middle_screen(); lower_panel(); lever(); K.facing([GAME['dials']] + GAME['screens'])


# ------------------------------------------------------------------------------------------------ steering wheel

SIGN = (0, -.1080, .0040)                                             # middle of the button for the sport setting, on the wheel (js/dials/atlas.js draws its light)


def pod(sg):
    """The switches on a side spoke: a dark pane with a roller next to the pad."""
    o = K.ccw([(sg * x, y) for x, y in rounded([(.0800, .0230), (.1330, .0200), (.1350, -.0200), (.1310, -.0270), (.0810, -.0290)], [.005, .006, .006, .006, .006], q(1, 3, 6))]); M = Matrix.Translation((0, 0, .0052)); plate(o, .0030, 'gloss', 0x17181c, M, r=.0010 if S.LEVEL else 0, seg=q(1, 2, 3), name='pod'); F = at(M, 0, 0, .0030)
    r = at(F, sg * .0930, -.0020, -.0008) @ Matrix.Rotation(PI / 2, 4, 'Y'); K.ridged(r, .0070, -.0060, .0060, q(8, 16, 26), 'metal', SATIN, h=.06, name='pod')
    if S.LEVEL:
        for k, x, y in ((('phone', .1100, .0130), ('star', .1240, .0130), ('voice', .1240, -.0190), ('prev', .1050, -.0190)) if sg < 0 else (('cruise', .1240, .0130), ('side', .1080, .0130), ('heat', .1240, -.0190), ('low', .1080, -.0190))): K.icon(k, .0078, at(F, 0, 0, .0002), sg * x, y, WHITE)
        K.bar(at(F, 0, 0, .0002), sg * .1160, -.0030, .0070, .0009, WHITE); K.bar(at(F, 0, 0, .0002), sg * .1160, -.0030, .0009, .0070, WHITE) if sg > 0 else None


def wheel():
    """A round wheel: sienna where the hands lie, ebony above and below, an almost square pad, two spokes with windows, the round-signed button under them."""
    RIM.cover([(0, 64, 'leather', EBONY), (64, 119, 'leather', SIENNA), (119, 180, 'leather', EBONY)], stitch=THREAD, style='cross'); n = q(1, 4, 8)
    for sg in (-1, 1):
        f = lambda pts, r: K.ccw([(sg * x, y) for x, y in rounded(pts, r, n)]); t = .0034 if S.LEVEL else 0
        plate(f([(.0560, .0340), (.1050, .0310), (.1500, .0330), (.1840, .0350), (.1840, -.0430), (.1480, -.0400), (.0600, -.0420)], [.003, .02, .02, .003, .003, .02, .003]), .0170, 'trim', BEAM, Matrix.Translation((0, 0, -.0110)), r=t, seg=q(1, 2, 4), name='spoke'); pod(sg)
        hole = f([(.0560, -.0830), (.0800, -.0640), (.1180, -.1250), (.0880, -.1480)], [.004, .004, .007, .007]); plate(f([(.0300, -.0700), (.0780, -.0350), (.0960, -.0560), (.1430, -.1240), (.1240, -.1480), (.0860, -.1720), (.0620, -.1420)], [.004, .004, .02, .008, .02, .008, .03]), .0150, 'trim', BEAM, Matrix.Translation((0, 0, -.0110)), r=t, seg=q(1, 2, 4), holes=[hole[::-1]], name='spoke')
    o = K.ccw(rounded([(-.0640, .0480), (.0640, .0480), (.0750, .0360), (.0720, -.0320), (.0500, -.0820), (-.0500, -.0820), (-.0720, -.0320), (-.0750, .0360)], [.012, .012, .012, .05, .026, .026, .05, .012], q(2, 5, 10))); F = K.hubpad(o, .0190, 0, .0080, .0050, SIENNA, stitch=THREAD, inset=.0100)
    P = at(F, 0, .0170, -.0022); s = rect(.0860, .0110, .0030, q(1, 3, 6)); plate(K.ccw(s), .0020, 'gloss', 0x08090b, P, r=.0004 if S.LEVEL else 0, seg=1, name='badge'); K.legend('A T L A S', .0088, at(P, 0, 0, .0020), 0, 0, 0xc3c8d0, 'metal', shear=0, fat=.02, depth=.0006, space=1.10, name='badge')
    K.legend('AIRBAG', .0046, at(F, 0, -.0560, -.0006), 0, 0, 0x5a3425, 'soft', space=1.1) if S.LEVEL else None
    lathe([(.044, -.046), (.050, -.040), (.052, -.022), (.040, -.016)], q(14, 28, 72), 'trim', 0x15181c, name='boss')
    # the button for the sport setting, on a black tongue below the pad
    M = Matrix.Translation(SIGN); o = K.ccw(rounded([(-.0340, .0200), (.0340, .0200), (.0300, -.0120), (.0220, -.0180), (-.0220, -.0180), (-.0300, -.0120)], [.003, .003, .006, .005, .005, .006], n)); plate(o, .0120, 'gloss', 0x08090b, at(M, 0, 0, -.0120), r=.0020 if S.LEVEL else 0, seg=q(1, 2, 4), name='mode button'); K.ringband(M, [(K.grow(o, .0014), -.0100), (K.grow(o, .0014), -.0040), (K.grow(o, .0002), -.0026)], 'metal', STEEL, name='mode button')


def paddle(sg): K.paddle(sg, h=.072, slot='gloss', col=0x1b1a19, inlay=None, down_ink=0xdfe3ea)
