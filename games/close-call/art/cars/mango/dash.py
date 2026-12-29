"""The Mango RS's dashboard and steering wheel: a square late-eighties hatchback dash, done up by somebody who loves it.

A flat padded shelf from door to door, under it a band of bare body-coloured metal, a kneeboard and a glovebox. In front of the driver stands a
square hooded block with one big yellow rev counter in the middle and a small gauge at either side; its two wings carry the switches. The stack in
the middle holds a cassette radio, a heater with three sliders and a rack for tapes; two round gauges in a small pod on top of the shelf are the
newest thing in here. Tools: art/kit/dash.py. The numbers in GAME are where the live pictures hang (notes/pipeline.md).
"""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import dash as K
from kit.dash import q, on, at, board, rect, disc
from cars.mango.front import sign

EX, EY, EZ = S.EYE
YELLOW, RED = 0xffc317, 0xd0202a
PAD, KNEE, STACK, BLACK, KEYS, HIDE = 0x44464e, 0x40424a, 0x34363d, 0x1b1c21, 0x4a4c55, 0x34363e   # shelf, kneeboard, stack, inserts, switches, leather
INK, GLOW = 0xf0e6c8, 0xffb347

# ---- where things are
TOP, FACE_Z, HIGH, LEAN = .944, .512, .104, .08           # the shelf's height; the metal band under it
D = board((EX, .9960, .4690), 0, .36); PIC_W = .322; PIC_H = PIC_W * 232 / 512      # the instruments: one picture, the big dial in its middle
R_TACH, R_SIDE, X_SIDE, Y_SIDE = .46 * PIC_H, .27 * PIC_H, .318 * PIC_W, .03 * PIC_H
C = board((0, .7450, .4500), -.13, .10); STACK_W, STACK_H = .206, .372               # the stack: x to its right, y up
RADIO, RADIO_SIZE = at(C, 0, .0560, .0010), (.178, .050)
POD = board((.012, .9830, .4920), -.24, .30); POD_R, POD_X = .0245, .0335            # the two extra gauges
RIM = K.Rim(r=.177, tube=.0166, sq=2, flat=0, grip=.12, thumb=1.0)
VENT = (.108, .058); VENT_C = (.088, .048)

GAME = dict(dials=K.glass(D, PIC_W, PIC_H), screens=[K.radio_glass(RADIO, *RADIO_SIZE), K.glass(at(POD, -POD_X), POD_R * 2, show='boost', face=0xf3da69, ink=0x161525), K.glass(at(POD, POD_X), POD_R * 2, show='oil', face=0xf3da69, ink=0x161525)],
            rim=RIM.game(), light=2.6)

FOOT_Z = pchip([0, .179, .357, .5, .608, .665, .715], [.915, .911, .888, .857, .826, .806, .787])     # the foot of the glass inside: 48 mm behind the cowl line of the body, whose slotted tray lies between
FOOT_Y = lambda x: .9285                                                             # high enough to hide that tray from the driver


def slab(low=.590, roll=.030, knee=.030, sweep_=.030):
    """The kit's slab(), but its far edge ends in a clean line right under the glass (the kit's runs on under the hood, where it shows as teeth)."""
    a, b = TOP - roll, TOP - roll - HIGH; mid = (a + b) / 2; tl = math.tan(LEAN)
    def sec(x):
        e = sweep_ * K._ends(x, .55); z = lambda y: FACE_Z - e + (y - mid) * tl; fz, fy = FOOT_Z(abs(x)), FOOT_Y(abs(x))
        return [(fy - .080, fz + .008), (fy - .0030, fz + .002, .004), (TOP + .003, .610 - e, .07), (TOP, z(a) - .024, .0105), (a, z(a) - .021, .0070), (a - .001, z(a), .003), (b, z(b), .003), (b - .002, z(b) - knee, .008), (b - .018, z(b) - knee, .008), (low + .03, z(b) - knee + .035, .04), (low, z(b) - knee + .10, .03), (low - .01, FACE_Z + .34)]
    s, _, _ = K.across(sec); return s, lambda x, v=0.0: board((x, mid + v * math.cos(LEAN), FACE_Z - sweep_ * K._ends(x, .55) + v * math.sin(LEAN)), 0, LEAN)


