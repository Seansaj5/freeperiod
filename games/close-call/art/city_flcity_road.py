"""Along I-95 past Fort Lauderdale: sound walls, the commuter railway, sheds, dealers, motels, and signs tall enough to be read from the deck.
Everything stands on y = 0 and looks along +z, the walls run along x."""
from city_west_kit import *
from city_flcity_river import rails, bulbs_, n_, NAVY, TEAL, CORAL, CREAM

rows, row = row, lambda n, a, b, panes=None, **o: [dict(v, n=panes) if panes else v for v in rows(n, a, b, **o)]


def box_(w, d, h, front, others=(), kind='concrete', col=0xd8d2c4, tint=0, wins=None):
    """Four walls: the front from a list of openings, the sides and the back plain or with a row of windows."""
    facade(-w / 2, w / 2, 0, h, list(front), kind, col, tint)
    for q in 'lrk':
        with side(q, w, d): e = d if q != 'k' else w; facade(-e / 2, e / 2, 0, h, wins(e) if wins else [], kind, col, tint)


def flat_roof(w, d, h, col=0xb9b5aa, lip=.7, wall=('concrete', 0xd8d2c4), acs=3, tint=0):
    parapet(-w / 2, w / 2, -d, 0, h, lip, .25, wall[0], wall[1], WHITE, col, tint)
    if lv(): [ac(-w / 2 + w * (i + .7) / (acs + .4), h, -d * (.4 + .25 * (i % 2)), 1.8, 1.2, 1.6) for i in range(acs)]


# ---------------------------------------------------------------- sound walls

def wall_(relief):
    L, H = 12, 5.2; C = 0xd9c4a0
    bx(-L / 2, L / 2, 0, H, -.12, .12, 'concrete', C, 'b', tint=1); slab(-L / 2 - .02, L / 2 + .02, H, H + .22, -.24, .24, 'concrete', shade(C, 1.08), .04, tint=1)
    for x in (-L / 2, 0): slab(x - .28, x + .28, 0, H + .42, -.3, .3, 'concrete', shade(C, .94), .04, 'b', tint=1)
    for s in (1, -1):
        with at(0, 0, 0, 0 if s > 0 else PI): bx(-L / 2, L / 2, 0, .55, .12, .2, 'concrete', shade(C, .86), 'bk', tint=1); lv() and bx(-L / 2, L / 2, 4.35, 4.6, .12, .17, 'concrete', shade(C, .9), 'bk', tint=1); lv() and relief()


@model('swall_a', reach=.6)
def swall_a():
    """Twelve metres of sound wall with herons and reeds cast into it."""
    def heron(x, s=1):
        with at(x, .6, .12, s=1):
            R = lambda P, w=.05: [bx(min(a[0], b[0]) - w, max(a[0], b[0]) + w, min(a[1], b[1]), max(a[1], b[1]), 0, .06, 'concrete', 0xefe2c6, 'k', tint=1) for a, b in zip(P, P[1:])]
            for v in ([(.0, 1.4), (-.5 * s, 1.75), (-.75 * s, 2.25), (.05 * s, 2.2), (.55 * s, 1.95), (.35 * s, 1.55)], [(.42 * s, 1.95), (.56 * s, 2.0), (.42 * s, 2.7), (.62 * s, 3.1), (.5 * s, 3.25), (.28 * s, 3.05), (.26 * s, 2.7)], [(.5 * s, 3.25), (.62 * s, 3.1), (1.15 * s, 3.02)]): poly([p for p in (v if s > 0 else v[::-1])][::-1], 0, .08, 'concrete', 0xf1e6cc, tint=1)
            R([(.0, 0), (.0, 1.45)], .035); R([(.2 * s, 0), (.2 * s, 1.45)], .035)
    def r():
        heron(-3.6, 1); heron(2.2, -1)
        for x in np.arange(-5.4, 5.6, .55 if lv() == 2 else 1.1): h = 1.0 + 1.6 * abs(math.sin(x * 2.7)); abs(x + 3.4) > .9 and abs(x - 2.0) > .9 and abs(x) > .4 and bx(x - .04, x + .04, .6, .6 + h, .12, .17, 'concrete', 0xefe2c6, 'k', tint=1)
    wall_(r)


@model('swall_b', reach=.6)
def swall_b():
    """The same with a wave and a sun."""
    def r():
        for j, (y, a) in enumerate(((1.3, .28), (1.9, .34), (2.5, .28)) if lv() == 2 else ((1.7, .34),)):
            X = np.linspace(-5.7, 5.7, n_(38, 16, 2)); Y = [y + a * math.sin(x * 2.2 + j) for x in X]
            for a_, b_, c, d in zip(X, X[1:], Y, Y[1:]): qd((a_, c - .09, .19), (b_, d - .09, .19), (b_, d + .09, .19), (a_, c + .09, .19), 'concrete', 0xefe2c6, tint=1)
        k = n_(16, 9, 5); poly([(3 + math.cos(t) * .75, 3.35 + math.sin(t) * .75) for t in np.arange(k) / k * TAU], .12, .2, 'concrete', 0xf4e2b4, tint=1)
        if lv() == 2: [rod((3 + math.cos(t) * .9, 3.35 + math.sin(t) * .9, .17), (3 + math.cos(t) * 1.25, 3.35 + math.sin(t) * 1.25, .17), .04, 'concrete', 0xf4e2b4, 4, tint=1) for t in np.arange(12) / 12 * TAU if math.sin(t) > -.8]
    wall_(r)


@model('vine', leaf=True, reach=.6)
def vine():
    """Creeper over the top of a sound wall, five metres of it, in flower."""
    r = np.random.default_rng(7)
    if lv() == 0:
        for x, y, w, h in ((-1.4, 2.7, 2.2, 5.0), (.9, 3.4, 2.4, 3.8)): qd((x - w / 2, y - h / 2, .22), (x + w / 2, y - h / 2, .22), (x + w / 2, y + h / 2, .22), (x - w / 2, y + h / 2, .22), 'leaf', 0x4d7a34); qd((x + w / 2, y - h / 2, -.22), (x - w / 2, y - h / 2, -.22), (x - w / 2, y + h / 2, -.22), (x + w / 2, y + h / 2, -.22), 'leaf', 0x4d7a34)
        return
    for i in range(330 if lv() == 2 else 84):  # leaves lie on the wall like shingles, thick at the top, in tongues below
        x = r.normal(0, 1.35); tongue = 1.2 + 1.5 * abs(math.sin(x * 1.9 + .6)) * math.exp(-x * x / 5); y = max(.6, 5.55 - abs(r.normal(0, 1)) * tongue); s = r.uniform(.15, .27) * (1 if lv() == 2 else 1.8); f = 1 if r.random() < .6 else -1; z = f * r.uniform(.2, .36) if y < 5.2 else r.uniform(-.38, .38)
        a = -PI / 2 + r.normal(0, .7); c, d = math.cos(a), math.sin(a); w = s * .5; bloom = r.random() < .2; col = (0xf05ab0, 0xe8409a)[i % 2] if bloom else (0x5f9440, 0x6fa648, 0x4d8236)[i % 3]; w = s * .7 if bloom else w
        qd((x - c * s, y - d * s, z), (x + d * w, y - c * w, z + f * .05), (x + c * s, y + d * s, z + f * .02), (x - d * w, y + c * w, z + f * .05), 'fabric' if bloom else 'leaf', col, both=True, sway=.08)


