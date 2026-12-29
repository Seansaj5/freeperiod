"""Wheels for any car: tyres, rims, brakes and the ends of the suspension, fitted to the numbers in carspec.

    from kit import wheels as K
    turn, still, letters = K.wheels(rim=lambda d: K.fork5(d), tyre=dict(...), disc=dict(...), caliper=dict(...), carrier=dict(...), marks=my_marks)

A wheel stands at the origin, its axle along x, the outside towards +x. turn(front) is all that spins, still(front) what does not,
letters(front, far, which) the lettering; far is for the wheels the game mirrors, so that they read the right way too.
Drawings are (right, up) as you look at the wheel from outside, in metres; angles run clockwise from the top: a quarter turn is towards
the car's tail (left side). A rim design is a function of the measures d that returns Rim(...): one sector of windows and pockets, the
surface X(Q) they are cut out of, how the edges fall away, and the colours. Brakes are built in the R8's size and scaled to the rim.
"""
import math, os
import bpy, bmesh
import numpy as np
from types import SimpleNamespace
from mathutils import Vector, Matrix
from mathutils.geometry import delaunay_2d_cdt
from mathutils.kdtree import KDTree
from carkit import *
import carspec as S

RUBBER, GROOVE, MILLED, BLACKG, WELL, HUBG = 0x15161a, 0x08080a, 0xdde1e7, 0x101216, 0x1a1c21, 0x25282e
CERAMIC, IRON, DARKALU, ZINC, INKY = 0x6b6c70, 0xb2b6bd, 0x3a3d44, 0x9a9fa8, 0x08090b
_INTER = os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles', 'fonts', 'Inter.woff2')
RAD = math.radians


# ------------------------------------------------------------------------------------------------ small tools

def ring2(r, ph): r, ph = np.broadcast_arrays(np.asarray(r, float), np.asarray(ph, float)); return np.stack([r * np.sin(ph), r * np.cos(ph)], -1)


def out3(Q, x): Q = np.asarray(Q, float); return np.stack([np.broadcast_to(x, Q.shape[:-1]), Q[..., 1], -Q[..., 0]], -1)


def rot2(L, ph): c, s = math.cos(ph), math.sin(ph); return np.stack([L[:, 0] * c + L[:, 1] * s, -L[:, 0] * s + L[:, 1] * c], 1)


def spin(ph): return np.array(Matrix.Rotation(-ph, 4, 'X'))


def around(p, n, a0=0.0, angles=None):
    """The same piece n times round the axle, as one part."""
    angles = [a0 + TAU * i / n for i in range(n)] if angles is None else angles
    k = len(p.V); V, F, N = [], [], []
    for i, a in enumerate(angles):
        R = spin(a)[:3, :3].T; V.append(p.V @ R); F += [tuple(q + i * k for q in f) for f in p.F]
        if p.N is not None: N.append(p.N @ R)
    p.C = np.tile(p.C, (len(angles), 1)); p.V = np.concatenate(V); p.F = F; p.N = np.concatenate(N) if N else None
    return p


def turned(prof, n, slot, col, **kw): return lathe(prof, n, slot, col, axis='x', **kw)


def peg(prof, n, slot, col, at, along, **kw):
    """A turned piece standing at a point, along a direction. prof: (radius, how far along)."""
    a = Vector(along).normalized(); side = Vector((0, 0, 1)) if abs(a.z) < .9 else Vector((0, 1, 0)); y = side.cross(a).normalized(); x = y.cross(a)
    M = Matrix(((x.x, y.x, a.x, at[0]), (x.y, y.y, a.y, at[1]), (x.z, y.z, a.z, at[2]), (0, 0, 0, 1)))
    return lathe(prof, n, slot, col, M, **kw)


def area2(L): L = np.asarray(L); a, b = L, np.roll(L, -1, 0); return .5 * float((a[:, 0] * b[:, 1] - b[:, 0] * a[:, 1]).sum())


def ccw(L): return L if area2(L) > 0 else L[::-1]


def chain(edges, trims, n):
    """Edges (dense lines, end to start) joined to a closed outline; each corner is rounded by cutting back trims[i] after edge i."""
    k = len(edges); E = [np.asarray(e, float) for e in edges]
    def cut(P, q, end):
        if end: return cut(P[::-1], q, False)[::-1]
        l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); q = min(q, l[-1] * .48); i = int(np.searchsorted(l, q, 'right'))
        t = (q - l[i - 1]) / (l[i] - l[i - 1]); return np.concatenate([[P[i - 1] + (P[i] - P[i - 1]) * t], P[i:]]) if l[i] - q > 1e-6 else P[i:]
    corner = [E[i][-1] for i in range(k)]; C = [e.copy() for e in E]
    for i in range(k):
        if trims[i] > 0: C[i] = cut(C[i], trims[i], True); C[(i + 1) % k] = cut(C[(i + 1) % k], trims[i], False)
    out = []
    for i in range(k):
        out.append(C[i] if trims[i] > 0 else C[i][:-1])
        if trims[i] > 0:
            a, b, c = C[i][-1], corner[i], C[(i + 1) % k][0]; t = np.linspace(0, 1, n + 1)[1:-1, None]; out.append((1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c)
    L = np.concatenate(out); keep = np.linalg.norm(L - np.roll(L, 1, 0), axis=1) > 2e-5
    return L[keep]


def tidy(L, tol, far=.013, soft=4):
    """An outline with its kinks smoothed out and only as many points as its bends need."""
    L = np.asarray(L, float); l = np.linalg.norm(np.roll(L, -1, 0) - L, axis=1); s = np.concatenate([[0], np.cumsum(l)]); n = max(24, int(s[-1] / .0012)); u = np.arange(n) * s[-1] / n
    Q = np.stack([np.interp(u, s, np.append(L[:, k], L[0, k])) for k in (0, 1)], 1)
    for _ in range(soft): Q = Q * .5 + (np.roll(Q, 1, 0) + np.roll(Q, -1, 0)) * .25
    m = n // 2; Z = np.concatenate([Q, Q[:1]]); keep = {0, m, n}; todo = [(0, m), (m, n)]
    while todo:
        a, b = todo.pop()
        if b - a < 2: continue
        d = Z[b] - Z[a]; h = np.linalg.norm(d); e = Z[a + 1:b] - Z[a]; w = np.abs(e[:, 0] * d[1] - e[:, 1] * d[0]) / max(h, 1e-9); k = int(np.argmax(w)) + a + 1
        if w.max() <= tol:
            if h <= far: continue
            k = (a + b) // 2
        keep.add(k); todo += [(a, k), (k, b)]
    return Z[sorted(keep)[:-1]]


def neat(L, fine=1.0):
    """An outline as finely as the version being built needs, with the opening on its left."""
    return ccw(tidy(L, S.pick(.0019, .0006, .00011) * fine, S.pick(.09, .045, .014), S.pick(2, 3, 5)))


def inside_many(L, P):
    L, P = np.asarray(L), np.asarray(P); a, b = L, np.roll(L, 1, 0); c = np.zeros(len(P), bool)
    for (x0, y0), (x1, y1) in zip(a, b):
        k = (y0 > P[:, 1]) != (y1 > P[:, 1])
        c ^= k & (P[:, 0] < (x1 - x0) * (P[:, 1] - y0) / ((y1 - y0) or 1e-30) + x0)
    return c


def circ(r, m, a=0.0, at=(0, 0)): return ring2(r, a + np.arange(m) * TAU / m)[::-1] + np.asarray(at, float)


def surf_normal(X, Q, face=1):
    """Which way a surface x = X(right, up) looks at some points."""
    h = 4e-4; du = (X(Q + [h, 0]) - X(Q - [h, 0])) / (2 * h); dv = (X(Q + [0, h]) - X(Q - [0, h])) / (2 * h)
    N = np.stack([np.ones(len(Q)), -dv, du], 1) * face; return N / np.linalg.norm(N, axis=1)[:, None]


def turned_surface(f):
    """A surface X(Q) from a profile: how far out at a radius."""
    return lambda Q: f(np.linalg.norm(Q, axis=-1))


def flat(x): return lambda Q: np.full(len(Q), float(x))


def sheet(solid, holes, X, slot, col, more=(), face=1, lines=(), **kw):
    """A flat drawing with holes, filled with triangles and laid on a surface X(Q). face -1: seen from the inside."""
    loops = [np.asarray(l, float) for l in (*solid, *holes)]; V, E = [], []
    for l in loops: k = len(V); V += [Vector(p) for p in l]; E += [(k + i, k + (i + 1) % len(l)) for i in range(len(l))]
    V += [Vector(p) for p in more]
    for l in lines: k = len(V); V += [Vector(p) for p in l]; E += [(k + i, k + i + 1) for i in range(len(l) - 1)]
    v, _, f, *_ = delaunay_2d_cdt(V, E, [], 0, 1e-7)
    Q = np.array([p[:] for p in v]); T = np.array([t for t in f if len(t) == 3]); mid = Q[T].mean(1)
    ok = np.zeros(len(T), bool)
    for l in solid: ok |= inside_many(l, mid)
    for l in holes:
        lo, hi = np.min(l, 0), np.max(l, 0); near = np.flatnonzero(ok & (mid > lo).all(1) & (mid < hi).all(1))
        if len(near): ok[near] &= ~inside_many(l, mid[near])
    T = T[ok]; a, b, c = Q[T[:, 0]], Q[T[:, 1]], Q[T[:, 2]]; s = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
    T = T[np.abs(s) > 1e-11]; s = s[np.abs(s) > 1e-11]; T[s * face < 0] = T[s * face < 0][:, ::-1]
    used, inv = np.unique(T, return_inverse=True); Q = Q[used]
    return Part(out3(Q, X(Q)), inv.reshape(-1, 3).tolist(), slot, col, N=surf_normal(X, Q, face), **kw)


def strew(solid, holes, st):
    """Points over a drawing, st apart and clear of its edges, so that a curved surface is followed between them."""
    lo, hi = np.min(solid, 0), np.max(solid, 0); P = np.array([(lo[0] + (i + .5 * (j % 2)) * st, lo[1] + j * st * .866) for j in range(int((hi[1] - lo[1]) / st / .866) + 1) for i in range(int((hi[0] - lo[0]) / st) + 1)])
    P = P[inside_many(solid, P)]
    for l in holes:
        a, b = np.min(l, 0), np.max(l, 0); near = (P > a).all(1) & (P < b).all(1); k = np.flatnonzero(near)
        if len(k): P = np.delete(P, k[inside_many(l, P[k])], 0)
    E = np.concatenate([solid, *holes]); t = KDTree(len(E))
    for i, q in enumerate(E): t.insert((q[0], q[1], 0), i)
    t.balance(); return P[[t.find((p[0], p[1], 0))[2] > st * .5 for p in P]] if len(P) else P


def side_of(L):
    """For an outline with the opening on its left: the direction into the opening, and how far that is clockwise (-1..1)."""
    t = np.roll(L, -1, 0) - np.roll(L, 1, 0); t /= np.maximum(1e-9, np.linalg.norm(t, axis=1))[:, None]; n = np.stack([-t[:, 1], t[:, 0]], 1)
    ph = np.arctan2(L[:, 0], L[:, 1]); return n, n[:, 0] * np.cos(ph) - n[:, 1] * np.sin(ph)


def room(L, keep=.94):
    """How far each point of an outline can go into the opening before it meets the other side."""
    n, _ = side_of(L); D = L[None] - L[:, None]; q = (D ** 2).sum(-1); s = (D * n[:, None]).sum(-1)
    t = np.where(s > 1e-8, q / (2 * np.maximum(s, 1e-8)), 9.0).min(1) * keep
    for _ in range(3): t = np.minimum(t, (np.roll(t, 1) + np.roll(t, -1)) / 2 + .0004)
    return t


def inset(L, a, b=None):
    """An outline moved into its opening by a (b on the sides that face the other way round), never past the middle."""
    n, s = side_of(L); w = ease((s + 1) / 2); return L + n * np.minimum(a * w + (a if b is None else b) * (1 - w), room(L))[:, None]


def walls(L, X, segs, n=1, **kw):
    """The sides of a cut-out, from the face down. segs: a list of (steps, slot, colour, name); within one the shading runs smoothly, between two
    there is a crease. A step is (depth, into the opening) or (depth, the same on sides that face clockwise, on the others); depth may be a
    function of the distance from the axle. n: how many times round the axle."""
    m, s = side_of(L); w = ease((s + 1) / 2); r = np.linalg.norm(L, axis=1); x0 = X(L); lim = room(L); out = []
    m3 = np.stack([np.zeros(len(L)), m[:, 1], -m[:, 0]], 1) + [.25, 0, 0]; k = len(L)
    for steps, slot, col, name in segs:
        rows = []
        for st in steps:
            a, b = st[1], st[-1] if len(st) > 2 else st[1]; q = np.minimum(a * w + b * (1 - w), lim); rows.append(out3(L + m * q[:, None], x0 - (st[0](r) if callable(st[0]) else st[0])))
        P = np.array(rows); T = np.roll(P, -1, 1) - np.roll(P, 1, 1); A = np.gradient(P, axis=0); N = np.cross(T, A); l = np.linalg.norm(N, axis=2, keepdims=True); N = np.where(l > 1e-12, N / np.maximum(l, 1e-12), m3)
        N *= np.where((N * m3).sum(2, keepdims=True) < 0, -1, 1); V, NN = P.reshape(-1, 3), N.reshape(-1, 3); F = []
        for i in range(len(rows) - 1):
            for j in range(k):
                a, b, c, e = i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j; g = np.cross(V[c] - V[a], V[e] - V[b])
                if g @ g > 1e-20: F.append((a, b, c, e) if g @ (NN[a] + NN[b] + NN[c] + NN[e]) > 0 else (a, e, c, b))
        p = Part(V, F, slot, col, name=name, N=NN, **kw); out.append(around(p, n) if n > 1 else p)
    return out


_glyphs = {}


def glyphs(s, bold=.0, space=1.0, shear=0.0, res=1):
    """A word as triangles (font 1 high, centred): points, faces, and its open edges for the sides."""
    key = (s, bold, space, shear, res)
    if key not in _glyphs:
        cu = bpy.data.curves.new('txt', 'FONT'); cu.body, cu.size, cu.offset, cu.space_character, cu.shear = s, 1, bold, space, shear
        cu.align_x, cu.align_y, cu.resolution_u, cu.fill_mode, cu.extrude = 'CENTER', 'CENTER', res, 'FRONT', 0
        if os.path.exists(_INTER): cu.font = bpy.data.fonts.load(_INTER, check_existing=True)
        ob = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(ob); bpy.context.view_layer.update()
        me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4)
        bmesh.ops.dissolve_limit(bm, angle_limit=.06, verts=bm.verts[:], edges=bm.edges[:]); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.verts.index_update()
        V = np.array([v.co[:2] for v in bm.verts]); F = [[v.index for v in f.verts] for f in bm.faces]
        a = V[F[0]]; flip = np.cross(a[1] - a[0], a[2] - a[0]) < 0
        E = [(e.link_loops[0].vert.index, e.link_loops[0].link_loop_next.vert.index) for e in bm.edges if len(e.link_faces) == 1]
        if flip: F = [f[::-1] for f in F]; E = [e[::-1] for e in E]
        bm.free(); bpy.data.objects.remove(ob); bpy.data.curves.remove(cu); mid = (V.min(0) + V.max(0)) / 2; _glyphs[key] = (V - mid, F, E)
    return _glyphs[key]


def word(s, cap, put, far, h=.0007, slot='trim', col=0xffffff, side=None, sunk=.0006, width=None, **kw):
    """Lettering, cap metres high. put(right, up) gives points on the surface and the way out of it (see on_side, on_face)."""
    V, F, E = glyphs(s, **kw); k = cap / max(1e-6, np.ptp(glyphs('H', kw.get('bold', 0), 1.0, 0.0, 1)[0][:, 1])); sx = k if width is None else min(k, width / np.ptp(V[:, 0]))
    return raised(V * [sx, k], F, E, put, far, h, slot, col, side, sunk)


def raised(V, F, E, put, far, h, slot, col, side=None, sunk=.0006, name='letters'):
    """Flat shapes (points, faces, open edges) standing h proud of a surface."""
    P, N = put(V[:, 0] * (-1 if far else 1), V[:, 1]); n = len(V); W, G = [P + N * h], [tuple(f) for f in F]
    if side is not None and h > 0: W.append(P - N * sunk); G += [(b, a, a + n, b + n) for a, b in E]
    if far: G = [f[::-1] for f in G]
    if len(W) == 1: return Part(W[0], G, slot, col, smooth=30, name=name)
    # the sides have their own corners, so that the edge stays crisp and may have another colour
    q = [i for f in G[len(F):] for i in f]; A = np.concatenate(W); V2 = np.concatenate([W[0], A[q]]); C2 = np.concatenate([np.tile(lin(col), (n, 1)), np.tile(lin(side), (len(q), 1))])
    return Part(V2, G[:len(F)] + [tuple(range(n + i, n + i + 4)) for i in range(0, len(q), 4)], slot, C2, smooth=30, name=name)


