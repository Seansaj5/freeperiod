"""The Vorsa RS5's dashboard and steering wheel: one long horizontal line from door to door.

A padded top; under it a band of vents as wide as the car, between two bright lines; a strip of carbon with a thread of blue light below it; then black leather with
blue seams. In the middle a tablet stands free on the top, and under the carbon three round climate controls carry their figures in the middle.
Tools: art/kit/dash.py. The numbers in GAME are where the live pictures hang (notes/pipeline.md)."""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import dash as K
from kit.dash import q, on, at, board, rect, disc

EX, EY, EZ = S.EYE; XI = S.XIN
PAD, HIDE, PLASTIC, PIANO = 0x404146, 0x505157, 0x2a2b30, 0x0b0b0e                       # the top, the leather below, hard parts, black glass
THREAD, BLUE, ALU, SATIN, WHITE = 0x4d95ff, 0x3f8cff, 0x9aa1ab, 0x7d838e, 0xe9edf4

D = board((EX, .9560, .4460), 0, .34); DW = .2860; DH = DW * 288 / 768                              # the instruments: one wide picture, the rev counter in its middle
UP = board((.0020, .9760, .4900), -.10, .14); UW, UH = .2500, .2500 * 226 / 520                       # the tablet
ST = board((.0040, .7560, .4360), -.06, .30)                                                         # the climate panel under the carbon
RIM = K.Rim(r=.177, tube=.0170, sq=2.15, flat=.84, grip=.14, thumb=1.0)
GAME = dict(dials=K.glass(D, DW, DH), screens=[K.glass(UP, UW, UH, show='monitor')], rim=RIM.game(), light=2.4)

FOOT_Z = pchip([0, .203, .406, .568, .690, .755, .812], [1.046, 1.034, 1.006, .966, .926, .902, .876])        # the foot of the windscreen, from the body's own glass
FOOT_Y = pchip([0, .203, .406, .568, .690, .755, .812], [.891, .892, .896, .904, .908, .908, .906])


def ends(x, frm): return float(ease((abs(x) / XI - frm) / (1 - frm)))
def nose(x): return .4820 - .0560 * ends(x, .50) ** 1.3                 # where the front edge of the top runs: nearly straight, it only comes round a little at the doors
def crest(x): return .9170 + .0230 * ends(x, .55)                      # and how high


# heights of the layers under the crest
LIP, VENT, VH, TRIM0, TRIM1 = -.0290, -.0550, .0360, -.0800, -.1220
def lane(X, dy, dz): return np.array([(x, crest(x) + dy, nose(x) + dz) for x in X])


def top():
    """The padded top: a full, soft front edge with two rows of stitches, a slot along the glass, a mesh for the middle speaker."""
    fy, fz = (lambda x: float(FOOT_Y(abs(x)))), (lambda x: float(FOOT_Z(abs(x))))
    sec = lambda x: [(fy(x) - .0046, fz(x) + .0040), (crest(x) - .0040, nose(x) + .190, .12), (crest(x), nose(x) + .026, .024), (crest(x) - .0140, nose(x), .015), (crest(x) + LIP + .0020, nose(x) + .0070, .0050), (crest(x) + LIP, nose(x) + .046)]
    s, corner, _ = K.across(sec, seg=q(1, 3, 6), arc=q(2, 5, 9)); K.defroster(s, -.52, .52, lambda x: fz(x) - .094, .020); [K.demister(s, sg * .715, .715, .072, .038) for sg in (1, -1)]
    if S.LEVEL:
        P, N = s.trace([(x, crest(x), nose(x) + .046) for x in np.linspace(XI * .985, -XI * .985, 90)], q(10, 70, 240)); K.seam(P + N * .0002, N, rows=2, w=.0058, col=THREAD)
        K.speaker(s, rounded([(-.095, .800), (.095, .800), (.082, .862), (-.082, .862)], .014, q(1, 3, 6)), mesh=0x2c2f36)
        p = s.board((0, .95, .70), (-1, 0, 0)); lathe([(.0060, -.001), (.0056, .0016), (0, .0024)], q(8, 14, 28), 'gloss', 0x0c0d10, p, name='sun sensor')
    s.part('leather', PAD, name='dash top', smooth=60); return s