# ---------------------------------------------------------------- the railway

@model('track', reach=.5)
def track():
    """Twenty metres of ballast and rails."""
    V = [(x, y, z) for z in (-10, 10) for x, y in ((-2.9, -.05), (-1.75, .28), (1.75, .28), (2.9, -.05))]; face('stone', 0x9a9184, V, [(1, 0, 4, 5), (2, 1, 5, 6), (3, 2, 6, 7)]); rails(20, .0)


def body(L, w, prof, col, z=0):
    """A car body from a profile (x, y) from the left sill over the roof to the right sill; col: one colour a face."""
    m = len(prof)
    for i in range(m - 1): (x0, y0), (x1, y1) = prof[i], prof[i + 1]; k, c = col[i] if isinstance(col[i], tuple) else ('paint', col[i]); qd((x0, y0, L / 2), (x0, y0, -L / 2), (x1, y1, -L / 2), (x1, y1, L / 2), k, c, uv=(0, 0, round(L / 1.9), 1) if k == 'room' else None)
    for s in (1, -1): V = [(x, y, s * L / 2) for x, y in prof]; face('paint', WHITE, V, [tuple(range(m))[::-1] if s > 0 else tuple(range(m))])


def bogie(z, r=.46):
    bx(-1.15, 1.15, .75, 1.15, z - 1.6, z + 1.6, 'metal', 0x33363a)
    for dz in (-1.1, 1.1):
        for x in (-.78, .78):
            if lv():
                with at(x, .52 + r, z + dz, 0, 0, PI / 2): turn([(r, -.07), (r, .07)], n_(14, 8, 5), 'metal', 0x6a6660, cap='tb')
    if lv() == 0: bx(-.9, .9, .52, .8, z - 1.5, z + 1.5, 'metal', 0x33363a)


SEA_, SUN_ = 0x1d8f9c, 0xf2a03c  # the colours of the line


@model('coach', reach=1.0)
def coach():
    """A two-deck coach of the Seabreeze line, 25 metres. The rails' tops are at y = 0.52."""
    L, w = 25, 1.5; P = [(-w + .1, .95), (-w, 1.1), (-w, 1.55), (-w, 2.35), (-w, 2.85), (-w, 3.65), (-w + .05, 4.3), (-w + .5, 4.85), (w - .5, 4.85), (w - .05, 4.3), (w, 3.65), (w, 2.85), (w, 2.35), (w, 1.55), (w, 1.1), (w - .1, .95)]; g = ('room', 0x10181c)
    body(L, w, P, [0x3a3f44, SEA_, g, WHITE, g, WHITE, 0xd8dcde, 0xc8ccce, 0xd8dcde, WHITE, g, WHITE, g, SEA_, 0x3a3f44]); qd((-w + .1, .95, -L / 2), (-w + .1, .95, L / 2), (w - .1, .95, L / 2), (w - .1, .95, -L / 2), 'metal', 0x33363a); [bogie(z) for z in (-9, 9)]
    if lv():
        for s in (-1, 1):
            for z in (-7, 7): bx(s * (w + .01) - .03, s * (w + .01) + .03, 1.05, 3.2, z - .85, z + .85, 'paint', SUN_); [bx(s * (w + .03) - .03, s * (w + .03) + .03, 1.7, 2.9, z + e - .28, z + e + .28, 'glass', 0x26323c) for e in (-.4, .4)]
            words('SEABREEZE', .42, 'paint', SEA_, s * (w + .02), 2.6, 0, .02, s * PI / 2); lv() == 2 and [bx(s * (w + .01) - .02, s * (w + .01) + .02, a, b, z - .07, z + .07, 'paint', WHITE) for z in np.arange(-11.4, 11.5, 1.9) for a, b in ((1.55, 2.35), (2.85, 3.65))]
        bx(-.6, .6, 1.3, 3.9, L / 2, L / 2 + .45, 'rubber', 0x24262a); [cb(0, 4.85, z, 1.7, .25, 2.6, 'metal', 0xb4b8ba) for z in (-8, 0, 8)]
    [cb(s * 1.1, 1.25, -L / 2 - .02, .2, .2, .06, 'neon', 0xff2a1e) for s in (-1, 1)]


@model('loco', reach=1.0)
def loco():
    """The engine that pulls it, nose towards +z."""
    L, w = 19.5, 1.5; Z = -1.4; P = [(-w, 1.0), (-w, 1.9), (-w, 3.6), (-w + .35, 4.35), (w - .35, 4.35), (w, 3.6), (w, 1.9), (w, 1.0)]
    with at(0, 0, Z): body(L - 2.8, w, P, [SEA_, WHITE, SEA_, 0x7a8084, SEA_, WHITE, SEA_]); qd((-w, 1.0, -8), (-w, 1.0, 8), (w, 1.0, 8), (w, 1.0, -8), 'metal', 0x33363a)
    A, B = [(x, y, 6.95) for x, y in P], [(x * .94, y, z) for (x, _), y, z in zip(P, (.75, 1.8, 2.7, 3.95, 3.95, 2.7, 1.8, .75), (9.7, 9.9, 9.3, 7.6, 7.6, 9.3, 9.9, 9.7))]; V = A + B; m = 8; cs = [SEA_, SUN_, WHITE, 0x7a8084, WHITE, SUN_, SEA_]
    for i in range(7): face('paint', cs[i], V, [(m + i, i, i + 1, m + i + 1)])
    face('paint', SUN_, [B[i] for i in (0, 1, 6, 7)], [(3, 2, 1, 0)][::1]); face('paint', WHITE, [B[i] for i in (1, 2, 5, 6)], [(3, 2, 1, 0)]); face('glass', 0x18222a, [B[i] for i in (2, 3, 4, 5)], [(3, 2, 1, 0)]); [cb(s * .8, 1.95, 9.75, .5, .28, .2, 'lamp', 0xfff4d8) for s in (-1, 1)]; [cb(s * 1.05, 1.35, 9.85, .22, .16, .1, 'neon', 0xff3a2a) for s in (-1, 1)]; [bogie(z, .5) for z in (-6.4, 5.4)]; bx(-1.2, 1.2, .55, .95, 8.6, 9.9, 'metal', 0x33363a)
    if lv():
        [bx(s * w - .03, s * w + .03, 2.3, 3.3, a, a + 2.2, 'metal', 0x4a4f54) for s in (-1, 1) for a in (-8, -4.4, -.8)]; [cyl(0, z, 4.35, 4.55, .7, n_(14, 8, 5), 'metal', 0x4a4f54) for z in (-7, -4.6, -2.2)]; [bx(s * (w + .01) - .03, s * (w + .01) + .03, 2.4, 3.4, 5.6, 6.8, 'glass', 0x18222a) for s in (-1, 1)]; words('SEABREEZE RAIL', .55, 'paint', SEA_, w + .02, 2.9, 3.2, .02, PI / 2); words('SEABREEZE RAIL', .55, 'paint', SEA_, -w - .02, 2.9, 3.2, .02, -PI / 2); cb(0, 1.0, -9.6, .7, .6, .5, 'metal', 0x33363a)
    bx(-1.2, 1.2, .9, 1.9, 5, 5.4, 'metal', 0x33363a) if lv() else None


