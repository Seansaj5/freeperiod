"""Calle Ocho: twelve shops, the old cinema, the domino pavilion, roosters and what stands on the pavement.
Front wall at z = 0, building behind it; walls take the copy's colour. SIGN says where the game hangs the painted sign."""
from city_west_kit import *

SIGN = {}  # name: [x, y of the bottom, z, width]; pictures are 16 : 3
AZUL = [0x2f6fa8, 0xf0ece0, 0x3f8f9a, 0xf0ece0, 0xe0b04a]


def shell(w, d, h, col=0xf4f1ea, tint=1, back=True, left=None, right=None, front=0):
    """Side and back walls. left, right: openings."""
    with side('l', w, d): facade(-d / 2, d / 2 + front, 0, h, left or [], 'plaster', col, tint, .5)
    with side('r', w, d): facade(-d / 2 - front, d / 2, 0, h, right or [], 'plaster', col, tint, .5)
    if back and lv():
        with side('k', w, d): facade(-w / 2, w / 2, 0, h, [dict(x=-w * .25, w=1, h=2.1, k='door', dc=0x6f7472, dk='metal'), dict(x=w * .2, y=1.4, w=1.6, h=1, k='jal')], 'plaster', col, tint, .5)


def azulejos(x0, x1, y0, y1, z, cols=AZUL, s=.3, holes=()):
    """A band of glazed tiles."""
    if lv() < 2: return [bx(a, b, y0, y1, z, z + .025, 'stone', blend(cols[0], cols[1], .4), 'k') for a, b in gaps(x0, x1, holes)]
    n = max(1, round((x1 - x0) / s)); m = max(1, round((y1 - y0) / s)); V, F, C, U = [], [], [], []
    for i in range(n):
        x = x0 + (x1 - x0) * i / n; e = x + (x1 - x0) / n
        if any(a < (x + e) / 2 < b for a, b in holes): continue
        for j in range(m):
            y, t = y0 + (y1 - y0) * j / m, y0 + (y1 - y0) * (j + 1) / m; F.append(tuple(range(len(V), len(V) + 4))); V += [(x + .006, y + .006, z + .025), (e - .006, y + .006, z + .025), (e - .006, t - .006, z + .025), (x + .006, t - .006, z + .025)]; C += [lin(shade(cols[(i + j * 2) % len(cols)], .9 + .2 * hashy(i, j)))] * 4
    face('stone', np.array(C), V, F); [bx(a, b, y0, y1 + .015, z, z + .02, 'concrete', 0xcfc8ba, 'k') for a, b in gaps(x0, x1, holes)]


def gaps(x0, x1, holes):
    out, x = [], x0
    for a, b in sorted(holes):
        if a > x: out.append((x, a))
        x = max(x, b)
    return out + ([(x, x1)] if x < x1 else [])


def rooftop(w, d, y, seed=0):
    ac(-w * .22, y, -d * .45, 1.2, .95, 1.1); ac(w * .24, y, -d * .6, .95, .8, .9); vent(w * .05, y, -d * .35); vent(-w * .36, y, -d * .7, .5, .08)
    if lv() == 2: bx(-w * .22 + .6, w * .24 - .5, y + .06, y + .13, -d * .52, -d * .52 + .07, 'metal', 0xa8aaa6, 'b'); cb(w * .36, y, -d * .28, .8, .32, .8, 'metal', 0x9fa29f, 'b')


def person_stool(x, z, col=0xb8322c):
    if lv() == 0: return
    n = 10 if lv() == 2 else 6; cyl(x, z, 0, .7, .03, 6 if lv() == 2 else 3, 'chrome', 0xd8dadc); cyl(x, z, .68, .76, .18, n, 'fabric', col); lv() == 2 and (cyl(x, z, 0, .03, .19, 10, 'chrome', 0xc8cacc), cyl(x, z, .66, .69, .185, 10, 'chrome', 0xe0e2e4, cap=''))


