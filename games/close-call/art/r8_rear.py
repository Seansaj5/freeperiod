"""The tail of the R8: lamps, honeycomb grille and the hot side behind it, diffuser, pipes, wing, plate, badges.

build(s, c) makes the left half and cuts its openings into the body skin; middle(s, c) is what must not be mirrored.
Most pieces are drawn on a `Sheet`: the tail's surface as a flat board, where a is the way along the surface from the
middle of the car (metres), y the height and d how far a point stands proud of the paint (minus: inside the car).
"""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import r8_spec as S

RV, SV = FrontView(-1), SideView()
RV.only = SV.only = None
RED, AMBER = 0xff1626, 0x9a4a08
INK, BLACK, GRAPH, DARK, STEEL = 0x07080a, 0x0d0e12, 0x23262d, 0x30333a, 0xb4bac3
MIDDLE = {'blade', 'plateset', 'badges', 'centre', 'stamps', 'meshmid'}
_sheet = {}


# ------------------------------------------------------------------------------------------------ tools

class Sheet:
    """The tail between two heights, measured once so that pieces can be laid on it quickly and in any number."""

    def __init__(k, s, y0, y1, ref=None, soft=.045, ny=26, nx=110, turn=46, pivot=(.60, -1.60), side=1.42, level=False):
        ref = (y0 + y1) / 2 if ref is None else ref; k.Y = np.linspace(y0, y1, ny); px, pz = pivot
        # straight in from behind as far as the pivot, then round the corner and on along the car's side
        rays = [((x, -4.0), (0, 1.0)) for x in np.linspace(0, px, nx)]; rays += [((px + 3 * math.sin(t), pz - 3 * math.cos(t)), (-math.sin(t), math.cos(t))) for t in np.linspace(0, side, turn + 1)[1:]]
        P = np.empty((len(rays), ny, 3)); N = np.empty_like(P)
        def hit(r, y):
            c = s.hit(Vector((r[0][0], y, r[0][1])), (r[1][0], 0, r[1][1])); return s.near((r[0][0] + 2.6 * r[1][0], y, r[0][1] + 2.6 * r[1][1])) if c is None else c
        for i, r in enumerate(rays):
            for j, y in enumerate(k.Y): c = hit(r, y); P[i, j] = c[:]; N[i, j] = s.normal(c)[:]
        m = np.array([hit(r, ref)[:] for r in rays]); k.A = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(m, axis=0), axis=1))]); k.X, k.Z, k.P, k.N = np.maximum.accumulate(m[:, 0] + np.arange(len(m)) * 1e-7), m[:, 2], P, N
        # softened directions for the inside, so that deep pieces near the corner do not fold over
        E = np.concatenate([N[::-1] * [-1, 1, 1], N]); a = np.concatenate([-k.A[::-1] - 1e-6, k.A]); w = np.exp(-.5 * ((k.A[:, None] - a[None]) / soft) ** 2) * np.gradient(a)
        k.M = np.einsum('ij,jkl->ikl', w / w.sum(1)[:, None], E); k.M[..., 1] *= 0 if level else 1; k.M /= np.linalg.norm(k.M, axis=2)[:, :, None]

    def a(k, x): return np.sign(x) * np.interp(np.abs(x), k.X, k.A)

    def az(k, z): return np.interp(z, k.Z[-40:], k.A[-40:])  # by how far forward it is, on the car's side

    def ay(k, pts): return np.array([(k.a(p[0]), p[1]) for p in pts])

    def find(k, p):
        """How far out a point of the car is on this board, at its own height."""
        j = int(np.clip(round((p[1] - k.Y[0]) / (k.Y[1] - k.Y[0])), 0, len(k.Y) - 1)); q = k.P[:, j]; i = int(np.argmin(np.linalg.norm(q - np.array(p), axis=1))); i = min(max(i, 1), len(q) - 2)
        a, b = (q[i - 1], q[i]) if np.linalg.norm(q[i - 1] - p) < np.linalg.norm(q[i + 1] - p) else (q[i], q[i + 1]); n0 = i - 1 if a is q[i - 1] or np.allclose(a, q[i - 1]) else i; f = np.clip((np.array(p) - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1); return k.A[n0] + (k.A[n0 + 1] - k.A[n0]) * f

    def at(k, a, y, d=0.0):
        """Points for arrays of a, y, d (any shape that fits together). Below the board its lowest row goes straight down."""
        a, y, d = np.broadcast_arrays(np.asarray(a, float), np.asarray(y, float), np.asarray(d, float)); sg = np.where(a < 0, -1.0, 1.0); b = np.abs(a)
        i = np.interp(b, k.A, np.arange(len(k.A))) + np.maximum(0, b - k.A[-1]) * 0; j = (y - k.Y[0]) / (k.Y[1] - k.Y[0]); low = np.minimum(0, j) * (k.Y[1] - k.Y[0]); j = np.maximum(0, j); i0 = np.clip(i.astype(int), 0, len(k.A) - 2); j0 = np.clip(np.floor(j).astype(int), 0, len(k.Y) - 2); u, v = (i - i0)[..., None], (j - j0)[..., None]
        mix = lambda G: (G[i0, j0] * (1 - u) + G[i0 + 1, j0] * u) * (1 - v) + (G[i0, j0 + 1] * (1 - u) + G[i0 + 1, j0 + 1] * u) * v
        p = mix(k.P); n = np.where((d < 0)[..., None], mix(k.M), mix(k.N)); n /= np.linalg.norm(n, axis=-1)[..., None]; p = p + n * d[..., None]; p[..., 1] += low; p[..., 0] *= sg
        return p

    def frame(k, a, y, d=0.0):
        """A place to stand something on the tail: x to the reader's right, y up, z out of the car."""
        p, q, r = k.at(a, y, d), k.at(a - .002, y, d), k.at(a, y + .002, d); return frame(p, q - p, r - p)


def opening(s, T, poly, slant=.55, depth=.03, slot='trim', col=INK, roll=.0022, **kw):
    """Cut an outline drawn on the sheet out of the body, looking at the corner from behind and outside, and fold its edge in.
    Returns the piece that was cut out. (Skin.hole would also fold edges elsewhere on the car that happen to lie in line.)"""
    v = View((-slant, 0, 1)); v.only = lambda c: c.z < -1.60 and c.x > -.05; P = T.at(poly[:, 0], poly[:, 1], 0.0); piece = s.cut([v.uv(Vector(q)) for q in P], v)
    E = np.roll(P, -1, 0) - P; ll = np.maximum(1e-12, (E * E).sum(1))
    def near(co):
        q = np.array(co[:]); t = np.clip(((q - P) * E).sum(1) / ll, 0, 1); return np.min(np.linalg.norm(P + E * t[:, None] - q, axis=1)) < .0045
    for loop, closed in s.rims(near):
        if len(loop) > 3: lip(loop, s, depth, slot, col, roll, None, closed, **kw)
    return piece


def sheet(s, name, *a, **kw):
    if name not in _sheet or _sheet[name][0] is not s: _sheet[name] = (s, Sheet(s, *a, **kw))
    return _sheet[name][1]


def quads(n, m, wrap=False):
    """Faces of an n by m grid of points."""
    return [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(n - 1) for j in range(m if wrap else m - 1)]


def solid(V, F, slot, col, **kw):
    return outward(Part(V, F, slot, col, **{'smooth': 32, **kw}))


def many(blocks, F, slot, col, **kw):
    """The same faces over many sets of points (k, points, 3), as one part. col: one colour, or one per point (k, points, 3)."""
    B = np.asarray(blocks, float); k, m = B.shape[:2]; G = np.array([f for f in F if len(f) == 4], int).reshape(-1, 4); T = [f for f in F if len(f) != 4]
    vol = 0.0  # which way round: decided on the first block
    for f in F:
        a = B[0][f[0]]
        for i in range(1, len(f) - 1): vol += np.dot(a - B[0].mean(0), np.cross(B[0][f[i]] - B[0].mean(0), B[0][f[i + 1]] - B[0].mean(0)))
    if vol < 0 and not kw.get('open'): G = G[:, ::-1]; T = [f[::-1] for f in T]
    kw.pop('open', None)
    FF = [tuple(q) for i in range(k) for q in (G + i * m).tolist()] + [tuple(v + i * m for v in f) for i in range(k) for f in T]
    if not isinstance(col, int): col = np.asarray(col, float).reshape(-1, 3)
    return Part(B.reshape(-1, 3), FF, slot, col, **{'smooth': 32, **kw})


def tint(hexes): return np.array([lin(h) for h in hexes])


def side_of(path, closed):
    """For each point of a flat path: the direction across it, long enough that corners keep their width."""
    P = np.asarray(path, float); n = len(P); d = np.roll(P, -1, 0) - P
    if not closed: d[-1] = d[-2]
    d /= np.maximum(1e-9, np.linalg.norm(d, axis=1))[:, None]; e = np.roll(d, 1, 0)
    if not closed: e[0] = d[0]
    a, b = np.stack([d[:, 1], -d[:, 0]], 1), np.stack([e[:, 1], -e[:, 0]], 1); m = a + b; m /= np.maximum(1e-9, np.linalg.norm(m, axis=1))[:, None]
    return m / np.maximum(.45, (m * a).sum(1))[:, None]


def ribbon(T, path, prof, slot, col, closed=False, scale=None, caps=True, **kw):
    """Push an outline (across, proud) along a path drawn on the sheet. Across is to the right of the way you go."""
    P = np.asarray(path, float); Q = np.asarray(prof, float); n, m = len(P), len(Q); W = side_of(P, closed); k = np.ones(n) if scale is None else np.asarray(scale, float)
    A = P[:, None, :] + W[:, None, :] * (Q[None, :, :1] * k[:, None, None]); V = T.at(A[..., 0], A[..., 1], np.broadcast_to(Q[None, :, 1], (n, m))).reshape(-1, 3); F = quads(n, m, True)
    if closed: F += [((n - 1) * m + j, (n - 1) * m + (j + 1) % m, (j + 1) % m, j) for j in range(m)]
    elif caps: F += [tuple(range(m))[::-1], tuple((n - 1) * m + j for j in range(m))]
    if not isinstance(col, int): col = np.tile(np.asarray(col, float), (n, 1))
    p = Part(V, F, slot, col, **{'smooth': 40, **kw}); return outward(p)


def bar(w, h, r=.0012, lift=0.0, n=2):
    """A bar w wide and h high with rounded upper edges, standing on lift."""
    c = [(-w / 2, lift)]
    for i in range(n + 1): a = PI / 2 * i / n; c.append((-w / 2 + r - math.cos(a) * r, lift + h - r + math.sin(a) * r))
    for i in range(n + 1): a = PI / 2 * i / n; c.append((w / 2 - r + math.sin(a) * r, lift + h - r + math.cos(a) * r))
    return c + [(w / 2, lift)]


def inset(poly, o):
    """A closed outline moved inwards by o."""
    P = np.asarray(poly, float); area = np.sum(P[:, 0] * np.roll(P[:, 1], -1) - np.roll(P[:, 0], -1) * P[:, 1]); return P + side_of(P, True) * o * (-1 if area > 0 else 1)


def clipped(poly, a, b):
    """What is left of a polygon to the left of the line a -> b."""
    out = []; n = np.array([-(b[1] - a[1]), b[0] - a[0]]); n = n / np.linalg.norm(n)
    for i in range(len(poly)):
        p, q = np.asarray(poly[i], float), np.asarray(poly[(i + 1) % len(poly)], float); dp, dq = (p - a) @ n, (q - a) @ n
        if dp >= -1e-9: out.append(p)
        if dp * dq < -1e-16: out.append(p + (q - p) * dp / (dp - dq))
    return out


def area(p):
    p = np.asarray(p, float); return abs(np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1])) / 2 if len(p) > 2 else 0


def fill(T, poly, d, slot, col, **kw):
    """A flat panel on the sheet, facing out of the car."""
    P = np.asarray(poly, float); cu = plate(P, 0.0, slot, col, **kw); k = np.array(cu.V); low = np.unique(np.round(k[:, 2], 6))[0]; keep = [f for f in cu.F if all(abs(cu.V[i][2] - low) < 1e-6 for i in f)]
    cu.V = T.at(k[:, 0], k[:, 1], d); cu.F = keep; cu.smooth = 60; return clean(cu)


def strip(T, q, d, slot, col, name):
    """A long four-cornered face [inner low, outer low, outer high, inner high] that keeps to the curve of the tail."""
    q = np.array(q); u = np.linspace(0, 1, S.pick(7, 13, 25))[:, None]; lo, hi = q[0] * (1 - u) + q[1] * u, q[3] * (1 - u) + q[2] * u; return turn_in(grid(np.stack([T.at(lo[:, 0], lo[:, 1], d), T.at(hi[:, 0], hi[:, 1], d)], 1), slot, col, name=name), (.5, .5, -9))


def tub(T, poly, rows, slot, col, bottom=True, **kw):
    """A pocket: the outline stepped down through rows of (inset, proud), closed at the bottom."""
    R = np.stack([np.concatenate([inset(poly, o), np.full((len(poly), 1), d)], 1) for o, d in rows]); n, m = R.shape[:2]; V = T.at(R[..., 0], R[..., 1], R[..., 2]).reshape(-1, 3); F = quads(n, m, True)
    if bottom: V = np.concatenate([V, T.at(R[-1, :, 0].mean(), R[-1, :, 1].mean(), rows[-1][1])[None]]); F += [((n - 1) * m + j, (n - 1) * m + (j + 1) % m, n * m) for j in range(m)]
    if not isinstance(col, int): col = np.concatenate([np.repeat(tint(col), m, 0), tint(col[-1:])] if bottom else [np.repeat(tint(col), m, 0)])
    p = Part(V, F, slot, col, **{'smooth': 38, **kw}); a, b, c = (V[i] for i in F[0][:3]); area = np.sum(poly[:, 0] * np.roll(poly[:, 1], -1) - np.roll(poly[:, 0], -1) * poly[:, 1])
    if area > 0: p.F = [f[::-1] for f in p.F]
    return p


