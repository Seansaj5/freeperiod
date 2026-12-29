"""The Cove 92's dashboard and steering wheel: a violet-grey Japanese dash of the early nineties.

A level, padded slab runs from door to door. On it stands the binnacle: a hood over two dials that wraps round the driver at both ends and
ends there in two pods full of buttons, a finger's length behind the wheel's rim. A flat stack with radio, equaliser and sliders in the middle,
zigzag velour in front of the passenger. Tools: art/kit/dash.py. The numbers in GAME are where the live pictures hang (notes/pipeline.md).
"""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import dash as K
from kit.dash import q, on, at, board, rect, disc

EX, EY, EZ = S.EYE
PAD, FACE, PANEL, LOWER, HIDE = 0x6d6272, 0x4c4351, 0x252129, 0x5a505f, 0x3a343d          # padding, the flat band, inserts, kneeboard, the wheel's leather
TEAL, PINK, SATIN = 0x7dffe6, 0xff5588, 0x9aa1ab

# ---- where things are
D = board((EX, .8885, .412), 0, .36)                      # the instruments
C = board((-.004, .690, .350), -.12, .36)                 # the centre stack
DIAL_R, DIAL_X = .0525, .0765
PIC_H = DIAL_R / .45; PIC_W = PIC_H * 512 / 232           # the 'retro' picture this belongs to: dials at -+.24 w, -.02 h
POD_X = .2135
RADIO, RADIO_SIZE = at(C, 0, .0370, .0026), (.178, .050)
RIM = K.Rim(r=.177, tube=.0138, sq=2, flat=0, grip=.05, thumb=.6)


def _crop(name, x, l, b, r, t):
    """A piece of the picture, hung so that its dial comes to lie at x on the instruments' board."""
    cx = {'left': .26, 'right': .74, 'digits': .5}[name]
    M = at(D, x + ((l + r) / 2 - cx) * PIC_W, .02 * PIC_H + ((b + t) / 2 - .5) * PIC_H); return K.glass(M, (r - l) * PIC_W, (t - b) * PIC_H, crop=(l, b, r, t))


GAME = dict(
    dials=[_crop('left', -DIAL_X, .050, .025, .470, .935), _crop('right', DIAL_X, .530, .025, .950, .935), _crop('digits', 0, .430, .235, .570, .765)],
    screens=[K.radio_glass(RADIO, *RADIO_SIZE)], rim=RIM.game(), light=2.0)


# ------------------------------------------------------------------------------------------------ the slab from door to door

FOOT = (0, .177, .355, .497, .603, .66, .71)              # the foot of the windscreen, from the body's own glass
FOOT_Z, FOOT_Y = pchip(FOOT, (.929, .917, .877, .821, .773, .745, .721)), pchip(FOOT, (.829, .828, .831, .839, .845, .848, .848))
lerp = lambda a, b, t: a + (b - a) * t
bend = lambda x: .050 * float(ease((abs(x) / S.XIN - .50) / .50))


def section(x):
    a, e = abs(x), bend(x); fz, fy = FOOT_Z(a), FOOT_Y(a)
    return [(fy - .017, fz + .060), (fy - .003, fz + .006, .02), (.862, .610 - e, .10), (.8680, .436 - e, .018), (.8420, .425 - e, .010), (.8365, .440 - e, .004),
            (.7520, .425 - e, .004), (.7450, .404 - e, .007), (.7340, .398 - e, .012), (.640, .420 - e, .035), (.585, .480 - e, .035), (.560, .800)]


def face(x, v=0.0):
    """A board on the flat band, v metres above its middle."""
    return board((x, .7942 + v, .4325 - bend(x) + v * .177), -math.copysign(1, x) * .0, .175)


