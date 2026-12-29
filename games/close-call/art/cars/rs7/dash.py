"""The Vorsa RS7's dashboard and steering wheel: architecture in flat layers, from door to door.

A thin leather wing; under it one dark line in which all the vents hide; a band of black glass; a ledge of open-pore wood between two bright lines; below that
Cognac leather. In the middle two touch screens stand above one another, turned a little to the driver, the lower one leaning back towards the console.
Tools: art/kit/dash.py. The numbers in GAME are where the live pictures hang (notes/pipeline.md)."""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import dash as K
from kit.dash import q, on, at, board, rect, disc

EX, EY, EZ = S.EYE; XI = S.XIN
HIDE, COGNAC, DEEPCOG, PLASTIC, PIANO = 0x37302d, 0x7e533e, 0x634233, 0x25252a, 0x0b0b0e      # espresso leather, Cognac, its darker sister, hard parts, black glass
WOOD, THREAD, COPPER, ALU, RED = 0x594a40, 0xd8a873, 0xb98350, 0xa9aeb7, 0xff3a26

D = board((EX, .9860, .5080), 0, .34); DW = .2860; DH = DW * 288 / 768                            # the instruments: one wide screen
UP = board((.0040, .8830, .5060), -.13, .20); UW, UH = .2620, .2620 * 226 / 520                    # the upper touch screen
LO = board((.0060, .7190, .4270), -.11, .66); LW, LH = .2220, .2220 * 214 / 440                    # the lower one
RIM = K.Rim(r=.178, tube=.0170, sq=2.25, flat=.86, grip=.12, thumb=1.0)
GAME = dict(dials=K.glass(D, DW, DH), screens=[K.glass(UP, UW, UH, show='map'), K.glass(LO, LW, LH, show='hvac')], rim=RIM.game(), light=2.3)

FOOT_Z = pchip([0, .213, .426, .596, .724, .792, .852], [1.224, 1.208, 1.160, 1.096, 1.036, 1.000, .966])     # the foot of the windscreen, from the body's own glass
FOOT_Y = pchip([0, .213, .426, .596, .724, .792, .852], [.910, .910, .913, .922, .931, .934, .936])


def ends(x, frm): return float(ease((abs(x) / XI - frm) / (1 - frm)))
def nose(x): return .548 - .078 * ends(x, .42) ** 1.25                 # where the front edge of the wing runs: it comes round to the people at both ends
def crest(x): return .9500 + .0200 * ends(x, .55)                      # and how high


# heights of the layers under the crest
LIP, VENT, GLASS0, GLASS1, WOOD1 = -.0310, -.0385, -.0460, -.1250, -.1660


def wing():
    """The top: leather over a slim wing with a double seam, the slots along the glass, a mesh for the middle speaker. It runs on under
    the glass's edge and the tray, right up to the hood."""
    fy, fz = (lambda x: float(FOOT_Y(abs(x)))), (lambda x: float(FOOT_Z(abs(x))))
    sec = lambda x: [(fy(x) - .0046, fz(x) + .0040), (crest(x) - .0030, nose(x) + .200, .12), (crest(x), nose(x) + .016, .016), (crest(x) - .0085, nose(x), .0085), (crest(x) + LIP + .0020, nose(x) + .0055, .0045), (crest(x) + LIP, nose(x) + .044)]
    s, corner, _ = K.across(sec, seg=q(1, 3, 6), arc=q(2, 4, 8)); K.defroster(s, -.56, .56, lambda x: fz(x) - .098, .020); [K.demister(s, sg * .745, .800, .075, .040) for sg in (1, -1)]
    if S.LEVEL:
        P, N = s.trace([(x, crest(x), nose(x) + .034) for x in np.linspace(XI * .985, -XI * .985, 90)], q(10, 70, 240)); K.seam(P + N * .0002, N, rows=2, w=.0052, col=THREAD)
        K.speaker(s, rounded([(-.105, .905), (.105, .905), (.090, .975), (-.090, .975)], .016, q(1, 3, 6)), mesh=0x34302f)
        p = s.board((0, .95, .80), (-1, 0, 0)); lathe([(.0060, -.001), (.0056, .0016), (0, .0024)], q(8, 14, 28), 'gloss', 0x0c0d10, p, name='sun sensor')
    s.part('leather', HIDE, name='wing', smooth=60); return s


