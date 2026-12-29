"""Hollywood after dark: an amusement park beside the road and a stadium."""
import json, os, re
from city_i95_kit import *

COASTER = json.loads(re.search(r'COASTER = (\[.*?\]);', open(os.path.join(os.path.dirname(__file__), '..', 'js', 'kits', 'fl-i95-paths.js')).read()).group(1))


@model('coaster', reach=4)
def coaster():
    """The roller coaster, 140 by 50 m and 42 m high: red rails on white steel."""
    P = [np.array(p, float) for p in spline([tuple(p) for p in COASTER] + [tuple(COASTER[0])], {2: 7, 1: 3, 0: 1}[lv()])][:-1]; n = len(P); S = []
    for i in range(n): t = P[(i + 1) % n] - P[i - 1]; s = np.cross((0, 1, 0), t); S.append(s / max(1e-6, np.linalg.norm(s)))
    k = {2: 5, 1: 4, 0: 3}[lv()]
    for o in ((-.65, .65) if lv() else (0,)): pipe([tuple(p + s * o + (0, .35, 0)) for p, s in zip(P, S)], .13 if lv() else .5, 'paint', 0xe8322a, k, closed=True)
    if lv(): pipe([tuple(p - (0, .35, 0)) for p in P], .24, 'paint', 0xe8322a, k, closed=True); pipe([tuple(p + s * .95 + (0, .2, 0)) for p, s in zip(P, S)], .07, 'neon', 0xffc04a, 3, closed=True)
    if lv() == 2: [rod(tuple(P[i] + S[i] * .65 + (0, .3, 0)), tuple(P[i] - S[i] * .65 + (0, .3, 0)), .05, 'paint', 0xf4f1ea, 3) for i in range(0, n, 2)]
    for i in range(0, n, {2: 5, 1: 3, 0: 2}[lv()]):
        p, s = P[i], S[i]
        if p[1] < 2.5: continue
        w = 1.0 + p[1] * .11
        for o in (-1, 1): rod((p[0] + s[0] * o * w, 0, p[2] + s[2] * o * w), tuple(p + s * o * .5 - (0, .3, 0)), .16 if lv() else .3, 'paint', 0xf4f1ea, 5 if lv() == 2 else 3)
        if lv() == 2:
            for y in np.arange(6, p[1] - 2, 7): e = .5 + (w - .5) * (1 - y / p[1]); rod((p[0] - s[0] * e, y, p[2] - s[2] * e), (p[0] + s[0] * e, y, p[2] + s[2] * e), .08, 'paint', 0xf4f1ea, 3)
    bx(-58, -34, 1.6, 2.2, 11, 21, 'concrete', 0xd8d0c0, 'b'); bx(-60, -32, 7.4, 8, 10, 22, 'paint', 0x2f6fd0, ''); [cyl(x, z, 2, 7.4, .2, 6 if lv() == 2 else 3, 'paint', 0xf4f1ea) for x in (-57, -46, -35) for z in (12, 20)]
    if lv(): bx(-60.1, -31.9, 7.5, 7.8, 9.9, 22.1, 'neon', 0x46d8ff, 'tb')


@model('coaster_car', reach=1)
def coaster_car():
    """One car of the train, nose along +z, standing on the path."""
    loft([[(x * w, .5 + y, z) for x, y in ((-1, 0), (1, 0), (1, .75), (-1, .75))] for z, w in ((-1.5, .8), (-.3, .95), (1.0, .85), (1.5, .5))], 'paint', 0xffc21e, smooth=20)
    if lv(): [cb(x, 1.15, z, .5, .85, .3, 'rubber', 0x24262c) for x in (-.42, .42) for z in (-.9, .2)]


