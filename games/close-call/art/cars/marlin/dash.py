"""The Marlin S6's dashboard and steering wheel, built after a Japanese all-wheel-drive coupe of about 2000 (car-notes/marlin-real.md says what is
where and in which photo).

From the driver's door: a pod with an upright vent, a broad soft hood over a plate of four dials, a padded pillar that runs down beside the
centre stack; in the middle the multi function display on its shelf, two vents and the hazard switch, the climate panel, a brushed metal panel
with radio, pocket, lighter and ashtray; then the plain, round pad on the passenger's side with the glovebox set back below it. Everything is
charcoal; the only colours are the red needles, the hazard switch and the arc round the temperature knob.
Tools: art/kit/dash.py. The numbers in GAME are where the live pictures hang; js/dials/marlin.js draws them.
"""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import dash as K
from kit.dash import q, on, at, board, rect, disc

EX, EY, EZ = S.EYE
TOP, FACE, LOWER, HIDE, DARKP = 0x454443, 0x424141, 0x3b3a3a, 0x3a3939, 0x222223          # pads, fascia, knee panel and glovebox, leather, black plastic
PLATE, THREAD, INKW = 0x9f9c95, 0xa5a5a2, 0xd9dcdf                                         # brushed metal, thread, print

# ---- the centre stack stands in a frame of its own, turned a little to the driver: u to his right, y up, z along the car as everywhere
YAW, ZC = -.10, .420
Y0 = board((0, 0, ZC), YAW, 0)
st = lambda u, y, z: tuple(on(Y0, [(u, y, ZC - z)])[0])
tilted = lambda y, z, rake: board(st(0, y, z), YAW, rake)
F = tilted(.9400, .4650, .22)                             # the display
V = tilted(.7925, .4026, .28)                             # vents and climate
L = tilted(.6565, .3430, .50)                             # the metal panel
MFD_W, MFD_H = .232, .100
MFD_AT, MFD_SIZE = (-.0185, -.0016), (.1210, .0690)
LCD_AT, LCD_SIZE = (-.0220, -.0104), (.1230, .0135)       # the climate panel's window
RADIO_V = .0560; RAD_AT, RAD_SIZE = (-.0060, RADIO_V + .0020), (.0700, .0140)

# ---- the instruments: one picture, four dials at the real car's places (its plate is 344 mm wide)
D = board((EX, .898, .455), 0, .38)
PIC = (.3640, .1344)
DIALS = [(-.0625, .0048, .0512), (.0625, .0048, .0512), (-.1500, -.0325, .0284), (.1500, -.0325, .0284)]    # rev counter, speed, water, fuel
RIM = K.Rim(r=.178, tube=.0170, sq=2, flat=0, grip=.16, thumb=1.0)

def pane_(x0, x1, y1):
    """A piece of the picture of the dials, from its foot up to y1: it hangs in steps, so that no corner of it looks out over the round hood."""
    w, h = PIC; return K.glass(at(D, (x0 + x1) / 2, (y1 - h / 2) / 2), x1 - x0, y1 + h / 2, crop=tuple(round(v, 5) for v in (x0 / w + .5, 0, x1 / w + .5, y1 / h + .5)))


GAME = dict(
    dials=[pane_(-.1137, .1137, .0608), pane_(-.1400, -.1137, .0450), pane_(.1137, .1400, .0450), pane_(-.1790, -.1400, .0120), pane_(.1400, .1790, .0120)],
    screens=[K.glass(at(F, *MFD_AT, -.0030), *MFD_SIZE, show='mfd'), K.glass(at(V, *LCD_AT, .0072), *LCD_SIZE, show='climate'), K.glass(at(L, *RAD_AT, .0066), *RAD_SIZE, show='radio')],
    rim=RIM.game(), light=2.9)

FOOT_Z = pchip([0, .2, .4, .5, .6, .65, .69, .72], [.791, .776, .735, .706, .668, .648, .634, .620])     # the foot of the windscreen, from the body's own glass
FOOT_Y = pchip([0, .2, .4, .5, .6, .65, .72], [.8450, .8460, .8500, .8530, .8580, .8610, .8620])


# ------------------------------------------------------------------------------------------------ the hood over the dials

# u, then: foot, shoulder, crest, lip, and the turn back inside. It starts at the knee panel beside the vent pod, goes over the dials and comes down
# as the pillar beside the stack.
HOOD = [
    (.00, [(.602, .706, .470), (.6010, .706, .402, .010), (.5930, .706, .3790, .010), (.5740, .706, .3820, .008), (.5700, .706, .430)]),
    (.10, [(.604, .780, .480), (.6020, .780, .408, .012), (.5930, .780, .3840, .012), (.5720, .780, .3880, .008), (.5680, .780, .430)]),
    (.18, [(.612, .840, .520), (.6060, .846, .425, .018), (.5930, .848, .3900, .014), (.5700, .845, .3940, .008), (.5650, .843, .430)]),
    (.26, [(.640, .856, .570), (.6060, .894, .455, .040), (.5830, .910, .3980, .016), (.5600, .898, .4000, .008), (.5550, .895, .430)]),
    (.34, [(.640, .857, .600), (.5700, .922, .480, .060), (.5440, .948, .4060, .016), (.5270, .933, .4040, .008), (.5230, .929, .432)]),
    (.43, [(.540, .853, .632), (.4900, .950, .500, .080), (.4720, .9790, .4120, .016), (.4620, .9640, .4055, .008), (.4600, .960, .434)]),
    (.53, [(.373, .849, .682), (.3730, .967, .510, .090), (.3730, .9925, .4160, .016), (.3730, .9785, .4060, .008), (.3730, .974, .434)]),
    (.63, [(.255, .847, .705), (.2560, .950, .510, .080), (.2660, .9790, .4140, .017), (.2770, .9640, .4060, .008), (.2790, .960, .434)]),
    (.71, [(.172, .846, .690), (.1850, .920, .500, .060), (.2010, .9480, .4060, .020), (.2180, .9330, .4040, .008), (.2220, .929, .434)]),
    (.78, [(.128, .860, .600), (.1440, .888, .468, .040), (.1640, .9080, .3960, .022), (.1880, .8980, .3990, .008), (.1920, .895, .432)]),
    (.86, [(.1245, .850, .480), (.1300, .850, .411, .016), (.1520, .8500, .3900, .020), (.1790, .8450, .3970, .008), (.1830, .843, .430)]),
    (.94, [(.1245, .790, .455), (.1290, .790, .400, .016), (.1480, .7900, .3760, .020), (.1750, .7850, .3850, .010), (.1790, .784, .430)]),
    (1.02, [(.1245, .7345, .440), (.1285, .7345, .388, .016), (.1460, .7345, .3650, .020), (.1720, .7345, .3720, .012), (.1760, .7345, .430)])]