def shelf():
    """The body of the dash: shelf, metal band, kneeboard."""
    s, face = slab()
    a, b = TOP - .0304, TOP - .030 - HIGH; band = lambda f: (lambda c: b - .0005 < c.y < a + .0006 and FACE_Z - .0365 < c.z < FACE_Z + .06)(f.calc_center_median())
    # openings: a square vent at each end, the glovebox
    for x in (.628, -.628): M = face(x, .012); K.bore(s, M, rect(*VENT, .003), depth=.03); K.boxvent(M, *VENT, 5, 7, r=.003, frame_=('trim', 0x25272d), blade=0x34373f)
    v = View((0, 0, 1), (0, 1, 0)); v.u = Vector((-1, 0, 0)); L = rounded([(.150, .782), (.560, .782), (.560, .626), (.150, .626)], .006, q(1, 3, 6)); K.lid(s, L, v, 'soft', KNEE, name='glovebox', where=lambda c: c.z < .62); low = lambda x, y: s.board((x, y, .47))
    P0 = s.board((-.355, .742, .47)); K.latch(at(P0, 0, 0, .0006), 'paddle', .084, .024, col=0x858b95)
    K.defroster(s, -.56, -.07, lambda x: FOOT_Z(abs(x)) - .038, .022); K.defroster(s, .07, .56, lambda x: FOOT_Z(abs(x)) - .038, .022); [K.demister(s, sg * .640, .640, .075, .040) for sg in (1, -1)]
    speakers(s); s.part('paint', YELLOW, where=band, name='metal band', smooth=45); s.part('soft', PAD, where=lambda f: not band(f) and f.calc_center_median().y > b, name='dash', smooth=50); s.part('soft', KNEE, where=lambda f: not band(f) and f.calc_center_median().y <= b, name='kneeboard', smooth=50)
    if S.LEVEL:   # one yellow seam along the shelf's edge
        P, N = s.trace([(x, TOP + .002, FACE_Z - .012 - .030 * float(ease((abs(x) / S.XIN - .55) / .45))) for x in np.linspace(-.700, .700, 90)], q(20, 90, 300)); K.seam(P + N * .0002, N, rows=1, side=1, w=.0034, col=YELLOW)
    return s, face, low


def speakers(s):
    """A small round tweeter in the shelf at either end."""
    for sg in (1, -1): K.speaker(s, [(sg * .600 + a, .735 + b) for a, b in circle(.030, q(12, 24, 48))])


def band(face):
    """What sits on the bare metal: the car's name, a dymo label, screws."""
    B = face(-.250, .0); B = at(B, 0, 0, .0004); K.nameplate(at(B, -.028, -.002, 0), 'MANGO', .0300, col=0x17181c, slot='gloss', shear=.0, space=1.10, fat=.05); K.nameplate(at(B, .0790, -.002, 0), 'RS', .0300, col=RED, slot='gloss', shear=.0, space=1.04, fat=.07)
    if S.LEVEL:
        for x in (-.128, -.545, .555): [K.screw(at(face(x, v), 0, 0, .0004), .0042, 'cap') for v in (-.040, .040)]
        M = at(face(-.470, -.030), 0, 0, .0003); plate(rect(.074, .0110, .0008), .0007, 'gloss', 0x8f1720, M, r=.0002, name='label'); K.legend('NO FOOD. EVER.', .0062, at(M, 0, 0, .0008), 0, 0, 0xe9e6df, 'trim', space=1.12)
    # the passenger's grab handle, across the band's lower edge
    x0, x1 = .190, .520; m = face(-(x0 + x1) / 2, -HIGH / 2 - .002); w = (x1 - x0) / 2; p = K.spline([(-w, 0, -.028), (-w + .004, 0, .008), (-w + .030, 0, .026), (0, 0, .031), (w - .030, 0, .026), (w - .004, 0, .008), (w, 0, -.028)], q(3, 6, 14))
    m = at(m, 0, -.0060, .030); sweep(on(m, p), rounded([(-.0068, -.0110), (.0068, -.0110), (.0068, .0110), (-.0068, .0110)], .0062, q(2, 3, 6)), 'soft', 0x24262c, up=K.up_of(m), name='grab handle', smooth=70)
    for sg in (-1, 1): plate(rect(.034, .030, .005), .0040, 'trim', 0x1c1e23, at(m, sg * w, 0, .0002), r=.0014, seg=q(1, 2, 3), name='grab handle')


