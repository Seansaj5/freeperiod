"""North Miami beside I-95: warehouses for murals, flats, offices, a mall, car dealers, motels, a driving range, a drive-in cinema,
water towers and the giants of the roadside. Front at z = 0, building behind it, unless told otherwise; near-white walls take the copy's colour."""
from city_i95_kit import *


# ---------------------------------------------------------------- warehouses. Their road side is kept free for the murals

@model('wh_saw', reach=3)
def wh_saw():
    """A brick factory with a saw-tooth roof, 40 by 26 m. Mural: 26 by 6.4 at x -5, y .6 (z .05); the end wall (right) has room for 22 by 6."""
    w, d, h = 40, 26, 7.6; door = [dict(x=12.6, w=4, h=4.2, k='roll', dc=0x4a6a74), dict(x=17.4, w=1.2, h=2.3, k='door', dc=0x2f4a5a, dk='metal')]
    shed_walls(w, d, h, 'brick', 0xf1e4da, 1, door, right=[], left=some(4, -11, 11, y=2.6, w=3, h=2.4, k='grid', n=(4, 3), bays=(2, 1), frame=0x3a4a4c, sill=False), back=some(5, -18, 18, y=2.6, w=3, h=2.4, k='grid', n=(4, 3), bays=(2, 1), frame=0x3a4a4c, sill=False), margin=.8)
    bx(-20.1, 20.1, h, h + .35, -.4, .14, 'concrete', CREAM, 'b'); n = 5
    for i in range(n):
        a, b = -20 + 40 * i / n, -20 + 40 * (i + 1) / n
        qd((a, h, 0), (b, h + .3, 0), (b, h + 3.4, 0), (a, h, 0), 'brick', 0xf1e4da, tint=1) if 0 else face('brick', 0xf1e4da, [(a, h, -.4), (b, h, -.4), (b, h + 3.2, -.4)], [(0, 1, 2)], tint=1); face('brick', 0xf1e4da, [(b, h, -d), (a, h, -d), (b, h + 3.2, -d)], [(0, 1, 2)], tint=1)
        qd((a, h, -.4), (b, h + 3.2, -.4), (b, h + 3.2, -d), (a, h, -d), 'metal', 0xb9c2c2); qd((b, h + .4, -.4), (b, h + .4, -d), (b, h + 3.2, -d), (b, h + 3.2, -.4), 'room', 0x10181c, uv=(0, 0, 8, 1), seed=.3)
        if lv() == 2: [bx(b, b + .05, h + .4, h + 3.2, z - .05, z + .05, 'metal', 0x3a4a4c, 'l') for z in np.linspace(-1, -d + .6, 9)]
    if lv(): cyl(-15, -d + 4, h, h + 7.5, .7, 12 if lv() == 2 else 6, 'brick', 0xb5705a, .55); cb(-6, 4.6 + 2.9, .5, .5, .3, .6, 'lamp', 0xffe0b0); downpipe(19.6, .08, 0, h)
    bx(10.2, 15, 4.4, 4.6, 0, 1.4, 'metal', 0x2f4a5a, 'k')


@model('wh_dock', reach=3)
def wh_dock():
    """A long tilt-up warehouse with loading docks on the road side, 56 by 24 m. Sign: 9 by 1.7 at x -18, y 6.6, z .25; mural 20 by 5.6 at x -18, y .4."""
    w, d, h = 56, 24, 9.2; it = [dict(x=x, y=1.1, w=2.9, h=3.1, k='roll', dc=0xd8dcdc) for x in np.arange(-2, 25, 4.6)]
    shed_walls(w, d, h, 'concrete', 0xf4efe6, 1, it, margin=1.2); flat_roof(w, d, h + .001, .9, .3, 'concrete', 0xf4efe6, units=4, seed=3)
    for x in (-28, -8, 5, 28): bx(x - .35, x + .35, 0, h + .5, -.2, .28, 'concrete', 0xffffff, 'bk', tint=1)
    bx(-28, 28, 7.6, 7.95, 0, .1, 'paint', 0x2f8f86, 'k')
    if lv():
        bx(-4, 26, 4.7, 4.95, 0, 2.6, 'metal', 0xb9c2c2, 'k'); [cb(x, .5, .2, .4, .6, .4, 'rubber', 0x1f2022) for i in range(6) for x in (-3.3 + i * 4.6, -.7 + i * 4.6)]
        for i in (1, 3, 4): x = -2 + i * 4.6; bx(x - 1.25, x + 1.25, 1.0, 3.75, .15, 12, 'paint', (0xf4f4f2, 0, 0xe8e2d2, 0xf4f4f2, 0xd8e6e8)[i], 'bk'); bx(x - 1.0, x + 1.0, .5, 1.0, 8, 10.5, 'rubber', 0x1f2022); lv() == 2 and [rod((x + s, .5, z), (x + s * .8, .5, z), .5, 'rubber', 0x17181b, 10, cap=True) for s in (-1.15, 1.15) for z in (8.6, 9.8)]
        [cb(x, 7.0, .4, .6, .2, .5, 'lamp', 0xffe6bc) for x in (-24, 2, 12, 22)]


@model('wh_tower', reach=3)
def wh_tower():
    """A cold store with a stair tower and silos, 30 by 22 m. Mural: 19 by 9 at x -4.6, y .6; blade sign on the tower 2.4 by 9 at x 11.6, y 5, z 1.05."""
    w, d, h = 30, 22, 11; shed_walls(w, d, h, 'plaster', 0xf6f0e4, 1, [dict(x=7.0, w=2.4, h=3, k='roll', dc=0x9a4a3a)], margin=1); flat_roof(w, d, h + .001, .8, .3, 'plaster', 0xf6f0e4, units=3, seed=5)
    bx(9.4, 13.8, 0, 15.6, -5, 1, 'plaster', 0xffffff, 'b', tint=1); bx(9.2, 14, 15.6, 16, -5.2, 1.2, 'concrete', CREAM)
    if lv(): [pane(12.9, 13.5, 1.5 + i * 2.4, 3.2 + i * 2.4, 1.01, (1, 1), i * .2) for i in range(6)]; bx(-15, 9.4, 10.2, 10.6, 0, .12, 'paint', 0x9a4a3a, 'k')
    for x in (17.6, 22.2): turn([(2.1, 0), (2.1, 11.5), (.5, 13.4)], 16 if lv() == 2 else 8 if lv() else 6, 'metal', 0xd3d8d8, x, -5); lv() and [rod((x + 2.12 * math.cos(a), 0, -5 + 2.12 * math.sin(a)), (x + 2.12 * math.cos(a), 11.5, -5 + 2.12 * math.sin(a)), .05, 'metal', 0x9aa0a0, 3) for a in (.6, 1.2)]