BRIGHT = [(-.0013, -.002), (.0013, -.002), (.0015, .0006), (.0007, .0016), (-.0007, .0016), (-.0015, .0006)]


WIDE = [(-.0030, -.002), (.0030, -.002), (.0032, .0008), (.0022, .0022), (-.0022, .0022), (-.0032, .0008)]


def line_(X, dy, dz, prof=BRIGHT, slot='metal', col=ALU, up=(0, .25, -1), name='bright line'): P = K.even(lane(X, dy, dz), q(9, 31, 91)); return sweep(P, prof, slot, col, up=up, name=name, smooth=40)


def layers():
    """The band of vents, the carbon, the blue line."""
    X = np.linspace(XI * .985, -XI * .985, 61); P = lane(X, VENT, .0100); t = lambda x: (XI * .985 - x) / (2 * XI * .985)
    K.bandvent(P, (0, 1, 0), VH, slats=3, deep=.034, dividers=[t(x) for x in (.590, .148, -.148, -.590)], frame_=('metal', SATIN), blade=0x4a4c53, tabs=[t(x) for x in (.700, .250, .075, -.075, -.370, -.700)])
    if S.LEVEL:  # little wheels to shut them, one beside each group
        for x in (.560, .176, -.176, -.560): K.thumbwheel(board((x, crest(x) + VENT, nose(x) + .0060), 0, 0), r=.0095, w=.0036, mark=BLUE)
    for x in (.590, .148, -.148, -.590): M = board((x, crest(x) + VENT, nose(x) + .0090), 0, 0); plate(rect(.0090, VH + .004, .0012), .0060, 'metal', SATIN, at(M, 0, 0, -.0030), r=.0010, seg=q(1, 1, 3), name='vent post')
    sec = lambda x: [(crest(x) + TRIM0 + .0010, nose(x) + .030), (crest(x) + TRIM0, nose(x) + .0070, .0040), (crest(x) + TRIM1, nose(x) - .0090, .0030), (crest(x) + TRIM1 - .0010, nose(x) + .012)]
    b, _, _ = K.across(sec, seg=q(1, 2, 4), arc=q(1, 2, 4)); b.part('carbon', 0xffffff, name='carbon strip', smooth=30)
    line_(X, TRIM0 + .0016, .0066); line_(X, TRIM1 - .0030, -.0092, prof=WIDE); K.ambient(lane(X, TRIM1 - .0078, -.0060), BLUE, r=.0014)
    if S.LEVEL:
        M = b.board((-.5400, crest(.54) - .1010, .47)); from cars.rs5.front import rsbadge; rsbadge(at(M, 0, 0, .0012), .0200)
        L = b.board((.7060, crest(.706) - .1010, .46)); plate(rect(.0880, .0300, .0060, q(1, 2, 4)), .0050, 'gloss', PIANO, at(L, 0, 0, -.0030), r=.0010, seg=q(1, 1, 2), name='lamp keys'); [K.icon(k, .0110, at(L, 0, 0, .0022), (i - 1) * .0270, 0, WHITE if i != 1 else 0x58e08a) for i, k in enumerate(('side', 'low', 'fog'))]


