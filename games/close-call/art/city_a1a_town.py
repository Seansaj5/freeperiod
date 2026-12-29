"""Between the towers of Sunny Isles: nineteen-fifties motels with their statues and neon, the deli, the Russian market, small shopping
plazas, flats and offices. Fronts at z = 0. A motel's big sign and its statue are models of their own, so they can stand by the kerb."""
from city_a1a_kit import *

TEAL, CORAL, LEMON, MINT, PINK = 0x3fb0ae, 0xf0715a, 0xf4d35e, 0xa8dcc4, 0xf29ab2


def wing(w, d, floors=2, col=0xfaf3e4, doors=(TEAL,), rail='zig', rc=0xffffff, slabc=0xffffff, bay=4.2, h=2.9, tint=1, seed=0, walk=1.7, back=True):
    """A motel wing: a gallery in front of every storey, a coloured door and a wide jalousie window to each room."""
    n = max(1, round(w / bay)); H = floors * h
    for f in range(floors):
        items = []
        for i in range(n): x = -w / 2 + w * (i + .5) / n; items += [dict(x=x - w / n * .3, y=f * h, w=.95, h=2.1, k='door', dk='paint', dc=doors[(i + f) % len(doors)], panels=1), dict(x=x + w / n * .13, y=f * h + .85, w=w / n * .46, h=1.3, k='jal' if seed % 2 else 'slide', bays=(1, 1), seed=hashy(i, f, seed))]
        with at(): facade(-w / 2, w / 2, f * h, f * h + h, items, 'plaster', col, tint)
        y = (f + 1) * h; slab(-w / 2 - .1, w / 2 + .1, y - .2, y, 0, walk + .15, 'concrete', slabc, .02)
        if f < floors - 1:
            if rail == 'zig' and lv() == 2:
                m = round(w / 1.05); [rod((-w / 2 + w * i / m, y + (.08 if i % 2 else .95), walk), (-w / 2 + w * (i + 1) / m, y + (.95 if i % 2 else .08), walk), .022, 'metal', rc, 4) for i in range(m)]; bx(-w / 2, w / 2, y + .95, y + 1.02, walk - .03, walk + .04, 'metal', rc)
            elif rail == 'panel': [bx(x + .06, x + w / n - .06, y + .08, y + 1.0, walk - .02, walk + .05, 'paint', doors[(i + 1) % len(doors)]) for i, x in enumerate(np.linspace(-w / 2, w / 2, n + 1)[:-1])]
            else: railing((-w / 2, y, walk), (w / 2, y, walk), 1.0, rc)
        lv() == 2 and [cb(-w / 2 + w * (i + .5) / n - w / n * .02, y - .55, .1, .14, .22, .14, 'lamp', WARM, 'k') for i in range(n)]
    for i in range(n + 1): x = -w / 2 + w * i / n; lv() and bx(x - .05, x + .05, 0, H - .2, walk - .06, walk + .04, 'metal', rc, 'tb')
    for s in 'lr' + ('k' if back else ''):
        with side(s, w, d): L = w if s == 'k' else d; facade(-L / 2, L / 2, 0, H, [dict(x=-L * .2, y=f * h + 1.3, w=.9, h=.9, k='jal') for f in range(floors)] if lv() else [], 'plaster', col, tint, .5)
    bx(-w / 2 - .25, w / 2 + .25, H, H + .3, -d - .2, walk + .3, 'concrete', slabc, 'b'); lv() == 2 and [ac(-w / 2 + w * (i + .5) / n, H + .3, -d * .6, .9, .7, .8) for i in range(0, n, 2)]


def stair(x, z, h=2.9, w=1.2, ry=0, col=0xffffff):
    if lv() == 0: return
    with at(x, 0, z, ry):
        n = 14 if lv() == 2 else 5; L = 4.2
        for i in range(n): bx(L * i / n, L * (i + 1) / n + .05, h * (i + 1) / n - .09, h * (i + 1) / n, 0, w, 'concrete', 0xe2dccf)
        for z_ in (0, w): rod((0, .95, z_), (L, h + .95, z_), .03, 'metal', col, 4); bx(-.02, .04, 0, .95, z_ - .02, z_ + .02, 'metal', col)
        qd((0, -.05, w), (L, h - .25, w), (L, h, w), (0, .2, w), 'metal', col, both=True)


def office(w, d, h, z=0, col=0xfaf3e4, seed=0):
    """The glass office of a motel under whatever roof it has."""
    bx(-w / 2, w / 2, 0, .12, -d, z + .6, 'stone', 0xcfc4b0, 'b'); [pane(-w / 2 + .15, w / 2 - .15, .12, h, z, (max(1, round(w / 2.4)), 1), seed)]
    lv() and bars(-w / 2, w / 2, .12, h, z - .02, z + .08, max(2, round(w / 1.6)), 1, .06, 'metal', 0xe8e4da)
    for s, a in ((-1, -PI / 2), (1, PI / 2)):
        with at(s * w / 2, 0, z - d / 2, a): pane(-d / 2, d / 2, .12, h, 0, (max(1, round(d / 2.6)), 1), seed + .3); lv() and bars(-d / 2, d / 2, .12, h, -.02, .06, max(2, round(d / 1.8)), 1, .06, 'metal', 0xe8e4da)
    bx(-w / 2, w / 2, 0, h, -d - .1, -d, 'plaster', col, 'f', tint=1)


def star(x, y, z, r, col, n=8, kind='neon', d=.12):
    P = [(x + math.cos(i * PI / n + PI / 2) * r * (1 if i % 2 == 0 else .28), y + math.sin(i * PI / n + PI / 2) * r * (1 if i % 2 == 0 else .28)) for i in range(2 * n)]
    V = [(x, y, z + d)] + [(a, b, z) for a, b in P]; face(kind, col, V, [(0, 1 + i, 1 + (i + 1) % (2 * n)) for i in range(2 * n)], smooth=10); face(kind, col, [(x, y, z - d)] + V[1:], [(0, 1 + (i + 1) % (2 * n), 1 + i) for i in range(2 * n)], smooth=10)


def tube(pts, col, r=.05, closed=False): lv() and pipe(pts, r, 'neon', col, 4, closed)


