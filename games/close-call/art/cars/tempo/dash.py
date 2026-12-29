"""The Tempo 88's dashboard: grey leather. A deep square binnacle with rolled edges round one flat black panel; a smooth padded passenger side with a big flat lid on
top; an upright centre stack with two vents, a cassette radio and three round knobs in a black insert; a wheel with two broad spokes hanging from a square middle.
One small box was added on top, beside the binnacle: height, lift, HOVER lamp and seconds in the air. One canvas for all the dials (js/dials/tempo.js):
the binnacle's panel on top, PX by TOPPX; below it the box (BOXPX wide) and the clock (a square at the right end), LOWPX high."""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import dash as K
from kit.dash import q, on, at, board, rect, disc

GREY, DEEP, BLACK, INSET, SEAM = S.GREY, 0x606264, 0x2c2d2f, 0x242527, 0x8f9193
PX, TOPPX, LOWPX, BOXPX = 640, 224, 130, 400
W = .312; H = W * TOPPX / PX; CUT = LOWPX / (TOPPX + LOWPX)
D = board((S.EYE[0], S.WHEEL[1] + .052, S.WHEEL[2] + .165), 0, .26)                         # low enough to be read through the wheel: the binnacle's black panel
BW = .150; BH = BW * LOWPX / BOXPX
B = board((.075, S.WHEEL[1] + .1265, S.WHEEL[2] + .195), -.42, .22)                        # the added box
C = board((-.005, S.WHEEL[1] - .052, S.WHEEL[2] + .096), -.10, .20)                          # the centre stack's face
CLOCK, CR = at(C, 0, .118, .003), .0215
RIM = K.Rim(r=.181, tube=.0160, sq=2, flat=0, thumb=.3)
GAME = dict(dials=[{**K.glass(D, W, H), 'crop': [0, round(CUT, 5), 1, 1]}, {**K.glass(at(B, 0, 0, .0004), BW, BH), 'crop': [0, 0, BOXPX / PX, round(CUT, 5)]},
                   {**K.glass(CLOCK, 2 * CR, 2 * CR), 'crop': [1 - LOWPX / PX, 0, 1, round(CUT, 5)], 'round': True}],
            screens=[K.radio_glass(at(C, 0, .026, .004), .176, .046)], rim=RIM.game(), light=1.7)


def cabin():
    top = S.WHEEL[1] + .054; s, face = K.slab(top, S.WHEEL[2] + .200, high=.150, lean=.10, roll=.050, over=.030, crisp=.022, sweep_=.02)
    if S.LEVEL: P, N = s.trace([(-x, top + .002, face(-x)[2][3] + .055) for x in np.linspace(-.12, .69, 60)], q(10, 50, 160)); K.seam(P, N, rows=1, col=SEAM)
    for x in (.625, -.625): M = face(x, .030); K.bore(s, M, rect(.085, .036, .004)); K.boxvent(M, .085, .036, 4, 4, line=None, frame_=('trim', INSET))
    s.part('leather', GREY, name='dash')
    # -- the centre stack: leather all round, black insert
    T = K.stack(at(C, 0, 0, 0), .238, .232, .330, .20, r=.018, slot='leather', col=GREY); T.part('leather', GREY, name='stack'); plate(rect(.196, .284, .006, q(1, 3, 6)), .003, 'trim', INSET, at(C, 0, -.004, 0), r=.0010, seg=q(1, 1, 2), name='insert')
    for x in (-.048, .048): K.boxvent(at(C, x, .076, .0034), .082, .044, 5, 4, line=None, frame_=('trim', BLACK))
    K.can(CLOCK, CR, .0035, ('trim', BLACK), .0020)
    K.radio(at(C, 0, .026, .0032), .176, .046, 'cassette', body=INSET, glow_=0xffb04a, name_='TELSTAR', sub='STEREO')
    for x, m in ((-.060, -.8), (0, .2), (.060, .9)): K.knob(at(C, x, -.062, .0032), .0165, .016, 'pointer', 0x26272a, turn=m); K.legend(('TEMP', 'FAN', 'AIR')[round(x / .06) + 1], .0060, at(C, x, -.090, .0034), col=0xd6d8da)
    if S.LEVEL: K.ribbon([[(-.060 + .024 * math.cos(a), -.062 + .024 * math.sin(a)) for a in np.linspace(PI, PI / 2, 10)]], .0022, at(C, 0, 0, .0034), 0x3a6fd0); K.ribbon([[(-.060 + .024 * math.cos(a), -.062 + .024 * math.sin(a)) for a in np.linspace(PI / 2, 0, 10)]], .0022, at(C, 0, 0, .0034), 0xd0402c)
    K.keys(at(C, 0, -.118, .0032), ['hazard', 'rear', 'fog', 'lamp'], .040, .020, high=.004, lamps=())
    # -- the lid on top of the passenger's side
    if S.LEVEL:
        P, N = s.trace([(x, top + .002, z) for x, z in rounded([(-.180, .640), (-.180, .505), (-.600, .490), (-.600, .600)], .012, 3)], q(10, 60, 140)); K.crease(P + N * .0004)
    # -- the binnacle
    K.mask(D, rect(W + .026, H + .026, .012, q(2, 4, 8)), [rect(W, H, .004, q(1, 3, 6))], t=.006, col=INSET); K.hood(D, K.flatroof(W + .070, .165, .010, .034, -.092), thick=.030, front=.060, back=.19, slot='leather', col=GREY, r=.012, stitch=SEAM)
    # -- the added box: a small black case on a foot, with a thin steel frame
    plate(rect(BW + .012, BH + .012, .005, q(1, 3, 6)), .020, 'trim', INSET, at(B, 0, 0, -.0205), r=.002, seg=q(1, 2, 3), name='flight box'); K.ringband(B, [(rect(BW + .010, BH + .010, .005, q(1, 3, 6)), -.001), (rect(BW + .008, BH + .008, .004, q(1, 3, 6)), .0018), (rect(BW + .001, BH + .001, .002, q(1, 3, 6)), .0006)], 'metal', 0xa9acaf, name='flight box', to=(0, 0, 9))
    box((0, -BH * .5 - .016, -.012), (.050, .034, .016), 'trim', INSET, r=.002, seg=q(1, 1, 2), M=B, name='flight box')
    K.column(BLACK, ('light', 'wiper'), key_side=-1, tag=None, tip=0x303134, stitch=0x3a3b3e); K.facing(GAME['dials'] + GAME['screens'])


def wheel():
    RIM.cover([(0, 180, 'leather', 0x343537)], stitch=0x3c3d40, style='straight')
    o = K.ccw(rounded([(-.170, -.040), (-.062, .046), (.062, .046), (.170, -.040), (.158, -.086), (.060, -.062), (-.060, -.062), (-.158, -.086)], [.002, .030, .030, .002, .002, .030, .030, .002], q(2, 5, 9)))
    K.pillow(o, Matrix.Translation((0, 0, -.014)), .018, 'soft', 0x343537, r=.008, dome=.004, deep=.014, name='pad')
    F = K.hubpad(rect(.108, .088, .012, q(2, 4, 8), y=-.006), .016, 0, .008, .003, 0x3a3b3d, slot='soft', seam_=False); K.legend('T', .026, at(F, 0, -.006, .0004), col=0xa9acaf, slot='metal', depth=.0012, fat=.03)