def lower():
    """The leather below: a rolled knee panel, the glovebox, blue seams."""
    y = lambda x, d: crest(x) + d; z = nose
    sec = lambda x: [(y(x, TRIM1 - .0040), z(x) + .012), (y(x, TRIM1 - .0050), z(x) - .0060, .0050), (y(x, -.1500), z(x) - .0140, .020), (y(x, -.2300), z(x) + .0100, .060), (y(x, -.3200), z(x) + .0640, .030), (y(x, -.3380), z(x) + .230)]
    s, _, _ = K.across(sec, seg=q(1, 3, 6), arc=q(2, 4, 8))
    if S.LEVEL:
        for a, b in ((XI * .985, .160), (-.160, -XI * .985)): P, N = s.trace([(x, y(x, -.1450), z(x) - .02) for x in np.linspace(a, b, 60)], q(10, 40, 130)); K.seam(P + N * .0002, N, rows=2, w=.0050, col=THREAD)
    v = View((0, 0, 1), (0, 1, 0)); v.u = Vector((-1, 0, 0)); L = rounded([(.205, .7540), (.715, .7600), (.695, .6380), (.215, .6300)], [.010, .010, .022, .020], q(1, 4, 8)); K.lid(s, L, v, 'leather', HIDE, name='glovebox'); M = s.board((-.460, .7430, .45)); plate(rect(.0800, .0075, .0030), .0036, 'metal', ALU, at(M, 0, 0, -.0010), r=.0010, seg=q(1, 1, 3), name='latch')
    if S.LEVEL: B = s.board((.690, .690, .44)); plate(rect(.0520, .0220, .0050), .0030, 'trim', 0x101114, at(B, 0, 0, -.0008), r=.0008, name='boot'); K.keys(at(B, 0, 0, .0018), ['rear', 'eject'], .0220, .0160, high=.0026, lamps=None, size=.0090)
    s.part('leather', HIDE, name='lower', smooth=60)


def instruments():
    """The rev counter's screen in a deep cowl: leather outside, a bright line round the glass."""
    o = rounded([(-.1680, -.0650), (.1680, -.0650), (.1660, .0610), (-.1660, .0610)], [.010, .010, .034, .034], q(1, 4, 8)); hole = rect(DW + .0030, DH + .0030, .0060, q(1, 3, 6)); K.mask(D, o, [hole], t=.0080, slot='gloss', col=0x0c0c0f, r=.0010, name='mask'); F = at(D, 0, 0, .0080)
    K.ringband(F, [(K.grow(hole, .0030), -.0002), (K.grow(hole, .0028), .0011), (K.grow(hole, .0016), .0015), (K.grow(hole, .0003), .0008), (hole, -.0070)], 'metal', 0x5c626c, name='bezel'); plate(K.ccw(K.grow(hole, .0008)), .0004, 'gloss', 0x050608, at(D, 0, 0, -.0030), name='mask')
    K.hood(D, K.arch(.3560, .1520, 4.2, -.0800), thick=.0130, front=.0600, back=.170, slope=.46, slot='leather', col=PAD, r=.0058, stitch=THREAD, drop=.14)
    K.column(PLASTIC, ('light', 'wiper'), style='modern')


def tablet():
    """A slab of black glass that stands on the top on a slim metal foot."""
    W, H, deep = UW + .0180, UH + .0180, .0105; o = rect(W, H, .0070, q(2, 4, 8)); hole = rect(UW, UH, .0010, 1)
    K.ringband(UP, [(K.grow(o, -.0040), -deep), (o, -deep + .0030), (o, -.0012), (K.grow(o, -.0005), .0004), (K.grow(o, -.0016), .0008)], 'gloss', 0x101115, name='screen')
    plate(K.ccw(K.grow(o, -.0014)), .0016, 'gloss', PIANO, at(UP, 0, 0, -.0008), r=.0003, holes=[K.ccw(hole)[::-1]], name='screen'); plate(K.ccw(K.grow(hole, .001)), .0004, 'gloss', 0x050608, at(UP, 0, 0, -.0022), name='screen'); plate(K.ccw(K.grow(o, -.0040)), .0010, 'trim', 0x15161a, at(UP, 0, 0, -deep), name='screen')
    sweep(on(UP, K.grow(o, .0003), -.0006), [(-.0008, -.0012), (.0010, -.0012), (.0010, .0010), (-.0008, .0014)], 'metal', ALU, closed=True, up=K.up_of(UP), name='screen', smooth=40)
    box((0, -.0440, -deep - .0190), (.1100, .0420, .0400), 'metal', 0x4a4f58, r=.0060, seg=q(1, 2, 4), M=UP, name='screen foot')


