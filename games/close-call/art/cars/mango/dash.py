"""The Mango RS's dashboard and steering wheel, after the square dash of the early-nineties rally hatchback (what is where: notes in car-notes/mango-real.md).

One black block runs level from door to door. Its driver's half stands five centimetres out as a single frame: the deep box with the instruments, a brushed plate
with the push-button starter over two oil gauges, a strip with two thumb wheels, two vents above each other. A tall vent stands beside each door, the big smooth lid
is the glovebox. Under the block lies a hollow and then a padded roll; the stack hangs below the middle: radio, square keys, three slide windows, three knobs, a tray.
Tools: art/kit/dash.py. The numbers in GAME are where the live pictures hang (notes/pipeline.md), js/dials/mango.js draws them.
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
YELLOW, RED, GREEN = 0xffc317, 0xd0202a, 0x3fd67a
PAD, SHELL, BOX, PIT, KEYS, HIDE = 0x444445, 0x44423f, 0x343230, 0x0f0f0f, 0x474643, 0x3d3d3d   # grained pad, smooth plastic, insides, deep holes, keys, leather
PRINT, ALUMIN = 0xe4e2da, 0xc4c0b4

# ---- where things are. The block's front leans a little: its top is further from you
TOP, LOW, FRONT, BACK, TILT = 1.045, .884, .462, .516, .020          # upper and lower edge; z of the driver's frame and of the passenger's side; how far the lower edge comes nearer
RAKE = math.atan(TILT / (TOP - LOW))
FX, FW, FH = .2150, .7000, .1500                                    # the frame: its middle, width, height
F = board((FX, (TOP + LOW) / 2, FRONT - TILT / 2 - .0020), 0, RAKE)
fx = lambda x: FX - x                                               # a place in the car on the frame's board
MOUTH = (fx(.3530), 0, .4080, .1340)                                 # the three openings in the frame: middle, width, height
MIDDLE = (fx(.0725), 0, .1240, .1340)
AIR = (fx(-.0650), 0, .1200, .1340)
D = board((EX, .9400, .5480), 0, .27); PIC_W, PIC_H = .3400, .1000   # the light grey panel with eight... six of the dials, deep in its box
OIL = at(F, MIDDLE[0], -.0365, -.0110); OIL_W, OIL_H = .1160, .0520   # the oil gauges
SHEET = (1020, 460); CUT = 300 / 460; OILCUT = 156 / 460              # one picture for both: the panel above, the oil gauges below left
C = board((0, .7370, .4370), 0, .13); STACK_W, STACK_H = .210, .272   # the stack
RADIO, RADIO_SIZE = at(C, 0, .0800, -.0040), (.1800, .0520)
SHOW = at(RADIO, -.0500, .0120, .0062); SHOW_SIZE = (.0560, .0150)    # its display
RIM = K.Rim(r=.177, tube=.0156, sq=2, flat=0, grip=.10, thumb=.8)

GAME = dict(dials=[K.glass(D, PIC_W, PIC_H, crop=(0, 1 - CUT, 1, 1)), K.glass(OIL, OIL_W, OIL_H, crop=(0, 0, 348 / 1020, OILCUT))],
            screens=[K.glass(SHOW, *SHOW_SIZE, show='radio')], rim=RIM.game(), light=3.0)

FOOT_Z = pchip([0, .179, .357, .5, .608, .665, .715], [.915, .911, .888, .857, .826, .806, .787])     # the foot of the glass inside: 48 mm behind the cowl line of the body, whose slotted tray lies between
FOOT_Y = lambda x: .9285                                                             # high enough to hide that tray from the driver
EDGE_L, EDGE_R = FX + FW / 2 + .004, FX - FW / 2 - .004                               # where the driver's frame ends


def face_z(x):
    """z of the block's upper edge: the frame stands out, softly on the door's side, with a step on the passenger's."""
    if x >= EDGE_L: return BACK - .010 + (FRONT - BACK + .010) * (1 - float(ease((x - EDGE_L) / .042)))
    return FRONT if x > EDGE_R else BACK


ROLL_Z = lambda x: .462 + .020 * K._ends(x, .70)                     # front of the padded roll


def section(x):
    fz, fy, z, r = FOOT_Z(abs(x)), FOOT_Y(abs(x)), face_z(x), ROLL_Z(x); t = TOP - (z - FRONT) * .10
    return [(fy - .080, fz + .008), (fy - .0030, fz + .002, .004), (1.0220, .640, .10), (t, z + .002, .0130), *((y, z + .002 - (TILT + .002) * (t - y) / (t - LOW)) for y in (.9670, .9450)), (LOW, z - TILT, .0080), (LOW - .006, z - TILT + .008, .003), (.8420, .5360, .030),
            (.8600, r + .020, .018), (.8480, r + .001, .018), (.8060, r + .004, .016), (.8000, r + .016, .004), (.6500, r + .080, .030), (.6350, .86)]