# ------------------------------------------------------------------------------------------------ in front of the driver

def binnacle():
    """The square block: hood, black panel, one big can and two small ones, lamps; at each side a wing with switches."""
    W, y0, y1 = .358, -.0800, .0790; Rt = R_TACH + .0042; big = disc(Rt, q(24, 56, 132)); out = rounded([(-W / 2, y0), (W / 2, y0), (W / 2, y1), (-W / 2, y1)], .010, q(1, 3, 6)); holes = [big]
    for sg in (-1, 1):  # the small dials disappear behind the big one's collar
        P = np.array(disc(R_SIDE + .0016, q(20, 44, 100), sg * X_SIDE, Y_SIDE)); d = np.linalg.norm(P, axis=1); P[d < Rt + .0022] *= ((Rt + .0022) / d[d < Rt + .0022])[:, None]; holes.append([tuple(p) for p in P])
    K.mask(D, out, holes, t=.0080, col=0x1d1f24, r=.0010, name='mask'); K.can(D, R_TACH, .0175, ('metal', K.ALU), .0062, cone=0x101115, lip_=None)
    for sg in (-1, 1): K.can(at(D, sg * X_SIDE, Y_SIDE), R_SIDE, .0100, ('metal', K.DARK), .0032, cone=0x101115)
    F = at(D, 0, 0, .0082)
    for sg, names in ((-1, ('blinkl', 'high', 'fog')), (1, ('oil', 'battery', 'blinkr'))): K.telltales(at(F, sg * (X_SIDE + .008), -.0560), names, gap=.0170, size=.0090, col=0x5b5e67, lit=())
    if S.LEVEL:
        K.legend('TURBO', .0068, F, X_SIDE + .010, .0600, RED, 'gloss', fat=.03, space=1.2); K.legend('16V', .0068, F, -X_SIDE - .010, .0600, YELLOW, 'gloss', fat=.03, space=1.2)
        for sx in (-1, 1): [K.screw(at(F, sx * (W / 2 - .0070), v, -.0002), .0026) for v in (y0 + .009, y1 - .008)]
    # the hood: flat, square, a finger thick, sewn in yellow
    K.hood(D, K.flatroof(W + .016, .1590, .0060, .0120, y0 - .002), thick=.0160, front=.056, back=.180, slope=.12, r=.006, slot='leather', col=PAD, stitch=YELLOW, drop=.10)
    # under the instruments the block closes
    a, b = on(D, [(-W / 2 - .004, y0, .001), (W / 2 + .004, y0, .001)]), on(D, [(-W / 2 - .004, y0 - .004, .045), (W / 2 + .004, y0 - .004, .045)]); e = on(D, [(-W / 2 - .004, y0 - .040, .045), (W / 2 + .004, y0 - .040, .045)]); K.towards(grid(np.array([a, b, e]), 'trim', 0x24262c, name='mask'), (EX, EY, EZ))
    # wings
    for sg, names, on_ in ((-1, ['light', 'fog', 'rear'], (0,)), (1, ['wipe', 'heat', 'halt'], ())):
        w, h = .0400, .1080; M = at(D, sg * (W / 2 + .0085 + w / 2), -.0220, .0300); o = rounded([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], .0055, q(1, 3, 6)); plate(o, .110, 'trim', STACK, at(M, 0, 0, -.110), r=.0024, seg=q(1, 2, 4), name='wing')
        K.keys(at(M, 0, 0, .0002), names, .0310, .0290, .0032, cols=1, high=.0050, col=KEYS, lamps=on_, size=.0130, r=.0022)


