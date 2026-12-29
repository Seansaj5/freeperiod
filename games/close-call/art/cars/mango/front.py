"""The Mango RS's face: two round sealed-beam lamps a side, a big white and a smaller yellow one, in one black slatted band with a thin red line round it;
under the ledge a deep bumper with the moulding that runs round the whole car, a wide mouth with the intercooler behind it, and in each corner a pocket with a
rectangular fog lamp and its indicator. Drawn on the nose laid flat: u along the skin, v height."""
from kit.parts import *

GAME = dict(lens=0xd9e2ea)
PLASTIC, LINE, YELLOW = 0x1b1c20, 0xec2430, 0xffc317
LEAF = [(.02, .30), (.16, .62), (.62, .66), (.40, .36)]                                                    # the maker's sign: a mango with its leaf
FRUIT = [(-.02, .34), (-.30, .32), (-.60, .02), (-.52, -.40), (-.16, -.62), (.28, -.50), (.54, -.12), (.44, .20), (.20, .30)]
STRIP = .462

BAND = [(-.768, .551), (.768, .551), (.762, .735), (-.762, .735)]                                          # the black band (x, y)
POD = [(.386, .551), (.768, .551), (.762, .735), (.386, .735)]
LAMPS = [(.655, .6430, .0790, WARM, .05), (.4740, .6430, .0640, 0xffd23c, .0)]                              # x, height, radius, light, how far it looks outwards
MOUTH = [(-.430, .205), (.430, .205), (.470, .250), (.470, .385), (.440, .405), (-.440, .405), (-.470, .385), (-.470, .250)]
FOG = [(.545, .250), (.832, .250), (.838, .385), (.545, .385)]


def upper(s): return nose(s, .538, .752)
def lower(s): return nose(s, .145, .498)


def sign(M, r, enamel=0x0c0d11, rim=CHROME, ring_=None):
    """The mango in a ring."""
    b = S.LEVEL == 2; turned([(r, -.004), (r, .0008), (r * .985, .0022), (r * .95, .0030), (r * .905, .0028), (r * .875, .0016), (r * .868, .0006)] if b else [(r, -.003), (r * .96, .003), (r * .87, .0008)], 'metal', rim, M, name='badge'); turned([(r * .868, .0008), (0, .0012)], 'gloss', enamel, M, name='badge')
    if ring_ is not None and S.LEVEL: turned([(r * .866, .0010), (r * .855, .0015), (r * .790, .0015), (r * .780, .0010)], 'gloss', ring_, M, name='badge')
    k = r * .80
    for o, col in ((FRUIT, YELLOW), (LEAF, 0x3f9a3a)): q = ccw(spline(ccw([((x + .02) * k, (y - .04) * k) for x, y in o]), S.pick(1, 3, 7), True)); plate(q, .0018 if b else .0012, 'gloss', col, shift(M, 0, 0, .0009), r=.0007 if b else 0, seg=2, name='badge')


def lamps(s):
    T = upper(s); rolledcut(s, T, Shape(T.xy(BAND), .034)); pod = Shape(T.xy(POD), [.004, .030, .030, .004])
    us = [(T.u(x), v, r, seat(s, T, T.u(x), v, r, .014, aim=(a, 0, 1))) for x, v, r, _, a in LAMPS]
    mask(T, pod, -.034, us, 'gloss', 0x101114, inset=.001, sunk=-.014, face=-.008, follow=.55, name='lamp housing')
    for (u, v, r, M), (_, _, _, col, _) in zip(us, LAMPS): sealed(M, r, col, ring=False)


SLATS = [.5700 + i * .0244 for i in range(7)]


