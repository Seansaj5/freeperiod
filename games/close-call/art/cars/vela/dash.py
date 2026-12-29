"""The Vela LM's dashboard and wheel, laid out like those of the Formula 1 style road car it is modelled on: hardly any dashboard. A roll of suede under the glass, a bare
carbon beam that ends short of both doors with a pull strap at each end, a fat tube round the column, one screen in a deep carbon frame over two vents, and a small
screen at the foot of each windscreen pillar with the view behind. The driver's display is in the wheel and turns with it (js/dials/vela.js puts it there): a carbon
plate from rim to rim with blue shift lamps, two pods of round keys, start and stop. The numbers in GAME are where the live pictures hang (car-notes/pipeline.md)."""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import dash as K
from kit import trim as T
from kit.dash import q, on, at, board, rect, disc, towards, grow

EX, EY, EZ = S.EYE
SUEDE, CARB, GLAZE, SATIN, PIANO = 0x323133, 0xe0ccad, 0xeedaba, 0x2b2a2a, 0x0c0c0d     # suede, bare carbon, lacquered carbon, black metal, black glass
LIME, THREAD, GOLD, INK = 0xb4cc2c, 0xa3b160, 0xb98a2e, 0x0b0b0b                           # anodised keys, the seams' thread, the gold fittings, print on lime

# ---- where the glass is
C = board((.000, .966, .500), -.30, .17); CW, CH = .176, .108                       # the middle screen
LEFT = board((EX + .230, 1.078, .500), .30, .10); RIGHT = board((-.452, .990, .715), -.62, .10); RW, RH = .106, .068     # the view behind
SHOW = dict(at=(0, .0280, .0124), size=(.136, .086))                                 # the display, in the wheel's own frame
ROW = [-.0535, *[(i - 3.5) * .0104 for i in range(8)], .0535]; LAMPS = dict(y=[.0912 - 1.75 * v * v for v in ROW], z=.0146, r=.0027, x=ROW)      # and its shift lamps
GAME = dict(dials=K.glass(C, CW, CH, .0004), screens=[], rim=dict(r=.168, tube=.0165, sq=3.0, flat=0), light=2.8, display=SHOW, shift=LAMPS,
            behind=[K.glass(LEFT, RW, RH, .0004, side=1), K.glass(RIGHT, RW, RH, .0004, side=-1)])


# ------------------------------------------------------------------------------------------------ the dashboard
CREST = pchip([-.74, -.45, -.20, -.02, .11, EX, .60, .74], [.930, .930, .930, .932, .960, .968, .962, .945]); BACK = pchip([-.74, -.02, .12, .74], [.830, .830, .800, .800])
NOSEY = pchip([-.60, -.30, 0, .22, .60], [.858, .866, .872, .884, .884]); NOSEZ = pchip([-.60, -.42, -.15, .15, .60], [.505, .512, .528, .540, .545])
END = (.606, -.600)


def brush(k=.085):
    """The nap of the suede on what was made last: brushed one way here, the other way there."""
    p = Part.all[-1]
    if S.LEVEL: V = np.asarray(p.V, float); f = lambda a, b, c, d: np.sin(V[:, 0] * a + V[:, 1] * b + V[:, 2] * c + d); n = f(31, 17, 23, .4) + f(-19, 41, 37, 1.9) * .8 + f(67, -29, 53, 4.1) * .6 + f(-88, 71, -97, 2.2) * .45 + f(151, 133, 119, .9) * .3; p.C = p.C * (1 + k * np.clip(n / 1.6, -1, 1))[:, None]


def roll(x):
    """The suede roll under the windscreen."""
    c, z = float(CREST(x)), float(BACK(x)); return [(.780, 1.105), (.842, 1.055, .03), (c - .006, z + .085, .08), (c, z + .006, .035), (c - .017, z - .050, .017), (c - .034, z - .052, .006), (c - .042, z - .020)]


def beam(x):
    """The bare carbon below it."""
    c, z, y, n = float(CREST(x)), float(BACK(x)), float(NOSEY(x)), float(NOSEZ(x)); return [(c - .036, z - .010), (c - .038, z - .060, .01, .004), (y + .004, n + .016, .024), (y - .030, n, .03, .002), (y - .084, n + .013, .022), (y - .091, n + .11, .02), (y - .070, z - .02)]