def layers():
    """Under the wing: the slot with its hidden vents, the band of black glass, the wooden ledge, and the bright and red lines between them."""
    X = np.linspace(XI * .985, -XI * .985, 61); line = lambda dy, dz: np.array([(x, crest(x) + dy, nose(x) + dz) for x in X])
    K.bandvent(line(VENT, .0130), (0, 1, 0), .0105, slats=2, deep=.030, dividers=(.20, .385, .60, .80), frame_=('metal', 0x6b7079), blade=0x191a1f, tabs=(.10, .285, .70, .90))
    sec = lambda x: [(crest(x) + GLASS0 + .0010, nose(x) + .040), (crest(x) + GLASS0, nose(x) + .0230, .0020), (crest(x) + GLASS1, nose(x) + .0040, .0020), (crest(x) + GLASS1 - .0010, nose(x) + .020)]
    b, _, _ = K.across(sec, seg=q(1, 2, 4), arc=q(1, 2, 4)); b.part('gloss', PIANO, name='glass band', smooth=30)
    bright = [(-.0011, -.002), (.0011, -.002), (.0013, .0006), (.0006, .0014), (-.0006, .0014), (-.0013, .0006)]
    for dy, dz in ((GLASS0 + .0012, .0215), (GLASS1 - .0022, .0010)): P = K.even(line(dy, dz), q(9, 31, 91)); sweep(P, bright, 'metal', ALU, up=(0, .25, -1), name='bright line', smooth=40)
    K.ambient(line(GLASS1 - .0052, .0022), RED, r=.0013)
    # the ledge: wood with an open grain that runs along the car's width, a bright edge below
    n = q(17, 49, 221); m = q(3, 6, 20); xs = np.linspace(XI, -XI, n); G, C = [], []; base = lin(WOOD)
    for x in xs:
        row = []
        for j, v in enumerate(np.linspace(0, 1, m)):
            y = crest(x) + GLASS1 - .0070 + (WOOD1 - GLASS1 + .0070) * v; z = nose(x) - .0010 - .0190 * v ** .85; row.append((x, y, z)); f = math.sin(v * 21 + 2.2 * math.sin(x * 3.1 + v * 2.0) + .6 * math.sin(x * 11)) + .5 * math.sin(v * 57 + 3.1 * math.sin(x * 2.3) + x * 6); C.append(base * (.80 + .22 * f))
        G.append(row)
    K.towards(grid(np.array(G), 'soft', np.clip(np.array(C), 0, 1), name='wood', smooth=40), (0, 1.3, -.3))
    P = K.even(line(WOOD1 - .0010, -.0210), q(9, 31, 91)); sweep(P, bright, 'metal', ALU, up=(0, .35, -1), name='bright line', smooth=40)
    if S.LEVEL:  # two hair lines of aluminium let into the wood
        for v in (.36, .68): P = K.even(np.array([(x, crest(x) + GLASS1 - .0070 + (WOOD1 - GLASS1 + .0070) * v, nose(x) - .0010 - .0190 * v ** .85 - .0002) for x in X]), q(9, 25, 91)); sweep(P, [(-.0006, -.0010), (.0006, -.0010), (.0006, .0005), (-.0006, .0005)], 'metal', 0xb9bec7, up=(0, .35, -1), name='inlay', smooth=30)
    if S.LEVEL:  # what shines through the glass: the name on the passenger's side, the lamp switches beside the door
        B = b.board((-.5550, crest(.555) - .086, .55)); K.legend('RS7', .0230, at(B, 0, 0, .0006), 0, 0, RED, 'glow', shear=.22, space=1.10, fat=.012); K.ribbon([[(-.0560, -.0150), (.0560, -.0150)]], .0007, at(B, 0, 0, .0006), 0x9aa0a8, 'trim')
        L = b.board((.6950, crest(.695) - .086, .53)); [K.icon(k, .0115, at(L, 0, 0, .0006), (i - 1.5) * .0290, 0, 0xe9ecf2 if i != 1 else 0x58e08a) for i, k in enumerate(('side', 'low', 'fog', 'mirror'))]
        for i in range(3): K.ribbon([[((i - 1) * .0290, -.0080), ((i - 1) * .0290, .0080)]], .0005, at(L, 0, 0, .0006), 0x3a3d45, 'trim')