def screw(M, r=.0045, h=.0022, slot='metal', col=STEEL, n=None, torx=True):
    """A button-head screw with a star recess, its head towards +z of M."""
    n = n or S.pick(6, 10, 24)
    if S.LEVEL < 2: return lathe([(r, 0), (r, h * .5), (r * .6, h), (0, h)], n, slot, col, M, name='screws')
    lathe([(r * 1.45, 0), (r * 1.45, h * .22), (r * 1.3, h * .30), (r * 1.02, h * .30)], n, slot, col, M, name='screws')
    lathe([(r, h * .25), (r, h * .60), (r * .90, h * .86), (r * .66, h), (r * .46, h)], n, slot, col, M, name='screws')
    lathe([(r * .46, h), (r * .42, h * .35), (0, h * .35)], n, slot, 0x15161a, M, shape=lambda a: 1 + .16 * math.cos(6 * a), name='screws')


def hexbolt(M, r=.005, h=.004, col=STEEL, slot='metal'):
    n = S.pick(6, 6, 12)
    lathe([(r * 1.6, 0), (r * 1.6, h * .25), (r * 1.4, h * .32), (r, h * .32)], S.pick(6, 8, 18), slot, col, M, name='screws')
    lathe([(r, h * .3), (r, h * .9), (r * .88, h), (0, h)], 6, slot, col, M, smooth=20, name='screws')


# ------------------------------------------------------------------------------------------------ tail lamps

LAMP = rounded([(.462, .680), (.474, .655), (.897, .650), (.908, .766), (.566, .777)], [.006, .006, .010, .016, .020], 5)


def lamp(s):
    """Behind a smoked cover: a bar of light with two risers at its outer end, all of it made of separate upright fins,
    over chambers with reflector cells; below it the reversing lamp and the indicator."""
    T = sheet(s, 'lamp', .640, .790, .712); best = S.LEVEL == 2
    out = T.ay(dense(LAMP, S.pick(.06, .025, .012), True)); a0, a1 = out[:, 0].min(), out[:, 0].max(); W = a1 - a0
    piece = opening(s, T, out, depth=.010, slot='trim', col=INK, roll=.0022, name='lampseal')
    # the gap's rubber, then the cover: a thick clear shell with a rolled edge
    if S.LEVEL: ribbon(T, inset(out, .0016), [(-.0012, -.004), (-.0010, -.0016), (0, -.0008), (.0010, -.0016), (.0012, -.004)], 'trim', INK, True, name='lampseal')
    s.patch(piece, 'lens', 0xd8a8a8, lift=-.0012, name='lampcover')
    if S.LEVEL: ribbon(T, inset(out, .0062), [(-.0030, -.0020), (-.0030, -.0105), (.0004, -.0105), (.0004, -.0032), (.0016, -.0020)], 'gloss', 0x3a060a, True, name='lampbezel')
    # the pocket, stepped like a real housing
    tub(T, out, [(.0018, -.002), (.0030, -.012), (.0085, -.0135), (.0100, -.017), (.0112, -.034), (.0150, -.036), (.0165, -.058)], 'gloss', [0x120304, 0x1a0406, 0x24060a, 0x1c0508, 0x180406, 0x200608, 0x120304], name='lamphouse')
    top = lambda a: np.interp(a, [a0, a0 + W * .008, T.a(.566) - .004, a1], [.683, .690, .7735, .7640])
    base = lambda a: .6825 + .0165 * (1 - ease((a - a0) / (W * .92))) * .9   # the bar's lower edge climbs a little towards the middle of the car
    thick = lambda a: np.interp(a, [a0, a0 + .10 * W, a0 + .6 * W, a1], [.0050, .0095, .0170, .0185])
    lean = .22
    # the outline of the light: along the bar, up two risers, with round inner corners
    R1, R2 = (a1 - .064 * W, .0285), (a1 - .255 * W, .0225)   # where each riser stands on the bar, and its width
    crest = .7545
    def height(a):
        h = base(a) + thick(a); full = np.minimum(crest, top(a + lean * .06) - .010)
        for c, w in (R1, R2):
            k = np.where((a > c - w / 2) & (a < c + w / 2), 1.0, 0.0); h = np.where(k > 0, full, h)
            r = .024; e = np.clip((c - w / 2 - a) / r, 0, 1); inner = base(a) + thick(a) + r * (1 - np.sqrt(np.maximum(0, 1 - (1 - e) ** 2))); h = np.where((a <= c - w / 2) & (a > c - w / 2 - r), np.maximum(h, np.minimum(inner, full)), h)
            r = .007; e = np.clip((a - c - w / 2) / r, 0, 1); outer = base(a) + thick(a) + r * (1 - np.sqrt(np.maximum(0, 1 - (1 - e) ** 2))); h = np.where((a >= c + w / 2) & (a < c + w / 2 + r), np.maximum(h, np.minimum(outer, full)), h)
        return h
    lo, hi = a0 + .020, R1[0] + R1[1] / 2
    pitch = S.pick(.0125, .0082, .0043); n = int(round((hi - lo) / pitch)); A = lo + (np.arange(n) + .5) * (hi - lo) / n; pitch = (hi - lo) / n
    # each fin: a slim upright blade of light guide, bright on its nose and darker down its flanks
    w, nose, deep = pitch * S.pick(.80, .66, .56), -.0125, S.pick(-.024, -.032, -.036); b = min(w * .38, .0011)
    sect = [(-w / 2, deep, 0), (-w / 2, nose - b, 1), (-w / 2 + b, nose, 2), (w / 2 - b, nose, 2), (w / 2, nose - b, 1), (w / 2, deep, 0)] if best else [(-w / 2, deep, 0), (-w * .40, nose, 2), (w * .40, nose, 2), (w / 2, deep, 0)]
    if best: sect[1:1] = [(-w / 2, nose - .0075, 3)]; sect[-1:-1] = [(w / 2, nose - .0075, 3)]
    shades = tint([0x30040a, 0xd01020, 0xff2a30, 0x8a0a16]); q = np.array([(x[0], x[1]) for x in sect]); kc = np.array([x[2] for x in sect]); m = len(q)
    foot = A[:, None] + q[None, :, 0]; y0, y1 = base(foot), height(foot); y1 = np.where(np.ptp(y1, axis=1)[:, None] > .008, y1.min(1)[:, None], y1); t = list(np.linspace(0, 1, S.pick(2, 3, 5)))
    ys = np.stack([y0 + (y1 - y0) * f for f in t] if not best else [y0, y0 + .0009] + [y0 + (y1 - y0) * f for f in t[1:-1]] + [y1 - .0009, y1], 1)
    k = ys.shape[1]; dd = np.broadcast_to(q[None, None, :, 1], (n, k, m)).copy(); aa = foot[:, None, :] + lean * (ys - .690)
    if best: dd[:, [0, -1]] = np.where(dd[:, [0, -1]] > nose - .002, dd[:, [0, -1]] - .0011, dd[:, [0, -1]])
    V = T.at(aa, ys, dd); F = quads(k, m, True) + [tuple(range(m))[::-1], tuple((k - 1) * m + j for j in range(m))]
    many(V.reshape(n, -1, 3), F, 'tail', np.broadcast_to(shades[kc][None, None], (n, k, m, 3)), name='lampfins', smooth=28)
    # the light guide they grow out of fills the gaps with a deeper red
    g0, g1 = A - pitch / 2, A + pitch / 2; mid = height(A); Y = np.stack([base(g0) - .0010, base(g1) - .0010, np.minimum(height(g1 - 1e-5), mid + .004), np.minimum(height(g0 + 1e-5), mid + .004)], 1); AA = np.stack([g0, g1, g1, g0], 1) + lean * (Y - .690)
    many(np.concatenate([T.at(AA, Y, -.0265), T.at(AA, Y, -.042)], 1), [(3, 2, 1, 0), (3, 7, 6, 2), (0, 1, 5, 4)], 'tail', np.broadcast_to(np.repeat(tint([0x8c0814, 0x24040a]), 4, 0)[None], (n, 8, 3)), name='lampguide', smooth=20, open=True)
    chambers(T, a0, a1, W, base, thick, height, top, lean, R1, R2, crest); lowband(T, a0, a1, W, base)
    if best: board(T, a0, a1, W, base)