def cabin():
    s, _, _ = K.across(roll, xs=np.linspace(-.74, .74, 13), n=q(13, 45, 200), seg=q(1, 3, 9), arc=q(2, 3, 8)); s.part('soft', SUEDE, name='dash'); brush()
    P, N = s.trace([(x, float(CREST(x)) - .024, float(BACK(x)) - .060) for x in np.linspace(.70, -.70, 60)], q(8, 50, 150)); K.seam(P, N, rows=1, side=1, col=THREAD, w=.0045)
    s, _, G = K.across(beam, xs=np.linspace(END[1], END[0], 13), n=q(13, 35, 90), seg=q(1, 2, 5), arc=q(2, 4, 8)); s.part('carbon', CARB, name='dash')
    for row, sg in ((G[0], -1), (G[-1], 1)):                                         # its two ends, closed and rounded over
        m = row.mean(0); rows = [row] + [m + (row - m) * k + (sg * d, 0, 0) for k, d in ((.985, .0045), (.95, .0075), (.80, .0090), (.0, .0095))]; towards(grid(np.array(rows), 'carbon', CARB, name='dash', smooth=50), (sg * 3, .85, .6))
    nacelle(); vents()
    framed(C, CW, CH, .0190, .034, 'dials'); arm(C, .120, .070, .10)
    for M, sg in ((LEFT, 1), (RIGHT, -1)): framed(M, RW, RH, .0125, .022, 'rear'); post(M, sg)
    for x, sg in ((END[0] - .042, 1), (END[1] + .045, -1)): strap(board((x, float(NOSEY(x)) - .050, float(NOSEZ(x)) + .0035), 0, -.10), sg)


def framed(M, w, h, rim, deep, name):
    """A screen in its carbon frame: the glass lies at the bottom of a funnel, the edge has a satin line. M: the glass."""
    O = np.asarray(rect(w, h, .0035, q(1, 3, 6))); f = lambda *rows: [(grow(O, a), z) for a, z in rows]
    plate(grow(O, .0010), .0010, 'gloss', 0x050506, at(M, 0, 0, -.0011), name='glass')
    K.ringband(M, f((-.0004, -.0010), (.0008, .0010)), 'trim', 0x101011, name='frame'); e = rim - .0040
    K.ringband(M, f((.0008, .0010), (e * .55, .0058), (e, .0088), (rim - .0018, .0094), (rim - .0004, .0082), (rim, .0060)), 'carbon', CARB, name='frame', smooth=40)
    K.ringband(M, f((rim, .0060), (rim + .0004, .0046), (rim + .0004, .0030), (rim, .0016)), 'metal', 0x454442, name='frame')
    K.ringband(M, f((rim, .0016), (rim, -deep + .005), (rim - .0045, -deep)), 'carbon', CARB, name='frame', to=(0, 0, -9))
    if S.LEVEL: plate(grow(O, rim - .0045), .0010, 'trim', SATIN, at(M, 0, 0, -deep), name='frame')


def arm(M, w, h, deep):
    """What carries the middle screen: a box that runs forward into the beam."""
    a = np.asarray(rect(w, h, .012, q(1, 3, 6), y=-.008)); b = np.asarray(rect(w * .8, h * .7, .012, q(1, 3, 6), y=-.032)); K.ringband(M, [(a, -.030), (a, -.045), (b, -.030 - deep)], 'trim', SATIN, name='arm', to=(0, 0, -9))


def post(M, sg):
    """The flat foot of a side screen, down to the dash."""
    a = Vector(on(M, [(0, -RH * .30, -.026)])[0]); x, z = min(a.x - .012, .572) if sg > 0 else a.x - .002, a.z + (.045 if sg > 0 else .012); y = max(float(CREST(x)), .90) - .060; pts = [a[:], (x, (a.y + y) / 2, z), (x, y, z + .018)]
    sweep(spline(pts, q(2, 4, 9)), rounded([(-.016, -.006), (.016, -.006), (.016, .006), (-.016, .006)], .004, q(1, 2, 4)), 'carbon', CARB, up=np.array(M.to_3x3().col[2]), name='post')


