"""What stands at the kerb of A1A under the towers, the hotels of eight storeys between them, and the car park with a garden for a wall.
Fronts lie on z = 0; canopies reach forward to about z = 6."""
from city_shore_kit import *

STONE_, TRAV = 0xd9cdb9, 0xe6dccb


def deck_rail(W, w, d, y, out=.2):
    if LV.now: W.rail(W.find(-w / 2, -d + 1), W.find(w / 2, -d + 1), y, out, 'glass')


def back_and_sides(W, w, d, h):
    """Plain doors and vents where nobody looks twice."""
    return [Win(W.find(s * w / 2, z) - 1.5, W.find(s * w / 2, z) + 1.5, 1.2, h - 2.2, n=2, rows=2) for s in (-1, 1) for z in np.arange(-6, -d + 3, -6.5)]


@make(reach=3.0)
def pod_shell(lv):
    """A two storey glass lobby under a white shell that swings out over the drive. 52 wide, 36 deep, pool deck at 7.6."""
    w, d, h = 52, 36, 7.2; W = Wall(rect(w, d, (3, 3, 0, 0)), seed=.17); F = lambda x: W.find(x, 0)
    W.storey(0, h, [Win(F(-23), F(-14.5), .15, 4.2, 'shop', n=6, rows=2, frame=0x46525a, metal='metal'), Win(F(-12), F(12), .05, 6.3, 'shop', n=12, rows=3, at=[0, .4, .72], frame=0xdfe3e4, metal='metal', bulk=.06), Win(F(14.5), F(23), .15, 4.2, 'shop', n=6, rows=2, frame=0x46525a, metal='metal')] + back_and_sides(W, w, d, h), STONE_, 'stone', 0)
    W.band(*W.all, h - .1, h + .45, -.3, .45, 'plaster', SNOW, 'otb'); W.roof(h + .4, 'stone', 0xd8ccba); deck_rail(W, w, d, h + .45); pooldeck(44, 34, h + .42, -.5, 5, pw=22)
    for x in (-13.2, 13.2): bx(x - .5, x + .5, 0, h + 1.4, -1, 1.2, 'plaster', SNOW, 'bk')
    # the shell
    n, m = by(20, 10, 6), by(5, 3, 2); top = lambda s, t: ((s - .5) * 30, 5.0 + 2.6 * math.sin(PI * s) - 1.1 * t * t + .5 * math.sin(PI * t), .3 + t * (5.4 + 1.8 * math.sin(PI * s)))
    R = [[top(j / n, i / m) for j in range(n + 1)] for i in range(m + 1)]; loft(R, 'plaster', SNOW, flip=False); loft([[(a, b - .28, c) for a, b, c in r] for r in R], 'plaster', SNOW, flip=True)
    E = R[-1]; [face([(*E[j][:1], E[j][1] - .28, E[j][2]), (E[j + 1][0], E[j + 1][1] - .28, E[j + 1][2]), E[j + 1], E[j]], 'plaster', SNOW) for j in range(n)]
    for j, s in ((0, -1), (n, 1)): [face([(R[i][j][0], R[i][j][1] - .28, R[i][j][2]), (R[i + 1][j][0], R[i + 1][j][1] - .28, R[i + 1][j][2]), R[i + 1][j], R[i][j]][::-s], 'plaster', SNOW) for i in range(m)]
    lit([(a, b - .14, c + .03) for a, b, c in E], .12, 0x7fe8ff, n=(0, .3, 1))
    if lv:
        for s in (-1, 1):
            for x in (5.2, 10.2): rod((s * 8.2, 0, 4.6), (s * x, top(.5 + s * x / 30, .7)[1] - .2, 4.9), .13, 'plaster', SNOW)
        [lamp_disc(-10.5 + 3 * i, 5.0 + 2.6 * math.sin(PI * (-10.5 + 3 * i + 15) / 30) - .15, 2.6, .2, 0xffe6c0) for i in range(8)]
        bx(-12, 12, 0, .12, 0, 1.4, 'stone', 0xcbbda8, 'bk')
        for s in (-1, 1): bed(min(s * 14.4, s * 23.4), max(s * 14.4, s * 23.4), .6, 2.0, .6, 11 + s, 10, 0xe8e0d2)
        W.neon(F(-23.5), F(-13.8), 5.0, .02, AMBER); W.neon(F(13.8), F(23.5), 5.0, .02, AMBER)