def hood():
    """Hood and pillar in one skin. Gives the skin and where its corners are."""
    G, corner = K.net(HOOD, np.linspace(0, 1.02, q(31, 71, 180)), arc=q(2, 5, 9), seg=q(1, 3, 6)); s = K.Sheet([G], (EX, 1.6, -.5)); s.part('soft', TOP, name='hood', smooth=70)
    P = np.array([(G[-1][i] + G[-1][i + 1]) / 2 for i in range(len(G[-1]) - 1)]); K.crease(P - (0, .0004, 0), .0013); return corner


def deck():
    """The top from door to door, the shelf under the display, the slots along the glass and the little dome of the light sensor."""
    sec = lambda x, z1, y1: [(x, FOOT_Y(abs(x)) - .017, FOOT_Z(abs(x)) + .060), (x, FOOT_Y(abs(x)) - .003, FOOT_Z(abs(x)) + .008, .03), (x, y1, z1, .02), (x, y1 - .05, z1 - .01)]
    G, _ = K.net([(x, sec(x, *r)) for x, *r in ((-.180, .480, .8780), (-.125, .470, .8860), (0, .462, .8880), (.125, .470, .8860), (.20, .54, .8620), (.40, .60, .8480), (.60, .54, .8560), (.704, .45, .8620))], q(9, 23, 51)); s = K.Sheet([G])
    K.defroster(s, -.02, .50, lambda x: FOOT_Z(abs(x)) - .032, .022); p = Vector(s.near((.575, .85, .625))); M = place(p[:], rx=-PI / 2)
    lathe([(.0210, -.001), (.0205, .0016), (.0185, .0030), (.0170, .0024), (.0140, .0030), (0, .0052)], q(14, 28, 60), 'trim', DARKP, M, name='sensor'); s.part('soft', TOP, name='deck', smooth=60)
    sh = lambda u: [st(u, .884, .500), (*st(u, .8860, .4420), .012), (*st(u, .8810, .4260), .013), (*st(u, .8515, .4150), .004), st(u, .8505, .440)]
    G, _ = K.net([(-.1240, sh(-.1240)), (0, sh(0)), (.1240, sh(.1240))], q(3, 7, 15), arc=q(2, 5, 9)); K.Sheet([G]).part('soft', TOP, name='shelf', smooth=60)


def pod():
    """The end of the dash at the driver's door: an upright vent, over it the small one for the side window."""
    sec = lambda x, r=0, k=0: [(x, .874 - k, .560), (x, .862 - k, .4120 + r, .015), (x, .7060, .3880 + r, .014), (x, .6990, .470)]
    G, _ = K.net([(-.7045, sec(.7045, .006)), (-.690, sec(.690, .001)), (-.650, sec(.650)), (-.612, sec(.612)), (-.6045, sec(.6045, .004)), (-.6020, sec(.6020, .014, .004))], -np.array([.7045, .698, .690, *np.linspace(.67, .622, q(2, 4, 9)), .612, .6070, .6045, .6020])); s = K.Sheet([G], (EX, 1.0, -.5))
    K.demister(s, .652, .463, .078, .044); upright(s, (.6535, .7850, .39)); s.part('soft', TOP, name='pod', smooth=60)


def upright(s, p, w=.0580, h=.1000):
    """One of the tall vents at the doors: a frame with seven slats, a grip, and a thumbwheel lying below them."""
    M = s.board(p); K.bore(s, at(M, 0, .008), rect(w + .004, h + .004, .005), depth=.02); O = rounded([(-w / 2 - .0110, -h / 2 - .0190), (w / 2 + .0110, -h / 2 - .0190), (w / 2 + .0110, h / 2 + .0190), (-w / 2 - .0110, h / 2 + .0190)], .008, q(1, 3, 6)); hole = rect(w + .0016, h + .0016, .0045, q(1, 2, 4), y=.008)
    plate(O, .0046, 'trim', FACE, at(M, 0, 0, -.0012), r=.0018, seg=q(1, 2, 4), holes=[hole[::-1]], name='ventplate'); K.boxvent(at(M, 0, .008, .0010), w, h, slats=q(5, 7, 7), uprights=3, tip=-.12, turn=.10, frame_=('trim', 0x3c3b3b), blade=0x55534f, tab=0x5b5c5f, wheel=False, r=.004)
    W = at(M, 0, -h / 2 - .0068, .0034); K.key(rect(.026, .0088, .002), .0010, at(W, 0, 0, -.0002), 0x0f0f11, 'trim'); K.ridged(W @ Matrix.Translation((0, 0, -.0060)) @ Matrix.Rotation(PI / 2, 4, 'X'), .0098, -.0036, .0036, q(12, 22, 34), 'trim', 0x2b2b2e, h=.06, name='thumbwheel')
    K.bar(W, -.0195, 0, .0030, .0046, 0x9a9da1, 'trim'); K.bar(W, .0195, 0, .0030, .0046, 0x9a9da1, 'trim')


# ------------------------------------------------------------------------------------------------ the instruments

