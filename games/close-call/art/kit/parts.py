"""Everything that is set into or stands on a car's body: lamps, grilles, intakes, splitters, diffusers, pipes, wings, vents, plates, badges.

Two ways of saying where a piece goes:
  a Board   the car's skin laid out flat. u runs along the surface from the middle of the car to its LEFT (on the car's side: forwards),
            v is the height (on a hood or deck: z), d how far a point stands proud of the paint (minus: inside the car).
            nose(s), tail(s), hood(s), deck(s), flank(s) make them; Flat(M) is the same thing without a car.
  a matrix  M for round things: z points out of the car, y up, x to the reader's right. T.frame(u, v, d) and seat(...) give one.
Outlines run counter-clockwise in (u, v) and rows of a profile go from the outer edge inwards: then every face looks the right way on
every board. Functions called ...(s, T, ...) also cut the body's skin; all others only add pieces. Everything obeys S.LEVEL.
"""
import math, os
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S

INTER = os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles', 'fonts', 'Inter.woff2')  # an open font that comes with Blender
ICE, EDGE, SOFT, WARM, BLUE, AMBER, RUBY = 0xeaf3ff, 0x8fb2e6, 0x86a5cc, 0xffe2b0, 0x2f6cff, 0xb9691c, 0xff1626
INK, JET, COAL, SHADE, CHROME, FIN, STEEL = 0x07080a, 0x0b0c10, 0x15171c, 0x050507, 0xd3d8df, 0x7c828c, 0xb4bac3
BURNT = [0xd9dde4, 0xcdbb8f, 0xb78a5a, 0x8d5a78, 0x5a58a0, 0x4a7fb4, 0x86a7b4, 0xaeb4bd]  # hot titanium, from the mouth of a pipe forwards


# ================================================================================================ small tools

def sides(r):
    """How many sides a circle of radius r needs at this level."""
    return S.pick(int(np.clip(60 * r ** .5, 5, 14)) + (4 if r > .034 else 0), int(np.clip(120 * r ** .5, 8, 30)) // 2 * 2, int(np.clip(260 * r ** .5, 14, 84)) // 2 * 2)


def quads(n, m, wrap=False):
    """Faces of an n by m grid of points."""
    return [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(n - 1) for j in range(m if wrap else m - 1)]


def tint(hexes): return np.array([lin(h) for h in hexes])


def dim(col, k): return sum(int(((col >> s) & 255) * k) << s for s in (16, 8, 0))


def signed(q):
    q = np.asarray(q, float); return np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1]) / 2


def ccw(q):
    q = np.asarray(q, float); return q if signed(q) >= 0 else q[::-1]


def within(L, Q):
    """Which of the points Q lie inside the outline L."""
    L, Q = np.asarray(L, float), np.asarray(Q, float); k = np.zeros(Q.shape[:-1], bool); x, y = Q[..., 0], Q[..., 1]
    for a, b in zip(np.roll(L, 1, 0), L):
        if a[1] == b[1]: continue
        k ^= ((b[1] > y) != (a[1] > y)) & (x < (a[0] - b[0]) * (y - b[1]) / (a[1] - b[1]) + b[0])
    return k


def side_of(path, closed):
    """For each point of a flat path: the direction to the right of the way you go, long enough that corners keep their width."""
    P = np.asarray(path, float); d = np.roll(P, -1, 0) - P
    if not closed: d[-1] = d[-2]
    d /= np.maximum(1e-9, np.linalg.norm(d, axis=1))[:, None]; e = np.roll(d, 1, 0)
    if not closed: e[0] = d[0]
    a, b = np.stack([d[:, 1], -d[:, 0]], 1), np.stack([e[:, 1], -e[:, 0]], 1); m = a + b; m /= np.maximum(1e-9, np.linalg.norm(m, axis=1))[:, None]
    return m / np.maximum(.45, (m * a).sum(1))[:, None]


def shrink(poly, t):
    """A counter-clockwise outline with every side moved in by t (minus: out)."""
    P = np.asarray(poly, float); E = np.roll(P, -1, 0) - P; E /= np.maximum(1e-12, np.linalg.norm(E, axis=1))[:, None]; N = np.stack([-E[:, 1], E[:, 0]], 1); out = []
    for i in range(len(P)):
        a, b = N[i - 1], N[i]; k = a[0] * b[1] - a[1] * b[0]
        if abs(k) < .02: m = a + b; out.append(P[i] + m / max(1e-9, m @ m) * 2 * t); continue
        out.append(np.linalg.solve(np.array([a, b]), [a @ P[i] + t, b @ P[i] + t]))
    return np.array(out)


class Shape:
    """An outline that can be moved in or out and always keeps its number of points, so that frames, walls and floors join up.
    pts: corners, any way round; r: one corner radius or one per corner (in the order given). smooth=True: pts is already a fine curve."""

    def __init__(s, pts, r=.01, smooth=False):
        P = np.asarray(pts, float); r = np.broadcast_to(np.asarray(r, float), len(P)).copy()
        if signed(P) < 0: P, r = P[::-1], r[::-1]
        s.P, s.r, s.smooth = P, r, smooth

    def ring(s, t=0.0, nc=None, step=None):
        """The outline moved in by t."""
        if s.smooth: return s.P - side_of(s.P, True) * t
        nc = S.pick(1, 3, 6) if nc is None else nc; step = S.pick(.12, .045, .018) if step is None else step; P = s.P; k = len(P)
        C = rounded(shrink(P, t), [max(.0008, q - t) for q in s.r], nc).reshape(k, nc + 1, 2); out = []
        for i in range(k):
            a, b = C[i, -1], C[(i + 1) % k, 0]; n = max(1, int(math.ceil(np.linalg.norm(P[(i + 1) % k] - P[i]) / step))); f = np.arange(1, n) / n; out += [C[i], a + (b - a) * f[:, None]]
        return np.concatenate(out)

    def fine(s, t=0.0): return s.ring(t, S.pick(2, 4, 8), .02)

    def spot(s, a, b):
        """For a four-cornered shape: a from corner 0 to corner 1 (and 3 to 2), b from that side to the opposite one."""
        p, q, r, w = s.P[:4]; a, b = np.asarray(a, float)[..., None], np.asarray(b, float)[..., None]; return (p * (1 - a) + q * a) * (1 - b) + (w * (1 - a) + r * a) * b

    @property
    def mid(s): return (s.P.min(0) + s.P.max(0)) / 2


def disc(c, r, n=None):
    """A round Shape: middle (u, v), radius."""
    return Shape([(c[0] + r * math.cos(a), c[1] + r * math.sin(a)) for a in np.linspace(0, TAU, n or sides(r), endpoint=False)], smooth=True)


def rrect(a, b, r, n=None):
    """A rectangle with round corners as an outline: half width, half height, radius."""
    return rounded([(-a, -b), (a, -b), (a, b), (-a, b)], max(r, 2e-5), S.pick(1, 2, 5) if n is None else n)


def lobe(a, b, e=2.0, n=None):
    """An oval a by b (half sizes); e above 2 makes it squarer."""
    t = np.linspace(0, TAU, n or sides(max(a, b)), endpoint=False); c, s_ = np.cos(t), np.sin(t); return np.stack([a * np.sign(c) * np.abs(c) ** (2 / e), b * np.sign(s_) * np.abs(s_) ** (2 / e)], 1)


def stack(rows, slot, col, M=None, cap=False, **kw):
    """Join outlines [(outline, z)] of equal length one after another; cap closes the last one. col: one colour or one per row."""
    R = np.array([np.concatenate([np.asarray(q, float), np.full((len(q), 1), z)], 1) for q, z in rows]); n = R.shape[1]; col = list(col) if isinstance(col, (list, tuple)) else col
    if cap: R = np.concatenate([R, np.broadcast_to(R[-1].mean(0), (1, n, 3))]); col = col + col[-1:] if isinstance(col, list) else col
    if isinstance(col, list): col = np.repeat(tint(col), n, 0)
    p = grid(R, slot, col, wrap=True, **{'smooth': 35, **kw}); return p.move(M) if M is not None else p


def turned(prof, slot, col, M=None, n=None, **kw):
    """lathe() with one colour, or a colour for each point of the profile."""
    n = n or sides(max(r for r, _ in prof)); return lathe(prof, n, slot, np.repeat(tint(col), n, 0) if isinstance(col, (list, tuple)) else col, M, **kw)


def many(blocks, F, slot, col, **kw):
    """The same faces over many sets of points (k, points, 3), as one part. col: one colour, or (points, 3) for every block."""
    B = np.asarray(blocks, float); k, m = B.shape[:2]; F4 = np.array([f for f in F if len(f) == 4], int).reshape(-1, 4); Fx = [f for f in F if len(f) != 4]
    FF = [tuple(q) for i in range(k) for q in (F4 + i * m).tolist()] + [tuple(v + i * m for v in f) for i in range(k) for f in Fx]
    if not isinstance(col, int): col = np.tile(np.asarray(col, float), (k, 1))
    return Part(B.reshape(-1, 3), FF, slot, col, **{'smooth': 32, **kw})


def solid(V, slot, col, wrap=True, caps=True, **kw):
    """A closed body from sections V[section, point], turned to look outwards."""
    V = np.asarray(V, float); n, m = V.shape[:2]; F = quads(n, m, True) + ([tuple(range(m))[::-1], tuple((n - 1) * m + j for j in range(m))] if caps else [])
    if not isinstance(col, int): col = np.asarray(col, float).reshape(-1, 3)
    return outward(Part(V.reshape(-1, 3), F, slot, col, **{'smooth': 36, **kw}))


def turn_out(p, o):
    """Make an open sheet look away from the point o (decided by most of its area)."""
    t = 0.0; o = np.asarray(o, float)
    for f in p.F: a, b, c = p.V[f[0]], p.V[f[1]], p.V[f[2]]; t += np.cross(b - a, c - a) @ (a - o)
    if t < 0: p.F = [f[::-1] for f in p.F]
    return p


def turn_in(p, o):
    turn_out(p, o); p.F = [f[::-1] for f in p.F]; return p


def shift(M, x=0.0, y=0.0, z=0.0):
    """The matrix M moved along its own axes."""
    return M @ Matrix.Translation((x, y, z))


def spin(M, rx=0.0, ry=0.0, rz=0.0):
    """The matrix M turned about its own axes (radians)."""
    return M @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')


# ================================================================================================ boards

class Board:
    hand = 1  # +1 when u, v, d are right-handed
    crosses = True  # u = 0 is the middle of the car

    def frame(T, u, v, d=0.0, e=.002):
        """A place to stand something on the car: x to the reader's right, y up, z out."""
        p, q, r = T.at(u, v, d), T.at(u + e * T.hand, v, d), T.at(u, v + e, d); return frame(p, q - p, r - p)

    def part(T, Q, F, slot, col, **kw):
        """A mesh drawn in (u, v, d)."""
        Q = np.asarray(Q, float).reshape(-1, 3); F = list(F) if T.hand > 0 else [tuple(f)[::-1] for f in F]; return Part(T.at(Q[:, 0], Q[:, 1], Q[:, 2]), F, slot, col, **{'smooth': 38, **kw})

    def rings(T, rows, slot, col, cap=False, wrap=True, **kw):
        """Join outlines [(outline, d)], from the outer one inwards. col: a colour or one per row. cap: close the last with a fan."""
        q = [np.concatenate([np.asarray(o, float), np.broadcast_to(np.asarray(d, float), len(o))[:, None]], 1) for o, d in rows]; n, m = len(q), len(q[0]); Q = np.concatenate(q); F = quads(n, m, wrap)
        if cap: Q = np.concatenate([Q, q[-1].mean(0)[None]]); F += [((n - 1) * m + j, (n - 1) * m + (j + 1) % m, n * m) for j in range(m)]
        if isinstance(col, (list, tuple)): col = np.concatenate([np.repeat(tint(col), m, 0)] + ([tint(col[-1:])] if cap else []))
        return clean(T.part(Q, F, slot, col, **kw))

    def bend(T, p, u, v, d=0.0):
        """Lay a flat piece (made in x, y with its face to +z) on the car at u, v."""
        p.V = T.at(u + T.hand * p.V[:, 0], v + p.V[:, 1], d + p.V[:, 2]); return p

    def xy(T, pts): return np.array([(T.u(p[0]), p[1]) for p in pts])


class Flat(Board):
    """A board without a car: u, v, d are x, y, z of a matrix."""

    def __init__(T, M=None): T.M = np.array(M if M is not None else Matrix.Identity(4))

    def u(T, x): return x

    def at(T, u, v, d=0.0): u, v, d = np.broadcast_arrays(*(np.asarray(a, float) for a in (u, v, d))); return np.stack([u, v, d], -1) @ T.M[:3, :3].T + T.M[:3, 3]

    def normals(T, u, v): return np.broadcast_to(T.M[:3, 2], np.shape(np.asarray(u, float) + np.asarray(v, float)) + (3,)).copy()


def _cubic(f): return [(-f + 2 * f * f - f ** 3) / 2, (2 - 5 * f * f + 3 * f ** 3) / 2, (f + 4 * f * f - 3 * f ** 3) / 2, (-f * f + f ** 3) / 2]


class Wrap(Board):
    """The nose (sz 1) or the tail (sz -1) between two heights, straight from the middle to the corner and on round it along the side.
    ref: the height at which u is measured. level=True: insides go in level instead of square to the skin. deep: a fixed direction (x, y, z) for insides."""

    def __init__(T, s, sz, y0, y1, ref=None, soft=.05, ny=None, nx=None, turn=None, pivot=None, side=1.45, level=False, deep=None):
        ny, nx, turn = ny or max(6, int((y1 - y0) / S.pick(.03, .013, .008))), nx or S.pick(24, 60, 100), turn or S.pick(14, 30, 48); T.hand, T.sz, T.skin = sz, sz, s
        ref = (y0 + y1) / 2 if ref is None else ref; T.Y = np.linspace(y0, y1, ny); px, pz = pivot or (S.HW - .36, sz * (S.HL - .62))
        rays = [((x, sz * 4.0), (0, -sz)) for x in np.linspace(0, px, nx)] + [((px + 3 * math.sin(t), pz + sz * 3 * math.cos(t)), (-math.sin(t), -sz * math.cos(t))) for t in np.linspace(0, side, turn + 1)[1:]]
        P = np.empty((len(rays), ny, 3)); N = np.empty_like(P)
        def hit(r, y):
            c = s.hit(Vector((r[0][0], y, r[0][1])), (r[1][0], 0, r[1][1]))
            if c is None or c.z * sz < S.HL - 1.4: c = s.near((r[0][0] + 2.4 * r[1][0], y, r[0][1] + 2.4 * r[1][1]) if r[1][0] else (r[0][0], y, sz * (S.HL + .1)))
            return c
        for i, r in enumerate(rays):
            for j, y in enumerate(T.Y): c = hit(r, y); P[i, j] = c[:]; N[i, j] = s.normal(c)[:]
        m = np.array([hit(r, ref)[:] for r in rays]); T.A = np.concatenate([[0], np.cumsum(np.maximum(1e-6, np.linalg.norm(np.diff(m, axis=0), axis=1)))]); T.X, T.Z, T.P, T.N = np.maximum.accumulate(m[:, 0] + np.arange(len(m)) * 1e-7), m[:, 2], P, N
        if deep is not None: T.M = np.broadcast_to(-np.array(Vector(deep).normalized()), P.shape).copy()
        else:  # softened directions for the inside, so that deep pieces near a corner do not fold over
            E = np.concatenate([N[::-1] * [-1, 1, 1], N]); a = np.concatenate([-T.A[::-1] - 1e-6, T.A]); w = np.exp(-.5 * ((T.A[:, None] - a[None]) / soft) ** 2) * np.gradient(a); T.M = np.einsum('ij,jkl->ikl', w / w.sum(1)[:, None], E)
            if level: T.M[..., 1] = 0
            else: T.M = T.M * .5 + T.M.mean(1, keepdims=True) * .5
            T.M /= np.linalg.norm(T.M, axis=2)[:, :, None]

    def u(T, x): return np.sign(x) * np.interp(np.abs(x), T.X, T.A)

    def uz(T, z):
        """u for a place on the car's side, by how far forward it is."""
        k = len(T.Z) // 2; z_, a = T.Z[k:], T.A[k:]; o = np.argsort(z_); return np.interp(z, z_[o], a[o])

    def find(T, p):
        """u of a point of the car, at its own height."""
        j = int(np.clip(round((p[1] - T.Y[0]) / (T.Y[1] - T.Y[0])), 0, len(T.Y) - 1)); q = T.P[:, j]; p = np.array(p); best = (9, 0)
        for i in range(len(q) - 1): e = q[i + 1] - q[i]; f = np.clip((p - q[i]) @ e / max(1e-12, e @ e), 0, 1); best = min(best, (np.linalg.norm(q[i] + e * f - p), T.A[i] + (T.A[i + 1] - T.A[i]) * f))
        return best[1]

    def _mix(T, G, u, v, cubic=False):
        b = np.abs(u); i = np.interp(b, T.A, np.arange(len(T.A))); j = np.clip((v - T.Y[0]) / (T.Y[1] - T.Y[0]), 0, len(T.Y) - 1); i0 = np.clip(i.astype(int), 0, len(T.A) - 2); j0 = np.clip(j.astype(int), 0, len(T.Y) - 2); f, g = i - i0, j - j0
        if not cubic: f, g = f[..., None], g[..., None]; return (G[i0, j0] * (1 - f) + G[i0 + 1, j0] * f) * (1 - g) + (G[i0, j0 + 1] * (1 - f) + G[i0 + 1, j0 + 1] * f) * g
        a, c = _cubic(f), _cubic(g); n, m = G.shape[:2]; out = 0
        for p in range(4):
            I = i0 + p - 1; m_ = np.where(I < 0, -1.0, 1.0); I = np.clip(np.abs(I), 0, n - 1)
            for q in range(4): J = np.clip(j0 + q - 1, 0, m - 1); g_ = G[I, J] * np.stack([m_, np.ones_like(m_), np.ones_like(m_)], -1); out = out + (a[p] * c[q])[..., None] * g_
        return out

    def at(T, u, v, d=0.0):
        u, v, d = np.broadcast_arrays(*(np.asarray(a, float) for a in (u, v, d))); p = T._mix(T.P, u, v, True); n = np.where((d < 0)[..., None], T._mix(T.M, u, v), T._mix(T.N, u, v)); n = n / np.linalg.norm(n, axis=-1)[..., None]; p = p + n * d[..., None]
        p[..., 1] += np.minimum(0, v - T.Y[0]) + np.maximum(0, v - T.Y[-1]); over = np.maximum(0, np.abs(u) - T.A[-1]); e = T.P[-1] - T.P[-3]; e = e / np.linalg.norm(e, axis=1)[:, None]; p = p + over[..., None] * e[len(e) // 2]; p[..., 0] *= np.where(u < 0, -1.0, 1.0); return p

    def normals(T, u, v): u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float)); n = T._mix(T.N, u, v); n = n / np.linalg.norm(n, axis=-1)[..., None]; n[..., 0] *= np.where(u < 0, -1.0, 1.0); return n


