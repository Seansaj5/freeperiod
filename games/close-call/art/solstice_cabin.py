"""The Solstice R's cabin, seen from the driver's seat. The game adds what moves or lights up by itself: the two
screens, the three mirrors, the driver's arms, the shift lights. Their places are fixed by the numbers below, which
js/solstice.js repeats."""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
from solstice_parts import badge

EX, EY, EZ = .394, 1.188, .012            # the driver's eye
EYE_BOX = [(EX + a, EY + b, EZ + c) for a, b, c in ((0, 0, 0), (.06, .02, .05), (-.06, -.02, .05), (.05, 0, -.06), (-.05, .02, -.06), (-.2, .02, -.18), (-.18, .1, -.05), (-.39, .06, -.32), (.02, .04, .1), (-.1, .02, 0), (0, -.05, .08), (0, .1, -.1))]  # where a head can be
FLOOR, ZR, LIFT = .163, -.56, .203        # the roof is lifted: the eye sits higher than a real one would
WHEEL, RAKE = (EX, .868, .485), .30
POD, POD_W, POD_H, POD_RAKE = (EX, .914, .592), .300, .136, .34          # dials
TAB, TAB_W, TAB_H, TAB_YAW, TAB_RAKE = (-.030, .826, .560), .196, .245, -.24, .30   # centre screen
SUEDE, HIDE, EMBERL, CREAM, INK, PIANO = 0x202127, 0x17181c, 0xa8381c, 0xe9dcc6, 0x0a0b0d, 0x0b0b0e
GOLD, GOLDL, STEEL, TITAN, EMBER, GLOW = 0xb8965a, 0xe6cd98, 0xc3c8d0, 0x565a64, 0xff5a24, 0xff6a35


def towards(p, at):
    """Turn a skin so that it faces a point."""
    s = 0.0; at = np.asarray(at, float)
    for f in p.F:
        a, b, c = p.V[f[0]], p.V[f[1]], p.V[f[2]]; n = np.cross(b - a, c - a); s += np.dot(n, at - a) / (1e-6 + np.linalg.norm(at - a))
    if s < 0: p.F = [f[::-1] for f in p.F]
    return p


EYE = (0, 1.05, 0)


def stitch(path, up, col=CREAM, gap=.0088, ln=.0056, r=.00085, lift=.0006):
    """A row of thread along a path."""
    P = np.asarray(path, float); seg = np.linalg.norm(np.diff(P, axis=0), axis=1); s = np.concatenate([[0], np.cumsum(seg)])
    U = np.broadcast_to(np.asarray(up, float), P.shape); V, F = [], []
    for d in np.arange(gap, s[-1] - gap, gap):
        a, b = [np.array([np.interp(t, s, P[:, k]) for k in range(3)]) for t in (d - ln / 2, d + ln / 2)]
        u = np.array([np.interp(d, s, U[:, k]) for k in range(3)]); u /= np.linalg.norm(u); w = np.cross(b - a, u); w = w / np.linalg.norm(w) * r; k = len(V)
        a = a + u * lift; b = b + u * lift; m = (a + b) / 2 + u * r * 1.6
        V += [a - w, a + w, b + w, b - w, m - w * .6, m + w * .6]; F += [(k, k + 1, k + 5, k + 4), (k + 4, k + 5, k + 2, k + 3), (k, k + 4, k + 3), (k + 1, k + 2, k + 5)]
    if V: return towards(Part(V, F, 'soft', col, smooth=60, name='stitch'), P.mean(0) + U.mean(0) * 5)


def quilt(u, v, cell, h):
    """Height of hexagon quilting at (u, v)."""
    a = np.array([cell * math.sqrt(3), 0]); b = np.array([cell * math.sqrt(3) / 2, cell * 1.5]); best = np.full(np.shape(u), 9.0); sec = best.copy()
    i0, j0 = np.round((u - v / 1.5 * math.sqrt(3) / 2) / a[0]), np.round(v / b[1])
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            c = (i0 + di) * a[0] + (j0 + dj) * b[0], (j0 + dj) * b[1]; d = np.hypot(u - c[0], v - c[1])
            sec = np.where(d < best, best, np.minimum(sec, d)); best = np.minimum(best, d)
    return h * (1 - np.exp(-np.clip(sec - best, 0, None) / (cell * .16)))


def toggle(M, col=STEEL, guard=False, lit=GLOW):
    """An aircraft switch: collar, bat, and a light."""
    lathe([(.0095, 0), (.0095, .003), (.0065, .005), (.006, .009), (0, .009)], 12, 'metal', TITAN, M)
    lathe([(.0022, .006), (.0026, .020), (.0036, .028), (.0032, .031), (0, .032)], 10, 'metal', col, M @ Matrix.Rotation(-.38, 4, 'X'))
    box((0, .0165, .0012), (.008, .0026, .0014), 'glow', lit, r=.0004, M=None).move(M)
    if guard:
        for sx in (-1, 1): tube([(M @ Vector(q))[:] for q in spline([(sx * .0115, -.012, 0), (sx * .0115, -.010, .020), (sx * .0115, .004, .027), (sx * .0115, .012, .018), (sx * .0115, .013, 0)], 3)], .0014, 'metal', TITAN, n=6)


def knurl(M, r, h, col=GOLD, n=36, cap=PIANO):
    lathe([(r * 1.22, -.001), (r * 1.22, .003), (r * 1.1, .005)], 36, 'metal', TITAN, M)
    lathe([(r, .003), (r, h * .86), (r * .93, h), (r * .80, h)], n, 'metal', col, M, shape=lambda a: 1 + .035 * (round(a * n / TAU) % 2), smooth=10)
    lathe([(r * .81, h), (r * .78, h - .0012), (0, h - .0012)], 28, 'gloss', cap, M)
    plate([(-.0010, r * .30), (.0010, r * .30), (.0010, r * .74), (-.0010, r * .74)], .0008, 'glow', GLOW, M @ Matrix.Translation((0, 0, h - .0012)))


def vent(M, r=.044):
    """A hexagon air vent: metal ring, five blades, a centre tab, a line of light."""
    H = M @ Matrix.Rotation(PI / 6, 4, 'Z')
    lathe([(r * 1.20, -.020), (r * 1.20, .002), (r * 1.12, .007), (r * 1.04, .007)], 6, 'carbon', 0xffffff, H, smooth=20)
    lathe([(r * 1.05, .006), (r * 1.02, .0105), (r * .96, .0105), (r * .93, .005), (r * .92, -.004)], 6, 'metal', GOLD, H, smooth=20)
    lathe([(r * .925, .000), (r * .90, .0005), (r * .895, -.003)], 6, 'glow', GLOW, H, smooth=20)
    lathe([(r * .92, -.004), (r * .92, -.030), (0, -.030)], 6, 'trim', INK, H, smooth=20)
    for i in range(-2, 3):
        y = i * r * .30; w = r * (.86 - abs(i) * .165)
        box((0, 0, 0), (2 * w, .0022, .014), 'trim', 0x2c2e35, r=.0009, M=M @ Matrix.Translation((0, y, -.006)) @ Matrix.Rotation(.18, 4, 'X'))
    box((0, 0, 0), (.014, .010, .012), 'metal', STEEL, r=.002, M=M @ Matrix.Translation((0, 0, -.001)))


