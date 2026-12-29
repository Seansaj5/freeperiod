"""Sunny Isles and Bal Harbour: the tall ones. The foot of a shaft is at y 10, on top of a podium (city_a1a_pods.py)."""
from city_a1a_kit import *

TALL = {}  # name: height in metres, for the far view


def tall(name, height, **o):
    TALL[name] = height
    def deco(fn):
        def run():
            if lv() == 2: return False
            return fn()
        return model(name, reach=5, **o)(run)
    return deco


@tall('t_round', 203)
def t_round():
    """The round one with the car lifts: a glass shaft up the front, garages in the sky on both sides of it."""
    R, F, h = 20.5, 55, 3.45; n = 32 if lv() else 14; ring_ = ell(n, R, R); lift = lambda u: min(u, 1 - u) < .075
    def bal(i, u):
        a = min(u, 1 - u)
        if a < .09: return 0.02
        return 2.3 if (i % 11) not in (0,) else .15
    top = tower(lambda i: ell(64, R, R), F, h, bal=bal, n=(n, 14), party=[.125, .25, .375, .5, .625, .75, .875], same=True, col=0xe9ebea, bay=4.3, seed=.2, smooth=60)
    # the lift: a tall glass slot, lit from inside, with the frames of the lift and cars going up
    qd((-3.4, 10, R + .9), (3.4, 10, R + .9), (3.4, top + 3, R + .9), (-3.4, top + 3, R + .9), 'glass', 0x3a4c54); [bx(s * 3.4 - .3, s * 3.4 + .3, 10, top + 4.5, R - 1.5, R + 1.1, 'metal', 0xc9ced0, 'kb') for s in (-1, 1)]; bx(-3.7, 3.7, top + 3, top + 4.5, R - 2, R + 1.1, 'metal', 0xc9ced0, 'b')
    for s in (-1, 1): bx(s * 2.9 - .09, s * 2.9 + .09, 10, top + 3, R + .92, R + 1.0, 'neon', COOL, 'kb')
    if lv():
        for i in range(1, F, 2): bx(-3.1, 3.1, 10 + i * h - .12, 10 + i * h + .1, R + .91, R + 1.0, 'metal', 0xdfe3e4, 'k')
    cars = [0xd8262a, 0xf0c030, 0xf4f4f2, 0x2a5fb0, 0x1c1f24, 0xe06a1c]
    for i in range(3, F, 4):  # a car in its own garage
        for s in (-1, 1):
            y = 10 + i * h; a = s * .335; x, z = math.sin(a) * (R + .1), math.cos(a) * (R + .1)
            with at(x, y, z, a):
                qd((-2.3, .05, .1), (2.3, .05, .1), (2.3, 2.9, .1), (-2.3, 2.9, .1), 'lamp', 0xe9e4d4); c = cars[(i // 4 + (s > 0) * 2) % 6]
                bx(-1.9, 1.9, .3, .85, .12, .7, 'paint', c, 'k'); bx(-1.1, .95, .85, 1.3, .12, .6, 'glass', 0x1a2024, 'kb'); lv() and [bx(q - .32, q + .32, .05, .6, .2, .72, 'rubber', 0x15161a, 'kb') for q in (-1.2, 1.25)]
    for k in range(3): r = R - 1 - k * 4.4; y = top + .9 + k * 3.6; P = ell(n, r, r); band(P, P, y, y + 3.6, 'glass' if k else 'room', 0x20343c, 4.3, (F + k, F + k + 1)); deck(P, y + 3.6, 'concrete', 0xbfbdb6); neon(P, y + 3.3, .3, COOL)
    if lv(): [rod((math.sin(a) * 9, top + 8, math.cos(a) * 9), (math.sin(a) * 9, top + 15, math.cos(a) * 9), .12, 'metal', 0xc9ced0, 4) for a in np.linspace(0, TAU, 9)[:-1]]


@tall('t_wave', 183)
def t_wave():
    """The wavy white one: every slab swings a little further than the one below."""
    F, h = 49, 3.4; W, D = 46, 19
    bal = lambda i, u: max(.3, 2.1 + 1.9 * math.sin(u * TAU * 4 + i * .21) + .4 * math.sin(i * .11))
    top = tower(lambda i: ell(80, W / 2, D / 2, 3.2), F, h, bal=bal, n=(44, 18), same=True, party=[.08, .2, .3, .42, .58, .7, .8, .92], col=0xfbfaf6, bay=4.1, seed=.4, smooth=70, edge=.62)
    P = ell(44 if lv() else 18, 15, 6, 3); band(P, P, top + .9, top + 6.5, 'room', GLASS, 4, (50, 52), 70)
    for y, g in ((6.6, 2.4), (3.4, 1.3)): S = grow(P, g); band(S, S, top + y, top + y + .4, 'plaster', 0xfbfaf6, smooth=70); deck(S, top + y + .4, 'concrete', 0xcfcbc0); lv() and deck(S, top + y, 'plaster', 0xe9e6de, False)
    neon(grow(P, 2.4), top + 6.7, .22, 0xcfeaff)


@tall('t_tri', 199)
def t_tri():
    """The triangular one: dark glass, bronze ribs and three sails for a crown."""
    F, h = 52, 3.45; k = 6 if lv() else 3; R = 26.5; C = [(R * math.cos(a), -R * math.sin(a)) for a in (-PI / 2, PI / 6, 5 * PI / 6)]
    def tri(g=0):
        P = []
        for i in range(3):
            a = -PI / 2 + i * TAU / 3; c = (17.5 * math.cos(a), -17.5 * math.sin(a))
            for j in range(k + 1): t = a - PI / 3 + j / k * TAU / 3; P.append((c[0] + (7 + g) * math.cos(t), c[1] - (7 + g) * math.sin(t)))
        return np.array(P)
    n = 36 if lv() else 15
    corner = lambda u: min(abs(u - q) for q in (0, 1 / 3, 2 / 3, 1)) < .06
    P = tri(); m = 48; Q = split(P, m); cor = [min(np.linalg.norm(q - np.array(c)) for c in C) for q in Q]
    top = tower(lambda i: tri(), F, h, bal=lambda i, u: 2.2 if cor[int(u * m) % m] < 9.5 else .22, n=(n, 15), same=True, col=0xb08a5c, rail=0x6f5a40, glass=0x0c1216, bay=3.6, seed=.7, edge=.3, smooth=50, under=0x8a6c48)
    if lv():
        G = split(P, 54)
        for i in range(54):
            if min(np.linalg.norm(G[i] - np.array(c)) for c in C) > 10.5: up_strip(G, i, 10, top + 1, .16, .5, 'metal', 0xb8905c)
    for i in range(3):  # the sails: walls that rise towards one corner each
        a, b = tri()[i * (k + 1) + k], tri()[((i + 1) % 3) * (k + 1)]; y = top + .9
        V = [(a[0], y, a[1]), (b[0], y, b[1]), (b[0], y + 5, b[1]), (a[0], y + 15.5, a[1])]; face('glass', 0x24343c, V, [(0, 1, 2, 3)]); face('metal', 0x9a7a50, V, [(3, 2, 1, 0)]); rod(V[2], V[3], .22, 'neon', 0xffb45a, 4); rod(V[0], V[3], .3, 'metal', 0xb8905c, 4)
    P = tri(-3); band(P, P, top + .9, top + 5, 'room', GLASS, 3.6, (60, 61)); deck(P, top + 5, 'concrete', 0xa9a49a)


@tall('t_twin', 170)
def t_twin():
    """One of the twins: a rounded slab round a white spine that ends in an open frame. They stand in pairs, one turned round."""
    F, h = 45, 3.4; W, D = 25, 23
    def bal(i, u): x = abs(math.sin(u * TAU)); return 2.2 if x > .38 else .3
    top = tower(lambda i: rr(W, D, 8, 6), F, h, bal=bal, n=(32, 14), same=True, party=[.18, .25, .32, .68, .75, .82], col=0xf1ede4, bay=3.9, seed=.31, smooth=50)
    for z, s in ((D / 2 + .25, 1), (-D / 2 - .25, -1)):  # the spine, front and back
        for x in (-4.6, 4.6): bx(x - .8, x + .8, 10, top + 11, z - .9 * s, z + .7 * s, 'plaster', 0xfaf8f2, 'b')
        bx(-5.4, 5.4, top + 9.4, top + 11, z - .9 * s, z + .7 * s, 'plaster', 0xfaf8f2)
        for i in range(4, F, 9): bx(-3.8, 3.8, 10 + i * h - .5, 10 + i * h + .5, z - .3 * s, z + .5 * s, 'plaster', 0xfaf8f2, 'k' if s > 0 else 'f')
        bx(-3.85, -3.7, 10, top + 9.4, z + .45 * s, z + .62 * s, 'neon', 0xffd9a0); bx(3.7, 3.85, 10, top + 9.4, z + .45 * s, z + .62 * s, 'neon', 0xffd9a0)
    for x in (-4.6, 4.6): bx(x - .8, x + .8, top + 9.4, top + 11, -D / 2, D / 2, 'plaster', 0xfaf8f2, 'fk')
    P = rr(16, 15, 5, 3 if lv() else 1); band(P, P, top + .9, top + 6.6, 'room', GLASS, 4, (46, 48)); deck(P, top + 6.6, 'concrete', 0xb5b0a4); neon(P, top + 6.3, .25, 0xffd9a0)


@tall('t_blade', 206)
def t_blade():
    """The leaning plan: a parallelogram of pleated glass in a white net of diagonals."""
    F, h = 56, 3.45; W, D, s = 40, 17, 7.5; base = [(-W / 2 - s / 2, D / 2), (W / 2 - s / 2, D / 2), (W / 2 + s / 2, -D / 2), (-W / 2 + s / 2, -D / 2)]
    A = [np.array(q, float) for q in base]; P = []
    for i in range(4):
        a, b = A[i], A[(i + 1) % 4]; m = 10 if i % 2 == 0 else 4; t = (b - a) / np.linalg.norm(b - a); nrm = np.array([-t[1], t[0]])
        for j in range(m): P.append(a + (b - a) * j / m + nrm * (.9 if j % 2 else 0))
    P = np.array(P); top = 10 + F * h; band(P, P, 10, top, 'room', 0x0e171c, 4.0, (0, F), 20, seed=.55)
    S = grow(np.array(base), .55); step = 1 if lv() else 2
    for i in range(0, F + 1, step): band(S, S, 10 + i * h - .16, 10 + i * h + .12, 'plaster', 0xdfe6e8)
    G = grow(np.array(base), .95)  # the net
    for e in range(4):
        a, b = G[e], G[(e + 1) % 4]; m = 4 if e % 2 == 0 else 2; H = 8
        for r in range(F // H):
            y0, y1 = 10 + r * H * h, 10 + (r + 1) * H * h
            for j in range(m):
                p, q = a + (b - a) * j / m, a + (b - a) * (j + 1) / m; c = (p + q) / 2; lo, hi = (p, y0), (c, y1)
                for (u, yu), (v, yv) in (((p, y0), (c, y1)), ((q, y0), (c, y1))) if r % 2 == 0 else (((c, y0), (p, y1)), ((c, y0), (q, y1))): rod((u[0], yu, u[1]), (v[0], yv, v[1]), .46, 'plaster', 0xfbfbf8, 4 if lv() else 3)
        for x in (a,): rod((x[0], 10, x[1]), (x[0], top + 6, x[1]), .55, 'plaster', 0xfbfbf8, 4)
    band(G, G, top + 5.4, top + 6.2, 'plaster', 0xfbfbf8); band(G[::-1], G[::-1], top + 5.4, top + 6.2, 'plaster', 0xf0f0ec); neon(G, top + 5.1, .25, 0x9fd8ff); band(S, S, top, top + 1.1, 'glass', 0x6f8c94); deck(S, top, 'concrete', 0xb5b2a8)
    P = rr(20, 9, 0, 0); band(P, P, top, top + 5, 'room', GLASS, 4, (60, 61)); deck(P, top + 5, 'concrete', 0xa9a59b)


@tall('t_stack', 164)
def t_stack():
    """Five glass boxes slipped over one another, with gardens where they part."""
    h = 3.4; y = 10; W, D = 34, 21; sh = [(0, 0), (4.5, 1.5), (-3.5, -1), (3, 1.5), (-2, 0)]; n = [9, 9, 9, 8, 7]
    for k, ((dx, dz), F) in enumerate(zip(sh, n)):
        w = W - (k == 4) * 6
        with at(dx, 0, dz):
            top = tower(lambda i: rr(w, D, 1.2, 1 if lv() else 0), F, h, y, bal=lambda i, u: 1.9 if (u * 4) % 1 > .12 and i > 0 else .12, n=(28, 12), same=True, col=0xe7e2d8 if k % 2 else 0xf6f4ee, bay=4.2, seed=.1 + k * .17, g0=k * 12, party=[.06, .125, .19, .56, .625, .69])
            if lv():
                for s in (-1, 1): bx(s * (w / 2 + 1.9) - .25, s * (w / 2 + 1.9) + .25, y - .3, top + .9, -D / 2 - 1.9, D / 2 + 1.9, 'plaster', 0xfaf8f2, 'b')
        y = top + .9
        if k < 4:  # the garden storey
            P = rr(W - 12, D - 9, 1, 1 if lv() else 0); band(P, P, y, y + 4.4, 'room', GLASS, 4, (k * 12 + 10, k * 12 + 11)); lv() and [palmlet(dx + x, dz + z, y, 3.0, seed=x) for x in (-13, -5, 6, 13) for z in (8.6, -8.6)]
            for x in (-12, 12): cb(dx + x, y, dz + 8, .9, 4.4, .9, 'plaster', 0xf6f4ee, 'tb')
            lv() and bush_row(dx - w / 2 + .5, dx + w / 2 - .5, dz + D / 2 + 1.2, 1.0, .8, 0x5a8a3a, y); bx(dx - w / 2, dx + w / 2, y + 4.1, y + 4.25, dz + D / 2 - 1.0, dz + D / 2 - .9, 'lamp', LIGHT); y += 4.7
    P = rr(12, 9, 0, 0); band(P, P, top + .9, top + 5, 'plaster', 0xe7e2d8); deck(P, top + 5, 'concrete', 0xb0aca0)


@tall('t_gold', 152)
def t_gold():
    """The nineteen-nineties palace: peach walls, gold glass, turrets and a green copper crown."""
    F, h = 38, 3.4; W, D = 38, 22; P0 = [(-19, 8), (-12, 8), (-12, 11), (-5, 11), (-5, 13.5), (5, 13.5), (5, 11), (12, 11), (12, 8), (19, 8), (19, -8), (12, -8), (12, -11), (-12, -11), (-12, -8), (-19, -8)]
    P = np.array(P0, float); top = 10 + F * h; band(P, P, 10, top, 'plaster', 0xefc9a4, smooth=20)
    for i in range(16):  # window strips in every wall, balconies on the bays
        a, b = P[i], P[(i + 1) % 16]; L = np.linalg.norm(b - a); t = (b - a) / L; ry = math.atan2(-t[1], t[0])
        if L < 4: continue
        k = max(1, round(L / 4.4)) if lv() else max(1, round(L / 9)); c = (a + b) / 2
        with at(c[0], 0, c[1], ry):
            for j in range(k):
                x = (j + .5 - k / 2) * L / k; w = L / k * .33; qd((x - w, 11, .06), (x + w, 11, .06), (x + w, top - 1, .06), (x - w, top - 1, .06), 'room', 0x2a2010, uv=(j * 2, 0, j * 2 + (1 if lv() else 2), F), seed=.2 + i * .05)
                if lv():
                    for f in range(0, F): bx(x - w - .15, x + w + .15, 10 + f * h - .15, 10 + f * h + .15, .02, .3 if f % 1 else 1.1, 'plaster', 0xfaf0e0, 'k'); f and bx(x - w, x + w, 10 + f * h + .15, 10 + f * h + 1.0, 1.0, 1.06, 'metal', 0xf4f0e8, 'kb')
                else:
                    for f in range(0, F, 2): bx(x - w, x + w, 10 + f * h - .15, 10 + f * h + .4, .02, .6, 'plaster', 0xfaf0e0, 'kb')
    for y, g in ((10 + h * 6, .5), (top - h * 7, .6), (top, .9)): S = grow(P, g); band(S, S, y - .4, y + .4, 'plaster', 0xfaf0e0, smooth=20); lv() and deck(S, y - .4, 'plaster', 0xe0c8a8, False, P)
    deck(grow(P, .9), top + .4, 'concrete', 0xb9a890)
    def crown(x, z, r, y, h1, h2):
        n = 8; turn([(r, y), (r, y + h1)], n, 'plaster', 0xefc9a4, x, z, a0=PI / 8, smooth=20, cap=''); turn([(r * 1.1, y + h1), (r * 1.1, y + h1 + .6)], n, 'plaster', 0xfaf0e0, x, z, a0=PI / 8, smooth=20, cap='tb'); turn([(r * 1.04, y + h1 + .6), (r * .55, y + h1 + h2 * .5), (.12, y + h1 + h2)], n, 'metal', 0x4fa088, x, z, a0=PI / 8, smooth=20, cap='')
        for i in range(8): a = (i + .5) / 8 * TAU + PI / 8; q = r * math.cos(PI / 8) + .04; w = r * .22; c, s = math.cos(a), math.sin(a); o = np.array([x + c * q, 0, z - s * q]); t = np.array([-s, 0, -c]) * w; face('lamp', 0xffd08a, [o - t + (0, y + h1 * .2, 0), o + t + (0, y + h1 * .2, 0), o + t + (0, y + h1 * .8, 0), o - t + (0, y + h1 * .8, 0)], [(0, 1, 2, 3)])
    for x in (-15.5, 15.5): [crown(x, z, 3.2, top + .4, 4.5, 5.5) for z in (4.6, -4.6)]
    crown(0, 0, 8.2, top + .4, 6, 10); rod((0, top + 16, 0), (0, top + 22, 0), .12, 'metal', 0xe0b860, 4)


@tall('t_shell', 160)
def t_shell():
    """The crescent: terraces climb from both tips to the middle, like the ribs of a shell."""
    F, h = 42, 3.4; n = 13 if lv() else 7
    def rib(j): return -1.15 + 2.3 * j / (n - 1)
    R, T = 34, 15; tops = [int(F * (1 - .62 * abs(rib(j + .5) / 1.15) ** 1.6)) for j in range(n - 1)]; c0 = -R + 8
    pt = lambda a, r: (math.sin(a) * r, c0 + math.cos(a) * r)
    for j in range(n - 1):
        a, b, H = rib(j), rib(j + 1), tops[j]; Y = 10 + H * h
        for r, s in ((R, 1), (R - T, -1)):  # front and back glass, slabs on both
            p, q = (pt(a, r), pt(b, r))[::s]; qd((p[0], 10, p[1]), (q[0], 10, q[1]), (q[0], Y, q[1]), (p[0], Y, p[1]), 'room', GLASS, uv=(j * 2, 0, j * 2 + 2, H), seed=.44 if s > 0 else .6)
            r2 = r + s * 2.1; P, Q = (pt(a, r2), pt(b, r2))[::s]
            for i in range(0, H + 1, 1 if lv() else 2):
                y = 10 + i * h; qd((P[0], y - .34, P[1]), (Q[0], y - .34, Q[1]), (Q[0], y, Q[1]), (P[0], y, P[1]), 'plaster', 0xf7efe2)
                if lv(): qd((p[0], y - .34, p[1]), (q[0], y - .34, q[1]), (Q[0], y - .34, Q[1]), (P[0], y - .34, P[1]), 'plaster', 0xe4d9c8); i < H and qd((P[0], y, P[1]), (Q[0], y, Q[1]), (Q[0], y + 1.05, Q[1]), (P[0], y + 1.05, P[1]), 'glass', RAIL)
        V = [(*pt(a, R + 2.1), 0), (*pt(b, R + 2.1), 0), (*pt(b, R - T - 2.1), 0), (*pt(a, R - T - 2.1), 0)]; face('concrete', 0xc9c0ae, [(x, Y + .02, z) for x, z, _ in V], [(0, 1, 2, 3)]); lv() and H < F and bush_row(*(lambda u, v: (min(u, v), max(u, v)))(pt(a, R)[0], pt(b, R)[0]), pt((a + b) / 2, R)[1], 1.0, 1.0, 0x5f8f3e, Y) if lv() else None
    for j in range(n):  # the ribs
        H = max(tops[max(0, j - 1)], tops[min(n - 2, j)]); a = rib(j)
        with at(0, 0, c0, a): bx(-.22, .22, 10, 10 + H * h + 1.6, R - T - 2.5, R + 2.6, 'plaster', 0xfcf8f0, 'b'); lv() and bx(-.1, .1, 10 + H * h + 1.6, 10 + H * h + 1.8, R - 2, R + 2.5, 'neon', 0xffc0a0, 'b')


# ---------------------------------------------------------------- the older ones, on the bay side and at Hallandale

@tall('slab_a', 92)
def slab_a():
    """Nineteen-seventies: a long white slab, a gallery of balconies, lift towers at the ends."""
    F, h = 26, 3.0; W, D = 62, 15; y0 = 4; top = y0 + F * h
    P = rr(W, D, 0, 0); qd((-W / 2, y0, D / 2), (W / 2, y0, D / 2), (W / 2, top, D / 2), (-W / 2, top, D / 2), 'room', GLASS, uv=(0, 0, 15, F), seed=.3); qd((W / 2, y0, -D / 2), (-W / 2, y0, -D / 2), (-W / 2, top, -D / 2), (W / 2, top, -D / 2), 'room', GLASS, uv=(0, 0, 15, F), seed=.8)
    for i in range(0, F + 1):
        y = y0 + i * h
        for s in (1, -1):
            z = s * D / 2; bx(-W / 2, W / 2, y - .22, y, z, z + s * 1.7, 'plaster', 0xf6f3ea, 'b' if not lv() else '', tint=1)
            if i < F: bx(-W / 2, W / 2, y, y + (.95 if lv() else .8), z + s * 1.62, z + s * 1.7, 'plaster' if i % 2 else 'glass', 0xf0e2c8 if i % 2 else 0x8fb0b4, 'lrb', tint=i % 2)
    for k in range(16 if lv() else 6):
        x = -W / 2 + W * k / (15 if lv() else 5); [bx(x - .11, x + .11, y0, top, s * D / 2, s * (D / 2 + 1.62), 'plaster', 0xf6f3ea, 'tb', tint=1) for s in (1, -1)]
    for s in (-1, 1): bx(s * W / 2, s * (W / 2 + 5), 0, top + 5, -5, 6, 'plaster', 0xf6f3ea, 'b', tint=1); bx(s * W / 2 + s * 5.02, s * W / 2 + s * 5.05, 6, top + 3, -.8, 1.4, 'room', GLASS, 'fktb')
    bx(-W / 2, W / 2, top, top + 1, -D / 2, D / 2, 'concrete', 0xb9b4a8, 'b'); bx(-9, 9, top + 1, top + 4.6, -4, 4, 'plaster', 0xe4dfd2, 'b'); bx(-W / 2 + 1, W / 2 - 1, 0, y0, -D / 2 + 1, D / 2 - 1, 'room', GLASS, 'tb'); [cb(x, 0, D / 2 + 1, .8, y0, .8, 'plaster', 0xf6f3ea, 'tb', tint=1) for x in np.linspace(-W / 2 + 1, W / 2 - 1, 9 if lv() else 4)]


@tall('slab_b', 79)
def slab_b():
    """A pink star of three wings."""
    F, h = 23, 3.05; y0 = 5; top = y0 + F * h
    for k in range(3):
        with at(0, 0, 0, k * TAU / 3 + PI):
            for s in (-1, 1):
                with at(s * 6.5, 0, -14, s * PI / 2):
                    qd((-12, 0, 0), (12, 0, 0), (12, top, 0), (-12, top, 0), 'plaster', 0xf2b8a6, tint=1)
                    for j in range(5 if lv() else 2):
                        q = 5 if lv() else 2; x = -12 + 24 * (j + .5) / q; w = 24 / q * .36; qd((x - w, y0, .05), (x + w, y0, .05), (x + w, top - .8, .05), (x - w, top - .8, .05), 'room', GLASS, uv=(j, 0, j + 1, F), seed=.1 * k + .3 * (s > 0))
                        for i in range(0, F, 1 if lv() else 2): y = y0 + i * h; bx(x - w - .25, x + w + .25, y - .2, y + .95 if lv() else y + 1.2, .02 if not lv() else 1.2, 1.35, 'plaster', 0xfdf3ea, 'kb' if lv() else 'k', tint=0); lv() and bx(x - w - .25, x + w + .25, y - .2, y, .02, 1.25, 'plaster', 0xfdf3ea, 'k')
            bx(-6.5, 6.5, 0, top, -26.4, -26, 'plaster', 0xf2b8a6, 'fb', tint=1); qd((2.2, y0, -26.45), (-2.2, y0, -26.45), (-2.2, top - 1, -26.45), (2.2, top - 1, -26.45), 'room', GLASS, uv=(0, 0, 1, F)); bx(-6.8, 6.8, top, top + 1.1, -26.6, 0, 'plaster', 0xfdf3ea, 'b')
    turn([(8.2, 0), (8.2, top + 5)], 6, 'plaster', 0xf2b8a6, a0=0, smooth=20, tint=1); turn([(9, top + 5), (9, top + 6)], 6, 'plaster', 0xfdf3ea, smooth=20, cap='tb')


@tall('slab_c', 56)
def slab_c():
    """A cream block of the eighties with round balconies on the corners."""
    F, h = 16, 3.1; y0 = 4.6
    top = tower(lambda i: rr(30, 18, 4.5, 4), F, h, y0, bal=lambda i, u: 2.0 if abs(math.sin(u * TAU * 2)) > .55 else .25, n=(28, 12), same=True, col=0xf4ead6, bay=3.8, seed=.15, party=[.06, .19, .31, .44, .56, .69, .81, .94], tint=1, railk='plaster', rail=0xfaf4e6)
    P = rr(28, 16, 3, 2); band(P, P, 0, y0, 'room', GLASS, 4, (30, 31)); bx(-5, 5, top + .9, top + 4, -4, 4, 'plaster', 0xe9dfcc, 'b')


@tall('slab_d', 41)
def slab_d():
    """A modern block with a deep white frame."""
    F, h = 11, 3.2; y0 = 4.4; W, D = 36, 17; top = y0 + F * h
    for s in (1, -1):
        with at(0, 0, 0, 0 if s > 0 else PI):
            qd((-W / 2 + 1, y0, D / 2 - 1.8), (W / 2 - 1, y0, D / 2 - 1.8), (W / 2 - 1, top, D / 2 - 1.8), (-W / 2 + 1, top, D / 2 - 1.8), 'room', GLASS, uv=(0, 0, 9, F), seed=.35 * s)
            for i in range(1, F): y = y0 + i * h; bx(-W / 2 + .9, W / 2 - .9, y - .25, y + .02, D / 2 - 1.8, D / 2 - .1, 'plaster', 0xf6f4ee, 'lr'); lv() and [bx(x, x + 7.6, y + .02, y + 1.08, D / 2 - .2, D / 2 - .14, 'glass', RAIL, 'kblr') for x in np.arange(-W / 2 + 1.2 + (i % 2) * 2, W / 2 - 8, 8.6)]
            if lv(): [bx(x - .12, x + .12, y0, top, D / 2 - 1.8, D / 2 - .15, 'plaster', 0xf6f4ee, 'tb') for x in np.linspace(-W / 2 + 1 + 8.5, W / 2 - 9.5, 3)]; louvres(-W / 2 + 1.2, -W / 2 + 5, y0 + .2, top, D / 2 - .3, 'wood', 0xb07a48, .8, .06)
            bx(-W / 2, W / 2, y0 - .6, y0, D / 2 - 2, D / 2, 'plaster', 0xfaf8f2); bx(-W / 2, W / 2, top, top + 1, D / 2 - 2, D / 2, 'plaster', 0xfaf8f2)
    for s in (-1, 1): bx(s * W / 2, s * (W / 2 - 1), y0 - .6, top + 1, -D / 2, D / 2, 'plaster', 0xfaf8f2, ''); [qd(*[(s * (W / 2 + .03), y, z * s) for y, z in ((y0 + i * h + .9, 3.2), (y0 + i * h + .9, -3.2), (y0 + i * h + 2.6, -3.2), (y0 + i * h + 2.6, 3.2))], 'room', GLASS, uv=(0, i, 2, i + 1)) for i in range(F)] if lv() else None
    deck(rr(W, D, 0, 0), top + .4, 'concrete', 0xb5b0a5); bx(-4, 5, top, top + 3.4, -4, 3, 'plaster', 0xe4e0d6, 'b'); P = rr(W - 4, D - 5, 0, 0); band(P, P, 0, y0 - .5, 'room', GLASS, 4, (20, 21)); [cb(x, 0, z, .7, y0, .7, 'plaster', 0xfaf8f2, 'tb') for x in (-15, -5, 5, 15) for z in (7.4, -7.4)]


@tall('bal_a', 104)
def bal_a():
    """Bal Harbour: travertine terraces, deep and planted, bronze in between."""
    F, h = 25, 3.7; y0 = 8; k = (36, 14)
    top = tower(lambda i: rr(44 - (i > 20) * 6, 18, 2, 1), F, h, y0, bal=lambda i, u: 2.9 if .1 < (u * 2) % 1 < .9 or i % 5 else .4, n=k, col=0xe6d8be, rail=0xb9c9c6, bay=4.6, seed=.62, edge=.5, party=[.05, .11, .17, .23, .55, .61, .67, .73], under=0xcbb898, tops=range(0, 25, 3))
    if lv():
        for i in range(1, F, 3):
            y = y0 + i * h; [bush_row(x - 2.2, x + 2.2, 11.2, .7, .5, 0x5f8a3c, y) for x in ((-14, 3, 15) if i % 2 else (-5, 9))]
    P = rr(20, 10, 1, 1); band(P, P, top + .9, top + 6, 'room', GLASS, 4, (40, 41)); S = grow(P, 2); band(S, S, top + 6, top + 6.5, 'plaster', 0xe6d8be); deck(S, top + 6.5, 'concrete', 0xbfb298); lv() and deck(S, top + 6, 'wood', 0x9a6a3c, False); lv() and [palmlet(x, 0, top + .9, 3.4, seed=x) for x in (-14, 14, -17)]


@tall('bal_b', 111)
def bal_b():
    """Bal Harbour: a curved blade of pale glass, white fins at both ends."""
    F, h = 27, 3.6; y0 = 8; w = 52
    out = lambda i: poly2([(x, 9.5 - 5 * (x / 26) ** 2) for x in np.linspace(-26, 26, 9)] + [(x, -5.5 - 5 * (x / 26) ** 2) for x in np.linspace(26, -26, 9)])
    top = tower(out, F, h, y0, bal=lambda i, u: 2.0 if (u * 2) % 1 > .06 and (u * 2) % 1 < .86 else .1, n=(40, 16), same=True, col=0xf5f6f4, bay=4.3, seed=.9, party=[.06, .12, .18, .24, .31, .37], smooth=50)
    for s in (-1, 1): bx(s * 26.4 - .4, s * 26.4 + .4, y0 - 1, top + 4.5, -12.8, 7.5, 'plaster', 0xfcfcfa, 'b')
    S = grow(out(0), 2); band(S, S, top + 4, top + 4.6, 'plaster', 0xfcfcfa); deck(S, top + 4.6, 'concrete', 0xc9c6bc); lv() and deck(S, top + 4, 'plaster', 0xe9e7e0, False); P = split(grow(out(0), -3), 40 if lv() else 16); band(P, P, top + .9, top + 4, 'room', GLASS, 4.3, (30, 31)); neon(split(S, 24), top + 4.15, .2, 0xcfeaff)
