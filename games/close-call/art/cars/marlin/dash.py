"""The Marlin S6's dashboard and steering wheel: a nineties cockpit wrapped round the driver.

One padded ridge starts at the driver's door, rises over the two dials, dips over the centre stack, turns the corner and runs down the
stack's far side to the tunnel, so that everything the driver needs lies in one shell that is turned to him. The passenger gets a lower,
plainer dash with a shelf. Tools: art/kit/dash.py. The numbers in GAME are where the live pictures hang (notes/pipeline.md).
"""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import dash as K
from kit.dash import q, on, at, board, rect, disc

EX, EY, EZ = S.EYE
TOP, FACE, PANEL, LOWER, HIDE, TEAL = 0x343a43, 0x2f363e, 0x1c1f24, 0x1c5a63, 0x2e343c, 0x35dccb   # pads, fascia, inserts, petrol, leather, thread
GLOW, METAL = 0x26f9ec, 0x8b929b

# ---- where things are
D = board((EX, .898, .420), 0, .38)                       # the instruments
C = board((.016, .720, .362), -.30, .40)                  # the centre stack: x to its right, y up, turned to the driver
U0 = .002                                                 # the middle of what sits on the stack
DIAL_R, DIAL_X = .054, .078                               # the two big dials
PIC_H = DIAL_R / .44; PIC_W = PIC_H * 512 / 232           # the 'twin' picture this belongs to: dials at -+.25 w, -.02 h
GAUGES = [(-.069, .146, 'boost'), (0, .146, 'oil'), (.069, .146, 'water')]; GAUGE_R = .0255; VENT_X, VENT_V = .0535, .0665
RADIO, RADIO_SIZE = at(C, U0, .0010, .0026), (.178, .050)
RIM = K.Rim(r=.178, tube=.0166, sq=2, flat=0, grip=.13, thumb=1.0)


def _crop(name, x, l, b, r, t):
    """A piece of the twin picture, hung so that its dial comes to lie at x on the instruments' board."""
    cx = {'left': .25, 'right': .75, 'digits': .5}[name]; v0 = .02 * PIC_H          # the picture's middle lies this much over the dials' middles
    M = at(D, x + ((l + r) / 2 - cx) * PIC_W, v0 + ((b + t) / 2 - .5) * PIC_H); return K.glass(M, (r - l) * PIC_W, (t - b) * PIC_H, crop=(l, b, r, t))


GAME = dict(
    dials=[_crop('left', -DIAL_X, .045, .035, .455, .925), _crop('right', DIAL_X, .545, .035, .955, .925), _crop('digits', 0, .435, .205, .565, .750)],
    screens=[K.glass(at(C, U0 + u, v, .0045), GAUGE_R * 2, show=k) for u, v, k in GAUGES] + [K.radio_glass(RADIO, *RADIO_SIZE)],
    rim=RIM.game(), light=2.3)


# ------------------------------------------------------------------------------------------------ the shell round the driver