def board(p, yaw, rake): return Matrix.Translation(p) @ Matrix.Rotation(PI + yaw, 4, 'Y') @ Matrix.Rotation(-rake, 4, 'X')


# ------------------------------------------------------------------------------------------------ dashboard

def wrap(x): return -.115 * (abs(x) / .745) ** 4.5   # the ends of the dash come back to meet the doors


TOP = [(1.285, .828), (1.20, .846), (1.05, .858), (.90, .866), (.77, .867), (.712, .860), (.690, .846), (.694, .830), (.716, .820), (.742, .816)]
FASCIA = [(.738, .817), (.712, .812), (.694, .796), (.686, .770), (.688, .742), (.700, .722), (.722, .712)]
LOWER = [(.726, .713), (.702, .708), (.692, .690), (.694, .655), (.716, .600), (.768, .530), (.850, .470), (.98, .430), (1.12, .40)]


def dash():
    xs = np.concatenate([[-.770], np.linspace(-.745, .745, 61), [.770]])
    def loft(prof, slot, col, n=5, dz=lambda x, z: 0, dy=lambda x, z: 0, **kw):
        q = spline(prof, n)
        P = np.array([[(x, y + dy(x, z) - (.0 if abs(x) < .75 else .01), z + wrap(x) * float(np.interp(z, [.6, 1.28], [1, .25])) + dz(x, z)) for z, y in q] for x in xs])
        return towards(grid(P, slot, col, **kw), EYE), P
    sag = lambda x, z: -.010 * (abs(x) / .74) ** 2 + .006 * math.exp(-((x + EX) / .22) ** 2) * (z < 1.1)
    top, P = loft(TOP, 'soft', SUEDE, dy=sag, name='dashtop')
    # an ember stripe of hide along the brow, piped and stitched
    k = [i for i, p in enumerate(P[0]) if True]; edge = P[:, 5 * 5 + 1]; back = P[:, 5 * 4 + 1]
    for row, off in ((5 * 4 + 2, 0), (5 * 5 + 3, 0)):
        a = P[:, row]; stitch(a, (0, .9, -.5))
    seam = P[:, 5 * 4 + 4]; tube(seam, .0016, 'leather', 0x0f1013, n=6)
    fascia, Q = loft(FASCIA, 'carbon', 0xffffff, name='fascia')
    lower, L = loft(LOWER, 'leather', EMBERL, name='dashlow')
    stitch(L[:, 5 * 2], (0, .3, -1)); stitch(L[:, 5 * 2 + 3], (0, .2, -1))
    # a line of light tucked under the brow, a gold line under the fascia
    tube(P[:, 5 * 7 + 3] + np.array([0, -.004, -.003]), .0024, 'glow', GLOW, n=6)
    tube(Q[:, -2] + np.array([0, -.001, -.003]), .0019, 'metal', GOLDL, n=6)
    # defroster slots along the glass, a sun sensor
    for x0, x1 in ((-.62, -.10), (.10, .62)):
        n = 34
        for i in range(n):
            x = x0 + (x1 - x0) * i / (n - 1); z = 1.185 + wrap(x) * .3; box((x, .8485 - .010 * (abs(x) / .74) ** 2, z), (.0085, .002, .040), 'trim', 0x08080a, r=.0008, seg=1)
    lathe([(.016, -.002), (.014, .004), (.007, .007), (0, .007)], 16, 'gloss', PIANO, place((0, .8535, 1.12), rx=-PI / 2))
    # the passenger's side: name in light on the carbon, a slim second screen's bezel, the airbag's seam
    i = 14; q = lambda x, k: Vector([np.interp(x, xs, Q[:, k, c]) for c in range(3)])
    a, b = q(-.40, 9), q(-.40, 19); n = Vector((0, (a - b).z * -1, (a - b).y * -1)); up = (a - b).normalized(); n = Vector((-1, 0, 0)).cross(up)
    for i, ch in enumerate('SOLSTICE R'):  # letter by letter, so that the word follows the curve
        if ch == ' ': continue
        x = -.300 - i * .0262 - (.008 if ch == 'R' else 0); o = q(x, 14); d = (q(x - .01, 14) - q(x + .01, 14)).normalized()
        F = frame(o + d.cross(up) * .0008, d, up)
        text(ch, .034 if ch == 'R' else .0265, .0022, 'glow' if ch == 'R' else 'metal', GLOW if ch == 'R' else GOLDL, F, shear=.18, res=3)
    ab = [P[int(np.argmin(abs(xs - x)))][r] for x, r in [(-.60, 7), (-.60, 17), (-.17, 17), (-.17, 7)]]
    tube(dense([p + (0, .0006, 0) for p in ab], .03, True), .0011, 'soft', 0x0c0d10, n=5, closed=True, up=(0, 1, 0))
    # vents: one at each end, turned to the seats, and a pair beside the screen
    for sx in (1, -1):
        x = sx * .640; M = board((x, .7665, .686 + wrap(x) - .004), sx * .30, .16); vent(M, .036)
    for x, yaw in ((.158, -.05), (-.215, .10)):
        vent(board((x, .7665, .680), yaw, .16), .036)
    # light switch and boot release on the driver's outer side
    M = board((.555, .650, .682 + wrap(.555)), .16, .10); knurl(M, .017, .018, TITAN)
    for i in range(2): box((0, 0, .001), (.022, .013, .006), 'gloss', PIANO, r=.002, M=M @ Matrix.Translation((.046, .010 - i * .018, 0)))
    # glovebox: shut line and a pull
    g = lambda x, k: Vector([np.interp(x, xs, L[:, k, c]) for c in range(3)])
    ring = [g(-.60, 15), g(-.60, 26), g(-.19, 26), g(-.19, 15)]
    tube(dense([p + Vector((0, .0004, -.0006)) for p in ring], .03, True), .0014, 'soft', 0x120805, n=5, closed=True, up=(0, .3, -1))
    box(g(-.395, 17)[:], (.080, .012, .010), 'metal', GOLD, r=.003)