@model('storage', reach=3)
def storage():
    """Self storage: glass corners that show three floors of bright doors. 44 by 24 m. Sign 13 by 2.4 at y 10.9, z .5."""
    w, d, fh = 44, 24, 3.4; H = fh * 3; seg = [(-22, -9, 1), (-9, 9, 0), (9, 22, 1)]
    for a, b, g in seg:
        for f in range(3):
            y = f * fh
            if g:
                bx(a, b, y + fh - .35, y + fh, -.05, .1, 'paint', 0xf4f1ea, 'k' if lv() else 'klrtb', tint=0); n = 5
                for i in range(n): u, v = a + (b - a) * i / n, a + (b - a) * (i + 1) / n; qd((u + .3, y + .05, -1.6), (v - .3, y + .05, -1.6), (v - .3, y + 2.7, -1.6), (u + .3, y + 2.7, -1.6), 'sign', 0xf07a1e, ao=.3); lv() == 2 and bx(u - .04, u + .04, y, y + fh - .35, 0, .08, 'metal', 0xdfe3e4, 'ktb')
                qd((a, y, -1.65), (b, y, -1.65), (b, y + fh - .3, -1.65), (a, y + fh - .3, -1.65), 'lamp', 0x8a8272); qd((a, y + .01, 0), (b, y + .01, 0), (b, y + .01, -1.65), (a, y + .01, -1.65), 'concrete', 0xb9b5aa)
            else: qd((a, y, 0), (b, y, 0), (b, y + fh, 0), (a, y + fh, 0), 'plaster', 0xf6efe0, tint=1)
        if g: [bx(x - .3, x + .3, 0, H, -.6, .12, 'plaster', 0xf6efe0, 'kbt', tint=1) for x in (a + .3, b - .3)]
    with side('l', w, d): strata(-12, 12, 0, 3, fh, 4, 'plaster', 0xf6efe0, 1.2, 1.2)
    with side('r', w, d): strata(-12, 12, 0, 3, fh, 4, 'plaster', 0xf6efe0, 1.2, 1.2)
    with side('k', w, d): qd((-22, 0, 0), (22, 0, 0), (22, H, 0), (-22, H, 0), 'plaster', 0xf6efe0, tint=1)
    bx(-22.2, 22.2, H, H + .5, -d - .2, .2, 'paint', 0xf07a1e, 'b'); qd((-22, H + .52, 0), (22, H + .52, 0), (22, H + .52, -d), (-22, H + .52, -d), 'concrete', 0xc4c0b4); bx(-8, 8, H + .3, H + 3.4, -1.2, .4, 'paint', 0x2a2c32, 'b')
    if lv(): facade(-9, 9, 0, .01, [], 'plaster', 0xffffff); bx(-3, 3, 0, 2.8, 0, .06, 'glass', 0x10181c, 'k'); bx(-4, 4, 3, 3.3, 0, 2.2, 'paint', 0xf07a1e, 'k'); [ac(x, H + .5, -14, 2, 1.3, 1.6) for x in (-12, 4, 15)]


# ---------------------------------------------------------------- flats

@model('apt_walk', reach=2.2)
def apt_walk():
    """Three floors of flats with open walkways along the front and a stair tower in breeze blocks; 34 by 11 m."""
    w, d, fh, n = 34, 11, 3.0, 3; a, b = -17, 12.4
    for f in range(n):
        y = f * fh; it = [q for i in range(5) for q in (dict(x=a + 5.9 * (i + .24), y=y, w=.95, h=2.1, k='door', dc=(0xe8785a, 0x2f8f9a, 0xe8b04a, 0x2f8f9a, 0xe8785a)[(i + f) % 5], dk='paint'), dict(x=a + 5.9 * (i + .66), y=y + .9, w=1.9, h=1.25, k='jal', sill=False))]
        with at(0, 0, -1.6): facade(a, b, y, y + fh, it, 'plaster', 0xf6efe2, 1)
        if f:
            bx(a, b, y - .18, y, -1.6, 0, 'concrete', CREAM, 'k')
            if lv(): railing((a, y, -.06), (b, y, -.06), 1.0, 0xf4f1ea, step=.24 if lv() == 2 else .5, thin=.014)
            else: qd((a, y, 0), (b, y, 0), (b, y + .5, 0), (a, y + .5, 0), 'paint', 0xf4f1ea)
    for x in np.linspace(a + .1, b - .1, 6): bx(x - .11, x + .11, 0, n * fh, -.24, -.02, 'concrete', CREAM, 'bt')
    bx(12.4, 17, 0, n * fh + 1.3, -d, .5, 'plaster', 0xffffff, 'b', tint=1)
    if lv(): [bx(13.4, 16, .6 + f * fh, 2.7 + f * fh, .5, .56, 'concrete', 0xd8cfbc, 'k') for f in range(n)]
    if lv() == 2: [bx(13.5 + i * .5, 13.8 + i * .5, .75 + f * fh + j * .5, 1.05 + f * fh + j * .5, .56, .565, 'rubber', 0x3a3630, 'k') for f in range(n) for i in range(5) for j in range(4)]
    with side('l', w, d): facade(-5.5, 3.9, 0, 9, [dict(x=0, y=1 + f * fh, w=1.6, h=1.2, k='jal', sill=False) for f in range(3)], 'plaster', 0xf6efe2, 1)
    with side('k', w, d): strata(-12.4, 17, 0, 3, fh, 9, 'plaster', 0xf6efe2, 1.4, 1.2, k='jal')
    bx(a - .3, b, 9, 9.35, -d - .3, .3, 'concrete', CREAM, 'b'); qd((a, 9.36, 0), (b, 9.36, 0), (b, 9.36, -d), (a, 9.36, -d), 'concrete', 0xc9c4b6)
    if lv(): [ac(x, 9.35, -5 - 2 * hashy(x), .9, .7, .8) for x in (-14, -9, -3, 2.5, 8)]


@model('apt_mid', reach=2.5)
def apt_mid():
    """Six floors in stucco with rounded balconies in pairs and a crown; 30 by 16 m."""
    w, d, fh, n = 30, 16, 3.2, 6; H = n * fh + 1
    for s in (0, 1):
        with (at() if s == 0 else side('k', w, d)):
            strata(-15, 15, 1, n, fh, 8, 'plaster', 0xf8f2e6, 1.7, 1.5, sill=.8); qd((-15, 0, 0), (15, 0, 0), (15, 1, 0), (-15, 1, 0), 'stone', 0xb8a88c)
            for x in (-9.4, 9.4):
                bx(x - 3.2, x + 3.2, 0, H + 1.3, 0, .5, 'plaster', 0xffffff, 'kb', tint=1)
                for f in range(n): y = 1 + f * fh; pane(x - 2.7, x + 2.7, y + .12, y + 2.35, .53, (2, 1), hashy(x, f)); loggia(x - 3, x + 3, y, 2.0 if lv() else 1.7, CREAM, 'plaster' if f % 2 == 0 else 'glass', 0xfff8ee if f % 2 == 0 else 0x9fd0cc)
    for k in 'lr':
        with side(k, w, d): strata(-8, 8, 1, n, fh, 4, 'plaster', 0xf8f2e6, 1.3, 1.4); qd((-8, 0, 0), (8, 0, 0), (8, 1, 0), (-8, 1, 0), 'stone', 0xb8a88c)
    flat_roof(w, d, H + .8, .8, .3, 'plaster', 0xf8f2e6, units=4, seed=6); bx(-15, 15, H, H + .8, -.02, .02, 'plaster', 0xf8f2e6, 'kbt', tint=1); bx(-3.4, 3.4, H, H + 3.2, -d * .5 - 3, -d * .5 + 3, 'plaster', 0xffffff, 'b', tint=1)
    if lv(): bx(-3, 3, 3.0, 3.35, 0, 3.4, 'concrete', CREAM, 'k'); pane(-1.6, 1.6, 0, 2.8, .04, (2, 1), .7); [cyl(x, 3.1, 0, 3, .14, 6, 'concrete', CREAM) for x in (-2.6, 2.6)]