def shape(loops, put, far, h=.0007, slot='metal', col=0xe8ebf0, side=None, name='letters'):
    """A drawn sign, the way word() does lettering: outlines, those inside another one are holes."""
    Ls = [np.asarray(l, float) for l in loops]; V = np.concatenate(Ls); E, k = [], 0
    for l in Ls: E += [(k + i, k + (i + 1) % len(l)) for i in range(len(l))]; k += len(l)
    v, _, f, *_ = delaunay_2d_cdt([Vector(p) for p in V], E, [], 0, 1e-8); Q = np.array([p[:] for p in v]); T = np.array([t for t in f if len(t) == 3]); mid = Q[T].mean(1); ok = np.zeros(len(T), bool)
    for l in Ls: ok ^= inside_many(l, mid)
    F = [tuple(t) if np.cross(Q[t[1]] - Q[t[0]], Q[t[2]] - Q[t[0]]) > 0 else tuple(t[::-1]) for t in T[ok].tolist()]
    seen = {}
    for a, b, c in F:
        for e in ((a, b), (b, c), (c, a)): seen[e] = 1
    return raised(Q, F, [e for e in seen if e[::-1] not in seen], put, far, h, slot, col, side, name=name)


def on_side(x, r0, ph):
    """For lettering on an arc round the axle, on a turned surface x(r)."""
    def put(a, b):
        r = r0 + b; q = ph + a / r0; X = x(r); sl = (x(r + 1e-3) - x(r - 1e-3)) / 2e-3; N = np.stack([np.ones(len(r)), -sl * np.cos(q), sl * np.sin(q)], 1)
        return np.stack([X, r * np.cos(q), -r * np.sin(q)], 1), N / np.linalg.norm(N, axis=1)[:, None]
    return put


def on_face(X, r, ph, lean=0.0):
    """For lettering in a straight line on the wheel's face at (r, ph). lean 0: across the spoke; a quarter turn: read along it from the hub outwards."""
    c = ring2(r, ph); a = ph + lean; u = np.array([math.cos(a), -math.sin(a)]); v = np.array([math.sin(a), math.cos(a)])
    def put(p, q): Q = c + p[:, None] * u + q[:, None] * v; return out3(Q, X(Q)), surf_normal(X, Q)
    return put


def in_barrel(r, x, ph):
    """For lettering on the inside of the barrel or lip, radius r, read from outside."""
    def put(a, b): p = ph - a / r; n = len(p); return np.stack([x - b, r * np.cos(p), -r * np.sin(p)], 1), np.stack([np.zeros(n), -np.cos(p), np.sin(p)], 1)
    return put


# ------------------------------------------------------------------------------------------------ measures

def measure(o, front):
    """All the numbers of one wheel: from carspec, the rim design and the brakes that must fit behind it."""
    d = SimpleNamespace(o=o, front=front, R=S.RIM, WR=S.WR)
    d.f = (S.TYREF if front else S.TYRER) / 2            # half the tyre's width
    d.e = d.f - .0085                                    # the rim's outer edge
    d.g = d.R / .262                                     # this rim against the R8's
    d.k = (d.R - .0405) / .2215                          # its brakes against the R8's: 11 mm of air to the barrel
    d.xo = S.XWF if front else S.XWR
    q = d.rim = o.rim(d)
    d.x = lambda r: float(q.X(ring2(r, 0.0)[None])[0]); d.xs = lambda r: q.X(ring2(r, 0.0))
    d.pad = d.x(q.pcd) - q.sink                          # the floor the bolts sit in
    d.hub = d.pad - .023                                 # where the wheel meets the hub
    c = o.caliper[0 if front else 1]; k = o.disc[0 if front else 1]
    d.cal, d.dsc = c, k
    d.disc, d.b = k.get('r', .192 if front else .182), k.get('b', .019 if front else .016)     # disc (in the R8's size): radius, half its thickness
    d.over = d.b + .015 + CALIPERS[c['kind']]['out']     # how far the caliper stands out from the middle of the disc
    r = np.linspace(.130, .2215, 20) * d.k; back = min(float((q.X(ring2(r, a)) - q.depth(r)).min()) for a in np.arange(12) * TAU / q.n / 12)
    d.xd = min(d.hub - (.049 if front else .046), back - .0060 - d.over)
    d.xa = d.xd + d.b + .015                             # inner face of the caliper's outer half
    d.c = RAD(c.get('at', 80 if front else -70))         # the caliper: behind the front axle, ahead of the rear one
    d.T = c.get('T', .118 if front else .092)            # half its length, along the arc
    d.drop = max(0.0, .1915 - d.disc)                    # how much nearer the axle it sits on a smaller disc
    d.up = -1 if front else 1                            # which of its ends is the upper one
    return d


def wheels(rim, tyre, disc, caliper, carrier=None, marks=None):
    """The three functions a car's wheels.py must offer. disc and caliper: one dict, or two (front, rear). marks(d, far): what the car writes on its rims."""
    two = lambda q: q if isinstance(q, (tuple, list)) else (q, q)
    o = SimpleNamespace(rim=rim, tyre=tyre, disc=two(disc), caliper=two(caliper), carrier=carrier or {}, marks=marks)
    fit = lambda d, g: g.move(Matrix.Diagonal((1, d.k, d.k, 1)))

    def turn(front):
        """All that spins: tyre, rim, disc."""
        d = measure(o, front)
        with gather() as g: make_tyre(d); make_rim(d)
        with gather() as b: make_disc(d)
        fit(d, b); g.extend(b); return g

    def still(front):
        """What stays: caliper, shield, upright and the ends of the suspension (in front it steers with the wheel)."""
        d = measure(o, front)
        with gather() as g: make_caliper(d); make_carrier(d)
        return fit(d, g)

    def letters(front, far, which=None):
        """Lettering. which: 'turn' for what spins, 'still' for the caliper, None for both; every part says so itself too (part.spins)."""
        d = measure(o, front); out = Group()
        if which != 'still':
            with gather() as g:
                if S.LEVEL: tyre_words(d, far); emblem(d, far)
                if marks: marks(d, far)
            for p in g: p.spins = True
            out.extend(g)
        if which != 'turn':
            with gather() as g: caliper_words(d, far)
            fit(d, g)
            for p in g: p.spins = False
            out.extend(g)
        return out
    return turn, still, letters


# ------------------------------------------------------------------------------------------------ tyre

def flank(d):
    """The tyre's side: how far out at a radius. protector: a modern tyre, widest at a lip that guards the rim; else widest halfway up."""
    R, WR, t = d.R, d.WR, d.o.tyre; sq = t.get('square', 1.0); H = WR - R
    if t.get('protector', True):
        a, b = R + .018, WR - .035; P = [(-.0030, .0125), (.0010, .0084), (.0030, .0050), (.0060, .0012), (.0085, 0), (.0115, .0004), (.0136, .0021)]
        P = [(R + q, h) for q, h in P] + [(a + (b - a) * u, .0027 + .0058 * u) for u in (0, .33, .67, 1)]
    else: P = [(R + q, h) for q, h in ((-.0030, .0165), (.0010, .0130), (.0030, .0112), (.0060, .0096), (.0085, .0084), (.0136, .0062))] + [(R + H * u, h) for u, h in ((.30, .0022), (.45, .0002), (.55, .0004))] + [(WR - .035, .0040)]
    P += [(WR - .026 * (.5 + .5 * sq), .0118 if t.get('protector', True) else .0088), (WR - .0175 * sq, .0165)]
    g = pchip([a for a, _ in P], [b for _, b in P]); return lambda r: d.f - g(r)


def crown(d):
    sq = d.o.tyre.get('square', 1.0); g = pchip([.0165, .0205, .0265, .034, .045, .060, .080], [d.WR - q * sq for q in (.0175, .0125, .0078, .0040, .0014, .0003, 0)])
    return lambda x: g(np.minimum(d.f - np.abs(x), .080))


# Treads. N pitches round the tyre; grooves (where, as part of the half width, how wide); rows from the outer shoulder to the inner one, each
# (lean: how far a cut runs round the tyre from the side nearer the middle to the other, bow, widths of the cut along it, shift in pitches, fine cuts)
TREADS = {
    'sport': dict(N=64, deep=.0072, grooves=[(.588, .0088), (.211, .0104), (-.196, .0104), (-.578, .0088)],
                  rows=[(.0125, 0, (.0009, .0012, .0040, .0046), 0, 1), (.017, 0, (.0007, .0010, .0030), 0, 0), (.009, 0, (.0008, .0012), .35, 0), (.017, 0, (.0030, .0010, .0007), 0, 0), (-.0125, 0, (.0009, .0012, .0040, .0046), 0, 1)]),
    'touring': dict(N=72, deep=.0068, grooves=[(.62, .0066), (.225, .0100), (-.205, .0100), (-.60, .0082)],
                    rows=[(.0050, .002, (.0004, .0008, .0022, .0026), 0, 1), (.0120, .003, (.0004, .0005, .0016), .3, 1), (.0060, 0, (.0004, .0004), .1, 1), (.0120, .003, (.0016, .0005, .0004), .6, 1), (-.0060, .002, (.0010, .0014, .0026, .0030), 0, 1)]),
    'arrow': dict(N=56, deep=.0074, grooves=[(.52, .0060), (.135, .0092), (-.135, .0092), (-.52, .0060)],
                  rows=[(.0200, .004, (.0036, .0040, .0046, .0050), .62, 1), (.0360, .006, (.0016, .0040, .0044), 0, 0), (0, 0, (.0003, .0003), 0, 0), (.0360, .006, (.0016, .0040, .0044), 0, 0), (.0200, .004, (.0036, .0040, .0046, .0050), .62, 1)]),
    'nineties': dict(N=60, deep=.0074, grooves=[(.50, .0094), (0, .0110), (-.50, .0094)],
                     rows=[(.0120, 0, (.0034, .0036, .0040, .0044), 0, 1), (.0190, 0, (.0032, .0032, .0032), .4, 1), (-.0190, 0, (.0032, .0032, .0032), 0, 1), (-.0120, 0, (.0034, .0036, .0040, .0044), .4, 1)]),
    'muscle': dict(N=58, deep=.0078, zig=.0032, grooves=[(.60, .0070), (.215, .0074), (-.215, .0074), (-.60, .0070)],
                   rows=[(.0060, 0, (.0040, .0040, .0046, .0050), 0, 1), (.0070, 0, (.0022, .0008, .0022), .25, 1), (.0060, 0, (.0020, .0008, .0020), .6, 1), (.0070, 0, (.0022, .0008, .0022), 0, 1), (.0060, 0, (.0040, .0040, .0046, .0050), .5, 1)]),
    'gravel': dict(N=38, deep=.0100, grooves=[(.60, .0100), (.20, .0084), (-.20, .0084), (-.60, .0100)],
                   rows=[(.0030, 0, (.0125, .0125, .0130, .0135), 0, 1), (.0060, 0, (.0100, .0110), .5, 1), (0, 0, (.0100, .0100), .05, 1), (-.0060, 0, (.0100, .0110), .5, 1), (-.0030, 0, (.0125, .0125, .0130, .0135), 0, 1)]),
    'suv': dict(N=54, deep=.0086, zig=.0016, grooves=[(.60, .0088), (.205, .0108), (-.205, .0108), (-.60, .0088)],
                rows=[(.0080, 0, (.0040, .0044, .0056, .0062), 0, 2), (.0140, .003, (.0036, .0014, .0014), .3, 1), (.0110, 0, (.0014, .0008, .0014), .1, 2), (.0140, .003, (.0036, .0014, .0014), .8, 1), (.0080, 0, (.0040, .0044, .0056, .0062), .5, 2)]),
    'semi': dict(N=34, deep=.0058, grooves=[(.30, .0086), (-.30, .0086)],
                 rows=[(.0420, .010, (.0003, .0040, .0052, .0048, .0010, .0004), 0, 0), (.0300, 0, (.0003, .0003, .0003), 0, 0), (.0420, .010, (.0003, .0040, .0052, .0048, .0010, .0004), .5, 0)]),
}