@model('mot_camel', reach=2)
def mot_camel():
    """Sahara Sands: a sand-coloured motel round a court, an onion arch and a tent for an office. 46 wide."""
    c = 0xf6dfae
    with at(9, 0, -9): wing(34, 7.5, 2, c, (0x2f8f9a, 0xd8602f), 'panel', 0xfff6e0, 0xfff6e0, seed=1)
    with at(-15, 0, -11, 0): wing(13, 9, 3, c, (0xd8602f, 0x2f8f9a), 'panel', 0xfff6e0, 0xfff6e0, seed=2)
    stair(-7.2, -8.4, ry=0); n = 10 if lv() == 2 else 6
    with at(-14, 0, -3): office(9, 6, 3, seed=.2)
    for a, k in ((0xfff4dc, 1.0),):  # the tent
        R = 6.2; m = 16; V = [(-14, 8.2, -6)]; C = [lin(0xd8502f)]
        for j, (r, y) in enumerate(((1.0, 6.0), (3.2, 4.5), (R, 3.25))): V += [(-14 + math.cos(i / m * TAU) * r, y - (.18 if i % 2 and j == 2 else 0), -6 - math.sin(i / m * TAU) * r) for i in range(m)]
        for j in range(3):
            for i in range(m):
                col = 0xfff4dc if i % 2 else 0xd8502f; q = [V[0], V[1 + i], V[1 + (i + 1) % m]] if j == 0 else [V[1 + (j - 1) * m + i], V[1 + j * m + i], V[1 + j * m + (i + 1) % m], V[1 + (j - 1) * m + (i + 1) % m]]; face('fabric', col, q, [tuple(range(len(q)))], smooth=60); lv() and face('fabric', shade(col, .8), q[::-1], [tuple(range(len(q)))], smooth=60)
    ball(-14, 8.5, -6, .35, 'neon', 0xffc040, 6, 4); arches(-7.5, 1.5, 1, 3.2, 3.2, 7.4, .8, 1.6, 'plaster', 0xf4cf8c, z=-1, tint=0)
    tube([(-6.6, .3, -.9), (-6.6, 3.2, -.9)] + [(-3 - math.cos(a) * 3.55, 3.2 + math.sin(a) * 3.55, -.9) for a in np.linspace(0, PI, 12)] + [(.6, .3, -.9)], 0xff8a30, .06); words('SAHARA SANDS', .8, 'neon', 0xff5a30, -3, 6.95, -1, .1)
    bx(-23, 23, 0, .06, -9, 2, 'asphalt', 0x5b5a5e, 'b')


@model('sign_camel', reach=1.5)
def sign_camel():
    """Its sign: a blue panel in the shape of a dome on two posts, a camel in neon walking over the dunes."""
    for x in (-2.2, 2.2): cyl(x, 0, 0, 7, .16, 8 if lv() == 2 else 4, 'metal', 0xf2e6c8)
    P = [(-3.4, 5), (3.4, 5), (3.4, 8.2)] + [(3.4 * math.cos(a), 8.2 + 3.4 * math.sin(a) ** .8 * (1 if a != PI else 0)) for a in np.linspace(.2, PI - .2, 9 if lv() == 2 else 5)] + [(-3.4, 8.2)]
    poly(P, -.25, .25, 'paint', 0x1c5f86, 0xf2c868, True); ball(0, 11.95, 0, .35, 'neon', 0xffd040, 6, 4)
    for s in (1, -1):
        with at(0, 0, 0, 0 if s > 0 else PI):
            words('SAHARA', 1.35, 'neon', 0xffb030, 0, 8.4, .27, .1, far=True); words('SANDS', 1.0, 'neon', 0xff5a7a, 0, 7.1, .27, .1); words('POOL · TV · VACANCY', .42, 'neon', 0x60f0e0, 0, 5.6, .27, .06); tube([(x, 6.3 + .18 * math.sin(x * 2.2), .33) for x in np.linspace(-3, 3, 14)], 0xffe08a)
            tube([(-.9, 9.5, .33), (-.8, 10.2, .33), (-.5, 10.6, .33), (-.2, 10.2, .33), (.1, 10.6, .33), (.45, 10.15, .33), (.8, 10.2, .33), (1.0, 10.8, .33), (1.4, 10.75, .33)], 0xfff0b0, .045)


@model('camel', reach=1)
def camel():
    """A plaster camel with a saddle cloth, 3.4 m tall."""
    c = 0xd8a860; k = dict(n=10, m=7) if lv() == 2 else dict(n=7, m=4) if lv() else dict(n=5, m=3)
    ball(0, 2.0, 0, .62, 'plaster', c, sq=(.85, .95, 1.75), **k); ball(0, 2.62, -.05, .42, 'plaster', shade(c, .93), sq=(.8, 1.2, .9), **k)
    pipe([(0, 2.1, .85), (0, 1.95, 1.3), (0, 2.3, 1.7), (0, 2.95, 1.85), (0, 3.2, 1.9)], lambda t: .3 - .14 * t, 'plaster', c, 8 if lv() == 2 else 5); ball(0, 3.28, 2.12, .2, 'plaster', c, sq=(.8, .85, 1.7), n=7, m=5)
    for x, z in ((-.28, .7), (.28, .8), (-.28, -.75), (.28, -.85)): pipe([(x, 1.8, z), (x * 1.05, 1.0, z + .05), (x, .1, z)], lambda t: .17 - .08 * t, 'plaster', c, 6 if lv() == 2 else 4); lv() and ball(x, .1, z + .05, .15, 'plaster', shade(c, .7), 6, 3, (1, .7, 1.3))
    turn([(.62, 2.0), (.66, 2.35), (.5, 2.75)], 10 if lv() == 2 else 6, 'fabric', 0xc8283c, 0, -.05, (.95, 1.05), cap='', smooth=60); lv() == 2 and turn([(.68, 1.94), (.67, 2.04)], 10, 'metal', 0xf0c040, 0, -.05, (.95, 1.05), cap='')