class Cast(Board):
    """The skin under a flat drawing board, looked at along `look`. u and v are real coordinates of the car along the directions U and V.
    straight=True: insides go in along `look`, all the same way (clean deep pockets)."""

    def __init__(T, s, look, U, V, u0, u1, v0, v1, step=None, straight=False, far=3.0):
        look, U, V = (np.array(Vector(a).normalized()) for a in (look, U, V)); step = step or S.pick(.03, .014, .008); T.hand = 1 if np.cross(U, V) @ look < 0 else -1; T.skin, T.U, T.V, T.look = s, U, V, look; T.crosses = abs(U[0]) > .5
        T.nu, T.nv = max(4, int(abs(u1 - u0) / step) + 2), max(4, int(abs(v1 - v0) / step) + 2); T.lo = np.array([u0, v0]); T.k = np.array([(u1 - u0) / (T.nu - 1), (v1 - v0) / (T.nv - 1)]); H = np.full((T.nu, T.nv), np.nan); N = np.zeros((T.nu, T.nv, 3))
        for i in range(T.nu):
            for j in range(T.nv):
                o = U * (u0 + i * T.k[0]) + V * (v0 + j * T.k[1]); c = s.hit(o - look * far, look)
                if c is not None: H[i, j] = np.array(c) @ look; N[i, j] = s.normal(c)[:]
        if np.isnan(H).all(): raise ValueError('the board misses the car')
        while np.isnan(H).any():  # beyond the edge of the car the board runs on as it was
            q = np.isnan(H); G = np.stack([np.roll(H, a, b) for a, b in ((1, 0), (-1, 0), (1, 1), (-1, 1))]); G[0, 0] = G[1, -1] = np.nan; G[2, :, 0] = G[3, :, -1] = np.nan; M_ = np.stack([np.roll(N, a, b) for a, b in ((1, 0), (-1, 0), (1, 1), (-1, 1))])
            k = ~np.isnan(G); c = k.sum(0); f = q & (c > 0); H[f] = (np.where(k, G, 0).sum(0) / np.maximum(1, c))[f] + .010; N[f] = (np.where(k[..., None], M_, 0).sum(0) / np.maximum(1, c)[..., None])[f]
        T.H, T.N = H, N / np.maximum(1e-9, np.linalg.norm(N, axis=2))[..., None]; T.M = np.broadcast_to(-look, N.shape).copy() if straight else T.N

    def u(T, x): return x

    def _w(T, u, v):
        t = (np.stack([u, v], -1) - T.lo) / T.k; i = np.clip(np.floor(t).astype(int), 0, [T.nu - 2, T.nv - 2]); return i, np.clip(t - i, 0, 1)

    def _h(T, u, v):
        i, f = T._w(u, v); a, b = _cubic(f[..., 0]), _cubic(f[..., 1]); return sum(a[m] * b[n] * T.H[np.clip(i[..., 0] + m - 1, 0, T.nu - 1), np.clip(i[..., 1] + n - 1, 0, T.nv - 1)] for m in range(4) for n in range(4))

    def _n(T, G, u, v):
        i, f = T._w(u, v); f = f[..., None, :]; a, b = i[..., 0], i[..., 1]; n = (G[a, b] * (1 - f[..., 0]) + G[a + 1, b] * f[..., 0]) * (1 - f[..., 1]) + (G[a, b + 1] * (1 - f[..., 0]) + G[a + 1, b + 1] * f[..., 0]) * f[..., 1]; return n / np.maximum(1e-9, np.linalg.norm(n, axis=-1))[..., None]

    def _m(T, u): return np.where((u < 0) & (T.lo[0] >= 0), -1.0, 1.0)  # a board that starts in the middle of the car also serves the other half

    def at(T, u, v, d=0.0):
        u, v, d = np.broadcast_arrays(*(np.asarray(a, float) for a in (u, v, d))); m = T._m(u); w = u * m; n = np.where((d < 0)[..., None], T._n(T.M, w, v), T._n(T.N, w, v)); p = w[..., None] * T.U + v[..., None] * T.V + T._h(w, v)[..., None] * T.look + n * d[..., None]; p[..., 0] *= m; return p

    def normals(T, u, v): u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float)); m = T._m(u); n = T._n(T.N, u * m, v); n[..., 0] *= m; return n


def _kept(s, key, make):
    if not hasattr(s, 'boards'): s.boards = {}
    if key not in s.boards: s.boards[key] = make()
    return s.boards[key]


def nose(s, y0, y1, **kw):
    """The front of the car between two heights. Boards are made once for each skin."""
    return _kept(s, ('nose', y0, y1, tuple(sorted(kw.items()))), lambda: Wrap(s, 1, y0, y1, **kw))


def tail(s, y0, y1, **kw):
    """The back of the car between two heights, like nose(); u runs from the middle to the car's left, seen from behind to the reader's left."""
    return _kept(s, ('tail', y0, y1, tuple(sorted(kw.items()))), lambda: Wrap(s, -1, y0, y1, **kw))


def hood(s, z0, z1, x1=None, **kw):
    """The upper side of the car, seen from above: u = x, v = z. Its frames have y towards the front of the car, x to the car's right."""
    return _kept(s, ('top', z0, z1, x1, tuple(sorted(kw.items()))), lambda: Cast(s, (0, -1, 0), (1, 0, 0), (0, 0, 1), 0.0, x1 or S.HW - .06, z0, z1, **kw))


deck = hood


def flank(s, z0, z1, y0, y1, **kw):
    """The car's left side: u = z, v = y."""
    return _kept(s, ('side', z0, z1, y0, y1, tuple(sorted(kw.items()))), lambda: Cast(s, (-1, 0, 0), (0, 0, 1), (0, 1, 0), z0, z1, y0, y1, **kw))


def proud(s, p):
    """How far a point stands out of the skin (minus: inside the car)."""
    c = s.near(p); return (Vector(p) - c).dot(s.normal(c))


def seat(s, T, u, v, r, gap=.006, aim=None, up=(0, 1, 0), front=0.0):
    """Where a round unit of radius r stands behind the skin at (u, v): it looks along aim (default: square to the skin, a third towards
    straight ahead) and is set back until everything within r of its axis is gap behind the skin. front: how far its glass stands out before z = 0."""
    n = Vector(T.normals(u, v)); f = Vector(aim).normalized() if aim is not None else (n * 2 + Vector((0, 0, T.hand if abs(n.z) > .3 else 0))).normalized(); x = Vector(up).cross(f).normalized(); y = f.cross(x); o = Vector(T.at(u, v, 0.0))
    for _ in range(6):
        k = max(max(proud(s, o + x * r * math.cos(a) + y * r * math.sin(a)) for a in np.linspace(0, TAU, 16, endpoint=False)), proud(s, o + f * front)) + gap
        if abs(k) < .0002: break
        o -= f * k * 1.05
    return frame(o, x, y)


# ================================================================================================ cutting and filling

def _view(T, q):
    P = T.at(q[:, 0], q[:, 1], 0.0); n = T.normals(q[:, 0], q[:, 1]).mean(0)
    if P[:, 0].min() < -1e-6 or (P[:, 0].min() < .01 and q[:, 0].min() < 1e-4): n[0] = 0
    v = View(Vector(-n), (0, 1, 0) if abs(Vector(n).normalized().y) < .85 else (0, 0, 1)); lo, hi = P.min(0) - .05, P.max(0) + .05; v.only = lambda c: all(lo[i] <= c[i] <= hi[i] for i in range(3)); return P, v


def opening(s, T, shape, depth=.03, slot='trim', col=INK, roll=.0022, grow=0.0, tidy=True, inward=None, **kw):
    """Cut a Shape (or an outline) out of the body and fold its edge into the car. Returns the piece that was cut out, for s.patch().
    tidy: shut lines and seals of the body that run on into the opening are cut off there too."""
    q = shape.fine(-grow) if isinstance(shape, Shape) else ccw(shape); P, v = _view(T, q); L = np.array([v.uv(Vector(p)) for p in P])
    if tidy: clear(s, L, v)
    piece = fastcut(s, L, v, kw.pop('facing', .03)); E = np.roll(P, -1, 0) - P; ll = np.maximum(1e-12, (E * E).sum(1))
    def near(co):
        c = np.array(co[:]); t = np.clip(((c - P) * E).sum(1) / ll, 0, 1); return np.min(np.linalg.norm(P + E * t[:, None] - c, axis=1)) < .005
    for loop, closed in s.rims(near):
        if len(loop) > 3: lip(loop, s, depth, slot, col, roll, inward, closed, **{'name': 'lips', **kw})
    return piece


def fastcut(s, outline, view, facing=.05, where=None, keep=False):
    """Does what Skin.cut in carkit does, many times faster on a fine skin: the faces the outline runs through are lifted out into a small mesh, cut there
    and put back (every Blender operation walks through the whole mesh it is used on)."""
    L = np.asarray(outline, float); lo, hi = L.min(0) - .002, L.max(0) + .002; bm = s.bm; uv = lambda v: view.uv(v.co); d = view.d; inner = []; E = np.roll(L, -1, 0)
    big = max(.12, 2.5 * max(e.calc_length() for e in list(bm.edges)[::97])); ou, ov, vu, vv = view.o.dot(view.u), view.o.dot(view.v), view.u, view.v; a0, a1, b0, b1 = lo[0] - big + ou, hi[0] + big + ou, lo[1] - big + ov, hi[1] + big + ov
    for f in bm.faces:
        p = f.loops[0].vert.co
        if not (a0 < p.dot(vu) < a1 and b0 < p.dot(vv) < b1) or -f.normal.dot(d) < facing: continue
        q = [uv(v) for v in f.verts]; x = [a[0] for a in q]; y = [a[1] for a in q]
        if max(x) < lo[0] or min(x) > hi[0] or max(y) < lo[1] or min(y) > hi[1]: continue
        c = f.calc_center_median()
        if (where and not where(c)) or (view.only and not view.only(c)): continue
        inner.append((f, min(x), max(x), min(y), max(y)))
    if not inner: return [], []
    B = np.array([q[1:] for q in inner]); near = np.zeros(len(B), bool)
    for a, b in zip(L, E): near |= (B[:, 1] >= min(a[0], b[0]) - 1e-6) & (B[:, 0] <= max(a[0], b[0]) + 1e-6) & (B[:, 3] >= min(a[1], b[1]) - 1e-6) & (B[:, 2] <= max(a[1], b[1]) + 1e-6)
    edge = [q[0] for q, n in zip(inner, near) if n]; rest = [q[0] for q, n in zip(inner, near) if not n]; around = {f: 0 for e in edge for v in e.verts for f in v.link_faces}  # with their neighbours, so that new corners on shared edges reach them too
    sm = bmesh.new(); tag = sm.faces.layers.int.new('tag'); there, back_, live = {}, {}, {}; lay = s.tag; new = {}
    for f in around:
        for v in f.verts:
            if v not in there: there[v] = sm.verts.new(v.co)
        g = sm.faces.new([there[v] for v in f.verts]); g[tag] = f[lay] if lay else 0; new[f] = g
    back_ = {b: a for a, b in there.items()}; rest = [new.get(f, f) for f in rest]
    for (f, *k), n in zip(inner, near):
        if n: live[new[f]] = tuple(k)
    for a, b in zip(L, E):
        e = b - a; l = math.hypot(*e)
        if l < 1e-7: continue
        nx, ny = -e[1] / l, e[0] / l; x0, x1, y0, y1 = min(a[0], b[0]) - 1e-6, max(a[0], b[0]) + 1e-6, min(a[1], b[1]) - 1e-6, max(a[1], b[1]) + 1e-6; hit = []
        for f in [f for f, k in live.items() if k[1] >= x0 and k[0] <= x1 and k[3] >= y0 and k[2] <= y1]:
            q = [uv(v) for v in f.verts]; h = [(p[0] - a[0]) * nx + (p[1] - a[1]) * ny for p in q]
            if max(h) > 1e-6 and min(h) < -1e-6: hit.append(f)
        if not hit: continue
        r = bmesh.ops.bisect_plane(sm, geom=list({v for f in hit for v in f.verts}) + list({x for f in hit for x in f.edges}) + hit, dist=1e-6, plane_co=view.at(a), plane_no=view.u * nx + view.v * ny)
        for f in hit: live.pop(f, None)
        for f in hit + [g for g in r['geom'] if isinstance(g, bmesh.types.BMFace)]:
            if f.is_valid: q = [uv(v) for v in f.verts]; x = [p[0] for p in q]; y = [p[1] for p in q]; live[f] = (min(x), max(x), min(y), max(y))
    fs = [f for f in live if f.is_valid] + rest; k = within(L, np.array([view.uv(f.calc_center_median()) for f in fs])); gone = {f for f, a in zip(fs, k) if a}; idx, V, F = {}, [], []
    for f in gone:
        for v in f.verts:
            c = there.get(v, v)
            if c not in idx: idx[c] = len(V); V.append(v.co.copy())
        F.append([idx[there.get(v, v)] for v in f.verts])
    if keep: gone = set()
    mine = set(new.values()); far = {f for f in rest if f not in mine}; bmesh.ops.delete(bm, geom=list(around) + [f for f in gone if f in far], context='FACES'); put = {}
    for g in sm.faces:
        if g in gone: continue
        for v in g.verts:
            if v not in put: o = back_.get(v); put[v] = o if o is not None and o.is_valid else bm.verts.new(v.co)
        try: f = bm.faces.new([put[v] for v in g.verts])
        except ValueError: continue
        f.normal_update()
        if lay: f[lay] = g[tag]
    sm.free(); return V, F


def clear(s, L, v, reach=.045, keep=()):
    """Cut everything the body has laid within an outline (shut lines, seals) off along it."""
    lo, hi = L.min(0), L.max(0); o, u_, v_, d = (np.array(a) for a in (v.o, v.u, v.v, v.d))
    for p in list(Part.all):
        if not len(p.F) or p.name in keep or p.slot in ('lens', 'glass'): continue
        q = p.V - o; uv = np.stack([q @ u_, q @ v_], 1); near = (uv > lo - .001).all(1) & (uv < hi + .001).all(1)
        if not near.any(): continue
        hit = [i for i, f in enumerate(p.F) if (uv[list(f)].max(0) > lo).all() and (uv[list(f)].min(0) < hi).all() and v.only(Vector(p.V[f[0]])) and (s.near(p.V[f[0]]) - Vector(p.V[f[0]])).length < reach]
        if not hit: continue
        V = np.concatenate([uv, (q @ d)[:, None]], 1); W, F = clip(V, [p.F[i] for i in hit], [L], outside=True); drop = set(hit); used = sorted({j for i in hit for j in p.F[i]}); p.F = [f for i, f in enumerate(p.F) if i not in drop]
        if len(F): k = np.array(used)[np.argmin(((W[:, None] - V[used][None]) ** 2).sum(2), 1)]; Part(W @ np.stack([u_, v_, d]) + o, F, p.slot, p.C[k].copy(), group=p.group, smooth=p.smooth, name=p.name, N=None if p.N is None else p.N[k].copy(), ao=p.ao)


def clip(V, F, loops, outside=False):
    """Keep what lies within an outline (the first of loops) and outside the others, looking along the third coordinate. outside: the other way round."""
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in V]
    for f in F:
        try: bm.faces.new([vs[i] for i in f])
        except ValueError: pass
    lo, hi = np.asarray(V)[:, :2].min(0), np.asarray(V)[:, :2].max(0)
    for L in loops:
        L = np.asarray(L, float)
        for a, b in zip(L, np.roll(L, -1, 0)):
            x0, x1, y0, y1 = min(a[0], b[0]) - 1e-6, max(a[0], b[0]) + 1e-6, min(a[1], b[1]) - 1e-6, max(a[1], b[1]) + 1e-6
            if x1 < lo[0] or x0 > hi[0] or y1 < lo[1] or y0 > hi[1] or np.linalg.norm(b - a) < 1e-8: continue
            e = b - a; g = []
            for f in bm.faces:
                q = [v.co for v in f.verts]
                if max(p.x for p in q) < x0 or min(p.x for p in q) > x1 or max(p.y for p in q) < y0 or min(p.y for p in q) > y1: continue
                g.append(f)
            if g: bmesh.ops.bisect_plane(bm, geom=list({v for f in g for v in f.verts}) + list({x for f in g for x in f.edges}) + g, dist=1e-6, plane_co=(a[0], a[1], 0), plane_no=(e[1], -e[0], 0))
    fs = list(bm.faces); C = np.array([f.calc_center_median()[:2] for f in fs]) if fs else np.zeros((0, 2)); k = within(loops[0], C)
    for L in loops[1:]: k &= ~within(L, C)
    if outside: k = ~k
    bmesh.ops.delete(bm, geom=[f for f, a in zip(fs, k) if not a], context='FACES'); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.verts.index_update(); bm.verts.ensure_lookup_table()
    V = np.array([v.co[:] for v in bm.verts]).reshape(-1, 3); F = [tuple(v.index for v in f.verts) for f in bm.faces]; bm.free(); return V, F


def lattice(loops, cell, A, B, at=(0, 0)):
    """Places of a repeated cell over an outline: those that fit whole, and those the edge runs through."""
    L = [np.asarray(q, float) for q in loops]; cell = np.asarray(cell, float); big = np.abs(cell).max(0); lo, hi = L[0].min(0) - big, L[0].max(0) + big; G = np.linalg.inv(np.array([A, B], float).T)
    c = np.array([G @ (np.array(p) - at) for p in ((lo[0], lo[1]), (hi[0], lo[1]), (lo[0], hi[1]), (hi[0], hi[1]))]); i, j = np.meshgrid(np.arange(math.floor(c[:, 0].min()), math.ceil(c[:, 0].max()) + 1), np.arange(math.floor(c[:, 1].min()), math.ceil(c[:, 1].max()) + 1), indexing='ij')
    C = np.stack([i.ravel(), j.ravel()], 1) @ np.array([A, B], float) + at; C = C[((C > lo) & (C < hi)).all(1)]; q = np.concatenate([C[:, None] + cell[None], C[:, None]], 1); k = within(L[0], q)
    for h in L[1:]: k &= ~within(h, q)
    full = k.all(1); some = k.any(1)
    for h in L:  # corners of the outline that poke into a cell
        r = h[None] - C[:, None]; poke = ((np.abs(r) < big * .98).all(2) & within(cell, r)).any(1); full &= ~poke; some |= poke
    return C[full], C[some & ~full]


def panel(T, outline, d, slot, col, holes=(), step=None, true=True, cell=None, at=None, **kw):
    """A skin over any outline that follows the car's curves d proud of the paint, holes left out. true: it reflects like the paint would.
    cell: width and height of its squares, at: the middle of one of them."""
    if S.LEVEL == 0 and 0 <= d < .004 and slot != 'lens' and not isinstance(T, Flat): d += .0032  # the light body's flat faces stand up to 3 mm above its curve
    o = outline.fine() if isinstance(outline, Shape) else ccw(outline); hs = [h.fine() if isinstance(h, Shape) else np.asarray(h, float) for h in holes]; step = step or (S.pick(.035, .025, .014) if abs(d) < .003 else S.pick(.12, .035, .014)); cell = cell or (step, step); e = np.array([(-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)]) * cell
    full, some = lattice([o] + hs, e, (cell[0], 0), (0, cell[1]), o.mean(0) * .999 if at is None else at); F = [tuple(range(4 * i, 4 * i + 4)) for i in range(len(full))]; V = (full[:, None] + e[None]).reshape(-1, 2)
    if len(some):
        W, G = clip(np.concatenate([(some[:, None] + e[None]).reshape(-1, 2), np.zeros((len(some) * 4, 1))], 1), [tuple(range(4 * i, 4 * i + 4)) for i in range(len(some))], [o] + hs); F += [tuple(j + len(V) for j in f) for f in G]; V = np.concatenate([V, W[:, :2]])
    if not len(F): return None
    _, i, inv = np.unique(np.round(V, 6), axis=0, return_index=True, return_inverse=True); V = V[i]; inv = inv.ravel(); G = []
    for f in F:
        q = [int(inv[j]) for j in f]; q = [a for n, a in enumerate(q) if a != q[n - 1]]
        if len(q) > 2 and len(set(q)) == len(q): G.append(tuple(q) if signed(V[q]) > 0 else tuple(q[::-1]))
    return T.part(np.concatenate([V, np.full((len(V), 1), d)], 1), G, slot, col, **{'smooth': 60, 'N': T.normals(V[:, 0], V[:, 1]) if true else None, **kw})


def across(shape, grow=.0):
    """The left half of a shape that lies across the middle, a little over the centre line: what build() has to cut when middle() makes the parts in it."""
    q = shape.fine(-grow) if isinstance(shape, Shape) else ccw(shape); q = q[q[:, 0] > 1e-6]; q = np.roll(q, -int(np.argmin(np.arctan2(q[:, 1] - q[:, 1].mean(), q[:, 0]))), 0); lo, hi = q[np.argmin(q[:, 1] + q[:, 0] * .01)], q[np.argmax(q[:, 1] - q[:, 0] * .01)]; return np.concatenate([[(-.04, lo[1])], q, [(-.04, hi[1])]])


def _res(): return S.pick(2, 4, 9), S.pick(.14, .040, .014)


def rolledcut(s, T, shape, tidy=True):
    """Step 1 of a rolled opening, in build(): the hole in the body. A shape that lies across the middle is cut as its left half."""
    q = shape.ring(0, *_res()); q = across(q) if q[:, 0].min() < -1e-6 and q[:, 0].max() > 1e-6 and T.crosses else q; P, v = _view(T, q); L = np.array([v.uv(Vector(p)) for p in P])
    if tidy: clear(s, L, v)
    return fastcut(s, L, v, .03)