def dials(corner):
    """The bowl behind the hood, the collars round the four dials, the little stalk for the trip meter."""
    n = q(7, 15, 40); m = q(9, 21, 60); us = np.linspace(.115, .925, 200); arch = K.even([corner(u, 4) for u in us], m); a, b = arch[0], arch[-1]; floor = [(b[0] + (a[0] - b[0]) * t, b[1] + (a[1] - b[1]) * t, .398) for t in np.linspace(0, 1, n)]
    mouth = np.concatenate([arch, np.array(floor)[1:-1]]); w, h = PIC[0] / 2 - .001, PIC[1] / 2 - .0006
    top = K.even(spline([(-w, -h), (-w + .0005, -.020), (-w + .006, .012), (-.146, .044), (-.100, .0605), (-.050, h), (0, h + .0004), (.050, h), (.100, .0605), (.146, .044), (w - .006, .012), (w - .0005, -.020), (w, -h)], 8), m); foot = [(w - 2 * w * t, -h) for t in np.linspace(0, 1, n)]
    O = np.concatenate([top, np.array(foot)[1:-1]]); K.well(mouth, D, O, .0005, 'soft', 0x1a1a1c, steps=q(1, 4, 8), name='well'); plate(K.ccw(K.grow(O, .004)), .001, 'trim', 0x060607, at(D, 0, 0, -.0060), name='dialfloor')
    for x, y, r in DIALS: lathe([(r + .0014, -.004), (r + .0013, .0022), (r + .0008, .0028), (r + .0002, .0024), (r - .0002, -.0004)], q(24, 56, 128), 'trim', 0x101012, at(D, x, y), name='bezel', smooth=50)
    A = at(D, .1085, -.0410, 0); lathe([(.0052, -.002), (.0050, .0030), (.0036, .0040)], q(8, 16, 32), 'trim', 0x0e0e10, A, name='trip'); lathe([(.0028, .002), (.0027, .0150), (.0036, .0160), (.0036, .0215), (.0028, .0228), (0, .0230)], q(8, 14, 28), 'trim', 0x1b1b1d, A, name='trip')


# ------------------------------------------------------------------------------------------------ the display on top of the dash

def display():
    """The multi function display: a thin hood round a black face, the screen in a bright bevel, its keys and its joystick."""
    n = q(2, 5, 10); w, h = MFD_W / 2, MFD_H / 2; out = lambda d=0.0, dy=0.0: np.asarray(rounded([(-w - .004 - d, -h - d), (w + .004 + d, -h - d), (w - .001 + d, h + d + dy), (-w + .001 - d, h + d + dy)], [.007, .007, .021, .021], n)); O = out()
    I = np.asarray(rounded([(-w + .0085, -h + .0040), (w - .0085, -h + .0040), (w - .0125, h - .0105), (-w + .0125, h - .0105)], [.005, .005, .014, .014], n)); lip = lambda y: .0040 + .0140 * (y + h) / (2 * h)
    back = lambda k, y0: np.array([(x * k, -h + (y + h) * y0) for x, y in O]); rows = [(I, lambda y: -.0010), (I, lambda y: lip(y) - .0028), (K.grow(I, .0016), lambda y: lip(y) - .0006), (K.grow(O, -.0030), lambda y: lip(y)), (K.grow(O, -.0008), lambda y: lip(y) - .0010), (O, lambda y: lip(y) - .0040), (O, lambda y: -.0200), (back(.985, .960), lambda y: -.0480), (back(.955, .800), lambda y: -.0900), (back(.90, .480), lambda y: -.1450), (back(.84, .150), lambda y: -.1850)]
    G = np.array([on(F, [(x, y, f(y)) for x, y in np.concatenate([l, l[:1]])]) for l, f in rows]); K.towards(grid(G, 'soft', TOP, name='mfdhood', smooth=50), on(F, [(0, .4, .3)])[0], first=None)
    # the face: a black plate with the opening for the screen; a bright frame leans in towards the glass
    (sx, sy), (sw, sh) = MFD_AT, MFD_SIZE; win = np.asarray(rect(sw + .0050, sh + .0050, .0026, q(1, 2, 4), sx, sy)); glass_ = np.asarray(rect(sw - .0006, sh - .0006, .0010, q(1, 2, 4), sx, sy)); plate(K.ccw(K.grow(I, .0030)), .0040, 'trim', 0x353434, at(F, 0, 0, -.0040), r=0, holes=[K.ccw(win)[::-1]], name='mfdface')
    K.ringband(F, [(K.grow(win, .0010), .0001), (K.grow(win, .0006), .0010), (win, .0010), (glass_, -.0032)], 'trim', 0x565554, name='mfdframe', smooth=25, to=(sx, sy, .5)); plate(K.grow(glass_, .002), .0008, 'gloss', 0x050607, at(F, 0, 0, -.0046), name='mfdframe')
    # four flat keys on the ledge under the screen
    for i, t in enumerate(('DISP', 'RETURN', 'MENU', 'MODE')): M = at(F, sx + (i - 1.5) * .0272, -.0423, -.0002); K.key(rect(.0256, .0046, .0008), .0016, M, 0x434241, r=.0004); S.LEVEL and K.legend(t, .0026, at(M, 0, 0, .0017), 0, 0, 0xb9bcc0, 'trim')
    # right of it: the lamp, the TV key, the joystick in its silver ring
    k = at(F, .0790, -.0185, 0); lathe([(.0176, -.001), (.0174, .0022), (.0166, .0032), (.0112, .0032), (.0104, .0022), (.0100, .0)], q(20, 44, 96), 'metal', 0xb3b5b7, k, name='joystick'); lathe([(.0101, .0006), (0, .0006)], q(16, 28, 60), 'trim', 0x0c0c0e, k, name='joystick'); lathe([(.0074, .0004), (.0078, .0060), (.0072, .0096), (.0050, .0118), (0, .0126)], q(14, 28, 60), 'trim', 0x242427, k, name='joystick')
    if S.LEVEL: [K.ribbon([K.arc(0, 0, .0139, a - 9, a + 9, 4)], .0010, at(k, 0, 0, .0033), 0x1b1b1e, 'trim', name='joystick') for a in (0, 90, 180, 270)]
    t = at(F, .0660, .0072, 0); lathe([(.0052, -.0004), (.0051, .0010), (.0044, .0016), (0, .0017)], q(12, 22, 44), 'trim', 0x2d2d30, t, name='mfdkeys'); r_ = at(F, .0800, .0225, 0); lathe([(.0024, 0), (.0022, .0008), (0, .0010)], q(8, 14, 28), 'trim', 0x4a1518, r_, name='mfdkeys')
    if S.LEVEL: K.legend('TV', .0036, at(t, 0, 0, .0018), 0, 0, INKW, 'trim'); K.legend('REV', .0036, F, .0800, .0290, INKW, 'trim', depth=0); K.legend('PUSH', .0026, F, .0855, .0092, INKW, 'trim'); K.legend('ENTER/RESET', .0026, F, .0855, .0060, INKW, 'trim')


