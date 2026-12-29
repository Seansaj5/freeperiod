"""The R8's cabin, all but the dashboard and the steering wheel: bucket seats, tunnel, doors, pedals, floor, roof
lining, pillars, belts and rear wall. The game adds the mirrors and the driver's arms by itself.

Upholstery is made the way an upholsterer does it: a surface (Cloth) carries flat patterns (panes) that are rolled down
at their edges, padded, quilted and sewn together with separate stitches.
"""
import math
import numpy as np
from mathutils import Vector, Matrix, geometry
from carkit import *
import r8_spec as S

LEATHER, DOOR, DARK, FELT, PILE = 0x363636, 0x3b3b3b, 0x1b1b1c, 0x404041, 0x29292a   # hides, Alcantara, carpet
PUNCHED = 0x323232                                # perforated leather: the panels in the middle of the seats, the lever
SATIN, SLATE, WHITE, AMBER = 0x303031, 0x343435, 0xb9bec8, 0xff9a3a
SEAT, TOP = .376, (0, 1.25, 0)                     # middle of a seat (x); a point in the cabin that surfaces look at
lerp = lambda a, b, t: a + (b - a) * t
best = lambda: S.LEVEL == 2
wide = lambda a, b, n: np.linspace(a, b, n)


# ------------------------------------------------------------------------------------------------ cloth and thread

WARM = {'leather': (1.08, 1.08, .99), 'soft': (1.02, 1.07, 1.03), None: (1.05, 1.08, .98)}


def tone(parts, warm=WARM):
    """The daylight in the game is bluish from above and a little pink from behind: near-black surfaces are tinted against it, so that
    leather, plastic and carbon come out as a neutral charcoal. Colours that are meant (thread, red, metal, lamps) stay."""
    for p in parts:
        if p.slot in ('soft', 'leather', 'trim', 'gloss', 'carbon'):
            m = np.ptp(p.C, axis=1) < .10 * np.maximum(p.C.max(1), .02) + .012; c = p.C * np.array(warm.get(p.slot, warm[None])); c /= np.maximum(1, c.max(1))[:, None]; p.C = np.where(m[:, None], c, p.C)
    return parts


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

    def __init__(s, us, vs, P, to=TOP):
        s.u0, s.u1, s.v0, s.v1 = us[0], us[-1], vs[0], vs[-1]; s.P = P = np.asarray(P, float); s.nv, s.nu = P.shape[:2]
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

    def pane(s, outline, slot, col, res=.009, edge=.006, sink=.0016, puff=0.0, fn=None, quilt=None, holes=(), extra=None, lift=0.0, wall=0.0, **kw):
        """A pattern piece laid on the surface: rolled down by `sink` over `edge` at its rim, padded by `puff`, quilted in
        diamonds (width, height, depth, steps), fn(uv) adds height, extra: more points, wall: a skirt this deep."""
        if not S.LEVEL: quilt = None
        if S.LEVEL == 1 and kw.get('name') == 'shelf': quilt = None
        res = max(res * S.pick(4.2, 2.9, 1), S.pick(.036, .025, 0)); L = path(outline, min(res, .012) if not quilt else min(quilt[:2]) / quilt[3] * .9, True, res * 1.2); holes = [path(h, min(res, .010), True) for h in holes]; P = [L]; E = []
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
        else:
            n1, n2 = int((hi[0] - lo[0]) / res) + 2, int((hi[1] - lo[1]) / (res * .866)) + 2; J, I = np.meshgrid(np.arange(n2), np.arange(n1), indexing='ij'); Q = np.stack([lo[0] + (I + .5 * (J % 2)) * res, lo[1] + J * res * .866], 2).reshape(-1, 2); gap = res * .45
        Q = Q[(Q >= lo).all(1) & (Q <= hi).all(1)]; Q = Q[inn(Q)]; Q = Q[far(Q) > (edge + gap if edge else gap)] if len(Q) else Q; P.append(Q)
        if extra is not None and best(): Q = np.asarray(extra); Q = Q[inn(Q)]; P.append(Q[far(Q) > edge])
        uv = np.concatenate([p for p in P if len(p)]); out = geometry.delaunay_2d_cdt([Vector(p) for p in uv.tolist()], E, [], 0, 1e-7, False)
        uv = np.array([v[:] for v in out[0]]); F = np.array([t for t in out[2] if len(t) == 3]); c = uv[F].mean(1); F = F[inn(c)]
        d = far(uv); h = lift + swell(d, min(hi - lo), edge, sink, puff)
        if quilt: a, b = uv[:, 0] / cw + uv[:, 1] / ch, uv[:, 0] / cw - uv[:, 1] / ch; g = lambda t: 1 - np.abs(2 * (t - np.floor(t)) - 1) ** 2.3; h = h + dep * (g(a) * g(b)) ** .62 * np.clip(d / (edge * 1.3), .0, 1)
        if fn: h = h + fn(uv)
        V, N = s.at(uv, h)
        if wall:
            m = len(L); W = s.at(L, lift - sink - wall)[0]; b = len(V); V = np.concatenate([V, W]); i = np.arange(m); j = (i + 1) % m; w1 = np.stack([i, j, b + j], 1), np.stack([i, b + j, b + i], 1)
        nn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); F = F if (nn * N[F[:, 0]]).sum() > 0 else F[:, ::-1]
        if wall: w = np.concatenate(w1); area = np.sum(L[:, 0] * np.roll(L[:, 1], -1) - np.roll(L[:, 0], -1) * L[:, 1]) * s.sign; F = np.concatenate([F, w[:, ::-1] if area > 0 else w])
        return tris(V, F, slot, col, **{'smooth': S.pick(88, 88, 55), **kw})      # coarse triangles bend more from one to the next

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
        q = path(line, step, closed); P, N = s.at(q, lift)
        if sm and not best(): return sweep(P, [(r, -.4 * r), (0, r), (-r, -.4 * r)], slot, col, closed=closed, up=N, smooth=60, name='seam')
        return tube(P, r, slot, col, n=S.pick(3, 4, 5 if sm else n), closed=closed, up=N, **{'smooth': 60, **kw})

    def rib(s, line, prof, slot, col, closed=False, step=.010, lift=0.0, **kw):
        q = path(line, step, closed); P, N = s.at(q, lift); return sweep(P, prof, slot, col, up=N, closed=closed, **kw)

    def lay(s, p, at, turn=0.0, flip=False, lift=0.0):
        """Bend a flat part (x right, y up, z out) onto the surface at (u, v)."""
        c, k = math.cos(turn), math.sin(turn); x, y = p.V[:, 0] * (-1 if flip else 1), p.V[:, 1]; uv = np.stack([at[0] + x * c - y * k, at[1] + x * k + y * c], 1); z = p.V[:, 2]
        p.V = s.at(uv, z + lift)[0]
        if flip != (s.sign < 0): p.F = [f[::-1] for f in p.F]
        return p

    def sewquilt(s, outline, quilt, margin=.004, lift=.0002, col=S.RED, edge=.007, sink=.003, puff=0.0, **kw):
        """The threads of a quilted piece."""
        if not S.LEVEL: return
        cw, ch = quilt[:2]; L = np.asarray(outline, float); lo, hi = L.min(0), L.max(0); step = .004
        for sg in (1, -1):
            f = lambda p: p[0] / cw + sg * p[1] / ch; c = [f(p) for p in ((lo[0], lo[1]), (lo[0], hi[1]), (hi[0], lo[1]), (hi[0], hi[1]))]
            for i in range(math.ceil(min(c)), math.floor(max(c)) + 1):
                v = np.arange(lo[1], hi[1], step * ch / math.hypot(cw, ch)); q = np.stack([(i - sg * v / ch) * cw, v], 1); ok = within(L, q); ok[ok] = away(L, q[ok]) > margin; e = np.flatnonzero(np.diff(np.concatenate([[0], ok.astype(int), [0]])))
                for a, b in zip(e[::2], e[1::2]):
                    if b - a > 3: P, N = s.at(q[a:b], lift + swell(away(L, q[a:b]), min(hi - lo), edge, sink, puff)); stitch(P, N, col, **kw)


def stitch(line, up, col=S.RED, pitch=.0050, ln=.0038, r=.00050, slant=.10, name='thread'):
    """A row of separate stitches: short lengths of thread that come out of the leather, lie on it and dive back in."""
    if not S.LEVEL: return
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


def key(M, out, t, slot='gloss', col=S.PIANO, r=.0007, **kw):
    if not S.LEVEL: out, r = spare(out, 1, .0012, True), 0
    return plate(out, t, slot, col, M, r=r, seg=S.pick(1, 1, 3), **kw)


def ring(M, out, r, slot='metal', col=S.ALU, z=0.0, n=8, **kw): return tube([(M @ Vector((x, y, z)))[:] for x, y in out], r, slot, col, n=S.pick(4, 5, n), closed=True, **kw)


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


def emblem(size, r=None, slot='metal', col=0xe4e7ec, hop=.0):
    """The maker's sign, four linked diamonds, flat round the origin. Returns a Group."""
    r = r or size * .052
    with gather() as g:
        for i in range(4):
            c = (i - 1.5) * size * .78; k = size * .56; q = rounded([(c - k, 0), (c, -k), (c + k, 0), (c, k)], size * .05, S.pick(1, 2, 4)); tube([(x, y, r * .6 + hop * (i % 2)) for x, y in q], r, slot, col, n=S.pick(3, 4, 9), closed=True, up=(0, 0, 1), name='badge')
    return g


def screw(M, r=.0032, col=S.TITAN):
    """A little Torx screw in its cup."""
    if S.LEVEL < 2: return
    lathe([(r * 1.45, -.0006), (r * 1.40, .0002), (r * 1.1, -.0004), (r * 1.02, -.0012)], 18, 'trim', 0x101114, M); lathe([(r, -.0012), (r * .92, .0004), (r * .6, .0008), (r * .52, .0008)], 18, 'metal', col, M)
    lathe([(r * .52, .0008), (r * .48, -.0006), (0, -.0006)], 12, 'trim', S.INK, M, shape=lambda a: 1 + .16 * math.cos(6 * a), smooth=25)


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


def dots(cloth, outline, pitch, r, col=S.INK, margin=.006, lift=.0003, where=None, coarse=None, pad=None, clear=.0006):
    """Perforations in leather, too small to need a wall: dark pricks. coarse: (pitch, size, corners) for the driving version, pad: (edge, sink, puff) of the piece they are in."""
    if S.LEVEL < (1 if coarse else 2): return
    k = 5
    if S.LEVEL == 1: pitch, r, k = coarse; lift += clear      # over the flats of a coarse mesh
    L = np.asarray(outline, float); lo, hi = L.min(0), L.max(0); n1, n2 = int((hi[0] - lo[0]) / pitch) + 2, int((hi[1] - lo[1]) / pitch * 2) + 2
    J, I = np.meshgrid(np.arange(n2), np.arange(n1), indexing='ij'); c = np.stack([lo[0] + (I + .5 * (J % 2)) * pitch, lo[1] + J * pitch / 2], 2).reshape(-1, 2); c = c[within(L, c)]; c = c[away(L, c) > margin]
    if where: c = c[where(c)]
    a = np.arange(k) * TAU / k; e = np.stack([np.cos(a), np.sin(a)], 1) * r; n = len(c); q = (c[:, None] + e[None]).reshape(-1, 2); V = cloth.at(q, lift + (swell(away(L, q), min(hi - lo), *pad) if pad else 0))[0]; f = np.array([(0, i, i + 1) for i in range(1, k - 1)])
    return tris(V, (np.arange(n)[:, None, None] * k + (f if cloth.sign > 0 else f[:, ::-1])[None]).reshape(-1, 3), 'soft', col, name='pricks')


# ------------------------------------------------------------------------------------------------ seats
# A one-piece backrest with the headrest in it, a slot behind the neck and a carbon back, on a low cushion.

QUILT = (.043, .058, .0062, 8)                     # a diamond: width, height, depth, how finely it is made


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


def loft(U, X, Fw, C, T, us, n=S.pick):
    """Sections (x, forward) at the keys U over a centre line C (points in y, z) with T pointing out of it."""
    x, f = pch(U, np.moveaxis(X, 1, 0))(np.abs(us)), pch(U, np.moveaxis(Fw, 1, 0))(np.abs(us))  # us by v
    x, f = x.T * np.sign(us)[None], f.T; return np.stack([x, C[:, None, 0] + T[:, None, 0] * f, C[:, None, 1] + T[:, None, 1] * f], 2)