@model('stop', reach=1.0)
def stop():
    """Thirty metres of station: platform, wing roof, benches. The track lies along x at z = +3.6."""
    L = 30; bx(-L / 2, L / 2, 0, 1.15, -3.2, 1.9, 'concrete', 0xcfc9bc); bx(-L / 2, L / 2, 1.15, 1.17, 1.3, 1.85, 'paint', 0xf0c030, 'b'); C = 0xf3efe6
    for x in np.linspace(-12, 12, n_(5, 5, 3)): rod((x, 1.15, -1.6), (x, 5.0, -.6), .16, 'metal', SEA_, n_(8, 5, 4)); lv() and rod((x, 3.4, -1.15), (x, 5.2, 1.2), .08, 'metal', SEA_, 5)
    V = [(x, y, z) for x in (-L / 2 + 1, L / 2 - 1) for y, z in ((5.6, 2.2), (5.05, -.6), (5.5, -3.4), (5.65, -3.4), (5.22, -.6), (5.75, 2.2))]; face('metal', C, V, [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)] + [tuple(range(6))[::-1], tuple(range(6, 12))]); bx(-L / 2 + 1, L / 2 - 1, 5.5, 5.78, 2.18, 2.26, 'neon', 0x46e6d6)
    if lv():
        for x in (-9, -3, 3, 9): bx(x - .9, x + .9, 1.55, 1.62, -1.2, -.7, 'metal', 0x8a9094); bx(x - .9, x + .9, 1.6, 2.1, -1.24, -1.18, 'metal', 0x8a9094); [cb(x + e, 1.15, -.95, .06, .42, .4, 'metal', 0x4a4f54) for e in (-.8, .8)]; cb(x, 5.0, .4, 1.8, .08, .2, 'lamp', 0xeaf6ff)
        railing((-L / 2, 1.15, -3.1), (L / 2, 1.15, -3.1), 1.1, 0x4a4f54, .3); [(slab(x - 2.3, x + 2.3, 3.6, 4.2, -.14, .14, 'paint', SEA_, .03), words('RIVERSIDE', .4, 'paint', WHITE, x, 3.76, .15, .02), words('RIVERSIDE', .4, 'paint', WHITE, x, 3.76, -.15, .02, PI), [rod((x + e, 4.2, 0), (x + e, 5.3, 0), .03, 'metal', 0x8a9094, 4) for e in (-1.8, 1.8)]) for x in (-6, 6)]; slab(12.4, 13.3, 1.15, 3.0, -2.6, -2.0, 'paint', SEA_, .05); cb(12.85, 2.1, -1.99, .55, .5, .05, 'neon', 0x9fe8ff)


@model('signal_rail', reach=.5)
def signal_rail(): cyl(0, 0, 0, 6.2, .1, n_(8, 5, 4), 'metal', 0x9aa0a4); slab(-.35, .35, 4.6, 6.4, .05, .3, 'metal', 0x1c1e22, .05); [turn_z(0, y, .33, .13, c) for y, c in ((6.0, 0x2f5a3a), (5.5, 0x5a4a20), (5.0, 0xff3020))]; bx(-.6, .6, 0, 1.4, -.6, .5, 'metal', 0xb8bcc0)


def turn_z(x, y, z, r, c):
    k = n_(12, 8, 5); face('neon' if c > 0xf00000 else 'glass', c, [(x + math.cos(a) * r, y + math.sin(a) * r, z) for a in np.arange(k) / k * TAU], [tuple(range(k))])


# ---------------------------------------------------------------- sheds and yards

@model('shed_a', reach=1.4)
def shed_a():
    """A long tilt-up warehouse with eight docks and a glass corner."""
    w, d, h = 58, 32, 9.5; C = 0xe6e0d2; it = [dict(x=-25 + i * 5.2, y=1.1, w=3.0, h=3.2, k='roll') for i in range(8)] + [dict(x=22.5, y=.2, w=10, h=7.4, k='shop', n=(5, 1), bays=(4, 2), transom=3.6, frame=0x2c3036)]
    box_(w, d, h, it, col=C, tint=1, wins=lambda e: row(max(2, int(e / 8)), -e / 2, e / 2, y=6.8, w=3, h=1, k='grid', panes=(4, 1), frame=0x4a5056)); flat_roof(w, d, h, acs=6, wall=('concrete', C), tint=1); bx(-w / 2, 16, 7.4, 8.3, 0, .06, 'paint', 0x2f7f98, 'k'); slab(16.4, 29, 7.9, 8.4, 0, 2.2, 'metal', 0x2f7f98, .03, 'k')
    if lv(): [(bx(-25 + i * 5.2 + s * 1.75 - .16, -25 + i * 5.2 + s * 1.75 + .16, .3, 1.2, 0, .3, 'rubber', 0x24262a)) for i in range(8) for s in (-1, 1)]; [slab(-25 + i * 5.2 - 1.9, -25 + i * 5.2 + 1.9, 4.6, 4.75, 0, 1.4, 'metal', 0x8a9094, .02, 'k') for i in range(8)]; [cb(-22.4 + i * 10.4, 6.2, .2, .5, .25, .4, 'lamp', 0xffe8c0) for i in range(4)]
    words('TIDEWAY FREIGHT', 1.5, 'neon', 0xffffff, -8, h - .1, .1, .14, far=True) if False else words('TIDEWAY FREIGHT', .72, 'paint', WHITE, -6, 7.52, .07, .06, far=True)


