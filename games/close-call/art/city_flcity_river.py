"""The New River: yachts, water taxis and a paddle wheeler, two bridges, the lamps and docks of the Riverwalk, and the houses beside it.
Boats float at y = 0 with the bow along +z, bridges run along z with the water at y = 0, houses stand on y = 0 and look along +z."""
from city_west_kit import *

NAVY, TEAL, CORAL, CREAM, GLASS_ = 0x1f3354, 0x2f9a9c, 0xe8735a, 0xf3e6cb, 0x26323c
n_ = lambda a, b, c: {2: a, 1: b, 0: c}[lv()]
rows, row = row, lambda n, a, b, panes=None, **o: [dict(v, n=panes) if panes else v for v in rows(n, a, b, **o)]


# ---------------------------------------------------------------- boats

def hull(L, B, H, col, rake=.12, stripe=None, boot=0x8a2f2a, sheer=.35, full=.45, deck=0xb98d5c, y1=0, tint=0):
    """A hull with its waterline at y = 0. Gives half the beam and the height of the deck at u (0 stern, 1 bow)."""
    N = n_(14, 7, 4); half = lambda u: B / 2 * (1 - max(0, (u - full) / (1 - full)) ** 2.3) * (.90 + .10 * min(1, u / .2)); top = lambda u: H * (1 + sheer * u * u)
    U = np.linspace(0, 1, N + 1); Z = lambda u, k: -L / 2 + L * u * (1 - rake) + L * rake * k * u ** 4
    P = [(0, 1.0, 1.0), (.10, .97, .72), (.16, .95, .62), (.62, .86, .10), (.80, .8, 0.0), (1, .5, -.35)] if lv() else [(0, 1.0, 1.0), (.8, .8, 0), (1, .5, -.35)]
    cols = [col, stripe if stripe is not None else col, col, boot, boot] if lv() else [col, boot]
    for s in (-1, 1):
        for j, ((_, w0, h0), (_, w1, h1)) in enumerate(zip(P, P[1:])):
            V = []; F = []
            for u in U:
                b, t = half(u), top(u); V += [(s * max(.03, b * w0), h0 * t if h0 > 0 else h0, Z(u, max(0, h0))), (s * max(.03, b * w1), h1 * t if h1 > 0 else h1, Z(u, max(0, h1)))]
            for i in range(N): f = (2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2); F.append(f if s < 0 else f[::-1])
            face('paint', cols[j], V, F, smooth=60, tint=tint if cols[j] == col else 0)
    b = half(0); t = top(0); qd((-b, -.35, -L / 2), (-b, t, -L / 2), (b, t, -L / 2), (b, -.35, -L / 2), 'paint', col, tint=tint)
    V = [(s * max(.03, half(u)), top(u) - .02, Z(u, 1)) for u in U for s in (-1, 1)]; face('deck' if lv() else 'wood', deck, V, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(N)])
    if lv() == 2: [pipe([(s * max(.03, half(u)), top(u) + .02, Z(u, 1)) for u in U], .05, 'metal', 0xc8ccd0, 4) for s in (-1, 1)]
    return half, top, lambda u: Z(u, 1)


def tier(z0, z1, w0, w1, y, h, rf, rb, col=WHITE, win=(.32, .82), over=.25, glass='room', bays=None, roof=True):
    """One storey of a superstructure: narrower in front, windscreen raked by rf, a band of glass all round."""
    O = lambda t, o=0: [(-w0 - o, z0 + rb * t - o), (-w1 - o * .8, z1 - rf * t - .9 * w1 * .4), (-w1 * .55, z1 - rf * t + o), (w1 * .55, z1 - rf * t + o), (w1 + o * .8, z1 - rf * t - .9 * w1 * .4), (w0 + o, z0 + rb * t - o)]
    for a, b, k, c in ((0, win[0], 'paint', col), (win[0], win[1], glass, 0x10181c), (win[1], 1, 'paint', col)):
        A, B_ = O(a), O(b); V, F, U = [], [], []; run = 0
        for i in range(6):
            p, q, r, s = A[i], A[(i + 1) % 6], B_[(i + 1) % 6], B_[i]; m = len(V); V += [(p[0], y + a * h, p[1]), (q[0], y + a * h, q[1]), (r[0], y + b * h, r[1]), (s[0], y + b * h, s[1])]; F.append((m + 3, m + 2, m + 1, m)); d = math.hypot(q[0] - p[0], q[1] - p[1]) / 2.2; U += [(run, 0), (run + d, 0), (run + d, 1), (run, 1)]; run += max(1, round(d))
        face(k, c, V, F, U if k == 'room' else None, ao=.25)
    if roof:
        R = O(1, over); V = [(x, y + h + e, z) for e in (0, .16) for x, z in R]; face('paint', col, V, [tuple(range(6, 12))[::-1], tuple(range(6))] + [((i + 1) % 6, i, 6 + i, 6 + (i + 1) % 6) for i in range(6)], ao=.3)
    if lv() == 2:
        for i in range(1, 5): p, q = O(win[0])[i], O(win[1])[i]; rod((p[0], y + win[0] * h, p[1]), (q[0], y + win[1] * h, q[1]), .05, 'paint', col, 4)


def bow_rail(half, top, Z, u0=.35, u1=1.0, h=.85):
    if lv() == 0: return
    U = np.linspace(u0, u1, n_(9, 4, 2)); P = [(-half(u) * .96, top(u), Z(u) - .15) for u in U] + [(half(u) * .96, top(u), Z(u) - .15) for u in U[::-1]]
    for e in (h, h * .5) if lv() == 2 else (h,): pipe([(x, y + e, z) for x, y, z in P], .025, 'chrome', 0xd8dcdf, 4)
    [rod(p, (p[0], p[1] + h, p[2]), .018, 'chrome', 0xd8dcdf, 3) for p in P[:: 1 if lv() == 2 else 2]]


def fenders(half, top, L, n=4, col=0x1c2a44):
    if lv() == 2: [cyl(s * (half(u) + .16), -L / 2 + L * u * .9, .35, 1.15, .15, 7, 'rubber', col) for u in np.linspace(.12, .7, n) for s in (-1, 1)]


@model('yacht', reach=.8)
def yacht():
    """Thirty-four metres of white motor yacht."""
    h, t, Z = hull(34, 7.4, 2.7, WHITE, stripe=NAVY, tint=.0); tier(-10.5, 8.5, 3.0, 1.9, 2.75, 2.35, 2.6, .3); tier(-8.0, 3.6, 2.7, 1.8, 5.2, 2.2, 2.0, .6); tier(-4.6, .4, 2.2, 1.6, 7.5, 1.0, .5, 1.0, win=(.35, .6), roof=False)
    bx(-2.5, 2.5, 9.9, 10.05, -6.2, -.2, 'paint', WHITE); [rod((s * 2.2, 7.6, -5.4), (s * 2.0, 9.95, -4.6), .13, 'paint', WHITE, 5) for s in (-1, 1)]; [rod((s * 2.0, 8.4, -.6), (s * 1.9, 9.95, -1.2), .08, 'paint', WHITE, 4) for s in (-1, 1)]
    rod((0, 10, -3.4), (0, 13.2, -4.2), .09, 'metal', 0xe0e3e5, 5, .03); ball(-1.1, 10.55, -3.6, .55, 'paint', WHITE, n_(9, 6, 4), n_(6, 4, 3)); ball(1.1, 10.4, -3.6, .4, 'paint', WHITE, n_(9, 6, 4), n_(6, 4, 3)); cb(0, 13.2, -4.2, .22, .22, .22, 'neon', 0xff3a2a)
    if lv():
        for y, a, b, w in ((2.2, -16, -10.8, 2.9), (5.25, -13.6, -8.2, 2.7)): bx(-w, w, y - .0, y + .08, a, b, 'deck', 0xb98d5c); [rod((s * w, y, a + .2), (s * w, y + 3 if y < 3 else y + 1, a + .2), .07, 'paint', WHITE, 4) for s in (-1, 1)]
        bow_rail(h, t, Z); railing((-2.7, 5.3, -13.5), (2.7, 5.3, -13.5), .95, 0xd8dcdf, .5, 'chrome'); [railing((s * 2.7, 5.3, -13.5), (s * 2.7, 5.3, -8.2), .95, 0xd8dcdf, .5, 'chrome') for s in (-1, 1)]
        bx(-3, 3, .35, .5, -18.2, -16.8, 'deck', 0xb98d5c); [bx(s * 1.7 - 1.0, s * 1.7 + 1.0, 2.3, 2.75, -15.2, -14.2, 'fabric', 0xeae4d6) for s in (-1, 1)]; bx(-3.2, 3.2, 7.42, 7.5, -8, 2.2, 'paint', WHITE); [cb(x, 5.12, z, .3, .05, .3, 'lamp', 0xffe2b4, 't') for x in (-2, 0, 2) for z in (-14, -12)]
        with at(0, 7.6, -6.8, PI / 2, s=.36): hull(11, 4.4, 1.6, 0x39414a, deck=0xd8d2c4)
        bx(-3.46, 3.46, 2.25, 2.33, -9, 6, 'lamp', 0xbfe4ff, 'tb')
    fenders(h, t, 34, 5)


