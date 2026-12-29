"""The airport south of 17th Street: terminal, tower, garage, hangars of the private jets, a jet of its own."""
from city_port_kit import *
from city_port_ships import WINDOW, deck_wall
from city_port_works import beam
from city_west_kit import facade, row, railing, ac, side

SKYW, SEA, CORAL = 0xf2f1ea, 0x1f8f9a, 0xff6a55


def tail_logo(kind, col, c2, y, z, s=1):
    pass


@thing('air_terminal', reach=2)
def air_terminal():
    """One hall of the terminal, 72 x 30 m: a roof like a gull's wing over a wall of glass, front (+z) to the aprons; the kerb side is alike."""
    l = lv(); w, d = 36, 15; n = pick(14, 8, 5); Y = lambda z: 11.5 + 4.5 * abs(z / d) ** 1.6
    bx(-w, w, 0, 4.4, -d + 1, d - 1, 'concrete', 0xdcd6c8, 'bt')
    for s in (1, -1):
        with at(0, 0, 0, ry=0 if s > 0 else PI):
            qd((-w, 4.9, d), (w, 4.9, d), (w, 14.6, d), (-w, 14.6, d), 'room' if l else 'room', WINDOW, uv=(0, 0, 18, 2), seed=.3)
            bx(-w, w, 4.3, 4.95, d - 1.1, d + .5, 'paint', SKYW); bx(-w, w, 14.4, 15.6, d - .1, d + .2, 'paint', SEA, 'kb')
            if l: [bx(x - .14, x + .14, 4.9, 14.6, d - .02, d + .34, 'paint', SKYW, 'ktb') for x in np.linspace(-w + .2, w - .2, 19 if l == 2 else 10)]; bx(-w, w, 9.6, 9.95, d, d + .3, 'paint', SKYW, 'klr')
            if l: [bx(x - 1.8, x + 1.8, .1, 3.2, d - 1, d - .9, 'metal', 0x9aa2a6 if i % 3 else 0x2a2d31, 'k') for i, x in enumerate(range(-32, 33, 8))]; [lamp_box(x, 4.15, d - .3, 1.6, .1, .3, 0xffe2b0) for x in range(-32, 33, 8)]
    Z = np.linspace(d + 5, -d - 5, n * 2 + 1); P = [(z, Y(max(-d, min(d, z))) + .3 + (abs(z) - d) * .28 * (abs(z) > d)) for z in Z]
    for (z0, y0), (z1, y1) in zip(P, P[1:]): qd((-w - 1.5, y0 + .8, z0), (w + 1.5, y0 + .8, z0), (w + 1.5, y1 + .8, z1), (-w - 1.5, y1 + .8, z1), 'metal', 0xf4f4ee); qd((-w - 1.5, y1, z1), (w + 1.5, y1, z1), (w + 1.5, y0, z0), (-w - 1.5, y0, z0), 'wood' if l else 'paint', 0xd8b98c)
    for s in (1, -1): z, y = P[0]; bx(-w - 1.5, w + 1.5, y, y + .8, s * z - .05, s * z + .05, 'paint', SEA)
    for s in (-1, 1):  # ends
        V = [(s * (w + 1.5), y + e, z) for e, L in ((0, P), (.8, P)) for z, y in L]; m = len(P); F = [(i, i + 1, m + i + 1, m + i) for i in range(m - 1)]; face('paint', SKYW, V, F if s < 0 else [f[::-1] for f in F]); [None for _ in ()]
        P2 = [(z, y) for z, y in P if abs(z) <= d + .01] ; V = [(s * w, 4.4, d), (s * w, 4.4, -d)] + [(s * w, y + .1, z) for z, y in P2[::-1]]; face('room', WINDOW, V if s > 0 else V[::-1], [tuple(range(len(V)))], uv=[(v[2] / 4, v[1] / 5) for v in (V if s > 0 else V[::-1])])


