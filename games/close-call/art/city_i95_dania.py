"""Dania Beach: a street of antique shops, boats on racks, the fronton, fruit stands and the lights that lead the aeroplanes down."""
from city_i95_kit import *


def shop(w, d, h, kind, col, items, tint=1):
    """A shop's walls and a flat roof behind a parapet; the front is made by the caller's items."""
    facade(-w / 2, w / 2, 0, h, items, kind, col, tint)
    for s in 'lrk':
        with side(s, w, d): L = (w if s == 'k' else d) / 2; qd((-L, 0, 0), (L, 0, 0), (L, h, 0), (-L, h, 0), kind, col, tint=tint)
    qd((-w / 2, h - .5, -.3), (w / 2, h - .5, -.3), (w / 2, h - .5, -d + .3), (-w / 2, h - .5, -d + .3), 'concrete', 0xb9b2a2)
    for a, b, c, e in ((-w / 2, w / 2, -.3, 0), (-w / 2, w / 2, -d, -d + .3), (-w / 2, -w / 2 + .3, -d, 0), (w / 2 - .3, w / 2, -d, 0)): bx(a, b, h - .5, h, c, e, kind, col, 'b', tint=tint)
    if lv(): ac(-w * .2, h - .5, -d * .6, 1.6, 1.1, 1.3); vent(w * .25, h - .5, -d * .5) if 0 else None


@model('antique_a', reach=1.8)
def antique_a():
    """Mission style: a curved gable, tiles over the door; 12 by 14 m. Sign: 6 by 1.1 at y 4.6, z .15."""
    shop(12, 14, 5.6, 'plaster', 0xffffff, [dict(x=-3.4, y=.6, w=3.6, h=2.4, k='shop', n=(3, 1), bays=(2, 1)), dict(x=0, w=1.4, h=2.6, k='french'), dict(x=3.4, y=.6, w=3.6, h=2.4, k='shop', n=(3, 1), bays=(2, 1))])
    g = [(-6, 5.6), (6, 5.6), (6, 6.2), (3.6, 6.4), (2.6, 7.4), (1.4, 8.2), (0, 8.5), (-1.4, 8.2), (-2.6, 7.4), (-3.6, 6.4), (-6, 6.2)]; poly(g, -.35, 0, 'plaster', 0xffffff, tint=1, back=True)
    if lv(): tiles(-2, 2, 0, 1.3, 2.85, 3.5) if 0 else bx(-1.9, 1.9, 2.95, 3.15, 0, 1.2, 'tiles', 0xc8664a, 'k'); lantern(-1.2, 2.3, .1); lantern(1.2, 2.3, .1); [pot(x, .0, .8) if 0 else cb(x, 0, .8, .7, .6, .7, 'bark', 0xb5654a) for x in (-1.6, 1.6)]


@model('antique_b', reach=1.8)
def antique_b():
    """Art deco: a stepped front with three ribs, a round window; 14 by 16 m. Sign: 8 by 1.2 at y 4.5, z .5."""
    shop(14, 16, 6, 'plaster', 0xffffff, [dict(x=-4.3, y=.5, w=4, h=2.6, k='shop', n=(3, 1), bays=(2, 1)), dict(x=0, w=2.0, h=2.7, k='glassdoor'), dict(x=4.3, y=.5, w=4, h=2.6, k='shop', n=(3, 1), bays=(2, 1))])
    bx(-3.4, 3.4, 6, 8, -.5, .15, 'plaster', 0xffffff, '', tint=1); bx(-2, 2, 8, 9.2, -.5, .2, 'plaster', 0xffffff, '', tint=1); [bx(x - .2, x + .2, 5.2, 10.4 - abs(x) * .7, 0, .5, 'paint', 0xf4f1ea, 'b') for x in (-1.1, 0, 1.1)]
    bx(-7.2, 7.2, 3.35, 3.7, 0, 1.6, 'paint', 0xf4f1ea, 'k'); lv() and bx(-7.2, 7.2, 3.45, 3.6, 1.6, 1.66, 'neon', 0x46f0d8, 'k')