def pod():
    """The driver's instruments: a hooded housing standing on the brow."""
    M = board(POD, 0, POD_RAKE); w, h = POD_W / 2, POD_H / 2
    def arch(gx, gy, by):  # open at the bottom, flat-topped, chamfered
        return rounded([(-w - gx, by), (-w - gx * .92, h * .35), (-w * .80 - gx * .3, h + gy), (w * .80 + gx * .3, h + gy), (w + gx * .92, h * .35), (w + gx, by)], [0, .03, .03, .03, .03, 0], 6)
    out = lambda g, z: [(M @ Vector((x, y, z)))[:] for x, y in arch(.024 + g, .024 + g, -h - .030)]
    inn = lambda g, z: [(M @ Vector((x, y, z)))[:] for x, y in arch(.012 + g, .010 + g, -h - .018)]
    towards(grid(np.array([out(-.020, -.230), out(-.006, -.120), out(0, -.020), out(.001, .052), out(-.0025, .060)]), 'soft', SUEDE, name='hood'), (EX, 2.2, .3))
    towards(grid(np.array([out(-.0025, .060), inn(.003, .061), inn(.001, .056), inn(0, .0)]), 'leather', EMBERL, name='hoodlip'), (EX, .9, .1))
    a = np.array(out(.0012, .044)); stitch(a, np.gradient(a, axis=0) @ np.zeros((3, 3)) + (a - np.array((M @ Vector((0, -.05, .044)))[:])))
    tube(inn(.0015, .058), .0014, 'metal', GOLD, n=6)
    # the glass: a black panel with a thin metal frame round the picture
    F = M @ Matrix.Translation((0, 0, -.006))
    plate(rounded([(-w - .016, -h - .020), (w + .016, -h - .020), (w + .016, h * .4), (w * .84, h + .013), (-w * .84, h + .013), (-w - .016, h * .4)], .012), .005, 'gloss', PIANO, F, r=.0012)
    ring = rounded([(-w - .004, -h - .004), (w + .004, -h - .004), (w + .004, h + .004), (-w - .004, h + .004)], .010, 5)
    tube([(M @ Vector((x, y, .0005)))[:] for x, y in ring], .0016, 'metal', TITAN, n=6, closed=True)
    box((0, -h - .013, .001), (.10, .007, .004), 'gloss', 0x15161a, r=.001, M=M)
    for i, c in enumerate((0x28e070, 0xffb020, 0x2b8cff)): box((-.020 + i * .020, -h - .013, .0035), (.005, .003, .001), 'glow', c, r=.0003, M=M)
    # column shroud
    C = Matrix.Translation(WHEEL) @ Matrix(((-1, 0, 0, 0), (0, math.cos(RAKE), math.sin(RAKE), 0), (0, math.sin(RAKE), -math.cos(RAKE), 0), (0, 0, 0, 1)))
    lathe([(.026, -.028), (.036, -.036), (.040, -.060), (.044, -.130), (.052, -.240)], 28, 'soft', HIDE, C @ Matrix.Translation((0, -.012, 0)), shape=lambda a: 1 / (abs(math.cos(a)) ** 3.2 + abs(math.sin(a)) ** 3.2) ** (1 / 3.2))
    lathe([(.0302, -.0275), (.0275, -.024), (.022, -.024)], 28, 'metal', TITAN, C)
    for s in (1, -1):
        tube([(C @ Vector(q))[:] for q in spline([(s * .040, .006, -.072), (s * .095, .012, -.070), (s * .150, .020, -.062)], 4)], lambda t: .0062 + .0022 * t, 'trim', 0x15161a, n=10)
        lathe([(.0088, -.012), (.0095, .0), (.0088, .012), (.006, .014), (0, .014)], 14, 'metal', TITAN, C @ place((s * .158, .0215, -.0605), ry=s * PI / 2))
        for i in range(3): box((s * (.108 + i * .012), .0205 + i * .001, -.0665 + i * .0016), (.0012, .0012, .005), 'glow', 0xdfe4ea, r=.0002, seg=1, M=None).move(C)


def tablet():
    """The centre screen, turned to the driver, with a rail to steady your hand and a row of switches under it."""
    M = board(TAB, TAB_YAW, TAB_RAKE); w, h = TAB_W / 2, TAB_H / 2
    out = rounded([(-w - .012, -h - .012), (w + .012, -h - .012), (w + .012, h + .004), (w - .006, h + .016), (-w + .006, h + .016), (-w - .012, h + .004)], .010)
    plate(out, .010, 'gloss', PIANO, M @ Matrix.Translation((0, 0, -.0105)), r=.002)
    plate([(x * 1.018, y * 1.014) for x, y in out], .010, 'metal', TITAN, M @ Matrix.Translation((0, 0, -.0165)), r=.003)
    box((0, -.010, -.040), (TAB_W * .92, TAB_H * .9, .05), 'soft', HIDE, r=.018, seg=3, M=M)
    # hand rail in gold down the driver's edge and across the foot
    tube([(M @ Vector(q))[:] for q in spline([(-w - .012, h * .72, -.012), (-w - .024, h * .66, .004), (-w - .026, 0, .008), (-w - .024, -h * .80, .006), (-w - .006, -h - .024, .006), (w * .5, -h - .026, .006), (w + .006, -h - .016, -.010)], 5)], .0052, 'metal', GOLD, n=12)
    # switch row
    S = M @ Matrix.Translation((0, -h - .058, -.006)) @ Matrix.Rotation(-.22, 4, 'X')
    box((0, 0, -.010), (TAB_W + .020, .052, .020), 'carbon', 0xffffff, r=.006, seg=3, M=S)
    for i in range(5):
        toggle(S @ Matrix.Translation(((i - 2) * .031, -.002, .0)), GOLDL if i == 2 else STEEL, guard=i == 2, lit=0xff2a1a if i == 2 else 0xf2f4f7)
    for sx in (-1, 1): knurl(S @ Matrix.Translation((sx * .092, 0, .0)), .0135, .016)


# ------------------------------------------------------------------------------------------------ console

SPINE = [(.700, .705), (.60, .672), (.50, .640), (.38, .612), (.24, .598), (.08, .592), (-.06, .592)]