def make_tyre(d):
    """t: tread (a name out of TREADS), square (shoulders: 1 round, .6 blocky), protector, ribs ('fields', 'full', None), lugs (blocks that climb
    down the side), line (a coloured ring: (how far up the side 0..1, width, colour))."""
    t, f, WR, R = d.o.tyre, d.f, d.WR, d.R; side, top = flank(d), crown(d); n = S.pick(28, 56, 128); L = S.LEVEL; edge = f - .0165; sq = t.get('square', 1.0); shoulder = WR - .0175 * sq
    mv = lambda r: R + r - .262 if r <= .28 else WR - .035 + (r - .315) * (shoulder - WR + .035) / .0175 if r >= .315 else R + .018 + (r - .28) * (WR - .035 - R - .018) / .035
    if L == 2:
        row = [(r, 0) for r in (.2590, .2630, .2641, .2655, .2668, .2680, .2692, .2705, .2720, .2735, .2747, .2756)]
        for r in (.2768, .2781, .2794): row += [(r - .0004, 0), (r - .00015, .00035), (r + .00015, .00035), (r + .0004, 0)]
        row += [(.2806, 0), (.2809, .0005), (.2819, .0005), (.2822, 0), (.2900, 0), (.2960, 0), (.3030, 0), (.3100, 0), (.3134, 0), (.3137, .0005), (.3148, .0005), (.3151, 0), (.3195, 0), (.3240, 0), (.3285, 0), (.3290, .0004), (.3300, .0004), (.3305, 0), (.3325, 0)]
    else: row = [(r, 0) for r in S.pick((.2590, .2650, .2700, .2756, .3000, .3240, .3325), (.2590, .2630, .2655, .2680, .2705, .2735, .2756, .2800, .2990, .3150, .3240, .3325), ())]
    outer = [(mv(r), float(side(np.array(mv(r)))) + h) for r, h in row]
    turned(outer[::-1], n, 'trim', RUBBER, smooth=34, name='sidewall')
    turned([(mv(r), -float(side(np.array(mv(r))))) for r in S.pick((.259, .27, .30, .3325), (.259, .265, .2705, .2756, .30, .324, .3325), (.255, .259, .265, .2705, .2756, .28, .30, .315, .324, .3325))], S.pick(28, 40, 64), 'trim', RUBBER, smooth=34, name='sidewall in')
    for u, w, col in (t.get('line') and [t['line']] or []):
        r = R + .018 + (WR - .035 - R - .018) * u; q = np.array([r - w / 2, r - w / 2 + .0002, r + w / 2 - .0002, r + w / 2]); turned([(a, b + h) for a, b, h in zip(q, side(q), (0, .0004, .0004, 0))][::-1], n, 'trim', col, name='side line')
    # ---- tread
    T = TREADS[t.get('tread', 'sport')]; half = f - .0205; G = [(u * half, w) for u, w in T['grooves']]; N = T['N']; p_ = TAU / N * WR; zig = T.get('zig', 0)
    ends = [edge] + [v for g, w in G for v in (g + w / 2, g - w / 2)] + [-edge]; rows = [(ends[2 * i + 1], ends[2 * i]) for i in range(len(G) + 1)]     # (inner x, outer x) of every row, from the outside in
    def lay(i):
        """How row i runs: its stations across the tyre, where a cut is at x (metres round the tyre) and how wide."""
        x0, x1 = rows[i]; lean, bow, gaps, shift, fine = T['rows'][i]; a, b = (x0, x1) if abs(x0) <= abs(x1) else (x1, x0); u = lambda x: (x - a) / (b - a)
        way = lambda x: lean * u(x) + bow * 4 * u(x) * (1 - u(x)) + shift * p_; wide = lambda x: float(np.interp(u(x), np.linspace(0, 1, len(gaps)), gaps))
        if i in (0, len(rows) - 1): sg = 1 if b > 0 else -1; xs = [a] + [a + (b - a) * q for q in ((.2, .4, .6) if bow or len(gaps) > 4 else (.22, .45)) if abs(a + (b - a) * q) < f - .038] + [sg * (f - m) for m in (.034, .0265, .021, .0165)]
        else: xs = [a + (b - a) * q for q in ((0, .33, .67, 1) if bow else (0, .5, 1) if len(gaps) > 2 else (0, 1))]
        return xs, way, wide, fine
    real = L == 2 or L == 1 and T['deep'] >= .0085        # coarse treads keep their blocks while driving, simpler ones
    if not real:                                          # turned grooves, and thin dark cuts
        xs = [-edge, -f + .0265, -f + .034]; pts = [(x, 0) for x in xs]
        if L == 1:
            for g, w in G[::-1]: pts += [(g - w / 2, 0), (g - w / 2 + .001, .006), (g + w / 2 - .001, .006), (g + w / 2, 0)]
        else: pts += [(0, 0)]
        pts += [(-x, 0) for x in xs[::-1]]
        turned([(float(top(np.array(x))) - h, x) for x, h in pts], n, 'trim', RUBBER, smooth=34, name='tread')
        if L == 1:
            for i in range(len(rows)):
                xs, way, wide, _ = lay(i); out = i in (0, len(rows) - 1)
                if max(wide(x) for x in xs) < .0018: continue
                if out: xs = [x for x in xs if abs(x) > f - .05] or xs[-3:]
                xs = np.array(xs); w = np.array([max(.0008, wide(x)) for x in xs]) / 2; s = np.array([way(x) for x in xs]); z = np.array(sorted(pts)); r = np.interp(xs, z[:, 0], top(z[:, 0])) + .0003
                P = np.stack([out3(ring2(r, (s + q * w) / WR), xs) for q in (-1, 1)]); p = grid(P, 'trim', 0x030304, name='tread'); outwards(p); around(p, N)
        return
    # best version: every block of the tread stands by itself on the carcass, with real gaps between
    deep = lambda x: np.interp(f - np.abs(x), [.0165, .021, .032], [.0004, T['deep'] * .45, T['deep']])
    def under(x, extra=0.0):                              # a point below the surface, straight in from it
        x = np.asarray(x, float); sl = (top(x + 2e-4) - top(x - 2e-4)) / 4e-4; q = np.sqrt(1 + sl * sl); h = deep(x) + extra; return x + sl / q * h, top(x) - h / q
    xs = np.array([-f + m for m in (.0165, .021, .0265, .034, .045)] + [q * half for q in (-.5, -.25, 0, .25, .5)] + [f - m for m in (.045, .034, .0265, .021, .0165)]); bx, br = under(np.sort(xs))
    turned(list(zip(br, bx)), S.pick(0, 40, n), 'trim', GROOVE, smooth=60, name='carcass')
    def block(X_, S_):
        """One block from a net of points: x across the tyre, s metres round it."""
        P = out3(ring2(top(X_), S_ / WR), X_); a, b = P.shape[:2]; F = [(i * b + j, i * b + j + 1, (i + 1) * b + j + 1, (i + 1) * b + j) for i in range(a - 1) for j in range(b - 1)]
        rim = [(0, j) for j in range(b)] + [(i, b - 1) for i in range(1, a)] + [(a - 1, j) for j in range(b - 2, -1, -1)] + [(i, 0) for i in range(a - 2, 0, -1)]
        ux, ur = under(X_, .0003); Q = out3(ring2(ur, S_ / WR), ux); m = len(rim); k = a * b
        V = np.concatenate([P.reshape(-1, 3), np.array([P[i] for i in rim]), np.array([Q[i] for i in rim])])
        F += [(k + i, k + m + i, k + m + (i + 1) % m, k + (i + 1) % m) for i in range(m)]
        c = np.concatenate([np.tile(lin(RUBBER), (k + m, 1)), np.tile(lin(GROOVE), (m, 1))])
        v = V[list(F[0])]; nn = np.cross(v[1] - v[0], v[2] - v[0])            # facing out: the first face must look away from the axle
        if nn @ np.array([0, *v[0][1:]]) < 0: F = [f_[::-1] for f_ in F]
        return around(Part(V, F, 'trim', c, smooth=30, name='tread'), N)
    for i in range(len(rows)):
        xs, way, wide, fine = lay(i)
        if L == 1: xs, fine = [xs[0], *[x for x in xs if abs(abs(x) - f + .0265) < 1e-6], xs[-1]], 0
        xs = np.array(xs, float); lo = np.array([way(x) + wide(x) / 2 for x in xs]); hi = np.array([way(x) + p_ - wide(x) / 2 for x in xs]); m = fine + 1
        for j in range(m):
            a, b = lo + (hi - lo) * j / m + (.0004 if j else 0), lo + (hi - lo) * (j + 1) / m - (.0004 if j < fine else 0); ns = max(1, round(128 / N / m)) + (1 if zig and m == 1 else 0) if L == 2 else 1; u = np.linspace(0, 1, ns + 1)[None]
            X_ = np.repeat(xs[:, None], ns + 1, 1); S_ = a[:, None] * (1 - u) + b[:, None] * u
            if zig:                                       # the grooves run in zigzag: both edges of every inner row lean the same way
                z = zig * (1 - 2 * np.abs(((j + u) / m) - .5) * 2) * (np.abs(X_) < f - .036); X_ = X_ + z * (1 if i % 2 else -1)
            block(X_, S_)
    if L < 2: return
    if not zig and t.get('tread') != 'semi':
        for g, w in G:                                    # wear bars across the grooves
            x = np.array([g - w / 2 - .0002, g + w / 2 + .0002]); r = top(x) - T['deep'] * .76; b = top(x) - T['deep'] - .0006
            P = np.array([out3(ring2(q, s / WR), x) for q, s in ((b, -.0056), (r, -.0045), (r, .0045), (b, .0056))]); p = grid(P, 'trim', 0x101114, name='wear bars', smooth=20); outwards(p); around(p, 8, .02)
    if t.get('lugs'):                                     # the shoulder blocks go on down the side
        r = np.array([shoulder - .0002, shoulder - .006, shoulder - .015, shoulder - .021]); w = p_ * .30; mid = (T['rows'][0][0] + p_ / 2 + T['rows'][0][3] * p_) / WR; X = side(r); V = []
        for q, h in ((-1, -.0002), (-.88, .0022), (.88, .0022), (1, -.0002)): V.append(out3(ring2(r, mid + q * w * np.array([1.05, 1, .86, .74]) / WR), X + h * np.array([1, 1, .8, -.1])))
        p = grid(np.array(V), 'trim', RUBBER, smooth=20, name='lugs'); outside(p); around(p, N)
    ribs = t.get('ribs', 'fields')
    if ribs:                                              # fine ribs like the milling of a coin
        r = np.array([mv(q) for q in ((.3164, .3200, .3240, .3276) if ribs == 'fields' else (.2830, .2862, .2890))]); X = side(r); V = []; r1 = r.mean()
        for q, h in ((-.0011, -.0002), (0, .00055), (.0011, -.0002)): V.append(out3(ring2(r, q / r1 + (r - r1) * (1.6 if ribs == 'fields' else 0)), X + h))
        p = grid(np.array(V), 'trim', 0x1b1c21, smooth=20, name='fine ribs'); outside(p)
        around(p, 0, angles=[i * TAU / 8 + (j - 9.5) * .0184 for i in range(8) for j in range(20)] if ribs == 'fields' else [i * TAU / 240 for i in range(240)])


def outwards(p):
    """Turn a patch that lies round the axle to look away from it."""
    v = p.V[list(p.F[0])]; nn = np.cross(v[1] - v[0], v[2] - v[0])
    if nn @ np.array([0, *v[0][1:]]) < 0: p.F = [f_[::-1] for f_ in p.F]
    return p


def outside(p):
    """Turn a patch on the wheel's outer side to look out."""
    a = sum(np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]])[0] for f in p.F)
    if a < 0: p.F = [f_[::-1] for f_ in p.F]
    return p


def tyre_words(d, far):
    """The tyre's maker, model, size and small print, raised on the outer side. words=(maker, model); loud: a colour for big painted letters, with
    cap for their height; model is painted as well if both=True."""
    t = d.o.tyre; L = S.LEVEL; side = flank(d); wall = 0x2a2b30 if L == 2 else None; big, mid_, small = 0x73767d, 0x5d6067, 0x494b52; R, WR = d.R, d.WR; maker, model = t['words']
    w = d.f * 2000; lo, hi = R + .0215, WR - .0375; rm = (lo + hi) / 2; H = hi - lo; s = min(1.0, H / .0325) if H < .0325 else 1; rin = R * 2000 / 25.4; inch = t.get('inch') or max(15, int(round((R - .008) * 2 / .0254)))
    size = '%d/%d %s%d' % (round(w / 5) * 5, round((WR - R) / (d.f * 2) * 20) * 5, 'ZR' if t.get('fast', True) else 'R', inch); load = '(%dY) XL' % (91 + int(d.f * 80)) if t.get('fast', True) else '%d V' % (90 + int(d.f * 80))
    say = lambda q, cap, r, ph, col, h=.0008, **kw: word(q, cap, on_side(side, r, ph), far, h, 'trim', col, wall if cap > .007 else None, **kw)
    loud = t.get('loud'); cap = t.get('cap', .0180 * s); style = dict(bold=t.get('bold', .026), space=t.get('space', 1.22), shear=t.get('shear', .22)); half = np.ptp(glyphs(maker, res=1, **style)[0][:, 0]) * cap / .73 / 2 / rm
    for i in (0, 1): say(maker, cap, rm, i * PI, loud or big, .0010, res=S.pick(1, 1, 2), **style)
    q2 = t.get('both') and loud or mid_
    if L == 1:
        if t.get('both'):
            for i in (0, 1): say(model, cap * .8, rm, i * PI + PI / 2, q2, res=1, **style)
        else: say(size, .0110 * s, rm, PI / 2, mid_, bold=.02)
        return
    for i in (0, 1):
        q = i * PI
        if t.get('both'): say(model, cap * .8, rm, q + PI / 2, q2, res=2, **style); a = q + half + (PI / 2 - half) * .50 - .10
        else: say(model, .0125 * s, rm + .001, q + max(1.02, half + .34), mid_, bold=.030, space=1.12, shear=style['shear'], res=2); a = q + max(1.80, half + 1.0)
        say(size, .0100 * s, rm + .0035 * s, a, mid_, bold=.024, space=1.06, res=2); say(load, .0055 * s, rm - .0080 * s, a, mid_, bold=.015, space=1.1)
        say('TREADWEAR %d  TRACTION AA  TEMPERATURE A' % t.get('wear', 220), .0032, lo - .0010, q + .02, small, space=1.12); say('TUBELESS  STEEL BELTED RADIAL', .0034, hi + .0018, q + 1.02, small, space=1.12)
        say('MAX LOAD %s  MAX PRESS 340 KPA (50 PSI) COLD' % ('600 KG (1323 LBS)' if d.front else '875 KG (1929 LBS)'), .0030, hi + .0018, q + 1.82, small, space=1.08)
        for z in (.57, 2.45): say('TWI', .0038, hi + .0085, q + z, small, bold=.01)
        if t.get('bars', True) and not loud:              # an arrow-like bar either side of the name
            for z in (-1, 1):
                for ra, rb, wa, wb in ((-.0078, -.0053, .058, .062), (-.0033, -.0008, .046, .050)): p = grid(np.array([out3(ring2(np.array([r, r]), q + z * np.array([half + .045, half + .045 + k])), side(np.array(r)) + .0008) for r, k in ((rm + ra * s, wa), (rm + rb * s, wb))]), 'trim', small, name='letters'); outside(p)


# ------------------------------------------------------------------------------------------------ rim designs

def Rim(d, n, X, windows, ro, **o):
    """What a design returns. n sectors round the axle; X(Q) the face; windows: outlines cut right through, for the sector at the top; ro where they
    end. Options: face, hubface, side, back, well: (slot, colour); edge: see edges(); depth(r) front to back; pockets: [dict(L, deep, wall, floor, slits)];
    border: an outline inside which the face is hubface; rface, lip, lipcol; hub 'holes' 'well' 'lock' 'plain'; pcd, bolts, bolt0, bolt, hole, sink, capr, cap, emblem;
    valve: angle; struts: function(d) for extra pieces; rivets (count, radius, colour)."""
    q = SimpleNamespace(n=n, X=X, windows=windows, ro=ro, face=('metal', MILLED), hubface=None, side=('gloss', BLACKG), back=None, well=('gloss', WELL), edge=dict(kind='milled'), depth=None, pockets=[], border=None,
                        rface=d.R - .0050, lip='slim', lipcol=0xe6e9ee, hub='holes', pcd=.056, bolts=5, bolt0=0.0, bolt=dict(kind='bolt', col=0x858a93), hole=.0150, sink=.012, capr=.0318, cap=dict(ring=0xc9ced6, dish=0x0b0c0f), emblem=None,
                        valve=PI / n, struts=None, rivets=None)
    q.__dict__.update(o)
    if q.depth is None: q.depth = pchip([.04, .08, .13, .20, .27], [.030, .033, .029, .024, .028])
    if q.back is None: q.back = q.side
    return q


def dish(d, D, pts=((.12, 1.0), (.24, 1.0), (.34, .94), (.52, .70), (.72, .36), (.88, .13), (.98, .02), (1.0, 0)), at=0.0, r=None):
    """A concave face: D deep at the hub; pts: (part of the radius r, part of D); at: how far its edge lies inside the lip."""
    r = r or d.R - .005; f = pchip([a * r for a, _ in pts], [d.e - at - D * b for _, b in pts]); return turned_surface(f)


def straight(r0, ph0, r1, ph1):
    """The angle, as a function of the radius, of a straight line between two points; w: shifted clockwise by that much (a number or one per radius)."""
    a, b = ring2(r0, ph0), ring2(r1, ph1); t = (b - a) / np.linalg.norm(b - a); al = math.atan2(t[0], t[1]); h = a[0] * math.cos(al) - a[1] * math.sin(al)
    return lambda r, w=0.0: al + np.arcsin(np.clip((h + w) / np.asarray(r, float), -1, 1))


def rr(a, b, st=.004): return np.linspace(a, b, max(2, int(round(abs(b - a) / st)) + 1))


def between(lo, hi, r0, r1, outer=.012, inner=.008, n=8):
    """A window: between two sides (angle as a function of the radius), from r0 to r1; outer, inner: how far its corners are cut back
    (one number or one for each side, clockwise side first)."""
    two = lambda q: q if isinstance(q, (tuple, list)) else (q, q); (oa, ob), (ia, ib) = two(outer), two(inner); r = rr(r0, r1)
    arc = lambda q, a, b: ring2(q, np.linspace(a, b, max(2, int(round(abs(b - a) * q / .004)) + 1)))
    return chain([ring2(r, lo(r)), arc(r1, float(lo(r1)), float(hi(r1))), ring2(r[::-1], hi(r[::-1])), arc(r0, float(hi(r0)), float(lo(r0)))], [ob, oa, ia, ib], n)


def apex(lo, hi, gap, a, b):
    """The smallest radius from which two sides stay gap apart."""
    r = np.linspace(a, b, 400); w = (np.asarray(hi(r)) - np.asarray(lo(r))) * r; bad = np.flatnonzero(w < gap); return float(r[min(len(r) - 1, bad[-1] + 1)]) if len(bad) else a


def edges(q, side=None):
    """How a spoke falls away from its face, as the segs of walls(). kind: 'milled' a hair of bright metal, then a painted side that spreads;
    'soft' a cast, rounded edge (w wide, h deep); 'forged' a crisp bright chamfer (w, h). swell, tuck: how far the side spreads, and draws back behind."""
    e = q.edge; t = q.depth; L = S.LEVEL; (sf, cf), (ss, cs) = q.face, side or q.side; k = e['kind']; sw, tu = e.get('swell', .0050), e.get('tuck', .0010); col = e.get('col')
    if k == 'milled':
        if L < 2: return [(S.pick([(0, 0), (lambda r: t(r) * .9, 0)], [(0, 0), (.0035, .0018), (.0130, sw * .85), (t, tu)], None), ss, cs, 'spoke sides')]
        return [([(0, 0), (.0009, .0009)], 'metal', col or 0xeef1f5, 'milled edge'), ([(.0009, .0009), (.0032, .0017), (.0085, sw * .55), (.0150, sw), (lambda r: t(r) * .80, sw * .9), (lambda r: t(r) * .97, tu + .001), (t, tu)], ss, cs, 'spoke sides')]
    w, h = e.get('w', .0045), e.get('h', .0045)
    if k == 'soft':
        m = S.pick(1, 2, 6); c = [(h * (1 - math.cos(a)), w * math.sin(a)) for a in np.linspace(0, PI / 2, m + 1)]
        return [(c + S.pick([(t, w)], [(t, w + tu)], [(lambda r: h + (t(r) - h) * .45, w + sw * .4), (lambda r: t(r) * .93, w + sw * .4), (t, w - .0008)]), sf if side is None and e.get('same', True) else ss, cf if side is None and e.get('same', True) else cs, 'spoke sides')]
    first = (S.pick([(0, 0), (h, w)], [(0, 0), (h, w)], [(0, 0), (h * .06, w * .10), (h * .92, w * .92), (h, w)]), e.get('slot', 'metal'), col or 0xeef1f5, 'chamfer')
    return [first, (S.pick([(h, w), (t, w)], [(h, w), (.6 * .025, w + sw * .5), (t, w)], [(h, w), (h + .0016, w + .0004), (lambda r: h + (t(r) - h) * .5, w + sw * .5), (lambda r: t(r) * .94, w + sw * .3), (t, w - .001)]), ss, cs, 'spoke sides')]


# ---- the designs. Each takes d (see measure) and options, most of them passed on to Rim; radii are given for a 262 mm rim and scaled by d.g

def fork5(d, n=5, half=((.040, .0240), (.060, .0205), (.090, .0172), (.130, .0162), (.175, .0200), (.210, .0290), (.249, .0450)), arm=.0118, split=.172, D=None, channel=None, **o):
    """n strong spokes that split in two just before the lip. arm: how thick the two branches are; split: where they part (0: they do not);
    channel (from, to, half width, depth): a groove milled along each spoke."""
    g = d.g; ro = d.R - .013; h = pchip([a * g for a, _ in half], [b * g for _, b in half]); sec = TAU / n; X = dish(d, D or (.040 if d.front else .058)); r0 = .0600 * g
    W = [between(lambda r: h(r) / r, lambda r: sec - h(r) / r, r0, ro, .020 * g, .013 * g)]
    if split: q = lambda r: (h(r) - arm * g) / r; W.append(between(lambda r: -q(r), q, split * g, ro - .0008, .0075 * g, .0060 * g))
    P = []
    if channel: a, b, w, deep = channel; P = [dict(L=between(lambda r: -w * g / r, lambda r: w * g / r, a * g, b * g, w * .9, w * .9), deep=deep)]
    return Rim(d, n, X, W, ro, **{**dict(edge=dict(kind='forged', w=.0046, h=.0042), pockets=P, valve=sec / 2), **o})


