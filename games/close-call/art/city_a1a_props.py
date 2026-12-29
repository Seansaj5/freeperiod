"""Things along A1A: sea walls, docks and boats, the fishing pier, lifeguard towers, dunes, kites, food trucks, tennis courts, lamps."""
from city_a1a_kit import *
from city_a1a_town import tube, star, TEAL, CORAL, LEMON, MINT, PINK

PILE, PLANK = 0x8a7458, 0xb39a74


@model('seawall')
def seawall():
    """Ten metres of sea wall: concrete panels, a cap, fenders. Its top is y 0, its face z = 0 looks at the water."""
    bx(-5, 5, -5, -.3, -.4, 0, 'concrete', 0xb8b0a0, 'lrkb'); slab(-5, 5, -.3, .06, -.95, .22, 'concrete', 0xe2dccc, .03, 'lrb'); lv() and bx(-5, 5, -3.35, -2.75, 0, .012, 'concrete', 0x5a5a44, 'lrkb')
    if lv(): [bx(x - .16, x + .16, -4.6, -.3, 0, .26, 'concrete', 0xc6beae, 'kb') for x in (-3.34, 0, 3.34)]
    if lv() == 2: [bx(x - .2, x + .2, -2.0, -.7, .1, .34, 'rubber', 0x1c1d20, 'k') for x in (-1.7, 1.7)]


def piles(P, y0, y1, r=.17, col=PILE):
    n = 7 if lv() == 2 else 4
    for x, z in P: cyl(x, z, y0, y1, r, n, 'wood', col); lv() and cyl(x, z, y1, y1 + .12, r * 1.08, n, 'paint', 0xf2f2ee, .02)


@model('dock')
def dock():
    """A finger dock with a T at the end, 22 long, running out along +z from the wall. Its deck is at y 0."""
    slab(-1.1, 1.1, -.16, 0, 0, 22, 'deck', PLANK, .02); slab(-6, 6, -.16, 0, 19.4, 22, 'deck', PLANK, .02); lv() and bx(-1.05, 1.05, -.4, -.16, 0, 22, 'wood', shade(PILE, .8), 't'); piles([(s * 1.25, z) for s in (-1, 1) for z in (2, 8.5, 15)] + [(s * 6.1, z) for s in (-1, 1) for z in (19.6, 21.8)], -5, .9); lv() and [(cb(1.0, 0, z, .22, .95, .22, 'paint', 0xf4f4f0, 'b'), cb(1.0, .78, z, .24, .1, .24, 'lamp', WARM)) for z in (5, 12, 19)]


@model('pontoon')
def pontoon():
    """A marina pontoon 40 long along +z with berths on both sides, power posts and lamps. Deck at y 0."""
    slab(-1.4, 1.4, -.35, 0, 0, 40, 'deck', 0xc6b290, .02); fing = (6, 15, 24, 33); [slab(*sorted((s * 1.4, s * 11)), -.3, -.02, z - .45, z + .45, 'deck', 0xc6b290, .02) for s in (-1, 1) for z in fing]; piles([(s * 11, z) for s in (-1, 1) for z in fing] + [(s * 1.6, z) for s in (-1, 1) for z in (1.5, 19.5, 38.5)], -5, 2.2, .2)
    lv() and [(cb(s * 1.15, 0, z + 1, .26, .9, .26, 'paint', 0xf4f4f0, 'b'), cb(s * 1.15, .74, z + 1, .28, .12, .28, 'lamp', COOL)) for s in (-1, 1) for z in fing]