def sheet_(P, slot, col, **kw):
    """A strip of points as a surface that faces out of the car."""
    P = np.asarray(P, float); F = quads(*P.shape[:2]); a, b, c = (P.reshape(-1, 3)[i] for i in F[len(F) // 2][:3]); n = np.cross(b - a, c - a); o = a - np.array([0, .6, -1.2])
    return Part(P.reshape(-1, 3), F if n @ o > 0 else [f[::-1] for f in F], slot, col, **{'smooth': 50, **kw})


def cells(T, poly, r, d, h, slot, col, rings=2, mid=None, **kw):
    """Pillow-shaped reflector cells side by side over an outline."""
    P = np.asarray(poly, float); lo, hi = P.min(0), P.max(0); dx, dy = r * math.sqrt(3), r * 1.5; C = []
    for j in range(int((hi[1] - lo[1]) / dy) + 2):
        for i in range(int((hi[0] - lo[0]) / dx) + 2):
            c = (lo[0] + (i + .5 * (j % 2)) * dx, lo[1] + j * dy)
            if inside(P, c): C.append(c)
    if not C: return None
    C = np.array(C); ang = np.arange(6) * TAU / 6 + PI / 6; prof = [(.965, 0), (.72, .62), (.38, .93)][:rings + 1]
    A = np.stack([C[:, 0, None] + r * f * np.cos(ang) for f, _ in prof], 1); Y = np.stack([C[:, 1, None] + r * f * np.sin(ang) for f, _ in prof], 1); D = np.array([d + h * g for _, g in prof])[None, :, None]
    V = np.concatenate([T.at(A, Y, D).reshape(len(C), -1, 3), T.at(C[:, 0], C[:, 1], d + h)[:, None]], 1); m = len(prof) * 6
    F = quads(len(prof), 6, True) + [(m - 6 + j, m - 6 + (j + 1) % 6, m) for j in range(6)]
    if mid is not None: col = np.broadcast_to(np.concatenate([np.repeat(lin(col)[None] + (lin(mid) - lin(col))[None] * np.array([g for _, g in prof])[:, None], 6, 0), lin(mid)[None]])[None], V.shape)
    p = many(V, F, slot, col, open=True, **{'smooth': 24, **kw}); a, b, c = (p.V[i] for i in p.F[0][:3])
    if np.cross(b - a, c - a) @ (T.at(*C[0], .1) - T.at(*C[0], 0.0)) < 0: p.F = [f[::-1] for f in p.F]
    return p


def chambers(T, a0, a1, W, base, thick, height, top, lean, R1, R2, crest):
    """The brake lamp: three pairs of slanting chambers and one between the risers, each a pocket full of reflector cells."""
    best = S.LEVEL == 2; bar_top = lambda a: base(a) + thick(a)
    slope = .80; mid = .7275; rows = [(.7285, .7560), (.7060, .7255)]
    right = R2[0] - R2[1] / 2 - .012; left = T.a(.566) - .035
    cuts = np.linspace(left, right, 4); boxes = []
    for r, (y0, y1) in enumerate(rows):
        for i in range(3):
            a, b = cuts[i] + .0022, cuts[i + 1] - .0022; f = slope if i < 2 else (slope + lean) / 2; e = slope
            q = [(a + e * (y0 - mid), max(y0, float(bar_top(a)) + .004)), (b + f * (y0 - mid), max(y0, float(bar_top(b)) + .004)), (b + f * (y1 - mid), y1), (a + e * (y1 - mid), y1)]; boxes.append((q, i, r))
        a, b = R2[0] + R2[1] / 2 + .009, R1[0] - R1[1] / 2 - .005; yb = max(y0, float(bar_top(b)) + (.010 if r else .003)); boxes.append(([(a + lean * (yb - .69), yb), (b + lean * (yb - .69), yb), (b + lean * (y1 - .69), y1), (a + lean * (y1 - .69), y1)], 3, r))
    for q, i, r in boxes:
        q = rounded(q, .0035, S.pick(1, 2, 4)); 
        # a raised frame with a thin lit line on it, the pocket, the cells at its bottom
        ribbon(T, q, bar(.0024, .016, .0007, -.0345), 'gloss', 0x4a0a12, True, name='lampchamber')
        if S.LEVEL: ribbon(T, q, bar(.0008, .0008, .0003, -.0187, 1), 'tail', 0x5c0810, True, name='lampline')
        tub(T, inset(q, .0011), [(0, -.022), (.0008, -.0345), (.0022, -.0365)], 'gloss', [0x54101a, 0x3c0a12, 0x5c1019], name='lampchamber')
        if S.LEVEL: cells(T, inset(q, .0034), S.pick(.006, .0060, .0027), -.0365, S.pick(.001, .0014, .0010), 'tail', 0x1c0306, S.pick(0, 1, 2), 0x78101a, name='lampcells')
        if S.LEVEL:  # the brake light's own bar of LEDs across each pocket
            y = np.mean(q[:, 1]); xs = [p[0] for p in q if abs(p[1] - y) < .012]; u0, u1 = min(xs) + .010, max(xs) - .010
            if u1 - u0 > .012:
                ribbon(T, [(a, y) for a in np.linspace(u0, u1, S.pick(2, 3, 9))], bar(.0050, .006, .0014, -.0335, 3), 'gloss', 0x5a0c14, name='lampbrake')
                k = max(2, int((u1 - u0) / S.pick(.02, .013, .0062)))
                for a in np.linspace(u0 + .002, u1 - .002, k): dome(T, a, y, -.0275, .0016, .0012, 'tail', 0x9c101a)
    # a row of LED pairs under the upper edge
    k = S.pick(0, 7, 13)
    for a in np.linspace(T.a(.566) + .018, R2[0] - .022, k) if k else []:
        for o in ((0,) if not best else (-.0032, .0032)):
            y = float(top(a)) - .0105
            if best: lathe([(.0031, .0002), (.0033, .0022), (.0029, .0025), (.0017, -.0002), (.0016, -.0004)], 14, 'metal', 0xb8323a, T.frame(a + o, y, -.0215), name='lampcups')
            dome(T, a + o, y, -.0216, .0016, .0014, 'tail', 0xff3a40)
    if k: ribbon(T, [(a, float(top(a)) - .0105) for a in np.linspace(T.a(.566) + .010, R2[0] - .014, S.pick(2, 5, 30))], bar(.0090, .012, .001, -.0338), 'gloss', 0x2a070b, name='lampchamber')
    # what is left of the wall behind: fine upright ribs
    if best:
        for a, b, y0, y1 in ((a0 + .034, left - .004, .706, .722), (R1[0] + R1[1] / 2 + .010, a1 - .020, .690, .752)):
            g = np.arange(a, b, .0021)
            if len(g): slats(T, g, y0 if a < a0 + .1 else y0, y1, .0011, -.036, .004, 'gloss', 0x5a0c14, lean, 'lampcells')


def slats(T, A, y0, y1, w, d, h, slot, col, lean=0.0, name=None, steps=2):
    """Rows of fine upright ribs."""
    n = len(A); y = np.stack([np.broadcast_to(np.asarray(y0, float) + (np.asarray(y1, float) - y0) * t, (n,)) for t in np.linspace(0, 1, steps)], 1); q = np.array([(-w / 2, d), (0, d + h), (w / 2, d)])
    V = T.at(A[:, None, None] + lean * (y - y[:, :1])[:, :, None] + q[None, None, :, 0], y[:, :, None], np.broadcast_to(q[None, None, :, 1], (n, steps, 3))); F = quads(steps, 3)
    p = many(V.reshape(n, -1, 3), F, slot, col, open=True, name=name, smooth=15); f = p.F[0]; a, b, c = (p.V[i] for i in f[:3])
    if np.cross(b - a, c - a) @ np.array([0, .1, -1.0]) < 0: p.F = [f[::-1] for f in p.F]
    return p


def dome(T, a, y, d, r, h, slot, col, n=None):
    n = n or S.pick(4, 5, 10); return lathe([(r, 0), (r * .92, h * .5), (r * .6, h * .88), (0, h)] if S.LEVEL == 2 else [(r, 0), (r * .7, h * .8), (0, h)], n, slot, col, T.frame(a, y, d), smooth=60, name='lampleds')


def lowband(T, a0, a1, W, base):
    """Under the red: a clear rod for the running indicator, and the reversing lamp in ribbed chrome."""
    best = S.LEVEL == 2; g = np.linspace(a0 + .022, a1 - .013, S.pick(5, 12, 60)); y = np.interp(g, [a0, a1], [.6845, .6755])
    ribbon(T, np.stack([g, y], 1), bar(.0022, .020, .0008, -.0335), 'gloss', 0x15161a, name='lampshelf')
    # indicator: a row of small amber windows, dark until used, under a clear rod
    k = S.pick(0, 26, 72); A = np.linspace(g[0] + .004, g[-1] - .004, k + 1)
    if k:
        c, w = (A[1:] + A[:-1]) / 2, (A[1] - A[0]) * .80; yy = np.interp(c, [a0, a1], [.6845, .6755]) - .0050; q = [(-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)]
        V = np.stack([T.at(c + x * w * f, yy + v * .0042 * f, d) for d, f in ((-.028, 1), (-.0245, 1), (-.0235, .8)) for x, v in q], 1); many(V, quads(3, 4, True) + [(8, 9, 10, 11)], 'gloss', AMBER, name='lampindicator', smooth=20)
    if best: ribbon(T, np.stack([g, y - .0050], 1), [(math.cos(t) * .0029, -.0205 + math.sin(t) * .0024) for t in np.linspace(0, TAU, 10, endpoint=False)], 'lens', 0xffffff, name='lamprod')
    # reversing lamp
    r0, r1 = a0 + .060, a1 - .060; g = np.linspace(r0, r1, S.pick(3, 10, 50)); low = lambda a: np.interp(a, [a0, a1], [.6655, .6625]); high = lambda a: np.interp(a, [a0, a1], [.6745, .6675])
    q = np.concatenate([np.stack([g, low(g) - .0005], 1), np.stack([g, high(g) + .0002], 1)[::-1]]); q[:, 1] += 0
    U = np.linspace(-.5, .5, S.pick(3, 5, 9)); B = T.at(g[:, None], ((low(g) + high(g)) / 2)[:, None] + U[None] * ((high(g) - low(g))[:, None]), -.018 - .010 * np.cos(U * PI)[None]); sheet_(B, 'metal', 0xc4cad2, name='lampreverse')
    if best:
        A = np.arange(r0 + .001, r1, .0027); slats(T, A, low(A), high(A), .0020, -.0262, .0030, 'metal', 0xe4e8ee, 0, 'lampreverse', 5)
        ribbon(T, q, bar(.0011, .012, .0004, -.0285), 'gloss', 0x3a3c42, True, name='lampreverse')
        for a in np.linspace(r0 + .02, r1 - .02, 6): lathe([(.0022, .0), (.0022, .0010), (.0014, .0016), (0, .0016)], 12, 'gloss', 0xe8dc9a, T.frame(a, float(low(a) + high(a)) / 2, -.0255), name='lampleds')
    for q in ([(a0 + .02, .660), (r0 - .001, .658), (r0 - .001, .6715), (a0 + .02, .6820)], [(r1 + .001, .6605), (a1 - .012, .656), (a1 - .012, .6700), (r1 + .001, .6700)]): fill(T, q, -.024, 'gloss', 0x101114, name='lampshelf')
    if best:  # reflectors that work without current: little three-sided corners
        cells(T, inset([(r1 + .006, .6615), (a1 - .017, .6595), (a1 - .017, .6690), (r1 + .006, .6690)], 0), .0026, -.0238, .0012, 'gloss', 0x7a0c16, 1, name='lampcells')


def board(T, a0, a1, W, base):
    """Things you only find from close up: moulded ribs, the screws of the housing, the vent, sockets of the light guide."""
    for a, y in ((a1 - .0165, .7585), (a1 - .0165, .6720), (a0 + .028, .6875)): screw(T.frame(a, y, -.0170), .0024, .0012, 'metal', 0x7d828b, 12)
    g = np.arange(a0 + .10, a1 - .03, .0046); slats(T, g, .6535, .6575, .0016, -.0150, .0012, 'gloss', 0x1a1b20, 0, 'lampshelf')


# ------------------------------------------------------------------------------------------------ the grille

GRILLE = [(-.03, .4815), (0, .4815), (.30, .4795), (.62, .4760), (.880, .4800), (.893, .4900), (.898, .6490), (.476, .6540), (.464, .6440), (.448, .6385), (0, .6345), (-.03, .6345)]
MESH = [(-.03, .4908), (0, .4905), (.30, .4875), (.62, .4862), (.858, .4885), (.866, .4940), (.871, .6340), (.866, .6385), (0, .6265), (-.03, .6261)]   # must bulge everywhere: cells are cut off along it
CELL = (.0580, .0292, .0066)   # width, pitch of the rows, and the slot between two rows


def comb3(T, poly, cell, open_at, deep=.020, front=0.0, floor=None, middle=None, name='mesh', cols=(0x33363e, 0x1c1e24, 0x0b0c0f)):
    """Honeycomb with real depth: every cell is a six-sided cup with a raised rim, a chamfer and sloping walls, and a sunken
    slot above and below it. open_at(a): 0 a closed cup .. 1 a hole right through. middle: only the column on the centre line, or only the others."""
    w, h, gap = cell; P = np.asarray(poly, float); lo, hi = P.min(0), P.max(0); dx = w * .81; hc = h - gap; best = S.LEVEL == 2; blocks = {}
    ccw = np.sum(P[:, 0] * np.roll(P[:, 1], -1) - np.roll(P[:, 0], -1) * P[:, 1]) > 0; Q = P if ccw else P[::-1]
    j0, j1 = int(math.floor((lo[1] - T.mid) / h)) - 1, int(math.ceil((hi[1] - T.mid) / h)) + 1
    rows = [(.0000, front - .0060), (.0000, front - .0010), (.0005, front - .0002), (.0012, front), (.0020, front - .0006), (.0027, front - .0022), (.0040, front - .0110), (.0044, front - deep)] if best else [(0, front - .005), (.0006, front), (.0022, front - .0010), (.0040, front - deep)] if S.LEVEL else [(0, front), (.0042, front - .008)]
    ring = [cols[2], cols[1], cols[0], cols[0], cols[0], cols[1], cols[1], cols[2]] if best else [cols[1], cols[0], cols[1], cols[2]] if S.LEVEL else [cols[0], cols[2]]
    for i in range(0 if middle else 1, int(hi[0] / dx) + 2):
        if middle is not None and middle != (i == 0): continue
        for j in range(j0, j1 + 1):
            c = np.array([i * dx, T.mid + (j + .5 * (i % 2)) * h])
            hexa = [c + v for v in ((w / 2, 0), (w * .30, hc / 2), (-w * .30, hc / 2), (-w / 2, 0), (-w * .30, -hc / 2), (w * .30, -hc / 2))]; q = hexa
            for a, b in zip(Q, np.roll(Q, -1, 0)):
                if len(q) > 2 and np.linalg.norm(b - a) > 1e-7: q = clipped(q, a, b)
            q = [p for k, p in enumerate(q) if np.linalg.norm(p - q[k - 1]) > .0012] if len(q) > 2 else q
            flat = [[c + v for v in ((-w * .31, hc / 2 - .0004), (w * .31, hc / 2 - .0004), (w * .31, h - hc / 2 + .0004), (-w * .31, h - hc / 2 + .0004))]]
            flat += [[c + v for v in ((-w * .5, 0), (-w * .3, sy * hc / 2), (-w * .315, sy * h / 2), (-w * .515, sy * gap / 2))][::sy] for sy in (1, -1) if i]
            small = len(q) < 3 or area(q) < area(hexa) * .10
            for g in flat + ([q] if small and len(q) > 2 else []):   # the sunk places between the cups, cut off where the mesh ends
                for a, b in zip(Q, np.roll(Q, -1, 0)):
                    if len(g) > 2 and np.linalg.norm(b - a) > 1e-7: g = clipped(g, a, b)
                if len(g) > 2 and area(g) > 2e-7: g = np.array(g); blocks.setdefault(('slot', len(g)), []).append(T.at(g[:, 0], g[:, 1], front - (.0045 if S.LEVEL else .003)))
            if small: continue
            q = np.array(q); lim = 1.1 * area(q) / np.sum(np.linalg.norm(np.roll(q, -1, 0) - q, axis=1)); n = S.pick(0, 1, 2); L = []; o_ = open_at(c[0])
            for k, (o, d) in enumerate(rows):
                e = inset(q, min(o, lim)) if o else q; r = max(3e-5, min(o * 1.3, .0055)) if n else 0; e = rounded(e, r, n) if n else e
                if len(e) != len(q) * (n + 1 if n else 1): e = np.repeat(inset(q, min(o, lim)), n + 1, 0)
                if o_ < .98 and k == len(rows) - 1: d = front - (.0040 + (deep - .004) * o_ * .8)
                if o_ < .98 and k == len(rows) - 2: d = max(d, front - (.0038 + (deep - .004) * o_ * .5))
                L.append(T.at(e[:, 0], e[:, 1] + (.0016 if k == len(rows) - 1 and S.LEVEL else 0), d + (-(e[:, 0] - c[0]) / w * .0025 * (o_ if o_ < .98 else 0) if k >= len(rows) - 2 else 0)))
            blocks.setdefault((len(L[0]), o_ >= .98), []).append(np.concatenate(L))
    for key, B in blocks.items():
        if key[0] == 'slot': turn_in(many(np.array(B), [tuple(range(key[1]))], 'gloss', cols[2], open=True, name=name), (0, .5, -9))
        else:
            m, through = key; F = quads(len(rows), m, True) + ([] if through else [tuple((len(rows) - 1) * m + j for j in range(m))])
            col = np.concatenate([np.repeat(tint(ring), m, 0)]); p = many(np.array(B), F, 'gloss', np.broadcast_to(col[None], (len(B), len(col), 3)), open=True, name=name, smooth=34)
        if key[0] != 'slot': face_out(p, len(rows), key[0])


def face_out(p, rows, m):
    """Turn a cup's walls to look into the cup."""
    a, b, c = (p.V[i] for i in p.F[m * (rows - 2)][:3])
    if np.cross(b - a, c - a) @ (p.V[:rows * m].mean(0) - a) < 0: p.F = [q[::-1] for q in p.F]


def low_sheet(s): T = sheet(s, 'low', .186, .665, .45, ny=42, level=True); T.mid = .5585; return T


def outlines(s):
    """The grille's opening and its mesh on the low board, the outer ends straight under the end of the lamp."""
    T, L = low_sheet(s), sheet(s, 'lamp', .640, .790, .712); end = T.find(L.at(L.a(.897), .652, 0.0)); G, M = T.ay(GRILLE), T.ay(MESH); k = end - G[8 - 2, 0]
    f = lambda a, a0: a + k * np.clip((a - .62) / (a0 - .62), 0, 1); G[:, 0] = f(G[:, 0], G[6, 0]); M[:, 0] = f(M[:, 0], M[6, 0]); return G, M


def grille(s):
    """The facelift car's wide grille: gloss frame, honeycomb closed round the plate and open further out."""
    T = low_sheet(s); best = S.LEVEL == 2; grille_, mesh_ = outlines(s); cutter = grille_.copy(); k = np.abs(cutter[:, 1] - .6515) < .004; cutter[k, 1] += .0022
    opening(s, T, dense(cutter, S.pick(.08, .03, .014), True), depth=.055, slot='trim', col=INK, roll=.0022, name='grillelip')
    comb3(T, dense(mesh_, S.pick(.30, .05, .05), True), CELL, lambda a: float(ease((abs(a) - .315) / .13)), middle=False)
    # the frame: a gloss band from the paint to the mesh, a bead along the paint, a thin bright line round the mesh
    a, b = (rounded(grille_, [0, 0, .05, .05, .02, .007, .008, .004, .006, .02, 0, 0], S.pick(1, 2, 5)), rounded(mesh_, [0, 0, .05, .05, .02, .004, .004, .02, 0, 0], S.pick(1, 2, 5)))
    k = S.pick(60, 150, 420); A, B = walk(a, k), walk(b, k); rows = [(0, -.0040), (.02, .0002), (.05, .0014), (.12, .0008), (.55, -.0016), (.88, -.0008), (.95, .0008), (1.0, .0006), (1.0, -.012)] if best else [(0, -.004), (.05, .0012), (.55, -.0016), (.95, .0008), (1, -.012)]
    G = np.stack([T.at(*(A * (1 - f) + B * f).T, d) for f, d in rows]); keep = (A[:, 0] > -.004) | (np.roll(A, 1, 0)[:, 0] > -.004); F = [f for f in quads(*G.shape[:2], True) if keep[f[1] % k]]
    p = clean(Part(G.reshape(-1, 3), F, 'gloss', BLACK, name='grilleframe', smooth=30)); p.V[:, 0] = np.maximum(p.V[:, 0], 0); turn_out(p)
    if S.LEVEL:
        line = b[(b[:, 0] > -.001)]; line = np.roll(line, -np.argmin(line[:, 0] * 10 + line[:, 1]), 0); line = line if line[1, 1] < .55 else line[::-1]
        c = side_of(line, False); g = sum((line + c * e)[len(line) // 2, 0] for e in (.001,)) - line[len(line) // 2, 0]; sg = 1 if g > 0 else -1
        ribbon(T, line + c * sg * .0012, bar(.0016, .0014, .0006, .0002, 3), 'metal', 0x7f858f, name='grilleline', caps=False)


def walk(poly, n):
    """n points at even steps round a closed outline, starting at its lowest left corner, the same way round every time."""
    P = np.asarray(poly, float)
    if np.sum(P[:, 0] * np.roll(P[:, 1], -1) - np.roll(P[:, 0], -1) * P[:, 1]) < 0: P = P[::-1]
    c = (P.min(0) + P.max(0)) / 2; P = np.roll(P, -int(np.argmin(P[:, 0] * 3 + P[:, 1])), 0); Q = np.concatenate([P, P[:1]]); ang = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))])
    # corners of both outlines must meet: go by the share of the way between the four outer corners
    ext = lambda f: int(np.argmax([f(p) for p in P])); cs = [0, ext(lambda p: p[0] * 1 - p[1] * 1.6), ext(lambda p: p[0] * 1 + p[1] * 1.6), ext(lambda p: -p[0] * 3 + p[1])]
    if not cs[0] < cs[1] < cs[2] < cs[3]: raise ValueError('outline')
    stops = [ang[i] for i in cs] + [ang[-1]]; share = [0, .44, .56, .97, 1.0]; t = np.interp(np.arange(n) / n, share, stops); return np.stack([np.interp(t, ang, Q[:, 0]), np.interp(t, ang, Q[:, 1])], 1)