@model('sh_cafe')
def cafe():
    """The cafeteria with its coffee window, a counter with stools and a skirt of roof tiles."""
    w, d, h = 12, 11, 4.3; SIGN['sh_cafe'] = [0, 4.32, .2, 6.6]
    facade(-6, 6, 0, h + 1.35, [dict(x=-3.3, y=1.08, w=3.6, h=1.42, k='void'), dict(x=1.25, y=.62, w=3.2, h=2.2, k='shop', frame=0xb9bcbe, transom=.5), dict(x=4.55, w=1.75, h=2.7, k='glassdoor', light=.45, frame=0xc2c5c7)], 'plaster', WHITE, 1)
    shell(w, d, h + 1.35, right=[dict(x=-3, y=1.6, w=1.4, h=1.1, k='jal', bars=1), dict(x=1.5, y=1.6, w=1.4, h=1.1, k='jal', bars=1)], left=[dict(x=2, y=1.6, w=1.4, h=1.1, k='jal')]); parapet(-6, 6, -d, 0, h + .3, 1.05, .22, 'plaster', WHITE, tint=1); rooftop(w, d, h + .3)
    azulejos(-6, 6, 0, .6, 0, holes=[(3.65, 5.45)]); azulejos(-5.15, -1.45, .6, 1.05, 0)
    # the coffee window: a lit counter with a machine, cups and shelves behind it
    if lv(): 
        reveal(-5.1, 1.08, -1.5, 2.5, 1.5, 'plaster', 0xf3e6c8); qd((-5.1, 1.08, -1.5), (-1.5, 1.08, -1.5), (-1.5, 2.5, -1.5), (-5.1, 2.5, -1.5), 'plaster', 0x2f8f86)
        bx(-4.9, -1.7, 2.44, 2.49, -1.1, -.9, 'lamp', 0xffe6b8, 't'); bx(-5.05, -1.55, 1.04, 1.1, -.35, .5, 'metal', 0xc9ccce, 'k')
    else: qd((-5.1, 1.08, 0), (-1.5, 1.08, 0), (-1.5, 2.5, 0), (-5.1, 2.5, 0), 'lamp', 0xe8c890)
    if lv() == 2:
        for y in (1.62, 2.02): bx(-4.9, -2.9, y, y + .03, -1.5, -1.2, 'wood', 0x7a5232, 'k')
        for i in range(22): cyl(-4.8 + (i % 11) * .17, -1.33, 1.65 + (i // 11) * .4, 1.73 + (i // 11) * .4, .035, 6, 'paint', [0xf4f0e6, 0xf4f0e6, 0xd8453a][i % 3], .045)
        cb(-2.3, 1.1, -.75, .95, .52, .5, 'chrome', 0xd8dadb); cb(-2.3, 1.62, -.75, 1.0, .08, .55, 'paint', 0xb8322c); cb(-2.3, 1.1, -.46, .8, .06, .12, 'metal', 0x2a2c2e)
        for s in (-.25, .25): rod((-2.3 + s, 1.45, -.5), (-2.3 + s, 1.3, -.5), .035, 'metal', 0x2a2c2e, 6); rod((-2.3 + s, 1.44, -.5), (-2.3 + s, 1.42, -.32), .018, 'wood', 0x2a1a12, 5)
        for i in range(5): cyl(-4.6 + i * .24, .28, 1.1, 1.15, .035, 7, 'paint', 0xf7f3ea, .05); cyl(-4.6 + i * .24, .28, 1.1, 1.107, .07, 8, 'paint', 0xf7f3ea)
        cb(-3.5, 1.1, .2, .16, .24, .12, 'chrome', 0xcfd2d4); [bx(-5.1 + 1.2 * i - .02, -5.1 + 1.2 * i + .02, 1.1, 2.5, -.12, -.06, 'metal', 0xb9bcbe, 'kbt') for i in (1, 2)]
    [person_stool(-4.75 + i * .82, .95) for i in range(4)]
    # tiled skirt on brackets
    tiles((-6.05, 3.05, 1.35), (6.05, 3.05, 1.35), (6.05, 3.95, .02), (-6.05, 3.95, .02), 0xbf6040)
    if lv():
        for x, s in ((-6.05, -1), (6.05, 1)): P = [(x, 3.05, 1.35), (x, 3.0, 0), (x, 3.95, .02)]; face('wood', 0x6a4630, P if s > 0 else P[::-1], [(0, 1, 2)])
        qd((-6.05, 3.0, 0), (6.05, 3.0, 0), (6.05, 3.0, 1.33), (-6.05, 3.0, 1.33), 'wood', 0x8a6242); bx(-6.05, 6.05, 2.93, 3.04, 1.28, 1.36, 'wood', 0x6a4630)
        for x in np.arange(-5.8, 6, 1.16 if lv() == 2 else 2.9): rod((x, 2.45, .02), (x, 2.98, 1.1), .045, 'wood', 0x5f3f2a, 4); bx(x - .05, x + .05, 2.4, 3.0, 0, .08, 'wood', 0x5f3f2a, 'k')
        for x in (-4.2, -1.9, 1.2, 4.5): cb(x, 2.95, .7, .3, .05, .3, 'lamp', 0xffd8a0, 't')
    signbox(-3.3, 3.3, 4.32, 5.56, 0, .16, 'metal', 0x3a2420)
    if lv() == 2: bx(-1.2, .0 - .5, .95, 2.75, 0, .04, 'wood', 0x3a2a20, 'k'); [bx(-1.12, -.58, 2.5 - i * .17, 2.52 - i * .17, .04, .045, 'paint', 0xf0e6cc, 'k') for i in range(9)]; downpipe(5.8, .06, 0, 3); lantern(3.25, 2.3, 0); pot(5.75, .5, 0, .24, .45, 0x2f6f86, bloom=0xe03a5a)


@model('sh_cigar')
def cigar():
    """Tobacconist: a curly mission gable, dark joinery, lanterns, a barrel and a bench."""
    w, d, h = 9, 12, 4.5; W = w / 2; SIGN['sh_cigar'] = [0, 3.42, .22, 5.6]; wood = 0x4a2c1c
    facade(-W, W, 0, h, [dict(x=-2.75, y=.7, w=2.3, h=2.3, k='grid', n=(4, 3), frame=wood, fk='wood', bays=(2, 1)), dict(x=0, w=1.9, h=2.95, k='double', light=.7, dc=0x5a3420, frame=wood), dict(x=2.75, y=.7, w=2.3, h=2.3, k='grid', n=(4, 3), frame=wood, fk='wood', bays=(2, 1))], 'plaster', WHITE, 1); shell(w, d, h + .5)
    P = [(-W, h), (W, h), (W, h + .7), (W * .72, h + .7)] + [(W * .72 - (W * .27) * t, h + .7 + .75 * math.sin(t * PI / 2)) for t in (.3, .6, 1)] + [(math.cos(a) * W * .42, h + 1.45 + math.sin(a) * 1.05) for a in np.linspace(.12, PI - .12, 9)] + [(-W * .72 + (W * .27) * t, h + .7 + .75 * math.sin(t * PI / 2)) for t in (1, .6, .3)] + [(-W * .72, h + .7), (-W, h + .7)]
    poly(P, -.3, 0, 'plaster', WHITE, back=True, tint=1)
    if lv() == 2:  # a moulding that follows the curve
        top = P[3:-1]; pipe([(x, y + .02, -.12) for x, y in top], .12, 'concrete', 0xf2ede2, n=5); [cyl(s * (W - .3), -.15, h + .7, h + 1.0, .1, 8, 'concrete', 0xf2ede2) for s in (-1, 1)]; [ball(s * (W - .3), h + 1.16, -.15, .19, 'concrete', 0xf2ede2, 9, 6) for s in (-1, 1)]
        with at(0, h + 1.55, 0): pipe([(math.cos(a) * .42, math.sin(a) * .42, .01) for a in np.linspace(0, TAU, 17)[:-1]], .05, 'concrete', 0xf2ede2, 5, closed=True); [rod((0, 0, .02), (math.cos(a) * .4, math.sin(a) * .4, .02), .02, 'metal', IRON, 4) for a in np.linspace(0, TAU, 9)[:-1]]; face('glass', 0x2a3438, [(math.cos(a) * .4, math.sin(a) * .4, .008) for a in np.linspace(0, TAU, 17)[:-1]], [tuple(range(16))])
    parapet(-W, W, -d, -.3, h, .5, .22, 'plaster', WHITE, tint=1); rooftop(w, d, h)
    slab(-W, W, 0, .5, 0, .06, 'stone', 0x6f4a3a, .02, 'k'); bx(-.95, .95, 0, .5, .055, .065, 'wood', wood, 'k')
    for x in (-W + .28, -1.25, 1.25, W - .28): slab(x - .19, x + .19, 0, 3.3, 0, .14, 'wood', wood, .02, 'k'); slab(x - .25, x + .25, 3.3, 3.45, 0, .22, 'wood', shade(wood, 1.15), .02, 'k'); slab(x - .24, x + .24, 0, .35, 0, .2, 'wood', shade(wood, .9), .02, 'k')
    slab(-W, W, 3.45, 3.56, 0, .3, 'wood', wood, .02, 'k'); signbox(-2.8, 2.8, 3.42 + .2, 4.55, 0, .18, 'wood', wood); SIGN['sh_cigar'][1] = 3.62; slab(-W, W, 4.72, 4.86, 0, .34, 'wood', shade(wood, 1.1), .03, 'k')
    [lantern(x, 2.6, .14, s=1.2) for x in (-1.25, 1.25)]
    if lv() == 2:
        turn([(.26, 0), (.33, .25), (.34, .45), (.33, .65), (.27, .9)], 12, 'wood', [0x7a5030, 0x8a5c38, 0x8a5c38, 0x7a5030], -3.9, .6); [cyl(-3.9, .6, y, y + .05, r, 12, 'metal', 0x3a3a3c, cap='') for y, r in ((.18, .325), (.66, .335))]; heap(-3.9, .88, .6, .4, .4, [(0x6a4524, .05, (.6, .6, 1.8))], 3, 1)
        for y, z in ((.42, .55), (.42, .72), (.42, .89), (.7, .4), (.88, .38)): bx(2.0, 3.6, y, y + .035, z - .07, z + .07, 'wood', 0x6f4a2c)
        for x in (2.15, 3.45): bx(x - .03, x + .03, 0, .42, .5, .56, 'metal', IRON); bx(x - .03, x + .03, 0, .42, .86, .92, 'metal', IRON); bx(x - .03, x + .03, .42, .95, .33, .38, 'metal', IRON)
        downpipe(-W + .06, .06, .5, 4.4)


@model('sh_arcade')
def arcade():
    """Two storeys of Spanish arcade: four arches over the pavement, iron balconies, a barrel tile roof."""
    w, d, h = 14, 13, 7.5; SIGN['sh_arcade'] = [0, 3.4, .06, 4.6]; f1 = 4.3
    arches(-7, 7, 4, 2.35, 1.1, f1 - .15, .5, .75, 'plaster', WHITE, tint=1, trim=0xf0e8d8, cap=0xeee6d6)
    with at(0, 0, -2.8): facade(-7, 7, 0, f1, [dict(x=-5.2, y=.45, w=2.5, h=2.35, k='shop', frame=0x3a2c24, transom=0), dict(x=-2.4, w=1.5, h=2.8, k='french', light=.5, frame=0x3a4c44), dict(x=1.4, y=.45, w=3.2, h=2.35, k='shop', frame=0x3a2c24, transom=0), dict(x=5.0, w=1.5, h=2.8, k='french', light=.5, frame=0x3a4c44)], 'plaster', 0xf6ead4, 0); azulejos(-7, 7, 0, .45, 0, [0xb8452e, 0xf0e6d0, 0x2f5f8a, 0xf0e6d0], holes=[(-3.2, -1.6), (4.2, 5.8)])
    if lv(): qd((-7, f1 - .15, -2.8), (7, f1 - .15, -2.8), (7, f1 - .15, 0), (-7, f1 - .15, 0), 'wood', 0x9a7450); qd((-7, .02, 0), (7, .02, 0), (7, .02, -2.8), (-7, .02, -2.8), 'stone', 0xb8664a)
    if lv() == 2: [bx(x - .07, x + .07, f1 - .36, f1 - .15, -2.8, -.5, 'wood', 0x5a3c28, 't') for x in np.arange(-6.6, 7, .94)]; [(rod((x, f1 - .15, -1.5), (x, f1 - .85, -1.5), .012, 'metal', IRON, 4), turn([(.05, f1 - 1.2), (.13, f1 - .9), (.02, f1 - .8)], 6, 'lamp', 0xffd090, x, -1.5)) for x in (-5.25, -1.75, 1.75, 5.25)]
    facade(-7, 7, f1 - .15, h, row(4, -7, 7, y=f1 + .12, w=1.25, h=2.35, k='french', frame=0x2f5a50, trim=0xf0e8d8, tw=.14, shutters=0x2f6f62, rows=4), 'plaster', WHITE, 1)
    slab(-7.06, 7.06, f1 - .28, f1 - .08, 0, .1, 'concrete', 0xf0e8d8, .02, 'k')
    with at(0, 0, 0): [balcony(x - 1.35, x + 1.35, f1 + .1, .85, 0xeee6d6, corbels=3) for x in (-5.25, -1.75, 1.75, 5.25)]
    shell(w, d, h, front=0, left=[dict(x=3.5, y=f1 + .9, w=1.1, h=1.4, k='sash', trim=0xf0e8d8), dict(x=-1.5, y=f1 + .9, w=1.1, h=1.4, k='sash', trim=0xf0e8d8), dict(x=-1, y=1.2, w=1.5, h=1.3, k='jal', bars=1)], right=[dict(x=-3.5, y=f1 + .9, w=1.1, h=1.4, k='sash', trim=0xf0e8d8), dict(x=1.5, y=f1 + .9, w=1.1, h=1.4, k='sash', trim=0xf0e8d8)])
    hip(-7, 7, -d, 0, h, 2.5, .75, 0xb8593a, fascia=0x6a4a34)
    if lv() == 2: [bx(x - .05, x + .05, h - .34, h - .18, -.05, .68, 'wood', 0x5a3c28, 't') for x in np.arange(-6.8, 7, .68)]; [bx(p - .03, p + .03, 3.62, 3.66, .05, .5, 'metal', IRON) for p in (-1.9, 1.9)]; downpipe(-6.75, .08, 0, h - .3)
    signbox(-2.3, 2.3, 3.44, 4.26, 0, .14, 'wood', 0x3a2418); SIGN['sh_arcade'] = [0, 3.44, .16, 4.4]


@model('sh_records')
def records():
    """Streamline: rounded eyebrows, portholes, speed lines and a neon fin."""
    w, d, h = 11, 12, 7.4; W = w / 2; SIGN['sh_records'] = [-1.1, 3.35, .16, 6.2]
    facade(-W, W, 0, h + .9, [dict(x=-2.9, y=.55, w=4.2, h=2.45, k='shop', frame=0xc9ccce, n=(3, 1), bays=(2, 1), transom=0), dict(x=.55, w=1.8, h=3.0, k='glassdoor', light=.5, frame=0xc9ccce), dict(x=4.35, y=1.2, w=1.5, h=1.6, k='shop', frame=0xc9ccce, n=(1, 1), transom=0)] + [dict(x=x, y=5.0, w=2.5, h=1.45, k='slide', n=(3, 2), frame=0xdadcdc, bays=(2, 1)) for x in (-3.6, -.6)], 'plaster', WHITE, 1)
    shell(w, d, h + .9, left=[dict(x=2.5, y=5, w=2, h=1.4, k='slide', hood=1), dict(x=-2, y=5, w=2, h=1.4, k='slide', hood=1)], right=[dict(x=-2, y=5, w=2, h=1.4, k='slide', hood=1)]); parapet(-W, W, -d, 0, h, .9, .22, 'plaster', WHITE, tint=1); rooftop(w, d, h)
    for y, z, t in ((3.12, 1.35, .17), (6.62, .62, .13), (4.72, .3, .1)): plan(curved(-W - .02, W + .02, z, min(.6, z * .7)), y, y + t, 'plaster', 0xf7f3ea); lv() == 2 and plan(curved(-W - .04, W + .04, z + .02, min(.6, z * .7)), y + t * .35, y + t * .62, 'paint', 0xd8574a, '', tint=0)
    lv() and [cb(x, 3.08, .8, .34, .04, .34, 'lamp', 0xffe2b0, 't') for x in (-4.4, -2.4, -.4, 1.6, 4)]
    if lv() == 2:
        for i in range(3): bx(-W, W, 7.25 + i * .22, 7.33 + i * .22, 0, .05, 'plaster', 0xf7f3ea, 'k')
        for y in (5.15, 5.7, 6.25):
            with at(4.6, y, 0): pipe([(math.cos(a) * .24, math.sin(a) * .24, .02) for a in np.linspace(0, TAU, 15)[:-1]], .045, 'chrome', 0xd8dadb, 5, closed=True); face('glass', 0x2a3a40, [(math.cos(a) * .24, math.sin(a) * .24, .012) for a in np.linspace(0, TAU, 15)[:-1]], [tuple(range(14))])
        for i in range(5): a = i * .52; cb(-4.4 + i * .75, .75, -.02, .62, .62, .012, 'paint', [0xd8453a, 0x2f8f9a, 0xe0b04a, 0x6a4a8a, 0xf0ece0][i])
    # the fin: a tall blade through the eyebrows, tubes down its edges
    bx(2.15, 2.75, 3.2, 10.2, 0, .95, 'plaster', 0x2f8f94, 'kb'); slab(2.05, 2.85, 10.2, 10.4, -.3, 1.05, 'plaster', 0xf7f3ea); bx(2.15, 2.75, h + .9, 10.2, -.3, 0, 'plaster', 0x2f8f94, 'fb')
    if lv():
        for s in (2.12, 2.72): bx(s, s + .06, 3.5, 10.0, .97, 1.02, 'neon', 0xff3f9a, 'k')
        [bx(x, x + .04, 3.7, 9.8, .3, .7, 'neon', 0x3fe0f0, '') for x in (2.75,)]
    if lv() == 2:
        for i, c in enumerate('DISCOS'): words(c, .74, 'neon', 0xffe9a8, 2.45, 9.3 - i * .98, .95, .07)
    signbox(-4.2, 2.0, 3.35, 4.51, 0, .14, 'metal', 0x24262c); azulejos(-W, W, 0, .55, 0, [0x1f2a34, 0x26333e], .36, [(-.35, 1.45)])


@model('sh_fruit')
def fruit():
    """The fruit market: three roll-up doors open to the street, crates of real fruit under a striped awning."""
    w, d, h = 12, 11, 4.4; SIGN['sh_fruit'] = [0, 3.55, .16, 7.0]; O = [(-4.0, 3.2), (0, 3.6), (4.0, 3.2)]
    facade(-6, 6, 0, h + .9, [dict(x=x, w=q, h=2.85, k='void') for x, q in O], 'plaster', WHITE, 1); shell(w, d, h + .9, right=[dict(x=0, y=2.2, w=2.2, h=1, k='jal', bars=1)]); parapet(-6, 6, -d, 0, h, .9, .22, 'plaster', WHITE, tint=1); rooftop(w, d, h)
    if lv() == 0: [qd((x - q / 2, 0, 0), (x + q / 2, 0, 0), (x + q / 2, 2.85, 0), (x - q / 2, 2.85, 0), 'room', 0x10181c, 'bay') for x, q in O]; bx(-6, 6, 2.5, 3.1, 0, 1.6, 'fabric', 0xd8503a, tint=1); bx(-5.4, 5.4, 0, .9, .2, 1.2, 'leaf', 0xd8902c); return
    # inside: one lit room with shelves of tins and a till
    qd((-6, 0, -5), (6, 0, -5), (6, 3, -5), (-6, 3, -5), 'plaster', 0xe8dcc0); qd((-6, .01, 0), (6, .01, 0), (6, .01, -5), (-6, .01, -5), 'stone', 0xb0a898); qd((-6, 3, -5), (6, 3, -5), (6, 3, 0), (-6, 3, 0), 'plaster', 0xe8e4da); qd((-6, 0, 0), (-6, 0, -5), (-6, 3, -5), (-6, 3, 0), 'plaster', 0xdfe8dc); qd((6, 0, -5), (6, 0, 0), (6, 3, 0), (6, 3, -5), 'plaster', 0xdfe8dc)
    [bx(x - .7, x + .7, 2.9, 2.96, -2.6, -2.45, 'lamp', 0xf4f2e4, 't') for x in (-4, 0, 4)]
    for x, q in O:
        a, b = x - q / 2, x + q / 2; reveal(a, 0, b, 2.85, .22, 'plaster', 0xf0ebe0, 'lrt', tint=1); louvres(a, b, 2.5, 2.85, -.16, 'metal', 0xb4b8b6, .1, .03); bx(a, b, 2.44, 2.52, -.2, -.1, 'metal', 0x8a8e8c); [bx(p, p + .07, 0, 2.5, -.2, -.08, 'metal', 0x7a7e7c, 'k') for p in (a, b - .07)]
    if lv() == 2:
        for i in range(5):
            bx(-5.6, 5.6, .5 + i * .45, .53 + i * .45, -4.95, -4.6, 'wood', 0xa07a50, 'k')
            for j in range(26): cyl(-5.4 + j * .43, -4.72, .53 + i * .45, .78 + i * .45, .09, 6, 'paint', [0xd8453a, 0xe0a83a, 0x3f8f5a, 0xf0e8d8, 0x2f6fa8][int(hashy(i, j) * 5)])
    # tilted trays out on the pavement, two tiers
    K = ['orange', 'mango', 'lime', 'tomato', 'papaya', 'avocado', 'apple', 'onion', 'plantain', 'pineapple', 'coconut', 'melon']
    for i in range(10):
        x = -5.0 + i * 1.11; bx(x - .5, x + .5, 0, .5, .5, 1.2, 'wood', 0x7a5a3a, 'bk'); bx(x - .5, x + .5, 0, .82, -.08, .5, 'wood', 0x86643f, 'b')
        crate(x, .52, .88, .98, .66, .17, FRUIT[K[i % 12]], .2, col=0xb88c58, seed=i); crate(x, .86, .22, .98, .6, .17, FRUIT[K[(i * 5 + 4) % 12]], .24, col=0xa87c4a, seed=i + 9)
        if lv() == 2 and i % 2: bx(x - .16, x + .16, 1.12, 1.34, .26, .275, 'paint', 0xf7e9b0, '')
    awning(-6, 6, 3.3, 1.75, .72, 0xf6f1e4, 0xffffff, .42)
    if lv() == 2:
        for x in (-4.6, -1.9, 1.2, 3.9):  # hands of plantains on hooks
            rod((x, 2.62, 1.0), (x, 2.2, 1.0), .008, 'metal', IRON, 3); [pipe([(x, 2.25 - k * .1, 1.0), (x + math.cos(a) * .13, 2.13 - k * .1, 1.0 + math.sin(a) * .13), (x + math.cos(a) * .12, 1.98 - k * .1, 1.0 + math.sin(a) * .12)], .024, 'leaf', shade(0xd8b83a if x < 0 else 0x86a03a, .9 + .2 * hashy(a, x)), 4, cap=True) for k in range(3) for a in np.arange(0, TAU, .9)]
        cb(5.4, 0, .75, .62, 1.0, .5, 'paint', 0xf2efe8); bx(5.12, 5.68, .35, .8, 1.0, 1.01, 'paint', 0xd8453a, 'k')
    signbox(-3.5, 3.5, 3.55, 4.86, 0, .14, 'wood', 0x2c4a34)


@model('sh_bakery')
def bakery():
    """The bakery: a stepped parapet, a bow of cakes in the window, a cloth awning and a hanging sign."""
    w, d, h = 10, 12, 4.5; SIGN['sh_bakery'] = [0, 3.5, .16, 5.8]
    facade(-5, 5, 0, h, [dict(x=-2.6, y=.75, w=3.5, h=2.1, k='shop', frame=0x7a4a30, n=(3, 1), bays=(2, 1), transom=.45), dict(x=.55, w=1.5, h=2.85, k='french', light=.55, frame=0x7a4a30, rows=2), dict(x=3.15, y=.75, w=2.3, h=2.1, k='shop', frame=0x7a4a30, n=(2, 1), transom=.45)], 'plaster', WHITE, 1); shell(w, d, h + .6)
    S = [(5, .6), (3.4, .6), (3.4, 1.15), (1.9, 1.15), (1.9, 1.75), (-1.9, 1.75), (-1.9, 1.15), (-3.4, 1.15), (-3.4, .6), (-5, .6)]; poly([(-5, h), (5, h)] + [(x, h + y) for x, y in S], -.28, 0, 'plaster', WHITE, back=True, tint=1)
    for a, b, y in ((-5, -3.4, .6), (-3.4, -1.9, 1.15), (-1.9, 1.9, 1.75), (1.9, 3.4, 1.15), (3.4, 5, .6)): slab(a - .06, b + .06, h + y, h + y + .12, -.36, .1, 'concrete', 0xf4ecdc, .02)
    parapet(-5, 5, -d, -.28, h, .6, .22, 'plaster', WHITE, tint=1); rooftop(w, d, h); slab(-5, 5, h - .12, h + .06, 0, .16, 'concrete', 0xf4ecdc, .03, 'k')
    if lv() == 2:
        with at(0, h + 1.02, 0): [bx(-1.3 + abs(i) * .18, 1.3 - abs(i) * .18, i * .11 - .03, i * .11 + .03, 0, .035, 'plaster', 0xe8b86a, 'k') for i in range(-3, 4)]
    bx(-5, 5, 0, .75, 0, .05, 'brick', 0xa8604a, 'k') if lv() < 2 else [bx(a, b, 0, .75, 0, .05, 'brick', 0xa8604a, 'k') for a, b in gaps(-5, 5, [(-.2, 1.3)])]
    lv() and [slab(a, b, .73, .82, 0, .16, 'stone', 0xe8dcc8, .02, 'k') for a, b in gaps(-5, 5, [(-.2, 1.3)])]
    if lv() == 2:  # cakes on stands just behind the glass, bread in baskets
        for i, (x, c) in enumerate(((-3.9, 0xf6c8d0), (-3.1, 0xf4ead4), (-2.3, 0x8a4a2a), (-1.4, 0xf7e6a8), (2.4, 0xc8803a), (3.2, 0xf6f0e4), (3.9, 0xe8a0b0))): cyl(x, -.02, .76, .92, .03, 6, 'chrome', 0xe0e2e2); cyl(x, -.02, .92, .94, .2, 12, 'chrome', 0xe8eaea); cyl(x, -.02, .94, 1.12, .155, 12, 'paint', c); i % 2 == 0 and (cyl(x, -.02, 1.12, 1.25, .11, 12, 'paint', shade(c, .95)), ball(x, 1.28, -.02, .03, 'paint', 0xc8262e, 6, 4))
    awning(-4.8, -.35, 3.35, 1.3, .65, 0xf8f2e4, 0xffffff, .37); awning(1.5, 4.8, 3.35, 1.3, .65, 0xf8f2e4, 0xffffff, .37); signbox(-2.9, 2.9, 3.5, 4.58, 0, .14, 'wood', 0x5a3320)
    if lv():  # the pretzel sign on its bracket
        rod((-4.75, 4.1, .05), (-4.75, 4.1, 1.15), .02, 'metal', IRON, 4)
        with at(-4.75, 3.62, .7, PI / 2): pipe([(math.sin(a) * .3 * (1 + .3 * math.cos(2 * a)), math.sin(2 * a) * .16 + math.cos(a) * .12, 0) for a in np.linspace(0, TAU, 19 if lv() == 2 else 9)[:-1]], .05, 'wood', 0xb8743a, 5, closed=True)
        pot(1.75, .4, 0, .26, .5, 0xf0e8d8, bloom=0xe8c03a); pot(-.6, .4, 0, .26, .5, 0xf0e8d8, bloom=0xe8c03a)


@model('sh_hotel')
def hotel():
    """Three floors with full-length iron galleries, shuttered doors and the name in lights on the roof."""
    w, d, h = 15, 13, 11.2; W = w / 2; SIGN['sh_hotel'] = [0, 3.36, .14, 5.0]; T = 0xf2ebdc; sc = 0x2f6f86
    facade(-W, W, 0, 4, [dict(x=x, w=1.7, h=2.95, k='french', light=.6, frame=0x4a3424, trim=T, rows=3, key=1) for x in (-6, -3.6, 3.6, 6)] + [dict(x=0, w=2.6, h=3.0, k='glassdoor', light=.6, frame=0xb89a5a, trim=T, leaves=2)], 'plaster', WHITE, 1)
    for f in (4, 7.4): facade(-W, W, f, f + (3.4 if f < 7 else 3.8), [dict(x=x, y=f + .12, w=1.15, h=2.4, k='french' if i % 3 else 'shut', frame=0xf0ece0, trim=T, shutters=0x2f6f86 if i % 3 else None, sc=sc, rows=4, tw=.1) for i, x in enumerate(np.linspace(-6, 6, 5))], 'plaster', WHITE, 1)
    shell(w, d, h, left=[dict(x=x, y=y, w=1.1, h=1.5, k='sash', trim=T, bars=y < 3) for x in (-3, 2) for y in (1.3, 5, 8.4)], right=[dict(x=x, y=y, w=1.1, h=1.5, k='sash', trim=T, bars=y < 3) for x in (-3, 2) for y in (1.3, 5, 8.4)]); parapet(-W, W, -d, 0, h - .8, .8, .25, 'plaster', WHITE, tint=1); rooftop(w, d, h - .8)
    balcony(-W + .1, W - .1, 4.05, 1.35, T, corbels=8, scroll=True); balcony(-W + .9, W - .9, 7.45, 1.0, T, corbels=7)
    slab(-W - .3, W + .3, h - .2, h + .06, -.3, .5, 'concrete', T, .05); slab(-W - .12, W + .12, h - .44, h - .2, 0, .26, 'concrete', T, .04, 'k'); lv() == 2 and [bx(x - .09, x + .09, h - .38, h - .2, .2, .42, 'concrete', shade(T, .96), 'kt') for x in np.arange(-W, W + .1, .42)]
    slab(-W, W, 0, .7, 0, .07, 'stone', 0xb8a890, .02, 'k'); [bx(x - 1.0, x + 1.0, 0, .7, .068, .075, 'plaster', T, 'k') for x in ()]
    if lv() == 2: [slab(x - .22, x + .22, 0, 3.75, 0, .13, 'plaster', T, .02, 'k') for x in (-7.25, -1.95, 1.95, 7.25)]; [lantern(x, 2.55, .13, s=1.25) for x in (-1.95, 1.95, -7.25, 7.25)]; [pot(x, .55, 0, .3, .55, 0x2f5f6a, tall=.9, bloom=0xe8507a) for x in (-1.75, 1.75)]; [greens(x, 4.18, 1.2, 1.8, .22, 0xe03a6a) for x in (-5, 1.2, 5.4)]
    SIGN['sh_hotel'] = None
    # the name on a frame on the roof
    if lv():
        for x in np.arange(-3.6, 3.7, 1.8): rod((x, h, -1.6), (x, h + 2.4, -1.6), .04, 'metal', 0x4a4e54, 4); rod((x, h + 1.9, -1.6), (x, h, -3.0), .03, 'metal', 0x4a4e54, 4)
        for y in (.55, 2.2): bx(-3.8, 3.8, h + y, h + y + .06, -1.64, -1.58, 'metal', 0x4a4e54)
        words('PALMAR', 1.75, 'neon', 0xff5a78, 0, h + 1.4, -1.55, .12, space=1.08)
    words('HOTEL', .5, 'sign', 0xffe2a0, 0, 3.52, .06, .08)


@model('sh_laundry')
def laundry():
    """Mid-century: a folded roof on slanting posts, a stone fin and a wall of glass."""
    w, d, h = 12, 11, 3.9; SIGN['sh_laundry'] = [2.0, 4.25, 1.9, 5.2]
    facade(-6, 6, 0, h, [dict(x=1.7, y=.35, w=6.6, h=2.75, k='shop', frame=0xd0d2d0, n=(5, 1), bays=(4, 1), transom=.6), dict(x=-2.75, w=1.9, h=3.1, k='glassdoor', light=.6, frame=0xd0d2d0)], 'plaster', WHITE, 1); shell(w, d, h, right=[dict(x=0, y=2.2, w=4, h=.8, k='slide', n=(4, 1))]); parapet(-6, 6, -d, 0, h - .3, .3, .2, 'plaster', WHITE, tint=1); rooftop(w, d, h - .3)
    # stacked stone fin
    if lv() == 2:
        for j in range(17):
            z0, n = -.8, 4
            for i in range(n): a = -5.75 + i * .4 + .1 * (j % 2); bx(a, a + .39, j * .29, j * .29 + .275, z0, .55 + .05 * hashy(i, j) + (.05 if i == 0 else 0), 'stone', shade([0xb8a68c, 0xa8957c, 0xc8b89c, 0x98887a][int(hashy(i, j, 4) * 4)], .9 + .2 * hashy(j, i)), 'kb')
    else: bx(-5.75, -4.1, 0, 4.93, -.8, .58, 'stone', 0xb0a088, 'b')
    # the folded plate canopy
    Z = [(-6.1, 3.45), (-3.05, 4.15), (0, 3.45), (3.05, 4.15), (6.1, 3.45)]
    for (a, p), (b, q) in zip(Z, Z[1:]):
        qd((a, p + .16, 2.4), (b, q + .16, 2.4), (b, q + .16, -1.5), (a, p + .16, -1.5), 'paint', 0xf4f1e8); lv() and qd((a, p, -1.5), (b, q, -1.5), (b, q, 2.4), (a, p, 2.4), 'paint', 0xf0e6d0); qd((a, p, 2.4), (b, q, 2.4), (b, q + .16, 2.4), (a, p + .16, 2.4), 'paint', 0x2f9a96)
        lv() and bx((a + b) / 2 - .5, (a + b) / 2 + .5, (p + q) / 2 - .05, (p + q) / 2 - .01, .9, 1.1, 'lamp', 0xfff0d0, 't')
    if lv(): [(rod((x - .35, 0, 2.05), (x, 3.5, 2.2), .05, 'metal', 0xd8574a, 8 if lv() == 2 else 4), rod((x + .35, 0, 2.05), (x, 3.5, 2.2), .05, 'metal', 0xd8574a, 8 if lv() == 2 else 4)) for x in (0, 5.85)]
    if lv() == 2:  # washers behind the glass, a bench, a trolley
        for i in range(7): x = -1.2 + i * .9; cb(x, .36, -.62, .8, 1.05, .5, 'paint', 0xeef0ee); pipe([(x + math.cos(a) * .24, .9 + math.sin(a) * .24, -.36) for a in np.linspace(0, TAU, 13)[:-1]], .035, 'chrome', 0xd8dadb, 4, closed=True); face('glass', 0x2f3f46, [(x + math.cos(a) * .23, .9 + math.sin(a) * .23, -.362) for a in np.linspace(0, TAU, 13)[:-1]], [tuple(range(12))])
        [cb(x, .42, .55, .5, .06, .45, 'paint', 0xf0a83a) for x in (2.2, 2.75, 3.3, 3.85)]; [cb(x, .48, .36, .5, .42, .05, 'paint', 0xf0a83a) for x in (2.2, 2.75, 3.3, 3.85)]; bx(1.95, 4.1, .34, .42, .5, .6, 'metal', STEEL); [bx(x - .03, x + .03, 0, .36, .3, .75, 'metal', STEEL) for x in (2.2, 3.85)]
    # letters box standing on the canopy
    lv() and [rod((x, 3.7, 1.7), (x, 4.3, 1.7), .035, 'metal', STEEL, 4) for x in (0, 4)]; signbox(-.6, 4.6, 4.25, 5.22, 1.7, .2, 'metal', 0xf0ece0); SIGN['sh_laundry'] = [2.0, 4.25, 1.92, 5.2]


@model('sh_barber')
def barber():
    """A small barber with black glass tiles, a round metal canopy and the striped pole."""
    w, d, h = 8, 10, 4.2; SIGN['sh_barber'] = [0, 3.42, .2, 5.4]
    facade(-4, 4, 0, h + .9, [dict(x=-1.75, y=.85, w=3.3, h=2.0, k='shop', frame=0xc9ccce, n=(2, 1), transom=0), dict(x=1.35, w=1.05, h=2.85, k='glassdoor', leaves=1, light=.5, frame=0xc9ccce), dict(x=3.05, y=1.3, w=1.1, h=1.2, k='slide', n=(1, 1), frame=0xc9ccce)], 'plaster', WHITE, 1); shell(w, d, h + .9); parapet(-4, 4, -d, 0, h, .9, .2, 'plaster', WHITE, tint=1); rooftop(w, d, h)
    azulejos(-4, 4, 0, .85, 0, [0x1c1e24, 0x23262e], .425, [(.8, 1.9)]); slab(-4, 4, .85, .92, 0, .06, 'chrome', 0xd0d2d4, .01, 'k') if lv() < 2 else [slab(a, b, .85, .92, 0, .06, 'chrome', 0xd0d2d4, .01, 'k') for a, b in gaps(-4, 4, [(.8, 1.9)])]
    plan(curved(-4.02, 4.02, 1.25, .9), 3.02, 3.22, 'metal', 0xd8d4c8); lv() and [bx(-4.02 + .9 * 0, 4.02, y, y + .03, 1.25, 1.27, 'neon', c, 'k') for y, c in ((3.06, 0xff4a5a), (3.15, 0x58b8ff))]; lv() and [cb(x, 2.98, .65, .3, .04, .3, 'lamp', 0xfff0d8, 't') for x in (-2.8, -.8, 1.4, 3)]
    curve = [(-4, h + .9), (4, h + .9)] + [(math.cos(a) * 4, h + .9 + math.sin(a) * 1.0) for a in np.linspace(.1, PI - .1, 10)]; poly(curve, -.25, 0, 'plaster', WHITE, back=True, tint=1); lv() == 2 and pipe([(x, y, -.1) for x, y in curve[2:]], .09, 'plaster', 0xf6f0e4, 5)
    if lv():  # the pole
        x, z = 2.25, .25; cyl(x, z, 1.35, 1.5, .13, 10, 'chrome', 0xd8dadb, .1, 'tb'); cyl(x, z, 2.35, 2.5, .1, 10, 'chrome', 0xd8dadb, .13, 'tb'); ball(x, 2.62, z, .13, 'lamp', 0xfff4e0, 8, 5); n = 12
        rows = 14 if lv() == 2 else 4; V = [(x + math.cos(i / n * TAU + j * .42) * .1, 1.5 + .85 * j / rows, z - math.sin(i / n * TAU + j * .42) * .1) for j in range(rows + 1) for i in range(n)]
        for c, m in ((0xf4f2ea, 0), (0xc8262e, 1), (0xf4f2ea, 2), (0x2a4a9a, 3)): face('sign', c, V, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(rows) for i in range(n) if i * 4 // n == m], smooth=80)
        rod((x, 1.9, 0), (x, 1.9, .15), .03, 'chrome', 0xd8dadb, 5)
    signbox(-2.7, 2.7, 3.42, 4.43, 0, .18, 'metal', 0x20242e)
    if lv() == 2: cb(-3.1, 0, .5, .5, .45, .5, 'wood', 0x7a4a2c); [bx(-3.7 + i * .02, -2.2, .45 + i * .001, .46, .3, .7, 'fabric', 0x7a2f2a, 'b') for i in (0,)]; words('CORTES', .26, 'paint', 0xf0d080, -1.75, 2.5, -.13, .004); downpipe(3.85, .07, 0, 4.2)


@model('sh_botanica')
def botanica():
    """Narrow and tall: a bay window over the shop, painted joinery, pots everywhere."""
    w, d, h = 9, 12, 7.9; W = w / 2; T = 0xf4e9cf; j = 0x5a3a78; SIGN['sh_botanica'] = [0, 3.3, .2, 6.0]
    facade(-W, W, 0, h, [dict(x=-2.5, y=.7, w=2.7, h=2.2, k='shop', frame=j, fk='wood', transom=.5), dict(x=.1, w=1.3, h=2.8, k='double', light=.6, dc=0x4a2f6a, frame=j, dk='paint'), dict(x=2.6, y=.7, w=2.5, h=2.2, k='shop', frame=j, transom=.5)] + [dict(x=s * 3.1, y=4.9, w=1.1, h=1.75, k='sash', trim=T, shutters=j, box=0x5a3a78, bars=0, key=1) for s in (-1, 1)], 'plaster', WHITE, 1)
    shell(w, d, h, left=[dict(x=1, y=5, w=1.1, h=1.5, trim=T), dict(x=-3, y=5, w=1.1, h=1.5, trim=T)], right=[dict(x=1, y=5, w=1.1, h=1.5, trim=T), dict(x=-3, y=5, w=1.1, h=1.5, trim=T)]); parapet(-W, W, -d, 0, h - .7, .7, .22, 'plaster', WHITE, tint=1); rooftop(w, d, h - .7)
    # the bay: three sides of windows under its own little roof
    B = [(-1.55, 0), (-1.0, .85), (1.0, .85), (1.55, 0)]; plan(B, 4.55, 4.75, 'concrete', T); plan([(x * .8, z * .7) for x, z in B], 4.25, 4.55, 'concrete', T, 'b'); plan(B, 7.05, 7.2, 'concrete', T)
    for (a, b), (c, e) in zip(B, B[1:]):
        L = math.hypot(c - a, e - b)
        with at((a + c) / 2, 0, (b + e) / 2, math.atan2(-(e - b), c - a)): facade(-L / 2, L / 2, 4.75, 7.05, [dict(x=0, y=5.35, w=L - .3, h=1.45, k='case' if L > 1.5 else 'sash', frame=j, sill=False)], 'wood', T, 0, .2)
    P, Q = [(x * 1.12, 7.2, z * 1.12 + .02) for x, z in B], (0, 8.05, 0); [tiles(a, b, Q, Q, 0xa85238) for a, b in zip(P, P[1:])]
    slab(-W, W, h - .12, h + .1, -.24, .3, 'concrete', T, .04); slab(-W, W, 3.95, 4.12, 0, .18, 'concrete', T, .03, 'k'); [slab(x - .18, x + .18, 0, 3.95, 0, .12, 'wood', j, .02, 'k') for x in (-W + .2, -.85, 1.05, W - .2)]; slab(-W, W, 3.08, 3.22, 0, .22, 'wood', j, .02, 'k'); bx(-W, W, 0, .7, 0, .05, 'stone', 0x4a4658, 'k') if lv() < 2 else [bx(a, b, 0, .7, 0, .05, 'stone', 0x4a4658, 'k') for a, b in gaps(-W, W, [(-.55, .75)])]
    signbox(-2.9, 2.9, 3.28, 3.9, 0, .14, 'wood', 0x3a2450); SIGN['sh_botanica'] = [0, 3.28, .16, 3.3]
    if lv() == 2:
        for i, c in enumerate((0xd8453a, 0xf0c85a, 0xf4f0e6, 0x3f8f6a, 0x2f5fa8, 0xe88ab0, 0xf4f0e6)): cyl(-3.6 + i * .37, -.04, .72, 1.02 + .1 * (i % 2), .05, 8, 'paint', c); ball(-3.6 + i * .37, 1.07 + .1 * (i % 2), -.04, .022, 'lamp', 0xffc060, 5, 3, (1, 1.6, 1))
        [pot(x, .42, 0, .2 + .05 * (i % 2), .38, [0xb0603c, 0x2f6f86, 0xd8a83a][i % 3], bloom=[0xe03a5a, None, 0xf0b83a][i % 3]) for i, x in enumerate((-1.25, 1.5, 2.1, 3.7, -4.0))]; lantern(-.85, 2.55, .12, s=1.1); lantern(1.05, 2.55, .12, s=1.1); downpipe(W - .06, .1, 0, h - .3)


@model('sh_bodega')
def bodega():
    """The corner shop: roller shutter, ice chest, bottles, a cut-off corner door and hand-painted panels."""
    w, d, h = 13, 12, 4.3; W = 6.5; SIGN['sh_bodega'] = [-1.4, 3.42, .16, 7.6]; c = 2.0
    facade(-W, W - c, 0, h + 1.0, [dict(x=-4.6, w=2.6, h=2.7, k='roll', dc=0x4f8a86), dict(x=-1.3, y=.9, w=2.8, h=1.9, k='shop', frame=0x9a9ea0, bars=1, transom=0), dict(x=2.3, y=.9, w=2.8, h=1.9, k='shop', frame=0x9a9ea0, bars=1, transom=0)], 'plaster', WHITE, 1)
    with at(W - c / 2, 0, -c / 2, PI / 4): L = c * math.sqrt(2); facade(-L / 2, L / 2, 0, h + 1.0, [dict(x=0, w=1.6, h=2.8, k='glassdoor', light=.55, frame=0x9a9ea0)], 'plaster', WHITE, 1); step(-1.0, 1.0, 0, .5, .15); lv() and words('ABIERTO', .3, 'neon', 0xff5a4a, 0, 2.5, -.1, .02); signbox(-1.15, 1.15, 3.1, 3.9, 0, .16, 'metal', 0xc8302c); words('BODEGA', .46, 'sign', 0xfff0c8, 0, 3.5, .16, .05)
    with side('l', w, d): facade(-d / 2, d / 2, 0, h + 1.0, [dict(x=-1, y=2.4, w=2, h=.8, k='jal', bars=1)], 'plaster', WHITE, 1, .5)
    with side('r', w, d): facade(-d / 2 + c, d / 2, 0, h + 1.0, [dict(x=-1.6, y=.9, w=3, h=1.9, k='shop', frame=0x9a9ea0, bars=1, transom=0), dict(x=3, y=2.2, w=1.6, h=.9, k='jal', bars=1)], 'plaster', WHITE, 1, .5)
    with side('k', w, d): lv() and grid_wall(-W, W, 0, h + 1, [], 'plaster', WHITE, tint=1)
    parapet(-W, W, -d, 0, h, 1.0, .2, 'plaster', WHITE, tint=1) if lv() == 0 else (qd((-W, h, 0), (W - c, h, 0), (W - c, h, -d), (-W, h, -d), 'concrete', 0xa7a49c), qd((W - c, h, 0), (W, h, -c), (W, h, -d), (W - c, h, -d), 'concrete', 0xa7a49c))
    if lv():
        R = [(-W, -d), (-W, 0), (W - c, 0), (W, -c), (W, -d)]
        for p, q in zip(R, R[1:] + R[:1]): u = np.subtract(q, p) / np.linalg.norm(np.subtract(q, p)); L = np.linalg.norm(np.subtract(q, p)); _coping(p, q, h + 1.0, .24)
    rooftop(w, d, h); bx(-W, W - c, 0, .55, 0, .04, 'paint', 0xc8402c, 'k') if lv() < 2 else [bx(a, b, 0, .55, 0, .04, 'paint', 0xc8402c, 'k') for a, b in gaps(-W, W - c, [(-5.9, -3.3)])]
    plan([(-W, 0), (-W, .95), (W - c + .1, .95), (W + .95, -c + .1), (W + .95, -4.6), (W, -4.6), (W, -c), (W - c, 0)], 2.98, 3.14, 'metal', 0xe8e2d4); lv() and [cb(x, 2.94, .5, .9, .05, .12, 'lamp', 0xf4f8ff, 't') for x in (-4.6, -1.3, 2.3)]
    signbox(-5.2, 2.4, 3.42, 4.85, 0, .14, 'metal', 0x24303a)
    if lv():
        slab(.45, 2.1, .08, .98, .12, .82, 'metal', 0xeef2f4, .03); slab(.42, 2.13, .98, 1.06, .1, .84, 'metal', 0x8ab0c8, .02); words('HIELO', .34, 'paint', 0x2f6fb8, 1.27, .55, .82, .01)
        for i in range(3): bx(3.0 + i * .02, 4.1, .12 + i * .5, .15 + i * .5, .15, .6, 'metal', STEEL, 'k')
    if lv() == 2:
        for i in range(12): cyl(3.12 + (i % 4) * .28, .38, .15 + (i // 4) * .5, .5 + (i // 4) * .5, .1, 7, 'glass' if i % 3 == 0 else 'paint', [0x5a9ac8, 0xd8dcd8, 0x3f7a9a][i % 3], .06)
        cb(-2.95, 1.05, .12, .42, .7, .24, 'metal', 0x3a4650); cb(-2.95, 1.35, .25, .2, .26, .05, 'metal', 0x14161a); pipe([(-2.8, 1.6, .26), (-2.72, 1.2, .34), (-2.84, 1.12, .28)], .012, 'metal', 0x9a9ea2, 4)
        with at(W, 0, -d + 1.2, PI / 2): [bx(-.4, .4, .9 + i * .5, 1.3 + i * .5, 0, .02, 'paint', [0xf0c83a, 0x2f8f5a, 0xf4f0e6][i], 'k') for i in range(3)]


def _coping(p, q, y, t):
    p, q = np.array(p), np.array(q); u = (q - p) / np.linalg.norm(q - p); n = np.array([-u[1], u[0]]) ; a, b = p - u * .06, q + u * .06
    n = np.array([u[1], -u[0]])
    P = [a - n * .06, b - n * .06, b + n * t, a + n * t]; plan([tuple(v) for v in P], y, y + .08, 'concrete', WHITE); P = [p, q, q + n * t, p + n * t]; plan([tuple(v) for v in P], y - 1.0, y, 'plaster', WHITE, '', tint=1)


@model('sh_dance')
def dance():
    """The dance school upstairs, a flower shop below: tall arched windows, a loggia, bougainvillea colours."""
    w, d, h = 12, 12, 8.4; T = 0xf6ecd8; SIGN['sh_dance'] = [0, 3.45, .16, 5.6]
    facade(-6, 6, 0, 4.4, [dict(x=-3.8, y=.45, w=3.2, h=2.5, k='shop', frame=0x2f4a44, bays=(2, 1), transom=.5), dict(x=0, w=1.7, h=2.95, k='french', light=.5, frame=0x2f4a44, rows=2), dict(x=3.8, y=.45, w=3.2, h=2.5, k='shop', frame=0x2f4a44, bays=(2, 1), transom=.5)], 'plaster', WHITE, 1)
    arches(-6, 6, 5, 6.55, .75, h, .3, .85, 'plaster', WHITE, y0=4.4, tint=1, trim=T, cap=T if lv() == 2 else None)
    with at(0, 0, -1.5): grid_wall(-6, 6, 4.4, h, [(x - .75, 4.6, x + .75, 7.2) for x in (-4.8, -2.4, 0, 2.4, 4.8)], 'plaster', T); [opening(dict(x=x, y=4.6, w=1.5, h=2.6, k='french', frame=0x7a4a30, rows=3, light=.5), ('plaster', T, 0)) for x in (-4.8, -2.4, 0, 2.4, 4.8)]
    qd((-6, 4.41, 0), (6, 4.41, 0), (6, 4.41, -1.5), (-6, 4.41, -1.5), 'stone', 0xb8664a); lv() and qd((-6, h - .1, -1.5), (6, h - .1, -1.5), (6, h - .1, -.3), (-6, h - .1, -.3), 'wood', 0x9a7450); lv() and [railing((x - .78, 4.42, -.15), (x + .78, 4.42, -.15), 1.0, scroll=True) for x in (-4.8, -2.4, 0, 2.4, 4.8)]
    shell(w, d, h, left=[dict(x=0, y=5.2, w=1.2, h=1.7, trim=T), dict(x=-3.5, y=5.2, w=1.2, h=1.7, trim=T), dict(x=0, y=1.2, w=1.5, h=1.3, k='jal', bars=1)], right=[dict(x=0, y=5.2, w=1.2, h=1.7, trim=T), dict(x=3, y=5.2, w=1.2, h=1.7, trim=T)])
    slab(-6.05, 6.05, 4.28, 4.46, 0, .22, 'concrete', T, .03, 'k')
    tiles((-6.3, h - .05, .55), (6.3, h - .05, .55), (6.3, h + .75, -1.4), (-6.3, h + .75, -1.4), 0xb05a3c); lv() and (qd((-6.3, h - .15, -.3), (6.3, h - .15, -.3), (6.3, h - .15, .55), (-6.3, h - .15, .55), 'wood', 0x7a5638), bx(-6.3, 6.3, h - .17, h - .04, .48, .56, 'wood', 0x6a4630), qd((6.3, h + .75, -1.4), (-6.3, h + .75, -1.4), (-6.3, h - .1, -1.4), (6.3, h - .1, -1.4), 'plaster', WHITE, tint=1), [face('plaster', WHITE, (P if s > 0 else P[::-1]), [(0, 1, 2)], tint=1) for s in (1, -1) for P in [[(s * 6.0, h - .1, .5), (s * 6.0, h - .1, -1.4), (s * 6.0, h + .75, -1.4)]]])
    parapet(-6, 6, -d, -1.4, h - .5, .5, .22, 'plaster', WHITE, tint=1); rooftop(w, d - 1, h - .5); bx(-6, 6, 0, .45, 0, .05, 'stone', 0x9a8c78, 'k') if lv() < 2 else [bx(a, b, 0, .45, 0, .05, 'stone', 0x9a8c78, 'k') for a, b in gaps(-6, 6, [(-.85, .85)])]
    awning(-5.6, -2.0, 3.35, 1.2, .55, 0xf6f1e4, 0xffffff, .36); awning(2.0, 5.6, 3.35, 1.2, .55, 0xf6f1e4, 0xffffff, .36); signbox(-2.8, 2.8, 3.42, 4.24, 0, .14, 'wood', 0x2a3a34); SIGN['sh_dance'] = [0, 3.42, .16, 4.4]
    if lv() == 2:  # buckets of flowers on steps
        for i in range(14):
            x = (-5.4 if i < 7 else 1.95) + (i % 7) * .56; k = i % 2; cyl(x, .35 + k * .4, .3 - k * .3, .62 - k * .3, .12, 8, 'metal', 0xa8aeb0, .16, cap=''); greens(x, .66 - k * .3, .35 + k * .4, .34, .3, [0xe03a5a, 0xf0b83a, 0xf4f0ea, 0xe880b0, 0xd8562c, 0x8a5ab8][i % 6], 16)
        for a, b in ((-5.7, -1.95), (1.65, 5.6)): bx(a, b, 0, .29, .12, .55, 'wood', 0x7a5a3a, 'b')


@model('cinema', reach=1.6)
def cinema():
    """The old picture house: a stepped tower with fins, a wedge of a marquee over the pavement, bulbs and neon."""
    W, d, h = 10, 24, 9.2; cream, teal, pink = 0xf6ead2, 0x2a8f8c, 0xffffff
    facade(-W, W, 0, h, [dict(x=x, w=1.9, h=2.7, k='glassdoor', light=.5, frame=0xc8a24a) for x in (-4.3, -2.3, 2.3, 4.3)] + [dict(x=s * 7.6, y=6.2, w=2.6, h=1.3, k='slide', n=(3, 1), frame=0xdadcdc) for s in (-1, 1)], 'plaster', 0xf2b8b0, 0)
    with side('l', 20, d): facade(-d / 2, d / 2, 0, h, [dict(x=9, w=1.6, h=2.2, k='double', dc=0x5a3a34)], 'plaster', 0xeeb0a8, 0, .6)
    with side('r', 20, d): facade(-d / 2, d / 2, 0, h, [dict(x=-9, w=1.6, h=2.2, k='double', dc=0x5a3a34)], 'plaster', 0xeeb0a8, 0, .6)
    with side('k', 20, d): lv() and grid_wall(-W, W, 0, h, [], 'plaster', 0xeeb0a8)
    parapet(-W, W, -d, 0, h - .5, .5, .3, 'plaster', 0xeeb0a8, cream); ac(-5, h - .5, -14, 2.4, 1.5, 2); ac(4, h - .5, -17, 2.4, 1.5, 2)
    for s in (-1, 1):  # shoulders and bands
        slab(s * 3.4, s * W, h, h + .7, -.5, .18, 'plaster', cream, .04); slab(s * 3.4, s * 7.4, h + .7, h + 1.3, -.5, .22, 'plaster', cream, .04); slab(s * 3.4, s * W, 5.75, 5.95, 0, .3, 'plaster', cream, .03, 'k'); slab(s * 5.9, s * 9.4, 7.7, 7.86, 0, .5, 'plaster', cream, .03, 'k')
        lv() and [bx(s * 6, s * 9.8, y, y + .05, .02, .07, 'neon', 0x3fd8e8, 'k') for y in (8.2, 8.5, 8.8)]
        for i in range(3): x = s * (2.35 + i * .55); H = 13.2 - i * 1.3; slab(x - .11, x + .11, 5.7, H, 0, 1.15 - i * .2, 'plaster', teal, .02, 'k'); lv() and bx(x - .035, x + .035, 6.1, H - .3, 1.17 - i * .2, 1.22 - i * .2, 'neon', [0xff4a9a, 0x3fd8e8, 0xff4a9a][i], 'k')
    bx(-2.0, 2.0, 5.6, 14.2, -1.4, .6, 'plaster', cream, 'b'); slab(-2.2, 2.2, 14.2, 14.5, -1.6, .8, 'plaster', cream, .05); slab(-1.45, 1.45, 14.5, 15.5, -1.2, .4, 'plaster', teal, .05); slab(-.9, .9, 15.5, 16.3, -.9, .15, 'plaster', cream, .05); lv() and rod((0, 16.3, -.4), (0, 18.4, -.4), .05, 'metal', 0xc8a24a, 6, .015)
    if lv(): [bx(-1.2 + i * .1, 1.2 - i * .1, 14.62 + i * .24, 14.68 + i * .24, .4, .45, 'neon', [0xff4a9a, 0xffd23a][i % 2], 'k') for i in range(4)]
    for i, c in enumerate('CARIBE'): words(c, 1.25, 'neon', 0xffd890, 0, 13.1 - i * 1.24, .6, .14, far=False)
    if lv() == 0: bx(-.45, .45, 6.4, 13.6, .6, .7, 'neon', 0xffc070, 'k')
    # the marquee
    A = [(-7.2, 0), (-4.2, 4.1), (4.2, 4.1), (7.2, 0)]; plan(A, 3.7, 5.55, 'plaster', 0xf4ecd8); plan([(x * 1.03, z * 1.03) for x, z in A], 5.55, 5.7, 'metal', 0xc8a24a); plan([(x * 1.03, z * 1.03) for x, z in A], 3.55, 3.7, 'metal', 0xc8a24a)
    if lv():
        for (a, b), (c, e) in zip(A, A[1:]):
            for y, q in ((5.74, 0xff4a9a), (3.5, 0xffb84a)): rod((a * 1.03, y, b * 1.03 + .03), (c * 1.03, y, e * 1.03 + .03), .035, 'neon', q, 5)
            if lv() == 2: n = round(math.hypot(c - a, e - b) / .34); [ball(a * 1.04 + (c - a) * 1.04 * (i + .5) / n, y, b * 1.04 + (e - b) * 1.04 * (i + .5) / n, .05, 'lamp', 0xffe0a0, 5, 3) for i in range(n) for y in (3.62, 5.62)]
        [cb(x, 3.5, z, .16, .05, .16, 'lamp', 0xffe2ac, 't') for x in np.arange(-6, 6.1, .75 if lv() == 2 else 1.5) for z in np.arange(.4, 3.9, .7 if lv() == 2 else 1.4) if abs(x) < 7 - z * .75]
        # ticket booth, posters, floor
        plan([(math.cos(a) * 1.05, 1.0 + math.sin(a) * .95) for a in np.linspace(-.3, PI + .3, 11 if lv() == 2 else 7)], 0, 1.05, 'stone', teal); plan([(math.cos(a) * 1.0, 1.0 + math.sin(a) * .9) for a in np.linspace(-.3, PI + .3, 11 if lv() == 2 else 7)], 1.05, 2.35, 'glass', 0x3a4c50, '', smooth=60); plan([(math.cos(a) * 1.15, 1.0 + math.sin(a) * 1.05) for a in np.linspace(-.3, PI + .3, 11 if lv() == 2 else 7)], 2.35, 2.62, 'metal', 0xc8a24a); cb(0, 1.05, .7, .5, .9, .3, 'fabric', 0x8a2a34)
        for s in (-1, 1):
            for x in (6.3, 8.5): signbox(s * x - .75, s * x + .75, .75, 2.95, 0, .1, 'metal', 0xc8a24a); lv() == 2 and [cb(s * x + q, 3.0, .12, .14, .06, .12, 'lamp', 0xffe0a0) for q in (-.4, 0, .4)]
    bx(-W, W, 0, .5, 0, .05, 'stone', 0x4a2a34, 'k')


@model('dominos', reach=1.6)
def dominos():
    """Domino park: an open tiled pavilion 20 m wide on timber posts."""
    slab(-11, 11, 0, .16, -14, 0, 'stone', 0xc08468, .03, 'b')
    lv() == 2 and [bx(-11, 11, .161, .166, z - .02, z + .02, 'stone', 0x9a6450, 'fklrb') for z in np.arange(-13, 0, 1.2)]
    X = (-9.2, -3.1, 3.1, 9.2)
    for x in X:
        for z in (-1.6, -9.4):
            slab(x - .3, x + .3, .16, .9, z - .3, z + .3, 'stone', 0xf0e4cc, .03, 'b'); slab(x - .36, x + .36, .9, .98, z - .36, z + .36, 'stone', 0xe0d2b8, .02); bx(x - .14, x + .14, .98, 3.35, z - .14, z + .14, 'wood', 0x6a4630, 'tb')
            if lv() == 2: [rod((x, 2.5, z), (x + a * .85, 3.3, z + b * .85), .06, 'wood', 0x6a4630, 4) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))]
    for z in (-1.6, -9.4): bx(-10, 10, 3.3, 3.55, z - .11, z + .11, 'wood', 0x6a4630)
    for x in X: lv() and bx(x - .1, x + .1, 3.3, 3.5, -9.4, -1.6, 'wood', 0x6a4630)
    if lv() == 2: [bx(-10.5, 10.5, 3.56, 3.62, z, z + .1, 'wood', 0x8a6242) for z in np.arange(-10, -.8, .8)]
    hip(-10, 10, -9.6, -1.4, 3.65, 2.4, .9, 0xb8593a, fascia=0x5a3c28)
    for x in (-6.2, 0, 6.2): lv() and (rod((x, 3.6, -5.5), (x, 3.0, -5.5), .012, 'metal', IRON, 3), turn([(.32, 2.8), (.1, 3.02)], 8, 'metal', 0x2f6f5a, x, -5.5), ball(x, 2.8, -5.5, .12, 'lamp', 0xffe0a8, 7, 4))
    signbox(-3.0, 3.0, 3.95, 5.08, -1.0, .16, 'wood', 0x3a2a20); lv() and [rod((x, 3.4, -.95), (x, 4.1, -.9), .05, 'wood', 0x5a3c28, 4) for x in (-2.6, 2.6)]
    bx(-11, 11, 0, 2.7, -14.2, -13.9, 'plaster', 0xf0dcb8, 'b'); slab(-11.1, 11.1, 2.7, 2.82, -14.3, -13.8, 'concrete', 0xe8dcc8, .02)
    lv() and [railing((a, .16, -.15), (b, .16, -.15), .95, 0x1f4a40, .16) for a, b in ((-10.9, -1.8), (1.8, 10.9))]


@model('domino_table')
def domino_table():
    """Concrete table with a game on it and four stools."""
    n = 12 if lv() == 2 else 6; turn([(.34, 0), (.16, .12), (.13, .6), (.3, .7)], n, 'concrete', 0xd2c8b4); slab(-.52, .52, .7, .76, -.52, .52, 'stone', 0xe8dfca, .015); lv() and bx(-.45, .45, .76, .765, -.45, .45, 'fabric', 0x1f6a4c, 'b')
    for i in range(4): a = i * PI / 2; x, z = math.cos(a) * .95, math.sin(a) * .95; turn([(.17, 0), (.15, .4), (.19, .42), (.19, .47)], n, 'concrete', 0xc8bca6, x, z)
    if lv() == 2:
        for i in range(12):
            with at(-.26 + (i % 7) * .085, .765, -.04 + .08 * (i // 7) + .02 * math.sin(i), .2 * math.sin(i * 2.1) + (PI / 2 if i % 4 == 0 else 0)): bx(-.035, .035, 0, .012, -.018, .018, 'paint', 0xf6f0e0, 'b'); bx(-.002, .002, .012, .0125, -.016, .016, 'paint', 0x2a2420, 'fklrb')
        for i in range(4):
            with at(0, .765, 0, i * PI / 2): [bx(-.2 + k * .065, -.145 + k * .065, 0, .05, .36, .372, 'paint', 0xf6f0e0, 'b') for k in range(6)]


@model('rooster')
def rooster():
    """The painted rooster of Little Havana, two metres to the comb, on its plinth. Body takes the tint."""
    L = lv(); N = {2: 16, 1: 8, 0: 5}[L]; turn([(.62, 0), (.62, .06), (.54, .1), (.5, .5), (.58, .54), (.58, .6)], N, 'concrete', 0xe8dcc4)
    S = [(-.62, 1.5, .03, 1.1), (-.5, 1.42, .2, .95), (-.24, 1.3, .32, .5), (.06, 1.27, .37, .1), (.3, 1.38, .33, -.55), (.42, 1.58, .24, -1.0), (.45, 1.78, .165, -1.35), (.48, 1.94, .14, -1.15), (.57, 2.03, .11, -.6), (.66, 2.04, .04, -.2)]
    body = lambda j, i: [0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xf8d080, 0xf4a63a, 0xe8862c, 0xe06a2a, 0xe06a2a][j]; R = [[(math.cos(-a) * r * .82, y + math.sin(a) * r * math.cos(t), z + math.sin(a) * r * math.sin(t)) for a in np.arange(N) / N * TAU] for z, y, r, t in S]
    C = np.array([lin(body(j, i)) for j in range(len(S)) for i in range(N)]); T = np.array([1 if j < 5 else 0 for j in range(len(S)) for i in range(N)]); V = np.array(R).reshape(-1, 3); face('paint', C, V, [(j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i) for j in range(len(S) - 1) for i in range(N)], tint=T, smooth=70)
    for k in (-.15, .15):
        rod((k, 1.02, .02), (k, .6, .03), .04, 'paint', 0xe09a2a, 6)
        if L == 2: [rod((k, .62, .03), (k + math.sin(a) * .2, .61, .05 + math.cos(a) * .2), .025, 'paint', 0xe09a2a, 5, .012) for a in (-.5, 0, .5, PI)]
    if L:  # wing feathers, hackles, tail
        W_ = [0x1f7a5a, 0xf4f0e6, 0x2a4f9a, 0xe8a62c]
        for k in (-1, 1):
            for i in range(5 if L == 2 else 3): z = .12 - i * .13; pts = [(k * .30, 1.55 - i * .05, z + .12), (k * .345, 1.42 - i * .04, z - .02), (k * .33, 1.24, z - .2), (k * .27, 1.22 - i * .01, z - .32)]; pipe(pts, lambda t: .075 * math.sin(max(.12, min(1, t * .9 + .1)) * PI) + .012, 'paint', W_[i % 4], 5 if L == 2 else 3)
        if L == 2: [face('paint', shade([0xf4b03a, 0xe06a2a][i % 2], .9 + .2 * hashy(i)), [(math.sin(a - .16) * .19, 1.78, .43 + math.cos(a - .16) * .17), (math.sin(a) * .34, 1.42, .40 + math.cos(a) * .3), (math.sin(a + .16) * .19, 1.78, .43 + math.cos(a + .16) * .17)], [(0, 1, 2), (2, 1, 0)]) for i, a in enumerate(np.arange(0, TAU, .33))]
        for i in range(11 if L == 2 else 5):
            u = (i / (10 if L == 2 else 4) - .5) * 2; Ln = 1.25 - .25 * abs(u) - .2 * (i % 2); P = [(u * .10 + u * t * .35, 1.52 + math.sin(t * 2.3) * Ln * .85, -.5 - math.sin(t * 1.75) * Ln * .68) for t in np.linspace(0, 1, 9 if L == 2 else 5)]
            w = [.075 * math.sin(max(.12, min(.97, t * .86 + .12)) * PI) + .008 for t in np.linspace(0, 1, len(P))]; V, F = [], []
            for (x, y, z), b in zip(P, w): V += [(x - b, y, z), (x, y + .03, z + .02), (x + b, y, z)]
            for j in range(len(P) - 1): F += [(j * 3 + q, j * 3 + q + 1, j * 3 + q + 4, j * 3 + q + 3) for q in (0, 1)]
            face('paint', [0x145a4a, 0xffffff, 0x1f3f8a, 0xe8a62c][i % 4], V, F + [f[::-1] for f in F], tint=1 if i % 4 == 1 else 0, smooth=60)
        for i in range(5): z = .43 + i * .065; h = [.1, .17, .19, .15, .08][i]; ball(0, 2.10 + h * .35, z, h * .6, 'paint', 0xc8202a, 7 if L == 2 else 4, 4, (.28, 1, .42))
        for k in (-.045, .045): ball(k, 1.86, .6, .06, 'paint', 0xc8202a, 6, 4, (.5, 1.5, .8))
        for k in (-1, 1): ball(k * .1, 2.07, .56, .026, 'paint', 0x14100c, 6, 4)
    rod((0, 2.04, .62), (0, 1.99, .82), .05, 'paint', 0xe8b03a, 6 if L else 3, .006)


@model('cigar_big')
def cigar_big():
    """Four metres of cigar with a glowing tip, on two iron rests."""
    n = 14 if lv() == 2 else 7
    with at(0, .95, 0, 0, 0, -PI / 2 + .1): turn([(.12, -2.2), (.26, -2.1), (.30, -1.6), (.31, 0), (.30, 1.55), (.27, 1.9)], n, 'bark', [0x5a3420, 0x6a4026, 0x6f4428, 0x6a4026, 0x64391f], cap='b'); turn([(.27, 1.9), (.24, 2.08), (.12, 2.18)], n, 'lamp', [0xb8b0a8, 0xff8a3a, 0xff5a1a]); turn([(.322, -1.25), (.322, -.65)], n, 'paint', 0xc8242c, cap=''); turn([(.328, -1.1), (.328, -.8)], n, 'metal', 0xe0b04a, cap='')
    for x in (-1.3, 1.3): lv() and (rod((x - .3, 0, 0), (x, .75, 0), .035, 'metal', IRON, 5), rod((x + .3, 0, 0), (x, .75, 0), .035, 'metal', IRON, 5))


@model('cup_big')
def cup_big():
    """The rooftop coffee cup, steam in neon."""
    n = 20 if lv() == 2 else 9; turn([(.5, 0), (.95, .06), (1.05, .16), (.98, .17), (.45, .1)], n, 'paint', 0xf6f2e8, cap=''); turn([(.38, .1), (.62, .3), (.80, .8), (.84, 1.25), (.78, 1.25), (.74, 1.1)], n, 'paint', [0xf6f2e8], cap=''); turn([(.755, 1.1), (.001, 1.1)], n, 'paint', 0x4a2614, cap=''); turn([(.735, .55), (.815, .85)], n, 'paint', 0xc8302c, cap='')
    pipe([(.8, 1.08, 0), (1.1, 1.12, 0), (1.22, .85, 0), (1.05, .6, 0), (.7, .52, 0)], .07, 'paint', 0xf6f2e8, 7 if lv() == 2 else 4); lv() and [pipe([(x + math.sin(t * 5) * .1, 1.35 + t * 1.05, 0) for t in np.linspace(0, 1, 9)], .025, 'neon', 0xfff0dc, 5) for x in (-.35, 0, .35)]


@model('old_car', reach=.5)
def old_car():
    """A finned saloon from the fifties, chrome all over. Paint takes the tint."""
    classic(False)


@model('old_open', reach=.5)
def old_open():
    """The same car as a convertible with the top down."""
    classic(True)


@model('old_truck', reach=.5)
def old_truck():
    """A round-nosed pickup from the fifties with crates in the bed."""
    L = lv(); N = {2: 14, 1: 8, 0: 4}[L]
    def sec(z, w, y0, y1, r=.3):  # a rounded section of the body
        P = []
        for a in np.linspace(0, PI, N): c, s = math.cos(a), math.sin(a); P.append((np.sign(c) * abs(c) ** (.45 if L else .3) * w, y0 + abs(s) ** r * (y1 - y0), z))
        return P
    B = [sec(2.35, .55, .62, .92), sec(2.3, .74, .5, 1.12), sec(2.0, .8, .46, 1.24), sec(1.2, .84, .46, 1.32), sec(.72, .88, .46, 1.36)]; loft(B[::-1], 'paint', WHITE, tint=1, closed=False, caps=False, smooth=50); face('paint', 0xf0f0f0, B[0], [tuple(range(N))], tint=1)
    bx(-.9, .9, .46, 1.3, -.72, .72, 'paint', WHITE, 'b', tint=1); _cab([(.84, 1.3, .74), (.84, 1.3, -.7), (.66, 1.86, -.6), (.66, 1.86, .3)], 1.98)
    for s in (-1, 1): bx(s * .84, s * .93, .55, 1.08, -2.55, -.74, 'paint', WHITE, 'b', tint=1); _fender(s, 1.62, .47); _fender(s, -1.7, .47)
    bx(-.84, .84, .6, .66, -2.55, -.74, 'wood', 0x7a5a3a); bx(-.9, .9, .55, 1.08, -2.62, -2.55, 'paint', WHITE, 'b', tint=1); bx(-.8, .8, .3, .5, -2.5, 2.1, 'metal', 0x1a1b1e, 't')
    if L: [crate(x, .66, z, .6, .5, .34, FRUIT[k], col=0xb08450, seed=i) for i, (x, z, k) in enumerate(((-.45, -1.1, 'orange'), (.3, -1.15, 'mango'), (-.4, -1.75, 'avocado'), (.35, -1.8, 'plantain')))]
    _wheels([1.62, -1.7], .82, .37); _chrome(2.46, -2.68, .8, .55)
    if L == 2:
        for i in range(6): bx(-.42, .42, .72 + i * .06, .745 + i * .06, 2.3, 2.42 - abs(i - 2.5) * .008, 'chrome', 0xd8dadb)
        for s in (-1, 1): ball(s * .68, .95, 2.12, .13, 'lamp', 0xfff2d8, 9, 6); cb(s * .8, .92, -2.63, .1, .14, .05, 'lamp', 0xc8201c)


def _fender(s, z, r):
    n = 9 if lv() == 2 else 5; R = [[(s * x, .37 + math.sin(a) * (r + e), z + math.cos(a) * (r + e)) for a in np.linspace(-.12, PI + .12, n)] for x, e in ((.8, .10), (.95, .06), (.99, -.04), (.97, -.08))]
    if s < 0: R = R[::-1]
    loft(R, 'paint', WHITE, closed=False, caps=False, tint=1, smooth=60)


def _cab(P, top, roof=WHITE):
    """Glasshouse from four corner points of one side [(x, y, z)]: front bottom, back bottom, back top, front top."""
    G = [(x, y, z) for x, y, z in P]; Q = [(-x, y, z) for x, y, z in P]; a, b, c, d = G; e, f, g, h = Q; gl = 0x3a464c
    for q in ((a, b, c, d), (f, e, h, g), (e, a, d, h), (b, f, g, c)): qd(*q, 'glass', gl)
    if lv(): [rod(p, q, .035, 'paint', roof, 5 if lv() == 2 else 3, tint=1) for p, q in ((a, d), (b, c), (e, h), (f, g))]
    if lv() == 2: m = lambda p, q, t: tuple(np.array(p) * (1 - t) + np.array(q) * t); rod(m(a, b, .52), m(d, c, .4), .03, 'paint', roof, 4, tint=1); rod(m(e, f, .52), m(h, g, .4), .03, 'paint', roof, 4, tint=1)
    x, z0, z1, y = P[2][0], P[2][2], P[3][2], P[2][1]; loft([[(x * k, y + (top - y) * t, z1 + .06 * k), (-x * k, y + (top - y) * t, z1 + .06 * k), (-x * k, y + (top - y) * t, z0 - .06 * k), (x * k, y + (top - y) * t, z0 - .06 * k)][::-1] for k, t in ((1.03, 0), (1.03, .25), (.93, .75), (.7, 1))], 'paint', roof, tint=1, smooth=60)


def _wheels(Z, x, r):
    n = {2: 18, 1: 9, 0: 6}[lv()]
    for z in Z:
        for s in (-1, 1):
            with at(s * x, r, z, 0 if s > 0 else PI):
                with at(0, 0, 0, 0, 0, -PI / 2):
                    turn([(r * .93, -.1), (r, -.06), (r, .06), (r * .93, .1)], n, 'rubber', 0x1c1d20, cap='b')
                    if lv(): turn([(r * .93, .1), (r * .9, .108), (r * .66, .108)], n, 'paint', 0xf0ece0, cap=''); turn([(r * .66, .104), (r * .6, .085), (r * .5, .1), (r * .22, .125), (.01, .135)], n, 'chrome', 0xd8dadc, cap='')
                    else: turn([(r * .93, .1), (.01, .1)], n, 'paint', 0xb8b8b6, cap='')


def _chrome(zf, zb, w, y):
    """Bumpers and the strip along the side."""
    if lv() == 0: return
    n = 6 if lv() == 2 else 4
    for z, s in ((zf, 1), (zb, -1)): pipe([(-w - .12, y + .02, z - s * .42), (-w - .08, y, z - s * .1), (-w * .7, y - .01, z), (w * .7, y - .01, z), (w + .08, y, z - s * .1), (w + .12, y + .02, z - s * .42)], .075, 'chrome', 0xdcdedf, n); lv() == 2 and [ball(q * w * .55, y + .05, z + s * .02, .085, 'chrome', 0xe0e2e3, 7, 5, (1, 1.2, .9)) for q in (-1, 1)]


def classic(open_top):
    L = lv(); N = {2: 9, 1: 5, 0: 3}[L]
    Z = [(2.66, .70, .52, .74), (2.6, .86, .44, .86), (2.3, .93, .40, .93), (1.6, .95, .38, .97), (.8, .965, .36, .98), (0, .97, .35, .98), (-.9, .97, .35, .98), (-1.8, .955, .37, .97), (-2.4, .93, .41, .95), (-2.72, .88, .47, .92), (-2.8, .80, .55, .86)]
    if L < 2: Z = [Z[i] for i in (0, 1, 3, 5, 8, 10)] if L else [Z[i] for i in (0, 2, 8, 10)]
    def sec(z, w, y0, y1):
        H = y1 - y0; S = [(w * .82, y0), (w * .97, y0 + H * .16), (w, y0 + H * .45), (w * .985, y0 + H * .72), (w * .94, y1 - .02), (w * .86, y1 + .015), (w * .5, y1 + .055), (0, y1 + .065)] if L else [(w * .9, y0), (w, y0 + H * .5), (w * .9, y1), (0, y1 + .05)]
        return [(x, y, z) for x, y in S] + [(-x, y, z) for x, y in S[-2::-1]]
    R = [sec(*q) for q in Z[::-1]]; loft(R, 'paint', WHITE, closed=False, caps=False, tint=1, smooth=40); n = len(R[0]); face('paint', WHITE, R[-1], [tuple(range(n))], tint=1); face('paint', WHITE, R[0], [tuple(range(n))[::-1]], tint=1); bx(-.8, .8, .28, .42, -2.5, 2.4, 'metal', 0x17181a, 't')
    for s in (-1, 1):  # fins with bullet lamps
        P = [(s * .90, .95, -.6), (s * .925, 1.02, -1.5), (s * .935, 1.17, -2.5), (s * .935, 1.2, -2.78), (s * .93, .8, -2.84), (s * .93, .8, -.6)]; Q = [(x - s * .1, y - .02, z) for x, y, z in P]; k = len(P); F = [tuple(range(k)), tuple(range(k, 2 * k))[::-1]] + [((i + 1) % k, i, k + i, k + (i + 1) % k) for i in range(k)]; face('paint', WHITE, P + Q, F if s < 0 else [f[::-1] for f in F], tint=1, smooth=20)
        L and (ball(s * .885, 1.02, -2.82, .06, 'lamp', 0xd81c16, 7, 5, (1, 1, 2.0)), ball(s * .885, .9, -2.82, .05, 'lamp', 0xd81c16, 7, 5, (1, 1, 1.8)))
    if open_top:
        qd((-.78, .99, .62), (.78, .99, .62), (.78, .99, -1.35), (-.78, .99, -1.35), 'fabric', 0x3a1c1a)
        for z in (-.05, -1.0): slab(-.72, .72, .8, 1.0, z - .28, z + .24, 'fabric', 0xe8e0d0, .05, 'b'); slab(-.72, .72, .95, 1.34, z - .4, z - .24, 'fabric', 0xc8302c if z < -.5 else 0xe8e0d0, .05, 'b')
        qd((-.72, 1.02, .78), (.72, 1.02, .78), (.6, 1.42, .48), (-.6, 1.42, .48), 'glass', 0x3a464c, both=True); L and pipe([(-.74, 1.0, .8), (-.61, 1.43, .47), (.61, 1.43, .47), (.74, 1.0, .8)], .022, 'chrome', 0xdcdedf, 5); ball(0, 1.05, -1.6, .75, 'fabric', 0xe8e0d0, 10, 5, (1, .16, .32)); L == 2 and pipe([(.38 + math.cos(a) * .19, 1.12 + math.sin(a) * .17, .42 - math.sin(a) * .07) for a in np.linspace(0, TAU, 13)[:-1]], .013, 'paint', 0xf0ece0, 4, closed=True)
    else: _cab([(.82, 1.0, .85), (.82, 1.0, -1.5), (.66, 1.42, -1.12), (.66, 1.42, .22)], 1.5, 0xf4f0e6)
    _wheels([1.68, -1.62], .84, .36); _chrome(2.78, -2.92, .82, .5)
    if L == 2:
        for s in (-1, 1):
            bx(s * .972, s * .985, .70, .725, -2.6, 2.3, 'chrome', 0xdcdedf); bx(s * .972, s * .985, .56, .575, -2.6, -.4, 'chrome', 0xdcdedf); cb(s * 1.0, .82, .25, .03, .03, .14, 'chrome', 0xdcdedf); rod((s * .9, 1.0, .75), (s * 1.02, 1.12, .78), .012, 'chrome', 0xdcdedf, 4); ball(s * 1.03, 1.15, .78, .06, 'chrome', 0xdcdedf, 7, 4, (1, 1, .5))
            for q in (.55, .74): ball(s * q, .78, 2.6, .085, 'lamp', 0xfff4dc, 9, 5, (1, 1, .6)); pipe([(s * q + math.cos(a) * .095, .78 + math.sin(a) * .095, 2.63) for a in np.linspace(0, TAU, 11)[:-1]], .014, 'chrome', 0xdcdedf, 4, closed=True)
        for i in range(5): bx(-.42, .42, .6 + i * .045, .62 + i * .045, 2.62, 2.69, 'chrome', 0xd8dadb)
        [bx(x - .008, x + .008, .6, .82, 2.64, 2.685, 'chrome', 0xd8dadb) for x in np.arange(-.4, .41, .1)]; cb(0, .55, -2.86, .34, .16, .02, 'paint', 0xf0e8d0); ball(0, 1.05, 2.2, .04, 'chrome', 0xe0e2e2, 6, 4, (.7, 1, 2.6))


@model('bulbs')
def bulbs():
    """Six metres of coloured bulbs on a wire, sagging a little, hung end to end across the street: along x."""
    n = 11 if lv() == 2 else 6; C = [0xff4a5a, 0xffd23a, 0x3fe0f0, 0x6aff8a, 0xff8a2a, 0xff5ab8]
    for i in range(n): x = -3 + 6 * (i + .5) / n; (rod((x, 0, 0), (x, -.07, 0), .02, 'rubber', DARK, 4), ball(x, -.14, 0, .06, 'neon', C[i % 6], 6, 4, (1, 1.35, 1))) if lv() else ball(x, -.12, 0, .09, 'neon', C[i % 6], 4, 3)
    bx(-3, 3, -.012, .012, -.01, .01, 'rubber', DARK, 'lr')


@model('blade_box')
def blade_box():
    """The case of an upright neon sign standing out from a wall; its pictures hang on both sides."""
    slab(-.17, .17, 0, 4.5, .35, 1.55, 'metal', 0x1b1620, .02); [bx(-.04, .04, y, y + .08, 0, .36, 'metal', 0x55555c) for y in (.5, 3.9)]
    if lv():
        for z in (.33, 1.55): bx(-.06, .06, .04, 4.46, z - (.04 if z < 1 else 0), z + (.0 if z < 1 else .04), 'neon', 0xff5ab8 if z > 1 else 0x3fe0f0, 'k' if z > 1 else 'f')


@model('sign_post')
def sign_post():
    """A galvanised post with a square plate for a painted sign."""
    rod((0, 0, 0), (0, 2.98, 0), .03, 'metal', 0x9a9ea0, 6 if lv() == 2 else 3); bx(-.39, .39, 2.18, 2.97, .025, .042, 'metal', 0x8a8e90)
