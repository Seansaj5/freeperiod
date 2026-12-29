"""The Marlin S6's tail: four round lamps and the name in a gloss black panel, the plate in its recess, a dark lower part with a carbon diffuser
between two big round pipes, and a two-plane wing on struts. Shapes are drawn on the tail laid flat: u along the skin from the middle, v height."""
from kit.parts import *

PANEL = Shape([(-.985, .632), (.985, .632), (.962, .842), (-.962, .842)], [.030, .030, .040, .040])
LAMPS = [(.836, .7370, .0860, 'red', .54), (.6420, .7370, .0700, 'white', .24)]        # u, v, radius, what is in the middle, how far it looks outwards
RECESS = Shape([(-.196, .388), (.196, .388), (.220, .562), (-.220, .562)], .020)
LOWER = Shape([(-.880, .140), (.880, .140), (.800, .344), (-.800, .344)], [.004, .004, .050, .050])
PIPE = dict(u=.640, v=.2640, r=.0590)
RAMP = .455                                                                        # half the width of the diffuser


def pipe_at(s):
    """Where the left pipe ends: a matrix whose z points straight back out of the car."""
    p = back(s).at(PIPE['u'], PIPE['v'], 0.0); return frame((p[0], PIPE['v'], p[2] - .042), (-1, 0, 0), (0, 1, 0))


GAME = dict(exhausts=[(.6396, .2640, -2.2483, .0540)])   # the pipe on the left: middle of its mouth and its inner radius; lower() writes what tailpipe() returns


def back(s): return tail(s, .165, .905)


def units(s, sg=1):
    T = back(s); return [(sg * u, v, r, seat(s, T, u, v, r, .0050, aim=(out, 0, -1))) for u, v, r, _, out in LAMPS]


def lamps(s):
    """The panel with its lamps: the opening, a rubber edge, the gloss black face sunk a little, collars and the round units."""
    T = back(s); opening(s, T, across(PANEL), depth=.014, roll=.0024, name='lamp seal'); us = units(s); L = Shape(across(PANEL), smooth=True)
    for (u, v, r, M), (_, _, _, mid, _) in zip(us, LAMPS): roundtail(M, r, 'rings', centre=mid, deep=.050, line=0x9aa0a9)


def panel_(s):
    T = back(s); surround(T, PANEL, [(.0002, -.012), (.0004, -.0016), (.0016, -.0006), (.0030, -.0016), (.0034, -.0050), (.0040, -.0054)] if S.LEVEL == 2 else [(.0002, -.010), (.0014, -.0010), (.0040, -.0054)], 'trim', 0x101114, name='lamp seal')
    us = units(s); M2 = Matrix.Diagonal((-1, 1, 1, 1)); both = us + [(-u, v, r, M2 @ M @ M2) for u, v, r, M in us]; mask(T, PANEL, -.0054, both, 'gloss', 0x08090b, gap=.0024, edge=.0030, sunk=-.010, inset=.0038, face=.0020, reach=.42, step=S.pick(.07, .016, .0095))
    wordmark(T, 0, .7370, 'MARLIN', .0900, .0050, 'metal', 0xe6e9ee, -.0054, bold=.008, space=1.42, bevel=.0007)
    if S.LEVEL: ribbon(T, [(u, .6545) for u in np.linspace(-.40, .40, S.pick(2, 9, 41))], bar(.0016, .0009, .0004, -.0056), 'metal', 0x7f858f, name='panel line'); ribbon(T, [(u, .8195) for u in np.linspace(-.40, .40, S.pick(2, 9, 41))], bar(.0016, .0009, .0004, -.0056), 'metal', 0x7f858f, name='panel line')


def recess(s): opening(s, back(s), across(RECESS), depth=.010, slot='trim', col=INK, roll=.0060, name='plate recess')


def plateset(s):
    T = back(s); surround(T, RECESS, [(.0010, -.003), (.0030, -.0200), (.0060, -.0230)] if S.LEVEL else [(.001, -.003), (.004, -.023)], 'trim', 0x101114, name='plate recess'); panel(T, RECESS.ring(.0058), -.0230, 'trim', 0x0d0e11, name='plate recess', step=S.pick(.3, .1, .05), true=False)
    M = T.frame(0, .4700, -.0160); numberplate(M, 'KEYS', top='FLORIDA', bottom='S6 TURBO', line=0x12d2c5, topink=0x12d2c5, rim=0x15171b, w=.1525, h=.0720, size=.088); platelamps(T.frame(0, .5560, -.0120), .075)