def body():
    """Top, block, hollow, padded roll and knee panel in one sheet, with its openings."""
    X = [-S.XIN, -.66, -.55, -.30, EDGE_R - .0035, EDGE_R, EDGE_R + .0020, .05, .35, EDGE_L - .010, EDGE_L, EDGE_L + .014, EDGE_L + .028, EDGE_L + .042, S.XIN]
    s, _, _ = K.across(section, X, extra=(-.4040, -.4260, EDGE_R - .0035, EDGE_R - .0018, EDGE_R, EDGE_R + .0020, EDGE_R + .010, EDGE_L, *(EDGE_L + .042 * t for t in (.15, .3, .5, .7, .85, 1))))
    K.bore(s, F, rect(FW - .012, FH - .012, .016), depth=.012)
    for sg in (1, -1): K.bore(s, side(sg), rect(.0820, .1440, .006), depth=.010)
    # the glovebox: one big smooth lid, a round lock, a flat grip under it
    v = View((0, 0, 1), (0, 1, 0)); v.u = Vector((-1, 0, 0)); K.lid(s, rounded([(.1720, .8960), (.6080, .8960), (.6080, 1.0290), (.1720, 1.0290)], .010, q(1, 3, 6)), v, 'soft', PAD, lift=.0016, name='glovebox', where=lambda c: c.z < .56)
    P = s.board((-.4150, .9560, .49)); lathe([(.0088, -.001), (.0088, .0022), (.0078, .0032), (.0060, .0026), (0, .0024)], q(12, 26, 56), 'trim', 0x1c1c1f, P, name='lock'); K.bar(at(P, 0, 0, .0027), 0, 0, .0012, .0070, 0x060607, 'trim')
    P = s.board((-.4150, .9130, .49)); plate(rect(.0760, .0100, .0030), .0030, 'trim', 0x1a1a1d, at(P, 0, 0, -.0006), r=.0010, name='grip'); plate(rect(.0700, .0050, .0016), .0010, 'trim', PIT, at(P, 0, -.0010, .0020), name='grip')
    n = 7; w, g = .1400, .0320   # a row of slots along the glass
    for i in range(n): m = (i - (n - 1) / 2) * (w + g); K.defroster(s, m - w / 2, m + w / 2, lambda x: FOOT_Z(abs(x)) - .048, .0150, col=0x1b1b1e)
    s.part('soft', PAD, name='dash', smooth=48)
    if S.LEVEL:   # the grain changes under the block: a fine line where the lower half is fixed to it
        for a, b in ((-.700, EDGE_R - .012), (EDGE_L + .046, .700)):
            P, N = s.trace([(x, .8800, face_z(x) - TILT + .010) for x in np.linspace(a, b, 24)], q(6, 20, 50)); K.crease(P, .0007, up=N)
    for sg in (1, -1):  # a small grille low at each end
        G = s.board((sg * .612, .735, ROLL_Z(.612) + .04)); o = np.asarray(rounded([(-.066, -.024), (.066, -.024), (.066, .022), (-.066, .022)], .006, q(1, 2, 4))); plate(K.grow(o, .0024), .0070, 'trim', 0x38373a, at(G, 0, 0, -.0040), r=.0012, seg=q(1, 1, 3), name='grille'); plate(o, .0006, 'trim', 0x121213, at(G, 0, 0, .0029), r=0, name='grille')
        for i in range(q(0, 6, 13)): n = q(1, 6, 13); box((0, -.0010 + ((i + .5) / n - .5) * .0400, .0036), (.1270, .0400 / n * .45, .0012), 'trim', 0x3a393b, r=0, M=G, name='grille')
    return s


def side(sg):
    """The board of the tall vent beside a door."""
    x = .6655; z = face_z(sg * .70); return board((sg * x, (TOP + LOW) / 2 + .0005, z - TILT / 2 - .0030), 0, RAKE)


# ------------------------------------------------------------------------------------------------ the block

def lipped(M, w, h, r, slot='trim', col=SHELL, high=.0046, wide=.0060):
    """The raised edge of a frame, soft outside, falling inwards to the panel."""
    O = np.asarray(rect(w, h, r, q(2, 4, 9))); K.ringband(M, [(K.grow(O, .0010), -.0060), (K.grow(O, .0012), .0012), (K.grow(O, .0002), high * .82), (K.grow(O, -.0016), high), (K.grow(O, -wide * .55), high * .90), (K.grow(O, -wide), .0004)], slot, col, name='frame', smooth=60)


