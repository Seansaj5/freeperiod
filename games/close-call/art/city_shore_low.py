"""The low side of the beach: motels of the fifties, open bars, surf shops, a market, and the pieces of the little square. Fronts lie on z = 0."""
from city_shore_kit import *

DOORS = (0x2f9fa6, 0xf0a04a, 0xe8685a, 0x5fb884)


def gallery(W, a, b, y, deep=1.7, rail='bars', col=SNOW, posts=None, h=2.9, under=0.0):
    """A walkway along a wall with its rail; posts: how many hold up the roof over it."""
    W.band(a, b, y - .2, y, 0, deep, 'plaster', col, 'otbe')
    if LV.now: W.rail(a, b, y, deep - .06, rail, 0xf6f4ef, step=.3 if rail == 'bars' else None)
    for i in range((posts or 0) if LV.now else 0): u = a + .15 + (b - a - .3) * i / (posts - 1); W.band(u - .07, u + .07, under, y + h, deep - .2, deep - .06, 'metal', col, 'oie')


def doors(W, us, y, k=0, w=.95):
    """A door and a window to each room."""
    return [Win(u - w - .5, u - .5, y, y + 2.1, 'blank') for u in us] + [Win(u + .1, u + 1.9, y + .8, y + 2.1, n=2, rows=3 if LV.now == 2 else 1, nosill=1) for u in us]


def leaves_of_doors(W, us, y0, y, k=0, w=.95):
    for i, u in enumerate(us): W.band(u - w - .5, u - .5, y0 + y, y0 + y + 2.1, -.12, -.06, 'paint', DOORS[(i + k) % 4], 'o'); LV.now == 2 and W.band(u - .66, u - .62, y0 + y + .95, y0 + y + 1.08, -.06, .0, 'chrome', 0xd8dcdf, 'o')


@make(reach=2.2)
def motel_court(lv):
    """Two storeys round a pool, 1954: walkways with iron rails, a door in another colour for every room. Takes a tint. 38 wide, 27 deep."""
    h = 2.9; top = 2 * h + .1
    P = [(0, -27), (-19, -27), (-19, 0), (-11, 0), (-11, -18.5), (11, -18.5), (11, 0), (19, 0), (19, -27)]; W = Wall(P, seed=.61); a0, a1, b1, c1 = W.find(-11, 0), W.find(-11, -18.5), W.find(11, -18.5), W.find(11, 0)
    U = [a0 + 2.6 + 4.4 * i for i in range(4)] + [a1 + 3 + 4.6 * i for i in range(4)] + [b1 + 2.6 + 4.4 * i for i in range(4)]; front = [W.find(x, 0) for x in (-17.4, -13.6, 13.0, 16.8)]
    for i in range(2):
        y = .1 + i * h; W.storey(y, y + h, (doors(W, U, .02) if lv else [Win(a0 + 1, a1 - 1, .8, 2.2, 'pane', n=8), Win(a1 + 1, b1 - 1, .8, 2.2, 'pane', n=8), Win(b1 + 1, c1 - 1, .8, 2.2, 'pane', n=8)]) + [Win(u - 1.1, u + 1.1, .8, 2.2, n=3, rows=3 if lv == 2 else 1) for u in front] + [Win(W.find(s * 19, -4 - 5 * j) - .8, W.find(s * 19, -4 - 5 * j) + .8, 1.0, 2.2, n=2, nosill=1) for s in (-1, 1) for j in range(5)], WALL, floor=i)
        if lv: leaves_of_doors(W, U, y, .02, i)
    if lv: gallery(W, a0 + .1, c1 - .1, .1 + h, 1.6, 'bars', posts=16, h=h, under=.1); [stair_run(s * 9.2, -17.2, .1, .1 + h, s) for s in (-1,)]
    else: W.band(a0, c1, h - .1, h + .4, 0, 1.5, 'plaster', SNOW, 'o')
    W.band(*W.all, top - .08, top + .22, -.3, .55, 'plaster', SNOW, 'otb' if lv else 'o'); W.band(a0, c1, top - .08, top + .2, .5, 1.8, 'plaster', SNOW, 'otb'); L_roof(P, top + .18); [W.neon(a, b, top + .07, d, 0x7fffd8, .04) for a, b, d in ((a0, c1, 1.8), (W.find(-19, 0), a0, .55), (c1, W.find(19, 0), .55))]
    bx(-9.3, 9.3, 0, .1, -16.9, 0, 'stone', 0xe6d9c4, 'b'); Q = corners([(-5.5, -13.5, 2.4), (-5.5, -5.5, 1.2), (4.5, -4.2, 2.6), (5.8, -12.8, 2.8)]); K = Wall(Q); K.band(0, K.len, .1, .24, -.05, .4, 'stone', SNOW, 'ot'); K.roof(.19, 'pool', 0x37c3cf, d=-.05)
    if lv:
        for x, z, a in ((-7.6, -11, 1.57), (-7.6, -8.6, 1.57), (7.6, -10.4, -1.57), (7.6, -8, -1.57), (-2, -15.4, 0), (1, -15.4, 0)):
            with at(x, .1, z, a): lounger_simple(0, 0, 0xf0a04a)
        umbrella(-7.4, -9.8, .1, 0xe8685a); umbrella(7.4, -9.2, .1, 0x2f9fa6); bed(-9.3, -3.2, -.9, 0, .5, 3, 7); bed(3.2, 9.3, -.9, 0, .5, 4, 7); [ac(x, top + .2, -22.6, 0, .9) for x in (-14, -7, 0, 7, 14)]