@model('ketch')
def ketch():
    """A tall-masted yacht, 26 m, sails furled, lights in the rigging. Waterline at y 0, bow along +z."""
    n = 9 if lv() == 2 else 6; R = []
    for z, w, h, k in ((-12, 1.5, 1.45, .55), (-8, 2.5, 1.35, .75), (0, 3.0, 1.35, .9), (7, 2.1, 1.6, .7), (11, .9, 1.9, .35), (13.4, .06, 2.15, -1.6)): R.append([(math.sin(a) * w, h if abs(abs(a) - PI / 2) < .01 else h - (h + k) * math.cos(a) ** .6, z) for a in np.linspace(-PI / 2, PI / 2, n)])
    R = np.array(R); loft(R, 'paint', 0x1c3560, closed=False, caps=False, smooth=60); loft(R[:, ::-1], 'paint', 0x1c3560, closed=False, caps=False, smooth=60) if False else None; m = len(R); face('deck', 0xc8a878, np.concatenate([R[:, 0], R[:, -1]]), [(i, i + 1, m + i + 1, m + i) for i in range(m - 1)]); face('deck', 0xc8a878, np.concatenate([R[:, 0], R[:, -1]]), [(m + i, m + i + 1, i + 1, i) for i in range(m - 1)]) if False else None; face('paint', 0x1c3560, R[0], [tuple(range(n))[::-1], tuple(range(n))])
    bx(-1.5, 1.5, 1.35, 2.15, -5.5, 3, 'paint', 0xfaf8f4, 'b'); lv() and [qd(*[(s * 1.52, y, z) for y, z in ((1.6, -5 * s), (1.6, 2.6 * s), (1.95, 2.6 * s), (1.95, -5 * s))][::1], 'glass', 0x1a2428) for s in ()]; bx(-1.1, 1.1, 1.4, 2.0, -10, -6.5, 'wood', 0x8a5a34, 'b')
    for z, H in ((2.2, 31), (-7.8, 22)):
        cyl(0, z, 1.4, H, .15, 6 if lv() else 4, 'metal', 0xf2f2ee, .08); bx(-.07, .07, 3.2, 3.4, z - 7 if z > 0 else z - 4.6, z, 'metal', 0xf2f2ee); pipe([(0, 3.6, z - .3), (0, 3.65, z - (6.8 if z > 0 else 4.4))], .24, 'fabric', 0xf6f2e6, 6 if lv() == 2 else 4)
        if lv(): [rod((s * 2.2, 1.5, z), (0, H * k, z), .02, 'metal', 0xc8ccd0, 3) for s in (-1, 1) for k in (.6, .97)]; [rod((-1.6 * (1 - y / H) - .1, y, z), (1.6 * (1 - y / H) + .1, y, z), .04, 'metal', 0xf2f2ee, 3) for y in (H * .35, H * .62)]
        ball(0, H + .15, z, .13, 'neon', 0xffe8c0, 5, 4)
    lv() and [rod(a, b, .02, 'metal', 0xc8ccd0, 3) for a, b in (((0, 2.2, 13.2), (0, 30.6, 2.2)), ((0, 21.6, -7.8), (0, 1.6, -12)))]; rod((0, 2.1, 12.6), (0, 2.6, 16), .09, 'wood', 0x9a6a3c, 5, .05); lv() and [rod((s * 2.4 * k, 1.4 + q, z), (s * 2.4 * k2, 1.4 + q, z2), .02, 'metal', 0xe0e4e6, 3) for s in (-1, 1) for q in (.75,) for (z, k), (z2, k2) in (((-11.5, .65), (-4, 1.18)), ((-4, 1.18), (4, 1.08)), ((4, 1.08), (11, .4)))]


@model('mega', reach=2.5)
def mega():
    """A motor yacht of 44 m: three white decks, dark glass, a tender on the roof. Waterline y 0, bow +z."""
    n = 7; R = []
    for z, w, h in ((-21, 3.9, 2.6), (-14, 4.2, 2.6), (4, 4.2, 3.0), (13, 3.1, 3.7), (19, 1.4, 4.4), (22.5, .08, 4.9)): R.append([(math.sin(a) * w * (1 if abs(a) > 1.2 else .9), h if abs(abs(a) - PI / 2) < .01 else h - (h + 1.2) * math.cos(a) ** .5, z - (1 - abs(a) / PI * 2) * (2.0 if z > 12 else 0)) for a in np.linspace(-PI / 2, PI / 2, n)])
    R = np.array(R); loft(R, 'paint', 0xfafbfb, closed=False, caps=False, smooth=60); m = len(R); face('deck', 0xd0b48a, np.concatenate([R[:, 0], R[:, -1]]), [(i, i + 1, m + i + 1, m + i) for i in range(m - 1)]); face('paint', 0xfafbfb, R[0], [tuple(range(n))[::-1], tuple(range(n))])
    for y, z0, z1, w, h in ((2.8, -15, 12, 3.7, 2.5), (5.5, -12, 7, 3.4, 2.4), (8.0, -8, 1, 2.6, 2.0)):
        O = poly2([(-w, z0), (-w, z1 - 4), (-w * .45, z1), (w * .45, z1), (w, z1 - 4), (w, z0)][::-1]); O = O if True else O; a = sum((p[0] * q[1] - q[0] * p[1]) for p, q in zip(O, np.roll(O, -1, 0))); O = O if a < 0 else O[::-1]; band(O, O, y, y + h, 'glass', 0x16222a, smooth=20); [band(grow(O, .1), grow(O, .1), y + q, y + q + r, 'paint', 0xfafbfb, smooth=20) for q, r in ((-.1, .75), (h - .55, .55))]; S = grow(O, .7); band(S, S, y + h, y + h + .22, 'paint', 0xffffff, smooth=20); deck(S, y + h + .22, 'paint', 0xf0f0ec); lv() and deck(S, y + h, 'paint', 0xe0e2e2, False); lv() and band(grow(O, .55), grow(O, .55), y + h - .04, y + h, 'neon', 0x70d0ff)
    rod((0, 10.2, -5), (0, 14.4, -6.2), .28, 'paint', 0xfafbfb, 5, .1); [ball(s * 1.1, 11.4, -5.4, .5, 'paint', 0xffffff, 7, 5) for s in (-1, 1)]; ball(0, 14.5, -6.2, .14, 'neon', 0xffffff, 5, 4); lv() and railing((-3.9, 2.7, -20.8), (3.9, 2.7, -20.8), .9, 0xe0e4e6)