def along(spec, n):
    """Rows of numbers at stations (first two: y, z) made smooth and evenly spaced. Returns lengths, rows, forward normals."""
    Q = spline(np.asarray(spec, float), 14); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q[:, :2], axis=0), axis=1))]); d = np.linspace(0, s[-1], n)
    R = np.stack([np.interp(d, s, Q[:, k]) for k in range(Q.shape[1])], 1); t = np.gradient(R[:, :2], axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; return d, R, np.stack([-t[:, 1], t[:, 0]], 1)


BU = [0, .12, .148, .190, .214, .240, .270, .300, .360, .460, .560]


def backrest():
    """The backrest's skin: front (u across, v up) and its carbon back. Also gives v for a height."""
    #        y      z      seam  half w  bolster
    spec = [(.452, -.196, .108, .197, .046), (.52, -.212, .109, .214, .076), (.61, -.231, .111, .222, .094), (.70, -.249, .114, .220, .090), (.79, -.266, .118, .217, .072), (.87, -.281, .121, .229, .060),
            (.935, -.292, .119, .238, .050), (.990, -.301, .113, .222, .038), (1.040, -.307, .107, .184, .028), (1.10, -.311, .099, .150, .024), (1.16, -.314, .091, .131, .021), (1.215, -.319, .081, .115, .013), (1.266, -.328, .070, .098, .002)]
    v, R, T = along(spec, 150); a, w, hb = R[:, 2], R[:, 3], R[:, 4]; c = w - .036; o = np.zeros_like(a)
    X = np.stack([o, a, a + .30 * (c - a), c, w - .015, w, w - .002, w - .014, w - .060, w * .42, o], 1)
    F = np.stack([o, o + .003, .44 * hb, hb, hb - .006, hb * .5 - .017, o - .034, o - .054, o - .072, o - .080, o - .082], 1)
    r = .060; q = np.clip((v - (v[-1] - r)) / r, 0, 1); k = np.sqrt(1 - .998 * q ** 2.4)[:, None]; X = X * (.22 + .78 * k); F = F * k - .034 * (1 - k)
    us = np.unique(np.concatenate([wide(-.56, .56, 225), BU, [-b for b in BU]])); us = wide(-.56, .56, 225); P = loft(BU, X, F, R[:, :2], T, us)
    front = Cloth(us, v, P, (0, .9, 1)); m = len(us) // 2; B = np.concatenate([P[:, m:-1], P[:, :m + 1]], 1); back = Cloth(us, v, B, (0, .8, -3))
    return front, back, lambda y: float(np.interp(y, R[:, 0], v)), v[-1]


CU = [0, .12, .150, .193, .216, .243, .275, .33, .40]


def cushion():
    #        y      z      seam  half w  bolster, how deep the sides go
    spec = [(.432, -.190, .112, .204, .046, 1), (.410, -.120, .114, .216, .058, 1), (.402, -.03, .116, .224, .064, 1), (.410, .07, .119, .228, .060, 1), (.424, .16, .126, .229, .050, .95), (.434, .235, .137, .226, .036, .75), (.430, .292, .146, .219, .021, .5), (.405, .326, .150, .211, .010, .3), (.365, .338, .150, .204, .005, .2), (.330, .334, .148, .200, .003, .15)]
    v, R, T = along([(z, y, *q) for y, z, *q in spec], 130); T = T[:, ::-1] * 1.0; C = R[:, [1, 0]]; a, w, hb, g = R[:, 2], R[:, 3], R[:, 4], R[:, 5]; c = w - .036; o = np.zeros_like(a)
    if T[10][0] < 0: T = -T
    X = np.stack([o, a, a + .30 * (c - a), c, w - .014, w, w - .001, w - .010, w - .016], 1); F = np.stack([o, o + .002, .44 * hb, hb, hb - .006, hb * .5 - .020 * g, -.046 * g, -.095 * g, -.13 * g], 1)
    us = wide(-.40, .40, 161); return Cloth(us, v, loft(CU, X, F, C, T, us), (0, 3, .6)), lambda z: float(np.interp(z, R[:, 0], v)), v[-1]


def seat(x, out, fine=True):
    """One seat round x. out: which side the door is on (+1 the car's left)."""
    with gather() as g:
        f, bk, vy, vt = backrest(); q = QUILT if fine else (*QUILT[:3], 5); sew = dict(col=S.RED)
        sa, sb = vy(.968), vy(1.018); e = .1195                                # the slot behind the neck
        for a, b, v in () if not S.LEVEL else ((-.272, -.112, sa + .045), (-.125, .125, sa - .006), (.112, .272, sa + .045)): f.band(a, b, .0, v, S.pick(3, 5, 9), S.pick(6, 10, 18), 'soft', DARK, S.pick(-.018, -.0115, -.0042), name='seat lining')
        # -- the middle: smooth, as wide as the seat under the slot, drawn in to a spine lower down; punched panels fill the V on both sides of it
        side = spline([(e, vy(.800)), (.1135, vy(.783)), (.0960, vy(.756)), (.0760, vy(.716)), (.0620, vy(.665)), (.0535, vy(.600)), (.0480, vy(.530)), (.0450, .012)], S.pick(1, 2, 5)); side = [(float(u), float(w)) for u, w in side]
        mid = [(-u + .0008, w) for u, w in side[::-1]]; mid += [(-e, sa - .012), (-e + .009, sa - .004), (e - .009, sa - .004), (e, sa - .012)] + [(u - .0008, w) for u, w in side]
        f.pane(mid[::-1], 'leather', LEATHER, res=.0095, edge=.009, sink=.0036, puff=.0050, name='seat middle')
        for sg in (1, -1):
            o = [(sg * (u + .0008), w) for u, w in side[1:]] + [(sg * e, .012), (sg * e, vy(.797))]; o = o if sg > 0 else o[::-1]; pad_ = (.007, .0032, .0012); f.pane(o, 'leather', PUNCHED, res=.0095, edge=pad_[0], sink=pad_[1], puff=pad_[2], name='seat wedge'); dots(f, o, .0050, .00100, 0x050506, .0050, .0002, coarse=(.0104, .0016, 3), pad=pad_)
            l = [(sg * u, w) for u, w in side]; f.pipe(l, .0011, 'soft', DARK, -.0014, name='seam'); f.sew(l, sg * .0040, lift=-.0006, col=0x55555a, r=.00042)
        # -- bolsters, in black, with the creases of getting in and out on the door side
        for sg in (1, -1):
            m = lambda pts: [(sg * u, v) for u, v in pts]; o = m([(.1205, .0), (.2135, .0), (.2135, sa + .020), (.196, sa + .019), (.1205, sa + .001)]); fn = ex = None
            if best(): fn, ex = folds([m([(.150, .055), (.178, .072), (.206, .066)]), m([(.145, .092), (.172, .104), (.204, .128)]), m([(.156, .150), (.182, .150), (.207, .176)]), m([(.160, .46), (.185, .447), (.208, .455)])] if sg == out else [m([(.150, .06), (.180, .07), (.206, .062)]), m([(.160, .115), (.185, .125), (.207, .15)])])
            f.pane(o, 'leather', LEATHER, res=.0085, edge=.005, sink=.0024, fn=fn, extra=ex, name='seat bolster')
            seam = m([(.1205, .01), (.1205, sa)]); f.sew(seam, sg * -.0042, **sew); f.pipe(seam, .0011, 'soft', DARK, -.0012, name='seam')
            # -- outer strip in red with a felled seam
            o = m([(.2145, .0), (.2690, .0), (.2690, sa + .010), (.240, sa + .024), (.2145, sa + .021)]); f.pane(o, 'leather', LEATHER, res=.0085, edge=.004, sink=.0020, name='seat strip')
            seam = m([(.214, .0), (.214, sa + .018)]); f.pipe(seam, .0011, 'soft', DARK, -.0010, name='seam'); f.twin(seam, .0046, **sew)
            f.pipe(m([(.2695, .0), (.2695, vt * .985)]), .0024, 'leather', DARK, .0004, name='piping'); f.sew(m([(.263, .01), (.263, sa)]), **sew)
            f.sew(m([(.262, sa + .032), (.262, vt - .03)]), **sew)
        # -- crown round the headrest pad
        pad = rounded([(-.106, vy(1.050)), (.106, vy(1.050)), (.100, vy(1.215)), (.076, vy(1.234)), (-.076, vy(1.234)), (-.100, vy(1.215))], [.014, .014, .02, .02, .02, .02], 5)
        crown = [(-.2690, sa + .011), (-.240, sa + .025), (-.196, sa + .020), (-.1205, sa + .002), (-e - .003, sb), (e + .003, sb), (.1205, sa + .002), (.196, sa + .020), (.240, sa + .025), (.2690, sa + .011), (.2690, vt - .001), (-.2690, vt - .001)]
        f.pane(crown, 'leather', LEATHER, res=.0085, edge=.004, sink=.0018, holes=[pad], name='seat crown'); f.pane(pad, 'leather', PUNCHED, res=.012, edge=.007, sink=.0024, puff=.004, name='headrest'); dots(f, pad, .0050, .00100, 0x050506, .0075, .0002, coarse=(.0104, .0016, 3), pad=(.007, .0024, .004))
        f.sew(inset(pad, -.0045), closed=True, **sew); f.pipe(pad, .0010, 'soft', DARK, -.0012, closed=True, step=.005, name='seam')
        for sg in (1, -1): f.sew([(sg * .124, sa + .006), (sg * .196, sa + .026), (sg * .236, sa + .030)], **sew)
        if S.LEVEL:  # R8, pressed into the smooth leather under the slot
            y = vy(.888); f.lay(text('R8', .040, .0010, 'leather', 0x4f4f51, shear=.18, res=S.pick(1, 1, 3), bevel=S.pick(0, 0, .0003)), (.012, y), lift=.0052); f.lay(plate([(-.037, -.0140), (-.0245, -.0140), (-.0195, .0140), (-.0320, .0140)], .0010, 'leather', 0x4f4f51), (0, y), lift=.0047)
        # -- the slot: walls through to the back, a carbon collar, a bright line, a name plate
        slot = rounded([(-e + .003, sa + .001), (e - .003, sa + .001), (e - .012, sb - .001), (-e + .012, sb - .001)], .012, 6); far = [(-u * 1.12, v) for u, v in slot]
        A, B = f.at(slot, -.002)[0], bk.at(far, -.001)[0]; w = np.stack([A, A * .7 + B * .3, B]); towards(grid(np.concatenate([w, w[:, :1]], 1), 'trim', 0x101116, name='slot'), A.mean(0) * .5 + B.mean(0) * .5)
        cr = [(-.0105, -.003), (-.0098, .0030), (-.0060, .0050), (.0060, .0050), (.0098, .0030), (.0105, -.003), (.0060, -.012), (-.0060, -.012)]
        f.rib(inset(slot, -.0030), cr, 'carbon', 0xffffff, closed=True, step=.007, name='slot collar'); f.pipe(inset(slot, -.0070), .0010, 'metal', S.ALU, .0050, closed=True, step=.005, name='slot line')
        if best(): f.lay(key(Matrix.Identity(4), rect(.050, .011, .003), .0022, 'gloss', 0x15161b), (0, sb + .0022), lift=.0046); f.lay(text('VORSA', .0062, .0004, 'metal', S.ALU, res=2, space=1.35), (0, sb + .0021), lift=.0079)
        # -- carbon back
        s2 = [(u, v) for u, v in far]; o = [(-.289, .0), (.289, .0), (.289, vt - .001), (-.289, vt - .001)]
        bk.pane(o, 'carbon', 0xffffff, res=.013, edge=0, holes=[s2], name='seat back'); bk.pipe(s2, .0028, 'gloss', S.PIANO, closed=True, name='slot collar')
        with gather() as b: emblem(.030)
        for p in b: bk.lay(p, (0, vy(.86)), lift=.0008)
        for sg in (1, -1):  # a map net frame and the strap of the fold lever
            if best(): bk.pipe([(sg * .13, vy(.60)), (sg * .13, vy(.80))], .002, 'gloss', S.PIANO, name='back rail')

        # -- cushion
        c, vz, ve = cushion(); p0, ch, cf = .040, vz(.105), vz(.185)
        o = [(-.1195, p0), (.1195, p0), (.1195, cf), (.045, ch), (-.045, ch), (-.1195, cf)]; o = rounded(o, [.004, .004, .004, .02, .02, .004], 4)
        if S.LEVEL: c.band(-.118, .118, p0 - .020, ch + .020, S.pick(3, 5, 9), S.pick(3, 5, 9), 'soft', DARK, S.pick(-.018, -.0115, -.0048), name='seat lining')
        # the spine goes on over the cushion, between two punched panels, up to the curved seam of the punched front pad
        bow = [(float(u), float(w)) for u, w in spline([(-.1195, cf), (-.085, cf + (ch - cf) * .56), (-.046, cf + (ch - cf) * .93), (0, ch), (.046, cf + (ch - cf) * .93), (.085, cf + (ch - cf) * .56), (.1195, cf)], S.pick(1, 3, 6))]; at_ = lambda u: float(np.interp(u, [p[0] for p in bow], [p[1] for p in bow]))
        inner = [p for p in bow if abs(p[0]) < .0435]; o = [(-.0400, p0), (.0400, p0), (.0440, at_(.044) - .001)] + [(u, w - .001) for u, w in inner[::-1]] + [(-.0440, at_(.044) - .001)]; c.pane(o, 'leather', LEATHER, res=.0095, edge=.009, sink=.0036, puff=.0050, name='seat middle')
        for sg in (1, -1):
            o = [(.0416, p0), (.1195, p0), (.1195, cf - .001)] + [(u, w - .001) for u, w in bow[::-1] if .0475 < u < .1190] + [(.0456, at_(.0456) - .001)]; o = [(sg * u, w) for u, w in o]; o = o if sg > 0 else o[::-1]; pad_ = (.007, .0032, .0012); c.pane(o, 'leather', PUNCHED, res=.0095, edge=pad_[0], sink=pad_[1], puff=pad_[2], name='seat wedge'); dots(c, o, .0050, .00100, 0x050506, .0050, .0002, coarse=(.0104, .0016, 3), pad=pad_)
            l = [(sg * .0406, p0 - .016), (sg * .0408, p0), (sg * .0448, at_(.0448))]; c.pipe(l, .0011, 'soft', DARK, -.0014, name='seam'); c.sew(l, sg * -.0040, lift=-.0006, col=0x55555a, r=.00042)
        o = [(u, w + .001) for u, w in bow] + [(.1195, ve - .001), (-.1195, ve - .001)]; fn = ex = None
        if best(): fn, ex = folds([[(-.10, vz(.300)), (-.03, vz(.306)), (.05, vz(.300)), (.10, vz(.303))], [(-.06, vz(.268)), (.02, vz(.272)), (.09, vz(.262))]], .0007, .004)
        c.pane(o, 'leather', PUNCHED, res=.0095, edge=.009, sink=.0032, puff=.007, fn=fn, extra=ex, name='thigh pad'); dots(c, o, .0050, .00100, 0x050506, .0070, .0003, lambda p: p[:, 1] < vz(.312), coarse=(.0104, .0016, 3), pad=(.009, .0032, .007))
        c.pipe(bow, .0011, 'soft', DARK, -.0012, name='seam'); c.sew(bow, .0045, **sew)
        for sg in (1, -1):
            m = lambda pts: [(sg * u, v) for u, v in pts]; fn = ex = None
            if best(): fn, ex = folds([m([(.150, .045), (.180, .060), (.206, .055)]), m([(.146, .085), (.176, .085), (.205, .105)]), m([(.155, .33), (.183, .345), (.207, .335)])])
            c.pane(m([(.1205, .0), (.2155, .0), (.2155, ve - .001), (.1205, ve - .001)]), 'leather', LEATHER, res=.0085, edge=.005, sink=.0024, fn=fn, extra=ex, name='seat bolster')
            c.pane(m([(.2165, .0), (.2740, .0), (.2740, ve - .001), (.2165, ve - .001)]), 'leather', LEATHER, res=.0085, edge=.004, sink=.0020, name='seat strip')
            seam = m([(.1200, p0), (.1200, ve - .01)]); c.pipe(seam, .0011, 'soft', DARK, -.0012, name='seam'); c.sew(seam, sg * -.0042, **sew)
            seam = m([(.216, .0), (.216, ve)]); c.pipe(seam, .0011, 'soft', DARK, -.0010, name='seam'); c.twin(seam, .0046, **sew); c.pipe(m([(.2745, .0), (.2745, ve)]), .0024, 'leather', DARK, name='piping')
        # -- three rolls close the gap between cushion and backrest
        for i, (y, z, r) in enumerate(((.408, -.158, .0165), (.424, -.186, .0165), (.452, -.196, .0150))):
            n = S.pick(3, 5, 25); a = [(u, y, z) for u in wide(-.121, .121, n)]; sweep(a, circle(r, S.pick(6, 8, 18), (1, .92)), 'leather', LEATHER, up=(0, .8, .6), scale=lambda t: 1 - .10 * abs(2 * t - 1) ** 6, smooth=70, name='seat roll')
            if i < 2: stitch([(u, y + .0125, z - .0085) for u in wide(-.115, .115, 30)], (0, .8, -.4))
        box((0, .432, -.212), (.40, .05, .05), 'trim', 0x0c0c0f, r=.004, seg=1, name='seat pan'); base(out)
        # -- hinge covers
        for sg in (1, -1):
            M = frame((sg * .212, .436, -.205), (0, 0, -sg), (0, 1, 0)); lathe([(.034, -.030), (.036, .004), (.033, .009), (.026, .011), (0, .0115)], S.pick(10, 18, 40), 'trim', SATIN, M, name='hinge'); lathe([(.024, .0110), (.023, .0125), (.021, .0120)], S.pick(8, 14, 32), 'metal', S.ALU, M, name='hinge')
        fold(f, vy, out)
    g.move(Matrix.Translation((x, 0, 0))); return g


def towards(p, at):
    """Turn a skin so that it faces a point."""
    s = 0.0; at = np.asarray(at, float)
    for f in p.F: a, b, c = p.V[f[0]], p.V[f[1]], p.V[f[2]]; n = np.cross(b - a, c - a); s += np.dot(n, at - a) / (1e-6 + np.linalg.norm(at - a))
    if s < 0: p.F = [f[::-1] for f in p.F]
    return p


def base(out):
    """What the seat stands on: a skirt with the electric seat keys on the door side, rails bolted to the floor."""
    F = S.FLOOR
    for sg in (1, -1):
        o = rounded([(-.235, .235), (.235, .235), (.300, .300), (.290, .372), (.10, .356), (-.12, .372), (-.225, .392)], [.012, .02, .02, .01, .05, .05, .015], 5); x = .206
        M = frame((sg * x, 0, 0), (0, 0, sg), (0, 1, 0)); M = M if (M.to_3x3() @ Vector((0, 0, 1))).x * sg > 0 else frame((sg * x, 0, 0), (0, 0, -sg), (0, 1, 0)); fl = (M.to_3x3() @ Vector((1, 0, 0))).z
        L = [(z * fl, y) for z, y in o]; plate(L, .016, 'trim', SATIN, M, r=.005, seg=S.pick(1, 2, 4), name='seat skirt')
        if sg == out:
            K = lambda z, y: M @ Matrix.Translation((z * fl, y, .016)); lathe([(.021, 0), (.021, .0010), (.019, .0016)], 32, 'gloss', S.PIANO, K(-.115, .310), name='seat keys')
            key(K(.030, .318), rounded([(-.040, -.0055), (.034, -.0070), (.040, .0), (.034, .0070), (-.040, .0055)], .005, 4), .0085, 'metal', S.ALU, .0030, name='seat keys')   # cushion: a lying lever
            key(K(-.052, .326) @ Matrix.Rotation(-.22 * fl, 4, 'Z'), rounded([(-.0065, -.024), (.0065, -.024), (.0080, .024), (-.0080, .024)], .005, 4), .0085, 'metal', S.ALU, .0030, name='seat keys')  # backrest: a standing one
            lathe([(.0155, .001), (.0155, .0075), (.0135, .0095), (0, .0090)], 30, 'metal', S.ALU, K(-.115, .310), name='seat keys')
            for i in range(4): a = i * PI / 2; strokes(K(-.115, .310) @ Matrix.Translation((math.cos(a) * .0100, math.sin(a) * .0100, .0096)) @ Matrix.Rotation(a, 4, 'Z'), [[(-.8, -1.2), (.7, 0), (-.8, 1.2)]], .0005, 0x22242a, slot='trim')
            screw(K(.205, .262)); screw(K(-.195, .262))
        # rails and their bolts
        box((sg * .150, F + .030, .045), (.034, .030, .56), 'metal', 0x6d717b, r=.003, seg=S.pick(1, 1, 2), name='seat rail'); box((sg * .150, F + .052, .035), (.022, .022, .50), 'trim', 0x15161a, r=.003, seg=1, name='seat rail')
        for z in (-.215, .295):
            box((sg * .150, F + .012, z), (.046, .012, .060), 'trim', 0x1a1b20, r=.004, seg=2, name='seat rail')
            if best(): lathe([(.0085, 0), (.0085, .002), (.0065, .0075), (.0050, .0085), (0, .0085)], 6, 'metal', S.TITAN, over(sg * .150, F + .018, z), smooth=20, name='bolts')
        box((sg * .150, F + .10, .04), (.020, .095, .42), 'trim', 0x15161a, r=.004, seg=1, name='seat rail')
    tube(spline([(-.105, F + .060, .30), (-.100, F + .062, .345), (.100, F + .062, .345), (.105, F + .060, .30)], 5), .0065, 'metal', S.TITAN, n=S.pick(5, 8, 12), name='seat rail')  # the bar that lets it slide
    box((0, .305, .06), (.33, .05, .46), 'trim', 0x101115, r=.012, seg=2, name='seat pan')


def fold(f, vy, out):
    """On the door side of the shoulder: the lever that tips the backrest, a metal tag in the seam, and the leather loop the belt runs through."""
    v = vy(.905); P, N = f.at([(out * .243, v)]); P, N = P[0], N[0]
    q = [f.at([(out * u, vy(y))], h)[0][0] for u, y, h in ((.264, .930, .000), (.258, .940, .007), (.250, .934, .010), (.250, .890, .010), (.258, .880, .007), (.264, .888, .000))]
    tube(spline(q, S.pick(2, 4, 8)), lambda t: .0034 + .0010 * math.sin(t * PI), 'metal', S.ALU, n=S.pick(5, 8, 14), name='fold lever')
    if best(): f.lay(key(Matrix.Identity(4), rect(.0058, .034, .0028, n=6), .0016, 'metal', 0xd5d8de, r=.0005), (out * .2140, vy(.735)), lift=.0004)


def ribbon(path, ups, w, slot, col, t=.0012, rows=7, **kw):
    """Webbing: a flat band with the raised lines of its weave."""
    n = S.pick(1, 1, rows); x = wide(-w / 2, w / 2, n * 4 + 1); h = t * (.55 + .45 * np.cos((x / w) * TAU * n)) if n > 1 else np.full(len(x), t)
    prof = [(a, b) for a, b in zip(x, h)] + [(a, -t * .5) for a in (w / 2, -w / 2)]; return sweep(path, prof, slot, col, up=ups, **{'smooth': 60, 'name': 'belt', **kw})


# ------------------------------------------------------------------------------------------------ tunnel
# It takes over the dashboard's section at z = .40 (see the notes) and runs back between the seats.

deck = lambda z: S_TOP + .10 * (np.maximum(z, -.03) - .40)
S_TOP = .600


def flank():
    """One side of the tunnel (x > 0): u runs from the panel's edge over the leather rail and down to the floor, v is z."""
    sec = [(0, .0945, .5975), (.008, .100, .6040), (.019, .1115, .6062), (.031, .1225, .6030), (.0425, .1275, .5925), (.115, .1300, .520), (.195, .1330, .440), (.335, .1370, .300), (.470, .1400, .165)]
    u = wide(0, .47, 95); v = wide(-.60, .40, 61); q = pch([a[0] for a in sec], np.array([a[1:] for a in sec]))(u)
    k = np.clip((q[:, 1] - .165) / .44, 0, 1) ** 1.5; P = np.stack([np.stack([q[:, 0], q[:, 1] + (deck(z) - S_TOP) * k, np.full(len(u), z)], 1) for z in v]); return Cloth(u, v, P, (3, 1, 0))


def tunnel():
    f = flank(); red = dict(col=S.RED)
    with gather() as g:
        f.band(.0, .0460, -.60, .40, S.pick(5, 9, 17), S.pick(5, 9, 13), 'leather', LEATHER, name='rail')
        for u in (.013, .025): f.sew([(u, -.02), (u, .398)], **red)
        f.band(.046, .197, -.42, .399, 3, 6, 'soft', DARK, S.pick(-.009, -.007, -.0040), name='knee pad')
        # the pad your knee leans on: a slanting seam cuts it in two
        a = rounded([(.047, .399), (.047, .085), (.196, .015), (.196, .399)], [.002, .004, .004, .002], 3); b = rounded([(.047, .083), (.047, -.42), (.196, -.42), (.196, .013)], [.004, .004, .004, .004], 3)
        for o in (a, b): f.pane(o, 'leather', LEATHER, res=.018, edge=.007, sink=.0026, puff=.0035, name='knee pad')
        seam = [(.050, .084), (.193, .017)]; f.twin(seam, .0050, **red); f.pipe([(.0465, -.42), (.0465, .399)], .0011, 'soft', DARK, -.0008, name='seam'); f.pipe([(.1965, -.42), (.1965, .399)], .0014, 'metal', S.TITAN, name='seam')
        f.band(.1965, .470, -.60, .40, 5, 13, 'soft', PILE, name='tunnel carpet')
    g.mirror()
    M = over(0, deck(.20), .20, math.atan(.10)); at = lambda x, y, z=0.0: M @ Matrix.Translation((x, y, z)); I = Matrix.Identity(4)
    # -- the carbon panel, with a well for the lever and one for keys
    well, tray = rect(.062, .092, .010, -.024, .112), rect(.052, .062, .008, .057, .143)
    out = rounded([(-.0945, -.226), (.0945, -.226), (.0945, .199), (-.0945, .199)], [.02, .02, .001, .001], 4); plate(out, .004, 'carbon', 0xffffff, at(0, 0, -.0035), r=.0008, holes=[well[::-1], tray[::-1]], name='console panel')
    for sg in (-1, 1): tube([(at(sg * .0935, y, .0006).to_translation())[:] for y in wide(-.205, .199, S.pick(4, 10, 28))], .0012, 'metal', S.ALU, n=S.pick(4, 5, 7), name='console line')
    lever(at(-.024, .112)); gate(at)
    # -- volume knob and the tray for the key, with two lit sockets in its front wall
    k = at(.057, .078); key(at(.057, .079, .0002), rect(.054, .054, .007), .0022, name='volume'); ring(at(.057, .079, .0022), rect(.0535, .0535, .007), .0006, name='volume')
    lathe([(.0165, .0022), (.0165, .0034), (.0150, .0042)], S.pick(12, 20, 44), 'metal', S.TITAN, k, name='volume'); lathe([(.0138, .003), (.0138, .0120), (.0126, .0138), (.0110, .0138)], S.pick(12, 36, 108), 'metal', S.ALU, k, shape=(lambda a: 1 + .020 * math.cos(36 * a)) if best() else None, smooth=20, name='volume'); lathe([(.0110, .0138), (.0106, .0128), (0, .0126)], S.pick(10, 18, 40), 'gloss', 0x15161a, k, name='volume')
    strokes(k @ Matrix.Translation((0, 0, .0128)), [[(-3.2, -1.2), (-1.8, -1.2), (.2, -2.8), (.2, 2.8), (-1.8, 1.2), (-3.2, 1.2), (-3.2, -1.2)], arc(.4, 0, 2.0, -.9, .9, 8), arc(.4, 0, 3.4, -.9, .9, 10)], .0004)
    sign(at(.039, .0575, .0024), 'next', .8); p = sign(at(.075, .0575, .0024) @ Matrix.Rotation(PI, 4, 'Z'), 'next', .8)
    lip_ = np.array(tray); w = [[(at(x, y, z)).to_translation()[:] for x, y in lip_] for z in (.0006, -.030)]; w = np.array(w); towards(grid(np.concatenate([w, w[:, :1]], 1), 'trim', 0x15161a, name='tray'), at(.057, .143, -.015).to_translation()); key(at(.057, .143, -.031), rect(.054, .064, .008), .001, 'soft', 0x1b1c21, name='tray')
    ring(at(0, 0, .0004), tray, .0011, name='tray')
    if S.LEVEL:
        for i in range(S.pick(0, 5, 11)): box((0, 0, 0), (.040, .0014, .0012), 'soft', 0x2a2b31, r=.0004, seg=1, M=at(.057, .120 + i * .0044 * S.pick(1, 2, 1), -.0295), name='tray')
        for sg in (-1, 1):
            Q = at(.057 + sg * .012, .1735, -.013) @ Matrix.Rotation(PI / 2, 4, 'X'); key(Q @ Matrix.Translation((0, 0, -.001)), rect(.0135, .0080, .0025), .0018, 'gloss', S.PIANO, name='sockets'); ring(Q @ Matrix.Translation((0, 0, .0010)), rect(.0098, .0036, .0018, n=5), .0004, 'metal', S.STEEL, name='sockets'); key(Q, rect(.0088, .0030, .0014, n=5), .0011, 'glow', 0x8a1018, r=0, name='sockets'); box((0, 0, 0), (.0062, .0008, .0024), 'metal', 0x2c2e34, r=.0002, seg=1, M=Q @ Matrix.Translation((0, 0, .0012)), name='sockets')
    control(at); armrest(); cups()


def lever(M):
    """The S-tronic lever: a pleated gaiter in a bright frame, an open neck of bright metal with the gear in a dark window, and
    on it a big block of punched leather with cut corners, the release let into its corner on the driver's side."""
    n = S.pick(12, 16, 60); se = lambda a, p: (np.sign(np.cos(a)) * np.abs(np.cos(a)) ** p, np.sign(np.sin(a)) * np.abs(np.sin(a)) ** p); a = np.arange(n) * TAU / n; X, Y = se(a, .45)
    ring(M @ Matrix.Translation((0, 0, .0012)), rect(.0615, .0915, .010), .0028, name='shifter'); ring(M @ Matrix.Translation((0, 0, .0004)), rect(.066, .096, .012), .0008, 'gloss', S.PIANO, name='shifter')
    rows, m = [], S.pick(4, 9, 41)
    for i in range(m):
        t = i / (m - 1); k = 1 - .66 * t ** .72; fold_ = (.0026 * math.cos(t * 6 * TAU) if best() else 0) * (1 - t * .5); rows.append([(M @ Vector((x * (.0295 * k + fold_) , y * (.0445 * k + fold_) - .013 * t, -.004 + .034 * t ** 1.15 + fold_ * .4)))[:] for x, y in zip(X, Y)])
    towards(grid(np.array(rows), 'leather', 0x232324, wrap=True, name='gaiter', smooth=75), M @ Vector((0, 0, .5)))
    if best():
        for sx, sy in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
            j = int(np.argmin(np.abs(X - sx * .86) + np.abs(Y - sy * .86))); q = np.array([r[j] for r in rows[2:-3]]); o = q - np.array(M.to_translation()); stitch(q + .0004 * o / np.linalg.norm(o, axis=1)[:, None], o * [1, .3, 1], 0x5a1014, pitch=.0042, ln=.003)
    K = M @ Matrix.Translation((0, -.013, .024)) @ Matrix.Rotation(-.20, 4, 'X')  # leaning forward: the neck shows its back to the driver
    P3 = lambda x, y, z: (K @ Vector((x, y, z)))[:]
    # neck: two bright legs that open upwards, a step between their feet, the dark window under the head; one looks in between them
    for sg in (-1, 1):
        q = spline([(sg * .0125, .0, -.004), (sg * .0140, .0, .016), (sg * .0185, .001, .040), (sg * .0262, .002, .064)], S.pick(1, 3, 6)); sweep([P3(*p) for p in q], rounded([(-.0125, -.0036), (.0125, -.0036), (.0125, .0036), (-.0125, .0036)], .0016, S.pick(1, 1, 3)), 'metal', 0xdfe2e7, up=(K.to_3x3() @ Vector((sg, 0, 0)))[:], scale=lambda t: (1 + .25 * t, 1 + .30 * t), name='shifter')
    F = K @ frame((0, 0, 0), (1, 0, 0), (0, 0, 1))        # x right, y up the neck, z to the driver
    G = lambda x, y, z: F @ Matrix.Translation((x, y, z))
    key(G(0, 0, .0010), [(-.0120, .000), (.0120, .000), (.0150, .031), (-.0150, .031)], .0012, 'metal', 0x8b9099, .0004, name='shifter')                       # the floor of the hollow
    key(G(0, 0, .0010), [(-.0118, -.002), (.0118, -.002), (.0126, .0095), (-.0126, .0095)], .0118, 'metal', 0xdfe2e7, .0012, name='shifter')              # the step
    key(G(0, 0, .0020), [(-.0152, .0290), (.0152, .0290), (.0225, .0600), (-.0225, .0600)], .0118, 'gloss', 0x0a0b0e, .0006, name='shifter'); word('D', .0135, G(0, .0395, .0140), 'glow', WHITE, least=1)
    # head: a block with cut corners. Half of its section, and how it closes at the ends
    nn = S.pick(14, 28, 72); half = [(.0215, .0203), (.0345, .0085), (.0362, -.0005), (.0300, -.0120), (.0205, -.0172)]; sec = even(rounded([*half, *[(-x, z) for x, z in half[::-1]]], [.007, .006, .006, .006, .004] + [.004, .006, .006, .006, .007], 5), .0002, True)
    i = np.linspace(0, len(sec), nn, endpoint=False).astype(int); sec = sec[i]; o = int(np.argmin(np.abs(sec[:, 0]) - (sec[:, 1] > 0))); sec = np.roll(sec, -o, 0)      # begins on top, in the middle
    st = np.array([(-.0480, .30, .12, -.0060), (-.0474, .44, .34, -.0050), (-.0452, .56, .55, -.0035), (-.0330, .80, .84, -.0008), (-.0200, .97, .97, 0), (-.0050, 1, 1, 0), (.0120, 1, 1, 0), (.0270, .93, .94, -.0010), (.0400, .76, .76, -.0030), (.0452, .62, .55, -.0045), (.0476, .46, .30, -.0055), (.0482, .30, .12, -.0060)])
    d = np.concatenate([[0], np.cumsum(np.hypot(np.diff(st[:, 0]), np.diff(st[:, 2]) * .020))]); L = d[-1]; st = np.stack([np.interp(np.linspace(0, L, S.pick(7, 15, 49)), d, st[:, k]) for k in range(4)], 1)
    R = np.array([[P3(x * w, y + .004, .0835 + dz + z * h) for x, z in sec] for y, w, h, dz in st]); bodied(grid(R, 'leather', PUNCHED, wrap=True, name='grip', smooth=32))
    for e in (R[0], R[-1]): bodied(tris(np.concatenate([e, e.mean(0)[None]]), [(k, (k + 1) % nn, nn) for k in range(nn)], 'leather', PUNCHED, name='grip', smooth=55), R.reshape(-1, 3).mean(0))
    # the holes, over the top and down both sides
    k = nn // 3; J = np.arange(-k, k + 1) % nn; T = R[:, J]; arc_ = np.linalg.norm(np.diff(T[len(T) // 2], axis=0), axis=1).sum(); c = Cloth(np.linspace(0, arc_, len(J)), np.linspace(0, L, len(T)), T, K @ Vector((0, 0, .5)))
    dots(c, [(.002, .002), (arc_ - .002, .002), (arc_ - .002, L - .002), (.002, L - .002)], .0044, .00085, 0x050506, .0010, .00018, coarse=(.0066, .0011, 4), clear=.0001)
    # the release: a bright block in the corner towards the driver's knee, with a dark key in it
    B = K @ frame((-.0315, .0215, .0840), (-.10, 1, 0), (.12, 0, 1)); o = rounded([(-.0185, -.0125), (.0160, -.0115), (.0160, .0095), (-.0100, .0120), (-.0185, .0045)], .003, S.pick(1, 2, 4)); B = B if (B.to_3x3() @ Vector((0, 0, 1))).dot(K.to_3x3() @ Vector((-1, 0, 0))) > 0 else B @ Matrix.Rotation(PI, 4, 'Y')
    key(B @ Matrix.Translation((0, 0, -.0040)), o, .0088, 'metal', 0xdfe2e7, .0014, name='shifter'); key(B @ Matrix.Translation((0, -.0008, .0046)), inset(o, .0034) if S.LEVEL else o, .0014, 'gloss', 0x16171b, .0005, name='shifter')
    tube([P3(x, y, z) for x, y, z in [(-.0262, -.0165, .0668), (-.0150, -.0215, .0650), (0, -.0230, .0642), (.0150, -.0215, .0650), (.0262, -.0165, .0668)]], .0017, 'metal', 0xdfe2e7, n=S.pick(4, 5, 9), name='shifter')   # the collar under the leather


def gate(at):
    """The strip beside the lever with the letters of the gears."""
    key(at(-.0745, .112, .0002), rect(.026, .098, .006), .0018, name='gate'); ring(at(0, 0, .0022), rounded([(-.0895, .0605), (.0105, .0605), (.0105, .1635), (-.0895, .1635)], .012, S.pick(2, 3, 6)), .0022, 'metal', S.ALU, name='gate')
    for i, (ch, lit) in enumerate((('P', 0), ('R', 0), ('N', 0), ('D/S', 1))): word(ch, .0112 if len(ch) == 1 else .0090, at(-.0745, .148 - i * .0195, .0020), 'glow', 0xff3a34 if lit else WHITE, least=1)
    for sg in (1, -1): strokes(at(-.0745, .112 + sg * -.0385 - .002, .0020) if sg < 0 else at(-.0745, .0665, .0020), [[(-1.5, sg * .6), (0, sg * -.9), (1.5, sg * .6)]] if sg > 0 else [], .0005) if sg > 0 else None


def control(at):
    """The rotary control with its touch surface and the keys round it, and the parking brake behind."""
    out = [(-.0855, .040), (.0855, .040), (.0855, -.060), (.0700, -.176), (-.0700, -.176), (-.0855, -.060)]; o = rounded(out, [.008, .008, .05, .016, .016, .05], 7); key(at(0, 0, .0002), o, .0026, 'trim', 0x2a2a2c, .0009, name='control panel'); ring(at(0, 0, .0016), o, .0014, n=9, name='control panel')
    ring(at(0, 0, .0030), inset(o, .0050), .0004, 'gloss', 0x2a2c33, n=5, name='control panel')
    z = .0028; C = at(0, -.028, z); n = S.pick(18, 40, 160)
    lathe([(.0385, .0), (.0385, .0008), (.0372, .0014), (.0340, .0010)], S.pick(16, 32, 72), 'gloss', 0x1d1e24, C, name='rotary'); lathe([(.0338, .0004), (.0338, .0020)], S.pick(16, 32, 72), 'glow', 0x7a1015, C, name='rotary')
    lathe([(.0318, .0010), (.0318, .0032), (.0312, .0040)], S.pick(16, 32, 90), 'metal', S.TITAN, C, name='rotary'); lathe([(.0310, .0040), (.0312, .0048), (.0312, .0138), (.0306, .0146)], n, 'metal', S.ALU, C, shape=(lambda a: 1 + .013 * abs(math.sin(a * 40)) ** .6) if best() else None, smooth=16, name='rotary')
    lathe([(.0306, .0146), (.0298, .0164), (.0282, .0172), (.0272, .0168)], S.pick(16, 32, 90), 'metal', 0xe2e5ea, C, name='rotary'); lathe([(.0272, .0168), (.0266, .0160), (.018, .0152), (0, .0149)], S.pick(16, 32, 72), 'gloss', 0x101115, C, name='rotary')
    if best(): lathe([(.0236, .0159), (.0233, .0160), (.0230, .0159)], 60, 'metal', 0x3c3e46, C, name='rotary'); strokes(C @ Matrix.Translation((0, 0, .0154)), [[(-3, -1.4), (-3, 1.4), (0, -1.4), (3, 1.4), (3, -1.4)]], .0005, 0x555862, 1.0)
    # bright wings each side of the drum, MENU and BACK keys behind it
    for sg in (-1, 1):
        w = [(math.cos(t) * r, math.sin(t) * r) for r, ts in ((.0400, wide(-.10, -.92, S.pick(4, 8, 18))), (.0510, wide(-.92, -.30, S.pick(4, 8, 18)))) for t in ts]; w = [(x * sg, y) for x, y in w]; w = w if sg < 0 else w[::-1]; key(C, w[::-1] if sg < 0 else w[::-1], .0040, 'metal', S.ALU, .0009, name='control keys')
        ks = [(math.cos(t) * r, math.sin(t) * r) for r, ts in ((.0402, wide(-.96, -1.53, S.pick(3, 6, 14))), (.0590, wide(-1.53, -1.06, S.pick(3, 6, 14)))) for t in ts]; ks = [(x * sg, y) for x, y in ks]; key(C, ks, .0042, 'trim', 0x202228, .0009, name='control keys')
        T = C @ Matrix.Translation((sg * .0180, -.0465, .0042)); word('MENU' if sg < 0 else 'BACK', .0050, T @ Matrix.Rotation(sg * .36, 4, 'Z')); 
        if sg > 0: sign(T @ Matrix.Translation((.004, .0062, 0)) @ Matrix.Rotation(.36, 4, 'Z'), 'back', .7)
        # rockers: a bright bar standing in a dished pocket, with its two words
        R = at(sg * .0600, .017, z) @ Matrix.Rotation(sg * -.34, 4, 'Z'); key(R @ Matrix.Translation((0, 0, -.0006)), rect(.037, .0150, .0055, n=6), .0012, 'trim', 0x0c0d10, name='rockers'); key(R, rect(.0300, .0052, .0022, n=6), .0068, 'metal', 0xd9dce2, .0016, name='rockers'); key(R, rect(.0312, .0082, .0032, n=6), .0024, 'gloss', S.PIANO, .0006, name='rockers')
        for i, t in enumerate(('NAV', 'TEL') if sg < 0 else ('RADIO', 'MEDIA')): word(t, .0043, R @ Matrix.Translation(((i * 2 - 1) * .0095, -.0118, .0006)))
        for i in range(2): key(at(sg * (.0690 - i * .001), -.020 - i * .0165, z), rect(.0170, .0135, .003, n=5), .0020, 'trim', 0x202228, .0007, name='control keys'); strokes(at(sg * (.0690 - i * .001), -.020 - i * .0165, z + .0021), [[(-2.2, 0), (2.2, 0)], *([[(0, -2.2), (0, 2.2)]] if (sg > 0) == (i > 0) else [])], .0006)
    # a bright line across, then parking brake, hold and drive select
    q = spline([(-.076, -.098), (-.035, -.1055), (.035, -.1055), (.076, -.098)], S.pick(2, 5, 10)); tube([(at(x, y, z + .0006)).to_translation()[:] for x, y in q], .0011, 'metal', S.STEEL, n=S.pick(4, 5, 8), name='control panel')
    for i, (x, w, nm) in enumerate(((-.0445, .036, 'park'), (-.0045, .036, 'hold'), (.0390, .042, None))):
        o = rect(w, .0300, .0035, n=5); T = at(x, -.1300, z); key(T, o, .0046, 'trim', 0x202228, .0011, name='brake keys')
        if nm: sign(T @ Matrix.Translation((0, -.002, .0047)), nm, 1.25, 0xff4038 if i == 0 else WHITE, .0006); key(T @ Matrix.Translation((0, .0100, .0040)), rect(.0125, .0016, .0004, n=2), .0009, 'glow', 0xff2a22 if i == 0 else 0x3a3c42, .0002, name='brake keys')
        else: word('drive', .0062, T @ Matrix.Translation((0, .0046, .0046))); word('select', .0062, T @ Matrix.Translation((0, -.0036, .0046)))
    for x in (-.0245, .0165): box((0, 0, 0), (.0008, .026, .0030), 'metal', S.ALU, r=.0002, seg=1, M=at(x, -.1300, z + .0010), name='brake keys')
    if best():
        f = [(-.052, -.1560), (-.047, -.1560), (-.044, -.1500), (-.049, -.1500)]; key(at(.036, -.0055, z), [(x, y) for x, y in f], .0006, 'glow', 0xc01018, 0, name='letters'); word('performance', .0066, at(.012, -.1590, z), 'metal', 0xc9ccd3, depth=.0004); word('R8', .0085, at(-.0235, -.1588, z), 'metal', 0xe6e8ec, depth=.0005, shear=.18)


def rest_cloth():
    """The armrest's skin: u across (over both edges), v along z from its rounded front to the rear."""
    U = [0, .085, .108, .124, .144, .176]; X = [0, .085, .107, .117, .1195, .1195]; Y = [.0765, .0745, .0700, .0560, .0370, .0040]
    q = pch(U, np.stack([X, Y], 1)); us = wide(-.176, .176, 141); v = wide(-.425, -.015, 90); P = []
    for z in v:
        t = np.clip((z + .052) / .037, 0, 1); k = math.sqrt(max(0, 1 - t ** 2.3 * .985)); w = q(np.abs(us)); h = w[:, 1] * (.03 + .97 * k); x = w[:, 0] * np.sign(us) * (1 - .05 * t ** 2); P.append(np.stack([x, .553 + h, z + .010 * (1 - (x / .12) ** 2) * t], 1))
    return Cloth(us, v, np.array(P), (0, 3, 0))


def armrest():
    c = rest_cloth(); red = dict(col=S.RED)
    pad = rounded([(-.079, -.405), (.079, -.405), (.079, -.080), (-.079, -.080)], [.010, .010, .030, .030], 8); o = [(-.174, -.424), (.174, -.424), (.174, -.016), (-.174, -.016)]
    fn, ex = folds([[(-.05, -.20), (-.01, -.206), (.05, -.199)], [(-.055, -.27), (0, -.264), (.045, -.272)]], .0006, .004) if best() else (None, None)
    c.pane(o, 'leather', LEATHER, res=.011, edge=.004, sink=.0016, holes=[inset(pad, -.0012)], name='armrest'); c.pane(pad, 'leather', 0x3a3a3b, res=.012, edge=.008, sink=.0034, puff=.0050, lift=.0006, fn=fn, extra=ex, name='armrest'); c.pipe(inset(pad, -.0006), .0014, 'soft', 0x0e0f12, -.0022, closed=True, name='seam')
    c.sew(inset(pad, .0085), closed=True, lift=.0020, **red)
    for sg in (1, -1):
        c.pipe([(sg * .1235, -.42), (sg * .1235, -.030)], .0011, 'soft', DARK, -.0006, name='seam'); c.twin([(sg * .1235, -.42), (sg * .1235, -.034)], .0048, **red)
        # the bright blade that opens the cup holders, with a red light behind it
        a = [(sg * .1205, .5750, -.034), (sg * .1255, .5690, -.060), (sg * .1275, .5640, -.095), (sg * .1255, .5620, -.128), (sg * .1215, .5630, -.150)]; sweep(spline(a, S.pick(2, 4, 9)), rounded([(-.0012, -.008), (.0012, -.008), (.0018, .008), (-.0010, .008)], .0006, 2), 'metal', S.ALU, up=(0, 1, 0), scale=lambda t: (1, .35 + .75 * math.sin(PI * min(1, t * .85 + .12))), name='armrest blade')
        if S.LEVEL: tube(spline([(sg * .1240, .5595, -.075), (sg * .1262, .5550, -.105), (sg * .1238, .5545, -.135)], 5), .0009, 'glow', 0xb01018, n=5, name='armrest blade')
    box((0, .50, -.225), (.222, .115, .40), 'soft', SATIN, r=.010, seg=2, name='armrest')
    if best():
        with gather() as b: emblem(.017, .0008, 'leather', 0x4a4c55)
        for p in b: c.lay(p, (0, -.350), lift=.0056, flip=True)


def cups():
    """Behind the armrest: two cup holders with rubber fingers under a sliding lid that is half open."""
    M = over(0, .578, -.512); o = rect(.222, .172, .018, n=6); r = .0365; holes = [arc(sg * .047, -.004, r, 0, TAU, S.pick(12, 24, 60) + 1)[:-1] for sg in (-1, 1)]; plate(o, .006, 'gloss', S.PIANO, M @ Matrix.Translation((0, 0, -.006)), r=.0015, holes=[h[::-1] for h in holes], seg=S.pick(1, 2, 3), name='cup holder'); box((0, .52, -.512), (.216, .105, .166), 'soft', SATIN, r=.008, seg=1, name='cup holder')
    for sg in (-1, 1):
        C = M @ Matrix.Translation((sg * .047, -.004, 0)); n = S.pick(12, 24, 60); lathe([(r * 1.07, .0002), (r * 1.06, .0016), (r * 1.0, .0020), (r * .97, .0008), (r * .96, -.004)], n, 'metal', S.ALU, C, name='cup holder'); lathe([(r * .97, -.003), (r * .93, -.052), (0, -.054)], n, 'trim', 0x101115, C, name='cup holder'); lathe([(r * .95, -.0065), (r * .945, -.0085)], n, 'glow', 0x7a1015, C, name='cup holder')
        for i in range(S.pick(0, 0, 3)): a = i * TAU / 3 + .5; box((0, 0, 0), (.013, .012, .016), 'soft', 0x22242a, r=.003, seg=2, M=C @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((r * .93, 0, -.018)), name='cup holder')
        if best(): lathe([(r * .80, -.0535), (r * .78, -.0520), (r * .60, -.0520), (r * .58, -.0535)], 40, 'soft', 0x2a2c32, C, name='cup holder')
    for i in range(S.pick(1, 4, 8)): w = .042 / S.pick(1, 4, 8); box((0, 0, 0), (.198, w * .86, .004), 'gloss', 0x1a1b20, r=.0012, seg=2, M=M @ Matrix.Translation((0, .082 - .021 - .021 + (i + .5) * w, .0035)), name='cup lid')
    box((0, 0, 0), (.070, .0045, .0030), 'metal', S.ALU, r=.001, seg=2, M=M @ Matrix.Translation((0, .0425, .0062)), name='cup lid')


# ------------------------------------------------------------------------------------------------ doors
# Drawn for the car's left (x > 0): u is z, v the height, and past the belt line v runs over the top towards the glass.

ARC = pchip([-.60, -.30, 0, .20, .40, .56, .80, 1.36], [.698, .733, .748, .743, .724, .704, .694, .692])      # the seam under the padded top
FIELD = [(-.262, .580), (-.246, .648), (-.16, .694), (.02, .714), (.24, .702), (.41, .672), (.460, .640), (.435, .580)]   # the quilted insert
GRILL = [(-.040, .592), (.002, .650), (.12, .686), (.26, .686), (.38, .658), (.402, .634), (.378, .592)]                 # ribbed panel round the handle
HAND = [(.106, .604), (.126, .648), (.180, .669), (.250, .669), (.265, .656), (.238, .612), (.216, .600)]                # the bowl of the handle


def bulge(z, y):
    """How far the door stands into the cabin."""
    front = 1 - ease((z - .46) / .12); roll = ease((y - ARC(z)) / .030)
    return .004 + front * (.018 * roll * (1 - .55 * ease((y - .775) / .04)) + .004) + .010 * np.exp(-((y - .57) / .06) ** 2) * front + .012 * ease((.50 - y) / .06) - .006 * ease((.33 - y) / .10)


def door_cloth():
    u, v = wide(-.60, 1.36, 260), wide(.165, .875, 150); r = .020; vb = S.BELT - r; Z, Y = np.meshgrid(u, np.minimum(v, vb)); x = S.XIN - bulge(Z, Y); o = np.maximum(v - vb, 0); a = np.minimum(o / r, PI / 2)
    x = x + (r * (1 - np.cos(a)) + np.maximum(o - r * PI / 2, 0))[:, None]; y = np.where(v > vb, vb + r * np.sin(a), v)[:, None] * np.ones((1, len(u))); return Cloth(u, v, np.stack([x, y, Z], 2), (0, .9, .1))


def armrest_cloth(z0, z1):
    """The floating armrest: u across (door, top, crest, underside), v along z."""
    W = pchip([-.295, -.25, -.17, -.02, .10, .22], [.026, .058, .080, .090, .090, .088]); y0 = pchip([-.295, -.1, .10, .22], [.550, .555, .561, .566]); T = pchip([-.295, -.15, .22], [.55, .9, 1.0])
    U = [0, .055, .072, .086, .101, .120, .165]; v = wide(z0, z1, 90); u = wide(0, .165, 60); P = []
    for z in v:
        w, k = float(W(z)), float(T(z)); q = pch(U, np.array([(0, .000), (w - .026, .003), (w - .010, -.0005), (w, -.012), (w - .003, -.028), (w - .022, -.043), (.004, -.066)]) * [1, 1])(u); P.append(np.stack([S.XIN - .010 - q[:, 0], y0(z) + q[:, 1] * np.where(q[:, 1] < 0, k, 1), np.full(len(u), z)], 1))
    return Cloth(u, v, np.array(P), (.2, 1.3, 0))


def door(sx):
    """sx: 1 the driver's door, -1 the passenger's."""
    mine, flip, red = sx > 0, sx < 0, dict(col=S.RED)
    with gather() as g:
        d = door_cloth(); zs = lambda a, b, n: wide(a, b, S.pick(max(4, n // 4), n // 2, n))
        arc_ = [(z, float(ARC(z))) for z in zs(-.298, .60, 33)]; fld, grl, hnd = (rounded(o, r, S.pick(2, 4, 7)) for o, r in ((FIELD, .045), (GRILL, .035), (HAND, .020)))
        # -- padded top with its felled seam, and the band below it that runs on from the dashboard
        top = [(z, v + .0012) for z, v in arc_] + [(.60, .872), (-.298, .872)]; d.pane(top, 'leather', DOOR, res=.014, edge=.005, sink=.0024, name='door top'); d.band(.585, 1.24, .60, .872, 5, S.pick(6, 10, 20), 'leather', DOOR, -.0026, name='door top')
        d.pipe(arc_, .0014, 'soft', DARK, -.0014, name='seam'); d.twin(arc_, .0055, **red)
        band = [(z, v - .0012) for z, v in arc_] + [(.60, .50), (-.298, .50)]; d.pane(band, 'leather', DOOR, res=.015, edge=.005, sink=.0022, holes=[fld], name='door band'); d.sew(inset(fld, -.0055), closed=True, **red)
        d.pane(inset(fld, .0008), 'soft', FELT, res=.012, edge=.006, sink=.0030, puff=.0025, holes=[grl], name='door cloth'); d.pipe(fld, .0012, 'soft', DARK, -.0018, closed=True, name='seam')
        o = inset(fld, .0008)
        if S.LEVEL: d.pipe([p for p in fld if p[1] > .640 or p[0] > .47], .0011, 'glow', 0xff2a30, .0006, n=5, name='ambient light')
        grille(d, grl, hnd, flip); handle(d, hnd); plaque(d, flip)
        # -- lower door: a pocket whose lip is stitched, and the big speaker
        lower(d, mine, flip)
        a = armrest_cloth(-.292, .20); ends = (-.291, .198)
        hole = rounded([(.012, .020), (.058, .020), (.058, .128), (.012, .128)] if mine else [(.014, .085), (.052, .085), (.052, .160), (.014, .160)], .010, 5)
        a.pane([(.0, ends[0]), (.0775, ends[0]), (.0775, ends[1]), (.0, ends[1])], 'leather', DOOR, res=.011, edge=.005, sink=.0022, puff=.0015, holes=[hole], name='door armrest'); a.pane([(.0790, ends[0]), (.164, ends[0]), (.164, ends[1]), (.0790, ends[1])], 'leather', DOOR, res=.012, edge=.004, sink=.0020, name='door armrest')
        seam = [(.0782, ends[0]), (.0782, ends[1])]; a.pipe(seam, .0012, 'soft', DARK, -.0012, name='seam'); a.twin(seam, .0050, **red)
        a.pipe(inset(hole, -.001), .0014, 'metal', S.ALU, .0002, closed=True, step=.004, name='armrest tray'); A, B = a.at(hole, -.001)[0], a.at(inset(hole, .002) if len(inset(hole, .002)) == len(hole) else hole, -.026 if mine else -.004)[0]
        towards(grid(np.stack([np.r_[A, A[:1]], np.r_[B, B[:1]]]), 'gloss' if mine else 'carbon', S.PIANO if mine else 0xffffff, name='armrest tray'), A.mean(0) + (0, .01, 0)); a.pane(hole, 'soft' if mine else 'carbon', 0x15161a if mine else 0xffffff, res=.02, edge=0, lift=-.026 if mine else -.004, name='armrest tray')
        if not mine: P, N = a.at([(.033, .124)], -.0038); switch(frame(P[0], (0, 0, 1), np.cross(N[0], (0, 0, 1))) @ Matrix.Rotation(-PI / 2, 4, 'Z'), flip)
        if S.LEVEL: a.pipe([(.150, -.27), (.150, .195)], .0010, 'glow', 0xff2a30, .0004, n=5, name='ambient light')
        (pod if mine else pull)(d, flip); sail(); sill(flip)
        # -- rubber where the glass goes down
        tube([(S.XIN + .046, S.BELT + .003, z) for z in zs(-.298, 1.17, 24)], .0055, 'soft', 0x0e0f12, n=S.pick(4, 6, 10), name='window seal'); sweep([(S.XIN + .034, S.BELT + .0005, z) for z in zs(-.298, 1.17, 20)], [(-.003, 0), (.003, 0), (.0015, .0030), (-.0015, .0030)], 'gloss', S.PIANO, up=(0, 1, 0), name='window seal')
        lathe([(.0050, 0), (.0046, .0045), (.0030, .0062), (0, .0064)], S.pick(8, 12, 24), 'gloss', S.PIANO, Matrix.Translation((S.XIN + .016, S.BELT, -.245)) @ Matrix.Rotation(-PI / 2, 4, 'X'), name='lock pin'); lathe([(.0016, .0063), (0, .0066)], 10, 'glow', 0xff2a22, Matrix.Translation((S.XIN + .016, S.BELT, -.245)) @ Matrix.Rotation(-PI / 2, 4, 'X'), name='lock pin')
    if flip: m = g.mirror(); [Part.all.remove(p) for p in g]; return m
    return g


def grille(d, grl, hnd, flip):
    """Fine ribs across the insert with a round speaker showing through them."""
    d.pane(grl, 'trim', 0x0b0c0f, res=.03, edge=0, lift=-.0060, holes=[hnd], name='door ribs'); ring_ = [(-.0030, -.007), (-.0028, .0004), (-.0008, .0016), (.0018, .0006), (.0024, -.003)]; d.rib(grl, ring_, 'gloss', 0x15161b, closed=True, step=.006, name='door ribs')
    c, r = (.034, .634), .0290
    if S.LEVEL: d.pipe(arc(*c, r, n=48)[:-1], .0016, 'metal', S.TITAN, -.0040, closed=True, name='tweeter'); sieve(lambda q, z: d.at(q, z - .0052)[0], arc(*c, r - .001, n=40)[:-1], .0036, .0012, 'metal', 0x6b6e78, name='tweeter')
    L, H = np.asarray(grl), np.asarray(hnd); step = S.pick(.020, .010, .0050)
    for y in np.arange(L[:, 1].min() + step * .7, L[:, 1].max(), step):
        p = np.stack([np.arange(L[:, 0].min(), L[:, 0].max(), .002), np.zeros(1)[0] * np.arange(L[:, 0].min(), L[:, 0].max(), .002) + y], 1); p[:, 1] += .010 * ((p[:, 0] - .23) / .2) ** 2 * -1 + .003; ok = within(L, p) & ~within(H, p); e = np.flatnonzero(np.diff(np.r_[0, ok.astype(int), 0]))
        for a, b in zip(e[::2], e[1::2]):
            if b - a < 5: continue
            P, N = d.at(even(p[a:b], S.pick(.05, .03, .012)), -.0010); w = step * .30; sweep(P, [(-w, -.0045), (-w * .75, .0002), (0, .0011), (w * .75, .0002), (w, -.0045)] if best() else [(-w, -.0045), (0, .0011), (w, -.0045)], 'trim', 0x23252b, up=N, smooth=60, name='door ribs')


def handle(d, hnd):
    """The aluminium handle: a bright loop round a deep bowl, with the lever inside it."""
    L = np.asarray(hnd); mid = L.mean(0); A = d.at(L, .0006)[0]; rows = [A] + [d.at(mid + (L - mid) * k, -h)[0] for k, h in ((.97, .006), (.90, .015), (.72, .022), (.35, .025), (.02, .0255))]
    R = np.array(rows); towards(grid(np.concatenate([R, R[:, :1]], 1), 'carbon', 0xffffff, name='door handle', smooth=70), d.at([mid], .3)[0][0])
    # the loop you pull: thin at the top and the rear, a broad polished arm at the front
    q = even(L, S.pick(.022, .014, .0036), True); f = (q[:, 0] - q[:, 0].min()) / np.ptp(q[:, 0]); low = 1 - (q[:, 1] - q[:, 1].min()) / np.ptp(q[:, 1]); k = .62 + 1.25 * np.clip(f * 1.25 - .25, 0, 1) ** 1.4 * (.45 + .55 * low) + .40 * low * (1 - f) ** .5; k = np.convolve(np.r_[k[-6:], k, k[:6]], np.ones(7) / 7, 'same')[6:-6]
    P, N = d.at(inset(q, .0012) if len(inset(q, .0012)) == len(q) else q, .0024); sg = -1 if within(L, q[:1] + (q[1] - q[0])[None, ::-1] * (-1, 1))[0] else 1
    sweep(P, [(-.0040 * sg, -.007), (-.0050 * sg, .0006), (-.0036 * sg, .0040), (0, .0056), (.0030 * sg, .0044), (.0044 * sg, .0010), (.0040 * sg, -.007)], 'metal', 0xdadde3, closed=True, up=N, scale=lambda t: (k[int(round(t * (len(k) - 1)))], .8 + .25 * k[int(round(t * (len(k) - 1)))]), smooth=60, name='door handle')
    # where the fingers go: a shaped tongue of dark metal at the back of the bowl
    st = [(.238, .648, .0050, -.013), (.222, .640, .0105, -.010), (.198, .634, .0140, -.0085), (.172, .630, .0130, -.0095), (.150, .627, .0070, -.0125)]; m = S.pick(8, 12, 22); G = spline(np.array(st), S.pick(1, 3, 6)); rows = []
    for z, y, w, h in G: a = np.arange(m) * TAU / m; rows.append(d.at(np.stack([z + 0 * a, y + np.cos(a) * w], 1), h + np.sin(a) * .0026 - .0030 * np.cos(a) ** 2)[0])
    outward(grid(np.array(rows), 'metal', S.TITAN, wrap=True, name='door handle', smooth=60))
    if best(): d.pipe(inset(hnd, -.0030), .0008, 'gloss', S.PIANO, .0006, closed=True, step=.005, name='door handle')
    # lock and unlock keys in front of it
    for i, nm in enumerate(('lock', 'open')):
        o = rounded([(-.0085, -.0070), (.0085, -.0070), (.0085, .0070), (-.0085, .0070)], .0020, 4); at_ = (.296 + i * .0195, .634 - i * .002)
        d.lay(plate([(x * 1.12, y * 1.14) for x, y in o], .0020, 'gloss', S.PIANO, r=.0005, name='door keys'), at_, lift=-.0010); d.lay(key(Matrix.Identity(4), o, .0030, 'trim', 0x202228, .0008, name='door keys'), at_, lift=0)
        if best(): p = sign(Matrix.Identity(4), nm, 1.1); d.lay(p, at_, lift=.0032)


def plaque(d, flip):
    """A little plate on the quilting: a red flash and the maker's sporting name."""
    if not S.LEVEL: return
    c = (-.150, .634); s = -1 if flip else 1; d.lay(plate(rect(.086, .0150, .0022), .0016, 'metal', 0xc9ccd3, r=.0005, name='plaque'), c, lift=.0040); d.lay(plate(rect(.082, .0112, .0014), .0004, 'gloss', 0x101115, r=0, name='plaque'), c, lift=.0057)
    if best(): d.lay(plate([(-.0385, -.0056), (-.0300, -.0056), (-.0255, .0056), (-.0340, .0056)], .0006, 'gloss', 0xc01220, name='plaque'), c, flip=flip, lift=.0060); d.lay(text('VORSA SPORT', .0082, .0006, 'metal', 0xe4e7ec, shear=.16, res=3, space=1.06), (c[0] + s * .0070, c[1]), flip=flip, lift=.0064)


SPEAK = [(.300, .215), (.560, .200), (.590, .330), (.588, .4600), (.500, .4640), (.400, .4300), (.318, .3500)]             # the ribbed cover of the big speaker


def ribs(d, L, step, hole=None, lift=-.0010):
    """Fine level ribs that fill an outline."""
    L = np.asarray(L); w = step * .30
    for y in np.arange(L[:, 1].min() + step * .7, L[:, 1].max(), step):
        x = np.arange(L[:, 0].min(), L[:, 0].max(), .002); p = np.stack([x, 0 * x + y], 1); ok = within(L, p); e = np.flatnonzero(np.diff(np.r_[0, ok.astype(int), 0]))
        for a, b in zip(e[::2], e[1::2]):
            if b - a > 5: P, N = d.at(even(p[a:b], S.pick(.06, .04, .014)), lift); sweep(P, [(-w, -.0045), (-w * .75, .0002), (0, .0011), (w * .75, .0002), (w, -.0045)] if best() else [(-w, -.0045), (0, .0011), (w, -.0045)], 'trim', 0x28282a, up=N, smooth=60, name='door ribs')


def lower(d, mine, flip):
    """The lower door: a pocket whose lip is stitched, and the big speaker behind ribs, under its bright, lit blade."""
    red = dict(col=S.RED); w = rounded(SPEAK, [.012, .012, .02, .008, .03, .05, .03], S.pick(2, 4, 7))
    d.pane([(-.298, .168), (.60, .168), (.60, .4985), (-.298, .4985)], 'soft', SATIN, res=.030, edge=0, holes=[w], name='door card'); d.band(.585, 1.36, .168, .625, 6, 6, 'soft', PILE, -.001, name='door card'); d.pipe([(-.298, .4992), (.60, .4992)], .0016, 'gloss', S.PIANO, name='seam')
    # pocket: a panel standing off the door, its upper edge bound and stitched
    zs = wide(-.285, .235, S.pick(8, 16, 30)); y1 = lambda z: .438 - .020 * ((z + .03) / .28) ** 2; off = lambda z: .034 * float(ease((z + .33) / .10) * ease((.275 - z) / .10)); m = S.pick(4, 7, 14); P = np.array([[(S.XIN - float(bulge(z, .40)) - off(z) * (.35 + .65 * math.sin(t * PI / 2)) - .001, .225 + (y1(z) - .225) * t, z) for z in zs] for t in wide(0, 1, m)]); c = Cloth(zs, wide(0, .20, m), P, (0, .6, 0))
    o = [(-.284, .001), (.234, .001), (.234, .199), (-.284, .199)]; c.pane(o, 'leather', DOOR, res=.016, edge=.004, sink=.0015, name='door pocket'); e = P[-1]; tube(e, .0032, 'leather', DARK, n=S.pick(5, 7, 12), name='door pocket'); c.sew([(-.280, .190), (.230, .190)], **red)
    inner = np.stack([e + (.004, -.002, 0), e * [0, 1, 1] + [S.XIN - .014, -.09, 0]]); towards(grid(inner, 'soft', 0x101115, name='door pocket'), (0, 1.4, -.08)); Part.all[-1].F = [f[::-1] for f in Part.all[-1].F]
    # -- the speaker
    d.pane(w, 'trim', 0x0e0e10, res=.03, edge=0, lift=-.0060, name='speaker'); d.rib(w, [(-.0030, -.007), (-.0028, .0004), (-.0008, .0016), (.0018, .0006), (.0024, -.003)], 'gloss', 0x1a1a1c, closed=True, step=.006, name='speaker'); ribs(d, w, S.pick(.034, .0125, .0056))
    b = even(spline([(.306, .300), (.330, .372), (.402, .4335), (.498, .4690), (.590, .4760)], S.pick(3, 6, 14)), S.pick(.05, .02, .006)); P, N = d.at(b, .0030); n = len(P)
    sweep(P, rounded([(-.0095, -.0050), (.0095, -.0050), (.0085, .0030), (-.0095, .0014)], .0012, S.pick(1, 2, 3)), 'metal', 0xe2e5ea, up=N, scale=lambda t: (.12 + .88 * math.sin(PI * min(1, t * .8 + .12)) ** .8, 1), smooth=45, name='speaker blade')
    P, N = d.at(even(b[max(1, n // 7): -max(1, n // 9)] + (.0070, -.0125), S.pick(.05, .02, .008)), .0012); tube(P, .0013, 'glow', 0xff2a30, n=S.pick(4, 5, 7), name='speaker light')
    if best(): d.lay(text('VORSA SOUND', .0088, .0004, 'metal', 0xc9ccd3, res=2, space=1.25), (.505, .4500), flip=flip, lift=.0034)
    # -- the strut that carries the armrest runs down past it
    q = spline([(S.XIN - .066, .520, .172), (S.XIN - .056, .490, .214), (S.XIN - .040, .430, .248), (S.XIN - .026, .330, .266), (S.XIN - .018, .205, .262)], S.pick(2, 4, 8)); sweep(q, rounded([(-.024, -.014), (.018, -.014), (.012, .012), (-.018, .012)], .009, S.pick(1, 2, 4)), 'leather', DOOR, up=(-1, 0, 0), smooth=60, name='door strut')


def switch(M, flip, tag='window'):
    """A window switch: a rocker with a bright lip in a dark surround."""
    key(M, rect(.0205, .0290, .0025), .0014, 'gloss', S.PIANO, .0004, name='switches'); key(M, rounded([(-.0085, -.0120), (.0085, -.0120), (.0085, .0110), (-.0085, .0110)], .0018, 4), .0062, 'trim', 0x202228, .0014, name='switches'); key(M @ Matrix.Translation((0, .0092, .0050)) @ Matrix.Rotation(.25, 4, 'X'), rect(.0172, .0052, .0012), .0022, 'metal', S.STEEL, .0008, name='switches')
    if flip: M = M @ Matrix.Diagonal((-1, 1, 1, 1))
    sign(M @ Matrix.Translation((0, -.0030, .0063)), tag, .95)


def bar(q, slot, col, w=.013, h=.017, name='door bar'): return sweep(q, [(math.cos(a) * w, math.sin(a) * h) for a in np.arange(S.pick(6, 8, 20)) * TAU / S.pick(6, 8, 20)], slot, col, up=(-1, 0, 0), smooth=70, name=name)


def pod(d, flip):
    """The driver's switches on a carbon blade that climbs from the armrest to the dashboard."""
    a, b = Vector((.6965, .5665, .185)), Vector((.6965, .672, .470)); y = (b - a).normalized(); M = frame((a + b) / 2, (-1, 0, 0), y) @ Matrix.Rotation(.16, 4, 'Y'); L = (b - a).length; k = L / 2
    o = rounded([(-.036, -k), (.031, -k), (.031, k * .92), (.012, k), (-.036, k)], [.003, .003, .02, .02, .004], 5); key(M, o, .0040, 'carbon', 0xffffff, .0010, name='switch pod'); ring(M, o, .0011, z=.0034, name='switch pod')
    pl = rounded([(-.028, -k + .012), (.026, -k + .012), (.026, k * .74), (.012, k * .86), (-.028, k * .86)], [.004, .004, .012, .012, .004], 4); key(M @ Matrix.Translation((0, 0, .0036)), pl, .0012, 'trim', 0x1b1c21, .0005, name='switch pod'); T = lambda x, v, z=.0048: M @ Matrix.Translation((x, v, z))
    for i, sg in enumerate((-1, 1)): switch(T(-.001 + sg * .0122, -k + .036), False)
    key(T(-.001, -k + .068), rect(.0455, .0240, .003), .0010, 'gloss', S.PIANO, .0004, name='switch pod')
    # mirror control: a knob with a pointer inside five little signs
    K = T(-.001, -.002); lathe([(.0125, .0), (.0125, .0016), (.0112, .0026)], S.pick(12, 24, 48), 'metal', S.TITAN, K, name='mirror knob'); lathe([(.0098, .0020), (.0098, .0110), (.0086, .0124), (0, .0120)], S.pick(12, 36, 80), 'metal', S.ALU, K, shape=(lambda t: 1 + .022 * math.cos(28 * t)) if best() else None, smooth=20, name='mirror knob'); key(K @ Matrix.Translation((0, .0045, .0122)), rect(.0012, .0062, .0004, n=2), .0005, 'glow', WHITE, 0, name='mirror knob')
    for t, nm in ((PI / 2, None), (PI / 2 + .95, 'mirror'), (PI / 2 - .95, 'mirror'), (PI / 2 + 2.0, 'mirror'), (PI / 2 - 2.0, 'mirror')):
        Q = K @ Matrix.Translation((math.cos(t) * .0190, math.sin(t) * .0190, 0)); 
        if nm: sign(Q, nm, .75)
        else: word('0', .0050, Q)
    key(T(-.004, .048), rounded([(-.0190, -.0110), (.0215, -.0110), (.0150, .0110), (-.0190, .0110)], .003, 4), .0032, 'trim', 0x202228, .0009, name='switch pod'); sign(T(-.004, .048, .0081), 'boot', 1.0)
    for v in (-k + .010, k * .80): screw(T(-.0225, v, .0040), .0018)
    # the padded bar on its inner side, stitched, and the leather under it down to the door
    q = spline([(.662, .548, .165), (.660, .568, .215), (.660, .608, .325), (.660, .660, .452), (.664, .690, .520)], S.pick(2, 5, 9)); bar(q, 'leather', DOOR, .012, .019)
    n = np.gradient(q, axis=0); n /= np.linalg.norm(n, axis=1)[:, None]; u = np.cross(n, (1, 0, 0)); u *= np.sign(u[:, 1:2])
    for s_ in (-.0032, .0032): stitch(q + u * .0112 + np.array([-.0075 + s_, 0, 0]), u * .8 + (-.6, 0, 0), S.RED)
    w = np.array([[p + (-.008 + .070 * t, -.010 - .085 * t ** .8, .004) for p in q] for t in wide(0, 1, S.pick(3, 5, 10))]); towards(grid(w, 'leather', DOOR, name='door bar'), (0, .2, .3)); w = np.array([[p + (.006 + .07 * t, .004, 0) for p in q] for t in (0, 1)]); towards(grid(w, 'soft', DARK, name='door bar'), (.5, 2, 0))


def pull(d, flip):
    """The passenger's grip: a leather arch from the armrest up to the padded top."""
    q = spline([(.676, .546, .150), (.662, .562, .196), (.658, .594, .244), (.666, .644, .292), (.686, .690, .345), (.712, .718, .398), (.733, .729, .440)], S.pick(2, 5, 9)); n = np.gradient(q, axis=0); n /= np.linalg.norm(n, axis=1)[:, None]; u = np.cross(n, (1, 0, 0)); u *= np.sign(u[:, 1:2])
    bar(q, 'leather', DOOR, .0125, .0185)
    for s_ in (-.0032, .0032): stitch(q[2:-2] + u[2:-2] * .0118 + np.array([-.0070 + s_, 0, 0]), u[2:-2] * .8 + (-.6, 0, 0), S.RED if best() else S.RED)
    if S.LEVEL:
        for i in (len(q) // 5, len(q) * 4 // 5): c = [q[i] + np.array([-math.sin(a) * .0190, 0, 0]) + u[i] * math.cos(a) * .0130 for a in wide(0, TAU, 25)[:-1]]; tube(c, .0011, 'soft', DARK, n=5, closed=True, name='seam')


def sail():
    """The panel in the front corner of the window, on which the mirror stands."""
    x = S.XIN + .018; tri = [(.905, S.BELT - .004), (1.175, S.BELT - .004), (1.165, .846), (1.030, .918)]; o = rounded(tri, [.006, .004, .006, .02], 5); M = frame((x, 0, 0), (0, 0, 1), (0, 1, 0)); M = M if (M.to_3x3() @ Vector((0, 0, 1))).x < 0 else M @ Matrix.Rotation(PI, 4, 'Y'); s_ = 1 if (M.to_3x3() @ Vector((1, 0, 0))).z > 0 else -1; o = [(a * s_, b) for a, b in o]
    plate(o, .010, 'trim', SATIN, M, r=.0030, seg=S.pick(1, 2, 4), name='mirror sail')
    if S.LEVEL:
        i = inset(o, .013); plate(i, .0014, 'gloss', 0x101115, M @ Matrix.Translation((0, 0, .0098)), r=.0004, name='mirror sail'); L = np.asarray(i)
        for y in np.arange(L[:, 1].min() + .003, L[:, 1].max() - .002, S.pick(1, .008, .0045)):
            q = np.stack([np.linspace(L[:, 0].min(), L[:, 0].max(), 200), np.full(200, y)], 1); k = q[within(L, q)]
            if len(k) > 5: box((k[:, 0].mean(), y, .0118), (np.ptp(k[:, 0]) - .001, .0018, .0016), 'trim', 0x2a2c33, r=.0005, seg=1, M=M, name='mirror sail')


def sill(flip):
    """The sill: carbon with a bright inlay whose lettering is lit, a rubber seal, and screws."""
    F = S.FLOOR; box((.676, F + .021, .06), (.092, .042, .98), 'carbon', 0xffffff, r=.007, seg=S.pick(1, 2, 4), name='sill'); M = frame((.672, F + .0425, .14), (0, 0, 1), (1, 0, 0)); M = M if (M.to_3x3() @ Vector((0, 0, 1))).y > 0 else frame((.672, F + .0425, .14), (0, 0, 1), (-1, 0, 0))
    s_ = (M.to_3x3() @ Vector((0, 1, 0))).x; o = rounded([(-.24, -.017), (.21, -.017), (.25, .017), (-.20, .017)], [.012, .012, .012, .012], 6); plate(o, .0022, 'metal', S.ALU, M, r=.0007, seg=2, name='sill'); plate(inset(o, .0030), .0004, 'gloss', 0x17181d, M @ Matrix.Translation((0, 0, .0022)), name='sill')
    # read from the seat: looking outwards, forwards is to the right
    T = Matrix.Translation((.672, F + .0451, .14)) @ (Matrix(((0, 1, 0, 0), (0, 0, 1, 0), (1, 0, 0, 0), (0, 0, 0, 1)))); T = T @ Matrix.Diagonal((-1, 1, 1, 1)) if flip else T
    if S.LEVEL:
        text('R8', .026, .0006, 'glow', 0xff3a40, T @ Matrix.Translation((-.060, 0, 0)), shear=.18, res=S.pick(1, 2, 4)); word('V10  performance', .0170, T @ Matrix.Translation((.065, 0, -.0002)), 'glow', 0xe8eaee, .0005)
    for z in (-.36, -.20, .44): screw(Matrix.Translation((.672, F + .0424, z)) @ Matrix.Rotation(-PI / 2, 4, 'X'))
    tube([(.727, F + .046, z) for z in wide(-.58, .80, S.pick(4, 6, 10))], .0085, 'soft', 0x0e0f12, n=S.pick(5, 8, 14), name='door seal'); tube([(.6275, F + .012, z) for z in (-.43, 0, .55)], .004, 'soft', DARK, n=S.pick(4, 5, 8), name='door seal')


# ------------------------------------------------------------------------------------------------ roof and pillars

def ceiling():
    u, v = wide(-.612, .612, 61), wide(-.60, .338, 48); yc = pchip([-.60, -.45, -.25, -.05, .15, .266, .338], [1.316, 1.345, 1.368, 1.378, 1.372, 1.362, 1.350]); ye = pchip([-.60, -.45, -.25, -.05, .15, .266, .338], [1.262, 1.288, 1.310, 1.320, 1.320, 1.316, 1.310])
    X, Z = np.meshgrid(u, v); c, e = yc(v)[:, None], ye(v)[:, None]; return Cloth(u, v, np.stack([X, c - (c - e) * np.abs(X / .612) ** 2.6, Z], 2), (0, .5, -.1))


def roof():
    c = ceiling(); lining, n0 = 0x4e4e50, len(Part.all)
    fields = [rounded([(sg * .085, -.500), (sg * .440, -.480), (sg * .505, -.12), (sg * .480, .020), (sg * .085, .020)], [.035, .06, .06, .05, .035], 7) for sg in (1, -1)]; fields[1] = fields[1][::-1]
    c.pane([(-.611, -.599), (.611, -.599), (.611, .336), (-.611, .336)], 'soft', lining, res=.030, edge=0, holes=fields, name='roof lining'); q = (.066, .092, .0050, 6)
    for o in fields:
        c.pane(o, 'soft', 0x58585a, quilt=q, edge=.008, sink=.0026, puff=.002, name='roof quilt'); c.pipe(o, .0014, 'soft', DARK, -.0012, closed=True, name='seam')
        if best(): c.sewquilt(o, q, .005, col=0x7c7d88, edge=.008, sink=.0026, puff=.002, pitch=.0062, ln=.0046); c.sew(inset(o, -.0065), closed=True, col=S.RED)
    # sun visors, let into the lining, with a mirror under a flap and the yellow warning
    for sg in (1, -1):
        o = rounded([(sg * .115, .085), (sg * .500, .085), (sg * .520, .245), (sg * .150, .262)], [.018, .024, .024, .018], 6); o = o if sg > 0 else o[::-1]; c.pane(o, 'soft', 0x454547, res=.018, edge=.006, sink=.0035, lift=.0150, wall=.010, name='sun visor'); c.sew(inset(o, .0085), closed=True, col=0x7c7d88, lift=.0152)
        m = rounded([(sg * .235, .125), (sg * .400, .125), (sg * .400, .208), (sg * .235, .208)], .008, 5); m = m if sg > 0 else m[::-1]; c.pane(m, 'trim', 0x24252b, res=.03, edge=.002, sink=.0012, lift=.0172, wall=.002, name='sun visor'); c.pipe([(sg * .290, .134), (sg * .345, .134)], .0016, 'metal', S.ALU, .0176, name='sun visor')
        if best():
            c.lay(key(Matrix.Identity(4), rect(.048, .024, .002), .0004, 'soft', 0xd8b63c, 0, name='warning label'), (sg * .455, .150), turn=PI, lift=.0152); [c.lay(key(Matrix.Identity(4), rect(.030 - i % 2 * .008, .0014, .0002, y=.006 - i * .0036, x=.003), .0002, 'soft', 0x1a1a1a, 0, name='warning label'), (sg * .455, .150), turn=PI, lift=.0156) for i in range(4)]
        P = c.at([(sg * .135, .262), (sg * .172, .264)], .008)[0]; tube([P[0] + (0, .008, .006), P[0], P[1]], .0042, 'trim', DARK, n=S.pick(5, 8, 12), name='sun visor'); lathe([(.011, 0), (.010, .005), (.006, .007), (0, .007)], S.pick(8, 14, 26), 'trim', DARK, Matrix.Translation(P[0] + (0, .008, .006)) @ Matrix.Rotation(PI / 2, 4, 'X'), name='sun visor')
    # header rail
    sweep([(x, 1.336 + .034 * (1 - (abs(x) / .60) ** 2.6) - .008 - .030 * ease((abs(x) - .52) / .10), .338 + .012 * ease((abs(x) - .52) / .10)) for x in wide(-.624, .624, S.pick(9, 15, 41))], rounded([(-.024, -.016), (.022, -.016), (.022, .020), (-.024, .020)], .010, S.pick(1, 2, 4)), 'soft', 0x424244, up=(0, 1, 0), name='header')
    overhead(c); [setattr(p, 'ao', .85) for p in Part.all[n0:]]
    for sg in (1, -1): pillar(c, sg)


def overhead(c):
    """The console over the mirror: reading lamps under ribbed lenses, a display, keys, a microphone."""
    y = float(c.at([(0, .125)])[0][0][1]); M = frame((0, y - .002, .128), (-1, 0, 0), (0, .04, -1)); T = lambda x, v, z=.0145: M @ Matrix.Translation((x, v, z))
    o = rounded([(-.070, -.098), (.070, -.098), (.084, .060), (.060, .098), (-.060, .098), (-.084, .060)], [.018, .018, .03, .02, .02, .03], 6); plate(o, .0145, 'trim', 0x2b2c33, M, r=.0060, seg=S.pick(1, 2, 5), name='overhead'); key(T(0, -.004, .0143), rounded([(-.040, -.082), (.040, -.082), (.046, .070), (-.046, .070)], .010, 5), .0012, 'carbon', 0xffffff, .0004, name='overhead')
    for sg in (-1, 1):  # reading lamps in the front corners (towards the glass: -v)
        L = rounded([(sg * .0455, -.076), (sg * .0620, -.074), (sg * .0665, -.022), (sg * .0480, -.022)], .005, 4); L = L if sg > 0 else L[::-1]; key(T(0, 0), L, .0008, 'glow', 0x8d8371, 0, name='reading lamp'); ring(T(0, 0), L, .0012, name='reading lamp')
        for i in range(S.pick(0, 0, 11)): box((sg * (.0550 + i * .0002), -.0715 + i * .0046, .0013), (.0145, .0010, .0010), 'glow', 0x5a5348, r=.0003, seg=1, M=T(0, 0), name='reading lamp')
        K = T(sg * .0235, .010, .0155); key(K, rect(.030, .024, .003), .0034, 'trim', 0x1d1e23, .0009, name='overhead'); sign(K @ Matrix.Translation((0, 0, .0035)), 'lamp', 1.2)
    D = T(0, -.052, .0155); key(D, rect(.066, .030, .003), .0012, 'gloss', S.PIANO, .0004, name='overhead'); word('PASSENGER  AIRBAG  ON', .0046, D @ Matrix.Translation((0, .0030, .0012)), 'glow', AMBER); word('V10', .0058, D @ Matrix.Translation((0, -.0070, .0012)), 'glow', 0x8a8e98)
    sos = T(0, .0440, .0155); key(sos, rect(.048, .022, .004), .0030, 'gloss', 0x24262c, .0008, name='overhead'); word('SOS', .0092, sos @ Matrix.Translation((0, 0, .0030)), 'glow', 0xff3a34)
    sieve(lambda q, z: (np.concatenate([q, z[:, None] + .0149, np.ones((len(q), 1))], 1) @ np.array(M).T)[:, :3], rect(.050, .012, .005, y=.0795), .0030, .0010, 'trim', 0x4a4c55, to=(0, 0, 0), name='overhead') if S.LEVEL else None; key(T(0, 0, .0143), rect(.052, .014, .006, y=.0795), .0004, 'trim', 0x060608, 0, name='overhead')
    for sg in (-1, 1): lathe([(.0050, 0), (.0046, .0016), (0, .0020)], S.pick(8, 12, 22), 'gloss', S.PIANO, T(sg * .040, .0800), name='overhead')


def pillar(c, sg):
    """The rail over the side window that runs on down the windscreen: one long roll in Alcantara."""
    q = spline([(sg * .590, 1.262, -.56), (sg * .606, 1.296, -.32), (sg * .611, 1.308, -.05), (sg * .611, 1.310, .18), (sg * .612, 1.300, .31), (sg * .622, 1.258, .425), (sg * .655, 1.150, .640), (sg * .698, 1.000, .915), (sg * .742, .850, 1.180), (sg * .749, .820, 1.230)], S.pick(1, 3, 6)); n = len(q)
    up = np.array([(-sg * .75, -.35 - .1 * i / n, -.45 * i / n) for i in range(n)]); sweep(q, rounded([(-.024, -.020), (.024, -.020), (.020, .019), (-.020, .019)], .013, S.pick(2, 2, 6)), 'soft', 0x3e3e40, up=up, scale=lambda t: (1 + .35 * ease((t - .5) / .5), 1 + .20 * ease((t - .5) / .5)), smooth=70, name='pillar').ao = .9
    tube(q + (sg * .022, -.012, .004), .0075, 'soft', 0x0d0e11, n=S.pick(4, 6, 10), name='window seal')  # the rubber the glass shuts against
    i = int(n * .56); P = Vector(q[i]); t = Vector(q[i + 1] - q[i - 1]).normalized(); u = Vector(up[i]); u = (u - t * u.dot(t)).normalized()
    if best(): F = frame(P + u * .0203, t if sg < 0 else -t, t.cross(u)); F = F if (F.to_3x3() @ Vector((0, 0, 1))).dot(u) > 0 else F @ Matrix.Rotation(PI, 4, 'X'); key(F, rect(.026, .0085, .002), .0008, 'trim', 0x1c1d22, .0002, name='pillar'); word('AIRBAG', .0050, F @ Matrix.Translation((0, 0, .0008)), 'trim', 0x8d9099)


# ------------------------------------------------------------------------------------------------ behind the doors, rear wall, belts

def quarter(sx):
    """The fixed side behind the door: card, shoulder speaker, belt outlet, coat hook, up to the roof."""
    with gather() as g:
        u, v = wide(-.60, -.300, 30), wide(.165, 1.300, 90); Y = v[:, None] * np.ones((1, len(u))); Z = np.ones((len(v), 1)) * u[None]; k = np.clip((Y - S.BELT) / (1.30 - S.BELT), 0, 1); x = S.XIN - .012 - (.128 * k ** 1.15 + .012 * np.sin(k * PI) * -1) - .10 * ease((-.44 - Z) / .16); c = Cloth(u, v, np.stack([x, Y, Z], 2), (0, .9, -.2))
        c.pane([(-.599, .166), (-.3015, .166), (-.3015, .796), (-.599, .796)], 'leather', LEATHER, res=.022, edge=.005, sink=.002, name='quarter'); c.pane([(-.599, .799), (-.3015, .799), (-.3015, 1.299), (-.599, 1.299)], 'soft', FELT, res=.024, edge=.005, sink=.002, name='quarter'); s = [(-.598, .7975), (-.303, .7975)]; c.pipe(s, .0013, 'soft', DARK, -.0010, name='seam'); c.twin(s, .0052, col=S.RED)
        z, y, r = -.420, .690, .044; n = S.pick(12, 24, 60); c.pipe(arc(z, y, r + .003, n=n)[:-1], .0032, 'gloss', S.PIANO, closed=True, step=.005, name='shoulder speaker'); c.pipe(arc(z, y, r, n=n)[:-1], .0010, 'glow', 0xff2a30, .0022, closed=True, step=.005, name='shoulder speaker'); c.pane(arc(z, y, r, n=n)[:-1], 'trim', 0x050608, edge=0, res=.02, lift=.0004, name='shoulder speaker'); sieve(lambda q, h: c.at(q, h + .0018)[0], arc(z, y, r - .001, n=60)[:-1], .0054, .0018, 'metal', 0x7d808a, name='shoulder speaker')
        # belt outlet
        o = rounded([(-.392, .985), (-.332, .985), (-.332, 1.006), (-.392, 1.006)], .007, 5); c.pane(o, 'trim', 0x050608, edge=0, res=.02, lift=.0006, name='belt outlet'); c.pipe(o, .0042, 'gloss', 0x16171c, .0006, closed=True, step=.005, name='belt outlet')
        # hook and button
        P, N = c.at([(-.455, 1.105), (-.455, 1.060)]); H = frame(P[0], (0, 0, 1), (0, 1, 0)); H = H if (H.to_3x3() @ Vector((0, 0, 1))).x < 0 else H @ Matrix.Rotation(PI, 4, 'Y'); tube([(H @ Vector(p))[:] for p in spline([(0, .006, -.001), (0, .004, .010), (0, -.012, .014), (0, -.020, .020), (0, -.013, .027)], S.pick(2, 3, 6))], .0040, 'gloss', 0x16171c, n=S.pick(5, 7, 12), name='coat hook'); H2 = H.copy(); H2.translation = Vector(P[1]); lathe([(.0125, 0), (.0120, .0035), (.0085, .0045), (.0075, .0025), (0, .0030)], S.pick(10, 16, 32), 'gloss', 0x16171c, H2, name='coat hook')
        # rubber round the door opening
        tube([c.at([(-.3005, y)], .004)[0][0] + (.004, 0, .003) for y in wide(.17, 1.298, S.pick(6, 10, 22))], .0085, 'soft', 0x0e0f12, n=S.pick(5, 7, 12), name='door seal')
    if sx < 0: m = g.mirror(); [Part.all.remove(p) for p in g]; return m
    return g


BELT_ROUTE = [(.700, .996, -.362), (.672, .986, -.338), (.634, .956, -.300), (.627, .915, -.272), (.629, .80, -.246), (.632, .65, -.222), (.636, .45, -.205), (.640, .25, -.200)]


def belts():
    for sx in (1, -1):
        with gather() as g:
            q = spline(BELT_ROUTE, S.pick(2, 4, 8)); n = len(q); up = np.array([lerp(np.array((-.15, .85, .5)), np.array((-.55, .05, .83)), float(ease((i / n - .02) / .30))) for i in range(n)]); ribbon(q, up, .046, 'soft', 0x28282a)
            # the leather loop on the shoulder that holds it, with its press stud
            c = np.array((.632, .952, -.297)); w = np.array((.80, .10, -.45)); w /= np.linalg.norm(w); h = np.array((-.45, .35, -.72)); h /= np.linalg.norm(h); t = np.cross(w, h); L = [c + w * a + h * b for a, b in ((-.034, .004), (-.020, .0085), (.012, .0085), (.029, .003), (.029, -.005), (.012, -.0095), (-.020, -.0085), (-.034, -.004), (-.046, .0))]
            sweep(spline(L, S.pick(1, 2, 6)), rounded([(-.0075, -.0011), (.0075, -.0011), (.0075, .0011), (-.0075, .0011)], .0006, 2 if best() else 1), 'leather', LEATHER, up=np.array([p - c + 1e-4 for p in spline(L, S.pick(1, 2, 6))]), name='belt loop'); lathe([(.0052, 0), (.0048, .0016), (0, .0020)], S.pick(8, 12, 20), 'metal', S.ALU, frame(c - w * .038 + h * .0045, w, t), name='belt loop')
            # tongue: black slide, bright plate, stop button
            k = int(n * .66); P = Vector(q[k]); d = Vector(q[k + 1] - q[k - 1]).normalized(); u = Vector(up[k]); u = (u - d * u.dot(d)).normalized(); F = frame(P, d.cross(u), d); F = F if (F.to_3x3() @ Vector((0, 0, 1))).dot(u) > 0 else F @ Matrix.Rotation(PI, 4, 'Y')
            box((0, 0, 0), (.058, .024, .0110), 'trim', 0x121317, r=.0045, seg=S.pick(1, 2, 4), M=F, name='belt tongue'); plate(rounded([(-.021, .008), (.021, .008), (.0115, .024), (.0105, .052), (-.0105, .052), (-.0115, .024)], .003, 4), .0024, 'metal', S.STEEL, F @ Matrix.Translation((0, 0, .001)), r=.0005, holes=[rect(.0125, .0110, .0025, y=.040)[::-1]] if S.LEVEL else (), name='belt tongue'); lathe([(.0062, 0), (.0058, .0022), (0, .0028)], 18, 'trim', 0x121317, frame(P + d * .055 + u * .001, d.cross(u), d), name='belt tongue') if S.LEVEL else None
            box((.646, S.FLOOR + .075, -.200), (.018, .060, .046), 'trim', SATIN, r=.006, seg=2, name='belt anchor'); lathe([(.0095, 0), (.0095, .003), (.0070, .0050), (0, .0050)], 6, 'metal', S.TITAN, Matrix.Translation((.637, S.FLOOR + .075, -.200)) @ Matrix.Rotation(-PI / 2, 4, 'Y'), smooth=20, name='belt anchor')
            # the buckle between seat and tunnel, its red button upwards
            B = frame((.142, .478, -.112), (0, 0, -1), (0, 1, .22)); box((0, 0, 0), (.034, .066, .0195), 'trim', 0x14151a, r=.0045, seg=S.pick(1, 2, 4), M=B, name='buckle'); box((0, .0335, 0), (.028, .0080, .0140), 'glow' if False else 'gloss', 0xe01822, r=.0022, seg=S.pick(1, 2, 3), M=B, name='buckle'); box((0, .0325, -.0070), (.022, .0020, .0022), 'trim', 0x050506, r=.0004, seg=1, M=B, name='buckle'); tube([(B @ Vector(p))[:] for p in ((0, -.030, 0), (0, -.07, .002), (0, -.12, .004))], .008, 'trim', 0x14151a, n=S.pick(5, 8, 12), name='buckle')
        if sx < 0: g.mirror(); [Part.all.remove(p) for p in g]
    if best():
        for sx in (1, -1): B = frame((sx * .142, .478, -.112), (-1, 0, 0), (0, -.22, 1)); text('PRESS', .0052, .0003, 'gloss', 0xf2f2f2, B @ Matrix.Translation((0, 0, .0378)) @ Matrix.Rotation(PI / 2, 4, 'Z'), res=1)


def rear():
    """Behind the seats: a stitched wall, a quilted shelf, and the glass towards the engine."""
    z0 = S.REAR; u, v = wide(-.66, .66, 60), wide(.165, 1.33, 70); X, Y = np.meshgrid(u, v); c = Cloth(u, v, np.stack([X, Y, z0 + .010 + .030 * np.abs(X / .66) ** 4 + .012 * ease((Y - 1.1) / .2)], 2), (0, .9, 0)); red = dict(col=S.RED)
    glass = rounded([(-.375, .905), (.375, .905), (.318, 1.165), (-.318, 1.165)], [.035, .035, .05, .05], 8)
    c.pane([(-.655, .858), (.655, .858), (.655, 1.325), (-.655, 1.325)], 'soft', FELT, res=.030, edge=.004, holes=[inset(glass, -.012)], name='rear wall'); c.band(-.655, .655, .166, .800, 12, 6, 'soft', PILE, name='rear wall'); c.pane([(-.655, .800), (.655, .800), (.655, .856), (-.655, .856)], 'leather', LEATHER, res=.03, edge=.005, sink=.002, name='rear wall'); c.twin([(-.65, .857), (.65, .857)], .0052, **red)
    c.pane(glass, 'gloss', 0x0a0d13, res=.05, edge=0, lift=-.004, name='rear glass'); c.rib(glass, rounded([(-.011, -.006), (.011, -.006), (.009, .006), (-.009, .006)], .004, S.pick(1, 2, 4)), 'soft', 0x101114, closed=True, step=.012, name='rear glass'); c.pipe(inset(glass, .0095), .0012, 'metal', S.ALU, .0045, closed=True, step=.008, name='rear glass')
    if best():  # heater wires
        for y in np.arange(.930, 1.150, S.pick(1, .032, .016)): w = .375 - .057 * (y - .905) / .26 - .022; c.pipe([(-w, y), (w, y)], .0005, 'metal', 0x6a4a34, -.0036, n=3, step=.08, name='heater wires')
    # shelf
    s = Cloth(wide(-.60, .60, 40), wide(0, .150, 24), np.array([[(x, .802 - .0 + (-.030 * ease((t - .115) / .035)), z0 + .012 + min(t, .128) + .004 * ease((t - .1) / .04)) for x in wide(-.60, .60, 40)] for t in wide(0, .150, 24)]), (0, 2, 0)); o = [(-.598, .002), (.598, .002), (.598, .108), (-.598, .108)]; q = (.056, .044, .0050, 6)
    s.pane(o, 'leather', LEATHER, quilt=q, edge=.006, sink=.0024, name='shelf'); s.sewquilt(o, q, .004, edge=.006, sink=.0024, pitch=.0072, ln=.0054) if best() else None; s.pane([(-.598, .109), (.598, .109), (.598, .149), (-.598, .149)], 'leather', LEATHER, res=.02, edge=.003, name='shelf'); s.sew([(-.59, .1135), (.59, .1135)], **red); box((0, .765, z0 + .066), (1.19, .045, .128), 'soft', DARK, r=.004, seg=1, name='shelf')


# ------------------------------------------------------------------------------------------------ floor and pedals

def pile(p, amount=.22, seed=3):
    """Carpet is never one even tone (in a coarse mesh that would make big blots)."""
    amount *= S.pick(0, .15, 1)
    r = np.random.default_rng(seed); p.C = p.C * (1 + amount * (r.random((len(p.C), 1)) * 2 - 1)); return p


def floor():
    F = S.FLOOR; r = np.random.default_rng(5); u, v = wide(-.74, .74, 40), wide(-.60, 1.36, 120); hh = lambda z: F + .30 * ease((z - .93) / .32) * np.clip((z - .93) / .32, 0, 1) ** .3 + np.clip(z - 1.25, 0, 1) * 1.6
    X, Z = np.meshgrid(u, v); c = Cloth(u, v, np.stack([X, hh(Z), Z], 2), (0, 2, 0)); pile(c.band(-.74, .74, -.60, 1.36, S.pick(5, 9, 60), S.pick(10, 22, 90), 'soft', PILE, name='carpet'))
    for sg in (1, -1):
        o = rounded([(sg * .165, .235), (sg * .610, .235), (sg * .610, .900), (sg * .560, 1.005), (sg * .165, 1.005)], [.03, .03, .05, .05, .03], 6); o = o if sg > 0 else o[::-1]
        pile(c.pane(o, 'soft', 0x2e2e2f, res=S.pick(.02, .016, .0095), edge=.006, sink=.0030, lift=.0085, wall=.006, fn=(lambda uv: r.random(len(uv)) * .0011) if best() else None, name='floor mat'), .30); c.pipe(o, .0042, 'leather', LEATHER, .0062, closed=True, name='mat binding'); c.sew(inset(o, .0062), closed=True, lift=.0094, col=S.RED, pitch=.0062, ln=.0046)
        # the name, woven in, to be read from the seat; and two turn buttons
        if S.LEVEL: c.lay(text('R8', .085, .0016, 'soft', 0x9a9da6, shear=.18, res=S.pick(1, 2, 4), space=1.05), (sg * .385 - .018, .47), flip=True, lift=.0100); c.lay(plate([(-.017, -.030), (0, -.030), (.011, .030), (-.006, .030)], .0016, 'soft', S.RED, name='letters'), (sg * .385 + .060, .47), flip=True, lift=.0092)
        for x in (.255, .520): M = Matrix.Translation((sg * x, F + .0095, .285)) @ Matrix.Rotation(-PI / 2, 4, 'X'); lathe([(.0135, 0), (.0130, .0025), (.0100, .0034), (.0090, .0022), (0, .0022)], S.pick(8, 14, 30), 'trim', 0x15161a, M, name='mat button'); box((0, 0, .0030), (.0140, .0030, .0026), 'metal', S.ALU, r=.0008, seg=1, M=M, name='mat button')
    # heel plate for the driver
    a = rounded([(.215, .690), (.395, .690), (.395, .880), (.215, .880)], .012, 5); c.pane(a, 'trim', 0x17181c, res=.04, edge=.003, lift=.0118, wall=.003, name='heel plate')
    for i in range(S.pick(0, 6, 15)): z = .702 + i * .0118 * S.pick(1, 2.5, 1); c.rib([(.225, z), (.385, z)], [(-.0026, 0), (.0026, 0), (.0018, .0024), (-.0018, .0024)], 'trim', 0x25262c, lift=.0117, step=.08, name='heel plate')
    pedals()


def tread(M, w, h, n, col=S.STEEL):
    """A pedal's face: brushed aluminium with rubber bars let into it."""
    o = rect(w, h, .009, n=6); plate(o, .0065, 'metal', col, M, r=.0018, seg=S.pick(1, 2, 3), name='pedals'); plate(rect(w * .99, h * .99, .009, n=5), .010, 'trim', 0x101115, M @ Matrix.Translation((0, 0, -.0095)), name='pedals')
    for i in range(n):
        y = (i - (n - 1) / 2) * h * .90 / n; box((0, y, .0070), (w * .74, h * .90 / n * .46, .0042), 'soft', 0x0f1013, r=.0016, seg=S.pick(1, 1, 3), M=M, name='pedals')
    if best(): [screw(M @ Matrix.Translation((sx * (w / 2 - .0055), sy * (h / 2 - .0065), .0066)), .0018) for sx in (-1, 1) for sy in (-1, 1)]


def pedals():
    F = S.FLOOR; k = S.pick(3, 5, 1); m = lambda n: max(3, n // k) if k > 1 else n
    P = lambda x, y, z, lean, yaw=0.0: Matrix.Translation((x, y, z)) @ Matrix.Rotation(PI + yaw, 4, 'Y') @ Matrix.Rotation(-lean, 4, 'X')
    A = P(.238, F + .118, .925, .50); tread(A, .052, .185, m(11)); tube(spline([(.238, F + .150, .945), (.236, F + .22, 1.00), (.232, F + .36, 1.03)], 5), .0085, 'trim', 0x15161a, n=S.pick(5, 7, 12), name='pedals')
    B = P(.340, F + .150, .895, .42); tread(B, .088, .066, m(4)); tube(spline([(.340, F + .150, .905), (.342, F + .21, .955), (.345, F + .38, .99)], 5), .0105, 'trim', 0x15161a, n=S.pick(5, 7, 12), name='pedals')
    tread(P(.560, F + .128, .930, .62), .066, .235, m(13)); box((.560, F + .10, .985), (.070, .20, .05), 'trim', 0x15161a, r=.006, seg=1, name='pedals')
    # passenger's foot plate
    box((0, 0, 0), (.36, .20, .012), 'soft', 0x24252b, r=.005, seg=2, M=P(-.385, F + .125, 1.030, .55), name='foot plate')
    for i in range(S.pick(0, 4, 8)): box((0, (i - 3.5 / S.pick(1, 2, 1)) * .022 * S.pick(1, 2, 1), .0070), (.31, .0060, .0040), 'soft', 0x101115, r=.0015, seg=1, M=P(-.385, F + .125, 1.030, .55), name='foot plate')


def cabin():
    """Everything between dashboard and engine."""
    with gather() as g:
        seat(-SEAT, -1); seat(SEAT, 1, fine=False); tunnel()
        for sx in (1, -1): door(sx); quarter(sx)
        roof(); belts(); rear(); floor()
    over_ = ('roof lining', 'roof quilt', 'sun visor')      # these get their light from below, from the sunny road
    tone([p for p in g if p.name in over_], {None: (.98, 1.03, 1.10)}); tone([p for p in g if p.name not in over_])
