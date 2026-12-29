"""What lifts the Tempo 88: four lift rings let into the floor between the wheels, fed by copper pipes from a spine along the middle. From the road the car
looks as it was sold; the rings are seen when it is in the air."""
from kit.parts import *

COPPER, PALE, DARK, GLOW = 0xb87040, 0x9ea3a1, 0x15191b, 0x9fe8ff
RINGS = [(.400, .480, .180), (.400, -.500, .180)]                     # x, z, radius, left side
Y = S.CLEAR - .003                                                   # just under the floor


def down(x, z, y=Y): M = frame((x, y, z), (1, 0, 0), (0, 0, 1)); return M if M.col[2][1] < 0 else frame((x, y, z), (-1, 0, 0), (0, 0, 1))


def ring(x, z, r):
    M = down(x, z); n = sides(r)
    turned([(r, -.004), (r, .006), (r * .97, .011), (r * .90, .011), (r * .88, .005)], 'metal', COPPER, M, n, name='lift ring')
    turned([(r * .88, .005), (r * .865, .009), (r * .80, .009), (r * .785, .004)], 'head', [0x2a6f8f, GLOW, GLOW, 0x2a6f8f], M, n, name='lift glow')
    turned([(r * .785, .004), (r * .74, .008), (r * .70, -.001)], 'metal', PALE, M, n, name='lift ring'); turned([(r * .70, -.001), (r * .26, -.002)], 'trim', DARK, M, n, name='lift disc')
    turned([(r * .26, -.002), (r * .25, .008), (r * .18, .013), (.0004, .015)], 'metal', COPPER, M, n, name='lift hub')
    k = S.pick(8, 14, 22); X = np.array(M.to_3x3()); o = np.array(M.translation); V, F = [], []
    for i in range(k):
        a = TAU * i / k; j = len(V)
        for f, h, t in ((.27, .001, 0), (.69, .001, .34), (.69, .007, .40), (.27, .007, .08)): V.append(o + X @ np.array((math.cos(a + t) * r * f, math.sin(a + t) * r * f, h)))
        F += [(j, j + 1, j + 2, j + 3), (j + 3, j + 2, j + 1, j)]
    Part(np.array(V), F, 'metal', PALE, name='lift vanes')


def build(s, c):
    for q in RINGS: ring(*q)
    for x, r in ((.060, .012), (.110, .008)):                          # pipes along the spine, bending out to each ring
        for X, z, R in RINGS:
            e = 1 if z > 0 else -1; path = [(x, Y - .010, 0), (x, Y - .010, z - e * .16), (x + .04, Y - .010, z - e * .05), (X - R - .002, Y - .008, z)]
            tube(spline([Vector(p) for p in path], S.pick(3, 6, 12)), r, 'metal', COPPER if r > .01 else PALE, n=S.pick(6, 10, 18), name='lift pipes')


def middle(s, c):
    box((0, Y - .008, 0), (.250, .020, 1.24), 'trim', 0x1c1e20, r=.008, seg=S.pick(1, 2, 3), name='spine')
    if S.LEVEL: [box((0, Y - .018, z), (.262, .007, .022), 'metal', PALE, r=.002, seg=1, name='spine straps') for z in np.linspace(-.54, .54, 6)]
