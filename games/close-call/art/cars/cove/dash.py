"""The Cove 92's dashboard and steering wheel: a Japanese coupe of 1991 with the digital speed and the head-up display.

One soft charcoal skin runs from door to door. In front of the driver it swells into an arched cowl; on the other side it bulges over a glovebox
covered in cloth; its lower edge sweeps in one arc down to the console and frames the satin-black stack. Under the cowl lies the hybrid cluster
(digits on the left, the rev counter in the middle, two small gauges and the telltales on the right), below it a black panel with two little vents
and a pod of buttons at either end. On the deck stands the hump of the projector: js/dials/cove.js draws what it throws on the windscreen.
What is where in the real car: car-notes/cove-real.md. Tools: art/kit/dash.py. The numbers in GAME are where the live pictures hang.
"""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import dash as K
from kit.dash import q, on, at, board, rect, disc

EX, EY, EZ = S.EYE
PAD, KNEE, SATIN, INNER, PANEL, HIDE = 0x474544, 0x4c4a49, 0x323130, 0x333231, 0x3d3c3b, 0x3a3938     # soft skin, knee pad, satin-black plastic, inside the cowl, the cluster's face, wheel leather
CLOTH, CLOTH2, THREAD, PRINT = 0x5a504e, 0x6b605e, 0x1b1b1a, 0xd9dcd8                                  # the brown-mauve cloth and its ribs, black thread, print
lerp = lambda a, b, t: a + (b - a) * t

# ---- where things are
D = board((EX, .8800, .430), 0, .36)                      # the cluster
PX = .000260                                              # one step of the cluster's own drawing (js/dials/cove.js draws in the same steps): x 5..1470, y 243..637
px = lambda x, y: ((x - 737.5) * PX, (440 - y) * PX)
LEAN = .435; C0 = (-.008, .6700, .3330); C = board((C0[0], C0[1], C0[2]), 0, LEAN)      # the stack: x to its right, y up its slope
RADIO, RADIO_SIZE = at(C, 0, .0120, .0040), (.176, .049)
RIM = K.Rim(r=.177, tube=.0150, sq=2, flat=0, grip=.06, thumb=.55)
DECK = .505                                               # height of the console (trim.py)


def _band(x0, y0, x1, y1):
    """A piece of the cluster's picture (corners in its steps): the face is arched, and a whole rectangle would stick out of the cowl."""
    a, b = px(x0, y1), px(x1, y0); return K.glass(at(D, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2), b[0] - a[0], b[1] - a[1], crop=tuple(round(v, 5) for v in ((x0 - 5) / 1465, (637 - y1) / 394, (x1 - 5) / 1465, (637 - y0) / 394)))


GAME = dict(dials=[_band(5, 400, 1470, 637), _band(95, 340, 1385, 400), _band(185, 290, 1285, 340), _band(290, 243, 1185, 290)], screens=[K.radio_glass(RADIO, *RADIO_SIZE)], rim=RIM.game(), light=2.4)


# ------------------------------------------------------------------------------------------------ the soft skin from door to door

FOOT = (0, .177, .355, .497, .603, .66, .71)              # the foot of the windscreen, from the body's own glass
FOOT_Z, FOOT_Y = pchip(FOOT, (.929, .917, .877, .821, .773, .745, .721)), pchip(FOOT, (.829, .828, .831, .839, .845, .848, .848))


def _row(u, x, top, crest, face, lip, under, end, xl=None, xf=None):
    """A cut through the skin at x: seven corners after the foot of the glass. top..end: (y, z, radius); xf, xl: x of the face's foot and of the lip."""
    xf = x if xf is None else xf; xl = xf if xl is None else xl; f = abs(x)
    return (u, [(x, FOOT_Y(f) - .017, FOOT_Z(f) + .060), (x, FOOT_Y(f) - .003, FOOT_Z(f) + .006, .02), (x, *top), (x, *crest), (xf, *face), (xl, *lip), (xl, *under), (xl, *end)])


E_ = (.665, .800)
ROWS = [  # from the driver's door to the passenger's
    _row(.000, .710, (.872, .630, .09), (.886, .468, .06), (.775, .388, .05), (.700, .398, .035), (.676, .450, .02), E_),
    _row(.070, .640, (.875, .630, .09), (.893, .446, .06), (.780, .370, .05), (.694, .380, .035), (.672, .435, .02), E_),
    _row(.120, .590, (.880, .625, .09), (.906, .420, .05), (.790, .361, .04), (.694, .369, .035), (.672, .425, .02), E_),
    _row(.165, .545, (.888, .615, .09), (.930, .398, .036), (.800, .357, .03), (.697, .364, .035), (.674, .420, .02), E_),
    _row(.210, .500, (.898, .600, .09), (.956, .385, .026), (.800, .355, .03), (.699, .362, .035), (.676, .420, .02), E_),
    _row(.260, .450, (.905, .590, .09), (.972, .378, .021), (.800, .354, .03), (.700, .361, .035), (.677, .420, .02), E_),
    _row(.358, .352, (.909, .585, .09), (.979, .375, .020), (.800, .354, .03), (.700, .361, .035), (.677, .420, .02), E_),
    _row(.456, .254, (.905, .590, .09), (.972, .378, .021), (.800, .354, .03), (.700, .361, .035), (.677, .420, .02), E_),
    _row(.506, .204, (.898, .600, .09), (.956, .385, .026), (.800, .356, .03), (.700, .362, .032), (.677, .420, .02), E_, .196),
    _row(.550, .162, (.890, .612, .09), (.932, .400, .036), (.799, .364, .03), (.690, .360, .026), (.668, .415, .02), E_, .160, .160),
    _row(.585, .132, (.885, .622, .09), (.915, .418, .044), (.798, .377, .022), (.640, .336, .016), (.630, .390, .02), (.62, .80), .1290, .134),
    _row(.610, .1165, (.882, .628, .09), (.906, .430, .048), (.797, .387, .018), (.560, .2850, .012), (.550, .340, .02), (.55, .80), .1190, .1210),
    _row(.632, .095, (.880, .632, .09), (.902, .436, .050), (.7965, .3915, .016), (.525, .2660, .010), (.520, .320, .02), (.52, .80), .1150),
    _row(.730, -.008, (.876, .640, .09), (.900, .442, .052), (.7965, .3915, .016), (.525, .2660, .010), (.520, .320, .02), (.52, .80)),
    _row(.830, -.110, (.876, .640, .09), (.900, .446, .054), (.7965, .3915, .018), (.525, .2660, .010), (.520, .320, .02), (.52, .80), -.1350),
    _row(.858, -.140, (.876, .640, .09), (.900, .450, .056), (.792, .3915, .022), (.550, .2770, .014), (.545, .335, .02), (.54, .80), -.1560, -.1430),
    _row(.885, -.166, (.876, .640, .09), (.900, .456, .060), (.785, .3910, .028), (.625, .3160, .018), (.625, .375, .02), (.60, .80), -.1660, -.1660),
    _row(.915, -.192, (.876, .640, .09), (.900, .464, .064), (.777, .3905, .033), (.700, .3640, .020), (.690, .420, .02), (.62, .80), -.1900, -.1900),
    _row(.950, -.228, (.876, .640, .09), (.900, .474, .070), (.770, .3910, .036), (.737, .4020, .014), (.668, .470, .03), (.63, .80), -.2270, -.2270),
    _row(1.00, -.280, (.876, .640, .09), (.900, .484, .076), (.766, .3915, .036), (.746, .4200, .010), (.648, .488, .03), (.62, .80)),
    _row(1.12, -.400, (.876, .636, .09), (.899, .488, .080), (.765, .3930, .036), (.746, .4240, .010), (.632, .498, .03), (.61, .80)),
    _row(1.32, -.600, (.874, .625, .09), (.892, .486, .080), (.765, .4000, .036), (.746, .4310, .010), (.622, .506, .03), (.60, .80)),
    _row(1.43, -.710, (.870, .612, .09), (.882, .490, .075), (.766, .4160, .036), (.747, .4480, .010), (.622, .520, .03), (.60, .80))]