def frame_():
    """The frame in front of the driver: a raised edge all round and one panel with three openings."""
    o = rect(FW - .0080, FH - .0080, .0170, q(2, 4, 9)); H = [rounded([(m - w / 2, v - h / 2), (m + w / 2, v - h / 2), (m + w / 2, v + h / 2), (m - w / 2, v + h / 2)], .0120 if i < 2 else .0050, q(2, 3, 7)) for i, (m, v, w, h) in enumerate((MOUTH, MIDDLE, *((AIR[0], sg * .0338, .1090, .0575) for sg in (1, -1))))]
    K.mask(at(F, 0, 0, -.0040), o, H, t=.0050, col=SHELL, r=.0010, name='frame'); lipped(F, FW, FH, .0200)
    for h in H[:2]: h = np.asarray(K.ccw(h)); K.ringband(F, [(K.grow(h, .0030), .0006), (K.grow(h, .0022), .0019), (K.grow(h, .0008), .0022), (K.grow(h, -.0004), .0012), (K.grow(h, -.0006), -.0040)], 'trim', SHELL, name='frame', smooth=60)
    # the box of the instruments: walls that run back to the panel
    m, v, w, h = MOUTH; k = q(2, 3, 7); mouth = [tuple(p) for p in on(F, rect(w + .0004, h + .0004, .0120, k, m, v), -.0036)]; K.well(mouth, D, rect(PIC_W - .0030, PIC_H - .0030, .0060, k), .0016, 'trim', BOX, name='box')
    if S.LEVEL:  # a slim ledge under the roof of the box, as in the real one
        P = on(D, [(-.166, .0560, .0200), (.166, .0560, .0200)]); sweep(P, rounded([(-.0014, -.010), (.0014, -.010), (.0014, .012), (-.0014, .012)], .0008, 1), 'trim', 0x2c2c2f, up=(0, 1, 0), name='box')


def middle():
    """The plate with the starter, the oil gauges under it, the strip with the thumb wheels."""
    m, v, w, h = MIDDLE; k = q(1, 3, 6); M = at(F, m, v, 0); B = at(M, 0, 0, -.0135); plate(rect(w + .004, h + .004, .004), .0010, 'trim', BOX, at(B, 0, 0, -.0045), name='insert')
    o = np.asarray(rect(w + .0010, h + .0010, .0110, k)); K.ringband(M, [(o, -.0030), (o, -.0190)], 'trim', BOX, name='insert', to=(0, 0, .5))
    for y0, y1 in ((-.0030, .0660), (-.0660, -.0090)):  # two frames, each with a bevel falling inwards
        O = np.asarray(rect(w - .0030, y1 - y0, .0040, k, 0, (y0 + y1) / 2)); K.ringband(M, [(K.grow(O, .0008), -.0130), (K.grow(O, .0006), -.0014), (O, .0002), (K.grow(O, -.0016), .0004), (K.grow(O, -.0028), -.0010), (K.grow(O, -.0050), -.0106)], 'trim', 0x2a2a2d, name='insert', smooth=40)
    P = at(M, 0, .0315, -.0112); plate(rect(.1160, .0620, .0030), .0030, 'trim', ALUMIN, P, r=.0006, seg=q(1, 1, 3), name='start plate')
    if S.LEVEL == 2:   # brushed
        rng = np.random.default_rng(5)
        for y in np.linspace(-.0290, .0290, 58): a, b = sorted(rng.uniform(-.054, .054, 2)); K.bar(at(P, 0, 0, .00305), (a + b) / 2, y + rng.uniform(-.0004, .0004), max(.012, b - a), .00016, int(rng.choice([0xcac6bb, 0xbdb9ae, 0xcecabf])), 'trim', name='start plate')
    push(at(P, 0, .0010, .0030))
    # thumb wheels for the vents, green dots at their ends
    for y, t in ((.0320, -.0040), (-.0320, .0060)):
        X = at(F, fx(.0030), y, .0010); plate(rect(.0052, .0400, .0016), .0006, 'trim', PIT, X, r=0, name='slider'); n = q(0, 7, 9); plate(rect(.0078, .0190, .0014), .0062, 'trim', 0x303033, at(X, 0, t, .0004), r=.0010, seg=q(1, 1, 3), name='slider')
        for i in range(n): box((0, t + (i - (n - 1) / 2) * .0019, .0067), (.0074, .0008, .0007), 'trim', 0x3d3d40, r=0, M=X, name='slider')
        if S.LEVEL:
            for d, full in ((.0250, True), (-.0250, False)): lathe([(.0017, .0003), (0, .0003)] if full else [(.0019, .0003), (.0013, .0003)], q(6, 12, 24), 'glow', GREEN, at(X, 0, d), name='dot')