# u, then five corners: foot on the deck, shoulder, crest, lip, and the turn back inside
SHELL = [
    (.00, [(.704, .846, .590), (.704, .866, .480, .05), (.704, .874, .392, .013), (.704, .8590, .381, .006), (.704, .8585, .425)]),
    (.10, [(.620, .844, .622), (.620, .890, .485, .06), (.620, .902, .389, .013), (.620, .8865, .378, .006), (.620, .886, .425)]),
    (.20, [(.545, .842, .655), (.545, .923, .492, .07), (.545, .940, .386, .012), (.545, .9255, .374, .006), (.545, .923, .404)]),
    (.30, [(.470, .840, .684), (.470, .950, .500, .08), (.470, .973, .385, .012), (.470, .9590, .372, .006), (.470, .953, .402)]),
    (.40, [(.373, .838, .706), (.373, .967, .500, .08), (.373, .9925, .385, .012), (.373, .9795, .371, .006), (.373, .9725, .402)]),
    (.50, [(.275, .838, .712), (.275, .957, .505, .08), (.275, .982, .388, .012), (.275, .9680, .375, .006), (.275, .961, .404)]),
    (.60, [(.190, .838, .712), (.190, .934, .510, .07), (.190, .957, .396, .012), (.190, .9420, .383, .006), (.190, .937, .415)]),
    (.72, [(.090, .838, .700), (.090, .915, .520, .06), (.090, .936, .406, .013), (.090, .9200, .394, .007), (.090, .917, .465)]),
    (.83, [(-.018, .838, .680), (-.012, .904, .520, .06), (-.010, .925, .405, .014), (-.010, .9085, .392, .007), (-.010, .905, .450)]),
    (.91, [(-.115, .837, .635), (-.098, .888, .505, .05), (-.082, .908, .391, .014), (-.076, .8915, .379, .007), (-.070, .892, .420)]),
    (.975, [(-.170, .828, .575), (-.140, .857, .470, .05), (-.1165, .878, .368, .014), (-.1035, .8660, .357, .007), (-.099, .866, .400)]),
    (1.05, [(-.172, .775, .560), (-.1480, .802, .440, .05), (-.1240, .830, .338, .014), (-.1070, .8220, .329, .008), (-.102, .822, .385)]),
    (1.15, [(-.162, .690, .540), (-.1440, .715, .400, .05), (-.1240, .752, .297, .014), (-.1065, .7455, .289, .008), (-.100, .748, .350)]),
    (1.27, [(-.150, .600, .500), (-.1350, .622, .350, .05), (-.1200, .662, .251, .014), (-.1020, .6560, .244, .008), (-.095, .660, .310)]),
    (1.38, [(-.138, .530, .460), (-.1260, .560, .300, .05), (-.1155, .590, .210, .013), (-.0975, .5850, .204, .008), (-.091, .588, .270)]),
    (1.45, [(-.128, .490, .440), (-.1200, .520, .260, .04), (-.1130, .540, .180, .012), (-.0945, .5360, .175, .008), (-.089, .540, .240)])]


def shell():
    """The ridge and the hood in one piece, with its thread."""
    n = q(31, 71, 190); us = np.linspace(0, 1.45, n); G, corner = K.net(SHELL, us, arc=q(2, 5, 9), seg=q(1, 3, 6)); s = K.Sheet([G], (EX, 1.6, -.5)); s.part('leather', HIDE, name='shell')
    lineup = lambda t: [corner(u, 2) + (corner(u, 1) - corner(u, 2)) * t for u in np.linspace(.012, 1.445, 160)]; P, N = s.trace(lineup(.27), q(40, 130, 420)); K.seam(P + N * .0002, N, w=.0040, col=TEAL)
    return s, corner


FOOT_Z = pchip([0, .2, .4, .5, .6, .65, .69, .72], [.791, .776, .735, .706, .668, .648, .634, .620])     # the foot of the windscreen, from the body's own glass
FOOT_Y = pchip([0, .2, .4, .5, .6, .65, .72], [.8450, .8460, .8500, .8530, .8580, .8610, .8620])


def deck():
    """The top from door to door as far as the shell's foot, with the slots along the glass."""
    sec = lambda x, z1, y1: [(x, FOOT_Y(abs(x)) - .017, FOOT_Z(abs(x)) + .060), (x, FOOT_Y(abs(x)) - .003, FOOT_Z(abs(x)) + .008, .03), (x, y1, z1, .02), (x, .80, z1 - .03)]
    G, _ = K.net([(x, sec(x, *r)) for x, *r in ((-.097, .60, .8620), (.02, .62, .8520), (.15, .64, .8450), (.40, .60, .8480), (.60, .54, .8560), (.704, .50, .8580))], q(9, 19, 41)); s = K.Sheet([G])
    K.defroster(s, -.02, .52, lambda x: FOOT_Z(abs(x)) - .034, .024); p = Vector(s.near((.03, .85, .705))); lathe([(.0050, -.001), (.0046, .0012), (0, .0014)], q(8, 14, 28), 'trim', 0x0c0d10, place(p[:], rx=-PI / 2), name='alarm'); lathe([(.0022, .0010), (.0018, .0030), (0, .0040)], q(6, 10, 20), 'trim', 0x7a1016, place(p[:], rx=-PI / 2), name='alarm'); s.part('soft', TOP, name='deck')


