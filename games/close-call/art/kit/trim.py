"""Cabins: seats, doors, tunnels and consoles, gear sticks, handbrakes, pedals, floors, belts, roof linings, pillars, rear seats, load
bays, roll cages. Everything takes its measurements from the car in use (carspec) and its colours from a Look, so that ten cars get ten cabins.

    import carspec as S; from kit import trim as T
    T.wear(T.Look(hide=0x3a3d45, insert=0x1d5a60, thread=0x35d8ca))          # what this car is upholstered in
    T.seat('sport', S.EYE[0], 1); T.door(1, 'nineties'); T.tunnel('sport') ...

Upholstery is made the way an upholsterer does it: a surface (Cloth) carries flat patterns (panes) that are rolled down at their
edges, padded, quilted or pleated, and sewn together with separate stitches. A table of all functions is in the notes of the trim helper.
Frame as everywhere: metres, x to the car's left, y up, z forwards. sx, sg, out: +1 the car's left, -1 its right.
"""
import math
import numpy as np
from mathutils import Vector, Matrix, geometry
from carkit import *
import carspec as S

SATIN, SLATE, WHITE, AMBER, BLOOD = 0x292a30, 0x34363d, 0xb9bec8, 0xff9a3a, 0x98151e
ALU, STEEL, TITAN, PIANO, CHROME, RUBBER = 0xaab0b9, 0xc3c8d0, 0x565a64, 0x0b0b0e, 0xe2e5ea, 0x0e0f12
lerp = lambda a, b, t: a + (b - a) * t
best = lambda: S.LEVEL == 2
wide = lambda a, b, n: np.linspace(a, b, n)


class Look:
    """What a cabin is made of. Give only what differs; look.but(thread=0xff0000) makes a copy with something changed.
    hide: the main leather; hide2: the accent leather; insert, insert_slot: the middle of seats and doors ('soft' suede or cloth, 'leather');
    thread, thread2; cord: piping; dark: seams, linings of gaps; plastic; carpet, mat; lining: roof and pillars; accent: (slot, colour) of
    the decorative trim ('carbon', 'metal', 'gloss' or, for wood, 'gloss' with a brown); bright: (slot, colour) of rims and handles;
    glow: lights; name, badge: words sewn on seats, mats and sills; pattern: how inserts are made, see fill()."""
    hide, hide2, insert, insert_slot, thread, thread2, cord = 0x34363e, 0x34363e, 0x43444d, 'soft', 0xb9bec8, 0x7c7d88, 0x17181c
    dark, plastic, carpet, mat, lining = 0x191a1f, 0x292a30, 0x26272d, 0x32333b, 0x4a4b54
    accent, bright, glow, name, badge, pattern = ('carbon', 0xffffff), ('metal', 0xc9cdd4), 0xf1f1ee, '', '', ('diamond', .043, .058, .0062)

    def __init__(s, **kw): s.__dict__.update(kw)

    def but(s, **kw): return Look(**{**s.__dict__, **kw})


LOOK = Look()


def wear(look):
    """Upholster everything made from now on in this look."""
    global LOOK
    LOOK = look; return look


def head():
    """A point in the cabin that surfaces look at."""
    return (0, S.EYE[1] + .07, S.EYE[2] + .05)


# ------------------------------------------------------------------------------------------------ cloth and thread

def pch(xs, Y):
    """Smooth curves through rows of values (first axis: xs) that never overshoot. Returns f(x) with x on the last axis."""
    xs, Y = np.asarray(xs, float), np.asarray(Y, float)
    h = np.diff(xs); d = np.diff(Y, axis=0) / h.reshape(-1, *[1] * (Y.ndim - 1)); m = np.zeros_like(Y)
    for i in range(1, len(xs) - 1):
        a, b = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]; ok = d[i - 1] * d[i] > 0; p, q = np.where(ok, d[i - 1], 1), np.where(ok, d[i], 1)
        m[i] = np.where(ok, (a + b) / (a / p + b / q), 0)
    m[0], m[-1] = d[0], d[-1]

    def f(x):
        x = np.asarray(x, float); i = np.clip(np.searchsorted(xs, x) - 1, 0, len(xs) - 2); t = np.clip((x - xs[i]) / h[i], 0, 1); k = h[i]
        e = lambda a: a.reshape(a.shape + (1,) * (Y.ndim - 1)); t, k = e(t), e(k); t2, t3 = t * t, t ** 3
        return (2 * t3 - 3 * t2 + 1) * Y[i] + (t3 - 2 * t2 + t) * k * m[i] + (-2 * t3 + 3 * t2) * Y[i + 1] + (t3 - t2) * k * m[i + 1]
    return f


def within(L, P):
    """Which points lie inside an outline."""
    P = np.asarray(P, float); L = np.asarray(L, float); a, b = L, np.roll(L, -1, 0); k = np.zeros(len(P), bool)
    for (x0, y0), (x1, y1) in zip(a, b):
        if y0 == y1: continue
        k ^= ((y0 > P[:, 1]) != (y1 > P[:, 1])) & (P[:, 0] < (x1 - x0) * (P[:, 1] - y0) / (y1 - y0) + x0)
    return k


def away(L, P, closed=True):
    """How far points are from a line."""
    P = np.asarray(P, float); L = np.asarray(L, float); a = L if closed else L[:-1]; b = np.roll(L, -1, 0) if closed else L[1:]; r = np.full(len(P), 9.0)
    for p, q in zip(a, b):
        e = q - p; t = np.clip(((P - p) @ e) / max(1e-12, e @ e), 0, 1); r = np.minimum(r, np.hypot(*(P - p - t[:, None] * e).T))
    return r


def inset(L, d):
    """A closed outline moved inwards by d."""
    L = np.asarray(L, float); area = np.sum(L[:, 0] * np.roll(L[:, 1], -1) - np.roll(L[:, 0], -1) * L[:, 1])
    t = np.roll(L, -1, 0) - np.roll(L, 1, 0); t /= np.maximum(1e-9, np.linalg.norm(t, axis=1))[:, None]; n = np.stack([-t[:, 1], t[:, 0]], 1) * (1 if area > 0 else -1)
    Q = L + n * d; return Q[(away(L, Q) > abs(d) * .93)] if d > 0 else Q


def even(P, step, closed=False):
    """Points at even distances along a path."""
    P = np.asarray(P, float); P = np.concatenate([P, P[:1]]) if closed else P
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); n = max(2, int(math.ceil(s[-1] / step)) + 1); d = np.linspace(0, s[-1], n)
    Q = np.stack([np.interp(d, s, P[:, k]) for k in range(P.shape[1])], 1); return Q[:-1] if closed else Q


def spare(P, step, tol, closed=False):
    """The few points a path needs: its corners, and one at least every `step`. For the lighter versions."""
    P = np.asarray(P, float); n = len(P)
    if closed: P = np.concatenate([P, P[:1]])
    keep = {0, len(P) - 1, *([n // 2] if closed else [])}; todo = [(0, n // 2), (n // 2, len(P) - 1)] if closed else [(0, len(P) - 1)]
    while todo:
        a, b = todo.pop()
        if b - a < 2: continue
        e = P[b] - P[a]; q = P[a + 1:b] - P[a]; t = np.clip(q @ e / max(1e-12, e @ e), 0, 1); d = np.linalg.norm(q - t[:, None] * e, axis=1); i = int(np.argmax(d))
        if d[i] > tol: keep.add(a + 1 + i); todo += [(a, a + 1 + i), (a + 1 + i, b)]
    k = sorted(keep); Q = []
    for a, b in zip(k, k[1:]): m = max(1, math.ceil(np.linalg.norm(P[b] - P[a]) / step - .01)); Q += [P[a] + (P[b] - P[a]) * i / m for i in range(m)]
    return np.array(Q if closed else Q + [P[-1]])


def bends(P, N, step, closed=False, tol=None):
    """The few points of a curve in space (with its normals) that the lighter versions need."""
    if best(): return P, N
    k = np.stack([*np.asarray(P, float).T, np.arange(len(P)) * 1e-7], 1); q = spare(k, S.pick(.12, .075, 1), S.pick(.0030, .0011, 1) if tol is None else tol, closed); d = ((q[:, None, :3] - k[None, :, :3]) ** 2).sum(2).argmin(1); d = np.unique(d); return P[d], N[d]


def path(P, step, closed=False, far=None):
    """Points along a path as this version needs them."""
    return even(P, step, closed) if best() else spare(P, far or S.pick(.09, .050, 1), S.pick(.0030, .0009, 1), closed)


# The usual shapes, made with fewer corners in the lighter versions: what is smaller than a tolerance is left out.
_box, _plate, _lathe, _tube = box, plate, lathe, tube
TOL = (.0014, .0005)


def box(c, size, slot, col, r=.004, seg=2, **kw): return _box(c, size, slot, col, r=r, seg=seg, **kw) if best() else _box(c, size, slot, col, r=r if S.LEVEL and min(size) > .028 else 0, seg=1, **kw)


def plate(outline, t, slot, col, M=None, r=0.0, seg=2, holes=(), **kw):
    if best(): return _plate(outline, t, slot, col, M, r=r, seg=seg, holes=holes, **kw)
    f = lambda o: spare(o, 1, TOL[S.LEVEL], True); return _plate(f(outline), t, slot, col, M, r=r if S.LEVEL and t > .0045 else 0, seg=1, holes=[f(h) for h in holes], **kw)


def lathe(prof, n, slot, col, M=None, **kw):
    if not best(): n = min(n, max(6 if S.LEVEL == 0 else 8, math.ceil(PI / math.acos(1 - min(.5, TOL[S.LEVEL] / max(q[0] for q in prof))))))
    return _lathe(prof, n, slot, col, M, **kw)


def tube(line, r, slot, col, n=8, closed=False, up=None, **kw):
    if not best():
        size = .003 if callable(r) else r; n = min(n, S.pick(3, 4, 0) if size < .004 else S.pick(4, 6, 0))
        if up is None or np.ndim(up) == 1: line = spare(line, 1, max(TOL[S.LEVEL], size * .12), closed)
    return _tube(line, r, slot, col, n=n, closed=closed, up=up, **kw)


def swell(d, size, edge, sink, puff):
    """How high a padded piece stands at distance d from its rim."""
    t = np.clip(d / max(edge, 1e-6), 0, 1); k = np.clip(d / (size * .5), 0, 1); return puff * (1 - (1 - k) ** 2.4) - sink * (1 - np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1)))


def tris(P, F, slot, col, **kw): return Part(P, np.asarray(F).tolist(), slot, col, **kw)


class Cloth:
    """A surface over two lengths u, v (metres, close to true) from a table of points P[v][u]. It looks towards `to`."""

    def __init__(s, us, vs, P, to=None):
        to = head() if to is None else to; s.u0, s.u1, s.v0, s.v1 = us[0], us[-1], vs[0], vs[-1]; s.P = P = np.asarray(P, float); s.nv, s.nu = P.shape[:2]
        du, dv = np.gradient(P, axis=1), np.gradient(P, axis=0); N = np.cross(du, dv); N /= np.maximum(1e-12, np.linalg.norm(N, axis=2))[:, :, None]
        k = slice(s.nu * 2 // 5, s.nu * 3 // 5 + 1); s.sign = 1 if np.sum(np.sign(np.sum(N[:, k] * (np.asarray(to, float) - P[:, k]), axis=2))) > 0 else -1; s.N = N * s.sign  # the middle decides

    def at(s, uv, lift=0.0):
        """Points and normals at (u, v)."""
        uv = np.asarray(uv, float).reshape(-1, 2); a = np.clip((uv[:, 0] - s.u0) / (s.u1 - s.u0), 0, 1) * (s.nu - 1); b = np.clip((uv[:, 1] - s.v0) / (s.v1 - s.v0), 0, 1) * (s.nv - 1)
        i, j = np.clip(a.astype(int), 0, s.nu - 2), np.clip(b.astype(int), 0, s.nv - 2); w = lambda t: (((2 - t) * t - 1) * t / 2, ((3 * t - 5) * t * t + 2) / 2, ((4 - 3 * t) * t + 1) * t / 2, (t - 1) * t * t / 2)
        wu, wv = w(a - i), w(b - j); P = np.zeros((len(uv), 3)); N = P.copy()
        for q in range(4):
            jj = np.clip(j + q - 1, 0, s.nv - 1)
            for p in range(4): ii = np.clip(i + p - 1, 0, s.nu - 1); k = (wu[p] * wv[q])[:, None]; P += k * s.P[jj, ii]; N += k * s.N[jj, ii]
        N /= np.maximum(1e-9, np.linalg.norm(N, axis=1))[:, None]; return P + N * np.asarray(lift, float).reshape(-1, 1), N

    lines = None                                                                   # values of u along which it bends most (a Slab sets them)

    def few(s, q, far, closed=False):
        """The few of these points that the lighter versions need, judged by the curve they make in space."""
        k = np.concatenate([s.at(q, 0)[0], np.arange(len(q))[:, None] * 1e-8], 1); r = spare(k, far, S.pick(.0024, .0011, 1), closed); return q[np.unique(((r[:, None, :3] - k[None, :, :3]) ** 2).sum(2).argmin(1))]

    def rim(s, outline, far):
        """A closed outline for the lighter versions."""
        L = np.asarray(outline, float); return s.few(np.concatenate([a + (b - a) * np.arange(m := max(1, math.ceil(np.linalg.norm(b - a) / .008)))[:, None] / m for a, b in zip(L, np.roll(L, -1, 0))]), far, True)

    def pane(s, outline, slot, col, res=.009, edge=.006, sink=.0016, puff=0.0, fn=None, quilt=None, pleat=None, holes=(), extra=None, lift=0.0, wall=0.0, cols=None, dv=.05, **kw):
        """A pattern piece laid on the surface: rolled down by `sink` over `edge` at its rim, padded by `puff`, quilted in
        diamonds (width, height, depth, steps) or sewn into rolls with pleat (axis: 0 upright, 1 lying; width; depth[; middle]),
        fn(uv) adds height, extra: more points, wall: a skirt this deep. cols: values of u where the lighter versions put an unbroken
        column of points (default: the lines along which a Slab bends), closer where it curves and never further apart than dv (level 0: twice that)."""
        if not S.LEVEL: quilt = pleat = None
        res = max(res * S.pick(4.2, 2.9, 1), S.pick(.036, .025, 0)); L = s.rim(outline, res * 1.2) if not best() and not quilt and not pleat else path(outline, min(res, .012) if not quilt else min(quilt[:2]) / quilt[3] * .9, True, res * 1.2) if not pleat or best() else even(outline, pleat[1] / 3, True); holes = [path(h, min(res, .010), True) for h in holes]; P = [L]; E = []
        n = 0
        for q in [L, *holes]:
            m = len(q); E += [(n + i, n + (i + 1) % m) for i in range(m)]; n += m
        P += holes; far = lambda Q: np.min([away(q, Q) for q in [L, *holes]], axis=0); inn = lambda Q: within(L, Q) & ~np.any([within(h, Q) for h in holes] or [np.zeros(len(Q), bool)], axis=0)
        steps = S.pick((), (1,), (.10, .30, .62, 1)) if edge > 0 else ()
        for k in steps:
            for q, sg in [(L, 1), *((h, -1) for h in holes)]:
                Q = inset(q, sg * edge * k); 
                if len(Q): P.append(Q[inn(Q) & (far(Q) > edge * k * .9)])
        lo, hi = L.min(0), L.max(0)
        if quilt:
            cw, ch, dep, k = quilt; k = S.pick(1, 2 if kw.get('name') == 'roof quilt' else 3, k); a0, a1 = (lo[0] / cw + lo[1] / ch), (hi[0] / cw + hi[1] / ch); b0, b1 = (lo[0] / cw - hi[1] / ch), (hi[0] / cw - lo[1] / ch)
            A, B = np.meshgrid(np.arange(math.floor(a0) * k, math.ceil(a1) * k + 1) / k, np.arange(math.floor(b0) * k, math.ceil(b1) * k + 1) / k); Q = np.stack([(A + B) * cw / 2, (A - B) * ch / 2], 2).reshape(-1, 2); gap = min(cw, ch) / k * .28
        elif pleat:
            ax, pw, dep = pleat[:3]; mid = pleat[3] if len(pleat) > 3 else (lo[ax] + hi[ax]) / 2; fr = np.array(S.pick((), (0, .13, .5, .87), (0, .05, .15, .32, .5, .68, .85, .95))); k = np.arange(math.floor((lo[ax] - mid) / pw - 1), math.ceil((hi[ax] - mid) / pw + 1))
            a = mid + (k[:, None] + fr[None]).ravel() * pw; dv = S.pick(1, .080, .013); f = wide(lo[1 - ax], hi[1 - ax], 260); gap = 0; run = []
            for x in a[(a > lo[ax]) & (a < hi[ax])]:                                 # every column ends neatly at the rolled rim
                q = np.stack([np.full(260, x), f] if ax == 0 else [f, np.full(260, x)], 1); ok = inn(q) & (far(q) > edge + pw * .06); e = np.flatnonzero(np.diff(np.r_[0, ok.astype(int), 0]))
                for i0, i1 in zip(e[::2], e[1::2] - 1): run.append(q[np.unique(np.linspace(i0, i1, max(2, int((f[i1] - f[i0]) / dv) + 2)).round().astype(int))])
            n = sum(len(p) for p in P)
            for q in run: E += [(n + i, n + i + 1) for i in range(len(q) - 1)]; n += len(q)
            Q = np.concatenate(run) if run else np.zeros((0, 2)); P.append(Q); Q = Q[:0]
        elif (cols := s.lines if cols is None else cols) is not None and not best():
            f = wide(lo[1], hi[1], 200); run = []; gap = 0; dv = dv * S.pick(2, 1, 1); n = sum(len(p) for p in P)
            for x in cols:
                q = np.stack([np.full(200, x), f], 1); ok = inn(q) & (far(q) > edge + .003); e = np.flatnonzero(np.diff(np.r_[0, ok.astype(int), 0]))
                for i0, i1 in zip(e[::2], e[1::2] - 1): r = s.few(q[i0:i1 + 1], dv) if i1 - i0 > 1 else q[i0:i1 + 1]; run.append(r); E += [(n + i, n + i + 1) for i in range(len(r) - 1)]; n += len(r)
            P.append(np.concatenate(run) if run else np.zeros((0, 2))); Q = np.zeros((0, 2))
        else:
            n1, n2 = int((hi[0] - lo[0]) / res) + 2, int((hi[1] - lo[1]) / (res * .866)) + 2; J, I = np.meshgrid(np.arange(n2), np.arange(n1), indexing='ij'); Q = np.stack([lo[0] + (I + .5 * (J % 2)) * res, lo[1] + J * res * .866], 2).reshape(-1, 2); gap = res * .45
        if len(Q): Q = Q[(Q >= lo).all(1) & (Q <= hi).all(1)]; Q = Q[inn(Q)]; Q = Q[far(Q) > (edge + gap if edge else gap)] if len(Q) else Q; P.append(Q)
        if s.lines is not None and best() and not quilt and not pleat:               # and a column of points along every line on which it bends
            f = np.arange(lo[1], hi[1], res * .8); Q = np.array([(x, y) for x in s.lines if lo[0] < x < hi[0] for y in f] or [(9., 9.)]); P[-1] = P[-1][np.abs(P[-1][:, :1] - np.array([s.lines])).min(1) > res * .36]; Q = Q[inn(Q)]; P.append(Q[far(Q) > edge * 1.05 + .0012])
        if extra is not None and best(): Q = np.asarray(extra); Q = Q[inn(Q)]; P.append(Q[far(Q) > edge])
        uv = np.concatenate([p for p in P if len(p)]); out = geometry.delaunay_2d_cdt([Vector(p) for p in uv.tolist()], E, [], 0, 1e-7, False)
        uv = np.array([v[:] for v in out[0]]); F = np.array([t for t in out[2] if len(t) == 3]); c = uv[F].mean(1); F = F[inn(c)]
        d = far(uv); h = lift + swell(d, min(hi - lo), edge, sink, puff)
        if quilt: a, b = uv[:, 0] / cw + uv[:, 1] / ch, uv[:, 0] / cw - uv[:, 1] / ch; g = lambda t: 1 - np.abs(2 * (t - np.floor(t)) - 1) ** 2.3; h = h + dep * (g(a) * g(b)) ** .62 * np.clip(d / (edge * 1.3), .0, 1)
        if pleat: t = (uv[:, ax] - mid) / pw; h = h + dep * ((1 - np.abs(2 * (t - np.floor(t)) - 1) ** 2.6) ** .60 - .35) * np.clip(d / (edge * 1.6), 0, 1)
        if fn: h = h + fn(uv)
        V, N = s.at(uv, h)
        if wall:
            m = len(L); W = s.at(L, lift - sink - wall)[0]; b = len(V); V = np.concatenate([V, W]); i = np.arange(m); j = (i + 1) % m; w1 = np.stack([i, j, b + j], 1), np.stack([i, b + j, b + i], 1)
        nn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); F = F if (nn * N[F[:, 0]]).sum() > 0 else F[:, ::-1]
        if wall: w = np.concatenate(w1); area = np.sum(L[:, 0] * np.roll(L[:, 1], -1) - np.roll(L[:, 0], -1) * L[:, 1]) * s.sign; F = np.concatenate([F, w[:, ::-1] if area > 0 else w])
        return tris(V, F, slot, col, **{'smooth': 88 if pleat or not best() else 55, **kw})

    def band(s, u0, u1, v0, v1, nu, nv, slot, col, lift=0.0, **kw):
        """A plain rectangle of the surface."""
        U, V = np.meshgrid(wide(u0, u1, nu), wide(v0, v1, nv)); P, N = s.at(np.stack([U, V], 2).reshape(-1, 2), lift); i = (np.arange(nv - 1)[:, None] * nu + np.arange(nu - 1)).ravel(); F = np.stack([i, i + 1, i + nu + 1, i + nu], 1)
        return tris(P, F if s.sign > 0 else F[:, ::-1], slot, col, **{'smooth': 60, **kw})

    def sew(s, line, off=0.0, lift=.0002, closed=False, **kw):
        """Stitches along a path on the surface, moved sideways by off."""
        if not S.LEVEL: return
        q = even(line, .006, closed); q = np.concatenate([q, q[:1]]) if closed else q
        if off: t = np.gradient(q, axis=0); t /= np.maximum(1e-9, np.linalg.norm(t, axis=1))[:, None]; q = q + np.stack([-t[:, 1], t[:, 0]], 1) * off
        P, N = s.at(q, lift); return stitch(P, N, **kw)

    def twin(s, line, gap=.0055, **kw):
        s.sew(line, gap, **kw); s.sew(line, -gap, **kw)

    def pipe(s, line, r, slot, col, lift=0.0, closed=False, step=.010, n=7, **kw):
        """A cord or trim strip along a path on the surface. n: how many sides."""
        sm = kw.get('name') == 'seam'
        if sm and not S.LEVEL: r, lift = max(.0036, r * 2), lift - .0034       # plain and wide: it closes the joint between two panes
        P, N = bends(*s.at(even(line, step if best() else .012, closed), lift), step, closed)
        if sm and not best(): return sweep(P, [(r, -.4 * r), (0, r), (-r, -.4 * r)], slot, col, closed=closed, up=N, smooth=60, name='seam')
        return tube(P, r, slot, col, n=S.pick(3, 4, 5 if sm else n), closed=closed, up=N, **{'smooth': 60, **kw})

    def rib(s, line, prof, slot, col, closed=False, step=.010, lift=0.0, **kw):
        P, N = bends(*s.at(even(line, step if best() else .012, closed), lift), step, closed); return sweep(P, prof, slot, col, up=N, closed=closed, **kw)

    def lay(s, p, at, turn=0.0, flip=False, lift=0.0):
        """Bend a flat part (x right, y up, z out) onto the surface at (u, v)."""
        c, k = math.cos(turn), math.sin(turn); x, y = p.V[:, 0] * (-1 if flip else 1), p.V[:, 1]; uv = np.stack([at[0] + x * c - y * k, at[1] + x * k + y * c], 1); z = p.V[:, 2]
        p.V = s.at(uv, z + lift)[0]
        if flip != (s.sign < 0): p.F = [f[::-1] for f in p.F]
        return p

    def sewquilt(s, outline, quilt, margin=.004, lift=.0002, col=None, edge=.007, sink=.003, puff=0.0, **kw):
        """The threads of a quilted piece."""
        if not S.LEVEL: return
        cw, ch = quilt[:2]; L = np.asarray(outline, float); lo, hi = L.min(0), L.max(0); step = .004
        for sg in (1, -1):
            f = lambda p: p[0] / cw + sg * p[1] / ch; c = [f(p) for p in ((lo[0], lo[1]), (lo[0], hi[1]), (hi[0], lo[1]), (hi[0], hi[1]))]
            for i in range(math.ceil(min(c)), math.floor(max(c)) + 1):
                v = np.arange(lo[1], hi[1], step * ch / math.hypot(cw, ch)); q = np.stack([(i - sg * v / ch) * cw, v], 1); ok = within(L, q); ok[ok] = away(L, q[ok]) > margin; e = np.flatnonzero(np.diff(np.concatenate([[0], ok.astype(int), [0]])))
                for a, b in zip(e[::2], e[1::2]):
                    if b - a > 3: P, N = s.at(q[a:b], lift + swell(away(L, q[a:b]), min(hi - lo), edge, sink, puff)); stitch(P, N, col, **kw)


def stitch(line, up, col=None, pitch=.0050, ln=.0038, r=.00050, slant=.10, name='thread'):
    """A row of separate stitches: short lengths of thread that come out of the leather, lie on it and dive back in."""
    if not S.LEVEL: return
    col = LOOK.thread if col is None else col
    if S.LEVEL == 1: pitch, ln, r = pitch * 3.2, ln * 3.1, r * 1.5
    P = np.asarray(line, float); U = np.broadcast_to(np.asarray(up, float), P.shape); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    if s[-1] < pitch * 1.5: return
    n = int(s[-1] / pitch); d = (np.arange(n) + .5) * s[-1] / n; I = lambda x, Q: np.stack([np.interp(x, s, Q[:, k]) for k in range(3)], 1)
    a, b, u = I(d - ln / 2, P), I(d + ln / 2, P), I(d, U); u /= np.linalg.norm(u, axis=1)[:, None]; m = (a + b) / 2; t = b - a; t /= np.maximum(1e-9, np.linalg.norm(t, axis=1))[:, None]; w = np.cross(t, u); w /= np.maximum(1e-9, np.linalg.norm(w, axis=1))[:, None]; t = t * math.cos(slant) + w * math.sin(slant); w = np.cross(t, u)
    if S.LEVEL == 1:
        q = np.stack([m + t * x + w * y * r + u * r * 1.3 for x, y in ((-ln / 2, -1), (ln / 2, -1), (ln / 2, 1), (-ln / 2, 1))], 1).reshape(-1, 3); k = np.arange(n) * 4; return tris(q, np.concatenate([np.stack([k, k + 2, k + 1], 1), np.stack([k, k + 3, k + 2], 1)]), 'soft', col, smooth=60, name=name)
    ring = [(1, 0), (0, 1.12), (-1, 0)]; st = ((-.5, -.9, .60), (-.24, .30, 1.04), (.24, .30, 1.04), (.5, -.9, .60))
    V = np.stack([m + t * x * ln + w * c * r * g + u * (h * r + z * r * g) for x, h, g in st for c, z in ring], 1); k = np.arange(n)[:, None] * 12; F = []
    for i in range(3):
        for j in range(2): x = i * 3 + j; F += [(x, x + 4, x + 1), (x, x + 3, x + 4)]
    return tris(V.reshape(-1, 3), (k[:, :, None] + np.array(F)[None]).reshape(-1, 3), 'soft', col, smooth=70, name=name)


# ------------------------------------------------------------------------------------------------ small parts

def board(o, x, y): return frame(o, x, y)


def over(x, y, z, tilt=0.0, yaw=0.0):
    """A place on something that lies flat: x to the reader's right (the car's right), y forwards, z up."""
    return Matrix.Translation((x, y, z)) @ Matrix.Rotation(yaw, 4, 'Y') @ Matrix.Rotation(-tilt, 4, 'X') @ Matrix(((-1, 0, 0, 0), (0, 0, 1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))


def facing(p, to):
    """Turn a sheet of triangles so that most of it looks at a point."""
    F = np.array([f[:3] for f in p.F]); a, b, c = p.V[F[:, 0]], p.V[F[:, 1]], p.V[F[:, 2]]
    if (np.cross(b - a, c - a) * (np.asarray(to, float) - a)).sum() < 0: p.F = [f[::-1] for f in p.F]
    return p


def bodied(p, mid=None):
    """Turn the faces of a rounded thing that is not quite closed away from its middle."""
    mid = p.V.mean(0) if mid is None else np.asarray(mid, float); s = 0.0
    for f in p.F: a, b, c = p.V[f[0]], p.V[f[1]], p.V[f[2]]; s += np.dot(np.cross(b - a, c - a), (a + b + c) / 3 - mid)
    if s < 0: p.F = [f[::-1] for f in p.F]
    return p


def rect(w, h, r=.002, x=0.0, y=0.0, n=4): return rounded([(x - w / 2, y - h / 2), (x + w / 2, y - h / 2), (x + w / 2, y + h / 2), (x - w / 2, y + h / 2)], r, S.pick(1, 2, n))


def key(M, out, t, slot='gloss', col=0x0b0b0e, r=.0007, **kw):
    if not S.LEVEL: out, r = spare(out, 1, .0012, True), 0
    return plate(out, t, slot, col, M, r=r, seg=S.pick(1, 1, 3), **kw)


def ring(M, out, r, slot='metal', col=0xaab0b9, z=0.0, n=8, **kw): return tube([(M @ Vector((x, y, z)))[:] for x, y in out], r, slot, col, n=S.pick(4, 5, n), closed=True, **kw)


def strokes(M, lines, w=.0005, col=WHITE, size=1.0, slot='glow', z=.0002):
    """A symbol drawn with thin lines (points in thousandths of a metre)."""
    if S.LEVEL < 2: return
    V, F = [], []
    for L in lines:
        P = np.asarray(L, float) * .001 * size; t = np.gradient(P, axis=0); t /= np.maximum(1e-9, np.linalg.norm(t, axis=1))[:, None]; n = np.stack([-t[:, 1], t[:, 0]], 1) * w / 2; k = len(V)
        for p, q in zip(P, n): V += [(*(p - q), z), (*(p + q), z)]
        F += [(k + 2 * i, k + 2 * i + 2, k + 2 * i + 3, k + 2 * i + 1) for i in range(len(P) - 1)]
    p = Part(V, F, slot, col, name='symbols'); p.move(M); n = np.array(M.to_3x3() @ Vector((0, 0, 1)))
    f = p.F[0]; 
    if np.dot(np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]]), n) < 0: p.F = [f[::-1] for f in p.F]
    return p


arc = lambda x, y, r, a=0.0, b=TAU, n=18: [(x + r * math.cos(t), y + r * math.sin(t)) for t in np.linspace(a, b, n)]
SIGN = {'park': [arc(0, 0, 2.6), [(-.8, -1.5), (-.8, 1.5), (.4, 1.5), (1.0, 1.0), (1.0, .4), (.4, -.1), (-.8, -.1)], arc(0, 0, 3.7, 2.4, 3.9, 8), arc(0, 0, 3.7, -.75, .75, 8)],
        'hold': [arc(0, 0, 2.6), [(-1.2, -1.2), (0, 1.5), (1.2, -1.2)], [(-.7, -.2), (.7, -.2)], arc(0, 0, 3.7, 2.4, 3.9, 8), arc(0, 0, 3.7, -.75, .75, 8)],
        'window': [[(-3.2, -2.4), (3.2, -2.4), (3.2, 2.4), (-1.2, 2.4), (-3.2, .4), (-3.2, -2.4)], [(-3.2, .2), (3.2, .2)], [(.6, -1.8), (.6, 1.6)], [(-.3, .8), (.6, 1.7), (1.5, .8)]],
        'lock': [[(-1.8, -2), (1.8, -2), (1.8, .4), (-1.8, .4), (-1.8, -2)], [(-1.1, .4), *arc(0, 1.2, 1.1, PI, 0, 9), (1.1, .4)]],
        'open': [[(-1.8, -2), (1.8, -2), (1.8, .4), (-1.8, .4), (-1.8, -2)], [(-1.1, .4), *arc(0, 1.6, 1.1, PI, .4, 8)]],
        'boot': [[(-3.6, -.8), (-2.6, .6), (-.8, .9), (.6, 2.0), (2.8, 3.0)], [(-3.6, -.8), (-3.6, -1.6), (3.4, -1.6), (3.4, .2), (.8, .5)]],
        'mirror': [[(-3, -1.4), (-2.4, 1.6), (2.2, 1.8), (2.8, -1.2), (-3, -1.4)]],
        'lamp': [arc(0, .5, 1.5, -.7, PI + .7, 12), [(-.9, -.9), (.9, -.9)], [(-.6, -1.6), (.6, -1.6)], [(0, 2.6), (0, 3.4)], [(-2, 2.2), (-2.6, 2.8)], [(2, 2.2), (2.6, 2.8)]],
        'usb': [[(0, -3), (0, 2.6)], [(-.7, 1.8), (0, 2.8), (.7, 1.8)], [(0, -1.4), (1.5, -.2), (1.5, .8)], [(0, -2.2), (-1.5, -1.0), (-1.5, 0)]],
        'sos': [[(-2.2, 1.0), (-3.4, 1.0), (-3.4, .1), (-2.2, .1), (-2.2, -1), (-3.4, -1)], arc(0, 0, 1.0), [(3.4, 1.0), (2.2, 1.0), (2.2, .1), (3.4, .1), (3.4, -1), (2.2, -1)]],
        'play': [[(-1, -1.4), (-1, 1.4), (1.4, 0), (-1, -1.4)]], 'next': [[(-1.8, -1.2), (-1.8, 1.2), (0, 0), (-1.8, -1.2)], [(0, -1.2), (0, 1.2), (1.8, 0), (0, -1.2)]], 'back': [[(-.6, 1.8), (-2, .8), (-.6, -.2)], [(-2, .8), (1.2, .8), *arc(1.2, -.4, 1.2, PI / 2, -PI / 2, 8), (-.6, -1.6)]]}


