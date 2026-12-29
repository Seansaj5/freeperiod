"""The Zuffen GT3 RS's face: upright oval lamps with four points of light, a lid of bare carbon with two big nostrils, one wide dark mouth over a thin lip.
Shapes are drawn on the nose laid flat (u along the skin, v height) or on the lid seen from above."""
from kit.parts import *
from kit.parts import lid as groove
from kit.body import SV, TV, FV, dense, lighten
from kit import body as B

GAME = dict(lens=0x525a66)
SATIN, CARB = 0x3f3d3b, 0xffffff
LOOK, UP = (0, -.25, -.968), (0, .968, -.25)                    # the headlamps' own drawing board: seen from the front, a little from above
LAMP = dict(u=.662, v=.2880, a=.1140, b=.1380)
NOSTRIL = Shape([(.096, 1.724), (.318, 1.722), (.356, 1.690), (.404, 1.482), (.394, 1.464), (.226, 1.464), (.216, 1.410), (.120, 1.390)], [.012, .05, .05, .012, .012, .012, .012, .010])
FIELD = [(.128, 1.376), (.212, 1.396), (.236, 1.450), (.420, 1.452), (.575, .845), (.135, .845)]     # the lid's painted fields behind the nostrils


def face(s): return nose(s, .130, .560)
def lid_board(s): return hood(s, .80, 2.10, .72)


# ---------------------------------------------------------------- headlamps

def lamps(s):
    """An oval as seen from the front. Inside: a dark bowl, four wedges of light that point at a barrel in the middle, a dotted silver field at the foot."""
    T = Cast(s, LOOK, (1, 0, 0), UP, .50, .86, .10, .48, straight=False); u, v, a, b = (LAMP[k] for k in 'uvab'); n = S.pick(24, 44, 96); O = Shape([(u + a * math.cos(t), v + b * (.88 if math.sin(t) > 0 else 1) * math.sin(t)) for t in np.linspace(0, TAU, n, endpoint=False)], smooth=True)
    lampbox(s, T, O, deep=.050, wall=0x1d2026, floor=0x0b0c0f, cover=0x9aa6b4, band=.0135, rib=False)
    panel(T, O.ring(.0230), -.0440, 'metal', 0x4a505b, step=S.pick(.08, .03, .012), true=False, name='lamp housing')
    c = v + .010
    for su in (-1, 1):
        for sv, w in ((1, [(.021, .019), (.058, .030), (.078, .048), (.066, .070), (.042, .072)]), (-1, [(.024, -.013), (.062, -.011), (.084, -.022), (.078, -.045), (.050, -.049)])):
            p = Shape([(u + su * x, c + y) for x, y in w], .005); slab(T, Shape(shrink(p.P, -.0045), .0095), -.0445, -.0225, 'metal', 0x8d95a1, r=.0030, name='lamp housing'); lightblock(T, p, -.0230, .0050, 'plain', 'head', ICE, dim=0xc3cfde)
    M = seat(s, T, u, c, .030, .030, aim=(.10, .02, 1)); projector(M, .0270, deep=.040, halo=None, ratio=.74, bezel=0x15171b, cone=0x2a2e36, fins=False)
    if S.LEVEL:
        for sg in (1, -1): ribbon(T, [(u - .040, c + sg * .042 - .004), (u + .040, c + sg * .042 - .004)], bar(.0050, .0100, .002, -.0420), 'metal', 0x747c88, name='lamp housing')
        rows = S.pick(2, 4, 7)
        for i in range(rows):  # the dotted field
            y = v - .070 - i * .046 / rows; w = (a - .026) * math.sqrt(max(.02, 1 - ((y - v) / (b - .022)) ** 2)) * .94; lightline(T, [(u - w, y), (u + w, y)], w=.0040, d=-.0400, h=.0030, style='cells', pitch=.0086, gap=.35, col=0xcfd9e6, channel=None)


# ---------------------------------------------------------------- the lid