def rolled(T, shape, roll=(.012, .014, .022), sink=.020, throat=.040, taper=.006, slot='paint', col=0xffffff, rim=.006, rimslot='gloss', rimcol=JET, deep=.030, name='rolled lip'):
    """Step 2 of a rolled opening: the car's own skin turns inwards round the whole outline and runs back into the body, so nothing stands on the surface. shape: where the
    skin begins to turn; roll: how wide the turn is along the (top, ends, bottom); sink: how deep the turn goes; throat: how far the painted wall reaches; taper: how much it closes
    in on the way; rim: width of the dark ledge at its end (None: none), whose wall goes `deep` further. Whole shape: call it from middle() if the shape lies across the middle, from build() if not.
    Returns the Shape of the clear hole at the end of the throat: put meshes, blades and ducts() in that, at d = -throat and deeper."""
    nc, st = _res(); A = shape.ring(0, nc, st); e = .010; D = (shape.ring(e, nc, st) - A) / e; n_ = side_of(A, True) * -1; n_ = n_ / np.maximum(1e-9, np.linalg.norm(n_, axis=1))[:, None]; up = n_[:, 1]
    R = roll[0] * np.maximum(0, -up) ** 2 + roll[2] * np.maximum(0, up) ** 2 + roll[1] * n_[:, 0] ** 2; sk = sink * np.clip(R / max(roll), .55, 1); N0 = T.normals(A[:, 0], A[:, 1]); B = A + D * .003; I = T.at(B[:, 0], B[:, 1], 0.0) - T.at(A[:, 0], A[:, 1], 0.0); I -= N0 * (I * N0).sum(1)[:, None]; I /= np.linalg.norm(I, axis=1)[:, None]
    m = len(A); V, N = [], []
    def row(t_, d, a, b): q = A + D * np.broadcast_to(t_, m)[:, None]; V.append(np.concatenate([q, np.broadcast_to(np.asarray(d, float), m)[:, None]], 1)); w = I * np.broadcast_to(a, m)[:, None] + N0 * np.broadcast_to(b, m)[:, None]; N.append(w / np.linalg.norm(w, axis=1)[:, None])
    row(-.0016, -.0007, 0.0, 1.0)
    for p in np.linspace(0, PI / 2, S.pick(3, 5, 12)): row(R * math.sin(p), -sk * (1 - math.cos(p)), sk * math.sin(p), R * math.cos(p))
    for f in np.linspace(0, 1, S.pick(2, 2, 4))[1:]: row(R + taper * f, -sk - (throat - sk) * f, np.maximum(throat - sk, 1e-4), taper)
    T.part(np.concatenate(V), quads(len(V), m, True), slot, col, N=np.concatenate(N), name=name, smooth=80); end = R + taper
    ringat = lambda t_, d: (A + D * np.broadcast_to(t_, m)[:, None], d)
    if rim: rows = [(-.0004, -throat + .0012), (.0002, -throat + .0020), (.0012, -throat + .0024), (rim - .0012, -throat + .0024), (rim - .0002, -throat + .0016), (rim, -throat), (rim + .001, -throat - deep)] if S.LEVEL == 2 else [(-.0004, -throat + .002), (rim, -throat + .002), (rim + .001, -throat - deep)]; T.rings([ringat(end + a, d) for a, d in rows], rimslot, rimcol, name='inner ledge', smooth=32)
    return Shape(ringat(end + (rim or 0), 0)[0], smooth=True)


def surround(T, shape, rows, slot, col, nc=None, step=None, **kw):
    """A frame round a Shape. rows: (how far in, how proud), from the outer edge inwards."""
    return T.rings([(shape.ring(t, nc, step), d) for t, d in rows], slot, col, **{'smooth': 32, 'name': 'frames', **kw})


def ribbon(T, path, prof, slot, col, closed=False, scale=None, caps=True, **kw):
    """Push an outline (across to the right of the way you go, proud) along a path drawn on the board."""
    P = np.asarray(path, float); Q = np.asarray(prof, float); n, m = len(P), len(Q); W = side_of(P, closed); k = np.ones(n) if scale is None else np.asarray(scale, float); A = P[:, None, :] + W[:, None, :] * (Q[None, :, :1] * k[:, None, None])
    V = T.at(A[..., 0], A[..., 1], np.broadcast_to(Q[None, :, 1], (n, m))).reshape(-1, 3); F = quads(n, m, True)
    if closed: F += [((n - 1) * m + j, (n - 1) * m + (j + 1) % m, (j + 1) % m, j) for j in range(m)]
    elif caps: F += [tuple(range(m))[::-1], tuple((n - 1) * m + j for j in range(m))]
    if not isinstance(col, int): col = np.tile(np.asarray(col, float), (n, 1))
    return outward(Part(V, F, slot, col, **{'smooth': 40, **kw}))


def bar(w, h, r=.0012, lift=0.0, n=None):
    """An outline for ribbon(): w wide, h high with rounded upper edges, standing on lift."""
    n = S.pick(1, 1, 3) if n is None else n; r = min(r, w * .49, h * .9); c = [(-w / 2, lift)]
    for i in range(n + 1): a = PI / 2 * i / n; c.append((-w / 2 + r - math.cos(a) * r, lift + h - r + math.sin(a) * r))
    for i in range(n + 1): a = PI / 2 * i / n; c.append((w / 2 - r + math.sin(a) * r, lift + h - r + math.cos(a) * r))
    return c + [(w / 2, lift)]


def slab(T, shape, d0, d1, slot, col, r=.0015, holes=(), **kw):
    """A panel with thickness on the car: its face at d1 with an edge rounded by r, its side down to d0."""
    k = S.pick(1, 2, 4); rows = [(0, d0), (0, d1 - r)] + [(r * (1 - math.cos(a)), d1 - r + r * math.sin(a)) for a in np.linspace(0, PI / 2, k + 1)[1:]]
    return Group([surround(T, shape, rows, slot, col, **{'smooth': 40, **kw}), panel(T, shape.ring(r), d1, slot, col, holes, **kw)])


# ================================================================================================ fasteners, words

def screw(M, r=.0042, col=STEEL, slot='metal'):
    """A button-head screw with a star recess, its head towards +z. Left out below the best level."""
    if S.LEVEL < 2: return
    n = sides(r); h = r * .52
    turned([(r * 1.35, 0), (r * 1.35, h * .22), (r * 1.2, h * .32), (r, h * .32), (r, h * .60), (r * .88, h * .88), (r * .64, h), (r * .44, h)], slot, col, M, n, name='screws')
    lathe([(r * .44, h), (r * .40, h * .3), (0, h * .3)], max(18, n), slot, 0x15161a, M, shape=lambda a: 1 + .16 * math.cos(6 * a), name='screws')


def hexbolt(M, r=.005, h=.004, col=STEEL, slot='metal'):
    """A hexagon bolt on a washer (a plain one at the driving level)."""
    if not S.LEVEL: return
    if S.LEVEL == 1: turned([(r * 1.3, 0), (r * 1.2, h), (0, h)], slot, col, M, 6, name='screws'); return
    turned([(r * 1.6, 0), (r * 1.6, h * .25), (r * 1.4, h * .32), (r, h * .32)], slot, col, M, 18, name='screws'); lathe([(r, h * .3), (r, h * .9), (r * .88, h), (0, h)], 6, slot, col, M, smooth=20, name='screws')


def word(txt, size, depth, slot, col, M=None, bold=0.0, space=1.0, shear=0.0, bevel=0.0, res=None, align='CENTER', font=INTER, **kw):
    """Flat lettering of cap height about .73 size, facing +z of M. bold thickens the strokes (share of size)."""
    cu = bpy.data.curves.new('txt', 'FONT'); cu.body, cu.size, cu.extrude, cu.offset = txt, size, depth / 2, bold * size; cu.align_x, cu.align_y, cu.resolution_u = align, 'CENTER', res or S.pick(1, 2, 4); cu.space_character, cu.shear = space, shear; cu.bevel_depth = bevel if S.LEVEL == 2 else 0; cu.bevel_resolution = 1
    if font and os.path.exists(font): cu.font = bpy.data.fonts.load(font, check_existing=True)
    return curve_part(cu, slot, col, M, **{'smooth': 30, 'name': 'letters', **kw})


def wordmark(T, u, v, txt, size, depth=.003, slot='metal', col=CHROME, lift=0.0, **kw):
    """Raised letters laid on the car's curve, reading right from outside. Call it from middle(), once for each side if it is not in the centre."""
    p = word(txt, size, depth, slot, col, None, **kw); p.V[:, 2] -= p.V[:, 2].min(); return T.bend(p, u, v, lift - .0004)


# ================================================================================================ grilles and meshes

def cellshape(kind, W, H):
    """Corners of a mesh cell and the two steps of its pattern."""
    if kind == 'hex': return [(W / 2, 0), (W / 4, H / 2), (-W / 4, H / 2), (-W / 2, 0), (-W / 4, -H / 2), (W / 4, -H / 2)], (.75 * W, .5 * H), (0, H)
    if kind == 'hexup': return [(0, H / 2), (-W / 2, H / 4), (-W / 2, -H / 4), (0, -H / 2), (W / 2, -H / 4), (W / 2, H / 4)], (W, 0), (W / 2, .75 * H)
    if kind == 'diamond': return [(W / 2, 0), (0, H / 2), (-W / 2, 0), (0, -H / 2)], (W / 2, H / 2), (0, H)
    if kind == 'brick': return [(W / 2, H / 2), (-W / 2, H / 2), (-W / 2, -H / 2), (W / 2, -H / 2)], (W, 0), (W / 2, H)
    return [(W / 2, H / 2), (-W / 2, H / 2), (-W / 2, -H / 2), (W / 2, -H / 2)], (W, 0), (0, H)


def honey(T, poly, W, H, front=-.010, deep=.020, web=.0024, kind='hex', col=0x181a20, dark=0x08090c, at=(0, 0), lift=.0030, close=.0040, tilt=0.0, corner=.17, floor=False, holes=(), slot='gloss', name='mesh'):
    """A mesh of real cells with rounded edges and walls that close in towards the back. kind: hex, hexup, diamond, brick, square; W, H: size of a cell;
    front: how proud its face is; deep: how far the walls go in; web: thickness; lift: the foot of each cell climbs, showing a shelf;
    tilt: brings the foot of each cell forward like scales; floor: close the cells. Cut off cleanly along poly (a Shape or an outline)."""
    L = poly.fine() if isinstance(poly, Shape) else ccw(poly); holes = [h.fine() if isinstance(h, Shape) else np.asarray(h, float) for h in holes]; hexa, A, B = cellshape(kind, W, H); hexa = np.array(hexa, float); fine = S.LEVEL == 2 and min(W, H) > .0125; nc, r = 2 if fine else 0, min(W, H) * corner
    if fine: rows = [(0, 0, 0, 1), (web * .42, 0, 0, 1), (web * .80, .0009, 0, 1), (web, .0036, lift * .10, 1), (web + close * .9, deep, lift, 0)]  # how far in, how deep, how far up, how much of the tilt
    elif S.LEVEL: rows = [(0, 0, 0, 1), (web * .7, .0002, 0, 1), (web + close, deep, lift, 0)]
    else: rows = [(0, 0, 0, 0), (web + close * .7, deep, lift, 0)]
    if tilt and S.LEVEL: rows = [(0, tilt * 1.05, 0, 0)] + rows
    R = []; lim = min(W, H) * .40
    for t, d, up, k in rows:
        t = min(t, lim); q = shrink(hexa, t)
        if nc:
            q = rounded(q, max(.0004, r - t * .3), nc)
            if t == 0: q = q.reshape(len(hexa), nc + 1, 2); q[:, 1:-1] = hexa[:, None]; q = q.reshape(-1, 2)
        R.append(np.concatenate([q + [0, up], (tilt * k * -q[:, 1] / (H / 2) - d)[:, None]], 1))
    R = np.array(R); a, m = R.shape[:2]; F = quads(a, m, True) + ([tuple((a - 1) * m + j for j in range(m))] if floor else []); full, some = lattice([L] + holes, hexa, A, B, at); R = R.reshape(-1, 3); V, G, n = [], [], 0
    if len(full):
        V = [(R[None] + np.concatenate([full, np.zeros((len(full), 1))], 1)[:, None]).reshape(-1, 3)]; f4 = np.array(quads(a, m, True)); n = len(V[0]); G = [tuple(q) for i in range(len(full)) for q in (f4 + i * a * m).tolist()]
        if floor: G += [tuple(i * a * m + (a - 1) * m + j for j in range(m)) for i in range(len(full))]
    for c in some:
        W_, F_ = clip(R + [c[0], c[1], 0], F, [L] + holes)
        if len(F_): V.append(W_); G += [tuple(j + n for j in f) for f in F_]; n += len(W_)
    if not V: return None
    V = np.concatenate(V); k = ease((-V[:, 2] - abs(tilt)) / deep * 1.15)[:, None]; return T.part(V + [0, 0, front], G, slot, lin(col) * (1 - k) + lin(dark) * k, smooth=34, name=name)


def spans(poly, p, e):
    """Where the line p + t e runs inside an outline: pairs of t."""
    L = np.asarray(poly, float); p, e = np.asarray(p, float), np.asarray(e, float); n = np.array([-e[1], e[0]]); h = (L - p) @ n; t = (L - p) @ e; out = []
    for i in range(len(L)):
        a, b = h[i - 1], h[i]
        if (a > 0) != (b > 0): out.append(t[i - 1] + (t[i] - t[i - 1]) * a / (a - b))
    out.sort(); return list(zip(out[::2], out[1::2]))


BLADE = [(-.5, -1.0), (.5, -1.0), (.42, -.30), (.24, -.06), (0, 0), (-.24, -.06), (-.42, -.30)]                       # rounded nose, straight back
FLAT = [(-.5, -1.0), (.5, -1.0), (.5, -.06), (.40, 0), (-.40, 0), (-.5, -.06)]
ROUND = [(.5 * math.cos(a), -.5 + .5 * math.sin(a)) for a in np.linspace(0, TAU, 12, endpoint=False)]


