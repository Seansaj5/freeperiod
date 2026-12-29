"""The feet of the towers: lobbies ten metres high with a place to drive up, fountains, gate walls, pool terraces.
A podium is 50 wide and 46 deep, its front wall at z = 0, its canopy reaches out to about z = 9. The shaft stands on it at z = -23."""
from city_a1a_kit import *

W, D, H = 50, 46, 10.0


def shell(kind, col, tint=0, vents=True):
    """Sides and back of a podium: two storeys of parking behind louvres, plants hanging from the top."""
    for s in 'lrk':
        with side(s, W, D):
            L = W if s == 'k' else D; n = 7 if lv() else 3; items = [dict(x=(i + .5 - n / 2) * L / n, y=y, w=L / n - 1.4, h=2.3, k='void') for i in range(n) for y in ((.9, 5.4) if lv() else (3,))]
            holes = [(o['x'] - o['w'] / 2, o['y'], o['x'] + o['w'] / 2, o['y'] + o['h']) for o in items]; grid_wall(-L / 2, L / 2, 0, H, holes, kind, col, .4 if lv() == 2 else 0, tint=tint)
            for a, b, c, d in holes: qd((a, b, -.35), (c, b, -.35), (c, d, -.35), (a, d, -.35), 'metal', 0x4a4f52); lv() == 2 and louvres(a, c, b, d, -.25, 'metal', 0x8f9698, .23, .1); lv() == 2 and reveal(a, b, c, d, .35, kind, shade(col, .92))
    deck(rr(W, D, 0, 0) + (0, -D / 2), H - .02, 'deck', 0xb9a58a)
    if lv(): [bush_row(a, b, z, 1.0, .9, 0x4f7f34, H) for a, b, z in ((-W / 2 + 1, W / 2 - 1, -.8), (-W / 2 + 1, W / 2 - 1, -D + .8))]


def hall(x0, x1, y1, z, n, frame=0xd8dcdc, seed=0, y0=.15, rows=2, bays=None):
    """A glass wall with slim posts."""
    pane(x0, x1, y0, y1, z, bays or (n, 2), seed); L = lv()
    if L == 0: return
    for i in range(n + 1): x = x0 + (x1 - x0) * i / n; bx(x - .05, x + .05, y0, y1, z, z + .16, 'metal', frame, 'kb')
    for j in range(rows + 1): y = y0 + (y1 - y0) * j / rows; bx(x0, x1, y - .05, y + .05, z, z + .12, 'metal', frame, 'klr')


def doors(x, z, w=3.6, h=2.9, frame=0xc9a868):
    if lv() == 0: return
    bx(x - w / 2 - .15, x + w / 2 + .15, .15, h + .3, z, z + .5, 'metal', frame, 'kb'); pane(x - w / 2, x + w / 2, .15, h, z + .51, (2, 1), .3)
    if lv() == 2: bars(x - w / 2, x + w / 2, .15, h, z + .5, z + .56, 4, 1, .05, 'metal', frame); [rod((x + s * .12, .9, z + .62), (x + s * .12, 1.7, z + .62), .02, 'chrome', 0xe8d0a0, 5) for s in (-1, 1)]


def spots(x0, x1, z, y, n, col=LIGHT):
    if lv() == 2: [cb(x, y - .03, z, .32, .04, .32, 'lamp', col, 't') for x in np.linspace(x0, x1, n)]
    elif lv() == 1: bx(x0, x1, y - .03, y, z - .1, z + .1, 'lamp', col, 't')