def lower():
    """The leather below: knee panel, glovebox with a hidden latch, all in Cognac with a dark foot."""
    y = lambda x, d: crest(x) + d; z = nose
    sec = lambda x: [(y(x, WOOD1 - .0030), z(x) + .010), (y(x, WOOD1 - .0035), z(x) - .0200, .0040), (y(x, -.1880), z(x) - .0230, .012), (y(x, -.2650), z(x) - .0020, .050), (y(x, -.3500), z(x) + .0520, .030), (y(x, -.3680), z(x) + .230)]
    s, _, _ = K.across(sec, seg=q(1, 3, 6), arc=q(2, 4, 8))
    if S.LEVEL:
        for a, b in ((XI * .985, .160), (-.150, -XI * .985)): P, N = s.trace([(x, y(x, -.1960), z(x) - .02) for x in np.linspace(a, b, 60)], q(10, 40, 130)); K.seam(P + N * .0002, N, rows=1, side=-1, w=.0040, col=0x3a2a20)
    v = View((0, 0, 1), (0, 1, 0)); v.u = Vector((-1, 0, 0)); L = rounded([(.205, .7440), (.735, .7500), (.715, .6280), (.215, .6200)], [.010, .010, .022, .020], q(1, 4, 8)); K.lid(s, L, v, 'leather', COGNAC, name='glovebox'); M = s.board((-.470, .7330, .50)); plate(rect(.0900, .0070, .0030), .0036, 'metal', ALU, at(M, 0, 0, -.0010), r=.0010, seg=q(1, 1, 3), name='latch')
    if S.LEVEL: B = s.board((.700, .690, .50)); plate(rect(.0520, .0220, .0050), .0030, 'trim', 0x101114, at(B, 0, 0, -.0008), r=.0008, name='boot'); K.keys(at(B, 0, 0, .0018), ['rear', 'eject'], .0220, .0160, high=.0026, lamps=None, size=.0090)
    s.part('leather', COGNAC, name='lower', smooth=60)


def instruments():
    """A flat wide screen under a slim hood, dark leather outside, black inside, with a bright line round its glass."""
    o = rounded([(-.1700, -.0640), (.1700, -.0640), (.1660, .0610), (-.1660, .0610)], [.010, .010, .020, .020], q(1, 4, 8)); hole = rect(DW + .0030, DH + .0030, .0060, q(1, 3, 6)); K.mask(D, o, [hole], t=.0080, slot='gloss', col=0x0c0c0f, r=.0010, name='mask'); F = at(D, 0, 0, .0080)
    K.ringband(F, [(K.grow(hole, .0030), -.0002), (K.grow(hole, .0028), .0011), (K.grow(hole, .0016), .0015), (K.grow(hole, .0003), .0008), (hole, -.0070)], 'metal', 0x7a7f88, name='bezel'); plate(K.ccw(K.grow(hole, .0008)), .0004, 'gloss', 0x050608, at(D, 0, 0, -.0030), name='mask')
    K.hood(D, K.flatroof(.3520, .1480, .0110, .0300, -.0790), thick=.0110, front=.0560, back=.165, slope=.42, slot='leather', col=HIDE, r=.0050, stitch=THREAD, drop=.16)
    K.column(PLASTIC, ('light', 'wiper'), style='modern')


def tablet(M, w, h, W, H, deep, dy=0.0):
    """A slab of black glass with a thin bright edge, a live screen in it."""
    o = rect(W, H, .0070, q(2, 4, 8), y=dy); K.ringband(M, [(K.grow(o, -.0010), -deep), (o, -deep + .0040), (o, -.0012), (K.grow(o, -.0005), .0004), (K.grow(o, -.0016), .0008)], 'gloss', 0x101115, name='screen'); hole = rect(w, h, .0010, 1)
    plate(K.ccw(K.grow(o, -.0014)), .0016, 'gloss', PIANO, at(M, 0, 0, -.0008), r=.0003, holes=[K.ccw(hole)[::-1]], name='screen'); plate(K.ccw(K.grow(hole, .001)), .0004, 'gloss', 0x050608, at(M, 0, 0, -.0022), name='screen')
    sweep(on(M, K.grow(o, .0003), -.0006), [(-.0008, -.0012), (.0010, -.0012), (.0010, .0010), (-.0008, .0014)], 'metal', ALU, closed=True, up=K.up_of(M), name='screen', smooth=40)