def slab():
    X = np.linspace(-S.XIN, S.XIN, 15); s, _, _ = K.across(section, X, n=q(15, 35, 87), arc=q(2, 3, 6), seg=q(1, 2, 4)); top = K.top_view()
    for x, w in ((.6560, .078), (-.6170, .112)): V = face(x); K.bore(s, V, rect(w, .056, .005)); K.boxvent(V, w, .056, 5, q(3, 5, 7), tip=-.20, frame_=('trim', PANEL), blade=0x34313f, wheel=x < 0)
    # slots along the glass, for the doors' windows too, and the lines the padding is sewn along
    for a, b in ((-.560, -.070), (.070, .560)): K.defroster(s, a, b, lambda x: FOOT_Z(abs(x)) - .040, .024, col=0x2b2836)
    for sg in (1, -1): K.demister(s, sg * .640, .600, .070, .040, col=0x2b2836)
    if S.LEVEL:
        for a, b in ((.105, .698), (-.698, -.105)): P, N = s.trace([(x, .8690, .462 - bend(x)) for x in np.linspace(a, b, 60)], q(10, 50, 170)); K.seam(P + N * .0002, N, rows=1, side=1, w=.0040, col=PINK)
    glovebox(s); knees(s)
    m = lambda f: f.calc_center_median(); kind = lambda c: 0 if c.y > .8395 else 1 if c.y > .7485 else 2
    for i, (slot, col, name) in enumerate((('soft', PAD, 'pad'), ('trim', FACE, 'band'), ('soft', LOWER, 'kneeboard'))): s.part(slot, col, name=name, where=lambda f: kind(m(f)) == i)
    return s


def velour(s):
    """The strip of zigzag cloth in front of the passenger, in a thin frame, with the car's name on a plate."""
    from kit import trim as T
    trim = S.piece('trim'); T.wear(trim.LOOK); T.fill = trim.fill; x0, x1, y0, y1 = -.545, -.128, .7610, .8285; us, vs = np.linspace(0, x1 - x0, 33), np.linspace(0, y1 - y0, 7)
    c = T.Cloth(us, vs, [[s.ahead(x1 - u, y0 + v)[:] for u in us] for v in vs], S.EYE); o = rounded([(0, 0), (us[-1], 0), (us[-1], vs[-1]), (0, vs[-1])], .006, q(1, 2, 5)); trim.fill(c, o, trim.LOOK, name='dash cloth', scale=.62)
    P, N = c.at(np.concatenate([o, o[:1]]), .0004); K_ = [(-.0022, -.001), (.0022, -.001), (.0016, .0016), (-.0016, .0016)]; sweep(P[:-1], K_, 'trim', PANEL, up=N[:-1], closed=True, name='cloth frame')
    B = s.board((-.4720, .7705, .43)); B = at(B, 0, .0040, .0052); plate(rect(.112, .0200, .003), .0030, 'trim', PANEL, B, r=.0008, name='nameplate'); K.legend('COVE 92', .0128, at(B, 0, 0, .0030), -.0170, 0, PINK, 'gloss', shear=.28, fat=.02, space=1.08, depth=.0006); K.legend('TURBO', .0076, at(B, 0, 0, .0030), .0370, -.0012, 0xc9cdd4, 'trim', shear=.28, space=1.1, depth=.0004)


def glovebox(s):
    v = View((0, 0, 1), (0, 1, 0)); v.u = Vector((-1, 0, 0)); L = rounded([(.150, .7285), (.655, .7285), (.640, .625), (.158, .625)], [.008, .008, .020, .020], q(1, 4, 8)); K.lid(s, L, v, 'soft', LOWER, name='glovebox')
    M = s.board((-.400, .700, .41)); K.latch(at(M, 0, 0, .0006), 'paddle', .086, .022, col=0x5d5870)


def knees(s):
    """Left of the column: a coin box, the bonnet's lever, a row of three switches."""
    v = View((0, 0, 1), (0, 1, 0)); v.u = Vector((-1, 0, 0))
    M = s.board((.625, .690, .40)); plate(rect(.092, .046, .006), .0050, 'trim', PANEL, at(M, 0, 0, -.0014), r=.0012, name='coinbox'); plate(rect(.050, .008, .0035, y=.010), .0030, 'trim', 0x4a465c, at(M, 0, 0, .0036), r=.0010, name='coinbox')
    H = s.board((.560, .620, .43)); plate(rect(.050, .022, .005), .0030, 'trim', 0x15141b, at(H, 0, 0, -.0010), r=.0008, name='release'); plate(rect(.042, .014, .004, y=-.002), .0065, 'trim', 0x3b384a, K.tipped(at(H), .18), r=.0016, seg=q(1, 2, 3), name='release')


# ------------------------------------------------------------------------------------------------ the binnacle

