"""Building blocks for the towers and terraces along A1A (city_a1a_*.py), on top of those of city_west_kit.py.

A tower is a stack of outlines: `tower(...)` takes the outline of its glass for every storey, [(x, z)] running anticlockwise seen from
above (rr, oval, poly2 make them), and how far the floor slab stands out in front of the glass. Close up is never closer than the
street, so towers have two levels: 1 with every slab, its underside, glass rails and party walls, and 0 with the slabs' edges only.
"""
from city_west_kit import *
import city_west_kit as west

GLASS, RAIL, SLAB, SEA = 0x10181c, 0xa9c6c8, 0xf3f0e8, 0x2f8fa0
LIGHT, WARM, COOL = 0xfff1d6, 0xffc98a, 0xbfe6ff


def ell(n, a, b, p=2.0, a0=-PI / 2):
    """Super-ellipse with half axes a, b: p 2 is an ellipse, 4 a soft box. Starts at the front."""
    out = []
    for i in range(n):
        t = a0 + i / n * TAU; c, s = math.cos(t), math.sin(t)
        out.append((math.copysign(abs(c) ** (2 / p), c) * a, -math.copysign(abs(s) ** (2 / p), s) * b))
    return np.array(out)


def rr(w, d, r=3.0, k=3):
    """A box w by d with round corners, k steps a corner (k 0: sharp)."""
    if k == 0 or r <= 0: return np.array([(-w / 2, d / 2), (w / 2, d / 2), (w / 2, -d / 2), (-w / 2, -d / 2)], float)
    out = []
    for cx, cz, a in ((w / 2 - r, d / 2 - r, -PI / 2), (w / 2 - r, -d / 2 + r, 0), (-w / 2 + r, -d / 2 + r, PI / 2), (-w / 2 + r, d / 2 - r, PI)):
        for i in range(k + 1): t = a + i / k * PI / 2; out.append((cx + math.cos(t) * r, cz - math.sin(t) * r))
    return np.array(out)


def poly2(pts): return np.array(pts, float)


def split(P, n):
    """The same outline with n points evenly spaced along it."""
    P = np.asarray(P, float); Q = np.vstack([P, P[:1]]); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]); t = np.linspace(0, L[-1], n + 1)[:-1]
    return np.stack([np.interp(t, L, Q[:, 0]), np.interp(t, L, Q[:, 1])], 1)


def grow(P, d):
    """An outline moved outward by d (one number, or one per point)."""
    P = np.asarray(P, float); a, b = np.roll(P, 1, 0), np.roll(P, -1, 0); T = b - a; T /= np.maximum(1e-9, np.linalg.norm(T, axis=1))[:, None]
    e = P - a; e /= np.maximum(1e-9, np.linalg.norm(e, axis=1))[:, None]; N = np.stack([-T[:, 1], T[:, 0]], 1); M = np.stack([-e[:, 1], e[:, 0]], 1)
    k = np.clip((N * M).sum(1), .5, 1); return P + N * (np.broadcast_to(np.asarray(d, float), (len(P),)) / k)[:, None]


def band(P, Q, y0, y1, kind, col, bay=0, v=(0, 1), smooth=40, mask=None, seed=0, **k):
    """A closed strip of wall between outline P at y0 and Q at y1. bay: metres to a window bay (uv for 'room')."""
    P, Q = np.asarray(P, float), np.asarray(Q, float); n = len(P); j = np.arange(n + 1) % n
    V = np.concatenate([np.stack([P[j, 0], np.full(n + 1, y0), P[j, 1]], 1), np.stack([Q[j, 0], np.full(n + 1, y1), Q[j, 1]], 1)]); uv = None
    if bay:
        L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[j], axis=0), axis=1))]); u = L / L[-1] * max(1, round(L[-1] / bay)); uv = np.concatenate([np.stack([u, np.full(n + 1, v[0])], 1), np.stack([u, np.full(n + 1, v[1])], 1)])
    F = [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n) if mask is None or mask[i]]
    if F: face(kind, col, V, F, uv, smooth=smooth, seed=seed, **k)