def skin_():
    """The skin itself, uncut."""
    a, b = q(15, 21, 52), q(12, 16, 40); us = np.unique(np.round(np.concatenate([np.linspace(0, .165, q(7, 9, 22)), np.linspace(.165, .550, a), np.linspace(.550, .632, q(6, 9, 22)), np.linspace(.632, .830, q(5, 7, 17)), np.linspace(.830, .950, q(9, 13, 32)), np.linspace(.950, 1.43, b)]), 5))
    G, corner = K.net(ROWS, us, arc=q(3, 4, 8), seg=q(1, 2, 5)); return K.Sheet([G], (EX * .3, 1.25, -.5)), corner


B0 = board((EX, .8500, .300), 0, 0)                       # looking straight ahead: the mouth of the cowl is drawn on it
MW, MB, MS, MT = .2030, .7420 - .8500, .0050, .9560 - .8500


def mouth(n=None):
    """The opening of the cowl (x to the driver's right, y from .85): flat below, an arch above. From below left up over the top to below right."""
    n = n or q(16, 34, 88); a = np.linspace(PI, 0, n); e = 2 / 2.35; c, s = np.cos(a), np.sin(a); top = np.stack([MW * np.sign(c) * np.abs(c) ** e, MS + (MT - MS) * np.abs(s) ** e], 1)
    lo = rounded([(-MW, MS), (-MW + .004, MB), (MW - .004, MB), (MW, MS)], [0, .024, .024, 0], q(2, 4, 9)); return top, lo[1:-1]


def main_skin():
    """Cut and coloured: the cowl's mouth, five vents, the slots along the glass, the glovebox."""
    s, corner = skin_(); top, lo = mouth(); s.hole(K.ccw(np.concatenate([lo, top[::-1]])), K.Board(B0), depth=.020, slot='soft', col=PAD, roll=.0075, inward=(0, 0, 1), where=lambda c: c.z < .50 and c.x > .10, name='cowl lip')
    vents(s); fz = lambda x: FOOT_Z(abs(x)) - .030
    for a, b in ((-.560, -.020), (.020, .560)): K.defroster(s, a, b, fz, .017, col=0x282727)
    for sg in (1, -1): K.demister(s, sg * .640, .640, .066, .034, col=0x282727)
    glovebox(s); hump(s); m = lambda f: f.calc_center_median()
    knee = lambda c: c.x > .1235 and c.y < .7425 and c.z < .7
    s.part('soft', PAD, name='pad', where=lambda f: not knee(m(f))); s.part('soft', KNEE, name='kneepad', where=lambda f: knee(m(f))); return s, corner


def louvre(M, w, h, n, frame=None, tab=True, wheel=None, r=.010, skew=0.0, tip=-.10):
    """A vent of the time: level slats with a small ribbed tab, upright ones behind, in a hole of the panel. wheel: -1 or 1, a thumbwheel beside it."""
    o = np.array(rounded([(-w / 2 + skew, -h / 2), (w / 2 + skew, -h / 2), (w / 2 - skew, h / 2), (-w / 2 - skew, h / 2)], r, q(2, 4, 8)))
    K.ringband(M, [(K.grow(o, .0022), -.0010), (K.grow(o, .0018), .0012), (K.grow(o, .0006), .0016), (o, .0006), (K.grow(o, -.0006), -.006), (K.grow(o, -.0010), -.038)], 'trim', SATIN, name='ventframe'); plate(K.ccw(K.grow(o, -.0005)), .001, 'trim', 0x0b0b0a, at(M, 0, 0, -.038), name='ventback')
    prof = [(-.0100, 0), (-.002, -.0011), (.0048, -.0009), (.0054, 0), (.0048, .0009), (-.002, .0011)] if S.LEVEL else [(-.0100, 0), (.0, -.001), (.0052, 0), (0, .001)]
    for i in range(n):
        y = (i - (n - 1) / 2) * h / n; x0, x1 = K.spanx(o, y); T = M @ Matrix.Translation(((x0 + x1) / 2, y, -.0062)) @ Matrix.Rotation(tip, 4, 'X'); hw = (x1 - x0) / 2 - .0006; sweep(on(T, [(-hw, 0, 0), (hw, 0, 0)]), [(b, a) for a, b in prof], 'trim', 0x494746, up=K.up_of(T), name='slats', smooth=35)
        if tab and i == n // 2: box((0, .0004, .0068), (.0125, .0038, .0062), 'trim', 0x444241, r=.0014, seg=q(1, 2, 3), M=T, name='tab'); [box((-.0040 + .0020 * j, .0024, .0072), (.0007, .0006, .0050), 'trim', 0x1f1f1e, r=0, M=T, name='tab') for j in range(q(0, 0, 5))]
    for i in range(q(2, 5, 8)): u = (i + .5) / q(2, 5, 8) - .5; box((u * w, 0, -.0245), (.0012, h - .002, .013), 'trim', 0x1f1f1e, r=0, M=M, name='crossblade')