def strap(M, sg):
    """The pull at the end of the beam: a loop of webbing with leather outside, out of a dark slot."""
    O = np.asarray(rect(.046, .024, .008, q(1, 3, 6))); K.ringband(M, [(grow(O, .0035), -.004), (grow(O, .0030), .0012), (grow(O, .0010), .0018), (O, .0006), (grow(O, -.0005), -.016)], 'trim', SATIN, name='strap slot', smooth=50, to=(0, 0, 2)); plate(O, .0010, 'trim', 0x060606, at(M, 0, 0, -.017), name='strap slot')
    L = spline([(0, .0055, -.014), (0, .0080, .018), (0, .0060, .048), (0, -.0030, .066), (0, -.0130, .058), (0, -.0130, .032), (0, -.0060, .004), (0, -.0045, -.014)], q(2, 4, 9)); c = np.array((0, -.003, .024)); U = L - c; U[:, 0] = 0
    U[:2] = (0, 1, 0); U[-2:] = (0, -1, 0); A = np.array(M.to_3x3()); P = on(M, L); U = U @ A.T; U /= np.linalg.norm(U, axis=1)[:, None]
    T.ribbon(P, U, .0270, 'soft', 0xc2d640, t=.0014, rows=3, name='strap'); T.ribbon(P + U * .0024, U, .0230, 'leather', 0x36332f, t=.0014, rows=1, name='strap')
    if S.LEVEL: r = A[:, 0]; [K.thread(P[1:-1] + U[1:-1] * .0039 + r * k, U[1:-1], THREAD, gap=.0052) for k in (-.0085, .0085)]


def nacelle():
    """The carbon swelling in front of the driver and the tube round the column that grows out of it."""
    Z, Tz, W = [.470, .520, .600, .680, .765], [.914, .925, .939, .949, .956], [.073, .082, .104, .142, .200]; tz, wz = pchip(Z, Tz), pchip(Z, W); G = []; n = q(9, 19, 48)
    for z in np.linspace(Z[0], Z[-1], q(5, 10, 26)):
        y0 = .780; h, w = float(tz(z)) - y0, float(wz(z)); G.append([(EX + w * np.sign(math.cos(a)) * abs(math.cos(a)) ** .86, y0 + h * math.sin(a) ** .80, z) for a in np.linspace(0, PI, n)])
    towards(grid(np.array(G), 'carbon', CARB, name='nacelle', smooth=60), (EX, 1.3, .3)); F = K.wheel_frame(); m = q(16, 32, 80)
    lathe([(.0725, -.300), (.0725, -.118), (.0705, -.1095)], m, 'carbon', CARB, F, name='column', smooth=50)
    lathe([(.0705, -.1095), (.0660, -.1060), (.0595, -.1070), (.0545, -.1120), (.0510, -.1300), (.0500, -.150), (0, -.150)], m, 'trim', SATIN, F, name='column', smooth=60)
    lathe([(.0330, -.150), (.0330, -.128), (.0300, -.126), (.0165, -.126), (.0165, -.090), (.0150, -.086), (.0150, -.070), (0, -.070)], q(10, 20, 48), 'metal', 0x77777a, F, name='column')
    if S.LEVEL:
        for i in range(q(0, 6, 10)): a = TAU * i / q(1, 6, 10); K.screw(at(F, .0245 * math.cos(a), .0245 * math.sin(a), -.126), .0036, 'cap', GOLD)


def pill(M, outline, rows):
    """A solid with a flat face standing out of the dash, to be cut like a sheet: rows of (how much wider than the outline, height over M), from its root to its face."""
    O = np.asarray(K.ccw(outline), float); c = O.mean(0); G = [on(M, np.concatenate([grow(O, g), grow(O, g)[:1]]), z) for g, z in rows]
    G += [on(M, np.concatenate([p, p[:1]]), rows[-1][1]) for p in (c + (grow(O, rows[-1][0]) - c) * f for f in (.86, .66, .42, .18))]; return K.Sheet([np.array(G)], tuple(M @ Vector((0, 0, .5))))