@model('sportfish', reach=.7)
def sportfish():
    """A sport fisherman: high flared bow, a tower, outriggers folded up."""
    h, t, Z = hull(19, 5.6, 1.7, WHITE, .16, None, 0x2a5f9a, .95, .4, tint=.7); tier(-2.6, 5.2, 2.1, 1.3, 1.9, 1.9, 2.4, .1, win=(.4, .88)); tier(-2.2, 2.0, 1.9, 1.3, 3.9, 1.0, .6, 0, win=(.9, .95), glass='paint', roof=False)
    [rod((s * 1.7, 4.0, z), (s * 1.5, 6.6, z + e), .06, 'chrome', 0xdfe3e6, 5) for s in (-1, 1) for z, e in ((-2, .5), (1.4, -.5))]; bx(-1.75, 1.75, 6.6, 6.75, -2.2, 1.6, 'paint', WHITE)
    if lv():
        [rod((s * .9, 6.7, z), (s * .55, 9.6, z * .4), .045, 'chrome', 0xdfe3e6, 4) for s in (-1, 1) for z in (-1.4, .8)]; bx(-.8, .8, 9.6, 9.7, -.7, .6, 'paint', WHITE); bx(-.75, .75, 10.9, 11.0, -.8, .6, 'fabric', 0x2a5f9a); [rod((s * .7, 9.7, 0), (s * .7, 10.9, 0), .03, 'chrome', 0xdfe3e6, 3) for s in (-1, 1)]
        [rod((s * 2.2, 2.6, .5), (s * 3.4, 12.5, -3.4), .035, 'chrome', 0xe8ebec, 3, .012) for s in (-1, 1)]; bow_rail(h, t, Z, .5); cb(0, 1.75, -6.4, .5, .6, .5, 'chrome', 0xdfe3e6); cb(0, 2.3, -6.4, .7, .1, .7, 'fabric', WHITE); [rod((x, 1.9, -8.6), (x * 1.3, 4.6, -9.6), .02, 'metal', 0x2a2d33, 3) for x in (-1.2, -.4, .4, 1.2)]
    fenders(h, t, 19, 3)


@model('sloop', reach=.6)
def sloop():
    """A sailing yacht with its sails rolled away."""
    h, t, Z = hull(14.5, 4.2, 1.25, WHITE, .14, NAVY, 0x2a5f4a, .25, .42, tint=1); tier(-2.6, 3.4, 1.3, .7, 1.2, .62, .5, .1, win=(.35, .75), glass='glass', over=.05); rod((0, 1.4, 1.2), (0, 20.5, 1.0), .11, 'metal', 0xdde0e2, 6, .06); rod((0, 2.9, 1.0), (0, 2.8, -4.6), .09, 'metal', 0xdde0e2, 5); rod((0, 3.12, .8), (0, 3.0, -4.4), .2, 'fabric', 0x2a5f9a, 6, .14)
    if lv():
        for y, w in ((8, 1.3), (14, 1.0)): rod((-w, y, 1.1), (w, y, 1.1), .035, 'metal', 0xdde0e2, 4)
        for s in (-1, 1): pipe([(s * 1.9, 1.4, .8), (s * 1.3, 8, 1.1), (s * 1.0, 14, 1.1), (0, 20, 1.0)], .014, 'metal', 0x9a9fa4, 3)
        rod((0, 2.0, 7.0), (0, 19.6, 1.1), .05, 'fabric', WHITE, 4); rod((0, 1.4, -7.1), (0, 20.4, 1.0), .014, 'metal', 0x9a9fa4, 3); bow_rail(h, t, Z, .1, 1, .6); bx(-1.5, 1.5, 3.2, 3.3, -5.8, -3.2, 'fabric', 0x2a5f9a); [rod((s * 1.4, 1.3, z), (s * 1.4, 3.2, z), .03, 'chrome', 0xdfe3e6, 3) for s in (-1, 1) for z in (-5.6, -3.4)]
    fenders(h, t, 14.5, 3)


@model('taxi', reach=.7)
def taxi():
    """The yellow water taxi, open at the sides."""
    YE = 0xf6c81f; h, t, Z = hull(14, 4.3, 1.25, YE, .08, 0x1f7f8c, 0x20242a, .2, .55, 0x7f8688); bx(-1.95, 1.95, 3.45, 3.62, -5.6, 3.6, 'paint', YE); bx(-1.97, 1.97, 3.1, 3.45, -5.6, 3.6, 'paint', 0x1f7f8c, 'tb'); tier(3.4, 5.4, 1.5, 1.1, 1.3, 2.1, .7, 0, YE, (.45, .9), .1, glass='glass')
    if lv():
        [rod((s * 1.85, 1.3, z), (s * 1.85, 3.15, z), .05, 'paint', WHITE, 5) for s in (-1, 1) for z in (-5.4, -3.2, -1, 1.2, 3.4)]; [bx(s * 1.0 - .6, s * 1.0 + .6, 1.25, 1.7, z, z + .45, 'paint', 0x2f8f9a) for s in (-1, 1) for z in (-5, -3.7, -2.4, -1.1, .2, 1.5)]
        [words('WATER TAXI', 1.0 if lv() == 2 else .9, 'paint', 0x20242a, s * 1.99, 3.28 if False else .78, -1.6, .02, s * PI / 2) for s in (-1, 1)]; [cb(x, 3.05, z, .25, .06, .25, 'lamp', 0xfff0c8, 't') for x in (-1, 1) for z in (-4.5, -2, .5, 2.6)]; [railing((s * 1.95, 1.25, -5.6), (s * 1.95, 1.25, 3.4), .8, 0xe8ebec, .6) for s in (-1, 1)]
    bx(-1.9, 1.9, 3.62, 3.7, -5.4, 3.4, 'lamp', 0xffe08a, 'tb')