@model('pier_deck')
def pier_deck():
    """Twenty metres of fishing pier along +z: planks, rails with rod holders, lamps, crossed piles. Deck at y 0, 6 wide."""
    slab(-3, 3, -.2, 0, 0, 20.02, 'deck', 0xa88c66, .02, 'kf'); lv() and [bx(s * 2.6 - .12, s * 2.6 + .12, -.55, -.2, 0, 20, 'wood', shade(PILE, .8), 'tkf') for s in (-1, 1)]; [railing((s * 2.95, 0, 0), (s * 2.95, 0, 20), 1.05, 0xc8b490, 1.2 if lv() < 2 else .5, 'wood', thin=.022) for s in (-1, 1)]; piles([(s * 2.8, z) for s in (-1, 1) for z in (2.5, 10, 17.5)], -9, -.2, .2, 0x7a6850)
    if lv(): [rod((-s * 2.8, -6, z), (s * 2.8, -.6, z), .08, 'wood', 0x7a6850, 4) for s in (-1, 1) for z in (2.5, 17.5)]; [(cyl(s * 2.8, z, 0, 3.6, .05, 5, 'metal', 0xe8ecec), ball(s * 2.8, 3.75, z, .2, 'lamp', LIGHT, 7, 5)) for s, z in ((-1, 5), (1, 15))]