def vents(s):
    """Two in the middle in one black frame with their wheel between them, one at either door."""
    M = s.board((-.0290, .8370, .40)); w, h = .2220, .0690; o = np.array(rounded([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], .0155, q(2, 5, 10))); holes = []
    for x in (-.0555, .0555): K.bore(s, at(M, x, 0), rect(.0930, .0540, .0110, q(2, 4, 8)), depth=.010); holes.append(rect(.0935, .0545, .0112, q(2, 4, 8), x=x))
    plate(K.ccw(o), .0050, 'trim', SATIN, at(M, 0, 0, -.0022), r=.0016, seg=q(1, 2, 4), holes=[K.ccw(h_)[::-1] for h_ in holes], name='vent plate')
    for x in (-.0555, .0555): louvre(at(M, x, 0, .0022), .0920, .0530, 6)
    F = at(M, 0, 0, .0028); K.thumbwheel(at(F, 0, 0, -.0096), r=.0135, w=.0050, mark=0x333231); K.legend('0', .0050, F, 0, -.0215, PRINT, 'trim') if S.LEVEL else None; K.legend('I', .0050, F, 0, .0215, PRINT, 'trim') if S.LEVEL else None
    P = s.board((-.5850, .8290, .42)); w, h = .1260, .0610; K.bore(s, at(P, .0060, 0), rect(.0900, .0480, .0100, q(2, 4, 8)), depth=.010); plate(K.ccw(rounded([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], .0140, q(2, 5, 9))), .0050, 'trim', SATIN, at(P, 0, 0, -.0022), r=.0016, seg=q(1, 2, 4), holes=[K.ccw(rect(.0905, .0485, .0102, q(2, 4, 8), x=.0060))[::-1]], name='vent plate')
    louvre(at(P, .0060, 0, .0022), .0890, .0470, 5); K.thumbwheel(at(P, -.0510, 0, -.0068), r=.0130, w=.0046, mark=0x333231)
    # the driver's: upright, its inner edge follows the mouth
    V = s.board((.6290, .8080, .38)); o = K.ccw(rounded([(-.0300, -.0400), (.0330, -.0480), (.0290, .0440), (-.0340, .0440)], [.012, .010, .012, .014], q(2, 4, 8))); i = K.grow(o, -.0055); K.bore(s, V, K.grow(o, -.0040), depth=.010); plate(o, .0050, 'trim', SATIN, at(V, 0, 0, -.0022), r=.0016, seg=q(1, 2, 4), holes=[K.ccw(i)[::-1]], name='vent plate'); W = at(V, 0, 0, .0022)
    K.ringband(W, [(i, .0004), (K.grow(i, -.0006), -.006), (K.grow(i, -.0010), -.034)], 'trim', SATIN, name='ventframe'); plate(K.ccw(K.grow(i, -.0004)), .001, 'trim', 0x0b0b0a, at(W, 0, 0, -.034), name='ventback'); prof = [(-.0100, 0), (-.002, -.0011), (.0048, -.0009), (.0054, 0), (.0048, .0009), (-.002, .0011)] if S.LEVEL else [(-.0100, 0), (.0, -.001), (.0052, 0), (0, .001)]
    for k in range(7):
        y = -.0350 + k * .0116; x0, x1 = K.spanx(i, y); T = W @ Matrix.Translation(((x0 + x1) / 2, y, -.0062)) @ Matrix.Rotation(-.10, 4, 'X'); hw = (x1 - x0) / 2 - .0006; sweep(on(T, [(-hw, 0, 0), (hw, 0, 0)]), [(b, a) for a, b in prof], 'trim', 0x494746, up=K.up_of(T), name='slats', smooth=35)
        if k == 4: box((0, .0004, .0068), (.0110, .0038, .0062), 'trim', 0x444241, r=.0014, seg=q(1, 2, 3), M=T, name='tab')


def glovebox(s):
    """The lid under the passenger's bulge, covered in the seats' ribbed cloth, with its little grey handle and a round lock."""
    v = View((0, 0, 1), (0, 1, 0)); v.u = Vector((-1, 0, 0)); L = rounded([(.2120, .7340), (.5900, .7420), (.6640, .7180), (.6720, .6290), (.6300, .6260), (.3000, .6620), (.2100, .7080)], [.016, .02, .030, .022, .02, .06, .020], q(2, 5, 10)); piece = K.lid(s, L, v, 'soft', CLOTH, lift=.0030, name='glovebox', where=lambda c: c.y < .7445 and c.z > .41)
    if S.LEVEL == 2:  # the cloth's fine ribs
        for i in range(34):
            y = .640 + (i + .5) * .100 / 34; x0, x1 = K.spanx(np.array(L), y); P, N = s.trace([(-x, y, .47) for x in np.linspace(x0 + .006, x1 - .006, 30)], q(4, 9, 26)); sweep(P + N * .0030, [(-.0007, -.0004), (0, .0004), (.0007, -.0004)], 'soft', CLOTH2, up=N, caps=False, name='cloth rib')
    M = s.board((-.4300, .6880, .47)); H = at(M, 0, 0, .0030); plate(rounded([(-.0300, .0110), (-.0260, -.0110), (.0260, -.0110), (.0300, .0110)], .005, q(1, 3, 6)), .0030, 'trim', 0x1a1919, at(H, 0, 0, -.0014), r=.0008, name='latch'); plate(rounded([(-.0265, .0082), (-.0230, -.0088), (.0230, -.0088), (.0265, .0082)], .004, q(1, 3, 6)), .0060, 'trim', 0x6b6967, K.tipped(at(H), .14), r=.0018, seg=q(1, 2, 4), name='latch')
    n = q(12, 24, 48); O = at(s.board((-.4800, .6860, .47)), 0, 0, .0030); lathe([(.0110, -.001), (.0108, .0016), (.0092, .0022), (.0084, .0010)], n, 'trim', 0x1f1f1e, O, name='latch'); lathe([(.0086, .0008), (.0080, .0016), (0, .0016)], n, 'metal', 0x848073, O, name='latch'); K.bar(at(O, 0, 0, .0019), 0, 0, .0012, .0078, 0x090908, 'trim')