# ------------------------------------------------------------------------------------------------ vents, hazard switch, climate

def upper():
    """Under the shelf: two wide vents and the hazard switch, then the black climate panel, a little wider than what is below it."""
    vw, vh, vy = .0850, .0440, .0320; xs = (-.0715, .0265); n = q(1, 3, 6)
    plate(rect(.2440, .0580, .004, n, y=vy - .0010), .0060, 'soft', FACE, at(V, 0, 0, -.0060), r=.0010, seg=q(1, 2, 3), holes=[rect(vw, vh, .003, q(1, 2, 3), x, vy)[::-1] for x in xs], name='ventplate')
    for x in xs: K.boxvent(at(V, x, vy, .0004), vw, vh, slats=q(5, 6, 6), uprights=5, tip=-.10, turn=-.10, frame_=('trim', 0x3c3b3b), blade=0x55534f, tab=0x77797c, wheel=False, r=.003)
    # the hazard switch stands upright, dots above and below a red triangle
    H = at(V, .0945, vy, 0); o = rect(.0250, .0480, .0030, n); K.ringband(H, [(K.grow(o, .0016), -.0004), (K.grow(o, .0014), .0012), (K.grow(o, .0004), .0014), (o, .0002)], 'trim', DARKP, name='hazard'); plate(o, .0022, 'trim', 0x4a4948, H, r=.0008, seg=q(1, 1, 3), name='hazard'); B = at(H, 0, 0, .0021); plate(rect(.0200, .0190, .0030, n), .0020, 'trim', 0x3e3d3c, B, r=.0008, seg=q(1, 2, 3), name='hazard'); K.icon('hazard', .0120, at(B, 0, 0, .0021), 0, 0, 0xe0342c)
    if S.LEVEL: [plate(disc(.0009, q(4, 6, 12)), .0005, 'trim', 0x77787a, at(B, (i - 1.5) * .0048, s * (.0137 + j * .0046)), name='hazard') for s in (-1, 1) for j in range(2) for i in range(4)]
    # the climate panel
    o = rounded([(-.1160, -.0610), (.1160, -.0610), (.1205, .0020), (-.1205, .0020)], [.013, .013, .004, .004], q(2, 5, 9)); C = at(V, 0, 0, .0060); plate(o, .0120, 'trim', 0x363535, at(V, 0, 0, -.0060), r=.0024, seg=q(1, 2, 4), name='climate')
    g = rounded([(-.1130, -.0205), (.0600, -.0205), (.0680, -.0130), (.0680, -.0010), (-.1130, -.0010)], [.002, .003, .003, .002, .002], q(1, 2, 3)); plate(g, .0008, 'gloss', 0x0b0c0d, at(C, 0, 0, 0), r=.0003, name='climate'); W = at(C, 0, 0, .0010)
    if S.LEVEL: K.legend('PUSH', .0026, W, .0560, -.0070, INKW, 'trim'); K.legend('AMB', .0026, W, .0560, -.0105, INKW, 'trim')
    for i in range(2): [K.key(rect(.0100, .0050, .0008), .0010, at(W, -.1030 + j * .0108, -.0070 - i * .0064, 0), 0x2f2f32, r=.0003) for j in range(2)]; S.LEVEL and [K.legend(t, .0028, W, -.1030 + j * .0108, -.0070 - i * .0064, INKW, 'trim', depth=.0012) for j, t in enumerate(('AM', 'PM') if not i else ('H', 'M'))]
    def button(x, y, w, h, word=None, icon=None, lamp=None, s=.0040):
        M = at(C, x, y, 0); plate(rect(w - .0008, h - .0008, .0012, q(1, 2, 4)), .0032, 'trim', 0x4b4a49, M, r=.0009, seg=q(1, 2, 3), name='key'); T = at(M, 0, 0, .0034); d = 0
        if lamp is not None and S.LEVEL: K.bar(T, -w / 2 + .0032, 0, .0010, .0036, 0x62e060 if lamp else 0x1a1b1c, 'glow' if lamp else 'trim'); d = .0014
        if word: K.legend(word, s, T, d, 0, INKW)
        if icon: K.icon(icon, h * .62, T, d + (0 if not word else w * .28), 0, INKW)
    y1, y2, h = -.0315, -.0435, .0116
    button(-.0990, y1, .0250, h, icon='defrost', lamp=0); button(-.0990, y2, .0250, h, icon='rear', lamp=0)
    button(-.0680, y1, .0240, h, icon='fan'); button(-.0680, y2, .0240, h, icon='fan'); button(-.0360, y1, .0400, h, 'MODE'); button(-.0360, y2, .0400, h, 'A/C', lamp=1); button(-.0020, y1, .0280, h, 'AUTO'); button(-.0020, y2, .0280, h, 'OFF')
    button(.0310, y1, .0250, h, icon='face', lamp=1); button(.0310, y2, .0250, h, icon='recirc', lamp=0)
    k = at(C, .0890, -.0310, 0); lathe([(.0240, -.001), (.0238, .0014), (.0226, .0022), (.0170, .0022)], q(20, 44, 96), 'trim', 0x1a1a1c, k, name='climate')
    for a0, a1, c in ((118, 232, 0x2f7fd6), (-52, 62, 0xd8262c)): K.ribbon([K.arc(0, 0, .0205, a0, a1, q(6, 12, 24))], .0022, at(k, 0, 0, .0024), c, 'glow', name='climate')
    K.knob(at(k, 0, 0, .0015), .0162, .0175, 'alu', 0xb7b8ba, collar=0x2a2a2c, turn=.6)


