"""The Atlas XR's dashboard and steering wheel: upright, like the front of a ship's bridge.

A thick roll of navy leather runs from door to door; under it stands a wall of open-pore walnut with square vents and, in front of the passenger, a grab handle
bolted on. In the middle a tower comes forward: a wide screen in a bolted frame, three round gauges between two knurled knobs, a row of toggles behind hoops.
Below everything saddle leather. Two dials share one hood.
Tools: art/kit/dash.py. The numbers in GAME are where the live pictures hang (notes/pipeline.md)."""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import dash as K
from kit.dash import q, on, at, board, rect, disc
from cars.atlas.front import sign

EX, EY, EZ = S.EYE; XI = S.XIN
NAVY, SADDLE, DEEPSADDLE, PLASTIC, PIANO = 0x232f46, 0x8f644a, 0x6d4630, 0x23252b, 0x0b0b0e       # leathers, hard parts, black glass
WALNUT, THREAD, SATIN, STEEL, AMBER = 0x54402f, 0xe0bd8d, 0xa9aeb7, 0x767c86, 0xffa21f

D = board((EX, 1.1930, .6120), 0, .32); DW = .2760; DH = DW * 232 / 512                           # the instruments: two dials, digits between them
C = board((0, .9850, .6200), 0, .15); CW, CH = .3260, .3340                                    # the face of the tower in the middle
SC = at(C, 0, .0840, .0060); SW = .2760; SH = SW * 190 / 384                                      # its screen
GR = .0225; GV = -.0420; GX = (-.0500, 0, .0500)                                                  # the three round gauges: radius, height on the tower, places
RIM = K.Rim(r=.190, tube=.0180, sq=2.36, flat=0, grip=.12, thumb=1.0)
ROUND = [K.glass(at(C, x, GV, .0030), GR * 2, GR * 2, show=k, round=True) for x, k in zip(GX, ('oil', 'clock', 'water'))]
GAME = dict(dials=K.glass(D, DW, DH), screens=[K.glass(SC, SW, SH, show='nav')] + ROUND, rim=RIM.game(), light=2.0)

FOOT_Z = pchip([0, .204, .409, .573, .695, .761, .818], [1.139, 1.131, 1.115, 1.095, 1.075, 1.063, 1.051])     # the foot of the windscreen, from the body's own glass
FOOT_Y = pchip([0, .204, .409, .573, .695, .761, .818], [1.116, 1.116, 1.113, 1.117, 1.126, 1.131, 1.131])


def ends(x, frm): return float(ease((abs(x) / XI - frm) / (1 - frm)))
def nose(x): return .6700 - .0600 * ends(x, .50) ** 1.3                # the front of the roll: it comes round to the people at the doors
def crest(x): return 1.1400 + .0060 * ends(x, .60)


ROLL, WOOD0, WOOD1, LOW0 = -.0420, -.0480, -.1740, -.1810             # heights under the crest: foot of the roll, the wood, the saddle leather
HANDLE = (-.3350, -.5900)                                             # the grab handle: from, to
VENTS = (.7100, -.7180)


def roll():
    """The top: navy leather, falling to the glass, with a thick rounded front and a double seam."""
    fy, fz = (lambda x: float(FOOT_Y(abs(x)))), (lambda x: float(FOOT_Z(abs(x))))
    sec = lambda x: [(fy(x) - .0046, fz(x) + .0040), (crest(x) - .0010, nose(x) + .180, .12), (crest(x), nose(x) + .0200, .020), (crest(x) - .0160, nose(x), .016), (crest(x) + ROLL + .0050, nose(x) + .0050, .010), (crest(x) + ROLL, nose(x) + .0200, .003), (crest(x) + ROLL, nose(x) + .0520)]
    s, _, _ = K.across(sec, seg=q(1, 3, 6), arc=q(2, 4, 9)); K.defroster(s, -.54, .54, lambda x: fz(x) - .095, .020); [K.demister(s, sg * .735, .800, .070, .040) for sg in (1, -1)]
    if S.LEVEL:
        P, N = s.trace([(x, crest(x), nose(x) + .044) for x in np.linspace(XI * .985, -XI * .985, 90)], q(10, 70, 240)); K.seam(P + N * .0002, N, rows=2, w=.0056, col=THREAD)
        K.speaker(s, rounded([(-.105, .885), (.105, .885), (.092, .950), (-.092, .950)], .014, q(1, 3, 6)), mesh=0x2b2f38)
    s.part('leather', NAVY, name='roll', smooth=60); return s


