"""The Zuffen GT3 RS's dashboard and steering wheel: one long level line from door to door with a recessed step under it, a ledge of bare carbon, the instruments in a
free-standing black oval with a real rev counter in the middle, a clock on top of the dash, the screen let into the step, five toggles and two slim vents below it.
The wheel is round, in suede, with a yellow mark on top, a double lower spoke and four round knobs. js/dials/gt3rs.js draws what is alive; GAME says where it hangs."""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import dash as K
from kit import trim as T
from kit.dash import q, on, at, board, rect, disc, grow, ccw

EX, EY, EZ = S.EYE; XI = S.XIN
PAD, HIDE, SUEDE, PLASTIC, PIANO = 0x424244, 0x3f3f41, 0x3d3d3f, 0x303032, 0x0c0c0e          # the top, the leather, the suede, hard parts, black glass
RED, YELLOW, ALU, SATIN, WHITE, CARB = 0xc4141c, 0xe9c31c, 0xa4a8ae, 0x6f737a, 0xe9ebee, 0xe0ccad

# ---- where the glass is
D = board((EX, .8830, .4550), 0, .36); R0 = .0535                                        # the instruments' board; radius of the rev counter's glass
PW, PH = .1460, .1040; PX = .1270                                                       # the two digital panes, and how far their middles are from it
C = board((-.012, .9620, .5080), -.36, .30); RC = .0275                                  # the clock on top of the dash
UP = board((-.0100, .8260, .5080), -.05, .10); UW, UH = .2560, .0960                     # the 10.9 inch screen
RIM = K.Rim(r=.1790, tube=.0166, sq=2.0, flat=0, grip=.12, thumb=.9)
GAME = dict(dials=[K.glass(D, R0 * 2, None, .0002, crop=(0, 0, .5, 1)), K.glass(C, RC * 2, None, .0002, crop=(.5, 0, 1, 1))],
            screens=[K.glass(at(D, -PX, 0), PW, PH, .0002, show='left'), K.glass(at(D, PX, 0), PW, PH, .0002, show='right'), K.glass(at(D, .0165, -.0245), .0400, .0260, .0006, show='digits'), K.glass(UP, UW, UH, .0004, show='middle')],
            rim=RIM.game(), light=3.0)
for g in GAME['dials']: g['round'] = True

FOOT_Z = pchip([0, .179, .357, .500, .608, .665, .715], [.797, .785, .749, .701, .657, .629, .609])                      # the foot of the windscreen, from the body's own glass
FOOT_Y = pchip([0, .179, .357, .500, .608, .665, .715], [.894, .895, .898, .903, .908, .910, .910])


def ends(x, frm): return float(ease((abs(x) / XI - frm) / (1 - frm)))
def nose(x): return .4780 - .0460 * ends(x, .52) ** 1.3                 # where the front edge of the top runs
def crest(x): return .9260 + .0100 * ends(x, .55)                       # and how high


LIP, STEP, LEDGE, UNDER = -.0500, -.1460, -.1500, -.1680                 # heights under the crest: end of the pad, foot of the recess, the carbon ledge from .. to
def lane(X, dy, dz): return np.array([(x, crest(x) + dy, nose(x) + dz) for x in X])
def front_view(): v = View((0, 0, 1), (0, 1, 0)); v.u = Vector((-1, 0, 0)); return v


def nap(k=.075, p=None):
    """Suede is never one even tone: brushed one way here, the other way there."""
    p = p or Part.all[-1]
    if S.LEVEL: V = np.asarray(p.V, float); f = lambda a, b, c, d: np.sin(V[:, 0] * a + V[:, 1] * b + V[:, 2] * c + d); n = f(31, 17, 23, .4) + f(-19, 41, 37, 1.9) * .8 + f(67, -29, 53, 4.1) * .6 + f(-88, 71, -97, 2.2) * .45 + f(151, 133, 119, .9) * .3; p.C = p.C * (1 + k * np.clip(n / 1.6, -1, 1))[:, None]
    return p


# ------------------------------------------------------------------------------------------------ the dashboard, from the top down

