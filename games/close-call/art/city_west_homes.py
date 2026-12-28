"""The suburb: ten houses, two blocks of flats, pools, gardens, strip malls, a petrol station, a school, a church, a water tower.
Fronts at z = 0 unless it says otherwise; walls take the copy's colour."""
from city_west_kit import *

T = 0xf6f1e6
ROOF = 0xb8593a


def walls(x0, x1, z0, z1, y0, y1, f=(), k=(), l=(), r=(), kind='plaster', col=WHITE, tint=1, margin=.4):
    """Four walls round a rectangle. Openings are given in each wall's own direction, x from its middle, seen from outside."""
    cx, cz, w, d = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
    for a, b, ry, h, o in ((cx, z1, 0, w, f), (cx, z0, PI, w, k), (x1, cz, PI / 2, d, r), (x0, cz, -PI / 2, d, l)):
        if o is None: continue
        with at(a, 0, b, ry): facade(-h, h, y0, y1, list(o), kind, col, tint, margin)


def base(x0, x1, z0, z1, h=.35, col=0xb9b0a0): lv() and bx(x0 - .05, x1 + .05, 0, h, z0 - .05, z1 + .05, 'stone', col, 'bt' if lv() < 2 else 'b')
def post(x, z, y0, y1, r=.11, col=T, square=False):
    if square: slab(x - r, x + r, y0, y1, z - r, z + r, 'plaster', col, .015); lv() == 2 and (slab(x - r - .04, x + r + .04, y0, y0 + .2, z - r - .04, z + r + .04, 'plaster', col, .015), slab(x - r - .04, x + r + .04, y1 - .14, y1, z - r - .04, z + r + .04, 'plaster', col, .015))
    else: cyl(x, z, y0, y1, r, {2: 14, 1: 7, 0: 4}[lv()], 'plaster', col, r * .85, cap=''); lv() == 2 and (cyl(x, z, y0, y0 + .12, r * 1.5, 14, 'plaster', col), cyl(x, z, y1 - .12, y1, r * 1.35, 14, 'plaster', col, cap='tb'))
def floor(x0, x1, z0, z1, y=.18, kind='concrete', col=0xc8c0b2): slab(x0, x1, 0, y, z0, z1, kind, col, .02, 'b')
W_ = lambda x, y=.95, w=1.5, h=1.35, k='sash', **o: {**dict(x=x, y=y, w=w, h=h, k=k), **o}
D_ = lambda x, w=1.05, h=2.3, **o: {**dict(x=x, w=w, h=h, y=.16, k='door', dc=0x7a3a2a, trim=T), **o}
G_ = lambda x, w=4.8, h=2.25, **o: dict(x=x, w=w, h=h, y=.05, k='garage', **o)


@model('house_a')
def house_a():
    """A long low ranch: hipped tile roof, double garage at the left, a porch on round posts."""
    base(-9, 9, -10, 0); walls(-9, 9, -10, 0, 0, 2.95, [G_(-5.9, glass=1), D_(-1.6, light=.25), W_(1.1, w=2.0, k='grid', n=(4, 3), trim=T, shutters=0x2f5a50), W_(5.8, .6, 2.6, 1.8, 'grid', n=(5, 4), trim=T)], [dict(x=-3, y=.1, w=3.6, h=2.3, k='slide', n=(3, 1)), W_(3.5), W_(6.5, 1.3, .8, .8, 'jal')], [W_(-2.4, trim=T), W_(2.4, trim=T)], [W_(-2.4, trim=T), W_(2.4, trim=T)])
    hip(-9, 9, -10, 0, 2.95, 1.9, .75, ROOF)
    floor(-3.1, 2.8, 0, 2.2); hip(-3.0, 2.7, -.2, 2.0, 2.75, .8, .35, ROOF); [post(x, 1.85, .18, 2.62) for x in (-2.7, -.2, 2.4)]
    lantern(-.75, 1.9, 0); lantern(-8.7, 1.9, 0); lantern(-3.2, 1.9, 0); [pot(x, 1.7, .18, bloom=0xe85a7a) for x in (-2.2, 1.9)]; ac(9.7, 0, -7, .8, .8, .8); downpipe(8.85, .06, 0, 2.9); lv() == 2 and [slab(x, x + .5, .18 + 0, .62, .35, .8, 'wood', 0x7a5236, .02) for x in (.5, 1.2)]
    turn([(.05, 4.86 - .3), (.05, 5.5)], 5, 'metal', STEEL, 2, -5) if lv() else None


@model('house_b')
def house_b():
    """Mediterranean, two floors: a round-arched entrance in a tower, an iron balcony, a loggia."""
    base(-8, 8, -11, 0); walls(-8, 8, -11, 0, 0, 6.3, [G_(-5.3, 4.2, dc=0x6a4630), W_(5.2, .7, 1.5, 2.1, 'french', trim=T, sill=True), dict(x=3.2, y=.7, w=1.5, h=2.1, k='french', trim=T, sill=True), dict(x=-5.3, y=3.6, w=1.5, h=2.2, k='french', trim=T, shutters=0x5a3a28), W_(3.2, 4, 1.2, 1.6, trim=T, box=0x6a4630), W_(5.4, 4, 1.2, 1.6, trim=T, box=0x6a4630)], [dict(x=-3, y=.1, w=4, h=2.5, k='slide', n=(4, 1)), W_(4), W_(-3, 4), W_(3, 4)], [W_(-3, trim=T), W_(2, trim=T), W_(-3, 4, trim=T), W_(2, 4, trim=T)], [W_(-3, trim=T), W_(2, trim=T), W_(-3, 4, trim=T), W_(2, 4, trim=T)])
    hip(-8, 8, -11, 0, 6.3, 2.2, .7, 0xb05234)
    with at(-.6, 0, 0): # the tower
        with at(0, 0, 1.6): arches(-1.9, 1.9, 1, 2.0, .95, 7.2, .3, .9, 'plaster', WHITE, tint=1, trim=T, ends=.75); lv() and opening(dict(x=0, y=4.4, w=1.0, h=1.7, k='shut', sc=0x5a3a28, trim=T), ('plaster', WHITE, 1)) if lv() < 2 else bars(-.55, .55, 4.4, 6.1, 0, .05, 2, 3, .06, 'wood', 0x5a3a28)
        for s in (-1, 1): qd(*([(s * 1.9, 0, 1.6), (s * 1.9, 0, -.1), (s * 1.9, 7.2, -.1), (s * 1.9, 7.2, 1.6)][:: 1 if s > 0 else -1]), 'plaster', WHITE, tint=1)
        qd((1.9, 6, -1.9), (-1.9, 6, -1.9), (-1.9, 7.2, -1.9), (1.9, 7.2, -1.9), 'plaster', WHITE, tint=1); [qd(*([(s * 1.9, 6, -.1), (s * 1.9, 6, -1.9), (s * 1.9, 7.2, -1.9), (s * 1.9, 7.2, -.1)][:: 1 if s > 0 else -1]), 'plaster', WHITE, tint=1) for s in (-1, 1)]
        hip(-1.9, 1.9, -1.9, 1.6, 7.2, 1.1, .5, 0xb05234); floor(-1.9, 1.9, -.1, 2.6, .18, 'stone', 0xb8664a); opening(dict(x=0, y=.18, w=1.6, h=2.4, k='double', dc=0x5a3420, trim=T), ('plaster', WHITE, 1)); lantern(0, 2.75, 1.35, s=1.3) if lv() == 2 else None
    with at(-5.3, 0, 0): balcony(-1.6, 1.6, 3.5, 1.0, T, corbels=3)
    [pot(-.6 + s * 1.5, 2.25, .18, .26, .5, 0xb0603c, tall=.8, bloom=0xf0a03a) for s in (-1, 1)]; ac(8.7, 0, -8, .8, .8, .8); lantern(-7.75, 2.0, 0); lantern(-2.85, 2.0, 0); lv() == 2 and (slab(3.6, 4.3, 7.0, 9.2, -4.6, -3.9, 'plaster', WHITE, .03, tint=1), slab(3.5, 4.4, 9.2, 9.35, -4.7, -3.8, 'concrete', T))