# along the hood from its middle to an end: five corners (to the side, y, z[, radius[, bow]]): foot on the slab, shoulder, crest, lip, turned in
HALF = [
    (.00, [(0, .850, .700), (0, .9600, .530, .06), (0, .9860, .402, .013), (0, .9690, .3895, .006), (0, .9640, .428)]),
    (.30, [(.072, .850, .695), (.072, .9595, .528, .06), (.072, .9850, .398, .013), (.072, .9680, .3855, .006), (.072, .9630, .424)]),
    (.55, [(.138, .850, .672), (.137, .9530, .512, .06), (.136, .9780, .383, .013), (.135, .9610, .3705, .006), (.135, .9560, .408)]),
    (.72, [(.190, .850, .635), (.185, .9400, .480, .05), (.182, .9640, .352, .013), (.180, .9475, .3400, .006), (.180, .9430, .376)]),
    (.84, [(.228, .850, .590), (.219, .9250, .446, .05), (.215, .9470, .322, .013), (.212, .9310, .3100, .006), (.211, .9270, .346)]),
    (.93, [(.259, .850, .545), (.247, .9030, .415, .04), (.243, .9230, .300, .013), (.237, .9095, .2885, .006), (.235, .9060, .324)]),
    (1.00, [(.270, .846, .500), (.260, .8720, .395, .03), (.2570, .8840, .290, .012), (.2465, .8800, .2790, .006), (.2430, .8790, .314)]),
    (1.08, [(.269, .838, .460), (.259, .8420, .382, .03), (.2555, .8420, .286, .012), (.2455, .8450, .2750, .006), (.2420, .8460, .310)]),
    (1.16, [(.250, .826, .455), (.244, .8190, .375, .03), (.2400, .8120, .283, .012), (.2350, .8240, .2725, .006), (.2320, .8275, .308)]),
    (1.24, [(.205, .822, .455), (.205, .8130, .375, .03), (.2050, .8060, .285, .012), (.2050, .8190, .2745, .006), (.2050, .8225, .310)]),
    (1.32, [(.166, .822, .455), (.166, .8130, .378, .03), (.1660, .8060, .292, .012), (.1660, .8190, .2815, .006), (.1660, .8225, .316)])]


def shell():
    """The hood and the skins of both pods in one piece."""
    mk = lambda sg: [(sg * u, [(EX + sg * c[0], *c[1:]) for c in cs]) for u, cs in HALF]; st = mk(-1)[::-1] + mk(1)[1:]
    us = np.unique(np.round(np.concatenate([np.linspace(-1.32, 1.32, q(25, 59, 165))]), 5)); G, corner = K.net(st, us, arc=q(2, 4, 8), seg=q(1, 3, 6)); s = K.Sheet([G], (EX, 1.6, -.4)); s.part('soft', PAD, name='binnacle')
    if S.LEVEL: P, N = s.trace([corner(u, 2) + (corner(u, 1) - corner(u, 2)) * .24 for u in np.linspace(-.985, .985, 160)], q(40, 90, 330)); K.seam(P + N * .0002, N, rows=1, w=.0040, col=PINK)
    return corner


