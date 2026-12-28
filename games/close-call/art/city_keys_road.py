"""The road through the Keys: bars under thatch, motels, houses on stilts, trailers, giants and the old bridge. Part of city_keys.py."""
from city_keys_kit import *
from city_keys_town import GREEN, TEAL, CORAL, ring3, back_bar, rocker, fan, flag, stripes, goods

OLD = ('wood', 0xa89a86); TRUNK = ('bark', 0x8a7458); ALU = ('chrome', 0xd9dde0); CON = ('concrete', 0xc4bdb0)


def thatch_hip(x0, x1, z0, z1, y, rise, over=.8, R=None):
    """A hipped roof of palm leaves with poles under it."""
    a, b, c, d = x0 - over, x1 + over, z0 - over, z1 + over; mz = (c + d) / 2; k = (d - c) / 2 * .96; e = y - over * rise / k * .5; T = y + rise
    if b - a > d - c: L, r = (a + k, T, mz), (b - k, T, mz); S = [[(a, e, d), (b, e, d), r, L], [(b, e, c), (a, e, c), L, r], [(b, e, d), (b, e, c), r], [(a, e, c), (a, e, d), L]]
    else: L = r = ((a + b) / 2, T, mz); S = [[(a, e, d), (b, e, d), r], [(b, e, c), (a, e, c), L], [(b, e, d), (b, e, c), r], [(a, e, c), (a, e, d), L]]
    for P in S:
        thatch(P, R=R); face([(p[0], p[1] - .07, p[2]) for p in P[::-1]], ('bark', 0x6b5334))
    if LV.now == 2 and L != r: [bar((x, T + .02, mz - .02), (x, T + .10, mz + .02), .5, .5, ('bark', blend(0x9c7d4e, 0xc6a670, (i % 5) / 4)), caps=True) for i, x in enumerate(np.linspace(L[0], r[0], max(2, int((r[0] - L[0]) / .45))))]


def torch(x, z, h=2.1):
    rod((x, 0, z), (x, h, z), .035, ('wood', 0x7a5a34), 5); turn([(.05, h - .05), (.10, h + .16), (.07, h + .2)], ('bark', 0x6a4a28), 7, x, z); turn([(.05, h + .18), (.075, h + .27), (.005, h + .5)], ('lamp', 0xffa040), 6, x, z)


def board(x, z, h, col, lean=.16, ry=0):  # a surfboard standing up
    with at(x, .02, z, ry, rx=-lean): P = [(math.sin(t) * .27 * (1 - .25 * math.cos(t)), h / 2 - math.cos(t) * h / 2) for t in np.linspace(0, TAU, 15 if LV.now == 2 else 9)[:-1]]; plaque(P, -.03, .03, ('paint', col), WHITE, back=True); bx(-.03, .03, .2, h - .2, .03, .036, WHITE, 'b')


@model('tiki')
def tiki():  # a big thatched bar open on all sides
    R = rnd(31); W, D = 11.0, 7.4
    slab_poly([(-W / 2 - .6, -D / 2 - .4), (-W / 2 - .6, D / 2 + .9), (W / 2 + .6, D / 2 + .9), (W / 2 + .6, -D / 2 - .4)], 0, .16, ('deck', 0x9a7a54))
    P = [(x, z) for x in (-W / 2, -W / 6, W / 6, W / 2) for z in (-D / 2, D / 2)] + [(-W / 2, 0), (W / 2, 0)]
    for i, (x, z) in enumerate(P): rod((x, .1, z), (x + .06 * math.sin(i * 3), 3.1, z), .15, TRUNK, 8 if LV.now == 2 else 5, .12)
    thatch_hip(-W / 2, W / 2, -D / 2, D / 2, 2.95, 3.3, 1.0, R)
    with at(-.6, 0, 0): back_bar(6.4, .16, -D / 2 + .3, R); bx(-3.6, 3.6, .16, 1.18, -.75, -.25, ('bark', 0x9a7848), 'd'); bx(-3.8, 3.8, 1.18, 1.26, -.9, -.02, ('wood', 0x6a4424)); q((-3.4, .2, -D / 2 + .28), (-3.4, 2.9, -D / 2 + .28), (3.4, 2.9, -D / 2 + .28), (3.4, .2, -D / 2 + .28), ('wood', 0x6a5034))
    if LV.now:
        [stool(x, .35, .16, .78, 0x6a4424) for x in np.linspace(-3.8, 2.6, 8)]; man(-2.4, .16, -1.7, 0, 'stand', 0xe05a7a, 0x3a3a40); man(.6, .16, -1.6, .2, 'wave', 0x3f9a92, 0x3a3a40, 0x8a5a3c); man(-1.5, .16, .5, PI, 'lean', 0xf0b040, 0x4a5a70, 0xe0b08a); man(1.2, .16, .5, PI + .3, 'lean', 0xf4f0e6, 0x2f6f86, 0xb98462, 0xe0c890); man(2.1, .16, .55, PI - .4, 'lean', 0x6a9ad0, 0x5a4a3a, 0xc8966e)
        for x in (-4.2, 0, 4.2): table(x, 2.7, .16, 0x9a7848, 2, 0x6a4424, x); lantern(x, 2.85, 1.6); fan(x, 3.1, 0, .6, 0x9a7848)
        [bulbs((a, 2.72, D / 2 + .5), (b, 2.72, D / 2 + .5), 9, .28) for a, b in ((-5.6, -1.9), (-1.9, 1.9), (1.9, 5.6))]; [torch(x, D / 2 + 1.4) for x in (-6.4, 6.4)]; board(5.9, 3.2, 2.2, 0x2fa8a8, ry=.5); board(6.3, 2.8, 2.0, 0xf08a3a, ry=.8); cb(-6.0, 0, 2.0, .7, .55, .5, ('paint', 0xd8584a))
    with at(0, 3.55, D / 2 + .85, 0, rx=-.12):
        plaque([(math.cos(t) * 2.9, math.sin(t) * .55) for t in np.linspace(0, TAU, 25 if LV.now == 2 else 13)[:-1]], 0, .1, ('wood', 0x7a4f2a), ('wood', 0xe8d8b0), back=True); words('Mango Bay', .82, ('neon', 0xffa63a), 0, .06, .1, .05, font='script', far=True); words('TIKI BAR', .22, ('sign', 0x9ff0dc), 1.5, -.33, .1, .03)


@model('palapa')
def palapa():  # a thatched parasol over a table
    R = rnd(32); rod((0, 0, 0), (.03, 2.9, 0), .10, TRUNK, 8 if LV.now == 2 else 5); n, r = 8, 1.9
    for i in range(n):
        a, b = i / n * TAU, (i + 1) / n * TAU; P = [(math.sin(a) * r, 2.15, math.cos(a) * r), (math.sin(b) * r, 2.15, math.cos(b) * r), (0, 3.2, 0)]; thatch(P, R=R, course=.5, fringe=.22); face([(p[0], p[1] - .06, p[2]) for p in P[::-1]], ('bark', 0x6b5334))
    if LV.now: turn([(.62, .7), (.62, .75), (.05, .76)], ('wood', 0xa8855a), 14); [stool(math.sin(a) * 1.05, math.cos(a) * 1.05, 0, .46, 0x9a7848) for a in (.4, 2.0, 3.7, 5.2)]; man(math.sin(3.7) * 1.05, .02, math.cos(3.7) * 1.05, .6, 'sit', 0xf0b040, 0x3a5a70); lantern(.35, 2.35, .2)


@model('dive')
def dive():  # dive shop: a long low block painted like the reef
    R = rnd(33); w, d, h = 15.0, 8.4, 3.6; sea = ('plaster', 0x2f9aa6); W = ('plaster', 0xf2ead8)
    with at(0, 0, -.6):
        body(w, d, 0, h, W, [dict(x=-4.9, y=.5, w=3.6, h=2.2, kind='shop', bays=(3, 1), fr=('wood', 0x1f5f74)), dict(x=-1.7, y=.05, w=1.8, h=2.65, kind='french', leaf=('wood', 0xe0a23c)), dict(x=1.4, y=.5, w=3.0, h=2.2, kind='shop', bays=(2, 1), fr=('wood', 0x1f5f74)), dict(x=5.2, y=.02, w=3.2, h=2.8, kind='vent')], (), row(2, -3, 3, y=1, w=1.2, h=1.2), row(2, -3, 3, y=1, w=1.2, h=1.2), R=R, style='flat')
        bx(-w / 2 - .15, w / 2 + .15, h, h + .75, -d / 2 - .15, d / 2 + .15, sea, 'd'); bx(-w / 2 - .22, w / 2 + .22, h + .75, h + .87, -d / 2 - .22, d / 2 + .22, WHITE, 'd'); n = 24 if LV.now == 2 else 8  # a painted wave along the parapet
        for i in range(n): x = -w / 2 + w * i / n; s = w / n; bx(x, x + s, h + .02, h + .26 + .16 * math.sin(i * .9), d / 2 + .15, d / 2 + .19, ('plaster', 0x1c6f86), 'bd')
        roof_face([(-w / 2 - .3, 2.85, d / 2 + 2.3), (w / 2 + .3, 2.85, d / 2 + 2.3), (w / 2 + .3, 3.5, d / 2), (-w / 2 - .3, 3.5, d / 2)], ('metal', 0xd8dcd6)); q((w / 2 + .3, 2.8, d / 2 + 2.3), (-w / 2 - .3, 2.8, d / 2 + 2.3), (-w / 2 - .3, 3.45, d / 2), (w / 2 + .3, 3.45, d / 2), HAINT)
        for x in np.linspace(-w / 2, w / 2, 6): cb(x, 0, d / 2 + 2.1, .13, 2.85, .13, WHITE, 'ud')
        with at(0, h + 1.5, d / 2): bx(-4.4, 4.4, -.6, .7, -.1, .06, ('paint', 0x0f3f56)); words('BLUE HOLE DIVERS', .78, ('neon', 0x5fe4ff), 0, .16, .06, .05, font='fat', far=True, width=8); words('REEF TRIPS • TANKS • LESSONS', .26, ('sign', 0xffe08a), 0, -.38, .06, .02); neon([(-4.3, -.52), (4.3, -.52), (4.3, .62), (-4.3, .62)], ('neon', 0xff8a4a), .022, True, .08)
        if LV.now: ac(4, h, -2); ac(2.4, h, -2)
    if LV.now:
        for i in range(7 if LV.now == 2 else 3): x = -6.6 + i * (.34 if LV.now == 2 else .8); turn([(.10, .05), (.105, .12), (.105, .70), (.06, .80), (.03, .9)], ('paint', (0xe8c23c, 0xd8d8d4, 0x3a7ab0)[i % 3]), 9, x, 5.0)
        bar((-6.9, .55, 5.2), (-4.3, .55, 5.2), .04, .05, OLD); goods(3.9, 6.5, 0, 4.6, R, (0x23303a, 0x1f5f74, 0x23262a, 0xe0a23c)); pot(-.4, 5.6, 0, bloom=0xf08a3a); lantern(-1.7, 2.8, 4.2); lantern(5, 2.8, 4.2); lantern(-5, 2.8, 4.2)
    rod((8.2, 0, 4.2), (8.2, 7.4, 4.2), .05, WHITE, 6)
    for i in range(4 if LV.now else 1):  # red with a white bar: divers below
        k = 4 if LV.now else 1; u, v = i / k * 1.7, (i + 1) / k * 1.7; f = lambda x: .10 * math.sin(x * 4)
        for y0, y1, c in ((6.0, 6.4, 0xd02a2a), (6.4, 6.8, 0xf4f2ec), (6.8, 7.2, 0xd02a2a)): q((8.2 + u, y0 - u * .06, 4.2 + f(u)), (8.2 + v, y0 - v * .06, 4.2 + f(v)), (8.2 + v, y1 - v * .06, 4.2 + f(v)), (8.2 + u, y1 - u * .06, 4.2 + f(u)), ('fabric', c), both=True)