@model('house_c')
def house_c():
    """A gabled ranch with an open carport and a brick chimney breast."""
    base(-7, 8, -9.5, 0); walls(-3, 8, -9.5, 0, 0, 2.9, [D_(-4.2, dc=0x2f6f78, light=.25), W_(-1.4, .55, 2.6, 1.85, 'slide', n=(3, 1), trim=T), W_(3.4, k='jal', trim=T, shutters=0x3a5a78)], [dict(x=0, y=.1, w=3, h=2.3, k='slide', n=(2, 1))], [W_(0, k='jal')], [W_(-2, k='jal'), W_(2, k='jal')])
    gable(-7.6, 8, -9.5, 0, 2.9, 1.75, .8, 0x9c6a50, wall=('wood', 0xe9e2d4))
    floor(-7.8, -3, -9, .4, .06); [post(-7.4, z, 0, 2.7, .09, T, True) for z in (-.3, -4.6, -9)]; lv() and [bx(-7.5, -7.3, 2.7, 2.9, -9.5, 0, 'wood', T)]; lv() == 2 and [bx(-7.45, -7.35, 0, 1.1, -9.0, -4.6, 'wood', 0xe0d6c4), cb(-3.7, .06, -8.6, .9, 1.9, .7, 'paint', 0xe6e6e2)]
    slab(4.9, 6.9, 0, 5.6, -.4, .35, 'brick', 0xa0563e, .02); lv() and slab(4.8, 7.0, 5.6, 5.75, -.5, .45, 'concrete', 0xb8b0a4)
    floor(-2.5, 1.2, 0, 1.5, .16); lantern(-.7, 1.9, 0); [pot(x, 1.2, .16, .22, .4, 0x2f6f86, bloom=0xf0c03a) for x in (-1.1, .7)]; ac(8.6, 0, -6, .8, .8, .8)


@model('house_d')
def house_d():
    """L-shaped: a garage wing comes forward, a covered walk leads to the door, a half-round window over it."""
    base(-8.5, 8.5, -10, 0); walls(-8.5, 8.5, -10, 0, 0, 3.0, [D_(-.4, 1.8, 2.5, k='double', dc=0x4a2f22), W_(-3.4, .7, 2.2, 1.7, 'grid', n=(4, 3), trim=T), W_(-6.6, .95, 1.3, 1.4, 'grid', n=(2, 3), trim=T, shutters=0x7a3a2a)], [dict(x=0, y=.1, w=5, h=2.4, k='slide', n=(4, 1)), W_(-6)], [W_(1), W_(-3)], [W_(1), W_(-3)])
    walls(2.2, 8.5, 0, 5.2, 0, 3.0, [G_(0, 5.0, dc=0xd8c8ac, rows=4)], None, [W_(0, 1.2, 1.0, 1.0, 'jal')], [W_(0, 1.0, 1.4, 1.3, trim=T)])
    hip(-8.5, 8.5, -10, 0, 3.0, 2.1, .7, 0xa85a40); hip(2.2, 8.5, -2.5, 5.2, 3.0, 1.75, .7, 0xa85a40)
    floor(-2.4, 2.2, 0, 3.0, .16, 'stone', 0xc09a78)
    with at(-.35, 0, 2.6): arches(-1.55, 1.55, 1, 2.1, .9, 3.6, .3, .9, 'plaster', WHITE, tint=1, trim=T, ends=.5)
    with at(-.35, 0, 0): [bx(s * 1.55, s * 1.25, 0, 3.6, 0, 2.3, 'plaster', WHITE, 'bk', tint=1) for s in (-1, 1)]
    gable(-1.9, 1.2, -.3, 2.6, 3.6, .9, .35, 0xa85a40, wall=('plaster', WHITE), along='z', wt=1); lantern(-2.3, 2.0, 0); lantern(5.35, 2.6, 5.2); [pot(x, 3.1, 0, .28, .5, bloom=0xe8507a) for x in (-2.0, 1.4)]; ac(-9.2, 0, -7, .8, .8, .8); downpipe(8.4, 5.26, 0, 2.95)


@model('house_e')
def house_e():
    """Fifties modern: a flat roof with deep eaves, a breeze-block screen, a slanting wall of stone."""
    base(-8, 8, -9, 0); walls(-8, 8, -9, 0, 0, 3.0, [G_(-5.6, 3.6, dc=0xe08a4a, rows=1), D_(-1.6, 1.1, 2.5, dc=0xe8a83a, panels=1), W_(3.4, .4, 5.6, 2.3, 'slide', n=(4, 1), bays=(3, 1))], [dict(x=0, y=.1, w=6, h=2.5, k='slide', n=(4, 1))], [W_(0, 2.0, 3, .7, 'jal')], [W_(0, 2.0, 3, .7, 'jal')])
    slab(-9.1, 9.1, 3.0, 3.26, -10, 1.9, 'plaster', 0xf4f0e6, .02); lv() and bx(-9.12, 9.12, 3.08, 3.18, -10.02, 1.92, 'wood', 0x8a5a38, 'tb'); slab(-2.6, 6.8, 3.26, 3.7, -7.5, -1.5, 'plaster', WHITE, .02, 'b', tint=1); qd((-9, 3.262, 1.8), (9, 3.262, 1.8), (9, 3.262, -9.9), (-9, 3.262, -9.9), 'concrete', 0xdcd8d0)
    slab(-.65, -.2, 0, 3.0, -.3, 1.7, 'stone', 0xa8957c, .02); [post(x, 1.6, 0, 3.0, .05, 0x2a2c30) for x in (3.4, 8.6)]
    if lv():
        n, m = (11, 9) if lv() == 2 else (3, 2); s = 2.9 / n; u = 2.75 / m; pts = lambda x, y: None
        for i in range(n):  # breeze blocks beside the door
            for j in range(m):
                x, y = -3.5 + i * s * .95 - .05, .12 + j * u
                if lv() == 2: bars(x, x + s * .95, y, y + u, 1.35, 1.5, 1, 1, .035, 'concrete', 0xf2eee4); rod((x + .03, y + .03, 1.43), (x + s * .92, y + u - .03, 1.43), .018, 'concrete', 0xf2eee4, 4); rod((x + .03, y + u - .03, 1.43), (x + s * .92, y + .03, 1.43), .018, 'concrete', 0xf2eee4, 4)
                elif (i + j) % 2 == 0: bx(x, x + s * .9, y, y + u, 1.35, 1.5, 'concrete', 0xf2eee4, 'k')
    floor(-3.6, 7.6, 0, 1.8, .14); lv() == 2 and [pot(x, 1.2, .14, .3, .34, 0xe8e2d4, tall=1.0) for x in (.3, 7.0)]; ac(1, 3.7, -5, 1, .8, 1)


@model('house_f')
def house_f():
    """A Florida bungalow: gabled porch across the front, clapboard, steps and a swing seat."""
    bungalow(0xc8c0b0, 0x8a8f94, 'metal', 0x2f5a6a)


@model('house_f2')
def house_f2():
    """The bungalow again, with a hipped tile roof, brick piers and jalousies."""
    bungalow(0xb0866a, ROOF, 'tiles', 0x7a3a2a, True)