def dials(corner):
    """The well under the hood: walls down to a dark board with two cans and a small window for the digits."""
    n = q(5, 11, 30); t = np.linspace(-1, 1, n * 2 - 1); us = np.linspace(-.70, .70, 200); xs = np.array([corner(u, 4)[0] - EX for u in us]); hood_ = lambda dx: corner(float(np.interp(dx, xs, us)), 4)
    low = np.array([(EX + .166 * k, .8225, .384 - .068 * abs(k) ** 2.6) for k in t]); up = lambda sg: np.array([(EX + sg * .166, lerp(.8225, .9440, k), lerp(.316, .3860, k ** 1.5)) for k in np.linspace(0, 1, n)]); top = np.array([hood_(.166 * k) for k in t]); L_, R_ = up(1), up(-1); L_[-1], R_[-1] = top[-1], top[0]
    mouth = np.concatenate([low[::-1][:-1], R_[::1][:-1] * 1, top[:-1], L_[::-1][:-1]])          # from the driver's left below, to the right, up, back over the top
    # the same walk on the board (x to the driver's right)
    a = .1480; lo = [(k * a, -.0640) for k in t]; rt = [(a, y) for y in np.linspace(-.0640, .0560, n)]; tp = [(-k * a, .0560 + .0120 * (1 - abs(k) ** 3)) for k in t]; lt = [(-a, y) for y in np.linspace(.0560, -.0640, n)]
    out = np.array(lo[:-1] + rt[:-1] + tp[:-1] + lt[:-1]); K.well(mouth, D, out, .0090, 'soft', 0x1a1822, name='well'); w = .0042
    win = rect(.0360, .0640, .004, q(1, 3, 5), y=.0002); K.mask(D, K.grow(out, .002), [disc(DIAL_R + w * .7, q(20, 48, 128), sg * DIAL_X, 0) for sg in (-1, 1)] + [win], t=.0090, col=0x14131b, r=.0004, name='mask')
    for sg in (-1, 1): K.can(at(D, sg * DIAL_X), DIAL_R, .0125, ('trim', 0x5a5670), w, lip_=0x2f9488)
    F = at(D, 0, 0, .0090); K.ringband(F, [(K.grow(win, .0020), -.0002), (K.grow(win, .0016), .0012), (K.grow(win, .0004), .0012), (K.grow(win, -.0004), -.004), (K.grow(win, -.0004), -.0086)], 'gloss', 0x0b0a10, name='mask'); plate(K.grow(win, .001), .0005, 'gloss', 0x050608, at(D, 0, 0, -.0025), name='mask')
    for i, k in enumerate(('blinkl', 'high', 'blinkr')): K.icon(k, .0078, at(F, 0, 0, .0002), (i - 1) * .0125, .0400 + .0030 * abs(i - 1), (0x2d7f5c, 0x3a5f9a, 0x2d7f5c)[i], 'trim')
    for i, k in enumerate(('oil', 'engine', 'battery')): K.icon(k, .0074, at(F, 0, 0, .0002), (i - 1) * .0140, -.0400 - .0030 * abs(i - 1), (0x84363e, 0x80622a, 0x84363e)[i], 'trim')
    for sg in (-1, 1):  # four little gauges' worth of lamps in the outer corners: here just blind windows
        plate(rounded([(sg * .1385, -.056), (sg * .1190, -.056), (sg * .1385, -.036)], .002, 2)[::-1 if sg > 0 else 1], .0006, 'gloss', 0x201d28, F, name='mask')
    # the lower edge, from pod to pod, and what is under it
    prof = rounded([(-.0060, -.0085), (.0075, -.0085), (.0075, .0045), (-.0060, .0045)], .004, q(1, 2, 5)); sweep(low + (0, -.0045, -.0040), prof, 'soft', PAD, up=(0, 1, 0), name='binnacle'); m = low + (0, -.0120, 0); K.towards(grid(np.array([m, np.stack([m[:, 0], m[:, 1] - .004, np.full(len(m), .455)], 1)]), 'soft', FACE, name='binnacle'), (EX, .2, 0))


def pods():
    """The ends of the binnacle: buttons within a finger's reach of the rim."""
    for sg in (1, -1):
        P = board((EX + sg * .2085, .8730, .3030), sg * .17, .16); o = rounded([(-.0400, -.0560), (.0400, -.0560), (.0400, .0560 - .006 * sg), (-.0400, .0560 + .006 * sg)], .010, q(1, 3, 6)); plate(o, .0040, 'trim', PANEL, at(P, 0, 0, -.0040), r=.0008, name='podface')
        F = at(P, sg * -.0010, -.0010, 0); names = ('lamp', 'fog', 'rear') if sg > 0 else ('hazard', 'mirror', 'fan')
        try_ = [k for k in names]
        K.keys(at(F, 0, .0050, 0), try_, .0520, .0178, .0022, cols=1, high=.0052, col=0x3a3649, lamps=(0,) if sg > 0 else (), lamp=TEAL, size=.0110, r=.0030)
        # a drum below them: the lamps' switch left, the dials' brightness right
        T = at(F, 0, -.0390, .0010); plate(rect(.0520, .0170, .003), .0030, 'trim', 0x15141b, at(T, 0, 0, -.0026), r=.0008, name='podface'); W = T @ Matrix.Rotation(PI / 2, 4, 'Y'); K.ridged(W, .0072, -.0210, .0210, q(16, 26, 60), 'trim', 0x4d485f, h=.10, name='drum')
        K.bar(at(T, 0, 0, .0076), .0, 0, .0020, .0085, TEAL if sg > 0 else PINK, 'glow', name='drum')


# ------------------------------------------------------------------------------------------------ the centre stack