@make(reach=3.0)
def pod_terrace(lv):
    """A restaurant terrace under a pergola, the hotel door beside it, a bar on the deck above. 44 wide, 34 deep, deck at 8.6."""
    w, d, h = 44, 34, 8.2; W = Wall(rect(w, d), seed=.44); F = lambda x: W.find(x, 0)
    W.storey(0, h, [Win(F(-20.5), F(3), .55, 4.0, 'shop', n=12, rows=2, at=[0, .78], frame=0x2f3a42, metal='metal', bulk=.1), Win(F(7), F(19.5), .05, 6.9, 'shop', n=7, rows=3, at=[0, .42, .74], frame=0x8a6f4a, metal='metal', bulk=.06), Win(F(-20.5), F(3), 5.2, 7.2, n=14, rows=1, frame=0x2f3a42, metal='metal')] + back_and_sides(W, w, d, h), 0xf1ebe0, 'plaster', 1.0 * 0)
    bx(4.2, 5.4, 0, h + 3.2, -2, 3.4, 'stone', 0xb79a78, 'b'); W.band(*W.all, h - .1, h + .5, -.3, .5, 'plaster', SNOW, 'otb'); W.roof(h + .45, 'stone', 0xd8ccba); deck_rail(W, w, d, h + .5)
    # terrace with a wooden pergola
    bx(-21.5, 3.9, 0, .5, 0, 5.6, 'stone', 0xd8c9b2, 'bk')
    for x in (np.arange(-21.2, 3.8, 4.1) if lv else (-21.2, 3.4)): bx(x - .12, x + .12, .5, 3.6, 5.1, 5.35, 'wood', 0x9a6a42, 'b')
    bx(-21.6, 3.9, 3.55, 3.85, 5.08, 5.38, 'wood', 0x9a6a42, '' if lv else 'bk')
    for i in range(by(26, 13, 0)): x = -21.3 + 25 * i / (25 if lv == 2 else 12); bx(x - .05, x + .05, 3.85, 4.05, .02, 5.7, 'wood', 0xa8764c, 'k')
    if lv == 0: bx(-21.6, 3.9, 3.86, 4.0, 0, 5.7, 'wood', 0x9a6a42, 'k')
    else:
        for i, x in enumerate((-19.4, -15.9, -12.4, -8.9, -5.4, -1.9, 1.4)): table_set(x, 1.7 + (i % 2) * 2.0, .5, seat=(0x2f7f8a, 0xe07a5a, 0xf0ece4)[i % 3]); rod((x, 3.9, 2.7), (x, 3.2, 2.7), .012, 'metal', 0x222222, n=3); ball(x, 3.05, 2.7, .17, 'lamp', 0xffc880, n=6, m=3)
        K = Wall([(-21.4, 5.55), (3.8, 5.55)], False); K.rail(0, K.len, .5, 0, 'glass', step=2.1); bed(-21.5, 3.9, 5.7, 6.5, .55, 21, 24, 0xe8e0d2)
        W.neon(F(-20.5), F(3), 4.5, .02, 0xffc070)
    # a flat canopy over the door
    bx(5.4, 21.5, 4.6, 5.0, 0, 6.2, 'plaster', SNOW, 'k'); lit([(5.4, 4.68, 6.23), (21.5, 4.68, 6.23)], .10, 0xffd9a0); [cyl(x, 5.4, 0, 4.6, .2, 'metal', 0xb8a98c, n=by(8, 5, 3), top=False) for x in (8.5, 19.5)]
    if lv: [lamp_disc(7 + 2.6 * i, 4.59, 3, .2) for i in range(6)]; bed(20.3, 21.9, .4, 5.4, .7, 23, 6)
    # the bar on the roof
    bx(-20, -8, h + .5, h + 3.4, -14, -8, 'plaster', SNOW, 'b'); bx(-21, -6, h + 3.4, h + 3.65, -15, -5, 'wood', 0xb98a5c, '' if lv else 'b'); bx(-19, -9, h + .9, h + 3.0, -8, -7.95, 'room', BRONZE, 'bklrt')
    if lv: [umbrella(-4 + 4.2 * i, -3.2, h + .5, (0xf6f3ec, 0xe8a24a)[i % 2]) for i in range(6)]; [table_set(-4 + 4.2 * i, -3.2, h + .5) for i in range(6) if lv == 2]; shrubs(-21, 21, -.6, -.1, h + .75, 18, (.35, .6), 9)