@model('drop_tower', reach=4)
def drop_tower():
    """A 56 m tower that lets its ring of seats fall."""
    r, H = 1.5, 54; lattice_ = [(x, z) for x in (-r, r) for z in (-r, r)]
    for x, z in lattice_: rod((x, 0, z), (x, H, z), .2, 'paint', 0xf4f1ea, 5 if lv() == 2 else 3)
    if lv():
        m = 14 if lv() == 2 else 7
        for i in range(m):
            a, b = H * i / m, H * (i + 1) / m
            for (x, z), (u, w) in zip(((-r, -r), (r, -r), (r, r), (-r, r)), ((r, -r), (r, r), (-r, r), (-r, -r))): rod((x, a, z), (u, b, w), .08, 'paint', 0x3a7ae0, 3)
    for x, z in lattice_: bx(x - .08 + (.24 if x > 0 else -.24), x + .08 + (.24 if x > 0 else -.24), 2, H, z - .08, z + .08, 'neon', 0xff4ad0, 'tb')
    turn([(3.4, H), (3.8, H + 1), (2.4, H + 3.4), (.2, H + 5.4)], 12 if lv() == 2 else 6, 'paint', 0x3a7ae0); cb(0, H + 5.4, 0, .3, .6, .3, 'neon', 0xff3a2a); cyl(0, 0, 0, 1.2, 7, 16 if lv() == 2 else 8, 'concrete', 0xe8dcc8)


@model('drop_ring', reach=1)
def drop_ring():
    n = 16 if lv() == 2 else 8; turn([(2.1, 0), (3.0, 0), (3.0, 1.0), (2.1, 1.0)], n, 'paint', 0xffc21e, cap=''); turn([(3.02, .1), (3.08, .3), (3.02, .5)], n, 'neon', 0x46d8ff, cap='')
    if lv(): [cb(math.cos(a) * 3.35, -.2, math.sin(a) * 3.35, .55, 1.3, .55, 'rubber', 0x24262c) for a in np.linspace(0, TAU, 13)[:-1]]


@model('flyer_mast', reach=4)
def flyer_mast():
    """The mast of the star flyer, 48 m."""
    cyl(0, 0, 0, 1, 6, 14 if lv() == 2 else 7, 'concrete', 0xe8dcc8); cyl(0, 0, 1, 48, 1.0, 10 if lv() == 2 else 5, 'paint', 0xf4f1ea, .7); turn([(1.4, 48), (1.8, 49), (.2, 53)], 10, 'paint', 0xe8322a)
    if lv(): [turn([(1.0 - y * .006, y), (1.12 - y * .006, y + .35), (1.0 - y * .006, y + .7)], 10, 'neon', c, cap='') for y, c in zip(range(4, 48, 4), (0xff4ad0, 0x46d8ff, 0xffc04a) * 4)]


@model('flyer_ring', reach=1)
def flyer_ring():
    """Its turning star with the swings flung out."""
    n = 16 if lv() == 2 else 10; turn([(1.3, -.5), (6.6, .5), (7, .9), (6.6, 1.1), (1.3, 1.9)], n, 'paint', 0x3a7ae0, cap=''); turn([(6.9, .55), (7.15, .8), (6.9, 1.05)], n, 'neon', 0xffc04a, cap='')
    for i in range(n): a = i / n * TAU; c, s = math.cos(a), math.sin(a); rod((c * 6.6, .5, s * 6.6), (c * 10.6, -4.6, s * 10.6), .035 if lv() == 2 else .06, 'metal', 0xdfe3e4, 3); lv() and cb(c * 10.8, -5.5, s * 10.8, .6, .95, .6, 'paint', (0xe8322a, 0xffc21e, 0x2fa86a)[i % 3])


@model('park_gate', reach=2)
def park_gate():
    """The gate: two striped towers with cone roofs and an arch between. Name: 14 by 3 at y 10.5, z .8."""
    for s in (-1, 1):
        for i in range(6): cyl(s * 11, 0, i * 2, i * 2 + 2, 2.6, 14 if lv() == 2 else 7, 'plaster', 0xe8483a if i % 2 else 0xfaf4e8, cap='')
        turn([(3.2, 12), (.15, 19)], 14 if lv() == 2 else 7, 'paint', 0x2f6fd0, s * 11, 0); lv() and turn([(3.1, 11.9), (3.35, 12.1), (3.1, 12.3)], 14, 'neon', 0xffc04a, s * 11, 0, cap=''); face('fabric', 0xffc21e, [(s * 11, 21, 0), (s * 11 + 1.8, 20.4, 0), (s * 11, 19.8, 0)], [(0, 1, 2), (2, 1, 0)]); rod((s * 11, 18.6, 0), (s * 11, 21, 0), .06, 'metal', 0xdfe3e4, 3)
    bx(-8.6, 8.6, 9, 13.6, -.7, .7, 'paint', 0x2f6fd0, ''); lv() and [bx(-8.8, 8.8, y, y + .2, -.8, .82, 'neon', 0xffc04a, 'tb') for y in (8.9, 13.5)]
    [cb(x, 0, .4, 1.6, 2.9, 1.6, 'paint', 0xffc21e, 'b') for x in (-6, -2, 2, 6)]