def pelican(x, y, z, ry=0, k=1.0):
    G, W, Y = ('fabric', 0x84786a), ('fabric', 0xf0e6cc), ('skin', 0xd0a05a)
    with at(x, y, z, ry, k):
        if LV.now == 0: cb(0, .1, 0, .3, .5, .5, G); return
        for s in (-1, 1): rod((s * .08, 0, .02), (s * .07, .2, 0), .02, Y, 4)
        ball(0, .40, -.04, .2, G, 9, 6, (.95, 1, 1.5)); [ball(s * .17, .42, -.12, .16, ('fabric', 0x6a5f54), 7, 5, (.4, .8, 1.7)) for s in (-1, 1)]; pipe([(0, .48, .2), (0, .66, .30), (0, .84, .24), (0, .96, .26)], .055, W, 6); ball(0, 1.0, .29, .085, W, 7, 5, (.85, 1, 1.1)); rod((0, .99, .35), (0, .62, .47), .035, Y, 5, .012); rod((0, .93, .36), (0, .62, .45), .05, ('skin', 0x9a7a50), 5, .01)


def trap(x, y, z, ry=0):  # a lobster trap of slats
    with at(x, y, z, ry):
        m = ('wood', 0x9a8566)
        if LV.now < 2: cb(0, 0, 0, .8, .42, .55, m); return
        cb(0, .02, 0, .72, .38, .47, ('wood', 0x3f352a))
        for i in range(5): v = .02 + i * .095; bx(-.4, .4, v, v + .05, .235, .27, m, 'b'); bx(-.4, .4, v, v + .05, -.27, -.235, m, 'f'); bx(-.4, .4, .40, .425, -.27 + i * .115, -.2 + i * .115, m, 'd'); bx(-.4, -.36, v, v + .05, -.25, .25, m, 'r'); bx(.36, .4, v, v + .05, -.25, .25, m, 'l')


