"""The Zuffen GT2 RS's dashboard and wheel: a black wraparound cowl over five round instruments that overlap, the rev counter in the middle and in front; a screen in a console that
rises to meet the dashboard, with its rows of keys and the selector; a stopwatch clock on top; a small round wheel in red and black suede. Tools: art/kit/dash.py. js/dials/gt2rs.js draws the pictures."""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import dash as K
from kit.dash import q, on, at, board, rect, disc

EX, EY, EZ = S.EYE; XE = S.XIN - .012
HIDE, SOOT, NIGHT, SATIN, RED, THREAD, WEAVE = 0x3b3938, 0x2f2e2d, 0x131315, 0x9a9da2, 0x8e1a1f, 0xc9222a, 0xa39d95      # WEAVE: carbon takes the sky's blue in the game, this warms it
TOP, NOSE = .925, .470                                                  # crest and front edge of the dashboard
D = board((EX, .8960, .4300), 0, .30)                                   # the instruments' board: middle of the rev counter
# place on the board (x to the driver's right), radius, how far in front, and the middle and radius in the picture
PX = (960, 420); DIALS = dict(tach=(0, 0, .0505, .0120), speed=(-.0905, -.0100, .0445, .0060), info=(.0905, -.0100, .0445, .0060), oil=(-.1550, -.0260, .0345, 0), water=(.1550, -.0260, .0345, 0))
PIC = dict(tach=(480, 160, 150), speed=(190, 140, 130), info=(770, 140, 130), oil=(90, 345, 72), water=(870, 345, 72), clock=(480, 365, 52))
CLOCK, CR = board((.0, .9850, .5350), -.18, .34), .0290
RIM = K.Rim(r=.1800, tube=.0165, sq=2, flat=0, thumb=.5)


def plane(n, M, r): u, v, p = PIC[n]; return {**K.glass(M, 2 * r), 'crop': [round((u - p) / PX[0], 5), round(1 - (v + p) / PX[1], 5), round((u + p) / PX[0], 5), round(1 - (v - p) / PX[1], 5)]}


# ---- the console's spine, seen from the side: from under the vents down the slope and back between the seats
SP = np.array(spline([(.8620, .4800), (.7900, .4480), (.7000, .3560), (.6320, .2050), (.6010, .0300), (.5900, -.1500), (.5880, -.3000)], 24)); SV = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(SP, axis=0).T))])
def slope(v, x=0.0, d=0.0):
    """A board lying on the console, v metres down its spine: x to the driver's right, y up the slope."""
    f = lambda u: np.array([np.interp(u, SV, SP[:, 0]), np.interp(u, SV, SP[:, 1])]); a, b = f(max(0, v - .004)), f(min(SV[-1], v + .004)); t = (b - a) / np.hypot(*(b - a)); p = f(v); return frame((x, float(p[0] - t[1] * d), float(p[1] + t[0] * d)), (-1, 0, 0), (0, float(-t[0]), float(-t[1])))


SCREEN, SW, SH = slope(.1180, 0, .0040), .1560, .0880
GAME = dict(dials=[plane(n, at(D, x, y, z + .0005), r) for n, (x, y, r, z) in DIALS.items()] + [plane('clock', CLOCK, CR)], screens=[K.glass(SCREEN, SW, SH, show='middle')], rim=RIM.game(), light=2.8)


def hug(x): return .075 * float(ease((abs(x) - .40) / .30))             # both ends come round to the people