def bungalow(foot, roof, rk, trim, piers=False):
    base(-4.6, 4.6, -10, -2.4, .5, foot); wk = 'plaster' if piers else 'wood'
    with at(0, 0, -2.4): facade(-4.6, 4.6, 0, 3.2, [dict(x=0, y=.5, w=1.05, h=2.2, k='door', dc=trim, trim=T), dict(x=-2.6, y=1.1, w=1.6, h=1.5, k='jal' if piers else 'sash', trim=T, shutters=None if piers else trim), dict(x=2.6, y=1.1, w=1.6, h=1.5, k='jal' if piers else 'sash', trim=T, shutters=None if piers else trim)], wk, WHITE, 1)
    walls(-4.6, 4.6, -10, -2.4, 0, 3.2, None, [D_(2, k='door', y=.5, h=2.1), W_(-1.5, 1.2)], [W_(-2, 1.2, 1.1, trim=T), W_(1.6, 1.2, 1.1, trim=T)], [W_(-2, 1.2, 1.1, trim=T), W_(1.6, 1.2, 1.1, trim=T)], wk)
    if lv() == 2 and not piers: [bx(s * 4.6, s * 4.625, .5 + j * .2, .515 + j * .2, -10, -2.4, 'wood', 0xd8d2c4, 'kf') for s in (-1, 1) for j in range(13)]; [bx(-4.6, 4.6, .52 + j * .2, .53 + j * .2, -2.4, -2.38, 'wood', 0xd8d2c4, 'k') for j in range(3)]
    slab(-4.8, 4.8, .3, .5, -2.4, .1, 'wood' if not piers else 'stone', 0x9a8a78 if not piers else 0xb8664a, .02); lv() and [bx(x - .15, x + .15, 0, .3, -.35, -.05, 'brick', 0xa0563e) for x in (-4.5, -1.5, 1.5, 4.5)]
    for i in range(3 if lv() else 1): slab(-1.0, 1.0, 0, .38 - i * .13, .1 + i * .3, .4 + i * .3, 'concrete', 0xc4bcae, .015, 'bk')
    for x in (-4.5, -1.45, 1.45, 4.5): (slab(x - .22, x + .22, .5, 1.5, -.32, .1, 'brick', 0xa0563e, .015), slab(x - .27, x + .27, 1.5, 1.6, -.37, .15, 'concrete', T, .01), post(x, -.11, 1.6, 3.05, .11, T, True)) if piers else post(x, -.1, .5, 3.05, .09, T, True)
    bx(-4.7, 4.7, 3.0, 3.22, -.24, .04, 'wood', T)
    if lv(): [railing((a, .5, -.1), (b, .5, -.1), .85, T, .14, 'wood', thin=.018) for a, b in ((-4.4, -1.55), (1.55, 4.4))]
    if piers: hip(-4.6, 4.6, -10, .1, 3.2, 2.1, .55, roof)
    else: gable(-4.6, 4.6, -10, .1, 3.2, 1.9, .5, roof, kind=rk, wall=('wood', WHITE), along='z', wt=1)
    if lv() == 2:
        slab(-3.4, -2.0, .95, 1.02, -1.6, -1.1, 'wood', 0x8a5a38); slab(-3.4, -2.0, 1.02, 1.5, -1.65, -1.58, 'wood', 0x8a5a38); [rod((x, 1.5, -1.6), (x, 3.0, -1.4), .012, 'metal', IRON, 4) for x in (-3.35, -2.05)]; pot(2.0, -.8, .5, .24, .42, bloom=0xe8507a); pot(3.9, -.7, .5, .24, .42, bloom=0xf0b83a); lantern(.85, 2.2, -2.4, s=.9)
    ac(5.2, 0, -8, .75, .75, .75)


@model('house_g')
def house_g():
    """Two floors with a columned double-height porch, dormers and a garage for three cars."""
    base(-10, 9, -11, 0); walls(-4, 9, -11, 0, 0, 6.4, [dict(x=.0 - 2.5, y=.16, w=1.8, h=2.6, k='double', dc=0x23303a, trim=T, light=.4)] + [W_(x, .8, 1.3, 1.8, 'grid', n=(3, 4), trim=T, shutters=0x26343e, key=1) for x in (-5.2, .8, 4.0)] + [W_(x, 4.0, 1.3, 1.6, 'grid', n=(3, 4), trim=T, shutters=0x26343e) for x in (-5.2, -2.5, .8, 4.0)], [dict(x=0, y=.1, w=5, h=2.4, k='slide', n=(4, 1)), W_(-4, 4), W_(0, 4), W_(4, 4)], [W_(-3, 4, trim=T), W_(2, 4, trim=T), W_(2, trim=T)], [W_(-3, 4, trim=T), W_(2, 4, trim=T)])
    walls(-11.5, -4, -9.5, -1, 0, 3.0, [G_(-1.9, 3.0), G_(1.7, 3.0)], [W_(0)], None, [W_(0, 1.2, 1.4, 1.2, trim=T)])
    hip(-4, 9, -11, 0, 6.4, 2.5, .65, 0x9a5a44); hip(-11.5, -3.6, -9.5, -1, 3.0, 1.7, .6, 0x9a5a44)
    with at(0, 0, 0): floor(-2.2, 2.2, 0, 2.6, .18); [post(x, 2.3, .18, 5.6, .19) for x in (-1.9, 1.9)]; bx(-2.3, 2.3, 5.6, 6.0, 1.95, 2.6, 'plaster', T); lv() and bx(-2.3, 2.3, 5.6, 6.0, 0, 2.0, 'plaster', T, 'fk'); gable(-2.3, 2.3, -1.4, 2.6, 6.0, 1.2, .25, 0x9a5a44, wall=('plaster', T), along='z')
    lv() and balcony(-1.2, 1.2, 3.75, .9, T); lantern(-9.7, 2.6, -1) ; lantern(-7.75, 2.6, -1); lv() and rod((0, 5.6, 1.4), (0, 4.9, 1.4), .015, 'metal', IRON, 3); lantern(0, 4.7, 1.1, s=1.6); [pot(x, 2.9, 0, .3, .55, 0xe8e0d0, tall=.9, bloom=0xf4f0f0) for x in (-2.6, 2.6)]; ac(9.7, 0, -8, .8, .8, .8)


@model('house_h')
def house_h():
    """Spanish: an arcade of three arches, a garden wall with a gate, a chimney with a tiled cap."""
    base(-8, 6.5, -10, 0); walls(-8, 6.5, -10, 0, 0, 3.3, [dict(x=5.0, y=.7, w=1.4, h=1.9, k='grid', n=(2, 4), frame=0x5a3420, bars=1)], [dict(x=0, y=.1, w=3, h=2.3, k='slide', n=(2, 1)), W_(4)], [W_(0, 1, 1.2, 1.5, bars=1)], [W_(-2, 1, 1.2, 1.5, bars=1), W_(2, 1, 1.2, 1.5, bars=1)]) if lv() < 2 else walls(-8, 6.5, -10, 0, 0, 3.3, [dict(x=5.0, y=.7, w=1.4, h=1.9, k='grid', n=(2, 4), frame=0x5a3420, bars=1), dict(x=-1.6, y=.18, w=1.3, h=2.4, k='double', dc=0x5a3420), dict(x=-4.6, y=.7, w=1.6, h=1.8, k='grid', n=(3, 4), frame=0x5a3420), dict(x=1.3, y=.7, w=1.6, h=1.8, k='grid', n=(3, 4), frame=0x5a3420)], [dict(x=0, y=.1, w=3, h=2.3, k='slide', n=(2, 1)), W_(4)], [W_(0, 1, 1.2, 1.5, bars=1)], [W_(-2, 1, 1.2, 1.5, bars=1), W_(2, 1, 1.2, 1.5, bars=1)])
    with at(0, 0, 2.4): arches(-7.4, 2.6, 3, 1.75, 1.0, 3.1, .35, .55, 'plaster', WHITE, tint=1, cap=0xe8dcc6)
    for x, s in ((-7.4, -1), (2.6, 1)): qd(*([(x, 0, 2.4), (x, 0, 0), (x, 3.3, 0), (x, 3.1, 2.4)][::s]), 'plaster', WHITE, tint=1)
    floor(-7.4, 2.6, 0, 2.4, .18, 'stone', 0xb8664a); tiles((-7.8, 2.95, 2.9), (3.0, 2.95, 2.9), (3.0, 3.75, 0), (-7.8, 3.75, 0), ROOF); lv() and qd((-7.8, 2.85, 0), (3.0, 2.85, 0), (3.0, 2.85, 2.88), (-7.8, 2.85, 2.88), 'wood', 0x8a6242)
    hip(-8, 6.5, -10, 0, 3.3, 2.2, .6, ROOF); slab(3.4, 4.5, 3.6, 6.3, -4.6, -3.7, 'plaster', WHITE, .03, tint=1); hip(3.4, 4.5, -4.6, -3.7, 6.3, .35, .15, ROOF, edge=False)
    slab(6.5, 9.2, 0, 1.9, -.3, 0, 'plaster', WHITE, .04, tint=1) ; lv() and slab(6.5, 9.2, 1.9, 2.02, -.38, .08, 'tiles', ROOF, .03)
    [lantern(x, 2.3, 0, s=1.1) for x in (-3.05, .0)]; [pot(x, 2.9, 0, .25, .45, bloom=c) for x, c in ((-7.2, 0xe8507a), (-4.05, 0xf0b83a), (-.75, 0xe8507a), (2.4, 0xf0b83a))]