def dialed(M, r, text, turn=0.0, sub=None, col=WHITE, lit=0.0):
    """A round climate control: a knurled ring of brushed metal standing out of the panel, black glass with a lit figure in its middle; round it a thin arc of light, lit from the left."""
    n = q(16, 40, 96); lathe([(r * 1.20, -.0010), (r * 1.20, .0012), (r * 1.13, .0026), (r * 1.06, .0014)], n, 'gloss', 0x101115, M, name='climate')
    if S.LEVEL: K.ridged(M, r, .0014, .0170, 64, 'metal', ALU, h=.022, bev=.0004, name='climate') if hasattr(K, 'ridged') else None
    lathe([(r, .0014), (r, .0166), (r * .975, .0186), (r * .90, .0192), (r * .865, .0180), (r * .85, .0150)], n, 'metal', ALU if not S.LEVEL else 0xb0b6bf, M, name='climate'); lathe([(r * .856, .0150), (0, .0150)], n, 'gloss', 0x06070a, M, name='climate')
    F = at(M, 0, 0, .0154); K.legend(text, r * (.62 if len(text) < 4 else .52), F, 0, r * .02 if sub is None else r * .12, col, fat=.012) if not text.startswith('*') else K.icon(text[1:], r * .86, F, 0, r * .10, col)
    if sub and S.LEVEL: K.legend(sub, r * .24, F, 0, -r * .46, 0x9aa3b0, 'trim')
    if S.LEVEL and lit:
        a = np.linspace(PI * 1.25, PI * (1.25 - 1.5 * lit), q(6, 16, 40)); sweep(on(M, [(math.cos(t) * r * 1.285, math.sin(t) * r * 1.285) for t in a], .0009), [(-.0007, 0), (.0007, 0), (0, .0006)], 'glow', col if col != WHITE else BLUE, up=K.up_of(M), name='climate')


def stack():
    """The body in the middle: leather cheeks, a black panel with the three round controls, a row of keys below."""
    st = []
    for v, wd, z_ in ((.0580, .1330, -.0140), (.0300, .1340, -.0110), (-.0500, .1320, -.0110), (-.0900, .1290, -.0170), (-.1240, .1260, -.0380), (-.1640, .1240, -.0700)): st.append((-v, [tuple(on(ST, [(x, v, z)])[0]) + (r,) for x, z, r in ((-wd - .004, z_ - .160, 0), (-wd, z_, .016), (wd, z_, .016), (wd + .004, z_ - .160, 0))]))
    G, _ = K.net(st, q(5, 11, 25), seg=q(1, 2, 4)); s = K.Sheet([G]); s.part('leather', HIDE, name='stack', smooth=60)
    if S.LEVEL:
        for sg in (-1, 1): P, N = s.trace(on(ST, [(sg * .1255, v, -.008) for v in np.linspace(.046, -.096, 30)]), q(6, 20, 60)); K.seam(P + N * .0002, N, rows=1, w=.0030, col=THREAD)
    o = K.ccw(rounded([(-.1180, -.0290), (.1180, -.0290), (.1200, .0350), (-.1200, .0350)], .0080, q(1, 3, 6))); F = at(ST, 0, 0, -.0112); plate(o, .0090, 'gloss', PIANO, F, r=.0012, seg=q(1, 1, 2), name='climate')
    sweep(on(F, K.grow(np.asarray(o), .0004), .0070), [(-.0008, -.0012), (.0010, -.0012), (.0010, .0008), (-.0008, .0012)], 'metal', SATIN, closed=True, up=K.up_of(F), name='climate', smooth=40)
    C = at(F, 0, .0030, .0090)
    dialed(at(C, -.0800, 0), .0225, '21.5', sub='AUTO', lit=.50); dialed(at(C, 0, 0), .0225, '*fan', sub='3', lit=.42); dialed(at(C, .0800, 0), .0225, '20.0', sub='SYNC', lit=.38)
    if S.LEVEL: [K.icon(k, .0076, at(C, 0, 0, .0004), sg * .0400, dy, 0xc9d0da) for sg, k, dy in ((-1, 'seat' if 'seat' in getattr(K, 'ICONS', {}) else 'heat', -.0180), (1, 'heat', -.0180), (-1, 'defrost', .0190), (1, 'rear', .0190))]
    B = at(ST, 0, -.0530, -.0110); plate(rect(.2300, .0270, .0060, q(1, 3, 6)), .0070, 'gloss', PIANO, at(B, 0, 0, -.0020), r=.0010, seg=q(1, 1, 2), name='bar')
    K.keys(at(B, 0, 0, .0050), ['launch', 'esc', 'hazard', 'exhaust', 'wing', 'park'], .0330, .0170, .0016, high=.0026, lamps=(3,), lamp=BLUE, size=.0092)