@model('antique_c', reach=1.8)
def antique_c():
    """A two-floor brick corner shop with bay windows and striped awnings; 11 by 15 m. Sign: 7 by 1 at y 3.75, z .2."""
    shop(11, 15, 7.8, 'brick', 0xffffff, [dict(x=-3, y=.5, w=3.2, h=2.4, k='shop', n=(2, 1), bays=(1, 1)), dict(x=0, w=1.2, h=2.5, k='door', dc=0x2a4a3a, dk='wood'), dict(x=3, y=.5, w=3.2, h=2.4, k='shop', n=(2, 1), bays=(1, 1))] + [dict(x=x, y=4.8, w=1.3, h=1.9, k='sash') for x in (-3.6, -1.2, 1.2, 3.6)])
    bx(-5.7, 5.7, 7.5, 8.1, -.2, .35, 'paint', 0xf4f1ea, ''); [awning(x - 1.8, x + 1.8, 2.95, 1.2, .5, 0x2f7a5a) if 0 else [qd((x - 1.8 + i * .6, 2.5, 1.3), (x - 1.2 + i * .6, 2.5, 1.3), (x - 1.2 + i * .6, 3.15, .02), (x - 1.8 + i * .6, 3.15, .02), 'fabric', (0x2f7a5a, 0xf4f1ea)[i % 2], both=True) for i in range(6)] for x in (-3, 3)]


@model('antique_d', reach=1.8)
def antique_d():
    """A long arcade of stalls with a carved clock tower: "100 dealers"; 24 by 18 m. Sign: 12 by 1.6 at y 4.4, z 3.2."""
    shop(24, 18, 5.4, 'plaster', 0xffffff, [dict(x=x, y=.3, w=4, h=2.8, k='shop', n=(3, 1), bays=(2, 1)) for x in (-9, -3, 3, 9)]); bx(-12.2, 12.2, 3.6, 5.6, 2.6, 3.1, 'plaster', 0xffffff, '', tint=1); qd((-12, 3.65, 2.6), (12, 3.65, 2.6), (12, 3.65, 0), (-12, 3.65, 0), 'plaster', 0xf4f1ea, both=True)
    [cyl(x, 2.85, 0, 3.6, .22, 8 if lv() == 2 else 4, 'stone', 0xf4f1ea) for x in np.linspace(-11.8, 11.8, 7)]; bx(-1.8, 1.8, 5.4, 10, -2, 1.6, 'plaster', 0xffffff, 'b', tint=1); hip(-1.8, 1.8, -2, 1.62, 10, 2.2, .5, 0xc8664a, kind='tiles', edge=False)
    if lv(): cyl(0, 0, 0, .01, .01, 3, 'metal', 0xffffff) if 0 else face('lamp', 0xfff2d0, [(math.cos(a) * 1.1, 8.4 + math.sin(a) * 1.1, 1.64) for a in np.linspace(0, TAU, 17)[:-1]], [tuple(range(16))]); bx(-.05, .05, 8.4, 9.2, 1.65, 1.68, 'rubber', 0x17181b, 'k'); bx(-.6, 0, 8.36, 8.44, 1.65, 1.68, 'rubber', 0x17181b, 'k')


@model('junk', reach=1)
def junk():
    """What an antique shop puts outside: a wooden boat's wheel, chairs, a bathtub, a brass diver's helmet, a pelican."""
    if lv() == 0: return bx(-3, 3, 0, 1, -.5, .5, 'wood', 0x9a6a44)
    for x, c in ((-2.6, 0x2f8f86), (-1.7, 0xe8b04a)): cb(x, .42, 0, .5, .06, .5, 'paint', c); cb(x, .48, -.24, .5, .55, .05, 'paint', c); [rod((x + a, 0, b), (x + a, .45, b), .025, 'paint', c, 3) for a in (-.22, .22) for b in (-.22, .22)]
    ball(.1, .45, 0, .5, 'paint', 0xf4f1ea, 10, 6, (1.6, .7, .8)); pipe([(1.9 + math.cos(a) * .6, 1.0 + math.sin(a) * .6, 0) for a in np.linspace(0, TAU, 13)[:-1]], .05, 'wood', 0x8a5a34, 4, closed=True); [rod((1.9 - math.cos(a) * .8, 1 - math.sin(a) * .8, 0), (1.9 + math.cos(a) * .8, 1 + math.sin(a) * .8, 0), .03, 'wood', 0x8a5a34, 3) for a in (0, PI / 4, PI / 2, PI * .75)]
    ball(3.2, .8, 0, .35, 'metal', 0xc89a4a, 9, 6); cyl(3.2, 0, 0, .5, .25, 8, 'wood', 0x8a5a34)