def gallery_flats(w, d, n, floors, col2, rail, pent=True):
    """A block with open galleries along the front, a stair at one end, doors and air conditioners."""
    H = floors * 2.95; X = [(-w / 2 + (i + .5) * w / n) for i in range(n)]
    for f in range(floors): facade(-w / 2, w / 2, f * 2.95, (f + 1) * 2.95, [o for i, x in enumerate(X) for o in (dict(x=x - w / n * .28, y=f * 2.95 + .14, w=.95, h=2.15, k='door', dc=col2, trim=None), dict(x=x + w / n * .14, y=f * 2.95 + .95, w=min(1.9, w / n * .42), h=1.25, k='slide', n=(2, 1)))], 'plaster', WHITE, 1)
    walls(-w / 2, w / 2, -d, 0, 0, H, None, [W_(x, f * 2.95 + 1, 1.3, 1.2, 'slide', n=(2, 1)) for x in X for f in range(floors)], [W_(0, f * 2.95 + 1, 1.4, 1.2, 'jal') for f in range(floors)], [W_(0, f * 2.95 + 1, 1.4, 1.2, 'jal') for f in range(floors)])
    for f in range(1, floors + 1): slab(-w / 2 - .1, w / 2 + .1, f * 2.95 - .16, f * 2.95 + .06, -.1 if f < floors else -d - .4, 1.75, 'concrete', T, .03)
    floor(-w / 2, w / 2, 0, 1.75, .12); 
    for i in range(n + 1): x = -w / 2 + .12 + i * (w - .24) / n; bx(x - .1, x + .1, 0, H - .1, 1.45, 1.65, 'plaster', T, 'tb')
    for f in range(1, floors): railing((-w / 2 + .1, f * 2.95 + .06, 1.62), (w / 2 - .1, f * 2.95 + .06, 1.62), 1.0, rail, .13)
    slab(-w / 2 - .3, w / 2 + .3, H + .06, H + .32, -d - .5, 1.95, 'plaster', col2, .03); qd((-w / 2, H + .325, 1.8), (w / 2, H + .325, 1.8), (w / 2, H + .325, -d), (-w / 2, H + .325, -d), 'concrete', 0xc8c4ba)
    with at(w / 2 + .1, 0, 0):  # the stair, a slab with steps
        for f in range(floors - 1):
            m = 14 if lv() == 2 else 5; s = 1 if f % 2 == 0 else -1
            for i in range(m): y = f * 2.95 + (i + 1) * 2.95 / m; z = (-.3 - i * 3.6 / m) if s > 0 else (-3.9 + i * 3.6 / m); bx(0, 1.5, y - .2, y, z - 3.6 / m, z + .02, 'concrete', 0xc8c2b6)
            rod((1.45, f * 2.95 + 1.0, 0 if s > 0 else -3.9), (1.45, (f + 1) * 2.95 + .95, -3.9 if s > 0 else 0), .03, 'metal', rail, 4)
        bx(0, 1.7, (floors - 1) * 2.95 - .16, (floors - 1) * 2.95 + .06, 0, 1.75, 'concrete', T)
    for i, x in enumerate(X):
        if lv() == 2: [cb(x + w / n * .14, f * 2.95 + .5, .12, .62, .4, .3, 'metal', 0xc8cac6, 'k') for f in range(floors) if hashy(i, f) < .6]; [pot(x + w / n * .4, 1.3, f * 2.95 + (.06 if f else .12), .16, .3, bloom=0xe8507a) for f in range(floors) if hashy(i, f, 2) < .35]; [cb(x - w / n * .28, f * 2.95 + 2.45, .06, .2, .12, .12, 'lamp', 0xffe0b0, 'k') for f in range(floors)]
    ac(-w * .25, H + .32, -d / 2, 1.4, 1, 1.2); ac(w * .2, H + .32, -d / 2, 1.4, 1, 1.2)


@model('flats_a')
def flats_a(): gallery_flats(22, 9, 5, 2, 0x2f7f86, 0xf0ece0)
@model('flats_b')
def flats_b(): gallery_flats(17, 11, 4, 3, 0xd87a5a, 0x2a3034)


# ---------------------------------------------------------------- gardens

def kidney(n, a=3.6, b=2.1): return [((a + .7 * math.cos(2 * t)) * math.cos(t), (b - .5 * math.cos(t)) * math.sin(t)) for t in np.linspace(0, TAU, n + 1)[:-1]]


def pool_at(P, rim=.45, deck=None):
    plan(P, .02, .12, 'pool', 0x4fc4d8, 't'); Q = [(x * (1 + rim / max(.1, math.hypot(x, z))), z * (1 + rim / max(.1, math.hypot(x, z)))) for x, z in P]; n = len(P); V = [(x, .2, z) for x, z in P] + [(x, .2, z) for x, z in Q] + [(x, .05, z) for x, z in P] + [(x, 0, z) for x, z in Q]
    a = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(P, P[1:] + P[:1])); F = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [((i + 1) % n, i, 2 * n + i, 2 * n + (i + 1) % n) for i in range(n)] + [(n + i, n + (i + 1) % n, 3 * n + (i + 1) % n, 3 * n + i) for i in range(n)]
    face('stone', 0xe8dfd0, V, F if a > 0 else [f[::-1] for f in F], smooth=30)


def lounger(x, z, ry=0, col=0xf4f0e6):
    if lv() == 0: return
    with at(x, 0, z, ry): bx(-.32, .32, .28, .34, -.9, .35, 'fabric', col); qd((-.32, .34, .35), (.32, .34, .35), (.32, .78, .95), (-.32, .78, .95), 'fabric', col, both=True); lv() == 2 and [rod((s * .3, 0, k), (s * .3, .3, k), .018, 'metal', 0xe8e8e4, 4) for s in (-1, 1) for k in (-.8, .3)]


@model('pool')
def pool():
    """A kidney-shaped pool with a stone rim, a ladder, loungers and a float. 9 x 6 m."""
    pool_at(kidney({2: 32, 1: 16, 0: 8}[lv()])); lounger(-2.6, -3.6, .2); lounger(-1.4, -3.7, .1); 
    if lv() == 2:
        [pipe([(3.6, .1, s * .22), (3.6, .8, s * .22), (4.1, .95, s * .22), (4.5, .8, s * .22), (4.5, .2, s * .22)], .02, 'chrome', 0xdadcde, 6) for s in (-1, 1)]; pipe([(-1 + math.cos(a) * .42, .17, .4 + math.sin(a) * .42) for a in np.linspace(0, TAU, 17)[:-1]], .11, 'paint', 0xf07aa0, 7, closed=True); cyl(.6, -3.7, .4, .45, .25, 10, 'paint', 0xf4f0e6); cyl(.6, -3.7, 0, .4, .03, 5, 'metal', STEEL)


@model('pool_cage', reach=1.6)
def pool_cage():
    """The screened enclosure a Florida pool lives in: 11 x 7 m of thin bronze bars with the pool inside. Its back wall is the house."""
    c = 0x4a4038; X, Z, H = 5.5, 7.0, 3.0; t = .035 if lv() == 2 else .05
    floor(-X, X, 0, Z, .08, 'stone', 0xd4c4aa)
    with at(0, .06, 3.6, 0, s=(.95, 1, .95)): pool_at(kidney({2: 28, 1: 14, 0: 8}[lv()], 3.5, 1.7))
    n = 8 if lv() == 2 else 4 if lv() == 1 else 2
    for i in range(n + 1): x = -X + 2 * X * i / n; bx(x - t, x + t, 0, H, Z - 2 * t, Z, 'metal', c, 'tb'); rod((x, H, Z), (x, H + 1.1, Z - 1.6), t, 'metal', c, 4); rod((x, H + 1.1, Z - 1.6), (x, H + 1.1, 0), t, 'metal', c, 4)
    for s in (-1, 1):
        for j in range(1, 5 if lv() == 2 else 3): z = Z * j / (5 if lv() == 2 else 3); bx(s * X - t, s * X + t, 0, H + (1.1 if z < Z - 1.6 else 1.1 * (Z - z) / 1.6), z - t, z + t, 'metal', c, 'tb')
        for y in (.9, H): bx(s * X - t, s * X + t, y - t, y + t, 0, Z, 'metal', c, 'fk')
    for y in (.9, H): bx(-X, X, y - t, y + t, Z - 2 * t, Z, 'metal', c, 'lr')
    for z in ((Z - 1.6, (Z - 1.6) / 2) if lv() else (Z - 1.6,)): bx(-X, X, H + 1.1 - t, H + 1.1 + t, z - t, z + t, 'metal', c, 'lr')
    with at(0, .08, 0): lounger(-4, 1.2, PI / 2 + .1); lounger(-4, 2.2, PI / 2 - .1, 0x7fb8c8); lv() == 2 and (cyl(4, 1.2, 0, .72, .04, 6, 'metal', 0xe0e0dc), cyl(4, 1.2, .7, .74, .5, 14, 'glass', 0x9ab4b8), [cb(4 + math.cos(a) * .9, .4, 1.2 + math.sin(a) * .9, .45, .06, .45, 'paint', 0xf0ede4) for a in (0, 1.6, 3.1, 4.7)])


