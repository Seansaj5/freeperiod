"""The Atlas XR's face: an upright T. Across the top one black band from corner to corner with block-shaped lamps at its ends, four square LED cubes in each under a
line of light that turns down at the outer edge; in the middle the T's stem, a tall grille of seven thick bars with the maker's sign, two peaks. Below, corner
pockets whose bars carry on the lines of the grille, then the cladding with a wide mouth, amber tow hooks and a skid plate of satin metal.
Drawn on the nose laid flat: u along the skin from the middle to the car's left, v height."""
from kit.parts import *

GAME = dict(lens=0x4a535e)
CLAD, BLACK_, SATIN, DARKMETAL, HOOK = 0x3b3e45, 0x0b0c0f, 0x8b919a, 0x4b4f57, 0xffa21f
PEAKS = [(-.5, -.34), (-.06, .40), (.10, .14), (.18, .26), (.5, -.34), (.28, -.34), (.16, -.06), (.08, -.17), (-.05, .06), (-.28, -.34)]       # the maker's sign (as on the wheels)

GRILLE = Shape([(-.418, .478), (.418, .478), (.492, .790), (.492, .926), (-.492, .926), (-.492, .790)], [.026, .026, .020, .010, .010, .020])
LAMP = Shape([(.516, .790), (1.150, .790), (1.170, .860), (1.150, .926), (.516, .926)], [.010, .024, .030, .016, .010])
POCKET = Shape([(.545, .506), (.950, .506), (1.020, .566), (1.008, .694), (.600, .694)], [.016, .030, .030, .020, .020])
MOUTH = Shape([(-.500, .352), (.500, .352), (.540, .424), (-.540, .424)], .014)
BARS = [.514 + i * .0605 for i in range(7)]                                                                       # heights of the grille's bars


def face(s): return nose(s, .24, .965)


def sign(M, w, col=SATIN, slot='metal', h=.0055, name='badge'):
    """Two peaks, w wide, standing on M."""
    q = ccw([(x * w, y * w) for x, y in PEAKS]); plate(rounded(q, w * .016, S.pick(1, 2, 4)), h, slot, col, M, r=S.pick(0, .0008, .0014), seg=S.pick(1, 1, 3), name=name)


def lamps(s):
    """Four cubes in a row, each a square LED module in a deep dark frame; over them a line of light that turns down round the outer end; amber windows in the corner."""
    T = face(s); lampbox(s, T, LAMP, deep=.074, wall=0x101216, cover=0x59636f, floor=0x0a0b0e); b = S.LEVEL == 2; mid = .846
    US = [.5760, .6860, .7980, .9120]; a = .0405
    for i, u in enumerate(US):
        M = seat(s, T, u, mid, a, .013, aim=(.05 + .10 * i / 3, 0, 1)); F = rrect(a + .0085, a + .0085, .008); G = rrect(a + .0010, a + .0010, .005)
        stack([(F, -.050), (F, -.0060), (F * .985, -.0035), (G * 1.03, -.0035), (G, -.0060), (G, -.030)] if S.LEVEL else [(F, -.040), (F, -.004), (G, -.004), (G, -.020)], 'gloss', 0x16181d, M, name='lamp housing')
        ledmodule(shift(M, 0, 0, -.0075), a, a, 2, 2, col=ICE, frame_=0x1b1e24, cup=0xaeb6c2, fins=False)
        if b:
            for sx in (-1, 1): box((sx * (a + .0135), 0, -.018), (.0016, a * 1.7, .020), 'metal', 0x565b64, r=0, M=M, name='lamp housing')
    top = LAMP.ring(.0140); hi = .9128; lightline(T, [(.5360, hi), (.80, hi), (1.02, hi), (1.110, hi), (1.1400, .8990), (1.1510, .8650), (1.1400, .8080)], w=.0095, d=-.0230, h=.0090, col=ICE, edge=EDGE)
    ledge(T, [(.532, .7985), (.80, .7985), (1.000, .7985)], .0090, -.058, .030, 0x1d2026, steps=3)
    for j in range(S.pick(1, 3, 3)): indicator(T, [(1.0120, .8240 + .0220 * j), (1.1080, .8240 + .0220 * j)], w=.0130, d=-.0330, h=.0040, pitch=.0165)
    if S.LEVEL: panel(T, Shape([(.990, .806), (1.122, .806), (1.128, .896), (.990, .896)], .008), -.0370, 'gloss', 0x15171c, true=False, name='lamp housing')
    if b:
        for u in (.631, .742, .855): screw(T.frame(u, .8060, -.0560), .0026, 0x7d838d)
        T.bend(word('ATLAS MATRIX', .0068, .0005, 'metal', 0xa9b1bc, None, space=1.4, name='letters'), .631, .9000, -.0560)