@model('tent_big', reach=2)
def tent_big():
    """A striped round tent, 22 m across: the carousel or the circus."""
    n = 24 if lv() == 2 else 12
    for i in range(n):
        a, b = i / n * TAU, (i + 1) / n * TAU; c = 0xe8322a if i % 2 else 0xfaf4e8; p = lambda t, r, y: (math.cos(t) * r, y, math.sin(t) * r)
        qd(p(b, 10, 0), p(a, 10, 0), p(a, 10, 4.4), p(b, 10, 4.4), 'fabric', c); qd(p(b, 11, 4), p(a, 11, 4), p(a, 5, 8), p(b, 5, 8), 'fabric', c); qd(p(b, 5, 8), p(a, 5, 8), p(a, .3, 13.6), p(b, .3, 13.6), 'fabric', c)
    rod((0, 13, 0), (0, 16.5, 0), .08, 'metal', 0xdfe3e4, 4); face('fabric', 0xffc21e, [(0, 16.5, 0), (2, 15.9, 0), (0, 15.3, 0)], [(0, 1, 2), (2, 1, 0)]); lv() and turn([(11, 3.95), (11.15, 4.1), (11, 4.25)], n, 'neon', 0xffd88a, cap='')


@model('stand_booth', reach=1.4)
def stand_booth():
    """A booth of the fair: a striped awning, prizes on the wall; 6 m wide. The canvas takes the copy's colour."""
    bx(-3, 3, 0, 3.4, -3, -2.9, 'wood', 0xf6e2b8, 'f' if 0 else ''); [bx(x - .1, x + .1, 0, 3.4, -3, 0, 'wood', 0xf6e2b8) for x in (-2.95, 2.95)]; bx(-3, 3, 0, 1.0, -.4, 0, 'wood', 0xffffff, tint=1)
    for i in range(8): a, b = -3.2 + i * .8, -2.4 + i * .8; qd((a, 2.8, 1.1), (b, 2.8, 1.1), (b, 4.1, -1.4), (a, 4.1, -1.4), 'fabric', 0xffffff if i % 2 else 0xfaf4e8, tint=i % 2); qd((b, 4.1, -1.4), (b, 3.4, -3.1), (a, 3.4, -3.1), (a, 4.1, -1.4), 'fabric', 0xffffff if i % 2 else 0xfaf4e8, tint=i % 2)
    bx(-2.8, 2.8, 3.1, 3.2, -1, -.9, 'lamp', 0xffd88a); lv() == 2 and [ball(-2.4 + .6 * i, 1.5 + .6 * j, -2.7, .22, 'fabric', (0xff6a9a, 0x46c8f0, 0xffc21e, 0x7ad06a)[(i * 3 + j) % 4], 6, 4) for i in range(9) for j in range(3)]