def slats(T, poly, places, w, deep, front=-.004, sect=BLADE, axis='h', lean=0.0, over=.003, slot='gloss', col=COAL, step=None, bow=0.0, **kw):
    """Blades (axis 'h') or upright bars ('v') right across an outline, one at each place (v or u). w thick, deep into the car, front: how proud
    their front edge is; lean: the back edge is higher (or further out) by lean; bow: the ends are that much higher than the middle;
    sect: BLADE, FLAT, ROUND or your own (across, depth)."""
    L = poly.fine() if isinstance(poly, Shape) else ccw(poly); q = np.array(sect if S.LEVEL == 2 else sect[::2] if len(sect) > 10 else [sect[0], sect[1], sect[len(sect) // 2 + 1]] if S.LEVEL == 0 else [sect[0], sect[1], sect[3], sect[-2]], float); q = ccw(q); step = step or S.pick(.12, .05, .018); out = Group()
    for c in places:
        for a, b in spans(L, (0, c) if axis == 'h' else (c, 0), (1, 0) if axis == 'h' else (0, 1)):
            if b - a < .004: continue
            t = np.linspace(a - over, b + over, max(2, int((b - a) / step) + 1)); x = c + q[:, 0] * w - q[:, 1] * lean; X = np.broadcast_to(x, (len(t), len(q))) + bow * ((2 * (t - (a + b) / 2) / (b - a)) ** 2)[:, None]; D = np.broadcast_to(front + q[:, 1] * deep, X.shape); t_ = np.broadcast_to(t[:, None], X.shape)
            out.append(solid(T.at(t_, X, D) if axis == 'h' else T.at(X, t_, D), slot, col, **{'name': 'slats', **kw}))
    return out


def wire(T, poly, pitch=.013, r=.0011, d=-.012, angles=(45, -45), slot='metal', col=0x8d939c, name='mesh', weave=True):
    """Woven wire mesh: every wire goes over one and under the next. Left out at the light level (put something dark behind it)."""
    if not S.LEVEL: return
    L = poly.fine() if isinstance(poly, Shape) else ccw(poly); c = (L.min(0) + L.max(0)) / 2; R = np.linalg.norm(L - c, axis=1).max(); m = S.pick(0, 3, 6); V, F = [], []; n0 = 0
    if S.LEVEL == 1: pitch *= 1.5; r *= 1.25
    for f, ang in enumerate(angles):
        e = np.array([math.cos(math.radians(ang)), math.sin(math.radians(ang))]); n = np.array([-e[1], e[0]])
        for k in range(-int(R / pitch) - 1, int(R / pitch) + 2):
            p = c + n * k * pitch
            for a, b in spans(L, p, e):
                if b - a < pitch * .3: continue
                t = np.linspace(a, b, max(2, int((b - a) / pitch * (4 if S.LEVEL == 2 and weave else .5)) + 1)); q = p + e * t[:, None]; h = d + (r * np.cos(PI * t / pitch + PI * (k + f)) if weave and S.LEVEL == 2 else np.full(len(t), r * (1 - 2 * f))); an = np.arange(m) * TAU / m
                A = q[:, None] + n * (np.cos(an) * r)[None, :, None]; D = h[:, None] + np.sin(an)[None] * r; V.append(np.concatenate([A, D[..., None]], 2).reshape(-1, 3)); F += [tuple(i + n0 for i in g) for g in quads(len(t), m, True)]; n0 += len(t) * m
    if V: return T.part(np.concatenate(V), F, slot, col, name=name, smooth=70)


def duct(T, shape, d0, d1, narrow=.02, col=SHADE, back=True, slot='trim'):
    """A dark tunnel behind an opening, from d0 (its mouth) to d1 (its end), closed at the end."""
    k = (S.pick(1, 2, 3), S.pick(.2, .08, .04)); surround(T, shape, [(0, d0), (min(.004, narrow * .5), d0 + (d1 - d0) * .3), (narrow, d1)], slot, col, *k, name='duct')
    if back: panel(T, shape.ring(narrow * .98, *k), d1, slot, col, step=S.pick(.3, .15, .08), true=False, name='duct')


def core(M, w, h, tube=.0105, pleat=.0052, deep=.0032, col=FIN, bars=0x9aa0a9, name='radiator', finslot='metal'):
    """A radiator or oil cooler seen from the front (it faces +z of M, its middle at the origin): flat tubes across, folded fins between."""
    if not S.LEVEL: stack([(rrect(w / 2, h / 2, .001, 1), 0)], finslot, 0x3a3e46 if finslot == 'metal' else dim(col, .80), M, cap=True, name=name); return
    if S.LEVEL == 1: tube, pleat = tube * 1.7, pleat * 2.3
    n = max(2, int(round(h / tube))); p = h / n; g = .0011; m = int(w / pleat) * 2 + 1; x = np.linspace(-w / 2, w / 2, m); z = np.where(np.arange(m) % 2, -deep, 0.0); V, F = [], []
    for i in range(n):
        y0 = -h / 2 + i * p + g; k = len(V)
        for y in (y0, y0 + p - 2 * g): V += [(a, y, b) for a, b in zip(x, z)]
        F += [(k + j, k + j + 1, k + m + j + 1, k + m + j) for j in range(m - 1)]
    Part(V, F, finslot, col, smooth=20, name=name).move(M); V, F = [], []
    for i in range(n + 1):
        y = -h / 2 + i * p; k = len(V)
        for s_ in (-1, 1): V += [(s_ * w / 2, y - g, -deep), (s_ * w / 2, y - g, .0012), (s_ * w / 2, y, .0020), (s_ * w / 2, y + g, .0012), (s_ * w / 2, y + g, -deep)]
        F += [(k + j, k + 5 + j, k + 6 + j, k + 1 + j) for j in range(4)]
    Part(V, F, 'metal', bars, smooth=30, name=name).move(M)


def clamp(at, along, r, w=.0085, col=STEEL):
    """A hose clamp round a pipe, with its worm screw."""
    z = Vector(along).normalized(); x = z.orthogonal().normalized(); M = frame(at, x, z.cross(x)); turned([(r, -w / 2), (r + .0012, -w / 2 + .0004), (r + .0012, w / 2 - .0004), (r, w / 2)], 'metal', col, M, name='clamps')
    if S.LEVEL == 2: box((r + .0045, 0, 0), (.008, .016, w * 1.1), 'metal', col, r=.0012, M=M, name='clamps'); screw(spin(shift(M, r + .0045, .0082, 0), rx=-PI / 2), .0030)


def intercooler(M, w, h, deep=.055, tank=.075, words='', wordcol=0xe9ecf0, pipe=.030, pipes=True, col=0x9da3ac, name='intercooler', exit='up', hose=0x17181c, fins=0xb7bdc6, finslot='metal', wordsize=.50):
    """A front-mounted intercooler facing +z of M: bar-and-plate core, cast end tanks with weld seams, pipes leaving upwards behind them with rubber
    joints and clamps, painted words across the core. exit: 'up' behind the tanks or 'side': out of the tanks' ends, in full view, and back into the car; fins, finslot:
    in a dark mouth light grey 'trim' reads better than 'metal', which has nothing to reflect there."""
    c = w - 2 * tank; core(M, c, h, S.pick(0, .0115, .0150), S.pick(0, .0052, .0060), .0050, fins, 0xb7bdc6, name, finslot)
    if not S.LEVEL:
        for sg in (-1, 1): box((sg * (w - tank) / 2, 0, -deep / 2), (tank, h, deep), 'metal', col, r=0, M=M, name=name)
        if words: word(words, h * wordsize, .0004, 'trim', wordcol, shift(M, 0, 0, .0026), bold=.02, space=1.15, name=name)
        return
    k = S.pick(0, 3, 9)
    for sy in (-1, 1): box((0, sy * (h / 2 + .0025), -deep / 2 + .001), (c + .004, .005, deep + .004), 'metal', col, r=.0012, seg=1, M=M, name=name)
    for sg in (-1, 1):  # tanks: a loft from the core's end to a rounded, lower outer end
        V = []
        for f in np.linspace(0, 1, k):
            hh = h / 2 * (1 - .24 * f ** 2.2) + .004; dd = deep / 2 * (1 - .10 * f ** 2) + .003; e = 1 if f < .99 else .74; q = lobe(dd * e, hh * (1 if f < .99 else .88), 6 - 2 * f, S.pick(4, 12, 32)); V.append(np.stack([np.full(len(q), sg * (c / 2 + tank * f)), q[:, 1], q[:, 0] - deep / 2], 1))
        solid(V, 'metal', col, name=name, smooth=50).move(M)
        for f in (.02, .10)[:S.LEVEL]: q = lobe(deep / 2 + .0042, h / 2 + .0055, 6, S.pick(4, 12, 40)); sweep(np.stack([np.full(len(q), sg * (c / 2 + tank * f)), q[:, 1], q[:, 0] - deep / 2], 1), circle(.0024, S.pick(3, 4, 7)), 'metal', 0xc4c9d1, closed=True, name=name, up=(1, 0, 0)).move(M)
        if pipes:
            a = Vector((sg * (w / 2 - tank * .45), h * .30, -deep * .55)); P = spline([a, a + Vector((sg * .022, h * .18 + .015, -.012)), a + Vector((sg * .034, h * .30 + .055, -.055)), a + Vector((sg * .030, h * .32 + .080, -.150))], S.pick(1, 3, 9)) if exit == 'up' else spline([Vector((sg * (w / 2 - .012), 0, -deep / 2)), Vector((sg * (w / 2 + .030), .002, -deep / 2)), Vector((sg * (w / 2 + .062), .006, -deep / 2 - .018)), Vector((sg * (w / 2 + .080), .010, -deep / 2 - .062)), Vector((sg * (w / 2 + .084), .014, -deep / 2 - .150))], S.pick(1, 3, 8)); tube(P, pipe, 'metal', 0xb4bac3, n=sides(pipe), name=name).move(M)
            i = len(P) // 3; Q = P[i:i + max(3, len(P) // 3)]; tube(Q, pipe + .0035, 'trim', hose, n=sides(pipe), name='hoses').move(M)
            for p, q in ((Q[0], Q[1]), (Q[-1], Q[-2])): e = Vector(M @ Vector(p)); f = Vector(M @ Vector(q)); clamp(e + (f - e) * .4, f - e, pipe + .0036)
    if words: word(words, h * wordsize, .0004, 'trim', wordcol, shift(M, 0, 0, .0026), bold=.02, space=1.15, name=name)
    if S.LEVEL == 2:
        for sg in (-1, 1):
            for sy in (-1, 1): M_ = shift(M, sg * (c / 2 - .03), sy * (h / 2 + .011), -.010); box((0, 0, 0), (.026, .016, .004), 'metal', 0x6d737c, r=.0012, seg=1, M=M_, name=name); hexbolt(shift(M_, 0, sy * .002, .002), .0042, .0040)


# ================================================================================================ lamps: housings

def lampbox(s, T, shape, deep=.055, wall=0x0f1115, floor=0x0a0b0e, cover=0xdfe8f2, lift=.0004, band=.0050, edge=0x0c0d11, rib=True, cut=True, slot='gloss', name='lamp housing'):
    """A lamp let into the body: opening, rubber seal, the black printed edge of the glass, stepped and ribbed walls, a floor, and a clear cover that follows
    the car's skin (cover=None: open). Put projectors, modules and light lines into it, between d = -deep and d = -.004."""
    if cut: opening(s, T, shape, depth=.010, roll=.0020, name='lamp seal')
    f = lambda rows, sl, col, **kw: surround(T, shape, rows, sl, col, **{'name': name, **kw}); b = band
    if S.LEVEL == 2:
        f([(-.0008, -.0020), (-.0005, -.0004), (.0005, .0000), (.0014, -.0006), (.0019, -.0022)], 'trim', 0x101114, name='lamp seal')
        f([(.0018, -.0022), (b, -.0024), (b + .0004, -.0034), (b + .0004, -.0080), (b + .0014, -.0092), (b + .0036, -.0094), (b + .0044, -.0104)], slot, edge)
        if rib and not shape.smooth:
            A, B = (shape.ring(b + t, 6, .0022) for t in (.0044, .0050)); w = np.where(np.arange(len(A)) % 3 == 0, .0008, 0.0)[:, None]; A, B = A - side_of(A, True) * w, B - side_of(B, True) * w; T.rings([(A, -.0104), (B, -.0104 - min(.0140, deep * .3))], slot, 0x1a1d23, smooth=20, name=name)
        else: f([(b + .0044, -.0104), (b + .0050, -.0104 - min(.0140, deep * .3))], slot, 0x1a1d23)
        k = -.0104 - min(.0140, deep * .3); f([(b + .0050, k), (b + .0078, k - .0004), (b + .0088, k - .0014), (b + .0094, -deep)], slot, wall)
    elif S.LEVEL: f([(0, -.0018), (b, -.0026)], 'trim', JET, name='lamp seal'); f([(b, -.0026), (b + .0004, -.0090), (b + .0050, -.0100), (b + .0090, -deep)], slot, wall)
    else: f([(0, -.0018), (b, -.0026), (b + .0090, -deep)], slot, wall)
    panel(T, shape.ring(b + .0088), -deep, 'trim', floor, step=S.pick(.2, .08, .03), true=False, name=name)
    if cover is not None: glasscover(T, shape, lift, cover)


def glasscover(T, shape, lift=.0004, col=0xdfe8f2, inset=.0006):
    """A clear cover that follows the car's skin over an outline; col: its tint (dark, such as 0x39424c or 0x5a2a30, over dark lamps: a light one looks like haze)."""
    return panel(T, shape.ring(inset, S.pick(2, 4, 8), S.pick(.05, .022, .012)), lift, 'lens', col, step=S.pick(.12, .035, .012), name='lens')


def ledge(T, path, w, d, h, col=0x1a1d23, slot='gloss', steps=0, **kw):
    """A shelf inside a lamp along a path: w wide, its top at d + h. steps: fine grooves along it (best level)."""
    if steps and S.LEVEL == 2:
        x = np.linspace(-w / 2, w / 2, steps * 2 + 1); prof = [(-w / 2, d)] + [(a, d + h - (.0011 if i % 2 else 0)) for i, a in enumerate(x)] + [(w / 2, d)]
    else: prof = bar(w, h, min(.0014, h * .4), d)
    return ribbon(T, path, prof, slot, col, **{'name': 'lamp housing', 'smooth': 28, **kw})


# ================================================================================================ lamps: units

def eye(M, r, dome, col=ICE, rim=0x1a2740, slot='head', name='lens'):
    """A glass ball with light behind it: white in the middle (a little below it), fading to dark blue glass at the edge, under a clear dome."""
    n = sides(r); k = S.pick(2, 4, 9); F, V, C = [], [], []; c0, c1 = lin(col), lin(rim)
    for i in range(k + 1):
        f = 1 - (i / k) ** 1.1; V += [(math.cos(t) * r * f, math.sin(t) * r * f, dome * (1 - f * f)) for t in np.linspace(0, TAU, n, endpoint=False)]
    V = np.array(V); g = np.linalg.norm((V[:, :2] - [0, -.12 * r]) / r, axis=1); w = ease((.86 - g) / .58)[:, None]; w = w * np.where(V[:, 1:2] > .12 * r, .72, 1.0); C = c0 * w + c1 * (1 - w)
    p = Part(V, quads(k + 1, n, True), slot, C, name='lit', smooth=80); clean(p); p.move(M)
    if S.LEVEL: turned([(r * f, dome * 1.0 * (1 - f * f) + .0011) for f in (np.linspace(1, 0, S.pick(0, 4, 9)))], 'lens', 0xdfe8f2, M, n, smooth=80, name=name)


def projector(M, r, deep=.075, halo='ring', ratio=.60, col=ICE, bezel=0x14161b, cone=0x20242b, trim=0xb8bfca, rimslot='gloss', halocol=None, fins=True):
    """A round projector lamp of radius r looking along +z: barrel, bezel, a ring of light (halo: ring, dots, half or None), a grooved cone, a bright
    ring and the glass ball (ratio: its share of r). It stands out to about z = r * .12."""
    n = sides(r); b = S.LEVEL == 2; q = r * ratio; hc = halocol or col; i0 = .80 if halo else .92
    turned([(r * .88, -deep), (r * .96, -deep * .86), (r, -.014), (r, -.0024), (r * .985, -.0006), (r * .955, .0002), (r * .930, -.0008), (r * .922, -.0050)] if b else [(r * .94, -deep), (r, -.002), (r * .955, .0002), (r * .922, -.005)][1 if S.LEVEL == 0 else 0:], rimslot, bezel, M, n, name='projector')
    if halo:  # a light guide: bright on top, blue towards its feet
        z = -.0040; w = [(.920, 0), (.905, .0030), (.880, .0046), (.860, .0050), (.840, .0046), (.815, .0030), (.800, 0)] if b else [(.92, 0), (.86, .0048), (.80, 0)]; rows = [(r * a, z + h) for a, h in w]; cols = ([EDGE, SOFT if hc == ICE else hc] + [hc] * 3 + [SOFT if hc == ICE else hc, EDGE]) if b and hc == ICE else hc
        if halo == 'half': lathe(rows, n, 'head', cols if isinstance(cols, int) else np.repeat(tint(cols), n + 1, 0), M, arc=PI * 1.16, a0=-PI * .08, name='halo')
        elif halo == 'dots' and S.LEVEL:
            k = S.pick(0, 16, int(np.clip(r * 700, 24, 48))); turned([(r * .922, z - .002), (r * .80, z - .002)], 'gloss', 0x0c0d11, M, n, name='projector')
            for i in range(k): t = TAU * (i + .5) / k; lathe([(r * .052, -.002), (r * .046, .0018), (r * .026, .0034), (0, .0040)] if b else [(r * .052, -.002), (0, .003)], S.pick(4, 5, 10), 'head', hc, shift(M, math.cos(t) * r * .861, math.sin(t) * r * .861, z), name='halo', smooth=60)
        else: turned(rows, 'head', cols, M, n, name='halo')
    # the cone: grooves like a record, then the bright ring that holds the glass
    z1 = -r * .34; a0, a1 = r * i0, q * 1.13; k = S.pick(1, 2, 7); rows = [(a0, -.0052)]
    for i in range(k): f0, f1 = i / k, (i + 1) / k; rows += [(a0 + (a1 - a0) * (f0 + .8 / k), -.0052 + (z1 + .0052) * f0 - .0008), (a0 + (a1 - a0) * f1, -.0052 + (z1 + .0052) * f1)] if b else [(a0 + (a1 - a0) * f1, -.0052 + (z1 + .0052) * f1)]
    turned(rows, 'gloss', cone, M, n, name='projector', smooth=22)
    if S.LEVEL: turned([(q * 1.13, z1), (q * 1.12, z1 + r * .10), (q * 1.08, z1 + r * .125), (q * 1.02, z1 + r * .115), (q * .995, z1 + r * .06)] if b else [(q * 1.13, z1), (q * 1.08, z1 + r * .12), (q * .99, z1 + r * .06)], 'metal', trim, M, n, name='projector')
    eye(shift(M, 0, 0, z1 + r * .06), q, q * .52, col)
    if b and fins:
        for i in range(7): z = -deep * (.50 + .07 * i); turned([(r * .97, z), (r * 1.10, z), (r * 1.10, z - .0011), (r * .97, z - .0011)], 'metal', 0x4b515b, M, 30, name='heatsink')
        for i in range(3): t = PI / 2 + i * TAU / 3 + .5; e = shift(M, math.cos(t) * r * 1.06, math.sin(t) * r * 1.06, -.006); turned([(r * .12, -.012), (r * .12, 0), (r * .10, .0012), (0, .0012)], 'gloss', bezel, e, 16, name='projector'); screw(shift(e, 0, 0, .0012), r * .055)


def fluted(M, outline, dome=.010, pitch=.0060, rows=9, amp=.0008, slot='lens', col=0xe6edf5, name='lens', z=0.0, warp=None):
    """Pressed glass: a gently domed pane with upright flutes in blocks, over any outline (in x, y of M)."""
    o = outline.fine() if isinstance(outline, Shape) else ccw(outline); lo, hi = o.min(0), o.max(0); c, h = (lo + hi) / 2, (hi - lo) / 2; k = S.pick(1, 2, 4); w = (pitch if S.LEVEL == 2 else max(pitch * 2, h[0] / 7)) / k; hh = h[1] * 2 / S.pick(3, 5, rows * 2)
    p = panel(Flat(), o, 0, slot, col, cell=(w, hh), at=c, true=False, name=name, smooth=60); x, y = p.V[:, 0] - c[0], p.V[:, 1] - c[1]; g = (x / h[0]) ** 2 + (y / h[1]) ** 2; f = np.abs(np.sin(PI * (x + w * k / 2) / (w * k))) if k > 1 else 0 * x; e = np.clip((1 - g) * 8, 0, 1)
    p.V[:, 2] = z + dome * (1 - g * .5 - np.clip(g, 0, 2) ** 2 * .5) + amp * f * e; return p.move(M)


def sealed(M, r, col=WARM, rim='metal', rimcol=CHROME, deep=None, flutes=.0062, dome=None, ring=False, screws=3, cap=True):
    """A round sealed-beam lamp: polished retaining ring with notches and screws, a bowl, the bulb behind its little cap, pressed fluted glass.
    ring: a light guide round the glass as well."""
    n = sides(r); b = S.LEVEL == 2; deep = deep or r * .62; dome = dome or r * .16; q = r * .90
    turned([(r * .97, -deep * .6), (r * 1.0, -.010), (r * 1.0, .0010), (r * .990, .0032), (r * .965, .0044), (r * .935, .0040), (r * .912, .0022), (r * .902, -.0020)] if b else [(r, -.012), (r, .001), (r * .96, .0044), (r * .905, -.001)], rim, rimcol, M, n, name='lamp rings')
    if ring: turned([(q, -.0016), (q * .985, .0010), (q * .955, .0020), (q * .925, .0010), (q * .91, -.0016)] if b else [(q, -.001), (q * .955, .0018), (q * .91, -.001)], 'head', col, M, n, name='halo'); q *= .915
    bowl = [(q, -.0020)] + [(q * f, -.0020 - (deep - .002) * (1 - f * f)) for f in (np.linspace(.94, .10, S.pick(2, 4, 12)))] + [(0, -deep)]; turned(bowl, 'metal', [0xe2e6ec if i < len(bowl) * .35 else 0x9aa2ae if i < len(bowl) * .7 else 0x555c68 for i in range(len(bowl))], M, n, name='reflector', smooth=60)
    turned([(q * .56 * f, -deep * .60 + deep * .16 * (1 - f * f)) for f in np.linspace(1, 0, S.pick(2, 3, 7))], 'head', [col if i > S.pick(0, 0, 1) else SOFT if col == ICE else 0xc79a62 for i in range(S.pick(2, 3, 7))], M, n, name='lit', smooth=80)
    if cap and S.LEVEL: turned([(q * .20, -deep * .46), (q * .20, -deep * .28), (q * .16, -deep * .20), (0, -deep * .17)], 'metal', 0xb4bac3, M, S.pick(0, 10, 28), name='reflector')
    if b:
        for i in range(2): x = (i * 2 - 1) * q * .30; tube([(x, -q * .05, -deep * .86), (x * .75, 0, -deep * .40)], .0010, 'metal', 0x9097a1, n=6, name='reflector').move(M)
    fluted(M, disc((0, 0), q * .998), dome, flutes, max(3, int(r * 90)), z=-.0012) if S.LEVEL else turned([(q, 0), (0, dome)], 'lens', 0xe6edf5, M, n, name='lens')
    if b:
        for i in range(screws): t = PI / 2 + TAU * (i + .5) / screws; e = shift(M, math.cos(t) * r * 1.045, math.sin(t) * r * 1.045, -.001); turned([(r * .085, -.008), (r * .085, 0), (r * .070, .0010), (0, .0010)], rim, rimcol, e, 18, name='lamp rings'); screw(shift(e, 0, 0, .0010), .0028)


def rectlamp(M, w, h, col=WARM, r=.010, rim='metal', rimcol=CHROME, deep=.045, flutes=.0068, dome=.004, split=0):
    """A rectangular sealed-beam lamp (half sizes w, h): frame, square bowl, lit middle, fluted glass. split: that many dark uprights divide it."""
    b = S.LEVEL == 2; o = Shape([(-w, -h), (w, -h), (w, h), (-w, h)], r); f = lambda t: o.ring(t); nr = len(f(0))
    stack([(f(t), z) for t, z in ([(0, -.014), (0, .0002), (.0008, .0022), (.0026, .0030), (.0044, .0022), (.0052, .0002), (.0054, -.0040)] if b else [(0, -.012), (.0004, .002), (.0044, .002), (.0054, -.004)])], rim, rimcol, M, name='lamp rings')
    k = S.pick(2, 3, 8); mid = f(.0054); stack([(mid * (1 - .62 * g ** 1.6), -.0040 - (deep - .004) * g ** .7) for g in np.linspace(0, 1, k)], 'metal', 0xc3c9d3, M, cap=True, name='reflector', smooth=45)
    stack([(mid * [.62 * g, .70 * g], -deep * .55 + .006 * (1 - g * g)) for g in np.linspace(1, .001, S.pick(2, 3, 6))], 'head', [SOFT if col == ICE else 0xc79a62] + [col] * (S.pick(2, 3, 6) - 1), M, name='lit', smooth=70)
    for i in range(split): x = -w + 2 * w * (i + 1) / (split + 1); box((x, 0, -deep * .35), (.0030, 2 * h - .010, deep * .62), 'gloss', 0x15171c, r=.0006, seg=1, M=M, name='reflector')
    fluted(M, o.ring(.0052, S.pick(1, 2, 6)), dome, flutes, max(2, int(h * 130)), z=-.0004)


def ledmodule(M, a, b=None, nx=3, ny=None, col=ICE, frame_=0x181b21, cup=0x9da6b4, fins=True, lens=True):
    """A rectangular LED module (half sizes a, b): bezel, a bright line, nx by ny reflector cells each with its chip, a pillow glass, heat sink and screws."""
    b = b or a; ny = ny or max(1, int(round(nx * b / a))); nc = S.pick(1, 2, 5); q = lambda t, r=.0045: rrect(a - t, b - t, max(.0008, r - t * .6), nc)
    if S.LEVEL == 0: nx, ny = 1 if a < b * 1.6 else 2, 1
    elif S.LEVEL == 1: nx, ny = max(1, (nx + 1) // 2) if nx > 2 else nx, max(1, (ny + 1) // 2) if ny > 2 else ny
    rows = [(.0014, -.0170), (0, -.0160), (0, -.0032), (.0007, -.0012), (.0019, 0), (.0029, 0), (.0036, -.0012), (.0040, -.0050)]; stack([(q(t), z) for t, z in (rows if S.LEVEL == 2 else rows[1::2] if S.LEVEL else rows[2::3])], 'gloss', frame_, M, name='module')
    if S.LEVEL == 2: stack([(q(t), z) for t, z in ((.0040, -.0036), (.0044, -.0024), (.0050, -.0024), (.0054, -.0040), (.0057, -.0066))], 'metal', 0xb4bbc6, M, name='module')
    w, h = (a - .0057) / nx, (b - .0057) / ny; m = min(w, h); deep = max(.004, m * .9)
    for i in range(nx):
        for j in range(ny):
            C = shift(M, (2 * i + 1 - nx) * w, (2 * j + 1 - ny) * h, -.0066); k3 = S.pick(1, 1, 3); rr = lambda k, e: rrect(w - m * (1 - k), h - m * (1 - k), m * e, k3); cups = [(1, .06, 0), (.93, .30, .04), (.78, .46, .36), (.56, .40, .74), (.42, .30, 1.0)]
            stack([(rr(k, e), -z * deep) for k, e, z in (cups if S.LEVEL == 2 else cups[::2])], 'metal', cup, C, cap=True, name='reflector')
            if S.LEVEL == 2: stack([(rr(.38, .08), -deep + .0002), (rr(.34, .08), -deep + .0012)], 'head', col, C, cap=True, name='lit')
            else: x, y = w - m * .55, h - m * .55; Part([(-x, -y, -deep * .8), (x, -y, -deep * .8), (x, y, -deep * .8), (-x, y, -deep * .8)], [(0, 1, 2, 3)], 'head', col, name='lit').move(C)
    if S.LEVEL and lens: t = [1, .97, .86, .68, .46, .22] if S.LEVEL == 2 else [1, .6]; stack([(q(.0050) * k, -.0034 + min(.0060, m * .8) * (1 - k ** 2.6)) for k in t], 'lens', 0xdfe8f2, M, cap=True, name='lens', smooth=80)
    if S.LEVEL == 2 and fins:
        box((0, 0, -.022), (a * 1.6, b * 1.6, .012), 'metal', 0x24272d, r=.002, seg=1, M=M, name='heatsink')
        for sy in (-1, 1): screw(shift(M, sy * (a - .0010) * .97, -sy * (b - .0010) * .97, .0001), .0016)


def dome(M, r, h, slot, col, n=None, name='leds'):
    return lathe([(r, 0), (r * .92, h * .5), (r * .6, h * .88), (0, h)] if S.LEVEL == 2 else [(r, 0), (r * .7, h * .8), (0, h)], n or S.pick(4, 5, 10), slot, col, M, smooth=60, name=name)


def along(path, n):
    """n points at even steps along a flat path, and its length."""
    P = np.asarray(path, float); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); t = np.linspace(0, L[-1], n); return np.stack([np.interp(t, L, P[:, i]) for i in range(P.shape[1])], 1), L[-1]


def lightline(T, path, w=.0070, d=-.010, h=.0040, style='guide', pitch=.012, gap=.14, slot='head', col=ICE, edge=None, channel=0x14161b, wide=None, taper=None, name='lit'):
    """A line of light along a path on the board. w: width, d: how proud its foot is, h: height. style: 'guide' an even rod; 'cells' separate windows,
    one every pitch, gap: the dark share between them; 'fins' thin upright blades. taper: width along it as a share of w, at even steps from start to end."""
    P, L = along(path, S.pick(8, 26, 90)); edge = edge or (EDGE if slot == 'head' else 0x9a0816); tw = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(taper)), taper) if taper is not None else np.ones(len(P)); wide = wide or w * .5 + .0026
    if channel is not None: ribbon(T, P, [(-wide, d - .0060), (-wide, d + h * .55), (-wide + .0008, d + h * .75), (-w / 2 - .0008, d + h * .70), (-w / 2 - .0006, d - .0008), (w / 2 + .0006, d - .0008), (w / 2 + .0008, d + h * .70), (wide - .0008, d + h * .75), (wide, d + h * .55), (wide, d - .0060)] if S.LEVEL == 2 else [(-wide, d - .004), (-wide, d + h * .6), (-w / 2, d - .0004), (w / 2, d - .0004), (wide, d + h * .6), (wide, d - .004)] if S.LEVEL else [(-wide, d - .001), (wide, d - .001), (0, d - .004)], 'gloss', channel, scale=tw, name='lamp housing', smooth=30)
    if style == 'guide' or S.LEVEL == 0:
        q = [(-.5, 0), (-.46, .55), (-.30, .90), (0, 1), (.30, .90), (.46, .55), (.5, 0)] if S.LEVEL == 2 else [(-.5, 0), (-.3, .9), (.3, .9), (.5, 0)] if S.LEVEL else [(-.5, .4), (.5, .4), (0, .3)]; m = len(q); p = ribbon(T, P, [(a * w, d + b * h) for a, b in q], slot, col, scale=tw, name=name, smooth=70)
        if S.LEVEL == 2: j = np.arange(len(p.V)) % m; p.C[(j == 0) | (j == m - 1)] = lin(edge)
        return p
    n = max(2, int(round(L / pitch))) if S.LEVEL == 2 else max(2, int(round(L / pitch / 1.8))); e = L / n; fill_ = (1 - gap) if style == 'cells' else .34; A, _ = along(path, n * 8 + 1); t = np.arange(n) * 8 + 4; T2 = np.gradient(A, axis=0); T2 /= np.linalg.norm(T2, axis=1)[:, None]; W = np.stack([T2[:, 1], -T2[:, 0]], 1); c, x, y = A[t], T2[t], W[t]; k = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(P)), tw)[:, None]
    hx, hy = e * fill_ / 2, w / 2; sq = np.array([(-1, 1), (1, 1), (1, -1), (-1, -1)], float); rows = [(1, 0, edge), (1, .72, col), (.80, 1, col)] if S.LEVEL == 2 else [(1, 0, col), (.9, 1, col)]; B = []
    for f, z, _ in rows:
        for a, b_ in sq: q = c + x * (a * (hx - min(hx, hy) * (1 - f))) + y * (b_ * k * (hy - min(hx, hy) * (1 - f))); B.append(np.concatenate([q, np.full((n, 1), d + z * h)], 1))
    B = np.stack(B, 1); m = len(rows); F = quads(m, 4, True) + [tuple((m - 1) * 4 + j for j in range(4))]; q = B.reshape(-1, 3); col_ = np.concatenate([np.repeat(tint([c_]), 4, 0) for _, _, c_ in rows]); FF = [tuple(i * m * 4 + j for j in f) for i in range(n) for f in F]
    if signed(B[0, :4, :2]) < 0: FF = [f[::-1] for f in FF]
    return T.part(q, FF, slot, np.tile(col_, (n, 1)), name=name, smooth=30)