@model('boat_rack', reach=2.4)
def boat_rack():
    """An open steel shed with boats stacked four high, 36 by 14 m, 15.5 m high. Name: 14 by 2.2 at y 14, z .5."""
    n, m = 6, 4
    for i in range(n + 1):
        x = -18 + 6 * i
        for z in (0, -6.5, -13): bx(x - .14, x + .14, 0, 13, z - .14, z + .14, 'metal', 0x3a6a9a, 'tb')
        for j in range(1, m): bx(x - .1, x + .1, 3.2 * j - .1, 3.2 * j + .1, -13, 0, 'metal', 0x3a6a9a, 'kf')
    bx(-18.6, 18.6, 12.8, 15.4, -14, .4, 'metal', 0xe8ecee, ''); bx(-18.4, 18.4, 0, 13, -13.9, -13.7, 'metal', 0xd2d8da, 'k')
    for i in range(n):
        for j in range(m):
            if hashy(i, j, 4) < .1: continue
            c = (0xf6f6f2, 0xf6f6f2, 0x1f4a7a, 0xf6f6f2, 0xc8322e, 0x2f8f9a)[int(hashy(i, j) * 6)]; L = 7 + 3.5 * hashy(j, i); x, y, s = -15 + 6 * i, 3.2 * j + .35, 1.25
            H = [[(x - s * w, y + 1.3 + r, z), (x - s * w * .75, y + .4 + r, z), (x, y + r * 1.6, z), (x + s * w * .75, y + .4 + r, z), (x + s * w, y + 1.3 + r, z)] for z, w, r in ((-.6 - L, .95, 0), (-.6 - L * .45, 1, 0), (-1.8, .72, .12), (-.3, .06, .42))]
            V = [p for q in H for p in q]; F = [(5 * a + b, 5 * a + b + 1, 5 * a + b + 6, 5 * a + b + 5) for a in range(3) for b in range(4)] + [(5 * a, 5 * a + 5, 5 * a + 9, 5 * a + 4) for a in range(3)] + [(4, 3, 2, 1, 0)]; face('paint', c, V, F, smooth=30); face('paint', c, V, [f[::-1] for f in F]) if 0 else None
            if lv(): cb(x, y + 1.3, -.9 - L * .5, 1.2, .8, 1.2, 'paint', 0xf0f2f2); cb(x, y + .9, -.7 - L, .4, .9, .4, 'rubber', 0x17181b)
    if lv(): [bx(x - .8, x + .8, 12.7, 12.8, -5, -4.4, 'lamp', 0xfff0d0, 't') for x in np.arange(-15, 16, 6)]