def dish5(d, n=5, deep=None, half=((.045, .0350), (.070, .0290), (.100, .0230), (.150, .0178), (.200, .0190), (.225, .0300)), bulge=.022, band=.030, **o):
    """Deep dish: a wide polished lip, and n full, rounded spokes set back inside it that come forward again to the hub. deep: how far back;
    band: the lip's width seen from the front; bulge: how far the middle comes forward."""
    g = d.g; ro = d.R - band * g; h = pchip([a * g for a, _ in half], [b * g for _, b in half]); sec = TAU / n; deep = deep or (.046 if d.front else .072); r = ro + .008
    f = pchip([.02 * g, .060 * g, .100 * g, .150 * g, .200 * g, r, r + .02], [d.e - deep + bulge * k for k in (1.0, .96, .66, .27, .05, 0, 0)])
    W = [between(lambda q: h(q) / q, lambda q: sec - h(q) / q, .066 * g, ro, .017 * g, .012 * g)]
    return Rim(d, n, turned_surface(f), W, ro, **{**dict(rface=r, lip='deep', edge=dict(kind='soft', w=.0070, h=.0090), depth=pchip([.04, .10, .17, .27], [.034, .032, .026, .026]), pcd=.0570, valve=sec / 2), **o})


def rally(d, n=8, w=.0125, D=.016, step=.014, **o):
    """n short, thick, straight spokes and a stepped lip, cast in one piece."""
    g = d.g; ro = d.R - .024 * g; sec = TAU / n; h = pchip([.050 * g, .085 * g, .15 * g, ro - .014, ro], [w * 1.12, w, w * 1.02, w * 1.22, w * 1.62]); r = ro + .0085
    f = pchip([.02, .075 * g, .11 * g, .17 * g, ro, r + .02], [d.e - step - D * k for k in (1, 1, .84, .42, 0, 0)])
    W = [between(lambda q: h(q) / q, lambda q: sec - h(q) / q, .0790 * g, ro, .015 * g, .0125 * g)]
    return Rim(d, n, turned_surface(f), W, ro, **{**dict(rface=r, lip='step', edge=dict(kind='soft', w=.0040, h=.0050, swell=.002), depth=pchip([.04, .10, .17, .27], [.032, .030, .026, .024]), valve=sec / 2, bolts=4, bolt0=sec / 2, pcd=.0500), **o})


def turbine(d, n=16, fill=.60, sweep=.42, lift=.0075, band=.026, deep=.020, D=.012, r0=.080, **o):
    """n turned blades like a fan's: every blade is tilted (lift: how far its leading edge stands up) and swept; a polished stepped lip.
    fill: how much of the way round is blade."""
    g = d.g; ro = d.R - band * g; sec = TAU / n; r1 = r0 * g; rf = ro + .0115
    sw = lambda r: sweep * (np.clip((np.asarray(r, float) - r1) / (ro - r1), -.2, 1.1)) ** 1.25 if np.ndim(r) == 0 and r >= r1 else sweep * np.sign(np.asarray(r, float) - r1) * np.abs((np.asarray(r, float) - r1) / (ro - r1)) ** 1.25
    base = pchip([.02, r1 * .8, r1, (r1 + ro) / 2, ro, rf + .02], [d.e - deep - D * k for k in (1, 1, .95, .45, 0, 0)])
    def X(Q):
        r = np.linalg.norm(Q, axis=-1); ph = np.arctan2(Q[..., 0], Q[..., 1]); u = (ph - sw(r)) / sec; u = u - np.round(u); k = ease((r - r1 - .002) / .016) * ease((ro + .001 - r) / .014)
        return base(r) - lift * k * (u / fill * 2 * .5 + .5)
    hw = lambda r: sec * fill / 2 * np.interp(r, [r1, ro], [.86, 1.0])
    W = [between(lambda r: sw(r) + hw(r), lambda r: sw(r) + sec - hw(r), r1, ro, .0060 * g, .0045 * g)]
    return Rim(d, n, X, W, ro, **{**dict(rface=rf, lip='polished', edge=dict(kind='soft', w=.0016, h=.0022, swell=.0006), depth=pchip([.04, .10, .17, .27], [.024, .020, .019, .019]), valve=sec / 2 + sweep * .9, hub='holes', pcd=.0500, hole=.0128, sink=.014), **o})


def y5(d, n=5, spread=None, half=.0088, slot=.0042, neck=.106, D=None, **o):
    """n pairs of spokes that run side by side from the hub and part into a wide Y; their ends stand evenly round the lip. half: half a spoke's
    width; slot: half the gap inside a pair; neck: where they part."""
    g = d.g; ro = d.R - .013; sec = TAU / n; spread = spread or sec / 4; w = half * g; s = slot * g; rn = neck * g; X = dish(d, D or (.034 if d.front else .052))
    q0 = math.asin((s + w) / rn); arm = straight(rn, q0, ro, spread); wide = pchip([.04 * g, rn, .19 * g, ro], [w * .94, w, w * 1.04, w * 1.45]); r0 = .0665 * g
    inner = lambda r: np.where(np.asarray(r) < rn, np.arcsin(np.clip(s / np.asarray(r, float), -1, 1)), arm(r, -wide(r))); outer = lambda r: np.where(np.asarray(r) < rn, np.arcsin(np.clip((s + 2 * w * .97) / np.asarray(r, float), -1, 1)), arm(r, wide(r)))
    rs = .0790 * g; r = np.concatenate([rr(rs, rn, .003), rr(rn, ro)[1:]]); a = inner(r); up = ring2(r, a); arc = ring2(ro, np.linspace(a[-1], -a[-1], 14)); foot = ring2(rs, np.linspace(-a[0], a[0], 5))
    V = chain([up, arc, ring2(r[::-1], -a[::-1]), foot], [.012 * g, .012 * g, s * .7, s * .7], 8)
    W = [V, between(outer, lambda r: sec - outer(r), r0, ro, .012 * g, .012 * g)]
    return Rim(d, n, X, W, ro, **{**dict(valve=sec / 2, bolt0=0.0, pcd=.0560), **o})


def v10(d, n=10, half=.0056, D=None, foot=.0125, r0=.0745, spread=None, **o):
    """n slim V-spokes: 2n thin arms, evenly spaced at the lip, joined two by two at the hub. half: half an arm's width; foot: how far apart a V's arms start."""
    g = d.g; ro = d.R - .013; sec = TAU / n; X = dish(d, D or (.036 if d.front else .054)); r1 = r0 * g; w = pchip([.05 * g, .11 * g, .20 * g, ro], [half * g * k for k in (1.10, .94, 1.0, 1.35)])
    arm = straight(r1, foot * g * .5 / r1, ro, spread or sec / 4); inner = lambda r: arm(r, -w(r)); outer = lambda r: arm(r, w(r))
    a = apex(lambda r: -inner(r), inner, .0050 * g, r1, ro); b = apex(outer, lambda r: sec - outer(r), .0060 * g, .055 * g, ro)
    W = [between(lambda r: -inner(r), inner, a, ro, .0085 * g, .0018 * g), between(outer, lambda r: sec - outer(r), max(b, r1), ro, .0085 * g, .0040 * g)]
    return Rim(d, n, X, W, ro, **{**dict(valve=sec / 2, edge=dict(kind='milled', swell=.0034), pcd=.0560), **o})


def twin5(d, n=5, gap=.0135, bar=((.05, .0150), (.09, .0185), (.16, .0195), (.215, .0225), (.249, .0370)), D=None, **o):
    """n pairs of thick parallel bars. gap: half the slot between the two of a pair; bar: (radius, a bar's width)."""
    g = d.g; ro = d.R - .014; sec = TAU / n; b = pchip([a * g for a, _ in bar], [w * g for _, w in bar]); X = dish(d, D or (.030 if d.front else .044)); s = gap * g
    i = lambda r: np.arcsin(np.clip(s / np.asarray(r, float), -1, 1)); oo = lambda r: np.arcsin(np.clip((s + b(r)) / np.asarray(r, float), -1, 1)); a = apex(oo, lambda r: sec - oo(r), .020 * g, .05 * g, ro)
    W = [between(lambda r: -i(r), i, .0860 * g, ro, .010 * g, .0105 * g), between(oo, lambda r: sec - oo(r), a, ro, .016 * g, .009 * g)]
    return Rim(d, n, X, W, ro, **{**dict(edge=dict(kind='forged', w=.0050, h=.0055), valve=sec / 2, pcd=.0600), **o})


def blade5v(d, n=5, spread=RAD(19.5), half=((.05, .0085), (.10, .0095), (.17, .0125), (.249, .0215)), D=None, pocket=(.128, .236, .30), under=0x121419, twist=.05, **o):
    """n big V's of broad blades that widen towards the lip, a long dark wedge let into each blade, and thin black spokes set lower between them.
    pocket: (from, to, part of the blade's width)."""
    g = d.g; ro = d.R - .0115; sec = TAU / n; w = pchip([a * g for a, _ in half], [b * g for _, b in half]); X = dish(d, D or (.030 if d.front else .046)); r1 = .062 * g
    core = straight(r1, .0100 * g / r1, ro, spread); bend_ = lambda r: twist * ease((np.asarray(r, float) - r1) / (ro - r1)) * 0; arm = lambda r, k=0.0: core(r, k) + bend_(r)
    inner = lambda r: arm(r, -w(r)); outer = lambda r: arm(r, w(r)); a = apex(lambda r: -inner(r), inner, .0070 * g, r1, ro); b = apex(outer, lambda r: sec - outer(r), .024 * g, .055 * g, ro)
    W = [between(lambda r: -inner(r), inner, a, ro, .013 * g, .0026 * g), between(outer, lambda r: sec - outer(r), b, ro, .013 * g, .010 * g)]; P = []
    pa, pb, pw = pocket; pk = lambda r: w(r) * np.interp(r, [pa * g, pb * g], [.10, 1.0]) * pw * 1.6
    for sg in (1, -1): P.append(dict(L=between((lambda r: arm(r, -w(r) * .12 - pk(r) * .5)) if sg > 0 else (lambda r: -arm(r, -w(r) * .12 + pk(r) * .5)), (lambda r: arm(r, -w(r) * .12 + pk(r) * .5)) if sg > 0 else (lambda r: -arm(r, -w(r) * .12 - pk(r) * .5)), pa * g, pb * g, .0045 * g, .0012 * g), deep=.0070))
    def struts(d):
        """The thin black spokes behind: from under the hub star to the barrel."""
        q = d.rim; m = S.pick(3, 4, 12)
        for ph, r in ((0.0, rr(a - .012, ro + .004, .1)), (sec / 2, rr(b - .012, ro + .004, .1))):
            r = np.linspace(r[0], r[-1], m); P = [out3(ring2(v, ph), d.x(min(v, ro)) - .0205) for v in r]; pr = [(-.0040, .0085), (-.0030, .0098), (.0030, .0098), (.0040, .0085), (.0052, -.0080), (-.0052, -.0080)] if S.LEVEL else [(-.0040, .0095), (.0040, .0095), (.0050, -.0070), (-.0050, -.0070)]
            around(sweep(P, pr, 'gloss', under, up=(1, 0, 0), scale=lambda u: (1 + .5 * u ** 2, 1), smooth=30, name='lower spokes'), n)
    return Rim(d, n, X, W, ro, **{**dict(pockets=P, struts=struts, valve=sec * .25 + .1, edge=dict(kind='milled', swell=.0045)), **o})


def finey(d, n=9, half=.0062, stem=.0082, split=.138, D=None, r0=.066, spread=None, **o):
    """n fine Y-spokes, drawn deep into the wheel: stem and arms with a narrow rounded back. half: half an arm, stem: half the stem."""
    g = d.g; ro = d.R - .0115; sec = TAU / n; X = dish(d, D or (.050 if d.front else .098), ((.12, 1.0), (.22, .985), (.34, .90), (.52, .70), (.70, .44), (.86, .19), (.97, .035), (1.0, 0))); rs = split * g; s = stem * g; w = pchip([.05 * g, rs, .2 * g, ro], [half * g * k for k in (1, 1, 1, 1.5)])
    arm = straight(rs - .012 * g, (s - half * g * .9) / rs, ro, spread or sec / 4); st = lambda r: np.interp(r, [r0 * g, .085 * g, rs], [s * 1.30, s, s]); blend = lambda r: ease((np.asarray(r, float) - rs + .026 * g) / (.034 * g))
    outer = lambda r: np.arcsin(np.clip(st(r) / np.asarray(r, float), -1, 1)) * (1 - blend(r)) + np.maximum(arm(np.maximum(r, rs - .02 * g), w(r)), 0) * blend(r); inner = lambda r: arm(r, -w(r)); a = apex(lambda r: -inner(r), inner, .0050 * g, rs * .9, ro)
    W = [between(lambda r: -inner(r), inner, a, ro, .0085 * g, .0018 * g), between(outer, lambda r: sec - outer(r), r0 * g, ro, .0085 * g, .0085 * g)]
    return Rim(d, n, X, W, ro, **{**dict(edge=dict(kind='soft', w=.0024, h=.0032, swell=.002), depth=pchip([.04, .08, .13, .20, .27], [.032, .032, .026, .020, .022]), hub='lock', capr=.0485, valve=sec / 2), **o})


def aero(d, n=10, fill=.56, sweep=.30, sunk=.0062, slit=(.120, .240, .0042), D=.010, r0=.058, panel=0x14161b, **o):
    """A nearly closed face for little drag: n broad swept blades, dark panels sunk between them, and one slim slit through each panel.
    fill: how much of the way round is blade at the lip; slit: (from, to, half width)."""
    g = d.g; ro = d.R - .0125; sec = TAU / n; r1 = r0 * g; X = dish(d, D, ((.10, 1.0), (.20, .98), (.40, .72), (.62, .34), (.82, .08), (1.0, 0)), at=.0015)
    sw = lambda r: sweep * (1 - (1 - np.clip((np.asarray(r, float) - r1 * .8) / (ro - r1 * .8), 0, 1)) ** 1.8); hw = pchip([r1 * .8, r1, .12 * g, .19 * g, ro], [sec / 2 * k for k in (.52, .46, .40, .47, fill)])
    pan = between(lambda r: sw(r) + hw(r), lambda r: sw(r) + sec - hw(r), r1, ro, (.012 * g, .006 * g), .0062 * g); sa, sb, sh = slit
    mid = lambda r: sw(r) + sec - hw(r) - (.0085 + sh) * g / r; w = lambda r: sh * g * np.interp(r, [sa * g, sb * g], [.62, 1.0]) / r
    return Rim(d, n, X, [], ro, **{**dict(pockets=[dict(L=pan, deep=sunk, floor=('gloss', panel), wall=('gloss', panel), slits=[between(lambda r: mid(r) - w(r), lambda r: mid(r) + w(r), sa * g, sb * g, sh * g * .9, sh * g * .55)])], edge=dict(kind='milled'), hub='plain', pcd=.056, sink=.030, capr=.0400,
                                      depth=pchip([.04, .10, .17, .27], [.024, .020, .018, .020]), valve=sec * .8 + sweep), **o})


def mesh(d, n=16, half=.0040, r0=.070, D=.016, **o):
    """Cross-lace: two families of thin spokes that cross, n nodes at the hub. For a classic look with lip='polished' and rivets."""
    g = d.g; ro = d.R - o.pop('band', .022) * g; sec = TAU / n; r1 = r0 * g; w = half * g; rf = ro + .0095; at = o.pop('deep', .014)
    f = pchip([.02, r1, .14 * g, ro, rf + .02], [d.e - at - D * k for k in (1, 1, .45, 0, 0)]); up = straight(r1, 0, ro, sec); dn = straight(r1, sec, ro, 0); rc = apex(lambda r: up(r), lambda r: sec - up(r) + 1e-9, 0, r1, ro); q = np.linspace(r1, ro, 600); rc = float(q[np.argmin(np.abs(up(q) - sec / 2))])
    e = lambda a, b, s0, s1, r_a, r_b, k0, k1: between(a, b, r_a, r_b, k1, k0); W = []
    lo, hi = lambda r: up(r, -w), lambda r: dn(r, w)      # outer triangle: above the crossing, between arm up (now on the right) and arm dn (on the left)
    a = apex(hi, lo, .0035 * g, rc, ro); W.append(between(hi, lo, a, ro, .0050 * g, .0014 * g))
    lo2, hi2 = lambda r: up(r, w), lambda r: dn(r, -w); b = r1 + (rc - r1) * np.linspace(0, 1, 200); k = (hi2(b) - lo2(b)) * b; b1 = float(b[np.flatnonzero(k > .0035 * g)[-1]]); W.append(between(lo2, hi2, r1 + .002, b1, .0014 * g, .0040 * g))
    # the diamond round phi 0: the sides change over where the arms cross
    L_ = lambda r: np.minimum(up(r, -w), dn(r, -w)); c1 = apex(lambda r: -L_(r), L_, .0035 * g, r1, rc); c = np.linspace(rc, ro, 300); k = 2 * L_(c) * c; c2 = float(c[np.flatnonzero(k > .0035 * g)[-1]]); W.append(between(lambda r: -L_(r), L_, c1, c2, .0014 * g, .0014 * g))
    return Rim(d, n, turned_surface(f), W, ro, **{**dict(rface=rf, lip='polished', edge=dict(kind='soft', w=.0016, h=.0024, swell=.001), depth=pchip([.04, .10, .17, .27], [.024, .018, .016, .018]), valve=sec / 2, pcd=.0500, hole=.0128), **o})