@model('pier_house')
def pier_house():
    """The restaurant on the pier: blue boards, tin roof, windows all round, a neon fish. 18 by 14, its floor at y 0, front +z to land."""
    slab(-11, 11, -.3, 0, -18, 2, 'deck', 0xa88c66, .02); piles([(x, z) for x in (-10, -3.4, 3.4, 10) for z in (-17, -9, 1)], -9, -.3, .22, 0x7a6850); w, d = 18, 14
    for s in 'frkl':
        with side(s, w, d): L = w if s in 'fk' else d; n = round(L / 3); facade(-L / 2, L / 2, 0, 3.8, [dict(x=-L / 2 + L * (i + .5) / n, y=0 if (s == 'f' and i == n // 2) else .9, w=2.2, h=2.6 if (s == 'f' and i == n // 2) else 1.9, k='french' if (s == 'f' and i == n // 2) else 'case', seed=hashy(i, L)) for i in range(n)], 'wood', 0x5fa8b8)
    gable(-w / 2, w / 2, -d, 0, 3.8, 3.6, .8, 0xc6d0d0, kind='metal', along='z', wall=('wood', 0x5fa8b8)); words('THE LOOSE REEL', .85, 'neon', 0xffd860, 0, 4.7, .05, .09); tube([(-2.4, 6.3, .1), (-1.2, 6.8, .1), (.4, 6.7, .1), (1.5, 6.3, .1), (2.3, 6.8, .1), (2.3, 5.8, .1), (1.5, 6.3, .1), (.4, 5.9, .1), (-1.2, 5.8, .1), (-2.4, 6.3, .1)], 0x50f0ff, .06); [railing(p, q, 1.05, 0xc8b490, .6, 'wood', thin=.022) for p, q in (((-10.9, 0, 1.9), (-3, 0, 1.9)), ((3, 0, 1.9), (10.9, 0, 1.9)), ((-10.9, 0, -17.9), (10.9, 0, -17.9)), ((-10.9, 0, 1.9), (-10.9, 0, -17.9)), ((10.9, 0, 1.9), (10.9, 0, -17.9)))]


def guard(col, col2, roof, n=0):
    [rod((x * 1.25, 0, z * 1.2 - 1.5), (x, 2.3, z - 1.5), .11, 'wood', 0xe8dcc4, 5) for x in (-1.5, 1.5) for z in (-1.3, 1.3)]; slab(-2.3, 2.3, 2.3, 2.5, -3.6, 1.0, 'deck', 0xc8b088, .02)
    with at(0, 2.5, -.5): facade(-1.6, 1.6, 0, 2.5, [dict(x=.0, y=.95, w=2.4, h=1.15, k='slide', frame=0xffffff)], 'wood', col); [bx(s * 1.6, s * 1.56, 0, 2.5, -2.4, 0, 'wood', col, 'b') for s in (-1, 1)]; bx(-1.6, 1.6, 0, 2.5, -2.4, -2.36, 'wood', col); lv() and [bx(-1.62, 1.62, .15 + i * .22, .26 + i * .22, 0, .02, 'paint', col2, 'k') for i in range(3)]
    if n == 0: gable(-1.6, 1.6, -2.9, -.5, 5.0, 1.1, .7, roof, kind='metal', wall=('wood', col))
    else: V = [(-2.5, 4.9, .7), (2.5, 5.7, .7), (2.5, 5.7, -3.6), (-2.5, 4.9, -3.6)]; face('paint', roof, V, [(0, 1, 2, 3), (3, 2, 1, 0)])
    lv() and [railing((s * 2.25, 2.5, -3.5), (s * 2.25, 2.5, .95), .95, 0xffffff, .5, 'wood', thin=.02) for s in (-1, 1)]; lv() and railing((-2.25, 2.5, .95), (2.25, 2.5, .95), .95, 0xffffff, .5, 'wood', thin=.02); qd((-2.3 - 3.4, 0, -1.6), (-2.3, 2.45, -1.6), (-2.3, 2.45, -2.8), (-5.7, 0, -2.8), 'deck', 0xc8b088, both=True); cyl(1.9, -3.2, 2.5, 7.6, .04, 4, 'metal', 0xf0f0ec); face('fabric', 0xf0c830 if n else 0x3aa84a, [(1.9, 6.6, -3.2), (3.0, 6.7, -3.2), (3.0, 7.4, -3.2), (1.9, 7.5, -3.2)], [(0, 1, 2, 3), (3, 2, 1, 0)], sway=[0, .5, .5, 0]); lv() and [turn([(.33, 0), (.33, .001)], 6, 'paint', 0xe8482c) for _ in ()]


@model('tower_a')
def tower_a(): "A lifeguard hut, coral and white, tin roof."; guard(0xf47a5a, 0xffffff, 0xf4f2ea)
@model('tower_b')
def tower_b(): "A lifeguard hut, blue and yellow, roof tipped to the sea."; guard(0x3f9ac8, 0xf4d040, 0xf4d040, 1)


@model('dune')
def dune():
    """A low dune 24 by 10 with a rope fence along the foot."""
    n, m = (16, 8) if lv() == 2 else (8, 4) if lv() else (4, 2); V = [((i / n - .5) * 24, max(-.15, (1.5 + .8 * math.sin(i * 7 / n + 1) + .4 * math.sin(i * 15 / n)) * math.sin(j / m * PI) ** .8 * math.sin(i / n * PI) ** .5 - .15), (j / m - .5) * 10) for i in range(n + 1) for j in range(m + 1)]
    face('sand', 0xe2cfa6, V, [(i * (m + 1) + j, i * (m + 1) + j + 1, (i + 1) * (m + 1) + j + 1, (i + 1) * (m + 1) + j) for i in range(n) for j in range(m)], smooth=80); lv() and [cyl(x, 5.2, 0, 1.0, .06, 4, 'wood', 0x9a8460) for x in np.arange(-11, 12, 3.6)]; lv() and pipe([(x, .85 - .12 * (i % 2), 5.2) for i, x in enumerate(np.arange(-11, 11.2, 1.8))], .018, 'fabric', 0xd8c8a0, 3)


@model('rocks')
def rocks():
    """Boulders of a jetty, 12 long along x, 6 wide."""
    k = 34 if lv() == 2 else 22 if lv() else 9
    for i in range(k):  # broken blocks, each a box with its corners knocked about
        r = (.62 + .75 * hashy(i, 1) ** 1.6) * (1.5 if lv() == 0 else 1); j = i % 3; x, y, z = (i / k - .5) * 11.4, .75 * hashy(i, 2) + (.5 if j == 1 else 0) - .15, (j - 1) * 1.7 + (hashy(i, 3) - .5) * 1.2; a = hashy(i, 5) * 3; V = []
        for sy in (-1, 1):
            for m in range(5): b = a + m / 5 * TAU + .5 * hashy(i, m, 7); q = r * (.78 + .45 * hashy(i, m, sy)) * (.72 if sy > 0 else 1); V.append((x + math.cos(b) * q * 1.15, y + sy * r * (.5 + .28 * hashy(m, i, sy)), z + math.sin(b) * q))
        face('concrete', shade((0x8d8678, 0x9a9184, 0x7c776c, 0xa39a88)[int(hashy(i, 6) * 4) % 4], .82 + .3 * hashy(i, 4)), V, [(4, 3, 2, 1, 0)[::-1], (5, 6, 7, 8, 9)[::-1]] + [(m, (m + 1) % 5, 5 + (m + 1) % 5, 5 + m)[::-1] for m in range(5)])


@model('pier_gate', reach=1.5)
def pier_gate():
    """The arch at the foot of a pier: timber posts, a board with neon letters, a marlin on top. 9 wide."""
    [(bx(s * 4 - .22, s * 4 + .22, 0, 5.4, -.22, .22, 'wood', 0x3f8a96, 'b'), bx(s * 4 - .3, s * 4 + .3, 0, .9, -.3, .3, 'stone', 0xe0d3ba, 'b'), ball(s * 4, 5.75, 0, .3, 'lamp', LIGHT, 8, 5)) for s in (-1, 1)]; slab(-4.6, 4.6, 4.0, 5.2, -.12, .12, 'wood', 0xf4ecd8, .02); words('OCEAN PIER', .8, 'neon', 0xff5a6a, 0, 4.62, .12, .08, far=True); words('BAIT  TACKLE  COLD BEER', .26, 'sign', 0x2a5a6a, 0, 4.16, .12, .02)
    n = 10 if lv() == 2 else 6; P = [(-2.3 + 4.6 * i / n, 6.1 + .5 * math.sin(i / n * PI), 0) for i in range(n + 1)]; pipe(P, lambda t: .05 + .34 * math.sin(min(1, t * 1.15) * PI) ** .8, 'paint', 0x2f6fa8, 7 if lv() == 2 else 5, cap=True); rod((2.3, 6.1, 0), (3.7, 5.9, 0), .05, 'paint', 0x2f6fa8, 4, .01); V = [(-.2, 6.9, 0), (1.3, 6.8, 0), (.9, 7.7, 0)]; face('paint', 0x24588a, V, [(0, 1, 2), (2, 1, 0)]); V = [(-2.2, 6.1, 0), (-3.0, 7.0, 0), (-2.6, 6.1, 0), (-3.0, 5.2, 0)]; face('paint', 0x24588a, V, [(0, 1, 2), (0, 2, 3), (2, 1, 0), (3, 2, 0)])


def kite_(P, F, cols, tail): [face('fabric', c, [P[i] for i in f], [tuple(range(len(f))), tuple(range(len(f)))[::-1]]) for f, c in zip(F, cols)]; pipe(tail, .05, 'fabric', cols[0], 3, sway=.6)
@model('kite_a')
def kite_a(): "A delta three metres wide with a long tail. It hangs in the air, middle at 0."; kite_([(0, 1, -.4), (-1.9, -.5, .1), (0, -.3, .3), (1.9, -.5, .1), (0, -.9, 0)], [(0, 1, 2), (0, 2, 3), (1, 4, 2), (2, 4, 3)], (0xe8382e, 0xf4c62a, 0x2a78c8, 0x3fae5a), [(.3 * math.sin(i * .9), -.9 - i * .55, -.2 * i) for i in range(10)])
@model('kite_b')
def kite_b():
    "A great octopus kite, nine metres of tentacles."
    ball(0, 0, 0, 1.3, 'fabric', 0xff6a3a, 10 if lv() == 2 else 6, 6, (1, 1.1, .9)); [ball(s * .5, .25, 1.05, .28, 'paint', 0xffffff, 6, 4) for s in (-1, 1)]; [ball(s * .5, .25, 1.28, .13, 'paint', 0x15161a, 5, 4) for s in (-1, 1)]
    for i in range(8): a = i / 8 * TAU; pipe([(math.cos(a) * (.8 + .1 * j) + .3 * math.sin(j * .8 + i), -.9 - j * 1.0, math.sin(a) * (.8 + .1 * j) - j * .35) for j in range(8 if lv() == 2 else 5)], lambda t: .26 - .2 * t, 'fabric', (0xff6a3a, 0xffc23a)[i % 2], 4, sway=.6)
@model('kite_c')
def kite_c(): "A diamond in stripes with bows on its tail."; kite_([(0, 1.6, 0), (-1.2, .3, -.2), (0, .3, .1), (1.2, .3, -.2), (0, -1.7, 0)], [(0, 1, 2), (0, 2, 3), (1, 4, 2), (2, 4, 3)], (0xf29ab2, 0x3fb0ae, 0xf4d35e, 0x7a4a9a), [(.35 * math.sin(i), -1.7 - i * .5, -.15 * i) for i in range(12)])


def truck(col, col2, name, let):
    slab(-1.15, 1.15, .55, 3.1, -3.6, 1.7, 'paint', col, .06); bx(-1.1, 1.1, .55, 1.6, 1.7, 3.4, 'paint', col2, 'k'); V = [(-1.05, 1.6, 3.3), (1.05, 1.6, 3.3), (1.0, 2.7, 1.7), (-1.0, 2.7, 1.7)]; face('glass', 0x1a2226, V, [(0, 1, 2, 3)]); [face('glass', 0x1a2226, [(s * 1.06, 1.6, 3.3), (s * 1.06, 1.6, 1.7), (s * 1.01, 2.7, 1.7)][::s], [(0, 1, 2)]) for s in (-1, 1)]
    [cyl_x(s * 1.0, .42, z, .42) for s in (-1, 1) for z in (-2.4, 2.5)]
    with at(1.15, 0, -1, PI / 2):
        qd((-1.7, 1.45, .02), (1.7, 1.45, .02), (1.7, 2.6, .02), (-1.7, 2.6, .02), 'lamp', 0xf4d8a0); lv() and (bx(-1.8, 1.8, 1.35, 1.45, 0, .5, 'metal', 0xd8dcde), qd((-1.8, 2.45, 1.3), (1.8, 2.45, 1.3), (1.8, 2.9, .03), (-1.8, 2.9, .03), 'fabric', col2, both=True), lv() == 2 and ball(-.4, 1.95, .1, .16, 'skin', 0xb07a58, 6, 5)); words(name, .42, 'sign', let, 0, 1.0, .02, .03)
    slab(-.7, .7, 3.1, 3.4, -2.6, -1.4, 'metal', 0xb8bcbe, .03); lv() and [ball(1.2, 3.05, z, .06, 'neon', 0xffe090, 4, 3) for z in np.arange(-3.4, 1.6, .5)]
def cyl_x(x, y, z, r):
    n = 12 if lv() == 2 else 7; P = [(y + math.cos(a) * r, z + math.sin(a) * r) for a in np.linspace(0, TAU, n + 1)[:-1]]
    for s in (-1, 1): face('rubber', 0x18191c, [(x + s * .13, a, b) for a, b in P], [tuple(range(n))[::-s]])
    face('rubber', 0x18191c, [(x + q, a, b) for q in (-.13, .13) for a, b in P], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], smooth=60)
@model('truck_a')
def truck_a(): "A food truck: arepas."; truck(0xf4c62a, 0xe8483c, 'AREPA QUEEN', 0xd83a2a)
@model('truck_b')
def truck_b(): "A food truck: lobster rolls."; truck(0x3fb0ae, 0xfaf4e4, 'ROLL WITH IT', 0xffffff)


@model('tennis')
def tennis():
    """A tennis court with a green fence and lamps, 20 by 38 along z."""
    bx(-9.8, 9.8, 0, .03, -18.8, 18.8, 'paint', 0x3a7a58, 'b'); bx(-5.5, 5.5, .03, .04, -11.9, 11.9, 'paint', 0x2f6aa0, 'b'); L = lambda a, b, c, d: bx(a, b, .04, .05, c, d, 'paint', 0xffffff, 'bfklr'); [L(s * 5.45 - .05, s * 5.45 + .05, -11.9, 11.9) for s in (-1, 1)]; [L(-5.5, 5.5, s * 11.85 - .05, s * 11.85 + .05) for s in (-1, 1)]
    if lv(): [L(s * 4.1 - .04, s * 4.1 + .04, -11.9, 11.9) for s in (-1, 1)]; [L(-4.1, 4.1, s * 6.4 - .04, s * 6.4 + .04) for s in (-1, 1)]; L(-.04, .04, -6.4, 6.4); face('fabric', 0x1c2422, [(-6.2, .05, 0), (6.2, .05, 0), (6.2, .95, 0), (-6.2, .95, 0)], [(0, 1, 2, 3), (3, 2, 1, 0)]); bx(-6.2, 6.2, .93, 1.02, -.02, .02, 'fabric', 0xffffff)
    for s in (-1, 1): qd((s * 9.9, 0, -18.8), (s * 9.9, 0, 18.8), (s * 9.9, 2.6, 18.8), (s * 9.9, 2.6, -18.8), 'fabric', 0x24523e, both=True); qd((-9.9, 0, s * 18.8), (9.9, 0, s * 18.8), (9.9, 2.6, s * 18.8), (-9.9, 2.6, s * 18.8), 'fabric', 0x24523e, both=True); lv() and [(cyl(s * 9.6, z, 0, 8, .07, 5, 'metal', 0x2f3a36), cb(s * 9.1, 7.9, z, 1.1, .14, .5, 'metal', 0x2f3a36), cb(s * 9.1, 7.86, z, .9, .05, .4, 'lamp', 0xf4f8ff)) for z in (-11, 11)]


@model('globe_lamp')
def globe_lamp():
    """A promenade lamp with two globes, 4.4 m."""
    n = 8 if lv() == 2 else 5; turn([(.2, 0), (.12, .4), (.06, .8), (.05, 4.0)], n, 'metal', 0x2f7a78); rod((-.55, 3.9, 0), (.55, 3.9, 0), .04, 'metal', 0x2f7a78, 4); [ball(s * .55, 4.2, 0, .23, 'lamp', LIGHT, n, 5) for s in (-1, 1)]


@model('pavilion')
def pavilion():
    """A picnic shelter of beach-park timber with tables and a grill. 10 by 8."""
    [bx(x - .13, x + .13, 0, 2.8, z - .13, z + .13, 'wood', 0x8a6c48, 'tb') for x in (-4.2, 0, 4.2) for z in (-3, 3)]; hip(-4.6, 4.6, -3.4, 3.4, 2.8, 2.0, .9, 0x7a5c3c, kind='wood', fascia=0x6a4c30); bx(-5, 5, 0, .08, -4, 4, 'concrete', 0xc8c0b0, 'b')
    if lv(): [(bx(x - .4, x + .4, .74, .8, -1.1, 1.1, 'wood', 0xa07c50), [bx(x + s * .7 - .14, x + s * .7 + .14, .42, .47, -1.1, 1.1, 'wood', 0xa07c50) for s in (-1, 1)], [bx(x - .7, x + .7, 0, .74, z - .05, z + .05, 'wood', 0x8a6640, 'tb') for z in (-.8, .8)]) for x in (-2.2, 2.2)]


@model('boardwalk')
def boardwalk():
    """Ten metres of raised timber path along z with rope rails, 2.2 wide, deck at 0.7."""
    slab(-1.1, 1.1, .6, .72, -5, 5, 'deck', 0xb8a07a, .015); piles([(s * 1.05, z) for s in (-1, 1) for z in (-4.2, 0, 4.2)], -1.5, 1.6, .08, 0x9a8260); lv() and [pipe([(s * 1.05, 1.5, -5), (s * 1.05, 1.38, -2.1), (s * 1.05, 1.5, 0), (s * 1.05, 1.38, 2.1), (s * 1.05, 1.5, 5)], .022, 'fabric', 0xd8c8a0, 3) for s in (-1, 1)]


@model('play')
def play():
    """A beach playground: a pirate ship with slide and a net, on a soft blue floor. 14 by 12."""
    deck(ell(20 if lv() else 10, 7.5, 6.2, 3), .05, 'rubber', 0x3a8ac0); bx(-3.5, 3, 1.5, 1.65, -1.4, 1.4, 'deck', 0xb88a54); V = [(-3.6, .2, 1.45), (2.6, .2, 1.45), (4.4, 2.5, 0), (-4.0, 2.6, 1.6)]; [face('wood', 0x9a5a34, [(x, y, s * z) for x, y, z in V], [(0, 1, 2, 3), (3, 2, 1, 0)]) for s in (-1, 1)]; cyl(-.4, 0, 0, 6.6, .12, 6, 'wood', 0xb88a54); face('fabric', 0xf4efe0, [(-.4, 5.8, -1.8), (-.4, 5.8, 1.8), (.3, 3.2, 1.6), (.3, 3.2, -1.6)], [(0, 1, 2, 3), (3, 2, 1, 0)], sway=.15); face('fabric', 0xe8382e, [(-.4, 6.6, 0), (-.4, 6.1, 0), (-1.5, 6.3, 0)], [(0, 1, 2), (2, 1, 0)], sway=[0, 0, .5]); pipe([(-3.6, 1.7, 0), (-5, 1.4, 0), (-6.2, .5, 0), (-7, .3, 0)], .42, 'paint', 0xf4c62a, 8 if lv() == 2 else 5)


@model('light_spire')
def light_spire():
    """The light at the end of a jetty: a white and green steel tower, 11 m."""
    [rod((x * 1.6, 0, z * 1.6), (x * .5, 8.4, z * .5), .1, 'metal', 0xf4f6f4, 5) for x in (-1, 1) for z in (-1, 1)]; lv() and [rod((x0 * (1.6 - k * .3), 2 * k + .2, z0 * (1.6 - k * .3)), (x1 * (1.35 - k * .3), 2 * k + 2, z1 * (1.35 - k * .3)), .05, 'metal', 0xf4f6f4, 4) for k in range(4) for (x0, z0), (x1, z1) in (((-1, 1), (1, 1)), ((1, 1), (1, -1)), ((1, -1), (-1, -1)), ((-1, -1), (-1, 1)))]; bx(-1, 1, 8.4, 8.55, -1, 1, 'metal', 0x2f8a5a); bx(-.75, .75, 5.6, 7.6, .95, 1.0, 'paint', 0x2f9a5a) if lv() else None; turn([(.35, 8.55), (.35, 9.5), (.05, 10)], 8, 'neon', 0x40ff90)


@model('bus_shelter')
def bus_shelter():
    """A shelter like a wave: white roof, glass back, a bench. 5 wide."""
    n = 10 if lv() == 2 else 4; P = [((i / n - .5) * 5, 2.6 + .28 * math.sin(i / n * TAU)) for i in range(n + 1)]; m = n + 1; V = [(x, y, z) for z in (.9, -1.0) for x, y in P]; face('plaster', 0xffffff, [(x, y + .12, z) for x, y, z in V], [(i, i + 1, m + i + 1, m + i) for i in range(n)], smooth=60); face('plaster', 0xe8e8e4, V, [(m + i, m + i + 1, i + 1, i) for i in range(n)], smooth=60); face('plaster', 0xffffff, [(x, y, .9) for x, y in P] + [(x, y + .12, .9) for x, y in P], [(i, i + 1, m + i + 1, m + i) for i in range(n)]); [cyl(x, -.85, 0, 2.6, .05, 5, 'metal', 0x9aa4a8) for x in (-2.1, 2.1)]; qd((-2.1, .35, -.85), (2.1, .35, -.85), (2.1, 2.2, -.85), (-2.1, 2.2, -.85), 'glass', 0x7fa8b0, both=True); bx(-1.6, .6, .42, .5, -.7, -.25, 'wood', 0xa87444); bx(1.0, 2.0, .5, 2.2, -.8, -.7, 'sign', 0xffd8a0)