def console():
    """A bridge of carbon flying from the dash to the armrest, over an open tray."""
    q = spline([(0, y, z) for z, y in SPINE], 6); up = [(0, .99, .1)] * len(q)
    wd = lambda t: (1.12 - .22 * ease(t / .5), 1)
    prof = rounded([(-.070, -.036), (.070, -.036), (.082, -.006), (.066, .0), (-.066, .0), (-.082, -.006)], [.008, .008, .006, .004, .004, .006], 3)
    sweep(q, prof, 'soft', HIDE, up=up, scale=wd, name='spine')
    top = q + np.array([0, .0006, 0]); g = np.array([[(x * (1.12 - .22 * float(ease(i / (len(q) - 1) / .5))), p[1] + .0008, p[2]) for x in np.linspace(-.060, .060, 7)] for i, p in enumerate(q)])
    towards(grid(g, 'carbon', 0xffffff, name='spinetop'), (0, 3, -1))
    for sx in (-1, 1):
        e = np.array([(sx * .0735 * (1.12 - .22 * float(ease(i / (len(q) - 1) / .5))), p[1] + .002, p[2]) for i, p in enumerate(q)])
        tube(e, .0105, 'leather', EMBERL, n=12); stitch(e + (0, .0102, 0), (0, 1, 0))
        tube(e + (sx * -.0125, -.0005, 0), .0011, 'metal', GOLDL, n=5)
        tube(e + (sx * .0035, -.034, 0), .0020, 'glow', GLOW, n=5)
    at = lambda z: float(np.interp(-z, -q[:, 2], q[:, 1])); tilt = lambda z: math.atan2(at(z + .02) - at(z - .02), .04)
    on = lambda x, z, dy=.001: Matrix.Translation((x, at(z) + dy, z)) @ Matrix.Rotation(PI, 4, 'Y') @ Matrix.Rotation(-PI / 2 + tilt(z), 4, 'X')
    # start: a red cover over the button
    S = on(0, .492)
    plate(rounded([(-.030, -.026), (.030, -.026), (.030, .026), (-.030, .026)], .008), .004, 'metal', TITAN, S, r=.0012)
    for k in range(-3, 4): plate([(k * .0088 - .0042, -.0215), (k * .0088 - .0006, -.0215), (k * .0088 + .0042, .0215), (k * .0088 + .0006, .0215)], .0006, 'trim', 0xe8b21c, S @ Matrix.Translation((0, 0, .0040)))
    lathe([(.0165, .004), (.0165, .0065), (.014, .0085), (.012, .0075), (0, .0075)], 28, 'metal', STEEL, S); lathe([(.0122, .0077), (0, .0077)], 24, 'glow', 0xff2414, S)
    C = S @ Matrix.Translation((0, .023, .008)) @ Matrix.Rotation(-1.05, 4, 'X')
    plate(rounded([(-.020, -.046), (.020, -.046), (.022, 0), (-.022, 0)], .006), .003, 'gloss', 0xc01808, C, r=.001); tube([(C @ Vector((x, .0, .0015)))[:] for x in (-.024, .024)], .0028, 'metal', STEEL, n=8)
    # drive mode dial between two pairs of keys
    knurl(on(0, .392), .0245, .022)
    for i in range(7):
        a = PI / 2 + (i - 3) * .42; plate([(-.0008, .031), (.0008, .031), (.0008, .0345), (-.0008, .0345)], .0006, 'glow', GLOW if i == 4 else 0xb9bec8, on(0, .392) @ Matrix.Rotation(a - PI / 2, 4, 'Z'))
    for sx in (-1, 1):
        for j in range(2):
            K = on(sx * .0475, .408 - j * .030); plate(rounded([(-.0105, -.0125), (.0105, -.0125), (.0105, .0125), (-.0105, .0125)], .003), .005, 'gloss', 0x17181d, K, r=.0012)
            plate([(-.0045, -.001), (.0045, -.001), (.0045, .001), (-.0045, .001)], .0004, 'glow', 0xe6e9ee, K @ Matrix.Translation((0, 0, .005)))
    # gears: three hexagon keys
    for i, ch in enumerate('RND'):
        K = on(0, .318 - i * .046) @ Matrix.Rotation(PI / 6, 4, 'Z')
        lathe([(.0225, 0), (.0225, .003), (.0200, .005), (.0188, .003)], 6, 'metal', GOLD, K, smooth=20); lathe([(.0188, .003), (.0182, .0075), (.0165, .0088), (0, .0088)], 6, 'gloss', 0x101116, K, smooth=20)
        text(ch, .019, .0006, 'glow', GLOW if ch == 'D' else 0xf0f2f5, on(0, .318 - i * .046) @ Matrix.Translation((0, 0, .0088)), res=3)
    # the maker's plate
    B = on(0, .105); plate(rounded([(-.040, -.013), (.040, -.013), (.040, .013), (-.040, .013)], .003), .0014, 'metal', GOLD, B, r=.0004); text('SOLSTICE R', .0095, .0004, 'trim', 0x1a1408, B @ Matrix.Translation((0, .0035, .0014)), res=2, space=1.15); text('No. 08 / 88', .0062, .0004, 'trim', 0x1a1408, B @ Matrix.Translation((0, -.0062, .0014)), res=1)
    # armrest, quilted
    n, m = 34, 22; U, Vv = np.meshgrid(np.linspace(-1, 1, m), np.linspace(-1, 1, n)); hgt = .030 * (1 - np.abs(U) ** 6) * (1 - np.abs(Vv) ** 8) ** .8 + quilt(U * .072, Vv * .20, .0165, .0032) * (np.abs(U) < .80) * (np.abs(Vv) < .90)
    towards(grid(np.stack([U * .080, .588 + hgt, -.265 + Vv * .205], 2), 'leather', EMBERL, name='armrest'), (0, 3, 0))
    # tunnel below, with an open tray between
    box((0, (FLOOR + .500) / 2, .06), (.170, .500 - FLOOR, 1.24), 'soft', HIDE, r=.022, seg=3)
    box((0, .5025, .22), (.128, .004, .56), 'soft', 0x34363d, r=.001)
    for sx in (-1, 1): stitch(dense([(sx * .078, .5005, .66), (sx * .078, .5005, -.08)], .05), (0, 1, 0))
    box((0, .535, -.27), (.150, .090, .42), 'soft', HIDE, r=.014, seg=3)
    # a phone lying in the tray
    box((.004, .5095, .30), (.072, .008, .148), 'gloss', 0x101218, r=.0038, seg=3); box((.004, .5139, .30), (.066, .0006, .140), 'glow', 0x141c2e, r=.0002, seg=1)


# ------------------------------------------------------------------------------------------------ doors, roof, floor

def belt(z): return float(np.interp(z, [-.6, -.2, .2, .7, 1.3], [.835, .815, .800, .802, .826]))


def xin(z): return float(np.interp(z, [-.6, 0, .6, 1.0, 1.3], [.725, .722, .730, .738, .735]))