def stair_run(x, z, y0, y1, s):
    """Stairs that go up towards +z."""
    n = 14; [bx(x - .55, x + .55, y0 + (y1 - y0) * (i + .7) / n, y0 + (y1 - y0) * (i + 1) / n, z + .28 * i, z + .28 * (i + 1.2), 'concrete', 0xe8e0d2, '' if LV.now == 2 else 'lr') for i in range(n)]
    for k in (-.55, .55): bar((x + k, y0 + .1, z), (x + k, y1, z + .28 * n), .06, .24, 'metal', 0xf4f1ea); bar((x + k, y0 + 1.0, z), (x + k, y1 + 1.0, z + .28 * n), .05, .05, 'metal', 0xf4f1ea)


def L_roof(P, y, col=0xd9d4ca):
    """A roof over the U of a motel: three rectangles."""
    for x0, x1, z0, z1 in ((-19, 19, -27, -18.5), (-19, -11, -18.5, 0), (11, 19, -18.5, 0)): face([(x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0)], 'concrete', col, UP)


@make(reach=2.2)
def motel_wing(lv):
    """A motel end-on to the road under a roof like a gull's wings, its gable all pierced blocks. Takes a tint. 15 wide, 34 deep."""
    w, d, h = 12, 34, 2.9; W = Wall(rect(w, d, z=-1), seed=.27); F = lambda x: W.find(x, -1); L = [W.find(-w / 2, -5 - 4.4 * i) for i in range(7)][::-1]; R = [W.find(w / 2, -4 - 4.4 * i) for i in range(7)]; k = .1
    for i in range(2):
        y = k + i * h; W.storey(y, y + h, (doors(W, L, .02) + doors(W, R, .02) if lv else [Win(L[0] - 1, L[-1] + 2, .8, 2.2, 'pane', n=14), Win(R[0] - 1, R[-1] + 2, .8, 2.2, 'pane', n=14)]) + [Win(F(-4.4), F(-.6), .02, 2.5, 'shop', n=3, rows=2, frame=0x33414a, metal='metal') if i == 0 else Win(F(-4.4), F(-.6), .7, 2.3, n=4, rows=1)], WALL, floor=i)
        if lv: leaves_of_doors(W, L, y, .02, i); leaves_of_doors(W, R, y, .02, i + 2)
    if lv: gallery(W, W.find(-w / 2, -d), W.find(-w / 2, -1.2), k + h, 1.5, 'bars', posts=9, h=h, under=k); gallery(W, W.find(w / 2, -1.2), W.find(w / 2, -d), k + h, 1.5, 'bars', posts=9, h=h, under=k)
    else: [W.band(W.find(-w / 2, -d) if s < 0 else W.find(w / 2, -1.2), W.find(-w / 2, -1.2) if s < 0 else W.find(w / 2, -d), h - .1, h + .5, 0, 1.4, 'plaster', SNOW, 'o') for s in (-1, 1)]
    # pierced blocks beside the door
    bx(.4, 5.8, k, 2 * h + k, -1, -.82, 'concrete', 0x8fa8a4, 'bk')
    if lv:
        n, m = (12, 13) if lv == 2 else (6, 6)
        for i in range(n):
            for j in range(m): x, y, e = .4 + 5.4 * (i + .5) / n, k + 2 * h * (j + .5) / m, 5.4 / n / 2; [bx(x + a * e * .8 - .035 * (12 / n), x + a * e * .8 + .035 * (12 / n), y - e, y + e, -.82, -.62, 'plaster', SNOW, 'kbt') for a in (-1, 1)]; [bx(x - e * .8, x + e * .8, y + a * e * .8 - .035 * (12 / n), y + a * e * .8 + .035 * (12 / n), -.82, -.62, 'plaster', SNOW, 'klr') for a in (-1, 1)]
    # the roof: two wings meeting in a valley
    y = 2 * h + k; e, r = w / 2 + 1.9, 1.5
    for s in (-1, 1):
        a, b, c, D = (0, y + .25, 1.6), (s * e, y + r + .55, 1.6), (s * e, y + r + .55, -d - .4), (0, y + .25, -d - .4); q = (a, b, c, D) if s > 0 else (b, a, D, c); face(q, 'plaster', SNOW, tint=0); face([(p[0], p[1] - .3, p[2]) for p in q][::-1], 'wood', 0xa8764c)
        f = [(0, y - .05, 1.6), (s * e, y + r + .25, 1.6), (s * e, y + r + .55, 1.6), (0, y + .25, 1.6)]; face(f if s > 0 else f[::-1], 'plaster', SNOW); g = [(s * e, y + r + .25, 1.6), (s * e, y + r + .25, -d - .4), (s * e, y + r + .55, -d - .4), (s * e, y + r + .55, 1.6)]; face(g if s > 0 else g[::-1], 'plaster', SNOW)
        t = [(s * .02, y - .1, -.98), (s * w / 2, y - .1, -.98), (s * w / 2, y + r * .75, -.98), (s * .02, y + .2, -.98)]; face(t if s > 0 else t[::-1], 'room', LAGOON, uv=[(0, 5), (4, 5), (4, 6), (0, 6)]); lit([(s * .1, y - .02, 1.64), (s * e, y + r + .32, 1.64)], .08, PINK)
    if lv: [rod((s * 6.6, 0, 1.0), (s * 6.0, y + r, 1.0), .08, 'metal', SNOW, n=5) for s in (-1, 1)]; bx(-.55, .15, 0, y + 4.6, -1.4, 1.0, 'stone', 0xc98f62, 'b'); bed(-5.6, -1.2, .1, 1.0, .5, 14, 5); bed(1.0, 5.8, .1, 1.0, .5, 15, 5)
    else: bx(-.55, .15, 0, y + 4.6, -1.4, 1.0, 'stone', 0xc98f62, 'b')