@model('shed_b', reach=1.4)
def shed_b():
    """An older one with a saw-tooth roof and brick below."""
    w, d, h = 44, 28, 6.2; n = 5; m = 0x8fa6a0; box_(w, d, h, row(3, -20, 8, y=.1, w=4.2, h=4.4, k='roll') + row(4, 8, 21, y=1.4, w=2.2, h=2.2, k='grid', panes=(4, 4), frame=0x3f4a48), 'lr', 'brick', 0xb8705a, wins=lambda e: row(max(2, int(e / 6)), -e / 2, e / 2, y=2.2, w=3, h=2, k='grid', panes=(5, 3), frame=0x3f4a48))
    b = w / n
    for i in range(n):
        x = -w / 2 + b * i; qd((x, h, .3), (x + b, h + 3.2, .3), (x + b, h + 3.2, -d - .3), (x, h, -d - .3), 'metal', m); qd((x + b, h, 0), (x + b, h, -d), (x + b, h + 3.2, -d), (x + b, h + 3.2, 0), 'room', 0x10181c, uv=(0, 0, 9, 1)); face('metal', shade(m, .85), [(x, h, 0), (x + b, h, 0), (x + b, h + 3.2, 0)], [(0, 1, 2)]); face('metal', shade(m, .85), [(x, h, -d), (x + b, h, -d), (x + b, h + 3.2, -d)], [(2, 1, 0)]); lv() and cyl(x + b * .5, -d * .5, h + 1.4, h + 3.6, .5, n_(10, 7, 5), 'metal', 0xb0b6b8)
    words('NEW RIVER CORDAGE', 1.0, 'paint', CREAM, -4, 5.0, .06, .08, far=True)


@model('shed_c', reach=1.4)
def shed_c():
    """Four workshops under one metal roof, each with its own colour of door."""
    w, d, h = 40, 18, 6.0; C = 0xd2d6d0; box_(w, d, h, [dict(x=-15 + i * 10 - 1.6, y=.05, w=4.4, h=4.2, k='roll', dc=(0xd8653e, 0x2f8f9a, 0xe0b040, 0x4a6fa8)[i]) for i in range(4)] + [dict(x=-15 + i * 10 + 3, y=.05, w=1.0, h=2.2, k='door', dc=(0xd8653e, 0x2f8f9a, 0xe0b040, 0x4a6fa8)[i]) for i in range(4)], kind='metal', col=C, tint=1); gable(-w / 2, w / 2, -d, 0, h, 2.4, .5, 0xb8c0be, kind='metal', wall=('metal', C))
    for i, (s, c) in enumerate((('MARINE GLASS', 0xd8653e), ('RIVER TILE', 0x2f8f9a), ('SUNNY BRAKES', 0xe0b040), ('BAY UPHOLSTERY', 0x4a6fa8))): slab(-15 + i * 10 - 4, -15 + i * 10 + 4, 4.7, 5.6, .02, .2, 'paint', c, .03, 'k'); words(s, .55, 'neon', 0xffffff, -15 + i * 10, 4.88, .2, .05)
    if lv(): [heap(-15 + i * 10 + 4.4, 0, 1.4, 1.2, 1.2, 'melons', i) if False else cb(-15 + i * 10 + 4.4, 0, 1.0, .9, 1.0, .9, 'wood', 0xa8814e) for i in range(4)]


@model('selfstore', reach=1.4)
def selfstore():
    """Three floors of orange doors behind glass: self-storage."""
    w, d, h = 42, 26, 11.5; OR = 0xee7d2b; it = [dict(x=-13, y=.2, w=14, h=10.4, k='shop', n=(5, 1), bays=(5, 3), transom=7, frame=0x2c3036)] + [dict(x=x, y=y, w=2.6, h=2.4, k='roll', dc=OR) for x in (0, 4, 8, 12, 16) for y in (.05, 4.0, 7.8)]
    box_(w, d, h, it, col=0xeee8da); flat_roof(w, d, h, acs=4); slab(-21.6, -4.6, h - .4, h + 1.8, -.4, .5, 'paint', OR, .05); words('STOW-A-WAY', 1.5, 'neon', 0xffffff, -13, h - .05, .52, .1, far=True); lv() and [bx(-1.6, 18, y, y + .35, 0, .5, 'paint', OR, 'k') for y in (3.3, 7.1)]; [slab(-20 + i * 3.5 + 0, -19.6 + i * 3.5, .2, 10.6, -.1, .3, 'paint', OR, .03) for i in range(5)] if lv() else None


@model('stacks', reach=1.2)
def stacks():
    """Shipping containers, three high."""
    cols = (0xb8452e, 0x2f6f9a, 0x3f8a5a, 0xe0a030, 0x8a8f94, 0x7a3f6a, 0x2a8f94)
    for i in range(3):
        for j in range((3, 2, 3)[i]):
            for k in range(2):
                x, z = -6.4 + k * 12.6, -2.7 * i; y = j * 2.6; c = cols[(i * 5 + j * 3 + k * 2) % 7]; 
                if (i, j, k) == (1, 1, 1): continue
                bx(x - 6.05, x + 6.05, y, y + 2.55, z - 1.2, z + 1.2, 'metal', c, 'b')
                if lv(): [bx(x - 6.0 + e * (.6 if lv() == 2 else 1.7), x - 5.75 + e * (.6 if lv() == 2 else 1.7), y + .15, y + 2.4, s * 1.2 - .03, s * 1.2 + .03, 'metal', shade(c, .82), 'tb') for e in range(20 if lv() == 2 else 7) for s in (-1, 1)]; [bx(x + s * 6.06 - .03, x + s * 6.06 + .03, y + .1, y + 2.45, z + e - .05, z + e + .05, 'chrome', 0xc0c4c6) for s in (-1, 1) for e in (-.5, .5)]


# ---------------------------------------------------------------- places with a sign

@model('dealer_a', reach=1.4)
def dealer_a():
    """A car dealer: a glass hall under a floating white roof."""
    w, d, h = 34, 18, 6.6; facade(-w / 2, w / 2, 0, h, [dict(x=0, y=.15, w=w - 1, h=h - 1.1, k='shop', n=(12, 1), bays=(9, 1), transom=0, frame=0xdfe3e6)], 'paint', WHITE)
    for q in 'lrk':
        with side(q, w, d): e = d if q != 'k' else w; facade(-e / 2, e / 2, 0, h, [dict(x=e / 2 - 5, y=.15, w=8, h=h - 1.1, k='shop', n=(3, 1), bays=(3, 1), transom=0, frame=0xdfe3e6)] if q == 'l' else [dict(x=-e / 2 + 5, y=.15, w=8, h=h - 1.1, k='shop', n=(3, 1), bays=(3, 1), transom=0, frame=0xdfe3e6)] if q == 'r' else row(4, -14, 14, y=.05, w=3.4, h=3.6, k='roll'), 'paint', WHITE)
    plan([(-w / 2 - 2, 5), (w / 2 + 2, 3), (w / 2 + 2, -d - .5), (-w / 2 - 2, -d - .5)], h, h + .7, 'paint', WHITE); qd((-w / 2 - 2, h + .15, 5.02), (w / 2 + 2, h + .15, 3.02), (w / 2 + 2, h + .45, 3.02), (-w / 2 - 2, h + .45, 5.02), 'neon', 0x4ab8ff); [cyl(x, 3.0, 0, h, .16, n_(9, 6, 4), 'metal', 0xdfe3e6) for x in (-15, -5, 5, 15)]
    slab(-7, 7, h + .7, h + 2.7, -1, -.6, 'paint', NAVY, .06); words('CORALITA MOTORS', 1.0, 'neon', 0xffffff, 0, h + 1.15, -.58, .1, far=True); lv() and [cb(x, h - .1, 2, .4, .08, .4, 'lamp', 0xf2f8ff, 't') for x in np.arange(-15, 16, 5)]