@model('mot_rocket', reach=2)
def mot_rocket():
    """The Satellite: a boomerang roof, a bubble of a lobby, rooms in the colours of a jukebox. 44 wide."""
    with at(6, 0, -8): wing(32, 7.5, 2, 0xf4f8f6, (CORAL, TEAL, LEMON), 'zig', 0x3fb0ae, 0xffffff, seed=3)
    with at(-16, 0, -3): office(10, 8, 3.4, seed=.6)
    V = [(-24, 5.6, 2.6), (-8, 3.6, 2.6), (-8, 3.6, -12.5), (-24, 5.6, -12.5)]; U = [(x, y + .3, z) for x, y, z in V]; face('plaster', 0xffffff, U, [(0, 1, 2, 3)]); face('plaster', 0xe8e4da, V, [(3, 2, 1, 0)]); [face('plaster', CORAL, [V[i], V[j], U[j], U[i]], [(0, 1, 2, 3)]) for i, j in ((0, 1), (1, 2), (2, 3), (3, 0))]
    tube([(-24, 5.8, 2.68), (-8, 3.8, 2.68)], 0xff5a8a, .06); [rod((x, 0, 1.6), (x + .9, 5.4 - (x + 24) * .125, 1.6), .08, 'metal', 0x3fb0ae, 5) for x in (-22.5, -10.5)]
    stair(-9.8, -7.5, ry=0, col=0x3fb0ae); lv() and [ball(x, 6.6 + .4 * (i % 2), -7, .34, 'neon', c, 8, 5) for i, (x, c) in enumerate(((-8, 0xff6a4a), (-3, 0x50e0e0), (2, 0xffd84a), (7, 0xff6a4a), (12, 0x50e0e0), (17, 0xffd84a), (21, 0xff6a4a)))]
    bx(-22, 22, 0, .06, -8, 2, 'asphalt', 0x5b5a5e, 'b')


@model('sign_rocket', reach=1.5)
def sign_rocket():
    """An arrow on a slanted mast, planets, a starburst on the top."""
    rod((-1.6, 0, 0), (1.2, 12.5, 0), .2, 'metal', 0x3fb0ae, 8 if lv() == 2 else 4, .1); rod((1.6, 0, 0), (.2, 8, 0), .14, 'metal', 0x3fb0ae, 6 if lv() == 2 else 4)
    poly([(-3.6, 5.6), (2.8, 5.0), (4.6, 6.3), (2.8, 7.6), (-3.6, 7.2)], -.22, .22, 'paint', 0xe8483c, 0xffffff, True); poly([(-2.4, 7.9), (2.4, 7.9), (2.8, 9.4), (-2.0, 9.4)], -.2, .2, 'paint', 0x1f6f86, 0xffffff, True); star(1.25, 12.9, 0, 1.7, 0xffe070, 9)
    for s in (1, -1):
        with at(0, 0, 0, 0 if s > 0 else PI): words('SATELLITE', 1.0, 'neon', 0xfff4d0, -.1 * s, 6.35, .24, .1, far=True); words('MOTEL', .95, 'neon', 0x70f0ff, .2 * s, 8.65, .22, .1); words('VACANCY', .5, 'neon', 0xffd040, 0, 4.4, .05, .06); lv() and bx(-1.7, 1.7, 4.0, 4.8, -.1, .04, 'paint', 0x22262c)
    [ball(x, y, 0, r, 'neon', c, 8 if lv() == 2 else 5, 5) for x, y, r, c in ((-2.2, 10.6, .5, 0xff7a4a), (3.0, 10.2, .36, 0x6af0d0))]


@model('rocket', reach=2)
def rocket():
    """Fourteen metres of plywood rocket, checkered, on three fins, ready to go since 1957."""
    n = 16 if lv() == 2 else 8; turn([(.9, 1.4), (1.35, 3), (1.6, 5.5), (1.45, 8.5), (.95, 11.2), (.35, 13.2), (.05, 14.4)], n, 'paint', [0xf6f4ee, 0xf6f4ee, 0xf6f4ee, 0xf6f4ee, 0xe23a30, 0xe23a30, 0xe23a30], cap='b', smooth=60); turn([(1.62, 6.6), (1.58, 7.3)], n, 'paint', 0xe23a30, cap=''); turn([(1.42, 3.2), (1.5, 3.9)], n, 'paint', 0x2a6fb0, cap='')
    turn([(.55, .7), (.95, 1.42)], n, 'metal', 0x5a5e64, cap=''); turn([(.4, .9), (.5, 1.38)], 8, 'neon', 0xff8a2a, cap='b')
    for i in range(3):
        with at(0, 0, 0, i * TAU / 3 + .4): V = [(1.2, 1.6), (3.1, 0), (3.4, 0), (3.0, 2.6), (1.55, 5.4)]; [face('paint', 0xe23a30, [(x, y, s * .09) for x, y in (V if s > 0 else V[::-1])], [tuple(range(5))]) for s in (1, -1)]; lv() and [face('paint', 0xc02a22, [(a, b, -.09), (a, b, .09), (c, d, .09), (c, d, -.09)], [(0, 1, 2, 3), (3, 2, 1, 0)]) for (a, b), (c, d) in zip(V, V[1:])]
    with at(0, 9.1, 1.22, 0, rx=-.12): cyl_ = [(math.cos(a) * .5, math.sin(a) * .5) for a in np.linspace(0, TAU, 13)[:-1]]; poly(cyl_, 0, .14, 'metal', 0xd8a040); poly([(x * .74, y * .74) for x, y in cyl_], .1, .17, 'lamp', 0xffe8b0)
    lv() and tube([(math.cos(a) * 1.68, 5.6, math.sin(a) * 1.68) for a in np.linspace(0, TAU, 17)[:-1]], 0x60e0ff, .05, True)


