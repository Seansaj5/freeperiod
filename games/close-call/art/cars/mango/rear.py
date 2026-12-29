"""The Mango RS's tail: small upright lamps of three blocks outside the tailgate, the plate in a recess between them, badges on bare paint, a deep bumper with the
moulding and its red line, and in the middle of its dark foot the two pipes. A black spoiler over the rear window. Drawn on the tail laid flat."""
from kit.parts import *
from cars.mango.front import sign, PLASTIC, LINE, YELLOW, STRIP

GAME = dict(exhausts=[(.0620, .2620, -1.9990, .0480)])
LAMP = [(.690, .592), (.812, .592), (.812, .846), (.690, .846)]                                             # (x, y)
RECESS = Shape([(-.250, .600), (.250, .600), (.232, .768), (-.232, .768)], [.016, .016, .028, .028])
FOOT = [(-.440, .150), (.440, .150), (.405, .345), (-.405, .345)]


def glint(T, shape):
    """A rear reflector: the kit's without its clear face, which turns it pink in the game's light."""
    if S.LEVEL < 2: return reflector(T, shape)
    d = .0008; surround(T, shape, [(-.0022, -.002), (-.0022, d + .0016), (-.0014, d + .0026), (-.0002, d + .0026), (.0004, d + .0014), (.0006, d - .0006)], 'gloss', JET, name='reflectors')
    panel(T, shape.ring(.0002), d, 'gloss', 0x7c0c18, true=False, name='reflectors', step=.014); pillows(T, shape.ring(.0012), .0021, d + .0001, .0011, 'gloss', 0xa81020, 0xc41828, 2, name='reflectors')


def upper(s): return tail(s, .538, .900)
def lower(s): return tail(s, .160, .498)


def lamps(s):
    T = upper(s); L = Shape(T.xy(LAMP), [.010, .022, .022, .010]); lampbox(s, T, L, deep=.045, wall=0x101114, cover=None, edge=0x0c0d11)
    u0, u1 = float(T.u(.690)) + .012, float(T.u(.812)) - .012
    for y0, y1, st, col, dim_, slot in ((.7620, .8340, 'ribs', 0xff8a18, 0x7a3a06, 'gloss'), (.6680, .7560, 'cells', RUBY, 0x7c0a14, 'tail'), (.6040, .6620, 'ribs', 0xc9ced6, 0x6d737c, 'gloss')):
        lightblock(T, Shape([(u0, y0), (u1, y0), (u1, y1), (u0, y1)], .006), -.024, .014, st, slot, col, dim_, size=.0085 if st == 'ribs' else .0074)


def moulding(s):
    T = lower(s); z = S.AXR - math.sqrt(S.ARCH ** 2 - (STRIP - S.WR) ** 2) - .020; U = np.linspace(0, float(T.uz(z)), S.pick(26, 30, 90)); h = .024; k = np.clip((U[-1] - U) / .02, .4, 1)
    loft(T, U, [(STRIP - h, -.002), (STRIP - h, .0065 * k), (STRIP - h + .004, .0115 * k), (STRIP - .0062, .0130 * k), (STRIP - .0060, .0095 * k), (STRIP + .0060, .0095 * k), (STRIP + .0062, .0130 * k), (STRIP + h - .004, .0115 * k), (STRIP + h, .0065 * k), (STRIP + h, -.002)] if S.LEVEL else [(STRIP - h, .0045), (STRIP - h + .003, .0125), (STRIP + h - .003, .0125), (STRIP + h, .0045)], 'trim', PLASTIC, name='moulding', smooth=30)
    loft(T, U, [(STRIP - .0046, .0085 * k), (STRIP - .0030, .0118 * k), (STRIP + .0030, .0118 * k), (STRIP + .0046, .0085 * k)] if S.LEVEL else [(STRIP - .005, .0134), (STRIP + .005, .0134)], 'gloss', LINE, name='red line', smooth=40)