@model('paddler', reach=1.0)
def paddler():
    """The dinner boat: two decks of white fretwork, twin funnels, a red wheel, bulbs along every edge."""
    L, B = 38, 9.6; h, t, Z = hull(L, B, 1.5, WHITE, .05, 0xb8322c, 0x6a2420, .1, .72, 0xa87a4c); D = ((1.5, -13.5, 13.0, 4.5), (4.6, -13.0, 11.0, 4.3), (7.7, -10.0, 6.0, 3.6)); W_ = 0xfaf6ee; bulb = lambda p, q: lv() and bx(min(p[0], q[0]) - .06, max(p[0], q[0]) + .06, p[1], p[1] + .12, min(p[2], q[2]) - .06, max(p[2], q[2]) + .06, 'lamp', 0xffdc94, 'b')
    for i, (y, a, b, w) in enumerate(D):
        bx(-w - .15, w + .15, y - .1, y + .1, a - .4, b + .4, 'paint', W_ if i else 0xa87a4c)
        if i == 2: tier(a, b, w * .7, w * .6, y + .1, 2.4, .3, 0, W_, (.35, .85), .5); break
        c = w - 1.5
        for s in (-1, 1): qd(*([(s * c, y + .1, a + 1.5), (s * c, y + .1, b - 1.5), (s * c, y + 3, b - 1.5), (s * c, y + 3, a + 1.5)][::-s]), 'room', 0x10181c, uv=(0, 0, 11, 1) if s < 0 else (0, 0, 11, 1)); [bx(s * c - .06, s * c + .06, y + .1, y + 3, z - .12, z + .12, 'paint', W_) for z in np.linspace(a + 1.5, b - 1.5, n_(12, 7, 3))]
        for z, s in ((a + 1.5, -1), (b - 1.5, 1)): qd(*([(-c, y + .1, z), (c, y + .1, z), (c, y + 3, z), (-c, y + 3, z)][::s]), 'room', 0x10181c, uv=(0, 0, 3, 1))
        Zs = np.linspace(a, b, n_(12, 7, 2))
        for s in (-1, 1):
            if lv():
                [rod((s * w, y + .1, z), (s * w, y + 3.0, z), .06, 'paint', W_, 5) for z in Zs]; railing((s * w, y + .1, a), (s * w, y + .1, b), 1.0, W_, .22, 'paint', thin=.02)
                for p, q in zip(Zs, Zs[1:]): e = (q - p) / 2; A = [(p + e - math.cos(v) * e, y + 2.35 + math.sin(v) * .6) for v in np.linspace(0, PI, n_(9, 5, 3))]; V = [(s * w, v, z) for z, v in A] + [(s * w, y + 3.02, z) for z, v in A]; m = len(A); f = [(j, j + 1, m + j + 1, m + j) for j in range(m - 1)]; face('paint', W_, V, f); face('paint', W_, V, [g[::-1] for g in f])
            else: bx(s * w - .05, s * w + .05, y + .1, y + 1.0, a, b, 'paint', W_)
            bulb((s * (w + .2), y + 3.05, a), (s * (w + .2), y + 3.05, b))
        [(railing((-w, y + .1, z), (w, y + .1, z), 1.0, W_, .22, 'paint', thin=.02), bulb((-w, y + 3.05, z), (w, y + 3.05, z))) for z in (a, b)] if lv() else None
    for s in (-1, 1):
        cyl(s * 2.2, 8.2, 7.8, 15.2, .42, n_(12, 7, 4), 'paint', 0x23262c); turn([(.44, 15.0), (.75, 15.8), (.62, 16.0)], n_(12, 7, 4), 'paint', 0xc23a2e, s * 2.2, 8.2); lv() and turn([(.45, 13.2), (.45, 13.8)], n_(12, 7, 4), 'paint', 0xe0b040, s * 2.2, 8.2, cap='')
    with at(0, 2.6, -17.2):  # the wheel
        R = 2.7; k = n_(12, 8, 6); [rod((0, 0, 0), (0, math.sin(a) * R, math.cos(a) * R), .07, 'paint', 0xc23a2e, 4) for a in np.arange(k) / k * TAU] if lv() else None
        for a in np.arange(k) / k * TAU: c, s = math.cos(a), math.sin(a); qd((-3.6, s * R, c * R), (3.6, s * R, c * R), (3.6, s * (R - .8), c * (R - .8)), (-3.6, s * (R - .8), c * (R - .8)), 'paint', 0xc23a2e, both=True)
        for x in (-3.7, 0, 3.7): pipe([(x, math.sin(a) * R, math.cos(a) * R) for a in np.arange(n_(24, 12, 8)) / n_(24, 12, 8) * TAU], .09, 'paint', 0xd8503e, 4, closed=True)
    [bx(s * 3.9 - .12, s * 3.9 + .12, 1.4, 3.0, -17.6, -13.6, 'paint', W_) for s in (-1, 1)]; rod((0, 10.2, -9), (0, 14, -9.6), .06, 'paint', W_, 5); lv() and qd((0, 12.6, -9.4), (0, 12.6, -11.6), (0, 13.8, -11.7), (0, 13.8, -9.6), 'fabric', 0xc23a2e, both=True, sway=.3)
    [words('NEW RIVER BELLE', 1.15, 'paint', 0xb8322c, s * 4.36, 4.9 if False else 4.16, 0, .05, s * PI / 2) for s in (-1, 1)] if lv() else None


@model('skiff', reach=.5)
def skiff():
    """A centre console with an outboard."""
    h, t, Z = hull(7.6, 2.5, .8, WHITE, .16, None, 0xe8e4da, .5, .35, 0xe6e2d6, tint=1); cb(0, .75, -.4, .8, 1.0, .8, 'paint', WHITE); bx(-1.0, 1.0, 2.75, 2.83, -1.5, .7, 'fabric', 0x2a5f9a); [rod((s * .8, .8, z), (s * .8, 2.76, z), .03, 'chrome', 0xdfe3e6, 4) for s in (-1, 1) for z in (-1.2, .4)] if lv() else None; cb(0, .55, -4.0, .5, 1.1, .7, 'paint', 0x23262c); lv() and cb(0, .8, -1.7, 1.2, .5, .5, 'fabric', 0xeae4d6)


# ---------------------------------------------------------------- the bank

@model('rw_lamp', reach=.5)
def rw_lamp():
    """Two globes on a dark green post."""
    G = 0x24423c; turn([(.22, 0), (.22, .25), (.13, .5), (.08, .9), (.065, 3.4), (.09, 3.5), (.05, 3.7)], n_(10, 6, 4), 'metal', G)
    for s in (-1, 1): lv() and pipe([(0, 3.35, 0), (s * .3, 3.3, 0), (s * .5, 3.45, 0), (s * .5, 3.62, 0)], .035, 'metal', G, n_(5, 3, 3)); ball(s * .5, 3.88, 0, .25, 'lamp', 0xffe2b0, n_(10, 6, 4), n_(7, 4, 3))
    if lv() == 2: qd((.07, 1.9, .02), (.55, 1.9, .02), (.55, 2.9, .02), (.07, 2.9, .02), 'fabric', 0x2f8f9a, both=True, tint=1, sway=.1); rod((.0, 2.95, .02), (.6, 2.95, .02), .015, 'metal', G, 4)


@model('rw_rail', reach=.5)
def rw_rail():
    """Six metres of the railing along the water, with a stone post at one end."""
    slab(-3.2, -2.78, 0, 1.18, -.21, .21, 'stone', 0xe0d3bb, .03); slab(-3.26, -2.72, 1.18, 1.28, -.27, .27, 'stone', 0xeee4d0, .02); railing((-2.8, 0, 0), (2.8, 0, 0), 1.05, 0x24423c, .13)
    if lv(): ball(-2.99, 1.45, 0, .16, 'lamp', 0xffe2b0, n_(8, 5, 4), n_(6, 4, 3))


@model('rw_dock', reach=.8)
def rw_dock():
    """Fourteen metres of floating dock along the wall: piles, cleats, a power post. y = 0 is the water; the wall is behind it at -z."""
    bx(-7, 7, .45, .8, -1.2, 1.2, 'deck', 0xa88862, ''); bx(-7.02, 7.02, .3, .46, -1.22, 1.22, 'wood', 0x5f4a38, 't')
    for x in (-6.6, 0, 6.6): cyl(x, 1.42, -1.5, 3.1, .17, n_(9, 6, 4), 'wood', 0x6f5840); turn([(.2, 3.1), (.02, 3.45)], n_(9, 6, 4), 'paint', WHITE, x, 1.42)
    if lv(): [cb(x, .8, .3, .22, .95, .22, 'paint', WHITE) for x in (-3.4, 3.4)]; [cb(x, 1.72, .3, .24, .12, .24, 'lamp', 0xbfe8ff) for x in (-3.4, 3.4)]; bx(-.9, .9, 1.0, 1.1, -1.15, -.7, 'wood', 0x8a6a48); [rod((x - .18, .87, .95), (x + .18, .87, .95), .03, 'metal', 0x9aa0a4, 4) for x in (-5, -1.7, 1.7, 5)]
    if lv() == 2:  # a ladder of steps up to the walk
        for i in range(7): bx(5.2, 6.4, .8 + i * .33, .86 + i * .33, -1.25 - .0, -1.0 + (6 - i) * .16, 'wood', 0x8a6a48)


