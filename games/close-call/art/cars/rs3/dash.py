"""The Vorsa RS3's dashboard and steering wheel: everything in it has corners. A sharp-edged pad runs from door to door over a carbon band; the dials lie under a
faceted hood with a six-sided vent standing up on either side of it; the screen sits in a slab of black glass turned to the driver, with two slits of air, the
climate strip and a row of toggle keys under it. Tools: art/kit/dash.py. The numbers in GAME are where the live pictures hang (notes/pipeline.md)."""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import dash as K
from kit.dash import q, on, at, board, rect, disc, towards
from cars.rs3.front import diamonds, rsname

EX, EY, EZ = S.EYE
PAD, LOWER, HIDE, PIANO, MASK = 0x333840, 0x2a2e35, 0x2f343b, 0x0b0c0f, 0x17191e     # upper pad, lower pad, leather, black glass, instrument panel
LIME, GLOW, MARK, SATIN, DARK = 0xa6e22e, 0xa8ff2a, 0x7fd01f, 0x9aa1ab, 0x4a4f58    # thread, light, the wheel's marker, metals

# ---- where things are
D = board((EX, .993, .494), 0, .30); DW = .270; DH = DW * 288 / 768                    # the instruments: one picture
C = board((-.074, .926, .474), -.21, .20); CW = .236; CH = CW * 270 / 480              # the screen, turned to the driver
STRIP = at(C, 0, -.1345, .0052); STRIP_SIZE = (.150, .150 * 44 / 360)
PODS = [(EX + .243, .981, .476, .20, 1.0), (EX - .243, .981, .476, -.20, 1.0), (-.578, .937, .486, -.10, .80), (-.690, .937, .462, -.30, .80)]   # vents: x, y, z, yaw, size
RIM = K.Rim(r=.174, tube=.0172, sq=2.2, flat=.80, grip=.14, thumb=1.1)
GAME = dict(dials=K.glass(D, DW, DH), screens=[K.glass(C, CW, CH, show='tiles'), K.glass(STRIP, *STRIP_SIZE, show='strip')], rim=RIM.game(), light=2.6)

# ---- the body: sharp pad, a dark slit with light in it, the carbon band, the lower pad
_X = [0, .2, .4, .56, .68, .742, .80]; FZ = pchip(_X, [.867, .851, .799, .731, .671, .635, .595]); FY = pchip(_X, [.940, .940, .945, .957, .967, .966, .955])   # foot of the windscreen (K.measure_foot)
T = lambda x: .976 - .012 * K._ends(x, .70)
Z = lambda x: .534 - .062 * K._ends(x, .52)


def section(x):
    fz, fy, t, z = float(FZ(abs(x))), float(FY(abs(x))), T(x), Z(x)
    return [(fy - .020, fz + .045), (fy - .003, fz - .010, .02), (t + .002, z + .088, .05), (t, z + .012, .005), (t - .013, z, .0035), (t - .038, z + .006, .0035), (t - .041, z + .030, .002), (t - .050, z + .031, .002),
            (t - .053, z + .008, .0025), (t - .098, z + .020, .0025), (t - .101, z + .036, .002), (t - .108, z + .036, .002), (t - .113, z + .002, .007), (t - .170, z + .012, .03), (t - .232, z + .070, .04), (t - .300, z + .150, .03), (t - .310, z + .27)]


def hexagon(w, h, k=.58, r=.006, n=None):
    """Six-sided, w wide from point to point, h high, its level edges k of the width."""
    return rounded([(-w / 2, 0), (-w * k / 2, -h / 2), (w * k / 2, -h / 2), (w / 2, 0), (w * k / 2, h / 2), (-w * k / 2, h / 2)], r, n or q(1, 2, 5))


def block(M, outline, rows):
    """A solid with a flat face that stands out of the dash: rows of (how much wider than the outline, height over the board), from its root to its face. Returns a sheet to be cut."""
    O = np.asarray(K.ccw(outline), float); c = O.mean(0); G = [on(M, np.concatenate([K.grow(O, g), K.grow(O, g)[:1]]), z) for g, z in rows]
    G += [on(M, np.concatenate([p, p[:1]]), rows[-1][1]) for p in (c + (K.grow(O, rows[-1][0]) - c) * f for f in (.82, .62, .40, .18))]
    return K.Sheet([np.array(G)], tuple(M @ Vector((0, 0, .5))))