@thing('air_tower', reach=1.6)
def air_tower():
    """The control tower, 52 m: a slim stem of three fins, a cab like a flower."""
    l = lv(); n = pick(20, 12, 8)
    turn([(3.1, 0), (2.5, 12), (2.3, 38)], n, 'concrete', 0xf0ebe0, cap='', smooth=60)
    for a in (0, TAU / 3, TAU * 2 / 3): c, s = math.cos(a), math.sin(a); [beam((c * r0, y0, s * r0), (c * r1, y1, s * r1), .7, 1.3, SEA) for (r0, y0), (r1, y1) in (((6.2, 0), (2.9, 20)), ((2.9, 20), (3.6, 39)))]
    turn([(2.4, 37), (5.6, 41.5), (5.9, 42.6), (5.9, 43.4)], n, 'paint', SKYW, cap='t', smooth=30); turn([(5.0, 43.4), (6.1, 47.2)], n, 'glass', 0x16262c, cap='', smooth=30); turn([(6.9, 47.2), (7.0, 47.8), (3, 48.9)], n, 'paint', SKYW, cap='tb', smooth=30)
    if l: [beam((math.cos(a) * 5.05, 43.4, math.sin(a) * 5.05), (math.cos(a) * 6.15, 47.2, math.sin(a) * 6.15), .12, .12, SKYW) for a in np.linspace(0, TAU, 11)[:-1]]; pipe([(math.cos(a) * 6.3, 44.4, math.sin(a) * 6.3) for a in np.linspace(0, TAU, 17)[:-1]], .05, 'metal', 0xc8ccce, 3, closed=True)
    if l: [qd(*[(math.cos(b) * (2.62 - y * .006), y + h, math.sin(b) * (2.62 - y * .006)) for b, h in ((.95, 0), (.62, 0), (.62, 2), (.95, 2))], 'room', WINDOW, uv=(0, y, 1, y + 1)) for y in range(6, 36, 5)]
    rod((0, 48.9, 0), (0, 55, 0), .12, 'metal', 0xd84030, 6); ball(1.8, 49.6, 0, .8, 'paint', 0xffffff, 9, 6); lamp_box(0, 55, 0, .5, .6, .5, 0xff3a28); lamp_box(0, 47.0, 0, 7, .06, 7, 0x6fd0c0)
    bx(-11, 11, 0, 5.2, -7, 7, 'plaster', 0xf0ebe0, 'b') if False else None; bx(-10, 10, 0, 4.6, 2.4, 12, 'plaster', 0xf0ebe0, 'b'); qd((-9, 1, 12.02), (9, 1, 12.02), (9, 3.4, 12.02), (-9, 3.4, 12.02), 'room', WINDOW, uv=(0, 0, 6, 1)); bx(-10.4, 10.4, 4.6, 5.1, 2, 12.6, 'paint', SEA)