@make(reach=2.2)
def motel_fold(lv):
    """Three storeys behind a porch of folded concrete, blue tiles between the windows. Takes a tint. 26 wide, 14 deep."""
    w, d, n, h = 26, 14, 3, 3.0; W = Wall(rect(w, d), seed=.83); F = lambda x: W.find(x, 0); top = .15 + n * h
    for i in range(n):
        y = .15 + i * h; W.storey(y, y + h, ([Win(F(x - 1.6), F(x + 1.6), .05, 2.5, 'shop', n=3, rows=2, frame=0x33414a, metal='metal') for x in (-10, -5.5, 5.5, 10)] + [entrance(W, 0, .02, 3.2, 2.6)] if i == 0 else [Win(F(x - 1.5), F(x + 1.5), .02, 2.45, 'door', n=3, rows=1) for x in (-10.6, -6.4, -2.1, 2.1, 6.4, 10.6)]) + sidewins(W, w, d, z0=-1.5), WALL, floor=i)
        if i:
            [W.band(F(x - 1.9), F(x + 1.9), y - .16, y, 0, 1.3, 'plaster', SNOW, 'otbe' if lv else 'o') for x in (-10.6, -6.4, -2.1, 2.1, 6.4, 10.6)]
            if lv: [W.rail(F(x - 1.85), F(x + 1.85), y, 1.27, 'pipe' if (i + k) % 2 else 'glass') for k, x in enumerate((-10.6, -6.4, -2.1, 2.1, 6.4, 10.6))]; [W.strip(F(x - .18), F(x + .18), y, y + h, .03, 'tiles', 0x2f7f9a) for x in (-8.5, -4.25, 0, 4.25, 8.5)]
    W.parapet(top, .7); m = 7; s = w / m; z1 = 4.6
    for i in range(m):  # the folds
        a = -w / 2 + s * i; A, B, C_ = (a, 3.1), (a + s / 2, 4.15), (a + s, 3.1)
        for p, q in ((A, B), (B, C_)):
            f = [(p[0], p[1], z1), (q[0], q[1], z1), (q[0], q[1], .05), (p[0], p[1], .05)]; face(f, 'plaster', SNOW); face([(a_, b_ - .16, c_) for a_, b_, c_ in f][::-1], 'plaster', SNOW); face([(p[0], p[1] - .16, z1), (q[0], q[1] - .16, z1), (q[0], q[1], z1), (p[0], p[1], z1)], 'plaster', SNOW, (0, 0, 1)); lit([(p[0], p[1] - .08, z1 + .02), (q[0], q[1] - .08, z1 + .02)], .05, AMBER)
        if lv: rod((a + (0 if i else .15), 0, z1 - .4), (a + (0 if i else .15), 3.05, z1 - .4), .07, 'metal', SNOW, n=5)
    rooftop(w, d, top + .06, rnd(61))
    if lv: rod((w / 2 - .15, 0, z1 - .4), (w / 2 - .15, 3.05, z1 - .4), .07, 'metal', SNOW, n=5); W.neon(F(-w / 2), F(w / 2), top + .35, .02, 0x7fe8ff, .04); [bed(x - 1.4, x + 1.4, .3, 1.1, .5, 80 + int(x), 4) for x in (-7.8, 7.8)]


def stool(x, z, y=0.0, col=0xe8685a):
    if LV.now == 2: rod((x, y, z), (x, y + .72, z), .03, 'metal', 0xc8ccd0, n=4); cyl(x, z, y + .72, y + .80, .17, 'fabric', col, n=8)


@make(reach=2.2)
def bar_corner(lv):
    """The famous corner: the whole ground floor open to the pavement, a long bar inside, and a terrace on top where everybody watches the road. 18 wide, 14 deep."""
    w, d, h = 18, 14, 3.7; W = Wall(rect(w, d, (1.4, 1.4, 0, 0)), seed=.33); F = lambda x: W.find(x, 0); lx = lambda z: W.find(-w / 2, z)
    B = Wall(rect(w, d, z=0)); bx(-w / 2, w / 2, .02, .12, -d, 0, 'wood', 0x8a5a35, 'b'); bx(-w / 2, w / 2, .12, h, -d, -d + 4, 'plaster', 0x7a3b2c, 'b')
    for x in (-8.7, -4.4, 0, 4.4, 8.7): bx(x - .22, x + .22, .1, h, -.45, 0, 'plaster', SNOW, 'b' if lv else 'bk')
    for z in (-4.8,): [bx(s * 8.78 - .22, s * 8.78 + .22, .1, h, z - .25, z + .25, 'plaster', SNOW, 'b') for s in (-1, 1)]
    bx(-6.5, 6.5, .12, 1.2, -6.6, -5.9, 'wood', 0x5a3a24, 'b'); bx(-6.7, 6.7, 1.2, 1.28, -6.8, -5.6, 'wood', 0xb07a48, ''); bx(-6, 6, 1.5, 2.9, -d + 4.02, -d + 4.1, 'lamp', 0xffb060, 'kblr')
    if lv:
        [stool(-6 + 1.0 * i, -5.1, .12) for i in range(13)]; R = rnd(4); [bx(-5.8 + .34 * i, -5.65 + .34 * i, 1.75 + .55 * (i % 2), 2.1 + .55 * (i % 2), -d + 4.12, -d + 4.25, 'glass', R.choice((0x4a7a3a, 0x9a5a2a, 0xd8c890, 0x6a2a2a)), 'k') for i in range(34 if lv == 2 else 0)]
        [table_set(x, z, .12, seat=0xe8685a) for x, z in ((-6.4, -2.2), (-2.2, -2.0), (2.2, -2.2), (6.4, -2.0))]; [lamp_disc(x, h - .12, z, .16, 0xffc070) for x in (-6, -2, 2, 6) for z in (-2.2, -6)]
        for i in range(4): x = -6.55 + 4.4 * i; bx(x - 1.9, x + 1.9, h - .62, h - .3, -.36, -.12, 'metal', 0xa8acb0, 'k')  # rolled up shutters
    bx(-w / 2 - .5, w / 2 + .5, h - .1, h + .5, -d, 1.5, 'plaster', SNOW, ''); K = Wall([(-w / 2 - .5, -d + 2), (-w / 2 - .5, 1.5), (w / 2 + .5, 1.5), (w / 2 + .5, -d + 2)], False); K.neon(0, K.len, h + .08, .01, PINK, .05); K.neon(0, K.len, h + .34, .01, 0x7fe8ff, .05); y = h + .5; K.rail(0, K.len, y, -.05, 'pipe')
    U = Wall(rect(w - 2, 6, z=-7.5), seed=.5); U.storey(y, y + 3.0, [Win(U.find(-6.5, -7.5), U.find(6.5, -7.5), .05, 2.4, 'shop', n=8, rows=2, frame=0xf4f1ea, metal='metal')], 0xf3e4c4, 'plaster', 1); U.parapet(y + 3.0, .8, wall=0xf3e4c4)
    awning(-7.4, 7.4, y + 2.95, -7.5, 2.6, .7, 0xe8685a, n=18)
    if lv: [table_set(-7.2 + 2.9 * i, -.6, y, seat=0xf4f1ea) for i in range(6)]; [umbrella(-5.7 + 5.8 * i, -.8, y, (0xe8685a, 0xf6f3ec, 0x2f9fa6)[i]) for i in range(3)]; bulbs([(-9.2, y + 2.6, 1.3), (0, y + 2.6, 1.3), (9.2, y + 2.6, 1.3)]); [rod((x, y, 1.35), (x, y + 2.65, 1.35), .04, 'metal', 0x2f3338, n=4) for x in (-9.2, 0, 9.2)]