@model('rw_pavilion', reach=1.2)
def rw_pavilion():
    """An eight-sided bandstand with a copper roof."""
    R, n = 4.6, 8; o = PI / 8; P = [(math.cos(o + i * TAU / n) * R, -math.sin(o + i * TAU / n) * R) for i in range(n)]; plan(P, 0, .5, 'stone', 0xd8cbb2); turn([(R + .9, 3.7), (R * .52, 5.2), (R * .48, 5.3)], 8, 'metal', 0x78ab98, a0=o, cap='b', smooth=20); turn([(R * .4, 5.3), (R * .4, 5.9)], 8, 'lamp', 0xffdc9c, a0=o, cap=''); turn([(R * .56, 5.9), (.05, 7.4)], 8, 'metal', 0x78ab98, a0=o, cap='b', smooth=20); rod((0, 7.3, 0), (0, 8.6, 0), .04, 'metal', 0xd0a850, 4)
    for i, (x, z) in enumerate(P):
        cyl(x * .94, z * .94, .5, 3.72, .11, n_(8, 5, 4), 'paint', WHITE); q = P[(i + 1) % n]
        if i != 5 and lv(): railing((x * .94, .5, z * .94), (q[0] * .94, .5, q[1] * .94), .9, WHITE, .16, 'paint')
    lv() and turn([(R * .7, 3.62), (R * .7, 3.7)], 8, 'lamp', 0xffe6bc, a0=o, cap='b')


@model('rw_arch', reach=1.0)
def rw_arch():
    """The gate of the Riverwalk: two brick piers and an iron arch with letters."""
    for s in (-1, 1): slab(s * 4.6 - .55, s * 4.6 + .55, 0, 3.6, -.55, .55, 'brick', 0xb0644a, .03); slab(s * 4.6 - .7, s * 4.6 + .7, 3.6, 3.85, -.7, .7, 'stone', 0xe6dac2, .03); ball(s * 4.6, 4.25, 0, .36, 'lamp', 0xffe2b0, n_(10, 6, 5), n_(7, 4, 3)); lv() and slab(s * 4.6 - .65, s * 4.6 + .65, 0, .5, -.65, .65, 'stone', 0xcfc2a8, .02)
    k = n_(18, 10, 6); arc = lambda r: [(-math.cos(a) * 4.7, 3.4 + math.sin(a) * r, 0) for a in np.linspace(.12, PI - .12, k)]; pipe(arc(1.5), .07, 'metal', 0x24423c, 5); pipe(arc(2.9), .07, 'metal', 0x24423c, 5)
    if lv(): [rod(a, b, .025, 'metal', 0x24423c, 3) for a, b in zip(arc(1.5), arc(2.9))]; words('RIVERWALK', .95, 'neon', 0x7ff0e2, 0, 5.45, -.05, .12, far=True); words('RIVERWALK', .95, 'neon', 0x7ff0e2, 0, 5.45, .05, .12, PI)


# ---------------------------------------------------------------- the bridges

BW, BY = 6.4, 6.6  # half the width of the drawbridge, height of its road


def climb(z): u = max(0, min(1, (80 - abs(z)) / 46)); return 3.18 + (BY - 3.18) * u * u * (3 - 2 * u)


@model('drawbridge', reach=2.0)
def drawbridge():
    """What stands still of the bascule bridge on Andrews Avenue: ramps, piers, the keepers' houses, gates and lights. z runs along the street."""
    ST, CO = 0xdccfb6, 0xcfc8ba
    for s in (-1, 1):
        Z = [z * s for z in np.linspace(80, 23, n_(14, 8, 5))]; V, F, D, G = [], [], [], []
        for i, (a, b) in enumerate(zip(Z, Z[1:])):
            ya, yb = climb(a), climb(b); w = BW; m = [(-w, ya, a), (w, ya, a), (w, yb, b), (-w, yb, b)]; qd(*(m if s > 0 else m[::-1]), 'asphalt', 0x4c4d52); wet = abs(b) < 34
            for x in (-w - .35, w + .35):
                lo = -2 if wet else 2.0; q = [(x, lo, a), (x, lo, b), (x, yb + .15, b), (x, ya + .15, a)]; k = (x > 0) == (s > 0)
                if wet: q[0] = (x, ya - 1.5, a); q[1] = (x, yb - 1.5, b)
                qd(*(q if k else q[::-1]), 'stone', ST)
                p, r = x - math.copysign(.35, x), x + math.copysign(.1, x); g = [(p, ya + .15, a), (r, ya + .15, a), (r, yb + .15, b), (p, yb + .15, b)]; qd(*(g if (p < r) == (s > 0) else g[::-1]), 'concrete', CO)
            if lv() == 2: [qd(*([(x - .07, climb(a + (b - a) * t0) + .02, a + (b - a) * t0), (x + .07, climb(a + (b - a) * t0) + .02, a + (b - a) * t0), (x + .07, climb(a + (b - a) * t1) + .02, a + (b - a) * t1), (x - .07, climb(a + (b - a) * t1) + .02, a + (b - a) * t1)][::s]), 'paint', 0xe8b83a) for x in (-.12, .12) for t0, t1 in ((0, 1),)]
        if lv():
            for x in (-w - .1, w + .1):
                for a, b in zip(Z[::2], Z[2::2]): railing((x, climb(a) + .15, a), (x, climb(b) + .15, b), 1.0, 0x2f5a54, .17) if abs(a - b) > .1 else None
        bx(-w - 1.6, w + 1.6, -3, BY - .4, s * 17.2, s * 23.4, 'stone', ST); bx(-w - 1.9, w + 1.9, -.6, .5, s * 16.8, s * 23.8, 'concrete', 0x9a9488); m = [(-w, BY, 23.4 * s), (w, BY, 23.4 * s), (w, BY, 17.2 * s), (-w, BY, 17.2 * s)]; qd(*(m if s > 0 else m[::-1]), 'asphalt', 0x4c4d52)
        for a in ((38, 50) if lv() else ()): bx(-w - .2, w + .2, -2, climb(a) - 1.2, s * a - .5, s * a + .5, 'stone', ST) if a < 34 else None
        with at(s * (w + 3.0), BY - 1.4, s * 20.3, 0 if s > 0 else PI):  # the keeper's house
            q = 2.5; bx(-q - .2, q + .2, -7, 1.2, -q - .2, q + .2, 'stone', ST); bx(-q, q, 1.2, 2.0, -q, q, 'plaster', CREAM); 
            for r in range(4):
                with at(0, 2.0, 0, r * PI / 2): pane(-q + .25, q - .25, 0, 2.1, q - .08, (3, 1), .3 * r); bars(-q, q, 0, 2.1, q - .1, q, 3, 1, .1, 'paint', 0x2f5a54, .28)
            bx(-q, q, 4.1, 4.6, -q, q, 'plaster', CREAM); hip(-q, q, -q, q, 4.6, 2.0, .8, 0x6fa593, kind='metal' if False else 'tiles'); rod((0, 6.5, 0), (0, 9.2, 0), .05, 'metal', 0xd0a850, 4); cb(0, 9.2, 0, .3, .3, .3, 'neon', 0xff3a2a); lv() and [lantern(x, 1.9, q, s=1.3) for x in (-q + .3, q - .3)]
        with at(0, 0, s * 25.5):  # the gates across the road, down when the bridge is up
            for e in (-1, 1): cb(e * (w - .1), BY, 0, .5, 1.2, .6, 'metal', 0xd8dadb); bx(e * (w - .1), e * .2, BY + .95, BY + 1.1, -.05, .05, 'paint', 0xf0ece4); [bx(e * (w - .6 - i * 1.5), e * (w - 1.3 - i * 1.5), BY + .94, BY + 1.11, -.06, .06, 'paint', 0xd0322a) for i in range(4 if lv() else 0)]; [cb(e * (w - .9 - i * 1.9), BY + 1.1, 0, .16, .16, .16, 'neon', 0xff2a1e) for i in range(3)]
            for e in (-1, 1): rod((e * (w + .1), BY, s * 1.5), (e * (w + .1), BY + 4.4, s * 1.5), .08, 'metal', 0x2f5a54, 5); cb(e * (w + .1), BY + 3.3, s * 1.62, .4, 1.1, .3, 'metal', 0x23262c); cb(e * (w + .1), BY + 4.0, s * 1.8, .26, .26, .1, 'neon', 0xff2a1e)