def pod(x, y, z, yaw, k):
    """A six-sided housing that stands up on the dash, with its vent: level blades, a grip on the middle one."""
    M = board((x, y, z), yaw, .16); w, h = .112 * k, .080 * k
    s = block(M, hexagon(w, h, r=.005 * k), [(.012 * k, -.125), (.007 * k, -.060), (.0030 * k, -.0140), (.0014 * k, -.0045), (0, -.0012), (-.0016, 0), (-.0060 * k, .0002)])
    R = K.turned(M, PI / 2); inner = [(b, -a) for a, b in hexagon(w * .74, h * .68, r=.004 * k)]
    K.vent(s, R, inner, [i * .0128 * k for i in q((-1, 0, 1), (-1, 0, 1), (-1.5, -.5, .5, 1.5))], tabs=() if S.LEVEL == 2 else (1,), frame_=('gloss', PIANO), line=SATIN, blade=0x24272d, wide=.0074 * k)
    s.part('leather', HIDE, name='pod')
    if S.LEVEL == 2: box((0, 0, .0010), (.0150 * k, .0090 * k, .0070), 'metal', SATIN, r=.0016, seg=2, M=M, name='tab')
    O = K.grow(np.asarray(K.ccw(hexagon(w, h, r=.005 * k))), -.0052 * k); K.ambient(on(M, np.concatenate([O, O[:1]]), .0004), LIME, r=.00075, slot='glow')


def piano(M, names, w, h, lamps=()):
    """A row of toggle keys: each leans back from a bright lower lip."""
    n = len(names); g = .0024
    for i, k in enumerate(names):
        x = (i - (n - 1) / 2) * (w + g); s = [(-h / 2, .0015), (-h / 2, .0092), (-h / 2 + .0045, .0104), (h / 2 - .003, .0042), (h / 2, .0028), (h / 2, -.002)]
        X = [(-w / 2, .0006), (-w / 2 + .0008, 0), (w / 2 - .0008, 0), (w / 2, .0006)] if S.LEVEL else [(-w / 2, 0), (w / 2, 0)]
        p = grid(np.array([on(M, [(x + a, y, z - d) for y, z in s]) for a, d in X]), 'trim', 0x1b1d22, name='toggle', smooth=30); towards(p, on(M, [(x, 0, .3)])[0])
        for a in (-w / 2, w / 2): towards(Part(on(M, [(x + a, y, z - .0006) for y, z in s]), [tuple(range(len(s)))], 'trim', 0x1b1d22, name='toggle'), on(M, [(x + a * 9, 0, 0)])[0])
        box((x, -h / 2 + .0008, .0056), (w - .0012, .0030, .0064), 'metal', SATIN, r=.0006, seg=1, M=M, name='toggle')
        a = math.atan2(.0062, h - .0075); I = K.tipped(at(M, x, -h / 2 + .0045 + (h - .0075) * .5, .0076), -a)
        K.icon(k, min(w, h) * .50, I) if k in K.ICON else K.legend(k, h * .32, I)
        if S.LEVEL: K.bar(I, 0, -h * .36, w * .30, .0009, GLOW if i in lamps else 0x3a3d45, 'glow' if i in lamps else 'trim')


def body():
    X = [-S.XIN, -.76, -.70, -.62, -.52, -.40, -.2, 0, .2, .40, .52, .62, .70, .76, S.XIN]; s, corner, _ = K.across(section, xs=X, seg=q(1, 2, 4), arc=q(1, 3, 7))
    # the glovebox in the lower pad, and the speaker and the air slits on top
    v = K.Board(board((-.40, T(0) - .150, .50), 0, .10)); K.lid(s, rounded([(-.190, -.052), (.190, -.052), (.205, .024), (-.205, .024)], .012, q(1, 2, 5)), v, 'soft', LOWER)
    for sx in (1, -1): K.demister(s, sx * .665, .585, w=.070, d=.030)
    P, N = s.trace([(-x, T(x) + .002, Z(x) + .024) for x in np.linspace(-.775, .775, 60)], q(14, 60, 170)); K.seam(P, N, rows=2, col=LIME)
    s.part('soft', PAD, name='dash')
    band = lambda a, b, j, k, slot, col, up, name: towards(grid(np.array([[Vector(corner(x, m)) + Vector((0, 0, -up)) for m in (j, k)] for x in np.linspace(a, b, q(12, 26, 60))]), slot, col, name=name, smooth=40), (0, 1.1, -1))
    band(-.785, .785, 8, 9, 'carbon', 0xffffff, .0012, 'inlay')
    for j in (8, 9): sweep([Vector(corner(x, j)) + Vector((0, 0, -.0014)) for x in np.linspace(-.785, .785, q(12, 30, 80))], circle(.0011, q(3, 4, 6)), 'metal', SATIN, up=(0, .3, -1), name='inlay')
    K.ambient([Vector(corner(x, 6)) + Vector((0, -.0035, -.012)) for x in np.linspace(-.780, .780, 60)], GLOW, r=.0014)
    M = board(tuple((Vector(corner(-.345, 8)) + Vector(corner(-.345, 9))) / 2 + Vector((0, 0, -.0016))), 0, -.26); rsname(lambda x: at(M, x, 0, 0), .0190, 'metal', SATIN, .0022, 'RS3', name='badge')
    K.latch(at(board((-.40, T(0) - .150, Z(0) + .009), 0, -.10), .0, .008, .001), 'paddle', w=.056, h=.016, col=DARK, lock=False)
    # keys for the lamps by the driver's door
    B = s.board((.700, T(.7) - .140, .45)); K.keys(at(B, 0, 0, .0006), ['lamp', 'fog', 'rear', 'high'], .021, .019, cols=2, high=.0030, lamps=(0,), lamp=GLOW)


