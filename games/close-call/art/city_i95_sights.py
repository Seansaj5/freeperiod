"""The sights of Hollywood: the Six String, a hotel shaped like two electric guitars standing back to back, and the casino at its foot.
The guitars stand on their lower bouts, necks up, one looking along +z and one along -z; 104 m wide, 141 m high."""
from city_i95_kit import *

GOLD, FH = 0xc9a24a, 3.6
HALF = [(0, 0), (36, 0), (45, 8), (50, 18), (52, 30), (50.5, 44), (45, 58), (38.5, 70), (36.5, 80), (38, 90), (41.5, 101), (43, 112), (41.5, 122), (37, 131), (31, 136.5), (26, 137), (21.5, 133.5), (17.5, 126), (14, 121), (10, 120), (9, 123), (9, 141), (0, 141)]


def outline():
    """The guitar from the front, anticlockwise from the middle of its foot."""
    P = HALF
    if lv(): keep = 13; P = [HALF[0]] + [tuple(p) for p in spline(HALF[1:19], 3 if lv() == 2 else 2)] + HALF[19:]
    return P + [(-x, y) for x, y in P[::-1] if x > 0]


def cuts(P, y):
    """Where the outline crosses a height, left to right."""
    X = []
    for (a, b), (c, d) in zip(P, P[1:] + P[:1]):
        if (b > y) != (d > y): X.append(a + (c - a) * (y - b) / (d - b))
    return sorted(X)


def swell(x): return 17 + 3.2 * max(0.0, 1 - (x / 54) ** 2)


def spans(P, a, b):
    """The pieces of a floor between two heights: (left, right) below and above; sheer where the shape splits."""
    L, H = [[(X[i], X[i + 1]) for i in range(0, len(X) - 1, 2)] for X in (cuts(P, a + .02), cuts(P, b - .02))]
    if len(L) == len(H): return list(zip(L, H))
    if len(L) < len(H): return [(h, h) for h in H]
    return [(l, next((h for h in H if h[0] < l[1] and h[1] > l[0]), ((l[0] + l[1]) / 2 - .5, (l[0] + l[1]) / 2 + .5))) for l in L]


def one_guitar():
    P = outline(); k = {2: 1, 1: 1, 0: 3}[lv()]; step = {2: 7.2, 1: 14.4, 0: 40}[lv()]; n = 38
    for f in range(0, n, k):
        a, b = 3 + f * FH, min(140.9, 3 + (f + k) * FH)
        for (l0, r0), (l1, r1) in spans(P, a, b):
            m = max(1, round((r0 - l0) / step))
            for i in range(m):
                q = lambda t, y, o=0: ((l0 + (r0 - l0) * t if y == a else l1 + (r1 - l1) * t), y, swell(l0 + (r0 - l0) * t) + o); s, e = i / m, (i + 1) / m; A, B, C, D = q(s, a), q(e, a), q(e, b), q(s, b)
                lit = hashy(f, i, round(l0)) < .42; qd(A, B, C, D, 'room' if lit else 'glass', 0x142430 if lit else 0x35586a, uv=[(A[0] / FH + 40, f), (B[0] / FH + 40, f), (C[0] / FH + 40, f + k), (D[0] / FH + 40, f + k)], seed=.37)
                if lv(): qd((A[0], a, A[2] + .35), (B[0], a, B[2] + .35), (B[0], a + .7, B[2] + .35), (A[0], a + .7, A[2] + .35), 'metal', 0xe2cf9c); lv() == 2 and qd((A[0], a + .7, A[2] + .35), (B[0], a + .7, B[2] + .35), (B[0], a + .7, B[2]), (A[0], a + .7, A[2]), 'metal', 0xe2cf9c)
    run = 0
    for (a, b), (c, d) in zip(P, P[1:] + P[:1]):  # the sides, the gold binding and its line of light
        L = math.hypot(c - a, d - b); z0, z1 = swell(a), swell(c); run += L
        if b < .01 and d < .01: continue
        qd((a, b, z0 - 1.6), (a, b, 2.4), (c, d, 2.4), (c, d, z1 - 1.6), 'room', 0x142430, uv=[(4, (run - L) / FH), (0, (run - L) / FH), (0, run / FH), (4, run / FH)], seed=.6)
        qd((a, b, z0 + 1.0), (a, b, z0 - 1.6), (c, d, z1 - 1.6), (c, d, z1 + 1.0), 'metal', GOLD)
        u = lambda x, y: (x * .972, y + (68 - y) * .02); (e, g), (h, j) = u(a, b), u(c, d); qd((a, b, z0 + 1.0), (c, d, z1 + 1.0), (h, j, z1 + .9), (e, g, z0 + .9), 'neon' if lv() == 0 else 'metal', 0xffd98a if lv() == 0 else GOLD)
    if lv(): pipe([(x * .985, max(.4, y), swell(x) + 1.15) for x, y in P], .32, 'neon', 0xffd98a, 4, closed=True)
    z = swell(0) + 1.0
    for i in range(6): x = (i - 2.5) * 2.3; bx(x - .16, x + .16, 33, 140, z, z + .3, 'neon', 0xfff0cc, 'kb')
    for y, w, h in ((33, 15, 2.2), (54, 13, 3.2), (74, 13, 3.2)):  # the bridge and two pickups
        bx(-w, w, y - h, y + h, z - 1.6, z + .8, 'metal', 0x2a2420 if h > 3 else GOLD, 'k')
        if lv(): [cb((i - 2.5) * 2.3, y - .5, z + .85, 1.0, 1.0, .3, 'lamp', 0xffe2b0, 'k') for i in range(6)]
    if lv(): [bx(-9, 9, y, y + .4, z - 1.2, z + .1, 'metal', GOLD, 'k') for y in np.arange(92, 140, 8)]