# ------------------------------------------------------------------------------------------------ the face inside the shell

def fascia():
    """One sheet from the driver's door under the dials and round into the centre stack."""
    c = lambda u, v: tuple(on(C, [(u, v)])[0]); f = lambda x, top, zt, zb=.370, yb=.745, back=None: [back or (x, top + .001, zt + .035), (x, top, zt, .003), (x, yb, zb, .013), (x, yb - .006, zb + .055)]
    low = lambda u, v: [(c(u, v)[0], c(u, v)[1], c(u, v)[2], .013), (c(u, v)[0] + .002, c(u, v)[1] - .006, c(u, v)[2] + .055)]
    st = [(0, f(.704, .866, .404, .378)), (1.0, f(.625, .893, .404, .374)), (1.95, f(.549, .917, .404)), (2.05, f(.538, .834, .393, back=(.538, .8335, .425))), (3.0, f(.373, .834, .390, back=(.373, .8335, .425))), (3.95, f(.214, .834, .393, back=(.214, .8335, .425))), (4.05, f(.203, .926, .420, back=(.203, .929, .455))),
          (4.45, [(.150, .908, .495), (.152, .906, .450, .003), (.1800, .690, .362, .014), (.182, .684, .420)]), *[(u, [tuple(np.add(c(a, .194), (0, .003, .035))), (*c(a, .194), .003), *low(b, -.207)]) for u, a, b in ((4.8, -.120, -.130), (4.92, -.108, -.116), (5.4, 0, 0), (5.78, .080, .095))], (6.0, [tuple(np.add(c(.118, .150), (0, .003, .035))), (*c(.118, .150), .003), *low(.150, -.207)])]
    us = np.unique(np.concatenate([np.linspace(0, 1.95, q(5, 11, 24)), np.linspace(1.95, 2.05, q(2, 3, 6)), np.linspace(2.05, 3.95, q(5, 11, 24)), np.linspace(3.95, 4.05, q(2, 3, 6)), np.linspace(4.05, 4.8, q(5, 10, 22)), np.linspace(4.8, 6, q(4, 8, 16))]))
    G, corner = K.net(st, us, arc=q(2, 4, 7), seg=q(2, 5, 10)); s = K.Sheet([G], (EX, 1.0, -.6)); return s, corner


def dials():
    """The housing: walls from the hood down to a black panel with two deep cans and the display between them."""
    n = q(6, 13, 34); hood_ = lambda x: next(corner_shell(u, 4) for u in [u_at(x)]); x0, x1 = .5405, .2075
    lines = [[(x, .8335, .424) for x in np.linspace(x0, x1, n)], [(x1, y, z) for y, z in zip(np.linspace(.8335, hood_(x1)[1], n), np.linspace(.424, hood_(x1)[2], n))], [hood_(x) for x in np.linspace(x1, x0, n)], [(x0, y, z) for y, z in zip(np.linspace(hood_(x0)[1], .8335, n), np.linspace(hood_(x0)[2], .424, n))]]
    mouth = np.concatenate([np.array(l)[:-1] for l in lines]); a, b = (-.1500, -.0645), (.1520, -.0645); tr, tl = (.1520, .0600), (-.1500, .0420); top = K.spline([tr, (.075, .0665), (-.045, .0665), tl], 12)
    out = np.concatenate([np.linspace(a, b, n)[:-1], np.linspace(b, tr, n)[:-1], K.even(top, n)[:-1], np.linspace(tl, a, n)[:-1]]); K.well(mouth, D, out, .0100, 'soft', 0x14171b, name='well'); O = K.grow(out, .002)
    w = .0045; win = rect(.0370, .0690, .004, q(1, 3, 5), y=-.0025); holes = [disc(DIAL_R + w * .7, q(20, 48, 128), s * DIAL_X, 0) for s in (-1, 1)] + [win]; K.mask(D, O, holes, t=.0100, col=0x101317, r=.0004, name='mask')
    for s in (-1, 1): K.can(at(D, s * DIAL_X), DIAL_R, .0145, ('metal', K.ALU), w, lip_=0x128f88)
    F = at(D, 0, 0, .0100); K.ringband(F, [(K.grow(win, .0022), -.0002), (K.grow(win, .0018), .0014), (K.grow(win, .0004), .0014), (K.grow(win, -.0004), -.004), (K.grow(win, -.0004), -.0095)], 'gloss', 0x0b0d10, name='mask'); plate(K.grow(win, .001), .0005, 'gloss', 0x050608, at(D, 0, 0, -.0025), name='mask')
    # warning lamps in the corners between the dials, the trip meter's little button below them
    for i, k in enumerate(('blinkl', 'engine', 'blinkr')): icon_ = K.icon(k, .0080, at(F, 0, 0, .0002), (i - 1) * .0125, .0455 + .0035 * abs(i - 1), 0x2d6f4c if i != 1 else 0x6e5a2a, 'trim')
    for i, k in enumerate(('oil', 'battery')): K.icon(k, .0078, at(F, 0, 0, .0002), (i - .5) * .0150, -.0455, 0x6e3034, 'trim')
    lathe([(.0036, 0), (.0034, .0065), (.0026, .0078), (0, .0080)], q(8, 14, 28), 'trim', 0x24272c, at(F, 0, -.0565), name='trip')