def lower(s):
    """The dark lower part: its opening, a gloss panel round each pipe, the pipes."""
    T = back(s); opening(s, T, across(LOWER), depth=.020, slot='trim', col=INK, roll=.0030, name='lower lips'); M = pipe_at(s); u, v, r = PIPE['u'], PIPE['v'], PIPE['r']
    e = .003; q = Shape([(T.u(RAMP) + .002, .146), (.8765, .146), (.7975, .341), (T.u(RAMP) + .002, .341)], [.002, .004, .048, .002]); at = T.at(u, v, 0.0); F = frame((at[0], v, at[2]), (-1, 0, 0), (0, 1, 0))
    mask(T, q, -.0140, [(u, v, r + .0110, shift(F, 0, 0, .012))], 'gloss', 0x131418, gap=.001, edge=.0050, sunk=-.030, face=-.0170, reach=.5, name='lower panel'); surround(T, q, [(-.004, -.0040), (.0002, -.0040), (.0010, -.0060), (.0016, -.0140)] if S.LEVEL else [(-.004, -.004), (.001, -.0145)], 'trim', INK, name='lower panel')
    GAME['exhausts'] = [tailpipe(M, r, long=.24, finish='burnt', wall=.0050, inner=.80)]
    turned([(r + .0600, -.250), (.004, -.250)], 'trim', SHADE, M, S.pick(8, 14, 24), name='duct'); turned([(r + .0125, -.050), (r + .030, -.250)], 'trim', SHADE, M, S.pick(8, 14, 32), name='duct')
    belly(s, T, T.u(RAMP), .8745, .1470, -1.78, meet=(.1055, -1.722)); belly(s, T, 0, T.u(RAMP), .1480, -1.775, floor=False)
    reflector(T, Shape([(.690, .4120), (.850, .4080), (.862, .4270), (.690, .4310)], .0040))


def under(s):
    T = back(s); diffuser(T, RAMP, .3180, low=.150, run=.46, inset=.012, curve=1.75, fins=(.105, .285), finlow=.128, slot='carbon', finslot='gloss', fincol=0x131418, lipw=.0190, meet=(.1055, -1.722))
    U = np.linspace(-T.u(RAMP) - .002, T.u(RAMP) + .002, S.pick(4, 10, 40)); loft(T, U, [(.3360, -.0120), (.3365, -.0035), (.3385, -.0015), (.3425, -.0015), (.3440, -.0040), (.3440, -.012)] if S.LEVEL else [(.336, -.012), (.338, -.002), (.344, -.004)], 'gloss', JET, name='lower panel')


def wing(s):
    """A main plane in the car's colour and a black flap behind and above it, one pair of end plates, two struts on the deck."""
    b = S.LEVEL == 2; w = Wing(.800, .205, 1.105, -1.900, tilt=.09, thick=.115, camber=.060, te=.006, bow=.010, sweep=.012, taper=.94, slot='paint', col=0xffffff); f = Wing(.794, .088, 1.158, -2.082, tilt=.40, thick=.120, camber=.070, te=.0065, bow=.010, sweep=.011, taper=.96, slot='gloss', col=0x0d0e12, name='wing flap')
    out = [(-1.872, 1.112), (-1.900, 1.064), (-2.120, 1.046), (-2.186, 1.084), (-2.216, 1.206), (-2.180, 1.226), (-2.060, 1.190), (-1.905, 1.142)]
    for x in (.8030, -.8030): endplate(x, out, [.014, .030, .050, .040, .012, .020, .060, .018], .0058, 'gloss', 0x0d0e12, [(-1.945, 1.106), (-2.050, 1.094), (-2.140, 1.186)], ('S6', .036, 0xd3d8df, (-2.128, 1.112)))
    struts(s, w, (.500,), -1.900, -2.060, .20, .82, .0125, .12, 'gloss', 0x0d0e12, lean=.0)
    X = np.linspace(-.40, .40, S.pick(3, 11, 61)); brakelight([f.rear(x) + [0, .0004, -.0006] for x in X], .0052, 64)
    if S.LEVEL:
        for x in (-.27, 0, .27):  # small brackets that hold the flap to the main plane
            a, c = w.top(x, .80), f.low(x, .30); d = f.low(x, .72); e = w.top(x, .97); o = [(-a[2], a[1] - .002), (-e[2], e[1] - .002), (-d[2], d[1] + .002), (-c[2], c[1] + .002)]; plate(ccw(o), .0042, 'gloss', 0x0d0e12, frame((x + .0021, 0, 0), (0, 0, -1), (0, 1, 0)), r=S.pick(0, .0004, .0010), seg=1, name='wing flap')


def badges(s):
    T = back(s); roundel(T.frame(0, .8785, 0.0), .0225, 'fish', 0x0d3c42, size=.80)


def build(s, c):
    lamps(s); recess(s); lower(s)


def middle(s, c):
    panel_(s); plateset(s); under(s); wing(s); badges(s)