@model('dealer_b', reach=1.4)
def dealer_b():
    """The used-car lot: a small office on stilts, a giant key, a string of bulbs."""
    with at(0, 0, 0): facade(-7, 7, 0, 4.2, [dict(x=-2, y=.2, w=8, h=3, k='shop', n=(4, 1), bays=(3, 1), frame=0x2c3036), dict(x=4.6, w=1.1, h=2.3, k='glassdoor')], 'plaster', 0xf2c84a)
    for q in 'lrk':
        with side(q, 14, 8): e = 8 if q != 'k' else 14; facade(-e / 2, e / 2, 0, 4.2, [], 'plaster', 0xf2c84a)
    V = [(-9, 4.2, 3), (9, 5.4, 3), (9, 5.4, -9), (-9, 4.2, -9)]; face('metal', 0xd8453a, V + [(x, y + .35, z) for x, y, z in V], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]); words('SUNNY SAM', 1.7, 'neon', 0xffe060, 0, 5.75, 1.6, .2, far=True); words('USED CARS', .8, 'neon', 0xffffff, 0, 4.75, 3.02, .08); [rod((s * 8.6, 0, 2.6), (s * 8.6, 4.2 if s < 0 else 5.3, 2.6), .08, 'metal', WHITE, 5) for s in (-1, 1)]
    if lv(): [rod((x, 0, 14), (x, 6.5, 14), .07, 'metal', 0xc8ccd0, 5) for x in (-16, 0, 16)]; [bulbs_(p, q_, 18, .9) for p, q_ in (((-8.6, 4.5, 2.8), (-16, 6.5, 14)), ((-16, 6.5, 14), (0, 6.5, 14)), ((0, 6.5, 14), (16, 6.5, 14)), ((16, 6.5, 14), (8.8, 5.6, 2.8)))]


@model('flags', leaf=True, reach=.9)
def flags():
    """Three tall masts with feather flags, for in front of a dealer."""
    for x, c in ((-5, 0xe8483a), (0, 0xf3efe6), (5, 0x2f7fc0)):
        rod((x, 0, 0), (x, 9.5, 0), .06, 'metal', 0xd8dcde, n_(6, 5, 3), .03); k = n_(8, 4, 2)
        for i in range(k): y0, y1 = 9.3 - 2.6 * i / k, 9.3 - 2.6 * (i + 1) / k; f = lambda y: 3.6 + .15 * math.sin(y * 3); qd((x + .05, y1, 0), (x + f(y1), y1 - .2, .25 * math.sin(y1 * 2)), (x + f(y0), y0 - .2, .25 * math.sin(y0 * 2)), (x + .05, y0, 0), 'fabric', c if i % 4 else WHITE if c != 0xf3efe6 else 0xe8a03a, both=True, sway=.55)


@model('motel_a', reach=1.3)
def motel_a():
    """A two-storey motel with outside galleries, turquoise doors and a zigzag roof over the office."""
    w, d, h = 46, 9, 6.2; C = 0xf6ead2; D = 0x2aa6a4; it = []
    for i in range(10):
        x = -w / 2 + w / 10 * (i + .5)
        for y in (.15, 3.15): it += [dict(x=x - 1.1, y=y, w=.95, h=2.1, k='door', dc=(D, CORAL)[i % 2]), dict(x=x + .8, y=y + .7, w=1.7, h=1.3, k='slide', frame=WHITE)]
    box_(w, d, h, it, kind='plaster', col=C, tint=1, wins=lambda e: row(max(2, int(e / 4.6)), -e / 2, e / 2, y=1.7, w=.8, h=.6, k='sash') + row(max(2, int(e / 4.6)), -e / 2, e / 2, y=4.7, w=.8, h=.6, k='sash')); slab(-w / 2 - .3, w / 2 + .3, 2.9, 3.12, -.02, 1.7, 'concrete', 0xe8e2d4, .02, 'k'); slab(-w / 2 - .6, w / 2 + .6, h, h + .3, -d - .4, 2.2, 'concrete', WHITE, .03); bx(-w / 2, w / 2, 0, .14, 0, 1.7, 'concrete', 0xcfc8ba, 'bk'); bx(-w / 2 - .6, w / 2 + .6, h + .04, h + .2, 2.2, 2.26, 'neon', 0xff6fae)
    if lv(): [rod((x, 0, 1.6), (x, h, 1.6), .06, 'metal', WHITE, 5) for x in np.linspace(-w / 2, w / 2, 11)]; railing((-w / 2, 3.12, 1.62), (w / 2, 3.12, 1.62), 1.0, D, .2); [cb(-w / 2 + w / 10 * (i + .5) - .2, y, .12, .2, .28, .2, 'lamp', 0xffdca0) for i in range(10) for y in (2.0, 5.0)]; [ac(-w / 2 + w / 10 * (i + .5) + .8, y, .05, .9, .4, .3) for i in range(10) for y in (.35, 3.35)] if lv() == 2 else None
    with at(w / 2 + 6, 0, 1.5):  # the office
        facade(-5, 5, 0, 3.6, [dict(x=0, y=.1, w=9, h=3.0, k='shop', n=(5, 1), bays=(3, 1), frame=WHITE)], 'plaster', C); [bx(s * 5 - .1, s * 5 + .1, 0, 3.6, -8, 0, 'plaster', C) for s in (-1, 1)]; bx(-5, 5, 0, 3.6, -8.1, -8, 'plaster', C); k = 6; Z = [(-6.5 + 13 * i / k, 3.6 + (1.3 if i % 2 else 0)) for i in range(k + 1)]
        for (a, b), (c, e) in zip(Z, Z[1:]): qd((a, b, 2.5), (c, e, 2.5), (c, e, -8.6), (a, b, -8.6), 'paint', CORAL, both=True); qd((a, b, 2.52), (c, e, 2.52), (c, e + .22, 2.52), (a, b + .22, 2.52), 'neon', 0xffc84a)