def top():
    """The padded top with its long front edge, two flat vents beside the clock, slots along the glass."""
    fy, fz = (lambda x: float(FOOT_Y(abs(x)))), (lambda x: float(FOOT_Z(abs(x))) - .010)
    sec = lambda x: [(fy(x) - .012, fz(x) + .003), (crest(x) - .0060, min(nose(x) + .150, fz(x) - .030), .08), (crest(x), nose(x) + .030, .030), (crest(x) - .0150, nose(x), .018), (crest(x) + LIP + .0050, nose(x) + .0050, .010), (crest(x) + LIP, nose(x) + .0600)]
    s, corner, _ = K.across(sec, seg=q(1, 3, 7), arc=q(2, 5, 10)); K.defroster(s, -.44, .44, lambda x: fz(x) - .050, .017); [K.demister(s, sg * .630, .520, .060, .034) for sg in (1, -1)]
    view = K.top_view()
    for x in (.082, -.106):  # flat vents that lie in the top, left and right of the clock
        o = rounded([(x - .040, nose(x) + .040), (x + .040, nose(x) + .040), (x + .040, nose(x) + .082), (x - .040, nose(x) + .082)], .005, q(1, 2, 5)); s.hole(o, view, depth=.016, slot='trim', col=0x0c0d0f, roll=.0022)
        for i in range(q(3, 5, 7)): z = nose(x) + .040 + .042 * (i + .5) / q(3, 5, 7); y = crest(x) - .0040 - .030 * max(0, z - nose(x) - .035); box((x, y - .0020, z), (.0790, .0016, .0042), 'trim', PLASTIC, r=.0005, seg=1, name='top vent')
    if S.LEVEL:
        P, N = s.trace([(x, crest(x) - .001, nose(x) + .022) for x in np.linspace(XI * .985, -XI * .985, 90)], q(10, 70, 260)); K.seam(P + N * .0002, N, rows=2, w=.0050, col=RED)
    s.part('leather', PAD, name='dash top', smooth=60)


def step():
    """The recess under the pad, dark, and the ledge of bare carbon along its foot."""
    sec = lambda x: [(crest(x) + LIP + .003, nose(x) + .0600), (crest(x) + LIP - .008, nose(x) + .0480, .006), (crest(x) + STEP + .004, nose(x) + .0380, .006), (crest(x) + STEP, nose(x) + .0300)]
    s, _, _ = K.across(sec, seg=q(1, 2, 4), arc=q(1, 2, 4)); s.part('leather', HIDE, name='step', smooth=40)
    sec = lambda x: [(crest(x) + STEP + .0010, nose(x) + .0420), (crest(x) + LEDGE + .0030, nose(x) - .0020, .0040), (crest(x) + UNDER + .0020, nose(x) - .0060, .0050), (crest(x) + UNDER - .0020, nose(x) + .0300)]
    b, _, _ = K.across(sec, seg=q(1, 2, 5), arc=q(1, 3, 6)); b.part('carbon', CARB, name='carbon ledge', smooth=40); X = np.linspace(XI * .985, -XI * .985, 61)
    sweep(K.even(lane(X, UNDER - .0010, -.0035), q(9, 31, 91)), [(-.0010, -.002), (.0010, -.002), (.0012, .0006), (0, .0014), (-.0012, .0006)], 'metal', SATIN, up=(0, .2, -1), name='bright line', smooth=40)
    for sg in (1, -1):  # an upright vent at each end of the step
        x = sg * .632; M = board((x, crest(x) - .0970, nose(x) + .0330), -sg * .10, .06); K.boxvent(M, .0860, .0660, slats=q(3, 5, 5), uprights=q(2, 5, 6), frame_=('trim', PLASTIC), blade=0x34363a, tab=SATIN, wheel=False, r=.007)
    if S.LEVEL: M = board((-.420, crest(.42) - .1290, nose(.42) + .0375), 0, .04); K.legend('GT3 RS', .0150, M, col=0xb9bdc4, slot='metal', shear=.22, fat=.01, space=1.12, depth=.0006)


def screen():
    """The middle screen: a slab of black glass let into the step."""
    o = rect(UW + .0260, UH + .0060, .0050, q(1, 3, 6)); F = at(UP, 0, 0, -.0060); h = rect(UW, UH, .0014, 1)
    K.ringband(UP, [(grow(o, .0002), -.030), (grow(o, .0002), -.0016), (grow(o, -.0008), .0002)], 'gloss', 0x141518, name='screen'); plate(ccw(grow(o, -.0006)), .0014, 'gloss', PIANO, at(UP, 0, 0, -.0012), r=.0002, holes=[ccw(h)[::-1]], name='screen'); plate(ccw(grow(h, .001)), .0004, 'gloss', 0x050608, at(UP, 0, 0, -.0016), name='screen')


