"""What the models along I-95 share, on top of city_west_kit.py: whole walls of equal windows, plain blocks with a roof on them, frames
for the painted pictures, steel lattice and leaves on a wall."""
from city_west_kit import *

TAN, SAND_, CREAM, GREY = 0xd9c9ab, 0xe6dcc6, 0xf3ecdc, 0x9b9c9a
ORANGE, TEAL, PINK, NAVY, RED, YELLOW = 0xf08a24, 0x1fa39a, 0xef6fa6, 0x22365c, 0xc8312c, 0xf3c33a


def some(count, x0, x1, **o):
    """Like row(), for things that have an n of their own."""
    return [dict(o, x=x0 + (x1 - x0) * (i + .5) / count, seed=hashy(i, o.get('y', 0), 3)) for i in range(count)]


def strata(x0, x1, y0, floors, fh, n, kind, col, w=1.5, h=1.5, sill=.95, k='slide', tint=1, edge=.6, **o):
    """A wall facing +z with n equal windows on each of its floors. Far away the windows of a floor are one strip of glass."""
    top = y0 + floors * fh
    if lv() == 0:
        qd((x0, y0, 0), (x1, y0, 0), (x1, top, 0), (x0, top, 0), kind, col, tint=tint)
        for f in range(floors): y = y0 + f * fh + sill; qd((x0 + edge, y, .04), (x1 - edge, y, .04), (x1 - edge, y + h, .04), (x0 + edge, y + h, .04), 'room', 0x10181c, uv=(0, f, n, f + 1), seed=hashy(x0, y0))
        return
    facade(x0, x1, y0, top, [q for f in range(floors) for q in row(n, x0, x1, y=y0 + f * fh + sill, w=w, h=h, k=k, sill=o.get('sills', False), **{a: b for a, b in o.items() if a != 'sills'})], kind, col, tint=tint)


def ribbon(x0, x1, y0, floors, fh, glass=.6, kind='concrete', col=CREAM, tint=1, bay=3.2, seed=0, z=0, out=.12, dark=0x10181c):
    """Bands of glass and wall, one of each a floor; the wall stands proud of the glass."""
    n = max(1, round((x1 - x0) / bay)); g = fh * glass
    for f in range(floors):
        y = y0 + f * fh; qd((x0, y + fh - g, z), (x1, y + fh - g, z), (x1, y + fh, z), (x0, y + fh, z), 'room', dark, uv=(0, f, n, f + 1), seed=seed)
        bx(x0, x1, y, y + fh - g, z - .05, z + out, kind, col, 'klr' if lv() else 'klrtb', tint=tint)
        if lv() == 2:
            for i in range(1, n): x = x0 + (x1 - x0) * i / n; bx(x - .035, x + .035, y + fh - g, y + fh, z, z + .07, 'metal', 0x6d7276, 'ktb')


def shed_walls(w, d, h, kind='metal', col=CREAM, tint=1, items=None, left=None, right=None, back=None, margin=.6):
    """Four walls of a block whose front is at z = 0."""
    facade(-w / 2, w / 2, 0, h, items or [], kind, col, tint, margin)
    with side('l', w, d): facade(-d / 2, d / 2, 0, h, left or [], kind, col, tint, margin)
    with side('r', w, d): facade(-d / 2, d / 2, 0, h, right or [], kind, col, tint, margin)
    if lv():
        with side('k', w, d): facade(-w / 2, w / 2, 0, h, back or [], kind, col, tint, margin)
    else:
        with side('k', w, d): qd((-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, h, 0), (-w / 2, h, 0), kind, col, tint=tint)


def flat_roof(w, d, y, up=.7, t=.25, kind='plaster', col=CREAM, tint=1, cope=WHITE, roof=0xb7b3a8, units=2, seed=1):
    """A flat roof with its parapet and air conditioners (front at z = 0)."""
    parapet(-w / 2, w / 2, -d, 0, y - up, up, t, kind, col, cope, roof, tint)
    if lv():
        for i in range(units): x = (hashy(i, seed) - .5) * w * .66; z = -d * (.3 + .45 * hashy(i, seed, 5)); ac(x, y - up, z, 1.7, 1.25, 1.5, hashy(i, 7) * 3)
        vent(w * .31, y - up, -d * .4); vent(-w * .36, y - up, -d * .62, 1, .2)


def loggia(x0, x1, y, d, col=WHITE, front='glass', fcol=0x9fc4c4, h=1.05, t=.2, tint=0, posts=0):
    """A balcony with a solid or a glass front, light enough to repeat fifty times."""
    bx(x0, x1, y - t, y, 0, d, 'concrete', col, 'k', tint=tint)
    if lv() == 0: return qd((x0, y, d), (x1, y, d), (x1, y + h, d), (x0, y + h, d), front, fcol)
    bx(x0, x1, y + .06, y + h - .05, d - .07, d - .03, front, fcol, 'lrb'); bx(x0, x0 + .04, y + .06, y + h - .05, 0, d - .03, front, fcol, 'kfb'); bx(x1 - .04, x1, y + .06, y + h - .05, 0, d - .03, front, fcol, 'kfb')
    if lv() == 2: bx(x0 - .02, x1 + .02, y + h - .05, y + h, d - .1, d, 'metal', 0xd8dbdc, 'k'); [bx(x - .03, x + .03, y, y + h, d - .1, d - .02, 'metal', 0xb9bdbf, 'b') for x in np.linspace(x0 + .03, x1 - .03, max(2, round((x1 - x0) / 1.8)))]