@model('drawleaf', reach=1.4)
def drawleaf():
    """One leaf of it, hinged at the origin and reaching 17 metres along +z; the back swings down into the pier."""
    w = BW - .1; L = 17; G = 0x3f7f76; qd((-w, 0, L), (w, 0, L), (w, 0, -2.5), (-w, 0, -2.5), 'metal', 0x4a4f54); bx(-w, w, -.35, -.02, -2.5, L, 'metal', 0x565b60, 't')
    for x in (-w + .4, w - .4) + ((-2, 2) if lv() else ()): P = [(-2.4, -.3), (-2.4, -2.2), (3, -2.3), (L, -.9), (L, -.3)]; V = [(x + s * .14, y, z) for s in (1, -1) for z, y in P]; m = len(P); face('metal', G, V, [tuple(range(m)), tuple(range(m, 2 * m))[::-1]] + [(i, m + i, m + (i + 1) % m, (i + 1) % m) for i in range(m)])
    if lv(): [bx(-w + .4, w - .4, -1.6, -1.35, z, z + .2, 'metal', G) for z in np.arange(1, L, 3.2)]; [railing((x, 0, 0), (x, 0, L), 1.05, 0x2f5a54, .17) for x in (-w + .06, w - .06)]
    if lv() == 2: [bx(-w, w, .002, .02, z, z + .05, 'metal', 0x6a7076, 'b') for z in np.arange(-2, L, .8)]; [bx(x - .07, x + .07, .02, .03, 0, L, 'paint', 0xe8b83a, 'b') for x in (-.12, .12)]
    bx(-w, w, -.3, .0, L - .02, L + .04, 'paint', 0xe8c040); [cb(x, .1, L - .3, .22, .22, .22, 'neon', 0xff3a2a) for x in (-w + .2, w - .2)]


@model('railbridge', reach=1.6)
def railbridge():
    """The railway over the New River: a riveted truss, 64 metres. Rails at 3.72 above the water."""
    ST = 0x5a6a6c; L, w, H, y0 = 64, 3.1, 7.4, 3.1; n = 8; b = L / n; bx(-w, w, y0 - .5, y0 + .1, -L / 2, L / 2, 'metal', shade(ST, .8))
    P = lambda i, t: -L / 2 + b * i
    for s in (-1, 1):
        x = s * w; bx(x - .25, x + .25, y0 - .3, y0 + .25, -L / 2, L / 2, 'metal', ST); bx(x - .25, x + .25, y0 + H - .25, y0 + H + .25, -L / 2 + b, L / 2 - b, 'metal', ST)
        for i in range(n):
            z, e = -L / 2 + b * i, -L / 2 + b * (i + 1); up = i % 2 == 0; rod((x, y0 if up else y0 + H, z), (x, y0 + H if up else y0, e), .24 if i in (0, n - 1) else .17, 'metal', ST, 4)
            if 0 < i: rod((x, y0, z), (x, y0 + H, z), .12, 'metal', ST, 4)
            if lv() == 2: [cb(x, v, z, .62, .9, .9, 'metal', shade(ST, .92)) for v in (y0 - .2, y0 + H - .45) if 0 < i or v < y0]
    for i in range(1, n) if lv() else (1, n - 1): z = -L / 2 + b * i; bx(-w, w, y0 + H - .1, y0 + H + .15, z - .12, z + .12, 'metal', ST); lv() and i < n - 1 and rod((-w, y0 + H, z), (w, y0 + H, z + b), .07, 'metal', ST, 4)
    for s in (-1, 1): bx(-w - 1, w + 1, -3, y0 - .4, s * 32.2 - 1.6, s * 32.2 + 1.6, 'stone', 0xb8ab94); bx(-w - .6, w + .6, -3, y0 - .5, s * 10.5 - 1, s * 10.5 + 1, 'concrete', 0xa8a194)
    rails(L, y0 + .1); [cb(s * w, y0 + H + .4, z, .3, .3, .3, 'neon', 0xff3a2a) for s in (-1, 1) for z in (-24, 24)]


def rails(L, y=0, gauge=.75):
    if lv() == 2: V, F = [], []; [(F.extend([tuple(q + len(V) for q in f) for f in ((0, 1, 2, 3), (4, 5, 1, 0), (3, 2, 6, 7))]), V.extend([(-1.25, y + .34, z), (1.25, y + .34, z), (1.25, y + .34, z + .24), (-1.25, y + .34, z + .24), (-1.25, y, z), (1.25, y, z), (1.25, y, z + .24), (-1.25, y, z + .24)])) for z in np.arange(-L / 2 + .2, L / 2 - .1, .66)]; face('concrete', 0xa49d90, V, [f[::-1] for f in F])
    elif lv() == 1: [bx(-1.25, 1.25, y + .2, y + .33, z, z + .5, 'concrete', 0x9a9386, 'b') for z in np.arange(-L / 2 + .3, L / 2, 2.0)]
    for s in (-1, 1): bx(s * gauge - .05, s * gauge + .05, y + .34, y + .52, -L / 2, L / 2, 'metal', 0x8a7a6c, 'bfk'); lv() and bx(s * gauge - .035, s * gauge + .035, y + .52, y + .525, -L / 2, L / 2, 'chrome', 0xc8ccd0, 'bfklr')


# ---------------------------------------------------------------- the houses on the river