@model('motel_b', reach=1.3)
def motel_b():
    """Four floors of rooms and a drive-in canopy: the kind that stands at every exit."""
    w, d, h = 40, 15, 13.6; C, T = 0xefe2c8, 0xc87a4a; it = [dict(x=x, y=y + 3.4 * j, w=1.9, h=1.5, k='slide', frame=0x4a4f54) for j in range(4) for x in np.linspace(-17.6, 17.6, 9) for y in (1.0,) if not (j == 0 and abs(x) < 6)] + [dict(x=0, y=.1, w=9, h=2.8, k='shop', n=(4, 1), bays=(3, 1), frame=0x2c3036)]
    box_(w, d, h, it, kind='plaster', col=C, tint=1, wins=lambda e: [dict(x=x, y=1.0 + 3.4 * j, w=1.9, h=1.5, k='slide', frame=0x4a4f54) for j in range(4) for x in (np.linspace(-17.6, 17.6, 9) if e > 20 else (0,))]); flat_roof(w, d, h, wall=('plaster', C), acs=4, tint=1)
    for x in (-13, 13): slab(x - 3.6, x + 3.6, 0, h + 1.6, .02, .5, 'plaster', T, .04, 'k') if False else [slab(x + e - .35, x + e + .35, 0, h + 1.5, 0, .45, 'plaster', T, .03, 'k') for e in (-2.2, 2.2)]; slab(x - 3.4, x + 3.4, h + 1.0, h + 1.7, -1.6, .8, 'plaster', WHITE, .04)
    slab(-5.5, 5.5, 3.9, 4.6, .2, 7.5, 'plaster', T, .05); [slab(x - .35, x + .35, 0, 3.9, 6.4, 7.1, 'stone', 0xb8a88c, .03) for x in (-4.8, 4.8)]; bx(-5.5, 5.5, 4.0, 4.12, 7.5, 7.55, 'lamp', 0xffd9a0); words('PALMADORA INN', 1.5, 'neon', 0x5ae0b0, 0, h + .1, .3, .2, far=True); lv() and [cb(x, 3.84, z, .5, .06, .5, 'lamp', 0xfff0d0, 't') for x in (-2.4, 2.4) for z in (2.4, 5)]


def pylon(h): [cyl(x, 0, 0, h, .42 if h > 15 else .3, n_(12, 7, 5), 'metal', 0xd4d8da) for x in (-1.5, 1.5)]


@model('pylon_a', reach=1.6)
def pylon_a():
    """A motel sign on two legs, high enough for the deck."""
    pylon(22); slab(-5.2, 5.2, 17, 22.6, -.45, .45, 'paint', 0x1f8f94, .12); k = n_(20, 12, 7); S = 0xffc23c
    for s in (0, PI):
        with at(0, 0, 0, s): poly([(math.cos(a) * 2.2 - 2.4, 21.6 + max(-.4, math.sin(a) * 2.2)) for a in np.arange(k) / k * TAU], .46, .6, 'neon', S); [rod((-2.4 + math.cos(a) * 2.5, 21.6 + math.sin(a) * 2.5, .5), (-2.4 + math.cos(a) * 3.3, 21.6 + math.sin(a) * 3.3, .5), .1, 'neon', S, 4) for a in np.linspace(.2, PI - .2, 7)]; words('PALMADORA', 1.5, 'neon', 0xffffff, 0, 19.1, .46, .12, far=True); words('INN  POOL', 1.15, 'neon', 0xff7ab0, 0, 17.4, .46, .1, far=True)
    slab(-3.6, 3.6, 15.1, 16.6, -.3, .3, 'paint', WHITE, .06); [words('VACANCY', .95, 'neon', 0xff3a4a, 0, 15.4, s * .31, .06, 0 if s > 0 else PI, far=True) for s in (1, -1)]


@model('pylon_b', reach=1.6)
def pylon_b():
    """A dealer's tower: a blue blade with a ring of light."""
    slab(-1.7, 1.7, 0, 20, -.5, .5, 'paint', NAVY, .1); k = n_(28, 14, 8); [pipe([(math.cos(a) * r, 21.5 + math.sin(a) * r, 0) for a in np.arange(k) / k * TAU], t, m, c, n_(6, 4, 3), closed=True) for r, t, m, c in ((3.2, .3, 'neon', 0x4ab8ff), (2.5, .16, 'paint', WHITE))]
    for s in (0, PI):
        with at(0, 0, 0, s): words('CM', 2.4, 'neon', 0xffffff, 0, 20.4, .0, .14, far=True); [words(c, 1.35, 'neon', 0xffffff, 0, 16 - i * 1.75, .51, .08, far=True) for i, c in enumerate('MOTORS')]


@model('hoarding', reach=1.4)
def hoarding():
    """The frame of a billboard tall enough to be read from the raised road: one leg, a face of 15 x 5 metres in front at z = 0.42, middle at y = 21."""
    cyl(0, -1.0, 0, 18.4, .62, n_(16, 9, 6), 'metal', 0x8f979b, .5); bx(-7.2, 7.2, 18.0, 18.4, -1.3, -.7, 'metal', 0x6a7276); slab(-7.75, 7.75, 18.3, 23.7, -.05, .36, 'metal', 0x4a5156, .05); slab(-7.75, 7.75, 18.3, 23.7, -2.3, -1.9, 'metal', 0x4a5156, .05); bx(-7.6, 7.6, 17.9, 18.0, .4, 1.5, 'metal', 0x6a7276)
    if lv(): [rod((x, 18.2, .4), (x, 18.0, 1.9), .05, 'metal', 0x6a7276, 4) for x in (-6, -2, 2, 6)]; [cb(x, 17.95, 1.95, .7, .2, .3, 'lamp', 0xfff6e0) for x in (-6, -2, 2, 6)]; railing((-7.6, 18.0, 1.5), (7.6, 18.0, 1.5), .9, 0x6a7276, .6); [rod((x, 19, -.1), (x, 23, -1.9), .06, 'metal', 0x6a7276, 4) for x in (-6, 0, 6)]
    if lv() == 2: [rod((-.65, y, -1.3), (-.65, y, -.7), .025, 'metal', 0x6a7276, 3) for y in np.arange(3, 18, .5)]


@model('fuel', reach=1.3)
def fuel():
    """A petrol station: canopy, four pumps, a shop behind."""
    A = 0xe8503a; slab(-11, 11, 5.2, 6.3, 0, 12, 'paint', WHITE, .08); bx(-11.03, 11.03, 5.45, 5.75, -.03, 12.03, 'neon', A, 'tb'); [(cb(x, 0, z, .5, 5.2, .5, 'metal', 0xdfe3e6), slab(x - 2.1, x + 2.1, 0, .18, z - .6, z + .6, 'concrete', 0xc8c2b4, .03)) for x in (-6, 6) for z in (3, 9)]
    for x in (-6, 6):
        for z in (3, 9): [(slab(x + e - .45, x + e + .45, .18, 1.9, z - .3, z + .3, 'paint', A if e < 0 else WHITE, .06), cb(x + e, 1.3, z, .5, .35, .64, 'neon', 0x9fe8ff)) for e in (-1.3, 1.3)]
    if lv(): [cb(x, 5.14, z, 1.0, .06, 1.0, 'lamp', 0xf6fbff, 't') for x in (-8, -3, 3, 8) for z in (3, 9)]
    else: bx(-9, 9, 5.12, 5.18, 2, 10, 'lamp', 0xc8d0d4, 't')
    with at(0, 0, -5): box_(20, 9, 4.2, [dict(x=0, y=.1, w=15, h=3, k='shop', n=(7, 1), bays=(5, 1), frame=0x2c3036)], kind='plaster', col=0xf1ead9); flat_roof(20, 9, 4.2, acs=2); slab(-10.1, 10.1, 3.4, 4.6, .02, .3, 'paint', A, .04, 'k'); words('SEAGRAPE FUEL', .75, 'neon', 0xffffff, 0, 3.6, .3, .06, far=True)
    with at(14, 0, 11): cb(0, 0, 0, .5, 9, .5, 'metal', 0xdfe3e6); slab(-1.9, 1.9, 5, 9.2, -.3, .3, 'paint', A, .08); [(words('SEAGRAPE', .62, 'neon', 0xffffff, 0, 8.2, s * .31, .05, 0 if s > 0 else PI, far=True), words('3.49', 1.0, 'neon', 0xffe060, 0, 6.8, s * .31, .05, 0 if s > 0 else PI, far=True), words('3.89', .9, 'neon', 0xffffff, 0, 5.4, s * .31, .05, 0 if s > 0 else PI, far=True)) for s in (1, -1)]