HUMP = (.392, .735)                                       # where the projector stands on the deck


def hump(s):
    """The projector of the head-up display: a smooth swelling of the deck with a dark window in its top."""
    x0, z0 = HUMP; y0 = float(s.below(x0, z0).y); n = q(10, 20, 48); rows = []
    for k, h in ((1.0, -.004), (.93, .0040), (.80, .0115), (.62, .0165), (.40, .0185)):
        rows.append([(x0 + .098 * k * np.sign(math.cos(a)) * abs(math.cos(a)) ** .72, y0 + h - .010 * math.sin(a) * k * (1 if h > 0 else .4), z0 + .062 * k * np.sign(math.sin(a)) * abs(math.sin(a)) ** .72) for a in np.linspace(0, TAU, n + 1)])
    K.towards(grid(np.array(rows), 'soft', PAD, name='projector', smooth=70), (x0, 2, z0)); T = frame(Vector((x0, y0 + .0186, z0)), (-1, 0, 0), Vector((0, .155, 1)).normalized())
    o = np.array(rect(.0800, .0500, .0080, q(1, 4, 8))); K.ringband(T, [(K.grow(o, .0030), -.004), (K.grow(o, .0024), .0008), (K.grow(o, .0008), .0012), (o, .0002), (K.grow(o, -.0010), -.012)], 'trim', SATIN, name='projector'); plate(K.ccw(o), .0008, 'gloss', 0x0c0c0b, at(T, 0, 0, -.0085), name='projector')


# ------------------------------------------------------------------------------------------------ under the cowl

FACE = [(28, 637), (13, 606), (9, 560), (22, 500), (60, 438), (120, 380), (190, 334), (270, 297), (360, 271), (480, 253), (620, 247), (740, 245), (900, 249), (1040, 259), (1150, 281), (1240, 318), (1320, 370), (1390, 430), (1440, 500), (1465, 560), (1462, 606), (1446, 637)]


def cluster(s):
    """Walls from the cowl's mouth in to the instruments, and what stands out of their face: the live picture lies on D."""
    n = q(22, 48, 130); F = np.array([px(*p) for p in FACE]); arch = K.even(np.array(spline([(x, y, 0) for x, y in F[1:-1]], q(3, 6, 12)))[:, :2], n); arch = np.concatenate([F[:1], arch[1:-1], F[-1:]])
    top, lo = mouth(400); path = np.concatenate([[(-MW + .0006, -.0165)], top, [(MW - .0006, -.0165)]]); path = K.even(path, n); M3 = []
    for x, y in path: p = on(B0, [(x, y)])[0]; h = s.ahead(p[0], p[1]); M3.append((p[0], p[1], h[2]))
    M3 = np.array(M3); z_ = np.interp(np.arange(n), [0, n * .12, n * .5, n * .88, n - 1], [.372, .378, .392, .378, .372]); rim = np.stack([M3[:, 0], M3[:, 1], z_], 1); O = on(D, arch, .0016); m = q(3, 6, 14); G = []
    for t in np.linspace(0, 1, m): k = t ** .85; g = rim + (O - rim) * t; g[:, 1] += .010 * math.sin(PI * t) * np.clip((arch[:, 1] + .02) / .05, 0, 1); G.append(g)
    K.towards(grid(np.array(G), 'soft', INNER, name='cowl inside', smooth=60), (EX, .88, .1))
    # a lip round the face hides the picture's corners
    L = np.array(K.ccw(np.concatenate([arch, [F[-1], F[0]]]))); plate(K.ccw(K.grow(L, .0060)), .0008, 'trim', 0x1b1b1a, at(D, 0, 0, -.0030), name='cluster back')
    K.mask(at(D, 0, 0, .0012), K.grow(L, .0135), [K.ccw(L)], t=.0012, col=INNER, r=0, name='cluster lip')
    Z = at(D, 0, 0, .0013); P = lambda pts: [px(*p) for p in pts]; R = lambda x0, y0, x1, y1, r: np.array(rounded(P([(x0, y1), (x1, y1), (x1, y0), (x0, y0)]), r * PX, q(1, 4, 8)))
    w = R(236, 326, 488, 474, 26); K.ringband(Z, [(K.grow(w, .0010), 0), (K.grow(w, .0004), .0022), (K.grow(w, -.0006), .0026), (K.grow(w, -.0030), .0020), (K.grow(w, -.0040), 0)], 'soft', 0x2d2c2b, name='speed window')
    M = at(Z, *px(313, 336), .0026); plate(rect(84 * PX, 19 * PX, 3 * PX, n=q(1, 3, 5)), .0004, 'glow', 0x80827e, M, name='speed window'); K.legend('SPEED', .0037, at(M, 0, 0, .0010), 0, 0, 0x141413, 'soft', fat=.03, space=1.08)     # its name stands on the frame
    a = [math.radians(d) for d in np.linspace(-228, 48, q(20, 48, 120))]; t_ = np.array(K.ccw([px(740 + 188 * math.cos(b), 453 + 188 * math.sin(b)) for b in a])); K.ringband(Z, [(K.grow(t_, .0008), 0), (K.grow(t_, .0003), .0010), (K.grow(t_, -.0004), .0010), (K.grow(t_, -.0009), 0)], 'soft', 0x20201f, name='dial rim')
    for y0 in (0, 173):  # the two small gauges lie in kidneys sunk into the face: a dark lip with a soft light below
        o = np.array(K.ccw([px(x, y + y0) for x, y in kidney()])); K.ringband(Z, [(K.grow(o, .0009), 0), (K.grow(o, .0004), .0009), (K.grow(o, -.0002), .0009), (K.grow(o, -.0007), 0)], 'soft', 0x222221, name='dial rim')
    n = q(8, 14, 28)
    for x, y, l, r, c in ((118, 442, .013, 9, 0x0e0d0c), (500, 556, .010, 9, 0x837f73), (852, 572, .010, 9, 0x0e0d0c)): lathe([(r * PX * 1.7, 0), (r * PX * 1.6, .0012), (r * PX, .0016), (r * PX * .9, l - .001), (r * PX * .7, l), (0, l)], n, 'trim', c, at(Z, *px(x, y)), name='button')


