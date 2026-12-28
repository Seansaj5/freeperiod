"""The one-off places of downtown: arena, old customs tower, market, wheel, concert halls, museum, ballpark, the people mover,
and everything in the port. The middle is on the ground (3.1 m above the water) and +z faces the road."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from city_downtown_kit import *
from city_downtown_towers import W_, FRAME, SILVER, around, lattice
from city_downtown_low import STUCCO, TILE_, GRASS_, WOODD, RIB, lights, roller, car_, rooftop

TRACK = 13.0
BOXES = [0xb8453a, 0x2f6f9f, 0xd08a34, 0x3a7f62, 0xc9c4b8, 0x55508a, 0x9c3f58, 0x3f8f98, 0x7a4a34, 0x5c6a74]
GOLD_ = M('metal', 0xd9b37a); LED = lambda c: M('neon', c)


def P_(a, r, y, x=0, z=0): return (x + r * math.cos(a), y, z + r * math.sin(a))
def hoop(r, y, w, h, m, n, x=0, z=0): lathe_(x, z, [(r, y), (r, y + h)], m, n); lathe_(x, z, [(r, y + h), (r - w, y + h)], m, n)


@model
def arena(lv, R):
    """A white bowl by the bay: curved steel blades, a glass front, rings of light."""
    n = {2: 48, 1: 28, 0: 18}[lv]; cap(circle_(50, n), .1, PAVE); skin_ = M('metal', 0xe4e6e8)
    A, B = circle_(40, n), circle_(43, n); front = lambda i: math.sin(PI - (i + .5) * TAU / n) > -.25
    for i in range(n):
        j = (i + 1) % n; a, b, c, d = A[i], A[j], B[j], B[i]; f = front(i)
        q((a[0], .1, a[1]), (b[0], .1, b[1]), (c[0], 21, c[1]), (d[0], 21, d[1]), ROOM if f else skin_, uv=((i * 1.4, 0), (i * 1.4 + 1.4, 0), (i * 1.4 + 1.4, 5), (i * 1.4, 5)) if f else None)
        if lv and f:
            bar((a[0], .1, a[1]), (d[0] * 1.004, 21, d[1] * 1.004), .16, .5, W_)
            for k in range(1, 5): u = k / 5; bar(tuple(np.array((a[0], .1, a[1])) * (1 - u) + np.array((d[0], 21, d[1])) * u), tuple(np.array((b[0], .1, b[1])) * (1 - u) + np.array((c[0], 21, c[1])) * u), .3, .25, SILVER)
    lathe_(0, 0, [(43.0, 21), (45.6, 22), (45.6, 24.6), (43, 26), (34, 30), (18, 33), (0, 33.8)], M('metal', 0xd3d8dc), n)
    for r, y, c in ((45.7, 22.8, 0xff4f9a), (34.4, 30.0, 0x58e0ff)): lathe_(0, 0, [(r, y), (r, y + .5)], LED(c), n)
    k = 14
    for i in range(k if lv else 7):
        a = .15 + i * (PI - .3) / ((k if lv else 7) - 1); bar(P_(a, 48, 0), P_(a, 45.6, 27), 1.4, .5, W_); bar(P_(a, 45.6, 27), P_(a, 20, 34.4), .9, .5, W_)
        if lv: cb(*P_(a, 49.4, 0), .5, .4, .5, WARM)
    cb(0, 9, 47.6, 28.6, 14.8, 1.4, DARK); [bar((x, 12, 46.9), (x, 12, 43), .5, .5, STEEL) or bar((x, 21, 46.9), (x, 21, 43), .5, .5, STEEL) for x in (-9, 9)]
    with at(0, 0, 0, PI / 2 - .2): cb(0, 8.6, 47.6, 25.6, 13.4, 1.4, DARK); [bar((x, 11, 46.9), (x, 11, 42), .5, .5, STEEL) for x in (-9, 9)]
    if lv:
        for i in range(5): bx(-17 + i * .8, 17 - i * .8, .1 + i * .28, .38 + i * .28, 42, 50 - i * 1.1, M('concrete', 0xd2ccc2), 'bd')
        [bar((s * 6, 1.4, 45.6), (s * 6, 2.5, 45.6), .06, .06, STEEL) or bar((s * 6, 2.45, 49.4), (s * 6, 2.45, 45.6), .06, .06, STEEL) for s in (-1, 0, 1)]
        [palm(s * (21 + i * 6.4), .1, 46 - i * 5.5, 8, lv, R, 3.2) for s in (-1, 1) for i in range(3)]; [hvac(R, *P_(i * TAU / 6 + 3.6, 24, 32), lv) for i in range(3)]
        for s in (-1, 1): bx(s * 24 - 5, s * 24 + 5, .1, .7, 40, 42, M('concrete', 0xc8c2b8), 'd'); planting(s * 24 - 4.6, s * 24 + 4.6, .7, 41, 1.4, lv, R, .8)


@model
def beacon(lv, R):
    """The old customs house: a cream tower with a crown copied from Seville."""
    m = M('plaster', 0xeed9b8); t = M('plaster', 0xf6ecd8); cap(rect(56, 50), .1, PAVE); r = rect(42, 32, 0, -3); fr = M('metal', 0x5a4a38)
    around(r, lambda L, k: (relief(L, .1, 3, 4.5, 4.2, lv, m, fr, sill=.6, head=.9, pier=2.0, deep=.4, edge=1.6), sheet(0, 0, L, .1, 0, m))); cornice(r, 13.6, [(0, 0), (.6, .2), (.6, .5), (1.1, .8), (1.1, 1.1), (-.4, 1.2)], t); cap(r, 13.8, ROOF)
    if lv: [bar((k * 4.6 + s * 0, 14.8, 12.9), (k * 4.6, 15.8, 12.9), .3, .3, t) for k in range(-4, 5) for s in (0,)]; rail([(-20.6, 12.7), (20.6, 12.7)], 14.8, t, min(lv, 1), .9, closed=False)
    for k in range(-3, 4):
        if lv: bx(k * 4.4 - .5, k * 4.4 + .5, .1, 9.4, 13, 14, t, 'bd'); bx(k * 4.4 - .7, k * 4.4 + .7, 8.9, 9.5, 13, 14.2, t, 'b')
        if k < 3 and lv == 2:  # arches of the arcade
            P = [(k * 4.4 + 2.2 + 1.7 * math.cos(a), 6.9 + 1.7 * math.sin(a), 13.5) for a in np.linspace(0, PI, 9)]; [bar(p, s, 1.0, .3, t) for p, s in zip(P, P[1:])]
    def tier(w, y0, n, fh, bay):
        Q = rect(w, w, 0, -4); y1 = y0 + n * fh; around(Q, lambda L, k: relief(L, y0, n, fh, bay, lv, m, fr, sill=.9, head=.7, pier=1.35, deep=.3, edge=1.6))
        if lv:
            for a in (-1, 1):
                for b in (-1, 1): cb(a * w / 2, y0, -4 + b * w / 2, 1.3, y1 - y0 + 1.0, 1.3, t); lathe_(a * w / 2, -4 + b * w / 2, [(.7, y1 + 1.0), (.8, y1 + 1.4), (.45, y1 + 2.0), (.5, y1 + 2.6), (0, y1 + 4.2)], GOLD_, 8)
        cornice(Q, y1, [(0, 0), (.5, .2), (.5, .5), (1.0, .8), (1.0, 1.1), (-.3, 1.2)], t); cap(Q, y1 + 1.1, t); lathe_(0, -4, [(w * .5, y1 + 1.12), (w * .5, y1 + 1.3)], M('lamp', 0xffcf8a), 16) if lv else None; return y1 + 1.2
    y = tier(17, 14, 11, 3.65, 3.1); y = tier(12.4, y, 2, 3.9, 3.0); y = tier(8.4, y, 1, 5.6, 2.7); N = {2: 16, 1: 10, 0: 6}[lv]
    lathe_(0, -4, [(3.0, y), (3.0, y + 5)], M('lamp', 0xffc67a), N); [rod(P_(k * TAU / 8, 3.7, y, 0, -4), P_(k * TAU / 8, 3.7, y + 5, 0, -4), .32, t, 6) for k in range(8)] if lv else None; lathe_(0, -4, [(4.3, y + 5), (4.6, y + 5.4), (4.5, y + 6), (3.6, y + 7.6), (2.0, y + 9.4), (.7, y + 10.6), (.5, y + 13), (.7, y + 13.4), (0, y + 19)], GOLD_, N)
    if lv: [palm(s * 24, .1, z, 8, lv, R, 3) for s in (-1, 1) for z in (17, 8)]; [bx(s * 14 - 6, s * 14 + 6, .1, .8, 16.6, 18.6, t, 'd') or planting(s * 14 - 5.6, s * 14 + 5.6, .8, 17.6, 1.4, lv, R, .8) for s in (-1, 1)]; [rod((s * 9, 14.8, 11.8), (s * 9, 23, 11.8), .07, STEEL, 5) or q((s * 9, 20.6, 11.8), (s * 9 + 3, 20.3, 12), (s * 9 + 3, 22.4, 12.1), (s * 9, 22.8, 11.8), M('fabric', c)) for s, c in ((-1, 0xd8574a), (1, 0x2f8f9a))]


@model
def market(lv, R):
    """A market hall by the water: arcades of shops, tin roofs, a stage in the middle."""
    cap(rect(72, 46), .11, PAVE)
    def wing(x, z, w, d, m, tin):
        r = rect(w, d, x, z)
        around(r, lambda L, k: (shopfront(L, 4.8, lv if k == 0 else min(lv, 1), R, 4, m, hood=.8, sign_=k == 0), relief(L, 4.8, 1, 4.0, 4, lv, m, FRAME, sill=.8, head=.6, pier=1.2, deep=.2)) if k != 2 or lv else sheet(0, 0, L, 8.8, 0, m))
        E = grow(r, 1.0); t = [(x - w * .22, z + .5), (x + w * .22, z + .5), (x + w * .22, z - .5), (x - w * .22, z - .5)] if w >= d else [(x - .5, z + d * .22), (x + .5, z + d * .22), (x + .5, z - d * .22), (x - .5, z - d * .22)]; loft(E, 8.7, t, 12.6, tin); cap(E, 8.7, WPAINT, False); cap(t, 12.6, tin)
        if lv: B = grow(r, 2.8); [bar((p[0], 4.5, p[1]), (s[0], 4.5, s[1]), .18, .18, W_) for p, s in zip(B, B[1:] + B[:1])]; loft(B, 4.6, r, 5.2, M('metal', 0xd8dcdc)); [rod((px, .1, B[0][1]), (px, 4.5, B[0][1]), .09, W_, 5) for px in np.linspace(B[0][0], B[1][0], max(3, int(w / 5)))]
    wing(-23, 0, 20, 27, STUCCO[0], M('metal', 0xb8574a)); wing(23, 0, 20, 27, STUCCO[1], M('metal', 0x4f8f8c)); wing(0, -13, 24, 12, STUCCO[2], M('metal', 0xc99a4a))
    rod((0, 0, 4), (0, 13.6, 4), .16, STEEL, 6); lathe_(0, 4, [(6.2, 5.4), (3, 7.6), (.3, 10.4)], M('fabric', 0xe8e0d0), {2: 12, 1: 8, 0: 5}[lv]); lathe_(0, 4, [(4.4, .1), (4.4, .8), (0, .8)], DECK_, 16 if lv else 6)
    if lv: [lights((s * 13, 8.2, z), (0, 11, 4), 1.0, lv, 14) for s in (-1, 1) for z in (12, 2, -5)]; [palm(x, .1, 20, 7, lv, R, 3) for x in (-34, -11, 11, 34)]


@model
def wheel(lv, R):
    """Pier and legs of the observation wheel; the rim is a model of its own."""
    C = M('concrete', 0xbab4aa); bx(-33, 33, -4.2, .15, -12, 12, C, 'd'); cap(rect(66, 24), .2, DECK_)
    for s in (-1, 1):
        for x in (-1, 1): bar((x * 14.5, .2, s * 6.8), (x * .9, 31.4, s * 3.2), 1.3, 1.1, W_); (bar((x * 7.6, 15.9, s * 5.0), (-x * 7.6, 15.9, s * 5.0), .35, .35, W_) if x > 0 else None)
        cb(0, 29.8, s * 3.4, 3.6, 3.4, 1.4, W_); bx(-33, 33, -.35, -.15, s * 12.02 - .05, s * 12.02 + .05, LED(0xff4f9a))
        rail([(-32.6, s * 11.6), (32.6, s * 11.6)], .2, STEEL, lv, 1.07, None, False)
        with at(s * 24, .2, -1):
            r = rect(13, 9); around(r, lambda L, k: shopfront(L, 4.0, lv, R, 4.2, W_, hood=.8) if k != 2 else sheet(0, 0, L, 4, 0, W_)); slab(grow(r, .9), 4.0, 4.4, W_); rooftop(11, 7, 4.4, lv, R, 0, 0, 2, False) if lv else None
    if lv: [lathe_(x, 8.6, [(.05, .2), (.05, 2.6)], DARK, 5) or cb(x, 2.7, 8.6, .3, .35, .3, WARM) for x in np.linspace(-14, 14, 5)]; [bx(x - 1.4, x + 1.4, .62, .7, 9.4, 9.9, WOODD) or bx(x - 1.3, x + 1.3, .2, .62, 9.5, 9.8, DARK) for x in (-10.5, -3.5, 3.5, 10.5)]


@model
def rim(lv, R):
    n = {2: 48, 1: 40, 0: 24}[lv]
    for s in (-1, 1):
        for r, c in ((27, 0xff4f9a), (24.4, 0x58e0ff)):
            p = [P_(k * TAU / n, r, 0) for k in range(n + 1)]; p = [(a, c_, s * 1.9) for a, _, c_ in p]; [bar(a, b, .34, .34, W_) for a, b in zip(p, p[1:])]; [bar((a[0], a[1], a[2] + s * .2), (b[0], b[1], b[2] + s * .2), .16, .08, LED(c)) for a, b in zip(p, p[1:])]
        for k in range(20):
            a = k * TAU / 20; bar((1.4 * math.cos(a), 1.4 * math.sin(a), s * 1.4), (27 * math.cos(a), 27 * math.sin(a), s * 1.9), .14, .14, W_)
            if lv: b = a + PI / 20; bar((24.4 * math.cos(a), 24.4 * math.sin(a), s * 1.9), (27 * math.cos(b), 27 * math.sin(b), s * 1.9), .1, .1, W_); bar((27 * math.cos(b), 27 * math.sin(b), s * 1.9), (24.4 * math.cos(a + PI / 10), 24.4 * math.sin(a + PI / 10), s * 1.9), .1, .1, W_)
    if lv: [rod((27 * math.cos(k * TAU / 20), 27 * math.sin(k * TAU / 20), -1.9), (27 * math.cos(k * TAU / 20), 27 * math.sin(k * TAU / 20), 1.9), .12, STEEL, 5) for k in range(20)]
    rod((0, 0, -3.9), (0, 0, 3.9), 1.5, W_, 14, caps=True)


@model
def cabin(lv, R):
    r = rrect(2.5, 2.9, .7, 2 if lv else 1); loft(r, -2.7, r, -1.9, W_, True); cap(r, -2.7, W_, False); loft(r, -1.9, r, -.75, M('glass', 0x46606a), True); loft(r, -.75, grow(r, -.4), -.35, W_, True); cap(grow(r, -.4), -.35, W_); rod((0, -.4, 0), (0, 0, 0), .14, STEEL, 5); loft(grow(r, .03), -2.2, grow(r, .03), -2.05, LED(0xffc26a), True)


@model
def halls(lv, R):
    """Two concert halls like folded paper, a glass fold between them."""
    m = M('stone', 0xe6dccf); cap(rect(84, 62), .11, PAVE)
    for x, s in ((-20, 1), (20, -1)):
        A = [(x - 17, 14), (x + 17, 12), (x + 15, -20), (x - 15, -20)]; B = [(x - 12, 9), (x + 13, 7), (x + 11 + s * 3, -15), (x - 12 + s * 3, -15)]; H = 30 + s * 3; loft(A, .1, A, 15, m); loft(A, 15, B, H, m); curb(B, H, .8, .5, m) if lv else None; cap(B, H + .02, ROOF)
        with wall(A[0], A[1]) as L:  # a stepped glass gable, set in
            for k in range(6): w = L * (.40 - k * .055); y0 = 1.2 + k * 2.3; room(L / 2 - w, y0, L / 2 + w, y0 + 2.1, .08, max(2, 10 - k), 1); (bx(L / 2 - w - .3, L / 2 + w + .3, y0 + 2.1, y0 + 2.3, 0, .55, m, 'b'), [bx(L / 2 - w + i * 2 * w / (10 - k) - .04, L / 2 - w + i * 2 * w / (10 - k) + .04, y0, y0 + 2.1, .08, .3, FRAME, 'bdu') for i in range(11 - k)] if lv == 2 else None) if lv else None
        for i in range(4):
            a, b, c, d = A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i]
            if lv: bar((a[0], 15, a[1]), (d[0], H, d[1]), .3, .3, W_)
            if lv == 2: [bar((a[0] + (b[0] - a[0]) * u, 15, a[1] + (b[1] - a[1]) * u), (d[0] + (c[0] - d[0]) * u, H, d[1] + (c[1] - d[1]) * u), .1, .1, m) for u in (.2, .4, .6, .8)]
    r = rect(9, 24, 0, 2); around(r, lambda L, k: curtain(L, 0, 4, 4.8, 1.8, lv, tinted('ice'), SILVER, .5, .12)); slab(rect(13, 30, 0, 3), 19.2, 20, W_); loft(rect(13.1, 30.1, 0, 3), 19.4, rect(13.1, 30.1, 0, 3), 19.65, M('lamp', 0xffd9a0)); r2 = rect(9, 9, 0, -16); loft(r2, 0, r2, 34, m); cap(r2, 34, ROOF)
    if lv: [palm(-36 + k * 12, .1, 26, 7.5 + k % 2, lv, R, 3.1) for k in range(7)]; [bx(-32.5 + k * 10, -27.5 + k * 10, .1, .65, 20.2, 21.8, m, 'd') or planting(-32.2 + k * 10, -27.8 + k * 10, .65, 21, 1.2, lv, R, .7) for k in range(7)]; [bx(-14 + i * .5, 14 - i * .5, .1 + i * .15, .25 + i * .15, 14, 17.4 - i * .4, m, 'bd') for i in range(4)]


@model
def museum(lv, R):
    """The museum on stilts with gardens hanging from its roof, and the dome of the planetarium."""
    C = M('concrete', 0xd2c8ba); cap(rect(68, 48), .11, PAVE); bx(-25, 9, .1, 2.4, -16, 10, C, 'd'); r = rect(28, 18, -9, -4)
    with at(0, 2.4, 0): around(r, lambda L, k: curtain(L, 0, 1, 5.0, 2.4, lv, tinted('smoke'), DARK, .4, .15))
    b = rect(34, 20, -7, -5); around(b, lambda L, k: relief(L, 7.4, 1, 5.6, 5.4, lv, C, FRAME, sill=1.2, head=1.0, pier=2.2, deep=.6)); cap(b, 7.4, C, False); cap(b, 13, ROOF)
    k = 7 if lv else 1
    for i in range(k): bx(-32 + i * 48 / k + (.5 if lv else 0), -32 + (i + 1) * 48 / k - (.5 if lv else 0), 14.6, 15.6, -20, 18, C)
    if lv: [bx(-32, 16, 14.4, 15.8, z - .5, z + .5, C) for z in (-19.6, -7, 5.6, 17.6)]
    [rod((-29 + i * 10.6, 0, z), (-29 + i * 10.6, 14.6, z), .32, C, 8 if lv else 4) for i in range(5) for z in (-17, 15)]
    if lv:
        for i in range(16): x, z = -29 + R.random() * 42, R.choice((8, 12, 15.5)); l = R.uniform(3, 7); [crown_leaves(x, 14.6 - j * 1.1, z, .95 - j * .1, min(lv, 1), R, None, .9) for j in range(int(l / 1.1))]
        [bx(-20 + i * .1, 4 - i * .1, .1 + i * .3, .4 + i * .3, 10, 14 - i * .5, C, 'bd') for i in range(8)]; [palm(x, .1, 21, 7, lv, R, 3) for x in (-28, -14, 12, 26)]
    ball(23, 11, -2, 10.6, M('metal', 0xd6dde2), {2: 28, 1: 16, 0: 9}[lv], {2: 16, 1: 9, 0: 6}[lv]); bx(12.6, 33.4, .1, 3.6, -11.4, 7.4, C, 'd')
    for y, c in ((6.5, 0x58e0ff), (15.5, 0xff4f9a)): lathe_(23, -2, [(math.sqrt(10.75 ** 2 - (y - 11) ** 2), y), (math.sqrt(10.75 ** 2 - (y + .25 - 11) ** 2), y + .25)], LED(c), 28 if lv else 9)
    if lv: bx(13, 33, 1, 3, 7.42, 7.46, ROOMD, 'b')


@model
def shell(lv, R):
    """Bandshell and lawn of the waterfront park."""
    cap(circle_(17, 24 if lv else 10), .1, PAVE); cap(circle_(30, 24 if lv else 10, 0, 21, 1, .75), .07, GRASS_); S = {2: 18, 1: 10, 0: 6}[lv]
    for k in range(5):
        r, z = 15 - k * 2.4, -4 - k * 1.5; p = [(r * math.cos(a), .4 + r * .86 * math.sin(a)) for a in np.linspace(0, PI, S + 1)]; i = [(u * (r - 2.4) / r, .4 + (v - .4) * (r - 2.4) / r) for u, v in p]
        for a, b, c, d in zip(p, p[1:], i, i[1:]):
            q((a[0], a[1], z), (b[0], b[1], z), (b[0], b[1], z - 1.6), (a[0], a[1], z - 1.6), W_); q((b[0], b[1], z - 1.5), (a[0], a[1], z - 1.5), (c[0], c[1], z - 1.5), (d[0], d[1], z - 1.5), WOODD)
            if lv: bar((a[0], a[1], z + .05), (b[0], b[1], z + .05), .3, .3, W_)
            if k == 0 or lv: bar((c[0], c[1], z - 1.4), (d[0], d[1], z - 1.4), .08, .08, LED((0xff8ac0, 0xffb07a, 0xffd88a, 0x9fe8d8, 0x8ac4ff)[k]))
    lathe_(0, -5, [(11, .1), (11, 1.2), (0, 1.2)], DECK_, 24 if lv else 8)
    if lv:
        for j in range(5): n = 9; P = [P_(PI / 2 + (i - n / 2) * .1, 16 + j * 3.4, 0, 0, -4) for i in range(n + 1)]; [bar((a[0], .42, a[2]), (b[0], .42, b[2]), .5, .09, WOODD) for a, b in zip(P, P[1:])]; [cb(p[0], .07, p[2], .16, .32, .4, DARK) for p in P[::2]] if lv == 2 else None
        [tree(x, .1, z, 7, 3, lv, R) for x, z in ((-22, 12), (23, 10), (-21, 28), (22, 30))]


@model
def fountain(lv, R):
    S = M('stone', 0xdcd2c2); n = {2: 32, 1: 18, 0: 10}[lv]; cap(circle_(15, n), .1, PAVE); lathe_(0, 0, [(9.6, .1), (9.6, .75), (9.0, .75), (9.0, .3)], S, n); cap(circle_(9.05, n), .56, WATER); lathe_(0, 0, [(2.6, .3), (2.2, 1.0), (.7, 1.3), (.6, 2.4), (2.8, 2.9), (3.0, 3.2), (2.6, 3.1), (0, 3.05)], S, n // 2); lathe_(0, 0, [(1.0, 3.1), (.35, 3.6), (.35, 4.6), (1.5, 4.9), (1.5, 5.1), (0, 5.0)], S, n // 2); J = M('glass', 0xdcf2f6, 0, 0)
    if lv: [bar(P_(k * TAU / 14 + u * .02, 7.4 - u * 4.6, .5 + 3.4 * math.sin(u * PI) ** .8 * 1.0), P_(k * TAU / 14 + (u + .25) * .02, 7.4 - (u + .25) * 4.6, .5 + 3.4 * math.sin(min(1, u + .25) * PI) ** .8), .07, .07, J) for k in range(14) for u in (0, .25, .5, .75)]; [cb(*P_(k * TAU / 8, 8.3, .5), .3, .12, .3, M('lamp', 0xbfeeff)) for k in range(8)]
    if lv: [bx(12.6 * math.cos(a) - .9, 12.6 * math.cos(a) + .9, .1, .7, 12.6 * math.sin(a) - .9, 12.6 * math.sin(a) + .9, S, 'd') or crown_leaves(12.6 * math.cos(a), 1.1, 12.6 * math.sin(a), 1.0, lv, R) for a in [k * TAU / 8 + .39 for k in range(8)]]


def boat(x, z, l, turn, lv, R, hue):
    """A motor yacht, bow towards +z."""
    with at(x, -3.1, z, turn):
        w = l * .29; H = lambda k: [(-w / 2 * k, -l / 2), (w / 2 * k, -l / 2), (w * .52 * k, l * .05), (w * .40 * k, l * .30), (w * .16 * k, l * .46), (0, l * .52 * (.94 + .06 * k)), (-w * .16 * k, l * .46), (-w * .40 * k, l * .30), (-w * .52 * k, l * .05)][::-1]
        d = l * .11; m = M('paint', hue); A, B = H(.8), H(1.0); loft(A, -.3, B, d, m, soft=True); cap(B, d - .02, DECK_); loft(grow(B, .03), d - .22, grow(B, .03), d - .02, W_); g = M('glass', 0x1f2d38)
        C0, C1 = rect(w * .74, l * .40, 0, -l * .02), rect(w * .62, l * .28, 0, -l * .05); loft(C0, d, C0, d + .7, W_); loft(C0, d + .7, C1, d + 1.35, g); cap(C1, d + 1.35, W_); slab(grow(C1, .25), d + 1.32, d + 1.44, W_)
        if l > 13: E0, E1 = rect(w * .5, l * .16, 0, -l * .07), rect(w * .42, l * .10, 0, -l * .08); loft(E0, d + 1.44, E1, d + 2.1, g); slab(rect(w * .6, l * .2, 0, -l * .08), d + 2.6, d + 2.7, W_); [rod((s * w * .26, d + 1.4, -l * .16), (s * w * .26, d + 2.6, -l * .13), .05, STEEL, 4) for s in (-1, 1)] if lv else None
        if lv: rail([(-w * .30, l * .32), (0, l * .47), (w * .30, l * .32)], d, STEEL, 1, .7, None, False); bx(-w * .4, w * .4, d - .3, d - .2, -l * .5 - .8, -l * .5, DECK_); rod((0, d + 1.4, -l * .1), (0, d + 3.8, -l * .12), .04, W_, 4); [cb(s * w * .25, d, -l * .4, w * .3, .45, .7, M('fabric', 0xe9e4d8)) for s in (-1, 1)] if lv == 2 else None


@model
def docks(lv, R):
    """Floating docks with a dozen boats."""
    D = M('deck', 0xa98a66); bx(-31, 31, -2.9, -2.4, 18.6, 21.4, D)
    for k in range(6):
        x = -28 + k * 11.2; bx(x - .75, x + .75, -2.9, -2.45, -7, 18.6, D); [rod((x + s * .85, -4.4, z), (x + s * .85, -.6, z), .16, BARK_, 6 if lv else 4) for s in (-1, 1) for z in (-6.6, 6)] if lv else rod((x, -4, -7), (x, -.6, -7), .2, BARK_, 4)
        if lv: [cb(x, -2.45, z, .28, .95, .28, W_) or cb(x, -1.5, z, .3, .14, .3, WARM) for z in (-3, 5, 13)]
        for s in (-1, 1):
            if R.random() < .86 and x + s * 4 < 32: boat(x + s * 3.0, 2.6 + R.random() * 4, R.choice((9, 11, 13.5, 15.5)), PI if s > 0 else 0, lv, R, R.choice((0xf1eee8, 0xf1eee8, 0x24405e, 0xe6ddd0, 0x3f7f88)))


@model
def track(lv, R):
    """26 m of people mover track; the top of the running surface is TRACK."""
    C = M('concrete', 0xc6c0b6); bx(-2.1, 2.1, TRACK - .35, TRACK - .05, -13.02, 13.02, C, 'fb')
    for s in (-1, 1): loft([(s * 1.1 - .55, 13.02), (s * 1.1 + .55, 13.02), (s * 1.1 + .55, -13.02), (s * 1.1 - .55, -13.02)], TRACK - 1.5, [(s * 1.1 - .75, 13.02), (s * 1.1 + .75, 13.02), (s * 1.1 + .75, -13.02), (s * 1.1 - .75, -13.02)], TRACK - .35, C) if lv else None; bx(s * 1.1 - .5, s * 1.1 + .5, TRACK - 1.5, TRACK - 1.48, -13.02, 13.02, C, 'fblru') if lv else None; bx(s * 2.1 - .12, s * 2.1 + .12, TRACK - .5, TRACK + .55, -13.02, 13.02, C, 'fb'); bx(s * 2.24 - .03, s * 2.24 + .03, TRACK - .2, TRACK - .1, -13.02, 13.02, LED(0x58d8f0), 'fb'); bx(s * .8 - .2, s * .8 + .2, TRACK - .05, TRACK + .12, -13.02, 13.02, C, 'fb')
    if lv == 0: bx(-1.8, 1.8, TRACK - 1.5, TRACK - .35, -13.02, 13.02, C, 'fbu')
    if lv: [rod((s * 2.1, TRACK + .55, z), (s * 2.1, TRACK + 1.25, z), .03, STEEL, 4) for s in (-1, 1) for z in np.arange(-12, 13, 2.4)]; [bar((s * 2.1, TRACK + 1.25, -13), (s * 2.1, TRACK + 1.25, 13), .05, .05, STEEL) for s in (-1, 1)]; [cb(s * 1.9, TRACK - 1.0, z, .25, .5, .6, GREY) for s in (-1, 1) for z in (-6, 7)] if lv == 2 else None


@model
def column(lv, R):
    C = M('concrete', 0xc6c0b6); n = {2: 14, 1: 8, 0: 5}[lv]; r = circle_(.8, n); loft(r, -.8, r, TRACK - 3.4, C, True); a, b = rect(1.5, 1.4), rect(4.4, 1.7); loft(a, TRACK - 3.4, b, TRACK - 2.1, C); loft(b, TRACK - 2.1, b, TRACK - 1.5, C); cap(b, TRACK - 1.5, C); slab(circle_(1.25, n), -.8, .35, C)
    if lv: lathe_(0, 0, [(.83, 1.6), (.83, 2.1)], M('paint', 0xe0b23a, 0), n)


@model
def station(lv, R):
    """A stop of the people mover: platforms, glass, a folded roof, stairs and a lift."""
    C = M('concrete', 0xcfc9bf); Y = TRACK
    for s in (-1, 1):
        bx(s * 4.6 - 2.2, s * 4.6 + 2.2, Y - 1.2, Y + .25, -19, 19, C); bx(s * 2.55 - .12, s * 2.55 + .12, Y + .26, Y + .27, -19, 19, M('paint', 0xe8bd3a), 'lrfbd')
        with wall((s * 6.7, s * 18.5), (s * 6.7, -s * 18.5), Y + .25) as L:
            n = 12 if lv else 3
            for i in range(n): x0, x1 = i * L / n, (i + 1) * L / n; sheet(x0 + .06, .1, x1 - .06, 2.6, 0, PALE); bx(x0 - .05, x0 + .05, 0, 4.0, -.06, .06, W_, 'du') if lv else None
            bx(0, L, 2.6, 2.75, -.06, .06, W_, 'lr'); bx(0, L, -1.05, -.75, .25, .33, LED(0xff5fa8), 'b')
        [bx(s * 5.2 - .5, s * 5.2 + .5, 0, Y - 1.2, z - .5, z + .5, C, 'du') for z in (-15, 0, 15)]; [bar((s * 5.8, Y + .2, z), (s * 1.2, Y + 5.6, z), .2, .3, W_) or bar((s * 5.8, Y + .2, z), (s * 8.2, Y + 4.3, z), .2, .25, W_) for z in np.linspace(-17, 17, 5)] if lv else None
        q(*((s * 8.8, Y + 4.4, s * 20), (s * 8.8, Y + 4.4, -s * 20), (0, Y + 6.4, -s * 20), (0, Y + 6.4, s * 20)), W_); q(*((s * 8.8, Y + 4.2, -s * 20), (s * 8.8, Y + 4.2, s * 20), (0, Y + 6.2, s * 20), (0, Y + 6.2, -s * 20)), W_); bar((s * 8.8, Y + 4.3, -20), (s * 8.8, Y + 4.3, 20), .18, .34, W_); [bar((s * 8.8, Y + 4.3, z), (0, Y + 6.3, z), .3, .22, W_) for z in (-20, 20)]
        bx(s * 4.4 - .12, s * 4.4 + .12, Y + 3.9, Y + 4.0, -17, 17, WARM)
        if lv: [bx(s * 6.1 - .25, s * 6.1 + .25, Y + .68, Y + .74, z - 1.2, z + 1.2, WOODD) or bx(s * 6.1 - .05, s * 6.1 + .05, Y + .25, Y + .68, z - 1, z + 1, DARK) for z in (-9, 2, 11)]
    if lv: bar((8.0, 0, 16), (8.0, Y - .2, -2), 1.7, .3, C); [bar((8.0 + e, 1.0, 16), (8.0 + e, Y + .8, -2), .06, .06, STEEL) for e in (-.85, .85)]; bx(7.0, 9.0, Y - .5, Y + .2, -4.6, -2, C); r = rect(2.6, 2.6, 8.4, -12); loft(r, 0, r, Y + 3.4, tinted('ice')); cap(r, Y + 3.4, W_); [bar((x, 0, z), (x, Y + 3.4, z), .12, .12, W_) for x, z in r]


@model
def car(lv, R):
    """One car of the people mover, nose towards +z."""
    r, k = rrect(2.7, 11.6, .7, 3 if lv else 1), rrect(2.4, 11, .7, 3 if lv else 1); u = rrect(2.0, 10.8, .6, 3 if lv else 1); g = M('glass', 0x26343c); loft(k, .2, r, .9, DARK, True); loft(r, .9, r, 1.75, W_, True); loft(r, 1.75, r, 3.2, g, True); loft(r, 3.2, u, 3.85, W_, True); cap(u, 3.85, W_); loft(grow(r, .02), 1.4, grow(r, .02), 1.6, M('paint', 0x2f8f9a), True); bx(-.7, .7, 3.85, 4.15, -3, 3, STEEL, 'd')
    for s in (-1, 1):
        for z in (-2.9, 2.9): bx(s * 1.36 - .02, s * 1.36 + .02, .95, 3.1, z - .75, z + .75, M('paint', 0xd6d8d8)); bx(s * 1.385 - .01, s * 1.385 + .01, 1.8, 3.0, z - .6, z + .6, g); 
        for e in (-1, 1): cb(e * .8, 1.2, s * 5.82, .36, .2, .06, COOL if s > 0 else RED)
        if lv: bx(s * .2 - .6, s * .2 + .6, 3.25, 3.5, s * 5.6 - .02, s * 5.6 + .02, M('neon', 0xffb347))


@model
def ballpark(lv, R):
    """A bowl of seats, a green field and six masts of floodlights."""
    N = {2: 48, 1: 30, 0: 18}[lv]; bowl = lambda r: circle_(r, N, 0, 0, 1, .9); cap(circle_(104, N), .08, M('concrete', 0xa09a92)); cap(bowl(61), .3, GRASS_); cap(circle_(26, N // 2, 0, -28), .34, M('sand', 0xb4764a)); cap(circle_(17, 4, 0, -28, 1, 1, PI), .38, M('grass', 0x6a9a44)); C = M('concrete', 0xcfc9bf)
    for r0, y0, r1, y1, c in ((61, 1.6, 75, 9, 0x2f5f8a), (75, 13, 88, 24, 0x2f5f8a)):
        A, B = bowl(r0), bowl(r1); steps = {2: 6, 1: 1, 0: 1}[lv]; seat = M('paint', c)
        for j in range(steps): a, b = bowl(r0 + (r1 - r0) * j / steps), bowl(r0 + (r1 - r0) * (j + 1) / steps); ya, yb = y0 + (y1 - y0) * j / steps, y0 + (y1 - y0) * (j + 1) / steps; [q((a[i][0], ya + (yb - ya if steps > 1 else 0), a[i][1]), (a[(i + 1) % N][0], ya + (yb - ya if steps > 1 else 0), a[(i + 1) % N][1]), (b[(i + 1) % N][0], yb, b[(i + 1) % N][1]), (b[i][0], yb, b[i][1]), seat if i % 6 else C, n=(0, 1, 0) if steps > 1 else (-(a[i][0]) / r0 * .5, .85, -a[i][1] / r0 * .5)) for i in range(N)]; [q((a[(i + 1) % N][0], ya, a[(i + 1) % N][1]), (a[i][0], ya, a[i][1]), (a[i][0], yb, a[i][1]), (a[(i + 1) % N][0], yb, a[(i + 1) % N][1]), C) for i in range(N)] if steps > 1 else None
        loft(bowl(r0)[::-1], y0 - 1.6 if r0 < 70 else 9.2, bowl(r0)[::-1], y0, C)
    O = bowl(88.8); loft(O, .1, O, 11.5, ROOM, True, (N * 1.6, 2)); loft(grow(O, .1), 11.5, grow(O, .1), 26, C, True); loft(grow(O, .2), 12, grow(O, .2), 12.7, LED(0x58d8f0), True); [bar((O[i][0], 0, O[i][1]), (O[i][0], 26, O[i][1]), .9, 1.2, C) for i in range(0, N, 1 if lv else 3)]
    a, b = bowl(91), bowl(77); loft(a, 26.4, b, 30.6, M('metal', 0xd8dcde), True); loft(b[::-1], 30.4, a[::-1], 26.2, W_, True); [bar((O[i][0], 25, O[i][1]), (b[i][0], 30.2, b[i][1]), .4, .4, STEEL) for i in range(0, N, 2)] if lv else None
    for k in range(6):
        t = .52 + k * TAU / 6; x, z = 95 * math.cos(t), 86 * math.sin(t)
        with at(x, 0, z, math.atan2(-x, -z)):
            lattice(0, 0, 0, 44, 2.6, STEEL, min(lv, 1), 4.6); cb(0, 44, .2, 13, 8.6, .5, DARK); [cb(-5.2 + i * 2.08, 44.6 + j * 2, .6, 1.4, 1.3, .3, M('lamp', 0xf4f2e8)) for i in range(6) for j in range(4)] if lv else sheet(-6, 44.5, 6, 52, .5, M('lamp', 0xf4f2e8)); cb(0, 52.6, .2, .6, .6, .6, RED)
    bx(-22, 22, 11.8, 29.4, 69, 71, DARK); [bx(s * 16 - .8, s * 16 + .8, 0, 12, 71, 72.6, STEEL, 'd') for s in (-1, 1)]


# ---------------------------------------------------------------- the port

def box_(x, y, z, l, m, lv, R=None, ry=0.0, show=(1, 1)):
    """A shipping container along x: corrugated sides, posts, rails, doors with bars. y is its foot. show: which long sides anybody can see (-z, +z)."""
    with at(x, y, z, ry):
        h, w = 2.59, 2.44; b = l / 2
        if lv == 0: bx(-b, b, 0, h, -w / 2, w / 2, m, 'd'); return
        d = m.dim(.72); u = w / 2 - .07
        if lv == 1:
            bx(-b, b, 0, h, -u, u, m, 'd'); [bx(-b, b, a, c, s * (w / 2 - .06) - .06, s * (w / 2 - .06) + .06, d, 'lrd') for s in (-1, 1) for a, c in ((0, .16), (h - .12, h))]; [bx(s * b - (.12 if s > 0 else 0), s * b + (0 if s > 0 else .12), 0, h, t * (w / 2 - .08) - .08, t * (w / 2 - .08) + .08, d, 'd') for s in (-1, 1) for t in (-1, 1)]; return
        n = int(l / .55)
        for s in (-1, 1):
            if not show[s > 0]: continue
            for i in range(n):
                x0 = -b + .15 + i * (l - .3) / n; e = (l - .3) / n; X = [x0, x0 + e * .32, x0 + e * .5, x0 + e * .82, x0 + e]; Z = [u, u, u - .05, u - .05, u]
                for k in range(4): a, c = (X[k], Z[k] * s), (X[k + 1], Z[k + 1] * s); a, c = (a, c) if s > 0 else (c, a); q((a[0], .16, a[1]), (c[0], .16, c[1]), (c[0], h - .12, c[1]), (a[0], h - .12, a[1]), m)
            bx(-b, b, 0, .16, s * (w / 2 - .06) - .06, s * (w / 2 - .06) + .06, d, 'lr'); bx(-b, b, h - .12, h, s * (w / 2 - .06) - .06, s * (w / 2 - .06) + .06, d, 'lr')
            for t in (-1, 1): bx(s * b - (.14 if s > 0 else 0), s * b + (0 if s > 0 else .14), 0, h, t * (w / 2 - .08) - .08, t * (w / 2 - .08) + .08, d); cb(s * (b - .09), h, t * (w / 2 - .09), .18, .02, .18, STEEL)
        q((-b, h - .03, u), (b, h - .03, u), (b, h - .03, -u), (-b, h - .03, -u), m)
        with wall((b - .06, u), (b - .06, -u)) as L: sheet(0, .1, L, h - .1, 0, m); sheet(L / 2 - .02, .1, L / 2 + .02, h - .1, .02, d); [rod((v, .1, .06), (v, h - .1, .06), .025, STEEL, 5) for v in (.35, .8, 1.5, 1.95)]; [cb(v, 1.0, .09, .4, .05, .05, STEEL) for v in (.55, 1.75)]; sheet(.2, 1.6, .9, 2.0, .025, WPAINT.bare())
        with wall((-b + .06, -u), (-b + .06, u)) as L: sheet(0, .1, L, h - .1, 0, m); [bx(v - .06, v + .06, .15, h - .15, 0, .04, d, 'bdu') for v in np.arange(.25, L, .4)]


def paint_(R): return M('paint', R.choice(BOXES), 0)


def stacks(seed):
    def f(lv, R):
        R = rnd(seed); T = M('asphalt', 0x55575c); cap(rect(28, 28), .08, T)
        H = [[min(5, int(R.random() * 3.4) + (i + j) % 2 + 1) for j in range(8)] for i in range(2)]
        for i in range(2):
            for j in range(8):
                x, z = -6.5 + i * 13, -10.6 + j * 2.62 + (1.4 if j > 3 else 0)
                for k in range(H[i][j]):
                    m = paint_(R); show = tuple(j + e < 0 or j + e > 7 or H[i][j + e] <= k or (j == 3 and e > 0) or (j == 4 and e < 0) for e in (-1, 1))
                    if R.random() < .22 and lv: box_(x - 3.1, .08 + k * 2.6, z, 6.05, m, lv, show=show); box_(x + 3.1, .08 + k * 2.6, z, 6.05, paint_(R), lv, show=show)
                    else: box_(x, .08 + k * 2.6, z, 12.19, m, lv, show=show)
        if lv: [q((x - .08, .1, 13.4), (x + .08, .1, 13.4), (x + .08, .1, -13.4), (x - .08, .1, -13.4), M('paint', 0xe0c050, 0, 0)) for x in (-13.4, 0, 13.4)]
    f.__name__ = 'stack' + str(seed); return model(f)


@model
def crane(lv, R):
    """Ship-to-shore gantry crane, boom over the water along +x."""
    o = M('paint', 0xc9562f); W_h = M('paint', 0xe8e4da); zz = 9.5
    for z in (-zz, zz):
        for x in (-13, 13):
            bar((x, 3.4, z), (x, 45, z), 1.5, 1.5, o); cb(x, 1.6, z, 2.4, 1.8, 7.5, o)
            if lv: [lathe2(x, .75, z + e, .7, .5) for e in (-2.7, -1.1, 1.1, 2.7)] if lv == 2 else cb(x, .1, z, .9, 1.5, 6.8, DARK)
        bar((-13, 14, z), (13, 14, z), 1.5, 1.7, o); bar((-13, 14.6, z), (13, 44, z), .8, .8, o); bar((-13, 44.6, z), (13, 44.6, z), 1.4, 1.6, o)
        bar((13, 45, z), (11, 72, z * .3), 1.1, 1.2, o); bar((-13, 45, z), (11, 71, z * .3), .7, .7, o)
    for x in (-13, 13): bar((x, 14, -zz), (x, 14, zz), 1.3, 1.6, o); bar((x, 44.6, -zz), (x, 44.6, zz), 1.3, 1.6, o)
    bar((11, 72, -3), (11, 72, 3), 1.0, 1.0, o)
    for z in (-3.2, 3.2):
        bar((-34, 42.6, z), (62, 42.6, z), 1.1, 1.9, o); bar((11, 71.6, z * .9), (36, 43.6, z), .3, .3, DARK); bar((11, 71.6, z * .9), (59, 43.6, z), .3, .3, DARK); bar((11, 71.6, z * .9), (-32, 43.6, z), .3, .3, DARK)
        if lv: bx(-34, 62, 44.1, 44.2, z * 1.25 - .5, z * 1.25 + .5, STEEL); [bar((a, 45.2, z * 1.4), (b, 45.2, z * 1.4), .06, .06, STEEL) for a, b in ((-34, 62),)]; [rod((x, 44.2, z * 1.4), (x, 45.2, z * 1.4), .04, STEEL, 4) for x in np.arange(-34, 62.1, 3 if lv == 2 else 8)]; [cb(x, 41.4, z, .8, .25, .5, M('lamp', 0xfff0d0)) for x in np.arange(-30, 62, 12)]
    [bar((x, 42.8, -3.2), (x, 42.8, 3.2), .5, .8, o) for x in ((-34, -20, 0, 20, 34, 48, 62) if lv else (-34, 62))]
    r = rect(15, 8.4, -23, 0); loft(r, 44.4, r, 50.4, W_h); cap(r, 50.4, GREY); cap(r, 44.4, GREY, False)
    if lv: [cb(-23 + x, 50.4, 0, 1.6, .9, 1.6, STEEL) for x in (-4, 0, 4)]; [bx(-23 + e - 1.2, -23 + e + 1.2, 46, 48, 4.2, 4.26, DARK, 'b') for e in (-4, 0, 4)]
    x = 30; cb(x, 40.4, 0, 5, 1.2, 6, DARK); cb(x + 4.2, 36.6, 0, 2.4, 2.8, 2.6, W_h); bx(x + 4.2, x + 5.45, 37, 38.8, -1.25, 1.25, M('glass', 0x29404a)); [bar((x + e, 40.4, f), (x + e * 1.0, 22, f), .07, .07, DARK) for e in (-1.6, 1.6) for f in (-.9, .9)]; cb(x, 21.2, 0, 12.2, .8, 2.4, M('paint', 0xe0b23a))
    with at(x, 18.4, 0): box_(0, 0, 0, 12.19, M('paint', 0x2f6f9f, 0), min(lv, 1))
    if lv:
        for j in range(8 if lv == 2 else 4):  # stairs up a leg
            n = 8 if lv == 2 else 4; y0, y1 = 3.6 + j * 40 / n, 3.6 + (j + 1) * 40 / n; a, b = (-1.8, 1.8) if j % 2 else (1.8, -1.8); bar((-14.6, y0, -zz + a), (-14.6, y1, -zz + b), .8, .15, STEEL); bx(-15.2, -13.8, y1 - .08, y1, -zz + b - .8, -zz + b + .8, STEEL)
    for p in ((11, 72.7, 0), (62, 43.8, 0), (-34, 43.8, 0)): cb(*p, .8, .8, .8, RED)
    bx(-16, 16, -1.2, .1, -13, 13, M('concrete', 0x9c968c), 'd'); [bx(x - .06, x + .06, .1, .16, -13, 13, STEEL) for x in (-13, 13)] if lv else None


def lathe2(x, y, z, r, w):
    with at(x, y, z, 0, 1, 0, PI / 2): lathe_(0, 0, [(0, -w / 2), (r, -w / 2), (r, w / 2), (r * .6, w / 2 + .01), (0, w / 2 + .01)], M('rubber', 0x1b1c1f), 12)


@model
def straddle(lv, R):
    """A straddle carrier with a box between its legs, moving along x."""
    o = M('paint', 0xd9a534); H = 11.6
    for z in (-2.3, 2.3):
        [bar((x, 1.7, z), (x, H, z), .55, .5, o) for x in (-3.6, 3.6)]; bar((-5, 1.6, z), (5, 1.6, z), .7, .9, o); bar((-4.6, H, z), (4.6, H, z), .55, .8, o)
        [lathe2_z(x, .75, z, .75, .55, lv) for x in (-4.1, -1.4, 1.4, 4.1)]
    [bar((x, H, -2.3), (x, H, 2.3), .55, .7, o) for x in (-3.6, 3.6)]; cb(0, H + .4, 0, 5.4, 1.5, 2.6, W_); cb(4.9, H - 2.6, -1.6, 1.9, 2.1, 1.7, W_); bx(5.0, 5.88, H - 2.2, H - .8, -2.42, -.78, M('glass', 0x28404a)); cb(0, 6.4, 0, 12, .5, 2.2, DARK); [bar((x, 6.8, z), (x, H, z), .06, .06, DARK) for x in (-3, 3) for z in (-1, 1)]
    with at(0, 3.7, 0): box_(0, 0, 0, 12.19, M('paint', 0x9c3f58, 0), min(lv, 1))
    cb(-3.6, H + .5, 1.8, .4, .5, .4, M('neon', 0xffa030)); [cb(5.2, 2.3, z, .2, .4, .5, COOL) for z in (-2.3, 2.3)]
    if lv: [bar((-5.2, .5 + k * .35, -2.85), (-5.2, .5 + k * .35, -2.35), .05, .05, STEEL) for k in range(32)] if lv == 2 else None; [bar((-5.2, .3, e), (-5.2, H, e), .06, .06, STEEL) for e in (-2.85, -2.35)]


def lathe2_z(x, y, z, r, w, lv):
    with at(x, y, z, PI / 2, 1, 0, PI / 2): lathe_(0, 0, [(0, -w / 2), (r, -w / 2), (r, w / 2), (r * .6, w / 2 + .01), (0, w / 2 + .01)], M('rubber', 0x1b1c1f), {2: 12, 1: 8, 0: 5}[lv])


def hull(L, W, back, bow, k, n, sharp=.7):
    """A ship's outline seen from above, bow towards +x, in ring order."""
    A = [(-L / 2 + back + (L - back + bow) * t, W / 2 * k * (math.sqrt(max(0, 1 - ((t - sharp) / (1 - sharp + .002)) ** 2)) ** .9 if t > sharp else 1 if t > .06 else .94 + t)) for t in [*np.linspace(0, sharp, 4), *(sharp + (1 - sharp) * np.sin(np.linspace(0, PI / 2, n + 1))[1:])]]; return A + [(x, -z) for x, z in A[::-1]]