def bulbs(P, sag=.5, step=.7, col=0xffc878):
    """A string of lamps."""
    if LV.now == 0: return
    for a, b in zip(P, P[1:]):
        a, b = np.array(a, float), np.array(b, float); n = max(3, int(np.linalg.norm(b - a) / (step * by(1, 2, 9)))); q = [a + (b - a) * i / n - np.array((0, sag * 4 * (i / n) * (1 - i / n), 0)) for i in range(n + 1)]
        for i, (u, v) in enumerate(zip(q, q[1:])):
            if LV.now == 2: rod(u, v, .012, 'rubber', 0x1a1b1e, n=3)
            if i: ball(u[0], u[1] - .08, u[2], .075 * by(1, 1.3, 1), 'lamp', col, n=5, m=2)


@make(leaf=False, reach=2.2)
def bar_palapa(lv):
    """A bar under a great roof of palm leaves, open on all sides. 14 across."""
    k = by(20, 12, 8); r = 7.4; bx(-6.6, 6.6, 0, .16, -13.4, -.4, 'deck', 0x9a6e46, 'b'); cz = -6.9
    for t, (r0, r1, y0, y1) in enumerate(((r, 4.7, 3.0, 5.0), (5.0, 2.5, 4.9, 6.9), (2.8, .15, 6.8, 9.0))):
        R = rnd(t); O = [(math.sin(TAU * i / k), math.cos(TAU * i / k)) for i in range(k)]; lo = [r0 * R.uniform(.96, 1.05) for _ in O]; dy = [R.uniform(-.18, .08) for _ in O]
        for i in range(k):
            j = (i + 1) % k; a, b = O[i], O[j]; P = [(a[0] * lo[i], y0 + dy[i], cz + a[1] * lo[i]), (b[0] * lo[j], y0 + dy[j], cz + b[1] * lo[j]), (b[0] * r1, y1, cz + b[1] * r1), (a[0] * r1, y1, cz + a[1] * r1)]; c = (0xb8975c, 0xa98850, 0xc4a468)[(i * 7 + t) % 3]; face(P, 'bark', c); face(P[::-1], 'bark', 0x7a5f3a)
            if lv == 2: m = ((a[0] * lo[i] + b[0] * lo[j]) / 2, y0 + (dy[i] + dy[j]) / 2 - .35, cz + (a[1] * lo[i] + b[1] * lo[j]) / 2); face([P[0], m, P[1]], 'bark', c); face([P[1], m, P[0]], 'bark', c)
    for i in range(8 if lv else 4): a = TAU * (i + .5) / (8 if lv else 4); rod((math.sin(a) * 5.6, 0, cz + math.cos(a) * 5.6), (math.sin(a) * 5.4, 4.2, cz + math.cos(a) * 5.4), .13, 'wood', 0x7a5534, n=by(7, 4, 3))
    C = Wall([(-math.sin(TAU * i / k) * 3.0, cz - math.cos(TAU * i / k) * 3.0) for i in range(k)]); C.strip(0, C.len, .16, 1.15, 0, 'wood', 0x8a4a2a); C.band(0, C.len, 1.15, 1.23, -.5, .3, 'wood', 0xc08a54, 'otb'); C.neon(0, C.len, 1.08, .24, 0x7fffd8, .035); bx(-1, 1, .16, 2.6, cz - 1, cz + 1, 'wood', 0x6a4428, 'b'); bx(-1.05, 1.05, 1.4, 2.3, cz - 1.05, cz + 1.05, 'lamp', 0xffb060, 'tb')
    if lv: [stool(math.sin(TAU * i / 16) * 3.75, cz + math.cos(TAU * i / 16) * 3.75, .16, 0x2f9fa6) for i in range(16)]; [table_set(math.sin(a) * 5.6, cz + math.cos(a) * 5.6, .16, seat=0xf0a04a) for a in (.0, 1.2, 2.3, 3.9, 5.1)]; bulbs([(math.sin(TAU * i / 8) * 6.7, 3.1, cz + math.cos(TAU * i / 8) * 6.7) for i in range(9)], .25)