@model('mot_sphinx', reach=2)
def mot_sphinx():
    """The Pharaoh: sloping temple towers at the way in, painted columns, gold trim. 44 wide."""
    c = 0xf2d8a0
    with at(4, 0, -9): wing(35, 8, 2, c, (0x1f5f8a, 0xc8742a), 'panel', 0xe8b040, 0xf6e4b4, seed=4)
    for x in (-19.2, -10.8):  # pylons
        w0, w1, H = 3.1, 2.3, 8.4; V = [(x - w0, 0, -1), (x + w0, 0, -1), (x + w0, 0, -5), (x - w0, 0, -5), (x - w1, H, -1.6), (x + w1, H, -1.6), (x + w1, H, -4.4), (x - w1, H, -4.4)]; face('plaster', c, V, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]); bx(x - w1 - .3, x + w1 + .3, H, H + .7, -4.7, -1.3, 'plaster', 0x1f7f9a)
        if lv(): [bx(x - w1 * .75, x + w1 * .75, y, y + .1, -1.35 - y * .04, -1.0 - y * .055, 'paint', q, 'k') for y, q in ((1.5, 0x1f5f8a), (3.6, 0xc8362a), (5.4, 0x1f5f8a))]; tube([(x - w0, .2, -.92), (x - w1, H, -1.52)], 0xffb030); tube([(x + w0, .2, -.92), (x + w1, H, -1.52)], 0xffb030)
    bx(-17, -13, 5.2, 6.4, -4.4, -1.4, 'plaster', 0xe8c070); words('PHARAOH', .72, 'neon', 0xffc040, -15, 5.8, -1.38, .08); lv() and star(-15, 7.4, -2.6, .9, 0xffd860, 10); stair(-13.6, -8.6)
    with at(-15, 0, -7): office(9, 5, 3.6, seed=.35)
    if lv(): [cyl(x, -6.6, 0, 5.8, .32, 10 if lv() == 2 else 6, 'paint', 0xe8c070, cap='') or turn([(.34, 4.6), (.62, 5.6), (.66, 5.8)], 10 if lv() == 2 else 6, 'paint', 0x2f8f7a, x, -6.6) for x in (-12.2, -9.4, -6.6)]
    bx(-22, 22, 0, .06, -9, 2, 'asphalt', 0x5b5a5e, 'b')


@model('sphinx', reach=1.5)
def sphinx():
    """A plaster sphinx, eight metres long, gold and blue headdress."""
    c = 0xe2b868; n = (10, 6) if lv() == 2 else (7, 4); bx(-1.9, 1.9, 0, .8, -4.2, 4.4, 'plaster', 0xe8d4a4, 'b'); ball(0, 1.9, -1.4, 1.25, 'plaster', c, *n, (1.05, .95, 2.1)); ball(0, 2.0, .8, 1.15, 'plaster', c, *n, (1, 1.1, 1)); ball(-.9, 1.5, -2.9, .85, 'plaster', c, *n, (.7, 1, 1.1)); ball(.9, 1.5, -2.9, .85, 'plaster', c, *n, (.7, 1, 1.1))
    for s in (-1, 1): bx(s * .45, s * 1.15, .8, 1.35, 1, 4.1, 'plaster', c, 'b'); ball(s * .8, 1.1, 4.0, .38, 'plaster', c, 7, 4, (1, .8, 1))
    ball(0, 3.9, 1.2, .72, 'plaster', c, *n, (.85, 1.1, .95)); lv() and (bx(-.32, -.12, 3.95, 4.03, 1.8, 1.88, 'paint', 0x1a1a1a), bx(.12, .32, 3.95, 4.03, 1.8, 1.88, 'paint', 0x1a1a1a), bx(-.07, .07, 3.7, 3.95, 1.82, 1.96, 'plaster', c), bx(-.2, .2, 3.45, 3.52, 1.74, 1.84, 'plaster', 0xa85a3a), bx(-.1, .1, 2.9, 3.3, 1.6, 1.78, 'paint', 0x1f5f8a))
    m = 9 if lv() == 2 else 5
    for i in range(m):  # the cloth, in stripes
        a, b = i / m, (i + 1) / m; f = lambda t: (.82 + .55 * t, 4.75 - 2.2 * t); (ra, ya), (rb, yb) = f(a), f(b); face('paint', 0x1f5fa0 if i % 2 else 0xf0c040, [(-ra, ya, 1.35), (-rb, yb, 1.3), (rb, yb, .4), (ra, ya, .3), (-ra, ya, .2), (-rb, yb, .3)][:0] or [(-ra, ya, 1.45), (-rb, yb, 1.35), (-rb * .7, yb, .2), (-ra * .7, ya, .2)], [(0, 1, 2, 3), (3, 2, 1, 0)]); face('paint', 0x1f5fa0 if i % 2 else 0xf0c040, [(ra, ya, 1.45), (rb, yb, 1.35), (rb * .7, yb, .2), (ra * .7, ya, .2)], [(0, 1, 2, 3), (3, 2, 1, 0)]); face('paint', 0x1f5fa0 if i % 2 else 0xf0c040, [(-ra * .7, ya, .2), (-rb * .7, yb, .2), (rb * .7, yb, .2), (ra * .7, ya, .2)], [(0, 1, 2, 3), (3, 2, 1, 0)])
    bx(-.84, .84, 4.7, 4.95, .25, 1.75, 'paint', 0xf0c040); lv() and cb(0, 4.95, 1.6, .14, .4, .14, 'paint', 0xc8362a)


@model('mot_lanai', reach=2)
def mot_lanai():
    """The Lanai: a steep A of cedar shingles over the lobby, lava stone, torches; rooms in green. 40 wide."""
    with at(7, 0, -8): wing(26, 8, 2, 0xcfe4d0, (0x2f6a4a, 0xe0862a), 'bars', 0x5a3a22, 0x6a4a2e, seed=5)
    for s in (-1, 1): q = [(-13 + s * 7.6, .4, 2.5), (-13, 11.5, 5.5), (-13, 10.5, -10), (-13 + s * 7.6, .4, -9)]; q = q if s > 0 else q[::-1]; face('wood', 0x7a5232, q, [(0, 1, 2, 3)], [(0, 0), (13, 0), (13, 11), (0, 11)]); face('wood', 0x5a3c24, [(x - s * .25, y - .15, z) for x, y, z in q[::-1]], [(0, 1, 2, 3)]); rod((-13 + s * 7.9, 0, 2.6), (-13 - s * .5, 12.2, 5.7), .2, 'wood', 0x3f2816, 5); lv() and tube([(-13 + s * 7.5, .7, 2.75), (-13 - s * .1, 11.2, 5.75)], 0x50f0a0, .05)
    pane(-19, -7, .1, 3.4, .2, (4, 1), .4); face('room', GLASS, [(-17.3, 3.4, .2), (-8.7, 3.4, .2), (-13, 9.6, .2)], [(0, 1, 2)], [(0, 1), (3, 1), (1.5, 2)]); lv() and bars(-19, -7, .1, 3.4, .2, .32, 6, 1, .09, 'wood', 0x3f2816); words('LANAI', 1.1, 'neon', 0xffa030, -13, 4.3, .4, .1)
    for s in (-1, 1): bx(-13 + s * 6.6, -13 + s * 8.6, 0, 1.9, .8, 2.4, 'stone', 0x4a4540, 'b')
    bx(-20, 20, 0, .06, -8, 2, 'asphalt', 0x5b5a5e, 'b'); stair(-7.4, -7.6, col=0x5a3a22)