def visor(s):
    """The gloss-black band that ties lamps and grille together: a frame round both, and the bar between them."""
    T = face(s); w, h = .0060, .0034
    prof = [(-w, -.003), (-w, h * .6), (-w * .6, h), (w * .6, h), (w, h * .6), (w, -.003)] if S.LEVEL else [(-w, -.003), (-w * .7, h), (w * .7, h), (w, -.003)]
    ribbon(T, [(.5040, .7860), (.5040, .9320)], [(x * 1.95, d) for x, d in prof], 'gloss', BLACK_, name='grille frame')
    U = np.linspace(.500, 1.140, S.pick(12, 30, 80)); ribbon(T, [(u, .9315) for u in U] + [(1.1620, .9240), (1.1760, .9020), (1.1800, .860), (1.1740, .810), (1.1620, .7920), (1.1400, .7850)] + [(u, .7850) for u in U[::-1]], prof, 'gloss', BLACK_, name='grille frame')


def pocket(s):
    """The corner pocket: the skin rolls in, two bars go on at the height of the grille's, and between them, at the outer
    end, sit two flat fog lamps."""
    T = face(s); rolledcut(s, T, POCKET); h = rolled(T, POCKET, roll=(.009, .010, .013), sink=.014, throat=.030, taper=.004, rim=.0045, deep=.045)
    duct(T, h, -.062, -.160, .010)
    if S.LEVEL: c = S.pick(2, 2.4, 1) * .0220; honey(T, h, c, c, -.0500, .010, .0015, 'hexup', 0x0b0c0e, name='mouth mesh')
    slats(T, h, (BARS[1] - .002, BARS[2] + .001), .0200, .0420, -.0160, BLADE, lean=.004, col=BLACK_, name='pocket bars')
    for u, k in ((.8800, 0), (.9430, 1)): M = seat(s, T, u, (BARS[1] + BARS[2]) / 2 + .0005, .016, .018 + .002 * k, aim=(.10 + .15 * k, 0, 1)); ledmodule(M, .0300, .0165, 2, 1, col=WARM, fins=False)


def grille(s):
    T = face(s); h = rolled(T, GRILLE, (.0065, .0075, .0090), sink=.012, throat=.022, taper=.003, slot='gloss', col=BLACK_, rim=.0050, rimslot='gloss', rimcol=0x08090b, deep=.050); b = S.LEVEL == 2
    surround(T, GRILLE, [(-.0110, -.0020), (-.0108, .0034), (-.0090, .0052), (-.0020, .0052), (.0004, .0032), (.0010, -.0030)] if S.LEVEL else [(-.0110, -.002), (-.0090, .0050), (.0004, .0030), (.001, -.003)], 'metal', DARKMETAL, name='grille frame')
    # seven thick bars: gloss black wedges, each with a thin satin blade along its front edge
    slats(T, h, BARS, .0310, .0520, -.0070, [(-.42, 0), (-.50, -.06), (-.50, -.22), (-.24, -.92), (-.12, -1), (.12, -1), (.24, -.92), (.50, -.22), (.50, -.06), (.42, 0)], lean=0, col=0x101215, name='slats')
    L = h.fine()
    for v in BARS:
        for a, c in spans(L, (0, v), (1, 0)): U = np.linspace(a - .001, c + .001, S.pick(5, 17, 60)); ribbon(T, [(u, v) for u in U], [(-.0050, -.0085), (-.0050, -.0052), (-.0032, -.0040), (.0032, -.0040), (.0050, -.0052), (.0050, -.0085)] if S.LEVEL else [(-.005, -.008), (-.004, -.0042), (.004, -.0042), (.005, -.008)], 'metal', SATIN, name='slats')
    if S.LEVEL: honey(T, h, S.pick(.06, .050, .0240), S.pick(.05, .044, .0210), -.0660, .010, S.pick(.002, .0024, .0016), 'hex', 0x0a0b0d, name='grille mesh')
    duct(T, h, S.pick(-.030, -.080, -.080), -.180, .010)                              # (the smallest version's throat is shallower: starting at 8 cm left a slit one sees the road through)
    if b: core(Matrix.Translation((0, .700, 2.330)), .82, .36)
    # the sign on its own dark shield, let into the bars
    c = BARS[4]; Q = Shape([(-.108, c - .058), (.108, c - .058), (.128, c), (.108, c + .058), (-.108, c + .058), (-.128, c)], .010); slab(T, Q, -.040, -.0010, 'gloss', 0x0c0d10, r=.0022, name='badge')
    surround(T, Q, [(.0030, -.0030), (.0034, .0006), (.0052, .0010), (.0066, -.0006)], 'metal', DARKMETAL, name='badge') if S.LEVEL else None
    sign(T.frame(0, c - .004, -.0010), .1500, 0xb4bac3, h=.0070)
    wordmark(T, -float(T.u(.3360)), BARS[1] + .0300, 'XR', .0440, .0060, 'metal', HOOK, -.0060, bold=.03, space=1.05) if S.LEVEL else None