@make(reach=2.2)
def bar_glass(lv):
    """A restaurant of glass and pale wood, its terrace under two sails of cloth. 26 wide, 16 deep."""
    w, d, h = 26, 11, 4.4; Z = -5; W = Wall(rect(w, d, z=Z), seed=.94); F = lambda x: W.find(x, Z); W.storey(.3, .3 + h, [Win(F(-12), F(6), .02, 3.4, 'shop', n=11, rows=2, frame=0xf4f6f6, metal='metal', bulk=.05), Win(W.find(-w / 2, Z - 8), W.find(-w / 2, Z - 1), .02, 3.4, 'shop', n=4, rows=2, frame=0xf4f6f6, metal='metal', bulk=.05)], 0xc29a6a, 'wood', 0)
    bx(-w / 2 - 1.2, w / 2 + .6, h + .3, h + .75, Z - d - .4, Z + 2.2, 'plaster', SNOW, ''); lit([(-w / 2 - 1.2, h + .4, Z + 2.23), (w / 2 + .6, h + .4, Z + 2.23)], .09, 0x7fe8ff); bx(7, 7.8, 0, h + 3.6, Z - 5, Z + 2.8, 'stone', 0x6f6a62, 'b'); bx(-w / 2, w / 2, 0, .3, Z, 0, 'deck', 0xb98a5c, 'bk')
    for i, (a, b, c) in enumerate((((-12.5, 5.2, -.4), (-12.5, 3.4, Z + 2), (-2.5, 4.6, -.6)), ((-3.5, 5.3, -.2), (5.8, 3.3, -.4), (.5, 4.9, Z + 2.2)))):
        m = [np.array(p) for p in (a, b, c)]; g = sum(m) / 3 - np.array((0, .45, 0))
        for p, q in zip(m, m[1:] + m[:1]): e = (p + q) / 2 * .86 + g * .14; [face(f, 'fabric', (0xf4f1ea, 0xf0a04a)[i]) for f in ([p, e, g], [e, q, g], [g, e, p], [g, q, e])]
        if lv: [rod((p[0], 0, p[2]), (p[0], p[1] + .1, p[2]), .06, 'metal', 0xe8eaea, n=5) for p in m]
    if lv: [table_set(-11.4 + 3.1 * i, -1.6 - (i % 2) * 1.4, .3, seat=(0xe07a5a, 0xf4f1ea)[i % 2]) for i in range(6)]; K = Wall([(-w / 2, -.1), (6.5, -.1)], False); K.rail(0, K.len, .3, 0, 'glass'); bed(-w / 2, 6.6, .05, .8, .45, 24, 18); bed(8.4, w / 2, Z + .4, Z + 2.0, .6, 25, 5); [ac(-8 + 5 * i, h + .75, Z - 6, 0, 1) for i in range(4)]; bulbs([(-12.5, 5.1, -.4), (-3.5, 5.2, -.2), (5.8, 3.4, -.4)], .5)


@make(reach=2.0)
def shop_surf(lv):
    """A surf shop: boards along the front, a big one on the roof, a wave cut out of the parapet. Takes a tint. 13 wide, 13 deep."""
    w, d, h = 13, 13, 4.2; W = Wall(rect(w, d), seed=.16); F = lambda x: W.find(x, 0); W.storey(0, h, [Win(F(-5.7), F(-1.1), .1, 3.0, 'shop', n=3, rows=2, frame=0xf4f1ea, metal='metal'), Win(F(-.7), F(.9), .05, 2.8, 'door', n=2, frame=0xf4f1ea, metal='metal'), Win(F(1.3), F(5.7), .1, 3.0, 'shop', n=3, rows=2, frame=0xf4f1ea, metal='metal')] + sidewins(W, w, d, z0=-4, back=False), WALL); W.parapet(h, .5)
    n = by(28, 14, 8); T = [(-w / 2 + w * i / n, h + .5 + 1.0 + .75 * math.sin(i / n * TAU * 1.5 + .6)) for i in range(n + 1)]
    for (a, b), (c, e) in zip(T, T[1:]): face([(a, h - .5, .22), (c, h - .5, .22), (c, e, .22), (a, b, .22)], 'plaster', WALL, tint=1.0); face([(c, h - .5, 0), (a, h - .5, 0), (a, b, 0), (c, e, 0)], 'plaster', WALL, tint=1.0); face([(a, b, .22), (c, e, .22), (c, e, 0), (a, b, 0)], 'plaster', SNOW); face([(a, h - .5, 0), (c, h - .5, 0), (c, h - .5, .22), (a, h - .5, .22)], 'plaster', WALL, tint=1.0)
    lit([(a, b - .12, .25) for a, b in T], .08, 0x7fe8ff); awning(-6.2, 6.2, 3.55, .02, 1.7, .55, 0x2f9fa6, n=14)
    if lv: [surfboard(x, 0, .5, c, c2, lean=.18, turn=.1 * (i % 3 - 1)) for i, (x, c, c2) in enumerate(((-6.1, 0xf0a04a, SNOW), (-5.4, SNOW, 0x2f9fa6), (5.3, 0xe8685a, SNOW), (6.0, 0x5fb884, SNOW)))]
    with at(-3.2, h + 1.2, -2.6, 0, 2.2, rz=-.35): surfboard(0, 0, 0, 0xffd23a, 0xe8685a, 0)
    if lv: rack(3.2, 1.9); [ac(x, h + .1, -8, 0, .9) for x in (-3, 2)]