def deck(P, y, kind, col, up=True, hole=None, mask=None, **k):
    """A flat floor (or, up False, a ceiling) with outline P; hole: outline of the same length it stops at."""
    P = np.asarray(P, float); n = len(P)
    if hole is None: V = [(x, y, z) for x, z in P]; return face(kind, col, V, [tuple(range(n)) if up else tuple(range(n))[::-1]], smooth=20, **k)
    H = np.asarray(hole, float); V = [(x, y, z) for x, z in P] + [(x, y, z) for x, z in H]; F = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n) if mask is None or mask[i]]
    if F: face(kind, col, V, F if up else [f[::-1] for f in F], smooth=20, **k)


def tower(out, floors, h, y0=10.0, bal=1.6, col=SLAB, rail=RAIL, glass=GLASS, bay=4.0, n=(24, 12), edge=.34, party=(), under=None, tint=0, railk='glass', smooth=40, seed=0, same=False, skip=(), g0=0, first=0, tops=()):
    """floors storeys of h metres from y0 up. out(i): the outline of storey i; bal: metres of balcony, or bal(i, u) with u 0..1 round
    the building. party: places u where a wall divides the balconies. same: the outline never changes, so the glass is one piece."""
    L1 = lv() > 0; m = n[0] if L1 else n[1]; u = np.arange(m) / m; get = lambda i: split(out(i), m); B = (lambda i: np.array([bal(i, x) for x in u])) if callable(bal) else (lambda i: np.full(m, float(bal)))
    if same: band(get(0), get(0), y0, y0 + floors * h, 'room', glass, bay, (g0, g0 + floors), smooth, seed=seed)
    for i in range(first, floors):
        y = y0 + i * h; P = get(i); b = B(i)
        if not same: band(P, P, y, y + h, 'room', glass, bay, (g0 + i, g0 + i + 1), smooth, seed=seed)
        if i in skip: continue
        S = grow(P, b); band(S, S, y - edge, y, 'plaster', col, smooth=smooth, tint=tint)
        if L1:
            deck(S, y - edge, 'plaster', under or shade(col, .9), False, P, mask=np.maximum(b, np.roll(b, -1)) > .2, tint=tint)
            if i in tops: deck(S, y, 'plaster', shade(col, .9), True, P)
            if rail is not None: w = (b > .5) & (np.roll(b, -1) > .5); R = grow(P, np.maximum(.05, b - .07)); band(R, R, y, y + 1.08, railk, rail, smooth=smooth, mask=w)
    y = y0 + floors * h; P = get(floors - 1); S = grow(P, B(floors - 1)); band(S, S, y - edge, y + .9, 'plaster', col, smooth=smooth, tint=tint); deck(S, y + .9, 'concrete', 0xb9b4a9)
    if L1: deck(S, y - edge, 'plaster', under or shade(col, .9), False, P)
    for p in party:
        for i0, i1 in (((first, floors),) if same else [(i, i + 1) for i in range(first, floors)]):
            P = split(out(i0), 64); k = int(round(p * 64)) % 64; q = P[k]; bb = bal(i0, p) if callable(bal) else bal; Q = grow(P, bb - .02)[k]; d = Q - q; L = np.linalg.norm(d)
            if L < .3: continue
            t = np.array([-d[1], d[0]]) / L * .13; a, b2 = y0 + i0 * h, y0 + i1 * h - (0 if same else edge)
            V = [(*(q + t), a), (*(Q + t), a), (*(Q - t), a), (*(q - t), a), (*(q + t), b2), (*(Q + t), b2), (*(Q - t), b2), (*(q - t), b2)]; V = [(x, y_, z) for x, z, y_ in V]; F = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)]
            face('plaster', shade(col, .97), V, [f[::-1] for f in F], tint=tint); 
    return y0 + floors * h


def up_strip(P, i, y0, y1, w, d, kind, col, **k):
    """A thin upright rib at point i of an outline, w wide, standing d out from it."""
    P = np.asarray(P, float); p = P[i % len(P)]; N = grow(P, 1.0)[i % len(P)] - p; N /= np.linalg.norm(N); T = np.array([-N[1], N[0]]) * w / 2
    a, b, c, e = p - T, p - T + N * d, p + T + N * d, p + T; V = [(x, y, z) for y in (y0, y1) for x, z in (a, b, c, e)]; F = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)]
    n = np.cross(np.subtract(V[2], V[1]), np.subtract(V[5], V[1])); out = np.array([N[0], 0, N[1]]); face(kind, col, V, F if n @ out > 0 else [f[::-1] for f in F], **k)