@model('postbox')
def postbox():
    """A mailbox by the kerb on a wooden post, flag up."""
    bx(-.05, .05, 0, 1.05, -.05, .05, 'wood', 0x8a6242, 'b'); bx(-.05, .05, .9, 1.0, -.3, .3, 'wood', 0x8a6242); L = 8 if lv() == 2 else 4
    P = [(-.11, 1.02), (.11, 1.02), (.11, 1.16)] + [(math.cos(a) * .11, 1.16 + math.sin(a) * .11) for a in np.linspace(0, PI, L + 1)[1:-1]] + [(-.11, 1.16)]; poly(P, -.27, .27, 'metal', 0xd8dad8, back=True, tint=1); lv() and bx(.115, .125, 1.12, 1.34, .02, .06, 'paint', 0xc8302c)


def boards(n, w, h, t, col, tip, gap, rails=(.3, .8), rk='wood', seed=0):
    p = w / n
    for i in range(n):
        x = -w / 2 + p * (i + .5); a = p * (1 - gap) / 2; c = shade(col, .9 + .18 * hashy(i, seed)); H = h * (.985 + .03 * hashy(i, seed, 2))
        if tip and lv(): poly([(x - a, .04), (x + a, .04), (x + a, H - a), (x, H), (x - a, H - a)], -t / 2, t / 2, 'wood', c, back=True)
        else: bx(x - a, x + a, .04, H, -t / 2, t / 2, 'wood', c, 'b')
    lv() and [bx(-w / 2, w / 2, h * r - .04, h * r + .04, -t / 2 - .035, -t / 2, 'wood', shade(col, .9), 'f') for r in rails]


@model('picket')
def picket(): boards({2: 20, 1: 10, 0: 5}[lv()], 2.5, 1.0, .022, 0xf4f0e6, True, .38); bx(-1.3, -1.2, 0, 1.1, -.09, .01, 'wood', 0xf4f0e6, 'b')
@model('board_fence')
def board_fence(): boards({2: 18, 1: 6, 0: 1}[lv()], 2.5, 1.85, .022, 0xa8845c, False, .05 if lv() else 0, (.18, .85)); bx(-1.31, -1.19, 0, 1.95, -.12, .0, 'wood', 0x8a6a48, 'b')
@model('garden_wall')
def garden_wall(): slab(-1.25, 1.25, 0, 1.3, -.1, .1, 'plaster', 0xf0e8d8, .02, 'b', tint=1); slab(-1.28, 1.28, 1.3, 1.4, -.15, .15, 'concrete', T, .02); slab(-1.32, -1.02, 0, 1.55, -.16, .16, 'plaster', 0xf0e8d8, .02, 'b', tint=1); lv() and slab(-1.37, -.97, 1.55, 1.65, -.2, .2, 'concrete', T, .02)


@model('shed')
def shed():
    """A garden shed with a mower beside it."""
    walls(-1.5, 1.5, -2.2, 0, 0, 2.0, [dict(x=-.3, w=1.3, h=1.8, k='double', dc=0xe8e2d4)], [], [W_(0, 1.1, .7, .6)], [], 'wood', 0xa8bcae, 1); gable(-1.5, 1.5, -2.2, 0, 2.0, .7, .2, 0x6a5a50, kind='wood', wall=('wood', 0xa8bcae), along='z', wt=1)
    if lv(): cb(2.2, .1, -.5, .5, .2, .7, 'paint', 0xc8302c); cb(2.2, .3, -.6, .3, .2, .35, 'metal', 0x2a2c30); [cyl(0, 0, 0, 0, 0, 3, 'rubber', DARK) for _ in ()]; rod((2.0, .3, -.8), (2.0, 1.0, -1.4), .015, 'metal', STEEL, 4); rod((2.4, .3, -.8), (2.4, 1.0, -1.4), .015, 'metal', STEEL, 4); rod((2.0, 1.0, -1.4), (2.4, 1.0, -1.4), .02, 'rubber', DARK, 4)


@model('swing')
def swing():
    """Swings and a slide on an A-frame."""
    c = 0xd8483a; n = 6 if lv() == 2 else 4
    for s in (-1, 1): [rod((s * 1.7, 2.1, 0), (s * 1.95, 0, k), .035, 'metal', c, n) for k in (-1, 1)]
    rod((-1.7, 2.1, 0), (1.7, 2.1, 0), .04, 'metal', c, n)
    if lv(): [([rod((x + q, 2.1, 0), (x + q, .5, .15 * s), .008, 'metal', STEEL, 3) for q in (-.2, .2)], cb(x, .48, .15 * s, .46, .03, .2, 'rubber', 0x2f5fa8)) for x, s in ((-1.0, 1), (-.2, -2))]
    loft([[(.9 + q, 1.35 * (1 - t) ** 1.2 + .22 + e, .1 + t * 2.2) for q, e in ((-.26, .12), (-.24, 0), (.24, 0), (.26, .12))] for t in np.linspace(0, 1, 7 if lv() == 2 else 3)], 'paint', 0xe8c03a, closed=False, caps=False); loft([[(.9 + q, 1.35 * (1 - t) ** 1.2 + .20 + e, .1 + t * 2.2) for q, e in ((.26, .12), (.24, 0), (-.24, 0), (-.26, .12))] for t in np.linspace(0, 1, 7 if lv() == 2 else 3)], 'paint', 0xe8c03a, closed=False, caps=False)


@model('hoop')
def hoop():
    """A basketball hoop at the end of a drive, facing +z."""
    pipe([(0, 0, -.6), (0, 2.6, -.6), (0, 3.2, 0)], .05, 'metal', 0x2f3236, 6 if lv() == 2 else 3); bx(-.6, .6, 2.9, 3.75, 0, .04, 'paint', 0xf0f0ec); 
    if lv(): bars(-.25, .25, 3.05, 3.42, .041, .046, 1, 1, .04, 'paint', 0xd8482a); pipe([(math.cos(a) * .23, 3.05, .3 + math.sin(a) * .23) for a in np.linspace(0, TAU, 13)[:-1]], .012, 'metal', 0xe0502a, 4, closed=True)


@model('boat_trailer')
def boat_trailer():
    """A runabout with an outboard on its trailer."""
    n = 7 if lv() == 2 else 5; R = []
    for t in np.linspace(0, 1, 9 if lv() == 2 else 4): w = 1.0 * (1 - t ** 3.2) + .02; z = -2.4 + t * 5; k = .62 + .5 * t * t; R.append([(math.cos(a) * w * (1 if abs(math.cos(a)) > .99 else .92), k + .72 - abs(math.sin(a)) ** .7 * (.72 - .35 * t * t), z) for a in np.linspace(0, PI, n)][::-1])
    loft(R, 'paint', 0xf4f2ec, closed=False, caps=False, tint=1); face('paint', WHITE, R[0], [tuple(range(n))[::-1]], tint=1); loft([[(x * .93, y + .01, z) for x, y, z in (q[0], q[-1])] for q in R], 'deck', 0xd8d0c0, closed=False, caps=False)
    if lv(): qd((-.7, 1.4, .8), (.7, 1.4, .8), (.6, 1.8, .4), (-.6, 1.8, .4), 'glass', 0x4a5a60, both=True); cb(0, 1.35, -.7, 1.3, .35, .5, 'fabric', 0x3a6a8a); cb(0, .75, -2.62, .32, .95, .4, 'paint', 0x26282c); rod((0, .75, -2.7), (0, .4, -2.7), .06, 'metal', 0x26282c, 5)
    bx(-.05, .05, .42, .5, -2, 3.4, 'metal', STEEL); [bx(-.9, .9, .4, .46, z, z + .08, 'metal', STEEL) for z in (-1.4, .6)]
    for s in (-1, 1):
        with at(s * 1.05, .3, -.6, 0, 0, -PI / 2): turn([(.27, -.09), (.3, -.05), (.3, .05), (.27, .09)], 12 if lv() == 2 else 6, 'rubber', 0x1c1d20, cap='tb')