u_at = corner_shell = None


def turbine(M, tip, turn): K.turbine(M, .0365, 11, tip=tip, turn=turn, bezel=('metal', METAL), blade=('metal', 0x646b75), ringcol=0x2a2f35, hub=('metal', K.ALU))


def stack():
    """Everything on the centre stack, from the three gauges down to the start button."""
    o = rounded([(-.103, -.200), (.112, -.200), (.105, .186), (-.100, .186)], .014, q(1, 4, 8)); plate(K.ccw(o), .0036, 'trim', PANEL, at(C, 0, 0, -.0010), r=.0010, seg=q(1, 2, 3), holes=[disc(.0330, q(12, 28, 60), U0 + sg * VENT_X, VENT_V)[::-1] for sg in (-1, 1)], name='stackpanel'); F = at(C, U0, 0, .0026)
    # the gauges, in one sunken strip
    s = rounded([(-.1035, .1115), (.1005, .1115), (.1005, .1800), (-.1035, .1800)], .012, q(1, 4, 8)); K.ringband(F, [(K.grow(s, .0010), -.0004), (K.grow(s, .0008), .0012), (K.grow(s, -.0010), .0014), (K.grow(s, -.0026), .0001)], 'gloss', 0x0c0e11, name='gaugepanel')
    for u, v, k in GAUGES: K.dial(at(C, U0 + u, v, .0045), GAUGE_R, k, 'can', ('metal', K.ALU), 0x1b1f24, lip_=0x128f88)
    if S.LEVEL: [K.legend(t, .0042, F, u, .1158, 0x9fb9c0, 'trim', space=1.1) for (u, _, _), t in zip(GAUGES, ('BOOST', 'OIL', 'WATER'))]
    # two turbines, the hazard switch between them
    for sg in (-1, 1): turbine(at(F, sg * VENT_X, VENT_V, .0010), .10, -.16)
    K.keys(at(F, 0, .0815, 0), ['hazard'], .0230, .0190, high=.0042, col=0x8e141b, lamps=None, size=.0125); K.keys(at(F, 0, .0560, 0), ['rear'], .0230, .0150, high=.0036, lamps=(), size=.0090)
    K.radio(RADIO, *RADIO_SIZE, 'cassette', body=0x191c20, glow_=GLOW, name_='WAVELINE', sub='FULL LOGIC'); K.climate(at(C, U0, -.0600, .0012), .178, .0610, 'knobs', body=0x15181c, z=.0034)
    K.keys(at(F, 0, -.1070, 0), ['fog', 'heat', 'esc', 'heat', 'exhaust'], .0330, .0195, .0018, high=.0036, lamps=(0,), size=.0110)
    K.ashtray(at(F, .0060, -.1530, 0), .0840, .0420, body=0x1b1f24); K.startbutton(at(F, -.0690, -.1525, 0), .0150, 0xb01822, halo=0xff4a42)


