"""Everything that floats, swims or flies round the Keys. Bow towards +z, the water at y = 0. Part of city_keys.py."""
from city_keys_kit import *
from city_keys_road import pelican, SH, SK, CON, OLD, RUST, legs

HULLW, NAVYH, TEAK = ('paint', 0xf4f2ea), ('paint', 0x1f3a5c), ('deck', 0xc09a68); TINTED = ('paint', 0xffffff, 1.0); CANVAS = ('fabric', 0xf3eedf)


def motor(x, y, z, k=1.0, col=0x2a2d33):
    with at(x, y, z, 0, k): cb(0, .25, 0, .46, .62, .62, ('paint', col)); bx(-.18, .18, .86, .96, -.26, .24, ('paint', col)); cb(0, -.75, .06, .22, 1.0, .34, ('paint', shade(col, 1.3)))


def screen(w, y, z, h=.5, rake=.35, side=.8):
    """A windscreen: a front pane and two at the sides, leaning back."""
    G = ('glass', 0x9fc0c8); a, b = w / 2, w / 2 - .08; q((-a, y, z), (a, y, z), (b, y + h, z - rake), (-b, y + h, z - rake), G, both=True); [q((s * a, y, z), (s * a, y, z - side), (s * b, y + h * .8, z - side), (s * b, y + h, z - rake), G, both=True) for s in (-1, 1)]
    if LV.now: [bar(p, r, .03, .03, STEEL, caps=False) for p, r in (((-a, y, z), (-b, y + h, z - rake)), ((a, y, z), (b, y + h, z - rake)), ((-b, y + h, z - rake), (b, y + h, z - rake)))]


def cleats(deck, zs):
    if LV.now == 2:
        for z in zs: w, y = deck(z); [bx(s * (w - .18) - .03, s * (w - .18) + .03, y + .02, y + .07, z - .11, z + .11, STEEL) for s in (-1, 1)]


def side_rail(deck, z0, z1, n, h=.62, m=STEEL, inset=.08):
    if LV.now == 0: return
    for s in (-1, 1):
        P = [(s * max(.03, deck(z)[0] - inset), deck(z)[1] + h, z) for z in np.linspace(z0, z1, n)]; pipe(P, .018, m, 5 if LV.now == 2 else 3); [bar((p[0], p[1] - h, p[2]), p, .022, .022, m, caps=False) for p in P]


@model('skiff')
def skiff():  # a flats boat: poling platform, one fisherman
    d = hull(5.6, 2.1, .55, TINTED, deck=('paint', 0xe4e2d8), sheer=.18, draft=.28, bow=2.2); cb(0, .56, -.2, .75, .85, .7, HULLW); screen(.7, 1.4, .12, .3, .1, .3); cb(0, .56, -.95, .8, .5, .45, ('fabric', 0xeae4d4)); motor(0, .35, -3.0, .9)
    if LV.now: [bar((x, .6, z), (x * .8, 1.75, -2.35), .035, .035, STEEL, caps=False) for x in (-.6, .6) for z in (-2.7, -2.0)]; bx(-.55, .55, 1.75, 1.8, -2.75, -1.95, TEAK); man(.0, .58, 1.35, .3, 'cast', SH[0], 0x9a8a68, SK[0], 0xe8dcc0); man(0, .58, -.75, 0, 'helm', SH[2], 0x4a5a70, SK[1], 0x2f5f86); cleats(d, (2.1, -2.2)); cb(.45, .58, .75, .5, .35, .35, WHITE); pipe([(-.9, .7, -2.0), (-.95, .8, 0), (-.8, .95, 2.4)], .02, ('paint', 0xe0c060), 4)


@model('console')
def console():  # an open fishing boat with a hard top and rods standing in it
    d = hull(8.4, 2.7, .85, TINTED, stripe=NAVYH, sheer=.45, draft=.4, bow=2.1, bulwark=.30); y = .55; cb(0, y, -.1, 1.0, 1.05, 1.1, HULLW); screen(.95, y + 1.05, .42, .55, .15, .7); cb(0, y, -1.4, 1.1, .85, .55, ('fabric', 0xeae4d4)); [bar((x, y, z), (x * .95, 2.65, z + .05), .05, .05, STEEL, caps=False) for x in (-.62, .62) for z in (.45, -1.2)]; bx(-1.0, 1.0, 2.65, 2.74, -1.7, .9, HULLW); [motor(x, .45, -4.45, 1.0, 0x2a2d33) for x in (-.4, .4)]
    if LV.now: [rod((x, 2.7, -1.65), (x * 1.2, 4.6, -2.5), .012, IRON, 3) for x in (-.8, -.4, 0, .4, .8)]; man(0, y, -.9, 0, 'helm', SH[4], 0xc8b898, SK[0], 0xf0ece0); man(-.7, y, -2.9, 2.6, 'cast', SH[3], 0x3a4a60, SK[2]); cb(0, y, 1.6, 1.2, .4, 1.1, ('fabric', 0xeae4d4)); side_rail(d, 1.2, 4.0, 4, .28); cleats(d, (3.0, -3.4)); cb(.0, 2.74, -.5, .4, .16, .4, HULLW); [cb(s * .9, 2.66, .85, .08, .06, .06, ('lamp', 0xfff0d0)) for s in (-1, 1)]