def vents():
    """Two vents with upright blades side by side in one housing with round ends, under the screen."""
    M = board((.002, .8370, .4930), -.08, .02); O = rect(.272, .070, .0345, q(3, 6, 12)); s = pill(M, O, [(.012, -.075), (.0080, -.024), (.0050, -.0060), (.0030, -.0016), (0, 0), (-.0040, .0003)])
    for sg in (-1, 1):
        K.vent(s, M, rect(.114, .047, .0205, q(2, 4, 8), x=sg * .0630), [], frame_=('trim', SATIN), line=None, wide=.0050, cross=q(0, 0, 3), mesh=True)
        for i in range(q(3, 5, 6)):                                                 # upright fins, their front edges bowed, just behind the opening
            u = (i - (q(3, 5, 6) - 1) / 2) * q(.030, .0185, .0158); h = .0232 - .0078 * max(0, (abs(u) - .036) / .010); x = sg * .0625 + u
            sweep(on(M, [(x - .0035 * (v / h) , v, -.0030 - .0030 * (v / h) ** 2) for v in np.linspace(-h, h, q(2, 4, 9))]), rounded([(-.0010, -.020), (.0010, -.020), (.0015, 0), (-.0015, 0)], .0005, q(1, 1, 2)), 'trim', 0x5b5854, up=np.array(M.to_3x3().col[2]), name='blade', smooth=40)
    s.part('carbon', CARB, name='vents')


# ------------------------------------------------------------------------------------------------ the wheel
HALF = [(0, .1110), (.040, .1092), (.078, .1040), (.114, .0935), (.143, .0765), (.1615, .0530), (.1700, .0240), (.1712, 0), (.1650, -.034), (.1490, -.065), (.1230, -.0905), (.0880, -.1055), (.045, -.1105), (0, -.1110)]    # the rim's middle line, right half
PATH = HALF + [(-x, y) for x, y in HALF[-2:0:-1]]; TUBE = .0162


def rim():
    """All suede, sewn along the inside, with a seam at ten and two and at five and seven."""
    P = K.even(spline(PATH, 14, closed=True), q(44, 108, 420), True); n = len(P); t = np.roll(P, -1, 0) - np.roll(P, 1, 0); t /= np.linalg.norm(t, axis=1)[:, None]; N = np.stack([-t[:, 1], t[:, 0]], 1); N *= np.sign((N * P).sum(1).mean())
    m = q(8, 15, 44); A = np.linspace(0, TAU, m, endpoint=False); g = 1 + .10 * np.exp(-((np.abs(P[:, 0]) - .168) / .022) ** 2) * (np.abs(P[:, 1]) < .07) + .10 * ease((-P[:, 1] - .085) / .02)     # fuller where it is held, and at its foot
    skin = lambda i, a, lift=0.0: np.array([*(P[i] + N[i] * (math.cos(a) * (TUBE * g[i] + lift))), math.sin(a) * (TUBE * (1 + .4 * (g[i] - 1)) + lift)])
    G = np.array([[skin(i, a) for a in A] for i in range(n)]); p = Part(G.reshape(-1, 3), [(i * m + j, i * m + (j + 1) % m, ((i + 1) % n) * m + (j + 1) % m, ((i + 1) % n) * m + j) for i in range(n) for j in range(m)], 'soft', SUEDE, name='rim', smooth=70); outward(p); brush(.06)
    for x, y in ((.128, .087), (.110, -.0965)):
        for sg in (1, -1): i = int(np.argmin(np.hypot(P[:, 0] - sg * x, P[:, 1] - y))); tube([skin(i, a, .0001) for a in np.linspace(0, TAU, q(8, 14, 36), endpoint=False)], .0008, 'soft', 0x171614, n=q(3, 4, 6), closed=True, name='seam')
    if S.LEVEL:                                                                     # cross stitches along the inside of the grips
        for i in range(0, n, q(1, 2, 2)):
            if abs(P[i][0]) > .092 and P[i][1] < .062 and abs(P[i][1]) > .022: K.thread([skin(i, 2.72, .0002), skin((i + 1) % n, 2.42, .0002)], (0, 0, 1), 0x6a655d, gap=.004, ln=.0046)
    for sg in (1, -1): K.icon('horn', .0062, Matrix.Translation((sg * .098, .0985, TUBE + .0002)) @ Matrix.Rotation(-sg * .24, 4, 'Z'), col=0x77716a, slot='soft', w=.16)