def pillows(T, poly, r, d, h, slot, col, mid=None, rings=2, holes=(), name='cells'):
    """Reflector prisms: little six-sided cushions side by side over an outline. mid: another colour for their tops."""
    L = poly.fine() if isinstance(poly, Shape) else ccw(poly); W, H = r * math.sqrt(3), r * 2; _, A, B = cellshape('hexup', W, H); full, _ = lattice([L] + [x.fine() if isinstance(x, Shape) else x for x in holes], np.array(cellshape('hexup', W * .9, H * .9)[0]), A, B, (L.min(0) + L.max(0)) / 2)
    if not len(full): return
    a = np.arange(6) * TAU / 6 + PI / 6; prof = [(.965, 0), (.72, .62), (.38, .93)][:rings + 1]; blk = np.concatenate([np.stack([r * f * np.cos(a), r * f * np.sin(a), np.full(6, d + h * g)], 1) for f, g in prof] + [np.array([[0, 0, d + h]])]); m = len(prof) * 6; F = quads(len(prof), 6, True) + [(m - 6 + j, m - 6 + (j + 1) % 6, m) for j in range(6)]
    V = (blk[None] + np.concatenate([full, np.zeros((len(full), 1))], 1)[:, None]).reshape(-1, 3); c = np.concatenate([np.repeat(lin(col)[None] + (lin(mid) - lin(col))[None] * g, 6, 0) for _, g in prof] + [lin(mid)[None]]) if mid is not None else None
    return T.part(V, [tuple(i * (m + 1) + j for j in f) for i in range(len(full)) for f in F], slot, col if mid is None else np.tile(c, (len(full), 1)), smooth=24, name=name)


def lightblock(T, shape, d=-.010, h=.006, style='cells', slot='tail', col=RUBY, dim=0x7c0a14, rim=0x101114, size=.006, name='lit'):
    """A block of light of any outline: a dark raised frame, and in it 'cells' (a grid of small windows), 'dots' (LEDs in cups), 'ribs' (an upright-fluted
    pane) or 'plain' (a cushion that is brightest in the middle)."""
    b = S.LEVEL == 2
    if rim is not None: surround(T, shape, [(-.0026, d - .006), (-.0026, d + h * .70), (-.0020, d + h * .92), (-.0008, d + h * .92), (0, d + h * .55), (.0002, d - .001)] if b else [(-.0026, d - .004), (-.0020, d + h * .9), (0, d)], 'gloss', rim, name='lamp housing')
    if S.LEVEL == 0 or style == 'plain':
        k = S.pick(2, 3, 6); m = min(np.ptp(shape.P, axis=0)) * .40; q = [(shape.ring(.0006 + m * f), d + h * (.25 + .5 * math.sin(f * PI / 2))) for f in np.linspace(0, 1, k + 1)[:-1]]; return Group([T.rings(q, slot, [dim] + [col] * (len(q) - 1) if len(q) > 1 else col, name=name, smooth=60), panel(T, q[-1][0], q[-1][1], slot, col, true=False, name=name)])
    if style == 'ribs':
        p = panel(T, shape.ring(.0004), d, slot, col, cell=(size / S.pick(1, 2, 4), .03), true=False, name=name, smooth=40); q = shape.ring(0); c = q.mean(0); B = Flat(); w = panel(B, shape.ring(.0004), 0, slot, col, cell=(size / S.pick(1, 2, 4), .03), true=False); x = w.V[:, 0]; f = np.abs(np.sin(PI * (x - c[0]) / size)); p.V = T.at(x, w.V[:, 1], d + h * (.30 + .55 * f)); p.C = lin(dim) * (1 - f[:, None] * .9) + lin(col) * f[:, None] * .9; Part.all.remove(w); return p
    panel(T, shape.ring(.0002), d, 'gloss', 0x1a0508 if slot == 'tail' else 0x14161b, true=False, step=S.pick(.2, .08, .04), name='lamp housing')
    if style == 'dots':
        size = size if b else size * 1.7; full, _ = lattice([shape.ring(size * .15)], np.array(rrect(size * .45, size * .45, 0, 0)).reshape(-1, 2)[:4] if False else np.array([(-.45, -.45), (.45, -.45), (.45, .45), (-.45, .45)]) * size, (size, 0), (0, size), shape.mid); n = S.pick(4, 5, 10); k = [(.40, 0), (.36, .45), (.22, .85), (0, 1)] if b else [(.42, 0), (0, 1)]
        blk = np.array([(math.cos(t) * size * f, math.sin(t) * size * f, d + h * .75 * z) for f, z in k for t in np.arange(n) * TAU / n]); F = quads(len(k), n, True); return clean(T.part((blk[None] + np.concatenate([full, np.zeros((len(full), 1))], 1)[:, None]).reshape(-1, 3), [tuple(i * len(blk) + j for j in f) for i in range(len(full)) for f in F], slot, col, smooth=60, name=name))
    e = np.array([(-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)]) * size * (.88 if b else .9); size = size if b else size * 1.6; e = e if b else e * 1.6; full, some = lattice([shape.ring(.0008)], e, (size, 0), (0, size), shape.mid); V, F = [], []; rows = [(1, .10), (1, .62), (.74, .80)] if b else [(1, .1), (.92, .75)]; n0 = 0
    blk = np.concatenate([np.concatenate([e * f, np.full((4, 1), d + h * z)], 1) for f, z in rows]); G = quads(len(rows), 4, True) + [tuple((len(rows) - 1) * 4 + j for j in range(4))]
    for c in full: V.append(blk + [c[0], c[1], 0]); F += [tuple(j + n0 for j in f) for f in G]; n0 += len(blk)
    for c in some:
        W, H_ = clip(blk + [c[0], c[1], 0], G, [shape.ring(.0008)])
        if len(H_): V.append(W); F += [tuple(j + n0 for j in f) for f in H_]; n0 += len(W)
    if V: V = np.concatenate(V); k = ease((V[:, 2] - d) / h * 1.4)[:, None]; return T.part(V, F, slot, lin(dim) * (1 - k) + lin(col) * k, smooth=25, name=name)


def indicator(T, path, w=.0052, d=-.012, h=.0024, pitch=.010, col=AMBER, lit=None):
    """An amber row of small windows along a path: lightline() with the right sizes and colours."""
    return lightline(T, path, w, d, h, 'cells', pitch, .16, lit or 'gloss', col, 0x5e3208, None, name='indicator')


# ================================================================================================ lamps: round tail lamps

def roundtail(M, r, style='rings', col=RUBY, centre='white', rim=('gloss', 0x0d0e12), deep=.042, cover=0xd88a8a, line=0x8d939d, smoke=0x2a0408):
    """A round rear lamp of radius r facing +z. style: 'rings' (two rings of light, a facetted bowl, a ring of LEDs, a middle), 'dots' (LEDs in cups all over),
    'classic' (pressed red glass with grooves, for older cars), 'halo' (one thin ring round dark glass). centre: 'white' (reversing lamp), 'amber', 'red' or None. rim: slot and colour of the bezel."""
    n = sides(r); b = S.LEVEL == 2; low = S.LEVEL == 0; red = lambda a, z, m: turned([(r * k, h) for k, h in zip(a, z)], 'tail', m, M, n, name='lit', smooth=60); dark = 0x7a0813
    turned([(r * 1.00, -deep), (r * 1.00, -.0010), (r * .992, .0014), (r * .975, .0026), (r * .955, .0024), (r * .940, .0008), (r * .934, -.0060)] if b else [(r, -deep), (r, 0), (r * .965, .0026), (r * .934, -.006)][1 if low else 0:], rim[0], rim[1], M, n, name='lamp rings')
    if b and line: turned([(r * .9405, .0009), (r * .934, .0014), (r * .926, .0006), (r * .924, -.0040)], 'metal', line, M, n, name='lamp rings')
    cen = r * .27
    if style == 'classic':
        k = S.pick(2, 5, 15); rows, cols = [], []
        for i in range(k):
            f = .925 - (.925 - .34) * i / (k - 1); g = 1 - (f / .925) ** 2; rows += [(r * f, r * .16 * g + (.0016 if i % 2 else 0) * (S.LEVEL == 2))]; cols += [col if i % 2 or not b else 0xb80e1c]
        turned(rows, 'tail', cols, M, n, name='lit', smooth=28); q = r * .34; z = rows[-1][1]; turned([(q, z), (q * .96, z + .0016), (q * .84, z + .0016), (q * .80, z - .002)] if b else [(q, z), (q * .8, z)], 'metal', CHROME, M, n, name='lamp rings'); q *= .80
        middle_(shift(M, 0, 0, z - .002), q, centre, col); return
    if style == 'halo':
        red([.924, .905, .870, .835, .815], [-.006, -.0025, -.0012, -.0025, -.006], [dark, col, col, col, dark]) if b else red([.924, .87, .815], [-.006, -.0015, -.006], col); turned([(r * .815, -.006), (r * .80, -.012), (r * .30, -deep * .75), (0, -deep * .75)], 'gloss', smoke, M, n, name='lamp housing')
        if S.LEVEL: pillows(Flat(M), disc((0, 0), r * .50), r * .075, -deep * .74, .0020, 'gloss', 0x5c0a14, 0x8c1622)
    elif style == 'dots':
        turned([(r * .924, -.006), (r * .915, -.012), (0, -.013)], 'metal', 0x3a0a0e, M, n, name='reflector'); rows = S.pick(2, 3, 4); c0 = .34 if centre else 0; gap = (.845 - c0 - (.10 if centre else 0)) / max(1, rows - 1)
        for i in range(rows):
            f = .845 - gap * i; k = max(1, int(TAU * f / gap)); q = r * gap * .40
            for j in range(k):
                t = TAU * (j + .5 * (i % 2)) / k; e = shift(M, math.cos(t) * r * f, math.sin(t) * r * f, -.012)
                if b: turned([(q * 1.18, -.001), (q * 1.14, .0034), (q * 1.02, .0034), (q * .90, .0004)], 'metal', 0x7a2028, e, 12, name='reflector')
                dome(e, q * .92, q * .85, 'tail', col)
    else:
        red([.922, .912, .880, .840, .790, .750, .738], [-.0060, -.0022, .0006, .0014, .0006, -.0022, -.0070], [dark, 0xc9101e, col, col, col, 0xc9101e, dark]) if b else red([.922, .83, .738], [-.006, .001, -.007], col)
        turned([(r * .738, -.007), (r * .725, -.0085), (r * .705, -.0085), (r * .695, -.0120)] if b else [(r * .738, -.007), (r * .695, -.012)], 'gloss', 0x0d0e12, M, n, name='lamp housing')
        k = 40; lathe([(r * .695, -.0120), (r * .600, -deep * .52), (r * .520, -deep * .66), (r * .500, -deep * .66)] if b else [(r * .695, -.012), (r * .50, -deep * .66)], S.pick(n, n, 160), 'metal', 0x5e1016, M, shape=(lambda a: 1 + .012 * abs(math.sin(a * k / 2))) if b else None, name='reflector', smooth=20)
        z = -deep * .66; red([.505, .495, .450, .405, .395], [z, z + .0040, z + .0062, z + .0040, z], [dark, col, col, col, dark]) if b else red([.505, .45, .395], [z, z + .006, z], col)
        if S.LEVEL == 2:  # LEDs along the foot of the bowl
            for i in range(24): t = TAU * (i + .5) / 24; dome(shift(M, math.cos(t) * r * .605, math.sin(t) * r * .605, -deep * .50), r * .034, r * .030, 'tail', col, 9)
        turned([(r * .395, z), (r * .36, z - .004), (cen * 1.12, z - .004)], 'gloss', 0x0d0e12, M, n, name='lamp housing'); middle_(shift(M, 0, 0, z - .003), cen * 1.10, centre, col)
    if cover is not None: turned([(r * .930 * f, .0004 + r * .060 * (1 - f * f)) for f in np.linspace(1, 0, S.pick(2, 4, 9))], 'lens', cover, M, n, smooth=80, name='lens')
    if style == 'dots' and centre: middle_(shift(M, 0, 0, -.010), r * .30, centre, col)


def middle_(M, r, what, col):
    """The middle of a round tail lamp."""
    n = sides(r); b = S.LEVEL == 2
    if what is None: turned([(r, 0), (r * .9, .002), (0, .003)], 'gloss', 0x101114, M, n, name='lamp housing'); return
    if what == 'red': turned([(r * f, r * .30 * (1 - f * f)) for f in np.linspace(1, 0, S.pick(2, 3, 6))], 'tail', col, M, n, smooth=80, name='lit'); return
    if S.LEVEL: turned([(r, -.002), (r, .0030), (r * .96, .0040), (r * .88, .0036), (r * .84, .0004)], 'metal', 0xaab0b9, M, n, name='lamp rings')
    q = r * .86; c = 0xcfd5dd if what == 'white' else 0xc7721e; turned([(q * f, -.001 - q * .45 * (1 - f * f)) for f in np.linspace(1, 0, S.pick(2, 3, 7))], 'metal', c, M, n, name='reflector')
    if b: pillows(Flat(shift(M, 0, 0, .0004)), disc((0, 0), q * .94), q * .115, 0, .0012, 'lens', 0xffffff if what == 'white' else 0xffb060)
    if S.LEVEL: turned([(q * f, .0010 + q * .22 * (1 - f * f)) for f in np.linspace(1, 0, S.pick(2, 3, 6))], 'lens', 0xf2f5f8 if what == 'white' else 0xffb060, M, n, smooth=80, name='lens')


def reflector(T, shape, col=0xb01424, dim=0x7c0c18, d=.0008, frame_=True, lens=0xffc0c0, cell=.0021, name='reflectors'):
    """A reflector or side marker standing on the paint: gloss frame, prisms, clear face."""
    d += S.pick(.0032, 0, 0)
    if frame_: surround(T, shape, [(-.0022, -.002), (-.0022, d + .0016), (-.0014, d + .0026), (-.0002, d + .0026), (.0004, d + .0014), (.0006, d - .0006)] if S.LEVEL == 2 else [(-.0022, -.001), (-.0012, d + .0024), (.0004, d)], 'gloss', JET, name=name)
    panel(T, shape.ring(.0002), d, 'gloss', dim, true=False, name=name, step=S.pick(.035, .035, .014))
    if S.LEVEL == 2: pillows(T, shape.ring(.0012), cell, d + .0001, .0011, 'gloss', col, 0xd83a48 if lens == 0xffc0c0 else None, 1, name=name); panel(T, shape.ring(.0006), d + .0017, 'lens', lens, true=True, name=name)


# ================================================================================================ pieces that lie on the body

def loft(T, U, rows, slot, col, **kw):
    """A skin over the stretch U (values of u). rows: (v, d) from the LOWER edge upwards (on a hood: from the rear forwards), each a number or one value per u."""
    U = np.asarray(U, float); Q = np.stack([np.stack([U, np.broadcast_to(np.asarray(v, float), U.shape), np.broadcast_to(np.asarray(d, float), U.shape)], 1) for v, d in rows]); return clean(T.part(Q, quads(len(rows), len(U)), slot, col, **{'smooth': 40, **kw}))