@model('sign_lanai', reach=1.5)
def sign_lanai():
    """Three carved boards on a pole, a hibiscus in neon."""
    cyl(-1.9, 0, 0, 9.4, .22, 7 if lv() == 2 else 4, 'wood', 0x5a3a22); [slab(-1.6 + i * .2, 3.2 - i * .3, 6.6 - i * 1.7, 8.0 - i * 1.7, -.15, .15, 'wood', c, .04) for i, c in enumerate((0x2f6a4a, 0xb0502a, 0x2a5a7a))]
    for s in (1, -1):
        with at(.75, 0, 0, 0 if s > 0 else PI): words('LANAI', 1.1, 'neon', 0xffe070, 0, 7.3, .16, .09, far=True); words('OCEAN MOTEL', .5, 'neon', 0xfff4e0, 0, 5.6, .16, .07); words('NO VACANCY', .48, 'neon', 0xff6a5a, 0, 3.9, .16, .07)
    star(-1.9, 9.9, 0, 1.2, 0xff4a7a, 5); ball(-1.9, 9.9, .1, .28, 'neon', 0xffe060, 6, 4)


# ---------------------------------------------------------------- food and shops

def shops(w, d, h, fronts, wall=0xf6efe2, tint=1, seed=0, stall=4.2, z=0, awn=None, back=True):
    """Shop windows side by side. fronts: colours of the sign bands, one a shop."""
    n = len(fronts); items = []
    for i in range(n): x = -w / 2 + w * (i + .5) / n; s = w / n; items += [dict(x=x - s * .14, y=.35, w=s * .56, h=stall - 1.35, k='shop', frame=0x2a2c30, transom=0, seed=hashy(i, seed)), dict(x=x + s * .31, y=0, w=1.2 if s < 6 else 1.7, h=stall - 1.0, k='glassdoor', leaves=1 if s < 6 else 2, frame=0x2a2c30)]
    facade(-w / 2, w / 2, 0, h, items, 'plaster', wall, tint)
    for i, c in enumerate(fronts):
        x = -w / 2 + w * (i + .5) / n; s = w / n; slab(x - s * .46, x + s * .46, stall - .7, stall + .35, 0, .18, 'metal', c, .03)
    for q in 'lr' + ('k' if back else ''):
        with side(q, w, d): L = w if q == 'k' else d; facade(-L / 2, L / 2, 0, h, [dict(x=-L * .3, w=1.1, h=2.1, k='door', dk='metal', dc=0x7a7d80), dict(x=L * .1, w=2.4, h=2.6, k='roll')] if q == 'k' and lv() else [], 'plaster', wall, tint, .5)
    parapet(-w / 2, w / 2, -d, 0, h - .5, .5, .25, 'plaster', wall, tint=tint); lv() == 2 and [ac(-w * .3 + i * w * .3, h - .5, -d * (.4 + .1 * (i % 2)), 1.4, 1.1, 1.3) for i in range(3)]


@model('deli')
def deli():
    """Rosenblum's: chrome, red booths behind plate glass, a sandwich the size of a car on the roof. 22 wide."""
    w = 22; shops(w, 15, 5.2, [0xb8242a] * 2, 0xf4f0e8, 0, 1); [bx(-w / 2, w / 2, y, y + .12, .0, .06, 'chrome', 0xd8dcde, 'k') for y in ((.5, .9, 4.75, 5.0) if lv() else (4.8,))]
    words("ROSENBLUM'S", 1.0, 'neon', 0xffe8c0, -5.5, 4.0, .19, .08); words('DELICATESSEN', .85, 'neon', 0xffe8c0, 5.5, 4.0, .19, .08); lv() and tube([(-11, 5.3, .1), (11, 5.3, .1)], 0xff4a4a, .06)
    with at(0, 5.3, -3.2, .12):  # the sandwich
        [bx(x - .12, x + .12, -.6, 1.2, -.12, .12, 'metal', 0x50555a) for x in (-2.6, 2.6)]
        for y, h, c, g, k in ((1.2, .55, 0xc98a48, 0, 'paint'), (1.75, .28, 0xb84a4a, .3, 'paint'), (2.03, .2, 0xd8706a, .15, 'paint'), (2.23, .16, 0xf4d060, .4, 'paint'), (2.39, .3, 0xb84a4a, .2, 'paint'), (2.69, .14, 0x6fae48, .5, 'leaf'), (2.83, .75, 0xc98a48, 0, 'paint')): O = ell(18 if lv() == 2 else 10, 3.5 + g * .5, 1.7 + g * .5, 3.2); band(O, grow(O, -.35 if y > 2.8 else 0), y, y + h, k, c, smooth=50); deck(grow(O, -.35 if y > 2.8 else 0), y + h, k, c)
        for x in (-1.6, 1.6): rod((x, 3.4, 0), (x, 5.0, 0), .05, 'wood', 0xe8c890, 5); ball(x, 5.0, 0, .3, 'paint', 0x7a9a3a, 8, 5, (1, .8, 1)); ball(x, 5.02, .26, .08, 'paint', 0xc8302a, 5, 4)
    [cb(x, .55, -2.4, 1.3, .9, .5, 'fabric', 0xb8242a) for x in ()]; awning(-10.8, -.4, 3.25, 1.5, .55, 0xffffff, 0xb8242a, .5, 0, 0); awning(.4, 10.8, 3.25, 1.5, .55, 0xffffff, 0xb8242a, .5, 0, 0)