PLATE = K.mirrored([(0, .1030), (.034, .1010), (.0580, .0950), (.0715, .0850), (.0755, .0740), (.0755, -.0390), (.0710, -.0515), (.0420, -.0890), (.0340, -.0935), (0, -.0940)])
POD = [(.0745, .0800), (.0960, .0740), (.1090, .0600), (.1120, .0350), (.1120, -.0180), (.1070, -.0360), (.0960, -.0440), (.0745, -.0440)]
Zf = .0120                                                                          # the front of the black frame

LIFT = [[(-1, -.35), (-.95, .0), (-.45, .12), (-.10, .42), (.35, .40), (.62, .12), (1, .02), (1, -.35)], K.ring(-.6, -.38, .17, 8), K.ring(.62, -.38, .17, 8), [(-1, -.35), (1, -.35)], [(0, -.25), (0, .1)], [(-.14, -.03), (0, .14), (.14, -.03)]]
FLAG = [K.shut((-.2, .0), (.55, .28), (.95, .95), (.2, .62)), [(-.2, 0), (-.85, -.45)], [(.0, .31), (.75, .61)], [(.18, .14), (.57, .78)], [(.36, .21), (.76, .86)]]


def knob(M, r, ring_=True):
    """A round key: a boss, a black face, a lit ring. Returns the board of its face."""
    lathe([(r * 1.50, 0), (r * 1.44, .0022), (r * 1.20, .0044), (r * 1.08, .0046), (r * 1.06, .0036)], q(9, 20, 48), 'trim', SATIN, M, name='key', smooth=50); lathe([(r * 1.06, .0036), (r * 1.02, .0044), (r * .94, .0050), (0, .0052)], q(9, 20, 48), 'gloss', PIANO, M, name='key', smooth=50)
    F = at(M, 0, 0, .0055); K.ribbon([K.ring(0, 0, r * .84, q(10, 22, 40))], r * .10, F, K.WHITE); return F