def gauges():
    """A low pod on the shelf with two yellow-faced gauges."""
    w, h = .142, .064; o = rounded([(-w / 2, -h / 2 - .004), (w / 2, -h / 2 - .004), (w / 2 - .004, h / 2), (-w / 2 + .004, h / 2)], [.004, .004, .016, .016], q(2, 4, 8)); H = [disc(POD_R + .003, q(16, 32, 72), sg * POD_X)[::-1] for sg in (-1, 1)]
    plate(K.ccw(o), .0060, 'trim', 0x1d1f24, at(POD, 0, 0, .0010), r=.0010, seg=q(1, 2, 3), holes=H, name='pod'); K.ringband(POD, [(K.grow(o, -.001), .0105), (K.grow(o, .0014), .0125), (K.grow(o, .0032), .0110), (K.grow(o, .0034), .004), (K.grow(o, .0010), -.050), (K.grow(o, -.006), -.090)], 'soft', PAD, name='pod', to=(0, .2, .3))
    K.ringband(POD, [(K.grow(o, -.001), .0105), (K.grow(o, -.0012), .0060)], 'soft', PAD, name='pod', to=(0, 0, .3)); plate(K.grow(K.ccw(o), -.004), .002, 'trim', 0x0b0c0e, at(POD, 0, 0, -.006), name='pod')
    for sg, t in ((-1, 'BOOST'), (1, 'OIL')): K.can(at(POD, sg * POD_X), POD_R, .0100, ('metal', K.ALU), .0036, cone=0x101115); (K.legend(t, .0046, at(POD, 0, 0, .0072), sg * POD_X, -.0305, INK, 'trim', space=1.15) if S.LEVEL else None)


# ------------------------------------------------------------------------------------------------ the stack

def heater(M, w, h):
    """Heating with three sliders in slots over a row of keys (the kit's own has two)."""
    n = q(1, 2, 4); F = at(M, 0, 0, .0040); plate(rect(w, h, .004, n), .010, 'trim', BLACK, at(M, 0, 0, -.006), r=.0014, seg=q(1, 2, 3), name='climate'); cold, warm = 0x4fb4ff, 0xff5a3a
    for i, (v, t, l, r) in enumerate(((h * .345, .30, 'snow', 'temp'), (h * .135, -.16, 'fan', 'power'), (h * -.075, -.02, 'feet', 'defrost'))):
        plate(rect(w * .66, .0040, .0018, n), .0004, 'gloss', 0x030304, at(F, 0, v), r=0, name='slot'); x = w * t
        plate(rect(.0120, .0125, .0022, n), .0085, 'trim', 0x4a4d57, at(F, x, v, .0010), r=.0014, seg=q(1, 2, 3), name='slider'); K.bar(at(F, 0, 0, .0097), x, v, .0012, .0095, 0xfff4d8 if i else 0xff5a3a)
        if i == 0: [K.bar(F, w * .66 * ((k + .5) / 16 - .5), v + .0062, w * .66 / 16, .0015, cold if k < 8 else warm) for k in range(16)]
        else: [K.bar(F, w * .62 * (k / 4 - .5), v + .0062, .0009, .0024, INK) for k in range(5)]
        K.icon(l, .0092, F, -w * .415, v, INK); K.icon(r, .0092, F, w * .415, v, INK)
    K.keys(at(F, 0, -h * .335, 0), ['snow', 'recirc', 'rear', 'fan', 'power'], w * .90 / 5 - .0018, h * .215, .0018, high=.0036, col=KEYS, lamps=(0,), size=.0086)