@model('guitar', reach=9)
def guitar():
    """Both guitars and the dark spine between them."""
    one_guitar()
    with at(0, 0, 0, PI): one_guitar()
    P = [(x * .95, 1 + y * .975) for x, y in outline()]
    for (a, b), (c, d) in zip(P, P[1:] + P[:1]): qd((a, b, 2.4), (a, b, -2.4), (c, d, -2.4), (c, d, 2.4), 'glass', 0x10181c)
    bx(-7, 7, 141, 143, -15, 15, 'metal', 0x2a2420, 'b')
    for i in range(6): x = (i - 2.5) * 2.3; cyl(x, 0, 143, 144.2, .8, 10 if lv() == 2 else 5, 'lamp', 0xffffff)


@model('guitar_show', reach=1)
def guitar_show():
    """A skin of light over both faces, floor by floor; the game runs its colours over it. uv: 0..1 across and up."""
    P = outline(); k = 1 if lv() else 2; step = 7.2 if lv() == 2 else 15 if lv() else 40
    for turn_ in (0, PI):
        with at(0, 0, 0, turn_):
            for f in range(3, 38, k):
                y, y1 = 3 + f * FH, min(140.9, 3 + (f + k) * FH)
                for (l, r), (l1, r1) in spans(P, y, y1):
                    m = max(1, round((r - l) / step)); q = lambda t, top: (l1 + (r1 - l1) * t, y1, swell(l + (r - l) * t) + .45) if top else (l + (r - l) * t, y, swell(l + (r - l) * t) + .45)
                    for i in range(m): A, B, C, D = q(i / m, 0), q((i + 1) / m, 0), q((i + 1) / m, 1), q(i / m, 1); qd(A, B, C, D, 'sign', 0xffffff, uv=[(x / 104 + .5, h / 141) for x, h, _ in (A, B, C, D)])


@model('guitar_statue', reach=1.6)
def guitar_statue():
    """One of the painted guitars along the resort's drive, 7.4 m tall on a round foot. The body takes the copy's colour."""
    s = 1 / 24; O = [(x * s, y * s) for x, y in HALF[1:20]]; O = O + [(-x, y) for x, y in O[::-1]]
    with at(0, .7, 0): poly(O, -.3, .3, 'paint', 0xffffff, back=True, tint=1); poly([(x * .72, .55 + y * .5) for x, y in O], .3, .34, 'paint', 0xf8f0e0, tint=0) if lv() else None
    bx(-.24, .24, 3.4, 7.2, .1, .46, 'wood', 0x5a3420, 'b'); poly([(-.24, 7.2), (.24, 7.2), (.5, 8.4), (-.36, 8.2)], .1, .4, 'paint', 0xffffff, back=True, tint=1); cyl(0, 0, 0, .7, 1.9, 16 if lv() == 2 else 8, 'concrete', 0xf4efe4)
    if lv():
        [bx(-.6, .6, y, y + .34, .34, .46, 'metal', 0x2a2420, 'b') for y in (2.6, 3.5)]; bx(-.5, .5, 1.5, 1.7, .34, .5, 'metal', GOLD, 'b'); [bx(x - .012, x + .012, 1.6, 7.3, .5, .52, 'neon', 0xfff0cc, 'k') for x in np.linspace(-.17, .17, 6 if lv() == 2 else 3)]
        if lv() == 2: [rod((x, y, .25), (x + (.2 if x > 0 else -.2), y, .25), .05, 'metal', 0xe8e8e8, 5) for x, h in ((-.38, 0), (.46, 0)) for y in (7.5, 7.8, 8.1)]
        turn([(1.92, .5), (1.98, .6), (1.92, .7)], 16 if lv() == 2 else 8, 'neon', 0xffc04a, cap='')