@model('pod_a', reach=3)
def pod_a():
    """White: a swept canopy like a manta ray over the drive."""
    shell('plaster', 0xf4f2ec); bx(-W / 2, W / 2, 0, .15, -2, 9, 'stone', 0xd9d2c4, 'b')
    bx(-W / 2, W / 2, 7.6, H + 1, -1.2, 0, 'plaster', 0xfbfaf6, 'b'); [bx(s * W / 2, s * (W / 2 - 7), 0, 7.6, -1.2, 0, 'stone', 0xcdbfa6, 'b') for s in (-1, 1)]; hall(-18, 18, 7.6, -1.2, 12, seed=.12); doors(0, -1.2)
    n, m = (18, 6) if lv() == 2 else (10, 3) if lv() else (6, 1); G = lambda s, t: ((s - .5) * 38 * (1 - .35 * t * t), 5.1 + 2.3 * abs(2 * s - 1) ** 2.2 + 1.0 * t, -1 + 11 * t * (1 - .25 * abs(2 * s - 1) ** 2))
    V = [G(i / n, j / m) for j in range(m + 1) for i in range(n + 1)]; F = [(j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1) for j in range(m) for i in range(n)]
    face('plaster', 0xe9e4d8, V, [f[::-1] for f in F] if False else F[:], smooth=60) if False else None
    up = [(x, y + .35, z) for x, y, z in V]; face('plaster', 0xfdfcf8, up, F, smooth=60); face('plaster', 0xf0ebe0, V, [f[::-1] for f in F], smooth=60)
    e = [m * (n + 1) + i for i in range(n + 1)]; E = [V[i] for i in e] + [up[i] for i in e]; q = n + 1; face('plaster', 0xfdfcf8, E, [(i, i + 1, q + i + 1, q + i) for i in range(n)], smooth=60)
    for s in (-1, 1): rod((s * 9, .15, 6.2), (s * 7.4, 6.2, 6.4), .3, 'plaster', 0xfdfcf8, 10 if lv() == 2 else 5, .18)
    spots(-9, 9, 3.4, 5.6, 7)
    if lv(): [bush_row(a, b, 1.0, .7, 1.4, 0x5a8a3a, .1) for a, b in ((-24, -19), (19, 24))]


@model('pod_b', reach=3)
def pod_b():
    """Travertine: tall square columns, a coffered roof, gold doors, water at both sides."""
    c = 0xe0cdaa; shell('stone', 0xd9c6a2); bx(-W / 2, W / 2, 0, .15, -2, 9, 'stone', 0xcfc2aa, 'b'); bx(-W / 2, W / 2, 7.9, H + 1.1, -1.5, 8.2, 'stone', c); lv() and bx(-W / 2 - .15, W / 2 + .15, H + .8, H + 1.15, -1.5, 8.4, 'stone', 0xeadcc0)
    for x in np.linspace(-W / 2 + .8, W / 2 - .8, 8): bx(x - .7, x + .7, .15, 7.9, 6.2, 7.6, 'stone', c, 'tb'); lv() == 2 and bx(x - .82, x + .82, .15, .55, 6.08, 7.72, 'stone', 0xcbb68e, 'b')
    hall(-W / 2 + 1, W / 2 - 1, 7.9, -1.5, 16, 0xb08a4a, .5, bays=(12, 2)); doors(0, -1.5, 4.4, 3.2, 0xd8b060)
    if lv() == 2:
        for x in np.linspace(-20, 20, 7):
            for z in (.9, 4.2): bx(x - 1.9, x + 1.9, 7.86, 7.92, z - 1.3, z + 1.3, 'wood', 0x8a6238, 't'); cb(x, 7.8, z, .5, .06, .5, 'lamp', WARM, 't')
    elif lv(): spots(-22, 22, 2.5, 7.9, 7, WARM)
    for s in (-1, 1): bx(s * 9, s * 22, .15, .55, 1.6, 4.4, 'stone', c, 'b'); lv() and qd(*[(s * 0 + x, .6, z) for x, z in (((9.3, 4.1), (21.7, 4.1), (21.7, 1.9), (9.3, 1.9)) if s > 0 else ((-21.7, 4.1), (-9.3, 4.1), (-9.3, 1.9), (-21.7, 1.9)))], 'pool', 0x3aa8b0); lv() and [jet(s * x, 3, .6, 1.5, .1) for x in (11.5, 15.5, 19.5)]