def kidney():
    """The outline of the small gauges' recess, in the drawing's steps: a bar on the left that bends round and down."""
    o = [(985 + 26 * math.cos(math.radians(a)), 326 + 26 * math.sin(math.radians(a))) for a in np.linspace(90, 270, q(4, 8, 14))] + [(1052 + 91 * math.cos(math.radians(a)), 391 + 91 * math.sin(math.radians(a))) for a in np.linspace(-88, -4, q(5, 9, 18))]
    return o + [(1116 + 27 * math.cos(math.radians(a)), 380 + 25 * math.sin(math.radians(a))) for a in np.linspace(0, 160, q(4, 7, 12))] + [(1046 + 38 * math.cos(math.radians(a)), 390 + 38 * math.sin(math.radians(a))) for a in np.linspace(-18, -84, q(4, 7, 12))]


# the satin-black panel below: (y, z, radius) from the foot of the cluster's face down to the knee pad
def under():
    """The ledge in front of the cluster and the black panel below it, its two little vents, the pods of buttons."""
    foot = on(D, [px(737, 637)])[0]; sec = lambda x, b: [(x, foot[1] + .0005, foot[2] + .004), (x, .8300, .3780, .004), (x, .8250, .3560 + b, .0060), (x, .7500, .3700 + b, .010), (x, .7400, .3820, .004), (x, .7390, .430)]
    X = [(EX + MW - .0015, .010), (EX + MW - .010, .003), (EX + .13, 0), (EX, .004), (EX - .13, 0), (EX - MW + .010, .003), (EX - MW + .0015, .010)]; G, _ = K.net([(-x, sec(x, b)) for x, b in X], q(7, 17, 45), arc=q(1, 3, 6), seg=q(1, 2, 4)); s = K.Sheet([G], (EX, 1.1, -.3))
    B = board((EX, .7875, .3630), 0, -.185)
    for sg in (-1, 1):
        V = at(s.board((EX - sg * .1215, .8040, .36)), 0, 0, 0); K.bore(s, V, rect(.0600, .0340, .0040), depth=.012); o = np.array(rect(.0600, .0340, .0040, q(1, 3, 6))); K.ringband(V, [(K.grow(o, .0022), -.001), (K.grow(o, .0016), .0022), (K.grow(o, .0002), .0024), (K.grow(o, -.0006), -.004), (K.grow(o, -.0006), -.020)], 'trim', SATIN, name='ventframe')
        plate(K.ccw(K.grow(o, -.0003)), .001, 'trim', 0x090908, at(V, 0, 0, -.020), name='ventback')          # a rolled brow on top, two slits below
        prof = rounded([(-.010, -.0070), (.0010, -.0070), (.0042, -.0030), (.0020, .0080), (-.010, .0080)], [.001, .002, .004, .004, .001], q(1, 2, 5)); sweep(on(V, [(-.0292, .0080, 0), (.0292, .0080, 0)]), [(b, a) for a, b in prof], 'soft', SATIN, up=K.up_of(V), name='slats', smooth=50)
        for y in (-.0052, -.0150): sweep(on(V, [(-.0292, y, 0), (.0292, y, 0)]), [(b, a) for a, b in rounded([(-.010, -.0011), (.0022, -.0016), (.0030, 0), (.0022, .0016), (-.010, .0011)], .0008, q(1, 2, 3))], 'soft', 0x3c3a39, up=K.up_of(V), name='slats', smooth=40)
    s.part('soft', SATIN, name='lower panel')     # 'trim' would mirror the night sky just under the dials
    pods(s); return s


def pod(M, w, h, split, faces):
    """A raised block of big soft-edged keys: split: heights where it is cut (from the top), faces: what each carries."""
    ys = [h / 2, *[h / 2 - v for v in split], -h / 2]; plate(rect(w + .0050, h + .0050, .0110, q(1, 4, 8)), .0140, 'trim', 0x212120, at(M, 0, 0, -.0060), r=.0016, seg=q(1, 2, 3), name='pod')
    for i, (a, b) in enumerate(zip(ys[:-1], ys[1:])):
        r = [.0095 if (i == 0) else .0022] * 2; r = [.0095 if i == len(ys) - 2 else .0022] * 2 + r; o = rounded([(-w / 2, b + .0005), (w / 2, b + .0005), (w / 2, a - .0005), (-w / 2, a - .0005)], r, q(1, 4, 8)); plate(o, .0085, 'trim', SATIN, at(M, 0, 0, .0070), r=.0030, seg=q(1, 3, 6), name='pod'); faces[i](at(M, 0, (a + b) / 2, .0155))