@model('matry')
def matry():
    """The Matryoshka Market: brick and white, three striped domes, a doll by the door. 26 wide."""
    w = 26; shops(w, 16, 6.2, [0x1f3f8a, 0xc8283c, 0x1f3f8a], 0xc8563f, 0, 2); lv() and [bx(-w / 2, w / 2, y, y + .22, 0, .1, 'plaster', 0xfaf6ec, 'k') for y in (4.9, 5.6)]
    words('MATRYOSHKA', .9, 'neon', 0xffe070, 0, 3.98, .19, .09); words('CAVIAR', .8, 'sign', 0xffffff, -8.6, 3.98, .19, .06); words('БАКАЛЕЯ', .75, 'sign', 0xffffff, 8.6, 3.98, .19, .06)
    for x, r, c1, c2 in ((-9.5, 1.4, 0x2f8f6a, 0xf0c848), (0, 2.0, 0xc8283c, 0xfaf6ec), (9.5, 1.4, 0x2a5fb0, 0xf0c848)):
        turn([(r * .8, 5.7), (r * .8, 6.2 + r)], 8, 'plaster', 0xfaf6ec, x, -2.6, smooth=20); m = 12 if lv() == 2 else 8; prof = [(.8, 0), (1.15, .45), (1.2, .85), (.95, 1.35), (.45, 1.85), (.1, 2.4), (.03, 2.9)]; V = [(x + math.cos((i + j * .7) / m * TAU) * a * r, 6.2 + r + b * r, -2.6 - math.sin((i + j * .7) / m * TAU) * a * r) for j, (a, b) in enumerate(prof) for i in range(m)]
        for i in range(m): face('paint', c1 if i % 2 else c2, [V[j * m + q] for j in range(7) for q in (i, (i + 1) % m)], [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(6)], smooth=70)
        ball(x, 6.2 + r * 3.95, -2.6, .16, 'neon', 0xffd860, 6, 4)
    with at(10.9, 0, 2.2, s=1.15): doll()


def doll(c=0xc8283c):
    n = 14 if lv() == 2 else 8; turn([(.62, 0), (.82, .35), (.84, .9), (.66, 1.45), (.52, 1.62)], n, 'paint', [c, c, 0xf0b030, 0xf0b030, 0xf0b030], cap='', smooth=70); turn([(.52, 1.62), (.6, 1.95), (.5, 2.35), (.22, 2.6), (.02, 2.66)], n, 'paint', c, cap='', smooth=70)
    ball(0, 2.02, .24, .4, 'paint', 0xf8d8b8, 10 if lv() == 2 else 6, 6, (1, 1.05, 1)); lv() == 2 and ([ball(s * .15, 2.08, .62, .045, 'paint', 0x1a1a20, 5, 4) for s in (-1, 1)], [ball(s * .22, 1.94, .57, .07, 'paint', 0xf08a80, 6, 4, (1, 1, .4)) for s in (-1, 1)], ball(0, 1.88, .64, .05, 'paint', 0xc8202a, 6, 4, (1.4, .8, .5)), [ball(math.sin(a) * .8, .75 + .16 * (i % 2), math.cos(a) * .8, .13, 'paint', 0xffffff if i % 2 else 0x3a8a4a, 6, 4) for i, a in enumerate(np.linspace(-1, 1, 7))])


@model('plaza_a')
def plaza_a():
    """A row of six shops behind an arcade, a clock tower on the corner. 42 wide."""
    w = 42; shops(w, 16, 5.6, [0x1f7a80, 0xe0862a, 0x3a3f8a, 0xc83a5a, 0x2f7a4a, 0x7a4a9a], 0xf8ead2, 1, 3)
    arches(-w / 2, w / 2, 9, 2.7, .9, 4.9, .4, .6, 'plaster', 0xf8ead2, z=3.2, tint=1); bx(-w / 2, w / 2, 4.6, 4.8, 0, 2.8, 'plaster', 0xe6d8c0, 't', tint=1); tiles((-w / 2 - .3, 4.7, 3.7), (w / 2 + .3, 4.7, 3.7), (w / 2 + .3, 6.4, .2), (-w / 2 - .3, 6.4, .2), 0xc0603c); bx(-w / 2, w / 2, 0, .12, 0, 3.5, 'tiles' if False else 'stone', 0xcbb89a, 'b'); spots(-19, 19, 1.7, 4.58, 9)
    with at(w / 2 - 2.6, 0, 2.4): bx(-2.4, 2.4, 0, 9.6, -4.8, 0, 'plaster', 0xf4dfba, 'b', tint=1); hip(-2.5, 2.5, -4.8, 0, 9.6, 1.9, .5); qd((-1.1, 6.6, .04), (1.1, 6.6, .04), (1.1, 8.8, .04), (-1.1, 8.8, .04), 'lamp', 0xfff0c8); lv() and (bx(-.05, .05, 7.7, 8.5, .05, .09, 'paint', 0x22242a), bx(-.05, .6, 7.66, 7.74, .05, .09, 'paint', 0x22242a)); arches(-2.4, 2.4, 1, 2.6, 1.0, 4.4, .3, 1.6, 'plaster', 0xfff4dc, z=.12)


def spots(x0, x1, z, y, n, col=LIGHT):
    if lv() == 2: [cb(x, y - .03, z, .3, .04, .3, 'lamp', col, 't') for x in np.linspace(x0, x1, n)]
    elif lv() == 1: bx(x0, x1, y - .03, y, z - .08, z + .08, 'lamp', col, 't')


@model('plaza_b')
def plaza_b():
    """Two storeys of white shelves: shops below, dentists and travel agents above, a stair in a glass drum. 34 wide."""
    w = 34; shops(w, 15, 4.4, [0x22262c] * 5, 0xfaf8f4, 0, 4, 3.7); n = 10
    with at(0, 4.4, -1.6): facade(-w / 2, w / 2, 0, 4.2, [dict(x=-w / 2 + w * (i + .5) / n, y=.5, w=w / n - .5, h=2.9, k='slide', frame=0x3a3e44, seed=hashy(i, 8)) for i in range(n)], 'plaster', 0xfaf8f4)
    for s in 'lr':
        with side(s, w, 15): facade(-7.5, 5.9 if s == 'l' else 7.5, 4.4, 8.6, [], 'plaster', 0xf0ece4)
    slab(-w / 2 - 1, w / 2 + 1, 4.3, 4.62, -1.6, 2.4, 'plaster', 0xffffff, .04); slab(-w / 2 - 1, w / 2 + 1, 8.6, 9.0, -15, 2.0, 'plaster', 0xffffff, .04); railing((-w / 2 - .9, 4.62, 2.3), (w / 2 + .9, 4.62, 2.3), 1.0, 0x3a3e44); spots(-15, 15, 1.2, 4.3, 8); lv() and bx(-w / 2 - 1, w / 2 + 1, 8.52, 8.6, 1.7, 1.9, 'neon', 0x7fd8ff)
    turn([(2.6, 0), (2.6, 10.2)], 14 if lv() == 2 else 8, 'glass', 0x5f8a94, -w / 2 + 2, 1.6, cap='t'); lv() and [turn([(2.68, y), (2.68, y + .16)], 14 if lv() == 2 else 8, 'metal', 0xf4f4f2, -w / 2 + 2, 1.6, cap='') for y in (0, 3.3, 6.6, 10.1)]
    for i, (t, c) in enumerate((('PEARL DENTAL', 0x7fe8ff), ('VOLGA TRAVEL', 0xffd070), ('SUNNY ISLES REALTY', 0xffffff))): words(t, .55, 'neon', c, -7 + i * 9.5, 8.2, -1.58, .06)