def turn_out(p, o=(0, .5, -1.0)):
    """Make an open strip face away from the middle of the car: decided by the greater part of its area."""
    V = p.V; tot = 0
    for f in p.F:
        a, b, c = V[f[0]], V[f[1]], V[f[2]]; n = np.cross(b - a, c - a); tot += n @ (a - np.array(o))
    if tot < 0: p.F = [f[::-1] for f in p.F]
    return p


# ------------------------------------------------------------------------------------------------ what is behind the mesh

def hot(s):
    """Heat shield, silencer, pipes and the outer cooler, just visible through the open cells."""
    T = low_sheet(s); best = S.LEVEL == 2
    # a dark box behind it all
    end = float(outlines(s)[0][:, 0].max()) + .004; g = np.linspace(-.01, end, S.pick(5, 9, 18)); zb = -1.795; fr = [T.at(g, y, -.028) for y in (.4705, .6600)]
    G = np.stack([fr[0], fr[0] * [.985, 1, 0] + [0, 0, zb], fr[1] * [.985, 1, 0] + [0, 0, zb], fr[1]], 1); mid = np.tile([[.45, .56, -1.95]], (1, 1))[0]
    turn_in(grid(G, 'trim', INK, name='hotbox', smooth=10), mid); turn_in(Part(G[-1], [(0, 1, 2, 3)], 'trim', INK, name='hotbox'), mid)
    # embossed shield
    nx, ny = S.pick((3, 2), (14, 6), (74, 30)); X, Y = np.meshgrid(np.linspace(.36, .885, nx), np.linspace(.478, .655, ny), indexing='ij'); amp = .0035 if S.LEVEL else 0
    Z = -1.822 - .018 * np.cos((Y - .56) * 14) + amp * np.sin(X * 330) * np.sin(Y * 330); p = grid(np.stack([X, Y, Z], 2), 'metal', 0x6f6b66, name='shield', smooth=60); turn_out(p)
    if best:
        for x in (.40, .52, .64, .76, .865):
            for y in (.492, .640): hexbolt(frame((x, y, -1.832), (-1, 0, 0), (0, 1, 0)), .0055, .005, 0x8d8a84)
    # silencer: a wide oval drum lying across the car, seam, end cap, straps
    n = S.pick(8, 14, 44); prof = [(.0, .625), (.030, .625), (.046, .621), (.054, .612), (.0565, .606), (.0565, .596), (.054, .593), (.054, .30), (.054, .02)] if best else [(0, .625), (.044, .621), (.054, .606), (.054, .02)]
    M = Matrix.Translation((0, .556, -1.935)) @ Matrix.Scale(1.18, 4, (0, 0, 1)); d = lathe(prof, n, 'metal', 0x8a847a, M, axis='x', name='silencer'); outward(d); heat(d, (.625, .556, -1.93), .11)
    if S.LEVEL:
        for x in (.44, .555): q = lathe([(.0545, x - .010), (.0568, x - .009), (.0568, x + .009), (.0545, x + .010)], n, 'metal', 0x5d5f64, M, axis='x', name='straps'); turn_out(q, (x, .556, -1.935)); hexbolt(frame((x, .556, -2.005), (-1, 0, 0), (0, 1, 0)), .006, .006)
    # the pipe that leaves it, with weld beads and a clamp
    path = spline([(.60, .545, -1.93), (.655, .545, -1.935), (.700, .520, -1.945), (.705, .465, -1.955), (.670, .405, -1.965), (.630, .340, -1.985), (.615, .300, -2.010)], S.pick(1, 3, 9)); r = .0265
    p = tube(path, r, 'metal', 0x8f8778, n=S.pick(6, 10, 28), name='hotpipe'); heat(p, (.61, .545, -1.93), .13)
    if S.LEVEL:
        for i in (1, 3): q = path[min(len(path) - 2, i * S.pick(1, 3, 9))]; d = path[min(len(path) - 1, i * S.pick(1, 3, 9) + 1)] - q; ringz(q, d, r, .0022, 0x6d6257)
        ringz(np.array([.712, .497, -1.95]), np.array([.02, -1, -.05]), r + .002, .0052, 0x9aa0a8); hexbolt(frame((.735, .497, -1.985), (-1, 0, 0), (0, 1, 0)), .006, .010)
    # a thin second pipe and a loom, so that there is depth behind depth
    if S.LEVEL:
        tube(spline([(.40, .640, -1.90), (.50, .628, -1.985), (.62, .628, -1.990), (.72, .640, -1.94), (.80, .650, -1.86)], S.pick(1, 3, 8)), .0075, 'metal', 0x4e4b47, n=S.pick(5, 7, 14), name='hotpipe')
        q = spline([(.38, .500, -1.99), (.48, .492, -2.030), (.60, .496, -2.020), (.70, .488, -1.975)], S.pick(1, 4, 40)); tube(q, (lambda t: .0068 + (.0011 if int(round(t * (len(q) - 1))) % 2 else 0)) if best else .007, 'trim', 0x101114, n=S.pick(5, 6, 12), name='loom')
    cooler(T)


def heat(p, at, reach):
    """Straw, violet and blue where steel has been hot: from `at` outwards."""
    d = np.linalg.norm(p.V - np.array(at), axis=1) / reach; stops = [0, .22, .40, .58, .80, 1.0]; C = tint([0x3a4668, 0x4b5b86, 0x6b4c70, 0x9a6d46, 0xb59a68, 0x8f8778]); k = np.stack([np.interp(d, stops, C[:, i]) for i in range(3)], 1); p.C = np.where((d < 1)[:, None], k, p.C); return p


def ringz(at, along, r, w, col, slot='metal'):
    """A bead round a pipe."""
    n = S.pick(6, 10, 26); z = Vector(along).normalized(); x = z.orthogonal().normalized(); M = frame(at, x, z.cross(x)); k = S.pick(2, 3, 5)
    return outward(lathe([(r + math.sin(PI * i / k) * w * .8, -w + 2 * w * i / k) for i in range(k + 1)], n, slot, col, M, name='welds'))


def cooler(T):
    """The gearbox cooler behind the outer end: flat tubes with folded fins between them, tank, hose."""
    x0, x1, y0, y1, z = .742, .868, .484, .642, -1.905; k = S.pick(2, 5, 9); ys = np.linspace(y0, y1, k + 1); n = S.pick(0, 18, 46)
    for y in ys: box(((x0 + x1) / 2, y, z + .015), (x1 - x0, .0032, .034), 'metal', 0x4a4d54, r=.001 if S.LEVEL == 2 else 0, seg=1, name='cooler')
    if n:
        X = np.linspace(x0, x1, n * 2 + 1); B = []
        for a, b in zip(ys, ys[1:]):
            Y = np.where(np.arange(len(X)) % 2, a + .0018, b - .0018); B.append(np.stack([np.stack([X, Y, np.full(len(X), z)], 1), np.stack([X, Y, np.full(len(X), z + .028)], 1)]).reshape(-1, 3))
        q = quads(2, len(X)); p = many(np.array(B), q, 'metal', 0x6a6e76, open=True, name='cooler', smooth=5); turn_out(p)
    else: turn_out(Part([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], 'metal', 0x2d2f34, name='cooler'))
    box((x0 - .010, (y0 + y1) / 2, z + .013), (.024, y1 - y0 + .010, .044), 'metal', 0x7d828b, r=S.pick(0, .004, .009), seg=S.pick(1, 1, 4), name='cooler')
    if S.LEVEL == 2:
        for y in (y0 + .02, y1 - .02): hexbolt(frame((x0 - .010, y, z - .009), (-1, 0, 0), (0, 1, 0)), .005, .005)
        tube(spline([(x0 - .010, y0 + .055, z - .006), (x0 - .014, y0 + .050, z - .034), (x0 - .040, y0 + .030, z - .050), (x0 - .075, y0 + .012, z - .030)], 9), .0105, 'trim', 0x111216, n=16, name='loom'); ringz(np.array([x0 - .011, y0 + .054, z - .016]), np.array([0, -.1, -1.0]), .0108, .0045, STEEL)


def turn_in(p, c):
    """Make every face look towards c."""
    out = []
    for f in p.F:
        a, b, d = (p.V[i] for i in f[:3]); out.append(f if np.cross(b - a, d - a) @ (np.array(c) - a) > 0 else f[::-1])
    p.F = out; return p


# ------------------------------------------------------------------------------------------------ diffuser and pipes

PX, PY, PA, PB = S.PIPE
EDGE = .4015                                      # lower edge of the paint in the middle


def archz(y): return S.AXR - np.sqrt(S.ARCH ** 2 - (S.WR - np.asarray(y, float)) ** 2)   # where the wheel arch has its edge


def tail_end(T, a, y, end):
    """The blade's last bit bends with the edge of the wheel arch and comes down to the height of the sill."""
    a, y = np.broadcast_arrays(np.asarray(a, float), np.asarray(y, float)); k = np.clip((a - end + .10) / .10, 0, 1); low = np.clip((.205 - y) / .055, 0, 1.2); y2 = y - .026 * k * low; return a + (T.az(archz(y2) - .0045) - end) * k, y2