def around():
    """The rest of what the driver reaches: the vent at the door, the light switch, keys beside the column, and what is under it all."""
    s, corner = fascia(); V = s.board((.632, .806, .39)); K.bore(s, V, disc(.0335, q(12, 28, 60)), depth=.02); turbine(at(V, 0, 0, .0004), .10, -.18)
    for sg in (-1, 1): K.bore(s, at(C, U0 + sg * VENT_X, VENT_V), disc(.0335, q(12, 28, 60)), depth=.012)
    L = s.board((.5705, .800, .39)); plate(rect(.0270, .0660, .005), .0030, 'trim', PANEL, at(L, 0, 0, -.0008), r=.0008, name='sidepanel'); K.keys(at(L, 0, .0190, .0020), ['mirror'], .0200, .0170, high=.0030, lamps=None, size=.0100); K.thumbwheel(at(L, 0, -.0130, -.0060), mark=GLOW)
    R = s.board((.4850, .788, .38)); lathe([(.0205, -.001), (.0200, .0016), (.0180, .0024), (.0170, .0012)], q(14, 28, 60), 'trim', PANEL, R, name='lights'); K.knob(at(R, 0, 0, .0010), .0150, .0125, 'pointer', collar=K.DARK, turn=-.5)
    for a, k in ((-48, 'low'), (0, 'side'), (48, 'high')): K.icon(k, .0062, at(R, 0, 0, .0010), .0245 * math.sin(math.radians(a)), .0245 * math.cos(math.radians(a)))
    Q = s.board((.2480, .788, .38)); K.keys(at(Q, 0, 0, -.0006), ['fog', 'rear'], .0200, .0210, high=.0040, lamps=(), size=.0095)
    s.part('trim', FACE, name='fascia', smooth=60)
    # the edge of the fascia goes on forward: the underside behind the wheel, the stack's left flank
    E = np.array([corner(u, 3) for u in np.linspace(3.6, 5.4, q(9, 19, 44))]); K.towards(grid(np.array([E, E + (0, -.002, .10), E + (0, -.004, .42)]), 'soft', DEEP_, name='stackside'), (.5, .5, .2))
    # the knee pad, petrol like the doors
    sec = lambda x, d=0: [(x, .757, .455), (x, .7395, .4080 + d, .016), (x, .664, .4180 + d, .045), (x, .588, .505 + d, .030), (x, .566, .82)]; G, _ = K.net([(0, sec(.704, -.006)), (1, sec(.60)), (2, sec(.373, .012)), (3, sec(.20, .006)), (4, sec(.150, .010))], q(9, 21, 49)); k = K.Sheet([G], (EX, .9, -.2))
    if S.LEVEL: P, N = k.trace([(x, .7220, .40) for x in np.linspace(.700, .170, 60)], q(10, 40, 120)); K.seam(P, N, rows=1, side=1, w=.0034, col=TEAL)
    H = k.board((.640, .640, .42)); plate(rect(.050, .020, .005), .0030, 'trim', 0x0c0d10, at(H, 0, 0, -.0010), r=.0008, name='release'); plate(rect(.042, .013, .004, y=-.002), .0065, 'trim', 0x25282d, K.tipped(at(H), .18), r=.0016, seg=q(1, 2, 3), name='release'); k.part('soft', LOWER, name='kneepad')
    K.column(FACE, ('light', 'wiper'), style='cone', key_side=1, tag=LOWER, stitch=TEAL)


DEEP_ = 0x16191d


# ------------------------------------------------------------------------------------------------ the passenger's side