def pod(sg):
    """The black panel beside the display with its keys, a lever and the tab under it."""
    o = [(sg * x, y) for x, y in POD][::sg]; plate(rounded(o, [.002, .010, .012, .012, .010, .010, .012, .002][::sg], q(1, 3, 6)), .0220, 'trim', SATIN, Matrix.Translation((0, 0, -.0145)), r=.0028, seg=q(1, 2, 4), name='pod')
    B = lambda y, x=.0925: Matrix.Translation((sg * x, y, .0073)); a, b, c = knob(B(.0555), .0074), knob(B(.0290), .0074), knob(B(-.0265), .0074)
    if S.LEVEL:
        K.icon('blinkr' if sg > 0 else 'blinkl', .0040, a, w=.15)
        if sg > 0: K.legend('ERS', .0044, b, 0, 0, fat=.02); [K.bar(b, 0, y, .0078, .0005) for y in (-.0030, .0030)]; K.icon('wipe', .0043, c, w=.13)
        else: K.ribbon([[(x * .0047, y * .0047) for x, y in p] for p in LIFT], .0006, b, K.WHITE); K.legend('ESP', .0036, c, 0, .0016, fat=.02); K.legend('MODE', .0026, c, 0, -.0021, fat=.02); K.bar(c, 0, -.0003, .0080, .0004)
    M = B(.0015, .0935); plate(rect(.0350, .0180, .0030, q(1, 2, 4)), .0010, 'gloss', PIANO, M, name='lever')                    # the lever in its dish
    box((sg * .0040, 0, .0062), (.0230, .0088, .0106), 'metal', LIME, r=.0022, seg=q(1, 2, 4), M=M, name='lever'); box((sg * .0070, .0046, .0100), (.0140, .0030, .0060), 'metal', LIME, r=.0010, seg=q(1, 1, 3), M=M, name='lever'); box((-sg * .0118, 0, .0036), (.0098, .0126, .0052), 'trim', 0x1a1a1a, r=.0014, seg=q(1, 1, 3), M=M, name='lever')
    L = at(M, -sg * .0118, 0, .0064); K.legend('TC', .0048, L, fat=.02) if sg > 0 else K.icon('lamp', .0036, L, w=.16)
    sweep([(sg * x, .0015, -.004) for x in (.104, .118, .134, .160)], rounded([(-.0165, -.0120), (.0165, -.0120), (.0150, .0115), (-.0150, .0115)], .0075, q(2, 3, 7)), 'trim', SATIN, up=(0, 0, 1), scale=lambda t: (1.0 + .12 * t, 1.0 + .10 * t), name='spoke', smooth=60)      # the arm out to the rim
    sweep([(sg * x, .0015, -.003) for x in (.1300, .1420, .1580)], rounded([(-.0185, -.0135), (.0185, -.0135), (.0170, .0130), (-.0170, .0130)], .0085, q(2, 3, 7)), 'soft', SUEDE, up=(0, 0, 1), scale=lambda t: (1 + .30 * t, 1 + .06 * t), name='spoke', smooth=60)
    D = Matrix.Translation((sg * .0905, -.0580, .0010)) @ Matrix.Rotation(.30, 4, 'X') @ Matrix.Rotation(sg * .12, 4, 'Y')                               # the tab for the thumb
    plate(rounded([(-.0155, -.0095), (.0155, -.0095), (.0140, .0095), (-.0140, .0095)], .0022, q(1, 2, 4)), .0070, 'metal', LIME, D, r=.0016, seg=q(1, 1, 3), name='tab'); box((0, .0010, -.0060), (.0110, .0100, .0140), 'trim', SATIN, r=.002, seg=1, M=D, name='tab')
    if sg > 0: plate(rounded([(-.0140, -.0080), (.0140, -.0080), (.0140, .0080), (-.0140, .0080)], .0022, q(1, 2, 4)), .0070, 'metal', LIME, at(D, .0, -.0150, -.0080), r=.0016, seg=q(1, 1, 3), name='tab')
    if S.LEVEL: K.icon('wipe', .0036, at(D, 0, 0, .0072), col=INK, slot='trim', w=.16) if sg > 0 else K.ribbon([K.shut((-.0040, .0010), (0, .0044), (.0040, .0010)), K.shut((-.0040, -.0010), (0, -.0044), (.0040, -.0010))], .0006, at(D, 0, 0, .0072), INK, 'trim')