@model('arts', reach=3.0)
def arts():
    """The performing arts centre: cream halls under big coral roofs, a glass foyer that opens to the river, a fly tower behind."""
    C, D = 0xf0dfc0, 0xe6cfa6; w, d = 58, 30
    # the foyer: a fan of glass between white posts
    k = n_(14, 8, 5); A = [(-23 + 46 * i / k, 6.5 * math.sin(PI * i / k)) for i in range(k + 1)]
    for (x0, z0), (x1, z1) in zip(A, A[1:]):
        L = math.hypot(x1 - x0, z1 - z0); ry = math.atan2(-(z1 - z0), x1 - x0)
        with at(x0, 0, z0, ry): pane(0, L, .3, 10.5, 0, (max(1, round(L / 3.4)), 3), .1); lv() and [bx(-.14, .14, 0, 11, 0, .5, 'paint', WHITE), bx(0, L, 3.4, 3.7, 0, .25, 'paint', WHITE, 'lr'), bx(0, L, 7.0, 7.3, 0, .25, 'paint', WHITE, 'lr')]; bx(0, L, 0, .3, -.1, .1, 'stone', D)
    O = [(x * 1.07, z * 1.25 + 1.2) for x, z in A]; plan([(-25, -2)] + O + [(25, -2)], 10.6, 11.5, 'plaster', WHITE); lv() and plan([(-24.8, -2)] + [(x * .997, z * .98) for x, z in O] + [(24.8, -2)], 10.5, 10.6, 'lamp', 0xffd9a0)
    [cyl(x * 1.03, z * 1.2 + 1.0, 0, 10.6, .34, n_(10, 6, 4), 'plaster', WHITE) for x, z in A[1:-1:2]]
    # halls left and right with arcades
    for s in (-1, 1):
        with at(s * 26, 0, -1):
            facade(-7, 7, 0, 12, row(3, -6, 6, y=.4, w=2.4, h=4.4, k='grid', panes=(3, 5), frame=0x3a4a48, bays=(1, 2), trim=WHITE) + row(3, -6, 6, y=6.6, w=1.7, h=3.2, k='grid', panes=(2, 4), frame=0x3a4a48, trim=WHITE), 'plaster', C)
            for q in ('l', 'r'):
                with side(q, 14, 28): facade(-14, 14, 0, 12, row(5, -13, 13, y=6.6, w=1.7, h=3.2, k='grid', panes=(2, 4), frame=0x3a4a48, trim=WHITE) if (q == 'l') == (s < 0) else [], 'plaster', C)
            with side('k', 14, 28): facade(-7, 7, 0, 12, [], 'plaster', C)
            hip(-7, 7, -28, 0, 12, 4.2, 1.3, 0xc8603c); slab(-7.2, 7.2, 5.4, 5.8, 0, .35, 'plaster', WHITE, .02, 'k')
    for x0, x1, z0, z1, y, r in ((-19, 19, -26, -2, 17, 5.5), (-13, 13, -46, -24, 27, 4.6)):  # the hall and its stage tower
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; W, D_ = x1 - x0, z1 - z0
        with at(cx, 0, z1):
            for q in 'flrk':
                with side(q, W, D_): e = W if q in 'fk' else D_; facade(-e / 2, e / 2, 0, y, row(max(2, int(e / 6)), -e / 2 + 1, e / 2 - 1, y=y - 4.2, w=1.6, h=2.2, k='grid', panes=(2, 2), frame=0x3a4a48, trim=WHITE) if q != 'k' else [dict(x=0, w=5, h=5, k='roll')], 'plaster', C if y < 20 else D); slab(-e / 2, e / 2, y - 5.2, y - 4.8, 0, .4, 'plaster', WHITE, .02, 'k')
        hip(x0, x1, z0, z1, y, r, 1.6, 0xc8603c)
    if lv():
        for i in range(5): plan([(x * (1.1 - i * .012), z * 1.3 + 2.4 - i * .5) for x, z in [(-25, -1)] + A + [(25, -1)]], 0 + i * .15 - .15, i * .15, 'stone', 0xd9ccb4, 't')
        [(rod((x, 0, 13.5), (x, 9, 13.5), .08, 'metal', 0xdfe3e6, 5), qd((x + .1, 3.5, 13.5), (x + 1.7, 3.5, 13.5), (x + 1.7, 8.8, 13.5), (x + .1, 8.8, 13.5), 'fabric', c, both=True, sway=.2)) for x, c in ((-20, CORAL), (-12, TEAL), (12, 0xe0b04a), (20, 0x6a4a8a))]
    words('THE NEW RIVER THEATRE', 1.5, 'neon', 0xffd9a0, 0, 12.4, 8.4, .25, far=True, space=1.1)


@model('museum', reach=2.6)
def museum():
    """The science museum: a planetarium like a pearl held in glass, a blue wedge for the giant screen, the great clock at the door."""
    BL, WH = 0x2f5f9e, 0xf2eee4
    # the wedge
    with at(17, 0, -14):
        X, Z = 13, 14; h0, h1 = 10, 22; V = [(-X, 0, Z), (X, 0, Z), (X, 0, -Z), (-X, 0, -Z), (-X, h0, Z), (X, h0 + 4, Z), (X, h1, -Z), (-X, h1 - 4, -Z)]; face('metal', BL, V, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], tint=0); face('concrete', 0xb4b0a6, V[4:], [(0, 1, 2, 3)])
        if lv(): [rod((-X + i * 2.6, 0, Z + .05), (-X + i * 2.6, h0 + 4 * i / 10, Z + .05), .08, 'metal', shade(BL, .7), 4) for i in range(1, 10)]; [rod((X + .05, 0, Z - i * 2.8), (X + .05, h0 + 4 + (h1 - h0 - 4) * i / 10, Z - i * 2.8), .08, 'metal', shade(BL, .7), 4) for i in range(1, 10)]
        words('GIANT SCREEN', 2.0, 'neon', 0x7fe0ff, 0, 7.4, Z + .1, .3, far=True)
    # the glass hall
    with at(-9, 0, 0):
        facade(-13, 13, 0, 13, [dict(x=0, y=.0, w=25, h=12.2, k='shop', n=(9, 1), bays=(9, 3), transom=0, frame=0xdfe3e6)], 'paint', WH); lv() and [bx(-12.5, 12.5, y, y + .2, -.1, .1, 'paint', 0xdfe3e6) for y in (4, 8)]
        for q in 'lr':
            with side(q, 26, 26): facade(-13, 13, 0, 13, [dict(x=0, y=.4, w=24, h=11.6, k='shop', n=(8, 1), bays=(8, 3), transom=0, frame=0xdfe3e6)] if q == 'l' else [], 'paint', WH)
        with side('k', 26, 26): facade(-13, 13, 0, 13, [], 'paint', WH)
        for a, b in ((-14, 14),): plan([(a, 2.4), (b, 2.4), (b, -4.4), (a, -4.4)], 13, 13.6, 'paint', WH); qd((a, 13.02, -4), (b, 13.02, -4), (b, 13.02, -26), (a, 13.02, -26), 'concrete', 0xa8a59c)
    R = 11.5; cx, cy, cz = -9, 14.5, -14; ball(cx, cy, cz, R, 'metal', 0xe9edf0, n_(36, 20, 12), n_(20, 12, 8), smooth=70)  # the pearl
    for a, m in ((-.32, 1), (0, 1), (.32, 1), (.64, 1), (.95, 0)): r = R * math.cos(a) + .06; y = cy + R * math.sin(a); (lv() or m) and pipe([(cx + math.cos(t) * r, y, cz + math.sin(t) * r) for t in np.arange(n_(40, 20, 10)) / n_(40, 20, 10) * TAU], .12 if lv() else .25, 'neon', 0x8fd8ff if a else 0xff8fd0, n_(4, 3, 3), closed=True)
    if lv(): [pipe([(cx + math.cos(t) * (R + .05) * math.cos(e), cy + (R + .05) * math.sin(t), cz + math.cos(t) * (R + .05) * math.sin(e)) for t in np.linspace(.05, 1.45, n_(9, 6, 3))], .05, 'metal', 0xb4babf, 3) for e in np.arange(12) / 12 * TAU]
    turn([(13.2, 13.4), (13.2, 14.6), (12.2, 14.6)], n_(32, 18, 10), 'paint', WH, cx, cz, cap='')
    # the clock tower at the door: balls rolling down rails, the hour in lights
    with at(8.6, 0, 3.2):
        [cb(x, 0, z, .3, 14, .3, 'paint', CORAL) for x in (-1.6, 1.6) for z in (-1.6, 1.6)]; [bx(-1.8, 1.8, y, y + .25, -1.8, 1.8, 'paint', CORAL) for y in ((3, 7, 11, 14) if lv() else (7, 14))]; cyl(0, 0, 14.2, 14.5, 2.4, n_(20, 12, 8), 'paint', WHITE)
        for r in range(4):
            with at(0, 12.6, 0, r * PI / 2): face('lamp', 0xfff2d0, [(math.cos(a) * 1.35, math.sin(a) * 1.35, 1.85) for a in np.arange(n_(20, 12, 8)) / n_(20, 12, 8) * TAU], [tuple(range(n_(20, 12, 8)))]); lv() and (bx(-.07, .07, -.1, 1.0, 1.86, 1.92, 'metal', 0x23262c), bx(-.1, .75, -.06, .06, 1.86, 1.92, 'metal', 0x23262c))
        if lv(): pipe([(math.cos(t) * 1.15, 1 + t * .5, math.sin(t) * 1.15) for t in np.linspace(0, 19, n_(80, 30, 6))], .05, 'chrome', 0xe0e4e6, n_(4, 3, 3)); [ball(math.cos(t) * 1.15, 1.25 + t * .5, math.sin(t) * 1.15, .22, 'paint', c, 6, 4) for t, c in ((2, 0xe0b040), (6.5, 0x2f8fd0), (11, 0xd8453a), (15.4, 0x3fae6a))]
    words('SCIENCE & DISCOVERY', 1.35, 'neon', 0xffffff, -9, 12.55 if False else 14.35, 2.5, .2, far=True); lv() and bx(-23, 5, 13.02, 13.2, 2.4, 2.46, 'lamp', 0xbfe4ff)