@thing('air_garage', reach=1.8)
def air_garage():
    """Rental cars, five open decks, 74 x 34 m; a drum of ramps at the right end; planted ledges. Front +z."""
    l = lv(); w, d, h = 37, 17, 3.3
    for k in range(6):
        y = k * h; bx(-w, w, y - .35, y, -d, d, 'concrete', 0xcfc9bc) if k else None; top = 1.05
        for z in (d, -d): bx(-w, w, y, y + top, z - .12 if z > 0 else z, z if z > 0 else z + .12, 'concrete', SKYW if k % 2 else 0xe4ddcc, 'b')
        for x in (-w, w): bx(x if x < 0 else x - .12, x + .12 if x < 0 else x, y, y + top, -d, d, 'concrete', 0xe4ddcc, 'b')
        if k < 5:
            bx(-w + 1.2, w - 1.2, y + .1, y + h - .5, -d + 3.5, d - 3.5, 'concrete', 0x4b4a4c, 'tb') if l == 0 else [bx(x - .3, x + .3, y, y + h, z - .3, z + .3, 'concrete', 0xc4beb2, 'tb') for x in np.linspace(-w + .6, w - .6, 10 if l == 2 else 6) for z in ((-d + .5, d - .5) if l == 1 else (-d + .5, 0, d - .5))]
            l and [lamp_box(x, y + h - .5, z, 3, .1, .3, 0xeaf6ff) for x in np.linspace(-w + 6, w - 6, 6) for z in (-7, 7)]
            if l: [bx(x - .9, x + .9, y + .2, y + 1.45, d - 5.4, d - 1.2, 'paint', (0xf4f4f0, 0xd8432c, 0x2a6fb0, 0x3a3e44, 0xf0b030, 0x9aa2a6)[int(hashy(i, k, 2) * 6)], 'b') or bx(x - .8, x + .8, y + 1.45, y + 1.95, d - 4.6, d - 2.2, 'glass', 0x141c24, 'b') for i, x in enumerate(np.linspace(-w + 3, w - 3, 24)) if hashy(i, k, 7) > .35]
    n = pick(24, 14, 8); [turn([(8.5, k * h - .35 if k else 0), (8.5, k * h + 1.05)], n, 'concrete', SKYW, w + 7, 0, cap='') for k in range(6)]; turn([(6.8, 0), (6.8, 5 * h)], n, 'concrete', 0x57565a, w + 7, 0, cap='t')
    for x in np.linspace(-w + 4, w - 4, 7 if l else 0): bx(x - .5, x + .5, 0, 19.4, d, d + .5, 'paint', (CORAL, 0xffb52e, SEA)[int(x) % 3], 'bk')
    bx(-w - 3.2, -w, 0, 21, -4, 4, 'plaster', SEA, 'b'); qd((-w - 3.22, 1, -2.6), (-w - 3.22, 1, 2.6), (-w - 3.22, 20, 2.6), (-w - 3.22, 20, -2.6), 'room', WINDOW, uv=(0, 0, 2, 6)); qd((-w - 2.8, 1, 4.02), (-w - .4, 1, 4.02), (-w - .4, 20, 4.02), (-w - 2.8, 20, 4.02), 'room', WINDOW, uv=(0, 0, 1, 6)); lv() and (bx(-10.5, 10.5, 17.0, 20.2, d + .1, d + .5, 'paint', SEA), words('RENTAL CARS', 2.2, 'sign', 0xffe6b8, 0, 18.6, d + .52, .15, res=1))