def surfboard(x, y, z, col, col2=SNOW, lean=.15, turn=0.0, L=2.3, slot='paint'):
    n = by(9, 6, 4); P = [(math.sin(PI * i / n) ** .62 * .27 * (1.05 - .18 * i / n), L * i / n) for i in range(n + 1)]
    with at(x, y, z, turn, rx=-lean):
        for (a, b), (c, d) in zip(P, P[1:]):
            m = col2 if .42 * L < (b + d) / 2 < .58 * L else col; F = [(-a, b, .035), (a, b, .035), (c, d, .035), (-c, d, .035)]; K = [(a, b, -.035), (-a, b, -.035), (-c, d, -.035), (c, d, -.035)]
            for Q in (F, K): q = [p for i, p in enumerate(Q) if math.dist(p, Q[i - 1]) > 1e-5]; len(q) > 2 and face(q, slot, m)
            for s in (-1, 1): Q = [(s * a, b, .035), (s * a, b, -.035), (s * c, d, -.035), (s * c, d, .035)]; Q = Q if s > 0 else Q[::-1]; q = [p for i, p in enumerate(Q) if math.dist(p, Q[i - 1]) > 1e-5]; len(q) > 2 and face(q, slot, col)


def rack(x, z):
    """Shirts on a rail."""
    R = rnd(9); rod((x - 1, 1.45, z), (x + 1, 1.45, z), .02, 'metal', 0xc8ccd0, n=4); [rod((x + s, 0, z), (x + s, 1.45, z), .02, 'metal', 0xc8ccd0, n=4) for s in (-1, 1)]
    for i in range(12 if LV.now == 2 else 5): u = x - .9 + 1.8 * i / (11 if LV.now == 2 else 4); bx(u - .03, u + .03, .7, 1.42, z - .25, z + .25, 'fabric', R.choice((0xe8685a, 0xf0a04a, 0x2f9fa6, 0xf4f1ea, 0x3a5a9a, 0x5fb884)), 'b')


@make(reach=2.2)
def shop_row(lv):
    """Four small shops with a floor of rooms above them, each front another colour. 32 wide, 14 deep."""
    d, h, h2 = 14, 4.0, 3.1; C = (0xf4e3bf, 0xbfe0dc, 0xf6cdbb, 0xf6f3ec); A = (0x2f9fa6, 0xe8685a, 0x2c3a4c, 0xf0a04a); top = h + h2
    for k in range(4):
        x = -12 + 8 * k; W = Wall(rect(8, d, x=x), seed=.2 + k * .19); F = lambda q: W.find(x + q, 0); t = top + (0, .7, .2, 1.1)[k]
        W.storey(0, h, [Win(F(-3.4), F(.9), .1, 3.0, 'shop', n=3, rows=2, frame=0x33414a, metal='metal'), Win(F(1.5), F(2.9), .05, 2.8, 'door', n=1, rows=2, at=[0, .8], frame=0x33414a, metal='metal')], C[k], tint=0); W.storey(h, top, [Win(F(-2.6), F(-.6), .5, 2.3, n=2, rows=2), Win(F(.8), F(2.8), .5, 2.3, n=2, rows=2)] + ([Win(W.find(x + (-4 if k == 0 else 4), z) - .7, W.find(x + (-4 if k == 0 else 4), z) + .7, .7, 2.2, n=2) for z in (-3, -7, -11)] if k in (0, 3) else []), C[k], tint=0, floor=1); W.parapet(top, t - top + .5, wall=C[k])
        if k % 2: awning(x - 3.6, x + 3.4, 3.65, .02, 1.5, .55, A[k], n=9)
        else: bx(x - 3.8, x + 3.8, 3.3, 3.55, 0, 1.7, 'plaster', A[k], 'k'); lit([(x - 3.8, 3.42, 1.72), (x + 3.8, 3.42, 1.72)], .06, (0x7fe8ff, 0, PINK, 0)[k])
        if lv:
            if k in (0, 2): W.band(F(-3.4), F(3.4), h - .1, h + .02, 0, 1.2, 'plaster', SNOW, 'otbe'); W.rail(F(-3.35), F(3.35), h + .02, 1.17, 'bars', step=.3)
            else: [W.band(F(q - 1.3), F(q + 1.3), h + .25, h + .45, 0, .3, 'wood', 0x8a5a35, 'otbe') for q in (-1.6, 1.8)]; [shrubs(x + q - 1.1, x + q + 1.1, .1, .25, h + .5, 4, (.16, .26), 5 + k, (0xe05a8a, 0x5a8a34, 0xf0a04a)) for q in (-1.6, 1.8)]
            table_set(x - 1.8, 2.4, 0, seat=A[k], n=3); ac(x, top + .1, -8, 0, .9)