def equaliser(M, w, h):
    """A graphic equaliser: seven sliders in slots, a small lit spectrum beside them, two buttons."""
    K.plate(rect(w, h, .0030, q(1, 2, 4)), .010, 'trim', 0x1c1a24, at(M, 0, 0, -.0060), r=.0014, seg=q(1, 2, 3), name='equaliser'); F = at(M, 0, 0, .0041); ups = (.55, .30, -.05, -.30, -.10, .28, .62); x0 = -w / 2 + .021; step = .0145; H = h * .30
    plate(rect(step * 7 + .004, h - .010, .002, x=x0 + 3 * step), .0004, 'gloss', 0x0d0c12, F, name='equaliser')
    for i, t in enumerate(ups):
        x = x0 + i * step; plate(rect(.0026, H * 2.15, .0010, x=x), .0003, 'trim', 0x040406, at(F, 0, 0, .0005), name='slot'); plate(rect(.0098, .0052, .0010), .0058, 'trim', 0x55516a, at(F, x, t * H, .0004), r=.0010, name='slider'); K.bar(at(F, 0, 0, .0064), x, t * H, .0090, .0011, (PINK if i in (0, 6) else TEAL), 'glow', name='slider')
        if S.LEVEL: [K.bar(at(F, 0, 0, .0006), x + step * .5, k * H * .92, .0024 if k else .0040, .0005, 0x8d89a0, 'trim') for k in (-1, -.5, 0, .5, 1) if i < 6]
    x1 = x0 + 7 * step - .001; W = w / 2 - .006 - x1; G = at(F, x1 + W / 2, .0050, 0); plate(rect(W, h * .52, .0016), .0005, 'gloss', 0x07090a, G, name='spectrum'); n = 7
    for i, k in enumerate((5, 6, 4, 3, 4, 5, 3)):
        for j in range(6 if S.LEVEL else 0): K.bar(at(G, 0, 0, .0007), (i - 3) * W / 7.6, (j - 2.5) * h * .075, W / 10.5, h * .046, (0x35d9a8 if j < 4 else 0xff5a72) if j < k else 0x12302c, 'glow' if j < k else 'trim', name='spectrum')
    K.keys(at(F, x1 + W / 2, -h * .295, 0), ['EQ', 'BASS'], W * .47, h * .20, W * .04, high=.0026, lamps=None, size=.0040, col=0x3a3649)


def stack():
    """From the vents down to the ashtray."""
    s = K.stack(at(C, 0, -.002), .206, .196, .322, .16, r=.012, slot='soft', col=PAD, name='stack'); V = [at(C, sg * .0490, .1200, 0) for sg in (-1, 1)]
    for M in V: K.bore(s, M, rect(.086, .050, .004)); K.boxvent(M, .086, .050, 5, q(3, 5, 7), tip=-.12, turn=-.16, frame_=('trim', PANEL), blade=0x34313f)
    s.part('soft', PAD, name='stack')
    o = rounded([(-.0945, -.1560), (.0945, -.1560), (.0945, .0890), (-.0945, .0890)], .006, q(1, 3, 6)); plate(o, .0030, 'trim', PANEL, at(C, 0, 0, -.0008), r=.0008, name='stackpanel'); F = at(C, 0, 0, .0022)
    K.keys(at(F, 0, .0765, 0), ['rear', 'hazard', 'lock', 'fan'], .0420, .0160, .0032, high=.0040, lamps=(0,), lamp=AMBER_, size=.0100, col=0x3a3649)
    K.radio(RADIO, *RADIO_SIZE, 'cassette', body=0x1c1a24, glow_=0x6dff9a, name_='TELSTAR', sub='AUTO REVERSE'); equaliser(at(C, 0, -.0160, .0062), .178, .0460); K.climate(at(C, 0, -.0715, .0016), .178, .0560, 'sliders', body=0x1c1a24, z=.0034)
    K.ashtray(at(F, 0, -.1280, 0), .164, .0440, body=0x35314a)


AMBER_ = 0xffb04a