def sign(M, name, size=1.0, col=WHITE, w=.00045): return strokes(M, SIGN[name], w, col, size)


def word(s, size, M, slot='glow', col=WHITE, depth=.0003, least=None, **kw):
    if S.LEVEL < (least or (1 if size > .012 else 2)): return
    return text(s, size, depth, slot, col, M @ Matrix.Translation((0, 0, depth / 2)), res=S.pick(1, 1, 2 if size < .012 else 3), **kw)


def screw(M, r=.0032, col=0x565a64):
    """A little Torx screw in its cup."""
    if S.LEVEL < 2: return
    lathe([(r * 1.45, -.0006), (r * 1.40, .0002), (r * 1.1, -.0004), (r * 1.02, -.0012)], 18, 'trim', 0x101114, M, name='screws'); lathe([(r, -.0012), (r * .92, .0004), (r * .6, .0008), (r * .52, .0008)], 18, 'metal', col, M, name='screws')
    lathe([(r * .52, .0008), (r * .48, -.0006), (0, -.0006)], 12, 'trim', S.INK, M, shape=lambda a: 1 + .16 * math.cos(6 * a), smooth=25, name='screws')


def sieve(put, outline, pitch, hole, slot='metal', col=0x8d9099, margin=None, to=(0, 1, 0), **kw):
    """Perforated sheet: every hole is really there. put(points (n, 2), depths) gives places in space."""
    if not S.LEVEL:
        L = np.asarray(outline, float)[::max(1, len(outline) // 12)]; n = len(L); return facing(tris(put(np.concatenate([L, [L.mean(0)]]), np.zeros(n + 1)), [(i, (i + 1) % n, n) for i in range(n)], slot, 0x2a2b30, **{'smooth': 25, 'name': 'sieve', **kw}), to)
    k = S.pick(9.0, 4.4, 1); pitch, hole = pitch * k, hole * k; L = np.asarray(outline, float); lo, hi = L.min(0), L.max(0); n1, n2 = int((hi[0] - lo[0]) / pitch) + 2, int((hi[1] - lo[1]) / (pitch * .866)) + 2
    J, I = np.meshgrid(np.arange(n2), np.arange(n1), indexing='ij'); c = np.stack([lo[0] + (I + .5 * (J % 2)) * pitch, lo[1] + J * pitch * .866], 2).reshape(-1, 2); c = c[within(L, c)]; c = c[away(L, c) > (pitch * .5 if margin is None else margin)]; c = c if len(c) else L.mean(0)[None]
    a = np.arange(6) * TAU / 6 + PI / 6; e = np.stack([np.cos(a), np.sin(a)], 1); R = pitch / math.sqrt(3); n = len(c); w = lambda r, z: put((c[:, None] + e[None] * r).reshape(-1, 2), np.full(n * 6, z)).reshape(n, 6, 3)
    layers = [w(R, 0.), w(hole, 0.)]; V = np.stack(layers, 1).reshape(-1, 3); m = 6 * len(layers); F = []
    for l in range(len(layers) - 1):
        for i in range(6): j = (i + 1) % 6; F += [(l * 6 + i, l * 6 + j, l * 6 + 6 + j), (l * 6 + i, l * 6 + 6 + j, l * 6 + 6 + i)]
    p = tris(V, (np.arange(n)[:, None, None] * m + np.array(F)[None]).reshape(-1, 3), slot, col, **{'smooth': 25, 'name': 'sieve', **kw}); return facing(p, to)


def dots(cloth, outline, pitch, r, col=0x07080a, margin=.006, lift=.0003, where=None):
    """Perforations in leather, too small to need a wall: dark six-sided pricks."""
    if S.LEVEL < 2: return
    L = np.asarray(outline, float); lo, hi = L.min(0), L.max(0); n1, n2 = int((hi[0] - lo[0]) / pitch) + 2, int((hi[1] - lo[1]) / pitch * 2) + 2
    J, I = np.meshgrid(np.arange(n2), np.arange(n1), indexing='ij'); c = np.stack([lo[0] + (I + .5 * (J % 2)) * pitch, lo[1] + J * pitch / 2], 2).reshape(-1, 2); c = c[within(L, c)]; c = c[away(L, c) > margin]
    if where: c = c[where(c)]
    a = np.arange(5) * TAU / 5; e = np.stack([np.cos(a), np.sin(a)], 1) * r; n = len(c); V = cloth.at((c[:, None] + e[None]).reshape(-1, 2), lift)[0]; f = np.array([(0, 1, 2), (0, 2, 3), (0, 3, 4)])
    return tris(V, (np.arange(n)[:, None, None] * 5 + (f if cloth.sign > 0 else f[:, ::-1])[None]).reshape(-1, 3), 'soft', col, name='pricks')



def towards(p, at):
    """Turn a skin so that it faces a point."""
    s = 0.0; at = np.asarray(at, float)
    for f in p.F: a, b, c = p.V[f[0]], p.V[f[1]], p.V[f[2]]; n = np.cross(b - a, c - a); s += np.dot(n, at - a) / (1e-6 + np.linalg.norm(at - a))
    if s < 0: p.F = [f[::-1] for f in p.F]
    return p


def frameto(o, x, y, look):
    """A place with its axes x and y, turned over if need be so that z points along `look`. Returns the matrix and the sign x got."""
    M = frame(o, x, y)
    return (M, 1) if (M.to_3x3() @ Vector((0, 0, 1))).dot(Vector(look)) > 0 else (frame(o, -Vector(x), y), -1)


def folds(lines, amp=.0011, w=.0034):
    """Creases: where leather has bent for years. lines: paths in (u, v). Returns the height function and extra points."""
    Ls = [spline(l, 6) for l in lines]

    def fn(uv):
        h = np.zeros(len(uv))
        for i, L in enumerate(Ls): d = away(L, uv, False); h += amp * (.72 + .28 * math.cos(i * 2.1)) * (-np.exp(-(d / w) ** 2) + .55 * np.exp(-((d - 2.1 * w) / w) ** 2))
        return h
    pts = []
    for L in Ls:
        q = even(L, .0035); t = np.gradient(q, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; n = np.stack([-t[:, 1], t[:, 0]], 1)
        for o in (-2.2, -1.1, -.45, 0, .45, 1.1, 2.2): pts.append(q + n * w * o)
    return fn, np.concatenate(pts)


def along(spec, n):
    """Rows of numbers at stations (first two: a place in the plane) made smooth and evenly spaced. Returns lengths, rows, normals."""
    Q = spline(np.asarray(spec, float), 14); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q[:, :2], axis=0), axis=1))]); d = np.linspace(0, s[-1], n)
    R = np.stack([np.interp(d, s, Q[:, k]) for k in range(Q.shape[1])], 1); t = np.gradient(R[:, :2], axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; return d, R, np.stack([-t[:, 1], t[:, 0]], 1)


def ribbon(line, ups, w, slot, col, t=.0012, rows=7, **kw):
    """Webbing: a flat band with the raised lines of its weave."""
    n = S.pick(1, 1, rows); x = wide(-w / 2, w / 2, n * 4 + 1); h = t * (.55 + .45 * np.cos((x / w) * TAU * n)) if n > 1 else np.full(len(x), t)
    return sweep(line, [(a, b) for a, b in zip(x, h)] + [(a, -t * .5) for a in (w / 2, -w / 2)], slot, col, up=ups, **{'smooth': 60, 'name': 'belt', **kw})


def bolt(M, r=.0085, col=TITAN, n=6, **kw):
    """A hexagon bolt head on a washer."""
    if S.LEVEL < 2: return
    lathe([(r * 1.35, 0), (r * 1.35, r * .18), (r * 1.2, r * .24)], 20, 'metal', col, M, **{'name': 'bolts', **kw}); lathe([(r, r * .2), (r, r * .82), (r * .82, r * 1.0), (0, r * 1.0)], n, 'metal', col, M, smooth=20, **{'name': 'bolts', **kw})


# ------------------------------------------------------------------------------------------------ seats
# A seat is made of slabs (backrest, cushion, headrest), each from a table of sections. Its own frame: x across, y up from the FLOOR,
# z forward from the crease between cushion and backrest. seat() puts it into the car.

LINES = 'mid seam ramp crest edge side wrap back low hind end'.split()


class Slab:
    """A padded body. rows, from the bottom up (cushion: from the rear to the front): (y, z, half width of the flat middle, half width,
    how far the bolsters stand out [, cushion: how deep the sides hang, 0..1]).
    thick: from front to back; crown, foot: over what length the top and the bottom are rounded shut; close: how wide the closed end stays;
    fat: how round the bolsters are. Gives front and hind (Cloths; v along the rows), u[name]: the lines that run up it (LINES), at(y): v at a height."""

    def __init__(s, rows, thick=.082, crown=.060, close=.22, foot=0.0, fat=.036, cushion=False, nv=130, nu=201):
        v, R, T = along([(q[1], q[0], *q[2:]) if cushion else q for q in rows], nv)
        if cushion: T = T[:, ::-1]; T = T if T[nv // 4][0] > 0 else -T
        C = R[:, [1, 0]] if cushion else R[:, :2]; a, w, hb = R[:, 2], R[:, 3], R[:, 4]; c = np.maximum(w - fat, a + .004); o = np.zeros_like(a); e = np.minimum(.015, fat * .42)
        if cushion:
            g = R[:, 5]; X = np.stack([o, a, a + .30 * (c - a), c, w - e, w, w - .001, w - .010, w - .016], 1); F = np.stack([o, o + .002, .44 * hb, hb, hb - .006, hb * .5 - .020 * g, -.046 * g, -.095 * g, -.13 * g], 1)
        else:
            t = thick / .082; X = np.stack([o, a, a + .30 * (c - a), c, w - e, w, w - .002, w - .014, np.maximum(w - .060, w * .6), w * .42, o], 1); F = np.stack([o, o + .003, .44 * hb, hb, hb - .006, hb * .5 - .017 * t, o - .034 * t, o - .054 * t, o - .072 * t, o - .080 * t, o - .082 * t], 1)
            for r, q in ((crown, (v - (v[-1] - crown)) / max(crown - .0012, 1e-6)), (foot, (foot - v) / max(foot - .0012, 1e-6))):
                if r: j = np.sqrt(1 - .9992 * np.clip(q, 0, 1) ** 2.4)[:, None]; X = X * (close + (1 - close) * j); F = F * j - .034 * t * (1 - j)
        m = slice(int(nv * .12), int(nv * .62)); U = np.concatenate([[0], np.cumsum(np.hypot(np.diff(X[m], axis=1), np.diff(F[m], axis=1)).mean(0))]); s.u = dict(zip(LINES, U)); s.end = U[-1]
        us = wide(-U[-1], U[-1], nu); x, f = pch(U, X.T)(np.abs(us)).T * np.sign(us)[None], pch(U, F.T)(np.abs(us)).T; P = np.stack([x, C[:, None, 0] + T[:, None, 0] * f, C[:, None, 1] + T[:, None, 1] * f], 2)
        mid = P[nv // 2, nu // 2]; s.front = Cloth(us, v, P, mid + ((0, 2, .3) if cushion else (0, .1, 2))); s.v, s.key = v[-1], R[:, 0]; s.at = lambda y: float(np.interp(y, s.key, v))
        k = s.u; m = lambda a: [0, *(x * sg for x in a for sg in (-1, 1))]; s.front.lines = m([k['seam'] * .55, k['seam'], k['ramp'], k['crest'], k['edge'], (k['edge'] + k['side']) / 2, k['side'], *([] if cushion else [k['wrap']])])
        if not cushion: h = nu // 2; s.hind = Cloth(us, v, np.concatenate([P[:, h:-1], P[:, :h + 1]], 1), mid - (0, 0, 3)); s.hind.lines = m([s.end - k[x] for x in ('low', 'back', 'wrap', 'side')])


def lidded(sl, look=None, ends=(1,), w='wrap', r=None, name='seat back'):
    """Closes the narrow slot that is left between front and hind at the top (ends: 1) or the bottom (0) of a Slab."""
    look = look or LOOK; c = sl.front; u = sl.u[w] * .985
    for e in ends:
        v = sl.v - .0010 if e else .0010; X = wide(-u, u, S.pick(9, 15, 41)); P = c.at([(x, v) for x in X])[0]; H = sl.hind.at([(x, v) for x in wide(-sl.end + u, sl.end - u, 90)])[0]; H = H[np.argsort(H[:, 0])]; Q = np.stack([P[:, 0], np.interp(P[:, 0], H[:, 0], H[:, 1]), np.interp(P[:, 0], H[:, 0], H[:, 2])], 1); R = max(.0018, float(np.median(np.linalg.norm(P - Q, axis=1))) * .42 + .0004); M_ = (P + Q) / 2 - np.array((0, R * (.70 if e else -.70), 0))
        tube([tuple(p) for p in M_], lambda t: (R if callable(r) or r is None else r) * max(.06, 1 - abs(2 * t - 1) ** 5), 'leather', look.hide, n=S.pick(4, 6, 10), name=name)


def fill(c, o, look=None, pattern=None, slot=None, col=None, name='seat insert', fine=True, sewn=True, holes=(), **kw):
    """An insert in the pattern of the look. o: its outline on the Cloth c. Patterns: ('diamond', width, height, depth), ('pleat', width,
    depth) upright rolls, ('roll', height, depth) lying ones, ('perf', pitch) smooth and pricked, ('plain',),
    ('tartan', ground colours...), ('stripe', width, colour)."""
    look = look or LOOK; kind, *q = pattern or look.pattern; slot, col = slot or look.insert_slot, look.insert if col is None else col; e = dict(edge=.007, sink=.0030, puff=.002); o = np.asarray(o, float); a = dict(holes=holes, name=name, **kw)
    if kind == 'diamond':
        t = (*q[:3], 8 if fine else 5); p = c.pane(o, slot, col, quilt=t, **e, **a)
        if fine and sewn and not holes: c.sewquilt(o, t, .0035, puff=.002, r=.00052, lift=.0002 + kw.get('lift', 0))
        return p
    if kind in ('pleat', 'roll'): return c.pane(o, slot, col, pleat=(0 if kind == 'pleat' else 1, q[0], q[1], *([0.0] if kind == 'pleat' and o[:, 0].min() < 0 < o[:, 0].max() else [])), res=.016, **e, **a)
    p = c.pane(o, slot, col, res=.011, edge=.008, sink=.0032, puff=.0055, **a)
    if kind == 'perf' and fine: dots(c, o, q[0] if q else .0062, .00085, 0x0a0a0c, .012, .0068 + kw.get('lift', 0))
    if kind == 'stripe': plaid(c, o, [(0, q[0], q[1], 1e9)], .0060)
    if kind == 'tartan': plaid(c, o, q[0], .0058, col)
    return p


def blend(a, b, t):
    """A colour between two."""
    f = lambda k: round(lerp(a >> k & 255, b >> k & 255, t)) << k; return f(16) | f(8) | f(0)


def plaid(c, o, bands, lift=.0008, ground=None):
    """Woven stripes over a piece of cloth. bands: (axis: 0 upright, 1 lying; width; colour; distance between two; [offset]). ground: the colour
    of the cloth: then a stripe is half ground, half thread, and strong only where it crosses one of its own colour, as in a real tartan."""
    if not S.LEVEL: return
    lo, hi = o.min(0) + .006, o.max(0) - .006; laid = []
    for i, (ax, w, col, gap, *of) in enumerate(bands):
        mid = (lo[ax] + hi[ax]) / 2 + (of[0] if of else 0); n = int((hi[ax] - lo[ax]) / gap) + 1
        for k in range(-n, n + 1):
            a, b = max(lo[ax], mid + k * gap - w / 2), min(hi[ax], mid + k * gap + w / 2)
            if b - a < w * .4: continue
            m = S.pick(2, 9, 40); r = (a, b, lo[1], hi[1], 2, m) if ax == 0 else (lo[0], hi[0], a, b, S.pick(2, 7, 24), 2); c.band(*r, 'soft', col if ground is None else blend(ground, col, .46), lift + i * .0002, name='weave'); laid.append((ax, a, b, col))
    if ground is None: return
    for ax, a, b, col in laid:
        for bx, e, f, c2 in laid:
            if ax == 0 and bx == 1 and col == c2 and min(b - a, f - e) > S.pick(1, .006, .001): c.band(a, b, e, f, 2 if b - a < .012 else S.pick(2, 2, 4), 2 if f - e < .012 else S.pick(2, 2, 4), 'soft', col, lift + (len(bands) + .5) * .0002, name='weave')


def dress(sl, v0, v1, look=None, vi=None, tip=0.0, out=0, strip=True, wear_=(), fine=True, bolster=None, pipe=True, lap=.0005):
    """Upholster a slab from v0 to v1: an insert in the middle up to vi (its end pointed by tip), a smooth piece beyond it, a bolster on
    each side, an outer strip in the accent leather, seams, stitches and piping. wear_: creases on the bolster of side `out`, as v values."""
    look = look or LOOK; c, u = sl.front, sl.u; a, ed, si, wr = u['seam'], u['edge'], u['side'], u['wrap']; vi = v1 if vi is None else vi; bc = look.hide if bolster is None else bolster
    n = lambda *q: np.array(q)
    top = [(a - lap, vi), (a * .42, vi + tip), (-a * .42, vi + tip), (-a + lap, vi)] if tip else [(a - lap, vi), (-a + lap, vi)]
    o = rounded([(-a + lap, v0), (a - lap, v0), *top], [.004, .004, *([.004, .02, .02, .004] if tip else [.010, .010])], 4); fill(c, o, look, fine=fine)
    if v1 - vi > .02:                                                              # the smooth part beyond the insert
        q = rounded([(-a + lap, v1), *[(x, y + .0012) for x, y in top[::-1]], (a - lap, v1)], [.004, .004, *([.02, .02, .004] if tip else [.004]), .004], 4); fn = ex = None
        c.pane(q, 'leather', look.hide, res=.0095, edge=.008, sink=.0030, puff=.0050, name='seat pad'); s = sorted(tuple(p) for p in o if p[1] > min(vi, vi + tip) - .0005); s = [(-a, vi), *s, (a, vi)]; c.pipe(s, .0013, 'soft', look.dark, -.0012, name='seam'); s = [q for q in s if abs(q[0]) < a - .008]; s = [(-a + .007, s[0][1]), *s, (a - .007, s[-1][1])]; c.sew(s, .0045); c.sew(s, -.0045)
    for sg in (1, -1):
        m = lambda pts: [(sg * x, y) for x, y in pts]; fn = ex = None
        if best() and len(wear_): fn, ex = folds([m([(lerp(a, ed, .25), v), (lerp(a, ed, .6), v + .012 * (1 if i % 2 else -.4)), (lerp(a, ed, .97), v + .02)]) for i, v in enumerate(wear_ if sg == out else wear_[:1])])
        e = ed if strip else wr; c.pane(m([(a + lap, v0), (e - lap, v0), (e - lap, v1), (a + lap, v1)]), 'leather', bc, res=.0090, edge=.005, sink=.0024, fn=fn, extra=ex, name='seat bolster')
        s = m([(a, v0 + .005), (a, v1)]); c.pipe(s, .0011, 'soft', look.dark, -.0012, name='seam'); c.sew(s, sg * -.0044)
        if strip:
            c.pane(m([(ed + lap, v0), (wr - lap, v0), (wr - lap, v1), (ed + lap, v1)]), 'leather', look.hide2, res=.0090, edge=.004, sink=.0020, name='seat strip')
            s = m([(ed, v0), (ed, v1)]); c.pipe(s, .0011, 'soft', look.dark, -.0010, name='seam'); c.twin(s, .0046)
        if pipe: c.pipe(m([(wr, v0), (wr, v1)]), .0024, 'leather', look.cord, .0004, name='piping'); c.sew(m([(wr - .007, v0 + .01), (wr - .007, v1 - .01)]))


def embroider(c, s, size, at, look=None, col=None, lift=.0052, shear=.18, slot='soft', **kw):
    """Words sewn on a Cloth at (u, v), upright, to be read from the front."""
    if best() and s: return c.lay(text(s, size, .0008, slot, (look or LOOK).thread if col is None else col, shear=shear, res=3, **kw), at, lift=lift, flip=c.sign * np.sign(c.at([at])[1][0][2] or 1) < 0)


def headrest(look, y0, y1, z, w=.130, thick=.095, lean=-.10, wings=.010, posts=.055, foot=None, insert=True, words=None, crown=.052):
    """A separate headrest between two heights; z: its front at y0; posts: where the steel tubes stand (None: a broad stem)."""
    h = y1 - y0; q = lambda t: (y0 + h * t, z + lean * h * t + .020 * t * t, w * .66, w * (1 - .10 * (2 * t - 1) ** 2), wings); sl = Slab([q(t) for t in wide(0, 1, 7)], thick, crown, .80, crown, fat=.026, nv=90, nu=161); c, b, u = sl.front, sl.hind, sl.u; v = sl.v; si = u['side']; p0, p1 = .030, v - .034
    pad = rounded([(-u['seam'], p0), (u['seam'], p0), (u['seam'], p1), (-u['seam'], p1)], .022, 6)
    c.pane([(-si, .0008), (si, .0008), (si, v - .0008), (-si, v - .0008)], 'leather', look.hide, res=.0095, edge=S.pick(0, .003, .003), sink=.0012, holes=[pad], name='headrest')
    (c.pane(pad, look.insert_slot, look.insert, res=.011, edge=.007, sink=.0026, puff=.005, name='headrest') if insert else c.pane(pad, 'leather', look.hide2, res=.011, edge=.007, sink=.0026, puff=.005, name='headrest'))
    c.pipe(pad, .0010, 'soft', look.dark, -.0012, closed=True, step=.006, name='seam'); c.sew(inset(pad, -.0050), closed=True)
    e = sl.end - si; b.pane([(-e, .0008), (e, .0008), (e, v - .0008), (-e, v - .0008)], 'leather', look.hide, res=.012, edge=S.pick(0, .003, .003), sink=.0012, name='headrest')
    for sg in (1, -1): c.pipe([(sg * si, .004), (sg * si, v - .004)], .0022, 'leather', look.cord, S.pick(-.0012, -.0004, .0002), name='piping'); c.sew([(sg * (si - .007), .02), (sg * (si - .007), v - .02)])
    if words: embroider(c, words, .030, (0, (p0 + p1) / 2), look)
    lidded(sl, look, (0, 1), 'side', name='headrest')
    zc = z - thick * .52
    if posts:
        for sg in (1, -1):
            tube([(sg * posts, y0 - S.pick(.036, .044, .085), zc + S.pick(.0065, .0078, .012)), (sg * posts, y0 + .03, zc)], .0056, 'metal', STEEL, n=S.pick(5, 8, 16), name='headrest post'); lathe([(.0125, -.004), (.0122, .004), (.0095, .0065), (.0060, .0065)], S.pick(8, 12, 26), 'trim', look.plastic, frame((sg * posts, y0 - .030, zc + .0065), (1, 0, 0), (0, .10, 1)) @ Matrix.Rotation(PI, 4, 'X'), name='headrest post')
            if best(): [box((sg * posts, y0 - .012 + i * .012, zc + .0065), (.0118, .0016, .0118), 'trim', 0x101114, r=.0003, seg=1, name='headrest post') for i in range(2)]
    else: box((0, y0 - .010, zc + .004), (.120, .090, .030), 'trim', look.plastic, r=.010, seg=S.pick(1, 2, 5), name='headrest post')
    return sl


def rolls(look, w, spots, slot='leather', col=None, thread=True):
    """Soft rolls that close the gap between cushion and backrest. spots: (y, z, radius)."""
    for i, (y, z, r) in enumerate(spots):
        n = S.pick(3, 5, 25); a = [(x, y, z) for x in wide(-w, w, n)]; sweep(a, circle(r, S.pick(6, 8, 18), (1, .92)), slot, look.hide if col is None else col, up=(0, .8, .6), scale=lambda t: 1 - .10 * abs(2 * t - 1) ** 6, smooth=70, name='seat roll')
        if thread and i < len(spots) - 1: stitch([(x, y + r * .76, z - r * .52) for x in wide(-w * .95, w * .95, 30)], (0, .8, -.4))


def seatbase(out, look, lift=0.0, w=.206, keys='manual', skirt=True, bright=ALU, length=.56):
    """What a seat stands on: a skirt, keys on the door side ('electric', 'manual', None), rails and bolts. lift: how much higher the seat is mounted."""
    D = -lift
    for sg in (1, -1):
        M, fl = frameto((sg * w, 0, 0), (0, 0, 1), (0, 1, 0), (sg, 0, 0)); K = lambda z, y: M @ Matrix.Translation((z * fl, y, .016))
        if skirt:
            o = rounded([(-.040, .070 + D), (.430, .070 + D), (.495, .135), (.485, .207), (.295, .191), (.075, .207), (-.030, .227)], [.012, .02, .02, .01, .05, .05, .015], 5); L = [(z * fl, y) for z, y in o]; plate(L[::fl], .016, 'trim', look.plastic, M, r=.005, seg=S.pick(1, 2, 4), name='seat skirt')
            screw(K(.400, .097 + D * .5)); screw(K(.0, .097 + D * .5))
        if sg == out and keys == 'electric':
            c = K(.080, .145); lathe([(.021, 0), (.021, .0010), (.019, .0016)], 32, 'gloss', PIANO, c, name='seat keys'); lathe([(.0155, .001), (.0155, .0075), (.0135, .0095), (0, .0090)], 30, 'metal', bright, c, name='seat keys')
            key(K(.225, .153), rounded([(-.040, -.0055), (.034, -.0070), (.040, .0), (.034, .0070), (-.040, .0055)], .005, 4), .0085, 'metal', bright, .0030, name='seat keys'); key(K(.143, .161) @ Matrix.Rotation(-.22 * fl, 4, 'Z'), rounded([(-.0065, -.024), (.0065, -.024), (.0080, .024), (-.0080, .024)], .005, 4), .0085, 'metal', bright, .0030, name='seat keys')
            for i in range(4): a = i * PI / 2; strokes(c @ Matrix.Translation((math.cos(a) * .0100, math.sin(a) * .0100, .0096)) @ Matrix.Rotation(a, 4, 'Z'), [[(-.8, -1.2), (.7, 0), (-.8, 1.2)]], .0005, 0x22242a, slot='trim')
        if sg == out and keys == 'manual':                                         # a ribbed wheel for the height and a long lever for the backrest
            c = K(.330, .150); n = S.pick(12, 28, 112); lathe([(.030, 0), (.031, .003), (.031, .015), (.028, .019), (.020, .020), (.018, .017), (0, .017)], n, 'trim', 0x1c1d22, c, shape=(lambda a: 1 + .022 * math.cos(28 * a)) if best() else None, smooth=30, name='seat keys'); lathe([(.0165, .0172), (.0155, .0184), (0, .0186)], S.pick(8, 14, 30), 'metal', bright, c, name='seat keys')
            q = [(-.018, -.012), (.020, -.014), (.120, -.007), (.128, .002), (.118, .009), (.016, .014), (-.016, .012)]; key(K(-.012, .205), [(x * fl, y) for x, y in rounded(q, .007, 5)][::fl], .012, 'trim', 0x1c1d22, .004, name='seat keys')
        x = sg * (w - .056); L = length
        box((x, .030 + D, L * .43), (.034, .030, L), 'metal', 0x6d717b, r=.003, seg=S.pick(1, 1, 2), name='seat rail'); box((x, .052 + D, L * .41), (.022, .022, L * .9), 'trim', 0x15161a, r=.003, seg=1, name='seat rail')
        for z in (-.019, L * .875): box((x, .012 + D, z), (.046, .012, .060), 'trim', 0x1a1b20, r=.004, seg=2, name='seat rail'); bolt(over(x, .018 + D, z))
        box((x, (.147 + .052 + D) / 2, .236), (.020, .095 + lift, .42), 'trim', 0x15161a, r=.004, seg=1, name='seat rail')
    tube(spline([(-.105, .060 + D, .496), (-.100, .062 + D, .541), (.100, .062 + D, .541), (.105, .060 + D, .496)], 5), .0065, 'metal', TITAN, n=S.pick(5, 8, 12), name='seat rail')
    box((0, .140, .256), (.33, .05, .46), 'trim', 0x101115, r=.012, seg=2, name='seat pan'); box((0, .262, -.018), (.38, .06, .05), 'trim', 0x0c0c0f, r=.004, seg=1, name='seat pan')


def hinges(look, x=.212, y=.271, z=-.009, r=.036, slot='trim', col=None, cap=('metal', ALU)):
    """Round covers over the joints of the backrest."""
    for sg in (1, -1):
        M = frame((sg * x, y, z), (0, 0, -sg), (0, 1, 0)); k = r / .036; lathe([(.034 * k, -.030), (.036 * k, .004), (.033 * k, .009), (.026 * k, .011), (0, .0115)], S.pick(10, 18, 40), slot, look.plastic if col is None else col, M, name='hinge'); lathe([(.024 * k, .0110), (.023 * k, .0125), (.021 * k, .0120)], S.pick(8, 14, 32), *cap, M, name='hinge')


def slits(sl, look, at, w=.075, h=.022, slot='trim', col=None):
    """Slots for shoulder belts: a dark mouth with a rounded frame in the front and in the back of a slab. at: [(u, v), ...]"""
    for u, v in at:
        o = rect(w, h, h * .48, u, v, n=8); sl.front.pane(o, 'trim', 0x060608, res=.02, edge=0, lift=.0012, name='belt slot'); sl.front.rib(o, [(-.0060, -.003), (-.0052, .0026), (-.0020, .0046), (.0020, .0046), (.0052, .0026), (.0060, -.003)], slot, look.plastic if col is None else col, closed=True, step=.006, name='belt slot')
        b = rect(w, h, h * .48, -u * .9, v, n=6); sl.hind.pane(b, 'trim', 0x060608, res=.02, edge=0, lift=.0014, name='belt slot'); sl.hind.pipe(b, .0042, slot, look.plastic if col is None else col, closed=True, step=.008, name='belt slot')


# rows: y above the floor, z from the crease, half width of the flat middle, half width, bolster [, depth of the sides]
BACKS = {
    'sport': [(.287, .000, .112, .206, .056), (.355, -.016, .111, .230, .104), (.445, -.034, .112, .245, .130), (.535, -.052, .115, .249, .128), (.625, -.070, .121, .249, .104), (.705, -.086, .128, .251, .076), (.775, -.098, .132, .243, .050), (.835, -.108, .130, .218, .024), (.885, -.117, .122, .190, .010)],
    'bucket': [(.287, .000, .112, .205, .060), (.355, -.016, .112, .226, .100), (.445, -.035, .114, .238, .120), (.535, -.053, .120, .240, .110), (.625, -.070, .128, .243, .086), (.705, -.085, .134, .252, .078), (.770, -.096, .134, .254, .072), (.825, -.104, .126, .236, .058), (.875, -.110, .112, .196, .044), (.935, -.114, .098, .160, .040), (.995, -.116, .092, .146, .040), (1.05, -.120, .084, .130, .030), (1.105, -.130, .072, .108, .008)],
    'race': [(.280, .000, .116, .212, .085), (.350, -.018, .116, .232, .135), (.440, -.040, .118, .242, .150), (.530, -.060, .126, .243, .130), (.620, -.080, .134, .246, .100), (.700, -.096, .140, .256, .094), (.765, -.108, .140, .260, .104), (.825, -.117, .130, .244, .112), (.880, -.123, .116, .214, .130), (.940, -.127, .108, .190, .146), (1.000, -.130, .104, .180, .144), (1.060, -.134, .098, .166, .116), (1.115, -.142, .088, .140, .050)],
    'classic': [(.290, .000, .196, .246, .010), (.360, -.020, .200, .254, .014), (.440, -.041, .202, .257, .016), (.520, -.063, .202, .257, .015), (.600, -.084, .200, .254, .013), (.680, -.106, .194, .246, .010), (.745, -.124, .180, .232, .006), (.795, -.139, .160, .208, .002)],
    'lounge': [(.285, .000, .140, .220, .030), (.355, -.015, .142, .240, .052), (.445, -.034, .146, .250, .062), (.535, -.054, .150, .254, .058), (.625, -.074, .154, .256, .050), (.705, -.090, .156, .254, .042), (.780, -.104, .152, .244, .032), (.845, -.115, .142, .222, .022), (.900, -.126, .126, .192, .010)]}
SEATS = {
    'sport': [(.268, .004, .113, .206, .050, 1), (.245, .076, .115, .220, .068, 1), (.236, .166, .117, .229, .078, 1), (.244, .266, .121, .232, .070, 1), (.260, .356, .129, .232, .052, .95), (.271, .428, .140, .228, .034, .75), (.268, .486, .150, .220, .018, .5), (.243, .521, .153, .212, .009, .3), (.203, .533, .152, .205, .005, .2), (.168, .529, .150, .200, .003, .15)],
    'bucket': [(.262, .004, .113, .206, .060, 1), (.236, .076, .115, .220, .080, 1), (.226, .166, .118, .229, .088, 1), (.236, .266, .122, .232, .078, 1), (.256, .356, .130, .231, .056, .95), (.270, .428, .140, .226, .034, .75), (.268, .482, .148, .218, .018, .5), (.244, .515, .151, .210, .009, .3), (.206, .527, .150, .204, .005, .2), (.172, .523, .148, .200, .003, .15)],
    'race': [(.250, .004, .118, .212, .090, 1), (.222, .076, .120, .226, .110, 1), (.212, .166, .124, .234, .112, 1), (.224, .266, .130, .236, .096, 1), (.248, .356, .138, .234, .066, .95), (.264, .420, .146, .228, .038, .75), (.262, .468, .152, .220, .018, .5), (.240, .500, .154, .212, .009, .3), (.204, .512, .152, .206, .005, .2), (.172, .508, .150, .202, .003, .15)],
    'classic': [(.268, .002, .198, .246, .008, 1), (.262, .076, .202, .254, .012, 1), (.262, .166, .206, .259, .014, 1), (.268, .266, .208, .261, .013, 1), (.277, .356, .208, .261, .011, .95), (.282, .430, .206, .258, .008, .8), (.274, .490, .202, .252, .005, .6), (.246, .527, .198, .245, .003, .4), (.206, .540, .196, .240, .002, .25), (.166, .534, .194, .236, .002, .15)],
    'lounge': [(.272, .004, .142, .222, .028, 1), (.258, .076, .146, .240, .040, 1), (.252, .166, .150, .250, .046, 1), (.258, .266, .156, .254, .042, 1), (.271, .356, .164, .254, .034, .95), (.280, .434, .172, .250, .024, .8), (.275, .498, .178, .242, .013, .55), (.248, .536, .180, .234, .007, .35), (.206, .549, .178, .227, .004, .22), (.166, .543, .176, .222, .002, .15)]}


def seat(kind, x, out, look=None, lift=None, z=None, fine=True, **opt):
    """One seat round x. kind: 'sport' (1990s: big bolsters, headrest on posts), 'bucket' (one piece, a hard shell showing round the
    pads, slots for belts), 'race' (shell with wings round the head, loose pads; add harness()), 'classic' (low back, wide and flat, bright
    trim), 'lounge' (broad and soft, large headrest). out: which side the door is on. lift: how much higher than usual it is mounted (default:
    as the car's eye height asks). z: where the crease is. fine=False: fewer stitches, for the seat the driver sits in."""
    look = look or LOOK; lift = S.EYE[1] - S.FLOOR - 1.003 if lift is None else lift; z = S.EYE[2] - .143 if z is None else z
    with gather() as g: globals()['_' + ('shell' if kind in ('bucket', 'race') else kind)](kind, out, look, lift, fine, **opt)
    return g.move(Matrix.Translation((x, S.FLOOR + lift, z)))


def backpanel(sl, look, y0, y1, slot='trim', col=None, pocket=True, edge=None):
    """The back of a backrest: a hard or leather panel, with a map pocket."""
    b, e = sl.hind, sl.end - sl.u['wrap']; b.pane([(-e, .0), (e, .0), (e, sl.v - .001), (-e, sl.v - .001)], slot, look.plastic if col is None else col, res=.016, edge=.004, sink=.0015, name='seat back')
    if pocket:
        w = e * .70; o = rounded([(-w, sl.at(y0)), (w, sl.at(y0)), (w * .96, sl.at(y1)), (-w * .96, sl.at(y1))], [.03, .03, .008, .008], 5); b.pane(o, 'leather', look.hide, res=.018, edge=.006, sink=.0036, puff=.006, lift=.0060, wall=.006, name='seat pocket'); b.pipe([(-w * .955, sl.at(y1)), (w * .955, sl.at(y1))], .0030, 'leather', look.cord, .0050, name='seat pocket'); b.sew([(-w * .93, sl.at(y1) - .012), (w * .93, sl.at(y1) - .012)], lift=.0105)


def _sport(kind, out, look, lift, fine, words=None, top=.700, keys='manual', rest=True):
    b, c = Slab(BACKS['sport'], .088, .046, .62, fat=.044), Slab(SEATS['sport'], cushion=True, fat=.042); vt = b.v; u = b.u; f = b.front; sh = b.at(.765)
    dress(b, .0, sh, look, vi=b.at(top), tip=.022, out=out, wear_=(.055, .092, .155, .40), fine=fine)
    # -- shoulders: one piece over the whole width, a hump in its lower edge
    a, wr = u['seam'], u['wrap']; q = [(-wr + .0005, sh + .0012), (-a, sh + .0012), (a, sh + .0012), (wr - .0005, sh + .0012), (wr - .0005, vt - .001), (-wr + .0005, vt - .001)]
    f.pane(q, 'leather', look.hide, res=.0095, edge=.005, sink=.0022, puff=.003, name='seat shoulder'); s = [(-wr, sh + .0006), (wr, sh + .0006)]; f.pipe(s, .0011, 'soft', look.dark, -.0012, name='seam'); f.twin(s, .0050)
    for sg in (1, -1): f.pipe([(sg * wr, sh), (sg * wr, vt * .985)], .0024, 'leather', look.cord, .0004, name='piping')
    if words: embroider(f, words, .030, (0, (sh + b.at(top)) / 2 + .012), look)
    lidded(b, look)
    backpanel(b, look, .33, .60)
    if rest: headrest(look, .905, 1.085, -.090, words=look.badge)
    # -- cushion
    ve = c.v; cf = c.at(.375); dress(c, .035, ve - .001, look, vi=cf, tip=-.020, out=out, wear_=(.050, .085, .33), fine=fine)
    rolls(look, .112, ((.245, .040, .0165), (.262, .010, .0165), (.290, .000, .0150))); seatbase(out, look, lift, keys=keys); hinges(look)


def _classic(kind, out, look, lift, fine, rest=True, words=None, keys=None):
    b, c = Slab(BACKS['classic'], .078, .040, .80, fat=.026), Slab(SEATS['classic'], cushion=True, fat=.026); f, u, vt = b.front, b.u, b.v; br = look.bright; a, si = u['seam'], u['wrap']
    pl = look.pattern if look.pattern[0] in ('pleat', 'roll') else ('pleat', .046, .0085)
    # -- pleats in a plain border, piping between them, a bright moulding round the edge of the back
    for sl, v0, v1 in ((b, .020, vt - .052), (c, .030, c.at(.452))):
        q, u = sl.front, sl.u; a, si, v = u['seam'], u['wrap'], sl.v; o = rounded([(-a, v0), (a, v0), (a, v1), (-a, v1)], [.004, .004, .030, .030], 6); fill(q, o, look, pl); q.pane([(-si, .0008), (si, .0008), (si, v - .001), (-si, v - .001)], 'leather', look.hide, res=.0125, edge=.005, sink=.0020, holes=[inset(o, -.0014)], name='seat border')
        q.pipe(inset(o, -.0006), .0026, 'leather', look.cord, .0002, closed=True, name='piping'); q.sew(inset(o, -.0085), closed=True)
        for sg in (1, -1): q.pipe([(sg * u['side'], .004), (sg * u['side'], v - .006)], .0022, 'leather', look.cord, name='piping')
    u = b.u; r = [(-u['wrap'], .01), *[(-u['wrap'], x) for x in wide(.05, vt * .93, 8)], (-u['wrap'] * .90, vt * .988), (0, vt * .992), (u['wrap'] * .90, vt * .988), *[(u['wrap'], x) for x in wide(vt * .93, .05, 8)], (u['wrap'], .01)]
    f.rib(r, [(-.0058, -.002), (-.0050, .0022), (0, .0040), (.0050, .0022), (.0058, -.002)], *br, step=.008, lift=.0006, name='seat moulding'); backpanel(b, look, .36, .56, 'leather', look.hide, pocket=False)
    if words: embroider(b.hind, words, .040, (0, b.at(.60)), look)
    lidded(b, look)
    # -- wide side plates with a bright edge, a chromed lever, the frame
    for sg in (1, -1):
        M, fl = frameto((sg * .238, 0, 0), (0, 0, 1), (0, 1, 0), (sg, 0, 0)); o = rounded([(-.075, .130), (.420, .130), (.485, .165), (.480, .196), (.05, .196), (.012, .285), (-.030, .330), (-.070, .320)], [.02, .03, .02, .01, .04, .03, .02, .02], 6); L = np.array([(z_ * fl, y) for z_, y in o][::fl]); plate(L, .016, 'trim', look.plastic, M, r=.005, seg=S.pick(1, 2, 4), name='seat side'); ring(M, inset(L, .008), .0016, *br, z=.0155, name='seat moulding')
        lathe([(.017, .014), (.017, .020), (.013, .0235), (0, .0245)], S.pick(8, 14, 32), *br, M @ Matrix.Translation((-.030 * fl, .290, 0)), name='hinge')
        if sg == out: tube(spline([(M @ Vector((x * fl, y, h)))[:] for x, y, h in ((-.030, .290, .020), (-.010, .315, .028), (.030, .338, .032), (.062, .345, .032))], S.pick(1, 3, 6)), lambda t: .0040 + .0026 * t, *br, n=S.pick(5, 8, 14), name='fold lever')
    if rest:
        headrest(look, .830, 1.000, -.130, w=.142, thick=.066, wings=.004, posts=.050, insert=False)
    rolls(look, .19, ((.262, .018, .016), (.285, .000, .014)), thread=False); seatbase(out, look, lift, w=.20, keys=keys, skirt=False)


def _lounge(kind, out, look, lift, fine, words=None, keys='electric', rest=True):
    b, c = Slab(BACKS['lounge'], .098, .056, .66, fat=.052), Slab(SEATS['lounge'], cushion=True, fat=.050); f, u, vt = b.front, b.u, b.v; lk = look if look.pattern[0] in ('roll', 'perf', 'diamond') else look.but(pattern=('roll', .072, .0120))
    dress(b, .0, b.at(.80), lk, out=out, wear_=(.07, .16, .38), fine=fine, strip=False); sh = b.at(.80); wr = u['wrap']
    f.pane([(-wr + .0005, sh + .0012), (wr - .0005, sh + .0012), (wr - .0005, vt - .001), (-wr + .0005, vt - .001)], 'leather', look.hide2, res=.0105, edge=.006, sink=.0026, puff=.005, name='seat shoulder'); s = [(-wr, sh + .0006), (wr, sh + .0006)]; f.pipe(s, .0011, 'soft', look.dark, -.0012, name='seam'); f.sew(s, .0055)
    for sg in (1, -1): f.pipe([(sg * wr, sh), (sg * wr, vt * .985)], .0024, 'leather', look.cord, .0004, name='piping')
    backpanel(b, look, .36, .62, *look.accent, pocket=True); lidded(b, look.but(hide=look.hide2)); e = b.end - u['wrap']; b.hind.pipe([(-e, .02), *[(-e * (1 - .0 * t), vt * t) for t in wide(.1, .96, 9)]], .0020, *look.bright, name='seat moulding'); b.hind.pipe([(e, vt * t) for t in wide(.05, .96, 9)], .0020, *look.bright, name='seat moulding')
    if rest:
        headrest(look, .912, 1.092, -.092, w=.150, thick=.100, wings=.034, posts=None, crown=.060)
        # a loose cushion hung over the headrest
        p = Slab([(.925 + .125 * t, -.066 - .010 * t + .014 * math.sin(t * PI), .070, .118 - .010 * (2 * t - 1) ** 2, .004) for t in wide(0, 1, 6)], .040, .036, .86, .036, fat=.030, nv=60, nu=101); w = p.u['wrap']; p.front.pane([(-w, .001), (w, .001), (w, p.v - .001), (-w, p.v - .001)], 'leather', look.insert if look.insert_slot == 'leather' else look.hide2, res=.0062, edge=.003, sink=.0008, puff=.002, name='neck cushion'); w = p.end - w; p.hind.pane([(-w, .001), (w, .001), (w, p.v - .001), (-w, p.v - .001)], 'leather', look.hide, res=S.pick(.02, .02, .010), edge=0, name='neck cushion'); w = p.u['wrap']
        for sg in (1, -1): p.front.pipe([(sg * w, .003), (sg * w, p.v - .003)], .0020, 'leather', look.cord, name='piping')
    dress(c, .035, c.v - .001, lk, vi=c.at(.415), out=out, wear_=(.06, .30), fine=fine, strip=False)
    rolls(look, .140, ((.255, .040, .0175), (.272, .010, .0175), (.292, .000, .0150)), thread=False); seatbase(out, look, lift, keys=keys, w=.216); hinges(look, x=.222)


def _shell(kind, out, look, lift, fine, words=None, shell=None, slots=True, brackets=None):
    """bucket and race: a hard shell whose rim shows round the pads."""
    race = kind == 'race'; b, c = Slab(BACKS[kind], .040 if race else .060, .055, .30, fat=.030), Slab(SEATS[kind], cushion=True, fat=.030); f, u, vt = b.front, b.u, b.v; sh = shell or look.accent; a, cr, ed, wr = u['seam'], u['crest'], u['edge'], u['wrap']; up = b.at
    # -- the shell itself, front and back in one
    f.pane([(-wr - .004, .0), (wr + .004, .0), (wr + .004, vt - .0008), (-wr - .004, vt - .0008)], *sh, res=.013, edge=0, lift=-.0060, fn=lambda q: .0056 * ease((q[:, 1] - vt + .06) / .05), name='seat shell'); e = b.end - wr; b.hind.pane([(-e, .0), (e, .0), (e, vt - .001), (-e, vt - .001)], *sh, res=.015, edge=0, lift=-.004, fn=lambda q: .0038 * ease((q[:, 1] - vt + .06) / .05), name='seat shell')
    rim = ('gloss', PIANO) if sh[0] == 'carbon' else ('soft', RUBBER); si = u['side']
    f.pipe([*[(-si, x) for x in wide(.004, vt * .94, 14)], (-si * .97, vt * .985), (-si * .86, vt - .002), (0, vt - .001), (si * .86, vt - .002), (si * .97, vt * .985), *[(si, x) for x in wide(vt * .94, .004, 14)]], .0036, *rim, -.0030, name='shell edge')
    y1, y2, y3, y4 = (.705, .735, .800, .870) if race else (.690, .720, .790, .855); L = lambda o, lk=None, nm='seat pad', sl='leather', col=None, puff=.008, **kw: f.pane(o, sl, look.hide if col is None else col, res=.0095, edge=.009, sink=.0085, puff=puff, name=nm, **kw)
    mid = rounded([(-a, .012), (a, .012), (a, up(y1)), (a * .5, up(y1) + .016), (-a * .5, up(y1) + .016), (-a, up(y1))], [.004, .004, .02, .02, .02, .02], 5); fill(f, mid, look, fine=fine); f.sew(inset(mid, .008), closed=True, lift=.003) if look.pattern[0] in ('plain', 'perf') else None
    for sg in (1, -1):                                                             # side pads, then a shoulder pad below each belt slot
        m = lambda pts, r: rounded([(sg * x, y) for x, y in (pts if sg > 0 else pts[::-1])], r, 6); fn = ex = None
        if best(): fn, ex = folds([[(sg * lerp(a, ed, t), v + .02 * t) for t in (.2, .55, .95)] for v in ((.06, .10, .42) if sg == out else (.07,))])
        o = m([(a + .004, .006), (ed + .004, .006), (ed + .004, up(y1) - .040), (cr, up(y1) - .008), (a + .004, up(y1) - .006)], .014); L(o, nm='seat bolster', fn=fn, extra=ex); f.sew(inset(o, .010), closed=True, lift=.0045)
        o = m([(a + .010, up(y1) + .018), (ed - .004, up(y1) + .006), (ed + .002, up(y3)), (cr, up(y4 if race else y3) + .008), (a + .010, up(y3) + .020)], .016); L(o, nm='seat shoulder', col=look.hide2); f.sew(inset(o, .010), closed=True, lift=.0045)
    k = up(y4) + (.018 if race else .010); hw = b.at; o = rounded([(-a * (.86 if race else .80), k), (a * (.86 if race else .80), k), (a * .74, vt - .050), (-a * .74, vt - .050)], .022, 6); L(o, nm='headrest', sl=look.insert_slot, col=look.insert, puff=.012); f.sew(inset(o, .010), closed=True, lift=.0075)
    if race:                                                                       # pads inside the wings beside the head
        for sg in (1, -1): q = [(sg * (a + .008), k + .010), (sg * (cr - .002), k + .010), (sg * (cr - .006), vt - .062), (sg * (a + .004), vt - .066)]; o = rounded(q if sg > 0 else q[::-1], .016, 6); L(o, nm='headrest', sl=look.insert_slot, col=look.insert, puff=.012); f.sew(inset(o, .009), closed=True, lift=.0075)
    if slots: slits(b, look, [(sg * a * .62, (up(y2) + up(y4)) / 2 + .004) for sg in (1, -1)], w=a * .86 if race else .078, h=.026)
    embroider(f, words or look.badge, .026, (0, (k + vt - .050) / 2), look, lift=.0135)
    # -- cushion: pad in three pieces, lying in the lower shell
    vz, ve, uc = c.at, c.v, c.u; q = c.front; w = uc['side']; q.pane([(-uc['wrap'] - .06, .0), (uc['wrap'] + .06, .0), (uc['wrap'] + .06, ve - .001), (-uc['wrap'] - .06, ve - .001)], *sh, res=.014, edge=0, lift=-.0060, name='seat shell')
    for sg in (1, -1): q.pipe([(sg * uc['side'], x) for x in wide(.004, vz(.44), 14)], .0034, *rim, -.0045, name='shell edge')
    a, ed, cf = uc['seam'], uc['edge'], vz(.330); o = rounded([(-a, .035), (a, .035), (a, cf), (-a, cf)], [.004, .004, .012, .012], 5); fill(q, o, look, fine=fine)
    o = rounded([(-a, cf + .008), (-.035, cf + .008), (.035, cf + .008), (a, cf + .008), (uc['ramp'] + .03, vz(.470)), (a * .9, ve - .012), (-a * .9, ve - .012), (-uc['ramp'] - .03, vz(.470))], .014, 5); q.pane(o, 'leather', look.hide, res=.0095, edge=.010, sink=.0080, puff=.010, name='thigh pad'); q.sew(inset(o, .010), closed=True, lift=.0060)
    if race: o = rect(.050, .022, .010, 0, cf - .020, n=6); q.pane(o, 'trim', 0x060608, res=.02, edge=0, lift=.0070, name='belt slot'); q.pipe(o, .0034, 'trim', look.plastic, .0070, closed=True, step=.006, name='belt slot')
    for sg in (1, -1):
        o = rounded([(sg * x, y) for x, y in ([(a + .006, .010), (ed + .003, .010), (ed + .003, vz(.330)), (uc['crest'], vz(.392)), (a + .006, vz(.356))])][::sg], .014, 6); q.pane(o, 'leather', look.hide, res=.0095, edge=.009, sink=.0080, puff=.008, name='seat bolster'); q.sew(inset(o, .010), closed=True, lift=.0045)
    rolls(look, .108, ((.236, .040, .0165), (.254, .010, .0160), (.284, .002, .0140)), thread=False)
    # -- side mounts: aluminium plates with a row of holes, bolted to the shell and to rails on the floor
    for sg in (1, -1):
        M, fl = frameto((sg * .240, 0, 0), (0, 0, 1), (0, 1, 0), (sg, 0, 0)); D = -lift; o = rounded([(.02, .026 + D), (.43, .026 + D), (.44, .10), (.41, .165), (.33, .150), (.12, .150), (.05, .180), (.0, .16)], [.01, .01, .02, .02, .06, .06, .02, .02], 5); L_ = [(z_ * fl, y) for z_, y in o][::fl]
        hs = [arc(z_ * fl, .088 + D * .5, .018, n=S.pick(6, 12, 30) + 1)[:-1] for z_ in (.13, .195, .260, .325)] if S.LEVEL else []; plate(L_, .005, 'metal', 0x8b909a, M, r=.0012, holes=[h[::-1] for h in hs], name='seat mount'); box((sg * .226, .020 + D, .22), (.052, .026, .50), 'trim', 0x15161a, r=.003, seg=1, name='seat rail')
        for z_, y in ((.045, .155), (.405, .140), (.045, .050 + D), (.40, .050 + D)): bolt(M @ Matrix.Translation((z_ * fl, y, .005)), .0075)
    box((0, .155, .25), (.40, .06, .44), 'trim', 0x101115, r=.012, seg=2, name='seat pan')


# ------------------------------------------------------------------------------------------------ rear seats

def rearseats(kind='buckets', look=None, z=-.98, y=.30, top=.62, half=.60, depth=.44, lean=.26, rest=True, fine=True, gap=.075, fold=False):
    """The back seat. kind: 'buckets' (two shaped places with a panel between them), 'bench' (three places, the middle flatter), 'plain' (a flat
    classic bench). z: the crease; y: the cushion's height over the floor; top: how high the back is over the crease; half: half the width at
    the hips; depth: of the cushion; gap: half width of the panel between two buckets; fold: a split in the back with levers (estates, hatches)."""
    look = look or LOOK; F = S.FLOOR; T_ = Matrix.Translation((0, F, z))
    with gather() as g:
        if kind == 'buckets': spots = [(sg * (half + gap) / 2, (half - gap) / 2) for sg in (1, -1)]
        else: spots = [(0, half)]
        for x, w in spots:
            one = kind == 'buckets'; a = w * .58 if one else w - .035; hb = .034 if one else .010; ft = min(.05, w * .2)
            back = Slab([(y + top * t, -lean * top * t - .012 * math.sin(t * PI), a * (1 - .06 * t), w * (1 - .02 * t - .10 * max(0, t - .8)), hb * (.6 + math.sin(PI * min(1, t * 1.25)) * .8) + .004) for t in wide(0, 1, 9)], .10, .042, .84, fat=ft, nv=90, nu=201 if one else 301)
            seat_ = Slab([(y - .012 + dy, dz * depth, a, w * wd, hb * h, g_) for dy, dz, wd, h, g_ in ((0, .01, .97, .8, 1), (-.014, .22, 1, 1, 1), (-.012, .48, 1, 1, 1), (.004, .74, 1, .8, .9), (.012, .92, .99, .45, .6), (-.012, 1.0, .985, .2, .4), (-.07, 1.03, .98, .1, .3), (-.16, 1.02, .97, 0, .2))], cushion=True, fat=ft, nv=80, nu=161 if one else 241)
            with gather() as p:
                n0 = back.v * (.80 if one else .84); q0 = seat_.at(depth * .86)
                if one:
                    dress(back, .0, back.v - .001, look, vi=n0, tip=.014, fine=fine, strip=False); dress(seat_, .02, seat_.v - .001, look, vi=q0, tip=-.010, fine=fine, strip=False)
                else:
                    for sl, v0, v1, ve in ((back, .012, n0, back.v), (seat_, .024, q0, seat_.v)):
                        c, u = sl.front, sl.u; A, W = u['seam'], u['wrap']; third = A / 3 if kind == 'bench' else A; m = [(-A, -third), (-third, third), (third, A)] if kind == 'bench' else [(-A, A)]; hole = [rounded([(p0 + .004, v0), (p1 - .004, v0), (p1 - .004, v1), (p0 + .004, v1)], .02, 5) for p0, p1 in m]
                        for i, o in enumerate(hole): (fill(c, o, look, fine=fine, pattern=None if i != 1 or kind != 'bench' or look.pattern[0] == 'pleat' else ('plain',)))
                        c.pane([(-W, .0008), (W, .0008), (W, ve - .001), (-W, ve - .001)], 'leather', look.hide, res=S.pick(.016, .0105, .016), edge=.005, sink=.002, holes=[inset(o, -.0012) for o in hole], name='rear seat')
                        for o in hole: c.pipe(inset(o, -.0005), .0014, 'soft', look.dark, -.0008, closed=True, name='seam'); c.sew(inset(o, -.0065), closed=True)
                        for sg in (1, -1): c.pipe([(sg * u['side'], .004), (sg * u['side'], ve - .004)], .0022, 'leather', look.cord, name='piping')
                    if fold:
                        x_ = A / 3; back.front.pipe([(x_, .004), (x_, back.v - .004)], .0030, 'soft', 0x08080a, .0004, name='seat split')
                        for sg in (1, -1): box((sg * (w - .10), y + top - .010, -lean * top - .045), (.050, .010, .030), 'trim', look.plastic, r=.004, name='fold lever')
                lidded(back, look, name='rear seat'); e = back.end - back.u['wrap']; back.hind.band(-e, e, .0, back.v - .001, 7, 5, 'soft', look.carpet, name='rear seat')
                rolls(look, w * .9, ((y + .012, .020, .015), (y + .034, -.004, .013)), thread=False)
                if rest:
                    for h in ([0] if one else ([-1, 0, 1] if kind == 'bench' else [])):
                        with gather() as r: headrest(look, y + top + .012, y + top + (.105 if h == 0 and not one else .125), -lean * top - .035, w=.115 if one else .125, thick=.075, wings=.004, posts=.045, crown=.036, insert=False)
                        r.move(Matrix.Translation((h * w * .66, 0, 0)))
            p.move(Matrix.Translation((x, 0, 0)))
            for sg in (1, -1):                                                     # belt buckles that look out of the crease
                box((x + sg * w * .34, y + .030, .055), (.030, .050, .018), 'trim', 0x14151a, r=.004, name='buckle'); box((x + sg * w * .34, y + .0555, .055), (.024, .006, .013), 'gloss', 0xc81822, r=.002, name='buckle')
        if kind == 'buckets':                                                      # the panel between the two, with a tray
            q = [(0, y - .05), (.0, y + .045), (depth * .55, y + .030), (depth * .95, y + .012), (depth * 1.0, y - .10)]; r = rounded(q, [.004, .03, .05, .03, .01], 5); M, fl = frameto((-gap - .012, 0, 0), (0, 0, 1), (0, 1, 0), (1, 0, 0)); plate(np.array([(a * fl, b) for a, b in r])[::fl], 2 * gap + .024, 'leather', look.hide, M, r=.010, seg=S.pick(1, 2, 4), name='rear console'); M = over(0, y + .0345, depth * .50, -.055); key(M, rect(gap * 1.5, depth * .55, .014), .0030, *look.accent, .0010, name='rear console'); key(M @ Matrix.Translation((0, 0, .0026)), rect(gap * 1.15, depth * .44, .012), .0012, 'soft', 0x1b1c21, 0, name='rear console'); ring(M, rect(gap * 1.17, depth * .445, .012), .0012, *look.bright, z=.0036, name='rear console')
            n = 9; w = gap + .006; sweep([(0, y + top * t, -lean * top * t - .030 - .010 * math.sin(t * PI)) for t in wide(.02, .93, n)], rounded([(-w, -.030), (w, -.030), (w, .018), (-w, .018)], .014, S.pick(1, 2, 4)), 'leather', look.hide, up=(0, .2, 1), name='rear console')
        n = S.pick(1, 1, 3); w = half + .04; box((0, (y - .04) / 2, depth * .46), (2 * w, y - .04, depth * .92 + .02), 'soft', look.carpet, r=.012, seg=n, name='rear seat'); box((0, y - .034, -.040), (2 * w, .11, .10), 'soft', look.dark, r=.006, seg=1, name='rear seat')
        w = half + (.04 if kind == 'buckets' else -.012); sweep([(0, y - .06, -.105), (0, y + top * (.985 if kind == 'buckets' else .95), -lean * top * (1 if kind == 'buckets' else .95) - (.100 if kind == 'buckets' else .082))], [(-w, -.012), (w, -.012), (w, .012), (-w, .012)], 'soft', look.carpet, up=(0, .2, 1), name='rear seat')
    return g.move(T_)


# ------------------------------------------------------------------------------------------------ doors
# Drawn for the car's left (x > 0): on the card u is z and v the height; past the belt line v runs over the top towards the glass.
# The right door is the mirror picture, with its lettering turned round.

class Card:
    """The inner face of a door. z0, z1: its rear end and how far it runs forward behind the dashboard. arc: [(z, y)] the seam under the
    padded top; roll: how far that top stands out; arm: height of the armrest. d: the Cloth; at(z, y): a place on it."""

    def __init__(s, look, z0, z1, arc_, roll=.018, arm=None, zf=None, waist=.010, foot=.012):
        s.look, s.z0, s.z1 = look, z0, z1; s.zf = zf = S.WHEEL[2] + .04 if zf is None else zf; s.arc = pchip([a for a, _ in arc_], [b for _, b in arc_]); lift = S.EYE[1] - S.FLOOR - 1.003
        s.arm = min(S.FLOOR + lift + .430, S.BELT - .205) if arm is None else arm; s.roll, s.waist, s.foot = roll, waist, foot; B, F = S.BELT, S.FLOOR; h = B - F
        u, v = wide(z0 - .01, z1, 200), wide(F - .007, B + .060, 150); r = .020; vb = B - r; Z, Y = np.meshgrid(u, np.minimum(v, vb)); x = S.XIN - s.out(Z, Y); o = np.maximum(v - vb, 0); a = np.minimum(o / r, PI / 2)
        x = x + (r * (1 - np.cos(a)) + np.maximum(o - r * PI / 2, 0))[:, None]; y = np.where(v > vb, vb + r * np.sin(a), v)[:, None] * np.ones((1, len(u))); s.d = Cloth(u, v, np.stack([x, y, Z], 2), (0, B + .03, (z0 + zf) / 2))

    def out(s, z, y):
        """How far the card stands into the cabin."""
        k = 1 - ease((z - s.zf) / .12); up = ease((y - s.arc(z)) / .030); B, F = S.BELT, S.FLOOR
        return .004 + k * (s.roll * up * (1 - .55 * ease((y - B + .040) / .04)) + .004) + s.waist * np.exp(-((y - s.arm) / .06) ** 2) * k + s.foot * ease((s.arm - .07 - y) / .06) - .006 * ease((F + .165 - y) / .10)

    def at(s, z, y, lift=0.0): return s.d.at([(z, y)], lift)[0][0]

    def board(s, z, y, lift=0.0):
        """A flat place on the card, to be read from the seat (left door: forwards is right)."""
        return frameto(s.at(z, y, lift), (0, 0, 1), (0, 1, 0), (-1, 0, 0))[0]


def door(sx, kind='nineties', look=None, z0=None, z1=None, rear=False, **opt):
    """A door card with everything on it. sx: 1 left, -1 right. kind: 'nineties' (an armrest that sweeps up into the pull, cloth insert, moulded
    speaker), 'classic' (pleated panel in bright mouldings, winder, chromed latch), 'modern' (floating armrest, metal loop, quilting, line of
    light), 'lounge' (broad layers, inlay of wood or metal, flush button), 'race' (bare sheet, strap, net). z0: the rear edge (default: beside
    the seat), z1: the front end behind the dashboard. rear: a rear door of a four-door car (give z0 and z1)."""
    look = look or LOOK; z0 = S.EYE[2] - .270 if z0 is None else z0; z1 = min(S.SCREEN_Z + .06, S.AXF - S.WR - .06) if z1 is None else z1
    with gather() as g:
        c = globals()['_door_' + kind](look, z0, z1, sx > 0 and not rear, sx < 0, rear, **opt)
        if kind != 'race' or opt.get('seal', True): glassrubber(look, z0, z1 if not rear else z1 - .03)
    if sx < 0: m = g.mirror(); [Part.all.remove(p) for p in g]; return m
    return g


def glassrubber(look, z0, z1):
    """The rubber lips where the glass goes down."""
    zs = wide(z0, z1, S.pick(4, 6, 20)); tube([(S.XIN + .046, S.BELT + .003, z) for z in zs], .0055, 'soft', RUBBER, n=S.pick(4, 6, 10), name='window seal'); sweep([(S.XIN + .034, S.BELT + .0005, z) for z in zs], [(-.003, 0), (.003, 0), (.0015, .0030), (-.0015, .0030)], 'gloss', PIANO, up=(0, 1, 0), name='window seal')


def lockpin(z, slot='gloss', col=PIANO, x=None, tall=.006):
    M = Matrix.Translation((S.XIN + .016 if x is None else x, S.BELT, z)) @ Matrix.Rotation(-PI / 2, 4, 'X'); lathe([(.0062, 0), (.0060, .0015), (.0036, .002), (.0036, tall), (.0048, tall + .002), (.0040, tall + .0065), (0, tall + .0075)], S.pick(8, 12, 24), slot, col, M, name='lock pin')


def speaker(M, r, look=None, kind='ring', name=None):
    """A loudspeaker on a board. kind: 'ring' (bright rim, domed metal mesh), 'light' (with a ring of light), 'mould' (a plain bezel with fine
    holes, as in a 1990s door), 'slots' (a round of cut slots), 'chrome' (classic, a bright dish with a bar across)."""
    look = look or LOOK; n = S.pick(14, 32, 110); A = np.array(M); put = lambda h: lambda q, z: (np.concatenate([q, (.0024 + h * (1 - (np.linalg.norm(q, axis=1) / r) ** 2) + z)[:, None], np.ones((len(q), 1))], 1) @ A.T)[:, :3]; to = (M @ Vector((0, 0, 1)))[:]
    if kind in ('ring', 'light'):
        lathe([(r + .0115, -.024), (r + .0110, .0010), (r + .0100, .0030), (r + .0075, .0052), (r + .0052, .0040), (r + .0048, .0010)], n, 'gloss', PIANO, M, name='speaker'); lathe([(r + .0031, .0004), (r + .0024, .0052), (r + .0004, .0060), (r - .0012, .0040), (r - .0014, .0), (r - .0014, -.0062)], n, *look.bright, M, name='speaker')
        if kind == 'light': lathe([(r + .0049, .0012), (r + .0040, .0024), (r + .0030, .0012)], n, 'glow', look.glow, M, name='speaker light')
        sieve(put(.0060), arc(0, 0, r - .0008, n=90)[:-1], .0038, .00130, 'metal', 0x9a9da6, name='speaker', to=to)
    elif kind == 'chrome':
        lathe([(r + .006, -.004), (r + .006, .003), (r + .001, .0055), (r - .003, .002), (r - .003, -.0062)], n, *look.bright, M, name='speaker'); sieve(put(.0040), arc(0, 0, r - .003, n=90)[:-1], .0050, .00175, 'metal', 0x4c4e55, name='speaker', to=to); box((0, 0, .0085), (2 * r - .006, .010, .003), *look.bright, r=.0012, M=M, name='speaker')
    elif kind == 'slots':
        lathe([(r + .009, -.010), (r + .008, .003), (r + .004, .0045), (r + .001, .002), (r, -.0062)], n, 'trim', look.plastic, M, name='speaker')
        for i in range(S.pick(5, 9, 17)):
            y = (i + .5) / S.pick(5, 9, 17) * 2 - 1; w = math.sqrt(max(0, 1 - y * y)) * r * .97; box((0, y * r, .0002), (2 * w, 2 * r / S.pick(5, 9, 17) * .52, .0050), 'trim', look.plastic, r=.0012, seg=1, M=M, name='speaker')
    else:
        lathe([(r + .0175, -.024), (r + .0165, .0008), (r + .013, .0045), (r + .008, .0080), (r + .003, .0060), (r + .001, .0010), (r + .001, -.0062)], n, 'trim', look.plastic, M, name='speaker'); sieve(put(.0050), arc(0, 0, r + .001, n=90)[:-1], .0046, .00150, 'trim', 0x3a3c44, name='speaker', to=to)
        if S.LEVEL: ring(M, arc(0, 0, r * .30, n=S.pick(8, 16, 40))[:-1], .0010, 'trim', look.plastic, z=.0074, name='speaker')
    lathe([(r + .002, -.006), (0, -.006)], S.pick(16, 24, 48), 'trim', 0x050608, M, name='speaker')
    for i in range(S.pick(0, 0, 4) if kind == 'mould' else 0): t = i * TAU / 4 + .785; screw(M @ Matrix.Translation((math.cos(t) * (r + .0102), math.sin(t) * (r + .0102), .0072)), .0017)
    if name and best(): text(name, .0088, .0004, 'metal', 0xc9ccd3, M @ Matrix.Translation((0, -r - .0235, .0004)), res=2, space=1.25)


def switch(M, flip=False, tag='window', col=0x202228, bright=STEEL, sz=1.0):
    """A window switch: a rocker with a bright lip in a dark surround."""
    M = M @ Matrix.Scale(sz, 4); key(M, rect(.0205, .0290, .0025), .0014, 'gloss', PIANO, .0004, name='switches'); key(M, rounded([(-.0085, -.0120), (.0085, -.0120), (.0085, .0110), (-.0085, .0110)], .0018, 4), .0062, 'trim', col, .0014, name='switches'); key(M @ Matrix.Translation((0, .0092, .0050)) @ Matrix.Rotation(.25, 4, 'X'), rect(.0172, .0052, .0012), .0022, 'metal', bright, .0008, name='switches')
    sign(M @ (Matrix.Diagonal((-1, 1, 1, 1)) if flip else Matrix.Identity(4)) @ Matrix.Translation((0, -.0030, .0063)), tag, .95)


def mirrorknob(M, look=None):
    """The little knob that turns the mirrors, with its signs."""
    look = look or LOOK
    lathe([(.0125, .0), (.0125, .0016), (.0112, .0026)], S.pick(12, 24, 48), 'metal', TITAN, M, name='mirror knob'); lathe([(.0098, .0020), (.0098, .0110), (.0086, .0124), (0, .0120)], S.pick(12, 36, 80), *look.bright, M, shape=(lambda t: 1 + .022 * math.cos(28 * t)) if best() else None, smooth=20, name='mirror knob'); key(M @ Matrix.Translation((0, .0045, .0122)), rect(.0012, .0062, .0004, n=2), .0005, 'glow', WHITE, 0, name='mirror knob')
    for t, nm in ((PI / 2, None), (PI / 2 + .95, 'mirror'), (PI / 2 - .95, 'mirror')):
        Q = M @ Matrix.Translation((math.cos(t) * .0190, math.sin(t) * .0190, 0)); sign(Q, nm, .75) if nm else word('0', .0050, Q)


class Arm:
    """An armrest that grows out of a card along a line: [(z, y, how far it stands out, how high its side is)]. u runs from the door over the
    top, the crest and the side to the underside (top, crest, face, foot: where those are), v along the line (at(z): v at a place)."""

    def __init__(s, card, line, n=90, soft=.024):
        L = spline(np.asarray(line, float), 10); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(L[:, :2], axis=0), axis=1))]); v = wide(0, d[-1], n); L = np.stack([np.interp(v, d, L[:, k]) for k in range(4)], 1); t = np.gradient(L[:, :2], axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; N = np.stack([-t[:, 1], t[:, 0]], 1); P = []
        big = L[:, 2].max(); hb = L[:, 3].max(); U = [0, max(.01, big - soft), big - soft * .35, big + .006, big + .006 + hb * .42, big + .006 + hb * .85, big * 1.45 + hb]; u = wide(0, U[-1], 60); s.top, s.crest, s.face, s.foot, s.end = U[1], U[2], U[3], U[4], U[-1]
        for (z, y, w, h), (nz, ny) in zip(L, N):
            sf = min(soft, w * .8); q = pch(U, np.array([(0, .000), (w - sf, .0025), (w - sf * .38, -.0005), (w, -.012 * min(1, h / .04)), (w - .003, -.48 * h), (w - sf * .9, -.88 * h), (.0, -1.15 * h)]))(u); X = S.XIN - float(card.out(z, y)) + .003 - q[:, 0]; P.append(np.stack([X, y + ny * q[:, 1], z + nz * q[:, 1]], 1))
        s.L, s.v = L, v; s.c = Cloth(u, v, np.array(P), (0, 1.6, L[n // 2, 0])); s.at = lambda z: float(np.interp(z, L[:, 0], v))

    def dress(s, look, top=None, side=None, res=.011, hole=(), twin=True, name='door armrest'):
        """Leather on the top and on the side with a felled seam along the crest."""
        c, cr, V = s.c, s.crest, s.v[-1]; top, side = top or ('leather', look.hide2), side or ('leather', look.hide); c.pane([(0, .001), (cr - .0006, .001), (cr - .0006, V - .001), (0, V - .001)], *top, res=res, edge=.004, sink=.0018, puff=.0012, holes=hole, name=name); c.pane([(cr + .0006, .001), (s.end - .001, .001), (s.end - .001, V - .001), (cr + .0006, V - .001)], *side, res=res * 1.1, edge=.004, sink=.0018, name=name)
        q = [(cr, x) for x in wide(.002, V - .002, 24)]; c.pipe(q, .0012, 'soft', look.dark, -.0011, name='seam'); (c.twin(q, .0050) if twin else c.sew(q, .0050))

    def cup(s, look, z0, z1, u0=.010, u1=None, deep=.024, slot='gloss', col=PIANO, rim=True):
        """The outline of a hollow in the top (give it to dress as hole), and call the result to line it."""
        u1 = s.top + .002 if u1 is None else u1; o = rounded([(u0, s.at(z0)), (u1, s.at(z0)), (u1, s.at(z1)), (u0, s.at(z1))], min(.014, (u1 - u0) * .4), 5); c = s.c

        def line():
            i = inset(o, .004); i = i if len(i) == len(o) else o; A, B = c.at(o, -.001)[0], c.at(i, -deep)[0]; towards(grid(np.stack([np.r_[A, A[:1]], np.r_[lerp(A, B, .5), lerp(A, B, .5)[:1]], np.r_[B, B[:1]]]), slot, col, name='armrest tray'), A.mean(0) + (0, .01, 0)); c.pane(i, 'soft', 0x15161a, res=.02, edge=0, lift=-deep, name='armrest tray')
            if rim: c.pipe(inset(o, -.001), .0013, *look.bright, .0002, closed=True, step=.005, name='armrest tray')
        return o, line


def pocket(card, z0, z1, y0, y1, look, depth=.034, slot='leather', col=None, sag=.018, thread=True, name='door pocket'):
    """A map pocket: a panel standing off the card, its upper edge bound and stitched; dark inside."""
    zs = wide(z0, z1, S.pick(8, 16, 30)); m_, h = (z0 + z1) / 2, (z1 - z0) / 2; top = lambda z: y1 - sag * ((z - m_) / h) ** 2; off = lambda z: depth * float(ease((z - z0 + .035) / .10) * ease((z1 + .035 - z) / .10)); m = S.pick(4, 7, 14); X = lambda z: S.XIN - float(card.out(z, (y0 + y1) / 2)); H = y1 - y0
    P = np.array([[(X(z) - off(z) * (.35 + .65 * math.sin(t * PI / 2)) - .001, y0 + (top(z) - y0) * t, z) for z in zs] for t in wide(0, 1, m)]); c = Cloth(zs, wide(0, H, m), P, (0, y1 + .3, m_)); e = .0012; c.pane([(z0 + e, e), (z1 - e, e), (z1 - e, H - e), (z0 + e, H - e)], slot, look.hide if col is None else col, res=.016, edge=.004, sink=.0015, name=name)
    q = P[-1]; tube(q, .0030, 'leather' if slot == 'leather' else slot, look.dark, n=S.pick(5, 7, 12), name=name); c.sew([(z0 + .006, H - .009), (z1 - .006, H - .009)]) if thread else None
    inner = np.stack([q + (.004, -.002, 0), np.stack([np.full(len(q), S.XIN - .010), q[:, 1] - H * .6, q[:, 2]], 1)]); towards(grid(inner, 'soft', 0x101115, name=name), (S.XIN, y1 + .5, m_)); return c


def latchline(z, y, kind='bezel', w=.115, h=.052):
    """The outline of a latch's bowl on the card: cut it out of the panel it sits in (holes=[...])."""
    return rounded([(z - w / 2, y - h * .42), (z + w * .40, y - h / 2), (z + w / 2, y + h * .30), (z + w * .36, y + h / 2), (z - w * .42, y + h * .46)], h * (.30 if kind != 'flush' else .22), S.pick(2, 4, 7))


def latch(card, z, y, look, kind='bezel', flip=False, w=.115, h=.052):
    """What opens the door from inside. kind: 'bezel' (a lever in a moulded bowl), 'chrome' (a classic bright lever on a round rose), 'flush'
    (a thin metal tongue lying in a slot), 'loop' (a bright ring round a bowl), 'strap' (race: a loop of webbing)."""
    d, br = card.d, look.bright
    if kind == 'chrome':
        M = card.board(z, y); lathe([(.026, 0), (.026, .003), (.022, .007), (.014, .009), (.012, .020), (.008, .024), (0, .0245)], S.pick(12, 22, 48), *br, M, name='door handle')
        q = spline([(0, 0, .018), (-.030, .004, .026), (-.075, .004, .030), (-.112, -.004, .028)], S.pick(2, 4, 8)); tube([(M @ Vector(p))[:] for p in q], lambda t: (.0052 + .0050 * t, .0040 + .0008 * t), *br, n=S.pick(6, 8, 16), name='door handle'); return
    if kind == 'strap':
        M = card.board(z, y); q = spline([(-.055, .0, .002), (-.040, -.004, .018), (0, -.012, .030), (.040, -.004, .018), (.055, 0, .002)], S.pick(2, 4, 8)); ribbon([(M @ Vector(p))[:] for p in q], np.array([(M.to_3x3() @ Vector((0, .2, 1)))[:]] * len(q)), .026, 'soft', look.hide2, name='door handle')
        for sg in (1, -1): box((sg * .060, 0, .002), (.022, .034, .004), 'metal', TITAN, r=.0015, M=M, name='door handle'); bolt(M @ Matrix.Translation((sg * .060, 0, .004)), .006)
        return
    L = np.asarray(latchline(z, y, kind, w, h)); mid = L.mean(0); deep = .020 if kind != 'flush' else .009
    A = d.at(L, .0008)[0]; rows = [A] + [d.at(mid + (L - mid) * k, -deep * f)[0] for k, f in ((.96, .3), (.90, .7), (.74, .96), (.35, 1.0), (.02, 1.0))]; R = np.array(rows); towards(grid(np.concatenate([R, R[:, :1]], 1), 'trim' if kind != 'loop' else look.accent[0], 0x15161a if kind != 'loop' else look.accent[1], name='door handle', smooth=70), d.at([mid], .3)[0][0])
    d.rib(L, [(-.0050, -.004), (-.0042, .0014), (0, .0030), (.0042, .0014), (.0050, -.004)] if kind != 'loop' else [(-.0060, -.005), (-.0052, .0030), (0, .0066), (.0052, .0030), (.0060, -.005)], *(('trim', look.plastic) if kind == 'bezel' else br), closed=True, step=.006, name='door handle')
    st = [(z + w * a, y + h * b, h * c_, k) for a, b, c_, k in ((.405, .02, .004, -.42), (.40, .02, .10, -.40), (.28, .04, .25, -.12), (.08, .02, .30, .06), (-.14, .00, .30, .06), (-.30, -.02, .24, -.10), (-.38, -.02, .10, -.32), (-.385, -.02, .004, -.34))]; m = S.pick(8, 12, 22); G = spline(np.array(st), S.pick(1, 3, 6)); a = np.arange(m) * TAU / m
    outward(grid(np.array([d.at(np.stack([z_ + 0 * a, y_ + np.cos(a) * w_], 1), deep * k + np.sin(a) * .0030 - .0036 * np.cos(a) ** 2)[0] for z_, y_, w_, k in G]), *br, wrap=True, name='door handle', smooth=60))


def tack(card, s, size, at, flip, col=None, slot='metal', lift=.0004, **kw):
    """Letters on the card, to be read from inside."""
    if best(): card.d.lay(text(s, size, .0006, slot, 0xe4e7ec if col is None else col, res=3, **kw), at, flip=flip, lift=lift)


def _door_nineties(look, z0, z1, mine, flip, rear, speaker_='mould', words=None, sweep_=.17):
    B, F, ze = S.BELT, S.FLOOR, S.EYE[2]; zf = S.WHEEL[2] + .04 if not rear else z1 - .10; e = z0 + .002; b = B - .108; zm = (z0 + zf) / 2
    c = Card(look, z0, z1, [(z0 - .02, b - .016), (zm, b), (zf - .06, b + .006), (zf + .10, b + .012), (z1 + .01, b + .012)], roll=.020, zf=zf); d, A = c.d, c.arm; zs = lambda n: wide(e, z1 - .002, S.pick(max(4, n // 4), n // 2, n)); q = [(z, float(c.arc(z))) for z in zs(33)]
    d.pane([(z, v + .0012) for z, v in q] + [(z1 - .002, B + .057), (e, B + .057)], 'leather', look.hide, res=.014, edge=.005, sink=.0024, name='door top'); d.pipe(q, .0014, 'soft', look.dark, -.0014, name='seam'); d.twin(q, .0055)
    # -- the armrest starts thin at the rear, runs level and sweeps up into the pull, ending under the padded top
    zr, zp = z0 + .035, zf - .015; up = min(sweep_, b - A - .012); L = [(zr, A - .022, .018, .030), (zr + .06, A - .006, .060, .050), (lerp(zr, zp, .38), A, .070, .056), (lerp(zr, zp, .58), A + .012, .066, .052), (lerp(zr, zp, .75), A + up * .34, .054, .044), (lerp(zr, zp, .89), A + up * .72, .040, .036), (zp, A + up, .016, .024)]; a = Arm(c, L); arm_y = pchip([p[0] for p in L], [p[1] for p in L])
    g0, g1 = lerp(zr, zp, .10), lerp(zr, zp, .335); o, line = a.cup(look, g0, g1, u0=.012, deep=.030, slot='trim', col=0x15161a, rim=False); a.dress(look, hole=[o]); line()
    # -- switches let into the top of the armrest where it begins to climb
    s0, s1 = lerp(zr, zp, .40), lerp(zr, zp, .665 if mine else .52); o = rounded([(.005, a.at(s0)), (a.top + .007, a.at(s0)), (a.top + .005, a.at(s1)), (.005, a.at(s1))], .008, 5); a.c.pane(o, *look.accent, res=.012, edge=.0015, sink=.0010, lift=.0030, wall=.0045, name='switch panel'); a.c.pipe(o, .0010, *look.bright, .0018, closed=True, step=.006, name='switch panel')
    def spot(z, u): P, N = a.c.at([(u, a.at(z))], .0030); t = a.c.at([(u, a.at(z) + .004)], .0030)[0][0] - P[0]; return frame(P[0], np.cross(t, N[0]), t)
    if mine:
        for i, u in enumerate((.017, .042)): switch(spot(s0 + .022, u), sz=.92)
        for i, u in enumerate((.017, .042)): switch(spot(s0 + .056, u), sz=.92, tag='lock' if i == 0 else 'open')
        mirrorknob(spot(s1 - .026, .029) @ Matrix.Scale(.85, 4), look)
    else: switch(spot((s0 + s1) / 2, .029), flip)
    # -- the cloth insert between armrest and top, the latch in front of it
    lat = lerp(zr, zp, .56), lerp(float(arm_y(lerp(zr, zp, .56))), b, .60); n = S.pick(6, 10, 22); lo = [(z, float(arm_y(z)) + .010) for z in wide(z0 + .028, zp - .030, n)]; hi = [(z, float(c.arc(z)) - .018) for z in wide(zp - .035, z0 + .028, n)]; o = rounded(np.array(lo + hi), .0, 1); k = len(lo); o = np.array(lo + hi)
    d.pane([(z, v - .0012) for z, v in q] + [(z1 - .002, A - .100), (e, A - .100)], 'leather', look.hide, res=.015, edge=.005, sink=.0022, holes=[inset(o, -.0010)], name='door band'); bowl = inset(latchline(*lat), .0015)
    pat = look.pattern if look.pattern[0] != 'pleat' else ('pleat', look.pattern[1] * 1.15, look.pattern[2] * .8, 0); d.pane(o, look.insert_slot, look.insert, res=.012, edge=.007, sink=.0030, puff=.0050, pleat=(0, pat[1], pat[2] * .8) if pat[0] == 'pleat' else None, quilt=(*pat[1:4], 7) if pat[0] == 'diamond' else None, holes=[bowl], name='door insert'); d.pipe(o, .0012, 'soft', look.dark, -.0014, closed=True, name='seam'); d.sew(inset(o, -.0052), closed=True)
    latch(c, *lat, look, 'bezel', flip)
    # -- lower card: hard shell with the speaker in its front corner, a pocket behind it, carpet along the foot
    r = .070 if not rear else .055; sp = (zf - .005, F + .215) if not rear else (z1 - .13, F + .235); w = arc(*sp, r + .009, n=S.pick(16, 32, 72) + 1)[:-1]; y1 = A - .1015
    d.pane([(e, F + .062), (z1 - .002, F + .062), (z1 - .002, y1), (e, y1)], 'trim', look.plastic, res=.030, edge=.003, sink=.0014, holes=[w], name='door card'); d.pipe([(e, y1 + .0006), (z1 - .002, y1 + .0006)], .0016, 'soft', look.dark, -.0006, name='seam'); d.pane([(e, F - .005), (z1 - .002, F - .005), (z1 - .002, F + .061), (e, F + .061)], 'soft', look.carpet, res=.03, edge=.003, lift=.002, name='door carpet'); d.pipe([(e, F + .0615), (z1 - .002, F + .0615)], .0024, 'soft', look.dark, -.0004, name='seam')
    speaker(c.board(*sp, .0005), r, look, speaker_); pocket(c, z0 + .015, sp[0] - r - .040, F + .075, F + .205, look, slot='trim', col=look.plastic, thread=False, depth=.040)
    d.lay(plate(rect(.050, .020, .004), .0030, 'gloss', 0xb01420, r=.0010, name='door lamp'), (z0 + .045, F + .034), lift=.0025); lockpin(z0 + .055)
    if words: tack(c, words, .0125, (lerp(zr, zp, .20), lerp(A, b, .72)), flip, lift=.0062, shear=.16, space=1.05)
    return c


def _upper(c, look, z0, z1, n=33):
    """The padded top of a card with its felled seam. Returns the seam's points."""
    d, B = c.d, S.BELT; e, f = z0 + .002, z1 - .002; q = [(z, float(c.arc(z))) for z in wide(e, f, S.pick(max(4, n // 4), n // 2, n))]; d.pane([(z, v + .0012) for z, v in q] + [(f, B + .057), (e, B + .057)], 'leather', look.hide, res=.014, edge=.005, sink=.0024, name='door top'); d.pipe(q, .0014, 'soft', look.dark, -.0014, name='seam'); d.twin(q, .0055); return q


def _lower(c, look, z0, z1, y1, r, sp, kind, name=None, carpet=.056):
    """The lower card with its loudspeaker (sp: z, y; None: no speaker) and a strip of carpet along the foot."""
    d, F = c.d, S.FLOOR; e, f = z0 + .002, z1 - .002; hs = [arc(*sp, r + .007, n=S.pick(16, 32, 72) + 1)[:-1]] if sp else []; d.pane([(e, F + carpet + .001), (f, F + carpet + .001), (f, y1), (e, y1)], 'trim', look.plastic, res=.030, edge=.003, sink=.0014, holes=hs, name='door card'); d.pipe([(e, y1 + .0006), (f, y1 + .0006)], .0016, 'soft', look.dark, -.0006, name='seam')
    d.pane([(e, F - .005), (f, F - .005), (f, F + carpet), (e, F + carpet)], 'soft', look.carpet, res=.03, edge=.003, lift=.002, name='door carpet'); d.pipe([(e, F + carpet + .0005), (f, F + carpet + .0005)], .0024, 'soft', look.dark, -.0004, name='seam')
    if sp: speaker(c.board(*sp, .0005), r, look, kind, name)


def _spot(a, z, u, lift=.0030):
    """A flat place on top of an Arm, to be read from the seat."""
    P, N = a.c.at([(u, a.at(z))], lift); t = a.c.at([(u, a.at(z) + .004)], lift)[0][0] - P[0]; return frame(P[0], np.cross(t, N[0]), t)


def _switchbed(a, look, z0, z1, mine, flip, n=1):
    """A panel let into the top of an armrest with the window switches (and the mirror knob for the driver)."""
    o = rounded([(.006, a.at(z0)), (a.top + .006, a.at(z0)), (a.top + .006, a.at(z1)), (.006, a.at(z1))], .008, 5); a.c.pane(o, *look.accent, res=.012, edge=.0015, sink=.0010, lift=.0030, wall=.0045, name='switch panel'); a.c.pipe(o, .0010, *look.bright, .0018, closed=True, step=.006, name='switch panel'); us = (lerp(.006, a.top + .006, .30), lerp(.006, a.top + .006, .72))
    if not mine: switch(_spot(a, (z0 + z1) / 2, (us[0] + us[1]) / 2), flip); return
    for r in range(n):
        for i, u in enumerate(us): switch(_spot(a, z0 + .022 + r * .034, u), sz=.92)
    if z1 - z0 > .070 + n * .034: mirrorknob(_spot(a, z1 - .026, (us[0] + us[1]) / 2) @ Matrix.Scale(.85, 4), look)


def _door_modern(look, z0, z1, mine, flip, rear, words=None, sound=None, pull=True, windows=None, speaker_='light'):
    B, F = S.BELT, S.FLOOR; zf = S.WHEEL[2] + .04 if not rear else z1 - .08; e = z0 + .002; b = B - .078; zm = lerp(z0, zf, .45)
    c = Card(look, z0, z1, [(z0 - .02, b - .040), (lerp(z0, zf, .25), b - .008), (zm, b + .004), (lerp(z0, zf, .8), b - .004), (zf + .10, b - .030), (z1 + .01, b - .040)], roll=.018, zf=zf); d, A = c.d, c.arm - .025; q = _upper(c, look, z0, z1); y1 = A - .075
    # -- the insert: quilted, round a handle in a metal ring, a line of light over it
    zz = lambda t: lerp(z0, zf, t); top = lambda t: float(c.arc(zz(t))) - .024; o = rounded([(zz(.06), A + .030), (zz(.055), lerp(A, top(.06), .55)), (zz(.16), top(.16)), (zz(.42), top(.42)), (zz(.70), top(.70)), (zz(.93), top(.93) - .012), (zz(.985), lerp(A, top(.93), .55)), (zz(.93), A + .030)], .040, S.pick(2, 4, 7)); lat = zz(.63), lerp(A + .030, top(.63), .50); lw = (.150, min(.074, (top(.63) - A - .030) * .72)); bowl = inset(latchline(*lat, 'loop', *lw), .0015)
    d.pane([(z, v - .0012) for z, v in q] + [(z1 - .002, y1 + .0012), (e, y1 + .0012)], 'leather', look.hide, res=.015, edge=.005, sink=.0022, holes=[inset(o, -.0008)], name='door band'); p = look.pattern; t = dict(quilt=(p[1] * 1.2, p[2] * .78, p[3], 8)) if p[0] == 'diamond' else dict(pleat=(1 if p[0] == 'roll' else 0, p[1] * (.5 if p[0] == 'roll' else 1.1), p[2] * .6)) if p[0] in ('roll', 'pleat') else dict(puff=.004)
    d.pane(o, look.insert_slot, look.insert, res=.012, edge=.006, sink=.0030, holes=[bowl], **t, name='door insert'); d.pipe(o, .0012, 'soft', look.dark, -.0016, closed=True, name='seam'); d.sew(inset(o, -.0055), closed=True)
    if 'quilt' in t and best(): threads(d, np.asarray(o), t['quilt'], bowl)
    if S.LEVEL: h = np.asarray(o); d.pipe([p_ for p_ in h if p_[1] > lerp(A, top(.4), .66)], .0012, 'glow', look.glow, .0008, n=5, name='ambient light')
    latch(c, *lat, look, 'loop', flip, *lw)
    # -- the armrest floats: it stands well off the card, with the pull growing out of its front end
    ze = zz(.70) if not rear else zz(.80); L = [(zz(.02), A - .008, .020, .034), (zz(.11), A, .056, .046), (zz(.25), A + .003, .078, .050), (zz(.46), A + .008, .086, .052), (lerp(zz(.46), ze, .75), A + .012, .084, .050), (ze, A + .013, .074, .040)]; a = Arm(c, L, soft=.026); hs = []; line = None
    if mine or rear: u, line = a.cup(look, zz(.13), zz(.36), deep=.026); hs = [u]
    a.dress(look, hole=hs); line() if line else None; _switchbed(a, look, zz(.42), zz(.64) if mine else zz(.52), mine, flip, windows or 1)
    P = a.c.at([(x, a.v[-1] - .0005) for x in wide(0, a.end, 24)])[0]; m = P.mean(0); towards(tris(np.concatenate([P, [m]]), [(i, i + 1, 24) for i in range(23)], 'leather', look.hide, name='door armrest'), m + np.array((0, 0, 1)))
    if pull and not rear:                                                          # a sewn bar from the armrest up to the padded top
        x0 = S.XIN - .020; yb, yt = A - .004, b - .004; k = zf - ze; pt = [(x0 - .068, yb - .012, ze - .025), (x0 - .080, yb + .004, ze + .10 * k), (x0 - .084, lerp(yb, yt, .32), ze + .38 * k), (x0 - .074, lerp(yb, yt, .66), ze + .70 * k), (x0 - .046, lerp(yb, yt, .92), ze + 1.02 * k), (x0 - .006, yt + .006, ze + 1.30 * k)]; r_ = spline(pt, S.pick(2, 5, 9)); padbar(r_, look, 'leather', look.hide2)
    r = .074 if not rear else .058; sp = (zf - .030, F + .215) if not rear else (z1 - .13, F + .235); _lower(c, look, z0, z1, y1, r, sp, speaker_, sound); pocket(c, z0 + .015, sp[0] - r - .034, F + .070, F + .070 + min(.200, (y1 - F) * .50), look)
    if words: s_ = -1 if flip else 1; w = (zz(.20), lerp(A + .03, top(.2), .42)); d.lay(plate(rect(.082, .0150, .0022), .0016, *look.bright, r=.0005, name='plaque'), w, lift=.0040); d.lay(plate(rect(.078, .0112, .0014), .0004, 'gloss', 0x101115, r=0, name='plaque'), w, lift=.0057); tack(c, words, .0080, w, flip, lift=.0064, shear=.16, space=1.06)
    lockpin(z0 + .055); return c


def threads(d, o, q, hole):
    """Quilting thread that stops at an opening."""
    cw, ch = q[:2]; L = np.asarray(o); lo, hi = L.min(0), L.max(0)
    for sg in (1, -1):
        c = [x / cw + sg * y / ch for x in (lo[0], hi[0]) for y in (lo[1], hi[1])]
        for i in range(math.ceil(min(c)), math.floor(max(c)) + 1):
            v = np.arange(lo[1], hi[1], .0025); p = np.stack([(i - sg * v / ch) * cw, v], 1); ok = within(L, p) & ~within(hole, p); ok[ok] = np.minimum(away(L, p[ok]), away(hole, p[ok])) > .004; e = np.flatnonzero(np.diff(np.r_[0, ok.astype(int), 0]))
            for a, b in zip(e[::2], e[1::2]):
                if b - a > 3: P, N = d.at(p[a:b], .0002 + swell(np.minimum(away(L, p[a:b]), away(hole, p[a:b])), hi[1] - lo[1], .006, .0030, 0)); stitch(P, N)


def padbar(q, look, slot='leather', col=None, w=.0125, h=.0185, sewn=True, name='door pull'):
    """A padded, sewn bar along a path, to pull a door shut with."""
    n = S.pick(6, 8, 20); sweep(q, [(math.cos(a) * w, math.sin(a) * h) for a in np.arange(n) * TAU / n], slot, look.hide2 if col is None else col, up=(-1, 0, 0), smooth=70, name=name); t = np.gradient(q, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; u = np.cross(t, (1, 0, 0)); u *= np.sign(u[:, 1:2])
    if sewn:
        for s_ in (-.0032, .0032): stitch(q[2:-2] + u[2:-2] * h * .64 + np.array([-w * .56 + s_, 0, 0]), u[2:-2] * .8 + (-.6, 0, 0))


def _door_lounge(look, z0, z1, mine, flip, rear, words=None, sound=None, windows=None, band=.075, speaker_='ring'):
    B, F = S.BELT, S.FLOOR; zf = S.WHEEL[2] + .04 if not rear else z1 - .08; e, f = z0 + .002, z1 - .002; b = B - .082; zz = lambda t: lerp(z0, zf, t)
    c = Card(look, z0, z1, [(z0 - .02, b - .006), (zz(.5), b), (zf, b - .004), (z1 + .01, b - .010)], roll=.022, zf=zf, waist=.016); d, A = c.d, c.arm - .020; q = _upper(c, look, z0, z1); lo = [(z, v - band - .010 * math.sin(PI * np.clip((z - z0) / (zf - z0), 0, 1))) for z, v in q]
    # -- a broad inlay from end to end, a bright line and a line of light under it, a slim metal tongue in it
    lat = zz(.66), float(c.arc(zz(.66))) - band * .56; lw = (.128, band * .46); bowl = inset(latchline(*lat, 'flush', *lw), .001); d.pane([(z, v - .0012) for z, v in q] + lo[::-1], *look.accent, res=.022, edge=.004, sink=.0016, holes=[bowl], name='door inlay'); latch(c, *lat, look, 'flush', flip, *lw); d.pipe(lo, .0022, *look.bright, .0006, name='door line'); d.pipe([(z, v - .0045) for z, v in lo], .0016, 'glow', look.glow, -.0004, n=5, name='ambient light')
    # -- soft middle in long rolls, the armrest a broad shelf that runs into the card at both ends
    y1 = A - .085; m = [(z, v - .0012) for z, v in lo] + [(f, y1 + .0012), (e, y1 + .0012)]; h = min(v for _, v in lo) - A; fill(c.d, np.array(m), look, look.pattern if look.pattern[0] in ('diamond',) else ('roll', max(.024, h / 2), .006), name='door insert', sewn=False)
    L = [(zz(.0) + .012, A - .004, .014, .026), (zz(.10), A, .066, .050), (zz(.28), A + .002, .092, .056), (zz(.52), A + .004, .096, .058), (zz(.74), A + .008, .084, .054), (zz(.90), A + .012, .056, .046), (zz(1.00), A + .013, .024, .040), (zz(1.05), A + .013, .003, .034)]; a = Arm(c, L, soft=.030); u, line = a.cup(look, zz(.14), zz(.38), deep=.034); a.dress(look, hole=[u]); line(); _switchbed(a, look, zz(.46), zz(.70) if mine else zz(.56), mine, flip, windows or 1)
    r = .070 if not rear else .056; sp = (zf - .035, F + .205) if not rear else (z1 - .13, F + .225); _lower(c, look, z0, z1, y1, r, sp, speaker_, sound); pocket(c, z0 + .015, sp[0] - r - .034, F + .070, F + .070 + min(.190, (y1 - F) * .48), look, col=look.hide2)
    if words: tack(c, words, .0110, (zz(.18), float(c.arc(zz(.18))) - band * .55), flip, lift=.0008, space=1.3)
    return c


def _door_classic(look, z0, z1, mine, flip, rear, words=None, winder_=True, lamp=True):
    B, F = S.BELT, S.FLOOR; br = look.bright; zf = S.WHEEL[2] + .04 if not rear else z1 - .08; e, f = z0 + .002, z1 - .002; b = B - .062; zz = lambda t: lerp(z0, zf, t)
    c = Card(look, z0, z1, [(z0 - .02, b), (zz(.5), b), (z1 + .01, b)], roll=.012, zf=zf, waist=.0, foot=.004); d, A = c.d, c.arm - .010; q = _upper(c, look, z0, z1); d.pipe([(e, b - .0075), (f, b - .0075)], .0030, *br, .0004, name='door line')
    # -- upright pleats in a frame of bright moulding, plain vinyl round it, carpet below under a ribbed strip
    y0, y1 = F + .165, b - .030; o = rounded([(zz(.035), y0), (zz(.90), y0), (zz(1.0), lerp(y0, y1, .45)), (zz(1.0), y1), (zz(.035), y1)], [.02, .05, .05, .02, .02], S.pick(2, 4, 7)); p = look.pattern if look.pattern[0] == 'pleat' else ('pleat', .046, .008); fill(d, o, look, (p[0], p[1] * .95, p[2] * .9), name='door insert')
    d.pane([(e, F + .100), (f, F + .100), (f, b - .012), (e, b - .012)], 'leather', look.hide, res=.018, edge=.004, sink=.0018, holes=[inset(o, -.001)], name='door band'); d.rib(o, [(-.0052, -.002), (-.0046, .0022), (-.0016, .0040), (.0016, .0040), (.0046, .0022), (.0052, -.002)], *br, closed=True, step=.008, name='door line'); d.sew(inset(o, -.012), closed=True)
    d.pane([(e, F - .005), (f, F - .005), (f, F + .098), (e, F + .098)], 'soft', look.carpet, res=.03, edge=.003, lift=.002, name='door carpet'); d.rib([(e, F + .099), (f, F + .099)], [(-.0075, -.002), (-.0070, .0022), (-.0030, .0030), (-.0010, .0018), (.0010, .0018), (.0030, .0030), (.0070, .0022), (.0075, -.002)], *br, step=.06, name='door line')
    # -- a padded armrest on a bright base, latch and winder
    L = [(zz(.10), A - .004, .030, .026), (zz(.16), A, .056, .032), (zz(.38), A + .002, .064, .036), (zz(.60), A + .008, .058, .034), (zz(.68), A + .014, .030, .026)]; a = Arm(c, L, soft=.020); a.dress(look, twin=False); [a.c.pipe([(a.foot + k, v) for v in wide(.012, a.v[-1] - .012, 16)], .0030, *br, .0006, name='door line') for k in (0,)]
    for v, s_ in ((.0008, -1), (a.v[-1] - .0008, 1)): P = a.c.at([(x, v) for x in wide(0, a.end, 16)])[0]; mid = P.mean(0); towards(tris(np.concatenate([P, [mid]]), [(i, i + 1, 16) for i in range(15)], 'leather', look.hide2, name='door armrest'), mid + np.array((0, 0, s_)))
    latch(c, zz(.80), lerp(A, y1, .72), look, 'chrome', flip); (winder(c.board(zz(.88) if not rear else zz(.80), lerp(y0, A, .62), .004), look, 2.3) if winder_ else None); lockpin(z0 + .06, *br, tall=.014)
    if lamp: M = c.board(zz(.10), F + .050, .002); key(M, rect(.052, .026, .006, n=5), .004, *br, .0014, name='door lamp'); key(M @ Matrix.Translation((0, 0, .0036)), rect(.042, .017, .004, n=5), .002, 'gloss', 0xb01420, .0008, name='door lamp')
    if words: tack(c, words, .020, (zz(.30), lerp(A + .02, y1, .55)), flip, lift=.0080, shear=.30)
    return c


def winder(M, look=None, turn=0.0, L=.105):
    """A window winder: a round rose, an arched bright arm, a knob that spins."""
    look = look or LOOK; br = look.bright; n = S.pick(10, 20, 48); K = M @ Matrix.Rotation(turn, 4, 'Z'); lathe([(.024, -.006), (.024, .0015), (.019, .004), (.013, .0055), (.0115, .017), (.0085, .021), (0, .0215)], n, *br, K, name='winder')
    q = spline([(0, 0, .0165), (L * .3, 0, .0215), (L * .72, 0, .0225), (L, 0, .0180)], S.pick(2, 4, 8)); sweep([(K @ Vector(p))[:] for p in q], rounded([(-.0070, -.0025), (.0070, -.0025), (.0050, .0030), (-.0050, .0030)], .0022, S.pick(1, 2, 4)), *br, up=(M.to_3x3() @ Vector((0, 0, 1)))[:], scale=lambda t: (1.25 - .35 * t, 1), smooth=60, name='winder'); N = K @ Matrix.Translation((L, 0, .020)); lathe([(.0070, 0), (.0080, .002), (.0100, .008), (.0125, .018), (.0125, .023), (.0095, .0275), (0, .0285)], n, 'gloss', 0x15161a, N, name='winder'); lathe([(.0084, .0020), (.0094, .0030), (.0088, .0044)], n, *br, N, name='winder')


def _door_race(look, z0, z1, mine, flip, rear, words=None, sheet=None, seal=True, holes=True):
    """A sheet of carbon or painted metal with a rolled edge, big swaged holes, a strap to pull and a strap to open."""
    B, F = S.BELT, S.FLOOR; sh = sheet or look.accent; zf = S.WHEEL[2] + .04 if not rear else z1 - .08; e, f = z0 + .002, z1 - .002; zz = lambda t: lerp(z0, zf, t); c = Card(look, z0, z1, [(z0 - .02, B - .04), (z1 + .01, B - .04)], roll=.006, zf=zf, waist=0, foot=0); d, A = c.d, c.arm
    hs = [arc(zz(t), y, r, n=S.pick(10, 22, 60) + 1)[:-1] for t, y, r in ((.18, F + .20, .055), (.42, F + .20, .055), (.66, F + .20, .055))] if holes else []; o = [(e, F - .005), (f, F - .005), (f, B + .057), (e, B + .057)]; d.pane(o, *sh, res=.026, edge=0, holes=hs, name='door sheet')
    for h in hs: d.pipe(h, .0044, *sh, .0010, closed=True, step=.008, n=9, name='door sheet'); d.pane(inset(h, -.004), 'trim', 0x0c0d10, res=.03, edge=0, lift=-.018, name='door sheet')
    p = rounded([(zz(.04), F + .32), (zz(.92), F + .32), (zz(.98), F + .36), (zz(.98), B - .080), (zz(.04), B - .080)], .025, S.pick(2, 4, 7)); d.rib(p, [(-.0070, -.001), (-.0040, .0034), (.0040, .0034), (.0070, -.001)], *sh, closed=True, step=.010, name='door sheet')
    for z in wide(z0 + .035, zf + .04, S.pick(0, 0, 7)):
        for y in (F + .045, B - .050): M = c.board(z, y, .0006); lathe([(.0070, 0), (.0068, .0014), (.0040, .0030), (0, .0032)], 16, 'metal', TITAN, M, name='bolts')
    # -- the pull: webbing between two plates; the latch: a loop
    y = min(A + .045, B - .125); a, b_ = c.at(zz(.24), y, .001), c.at(zz(.68), y + .018, .001); q = spline([a, lerp(a, b_, .12) + (-.016, -.004, 0), lerp(a, b_, .5) + (-.034, -.014, 0), lerp(a, b_, .88) + (-.016, -.004, 0), b_], S.pick(2, 4, 9)); ribbon(q, (-1, .15, 0), .030, 'soft', look.hide2, t=.0016, name='door strap')
    for z, y_ in ((zz(.24), y), (zz(.68), y + .018)): M = c.board(z, y_, .002); key(M, rect(.034, .042, .005, n=5), .0040, 'metal', TITAN, .0010, name='door strap'); bolt(M @ Matrix.Translation((0, 0, .004)), .0070)
    latch(c, zz(.84), y - .055, look, 'strap', flip)
    if words: tack(c, words, .050, (zz(.44), lerp(y, F + .32, .52)), flip, col=look.thread, slot='gloss', lift=.0006, shear=.22, space=1.05)
    return c


# ------------------------------------------------------------------------------------------------ gear sticks, selectors, handbrakes
# These take a place M on something flat, as over(x, y, z, slope) gives it: x to the driver's right, y forwards, z up.

def squircle(n, p=.45): a = np.arange(n) * TAU / n; f = lambda t: np.sign(t) * np.abs(t) ** p; return f(np.cos(a)), f(np.sin(a))


def ballof(r, M, slot, col, dimples=0, depth=.0007, name='knob', n=(40, 28)):
    """A ball. dimples: how many hollows it has (a golf ball)."""
    if dimples and best():
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1); i = np.arange(dimples) + .5; ph = np.arccos(1 - 2 * i / dimples); th = PI * (1 + 5 ** .5) * i; c = np.stack([np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)], 1); bm.verts.ensure_lookup_table()
        V = np.array([v.co[:] for v in bm.verts]); a = np.arccos(np.clip((V @ c.T).max(1), -1, 1)); w = 1.62 / math.sqrt(dimples); h = -depth * np.clip(1 - (a / w) ** 2, 0, 1) ** .8
        for v, k in zip(bm.verts, h): v.co = v.co * (r + k)
        p = from_bm(bm, slot, col, name=name, smooth=70); return p.move(M)
    m = S.pick(5, 9, n[1]); return lathe([(r * math.sin(t), -r * math.cos(t)) for t in wide(0, PI, m)], S.pick(8, 16, n[0]), slot, col, M, name=name, smooth=70)


def shiftmap(M, size=.017, col=WHITE, slot='soft', gears=6, w=.0011, reverse='R'):
    """The pattern of the gears on top of a knob: lines and figures."""
    if not S.LEVEL: return
    k = (gears + 1) // 2; m = k + bool(reverse); dx = size * (.29 if m > 3 else .36 if m > 2 else .5); xs = [(i - (m - 1) / 2) * dx for i in range(m)]; h = size * .30; r = xs.pop(0) if reverse else None
    def line(a, b): a, b = Vector(a), Vector(b); t = (b - a).normalized(); n = Vector((-t.y, t.x)) * w / 2; plate([a - n - t * w / 2, b - n + t * w / 2, b + n + t * w / 2, a + n - t * w / 2], .0003, slot, col, M, name='shift pattern')
    line((xs[0] if r is None else r, 0), (xs[-1], 0)); (line((r, 0), (r, h)) if r is not None else None)
    for i, x in enumerate(xs): line((x, -h if 2 * i + 2 <= gears else 0), (x, h))
    if best():
        if r is not None: text(reverse, size * .22, .0003, slot, col, M @ Matrix.Translation((r, h + size * .16, .00015)), res=2, name='shift pattern')
        for i, x in enumerate(xs):
            for j, y in ((2 * i + 1, h + size * .16), (2 * i + 2, -h - size * .16)):
                if j <= gears: text(str(j), size * .235, .0003, slot, col, M @ Matrix.Translation((x, y, .00015)), res=2, name='shift pattern')


KNOBS = {'alu': .112, 'golf': .118, 'cue': .150, 'wood': .120, 'leather': .112, 'ball': .118, 'tee': .165, 'tall': .185}


def stick(knob='alu', length=None, look=None, gears=6, lean=0.0, col=None, ring_=True):
    """The moving part of a gear stick by itself, for a trim.py's lever(): the pivot is the origin, y points up. length: from the pivot to the
    middle of the knob (see KNOBS). knob: 'alu' (turned aluminium, waisted, with a dark cap), 'golf', 'cue' (a pool ball), 'wood', 'ball' (metal),
    'leather' (sewn), 'tee' (a T handle), 'tall' (race: a long bare lever with a small drum)."""
    look = look or LOOK; h = KNOBS[knob] if length is None else length; M = over(0, 0, 0); n = S.pick(12, 24, 72); br = look.bright
    with gather() as g:
        K = M @ Matrix.Translation((0, 0, h)); r0 = .0062 if knob not in ('cue', 'tee') else .0068
        lathe([(r0 * 1.5, -.035), (r0 * 1.5, .004), (r0 * 1.1, .010), (r0, .014), (r0, h - .020)], S.pick(6, 12, 28), 'metal', STEEL if knob != 'tall' else 0x30323a, M, name='stick')
        if ring_ and knob in ('alu', 'leather', 'ball'):                            # the collar one lifts for reverse
            lathe([(r0, h * .42), (.0105, h * .42), (.0118, h * .42 + .002), (.0118, h * .42 + .0045), (.0088, h * .42 + .008), (.0088, h * .42 + .016), (.0076, h * .42 + .019), (r0, h * .42 + .020)], n, *br, M, name='stick')
        if knob == 'alu':
            prof = [(.0088, -.0335), (.0112, -.0335), (.0120, -.0325), (.0120, -.0295), (.0113, -.0285), (.0122, -.0240), (.0158, -.0150), (.0205, -.0060), (.0232, .0030), (.0240, .0100), (.0240, .0128), (.0233, .0136), (.0233, .0146), (.0240, .0154), (.0236, .0186), (.0218, .0214), (.0190, .0230), (.0176, .0232)]
            lathe(prof, n, 'metal', 0xc6cbd2 if col is None else col, K, name='knob', smooth=30); lathe([(.0176, .0232), (.0170, .0226), (.0168, .0229), (.010, .0240), (0, .0244)], n, 'gloss', 0x14161b, K, name='knob'); lathe([(.0243, .0141), (.0236, .0141)], n, 'soft', look.thread, K, name='knob') if S.LEVEL else None
            if best():                                                              # knurling round the waist
                for i in range(30): a = i * TAU / 30; box((0, 0, 0), (.0010, .0011, .0085), 'metal', 0xb0b5bd, r=.0003, seg=1, M=K @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((.0154, 0, -.0170)) @ Matrix.Rotation(.50, 4, 'Y'), name='knob')
            shiftmap(K @ Matrix.Translation((0, 0, .0242)), .0215, 0xe9edf2, gears=gears)
        elif knob in ('golf', 'cue', 'wood', 'ball'):
            r = {'golf': .0245, 'cue': .0285, 'wood': .0255, 'ball': .0225}[knob]; c = {'golf': ('gloss', 0xe9e9e4), 'cue': ('gloss', 0x14161a), 'wood': ('gloss', 0x6a3316), 'ball': br}[knob]; c = (c[0], c[1] if col is None else col)
            ballof(r, K, *c, dimples=190 if knob == 'golf' else 0); lathe([(r0, -r - .010), (.0105, -r - .010), (.0112, -r - .008), (.0112, -r - .002), (.0095, -r + .0022)], n, *br, K, name='knob')
            t = K @ Matrix.Translation((0, 0, r * .955)); cap = r * .52
            if knob == 'cue': lathe([(cap, -.0025), (cap * .97, .0004), (cap * .6, .0012), (0, .0014)], n, 'gloss', 0xf1eee4, t, name='knob'); text('8', cap * 1.5, .0003, 'gloss', 0x101114, t @ Matrix.Translation((0, -.0003, .0015)), res=S.pick(1, 2, 4), name='shift pattern') if S.LEVEL else None
            else: lathe([(cap, -.0040), (cap, .0002), (cap * .93, .0010), (cap * .88, .0004), (0, .0006)], n, *br, t, name='knob'); lathe([(cap * .87, .0006), (0, .0009)], n, 'gloss', 0x14161b, t, name='knob'); shiftmap(t @ Matrix.Translation((0, 0, .0009)), cap * 1.45, 0xe9edf2, gears=gears, w=.0009)
        elif knob == 'leather':
            X, Y = squircle(S.pick(10, 16, 56), .80); st = [(-.034, .0110, .0115), (-.028, .0130, .0140), (-.012, .0205, .0220), (.004, .0245, .0265), (.016, .0225, .0245), (.023, .0170, .0185), (.0262, .0085, .0090), (.0268, .0010, .0010)]; G = spline(np.array(st), S.pick(1, 2, 6)); P = np.array([[(K @ Vector((x * a, y * b, z)))[:] for x, y in zip(X, Y)] for z, a, b in G]); bodied(grid(P, 'leather', look.hide, wrap=True, name='knob', smooth=75))
            for sg in (1, -1): j = int(np.argmin(np.abs(X) + (Y * sg < 0) * 9)); q = P[2:-4, j]; o = q - np.array(K.to_translation()); stitch(q + o * .012, o)
            lathe([(.0108, -.037), (.0125, -.036), (.0125, -.033), (.0110, -.032)], n, *br, K, name='knob'); key(K @ Matrix.Translation((0, .001, .0262)), arc(0, 0, .0125, n=S.pick(8, 16, 40))[:-1], .0012, *br, name='knob'); shiftmap(K @ Matrix.Translation((0, .001, .0275)), .0165, 0x14161b, gears=gears, w=.0009)
        elif knob == 'tee':
            q = [(x, .004 * math.cos(x / .048 * 1.4), 0) for x in wide(-.046, .046, S.pick(3, 7, 25))]; tube([(K @ Vector(p))[:] for p in q], lambda t: (.0125 * (1 - .28 * (2 * t - 1) ** 2), .0150 * (1 - .28 * (2 * t - 1) ** 2)), 'gloss' if col is not None else br[0], br[1] if col is None else col, n=S.pick(7, 12, 30), name='knob'); lathe([(r0, -.024), (.0098, -.022), (.0105, -.010), (.0125, -.004)], n, *br, K, name='knob')
        else:
            lathe([(.0080, -.030), (.0150, -.028), (.0162, -.024), (.0162, .022), (.0140, .0255), (0, .026)], n, 'metal', look.bright[1] if col is None else col, K, name='knob', shape=(lambda a: 1 + .012 * math.cos(24 * a)) if best() else None, smooth=25); word('SEQ', .0085, K @ Matrix.Translation((0, 0, .0262)), 'soft', 0x14161b)
    return g.move(Matrix.Rotation(lean, 4, 'X')) if lean else g


def gaiter(M, look=None, size=(.088, .100), height=.040, neck=.0135, kind='leather', frame_=True, folds_=6):
    """The boot of a gear stick, which stays in the cabin: from its frame it closes round the pivot at `height`. kind: 'leather' (pleated and
    sewn at the corners) or 'rubber' (round bellows with a bright ring)."""
    look = look or LOOK; n = S.pick(12, 20, 72); top = M @ Vector((0, 0, .5)); br = look.bright
    if kind == 'rubber':
        r = min(size) / 2; m = S.pick(5, 9, 49); prof = []
        for t in wide(0, 1, m): k = lerp(r * .92, neck, t ** .8); prof.append((k + (.0042 * (1 - .5 * t) * math.cos(t * TAU * 4.5) if S.LEVEL else 0), height * t))
        lathe(prof, n, 'soft', RUBBER + 0x050506, M, name='gaiter', smooth=80); lathe([(r * 1.12, 0), (r * 1.12, .0030), (r * 1.05, .0052), (r * .96, .0040), (r * .93, -.002)], n, *br, M, name='shifter')
        for i in range(S.pick(0, 0, 4)): a = PI / 4 + i * PI / 2; screw(M @ Matrix.Translation((math.cos(a) * r * 1.035, math.sin(a) * r * 1.035, .0046)), .0020, 0x9a9da6)
        return
    X, Y = squircle(n, .42); a, b = size[0] / 2 - .003, size[1] / 2 - .003; rows, m = [], S.pick(4, 9, 45)
    for i in range(m):
        t = i / (m - 1); k = (1 - t) ** 1.25; f = (.0024 * math.cos(t * folds_ * TAU) if best() else 0) * (1 - t * .45); p = lerp(.42, 1.0, t); c = lambda v, e: np.sign(v) * np.abs(v) ** (e / .42)
        rows.append([(M @ Vector((c(x, p) * (neck + (a - neck) * k + f), c(y, p) * (neck + (b - neck) * k + f), -.004 + (height + .004) * t ** .80 + f * .4)))[:] for x, y in zip(X, Y)])
    R = np.array(rows); towards(grid(R, 'leather', look.hide, wrap=True, name='gaiter', smooth=75), top)
    if best():
        for sx, sy in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
            j = int(np.argmin(np.abs(X - sx * .80) + np.abs(Y - sy * .80))); q = R[2:-3, j]; o = q - np.array(M.to_translation()); u = o * [1, .2, 1] / np.linalg.norm(o, axis=1)[:, None] + np.array([0, .7, 0])
            for w in (-.0022, .0022): s_ = np.cross(np.gradient(q, axis=0), u); s_ /= np.linalg.norm(s_, axis=1)[:, None]; stitch(q + u * .0006 + s_ * w, u, pitch=.0042, ln=.0031)
    N = M @ Matrix.Translation((0, 0, height)); lathe([(neck + .0014, -.006), (neck + .0022, -.002), (neck + .0014, .0022), (neck - .0010, .0030), (neck - .0030, .0010)], S.pick(10, 18, 44), *br, N, name='shifter')
    if frame_:
        o = rect(size[0] + .010, size[1] + .010, .016, n=7); ring(M @ Matrix.Translation((0, 0, .0010)), o, .0036, *br, n=10, name='shifter'); ring(M @ Matrix.Translation((0, 0, .0004)), rect(size[0] + .018, size[1] + .018, .019, n=7), .0011, 'gloss', PIANO, name='shifter')


def gateplate(M, look=None, size=(.098, .112), gears=6, height=.004):
    """An open metal gate: a plate with the H cut through it, polished edges, a dark well below (put the pivot some 30 mm under it)."""
    look = look or LOOK; k = (gears + 1) // 2; w = .0115; xs = [(i - (k - 1) / 2) * .026 for i in range(k)]; h = .034; L = []
    for i, x in enumerate(xs): L += [(x - w / 2, w / 2), (x - w / 2, h), (x + w / 2, h), (x + w / 2, w / 2)]
    for i, x in list(enumerate(xs))[::-1]: L += [(x + w / 2, -w / 2), (x + w / 2, -h if 2 * i + 2 <= gears else -w / 2), (x - w / 2, -h if 2 * i + 2 <= gears else -w / 2), (x - w / 2, -w / 2)]
    L = [p for i, p in enumerate(L) if i == 0 or math.dist(p, L[i - 1]) > 1e-6]; hole = rounded(L, .0032, S.pick(1, 2, 5)); o = rect(*size, .012, n=7); plate(o, height, *look.bright, M, r=.0010, holes=[hole[::-1]], seg=2, name='gate')
    towards(grid(np.array([[(M @ Vector((x * f, y * f, z)))[:] for x, y in np.concatenate([hole, hole[:1]])] for f, z in ((1, height * .3), (1, -.018))]), 'trim', 0x08090b, name='gate'), M @ Vector((0, 0, 0))); key(M @ Matrix.Translation((0, 0, -.019)), rect(size[0] * .9, size[1] * .8, .01), .001, 'soft', 0x08090b, 0, name='gate')
    for sx in (-1, 1):
        for sy in (-1, 1): screw(M @ Matrix.Translation((sx * (size[0] / 2 - .010), sy * (size[1] / 2 - .010), height)), .0024)
    for i, x in enumerate(xs):
        for j, y in ((2 * i + 1, h + .0075), (2 * i + 2, -h - .0075)):
            if j <= gears: word(str(j), .0080, M @ Matrix.Translation((x, y, height)), 'soft', 0x16181d)


def handbrake(M, look=None, length=.235, up=.16, grip='leather', w=.0155):
    """A handbrake lever: M is its hinge, it runs forwards and rises by `up` (radians). grip: 'leather' (sewn), 'metal' (drilled aluminium), 'rubber'."""
    look = look or LOOK; br = look.bright; K = M @ Matrix.Translation((0, 0, .012)) @ Matrix.Rotation(up, 4, 'X'); P = lambda x, y, z: (K @ Vector((x, y, z)))[:]; n = S.pick(7, 12, 36)
    o = rounded([(-.022, -.030), (.022, -.030), (.022, .105), (-.022, .105)], .014, S.pick(1, 3, 6)); ring(M, o, .0026, *br, name='handbrake')
    X, Y = squircle(S.pick(10, 16, 48), .6); m = S.pick(4, 7, 27); ya = length * .42 - .001; A = np.array([(M @ Vector((x * .0208, .0375 + y * .0662, .0008)))[:] for x, y in zip(X, Y)]); B = np.array([P(x * .0112, ya, .010 - y * .0118) for x, y in zip(X, Y)]); nz = np.array(M.to_3x3() @ Vector((0, 0, 1))); mid = (A.mean(0) + B.mean(0)) / 2
    rows = [lerp(A, B, t ** 1.15) + nz * .012 * math.sin(PI * t) * (.35 + .65 * (1 - Y[:, None]) / 2) + (0 if not best() else (lerp(A, B, t) - mid) * (.040 * math.cos(t * 6 * TAU) * math.sin(PI * t))) for t in wide(0, 1, m)]; towards(grid(np.array(rows), 'leather', look.hide, wrap=True, name='gaiter', smooth=75), M @ Vector((0, .04, .5)))
    a, b = length * .42, length; tube([P(0, y, .010) for y in (.03, a + .01)], (.0072), *((br if grip == 'metal' else ('metal', TITAN))), n=S.pick(5, 10, 20), name='handbrake')
    if grip == 'metal':
        lathe([(.0110, a), (.0130, a + .002), (.0130, b - .004), (.0115, b)], n, *br, K @ Matrix.Translation((0, 0, .010)) @ Matrix.Rotation(-PI / 2, 4, 'X'), name='handbrake')
        for i in range(S.pick(0, 0, 6)):
            for sg in (0, 1): lathe([(.0036, .0126), (.0034, .0134), (0, .0128)], 14, 'trim', 0x0c0d10, K @ Matrix.Translation((0, a + .018 + i * (b - a - .034) / 5, .010)) @ Matrix.Rotation(sg * PI / 2 - PI / 2, 4, 'Y') @ Matrix.Rotation(PI / 2, 4, 'Y') @ Matrix.Rotation(-PI / 2, 4, 'Y'), name='handbrake')
    else:
        G = spline(np.array([(a, .0085, .0090, 0), (a + .006, .0125, .0130, 0), (lerp(a, b, .35), w * .96, .0165, .001), (lerp(a, b, .7), w, .0175, .002), (b - .012, w * .92, .0160, .002), (b - .002, .0110, .0120, .001), (b, .0095, .0100, .001)]), S.pick(1, 3, 7)); X, Y = squircle(S.pick(8, 14, 44), .82); R = np.array([[P(x * p, y, .010 + d + z * q) for x, z in zip(X, Y)] for y, p, q, d in G]); bodied(grid(R, 'leather' if grip == 'leather' else 'soft', look.hide if grip == 'leather' else 0x1a1b20, wrap=True, name='handbrake', smooth=75)); j = int(np.argmin(Y))
        up_ = np.array(K.to_3x3() @ Vector((0, 0, 1)))
        for e in (-1, 1): q = np.array([P(e * .0030, y, .0104 + d + z) for y, p, z, d in G[4:-4]]); stitch(q, up_, pitch=.0044, ln=.0032) if grip == 'leather' and len(q) > 2 else None
        lathe([(.0095, a - .004), (.0125, a - .001), (.0128, a + .004), (.0118, a + .006)], n, *br, K @ Matrix.Translation((0, 0, .010)) @ Matrix.Rotation(-PI / 2, 4, 'X'), name='handbrake')
    lathe([(.0102, b - .002), (.0106, b + .002), (.0090, b + .0036), (.0066, b + .0036), (.0064, b + .012), (.0050, b + .014), (0, b + .0142)], n, *br, K @ Matrix.Translation((0, 0, .011)) @ Matrix.Rotation(-PI / 2, 4, 'X'), name='handbrake')


def rotary(M, look=None, r=.031, h=.024, letters='PRND', lit=3):
    """A round gear selector standing on a dark disc, with its letters in an arc in front of it."""
    look = look or LOOK; n = S.pick(16, 36, 160); lathe([(r * 1.42, 0), (r * 1.42, .0020), (r * 1.36, .0030), (r * 1.05, .0026)], S.pick(16, 32, 90), 'gloss', PIANO, M, name='rotary'); lathe([(r * 1.10, .0026), (r * 1.10, .0032), (r * 1.05, .0032)], S.pick(16, 32, 90), 'glow', look.glow, M, name='rotary')
    lathe([(r, .002), (r * 1.02, .004), (r * 1.02, h - .004), (r * .98, h - .001), (r * .88, h), (r * .84, h - .001)], n, *look.bright, M, shape=(lambda a: 1 + .012 * abs(math.sin(a * 36)) ** .6) if best() else None, smooth=18, name='rotary'); lathe([(r * .84, h - .001), (r * .5, h - .0025), (0, h - .0030)], S.pick(16, 32, 72), 'gloss', 0x14161b, M, name='rotary')
    key(M @ Matrix.Translation((0, r * .60, h - .0022)), rect(.0022, .0080, .0008, n=2), .0008, 'glow', look.glow, 0, name='rotary')
    for i, ch in enumerate(letters): a = PI / 2 + (len(letters) / 2 - .5 - i) * .36; word(ch, .0070, M @ Matrix.Translation((math.cos(a) * r * 1.25, math.sin(a) * r * 1.25, .0030)), 'glow', look.glow if i == lit else WHITE)


def stub(M, look=None, letters='PRND', lit=3, w=.036, h=.052):
    """A short selector like a small lever, standing in a glossy slot beside its letters."""
    look = look or LOOK; o = rect(.052, .110, .012, n=7); key(M, o, .0030, 'gloss', PIANO, .0010, name='shifter'); ring(M, o, .0013, *look.bright, z=.0022, name='shifter'); key(M @ Matrix.Translation((0, 0, .0028)), rect(.024, .066, .010, n=6), .0010, 'soft', 0x08090b, 0, name='shifter')
    X, Y = squircle(S.pick(10, 16, 52), .62); st = [(.002, .0085, .010, .0), (.012, .0090, .0110, .0), (.024, .0125, .0140, -.001), (.034, w * .46, .0200, -.003), (.044, w * .50, .0230, -.004), (h - .004, w * .47, .0215, -.004), (h, w * .34, .0150, -.004), (h + .0008, .001, .001, -.004)]; G = spline(np.array(st), S.pick(1, 2, 6)); R = np.array([[(M @ Vector((x * a, y * b + d, z)))[:] for x, y in zip(X, Y)] for z, a, b, d in G]); i = int(np.argmin(np.abs(G[:, 0] - .034))); bodied(grid(R[i:], 'leather', look.hide, wrap=True, name='grip', smooth=75), M @ Vector((0, 0, .04))); bodied(grid(R[:i + 1], *look.bright, wrap=True, name='grip', smooth=75), M @ Vector((0, 0, .02))); tube(R[i] + (0, .0002, 0), .0010, *look.bright, n=S.pick(4, 5, 7), closed=True, name='grip'); word('P', .0072, M @ Matrix.Translation((0, -.004, h + .0008)), 'glow', look.glow)
    for i, ch in enumerate(letters): word(ch, .0076, M @ Matrix.Translation((-.0195 if w < .04 else -.02, .030 - i * .020, .0030)), 'glow', look.glow if i == lit else WHITE)


def cups(M, look=None, at=((-.047, 0), (.047, 0)), r=.0365, size=(.200, .100), lid=False, light=False, depth=.054, plate_=True):
    """Cup holders let into a plate: bright rims, rubber fingers. at: their middles. plate_: False if they sit in a panel of your own (which needs holes)."""
    look = look or LOOK; n = S.pick(12, 24, 60); holes = [arc(x, y, r, 0, TAU, n + 1)[:-1] for x, y in at]
    if plate_: plate(rect(*size, min(.018, size[1] * .3), n=6), .006, 'gloss', PIANO, M @ Matrix.Translation((0, 0, -.004)), r=.0015, holes=[h[::-1] for h in holes], seg=S.pick(1, 2, 3), name='cup holder')
    for x, y in at:
        C = M @ Matrix.Translation((x, y, .002 if plate_ else 0)); lathe([(r * 1.07, .0002), (r * 1.06, .0016), (r * 1.0, .0020), (r * .97, .0008), (r * .96, -.004)], n, *look.bright, C, name='cup holder'); lathe([(r * .97, -.003), (r * .93, -depth + .002), (0, -depth)], n, 'trim', 0x101115, C, name='cup holder')
        if light: lathe([(r * .95, -.0065), (r * .945, -.0085)], n, 'glow', look.glow, C, name='cup holder')
        for i in range(S.pick(0, 0, 3)): a = i * TAU / 3 + .5; box((0, 0, 0), (.013, .012, .016), 'soft', 0x22242a, r=.003, seg=2, M=C @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((r * .93, 0, -.018)), name='cup holder')
        if best(): lathe([(r * .80, -depth + .0005), (r * .78, -depth + .002), (r * .60, -depth + .002), (r * .58, -depth + .0005)], 40, 'soft', 0x2a2c32, C, name='cup holder')


def keys(M, look=None, signs=('park', 'hold', 'boot'), w=.030, h=.022, gap=.004, lit=(), slot='trim', col=0x202228, bed=True):
    """A row of switches side by side with their signs (names from SIGN, or short words) and small lights. lit: which of them glow."""
    look = look or LOOK; n = len(signs); W = n * w + (n - 1) * gap
    if bed: key(M @ Matrix.Translation((0, 0, -.0006)), rect(W + .010, h + .010, .005, n=5), .0016, 'gloss', PIANO, .0005, name='switches'); ring(M, rect(W + .010, h + .010, .005, n=5), .0007, *look.bright, z=.0008, name='switches')
    for i, nm in enumerate(signs):
        T = M @ Matrix.Translation(((i - (n - 1) / 2) * (w + gap), 0, .0004)); key(T, rect(w, h, .0030, n=5), .0046, slot, col, .0011, name='switches'); c = look.glow if i in lit else WHITE
        if nm in SIGN: sign(T @ Matrix.Translation((0, -.0015, .0047)), nm, min(1.2, h / .019), c, .0006)
        elif nm: word(nm, min(.0066, w * 1.4 / max(3, len(nm))), T @ Matrix.Translation((0, -.0010, .0046)), 'glow', c)
        key(T @ Matrix.Translation((0, h * .33, .0042)), rect(w * .34, .0015, .0004, n=2), .0008, 'glow', c if i in lit else 0x3a3c42, .0002, name='switches') if S.LEVEL else None


def traywell(M, out, look=None, deep=.028, mat=True, rim=True):
    """An open tray with a ribbed rubber mat. out: its outline (cut the same hole into the panel round it)."""
    look = look or LOOK; o = np.asarray(out, float); w = np.array([[(M @ Vector((x * k, y * k, z)))[:] for x, y in (o - o.mean(0))] for k, z in ((1, .0006), (.97, -deep))]); c = Vector((*o.mean(0), 0)); w = w + np.array(M.to_3x3() @ c); towards(grid(np.concatenate([w, w[:, :1]], 1), 'trim', 0x15161a, name='tray'), M @ (c + Vector((0, 0, -deep * .4)))); key(M @ Matrix.Translation((0, 0, -deep - .001)), o, .001, 'soft', 0x1b1c21, 0, name='tray')
    if rim: ring(M @ Matrix.Translation((0, 0, .0004)), o, .0011, *look.bright, name='tray')
    if mat and S.LEVEL:
        lo, hi = o.min(0), o.max(0); n = max(3, int((hi[1] - lo[1]) / S.pick(1, .011, .0050)))
        for i in range(1, n): box((c.x, lerp(lo[1], hi[1], i / n), -deep + .0006), ((hi[0] - lo[0]) * .84, .0015, .0012), 'soft', 0x2a2b31, r=.0004, seg=1, M=M, name='tray')


def armbox(z0, z1, y, base, w=.090, look=None, pad=True, fine=True, latch_=True, quilted=False):
    """The box between the seats: a stitched pad on top, leather sides, a catch at the front. y: its top; base: the height it stands on."""
    look = look or LOOK; k = w / .1195; U = [0, .085 * k, .108 * k, .124 * k, .144 * k, .176 * k]; h = y - base; X = [0, .085 * k, .107 * k, .117 * k, .1195 * k, .1185 * k]; Y = [0, -.0020, -.0065, -.0205, -.0395, -max(.055, h * .6)]; q = pch(U, np.stack([X, Y], 1)); us = wide(-U[-1], U[-1], 141); v = wide(z0, z1, 90); P = []
    for z in v:
        t = np.clip((z - z1 + .037) / .037, 0, 1); j = math.sqrt(max(0, 1 - t ** 2.3 * .985)); a = q(np.abs(us)); x = a[:, 0] * np.sign(us) * (1 - .05 * t ** 2); P.append(np.stack([x, y + a[:, 1] - h * .62 * (1 - j), z + .010 * (1 - (x / w) ** 2) * t], 1))
    c = Cloth(us, v, np.array(P), (0, y + 2, (z0 + z1) / 2)); e = U[-1] - .002; a = U[1] - .006; p = rounded([(-a, z0 + .020), (a, z0 + .020), (a, z1 - .065), (-a, z1 - .065)], [.010, .010, .024, .024], 7)
    c.pane([(-e, z0 + .001), (e, z0 + .001), (e, z1 - .001), (-e, z1 - .001)], 'leather', look.hide, res=.011, edge=S.pick(0, .004, .004), sink=.0016, holes=[inset(p, -.0012)], cols=[0, *(k * sg for k in U[1:5] for sg in (-1, 1))], name='armrest'); fn, ex = folds([[(-a * .6, lerp(z0, z1, .55)), (0, lerp(z0, z1, .53)), (a * .6, lerp(z0, z1, .55))]], .0006, .004) if best() else (None, None)
    if quilted: fill(c, p, look, name='armrest')
    else: c.pane(p, 'leather', look.hide2, res=.012, edge=.008, sink=.0034, puff=.0050, lift=.0006, fn=fn, extra=ex, name='armrest')
    c.pipe(inset(p, -.0006), .0014, 'soft', look.dark, -.0022, closed=True, name='seam'); c.sew(inset(p, -.0065), closed=True, lift=.0002)
    for sg in (1, -1): c.pipe([(sg * U[3], z0 + .004), (sg * U[3], z1 - .02)], .0011, 'soft', look.dark, -.0006, name='seam')
    ft = S.pick(.050, .040, .023); box((0, (y - .020 + base) / 2 - .004, (z0 + .011 + z1 - ft) / 2), (2 * w * S.pick(.93, .955, .97), y - .020 - base + .008, z1 - z0 - .011 - ft), 'leather', look.hide, r=.010, seg=2, name='armrest'); box((0, base + h * .52, (z0 + .010 + z1 - ft) / 2 + .0015), (2 * w * .985, .0030, z1 - z0 - .010 - ft + .003), 'trim', 0x08090b, r=.001, seg=1, name='armrest') if S.LEVEL else None
    if latch_: q, N = c.at([(0, x) for x in wide(z1 - .034, z1 - .001, 60)]); i = int(np.argmin(np.abs(q[:, 1] - y + h * .30 + .006))); M = frame(q[i] - N[i] * .0022, (-1, 0, 0), np.cross(N[i], (-1, 0, 0))); key(M, rect(.046, .016, .005, n=5), .0060, 'trim', look.plastic, .0014, name='armrest'); key(M @ Matrix.Translation((0, 0, .0058)), rect(.030, .0045, .0018, n=4), .0010, *look.bright, .0003, name='armrest')
    return c


# ------------------------------------------------------------------------------------------------ tunnels and consoles

def flank(deck, z0, z1, w=.088, foot=.135, rail=(.028, .0095), belly=.0, floor=None):
    """One side of a tunnel (x > 0): u runs from the panel's edge over a padded rail and down to the floor, v is z. deck(z): height of the panel.
    rail: its width and how far its crest stands over the deck. Returns the Cloth and the u of the rail's outer edge."""
    F = S.FLOOR if floor is None else floor; rw, rh = rail; y0 = deck(z1); H = y0 - F; pts = [(w, 0), (w + rw * .22, rh * .72), (w + rw * .50, rh), (w + rw * .80, rh * .55), (w + rw, -.002 - rw * .30)]; o = w + rw
    for t in (.12, .28, .5, .75, 1.0): pts.append((lerp(o, foot, t) + belly * math.sin(t * PI), -.002 - rw * .30 - (H - .002 - rw * .30) * t))
    Q = np.array(pts); U = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]); u = wide(0, U[-1], 95); v = wide(z0, z1, 61); q = pch(U, Q)(u); k = np.clip(1 + q[:, 1] / H, 0, 1)
    return Cloth(u, v, np.stack([np.stack([q[:, 0], np.where(q[:, 1] > -.03, float(deck(z)) + q[:, 1], F + (float(deck(z)) - F) * k), np.full(len(u), z)], 1) for z in v]), (o + 2, y0 + 1, (z0 + z1) / 2)), U[4], U[-1]


def tunnelsides(deck, z0, z1, look=None, split=None, knee=(.0, .16), **kw):
    """Both sides of a tunnel: a sewn leather rail, a knee pad cut in two by a slanting seam, carpet below. split: z of that seam."""
    look = look or LOOK; f, ur, ue = flank(deck, z0, z1, **kw); kn = min(ue - .02, ur + knee[1]); zs = z1 - .10 if split is None else split
    with gather() as g:
        f.band(.0, ur, z0, z1, S.pick(5, 9, 17), S.pick(6, 12, 26), 'leather', look.hide, name='rail'); f.sew([(ur * .52, z0 + .01), (ur * .52, z1 - .002)]); f.band(ur - .001, kn + .002, z0, z1, 3, 7, 'soft', look.dark, S.pick(-.009, -.007, -.0040), name='knee pad')
        s0, s1 = zs, zs - .070
        a = rounded([(ur + .001, z1 - .001), (ur + .001, s0), (kn, s1), (kn, z1 - .001)], [.002, .004, .004, .002], 3); b = rounded([(ur + .001, s0 - .002), (ur + .001, z0 + .001), (kn, z0 + .001), (kn, s1 - .002)], [.004, .004, .004, .004], 3)
        for i, o in enumerate((a, b)): f.pane(o, 'leather', look.hide2 if i else look.hide, res=.018, edge=.007, sink=.0026, puff=.0035, name='knee pad')
        f.twin([(ur + .004, s0 - .001), (kn - .003, s1 - .001)], .0050); f.pipe([(ur + .0005, z0), (ur + .0005, z1)], .0011, 'soft', look.dark, -.0008, name='seam'); f.pipe([(kn + .0005, z0), (kn + .0005, z1)], .0014, *look.bright, name='seam'); f.sew([(ur + .008, z0 + .01), (ur + .008, z1 - .002)])
        f.band(kn, ue, z0, z1, 5, 13, 'soft', look.carpet, name='tunnel carpet')
    g.mirror(); return f


def tunnel(kind='sport', look=None, y=None, z0=None, z1=None, at=None, slope=0.0, stick_='gaiter', brake=True, w=.088, foot=.135, **opt):
    """What stands between the front seats. kind: 'sport' (high, wrapped in leather, one panel in the accent trim), 'classic' (a slim box on a
    carpeted hump, bright mouldings), 'bridge' (a deck that floats over an open tray), 'flat' (electric car: a low island), 'race' (bare, screws and
    switches). y: height of the deck (default: under a gear hand at the car's eye height), z0, z1: rear end, front end under the dashboard (default: right up to the bulkhead).
    at: (x, z) of the gear stick's middle or selector. slope: the deck rises forwards. stick_: 'gaiter', 'rubber', 'gate', 'rotary', 'stub', None. brake: a handbrake."""
    look = look or LOOK; lift = S.EYE[1] - S.FLOOR - 1.003; y = S.FLOOR + lift + .358 if y is None else y; z0 = S.EYE[2] - .45 if z0 is None else z0; z1 = (S.WHEEL[2] + .30 if kind in ('bridge', 'flat') else pedalz() + .14) if z1 is None else z1; at = (.004, S.WHEEL[2] - .158) if at is None else at
    deck = lambda z: y + slope * (np.maximum(z, S.EYE[2]) - at[1])
    with gather() as g: globals()['_tunnel_' + kind](look, deck, z0, z1, at, slope, stick_, brake, w, foot, **opt)
    return g


def shifterat(M, look, kind, height=.036):
    if kind == 'gaiter': gaiter(M, look, height=height)
    elif kind == 'rubber': gaiter(M, look, (.105, .105), height, kind='rubber')
    elif kind == 'gate': gateplate(M, look)
    elif kind == 'rotary': rotary(M, look)
    elif kind == 'stub': stub(M, look)


HOLES = {'gaiter': (.084, .096, .014), 'rubber': (.098, .098, .047), 'gate': (.088, .100, .010)}


def _tunnel_sport(look, deck, z0, z1, at, slope, stick_, brake, w, foot, arm=None, signs=('hold', 'park', 'lamp'), rest=.092, lid=True, zb=None, joint=None):
    """arm: (z0, z1, top) of the armrest; signs: the switches behind the stick; zb: where the handbrake is hinged; joint: where the dashboard starts."""
    zf = S.WHEEL[2] - .02 if joint is None else joint; e = S.EYE[2]; a0, a1, ay = arm or (e - .31, e - .010, deck(at[1]) + rest); ang = math.atan(slope); W = 2 * w
    tunnelsides(deck, z0, z1, look, split=at[1] - .02, w=w, foot=foot); O = over(0, float(deck(at[1])), at[1], ang); P = lambda x, z, h=0.0: O @ Matrix.Translation((-x, (z - at[1]) / math.cos(ang), h))
    # -- one panel in the accent trim, from the dashboard to the armrest, with openings for stick, tray and cups
    hw, hh, hr = HOLES.get(stick_, (0, 0, 0)); L = lambda z: (z - at[1]) / math.cos(ang); back, front = L(a1 - .004), L(zf + .02); hs = [rect(hw, hh, hr, -at[0], 0, n=6)] if hw else []; ks = L(at[1] - .098)
    cz, r = L(lerp(a1, at[1] - .118, .50)), min(.036, (at[1] - .118 - a1) * .30); two = (at[1] - .118 - a1) > 4.3 * r; cx = .044 if brake else 0; cu = [(cx, cz + sg * r * 1.16) for sg in (1, -1)] if two else [(cx, cz)]
    cu = [(cx, cz)] if brake and not two else cu; hs += [arc(x, z_, r, n=S.pick(12, 24, 60) + 1)[:-1] for x, z_ in cu]; tr = rect(W - .052, .034, .008, 0, L(at[1] + .092), n=5); hs.append(tr)
    plate(rounded([(-w - .001, back), (w + .001, back), (w + .001, front), (-w - .001, front)], .002, 1), .0042, *look.accent, O @ Matrix.Translation((0, 0, -.0035)), r=.0008, holes=[np.asarray(h)[::-1] for h in hs], name='console panel'); box((0, float(deck(zf)) - .004, (zf + .01 + z1) / 2), (W + .004, .006, z1 - zf - .01), 'trim', look.dark, r=.001, seg=1, name='console panel')
    for sg in (-1, 1): tube([(O @ Vector((sg * (w - .0006), v, .0012)))[:] for v in wide(back, front, S.pick(3, 8, 20))], .0013, *look.bright, n=S.pick(4, 5, 8), name='console line')
    shifterat(P(*at), look, stick_); traywell(O, tr, look, .020); cups(O @ Matrix.Translation((0, 0, .0008)), look, cu, r, plate_=False)
    if signs: keys(O @ Matrix.Translation((0, ks, .0010)), look, signs, w=(W - .046) / len(signs), h=.019)
    if brake: handbrake(P(.040, a1 + .030 if zb is None else zb, .0006), look, length=min(.215, at[1] - .112 - (a1 + .030 if zb is None else zb)))
    armbox(a0, a1, ay, float(deck(a0)) - .02, w=w + .010, look=look)
    box((0, float(deck(z0)) - .05, (z0 + a0) / 2), (W, .10, a0 - z0 + .02), 'leather', look.hide, r=.010, seg=2, name='tunnel end')


def _tunnel_classic(look, deck, z0, z1, at, slope, stick_, brake, w, foot, arm=None, hump=.20, pleats=True):
    """A rounded, carpeted hump in the floor and on it a slim box with bright edges: stick in a rubber boot, ashtray, padded lid."""
    F = S.FLOOR; e = S.EYE[2]; H = lambda z: F + hump + .05 * ease((z - S.WHEEL[2]) / .35); hb = foot + .035; n = 41; X = [(math.cos(a), math.sin(a)) for a in wide(0, PI, n)]
    zs = wide(z0, z1, 34); G = np.array([[(hb * np.sign(c) * abs(c) ** .62, F - .004 + (H(z) - F) * abs(s_) ** .55, z) for c, s_ in X] for z in zs]); hc = Cloth(wide(-1, 1, n), zs, G, (0, 3, 0)); pile(hc.band(-1, 1, z0, z1, S.pick(7, 13, 41), S.pick(4, 9, 40), 'soft', look.carpet, name='tunnel carpet'))
    b0, b1, y = e - .30, S.WHEEL[2] + .02, float(deck(at[1])); W = w * .94; br = look.bright; lid1 = e + .020; zc, yh = (b0 + b1) / 2, H(at[1]) - .06
    side = rounded([(b0, yh), (b1 + .03, yh), (b1, y - .004), (lid1 - .01, y - .010), (b0, y - .010)], [.004, .004, .02, .03, .012], 6); M, fl = frameto((-W, 0, 0), (0, 0, 1), (0, 1, 0), (1, 0, 0)); plate(np.array([(a * fl, b) for a, b in side])[::fl], 2 * W, 'leather' if look.accent[0] != 'metal' else 'trim', look.hide2 if look.accent[0] != 'metal' else look.plastic, M, r=.006, seg=S.pick(1, 2, 4), name='console')
    O = over(0, y - .0030, at[1], math.atan(slope)); L = lambda z: z - at[1]; o = rounded([(-W + .006, L(lid1 + .006)), (W - .006, L(lid1 + .006)), (W - .006, L(b1 - .012)), (-W + .006, L(b1 - .012))], .014, 6); hw, hh, hr = HOLES.get(stick_, (0, 0, 0)); plate(o, .0040, *look.accent, O, r=.0010, holes=[rect(hw, hh, hr, -at[0], 0, n=6)[::-1]] if hw else (), name='console panel'); ring(O, o, .0028, *br, z=.0030, name='console line')
    shifterat(O @ Matrix.Translation((-at[0], 0, .0040)), look, stick_)
    if L(lid1) < -.120:                                                            # a hinged ashtray lid with a little pull
        T = O @ Matrix.Translation((0, lerp(L(lid1), -.055, .46), .0038)); h = min(.060, (-.055 - L(lid1)) * .62); key(T, rect(2 * W - .050, h, .006), .0040, *br, .0014, name='ashtray'); key(T @ Matrix.Translation((0, h * .30, .0038)), rect(.034, .006, .0028), .0030, *br, .0012, name='ashtray')
        for i in range(S.pick(0, 4, 9)): box((0, -h * .34 + i * h * .5 / S.pick(1, 4, 9), .0041), (2 * W - .066, .0012, .0008), 'trim', 0x15161a, r=.0002, seg=1, M=T, name='ashtray')
    armbox(b0 - .004, lid1, y + .050, y - .034, w=W + .004, look=look, quilted=False); tube([(sg * (W + .0015), y - .012, z) for sg, z in ((1, b0 + .01), (1, lid1 - .01))], .0022, *br, n=S.pick(4, 6, 9), name='console line'); tube([(-(W + .0015), y - .012, z) for z in (b0 + .01, lid1 - .01)], .0022, *br, n=S.pick(4, 6, 9), name='console line')
    for sg in (1, -1): tube([(sg * (W + .0012), yh + .046, z) for z in wide(b0 + .008, b1 + .014, 3)], .0020, *br, n=S.pick(4, 6, 9), name='console line')
    if brake: handbrake(over(W + .030, H(e) + .006, e - .075), look, length=.225, up=.30, grip='rubber')


def _tunnel_bridge(look, deck, z0, z1, at, slope, stick_, brake, w, foot, arm=None, signs=('hold', 'park', 'mirror'), thick=.040, drop=.150):
    """A deck that spans from the dashboard to the armrest over an open tray, with light below it."""
    e = S.EYE[2]; zf = S.WHEEL[2] - .02; a0, a1, ay = arm or (e - .31, e - .010, float(deck(at[1])) + .075); y = lambda z: float(deck(z)); low = lambda z: y(z) - drop; tunnelsides(low, z0, z1, look, split=at[1] - .02, w=w, foot=foot, knee=(0, .10)); W = w - .004; br = look.bright; ang = math.atan(slope); O = over(0, y(at[1]), at[1], ang); L = lambda z: (z - at[1]) / math.cos(ang)
    box((0, low(at[1]) - .003, (a1 + z1) / 2), (2 * w + .004, .006, z1 - a1), 'soft', 0x1b1c21, r=.001, seg=1, name='tray')
    for i in range(S.pick(0, 8, 26)): box((0, low(at[1]) + .0008, lerp(a1 + .03, zf + .12, i / S.pick(1, 7, 25))), (2 * w - .030, .0016, .0020), 'soft', 0x2a2b31, r=.0004, seg=1, name='tray')
    # -- the deck: a slab with rounded, bright edges that bends down into the armrest and up into the dashboard
    zs = [z1 - .02, zf + .10, zf, at[1], a1 + .05, a1 - .02]; q = spline([(0, y(z) - thick / 2 + .02 * ease((z - zf) / .12), z) for z in zs], S.pick(2, 4, 10)); k = w - .011; prof = rounded([(-w - .012, -thick / 2), (w + .012, -thick / 2), (w + .016, thick * .12), (w, thick / 2), (k, thick / 2), (k, .005 - thick / 2), (-k, .005 - thick / 2), (-k, thick / 2), (-w, thick / 2), (-w - .016, thick * .12)], [.010, .010, .010, .006, 0, 0, 0, 0, .006, .010], S.pick(1, 2, 5)); sweep(q, prof, 'leather', look.hide, up=(0, 1, 0), smooth=55, name='bridge'); r_ = q[q[:, 2] > zf - .012]; sweep(r_, [(-k - .002, thick / 2 - .006), (k + .002, thick / 2 - .006), (k + .002, thick / 2 - .0006), (-k - .002, thick / 2 - .0006)], 'leather', look.hide, up=(0, 1, 0), name='bridge') if len(r_) > 1 else None
    for sg in (1, -1): tube(q + (sg * (w + .0155), thick * .10, 0), .0020, *br, n=S.pick(4, 6, 9), name='console line'); stitch(q + (sg * (w + .005), thick * .46, 0), (sg * .5, .9, 0)); tube(q[:-2] + (sg * (w - .004), -thick / 2 - .0008, 0), .0016, 'glow', look.glow, n=S.pick(3, 4, 5), name='ambient light')
    hw, hh, hr = HOLES.get(stick_, (0, 0, 0)); o = rounded([(-W, L(a1 + .012)), (W, L(a1 + .012)), (W, L(zf + .01)), (-W, L(zf + .01))], .012, 6); cz = lerp(L(a1 + .012), -.075, .47); r = min(.036, (-.075 - L(a1 + .012)) * .40); cu = [(sg * .043, cz) for sg in (1, -1)]; n = S.pick(12, 24, 60)
    plate(o, .0040, *look.accent, O @ Matrix.Translation((0, 0, -.0010)), r=.0010, holes=[*([rect(hw, hh, hr, -at[0], 0, n=6)[::-1]] if hw else []), *[np.array(arc(*c_, r, n=n + 1)[:-1])[::-1] for c_ in cu]], name='console panel'); ring(O, o, .0013, *br, z=.0028, name='console line'); shifterat(O @ Matrix.Translation((-at[0], 0, .0030)), look, stick_); cups(O @ Matrix.Translation((0, 0, .0030)), look, cu, r, plate_=False, depth=.032, light=True)
    if signs and L(zf) > .085: keys(O @ Matrix.Translation((0, L(zf) - .018, .0034)), look, signs, w=(2 * W - .030) / len(signs), h=.018)
    armbox(a0, a1, ay, low(a0) - .01, w=w + .012, look=look); box((0, low(z0) - .04, (z0 + a0) / 2), (2 * w, .08, a0 - z0 + .02), 'leather', look.hide, r=.010, seg=2, name='tunnel end')


def _tunnel_flat(look, deck, z0, z1, at, slope, stick_, brake, w, foot, y1=.255, phone=True, gap=.10):
    """An electric car: no tunnel, a low island between the seats with a sloping charging pad, cup holders under a sliding lid and a broad armrest."""
    F = S.FLOOR; e = S.EYE[2]; lift = S.EYE[1] - S.FLOOR - 1.003; y = F + lift + y1; zf = S.WHEEL[2] - gap; a0, a1 = e - .30, e + .04; W = w + .018; br = look.bright
    side = rounded([(a0 - .02, F + .004), (zf - .055, F + .004), (zf, y + .035), (zf - .012, y + .055), (at[1] - .06, y), (a1 - .03, y - .006), (a0 - .02, y - .006)], [.02, .05, .02, .01, .05, .01, .03], S.pick(2, 4, 8)); ck = .024; p0, p1 = a1 + .004, at[1] - .064; core = [(a0 - .02, F + .004), (zf - .055, F + .004), (zf, y + .035), (zf - .012, y + .054), (p1 + .002, y - .001), (p1 + .002, y - .058), (p0 - .002, y - .058), (p0 - .002, y - .007), (a0 - .02, y - .007)]
    for x, t, sh_, r in ((-W, ck, side, .011), (W - ck, ck, side, .011), (-W + ck - .001, 2 * (W - ck) + .002, core, 0)): M, fl = frameto((x, 0, 0), (0, 0, 1), (0, 1, 0), (1, 0, 0)); plate(np.array([(a * fl, b) for a, b in sh_])[::fl], t, 'leather', look.hide, M, r=r, seg=S.pick(1, 2, 5) if r else 1, name='island')
    for sg in (1, -1): N, f2 = frameto((sg * (W - .0005), 0, 0), (0, 0, 1), (0, 1, 0), (sg, 0, 0)); i = inset(side, .026); key(N, np.array([(a * f2, b) for a, b in i])[::f2], .0030, *look.accent, .0010, name='island panel'); ring(N, np.array([(a * f2, b) for a, b in i])[::f2], .0013, *br, z=.0020, name='console line')
    box((0, F + .006, (a0 + zf) / 2 - .03), (2 * W - .030, .004, zf - a0 - .03), 'glow', look.glow, r=.001, seg=1, name='ambient light')
    # -- the pad for a telephone leans towards the driver; selector, cups, lid
    s_ = math.atan2(.055, zf - .012 - at[1] + .06); mid = (zf - .012 + at[1] - .06) / 2; P = over(0, y + .0275 + .0012, mid, s_); ln = (zf - at[1] + .048) / math.cos(s_) - .030; key(P, rect(2 * W - .034, ln, .012, n=7), .0022, 'gloss', PIANO, .0008, name='charging pad'); ring(P, rect(2 * W - .034, ln, .012, n=7), .0012, *br, z=.0016, name='charging pad')
    if phone:
        for sg in (1, -1): key(P @ Matrix.Translation((sg * (W - .017) * .5, 0, .0020)), rect(W - .032, ln - .026, .008, n=6), .0016, 'soft', 0x24262c, .0005, name='charging pad'); strokes(P @ Matrix.Translation((sg * (W - .017) * .5, 0, .0037)), [[(-1.6, 3.4), (-3.0, -.4), (0, -.4), (-1.0, -3.8), (2.8, 1.0), (.2, 1.0), (1.4, 3.4), (-1.6, 3.4)]], .0005, 0x8a8e98, 1.5)
    D = over(0, y - .001, at[1] - .06); span = at[1] - .06 - a1; sel = {'rotary': rotary, 'stub': stub}.get(stick_); c0 = -span * (.66 if sel else .52); hc = span * (.58 if sel else .84); rc = min(.035, hc * .42)
    if sel: sel(D @ Matrix.Translation((0, -span * .19, .003)), look); key(D @ Matrix.Translation((0, -span * .19, 0)), rect(2 * W - .030, span * .34, .008, n=6), .0024, *look.accent, .0008, name='console panel')
    cups(D @ Matrix.Translation((0, c0, 0)), look, ((-.043, 0), (.043, 0)), rc, size=(2 * W - .030, hc), light=True); armbox(a0, a1, y + .052, y - .012, w=W + .002, look=look, quilted=look.pattern[0] == 'diamond')


def _tunnel_race(look, deck, z0, z1, at, slope, stick_, brake, w, foot, arm=None, signs=('IGN', 'PUMP', 'FAN', 'LAMP'), shell_=None):
    """Bare: the tunnel in the accent material with bolted joints, a plate of toggle switches with guards, a brake balance knob, a tall lever."""
    sh = shell_ or look.accent; e = S.EYE[2]; f, ur, ue = flank(deck, z0, z1, w=w * .70, foot=foot, rail=(.040, .004)); br = look.bright; F = S.FLOOR
    with gather() as g:
        f.band(0, ue, z0, z1, S.pick(6, 12, 40), S.pick(4, 8, 30), *sh, name='tunnel shell')
        for z in wide(z0 + .05, S.WHEEL[2], 7): P, N = f.at([(ue - .030, z)]); (lathe([(.0060, 0), (.0056, .0018), (.0030, .0028), (0, .0028)], 16, 'metal', TITAN, frame(P[0], (0, 0, 1), np.cross(N[0], (0, 0, 1))), name='bolts') if best() else None)
        f.rib([(ue - .012, z0), (ue - .012, z1)], [(-.014, 0), (.014, 0), (.014, .0022), (-.014, .0022)], 'metal', 0x767b85, step=.1, name='tunnel flange')
    g.mirror(); y = float(deck(at[1])); O = over(0, y + .0005, at[1], math.atan(slope)); box((0, float(deck((z0 + z1) / 2)) - .002, (z0 + z1) / 2), (w * 1.42, .005, z1 - z0), *sh, r=.001, seg=1, name='tunnel shell')
    if stick_: shifterat(O @ Matrix.Translation((-at[0], 0, .003)), look, stick_) if stick_ in HOLES else rotary(O, look)
    T = O @ Matrix.Translation((0, -.150, .003)); w2 = w * 1.36; o = rect(w2, .130, .008); plate(o, .0040, 'metal', 0x2a2c32, T, r=.0010, name='switch plate')
    for sx in (-1, 1):
        for sy in (-1, 1): screw(T @ Matrix.Translation((sx * (w2 / 2 - .007), sy * .058, .004)), .0024)
    for i, nm in enumerate(signs):
        Q = T @ Matrix.Translation(((i % 2 - .5) * w2 * .46, .032 - (i // 2) * .052, .004)); lathe([(.0072, 0), (.0072, .0030), (.0050, .0036), (.0048, .0070), (.0030, .0074)], S.pick(6, 12, 24), *br, Q, name='toggles'); tube([(Q @ Vector(p))[:] for p in ((0, 0, .006), (0, .0065, .022))], lambda t: .0020 + .0014 * t, *br, n=S.pick(5, 8, 14), name='toggles'); word(nm, .0060, Q @ Matrix.Translation((0, -.0150, 0)), 'glow', WHITE)
        for sg in (-1, 1): tube([(Q @ Vector(p))[:] for p in spline([(sg * .0115, -.010, 0), (sg * .0115, -.008, .017), (sg * .0115, .010, .017), (sg * .0115, .012, 0)], S.pick(1, 2, 5))], .0014, 'metal', 0xc01a22 if i == 0 else 0x9a9da6, n=S.pick(3, 5, 8), name='toggles')
    K = O @ Matrix.Translation((0, -.262, .003)); lathe([(.026, 0), (.026, .003), (.020, .005), (.019, .022), (.017, .025), (0, .0255)], S.pick(10, 24, 96), 'metal', 0xc01a22, K, shape=(lambda a: 1 + .035 * math.cos(12 * a)) if best() else None, smooth=25, name='brake balance'); word('BRAKE BALANCE', .0052, K @ Matrix.Translation((0, .033, 0)), 'glow', WHITE)
    if brake: handbrake(O @ Matrix.Translation((-w * .2, -.36, .002)), look, length=.26, up=.5, grip='metal')


# ------------------------------------------------------------------------------------------------ floor, mats, pedals, sills

def pile(p, amount=.22, seed=3):
    """Carpet is never one even tone (on a pale one that shows sooner, so it varies less)."""
    amount *= 1 - .75 * min(1, float(np.mean(p.C[:, :3])) * 4); r = np.random.default_rng(seed); p.C = p.C * (1 + amount * (r.random((len(p.C), 1)) * 2 - 1)); return p


def pedalz(): return S.EYE[2] + .978       # where the pedals stand


def floorskin(z0, z1=None, half=None):
    """The floor as a Cloth (u = x, v = z): flat, then climbing to the bulkhead; narrower between the front wheels."""
    F, p = S.FLOOR, pedalz(); z1 = p + .28 if z1 is None else z1; half = S.XIN - .002 if half is None else half; u, v = wide(-half, half, 40), wide(z0, z1, 120); t = np.clip((v - p - .005) / .30, 0, 1); h = F + .30 * ease(t) * t ** .3; k = 1 - .17 * ease((v - S.AXF + S.WR + .10) / .10); X, Z = np.meshgrid(u, v)
    return Cloth(u, v, np.stack([X * k[:, None], h[:, None] * np.ones((1, 40)), Z], 2), (0, 2, 0))


def floor(look=None, z0=None, mats=True, bare=None):
    """Carpet from z0 to the bulkhead, and two mats with their name woven in. bare: (slot, colour) for a race car: painted or bare sheet with ribs, no carpet."""
    look = look or LOOK; F, p = S.FLOOR, pedalz(); z0 = S.EYE[2] - .55 if z0 is None else z0; c = floorskin(z0); h = c.u1; r = np.random.default_rng(5)
    if bare:
        c.band(-h, h, z0, c.v1, S.pick(5, 9, 30), S.pick(10, 22, 60), *bare, name='floor')
        for sg in (1, -1):
            for i in range(S.pick(0, 4, 7)): x = sg * (S.EYE[0] - .165 + i * .33 / S.pick(1, 3, 6)); c.rib([(x, S.EYE[2] + .32), (x, p - .06)], [(-.011, 0), (-.006, .004), (.006, .004), (.011, 0)], *bare, step=.05, name='floor')
        footwell(c, look, *bare); return c
    pile(c.band(-h, h, z0, c.v1, S.pick(5, 9, 56), S.pick(10, 22, 84), 'soft', look.carpet, name='carpet'))
    if mats:
        for sg in (1, -1): mat(c, look, sg)
    footwell(c, look)
    a = rounded([(S.EYE[0] - .150, p - .235), (S.EYE[0] + .030, p - .235), (S.EYE[0] + .030, p - .045), (S.EYE[0] - .150, p - .045)], .012, 5); c.pane(a, 'trim', 0x17181c, res=.04, edge=.003, lift=.0118, wall=.003, name='heel plate')
    for i in range(S.pick(0, 6, 15)): z = p - .223 + i * .0118 * S.pick(1, 2.5, 1); c.rib([(S.EYE[0] - .140, z), (S.EYE[0] + .020, z)], [(-.0026, 0), (.0026, 0), (.0018, .0024), (-.0018, .0024)], 'trim', 0x25262c, lift=.0117, step=.08, name='heel plate')
    return c


def footwell(c, look=None, slot='soft', col=None):
    """The bulkhead over the end of a floor skin c, and the kick panels between it and the doors."""
    look = look or LOOK; col = look.carpet if col is None else col; w = abs(c.P[-1, 0, 0]); y0, z0 = c.P[-1, 0, 1], c.P[-1, 0, 2]; q = [(y0 - .01, z0, w + .02), (y0 + .10, z0 - .03, w + .06), (lerp(y0, S.SCREEN_Y - .10, .75), z0 - .12, S.XIN), (S.SCREEN_Y - .10, z0 - .19, S.XIN)]; towards(grid(np.array([[(x, y, z) for x in (-m, 0, m)] for y, z, m in q]), slot, col, name='bulkhead'), (0, S.BELT, 0)); a = np.clip((min(S.SCREEN_Z + .06, S.AXF - S.WR - .06) - .04 - c.v0) / (c.v1 - c.v0), 0, .9); i = np.unique(np.linspace(c.nv * a, c.nv - 1, S.pick(5, 8, 24)).astype(int))
    for sg in (1, -1): E = c.P[i, 0 if sg < 0 else -1]; towards(grid(np.array([[(p[0], p[1] - .01, p[2]) for p in E], [(sg * S.XIN * .55 + p[0] * .45, (S.SCREEN_Y - .10) * .45 + p[1] * .55, p[2]) for p in E], [(sg * S.XIN * .8 + p[0] * .2, S.SCREEN_Y - .10, p[2] - .10 * float(ease((p[2] - z0 + .2) / .2))) for p in E]]), slot, col, name='kick panel'), (0, .5, S.EYE[2]))


def mat(c, look, sg, words=None, size=.060, x0=None, x1=None, z=None):
    """A floor mat on a floor skin c, bound and sewn at its edge. words: what is woven in (default: look.name), to be read from the seat."""
    p = pedalz(); a, b = (S.EYE[0] - .205 if x0 is None else x0), (min(S.EYE[0] + .240, S.XIN - .075) if x1 is None else x1); z0, z1 = z or (p - .690, p + .070); r = np.random.default_rng(5); o = rounded([(sg * a, z0), (sg * b, z0), (sg * b, z1 - .105), (sg * (b - .05), z1), (sg * a, z1)], [.03, .03, .05, .05, .03], 6); o = o if sg > 0 else o[::-1]; mx = sg * (a + b) / 2
    pile(c.pane(o, 'soft', look.mat, res=S.pick(.02, .016, .0095), edge=.006, sink=.0030, lift=.0085, wall=.006, fn=(lambda uv: r.random(len(uv)) * .0011) if best() else None, name='floor mat'), .30); c.pipe(o, .0042, 'leather', look.cord, .0062, closed=True, name='mat binding'); c.sew(inset(o, .0062), closed=True, lift=.0094, pitch=.0062, ln=.0046)
    s = look.name if words is None else words
    if S.LEVEL and s: c.lay(text(s, size, .0016, 'soft', look.thread, shear=.18, res=S.pick(1, 1, 4), space=1.05), (mx, z0 + .205), flip=True, lift=.0100)
    for x in (a + .09, b - .09): M = Matrix.Translation((sg * x, S.FLOOR + .0095, z0 + .050)) @ Matrix.Rotation(-PI / 2, 4, 'X'); lathe([(.0135, 0), (.0130, .0025), (.0100, .0034), (.0090, .0022), (0, .0022)], S.pick(8, 14, 30), 'trim', 0x15161a, M, name='mat button'); box((0, 0, .0030), (.0140, .0030, .0026), 'metal', ALU, r=.0008, seg=1, M=M, name='mat button')


def tread(M, w, h, kind='sport', look=None, r=None):
    """The face of a pedal. kind: 'sport' (aluminium with rubber studs), 'bars' (aluminium with rubber bars), 'classic' (ribbed rubber in a bright frame), 'race' (drilled aluminium)."""
    look = look or LOOK; r = min(.012, min(w, h) * .25) if r is None else r; o = rect(w, h, r, n=6); alu = ('metal', STEEL)
    if kind == 'classic':
        plate(o, .010, 'soft', 0x141519, M @ Matrix.Translation((0, 0, -.004)), r=.0030, seg=S.pick(1, 2, 3), name='pedals'); ring(M, o, .0022, *look.bright, z=.0040, name='pedals')
        for i in range(S.pick(0, 4, max(4, int(h / .010)))): n = S.pick(1, 4, max(4, int(h / .010))); box((0, (i - (n - 1) / 2) * h * .88 / n, .0066), (w * .80, h * .88 / n * .50, .0030), 'soft', 0x1c1d22, r=.0010, seg=1, M=M, name='pedals')
        return
    m, n = max(2, round(w / .0190)), max(2, round(h / .0200)); pt = [((i - (m - 1) / 2) * w * .80 / max(1, m - 1) * (1 if m > 1 else 0), (j - (n - 1) / 2) * h * .84 / (n - 1)) for i in range(m) for j in range(n)]
    hs = [np.array(arc(x, y, .0052, n=S.pick(5, 7, 17))[:-1])[::-1] for x, y in pt] if kind == 'race' and S.LEVEL else []; plate(o, .0060, *alu, M, r=.0018, seg=S.pick(1, 2, 3), holes=hs, name='pedals')
    if kind != 'race': plate(rect(w * .99, h * .99, r, n=5), .010, 'trim', 0x101115, M @ Matrix.Translation((0, 0, -.0095)), name='pedals')
    if kind == 'bars':
        n = S.pick(3, 5, max(3, round(h / .0165)))
        for i in range(n): box((0, (i - (n - 1) / 2) * h * .90 / n, .0065), (w * .74, h * .90 / n * .46, .0042), 'soft', 0x0f1013, r=.0016, seg=S.pick(1, 1, 3), M=M, name='pedals')
    if kind == 'sport' and S.LEVEL:
        for x, y in pt[::S.pick(1, 2, 1)]: lathe([(.0064, .0050), (.0062, .0082), (.0052, .0094), (.0026, .0094), (.0022, .0084), (0, .0084)], S.pick(5, 7, 20), 'soft', 0x101115, M @ Matrix.Translation((x, y, 0)), name='pedals')
    if best(): [screw(M @ Matrix.Translation((sx * (w / 2 - .0055), sy * (h / 2 - .0055), .0061)), .0016) for sx in (-1, 1) for sy in (-1, 1)] if kind != 'race' else None


def pedals(kind='sport', look=None, clutch=True, rest=True, plate_=True):
    """Pedals on their arms in front of the driver, a rest for the left foot, a foot plate for the passenger. kind: see tread()."""
    look = look or LOOK; F, z, x = S.FLOOR, pedalz(), S.EYE[0]; P = lambda x, y, z, lean, yaw=0.0: Matrix.Translation((x, y, z)) @ Matrix.Rotation(PI + yaw, 4, 'Y') @ Matrix.Rotation(-lean, 4, 'X'); n = S.pick(5, 7, 12); dark = ('trim', 0x15161a)
    A = P(x - .124, F + .118, z, .50); tread(A, .050, .165 if kind != 'classic' else .135, kind, look); tube(spline([(x - .124, F + .150, z + .020), (x - .126, F + .22, z + .075), (x - .130, F + .36, z + .105)], 5), .0085, *dark, n=n, name='pedals')
    big = not clutch
    for i, dx in enumerate((-.030 if clutch else -.022, .078)[:2 if clutch else 1]):
        tread(P(x + dx, F + .150, z - .030, .42), .088 if big else .062, .066 if big else .060, kind, look); tube(spline([(x + dx, F + .150, z - .020), (x + dx + .002, F + .21, z + .030), (x + dx + .005, F + .38, z + .065)], 5), .0105, *dark, n=n, name='pedals')
    if rest: xr = min(x + .195, S.XIN - .115); tread(P(xr, F + .128, z + .005, .62), .062, .215, 'bars' if kind == 'sport' else kind, look); box((xr, F + .10, z + .060), (.066, .19, .05), *dark, r=.006, seg=1, name='pedals')
    if plate_:
        M = P(-x - .020, F + .125, z + .105, .55); box((0, 0, 0), (.36, .20, .012), 'soft' if kind != 'race' else 'metal', 0x24252b if kind != 'race' else 0x9a9da6, r=.005, seg=2, M=M, name='foot plate')
        for i in range(S.pick(0, 4, 8)): box((0, (i - 3.5 / S.pick(1, 2, 1)) * .022 * S.pick(1, 2, 1), .0070), (.31, .0060, .0040), 'soft', 0x101115, r=.0015, seg=1, M=M, name='foot plate')


def sill(sx, look=None, z0=None, z1=None, words=None, kind='inlay', lit=True, slot=None):
    """The door sill. kind: 'inlay' (accent trim, a bright plate with the car's name), 'classic' (ribbed bright metal), 'bare' (painted sheet, for race cars)."""
    look = look or LOOK; F = S.FLOOR; z0 = S.EYE[2] - .375 if z0 is None else z0; z1 = z0 + .98 if z1 is None else z1; x = S.XIN - .068; zm = (z0 + z1) / 2; words = look.name if words is None else words
    with gather() as g:
        box((x, F + .021, zm), (.090, .042, z1 - z0), *(slot or (look.accent if kind == 'inlay' else ('metal', 0x8b909a) if kind == 'classic' else ('trim', look.plastic))), r=.007, seg=S.pick(1, 2, 4), name='sill'); M = Matrix.Translation((x, F + .0424, zm)) @ Matrix(((0, 1, 0, 0), (0, 0, 1, 0), (1, 0, 0, 0), (0, 0, 0, 1)))
        if kind == 'inlay':
            o = rounded([(-.24, -.017), (.21, -.017), (.25, .017), (-.20, .017)], .012, 6); plate(o, .0022, *look.bright, M, r=.0007, seg=2, name='sill'); plate(inset(o, .0030), .0004, 'gloss', 0x17181d, M @ Matrix.Translation((0, 0, .0022)), name='sill')
            if S.LEVEL and words: text(words, .020, .0006, 'glow' if lit else 'metal', look.glow if lit else 0xe8eaee, M @ (Matrix.Diagonal((-1, 1, 1, 1)) if sx < 0 else Matrix.Identity(4)) @ Matrix.Translation((0, 0, .0027)), shear=.18, res=S.pick(1, 2, 4), space=1.12)
        if kind == 'classic':
            for i in range(S.pick(0, 4, 9)): box((0, -.032 + i * .064 / S.pick(1, 3, 8), .0006), (z1 - z0 - .03, .0030, .0030), *look.bright, r=.0010, seg=1, M=M, name='sill')
        for z in (z0 + .07, zm - .30, z1 - .07): screw(Matrix.Translation((x, F + .0424, z)) @ Matrix.Rotation(-PI / 2, 4, 'X'))
        tube([(S.XIN - .015, F + .046, z) for z in wide(z0 - .02, z1 + .10, S.pick(4, 6, 10))], .0085, 'soft', RUBBER, n=S.pick(5, 8, 14), name='door seal'); tube([(x - .047, F + .012, z) for z in (z0 + .05, zm, z1)], .004, 'soft', look.dark, n=S.pick(4, 5, 8), name='door seal')
    if sx < 0: m = g.mirror(); [Part.all.remove(p) for p in g]; return m
    return g


# ------------------------------------------------------------------------------------------------ belts

def belt(sx, look=None, col=None, x=None, z=None, loop=True, buckle=True, post=None):
    """A three-point belt hanging beside a seat: from its outlet in the pillar (post = (x, y, z)) through a loop on the shoulder down to the floor, with
    tongue and buckle. col: the webbing. x, z: the seat's middle and its crease."""
    look = look or LOOK; col = look.dark if col is None else col; sxx = S.EYE[0] if x is None else x; zc = S.EYE[2] - .143 if z is None else z; F = S.FLOOR; b = F + S.EYE[1] - S.FLOOR - 1.003
    p0 = Vector(post) if post else Vector((S.XIN - .030, b + .835, zc - .166)); R = [tuple(p0), tuple(p0.lerp(Vector((sxx + .296, b + .821, zc - .142)), .80)), (sxx + .258, b + .791, zc - .104), (sxx + .252, b + .750, zc - .076), (sxx + .254, b + .635, zc - .050), (sxx + .257, b + .485, zc - .026), (sxx + .261, F + .285, zc - .009), (sxx + .265, F + .085, zc - .004)]
    with gather() as g:
        q = spline(R, S.pick(2, 4, 8)); n = len(q); up = np.array([lerp(np.array((-.15, .85, .5)), np.array((-.55, .05, .83)), float(ease((i / n - .02) / .30))) for i in range(n)]); ribbon(q, up, .046, 'soft', col)
        for sg in (1, -1): stitch(q[2:] + np.cross(np.gradient(q, axis=0), up)[2:] / np.linalg.norm(np.cross(np.gradient(q, axis=0), up)[2:], axis=1)[:, None] * sg * .0195 + up[2:] / np.linalg.norm(up[2:], axis=1)[:, None] * .0011, up[2:], look.thread, pitch=.0066, ln=.0048) if look.thread2 is None else None
        if loop:
            c = np.array((sxx + .256, b + .787, zc - .101)); w = np.array((.80, .10, -.45)); w /= np.linalg.norm(w); h = np.array((-.45, .35, -.72)); h /= np.linalg.norm(h); t = np.cross(w, h); L = spline([c + w * a + h * e for a, e in ((-.034, .004), (-.020, .0085), (.012, .0085), (.029, .003), (.029, -.005), (.012, -.0095), (-.020, -.0085), (-.034, -.004), (-.046, .0))], S.pick(1, 2, 6))
            sweep(L, rounded([(-.0075, -.0011), (.0075, -.0011), (.0075, .0011), (-.0075, .0011)], .0006, 2 if best() else 1), 'leather', look.hide, up=np.array([p - c + 1e-4 for p in L]), name='belt loop'); lathe([(.0052, 0), (.0048, .0016), (0, .0020)], S.pick(8, 12, 20), 'metal', ALU, frame(c - w * .038 + h * .0045, w, t), name='belt loop')
        k = int(n * .66); P = Vector(q[k]); d = Vector(q[k + 1] - q[k - 1]).normalized(); u = Vector(up[k]); u = (u - d * u.dot(d)).normalized(); T_ = frame(P, d.cross(u), d); T_ = T_ if (T_.to_3x3() @ Vector((0, 0, 1))).dot(u) > 0 else T_ @ Matrix.Rotation(PI, 4, 'Y')
        box((0, 0, 0), (.058, .024, .0110), 'trim', 0x121317, r=.0045, seg=S.pick(1, 2, 4), M=T_, name='belt tongue'); plate(rounded([(-.021, .008), (.021, .008), (.0115, .024), (.0105, .052), (-.0105, .052), (-.0115, .024)], .003, 4), .0024, 'metal', STEEL, T_ @ Matrix.Translation((0, 0, .001)), r=.0005, holes=[rect(.0125, .0110, .0025, y=.040)[::-1]] if S.LEVEL else (), name='belt tongue')
        e = R[-1]; box((e[0] + .006, F + .065, e[2]), (.018, .060, .046), 'trim', look.plastic, r=.006, seg=2, name='belt anchor'); bolt(Matrix.Translation((e[0] - .003, F + .065, e[2])) @ Matrix.Rotation(-PI / 2, 4, 'Y'), .0085)
        if buckle: stalk(Vector((sxx - .234, b + .313, zc + .084)), look)
    if sx < 0: m = g.mirror(); [Part.all.remove(p) for p in g]; return m
    return g


def stalk(p, look=None):
    """The buckle beside a seat, its red button upwards."""
    B = frame(p, (0, 0, -1), (0, 1, .22)); box((0, 0, 0), (.034, .066, .0195), 'trim', 0x14151a, r=.0045, seg=S.pick(1, 2, 4), M=B, name='buckle'); box((0, .0335, 0), (.028, .0080, .0140), 'gloss', 0xe01822, r=.0022, seg=S.pick(1, 2, 3), M=B, name='buckle'); box((0, .0325, -.0070), (.022, .0020, .0022), 'trim', 0x050506, r=.0004, seg=1, M=B, name='buckle'); tube([(B @ Vector(q))[:] for q in ((0, -.030, 0), (0, -.07, .002), (0, -.12, .004))], .008, 'trim', 0x14151a, n=S.pick(5, 8, 12), name='buckle')


def harness(x, look=None, kind='bucket', col=0xb81820, z=None, lift=None, points=6, bar=None):
    """Racing belts lying on a 'bucket' or 'race' seat round x: shoulder belts out of the slots, lap belts, crotch straps, all in one round buckle with a
    turning lever; pads on the shoulders. bar: (y, z) of the tube behind the seat where the shoulder belts are tied (seat's frame)."""
    look = look or LOOK; lift = S.EYE[1] - S.FLOOR - 1.003 if lift is None else lift; z = S.EYE[2] - .143 if z is None else z; b = Slab(BACKS[kind], .040 if kind == 'race' else .060, .055, .30, fat=.030); a = b.u['seam']; f = b.front; bar = bar or (.72, -.40); ys = .815 if kind == 'race' else .775; B = Vector((0, .318, .108))
    with gather() as g:
        M = frame(B, (-1, 0, 0), (0, .55, -.84)); M = M if (M.to_3x3() @ Vector((0, 0, 1))).z > 0 else M @ Matrix.Rotation(PI, 4, 'Y'); nb = np.array((M.to_3x3() @ Vector((0, 0, 1)))[:]); n = S.pick(3, 6, 12); W = .048
        for sg in (1, -1):
            u0 = sg * a * .62; P, N = f.at([(lerp(u0, sg * .030, t), b.at(lerp(ys - .015, .40, t))) for t in wide(0, 1, 7)], .016); q = np.concatenate([[(sg * abs(P[0][0]) * 1.0, ys + .008, P[0][2] - .030)], P, [np.array(B) + (sg * .022, .030, -.018)]]); up = np.concatenate([[(0, .9, .45)], N, [nb]]); L = spline(q, n); U = spline(up, n); ribbon(L, U, W, 'soft', col, t=.0016)
            tube([(sg * abs(P[0][0]), ys + .004, P[0][2] - .035), (sg * abs(P[0][0]) * .8, bar[0] + .02, bar[1])], .003, 'soft', col, n=4, name='belt') if S.LEVEL == 0 else ribbon(spline([(sg * abs(P[0][0]), ys + .006, P[0][2] - .030), (sg * abs(P[0][0]) * .9, ys - .01, lerp(P[0][2], bar[1], .4)), (sg * abs(P[0][0]) * .8, bar[0] + .026, bar[1])], n), (0, 1, 0), W, 'soft', col, t=.0016)
            i0, i1 = int(len(L) * .20), int(len(L) * .52); ribbon(L[i0:i1] + U[i0:i1] * .004, U[i0:i1], W * 1.5, 'soft', look.hide, t=.0080, rows=1, name='belt pad'); k = int(len(L) * .66); adj = frame(L[k], np.cross(L[k + 1] - L[k - 1], U[k]), L[k + 1] - L[k - 1]); adj = adj if (adj.to_3x3() @ Vector((0, 0, 1))).dot(Vector(U[k])) > 0 else adj @ Matrix.Rotation(PI, 4, 'Y'); box((0, 0, .003), (W + .012, .034, .007), 'metal', 0x1b1c21, r=.003, M=adj, name='belt adjuster'); box((0, .006, .008), (W * .8, .008, .005), 'metal', ALU, r=.002, M=adj, name='belt adjuster')
            q = spline([np.array(B) + (sg * .032, -.002, 0), np.array(B) + (sg * .080, .018, -.010), (sg * .150, .352, .060), (sg * .205, .330, .030), (sg * .232, .250, .010)], n); U = spline([nb, nb, (sg * -.2, .85, .55), (sg * .45, .85, .25), (sg * .95, .3, .1)], n); ribbon(q, U, W, 'soft', col, t=.0016)
            if points > 5: q = spline([np.array(B) + (sg * .010, -.026, .014), (sg * .018, .264, .168), (sg * .022, .246, .230), (sg * .016, .238, .292)], n); ribbon(q, (0, 1, .1), .034, 'soft', col, t=.0016)
        r = .031; m = S.pick(12, 24, 60); lathe([(r, -.008), (r, .006), (r * .92, .0105), (r * .70, .012), (r * .66, .0105), (0, .0110)], m, 'metal', 0x25272d, M, name='harness buckle'); lathe([(r * .60, .0108), (r * .58, .0150), (0, .0156)], m, 'gloss', 0xc81822, M, name='harness buckle'); box((0, 0, .0170), (r * 1.9, .010, .0050), 'metal', STEEL, r=.002, M=M @ Matrix.Rotation(.5, 4, 'Z'), name='harness buckle')
    return g.move(Matrix.Translation((x, S.FLOOR + lift, z)))


# ------------------------------------------------------------------------------------------------ roof, visors, lamps, pillars

class Ceiling:
    """The skin of the roof lining: z0 its rear end, y0 how high it is there; half: half its width. c: the Cloth (u = x, v = z), mid(z), edge(z): its heights."""

    def __init__(s, z0=None, y0=None, half=None, flat=.55, drop=None):
        zh, yh = S.HEADER; s.z0 = z0 = S.EYE[2] - .547 if z0 is None else z0; s.z1 = z1 = zh + .072; s.half = S.XIN - .130 if half is None else half; y0 = yh - .037 if y0 is None else y0; top = yh + .025
        zs = sorted({z0, lerp(z0, zh, 1 - flat), zh - .316 if zh - .316 > lerp(z0, zh, 1 - flat) + .08 else lerp(z0, zh, .8), zh - .116, zh, z1}); ys = [y0 if z == z0 else yh - .003 if z == z1 else yh + .009 if z == zh else yh + .019 if z == zh - .116 else top - (.010 if z == zs[1] else 0) for z in zs]
        d = .050 if drop is None else drop; s.mid = pchip(zs, ys); s.edge = lambda z: s.mid(z) - d * (1 - .35 * np.clip((np.asarray(z, float) - zh + .15) / .22, 0, 1)); u, v = wide(-s.half, s.half, 61), wide(z0, z1, 60); X, Z = np.meshgrid(u, v); a, b = s.mid(v)[:, None], s.edge(v)[:, None]; s.c = Cloth(u, v, np.stack([X, a - (a - b) * np.abs(X / s.half) ** 2.6, Z], 2), (0, .5, (z0 + z1) / 2))


def roof(look=None, kind='plain', ceil=None, visors=True, lamp='nineties', handles=True, light=None, **kw):
    """The roof lining with visors, lamp and grab handles. kind: 'plain' (one moulded piece), 'quilt' (two quilted fields), 'ribs' (a classic lining on
    cross wires), 'bare' (accent trim: carbon or painted sheet), 'glass' (a big pane with a frame and a blind). lamp: see overhead(). Gives the Ceiling."""
    look = look or LOOK; q = ceil or Ceiling(**kw); c, h, z0, z1 = q.c, q.half, q.z0, q.z1; n0 = len(Part.all); li = look.lining; E = [(-h + .001, z0 + .001), (h - .001, z0 + .001), (h - .001, z1 - .002), (-h + .001, z1 - .002)]; fz = S.HEADER[0] - .246; shade_ = lambda k: int(np.clip((li >> 16 & 255) * k, 0, 255)) << 16 | int(np.clip((li >> 8 & 255) * k, 0, 255)) << 8 | int(np.clip((li & 255) * k, 0, 255))
    if kind == 'quilt':
        F_ = [rounded([(sg * .085, z0 + .06), (sg * (h - .17), z0 + .08), (sg * (h - .107), lerp(z0, fz, .7)), (sg * (h - .132), fz), (sg * .085, fz)], [.035, .06, .06, .05, .035], 7) for sg in (1, -1)]; F_[1] = F_[1][::-1]; c.pane(E, 'soft', li, res=.030, edge=0, holes=F_, name='roof lining'); t = (.066, .092, .0050, 6)
        for o in F_:
            c.pane(o, 'soft', shade_(1.15), quilt=t, edge=.008, sink=.0026, puff=.002, name='roof quilt'); c.pipe(o, .0014, 'soft', look.dark, -.0012, closed=True, name='seam')
            if best(): c.sewquilt(o, t, .005, col=look.thread2, edge=.008, sink=.0026, puff=.002, pitch=.0062, ln=.0046); c.sew(inset(o, -.0065), closed=True)
    elif kind == 'glass':
        o = rounded([(-h + .10, z0 + .10), (h - .10, z0 + .10), (h - .10, fz), (-h + .10, fz)], .05, 7); c.pane(E, 'soft', li, res=.030, edge=0, holes=[o], name='roof lining'); c.pane(o, 'gloss', 0x101821, res=.05, edge=0, lift=-.012, name='roof glass'); c.rib(o, rounded([(-.012, -.014), (.012, -.014), (.008, .005), (-.008, .005)], .004, S.pick(1, 2, 4)), 'soft', shade_(.7), closed=True, step=.012, name='roof glass'); c.pane(rect(.30, .030, .012, 0, fz - .028, n=5), 'soft', shade_(.9), edge=.005, res=.03, lift=.004, wall=.01, name='roof blind')
    else:
        c.pane(E, *(('soft', li) if kind != 'bare' else look.accent), res=.030, edge=0, name='roof lining')
        if kind == 'ribs':
            for z in np.arange(z0 + .10, fz + .02, .155): c.rib([(x, z) for x in wide(-h + .01, h - .01, 13)], [(-.0050, -.002), (-.0030, .0020), (0, .0032), (.0030, .0020), (.0050, -.002)], 'soft', li, step=.05, name='roof lining'); [c.sew([(-h + .02, z + d), (h - .02, z + d)], col=look.thread2) for d in (-.0062, .0062)]
        elif kind == 'plain':
            o = rounded([(-h + .085, z0 + .07), (h - .085, z0 + .07), (h - .075, fz - .02), (.20, fz + .005), (-.20, fz + .005), (-h + .075, fz - .02)], .05, 6); c.pipe(o, .0032, 'soft', shade_(.80), -.0016, closed=True, name='roof line')
    for sg in ((1, -1) if visors else ()): visor(c, sg, look)
    e = S.HEADER[1]; H = lambda x: float(c.at([(np.clip(x, -h, h), z1)])[0][0][1]); sweep([(x, H(x) - .008 - .026 * ease((abs(x) - h + .09) / .10), z1 - .012 * ease((abs(x) - h + .09) / .10)) for x in wide(-h - .012, h + .012, S.pick(9, 15, 41))], rounded([(-.024, -.016), (.022, -.016), (.022, .020), (-.024, .020)], .010, S.pick(1, 2, 4)), 'soft', shade_(.72), up=(0, 1, 0), name='header')
    if lamp: overhead(c, look, lamp, z=S.HEADER[0] - .138)
    if handles:
        for sg in (1, -1): grabhandle(q, sg, look, S.EYE[2] + .02) if sg < 0 or handles == 'both' else None
    [setattr(p, 'ao', .45) for p in Part.all[n0:]]; return q


def visor(c, sg, look=None, x=(.115, .505), z=None, mirror=True):
    """A sun visor lying against the lining, with a mirror under a flap and the yellow warning."""
    look = look or LOOK; z0, z1 = z or (S.HEADER[0] - .181, S.HEADER[0] - .012); a, b = x[0], min(x[1], c.u1 - .085); w = b - a; o = rounded([(sg * a, z0), (sg * b, z0), (sg * (b + .015), z1 - .014), (sg * (a + .03), z1)], [.018, .024, .024, .018], 6); o = o if sg > 0 else o[::-1]
    c.pane(o, 'soft', look.lining - 0x0c0c0c if look.lining & 255 > 0x20 else look.lining, res=.018, edge=.006, sink=.0035, lift=.0150, wall=.010, name='sun visor'); c.sew(inset(o, .0085), closed=True, col=look.thread2, lift=.0152)
    if mirror:
        m = rounded([(sg * lerp(a, b, .28), z0 + .036), (sg * lerp(a, b, .74), z0 + .036), (sg * lerp(a, b, .74), z1 - .046), (sg * lerp(a, b, .28), z1 - .046)], .008, 5); m = m if sg > 0 else m[::-1]; c.pane(m, 'trim', look.plastic, res=.03, edge=.002, sink=.0012, lift=.0172, wall=.002, name='sun visor'); c.pipe([(sg * lerp(a, b, .44), z0 + .045), (sg * lerp(a, b, .58), z0 + .045)], .0016, *look.bright, .0176, name='sun visor')
        if best(): v = (sg * lerp(a, b, .88), lerp(z0, z1, .4)); c.lay(key(Matrix.Identity(4), rect(.040, .024, .002), .0004, 'soft', 0xd8b63c, 0, name='warning label'), v, turn=PI, lift=.0152); [c.lay(key(Matrix.Identity(4), rect(.026 - i % 2 * .008, .0014, .0002, y=.006 - i * .0036, x=.002), .0002, 'soft', 0x1a1a1a, 0, name='warning label'), v, turn=PI, lift=.0156) for i in range(4)]
    P = c.at([(sg * (a + .02), z1), (sg * (a + .057), z1 + .002)], .008)[0]; tube([P[0] + (0, .008, .006), P[0], P[1]], .0042, 'trim', look.dark, n=S.pick(5, 8, 12), name='sun visor'); lathe([(.011, 0), (.010, .005), (.006, .007), (0, .007)], S.pick(8, 14, 26), 'trim', look.dark, Matrix.Translation(P[0] + (0, .008, .006)) @ Matrix.Rotation(PI / 2, 4, 'X'), name='sun visor')


def overhead(c, look=None, kind='nineties', z=0.0):
    """The lamp over the mirror. kind: 'nineties' (a moulded housing, two map lamps, a rocker each, a slot for glasses), 'modern' (accent panel, lamps
    under ribbed glass, touch keys, SOS), 'classic' (a round glass in a bright ring), 'race' (a small switch box)."""
    look = look or LOOK; y = float(c.at([(0, z)])[0][0][1]); M = frame((0, y - .002, z), (-1, 0, 0), (0, .04, -1)); n = S.pick(1, 2, 5); br = look.bright; T = lambda x, v, h=.0: M @ Matrix.Translation((x, v, h))
    if kind == 'classic':
        lathe([(.052, -.004), (.052, .004), (.046, .010), (.040, .008), (.038, .004)], S.pick(14, 26, 64), *br, M, name='overhead'); lathe([(.0385, .005), (.034, .013), (.018, .018), (0, .019)], S.pick(14, 24, 56), 'glow', 0x8d8371, M, name='reading lamp')
        for i in range(S.pick(0, 0, 10)): lathe([(.036 - i * .0034, .0108 + .0088 * (1 - ((9 - i) / 9.5) ** 0) + .008 * (1 - ((.036 - i * .0034) / .038) ** 2)), (.0350 - i * .0034, .0122 + .008 * (1 - ((.036 - i * .0034) / .038) ** 2)), (.0340 - i * .0034, .0108 + .008 * (1 - ((.034 - i * .0034) / .038) ** 2))], 48, 'glow', 0x6a6154, M, name='reading lamp')
        return
    if kind == 'race':
        plate(rect(.110, .060, .008, n=5), .022, 'metal', 0x2a2c32, M, r=.003, seg=n, name='overhead')
        for i in range(3): Q = T((i - 1) * .032, 0, .022); lathe([(.0064, 0), (.0062, .003), (.0042, .006)], S.pick(6, 12, 22), *br, Q, name='toggles'); tube([(Q @ Vector(p))[:] for p in ((0, 0, .005), (0, .006, .020))], .0026, *br, n=S.pick(5, 8, 12), name='toggles')
        return
    modern = kind == 'modern'; w = 1.0 if modern else .86; o = rounded([(-.070 * w, -.098 * w), (.070 * w, -.098 * w), (.084 * w, .060), (.060, .098 * w), (-.060, .098 * w), (-.084 * w, .060)], [.018, .018, .03, .02, .02, .03], 6); plate(o, .0145, 'trim', look.plastic, M, r=.0060, seg=n, name='overhead')
    if modern: key(T(0, -.004, .0143), rounded([(-.040, -.082), (.040, -.082), (.046, .070), (-.046, .070)], .010, 5), .0012, *look.accent, .0004, name='overhead')
    for sg in (-1, 1):
        L = rounded([(sg * .0455, -.076), (sg * .0620, -.074), (sg * .0665, -.022), (sg * .0480, -.022)], .005, 4) if modern else rect(.050, .030, .006, sg * .030, -.050, n=5); L = L if sg > 0 or not modern else L[::-1]; key(T(0, 0, .0145), L, .0008, 'glow', 0x8d8371, 0, name='reading lamp'); ring(T(0, 0, .0145), L, .0012, *(br if modern else ('trim', 0x15161a)), name='reading lamp'); lo, hi = L.min(0), L.max(0)
        for i in range(S.pick(0, 0, 10)): box(((lo[0] + hi[0]) / 2, lerp(lo[1], hi[1], (i + .5) / 10), .0013), ((hi[0] - lo[0]) * .84, .0010, .0010), 'glow', 0x5a5348, r=.0003, seg=1, M=T(0, 0, .0145), name='reading lamp')
        K = T(sg * (.0235 if modern else .030), .010 if modern else -.016, .0155 if modern else .0143); key(K, rect(.030, .024 if modern else .016, .003), .0034, 'trim', 0x1d1e23, .0009, name='overhead'); sign(K @ Matrix.Translation((0, 0, .0035)), 'lamp', 1.2 if modern else .8)
    if modern: sos = T(0, .0440, .0155); key(sos, rect(.048, .022, .004), .0030, 'gloss', 0x24262c, .0008, name='overhead'); word('SOS', .0092, sos @ Matrix.Translation((0, 0, .0030)), 'glow', 0xff3a34); D = T(0, -.052, .0155); key(D, rect(.066, .030, .003), .0012, 'gloss', PIANO, .0004, name='overhead'); word('AIRBAG  ON', .0050, D @ Matrix.Translation((0, 0, .0012)), 'glow', AMBER)
    else: key(T(0, .036, .0140), rect(.100, .046, .012, n=6), .0060, 'trim', look.plastic, .0030, name='overhead'); key(T(0, .052, .0196), rect(.030, .0045, .002, n=4), .0010, 'trim', 0x0c0d10, .0003, name='overhead'); key(T(0, -.078, .0143), rect(.022, .010, .003, n=4), .0030, 'trim', 0x1d1e23, .0008, name='overhead')


def grabhandle(q, sg, look=None, z=0.0, L=.150):
    """A handle over the door."""
    look = look or LOOK; x = sg * (q.half - .030); P = lambda dz, dy, dx=0: (x - sg * dx, float(q.edge(z + dz)) + dy, z + dz); s = [P(-L / 2 - .012, .012), P(-L / 2 + .002, -.012, .010), P(-L / 2 + .026, -.028, .016), P(0, -.032, .018), P(L / 2 - .026, -.028, .016), P(L / 2 - .002, -.012, .010), P(L / 2 + .012, .012)]; sweep(spline(s, S.pick(1, 3, 7)), rounded([(-.0110, -.0060), (.0110, -.0060), (.0110, .0060), (-.0110, .0060)], .005, S.pick(1, 2, 4)), 'soft', look.lining, up=(-sg, -.4, 0), smooth=60, name='grab handle')
    for e in (-1, 1): box(P(e * (L / 2 + .004), .000, .006), (.022, .016, .034), 'trim', look.plastic, r=.005, name='grab handle')


def pillar(q, sg, look=None, foot=None, tag='AIRBAG', slot='soft', r=1.0, zs=None, bright=False):
    """The rail over the side window that runs on down the windscreen, one long roll. q: the Ceiling. foot: (x, y, z) at the foot of the glass."""
    look = look or LOOK; h, zh, yh = q.half, *S.HEADER; F_ = foot or (S.XIN + .002, S.SCREEN_Y + .010, S.SCREEN_Z - .060); y = lambda z: float(q.edge(z)) - .004; A = Vector((h + .004, y(zh + .02) - .002, zh + .044)); B = Vector(F_); d = B - A; at_ = lambda t: tuple(A + d * t); zr = q.z0 if zs is None else zs
    P = [(h - .012 * (zh - z > .6), y(z), z) for z in wide(zr, zh - .09, 5)] + [tuple(A), *[tuple(A + Vector((d.x * t ** 1.25, d.y * t, d.z * t)) + Vector((.004, .012, 0)) * math.sin(t * PI)) for t in (.18, .42, .70)], tuple(B), tuple(B + d.normalized() * .06)]; c = spline([(sg * x, y_, z) for x, y_, z in P], S.pick(1, 3, 6)); n = len(c); k = lambda t: float(ease((t - .45) / .35)); up = np.array([(-sg * .75, -.35 - .1 * k(i / n), -.45 * k(i / n)) for i in range(n)])
    sweep(c, rounded([(-.024 * r, -.020 * r), (.024 * r, -.020 * r), (.020 * r, .019 * r), (-.020 * r, .019 * r)], .013 * r, S.pick(2, 2, 6)), slot, int(look.lining) if slot == 'soft' else look.hide, up=up, scale=lambda t: (1 + .30 * k(t), 1 + .18 * k(t)), smooth=70, name='pillar').ao = .7
    tube(c + (sg * .022, -.012, .004), .0075, 'soft', RUBBER, n=S.pick(4, 6, 10), name='window seal'); u = up / np.linalg.norm(up, axis=1)[:, None]
    if bright: tube(c + u * .019 * r, .0018, *look.bright, n=S.pick(3, 5, 8), name='pillar')
    if best() and tag:
        i = int(n * .74); p = Vector(c[i]); t = Vector(c[i + 1] - c[i - 1]).normalized(); v = Vector(up[i]); v = (v - t * v.dot(t)).normalized(); M = frame(p + v * .0215 * r, t if sg < 0 else -t, t.cross(v)); M = M if (M.to_3x3() @ Vector((0, 0, 1))).dot(v) > 0 else M @ Matrix.Rotation(PI, 4, 'X'); key(M, rect(.026, .0085, .002), .0008, 'trim', 0x1c1d22, .0002, name='pillar'); word(tag, .0050, M @ Matrix.Translation((0, 0, .0008)), 'trim', 0x8d9099)


# ------------------------------------------------------------------------------------------------ behind the doors, rear end

def framed(c, o, look=None, r=.0075, deep=.030, bright=False, name='window seal'):
    """The edge of a window opening in a Cloth: rubber lip and a short wall outwards. Cut the same outline out of the panel round it."""
    look = look or LOOK; o = np.asarray(o, float); c.pipe(o, r, 'soft', RUBBER, .0010, closed=True, step=.014, n=9, name=name); A, B = c.at(o, .0)[0], c.at(o, -deep)[0]; towards(grid(np.stack([np.r_[A, A[:1]], np.r_[B, B[:1]]]), 'trim', 0x101115, name=name), (A.mean(0) + B.mean(0)) / 2)
    if bright: c.pipe(inset(o, -r * .9), .0014, *look.bright, .0030, closed=True, step=.014, name=name)


class Side:
    """The fixed side of the cabin behind the front door (left, x > 0), from the floor to the roof: u = z, v = height; over the belt line v is stretched so
    that v = 1.30 is the edge of the roof. z0 rear, z1 front, q: the Ceiling, tuck: how far it comes in towards the rear (over a wheel arch), from .. to; fall: (y, z) of the
    rear window's foot: behind the end of the roof the side follows the glass down to it."""

    def __init__(s, q, z0, z1, tuck=(.0, -.75, -1.0), lean=None, belly=.012, fall=None):
        F, B = S.FLOOR, S.BELT; u, v = wide(z0, z1, 60), wide(F - .007, 1.30, 90); Z, V = np.meshgrid(u, v); k = np.clip((V - B) / (1.30 - B), 0, 1); e = q.edge(np.clip(Z, q.z0, q.z1)) + .010; r = np.clip((q.z0 - Z) / (q.z0 - fall[1]), 0, 1) if fall else 0; e = e + (max(B + .004, fall[0]) - e) * r if fall else e; s.top = pchip(u, e[0]); Y = np.where(V > B, B + (e - B) * k, V); t = tuck[0] * ease((tuck[1] - Z) / (tuck[1] - tuck[2]))
        lean = S.XIN - .012 - q.half + .004 if lean is None else lean; X = S.XIN - .012 - (lean * k ** 1.15 - belly * np.sin(k * PI)) - t * (1 - k * .6); s.z0, s.z1 = z0, z1; s.c = Cloth(u, v, np.stack([X, Y, Z], 2), (0, B + .1, (z0 + z1) / 2)); s.v = lambda y, z: float(B + (y - B) * (1.30 - B) / (float(s.top(z)) - B)) if y > B else y


def quarter(sx, side, look=None, window=None, card=True, armrest=None, speaker_=None, hook=True, belt_=None, seal=True):
    """What lines the side behind the front door. side: a Side. window: [(z, y)] corners of a quarter window (an opening), with radii=.. in .window_r.
    armrest: height of a padded ledge beside the rear seat; speaker_: (z, y, radius); belt_: (z, y) of the belt's outlet."""
    look = look or LOOK; c, z0, z1, B, F = side.c, side.z0 + .001, side.z1 - .0015, S.BELT, S.FLOOR; b = B - .075
    with gather() as g:
        hs = []
        if window: o = rounded([(z, side.v(y, z)) for z, y in window], .045, S.pick(3, 5, 9)); hs = [o]
        lo = [(z0, F - .005), (z1, F - .005), (z1, b - .001), (z0, b - .001)]; c.pane(lo, 'leather' if card else 'soft', look.hide if card else look.carpet, res=.024, edge=.005, sink=.002, holes=[arc(*speaker_, n=S.pick(12, 24, 60) + 1)[:-1]] if speaker_ else (), name='quarter')
        c.pane([(z0, b + .001), (z1, b + .001), (z1, 1.2995), (z0, 1.2995)], 'soft', look.lining, res=.024, edge=.005, sink=.002, holes=hs, name='quarter'); s_ = [(z0, b), (z1, b)]; c.pipe(s_, .0013, 'soft', look.dark, -.0010, name='seam'); c.twin(s_, .0052)
        if window: framed(c, o, look)
        if armrest:
            a = [(z0 + .02, armrest - .13), (z1 - .04, armrest - .13), (z1 - .055, armrest), (z0 + .02, armrest)]; a = rounded(a, .018, 5); (fill(c, a, look, name='quarter insert', sewn=False, lift=.0030) if look.pattern[0] != 'roll' else c.pane(a, look.insert_slot, look.insert, edge=.006, lift=.003, name='quarter insert')); c.pipe(a, .0012, 'soft', look.dark, .0010, closed=True, name='seam')
            q = [(z0 + .012, armrest + .020), (z1 - .030, armrest + .020)]; c.rib(q, rounded([(-.022, -.004), (.022, -.004), (.018, .036), (-.016, .036)], .012, S.pick(1, 2, 4)), 'leather', look.hide2, step=.03, name='quarter ledge'); c.sew([(z0 + .02, armrest + .010), (z1 - .036, armrest + .010)], lift=.0366)
        if speaker_: z, y, r = speaker_; P, N = c.at([(z, y)]); speaker(frameto(P[0], (0, 0, 1), (0, 1, 0), N[0])[0], r - .006, look, 'mould')
        if belt_:
            z, y = belt_; v = side.v(y, z); o = rect(.056, .020, .007, z, v, n=5); c.pane(o, 'trim', 0x050608, edge=0, res=.02, lift=.0010, name='belt outlet'); c.pipe(o, .0046, 'trim', look.plastic, .0010, closed=True, step=.005, name='belt outlet')
        if hook:
            z = z1 - .040; P, N = c.at([(z, side.v(B + .235, z))]); H = frameto(P[0], (0, 0, 1), (0, 1, 0), N[0])[0]; tube([(H @ Vector(p))[:] for p in spline([(0, .006, -.001), (0, .004, .010), (0, -.012, .014), (0, -.020, .020), (0, -.013, .027)], S.pick(2, 3, 6))], .0040, 'trim', look.plastic, n=S.pick(5, 7, 12), name='coat hook')
        if seal: tube([c.at([(z1 + .0005, y)], .004)[0][0] + (.004, 0, .003) for y in wide(F, 1.297, S.pick(6, 10, 22))], .0085, 'soft', RUBBER, n=S.pick(5, 7, 12), name='door seal')
    if sx < 0: m = g.mirror(); [Part.all.remove(p) for p in g]; return m
    return g


def bpost(sx, q, look=None, z=None, w=.050, anchor=None, slot='soft', col=None):
    """The middle pillar of a four-door car, between front and rear door, from the sill to the roof q: hard trim below, lining above, rubber seals on both
    edges, a slide for the belt. z: its middle (default: where door() leaves the gap); w: half width (it reaches behind both doors); anchor: (z, y) of the belt."""
    look = look or LOOK; z = S.EYE[2] - .286 if z is None else z; B, F = S.BELT, S.FLOOR; sd = Side(q, z - w, z + w, belly=0); c = sd.c; b = B + .030; col = look.lining if col is None else col
    with gather() as g:
        c.pane([(z - w, F - .005), (z + w, F - .005), (z + w, b - .001), (z - w, b - .001)], 'trim', look.plastic, res=.020, edge=.006, sink=.003, name='middle pillar'); c.pipe([(z - w, b), (z + w, b)], .0014, 'soft', look.dark, -.0010, name='seam')
        n = S.pick(4, 8, 24); k = w * .80; o = [(z - k, b + .001), (z + k, b + .001), *[(z + lerp(k, w * .62, t), lerp(b, 1.2995, t)) for t in wide(.2, 1, n)], *[(z - lerp(k, w * .62, t), lerp(b, 1.2995, t)) for t in wide(1, .2, n)]]; c.pane(o, slot, col, res=.016, edge=.008, sink=.006, lift=.004, wall=.020, name='middle pillar')
        for sg in (1, -1): c.pipe([(z + sg * k * .99, b + .004), *[(z + sg * lerp(k, w * .62, t), lerp(b, 1.297, t)) for t in wide(.1, 1, n)]], .0055, 'soft', RUBBER, -.003, name='window seal')
        az, ay = anchor or (z - .012, F + S.EYE[1] - S.FLOOR - 1.003 + .840); v = sd.v(ay, az); r = rect(.026, .150, .008, z, sd.v(ay - .010, z), n=5); c.pane(r, 'trim', look.plastic, res=.02, edge=.002, lift=.0062, wall=.004, name='belt slide'); r = rect(.034, .038, .010, z, v, n=5); c.pane(r, 'trim', look.dark, res=.012, edge=.004, sink=.003, puff=.004, lift=.013, wall=.010, name='belt slide')
    if sx < 0: m = g.mirror(); [Part.all.remove(p) for p in g]; return m
    return g


def backlight(q, foot, look=None, w0=.50, w1=.44, half0=None, wires=True, glass=False, wiper=False, r=.05):
    """The rear window seen from inside: a frame between the end of the roof q and the shelf. foot: (y, z) of its lower edge; w0, w1: half width of the
    opening below and above; half0: half width of the frame at the foot. glass: False leaves an opening one looks through."""
    look = look or LOOK; y0, z0 = foot; y1, z1 = float(q.mid(q.z0)) + .004, q.z0 + .004; H0 = S.XIN - .06 if half0 is None else half0; H1 = q.half + .034; L = math.hypot(y1 - y0, z1 - z0); u, v = wide(-1, 1, 41), wide(0, L, 30); P = np.array([[(a * lerp(H0, H1, b / L), lerp(y0, y1, b / L) - (float(q.mid(q.z0)) - float(q.edge(q.z0))) * abs(a) ** 2.6 * (b / L), lerp(z0, z1, b / L)) for a in u] for b in v]); m = (H0 + H1) / 2; c = Cloth(u * m, v, P, (0, (y0 + y1) / 2 - .2, z1 + .9)); k = lambda x, b: x * m / lerp(H0, H1, b / L)
    a, b = .045, L - .050; o = rounded([(-k(w0, a), a), (k(w0, a), a), (k(w1, b), b), (-k(w1, b), b)], r, S.pick(3, 5, 9)); c.pane([(-m + .001, .001), (m - .001, .001), (m - .001, L - .001), (-m + .001, L - .001)], 'soft', look.lining, res=.030, edge=.004, holes=[o], name='rear pillar'); framed(c, o, look, .0085, .034)
    if glass: c.pane(inset(o, .002), 'gloss', 0x0a0d13, res=.05, edge=0, lift=-.030, name='rear glass')
    if wires and best():
        for i in range(13): b_ = lerp(a, b, (i + 1) / 14); w = k(lerp(w0, w1, (b_ - a) / (b - a)), b_) - .030; c.pipe([(-w, b_), (w, b_)], .0004, 'metal', 0x6a4a34, -.030, n=3, step=.08, name='heater wires')
    return c


def shelf(z0, z1, y, half, look=None, half0=None, speakers=True, lamp=True, kind='felt', drop=.05):
    """The parcel shelf behind the rear seat, from z1 (seat) back to z0 (glass). kind: 'felt' or 'quilt'. speakers: two round ones; lamp: the high brake lamp."""
    look = look or LOOK; h0 = half if half0 is None else half0; u, v = wide(-1, 1, 41), wide(z0, z1, 24); c = Cloth(u * half, v, np.array([[(a * lerp(h0, half, (z - z0) / (z1 - z0)), y - drop * ease((z - z1 + .030) / .030) + .030 * ease((z0 + .035 - z) / .035), z) for a in u] for z in v]), (0, y + 1, z0)); r = min(.072, (z1 - z0) * .30); zc = lerp(z0, z1, .46); xs = half * .66; hs = [arc(sg * xs, zc, r, n=S.pick(12, 24, 60) + 1)[:-1] for sg in (1, -1)] if speakers else []
    o = [(-half + .001, z0 + .001), (half - .001, z0 + .001), (half - .001, z1 - .001), (-half + .001, z1 - .001)]
    fill(c, o, look, ('diamond', .056, .056, .0045), 'leather', look.hide, name='shelf', holes=hs) if kind == 'quilt' else pile(c.pane(o, 'soft', look.carpet, res=.022, edge=.004, holes=hs, name='shelf'), .16)
    for sg in ((1, -1) if speakers else ()): speaker(over(sg * xs * lerp(h0, half, .46) / half, y + .0005, zc), r - .006, look, 'mould')
    c.sew([(-half + .02, z1 - .040), (half - .02, z1 - .040)], lift=.0006)
    if lamp: box((0, y + .022, z0 + .050), (.200, .034, .050), 'trim', look.plastic, r=.010, seg=S.pick(1, 2, 4), name='brake lamp'); box((0, y + .022, z0 + .0245), (.170, .020, .003), 'glow', 0x7a1015, r=.001, seg=1, name='brake lamp')
    return c


def wall(look=None, z=None, half=None, top=None, window=True, shelf_=True, quilt=False):
    """The wall behind the seats of a two-seater: padded above, carpet below, a small window (dark glass in a bright frame) and a shelf."""
    look = look or LOOK; z0 = S.REAR if z is None else z; h = S.XIN - .05 if half is None else half; B = S.BELT; top = S.HEADER[1] - .030 if top is None else top; F = S.FLOOR; m = B - .015; u, v = wide(-h, h, 60), wide(F - .006, top, 70); X, Y = np.meshgrid(u, v); c = Cloth(u, v, np.stack([X, Y, z0 + .010 + .030 * np.abs(X / h) ** 4 + .012 * ease((Y - m - .28) / .2)], 2), (0, m, S.EYE[2])); t = top - .16; k = (t - m - .09)
    g_ = rounded([(-.375, m + .055), (.375, m + .055), (.318, t), (-.318, t)], [.035, .035, .05, .05], 8); o = [(-h + .002, m + .003), (h - .002, m + .003), (h - .002, top - .002), (-h + .002, top - .002)]; hs = [inset(g_, -.012)] if window else []
    fill(c, o, look, ('diamond', .075, .075, .006), 'soft', look.lining, name='rear wall', holes=hs) if quilt else c.pane(o, 'soft', look.lining, res=.030, edge=.004, holes=hs, name='rear wall'); c.band(-h, h, F - .006, m - .058, 12, 6, 'soft', look.carpet, name='rear wall'); c.pane([(-h + .002, m - .058), (h - .002, m - .058), (h - .002, m + .001), (-h + .002, m + .001)], 'leather', look.hide, res=.03, edge=.005, sink=.002, name='rear wall'); c.twin([(-h + .01, m + .002), (h - .01, m + .002)], .0052)
    if window:
        c.pane(g_, 'gloss', 0x0a0d13, res=.05, edge=0, lift=-.004, name='rear glass'); c.rib(g_, rounded([(-.011, -.006), (.011, -.006), (.009, .006), (-.009, .006)], .004, S.pick(1, 2, 4)), 'soft', 0x101114, closed=True, step=.012, name='rear glass'); c.pipe(inset(g_, .0095), .0012, *look.bright, .0045, closed=True, step=.008, name='rear glass')
        for y in (np.arange(m + .08, t - .015, .016) if best() else ()): w = .375 - .057 * (y - m - .055) / max(.01, t - m - .055) - .022; c.pipe([(-w, y), (w, y)], .0005, 'metal', 0x6a4a34, -.0036, n=3, step=.08, name='heater wires')
    if shelf_: shelf(z0 + .012, z0 + .160, m - .052, h - .06, look, speakers=False, lamp=False, kind='quilt', drop=.045); box((0, m - .090, z0 + .066), (2 * h - .13, .045, .128), 'soft', look.dark, r=.004, seg=1, name='shelf')
    return c


def loadbay(q, z0, z1, y, look=None, half=.52, cover=True, net=True, rails=True, sill_=True):
    """The load space of an estate, hatch or SUV: carpet with bright rails and lashing eyes, trimmed sides, a roller blind level with the windows, a net on one
    side, a bright plate on the loading sill. z0: the tailgate, z1: the back of the rear seat, y: height of its floor."""
    look = look or LOOK; B = S.BELT; u, v = wide(-half - .02, half + .02, 21), wide(z0, z1, 21); X, Z = np.meshgrid(u, v); c = Cloth(u, v, np.stack([X, np.full_like(X, y), Z], 2), (0, y + 1, z1)); pile(c.band(u[0], u[-1], z0, z1, S.pick(4, 9, 40), S.pick(4, 9, 36), 'soft', look.carpet, name='load floor'))
    if rails:
        for sg in (1, -1):
            for k in (.30, .80): c.rib([(sg * half * k, z0 + .05), (sg * half * k, z1 - .05)], [(-.011, 0), (-.010, .0035), (-.004, .0035), (-.003, .0010), (.003, .0010), (.004, .0035), (.010, .0035), (.011, 0)], *look.bright, step=.08, name='load rails')
            for z in (z0 + .09, z1 - .09): M = over(sg * half * .92, y, z); lathe([(.016, 0), (.016, .003), (.012, .004), (0, .003)], S.pick(8, 14, 30), 'trim', look.plastic, M, name='lashing eyes'); tube([(M @ Vector(p))[:] for p in spline([(-.011, 0, .003), (-.010, .010, .010), (0, .018, .012), (.010, .010, .010), (.011, 0, .003)], S.pick(1, 2, 5))], .0022, 'metal', STEEL, n=S.pick(4, 6, 10), name='lashing eyes')
    for sg in (1, -1):
        zs, ys = wide(z0, z1, 40), wide(y - .004, B - .010, 24); G = np.array([[(half + .015 + .075 * ease((b - y - .02) / .16) * 1.0 - .030 * math.exp(-((z - S.AXR) / .20) ** 2) * (1 - ease((b - y - .30) / .10)), b, z) for z in zs] for b in ys]); w = Cloth(zs, ys, G, (0, B, (z0 + z1) / 2)); w.P[:, :, 0] *= sg; w.N[:, :, 0] *= sg; w.sign *= sg
        m = B - .150; w.pane([(z0 + .001, y), (z1 - .001, y), (z1 - .001, m - .001), (z0 + .001, m - .001)], 'soft', look.carpet, res=.026, edge=.004, name='load side'); w.pane([(z0 + .001, m + .001), (z1 - .001, m + .001), (z1 - .001, B - .011), (z0 + .001, B - .011)], 'trim', look.plastic, res=.026, edge=.005, sink=.002, name='load side'); w.pipe([(z0, m), (z1, m)], .0016, 'soft', look.dark, -.0008, name='seam')
        if net and sg < 0 and S.LEVEL:
            a, b, lo, hi = z0 + .10, lerp(z0, z1, .62), y + .03, y + .20; w.pipe([(a, hi), (b, hi)], .0034, 'soft', look.dark, .012, name='load net'); w.pipe([(a, hi), (a, lo), (b, lo), (b, hi)], .0024, 'soft', look.dark, .004, name='load net'); n = S.pick(1, 7, 15)
            for i in range(-n // 2, n + 1):
                for k in (1, -1): L_ = np.array([(a + (b - a) * (i / n + k * t * .5 + (.5 if k < 0 else 0)), lerp(lo, hi, t)) for t in wide(0, 1, 9)]); L_ = L_[(L_[:, 0] >= a) & (L_[:, 0] <= b)]; w.pipe(L_, .0009, 'soft', look.dark, .008, n=4, name='load net') if len(L_) > 2 else None
    if cover: h = half + .070; box((0, B - .035, z1 - .045), (2 * h, .062, .070), 'trim', look.plastic, r=.022, seg=S.pick(1, 3, 6), name='load cover'); C = Cloth(wide(-h, h, 5), wide(0, 1, 9), np.array([[(x, B - .030 - .010 * math.sin(t * PI), lerp(z0 + .06, z1 - .07, t)) for x in wide(-h, h, 5)] for t in wide(0, 1, 9)]), (0, B + 1, z1)); C.band(-h, h, 0, 1, 3, S.pick(3, 5, 9), 'soft', look.dark, name='load cover'); box((0, B - .030, z0 + .060), (2 * h + .01, .014, .030), 'trim', look.plastic, r=.005, name='load cover'); box((0, B - .026, z0 + .040), (.12, .010, .024), *look.bright, r=.004, name='load cover')
    if sill_: box((0, y + .006, z0 + .022), (2 * half, .014, .052), *look.bright, r=.004, seg=S.pick(1, 2, 3), name='load sill'); [box((0, y + .0135, z0 + .010 + i * .008), (2 * half - .06, .0016, .0030), 'soft', RUBBER, r=.0006, seg=1, name='load sill') for i in range(S.pick(0, 2, 4))]
    return c


# ------------------------------------------------------------------------------------------------ for the track

def cage(q, look=None, col=0xd8dbe0, slot='gloss', r=.020, z=None, doors='x', stays=None, pads=True, front=True):
    """A welded roll cage that hugs the roof q: main hoop behind the seats, legs along the windscreen, roof bars, door bars ('x', 'bars' or None), stays to
    the rear (stays: (y, z) of their feet), gussets, foot plates with bolts, padding where heads are."""
    look = look or LOOK; F = S.FLOOR; z = S.EYE[2] - .40 if z is None else z; h = q.half - .040; top = lambda z_: float(q.edge(z_)) - .034; n = S.pick(6, 9, 26); m = S.pick(1, 3, 7); x0 = S.XIN - .060; T_ = lambda L, k=1.0: tube(spline(L, m) if len(L) > 2 else L, r * k, slot, col, n=n, name='roll cage')
    c = lambda p, d, k=1.0: lathe([(r * 1.02, -.004), (r * 1.16, -.002), (r * 1.16, .002), (r * 1.02, .004)], n, slot, col, frame(p, Vector(d).orthogonal(), Vector(d).cross(Vector(d).orthogonal())), name='roll cage') if S.LEVEL else None
    yt = top(z); hoop = [(x0, F + .01, z + .01), (x0, S.BELT - .05, z), (lerp(x0, h, .75), lerp(S.BELT, yt, .72), z), (h - .02, yt - .030, z), (h - .085, yt + .002, z), (0, yt + .008, z), (-h + .085, yt + .002, z), (-h + .02, yt - .030, z), (-lerp(x0, h, .75), lerp(S.BELT, yt, .72), z), (-x0, S.BELT - .05, z), (-x0, F + .01, z + .01)]; T_(hoop)
    foot = lambda p, up=(0, 1, 0): (box((p[0], p[1] + .003, p[2]), (.085, .006, .085), slot, col, r=.002, name='roll cage'), [bolt(Matrix.Translation((p[0] + a * .030, p[1] + .006, p[2] + b * .030)) @ Matrix.Rotation(-PI / 2, 4, 'X'), .0055) for a in (-1, 1) for b in (-1, 1)])
    zh = S.HEADER[0]; zf = zh + .010
    for sg in (1, -1):
        foot((sg * x0, F, z + .01)); T_([(sg * (h - .055), yt - .010, z), (sg * h, top(lerp(z, zh, .5)), lerp(z, zh, .5)), (sg * h, top(zf), zf)]); c((sg * (h - .052), yt - .010, z + .024), (0, 0, 1))
        if front: T_([(sg * h, top(zf), zf), (sg * (h + .004), top(zf) - .020, zh + .045), (sg * lerp(h, S.XIN - .035, .55), lerp(top(zf), S.SCREEN_Y, .5), lerp(zh + .045, S.SCREEN_Z - .10, .52)), (sg * (S.XIN - .035), S.SCREEN_Y + .02, S.SCREEN_Z - .09), (sg * (S.XIN - .040), F + .30, S.SCREEN_Z - .06)])
        a, b = (sg * x0, F + .16, z + .02), (sg * (x0 - .005), S.BELT - .11, z + .01); e = (sg * (S.XIN - .050), S.BELT - .10, S.WHEEL[2] + .20); g_ = (sg * (S.XIN - .050), F + .17, S.WHEEL[2] + .24)
        if doors == 'x': T_([a, e]); T_([b, g_]); mid = [(p + s_) / 2 for p, s_ in zip(a, e)]; box((0, 0, 0), (.004, .11, .11), slot, col, r=.0012, M=Matrix.Translation(mid) @ Matrix.Rotation(PI / 4, 4, 'X'), name='roll cage')
        if doors == 'bars': T_([a, g_]); T_([(sg * x0, F + .32, z + .02), (sg * (S.XIN - .050), F + .33, S.WHEEL[2] + .22)])
        if stays: T_([(sg * (h - .060), yt - .014, z), (sg * lerp(h - .06, .50, .5), lerp(yt, stays[0], .5) + .01, lerp(z, stays[1], .5)), (sg * .50, stays[0], stays[1])]); foot((sg * .50, stays[0] - .003, stays[1])); c((sg * (h - .062), yt - .018, z - .024), (0, -.4, -1))
        P = np.array([(sg * (h - .010), yt - .060, z), (sg * (h - .100), yt - .012, z), (sg * (h - .040), yt - .030, z)]); plate([(0, 0), (.055, 0), (0, .055)], .003, slot, col, frame((sg * (h - .030), yt - .040, z - .0015), (-sg, 0, 0), (0, -1, 0)), r=.0008, name='roll cage') if S.LEVEL else None
        if pads: q_ = [(sg * h, top(lerp(z, zh, t)), lerp(z, zh, t)) for t in wide(.12, .72, S.pick(3, 5, 12))]; tube(q_, r * 1.65, 'soft', 0x16171b, n=n, name='cage padding'); [tube([(q_[i][0] + math.cos(a) * r * 1.70, q_[i][1] + math.sin(a) * r * 1.70, q_[i][2]) for a in wide(0, TAU, 21)[:-1]], .0014, 'soft', 0xc81822, n=4, closed=True, name='cage padding') for i in range(1, len(q_) - 1, 2)] if best() else None
    if front: T_([(h, top(zf), zf), (0, float(q.mid(zf)) - .040, zf + .006), (-h, top(zf), zf)])
    T_([(x0, S.BELT - .16, z), (-x0, S.BELT - .16, z)]); T_([(x0 - .010, F + .10, z), (-lerp(x0, h, .55), lerp(S.BELT, yt, .55), z)])
    return S.BELT - .16, z                                                          # where shoulder belts can be tied


def extinguisher(p, look=None, axis='x', col=0xc81a22, L=.30, r=.045):
    """A fire extinguisher in its cradle, lying across ('x'), along ('z') or standing ('y') at p, with straps, valve, gauge and pin."""
    look = look or LOOK; n = S.pick(12, 22, 60); R = {'z': Matrix.Identity(4), 'x': Matrix.Rotation(PI / 2, 4, 'Y'), 'y': Matrix.Rotation(-PI / 2, 4, 'X')}[axis]; M = Matrix.Translation(p) @ R; h = L / 2
    lathe([(0, -h), (r * .6, -h + .003), (r * .92, -h + .014), (r, -h + .030), (r, h - .060), (r * .94, h - .038), (r * .70, h - .018), (r * .36, h - .006), (.014, h), (.014, h + .010), (0, h + .010)], n, 'gloss', col, M, name='extinguisher'); lathe([(r + .0004, -.050), (r + .0006, -.049), (r + .0006, .030), (r + .0004, .031)], n, 'trim', 0xe8e9ec, M, arc=2.2, a0=.4, name='extinguisher')
    for z in (-h * .52, h * .36): lathe([(r + .0004, -.011), (r + .0022, -.010), (r + .0022, .010), (r + .0004, .011)], n, 'metal', 0x9aa0a8, M @ Matrix.Translation((0, 0, z)), name='extinguisher'); box((0, 0, 0), (.030, .020, .016), 'metal', STEEL, r=.003, M=M @ Matrix.Translation((0, r + .008, z)), name='extinguisher'); box((0, 0, 0), (.050, .026, .022), 'metal', 0x2a2c32, r=.003, M=M @ Matrix.Translation((0, -r - .010, z)), name='extinguisher')
    V = M @ Matrix.Translation((0, 0, h + .010)); box((0, 0, .012), (.026, .026, .024), 'metal', 0x2a2c32, r=.004, M=V, name='extinguisher'); box((0, .020, .026), (.016, .070, .006), 'metal', 0x16171b, r=.002, M=V @ Matrix.Rotation(.25, 4, 'X'), name='extinguisher'); lathe([(.011, 0), (.011, .006), (.009, .008), (0, .0075)], S.pick(8, 14, 30), *look.bright, V @ Matrix.Translation((.013, 0, .012)) @ Matrix.Rotation(PI / 2, 4, 'Y'), name='extinguisher'); ring(V @ Matrix.Translation((-.020, .010, .020)), arc(0, 0, .010, n=S.pick(8, 12, 26))[:-1], .0012, 'metal', 0xd8b63c, name='extinguisher')


def windownet(sx, look=None, z0=None, z1=None, col=0x15161a):
    """A net of webbing across the upper half of a race car's door window."""
    look = look or LOOK; z0 = S.EYE[2] - .22 if z0 is None else z0; z1 = z0 + .46 if z1 is None else z1; B = S.BELT; x = lambda y: sx * (S.XIN - .004 - .10 * np.clip((y - B) / .42, 0, 1)); y1 = S.HEADER[1] - .10; P = lambda z, y: (float(x(y)), y, z + .06 * (y - B))
    for i in range(6): y = lerp(B + .03, y1, i / 5); ribbon([P(z, y) for z in wide(z0, z1, S.pick(2, 3, 9))], (-sx, 0, 0), .020, 'soft', col, rows=2, name='window net')
    for i in range(7): z = lerp(z0, z1, i / 6); ribbon([P(z, y) for y in wide(B + .02, y1 + .01, S.pick(2, 3, 9))], (-sx, 0, 0), .020, 'soft', col, rows=2, name='window net')