def neon(P, y, h=.25, col=COOL, grow_=.06): Q = grow(P, grow_); band(Q, Q, y, y + h, 'neon', col)


def jet(x, z, y0, h, r=.16, col=0xf4fbff):
    """Water shooting up: white, narrowing, with a crown of drops."""
    n = 6 if lv() == 2 else 4; turn([(r * .5, y0), (r * .55, y0 + h * .55), (r, y0 + h * .86), (r * .5, y0 + h)], n, 'fabric', col, x, z, smooth=80, sway=.12)
    if lv() == 2: turn([(r * 2.6, y0 + .02), (r * 1.2, y0 + h * .3), (r * .5, y0 + h * .55)], n, 'fabric', shade(col, .97), x, z, smooth=80, cap='', sway=.1)


def basin(x, z, w, d, y=.45, rim=.35, col=0xd9d0c0, water=0x3fb6c4, r=None):
    """A stone pool above the ground."""
    O = ell(20 if lv() == 2 else 12, w / 2, d / 2, 2 if r is None else 2 + r); I = grow(O, -rim); O, I = O + (x, z), I + (x, z)
    band(O, O, 0, y, 'stone', col); deck(O, y, 'stone', shade(col, 1.04), True, I)
    if lv(): band(I[::-1], I[::-1], y - .2, y, 'stone', shade(col, .9))
    deck(I, y - .12, 'pool', water)


def bush_row(x0, x1, z, h=.8, d=.8, col=0x4f7f34, y=0):
    """A clipped hedge as part of a model."""
    if lv() == 0: return bx(x0, x1, y, y + h, z - d / 2, z + d / 2, 'leaf', col, 'b')
    n = max(2, int((x1 - x0) / (.5 if lv() == 2 else 1.4))); V, F, C = [], [], []; prof = [(-.5, 0), (-.52, .7), (-.38, 1), (.38, 1), (.52, .7), (.5, 0)]
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        for j, (a, b) in enumerate(prof): e = .06 * (hashy(i, j, z) - .5); V.append((x, y + b * h * (1 + e), z + a * d * (1 + e * 1.5))); C.append(lin(shade(col, .8 + .4 * hashy(i, j, x0))))
    for i in range(n):
        for j in range(5): a = i * 6 + j; F.append((a, a + 6, a + 7, a + 1)[::-1])
    F += [tuple(range(6)), tuple(range(n * 6, n * 6 + 6))[::-1]]; face('leaf', np.array(C), V, F, smooth=60)


def palmlet(x, z, y=0, h=5.0, col=0x4f8232, seed=0):
    """A small palm built into a model (roof gardens), cheap."""
    n = 9 if lv() == 2 else 6; rod((x, y, z), (x + .2, y + h, z), .13, 'bark', 0x9a8468, 5, .09)
    V, F = [], []
    for i in range(n):
        a = i / n * TAU + seed; d = np.array([math.cos(a), 0, math.sin(a)]); s = np.array([-d[2], 0, d[0]]) * .34; b = len(V); o = np.array([x + .2, y + h, z]); r = 1.9 + .5 * hashy(i, seed)
        V += [o, o + d * r * .5 + s + (0, .55, 0), o + d * r * .5 - s + (0, .55, 0), o + d * r - (0, .5, 0)]; F += [(b, b + 1, b + 3, b + 2), (b, b + 2, b + 3, b + 1)]
    face('leaf', col, V, F, smooth=80, sway=.4)


def name_wall(txt, w, h, col=0xe9e2d4, let=0xc9a04a, size=.7, kind='stone', y=0, d=.5, z=0, lk='chrome'):
    """A low wall with raised letters."""
    slab(-w / 2, w / 2, y, y + h, z - d, z, kind, col, .03); words(txt, size, lk, let, 0, y + h * .52, z, .07, far=False, space=1.12)
    if lv() == 2: bx(-w / 2 + .3, w / 2 - .3, y + .06, y + .1, z + .02, z + .1, 'lamp', LIGHT)