@make(reach=3.0)
def pod_shops(lv):
    """Three shops with awnings in stone frames, two decks of parking behind white louvres, a garden on top. 40 wide, 32 deep, deck at 11."""
    w, d, h = 40, 32, 10.6; W = Wall(rect(w, d), seed=.68); F = lambda x: W.find(x, 0)
    W.storey(0, h, [Win(F(x - 5.0), F(x + 5.0), .1, 3.7, 'shop', n=6, rows=2, frame=0x22292e, metal='metal', bulk=.3) for x in (-13, 0, 13)] + [Win(F(-19), F(19), 5.2, 9.9, 'blank')], 0xefe9de, 'plaster', 0)
    if True: W.strip(F(-19), F(19), 5.2, 9.9, .02, 'metal', 0x39434a)
    c = by(76, 26, 0)
    for i in range(c): x = -18.9 + 37.8 * i / (c - 1); a = .16 + .5 * (.5 + .5 * math.sin(i * TAU / c * 3)); bx(x - .05 * by(1, 2.2, 0), x + .05 * by(1, 2.2, 0), 5.1, 10.0, .02, a, 'metal', 0xf4f6f6, 'k')
    if lv == 0: [W.strip(F(x), F(x + 1.4), 5.2, 9.9, .3, 'metal', 0xf4f6f6) for x in np.arange(-19, 17.6, 2.6)]
    W.band(*W.all, h - .4, h + .5, -.3, .5, 'plaster', SNOW, 'otb'); W.roof(h + .4, 'stone', 0xcdbfa9); deck_rail(W, w, d, h + .5); W.band(F(-w / 2), F(w / 2), 4.3, 5.0, 0, .75, 'plaster', SNOW, 'otbe')
    for i, x in enumerate((-13, 0, 13)): awning(x - 5.1, x + 5.1, 4.15, .75, 1.6, .75, (0x1f7f8a, 0x2c3a4c, 0xd8674a)[i], n=14)
    for x in (-19.2, -6.5, 6.5, 19.2): bx(x - .8, x + .8, 0, 4.3, 0, .4, 'stone', 0xc9b698, 'bk')
    if lv: W.neon(F(-19.8), F(19.8), 4.35, .76, 0x7fe8ff); shrubs(-19, 19, -1.6, -.3, h + .8, 22, (.5, .9), 31); pooldeck(34, 28, h + .42, -2, 6, pw=16); [bed(x - 1.2, x + 1.2, 1.3, 2.3, .6, 50 + i, 4) for i, x in enumerate((-6.5, 6.5))]


