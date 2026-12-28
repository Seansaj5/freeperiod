"""Pieces of ground 21 m wide and 20 m deep that fill the open land beside the road, and single things for the pavement.
Trees, people, cars and street furniture are not here: the game adds the shared ones (see downtown-scenes.js)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from city_downtown_kit import *
from city_downtown_towers import W_, FRAME, SILVER, around, boom, lattice
from city_downtown_low import STUCCO, BRICK, TILE_, GRASS_, TAR, WOODD, RIB, lights, roller, car_, home, flat, rooftop, tank, barn, fences
from city_downtown_sights import box_, paint_, lathe2, lathe2_z, LED, BOXES

CONC, KERB = M('concrete', 0xb9b2a6), M('concrete', 0xc9c3b8)
LINE = M('paint', 0xe9e5da, 0, 0)


def ground(m, w=21.4, d=20.4, y=.08): r = rect(w, d); cap(r, y, m); loft(r, -1.2, r, y, KERB)
def line(x0, z0, x1, z1, y=.095, w=.1, m=LINE): bar((x0, y - w / 2 + .006, z0), (x1, y - w / 2 + .006, z1), w, w, m) if False else q(*(((x0 - w / 2, y, z0), (x0 + w / 2, y, z0), (x1 + w / 2, y, z1), (x1 - w / 2, y, z1)) if abs(x1 - x0) < abs(z1 - z0) else ((x0, y, z0 + w / 2), (x1, y, z1 + w / 2), (x1, y, z1 - w / 2), (x0, y, z0 - w / 2))), m, n=(0, 1, 0))
def mesh(A, B, h, lv, m=STEEL, post=3.0):
    """Chain link seen from the road: posts, rails and thin wires."""
    A, B = np.array(A, float), np.array(B, float); n = max(1, round(np.linalg.norm(B - A) / post)); at_ = lambda t, y: (A[0] + (B[0] - A[0]) * t, y, A[1] + (B[1] - A[1]) * t)
    [rod(at_(i / n, 0), at_(i / n, h + .1), .035, m, 5 if lv == 2 else 3) for i in range(n + 1)] if lv else None; [bar(at_(0, y), at_(1, y), .035, .035, m) for y in ((h, .08) if lv else (h,))]
    if lv == 2:
        k = int(np.linalg.norm(B - A) / .34)
        for i in range(-int(h / .34), k):
            for s in (0, 1):
                a, b = i / k, (i + h / .34) / k; t0, t1 = max(0, a), min(1, b)
                if t1 <= t0: continue
                y0, y1 = (t0 - a) / (b - a) * h, (t1 - a) / (b - a) * h; y0, y1 = (y0, y1) if s else (h - y0, h - y1); p, r_ = np.array(at_(t0, y0)), np.array(at_(t1, y1)); u = np.array([0, .011, 0]); q(tuple(p - u), tuple(r_ - u), tuple(r_ + u), tuple(p + u), m.bare())


@model
def garden(lv, R):
    """Lawn, crossing paths and a low round basin."""
    ground(GRASS_); P = M('stone', 0xcfc4b2); n = {2: 24, 1: 14, 0: 8}[lv]; q((-1.3, .1, 10.2), (1.3, .1, 10.2), (1.3, .1, -10.2), (-1.3, .1, -10.2), P); q((-10.7, .1, 1.3), (-4, .1, 1.3), (-4, .1, -1.3), (-10.7, .1, -1.3), P); q((4, .1, 1.3), (10.7, .1, 1.3), (10.7, .1, -1.3), (4, .1, -1.3), P); cap(circle_(4.8, n), .12, P); S = M('stone', 0xd8cfc0); lathe_(0, 0, [(2.7, .1), (2.7, .62), (2.3, .62), (2.3, .2)], S, n); cap(circle_(2.32, n), .48, WATER); lathe_(0, 0, [(.6, .4), (.35, 1.0), (1.1, 1.4), (1.1, 1.5), (0, 1.45)], S, max(6, n // 2))


@model
def basin(lv, R):
    """A long pool with a row of jets, on stone."""
    ground(PAVE); S = M('stone', 0xd8cfc0); a = rect(15, 7.4); b = rect(14, 6.4); loft(a, .08, a, .5, S); [q((a[i][0], .5, a[i][1]), (a[(i + 1) % 4][0], .5, a[(i + 1) % 4][1]), (b[(i + 1) % 4][0], .5, b[(i + 1) % 4][1]), (b[i][0], .5, b[i][1]), S) for i in range(4)]; cap(b, .4, WATER); J = M('glass', 0xdcf2f6, 0, 0)
    for k in range(6 if lv else 3): x = -5.6 + k * 11.2 / (5 if lv else 2); h = 1.5 + .7 * math.sin(k * 1.1); lathe_(x, 0, [(.05, .4), (.07, .4 + h * .7), (.2, .4 + h), (0, .45 + h)], J, 6 if lv else 3); (cb(x, .4, 0, .3, .06, .3, M('lamp', 0xbfeeff)) if lv else None)
    [bx(s * 9 - 1, s * 9 + 1, .08, .55, -4, 4, S, 'd') or q((s * 9 - .8, .56, 3.8), (s * 9 + .8, .56, 3.8), (s * 9 + .8, .56, -3.8), (s * 9 - .8, .56, -3.8), GRASS_) for s in (-1, 1)]


@model
def pavilion(lv, R):
    """A timber roof on steel posts, a coffee kiosk under it."""
    ground(M('stone', 0xc9bca8)); [rod((x, 0, z), (x, 3.9, z), .09, DARK, 6 if lv else 3) for x in (-7, 0, 7) for z in (-5, 3.6)]; [bx(-8.2, 8.2, 3.9, 4.2, z - .09, z + .09, WOODD) for z in (-5, 3.6)]
    n = {2: 24, 1: 12, 0: 5}[lv]; [bx(x - .05 * (3 - lv), x + .05 * (3 - lv), 4.2, 4.42, -6.4, 5, WOODD) for x in np.linspace(-8, 8, n)]
    with at(-2.5, .08, -2.6):
        r = rect(6, 3.4); loft(r, 0, r, 1.05, M('wood', 0x7a5236)); cap(r, 1.05, M('stone', 0x3c3a3a)); loft(rect(6.1, 3.5), 2.75, rect(6.1, 3.5), 3.2, WPAINT); cap(rect(6.1, 3.5), 3.2, WPAINT); cap(rect(6.1, 3.5), 2.75, WPAINT, False); [bx(x - .06, x + .06, 1.05, 2.75, z - .06, z + .06, DARK) for x in (-2.9, 2.9) for z in (-1.6, 1.6)]; sheet(-2.8, 1.1, 2.8, 2.7, -1.5, M('wood', 0x5c3e2a))
        if lv: cb(-1.2, 1.05, 0, .8, .55, .55, M('chrome', 0xd8dadc)); goods(-2.6, 2.6, 1.05, -1.2, R, lv); [cb(x, 2.55, .6, .22, .2, .22, WARM) for x in (-1.8, 0, 1.8)]; sheet(-2.4, 2.82, 2.4, 3.14, 1.76, M('sign', 0x2f5a4c))
    if lv: [cb(x, 3.55, -.6, .26, .3, .26, WARM) for x in (-6, -3, 0, 3, 6)]


@model
def court(lv, R):
    """A painted ball court behind chain link."""
    ground(M('asphalt', 0x4f8088)); q((-8.4, .12, 7), (8.4, .12, 7), (8.4, .12, -7), (-8.4, .12, -7), M('asphalt', 0xb86a52))
    for a in ((-8.4, 7, 8.4, 7), (-8.4, -7, 8.4, -7), (-8.4, 7, -8.4, -7), (8.4, 7, 8.4, -7), (0, 7, 0, -7)): line(*a, y=.18)
    if lv: P = [(1.8 * math.cos(a), 1.8 * math.sin(a)) for a in np.linspace(0, TAU, 17)]; [bar((a[0], .18, a[1]), (b[0], .18, b[1]), .1, .012, LINE) for a, b in zip(P, P[1:])]; [q((s * 8.4, .15, 2), (s * 3.6, .15, 2), (s * 3.6, .15, -2), (s * 8.4, .15, -2), M('asphalt', 0x4f8088), n=(0, 1, 0)) for s in (-1, 1)]
    for s in (-1, 1): rod((s * 9.4, 0, 0), (s * 9.4, 3.4, 0), .09, DARK, 6); bar((s * 9.4, 3.3, 0), (s * 8.2, 3.5, 0), .1, .12, DARK); cb(s * 8.15, 2.95, 0, .06, 1.1, 1.8, WPAINT); (lathe_(s * 7.85, 0, [(.23, 3.05), (.25, 3.08)], M('paint', 0xc9562f), 12), [rod((s * 7.85 + .23 * math.cos(a), 3.05, .23 * math.sin(a)), (s * 7.85 + .15 * math.cos(a + .4), 2.65, .15 * math.sin(a + .4)), .008, WPAINT, 3) for a in np.linspace(0, TAU, 9)[:-1]] if lv == 2 else None) if lv else None
    mesh((-10.4, -9.8), (10.4, -9.8), 3.6, lv); [mesh((s * 10.4, -9.8), (s * 10.4, 9), 3.6, min(lv, 1)) for s in (-1, 1)]; [(rod((s * 10.2, 0, -9.4), (s * 10.2, 8, -9.4), .08, STEEL, 5), cb(s * 9.9, 7.8, -9.0, .8, .25, .5, M('lamp', 0xf2f4ff))) for s in (-1, 1)]


@model
def play(lv, R):
    """A playground: tower, slide, swings, a rope dome, soft ground in colours."""
    ground(M('sand', 0xcdb489)); cap(circle_(6, 20 if lv else 9, -3.5, -1), .1, M('rubber', 0x3f8f8a)); cap(circle_(4.2, 18 if lv else 8, 6, 3.4), .1, M('rubber', 0xb85a4a)); Y, B = M('paint', 0xd9a534), M('paint', 0x2f5f9a)
    [rod((x, 0, z), (x, 3.9, z), .07, B, 6) for x in (-5, -3) for z in (-3, -1)]; bx(-5.1, -2.9, 1.7, 1.8, -3.1, -.9, DECK_); poly(((-5.3, 3.8, -.7), (-2.7, 3.8, -.7), (-4, 4.9, -2)), Y); poly(((-2.7, 3.8, -3.3), (-5.3, 3.8, -3.3), (-4, 4.9, -2)), Y); poly(((-2.7, 3.8, -.7), (-2.7, 3.8, -3.3), (-4, 4.9, -2)), Y); poly(((-5.3, 3.8, -3.3), (-5.3, 3.8, -.7), (-4, 4.9, -2)), Y); bar((-4, 1.75, -.9), (-4, .3, 3), .9, .08, M('paint', 0xc9483a)); [bar((-4 + e, 1.95, -.9), (-4 + e, .5, 3), .06, .3, M('paint', 0xc9483a)) for e in (-.45, .45)]; bar((-2.9, 1.7, -2), (-1, .1, -2), .8, .1, B)
    for x in (3.4, 9): [bar((x, 0, 3.4 + s * 1.3), (x, 2.6, 3.4), .09, .09, Y) for s in (-1, 1)]
    bar((3.4, 2.6, 3.4), (9, 2.6, 3.4), .1, .1, Y)
    if lv: [([bar((x + s * .22, 2.6, 3.4), (x + s * .22, .55, 3.4), .02, .02, DARK) for s in (-1, 1)], cb(x, .5, 3.4, .5, .05, .2, M('rubber', 0x1c1d20))) for x in (5, 7.4)]; P = [[P2(a, 2.6 * math.cos(e), .1 + 2.4 * math.sin(e), 5.5, -5) for a in np.linspace(0, TAU, 9)] for e in (0, .5, 1.0, 1.5)]; [bar(P[i][j], P[i][j + 1], .035, .035, M('paint', 0xb8453a)) for i in range(4) for j in range(8)]; [bar(P[i][j], P[i + 1][j], .035, .035, M('paint', 0xb8453a)) for i in range(3) for j in range(8)]
    bx(-10.7, 10.7, 0, .9, -10.2, -10.1, M('paint', 0x2f8f8a)) if lv else None
def P2(a, r, y, x, z): return (x + r * math.cos(a), y, z + r * math.sin(a))


@model
def parking(lv, R):
    """A small car park: bays, wheel stops, a pay booth, a light."""
    ground(TAR); [line(-9.6 + i * 2.75, s * 4.4, -9.6 + i * 2.75, s * 9.6) for i in range(8) for s in (-1, 1)] if lv else None
    if lv: [cb(-8.2 + i * 2.75, .08, s * 9.2, 1.8, .13, .18, KERB) for i in range(7) for s in (-1, 1)]; [q((-6 + s * 9, .1, .3 * s), (-6 + s * 9 + 2.2 * s, .1, .3 * s), (-6 + s * 9 + 2.2 * s, .1, -.3 * s), (-6 + s * 9, .1, -.3 * s), LINE, n=(0, 1, 0)) for s in (-1, 1)]
    rod((0, 0, 0), (0, 7.4, 0), .1, STEEL, 6 if lv else 3); [cb(0, 7.3, z, .4, .14, 1.0, WARM) for z in (-.9, .9)]; cb(0, .08, 0, 1.4, .5, 1.4, KERB)


@model
def sculpture(lv, R):
    """Painted steel rings, and stones stacked higher than they should stand."""
    ground(PAVE)
    for (x, z, k, n) in ((-6, -2, 1.0, 5), (6.4, 2.6, .8, 4)):
        y = .1; r2 = rnd(int(x * 7 + 60))
        for j in range(n): r = (1.5 - j * .16) * k; h = r * .75; m = M('stone', (0xd8574a, 0xe3b04a, 0x3f8f98, 0xe08aa0, 0x5f9a5a)[j]); ball(x + r2.uniform(-.25, .25), y + h, z + r2.uniform(-.25, .25), r, m, {2: 14, 1: 8, 0: 5}[lv], {2: 9, 1: 5, 0: 3}[lv], .78); y += h * 1.9
    k = {2: 32, 1: 16, 0: 8}[lv]
    for i, c in enumerate((0xc9402f, 0xd98a34, 0x2f8f8a)):
        P = [(-1.4 + i * 1.5 + .4 * math.sin(a * 2), 2.5 - i * .3 + (2.4 - i * .3) * math.sin(a), 0 + (2.4 - i * .3) * math.cos(a)) for a in np.linspace(0, TAU, k + 1)]; [bar(a, b, .28, .28, M('paint', c)) for a, b in zip(P, P[1:])]
    if lv: [bx(x - 1.6, x + 1.6, .08, .5, 7.6, 8.2, M('concrete', 0xc8c0b2), 'd') for x in (-6, 0, 6)]


def truck(x, z, hue, lv, R):
    """A food truck, hatch towards +z."""
    with at(x, 0, z):
        m = M('paint', hue); r = rrect(5.0, 2.2, .3, 2 if lv else 1); loft(r, .6, r, 3.0, m, True); cap(r, 3.0, WPAINT); loft(grow(r, .02), 1.0, grow(r, .02), 1.2, WPAINT, True); A, B = rect(1.5, 2.1, 3.2, 0), rect(1.0, 1.9, 2.95, 0); loft(A, .55, A, 1.45, m); loft(A, 1.45, B, 2.4, M('glass', 0x26343c)); cap(B, 2.4, m)
        [lathe2_z(u, .4, s * .95, .4, .25, lv) for u in (3.2, -1.5) for s in (-1, 1)]; bx(-1.9, 1.5, 1.35, 2.5, .6, 1.13, M('lamp', 0xffd8a0), 'lrdub') if lv else None; sheet(-1.9, 1.35, 1.5, 2.5, 1.12, M('lamp', 0xffdcae) if lv < 2 else DARK)
        bx(-2.0, 1.6, 1.22, 1.32, 1.1, 1.6, STEEL); q((-2.0, 2.55, 1.12), (1.6, 2.55, 1.12), (1.6, 3.05, 2.4), (-2.0, 3.05, 2.4), M('fabric', 0xe9e0d0)); q((-2.0, 3.06, 2.4), (1.6, 3.06, 2.4), (1.6, 2.56, 1.12), (-2.0, 2.56, 1.12), m)
        if lv == 2: sheet(-1.85, 1.4, 1.45, 2.45, 1.13, M('lamp', 0xffdcae)); goods(-1.8, 1.4, 1.32, 1.3, R, 2); fan(-1, 3.0, 0, .35); cb(.8, 3.0, .2, .8, .4, .6, STEEL); [bx(u - .5, u + .5, 1.45, 2.4, 1.135, 1.14, M('paint', 0x2c2a30), 'lrdub') for u in (-3,)]; cb(-2.9, .5, 0, .8, .08, 1.8, STEEL)


@model
def trucks(lv, R):
    """Two food trucks, tables and strings of light."""
    ground(M('asphalt', 0x7b7772)); truck(-5.0, -5, 0xc9573f, lv, R); truck(4.6, -5.6, 0x3a8f96, lv, R); P = [(-9.8, -1.6), (0, -1.6), (9.8, -1.6), (-9.8, 8.8), (0, 8.8), (9.8, 8.8)]; [rod((x, 0, z), (x, 4.4, z), .06, WOODD, 6 if lv else 3) for x, z in P]; S = [(0, 1), (1, 2), (3, 4), (4, 5), (0, 4), (1, 5), (1, 3), (2, 4)]
    for a, b in (S if lv else S[:4]): lights((P[a][0], 4.4, P[a][1]), (P[b][0], 4.4, P[b][1]), .7, lv, 13)
    W = M('wood', 0xb98a55)
    for x, z in ((-6.4, 1.6), (0, 2.4), (6.4, 1.4), (-4, 6.2), (3.6, 6.4)): cb(x, .72, z, 1.9, .07, .78, W); [cb(x, .43, z + s * .72, 1.9, .06, .28, W) for s in (-1, 1)]; ([bar((x + e, 0, z - .6), (x + e, .72, z + .25), .08, .1, W) or bar((x + e, 0, z + .6), (x + e, .72, z - .25), .08, .1, W) for e in (-.7, .7)] if lv else None)


@model
def conbar(lv, R):
    """A bar made of shipping containers, with a deck on top."""
    ground(M('concrete', 0x9c958b)); box_(-4.4, .08, -5.4, 12.19, M('paint', 0x2f6f7f, 0), lv, show=(0, 0)); box_(5.6, .08, -5.4, 6.05, M('paint', 0xb8573a, 0), lv); box_(-1.4, 2.68, -5.8, 12.19, M('paint', 0xc99a3f, 0), lv); box_(8.9, .08, 1.2, 6.05, M('paint', 0x4a4a7a, 0), lv, ry=PI / 2)
    with at(-4.4, .08, -4.17):
        sheet(-5.6, .2, 5.6, 2.45, 0, M('paint', 0x2f6f7f, 0)); room(-4.6, 1.0, 4.6, 2.3, .02, 5, 1); cb(0, .92, .3, 9.6, .08, .7, WOODD); q((-4.8, 2.35, .02), (4.8, 2.35, .02), (4.8, 2.75, 1.5), (-4.8, 2.75, 1.5), M('fabric', 0xe6dcc8))
        if lv == 2: goods(-4.4, 4.4, 1.0, .1, R, 2); [cb(x, .6, .95, .32, .06, .32, WOODD) or rod((x, 0, .95), (x, .6, .95), .03, DARK, 4) for x in np.arange(-4, 4.1, 1.15)]
    bx(-7.5, 4.7, 5.3, 5.38, -7, -4.6, DECK_); rail([(-7.4, -4.6), (4.6, -4.6)], 5.38, DARK, lv, 1.0, None, False); bx(-7.5, 4.7, 5.24, 5.32, -4.56, -4.5, LED(0xffb04a)); [rod((x, 0, z), (x, 4.6, z), .05, DARK, 5) for x, z in ((-9.8, 8), (0, 8.4), (9.8, 8))]
    [lights(a, b, .8, lv, 14) for a, b in (((-9.8, 4.6, 8), (-7, 5.6, -4.6)), ((0, 4.6, 8.4), (-1, 5.6, -4.6)), ((9.8, 4.6, 8), (4.4, 5.6, -4.6)), ((-9.8, 4.6, 8), (0, 4.6, 8.4)), ((0, 4.6, 8.4), (9.8, 4.6, 8)))[:5 if lv else 2]]
    for x, z in ((-6, 2), (-1, 3.6), (4, 1.6), (-4, 6.4), (2, 7)): lathe_(x, z, [(.42, .08), (.48, .5), (.42, .95), (0, .97)], WOODD, 10 if lv else 5)


@model
def yard(lv, R):
    """A fenced lot: gravel, an old container, tyres, pallets, weeds."""
    ground(M('sand', 0x9a8f7e)); mesh((-10.4, 9.6), (3.4, 9.6), 2.2, lv); [mesh((s * 10.4, 9.6), (s * 10.4, -9.8), 2.2, min(lv, 1)) for s in (-1, 1)]; mesh((-10.4, -9.8), (10.4, -9.8), 2.2, min(lv, 1)); box_(-3.4, .08, -7.4, 12.19, M('paint', 0x7a4a34, 0), lv); box_(7.4, .08, -5.4, 6.05, M('paint', 0x5c6a74, 0), lv, ry=PI / 2)
    if lv:
        mesh((6.9, 9.6), (9.6, 6.6), 2.2, lv)
        for i in range(5): x, z, n = R.uniform(-9, -5), R.uniform(-3, 3), R.randrange(1, 5); [lathe_(x, z, [(.2, .1 + j * .24), (.36, .1 + j * .24), (.36, .32 + j * .24), (.2, .32 + j * .24), (.2, .2 + j * .24)], M('rubber', 0x1f2022), 12 if lv == 2 else 7) for j in range(n)]
        for x, z, n in ((2.4, -3.8, 6), (4.0, -4.4, 3)): [cb(x, .08 + j * .15, z, 1.2, .1, 1.0, M('wood', 0xa8845a)) for j in range(n)]
        car_(-1.5, .08, 1.5, R, lv, .5); [crown_leaves(R.uniform(-9, 9), .3, R.choice((-9, 8.6)) + R.uniform(-.4, .4), R.uniform(.3, .6), min(lv, 1), R) for i in range(9)]


@model
def paintwalls(lv, R):
    """Free standing walls for painters in a little park."""
    ground(GRASS_); P = M('concrete', 0xbab3a7); q((-10.6, .1, 9.6), (10.6, .1, 9.6), (10.6, .1, 5), (-10.6, .1, 5), P); m = M('plaster', 0xe9e4da)
    for x, z, a, w in ((-5.3, -1.0, .16, 9.6), (5.3, -1.6, -.16, 9.6)):
        with at(x, 0, z, a): bx(-w / 2, w / 2, 0, 4.9, -.22, .22, m, 'd'); bx(-w / 2 - .08, w / 2 + .08, 4.9, 5.05, -.32, .32, P); [barn(u, 5.0, .22, lv) for u in (-3, 0, 3)] if lv else None
    if lv: [cb(x, .1, 7.6, 2.4, .42, .6, P) for x in (-6, 0, 6)]


@model
def fuel(lv, R):
    """A petrol station: canopy with a light edge, pumps, a small shop."""
    ground(CONC); C = rrect(15, 8.4, .8, 2, -1.5, 3.4); slab(C, 4.8, 5.7, W_); loft(grow(C, .03), 5.0, grow(C, .03), 5.16, LED(0xff6a3a)); loft(grow(C, .03), 5.3, grow(C, .03), 5.5, M('paint', 0x2f5f9a)); [cb(-1.5 + x, 4.74, 3.4 + z, 1.2, .06, .8, COOL) for x in (-4.6, 0, 4.6) for z in (-2, 2)]
    for x in (-5.5, 2.5):
        cb(x, 0, 3.4, 1.3, .24, 5.2, KERB, 'd'); [rod((x, .2, 3.4 + z), (x, 4.8, 3.4 + z), .16, W_, 8 if lv else 4) for z in (-2.2, 2.2)]
        for z in (-.7, .9): bx(x - .38, x + .38, .24, 1.9, 3.4 + z - .28, 3.4 + z + .28, WPAINT); ([sheet_x(x + s * .39, 1.2, 3.4 + z, .22, .26, s) for s in (-1, 1)], bx(x - .4, x + .4, 1.9, 2.15, 3.4 + z - .3, 3.4 + z + .3, M('neon', 0x3a7fd8)), [rod((x + s * .4, 1.2, 3.4 + z + .2), (x + s * .5, .7, 3.4 + z + .1), .03, BLACK, 4) for s in (-1, 1)]) if lv else None
    with at(0, .08, -5.8):
        r = rect(18, 7); around(r, lambda L, k: shopfront(L, 3.6, lv, R, 4.5, STUCCO[4], hood=.5, sign_=False) if k == 0 else sheet(0, 0, L, 3.6, 0, STUCCO[4])); loft(grow(r, .1), 3.6, grow(r, .1), 4.6, M('paint', 0x2f5f9a)); cap(r, 4.2, ROOF); (hvac(R, 3, 4.2, 0, lv), hvac(R, -4, 4.2, -1, lv)) if lv else None
    rod((9.4, 0, 8.4), (9.4, 8.6, 8.4), .16, STEEL, 6); cb(9.4, 5.6, 8.4, 2.8, 3.0, .4, W_); sheet(8.1, 5.7, 10.7, 8.5, 8.62, M('sign', 0x2f5f9a)); q((10.7, 5.7, 8.18), (8.1, 5.7, 8.18), (8.1, 8.5, 8.18), (10.7, 8.5, 8.18), M('sign', 0x2f5f9a))
def sheet_x(x, y, z, w, h, s): q(*(((x, y, z + w), (x, y, z - w), (x, y + h, z - w), (x, y + h, z + w)) if s > 0 else ((x, y, z - w), (x, y, z + w), (x, y + h, z + w), (x, y + h, z - w))), M('lamp', 0xbfe8d0))


@model
def motel(lv, R):
    """Two floors of doors round a pool, and a sign with an arrow. 39 m wide."""
    r = rect(40, 21); cap(r, .08, TAR); loft(r, -1.2, r, .08, KERB); m, T = STUCCO[5], M('paint', 0x2f8f96)
    def wing(L0, z, ry, x=0):
        with at(x, .08, z, ry):
            w, d, fh = L0, 6.4, 2.95; b = rect(w, d); loft(b, 0, b, 6.3, m); cap(b, 6.3, ROOF); loft(grow(b, .15), 6.0, grow(b, .15), 6.7, WPAINT)
            for j in range(2):
                y = j * fh + .05
                with wall((-w / 2, d / 2), (w / 2, d / 2), y) as L:
                    n = round(L / 4.2)
                    for i in range(n): c = (i + .5) * L / n; sheet(c - 1.7, 0, c - .8, 2.1, .03, M('paint', (0xc9573f, 0x2f8f96, 0xd9a534)[i % 3])); room(c - .4, .75, c + 1.6, 2.1, .03, 1, 1); (bx(c - .5, c + 1.7, .62, .75, 0, .14, WPAINT, 'b'), bx(c - .5, c + 1.7, 2.1, 2.2, 0, .12, WPAINT, 'b'), cb(c + .6, .1, .3, 1.0, .45, .5, M('metal', 0xc4c6c4)), cb(c - .55, 1.9, .1, .14, .22, .14, WARM)) if lv else None
                    bx(-.1, L + .1, 2.75, 2.95, 0, 1.9, WPAINT, 'b')
                    if j: rail([(0, 1.82), (L, 1.82)], 0, T, lv, 1.0, None, False, 2.1) if False else [bx(x_ - .02, x_ + .02, 0, 1.0, 1.78, 1.82, T, 'du') for x_ in np.arange(0, L + .01, .5 if lv == 2 else 2.1)] if lv else None; bx(0, L, .95, 1.02, 1.76, 1.84, T)
                    [bx(x_ - .07, x_ + .07, 0, 2.75, 1.7, 1.84, WPAINT, 'du') for x_ in np.linspace(.1, L - .1, max(3, n // 2 + 1))] if lv else None
            bx(-w / 2, w / 2, 6.42, 6.52, d / 2 + .16, d / 2 + .22, LED(0xff5fa8), 'b')
    wing(38, -7, 0); wing(9, 2.4, PI / 2, -15.6); q((-6, .1, 6), (8, .1, 6), (8, .1, -1.4), (-6, .1, -1.4), M('concrete', 0xd6cdbf)); P = [(x + 1, z) for x, z in rrect(9, 4.4, 1.8, 4, 0, 2.4)]; loft(grow(P, .3), .1, grow(P, .3), .24, WPAINT, True); cap(grow(P, .3), .24, WPAINT); cap(P, .26, WATER)
    if lv: mesh((-6, 6), (8, 6), 1.2, 1, WPAINT, 2); [cb(x, .1, z, .65, .3, 1.7, WPAINT) for x in (-4.8, 7) for z in (-.2, 2.2, 4.4)]; [line(10.5 + i * 2.7, 1, 10.5 + i * 2.7, 6) for i in range(4)]
    rod((16.5, 0, 8.6), (16.5, 9.6, 8.6), .16, DARK, 6); rod((18.3, 0, 8.6), (18.3, 9.6, 8.6), .16, DARK, 6); cb(17.4, 4.6, 8.6, 4.6, 3.6, .5, M('paint', 0x23305a)); cb(17.4, 8.5, 8.6, 3.4, 1.0, .5, M('paint', 0xc9573f)); K = [(14.4, 9.6), (18.6, 9.9), (20.4, 8.4), (20.2, 6.4), (19.3, 5.4)]; [bar((a[0], a[1], 8.9), (b[0], b[1], 8.9), .16, .12, LED(0xffc23a)) for a, b in zip(K, K[1:])]


def lot(lv, R, k):
    """One house on its own piece of ground, front towards +z."""
    ground(GRASS_); m = STUCCO[(k * 3 + 1) % 9]; home(-2.2, -1.5, 12.4 - k, 9 + k * .6, lv, R, m, 0, k == 1); dx = 7.2; q((dx - 1.6, .1, 10.2), (dx + 1.6, .1, 10.2), (dx + 1.6, .1, -3), (dx - 1.6, .1, -3), M('concrete', 0xc6bfb2)); q((-2.8, .1, 10.2), (-1.6, .1, 10.2), (-1.6, .1, 3), (-2.8, .1, 3), M('concrete', 0xc6bfb2))
    F = M('wood', 0xa88a66) if k != 2 else WPAINT; [bx(s * 10.5 - .04, s * 10.5 + .04, 0, 1.7, -10, 2, F) for s in (-1, 1)]; bx(-10.5, 10.5, 0, 1.7, -10.05, -9.97, F)
    if k == 1: q((-8, .14, -9.2), (-1, .14, -9.2), (-1, .14, -8.99), (-8, .14, -8.99), WATER)
    if lv: planting(-8, -4, .08, 3.8, .9, min(lv, 1), R, .7); planting(-.6, 3.6, .08, 3.8, .9, min(lv, 1), R, .7); cb(-9.4, 0, 9.4, .3, 1.1, .3, WPAINT); [cb(x, .08, -4, .6, 1.0, .6, M('paint', c)) for x, c in ((9.2, 0x3f7f5a), (9.9, 0x3a5f8f))]; car_(dx, .1, 2.6, R, lv) if k == 2 else None


def mk(name, fn): fn.__name__ = name; return model(fn)
house0, house1, house2 = (mk('house%d' % k, (lambda k: lambda lv, R: lot(lv, R, k))(k)) for k in range(3))


@model
def flats0(lv, R):
    """A walk-up with outside galleries and parking under the trees."""
    ground(TAR); flat(-1, -3.4, 18.6, 9.4, 3, lv, R, STUCCO[1], 0, 3.0, 1); [line(-9 + i * 2.7, 4.6, -9 + i * 2.7, 9.6) for i in range(8)] if lv else None; bx(-10.6, 10.6, 0, 1.6, -10.1, -10, M('wood', 0xa88a66))


@model
def flats1(lv, R):
    """Four floors of flats with balconies over a lobby."""
    ground(GRASS_); q((-10.6, .1, 10.1), (10.6, .1, 10.1), (10.6, .1, 6), (-10.6, .1, 6), CONC); flat(0, -2, 17, 12, 4, lv, R, STUCCO[6], 0, 3.1, 0)
    for j in range(1, 4):
        for x in (-5.4, 0, 5.4): bx(x - 1.5, x + 1.5, .2 + j * 3.1, .36 + j * 3.1, 4, 5.3, WPAINT, 'b'); sheet(x - 1.5, .36 + j * 3.1, x + 1.5, 1.3 + j * 3.1, 5.28, M('glass', 0x9fc0c4))
    bx(-1.8, 1.8, 2.8, 3.0, 4, 6.4, WPAINT, 'b')


@model
def rigs(lv, R):
    """Two lorries with containers waiting for the crane."""
    ground(TAR)
    for x, hue, c in ((-4.6, 0x2f5f9a, 0xb8453a), (4.4, 0xb8472f, 0x3a7f62)):
        with at(x, 0, 0, PI / 2):  # along z
            m = M('paint', hue); r = rrect(2.3, 2.4, .25, 2 if lv else 1, 7.4, 0); loft(r, .7, r, 1.9, m, True); loft(r, 1.9, grow(moved(r, -.15, 0), -.12), 2.9, M('glass', 0x26343c), True); loft(grow(moved(r, -.15, 0), -.12), 2.9, grow(moved(r, -.3, 0), -.25), 3.5, m, True); cap(grow(moved(r, -.3, 0), -.25), 3.5, m); bx(-6.6, 8.2, .75, 1.0, -.5, .5, DARK); box_(-.4, 1.15, 0, 12.19, M('paint', c, 0), lv); [bx(-6.4, 5.6, 1.0, 1.15, s * .9 - .1, s * .9 + .1, STEEL) for s in (-1, 1)]
            [lathe2_z(u, .5, s * .98, .5, .5, lv) for u in (7.6, 4.8, 3.6, -4.0, -5.2) for s in (-1, 1)]
            if lv: [rod((5.9, 1.0, s * 1.0), (5.9, 3.9, s * 1.0), .09, M('chrome', 0xd0d4d6), 6) for s in (-1, 1)]; [cb(8.58, .95, s * .8, .06, .24, .36, COOL) for s in (-1, 1)]; [cb(-6.6, .9, s * .9, .05, .16, .36, RED) for s in (-1, 1)]
    if lv: [line(x, 9.8, x, -9.8) for x in (-9.4, 0, 9.4)]


@model
def cargo(lv, R):
    """A few boxes beside the quay road, low enough to look over."""
    ground(TAR)
    for x, z, n, ry in ((-3.6, -6, 3, 0), (-3.6, -3.2, 2, 0), (-3.6, 2.4, 1, 0), (7.4, -3, 2, PI / 2), (-7.2, 6.6, 1, 0)):
        for k in range(n): box_(x, .08 + k * 2.6, z, 6.05 if x == -7.2 else 12.19, paint_(R), lv, ry=ry)
    if lv: [cb(3 + i * 1.3, .08, 7.4, 1.1, .9, 1.1, M('wood', 0xa8845a)) for i in range(3)]


@model
def pond(lv, R):
    """A round pond with a soft bank, for the green land between the ramps."""
    n = {2: 30, 1: 18, 0: 10}[lv]; w = [1 + .12 * math.sin(3 * a) + .07 * math.sin(5 * a + 1) for a in [PI - i * TAU / n for i in range(n)]]; ring = lambda r: [(p[0] * k, p[1] * k * .82) for p, k in zip(circle_(r, n), w)]; loft(ring(10.2), .02, ring(8.6), .5, GRASS_, True); loft(ring(8.6), .5, ring(7.4), .16, M('sand', 0x9a8660), True); cap(ring(7.5), .2, M('pool', 0x3f7f80))
    if lv: [ball(9 * math.cos(a) * .82, .3, 7.2 * math.sin(a) * .82, R.uniform(.3, .7), M('stone', 0xa9a294), 7, 5, .7) for a in [R.random() * TAU for _ in range(7)]]


@model
def quay(lv, R):
    """20.4 m of promenade: wall, planks, railing. The water is towards -z."""
    C = M('concrete', 0xbfb8ac); bx(-10.25, 10.25, -4.5, .06, -4.2, -3.5, C); q((-10.25, .07, 4), (10.25, .07, 4), (10.25, .07, -3.5), (-10.25, .07, -3.5), M('stone', 0xcdc1ae)); q((-10.25, .08, -.8), (10.25, .08, -.8), (10.25, .08, -3.4), (-10.25, .08, -3.4), DECK_); bx(-10.25, 10.25, .06, .2, -4.2, -3.9, C, 'd'); rail([(10.2, -3.9), (-10.2, -3.9)], .2, STEEL, lv, 1.0, None, False, 1.7); loft(rect(20.5, 8), -1, rect(20.5, 8), .06, C)
    if lv: [lathe_(x, -3.0, [(.18, .08), (.15, .4), (.26, .5), (.2, .66), (0, .68)], DARK, 8) for x in (-8, 2)]


@model
def billboard(lv, R):
    """A board on one steel post: 14.4 x 7.2 m, foot at 0, middle of the picture 11 m up. Pictures front and back."""
    S = M('metal', 0x7d858b); n = {2: 16, 1: 9, 0: 6}[lv]; rod((0, -9, 0), (0, 9.2, 0), .52, S, n); bx(-7.0, 7.0, 7.3, 7.75, -.9, .9, S); bx(-7.3, 7.3, 7.35, 14.65, -.5, .5, DARK)
    for s in (-1, 1): bx(-7.45, 7.45, 14.6, 14.85, s * .52 - .12, s * .52 + .12, S); bx(-7.45, 7.45, 7.15, 7.4, s * .52 - .12, s * .52 + .12, S); [bx(x - .12, x + .12, 7.4, 14.6, s * .52 - .12, s * .52 + .12, S, 'du') for x in (-7.33, 7.33)]
    if lv:
        for s in (-1, 1):
            bx(-7.4, 7.4, 6.9, 6.98, s * 1.3 - .45, s * 1.3 + .45, STEEL); rail([(-7.4, s * 1.7), (7.4, s * 1.7)], 6.98, STEEL, 1, 1.0, None, False, 2.4)
            for x in (-5.2, -1.8, 1.8, 5.2): bar((x, 7.0, s * 1.6), (x, 6.9, s * 2.4), .06, .06, STEEL); cb(x, 6.85, s * 2.45, .8, .16, .3, M('lamp', 0xfff2d8))
        [bar((x, -.6 + 7.2, 0), (0, 5.2, 0), .22, .22, S) for x in (-4.4, 4.4)]
        if lv == 2: [bar((-.2, y, .62), (.2, y, .62), .04, .04, STEEL) for y in np.arange(.4, 7, .34)]; [bar((e, 0, .62), (e, 7.6, .62), .05, .05, STEEL) for e in (-.22, .22)]


@model
def pylon(lv, R):
    """A steel blade with a blue edge at the river."""
    slab(rect(3, 3), -1, .9, M('stone', 0x8d8478)); A, B = [(-.9, .8), (.9, .8), (.9, -.8), (-.9, -.8)], [(-.35, .4), (.15, .4), (.15, -.4), (-.35, -.4)]; loft(A, .9, B, 27, M('metal', 0xd9dde0)); cap(B, 27, STEEL); [bar((.93, .9, z * .8), (.18, 27, z * .4), .07, .07, LED(0x4fb8ff)) for z in (-1, 1)]; [bar((-.93, .9, z * .8), (-.38, 27, z * .4), .07, .07, LED(0x4fb8ff)) for z in (-1, 1)]


@model
def kiosk(lv, R):
    """A news stand on the pavement: striped awning, papers, a hatch."""
    r = rect(3.6, 2.2); loft(r, 0, r, 2.7, M('paint', 0x2c4f46)); O = grow(r, .3); loft(O, 2.7, O, 2.95, M('paint', 0x2c4f46)); loft(O, 2.95, rect(1.6, .6), 3.7, M('metal', 0x6f8f86)); cap(O, 2.7, WPAINT, False); cap(rect(1.6, .6), 3.7, M('metal', 0x6f8f86))
    sheet(-1.55, 1.0, 1.55, 2.3, 1.12, M('lamp', 0xffdcae)); bx(-1.7, 1.7, .86, .96, 1.1, 1.75, WOODD); awning(-1.7, 1.7, 2.55, M('fabric', 0xb8453a), lv, 1.3, .5) if lv else None
    if lv: goods(-1.5, 1.5, .96, 1.35, R, lv); [sheet(-1.6 + i * .42, .2, -1.25 + i * .42, .78, 1.13, M('paint', (0xe8d9b8, 0xb8c9d8, 0xe0b0a0)[i % 3])) for i in range(8)]


@model
def totem(lv, R):
    """A tall sign post for a blade picture 2 x 7 m on both sides."""
    slab(rect(1.6, 1.6), 0, .4, GRAN); bx(-1.12, 1.12, .9, 8.3, -.2, .2, DARK); [rod((x, .4, 0), (x, .9, 0), .1, STEEL, 6) for x in (-.7, .7)]; [(bx(s * 1.15 - .05, s * 1.15 + .05, .86, 8.36, -.24, .24, STEEL), rod((s * 1.225, .95, 0), (s * 1.225, 8.25, 0), .03, LED(0xff8ad0), 6)) for s in (-1, 1)]


@model
def terrace(lv, R):
    """A low deck for a pavement cafe with planters and lights, 14 m along x, 3.4 m deep."""
    r = rect(14, 3.6); slab(r, 0, .1, DECK_); P = M('wood', 0x5f4632)
    for s in (-1, 1): bx(s * 7 - .3, s * 7 + .3, .1, .75, -1.8, 1.8, P, 'd'); [crown_leaves(s * 7, 1.0, z, .5, lv, R) for z in (-1.2, 0, 1.2)] if lv else None
    for x0, x1 in ((-6.7, -1.6), (1.6, 6.7)): bx(x0, x1, .1, .7, 1.5, 1.85, P, 'd'); planting(x0 + .1, x1 - .1, .68, 1.68, .3, lv, R, .5) if lv else None
    [rod((x, .1, z), (x, 3.3, z), .04, DARK, 5) for x in (-6.9, 0, 6.9) for z in (-1.7, 1.7)] if lv else None; [lights((a, 3.3, z), (b, 3.3, z), .35, lv, 9) for a, b in ((-6.9, 0), (0, 6.9)) for z in (-1.7, 1.7)] if lv else None


MODELS = {'garden': garden, 'basin': basin, 'pavilion': pavilion, 'court': court, 'play': play, 'parking': parking, 'sculpture': sculpture, 'trucks': trucks, 'conbar': conbar, 'yard': yard, 'paintwalls': paintwalls, 'fuel': fuel, 'motel': motel, 'house0': house0, 'house1': house1, 'house2': house2, 'flats0': flats0, 'flats1': flats1,
          'rigs': rigs, 'cargo': cargo, 'pond': pond, 'quay': quay, 'billboard': billboard, 'pylon': pylon, 'kiosk': kiosk, 'totem': totem, 'cafe_deck': terrace}