def band(s):
    """The slats in the middle, the frame of the band, the red line, the badges."""
    T = upper(s); B = Shape(T.xy(BAND), .034); b = S.LEVEL == 2
    h = rolled(T, B, (.005, .006, .005), sink=.008, throat=.014, taper=.002, rim=.0040, slot='paint'); duct(T, h, -.050, -.110, .006)
    f = B.ring(.0125); fr = Shape(f, smooth=True)
    surround(T, B, [(.0085, -.030), (.0085, -.0030), (.0095, -.0012), (.0165, -.0012), (.0175, -.0030), (.0175, -.030)] if b else [(.0085, -.022), (.0090, -.0014), (.0170, -.0014), (.0175, -.030)], 'gloss', 0x0d0e11, name='grille frame')
    surround(T, B, [(.0098, -.0016), (.0100, .0006), (.0108, .0015), (.0152, .0015), (.0160, .0006), (.0162, -.0016)] if b else [(.0096, -.002), (.0102, .0014), (.0158, .0014), (.0164, -.002)], 'gloss', LINE, name='red line')
    q = Shape(T.xy([(-.388, .5650), (.388, .5650), (.388, .7210), (-.388, .7210)]), .002); slats(T, q, SLATS, .0085, .030, -.0100, BLADE, lean=.010, col=0x0c0d10)
    if S.LEVEL == 2: core(Matrix.Translation((0, .6430, float(T.at(.30, .643, 0)[2]) - .075)), .740, .150, col=0x6d727b, bars=0x5a5e66, finslot='trim')   # the radiator behind the slats
    if S.LEVEL:
        for x in (-.196, .196): u = float(T.u(x)); ribbon(T, [(u, .562), (u, .724)], bar(.0050, .018, .001, -.040), 'gloss', 0x101215, name='slats')
    for sg in (-1, 1): u = float(T.u(.387)) * sg; ribbon(T, [(u, .562), (u, .724)], bar(.0060, .026, .001, -.040), 'gloss', 0x101215, name='slats')
    sign(T.frame(0, .6430, .0020), .0400, rim=CHROME, ring_=LINE); turned([(.036, -.030), (.036, .002)], 'gloss', 0x101215, T.frame(0, .643, 0), name='badge')
    wordmark(T, -float(T.u(.292)), .6185, 'RS', .0560, .0060, 'gloss', LINE, -.0080, shear=.18, bold=.03)


def moulding(s, T, sg=1):
    """The black strip with its red line, from the middle round the corner to the wheel arch (left half)."""
    z = S.AXF + math.sqrt(S.ARCH ** 2 - (STRIP - S.WR) ** 2) + .020; U = np.linspace(0, float(T.uz(z)), S.pick(26, 30, 90)); h = .024
    k = np.clip((U[-1] - U) / .02, .4, 1)
    loft(T, U, [(STRIP - h, -.002), (STRIP - h, .0065 * k), (STRIP - h + .004, .0115 * k), (STRIP - .0062, .0130 * k), (STRIP - .0060, .0095 * k), (STRIP + .0060, .0095 * k), (STRIP + .0062, .0130 * k), (STRIP + h - .004, .0115 * k), (STRIP + h, .0065 * k), (STRIP + h, -.002)] if S.LEVEL else [(STRIP - h, .0045), (STRIP - h + .003, .0125), (STRIP + h - .003, .0125), (STRIP + h, .0045)], 'trim', PLASTIC, name='moulding', smooth=30)   # (light: 4 mm off the skin, else the pipeline drops the skin behind it and frays the hole's edge)
    loft(T, U, [(STRIP - .0046, .0085 * k), (STRIP - .0030, .0118 * k), (STRIP + .0030, .0118 * k), (STRIP + .0046, .0085 * k)] if S.LEVEL else [(STRIP - .005, .0134), (STRIP + .005, .0134)], 'gloss', LINE, name='red line', smooth=40)