@model('apt_slab', reach=3)
def apt_slab():
    """Eleven floors from 1964: long balconies, a frame of fins, a painted end wall. 46 by 15 m, 37 m high. Mural on the right end: 13 by 26 at y 3."""
    w, d, fh, n = 46, 15, 3.1, 11; H = 2.8 + n * fh
    for s in (0, 1):
        with (at() if s == 0 else side('k', w, d)):
            bx(-23, 23, 0, 2.8, -.6, -.5, 'stone', 0x8fa8a4, 'kbtlr'); pane(-20, 20, .2, 2.6, -.46, (12, 1), .2)
            for f in range(n):
                y = 2.8 + f * fh; qd((-23, y, 0), (23, y, 0), (23, y + .75, 0), (-23, y + .75, 0), 'plaster', 0xf8f4ea, tint=1); qd((-23, y + .75, 0), (23, y + .75, 0), (23, y + fh, 0), (-23, y + fh, 0), 'room', 0x10181c, uv=(0, f, 16, f + 1), seed=.1 + s * .4)
                if s == 0: loggia(-22.6, 22.6, y, 1.7, CREAM, 'glass' if f % 2 else 'plaster', 0x8fc8c4 if f % 2 else 0xffffff, tint=0)
                elif lv(): bx(-23, 23, y - .15, y + .15, 0, .25, 'concrete', CREAM, 'k')
            for x in np.linspace(-23, 23, 9 if lv() else 5): bx(x - .16, x + .16, 0, H + .4, 0, 1.75 if s == 0 else .5, 'concrete', 0xffffff, 'kb', tint=1)
    for k in 'lr':
        with side(k, w, d): qd((-7.5, 0, 0), (7.5, 0, 0), (7.5, H, 0), (-7.5, H, 0), 'plaster', 0xf8f4ea, tint=1); lv() and k == 'l' and [bx(-1.2, 1.2, 3.4 + f * fh, 5.4 + f * fh, 0, .1, 'concrete', 0xd8cfbc, 'k') for f in range(n)]
    flat_roof(w, d, H + .9, .9, .3, 'plaster', 0xf8f4ea, units=5, seed=9); bx(-23, 23, H, H + .9, -.02, .02, 'plaster', 0xf8f4ea, 'kbt', tint=1); bx(-7, 1, H, H + 4.4, -11, -4, 'plaster', 0xffffff, 'b', tint=1)
    if lv(): [rod((x, H + 4.4, -7), (x, H + 11, -7), .05, 'metal', 0x9aa0a4, 4) for x in (-6, -4)]; ball(-1.5, H + 4.6, -7, 1.0, 'paint', 0xe8e8e4, 8, 4, (1, .5, 1))


# ---------------------------------------------------------------- offices and hotels