def ledge(s):
    """The housing's outline: up beside the diffuser, over the pipe, down the slanting line to the corner and along the side to the wheel arch."""
    T = low_sheet(s); end = T.az(float(archz(.2075)) - .0045); q = [(T.a(.470), .150), (T.a(.470), .419), (T.a(.738), .4165), (T.a(.876), .236), (T.a(.905) + .012, .2115), (end, .2075)]
    k = S.pick(2, 4, 9); P = [np.array(q[0])]
    for i, r in ((1, .030), (2, .045), (3, .040), (4, .045)):
        b = np.array(q[i]); u, v = np.array(q[i - 1]) - b, np.array(q[i + 1]) - b; u, v = u / np.linalg.norm(u), v / np.linalg.norm(v); r = min(r, .49 * np.linalg.norm(np.array(q[i + 1]) - b), .49 * np.linalg.norm(np.array(q[i - 1]) - b))
        P += [(1 - f) ** 2 * (b + u * r) + 2 * f * (1 - f) * b + f * f * (b + v * r) for f in np.linspace(0, 1, k + 1)]
    return T, dense(P + [np.array(q[-1])], S.pick(.12, .04, .014))


RAMP = [(.3165, -.010), (.300, -.022), (.275, -.046), (.245, -.086), (.215, -.137), (.185, -.200), (.160, -.268), (.140, -.340), (.127, -.415)]
_smooth = pchip([r[0] for r in RAMP], [r[1] for r in RAMP])