def bumper(s):
    T = lower(s); rolledcut(s, T, Shape(T.xy(MOUTH), [.03, .03, .025, .02, .02, .02, .02, .025])); moulding(s, T)
    # the pocket with fog lamp and indicator
    F = Shape(T.xy(FOG), [.014, .030, .030, .014]); rolledcut(s, T, F); h = rolled(T, F, (.007, .008, .009), sink=.012, throat=.020, rim=.004); panel(T, h.ring(-.001), -.040, 'trim', 0x0d0e11, true=False, name='fog housing')
    x = .632; M = seat(s, T, T.u(x), .3175, .060, .010, aim=(.03, 0, 1)); rectlamp(M, .0660, .0480, col=0xfff0c8, r=.010, rimcol=0x2a2c31, rim='gloss')
    a = Shape([(float(T.u(.716)), .2700), (float(T.u(.818)), .2700), (float(T.u(.822)), .3650), (float(T.u(.716)), .3650)], [.004, .018, .018, .004]); lightblock(T, a, -.030, .016, 'ribs', slot='gloss', col=AMBER, dim=0x8a4406, size=.0075, name='indicator')
    lip(s, T)


def lip(s, T, y=.186):
    """The lip: a blade of moulded plastic that follows the bumper's foot in plan, a little thinner round the corner, and ends square just before the wheel."""
    z = S.AXF + math.sqrt(S.ARCH ** 2 - (S.WR - .15) ** 2) + .010; U = np.linspace(0, float(T.uz(z)) + .02, 400); P = T.at(U, np.full(len(U), y), np.zeros(len(U))); P = P[P[:, 2] > z]; P = P[np.round(np.linspace(0, len(P) - 1, S.pick(18, 34, 100))).astype(int)]
    P[:, 1] = 0; e = np.gradient(P, axis=0); e /= np.linalg.norm(e, axis=1)[:, None]; N = np.stack([-e[:, 2], e[:, 0] * 0, e[:, 0]], 1); N *= np.sign(N[0, 2]); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); k = 1 - .55 * ease((d - .70) / (d[-1] - .70))
    prof = [(-.090, .1240), (-.030, .1170), (.0280, .1165), (.0350, .1185), (.0365, .1225), (.0360, .1290), (.0320, .1335), (.0200, .1440), (.0110, .1600), (.0075, .1760), (.0055, .1880), (-.0060, .1915)]; prof = prof if S.LEVEL == 2 else prof[:2] + prof[2::2] + prof[-1:]
    G = np.array([[p + n * (a * (q if a > 0 else 1)) + (0, h, 0) for a, h in prof] for p, n, q in zip(P, N, k)]); g = grid(G, 'trim', 0x24262b, name='lip', smooth=40); turn_out(g, (.2, .20, 1.45)); c = G[-1]; turn_out(Part(c, [tuple(range(len(c)))], 'trim', 0x24262b, name='lip'), c.mean(0) + (0, 0, .2))


def mouth(s):
    T = lower(s); h = rolled(T, Shape(T.xy(MOUTH), [.03, .03, .025, .02, .02, .02, .02, .025]), (.010, .012, .014), sink=.016, throat=.030, rim=.005)
    slats(T, h, (.2580, .3040, .3500), .0100, .026, -.0250, BLADE, lean=.006, col=0x15171b); honey(T, h, .030, .022, -.0560, .008, .0014, 'diamond', name='mouth mesh') if S.LEVEL else None
    M = Matrix.Translation((0, .3030, float(T.at(.40, .30, 0)[2]) - .090)); intercooler(M, .72, .150, .055, .060, words='', pipe=.026, exit='side', fins=0x8d939c, finslot='trim'); duct(T, h, -.085, -.260, .010)
    if S.LEVEL: towstrap(spin(T.frame(.330, .2180, -.0200), rx=.10), .070, .030)


def hoodslots(s):
    """Two black louvred vents over the engine, and the washers (left half)."""
    T = hood(s, .92, 1.86, .62); L = Shape([(.095, 1.330), (.365, 1.330), (.350, 1.480), (.095, 1.480)], .014)
    louvres(s, T, L, 6, rise=.0050, deep=.026, thick=.0055, lean=-.016, slot='trim', col=0x33363c, frame_=dict(w=.009, h=.0030, slot='trim', col=0x17181c), dark=-.034, mesh=S.LEVEL == 2)
    if S.LEVEL: washer(spin(T.frame(.240, 1.030, 0), rz=PI))


def build(s, c):
    lamps(s); bumper(s); hoodslots(s)


def middle(s, c):
    band(s); mouth(s)