def walnut(p, along=(1, 0, 0), across_=(0, 1, 0), deep=.20):
    """Open grain on a part: long streaks along one direction, fine pores across the other."""
    if not S.LEVEL: return p
    u, v = p.V @ np.array(along, float), p.V @ np.array(across_, float); k = S.pick(1, .55, 1); f = np.sin(k * v * 230 + 2.6 * np.sin(u * 3.3 + v * 16) + .7 * np.sin(u * 12)) + .45 * np.sin(k * v * 610 + 3 * np.sin(u * 2.6) + u * 7); p.C = np.clip(p.C * (1 + deep * f[:, None]), 0, 1); return p


LINE = [(-.0014, -.002), (.0014, -.002), (.0016, .0008), (.0008, .0018), (-.0008, .0018), (-.0016, .0008)]


def wall():
    """The upright wall of walnut between two satin lines, its square vents and the grab handle."""
    X = np.linspace(XI * .985, -XI * .985, 61); line = lambda dy, dz: np.array([(x, crest(x) + dy, nose(x) + dz) for x in X])
    sec = lambda x: [(crest(x) + WOOD0 + .0010, nose(x) + .050), (crest(x) + WOOD0, nose(x) + .0240, .0015), (crest(x) + WOOD1, nose(x) + .0120, .0015), (crest(x) + WOOD1 - .0010, nose(x) + .040)]
    s, _, _ = K.across(sec, seg=q(1, 9, 26), arc=q(1, 1, 3), n=q(17, 45, 121)); mid = (WOOD0 + WOOD1) / 2
    for x in VENTS:
        w, h = .1000, .0880; M = s.board((x, crest(x) + mid, nose(x) + .018)); K.bore(s, M, rect(w + .004, h + .004, .009)); O = np.asarray(rect(w, h, .008, q(2, 3, 6))); K.boxvent(M, w, h, 4, 7, frame_=('trim', 0x14161a), line=None, blade=0x24272e, r=.008, tip=-.12); K.ringband(M, [(K.grow(O, .0004), .0010), (K.grow(O, .0008), .0040), (K.grow(O, .0020), .0054), (K.grow(O, .0062), .0054), (K.grow(O, .0074), .0040), (K.grow(O, .0074), -.0030)], 'metal', SATIN, name='ventframe')
        if S.LEVEL: [K.screw(at(M, a * (w / 2 + .0030), b * (h / 2 + .0030), .0010), .0016, 'cap', STEEL) for a in (-1, 1) for b in (-1, 1)] if S.LEVEL == 2 else None
    if S.LEVEL: M = s.board((-.2480, crest(0) + mid + .004, .69)); K.legend('XR', .0300, at(M, 0, 0, .0002), 0, 0, 0xffb23e, 'gloss', shear=.0, fat=.020, depth=.0022, space=1.05, name='nameplate'); K.legend('ALL TERRAIN', .0062, at(M, 0, -.0230, .0002), 0, 0, 0xc9b294, 'trim', space=1.5, depth=.0004, name='nameplate')
    walnut(s.part('soft', WALNUT, name='walnut', smooth=40))
    for dy, dz in ((WOOD0 + .0016, .0225), (WOOD1 - .0028, .0095)): sweep(K.even(line(dy, dz), q(9, 31, 91)), LINE, 'metal', SATIN, up=(0, .12, -1), name='bright line', smooth=40)
    K.ambient(line(ROLL - .0016, .0100), AMBER, r=.0014); grabhandle()