def instruments():
    O = rounded([(-.183, -.082), (-.158, .040), (-.126, .071), (.126, .071), (.158, .040), (.183, -.082)], [0, .007, .009, .009, .007, 0], q(2, 3, 7))
    K.hood(D, O, thick=.013, front=.066, back=.165, slot='leather', col=HIDE, slope=.42, r=.0040, stitch=LIME)
    o = K.grow(np.asarray(K.ccw(O)), .003); K.mask(D, o, [rect(DW - .001, DH - .001, .004, q(1, 2, 5))], t=.0075, slot='gloss', col=PIANO, r=.0012)
    K.ringband(D, [(K.grow(rect(DW - .001, DH - .001, .004, q(1, 2, 5)), .0040), .0078), (K.grow(rect(DW - .001, DH - .001, .004, q(1, 2, 5)), .0026), .0086), (rect(DW - .001, DH - .001, .004, q(1, 2, 5)), .0074)], 'metal', DARK, name='bezel')
    L = np.linspace(-.186, .186, q(4, 9, 21)); r = [on(D, [(x, y, z) for x in L]) for y, z in ((-.078, .0075), (-.083, .0120), (-.092, .0110))]; r += [np.array([(EX - x, .872, .520 + .02 * abs(x) / .18) for x in L]), np.array([(EX - x, .845, .560) for x in L])]
    towards(grid(np.array(r), 'soft', LOWER, name='apron', smooth=40), (EX, .9, -.5)); K.column(0x24272e, ('light', 'wiper'), tip=SATIN, style='modern')


def middle():
    """The slab of black glass, and the stack under it."""
    A = rounded([(-.140, -.060), (-.118, -.084), (.118, -.084), (.140, -.060), (.140, .062), (.122, .082), (-.122, .082), (-.140, .062)], .004, q(1, 2, 5))
    block(C, A, [(.004, -.105), (.004, -.018), (.0030, -.0100), (0, -.0080)]).part('soft', LOWER, name='slab'); K.ringband(C, [(K.grow(A, -.0004), -.010), (K.grow(A, -.0004), .0012), (K.grow(A, -.0016), .0026), (K.grow(A, -.0032), .0022)], 'metal', SATIN, name='slab')
    I = rect(CW, CH, .003, q(1, 2, 5)); K.mask(at(C, 0, 0, -.004), K.grow(A, -.0030), [I], t=.0062, slot='gloss', col=PIANO, r=.0006); plate(K.ccw(K.grow(np.asarray(I), .002)), .0004, 'gloss', 0x050608, at(C, 0, 0, -.0022), name='screen')
    F = at(C, 0, -.196, .0030); T_ = K.stack(F, .272, .248, .218, .15, slot='trim', col=MASK); G = lambda x, y, z=0.0: at(F, x, y + .196, z)
    for sx in (-1, 1): K.bore(T_, G(sx * .066, -.1035), rect(.118, .0190, .003)); K.boxvent(G(sx * .066, -.1035), .118, .0190, 2, 7, frame_=('gloss', PIANO), line=SATIN, wheel=False, r=.003, deep=.030)
    T_.part('trim', MASK, name='stack')
    plate(rect(.246, .0265, .003, y=-.1345), .0022, 'gloss', PIANO, at(F, 0, .196, -.0004), r=.0006, name='climate')
    for sx, a in ((-1, '21.5'), (1, '21.5')): K.rocker(G(sx * .100, -.1345, .0016), .034, .0210, 'plus', 'minus', col=0x1b1d22)
    piano(G(0, -.1690), ['heat', 'defrost', 'fan', 'snow', 'recirc', 'rear'], .0365, .0270, lamps=(3,)); K.keys(G(0, -.2010), ['left', 'hazard', 'RS', 'esc', 'right'], .0400, .0160, high=.0030, lamps=(2,), lamp=GLOW)
    for sx in (-1, 1): sweep(on(F, [(sx * (.1335 - .012 * t), .104 - .213 * t, .0002) for t in np.linspace(0, 1, 6)]), circle(.0010, q(3, 4, 6)), 'metal', SATIN, up=K.up_of(F), name='stack')
    K.ringband(G(0, -.2560), [(rect(.176, .062, .006), .0002), (rect(.172, .058, .006), .0016), (rect(.166, .052, .005), .0004), (rect(.160, .046, .005), -.004)], 'gloss', PIANO, name='tray'); plate(rect(.162, .048, .005), .0004, 'soft', 0x14161a, G(0, -.2560, .0002), name='tray')