def push(M):
    """The starter: a chrome plunger in a knurled collar."""
    n = q(12, 28, 64); K.ridged(M, .0112, 0, .0040, q(16, 40, 60), 'metal', 0xc9cdd2, h=.05, bev=.0005, name='starter'); lathe([(.0106, .0040), (.0100, .0050), (.0084, .0052), (.0078, .0040), (.0074, .0040)], n, 'metal', 0xe2e5e9, M, name='starter')
    lathe([(.0076, .0030), (.0060, .0034)], n, 'trim', PIT, M, name='starter'); lathe([(.0058, .0020), (.0058, .0150), (.0064, .0158), (.0064, .0196), (.0058, .0212), (.0040, .0220), (0, .0223)], n, 'metal', 0xe8ebee, M, name='starter', smooth=38)


def vents():
    m = AIR[0]; w, h = .1060, .0545
    for v in (.0338, -.0338): airbox(at(F, m, v, .0004), w, h, 5, 3, (.022, 0))
    for sg in (1, -1):  # beside the doors: a low slot row on top, a slider with its dots, the tall vent
        M = side(sg); lipped(M, .0880, .1500, .0070, wide=.0040); o = rect(.0830, .1450, .005); H = [K.rect(.0745, .0235, .003, None, 0, .0535), K.rect(.0745, .0940, .004, None, 0, -.0215)]; K.mask(at(M, 0, 0, -.0030), o, H, t=.0042, col=SHELL, r=.0006, name='side vent')
        airbox(at(M, 0, .0535, .0004), .0690, .0180, 3, 2, None, thin=.0030); airbox(at(M, 0, -.0215, .0004), .0690, .0885, 9, 3, (0, 0), thin=.0030); X = at(M, 0, .0330, .0012); plate(rect(.0440, .0034, .0012), .0005, 'trim', PIT, X, r=0, name='slider'); plate(rect(.0150, .0066, .0012), .0050, 'trim', 0x303033, at(X, sg * .008, 0), r=.0010, seg=q(1, 1, 3), name='slider')
        if S.LEVEL: [lathe([(.0017, .0003), (0, .0003)] if i else [(.0019, .0003), (.0013, .0003)], q(6, 12, 24), 'glow', GREEN, at(X, d, 0), name='dot') for i, d in enumerate((-.0310, .0310))]