def wheel():
    rim(); n = q(1, 3, 7); I = Matrix.Identity(4); w, h = SHOW['size']; y = SHOW['at'][1]; sm = K.ccw(rounded(PLATE, [.03, .03, .02, .012, .012, .012, .016, .010, .010, .0, .0, .010, .010, .016, .012, .012, .012, .02, .03][:len(PLATE)], q(1, 2, 5)))
    plate(sm, .0300, 'trim', SATIN, Matrix.Translation((0, 0, Zf - .0300)), r=.0034, seg=q(1, 2, 4), name='plate')
    inner = np.asarray(grow(sm, -.0045)); hole = rect(w + .0040, h + .0040, .0040, n, y=y); top = .0790; low = inner[inner[:, 1] < top]; x = K.spanx(inner, top); i = int(np.argmax(np.hypot(*(np.roll(low, -1, 0) - low).T))); low = np.roll(low, -i - 1, 0)      # what lies under the lamps
    low = [*low, *sorted(((v, top) for v in x), key=lambda p: math.hypot(p[0] - low[-1][0], p[1] - low[-1][1]))]; plate(low, .0014, 'carbon', GLAZE, at(I, 0, 0, Zf - .0002), r=.0004 if S.LEVEL == 2 else 0, holes=[hole[::-1]], name='plate')
    hi = inner[inner[:, 1] >= top - 1e-9]; i = int(np.argmax(np.hypot(*(np.roll(hi, -1, 0) - hi).T))); hi = np.roll(hi, -i - 1, 0); hi = [*hi, *sorted(((v, top) for v in x), key=lambda p: math.hypot(p[0] - hi[-1][0], p[1] - hi[-1][1]))]; plate(hi, .0020, 'gloss', PIANO, at(I, 0, 0, Zf - .0002), name='lampband')
    O = np.asarray(rect(w, h, .0024, n, y=y)); plate(grow(O, .0006), .0004, 'gloss', 0x050506, at(I, 0, 0, Zf - .0002), name='glass'); K.ringband(I, [(grow(O, -.0002), Zf), (grow(O, .0004), Zf + .0022), (grow(O, .0016), Zf + .0026), (grow(O, .0026), Zf + .0010)], 'trim', 0x101011, name='glass', to=(0, 0, 9))
    for lx, ly in zip(LAMPS['x'], LAMPS['y']): lathe([(.0040, 0), (.0038, .0009), (.0030, .0009), (.0028, .0003), (0, .0003)], q(5, 12, 24), 'trim', 0x1b1b1c, at(I, lx, ly, Zf + .0018), name='lamps')
    for sg in (1, -1): pod(sg)
    F = at(I, 0, 0, Zf + .0012); st = at(F, 0, -.0355); R = np.asarray(rect(.0500, .0190, .0060, n)); K.ringband(st, [(grow(R, .0022), 0), (grow(R, .0012), .0014), (R, .0014), (grow(R, -.0016), .0002)], 'trim', SATIN, name='start', to=(0, 0, 9)); plate(R, .0006, 'gloss', PIANO, st, name='start')
    plate(rect(.0430, .0136, .0030, n), .0042, 'metal', LIME, st, r=.0012, seg=q(1, 1, 3), name='start'); a = at(st, 0, 0, .0045); K.legend('START', .0060, a, 0, .0031, INK, 'trim', fat=.03, space=1.08); K.bar(a, 0, 0, .0230, .0005, INK, 'trim'); K.legend('STOP', .0050, a, 0, -.0031, INK, 'trim', fat=.03, space=1.08)
    for sg in (-1, 1):
        M = at(F, sg * .0130, -.0745); lathe([(.0116, 0), (.0114, .0022), (.0106, .0028), (.0098, .0022)], q(10, 22, 56), 'metal', K.ALU, M, name='key'); lathe([(.0098, .0022), (0, .0026)], q(10, 22, 56), 'gloss', PIANO, M, name='key'); f = at(M, 0, 0, .0029)
        K.legend('N', .0125, f, fat=.03) if sg < 0 else (K.ribbon([[(x * .0062, y * .0062 + .0014) for x, y in p] for p in FLAG], .0008, f, K.WHITE), K.legend('LC', .0046, f, .0010, -.0044, fat=.02))
    if S.LEVEL: K.legend('VELA', .0070, F, 0, -.0205, 0xc9c7c2, 'metal', fat=.02, space=1.35, depth=.0005)
    lathe([(.030, -.020), (.030, -.030), (.0265, -.032), (.0265, -.040), (.0300, -.042), (.0300, -.050), (.0250, -.053), (.0250, -.068), (0, -.068)], q(10, 24, 60), 'metal', GOLD, I, name='quick release')


def paddle(sg):
    """An upright blade behind the pod, seen between it and the rim; the lower end reaches under the spoke."""
    o = [(sg * x, y) for x, y in ((-.010, -.046), (.0180, -.050), (.0240, -.020), (.0255, .030), (.0245, .074), (.0200, .0820), (.0040, .0830), (.0000, .076), (-.010, .030))][::sg]
    plate(rounded(o, .004, q(1, 2, 5)), .0034, 'metal', 0x8b8a88, Matrix.Translation((0, 0, .0210)), r=.0012, seg=q(1, 1, 3), name='paddle'); box((-sg * .020, 0, .010), (.040, .022, .012), 'trim', SATIN, r=.003, seg=1, name='paddle')
    if S.LEVEL: y = .055; M = Matrix.Translation((sg * .0125, y, .0246)); K.ribbon([[(0, -.010), (0, .010)], [(-.0036, .010 * (1 if sg > 0 else -1) - .0040 * (1 if sg > 0 else -1)), (0, .010 * (1 if sg > 0 else -1)), (.0036, .010 * (1 if sg > 0 else -1) - .0040 * (1 if sg > 0 else -1))]], .0011, M, 0x2a2a2b, 'trim', name='legend')