def bizjet(name, L, span, wing_z, stripe, stripe2, doc):
    @thing(name, reach=1)
    def f():
        l = lv(); n = pick(14, 9, 6); r = L * .052; y0 = r + 1.15; prof = [(-.5, .10, .72), (-.40, .50, .42), (-.26, .92, .08), (-.1, 1, 0), (.26, 1, 0), (.36, .86, -.05), (.44, .55, -.28), (.49, .16, -.52)]
        if l == 0: prof = prof[::2] + prof[-1:]
        R = [[(math.cos(a) * r * k, y0 + r * e + math.sin(a) * r * k, z * L) for a in [i / n * TAU for i in range(n)]] for z, k, e in prof]; loft(R, 'paint', 0xffffff, tint=1, smooth=60)
        for s in (-1, 1):  # belly stripe, windows, wings, engines
            a0 = -.5; l and skin([(s * math.cos(a0) * r * 1.012, y0 + math.sin(a0) * r * 1.012, z * L) for z in ((.27, -.12) if s > 0 else (-.12, .27))], [(s * math.cos(-.15) * r * 1.012, y0 + math.sin(-.15) * r * 1.012, z * L) for z in ((.27, -.12) if s > 0 else (-.12, .27))], 'paint', stripe)
            if l: [ball(s * r * .985, y0 + r * .26, z * L, .24, 'glass', 0x141c24, 7, 4, (.2, 1, .8)) for z in np.linspace(-.06, .22, 6)]
            yw = y0 - r * .78; W = [(r * .5, wing_z * L + L * .10, wing_z * L - L * .11), (span / 2, wing_z * L - L * .10, wing_z * L - L * .145)]
            P = lambda t, zz: (s * (W[0][0] + (W[1][0] - W[0][0]) * t), yw + t * span * .035, zz); up = [P(0, W[0][1]), P(1, W[1][1]), P(1, W[1][2]), P(0, W[0][2])]; q = [(x, y + .10, z) for x, y, z in up]; lo = [(x, y - .08, z) for x, y, z in up]
            qd(*(q if s > 0 else q[::-1]), 'metal', 0xe4e6e4); qd(*(lo[::-1] if s > 0 else lo), 'metal', 0xc0c4c4); e = [lo[0], lo[1], q[1], q[0]]; qd(*(e[::-1] if s > 0 else e), 'metal', 0xd8dcdc)
            t = up[1]; v = [(t[0], t[1], t[2]), (t[0], t[1], up[2][2]), (t[0] + s * .25, t[1] + 1.1, up[2][2] - .4), (t[0] + s * .25, t[1] + 1.1, up[2][2] + .3)]; qd(*v, 'paint', stripe2, both=True)
            ex, ey, ez = s * r * 1.75, y0 + r * .55, -L * .27; rod((ex, ey, ez - L * .06), (ex, ey, ez + L * .065), r * .48, 'paint', 0xffffff, pick(12, 8, 5), r * .5, tint=1); lv() and turn_z(ex, ey, ez + L * .066, r * .42, 0x1c1f24); bx(*sorted((s * r * .8, ex)), ey - .1, ey + .1, ez - .7, ez + .7, 'paint', 0xffffff, tint=1)
            yt = y0 + r * .6 + L * .135; h = [(0, yt, -L * .455), (s * span * .17, yt + .1, -L * .5), (s * span * .17, yt + .1, -L * .53), (0, yt, -L * .52)]; qd(*h, 'paint', stripe2, both=True)
            rod((s * r * 1.6, 0.3, wing_z * L - L * .06), (s * r * 1.6, yw, wing_z * L - L * .06), .09, 'metal', 0x9aa2a6, 5); rod((s * r * 1.6 - .14, .38, wing_z * L - L * .06), (s * r * 1.6 + .14, .38, wing_z * L - L * .06), .38, 'rubber', 0x17181b, pick(10, 7, 4), cap=True)
        F = [(0, y0 + r * .5, -L * .34), (0, y0 + r * .6, -L * .47), (0, y0 + r * .6 + L * .14, -L * .525), (0, y0 + r * .6 + L * .14, -L * .45)]
        for s in (-1, 1): V = [(s * .1, y, z) for _, y, z in F]; qd(*(V if s > 0 else V[::-1]), 'paint', stripe, both=False)
        qd(*[(x, y0 + r * yy, z * L) for x, yy, z in ((-r * .52, .92, .345), (r * .52, .92, .345), (r * .40, .30, .425), (-r * .40, .30, .425))][::-1], 'glass', 0x141c24); rod((0, .3, .36 * L), (0, y0 - r * .8, .36 * L), .08, 'metal', 0x9aa2a6, 5); rod((-.2, .3, .36 * L), (.2, .3, .36 * L), .3, 'rubber', 0x17181b, pick(10, 7, 4), cap=True)
        if l == 2: beam((r * .9, y0 - r * .5, .30 * L), (r + 1.0, .1, .30 * L), .8, .12, 0xd8dcdc); [cb(r + .0 + i * .32, .25 + (2 - i) * .42, .30 * L, .3, .06, .7, 'metal', 0x5a6066) for i in range(3)]
        lamp_box(0, y0 + r * .6 + L * .145, -L * .49, .15, .15, .2, 0xff3a28)
    f.__doc__ = doc