def upper():
    fz, fy = K.screenfoot(); arch_ = lambda x: .030 * float(ease((.230 - abs(x - EX)) / .080))
    def sec(x):
        n = NOSE - hug(x); c = TOP + arch_(x) * .3
        return [(float(fy(x)) - .005, float(fz(x)) + .004), (c - .004, n + .200, .10), (c, n + .040, .035), (c - .018, n, .016), (c - .060, n + .020, .010), (.8100, n + .030, .008), (.7300, n + .020, .020), (.6600, n + .050, .030), (.6100, n + .110, .02), (.5900, n + .300)]
    s, _, _ = K.across(sec, xs=np.linspace(-XE, XE, 25), n=q(25, 51, 111), seg=q(1, 2, 4), arc=q(2, 4, 8)); K.defroster(s, -.54, .54, lambda x: float(fz(x)) - .085, .020)
    if S.LEVEL:
        for sg in (1, -1): P, N = s.trace([(x, TOP - .008, NOSE - hug(x) + .010) for x in np.linspace(sg * XE * .99, EX + .21 if sg > 0 else -XE * .99, 60 if sg > 0 else 2)], q(8, 60, 160)) if sg > 0 else s.trace([(x, TOP - .008, NOSE - hug(x) + .010) for x in np.linspace(EX - .21, -XE * .99, 90)], q(8, 80, 220)); K.seam(P + N * .0002, N, rows=2, w=.0040, col=THREAD)
    vents = [(s.board((sg * .6150, .8330, NOSE - .05)), .0920, .0560) for sg in (1, -1)]
    for M, w, h in vents: K.bore(s, M, rect(w, h, .012))
    v = View((0, 0, 1), (0, 1, 0)); v.u = Vector((-1, 0, 0)); K.lid(s, rounded([(.200, .7220), (.610, .7220), (.590, .6340), (.215, .6340)], [.008, .010, .016, .016], q(1, 4, 8)), v, 'soft', 0x4a4b4d, name='glovebox'); s.part('soft', HIDE, name='dash', smooth=60)
    for M, w, h in vents: K.boxvent(M, w, h, slats=4, uprights=6, frame_=('metal', SATIN), r=.012)
    # the carbon strip with its metal plate before the passenger, and the short one beside the wheel
    for a, b in ((-.150, -.545), (.575, .690)):
        P = [s.board((x, .7800, NOSE)) for x in np.linspace(a, b, q(5, 13, 31))]; sweep([on(M, [(0, 0, .0006)])[0] for M in P], rounded([(-.0170, -.002), (.0170, -.002), (.0160, .0020), (-.0160, .0020)], .0012, q(1, 2, 3)), 'carbon', WEAVE, up=np.array([K.up_of(M) for M in P]), name='strip', smooth=40)
    M = s.board((-.3450, .7800, NOSE)); K.nameplate(at(M, 0, 0, .0030), 'GT2 RS', .0110, w=.0900, h=.0170, slot='metal', col=SATIN)
    L = s.board((-.4000, .7120, NOSE + .03)); plate(rect(.0520, .0160, .005, q(1, 3, 5)), .0040, 'metal', SATIN, L, r=.001, name='latch')
    # light switch and ignition, left of the wheel
    K.knob(at(s.board((.5900, .7350, NOSE)), 0, 0, .001), .0190, .0140, 'pointer'); K.startbutton(at(s.board((.5480, .7000, NOSE)), 0, 0, .001), .0135, 0x1b1b1d, words=('ENGINE', 'START'), halo=0x8a8d92)


def cluster():
    """Five deep collars that overlap, the middle one in front; the panel behind them, the cowl over them, the column below."""
    o = rounded([(-.197, -.0720), (.197, -.0720), (.193, .0080), (.120, .0520), (.060, .0680), (-.060, .0680), (-.120, .0520), (-.193, .0080)], [.02, .02, .03, .04, .04, .04, .04, .03], q(2, 4, 8)); plate(K.ccw(np.asarray(o)), .004, 'soft', NIGHT, at(D, 0, 0, -.0060), name='cluster panel')
    for n, (x, y, r, z) in DIALS.items():
        M = at(D, x, y, z); K.can(M, r, high=.0100 if n == 'tach' else .0080, ring_=('metal', 0x6d7075), wide=.0034, cone=0x17181a, floor=0x101012); lathe([(r + .0030, -.0010), (r + .0030, -z - .0050)], q(18, 40, 96), 'soft', 0x1d1d1f, M, name='bezel')
    K.hood(D, [(-.205, -.050), (-.200, -.005), (-.176, .030), (-.120, .062), (-.060, .078), (0, .082), (.060, .078), (.120, .062), (.176, .030), (.200, -.005), (.205, -.050)], thick=.014, front=.062, back=.15, slot='soft', col=HIDE, stitch=THREAD); K.column(SOOT, ('light', 'wiper', 'cruise'), tip=SATIN)