def mouth(s):
    """The low mouth in the cladding, with its frame; the skid plate below, and the tow hooks either side."""
    T = face(s); h = MOUTH.ring(.0060); hs = Shape(h, smooth=True)
    surround(T, MOUTH, [(-.0100, .0060), (-.0090, .0120), (-.0040, .0140), (.0010, .0120), (.0055, .0020), (.0060, -.040)] if S.LEVEL else [(-.010, .006), (-.006, .0135), (.0055, .002), (.006, -.040)], 'trim', CLAD, name='mouth frame')
    slats(T, hs, (.3880,), .0130, .034, -.0060, BLADE, lean=.004, slot='trim', col=0x191b20, name='mouth bars'); honey(T, hs, S.pick(.04, .0400, .0300), S.pick(.032, .0320, .0240), -.0420, .010, .0016, 'hexup', 0x0b0c0e, name='mouth mesh') if S.LEVEL else None
    duct(T, hs, -.056, -.160, .010); M = T.frame(0, .3880, -.0020); plate(rrect(.066, .0260, .006), .0070, 'gloss', 0x090a0c, M, r=.0015 if S.LEVEL else 0, seg=2, name='radar')
    skid(T, .400, (.2420, .3330))


def skid(T, half, v, slot='metal', col=SATIN, slots=5):
    """A plate of satin metal under the bumper: it stands off the cladding, turns under the car, and has upright slots let in."""
    v0, v1 = v; U = np.linspace(-half, half, S.pick(9, 25, 81)); k = np.clip((half - np.abs(U)) / .055, 0, 1); lo = v0 + (1 - k) * .030
    rows = [(lo + .000, -.030), (lo + .001, .0040), (lo + .006, .0125), (lo + .020, .0165), (v1 - .014, .0165), (v1 - .004, .0135), (np.full(len(U), v1), .0050), (np.full(len(U), v1), -.010)]; loft(T, U, rows if S.LEVEL else rows[1:7:2] + rows[-1:], slot, col, name='skid plate', smooth=40)
    for sg in (-1, 1): V = np.array([T.at(sg * half, float(np.broadcast_to(a, len(U))[0]), d) for a, d in rows]); turn_out(Part(V, [tuple(range(len(V)))], slot, col, name='skid plate'), tuple(np.array(V).mean(0) - np.array((sg * .1, 0, 0))))
    if S.LEVEL:
        for x in np.linspace(-half * .66, half * .66, slots): slab(T, Shape([(x - .034, v0 + .042), (x + .034, v0 + .042), (x + .028, v1 - .022), (x - .028, v1 - .022)], .006), .0120, .0171, 'trim', 0x121317, r=.0006, name='skid plate')
        for x in (-half * .90, half * .90): hexbolt(T.frame(x, v1 - .030, .0165), .0085, .005, 0x5a5f68)


def hook(T, u, v, col=HOOK):
    """A forged tow hook standing out of a dark socket."""
    slab(T, Shape([(u - .036, v - .034), (u + .036, v - .034), (u + .036, v + .034), (u - .036, v + .034)], .010), -.002, .0105, 'trim', 0x101114, r=.002, name='tow hook'); M = T.frame(u, v, .006)
    P_ = [(0, -.022, -.01), (0, -.022, .020), (0, -.018, .040), (0, -.004, .052), (0, .012, .046), (0, .020, .030), (0, .020, .016)]; tube([(M @ Vector(p))[:] for p in spline(P_, S.pick(2, 4, 8))], .0085, 'gloss', col, n=S.pick(6, 12, 24), name='tow hook')


def build(s, c):
    T = face(s); g = T.at(.7450, .8460, 0); GAME['headglow'] = [[float(g[0]), float(g[1]), float(g[2]) + .030]]; rolledcut(s, T, GRILLE); lamps(s); visor(s); pocket(s); opening(s, T, across(MOUTH.ring(.004)), depth=.02, slot='trim', col=INK, roll=.002); hook(T, .6300, .3750)
    if S.LEVEL: [sensor(s, T, u, v, .0100) for u, v in ((.545, .742), (1.060, .742))]


def middle(s, c):
    grille(s); mouth(s)