def lid(s):
    """Bare carbon from edge to edge but for two painted fields; the nostrils with their mesh, scoops and the guide blades that throw the air outwards."""
    T = lid_board(s); rolledcut(s, T, NOSTRIL); h = rolled(T, NOSTRIL, roll=(.004,) * 3, sink=.004, throat=.020, taper=.001, slot='trim', col=SATIN, rim=.003, deep=.020, name='nostril edge')
    duct(T, h, -.050, -.120, .010)
    if S.LEVEL: honey(T, h, .0150 * S.pick(1, 1.4, .72), .0110 * S.pick(1, 1.4, .72), -.036, .010, S.pick(.0011, .0011, .0008), 'hexup', 0x1d1f23, name='mesh')
    k = S.pick(1, 3, 6); on = lambda q: q.y > .45; net = s.net
    lighten(s.patch(s.cut(dense(rounded(FIELD, [.03, .012, .012, .02, .008, .008], k), .03, True), TV, where=on, facing=.05), 'paint', CARB, .0, name='lid field'), S.pick(.4, .6, 1))
    edge = [net.at(i, 2.0) for i in np.linspace(net.cowl + .03, 1.52, 40)]; o = [(p.x - .0065, p.z) for p in edge]; f = [net.at(1.5, j) for j in np.linspace(1.93, 0, 12)]; o += [(p.x, p.z - .0065) for p in f] + [(-.04, f[-1].z - .0065), (-.04, net.at(net.cowl, 0).z + .02)]
    lighten(s.patch(s.cut(dense(o, .03, True), TV, where=on, facing=.05), 'carbon', CARB, .0, name='lid'), S.pick(.4, .6, 1))
    # the guide: a wedge along the inner side, low in front, 6 cm high behind, with a second, lower step beside it; a scoop across the front edge
    def wedge(x, z, h, name='nostril'):
        U = np.linspace(0, 1, S.pick(3, 7, 20)); G = []
        for t in U:
            zz = z[0] + (z[1] - z[0]) * t; a, b = x[0][0] + (x[0][1] - x[0][0]) * t, x[1][0] + (x[1][1] - x[1][0]) * t; q = h * (t ** 1.25); r = min(.006, (b - a) * .2)
            G.append([T.at(p, zz, d) for p, d in ((a, -.030), (a, q - r + .001), (a + r * .3, q - r * .3 + .001), (a + r, q + .001), (b - r, q + .001), (b - r * .3, q - r * .3 + .001), (b, q - r + .001), (b, -.045))])
        G = np.array(G); m = G.reshape(-1, 3).mean(0) - np.array([0, .05, 0]); B.turned(grid(G, 'trim', SATIN, name=name, smooth=40), lambda p: p - m); e = Part([p for p in G[-1]], [tuple(range(8))], 'trim', 0x101113, name=name); B.turned(e, (0, 0, -1))
    wedge(((.088, .112), (.168, .172)), (1.728, 1.368), .064); wedge(((.166, .170), (.205, .212)), (1.660, 1.392), .044); wedge(((.200, .210), (.230, .238)), (1.600, 1.425), .024)
    U = np.linspace(.166, .360, S.pick(4, 9, 26)); bump = np.sin(np.linspace(.18, 1, len(U)) * PI) ** .6; z0 = 1.726 - .026 * np.clip((U - .29) / .07, 0, 1) ** 2
    loft(T, U, [(z0 - .085, -.050), (z0 - .066, -.012), (z0 - .052, .010 * bump), (z0 - .034, .0165 * bump), (z0 - .012, .0105 * bump), (z0 + .004, .0008)], 'trim', SATIN, name='nostril')