# ------------------------------------------------------------------------------------------------ the metal panel with radio, pocket, lighter, ashtray

HALF = pchip([-.0895, .0895], [.1010, .1175])              # half the panel's width


def brush(M, outline, col, holes=(), z=.0003, pitch=None, by=.075, seed=1):
    """Metal brushed upright: thin strips a little lighter and darker, laid on a flat piece and cut to its outline."""
    if not S.LEVEL: return
    pitch = pitch or q(1, .0024, .0011); rnd = np.random.default_rng(seed); loops = [np.asarray(o, float) for o in (outline, *holes)]; lo, hi = loops[0].min(0), loops[0].max(0); V, C, F_ = [], [], []
    def cuts(x):
        y = []
        for o in loops: a, b = o, np.roll(o, -1, 0); k = (a[:, 0] <= x) != (b[:, 0] <= x); y += list(a[k, 1] + (x - a[k, 0]) / (b[k, 0] - a[k, 0]) * (b[k, 1] - a[k, 1]))
        return sorted(y)
    n = int((hi[0] - lo[0]) / pitch); base = lin(col)
    for i in range(n):
        x0, x1 = lo[0] + (hi[0] - lo[0]) * i / n, lo[0] + (hi[0] - lo[0]) * (i + 1) / n; a, b = cuts(x0 + 1e-6), cuts(x1 - 1e-6)
        if len(a) != len(b): a = b = cuts((x0 + x1) / 2)
        f = rnd.normal(0, by, 2)
        for k in range(0, len(a) - 1, 2):
            m = len(V); V += [(x0, a[k], z), (x1, b[k], z), (x1, b[k + 1], z), (x0, a[k + 1], z)]; C += [base * max(.4, 1 + v) for v in (f[0], f[0], f[1], f[1])]; F_ += [(m, m + 1, m + 2), (m, m + 2, m + 3)]
    return Part(on(M, V), F_, 'metal', np.array(C), smooth=20, name='brushed')


def lower():
    """Brushed metal from under the climate panel down to the tunnel."""
    n = q(1, 3, 6); side = lambda v: float(HALF(v)); top, cut, bot = .0885, -.0245, -.0985; metal = ('metal', PLATE)
    o = [(-side(cut), cut + .0006), (side(cut), cut + .0006), (side(top), top), (-side(top), top)]; ro = rect(.1810, .0530, .0025, n, 0, RADIO_V); po = rounded([(-.0900, -.0195), (.0900, -.0195), (.0900, .0265), (-.0900, .0265)], .006, n)
    plate(rounded(o, .0015, 1), .0060, *metal, at(L, 0, 0, -.0060), r=.0008, seg=q(1, 2, 3), holes=[ro[::-1], po[::-1]], name='metalpanel'); brush(L, K.grow(rounded(o, .0015, 1), -.0012), PLATE, [K.grow(ro, .0008), K.grow(po, .0008)])
    # radio: a silver face, slot, window, knob on the right, six keys along the foot
    R = at(L, 0, RADIO_V, 0); b = rect(.1780, .0500, .0028, n); K.ringband(L, [(ro, -.0004), (K.grow(ro, -.0012), -.0040)], 'trim', 0x0b0b0c, name='radio'); plate(b, .0120, 'metal', 0x9b9b99, at(R, 0, 0, -.0080), r=.0014, seg=q(1, 2, 3), name='radio'); T = at(R, 0, 0, .0040)
    plate(rounded([(-.0480, -.0120), (.0360, -.0120), (.0400, .0140), (-.0440, .0140)], .004, n), .0014, 'gloss', 0x111214, T, r=.0004, name='radio'); plate(rect(.1240, .0030, .0010, n, -.010, .0195), .0006, 'gloss', 0x030304, T, name='radio'); k = at(T, .0640, .0030, 0)
    K.knob(k, .0130, .0125, 'alu', 0xb0b1b3, collar=0x1e1e20, turn=-.5); K.ribbon([K.arc(0, 0, .0163, 205, 520, q(8, 18, 40))], .0010, at(k, 0, 0, .0003), 0x2a2a2c, 'trim', name='radio')
    for i in range(6): K.key(rect(.0190, .0066, .0010), .0020, at(T, -.0720 + i * .0204, -.0175, 0), 0x2a2a2d, r=.0005); S.LEVEL and K.legend(str(i + 1), .0036, T, -.0720 + i * .0204, -.0175, INKW, depth=.0022)
    for j, (x, y, t) in enumerate(((-.0740, .0090, 'SRC'), (-.0560, .0090, 'BAND'), (-.0740, -.0030, 'SCAN'), (-.0560, -.0030, 'DISP'))): K.key(rect(.0150, .0074, .0012), .0018, at(T, x, y, 0), 0x2a2a2d, r=.0005); S.LEVEL and K.legend(t, .0028, T, x, y, INKW, 'trim', depth=.0020)
    K.key(rect(.0120, .0050, .0010), .0016, at(T, .0700, .0195, 0), 0x2a2a2d, r=.0004); S.LEVEL and K.icon('eject', .0034, at(T, .0700, .0195, .0018), 0, 0, INKW, 'trim')
    # the pocket under it, shut by a lid with a hollow to pull it by
    P = K.grow(po, -.0007); plate(P, .0070, *metal, at(L, 0, 0, -.0050), r=.0014, seg=q(1, 2, 4), name='pocketlid'); brush(at(L, 0, 0, .0020), K.grow(P, -.0016), PLATE, seed=2); e = rounded([(-.0790, -.0150), (.0790, -.0150), (.0790, .0130), (.0680, .0205), (-.0680, .0205), (-.0790, .0130)], .005, n); K.ringband(at(L, 0, 0, .0020), [(e, .0003), (K.grow(e, -.0010), .0012), (K.grow(e, -.0022), .0013), (K.grow(e, -.0034), .0003)], *metal, name='pocketlid', smooth=30); K.ringband(L, [(po, -.0006), (K.grow(po, -.0004), -.0040)], 'trim', 0x0b0b0c, name='pocketlid')
    # below the joint: the lighter in its bowl, the ashtray's lid
    o = [(-side(bot), bot), (side(bot), bot), (side(cut), cut - .0006), (-side(cut), cut - .0006)]; lx, ly, lr = -.0700, -.0565, .0215; ah = rounded([(-.0370, -.0850), (.0870, -.0850), (.0890, -.0275), (-.0370, -.0275)], .004, n)
    plate(rounded(o, .0015, 1), .0060, *metal, at(L, 0, 0, -.0060), r=.0008, seg=q(1, 2, 3), holes=[disc(lr, q(14, 32, 72), lx, ly)[::-1], ah[::-1]], name='metalpanel'); brush(L, K.grow(rounded(o, .0015, 1), -.0012), PLATE, [disc(lr + .0008, 40, lx, ly), K.grow(ah, .0008)], seed=3); K.crease(on(L, [(-side(cut), cut, -.0006), (side(cut), cut, -.0006)]), .0009)
    J = at(L, lx, ly, 0); lathe([(lr + .0001, -.0004), (lr - .0012, -.0016), (lr - .0050, -.0120), (0, -.0125)], q(14, 32, 72), 'trim', 0x4a4a4a, J, name='lighter'); lathe([(.0150, -.012), (.0150, -.0055), (.0140, -.0045), (.0120, -.0045), (.0112, -.0080)], q(14, 28, 60), 'trim', 0x111113, J, name='lighter'); lathe([(.0098, -.010), (.0104, .0010), (.0096, .0040), (.0080, .0050), (0, .0046)], q(12, 26, 56), 'trim', 0x17171a, J, name='lighter')
    if S.LEVEL: K.ribbon([[(-.0045, -.0016), (.0012, -.0016), (.0012, -.0036), (-.0045, -.0036), (-.0045, -.0016)], [(.0024, -.0016), (.0044, -.0016), (.0044, -.0036), (.0024, -.0036), (.0024, -.0016)], [(.0032, .0002), (.0040, .0014), (.0026, .0024), (.0034, .0042)]], .0007, at(J, -.0003, 0, .0052), INKW, name='lighter')
    A = K.grow(ah, -.0007); plate(A, .0070, 'metal', 0x8f8c86, at(L, 0, 0, -.0050), r=.0014, seg=q(1, 2, 4), name='ashtray'); brush(at(L, 0, 0, .0020), K.grow(A, -.0016), 0x8f8c86, seed=4); e = rounded([(-.0310, -.0800), (.0815, -.0800), (.0830, -.0420), (.0730, -.0330), (-.0230, -.0330), (-.0310, -.0410)], .005, n); K.ringband(at(L, 0, 0, .0020), [(e, .0003), (K.grow(e, -.0010), .0012), (K.grow(e, -.0022), .0013), (K.grow(e, -.0034), .0003)], 'metal', 0x8f8c86, name='ashtray', smooth=30)
    K.ringband(L, [(ah, -.0006), (K.grow(ah, -.0004), -.0040)], 'trim', 0x0b0b0c, name='ashtray')