def pods(s):
    """Right: hazard lights over the rear screen, two flat switches beside them. Left: the lamp lift, cruise control on and off, the dials' dimmer."""
    n = q(12, 26, 56); w, h = .0400, .0800
    def round_(F, r, slot, col, ic, ink):
        lathe([(r + .0016, -.0004), (r + .0012, .0006), (r + .0002, .0002)], n, 'trim', 0x121111, F, name='pod'); lathe([(r, 0), (r * .97, .0012), (r * .85, .0008), (0, .0004)], n, slot, col, F, name='pod'); K.icon(ic, r * 1.02, at(F, 0, 0, .0013), 0, 0, ink) if ic != 'lift' else lift_(at(F, 0, 0, .0013), r)
    def lift_(F, r): K.ribbon([K.arc(.0010, 0, r * .40, -90, 90, 8) + [(.0010, -r * .40)]], .0010, F, PRINT); K.ribbon([[(-r * .28, -r * .40), (-r * .28, r * .40)], [(-r * .50, r * .16), (-r * .28, r * .42), (-r * .08, r * .16)], [(-r * .50, -r * .16), (-r * .28, -r * .42), (-r * .08, -r * .16)]], .0009, F, PRINT)
    def words(*t): return lambda F: (plate(rounded(circle(1, q(12, 24, 48)), 0) if False else [(x * .0150, y * .0082) for x, y in circle(1, q(12, 24, 48))], .0006, 'trim', 0x20201f, F, name='pod'), [K.legend(k, .0040, at(F, 0, 0, .0008), 0, .0040 - .0040 * i, PRINT) for i, k in enumerate(t)] if S.LEVEL else None)
    R = s.board((EX - .1735, .7850, .36)); pod(at(R, 0, 0, .0010), w, h, [.0370], [lambda F: round_(at(F, 0, .0010), .0112, 'gloss', 0xd01c30, 'hazard', 0xffe9ea), lambda F: round_(at(F, 0, .0010), .0120, 'trim', 0x262525, 'rear', PRINT)])
    L = s.board((EX + .1735, .7850, .36)); pod(at(L, 0, 0, .0010), w, h, [.0390, .0600], [lambda F: round_(at(F, 0, -.0010), .0112, 'trim', 0x262525, 'lift', PRINT), words('ON', 'CRUISE', 'CONT'), words('OFF', 'CRUISE', 'CONT')])
    T = s.board((EX - .1215, .7625, .36)); o = rect(.0480, .0330, .0030, q(1, 2, 4)); K.ringband(T, [(K.grow(o, .0016), -.0006), (K.grow(o, .0012), .0014), (o, .0014), (o, .0002)], 'trim', SATIN, name='switches'); plate(K.ccw(o), .0008, 'trim', 0x0e0d0c, at(T, 0, 0, -.0003), name='switches')
    for sg in (-1, 1): plate(rect(.0222, .0305, .0014, x=sg * .0118), .0024, 'trim', 0x222221, at(T, 0, 0, .0004), r=.0006, seg=q(1, 1, 3), name='switches')
    K.icon('fog', .0080, at(T, -.0118, .0060, .0031), 0, 0, 0xc9b9a0)
    U = s.board((EX + .1300, .7620, .36)); o = rect(.0190, .0330, .0030, q(1, 2, 4)); K.ringband(U, [(K.grow(o, .0016), -.0006), (K.grow(o, .0012), .0014), (o, .0014), (o, .0002)], 'trim', SATIN, name='switches'); plate(K.ccw(o), .0008, 'trim', 0x0e0d0c, at(U, 0, 0, -.0003), name='switches')
    for sg in (-1, 1): T = K.tipped(at(U, 0, sg * .0105, .0010), -sg * .16); plate(rect(.0150, .0095, .0014), .0030, 'trim', 0x2b2a2a, T, r=.0008, seg=q(1, 1, 3), name='switches'); K.ribbon([[(-.0026, -sg * .0016), (.0026, -sg * .0016), (0, sg * .0022), (-.0026, -sg * .0016)]], .0008, at(T, 0, 0, .0032), PRINT)
    K.icon('lamp', .0060, at(U, 0, 0, .0010), 0, 0, 0x9ea0a2)


# ------------------------------------------------------------------------------------------------ the stack

PANEL_L, PANEL_R = -.1150, .1150                          # the black panel's edges on the board C (x to the right)


def profile():
    """The black panel's middle line: down the slope of the stack, round a bend and back along the console: (y, z), and its normals."""
    up = np.array([math.cos(LEAN), math.sin(LEAN)]); a = np.array(C0[1:]) + up * .1390; b = np.array(C0[1:]) - up * .1660; bend_ = np.array([DECK + .0040, 0]); z1 = b[1] - (b[0] - bend_[0]) * math.tan(LEAN)
    P = rounded([tuple(a), (bend_[0], z1), (bend_[0], -.0480)], [0, .100, 0], 40); return K.even(P, 400), z1


def black():
    """The satin-black panel: stack and shifter plate in one sweep, a big round corner at its top right, set into the soft skin."""
    P, zb = profile(); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.stack([-T[:, 1], T[:, 0]], 1); N *= np.sign(N[0][1] * -1) or 1; tot = L[-1]
    at_ = lambda s_, h: np.array([np.interp(s_, L, P[:, 0]) + np.interp(s_, L, N[:, 0]) * h, np.interp(s_, L, P[:, 1]) + np.interp(s_, L, N[:, 1]) * h])
    left = pchip([0, .20, .29, .40, tot], [PANEL_L, PANEL_L + .003, PANEL_L + .020, -.0600, -.0580]); right = pchip([0, .10, .20, .30, .40, tot], [PANEL_R, PANEL_R - .003, PANEL_R - .008, PANEL_R - .020, .0830, .0800]); R = .052
    ts = np.unique(np.concatenate([[0, .004, .010], np.linspace(.02, 1, q(9, 17, 40)), np.linspace(.66, .86, q(3, 8, 20))])); us = np.unique(np.concatenate([np.linspace(0, 1, q(5, 9, 17)), np.linspace(.76, 1, q(5, 10, 22))])); G = []
    for u in us:
        x_ = PANEL_L + (PANEL_R - PANEL_L) * u; d = max(0, x_ - (PANEL_R - R)); s0 = R - math.sqrt(max(0, R * R - min(d, R * .9999) ** 2)); s0 = min(s0, .050); row = []
        for t in ts: s_ = s0 + (tot - s0) * t; x = float(left(s_)) + float(right(s_) - left(s_)) * u; y, z = at_(s_, .0030); row.append((C0[0] - x, y, z))
        G.append(row)
    G = np.array(G); s = K.Sheet([G], (0, 1.3, -.3)); return s, at_, tot, G


def stack():
    """What the black panel carries: heating and air, the radio over an open cubby, the gear pattern."""
    s, at_, tot, G = black(); F = at(C, 0, 0, .0030); edge = np.concatenate([G[:, 0], G[-1, 1:-1], G[::-1, -1], G[0, ::-1][1:-1]]); K.towards(grid(np.array([np.concatenate([edge, edge[:1]]), np.concatenate([edge, edge[:1]]) + (0, -.0060, .0030)]), 'trim', SATIN, name='black panel', smooth=30), (0, 1.6, -.6))
    w, h = .1880, .1160; f = rounded([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], .0040, q(1, 3, 6)); O = at(F, 0, -.0170); wo, ho = .1790, .0500; low = rect(wo, ho, .0030, q(1, 2, 4), y=-.0300); s.hole(K.ccw([(x, y - .0170) for x, y in low]), K.Board(F), depth=.004, slot='trim', col=SATIN, roll=.0010)
    K.ringband(O, [(K.grow(f, .0012), -.0010), (K.grow(f, .0008), .0022), (K.grow(f, -.0014), .0026), (K.grow(f, -.0030), .0016), (K.grow(f, -.0036), -.0004)], 'trim', SATIN, name='radio frame')
    lo = np.array(K.ccw(low)); W = [np.concatenate([on(O, K.grow(lo, -g), z)[:], on(O, K.grow(lo, -g), z)[:1]]) for g, z in ((0, .0004), (.0010, -.0060), (.0040, -.0900))]; K.towards(grid(np.array(W), 'trim', 0x0f0f0f, name='cubby', smooth=40), on(O, [(0, -.030, -.03)])[0]); plate(K.ccw(K.grow(lo, -.0035)), .001, 'soft', 0x0b0b0b, at(O, 0, 0, -.0900), name='cubby'); s.part('trim', SATIN, name='black panel')
    K.radio(RADIO, *RADIO_SIZE, 'cassette', body=0x20201f, glow_=0x7dffb0, name_='STEREO', sub='AUTO REVERSE'); hvac(at(F, 0, .0790)); gears(at(F, -.0820, -.1010))
    # a row of slots under the climate's cover for the inner air
    if S.LEVEL: K.legend('TWIN CAM', .0040, at(F, 0, 0), .0700, -.0960, 0x62605f, 'trim', space=1.2)