def cabin():
    body(); [pod(*p) for p in PODS[:]]; instruments(); middle(); K.facing([GAME['dials']] + GAME['screens'])


# ------------------------------------------------------------------------------------------------ the wheel

def wheel():
    """Flat at the bottom, a green mark at the top, a small six-sided hub, two level arms and a pair of bright bars to the flat foot."""
    RIM.cover([(0, 4.4, 'leather', MARK), (4.4, 48, 'leather', HIDE), (48, 128, 'punched', HIDE), (128, 180, 'leather', HIDE)], stitch=LIME)
    # the level arms: black, with a bright lower edge that runs from hub to rim
    for sg in (-1, 1):
        o = K.ccw([(sg * a, b) for a, b in rounded([(.040, -.022), (.078, -.030), (.128, -.024), (.163, -.014), (.164, .020), (.128, .026), (.078, .030), (.040, .026)], [.001, .02, .02, .002, .002, .02, .02, .001], q(1, 3, 7))]); plate(o, .0120, 'trim', 0x1a1c21, at(Matrix(), 0, 0, -.0120), r=.0030, seg=q(1, 2, 4), name='arm')
    K.arm([(.052, -.031, -.008, .0036), (.080, -.0335, -.002, .0040), (.128, -.0270, .000, .0040), (.166, -.0160, -.001, .0050)], 'metal', SATIN)
    K.arm([(.030, -.036, -.012, .0080), (.034, -.072, -.004, .0070), (.044, -.108, .000, .0070), (.056, -.140, .000, .0095)], 'metal', SATIN, shine=0xc9ced6)
    plate(K.ccw(rounded([(-.026, -.050), (.026, -.050), (.040, -.112), (.046, -.131), (-.046, -.131), (-.040, -.112)], .004, q(1, 2, 4))), .0060, 'gloss', PIANO, at(Matrix(), 0, 0, -.0110), r=.0010, name='foot'); rsname(lambda x: at(Matrix(), x, -.112, -.0050), .0135, 'metal', SATIN, .0016, 'RS', name='badge')
    F = K.hubpad(rounded([(-.070, .004), (-.050, -.044), (.050, -.044), (.070, .004), (.046, .038), (-.046, .038)], .008, q(2, 4, 9)), .020, 0, .0085, .0035, HIDE, stitch=LIME, inset=.0075); diamonds(at(F, 0, -.002, -.0006), .0098, .0016, .0011, 'metal', 0xc3c8d0, name='badge')
    for sg in (-1, 1):
        K.thumbs(at(Matrix(), 0, 0, -.0008), [(.074, .024), (.126, .019), (.133, .001), (.124, -.017), (.076, -.021)], sg, 'cruise' if sg > 0 else 'audio')
        # a six-sided button under each arm: the RS programme on the right, the driving programmes on the left
        M = at(Matrix.Translation((sg * .0800, -.0555, -.0060)), 0, 0); box((-sg * .012, .010, -.006), (.030, .020, .008), 'trim', 0x15161a, r=.002, seg=q(1, 1, 2), M=M, name='button'); h = hexagon(.0330, .0286, k=.5, r=.002); K.ringband(M, [(K.grow(h, .001), -.010), (h, .0040), (K.grow(h, -.0008), .0052), (K.grow(h, -.0028), .0050), (K.grow(h, -.0034), .0036)], 'metal', SATIN, name='button')
        plate(K.ccw(K.grow(np.asarray(h), -.0034)), .0052, 'gloss', MARK if sg > 0 else 0x16181d, at(M, 0, 0, -.0006), r=.0006, name='button'); K.legend('RS', .0090, at(M, 0, 0, .0050), col=0x0c0e08, slot='trim', fat=.02, shear=.2) if sg > 0 else K.icon('engine', .0125, at(M, 0, 0, .0050))


def paddle(sg): K.paddle(sg, h=.104, w=1.12, col=SATIN, down_ink=0xd01822)