def passenger():
    """A soft pad over a deep shelf, a carbon strip with the car's name, the glovebox, a vent at the door."""
    def sec(x, dz, dy, shelf, tall):  # shelf 1 .. 0: how deep it is; tall: how far the face grows for the vent
        z = lambda v: v - dz; y = lambda v: v - dy; b = .010 + .083 * shelf
        return [(x, FOOT_Y(abs(x)) - .017, FOOT_Z(abs(x)) + .060), (x, FOOT_Y(abs(x)) - .003, FOOT_Z(abs(x)) + .008, .03), (x, y(.866), z(.545), .060), (x, y(.842) + .006 * tall, z(.450), .026), (x, y(.774) - .016 * tall, z(.462), .010), (x, y(.768) - .014 * tall, z(.462) + b, .004), (x, y(.727), z(.462) + b, .012), (x, y(.719), z(.452), .009), (x, y(.588), z(.492), .024), (x, y(.566), .800)]
    G, _ = K.net([(-x, sec(-x, *r)) for x, *r in ((.095, 0, 0, 1, 0), (.25, .002, 0, 1, 0), (.42, .014, .001, 1, 0), (.525, .028, .003, 1, .1), (.565, .036, .004, .0, .9), (.63, .050, .006, 0, 1), (.704, .072, .010, 0, 1))][::-1], -np.unique(np.concatenate([np.linspace(.095, .52, q(8, 16, 34)), np.linspace(.52, .57, q(3, 5, 12)), np.linspace(.57, .704, q(4, 8, 18))]))[::-1], seg=q(1, 3, 6))
    s = K.Sheet([G], (-.35, 1.1, -.6))
    K.defroster(s, -.52, -.13, lambda x: FOOT_Z(abs(x)) - .034, .024); K.demister(s, -.632, .600, .070, .042); V = s.board((-.632, .800, .40)); K.bore(s, V, disc(.0335, q(12, 28, 60)), depth=.02); turbine(at(V, 0, 0, .0006), .10, .18)
    # the airbag's lid in the top, its seam along the crest
    top = K.top_view(); K.lid(s, rounded([(-.505, .490), (-.215, .500), (-.215, .610), (-.500, .590)], .014, q(1, 4, 8)), top, 'soft', TOP, name='airbag', where=lambda c: c.y > .80)
    if S.LEVEL:
        P, N = s.trace([(-x, .8640, .497 - .010 * max(0, (x - .25) / .2) ** 1.4) for x in np.linspace(.140, .690, 60)], q(10, 60, 190)); K.seam(P + N * .0002, N, rows=1, side=-1, w=.0036, col=TEAL)
        K.legend('SRS AIRBAG', .0085, s.board((-.450, .87, .53), (-1, 0, 0)), 0, 0, 0x3c444c, 'soft', space=1.15, depth=.0004, res=q(1, 1, 2))
    # the strip: carbon between two bright lines, and the name on it
    P, N = s.trace([(-x, .7985 - .002 * (x - .1), .44) for x in np.linspace(.130, .572, 60)], q(10, 26, 70)); sweep(P, [(-.0125, -.002), (.0125, -.002), (.0125, .0008), (.0116, .0016), (-.0116, .0016), (-.0125, .0008)], 'carbon', 0xffffff, up=N, name='strip', smooth=30)
    for d in (-.0131, .0131): sweep(P + np.cross(np.gradient(P, axis=0) / np.linalg.norm(np.gradient(P, axis=0), axis=1)[:, None], N) * d, [(-.0008, -.001), (.0008, -.001), (.0006, .0019), (-.0006, .0019)], 'metal', K.SATIN, up=N, name='strip')
    B = s.board((-.2320, .7982, .44)); K.nameplate(at(B, 0, 0, .0016), 'MARLIN', .0150, shear=.28, space=1.12, fat=.02); K.nameplate(at(B, .0480, 0, .0016), 'S6', .0150, col=TEAL, slot='gloss', shear=.28, fat=.03)
    # shelf: a rubber mat with ribs
    if S.LEVEL:
        for i in range(q(0, 5, 11)): z = .468 + .070 * i / q(1, 4, 10); W, U = s.trace([(-x, .728, z - .014 * max(0, (x - .25) / .17)) for x in np.linspace(.17, .50, 12)], q(4, 8, 20)); tube(W, .0011, 'soft', 0x0c0e10, n=4, name='mat')
    # the glovebox
    v = View((0, 0, 1), (0, 1, 0)); v.u = Vector((-1, 0, 0)); L = rounded([(.178, .700), (.640, .690), (.622, .603), (.188, .606)], [.012, .012, .022, .020], q(1, 4, 8)); s2 = s; K.lid(s, L, v, 'soft', LOWER, name='glovebox'); M = s.board((-.402, .668, .46)); K.latch(at(M, 0, 0, .0008), 'paddle', .088, .021, col=0x8b929b)
    s.part('soft', TOP, name='pad', smooth=60)