def door():
    zs = np.linspace(-.60, 1.30, 44)
    arm = lambda z: float(ease((z + .50) / .22) * ease((.70 - z) / .30))
    def prof(z):
        x, y, a = xin(z), belt(z), arm(z); sc = .028 * float(ease((z + .3) / .5) * ease((1.0 - z) / .5))
        return [(x + .050, y + .000), (x + .018, y + .010), (x - .010, y + .004), (x - .024, y - .018), (x - .020 + sc * .5, y - .060), (x - .012 + sc, y - .110), (x - .014 + sc * .8, y - .150),
                (x - .030 - .034 * a, y - .178), (x - .036 - .058 * a, y - .190), (x - .038 - .068 * a, y - .204), (x - .036 - .062 * a, y - .224), (x - .024 - .030 * a, y - .244), (x - .012, y - .275), (x - .010, y - .36), (x - .022, y - .50), (x - .020, FLOOR + .03), (x - .010, FLOOR)]
    P = np.array([[(a, b, z) for a, b in prof(z)] for z in zs])
    fine = np.array([spline(r, 3) for r in P])
    for r0, r1, slot, col in ((0, 9, 'soft', SUEDE), (9, 18, 'soft', 0x26272e), (18, 24, 'leather', EMBERL), (24, 36, 'leather', EMBERL), (36, 48, 'soft', HIDE)):
        towards(grid(fine[:, r0:r1 + 1], slot, col, name='door'), (0, .8, .1))
    line = lambda k, d=(0, 0, 0): fine[:, k] + np.array(d)
    stitch(line(7)[3:-3], (-.7, .7, 0)); stitch(line(22)[4:-14], (-.4, 1, 0)); stitch(line(26)[4:-14], (-.6, .8, 0))
    # carbon spear with a line of light under it
    i0, i1 = 13, 38; S = fine[i0:i1, 11:18] + np.array([-.003, 0, 0]); t = np.linspace(0, 1, i1 - i0)
    for i, u in enumerate(t):  # pointed at both ends
        k = .16 + .84 * math.sin(PI * min(1, u * 1.15 + .05)) ** .6 if u < .8 else .16 + .84 * (1 - u) / .2 * .8
        S[i] = S[i].mean(0) + (S[i] - S[i].mean(0)) * k
    towards(grid(S, 'carbon', 0xffffff, name='spear'), (0, .8, .1))
    tube(S[:, -1] + (-.001, -.003, 0), .0022, 'glow', GLOW, n=6); tube(S[:, 0] + (-.001, .001, 0), .0013, 'metal', GOLDL, n=6)
    near = lambda z, k: fine[int(np.argmin(abs(zs - z))), k]
    # pull strap, release, window keys, speaker
    a, b = near(.05, 12) + (-.006, -.004, 0), near(.27, 12) + (-.006, -.004, 0)
    path = spline([a, a + (-.020, .001, .030), (a + b) / 2 + (-.030, .003, 0), b + (-.020, .001, -.030), b], 6)
    sweep(path, rounded([(-.013, -.0022), (.013, -.0022), (.013, .0022), (-.013, .0022)], .001, 2), 'soft', EMBER, up=(-1, 0, 0)); stitch(path + (-.003, .009, 0), (-1, 0, 0), INK)
    for q in (a, b): box(q[:], (.010, .034, .020), 'metal', GOLD, r=.003)
    h = near(.44, 14) + (-.010, 0, 0); box(h[:], (.012, .030, .110), 'metal', TITAN, r=.005, seg=3); box((h + (-.006, .002, 0))[:], (.008, .014, .088), 'metal', GOLDL, r=.003, seg=2)
    w = near(.33, 24) + (.010, .010, 0); box(w[:], (.052, .008, .120), 'gloss', PIANO, r=.003)
    for j in range(2): box((w + (-.002, .006, -.026 + j * .048))[:], (.026, .009, .034), 'trim', 0x2a2c33, r=.003); 
    c = near(.62, 40) + (-.002, 0, 0); F = frame(c, (0, 0, -1), (0, 1, 0)); F = frame(c, (0, 0, 1), (0, 1, 0)); 
    if (F.to_3x3() @ Vector((0, 0, 1))).x > 0: F = F @ Matrix.Rotation(PI, 4, 'Y')
    lathe([(.088, -.004), (.088, .004), (.082, .007), (.077, .004)], 6, 'metal', TITAN, F, smooth=20); lathe([(.078, .001), (0, .001)], 6, 'trim', INK, F)
    comb([(math.cos(i * TAU / 6) * .074, math.sin(i * TAU / 6) * .074) for i in range(6)], .0062, .0024, lambda q, k: F @ Vector((q[0], q[1], .002 + k)), 'trim', 0x4a4d57, thick=.0015)
    # sill plate
    box((.665, FLOOR + .012, .25), (.075, .024, .95), 'carbon', 0xffffff, r=.006)


def roof():
    zs = np.linspace(-.60, .335, 14); rx = lambda z: float(np.interp(z, [-.6, -.1, .335], [.575, .612, .632])); ry = lambda z: float(np.interp(z, [-.6, -.1, .335], [1.300, 1.325, 1.320])); rc = lambda z: float(np.interp(z, [-.6, -.1, .335], [1.350, 1.378, 1.362]))
    P = np.array([[(x * rx(z), ry(z) + (rc(z) - ry(z)) * (1 - abs(x) ** 2.4), z) for x in np.linspace(-1, 1, 19)] for z in zs])
    lining = grid(P, 'soft', 0x80818e, name='lining'); towards(lining, (0, .5, 0)); lining.ao = .3  # little light gets up here: pale suede, softly shaded
    for sx in (1, -1):
        tube(P[:, 0 if sx < 0 else -1] + (0, -.012, 0), .028, 'soft', 0x2c2d34, n=12)
        stitch(P[:, 1 if sx < 0 else -2] + (0, -.002, 0), (0, -1, 0))
        # A pillar: slim, squared off, seamed
        a, b = Vector((sx * .626, 1.322, .345)), Vector((sx * .752, .842, 1.270)); path = [(a.lerp(b, u) + Vector((sx * .010, .022, .006)) * math.sin(u * PI)) for u in np.linspace(0, 1, 12)]
        side = Vector((sx, .2, .3)); sq = rounded([(-.021, -.030), (.021, -.030), (.017, .024), (-.017, .024)], .010, 4)
        pil = sweep([p[:] for p in path], sq, 'soft', 0x2e2f37, up=(-sx * .75, .35, -.55), scale=lambda t: (1 + .55 * t ** 2, 1 + .45 * t ** 2), name='pillar')
        # B pillar and the panel behind it
        q = np.array([[(sx * (.728 + (.598 - .728) * u + .012 * math.sin(u * PI)), belt(z) - .01 + (1.312 - belt(z)) * u, z - .02 * u) for u in np.linspace(0, 1, 9)] for z in (-.215, -.225, -.290, -.60)])
        q[0, :, 0] += sx * .035; towards(grid(q, 'soft', 0x34353e, name='bpillar', smooth=30), (0, 1.1, .2))
        box((sx * .690, 1.02, -.262), (.014, .060, .034), 'metal', TITAN, r=.005)  # belt guide
        sweep(spline([(sx * .684, 1.03, -.258), (sx * .672, .80, -.262), (sx * .665, .45, -.262)], 4), rounded([(-.022, -.001), (.022, -.001), (.022, .001), (-.022, .001)], .0005, 1), 'soft', EMBER, up=(-sx, 0, 0))
        # sun visor
        V = Matrix.Translation((sx * .330, 1.327, .250)) @ Matrix.Rotation(-.05, 4, 'X')
        box((0, 0, 0), (.330, .014, .125), 'soft', 0x3e3f49, r=.0065, seg=3, M=V); stitch(dense([(V @ Vector((x, -.0072, z)))[:] for x, z in ((-.155, -.054), (.155, -.054))], .05), (0, -1, 0))
        box((0, -.0075, .008), (.12, .001, .052), 'gloss', 0x2b3038, r=.0004, seg=1, M=V)
        lathe([(.0065, -.02), (.0065, .02)], 10, 'metal', TITAN, Matrix.Translation((sx * .155, 1.333, .306)) @ Matrix.Rotation(PI / 2, 4, 'Y'))
    # header rail, overhead switches, two map lights
    sweep([(x, 1.336 + .022 * (1 - (abs(x) / .63) ** 2.4), .338) for x in np.linspace(-.63, .63, 21)], rounded([(-.030, -.022), (.030, -.022), (.030, .022), (-.030, .022)], .012, 4), 'soft', 0x2e2f37, up=(0, 1, 0))
    O = Matrix.Translation((0, 1.351, .215)) @ Matrix.Rotation(PI / 2 + .06, 4, 'X')
    plate(rounded([(-.062, -.058), (.062, -.058), (.050, .058), (-.050, .058)], .012), .014, 'carbon', 0xffffff, O, r=.004, seg=3)
    for i in range(3): toggle(O @ Matrix.Translation(((i - 1) * .030, -.018, .014)), STEEL, lit=0xf2f4f7)
    for sx in (-1, 1): lathe([(.015, .013), (.015, .017), (.012, .018)], 6, 'metal', GOLD, O @ Matrix.Translation((sx * .028, .026, 0)), smooth=20); lathe([(.012, .0165), (0, .0165)], 6, 'glow', 0xffe9c8, O @ Matrix.Translation((sx * .028, .026, 0)))


