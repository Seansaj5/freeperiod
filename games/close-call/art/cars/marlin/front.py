"""The Marlin S6's face: twin round projectors in slanted dark lamps, a slim upper slot, a big lower mouth with the intercooler behind coarse mesh,
brake ducts, a kicked-out chin over a thin carbon splitter, and the louvres in the hood. Shapes are drawn on the nose laid flat: u along the skin, v height."""
from kit.parts import *

GAME = dict(lens=0x1c2228)   # smoked covers over dark lamps

LAMP = Shape([(.335, .562), (.985, .496), (1.045, .640), (.372, .606)], [.010, .034, .022, .012])
SLOT = Shape([(-.286, .566), (.286, .566), (.306, .601), (-.306, .601)], .009)
# one bumper: the big mouth narrows towards its round ends, the corner ducts open again from the same height, with a painted pillar between them
MOUTH = Shape([(-.470, .2140), (0, .2080), (.470, .2140), (.600, .2560), (.584, .3700), (.440, .4120), (0, .4200), (-.440, .4120), (-.584, .3700), (-.600, .2560)], [.09, .5, .09, .038, .050, .10, .5, .10, .050, .038])
DUCT = Shape([(.668, .2540), (.920, .2080), (.964, .2700), (.916, .4120), (.656, .3740)], [.034, .038, .070, .044, .036])
UNITS = [(.866, .5715, .0465), (.7225, .5745, .0365)]                          # the projectors: u, v, radius
VENT = Shape([(.165, 1.120), (.420, 1.080), (.445, 1.480), (.200, 1.530)], .016)


def face(s): return nose(s, .115, .66)


def lamps(s):
    T = face(s); lampbox(s, T, LAMP, deep=.080, wall=0x101216, cover=0x39424c); b = S.LEVEL == 2
    ms = [(u, v, r, seat(s, T, u, v, r, .020, aim=(.16, .0, 1))) for u, v, r in UNITS]
    mask(T, LAMP, -.0265, ms, col=0x14161b, inset=.0125, sunk=-.009, follow=.9, name='lamp housing')
    for u, v, r, M in ms: projector(M, r, deep=.052, halo='ring', bezel=0x0e0f13, cone=0x1b1e25, fins=False)
    # the running light: a blade along the lower edge that hooks up at the outer end
    lightline(T, [(.392, .5735), (.955, .5170)], w=.0062, d=-.0150, h=.0042, wide=.0060, taper=[.45, .85, 1, 1, 1]); lightline(T, [(.9775, .5285), (.9985, .5900)], w=.0062, d=-.0150, h=.0042, wide=.0060, taper=[1, 1, .8])
    # the inner end: a stepped ledge, and the indicator's windows on it
    ledge(T, [(.400, .5905), (.670, .5985)], .0150, -.0264, .0060, 0x1c1f26, steps=3); indicator(T, [(.420, .5915), (.655, .5982)], w=.0062, d=-.0205, h=.0022, pitch=.0098)
    if b:
        for i in range(9): ribbon(T, [(.440 + i * .024, .5828 - i * .0022), (.446 + i * .024, .5740 - i * .0022)], bar(.0022, .0014, .0005, -.0266), 'gloss', 0x20242c, name='lamp housing')
        for u, v in ((.970, .6205), (.655, .5520), (.795, .6165)): screw(T.frame(u, v, -.0264), .0026, 0x7d838d)


def lampwords(s):
    T = face(s)
    for sg in (1, -1): T.bend(word('MARLIN', .0085, .0005, 'metal', 0x98a1ad, None, space=1.35, name='letters'), sg * .600, .5610, -.0260)


def slot_hole(s): opening(s, face(s), across(SLOT), depth=.026, slot='gloss', col=JET); rolledcut(s, face(s), MOUTH)