@model('office')
def office_():
    """A bank of blue glass and travertine on a corner, seven storeys. 28 wide."""
    w, d, F, h = 28, 20, 7, 3.7; H = F * h + 1
    for s in 'frkl':
        with side(s, w, d):
            L = w if s in 'fk' else d; n = round(L / 1.9); qd((-L / 2, 0, -.3), (L / 2, 0, -.3), (L / 2, H, -.3), (-L / 2, H, -.3), 'room', 0x10202c, uv=(0, 0, n / 2, F), seed=ord(s) * .013)
            for f in range(F + 1): bx(-L / 2, L / 2, f * h + (.6 if f else 0), f * h + 1.05 + (.35 if f else 0), -.35, 0, 'stone', 0xe2d6c0, 'k')
            lv() and [bx(-L / 2 + L * i / n - .06, -L / 2 + L * i / n + .06, 1, H, -.3, .12, 'metal', 0xd6dadc, 'kb') for i in range(0, n + 1, 1 if lv() == 2 else 2)]
    bx(w / 2 - 6, w / 2 + .5, 0, H + 3, -7, .5, 'stone', 0xd9cbb0, 'b'); bx(-w / 2, w / 2, H - .1, H + .5, -d, 0, 'stone', 0xe2d6c0, 'b'); words('ATLÁNTICA', 1.3, 'neon', 0x9fe0ff, w / 2 - 14, H - .9, .13, .1); lv() and [ac(x, H + .5, -11, 2.4, 1.6, 2.2) for x in (-8, -4)]; slab(-9, 3, 4.0, 4.3, 0, 3, 'metal', 0xe8ebec, .04); doors_ = None


@model('garage_g', reach=2.5)
def garage_g():
    """A car park dressed in green screens and slats, four decks. 40 wide."""
    w, d, F, h = 40, 30, 4, 3.0
    for f in range(F + 1): bx(-w / 2, w / 2, f * h - .3 + (.3 if f == 0 else 0), f * h + (.1 if f == 0 else .75), -d, 0, 'concrete', 0xe4ded2, 'b' if f == 0 else 'tb'); deck(rr(w - .4, d - .4, 0, 0) + (0, -d / 2), f * h + .05, 'concrete', 0xa9a59b); f and lv() and deck(rr(w - .4, d - .4, 0, 0) + (0, -d / 2), f * h - .28, 'concrete', 0x9a968c, False); f and f < F and lv() == 2 and [cb(x, f * h - .36, -d * .3, 1.4, .07, .2, 'lamp', LIGHT, 't') for x in np.linspace(-w * .4, w * .4, 5)]
    for x in np.linspace(-w / 2 + .4, w / 2 - .4, 6): [bx(x - .3, x + .3, 0, F * h, z - .3, z + .3, 'concrete', 0xd6d0c4, 'tb') for z in (-.4, -d / 2, -d + .4)]
    for a, b, k in ((-19.6, -12.4, 'g'), (-11.6, -4.4, 's'), (4.4, 11.6, 'g'), (12.4, 19.6, 's')):
        if k == 'g': qd((a, 3.2, .25), (b, 3.2, .25), (b, F * h + .9, .25), (a, F * h + .9, .25), 'leaf', 0x487a34, both=True); lv() == 2 and [greens(x, y, .3, 2.2, .9, 0xe0408a if hashy(x, y) < .35 else None, 22) for x in np.arange(a + 1, b, 2.1) for y in np.arange(3.8, F * h, 1.9)]
        else: lv() and [bx(x - .05, x + .05, 3.2, F * h + 1.2, .1, .42, 'wood', 0xb07a48) for x in np.arange(a, b, .42 if lv() == 2 else .84)]
    bx(-4, 4, 2.9, 3.4, 0, .5, 'metal', 0x2a6fb0); words('PARK', .5, 'sign', 0xffffff, 0, 3.15, .5, .04); rng_ = rnd(5); lv() and [parked(x, F * h + .08, z, rng_.choice([0xf2f2f0, 0x1c1e22, 0xb5232a, 0x23467e, 0x9aa0a6])) for x in np.linspace(-16, 16, 8) for z in (-6, -24) if rng_.random() < .7]


def parked(x, y, z, c): bx(x - .9, x + .9, y + .25, y + .85, z - 2.2, z + 2.2, 'paint', c); bx(x - .75, x + .75, y + .85, y + 1.4, z - 1.2, z + 1.0, 'glass', 0x1a2024, 'b')