def steel(d, n=12, **o):
    """A pressed steel wheel with a ring of openings and a chromed hub cap."""
    g = d.g; ro = d.R - .024 * g; sec = TAU / n; r1, r2 = .150 * g, .192 * g; rf = ro + .012
    f = pchip([.02, .075 * g, .100 * g, .130 * g, .165 * g, .200 * g, ro, rf + .02], [d.e - q for q in (.044, .044, .036, .026, .024, .030, .040, .042)]); w = lambda r: sec / 2 - .0075 * g / r
    return Rim(d, n, turned_surface(f), [between(lambda r: sec / 2 - w(r) * .86, lambda r: sec / 2 + w(r) * .86, r1, r2, .009 * g, .009 * g)], ro, **{**dict(rface=rf, lip='deep', face=('gloss', 0x2a2c31), edge=dict(kind='soft', w=.0022, h=.0034, swell=0), depth=lambda r: np.full(np.shape(r), .0075), hub='plain', capr=.0720, cap=dict(kind='dome', ring=0xdfe3e8, dish=0xdfe3e8, high=.030), sink=.018, valve=sec / 2), **o})


# ------------------------------------------------------------------------------------------------ building a rim

def pin(L, B):
    """Give an outline a corner wherever it crosses the border B, so that two finishes can meet there."""
    B0, B1 = B, np.roll(B, -1, 0); out = []
    for a, b in zip(L, np.roll(L, -1, 0)):
        out.append(a); u, v = b - a, B1 - B0; k = u[0] * v[:, 1] - u[1] * v[:, 0]; w = B0 - a; t = np.where(np.abs(k) > 1e-14, (w[:, 0] * v[:, 1] - w[:, 1] * v[:, 0]) / np.where(k == 0, 1, k), -1); s = np.where(np.abs(k) > 1e-14, (w[:, 0] * u[1] - w[:, 1] * u[0]) / np.where(k == 0, 1, k), -1)
        for q in sorted(t[(t > .02) & (t < .98) & (s >= 0) & (s <= 1)]): out.append(a + u * q)
    return np.array(out)


def part_of(p, B, slot, col, name):
    """Take what lies inside the border B out of a piece and give it its own finish."""
    mid = np.array([p.V[list(f)].mean(0) for f in p.F]); k = inside_many(B, np.stack([-mid[:, 2], mid[:, 1]], 1)); V, N, C = p.V, p.N, p.C
    for new, F in ((True, [f for f, q in zip(p.F, k) if q]), (False, [f for f, q in zip(p.F, k) if not q])):
        if not F and new: continue
        u, inv = np.unique([i for f in F for i in f], return_inverse=True); it = iter(inv.tolist()); F2 = [tuple(next(it) for _ in f) for f in F]
        if new: Part(V[u], F2, slot, col, smooth=p.smooth, name=name, N=None if N is None else N[u])
        else: p.V, p.F, p.N, p.C = V[u], F2, None if N is None else N[u], C[u]
    return p


def make_rim(d):
    q, L, X = d.rim, S.LEVEL, d.rim.X; n = S.pick(28, 56, 128); many = lambda l, k=q.n: [rot2(l, i * TAU / k) for i in range(k)]
    W = [neat(l) for l in q.windows]; P = [neat(p['L'], .8) for p in q.pockets]; B = q.border
    if B is not None: B = np.asarray(B, float); W = [pin(l, B) for l in W]; P = [pin(l, B) for l in P]
    m = S.pick(6, 10, 26); bolt = ccw(circ(q.hole, m, 0, (0, q.pcd))); bolts = [rot2(bolt, q.bolt0 + i * TAU / q.bolts) for i in range(q.bolts)] if q.hub == 'holes' and L else []
    holes = [h for l in (*W, *P) for h in many(l)] + bolts; rc = q.capr; centre = circ(rc, S.pick(12, 24, 56)); solid = circ(q.rface, n)
    more = strew(solid, holes + [centre], .0085) if L == 2 else []
    p = sheet([solid], holes + [centre], X, *q.face, name='face', more=more, lines=[] if B is None else [np.concatenate([B, B[:1]])])
    if B is not None: part_of(p, B, *q.hubface, 'hub star')
    for l in W:
        with gather() as g: walls(l, X, edges(q), q.n)
        if B is not None:
            for p in [p for p in g if p.name in ('milled edge', 'chamfer') or (p.slot, L) == (q.face[0], 0)]: part_of(p, B, *q.hubface, 'hub star')
    for l, o in zip(P, q.pockets):                        # what is let into the face
        deep = o['deep']; ws, wc = o.get('wall', q.side); fs, fc = o.get('floor', (ws, wc)); a = min(.0030, deep * .45)
        if L == 2: segs = ([([(0, 0), (.0007, .0007)], 'metal', q.edge.get('col') or 0xeef1f5, 'milled edge')] if q.edge['kind'] == 'milled' else []) + [([(.0007, .0007) if q.edge['kind'] == 'milled' else (0, 0), (deep * .25, a * .5), (deep - .0011, a), (deep, a + .0009)], ws, wc, 'pocket')]
        else: segs = [([(0, 0), (deep, a)], ws, wc, 'pocket')]
        with gather() as g: walls(l, X, segs, q.n)
        if B is not None:
            for p in [p for p in g if p.name == 'milled edge']: part_of(p, B, *q.hubface, 'hub star')
        F = inset(l, segs[-1][0][-1][1]); low = lambda Q, deep=deep: X(Q) - deep; slits = [neat(s, .7) for s in o.get('slits', [])]
        around(sheet([F], slits, low, fs, fc, name='pocket', more=strew(F, slits, .0085) if L == 2 else []), q.n)
        for s in slits: walls(s, low, [([(0, 0), (.0008, .0006), (.0045, .0010)] if L == 2 else [(0, 0), (.0045, .0006)], fs, fc, 'slits')], q.n)
    if L == 2 and W:                                      # the back of the spokes
        last = max(0, edges(q)[-1][0][-1][1] - .0008); sheet([circ(q.ro + .0015, 64)], [h for l in W for h in many(inset(l, last))] + [circ(.030, 24)], lambda Q: X(Q) - q.depth(np.linalg.norm(Q, axis=-1)), *q.back, face=-1, name='spoke backs')
    if q.struts: q.struts(d)
    make_lip(d, n); hub(d)
    if L: fittings(d)
    if q.rivets and L:
        k, r, col = q.rivets; x = d.x(r); around(peg([(.0034, -.001), (.0034, .0012), (.0027, .0021), (0, .0023)] if L == 2 else [(.0034, 0), (0, .0022)], S.pick(4, 5, 6), 'metal', col, (x, r, 0), (1, 0, 0), smooth=25, name='rivets'), k, TAU / k / 2)


LIPS = {  # from the face's edge (radius against rface, height against the face there) to the tyre (radius against the rim, height against the lip)
    'slim': ([(0, 0), (.00015, -.0005), (.00065, -.0005), (.0008, .0002)], [(-.0034, .0011), (-.0022, .0014), (-.0010, .0010), (-.0001, -.0002), (.0004, -.0020), (.0006, -.0050)]),
    'deep': ([(0, 0), (.0004, -.0008), (.0012, -.0008), (.0018, .0002), (.0050, .0012), (.0080, .0040), (.0095, .0080)], [(-.0118, -.0120), (-.0110, -.0060), (-.0092, -.0026), (-.0062, -.0010), (-.0050, -.0006), (-.0046, .0008), (-.0034, .0013), (-.0022, .0014), (-.0010, .0010), (-.0001, -.0002), (.0004, -.0020), (.0006, -.0050)]),
    'polished': ([(0, 0), (.0004, -.0007), (.0011, -.0007), (.0016, .0002), (.0030, .0006), (.0046, .0022), (.0052, .0050)], [(-.0086, -.0060), (-.0078, -.0030), (-.0060, -.0012), (-.0050, -.0008), (-.0046, .0006), (-.0034, .0012), (-.0022, .0014), (-.0010, .0010), (-.0001, -.0002), (.0004, -.0020), (.0006, -.0050)]),
    'step': ([(0, 0), (.0010, .0003), (.0022, .0016), (.0028, .0040)], [(-.0102, -.0065), (-.0092, -.0030), (-.0070, -.0012), (-.0048, -.0002), (-.0034, .0008), (-.0022, .0012), (-.0010, .0009), (-.0001, -.0002), (.0004, -.0020), (.0006, -.0050)]),
}


def make_lip(d, n):
    """The outer flange, the barrel you look into, and the inner flange."""
    q, L = d.rim, S.LEVEL; R, e, rf, xf, ro = d.R, d.e, q.rface, d.x(q.rface), q.ro; a, b = LIPS[q.lip]; prof = [(rf + r, xf + h) for r, h in a] + [(R + r, e + h) for r, h in b]
    if L < 2: k = [0, len(a) - 1, len(a), len(prof) - 6, len(prof) - 4, len(prof) - 1] if len(a) > 4 else [0, len(prof) - 5, len(prof) - 1] if not L else [0, len(a), len(prof) - 4, len(prof) - 1] if q.lip == 'slim' else [0, len(a) - 1, len(a), len(prof) - 5, len(prof) - 1]; prof = [prof[i] for i in sorted(set(k))]
    prof = [p for i, p in enumerate(prof) if not i or p[0] > prof[i - 1][0] - 1e-6 or i > len(prof) - 3]
    turned(prof[::-1], n, 'metal' if q.lipcol is not None and not isinstance(q.lipcol, tuple) else q.lipcol[0], q.lipcol if not isinstance(q.lipcol, tuple) else q.lipcol[1], smooth=38, name='lip')
    b = min(float(q.X(ring2(ro, t)[None])[0]) for t in np.linspace(0, TAU / q.n, 9)); i = -d.f + .0085; far = ro > R - .020; b2 = b - (.062 if far else .034); ws, wc = q.well
    prof = [(ro + .0018, b - .010), (ro + .0002, b - .018)] + ([(ro, b - .046), (ro - .0016, b - .0485), (ro - .0028, b - .052)] if far else [(ro + .0002, b - .024)])
    k = len(prof); prof += [(R - .0255, b2), (R - .0285, b2 - .004), (R - .0290, b2 - .008), (R - .0290, b2 - .036), (R - .0282, b2 - .041), (R - .0220, b2 - .056), (R - .0212, b2 - .060), (R - .0190, i + .020), (R - .0165, i + .008), (R - .0120, i + .0025), (R - .0050, i + .0005), (R - .0020, i)]
    if L < 2: prof = [prof[j] for j in ([0, k, k + 3, k + 11] if not L else [0, 1, k - 1, k, k + 2, k + 3, k + 5, k + 8, k + 11])]
    turned(prof, S.pick(20, 40, 96), ws, wc, smooth=40, name='barrel')
    if L: turned([(R - .0020, i), (R - .0008, i - .0010), (R + .0002, i + .0010), (R + .0005, i + .004)], S.pick(20, 40, 64), ws, wc, smooth=50, name='barrel')
    if L == 2:
        for x, r in ((b2 + .0006, R - .0253), (b2 - .0485, R - .0251)): turned([(r, x + .0009), (r - .0004, x + .0004), (r - .0004, x - .0004), (r, x - .0009)], 96, 'metal', 0x8b9098, smooth=50, name='barrel')


def nut(d, at, x):
    """One wheel bolt or nut standing on the floor x at (right, up). kind: 'bolt' (hex with a ball collar), 'nut' (closed, domed, bright), 'open' (long, slim, the
    stud showing)."""
    b = d.rim.bolt; L = S.LEVEL; col = b.get('col', 0x858a93); k = b['kind']; M = Matrix.Translation((0, at[1], -at[0])); g = Group()
    put = lambda *a, **kw: g.append(turned(*a, name='bolts', **kw).move(M)); sl = b.get('slot', 'metal')
    if L < 2:
        h = {'bolt': .0052, 'nut': .0150, 'open': .0170}[k]; put([(.0102, x - .008), (.0098, x + h - .001), (.0078, x + h), (0, x + h)] if L else [(.0105, x), (.0095, x + h), (0, x + h)], 6, sl, col, smooth=20); return g
    if k == 'bolt':                                       # ball collar, six sides, rounded top with a hollow in it
        put([(.0118, x - .0118), (.0119, x - .0085), (.0112, x - .0068), (.0096, x - .0066)], 20, sl, 0x6e737c, smooth=40); put([(.0097, x - .0068), (.0097, x + .0048), (.0090, x + .0062)], 6, sl, col, smooth=20)
        put([(.0088, x + .0055), (.0082, x + .0066), (.0056, x + .0068), (.0050, x + .0062), (.0048, x + .0020), (0, x + .0014)], 12, sl, col, smooth=30)
    elif k == 'nut':
        put([(.0122, x - .006), (.0122, x - .001), (.0105, x + .0016)], 20, sl, col, smooth=40); put([(.0104, x + .0010), (.0104, x + .0110), (.0098, x + .0122)], 6, sl, col, smooth=20); put([(.0095, x + .0118), (.0088, x + .0150), (.0066, x + .0178), (.0034, x + .0192), (0, x + .0196)], 18, sl, col, smooth=60)
    else:
        put([(.0116, x - .006), (.0112, x + .0006), (.0096, x + .0026)], 20, sl, col, smooth=40); put([(.0094, x + .0020), (.0094, x + .0160), (.0088, x + .0172)], 6, sl, col, smooth=20)
        put([(.0086, x + .0168), (.0082, x + .0176), (.0066, x + .0176), (.0063, x + .0168), (.0063, x + .0110)], 14, sl, col, smooth=30); put([(.0060, x + .0080), (.0060, x + .0136), (.0052, x + .0146), (0, x + .0146)], 12, 'metal', 0x7d828b, smooth=30)
    return g


def hub(d):
    """The middle: floor, bolts and cap. 'holes': bolts sunk in the star; 'well': one round recess; 'lock': a single centre nut; 'plain': a cap only."""
    q, L = d.rim, S.LEVEL; x = d.pad; c = d.x(q.capr); k = S.pick(12, 24, 56); ang = [q.bolt0 + i * TAU / q.bolts for i in range(q.bolts)]; hs, hc = q.hubface or q.face; rim_ = max(.0740, q.pcd + .018); inner = [(rim_ - .0065, d.hub), (rim_, d.hub + .004), (rim_ + .0010, x - .002), (rim_, x)]
    if q.hub == 'holes':
        if L:
            m = S.pick(6, 10, 26); l = ccw(circ(q.hole, m, 0, (0, q.pcd))); deep = lambda r: np.full(len(r), 0.0) + q.X(ring2(r, 0.0)) - x; col = d.rim.edge.get('col') or 0xeef1f5
            segs = ([([(0, 0), (.0008, .0008)], hs, hc, 'bolt seats')] if L == 2 else []) + [([(.0008, .0008), (lambda r: deep(r) * .55, .0010), (deep, .0014)] if L == 2 else [(0, 0), (deep, .001)], *(q.bolt.get('seat') or q.side), 'bolt seats')]
            for p in walls(l, q.X, segs): around(p, 0, angles=ang)
            sheet([circ(rim_, S.pick(10, 28, 60))], [rot2(circ(.0124, m, 0, (0, q.pcd)), a) for a in ang], flat(x), *q.side, name='hub floor'); turned(inner, S.pick(10, 28, 60), *q.side, name='hub floor')
            if L == 2: around(turned([(.0126, x), (.0122, x - .0095), (.0100, x - .0125), (.0080, x - .0130)], 20, 'gloss', INKY, smooth=40, name='bolt seats').move(Matrix.Translation((0, q.pcd, 0))), 0, angles=ang)
        else: turned([(rim_, x), (.030, x)], 10, *q.side, name='hub floor')
        for p in nut(d, (0, q.pcd), x if L else d.x(q.pcd) - .002): around(p, 0, angles=ang)
    elif q.hub == 'well':
        turned([(q.capr, c), (q.capr - .0010, c - .0012), (q.capr - .0024, x + .003), (q.capr - .0042, x + .0006), (q.capr - .0060, x), (.012, x)] if L else [(q.capr, c), (q.capr - .003, x), (.012, x)], k, *(q.bolt.get('seat') or q.side), smooth=35, name='hub floor'); turned(inner, S.pick(10, 24, 48), *q.side, name='hub floor')
        for p in nut(d, (0, q.pcd), x): around(p, 0, angles=ang)
    elif L: turned(inner[:3] + [(.05, x - .002)], S.pick(10, 24, 48), *q.side, name='hub floor')
    o = q.cap; kind = o.get('kind', 'flat')
    if q.hub == 'lock': return centre_nut(d, c, k)
    if q.hub == 'well':                                   # the cap stands on the floor of the well
        r = o.get('r', .0290); c = x + o.get('high', .020); turned([(r + .0012, x), (r + .0010, c - .004), (r, c - .0008)], k, *o.get('body', q.face), smooth=40, name='cap'); rc = r
    else: rc = q.capr
    hi = o.get('high', .0012)
    if kind == 'dome': turned([(rc, c - .002), (rc - .0004, c + .0016), (rc - .0020, c + .0030), (rc - .0050, c + .0036), (rc * .84, c + hi * .45), (rc * .66, c + hi * .80), (rc * .42, c + hi * .96), (rc * .2, c + hi), (0, c + hi)] if L == 2 else [(rc, c - .001), (rc * .92, c + .003), (rc * .66, c + hi * .8), (0, c + hi)], k, o.get('slot', 'metal'), o['dish'], smooth=50, name='cap'); q.capx = c + hi; return
    turned([(rc, c), (rc - .0002, c - .0020), (rc - .0007, c - .0022), (rc - .0009, c + .0002), (rc - .0014, c + .0011), (rc - .0022, c + .0012), (rc - .0030, c + .0004)] if L == 2 else [(rc, c), (rc - .0018, c + .0012), (rc - .0030, c + .0004)], k, *(o['ring'] if isinstance(o['ring'], tuple) else ('metal', o['ring'])), smooth=40, name='cap')
    r = rc - .0028; turned([(r, c + .0004), (r * .93, c + .0002), (r * .62, c + .0011), (r * .3, c + .0017), (0, c + .0019)] if L else [(r, c + .0004), (0, c + .0018)], k, o.get('slot', 'gloss'), o['dish'], smooth=60, name='cap')