def mouths(s):
    """The slim upper slot with its two blades, and the big lower mouth: frame, mesh, intercooler with its pipes."""
    T = face(s); surround(T, SLOT, [(-.0036, -.0015), (-.0034, .0014), (-.0022, .0024), (-.0008, .0020), (.0006, -.0010), (.0012, -.022)] if S.LEVEL == 2 else [(-.0034, -.0008), (-.0022, .0022), (.0004, .0008), (.0012, -.022)], 'gloss', JET)
    slats(T, SLOT, (.5775, .5895), .0046, .018, -.0050, BLADE, col=0x16181d); duct(T, SLOT, -.012, -.050, .004)
    if S.LEVEL: honey(T, SLOT.ring(.001), .0150, .0098, -.0200, .006, .0011, 'hex', 0x1b1d22, lift=0, close=.0008, name='slot mesh') if S.LEVEL == 2 else None
    hole = rolled(T, MOUTH, roll=(.013, .020, .024), sink=.024, throat=.046, taper=.005, rim=.0055, deep=.030)
    # the intercooler stands free in it: a straight core across, cast tanks, pipes that leave sideways and run back into the car
    w, h = .880, .168; xs = np.linspace(0, .60, 30); z_ = T.at(xs, .31, 0.0)[:, 2]; bow = (z_ - z_[0]) * .40; z = float((z_ - bow).min()) - .078; first = len(Part.all)
    intercooler(Matrix.Translation((0, .3150, z)), w, h, .062, .082, 'S6 TURBO', pipe=.027, exit='side', col=0xb4bac3, fins=0x8d939c, finslot='trim', wordsize=.46)
    for p in Part.all[first:]: p.V = p.V + np.stack([0 * p.V[:, 0], 0 * p.V[:, 0], np.interp(np.abs(p.V[:, 0]), xs, bow)], 1)
    duct(T, hole, -.074, -.300, .010)
    if S.LEVEL: towstrap(spin(T.frame(-.395, .2390, -.0240), rx=.10), .060, .028)


def ducts(s):
    """The corner inlets: the same rolled edge, fine mesh set back in them, a brake duct with its hose behind one slim blade."""
    T = face(s); rolledcut(s, T, DUCT); hole = rolled(T, DUCT, roll=(.011, .014, .018), sink=.018, throat=.036, taper=.004, rim=.0045, deep=.040)
    duct(T, hole, -.074, -.150, .010); slats(T, hole, (.3480,), .0080, .034, -.0300, BLADE, lean=.010, col=0x15171c)
    if not S.LEVEL: return
    M = T.frame(.806, .2930, -.080); lathe([(.050, -.004), (.050, .0015), (.048, .0030), (.041, .0030), (.038, .0010), (.034, -.016), (.032, -.060)], S.pick(8, 18, 52), 'trim', 0x15161a, M, name='brake duct')
    if S.LEVEL == 2:
        lathe([p for i in range(9) for p in ((.0316, -.018 - i * .0046), (.0295, -.0203 - i * .0046))], 52, 'trim', 0x101114, M, name='brake duct')
        for i in range(4): t = PI / 4 + i * PI / 2; hexbolt(shift(M, .0445 * math.cos(t), .0445 * math.sin(t), .0030), .0028, .0026)
        wire(Flat(M), disc((0, 0), .0335), .0105, .0007, -.012)


def chin(s):
    """The bumper's lower edge kicks forward into a painted chin; under it a thin carbon splitter."""
    T = face(s); z = S.AXF + math.sqrt(S.ARCH ** 2 - (S.WR - .15) ** 2) + .014; u1 = float(T.uz(z)); U = np.linspace(0, u1, S.pick(12, 28, 90)); k = 1 - .75 * ease((U - .70) / (u1 - .72)); rows = [(.1180, -.012), (.1185, .0150 * k), (.1215, .0178 * k), (.1270, .0180 * k), (.1400, .0130 * k), (.1560, .0066 * k), (.1720, .0022 * k), (.1830, .0003), (.1850, -.0012)]
    loft(T, U, rows if S.LEVEL == 2 else rows[::2], 'paint', 0xffffff, name='chin', smooth=50); splitter(s, T, .1165, out=.052, corner=.040, rise=.0, back=.16, at=.130, screws=0, stays=0, edge=None, thick=.0115, rim=0x0c0d10, u1=u1)


def hoodvents(s):
    T = hood(s, .88, 1.62, .66); gills(s, T, VENT, 5, rise=-.0046, open_=.52, thick=.0036, base=.0016, side=None); p = T.frame(.285, .925, .0); washer(spin(p, rz=PI))


def badge(s):
    T = face(s); roundel(T.frame(0, .6270, .0), .0225, 'fish', 0x0d3c42, ring_=None, size=.80)


def build(s, c):
    lamps(s); slot_hole(s); ducts(s); chin(s); hoodvents(s)


def middle(s, c):
    mouths(s); badge(s)
    if S.LEVEL == 2: lampwords(s)