def lower():
    """Suede and leather under the ledge: the middle block with toggles and vents, the glovebox, the knee roll."""
    y = lambda x, d: crest(x) + d; z = nose
    sec = lambda x: [(y(x, UNDER + .0010), z(x) + .030), (y(x, UNDER - .0040), z(x) + .0040, .0060), (y(x, -.2000), z(x) + .0040, .030), (y(x, -.2650), z(x) + .0240, .050), (y(x, -.3300), z(x) + .0760, .030), (y(x, -.3480), z(x) + .230)]
    s, _, _ = K.across(sec, seg=q(1, 3, 6), arc=q(2, 4, 8)); v = front_view()
    L = rounded([(.170, .7440), (.690, .7480), (.672, .6320), (.182, .6240)], [.008, .008, .020, .018], q(1, 4, 8)); K.lid(s, L, v, 'soft', SUEDE, name='glovebox')
    if S.LEVEL: M = s.board((-.440, .7180, .47)); plate(rect(.0900, .0130, .0040), .0024, 'gloss', PIANO, at(M, 0, 0, -.0006), r=.0006, name='latch'); plate(rect(.0780, .0062, .0026), .0044, 'metal', SATIN, at(M, 0, .0010, -.0004), r=.0010, seg=q(1, 1, 3), name='latch')
    for a, b in ((XI * .985, .150), (-.150, -XI * .985)):
        if S.LEVEL: P, N = s.trace([(x, y(x, -.1960), z(x)) for x in np.linspace(a, b, 60)], q(10, 40, 130)); K.seam(P + N * .0002, N, rows=2, w=.0046, col=RED)
    if S.LEVEL:  # left of the column: the light switch and the start knob, a turning handle where a key would be
        M = s.board((.640, .7200, .45)); K.knob(M, .0190, .0130, 'ribbed', col=0x232427, collar=SATIN); M = s.board((.565, .7230, .45)); K.knob(M, .0165, .0200, 'pointer', col=0x232427, collar=SATIN, turn=.5)
    s.part('soft', SUEDE, name='lower', smooth=60); nap()


def block():
    """Under the screen: five toggles in a row, and the two slim vents in one black frame."""
    M = board((-.0100, crest(0) - .1890, nose(0) - .0060), -.05, .06); W = .1420
    plate(ccw(rounded([(-W, -.0580), (W, -.0580), (W + .004, .0165), (-W - .004, .0165)], .0070, q(1, 3, 6))), .0160, 'trim', PLASTIC, at(M, 0, 0, -.0150), r=.0020, seg=q(1, 1, 3), name='block'); F = at(M, 0, 0, .0010)
    plate(rect(.2500, .0200, .0040), .0012, 'gloss', PIANO, at(F, 0, .0030, 0), r=.0003, name='toggles')
    for i in range(5):  # aluminium flap switches
        T_ = at(F, (i - 2) * .0460, .0030, .0012) @ Matrix.Rotation(-.22, 4, 'X'); plate(rect(.0310, .0125, .0022), .0052, 'metal', ALU, at(T_, 0, 0, .0006), r=.0014, seg=q(1, 1, 3), name='toggles')
        if S.LEVEL: K.legend(('ESC', 'TC', 'DRS', 'LIFT', 'EXH')[i], .0052, at(T_, 0, .0005, .0060), 0, -.0002, 0x15161a, 'trim')
    for sg in (-1, 1):
        V = at(F, sg * .0660, -.0310, 0); o = rect(.1240, .0290, .0050, q(1, 3, 6)); plate(ccw(o), .0008, 'trim', 0x0a0b0c, V, name='vents')
        for i in range(q(2, 3, 3)): yy = (i - (q(2, 3, 3) - 1) / 2) * .0086; box((0, yy, .0030), (.1120, .0016, .0060), 'trim', 0x35373b, r=.0006, seg=1, M=V, name='vents')
        K.ringband(V, [(grow(o, .0014), 0), (grow(o, .0012), .0062), (o, .0068), (grow(o, -.0010), .0058), (grow(o, -.0012), 0)], 'metal', SATIN, name='vents', smooth=40); box((sg * -.020, 0, .0066), (.0100, .0140, .0040), 'metal', SATIN, r=.0012, M=V, name='vents')


# ------------------------------------------------------------------------------------------------ instruments and clock

def oval(w, h, k=2.0): a = np.linspace(0, TAU, q(28, 60, 140), endpoint=False); r = h; return [(math.copysign(1, math.cos(t)) * (w - r) + r * math.cos(t), r * math.sin(t)) for t in a]