@make(reach=3.0)
def pod_court(lv):
    """The front of the long hotel: a colonnade in white, a deep porch for cars in the middle, a round fountain before it. 78 wide, 26 deep, deck at 6.8."""
    w, d, h = 78, 26, 6.4; W = Wall(rect(w, d), seed=.29); F = lambda x: W.find(x, 0)
    W.storey(0, h, [Win(F(x - 2.3), F(x + 2.3), .1, 4.7, 'shop', n=4, rows=2, frame=0x8a7a5c, metal='metal', bulk=.1) for x in (-34, -28, -22, -16, 16, 22, 28, 34)] + [Win(F(-7), F(7), .05, 5.2, 'shop', n=8, rows=2, frame=0x8a7a5c, metal='metal', bulk=.05)] + back_and_sides(W, w, d, h), 0xf3ede2, 'plaster', 0); W.band(*W.all, h - .1, h + .45, -.3, .4, 'plaster', SNOW, 'otb'); W.roof(h + .4, 'stone', 0xd8ccba); deck_rail(W, w, d, h + .45)
    for s in (-1, 1):
        a, b = (12, 38) if s > 0 else (-38, -12); bx(a, b, 4.9, 5.7, .4, 3.4, 'plaster', SNOW, 'k'); lit([(a, 5.0, 3.43), (b, 5.0, 3.43)], .09, 0xffc890)
        for i in range(8 if lv else 3): x = a + .5 + (b - a - 1) * i / (7 if lv else 2); column(x, 3.0, 0, 4.9, .26, SNOW)
        if lv: [table_set(a + 2.2 + 3.7 * i, 1.8, .0, seat=(0xe07a5a, 0x2f7f8a)[i % 2]) for i in range(7)]; bed(a, b, 3.7, 4.7, .5, 70 + s, 24)
    bx(-10, 10, 5.4, 6.3, 0, 7.6, 'plaster', SNOW, 'k'); lit([(-10, 5.5, 7.63), (10, 5.5, 7.63)], .12, PINK); [(cyl(x, z, 0, 5.4, .42, 'stone', 0xe6dccb, n=by(12, 7, 4), top=False), lv and cyl(x, z, 0, .4, .6, 'stone', 0xcbbda8)) for x in (-8.6, 8.6) for z in (6.4,)]
    if lv: [lamp_disc(-7.5 + 3 * i, 5.39, 4, .2) for i in range(6)]
    pooldeck(60, 24, h + .42, -.5, 8, pw=26)


def eyebrow(W, a, b, y, d=.6, col=TRIM): W.band(a, b, y, y + .12, 0, d, 'plaster', col, 'otbe')


@make(reach=2.4)
def mid_corner(lv):
    """Eight storeys with a round corner, curved balconies and a tall fin that carries the name. Takes a tint. 26 wide, 18 deep."""
    w, d, n, h, g = 26, 18, 8, 3.1, 4.4; W = Wall(rect(w, d, (6, 0, 0, 0)), seed=.15); F = lambda x: W.find(x, 0); L = W.find(-w / 2, -7); top = g + (n - 1) * h; Q = F(-1.4)
    W.storey(0, g, [Win(L, Q, .2, 3.5, 'shop', n=9, rows=2, frame=0x2f3a42, metal='metal', bulk=.3), Win(F(1.2), F(4.2), .05, 3.2, 'door', n=2, rows=2, at=[0, .8], frame=0x2f3a42, metal='metal'), Win(F(6), F(12), .3, 3.4, 'shop', n=4, rows=2, frame=0x2f3a42, metal='metal')] + sidewins(W, w, d, z0=-9, v0=1.5, v1=3.0), STONE_, 'stone', 0)
    for i in range(1, n):
        y = g + (i - 1) * h; W.storey(y, y + h, [Win(L, Q, .05, 2.55, 'door' if lv == 2 else 'pane', n=8)] + [Win(F(x - 1.15), F(x + 1.15), .75, 2.35, n=3, rows=1) for x in (4.6, 8.2, 11.4)] + sidewins(W, w, d, z0=-9), WALL, floor=i)
        if lv: W.band(L - 1, Q + .2, y - .2, y, 0, 1.6, 'plaster', SNOW, 'otbe'); W.rail(L - 1, Q + .2, y, 1.55, 'glass'); eyebrow(W, F(2.6), W.find(w / 2, -.01), y + 2.45)
        else: W.band(L - 1, Q + .2, y - .2, y + .3, 0, 1.3, 'plaster', SNOW, 'o')
    W.band(L - 1, F(w / 2), g - .15, g + .15, 0, 1.9, 'plaster', SNOW, 'otbe' if lv else 'o'); W.parapet(top, 1.0); bx(.0, 1.3, 0, top + 5.5, -1, 2.3, 'plaster', WALL, 'b', tint=1.0); lit([(1.33, g, 2.0), (1.33, top + 5.2, 2.0)], .10, 0x7fe8ff, n=(1, 0, 0)); lit([(.65, g + .5, 2.33), (.65, top + 5.2, 2.33)], .10, 0x7fe8ff)
    bx(-9, -1, top, top + 3.2, -12, -4, 'plaster', WALL, 'b', tint=1.0); bx(-11, 0, top + 3.2, top + 3.5, -13, -1.5, 'plaster', SNOW, '' if lv else 'b')
    if lv: W.neon(L - 1, F(w / 2) - .1, g, 1.9, 0x7fe8ff); [umbrella(-9 + 3 * i, -1.6, top + .06, (0xf6f3ec, 0xf0a24a)[i % 2]) for i in range(3)]; rooftop(w, d, top + .06, rnd(5), hut=False, z=-4)