@model('inn', reach=1.4)
def inn():
    """A wooden inn of 1905: two verandas all round, green shutters, a tin roof with dormers."""
    w, d = 18, 12; f1, h, v = 3.9, 7.4, 2.6; G = 0x2f6a58; win = lambda y: dict(y=y, w=1.0, h=1.9, k='sash', shutters=G, trim=0xffffff)
    bx(-w / 2 - v, w / 2 + v, 0, .6, -d - v, v, 'brick', 0xa8705a); bx(-w / 2 - v, w / 2 + v, .6, .72, -d - v, v, 'deck', 0x9a7a58, 'b')
    with at(0, .7, 0):
        facade(-w / 2, w / 2, 0, h - .7, [dict(win(.7), x=x) for x in (-7, -4, 4, 7)] + [dict(x=0, w=1.7, h=2.6, k='double', dc=G, light=.4)] + [dict(win(f1), x=x) for x in (-7, -4, 4, 7)] + [dict(x=0, y=f1 - .5, w=1.5, h=2.5, k='french', frame=0xffffff)], 'wood', 0xf7f3e8)
        for q in 'lrk':
            with side(q, w, d): e = d if q != 'k' else w; facade(-e / 2, e / 2, 0, h - .7, [dict(win(y), x=x) for x in np.linspace(-e / 2 + 2, e / 2 - 2, 3) for y in (.7, f1)], 'wood', 0xf7f3e8)
    a, b, c, e = -w / 2 - v, w / 2 + v, -d - v, v; bx(a, b, f1 + .2, f1 + .45, c, e, 'wood', 0xf4efe2); hip(a, b, c, e, h, 4.6, .5, 0x8a9a96, kind='metal')
    X, Z = np.linspace(a + .2, b - .2, n_(9, 6, 3)), np.linspace(c + .2, e - .2, n_(6, 4, 2))
    for y0, y1 in ((.72, f1 + .2), (f1 + .45, h)):
        P = [(x, z) for x in X for z in (c + .2, e - .2)] + [(x, z) for z in Z[1:-1] for x in (a + .2, b - .2)]
        for x, z in P: cb(x, y0, z, .16, y1 - y0, .16, 'paint', WHITE); lv() == 2 and [rod((x + s * .45, y1 - .05, z), (x, y1 - .6, z), .04, 'paint', WHITE, 4) for s in (-1, 1)]
        if lv(): [railing((X[i], y0, z), (X[i + 1], y0, z), .95, WHITE, .18, 'paint', thin=.02) for z in (c + .2, e - .2) for i in range(len(X) - 1) if not (y0 < 1 and z > 0 and abs(X[i] + X[i + 1]) < 1.2)]; [railing((x, y0, Z[i]), (x, y0, Z[i + 1]), .95, WHITE, .18, 'paint', thin=.02) for x in (a + .2, b - .2) for i in range(len(Z) - 1)]; [cb(x, y1 - .3, 1.4, .25, .3, .25, 'lamp', 0xffd090) for x in (-6, 0, 6)]
    for x in (-5, 5):
        with at(x, h + 1.2, .4): bx(-1.1, 1.1, 0, 1.9, -3, 0, 'wood', 0xf7f3e8, 'k'); pane(-.6, .6, .5, 1.6, .02, (1, 1), .4); gable(-1.1, 1.1, -3.4, 0, 1.9, .9, .3, 0x8a9a96, kind='metal', wall=('wood', 0xf7f3e8), along='z')
    [cb(x, h + 2.6, -6, .9, 3.4, .9, 'brick', 0xa8604a) for x in (-7.4, 7.4)]; lv() and [step(-1.4, 1.4, v, v + 1.2 - i * .4, .18 * (i + 1) + .0) for i in range(3)]
    if lv() == 2: [pot(x, v - .6, .72, bloom=0xe8506a) for x in (-1.6, 1.6)]; [(cb(x, 1.1, 1.3, .6, .06, .6, 'wood', G), cb(x, 1.1, 1.0, .6, .7, .06, 'wood', G), [rod((x + p, .72, 1.3 + q), (x + p, 1.1, 1.3 + q), .02, 'wood', G, 4) for p in (-.25, .25) for q in (-.25, .25)]) for x in (-6.6, -5.4, 5.4, 6.6)]


def tables(x0, x1, z0, z1, y, cols, step_=3.2, lights=True):
    """Tables under parasols."""
    if lv() == 0: return
    for i, x in enumerate(np.arange(x0, x1 + .01, step_)):
        for j, z in enumerate(np.arange(z0, z1 + .01, step_)):
            c = cols[(i + j * 2) % len(cols)]; k = n_(8, 6, 4); cyl(x, z, y + .7, y + .75, .5, k, 'wood', 0x9a7448); cyl(x, z, y, y + 2.5, .03, 4, 'metal', 0xc8ccd0); turn([(1.35, y + 2.15), (.05, y + 2.75)], k, 'fabric', c, x, z, cap='b', smooth=15, sway=.05)
            if lv() == 2: [cb(x + math.cos(a) * .85, y, z + math.sin(a) * .85, .4, .46, .4, 'wood', 0xf0ece2) for a in (0.4, 1.97, 3.54, 5.1)]; lights and cb(x, y + .75, z, .1, .14, .1, 'lamp', 0xffc070)


def bulbs_(p, q, n, sag=.5):
    """A string of bulbs."""
    if lv() == 0: return
    p, q = np.asarray(p, float), np.asarray(q, float); P = [p + (q - p) * t - np.array([0, 4 * sag * t * (1 - t), 0]) for t in np.linspace(0, 1, n)]; pipe(P, .012, 'rubber', 0x20242a, 3); [cb(*(v - np.array([0, .16, 0])), .11, .13, .11, 'lamp', 0xffd48a) for v in P[1:-1]]


@model('wharf', reach=1.6)
def wharf():
    """The big fish house: two decks over the water side, a tin roof, a neon marlin."""
    w, d, h1, h = 26, 15, 4.2, 8.0; WD, TR = 0x7fa6a8, 0xf4f0e6
    facade(-w / 2, w / 2, 0, h1, row(6, -12, 12, y=.3, w=3.4, h=3.0, k='slide', panes=(3, 1), frame=TR, bays=(2, 1)), 'wood', WD); facade(-w / 2, w / 2, h1, h, row(6, -12, 12, y=h1 + .4, w=3.2, h=2.5, k='slide', panes=(3, 1), frame=TR, bays=(2, 1)), 'wood', WD)
    for q in 'lrk':
        with side(q, w, d): e = d if q != 'k' else w; facade(-e / 2, e / 2, 0, h, row(3, -e / 2 + 1, e / 2 - 1, y=1.2, w=1.6, h=1.6, k='sash') + row(3, -e / 2 + 1, e / 2 - 1, y=h1 + 1, w=1.6, h=1.6, k='sash'), 'wood', WD)
    gable(-w / 2, w / 2, -d, 0, h, 3.8, .8, 0xb8483a, kind='metal', wall=('wood', WD)); bx(-w / 2, w / 2, h1 - .25, h1, 0, 7, 'wood', 0x9a7650); bx(-w / 2 - 1, w / 2 + 1, 0, .25, 0, 9, 'deck', 0x9a7650)
    for x in np.linspace(-w / 2 + .3, w / 2 - .3, n_(7, 5, 3)): cb(x, 0, 6.8, .24, h1 + (3.4 if lv() else 0), .24, 'wood', 0x7a5c40)
    if lv(): railing((-w / 2, h1, 6.9), (w / 2, h1, 6.9), 1.0, TR, .16, 'paint', thin=.02); [railing((s * w / 2, h1, 0), (s * w / 2, h1, 6.9), 1.0, TR, .16, 'paint', thin=.02) for s in (-1, 1)]; railing((-w / 2 - 1, .25, 9), (w / 2 + 1, .25, 9), 1.0, 0x5a4636, .2, 'wood', thin=.025); [bulbs_((-w / 2 + .3, 7.6, z), (w / 2 - .3, 7.6, z), 24, .25) for z in (2.4, 6.8)]
    tables(-10.5, 10.5, 2, 5.4, h1, [0x2f8f9a, 0xf0ece2, CORAL]); tables(-10.5, 10.5, 2.2, 7.4, .25, [0xe0b04a, 0x2f8f9a], 3.5)
    with at(0, 10.6, .9):
        P = [(-5.6, .2), (-3.2, .1), (-1.6, .9), (.4, 1.5), (1.4, 2.3), (1.9, 1.3), (3.2, .9), (4.4, 1.9), (4.3, .4), (4.5, -1.2), (3.2, .1), (1.2, -.6), (-.4, -1.0), (-1.0, -.7), (-2.4, -.35)]; pipe([(x, y, 0) for x, y in P], .13 if lv() else .2, 'neon', 0x3fe0f0, n_(5, 4, 3), closed=True); bx(-4, -3.8, -3, .1, -.4, -.2, 'metal', IRON); bx(3.4, 3.6, -3, .2, -.4, -.2, 'metal', IRON)
    words('BLUE MARLIN WHARF', 1.5, 'neon', 0xff8a5c, 0, h1 + 3.05 if False else h + .55, .5, .2, far=True)