def instruments():
    """The free-standing black oval: a shell round it, a real collar round the rev counter, dark glass over the two panes."""
    W, H = .2060, .0600; o = oval(W, H); K.ringband(D, [(grow(o, -.012), -.0560), (grow(o, .0010), -.0420), (grow(o, .0044), -.0060), (grow(o, .0048), .0080), (grow(o, .0030), .0110), (grow(o, .0006), .0100), (o, .0060), (grow(o, -.0006), -.0010)], 'trim', PLASTIC, name='cluster', smooth=60)
    hole = disc(R0 + .0026); panes = [[(sg * x, y) for x, y in rounded([(.0560, -PH / 2 + .001), (.1540, -PH / 2 + .001), (.1985, -.030), (.1985, .030), (.1540, PH / 2 - .001), (.0560, PH / 2 - .001)], [.002, .030, .024, .024, .030, .002], q(1, 4, 8))] for sg in (1, -1)]
    plate(ccw(grow(o, .0004)), .0012, 'gloss', 0x060708, at(D, 0, 0, -.0034), name='cluster'); K.can(D, R0, high=.0070, ring_=('metal', 0x3c4047), wide=.0032, cone=0x0b0c0e, lip_=None)
    K.hood(D, K.arch(.4260, .0820, 3.4, -.0140), thick=.0100, front=.0480, back=.0950, slope=.60, slot='leather', col=PAD, r=.0045, stitch=RED if S.LEVEL else None, drop=.10)
    box((0, -.0560, -.0400), (.1500, .0600, .0500), 'trim', PLASTIC, r=.010, seg=q(1, 2, 4), M=D, name='cluster foot'); K.column(PLASTIC, ('light', 'wiper'), style='modern')


def clock():
    """The clock in its pod, looking a little towards the driver."""
    n = q(20, 44, 110); lathe([(RC + .0002, -.0040), (RC + .0008, .0040), (RC + .0030, .0060), (RC + .0052, .0050), (RC + .0064, .0010), (RC + .0066, -.0100), (RC + .0040, -.0260), (RC - .0080, -.0400), (0, -.0460)], n, 'trim', PLASTIC, C, name='clock', smooth=60)
    lathe([(RC + .0004, .0036), (RC + .0012, .0050), (RC + .0024, .0060)], n, 'metal', ALU, C, name='clock'); lathe([(RC + .0008, -.0002), (0, -.0002)], n, 'gloss', 0x060708, C, name='clock')
    p = C.translation; sweep(spline([(p.x + .002, p.y - .018, p.z + .014), (p.x + .001, p.y - .032, p.z + .020), (p.x, p.y - .046, p.z + .022)], q(1, 3, 5)), rounded([(-.022, -.016), (.022, -.016), (.022, .016), (-.022, .016)], .010, q(1, 3, 5)), 'trim', PLASTIC, up=(0, 0, 1), name='clock foot')
    if S.LEVEL: tube(on(C, [((RC + .0040) * math.cos(a), (RC + .0040) * math.sin(a), -.030) for a in np.linspace(.4, PI - .4, 12)]), .0012, 'trim', 0x17181b, n=4, name='clock')


def cabin():
    """Everything in front of you that stays still."""
    top(); step(); screen(); lower(); block(); instruments(); clock(); K.facing(GAME['dials'] + GAME['screens'])


# ------------------------------------------------------------------------------------------------ steering wheel

KNOBS_ = [(-.0900, -.0400, 'DAMP', RED), (-.0620, -.0760, 'TC', 0x3b3d42), (.0900, -.0400, 'DIFF', RED), (.0620, -.0760, 'MODE', YELLOW)]


def shield(M, k=1.0):
    """A plain shield with a Z."""
    o = lambda f: ccw(rounded([(-.0140 * f * k, .0170 * f * k), (.0140 * f * k, .0170 * f * k), (.0140 * f * k, -.0030 * f * k), (0, -.0190 * f * k), (-.0140 * f * k, -.0030 * f * k)], [.002, .002, .010, .002, .010], q(1, 3, 8)))
    plate(o(1), .0018, 'metal', 0xb9bec6, M, r=.0004, name='badge'); plate(o(.86), .0021, 'gloss', 0x9d1019, M, name='badge'); K.legend('Z', .0230 * k, at(M, 0, .0010 * k, .0022), col=0xe8ebef, slot='metal', fat=.05, depth=.0008)