@model('cruiser')
def cruiser():  # a sport fishing yacht: tower, outriggers, fighting chair
    d = hull(15.0, 4.7, 1.35, TINTED, bottom=('paint', 0x20344a), stripe=('paint', 0x20344a), sheer=1.15, draft=.8, bow=1.9, flare=.66, bulwark=.25)
    y = 1.2; H = HULLW; cabin = [(-1.9, -2.4), (-1.9, 1.7), (-1.35, 3.3), (1.35, 3.3), (1.9, 1.7), (1.9, -2.4)]; top = [(x * .86, z * .88 - .25) for x, z in cabin]; h = 2.0; G = ('glass', 0x18262c)
    for (a, b), (c, e) in zip(zip(cabin, top), zip(cabin[1:] + cabin[:1], top[1:] + top[:1])):
        f = lambda t: ((*np.array(a) * (1 - t) + np.array(b) * t,), (*np.array(c) * (1 - t) + np.array(e) * t,))
        for t0, t1, m in ((0, .38, H), (.38, .80, G), (.80, 1, H)): (p, r), (u, v) = f(t0), f(t1); q((p[0], y + h * t0, p[1]), (r[0], y + h * t0, r[1]), (v[0], y + h * t1, v[1]), (u[0], y + h * t1, u[1]), m)
    slab_poly([(x * 1.06, z * 1.05) for x, z in top], y + h, y + h + .12, H); Y = y + h + .12  # the flying bridge
    bx(-1.35, 1.35, Y, Y + .75, .9, 1.3, H, 'd'); [bx(s * 1.4 - .05, s * 1.4 + .05, Y, Y + .7, -1.9, 1.2, H, 'd') for s in (-1, 1)]; screen(2.6, Y + .75, 1.2, .4, .15, .5); cb(0, Y, -.4, 1.5, .75, .5, ('fabric', 0xf0ece0)); [bar((x, Y, z), (x * .82, Y + 2.0, z * .8), .06, .06, STEEL, caps=False) for x in (-1.3, 1.3) for z in (1.0, -1.7)]; bx(-1.35, 1.35, Y + 2.0, Y + 2.09, -1.7, 1.1, H)
    if LV.now:
        [bar((x, Y + 2.05, z), (x * .5, Y + 4.3, z * .4), .045, .045, STEEL, caps=False) for x in (-1.0, 1.0) for z in (.7, -1.2)]; bx(-.7, .7, Y + 4.25, Y + 4.32, -.8, .6, H); pipe([(-.65, Y + 5.0, -.7), (-.65, Y + 5.0, .5), (.65, Y + 5.0, .5), (.65, Y + 5.0, -.7)], .02, STEEL, 4); [bar((x, Y + 4.3, z), (x, Y + 5.0, z), .035, .035, STEEL, caps=False) for x in (-.65, .65) for z in (-.7, .5)]; [rod((s * 1.6, Y - .2, .2), (s * 4.0, Y + 7.6, -2.4), .035, HULLW, 4, .012) for s in (-1, 1)]
        man(.3, Y, -.1, 0, 'helm', SH[0], 0xc8b898, SK[0], 0xf0ece0); man(-1.0, d(-5)[1], -5.2, 2.8, 'cast', SH[1], 0x3a4a60, SK[1], 0xe8dcc0); cb(0, d(-5)[1], -4.6, .55, .5, .55, WHITE); cb(0, d(-5)[1] + .5, -4.35, .55, .7, .1, WHITE); [rod((s * 1.1, Y + .4, -2.0), (s * 1.3, Y + 2.6, -3.0), .012, IRON, 3) for s in (-1, -.4, .4, 1)]; side_rail(d, 2.2, 7.2, 7, .7); cleats(d, (5.5, -6.4, 0)); [cb(s * .8, Y + 1.94, .9, .3, .05, .1, ('lamp', 0xfff0d0)) for s in (-1, 1)]; bx(-1.2, 1.2, y + 1.9, y + 1.95, -3.0, -2.45, ('lamp', 0xffe2b0)); bx(-1.9, 1.9, .25, .33, -8.3, -7.5, TEAK)
    words('Reel Trouble', .42, ('paint', 0x20344a), 0, .85, -7.52, .02, PI, font='script', width=3)


def mast(z, y0, y1, r=.075, m=('metal', 0xe6e6e0)): rod((0, y0, z), (0, y1, z), r, m, 7, r * .6)
def stay(a, b): LV.now and bar(a, b, .018, .018, ('metal', 0x8a9094), caps=False)


def yacht(set_):
    d = hull(10.6, 3.3, .95, HULLW, bottom=('paint', 0xa8402e), stripe=NAVYH, deck=TEAK, sheer=.35, draft=.55, bow=1.7, stern=.66, counter=.04); bx(-1.0, 1.0, .95, 1.45, -1.3, 2.1, HULLW, 'd'); q((-.8, 1.45, 2.1), (.8, 1.45, 2.1), (.5, 1.1, 3.0), (-.5, 1.1, 3.0), HULLW); [bx(s * 1.0 - .01, s * 1.0 + .02 * s + .01, 1.12, 1.34, -.9, 1.7, ('glass', 0x1a2a30)) for s in (-1, 1)]; bx(-.9, .9, .6, .97, -4.2, -1.5, ('deck', 0x8f7048), 'd'); mast(.8, 1.0, 14.2); bar((0, 2.0, .8), (0, 1.9, -3.8), .10, .13, ('metal', 0xe6e6e0))
    stay((0, 14.1, .8), (0, 1.35, 5.2)); stay((0, 14.1, .8), (0, 1.3, -5.0)); [stay((0, 13.2, .8), (s * 1.5, 1.05, .5)) for s in (-1, 1)]; [stay((0, 7.4, .8), (s * 1.5, 1.05, .5)) for s in (-1, 1)]; LV.now and bar((-1.0, 7.4, .8), (1.0, 7.4, .8), .05, .05, STEEL)
    if set_: sail((0, 2.15, .65), (0, 2.05, -3.7), (0, 13.6, .7), .55, CANVAS, n=8, k=5); sail((0, 1.6, 5.0), (.7, 1.7, .2), (0, 12.6, 1.0), .7, ('fabric', 0xffffff, 1.0), n=8, k=5)
    else: ring_sheet(np.array([[(math.cos(a) * r_, 2.22 + math.sin(a) * r_ * 1.2, z) for a in np.linspace(0, TAU, 8)[:-1]] for z, r_ in ((.6, .16), (-1.5, .17), (-3.7, .07))]), ('fabric', 0x2f5f86))
    if LV.now: man(0, .97, -3.6, 0, 'helm', SH[0], 0x3a4a60, SK[0], 0xf0ece0); side_rail(d, -4.8, 5.0, 9, .6); cleats(d, (4, -4)); man(-.9, .97, -1.9, 1.2, 'sit', SH[1], 0xe8e0d0, SK[1]); cb(0, 14.2, .8, .1, .14, .1, ('lamp', 0xfff4e0))


@model('sloop')
def sloop(): yacht(1)


@model('moored')
def moored(): yacht(0)