def turn_z(x, y, z, r, col): n = pick(12, 8, 5); face('metal', col, [(x + math.cos(a) * r, y + math.sin(a) * r, z + .02) for a in np.linspace(0, TAU, n + 1)[:-1]], [tuple(range(n))])


bizjet('biz_a', 20, 20, -.02, 0x1f4f7a, 0x1f4f7a, 'A private jet, 20 m. Tint: the body.'); bizjet('biz_b', 29, 29, -.02, 0xb8954a, 0x2a2d33, 'A long-range private jet, 29 m. Tint: the body.')


@thing('fbo', reach=1.5)
def fbo():
    """The lounge of the private jets, 34 x 14 m: white slabs, a glass corner, a canopy big enough to park a jet's nose under. Front +z."""
    l = lv(); bx(-17, 17, 0, .25, -7, 8, 'stone', 0xd8d0c0, 'b'); bx(-17, 17, 3.9, 4.6, -7.2, 7.4, 'paint', SKYW); bx(-10, 14, 7.7, 8.4, -6.6, 5.6, 'paint', SKYW)
    for y0, y1, x0, x1, z0, z1 in ((.25, 3.9, -16, 16, -6.4, 6), (4.6, 7.7, -9, 13, -6, 4.6)):
        P = [(x0, z1), (x1, z1), (x1, z0), (x0, z0), (x0, z1)]; ring_wall(P, y0, y1, 'room', WINDOW, bay=2.6, seed=y0 * .1 % 1); l and [bx(x - .06, x + .06, y0, y1, z1, z1 + .1, 'metal', 0x2a2d31, 'ktb') for x in np.arange(x0, x1 + .1, 2.66)]
    bx(-17, -12, 0, 5.6, -7.1, 6.6, 'stone', 0xc8b48c, 'b'); bx(-3, 9, 4.7, 5.1, 6, 17, 'paint', SKYW); [rod((x, 0, 16), (x, 4.7, 16), .22, 'paint', SKYW, pick(9, 6, 4)) for x in (-2, 8)]; [lamp_box(x, 4.62, z, .5, .08, .5) for x in (0, 3, 6) for z in (9, 14)]; lamp_box(0, 3.84, 6.9, 30, .06, .1, 0xffe2b0)
    l and [ac(x, 8.4, -2) for x in (-4, 2, 8)]; words('GULFSTAR AVIATION', 1.1, 'sign', 0xffffff, 3, 8.05 + .75, 5.4, .12, res=1)