def tapes(M, w, h):
    """A rack with three slots; two of them hold a tape."""
    o = rect(w, h, .003); cell = (w - .010) / 3; hs = [rect(cell - .004, h - .008, .0016, x=(i - 1) * (cell + .001))[::-1] for i in range(3)]; plate(o, .0060, 'trim', STACK, at(M, 0, 0, -.0020), r=.0012, seg=q(1, 2, 3), holes=hs, name='tape rack'); plate(K.grow(o, -.002), .001, 'trim', 0x08090b, at(M, 0, 0, -.034), name='tape rack')
    for h_ in hs: K.ringband(M, [(np.asarray(K.ccw(h_)), .0030), (np.asarray(K.ccw(h_)), -.034)], 'trim', 0x101115, name='tape rack')
    for i, col, words in ((0, 0xf0ece0, 'SIDE A'), (1, 0xd0202a, 'NIGHT DRIVE')):
        T = at(M, (i - 1) * (cell + .001), -.0015, .0030 + .0020 * i); a, b = cell - .008, h - .014; plate(rect(a, b, .0012), .030, 'gloss', 0x2b2d33 if i else 0x9aa0aa, at(T, 0, 0, -.030), r=.0006, name='tape'); plate(rect(a * .92, b * .62, .0006), .0004, 'trim', col, at(T, 0, .0006, 0), r=0, name='tape')
        if S.LEVEL: K.legend(words, .0050 if i else .0060, at(T, 0, .0006, .0006), 0, 0, 0xf4f1e8 if i else 0x20222a, 'trim', space=1.05)


def stack():
    s = K.stack(C, STACK_W, STACK_W - .010, STACK_H, deep=.150, r=.010, slot='trim', col=STACK, foot=.02)
    for u in (-.0480, .0480): M = at(C, u, .1420); K.bore(s, M, rect(*VENT_C, .003), depth=.03); K.boxvent(M, *VENT_C, 5, 5, r=.003, frame_=('trim', 0x1c1e23), blade=0x363941, wheel=False)
    s.part('trim', STACK, name='stack', smooth=50)
    K.keys(at(C, 0, .0985, .0004), ['rear', 'fog', None, 'lock', 'open' if 'open' in K.ICON else 'exhaust'], .0340, .0190, .0022, high=.0050, col=KEYS, lamps=(1,), size=.0100, r=.0018); K.keys(at(C, 0, .0985, .0004), ['hazard'], .0350, .0200, high=.0070, col=0xb3161f, lamps=None, size=.0130, r=.0020)
    K.radio(RADIO, *RADIO_SIZE, 'cassette', body=0x15161a, glow_=GLOW, name_='WAVELINE', sub='AUTO REVERSE')
    heater(at(C, 0, -.0180, .0010), .182, .0800); tapes(at(C, 0, -.0880, .0010), .182, .0400); K.ashtray(at(C, -.0190, -.1390, .0002), .1080, .0400, body=0x24262c)


def cabin():
    """Everything in front of you that stays still."""
    s, face, low = shelf(); band(face); binnacle(); gauges(); stack(); K.column(0x2a2c32, ('light', 'wiper'), style='modern', key_side=1, tag=0x8f1720, stitch=YELLOW)
    H = low(.610, .700); plate(rect(.060, .026, .005), .0030, 'trim', 0x0f1013, at(H, 0, 0, -.0010), r=.0008, name='release'); plate(rect(.050, .016, .004, y=-.002), .0065, 'trim', KEYS, K.tipped(at(H), .18), r=.0016, seg=q(1, 2, 3), name='release'); K.icon('open', .0100, K.tipped(at(H, 0, -.002, .0067), .18), 0, 0, INK) if 'open' in K.ICON else None
    K.facing([GAME['dials']] + GAME['screens'])


# ------------------------------------------------------------------------------------------------ steering wheel

def wheel():
    """A round sports wheel: three flat drilled spokes, punched leather where the hands lie, a yellow tape at the top."""
    RIM.cover([(0, 6.5, 'leather', 0xe0a80e), (6.5, 44, 'leather', HIDE), (44, 132, 'punched', HIDE), (132, 180, 'leather', HIDE)], stitch=YELLOW)
    for d in (90, 180, 270): K.spoke(RIM, d, .050, .034, .86, .0042, 'metal', 0x6d727b, holes=3, hole=.34, r0=.044, z0=-.022, z1=-.003, edge=0xb4b9c1, bev=.0012)
    F = K.hornbutton(.0330, .0060, ring_=0x9aa1ab, face=('gloss', 0x101115)); sign(at(F, 0, 0, .0006), .0240, enamel=0x15161b, rim=0x9aa1ab, ring_=YELLOW)