@model('travel_lift', reach=2.4)
def travel_lift():
    """A blue travelling crane with a yacht of 17 m in its slings."""
    for x in (-4.4, 4.4):
        for z in (-5, 5): bx(x - .3, x + .3, .8, 9.4, z - .3, z + .3, 'paint', 0x2a62b0, 'b'); lv() and rod((x - .35, .7, z), (x + .35, .7, z), .7, 'rubber', 0x1f2022, 12 if lv() == 2 else 6, cap=True)
        bx(x - .3, x + .3, 1.5, 2.2, -5, 5, 'paint', 0x2a62b0, 'kf'); bx(x - .35, x + .35, 9.2, 10, -5.6, 5.6, 'paint', 0x2a62b0, '')
    bx(-4.7, 4.7, 9.2, 10, -5.5, -4.7, 'paint', 0x2a62b0, '')
    S = [(-8.4, 2.1, 0), (-4, 2.35, 0), (2, 2.3, .05), (6, 1.5, .3), (9, .08, .8)]; V = [p for z, w, r in S for p in ((-w, 5.2 + r, z), (-w * .8, 3.4 + r, z), (0, 2.6 + r * 2.6, z), (w * .8, 3.4 + r, z), (w, 5.2 + r, z))]
    face('paint', 0xf6f6f2, V, [(5 * a + b, 5 * a + b + 1, 5 * a + b + 6, 5 * a + b + 5) for a in range(4) for b in range(4)] + [(5 * a, 5 * a + 5, 5 * a + 9, 5 * a + 4) for a in range(4)] + [(4, 3, 2, 1, 0)], smooth=30)
    loft([[(-w, y, a), (w, y, a), (w, y, b), (-w, y, b)] for y, w, a, b in ((5.2, 1.8, -6.5, 4), (6.9, 1.6, -6, 1.6))], 'paint', 0xf6f6f2); bx(-1.86, 1.86, 5.6, 6.4, -5.6, 2.2, 'glass', 0x10181c, 'k'); bx(-1.3, 1.3, 7, 8.2, -4.5, -1, 'paint', 0xf6f6f2, 'b')
    if lv(): [pipe([(-4.2, 9.2, z), (-2.5, 4.2, z), (0, 2.6, z), (2.5, 4.2, z), (4.2, 9.2, z)], .1, 'fabric', 0xe8a83a, 4) for z in (-4, 3.4)]


@model('yacht_stand', reach=1.8)
def yacht_stand():
    """A sailing yacht on stands, mast up: 12 m long, 17 m high; hull takes the copy's colour."""
    S = [(-5.6, 1.5, .1), (-2, 1.9, 0), (2, 1.7, .05), (4.6, .9, .25), (6.2, .06, .5)]; V = [p for z, w, r in S for p in ((-w, 3.6 + r, z), (-w * .8, 2.3 + r, z), (0, 1.7 + r * 2, z), (w * .8, 2.3 + r, z), (w, 3.6 + r, z))]
    face('paint', 0xffffff, V, [(5 * a + b, 5 * a + b + 1, 5 * a + b + 6, 5 * a + b + 5) for a in range(4) for b in range(4)] + [(5 * a, 5 * a + 5, 5 * a + 9, 5 * a + 4) for a in range(4)] + [(4, 3, 2, 1, 0)], smooth=30, tint=1)
    bx(-.15, .15, .2, 2, -1.6, 1.2, 'paint', 0x9a3a30); bx(-1, 1, 3.6, 4.2, -2.6, 2.2, 'paint', 0xf6f6f2, 'b'); rod((0, 3.6, .8), (0, 17, .8), .09, 'metal', 0xdfe3e4, 6 if lv() == 2 else 3); rod((0, 5, .8), (0, 4.8, -4.6), .12, 'fabric', 0x2a62b0, 5)
    if lv(): [rod((0, 16.8, .8), p, .018, 'metal', 0xdfe3e4, 3) for p in ((0, 4.1, 6), (0, 3.8, -5.4), (-1.8, 3.7, .6), (1.8, 3.7, .6))]; [rod((s * 2.2, 0, z), (s * 1.5, 2.6, z), .06, 'metal', 0xe8a83a, 4) for s in (-1, 1) for z in (-3.6, 0, 3)]