def grabhandle():
    """A bar wrapped in saddle leather on two forged brackets, each held by two hexagon bolts: for whoever sits beside you."""
    a, b = HANDLE; y = crest(0) - .1080; z = lambda x: nose(x) - .0420; n = q(5, 15, 41); X = np.linspace(a - .0220, b + .0220, n); P = np.array([(x, y, z(x)) for x in X]); prof = rounded([(-.0105, -.0135), (.0105, -.0135), (.0105, .0135), (-.0105, .0135)], .0080, q(2, 4, 9))
    sweep(P, prof, 'leather', SADDLE, up=(0, 0, -1), name='grab handle', smooth=60)
    if S.LEVEL: K.thread(np.array([(x, y - .0122, z(x) - .0030) for x in np.linspace(a - .028, b + .028, q(5, 40, 120))]), (0, -1, -.1), THREAD)
    for x in (a, b):
        wall_z = nose(x) + .0170; sg = 1 if x == a else -1; M = board((x, y, z(x)), 0, 0)
        N = Matrix.Translation((x, y, z(x))) @ Matrix.Rotation(PI / 2, 4, 'Y'); K.ridged(at(N, 0, 0, 0), .0172, -.0230 if sg > 0 else -.0060, .0060 if sg > 0 else .0230, 36, 'metal', SATIN, h=.035, name='grab handle'); lathe([(0, -.0236 if sg > 0 else -.0066), (.0166, -.0236 if sg > 0 else -.0066)], q(10, 24, 48), 'metal', SATIN, N, name='grab handle'); lathe([(.0166, .0066 if sg > 0 else .0236), (0, .0066 if sg > 0 else .0236)], q(10, 24, 48), 'metal', SATIN, N, name='grab handle')
        dz = wall_z - z(x); box((0, 0, -dz / 2 - .002), (.0200, .0240, dz), 'metal', STEEL, r=.0030 if S.LEVEL else 0, seg=q(1, 2, 3), M=M, name='grab handle')
        F = at(M, 0, 0, -dz + .0010); plate(rect(.0300, .0780, .0060), .0060, 'metal', SATIN, at(F, 0, 0, -.0030), r=.0012 if S.LEVEL else 0, seg=q(1, 2, 3), name='grab handle')
        for v in (-.0290, .0290): hexhead(at(F, 0, v, .0030), .0062)


def hexhead(M, r, col=STEEL):
    """A hexagon bolt on its washer."""
    lathe([(r * 1.35, -.0005), (r * 1.35, .0008), (r * 1.25, .0014), (0, .0014)], q(8, 18, 40), 'metal', 0x4d525b, M, name='bolt'); o = [(r * math.cos(a), r * math.sin(a)) for a in np.arange(6) * TAU / 6 + .3]; plate(o, r * .75, 'metal', col, at(M, 0, 0, .0012), r=r * .10 if S.LEVEL else 0, seg=q(1, 1, 3), name='bolt')


def lower():
    """Saddle leather under the wall: a rounded knee pad and the glovebox with its metal pull."""
    y = lambda x, d: crest(x) + d; z = nose
    sec = lambda x: [(y(x, LOW0 + .0010), z(x) + .040), (y(x, LOW0), z(x) + .0040, .006), (y(x, -.2100), z(x) - .0110, .024), (y(x, -.2900), z(x) + .0020, .060), (y(x, -.3850), z(x) + .0620, .040), (y(x, -.4050), z(x) + .260)]
    s, _, _ = K.across(sec, seg=q(1, 3, 6), arc=q(2, 4, 8), face=(0, .86, -3))
    if S.LEVEL:
        for a, b in ((XI * .985, .180), (-.200, -XI * .985)): P, N = s.trace([(x, y(x, -.2010), z(x) - .02) for x in np.linspace(a, b, 60)], q(10, 40, 130)); K.seam(P + N * .0002, N, rows=2, w=.0050, col=THREAD)
    v = View((0, 0, 1), (0, 1, 0)); v.u = Vector((-1, 0, 0)); L = rounded([(.235, .9220), (.755, .9270), (.735, .7900), (.245, .7850)], [.010, .010, .022, .020], q(1, 4, 8)); K.lid(s, L, v, 'leather', SADDLE, name='glovebox')
    M = s.board((-.4950, .9030, .60)); plate(rect(.1100, .0150, .0040), .0060, 'metal', SATIN, at(M, 0, 0, -.0020), r=.0016, seg=q(1, 2, 3), name='latch'); plate(rect(.0940, .0050, .0020), .0004, 'trim', 0x101216, at(M, 0, -.0020, .0040), name='latch') if S.LEVEL else None
    s.part('leather', SADDLE, name='lower', smooth=60)