@model('apt_a')
def apt_a():
    """Four storeys of flats, round balconies, a stair tower with glass bricks. 26 wide."""
    w, d, F, h = 26, 13, 4, 3.1; items = [dict(x=x, y=f * h + .1, w=2.6, h=2.3, k='slide', seed=hashy(x, f), depth=.2) for f in range(F) for x in (-9.6, -4, 5.4, 10)]; facade(-w / 2, w / 2, 0, F * h + .8, items, 'plaster', 0xffffff, 1)
    for s in 'lrk':
        with side(s, w, d): L = w if s == 'k' else d; facade(-L / 2, L / 2, 0, F * h + .8, [dict(x=x, y=f * h + 1, w=1.5, h=1.2, k='slide', seed=hashy(x, f, 2)) for f in range(F) for x in np.arange(-L / 2 + 2.4, L / 2 - 1.5, 4.4)] if lv() else [], 'plaster', 0xffffff, 1)
    for f in range(1, F):
        for x in (-6.8, 7.7): P = curved(x - 4.6, x + 4.6, 1.7, 1.5); plan([(a, b) for a, b in P], f * h - .16, f * h, 'concrete', 0xffffff); Q = [(a, f * h + 1.0, b - .05) for a, b in P]; lv() and [pipe([(a, f * h + yy, b - .06) for a, b in P], .025, 'metal', 0xf4f4f0, 4) for yy in ((.25, .5, .75, 1.0) if lv() == 2 else (.5, 1.0))]
    bx(-.9, 2.3, 0, F * h + 2.6, 0, 1.3, 'plaster', 0xffffff, 'b', tint=1); qd((-.2, 2.9, 1.33), (1.6, 2.9, 1.33), (1.6, F * h + 1.4, 1.33), (-.2, F * h + 1.4, 1.33), 'lamp', 0xd0f0e8); lv() == 2 and [bx(-.2, 1.6, y, y + .05, 1.33, 1.36, 'concrete', 0xffffff) for y in np.arange(3.3, F * h + 1.3, .4)]; bx(-.4, 1.8, 0, 2.3, 1.3, 1.34, 'glass', 0x2a3a40); slab(-1.6, 3, 2.45, 2.65, 1.2, 3, 'concrete', 0xffffff)
    parapet(-w / 2, w / 2, -d, 0, F * h + .2, .6, .2, 'plaster', 0xffffff, tint=1); lv() == 2 and [ac(x, F * h + .2, -7, 1, .8, 1) for x in (-8, -3, 5, 9)]


@model('apt_b')
def apt_b():
    """Six modern storeys with timber screens and planted ledges. 24 wide."""
    w, d, F, h = 24, 15, 6, 3.2; H = F * h
    for s in 'lrk':
        with side(s, w, d): L = w if s == 'k' else d; facade(-L / 2, L / 2, 0, H + .9, [dict(x=x, y=f * h + .9, w=1.8, h=1.5, k='slide', frame=0x33363a, seed=hashy(x, f, 3)) for f in range(F) for x in np.arange(-L / 2 + 2.6, L / 2 - 1.6, 4.6)] if lv() else [], 'plaster', 0xf6f4f0, .6)
    pane(-w / 2, w / 2, 0, H, -1.7, (6, F), .7)
    for f in range(F + 1):
        y = f * h; slab(-w / 2, w / 2, y - .28, y, -1.7, 0, 'plaster', 0xfcfaf6, .03)
        if 0 < f < F: lv() and bx(-w / 2 + .1, w / 2 - .1, y, y + 1.05, -.12, -.07, 'glass', RAIL, 'b'); e = (f * 7) % 12 - 10; bx(e, e + 7.5, y, H if False else y + h - .28, -.1, .04, 'wood', 0xa87444, 'b') if not lv() else [bx(x - .05, x + .05, y, y + h - .28, -.14, .06, 'wood', 0xa87444, 'tb') for x in np.arange(e, e + 7.5, .3 if lv() == 2 else .75)]; lv() == 2 and greens(e + 13 if e < -2 else e - 5, y + .25, -.3, 4, .5, 0xe0508a, 40)
    for x in (-w / 2 + .15, w / 2 - .15): bx(x - .15, x + .15, 0, H + .9, -1.7, .05, 'plaster', 0xfcfaf6, 'b')
    bx(-w / 2, w / 2, H, H + .9, -.25, 0, 'plaster', 0xfcfaf6); deck(rr(w, d, 0, 0) + (0, -d / 2), H + .1, 'concrete', 0xb5b0a4); slab(-3, 3, 2.7, 2.95, -1.7, 2.4, 'wood', 0x8a5c34)


@model('town_a')
def town_a():
    """Five narrow town houses, each its own colour. 30 wide."""
    w, n, d = 30, 5, 12; C = [0xf4d8b0, 0xf4f0e8, 0xbfdcd6, 0xf2c0b0, 0xe8e0a8]
    for i in range(n):
        with at(-w / 2 + w / n * (i + .5), 0, -(i % 2) * .9):
            k = w / n; H = 9.6 + (i % 3) * .5; facade(-k / 2, k / 2, 0, H, [dict(x=-1.2, w=2.7, h=2.3, k='garage', dc=0xf2eee4), dict(x=1.7, w=1.0, h=2.3, k='door', dk='paint', dc=(0x2f6a80, 0xb8442a, 0x2f7a5a)[i % 3], light=.3), dict(x=0, y=3.4, w=3.6, h=2.3, k='french', leaves=3, rows=2), dict(x=-1.1, y=6.7, w=1.3, h=1.6, k='sash', shutters=0x3a6a78 if i % 2 else 0x7a4a38), dict(x=1.1 + .4, y=6.7, w=1.3, h=1.6, k='sash')], 'plaster', C[i])
            with at(0, 3.35, 0): balcony(-2.3, 2.3, 0, 1.3, iron=0x26282c, scroll=False)
            [bx(s * k / 2, s * (k / 2 - .2), 0, H, -d, -.02, 'plaster', C[i], 'b') for s in (-1, 1) if (i, s) not in ((0, -1), (n - 1, 1))]; bx(-k / 2, k / 2, 0, H, -d, -d + .2, 'plaster', C[i], 'b')
            if i % 2: gable(-k / 2, k / 2, -d, 0, H, 1.9, .35, 0xb8593a, along='z', wall=('plaster', C[i]))
            else: parapet(-k / 2, k / 2, -d, 0, H - .1, .8, .2, 'plaster', C[i])
    for q, H, c, m in (('l', 9.6, C[0], 0x3a6a78), ('r', 10.1, C[4], 0xb8442a)):  # the ends of the row look out too
        with side(q, w, d):
            facade(-d / 2, d / 2, 0, H, [dict(x=x, y=y, w=1.2, h=1.6, k='sash', shutters=m) for y in (3.5, 6.7) for x in (-3.4, 0, 3.4)] + [dict(x=2.6, y=1.0, w=2.2, h=1.5, k='slide')], 'plaster', c); lv() == 2 and [greens(-3.2 + i * .8, .2, .32, 1.1, 2.6, 0xe8408a if i % 2 else None, 30) for i in range(3)]