@model('fronton', reach=3)
def fronton():
    """The jai-alai hall: a tall blank court wall for a picture and a folded concrete porch; 54 by 38 m.
    Mural: 30 by 9 at x -10, y 4.6, z .1; name: 14 by 3 at x 16, y 12.6, z 5.3."""
    w, d, h = 54, 38, 15; shed_walls(w, d, h, 'plaster', 0xf8efe0, 1, [], margin=2); flat_roof(w, d, h + .9, .9, .35, 'plaster', 0xf8efe0, units=6, seed=22); bx(-27, 27, h, h + .9, -.02, .02, 'plaster', 0xf8efe0, 'kbt', tint=1); bx(-27, 27, 0, 3.6, 0, .1, 'stone', 0xb8604a, 'k')
    Z = [(5 + i * 3.7, 6 + (i % 2) * 2.6) for i in range(7)]
    for (a, b), (c, e) in zip(Z, Z[1:]): qd((a, b, 6), (c, e, 6), (c, e, 0), (a, b, 0), 'concrete', 0xffffff, both=True); lv() and qd((a, b - .3, 6), (c, e - .3, 6), (c, e, 6), (a, b, 6), 'neon', 0xff8a3a)
    [rod((x, 0, 5), (x, 6.1, 5), .22, 'concrete', 0xf4f1ea, 6 if lv() == 2 else 4) for x in (5, 12.4, 19.8, 27.2)]; pane(6, 26, .1, 5, .12, (9, 1), .4); bx(8.6, 23.4, 11, 14.2, 0, 5.1, 'metal', 0x2a2420, 'k'); [rod((x, 7, 4.8), (x, 11, 4.8), .15, 'metal', 0x2a2420, 4) for x in (9.5, 16, 22.5)]


@model('citrus', reach=1.6)
def citrus():
    """A fruit stand under a tin roof with crates of oranges, a giant orange on top; 12 by 7 m. Sign: 7 by 1.2 at y 3.6, z .3."""
    bx(-6, 6, 0, 3, -7, -6.8, 'wood', 0xf4d8a0, 'b'); [bx(x - .1, x + .1, 0, 3.1, -.1, .1, 'wood', 0xf4f1ea) for x in (-5.9, -2, 2, 5.9)]; [bx(x - .1, x + .1, 0, 3, -7, -4, 'wood', 0xf4d8a0) for x in (-5.9, 5.9)]
    qd((-6.6, 2.9, 1.2), (6.6, 2.9, 1.2), (6.6, 4.4, -7.4), (-6.6, 4.4, -7.4), 'metal', 0xd8483a, both=True); bx(-3.7, 3.7, 3, 4.2, .1, .28, 'wood', 0x2f7a4a); ball(0, 5.6, -3, 1.6, 'paint', 0xf08a1c, 14 if lv() == 2 else 7, 8 if lv() == 2 else 5)
    for i in range(6): x = -5 + 2 * i; qd((x - .9, .7, .9), (x + .9, .7, .9), (x + .9, 1.2, -.6), (x - .9, 1.2, -.6), 'fabric', (0xf08a1c, 0xf4c62a, 0x8ac04a, 0xf08a1c, 0xe8543a, 0xf4c62a)[i]); bx(x - .95, x + .95, 0, .75, -.6, .95, 'wood', 0xb98a5a, 'b')
    if lv() == 2: [ball(-5.6 + (i % 24) * .48, .84 + .13 * (i // 24), .6 - .4 * (i // 24), .13, 'paint', (0xf08a1c, 0xf4c62a, 0x8ac04a, 0xf08a1c, 0xe8543a, 0xf4c62a)[int((i % 24) / 4)], 5, 3) for i in range(72)]


@model('approach', reach=1.4)
def approach():
    """One mast of the approach lights: a bar of five white lamps, 7 m up on a yellow frame; along z the lights look to +z."""
    [rod((x * 1.4, 0, 0), (x * .5, 6.6, 0), .09, 'paint', 0xf0a02a, 4) for x in (-1, 1)]; bx(-2.6, 2.6, 6.6, 6.8, -.1, .1, 'paint', 0xf0a02a); lv() and [rod((-1.2, 1.4, 0), (.8, 4.4, 0), .05, 'paint', 0xf0a02a, 3), rod((1.2, 1.4, 0), (-.8, 4.4, 0), .05, 'paint', 0xf0a02a, 3)]
    for i in range(5): cb(-2.4 + 1.2 * i, 6.8, 0, .42, .42, .3, 'neon', 0xfff8e8)