@make(reach=2.0)
def shop_cone(lv):
    """Ice cream: a round white kiosk with a cone as tall as itself on the roof. 9 across."""
    k = by(20, 12, 8); ring = lambda r: [(-math.sin(TAU * i / k) * r, -4.6 - math.cos(TAU * i / k) * r) for i in range(k)]; W = Wall(ring(3.9), seed=.7); a, b = W.find(-3.4, -2.6), W.find(3.4, -2.6)
    W.storey(0, 3.2, [Win(a, b, .95, 2.5, 'shop', n=5, rows=1, frame=0xf4a0b8, metal='metal', bulk=.02)], SNOW, tint=0); W.band(0, W.len, 3.0, 3.35, -.4, 1.3, 'plaster', 0xf6b4c6, 'otb'); W.roof(3.3, 'plaster', 0xf6b4c6); lit_band(W, 3.17, 1.31, PINK); W.band(a, b, .85, .95, 0, .45, 'stone', SNOW, 'otbe')
    if lv: [W.band(W.len * i / 20, W.len * (i + .5) / 20, .05, .85, 0, .03, 'plaster', 0xf6b4c6, 'o') for i in range(20)]; [stool(math.sin(t) * 5.0, -4.6 + math.cos(t) * 5.0, 0, 0xf6b4c6) for t in (-.7, -.35, 0, .35, .7)]
    cyl(0, -4.6, 3.3, 6.2, .35, 'wood', 0xd9a35c, 1.45, n=by(14, 9, 6), top=False)
    if lv == 2: [rod((math.sin(TAU * i / 10) * .4, 3.4, -4.6 + math.cos(TAU * i / 10) * .4), (math.sin(TAU * i / 10 + .7) * 1.42, 6.1, -4.6 + math.cos(TAU * i / 10 + .7) * 1.42), .035, 'wood', 0xb07a3c, n=3) for i in range(10)]
    for y, r, c in ((6.3, 1.65, 0xf6b4c6), (7.4, 1.32, 0xfff4e0), (8.3, .95, 0xf6b4c6)): ball(0, y, -4.6, r, 'paint', c, .72)
    ball(.1, 9.05, -4.6, .3, 'paint', 0xd82a3a)


def lit_band(W, y, d, col, r=.05): W.band(0, W.len, y - r, y + r, d, d + r, 'neon', col, 'otb' if LV.now == 2 else 'o')


@make(reach=2.2)
def shop_market(lv):
    """A small market hall with an arcade and a tiled roof. Takes a tint. 24 wide, 13 deep."""
    w, d, h = 24, 13, 4.6; W = Wall(rect(w, d - 3, z=-3), seed=.57); F = lambda x: W.find(x, -3); W.storey(.1, h, [Win(F(x - 2.0), F(x + 2.0), .05, 3.0, 'shop', n=3, rows=2, frame=0x5a3a24, metal='wood') for x in (-9, -3, 3, 9)] + sidewins(W, w, d - 3, z0=-5), WALL); bx(-w / 2, w / 2, 0, .1, -3, .2, 'stone', 0xd8b898, 'bk'); arcade(-w / 2, w / 2, 0, .1, h, 5, 1.85, WALL); tiled(w, d, h, 2.5, .6)
    for s in (-1, 1): bx(s * w / 2 - (.3 if s > 0 else 0), s * w / 2 + (0 if s > 0 else .3), 3.3, h, -3, -.3, 'plaster', WALL, 'bt', tint=1.0)
    if lv:
        R = rnd(15)
        for x in (-9.6, -4.8, 0, 4.8, 9.6):  # fruit on slopes
            bx(x - 1.5, x + 1.5, .1, .7, -1.9, -.9, 'wood', 0x9a6a42, 'b'); [ball(x - 1.3 + .37 * i, .78 + .1 * j, -1.05 - .26 * j, .12, 'paint', R.choice((0xf0a030, 0xe04a3a, 0x9ac040, 0xf6d04a, 0xe8784a)), n=5, m=2, y0=0) for i in range(8) for j in range(3)] if lv == 2 else bx(x - 1.4, x + 1.4, .7, .9, -1.8, -.95, 'paint', R.choice((0xf0a030, 0xe04a3a, 0x9ac040)), 'b')
            lamp_disc(x, 3.6, -1.6, .15, 0xffc070)


# ------------------------------------------------------------------------------------------------ the square

@make(reach=2.0)
def plaza(lv):
    """The middle of a small square: a round of steps, a ring of water, a mast with a compass rose that turns gold in the evening. 18 across."""
    k = by(32, 18, 10); ring = lambda r: [(-math.sin(TAU * i / k) * r, -math.cos(TAU * i / k) * r) for i in range(k)]
    for r, y in ((8.6, .16), (7.9, .32), (7.2, .48)): W = Wall(ring(r)); W.strip(0, W.len, 0, y, 0, 'stone', 0xe6dccb); W.roof(y, 'stone', 0xe6dccb if y < .4 else 0xc9b79c)
    W = Wall(ring(6.2)); W.band(0, W.len, .48, .95, -.45, 0, 'stone', SNOW, 'oti'); W.roof(.8, 'pool', 0x2fb7c4, d=-.45); I = Wall(ring(2.9)); I.band(0, I.len, .48, 1.0, -.4, 0, 'stone', SNOW, 'oti'); I.roof(1.0, 'stone', 0xc9b79c, d=-.4); W.band(0, W.len, .86, .92, 0, .03, 'neon', 0x7fe8ff, 'o')
    cyl(0, 0, 1.0, 12.5, .34, 'plaster', SNOW, .12, n=by(10, 6, 4)); [face(f, 'metal', 0xe8ecee) for s in (1, -1) for t in ((8.0, 12.2, 3.4), (3.8, 7.6, 2.6)) for f in ([(s * .2, t[0], .02), (s * t[2], t[0] + .3, .3), (s * .15, t[1], .02)][::s], [(s * .15, t[1], -.02), (s * t[2], t[0] + .3, .28), (s * .2, t[0], -.02)][::s])]
    ball(0, 12.8, 0, .35, 'lamp', 0xffd48a); lit([(.36, 2, .0), (.2, 12, .0)], .06, 0x7fe8ff, n=(1, 0, 0))
    if lv: [rod((math.sin(TAU * i / 12) * 4.6, .8, math.cos(TAU * i / 12) * 4.6), (math.sin(TAU * i / 12) * 3.9, 2.4, math.cos(TAU * i / 12) * 3.9), .035, 'lamp', 0xd8f4ff, n=3) for i in range(12)]; [rod((math.sin(TAU * i / 12) * 3.9, 2.4, math.cos(TAU * i / 12) * 3.9), (math.sin(TAU * i / 12) * 3.2, 1.0, math.cos(TAU * i / 12) * 3.2), .03, 'lamp', 0xd8f4ff, n=3) for i in range(12)]