@make(reach=2.4)
def mid_panels(lv):
    """A hotel of 1962: seven floors on round pillars over an open café, coloured panels under the windows, a stair behind pierced blocks. Takes a tint. 36 wide, 14 deep."""
    w, d, n, h, g = 36, 14, 7, 3.0, 4.2; W = Wall(rect(w, d), seed=.36); F = lambda x: W.find(x, 0); top = g + (n - 1) * h; G_ = Wall(rect(w - 8, d - 5, z=-4), seed=.9); C = (0x3f9fb0, 0xf0a94a, 0xe87058)
    G_.storey(0, g, [Win(G_.find(x - 3, -4), G_.find(x + 3, -4), .1, 3.4, 'shop', n=5, rows=2, frame=0x2f3a42, metal='metal') for x in (-10, -3.4, 3.4, 10)], 0xe8dcc8, 'plaster', 0); bx(-w / 2, w / 2, g - .35, g, -d, 0, 'plaster', SNOW, 't')
    [column(-w / 2 + 1.5 + (w - 3) * i / 6, -1.0, 0, g - .35, .24, SNOW) for i in range(0, 7, 1 if lv else 3)]
    for i in range(1, n):
        y = g + (i - 1) * h; W.storey(y, y + h, [Win(F(-w / 2 + 4 * j + .3), F(-w / 2 + 4 * j + 3.7), .85, 2.55, n=3, rows=1, nosill=1) for j in range(8)] + [Win(F(14.4), F(17.6), .1, h - .1, 'block')] + sidewins(W, w, d, z0=-2, step=4.6), WALL, floor=i)
        if lv:
            for j in range(8): W.band(F(-w / 2 + 4 * j + .3), F(-w / 2 + 4 * j + 3.7), y + .1, y + .78, 0, .06, 'paint', C[(i + j * 2) % 3] if (i + j) % 3 else SNOW, 'otbe')
            W.band(F(-w / 2), F(14.1), y - .12, y + .06, 0, .3, 'plaster', SNOW, 'otbe')
        else:
            for j in range(8): W.strip(F(-w / 2 + 4 * j + .3), F(-w / 2 + 4 * j + 3.7), y + .1, y + .78, .05, 'paint', C[(i + j * 2) % 3] if (i + j) % 3 else SNOW)
    [bx(-w / 2 + 4 * j - .1, -w / 2 + 4 * j + .1, g, top, 0, .32, 'plaster', SNOW, 'bk') for j in range(0, 9, 1 if lv else 4)]
    W.parapet(top, .9); bx(13.6, 14.1, 0, top + 4.5, -2, 1.2, 'plaster', WALL, 'b', tint=1.0); lit([(13.85, g + .3, 1.23), (13.85, top + 4.2, 1.23)], .10, PINK)
    P = [(-8, 0), (-10.5, 5.8), (-1, 4.2), (8.5, 5.8), (6, 0)]; K = Wall(P, False); K.band(0, K.len, 3.3, 3.62, -.3, 0, 'plaster', SNOW, 'oib'); K_ = [(x, 3.62, z) for x, z in P]; face([K_[0], K_[1], K_[2]], 'plaster', SNOW, UP); face([K_[0], K_[2], K_[4]], 'plaster', SNOW, UP); face([K_[2], K_[3], K_[4]], 'plaster', SNOW, UP)
    U = [(x, 3.31, z) for x, z in P]; face([U[2], U[1], U[0]], 'plaster', SNOW, (0, -1, 0)); face([U[4], U[2], U[0]], 'plaster', SNOW, (0, -1, 0)); face([U[4], U[3], U[2]], 'plaster', SNOW, (0, -1, 0)); lit([(x, 3.38, z + .03) for x, z in P[1:4]], .08, AMBER)
    if lv: [rod((x, 0, 5.0), (x * .93, 3.35, 5.0), .07, 'metal', 0xe8eaea) for x in (-9.6, 7.7)]; [table_set(x, z, 0, seat=C[i % 3]) for i, (x, z) in enumerate(((-15, -1.6), (-12, .6), (11, -1.4), (15, .4)))]; rooftop(w, d, top + .06, rnd(8))