def cap_height(d):
    """How high the cap's face lies, as a surface for lettering."""
    q = d.rim; o = q.cap; r = (o.get('r', .0290) if q.hub == 'well' else q.capr) - .0028; c = d.pad + o.get('high', .020) if q.hub == 'well' else d.x(q.capr); f = pchip([0, r * .3, r * .62, r * .93, r], [c + .0019, c + .0017, c + .0011, c + .0002, c + .0004]); return turned_surface(f), r


def centre_nut(d, c, k):
    """A racing wheel's single nut: a drive cone with teeth, an anodised ring, the spindle in its bore and a spring-loaded lock."""
    q, L = d.rim, S.LEVEL; o = q.cap; col = o.get('nut', 0xc0202a); r = q.capr; x = c - .016
    turned([(r, c), (r - .0012, c - .0012), (r - .0060, x + .002), (r - .0075, x), (.020, x)] if L else [(r, c), (r - .006, x), (.02, x)], k, *(q.hubface or q.face), smooth=35, name='hub floor')
    teeth = 6; f = (lambda a: 1 - .085 * float(ease(np.array((math.cos(a * teeth) - .10) / .35)))) if L == 2 else None; m = S.pick(12, 24, 96); R_ = .0400
    turned([(R_, x - .001), (R_, x + .0150), (R_ - .0012, x + .0166), (.0300, x + .0170)] if L else [(R_, x), (R_ - .002, x + .016), (.028, x + .017)], m, 'metal', col, smooth=30, shape=f, name='centre nut')
    turned([(.0302, x + .0170), (.0296, x + .0200), (.0284, x + .0210), (.0250, x + .0210), (.0242, x + .0200), (.0238, x + .0060), (.0100, x + .0050)] if L == 2 else [(.0295, x + .017), (.0284, x + .021), (.0242, x + .020), (.0238, x + .006), (.01, x + .005)], S.pick(10, 20, 48), 'metal', col, smooth=30, name='centre nut')
    turned([(.0205, x + .004), (.0205, x + .0150), (.0195, x + .0162), (.0130, x + .0164), (.0120, x + .0150), (.0115, x + .0070), (0, x + .0065)], S.pick(8, 14, 32), 'metal', 0x9a9fa8, smooth=30, name='spindle')
    if L == 2:
        p = turned([(.0036, x + .015), (.0036, x + .0182), (.0028, x + .0190), (0, x + .0190)], 12, 'metal', 0xc8ccd2, name='centre nut'); p.move(Matrix.Translation((0, .0162, 0))); around(p, 3)
        p = box((x + .0196, .0222, 0), (.0060, .0050, .0072), 'metal', 0xb8bcc4, r=.0008, seg=1, name='centre nut'); around(p, 3, TAU / 6)
        for a in range(teeth): turned([(.0016, 0), (.0016, .0004), (0, .0004)], 8, 'trim', 0xf2f2f0, name='centre nut').move(Matrix(spin((a + .5) * TAU / teeth)) @ Matrix.Translation((x + .0168, .0345, 0)))
    q.capx = x + .017


def fittings(d):
    """Valve and balance weights in the barrel."""
    q, L = d.rim, S.LEVEL; ph = q.valve; r0 = q.ro + .0001; b = d.x(q.ro); x = b - (.030 if q.ro > d.R - .020 else .021); a = np.array([.34, -.94]); at = lambda s: (x + a[0] * s, (r0 + a[1] * s) * math.cos(ph), -(r0 + a[1] * s) * math.sin(ph)); way = np.subtract(at(1), at(0))
    if L == 2:
        peg([(.0078, -.001), (.0078, .0010), (.0070, .0018)], 16, 'trim', 0x0c0d0f, at(0), way, name='valve'); peg([(.0060, .0015), (.0060, .0052), (.0050, .0060)], 6, 'metal', 0xa9aeb7, at(0), way, smooth=20, name='valve')
        peg([(.0036, .005), (.0036, .0150), (.0030, .0156), (.0030, .0185)], 10, 'metal', 0xb9bec6, at(0), way, name='valve'); peg([(.0030, .0178), (.0042, .0180), (.0044, .0186), (.0044, .0272), (.0036, .0288), (0, .0290)], 20, 'trim', 0x15161a, at(0), way, smooth=20, shape=lambda s: 1 + .05 * math.cos(s * 10), name='valve')
        for i in range(7):                                # five and ten gram pieces on their tape
            w = .0165 if i < 5 else .0090; s = ph + 2.3 + (.0185 * min(i, 5) + (.0140 + .0100 * (i - 6) if i > 5 else 0)) / r0; M = Matrix(spin(s)) @ Matrix.Translation((x, r0 - .0018, 0)); box((0, 0, 0), (.0175, .0034, w), 'metal', 0x7d828b, r=.0009, seg=1, M=M, name='weights'); box((0, .0013, 0), (.0190, .0012, w + .0012), 'trim', 0x0e0f11, r=0, M=M, name='weights')
    else: peg([(.0060, 0), (.0045, .008), (.0045, .026), (0, .028)], 6, 'metal', 0x8d929b, at(0), way, name='valve')


# ---- signs for the cap: outlines about 1 across, or a word
def _marlin():
    up = spline([(-.50, .06), (-.18, .13), (.02, .20), (.10, .36), (.16, .20), (.30, .13), (.42, .17)], 5); tail = [(.56, .36), (.52, .10), (.56, -.20), (.42, .02)]; low = spline([(.30, .02), (.10, -.06), (.05, -.17), (-.03, -.05), (-.20, .00), (-.50, .04)], 5); return [np.concatenate([up, tail, low])]


SIGNS = {'marlin': _marlin, 'bolt': lambda: [np.array([(.10, .50), (-.26, -.08), (-.04, -.08), (-.12, -.50), (.26, .10), (.03, .10)])], 'peak': lambda: [np.array([(-.5, -.34), (-.06, .40), (.10, .14), (.18, .26), (.5, -.34), (.28, -.34), (.16, -.06), (.08, -.17), (-.05, .06), (-.28, -.34)])],
         'sail': lambda: [np.array([(-.06, .48), *spline([(-.06, .48), (-.30, .10), (-.42, -.28)], 4)[1:], (-.06, -.28)]), np.array([(.02, .40), *spline([(.02, .40), (.24, .06), (.34, -.28)], 4)[1:], (.02, -.28)]), np.array([(-.46, -.36), (.38, -.36), (.26, -.48), (-.34, -.48)])]}


def emblem(d, far):
    """The sign on the cap. rim.emblem: dict(sign= a name out of SIGNS or 'four' (the Vorsa diamonds), or word=, size, col, slot, h, ring)."""
    e = d.rim.emblem
    if not e: return
    L = S.LEVEL; X, r = cap_height(d) if d.rim.hub != 'lock' and d.rim.cap.get('kind') != 'dome' else (flat(d.rim.__dict__.get('capx') or d.x(d.rim.capr) + d.rim.cap.get('high', 0)), d.rim.capr); put = on_face(X, 0, 0); col = e.get('col', 0xe8ebf0); slot = e.get('slot', 'metal'); h = e.get('h', .0006)
    if 'word' in e: word(e['word'], e.get('size', .016), put, far, h, slot, col, col if L == 2 else None, bold=e.get('bold', .03), shear=e.get('shear', 0), space=e.get('space', 1.0), res=S.pick(1, 1, 3)); return
    if e['sign'] == 'four':
        size = e.get('size', .0134); c = float(X(np.zeros((1, 2)))[0]) - .0019; seg = 1 if L == 1 else 3
        for i in range(4):
            y = (i - 1.5) * size * .78; q = size * .56; o = float(np.interp(abs(y), [0, .03], [c + .0021, c + .0010])); P = rounded([(y + q, 0), (y, q), (y - q, 0), (y, -q)], .0009, seg); lift = np.array([(.0005 if (abs(p[0] - y) > q * .5) == ((i % 2) == (p[0] > y)) else 0) for p in P])  # over one neighbour, under the other
            sweep(np.stack([o + lift, P[:, 1], -P[:, 0]], 1), [(-.0007, -.0006), (.0007, -.0006), (.0007, .0003), (.00035, .0006), (-.00035, .0006), (-.0007, .0003)] if L == 2 else [(-.0007, -.0004), (.0007, -.0004), (0, .0006)], slot, col, closed=True, up=(1, 0, 0), smooth=30, name='letters')
        return
    shape([l * e.get('size', .036) for l in SIGNS[e['sign']]()], put, far, h, slot, col, col if L == 2 else None)


# ------------------------------------------------------------------------------------------------ brake disc

def make_disc(d):
    """Two rings with vanes between. kind 'ceramic' (grey, chopped fibre, floating on a dark bell) or 'iron' (bright, on a bell of one piece unless
    floating=True); drilled: True, 'light' or False; slots: how many curved grooves; wave: how deep the edge is scalloped; bell: (slot, colour); pins."""
    L = S.LEVEL; o = d.dsc; R, b, x = d.disc, d.b, d.xd; ri = o.get('ri', .1240); n = S.pick(20, 40, 90); t = .0105; iron = o.get('kind', 'iron') == 'iron'; sl, tone = ('metal', o.get('col', IRON)) if iron else ('trim', o.get('col', CERAMIC)); drilled = o.get('drilled', not iron); slots = o.get('slots', 0); loose = o.get('floating', not iron); bs, bc = o.get('bell', ('metal', DARKALU)); wave = o.get('wave', 0) if L else 0; n = S.pick(20, 72, 108) if wave else n
    edge = lambda r, m: ring2(r - wave * (.5 + .5 * np.cos(np.arange(m) * TAU / m * 9)) ** 3, np.arange(m) * TAU / m)[::-1]; rh = .0031 if drilled != 'light' else .0036; count = 45 if drilled is True else 24
    spots = [(i, r) for i in range(count) for r in (((.1375, .1665), (.1470, .1760), (.1570, .1855 if d.front else 0))[i % 3] if drilled is True else ((.1400, .1720), (.1560,))[i % 2]) if 0 < r <= R - .0055] if drilled else []
    def slot(i, m, w=.0017):                              # a curved groove
        u = np.linspace(0, 1, m); r = ri + .007 + (R - ri - .013) * u; ph = (i + .5) * TAU / slots + .30 * u ** 1.3 * (1 if d.front else -1); P = ring2(r, ph); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.stack([T[:, 1], -T[:, 0]], 1); return ccw(np.concatenate([P + N * w, [P[-1] + T[-1] * w * .8], (P - N * w)[::-1], [P[0] - T[0] * w * .8]]))
    def ring(front, m, chamfer):
        x0 = x + b if front else x - b; sg = 1 if front else -1; loops, cuts = [], []
        if L == 2:
            cuts = [slot(i, 7) for i in range(slots)] if front else []; near = np.concatenate(cuts) if cuts else np.full((1, 2), 9.0)
            for i, r in spots:
                c = ring2(r, (i + .5) * TAU / count)
                if np.min(np.linalg.norm(near - c, axis=1)) > .0075: loops.append(c + (rh + chamfer) * np.stack([np.cos(np.arange(m) * TAU / m), np.sin(np.arange(m) * TAU / m)], 1))
        more = []; rg = np.random.default_rng(7)
        if L == 2 and front:                              # iron shows the rings the pads leave, ceramic the clouds of its fibre
            q = ring2(np.sqrt(rg.uniform((ri + .004) ** 2, (R - .004) ** 2, 420)), rg.uniform(0, TAU, 420)) if not iron else np.concatenate([ring2(r, np.arange(72) * TAU / 72 + (i % 2) * TAU / 144) for i, r in enumerate(np.linspace(ri + .006, R - .006, 9))]); ok = np.ones(len(q), bool)
            if loops: ok &= np.linalg.norm(q[:, None] - np.array([l.mean(0) for l in loops])[None], axis=2).min(1) > rh + .0022
            for l in cuts: ok &= np.linalg.norm(q[:, None] - l[None], axis=2).min(1) > .003
            more = q[ok]
        p = sheet([edge(R - .0012, n)], loops + cuts + [circ(ri + .0008, S.pick(20, 40, 60))], flat(x0), sl, tone, face=sg, name='disc', more=more); r = np.linalg.norm(p.V[:, 1:], axis=1)
        p.C = p.C * ((1 + .20 * (np.random.default_rng(4).random(len(p.V)) - .5)) if not iron else .90 + .20 * np.abs(np.sin(r * 760)) * (r < R - .002))[:, None]
        if loops:
            K = np.array(loops); mid = K.mean(1, keepdims=True); K2 = mid + (K - mid) * rh / (rh + chamfer); rows = [out3(K, x0)] + ([out3(K2, x0 - sg * chamfer)] if chamfer else []) + [out3(K2, x0 - sg * t)]; V, F = [], []; h = len(K)
            for q in rows: V.append(q.reshape(-1, 3))
            for k in range(len(rows) - 1):
                for i in range(h):
                    for j in range(m): u = (k * h + i) * m; v = u + h * m; f = (u + j, u + (j + 1) % m, v + (j + 1) % m, v + j); F.append(f if sg > 0 else f[::-1])
            C = np.concatenate([np.tile(lin(0x3b3c40 if k == 0 else 0x232428 if k < len(rows) - 1 else 0x0b0b0d), (h * m, 1)) for k in range(len(rows))]); Part(np.concatenate(V), F, 'trim', C, smooth=30, name='disc holes')
            if front: Part(rows[-1].reshape(-1, 3), [tuple(range(i * m, i * m + m))[::-1] for i in range(h)], 'trim', 0x0b0b0d, smooth=30, name='disc holes'); fix_flat(Part.all[-1])
        for l in cuts: walls(l, flat(x0), [([(0, 0), (.0013, .0004)], 'trim', 0x2a2b2f, 'disc slots')]); sheet([inset(l, .0004)], [], flat(x0 - .0013), 'trim', 0x17181b, name='disc slots')
    ring(True, 10, .0008)
    if L: ring(False, 6, 0)
    f = (lambda a: 1 - wave / R * (.5 + .5 * math.cos((PI / 2 - a) * 9)) ** 3) if wave else None; dark = 0x4a4b50 if not iron else 0x6d7077
    if L == 2:                                            # the edge: chamfers, the two rings and the dark slot with its vanes
        q = [(R - .0012, x - b), (R, x - b + .0012), (R, x - b + t), (R - .0010, x - b + t + .0006), (R - .016, x - b + t + .0006), (R - .016, x + b - t - .0006), (R - .0010, x + b - t - .0006), (R, x + b - t), (R, x + b - .0012), (R - .0012, x + b)]
        for k, (z, c) in enumerate(((q[:5], dark), (q[4:6], 0x060607), (q[5:], dark))): turned(z, n, 'metal' if k != 1 else 'trim', c, smooth=30, shape=f, name='disc edge')
        h = b - t; v = box((x, R - .0085 - wave, 0), (h * 2 + .001, .0170, .0042), 'metal', 0x3d3e43, r=0, name='vanes'); v.F = [z for z in v.F if np.ptp(v.V[list(z)][:, 0]) > 1e-4 and v.V[list(z)][:, 1].mean() > R - .016 - wave]; around(v, 45); turned([(ri + .0008, x + b), (ri, x + b - .0008), (ri, x - b + .0008), (ri + .0008, x - b)], 60, 'metal', 0x303135, name='disc edge')
    else: turned([(R - .001, x - b), (R, x - b + .001), (R, x + b - .001), (R - .001, x + b)], n, 'metal', dark, shape=f, name='disc edge')
    if L == 1: turned([(ri + .0008, x + b), (ri + .0008, x - b)], 40, 'metal', 0x303135, name='disc edge')
    if not L: turned([(ri + .001, x + b), (.080, x + b - .006), (.076, d.hub - .001), (.05, d.hub - .001)], 14, bs, bc, name='bell'); return
    if L == 1:                                            # drillings and grooves as dark marks
        V, F = [], []
        for i, r in spots: k = len(V); V += out3(ring2(r, (i + .5) * TAU / count) + circ(.0032, 5), x + b + .0003).tolist(); F.append(tuple(range(k, k + 5)))
        if F: outside(Part(V, F, 'trim', 0x0a0a0c, name='disc holes'))
        for i in range(slots): l = slot(i, 3); sheet([l], [], flat(x + b + .0003), 'trim', 0x17181b, name='disc slots')
    m = S.pick(0, 40, 140)
    if loose:                                             # a bell with ten ears, each held by a floating pin
        xf = x + .0045; ears = 10; ph = np.arange(m) * TAU / m; bump = np.clip(np.cos(ph * ears) * 1.25, -1, 1); lobe = ring2(.1130 + .0092 * bump, ph); lobe = lobe[::-1]; pits = [ring2(.0950, TAU * (i + .5) / 10) + .0044 * ring2(1, -np.arange(10) * TAU / 10) for i in range(10)] if L == 2 else []
        sheet([lobe], pits + [circ(.0835, 30)], flat(xf), bs, bc, name='bell'); s = ccw(lobe)[::-1]; P = np.array([out3(s, xf), out3(s, xf - .009)]); p = grid(P, bs, bc, wrap=True, smooth=40, name='bell'); fix(p, (xf - .0045, 0, 0))
        if L == 2: sheet([lobe], [circ(.0740, 30)], flat(xf - .009), bs, bc, face=-1, name='bell')
        turned([(.0835, xf), (.0805, xf + .0030), (.0785, max(xf + .004, d.hub - .0060)), (.0765, d.hub - .0032), (.0745, d.hub - .0030), (.0400, d.hub - .0030)], S.pick(14, 28, 60), bs, bc, smooth=40, name='bell')
        if L == 2:
            put = lambda q, k, c, r, a=0.0: around(turned(q, k, 'metal' if c != INKY else 'trim', c, smooth=35, name='pins').move(Matrix.Translation((0, r, 0))), 10, a)
            put([(.0044, xf), (.0040, xf - .004), (0, xf - .004)], 10, INKY, .0950, TAU / 20); put([(.0066, xf - .012), (.0066, xf + .0052), (.0060, xf + .0060), (.0040, xf + .0060), (.0036, xf + .0040), (0, xf + .0036)], 14, o.get('pins', 0xb3a37c), .1190); put([(.0086, xf - .001), (.0086, xf + .0012), (.0066, xf + .0014)], 14, 0x8f949c, .1190)
    else:                                                 # one casting: the hat rises out of the ring over a small groove
        x1 = x + b; h = d.hub - .0030; turned([(ri + .0008, x1), (ri - .0010, x1 - .0025), (ri - .0050, x1 - .0032), (.1130, x1 - .0020), (.1060, max(x1 + .001, x1 + (h - x1) * .25)), (.1010, x1 + (h - x1) * .7), (.0975, h - .0014), (.0940, h), (.0400, h)] if L == 2 else [(ri + .001, x1), (.112, x1 - .002), (.100, h - .003), (.094, h), (.04, h)], S.pick(14, 28, 60), bs, bc, smooth=42, name='bell')
        if L == 2: around(turned([(.0036, h + .0002), (.0030, h - .002), (0, h - .002)], 10, 'trim', INKY, name='bell').move(Matrix.Translation((0, .0870, 0))), 10)