def cabin():
    """Everything in front of you that stays still."""
    global u_at, corner_shell
    s, corner_shell = shell(); us = np.linspace(.12, .70, 400); xs = np.array([corner_shell(u, 4)[0] for u in us]); u_at = lambda x: float(np.interp(-x, -xs, us))
    deck(); around(); dials(); stack(); passenger(); K.facing(GAME['dials'] + GAME['screens'])


# ------------------------------------------------------------------------------------------------ steering wheel

def wheel():
    """A round three-spoke wheel in punched leather: a drilled metal spider under a sewn cushion, thumb keys on the arms."""
    RIM.cover([(0, 5.5, 'leather', 0x1c9c93), (5.5, 47, 'leather', HIDE), (47, 128, 'punched', HIDE), (128, 180, 'leather', HIDE)], stitch=TEAL)
    for sg in (-1, 1):  # padded arms, a bright line round their keys
        o = K.ccw([(sg * x, y) for x, y in rounded([(.044, .034), (.080, .0265), (.124, .0225), (.1700, .0330), (.1700, -.0330), (.124, -.0235), (.080, -.0290), (.044, -.040)], [.002, .03, .03, .002, .002, .03, .03, .002], q(1, 3, 7))]); K.pillow(o, Matrix.Translation((0, 0, -.0125)), .0085, 'soft', 0x23292f, r=.0060, dome=.0004, deep=.010, name='arm')
        P = [(.0670, .0170), (.1210, .0140), (.1360, .0010), (.1230, -.0165), (.0670, -.0205)]; pod = K.ccw([(sg * x, y) for x, y in rounded(P, [.004, .006, .005, .006, .004], q(1, 3, 6))]); T = Matrix.Translation((0, 0, -.0045)); K.ringband(T, [(K.grow(pod, .0032), -.0020), (K.grow(pod, .0030), .0010), (K.grow(pod, .0020), .0020), (K.grow(pod, .0006), .0018), (pod, .0002)], 'metal', METAL, name='arm', to=(sg * .1, 0, .5)); K.thumbs(at(T, 0, 0, -.0040), rounded(P, [.004, .006, .005, .006, .004], q(1, 3, 6)), sg, 'cruise' if sg > 0 else 'audio', col=0x15181c)
    K.spoke(RIM, 180, .050, .038, .84, .0040, 'metal', 0x6f767f, holes=3, hole=.32, r0=.050, z0=-.013, z1=-.003, edge=K.ALU, bev=.0012)
    o = K.mirrored([(0, .0440), (.046, .0440), (.0600, .0200), (.0560, -.0220), (.0330, -.0640), (0, -.0700)]); o = rounded(K.ccw(o), [.012 if abs(x) > 1e-6 else .02 for x, y in K.ccw(o)], q(2, 5, 10)); F = K.hubpad(o, .0190, 0, .0085, .0040, HIDE, stitch=TEAL); badge(at(F, 0, -.004, -.0008), .0205)
    lathe([(.044, -.046), (.050, -.040), (.052, -.022), (.040, -.018)], q(16, 32, 72), 'trim', 0x15181c, name='boss')


def badge(M, r):
    """The maker's sign: three leaning fins in a ring."""
    n = q(20, 40, 96); lathe([(r, -.001), (r, .0012), (r * .96, .0020), (r * .90, .0020), (r * .87, .0008)], n, 'metal', K.ALU, M, name='badge'); lathe([(r * .88, .0003), (0, .0003)], n, 'gloss', 0x0b1216, M, name='badge')
    for i, (x, h) in enumerate(((-.36, .40), (.0, .56), (.36, .40))): a, b = x * r, r * .115; plate([(a - b - h * r * .32, -h * r), (a + b - h * r * .32, -h * r), (a + b + h * r * .32, h * r), (a - b + h * r * .32, h * r)], .0014, 'gloss' if i == 1 else 'metal', TEAL if i == 1 else K.ALU, at(M, 0, 0, .0002), r=.0004, name='badge')