def cheeks():
    """Beside the metal panel the padding goes on down to the tunnel in a piece of its own; on the passenger's side it spreads out over the tunnel's flank."""
    # along the panel: (y, z) in its middle, which way is out, how far the pad stands proud, half the panel's width, how broad the pad is there
    path = [(.7325, .3845, 0, .0270, .1195, .049), (.690, .3612, 1, .0265, .1160, .044), (.640, .3340, 1, .0250, .1115, .040), (.600, .3120, 1, .0220, .1080, .036), (.578, .2985, .8, .0170, .1060, .033), (.568, .272, .25, .0110, .1055, .031), (.5630, .238, .1, .0090, .1055, .030), (.5605, .204, .08, .0085, .1055, .030)]
    # the outer side in the car: a knee, then where the carpet begins. First the driver's side, then the passenger's
    side = [[(.1740, .7250, .388, .012), (.1800, .7180, .470)], [(.1700, .680, .372, .014), (.1800, .660, .460)], [(.1620, .624, .345, .018), (.1780, .580, .450)], [(.1530, .575, .322, .018), (.1720, .500, .430)], [(.1470, .550, .296, .018), (.1660, .455, .400)], [(.1425, .543, .270, .014), (.1600, .432, .340)], [(.1405, .540, .238, .012), (.1580, .425, .270)], [(.1400, .538, .204, .012), (.1575, .420, .204)]], \
           [[(.1720, .7250, .366, .012), (.1780, .7180, .460)], [(.1840, .672, .362, .030), (.2200, .640, .470)], [(.1840, .612, .340, .040), (.2480, .560, .465)], [(.1700, .560, .312, .040), (.2450, .490, .445)], [(.1530, .543, .284, .030), (.2100, .452, .410)], [(.1440, .540, .262, .018), (.1750, .432, .340)], [(.1410, .539, .234, .012), (.1620, .425, .270)], [(.1400, .538, .204, .012), (.1575, .420, .204)]]
    for sg, out in zip((-1, 1), side):
        rows = []
        for i, ((y, z, a, h, w, br), (k, f_)) in enumerate(zip(path, out)):
            n = Vector((0, .48, -.877)).lerp(Vector((0, 0, -1)) if i == 0 else Vector((0, 1, 0)), 1 - a).normalized(); f = lambda u, d, *r: (*st(sg * u, y + n.y * d, z + n.z * d), *r); X = -sg
            rows.append((i / 7, [f(w - .0005, -.022), f(w + .0020, h, .012), f(w + br - .004, h - .002, .016), (X * k[0], *k[1:]), (X * f_[0], *f_[1:])]))
        G, _ = K.net(rows, q(8, 19, 45), arc=q(2, 4, 8), seg=q(1, 2, 5)); s = K.Sheet([G], (EX * (.6 if sg < 0 else -.8), 1.0, -.5)); s.part('soft', FACE, name='cheek', smooth=60)
    box((0, .72, .470), (.250, .34, .06), 'trim', 0x0a0a0b, r=0, name='stackback')