def badge(s):
    """A plain shield with a Z."""
    T = lid_board(s); M = T.frame(0, 1.935, .0004); k = S.pick(2, 4, 10); o = lambda q: ccw(np.array(rounded([(-.0235 * q, .026 * q), (.0235 * q, .026 * q), (.0235 * q, -.004 * q), (0, -.031 * q), (-.0235 * q, -.004 * q)], [.004, .004, .016, .003, .016], k)))
    M = spin(M, rz=PI) if (M.to_3x3() @ Vector((0, 1, 0))).z > 0 else M
    plate(o(1.0), .0030, 'metal', 0xb9bec6, M, r=S.pick(0, .0006, .0010), seg=1, name='badge'); plate(o(.88), .0034, 'gloss', 0x9d1019, M, name='badge')
    word('Z', .040, .0014, 'metal', 0xe8ebef, shift(M, 0, -.0125, .0034), bold=.05, name='badge')


# ---------------------------------------------------------------- the mouth

def grille_shape(T): return Shape(T.xy([(-.430, .418), (0, .432), (.430, .418), (.468, .352), (.446, .276), (0, .262), (-.446, .276), (-.468, .352)]), [.04, .8, .04, .04, .04, .8, .04, .04])


def mouth(s):
    """One dark frame from corner to corner: hollowed towards both ends, where the air for the wheels goes, round the radiator's opening in the middle."""
    T = face(s); rolledcut(s, T, grille_shape(T)); F = Shape(T.xy([(-.02, .4540), (.246, .4560), (.440, .4740), (.655, .4960), (.726, .265), (.768, .1335), (-.02, .1335)]), [0, .3, .25, .022, .3, .004, 0])
    p = opening(s, T, F, depth=.012, slot='trim', col=INK, roll=.0030, name='mouth edge'); q = s.patch(p, 'trim', SATIN, -.0030, name='mouth'); lighten(q, S.pick(.4, .7, 1))
    x, y = np.abs(q.V[:, 0]), q.V[:, 1]; k = np.exp(-((x - .575) / .085) ** 2) * ease((y - .185) / .07) * ease((.465 - y) / .05); q.V = q.V - np.stack([.10 * k, 0 * k, .046 * k], 1); q.N = None; q.smooth = 60
    L = Shape(T.xy([(.468, .4835), (.640, .4985), (.655, .4790), (.476, .4640)]), [.004, .007, .007, .004]); slab(T, L, -.030, .0010, 'gloss', JET, r=.0015, name='day light')
    a, b = [(float(T.u(x)), y) for x, y in ((.490, .4775), (.640, .4895))]; lightline(T, [a, b], w=.0085, d=.0008, h=.0024, wide=.010)


def grille(s):
    T = face(s); h = rolled(T, grille_shape(T), roll=(.012, .018, .016), sink=.020, throat=.045, taper=.004, slot='trim', col=SATIN, rim=.004, deep=.030, name='grille edge')
    if S.LEVEL: honey(T, h, .0185 * S.pick(1, 1.25, .72), .0125 * S.pick(1, 1.25, .72), -.050, .010, S.pick(.0012, .0012, .0009), 'hexup', 0x1c1e22)
    if S.LEVEL: core(Matrix.Translation((0, .347, float(T.at(T.u(0), .347, 0)[2]) - .140)), .850, .150, tube=.0088, pleat=.0030, col=0x565b64, bars=0x42464e, finslot='trim')   # the one big radiator in the middle
    duct(T, h, -.076, -.190, .010); slats(T, h, (-.155, .155), .0040, .020, -.0460, FLAT, axis='v', col=0x8d939c, slot='metal')


def lip(s):
    """A thin black blade under it all, its ends turned up."""
    T = face(s); splitter(s, T, .1340, out=.030, corner=.030, rise=.016, back=.150, at=.150, thick=.0120, slot='trim', col=SATIN, rim=0x101113)


def small(s):
    T = face(s); lid_ = Shape([(-T.u(.262) - .024 * math.cos(t), .505 + .024 * math.sin(t)) for t in np.linspace(0, TAU, S.pick(12, 24, 60), endpoint=False)], smooth=True)
    if S.LEVEL: groove(T, lid_, dimple=False)   # the towing eye's cover


def build(s, c):
    lamps(s); lid(s); mouth(s); lip(s)


def middle(s, c):
    from cars.gt3rs import aero
    grille(s); badge(s); small(s); aero.lettering(s)