@model('stadium', reach=8)
def stadium():
    """A football stadium for 60 000: a bowl with spiral ramps in its corners and a sail of a roof over each side; 210 by 170 m, 48 m high.
    Names: 40 by 6 at y 30, z 87.5 (both long sides)."""
    m = {2: 56, 1: 32, 0: 20}[lv()]; T = np.linspace(0, TAU, m + 1); sq = lambda t, a, b: (a * math.copysign(abs(math.cos(t)) ** .62, math.cos(t)), b * math.copysign(abs(math.sin(t)) ** .62, math.sin(t)))
    R = [(102, 82, 0), (102, 82, 5), (100, 80, 5.02), (100, 80, 16), (103, 83, 16.02), (103, 83, 21), (101, 81, 21.02), (104, 84, 31), (100, 80, 31.02), (62, 42, 5), (60, 40, 1.5)]
    K = [('stone', 0xe4dccb), ('concrete', 0xbdb5a4), ('room', 0x142430), ('concrete', 0xf4efe4), ('concrete', 0xf4efe4), ('concrete', 0xbdb5a4), ('metal', 0xf4f4f0), ('concrete', 0xd8d0c0), None, ('concrete', 0xc9c4b6)]
    for j, k in enumerate(K):
        (a, b, y), (c, d, z) = R[j], R[j + 1]
        for i in range(m):
            t, u = T[i], T[i + 1]; p = lambda t, a, b, y: (sq(t, a, b)[0], y, sq(t, a, b)[1])
            if k: qd(p(u, a, b, y), p(t, a, b, y), p(t, c, d, z), p(u, c, d, z), k[0], k[1], uv=(i * 2, 0, i * 2 + 2, 3) if k[0] == 'room' else None, seed=.3)
            else:
                for q in range(3 if lv() else 1):  # the seats, in stripes of the club's colours
                    n = 3 if lv() else 1; f = lambda q: (a + (c - a) * q / n, b + (d - b) * q / n, y + (z - y) * q / n); A, B = f(q), f(q + 1); qd(p(u, *A), p(t, *A), p(t, *B), p(u, *B), 'fabric', (0x1f9a98, 0xf08a3a)[(i // 3 + q) % 4 == 0])
    qd((-58, 1.6, 38), (58, 1.6, 38), (58, 1.6, -38), (-58, 1.6, -38), 'grass', 0x3a9a3a); [bx(x - .3, x + .3, 1.6, 1.68, -30, 30, 'paint', 0xf4f4f0, 'f' * 0 + 'b') for x in (np.linspace(-50, 50, 11) if lv() else ())]
    n = {2: 20, 1: 12, 0: 5}[lv()]
    for s in (-1, 1):  # the sails: outer edge high, inner edge out over the seats
        X = np.linspace(-84, 84, n + 1); f = lambda x: 36 + 9 * math.cos(x / 84 * PI / 2)
        for a, b in zip(X, X[1:]): Q = [(a, f(a) - 5, s * 92), (b, f(b) - 5, s * 92), (b, f(b), s * 46), (a, f(a), s * 46)]; Q = Q if s > 0 else Q[::-1]; qd(*Q, 'fabric', 0xfaf8f2); qd(*[(x, y - .5, z) for x, y, z in Q[::-1]], 'fabric', 0xe8e2d4); lv() and qd(*[(x, y - (.5 if i > 1 else 0), s * 45.9) for i, (x, y) in enumerate(((a, f(a)), (b, f(b)), (b, f(b)), (a, f(a))))][::-s], 'lamp', 0xfff6e0)
        for x in (-66, -22, 22, 66): rod((x, 0, s * 90), (x * 1.02, 58 - abs(x) * .16, s * 96), .7, 'metal', 0xf4f4f0, 8 if lv() == 2 else 4); lv() and [rod((x * 1.02, 58 - abs(x) * .16, s * 96), (x + e, f(x + e), s * 47), .14, 'metal', 0xf4f4f0, 3) for e in (-12, 12)]
        bx(-21, 21, 26.6, 33.6, min(s * 85, s * 87), max(s * 85, s * 87), 'metal', 0x15313a, ''); lv() and bx(-21.2, 21.2, 26.3, 26.6, min(s * 85, s * 87.2), max(s * 85, s * 87.2), 'neon', 0x46f0d8, 'tb')
    for x in (-1, 1):
        for z in (-1, 1): [turn([(9, y), (9.4, y), (9.4, y + 1.1), (9, y + 1.1)], 16 if lv() == 2 else 8, 'concrete', 0xf4efe4, x * 92, z * 74, cap='b') for y in ((0, 5, 10, 15, 20, 25) if lv() else (0, 12, 25))]; cyl(x * 92, z * 74, 0, 28, 3, 8 if lv() else 5, 'concrete', 0xd8d0c0)