@model('tiki', reach=1.2)
def tiki():
    """A thatched bar with a round roof."""
    n = n_(16, 10, 6); TH = 0xa88a54; turn([(6.6, 2.5), (6.3, 3.0), (4.2, 4.5), (1.6, 6.5), (.1, 7.4)], n, 'fabric', [shade(TH, .8), TH, TH, shade(TH, 1.1), shade(TH, 1.1)], cap='b', smooth=20); turn([(7.0, 2.2), (6.4, 3.0)], n, 'fabric', shade(TH, .75), cap='', smooth=20); cyl(0, 0, 0, .12, 7.2, n, 'deck', 0x9a7650); [cyl(math.cos(a) * 5.4, math.sin(a) * 5.4, 0, 3, .14, n_(7, 5, 4), 'wood', 0x7a5c3c) for a in np.arange(8) / 8 * TAU]
    turn([(2.6, .12), (2.6, 1.15), (2.95, 1.15), (2.95, 1.25)], n, 'wood', 0x8a5a34, cap='t'); cyl(0, 0, 1.2, 2.6, .9, n_(10, 7, 5), 'lamp', 0xffc070)
    if lv(): [person_stool_(math.cos(a) * 3.7, math.sin(a) * 3.7) for a in np.arange(12) / 12 * TAU]; [cyl(math.cos(a) * 1.05, math.sin(a) * 1.05, 1.5 + (i % 2) * .5, 1.8 + (i % 2) * .5, .05, 5, 'glass', (0x2f8f5a, 0xb8602a, 0x2f6fa8)[i % 3]) for i, a in enumerate(np.arange(20) / 20 * TAU)] if lv() == 2 else None; pipe([(math.cos(a) * 6.5, 2.55, math.sin(a) * 6.5) for a in np.arange(n * 2) / n / 2 * TAU], .05, 'neon', 0xff5fa8, 3, closed=True)


def person_stool_(x, z): cyl(x, z, .12, .85, .03, 4, 'metal', 0xb8bcc0); cyl(x, z, .85, .93, .2, n_(8, 5, 4), 'fabric', CORAL)


@model('brewpub', reach=1.4)
def brewpub():
    """An old brick warehouse with a beer hall in it: arches, copper kettles behind the glass, a terrace with strings of bulbs."""
    w, d, h = 22, 17, 7.6; B = 0xa85a42; arches(-w / 2, w / 2, 5, 3.0, 1.3, h, .5, 1.1, 'brick', B, trim=0xd8c8a8)
    with at(0, 0, -.5): [pane(-w / 2 + w / 5 * i + .5, -w / 2 + w / 5 * (i + 1) - .5, 0, 4.4, 0, (2, 1), .2 * i) for i in range(5)]; lv() and [bars(-w / 2 + w / 5 * i + .5, -w / 2 + w / 5 * (i + 1) - .5, 0, 4.4, 0, .08, 3, 3, .05, 'metal', IRON) for i in range(5)]
    for q in 'lrk':
        with side(q, w, d): e = d if q != 'k' else w; facade(-e / 2, e / 2, 0, h, row(3, -e / 2 + 1, e / 2 - 1, y=2.2, w=1.8, h=2.4, k='grid', panes=(3, 4), frame=IRON, fk='metal', trim=0xd8c8a8), 'brick', B)
    parapet(-w / 2, w / 2, -d, 0, h - .9, .9, .35, 'brick', B, 0xd8c8a8); slab(-w / 2 - .1, w / 2 + .1, h - 1.3, h - 1.0, 0, .25, 'stone', 0xd8c8a8, .03, 'k'); [cyl(x, -8, h - .9, h + 4.2, .9, n_(14, 9, 6), 'metal', 0xb87a4a) for x in (5, 7.6)]; [turn([(.9, h + 4.2), (.1, h + 5.2)], n_(14, 9, 6), 'metal', 0xb87a4a, x, -8) for x in (5, 7.6)]; ac(-6, h - .9, -9)
    bx(-w / 2, w / 2, 0, .2, .3, 9, 'stone', 0xb8886a); tables(-9, 9, 2.4, 7.6, .2, [CORAL, 0xf0ece2, TEAL], 3.6)
    if lv(): [cb(x, 0, z, .14, 4.4, .14, 'wood', 0x5a4636) for x in (-10.6, -3.5, 3.5, 10.6) for z in (8.6,)]; [bulbs_((x, 4.3, 8.6), (x * .9 + 1, 5.6, .1), 12, .6) for x in (-10.6, -3.5, 3.5, 10.6)]; [bulbs_((a, 4.3, 8.6), (a + 7.05, 4.3, 8.6), 10, .5) for a in (-10.6, -3.5, 3.5)]
    words('NEEDLEFISH BREWING', 1.15, 'neon', 0xffd27a, 0, h - 2.05, .06, .16, far=True)


@model('boathouse', reach=1.4)
def boathouse():
    """A rack for small boats: steel frame, tin roof, four floors of hulls."""
    w, d, h = 30, 10, 13; F_ = 0xdfe3e6
    for x in np.linspace(-w / 2, w / 2, 7):
        for z in (0, -d): cb(x, 0, z, .3, h, .3, 'metal', F_)
    for j in range(1, 4): [bx(-w / 2, w / 2, j * 3.1, j * 3.1 + .22, z - .1, z + .1, 'metal', F_) for z in (0, -d / 2, -d)]
    gable(-w / 2, w / 2, -d, 0, h, 1.8, .8, 0x4a8a94, kind='metal'); qd((w / 2, 0, -d - .1), (-w / 2, 0, -d - .1), (-w / 2, h, -d - .1), (w / 2, h, -d - .1), 'metal', 0x8fb0b4); cols = (WHITE, 0x2f5f9e, WHITE, 0xe8735a, WHITE, 0x2f9a9c, 0xe8c45a, WHITE)
    for i in range(6):
        for j in range(4):
            if (i * 5 + j * 3) % 7 == 0: continue
            with at(-w / 2 + w / 12 * (2 * i + 1), j * 3.1 + .75, -d / 2 + .5, s=1.0):
                c = cols[(i * 3 + j) % 8]
                if lv() == 2: LV[0] = 1
                hull(8.4, 2.4, .95, c, .12, None, 0x3a3f46, .5); cb(0, .8, -1, .8, .9, .8, 'paint', WHITE); cb(0, .3, -4.3, .45, 1.2, .5, 'paint', 0x23262c)
                if RUN[0] == 2: LV[0] = 2
    words('NEW RIVER MARINA', 1.3, 'paint', NAVY, 0, h + .75, .85, .1, far=True)


RUN = [2]
_run = MODELS['boathouse']
def _keep(level, *a): RUN[0] = level; return _run(level, *a)
_keep.leaf, _keep.opt = _run.leaf, _run.opt; MODELS['boathouse'] = _keep