# ---------------------------------------------------------------- public buildings

@model('mall', reach=1.6)
def mall():
    """A strip mall: six shops behind an arcade with a tiled mansard, a corner tower. 46 m."""
    n = 6; W = 23; col = WHITE; K = [dict(dc=0xc8302c), {}, {}, {}, {}, {}]
    items = []
    for i in range(n): x = -W + 7.0 * i + 4.2 + (4 if i else 0) * 0; items += [dict(x=x - 1.35, y=.45, w=3.2, h=2.45, k='shop', frame=0xb8bcc0, n=(2, 1), bays=(2, 1), transom=0), dict(x=x + 1.6, w=1.9, h=2.9, k='glassdoor', light=.6, frame=0xb8bcc0)]
    facade(-W, W, 0, 5.4, items, 'plaster', WHITE, 1); walls(-W, W, -14, 0, 0, 5.4, None, [dict(x=-W + 7 * i + 4, y=.1, w=1.1, h=2.2, k='door', dc=0x7a7e80, dk='metal') for i in range(n)], [], []); parapet(-W, W, -14, 0, 4.6, .8, .25, 'plaster', WHITE, tint=1)
    floor(-W, W, 0, 3.3, .15); [post(x, 3.0, .15, 3.4, .2, T, True) for x in np.linspace(-W + .5, W - .5, 8)]; bx(-W, W, 3.3, 3.65, 2.8, 3.2, 'plaster', T); lv() and qd((-W, 3.3, 0), (W, 3.3, 0), (W, 3.3, 2.8), (-W, 3.3, 2.8), 'wood', 0xe0d8c8)
    tiles((-W - .4, 4.65, 3.7), (W + .4, 4.65, 3.7), (W + .4, 6.2, 1.2), (-W - .4, 6.2, 1.2), 0xa8553a); bx(-W, W, 3.65, 4.65, 3.1, 3.3, 'plaster', 0xf0e6d4, 'k'); tiles((W + .4, 5.2, .4), (-W - .4, 5.2, .4), (-W - .4, 6.2, 1.2), (W + .4, 6.2, 1.2), 0xa8553a, eave=False)
    lv() and [cb(x, 3.26, 1.5, 1.2, .05, .2, 'lamp', 0xfff0d8, 't') for x in np.linspace(-W + 3, W - 3, 7)]
    for x in np.linspace(-W + 4.2, -W + 39.2, 6): lv() and signbox(x - 2.6, x + 2.6, 3.72, 4.62, 3.28, .14, 'metal', 0x26282c)
    with at(W - 1.6, 0, 1.6): slab(-2.4, 2.4, 0, 8.2, -2, 2, 'plaster', WHITE, .04, 'b', tint=1); hip(-2.4, 2.4, -2, 2, 8.2, 1.6, .5, 0xa8553a); lv() == 2 and [arches(-1.0, 1.0, 1, 5.6, .9, 7.4, .12, .5, 'plaster', T, z=2.12, y0=4.6)]; lv() and [bx(-.75, .75, 4.7, 7.0, 2.0, 2.02, 'glass', 0x2a3438, 'k')]
    ac(-15, 4.6, -7, 2, 1.2, 1.6); ac(-3, 4.6, -8, 2, 1.2, 1.6); ac(10, 4.6, -7, 2, 1.2, 1.6); vent(4, 4.6, -4, 1)
    if lv() == 2: [cb(-W + 7 * i + 6.9, .15, .5, .5, .85, .5, 'paint', c) for i, c in enumerate((0xc8302c, 0x2f6fa8, 0x3a8f5a))]; [bx(x, x + 1.4, .55, .6, .3, .7, 'wood', 0x8a5a38) for x in (-8.6, 12.4)]; [bx(x + q, x + q + .06, .15, .55, .35, .65, 'metal', IRON) for x in (-8.6, 12.4) for q in (.1, 1.2)]


@model('gas', reach=1.6)
def gas():
    """A petrol station: a wide canopy on four columns over two islands, a glass kiosk behind."""
    slab(-9, 9, 4.9, 5.75, -4.2, 4.2, 'paint', 0xf4f2ec, .05); lv() and (bx(-9.05, 9.05, 5.05, 5.3, -4.25, 4.25, 'sign', 0xf06a24, 'tb'), bx(-9.05, 9.05, 5.36, 5.42, -4.25, 4.25, 'neon', 0xffa04a, 'tb'), [cb(x, 4.86, z, .9, .05, .5, 'lamp', 0xf6f8ff, 't') for x in (-6.5, -2.2, 2.2, 6.5) for z in (-2, 2)])
    for x in (-5, 5):
        slab(x - 2.6, x + 2.6, 0, .18, -.7, .7, 'concrete', 0xc4bcae, .03, 'b')
        for s in (-1, 1):
            slab(x + s * 1.9 - .2, x + s * 1.9 + .2, 0, 4.9, -.2, .2, 'paint', 0xf0eee8, .03, 'tb'); cb(x + s * .75, .18, 0, .85, 1.75, .5, 'paint', 0xf4f2ec); 
            if lv(): cb(x + s * .75, 1.93, 0, .95, .4, .55, 'sign', 0xf06a24); [bx(x + s * .75 - .3, x + s * .75 + .3, 1.25, 1.65, z - .01, z + .01, 'glass', 0x26343a) for z in (.25, -.25)]; [pipe([(x + s * 1.2, 1.4, z), (x + s * 1.32, .7, z * 1.2), (x + s * 1.22, .5, z), (x + s * 1.2, 1.1, z)], .02, 'rubber', DARK, 5 if lv() == 2 else 3) for z in (.16, -.16)]
        lv() and [cyl(x + s * 2.45, z, .18, 1.0, .06, 6, 'paint', 0xe8b83a) for s in (-1, 1) for z in (-.45, .45)]
    with at(0, 0, -9): facade(-8, 8, 0, 4.0, [dict(x=-4.2, y=.4, w=5.6, h=2.4, k='shop', frame=0xc0c4c6, n=(4, 1), bays=(3, 1), transom=0), dict(x=.2, w=2, h=2.8, k='glassdoor', light=.5, frame=0xc0c4c6), dict(x=4.6, y=.4, w=5.0, h=2.4, k='shop', frame=0xc0c4c6, n=(4, 1), bays=(3, 1), transom=0)], 'plaster', WHITE); slab(-8.2, 8.2, 3.05, 3.95, 0, 1.4, 'paint', 0xf4f2ec, .03, 'k'); lv() and bx(-8.24, 8.24, 3.2, 3.45, .0, 1.44, 'sign', 0xf06a24, 'ktb'); signbox(-3, 3, 3.98, 5.1, .9, .2, 'metal', 0x2a2c32); floor(-8.2, 8.2, 0, 1.6, .15)
    walls(-8, 8, -17, -9, 0, 4.0, None, [dict(x=3, y=.05, w=1, h=2.2, k='door', dc=0x7a7e80, dk='metal')], [W_(0, 1.6, 2.2, .9, 'jal')], []); parapet(-8, 8, -17, -9, 3.5, .5, .2, 'plaster', WHITE); ac(-3, 3.5, -13, 1.6, 1.1, 1.3); ac(4, 3.5, -14, 1.6, 1.1, 1.3)
    if lv(): cb(-7.2, .15, -8.4, 1.3, 1.0, .7, 'metal', 0xeef2f4); cb(6.4, .15, -8.5, .9, 1.8, .7, 'sign', 0x2f6fc8); cb(7.4, .15, -8.5, .9, 1.8, .7, 'sign', 0xc8302c)