@make(reach=2.4)
def mid_grid(lv):
    """A white grid with a balcony in every square, a bar under a pergola on the roof. Nine storeys. 28 wide, 18 deep."""
    w, d, n, h, g = 28, 18, 9, 3.2, 5.0; W = Wall(rect(w, d, z=-1.8), seed=.79); F = lambda x: W.find(x, -1.8); top = g + (n - 1) * h
    B_ = Wall(rect(w, d), seed=.2); B_.storey(0, g, [Win(B_.find(x - 3, 0), B_.find(x + 3, 0), .1, 4.0, 'shop', n=5, rows=2, frame=0x22292e, metal='metal') for x in (-9.4, 0, 9.4)] + sidewins(B_, w, d, z0=-6, v0=1.4, v1=3), 0xbfae96, 'stone', 0); B_.roof(g, 'stone', 0xd8ccba)
    for i in range(1, n):
        y = g + (i - 1) * h; W.storey(y, y + h, [Win(F(-w / 2 + 4 * j + .2), F(-w / 2 + 4 * j + 3.8), .03, h - .45, 'door' if lv == 2 else 'pane', n=3) for j in range(7)] + sidewins(W, w, d, z0=-5), WALL, floor=i, tint=0)
        bx(-w / 2 - .2, w / 2 + .2, y - .3, y, -1.8, .25, 'plaster', SNOW, 'k' if lv else 'ktb')
        if lv: K = Wall([(-w / 2, .1), (w / 2, .1)], False); K.rail(0, K.len, y, 0, 'glass', step=4)
    [bx(-w / 2 + 4 * j - .2, -w / 2 + 4 * j + .2, g, top, -1.8, .25, 'plaster', SNOW, 'bk') for j in range(8)]; W.parapet(top, .5); bx(-w / 2 - .2, w / 2 + .2, top - .3, top + 1.0, -2.1, .3, 'plaster', SNOW, 'b'); lit([(-w / 2, top + .35, .33), (w / 2, top + .35, .33)], .10, 0xffd9a0)
    bx(-10, 10, top, top + 3.0, -13, -8, 'plaster', 0xbfae96, 'b')
    if lv: [bx(x - .08, x + .08, top, top + 3.3, z - .08, z + .08, 'wood', 0x9a6a42, 'b') for x in (-12, -6, 0, 6, 12) for z in (-3, -7.4)]; [bx(-12.6 + .9 * i - .04, -12.6 + .9 * i + .04, top + 3.3, top + 3.46, -8.2, -2.2, 'wood', 0xa8764c, '') for i in range(0, 29, 1 if lv == 2 else 3)]; shrubs(-13, 13, -2.8, -2.3, top + 1.0, 14, (.4, .7), 12)
    if lv: K = Wall([(-w / 2, .02), (w / 2, .02)], False); K.neon(0, K.len, g - .15, .25, 0x7fe8ff); bx(-14, 14, 4.1, 4.3, 0, 2.2, 'plaster', SNOW, 'k'); [bed(x - 1.5, x + 1.5, .4, 1.4, .6, 90 + int(x), 4) for x in (-4.7, 4.7)]