def middle_():
    """The two touch screens, the panel of black glass that joins them and the body that carries the lower one down to the console."""
    st = []; W_ = .1530
    for i, (B_, v, z_, r) in enumerate(((UP, .0690, -.0300, .010), (UP, .0680, -.0130, .010), (UP, -.0700, -.0110, .010), (UP, -.0860, -.0125, .012), (LO, .0840, -.0140, .012), (LO, .0600, -.0120, .012))): wd = W_ - .0180 * max(0, i - 2) / 3; st.append((-i * .05, [tuple(on(B_, [(x, v, z)])[0]) + (rr,) for x, z, rr in ((-wd - .003, z_ - .090, 0), (-wd, z_, r), (wd, z_, r), (wd + .003, z_ - .090, 0))]))
    G_, _ = K.net(st, q(6, 14, 34), seg=q(1, 2, 4)); K.Sheet([G_]).part('gloss', PIANO, name='screen panel', smooth=50)
    for sg in (-1, 1): P = K.even(spline([tuple(on(B_, [(sg * w_, v, z)])[0]) for B_, w_, v, z in ((UP, W_ + .0006, .0640, -.0150), (UP, W_ + .0006, -.0660, -.0130), (UP, W_ - .0010, -.0790, -.0190), (UP, W_ - .0060, -.0850, -.0420))], 8), q(5, 12, 40)); tube(P, .0012, 'metal', ALU, n=q(4, 5, 8), name='bright line')
    tablet(UP, UW, UH, .2900, .1420, .0260); tablet(LO, LW, LH, .2500, .1360, .0180, dy=.0020)
    # the body behind the lower screen: Cognac cheeks, a bright line where they meet the glass, a dark foot that runs into the console
    st = []
    for v, wd, z_ in ((.0860, .1270, -.0200), (.0560, .1290, -.0165), (0, .1310, -.0150), (-.0760, .1320, -.0150), (-.1180, .1320, -.0300), (-.1500, .1300, -.0560)): st.append((-v, [tuple(on(LO, [(x, v, z)])[0]) + (r,) for x, z, r in ((-wd - .004, z_ - .200, 0), (-wd, z_, .016), (wd, z_, .016), (wd + .004, z_ - .200, 0))]))
    G, _ = K.net(st, q(5, 9, 21), seg=q(1, 2, 4)); s = K.Sheet([G]); s.part('leather', HIDE, name='stack', smooth=60)
    if S.LEVEL:
        for sg in (-1, 1): P, N = s.trace(on(LO, [(sg * .1220, v, -.012) for v in np.linspace(.050, -.104, 30)]), q(6, 20, 60)); K.seam(P + N * .0002, N, rows=1, w=.0030, col=THREAD)
    F = at(LO, 0, -.0905, -.0130); plate(rect(.2440, .0340, .0060, q(1, 3, 6)), .0060, 'gloss', PIANO, at(F, 0, 0, -.0010), r=.0010, seg=q(1, 1, 2), name='bar'); K.startbutton(at(F, -.0990, 0, .0040), .0128, 0x16171b, halo=RED, ring_=ALU)
    K.keys(at(F, .0020, 0, .0044), ['hazard', 'esc', 'exhaust', 'wing', 'park'], .0270, .0180, .0016, high=.0022, lamps=(2,), lamp=RED, size=.0092); K.knob(at(F, .0990, 0, .0040), .0120, .0120, 'alu', collar=0x3a3c43)


def cabin():
    """Everything in front of you that stays still."""
    wing(); layers(); lower(); instruments(); middle_(); K.facing([GAME['dials']] + GAME['screens'])


# ------------------------------------------------------------------------------------------------ steering wheel

def wheel():
    """Three slim spokes in brushed metal, a flat foot, pricked leather where the hands lie, a copper mark on top."""
    RIM.cover([(0, 4.5, 'leather', COPPER), (4.5, 48, 'leather', HIDE), (48, 128, 'punched', HIDE), (128, 180, 'leather', HIDE)], stitch=THREAD)
    K.arm([(.040, .0250, -.0140, .0120), (.080, .0190, -.0050, .0100), (.126, .0120, .0000, .0095), (.168, .0080, .0010, .0120)], 'metal', 0x8d939d, shine=0xc6cad2)
    K.arm([(.0230, -.0380, -.0120, .0095), (.0290, -.0800, -.0050, .0080), (.0370, -.1180, .0000, .0080), (.0420, -.1500, .0010, .0095)], 'metal', 0x8d939d, shine=0xc6cad2)
    for sg in (-1, 1): K.thumbs(Matrix.Translation((0, 0, .0010)), rounded([(.0660, .0330), (.1180, .0260), (.1300, .0060), (.1160, -.0120), (.0660, -.0150)], [.004, .006, .006, .006, .004], q(1, 3, 6)), sg, 'cruise' if sg > 0 else 'audio', col=0x15161a)
    o = K.mirrored([(0, .0420), (.0520, .0420), (.0660, .0180), (.0560, -.0260), (.0340, -.0520), (0, -.0560)]); o = rounded(K.ccw(o), [.014 if abs(x) > 1e-6 else .02 for x, y in K.ccw(o)], q(2, 5, 10)); F = K.hubpad(o, .0200, 0, .0095, .0045, HIDE, stitch=THREAD)
    from cars.rs7.front import diamonds, rsbadge; diamonds(at(F, 0, .0000, -.0004), .0230, 0xb9bec7)
    B = Matrix.Translation((0, -.1240, .0075)); plate(rounded([(-.0300, -.0120), (.0300, -.0120), (.0260, .0120), (-.0260, .0120)], .004, q(1, 2, 4)), .0050, 'gloss', 0x0d0e11, at(B, 0, 0, -.0040), r=.0010, seg=1, name='badge'); rsbadge(at(B, 0, 0, .0016), .0150) if S.LEVEL else None
    lathe([(.044, -.046), (.050, -.040), (.052, -.022), (.040, -.018)], q(16, 32, 72), 'trim', 0x15181c, name='boss')


def paddle(sg): K.paddle(sg, h=.080, col=0x747a84, inlay=None)