@model('pylon')
def pylon():
    """A tall roadside sign: two posts, a big box and a row of prices. Pictures hang on both faces, 6.4 x 1.2 at y 6.9."""
    [bx(x - .14, x + .14, 0, 8.4, -.14, .14, 'metal', 0x8a8f94, 'b') for x in (-2.2, 2.2)]; signbox(-3.2, 3.2, 6.9, 8.1, -.2, .4, 'metal', 0x2a2c32)
    signbox(-2.4, 2.4, 4.6, 6.4, -.15, .3, 'metal', 0x2a2c32); 
    for z, r in ((.15, 0), (-.15, PI)):
        with at(0, 0, 0, r):
            for i, (w, p) in enumerate((('REGULAR', '1.09'), ('SUPER', '1.24'), ('DIESEL', '1.05'))): y = 6.05 - i * .56; bx(-2.3, 2.3, y - .24, y + .24, .16, .17, 'sign', [0xf4f0e6, 0xf6e0a0, 0xd8ecd8][i], 'k'); words(w, .3, 'paint', 0x24262c, -1.1, y, .17, .01, res=1); words(p, .42, 'paint', 0xb0201c, 1.35, y, .17, .01, res=1)
    slab(-3.2, 3.2, 0, .6, -.6, .6, 'brick', 0xa0563e, .02)


@model('church', reach=1.6)
def church():
    """A mission church: curved gable, bell tower, round window, heavy doors. 16 m wide, 26 deep."""
    W = 7; h = 7
    walls(-W, W, -24, 0, 0, h, [dict(x=0, y=.3, w=2.4, h=3.4, k='double', dc=0x5a3420, light=.8, trim=T, tw=.3)], [], [dict(x=-9 + i * 4.6, y=2, w=1.1, h=3.2, k='grid', n=(2, 5), trim=T) for i in range(5)], [dict(x=-9 + i * 4.6, y=2, w=1.1, h=3.2, k='grid', n=(2, 5), trim=T) for i in range(5)])
    P = [(-W, h), (W, h), (W, h + .5)] + [(W * (1 - .45 * t), h + .5 + 1.5 * math.sin(t * PI / 2)) for t in (.25, .5, .75, 1)] + [(math.cos(a) * W * .5, h + 2.0 + math.sin(a) * 2.0) for a in np.linspace(.1, PI - .1, 9 if lv() else 3)] + [(-W * (1 - .45 * t), h + .5 + 1.5 * math.sin(t * PI / 2)) for t in (1, .75, .5, .25)] + [(-W, h + .5)]; poly(P, -.5, 0, 'plaster', WHITE, back=True, tint=1); lv() == 2 and pipe([(x, y + .04, -.25) for x, y in P[2:]], .2, 'concrete', T, 6)
    gable(-W, W, -24, -.5, h, 3.0, .5, ROOF, wall=('plaster', WHITE), along='z', wt=1)
    if lv():
        with at(0, 6.6, 0): pipe([(math.cos(a) * 1.0, math.sin(a) * 1.0, .02) for a in np.linspace(0, TAU, 21 if lv() == 2 else 9)[:-1]], .12, 'concrete', T, 6, closed=True); face('room', 0x283038, [(math.cos(a) * .95, math.sin(a) * .95, .01) for a in np.linspace(0, TAU, 21 if lv() == 2 else 9)[:-1]], [tuple(range(20 if lv() == 2 else 8))], [(.5 + math.cos(a) * .45, .5 + math.sin(a) * .45) for a in np.linspace(0, TAU, 21 if lv() == 2 else 9)[:-1]]); lv() == 2 and [rod((0, 0, .04), (math.cos(a), math.sin(a), .04), .03, 'concrete', T, 4) for a in np.arange(0, TAU, PI / 4)]
        rod((0, h + 3.9, -.25), (0, h + 5.6, -.25), .06, 'metal', IRON, 5); rod((-.5, h + 5.0, -.25), (.5, h + 5.0, -.25), .06, 'metal', IRON, 5)
    with at(W + 1.8, 0, -1.6):  # bell tower
        slab(-1.8, 1.8, 0, 10.5, -1.6, 1.6, 'plaster', WHITE, .05, 'b', tint=1); slab(-2.0, 2.0, 10.4, 10.7, -1.8, 1.8, 'concrete', T, .04)
        for r in range(4):
            with at(0, 0, 0, r * PI / 2): arches(-1.6, 1.6, 1, 12.3, .8, 13.9, .35, .8, 'plaster', WHITE, z=1.6, y0=10.7, tint=1, ends=.75)
        hip(-1.6, 1.6, -1.6, 1.6, 13.9, 1.4, .4, ROOF); lv() and (turn([(.55, 11.6), (.42, 11.9), (.32, 12.5), (.1, 12.7)], 12 if lv() == 2 else 6, 'metal', 0xb08a4a, cap='tb'), rod((0, 15.3, 0), (0, 16.5, 0), .05, 'metal', IRON, 4), rod((-.4, 16.1, 0), (.4, 16.1, 0), .05, 'metal', IRON, 4))
    for i in range(3 if lv() else 1): slab(-3 + i * .0, 3, 0, .3 - i * .1, i * .4, .4 + i * .4, 'concrete', 0xc8c0b0, .02, 'bk')


@model('school', reach=1.6)
def school():
    """A school: two classroom wings of long windows, a glazed entrance under a canopy, a flag. 56 m."""
    for x0, x1 in ((-28, -6), (6, 28)):
        c = (x0 + x1) / 2; walls(x0, x1, -12, 0, 0, 4.0, [dict(x=-8.2 + i * 5.45, y=1.0, w=4.6, h=2.0, k='slide', n=(4, 2), bays=(3, 1), frame=0x3a6f8a) for i in range(4)], [dict(x=-8.2 + i * 5.45, y=1.0, w=4.6, h=2.0, k='slide', n=(4, 2), bays=(3, 1), frame=0x3a6f8a) for i in range(4)], [], [], 'brick', 0xc08a66, 0)
        slab(x0 - .6, x1 + .6, 4.0, 4.35, -12.8, 1.4, 'concrete', T, .04); ac(c - 5, 4.35, -6, 2, 1.1, 1.6); ac(c + 5, 4.35, -6, 2, 1.1, 1.6); lv() and [bx(q - .06, q + .06, 0, 4.0, 1.2, 1.3, 'metal', 0x3a6f8a, 'tb') for q in np.linspace(x0, x1, 5)]
    walls(-6, 6, -14, 1.5, 0, 6.2, [dict(x=0, y=.05, w=8, h=3.2, k='shop', n=(6, 1), bays=(5, 1), frame=0x3a6f8a, transom=.8)], [], [], [], 'plaster', WHITE, 1); parapet(-6, 6, -14, 1.5, 5.6, .6, .25, 'plaster', WHITE, tint=1)
    slab(-5, 5, 3.5, 3.75, 1.5, 6, 'concrete', T, .04); [post(x, 5.6, 0, 3.5, .12, 0x3a6f8a) for x in (-4.5, 4.5)]; words('PALMETTO', .8, 'metal', 0x2a4a5e, 0, 5.2, 1.5, .1); words('ELEMENTARY SCHOOL', .42, 'metal', 0x2a4a5e, 0, 4.35, 1.5, .08); floor(-6, 6, 1.5, 6.4, .12)
    cyl(9, 5, 0, 11, .07, 8 if lv() == 2 else 4, 'metal', 0xd8dadc, .04); lv() and (ball(9, 11.08, 5, .12, 'chrome', 0xd8b04a, 7, 5), loft([[(9.05 + t * 2.6, 10.8 - q * 1.5 - t * .12, 5 + math.sin(t * 6) * .16) for q in (0, .33, .66, 1)][::1] for t in np.linspace(0, 1, 9 if lv() == 2 else 4)], 'fabric', 0xf08a3a, closed=False, caps=False), loft([[(9.05 + t * 2.6, 10.8 - q * 1.5 - t * .12, 4.99 + math.sin(t * 6) * .16) for q in (1, .66, .33, 0)] for t in np.linspace(0, 1, 9 if lv() == 2 else 4)], 'fabric', 0xf08a3a, closed=False, caps=False))