@make(reach=2.6)
def mid_boxes(lv):
    """New flats: boxes of glass and white pushed in and out, wood on the soffits, plants on the edges. Eleven storeys. 26 wide, 20 deep."""
    n, h, g = 5, 6.4, 4.6; W = Wall(rect(22, 17, z=-1.5), seed=.4); W.storey(0, g, [Win(W.find(-9, -1.5), W.find(9, -1.5), .1, 3.8, 'shop', n=10, rows=2, frame=0x22292e, metal='metal')] + sidewins(W, 22, 17, z0=-6, v0=1.4, v1=3), 0x8f8272, 'stone', 0)
    for i in range(n):
        y = g + i * h; dx, dz = ((-1.6, .9), (1.4, 0), (-.6, 1.6), (1.8, .5), (-1.2, 1.1))[i]; w, d = 24 - (i % 2) * 2, 19; W = Wall(rect(w, d, x=dx, z=dz - 1.4), seed=.3 + i * .13); F = lambda x: W.find(x + dx, dz - 1.4)
        for f in range(2):
            Y = y + f * h / 2; W.storey(Y, Y + h / 2, [Win(F(-w / 2 + .5), F(w / 2 - .5), .1 if f == 0 else .0, h / 2 - .35, 'pane', n=8)] + [Win(W.find(dx + s * w / 2, z) - 1.4, W.find(dx + s * w / 2, z) + 1.4, .5, 2.6, n=2, nosill=1) for s in (-1, 1) for z in (-5, -9.5, -14)], SNOW, floor=i * 2 + f, tint=0)
            if lv == 2: [W.strip(F(-w / 2 + .5) + (w - 1) * j / 16 - .035, F(-w / 2 + .5) + (w - 1) * j / 16 + .035, Y + .1, Y + h / 2 - .35, .05, 'metal', 0x2f363b) for j in range(17)]
        z1 = dz + .5; bx(dx - w / 2 - .3, dx + w / 2 + .3, y - .3, y, dz - 1.5 - d + 1, z1, 'plaster', SNOW, 'k' if lv else 'kb'); bx(dx - w / 2 - .3, dx + w / 2 + .3, y + h - .3 - .3, y + h - .3, dz - d, z1, 'plaster', SNOW, 'k'); [bx(dx + s * (w / 2 + .15) - .15, dx + s * (w / 2 + .15) + .15, y, y + h - .6, dz - 1.4, z1, 'plaster', SNOW, 'btk') for s in (-1, 1)]
        if lv: K = Wall([(dx - w / 2, z1 - .08), (dx + w / 2, z1 - .08)], False); K.rail(0, K.len, y, 0, 'glass', step=2.4); bx(dx - w / 2, dx + w / 2, y - .32, y - .3, dz - 1.5, z1 - .1, 'wood', 0xa8764c, 'tklrf'); shrubs(dx - w / 2 + .4, dx + (w / 2 - .4) * (.2 if i % 2 else 1), dz - .1, dz + .3, y + .2, 9, (.25, .5), 100 + i)
    top = g + n * h; bx(-9, 9, top - .3, top + 2.8, -13, -5, 'plaster', 0x8f8272, 'b'); W.roof(top + .1 - .3); lit([(-13.2, g - .15, 1.42), (10, g - .15, 1.42)], .10, 0xffd9a0)
    if lv: [ac(-5 + 3 * i, top + 2.8, -9, 0, 1.2) for i in range(4)]