def diffuser(s):
    """Carbon under the bumper: gloss ledge, a slot of honeycomb, the lip, the ramp with its curved fins, and the housings of the pipes."""
    T, L = ledge(s); best = S.LEVEL == 2; ai = L[0, 0]; end = L[-1, 0]
    # out of the paint: everything below the line
    W = side_of(L, False); up = L + W * (.0030 if W[len(L) // 2] @ np.array([0, 1.0]) > 0 else -.0030); up = up[(up[:, 1] > EDGE)| (up[:, 0] > ai + .1)]; line = [(-.03, EDGE), (up[0, 0], EDGE)] + [tuple(p) for p in up]; line[-1] = (end + .012, line[-1][1])
    poly = dense(line + [(float(T.az(archz(y) + .012)), y) for y in (.18, .15, .13, .105)] + [(-.03, .1050)], S.pick(.08, .03, .014), True); opening(s, T, poly, slant=.75, depth=.030, slot='trim', col=INK, roll=.0022, name='diffuserlip')
    xs, ys = np.array([p[0] for p in line]), np.array([p[1] for p in line]); gone = []
    for f in s.bm.faces:
        c = f.calc_center_median()
        if c.z < -1.64 and c.y < .24 and c.x > -.01 and (c.y < .152 or c.y < np.interp(T.find(c), xs, ys) - .004): gone.append(f)
    bmesh.ops.delete(s.bm, geom=gone, context='FACES')
    A = np.linspace(0, ai + .004, S.pick(3, 8, 24))
    loft = lambda rows, slot, col, name, smooth=32: turn_out(grid(np.stack([T.at(A, y, d) for y, d in rows], 1), slot, col, name=name, smooth=smooth))
    loft([(EDGE - .0022, -.012), (EDGE - .0020, -.0010), (EDGE - .0036, .0008), (.3945, .0024), (.3885, .0024), (.3862, .0008), (.3850, -.0020), (.3846, -.0250)] if S.LEVEL else [(EDGE - .002, -.005), (.394, .002), (.3846, -.025)], 'gloss', BLACK, 'ledge')
    loft([(.3352, -.0250), (.3346, -.0050), (.3336, .0120), (.3318, .0160), (.3285, .0180), (.3235, .0176), (.3205, .0150), (.3185, .0100), (.3165, -.0100)] if S.LEVEL else [(.335, -.025), (.3336, .012), (.327, .018), (.3165, -.01)], 'carbon', 0xffffff, 'lip')
    if best: loft([(.3322, .0162), (.3317, .0172), (.3307, .0178)], 'metal', 0x6a6e76, 'lip')
    # the slot
    mesh = [(-.02, .3352), (ai - .0005, .3352), (ai - .0005, .3846), (-.02, .3846)]; T.mid, old = .3600, T.mid; comb3(T, dense(mesh, .06, True), (.0430, .0248, .0052), lambda a: .55, deep=.016, front=-.0120, middle=False, name='slotmesh'); T.mid = old
    B = np.linspace(0, ai + .003, S.pick(2, 6, 14)); turn_out(grid(np.stack([T.at(B, y, -.0285) for y in (.334, .386)], 1), 'trim', INK, name='slotmesh'))
    # the ramp
    n = S.pick(4, 10, 26); y = np.linspace(RAMP[0][0], RAMP[-1][0], n); turn_in(grid(T.at(A[:, None], y[None], _smooth(y)[None]), 'carbon', 0xffffff, name='ramp'), (.2, .2, -3.4))
    for x0 in (.10, .24, .38): fin(T, float(T.a(x0)))
    # the wall between the ramp and the housing
    yw = np.linspace(.150, EDGE - .004, S.pick(2, 5, 12)); dw = np.linspace(-.002, 1, S.pick(2, 4, 8)); D = np.stack([np.where(yw > .3165, -.03, _smooth(np.minimum(yw, .3165))) * f for f in np.linspace(0, 1, len(dw))], 1); turn_in(grid(T.at(ai + .0015, yw[:, None], D), 'gloss', BLACK, name='housing'), (0, .25, -2.2))
    housing(T, L, ai, end); belly(T, ai, end)


def fin(T, a0):
    """One upright fin: thin, bowed outwards towards the road, thicker along its trailing edge, bolted to the ramp."""
    best = S.LEVEL == 2; ys = np.linspace(.3200, .1080, S.pick(4, 9, 26)); rear = pchip([.108, .118, .135, .165, .20, .25, .29, .322], [-.150, -.118, -.082, -.046, -.022, -.003, .006, .0115])
    out = lambda y: a0 + .030 * ((.322 - y) / .214) ** 1.8; t = .0032; V = []
    sect = [(1, None), (1, -.030), (1, -.012), (1.35, -.0065), (1.30, -.0025), (.75, 0)] if best else [(1, None), (1.1, -.004), (.6, 0)] if S.LEVEL else [(1, None), (1, 0)]
    for y in ys:
        dr = float(rear(y)); df = float(_smooth(max(y, .127))) - .012 if y > .127 else -.425; dr = max(dr, df + .034); row = [(sg * k, df if d is None else dr + d) for sg, q in ((1, sect), (-1, sect[::-1])) for k, d in q]; V.append(T.at([out(y) + k * t for k, _ in row], y, [d for _, d in row]))
    V = np.array(V); n, m = V.shape[:2]; h = m // 2; F = quads(n, m, True); cap = lambda r: [tuple(r * m + j for j in (i, i + 1, m - 2 - i, m - 1 - i)) for i in range(h - 1)]
    solid(V.reshape(-1, 3), F + [f[::-1] for f in cap(0)] + cap(n - 1), 'carbon', 0xffffff, name='fins', smooth=34)
    if S.LEVEL:  # its foot on the ramp, with bolts
        y = np.linspace(.302, .150, S.pick(2, 5, 14)); up = lambda yy, o, l: rampat(T, out(yy) + o, yy, l)
        for sg in (1, -1):
            rows = [up(y, sg * .0030, .0085), up(y, sg * .0052, .0080), up(y, sg * .0062, .0032), up(y, sg * .0165, .0026), up(y, sg * .0178, .0002)]; turn_in(grid(np.stack(rows, 1), 'gloss', 0x15171b, name='finfeet', smooth=30), (.2, .2, -3.4))
        if best:
            for yy in (.286, .240, .196, .160):
                for sg in (1, -1): p, q = rampat(T, out(yy) + sg * .0118, yy, .0024), rampat(T, out(yy) + sg * .0118, yy, .0100); z = Vector(q - p).normalized(); hexbolt(frame(p, (1, 0, 0), z.cross(Vector((1, 0, 0)))), .0034, .0032, 0x9096a0)


def rampat(T, a, y, lift):
    """Points standing lift above the ramp."""
    y = np.asarray(y, float); d, e = _smooth(y), _smooth(y + .001); n = np.stack([-(e - d), np.full_like(d, .001)], -1); n /= np.linalg.norm(n, axis=-1)[..., None]   # in (y, d)
    return T.at(a, y + n[..., 0] * lift * np.sign(n[..., 1]), d + n[..., 1] * lift)


def housing(T, L, ai, end):
    """The frame round the pipe: a faceted carbon band, a sunken panel with the oval opening, and the blade that runs to the wheel arch."""
    best = S.LEVEL == 2; W = side_of(L, False); W = W if (L + W * .02)[len(L) // 3, 1] < L[len(L) // 3, 1] else -W; s_ = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]); far = s_[-1]
    wide = np.interp(L[:, 0], [T.a(.80), T.a(.895), end], [1.0, .82, .62])
    prof = [(0, -.016), (0, .0004), (.0012, .0026), (.0040, .0050), (.0150, .0066), (.0168, .0060), (.0290, -.0012), (.0312, -.0040), (.0330, -.0120)] if best else [(0, -.012), (0, .001), (.004, .005), (.016, .006), (.031, -.003), (.033, -.012)] if S.LEVEL else [(0, -.01), (.003, .005), (.017, .006), (.033, -.012)]
    k_ = np.clip((L[:, 0] - end + .10) / .10, 0, 1); G = np.stack([(lambda q: T.at(*tail_end(T, q[:, 0], q[:, 1], end), d + (np.maximum(d, .0045) - d) * k_ * (o > .02)))(L + W * (o * wide)[:, None]) for o, d in prof], 1); turn_out(grid(G, 'carbon', 0xffffff, name='housingband', smooth=26))
    if best: G = np.stack([(lambda q: T.at(*tail_end(T, q[:, 0], q[:, 1], end), d))(L + W * (o * wide)[:, None]) for o, d in ((.0152, .0068), (.0156, .0074), (.0164, .0073), (.0168, .0062))], 1); turn_out(grid(G, 'metal', 0x6a6e76, name='housingband', smooth=40))
    # a dark strip under the paint's edge closes the joint
    G = np.stack([(lambda q: T.at(*tail_end(T, q[:, 0], q[:, 1], end), d))(L[:-1] + W[:-1] * o) for o, d in ((-.0110, -.0050), (-.0040, -.0042), (.0030, -.0042))], 1); turn_out(grid(G, 'trim', INK, name='housingseal'))
    # the panel round the pipe: flush at the bottom, sunk at the top
    ce = np.array([T.a(PX), PY]); stop = T.a(.885); I = L + W * (.0325 * wide)[:, None]; I = I[I[:, 0] < stop - .002]; outl = np.concatenate([I, [(stop, np.interp(stop, L[:, 0][-20:] if len(L) > 20 else L[:, 0], (L[:, 1] - .0325 * wide)[-20:] if len(L) > 20 else L[:, 1] - .0325 * wide)), (stop, .150)]])
    deep = lambda y: np.interp(y, [.150, .20, .300, .385], [-.0075, -.0130, -.0360, -.0470]); far_ = dense(outl, S.pick(.09, .030, .011), True); ang = np.unwrap(np.arctan2(far_[:, 1] - ce[1], far_[:, 0] - ce[0])); far_, ang = (far_, ang) if ang[-1] > ang[0] else (far_[::-1], ang[::-1])
    keep = np.concatenate([[True], np.diff(np.maximum.accumulate(ang)) > 1e-4]); far_, ang = far_[keep], ang[keep]
    u = np.stack([np.cos(ang), np.sin(ang)], 1); ov = lambda g: ce + u * ((PA + g) * (PB + g) / np.sqrt(((PB + g) * u[:, 0]) ** 2 + ((PA + g) * u[:, 1]) ** 2))[:, None]
    rows = []
    def row(q, dd): rows.append(T.at(q[:, 0], q[:, 1], deep(q[:, 1]) + dd))
    rows.append(T.at(far_[:, 0], far_[:, 1], np.maximum(deep(far_[:, 1]) + .0004, -.0100))); row(far_, -.0010)
    if S.LEVEL: near_ = ov(.022); row(far_ + (near_ - far_) * .20, -.0010); row(far_ + (near_ - far_) * .23, .0028); row(far_ + (near_ - far_) * .26, .0038)
    if best: row(ov(.0155), .0038); row(ov(.0140), .0062); row(ov(.0115), .0070)
    row(ov(.0092), .0060 if S.LEVEL else 0); row(ov(.0080), .0030); row(ov(.0078), -.030); row(ov(.0078), -.085)
    p = grid(np.stack(rows, 1), 'gloss', 0x1a1c21, wrap=False, name='housing', smooth=30); V = np.stack(rows, 1); q = Part(np.concatenate([V[-1:], V[:1]]).reshape(-1, 3), quads(2, V.shape[1]), 'gloss', 0x1a1c21, name='housing', smooth=30); turn_out(p); turn_out(clean(q))
    d = T.at(ce[0], ce[1], -.080); back = lathe([(.13, 0), (0, 0)], S.pick(8, 12, 24), 'trim', INK, frame(d, (-1, 0, 0), (0, 1, 0)), name='housing')
    if best:  # drain slots and the two bolts underneath
        for x in (.545, .675): hexbolt(T.frame(T.a(x), .1690, float(deep(.169)) + .0036), .0050, .0040, 0x9096a0); lathe([(.0115, -.0005), (.0125, .0012), (.0110, .0022), (.0098, .0006)], 26, 'gloss', 0x0f1014, T.frame(T.a(x), .1690, float(deep(.169)) + .0036), name='housing')
    # the blade below the slanting line, round the corner to the arch
    k = L[:, 0] > stop - .001; E = L[k] + (W * (.0325 * wide)[:, None])[k]; E = np.concatenate([[(stop, np.interp(stop, E[:, 0], E[:, 1]))], E]); rows = [(0, -.0115), (.012, -.0085), (.55, -.0065), (.93, -.0070), (1.0, -.0090)]; near_end = lambda a: .0125 * np.clip((a - end + .10) / .10, 0, 1); to = lambda y, d: T.at(*tail_end(T, E[:, 0], y, end), d + near_end(E[:, 0]) * (d > -.02)); G = [to(E[:, 1] * (1 - f) + .150 * f, d) for f, d in rows] + [to(.1465, -.0130), to(.1445, -.030), to(.1440, -.110)]
    turn_out(grid(np.stack(G, 1), 'gloss', 0x1a1c21, name='housing', smooth=34))
    # closed where it ends, at the wheel arch
    c = [(*(L[-1] + W[-1] * o * wide[-1]), d) for o, d in prof] + [(E[-1, 0], E[-1, 1] * (1 - f) + .150 * f, d) for f, d in rows] + [(E[-1, 0], .1465, -.0130), (E[-1, 0], .1445, -.030), (L[-1, 0], L[-1, 1], -.030)]; c = np.array(c); turn_in(Part(T.at(*tail_end(T, c[:, 0], c[:, 1], end), c[:, 2] + np.where((c[:, 2] > -.02) & (np.arange(len(c)) >= len(prof)), .0125, 0)), [tuple(range(len(c)))], 'gloss', 0x1a1c21, name='housing', smooth=10), (.95, .2, 9))
    if S.LEVEL:  # the panel's lower edge rolls under the car
        b = np.linspace(ai, stop, S.pick(3, 10, 34)); G = [T.at(b, .150, -.0065), T.at(b, .1465, -.0100), T.at(b, .1445, -.024), T.at(b, .1440, -.110)]; turn_in(grid(np.stack(G, 1), 'gloss', 0x1a1c21, name='housing', smooth=34), (.6, .0, -2.6))


def belly(T, ai, end):
    """The dark floor behind the diffuser, so that nobody looks into the car from below."""
    a = np.linspace(ai, end, S.pick(3, 8, 20)); p = T.at(a, .1440, -.030); q = p.copy(); q[:, 2] = -1.70; q[:, 0] = np.minimum(q[:, 0], .60 + .30 * np.linspace(0, 1, len(a))); q[:, 1] = .128; k = q[:, 0] > .62; q[k, 2] = -1.768
    turn_in(grid(np.stack([p, q], 1), 'trim', INK, name='belly'), (.6, -1, -2))


def pipe(s):
    """An oval tail pipe: polished sleeve with a rolled lip, an inner sleeve on ribs, a perforated baffle with the round inner pipe and its flap."""
    T = low_sheet(s); best = S.LEVEL == 2; c = T.at(T.a(PX), PY, .0); n = S.pick(18, 36, 96); th = np.linspace(0, TAU, n, endpoint=False); g = .20   # the mouth follows the bumper: further forward at its outer side
    z0 = c[2] - .004; ring = lambda o, d, m=th: np.stack([PX + (PA - o) * np.cos(m), PY + (PB - o) * np.sin(m), z0 + d + g * (PA - o) * np.cos(m) * max(0.0, 1 - d / .12)], 1)
    def sleeve(rows, slot, cols, name='pipes', smooth=40, m=th):
        V = np.concatenate([ring(o, d, m) for o, d in rows]); C = np.repeat(tint(cols), len(m), 0) if not isinstance(cols, int) else cols; p = Part(V, quads(len(rows), len(m), True), slot, C, name=name, smooth=smooth); return p
    def outw(p, inner=False):  # sleeves look outwards, their insides look at the axis
        a, b, e = (p.V[i] for i in p.F[0][:3]); m = (a + b + e) / 3; r = (m - np.array([PX, PY, m[2]])) * (-1 if inner else 1)
        if np.cross(b - a, e - a) @ r < 0: p.F = [f[::-1] for f in p.F]
        return p
    # outer sleeve: brushed, the lip bright, blue and straw where the heat gets to it
    lipz = [(0, .012), (.0006, .0040)] + [(.0044 - .0040 * math.cos(a), .0010 - .0052 * math.sin(a)) for a in np.linspace(.2, PI - .1, S.pick(2, 4, 11))]
    outw(sleeve([(.0004, .150), (.0002, .060), (0, .030)] + lipz, 'metal', [0x4c4e54, 0x7f838b, 0xa9aeb6, 0xc9ced6, 0xd8dde4] + [0xe2e6ec] * (len(lipz) - 2)))
    outw(sleeve([(.0084, .0010), (.0090, .0040), (.0092, .0120), (.0094, .030), (.0096, .100)], 'metal', [0xd2c3a4, 0xb59a68, 0x8a5f4c, 0x4b4a72, 0x23252c]), True)
    if S.LEVEL == 0: turn_out(Part(np.concatenate([ring(.0094, .035), [(PX, PY, z0 + .05)]]), [(j, (j + 1) % n, n) for j in range(n)], 'trim', INK, name='pipes')); return
    # the inner sleeve with its own rolled lip, carried by ribs
    o = .0190; q = [(o + .0020 - .0020 * math.cos(a), .0120 - .0026 * math.sin(a)) for a in np.linspace(0, PI, S.pick(2, 4, 9))]
    outw(sleeve([(o, .100), (o, .020)] + q[:len(q) // 2 + 1], 'metal', [0x23252c, 0x5a4a62] + [0xa88a64] * (len(q) // 2 + 1))); outw(sleeve(q[len(q) // 2:] + [(o + .0042, .0200)], 'metal', [0xb79a6c] * (len(q) - len(q) // 2) + [0x5e4c66]), True)
    k = S.pick(0, 8, 10)
    for i in range(k):
        a = TAU * (i + .5) / k; u, v = math.cos(a), math.sin(a); t = .0011; B = []
        for d in (.0165, .080):
            for oo in (.0085, o + .0008):
                m = np.array([PX + (PA - oo) * u, PY + (PB - oo) * v, z0 + d + g * (PA - oo) * u * (1 - d / .12)]); w = np.array([-v, u, 0]) * t; B += [m - w, m + w]
        solid(B, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], 'metal', 0x6a625c, name='pipes', smooth=10)
    # inside: a perforated sleeve, then the baffle plate
    oi, z1, z2 = o + .0042, .0200, .0540
    if best:
        nu, nv = 60, 4; hole_wall(lambda m, d: ring(oi, d, m), nu, nv, z1, z2, lambda m, d: ring(oi - .0030, d, m), 'metal', (0x6a5a5c, 0x3c3a48, 0x0a0a0c))
        outw(sleeve([(oi - .0032, z1 - .002), (oi - .0032, z2 + .002)], 'trim', INK), True)
    else: outw(sleeve([(oi, z1), (oi, z2)], 'metal', [0x6a5a5c, 0x3c3a48]), True)
    r0 = .0275; A, Bq = PA - oi, PB - oi; F = frame((PX, PY, z0 + z2), (-1, 0, 0), (0, 1, 0)); oval = [(A * math.cos(a), Bq * math.sin(a)) for a in th]; holes = [circle(r0 - .0005, S.pick(8, 16, 40))]
    if best:
        for j in range(-5, 6):
            for i in range(-9, 10):
                x, y = (i + .5 * (j % 2)) * .0086, j * .0074
                if (x / (A - .0050)) ** 2 + (y / (Bq - .0050)) ** 2 < 1 and math.hypot(x, y) > r0 + .0058: holes.append([(x + p, y + q) for p, q in circle(.0027, 10)])
    plate(oval, .0016, 'metal', 0x4a4048, F @ Matrix.Translation((0, 0, -.0016)), holes=holes, name='baffle', smooth=30); lathe([(max(A, Bq), -.012), (0, -.012)], 24, 'trim', INK, F, name='baffle')
    # the round pipe through it, blued at the edge, with a flap half open
    n = S.pick(10, 18, 52); prof = [(r0, -.001), (r0, .0120)] + [(r0 - .0018 + .0018 * math.cos(a), .0132 + .0022 * math.sin(a)) for a in np.linspace(0, PI, S.pick(2, 3, 8))] + [(r0 - .0036, .0120), (r0 - .0036, -.050), (0, -.050)]
    p = lathe(prof, n, 'metal', 0x857a6c, F, name='innerpipe'); d = (np.array(F.inverted())[:3, :3] @ p.V.T).T[:, 2] + np.array(F.inverted())[2, 3]; st = [-.05, -.030, -.012, .000, .008, .0125, .016]; C = tint([0x060607, 0x141318, 0x2c2c3c, 0x4b5b86, 0x6b4c70, 0xa9875a, 0xc9b489]); p.C = np.stack([np.interp(d, st, C[:, i]) for i in range(3)], 1)
    M = F @ Matrix.Translation((0, 0, -.018)) @ Matrix.Rotation(.95, 4, 'X'); lathe([(r0 - .0042, -.0010), (r0 - .0042, .0010), (r0 - .006, .0014), (0, .0014)], S.pick(8, 14, 34), 'metal', 0x4a4650, M, name='innerpipe')
    if best: tube([(M @ Vector((x, 0, .001)))[:] for x in (-r0 + .003, 0, r0 - .003)], .0021, 'metal', 0x6c675f, n=10, name='innerpipe')
    if best:
        for x in (-.011, .011): screw(M @ Matrix.Translation((x, 0, .0032)), .0026, .0016, 'metal', 0x8a857b, 10)


def hole_wall(at, nu, nv, z0, z1, deep, slot, cols):
    """A sheet with real round holes in it: at(angles, z) gives its points, deep(...) the far end of each hole."""
    m = 12; a = np.arange(m) * TAU / m + PI / 12; sq = np.stack([np.cos(a), np.sin(a)], 1); sq /= np.max(np.abs(sq), axis=1)[:, None]; ci = np.stack([np.cos(a), np.sin(a)], 1) * .58
    B = []; du, dz = TAU / nu, (z1 - z0) / nv; grid_ = lambda f, u, v: np.concatenate([f(np.array([x]), y) for x, y in zip(u, v)])
    for j in range(nv):
        for i in range(nu):
            cu, cz = (i + .5) * du, z0 + (j + .5) * dz; B.append(np.concatenate([grid_(at, cu + sq[:, 0] * du / 2, cz + sq[:, 1] * dz / 2), grid_(at, cu + ci[:, 0] * du / 2, cz + ci[:, 1] * dz / 2), grid_(deep, cu + ci[:, 0] * du / 2, cz + ci[:, 1] * dz / 2)]))
    B = np.array(B); p = many(B, quads(3, m, True), slot, np.broadcast_to(np.repeat(tint(cols), m, 0)[None], (len(B), 3 * m, 3)), open=True, name='perforated', smooth=30)
    a, b, c = (p.V[i] for i in p.F[0][:3]); mid = p.V.mean(0)
    if np.cross(b - a, c - a) @ (np.array([mid[0], mid[1], a[2]]) - a) < 0: p.F = [f[::-1] for f in p.F]
    return p


# ------------------------------------------------------------------------------------------------ small things on the bumper

def smalls(s):
    """Parking sensors let into the paint, reflectors, the vent behind the wheel, lamps over the plate."""
    T = low_sheet(s); best = S.LEVEL == 2
    if S.LEVEL:
        for x, y in ((.215, .4385), (.790, .4440)):
            a = float(T.a(x)); c = np.array([(a + p, y + q) for p, q in circle(.0112, S.pick(6, 14, 36))]); opening(s, T, c, slant=.3, depth=.006, slot='trim', col=INK, roll=.0010, name='sensors')
            F = T.frame(a, y, -.0012); lathe([(.0100, -.004), (.0100, -.0006), (.0094, 0), (.0066, .0001), (.0064, -.0005), (.0058, -.0005), (.0056, .0001), (0, .0003)] if best else [(.0100, -.004), (.0096, 0), (0, .0002)], S.pick(6, 12, 32), 'paint', 0xffffff, F, name='sensors', smooth=25)
    # reflector: a red strip in its own gloss frame, prisms under a clear face
    a0, a1, y0, y1 = float(T.a(.480)), float(T.a(.700)), .4450, .4580; q = rounded([(a0 + .010, y0), (a1, y0 + .0008), (a1 + .008, y1 + .0008), (a0, y1)], .0025, S.pick(1, 2, 5)); q = dense(q, S.pick(.2, .05, .02), True)
    ribbon(T, q, bar(.0030, .0052, .0012, -.0025), 'gloss', BLACK, True, name='reflector'); face = lambda o, d, slot, col: strip(T, [(a0 + .010 + o * .8, y0 + o), (a1 - o * .7, y0 + .0008 + o), (a1 + .008 - o * 1.2, y1 + .0008 - o), (a0 + o * 1.4, y1 - o)], d, slot, col, 'reflector'); face(.0010, .0010, 'gloss', 0x7c0c18)
    if best:
        cells(T, inset(q, .0022), .0021, .0010, .0011, 'gloss', 0xb01424, 0, name='reflector'); face(.0012, .0026, 'lens', 0xffc0c0)
    vent(s, T)


def vent(s, T):
    """Air leaves the wheel arch through a slot in the bumper's corner: frame, three upright blades, mesh."""
    best = S.LEVEL == 2; b, a = T.az(-1.812), T.az(-1.893); q = np.array([(a + .004, .272), (b + .002, .262), (b, .452), (a - .014, .440)]); o = rounded(q, [.010, .008, .014, .010], S.pick(1, 3, 6)); o = dense(o, S.pick(.1, .03, .012), True)
    opening(s, T, o, slant=1.6, depth=.045, slot='trim', col=INK, roll=.0022, name='vent')
    ribbon(T, inset(o, .0030), [(-.0030, -.0060), (-.0030, .0004), (-.0016, .0018), (.0010, .0018), (.0034, -.0020), (.0036, -.0200)], 'gloss', BLACK, True, name='vent')
    fill(T, o, -.0440, 'trim', INK, name='vent')
    if best: comb(inset(o, .004), .0062, .0014, lambda p, k: Vector(T.at(p[0], p[1], -.0300 + k)), 'gloss', GRAPH, .004, name='ventmesh')
    y = np.linspace(.264, .450, S.pick(2, 6, 18))
    for i in range(1, 4):
        f = i / 4; mid = [np.interp(v, [.267, .446], [a + .004 + (b - a - .002) * f, a - .014 + (b - a + .014) * f]) for v in y]; sec = [(-.0010, -.0260), (-.0022, -.0100), (-.0016, -.0020), (.0006, -.0006), (.0022, -.0024), (.0018, -.0110), (.0004, -.0262)] if S.LEVEL else [(-.001, -.025), (0, -.001), (.001, -.025)]
        V = np.stack([T.at(np.array(mid) + p + (d + .001) * .45, y, d) for p, d in sec], 1); m = len(sec); solid(V.reshape(-1, 3), quads(len(y), m, True) + [tuple(range(m))[::-1], tuple((len(y) - 1) * m + j for j in range(m))], 'carbon', 0xffffff, name='vent')


def centre(s):
    """The fog lamp low in the middle, on a pod that grows out of the ramp; the towing eye's cover; the camera."""
    T = low_sheet(s); best = S.LEVEL == 2; F = T.frame(0, .2520, -.0040); hexa = lambda k, dy=0: rounded([(-.050 * k, .026 * k + dy), (.050 * k, .026 * k + dy), (.064 * k, .004 * k + dy), (.044 * k, -.030 * k + dy), (-.044 * k, -.030 * k + dy), (-.064 * k, .004 * k + dy)], .006 * k, S.pick(1, 3, 6)); n = len(hexa(1))
    rows = [(1.0, -.115), (1.0, -.0060), (.985, -.0020), (.95, 0), (.88, 0), (.855, -.0016), (.845, -.0050), (.84, -.0240)]; V = np.concatenate([np.concatenate([hexa(k), np.full((n, 1), z)], 1) for k, z in rows])
    p = Part(V, quads(len(rows), n, True), 'gloss', BLACK, name='foglamp', smooth=32); a, b, c = (p.V[i] for i in p.F[0][:3]); p.F = p.F if np.cross(b - a, c - a) @ (a * [1, 1, 0]) > 0 else [f[::-1] for f in p.F]; p.move(F)
    plate(hexa(.845), .0010, 'gloss', 0x14060a, F @ Matrix.Translation((0, 0, -.0240)), name='foglamp')
    k = S.pick(5, 9, 17); W = lambda y: np.interp(y, [-.0254, .0034, .022], [.0372, .0541, .0423]) - .004
    for i in range(k):  # upright fins again, so that it belongs to the lamps above
        x = (i - (k - 1) / 2) * (.098 / k); ys = np.linspace(-.0254, .022, 41); ok = ys[np.abs(x) < W(ys)]
        if len(ok) > 1: box((x, (ok[0] + ok[-1]) / 2, -.0140), (.098 / k * .42, ok[-1] - ok[0] - .003, .014), 'tail', 0x7c0a14, r=S.pick(0, 0, .0010), seg=2, M=F, name='foglamp')
    if best:
        for sg in (-1, 1): hexbolt(F @ Matrix.Translation((sg * .0555, .0040, .0000)), .0024, .0020, 0x7d828b)
    if S.LEVEL: plate(hexa(.848), .0016, 'lens', 0xffd0d0, F @ Matrix.Translation((0, 0, -.0036)), r=S.pick(0, 0, .0006), name='foglamp')
    if S.LEVEL:  # towing eye: a small lid in the paint, on the right only, with the dimple you press
        q = np.array(rounded([(-.436, .4240), (-.390, .4240), (-.390, .4600), (-.436, .4600)], .0085, S.pick(2, 3, 7))); ribbon(T, dense(q, .02, True), [(-.0009, -.0006), (-.0008, .00035), (.0008, .00035), (.0009, -.0006)], 'trim', INK, True, name='toweye')
        if best: lathe([(.0052, .0002), (.0044, .0006), (.0030, .0002), (0, .0001)], 24, 'gloss', 0x9a9da4, T.frame(-.413, .4300, .0002), name='toweye')


# ------------------------------------------------------------------------------------------------ the wing

def blade(s):
    """A fixed wing in carbon: one section from tip to tip, the ends bent down into slim end plates, on two sculpted brackets."""
    best = S.LEVEL == 2; T = low_sheet(s); half, bend = .880, .74
    m = S.pick(5, 9, 22); u = (1 - np.cos(np.linspace(0, PI, m))) / 2   # chordwise, 0 the front edge
    th = .098 * 5 * (.2969 * np.sqrt(u) - .1260 * u - .3516 * u ** 2 + .2843 * u ** 3 - .1015 * u ** 4) * 1.02; cam = -.060 * 4 * u * (1 - u) * (1.15 - .3 * u) + .016 * u ** 5
    te = .0090  # a trailing edge thick enough for the lamp
    up, lo = cam + th + te / 2 * u ** 2, cam - th - te / 2 * u ** 2; sec = np.concatenate([np.stack([u, up], 1), np.stack([u, lo], 1)[::-1][:-1]])
    n = S.pick(13, 33, 121); v = np.linspace(-1, 1, n); v = np.sign(v) * np.abs(v) ** .92; a = np.abs(v)
    phi = -.52 * ease((a - bend) / .15); w = np.gradient(v) * half * 1.02; mid = n // 2; X = np.cumsum(np.cos(phi) * w); X -= X[mid]; Y = np.zeros(n)
    for i in range(mid + 1, n): Y[i] = Y[i - 1] + math.sin((phi[i] + phi[i - 1]) / 2) * abs(w[i])
    Y[:mid] = Y[mid + 1:][::-1]; Y -= .010 * a ** 2
    chord = .232 - .016 * a ** 2 - .050 * ease((a - .80) / .20); front = -1.868 - .012 * a ** 2 - .038 * ease((a - .80) / .20); yc, tilt = .992, .135
    P = np.empty((n, len(sec), 3)); q = -np.sin(np.sign(v) * phi)   # the section leans with the bent ends
    for i in range(n):
        x, y = sec[:, 0] * chord[i], sec[:, 1] * chord[i]; h = y * math.cos(tilt) + x * math.sin(tilt); P[i] = np.stack([X[i] - np.sign(v[i]) * math.sin(-phi[i]) * h * -1, yc + Y[i] + h * math.cos(phi[i]), front[i] - x * math.cos(tilt) + y * math.sin(tilt)], 1)
    c = len(sec); solid(P.reshape(-1, 3), quads(n, c, True) + [tuple(range(c))[::-1], tuple((n - 1) * c + j for j in range(c))], 'carbon', 0xffffff, name='wing', smooth=38)
    topat = lambda x, f: np.array([np.interp(x, P[:, 0, 0], np.array([np.interp(f, sec[:m, 0], P[i, :m, k]) for i in range(n)])) for k in range(3)]); botat = lambda x, f: np.array([np.interp(x, P[:, 0, 0], np.array([np.interp(f, sec[m:, 0][::-1], P[i, m:, k][::-1]) for i in range(n)])) for k in range(3)])
    # end plates: slim fences that follow the bent tip
    for sg in (1, -1):
        e = P[-1 if sg > 0 else 0]; d = (P[-1 if sg > 0 else 0] - P[-2 if sg > 0 else 1]).mean(0); d /= np.linalg.norm(d); o = e.mean(0); zb = np.array([0, 0, -1.0]); zb -= d * (zb @ d); zb /= np.linalg.norm(zb); yb = np.cross(zb, d) * (1 if np.cross(zb, d)[1] > 0 else -1)
        R = (e - o) @ np.stack([zb, yb], 1); z0, z1, y0, y1 = R[:, 0].min(), R[:, 0].max(), R[:, 1].min(), R[:, 1].max(); q = rounded([(z0 - .006, y0 + .004), (z0 + .030, y0 - .006), (z1 - .020, y0 - .013), (z1 + .006, y0 - .010), (z1 + .008, y1 + .005), (z1 - .040, y1 + .006), (z0 + .020, y0 + .026)], [.005, .03, .02, .006, .005, .05, .03], S.pick(1, 3, 7))
        M = Matrix.Identity(4); ax = np.cross(zb, yb)
        for i in range(3): M[i][0], M[i][1], M[i][2], M[i][3] = zb[i], yb[i], ax[i], o[i] - ax[i] * .0022
        p = plate(q, .0044, 'carbon', 0xffffff, M, r=S.pick(0, .0008, .0014), seg=S.pick(1, 1, 3), name='endplates')
        if best:
            for f in (.30, .62): r = o + zb * (z0 + (z1 - z0) * f) + yb * (np.interp(z0 + (z1 - z0) * f, [z0, z1], [(R[0, 1]), (y0 + y1) / 2 + .010]) * 0) + d * .0022; screw(frame(r, zb, yb) if np.cross(zb, yb) @ d > 0 else frame(r, -zb, yb), .0040, .0018, 'metal', 0x8d929b)
    brackets(s, topat, botat)
    # third brake lamp in the trailing edge
    x1 = .178; g = np.linspace(-x1, x1, S.pick(5, 13, 61)); e0, e1 = [np.array([[np.interp(x, P[:, k0, 0], P[:, k0, j]) for j in range(3)] for x in g]) for k0 in (m - 1, m)]; cen = (e0 + e1) / 2; hh = np.linalg.norm(e0 - e1, axis=1).mean()
    sweep(cen + [0, 0, -.0006], rounded([(-hh * .55, -.0040), (hh * .55, -.0040), (hh * .55, .0026), (-hh * .55, .0026)], .0010, S.pick(1, 1, 3)), 'gloss', INK, up=(0, 0, -1), name='brakelamp')
    k = S.pick(1, 16, 44); ge = np.linspace(-x1 + .006, x1 - .006, k + 1)
    for i in range(k):
        a_, b_ = ge[i], ge[i + 1]; f = .0 if k == 1 else (b_ - a_) * .11; c0, c1 = [np.array([np.interp(x, g, cen[:, j]) for j in range(3)]) for x in (a_ + f, b_ - f)]; d = c1 - c0; L_ = np.linalg.norm(d); box((0, 0, 0), (L_, hh * .52, .0026), 'tail', RED, r=S.pick(0, 0, .0006), seg=2, M=frame((c0 + c1) / 2 + [0, 0, -.0034], d, (0, 1, 0)), name='brakelamp')
    if best: sweep(cen + [0, 0, -.0036], [(-hh * .40, -.0010), (hh * .40, -.0010), (hh * .34, .0020), (-hh * .34, .0020)], 'lens', 0xffd0d0, up=(0, 0, -1), name='brakelamp')


def brackets(s, topat, botat):
    """Swan-like stays: a streamlined foot on a rubber pad, a waist with a sunk panel, a saddle under the wing."""
    best = S.LEVEL == 2
    for sg in (1, -1):
        x = sg * .515; T_, B_ = botat(x, .30), botat(x, .82); ground = lambda z: s.hit(Vector((abs(x), 3, z)), (0, -1, 0)) or s.near((abs(x), .87, z)); zf, zr = -1.890, -2.030; gf, gr = ground(zf), ground(zr); yb = lambda z: float(np.interp(z, [zr, zf], [gr.y, gf.y]))
        n, k = S.pick(3, 6, 18), S.pick(6, 10, 40); V = []
        for i, f in enumerate(np.linspace(0, 1, n)):
            a, b = zf + (T_[2] - zf) * f, zr + (B_[2] - zr) * f; pinch = .020 * math.sin(PI * f); a -= pinch * .9; b += pinch * .35; yy = lambda z: yb(z) * (1 - f) + (T_[1] + (B_[1] - T_[1]) * (z - T_[2]) / (B_[2] - T_[2]) + .003) * f; t = .0072 + .0045 * (1 - math.sin(PI * min(1, f * 1.0)) ** .5) + .0015 * f; row = []
            for j in range(k):
                an = TAU * j / k; cz, cx = math.cos(an), math.sin(an); z = (a + b) / 2 + (a - b) / 2 * cz; w = t * np.sign(cx) * abs(cx) ** .62 * (1 + .25 * cz); row.append((x + w, yy(z) - .002 * (1 - f), z))
            V.append(row)
        V = np.array(V); solid(V.reshape(-1, 3), quads(n, k, True) + [tuple(range(k))[::-1], tuple((n - 1) * k + j for j in range(k))], 'carbon' if S.LEVEL else 'gloss', 0xffffff if S.LEVEL else BLACK, name='brackets', smooth=42)
        if S.LEVEL:  # pad and flange lie on the paint, the saddle under the wing
            o = [(math.cos(a), math.sin(a)) for a in np.linspace(0, TAU, S.pick(6, 14, 40), endpoint=False)]; zc = (zf + zr) / 2; lay = lambda r, h: [(x + p * .0175 * r, yb(zc + q * .088 * r) + h - .0008, zc + q * .088 * r) for p, q in o]
            turn_out(grid(np.array([lay(1.06, -.002), lay(1.06, .0012), lay(1.0, .0016)]), 'trim', INK, wrap=True, name='brackets'), (x, .80, zc)); q = np.array([lay(1.0, .0014), lay(1.0, .0036), lay(.93, .0052), lay(.55, .0054), lay(.2, .0054)]); turn_out(grid(q, 'gloss', BLACK, wrap=True, name='brackets', smooth=35), (x, .80, zc))
            if best:
                for zz in (zc + .072, zc - .072): screw(frame((x, yb(zz) + .0042, zz), (1, 0, 0), (0, 0, -1)), .0042, .0024)
                for f in (.40, .70): p = topat(x, f); e = topat(x, f + .02) - p; e /= np.linalg.norm(e); screw(frame(p, (1, 0, 0), e), .0044, .0020, 'metal', 0x9aa0a8)


# ------------------------------------------------------------------------------------------------ plate, badges, lettering

def word(txt, size, depth, slot, col, M, bold=.0, **kw):
    """Lettering in Blender's own font, made heavier by bold."""
    cu = bpy.data.curves.new('txt', 'FONT'); cu.body, cu.size, cu.extrude, cu.offset = txt, size, depth / 2, bold * size; cu.align_x, cu.align_y, cu.resolution_u = kw.pop('align', 'CENTER'), 'CENTER', kw.pop('res', S.pick(1, 2, 5)); cu.space_character = kw.pop('space', 1.0); cu.shear = kw.pop('shear', 0.0)
    b = kw.pop('bevel', 0.0) if S.LEVEL == 2 else (kw.pop('bevel', 0) and 0); cu.bevel_depth = b; cu.bevel_resolution = 1; return curve_part(cu, slot, col, M, **{'smooth': 30, 'name': 'letters', **kw})


def plateset(s):
    """Number plate in its frame, screws, its two lamps and the reversing camera."""
    T = low_sheet(s); best = S.LEVEL == 2; F = T.frame(0, S.PLATE_Y, .0115); w, h = .260, .055; R = lambda a, b, r=.008: rounded([(-a, -b), (a, -b), (a, b), (-a, b)], r, S.pick(1, 3, 7)); up = lambda z: F @ Matrix.Translation((0, 0, z))
    # carrier: a gloss frame with a lip round the plate, standing on the honeycomb
    o = R(w + .0125, h + .0115, .012); n = len(o); rows = [(1, -.030), (1, -.0010), (0, 0), (0, .0010)]
    def at(k, z): q = np.array(o) * [(w + k) / (w + .0125), (h + k) / (h + .0115)]; return np.concatenate([q, np.full((n, 1), z)], 1)
    V = np.concatenate([at(.0125, -.030), at(.0125, .0000), at(.0112, .0026), at(.0088, .0036), at(.0026, .0036), at(.0010, .0024), at(.0008, -.0010)]); p = Part(V, quads(7, n, True), 'gloss', BLACK, name='plateframe', smooth=32); a, b, c = (p.V[i] for i in p.F[0][:3])
    p.F = p.F if np.cross(b - a, c - a) @ (a * [1, 1, 0]) > 0 else [f[::-1] for f in p.F]; p.move(F)
    plate(R(w, h), .0012, 'trim', 0xf1f2ee, up(-.0006), r=S.pick(0, 0, .0004), name='plate')
    band = [(-w + .0030, -h + .0030), (-w + .0430, -h + .0030), (-w + .0430, h - .0030), (-w + .0030, h - .0030)]; plate(rounded(band, [.005, 0, 0, .005], S.pick(1, 2, 5)), .0004, 'trim', 0x1238a5, up(.0006), name='plate')
    if S.LEVEL: r = np.array([(p[0], p[1], .0008) for p in R(w - .0030, h - .0030, .006)]); q = sweep(dense(r, .06, True), rounded([(-.0008, -.0006), (.0008, -.0006), (.0008, .0006), (-.0008, .0006)], .0003, 1), 'trim', 0x15161a, True, up=(0, 0, 1), name='plate'); q.move(F)
    word('KEYS', .084, .0016, 'trim', 0x14161b, up(.0010) @ Matrix.Translation((-.0800, .0005, 0)), .012, bevel=.0004, space=1.06, res=S.pick(1, 3, 9)); word('R8', .084, .0016, 'trim', 0x14161b, up(.0010) @ Matrix.Translation((.1610, .0005, 0)), .012, bevel=.0004, space=1.06, res=S.pick(1, 3, 9))
    diamonds(up(.0010) @ Matrix.Translation((-w + .0232, .0180, 0)), .0085, .0010, .0006, 'trim', 0xf2c94c); word('FL', .026, .0006, 'trim', 0xffffff, up(.0010) @ Matrix.Translation((-w + .0230, -.0290, 0)), .010)
    if S.LEVEL:  # the two seals between the words, a palm on one of them
        G = up(.0008) @ Matrix.Translation((.0700, .0195, 0)); n = S.pick(6, 12, 32); lathe([(.0125, 0), (.0125, .0004), (.0110, .0006), (0, .0006)], n, 'trim', 0x0f7f86, G, name='plate'); G2 = up(.0008) @ Matrix.Translation((.0700, -.0195, 0)); lathe([(.0125, 0), (.0125, .0004), (.0110, .0006), (0, .0006)], n, 'trim', 0xe5762a, G2, name='plate'); lathe([(.0056, .0005), (.0056, .0008), (0, .0008)], n, 'trim', 0xffe08a, G2, name='plate')
        if best:
            sweep([(-.0012, -.0075, .0008), (.0002, -.0020, .0008), (.0010, .0025, .0008)], [(-.0008, -.0003), (.0008, -.0003), (.0008, .0003), (-.0008, .0003)], 'trim', 0xf4f1e6, up=(0, 0, 1), name='plate').move(G)
            for a in (-.35, .45, 1.25, 1.95, 2.75, 3.50): plate([(0, -.0006), (.0036, .0006), (.0066, -.0012), (.0034, -.0004)] if math.cos(a) > 0 else [(0, .0006), (.0034, .0004), (.0066, .0012), (.0036, -.0006)], .0004, 'trim', 0xf4f1e6, G @ Matrix.Translation((.0010, .0028, .0006)) @ Matrix.Rotation(a, 4, 'Z'), name='plate')
            for i in range(24): a = TAU * i / 24; lathe([(.0005, .0006), (0, .0009)], 6, 'trim', 0xffffff, G @ Matrix.Translation((math.cos(a) * .0112, math.sin(a) * .0112, 0)), name='plate')
        for x in (-.2045, .2440): screw(up(.0006) @ Matrix.Translation((x, .0400, 0)), .0042, .0020, 'metal', STEEL)
    if best: word('VORSA  KEY WEST', .0072, .0006, 'trim', 0xc4c9d1, up(.0036) @ Matrix.Translation((0, -h - .0056, 0)), .012, space=1.35)
    # the light bar above it: a hood, two small lamps that shine down, the camera between them
    y = S.PLATE_Y + h + .0165; M = T.frame(0, y, .0105); box((0, .0035, -.0060), (.330, .0125, .036), 'gloss', BLACK, r=S.pick(0, .003, .0045), seg=S.pick(1, 2, 4), M=M, name='platelamps')
    for x in (-.110, .110):
        box((x, -.0036, .0010), (.0460, .0030, .0125), 'head', 0xc9dcf2, r=S.pick(0, 0, .0012), seg=2, M=M, name='platelamps')
        if best:
            for i in range(9): box((x - .0184 + i * .0046, -.0054, .0010), (.0012, .0010, .0118), 'lens', 0xffffff, r=0, M=M, name='platelamps')
    if S.LEVEL: n = S.pick(6, 12, 34); C = M @ Matrix.Translation((0, .0010, .0120)) @ Matrix.Rotation(.42, 4, 'X'); lathe([(.0092, -.010), (.0092, .0010), (.0084, .0022), (.0070, .0022), (.0060, .0006)], n, 'gloss', 0x0b0c0f, C, name='camera'); lathe([(.0062, .0006), (.0046, .0022), (.0022, .0031), (0, .0033)], n, 'glass', 0x101a2c, C, name='camera'); lathe([(.0060, .0002), (.0026, -.0014), (0, -.0014)], n, 'gloss', 0x1a2440, C, name='camera')


def diamonds(M, size, depth, wide, slot, col, **kw):
    """The marque: four linked diamonds. size: half the width of one."""
    step = size * 1.40
    for i in range(4):
        q = rounded([(size, 0), (0, size), (-size, 0), (0, -size)], size * .10, S.pick(1, 2, 5)); path = np.array([(p[0] + (i - 1.5) * step, p[1], (i % 2) * depth * .35) for p in q])
        prof = [(-wide, 0), (-wide, depth * .55), (-wide * .55, depth * .95), (0, depth), (wide * .55, depth * .95), (wide, depth * .55), (wide, 0)] if S.LEVEL == 2 else [(-wide, 0), (-wide * .6, depth), (wide * .6, depth), (wide, 0)]
        p = sweep(path, prof, slot, col, True, up=(0, 0, 1), **{'name': 'emblem', 'smooth': 28, **kw}); p.move(M)


def glyph(ch):
    """R, 8, V, 1, 0 drawn wide and with cut corners, one high. Outline and holes."""
    c = .16
    return {'R': ([(0, 0), (.25, 0), (.25, .34), (.52, .34), (.80, 0), (1.12, 0), (.80, .37), (.94, .37 + c * .6), (1.06, .52), (1.06, 1 - c), (1.06 - c, 1), (0, 1)], [[(.25, .55), (.25, .79), (.76, .79), (.81, .74), (.81, .60), (.76, .55)]], 1.12),
            '8': ([(c, 0), (1.10 - c, 0), (1.10, c), (1.10, .43), (1.03, .51), (1.10, .59), (1.10, 1 - c), (1.10 - c, 1), (c, 1), (0, 1 - c), (0, .59), (.07, .51), (0, .43), (0, c)], [[(.25, .26), (.25, .38), (.30, .42), (.80, .42), (.85, .38), (.85, .26), (.80, .21), (.30, .21)], [(.25, .65), (.25, .75), (.30, .80), (.80, .80), (.85, .75), (.85, .65), (.80, .61), (.30, .61)]], 1.10),
            'V': ([(.42, 0), (.70, 0), (1.12, 1), (.84, 1), (.56, .30), (.28, 1), (0, 1)], [], 1.12),
            '1': ([(.16, 0), (.42, 0), (.42, 1), (.20, 1), (0, .84), (0, .62), (.16, .74)], [], .42),
            '0': ([(c, 0), (1.05 - c, 0), (1.05, c), (1.05, 1 - c), (1.05 - c, 1), (c, 1), (0, 1 - c), (0, c)], [[(.25, .26), (.25, .74), (.30, .79), (.75, .79), (.80, .74), (.80, .26), (.75, .21), (.30, .21)]], 1.05)}[ch]


def lettering(T, x, y, txt, size, slot, col, slashes=False, lift=.0006):
    """Raised letters on the paint, each one lying on the surface where it stands."""
    space, shear = .16, .20; w = sum(glyph(c)[2] for c in txt) + space * (len(txt) - 1); lead = .92 if slashes else 0; at = -(w + lead) / 2; best = S.LEVEL == 2; h = .0032
    skew = lambda q: [((p[0] + p[1] * shear) * size, (p[1] - .5) * size) for p in q]
    if slashes:
        for o in (0, .40): plate(skew([(at + o, 0), (at + o + .24, 0), (at + o + .24, 1), (at + o, 1)]), h, 'gloss', 0xd3121f, T.frame(x, y, lift), r=S.pick(0, 0, .0005), name='letters')
        at += lead
    for ch in txt:
        o, holes, gw = glyph(ch); M = T.frame(x - at * size, y, lift); plate(skew(o), h, slot, col, M, r=S.pick(0, .0003, .0007), seg=S.pick(1, 1, 3), holes=[skew(q) for q in holes], name='letters', smooth=28); at += gw + space


def badges(s):
    """The marque in the middle of the tail, R8 with its two red strokes on the left of it, V10 on the right."""
    T = sheet(s, 'lamp', .640, .790, .712); y = .7280; M = T.frame(0, y, -.0004); diamonds(M, .0385, .0058, .0034, 'metal', DARK)
    lettering(T, .330, .7180, 'R8', .0300, 'metal', DARK, True); lettering(T, -.330, .7180, 'V10', .0260, 'metal', DARK)


def stamps(s):
    """Tiny moulded words that must read right on both sides: on the lamps and beside the pipes."""
    if S.LEVEL < 2: return
    T = low_sheet(s); L = sheet(s, 'lamp', .640, .790, .712)
    for sg in (1, -1):
        a = float(L.a(.70)) * sg; word('VORSA LED', .0052, .0004, 'gloss', 0x8f949c, L.frame(a, .6545, -.0130), .012, space=1.3)
        word('V10  5.2', .0115, .0008, 'metal', 0x9aa0a8, T.frame(sg * float(T.a(.60)), .1950, float(np.interp(.195, [.150, .20], [-.0075, -.0130])) + .0040), .012, space=1.25)


# ------------------------------------------------------------------------------------------------

LEFT = ['lamp', 'grille', 'hot', 'diffuser', 'pipe', 'smalls']
CENTRE = ['meshmid', 'centre', 'blade', 'plateset', 'badges', 'stamps']


def meshmid(s):
    T = low_sheet(s); comb3(T, dense(outlines(s)[1], .05, True), CELL, lambda a: 0.0, middle=True)
    ai = float(T.a(.470)); T.mid, old = .3600, T.mid; comb3(T, dense([(-.02, .3352), (ai, .3352), (ai, .3846), (-.02, .3846)], .06, True), (.0430, .0248, .0052), lambda a: .55, deep=.016, front=-.0120, middle=True, name='slotmesh'); T.mid = old


def build(s, c):
    _sheet.clear()
    for f in LEFT: globals()[f](s)


def middle(s, c):
    for f in CENTRE: globals()[f](s)
