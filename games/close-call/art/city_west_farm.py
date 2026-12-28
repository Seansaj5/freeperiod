"""The Redland: crop rows, groves, greenhouses, barns, silos, irrigation, tractors, a fruit stand, cattle, and a castle cut from
coral rock. Rows run along z, away from the road; buildings look along +z."""
from city_west_kit import *
from city_west_wild import foliage, blade, thatch, planks, ringed

RED, TIN, CORAL = 0xffffff, 0xb0b8b8, 0xd8ccb0


def tray(x, y, z, w, d, h, i, tilt=0):
    """An open wooden tray with fruit lying on top."""
    c = [0xf08a24, 0xd83a24, 0xe8c23a, 0x6a9a3a, 0x9a3a4a, 0xe8a040, 0xb8c050][i % 7]
    with at(x, y, z, rx=tilt):
        bx(-w / 2, w / 2, 0, h, -d / 2, d / 2, 'wood', shade(0xb08a58, .9 + .2 * hashy(i)), 'tb'); [bx(-w / 2, w / 2, h * k - .012, h * k + .012, d / 2, d / 2 + .012, 'wood', 0x7a5c38, 'k') for k in (.33, .66)]; qd((-w / 2, h * .8, d / 2), (w / 2, h * .8, d / 2), (w / 2, h * .8, -d / 2), (-w / 2, h * .8, -d / 2), 'skin', shade(c, .7)); m = 5
        [ball((a + .5 - m / 2 + .3 * hashy(a, b, i)) * w / m * .95, h * .86 + .03 * hashy(b, a), (b + .5 - m / 2) * d / m * .92, w / m * .52, 'skin', shade(c, .85 + .3 * hashy(a, b)), 5, 3) for a in range(m) for b in range(m)]