def floor():
    box((0, FLOOR - .012, .36), (1.50, .024, 1.90), 'soft', 0x292a31, r=0)
    towards(grid(np.array([[(x, y, z) for x in (-.75, .75)] for y, z in ((FLOOR, 1.10), (.30, 1.24), (.60, 1.27), (.815, 1.27))]), 'soft', 0x22232a), (0, .6, 0))
    towards(grid(np.array([[(x, y, ZR) for x in (-.76, 0, .76)] for y in (FLOOR, .8, 1.4)]), 'soft', 0x34353e), (0, .8, 1))
    for sx in (1, -1):  # mats
        out = rounded([(sx * .115, .16), (sx * .640, .16), (sx * .640, .86), (sx * .115, .92)], .04, 5)
        plate(out, .010, 'soft', 0x3a3b45, frame((0, FLOOR + .010, 0), (1, 0, 0), (0, 0, 1)), r=.003); tube([(x, FLOOR + .010, z) for x, z in out], .0036, 'leather', EMBERL, n=6, closed=True)
    badge(Matrix.Translation((EX, FLOOR + .012, .30)) @ Matrix.Rotation(PI, 4, 'Y') @ Matrix.Rotation(-PI / 2, 4, 'X'), .035)
    # pedals: drilled plates on arms, a foot rest
    for x, w, h, z in ((EX - .105, .060, .150, .985), (EX - .005, .085, .080, .970), (EX + .130, .070, .170, 1.03)):
        M = Matrix.Translation((x, FLOOR + .135, z)) @ Matrix.Rotation(PI, 4, 'Y') @ Matrix.Rotation(-.52, 4, 'X')
        holes = [circle_at((i - .5) * w * .42, (j - (h / .036 - 1) / 2) * .030, .0065) for i in range(2) for j in range(int(h / .036))]
        plate(rounded([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], .010), .006, 'metal', STEEL, M, r=.0015, holes=[q[::-1] for q in holes]); box((0, .02, -.03), (.018, .03, .06), 'trim', 0x15161a, r=.004, M=M)


def circle_at(x, y, r, n=8): return [(x + r * math.cos(i * TAU / n), y + r * math.sin(i * TAU / n)) for i in range(n)]


# ------------------------------------------------------------------------------------------------ seats