# ------------------------------------------------------------------------------------------------ caliper

# shapes: face (how far out, distance from the axle), how square the ends are, taper to the ends, swelling over the pistons, piston places front and rear
_MONO = [(0, .1335), (.0100, .1310), (.0190, .1325), (.0255, .1375), (.0290, .1460), (.0298, .1600), (.0296, .1760), (.0288, .1910), (.0262, .2030), (.0205, .2125), (.0110, .2185), (0, .2205), (-.0110, .2210)]
_BLOCK = [(0, .1360), (.0110, .1345), (.0215, .1350), (.0262, .1385), (.0280, .1450), (.0284, .1600), (.0284, .1780), (.0278, .1935), (.0245, .2045), (.0190, .2120), (.0105, .2180), (0, .2200), (-.0110, .2205)]
_RACE = [(0, .1300), (.0090, .1270), (.0180, .1285), (.0250, .1340), (.0282, .1430), (.0262, .1570), (.0262, .1760), (.0282, .1900), (.0262, .2040), (.0205, .2135), (.0110, .2190), (0, .2205), (-.0110, .2210)]
CALIPERS = {
    'mono': dict(face=_MONO, end=7, taper=.10, lobe=.0040, sink=.0014, out=.0340, pots=((-.062, 0, .062), (-.037, .037))),
    'block': dict(face=_BLOCK, end=16, taper=.02, lobe=.0016, sink=.0008, out=.0310, pots=((-.036, .036), (-.030, .030))),
    'race': dict(face=_RACE, end=9, taper=.16, lobe=.0052, sink=.0010, out=.0340, pots=((-.066, 0, .066), (-.040, .040))),
    'fist': dict(face=_BLOCK, end=16, taper=0, lobe=0, sink=0, out=.0230, pots=((0,), (0,))),
}
_fine = {k: spline(v['face'], 2) for k, v in CALIPERS.items()}


def bend(p, d, rm=.180):
    """From the caliper's drawing board (along the arc, distance from the axle, outwards) to its place round the disc."""
    ph = d.c + p.V[:, 0] / rm; r = p.V[:, 1]; p.V = np.stack([p.V[:, 2], r * np.cos(ph), -r * np.sin(ph)], 1)
    return p


def caliper_front(d):
    """The outer face of the caliper: how far it stands out at (along, radius)."""
    C = CALIPERS[d.cal['kind']]; q = C['face']; base = pchip([a[1] for a in q[3:11]], [a[0] for a in q[3:11]]); holes = C['pots'][0 if d.front else 1]; T = d.T; step = T * 2 / (len(holes) or 1)
    def f(t, r):
        k = sum(np.exp(-((((t - c) / .0265) ** 2 + ((r - .1575) / .024) ** 2) ** 2)) for c in holes); cut = 0
        if d.cal['kind'] == 'mono': spots = ((-.023, .0125), (.023, .0125), (-.080, .017), (.080, .017)) if d.front else ((0, .013), (-.056, .013), (.056, .013))
        elif d.cal['kind'] == 'race': spots = [(c + s * .033, .0085) for c in holes for s in (-1, 1)]
        else: spots = ()
        for c, w in spots: cut = np.maximum(cut, ease((w - np.abs(t - c)) / .0045 + .5) * ease((r - .2045) / .0045 + .5) * ease((.2190 - r) / .004 + .5))
        return C['lobe'] * k - C['sink'] - (.0050 * cut if S.LEVEL == 2 else 0)
    return base, f, holes


def make_caliper(d):
    """cal: kind ('mono' sculpted one-piece with six and four pistons, 'block' square two-piece, 'race' ribbed one-piece, 'fist' floating with one piston),
    col, at (angle), T (half its length), words, ink, cap (piston caps' colour)."""
    if d.cal['kind'] == 'fist': return fist(d)
    L = S.LEVEL; K = CALIPERS[d.cal['kind']]; T, drop, red = d.T, d.drop, d.cal['col']; sl = d.cal.get('slot', 'trim'); base, lob, holes = caliper_front(d); nt = S.pick(6, 14, 66); FX = K['face']
    u = np.linspace(-1, 1, nt + 1); ts_ = T * np.sign(u) * (1 - (1 - np.abs(u)) ** (1.45 if L else 1.0)); few = [FX[i] for i in S.pick((0, 3, 7, 10, 12), (0, 2, 4, 7, 9, 10, 12), range(13))]
    def half(sg, x0, rich):
        path = [*(_fine[d.cal['kind']].tolist() if rich and L == 2 else few), (-.0110, .1985), (0, .1960)]; rows = []
        for t in (ts_ if rich or L < 2 else ts_[::3]):
            e = max(.05, 1 - abs(t / T) ** K['end']) ** (1 / 4.0); a = 1 - K['taper'] * abs(t / T) ** 3; row = []
            for x, r in path: k = lob(t, r) if rich and x > .017 else 0; row.append((t * (1 - .06 * ((r - .176) / .045)), .176 + (r - .176) * e * a - drop, x0 + sg * ((x + k - .004) * (.35 + .65 * e) + .004)))
            rows.append(row)
        p = grid(np.array(rows), sl, red, wrap=True, smooth=55 if K['end'] < 12 else 38, name='caliper'); m = len(path)
        q = Part(np.array([*rows[0], *rows[-1]]), [tuple(range(m)), tuple(range(m, 2 * m))[::-1]], sl, red, name='caliper'); fix(p, (0, .176, x0 + sg * .010)); fix(q, (0, .176, x0 + sg * .010)); bend(p, d); bend(q, d)
    half(1, d.xa, True); half(-1, d.xd - d.b - .015, False); mid, wide = (d.xa + d.xd - d.b - .015) / 2, d.xa - (d.xd - d.b - .015) + .024
    def bridge(t0, t1): bend(box(((t0 + t1) / 2, .2090 - drop, mid), (t1 - t0, .0205, wide), sl, red, r=.0065, seg=1 if L < 2 else 3, name='caliper'), d)
    for s in (-1, 1): bridge(*sorted((s * (T - .017), s * (T - .043))))
    if L:
        for t in ((0,) if K['end'] < 9 or len(holes) < 3 else (-.030, .030)): bridge(t - .0095, t + .0095)
    base_x = lambda t, r: d.xa + float(base(r + drop)) + float(lob(t, r + drop))
    if L: pads(d, T - .040, drop)
    if L < 2: return
    pad_pins(d, [-.046, .046] if T > .105 else [-.030, .030], drop, wide, mid, base_x)
    s = T * .37; xs = np.linspace(-s, s, 13)              # the spring that holds the pads
    for z in (-.0125, .0125): bend(sweep([(q, .2075 - drop + .0050 * math.cos(q / s * PI) - .0012, mid + z) for q in xs], [(-.0040, -.0004), (.0040, -.0004), (.0040, .0004), (-.0040, .0004)], 'metal', 0xb4b9c1, up=(0, 1, 0), smooth=40, name='pad spring'), d)
    bend(box((0, .2212 - drop, mid), (.013, .0012, .036), 'metal', 0xb4b9c1, r=.0004, seg=1, name='pad spring'), d)
    cap = d.cal.get('cap')
    for i, t in enumerate(holes):                         # piston caps in the outer face
        x = base_x(t, .1575 - drop) + (.0022 if d.cal['kind'] == 'race' else 0); r = (.0135, .0150, .0165)[i] if len(holes) == 3 else .0155; q = [(r, -.0030), (r, .0002), (r - .0008, .0009), (r - .0020, .0009), (r - .0026, .0001), (r - .0060, .0001), (r - .0064, .0006), (0, .0006)]
        dark = np.array(lin(red)) * .62; p = peg(q, 24, 'metal' if cap else sl, cap or red, (t, .1575 - drop, x), (0, 0, 1), smooth=30, name='piston caps')
        if not cap: p.C = np.tile(dark, (len(p.V), 1))
        bend(p, d)
        if d.cal['kind'] != 'mono': bend(peg([(r * .42, .0004), (r * .42, .0010), (r * .34, .0013), (r * .30, -.0010), (0, -.0010)], 6, 'metal' if cap else sl, cap or red, (t, .1575 - drop, x), (0, 0, 1), smooth=20, name='piston caps'), d)
    for x0 in (d.xa + .012, d.xd - d.b - .027): nipple(d, (d.up * (T - .016), .2140 - drop, x0), sl, red)
    e = -d.up; y = .188 - drop; zi, zo = d.xd - d.b - .027, d.xa + .013; pts = [(e * (T - .010), y, zo), (e * (T + .004), y + .001, zo), (e * (T + .0105), y + .004, zo - .004), (e * (T + .0125), y + .008, zo - .014), (e * (T + .0125), y + .010, mid), (e * (T + .0125), y + .008, zi + .014), (e * (T + .0105), y + .004, zi + .004), (e * (T + .004), y + .001, zi), (e * (T - .010), y, zi)]
    bend(tube(spline(pts, 4), .0024, 'metal', 0xa7acb5, n=7, name='brake pipe'), d)      # it joins the two halves, round the lower end
    for z in (zi, zo): bend(peg([(.0056, -.004), (.0056, .0055), (.0044, .0066), (.0026, .0066)], 6, 'metal', ZINC, (e * (T - .006), y, z), (e, .07, 0), smooth=20, name='brake pipe'), d)
    if d.cal['kind'] == 'mono':                           # two cooling ribs beside the lettering
        for r in (.2008, .1782): pts = [(t, r - drop, base_x(t, r - drop) + .0001) for t in np.linspace(-T * .68, T * .68, 25)]; bend(sweep(pts, [(-.0009, -.0008), (.0009, -.0008), (.0004, .0007), (-.0004, .0007)], sl, red, up=(0, 0, 1), smooth=30, name='caliper'), d)
    elif d.cal['kind'] == 'block':                        # the bolts that hold its two halves together, sunk in the outer face, and a rib round the lettering
        for t in (-T + .014, T - .014):
            for r in (.1880, .1500): x = base_x(t, r - drop); bend(peg([(.0075, -.004), (.0075, .0008), (.0066, .0016), (.0040, .0016), (.0036, -.0020), (0, -.0020)], 14, 'metal', 0x3b3e45, (t, r - drop, x - .0006), (0, 0, 1), smooth=30, name='caliper bolts'), d)
        for r in (.2020, .1780): pts = [(t, r - drop, base_x(t, r - drop)) for t in np.linspace(-T * .70, T * .70, 21)]; bend(sweep(pts, [(-.0012, -.0008), (.0012, -.0008), (.0007, .0009), (-.0007, .0009)], sl, red, up=(0, 0, 1), smooth=30, name='caliper'), d)
    else:                                                 # stiffening ribs that run over the shoulder between the pistons
        for t in [(a + b) / 2 for a, b in zip(holes, holes[1:])] + [-T * .80, T * .80]:
            pts = [(t, r - drop, base_x(t, r - drop)) for r in np.linspace(.137, .2125, 16)]; bend(sweep(pts, [(-.0022, -.0020), (.0022, -.0020), (.0013, .0030), (-.0013, .0030)], sl, red, up=(0, .25, 1), smooth=30, name='caliper'), d)
    for t in (-T * .48, T * .48):                         # held to the upright
        x = d.xd - d.b - .0620; bend(peg([(.0125, 0), (.0125, .0020), (.0100, .0028)], 14, 'metal', ZINC, (t, .146, x), (0, 0, -1), name='caliper bolts'), d); bend(peg([(.0088, .002), (.0088, .0095), (.0075, .0110), (0, .0110)], 6, 'metal', ZINC, (t, .146, x), (0, 0, -1), smooth=20, name='caliper bolts'), d)


def nipple(d, at, sl, red):
    o = np.array(at); a = Vector((d.up * .62, 1, .0))
    for q, k, c, s in (([(.0062, -.004), (.0062, .0010), (.0050, .0016)], 12, red, sl), ([(.0044, .0010), (.0044, .0050), (.0036, .0056)], 6, ZINC, 'metal'), ([(.0030, .005), (.0036, .0056), (.0038, .0062), (.0038, .0100), (.0026, .0116), (0, .0118)], 10, 0x0d0e10, 'trim')): bend(peg(q, k, s, c, o, a, smooth=30, name='nipples'), d)


def pads(d, w, drop):
    """Steel plate and lining, seen in the windows of the bridge and at the lower edge."""
    L = S.LEVEL; M = lambda z: Matrix.Translation((0, 0, z)); lo, hi = .1360 - drop, .1905 - drop
    for s in (-1, 1):
        x0 = d.xd + s * (d.b + .0004); O = [(-w, lo + .006), (-w * .55, lo), (w * .55, lo), (w, lo + .006), (w * 1.02, hi - .004), (w * .5, hi), (-w * .5, hi), (-w * 1.02, hi - .004)]; P = O if L == 1 else dense(rounded(O, .004, 2), .02, closed=True); bend(plate(P, .0085, 'trim', 0x35312e, M(min(x0, x0 + s * .0085)), name='pads'), d)
        Q = P if L == 1 else dense(rounded([*O[:5], (w * .62, hi), (w * .58, hi + .011), (w * .26, hi + .011), (w * .22, hi + .002), *[(-q[0], q[1]) for q in ((w * .22, hi + .002), (w * .26, hi + .011), (w * .58, hi + .011), (w * .62, hi))], O[7]], .002, 2), .02, closed=True); bend(plate(Q, .0050, 'metal', 0x4a4d54, M(min(x0 + s * .0085, x0 + s * .0135)), name='pads'), d)


def pad_pins(d, ts, drop, wide, mid, base_x):
    for t in ts:
        bend(peg([(.0034, 0), (.0034, wide - .004)], 8, 'metal', ZINC, (t, .2085 - drop, mid - wide / 2 + .002), (0, 0, 1), name='pad pins'), d); x1 = base_x(t, .2055 - drop) - .0006
        for q, col, k in (([(.0075, -.004), (.0075, .0016), (.0068, .0026), (.0052, .0028)], ZINC, 14), ([(.0052, .0028), (.0050, .0008), (0, .0008)], 0x23252a, 6)): bend(peg(q, k, 'metal', col, (t, .2055 - drop, x1), (0, .42, 1), smooth=30, name='pad pins'), d)