@make(leaf=False, reach=2.6)
def garage(lv):
    """Six decks of parking behind a garden that climbs the wall, a white ramp drum at the corner, shops below. 50 wide, 32 deep, 20 high."""
    w, d, n, h, g = 50, 32, 5, 3.0, 4.4; W = Wall(rect(w, d), seed=.5); F = lambda x: W.find(x, 0); top = g + n * h; R = rnd(77)
    W.storey(0, g, [Win(F(x - 3.6), F(x + 3.6), .1, 3.6, 'shop', n=5, rows=2, frame=0x2a3238, metal='metal') for x in (-20, -11.6, 6.6, 15)] + [Win(F(-6.6), F(1.6), .02, 3.9, 'blank')], 0xe4ddd0, 'plaster', 0)
    bx(-6.6, 1.6, .02, 3.9, -7, .02, 'rubber', 0x17181b, 'bkf') if lv else W.strip(F(-6.6), F(1.6), 0, 3.9, .03, 'rubber', 0x17181b)
    for i in range(n + 1):  # floors, and the dark between them
        y = g + i * h; W.band(*W.all, y - .35, y + (.75 if i else .3), -.3, .15, 'concrete', 0xe8e6e0, 'ot' + ('b' if lv else ''))
        if i < n: W.strip(*W.all, y + .7, y + h - .3, -1.6 if lv else -.1, 'rubber', 0x24272b, back=False)
    if lv: [bx(x - .25, x + .25, g, top, -.9, -.4, 'concrete', 0xd8d6d0, 'bt') for x in np.arange(-w / 2 + 1, w / 2, 6)]; [lamp_disc(x, g + i * h + h - .37, -1.0, .16, 0xdfeaff) for i in range(n) for x in np.arange(-22, 20, 6)]
    # the garden: tall frames full of leaves, some of them in flower
    c = 0
    for a, b in ((-24.5, -18.5), (-17, -10), (-8.5, -1.5), (0, 7), (8.5, 14)):
        y0, y1 = g + .9 + R.uniform(0, 2.2), top + R.uniform(-1.6, 1.4); m, k = by(int((b - a) * 1.5), int((b - a) * .7), 2), by(int((y1 - y0) * 1.3), int((y1 - y0) * .55), 2); P = [[(a + (b - a) * j / m, y0 + (y1 - y0) * i / k, .35 + (R.uniform(.0, .55) if 0 < j < m and 0 < i < k else -.1)) for j in range(m + 1)] for i in range(k + 1)]; A, B = R.choice(((0x4f7f2c, 0x6b9a3a), (0x3f6f2a, 0x5a8a34), (0x5f8a34, 0x86a84a))); fl = R.choice((None, 0xd8508a, None, 0xf0a040))
        f = R.uniform(0, 6); tone = lambda x, y, f=f, A=A, B=B, fl=fl: (lambda q: fl if fl and .62 < q < .80 else A if q < 0 else B)(math.sin(x * .55 + y * .75 + f + .9 * math.sin(y * .4 + f)))
        loft(P, 'leaf', lambda i, j, P=P: tone(P[i][j][0], P[i][j][1]))
        for _ in range(by(int((b - a) * (y1 - y0) * 3.2), int((b - a) * (y1 - y0) * .5), 0)):  # leaves that stand out from it
            x, y, e, q, z = R.uniform(a + .2, b - .2), R.uniform(y0 + .2, y1 - .2), R.uniform(.16, .34) * by(1, 1.9, 0), R.uniform(0, TAU), R.uniform(.62, 1.02); c_, s_ = math.cos(q) * e, math.sin(q) * e; face([(x - c_, y - s_, z), (x + s_ * .5, y - c_ * .5, z + e * .5), (x + c_, y + s_, z - .04), (x - s_ * .5, y + c_ * .5, z - .2)], 'leaf', tone(x, y), (0, .4, .9))
        bx(a - .1, b + .1, y0 - .15, y0, .1, .6, 'metal', 0xe8eaea, 'k'); c += 1
    # the drum
    k = by(24, 12, 8); D = Wall([(20.5 - math.sin(TAU * i / k) * 5.6, -4.4 - math.cos(TAU * i / k) * 5.6) for i in range(k)]); D.strip(0, D.len, 0, g, 0, 'plaster', 0xe4ddd0); [D.band(0, D.len, g + i * h * .5 - .1, g + i * h * .5 + .85, -.2, 0, 'plaster', SNOW, 'ot' + ('b' if lv else '')) for i in range(2 * n + 1)]; cyl(20.5, -4.4, 0, top + 1, 4.6, 'rubber', 0x34383c, n=k, top=False); lit_ring_(D, top + 1.1, 0x7fe8ff)
    W.roof(top - .1, 'asphalt', 0x5a5b60); W.band(F(-w / 2), F(w / 2), g - .5, g - .1, 0, 1.5, 'plaster', SNOW, 'otbe')
    if lv: W.neon(F(-w / 2), F(w / 2), g - .3, 1.5, 0x7fe8ff); sign('P', 3.0, 20.5, top - 5, 1.35, 0x7fe8ff, back=0x1c3550)


def lit_ring_(W, y, col): W.band(0, W.len, y - .09, y + .09, 0, .1, 'neon', col, 'ot')