def chrono():
    n = q(18, 40, 96); r = CR; lathe([(r + .0075, -.040), (r + .0080, .0040), (r + .0064, .0084), (r + .0034, .0088), (r + .0010, .0060), (r + .0003, -.0010), (0, -.0012)], n, 'soft', 0x242425, CLOCK, name='clock', smooth=50); lathe([(r + .0033, .0082), (r + .0020, .0092), (r + .0011, .0066)], n, 'metal', SATIN, CLOCK, name='clock')
    p = CLOCK.translation; lathe([(.056, 0), (.050, .006), (.042, .020), (.034, .042)], n, 'soft', HIDE, frame((p.x, TOP - .006, p.z + .024), (1, 0, 0), (0, 0, -1)), name='clock foot', smooth=70)


def console():
    """The rising console: a padded edge in carbon on both sides, a flat bed between them, everything let into it."""
    hw = lambda v: .1220 - .016 * float(ease(v / .30)); V = np.linspace(0, SV[-1], q(10, 26, 70)); rows = []
    for v in V:
        M = slope(v); w = hw(v); half = [(w - .020, .0000), (w - .016, .0050), (w - .006, .0060), (w, .0010), (w + .003, -.0120)]; f = [on(M, [(x, 0, z)])[0] for x, z in [(-x, z) for x, z in half[::-1]] + half]; low = lambda p, sg: (p[0] - sg * .006, S.FLOOR + .02, p[2]); rows.append([low(f[0], -1)] + [tuple(p) for p in f] + [low(f[-1], 1)])
    R = np.array(rows, float); K.towards(grid(R[:, 5:7], 'soft', SOOT, name='console bed'), (0, 1.6, -.5))
    for a, b in ((1, 6), (6, 11)): K.towards(grid(R[:, a:b], 'carbon', WEAVE, name='console edge', smooth=50), (0, 1.6, -.5))
    for i, sg in ((slice(0, 2), 1), (slice(10, 12), -1)): K.towards(grid(R[:, i], 'soft', HIDE, name='console side'), (R[len(R) // 2, 0 if sg > 0 else -1, 0] * 6, .5, 0))
    # vents, screen, disc slot
    for x in (-.0500, .0500): K.boxvent(slope(.0340, x, .0010), .0860, .0400, slats=3, uprights=5, frame_=('metal', SATIN), r=.006)
    K.screen(at(SCREEN, 0, 0, -.0005), SW, SH, 'middle', 'sunk', body=('gloss', 0x0d0d0f)); B = lambda v, x=0.0: slope(v, x, .0006); box((0, 0, 0), (.120, .0030, .002), 'trim', 0x08080a, r=0, M=B(.1720), name='disc slot')
    # radio: two knobs with keys between them; climate: two rockers and a row of keys
    for x in (-.0800, .0800): K.knob(B(.1960, x), .0115, .0130, 'ribbed', collar=SATIN)
    K.keys(B(.1890), ['TUNER', 'MEDIA', 'NAV', 'MAP'], .0290, .0110, size=.0045, lamps=None); K.keys(B(.2030), ['SOURCE', 'PHONE', 'CAR', 'OPT'], .0290, .0110, size=.0045, lamps=None)
    for x in (-.0790, .0790): K.rocker(B(.2380, x), .0230, .0300)
    K.keys(B(.2320), ['fan', 'defrost', 'recirc', 'ac'], .0270, .0130, lamps=(0,)); K.keys(B(.2480), ['seat', 'face', 'feet', 'rear'], .0270, .0130, lamps=())
    # the selector: a plate with two red stripes, a silver stem, suede cheeks
    M = B(.3350); plate(rect(.0780, .1080, .010, q(1, 3, 6)), .0022, 'metal', 0x7f8287, M, r=.0008, name='selector'); plate(rect(.0140, .0860, .004, q(1, 2, 4)), .0006, 'gloss', 0x0b0b0d, at(M, 0, 0, .0020), name='selector')
    for x in (-.0250, .0250): box((x, 0, .0024), (.0040, .1020, .0004), 'soft', RED, r=0, M=M, name='selector')
    [K.legend(t, .0070, at(M, .0150, y, .0025), 0, 0, 0xf2f4f7) for t, y in (('P', .036), ('R', .018), ('N', 0), ('D', -.018), ('M', -.036))]; K.legend('GT2 RS', .0080, at(B(.3990), 0, 0, .0010), 0, 0, 0xd8dade)
    T = at(M, 0, -.0140, 0); tube(spline(on(T, [(0, -.004, .002), (0, .002, .030), (0, .012, .060), (0, .020, .088)]), q(1, 2, 5)), lambda u: (.0125 - .0030 * math.sin(PI * min(1, u * 1.3)), .0090), 'metal', 0xc2c5ca, n=q(8, 14, 30), name='selector')
    H = at(T, 0, .0190, .0760) @ Matrix.Rotation(-.20, 4, 'X'); K.pillow(rounded([(-.0190, -.0250), (.0190, -.0250), (.0170, .0270), (-.0170, .0270)], .012, q(2, 4, 8)), H, .0330, 'soft', 0x2b2a2a, r=.011, dome=.005)
    plate(rounded([(-.0070, -.0235), (.0070, -.0235), (.0085, .0240), (-.0085, .0240)], .006, q(1, 3, 6)), .0014, 'metal', SATIN, at(H, 0, 0, .0372), name='selector')
    # two rows of keys behind it, then the tray
    K.keys(B(.4300), ['hazard', 'lock'], .0300, .0130, lamps=()); K.keys(B(.4520), ['wing', 'exhaust', 'SPORT'], .0330, .0145, lamps=(1,), size=.0055); K.keys(B(.4690), ['DAMP', 'ESC', 'TC'], .0330, .0145, lamps=(), size=.0055)
    K.ringband(B(.5250), [(rect(.1500, .0700, .012), .0010), (rect(.1440, .0640, .010), -.0040), (rect(.1380, .0580, .008), -.0220)], 'soft', NIGHT, name='tray')


def cabin(): upper(); cluster(); chrono(); console(); K.facing(GAME['screens'])


# ------------------------------------------------------------------------------------------------ steering wheel: its own frame, x right, y up, z to the driver

def wheel():
    SUEDE, BLACK = 0x9c1c22, 0x2e2d2c; RIM.cover([(0, 1.6, 'soft', 0xe2b21c), (1.6, 48, 'suede', BLACK), (48, 180, 'suede', SUEDE)], stitch=THREAD); n = q(24, 48, 128)
    lathe([(.0400, -.046), (.0620, -.038), (.0720, -.016), (.0735, -.004), (.0700, .0060), (.0560, .0130)], n, 'soft', BLACK, name='hub', smooth=60); lathe([(.0560, .0126), (.0552, .0150), (.0536, .0158), (.0520, .0132)], n, 'metal', SATIN, name='hub ring', smooth=50); lathe([(.0520, .0134), (.0500, .0154), (.0320, .0180), (0, .0190)], n, 'soft', BLACK, name='airbag', smooth=60)
    shield(Matrix.Translation((0, 0, .0186)), .0135)
    for d in (90, 180, 270):  # three open carbon frames with their screws
        R = Matrix.Rotation(-math.radians(d - 90), 4, 'Z'); w0, w1 = (.0270, .0190) if d != 180 else (.0230, .0160); o = np.asarray(rounded([(.0560, -w0), (.1640, -w1), (.1640, w1), (.0560, w0)], .006, q(1, 3, 6))); i = np.asarray(rounded([(.0780, -w0 + .0100), (.1480, -w1 + .0080), (.1480, w1 - .0080), (.0780, w0 - .0100)], .006, q(1, 3, 6))); M = R @ Matrix.Translation((0, 0, -.0040))
        plate(K.ccw(o), .0050, 'carbon', WEAVE, M, r=.0010, seg=q(1, 1, 3), holes=[K.ccw(i)[::-1]], name='spoke')
        for x, y in ((.0680, w0 - .0070), (.0680, -w0 + .0070), (.1560, w1 - .0055), (.1560, -w1 + .0055)): K.screw(M @ Matrix.Translation((x, y, .0052)), .0032)


def shield(M, h):
    """The maker's badge: a plain shield with a Z."""
    o = rounded([(-.80 * h, h), (.80 * h, h), (.80 * h, -.15 * h), (0, -1.1 * h), (-.80 * h, -.15 * h)], [h * .1, h * .1, h * .4, h * .1, h * .4], q(1, 3, 6)); plate(K.ccw(np.asarray(o)), .0012, 'metal', 0xc3c8d0, M, r=.0003, name='badge'); K.legend('Z', h * 1.3, at(M, 0, 0, .0014), 0, -.05 * h, 0x101013, 'gloss', fat=.02)


def paddle(sg): K.paddle(sg, slot='carbon', col=WEAVE, inlay=('carbon', WEAVE))