def build(s, c):
    lamps(s); rolledcut(s, upper(s), RECESS); moulding(s)
    T = lower(s); F = Shape(T.xy(FOOT), [.004, .004, .034, .034]); opening(s, T, across(F), depth=.020, slot='trim', col=INK, roll=.003); belly(s, T, 0, T.u(.44), .156, -1.62, meet=(.137, -1.56))
    X, Y = np.linspace(.420, .474, 5), np.linspace(.1490, .2150, 4); U = np.array([float(T.u(x)) for x in X])     # a cheek behind the foot's lower corner, where the panel, the wall and the belly leave a gap
    turn_out(grid(np.array([T.at(U, np.full(5, y), np.full(5, -.0195)) for y in Y]), 'trim', INK, name='foot cheek'), (.43, .18, -1.5))
    glint(T, Shape(T.xy([(.640, .325), (.800, .325), (.800, .365), (.640, .365)]), .006)); [sensor(s, T, T.u(x), .400) for x in (.30, .60)]


def middle(s, c):
    T = upper(s); h = rolled(T, RECESS, (.008, .008, .006), sink=.012, throat=.018, rim=.003); panel(T, h.ring(-.001), -.0240, 'trim', 0x101114, true=False, name='plate recess')
    numberplate(T.frame(0, .6800, -.0170), 'KEYS', top='FLORIDA', bottom='MANGO RS', base=0xf0f1ee, ink=0x14161c, line=0xd0202a, topink=0xd0202a, rim=0x15171b, w=.1525, h=.0720, size=.088); platelamps(T.frame(0, .7620, -.0120), .075)
    sign(T.frame(0, .8520, 0.0), .0300, ring_=LINE); wordmark(T, float(T.u(.480)), .8130, 'MANGO', .0480, .0040, 'gloss', 0x101114, 0.0, bold=.02, space=1.10, shear=.18); wordmark(T, -float(T.u(.560)), .8130, 'RS', .0620, .0050, 'gloss', LINE, 0.0, bold=.03, shear=.18)
    wordmark(T, -float(T.u(.455)), .8110, '1.8', .0340, .0035, 'gloss', 0x101114, 0.0, shear=.18) if S.LEVEL else None
    B = lower(s); P = Shape(B.xy(FOOT), [.004, .004, .034, .034]); a = B.at(0, .262, 0.0); F = frame((0, .262, a[2] - .034), (-1, 0, 0), (0, 1, 0)); us = [(sg * .062, .262, .0590, shift(B.frame(sg * .062, .262, 0.0), 0, 0, -.004)) for sg in (-1, 1)]
    mask(B, P, -.018, us, 'trim', 0x24262b, gap=.002, sunk=-.03, name='lower panel'); e = twinpipe(F, .0530, .018, finish='steel', long=.22, wall=.0045); GAME['exhausts'] = [q for q in e if q[0] > 0]
    if S.LEVEL:  # upright ribs either side of the pipes
        for x in (.170, .225, .280, .335): [ribbon(B, [(float(B.u(x * sg)), .172), (float(B.u(x * sg)), .328)], bar(.0100, .0260, .0020, -.010), 'trim', 0x3a3d44, name='lower ribs') for sg in (-1, 1)]
        if S.LEVEL == 2:  # and a grid pressed into the panel between them
            for sg in (1, -1): honey(B, Shape(B.xy([(sg * x, y) for x, y in ((.136, .178), (.386, .178), (.364, .322), (.136, .322))][::sg]), [.004, .010, .022, .010][::sg]), .0178, .0146, -.0095, .0088, .0014, 'hex', col=0x3a3d44, name='lower grid')
    grip = Shape(T.xy([(-.262, .7790), (.262, .7790), (.262, .8010), (-.262, .8010)]), .008); slab(T, grip, -.002, .0130, 'gloss', 0x101114, r=.004, name='tailgate grip')
    roofspoiler(c, .560, -1.628, .170, .010, slot='gloss', col=0x0d0e11, thick=.022)