def leafy(z0, z1, w, h, n, size, cols, seed=0, y0=.05):
    """A low hedge of leaves along z."""
    k = {2: n, 1: n // 3, 0: max(2, n // 9)}[lv()]; foliage([((hashy(i, seed) - .5) * w * .5, y0 + h * (.35 + .45 * hashy(i, seed, 2)), z0 + (z1 - z0) * (i + .5) / k, w * .42, {2: 11, 1: 5, 0: 3}[lv()]) for i in range(k)], size * {2: 1, 1: 1.5, 0: 2.1}[lv()], cols, seed=seed, flat=h / w * .9, slim=lv() == 2)


@model('tomato_row', leaf=True, reach=.5)
def tomato_row():
    """Four metres of staked tomatoes on a bed of soil, fruit in three colours."""
    leafy(-2, 2, .8, 1.15, 30, .11, [0x4f7a34, 0x628a3e, 0x3f6a2e], 1)
    if lv():
        [rod((0, 0, z), (0, 1.45, z), .02, 'wood', 0xb09a74, 4) for z in (-1.6, 0, 1.6)]; [rod((s * .06, y, -2), (s * .06, y, 2), .006, 'fabric', 0xe0dcc8, 3) for s in (-1, 1) for y in ((.5, .9, 1.25) if lv() == 2 else ())]
        for i in range(26 if lv() == 2 else 9): s = 1 if i % 2 else -1; ball(s * (.30 + .12 * hashy(i)), .25 + .75 * hashy(i, 2), -1.9 + 3.8 * hashy(i, 3), .05 if lv() == 2 else .07, 'skin', [0xd83a24, 0xd83a24, 0xe08a30, 0x8aa040][i % 4], 6 if lv() == 2 else 4, 4 if lv() == 2 else 2)


@model('veg_row', leaf=True, reach=.4)
def veg_row():
    """Four metres of cabbages and lettuce."""
    n = {2: 9, 1: 7, 0: 4}[lv()]
    for i in range(n):
        z = -2 + 4 * (i + .5) / n; r = .24 + .05 * hashy(i); c = blend(0x6f9a4a, 0x8fb45a, hashy(i, 2)); m = {2: 9, 1: 5, 0: 3}[lv()]
        for j in range(m): a = j * 2.4 + i; t = j / m; d = r * (1.25 - .7 * t); x, y = math.cos(a), math.sin(a); p = (x * .05, .04, z + y * .05); q = (x * d, .16 + .16 * t, z + y * d); s = (-y * d * .55, 0, x * d * .55); face('leaf', blend(c, 0xc0d490, t * .6), [p, (q[0] * .6 + s[0], q[1] * .7, z + (q[2] - z) * .6 + s[2]), q, (q[0] * .6 - s[0], q[1] * .7, z + (q[2] - z) * .6 - s[2])], [(0, 1, 2, 3)], smooth=80)
        lv() == 2 and ball(0, .16, z, r * .42, 'leaf', blend(c, 0xd0e0a0, .6), 7, 4)


@model('berry_row', leaf=True, reach=.4)
def berry_row():
    """Four metres of strawberries on a bed under black sheeting."""
    qd((-.36, .02, 2), (-.26, .22, 2), (-.26, .22, -2), (-.36, .02, -2), 'rubber', 0x2a2c30, both=True); qd((-.26, .22, 2), (.26, .22, 2), (.26, .22, -2), (-.26, .22, -2), 'rubber', 0x34363a, both=True); qd((.26, .22, 2), (.36, .02, 2), (.36, .02, -2), (.26, .22, -2), 'rubber', 0x2a2c30, both=True)
    leafy(-2, 2, .5, .22, 26, .075, [0x3f7a34, 0x559040], 3, .2); lv() and [ball((-1 if i % 2 else 1) * (.22 + .1 * hashy(i)), .24, -1.9 + 3.8 * hashy(i, 3), .032 if lv() == 2 else .05, 'skin', 0xd82a30, 5, 3, (1, 1.2, 1)) for i in range(22 if lv() == 2 else 7)]


def fruit_tree(h, r, cols, fruit, n):
    k = {2: n * 2, 1: n // 3, 0: 9}[lv()]; foliage([(0, h * .62, 0, r, k), (r * .35, h * .5, r * .3, r * .7, k // 3), (-r * .3, h * .52, -r * .35, r * .7, k // 3)], {2: .17, 1: .36, 0: .95}[lv()], cols, flat=h * .34 / r, slim=lv() > 0); pipe([(0, -.1, 0), (.06, h * .25, .03), (0, h * .55, 0)], lambda t: .15 - .05 * t, 'bark', 0x8a7a66, 7 if lv() == 2 else 3)
    if lv():
        ball(0, h * .6, 0, r * .62, 'leaf', shade(cols[0], .62), 8 if lv() == 2 else 5, 5 if lv() == 2 else 3, (1, h * .36 / r, 1))
        for i in range(34 if lv() == 2 else 12): a = i * 2.4; e = -.5 + 1.5 * hashy(i); ball(math.cos(a) * math.cos(e) * r * 1.0, h * .6 + math.sin(e) * h * .36, math.sin(a) * math.cos(e) * r * 1.0, .07 if lv() == 2 else .11, 'skin', fruit, 6 if lv() == 2 else 4, 4 if lv() == 2 else 2)


@model('orange_tree', leaf=True, reach=1.4)
def orange_tree(): fruit_tree(3.6, 1.75, [0x3f6a2c, 0x4f7a32, 0x345c28], 0xf08a24, 260)
@model('avocado_tree', leaf=True, reach=1.6)
def avocado_tree(): fruit_tree(5.6, 2.5, [0x35602e, 0x4a7438, 0x2c5228], 0x4a6a2a, 320)


@model('pot_palm', leaf=True, reach=.6)
def pot_palm():
    """A young palm for sale in its black pot, 2.6 m."""
    turn([(.22, 0), (.29, .5), (.31, .5), (.31, .56)], 10 if lv() == 2 else 5, 'rubber', 0x22242a); rod((0, .5, 0), (.02, 1.15, 0), .07, 'bark', 0x9a8a6c, 6 if lv() == 2 else 3, .04); n = {2: 10, 1: 7, 0: 4}[lv()]
    for i in range(n):
        a = i * 2.4; e = 1.2 - 1.0 * hashy(i); L = 1.35; d = np.array([math.cos(a), 0, math.sin(a)]); s = np.array([-math.sin(a), 0, math.cos(a)]); P = [np.array([0, 1.1, 0]) + d * L * t * math.cos(e) + np.array([0, L * (t * math.sin(e) - .55 * t * t), 0]) for t in np.linspace(0, 1, 6 if lv() == 2 else 3)]
        if lv() < 2: V = [p + q * s * w for p, w in zip(P, (.06, .26, .03)) for q in (-1, 1)]; face('leaf', 0x5f8a3c, V, [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(2)], sway=.2); continue
        for j in range(1, 11):
            t = j / 10; p = np.array([np.interp(t, np.linspace(0, 1, 6), [q[k] for q in P]) for k in range(3)]); w = .42 * math.sin(PI * (.12 + .85 * t))
            for q in (-1, 1): face('leaf', shade(0x5f8a3c, .85 + .3 * t), [p, p + d * .05 + q * s * w * .5 - (0, .02, 0), p + d * .16 + q * s * w - (0, .10, 0)], [(0, 1, 2)], sway=.25)


@model('hoop_house', reach=1.4)
def hoop_house():
    """An orchid house: a tunnel of milky plastic over steel hoops, 7.6 by 24 m, its lamps pink all night. Tint: the lamps."""
    n = {2: 12, 1: 8, 0: 5}[lv()]; A = np.linspace(PI, 0, n + 1); P = [(math.cos(a) * 3.8, .6 + math.sin(a) * 2.9) for a in A]; W = 0xe8ece6
    loft([[(x, y, z) for x, y in [(-3.8, 0)] + P + [(3.8, 0)]] for z in (-24, 0)], 'fabric', W, closed=False, caps=False)
    for z, s in ((0, 1), (-24, -1)):
        V = [(x, y, z) for x, y in [(-3.8, 0), (3.8, 0)] + P[::-1]]; V = [(-3.8, 0, z), (-1.1, 0, z), (-1.1, 2.3, z), (1.1, 2.3, z), (1.1, 0, z), (3.8, 0, z)] + [(x, y, z) for x, y in P[::-1]]; face('fabric', shade(W, .94), V, [tuple(range(len(V))) if s > 0 else tuple(range(len(V)))[::-1]]); qd(*[(s * a, b, z - s * .02) for a, b in ((-1.1, 0), (1.1, 0), (1.1, 2.3), (-1.1, 2.3))], 'neon', 0xb0a0b0, tint=1)
    if lv():
        for z in (np.linspace(-24, 0, 11) if lv() == 2 else (-24, -12, 0)): pipe([(x * 1.012, y * 1.01, z) for x, y in [(-3.8, 0)] + P + [(3.8, 0)]], .035, 'metal', 0x9aa2a2, 4)
        for s in (-1, 1): bx(s * 3.86 - .03, s * 3.86 + .03, .45, .62, -24, 0, 'neon', WHITE, tint=1); bx(s * 1.1 - .06, s * 1.1 + .06, 0, 2.4, 0, .08, 'wood', 0x9a8a6a)
        bx(-1.16, 1.16, 2.3, 2.42, 0, .08, 'wood', 0x9a8a6a)
        with at(0, 2.95, .06): cyl(0, 0, 0, .01, .01, 4, 'metal', TIN); [rod((0, 0, 0), (math.cos(a) * .32, math.sin(a) * .32, 0), .05, 'metal', 0x5a6068, 3) for a in (0, 1.57, 3.14, 4.71)]


@model('greenhouse', reach=1.6)
def greenhouse():
    """A glass greenhouse with benches of seedlings inside, 9 by 24 m."""
    l = lv(); W, H, D = 4.5, 2.6, 24; c = 0xe8ece8; n = 12 if l == 2 else 4 if l else 1; slab(-W, W, 0, .5, -D, 0, 'concrete', 0xb8b0a2, .03)
    for s in (-1, 1):
        qd(*[(s * W, a, b) for a, b in (((.5, 0), (.5, -D), (H, -D), (H, 0)) if s > 0 else ((.5, -D), (.5, 0), (H, 0), (H, -D)))], 'glass', 0x5a7a78); P = [(s * W, H, 0), (s * W, H, -D), (0, H + 1.6, -D), (0, H + 1.6, 0)]; qd(*(P if s > 0 else [P[1], P[0], P[3], P[2]]), 'glass', 0x6a8a88)
        for i in range(n + 1): z = -D * i / n; l and (rod((s * W, .5, z), (s * W, H, z), .035, 'metal', c, 4), rod((s * W, H, z), (0, H + 1.6, z), .035, 'metal', c, 4))
        l and [rod((s * W * (1 - t), H + 1.6 * t, 0), (s * W * (1 - t), H + 1.6 * t, -D), .04, 'metal', c, 4) for t in ((0, .5, 1) if l == 2 else (0, 1))]
    for z, s in ((0, 1), (-D, -1)): V = [(-W, .5, z), (W, .5, z), (W, H, z), (0, H + 1.6, z), (-W, H, z)]; face('glass', 0x5a7a78, V, [(0, 1, 2, 3, 4) if s > 0 else (4, 3, 2, 1, 0)]); l and [rod((x, .5, z), (x, H + 1.6 * (1 - abs(x) / W), z), .035, 'metal', c, 4) for x in (-3, -1, 1, 3)]
    l and (slab(-.95, .95, .05, 2.4, .0, .06, 'glass', 0x40585a, 0), [bx(x - .04, x + .04, 0, 2.45, 0, .1, 'metal', c) for x in (-1, 0, 1)])


@model('pivot')
def pivot():
    """A centre-pivot irrigation arm, 62 m along +x: trussed pipe on five wheeled towers with hanging sprays."""
    l = lv(); rod((0, 0, 0), (0, 4.2, 0), .14, 'metal', TIN, 7 if l == 2 else 4); [rod((x, 0, z), (0, 4, 0), .05, 'metal', TIN, 4) for x in (-1.2, 1.2) for z in (-1.2, 1.2)]
    for i in range(5):
        a, b = i * 12.4, i * 12.4 + 12.4; m = 6 if l == 2 else 2; P = [(a + 12.4 * j / m, 3.8 + .75 * math.sin(PI * j / m), 0) for j in range(m + 1)]; pipe(P, .09, 'metal', 0xc8cecc, 6 if l == 2 else 3)
        if l:
            Q = [(p[0], p[1] - .95 * math.sin(PI * j / m) - .02, 0) for j, p in enumerate(P)]; [pipe([(q[0], q[1], s * .55 * math.sin(PI * j / m)) for j, q in enumerate(Q)], .022, 'metal', 0x9aa2a2, 3) for s in (-1, 1)]; [rod(p, (q[0], q[1], s * .55 * math.sin(PI * j / m)), .02, 'metal', 0x9aa2a2, 3) for j, (p, q) in enumerate(zip(P, Q)) if 0 < j < m for s in (-1, 1)]; l == 2 and [(rod(p, (p[0], 1.5, 0), .014, 'rubber', DARK, 3), turn([(.02, 1.38), (.08, 1.46), (.02, 1.5)], 6, 'plaster', 0x3f7ab0, p[0], 0)) for p in P[1:]]
        [rod((b, 3.8, 0), (b, .55, s * 1.7), .06, 'metal', 0xc8cecc, 4) for s in (-1, 1)]; rod((b, .55, -1.7), (b, .55, 1.7), .06, 'metal', 0xc8cecc, 4); [rod((b - .16, .6, s * 1.7), (b + .16, .6, s * 1.7), .6, 'rubber', TYRE_, 14 if l == 2 else 6, cap=True) for s in (-1, 1)]
TYRE_ = 0x1a1a1c


@model('tractor', reach=.7)
def tractor():
    """A farm tractor with a cab, 4 m. Tint: its bonnet and wings."""
    l = lv(); n = 20 if l == 2 else 9 if l else 6
    for s in (-1, 1):
        rod((s * .78, .85, -.9), (s * 1.22, .85, -.9), .85, 'rubber', TYRE_, n, cap=True); rod((s * .80, .85, -.9), (s * 1.235, .85, -.9), .44, 'metal', 0xe0b040, 12 if l == 2 else 5, cap=True); rod((s * .62, .48, 1.35), (s * .92, .48, 1.35), .48, 'rubber', TYRE_, n, cap=True); rod((s * .64, .48, 1.35), (s * .935, .48, 1.35), .26, 'metal', 0xe0b040, 10 if l == 2 else 5, cap=True)
        if l == 2: [rod((s * .80, .85 + math.sin(a) * .87, -.9 + math.cos(a) * .87), (s * 1.2, .85 + math.sin(a + .16) * .87, -.9 + math.cos(a + .16) * .87), .035, 'rubber', TYRE_, 4) for a in np.linspace(0, TAU, 19)[:-1]]
        pipe([(s * 1.0, 1.0, -.02), (s * 1.0, 1.62, -.35), (s * 1.0, 1.82, -.9), (s * 1.0, 1.62, -1.45), (s * 1.0, 1.35, -1.7)], .09, 'paint', WHITE, 5 if l == 2 else 3, tint=1)
    slab(-.36, .36, .75, 1.55, .15, 2.0, 'paint', WHITE, .1, tint=1); cb(0, .55, .6, .5, .4, 2.4, 'metal', 0x2a2c30); cb(0, .85, 1.99, .6, .6, .06, 'metal', 0x26282c); slab(-.62, .62, .9, 1.15, -1.5, .15, 'metal', 0x2a2c30, .05)
    [rod((x, 1.1, z), (x * .92, 2.55, z * .9), .045, 'metal', 0x26282c, 5) for x in (-.62, .62) for z in (.1, -1.35)]; slab(-.72, .72, 2.52, 2.64, -1.45, .25, 'paint', WHITE, .05, tint=1); l and (qd((-.58, 1.45, .1), (.58, 1.45, .1), (.56, 2.5, .08), (-.56, 2.5, .08), 'glass', 0x3a4a50, both=True), cb(0, 1.15, -.95, .5, .5, .5, 'fabric', 0x26282c), rod((.42, 1.5, 1.4), (.42, 2.6, 1.4), .05, 'metal', 0x5a5e60, 7), [cb(s * .24, 1.32, 2.02, .14, .14, .04, 'lamp', 0xfff2d0) for s in (-1, 1)]); rod((0, .55, -1.7), (0, .5, -2.3), .06, 'metal', 0x4a4e52, 4)


@model('barn', reach=2)
def barn():
    """A gambrel barn, 13 by 18 m, with a hay door, white boards and a tin roof. Tint: the walls."""
    l = lv(); W, D, H = 6.5, 18, 4.2; P = [(-W - .5, H - .3), (-W * .62, H + 3.2), (0, H + 4.9), (W * .62, H + 3.2), (W + .5, H - .3)]
    facade(-W, W, 0, H, [dict(x=0, y=0, w=4.2, h=3.7, k='void')] if l else [], 'wood', WHITE, 1)
    for q, w in (('l', D), ('r', D), ('k', 2 * W)):
        with side(q, 2 * W, D): facade(-w / 2, w / 2, 0, H, [dict(x=x, y=1.5, w=1.0, h=1.0, k='grid', n=(2, 2), trim=WHITE) for x in np.linspace(-w / 2 + 2.5, w / 2 - 2.5, 4)] if l else [], 'wood', WHITE, 1)
    for z, s in ((0, 1), (-D, -1)): V = [(-W, H, z), (W, H, z), (W * .62, H + 3.1, z), (0, H + 4.8, z), (-W * .62, H + 3.1, z)]; face('wood', WHITE, V, [(0, 1, 2, 3, 4) if s > 0 else (4, 3, 2, 1, 0)], tint=1)
    for (a, b), (c, d) in zip(P, P[1:]): qd((a, b, .6), (c, d, .6), (c, d, -D - .6), (a, b, -D - .6), 'metal', TIN, uv='m'); qd((c, d - .12, .6), (a, b - .12, .6), (a, b - .12, -D - .6), (c, d - .12, -D - .6), 'wood', 0x7a6a52); l and qd((a, b - .22, .61), (c, d - .22, .61), (c, d + .02, .61), (a, b + .02, .61), 'wood', T_)
    if l:
        for s in (-1, 1):  # sliding doors with crossed boards
            with at(s * 3.35, 0, .16): slab(-1.2, 1.2, .05, 3.75, -.06, .04, 'wood', WHITE, .01, tint=1); [bx(a, b, c, d, .04, .09, 'wood', T_) for a, b, c, d in ((-1.2, 1.2, .05, .25), (-1.2, 1.2, 3.55, 3.75), (-1.2, -1.02, .05, 3.75), (1.02, 1.2, .05, 3.75), (-1.2, 1.2, 1.8, 1.98))]; [rod((-1.05, y0, .065), (1.05, y1, .065), .07, 'wood', T_, 4) for y0, y1 in ((.2, 1.85), (1.95, 3.6))]
        bx(-4.7, 4.7, 3.78, 3.9, 0, .2, 'metal', 0x4a4e52); slab(-1.1, 1.1, H + 1.0, H + 3.0, 0, .06, 'wood', 0x3a2a20, .01); [bx(a, b, c, d, .02, .1, 'wood', T_) for a, b, c, d in ((-1.25, 1.25, H + .85, H + 1.0), (-1.25, 1.25, H + 3.0, H + 3.15), (-1.25, -1.1, H + .85, H + 3.15), (1.1, 1.25, H + .85, H + 3.15))]; rod((0, H + 4.3, -.4), (0, H + 4.3, 1.3), .07, 'wood', 0x6a5a44, 4)
        [bx(x - .08, x + .08, 0, H, 0, .05, 'wood', T_) for x in (-W + .08, W - .08)]; bx(-W, W, 0, .3, -.02, .06, 'stone', 0x9a9284) if l == 2 else None; [(rod((0, 0, 0), (0, 0, .01), .01, 'metal', TIN, 3), cyl(0, z, H + 4.6, H + 5.6, .4, 8, 'metal', TIN)) for z in (-5, -13)]
        for i in range(9): x, y, z = -2.6 + (i % 3) * 1.25 + .6, (i // 3) * .55, -6; slab(x - .58, x + .58, y, y + .52, z - .3, z + .3, 'fabric', 0xc8a850, .05)
T_ = 0xf2ede0


@model('silo', reach=1.4)
def silo():
    """A steel silo, 13 m, with hoops, a ladder in a cage and a pipe to the ground."""
    l = lv(); n = {2: 28, 1: 14, 0: 7}[l]; turn([(2.6, 0), (2.6, 10.6), (2.3, 11.6), (1.4, 12.5), (.3, 13.0), (.02, 13.1)], n, 'metal', 0xc3cacb); l and [turn([(2.63, y), (2.66, y + .06), (2.63, y + .12)], n, 'metal', 0x9aa2a4, cap='') for y in (np.arange(.8, 10.6, 1.1) if l == 2 else (2.5, 5, 7.5, 10))]; cyl(0, 0, 0, .3, 2.8, n, 'concrete', 0xb0a898)
    if l: [rod((x, .3, 2.72), (x, 11.2, 2.72), .03, 'metal', 0x7a8286, 4) for x in (-.24, .24)]; l == 2 and [rod((-.24, y, 2.72), (.24, y, 2.72), .018, 'metal', 0x7a8286, 3) for y in np.arange(.6, 11, .42)]; pipe([(1.0, 12.9, 0), (2.2, 12.6, .4), (3.3, 10.6, .6), (3.4, 1.4, .6)], .14, 'metal', 0x9aa2a4, 7 if l == 2 else 4)


@model('wind_pump')
def wind_pump():
    """A wind pump on a braced tower with a stock tank under it, 11 m."""
    l = lv(); W = lambda y: 1.3 - y * .115; K = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; [rod((x * W(0), 0, z * W(0)), (x * W(9.6), 9.6, z * W(9.6)), .05, 'metal', 0xa8b0b2, 4) for x, z in K]
    if l: [rod((a * W(y), y, b * W(y)), (c * W(y + 2.4), y + 2.4, d * W(y + 2.4)), .022, 'metal', 0xa8b0b2, 3) for y in (0, 2.4, 4.8, 7.2) for (a, b), (c, d) in zip(K, K[1:] + K[:1])]
    m = 16 if l == 2 else 8
    for i in range(m): a = i * TAU / m; c, s = math.cos(a), math.sin(a); face('metal', 0xd8dcda, [(c * .4 - s * .06, 10 + s * .4 + c * .06, .5), (c * 1.55 - s * .24, 10 + s * 1.55 + c * .24, .62), (c * 1.55 + s * .24, 10 + s * 1.55 - c * .24, .44), (c * .4 + s * .06, 10 + s * .4 - c * .06, .44)], [(0, 1, 2, 3), (3, 2, 1, 0)])
    rod((0, 10, .6), (0, 10, -2.2), .05, 'metal', 0x8a9294, 4); face('metal', 0xc84a34, [(0, 9.6, -1.6), (0, 9.45, -2.8), (0, 10.55, -2.8), (0, 10.4, -1.6)], [(0, 1, 2, 3), (3, 2, 1, 0)]); turn([(1.5, 0), (1.5, .7), (1.4, .7), (1.4, .55)], 18 if l == 2 else 8, 'metal', 0x9aa2a4, 3.2, .6, cap=''); cyl(3.2, .6, .5, .56, 1.42, 14 if l else 6, 'pool', 0x4a7a80)


def beast(tint, down):
    l = lv(); n = {2: 12, 1: 7, 0: 4}[l]
    ringed([(-1.05, .10, .14, 1.22), (-.95, .26, .28, 1.12), (-.5, .33, .37, 1.02), (.1, .36, .40, 1.0), (.55, .32, .38, 1.02), (.85, .20, .28, 1.12)], n, 0xffffff, None, 'fabric', 60); kw = dict(tint=1)
    for p in ACC.values(): p['tint'] = [np.full_like(np.asarray(t, float), 1.0) for t in p['tint']]
    for x, z in ((-.2, .62), (.2, .62), (-.2, -.78), (.2, -.78)): rod((x, .95, z), (x, .06, z + .02), .095, 'fabric', WHITE, 6 if l == 2 else 3, .05, **kw); l and rod((x, .1, z + .02), (x, 0, z + .03), .06, 'rubber', DARK, 6, cap=True)
    a, b = ((0, 1.22, .8), (0, .42, 1.38)) if down else ((0, 1.25, .8), (0, 1.52, 1.25)); rod(a, b, .20, 'fabric', WHITE, n, .13, **kw)
    with at(*b, rx=1.05 if down else .45): loft([[(math.cos(t) * w, math.sin(t) * h, z) for t in np.linspace(0, TAU, n + 1)[:-1]] for z, w, h in ((-.14, .10, .10), (0, .14, .15), (.26, .10, .11), (.44, .085, .085))], 'fabric', WHITE, **kw); l and (ball(0, 0, .45, .08, 'skin', 0xd8a898, 6, 4), [rod((s * .1, .06, -.04), (s * .30, .1, -.08), .05, 'fabric', WHITE, 4, .02, **kw) for s in (-1, 1)], [rod((s * .07, .13, -.02), (s * .20, .27, .02), .022, 'skin', 0xe8dcc0, 4, .005) for s in (-1, 1)])
    rod((0, 1.25, -1.05), (0, .55, -1.14), .025, 'fabric', WHITE, 4, **kw); l and ball(0, .5, -1.14, .05, 'fabric', 0x2a2420, 5, 4, (1, 1.8, 1))
@model('cow', reach=.6)
def cow():
    """Standing. Tint: its coat."""
    beast(1, False)
@model('cow_grazing', reach=.6)
def cow_grazing(): beast(1, True)


@model('ranch_fence')
def ranch_fence():
    """Eight metres of white post and rail."""
    [slab(x - .07, x + .07, 0, 1.4, -.07, .07, 'wood', T_, .01) for x in (-4, -1.33, 1.33)]; [slab(-4, 4, y, y + .14, .07, .11, 'wood', T_, .008) for y in (.35, .75, 1.15)]


@model('fruit_bins', reach=.5)
def fruit_bins():
    """Six slatted field bins heaped with fruit."""
    for i in range(6): x, y = -1.25 + (i % 3) * 1.25, (i // 3) * .74; tray(x, y, 0, 1.12, 1.1, .68, i) if lv() == 2 else (cb(x, y, 0, 1.12, .66, 1.1, 'wood', 0xb08a58, 'b'), cb(x, y + .62, 0, 1.0, .12, .98, 'skin', [0xf08a24, 0x9ab040][i % 2], 'b'))


@model('hay')
def hay():
    """Round bales in a row."""
    for i, x in enumerate((-1.9, 0, 1.9)): rod((x - .7, .75, 0), (x + .7, .75, 0), .75, 'fabric', shade(0xc8a858, .9 + .15 * hashy(i)), 18 if lv() == 2 else 8, cap=True)


@model('farm_stand', reach=1.6)
def farm_stand():
    """The fruit stand: a long tin-roofed shed open to the road, tilted trays of fruit, hanging scales, bananas, a cold case. 16 m. Sign at y 3.9, z 2.75, 9 x 1.6."""
    l = lv(); [slab(x - .09, x + .09, 0, 3.4 if z > 0 else 2.9, z - .09, z + .09, 'wood', 0x3f7a5a, .015) for x in (-7.8, -3.9, 0, 3.9, 7.8) for z in (2.4, -3)]; qd((-8.4, 3.45, 2.9), (8.4, 3.45, 2.9), (8.4, 2.9, -3.6), (-8.4, 2.9, -3.6), 'metal', TIN, uv='m'); qd((8.4, 3.38, 2.9), (-8.4, 3.38, 2.9), (-8.4, 2.83, -3.6), (8.4, 2.83, -3.6), 'wood', 0x9a8460); slab(-8.4, 8.4, 3.2, 3.5, 2.86, 2.96, 'wood', 0xd8553a, .02)
    bx(-7.9, 7.9, 0, 2.85, -3.1, -2.95, 'wood', 0xd8c89a); [bx(x - 1.8, x + 1.8, 1.0, 2.6, -2.95, -2.93, 'sign', 0xc89a5a, 'klrtb') for x in (-5.85, -1.95, 1.95, 5.85)]  # boards the lamps shine on; [bx(s * 7.9 - .06, s * 7.9 + .06, 0, 1.4, -3, 1, 'wood', 0xd8c89a) for s in (-1, 1)]; qd((-8, .03, 2.6), (8, .03, 2.6), (8, .03, -3), (-8, .03, -3), 'concrete', 0xb8b0a0); signbox(-4.7, 4.7, 3.8, 5.6, 2.6, .12, 'wood', 0x5a3a24)
    n = 10 if l == 2 else 7
    for i in range(n):
        w = 14.6 / n; x = -7.3 + (i + .5) * w
        if l == 2: tray(x, .75, 1.3, w * .94, .95, .26, i, .35); tray(x, .35, 2.05, w * .94, .7, .26, i + 3, .3)
        elif l: c = [0xf08a24, 0xd83a24, 0xe8c23a, 0x6a9a3a, 0x9a3a4a, 0xe8a040, 0xb8c050][i % 7]; [qd((x - w * .45, y0, z0), (x + w * .45, y0, z0), (x + w * .45, y1, z1), (x - w * .45, y1, z1), 'skin', q) for y0, z0, y1, z1, q in ((.38, 2.4, .72, 1.75, blend(c, 0x6a9a3a, .5)), (.80, 1.8, 1.25, .85, c))]; bx(x - w * .46, x + w * .46, .72, .82, 1.78, 1.82, 'wood', 0xb08a58)
    slab(-7.5, 7.5, .3, .75, .75, 1.8, 'wood', 0x8a6a44, .02)
    if l:
        slab(-7.2, -4.6, 0, 1.9, -2.8, -2.0, 'metal', 0xe8ece8, .04); pane(-7.1, -4.7, .3, 1.75, -1.98, (3, 1), .8); slab(1.0, 7.0, .0, .95, -2.6, -1.9, 'wood', 0x9a7a50, .02)
        for x in ((-6, -2.4, 2.2, 6) if l == 2 else ()): [ball(x + math.cos(a) * .16, 2.75 - j * .2, 1.9 + math.sin(a) * .16, .075, 'skin', 0xe8c83a if j % 2 else 0xa8b040, 5, 4, (.8, 1.9, .8)) for j in range(5) for a in (j, j + 2.1, j + 4.2)]; rod((x, 3.4, 1.9), (x, 1.9, 1.9), .015, 'fabric', 0xb0a080, 3)
        [(rod((x, 3.3, .6), (x, 2.7, .6), .01, 'metal', DARK, 3), turn([(.22, 2.62), (.05, 2.78)], 9, 'metal', 0x2f6b44, x, .6, cap=''), ball(x, 2.62, .6, .07, 'lamp', 0xffe0a0, 6, 4)) for x in (-5.8, -1.9, 1.9, 5.8)]


@model('coco_hut', reach=1)
def coco_hut():
    """A round thatched kiosk that sells cold coconuts, under a coconut as big as a car. Sign at y 2.55, z 2.32, 4 x .75."""
    l = lv(); n = {2: 20, 1: 10, 0: 6}[l]; turn([(2.0, 0), (2.0, 1.05), (2.25, 1.08), (2.25, 1.18)], n, 'wood', 0xb08a50, cap=''); cyl(0, 0, 1.12, 1.18, 2.25, n, 'wood', 0x9a7446); [rod((math.cos(a) * 2, 0, math.sin(a) * 2), (math.cos(a) * 2, 2.7, math.sin(a) * 2), .07, 'bark', 0x8a7252, 6) for a in np.arange(.4, TAU, TAU / 6)]
    turn([(3.1, 2.35), (2.1, 3.15), (.9, 3.9)], n, 'wood', 0xb8a070, cap=''); turn([(3.0, 2.37), (.9, 3.7)][::-1], n, 'wood', 0x6a5638, cap=''); l == 2 and [face('wood', shade(0xb8a070, .8 + .35 * hashy(i)), [(math.cos(a) * 3.1, 2.38, math.sin(a) * 3.1), (math.cos(a + .1) * 3.2, 2.12, math.sin(a + .1) * 3.2), (math.cos(a + .2) * 3.1, 2.38, math.sin(a + .2) * 3.1)], [(0, 1, 2), (2, 1, 0)]) for i, a in enumerate(np.arange(0, TAU, .17))]
    ball(0, 5.05, 0, 1.35, 'bark', 0x7a5636, 18 if l == 2 else 8, 12 if l == 2 else 5, (1, .95, 1)); l and [ball(math.cos(a) * .32, 5.45 + math.sin(a) * .25, 1.24, .13, 'rubber', 0x2a1c14, 7, 4, (1, 1, .4)) for a in (.6, 2.5, 4.7)]; signbox(-2.1, 2.1, 2.5, 3.35, 2.2, .1, 'wood', 0x5a3a24)
    l and [ball(math.cos(a) * 1.7, 1.28, math.sin(a) * 1.7, .13, 'skin', 0x6a9a3a, 7, 5, (1, 1.2, 1)) for a in np.arange(.3, 2.9, .3)]; l and [(cyl(x, z, 0, .7, .05, 5, 'metal', STEEL), cyl(x, z, .7, .78, .2, 10, 'wood', 0xc8553a)) for x, z in ((-1.5, 2.6), (0, 3.0), (1.5, 2.6))]


@model('coral_castle', reach=2)
def coral_castle():
    """A castle that one man cut from coral rock: walls of great slabs, a gate, a tower, a crescent moon, planets, a table shaped like a heart. 50 by 26 m. Name at y 1.3, z .75 on the gate block, 8 x 1.5."""
    l = lv(); C = lambda i: shade(CORAL, .88 + .2 * hashy(i))
    def block(x0, x1, y0, y1, z0, z1, i): slab(x0, x1, y0, y1, z0, z1, 'stone', C(i), .14)
    for q in range(20 if l else 5): m = 20 if l else 5; w = 50 / m; x = -25 + (q + .5) * w; abs(x) > 3.4 and block(x - w / 2 + .03, x + w / 2 - .03, 0, 2.3 + .6 * hashy(q, 2), -.9, 0, q)
    for s in (-1, 1): [block(s * 24.6 - .45, s * 24.6 + .45, 0, 2.2 + .5 * hashy(q, s), -26 + q * 26 / 8 + .03, -26 + (q + 1) * 26 / 8 - .03, q + 50) for q in range(8)]
    block(-25, 25, 0, 2.4, -26.4, -25.6, 9); [block(s * 3.4 - .9, s * 3.4 + .9, 0, 3.6, -1.2, .3, 7 + s) for s in (-1, 1)]; block(-4.6, 4.6, 3.6, 4.6, -1.1, .2, 12); block(-12.6, -4.4, .4, 2.9, .1, .7, 17)
    with at(0, 0, -.3, .7): block(-1.2, 1.2, .08, 3.3, -.25, .25, 20)
    for j, (h, w) in enumerate(((2.6, 3.2), (2.4, 2.8), (.5, 3.4))): y = (0, 2.6, 5.0)[j]; block(14 - w, 14 + w, y, y + h, -20 - w, -20 + w, 30 + j)
    hip(10.9, 17.1, -23.1, -16.9, 5.5, 1.6, .3, CORAL, fascia=CORAL, kind='stone') if l else None
    if l:
        n = 18 if l == 2 else 9; a0 = [(math.cos(a) * 2.3, 4.4 + math.sin(a) * 2.3) for a in np.linspace(.9, TAU - .9, n)]; a1 = [(.95 + math.cos(a) * 1.75, 4.4 + math.sin(a) * 1.85) for a in np.linspace(1.15, TAU - 1.15, n)]
        with at(-8, 0, -14, .3): [qd((a0[i][0], a0[i][1], z), (a0[i + 1][0], a0[i + 1][1], z), (a1[i + 1][0], a1[i + 1][1], z), (a1[i][0], a1[i][1], z), 'stone', CORAL) if z > 0 else qd((a0[i + 1][0], a0[i + 1][1], z), (a0[i][0], a0[i][1], z), (a1[i][0], a1[i][1], z), (a1[i + 1][0], a1[i + 1][1], z), 'stone', CORAL) for i in range(n - 1) for z in (.3, -.3)]; [qd((p[0], p[1], -.3), (p[0], p[1], .3), (q[0], q[1], .3), (q[0], q[1], -.3), 'stone', CORAL, both=True) for A in (a0, a1) for p, q in zip(A, A[1:])]; block(-1.5, .5, 0, 2.3, -.7, .7, 41)
        for x, z, r, y in ((-1.5, -17, 1.1, 4.4), (3, -19, .8, 5.6)): ball(x, y, z, r, 'stone', C(x), 14 if l == 2 else 7, 9 if l == 2 else 4); block(x - .4, x + .4, 0, y - r * .8, z - .4, z + .4, 44); pipe([(x + math.cos(a) * r * 1.7, y + math.sin(a) * .4, z + math.sin(a) * r * 1.7) for a in np.linspace(0, TAU, 21)[:-1]], .1, 'stone', CORAL, 5, closed=True) if r > 1 else None
        H = [(1.5 * math.sin(t) ** 3, 1.35 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 16) for t in np.linspace(0, TAU, 23)[:-1]]; plan([(-17 + a, -10 - b) for a, b in H], .7, .95, 'stone', CORAL, 'tb'); block(-17.6, -16.4, 0, .7, -10.6, -9.4, 46); [block(-17 + math.cos(a) * 2.6 - .4, -17 + math.cos(a) * 2.6 + .4, 0, .5, -10 + math.sin(a) * 2.4 - .4, -10 + math.sin(a) * 2.4 + .4, 47 + i) for i, a in enumerate(np.arange(.5, TAU, 1.05))]


@model('packing_house', reach=2.2)
def packing_house():
    """The packing house: a long board building with a loading platform and a tin roof, 46 by 16 m. Sign at x -8, y 5.9, z .75, 11 x 2."""
    l = lv(); W = 23; C = 0xd8b07a
    facade(-W, W, 0, 5.2, [dict(x=-19 + i * 6.6, y=1.1, w=3.2, h=3.2, k='roll' if i % 3 else 'void', dc=0x7a8a84) for i in range(7)] if l else [], 'wood', C)
    for q, w in (('l', 16), ('r', 16), ('k', 46)):
        with side(q, 46, 16): facade(-w / 2, w / 2, 0, 5.2, [dict(x=x, y=2.6, w=2.4, h=1.4, k='grid', n=(4, 2)) for x in np.arange(-w / 2 + 4, w / 2 - 3, 8)] if l else [], 'wood', C)
    gable(-W, W, -16, 0, 5.2, 3.2, .6, TIN, kind='metal', wall=('wood', C)); slab(-W, W, 0, 1.08, 0, 2.6, 'concrete', 0xb0a898, .04); qd((-W - .4, 4.55, 4.2), (W + .4, 4.55, 4.2), (W + .4, 5.15, -.1), (-W - .4, 5.15, -.1), 'metal', TIN, uv='m'); qd((W + .4, 4.48, 4.2), (-W - .4, 4.48, 4.2), (-W - .4, 5.08, -.1), (W + .4, 5.08, -.1), 'wood', 0x8a7450); [slab(x - .1, x + .1, 1.08 if z < 2.6 else 0, 4.6, z - .1, z + .1, 'wood', 0x7a5a3a, .015) for x in np.linspace(-W + .3, W - .3, 8) for z in (3.9,)]; signbox(-13.8, -2.2, 5.8, 8.0, .6, .12, 'wood', 0x5a3a24)
    if l:
        for i in range(6): x = -17 + i * 6.1; [(cb(x + (k % 2) * 1.2, 1.08 + (k // 2) * .7, 1.3, 1.1, .66, 1.1, 'wood', 0xb08a58, 'b'), k > 1 and cb(x + (k % 2) * 1.2, 1.08 + (k // 2) * .7 + .62, 1.3, 1.0, .1, 1.0, 'skin', [0xf08a24, 0xd83a24, 0x8aa040][i % 3], 'b')) for k in range(4 if i % 2 else 2)]
        [slab(W - 1.4 + 0 * j, W + .2, 0, .8 - j * .27, 2.6 + j * .3, 2.9 + j * .3, 'concrete', 0xb0a898, .01) for j in range(3)]; [(rod((x, 4.7, 2), (x, 4.2, 2), .012, 'metal', DARK, 3), turn([(.2, 4.05), (.05, 4.2)], 8, 'metal', 0x2f6b44, x, 2, cap=''), ball(x, 4.05, 2, .07, 'lamp', 0xffe0a0, 6, 4)) for x in np.linspace(-20, 20, 7)]; [vent(x, 8.2, -8, .9, .45) for x in (-12, 0, 12)]


@model('duster', reach=.8)
def duster():
    """The crop duster: a yellow biplane, 7 m, its propeller a blur."""
    l = lv(); Y = 0xf0b42a; ringed([(-3.4, .05, .1, .3), (-2.4, .22, .3, .2), (-.8, .42, .52, .05), (.8, .5, .56, 0), (1.9, .52, .54, 0), (2.4, .42, .42, 0)], 12 if l == 2 else 7, Y, None, 'paint', 60); rod((0, 0, 2.4), (0, 0, 2.62), .42, 'metal', 0x3a3e42, 12 if l else 6, .3, cap=True); ball(0, 0, 2.7, .16, 'metal', 0xd8dcda, 7, 4)
    def half():
        for y, z, w in ((-.42, .9, 4.6), (1.35, 1.3, 5.0)): loft([[(x, y + .08 + x * .02, z - c * .3), (x, y + x * .02, z), (x, y - .06 + x * .02, z - c * .4), (x, y + x * .02, z - c)][::-1] for x, c in ((0, 1.35), (w, 1.2))], 'paint', Y, smooth=30)
        rod((3.6, -.36, .5), (3.6, 1.4, .8), .04, 'metal', 0x3a3e42, 4); rod((3.6, -.36, -.1), (3.6, 1.4, .2), .04, 'metal', 0x3a3e42, 4); rod((.4, .5, .9), (.7, 1.35, 1.0), .035, 'metal', 0x3a3e42, 4); l and [rod(a, b, .012, 'metal', 0xc8ccca, 3) for a, b in (((.5, -.4, .3), (3.6, 1.4, .5)), ((.6, 1.35, .6), (3.6, -.36, .3)))]; loft([[(x, .32, z), (x, .28, z - c)] + [(x, .24, z)] for x, z, c in ((0, -2.6, .9), (1.6, -2.8, .6))], 'paint', Y)
        rod((.45, -.4, 1.2), (.85, -1.15, 1.35), .05, 'metal', 0x3a3e42, 4); rod((.78, -1.2, 1.35), (.95, -1.2, 1.35), .32, 'rubber', TYRE_, 12 if l else 5, cap=True)
    half()
    with at(s=(-1, 1, 1)): half()
    face('paint', 0xc83a2a, [(0, .3, -2.5), (0, .3, -3.5), (0, 1.5, -3.6), (0, 1.35, -3.0)], [(0, 1, 2, 3), (3, 2, 1, 0)]); l and (qd((-.3, .5, .15), (.3, .5, .15), (.25, .85, -.05), (-.25, .85, -.05), 'glass', 0x2a3a42, both=True), ball(0, .78, -.45, .17, 'fabric', 0x6a4a30, 8, 5)); rod((-4.2, -.62, -.2), (4.2, -.62, -.2), .025, 'metal', 0x9aa2a2, 3)