def wheel():
    """Round, in suede: a yellow mark at twelve, two arms with key pads, a double lower spoke, four round knobs beside the hub."""
    RIM.cover([(0, 1.9, 'leather', YELLOW), (1.9, 52, 'suede', SUEDE), (52, 124, 'suede', SUEDE), (124, 180, 'suede', SUEDE)], stitch=RED)
    lathe([(0, .0200), (.026, .0196), (.044, .0172), (.0555, .0110), (.0600, .0030), (.0605, -.0080), (.0560, -.0280), (.0440, -.0400), (0, -.0420)], q(18, 44, 110), 'leather', HIDE, Matrix.Identity(4), name='hub', smooth=60)
    if S.LEVEL: tube([(.0480 * math.cos(a), .0480 * math.sin(a), .0158) for a in np.linspace(0, TAU, q(12, 40, 90), endpoint=False)], .0006, 'soft', 0x131416, n=4, closed=True, name='hub')
    shield(at(Matrix.Identity(4), 0, .0010, .0196))
    K.arm([(.0440, .0180, -.0120, .0190), (.0850, .0150, -.0060, .0185), (.1300, .0110, -.0010, .0170), (.1680, .0080, .0010, .0150)], 'trim', 0x26272a, shine=None)
    for sg in (1, -1):
        F = at(Matrix.Identity(4), 0, 0, -.0030); o = ccw([(sg * x, y) for x, y in rounded([(.0640, .0010), (.1440, .0020), (.1490, .0210), (.0660, .0290)], .0050, q(1, 3, 6))]); plate(o, .0072, 'gloss', 0x111214, F, r=.0014, seg=q(1, 1, 3), name='pad')
        P = at(F, sg * .0900, .0145, .0072); K.rocker(P, .0200, .0190, 'plus', 'minus', col=0x232427, ink=WHITE)
        if S.LEVEL:
            for i, k in enumerate(('phone', 'voice') if sg < 0 else ('next', 'prev')): plate(rect(.0140, .0085, .0014), .0016, 'trim', 0x232427, at(F, sg * .1220, .0195 - i * .0105, .0072), r=.0004, name='key'); K.icon(k, .0064, at(F, sg * .1220, .0195 - i * .0105, .0090), 0, 0, WHITE)
        # one of the two lower spokes, and the plate they meet in
        L = spline([(sg * .0220, -.0440, -.0120), (sg * .0180, -.0850, -.0070), (sg * .0140, -.1300, -.0020), (sg * .0120, -.1690, .0010)], q(2, 4, 10)); sweep(L, rounded([(-.0068, -.0060), (.0068, -.0060), (.0068, .0014), (.0044, .0040), (-.0044, .0040), (-.0068, .0014)], [.001, .001, .0016, .0014, .0014, .0016], q(1, 2, 4)), 'trim', 0x26272a, up=(0, 0, 1), name='spoke', smooth=45)
    plate(ccw(rounded([(-.0190, -.1720), (.0190, -.1720), (.0165, -.1420), (-.0165, -.1420)], .0030, q(1, 2, 4))), .0060, 'metal', 0x4b4e54, at(Matrix.Identity(4), 0, 0, -.0020), r=.0014, seg=q(1, 1, 3), name='spoke')
    if S.LEVEL: K.legend('GT3 RS', .0062, at(Matrix.Identity(4), 0, -.1560, .0042), col=0xd9dce1, slot='metal', shear=.2, space=1.1)
    for x, y, w, col in KNOBS_:  # suspension, traction, differential, mode
        n = q(14, 30, 72); M = at(Matrix.Identity(4), x, y, -.0040); a = Vector((x, y, 0)); b = a.normalized() * .050; sweep([(b.x, b.y, -.0160), ((a.x + b.x) / 2, (a.y + b.y) / 2, -.0120), (a.x, a.y, -.0100)], rounded([(-.0110, -.0050), (.0110, -.0050), (.0110, .0050), (-.0110, .0050)], .0030, q(1, 2, 4)), 'trim', 0x232427, up=(0, 0, 1), name='knob arm')
        lathe([(.0158, -.0120), (.0160, -.0020), (.0150, .0004), (.0136, .0010)], n, 'trim', 0x1c1d20, M, name='knob'); K.knob(at(M, 0, 0, .0004), .0125, .0100, 'ribbed', col=0x2c2d31, cap=('gloss', 0x15161a), mark=WHITE, collar=SATIN if col != RED else RED, turn=.35 * (1 if x > 0 else -1))
        if S.LEVEL: tube([(x + .0143 * math.cos(t), y + .0143 * math.sin(t), -.0028) for t in np.linspace(0, TAU, q(8, 24, 50), endpoint=False)], .0007, 'gloss', col, n=4, closed=True, name='knob'); K.legend(w, .0034 if len(w) > 2 else .0044, at(M, 0, 0, .0112), 0, -.0004, WHITE)


def paddle(sg): K.paddle(sg, h=.082, slot='carbon', col=CARB, inlay=('carbon', CARB))