def finon(T, path, height, thick=.004, slot='gloss', col=COAL, lean=0.0, foot=True, bolts=0, d=-.002, name='fins', **kw):
    """A thin upright blade standing on the car along a path (canards, strakes, gills). height: one, or a list from start to end; lean: its edge leans to the
    right of the way you go, as a share of the height; foot: a flange along its base; bolts: how many through it."""
    P, L = along(path, S.pick(4, 9, 32)); n = len(P); h = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, np.size(height)), np.atleast_1d(height)) if np.size(height) > 1 else np.full(n, float(np.atleast_1d(height)[0])); t = thick / 2
    q = [(-1, 0, 0), (-1, 1, -t * 1.2), (-.6, 1, -t * .35), (0, 1, 0), (.6, 1, -t * .35), (1, 1, -t * 1.2), (1, 0, 0)] if S.LEVEL == 2 else [(-1, 0, 0), (-.8, 1, 0), (.8, 1, 0), (1, 0, 0)]; W = side_of(P, False); A = np.array([a * t for a, _, _ in q]); H = np.array([np.maximum(d + .0006, h * f + e) if f else np.full(n, d) for _, f, e in q]).T
    X = P[:, None] + W[:, None] * (A[None] + lean * np.maximum(0, H))[..., None]; g = Group([solid(T.at(X[..., 0], X[..., 1], H), slot, col, name=name, **kw)])
    if foot and S.LEVEL:
        g.append(ribbon(T, P, [(-thick * 2.4, -.001), (-thick * 2.4, .0014), (-thick * .4, .0024), (thick * .4, .0024), (thick * 2.4, .0014), (thick * 2.4, -.001)], slot, col, name=name, smooth=30))
    return g


def endpath(s, T, y, n=None, u1=None, u0=0.0, gap=.012):
    """The outline of the car's end at a height: values of u from the middle to just before the wheel arch, points (flat: y as given) and level outward directions."""
    if u1 is None: z = (S.AXF if T.sz > 0 else S.AXR) + T.sz * (math.sqrt(max(0, S.ARCH ** 2 - (S.WR - y) ** 2)) + gap); u1 = float(T.uz(z))
    U = np.linspace(u0, u1, n or S.pick(12, 26, 84)); P = T.at(U, y, 0.0); P[:, 1] = y; N = T.normals(U, y); N[:, 1] = 0; N /= np.linalg.norm(N, axis=1)[:, None]; N[np.abs(U) < 1e-9] = (0, 0, T.sz); return U, P, N


def _blade(G, rows, slot, col, rim, flip, name):
    if rim is None: grid(G, slot, col, flip=flip, name=name, smooth=50); return
    a = [r[0] for r in rows]; i = [k for k in range(len(rows)) if a[k] > -.0115]; i0, i1 = max(0, i[0] - 1), min(len(rows) - 1, i[-1] + 1)
    if S.LEVEL == 0: i0, i1 = 0, len(rows) - 2
    grid(G[i0:i1 + 1], 'gloss', rim, flip=flip, name=name, smooth=50)
    for q in (G[:i0 + 1], G[i1:]):
        if len(q) > 1: grid(q, slot, col, flip=flip, name=name, smooth=50)


def splitter(s, T, y, out=.040, corner=None, rise=0.0, rise_at=(.60, .90), thick=.0095, back=.13, at=None, slot='carbon', col=0xffffff, edge=None, stays=0, screws=0, u1=None, rim=None, name='splitter'):
    """A flat blade under the nose (or tail) that follows the bumper round to the wheel arch. y: its top; at: the height where the bumper is measured
    (default just above); out: how far it sticks out in the middle, corner: at the corner; rise: its outer end turns up by this much; edge: colour of a
    thin line along its front; stays: upright webs to the bumper; screws: how many along its top;
    rim: colour of its front edge, a solid lacquered band instead of the weave (which flickers on so thin an edge). Left half: call it from build()."""
    U, P, N = endpath(s, T, at or y + .03, u1=u1); t = U / U[-1]; flat = np.array([1, 0, 1]); o = np.interp(t, [0, .45, .80, 1], [out, out, out if corner is None else corner, (out if corner is None else corner) * .72]); r = rise * ease((t - rise_at[0]) / (rise_at[1] - rise_at[0])) ** 1.3; h = thick
    rows = [(-back, -h, 0), (-.012, -h * 1.04, 0), (-.0040, -h, 0), (-.0010, -h * .84, .04), (0, -h * .55, .12), (-.0005, -h * .25, .5), (-.0016, 0, .92), (-.0028, .0010, 1), (-.0042, .0006, .95), (-.0056, 0, .60), (-.0080, 0, .22), (-.0120, 0, .06), (-.020, 0, 0), (-back, 0, 0)] if S.LEVEL == 2 else [(-back, -h, 0), (-.003, -h, 0), (0, -h * .5, .1), (-.002, .0004, 1), (-.0055, 0, .8), (-.012, 0, .1), (-back, 0, 0)] if S.LEVEL else [(-back, -h, 0), (0, -h * .7, .2), (-.003, 0, 1), (-back, 0, 0)]
    G = np.array([P * flat + N * np.maximum(o + a, -back)[:, None] + np.stack([0 * t, y + b + r * k, 0 * t], 1) for a, b, k in rows]); _blade(G, rows, slot, col, rim, T.sz < 0, name); e = Part(G[:, -1], [tuple(range(len(G)))], slot, col, name=name, smooth=20); turn_out(e, G[:, -4].mean(0))
    if edge is not None and S.LEVEL: Q = P * flat + N * (o + .0003)[:, None] + np.stack([0 * t, y - h * .5 + r * .12, 0 * t], 1); sweep(Q, [(-h * .16, -.0006), (h * .16, -.0006), (h * .12, .0010), (-h * .12, .0010)], 'gloss', edge, up=N, name=name)
    at_ = lambda f, a: (np.array([np.interp(f, t, (P * flat + N * a)[:, i]) for i in range(3)]), Vector([np.interp(f, t, N[:, i]) for i in range(3)]).normalized())
    if S.LEVEL == 2:
        for f in np.linspace(.06, .66, stays) if stays else []:
            p, d = at_(f, 0); w = float(np.interp(f, t, o)); q = rounded([(-.020, 0), (w * .55, 0), (w * .30, .030), (-.006, .030)], [.001, .003, .002, .001], 3); X = Vector((0, 1, 0)).cross(d); plate(q, .0026, 'gloss', COAL, frame(Vector(p) + Vector((0, y, 0)) + X * .0013, d, (0, 1, 0)), r=.0006, seg=2, name='stays')
        for f in np.linspace(.03, .80, screws) if screws else []: p, d = at_(f, float(np.interp(f, t, o)) * .45); screw(frame(Vector(p) + Vector((0, y + .0002, 0)), d.cross(Vector((0, 1, 0))) * -1 if False else Vector((0, 1, 0)).cross(d) * -1, -d if Vector((0, 1, 0)).cross(d).cross(d).y < 0 else d), .0042)
    return U, P, N