# ------------------------------------------------------------------------------------------------ under the dials

def under():
    """The apron under the dials, the knee panel with its blank switches and the tray, the column."""
    ap = lambda x: [(x, .8060, .440), (x, .8050, .3960, .008), (x, .7230, .3760, .010), (x, .7190, .440)]; G, _ = K.net([(-.572, ap(.572)), (-.373, ap(.373)), (-.172, ap(.172))], q(3, 9, 21)); s = K.Sheet([G], (EX, 1, -.5)); M = s.board((.4650, .7500, .38))
    if S.LEVEL: K.key(rect(.030, .024, .003), .0010, at(M, 0, 0, -.0002), 0x232325); [K.bar(at(M, 0, 0, .0010), 0, (i - 2) * .0042, .0240, .0018, 0x0a0a0b, 'trim') for i in range(5)]
    s.part('soft', FACE, name='apron', smooth=60)
    kn = lambda x, d=0.0: [(x, .7215, .450), (x, .7180, .3860 + d, .012), (x, .6600, .3890 + d, .040), (x, .6020, .4300 + d, .030), (x, .5840, .560)]; G, _ = K.net([(-.704, kn(.704, -.004)), (-.560, kn(.560)), (-.373, kn(.373, .012)), (-.180, kn(.180, .004))], q(5, 15, 37)); k = K.Sheet([G], (EX, .9, -.2))
    B = k.board((.5450, .6880, .39)); plate(rect(.1280, .0270, .003), .0024, 'trim', 0x1c1c1e, at(B, 0, 0, -.0012), r=.0008, name='blanks')
    for i in range(3): T = at(B, (i - 1) * .0405, 0, .0010); plate(rect(.0370, .0215, .0025, q(1, 2, 4)), .0026, 'trim', 0x2b2b2e, T, r=.0009, seg=q(1, 2, 3), name='blanks')
    v = View((0, 0, 1), (0, 1, 0)); v.u = Vector((-1, 0, 0)); K.lid(k, rounded([(-.665, .6060), (-.440, .6060), (-.455, .6640), (-.650, .6640)], .008, q(1, 3, 6)), v, 'soft', LOWER, name='tray'); T = k.board((.5450, .6590, .39)); plate(rounded([(-.030, -.0110), (.030, -.0110), (.036, .0040), (-.036, .0040)], .004, q(1, 3, 6)), .0050, 'metal', 0x9c9ea1, at(T, 0, 0, -.0012), r=.0016, seg=q(1, 2, 4), name='traypull'); K.key(rect(.050, .0050, .0020, y=.0005), .0008, at(T, 0, 0, .0036), 0x3b3c3e, r=.0003)
    k.part('soft', LOWER, name='kneepanel', smooth=60); K.column(LOWER, ('light', 'wiper'), style='cone', key_side=1, tag=0x202022, stitch=0x3a3a3c)


# ------------------------------------------------------------------------------------------------ the passenger's side

PAD = [(.1200, .8680, .500, .8620, .4400, .3900), (.1250, .8850, .500, .8780, .4080, .3640), (.1370, .9020, .502, .8920, .3890, .3490), (.1600, .9170, .505, .9040, .3800, .3430), (.220, .9290, .510, .9110, .3790, .3460), (.400, .9330, .520, .9120, .3880, .3640), (.600, .9270, .512, .9030, .4000, .3820), (.704, .9120, .490, .8880, .4120, .3960)]


def passenger():
    """One large round pad with the airbag's lid in its top and an upright vent at the door; under it, set back, the glovebox."""
    def sec(x, y2, z2, y3, z3, z4): b = .7345 + .012 * float(ease((x - .3) / .4)); return [(-x, FOOT_Y(x) - .017, FOOT_Z(x) + .060), (-x, FOOT_Y(x) - .003, FOOT_Z(x) + .008, .03), (-x, y2, z2, .090), (-x, y3, z3, .050, .004), (-x, b, z4, .014), (-x, b - .002, z4 + .060)]
    xs = np.unique(np.concatenate([[.1200, .1215, .1235, .1265, .1310, .1370, .1450, .160], .120 + .060 * np.linspace(0, 1, q(2, 3, 26)) ** 1.5, np.linspace(.18, .704, q(8, 20, 50))])) if S.LEVEL else np.array([.1200, .1250, .1370, .160, .22, .33, .45, .58, .704])
    G, _ = K.net([(-x, sec(x, *r)) for x, *r in PAD][::-1], -xs[::-1], arc=q(2, 5, 9), seg=q(1, 3, 6)); s = K.Sheet([G], (-.35, 1.1, -.6)); K.defroster(s, -.50, -.13, lambda x: FOOT_Z(abs(x)) - .032, .022)
    upright(s, (-.6440, .8250, .40)); K.lid(s, rounded([(-.5750, .4350), (-.2350, .4180), (-.1850, .4900), (-.2050, .5850), (-.5650, .5750)], [.022, .030, .030, .022, .022], q(2, 5, 9)), K.top_view(), 'soft', TOP, name='airbag', where=lambda c: c.y > .80)
    if S.LEVEL: K.legend('SRS AIRBAG', .0080, s.board((-.500, .92, .46)), 0, 0, 0x505154, 'soft', space=1.15, depth=.0003, res=q(1, 1, 2))
    s.part('soft', TOP, name='pad', smooth=70); box((-.415, .762, .475), (.52, .040, .05), 'trim', 0x0a0a0b, r=0, name='seamback')     # behind the seam over the glovebox
    gl = lambda x, d=0.0: [(-x, .7420, .440 + d), (-x, .7390, .3960 + d, .008), (-x, .6600, .4080 + d, .060), (-x, .6000, .4500 + d, .030), (-x, .5820, .580)]; G, _ = K.net([(-.704, gl(.704, .012)), (-.45, gl(.45, .002)), (-.150, gl(.150, -.010))], q(4, 13, 31)); g = K.Sheet([G], (-EX, .95, -.4)); v = View((0, 0, 1), (0, 1, 0)); v.u = Vector((-1, 0, 0))
    K.lid(g, rounded([(.215, .6080), (.640, .6080), (.660, .7300), (.190, .7300)], [.040, .030, .008, .010], q(2, 5, 9)), v, 'soft', LOWER, name='glovebox'); M = g.board((-.300, .7000, .40)); o = rounded([(-.0420, -.0115), (.0420, -.0115), (.0380, .0115), (-.0420, .0115)], .003, q(1, 3, 6))
    K.ringband(M, [(K.grow(o, .0030), -.0006), (K.grow(o, .0026), .0008), (K.grow(o, .0008), .0008), (o, -.0030)], 'soft', LOWER, name='latch'); plate(K.grow(o, -.0006), .0030, 'trim', 0x29292b, at(M, 0, 0, -.0032), r=.0010, seg=q(1, 2, 3), name='latch'); plate(rounded([(-.0140, -.0100), (.0410, -.0100), (.0370, .0095), (-.0140, .0095)], .002, q(1, 2, 4)), .0040, 'trim', 0x363638, K.tipped(at(M, 0, 0, -.0006), .06), r=.0012, seg=q(1, 2, 4), name='latch')
    N = at(M, -.0280, 0, -.0002); lathe([(.0078, 0), (.0074, .0012), (.0060, .0008), (0, .0006)], q(10, 22, 44), 'trim', 0x3c3c3f, N, name='latch'); K.bar(at(N, 0, 0, .0009), 0, 0, .0012, .0060, 0x08080a, 'trim'); g.part('soft', LOWER, name='gloveside', smooth=60)