@model('pod_c', reach=3)
def pod_c():
    """Bronze: folded ribs over dark glass, a wall of falling water, a thin gold roof over the drive."""
    shell('metal', 0x5a4a38); bx(-W / 2, W / 2, 0, .15, -2, 9, 'stone', 0x8f8678, 'b'); hall(-W / 2, W / 2, H, -.8, 14, 0x3a3026, .77, bays=(12, 3)); doors(-6, -.8, 4, 3.1, 0xc89a50)
    for i in range(0, 41 if lv() == 2 else 21 if lv() else 0):
        k = 40 if lv() == 2 else 20; x = -W / 2 + W * i / k
        if -9.5 < x < -2.5: continue
        t = 1.6 + 1.2 * math.sin(i * (.35 if k == 40 else .7)); V = [(x - .09, 3.4, -.8), (x + .09, 3.4, -.8), (x + .09, H + .6, -.8), (x - .09, H + .6, -.8), (x - .09, 3.4, -.8 + .5), (x + .09, 3.4, -.8 + .5), (x + .09, H + .6, -.8 + t), (x - .09, H + .6, -.8 + t)]; face('metal', 0xb8874a, V, [(4, 5, 6, 7), (1, 2, 6, 5), (0, 4, 7, 3), (0, 1, 5, 4)])
    slab(-15, 4, 4.3, 4.62, -.8, 9.4, 'metal', 0xc89a50, .05); lv() and bx(-14.8, 3.8, 4.24, 4.3, -.6, 9.2, 'wood', 0x7a4f2a, 't'); spots(-13, 2, 4.4, 4.24, 6, WARM); [bx(x - .13, x + .13, .15, 4.3, 8.4, 8.66, 'metal', 0xc89a50, 'tb') for x in (-14, 3)]
    slab(9, 23, .15, 5.6, .5, 1.3, 'stone', 0x3a3836, .05); qd((9.6, .5, 1.36), (22.4, .5, 1.36), (22.4, 5.4, 1.36), (9.6, 5.4, 1.36), 'pool', 0x5fb6c0); bx(9, 23, .15, .55, 1.3, 3.6, 'stone', 0x4a4742, 'b'); qd((9.3, .57, 3.3), (22.7, .57, 3.3), (22.7, .57, 1.4), (9.3, .57, 1.4), 'pool', 0x3a9aa6); lv() and bx(9.5, 22.5, 5.42, 5.5, 1.3, 1.45, 'lamp', COOL)


@model('pod_d', reach=3)
def pod_d():
    """Coral stone and green: arches of white concrete with a garden wall between them."""
    shell('plaster', 0xeee6d8); bx(-W / 2, W / 2, 0, .15, -2, 9, 'stone', 0xe0d4c0, 'b')
    arches(-W / 2, W / 2, 7, 4.2, 3.0, H + 1, .9, 1.1, 'plaster', 0xfaf6ee, z=2.4, y0=.15); bx(-W / 2, W / 2, H, H + 1, -1, 1.5, 'plaster', 0xfaf6ee, 'b'); hall(-10.5, 10.5, 8, -1, 8, 0xe8e4da, .22, bays=(6, 2)); doors(0, -1, 3.8, 3, 0xe8e4da)
    for s in (-1, 1):
        a, b = sorted((s * 10.5, s * 25)); qd((a, .15, -1), (b, .15, -1), (b, H, -1), (a, H, -1), 'leaf', 0x3f6f30)
        if lv() == 2: [greens(x, y, -.75, 2.6, .7, 0xe8508a if hashy(x, y) < .4 else None, 26) for x in np.arange(a + 1.2, b, 2.5) for y in np.arange(1, 9, 1.7)]
    if lv():
        for i in range(7): x = -W / 2 + W / 7 * (i + .5); turn([(.02, 6.9), (.32, 6.75), (.4, 6.4), (.2, 6.1)], 8, 'lamp', WARM, x, 1.95, cap='')
    spots(-22, 22, .4, 7.9, 7)


@model('gate_wall')
def gate_wall():
    """Two curved walls beside the way in, with a hedge behind, lit from below; the name hangs on them in the game."""
    for s in (-1, 1):
        P = [(s * (4.5 + 6.5 * t), 1.6 * t ** 2.2) for t in np.linspace(0, 1, 7 if lv() == 2 else 4)]
        for (a, b), (c, d) in zip(P, P[1:]):
            q = [(a, 0, b), (c, 0, d), (c, 1.25, d), (a, 1.25, b)] if s > 0 else [(c, 0, d), (a, 0, b), (a, 1.25, b), (c, 1.25, d)]; qd(*q, 'stone', 0xe6dcc8); k = [(p[0], p[1], p[2] - .4) for p in q]; qd(k[1], k[0], k[3], k[2], 'stone', 0xd9ceb8); qd(q[3], q[2], k[2], k[3], 'stone', 0xf2ead8)
        cb(s * 4.4, 0, -.1, .8, 1.9, .8, 'stone', 0xd9c9a8, 'b'); cb(s * 4.4, 1.9, -.1, .5, .5, .5, 'lamp', WARM, 'b'); lv() and bush_row(*sorted((s * 5.2, s * 11)), -.98, 1.6, .9)