def case(x0, x1, y0, y1, z, t=.4, col=0x2a2c32, kind='metal', back=True, trim=None):
    """A sign box: the picture is hung on its front (z + t) by the game."""
    bx(x0 - .1, x1 + .1, y0 - .1, y1 + .1, z, z + t, kind, col, '' if back else 'k')
    if trim is not None and lv():
        for q in ((x0 - .16, x1 + .16, y1 + .02, y1 + .14), (x0 - .16, x1 + .16, y0 - .14, y0 - .02)): bx(*q, z + .02, z + t + .05, 'neon', trim, 'k')
        if lv() == 2: [bx(a, a + .12, y0 - .02, y1 + .02, z + .02, z + t + .05, 'neon', trim, 'ktb') for a in (x0 - .16, x1 + .04)]


def lattice(p, q, w, n, r=.05, col=STEEL, web=.03, kind='metal'):
    """A square lattice mast or beam between two points, w wide, in n panels."""
    p, q = np.asarray(p, float), np.asarray(q, float); d, u, v = basis(q - p); K = [(u * a + v * b) * w / 2 for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))]; s = 5 if lv() == 2 else 3
    if lv() == 0: return rod(p, q, w * .32, kind, col, 4)
    for k in K: rod(p + k, q + k, r, kind, col, s)
    m = n if lv() == 2 else max(2, n // 2)
    for i in range(m):
        a, b = p + (q - p) * i / m, p + (q - p) * (i + 1) / m
        for j in range(4): e, f = K[j], K[(j + 1) % 4]; rod(a + (e if i % 2 else f), b + (f if i % 2 else e), web, kind, col, 3)


def ivy(w, h, z=0, n=170, seed=0, gap=None, cols=(0x3f7a2c, 0x5a9136, 0x2f6426, 0x74a344)):
    """Leaves hanging down a wall from its top, thick above and thin below. Use in a model with leaf=True."""
    n = n if lv() == 2 else n // 3 if lv() else n // 9; big = {2: 1.15, 1: 1.75, 0: 3.0}[lv()]; V, F, C, N = [], [], [], 0; P = [(-1, 0), (-.45, .62), (.25, .5), (1, 0), (.25, -.5), (-.45, -.62)] if lv() == 2 else [(-1, 0), (0, .8), (1, 0), (0, -.8)]; m = len(P)
    for i in range(n):
        x = (hashy(i, seed) - .5) * w; reach = h * (.35 + .62 * abs(math.sin(x * 1.3 + seed) * math.cos(x * .47 + seed * 2))); y = h - reach * hashy(i, seed, 1) ** 1.35 + .1; s = (.17 + .15 * hashy(i, seed, 2)) * big; t = hashy(i, seed, 3) * TAU if lv() < 2 else -PI / 2 + 2.2 * (hashy(i, seed, 3) - .5); e = z + .05 + .16 * hashy(i, seed, 4)
        a = np.array([math.cos(t), math.sin(t), .0]) * s; b = np.array([-math.sin(t), math.cos(t), .55 * (hashy(i, 9) - .5)]) * s; c = np.array([x, y, e]); V += [c + a * u + b * v for u, v in P]; F.append(tuple(range(N, N + m))); N += m; C += [lin(shade(cols[i % len(cols)], .75 + .5 * hashy(i, seed, 6)))] * m
    face('leaf', np.array(C), V, F, sway=.12, smooth=80)


def relief(pts, z, d, col, kind='concrete', **k):
    """A flat shape standing out from a wall by d."""
    poly(pts, z, z + d, kind, col, edge=shade(col, .86), **k)


def oval(x, y, rx, ry, n=14, a0=0, tilt=0):
    n = n if lv() == 2 else max(6, n // 2); c, s = math.cos(tilt), math.sin(tilt); return [(x + math.cos(a) * rx * c - math.sin(a) * ry * s, y + math.cos(a) * rx * s + math.sin(a) * ry * c) for a in [a0 + i * TAU / n for i in range(n)]]


def ribbon2(path, w, z, d, col, kind='concrete', **k):
    """A bent stripe in relief along points (x, y); w one width or one per point."""
    P = np.asarray(path, float); T = np.gradient(P, axis=0); T /= np.maximum(1e-9, np.linalg.norm(T, axis=1))[:, None]; W = np.broadcast_to(np.asarray(w, float), (len(P),)); L = np.stack([-T[:, 1], T[:, 0]], 1) * W[:, None] / 2; A, B = P + L, P - L; V, F = [], []
    for i in range(len(P)): V += [(*A[i], z), (*A[i], z + d), (*B[i], z + d), (*B[i], z)]
    for i in range(len(P) - 1): F += [(i * 4 + j, i * 4 + 4 + j, i * 4 + 5 + j, i * 4 + 1 + j) for j in range(3)]
    F += [(0, 1, 2, 3), tuple((len(P) - 1) * 4 + j for j in (3, 2, 1, 0))]
    face(kind, col, V, [f[::-1] for f in F], smooth=30, **k)


def car(x, z, ry=0, col=0xffffff, y=0):
    """A car for a rack, a lift or the far row of a car park: only its shape."""
    with at(x, y, z, ry):
        n = lv(); P = [(-2.2, .35), (-2.25, .8), (-1.6, .95), (-.95, 1.42), (.55, 1.45), (1.25, .98), (2.1, .85), (2.2, .35)]
        with at(0, 0, 0, -PI / 2): poly(P, -.86, .86, 'paint', col, back=True); n and bx(-1.05, .8, .98, 1.36, -.865, .865, 'glass', 0x10161a, 'tblr')
        if n: [cyl(0, 0, 0, 0, 0, 0, 'rubber', 0) for _ in ()]; [rod((sx * .8 - .1, .33, sz * 1.35), (sx * .8 + .1, .33, sz * 1.35), .33, 'rubber', 0x17181b, 8, cap=True) for sx in (-1, 1) for sz in (-1, 1)]