def cabin():
    """Everything in front of you that stays still."""
    corner = hood(); deck(); pod(); dials(corner); display(); upper(); lower(); cheeks(); under(); passenger(); K.facing(GAME['dials'] + GAME['screens'])


# ------------------------------------------------------------------------------------------------ steering wheel

def wheel():
    """Three spokes in thick black leather round a large airbag: its middle a raised disc, wings out to both spokes, a foot down to the third."""
    RIM.cover([(0, 47, 'leather', HIDE), (47, 131, 'leather', HIDE), (131, 180, 'leather', HIDE)], stitch=THREAD, style='straight'); n = q(2, 5, 9)
    for sg in (-1, 1): o = K.ccw([(sg * x, y) for x, y in rounded([(.0920, .0245), (.1180, .0225), (.1450, .0270), (.1745, .0480), (.1745, -.0520), (.1450, -.0345), (.1180, -.0300), (.0920, -.0310)], [.002, .04, .03, .002, .002, .03, .04, .002], n)]); K.pillow(o, Matrix.Translation((0, 0, -.0160)), .0170, 'leather', HIDE, r=.0085, dome=.0012, deep=.012, name='arm')
    o = K.ccw(rounded([(-.0265, -.1240), (-.0290, -.1420), (-.0480, -.1730), (.0480, -.1730), (.0290, -.1420), (.0265, -.1240)], [.002, .03, .002, .002, .03, .002], n)); K.pillow(o, Matrix.Translation((0, 0, -.0160)), .0170, 'leather', HIDE, r=.0085, dome=.0012, deep=.012, name='arm')
    o = K.mirrored([(0, .0630), (.0360, .0590), (.0720, .0370), (.0985, .0235), (.0985, -.0300), (.0700, -.0420), (.0420, -.0760), (.0270, -.1060), (.0255, -.1275), (0, -.1275)]); r = {.0630: .03, .0590: .03, .0370: .05, .0235: .006, -.0300: .006, -.0420: .04, -.0760: .05, -.1060: .03, -.1275: .005}; o = rounded(o, [r[round(y, 4)] for _, y in o], n)
    P = K.hubpad(o, .0170, -.0060, .0095, .0035, 0x37373a, slot='soft', stitch=None); c = at(P, 0, .0010, -.0008)
    lathe([(.0500, -.0035), (.0490, .0016), (.0470, .0030), (.0300, .0036), (.0285, .0030)], q(24, 56, 128), 'soft', 0x37373a, c, name='hub', smooth=60); badge(at(c, 0, 0, .0026), .0280)
    if S.LEVEL:
        for sg in (-1, 1): K.icon('horn', .0085, at(P, sg * .0790, .0010, -.0010), 0, 0, 0x8f9194, 'trim')
        K.legend('SRS', .0100, at(P, 0, -.0880, -.0013), 0, 0, 0x232325, 'trim', space=1.1, fat=.02); K.legend('AIRBAG', .0056, at(P, 0, -.0970, -.0015), 0, 0, 0x232325, 'trim', space=1.1, fat=.02)
    lathe([(.044, -.052), (.054, -.044), (.056, -.026), (.044, -.020)], q(16, 32, 72), 'trim', DARKP, name='boss')


def badge(M, r):
    """The maker's sign: three leaning fins, the middle one red, in a wide metal ring with six notches."""
    n = q(24, 48, 120); lathe([(r, -.001), (r, .0012), (r * .97, .0020), (r * .74, .0024), (r * .70, .0012)], n, 'metal', 0xc3c5c8, M, name='badge'); lathe([(r * .72, .0008), (0, .0008)], n, 'gloss', 0x0b0b0d, M, name='badge')
    if S.LEVEL: [plate(disc(r * .070, q(4, 8, 16)), .0006, 'metal', 0x77797c, at(M, math.cos(a) * r * .97, math.sin(a) * r * .97, .0014), name='badge') for a in np.arange(6) * TAU / 6 + .5]
    for i, (x, h) in enumerate(((-.30, .30), (.0, .44), (.30, .30))): a, b = x * r, r * .085; plate([(a - b - h * r * .32, -h * r), (a + b - h * r * .32, -h * r), (a + b + h * r * .32, h * r), (a - b + h * r * .32, h * r)], .0014, 'gloss' if i == 1 else 'metal', 0xc4161c if i == 1 else 0xd5d7da, at(M, 0, 0, .0008), r=.0003, name='badge')