def cabin():
    """Everything in front of you that stays still."""
    top(); layers(); lower(); instruments(); tablet(); stack(); K.facing([GAME['dials']] + GAME['screens'])


# ------------------------------------------------------------------------------------------------ steering wheel

def wheel():
    """Three broad spokes, a flat foot, pricked leather in the grips, a blue mark on top; carbon in the lower half of the rim."""
    RIM.cover([(0, 4.5, 'leather', 0x2f7bff), (4.5, 50, 'leather', 0x343942), (50, 126, 'punched', 0x343942), (126, 180, 'leather', 0x343942)], stitch=THREAD)
    K.arm([(.040, .0180, -.0140, .0150), (.082, .0100, -.0050, .0135), (.128, .0020, .0000, .0130), (.168, -.0030, .0010, .0150)], 'gloss', 0x15171c, shine=0x9ea5b0)
    K.arm([(.0060, -.0380, -.0120, .0130), (.0100, -.0800, -.0050, .0105), (.0160, -.1180, .0000, .0095), (.0200, -.1480, .0010, .0110)], 'metal', 0x8d939d, shine=0xc6cad2)
    for sg in (-1, 1): K.thumbs(Matrix.Translation((0, 0, .0010)), rounded([(.0640, .0300), (.1180, .0220), (.1300, .0020), (.1150, -.0190), (.0640, -.0200)], [.004, .006, .006, .006, .004], q(1, 3, 6)), sg, 'cruise' if sg > 0 else 'audio', col=0x15161a)
    from cars.rs5.front import diamonds, rsbadge
    o = K.mirrored([(0, .0480), (.0420, .0460), (.0600, .0280), (.0620, -.0060), (.0480, -.0360), (.0200, -.0540), (0, -.0560)]); o = rounded(K.ccw(o), [.016 if abs(x) > 1e-6 else .02 for x, y in K.ccw(o)], q(2, 5, 10)); F = K.hubpad(o, .0200, 0, .0095, .0045, 0x343942, stitch=THREAD); diamonds(at(F, 0, .0010, -.0004), .0145, 0xa9aeb7)
    B = Matrix.Translation((0, -.1230, .0068)); plate(rounded([(-.0240, -.0100), (.0240, -.0100), (.0220, .0100), (-.0220, .0100)], .004, q(1, 2, 4)), .0050, 'gloss', 0x0d0e11, at(B, 0, 0, -.0040), r=.0010, seg=1, name='badge'); rsbadge(at(B, 0, 0, .0016), .0130) if S.LEVEL else None
    lathe([(.044, -.046), (.050, -.040), (.052, -.022), (.040, -.018)], q(16, 32, 72), 'trim', 0x15181c, name='boss')


def paddle(sg): K.paddle(sg, h=.088, col=0x5d646f, inlay=None)