@model('school_bus', reach=.6)
def school_bus():
    c = 0xf0a81c; n = 5 if lv() == 2 else 3; S = [(-1.2, .55), (-1.22, 1.6), (-1.18, 2.6)] + [(-math.cos(a) * 1.12, 2.7 + math.sin(a) * .28) for a in np.linspace(.2, PI - .2, n)] + [(1.18, 2.6), (1.22, 1.6), (1.2, .55)]
    R = [[(x, y, z) for x, y in S[::-1]] for z in (-4.9, 3.0)]; loft(R, 'paint', c, smooth=40); loft([[(x * k, y, z) for x, y in ((1.1, .55), (1.1, 1.35), (.9, 1.55), (-.9, 1.55), (-1.1, 1.35), (-1.1, .55))] for z, k in ((3.0, 1), (4.3, .92))], 'paint', c)
    qd((-1.05, 1.62, 3.02), (1.05, 1.62, 3.02), (1.0, 2.5, 3.02), (-1.0, 2.5, 3.02), 'glass', 0x26343a); [qd(*([(s * 1.225, 1.75, z + .72), (s * 1.225, 1.75, z), (s * 1.2, 2.4, z), (s * 1.2, 2.4, z + .72)][::s]), 'glass', 0x26343a) for s in (-1, 1) for z in np.arange(-4.7, 2.2, .86 if lv() else 1.8)]
    lv() and ([bx(s * 1.21, s * 1.235, y, y + .06, -4.9, 3.0, 'paint', 0x1c1c1e) for s in (-1, 1) for y in (1.0, 1.45)], [cb(q, 1.0, 4.28, .2, .2, .06, 'lamp', 0xfff2d8) for q in (-.75, .75)], bx(-1.1, 1.1, .5, .75, 4.25, 4.4, 'metal', 0x1c1c1e), bx(-1.15, 1.15, .5, .75, -5.0, -4.88, 'metal', 0x1c1c1e), words('SCHOOL BUS', .28, 'paint', 0x1c1c1e, 0, 2.66, 3.03, .01))
    for z in (3.3, -3.0):
        for s in (-1, 1):
            with at(s * 1.05, .5, z, 0 if s > 0 else PI):
                with at(0, 0, 0, 0, 0, -PI / 2): turn([(.46, -.15), (.5, -.1), (.5, .1), (.46, .15)], 14 if lv() == 2 else 7, 'rubber', 0x1c1d20, cap='tb'); lv() and turn([(.28, .16), (.2, .12)], 10, 'metal', 0xc8c8c4)


@model('water_tower')
def water_tower():
    """A town water tower, 34 m: a bulb on a single stem with a flared foot."""
    n = {2: 28, 1: 14, 0: 8}[lv()]; turn([(4.2, 0), (2.6, 2.4), (1.7, 6), (1.5, 14), (1.7, 21), (2.8, 24), (5.2, 26.2), (6.6, 28.6), (6.7, 30.4), (5.6, 32.6), (3.4, 34), (.01, 34.7)], n, 'paint', 0xdfe9ec, smooth=80); lv() and (turn([(6.72, 28.9), (6.76, 30.1)], n, 'paint', 0x2f8fa0, cap=''), pipe([(math.cos(a) * 2.2, 34.9, math.sin(a) * 2.2) for a in np.linspace(0, TAU, n + 1)[:-1]], .05, 'metal', 0xe8eaea, 4, closed=True), [rod((math.cos(a) * 2.2, 34.2, math.sin(a) * 2.2), (math.cos(a) * 2.2, 34.9, math.sin(a) * 2.2), .04, 'metal', 0xe8eaea, 3) for a in np.linspace(0, TAU, 9)[:-1]], ball(0, 35.1, 0, .25, 'neon', 0xff3a2a, 6, 4))
    lv() == 2 and opening(dict(x=0, y=0, w=1, h=2.1, k='void'), ('paint', WHITE, 0)); lv() and cb(0, 0, 4.0, 1.1, 2.1, .6, 'metal', 0x9ab0b6)


@model('screen')
def screen():
    """A drive-in screen 22 m wide on a timber and steel frame, its face at z = 0 from y 4 to 15."""
    slab(-11, 11, 4, 15.4, -.5, -.02, 'paint', 0xf4f2ee, .04); lv() and [bx(-11.2, 11.2, y, y + .22, -.6, .05, 'metal', 0xd8574a) for y in (3.85, 15.3)]
    for x in np.linspace(-10, 10, 6 if lv() == 2 else 4): rod((x, 0, -.6), (x, 15.2, -.6), .16, 'metal', 0x7a7f84, 4); rod((x, 0, -7), (x, 13, -.7), .14, 'metal', 0x7a7f84, 4); lv() and rod((x, 0, -.6), (x, 6.2, -4), .08, 'metal', 0x7a7f84, 4)
    lv() == 2 and [rod((-10, y, -.8), (10, y, -.8), .07, 'metal', 0x7a7f84, 4) for y in (2, 6, 10)]


@model('mobile_home')
def mobile_home():
    """A trailer home: ribbed sides, an awning, steps, a skirt of lattice. Long side to the front, 15 m."""
    bx(-7.5, 7.5, 0, .6, -3.8, -.05, 'wood', 0xb8b0a0, 'tb'); walls(-7.5, 7.5, -3.9, 0, .6, 3.2, [dict(x=.4, y=.75, w=.95, h=2.0, k='door', dc=0xe8e4da), W_(-4.6, 1.5, 1.8, 1.1, 'jal'), W_(3.6, 1.5, 1.8, 1.1, 'jal'), W_(6.2, 1.7, .9, .8, 'jal')], [W_(-3, 1.5, 1.4, 1, 'jal'), W_(3, 1.5, 1.4, 1, 'jal')], [W_(0, 1.5, 1.8, 1.0, 'jal')], [W_(0, 1.5, 1.8, 1.0, 'jal')], 'paint', WHITE, 1)
    lv() and [bx(-7.52, 7.52, y, y + .03, -3.92, .02, 'metal', c, 'tb') for y, c in ((1.25, 0x3f8f9a), (1.32, 0xf4f2ea), (2.85, 0xc8ccc8))]
    plan([(-7.7, .15), (7.7, .15), (7.7, -4.05), (-7.7, -4.05)], 3.2, 3.32, 'metal', 0xe0e2de)
    for i in range(3): bx(-.3, 1.1, 0, .55 - i * .18, .1 + i * .28, .38 + i * .28, 'concrete', 0xc0b8aa, 'bk')
    qd((-2.4, 2.6, 2.9), (3.6, 2.6, 2.9), (3.6, 3.15, 0), (-2.4, 3.15, 0), 'metal', 0xe8e4d8, both=True); [bx(x - .03, x + .03, 0, 2.62, 2.8, 2.86, 'metal', 0xe8e8e4, 'tb') for x in (-2.3, .6, 3.5)]; lv() == 2 and (lounger(-1.4, 1.6, 1.4, 0x7fb8a8), pot(2.9, 1.0, 0, .22, .4, bloom=0xe8507a), pot(-2.0, .5, 0, .22, .4, bloom=0xf0b83a))
    ac(-6, 3.32, -2, .9, .6, .9); lv() and rod((5, 3.3, -2), (5, 5.0, -2), .02, 'metal', STEEL, 3)


@model('flamingo', reach=.3)
def flamingo():
    """A plastic flamingo on two wires. Every third lawn has some."""
    P = 0xf07a9a; ball(0, .62, 0, .17, 'paint', P, 8 if lv() == 2 else 5, 5, (.75, .8, 1.35)); pipe([(0, .68, .16), (0, .84, .30), (0, 1.0, .24), (0, 1.06, .30)], lambda t: .045 - .02 * t, 'paint', P, 6 if lv() == 2 else 3); rod((0, 1.06, .30), (0, .98, .40), .022, 'paint', 0x2a2426, 4, .004); lv() and [rod((x, 0, 0), (x, .5, 0), .008, 'metal', 0x9a9a98, 3) for x in (-.05, .05)]


@model('trash', reach=.3)
def trash():
    """Two bins put out by the kerb."""
    for x, c in ((-.38, 0x2f5a46), (.38, 0x2f4a72)): loft([[(x - .24, .06, .24), (x + .24, .06, .24), (x + .24, .06, -.24), (x - .24, .06, -.24)][::-1], [(x - .30, .98, .32), (x + .30, .98, .32), (x + .30, .98, -.30), (x - .30, .98, -.30)][::-1]], 'rubber', c, smooth=20); slab(x - .32, x + .32, .98, 1.06, -.33, .35, 'rubber', shade(c, 1.15), .02); lv() and rod((x - .26, .1, -.28), (x + .26, .1, -.28), .1, 'rubber', DARK, 7, cap=True)