def cube():
    """A little block of scented jelly stuck to the dash, and a digital clock in a hump of the padding."""
    M = place((-.205, .8655, .560), ry=.45); a = .0185
    plate(rect(a * 2.3, a * 2.3, .006), .0030, 'trim', 0xe9e6ef, M @ Matrix.Rotation(-PI / 2, 4, 'X'), r=.0010, name='freshener'); box((0, .0030 + a, 0), (a * 2, a * 2, a * 2), 'gloss', 0x1fae9f, r=.0045, seg=q(1, 2, 4), M=M, name='freshener')
    box((0, .0052 + a * 2, 0), (a * 1.72, .0050, a * 1.72), 'trim', 0xf2eff6, r=.0018, seg=q(1, 1, 3), M=M, name='freshener')
    for ry in (PI, -PI / 2, PI / 2) if S.LEVEL else (): K.legend('AQUA', .0098, M @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Translation((0, .0035 + a, a + .0003)), 0, 0, 0xf4fffd, 'trim', shear=.2, fat=.02, name='freshener')
    o = K.mirrored([(0, .0300), (.040, .0290), (.0560, .0180), (.0640, -.004), (0, -.004)]) if False else None
    B = board((0, .8790, .4740), 0, .30); w, h = .092, .030; O = lambda g, z, k=1.0: on(B, [(x, y if y < 0 else y * k) for x, y in K.grow(rounded([(-w / 2, -h * .70), (w / 2, -h * .70), (w / 2 - .008, h / 2), (-w / 2 + .008, h / 2)], .006, q(1, 3, 6)), g)], z)
    rows = [O(-.0060, -.004), O(-.0050, .0030), O(-.0030, .0058), O(0, .0058), O(.0026, .0030), O(.0034, -.004), O(.0050, -.050, .55), O(.0050, -.105, .05)]; K.towards(grid(np.array([np.concatenate([r, r[:1]]) for r in rows]), 'soft', PAD, name='clock', smooth=60), (0, 1.6, -.5)); plate(rect(w - .010, h * .82, .003, y=-.0025), .0010, 'gloss', 0x07090a, at(B, 0, 0, .0006), name='clock')
    K.legend('5:28', .0165, at(B, 0, 0, .0020), 0, -.0030, 0x6dff9a, 'glow', space=1.12, name='clock')


def cabin():
    """Everything in front of you that stays still."""
    s = slab(); velour(s); dials(shell()); pods(); stack(); cube(); K.column(FACE, ('light', 'wiper'), tip=0x2b2836, style='cone', key_side=1, tag=PINK, stitch=0xffffff); K.facing(GAME['dials'] + GAME['screens'])


# ------------------------------------------------------------------------------------------------ steering wheel

def wheel():
    """A slim, round three-spoke wheel: flat satin spokes with a slot in each, a small padded hub, a pink band at the top of the rim."""
    RIM.cover([(0, 4.5, 'leather', PINK), (4.5, 180, 'leather', HIDE)], stitch=PINK)
    for d in (98, 180, 262): K.spoke(RIM, d, .046, .034, .82, .0036, 'metal', 0x8e94a0, holes=1, hole=.27, shape='slot', r0=.036, z0=-.026, z1=-.003, bev=.0010)
    n = q(20, 40, 96); lathe([(.0610, -.030), (.0625, -.022), (.0600, -.0120), (.0530, -.0050), (.0450, -.0022), (.0390, -.0016), (.0385, -.0030)], n, 'leather', HIDE, name='hub', smooth=60); lathe([(.0630, -.0262), (.0600, -.0560), (.0480, -.0640)], n, 'trim', PANEL, name='boss')
    if S.LEVEL: a = np.linspace(0, TAU, 160); c = np.stack([np.cos(a), np.sin(a)], 1); K.thread(np.concatenate([c * .0500, np.full((160, 1), -.0036)], 1), np.concatenate([c * .3, np.ones((160, 1))], 1), PINK)
    lathe([(.0385, -.0040), (.0382, .0006), (.0366, .0016), (.0352, .0010), (.0350, -.0006)], n, 'metal', SATIN, name='horn'); lathe([(.0350, -.0004), (.0320, .0008), (0, .0022)], n, 'gloss', 0x14121c, name='horn'); badge(at(Matrix.Identity(4), 0, 0, .0022), .0250)


def badge(M, r):
    """The car's sign: a wave under a low sun, the same as on its nose."""
    K.legend('92', r * 1.02, M, 0, r * .16, PINK, 'gloss', shear=.22, fat=.03, depth=.0008, name='badge')
    for k, col in ((0, TEAL), (1, 0xffffff)):
        P = [(x, -r * (.42 + .22 * k) + r * .09 * math.sin(x / r * 5.0 + .5)) for x in np.linspace(-r * (.78 - .16 * k), r * (.78 - .16 * k), q(8, 16, 34))]; K.ribbon([P], r * .085, at(M, 0, 0, .0004), col, 'gloss', name='badge')