def instruments():
    """Two dials in one hood: navy leather outside, satin cans with a knurled edge inside, digits between them."""
    o = rounded([(-.1720, -.0680), (.1720, -.0680), (.1700, .0480), (.1400, .0680), (-.1400, .0680), (-.1700, .0480)], [.012, .012, .02, .02, .02, .02], q(1, 4, 8)); R = .44 * DH; c = [(sg * .25 * DW, -.02 * DH) for sg in (-1, 1)]; slot_ = rect(.0350, DH * .60, .0050, q(1, 3, 6), y=-.02 * DH)
    K.mask(D, o, [disc(R + .0032, q(20, 52, 120), *p) for p in c] + [slot_], t=.0080, slot='trim', col=0x1a1d25, r=.0010, name='mask')
    for p in c:
        K.can(at(D, *p), R, .0125, ('metal', SATIN), .0046)
        if S.LEVEL: K.ridged(at(D, *p), R + .0066, .0078, .0112, q(0, 72, 150), 'metal', STEEL, h=.014, bev=.0003, name='gauge')
    K.ringband(at(D, 0, 0, .0080), [(K.grow(slot_, .0026), -.0002), (K.grow(slot_, .0024), .0012), (K.grow(slot_, .0010), .0014), (slot_, .0004), (slot_, -.0070)], 'metal', STEEL, name='bezel')
    if S.LEVEL: K.telltales(at(D, 0, .0520, .0084), ['blinkl', 'high', 'lamp', 'blinkl'], .0135, .0070, lit={'lamp': 0x58e08a})
    K.hood(D, K.twin(.3640, .1560, .0100, -.0800), thick=.0170, front=.0600, back=.150, slope=.38, slot='leather', col=NAVY, r=.0065, stitch=THREAD, drop=.20); K.column(PLASTIC, ('light', 'wiper'), style='modern')


def lever(M, up, sign_):
    """A thick metal rocker to be found with gloves on: a black well, a satin tongue that stands up or down, three grooves on its end."""
    plate(rect(.0320, .0380, .0050, q(1, 3, 6)), .0014, 'gloss', 0x08090b, M, r=.0004 if S.LEVEL else 0, seg=1, name='toggle'); L = K.tipped(at(M, 0, 0, .0030), -.36 if up else .36); s_ = 1 if up else -1
    plate(rounded([(-.0118, -.0170), (.0118, -.0170), (.0130, .0170), (-.0130, .0170)] if up else [(-.0130, -.0170), (.0130, -.0170), (.0118, .0170), (-.0118, .0170)], .0036, q(1, 3, 6)), .0078, 'metal', SATIN, L, r=.0018 if S.LEVEL else 0, seg=q(1, 2, 4), name='toggle')
    if S.LEVEL: [box((0, s_ * (.0086 + .0028 * j), .0079), (.0180, .0010, .0006), 'trim', 0x2a2d34, r=0, M=L, name='toggle') for j in range(3)]; K.icon(sign_, .0092, at(L, 0, -s_ * .0060, .0081), 0, 0, 0x14161b, 'trim')


def tower():
    """The tower in the middle: leather cheeks, a face of dark satin plate, the wide screen in its bolted frame, gauges, knobs and toggles."""
    s = K.stack(C, CW, CW - .020, CH, .15, r=.012, slot='leather', col=NAVY, name='tower'); s.part('leather', NAVY, name='tower', smooth=50)
    face_ = rounded([(-.1500, -.1560), (.1500, -.1560), (.1540, .1580), (-.1540, .1580)], [.010, .010, .010, .010], q(1, 4, 8)); plate(face_, .0040, 'trim', 0x1b1e26, at(C, 0, 0, -.0010), r=.0014, seg=q(1, 2, 3), name='tower face')
    # the screen
    o = rect(SW + .0240, SH + .0200, .0100, q(2, 4, 8)); h = rect(SW, SH, .0014, q(1, 2, 4)); K.ringband(SC, [(o, -.0060), (o, .0020), (K.grow(o, -.0014), .0036), (K.grow(o, -.0040), .0036), (K.grow(o, -.0052), .0024)], 'metal', SATIN, name='screen'); plate(K.ccw(K.grow(o, -.0050)), .0026, 'gloss', PIANO, SC, r=.0004, holes=[K.ccw(h)[::-1]], name='screen'); plate(K.ccw(K.grow(h, .001)), .0004, 'gloss', 0x050608, at(SC, 0, 0, -.0022), name='screen')
    # two knurled knobs, three gauges
    for sg in (-1, 1):
        k = at(C, sg * .1130, GV, .0030); lathe([(.0310, -.001), (.0310, .0022), (.0296, .0036), (.0268, .0036), (.0256, .0010)], q(16, 34, 72), 'metal', STEEL, k, name='knob'); K.knob(k, .0225, .0240, 'alu', col=SATIN, collar=None, mark=AMBER, turn=sg * .5, cap=('gloss', 0x101116))
        if S.LEVEL: [K.bar(K.turned(at(k, math.sin(a) * .0345, math.cos(a) * .0345, .0004), -a), 0, 0, .0010, .0036 if abs(a) < 2 else .0052, 0xffffff if (sg > 0) == (a > 0) else AMBER) for a in np.linspace(-2.2, 2.2, 9)]
    for x, g in zip(GX, ROUND): M = at(C, x, GV, 0); lathe([(GR + .0032, -.001), (GR + .0032, .0052), (GR + .0018, .0070), (GR + .0002, .0062), (GR, .0024)], q(16, 34, 72), 'metal', SATIN, M, name='gauge'); lathe([(GR + .0004, .0016), (0, .0016)], q(14, 30, 60), 'gloss', 0x07080a, M, name='gauge')
    # toggles behind hoops, hazard in the middle
    T = at(C, 0, -.1080, .0030); plate(rect(.2760, .0460, .0070, q(1, 3, 6)), .0030, 'metal', 0x4b5059, at(T, 0, 0, -.0015), r=.0008, seg=q(1, 1, 3), name='switch plate')
    for i, k in enumerate(('lamp', 'fog', None, 'wing', 'esc')):
        x = (i - 2) * .0540
        if k: lever(at(T, x, 0, .0015), i in (0, 3), k)
        else: K.keys(at(T, x, 0, .0015), ['hazard'], .0360, .0280, high=.0050, col=0x7d1016, lamps=None, size=.0140)
    for x in (-.0810, -.0270, .0270, .0810): tube(on(T, spline([(x, -.0195, 0), (x, -.0190, .0130), (x, -.0100, .0205), (x, .0100, .0205), (x, .0190, .0130), (x, .0195, 0)], q(2, 3, 7))), .0022, 'metal', SATIN, n=q(4, 7, 14), name='toggle')
    if S.LEVEL: [K.screw(at(T, a * .1320, b * .0170, .0015), .0028, 'torx', 0x2c2f36) for a in (-1, 1) for b in (-1, 1)]