@thing('biz_hangar', reach=1.5)
def biz_hangar():
    """A hangar with a round roof, 42 x 34 m, its doors half open on a lit hall. Front +z. Tint: the walls."""
    l = lv(); w, d = 21, 17; n = pick(14, 9, 5); A = [(-math.cos(a) * w, 9 + math.sin(a) * 5) for a in np.linspace(0, PI, n + 1)]
    skin([(x, y, d) for x, y in A], [(x, y, -d) for x, y in A], 'metal', 0xe4e6e0, smooth=60); [face('metal', 0xffffff, [(x, y, s * d) for x, y in (A if s < 0 else A[::-1])], [tuple(range(n + 1))], tint=1) for s in (-1, 1)]
    for s in (-1, 1): bx(*sorted((s * w, s * (w - .4))), 0, 9, -d, d, 'metal', 0xffffff, 'b', tint=1); [bx(*sorted((s * (11 + i * 5), s * (11 + i * 5 + 5))), 0, 8.8, d - .3 - i * .35, d - i * .35, 'metal', shade(0xffffff, .94 - i * .05), 'b', tint=1) for i in range(2)]
    bx(-w, w, 0, 9, -d, -d + .3, 'metal', 0xffffff, 'b', tint=1); bx(-w, w, 8.6, 9.3, d - .5, d + .2, 'paint', SEA); qd((-11, .05, d), (11, .05, d), (11, .05, -d + .4), (-11, .05, -d + .4), 'concrete', 0xd4d4ce); qd((-11, 0, -d + .5), (11, 0, -d + .5), (11, 8.6, -d + .5), (-11, 8.6, -d + .5), 'lamp', 0x8a7a5a)
    for W2, o in ((w, dict(x=0, y=0, z=-d, ry=PI)), (d, dict(x=w, y=0, z=0, ry=PI / 2)), (d, dict(x=-w, y=0, z=0, ry=-PI / 2))):  # the other three walls: a strip of windows, a stripe, doors with a lamp over each
        with at(o['x'], 0, o['z'], ry=o['ry']):
            qd((-W2 + 2, 5.2, .04), (W2 - 2, 5.2, .04), (W2 - 2, 6.8, .04), (-W2 + 2, 6.8, .04), 'room', WINDOW, uv=(0, 0, round(W2 / 2.2), 1), seed=.37); bx(-W2, W2, 7.6, 8.3, 0, .05, 'paint', SEA, 'k')
            if l: [bx(x - .06, x + .06, 5.2, 6.8, .04, .12, 'metal', 0xc8ccc8, 'k') for x in np.linspace(-W2 + 2, W2 - 2, 9 if l == 2 else 5)]; [(bx(x - .7, x + .7, 0, 2.3, 0, .06, 'paint', 0x2f5a68, 'k'), lamp_box(x, 2.9, .2, .5, .2, .3, 0xffe2b0)) for x in (-W2 * .6, W2 * .55)]; bx(-3, 3, 0, 4.2, 0, .05, 'metal', 0xb4bcbc, 'k')
    l and [lamp_box(x, 8.4, z, 3, .1, .4, 0xfff0d0) for x in (-7, 0, 7) for z in (-8, 2, 10)]


@thing('heli', sea=True, reach=1)
def heli():
    """The Coast Guard's helicopter, orange with a white band; the rotor is a mover of its own."""
    l = lv(); n = pick(12, 8, 5); O = 0xf0562a; S = [(-6.8, .18, .9), (-3.2, .42, .55), (-1.4, 1.12, 0), (1.2, 1.2, 0), (2.7, .95, -.12), (3.7, .3, -.42)]
    loft([[(math.cos(a) * 1.05 * k, 2.0 + e + math.sin(a) * 1.2 * k, z) for a in [i / n * TAU for i in range(n)]] for z, k, e in S], 'paint', O, smooth=60); bx(-1.28, 1.28, 1.4, 2.5, -.9, -.1, 'paint', 0xf4f4f0, 'tb'); bx(-1.30, 1.30, 2.0, 2.7, .1, 1.1, 'glass', 0x141c24, 'tbfk'); qd((-.75, 3.05, 1.9), (.75, 3.05, 1.9), (.55, 1.9, 3.5), (-.55, 1.9, 3.5), 'glass', 0x141c24)
    beam((0, 2.8, -6.2), (0, 4.6, -7.4), .15, 1.1, O); bx(-1.4, 1.4, 2.9, 3.0, -6.4, -5.7, 'paint', O); rod((0, 3.0, 0), (0, 3.9, 0), .3, 'metal', 0x4a5056, 7); [rod((s * 1.1, .4, -1), (s * 1.1, 1.4, -1), .12, 'metal', 0x4a5056, 5) for s in (-1, 1)]; [rod((s * 1.1 - .15, .35, z), (s * 1.1 + .15, .35, z), .35, 'rubber', 0x17181b, pick(9, 6, 4), cap=True) for s in (-1, 1) for z in (-1, 2.2)]; lamp_box(0, .85, 1.8, .4, .2, .4)
@thing('rotor', sea=True)
def rotor(): [beam((0, 0, 0), (math.cos(a) * 6.6, 0, math.sin(a) * 6.6), .34, .05, 0x2a2d31, 'metal') for a in (0, PI / 2, PI, PI * 1.5)]