@model('bait')
def bait():  # a grey shack that sells bait, ice and advice
    R = rnd(34); w, d, y, h = 6.4, 5.4, .35, 2.75; G = ('wood', 0xb3a78f)
    piers(-w / 2, w / 2, -d / 2, d / 2, y, 3, 3); body(w, d, y, y + h, G, [dict(x=-1.5, y=y + .9, w=2.2, h=1.25, kind='shop', fr=('wood', 0x2f7f86)), dict(x=1.6, y=y + .02, w=1.0, h=2.15, kind='door', leaf=('wood', 0x2f7f86))], (), [dict(x=0, y=y + .9, w=1, h=1.1)], [dict(x=0, y=y + .9, w=1, h=1.1)], R=R, fine=1)
    gable(-w / 2, w / 2, -d / 2, d / 2 + 1.6, y + h, 1.5, .3, m=('metal', 0xa0776a), wall=G, R=R, vent=False); bx(-w / 2, w / 2, y - .12, y, d / 2, d / 2 + 1.7, ('deck', 0x9a8a72)); [cb(x, 0, d / 2 + 1.55, .12, y + h, .12, OLD, 'ud') for x in (-w / 2 + .1, w / 2 - .1)]; steps(1.6, d / 2 + 1.7, y, 1.2, OLD)
    with at(0, y + h + .62, d / 2 + 1.62): bx(-1.5, 1.5, -.42, .38, -.02, .05, ('paint', 0xf0e2bc)); words('BAIT', .5, ('paint', 0xb8342a), 0, .08, .05, .02, font='fat', far=True); words('ICE • BEER • ADVICE', .16, ('paint', 0x24506a), 0, -.28, .05, .02, width=2.7)
    if LV.now:
        for i in range(6): x = -2.9 + i * .12; rod((x, y, d / 2 + .1), (x + .1, y + 2.3, d / 2 + .06), .012, ('paint', (0x2f5f86, 0xd8a03a, 0x23262a)[i % 3]), 4)
        cb(-2.2, y, d / 2 + .9, 1.3, .95, .75, ('metal', 0xf0f2f2)); words('ICE', .4, ('paint', 0x2f7fb0), -2.2, y + .5, d / 2 + 1.28, .02, font='fat'); lantern(.2, y + h - .1, d / 2 + .9); lantern(2.6, y + h - .1, d / 2 + .9)
        [trap(3.7 + (i % 2) * .85, .02 + (i // 4) * .44, 1.7 - (i // 2 % 2) * .6, .04 * i) for i in range(7)]; [ball(3.3 + i * .22, .13, 2.6 + (i % 2) * .2, .13, ('paint', (0xf07a3a, 0xf4f2ec, 0xf0d040)[i % 3]), 7, 5) for i in range(5)]; pelican(-1.6, y + h + .74, 1.2, .6); neon([(-2.35, 1.5), (-1.5, 1.5), (-1.5, 1.85), (-2.35, 1.85)], ('neon', 0xff5a3a), .014, True, d / 2 + .06); words('OPEN', .22, ('neon', 0x6fe8ff), -1.92, 1.67, d / 2 + .02, .02); ac(-w / 2 - .35, .3, -1, -PI / 2)


def rooms(n, bay, y, col, R, seats=True):
    """Motel rooms side by side on the wall at z = 0."""
    for i in range(n):
        x = (i - (n - 1) / 2) * bay; words(str(1 + i + (100 if y < 2 else 200)), .15, IRON, x - bay * .28 + .75, y + 1.7, 0, .02)
        if LV.now and seats: rocker(x + bay * .12, y, .7, col); lantern(x - bay * .28 + .75, y + 2.35, .16)
    return [o for i in range(n) for x in ((i - (n - 1) / 2) * bay,) for o in (dict(x=x - bay * .28, y=y + .02, w=1.0, h=2.15, kind='door', leaf=('wood', col)), dict(x=x + bay * .16, y=y + .75, w=1.9, h=1.35, nx=2, frame=.07))]


@model('motel')
def motel():  # one storey of rooms behind a covered walk, office at the end
    R = rnd(35); w, d, h = 30.0, 7.0, 3.0; col = 0x2f8f96; W = ('plaster', 0xffffff, 1.0); BR = ('stone', 0xd8b89a)
    with at(0, 0, -1.2):
        with at(0, .15, d / 2): f = rooms(7, 3.7, 0, col, R)
        body(w, d, 0, h, W, [dict(o, y=o['y'] + .15, x=o['x'] + 1.8) for o in f], row(7, -14, 14, y=1.6, w=.8, h=.6), (), (), R=R, style='flat'); bx(-w / 2 - .5, w / 2 + .5, h, h + .35, -d / 2 - .5, d / 2 + 2.3, WHITE); bx(-w / 2 - .56, w / 2 + .56, h + .35, h + .47, -d / 2 - .56, d / 2 + 2.36, ('metal', 0xf08a7a), 'd'); bx(-w / 2, w / 2, 0, .15, d / 2, d / 2 + 2.2, CON, 'db')
        for x in np.linspace(-w / 2 + 3.9, w / 2 - .2, 8):  # slanted posts, very 1957
            [bar((x + s * .32, .15, d / 2 + 2.0), (x + s * .02, h, d / 2 + 2.0), .07, .07, ('metal', col), caps=False) for s in (-1, 1)]
        for i in range(8 if LV.now else 0): cb(-12 + i * 3.7, h + .47, -1.5, .8, .6, .7, ('metal', 0xc4c8c6))
    with at(-w / 2 + 1.6, 0, 1.2):  # the office breaks forward
        body(4.6, 7.0, 0, 4.4, BR, [dict(x=0, y=.3, w=3.4, h=2.7, kind='shop', bays=(3, 1), fr=ALU)], (), [dict(x=1.6, y=.3, w=2.4, h=2.7, kind='shop', bays=(2, 1), fr=ALU)], [dict(x=-1.8, y=.05, w=1.2, h=2.5, kind='french')], R=R, style='flat'); P = [(-3.0, 4.4, 4.6), (3.4, 5.1, 4.6), (3.4, 5.1, -3.9), (-3.0, 4.4, -3.9)]; face(P, WHITE); face([(p[0], p[1] - .3, p[2]) for p in P[::-1]], ('wood', 0xe8cfa0)); q((-3.0, 4.1, 4.6), (3.4, 4.8, 4.6), (3.4, 5.1, 4.6), (-3.0, 4.4, 4.6), ('metal', 0xf08a7a)); q((3.4, 4.8, 4.6), (3.4, 4.8, -3.9), (3.4, 5.1, -3.9), (3.4, 5.1, 4.6), ('metal', 0xf08a7a)); q((-3.0, 4.1, -3.9), (-3.0, 4.1, 4.6), (-3.0, 4.4, 4.6), (-3.0, 4.4, -3.9), ('metal', 0xf08a7a))
        words('OFFICE', .4, ('neon', 0xff6a5a), 0, 3.45, 3.5, .04, font='plain', far=True); neon([(-2.9, 4.06, 4.62), (3.35, 4.74, 4.62)], ('neon', 0x4fe8ff), .03)
    if LV.now:
        [pot(x, 5.4, 0, .32, .5, col, bloom=0xf0609a, tall=.9) for x in (-9.2, 14.6)]; cb(-8.8, .15, 3.0, .9, 1.8, .7, ('sign', 0xd8483c)); words('ICE', .4, ('neon', 0xbfefff), -8.8, 1.4, 3.36, .02, font='fat')


@model('lodge')
def lodge():  # two storeys with an outside stair, doors in sherbet colours
    R = rnd(36); w, d, y1, h = 21.0, 7.4, 3.1, 6.2; W = ('plaster', 0xffffff, 1.0); C = [0xf08a6a, 0x4fb0a8, 0xf0b84a]
    with at(0, 0, -1.4):
        F = [o for k, y in enumerate((.1, y1)) for i in range(5) for x in ((i - 2) * 4.0 + 1.0,) for o in (dict(x=x - 1.1, y=y + .02, w=1.0, h=2.15, kind='door', leaf=('wood', C[(i + k) % 3])), dict(x=x + .7, y=y + .7, w=1.9, h=1.4, nx=2))]; body(w, d, 0, h, W, F, row(5, -10, 10, y=1.6, w=.8, h=.6) + row(5, -10, 10, y=4.7, w=.8, h=.6), (), (), R=R, style='flat')
        z0, z1 = d / 2, d / 2 + 1.7; bx(-w / 2, w / 2, 0, .1, z0, z1 + .3, CON, 'db'); bx(-w / 2, w / 2, y1 - .16, y1, z0, z1, CON, 'b'); rail((-w / 2, z1 - .05), (w / 2 - 3.2, z1 - .05), y1, ('metal', 0xf4f1e8), 1.0, 'cross'); bx(-w / 2 - .4, w / 2 + .4, h, h + .3, -d / 2 - .4, z1 + .5, WHITE); bx(-w / 2 - .46, w / 2 + .46, h + .3, h + .42, -d / 2 - .46, z1 + .56, ('metal', 0x4fb0a8), 'd')
        for x in np.linspace(-w / 2 + .1, w / 2 - .1, 6): cb(x, 0, z1 - .05, .14, h, .14, WHITE, 'ud')
        for i in range(15 if LV.now == 2 else 5): n = 15 if LV.now == 2 else 5; t = i / n; bx(w / 2 - 3.1 + 0 * t, w / 2 - 1.9, y1 * (1 - t) - .16, y1 * (1 - t), z1 + t * 3.9, z1 + (t + 1 / n) * 3.9, CON)
        [bar((x, y1 + .95, z1), (x, .95, z1 + 3.9), .05, .05, ('metal', 0xf4f1e8)) for x in (w / 2 - 3.1, w / 2 - 1.9)]
        if LV.now: [lantern((i - 2) * 4.0 + .55, y + 2.3, z0 + .18) for y in (.1, y1) for i in range(5)]; [cb(-8 + i * 4, h + .42, -1, 1, .7, .9, ('metal', 0xc4c8c6)) for i in range(5)]; [rocker((i - 2) * 4 + 1.6, .1, z0 + .8, C[i % 3]) for i in range(5)]
    with at(-w / 2 - .5, 0, 5.2, 0):  # a fin with the name on it
        bx(-.18, .18, 0, 9.4, -1.5, 1.5, ('stone', 0xc9785f)); bx(-.2, .2, 9.4, 9.52, -1.55, 1.55, WHITE)
        for s in (1, -1):
            with at(s * .19, 0, 0, s * PI / 2): [words(c, 1.0, ('neon', 0xff6fae), 0, 8.5 - i * 1.12, 0, .05, font='plain', far=True) for i, c in enumerate('LAGOON')]; words('Blue', .9, ('neon', 0x5fe4ff), 0, 1.9, 0, .04, font='script')


def pylon_(name, lines, a, b, tag):
    @model(name)
    def pylon():
        for x in (-1.15, 1.0): cb(x, 0, 0, .22, 7.6, .22, ('metal', 0xe8e2d4), 'd')
        cb(0, 0, 0, 3.4, .5, 1.2, ('stone', 0xc4a88a), 'd'); neonm = ('neon', a), ('neon', b)
        bx(-2.0, 1.9, 4.2, 6.6, -.2, .2, ('paint', 0x14323e)); plaque([(-1.4, 2.95), (1.4, 2.95), (1.4, 3.75), (-1.4, 3.75)], -.13, .13, ('paint', 0xf0e6d0), back=True)
        P = [(-2.2, 6.75), (-2.2, 7.35), (1.3, 7.35), (1.3, 7.8), (2.7, 6.95), (1.3, 6.1), (1.3, 6.75)]  # an arrow over the top
        with at(0, .55, 0): plaque(P, -.12, .12, ('paint', shade(a, .55)), ('metal', 0xe8e2d4), back=True)
        for s in (0, PI):
            with at(0, 0, 0, s):
                words(lines[0], .95, neonm[0], -.05, 5.75, .2, .05, font='script', far=True, width=3.5); words(lines[1], .52, neonm[1], -.05, 4.75, .2, .04, font='fat', far=True, width=3.2); words(tag, .34, ('neon', 0xff5a3a), 0, 3.35, .13, .03, font='fat', far=True, width=2.5); neon([(-1.92, 4.28), (1.82, 4.28), (1.82, 6.52), (-1.92, 6.52)], neonm[1], .022, True, .22)
        for s in (1, -1): neon([(x * .97, y + .55 + (.08 if y < 7 else -.08)) for x, y in P], ('neon', 0xffd04a), .028, True, s * .15)
        if LV.now: R = rnd(5); greens(-1.6, 1.6, .5, 0, .8, R, .45, 0xf0609a)


pylon_('pylon0', ('Coral Sands', 'MOTEL'), 0xff5fa8, 0x48f0ff, 'VACANCY'); pylon_('pylon1', ('Sandpiper', 'INN • POOL'), 0xffb03a, 0xff5f8a, 'YES, ROOMS')


# ------------------------------------------------------------------------------------------------ houses on legs

def legs(x0, x1, z0, z1, y, nx, nz, m=CON):
    for x in np.linspace(x0, x1, nx):
        for z in np.linspace(z0, z1, nz): cb(x, -1.2, z, .34, y + 1.2, .34, m, 'ud')
    if LV.now == 2:
        for z in (z0, z1): [bar((a, y * .55, z), (b, y - .1, z), .05, .14, OLD, caps=False) for a, b in ((x0, x0 + (x1 - x0) / (nx - 1)), (x1, x1 - (x1 - x0) / (nx - 1)))]


def flight(x, z, y, w=1.1, ry=0, m=OLD):
    """An outside stair from the ground up to a deck, coming down towards +z."""
    with at(x, 0, z, ry):
        n = max(3, round(y / .19)) if LV.now == 2 else 4; run = y * 1.25
        for i in range(n): t = i / n; bx(-w / 2, w / 2, y * (1 - t) - .06 if LV.now == 2 else y * (1 - t) - y / n, y * (1 - t), run * t, run * (t + 1 / n), ('deck', 0xb9a78c), '' if LV.now == 2 else 'b')
        for s in (-1, 1): bar((s * w / 2, y - .12, 0), (s * w / 2, -.05, run), .05, .22, m); bar((s * w / 2, y + .9, 0), (s * w / 2, .9, run), .06, .05, WHITE); [bar((s * w / 2, y * (1 - t) - .1, run * t), (s * w / 2, y * (1 - t) + .9, run * t), .06, .06, WHITE, caps=False) for t in (0, .33, .66, .98)]


def boat_under(x, z):
    with at(x, .72, z, .1): hull(5.4, 1.9, .55, ('paint', 0xf2f0ea), sheer=.3, draft=.35, rub=None); cb(0, .2, -.3, .7, .85, .6, WHITE); cb(0, .0, -2.7, .4, .9, .35, ('paint', 0x23262a)); [cb(s * .5, -.7, -.6, .12, .4, 1.6, IRON) for s in (-1, 1)]


@model('stilts0')
def stilts0():  # square, a deck all round, hipped tin roof
    R = rnd(41); y, h, w, d, g = 3.0, 2.9, 7.4, 6.6, 1.6; W, D = w + 2 * g, d + 2 * g; col = TEAL
    legs(-W / 2 + .3, W / 2 - .3, -D / 2 + .3, D / 2 - .3, y - .2, 4, 3); body(w, d, y, y + h, CLAP, [dict(x=-2.3, y=y + .02, w=1.9, h=2.2, kind='french'), dict(x=.4, y=y + .8, w=1.5, h=1.3, nx=2, shut=col, bahama=1), dict(x=2.7, y=y + .8, w=1.1, h=1.3, shut=col, bahama=1)], row(3, -3.4, 3.4, y=y + .8, w=1.1, h=1.3), row(2, -3, 3, y=y + .8, w=1.1, h=1.3, shut=col, bahama=1), row(2, -3, 3, y=y + .8, w=1.1, h=1.3, shut=col, bahama=1), R=R, fine=1)
    slab_poly([(-W / 2, -D / 2), (-W / 2, D / 2), (W / 2, D / 2), (W / 2, -D / 2)], y - .22, y, PINE); C = [(-W / 2 + .06, -D / 2 + .06), (-W / 2 + .06, D / 2 - .06), (W / 2 - .06, D / 2 - .06), (W / 2 - .06, -D / 2 + .06)]
    for i in range(4):
        a, b = C[i], C[(i + 1) % 4]
        if i == 1: rail(a, (1.0, a[1]), y); rail((2.4, a[1]), b, y)
        else: rail(a, b, y)
    n = [4, 5, 4, 5]; [post(*(np.array(C[i]) * (1 - t) + np.array(C[(i + 1) % 4]) * t), y, h - .1, WHITE, 'square') for i in range(4) for t in np.linspace(0, 1, n[i])[:-1]]
    hip(-W / 2, W / 2, -D / 2, D / 2, y + h - .12, 2.4, .4, m=TIN); flight(1.7, D / 2, y, 1.2)
    if LV.now: rocker(-3.6, y, d / 2 + .8, 0xe0a23c); rocker(-.2, y, d / 2 + .8, 0xe0a23c); boat_under(-2.2, .2); cb(2.6, 0, -1.6, 1.8, 1.1, .5, ('paint', 0xe8e4da)); lantern(-1.0, y + h - .15, d / 2 + .8); lantern(3.0, y + h - .15, d / 2 + .8); lantern(-2, y - .25, 1.6); ac(w / 2 - .6, 0, -D / 2 + .5)


@model('stilts1')
def stilts1():  # a tall gable full of glass that looks at the water
    R = rnd(42); y, h, w, d = 3.2, 2.9, 7.6, 9.0; T = y + h; col = 0x34506a; zf = d / 2
    legs(-w / 2 + .2, w / 2 - .2, -d / 2 + .2, zf + 2.0, y - .2, 3, 4); body(w, d, y, T, CLAP, [dict(x=-1.9, y=y + .02, w=2.6, h=2.3, kind='french', nx=2), dict(x=1.7, y=y + .3, w=2.6, h=2.0, nx=3)], row(3, -3.4, 3.4, y=y + .8, w=1.1, h=1.3), row(3, -3.8, 3.8, y=y + .7, w=1.0, h=1.5, shut=col), row(3, -3.8, 3.8, y=y + .7, w=1.0, h=1.5, shut=col), R=R, fine=1)
    gable(-w / 2, w / 2, -d / 2, zf + 2.4, T, 3.1, .5, m=('metal', 0x8fa0a6), R=R, end=[dict(x=0, y=T + .25, w=2.4, h=1.7, nx=3, ny=2, frame=.08)]); slab_poly([(-w / 2, -d / 2), (-w / 2, zf + 2.3), (w / 2, zf + 2.3), (w / 2, -d / 2)], y - .22, y, PINE)
    rail((-w / 2 + .06, zf), (-w / 2 + .06, zf + 2.24), y, style='cross'); rail((-w / 2 + .06, zf + 2.24), (w / 2 - .06, zf + 2.24), y, style='cross'); [post(x, zf + 2.24, y, h, WHITE, 'square') for x in (-w / 2 + .06, -w / 6, w / 6, w / 2 - .06)]; flight(w / 2 + .7, zf + 1.4, y, 1.1); slab_poly([(w / 2, zf + .2), (w / 2, zf + 1.4), (w / 2 + 1.3, zf + 1.4), (w / 2 + 1.3, zf + .2)], y - .22, y, PINE); cb(w / 2 + 1.2, -1, zf + .3, .2, y + .8, .2, CON, 'ud')
    if LV.now: table(-1.8, zf + 1.2, y, 0xf2efe6, 2, col); rocker(1.6, y, zf + 1.1); lantern(0, T - .1, zf + 1.2); lantern(-2, y - .25, 1); lantern(2, y - .25, 1); board(-3.2, zf + 1.6, 2.3, 0xf08a3a); board(-2.6, zf + 1.6, 2.1, 0x4fb8c8); cb(1.6, 0, -1.8, 2.6, y - .22, 2.6, ('wood', 0xffffff, .8), 'ud'); chimney_(2.0, -2.2, T + 1.2)


def chimney_(x, z, y): turn([(.12, y), (.12, y + 1.6), (.2, y + 1.62), (.2, y + 1.8), (.02, y + 1.95)], ('metal', 0xb9bcb8), 8, x, z)


@model('stilts2')
def stilts2():  # eight sides, a lookout on top
    R = rnd(43); y, h, r = 2.9, 2.9, 4.3; n = 8; TQ = 0x3f8f7a; at8 = lambda i, k: (math.sin((i + .5) / n * TAU) * k, math.cos((i + .5) / n * TAU) * k); o = r + 1.7
    for i in range(n): p = at8(i, r - .2); cb(p[0], -1.2, p[1], .36, y + 1.0, .36, CON, 'ud'); p = at8(i, o - .2); cb(p[0], -1.2, p[1], .24, y + 1.0, .24, CON, 'ud')
    slab_poly([at8(-i, o) for i in range(n)][::-1], y - .22, y, PINE)
    for i in range(n):
        a, b = np.array(at8(i - 1, r)), np.array(at8(i, r)); m = (a + b) / 2; e = np.linalg.norm(b - a); ang = i / n * TAU
        with at(m[0], 0, m[1], ang): facade(-e / 2, e / 2, y, y + h, [dict(x=0, y=y + (.02 if i in (0, 4) else .75), w=1.7, h=2.2 if i in (0, 4) else 1.45, kind='french' if i in (0, 4) else 'sash', nx=2, shut=None if i in (0, 4) else TQ)], CLAP, R=R, fine=1, corners=False); bx(-e / 2 - .05, -e / 2 + .05, y, y + h, 0, .05, WHITE, 'b'); bx(-e / 2, e / 2, y + h - .2, y + h, 0, .05, WHITE, 'b')
        a, b = at8(i - 1, o - .06), at8(i, o - .06)
        if i != 0: rail(a, b, y)
        if LV.now: post(b[0], b[1], y, h - .35, WHITE, 'square')
        P = [(*[v for v in (at8(i - 1, o + .5)[0], y + h - .5, at8(i - 1, o + .5)[1])],), (at8(i, o + .5)[0], y + h - .5, at8(i, o + .5)[1]), (at8(i, 1.2)[0], y + h + 1.7, at8(i, 1.2)[1]), (at8(i - 1, 1.2)[0], y + h + 1.7, at8(i - 1, 1.2)[1])]; roof_face(P, ('metal', 0xc98a70), .5 if LV.now else 0); face([(p[0], p[1] - .06, p[2]) for p in P[::-1]], HAINT)
        a, b = np.array(at8(i - 1, 1.15)), np.array(at8(i, 1.15)); m = (a + b) / 2; e = np.linalg.norm(b - a)
        with at(m[0], 0, m[1], ang): q((-e / 2, y + h + 1.5, 0), (e / 2, y + h + 1.5, 0), (e / 2, y + h + 2.6, 0), (-e / 2, y + h + 2.6, 0), GLASSY, uv=[(0, 0), (1, 0), (1, 1), (0, 1)], seed=i / 8)
        roof_face([(at8(i - 1, 1.7)[0], y + h + 2.55, at8(i - 1, 1.7)[1]), (at8(i, 1.7)[0], y + h + 2.55, at8(i, 1.7)[1]), (0, y + h + 3.5, 0)], ('metal', 0xc98a70), 0)
    flight(0, o * .92, y, 1.5)
    if LV.now: rocker(-2.4, y, r + .7); rocker(3.6, y, 3.2); lantern(-1.8, y + h - .55, r + .8); lantern(1.8, y + h - .55, r + .8); boat_under(0, 0)


# ------------------------------------------------------------------------------------------------ trailers and stands

@model('silver')
def silver():  # a polished aluminium trailer under its awning
    L, W, H, y = 7.6, 2.4, 2.55, .55; AL = ('metal', 0xdfe5e8); n = 12 if LV.now == 2 else 8 if LV.now else 5; T = np.linspace(-1, 1, 15 if LV.now == 2 else 9 if LV.now else 5)
    rows = []
    for t in T:
        e = abs(t); k = 1 if e < .62 else math.sqrt(max(0, 1 - ((e - .62) / .38) ** 2.3)); k = max(k, .12); rows.append([(t * L / 2, y + H * (.5 - .5 * k * (1 if v < 0 else 1)) * 1 + (H * k) * (.5 + .5 * v), u * W / 2 * (k * .55 + .45)) for u, v in [(math.copysign(abs(math.cos(a)) ** .55, math.cos(a)), math.copysign(abs(math.sin(a)) ** .62, math.sin(a))) for a in np.linspace(0, TAU, n * 2 + 1)[:-1]]])
    rr = np.array(rows); nn = rr - rr.mean(1, keepdims=True); nn[:, :, 0] = np.sign(rr[:, :, 0]) * np.maximum(0, np.abs(rr[:, :, 0]) - L * .31) * .9; ring_sheet(rr, AL, closed=True, N=nn / np.linalg.norm(nn, axis=2, keepdims=True))
    for r, s in ((rows[0], -1), (rows[-1], 1)): c = np.mean(r, 0); [face([c, a, b] if s < 0 else [c, b, a], AL) for a, b in zip(r, r[1:] + r[:1])]
    for x, w, z in ((-2.2, 1.3, 1), (1.9, 1.1, 1), (-1.4, 1.5, -1), (1.8, 1.3, -1)):
        with at(x, 0, z * (W / 2 + .005), 0 if z > 0 else PI): bx(-w / 2 - .05, w / 2 + .05, y + 1.15, y + 1.95, 0, .03, IRON, 'b'); pane(-w / 2, w / 2, y + 1.2, y + 1.9, .035, .3 + x)
    with at(0, 0, W / 2 + .005): bx(-.42, .42, y + .15, y + 2.1, 0, .03, STEEL, 'b'); pane(-.2, .2, y + 1.3, y + 1.8, .035, .7); bx(-.5, .5, .12, .3, .1, .6, ALU)
    if LV.now:
        for z in (-1, 1): [bx(-2.8, 2.8, y + v, y + v + .03, z * W / 2 - .01, z * W / 2 + .015, STEEL, '') for v in (.55, 1.05)]
        for z in (-1, 1): [ball(x, .36, z * 1.0, .36, ('rubber', 0x1c1d20), 12, 6, (1, 1, .35)) for x in (-.6, .3)]
    bar((L / 2 - .3, .5, 0), (L / 2 + 1.1, .5, 0), .12, .1, IRON); cb(L / 2 + .9, 0, 0, .1, .5, .1, IRON); [cb(x, 0, z, .12, y + .2, .12, IRON, 'ud') for x in (-2.9, 2.7) for z in (-.8, .8)]
    stripes(-2.9, 2.4, 2.75, W / 2, 2.3, .45, 0xf4efe0, 0x2f9a96, 14); [rod((x, 0, W / 2 + 2.25), (x, 2.3, W / 2 + 2.25), .025, ALU, 5) for x in (-2.8, 2.3)]
    if LV.now:
        table(-1.4, W / 2 + 1.3, 0, 0xf2efe6, 2, 0xf08a6a); bulbs((-2.8, 2.36, W / 2 + 2.3), (2.3, 2.36, W / 2 + 2.3), 10, .22); turn([(.32, 0), (.3, .3), (.12, .34)], ('metal', 0x2b2d31), 9, 1.9, 2.9); man(-1.4 + .85, .02, W / 2 + 1.35, PI / 2 + PI, 'sit', 0xf0b040, 0x4a6a80, hat=0xe8dcc0)
        for x, z in ((3.4, 2.4), (3.8, 2.9)): rod((x, 0, z), (x, .5, z), .012, IRON, 3); ball(x, .62, z, .14, ('paint', 0xf07aa0), 7, 5, (.8, .8, 1.3)); pipe([(x, .66, z + .15), (x, .86, z + .24), (x, .98, z + .16), (x, .96, z + .30)], .03, ('paint', 0xf07aa0), 5)


@model('mobile')
def mobile():  # a mobile home that has not moved for forty years
    R = rnd(45); L, W, y, h = 12.0, 3.9, .7, 2.5; m = ('metal', 0xffffff, 1.0)
    bx(-L / 2 + .05, L / 2 - .05, 0, y, -W / 2 + .05, W / 2 - .05, ('wood', 0xe0d8c4), 'ud'); body(L, W, y, y + h, m, [dict(x=-4.2, y=y + .8, w=1.8, h=1.1, nx=3), dict(x=-1.6, y=y + .02, w=.95, h=2.05, kind='door', leaf=('wood', 0xe8a03c)), dict(x=1.2, y=y + .9, w=1.3, h=.95, nx=2), dict(x=4.2, y=y + .9, w=1.3, h=.95, nx=2)], row(4, -5, 5, y=y + .9, w=1.1, h=.9), [dict(x=0, y=y + .7, w=2.2, h=1.3, nx=3)], [dict(x=0, y=y + .9, w=1.2, h=.9)], R=R, style='flat')
    if LV.now: [bx(-L / 2 - .02, L / 2 + .02, y + v, y + v + .3, W / 2, W / 2 + .025, ('metal', 0xf4f1e8), 'b') for v in (.05,)]
    P = [(-L / 2 - .2, y + h, W / 2 + .2), (L / 2 + .2, y + h, W / 2 + .2), (L / 2 + .2, y + h + .4, 0), (-L / 2 - .2, y + h + .4, 0)]; roof_face(P, TIN); roof_face([(-p[0], p[1], -p[2]) for p in P], TIN); bx(-L / 2 - .2, L / 2 + .2, y + h - .1, y + h, -W / 2 - .2, W / 2 + .2, WHITE); [face([(s * (L / 2 + .2), y + h, W / 2 * s + .2 * s), (s * (L / 2 + .2), y + h, -W / 2 * s - .2 * s), (s * (L / 2 + .2), y + h + .4, 0)], WHITE) for s in (1, -1)]
    x0, x1, z0, z1 = -3.6, 2.6, W / 2, W / 2 + 2.6; bx(x0, x1, y - .14, y, z0, z1, ('deck', 0xa89478)); piers(x0, x1, z0 + .2, z1 - .1, y - .14, 3, 2, s=.2); roof_face([(x0 - .2, y + 2.2, z1 + .2), (x1 + .2, y + 2.2, z1 + .2), (x1 + .2, y + h, z0), (x0 - .2, y + h, z0)], ('metal', 0xe4e6e0)); q((x1 + .2, y + 2.14, z1 + .2), (x0 - .2, y + 2.14, z1 + .2), (x0 - .2, y + h - .06, z0), (x1 + .2, y + h - .06, z0), WHITE); [post(x, z1 - .08, y, 2.15, WHITE, 'square') for x in (x0 + .1, -.5, x1 - .1)]; rail((x0 + .1, z1 - .08), (-2.2, z1 - .08), y); rail((-.9, z1 - .08), (x1 - .1, z1 - .08), y); steps(-1.55, z1, y, 1.2, OLD)
    if LV.now: rocker(.4, y, z0 + 1.0, 0x4fb0a8); rocker(1.6, y, z0 + 1.0, 0x4fb0a8); lantern(-.6, y + 2.3, z0 + .5); pot(2.9, z1 + .4, 0, bloom=0xf0609a); pot(-4.2, z0 + .5, 0, bloom=0xf0c040); ac(5.2, 0, W / 2 + .5); bulbs((x0, y + 2.05, z1 + .15), (x1, y + 2.05, z1 + .15), 11, .2); rod((5.4, y + h, -1), (5.4, y + h + 2.2, -1), .025, STEEL, 4); [rod((4.9 + i * .1, y + h + 1.7 + i * .12, -1), (5.9 - i * .1, y + h + 1.7 + i * .12, -1), .012, STEEL, 3) for i in range(4)]


@model('pie')
def pie():  # a booth with half a key lime pie on its roof
    R = rnd(46); m = ('wood', 0xf4f0dc); g = 0x6fb84a; body(4.4, 3.0, 0, 2.6, m, [dict(x=0, y=1.0, w=3.4, h=1.15, kind='shop', bays=(2, 1), fr=('wood', g))], (), [dict(x=0, y=.05, w=.9, h=2.1, kind='door', leaf=('wood', g))], (), R=R, fine=1); bx(-2.4, 2.4, 2.6, 2.8, -1.7, 1.7, ('wood', g)); bx(-1.9, 1.9, .93, 1.0, 1.5, 2.0, ('wood', 0xa8855a)); stripes(-2.1, 2.1, 2.5, 1.5, 1.3, .5, 0xf6f2e6, g)
    n = 14 if LV.now == 2 else 7; A = np.linspace(0, PI, n + 1); r = 1.6  # the pie
    with at(0, 2.85, -.2, 0, rx=.12):
        for a, b in zip(A, A[1:]):
            c = lambda t, r, y: (math.cos(t) * r, y, -math.sin(t) * r * .8)
            q(c(b, r * .9, .0), c(a, r * .9, .0), c(a, r * 1.08, .75), c(b, r * 1.08, .75), ('plaster', 0xc89a5a)) ; face([c(b, r * 1.08, .75), c(a, r * 1.08, .75), c(a, r * .98, .8), c(b, r * .98, .8)][::-1], ('plaster', 0xd9b070)); face([(0, .95, 0), c(a, r, .8), c(b, r, .8)], ('plaster', 0xf6f0d8))
        q((-r * .9, 0, 0), (r * .9, 0, 0), (r * 1.02, .55, 0), (-r * 1.02, .55, 0), ('plaster', 0xc4dc72)); face([(-r * 1.02, .55, 0), (r * 1.02, .55, 0), (r, .8, 0), (0, .97, 0), (-r, .8, 0)][:4], ('plaster', 0xfaf4e0)); face([(-r * 1.02, .55, 0), (0, .97, 0), (-r, .8, 0)], ('plaster', 0xfaf4e0)); [ball(math.cos(t) * r * .6, .98, -math.sin(t) * r * .5, .22, ('plaster', 0xffffff), 7, 5) for t in np.linspace(.3, 2.8, 5)]; turn([(.42, 0), (.42, .06), (.02, .07)], ('paint', 0x5f9a3a), 14, .8, -.1)
    with at(0, 2.62, 1.72): words('KEY LIME PIE', .42, ('neon', 0x9dff6a), 0, .32, 0, .05, font='slab', far=True, width=4.2)
    if LV.now: man(-.6, .0, .4, 0, 'stand', 0xf4f0e6, 0x3a4a3a); lantern(1.3, 2.35, 2.0); lantern(-1.3, 2.35, 2.0); [turn([(.14, 1.0), (.17, 1.05), (.15, 1.08), (.02, 1.1)], ('plaster', 0xd8dc8a), 10, x, 1.75) for x in (-.3, .15, .6)]; table(3.3, 1.9, 0, 0xf2efe6, 2, g, .5); table(-3.4, 1.7, 0, 0xf2efe6, 2, g, 2); pot(2.0, 2.3, 0, bloom=0xf0c040)


@model('fuel')
def fuel():  # a filling station with a swooping canopy
    R = rnd(47); W = ('plaster', 0xf4efe2); RD = ('metal', 0xd8543c); w = 9.0
    with at(0, 0, -5.4):
        body(w, 5.6, 0, 3.6, W, [dict(x=-1.4, y=.3, w=4.6, h=2.6, kind='shop', bays=(4, 1), fr=ALU), dict(x=2.6, y=.05, w=1.2, h=2.6, kind='french', leaf=ALU, frame=.06)], (), (), (), R=R, style='flat'); bx(-w / 2 - .1, w / 2 + .1, 3.6, 4.3, -2.9, 2.95, ('metal', 0x2f8f96), 'd'); bx(-w / 2 - .16, w / 2 + .16, 4.3, 4.4, -2.96, 3.0, WHITE); words('SNACKS • ICE • BAIT', .36, ('sign', 0xfff0c0), 0, 3.95, 2.95, .03)
        if LV.now: ac(-2, 4.4, -.6); ac(1, 4.4, -.6); cb(4.0, 0, 3.4, .8, 1.7, .7, ('sign', 0x3f8fd0)); [cb(-3.9 + i * .5, 0, 3.3, .42, .42, .42, ('paint', (0xe8c23c, 0x3a8a5a)[i % 2])) for i in range(3)]
    A = [(-7.6, 4.5), (-4.6, 4.15), (0, 4.3), (4.6, 5.0), (7.6, 6.0)]  # the canopy, a long lazy curve
    for (x0, y0), (x1, y1) in zip(A, A[1:]): q((x0, y0 + .5, 4.6), (x1, y1 + .5, 4.6), (x1, y1 + .5, -1.6), (x0, y0 + .5, -1.6), W); q((x1, y1, 4.6), (x0, y0, 4.6), (x0, y0, -1.6), (x1, y1, -1.6), ('sign', 0xf4ecd8)); q((x0, y0, 4.6), (x1, y1, 4.6), (x1, y1 + .5, 4.6), (x0, y0 + .5, 4.6), RD); q((x1, y1, -1.6), (x0, y0, -1.6), (x0, y0 + .5, -1.6), (x1, y1 + .5, -1.6), RD); neon([(x0, y0 + .25, 4.63), (x1, y1 + .25, 4.63)], ('neon', 0x4fe8ff), .03)
    q((7.6, 6.0, 4.6), (7.6, 6.0, -1.6), (7.6, 6.5, -1.6), (7.6, 6.5, 4.6), RD); q((-7.6, 4.5, -1.6), (-7.6, 4.5, 4.6), (-7.6, 5.0, 4.6), (-7.6, 5.0, -1.6), RD)
    for x, y in ((-3.9, 4.2), (3.9, 4.9)):
        cb(x, 0, 1.5, .3, y, .5, RD, 'ud'); bx(x - 1.9, x + 1.9, 0, .16, .9, 2.1, CON, 'd')
        for s in (-1, 1):
            with at(x + s * 1.0, .16, 1.5): cb(0, 0, 0, .8, 1.25, .5, ('paint', 0xf2ede0)); cb(0, 1.25, 0, .8, .5, .42, RD); [q(*[(p[0] * k, p[1], k * .26) for p in ((-.28, .85), (.28, .85), (.28, 1.12), (-.28, 1.12))], ('sign', 0x9fe0d0)) for k in (1, -1)]; turn([(.02, 1.75), (.24, 1.9), (.26, 2.1), (.18, 2.28), (.02, 2.32)], ('lamp', 0xfff0d0), 10); LV.now and pipe([(.42, 1.2, .1), (.6, .7, .2), (.5, .25, .25), (.44, .8, .2)], .02, ('rubber', 0x1c1d20), 5)
    with at(-9.0, 0, 3.4): cb(0, 0, 0, .3, 7.5, .3, STEEL, 'd'); bx(-1.5, 1.5, 5.6, 7.7, -.18, .18, ('paint', 0x20344a)); words('Sunset', .85, ('neon', 0xff7a4a), 0, 6.95, .18, .05, font='script', far=True, width=2.8); words('FUEL', .62, ('neon', 0x5fe8ff), 0, 6.1, .18, .05, font='fat', far=True); words('Sunset', .85, ('neon', 0xff7a4a), 0, 6.95, -.18, .05, PI, font='script', far=True, width=2.8); words('FUEL', .62, ('neon', 0x5fe8ff), 0, 6.1, -.18, .05, PI, font='fat', far=True)


# ------------------------------------------------------------------------------------------------ giants

@model('lobster', reach=3)
def lobster():  # nine metres of painted spiny lobster on its plinth
    RD, OR, CR = ('paint', 0xb8402c), ('paint', 0xd8703c), ('paint', 0xe8c08a); n = 12 if LV.now == 2 else 8
    slab_poly([(math.cos(a) * 4.6, -math.sin(a) * 6.4) for a in np.linspace(0, TAU, 25)[:-1]], 0, .7, ('stone', 0xc8b89a)); slab_poly([(math.cos(a) * 4.2, -math.sin(a) * 6.0) for a in np.linspace(0, TAU, 25)[:-1]], .7, .74, ('sand', 0xe0cfa4))
    def ring(z, w, h, y): return [(math.cos(a) * w, y + (math.sin(a) * h if math.sin(a) > 0 else math.sin(a) * h * .45), z) for a in np.linspace(0, TAU, n * 2 + 1)[:-1]]
    for z0, w0, z1, w1, y0, y1 in ((3.0, .55, 2.2, 1.15, 2.3, 2.3), (2.2, 1.15, .4, 1.5, 2.3, 2.3), (.4, 1.5, -.6, 1.35, 2.3, 2.25)): ring_sheet(np.array([ring(z0, w0, w0 * .95, y0), ring(z1, w1, w1 * .95, y1)]), RD)
    face(ring(3.0, .55, .52, 2.3)[:4], RD) ; ball(0, 2.35, 2.9, .55, RD, n, 6)
    for i in range(6): z = -.5 - i * .72; w = 1.25 - i * .10; y = 2.2 - i * .13 - (.10 * max(0, i - 3)); ring_sheet(np.array([ring(z, w, w * .82, y), ring(z - .45, w * 1.04, w * .86, y - .04), ring(z - .76, w * .9, w * .75, y - .1)]), RD if i % 2 else OR)
    for k in (-2, -1, 0, 1, 2):  # tail fan
        with at(0, 1.35, -4.7, PI + k * .42): plaque_flat([(-.32, 0), (.32, 0), (.52, 1.3), (0, 1.75), (-.52, 1.3)], OR if k % 2 else RD)
    for s in (-1, 1):
        ball(s * .42, 2.85, 3.05, .17, ('paint', 0x16181c), 8, 6); pipe([(s * .4, 2.5, 3.2), (s * .9, 3.6, 4.0), (s * 2.0, 5.2, 3.2), (s * 3.2, 6.2, .8), (s * 3.8, 6.3, -1.6)], .11, OR, 6); pipe([(s * .25, 2.3, 3.3), (s * .5, 2.6, 4.3), (s * .9, 3.2, 4.9)], .06, OR, 5)
        for i in range(5): z = 2.0 - i * .62; pipe([(s * 1.0, 1.9, z), (s * 2.1, 2.7 - .1 * i, z + .35 - i * .2), (s * 2.9, 1.7, z + .6 - i * .34), (s * 3.2, .74, z + .7 - i * .4)], .13, OR if i % 2 else RD, 6)
        if LV.now == 2: [rod((s * w * .6, 2.3 + w * .75, z), (s * w * .75, 2.3 + w * 1.05, z + .22), .07, CR, 5, .01) for z, w in ((2.4, 1.1), (1.7, 1.25), (1.0, 1.4), (.2, 1.45))]
    with at(0, 0, 6.0): bx(-2.4, 2.4, .1, 1.3, .3, .5, ('paint', 0x1f5f6e)); words('BIG LOU', .62, ('neon', 0xff8a4a), 0, .85, .5, .05, font='fat', far=True); words('SHE WAS THIS BIG', .22, ('sign', 0xf4ecd0), 0, .38, .5, .02)


def plaque_flat(P, m):
    """A flat piece lying down, its outline on (x, z), seen from both sides."""
    for i in range(1, len(P) - 1): face([(P[0][0], 0, P[0][1]), (P[i][0], .12, P[i][1]), (P[i + 1][0], .12, P[i + 1][1])], m, both=True)


@model('conch', reach=3)
def conch():  # a pink conch shell as big as a bus, with a doorway in its lip
    n, k = (34, 14) if LV.now == 2 else (18, 8) if LV.now else (9, 5); PK, CR, IN = ('paint', 0xe8a890), ('paint', 0xf0dcc0), ('paint', 0xf07f8a)
    slab_poly([(math.cos(a) * 5.0, -math.sin(a) * 4.0) for a in np.linspace(0, TAU, 25)[:-1]], 0, .35, ('stone', 0xc8b89a)); R_ = []
    for i in range(n + 1):
        t = i / n; x = -3.6 + 7.2 * t; r = 2.5 * math.sin(PI * min(1, t * .92 + .05)) ** .75 * (1 - .52 * max(0, t - .55) / .45) * (1 if t < .52 else 1 - .24 * math.sin((t - .52) * 34) * (1 - t)); w = max(.08, r); R_.append([(x, 2.35 + math.sin(a) * w * (1.0 + (.18 if math.sin(a * 1 + t * 5) > .93 and .2 < t < .8 else 0)), math.cos(a) * w * .92) for a in np.linspace(0, TAU, k * 2 + 1)[:-1]])
    ring_sheet(np.array(R_), PK, flip=False)
    L = [(-2.9, 1.0), (-1.2, .55), (.9, .7), (2.2, 1.6), (2.0, 3.0), (.6, 3.7), (-1.4, 3.3), (-2.8, 2.2)]  # the pink mouth, facing the road
    with at(0, .15, 0):
        c = (-.2, 2.0, 2.62)
        for a, b in zip(L, L[1:] + L[:1]): face([(a[0], a[1], 3.0), (b[0], b[1], 3.0), c], IN); q((a[0] * 1.18, a[1] + (a[1] - 2) * .18, 1.7), (b[0] * 1.18, b[1] + (b[1] - 2) * .18, 1.7), (b[0], b[1], 3.02), (a[0], a[1], 3.02), CR)
        neon([(x * 1.02, y) for x, y in L], ('neon', 0xff6f9a), .035, True, 3.06)
    for i in range(6 if LV.now else 0): t = i / 5; rod((-2.0 + t * 3.6, 4.3 - abs(t - .4) * .7, -.2), (-2.2 + t * 3.8, 5.4 - abs(t - .4) * 1.5, -.3), .34, CR, 6, .04)
    with at(0, 0, 4.0): bx(-2.6, 2.6, .35, 1.25, 0, .16, ('paint', 0x1f5f6e)); words('HEAR THE SEA', .5, ('neon', 0xffd08a), 0, .8, .16, .04, font='slab', far=True, width=4.7)


# ------------------------------------------------------------------------------------------------ small things

@model('traps')
def traps():
    R = rnd(48); [trap(-1.3 + (i % 4) * .86 + R.uniform(-.04, .04), (i // 8) * .44, -.35 + (i // 4 % 2) * .62, R.uniform(-.05, .05)) for i in range(16)]
    if LV.now: [ball(1.7 + (i % 3) * .24, .13 + (i // 3) * .2, .4 - (i % 2) * .2, .13, ('paint', (0xf07a3a, 0xf4f2ec, 0xf0d040, 0x4f9ad0)[i % 4]), 7, 5) for i in range(7)]; pipe([(-1.7, .05, .7), (-1.2, .08, .9), (-.6, .05, .75), (-.2, .06, .95)], .025, ('fabric', 0xd8b060), 4)


@model('kayaks')
def kayaks():
    for x in (-1.6, 1.6): cb(x, 0, 0, .12, 1.9, .12, OLD, 'd'); [bx(x - .06, x + .06, y, y + .07, -.75, .75, OLD) for y in (.35, 1.05, 1.75)]
    for i, (y, z) in enumerate(((.62, .4), (.62, -.4), (1.32, .4), (1.32, -.4), (2.0, .0))):
        with at(0, y, z, PI / 2, rz=.0): ring_sheet(np.array([[(math.cos(a) * w, math.sin(a) * w * .55, zz) for a in np.linspace(0, TAU, 11 if LV.now == 2 else 7)[:-1]] for zz, w in ((-2.0, .02), (-1.5, .2), (-.6, .34), (.6, .34), (1.5, .2), (2.0, .02))]), ('paint', (0xe8622c, 0xf0c23a, 0x3aa89a, 0xd83a4a, 0x4f9ad0)[i])); LV.now and ball(0, .14, 0, .24, IRON, 8, 4, (1, .4, 2))
    with at(0, 2.45, 0): words('KAYAKS', .4, ('sign', 0xffe08a), 0, .25, .05, .03, font='slab', far=True); bx(-1.4, 1.4, 0, .5, 0, .05, ('paint', 0x1f5f6e)); [cb(x, -.6, 0, .08, .7, .08, OLD) for x in (-1.2, 1.2)]


@model('deer')
def deer():  # two key deer, knee high to a fence
    C_, L_ = ('fabric', 0xa8754a), ('fabric', 0xe0c8a4)
    for x, z, ry, k, graze in ((-.5, 0, .5, 1.0, 0), (.7, -.4, -1.0, .85, 1)):
        with at(x, 0, z, ry, k):
            if LV.now == 0: cb(0, .35, 0, .22, .3, .75, C_); cb(0, .7, .45, .12, .2, .25, C_); continue
            ball(0, .52, -.02, .17, C_, 9, 6, (.85, .95, 2.1)); ball(0, .47, -.02, .15, L_, 8, 5, (.8, .8, 1.9)); [pipe([(s * .09, .46, zz), (s * .09, .25, zz - .03 * (1 if zz < 0 else -.5)), (s * .09, .02, zz)], .024, C_, 5) for s in (-1, 1) for zz in (-.27, .27)]
            H = np.array((0, .30, .62) if graze else (0, .92, .48)); rod((0, .58, .28), tuple(H), .075, C_, 7, .05); ball(*H, .075, C_, 8, 5, (.8, .85, 1.5)); ball(H[0], H[1] - .02, H[2] + .12, .035, IRON, 6, 4); [ball(s * .08, H[1] + .08, H[2] - .05, .05, L_, 6, 4, (.6, 1.3, .4)) for s in (-1, 1)]; ball(0, .55, -.37, .05, WHITE, 6, 4, (.7, 1.4, .6))
            if not graze: [pipe([(s * .03, H[1] + .07, H[2] - .02), (s * .10, H[1] + .22, H[2] - .06), (s * .07, H[1] + .34, H[2] + .02)], .012, L_, 4) for s in (-1, 1)]


@model('rooster')
def rooster():  # a rooster and two hens
    for x, z, ry, k, col, tail in ((0, 0, .4, 1.0, 0xb4502a, 1), (.7, .3, 2.0, .8, 0xc8a070, 0), (-.5, .5, -1.2, .78, 0x6a4a38, 0)):
        with at(x, 0, z, ry, k):
            m = ('fabric', col)
            if LV.now == 0: cb(0, .12, 0, .16, .25, .3, m); continue
            [rod((s * .05, 0, 0), (s * .04, .16, 0), .011, ('skin', 0xd8a040), 4) for s in (-1, 1)]; ball(0, .25, 0, .11, m, 9, 6, (.9, 1, 1.4)); rod((0, .29, .10), (0, .47, .17), .06, ('fabric', 0xd88a3a if tail else col), 7, .035); ball(0, .49, .18, .042, ('fabric', col), 7, 5); rod((0, .49, .21), (0, .475, .265), .014, ('skin', 0xe0a83a), 4, .003); [ball(0, .54 - i * .008, .20 - i * .022, .018, ('paint', 0xd02a2a), 5, 4) for i in range(3)]; ball(0, .445, .205, .016, ('paint', 0xd02a2a), 5, 4)
            if tail: [pipe([(s * .015, .30, -.12), (s * .04, .46 + i * .02, -.20 - i * .03), (s * .05, .44 - i * .06, -.34 - i * .03)], .018, ('fabric', (0x1f5a4a, 0x23303a, 0x2f6a3a)[i % 3]), 4) for i in range(4) for s in (-1, 1)]
            else: rod((0, .28, -.12), (0, .38, -.22), .04, m, 5, .02)


for i_, num in enumerate(('104', '82', '47', '24')):
    def mile_(num=num):
        bx(-.045, .045, 0, 1.75, -.03, .03, ('metal', 0x9aa09c), 'd'); bx(-.17, .17, 1.0, 1.75, .03, .045, ('paint', 0x1f6a46)); bx(-.17, .17, 1.0, 1.75, -.045, -.03, ('paint', 0x1f6a46))
        for s in (0, PI):
            with at(0, 0, 0, s): words('MILE', .11, ('sign', 0xf2f0e6), 0, 1.66, .046, .004, font='black'); [words(c, .2, ('sign', 0xf2f0e6), 0, 1.46 - k * .19, .046, .004, font='black') for k, c in enumerate(num)]
    model('mile%d' % i_)(mile_)


@model('coral')
def coral():  # blocks of old reef along the verge
    R = rnd(50); n = 9 if LV.now == 2 else 6 if LV.now else 4
    for x, z, r, h in ((-.9, 0, .62, .55), (.3, .2, .8, .75), (1.3, -.2, .5, .42), (-.2, -.7, .45, .35)):
        k = n; prev = None; rows = [[(x + math.cos(a) * r * f * (1 + .18 * math.sin(a * 3 + x * 9) + R.uniform(-.09, .09)), y * h, z + math.sin(a) * r * f * (1 + .15 * math.cos(a * 2 + z * 7))) for a in np.linspace(0, TAU, k + 1)[:-1]] for y, f in ((-.1, .95), (.45, 1.0), (.85, .72), (1.0, .35))]
        for u, v in zip(rows, rows[1:]):
            for i in range(k): j = (i + 1) % k; c_ = ('stone', blend(0xa89a7c, 0xdccfb0, R.random())); face([u[j], u[i], v[i]], c_); face([u[j], v[i], v[j]], c_)
        c = np.mean(rows[-1], 0); [face([c, b, a], ('stone', 0xd4c8aa)) for a, b in zip(rows[-1], rows[-1][1:] + rows[-1][:1])]


@model('cart')
def cart():  # a golf cart, the family car of the islands
    m = ('paint', 0xffffff, 1.0); [ball(x, .24, z, .24, ('rubber', 0x1c1d20), 10, 5, (.42, 1, 1)) for x in (-.5, .5) for z in (-.78, .8)]; bx(-.56, .56, .28, .42, -1.15, 1.15, IRON); bx(-.55, .55, .3, .82, -1.12, -.35, m, 'd'); q((-.5, .42, 1.18), (.5, .42, 1.18), (.46, .88, .82), (-.46, .88, .82), m); bx(-.55, .55, .3, .46, .5, 1.18, m); [face(P if s > 0 else P[::-1], m) for s in (1, -1) for P in ([(s * .5, .42, 1.18), (s * .5, .42, .6), (s * .46, .88, .82)],)]; q((.46, .88, .82), (-.46, .88, .82), (-.5, .42, .6), (.5, .42, .6), IRON)
    bx(-.5, .5, .82, .94, -.95, -.25, ('fabric', 0xeadfc8)); bx(-.5, .5, .94, 1.4, -1.05, -.92, ('fabric', 0xeadfc8)); [bar((x, .8, z0), (x * .96, 1.88, z1), .035, .035, WHITE, caps=False) for x in (-.52, .52) for z0, z1 in ((.8, .6), (-1.05, -.95))]; bx(-.62, .62, 1.88, 1.95, -1.15, .85, m)
    if LV.now: rod((-.25, .8, .7), (-.25, 1.12, .35), .02, IRON, 5); pipe([(-.25 + math.cos(a) * .16, 1.12 + math.sin(a) * .12, .35 + math.sin(a) * .1) for a in np.linspace(0, TAU, 11)[:-1]], .016, IRON, 4, closed=True); [ball(x, .62, 1.05, .075, ('lamp', 0xfff0d0), 7, 5) for x in (-.36, .36)]


SH = [0xf0ece0, 0xe06a7a, 0x3f8a84, 0xf0b040, 0x5a78b0, 0xd8a0b8]; SK = [0xb98462, 0xe0b08a, 0x8a5a3c, 0xc8966e, 0x6a4430]


@model('anglers')
def anglers():  # two people fishing off a rail, with their bucket
    man(-.9, 0, 0, .15, 'cast', SH[0], 0x4a5a70, SK[0], 0xe8d8a8); man(1.0, 0, .05, -.2, 'cast', SH[2], 0xb8a888, SK[2], 0xc84a3a)
    if LV.now: turn([(.15, 0), (.18, .34), (.16, .34), (.14, .05)], ('paint', 0xf0ece0), 10, .1, -.3); cb(-.1, 0, -.9, .6, .4, .4, ('paint', 0x2f6f9a)); cb(-.1, .4, -.9, .62, .06, .42, WHITE); pelican(2.2, 0, -.5, -.7)


def advert(name, sky, draw):
    @model(name)
    def hoarding():
        W, H, y = 11.0, 4.0, 3.6
        for x in (-4, 0, 4): bar((x, -.3, -.3), (x, y + H - .3, -.3), .22, .28, ('wood', 0x6a5a48)); bar((x, -.2, -2.4), (x, y + 1.8, -.4), .14, .18, ('wood', 0x6a5a48), caps=False)
        bx(-W / 2, W / 2, y, y + H, -.14, 0, ('wood', 0x8a7a64)); bx(-W / 2 + .12, W / 2 - .12, y + .12, y + H - .12, 0, .03, ('sign', sky), 'b')
        for a, b, c, d in ((-W / 2, W / 2, y - .02, y + .13), (-W / 2, W / 2, y + H - .13, y + H + .02), (-W / 2, -W / 2 + .13, y + .13, y + H - .13), (W / 2 - .13, W / 2, y + .13, y + H - .13)): bx(a, b, c, d, 0, .07, WHITE, 'b')
        bx(-W / 2, W / 2, y - .5, y - .44, .1, .9, OLD)
        if LV.now:
            [bar((x, y - .47, -.2), (x, y - .47, .9), .08, .08, IRON) for x in (-4, 0, 4)]
            for x in (-3.4, 0, 3.4): pipe([(x, y - .44, .85), (x, y - .1, 1.25), (x, y + .02, 1.2)], .025, IRON, 5); cb(x, y - .02, 1.1, .5, .1, .22, ('lamp', 0xfff0d0))
        with at(0, y + H / 2, .035): draw(R=rnd(7))


def sun_sea(x, r, sea, sun=0xffe08a):
    S_ = ('sign', sun); n = 20 if LV.now == 2 else 9; plaque([(x + math.cos(a) * r, -.6 + math.sin(a) * r) for a in np.linspace(0, PI, n)], 0, .02, S_); bx(-5.38, 5.38, -1.88, -.6, 0, .03, ('sign', sea), 'b')
    if LV.now: [bx(x - w, x + w, -.8 - i * .2, -.75 - i * .2, .03, .035, S_, 'b') for i, w in enumerate((1.5, 1.1, 1.3, .7, .4))]


def ad0(R):
    sun_sea(2.6, 1.5, 0x1c6f86); words('SUNSET SAILS', 1.15, ('sign', 0xffffff), -1.7, .85, .03, .02, font='fat', far=True, width=6.4); words('two masts, one bar • historic harbour', .34, ('sign', 0xffe9c9), -1.7, .02, .03, .02); H_ = ('sign', 0x14323e)
    plaque([(1.4, -.9), (4.4, -.9), (4.8, -.45), (1.0, -.45)], .03, .05, H_); [face([(a, -.35, .05), (b, -.35, .05), (c, 1.5, .05)], ('sign', 0xf8f0dc)) for a, b, c in ((1.5, 2.6, 2.6), (2.8, 4.2, 2.8))]
def ad1(R): words('BIG LOU', 1.7, ('sign', 0xfff0d0), -1.2, .55, .0, .03, font='fat', far=True); words('THE LOBSTER   3 MI', .75, ('sign', 0xffd04a), -.9, -1.0, 0, .03, font='fat', far=True, width=7.5); [pipe([(3.6 + s * .2, -.3, .05), (3.6 + s * .9, .5, .05), (3.6 + s * .8, 1.6, .05)], .05, ('sign', 0xfff0d0), 5) for s in (-1, 1)]; plaque([(3.6 + math.cos(a) * .55, -.6 + math.sin(a) * 1.05) for a in np.linspace(0, TAU, 17)[:-1]], .02, .06, ('sign', 0xfff0d0))
def ad2(R): words('Last Rum', 1.9, ('neon', 0xff5fa8), 0, .5, 0, .06, font='script', far=True); words('BEFORE THE BRIDGE', .7, ('neon', 0x5fe8ff), 0, -1.05, 0, .05, font='fat', far=True)
def ad3(R):
    sun_sea(-3.2, 1.2, 0x12606f, 0xfff0a0); words('Pelican Cay', 1.45, ('sign', 0xffffff), 1.0, .85, .03, .02, font='script', far=True); words('WATERFRONT LOTS • ONLY SLIGHTLY UNDER WATER', .42, ('sign', 0x14323e), .4, -.18, .03, .02, width=8.4)
    for x, h in ((-4.6, 2.3), (4.7, 2.0)):
        pipe([(x, -1.6, .05), (x + .1, -1.6 + h * .5, .05), (x - .08, -1.6 + h, .05)], .06, ('sign', 0x173a3a), 5); [pipe([(x - .08, -1.6 + h, .06), (x + math.cos(a) * .5, -1.45 + h + math.sin(a) * .35, .06), (x + math.cos(a) * .85, -1.75 + h + math.sin(a) * .3, .06)], .05, ('sign', 0x173a3a), 4) for a in (0, .8, 1.6, 2.4, 3.1)]


advert('ad0', 0xf08a6a, ad0); advert('ad1', 0xb8402c, ad1); advert('ad2', 0x1a2438, ad2); advert('ad3', 0xf0a878, ad3)


@model('line')
def line():  # a pole and 40 m of wire to the next one (+z)
    H = 9.6; rod((0, -.3, 0), (0, H, 0), .17, ('bark', 0x7d6d58), 9 if LV.now == 2 else 5, .11); bar((-1.15, H - .55, 0), (1.15, H - .55, 0), .10, .13, ('wood', 0x7a6a54)); bar((-.7, H - 1.25, 0), (0, H - .62, 0), .04, .05, OLD, caps=False); bar((.7, H - 1.25, 0), (0, H - .62, 0), .04, .05, OLD, caps=False)
    if LV.now: turn([(.22, H - 2.6), (.23, H - 2.5), (.23, H - 1.7), (.1, H - 1.6)], ('metal', 0x9aa09c), 9, .34, 0); [turn([(.05, H - .48), (.06, H - .4), (.03, H - .3)], ('glass', 0x6a8a7a), 6, x, 0) for x in (-1.05, -.45, .45, 1.05)]
    n = 10 if LV.now == 2 else 5 if LV.now else 3; W = ('rubber', 0x26282c); r = .016 if LV.now == 2 else .022 if LV.now else .035
    for x, y0, s in ((-1.05, H - .32, .75), (-.45, H - .32, .75), (.45, H - .32, .75), (1.05, H - .32, .75), (0, H - 2.9, .95)):
        P = [(x, y0 - s * 4 * t * (1 - t), 40 * t) for t in np.linspace(0, 1, n + 1)]
        for a, b in zip(P, P[1:]): [q(*c, W) for c in (((a[0] - r, a[1], a[2]), (a[0] + r, a[1], a[2]), (b[0] + r, b[1], b[2]), (b[0] - r, b[1], b[2])), ((a[0] + r, a[1], a[2]), (a[0] - r, a[1], a[2]), (b[0] - r, b[1], b[2]), (b[0] + r, b[1], b[2])), ((a[0], a[1] - r, a[2]), (a[0], a[1] + r, a[2]), (b[0], b[1] + r, b[2]), (b[0], b[1] - r, b[2])), ((a[0], a[1] + r, a[2]), (a[0], a[1] - r, a[2]), (b[0], b[1] - r, b[2]), (b[0], b[1] + r, b[2])))]


# ------------------------------------------------------------------------------------------------ marinas

@model('marina')
def marina():  # floating docks: a walk 60 m long at z = 0 and five fingers running to z = -21, deck at .55
    D = ('deck', 0xb9a78c); bx(-31, 31, .3, .55, -1.1, 1.1, D); 
    for j in range(5):
        x = -26 + 13 * j; bx(x - .6, x + .6, .3, .55, -21, -1.1, D, 'f'); [pile(x + s * .75, z, -2.2, 2.3) for s, z in ((1, -20.6), (-1, -11), (1, -2))]
        if LV.now: cb(x, .55, -9.5, .3, 1.0, .3, WHITE); cb(x, 1.55, -9.5, .34, .16, .34, ('lamp', 0xffe0a8)); cb(x, .55, -18.5, .3, 1.0, .3, WHITE); cb(x, 1.55, -18.5, .34, .16, .34, ('lamp', 0xffe0a8)); [cb(x + s * .62, .30, z, .06, .3, 1.2, ('rubber', 0x23262a)) for s in (-1, 1) for z in (-6, -14)]
    [pile(x, 1.25, -2.2, 2.2) for x in np.linspace(-30, 30, 9)]
    if LV.now: [cb(x, .55, .7, 1.2, .6, .5, WHITE) for x in (-20, -7, 6, 19)]; man(-13.4, .55, -5, .3, 'stand', SH[4], 0x4a5a70, SK[0], 0xe8dcc0); man(12.5, .55, -.3, 2.6, 'wave', SH[1], 0xe8e0d0, SK[1])


@model('dock')
def dock():  # a private jetty 13 m out from the shore (+z)
    D = ('deck', 0xb0a088); y = 1.5; bx(-.75, .75, y - .16, y, -4, 11, D); bx(-2.4, 2.4, y - .16, y, 11, 14, D); [pile(s * .82, z, -3.5, y + (.75 if z in (3, 11) else -.02), .13) for s in (-1, 1) for z in (-1, 3, 7, 11)]; [pile(s * 2.35, z, -3.5, y + .8, .14) for s in (-1, 1) for z in (11.1, 13.9)]
    if LV.now:
        for a, b in (((-2.3, 11.1), (-2.3, 13.9)),): bx(-2.35, -1.75, y + .42, y + .48, 11.3, 13.7, OLD); [cb(-2.05, y, z, .5, .42, .08, OLD) for z in (11.6, 13.4)]
        lantern(.9, y + 2.2, 11.2); cb(.9, y, 11.2, .09, 2.3, .09, WHITE); cb(1.7, y, 13.4, .7, .4, .4, ('paint', 0x3f8fd0)); rod((2.0, y, 13.6), (2.3, y + 2.2, 14.6), .015, IRON, 4); pelican(-.82, y + .75, 3, 1.4); cb(-.6, y, 9.5, .16, .8, .16, WHITE); cb(-.6, y + .8, 9.5, .18, .1, .18, ('lamp', 0xffe0a8))


@model('office')
def office():  # harbour master: a small blue house with a flag mast and a fuel pump
    R = rnd(52); w, d, y, h = 8.0, 6.0, .5, 3.0; bx(-w / 2 - .1, w / 2 + .1, 0, y, -d / 2 - .1, d / 2 + 2.3, CON, 'd'); body(w, d, y, y + h, CLAP, [dict(x=-2.2, y=y + .7, w=2.2, h=1.6, nx=3), dict(x=.6, y=y + .02, w=1.1, h=2.3, kind='french'), dict(x=2.7, y=y + .7, w=1.3, h=1.6, nx=2)], (), row(2, -2.4, 2.4, y=y + .8, w=1.1, h=1.4), row(2, -2.4, 2.4, y=y + .8, w=1.1, h=1.4), R=R, fine=1); hip(-w / 2, w / 2, -d / 2, d / 2 + 2.2, y + h, 2.2, .4); [post(x, d / 2 + 2.1, y, h, WHITE, 'square') for x in (-w / 2 + .1, -1.3, 1.3, w / 2 - .1)]
    with at(0, y + h - .05, d / 2 + 2.62): bx(-2.7, 2.7, -.1, .55, 0, .08, ('paint', 0x163a4a)); words('PELICAN CAY MARINA', .34, ('sign', 0xffe08a), 0, .3, .08, .03, font='slab', far=True, width=5); words('FUEL • ICE • CHARTERS', .16, ('sign', 0xa0e8e0), 0, .02, .08, .02)
    rod((5.4, 0, 3.4), (5.4, 9, 3.4), .07, WHITE, 6); bar((4.2, 6.6, 3.4), (6.6, 6.6, 3.4), .06, .06, WHITE)
    if LV.now: [face([(5.4, 8.9 - i * .8, 3.4), (5.4, 8.3 - i * .8, 3.4), (6.6, 8.5 - i * .8, 3.5)], ('fabric', (0xd8483c, 0x3a6ab0, 0xf0c040)[i]), both=True) for i in range(3)]; cb(-5.2, 0, 3.0, .7, 1.5, .5, ('paint', 0xd8483c)); cb(-5.2, 1.5, 3.0, .5, .3, .4, ('lamp', 0xfff0d0)); lantern(-.6, y + h - .1, d / 2 + 1); lantern(2, y + h - .1, d / 2 + 1); table(-2.6, d / 2 + 1.2, y); rocker(2.8, y, d / 2 + 1.1); [cb(3.2, 0, 5.6 + i * .5, .6, .3, .45, ('paint', 0x3f8fd0)) for i in range(2)]


# ------------------------------------------------------------------------------------------------ the railway the storm took

RAILC, RUST = ('concrete', 0xb3a994), ('metal', 0x7a4a34)


def pier(z, top, w=5.4, d=2.4):
    P = [(-w / 2, -d / 2), (-w / 2 + .3, d / 2), (w / 2 - .3, d / 2), (w / 2, -d / 2)]; bx(-w / 2 - .5, w / 2 + .5, -7, .9, z - d / 2 - .5, z + d / 2 + .5, RAILC, 'd'); bx(-w / 2, w / 2, .9, top, z - d / 2, z + d / 2, RAILC, 'ud')
    if LV.now: bx(-w / 2 - .25, w / 2 + .25, top - .45, top, z - d / 2 - .25, z + d / 2 + .25, RAILC); bx(-w / 2 - .53, w / 2 + .53, .15, .6, z - d / 2 - .53, z + d / 2 + .53, ('stone', 0x5f6a54), 'ud')


def deck_rail(z0, z1, y, gaps=()):
    for s in (-1, 1):
        n = round((z1 - z0) / (2.5 if LV.now == 2 else 5)); x = s * 2.75; Z_ = np.linspace(z0 + .1, z1 - .1, n + 1)
        if LV.now: [bar((x, y, z), (x, y + 1.0, z), .09, .09, RAILC if LV.now == 2 else RUST, caps=LV.now == 2) for z in Z_]
        for v in (.5, .95): bar((x, y + v, z0), (x, y + v, z1), .07, .09, RUST)


@model('arches', reach=3)
def arches():  # 40 m of concrete arches: piers at -20, -6.67, 6.67 (the next piece has the one at 20)
    y = 7.2; L = 40 / 3; n = 14 if LV.now == 2 else 8 if LV.now else 4; r = L / 2 - 1.2; spring = 2.0
    for k in range(3):
        c = -20 + L * (k + .5); A = np.linspace(0, PI, n + 1); P = [(c - math.cos(a) * r, spring + math.sin(a) * (y - 1.1 - spring)) for a in A]; pier(c - L / 2, spring + .3, 6.0, 2.6)
        for s in (-1, 1):
            x = s * 2.9
            for a, b in zip(P, P[1:]): v = [(x, a[1], a[0]), (x, b[1], b[0]), (x, y - .4, b[0]), (x, y - .4, a[0])]; q(*(v[::-1] if s > 0 else v), RAILC, uv=[(p[2], p[1]) for p in (v[::-1] if s > 0 else v)])
            for z0, z1 in ((c - L / 2, c - r), (c + r, c + L / 2)): v = [(x, spring, z0), (x, spring, z1), (x, y - .4, z1), (x, y - .4, z0)]; q(*(v[::-1] if s > 0 else v), RAILC, uv=[(p[2], p[1]) for p in (v[::-1] if s > 0 else v)])
        for a, b in zip(P, P[1:]): q((-2.9, a[1], a[0]), (2.9, a[1], a[0]), (2.9, b[1], b[0]), (-2.9, b[1], b[0]), RAILC)
    bx(-3.1, 3.1, y - .4, y, -20, 20, RAILC, 'fb'); deck_rail(-20, 20, y)
    if LV.now == 2: R = rnd(3); [bx(R.uniform(-2.8, 2.4), R.uniform(-2, 2.8), y, y + .012, z, z + R.uniform(.5, 2), ('concrete', 0x8f8676), 'd') for z in np.linspace(-19, 17, 9)]


def girder(z0, z1, y):
    for s in (-1, 1):
        x = s * 1.7; bx(x - .06, x + .06, y - 1.9, y - .35, z0, z1, RUST, 'ud'); [bx(x - .3, x + .3, v, v + .09, z0, z1, RUST) for v in (y - 1.95, y - .4)]
        if LV.now: [bx(x + s * .06, x + s * .26, y - 1.86, y - .4, z, z + .06, RUST, 'ud') for z in np.linspace(z0 + .4, z1 - .5, 9 if LV.now == 2 else 4)]
    if LV.now: [bar((-1.7, y - 1.7, a), (1.7, y - 1.7, a + (z1 - z0) / 4), .1, .1, RUST, caps=False) for a in np.linspace(z0, z1, 5)[:-1]]
    bx(-3.0, 3.0, y - .35, y, z0, z1, ('deck', 0x8f8168))


@model('truss', reach=3)
def truss():  # 40 m of steel: two spans on tall piers, a camel-backed truss over them
    y = 7.2; pier(-20, y - 1.95); pier(0, y - 1.95); girder(-20, 0, y); girder(0, 20, y); deck_rail(-20, 20, y); n = 8; top = lambda t: y + 5.2 + 1.7 * math.sin(PI * t)
    for s in (-1, 1):
        x = s * 3.1; Z_ = np.linspace(-19.6, 19.6, n + 1); T = [(x, top(i / n), z) for i, z in enumerate(Z_)]; B_ = [(x, y - .2, z) for z in Z_]; w = .24
        bar(B_[0], B_[-1], .22, .3, RUST); bar(B_[0], T[1], w, w, RUST); bar(B_[-1], T[-2], w, w, RUST); [bar(a, b, w, .28, RUST) for a, b in zip(T[1:-1], T[2:-1])]; [bar(B_[i], T[i], .17, .17, RUST, caps=False) for i in range(1, n)]
        if LV.now: [bar(B_[i] if i < n / 2 else B_[i + 1], T[i + 1] if i < n / 2 else T[i], .11, .11, RUST, caps=False) for i in range(1, n - 1)]
    if LV.now: [bar((-3.1, top(i / n), z), (3.1, top(i / n), z), .16, .2, RUST) for i, z in enumerate(np.linspace(-19.6, 19.6, n + 1)) if 0 < i < n]; [bar((-3.1, top(i / n), z), (3.1, top((i + 1) / n), z + 4.9), .07, .07, RUST, caps=False) for i, z in enumerate(np.linspace(-19.6, 19.6, n + 1)[:-1]) if 0 < i < n - 1]


@model('broken', reach=3)
def broken():  # the first span still stands, the second hangs into the sea
    y = 7.2; pier(-20, y - 1.95); pier(0, y - 1.95); girder(-20, 0, y); deck_rail(-20, -.6, y)
    with at(0, y - .1, .4, 0, rx=.52): girder(0, 15, -.1)
    if LV.now: bar((-2.7, y + .95, -.6), (-2.5, y - .3, 1.8), .07, .09, RUST); bar((2.7, y + .5, -.6), (3.1, y - 1.2, 1.4), .07, .09, RUST); pelican(-2.7, y + 1.0, -5, 1.3); pelican(-2.7, y + 1.0, -6.1, 1.7); pelican(2.7, y + 1.0, -9, -1.3)


@model('stump', reach=3)
def stump():  # lonely piers
    pier(-20, 5.2); pier(0, 5.2)
    if LV.now: [bar((x, 5.1, z), (x + .1, 5.9, z + .1), .04, .04, RUST) for x in (-1.6, 1.6) for z in (-20.6, -19.4, -.6, .6)]; pelican(-.8, 5.2, -20, 1.0); pelican(.9, 5.2, 0, -.8)