@model('schooner')
def schooner():  # two masts, tan sails, guests on deck
    d = hull(24.0, 5.6, 1.5, ('paint', 0x1f3340), bottom=('paint', 0x8a3a2c), stripe=('paint', 0xe8dcc0), deck=TEAK, sheer=1.3, draft=.9, bow=1.55, stern=.6, counter=.05, bulwark=.3); T = ('fabric', 0xc88a5a); T2 = ('fabric', 0xd8a070); wood = ('wood', 0xa87a4a)
    [cb(0, 1.35, z, 2.2, .75, l, ('wood', 0xe8dcc0)) for z, l in ((-1.6, 3.4), (5.0, 2.2))]; rod((0, 2.7, 10.8), (0, 4.2, 17.0), .15, wood, 8, .07); mast(4.6, 1.2, 19.5, .18, wood); mast(-3.2, 1.2, 21.5, .19, wood)
    for z, H, B_ in ((4.6, 15.5, 6.2), (-3.2, 17.0, 8.6)):
        bar((0, 3.0, z - .2), (0, 2.8, z - B_), .16, .16, wood); bar((0, H - 2.4, z - .2), (.4, H + 1.4, z - B_ * .62), .12, .12, wood); R_ = []
        n, k = (7, 5) if LV.now == 2 else (3, 2) if LV.now else (1, 1)
        for i in range(n + 1):
            v = i / n; a = np.array((0, 3.1 + (H - 5.5) * v, z - .2)); b = np.array((.45 * v, 2.95 + (H - 1.7) * v, z - B_ * (1 - .38 * v))); R_.append([a * (1 - u) + b * u + np.array((math.sin(u * PI) * .7 * math.sin((v * .8 + .15) * PI), 0, 0)) for u in np.linspace(0, 1, k + 1)])
        cloth(R_, T, [T if (i // 2) % 2 else T2 for i in range(n)])
    sail((0, 4.4, 16.4), (.8, 3.0, 8.0), (0, 16.4, 5.0), 1.0, T2, n=7, k=5); sail((0, 3.4, 12.2), (.6, 2.9, 5.4), (0, 14.0, 4.8), .7, T, n=7, k=5); [stay((0, 19.3, 4.6), (s * 2.7, 2.0, 4.2)) for s in (-1, 1)]; [stay((0, 21.2, -3.2), (s * 2.7, 1.8, -3.6)) for s in (-1, 1)]; stay((0, 19.3, 4.6), (0, 21.2, -3.2)); stay((0, 19.3, 4.6), (0, 4.2, 17))
    if LV.now: [man(x, 1.25, z, a, p, SH[i % 6], (0x3a4a60, 0xc8b898)[i % 2], SK[i % 5]) for i, (x, z, a, p) in enumerate(((0, -9.4, 0, 'helm'), (-1.8, -6.5, 1.5, 'lean'), (1.8, -5.6, -1.4, 'lean'), (-1.8, 1.2, 1.6, 'wave'), (1.7, 2.4, -1.6, 'stand'), (1.0, 8.2, .3, 'stand')))]; [bulbs(a, b, 11, .8, r=.07) for a, b in (((0, 21, -3.2), (0, 2.6, -11.5)), ((0, 19, 4.6), (0, 21, -3.2)), ((0, 4.3, 16.8), (0, 19, 4.6)))]; side_rail(d, -11, 10, 12, .5, ('wood', 0xe8dcc0), .1); lantern(0, 3.4, -10.6)
    else: [cb(0, y, z, .18, .18, .18, ('lamp', 0xffd08a), 'ud') for y, z in ((12, -7.3), (20, 0), (11, 11), (6, -10))]


@model('shrimper')
def shrimper():  # a working boat with her booms up and nets hanging
    d = hull(19.0, 6.0, 1.5, HULLW, bottom=('paint', 0x7a2f28), stripe=('paint', 0x2f6f7a), deck=('deck', 0x9a8a70), sheer=1.6, draft=1.1, bow=1.7, stern=.86, bulwark=.55, flare=.78); y = 1.0
    with at(0, 0, 3.0): body(3.6, 5.6, y, y + 2.5, ('wood', 0xf0ece0), [dict(x=x, y=y + 1.2, w=.8, h=.8, frame=.06) for x in (-1.15, 0, 1.15)], [dict(x=.7, y=y, w=.85, h=2.0, kind='door', leaf=('wood', 0x2f6f7a))], [dict(x=1.4, y=y + 1.2, w=.8, h=.7, frame=.06), dict(x=-1.0, y=y + 1.3, w=.6, h=.6, frame=.06)], [dict(x=-1.4, y=y + 1.2, w=.8, h=.7, frame=.06), dict(x=1.0, y=y + 1.3, w=.6, h=.6, frame=.06)], R=rnd(3), style='flat'); bx(-2.1, 2.1, y + 2.5, y + 2.66, -3.1, 3.3, ('wood', 0x2f6f7a))
    M_ = ('metal', 0xd8a040); rod((0, y, -.4), (0, 11.0, -.6), .16, M_, 8, .10); rod((0, 2.4, -.5), (0, 6.6, -8.4), .11, M_, 6); G_ = ('fabric', 0x3f6f5f)
    for s in (-1, 1):
        rod((s * 2.2, 2.2, -.4), (s * 6.2, 11.4, -1.4), .12, M_, 6, .07); stay((s * 6.2, 11.4, -1.4), (0, 10.9, -.6)); stay((s * 6.2, 11.4, -1.4), (0, 3.6, 5)); cb(s * 2.4, 2.0, -5.6, .12, 1.0, 2.2, ('wood', 0x8a6a48)); n = 6 if LV.now == 2 else 3
        N_ = [[(s * (5.6 - 3.0 * v) + math.cos(a) * (.10 + .34 * v), 10.6 - 7.8 * v, -1.4 - 3.2 * v + math.sin(a) * (.1 + .3 * v)) for a in np.linspace(0, TAU, 7)[:-1]] for v in np.linspace(0, 1, n)]; ring_sheet(np.array(N_), G_, flip=s < 0)
    if LV.now: [stay((0, 10.9, -.6), p) for p in ((0, 3.4, 9), (0, 2, -9.2), (-2.8, 1.9, -2), (2.8, 1.9, -2))]; man(-1.4, y, -5.2, .8, 'stand', SH[4], 0xe0a030, SK[0], 0x2f3a40); man(1.2, y, -7.0, 2.8, 'lean', SH[1], 0xe0a030, SK[2]); turn([(.45, y), (.45, y + .8), (.35, y + .9)], M_, 10, 0, -2.6); [cb(-1.8 + i * .9, y, -7.8, .8, .45, .5, ('paint', (0x3f8fd0, 0xf0ece0)[i % 2])) for i in range(4)]; [ball(s * 3.02, 1.1, z, .3, ('rubber', 0x23262a), 9, 5, (.5, 1, 1)) for s in (-1, 1) for z in (-6, -2, 2)]; pelican(0, y + 2.66, 5.2, 0); pelican(.9, y + 2.66, 1.2, 1.2); [cb(x, y + 2.2, -.15, .3, .16, .14, ('lamp', 0xfff0d0)) for x in (-1, 1)]; cb(0, 10.9, -.6, .2, .2, .2, ('lamp', 0xfff0d0))
    words('MISS CARMEN', .42, ('paint', 0x23303a), 0, 1.15, -9.52, .02, PI, font='slab', width=4)


@model('charter')
def charter():  # a party boat for forty: two decks and a slide off the back
    d = hull(17.0, 5.6, 1.2, ('paint', 0xf0a03a), bottom=('paint', 0x1f5f7a), stripe=HULLW, sheer=.7, draft=.7, bow=2.4, stern=.96); y = 1.2; W = HULLW
    slab_poly([(-2.5, -7.4), (-2.5, 3.6), (-1.4, 6.0), (1.4, 6.0), (2.5, 3.6), (2.5, -7.4)], y + 2.35, y + 2.5, W); [cb(x, y, z, .10, 2.35, .10, W, 'ud') for x in (-2.35, 2.35) for z in np.linspace(-7.2, 3.4, 5)]; bx(-1.7, 1.7, y, y + 2.3, .6, 3.8, W); [pane(-1.4, 1.4, y + 1.0, y + 1.9, 3.82, .2, (2, 1))]; Y = y + 2.5
    slab_poly([(-2.5, -5.4), (-2.5, 2.4), (2.5, 2.4), (2.5, -5.4)], Y + 2.1, Y + 2.2, ('fabric', 0x2f8f96)); [cb(x, Y, z, .07, 2.1, .07, STEEL, 'ud') for x in (-2.3, 2.3) for z in (-5.2, -1.5, 2.2)]
    if LV.now:
        for yy, z0, z1 in ((Y, -7.2, 3.4), (y, -7.8, .4)): [bx(s * 2.42 - .02, s * 2.42 + .02, yy + v, yy + v + .05, z0, z1, STEEL) for s in (-1, 1) for v in (.45, .95)]
        [man(x, yy + .02, z, a, p, SH[i % 6], (0xe8e0d0, 0x3a4a60, 0x2f7f86)[i % 3], SK[(i * 2) % 5], (None, 0xe8dcc0)[i % 2]) for i, (x, yy, z, a, p) in enumerate(((-1.9, Y, -4, 1.4, 'lean'), (1.9, Y, -3, -1.5, 'wave'), (1.8, Y, .2, -1.5, 'lean'), (-1.8, Y, 1.0, 1.5, 'wave'), (0, Y, 2.0, 0, 'helm'), (-1.8, y, -5.0, 1.5, 'stand'), (1.7, y, -6.4, -1.0, 'wave'), (.2, y, -3.2, .4, 'stand'))) if LV.now == 2 or i % 2 == 0]; pipe([(1.6, Y + .5, -7.3), (1.6, Y - .4, -8.6), (1.6, .9, -10.0), (1.6, .7, -10.6)], .28, ('paint', 0xf0d040), 8); [bulbs((s * 2.5, Y + 2.05, -5.3), (s * 2.5, Y + 2.05, 2.3), 12, .12) for s in (-1, 1)]
    for s in (-1, 1):
        with at(s * 2.52, 0, -1.8, s * PI / 2): bx(-3.4, 3.4, y + 2.0, y + 2.75, 0, .05, ('paint', 0x1f5f7a)); words('CONCH FLYER', .55, ('neon', 0xffd04a), 0, y + 2.37, .05, .03, font='fat', far=True)


@model('jetski')
def jetski(): hull(3.1, 1.1, .42, TINTED, sheer=.25, draft=.2, stern=.8, deck=('paint', 0x2a2d33), rub=None); cb(0, .42, -.55, .42, .4, 1.1, IRON); q((-.35, .5, .9), (.35, .5, .9), (.22, .95, .25), (-.22, .95, .25), TINTED, both=True); bar((-.38, 1.0, .28), (.38, 1.0, .28), .035, .035, IRON); man(0, .45, -.35, 0, 'helm', SH[3], 0x23262a, SK[0])


@model('surfer')
def surfer(): ring_sheet(np.array([[(math.cos(a) * w, .10 + math.sin(a) * .05, z) for a in np.linspace(0, TAU, 9)[:-1]] for z, w in ((-1.25, .1), (-1.0, .28), (0, .34), (.9, .24), (1.3, .03))]), WHITE); man(-.5, .14, -.25, .9, 'lean', 0x23303a, 0x23303a, SK[1]); rod((0, .15, .15), (0, 4.6, -.2), .025, IRON, 5); sail((0, .6, .1), (0, 1.0, -2.2), (0, 4.6, -.2), .35, ('fabric', 0xffffff, 1.0), n=5, k=4)


@model('kite')
def kite():
    ring_sheet(np.array([[(math.cos(a) * w, .08 + math.sin(a) * .04, z) for a in np.linspace(0, TAU, 7)[:-1]] for z, w in ((-.75, .16), (0, .22), (.75, .16))]), ('paint', 0xf08a3a)); man(0, .10, 0, 1.0, 'lean', 0x23303a, 0x2f5f86, SK[0]); n = 12 if LV.now == 2 else 6
    A = [((math.sin(t) * 3.2 + 9), 15 + math.cos(t) * 1.7, 3) for t in np.linspace(-1.35, 1.35, n + 1)]
    for a, b in zip(A, A[1:]): q((a[0], a[1], a[2] + .7), (b[0], b[1], b[2] + .7), (b[0], b[1] - .1, b[2] - .7), (a[0], a[1] - .1, a[2] - .7), ('fabric', 0xffffff, 1.0), both=True)
    if LV.now: [bar((.2, 1.3, .3), (p[0], p[1], p[2]), .012, .012, IRON, caps=False) for p in (A[0], A[-1])]


@model('parasail')
def parasail():
    d = hull(9.0, 3.0, .9, TINTED, sheer=.3, draft=.4); cb(0, .9, 1.0, 1.5, .9, 1.2, HULLW); screen(1.5, 1.8, 1.6, .5, .3, 1.0); man(0, .9, .1, 0, 'helm', SH[2], 0xc8b898, SK[0]); C_ = np.array((0, 41.0, -34.0)); bar((0, 2.2, -2), tuple(C_ - (0, 5.4, 0)), .03, .03, IRON, caps=False); n, k = (12, 5) if LV.now == 2 else (8, 3) if LV.now else (6, 2); cols = (0xf0c040, 0xe0503c, 0xf4f2ea)
    P = lambda i, j: tuple(C_ + np.array((math.sin(i / n * TAU) * 4.2 * math.sin(j / k * 1.4), 3.3 * math.cos(j / k * 1.4), math.cos(i / n * TAU) * 4.2 * math.sin(j / k * 1.4))))
    for i in range(n):
        for j in range(k): q(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), ('fabric', cols[i % 3]), both=True)
        if LV.now: bar(P(i, k), tuple(C_ - (0, 4.2, 0)), .015, .015, IRON, caps=False)
    if LV.now: [man(x, C_[1] - 5.6, C_[2], 0, 'sit', SH[i], 0x3a4a60, SK[i]) for i, x in enumerate((-.45, .45))]


@model('eight')
def eight():
    ring_sheet(np.array([[(math.cos(a) * w, .16 + math.sin(a) * w * .6, z) for a in np.linspace(0, TAU, 9)[:-1]] for z, w in ((-8.6, .03), (-6, .24), (0, .3), (6, .24), (8.6, .03))]), TINTED, flip=True)
    if LV.now:
        for i in range(8): z = -4.4 + i * 1.2; man(0, .05, z, PI, 'sit', 0xf0ece0, 0x23303a, SK[i % 5]); s = 1 if i % 2 else -1; bar((s * .2, .55, z), (s * 3.6, .12, z + .5), .04, .04, WHITE); cb(s * 3.7, .05, z + .52, .5, .12, .16, ('paint', 0xe0503c))
        man(0, .05, 5.6, 0, 'sit', 0xe0503c, 0x23303a, SK[0])


@model('tug', reach=3)
def tug():
    d = hull(18, 7, 2.0, ('paint', 0x1f2a33), bottom=('paint', 0x7a2f28), stripe=('paint', 0xc84a38), sheer=1.1, draft=1.2, bow=2.6, stern=.9, bulwark=.5); W = ('metal', 0xf0ece0); y = 1.5; body(4.6, 7.0, y, y + 2.7, W, row(2, -2, 2, y=y + 1.2, w=.8, h=.8, frame=.06), (), row(3, -3, 3, y=y + 1.2, w=.7, h=.7, frame=.06), row(3, -3, 3, y=y + 1.2, w=.7, h=.7, frame=.06), style='flat')
    with at(0, 0, 1.2): body(3.8, 3.4, y + 2.7, y + 5.0, W, row(3, -1.8, 1.8, y=y + 3.6, w=1.0, h=.95, frame=.06), row(2, -1.8, 1.8, y=y + 3.6, w=1.0, h=.95, frame=.06), row(2, -1.6, 1.6, y=y + 3.6, w=1.0, h=.95, frame=.06), row(2, -1.6, 1.6, y=y + 3.6, w=1.0, h=.95, frame=.06), style='flat'); bx(-2.1, 2.1, y + 5.0, y + 5.2, -1.9, 1.9, ('metal', 0xc84a38))
    q((-2.3, y + 2.71, 3.5), (2.3, y + 2.71, 3.5), (2.3, y + 2.71, -3.5), (-2.3, y + 2.71, -3.5), ('metal', 0x8a9094)); turn([(.8, y + 2.7), (.72, y + 5.4), (.76, y + 5.4), (.76, y + 6.0)], ('metal', 0xc84a38), 12, 0, -2.0); rod((0, y + 5.2, .8), (0, y + 9.6, .4), .09, STEEL, 6); cb(0, y + 9.5, .4, .25, .25, .25, ('lamp', 0xfff4d8))
    if LV.now: [ball(s * (d(z)[0] + .1), 1.3, z, .42, ('rubber', 0x1c1d20), 9, 5, (.45, 1, 1)) for s in (-1, 1) for z in np.linspace(-7, 5, 7)]; turn([(.5, y), (.45, y + .9), (.6, y + 1.0)], STEEL, 10, 0, -6); [cb(s * 2.0, y + 5.2, 1.6, .2, .22, .2, ('lamp', c)) for s, c in ((1, 0x4fe08a), (-1, 0xff4a3a))]; side_rail(d, -8, 7, 9, .5)


@model('cutter', reach=3)
def cutter():  # a white patrol ship with a slash on the bow
    d = hull(48, 8.4, 3.2, HULLW, bottom=('paint', 0x7a2f28), stripe=('paint', 0x23262a), deck=('metal', 0x8f9a9c), sheer=1.8, draft=1.6, bow=2.0, stern=.86); W = ('metal', 0xf0f0ea)
    for x0, x1, y0, y1, z0, z1 in ((-3.4, 3.4, 3.2, 5.8, -10, 9), (-2.8, 2.8, 5.8, 8.2, -4, 7.4)):
        with at(0, 0, (z0 + z1) / 2): n = int((z1 - z0) / 2.2); w = dict(y=y0 + 1.0, w=.7, h=.7, frame=.05); body(x1 - x0, z1 - z0, y0, y1, W, row(4, x0 + .2, x1 - .2, **dict(w, w=1.0, h=.9)), (), row(n, -(z1 - z0) / 2 + 1, (z1 - z0) / 2 - 1, **w), row(n, -(z1 - z0) / 2 + 1, (z1 - z0) / 2 - 1, **w), style='flat'); q((x0, y1 + .01, z1), (x1, y1 + .01, z1), (x1, y1 + .01, z0), (x0, y1 + .01, z0), ('metal', 0x8f9a9c))
    turn([(1.3, 5.8), (1.1, 9.6), (1.15, 10.2)], ('metal', 0xd8a040), 12, 0, -6.6); rod((0, 8.2, 2), (0, 16.5, 1), .22, W, 6, .1); bar((-2, 13, 1.4), (2, 13, 1.4), .14, .14, W); cb(0, 16.4, 1, .4, .4, .4, ('lamp', 0xfff4d8)); turn([(.7, 3.6), (.7, 4.6), (.4, 5.0)], W, 10, 0, 13.5); rod((0, 4.6, 13.6), (0, 4.9, 16.4), .10, STEEL, 6)
    for s in (-1, 1): [q(*(P if s > 0 else P[::-1]), ('paint', c)) for z, w, c in ((13.0, 2.0, 0xd84a2a), (15.4, .6, 0x2f5f9a)) for P in ([(s * (d(z)[0] * .86 + .05), 1.0, z), (s * (d(z - w)[0] * .86 + .05), 1.0, z - w), (s * (d(z - w)[0] + .05), 3.2, z - w - 1.0), (s * (d(z)[0] + .05), 3.2, z - 1.0)],)]
    if LV.now: side_rail(d, -23, 21, 18, 1.0); [ball(s * 3.9, 4.6, z, .8, ('paint', 0xf07a3a), 9, 6, (.7, .7, 2.6)) for s in (-1, 1) for z in (-13,)]; [cb(s * 2.2, 8.2, 6.5, .3, .4, .3, ('lamp', c)) for s, c in ((1, 0x4fe08a), (-1, 0xff4a3a))]


@model('liner', reach=4)
def liner():  # 190 m of cruise ship
    L, B = 190, 27; d = hull(L, B, 12, ('paint', 0xf4f3ee), bottom=('paint', 0x20344a), stripe=('paint', 0x20344a), deck=('deck', 0xb8a080), sheer=3, draft=3, bow=2.3, stern=.9, n={2: 20, 1: 12, 0: 8}[LV.now], line=1.5, rub=None); W = ('paint', 0xf4f3ee); G = ('room', 0x10181c); lv = LV.now; tiers = 8
    for i in range(tiers):
        z0, z1 = -84 + i * 1.6, 58 - i * 3.2 - (6 if i > 5 else 0); y = 12 + i * 2.9; w = B / 2 - .6 - (.8 if i > 4 else 0); N = max(4, round((z1 - z0) / (3.2 if lv == 2 else 6.4)))
        P = [(-w, z0), (-w, z1 - 9), (-w * .62, z1), (w * .62, z1), (w, z1 - 9), (w, z0)]
        slab_poly([(x * 1.03, z + (.6 if z > 0 else -.6)) for x, z in P], y + 2.55, y + 2.9, W)
        for a, b in zip(P, P[1:] + P[:1]): e = math.dist(a, b); m = max(1, round(e / (3.2 if lv == 2 else 6.4))); q((a[0], y, a[1]), (b[0], y, b[1]), (b[0], y + 2.55, b[1]), (a[0], y + 2.55, a[1]), G, uv=[(0, i), (e / 3.2, i), (e / 3.2, i + 1), (0, i + 1)], seed=i / 9)
        if lv and i < 7:  # balconies: white dividers and rails that stand off the glass
            for s in (-1, 1):
                X = s * (w + 1.15); bx(min(X, X + s * .05), max(X, X + s * .05), y - .05, y + 1.0, z0 + 2, z1 - 10, ('glass', 0x9fc4cc)); bx(min(s * w, X), max(s * w, X), y - .3, y - .05, z0 + 2, z1 - 10, W)
                if lv == 2: [bx(min(s * w, X), max(s * w, X), y - .05, y + 2.5, z, z + .10, W, 'ud') for z in np.linspace(z0 + 2, z1 - 10, N)]
    y = 12 + tiers * 2.9; bx(-B / 2 - 2.4, B / 2 + 2.4, y - 5.8, y - 2.9, 24, 30, W); pane(-B / 2 - 2, B / 2 + 2, y - 5.2, y - 3.6, 30.05, .3, (12, 1))
    with at(0, y, -40): ring_sheet(np.array([[(math.cos(a) * 5 * k, h, math.sin(a) * 9 * k - h * .5) for a in np.linspace(0, TAU, 21 if lv == 2 else 11)[:-1]] for h, k in ((0, 1.15), (5, .9), (11, .8))]), ('paint', 0xe85f7a), flip=True); ring_sheet(np.array([[(math.cos(a) * 5 * .8, h, math.sin(a) * 9 * .8 - h * .5) for a in np.linspace(0, TAU, 21 if lv == 2 else 11)[:-1]] for h in (11, 13)]), ('paint', 0x20344a), flip=True)
    q((-6, y + .06, 8), (6, y + .06, 8), (6, y + .06, -10), (-6, y + .06, -10), ('pool', 0x4fd8e0)); rod((0, y, 26), (0, y + 12, 24), .5, W, 6, .2); [cb(0, y + 12, 24, .8, .8, .8, ('lamp', 0xfff4d8))]
    if lv: pipe([(5, y + 9, -20), (9, y + 7, -14), (6, y + 5, -8), (10, y + 3, -4), (7, y + 1, 2)], .9, ('paint', 0xf0c040), 8); [cb(s * (B / 2 - .3), 13.5, z, 2.4, 2.4, 8, ('paint', 0xf07a3a)) for s in (-1, 1) for z in np.linspace(-66, 26, 6)]; [bulbs((0, y + 11, 24), (0, y + 12, -44), 26, 2, r=.3, wire=False), bulbs((0, y + 11, 24), (0, 16, 88), 20, 2, r=.3, wire=False)]
    for s in (-1, 1):
        with at(s * (d(20)[0] + .02), 0, 24, s * PI / 2): words('SEA DUCHESS', 4.2, ('sign', 0x20344a), 0, 8.4, 0, .05, font='serif', far=True)


@model('seaplane')
def seaplane():  # a small high-winged machine on floats
    n = 14 if LV.now == 2 else 8; F_ = [(-4.6, .10, .16, 2.55), (-3.0, .30, .42, 2.4), (-.8, .60, .78, 2.2), (1.2, .64, .82, 2.15), (2.6, .52, .58, 2.0), (3.3, .42, .46, 1.95)]; T_ = ('paint', 0xffffff, 1.0)
    rows = [[(math.cos(a) * w, y + math.sin(a) * h, z) for a in np.linspace(0, TAU, n + 1)[:-1]] for z, w, h, y in F_]; ring_sheet(np.array(rows), HULLW); face(rows[-1], HULLW)
    bx(-6.2, 6.2, 2.94, 3.10, -.5, 1.1, T_); [bx(s * 6.2 - .1, s * 6.2 + .1, 2.9, 3.14, -.6, 1.15, HULLW) for s in (-1, 1)]; bx(-1.9, 1.9, 2.55, 2.63, -4.8, -3.9, T_); bx(-.05, .05, 2.6, 4.1, -4.9, -3.9, T_); q((-.6, 2.15, 2.1), (.6, 2.15, 2.1), (.5, 2.85, 1.3), (-.5, 2.85, 1.3), ('glass', 0x1a2a30)); [q(*(P if s > 0 else P[::-1]), ('glass', 0x1a2a30)) for s in (-1, 1) for P in ([(s * .68, 2.2, 1.7), (s * .68, 2.2, -.8), (s * .56, 2.75, -.7), (s * .56, 2.75, 1.3)],)]
    for s in (-1, 1):
        with at(s * 1.25, 0, .2): hull(6.4, .75, .42, HULLW, bottom=('paint', 0xd8d8d0), stripe=T_, deck=HULLW, sheer=.1, draft=.25, rub=None, n={2: 8, 1: 5, 0: 3}[LV.now])
        [bar((s * 1.25, .45, z), (s * .4, 1.55, z * .8), .06, .10, HULLW, caps=False) for z in (-1.2, 1.4)]; bar((s * .6, 1.75, .6), (s * 3.4, 2.95, .3), .06, .12, HULLW, caps=False)
    n = 16 if LV.now else 8; face_ = [(math.cos(a) * 1.15, 1.95 + math.sin(a) * 1.15, 3.55) for a in np.linspace(0, TAU, n + 1)[:-1]]; ball(0, 1.95, 3.4, .16, ('paint', 0xd8483c), 7, 5, (1, 1, 1.6)); [bar((0, 1.95, 3.5), (math.cos(a) * 1.15, 1.95 + math.sin(a) * 1.15, 3.5), .13, .03, IRON) for a in (.4, .4 + PI)]
    if LV.now: [cb(s * 6.3, 2.98, .3, .1, .1, .16, ('lamp', c)) for s, c in ((-1, 0xff4a3a), (1, 0x4fe08a))]


@model('dolphin')
def dolphin():
    G_, L_ = ('rubber', 0x6f8798), ('rubber', 0xcfd9de); n = 9 if LV.now == 2 else 6; S_ = [(-1.5, .05, .06, .05), (-1.0, .15, .17, .02), (-.2, .30, .33, 0), (.5, .29, .31, 0), (1.0, .18, .20, 0), (1.25, .07, .07, -.03), (1.5, .045, .04, -.05)]
    rows = np.array([[(math.cos(a) * w, y + math.sin(a) * h, z) for a in np.linspace(0, TAU, n * 2 + 1)[:-1]] for z, w, h, y in S_]); ring_sheet(rows, G_); LV.now and ball(0, -.10, .25, .25, L_, 8, 5, (.95, .9, 3.0))
    face([(0, .28, .15), (0, .26, -.4), (0, .72, -.42)], G_, both=True); [face([(s * .25, -.1, .6), (s * .28, -.12, .3), (s * .75, -.32, .1)], G_, both=True) for s in (-1, 1)]; [face([(0, .05, -1.35), (s * .5, .05, -1.85), (0, .05, -1.62)], G_, both=True) for s in (-1, 1)]


@model('bird')
def bird():  # a brown pelican on the wing; the shader moves whatever lies away from the middle
    B_, W_, D_ = ('fabric', 0x83766a), ('fabric', 0xf0e6cc), ('fabric', 0x4a4038); ball(0, 0, 0, .18, B_, 8, 6, (.95, .9, 2.6)); ball(0, .10, .42, .10, W_, 7, 5, (.9, 1, 1.5)); rod((0, .10, .52), (0, -.03, .98), .045, ('skin', 0xcf9a55), 5, .012); face([(-.12, .02, -.4), (.12, .02, -.4), (0, .02, -.75)], D_, both=True)
    for s in (-1, 1):
        for a, b, c, e, m in (((.10, .05, .24), (.10, .04, -.22), (.62, .12, -.18), (.62, .13, .30), B_), ((.62, .13, .30), (.62, .12, -.18), (1.15, .08, -.26), (1.05, .10, .16), D_)): q(*[(s * p[0], p[1], p[2]) for p in (a, b, c, e)], m, both=True)
        face([(s * 1.05, .10, .16), (s * 1.15, .08, -.26), (s * 1.55, .04, -.34)], D_, both=True)


def beacon(name, green):
    @model(name)
    def b():
        c = 0x1f8a52 if green else 0xc8342c; rod((0, -7, 0), (0, 4.4, 0), .20, ('bark', 0x8a7a66), 9 if LV.now == 2 else 5, .17); LV.now and turn([(.23, -.4), (.24, .5), (.2, .55)], ('stone', 0x5f6a54), 9, 0, 0, top=False); [rod((x, -7, z), (0, 2.2, 0), .15, ('bark', 0x8a7a66), 6 if LV.now else 4, .12) for x, z in ((-1.1, .6), (1.1, .6), (0, -1.1))]
        for s in (0, PI):
            with at(0, 0, 0, s):
                if green: bx(-.62, .62, 2.3, 3.54, .2, .24, ('paint', c)); LV.now and bx(-.48, .48, 2.44, 3.4, .24, .25, ('sign', 0x2fa060), 'b')
                else:
                    with at(0, 0, 0, PI): plaque([(-.78, 2.3), (.78, 2.3), (0, 3.66)], -.24, -.2, ('paint', c))
                    plaque([(-.78, 2.3), (.78, 2.3), (0, 3.66)], .2, .24, ('paint', c)); LV.now and plaque([(-.52, 2.44), (.52, 2.44), (0, 3.36)], .24, .25, ('sign', 0xe8503c))
                words('7' if green else '12', .42, ('sign', 0xf4f2ea), 0, 2.9 if green else 2.72, .255, .006, font='black')
        turn([(.24, 4.4), (.24, 4.5), (.10, 4.56), (.10, 4.7)], IRON, 8); turn([(.13, 4.7), (.14, 4.86), (.08, 5.0), (.01, 5.04)], ('lamp', 0x46ff8a if green else 0xff4030), 8); LV.now and bx(-.3, .3, 3.9, 4.25, -.24, -.2, ('glass', 0x16202c))


beacon('green', True); beacon('red', False)


@model('buoy')
def buoy():
    turn([(.75, -.5), (1.05, -.3), (1.1, .35), (.9, .55), (.3, .62)], TINTED, 14 if LV.now == 2 else 8); T_ = [(math.cos(a) * .7, math.sin(a) * .7) for a in np.linspace(0, TAU, 4)[:-1]]; [bar((x, .5, z), (x * .3, 2.7, z * .3), .07, .07, TINTED, caps=False) for x, z in T_]; turn([(.42, 1.3), (.42, 2.0)], TINTED, 8) if LV.now == 0 else [bar((a[0] * k, y, a[1] * k), (b[0] * k, y, b[1] * k), .05, .05, TINTED, caps=False) for y, k in ((1.2, .78), (2.0, .52)) for a, b in zip(T_, T_[1:] + T_[:1])]; turn([(.22, 2.7), (.22, 2.78), (.09, 2.8), (.10, 3.0), (.02, 3.08)], ('lamp', 0xffd08a), 8); LV.now and ball(0, 1.6, 0, .2, ('metal', 0xb08a4a), 8, 5)


@model('pots')
def pots():  # crab pot floats in a row, a bird on one
    [ball(x, .04, z, .2, ('paint', c), 8 if LV.now == 2 else 5, 5 if LV.now == 2 else 3) for x, z, c in ((0, 0, 0xf07a3a), (2.6, .5, 0xf4f2ea), (5.0, -.3, 0xf0d040), (-2.4, .4, 0xf07a3a))]


@model('refuge', reach=3)
def refuge():  # an old fishermen's house standing alone in the flats
    R = rnd(61); y, h, w, d, g = 4.0, 3.0, 8.4, 7.4, 2.2; W, D = w + 2 * g, d + 2 * g
    for x in np.linspace(-W / 2 + .4, W / 2 - .4, 4):
        for z in np.linspace(-D / 2 + .4, D / 2 - .4, 4): rod((x, -5, z), (x, y - .2, z), .19, ('bark', 0x80705c), 7 if LV.now else 4)
    if LV.now: [bar((-W / 2 + .4, .6, z), (W / 2 - .4, y - .4, z), .08, .16, OLD, caps=False) for z in (-D / 2 + .4, D / 2 - .4)]; [bar((x, .6, -D / 2 + .4), (x, y - .4, D / 2 - .4), .08, .16, OLD, caps=False) for x in (-W / 2 + .4, W / 2 - .4)]
    body(w, d, y, y + h, CLAP, [dict(x=-2.4, y=y + .8, w=1.2, h=1.4, shut=0xb8503a, bahama=1), dict(x=.2, y=y + .02, w=1.1, h=2.2, kind='door', leaf=('wood', 0xb8503a)), dict(x=2.6, y=y + .8, w=1.2, h=1.4, shut=0xb8503a, bahama=1)], *[row(2, -3.4, 3.4, y=y + .8, w=1.1, h=1.4, shut=0xb8503a, bahama=1)] * 3, R=R); slab_poly([(-W / 2, -D / 2), (-W / 2, D / 2), (W / 2, D / 2), (W / 2, -D / 2)], y - .22, y, PINE); C_ = [(-W / 2 + .06, -D / 2 + .06), (-W / 2 + .06, D / 2 - .06), (W / 2 - .06, D / 2 - .06), (W / 2 - .06, -D / 2 + .06)]
    for i in range(4):
        a, b = C_[i], C_[(i + 1) % 4]; rail(a, b, y, style='cross'); [post(*(np.array(a) * (1 - t) + np.array(b) * t), y, h - .55, WHITE, 'square') for t in np.linspace(0, 1, 5)[:-1]]
    hip(-W / 2, W / 2, -D / 2, D / 2, y + h - .55, 2.9, .4, m=('metal', 0xa89a90)); bx(-1, 1, -.1, .2, D / 2, D / 2 + 3.4, OLD); [pile(s * .9, D / 2 + 3.2, -4, 1.4, .12) for s in (-1, 1)]
    if LV.now: [bar((s * .5, .2, D / 2 + .5), (s * .5, y, D / 2), .07, .07, OLD) for s in (-1, 1)]; [bar((-.5, v, D / 2 + .5 - v / 9), (.5, v, D / 2 + .5 - v / 9), .05, .05, OLD) for v in np.arange(.5, y, .35)]; lantern(1.4, y + h - .3, d / 2 + 1); lantern(-3.8, y + h - .5, d / 2 + 1); man(-3, y, D / 2 - .5, 0, 'cast', SH[0], 0x9a8a68, SK[0], 0xe8dcc0); pelican(W / 2 - .1, y + .95, D / 2 - 1, 1.2)
    rod((3.4, y + h, -2), (3.4, y + h + 7, -2), .06, STEEL, 5); cb(3.4, y + h + 7, -2, .25, .25, .25, ('lamp', 0xff4a3a))


@model('gull')
def gull():  # three gulls standing about
    for x, z, a in ((0, 0, .4), (.6, .3, 1.9), (-.5, .5, -.8)):
        with at(x, 0, z, a): ball(0, .22, 0, .10, ('fabric', 0xf4f2ec), 7, 5, (.85, .9, 1.7)); LV.now and [ball(s * .06, .24, -.05, .08, ('fabric', 0xa8adb2), 6, 4, (.5, .7, 1.9)) for s in (-1, 1)]; ball(0, .34, .14, .055, ('fabric', 0xf4f2ec), 6, 4); LV.now and rod((0, .335, .18), (0, .32, .26), .014, ('skin', 0xe0a83a), 4, .003); rod((0, 0, 0), (0, .16, 0), .012, ('skin', 0xd0a040), 3)