@model
def liner(lv, R):
    """A cruise ship 280 m long: a white hull, cabins with balconies, lifeboats, pools, a slide and a funnel."""
    L, W, wl = 280, 36, -3.4; n = {2: 12, 1: 8, 0: 5}[lv]; H = lambda k, a, b: hull(L, W, a, b, k, n)[::1]
    S0, S1, S2 = H(.84, 10, -16), H(1, 2, -4), H(1.02, 0, 2); w = M('paint', 0xf0eee9); navy = M('paint', 0x1f4468); red = M('paint', 0x9c342e)
    loft(S0, wl, S0, wl + 1.3, red, True); loft(S0, wl + 1.3, S1, 5.6, w, True); loft(S1, 5.6, S1, 7.0, navy, True); loft(S1, 7.0, S2, 9.4, w, True); cap(S2, 9.4, DECK_)
    rows = {2: ((2.6, 60), (4.2, 60)), 1: ((3.4, 40),), 0: ()}[lv]
    for s in (-1, 1):
        with wall((-L / 2 + 14, s * (W / 2 + .06)) if s > 0 else (L * .18, -(W / 2 + .06)), (L * .18, W / 2 + .06) if s > 0 else (-L / 2 + 14, -(W / 2 + .06))) as Q: [sheet(i * Q / m + .9, y, i * Q / m + 1.6, y + .7, .08, ROOM, uv=((0, 0), (1, 0), (1, 1), (0, 1)), seed=.02 + (i * 7 % 40) / 42) for y, m in rows for i in range(m)]
        if lv: rail([(-L / 2 + 4, s * (W / 2 - .3)), (L * .2, s * (W / 2 - .3))], 9.4, W_, min(lv, 1), 1.1, None, False, 6)
    D = 9; fh = 3.05
    for j in range(D):
        x0, x1 = -L / 2 + 9 + max(0, j - 5) * 6.5, L / 2 - 54 - j * 4.8; y = 9.4 + j * fh; o = 0 if j else 2.6; r = rrect(x1 - x0, W - 3.6 - o, 5, n // 3 or 1, (x0 + x1) / 2, 0)
        nb = round((x1 - x0) / 3.2); loft(r, y, r, y + fh - .3, ROOM, True, (nb * 2 + 24, 1), (j * .37) % 1); e = grow(r, 1.6); slab(e, y + fh - .3, y + fh - .02, w, soft=True)
        if j < D - 1:
            for s in (-1, 1):
                a, b = x0 + 5, x1 - 5
                if lv: bx(a, b, y + fh + .02 if j < D - 1 else y, y + fh + 1.0, s * (W / 2 - .26 - (0 if j else 0)) - .03, s * (W / 2 - .26) + .03, M('glass', 0x8fb4bc), 'lrdu') if j else None
                if lv == 2 and j: [bx(x - .05, x + .05, y, y + fh - .3, s * (W / 2 - 1.05 - o / 2) - .75, s * (W / 2 - 1.05 - o / 2) + .75, w, 'du') for x in np.arange(a, b, 6.4)]
    top = 9.4 + D * fh; o = M('paint', 0xd87a34)
    for s in (-1, 1):
        for i in range(11 if lv else 6):
            x = -92 + i * 14.4 * (1 if lv else 1.9)
            if lv: P = rrect(10.6, 2.9, 1.2, 2, x, s * 18.3); loft(grow(P, -.6), 10.2, P, 11.4, o, True); loft(P, 11.4, grow(P, -.3), 12.6, w, True); cap(grow(P, -.3), 12.6, w); cap(grow(P, -.6), 10.2, o, False); [bar((x + e, 12.4, s * 16.6), (x + e, 13.6, s * 19.0), .2, .25, w) for e in (-4, 4)]
            else: cb(x, 10.4, s * 18.2, 11, 2.3, 2.6, o)
        bx(-118, 78, 9.0, 9.15, s * 18.45 - .04, s * 18.45 + .04, LED(0x58d8f0))
    b = rrect(17, W + 5, 3, n // 3 or 1, 60, 0); loft(b, top - 7, b, top - 5.6, w); loft(b, top - 5.6, b, top - 3.6, ROOM, True, (30, 1)); loft(b, top - 3.6, b, top - 3.0, w); cap(b, top - 3.0, w); cap(b, top - 7, w, False)
    if lv:
        for x in (-28, 14): bx(x - 9, x + 9, top, top + .7, -6, 6, w, 'd'); q((x - 8.4, top + .72, 5.4), (x + 8.4, top + .72, 5.4), (x + 8.4, top + .72, -5.4), (x - 8.4, top + .72, -5.4), WATER); [cb(x + e * 1.7, top, s * (9 + k * 2.2), .7, .45, 1.8, M('fabric', 0x3f7fa8 if e % 2 else 0xe9e2d2)) for e in range(-6, 7) for s in (-1, 1) for k in range(2)] if lv == 2 else None
        P = [(-52 - t * 9 + 6.5 * math.cos(t * 13), top + 13 - t * 12, 8.5 * math.sin(t * 13)) for t in np.linspace(0, 1, 40 if lv == 2 else 18)]; [bar(a, c, 1.5, .8, M('paint', 0xd8a838 if i % 4 < 2 else 0x2f8f9a)) for i, (a, c) in enumerate(zip(P, P[1:]))]; [rod((-54 + dx, top, dz), (-54 + dx, top + 12, dz), .25, W_, 5) for dx in (-6, 6) for dz in (-6, 6)]
        lathe_(37, 0, [(8, top), (8, top + 3.5), (7, top + 6), (4, top + 8), (0, top + 8.8)], tinted('ice'), 20 if lv == 2 else 10); [lights((66 - 27 * i, top + 14 - abs(2 - i) * 1.0, 0), (66 - 27 * (i + 1), top + 14 - abs(1 - i) * 1.0, 0), 2, lv, 12) for i in range(5)]
    A, B = [(-88, 6), (-70, 6), (-70, -6), (-88, -6)], [(-94, 4.4), (-80, 4.4), (-80, -4.4), (-94, -4.4)]; loft(A, top, B, top + 15, navy); cap(B, top + 15, DARK); [bx(-92 + i * 4, -90 + i * 4, top + 14, top + 17, -1, 1, DARK) for i in range(3)]
    if lv: C0, C1 = [tuple(np.array(a) * (1 - u) + np.array(b) * u for a, b in zip(A, B)) for u in (.45, .6)]; loft(grow(C0, .1), top + 6.75, grow(C1, .1), top + 9, o)
    rod((66, top - 3, 0), (66, top + 13, 0), .4, w, 6); ball(66, top + 10, 0, 1.6, w, 10, 6); cb(66, top + 13, 0, .7, .7, .7, RED); cb(L / 2 - 8, 9.4, 0, .4, 5, .4, w)


@model
def freighter(lv, R):
    """A container ship under the cranes."""
    L, W, wl = 210, 30, -3.4; n = {2: 10, 1: 6, 0: 4}[lv]; b0, b1 = hull(L, W, 4, -12, .88, n, .78), hull(L, W, 0, 4, 1, n, .8); hue, red = M('paint', 0x24405a), M('paint', 0x8f342c); loft(b0, wl, b0, wl + 1.8, red, True); loft(b0, wl + 1.8, b1, 7.4, hue, True); cap(b1, 7.2, M('paint', 0x74503f)); loft([p for p in b1[::-1]], 7.2, [p for p in b1[::-1]], 7.4, hue)
    for i in range(10):
        x = -50 + i * 13.4
        if lv: bx(x - 6.9, x - 6.6, 7.2, 17, -13.4, 13.4, M('metal', 0x8a8f92))
        for j in range(10 if lv else 1):
            if lv == 0: h = 3 + (i * 7 % 3); [bx(x - 6.1, x + 6.1, 7.4 + k * 2.6, 10 + k * 2.6, -12.6, 12.6, paint_(R), 'd') for k in range(h)]; continue
            h = 3 + int(R.random() * 2.6) - (i > 7)
            for k in range(h): 
                m = paint_(R)
                if k == h - 1 or j in (0, 9) or R.random() < .5: box_(x, 7.4 + k * 2.6, -11.4 + j * 2.53, 12.19, m, 1 if lv == 2 and (j in (0, 9) or k == h - 1) else 0)
    r = rect(13, 25, -80, 0); around(r, lambda Q, k: relief(Q, 7.2, 7, 3.0, 3.2, lv, W_, DARK, sill=1.1, head=.8, pier=2.0, deep=.1)); b = rect(12, 33, -79, 0); loft(b, 28.2, b, 29.4, W_); loft(b, 29.4, b, 31, ROOM, False, (14, 1)); loft(b, 31, b, 31.8, W_); cap(b, 31.8, GREY); cap(b, 28.2, W_, False)
    f = rect(7, 9, -94, 0); loft(f, 7.2, f, 24, M('paint', 0xc9893a)); loft(grow(f, .05), 20, grow(f, .05), 22, DARK); cap(f, 24, DARK); lattice(-79, 31.8, 0, 8, 1.0, STEEL, min(lv, 1)); cb(-79, 40, 0, .7, .7, .7, RED); [bx(-60, 80, 6.0, 6.15, s * 15.2 - .05, s * 15.2 + .05, WARM) for s in (-1, 1)] if lv else None
    if lv: rail([(80, 9.5), (97, 0), (80, -9.5)], 7.4, W_, 1, 1.1, None, False, 2); [cb(88, 7.2, z, 1.6, 1.3, 1.2, STEEL) for z in (-3, 3)]; [bar((L / 2 - 14, 7, s * 3), (L / 2 + 6, .2, s * 22), .12, .12, BARK_) for s in (-1, 1)]


@model
def tanks(lv, R):
    """Fuel tanks behind a low wall: spiral stairs, pipes, railings."""
    C = M('concrete', 0xaaa49a); cap(rect(58, 40), .08, C)
    for x0, x1, z0, z1 in ((-29, 29, 19.7, 20.3), (-29, 29, -20.3, -19.7), (28.7, 29.3, -20, 20), (-29.3, -28.7, -20, 20)): bx(x0, x1, 0, 1.6, z0, z1, C, 'd')
    for x, z, r, h, c in ((-15, 0, 11.5, 13, 0xeae7e0), (10, -7.5, 8.6, 11, 0xdfd6c6), (13, 11, 6.4, 9, 0xd2dbd8)):
        n = {2: 28, 1: 16, 0: 9}[lv]; m = M('paint', c); lathe_(x, z, [(r, .1), (r, h)], m, n); lathe_(x, z, [(r + .25, h), (r + .25, h + .15), (r * .5, h + 1.3), (0, h + 1.8)], m, n, False if lv == 0 else True)
        if lv:
            [lathe_(x, z, [(r + .05, h * u), (r + .05, h * u + .1)], STEEL, n) for u in (.33, .66)]; rail([(x + math.cos(a) * r, z + math.sin(a) * r) for a in np.linspace(0, TAU, 13)[:-1]], h + .15, STEEL, 1, 1.0, None, True, 9)
            k = 26 if lv == 2 else 9; [bx_at(x, z, r + .55, u * 2.3 + .4, u * h, 1.0, .4 if lv == 2 else 1.1) for u in np.linspace(0, 1, k)]; bar3 = [P_(u * 2.3 + .4, r + 1.0, u * h + 1.0, x, z) for u in np.linspace(0, 1, 9)]; [bar(a, b, .05, .05, STEEL) for a, b in zip(bar3, bar3[1:])]
    p = M('paint', 0xc9a13c)
    if lv: [rod(a, b, .28, p, 8) for a, b in (((-3.5, .9, 0), (2, .9, 0)), ((2, .9, -7), (2, .9, 11)), ((2, .9, 11), (7, .9, 11)), ((2, .9, 4), (2, .9, 20)))]; [cb(2, .1, z, .5, .6, .5, C) for z in (-5, 0, 5, 9, 15)]; [cb(2, 1.2, z, .5, .5, .5, RED_) for z in (2, 9)]
RED_ = M('paint', 0xa8342c)
def bx_at(x, z, r, a, y, w, d):
    with at(x + math.cos(a) * r, y, z + math.sin(a) * r, -a): cb(0, 0, 0, w, .08, d, STEEL)


@model
def terminal(lv, R):
    """The cruise terminal: a white wave of a roof on leaning columns over glass."""
    cap(rect(94, 42), .1, PAVE); r = rect(82, 22, 0, -4); around(r, lambda L, k: curtain(L, 0, 2, 5, 2.5, lv, tinted('ice'), SILVER, .6, .16)); S = {2: 32, 1: 18, 0: 9}[lv]; y = lambda x: 12.4 + 2.4 * math.sin(x * .142); X = np.linspace(-45, 45, S + 1); t = .5
    nn = lambda x, u: (-2.4 * .142 * math.cos(x * .142) * u, u, .08 * u)
    for a, b in zip(X, X[1:]): q((a, y(a), 12), (b, y(b), 12), (b, y(b) + 2, -18), (a, y(a) + 2, -18), W_, n=np.array([nn(a, 1), nn(b, 1), nn(b, 1), nn(a, 1)])); q((b, y(b) - t, 12), (a, y(a) - t, 12), (a, y(a) + 2 - t, -18), (b, y(b) + 2 - t, -18), M('wood', 0xb08a5c), n=np.array([nn(b, -1), nn(a, -1), nn(a, -1), nn(b, -1)])); bar((a, y(a) - t / 2, 12), (b, y(b) - t / 2, 12), .2, t, W_); bar((a, y(a) + 2 - t / 2, -18), (b, y(b) + 2 - t / 2, -18), .2, t, W_)
    [bx(s * 45 - .1, s * 45 + .1, y(s * 45) - t, y(s * 45) + 2, -18, 12, W_) for s in (-1, 1)] if lv else None; bx(-41, 41, 9.3, 9.75, -15, 7, W_)
    for k in range(-4, 5): bar((k * 10, .1, 9), (k * 10 + 2.4, y(k * 10 + 2.4) - .4, 10.2), .45, .45, W_); (bar((k * 10, .1, 9), (k * 10 - 2.4, y(k * 10 - 2.4) - .4, 10.2), .45, .45, W_), palm(k * 10 + 5, .1, 16.5, 7, lv, R, 3)) if lv else None
    if lv: [bx(x - 6, x + 6, 3.3, 3.5, 7, 11, W_) for x in (-24, 0, 24)]; [bx(x - 5.8, x + 5.8, 3.22, 3.3, 7.4, 7.6, WARM) for x in (-24, 0, 24)]; [car_(x, .1, 19, R, min(lv, 1), PI / 2) for x in (-36, -29, -12, -5, 14, 21, 34)]


@model
def dock(lv, R):
    """A dock shed: ribbed walls, a pitched steel roof, five loading doors with bumpers and lamps."""
    w, d, h = 60, 30, 10; m = M('metal', 0xc9cfd1); r = rect(w, d); loft(r, 0, r, h, m); S = M('metal', 0x8fa3ad); base = M('concrete', 0xa49e94)
    q((-w / 2 - .6, h, d / 2 + .8), (w / 2 + .6, h, d / 2 + .8), (w / 2 + .6, h + 4, 0), (-w / 2 - .6, h + 4, 0), S); q((w / 2 + .6, h, -d / 2 - .8), (-w / 2 - .6, h, -d / 2 - .8), (-w / 2 - .6, h + 4, 0), (w / 2 + .6, h + 4, 0), S); [poly(((s * w / 2, h, s * d / 2), (s * w / 2, h, -s * d / 2), (s * w / 2, h + 3.8, 0)), m) for s in (-1, 1)]
    for A, B in walls(r):
        with wall(A, B) as L:
            sheet(0, 0, L, 1.1, .05, base)
            if lv == 2: [bx(x - .04, x + .04, 1.1, h, 0, .07, m, 'bdu') for x in np.arange(.5, L, .75)]
            elif lv: [bx(x - .06, x + .06, 1.1, h, 0, .07, m, 'bdu') for x in np.arange(1, L, 3)]
    with wall((-w / 2, d / 2), (w / 2, d / 2)) as L:
        for k in range(5):
            with at(7.2 + k * 11.4, 0, .08): roller(0, 6.4, 5.8, 0, M('metal', (0x3f6f9a, 0xa8483a)[k % 2]), lv)
        if lv: [cb(x, 8.2, .5, 1.3, .3, .7, M('lamp', 0xffe6c0)) for x in np.arange(7.2, L, 11.4)]; bx(1.5, L - 1.5, 6.9, 7.1, 0, 2.4, m, 'b')
    if lv: [lathe_(x, 0, [(.7, h + 3.9), (.7, h + 4.5), (1.0, h + 4.6), (.9, h + 5.1), (0, h + 5.4)], STEEL, 10) for x in (-22, -11, 0, 11, 22)]; [bx(-28 + i * 14, -20 + i * 14, h + 1.4, h + 1.45, 4, 9, PALE) for i in range(0)]


@model
def mast(lv, R):
    """High mast: thirty metres of pole with a crown of lamps."""
    rod((0, 0, 0), (0, 30, 0), .34, STEEL, {2: 10, 1: 6, 0: 4}[lv], .16); lathe_(0, 0, [(1.7, 29.2), (1.7, 29.5), (.3, 30.3)], STEEL, 12 if lv else 6); slab(circle_(.8, 8), 0, .5, GREY); [cb(1.8 * math.cos(k * TAU / 8), 28.95, 1.8 * math.sin(k * TAU / 8), .75, .3, .75, M('lamp', 0xffe6c0)) for k in range(8 if lv else 4)]


MODELS = {'arena': arena, 'beacon': beacon, 'market': market, 'wheel': wheel, 'rim': rim, 'cabin': cabin, 'halls': halls, 'museum': museum, 'shell': shell, 'fountain': fountain, 'docks': docks, 'track': track, 'column': column, 'station': station, 'car': car, 'ballpark': ballpark,
          'stack0': stacks(3), 'stack1': stacks(8), 'crane': crane, 'straddle': straddle, 'liner': liner, 'freighter': freighter, 'tanks': tanks, 'terminal': terminal, 'dock': dock, 'mast': mast}