def airbox(M, w, h, bars, posts, tab, thin=.0040, deep=.020):
    """A vent as these cars had them: a frame with round corners, flat level bars that reach its front, a few thin posts far behind them, one ribbed grip."""
    n = q(2, 3, 6); O = np.asarray(rect(w, h, .0060, n)); K.ringband(M, [(K.grow(O, thin), -.003), (K.grow(O, thin), .0010), (K.grow(O, thin * .75), .0021), (K.grow(O, .0008), .0022), (O, .0012), (K.grow(O, -.0004), -.004), (K.grow(O, -.0008), -deep)], 'trim', SHELL, name='ventframe'); plate(K.grow(O, min(.012, h * .3)), .001, 'trim', 0x0b0b0b, at(M, 0, 0, -deep), name='ventback')
    prof = rounded([(-.0115, -.0004), (-.004, -.0010), (.0012, -.0010), (.0020, 0), (.0012, .0010), (-.004, .0010), (-.0115, .0004)], .0004, 1) if S.LEVEL else [(-.0115, 0), (0, -.0010), (.0018, 0), (0, .0010)]
    for i in range(bars):
        y = (i + 1) / (bars + 1) * h - h / 2; T = M @ Matrix.Translation((0, y, -.0008)) @ Matrix.Rotation(-.16, 4, 'X'); sweep(on(T, [(-w / 2 - .0004, 0, 0), (w / 2 + .0004, 0, 0)]), [(b, a) for a, b in prof], 'trim', 0x37373a, up=K.up_of(T), name='slats', smooth=35)
    for i in range(posts if S.LEVEL else 0): box(((i + 1) / (posts + 1) * w - w / 2, 0, -.0150), (.0014, h, .007), 'trim', 0x2a2a2d, r=0, M=M, name='crossblade')
    if tab is not None:
        T = at(M, tab[0], ((bars // 2) + 1) / (bars + 1) * h - h / 2 + tab[1], .0002); plate(rect(.0200, .0062, .0014), .0050, 'trim', 0x434346, at(T, 0, 0, -.0010), r=.0010, seg=q(1, 1, 3), name='tab'); [box((d * .0022, 0, .0042), (.0007, .0056, .0007), 'trim', 0x55555a, r=0, M=T, name='tab') for d in (range(-3, 4) if S.LEVEL else ())]


# ------------------------------------------------------------------------------------------------ the stack

def stack():
    s = K.stack(C, STACK_W, STACK_W, STACK_H, deep=.130, r=.012, slot='soft', col=PAD, foot=.02); w = STACK_W - .0160
    K.bore(s, at(C, 0, .0030, 0), rect(w, STACK_H - .0230, .010), depth=.010, col=BOX); s.part('soft', PAD, name='stack', smooth=50); O = np.asarray(rect(w, STACK_H - .0230, .010, q(1, 3, 7), 0, .0030))
    K.ringband(C, [(K.grow(O, .0018), .0002), (K.grow(O, .0008), .0016), (K.grow(O, -.0006), .0014), (K.grow(O, -.0012), -.0012), (K.grow(O, -.0014), -.0110)], 'trim', SHELL, name='stack')
    P = at(C, 0, 0, -.0060); tray = rect(.1780, .0480, .006, None, 0, -.0920); plate(K.grow(O, -.0008), .0016, 'trim', 0x2b2b2e, P, r=0, holes=[K.ccw(tray)[::-1]], name='stack'); B = at(P, 0, 0, .0016)
    # an open tray at the foot
    t = np.asarray(K.ccw(tray)); K.ringband(B, [(K.grow(t, .0014), .0001), (K.grow(t, .0008), .0014), (K.grow(t, -.0002), .0010), (t, -.0040), (K.grow(t, -.002), -.0700)], 'soft', 0x2e2d2c, name='tray', to=(0, -.09, .4)); plate(K.grow(t, -.0015), .001, 'soft', 0x1a1a1a, at(B, 0, 0, -.0700), name='tray')
    wireless(); row = .0265
    for i, k in enumerate(('rear', 'ffog', 'rfog', 'hazard', 'rwash', 'rwipe')): K.keys(at(B, (i - 3) * row, .0385, 0), [k], .0232, .0215, high=.0060, col=KEYS, lamps=None, size=.0118, r=.0016, ink=PRINT if k != 'hazard' else 0xff5a48)
    X = at(B, 3 * row, .0385, 0); plate(rect(.0232, .0215, .0016), .0030, 'trim', 0x202023, X, r=.0006, name='dimmer'); T = X @ Matrix.Translation((0, -.0036, -.0030)) @ Matrix.Rotation(PI / 2, 4, 'Y')  # a ribbed wheel lying across, a white wedge over it
    lathe([(.0070, -.0072), (.0080, -.0066), (.0080, .0066), (.0070, .0072)], q(10, 24, 40), 'trim', 0x35353a, T, shape=(lambda a: 1 + .03 * (round(a * 40 / TAU) % 2)) if S.LEVEL else None, smooth=20, name='dimmer'); K.flat([(-.0070, .0052), (.0070, .0050), (.0070, .0088)], [(0, 1, 2)], 'glow', PRINT, at(X, 0, 0, .0032), 'dimmer')
    slides(at(B, 0, .0125, 0)); W = at(B, 0, -.0340, 0)
    for i, u in enumerate((-.0610, 0, .0610)): dialknob(at(W, u, 0), .0172, (.9, -.5, .2)[i])
    for u, k in ((-.0305, 'snow'), (.0305, 'recirc')): M = at(W, u, .0065, 0); lathe([(.0062, 0), (.0062, .0016), (.0056, .0020)], q(8, 20, 40), 'trim', 0x202023, M, name='key'); lathe([(.0052, .0008), (.0051, .0036), (.0044, .0042), (0, .0043)], q(8, 20, 40), 'trim', KEYS, M, name='key'); K.icon(k, .0062, at(M, 0, 0, .0045), 0, 0, PRINT, w=.15); K.bar(at(W, 0, 0, .0002), u, -.0050, .0016, .0016, GREEN if k == 'snow' else 0x303033, 'glow' if k == 'snow' else 'trim')


_beam = [(.0, .62), (.0, -.62)]
K.ICON.update({
    'ffog': [[(.10, .60), (.10, -.60)], K.arc(.10, 0, .60, -90, 90, 9), [(-.15, .42), (-.95, .24)], [(-.15, .02), (-.95, -.16)], [(-.15, -.38), (-.95, -.56)], K.wave(-.55, -.80, .62, .10)],
    'rfog': [[(-.10, .60), (-.10, -.60)], K.arc(-.10, 0, .60, 90, 270, 9), [(.15, .40), (.95, .40)], [(.15, 0), (.95, 0)], [(.15, -.40), (.95, -.40)], K.wave(.55, -.75, .75, .10)],
    'rwipe': [K.shut((-.90, -.55), (.90, -.55), (.90, .55), (-.90, .55)), [(0, -.75), (.42, .25)], [(.12, .30), (.72, .18)]],
    'rwash': [K.shut((-.90, -.75), (.90, -.75), (.90, .25), (-.90, .25)), [(0, -.90), (.42, .02)], [(-.75, .60), (-.55, .75)], [(-.25, .75), (-.10, .92)], [(.25, .75), (.10, .92)], [(.75, .60), (.55, .75)]]})


def dialknob(M, r, turn):
    """One of the three big plain knobs: a dished black disc, one fine line."""
    n = q(14, 32, 80); lathe([(r * 1.16, 0), (r * 1.16, .0008), (r * 1.06, .0012)], n, 'trim', 0x1c1c1f, M, name='knob'); T = K.turned(M, -turn)
    lathe([(r, .0010), (r * .985, .0120), (r * .95, .0142), (r * .88, .0150), (r * .80, .0146), (r * .60, .0136), (0, .0132)], n, 'trim', 0x434346, T, shape=(lambda a: 1 + .012 * (round(a * 48 / TAU) % 2)) if S.LEVEL == 2 else None, smooth=40, name='knob'); K.bar(at(T, 0, 0, .0154), 0, r * .84, .0011, r * .20, PRINT)


def slides(M):
    """Three little windows whose white marks follow the knobs: fan 0 to 3, cold to warm, where the air goes."""
    plate(rect(.1860, .0200, .0024), .0014, 'gloss', 0x101012, M, r=.0004, name='windows'); Fp = at(M, 0, 0, .0016)
    for u in (-.0310, .0310): K.bar(Fp, u, 0, .0008, .0190, 0x35353a, 'trim')
    if not S.LEVEL: return
    for i, t in enumerate(('0', '1', '2', '3')): K.legend(t, .0050, Fp, -.0790 + i * .0088, .0036, PRINT)
    K.icon('fan', .0062, Fp, -.0410, .0036, GREEN, w=.16)
    V = [(-.0170 + .034 * i / 12, .0012) for i in range(13)] + [(-.0170 + .034 * i / 12, .0036 + .0030 * i / 12) for i in range(13)]
    for i in range(12): K.flat([V[i], V[i + 1], V[i + 14], V[i + 13]], [(0, 1, 2, 3)], 'glow', 0x3a82f0 if i < 6 else 0xe8392c, Fp, 'windows')
    for u, k in ((.0420, 'defrost'), (.0600, 'face'), (.0780, 'feet')): K.icon(k, .0072, Fp, u, .0034, PRINT, w=.15)
    for u in (-.0702, .0040, .0420): K.bar(Fp, u, -.0052, .0042, .0036, PRINT)


def wireless():
    """The radio: a cassette player with a green display (its picture is live), one big knob, a row of small round keys."""
    w, h = RADIO_SIZE; n = q(1, 2, 4); O = rect(w, h, .0026, n); plate(O, .0120, 'trim', 0x1d1d20, at(RADIO, 0, 0, -.0060), r=.0012, seg=q(1, 2, 3), name='radio'); Q = at(RADIO, 0, 0, .0060); K.ringband(Q, [(K.grow(np.asarray(O), .0004), -.0020), (K.grow(np.asarray(O), .0030), -.0010), (K.grow(np.asarray(O), .0034), -.0060)], 'trim', 0x29292c, name='radio')
    x, y = -.0500, .0120; dw, dh = SHOW_SIZE; o = np.asarray(rect(dw, dh, .0012, n, x, y)); K.ringband(Q, [(K.grow(o, -.0004), .0001), (K.grow(o, .0008), .0010), (K.grow(o, .0024), .0012), (K.grow(o, .0032), .0002)], 'gloss', 0x0b0b0d, name='display')
    # tape slot with its sprung flap
    s0 = rect(.0860, .0110, .0014, n, .0360, .0130); plate(s0, .0006, 'gloss', 0x050506, at(Q, 0, 0, .0001), name='slot'); plate(rect(.0810, .0070, .0010, n, .0360, .0135), .0014, 'trim', 0x303033, at(Q, 0, 0, .0004), r=.0005, name='slot')
    K.knob(at(Q, -.0720, -.0125, 0), .0085, .0125, 'ribbed', 0x26262a, mark=GREEN, collar=None, turn=.6)
    for i in range(6): X = at(Q, .0010 + i * .0125, -.0165); lathe([(.0038, 0), (.0037, .0018), (.0030, .0023), (0, .0023)], q(6, 14, 30), 'trim', 0x39393c, X, name='key'); (K.legend(str(i + 1), .0034, at(Q, 0, 0, .0003), .0010 + i * .0125, -.0103, GREEN) if S.LEVEL else None)
    for u in (-.0480, -.0260): K.ridged(at(Q, u, -.0130, 0), .0062, 0, .0050, 26, 'trim', 0x2b2b2e, name='key') if S.LEVEL else None; lathe([(.0061, .0050), (.0044, .0056), (0, .0056)], q(8, 20, 40), 'trim', 0x232326, at(Q, u, -.0130), name='key'); lathe([(.0078, .0002), (.0068, .0002)], q(8, 20, 40), 'glow', GREEN, at(Q, u, -.0130), name='radio')
    K.keys(at(Q, .0120, .0015, 0), ['prev', 'next'], .0120, .0052, high=.0014, col=0x303033, lamps=None, size=.0040, r=.0008, ink=GREEN); K.keys(at(Q, .0640, .0015, 0), ['eject'], .0180, .0052, high=.0014, col=0x303033, lamps=None, size=.0040, r=.0008, ink=GREEN)
    if S.LEVEL: K.legend('WAVELINE', .0040, at(Q, 0, 0, .0003), -.0765, .0008, PRINT, 'trim', align='LEFT', fat=.02, space=1.2); [plate(disc(.0012, 10), .0003, 'trim', PIT, at(Q, sg * .0862, v), name='radio') for sg in (-1, 1) for v in (-.017, .017)]


# ------------------------------------------------------------------------------------------------ the column

def column():
    """A narrow shroud that ducks under the block, three plain stalks with block-shaped ends, the lock on the right."""
    W = K.wheel_frame(); P = np.array(K.spline([(0, -.001, -.030), (0, -.004, -.046), (0, -.030, -.082), (0, -.078, -.132), (0, -.112, -.200)], q(2, 4, 8))); o = rounded([(-.040, -.036), (.040, -.036), (.040, .020), (-.040, .020)], [.018, .018, .016, .016], q(2, 4, 8))
    sweep(on(W, P), [(-a, b) for a, b in o][::-1], 'trim', 0x3a3835, up=np.array((W.to_3x3() @ Vector((0, 1, .25)))[:]), scale=lambda t: (.80 + .28 * float(ease(t * 2.5)),) * 2, name='shroud', smooth=50); lathe([(.0260, -.042), (.0260, -.026), (.018, -.026)], q(12, 24, 48), 'trim', 0x2a2a2d, W, name='shroud')
    end = rounded([(-.0110, -.0085), (.0110, -.0085), (.0110, .0070), (-.0110, .0070)], .0030, q(1, 2, 4))
    for a, b, icons, lng in (((-.030, -.006, -.060), (-.2020, .0100, -.0660), ('blinkl', 'blinkr'), .052), ((-.030, -.024, -.066), (-.1950, -.0300, -.0860), ('high', 'low'), .058), ((.030, -.006, -.060), (.1480, .0220, -.0680), ('wipe', 'rwash'), .050)):
        a, b = Vector(a), Vector(b); d = (b - a).normalized(); up = Vector((0, 0, 1)); y = up.cross(d); y = y if y.y > 0 else -y; X = W @ frame(b - d * lng, d, y); X = X if (X.to_3x3() @ up).dot(W.to_3x3() @ up) > 0 else W @ frame(b - d * lng, d, -y)
        sweep(on(W, [a[:], (a + (b - a) * .3)[:], (b - d * lng * .9)[:]]), rounded([(-.0060, -.0050), (.0060, -.0050), (.0060, .0050), (-.0060, .0050)], .0028, q(1, 2, 4)), 'trim', 0x2b2b2e, up=np.array(W.to_3x3().col[2]), name='stalk')
        p = on(X, [(0, 0, 0), (.004, 0, 0), (lng - .003, 0, 0), (lng, 0, 0)]); sweep(p, end, 'trim', 0x3b3b3e, up=np.array(X.to_3x3().col[2]), scale=lambda t: (.86 if t < .05 or t > .95 else 1.0,) * 2, name='stalk', smooth=40); flip = d.x < 0
        if S.LEVEL:
            for i, k in enumerate(icons): Z = at(X, lng * (.34 + .34 * i), 0, .0088); K.icon(k, .0105, K.turned(Z, PI) if flip else Z, 0, 0, PRINT)
    L = W @ Matrix.Translation((.0520, -.034, -.078)) @ Matrix.Rotation(.5, 4, 'Y') @ Matrix.Rotation(.25, 4, 'X'); lathe([(.0165, -.030), (.0165, -.002), (.0150, 0), (.0105, 0), (.0098, -.0016), (0, -.0016)], q(12, 26, 56), 'trim', 0x2c2c2f, L, name='lock')
    plate(rounded([(-.0014, -.004), (.0014, -.004), (.0014, .004), (-.0014, .004)], .0004, 1), .012, 'metal', 0xb9bcc2, at(L, 0, 0, -.001), name='key'); plate(rounded([(-.0100, 0), (.0100, 0), (.0120, .0200), (.0060, .0270), (-.0060, .0270), (-.0120, .0200)], .004, q(1, 3, 6)), .0060, 'trim', 0x1d1d20, at(L, 0, -.0, .0110) @ Matrix.Rotation(PI / 2, 4, 'X') @ Matrix.Translation((0, 0, -.003)), r=.0014, seg=q(1, 2, 3), name='key')


def cabin():
    """Everything in front of you that stays still."""
    body(); frame_(); middle(); vents(); stack(); column(); K.facing(GAME['dials'] + GAME['screens'])


# ------------------------------------------------------------------------------------------------ steering wheel

def wheel():
    """A round, thick leather wheel: three broad black spokes, a silver ring with six screws, a small black button with the car's badge."""
    RIM.cover([(0, 180, 'leather', HIDE)], stitch=0x17171a, style='cross', cuts=False)
    t = PI; tube([RIM.skin(0, a, .0002) for a in np.linspace(0, TAU, q(8, 14, 36), endpoint=False)], .0009, 'soft', 0x0c0c0e, n=q(3, 4, 6), closed=True, name='seam')   # the joint at the top
    for d, w0, w1, wa in ((90, .054, .062, .60), (270, .054, .062, .60), (180, .064, .062, .56)):
        M, L = K.spoke_board(RIM, d, .026, -.026, -.0090); xs = np.linspace(0, L, q(6, 11, 30)); hw = lambda x: (w0 + (w1 - w0) * (x / L)) * (1 - (1 - wa) * math.sin(PI * min(1, (x / L) * 1.04)) ** .8) / 2; t = .0085
        prof = [(-1, 0, -.0040), (-1, 0, t - .0034), (-1, .0010, t - .0012), (-1, .0034, t), (-.45, 0, t + .0010), (0, 0, t + .0013), (.45, 0, t + .0010), (1, -.0034, t), (1, -.0010, t - .0012), (1, 0, t - .0034), (1, 0, -.0040)]
        K.towards(grid(np.array([on(M, [(x, f * hw(x) + a, z) for f, a, z in prof]) for x in xs]), 'soft', 0x3e4044, name='spoke', smooth=60), on(M, [(L / 2, 0, .3)])[0])
        if S.LEVEL: x = L * .80; K.crease(on(M, [(x, f * hw(x), t + .0002 + .0011 * (1 - f * f)) for f in np.linspace(-.94, .94, 7)]), .0005)
        if d == 180 and S.LEVEL: T = K.turned(at(M, L * .45, 0, t + .0016), PI / 2); K.legend('MANGO', .0074, T, 0, .0040, YELLOW, 'trim', fat=.05, space=1.15); K.legend('SPORT', .0052, T, .0050, -.0048, 0xe0303a, 'trim', fat=.04, space=1.2)
    n = q(18, 40, 110); lathe([(.0300, -.030), (.0440, -.026), (.0450, -.0170), (.0440, -.0140), (.0430, -.0130), (.0250, -.0122), (.0240, -.0140)], n, 'metal', 0xc3c6c9, name='hub', smooth=40)
    for i in range(6): a = TAU * (i + .5) / 6; X = at(Matrix(), math.cos(a) * .0345, math.sin(a) * .0345, -.0127); lathe([(.0040, .0002), (.0038, .0020), (.0032, .0026), (.0020, .0026), (.0020, .0008), (0, .0008)], q(8, 16, 34), 'metal', 0x4b4d52, X, name='screw')
    lathe([(.0246, -.0150), (.0246, -.0095), (.0232, -.0080), (.0205, -.0072), (.0195, -.0078), (0, -.0070)], n, 'gloss', 0x0d0d10, name='horn'); sign(at(Matrix(), 0, 0, -.0076), .0166, enamel=0x0f0f12, rim=0x9a9da2); (lathe([(.0172, -.0085), (.0171, -.0050), (.0164, -.0042), (.0152, -.0042), (.0140, -.0060)], n, 'metal', 0xa4a7ab, name='badge') if S.LEVEL else None)
    lathe([(0, -.052), (.034, -.052), (.040, -.030)], q(12, 20, 40), 'trim', 0x1c1c1f, name='hub')