def fist(d):
    """A floating caliper: two fingers outside, one piston inside, sliding on two pins in a steel bracket."""
    L = S.LEVEL; red, sl = d.cal['col'], d.cal.get('slot', 'trim'); drop = d.drop; T = d.cal.get('T', .062 if d.front else .054); xo, xi = d.xa, d.xd - d.b - .015; mid, wide = (xo + xi) / 2, xo - xi; iron = 0x565a62; seg = 1 if L < 2 else 3; M = lambda z: Matrix.Translation((0, 0, z)); hi = .2205 - drop
    # the outer claw: a plate with a window between its fingers, thick at the shoulder
    O = [(-T, .1960 - drop), (-T * .92, .1560 - drop), (-T * .34, .1520 - drop), (-T * .26, .1660 - drop), (T * .26, .1660 - drop), (T * .34, .1520 - drop), (T * .92, .1560 - drop), (T, .1960 - drop), (T * .94, hi - .004), (-T * .94, hi - .004)]
    O = rounded(O, [.010, .008, .006, .008, .008, .006, .008, .010, .008, .008], S.pick(1, 2, 5)); bend(plate(dense(O, .012, closed=True) if L == 2 else O, .0185, sl, red, M(xo), r=.0040 if L == 2 else 0, seg=3, name='caliper'), d)
    bend(box((0, hi - .0085, mid), (T * 1.84, .0170, wide + .018), sl, red, r=.0055, seg=seg, name='caliper'), d)       # over the disc
    if L == 2:
        for t in (-T * .60, T * .60): bend(box((t, .1900 - drop, xo + .0190), (.0050, .040, .0050), sl, red, r=.0018, seg=2, name='caliper'), d)
        for t in (-T * .30, T * .30): bend(box((t, hi + .0004, mid), (.0060, .0030, wide * .9), sl, red, r=.0012, seg=1, name='caliper'), d)
    bend(box((0, .1840 - drop, xi - .0170), (T * 1.70, .060, .034), sl, red, r=.010, seg=seg, name='caliper'), d); bend(peg([(.0330, 0), (.0330, .030), (.0290, .036), (0, .037)], S.pick(8, 12, 28), sl, red, (0, .1720 - drop, xi - .026), (0, 0, -1), smooth=40, name='caliper'), d)
    if L: pads(d, T * .94, drop)
    # the bracket: two arms over the disc and a bar across the front, bolted to the upright
    for s in (-1, 1):
        t = s * (T + .0125)
        for x in (xo + .0040, xi - .0040): bend(box((t, .1770 - drop, x), (.0180, .066, .0110), 'metal', iron, r=.0035, seg=1 if L < 2 else 2, name='bracket'), d)
        bend(box((t, .2075 - drop, mid), (.0180, .0125, wide + .0150), 'metal', iron, r=.0035, seg=1 if L < 2 else 2, name='bracket'), d)
        if L: bend(peg([(.0068, -.004), (.0068, .006), (.0092, .008)] + ([(.0092, .012), (.0078, .0145), (.0092, .017), (.0078, .0195), (.0092, .022)] if L == 2 else []) + [(.0080, .026), (0, .0265)], S.pick(5, 6, 16), 'trim', 0x0e0f11, (s * (T + .010), .1980 - drop, xi - .008), (0, 0, -1), smooth=50, name='slide pins'), d)
        if L == 2: bend(peg([(.0082, 0), (.0082, .0050), (.0072, .0060), (0, .0060)], 6, 'metal', ZINC, (s * (T + .0125), .1560 - drop, xo + .0092), (0, 0, 1), smooth=20, name='caliper bolts'), d)
    if L: bend(box((0, .1475 - drop, xo + .0052), (T * 2 + .040, .0110, .0085), 'metal', iron, r=.003, seg=1 if L < 2 else 2, name='bracket'), d)
    if L == 2:
        for s in (-1, 1): bend(sweep(spline([(s * T * 1.02, .1900 - drop, xo + .006), (s * T * .97, .1900 - drop, xo + .0195), (s * T * .74, .1880 - drop, xo + .0215), (s * T * .52, .1700 - drop, xo + .0205), (s * T * .50, .1640 - drop, xo + .0150)], 5), circle(.0015, 6), 'metal', 0xb4b9c1, name='pad spring'), d)
        nipple(d, (d.up * T * .5, .2140 - drop, xi - .020), sl, red)


def fix(p, c):
    """Turn a closed, roughly round shell so that it looks out from its middle."""
    a = 0.0; c = np.asarray(c, float)
    for f in p.F:
        q = p.V[list(f)]; n = sum(np.cross(q[i] - q[0], q[i + 1] - q[0]) for i in range(1, len(f) - 1)); a += float(n @ (q.mean(0) - c))
    if a < 0: p.F = [f[::-1] for f in p.F]
    return p


def caliper_words(d, far):
    """words: (big, small) on the caliper's outer face, ink their colour."""
    w = d.cal.get('words'); L = S.LEVEL; ink = d.cal.get('ink', 0xf6f7f8)
    if not w: return
    k = -1 if far else 1; side_ = 0xc9ccd1 if L == 2 and ink == 0xf6f7f8 else ink if L == 2 else None
    if d.cal['kind'] == 'fist':
        if L: r0 = .2045 - d.drop; word(w[0], .0100, lambda a, b: (np.stack([np.full(len(a), d.xa + .0186), (r0 + b) * np.cos(d.c + a / .18), -(r0 + b) * np.sin(d.c + a / .18)], 1), np.tile([1.0, 0, 0], (len(a), 1))), far, .0007, 'trim', ink, side_, bold=.026, space=1.06, res=S.pick(1, 1, 3), width=(d.cal.get('T', .062 if d.front else .054)) * 1.5)
        return
    base, lob, _ = caliper_front(d); drop = d.drop; r0 = .1895 - drop; T = d.T
    def put(t0):
        def q(a, b): t, r = t0 + a, r0 + b; ph = d.c + t / .180; x = d.xa + base(r + drop) + lob(t, r + drop); n = len(t); return np.stack([x, r * np.cos(ph), -r * np.sin(ph)], 1), np.tile([1.0, 0, 0], (n, 1))
        return q
    two = len(w) > 1 and w[1]
    word(w[0], .0128, put(-k * T * .205 if two else 0), far, .0009, 'trim', ink, side_, bold=.026, space=1.08, res=S.pick(1, 1, 3), width=T * (.60 if two else 1.02), shear=d.cal.get('shear', 0))
    if L and two: word(w[1], .0082, put(k * T * .365), far, .0008, 'trim', ink, side_, bold=.012, space=1.05, res=S.pick(1, 1, 2), width=T * .39)


# ------------------------------------------------------------------------------------------------ what stands behind the disc

def make_carrier(d):
    """Dust shield, upright, hub and drive shaft, ends of the wishbones, steering rod, damper and spring, hose and cable. carrier: spring, damper (colours),
    arm (colour), strut (True: the damper stands on the upright and there is no upper arm), driven ('front', 'rear', 'all'), sensor."""
    L = S.LEVEL; o = d.o.carrier; x = d.xd - d.b; c = d.c; sg = 1 if d.front else -1; k_ = d.k; steel_, armc = o.get('upright', 0x6f747d), o.get('arm', 0x7b8089); wide = o.get('gap', .86 if d.front else .74)
    a0, a1 = c + wide, c + TAU - wide; n = S.pick(6, 14, 48); ph = np.linspace(a0, a1, n + 1); R = d.disc + .0065   # shield: a pressed sheet on the side away from the caliper
    prof = [(.070, x - .020), (.100, x - .013), (.150, x - .012), (R - .010, x - .0120), (R - .003, x - .0100), (R, x - .0040), (R + .0012, x - .0040), (R - .002, x - .0112), (R - .010, x - .0132), (.150, x - .0132), (.100, x - .0142), (.070, x - .0212)]
    if L < 2: prof = [prof[i] for i in (0, 3, 5)]
    end = .055 * (1 - ease(np.minimum(ph - a0, a1 - ph) / .30)) ** 2; P = np.array([out3(ring2(np.minimum(r, np.maximum(R - end, .071) + (r - R) * .02), ph), h) for r, h in prof]); outside_first(grid(P, 'trim', 0x22242a, smooth=40, name='shield'))
    if L == 0: return
    if L == 2:                                            # beads pressed into it
        for q in np.linspace(a0 + .3, a1 - .3, 7): sweep([out3(ring2(r, q), x - .0126) for r in np.linspace(.112, R - .022, 5)], [(-.004, -.0016), (0, -.0036), (.004, -.0016), (0, .0004)], 'trim', 0x22242a, up=(1, 0, 0), smooth=60, name='shield')
    X = x - .052; m = S.pick(8, 12, 28); inn = min(.505 - d.xo, -d.f - .060)                       # how far in it all reaches: behind the wheel arch liner
    turned([(.046, x - .070), (.056, x - .066), (.060, x - .050), (.060, x - .032), (.052, x - .024), (.040, x - .022)], m, 'metal', steel_, smooth=40, name='upright'); turned([(.036, x - .078), (.044, x - .076), (.047, x - .068)], m, 'metal', 0x4a4d54, name='upright')
    top, low = Vector((X - .014, .142, -.010 * sg)), Vector((X + .006, -.142, .004 * sg)); bar = lambda pts, w, h, col=steel_, up=(1, 0, 0), sl='metal', nm='upright': sweep(spline(pts, 2 if L == 1 else 5), rounded([(-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)], .16, 1 if L == 1 else 3), sl, col, up=up, scale=lambda u: (w(u), h(u)), smooth=45, name=nm); lerp = lambda a, b: (lambda u: a + (b - a) * u); strut = o.get('strut')
    bar([(X, .040, 0), (X - .004, .090, -.004 * sg), top], lerp(.066, .030), lerp(.030, .024)); bar([(X, -.040, 0), (X + .004, -.090, 0), low], lerp(.070, .034), lerp(.032, .026)); k = Vector((X, .150 * math.cos(c), -.150 * math.sin(c))); bar([(X, .034 * math.cos(c), -.034 * math.sin(c)), k], lerp(.110, .150), lerp(.028, .020))
    def joint(p, way):                                    # ball joints with their boots
        w = Vector(way).normalized(); peg([(.0150, -.012), (.0165, -.008), (.0165, .006), (.0135, .009)], S.pick(6, 8, 18), 'metal', 0x4a4d54, p, w, name='joints')
        if L == 2: peg([(.0135, .008), (.0150, .011), (.0128, .0135), (.0140, .0160), (.0112, .0185), (.0120, .0205), (.0075, .0230)], 16, 'trim', 0x0d0e10, p, w, name='joints'); peg([(.0085, -.020), (.0085, -.013), (.0100, -.012)], 6, 'metal', ZINC, p, w, smooth=20, name='joints')
    joint(low + Vector((0, -.014, 0)), (0, 1, 0)); arm = lambda a, b, w, h, col=armc: bar([a, a * .62 + b * .38 + Vector((0, .006, 0)), b], w, h, col, up=(0, 1, 0), nm='wishbones'); t0, l0 = top + Vector((0, .016, 0)), low + Vector((0, -.016, 0))
    if not strut: joint(top + Vector((0, .014, 0)), (0, -1, 0))
    for s in (-1, 1):
        if not strut: arm(t0, Vector((inn, t0.y + .006, s * .084 + t0.z)), lerp(.024, .020), lerp(.018, .014))
        arm(l0, Vector((inn, l0.y + .012, s * .118 + l0.z)), lerp(.030, .024), lerp(.022, .017))
    z = .092 * -sg; a, b = Vector((X - .004, -.052, z)), Vector((inn, -.044, z * 1.02)); bar([(X, -.030, z * .3), (X - .002, -.045, z * .75), a], lerp(.040, .020), lerp(.022, .018)); joint(a, (0, 1, 0)); tube([a, b], .0075, 'metal', ZINC, n=S.pick(5, 6, 12), name='steering rod'); v = (b - a).normalized()      # steering rod (front) or toe link (rear)
    if L == 2:
        peg([(.0105, 0), (.0105, .009), (.0095, .010)], 6, 'metal', 0x6f747d, a + v * .034, v, smooth=20, name='steering rod')
        if abs(b.x - a.x) > .11: q = [(.0085, 0)] + [(.0125 + .0030 * (i % 2) + i * .0004, .004 + i * .0036) for i in range(9)] + [(.0120, .040)]; peg(q, 16, 'trim', 0x0e0f11, a + v * (abs(b.x - a.x) - .046), v, smooth=50, name='steering rod')
    if o.get('driven', 'all') in ('all', 'front' if d.front else 'rear'):                         # drive shaft with its boot
        q = [(.0370, x - .076), (.0400, x - .079), (.0400, x - .094)] + ([(.0400 - .0024 * i + (.0040 if i % 2 else 0), x - .094 - .0052 * i) for i in range(1, 9)] if L == 2 else []) + [(.0165, x - .140), (.0135, x - .142), (.0135, min(inn, x - .150))]; turned(q[::-1], S.pick(6, 10, 26), 'trim', 0x121316, smooth=50, name='drive shaft')
    if L == 2:                                            # the toothed ring the wheel sensor reads
        around(box((x - .0800, .0425, 0), (.0070, .0050, .0032), 'metal', 0x8d929b, r=0, name='speed ring'), 48); turned([(.0402, x - .0840), (.0410, x - .0838), (.0410, x - .0762), (.0402, x - .0760)], 48, 'metal', 0x5b5f67, name='speed ring')
        box((x - .080, .058, .010), (.012, .018, .012), 'trim', 0x0e0f11, r=.002, M=Matrix.Rotation(.5, 4, 'X'), name='speed ring'); tube(spline([(x - .082, .060, .040), (x - .110, .090, .050), (x - .150, .110, .052), (inn, .120, .060)], 5), .0028, 'trim', 0x0b0b0d, n=6, name='cables')
        if d.rim.hub != 'lock': turned([(.0225, x + .004), (.0225, x + .020), (.0205, x + .022), (.0130, x + .022), (.0125, x + .018), (0, x + .018)], 6, 'metal', ZINC, smooth=20, name='hub nut')
    # damper leaning in, its spring round it, clear of the tyre's inner side
    a = Vector((-d.f - .036, (-.128 if not strut else -.030), .026 * sg)); b = Vector((-d.f - (.075 if not strut else .062), .232, .010 * sg)); v = (b - a).normalized(); l = (b - a).length; dc = o.get('damper', 0x2b2d33)
    if strut and L: bar([(X - .004, .050, 0), (X - .012, .085, 0), a + v * (l * .30)], lerp(.050, .036), lerp(.026, .020))
    peg([(.0125, 0), (.0190, .012), (.0190, l * .50), (.0215, l * .505), (.0215, l * .53), (.0110, l * .535)], S.pick(6, 8, 20), 'metal', dc, a, v, name='damper'); peg([(.0065, l * .5), (.0065, l)], S.pick(5, 6, 10), 'metal', 0xc8ccd3, a, v, name='damper')
    for h in (.30, .985): peg([(.0190, l * h - .004), (.0330, l * h - .003), (.0340, l * h), (.0330, l * h + .003), (.0190, l * h + .004)], S.pick(6, 10, 24), 'metal', 0x55585f, a, v, name='damper')
    s1 = v.cross(Vector((0, 0, 1))).normalized(); s2 = v.cross(s1); turns, k = 6.5 if not strut else 4.5, S.pick(4, 6, 16); m = int(turns * k); tube([a + v * (l * .315 + l * .655 * i / m) + (s1 * math.cos(TAU * i / k) + s2 * math.sin(TAU * i / k)) * .0275 for i in range(m + 1)], .0046, 'trim', o.get('spring', S.RED), n=S.pick(3, 4, 7), name='spring')
    if L == 2:                                            # brake hose from the caliper's inner half to a bracket
        w = Vector((x - .046, .196 * math.cos(c + d.up * .30), -.196 * math.sin(c + d.up * .30))); q = Vector((inn, .150, -.060 * sg)); mid = (w + q) / 2 + Vector((0, .018, 0)); tube(spline([w + Vector((.016, 0, 0)), w, w + Vector((-.030, -.012, .004)), mid, q], 6), .0052, 'trim', 0x0c0c0e, n=8, name='brake hose')
        peg([(.0085, -.006), (.0085, .006), (.0060, .007)], 12, 'metal', ZINC, w + Vector((.012, 0, 0)), (1, 0, 0), name='brake hose'); peg([(.0060, -.012), (.0072, -.010), (.0072, .010), (.0060, .012)], 10, 'metal', ZINC, mid, q - mid, name='brake hose')


def fix_flat(p):
    """Turn flat pieces on the wheel's outer side to look out, each by itself."""
    p.F = [f if np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]])[0] > 0 else f[::-1] for f in p.F]


def outside_first(p):
    v = p.V[list(p.F[0])]
    if np.cross(v[1] - v[0], v[2] - v[0])[0] < 0: p.F = [f[::-1] for f in p.F]
    return p