def seat(x, front=True):
    """A one-piece carbon bucket with quilted pads and harness slots."""
    T = Matrix.Translation((x, 0, 0))
    # centre line of the sitting surface: (z, y) from knee to crown, with half width and how deep the sides wrap
    spec = [(.335, .425, .215, .030), (.255, .432, .232, .050), (.10, .405, .240, .085), (-.05, .385, .240, .110), (-.165, .400, .235, .120), (-.232, .490, .230, .125), (-.262, .640, .232, .125), (-.290, .800, .248, .110), (-.315, .930, .244, .075), (-.332, 1.020, .180, .048), (-.345, 1.110, .145, .040), (-.352, 1.190, .128, .030), (-.356, 1.225, .098, .018)]
    S = np.array(spec); Q = np.stack([spline(np.stack([S[:, k], S[:, k] * 0], 1), 5)[:, 0] for k in range(4)], 1); n = len(Q); m = 27
    T2 = np.gradient(Q[:, :2], axis=0); T2 /= np.linalg.norm(T2, axis=1)[:, None]; N2 = np.stack([T2[:, 1], -T2[:, 0]], 1)  # out of the seat, towards the sitter
    if N2[0][1] < 0: N2 = -N2
    def surf(off, k=1.0, us=np.linspace(-1, 1, m)):
        P = []
        for (z, y, w, d), (nz, ny) in zip(Q, N2):
            row = []
            for u in us:
                b = abs(u) ** 2.6; lift = d * b + off
                row.append((np.sign(u) * w * k * (abs(u) ** .92) * (1 + .06 * b), y + ny * lift, z + nz * lift))
            P.append(row)
        return np.array(P)
    A, B = surf(-.012), surf(-.026, 1.03)
    back = [i for i in range(n)]
    towards(grid(A, 'carbon', 0xffffff, name='shell'), (0, .9, .5)); towards(grid(B, 'carbon', 0xffffff, name='shell'), (0, -.2, -3))
    for row in (np.concatenate([A[:, 0], ]), A[:, -1], A[0], A[-1]): tube(row, .0085, 'gloss', 0x0d0e11, n=8)
    # pads: thigh, back, side bolsters, head
    def pad(i0, i1, u0, u1, th, slot, col, q=0.0, cell=.021, nu=None):
        us = np.linspace(u0, u1, nu or int((u1 - u0) * 26) + 4); C = surf(0, 1, us)[i0:i1]; fine = np.stack([spline(C[:, j], 3) for j in range(C.shape[1])], 1); a, b = fine.shape[:2]
        N = np.stack([spline(np.repeat(np.stack([np.zeros(i1 - i0), N2[i0:i1, 1], N2[i0:i1, 0]], 1)[:, None, :], 1, 1)[:, 0], 3)] * b, 1)
        V_, U_ = np.meshgrid(np.linspace(-1, 1, a), np.linspace(-1, 1, b), indexing='ij'); e = (1 - np.abs(U_) ** 8) ** .5 * (1 - np.abs(V_) ** 14) ** .5
        s = np.cumsum(np.concatenate([[0], np.linalg.norm(np.diff(fine[:, b // 2], axis=0), axis=1)])); hgt = th * e
        if q: hgt = hgt + quilt(fine[:, :, 0], np.repeat(s[:, None], b, 1), cell, q) * (np.abs(U_) < .9) * (np.abs(V_) < .95)
        return towards(grid(fine + N * hgt[:, :, None], slot, col, name='pad', smooth=70), (0, .95, .5)), fine + N * th
    _, e = pad(1, 23, -.60, .60, .026, 'leather', EMBERL, .0042); _, e2 = pad(26, 44, -.60, .60, .024, 'leather', EMBERL, .0042)
    for sg in (-1, 1):
        r = (.60, .955) if sg > 0 else (-.955, -.60); pad(2, 22, *r, .030, 'leather', HIDE, nu=9); _, g = pad(27, 43, *r, .030, 'leather', HIDE, nu=9)
    pad(47, 58, -.78, .78, .032, 'soft', SUEDE); 
    for z_ in (0,):
        c = surf(.036)[52, m // 2]; nrm = Vector((0, N2[52][1], N2[52][0])); badge(frame(c, (-1, 0, 0), nrm.cross(Vector((-1, 0, 0)))), .026)
    for sx in (-1, 1):  # harness: through the shoulder slots, down to a buckle
        c = surf(.0)[44, m // 2] + (sx * .078, 0, 0); box((c + (0, .0, .012))[:], (.060, .024, .018), 'metal', GOLD, r=.006)
        w = [Vector(surf(.0425)[i, m // 2]) + Vector((sx * f, 0, 0)) for i, f in ((43, .078), (38, .075), (32, .066), (26, .052), (21, .034), (18, .020))]
        sweep(spline([p[:] for p in w], 5), rounded([(-.022, -.0013), (.022, -.0013), (.022, .0013), (-.022, .0013)], .0006, 1), 'soft', EMBER, up=[(0, n_[1], n_[0]) for n_ in np.repeat(N2[[43, 38, 32, 26, 21]], 5, 0)] + [(0, N2[18][1], N2[18][0])])
    c = surf(.046)[17, m // 2]; lathe([(.026, -.006), (.028, .004), (.024, .010), (.010, .012), (0, .012)], 6, 'metal', TITAN, frame(c, (1, 0, 0), (0, N2[17][0] * -1, N2[17][1])), smooth=20)
    # runners
    for sx in (-1, 1): box((sx * .19, FLOOR + .10, .06), (.03, .20, .42), 'trim', 0x1c1d22, r=.008)


def seats():
    with gather() as g: seat(0)
    for sx in (1, -1): g.copy(Matrix.Translation((sx * EX, 0, 0)))
    for p in g: Part.all.remove(p)
    tube([(-.66, .86, -.47), (.66, .86, -.47)], .021, 'metal', GOLD, n=16)  # harness bar
    for sx in (-1, 1): tube(spline([(sx * .60, .20, -.48), (sx * .62, .86, -.47), (sx * .56, 1.27, -.46)], 5), .021, 'metal', GOLD, n=16)
    # window onto the engine
    out = rounded([(-.30, .93), (.30, .93), (.26, 1.20), (-.26, 1.20)], .04, 5); F = frame((0, 0, ZR + .004), (1, 0, 0), (0, 1, 0)); plate(out, .004, 'gloss', 0x0a0c11, F); tube([(x, y, ZR + .008) for x, y in out], .007, 'trim', 0x101114, n=8, closed=True)


# ------------------------------------------------------------------------------------------------ steering wheel
# Its own frame: x to the driver's right, y up the wheel, z towards the driver. The rim follows the same curve the
# game uses to place the hands (rimOut in js/solstice.js).

RR, TR, SQ, FLAT = .168, .018, 2.8, .77


def rim_out(th):
    s, c = math.sin(th), math.cos(th); k = (abs(s) ** SQ + abs(c) ** SQ) ** (-1 / SQ); x, y = RR * s * k, RR * c * k
    return x, max(y, -RR * FLAT)


def wheel():
    n, m = 168, 18; R = []
    for i in range(n):
        th = i * TAU / n; x, y = rim_out(th); xa, ya = rim_out(th - .002); xb, yb = rim_out(th + .002); l = math.hypot(xb - xa, yb - ya); nx, ny = -(yb - ya) / l, (xb - xa) / l
        phi = abs(math.atan2(math.sin(th), math.cos(th))); palm = math.exp(-((phi - 1.39) / .50) ** 2); thumb = math.exp(-((phi - 1.0) / .15) ** 2); r = TR * (.94 + .16 * palm); row = []
        for j in range(m):
            a = j * TAU / m; u = math.cos(a) * r - .0055 * thumb * (1 - math.cos(a)); v = math.sin(a) * r * (1.02 + .05 * palm)
            finger = -.0016 * palm * max(0, -math.sin(a)) * (1 + math.cos(phi * 26)) ; row.append((x + nx * (u + finger), y + ny * (u + finger), v))
        R.append(row)
    R = np.array(R + R[:1]); deg = lambda i: abs(math.degrees(math.atan2(math.sin((i + .5) * TAU / n), math.cos((i + .5) * TAU / n))))
    def zone(lo, hi, slot, col, grow=0):
        idx = [i for i in range(n) if lo <= deg(i) < hi]; runs = np.split(np.array(idx), np.where(np.diff(idx) > 1)[0] + 1)
        for run in runs: p = grid(R[run[0]:run[-1] + 2], slot, col, wrap=True, name='rim'); outward_ring(p, R)
    zone(0, 4.5, 'soft', EMBER); zone(4.5, 46, 'carbon', 0xffffff); zone(46, 130, 'leather', 0x24252b); zone(130, 181, 'carbon', 0xffffff)
    for d in (4.5, 46, 130):
        for sg in (-1, 1):
            i = int(round((d if sg > 0 else 360 - d) / 360 * n)) % n; c = R[i].mean(0); tube(c + (R[i] - c) * 1.012, .0012, 'metal' if d != 4.5 else 'soft', GOLD if d != 4.5 else INK, n=5, closed=True)
    for sg in (-1, 1):  # lacing on the inside of the grips
        pts = [R[int(round((a if sg > 0 else 360 - a) / 360 * n)) % n] for a in np.arange(49, 128, 2.1)]
        for q in pts:
            c = q.mean(0); a, b, d = [c + (q[k % m] - c) * 1.02 for k in (8, 9, 10)]; tube([a, b, d], .00072, 'soft', EMBER, n=4, caps=False)
    # two broad spokes and a split one below: carbon with gold edges
    for sg in (-1, 1):
        L = [(.030, .020, -.046, .000), (.062, .018, -.040, .004), (.095, .016, -.034, .006), (.128, .017, -.030, .004), (.150, .026, -.036, .000), (.160, .034, -.044, -.003)]
        rows = [[(sg * x, y, z + dz) for y, dz in ((t, -.004), (t - .004, .006), (t - .012, .009), ((t + b) / 2, .0105), (b + .012, .009), (b + .004, .006), (b, -.004), (b + .008, -.013), ((t + b) / 2, -.015), (t - .008, -.013))] for x, t, b, z in L]
        outward(grid(np.array([spline(np.array(rows)[:, j], 3) for j in range(10)]).transpose(1, 0, 2), 'carbon', 0xffffff, wrap=True, name='spoke'))
        for k in (1, 5): tube(spline(np.array(rows)[:, k], 3) + (0, 0, .001), .0016, 'metal', GOLDL, n=6)
        # thumb pod: rocker, scroll drum, two keys
        P = Matrix.Translation((sg * .103, -.008, .0165)) @ Matrix.Rotation(sg * -.10, 4, 'Y') @ Matrix.Rotation(sg * .06, 4, 'Z')
        plate(rounded([(-.036, -.021), (.036, -.021), (.036, .021), (-.036, .021)], .010), .006, 'gloss', PIANO, P @ Matrix.Translation((0, 0, -.003)), r=.0016, seg=3)
        plate(rounded([(-.0375, -.0225), (.0375, -.0225), (.0375, .0225), (-.0375, .0225)], .011), .004, 'metal', TITAN, P @ Matrix.Translation((0, 0, -.004)), r=.001)
        lathe([(.0060, -.0095), (.0072, -.0085), (.0072, .0085), (.0060, .0095), (0, .0095)], 22, 'metal', GOLD, P @ place((0, 0, .003), ry=PI / 2), shape=lambda a: 1 + .05 * (round(a * 22 / TAU) % 2), smooth=10)
        for k in (-1, 1):
            K = P @ Matrix.Translation((k * .0225, 0, .003)); plate(rounded([(-.0095, -.014), (.0095, -.014), (.0095, .014), (-.0095, .014)], .004), .0026, 'trim', 0x1d1e24, K, r=.0008)
            plate([(-.0042, .0055), (.0042, .0055), (.0042, .0067), (-.0042, .0067)], .0004, 'glow', 0xeceff3, K @ Matrix.Translation((0, 0, .0026))); 
            if k > 0: plate([(-.0006, .0019), (.0006, .0019), (.0006, .0103), (-.0006, .0103)], .0004, 'glow', 0xeceff3, K @ Matrix.Translation((0, 0, .0026)))
            plate([(-.0036, -.0085), (.0036, -.0085), (0, -.0040)], .0004, 'glow', GLOW, K @ Matrix.Translation((0, 0, .0026)))
        # lower rotary and round key
        Kn = Matrix.Translation((sg * .066, -.055, .006))
        lathe([(.0205, -.016), (.0205, .000), (.018, .003)], 28, 'gloss', PIANO, Kn)
        if sg > 0: knurl(Kn @ Matrix.Translation((0, 0, .001)), .0128, .014)
        else:
            lathe([(.0135, .001), (.0135, .006), (.0115, .0085), (0, .0085)], 28, 'soft', 0xc42312, Kn); lathe([(.0165, .002), (.0165, .005), (.0140, .005)], 28, 'metal', STEEL, Kn)
            plate([(-.0008, .001), (.0008, .001), (.0008, .0065), (-.0008, .0065)], .0004, 'glow', 0xffffff, Kn @ Matrix.Translation((0, 0, .0085)))
        yb = rim_out(PI)[1]; q = spline([(sg * .030, -.050, -.004), (sg * .026, -.078, -.004), (sg * .030, -.100, -.003), (sg * .044, yb + .010, -.002)], 6)
        sweep(q, rounded([(-.0085, -.006), (.0085, -.006), (.0085, .005), (-.0085, .005)], .002, 2), 'metal', TITAN, up=(0, 0, 1)); tube(q + (0, 0, .0058), .0014, 'metal', GOLDL, n=6)
    # hub: a hexagon cushion in hide with the badge
    hexa = lambda r, z, k=.82: [(r * math.cos(a) * h_, r * math.sin(a) * h_ * k - .012, z) for a in np.linspace(0, TAU, 60, endpoint=False) for h_ in [min(1.0, .915 / math.cos((a % (TAU / 6)) - TAU / 12)) if False else (1 / (abs(math.cos(3 * (a - TAU / 12))) * .10 + .95))]]
    outward(grid(np.array([hexa(r, z) for r, z in ((.050, -.050), (.066, -.026), (.067, .000), (.064, .010), (.058, .016), (.046, .0195), (.028, .021), (.002, .0215))]), 'leather', 0x1c1d22, wrap=True, name='hub'))
    tube(hexa(.0655, .0065), .0020, 'metal', GOLD, n=6, closed=True); s_ = np.array(hexa(.0545, .0180)); stitch(np.concatenate([s_, s_[:1]]), (0, 0, 1), EMBER, gap=.0062, ln=.0042)
    badge(Matrix.Translation((0, -.012, .0215)), .0215)
    # housing for the shift lights at the top of the rim
    arc = [(rim_out(t)[0] * .872, rim_out(t)[1] - TR - .0085 - abs(t) * .003, .001) for t in np.linspace(-.46, .46, 15)]
    sweep(arc, rounded([(-.0080, -.0065), (.0080, -.0065), (.0080, .0045), (-.0080, .0045)], .003, 3), 'gloss', PIANO, up=(0, 0, 1))


def outward_ring(p, R):
    """Faces of a piece of the rim look away from the rim's own middle line."""
    s = 0
    C = R.mean(1)
    for f in p.F:
        a, b, c = p.V[f[0]], p.V[f[1]], p.V[f[2]]; m_ = (a + b + c) / 3; o = C[np.argmin(((C - m_) ** 2).sum(1))]; s += np.dot(np.cross(b - a, c - a), m_ - o)
    if s < 0: p.F = [f[::-1] for f in p.F]


def paddle(sg):
    """A long carbon blade fixed to the column (origin: its pivot, see js/solstice.js)."""
    out = rounded([(-.012, -.070), (.022, -.052), (.036, .010), (.030, .100), (.010, .128), (-.010, .100), (-.014, .0)], [.008, .02, .05, .02, .012, .02, .03], 4)
    if sg < 0: out = [(-x, y) for x, y in out][::-1]
    M = Matrix.Translation((sg * .008, -.005, 0)); plate(out, .0055, 'carbon', 0xffffff, M, r=.0016, seg=3); tube([(M @ Vector((x, y, .0030)))[:] for x, y in out], .0016, 'metal', GOLD, n=6, closed=True)
    F = M @ Matrix.Translation((sg * .012, .092, .0056)); plate([(-.0055, -.0009), (.0055, -.0009), (.0055, .0009), (-.0055, .0009)], .0006, 'glow', GLOW, F)
    if sg > 0: plate([(-.0009, -.0055), (.0009, -.0055), (.0009, .0055), (-.0009, .0055)], .0006, 'glow', GLOW, F)


def cabin():
    """Everything that stays still."""
    dash(); pod(); tablet(); console(); roof(); floor(); seats()
    with gather() as d: door()
    d.mirror()