@model('fount_a', reach=1.5)
def fount_a():
    """A round basin with a ring of jets round a tall one."""
    basin(0, 0, 9, 9, .5, .4, 0xe0d3ba); jet(0, 0, .4, 3.6, .26); k = 10 if lv() == 2 else 6 if lv() else 0
    for i in range(k): a = i / k * TAU; jet(math.cos(a) * 2.9, math.sin(a) * 2.9, .4, 1.5, .11)
    lv() and [cb(math.cos(a) * 3.6, .4, math.sin(a) * 3.6, .3, .06, .3, 'lamp', COOL) for a in np.linspace(0, TAU, 7)[:-1]]


@model('fount_b', reach=1.5)
def fount_b():
    """Three bowls, one over the other, in a square pool."""
    basin(0, 0, 8, 8, .45, .4, 0xd9cbb0, r=4); turn([(1.0, .3), (.5, .7), (.38, 1.5), (.55, 1.75)], 12 if lv() == 2 else 6, 'stone', 0xe9dfca)
    for r, y in ((2.1, 1.7), (1.35, 2.75), (.75, 3.6)): turn([(r * .3, y - .28), (r * .8, y - .12), (r, y + .16), (r * .92, y + .16)], 18 if lv() == 2 else 9, 'stone', 0xe9dfca, cap='', smooth=60); deck(ell(18 if lv() == 2 else 9, r * .92, r * .92), y + .1, 'pool', 0x4fc0cc); lv() == 2 and [rod((math.cos(a) * r * 1.02, y + .1, math.sin(a) * r * 1.02), (math.cos(a) * r * 1.1, y - .8, math.sin(a) * r * 1.1), .035, 'fabric', 0xeefaff, 3, .06) for a in np.linspace(0, TAU, int(8 + r * 8))[:-1]]
    turn([(.3, 2.0), (.2, 3.5), (.12, 4.1)], 8, 'stone', 0xe9dfca); jet(0, 0, 3.9, 1.0, .1)


@model('terrace', reach=2)
def terrace():
    """A pool terrace behind a tower: water in the shape of a lagoon, cabins, a bar. 48 wide, 20 deep, on the ground."""
    bx(-24, 24, 0, .5, -20, 0, 'stone', 0xe3dac8, 'b'); O = np.array([(-14 + 0 * t + 13 * math.cos(t) * (1 + .18 * math.cos(3 * t)) + 8, -9 - 5.2 * math.sin(t) * (1 + .12 * math.sin(2 * t))) for t in np.arange(26 if lv() == 2 else 13) / (26 if lv() == 2 else 13) * TAU]); deck(grow(O, .5), .53, 'stone', 0xf6f0e2, True, O); deck(O, .56, 'pool', 0x2fb4c8)
    for i in range(5):
        x = 11 + i % 3 * 4.4; z = -4 - (i // 3) * 9
        if lv(): [rod((x + a, .5, z + b), (x + a, 2.9, z + b), .05, 'wood', 0xf4f0e6, 4) for a in (-1.6, 1.6) for b in (-1.4, 1.4)]
        bx(x - 1.8, x + 1.8, 2.9, 3.05, z - 1.6, z + 1.6, 'fabric', 0xfbf8f0); bx(x - 1.4, x + 1.4, .5, .95, z - 1, z + 1, 'fabric', 0xf0e6d2, 'b')
    if lv(): [(bx(x - .33, x + .33, .75, .85, z - 1, z + .6, 'fabric', 0xffffff), bx(x - .33, x + .33, .85, 1.35, z - 1.0, z - .88, 'fabric', 0xffffff)) for x in (-17, -15.6, -13, -11.6, -5, -3.6, 0, 1.4) for z in (-17.8,)]; [bush_row(a, b, z, 1.0, .9, 0x4f7f34, .5) for a, b, z in ((-23.5, 23.5, -.7),)]; [palmlet(x, z, .5, 4.6, seed=x) for x, z in ((-22, -4), (-20, -16), (8, -17), (21, -17), (-9, -2.6))]