def hvac(M):
    """The heating: a row of keys, below them two levers in slots with their print."""
    w, h = .1780, .0640; o = np.array(rect(w, h, .0055, q(1, 3, 7))); K.ringband(M, [(K.grow(o, .0014), -.0006), (K.grow(o, .0010), .0016), (o, .0020), (K.grow(o, -.0010), .0010), (K.grow(o, -.0012), .0002)], 'trim', 0x444241, name='climate'); plate(K.ccw(K.grow(o, -.0008)), .0012, 'trim', 0x232322, at(M, 0, 0, -.0006), name='climate'); F = at(M, 0, 0, .0010); X = [-.0745, -.0490, -.0255, .0045, .0205, .0365, .0525, .0685]; Y = .0145
    for i, x in enumerate(X):
        kw = .0195 if i == 0 else .0170 if i < 3 else .0145; T = at(F, x, Y); plate(rect(kw, .0215, .0016, q(1, 2, 4)), .0032, 'trim', 0x333231 if i else 0x444241, T, r=.0007, seg=q(1, 1, 3), name='climate'); I = at(T, 0, 0, .0034)
        if i: K.bar(I, 0, .0076, kw * .44, .0014, 0xffb24a if i in (1, 4) else 0x62605f, 'glow' if i in (1, 4) else 'trim')
        if i == 0: K.legend('COVE', .0052, I, 0, 0, 0xb9bbbf, 'trim')
        elif i == 1: K.legend('A/C', .0066, I, 0, -.0020, PRINT)
        elif i == 5: K.icon('feet', .0085, I, 0, -.0020, PRINT)
        else: K.icon({2: 'recirc', 3: 'face', 4: 'feet', 6: 'defrost', 7: 'defrost'}[i], .0085, I, 0, -.0020, PRINT)
    if S.LEVEL: K.icon('fan', .0062, F, -.0790, -.0046, PRINT); [K.legend(t, .0052, F, x, -.0046, PRINT) for t, x in (('OFF', -.0680), ('1', -.0570), ('2', -.0440), ('3', -.0320), ('4', -.0200), ('COLD', .0010), ('HOT', .0780))]
    n = 14; x0, x1 = .0125, .0690; mixc = lambda t: (int(lerp(0x2f, 0xe8, t)) << 16) | (int(lerp(0x7f, 0x3a, t)) << 8) | int(lerp(0xe6, 0x2c, t)); [K.bar(F, x0 + (x1 - x0) * (i + .5) / n, -.0046, (x1 - x0) / n + .0001, .0034 - .0020 * abs((i + .5) / n - .5) * 0, mixc(ease((i + .5) / n)), 'glow') for i in range(n)]
    for x, l, k in ((-.0480, .0660, -.62), (.0420, .0700, -.42)): plate(rect(l, .0056, .0014, q(1, 2, 4), x=x, y=-.0175), .0004, 'gloss', 0x050505, F, name='slot'); xk = x + k * l / 2; box((xk, -.0175, .0050), (.0135, .0125, .0100), 'trim', 0x363534, r=.0022, seg=q(1, 2, 4), M=F, name='slider'); K.bar(at(F, 0, 0, .0102), xk, -.0175, .0022, .0078, PRINT)


def gears(M):
    """The pattern of the five gears, printed on the panel."""
    if not S.LEVEL: return
    dx, t = .0062, .0009; K.ribbon([[(x, -.0052), (x, .0052)] for x in (-dx, 0, dx)] + [[(-dx, 0), (dx, 0)]], t, M, PRINT); [K.legend(k, .0056, M, x, y, PRINT) for k, x, y in (('1', -dx, .0092), ('3', 0, .0092), ('5', dx, .0092), ('2', -dx, -.0092), ('4', 0, -.0092), ('R', dx, -.0092))]


def bulkhead():
    """What closes the footwells behind the dashboard."""
    for x0, x1 in ((.120, S.XIN + .02), (-S.XIN - .02, -.120)): K.towards(grid(np.array([[(x, y, z) for x in (x0, x1)] for y, z in ((.720, .795), (.560, .800), (.380, .850), (.150, .920))]), 'soft', 0x1a1a19, name='bulkhead'), (0, .6, 0))
    for sg in (1, -1): K.towards(grid(np.array([[(sg * x, S.FLOOR - .004 + (x - .60) * .10, z) for x in (.600, S.XIN + .040)] for z in (.250, .940)]), 'soft', 0x1a1a19, name='bulkhead'), (0, .9, .5))     # under the gap between sill and door


def cabin():
    """Everything in front of you that stays still."""
    s, _ = main_skin(); bulkhead(); cluster(s); under(); stack(); K.column(SATIN + 0x040404, (), key_side=1, tag=None, low=.92); [stalk(sg) for sg in (-1, 1)]; K.facing(GAME['dials'] + GAME['screens'])