@make(reach=2.0)
def shades(lv):
    """Three sails of cloth on leaning poles over benches. 14 wide, 9 deep."""
    for i, (P, c) in enumerate(((((-7, 4.6, 0), (-6, 3.0, -8.5), (1, 5.2, -4.5)), 0xf4f1ea), (((-1.5, 3.2, -8.8), (7, 4.9, -7), (1.6, 3.4, .2)), 0x2f9fa6), (((7, 3.1, .3), (6.6, 5.4, -4.6), (-.6, 4.4, -.6)), 0xf0a04a))):
        m = [np.array(p, float) for p in P]; g = sum(m) / 3 - np.array((0, .5, 0))
        for p, q in zip(m, m[1:] + m[:1]): e = (p + q) / 2 * .84 + g * .16; [face(f, 'fabric', c) for f in ([p, e, g], [e, q, g], [g, e, p], [g, q, e])]
        if lv: [rod((p[0] * 1.05, 0, p[2] * 1.05 - .2), p + np.array((0, .1, 0)), .07, 'metal', 0xe8eaea, n=5) for p in m]
    for x, z in ((-4, -4.5), (3.6, -4.2)): W = Wall(corners([(x - 2.4, z - .5, .3), (x - 2.4, z + .4, .3), (x + 2.4, z + .4, .3), (x + 2.4, z - .5, .3)])); W.strip(0, W.len, 0, .42, 0, 'plaster', SNOW); W.roof(.42, 'wood', 0xb98a5c); lit_band(W, .06, .01, 0xffc070, .03)


@make(reach=2.0)
def pylon_motel(lv):
    """The sign every motel had: a boomerang, a star of tubes and an arrow. Room for a picture 4.4 by 1.5 at height 5.2. 8.6 high."""
    bx(-2.4, -2.0, 0, 7.4, -.18, .18, 'metal', SNOW, 'b'); bx(1.5, 1.9, 0, 5.2, -.18, .18, 'metal', SNOW, 'b'); bx(-2.7, 2.3, 5.0, 6.9, -.22, .22, 'paint', 0x1c3550, ''); bx(-2.7, 1.2, 4.2, 4.8, -.16, .16, 'paint', 0xe8685a, '')
    for s in (1, -1): lit([(-2.7, 5.05, s * .25), (2.3, 5.05, s * .25), (2.3, 6.85, s * .25), (-2.7, 6.85, s * .25), (-2.7, 5.05, s * .25)], .07, 0x7fe8ff, n=(0, 0, s))
    if lv:
        for i in range(12): a = TAU * i / 12; r = 1.25 if i % 2 else .8; rod((-2.2, 8.0, 0), (-2.2 + math.cos(a) * r, 8.0 + math.sin(a) * r, 0), .04, 'neon', (AMBER, PINK)[i % 2], n=3)
        with at(-.75, 4.3, .17): letters('VACANCY', .36, frame3((0, 0, 0)), None, AMBER, weight=.16)
        with at(-.75, 4.3, -.17, PI): letters('VACANCY', .36, frame3((0, 0, 0)), None, AMBER, weight=.16)


@make(reach=2.0)
def pylon_slab(lv):
    """A hotel's sign at the kerb: a slab of pale stone with a slot of light. Room for a picture 2.6 by 1.0 at height 1.0."""
    bx(-1.7, 1.7, 0, 2.5, -.25, .25, 'stone', 0xd8c9b2, 'b'); bx(1.75, 1.95, 0, 3.2, -.25, .25, 'plaster', SNOW, 'b'); lit([(1.72, .2, .2), (1.72, 2.5, .2)], .05, 0xffd9a0); bed(-2.3, 2.5, .3, 1.0, .35, 33, 7)


# ------------------------------------------------------------------------------------------------ names on roofs

def name(key, text, h, tube, body=WHITE, weight=.15):
    """Big letters on a frame, foot at y = 0, front to +z."""
    @make(reach=1.0)
    def f(lv):
        w = width(text, h)
        if lv == 0: return bx(-w / 2, w / 2, .7 + h * .3, .7 + h * .7, -.05, .05, 'neon', shade_(tube, .42), 'tb')
        letters(text, h, frame3((0, .7, 0)), body, tube, weight=weight, deep=.2); [bar((-w / 2, y, -.12), (w / 2, y, -.12), .08, .08, 'metal', 0x9aa0a6) for y in (.8, .6 + h)]; [bar((-w / 2 + w * i / 6, 0, -.3), (-w / 2 + w * i / 6, h + .6, -.14), .08, .08, 'metal', 0x9aa0a6) for i in range(7)]
    MODELS['name_' + key] = MODELS.pop('f'); REACH['name_' + key] = REACH.pop('f')


def shade_(c, k): return (int((c >> 16) * k) << 16) | (int(((c >> 8) & 255) * k) << 8) | int((c & 255) * k)


for key, text, h, tube in (('tidemark', 'TIDEMARK', 1.9, 0x7fe8ff), ('savara', 'SAVARA', 2.2, 0xffd9a0), ('windrose', 'WINDROSE', 1.8, 0x7fffd8), ('coralquay', 'CORAL QUAY', 1.7, 0xff8a6a), ('breakwater', 'BREAKWATER', 1.6, 0x7fe8ff), ('sandpebble', 'SANDPEBBLE', 1.0, PINK), ('jib', 'THE JIB', 1.1, 0x7fe8ff), ('elmar', 'EL MAR', 2.0, PINK), ('lantern', 'LANTERN KEY', 1.2, AMBER)): name(key, text, h, tube)