@model('diner', reach=1.1)
def diner():
    """A steel dining car with a neon clock."""
    w, d, h = 20, 7, 3.7; ST, R_ = 0xc6ccd0, 0xe0402e; P = [(0, 0), (0, h * .78), (-.5, h), (-d + .5, h), (-d, h * .78), (-d, 0)]; V = [(x, y + .5, z) for x in (-w / 2, w / 2) for z, y in P]; m = 6; face('chrome', ST, V, [(m + i, m + i + 1, i + 1, i) for i in range(m - 1)] + [tuple(range(m)), tuple(range(m, 2 * m))[::-1]]); bx(-w / 2 - .1, w / 2 + .1, 0, .55, -d - .1, .1, 'concrete', 0x8a857a)
    pane(-9.4, -1.3, 1.5, 2.9, .03, (6, 1), .1); pane(1.3, 9.4, 1.5, 2.9, .03, (6, 1), .5); lv() and [bars(a, b, 1.5, 2.9, .02, .1, 6, 1, .06, 'chrome', ST, .1) for a, b in ((-9.4, -1.3), (1.3, 9.4))]; [bx(-w / 2 - .02, w / 2 + .02, y, y + .14, .02, .08, 'neon', R_) for y in ((1.1, 3.2) if lv() else (3.2,))]; slab(-1.2, 1.2, .3, 3.6, 0, 1.6, 'chrome', ST, .1); cb(0, .5, 1.62, 1.1, 2.3, .06, 'glass', 0x3a4a50); step(-1.4, 1.4, 1.6, 2.4, .3)
    slab(-4.4, 4.4, 4.2, 5.9, -1.6, -1.2, 'paint', 0x23262c, .08); words("DOT'S DINER", 1.05, 'neon', 0xff5a7a, 0, 4.6, -1.18, .1, far=True); words("OPEN ALL NIGHT", .4, 'neon', 0x7ff0e2, 0, 4.0, .1, .05) if lv() else None


@model('walkup_a', reach=1.3)
def walkup_a():
    """Three floors of flats round an outside stair, painted like sherbet."""
    w, d, h = 26, 11, 9.8; it = []
    for j in range(3):
        y = .15 + j * 3.2; it += [dict(x=x, y=y + .8, w=1.9, h=1.4, k='jal', trim=WHITE) for x in (-10.6, -4.6, 4.6, 10.6)] + [dict(x=x, y=y, w=.95, h=2.1, k='door', dc=0x2f7f8c) for x in (-7.6, 7.6)]
    box_(w, d, h, it, kind='plaster', col=0xffffff, tint=1, wins=lambda e: [dict(x=x, y=.95 + 3.2 * j, w=1.2, h=1.3, k='jal', trim=WHITE) for j in range(3) for x in np.linspace(-e / 2 + 2.4, e / 2 - 2.4, 3)]); hip(-w / 2, w / 2, -d, 0, h, 2.4, .8, 0xd8d4c8); bx(-1.7, 1.7, 0, h, .0, .05, 'plaster', 0x6a6f74)
    for j in range(1, 3): slab(-9.6, 9.6, j * 3.2 - .1, j * 3.2 + .12, 0, 1.6, 'concrete', WHITE, .02, 'k'); lv() and railing((-9.6, j * 3.2 + .12, 1.55), (9.6, j * 3.2 + .12, 1.55), 1.0, WHITE, .2)
    if lv(): [cb(x, 0, 1.5, .18, h, .18, 'paint', WHITE) for x in (-9.5, -1.7, 1.7, 9.5)]; [[bx(-1.5 + .3 * i, -1.2 + .3 * i, j * 3.2 + i * .32, j * 3.2 + i * .32 + .08, 1.7, 2.9, 'concrete', 0xc8c2b6) for i in range(10)] for j in range(2)] if lv() == 2 else None; [ac(x, h - 9.8, -d - .8) for x in (-8, 0, 8)]; [cb(x, 2.4 + j * 3.2, .1, .2, .25, .2, 'lamp', 0xffdca0) for x in (-7, 7) for j in range(3)]


@model('walkup_b', reach=1.3)
def walkup_b():
    """Five newer floors: white frames, wooden slats, glass balconies."""
    w, d, n, fh = 30, 13, 5, 3.2; h = n * fh; it = [dict(x=x, y=.1 + j * fh, w=3.4, h=2.5, k='glassdoor' if False else 'slide', n=(3, 1), bays=(2, 1), frame=0x3a4046) for j in range(n) for x in (-11.2, -3.8, 3.8, 11.2)]
    box_(w, d, h, it, kind='plaster', col=0xffffff, tint=1, wins=lambda e: [dict(x=x, y=.9 + j * fh, w=1.3, h=1.6, k='slide', frame=0x3a4046) for j in range(n) for x in np.linspace(-e / 2 + 2.4, e / 2 - 2.4, 3)]); flat_roof(w, d, h, wall=('plaster', 0xffffff), acs=4, tint=1)
    for i, x in enumerate((-11.2, -3.8, 3.8, 11.2)):
        for j in range(1, n):
            slab(x - 2.6, x + 2.6, j * fh - .12, j * fh + .1, 0, 1.6, 'concrete', WHITE, .02, 'k')
            if lv(): bx(x - 2.55, x + 2.55, j * fh + .15, j * fh + 1.1, 1.5, 1.54, 'glass', 0x9fc4c8); (i + j) % 3 == 0 and [bx(x - 2.5 + e * .32, x - 2.4 + e * .32, j * fh + .1, (j + 1) * fh - .12, 1.4, 1.5, 'wood', 0xa8713f) for e in range(6 if lv() == 2 else 3)]
        slab(x - 2.85, x - 2.6, 0, h + .5, 0, 1.75, 'plaster', WHITE, .03, 'k'); slab(x + 2.6, x + 2.85, 0, h + .5, 0, 1.75, 'plaster', WHITE, .03, 'k')