def canard(T, path, width=.05, thick=.004, slot='carbon', col=0xffffff, lipup=.25, bolts=2):
    """A dive plane on the corner of the bumper: path [(u, v)...] from its front end backwards and up; width: how far it stands out (tapers to both ends);
    lipup: its outer edge turns up by this share of the width."""
    P, L = along(spline(np.array(path, float), 8), S.pick(5, 12, 36)); n = len(P); f = np.linspace(0, 1, n); w = width * np.clip(np.sin(PI * np.clip(f * .86 + .10, 0, 1)), .12, 1) ** .6; W = -side_of(P, False); W *= np.sign(W[n // 2, 1]) or 1; k = S.pick(2, 4, 9); g = np.linspace(0, 1, k); c = lipup * w[:, None] * np.clip((g - .6) / .4, 0, 1)[None] ** 2; D = -.002 + (w[:, None] + .002) * g[None]
    t = thick * (1 - .5 * (g ** 6)); up, lo = c + t / 2, c - t / 2; X = np.concatenate([up, lo[:, ::-1]], 1); D = np.concatenate([D, D[:, ::-1]], 1); Q = P[:, None] + W[:, None] * X[..., None]; solid(T.at(Q[..., 0], Q[..., 1], D), slot, col, name='canards', smooth=40)
    if S.LEVEL: ribbon(T, P + W * (thick / 2 + .0040), bar(.0080, .0020, .0008, -.0006), slot, col, name='canards')
    if S.LEVEL == 2:
        for a in np.linspace(.2, .8, bolts) if bolts else []: i = int(a * (n - 1)); q = P[i] + W[i] * (thick / 2 + .0042); screw(T.frame(q[0], q[1], .0014), .0026)


# ================================================================================================ exhausts

BRUSHED = [0xe2e6ec, 0xd6dae1, 0xc6cbd3, 0xb6bbc4, 0xa2a7b0, 0x8a8f98, 0x70757e, 0x5a5e66]
BLACKED = [0x3a3c42, 0x2c2e33, 0x1e2024, 0x18191d, 0x17181c, 0x16171a, 0x141518, 0x121316]


def tailpipe(M, a, b=None, long=.20, finish='steel', squarer=2.0, cut=(0.0, 0.0), wall=.0050, inner=.80, perforated=True, name='pipes'):
    """A tail pipe whose mouth is at the origin of M, +z pointing out of the car; the pipe runs `long` back into the car and is open all the way.
    a, b: half width and height outside (b left out: round); squarer: 2 oval .. 5 nearly square; cut: how much the mouth leans (forward per metre to
    the right, per metre up); finish: 'steel', 'burnt' (blued titanium) or 'black'; inner: size of the second sleeve inside (None: a single wall).
    Returns (x, y, z, r): the middle of the mouth and its inner radius, for GAME['exhausts']."""
    b = b or a; n = sides(max(a, b)) if S.LEVEL < 2 else min(84, sides(max(a, b)) + 12); lv = S.LEVEL == 2; cols = {'steel': BRUSHED, 'burnt': BURNT, 'black': BLACKED}[finish]; full = lobe(a, b, squarer, n)
    def ring(o, z): q = full * [(a - o) / a, (b - o) / b]; return np.concatenate([q, (z + (q[:, 0] * -cut[0] + q[:, 1] * -cut[1]) * max(0.0, 1 + z / .10))[:, None]], 1)
    def tube_(rows, slot, col, smooth=50, cap=False):
        R = np.array([ring(o, z) for o, z in rows]); V = R.reshape(-1, 3); F = quads(len(rows), n, True); C = col if isinstance(col, int) else np.repeat(tint(col), n, 0)
        if cap: V = np.concatenate([V, R[-1].mean(0)[None]]); F += [((len(rows) - 1) * n + j, (len(rows) - 1) * n + (j + 1) % n, len(V) - 1) for j in range(n)]; C = C if isinstance(C, int) else np.concatenate([C, C[-1:]])
        return Part(V, F, slot, C, name=name, smooth=smooth).move(M)
    w = wall; k = S.pick(1, 2, 7); z = [-.004, -.012, -.024, -.040, -.060, -.085, -.115, -long]; back = list(zip(z, cols)) if lv else [(z[0], cols[0]), (z[3], cols[3]), (z[7], cols[7])]
    tube_([(0, z_) for z_, _ in back[::-1]], 'metal', [c for _, c in back[::-1]])                                            # outside, from the car to the mouth
    if lv:  # a weld bead where the tip meets the pipe
        tube_([(0, -.1010), (-.0010, -.1000), (-.0014, -.0985), (-.0010, -.0970), (0, -.0960)], 'metal', 0x9097a1)
    t = np.linspace(0, PI, k + 2); lip_ = [(w / 2 - w / 2 * math.cos(x), -.004 + (.0042 if finish != 'black' else .0034) * math.sin(x)) for x in t]; tube_(lip_, 'metal', [cols[0]] * len(lip_), 60)  # the rolled edge
    soot = [0xb9a888, 0x8f7a5e, 0x574c46, 0x2c2a2b, 0x131315, 0x060607] if finish != 'black' else [0x2a2b2f, 0x202125, 0x18191c, 0x111214, 0x0b0b0d, 0x050506]
    if inner and S.LEVEL:
        o2 = min(a, b) * (1 - inner); deep = -.016; tube_([(w, -.004), (w + .0004, -.012), (w + .0006, -.040), (w + .0006, -.075)] if lv else [(w, -.004), (w, -.06)], 'metal', soot[:4] if lv else [soot[0], soot[3]])
        w2 = .0032; q = [(o2 + w2 / 2 - w2 / 2 * math.cos(x), deep + .0026 * math.sin(x)) for x in t]; tube_([(o2, -.075), (o2, deep)] if lv else [(o2, -.06), (o2, deep)], 'metal', [soot[3], soot[1]]); tube_(q, 'metal', [cols[1]] * len(q), 60)
        tube_([(w + .0004, -.0745 if lv else -.0595), (o2 - .0004, -.0745 if lv else -.0595)], 'trim', SHADE)
        for i in range(S.pick(0, 0, 8)):  # webs between the two
            an = TAU * (i + .5) / 8; u = np.array([math.cos(an), math.sin(an)]); v = np.array([-u[1], u[0]]) * .0011; p0, p1 = u * [a - w - .0004, b - w - .0004], u * [a - o2 + .0004, b - o2 + .0004]
            solid([[(*(p + v * sg), z_) for p, sg in ((p0, -1), (p0, 1), (p1, 1), (p1, -1))] for z_ in (-.070, deep - .010)], 'metal', 0x6a625c, name=name).move(M)
        o3, z0 = o2 + w2, deep
    else: o3, z0 = w, -.004
    zs = [z0, z0 - .012, z0 - .030]; tube_([(o3, zs[0]), (o3, zs[1]), (o3 + .0006, zs[2])] if S.LEVEL else [(o3, z0), (o3, -.05)], 'metal', [soot[1], soot[2], soot[2]] if S.LEVEL else [soot[1], soot[4]])
    if lv and perforated:  # the silencer's core: a sleeve full of holes
        nu, nv = max(14, int(TAU * (min(a, b) - o3) / .0092)), 6; z1, z2 = zs[2], zs[2] - .0092 * nv; m = 8; an = np.arange(m) * TAU / m + PI / m; sq = np.stack([np.cos(an), np.sin(an)], 1); sq /= np.abs(sq).max(1)[:, None]; ci = np.stack([np.cos(an), np.sin(an)], 1) * .60; A, B = a - o3 - .0006, b - o3 - .0006; blk = []
        for j in range(nv):
            for i in range(nu):
                for uv, o_ in ((sq, 0), (ci, 0), (ci, .0030)): th = TAU * (i + .5 + uv[:, 0] / 2) / nu; blk.append(np.stack([(A + o_) * np.cos(th), (B + o_) * np.sin(th), z1 + (z2 - z1) * (j + .5 + uv[:, 1] / 2) / nv], 1))
        blk = np.array(blk).reshape(nu * nv, 3 * m, 3); p = many(blk, quads(3, m, True), 'metal', np.repeat(tint([0xb3a695, 0x8d8074, 0x060607]), m, 0), name=name, smooth=30); q = p.V[list(p.F[0])[:3]]
        if np.cross(q[1] - q[0], q[2] - q[0]) @ (q[0] * [1, 1, 0]) > 0: p.F = [f[::-1] for f in p.F]
        p.move(M); zs[2] = z2
    tube_([(o3 + .0006, zs[2] if S.LEVEL else -.05), (o3 + .0010, max(-long + .01, zs[2] - .03)), (o3 + .0010, -long)], 'metal', [soot[3], soot[4], soot[5]]); tube_([(o3 + .0010, -long), (min(a, b) * .9, -long)], 'trim', SHADE, cap=True)
    p = M @ Vector((0, 0, 0)); return (round(p.x, 4), round(p.y, 4), round(p.z, 4), round(min(a, b) - w, 4))


def twinpipe(M, r, gap=.010, lean=0.0, **kw):
    """Two round pipes side by side (two of these make a quad). lean: the outer one (to +x of the car) sits further forward. Returns both ends."""
    d = r + gap / 2; return [tailpipe(shift(M, sg * d, 0, sg * (lean if (M.to_3x3() @ Vector((1, 0, 0))).x < 0 else -lean)), r, **kw) for sg in (-1, 1)]


def silencer(p0, p1, a, b, col=0x9a9da3, straps=2, name='silencer'):
    """An oval rear silencer lying between two points: rolled seams, dished ends, straps with bolts."""
    p0, p1 = Vector(p0), Vector(p1); e = (p1 - p0); L = e.length; z = e.normalized(); x = z.cross(Vector((0, 1, 0))).normalized(); M = frame(p0, x, z.cross(x)); n = S.pick(8, 16, 48); o = lobe(a, b, 2.5, n); f = lambda k, dz: (o * k, dz)
    stack([f(.02, -.004), f(.80, -.004), f(.93, .002), f(.97, .004), f(1.035, .004), f(1.04, .007), f(1.035, .010), f(1, .012)] + [f(1, L - .012), f(1.035, L - .010), f(1.04, L - .007), f(1.035, L - .004), f(.97, L - .004), f(.93, L - .002), f(.80, L + .004), f(.02, L + .004)] if S.LEVEL == 2 else [f(.02, 0), f(1, .004), f(1, L - .004), f(.02, L)], 'metal', col, M, name=name, smooth=40); outward(Part.all[-1])
    for i in range(straps if S.LEVEL else 0): h = L * (i + .6) / (straps + .2); w = .011; stack([f(1.004, h - w), f(1.03, h - w + .001), f(1.03, h + w - .001), f(1.004, h + w)], 'metal', 0x5d6169, M, name='straps')


# ================================================================================================ diffuser

def belly(s, T, u0, u1, y, z1, up=.022, col=INK, floor=True, meet=None):
    """Under a lower part that was cut out of the bumper: takes away what is left of the painted skin below it and puts a dark floor there.
    u0 .. u1: from where to where (0: from the middle); y: height of the opening's lower edge; z1: how far forward the floor goes; up: how far above y skin counts as leftover;
    floor=False: only take the leftovers away (under a diffuser, which is its own floor); meet=(y, z): where the car's flat floor ends."""
    a, b = T.at(u0, y + up, 0.0), T.at(u1, y + up * .5, 0.0); e = T.sz * (abs(b[2]) * 0 + S.HL + .2); x0 = -.04 if abs(u0) < 1e-6 else a[0]; v = View((0, 1, 0), (0, 0, 1)); L = np.array([v.uv(Vector((x, 0, z))) for x, z in ((x0, e), (b[0], e), (b[0], z1), (x0, z1))]); _, gone = fastcut(s, dense(L, .05, True), v, .10, where=lambda c: c.y < y + up)
    if not floor: return gone
    U = np.linspace(u0, u1, S.pick(4, 10, 30)); P = T.at(U, y, -.010); Q = P.copy(); Q[:, 2] = z1; Q[:, 0] = np.minimum(Q[:, 0], np.interp(Q[:, 0], [0, .55, 1.0], [0, .55, .62])); Q[:, 1] = y - .004; W = P.copy(); W[:, 1] += .0040
    R = [W, P, Q]
    if meet: Z = Q.copy(); Z[:, 1], Z[:, 2] = meet; R.append(Z)
    turn_out(grid(np.stack(R), 'trim', col, name='belly', smooth=30), (float(P[:, 0].mean()), y + .5, z1)); return gone



def diffuser(T, half, top, low=.130, run=.52, inset=.010, curve=1.7, fins=(0.0, .16, .32), finlow=None, walls=True, slot='carbon', col=0xffffff, finslot=None, fincol=None, lipw=.016, bolts=True, meet=None):
    """A ramp under the tail, the whole width (call it from middle()). half: half its width; top: the height where it leaves the bumper; low: its height `run`
    metres further forward; curve: 1 straight, more: steeper towards the end; fins: distances of the upright fins from the middle; finlow: height of their foot; lipw: height of the rolled edge;
    meet=(y, z): where the car's flat floor ends, so that no gap is left in front of the ramp."""
    finlow = low - .008 if finlow is None else finlow; finslot, fincol = finslot or slot, col if fincol is None else fincol; U = np.linspace(-T.u(half), T.u(half), S.pick(4, 10, 40)); E = T.at(U, top, 0.0); k = S.pick(4, 8, 22); f = np.linspace(0, 1, k); ends = E[:, 2] + inset
    prof = lambda g: low + (top - low) * (1 - np.asarray(g, float)) ** curve; V = np.stack([np.stack([E[:, 0], np.full(len(E), prof(g)), ends + run * g], 1) for g in f] + ([np.stack([E[:, 0], np.full(len(E), meet[0]), np.full(len(E), meet[1])], 1)] if meet else [])); turn_out(grid(V, slot, col, name='diffuser', smooth=50), (0, 1.2, S.AXR))
    r = [(0, 0), (.004, -.004), (.010, -.0055), (lipw - .003, -.0045), (lipw, -.001), (lipw + .001, .010)] if S.LEVEL == 2 else [(0, 0), (.004, -.005), (lipw, -.002), (lipw + .001, .010)]; V = np.stack([np.stack([E[:, 0], np.full(len(E), top + h), ends + g], 1) for h, g in r]); turn_out(grid(V, slot, col, name='diffuser', smooth=50), (0, top, S.AXR))
    zc = lambda x: float(np.interp(x, E[:, 0], ends)); t = .0045
    def web(x, y1, y2, thick, sl, cl, tail_):  # an upright plate under the ramp; its rear edge leans forwards at the foot
        g = np.linspace(0, .86, S.pick(3, 6, 16)); up = [(zc(x) + run * a + (.002 if a == 0 else 0), float(prof(a)) + .004) for a in g]; o = np.array(up + [(zc(x) + run * .86, y1), (zc(x) + tail_ + .030, y1), (zc(x) + tail_ * .55 + .006, y1 + (top - y1) * .22), (zc(x) + tail_ * .20 + .001, y1 + (top - y1) * .55)]); M = frame((x + thick / 2, 0, 0), (0, 0, 1), (0, 1, 0)); plate(o, thick, sl, cl, M if (M.to_3x3() @ Vector((0, 0, 1))).x < 0 else shift(M, 0, 0, -thick), r=S.pick(0, .0006, .0014), seg=S.pick(1, 1, 3), name='diffuser fins')
        if S.LEVEL == 2 and bolts:
            for a in (.16, .40, .64):
                for sg in (-1, 1): y = float(prof(a)); s_ = (float(prof(a + .02)) - y) / (run * .02); n_ = Vector((0, -1, s_)).normalized(); e = Vector((1, 0, 0)); box((x + sg * .012, y - .0014, zc(x) + run * a), (.020, .0022, .034), sl, cl, r=.0008, seg=1, name='diffuser fins'); hexbolt(frame(Vector((x + sg * .0125, y - .0024, zc(x) + run * a)), e, n_.cross(e)), .0034, .0030)
    for x in sorted({sg * a for a in fins for sg in (-1, 1)}): web(x, finlow, 0, t, finslot, fincol, .055)
    if walls:
        for sg in (-1, 1): web(sg * (half - .004), finlow + .004, 0, .006, slot, col, .030)


# ================================================================================================ wings and spoilers

def foil(m, thick=.10, camber=.05, te=.006):
    """A wing section, 0..1 along the chord (0 front) and its height, upper side first; m points on each side."""
    u = (1 - np.cos(np.linspace(0, PI, m))) / 2; th = thick * 5 * (.2969 * np.sqrt(u) - .1260 * u - .3516 * u ** 2 + .2843 * u ** 3 - .1015 * u ** 4); cam = -camber * 4 * u * (1 - u) * (1.15 - .3 * u) + camber * .25 * u ** 5
    return np.concatenate([np.stack([u, cam + th + te / 2 * u ** 2], 1), np.stack([u, cam - th - te / 2 * u ** 2], 1)[::-1][:-1]])


_push = sweep  # Wing has an option of the same name


class Wing:
    """One plane of a rear wing. half: half its span; chord; y, z: its front edge in the middle; tilt: nose-down angle; bow: the ends hang this much lower; sweep: the ends lie further back;
    taper: chord at the tips as a share; bend: (from which share of the span, angle, over which share): tips that turn down (or up, minus);
    gurney: a small upright strip along the rear edge. top(x, f), low(x, f): points on it, f along the chord."""

    def __init__(w, half, chord, y, z, tilt=.12, thick=.10, camber=.055, te=.007, bow=0.0, sweep=.0, taper=1.0, bend=None, slot='gloss', col=COAL, gurney=0.0, name='wing'):
        m = w.m = S.pick(5, 9, 22); sec = foil(m, thick, camber, te / chord); n = S.pick(7 if not bend else 13, 17 if not bend else 31, 61 if not bend else 111); v = np.linspace(-1, 1, n); a = np.abs(v); phi = np.zeros(n) if not bend else -bend[1] * ease((a - bend[0]) / bend[2]); g = np.gradient(v) * half; mid = n // 2; X = np.cumsum(np.cos(phi) * g); X -= X[mid]; X *= half / X[-1]; Y = np.zeros(n)
        for i in range(mid + 1, n): Y[i] = Y[i - 1] + math.sin((phi[i] + phi[i - 1]) / 2) * abs(g[i])
        Y[:mid] = Y[mid + 1:][::-1]; Y -= bow * a ** 2; c = chord * (1 + (taper - 1) * a ** 2.4); P = np.empty((n, len(sec), 3)); ct, st = math.cos(tilt), math.sin(tilt)
        for i in range(n): sx, sy = sec[:, 0] * c[i], sec[:, 1] * c[i]; h = sy * ct + sx * st; P[i] = np.stack([X[i] - np.sign(v[i]) * math.sin(phi[i]) * h, y + Y[i] + h * math.cos(phi[i]), z - sweep * a[i] ** 2 - sx * ct + sy * st], 1)
        w.P, w.sec, w.half, w.x = P, sec, half, P[:, 0, 0]; solid(P, slot, col, name=name, smooth=38)
        if gurney and S.LEVEL: e = P[:, m - 1]; _push(e + [0, gurney * .4, -.0012], [(-.0011, -gurney * .6), (.0011, -gurney * .6), (.0011, gurney * .6), (-.0011, gurney * .6)], slot, col, up=(0, 1, 0), name=name)

    def _on(w, x, f, lo): i = slice(w.m - 1, None) if lo else slice(0, w.m); s_ = w.sec[i, 0]; o = np.argsort(s_); return np.array([np.interp(x, w.x, [np.interp(f, s_[o], w.P[k, i, j][o]) for k in range(len(w.x))]) for j in range(3)])
    def top(w, x, f): return w._on(x, f, False)
    def low(w, x, f): return w._on(x, f, True)
    def rear(w, x): return (w.top(x, 1.0) + w.low(x, 1.0)) / 2


def endplate(x, outline, r=.012, thick=.0050, slot='carbon', col=0xffffff, bolts=(), badge=None, boltcol=STEEL):
    """An upright plate at the tip of a wing. outline: (z, y) in the car; bolts: places (z, y) of screws. Made for one side: mirror it, or call it twice with x and -x."""
    M = frame((x - thick / 2 * math.copysign(1, x), 0, 0), (0, 0, -1 if x > 0 else 1), (0, 1, 0)); f = -1 if x > 0 else 1; o = [(p[0] * f, p[1]) for p in outline]; r = r if np.size(r) == 1 else list(r)
    plate(ccw(rounded(o, r, S.pick(1, 3, 7))), thick, slot, col, M, r=S.pick(0, .0008, min(.0018, thick * .4)), seg=S.pick(1, 1, 3), name='endplates')
    for z, y in bolts: screw(shift(M, z * f, y, thick), .0052, boltcol)
    if badge and S.LEVEL: word(badge[0], badge[1], .0008, 'metal', badge[2], shift(M, badge[3][0] * f, badge[3][1], thick + .0002), bold=.01, space=1.1)


def struts(s, w, xs, zf, zr, f0=.22, f1=.80, thick=.011, waist=.10, slot='gloss', col=COAL, style='blade', pad=True, over=None, lean=0.0):
    """Stands between the deck (found by asking the skin) and a Wing. xs: places x (left side; the mirror half is made too); zf, zr: front and rear of the foot; f0, f1: where they meet the wing along its chord;
    waist: how much slimmer in the middle; style 'blade' or 'swan' (goes round the front edge and holds the wing from above); lean: the foot stands further in by this much."""
    for x0 in xs:
        for sg in (1, -1):
            x = sg * x0; xf = abs(x0) - lean; ground = lambda z: s.hit(Vector((xf, 3, z)), (0, -1, 0)) or s.near((xf, .87, z)); gf, gr = ground(zf), ground(zr); yb = lambda z: float(np.interp(z, [zr, zf], [gr.y, gf.y])); n, k = S.pick(3, 7, 22), S.pick(6, 10, 36)
            on = w.top if style == 'swan' else w.low; A, B = on(x, f0), on(x, f1); V = []
            for i, f in enumerate(np.linspace(0, 1, n)):
                a, b = zf + (A[2] - zf) * f, zr + (B[2] - zr) * f; q = waist * abs(zf - zr) * math.sin(PI * f)
                if style == 'swan': a += .060 * math.sin(PI * f) ** 1.0; b += (.085 * math.sin(PI * min(1, f * .92)))
                a -= q * .9 if style != 'swan' else 0; b += q * .35; t = thick * (.62 + .38 * abs(math.cos(PI * f)) ** 1.5); yy = lambda z: yb(z) * (1 - f) + (A[1] + (B[1] - A[1]) * (z - A[2]) / (B[2] - A[2]) + (.003 if style != 'swan' else -.0008)) * f; row = []
                for j in range(k): an = TAU * j / k; cz, cx = math.cos(an), math.sin(an); z = (a + b) / 2 + (a - b) / 2 * cz; row.append((sg * (xf + (abs(x0) - xf) * f) + t / 2 * math.copysign(abs(cx) ** .55, cx) * (1 + .2 * cz), yy(z) - .002 * (1 - f), z))
                V.append(row)
            solid(V, slot, col, name='struts', smooth=42)
            if pad and S.LEVEL:
                o = [(math.cos(a), math.sin(a)) for a in np.linspace(0, TAU, S.pick(6, 14, 40), endpoint=False)]; zc, ln, wd = (zf + zr) / 2, abs(zf - zr) / 2 + .012, thick / 2 + .010; X = sg * xf; lay = lambda r, h: [(X + p * wd * r, yb(zc + q * ln * r) + h - .0008, zc + q * ln * r) for p, q in o]
                turn_out(grid(np.array([lay(1.08, -.002), lay(1.08, .0012), lay(1.0, .0016)]), 'trim', INK, wrap=True, name='struts'), (X, .80, zc)); turn_out(grid(np.array([lay(1.0, .0014), lay(1.0, .0036), lay(.93, .0052), lay(.55, .0054), lay(.2, .0054)]), slot, col, wrap=True, name='struts', smooth=35), (X, .80, zc))
                if S.LEVEL == 2:
                    for zz in (zc + ln * .84, zc - ln * .84): screw(frame((X, yb(zz) + .0040, zz), (1, 0, 0), (0, 0, -1)), .0036)


def brakelight(P, h=.0060, n=40, housing=INK, col=RUBY, out=(0, 0, -1)):
    """A third brake lamp along a line of points: a dark strip, n small lit windows, a clear face."""
    P = np.asarray(P, float); o = np.array(Vector(out).normalized()); sweep(P, rounded([(-h * .85, -.004), (h * .85, -.004), (h * .85, .0022), (-h * .85, .0022)], .0010, S.pick(1, 1, 3)), 'gloss', housing, up=out, name='brakelamp'); n = S.pick(1, max(4, n // 3), n); A, L = along(P, n * 2 + 1)
    for i in range(n): c, d = A[i * 2 + 1], A[i * 2 + 2] - A[i * 2]; box((0, 0, 0), (np.linalg.norm(d) * (.80 if n > 1 else 1), h, .0022), 'tail', col, r=S.pick(0, 0, .0005), seg=1, M=frame(c + o * .0026, d, np.cross(o, d)), name='lit')


def ducktail(T, u1, z0, z1, h=.035, over=.012, slot='paint', col=0xffffff, seamed=True, tip=.60, name='ducktail'):
    """A lip that grows out of the rear edge of the deck (T: deck(s, ...)); left half, call it from build(). z0: where it begins to rise, z1: its rear edge (z0 > z1);
    h: height; over: how far its edge hangs out behind z1; u1: half its width; tip: from which share of the width it runs out to nothing.
    It follows the tail round its corners: z0 and z1 are measured in the middle of the car."""
    U = np.linspace(0, u1, S.pick(9, 18, 60)); f = U / u1; fit = lambda v: np.polyval(np.polyfit(U ** 2, v, 4), U ** 2); y = float(T.at(0, z1 + .02, 0.0)[1]) - .060
    E = [T.skin.hit(Vector((float(x), y, -4)), (0, 0, 1)) for x in U]; E = np.array([np.nan if q is None else q[2] for q in E]); E = fit(np.interp(U, U[~np.isnan(E)], E[~np.isnan(E)])); E = np.maximum(0, E - E[0]); z0, z1 = z0 + E * .75, z1 + E
    k = 1 - ease((f - tip) / (1 - tip)) ** 1.2 * .999; H, O, low = h * k, over * k, .0040 * (1 - k); Y = lambda z: T.at(U, z, 0.0)[:, 1]; a, b = fit(Y(z1 + .055)), fit(Y(z1 + .085)); edge = a + np.clip((a - b) / .030, -.35, .10) * .055  # the deck's line carried on to the rear edge, before it rolls over
    pt = lambda z, h_: np.stack([U, h_, z], 1); rows = []
    for t in np.linspace(0, 1, S.pick(4, 7, 18)): z = z0 + (z1 - z0) * t; w = ease((t - .35) / .4); line = edge + (a - edge) * np.clip((z - z1) / .055, 0, 9); rows.append(pt(z, (Y(z) * (1 - w) if w < 1 else 0) + line * w - .0012 * (1 - t) - low + H * t ** 1.9))
    e = [(.7, 1.02, .0004), (1, 1, -.0016), (.98, .97, -.0040), (.5, .55, -.004), (-.3, .1, -.012)] if S.LEVEL else [(1, 1, 0), (-.3, .1, -.012)]; rows += [pt(z1 - O * p - (.006 if p < 0 else 0) * -1, edge + H * q + r * (k if r > 0 else 1) - low) for p, q, r in e]; end = [pt(z1 + .03, edge - .02 - low)]
    p = grid(np.array(rows + end), slot, col, name=name, smooth=50); turn_out(p, (0, float(edge[0]) - .3, float(z1[0]) + .15)); return p


def roofspoiler(c, x1, z0, reach=.12, drop=.02, thick=.020, blend=.05, side_=.05, slot='paint', col=0xffffff, light=True, gap=.0, name='roof spoiler'):
    """A hatchback's spoiler: carries the roof line on beyond the rear glass. c: the glasshouse skin; x1: half its width; z0: where the roof ends; reach: how far back it goes; drop: how much lower its edge lies than the
    roof line carried straight on; side_: depth of the fins that close its ends down to the glass. The whole width: call it from middle()."""
    n = S.pick(9, 21, 61); X = np.linspace(-x1, x1, n); at = lambda x, z: c.hit(Vector((abs(x), 4, z)), (0, -1, 0)); P, D = [], []
    for x in X:
        a, b = at(x, z0) or c.near((abs(x), 1.3, z0)), at(x, z0 + .05) or c.near((abs(x), 1.3, z0 + .05)); a, b = Vector((x, a.y, a.z)), Vector((x, b.y, b.z)); P.append(a[:]); D.append(((a - b).normalized())[:])
    P, D = np.array(P), np.array(D); f = np.abs(X) / x1; R = reach * (1 - .18 * f ** 3); up = np.array([0, 1.0, 0]); g = np.linspace(0, 1, S.pick(3, 5, 12)); rows = [P - D * blend + up * .0004] + [P + D * (R * t)[:, None] + up * (.0050 * min(1, t * 6) - drop * t ** 2) for t in g]; e = rows[-1]; bk = D * [1, 0, 1]; bk /= np.linalg.norm(bk, axis=1)[:, None]
    under = [e + bk * .0010 - up * .0024, e + bk * .0004 - up * (thick * .55), e - bk * .006 - up * thick * .8] + [P + D * (R * t)[:, None] - up * (thick * (1 + .3 * (1 - t)) + drop * t ** 2) for t in (.6, .2)] + [P + D * .004 - up * thick * 1.6]; V = np.stack(rows + under); solid(V.transpose(1, 0, 2), slot, col, name=name, smooth=45)
    if light: i = np.abs(X) < x1 * .42; brakelight((e + bk * .0012 - up * thick * .32)[i], thick * .26, 36, out=(0, 0, -1))


# ================================================================================================ vents, louvres, scoops

def ventframe(T, shape, w=.010, h=.0030, slot='gloss', col=JET, d=0.0, inner=-.02, **kw):
    """The flange round a vent: from the paint up over a soft edge and down inside the opening."""
    surround(T, shape, [(-w, d - .0010), (-w, d + h * .5), (-w * .84, d + h * .88), (-w * .55, d + h), (-.0015, d + h), (.0002, d + h * .75), (.0010, d + h * .2), (.0014, inner)] if S.LEVEL == 2 else [(-w, d - .001), (-w * .7, d + h), (0, d + h), (.0014, inner)], slot, col, **{'name': 'vent frames', **kw})


def louvres(s, T, shape, n, axis='h', rise=.007, deep=.034, thick=.0042, lean=.030, slot='gloss', col=COAL, frame_=dict(), dark=-.050, mesh=False, cut=True):
    """A set of blades in a hole in the hood, side or rear bumper. axis: 'h' blades run across (along u), 'v' along v; lean: how far each blade's inner edge lies towards +v (or +u); rise: how proud their edges are."""
    if cut: opening(s, T, shape, depth=.022, slot='trim', col=INK, name='vent lips')
    if frame_ is not None: ventframe(T, shape, **frame_)
    q = shape.ring(0); i = 1 if axis == 'h' else 0; lo, hi = q[:, i].min(), q[:, i].max(); p = (hi - lo) / n; bl = [(-.5, -1.0), (.5, -1.0), (.5, -.12), (.38, -.03), (.12, 0), (-.20, -.02), (-.42, -.10)]; slats(T, shape.ring(.0006), [lo + p * (j + .5) - lean * .5 for j in range(n)], thick, deep, rise, bl, axis, lean, .0, slot, col, name='louvres')
    if mesh: wire(T, shape.ring(.001), .0075, .0006, dark + .012)
    panel(T, shape.ring(-.002), dark, 'trim', SHADE, step=S.pick(.3, .12, .06), true=False, name='vent dark'); surround(T, shape, [(-.002, -.018), (-.002, dark)], 'trim', SHADE, name='vent dark')


def gills(s, T, shape, n, rise=.013, open_=.40, thick=.0022, slot='paint', col=0xffffff, dark=-.045, edge=.0040, side=5, flip=False, mesh=True, base=None, name='louvres'):
    """Pressed louvres in the car's own colour: n humps across a hole in the hood (or rear window cover, or arch), each flush at its front edge and rising towards the back,
    where it stops over a dark gap. rise: height of the open edge; open_: share of the length that is gap; edge: painted roll of the hole's own rim; side: how fast the humps die out
    towards their ends (more: later, None: straight blades); base: height of the front edges; flip: the gaps look forwards. Seen from low in front a high rear edge hides its own gap:
    for blades that read from there too, take open_ .52, base .0016, rise -.0046 (the rear edge sunk) and side None."""
    rolledcut(s, T, shape); hole = rolled(T, shape, (edge,) * 3, edge, edge * 1.6, .0004, slot, col, rim=.0014, rimslot='trim', rimcol=INK, deep=.030, name='vent lips'); q = hole.P; lo, hi = q[:, 1].min(), q[:, 1].max(); p = (hi - lo) / n; g = -1 if flip else 1; k, st = S.pick(3, 5, 11), S.pick(.09, .030, .010)
    f = np.linspace(0, 1, k); L = p * (1 - open_)  # along one hump: 0 at its flush front edge, 1 at the open edge
    for j in range(n):
        vf = (hi - p * j - p * open_ * .35) if g > 0 else (lo + p * j + p * open_ * .35); v = vf - g * L * f; base = -edge * .9 if base is None else base; h = base + (rise - base) * ease(f * .92) ** .9; ends = []
        for vv in v: r = spans(q, (0, min(max(vv, lo + 1e-4), hi - 1e-4)), (1, 0)); ends.append((r[0][0], r[-1][1]) if r else None)
        if any(a is None for a in ends): continue
        E = np.array(ends); m = max(5, int((E[:, 1] - E[:, 0]).max() / st) | 1); b = np.linspace(-1, 1, m); fade = np.ones(m) if side is None else (1 - np.abs(b) ** (side * 2)) if S.LEVEL else np.where(np.abs(b) > .99, 0.0, 1.0); U = (E[:, :1] * (1 - b) + E[:, 1:] * (1 + b)) / 2 + b * .0012; X = np.broadcast_to(v[:, None], U.shape); Dt = base + (h - base)[:, None] * fade[None]
        top, low = np.stack([U, X, Dt], -1), np.stack([U, X, Dt - thick], -1); o = ([low[0] - (0, g * thick * .3, 0)] if side is None else []) + [top[i] for i in range(k)] + [low[-1] + (0, g * thick * .3, 0)]; T_ = grid(T.at(*np.moveaxis(np.array(o), -1, 0)), slot, col, name=name, smooth=40); turn_out(T_, T.at(U.mean(), v.mean(), -.5))
        i = grid(T.at(*np.moveaxis(low, -1, 0)), 'trim', INK, name='louvres', smooth=40); turn_out(i, T.at(U.mean(), v.mean(), .5)) if S.LEVEL == 2 else Part.all.remove(i)
    if mesh and S.LEVEL == 2: wire(T, hole, .020, .0008, dark * .6, col=0x4a4e56, weave=False)
    panel(T, hole.ring(-.002), dark, 'trim', SHADE, step=S.pick(.3, .12, .06), true=False, name='vent dark'); surround(T, hole, [(-.002, -.018), (-.002, dark)], 'trim', SHADE, name='vent dark')


def hoodvent(s, T, shape, cellsize=.010, kind='hexup', blade=None, frame_=dict(), front=-.004, slot='gloss', col=0x1a1c21):
    """A vent closed with fine honeycomb; blade: (v or u of one blade across it, axis)."""
    opening(s, T, shape, depth=.022, slot='trim', col=INK, name='vent lips')
    if frame_ is not None: ventframe(T, shape, **frame_)
    cellsize *= S.pick(2.6, 1.3, 1); honey(T, shape.ring(.0004), cellsize, cellsize, front, .008, cellsize * .10, kind, col, lift=0, close=.0006, name='vent mesh'); panel(T, shape.ring(-.002), -.034, 'trim', SHADE, step=S.pick(.3, .12, .06), true=False, name='vent dark'); surround(T, shape, [(-.002, -.010), (-.002, -.034)], 'trim', SHADE, name='vent dark')
    if blade: slats(T, shape.ring(.0004), [blade[0]], .010, .020, .006, BLADE, blade[1], .012, slot=slot, col=COAL, name='louvres')


def scoop(T, z0, z1, w0, w1, h, x=0.0, slot='paint', col=0xffffff, wall=.0045, mouth=.05, nose_=.35, bars=0, name='scoop'):
    """A raised air scoop on the hood (T: hood(s, ...)), open at its front end z1, running out into the hood at z0 (z0 < z1). w1, w0: half widths at the mouth and at the end; h: height;
    x: its middle; nose_: how far the roof of the mouth reaches forward of its foot, as a share of h; bars: uprights in the mouth. A scoop in the middle (x = 0): call it from middle()."""
    n, k = S.pick(4, 9, 32), S.pick(7, 13, 41); f = np.linspace(0, 1, n); a = np.linspace(-1, 1, k); sq = 5.0; out = lambda a: np.maximum(0, 1 - np.abs(a) ** sq) ** (1 / 2.2)
    def shell(sh, d0): return np.array([[(x + (w0 + (w1 - w0) * ease(t * 1.2)) * b * (1 - sh * 1.0 / w1), z0 + (z1 - z0) * t + nose_ * h * out(b) * ease((t - .5) * 2), max(0.0, h * ease(t * 1.05) ** .8 * out(b) - sh) + d0) for b in a] for t in f])
    O = shell(0, -.0010); p = T.part(O, quads(n, k), slot, col, name=name, smooth=55); I = shell(wall, -.0010); i0 = max(0, int(n * (1 - mouth * 6)))
    T.part(np.stack([I[-1], O[-1]]).reshape(-1, 3), quads(2, k), slot, col, name=name, smooth=30); T.part(I[i0:].reshape(-1, 3), [q[::-1] for q in quads(n - i0, k)], 'trim', INK, name=name); T.part(np.concatenate([I[i0], [[x, I[i0][0][1], 0]]]), [(j, j + 1, k) for j in range(k - 1)], 'trim', SHADE, name=name)
    for j in range(bars if S.LEVEL else 0): b = -.8 + 1.6 * (j + .5) / bars; c = x + w1 * b; H = h * out(np.array(b)) - wall; q = T.at(c, z1 - .004, 0.0); box((q[0], q[1] + H / 2, q[2] + nose_ * h * .3), (.0035, H, .018), 'gloss', COAL, r=.0008, seg=1, name=name)
    return p


def hoodpin(M, r=.016, col=CHROME):
    """A racing hood pin: scuff plate, post, clip and its lanyard, facing +z."""
    turned([(r * 1.25, 0), (r * 1.25, .0010), (r * 1.15, .0018), (r * .50, .0018), (r * .46, .0008)], 'metal', col, M, name='hood pins'); turned([(r * .30, 0), (r * .30, .014), (r * .22, .017), (0, .0175)], 'metal', STEEL, M, name='hood pins')
    if S.LEVEL == 2: P = spline([(-r * 1.0, 0, .010), (r * .7, .0006, .010), (r * 1.3, r * .5, .010), (r * .8, r * .8, .010), (-r * .2, r * .36, .010), (-r * .9, r * .55, .010)], 8); tube(P, .0011, 'metal', col, n=7, name='hood pins').move(M)


# ================================================================================================ plates, badges, small things

def numberplate(M, words='KEYS', w=.1525, h=.076, base=0x0e1014, ink=0xf0f2ee, rim=0x2a2d33, top='', bottom='', topink=None, size=None, bold=.012, band=None, screws=2, frame_=True, line=None, space=1.05):
    """A number plate standing on M (z out). w, h: half sizes (American .1525 x .076, European .26 x .055); top, bottom: small words; band: (colour, words) a strip at its left end; line: colour of a thin border."""
    R = lambda a, b, r: rrect(a, b, r, S.pick(1, 3, 7)); size = size or h * 1.05
    if frame_: stack([(R(w + k, h + k, .012 + k * .5), z) for k, z in ([(.010, -.012), (.010, .0004), (.0090, .0026), (.0070, .0036), (.0016, .0036), (.0002, .0026), (0, .0002)] if S.LEVEL == 2 else [(.010, -.010), (.0085, .003), (.001, .0036), (0, 0)] if S.LEVEL else [(.010, -.006), (.004, .003), (0, 0)])], 'gloss', rim, M, name='plate frame')
    plate(R(w, h, .010), .0012, 'trim', base, shift(M, 0, 0, -.0004), r=S.pick(0, 0, .0004), name='plate')
    if line is not None and S.LEVEL: q = R(w - .0040, h - .0040, .008); sweep(dense([(p[0], p[1], .0009) for p in q], .06, True), [(-.0008, -.0004), (.0008, -.0004), (.0006, .0005), (-.0006, .0005)], 'trim', line, True, up=(0, 0, 1), name='plate').move(M)
    cx = 0.0
    if band: bw = h * .36; plate(rounded([(-w + .003, -h + .003), (-w + .003 + 2 * bw, -h + .003), (-w + .003 + 2 * bw, h - .003), (-w + .003, h - .003)], [.006, 0, 0, .006], S.pick(1, 2, 5)), .0004, 'trim', band[0], shift(M, 0, 0, .0008), name='plate'); word(band[1], h * .46, .0006, 'trim', 0xffffff, shift(M, -w + .003 + bw, -h * .52, .0013), .01, name='plate'); cx = bw
    word(words, size, .0016, 'trim', ink, shift(M, cx, (-.10 if top and not bottom else .10 if bottom and not top else 0) * h, .0012), bold, space, bevel=.0004, res=S.pick(1, 3, 8), name='plate letters')
    if S.LEVEL:
        if top: word(top, h * .22, .0008, 'trim', topink or ink, shift(M, 0, h * .76, .0010), .012, 1.25, name='plate letters')
        if bottom: word(bottom, h * .20, .0008, 'trim', topink or ink, shift(M, 0, -h * .76, .0010), .012, 1.25, name='plate letters')
    for i in range(screws): screw(shift(M, (2 * i - 1) * w * .60 if screws == 2 else 0, h * .82, .0008), .0036)


def platelamps(M, span=.09, w=.022, housing=JET):
    """The two small lamps over a number plate, in a hood that hides them; M: above the plate's middle, z out."""
    box((0, .002, -.004), (span * 2 + w * 2 + .05, .012, .026), 'gloss', housing, r=S.pick(0, .002, .004), seg=S.pick(1, 1, 3), M=M, name='plate lamps')
    for sg in (-1, 1): box((sg * span, -.0045, .000), (w * 2, .0022, .011), 'head', 0xc9dcf2, r=S.pick(0, 0, .0008), seg=1, M=M, name='plate lamps')


FISH = [(-1.0, .02), (-.62, .10), (-.36, .24), (-.20, .52), (.02, .30), (.30, .20), (.56, .06), (.78, .36), (.92, .44), (.80, .02), (.84, -.42), (.70, -.32), (.54, -.06), (.28, -.10), (.06, -.18), (-.06, -.44), (-.14, -.18), (-.40, -.10), (-.62, -.02)]  # a leaping marlin
MARKS = {'slashes': [[(-.46 + x, -.40), (-.24 + x, -.40), (-.02 + x, .40), (-.24 + x, .40)] for x in (0, .33, .66)], 'fish': [FISH], 'bolt': [[(.10, .62), (-.36, -.06), (-.04, -.06), (-.14, -.62), (.36, .12), (.04, .12)]],
         'wave': [[(-.62, y - .06), (-.30, y + .16), (.05, y + .02), (.34, y - .10), (.62, y + .06), (.62, y + .20), (.34, y + .06), (.05, y + .18), (-.30, y + .32), (-.62, y + .10)] for y in (.18, -.12, -.42)], 'peak': [[(-.62, -.34), (-.16, .46), (.06, .08), (.18, .26), (.62, -.34), (.34, -.34), (.16, -.04), (.04, -.20), (-.14, .06), (-.36, -.34)]],
         'fins': [[(-.58, -.36), (-.10, .48), (.08, .48), (-.30, -.36)], [(-.12, -.36), (.22, .24), (.40, .24), (.14, -.36)]], 'arrow': [[(0, .60), (.50, -.44), (.0, -.14), (-.50, -.44)]], 'v': [[(-.60, .44), (-.26, .44), (0, -.16), (.26, .44), (.60, .44), (.14, -.50), (-.14, -.50)]]}


def roundel(M, r=.030, mark='slashes', enamel=0x0c0d11, ink=CHROME, rim=CHROME, ring_=None, size=.74, lean=0.0):
    """A round marque badge facing +z: rolled rim, an enamelled field, a raised mark (a name in MARKS, or outlines in a unit circle), clear dome. ring_: colour of an outer band."""
    b = S.LEVEL == 2; turned([(r, -.004), (r, .0008), (r * .985, .0022), (r * .95, .0030), (r * .905, .0028), (r * .875, .0016), (r * .868, .0006)] if b else [(r, -.003), (r * .96, .003), (r * .87, .0008)], 'metal', rim, M, name='badge'); turned([(r * .868, .0008), (0, .0012)], 'gloss', enamel, M, name='badge')
    if ring_ is not None and S.LEVEL: turned([(r * .860, .0011), (r * .855, .0014), (r * .725, .0015), (r * .72, .0012)], 'gloss', ring_, M, name='badge'); turned([(r * .722, .0012), (r * .712, .0020), (r * .690, .0020), (r * .680, .0012)], 'metal', rim, M, name='badge')
    k = r * size * (.80 if ring_ is not None else 1)
    for o in MARKS[mark] if isinstance(mark, str) else mark: q = ccw([((x + lean * y) * k, y * k) for x, y in o]); q = ccw(spline(q, S.pick(1, 2, 5), True)) if mark == 'fish' else rounded(q, k * .02, S.pick(1, 1, 3)); plate(q, .0016 if b else .0012, 'metal', ink, shift(M, 0, 0, .0010), r=.0005 if b else 0, seg=2, name='badge')


def sensor(s, T, u, v, r=.0100, slot='paint', col=0xffffff):
    """A parking sensor let into the bumper, painted like it."""
    if not S.LEVEL: return
    opening(s, T, disc((u, v), r * 1.10, S.pick(8, 14, 36)), depth=.006, roll=.0010, name='sensors'); turned([(r, -.005), (r, -.0010), (r * .95, -.0004), (r * .66, -.0003), (r * .64, -.0009), (r * .58, -.0009), (r * .56, -.0003), (0, -.0001)] if S.LEVEL == 2 else [(r, -.004), (r * .96, -.0004), (0, -.0002)], slot, col, T.frame(u, v, 0.0), name='sensors', smooth=25)


def lid(T, shape, w=.0016, col=INK, dimple=True, name='lids'):
    """The shut line of a small cover (towing eye, washer jet) drawn on the paint as a fine groove."""
    if not S.LEVEL: return
    ribbon(T, shape.ring(0), [(-w * .55, -.0010), (-w * .5, .00022), (w * .5, .00022), (w * .55, -.0010)], 'trim', col, True, name=name)
    if dimple and S.LEVEL == 2: c = shape.mid; turned([(.0046, .0001), (.0040, .0004), (.0026, .0002), (0, .0001)], 'gloss', 0x30333a, T.frame(c[0], c[1] - np.ptp(shape.P[:, 1]) * .28, .0001), 20, name=name)


def toweye(M, r=.026, bar_=.0052, long=.05, col=0xc4141c, slot='gloss'):
    """A screwed-in towing eye: threaded shank, collar and ring, sticking out along +z of M (the ring stands upright)."""
    n = S.pick(8, 14, 40); a = np.linspace(0, TAU, n, endpoint=False); sweep(np.stack([0 * a, np.sin(a) * r, long + r * .92 + np.cos(a) * r], 1), circle(bar_, S.pick(5, 7, 14), (1.15, 1)), slot, col, closed=True, up=(1, 0, 0), name='tow eye').move(M)
    turned([(bar_ * 1.5, -.02), (bar_ * 1.5, long * .30), (bar_ * 2.3, long * .32), (bar_ * 2.3, long * .52), (bar_ * 1.7, long * .60), (bar_ * 1.4, long)], slot, col, M, name='tow eye')


def towstrap(M, long=.085, w=.030, col=0xc4141c, name='tow strap'):
    """A racing tow strap: a loop of webbing hanging out along +z of M, held by a plate and two bolts."""
    P = spline([(0, .004, -.010), (0, .006, .020), (0, .010, long * .75), (0, .002, long), (0, -.010, long * .80), (0, -.010, .020), (0, -.006, -.010)], S.pick(1, 3, 8)); sweep(P, [(-w / 2, -.0012), (w / 2, -.0012), (w / 2, .0012), (-w / 2, .0012)], 'soft', col, up=(1, 0, 0) if False else np.cross(np.gradient(P, axis=0), (1, 0, 0)), name=name).move(M)
    if S.LEVEL: box((0, 0, .004), (w + .010, .030, .004), 'metal', 0x2a2d33, r=.001, seg=1, M=M, name=name)
    if S.LEVEL == 2:
        for sg in (-1, 1): hexbolt(shift(M, sg * (w / 2 + .001), 0, .006), .0040, .0040)


def camera(M, r=.0088):
    """A small camera's eye, z out."""
    n = S.pick(8, 14, 36); turned([(r, -.006), (r, .0010), (r * .92, .0022), (r * .78, .0022), (r * .68, .0006)], 'gloss', 0x0b0c0f, M, n, name='camera'); turned([(r * .70, .0006), (r * .5, .0022), (r * .25, .0030), (0, .0032)], 'gloss', 0x1c2740, M, n, name='camera', smooth=80)


def washer(M, r=.0085, slot='gloss', col=JET):
    """A washer nozzle on the hood: M's z up out of the hood, y towards the windscreen."""
    if not S.LEVEL: return
    stack([(lobe(r * 1.35 * k, r * k, 2.6, sides(r * 1.4)) + [0, dy], z) for k, dy, z in ((1, 0, -.001), (1, 0, .0012), (.93, .0004, .0030), (.74, .0012, .0046))], slot, col, M, cap=True, name='washers')
    for sg in (-1, 1) if S.LEVEL == 2 else (): turned([(.0018, -.001), (.0018, .0009), (.0013, .0012), (.0008, .0006), (0, .0004)], 'metal', 0x7f858f, spin(shift(M, sg * r * .55, r * .72, .0028), rx=-1.15), 14, name='washers')


# ================================================================================================ round units in a panel

def _lay(T, u, v, r, M, face, follow):
    """The plane a mask lies on round one unit: the unit's own, or turned towards the car's slope and lifted until the whole rim of the unit is behind it."""
    A = np.array(M)
    if not follow: return A
    F = np.array(T.frame(u, v, 0.0)); z = A[:3, 2] * (1 - follow) + F[:3, 2] * follow; z /= np.linalg.norm(z); x = A[:3, 0] - z * A[:3, 0].dot(z); x /= np.linalg.norm(x); B = np.eye(4); B[:3, 0], B[:3, 1], B[:3, 2] = x, np.cross(z, x), z
    B[:3, 3] = A[:3, 3] + z * r * math.sqrt(max(0.0, 1 - min(1.0, z.dot(A[:3, 2])) ** 2)); return B


def mask(T, shape, d, units, slot='gloss', col=JET, gap=.0030, edge=.0022, sunk=-.012, inset=0.0, face=-.0015, reach=.9, step=None, name='lamp panel', holes=(), follow=0.0, **kw):
    """A moulded panel d proud of the paint (minus: sunk) with a neat round hole for each unit. units: (u, v, r, M): a round thing of radius r standing on the
    matrix M (from seat() or T.frame()). Round each hole the panel turns to lie flat on the unit's own plane (its z = face) and runs back into the car's curve over
    reach * r; a collar leads down to z = sunk on the unit. The rim of the panel stays on the outline, so it meets the walls of a lampbox.
    follow (0..1): how far the panel round a hole keeps the car's own slope instead of the unit's; 1: units stand in slanted tubes and the panel runs smoothly past them (best for several on a swept corner)."""
    S0 = shape.ring(inset) if isinstance(shape, Shape) else ccw(shape); R = [r + gap + edge for _, _, r, _ in units]; hs = list(holes) + [np.array([(u + q * math.cos(a), v + q * math.sin(a)) for a in np.arange(max(12, sides(r))) * TAU / max(12, sides(r))]) for (u, v, r, _), q in zip(units, R)]; planes = [_lay(T, *q, face, follow) for q in units]; E = np.roll(S0, -1, 0) - S0; ll = np.maximum(1e-12, (E * E).sum(1))
    def bend(u, v, h):
        """Where the panel's point (u, v) ends up, h above it."""
        u, v = np.asarray(u, float), np.asarray(v, float); P = T.at(u, v, d + h); q = np.stack([u, v], -1); t = np.clip(((q[:, None] - S0[None]) * E[None]).sum(2) / ll, 0, 1); rim = np.linalg.norm(S0[None] + E[None] * t[..., None] - q[:, None], axis=2).min(1); W = []; Q = []
        for (u0, v0, r, M), g, A in zip(units, R, planes): k = np.hypot(u - u0, v - v0); W.append((1 - ease((k - g) / (r * reach))) * ease(rim / min(.012, r * .3) + .001)); Q.append(np.stack([T.hand * (u - u0), v - v0, np.full(len(u), face + h)], 1) @ A[:3, :3].T + A[:3, 3])
        if not W: return P
        W = np.array(W); W = W / np.maximum(1e-9, W.sum(0)) * (1 - np.prod(1 - W, 0)); return P * (1 - W.sum(0))[:, None] + sum(w[:, None] * q_ for w, q_ in zip(W, Q))
    p = panel(Flat(), S0, 0, slot, col, hs, step=step or S.pick(.06, max(.009, min([.020] + [r * .28 for _, _, r, _ in units])), .0075), true=False, name=name, **kw); p.F = p.F if T.hand > 0 else [f[::-1] for f in p.F]; p.V = bend(p.V[:, 0], p.V[:, 1], 0.0); p.smooth = 50
    for (u, v, r, M), q in zip(units, R):
        k = max(12, sides(r)); a = np.arange(k) * TAU / k; c, s_ = np.cos(a), np.sin(a); A = np.array(M); on = lambda e, h: bend(u + T.hand * e * c, v + e * s_, h); rows = [on(q, 0.0), on(q - edge * .45, -edge * .14), on(q - edge * .84, -edge * .5), on(q - edge, -edge)] if S.LEVEL == 2 else [on(q, 0.0), on(q - edge, -edge)]
        rows += [np.stack([(r + .0006) * c, (r + .0006) * s_, np.full(k, min(sunk, -.001))], 1) @ A[:3, :3].T + A[:3, 3]]; Part(np.concatenate(rows), quads(len(rows), k, True), slot, col, name=name, smooth=40)
    return p