@model('office_mirror', reach=3)
def office_mirror():
    """An office park block of 1985: gold mirror glass, cut corners, a dark base; 36 by 26 m, 9 floors. Name: 12 by 2 at y 32.6, z .3."""
    P = [(-18, -5), (-13, 0), (13, 0), (18, -5), (18, -21), (13, -26), (-13, -26), (-18, -21)]; fh, n = 3.7, 9; H = 3.8 + n * fh; plan([(x * .93, (z + 13) * .93 - 13) for x, z in P], 0, 3.8, 'stone', 0x3a3432, cap='')
    for i in range(8):
        a, b = np.array(P[i]), np.array(P[(i + 1) % 8]); L = np.linalg.norm(b - a); m = round(L / 1.6); k = {2: 1, 1: 1, 0: 3}[lv()]
        for f in range(0, n, k):
            y = 3.8 + f * fh; e = min(n, f + k); qd((*[a[0]], y, a[1]), (b[0], y, b[1]), (b[0], 3.8 + e * fh, b[1]), (a[0], 3.8 + e * fh, a[1]), 'glass' if (f + i) % 3 else 'room', 0xc89a4a if (f + i) % 3 else 0x3a2c14, uv=(0, f, m // 2, e), seed=i * .11, tint=1)
        nrm = np.array([-(b - a)[1], (b - a)[0]]) / L * -1; q = lambda p, o=.06: (p[0] + nrm[0] * o, p[1] + nrm[1] * o)
        if lv():
            for f in range(n + 1): y = 3.8 + f * fh; (u, v), (r, s) = q(a), q(b); qd((u, y - .12, v), (r, y - .12, s), (r, y + .12, s), (u, y + .12, v), 'metal', 0x6a5430)
        if lv() == 2:
            for j in range(m + 1): p = a + (b - a) * j / m; (u, v), t = q(p, .07), (b - a) / L * .04; qd((u - t[0], 3.8, v - t[1]), (u + t[0], 3.8, v + t[1]), (u + t[0], H, v + t[1]), (u - t[0], H, v - t[1]), 'metal', 0x6a5430)
    plan([(x * 1.02, (z + 13) * 1.02 - 13) for x, z in P], H, H + 1.1, 'metal', 0x4a3c26); bx(-6, 6, H + 1.1, H + 4, -18, -8, 'metal', 0x4a3c26, 'b')
    if lv(): bx(-5, 5, 3.0, 3.6, 0, 5, 'metal', 0x4a3c26, 'k'); pane(-4, 4, 0, 3, -.85, (3, 1), .5); [cyl(x, 4.4, 0, 3, .25, 8, 'metal', 0xc89a4a) for x in (-4.2, 4.2)]


@model('office_white', reach=3)
def office_white():
    """A clinic or an insurance company: white bands, dark glass, a round stair at one end; 44 by 18 m, 6 floors. Name: 12 by 2 at x -8, y 23.6, z .3."""
    w, d, fh, n = 44, 18, 3.8, 6; H = n * fh
    for k in 'fklr':
        with side(k, w, d): L = 22 if k in 'fk' else 9; ribbon(-L, L, 0, n, fh, .52, 'concrete', 0xffffff, 1, 3.0, .4, 0, .3)
    for k in 'fk':
        with side(k, w, d): bx(-22, 22, H, H + 2.2, -.3, .3, 'concrete', 0xffffff, 'b', tint=1)
    qd((-22, H + .3, 0), (22, H + .3, 0), (22, H + .3, -d), (-22, H + .3, -d), 'concrete', 0xc9c4b6); [bx(x - .3, x + .3, H, H + 2.2, -d, 0, 'concrete', 0xffffff, 'b', tint=1) for x in (-22, 22)]
    m = 18 if lv() == 2 else 9 if lv() else 6; cyl(17, 0, 0, H + 5, 4.2, m, 'glass', 0x7fb8c8, tint=0); cyl(17, 0, H + 5, H + 5.7, 4.6, m, 'concrete', 0xffffff, tint=1, cap='tb')
    if lv(): [turn([(4.22, f * fh - .14), (4.32, f * fh), (4.22, f * fh + .14)], m, 'metal', 0xf4f4f0, 17, 0, cap='') for f in range(1, n + 2)]; [bx(-9, 1, 3.3, 3.7, .3, 5, 'concrete', 0xffffff, 'k')]; [ac(x, H + .3, -9, 3, 1.7, 2.6) for x in (-14, -4, 6)]; [cyl(x, 4.4, 0, 3.3, .2, 7, 'metal', 0xdfe3e4) for x in (-8, 0)]


@model('hotel_road', reach=3)
def hotel_road():
    """The nine-floor hotel every junction has: a tall slab with a coloured spine, name on top, canopy at the door; 40 by 17 m. Names: 11 by 2.4 at x 9, y 30.4 (z .35) and on the right end 10 by 2.2 at y 30.4."""
    w, d, fh, n = 40, 17, 3.1, 9; H = 4 + n * fh
    for s in (0, 1):
        with (at() if s == 0 else side('k', w, d)):
            strata(-20, -5, 4, n, fh, 4, 'plaster', 0xf6efe2, 1.9, 1.6, .7); strata(-1, 20, 4, n, fh, 6, 'plaster', 0xf6efe2, 1.9, 1.6, .7); bx(-5, -1, 0, H + 3.4, 0, .9, 'plaster', 0xffffff, 'kb', tint=1)
            qd((-20, 0, 0), (-5, 0, 0), (-5, 4, 0), (-20, 4, 0), 'stone', 0x9a8a74); qd((-1, 0, 0), (20, 0, 0), (20, 4, 0), (-1, 4, 0), 'stone', 0x9a8a74); lv() and [pane(a, b, .4, 3.4, .03, (c, 1), .3) for a, b, c in ((-19, -6, 5), (1, 19, 7))]
            if lv(): [bx(-20, -5, 4 + f * fh - .14, 4 + f * fh + .1, 0, .12, 'concrete', CREAM, 'k') for f in range(n + 1)]; [bx(-1, 20, 4 + f * fh - .14, 4 + f * fh + .1, 0, .12, 'concrete', CREAM, 'k') for f in range(n + 1)]; bx(-3.4, -2.6, 5, H + 2, .9, .96, 'neon', 0x46c8f0, 'k')
    for k in 'lr':
        with side(k, w, d): strata(-8.5, 8.5, 4, n, fh, 2, 'plaster', 0xf6efe2, 1.1, 1.5); qd((-8.5, 0, 0), (8.5, 0, 0), (8.5, 4, 0), (-8.5, 4, 0), 'stone', 0x9a8a74)
    flat_roof(w, d, H + 3, 3, .3, 'plaster', 0xf6efe2, units=3, seed=12)
    for s in (0, 1):
        with (at() if s == 0 else side('k', w, d)): bx(-20, 20, H, H + 3, -.02, .02, 'plaster', 0xf6efe2, 'kbt', tint=1)
    for k in 'lr':
        with side(k, w, d): bx(-8.5, 8.5, H, H + 3, -.02, .02, 'plaster', 0xf6efe2, 'kbt', tint=1)
    if lv(): bx(-8, 6, 4.0, 4.7, .5, 8.5, 'paint', 0xffffff, '', tint=1); bx(-7.6, 5.6, 3.95, 4.0, .9, 8.1, 'lamp', 0xffe6c0, 't'); [cyl(x, 7.6, 0, 4, .28, 8, 'stone', 0x9a8a74) for x in (-7, 5)]


# ---------------------------------------------------------------- shopping

@model('mall_core', reach=3)
def mall_core():
    """The entrance of a mall: a glass barrel vault between two pastel towers; 42 by 40 m. Name: 17 by 3.2 at y 10.4, z 3.3."""
    r = 9.5; n = 14 if lv() == 2 else 8 if lv() else 5; A = [(math.cos(a) * r, 7.5 + math.sin(a) * r) for a in np.linspace(0, PI, n + 1)]
    for (a, b), (c, e) in zip(A, A[1:]): qd((c, e, 2), (a, b, 2), (a, b, -40), (c, e, -40), 'glass', 0x8fd0d4, both=False); lv() and rod(((a + c) / 2, (b + e) / 2 + .05, 2), ((a + c) / 2, (b + e) / 2 + .05, -40), .07, 'metal', 0xf4f1ea, 3)
    face('room', 0x10181c, [(x, y, 1.9) for x, y in A] + [(-r, 0, 1.9), (r, 0, 1.9)], [tuple(range(n + 3))], [(x / 3.2, y / 3.4) for x, y in A] + [(-r / 3.2, 0), (r / 3.2, 0)], seed=.2)
    pipe([(x, y, 2) for x, y in A], .34, 'paint', 0xf4f1ea, 6 if lv() == 2 else 4)
    if lv():
        for x in np.linspace(-r, r, 9)[1:-1]: h = 7.5 + math.sqrt(max(0, r * r - x * x)); bx(x - .09, x + .09, 0, h, 1.9, 2.1, 'paint', 0xf4f1ea, 'kbt')
        for y in (3.2, 7.5, 10.2, 13.9): k = r if y <= 7.5 else math.sqrt(r * r - (y - 7.5) ** 2); bx(-k, k, y - .1, y + .1, 1.9, 2.12, 'paint', 0xf4f1ea, 'klr')
        [pipe([(x * 1.015, 7.5 + (y - 7.5) * 1.015, z) for x, y in A], .14, 'paint', 0xf4f1ea, 4) for z in ((-6, -13, -20, -27, -34) if lv() == 2 else (-14, -28))]
    for s in (-1, 1):
        a, b = sorted((s * 10, s * 17)); bx(a, b, 0, 18, -7, 3, 'plaster', 0xffffff, 'b', tint=1); bx(a - .4, b + .4, 18, 18.7, -7.4, 3.4, 'paint', 0x2f9a94, ''); hip(a, b, -7, 3, 18.7, 3.6, .4, 0x2f9a94, kind='metal', edge=False)
        bx(s * 17, s * 21, 0, 9, -40, 0, 'plaster', 0xf6e6d0, 'b', tint=1); bx(min(s * 10, s * 17), max(s * 10, s * 17), 0, 9, -40, -7, 'plaster', 0xf6e6d0, 'b', tint=1)
        if lv(): [bx(s * 13.5 - 1.6 + i * 1.6 - .5, s * 13.5 - 1.6 + i * 1.6 + .5, 13, 16, 3, 3.05, 'glass', 0x16363a, 'k') for i in range(3)]; bx(a + 1, b - 1, 1, 9.5, 3, 3.06, 'tiles' if 0 else 'stone', 0x7fc4bc, 'k'); bx(a, b, 11, 11.6, 2.9, 3.2, 'neon', 0xff6fb0, 'k')
    bx(-9, 9, 10.2, 13.8, 2.6, 3.2, 'paint', 0x1c4a52)


@model('mall_wing', reach=3)
def mall_wing():
    """A row of the mall with an arcade, 40 by 30 m. Three shop names: 9 by 1.7 at x -13, 0, 13, y 6.2, z .3."""
    w, d, h = 40, 30, 8.4; it = [dict(x=x + k, y=.3, w=3.6, h=3.2, k='shop', transom=.6, bays=(2, 1), frame=0xdfe3e4) for x in (-13.3, 0, 13.3) for k in (-4, 4)] + [dict(x=x, w=2.6, h=3.4, k='glassdoor', frame=0xdfe3e4) for x in (-13.3, 0, 13.3)]
    shed_walls(w, d, h, 'plaster', 0xf6e6d0, 1, it, margin=.9); flat_roof(w, d, h + 1, 1, .3, 'plaster', 0xf6e6d0, units=6, seed=14); [bx(-20, 20, h, h + 1, -.02, .02, 'plaster', 0xf6e6d0, 'kbt', tint=1)]
    bx(-20, 20, 4.5, 5.0, 0, 3.6, 'paint', 0x2f9a94, 'k'); bx(-20, 20, h + .7, h + 1.1, -.2, .35, 'paint', 0xf4a8b8, 'k')
    for x in np.linspace(-20, 20, 7): bx(x - .4, x + .4, 0, 4.5, 2.7, 3.5, 'plaster', 0xffffff, 'bt', tint=1)
    if lv(): [bx(x - 1, x + 1, 4.42, 4.5, 1.4, 1.9, 'lamp', 0xffe6c0, 't') for x in np.linspace(-17, 17, 6)]; [bx(x - 4.8, x + 4.8, 5.8, 8.2, 0, .24, 'plaster', c, 'k') for x, c in ((-13.3, 0xf4c8b0), (0, 0xc8e4dc), (13.3, 0xf4e0a8))]


@model('mall_store', reach=3)
def mall_store():
    """The big shop at the end of a mall: blank walls, fluted corners, a tall door; 46 by 36 m. Name: 20 by 4 at y 8.6, z .5."""
    w, d, h = 46, 36, 14; shed_walls(w, d, h, 'concrete', 0xf6f0e4, 1, [], margin=2); flat_roof(w, d, h + 1, 1, .35, 'concrete', 0xf6f0e4, units=6, seed=15); [bx(-23, 23, h, h + 1, -.02, .02, 'concrete', 0xf6f0e4, 'kbt', tint=1)]
    for s in (-1, 1):
        for i in range(7 if lv() else 0): x = s * (22.5 - i * 1.1); bx(x - .3, x + .3, 0, h + 1, 0, .4, 'concrete', 0xffffff, 'kb', tint=1)
    bx(-12, 12, 0, h + 2.6, -.5, .45, 'stone', 0x7a5a68, 'b'); pane(-7, 7, .1, 5.6, .5, (5, 1), .4); bx(-9, 9, 5.6, 6.3, .4, 4.4, 'paint', 0x3a2c34, 'k')
    if lv(): [bx(x - .06, x + .06, 0, 5.6, .5, .6, 'metal', 0xdfe3e4, 'ktb') for x in np.linspace(-7, 7, 8)]; bx(-8.6, 8.6, 5.54, 5.6, .8, 4.1, 'lamp', 0xffe6c0, 't')


@model('bigbox', reach=3)
def bigbox():
    """A discount store with a peaked entrance; 60 by 40 m. Name: 14 by 2.6 at y 7.2, z 2.3."""
    w, d, h = 60, 40, 8; shed_walls(w, d, h, 'concrete', 0xf0ece2, 1, [], margin=2); flat_roof(w, d, h + .9, .9, .3, 'concrete', 0xf0ece2, units=7, seed=16); bx(-30, 30, h, h + .9, -.02, .02, 'concrete', 0xf0ece2, 'kbt', tint=1)
    bx(-30, 30, 5.6, 6.8, 0, .12, 'paint', 0x2f6fa8, 'k'); poly([(-10, 0), (10, 0), (10, 9), (0, 13.4), (-10, 9)], -4, 2.2, 'plaster', 0xffffff, tint=1); pane(-6, 6, .1, 4.6, 2.24, (6, 1), .1); bx(-7, 7, 4.8, 5.3, 2.2, 5.4, 'paint', 0x2f6fa8, 'k')
    if lv(): [bx(x - .4, x + .4, 0, h + .4, 0, .3, 'concrete', 0xffffff, 'kb', tint=1) for x in (-29.6, -20, 20, 29.6)]; [bx(x - 2.6, x + 2.6, 1, 4, .02, .08, 'paint', 0xdfe8ea, 'k') for x in (-25, -15, 15, 25)]; [cb(-22 + i * .42, 0, 3.5, .36, .95, 1.2, 'metal', 0x9aa0a4, 'b') for i in range(12 if lv() == 2 else 0)]


# ---------------------------------------------------------------- cars for sale

@model('dealer_glass', reach=2)
def dealer_glass():
    """A showroom: a floating white roof over a glass hall with cars inside; 34 by 18 m. Name: 12 by 2.2 at y 6.3, z 2.7; lights: bright."""
    w, d = 34, 18; bx(-19, 19, 5.6, 8.8, -d - 1, 2.5, 'paint', 0xffffff, '', tint=1); bx(-18.4, 18.4, 5.52, 5.6, -d, 2.1, 'lamp', 0xfff4e0, 't')
    qd((-17, .02, 0), (17, .02, 0), (17, .02, -d), (-17, .02, -d), 'stone', 0xe6e4de); bx(-17, 17, 0, 5.6, -d, -d + .3, 'plaster', 0xf6f4ee, 'k'); bx(-19.1, 19.1, 5.4, 5.62, -d - 1.1, 2.6, 'neon', 0x3a9ae8, 'tb')
    for k, L in (('f', 17), ('l', 9), ('r', 9)):
        with side(k, w, d):
            m = round(L / 1.7); [bx(x - .04, x + .04, 0, 5.6, -.1, .02, 'metal', 0x50565b, 'tb') for x in np.linspace(-L, L, (m if lv() == 2 else m // 2 if lv() else 2) + 1)]
            if lv() == 2: bx(-L, L, 2.9, 2.96, -.08, .02, 'metal', 0x50565b, 'lr')
    for i, (x, a, c) in enumerate(((-11, .5, 0xc8242a), (-4, -.4, 0xf0c22a), (4, .5, 0x2060c0), (11.5, -.5, 0xf4f4f4))): car(x, -5 - (i % 2) * 2, a + PI / 2, c, .3); lv() and cyl(x, -5 - (i % 2) * 2, 0, .3, 2.9, 16 if lv() == 2 else 8, 'paint', 0x2a2c32)
    if lv(): cb(8, 0, -14, 5, 1.1, 1, 'wood', 0xa8825a); cb(-8, 0, -14, 3, 1.1, 1, 'wood', 0xa8825a)
    bx(20, 40, 0, 5, -d, -2, 'plaster', 0xf2efe8, 'b', tint=0); [qd((22 + i * 4.4, 0, -1.95), (25.6 + i * 4.4, 0, -1.95), (25.6 + i * 4.4, 3.8, -1.95), (22 + i * 4.4, 3.8, -1.95), 'room' if i % 2 else 'metal', 0x9aa0a4, uv=(0, 0, 1, 1), seed=i * .2) for i in range(4)]


@model('dealer_arch', reach=2)
def dealer_arch():
    """An older dealer: a rounded front with a tall pylon in its middle, and ramps with cars on show; 30 by 16 m. Name: 10 by 1.9 at x 5, y 5.2, z 1.15; blade 2 by 8 at x -8, y 6.6, z 1.7."""
    w, d, h = 30, 16, 7.4; facade(-6.5, 15, 0, h, [dict(x=4.2, y=.3, w=19, h=3.9, k='shop', n=(10, 1), bays=(6, 1), frame=0xc8ccd0, transom=0)], 'plaster', 0xffffff, 1)
    with side('l', w, d): qd((-8, 0, 0), (8, 0, 0), (8, h, 0), (-8, h, 0), 'plaster', 0xffffff, tint=1)
    with side('r', w, d): qd((-8, 0, 0), (8, 0, 0), (8, h, 0), (-8, h, 0), 'plaster', 0xffffff, tint=1)
    with side('k', w, d): qd((-15, 0, 0), (15, 0, 0), (15, h, 0), (-15, h, 0), 'plaster', 0xffffff, tint=1)
    qd((-15, 0, 0), (-9.5, 0, 0), (-9.5, h, 0), (-15, h, 0), 'plaster', 0xffffff, tint=1); bx(-9.6, -6.4, 0, 16, -2, 1.6, 'plaster', 0xe8483a, 'b'); bx(-9.8, -6.2, 16, 16.5, -2.2, 1.8, 'paint', 0xf4f1ea); parapet(-15, 15, -d, 0, h - .7, .7, .25, 'plaster', 0xffffff, tint=1)
    bx(-6.4, 15.4, 4.4, 5.0, 0, 2.6, 'paint', 0xe8483a, 'k'); bx(-.4, 10.4, 5.0, 7.3, .7, 1.1, 'paint', 0x2a2c32)
    if lv(): [bx(-6.4, 15.4, y, y + .1, 2.6, 2.66, 'neon', 0xff5a4a, 'k') for y in (4.5, 4.8)]; [bx(a, a + .12, 6, 15.4, 1.6, 1.68, 'neon', 0xffd23a, 'k') for a in (-9.3, -6.8)]; [rod((x, 0, 2.3), (x, 4.4, 2.3), .08, 'metal', 0xdfe3e4, 6) for x in (0, 7.5, 15)]
    for x, c in ((-13, 0x2f9a6a), (19, 0xf07a1e)):
        with at(x, 0, 6, .35): poly([(-2.6, 0), (2.6, 0), (2.6, 2.1), (-2.6, .9)], -1.0, 1.0, 'metal', 0x50565b, back=True)
        with at(x, 1.5, 6, .35, 0, .235): car(0, 0, PI / 2, c)


# ---------------------------------------------------------------- motels

@model('motel_wing', reach=2)
def motel_wing():
    """Two floors of rooms round a corner, doors onto a walkway with iron rails, a stair at the end; 40 m wide, the arm comes 20 m forward on the left."""
    fh = 2.9
    def wing(L, n):
        for f in (0, 1):
            y = f * fh; it = [q for i in range(n) for q in (dict(x=L * (i + .28) / n - L / 2, y=y, w=.95, h=2.1, k='door', dc=0x2f8f86, dk='paint'), dict(x=L * (i + .68) / n - L / 2, y=y + .5, w=1.7, h=1.6, k='slide', sill=False))]
            facade(-L / 2, L / 2, y, y + fh, it, 'plaster', 0xffffff, 1)
        bx(-L / 2, L / 2, fh - .16, fh, 0, 1.6, 'concrete', CREAM, 'k'); bx(-L / 2 - .2, L / 2 + .2, 2 * fh, 2 * fh + .35, -7.4, 2.1, 'paint', 0xf07a5a, 'b')
        if lv(): railing((-L / 2, fh, 1.55), (L / 2, fh, 1.55), .95, 0xf4f1ea, step=.22, thin=.013); [bx(x - .06, x + .06, 0, 2 * fh, 1.5, 1.62, 'metal', 0xf4f1ea, 'tb') for x in np.linspace(-L / 2, L / 2, n // 2 + 1)]; [cb(L * (i + .28) / n - L / 2 + .75, y + 1.9, .06, .16, .22, .12, 'lamp', 0xffd8a0, 'k') for i in range(n) for y in (0, fh)]
        else: qd((-L / 2, fh, 1.6), (L / 2, fh, 1.6), (L / 2, fh + .5, 1.6), (-L / 2, fh + .5, 1.6), 'paint', 0xf4f1ea)
        with at(0, 0, -7.2, PI): qd((-L / 2, 0, 0), (L / 2, 0, 0), (L / 2, 2 * fh, 0), (-L / 2, 2 * fh, 0), 'plaster', 0xffffff, tint=1)
    with at(3, 0, -20): wing(33, 8)
    with at(-13.5, 0, -8.8, PI / 2): wing(19, 5)
    bx(-20.7, -13.5, 0, 2 * fh, .69, .7, 'plaster', 0xffffff, 'k', tint=1); bx(19.49, 19.5, 0, 2 * fh, -27.2, -20, 'plaster', 0xffffff, 'l', tint=1); bx(-20.7, -13.5, 0, 2 * fh, -27.2, -18.3, 'plaster', 0xffffff, 'b', tint=1)
    if lv():  # the pool in the yard
        bx(-1.5, 11, 0, .16, -12.5, -4.5, 'concrete', 0xe8dcc8, 'b'); qd((0, .17, -5.6), (9.4, .17, -5.6), (9.4, .17, -11.4), (0, .17, -11.4), 'pool', 0x2fb8d0); 
        for i in range(4): x = .8 + i * 2.6; bx(x - .32, x + .32, .4, .5, -4.4, -2.6, 'fabric', (0xf4f1ea, 0xf0c23a)[i % 2], ''); rod((x, .16, -3), (x, .4, -3), .03, 'metal', 0xdfe3e4, 3)
        for x, c in ((2, 0xf07a5a), (7.2, 0x2f8f86)): rod((x + 1.3, .1, -3.4), (x + 1.3, 2.5, -3.4), .03, 'metal', 0xdfe3e4, 4); turn([(1.35, 2.15), (.02, 2.65)], 8, 'fabric', c, x + 1.3, -3.4, cap='b')


@model('motel_lobby', reach=2)
def motel_lobby():
    """The office in front of a motel: a folded-plate roof on slanting posts over the drive; 16 by 12 m."""
    Z = [(-9 + i * 3, 4.2 + (i % 2) * 1.7) for i in range(7)]
    for (a, b), (c, e) in zip(Z, Z[1:]): qd((a, b, 7), (c, e, 7), (c, e, -9), (a, b, -9), 'paint', 0xffffff, tint=1); qd((a, b - .16, -9), (c, e - .16, -9), (c, e - .16, 7), (a, b - .16, 7), 'paint', 0xf6f0e4); lv() and qd((a, b - .16, 7), (c, e - .16, 7), (c, e, 7), (a, b, 7), 'neon', 0xff7ab0)
    with at(0, 0, -.5): facade(-6, 6, 0, 4.2, [dict(x=0, y=.1, w=11, h=3.6, k='shop', n=(7, 1), bays=(4, 1), frame=0xdfe3e4)], 'stone', 0x9a7a5a)
    for s in ('l', 'r', 'k'):
        with at(0, 0, -.5):
            with side(s, 12, 8): L = 6 if s == 'k' else 4; qd((-L, 0, 0), (L, 0, 0), (L, 4.2, 0), (-L, 4.2, 0), 'stone', 0x9a7a5a)
    for x in (-8, 8): rod((x * .8, 0, 6), (x, 4.6, 6.4), .12, 'paint', 0xf4f1ea, 6); rod((x * 1.15, 0, 6), (x, 4.6, 6.4), .12, 'paint', 0xf4f1ea, 6)


# ---------------------------------------------------------------- evenings out

@model('range', reach=3)
def range_():
    """A driving range with three floors of open bays, 60 by 14 m, looking along +z over the grass. Name: 16 by 3 at y 13.2, z .4 (and on the back)."""
    n = 10; fh = 4.0
    for f in range(3): y = f * fh; bx(-30, 30, y + fh - .4, y + fh, -14, 1.2, 'concrete', 0xf0ece2, ''); qd((-30, y + .02, 0), (30, y + .02, 0), (30, y + .02, -5), (-30, y + .02, -5), 'grass', 0x3a9a3a); qd((-30, y, -5), (30, y, -5), (30, y + 3.6, -5), (-30, y + 3.6, -5), 'room', 0x10181c, uv=(0, f, 16, f + 1), seed=.3); lv() and bx(-30, 30, y + 3.5, y + 3.58, -3.4, -3.1, 'lamp', (0x3ad8e8, 0xff5ab0, 0xffc04a)[f], 't'); lv() and bx(-30, 30, y + 3.62, y + 3.98, 1.2, 1.26, 'neon', (0x3ad8e8, 0xff5ab0, 0xffc04a)[f], 'k')
    for i in range(n + 1): x = -30 + 60 * i / n; bx(x - .15, x + .15, 0, 12, -5, .6, 'concrete', 0xffffff, 'tb') if lv() else bx(x - .15, x + .15, 0, 12, -.3, .6, 'concrete', 0xffffff, 'tbk')
    with at(0, 0, -14, PI): strata(-30, 30, 0, 3, 4, 12, 'metal', 0x2f3a44, 2.6, 1.6, 1.2, tint=0)
    for s in (-1, 1): bx(s * 30, s * 33, 0, 14.5, -12, -2, 'plaster', 0xe8542a if s < 0 else 0x1fa39a, 'b')
    bx(-9, 9, 12, 16.6, -.6, .3, 'metal', 0x2a2c32, 'b')


@model('range_net', leaf=True, reach=2)
def range_net():
    """Twelve metres of the net round a driving range: one pole of 30 m, cables and a few of the threads."""
    cyl(-6, 0, -.3, 30, .3, 7 if lv() == 2 else 4 if lv() else 3, 'metal', 0x6a7a74, .16)
    if lv() == 0: return
    r = .02 if lv() == 2 else .035; s = 2.0 if lv() == 2 else 4.0
    for y in np.arange(2, 30, s): bx(-6, 6, y - r, y + r, -r, r, 'rubber', 0x3a4440, 'klr')
    for x in np.arange(-6 + s, 6.1, s): bx(x - r, x + r, .5, 29.6, -r, r, 'rubber', 0x3a4440, 'ktb')


@model('target', reach=.5)
def target():
    """A round target in the grass of the driving range, lit up at night. The rings take the copy's colour."""
    n = 28 if lv() == 2 else 12
    for r, y, k in ((7, .1, 0), (4.6, .22, 1), (2.2, .34, 0)):
        cyl(0, 0, 0, y, r, n, 'grass', (0x4a9a44, 0x3a7a38)[k]); lv() and turn([(r, y), (r + .22, y + .1), (r + .3, 0)], n, 'neon', 0xffffff, cap='', tint=1)
    rod((0, .3, 0), (0, 3.6, 0), .05, 'metal', 0xf4f1ea, 4); face('fabric', 0xffffff, [(0, 3.6, 0), (1.2, 3.25, 0), (0, 2.9, 0)], [(0, 1, 2), (2, 1, 0)], tint=1)


@model('volcano', reach=3)
def volcano():
    """The volcano of a mini golf course, 15 m high, with a stream of lava, palms painted in by the game; 30 m across."""
    n = 22 if lv() == 2 else 12 if lv() else 7; R = [(15, 0), (12.2, 2.2), (9.6, 5.2), (7.0, 8.6), (4.6, 12), (3.4, 14.6), (2.6, 14.9), (2.0, 13.2)]; V, C = [], []
    for j, (r, y) in enumerate(R):
        for i in range(n): a = i / n * TAU; k = 1 + .10 * math.sin(a * 5 + j) + .07 * math.sin(a * 11 + j * 2.1); V.append((math.cos(a) * r * k, y + .4 * math.sin(a * 7 + j * 1.7) * (0 < j < 6), math.sin(a) * r * k)); C.append(lin(shade((0x6a5648, 0x5a4a42, 0x4c403c)[j % 3], .8 + .5 * hashy(i, j))))
    face('bark', np.array(C), V, [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(len(R) - 1) for i in range(n)], smooth=25); cyl(0, 0, 13, 13.4, 2.5, n, 'neon', 0xff6a1a)
    for a0, w in ((PI / 2 - .25, .16), (PI / 2 + .55, .1), (-.4, .12)):
        L = [(math.cos(a0 + .14 * math.sin(j * 1.5)) * r * 1.13, y + .25, math.sin(a0 + .14 * math.sin(j * 1.5)) * r * 1.13) for j, (r, y) in enumerate(R[:6])]; F, Q = [], []
        for x, y, z in L: t = np.array([-math.sin(a0), 0, math.cos(a0)]) * (.4 + 5 * w); Q += [(x - t[0], y, z - t[2]), (x + t[0], y, z + t[2])]
        F = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(5)]; face('neon', 0xff5414, Q, F + [f[::-1] for f in F])
    if lv(): turn([(.8, 14.6), (1.7, 16.4), (1.3, 18), (2.3, 19.4), (.6, 21)], 9, 'fabric', 0x8a8a90, .4, .2); [cyl(math.cos(a) * 17, math.sin(a) * 17, 0, .3, 2.2, 10, 'grass', 0x3a9a3a) for a in (.4, 1.3, 2.4, 3.5, 5)]


@model('flamingo_big', reach=2)
def flamingo_big():
    """A flamingo 13 m tall beside the road, on a round bed."""
    n = 14 if lv() == 2 else 8 if lv() else 5; P, D = 0xf47fa8, 0xe0557f; cyl(0, 0, 0, .6, 4, n + 6, 'stone', 0xf4e8d8)
    ball(0, 7.6, 0, 2.6, 'paint', P, n, n // 2 + 1, (.72, .72, 1.12)); turn([(.1, 0)], 3, 'paint', P) if 0 else None
    loft([[(math.cos(a) * r, 7.9 + dy + math.sin(a) * r * .55, z) for a in np.linspace(0, TAU, 9)[:-1]] for r, z, dy in ((1.5, -1.6, 0), (1.0, -3.1, -.2), (.3, -4.3, -.7))][::-1], 'paint', D, smooth=60)
    neck = spline([(0, 8.4, 2.2), (0, 9.6, 3.7), (0, 11.4, 3.5), (0, 12.5, 2.3), (0, 13.6, 2.5), (0, 13.7, 3.6)], 5 if lv() == 2 else 3); pipe(neck, lambda u: .82 - .42 * u, 'paint', P, n if lv() else 4, smooth=80)
    ball(0, 13.7, 3.8, .75, 'paint', P, n, 6, (.75, .8, 1.15)); pipe([(0, 13.7, 4.3), (0, 13.4, 5.2), (0, 12.7, 5.5)], lambda u: .46 - .28 * u, 'paint', 0x2a2226, 7 if lv() else 4, cap=True)
    if lv(): [ball(s * .56, 13.95, 4.05, .13, 'paint', 0x15161a, 6, 4) for s in (-1, 1)]; [loft([[(s * (1.72 + .1 * math.sin(a)), 7.7 + math.sin(a) * r, z + math.cos(a) * .2) for a in np.linspace(0, TAU, 7)[:-1]] for r, z in ((.3, 1.8), (1.25, .5), (1.0, -1.3), (.25, -3.0))], 'paint', D, smooth=60) for s in (-1, 1)]
    for s, k in ((-.6, 0), (.6, 1)): pipe([(s, 6.2, .1), (s, 3.4, .5 * k - .3), (s, .6, .1)] if not k else [(s, 6.2, .1), (s, 3.6, 1.7), (s, 3.0, -.6)], .19, 'paint', D, 6 if lv() == 2 else 4)


@model('water_orange', reach=3)
def water_orange():
    """The juice company's water tower: an orange 13 m across on six legs, with a leaf; 37 m."""
    n, m = (24, 13) if lv() == 2 else (12, 7) if lv() else (8, 5); ball(0, 29, 0, 6.6, 'paint', 0xf08a1c, n, m, (1, .95, 1)); turn([(.6, 34.9), (.5, 36.3), (.35, 36.6)], 7, 'paint', 0x4a6a2a)
    for a, s in ((.3, 1), (2.6, .8)):
        c, e = math.cos(a), math.sin(a); L = [(0, 0), (1.4, .9), (3.2, 1.0), (4.8, .1)]; V = []
        for i, (r, y) in enumerate(L): w = (0, 1.1, 1.0, 0)[i] * s; V += [(c * r * s - e * w, 35.7 + y * s, e * r * s + c * w), (c * r * s, 35.95 + y * s, e * r * s), (c * r * s + e * w, 35.7 + y * s, e * r * s - c * w)]
        F = [(3 * i + j, 3 * i + j + 1, 3 * i + j + 4, 3 * i + j + 3) for i in range(3) for j in range(2)]; face('paint', 0x4a9a34, V, F + [f[::-1] for f in F], smooth=60)
    k = 6 if lv() else 4
    for i in range(k): a = i / k * TAU + .3; rod((math.cos(a) * 7, 0, math.sin(a) * 7), (math.cos(a) * 5, 26, math.sin(a) * 5), .24, 'metal', 0xf4f1ea, 6 if lv() == 2 else 3); 
    for y in ((8.5, 17.5) if lv() else ()):
        r = 7 - 2 * y / 26
        for i in range(k): a, b = i / k * TAU + .3, (i + 1) / k * TAU + .3; p, q = (math.cos(a) * r, y, math.sin(a) * r), (math.cos(b) * r, y, math.sin(b) * r); rod(p, q, .09, 'metal', 0xf4f1ea, 4); r2 = 7 - 2 * (y - 8.5) / 26; lv() == 2 and rod((math.cos(a) * r2, y - 8.5, math.sin(a) * r2), q, .04, 'metal', 0xf4f1ea, 3)
    cyl(0, 0, 0, 23, .8, 10 if lv() == 2 else 5, 'metal', 0xf4f1ea)
    if lv(): turn([(6.7, 27.4), (7.4, 27.4), (7.4, 27.55), (6.7, 27.55)], n, 'metal', 0xf4f1ea, cap=''); [rod((math.cos(a) * 7.3, 27.5, math.sin(a) * 7.3), (math.cos(a) * 7.3, 28.5, math.sin(a) * 7.3), .04, 'metal', 0xf4f1ea, 3) for a in np.linspace(0, TAU, n + 1)[:-1]]; turn([(7.26, 28.45), (7.34, 28.45), (7.34, 28.55)], n, 'metal', 0xf4f1ea, cap=''); cb(0, 37, 0, .3, .5, .3, 'neon', 0xff3a2a)


@model('water_ball', reach=3)
def water_ball():
    """A water tower like a golf ball on a tee, striped in turquoise and white; 42 m. Name: 9 by 2.4 at y 33.4, z 8.0."""
    n = 26 if lv() == 2 else 13 if lv() else 8; turn([(4.6, 0), (3.0, 3), (2.2, 8), (2.0, 24), (2.6, 27.5), (5, 29.8)], n, 'paint', 0xf4f1ea, cap='', smooth=70)
    J = 12 if lv() == 2 else 8 if lv() else 5
    for j in range(J):
        a, b = -PI / 2 + PI * j / J, -PI / 2 + PI * (j + 1) / J; f = lambda t: (max(.01, math.cos(t) * 8), 35 + math.sin(t) * 7); turn([f(a), f(b)], n, 'paint', 0x2fa8b0 if j in (J // 2 - 2, J // 2 + 1) else 0xf6f3ea, cap='', smooth=80)
    if lv(): cb(0, 42, 0, 1.6, .5, 1.6, 'metal', 0xc3c8cb); cb(0, 42.5, 0, .3, .5, .3, 'neon', 0xff3a2a); bx(-.6, .6, 0, 2.4, 4.0, 4.4, 'metal', 0x5a6a70, 'k')


@model('screen_tower', reach=3)
def screen_tower():
    """The screen of a drive-in, 30 m wide, on its frame; the film (26 by 13 m) hangs at y 5.4, z .4. Neon name on the back: 20 by 4 at y 9, z -4.4 (turned)."""
    bx(-14, 14, 4.8, 19.2, -.6, .3, 'paint', 0xf4f4f0); bx(-14.6, 14.6, 4.2, 4.8, -.9, .6, 'paint', 0x2a4a6a); bx(-14.6, 14.6, 19.2, 19.8, -.9, .6, 'paint', 0x2a4a6a); [bx(s * 14, s * 14.6, 4.8, 19.2, -.9, .6, 'paint', 0x2a4a6a) for s in (-1, 1)]
    if lv():
        for x in np.linspace(-13, 13, 7 if lv() == 2 else 4): rod((x, 0, -1), (x, 19, -.9), .18, 'metal', 0x6a7a84, 5); rod((x, 0, -8), (x, 18, -1), .16, 'metal', 0x6a7a84, 5); lv() == 2 and [rod((x, y, -1), (x, y, -8 + 7 * y / 18), .08, 'metal', 0x6a7a84, 3) for y in (4, 8.5, 13)]
        bx(-12, 12, 8, 14, -4.3, -4.0, 'metal', 0x1c2a4a); [cb(x, 19.8, 0, .5, .5, .5, 'lamp', 0xffd88a) for x in np.linspace(-14, 14, 15 if lv() == 2 else 8)]
    qd((-14, 0, .3), (14, 0, .3), (14, 4.2, .3), (-14, 4.2, .3), 'wood', 0x2a4a6a)


@model('snackbar', reach=2)
def snackbar():
    """The projection room and snack bar of the drive-in, 16 by 10 m. Name: 9 by 1.7 at y 4.2, z 1.2."""
    facade(-8, 8, 0, 4, [dict(x=-3.5, y=1, w=6, h=1.7, k='shop', n=(3, 1), bays=(3, 1), transom=0), dict(x=3, w=2, h=2.5, k='glassdoor'), dict(x=6, y=1, w=2.4, h=1.6, k='shop', transom=0)], 'plaster', 0xf6d8b0); [bx(-8, 8, 0, 4, -10, -9.99, 'plaster', 0xf6d8b0, 'f'), bx(-8, -7.99, 0, 4, -10, 0, 'plaster', 0xf6d8b0, 'r'), bx(7.99, 8, 0, 4, -10, 0, 'plaster', 0xf6d8b0, 'l')]
    plan(curved(-9, 9, 2.6, 1.6, -10.4), 4, 4.5, 'paint', 0xe8483a); bx(-5, 5, 4.5, 6.0, .8, 1.1, 'metal', 0x2a2c32); bx(-3, 3, 4.5, 8, -9, -4, 'plaster', 0xf6e8d0, 'b')
    if lv(): plan(curved(-9.05, 9.05, 2.68, 1.6, -10.4), 4.18, 4.32, 'neon', 0x46f0d8, cap=''); [bx(-8.4, 8.4, 3.95, 4, .4, .7, 'lamp', 0xffe0b0, 't')]; pane(-1, 1, 6, 7, -3.98, (1, 1), .2)


@model('church_hw', reach=3)
def church_hw():
    """A church one sees from the highway: a white sail of a roof and a cross of 26 m; 26 by 34 m."""
    m = 9 if lv() == 2 else 5 if lv() else 3; Z = np.linspace(3, -34, m); H = lambda z: 7 + 13 * ((z + 34) / 37) ** 1.7
    for s in (-1, 1):
        for a, b in zip(Z, Z[1:]): P = [(s * 13, .4, a), (s * 13, .4, b), (0, H(b), b), (0, H(a), a)]; P = P[::-1] if s < 0 else P; qd(*P, 'plaster', 0xfaf8f2); qd(*[(x * .97, y - .3, z) for x, y, z in P[::-1]], 'plaster', 0xe8e2d4)
    h = H(-1) - .5; face('room', 0x10181c, [(-12.2, .3, -1), (12.2, .3, -1), (0, h, -1)], [(0, 1, 2)], [(0, 0), (8, 0), (4, 5)], seed=.7); face('plaster', 0xf4efe4, [(12.6, .3, -33.9), (-12.6, .3, -33.9), (0, H(-34), -33.9)], [(0, 1, 2)])
    if lv(): [rod((x, .3, -.9), (x, h * (1 - abs(x) / 12.2), -.9), .1, 'metal', 0x6a5a48, 4) for x in (-9, -6, -3, 0, 3, 6, 9)]; bx(-3, 3, 0, 3, -.8, 1.2, 'wood', 0x6a4a34)
    bx(19.4, 20.6, 0, 26, 1.4, 2.6, 'concrete', 0xfaf8f2); bx(16, 24, 18, 19.2, 1.4, 2.6, 'concrete', 0xfaf8f2); lv() and [bx(19.9, 20.1, 1, 25.6, 2.6, 2.66, 'neon', 0xfff0c8, 'k'), bx(16.3, 23.7, 18.5, 18.7, 2.6, 2.66, 'neon', 0xfff0c8, 'k')]


@model('gas_fl', reach=2)
def gas_fl():
    """A petrol station with a wing of a roof over six pumps and a shop behind; 30 by 24 m. Name on the roof edge: 8 by 1.2 at x -6, y 5.45, z .1."""
    P = [(-15, 5.2), (13, 5.2), (16, 7.6), (15.4, 7.6), (12.4, 6.8), (-15, 6.8)]; poly(P, -11, 0, 'paint', 0xffffff, back=True); bx(-14.5, 12.2, 5.12, 5.2, -10.5, -.5, 'lamp', 0xfff6e4, 't'); lv() and bx(-15.1, 13.2, 5.2, 5.4, -11.1, .08, 'neon', 0xff8a2a, 'tb')
    for x in (-9, 0, 9):
        bx(x - .35, x + .35, 0, 5.2, -8.6, -7.9, 'paint', 0xe4e6e8, 'tb'); bx(x - .35, x + .35, 0, 5.2, -3.1, -2.4, 'paint', 0xe4e6e8, 'tb'); bx(x - .7, x + .7, 0, .18, -9.4, -1.6, 'concrete', 0xe8e4da, 'b')
        if lv(): [(cb(x, .18, z, .8, 1.9, .55, 'paint', 0xf4f4f2, 'b'), cb(x, 1.2, z, .84, .5, .57, 'sign', 0xf08a24), cb(x, 2.08, z, .9, .35, .6, 'paint', 0xf08a24)) for z in (-7, -4)]
    with at(0, 0, -17): facade(-11, 11, 0, 4.6, [dict(x=-3, y=.2, w=13, h=3, k='shop', n=(7, 1), bays=(6, 1)), dict(x=6.5, w=2.2, h=3, k='glassdoor')], 'stone', 0xe8dcc4); bx(-11.2, 11.2, 3.6, 4.9, 0, .5, 'paint', 0xf08a24, 'k'); bx(-11, 11, 0, 4.6, -8, -7.9, 'plaster', 0xf0ece2, 'f'); bx(-11, -10.9, 0, 4.6, -8, 0, 'plaster', 0xf0ece2, 'r'); bx(10.9, 11, 0, 4.6, -8, 0, 'plaster', 0xf0ece2, 'l'); qd((-11, 4.6, 0), (11, 4.6, 0), (11, 4.6, -8), (-11, 4.6, -8), 'concrete', 0xc9c4b6)