def stalk(sg):
    """One of the two thick round levers on the column: a thin neck out of its slot, a cone with the print, a turning end. sg -1 the lamps, 1 the wipers."""
    W = K.wheel_frame(); a, b = Vector((sg * .0480, .0060, -.0780)), Vector((sg * .1610, .0190, -.0540)); d = (b - a).normalized(); up = Vector((0, 0, 1)); up = (up - d * up.dot(d)).normalized(); M = W @ Matrix.Translation(a) @ Matrix((( *(d.cross(up)), ), (*up,), (*d,))).transposed().to_4x4(); L = (b - a).length; n = q(8, 18, 40); M = M if M.to_3x3().determinant() > 0 else M @ Matrix.Diagonal((-1, 1, 1, 1))
    lathe([(.0052, 0), (.0052, .0160), (.0066, .0180), (.0082, .0300), (.0112, L * .72), (.0118, L * .735)], n, 'trim', 0x2b2a2a, M, name='stalk', smooth=50); lathe([(.0110, L * .735), (.0110, L * .748)], n, 'trim', 0x0e0d0c, M, name='stalk'); lathe([(.0112, L * .748), (.0121, L * .755), (.0125, L * .97), (.0118, L), (.0100, L + .0022), (0, L + .0026)], n, 'trim', 0x333231, M, name='stalk', smooth=50)
    F = W @ Matrix.Translation(a) @ Matrix(((*(d * sg),), (*(up.cross(d * sg)),), (*up,))).transposed().to_4x4()
    for ic, t, r in (('blinkl', .60, .0101), ('high', .84, .0125)) if sg < 0 else (('wipe', .60, .0101), ('rear', .84, .0125)): K.icon(ic, .0095, at(F, sg * L * t, 0, r + .0003), 0, 0, PRINT)


# ------------------------------------------------------------------------------------------------ steering wheel

HUB = [(0, .0470), (.0250, .0440), (.0480, .0325), (.0690, .0190), (.0850, .0060), (.0835, -.0180), (.0780, -.0440), (.0600, -.0520), (.0440, -.0630), (.0330, -.0780), (.0265, -.0940)]     # right half of the pad


def limb(P, W, H, name='spoke'):
    """A padded arm in leather: along P (x, y, z) a rounded section, W half wide and H half thick; both ends lie hidden."""
    n, m = q(6, 14, 44), q(8, 14, 36); t = np.linspace(0, 1, n); k = np.linspace(0, 1, len(P)); L = np.array([[float(pchip(k, [p[j] for p in P])(v)) for j in range(3)] for v in t]); w, h = [np.array([float(pchip(k, A)(v)) for v in t]) for A in (W, H)]; d = np.gradient(L, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; side = np.stack([-d[:, 1], d[:, 0], 0 * d[:, 0]], 1); side /= np.linalg.norm(side, axis=1)[:, None]; up = np.cross(d, side); up *= np.sign(up[:, 2])[:, None]
    a = np.linspace(0, TAU, m, endpoint=False); e = .74; G = np.array([[L[i] + side[i] * w[i] * np.sign(math.cos(b)) * abs(math.cos(b)) ** e + up[i] * h[i] * np.sign(math.sin(b)) * abs(math.sin(b)) ** e for b in a] for i in range(n)]); p = grid(G, 'leather', HIDE, wrap=True, name=name, smooth=75); K.outward_ring(p, G); return L, side, up, w, h


def wheel():
    """The wheel; its hide is smooth, so it takes the plain soft skin and not the punched leather."""
    with gather() as g: _wheel()
    for p in g:
        if p.slot == 'leather': p.slot = 'soft'


def _wheel():
    """Thick black leather, three broad arms that flow into the rim, a soft pad like a shield, the cruise control's keys on the right arm."""
    RIM.cover([(0, 138, 'leather', HIDE), (138, 180, 'leather', HIDE)], stitch=THREAD)
    for sg in (-1, 1):
        L, side, up, w, h = limb([(sg * .0660, -.0170, -.0040), (sg * .1000, -.0240, -.0060), (sg * .1300, -.0320, -.0040), (sg * .1560, -.0405, -.0010), (sg * .1740, -.0460, .0000)], [.0255, .0225, .0205, .0290, .0520], [.0125, .0120, .0118, .0125, .0125])
        if S.LEVEL:  # the seam along the arm's lower edge runs on from the rim's
            for e in (-1, 1): c = L + side * (w * .965)[:, None] * e + up * (h * .30)[:, None]; K.thread(c[q(0, 3, 9):q(0, -3, -7)], up[0] * .5 + side[0] * e * .8, THREAD, gap=.0050, ln=.0036)
    limb([(0, -.0800, -.0050), (0, -.1080, -.0080), (0, -.1330, -.0050), (0, -.1580, -.0010), (0, -.1760, 0)], [.0260, .0240, .0235, .0330, .0560], [.0125, .0120, .0118, .0125, .0125])
    o = np.array(K.ccw(K.mirrored(HUB))); o = np.array(rounded([tuple(p) for p in o], .0060, q(1, 2, 4))); F = K.hubpad(o, .0150, 0, .0085, .0085, HIDE, seam_=False, back=.030)
    # the cruise control
    M = board_on((.1150, -.0275, .0078), -.245); p = rounded([(-.0265, -.0095), (.0265, -.0095), (.0265, .0095), (-.0265, .0095)], .0092, q(2, 5, 10)); plate(p, .0030, 'trim', 0x1b1b1a, at(M, 0, 0, -.0012), r=.0010, seg=q(1, 2, 3), name='cruise'); Q = at(M, 0, 0, .0016); lathe([(.0078, 0), (.0076, .0014), (.0066, .0018), (0, .0016)], q(12, 24, 48), 'trim', 0x333231, at(Q, -.0172, 0), name='cruise'); plate(rounded([(-.0078, -.0076), (.0250, -.0076), (.0250, .0076), (-.0078, .0076)], .0074, q(2, 5, 10)), .0017, 'trim', 0x333231, Q, r=.0006, name='cruise')
    if S.LEVEL: Z = at(Q, 0, 0, .0020); K.legend('CANCEL', .0034, Z, -.0172, 0, PRINT); [K.legend(k, .0036, Z, x, y, PRINT) for k, x, y in (('RESUME', .0008, .0022), ('ACCEL', .0008, -.0022), ('SET', .0170, .0022), ('COAST', .0170, -.0022))]; K.ribbon([[(.0092, -.0060), (.0092, .0060)]], .0004, Z, 0x0e0d0c, 'trim')
    K.legend('COVE', .0118, F, 0, -.0350, 0x2b2a2a, 'leather', fat=.02, space=1.1, depth=.0007, name='badge'); K.legend('92', .0085, F, 0, -.0480, 0x2b2a2a, 'leather', fat=.03, depth=.0007, name='badge')
    n = q(16, 32, 72); lathe([(.052, -.050), (.058, -.040), (.058, -.026), (.040, -.018)], n, 'trim', 0x20201f, name='boss')


def board_on(p, a):
    """A board on the wheel, its x turned by a."""
    return Matrix.Translation(p) @ Matrix.Rotation(a, 4, 'Z')