@model('chapel', reach=1.2)
def chapel():
    """A white mission church with a bell gable."""
    w, d, h = 12, 24, 7; C = 0xf6f0e2; box_(w, d, h, [dict(x=0, w=2.4, h=3.4, k='double', round=1, dc=0x6a4326)], kind='plaster', col=C, wins=lambda e: row(5, -e / 2 + 2, e / 2 - 2, y=2, w=1.1, h=2.8, k='round', trim=0xe0cfa8) if e > 14 else []); gable(-w / 2, w / 2, -d, 0, h, 3.2, .5, 0xb8593a, along='z', wall=('plaster', C))
    poly([(-6.6, 0), (6.6, 0), (6.6, 7.4), (5.2, 7.8), (4.2, 9.4), (2.3, 9.8), (2.3, 13.2), (1.2, 14.4), (0, 14.9), (-1.2, 14.4), (-2.3, 13.2), (-2.3, 9.8), (-4.2, 9.4), (-5.2, 7.8), (-6.6, 7.4)], .05, .7, 'plaster', C, back=True); cb(0, 0, .74, 2.6, 3.6, .1, 'wood', 0x6a4326); bx(-1.1, 1.1, 10.4, 12.9, .69, .73, 'room', 0x10181c); turn([(.1, 12.4), (.35, 12.0), (.45, 11.2), (.6, 10.9)], n_(10, 6, 4), 'metal', 0xa8803a, 0, .8); bx(-.08, .08, 14.8, 16.8, .3, .46, 'metal', IRON); bx(-.55, .55, 15.9, 16.05, .3, .46, 'metal', IRON); lv() and [lantern(x, 2.6, .7) for x in (-2, 2)]


@model('welcome', reach=1.3)
def welcome():
    """WELCOME TO FORT LAUDERDALE: a white sail of a wall, letters, waves in light."""
    ST = 0xefe4cc; slab(-11, 11, 0, 1.0, -1.1, 1.1, 'stone', 0xcdbd9c, .06); k = n_(16, 9, 5); P = [(-10.4, 1.0), (10.4, 1.0)] + [(10.4 - 20.8 * i / k, 3.4 + 4.2 * math.sin(PI * (i / k) ** .72) ** 1.2) for i in range(k + 1)]; poly(P, -.35, .35, 'plaster', ST, back=True)
    for s in (0, PI):
        with at(0, 0, 0, s): words('WELCOME TO', .85, 'neon', 0x2fc8c0, 0, 5.1, .36, .12, far=True); words('FORT LAUDERDALE', 1.7, 'neon', 0xff8a4a, 0, 3.0, .36, .16, far=True); X = np.linspace(-9.6, 9.6, n_(34, 16, 7)); [pipe([(x, y + .22 * math.sin(x * 1.5 + j), .42) for x in X], .06 if lv() else .1, 'neon', c, n_(4, 3, 3)) for j, (y, c) in enumerate(((2.3, 0x37d8d0), (1.7, 0x3aa0ff)))]
    [rod((x, 1, -.8), (x * .6, 12.5, -.8), .13, 'metal', WHITE, n_(8, 5, 4), .05) for x in (-6, 0, 6)]; [qd((x + .1, 2, -.8), (x + 3.6, 2.6, -.8), (x * .6 + .1, 12, -.8), (x + .1, 2, -.8), 'fabric', c, both=True, sway=.1) for x, c in ()]


@model('jet', reach=1.2)
def jet():
    """A fountain for a pond: one tall plume and a ring of low ones, lit from below."""
    W_, G = 0xf2fafc, 0xdcebf0; k = n_(8, 6, 4); turn([(.05, 0), (.09, 5), (.2, 8.6), (.42, 9.6), (.05, 10.3)], k, 'fabric', W_, cap=''); cyl(0, 0, -.1, .25, .5, k, 'metal', 0x5a6266); turn([(1.0, .1), (1.0, .32), (.8, .32)], n_(16, 9, 6), 'lamp', 0xbff4ff, cap='')
    for i, a in enumerate(np.arange(n_(14, 9, 5)) / n_(14, 9, 5) * TAU):  # what falls back, in threads
        p = lambda r, y: (math.cos(a) * r, y, math.sin(a) * r); pipe([p(.2, 9.7), p(.75, 8.4), p(1.15, 5.5), p(1.4, 2.4), p(1.5, .1)], .05, 'fabric', G, 3); pipe([p(3.6, .1), p(3.1, 2.0), p(2.3, 2.9), p(1.5, 2.2), p(1.0, .2)], .055, 'fabric', W_, 3)


@model('court', reach=1.0)
def court():
    """Basketball under the freeway: green asphalt, painted lines, two boards, a cage."""
    bx(-14, 14, 0, .06, -7.6, 7.6, 'asphalt', 0x2f7f78); W_ = 0xf2efe6; ln = lambda a, b, c, d: bx(a, b, .06, .075, c, d, 'paint', W_, 'b')
    if lv():
        for z in (-7.2, 7.1): ln(-13.4, 13.4, z, z + .1)
        for x in (-13.4, -.05, 13.3): ln(x, x + .1, -7.2, 7.2)
        for s in (-1, 1): bx(min(s * 13.4, s * 7.6), max(s * 13.4, s * 7.6), .06, .07, -2.4, 2.4, 'paint', 0xe07a4a, 'b'); ln(min(s * 7.6, s * 7.7), max(s * 7.6, s * 7.7), -2.4, 2.4)
    for s in (-1, 1): rod((s * 14.2, 0, 0), (s * 14.2, 3.4, 0), .1, 'metal', 0x4a4f54, 6); rod((s * 14.2, 3.4, 0), (s * 12.9, 3.6, 0), .08, 'metal', 0x4a4f54, 5); bx(s * 12.8 - .04, s * 12.8 + .04, 2.9, 4.0, -.9, .9, 'paint', WHITE); lv() and pipe([(s * 12.45 + math.cos(a) * .23, 3.05, math.sin(a) * .23) for a in np.arange(n_(12, 7, 5)) / n_(12, 7, 5) * TAU], .02, 'paint', 0xe8602a, 3, closed=True)
    if lv():
        for x0, z0, x1, z1 in ((-15, -8.6, 15, -8.6), (-15, -8.6, -15, 8.6), (15, -8.6, 15, 8.6)): railing((x0, 0, z0), (x1, 0, z1), 3.6, 0x6a7276, .9 if lv() == 2 else 2.5)


@model('lotlight', reach=.7)
def lotlight():
    """A twin mast for a parking lot."""
    rod((0, 0, 0), (0, 9.4, 0), .1, 'metal', 0x6a7276, n_(8, 5, 4), .06); cyl(0, 0, 0, .7, .3, n_(10, 6, 4), 'concrete', 0xc8c2b4); [(rod((0, 9.2, 0), (s * 1.2, 9.4, 0), .05, 'metal', 0x6a7276, 4), slab(s * 1.3 - .45, s * 1.3 + .45, 9.34, 9.48, -.2, .2, 'metal', 0x4a5156, .02), cb(s * 1.3, 9.3, 0, .75, .05, .32, 'lamp', 0xf2f8ff, 't')) for s in (-1, 1)]