def cabin():
    """Everything in front of you that stays still."""
    roll(); wall(); lower(); instruments(); tower(); K.facing([GAME['dials']] + GAME['screens'])


# ------------------------------------------------------------------------------------------------ steering wheel

def wheel():
    """A squared wheel with four spokes in satin metal: walnut above and below, pricked navy leather where the hands lie, the two peaks on the hub."""
    RIM.cover([(0, 46, 'wood', 0x5c3c26), (46, 134, 'punched', NAVY), (134, 180, 'wood', 0x5c3c26)], stitch=THREAD, style='straight')
    K.arm([(.0420, .0240, -.0130, .0135), (.0900, .0210, -.0040, .0115), (.1380, .0150, .0010, .0115), (.1800, .0100, .0000, .0140)], 'metal', 0x9aa0aa, shine=0xd6d9df)
    K.arm([(.0340, -.0360, -.0110, .0105), (.0520, -.0820, -.0030, .0090), (.0740, -.1300, .0010, .0090), (.0880, -.1640, .0000, .0115)], 'metal', 0x9aa0aa, shine=0xd6d9df)
    for sg in (-1, 1): K.thumbs(Matrix.Translation((0, 0, .0020)), rounded([(.0700, .0400), (.1240, .0330), (.1360, .0100), (.1240, -.0060), (.0700, -.0080)], [.004, .006, .006, .006, .004], q(1, 3, 6)), sg, 'cruise' if sg > 0 else 'audio', col=0x15171d)
    o = K.mirrored([(0, .0440), (.0600, .0440), (.0700, .0200), (.0640, -.0280), (.0440, -.0520), (0, -.0540)]); o = rounded(K.ccw(o), [.016 if abs(x) > 1e-6 else .02 for x, y in K.ccw(o)], q(2, 5, 10)); F = K.hubpad(o, .0210, 0, .0095, .0045, NAVY, stitch=THREAD)
    n = q(16, 34, 72); lathe([(.0245, -.0040), (.0245, .0008), (.0232, .0018), (.0216, .0012)], n, 'metal', SATIN, F, name='badge'); lathe([(.0220, .0010), (0, .0010)], n, 'gloss', 0x0c0d10, F, name='badge'); sign(at(F, 0, .0010, .0008), .0330, 0xc9ced6, h=.0014)
    lathe([(.044, -.046), (.050, -.040), (.052, -.022), (.040, -.018)], q(16, 32, 72), 'trim', 0x15181c, name='boss')


def paddle(sg): K.paddle(sg, h=.084, col=0x868c96, inlay=None)