@model('casino', reach=5)
def casino():
    """The hall the guitars stand on, 150 by 76 m and 13 m high, the same to both sides: glass, gold fins, a wave of a canopy.
    Names: 30 by 5 at y 14.6, z 40.6 (both ways)."""
    W, D, H = 75, 38, 13
    for s in (0, PI):
        with at(0, 0, 0, s):
            qd((-W, 0, D), (W, 0, D), (W, 9.4, D), (-W, 9.4, D), 'room', 0x142430, uv=(0, 0, 40, 2), seed=.2); bx(-W, W, 9.4, H, D - .2, D + .8, 'stone', 0xe9dfc8, 'k'); bx(-W, W, 9.1, 9.4, D, D + 1.1, 'neon', 0xff5ab0, 'k')
            n = {2: 50, 1: 25, 0: 10}[lv()]
            for i in range(n + 1): x = -W + 2 * W * i / n; bx(x - .22, x + .22, 0, 9.4, D, D + .9, 'metal', GOLD, 'kbt')
            m = {2: 28, 1: 14, 0: 6}[lv()]; X = np.linspace(-34, 34, m + 1); top = lambda x: 7.2 + 1.7 * math.cos(x / 34 * PI * 1.5); R = lambda x: D + 6 + 13 * math.cos(x / 34 * PI / 2)
            for a, b in zip(X, X[1:]):
                qd((a, top(a), R(a)), (b, top(b), R(b)), (b, top(b), D), (a, top(a), D), 'metal', 0xf4f1ea); qd((b, top(b) - .5, R(b)), (a, top(a) - .5, R(a)), (a, top(a) - .5, D), (b, top(b) - .5, D), 'lamp', 0xffe2b0); qd((a, top(a) - .5, R(a)), (b, top(b) - .5, R(b)), (b, top(b), R(b)), (a, top(a), R(a)), 'neon', 0xffc04a)
            for x in (-24, -9, 9, 24): cyl(x, R(x) - 2.5, 0, top(x) - .4, .55, 12 if lv() == 2 else 6 if lv() else 4, 'metal', GOLD, cap='')
            bx(-16, 16, 14, 20.2, D - .6, D + 2.4, 'metal', 0x2a2420, '')
            if lv(): [bx(-16.3, 16.3, y, y + .3, D - .7, D + 2.6, 'neon', 0xff5ab0, 'k') for y in (13.7, 20.2)]
    for s in (-1, 1): P = [(s * W, 0, D), (s * W, 0, -D), (s * W, H, -D), (s * W, H, D)]; qd(*(P if s > 0 else [P[1], P[0], P[3], P[2]]), 'stone', 0xe9dfc8)
    for s in (1, -1): # the two ends: glass between gold fins as well, with a mural-high panel of light in the middle
        with at(0, 0, 0, s * PI / 2):
            qd((-D, 0, W + .06), (D, 0, W + .06), (D, 9.4, W + .06), (-D, 9.4, W + .06), 'room', 0x142430, uv=(0, 0, 20, 2), seed=.6); bx(-D - .8, D + .8, 9.4, H, W - .2, W + .8, 'stone', 0xe9dfc8, 'k'); bx(-D, D, 9.1, 9.4, W + .06, W + 1.1, 'neon', 0xff5ab0, 'k')
            n = {2: 25, 1: 13, 0: 6}[lv()]
            for i in range(n + 1): x = -D + 2 * D * i / n; bx(x - .22, x + .22, 0, 9.4, W + .06, W + .9, 'metal', GOLD, 'kbt')
            for x in (-22, 22): bx(x - 5, x + 5, 0, 11.4, W + .06, W + 1.6, 'stone', 0xd8b98a, 'k'); bx(x - 4.4, x + 4.4, .8, 10.8, W + 1.6, W + 1.7, 'metal', 0x2f8f8a, 'k')
    qd((-W, H, D), (W, H, D), (W, H, -D), (-W, H, -D), 'concrete', 0xcfc6b2)
    if lv(): [ac(x, H, z, 4, 2.2, 3) for x in (-66, -58, 58, 66) for z in (-22, 0, 22)]
