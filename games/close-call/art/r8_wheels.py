"""The R8's wheels: ten slim spokes in five swept pairs, tyre, ceramic brakes and the ends of the suspension.

A wheel stands at the origin, its axle along x, the outside towards +x. turn(front) is all that spins, still(front) what
does not, letters(front, far) the lettering; far is for the wheels the game mirrors, so that they read the right way too.
Angles run clockwise from the top as you look at the wheel: ph 0 is up, a quarter turn is towards the car's tail (left side).
"""
import math, os
import bpy, bmesh
import numpy as np
from types import SimpleNamespace
from mathutils import Vector, Matrix
from mathutils.geometry import delaunay_2d_cdt
from carkit import *
import r8_spec as S

RUBBER, GROOVE, MILLED, BLACKG, WELL, HUBG = 0x15161a, 0x08080a, 0xdde1e7, 0x101216, 0x1a1c21, 0x25282e
CERAMIC, DARKALU, ZINC, INKY = 0x6b6c70, 0x3a3d44, 0x9a9fa8, 0x08090b
PAIR = TAU / 5
WR, RIM = S.WR, S.RIM
_INTER = os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles', 'fonts', 'Inter.woff2')


def dims(front):
    d = SimpleNamespace(front=front)
    d.f = (S.TYREF if front else S.TYRER) / 2            # half the tyre's width
    d.e = d.f - .0085                                    # the milled lip
    d.D = .036 if front else .056                        # how far the hub lies inside the lip
    d.pad = d.e - d.D - .012                             # the floor the bolts sit in
    d.hub = d.pad - .023                                 # where the wheel meets the hub
    d.disc, d.b = (.192, .019) if front else (.182, .016)  # brake disc: radius, half its thickness
    d.xd = d.hub - .049 if front else d.hub - .046
    d.xa = d.xd + d.b + .015                             # inner face of the caliper's outer half
    d.c = math.radians(80) if front else math.radians(-70)  # the caliper: behind the front axle, ahead of the rear one
    d.T = .118 if front else .092                        # half its length, along the arc
    d.up = -1 if front else 1                            # which of its ends is the upper one
    d.dish = pchip([.030, .060, .085, .13, .18, .22, .249, .257], [d.e - d.D * k for k in (1.0, 1.0, .94, .70, .36, .13, .025, 0)])
    return d


# ------------------------------------------------------------------------------------------------ small tools

def ring2(r, ph): r, ph = np.broadcast_arrays(np.asarray(r, float), np.asarray(ph, float)); return np.stack([r * np.sin(ph), r * np.cos(ph)], -1)


def out3(Q, x): Q = np.asarray(Q, float); return np.stack([np.broadcast_to(x, Q.shape[:-1]), Q[..., 1], -Q[..., 0]], -1)


FACE = np.array([[0, 0, 1, 0], [0, 1, 0, 0], [-1, 0, 0, 0], [0, 0, 0, 1.0]])  # a drawing (right, up, towards you) on the wheel's outer side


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
    p = lathe(prof, n, slot, col, M, **kw); return p


def bend(p, d, rm=.180):
    """From the caliper's drawing board (along the arc, distance from the axle, outwards) to its place round the disc."""
    ph = d.c + p.V[:, 0] / rm; r = p.V[:, 1]; p.V = np.stack([p.V[:, 2], r * np.cos(ph), -r * np.sin(ph)], 1)
    return p


def area2(L): L = np.asarray(L); a, b = L, np.roll(L, -1, 0); return .5 * float((a[:, 0] * b[:, 1] - b[:, 0] * a[:, 1]).sum())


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


def inside_many(L, P):
    L, P = np.asarray(L), np.asarray(P); a, b = L, np.roll(L, 1, 0); c = np.zeros(len(P), bool)
    for (x0, y0), (x1, y1) in zip(a, b):
        k = (y0 > P[:, 1]) != (y1 > P[:, 1])
        c ^= k & (P[:, 0] < (x1 - x0) * (P[:, 1] - y0) / ((y1 - y0) or 1e-30) + x0)
    return c


def sheet(solid, holes, x, slot, col, more=(), face=1, lines=(), **kw):
    """A flat drawing with holes, filled with triangles and laid on a turned surface x(r). face -1: seen from the inside."""
    loops = [np.asarray(l, float) for l in (*solid, *holes)]; V, E = [], []
    for l in loops: k = len(V); V += [Vector(p) for p in l]; E += [(k + i, k + (i + 1) % len(l)) for i in range(len(l))]
    V += [Vector(p) for p in more]
    for a, b in lines: k = len(V); V += [Vector(a), Vector(b)]; E.append((k, k + 1))
    v, _, f, *_ = delaunay_2d_cdt(V, E, [], 0, 1e-7)
    Q = np.array([p[:] for p in v]); T = np.array([t for t in f if len(t) == 3]); mid = Q[T].mean(1)
    ok = np.zeros(len(T), bool)
    for l in solid: ok |= inside_many(l, mid)
    for l in holes: ok &= ~inside_many(l, mid)
    T = T[ok]; a, b, c = Q[T[:, 0]], Q[T[:, 1]], Q[T[:, 2]]; s = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
    T = T[np.abs(s) > 1e-11]; s = s[np.abs(s) > 1e-11]; T[s * face < 0] = T[s * face < 0][:, ::-1]
    used, inv = np.unique(T, return_inverse=True); Q = Q[used]; r = np.linalg.norm(Q, axis=1)
    fx = x if callable(x) else (lambda q: np.full(len(q), float(x))); slope = (fx(r + 5e-4) - fx(r - 5e-4)) / 1e-3
    N = np.stack([np.ones(len(r)), -slope * Q[:, 1] / np.maximum(r, 1e-6), slope * Q[:, 0] / np.maximum(r, 1e-6)], 1) * face; N /= np.linalg.norm(N, axis=1)[:, None]
    return Part(out3(Q, fx(r)), inv.reshape(-1, 3).tolist(), slot, col, N=N, **kw)


def side_of(L):
    """For an outline that has the open air on its left: the direction into the air, and how far that is clockwise (-1..1)."""
    t = np.roll(L, -1, 0) - np.roll(L, 1, 0); t /= np.maximum(1e-9, np.linalg.norm(t, axis=1))[:, None]; n = np.stack([-t[:, 1], t[:, 0]], 1)
    ph = np.arctan2(L[:, 0], L[:, 1]); return n, n[:, 0] * np.cos(ph) - n[:, 1] * np.sin(ph)


def walls(L, x, steps, slot, col, slimmer=False, **kw):
    """The sides of a cut-out. L has the opening on its left. steps: (depth, into the opening on a side that faces
    clockwise, the same on the other side); a depth may be a function of the distance from the axle."""
    n, s = side_of(L); w = ease((s + 1) / 2)[:, None]; r = np.linalg.norm(L, axis=1); slim = np.clip((r - .035) / .045, .25, 1)[:, None] if slimmer else 1; x0 = x(r) if callable(x) else np.full(len(L), float(x)); rows = []
    for dep, a, b in steps: rows.append(out3(L + n * (a * w + b * (1 - w)) * slim, x0 - (dep(r) if callable(dep) else dep)))
    return grid(np.array(rows), slot, col, wrap=True, **{'smooth': 40, **kw})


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
    """Lettering, cap metres high. put(right, up) gives points on the surface and the way out of it."""
    V, F, E = glyphs(s, **kw); k = cap / max(1e-6, np.ptp(glyphs('H', kw.get('bold', 0), 1.0, 0.0, 1)[0][:, 1])); sx = k if width is None else min(k, width / np.ptp(V[:, 0]))
    P, N = put(V[:, 0] * sx * (-1 if far else 1), V[:, 1] * k); n = len(V); W, G = [P + N * h], [f for f in F]
    if side is not None and h > 0: W.append(P - N * sunk); G += [(b, a, a + n, b + n) for a, b in E]
    if far: G = [f[::-1] for f in G]
    C = np.tile(lin(col), (len(W) * n, 1))
    if len(W) == 1: return Part(W[0], G, slot, C, smooth=30, name='letters')
    # the sides have their own corners, so that the edge stays crisp and may have another colour
    q = [i for f in G[len(F):] for i in f]; A = np.concatenate(W); V2 = np.concatenate([W[0], A[q]]); C2 = np.concatenate([np.tile(lin(col), (n, 1)), np.tile(lin(side), (len(q), 1))])
    return Part(V2, G[:len(F)] + [tuple(range(n + i, n + i + 4)) for i in range(0, len(q), 4)], slot, C2, smooth=30, name='letters')


def on_side(x, r0, ph):
    """Lettering on an arc round the axle, on a turned surface x(r)."""
    def put(a, b):
        r = r0 + b; q = ph + a / r0; X = x(r); sl = (x(r + 1e-3) - x(r - 1e-3)) / 2e-3; N = np.stack([np.ones(len(r)), -sl * np.cos(q), sl * np.sin(q)], 1)
        return np.stack([X, r * np.cos(q), -r * np.sin(q)], 1), N / np.linalg.norm(N, axis=1)[:, None]
    return put


# ------------------------------------------------------------------------------------------------ tyre

# the section: how far inside the widest point, from the bead to the shoulder; then the tread from the shoulder to the crown
SIDE = [(.2590, .0125), (.2630, .0084), (.2650, .0050), (.2680, .0012), (.2705, .0000), (.2735, .0004), (.2756, .0021), (.2800, .0027), (.3150, .0085), (.3240, .0118), (.3325, .0165)]
CROWN = [(.0165, .3325), (.0205, .3375), (.0265, .3422), (.034, .3460), (.045, .3486), (.060, .3497), (.080, .35)]


def flank(f): g = pchip([a[0] for a in SIDE], [a[1] for a in SIDE]); return lambda r: f - np.where((r > .28) & (r < .315), .0027 + (r - .28) * (.0058 / .035), g(r))


def crown(f):
    g = pchip([a[0] for a in CROWN], [a[1] for a in CROWN]); return lambda x: g(np.minimum(f - np.abs(x), .080))


def tyre(d):
    f, side, top = d.f, flank(d.f), crown(d.f); n = S.pick(28, 56, 128); L = S.LEVEL; edge = f - .0165
    # outer side: rim protector, fine rings, the raised band for the lettering, the step under the shoulder
    if L == 2:
        row = [(r, 0) for r in (.2590, .2630, .2641, .2655, .2668, .2680, .2692, .2705, .2720, .2735, .2747, .2756)]
        for r in (.2768, .2781, .2794): row += [(r - .0004, 0), (r - .00015, .00035), (r + .00015, .00035), (r + .0004, 0)]
        row += [(.2806, 0), (.2809, .0005), (.2819, .0005), (.2822, 0), (.2900, 0), (.3000, 0), (.3100, 0), (.3134, 0), (.3137, .0005), (.3148, .0005), (.3151, 0), (.3195, 0), (.3240, 0), (.3285, 0), (.3290, .0004), (.3300, .0004), (.3305, 0), (.3325, 0)]
    else: row = [(r, 0) for r in S.pick((.2590, .2650, .2700, .2756, .3000, .3240, .3325), (.2590, .2630, .2655, .2680, .2705, .2735, .2756, .2800, .2990, .3150, .3240, .3325), ())]
    outer = [(r, float(side(np.array(r))) + h) for r, h in row]
    turned(outer[::-1], n, 'trim', RUBBER, smooth=34, name='sidewall')
    turned([(r, -float(side(np.array(r)))) for r in S.pick((.259, .27, .30, .3325), (.259, .265, .2705, .2756, .30, .324, .3325), (.255, .259, .265, .2705, .2756, .28, .30, .315, .324, .3325))], S.pick(28, 40, 64), 'trim', RUBBER, smooth=34, name='sidewall in')
    k = (f - .0205) / (.1225 - .0205)                    # the rear tyre has the same pattern, wider
    grooves = [(.0600 * k, .0088), (.0215 * k, .0104), (-.0200 * k, .0104), (-.0590 * k, .0088)]
    if L < 2:                                            # turned grooves, and thin dark cuts across the shoulders
        xs = [-edge, -f + .0265, -f + .034]; pts = [(x, 0) for x in xs]
        if L == 1:
            for g, w in grooves[::-1]: pts += [(g - w / 2, 0), (g - w / 2 + .001, .006), (g + w / 2 - .001, .006), (g + w / 2, 0)]
        else: pts += [(0, 0)]
        pts += [(-x, 0) for x in xs[::-1]]
        turned([(float(top(np.array(x))) - h, x) for x, h in pts], n, 'trim', RUBBER, smooth=34, name='tread')
        if L == 1:
            for sg in (-1, 1):
                m = np.array([f - .0168, f - .0265, f - .0340, f - .0500]); xs = sg * m; w = np.array([.0024, .0024, .0018, .0010]); s = np.array([0, .008, .012, .016]); q = np.array(pts[-5:]); r = np.interp(m, q[:, 0], top(q[:, 0])) + .0003
                P = np.stack([out3(ring2(r, (s + q * w) / WR), xs) for q in (-1, 1)]); grid(P, 'trim', GROOVE, flip=sg < 0, name='tread'); around(Part.all[-1], n)
        return
    # best version: every block of the tread stands by itself on the carcass, with real gaps between
    deep = lambda x: np.interp(f - np.abs(x), [.0165, .021, .032], [.0004, .0032, .0072])
    def under(x, extra=0.0):                              # a point below the surface, straight in from it
        x = np.asarray(x, float); sl = (top(x + 2e-4) - top(x - 2e-4)) / 4e-4; q = np.sqrt(1 + sl * sl); h = deep(x) + extra; return x + sl / q * h, top(x) - h / q
    xs = np.array([-f + m for m in (.0165, .021, .0265, .034, .045)] + [g + s * w / 2 for g, w in grooves[::-1] for s in (-1, 1)] + [f - m for m in (.045, .034, .0265, .021, .0165)]); bx, br = under(np.sort(xs))
    turned(list(zip(br, bx)), n, 'trim', GROOVE, smooth=60, name='carcass')
    N = 64; pitch = TAU / N
    def block(x, lo, hi, ns):
        """One block: its two sides across the tyre at lo(x) and hi(x) (metres round the tyre)."""
        x = np.asarray(x, float); u = np.linspace(0, 1, ns + 1)[:, None]; s = np.array([lo(q) for q in x]) * (1 - u) + np.array([hi(q) for q in x]) * u; X = np.broadcast_to(x, s.shape)
        P = out3(ring2(top(X), s / WR), X); a, b = P.shape[:2]; F = [(i * b + j, i * b + j + 1, (i + 1) * b + j + 1, (i + 1) * b + j) for i in range(a - 1) for j in range(b - 1)]
        rim = [(0, j) for j in range(b)] + [(i, b - 1) for i in range(1, a)] + [(a - 1, j) for j in range(b - 2, -1, -1)] + [(i, 0) for i in range(a - 2, 0, -1)]
        ux, ur = under(X, .0003); Q = out3(ring2(ur, s / WR), ux); m = len(rim); k = a * b
        V = np.concatenate([P.reshape(-1, 3), np.array([P[i] for i in rim]), np.array([Q[i] for i in rim])])
        F += [(k + i, k + m + i, k + m + (i + 1) % m, k + (i + 1) % m) for i in range(m)]
        c = np.concatenate([np.tile(lin(RUBBER), (k + m, 1)), np.tile(lin(GROOVE), (m, 1))])
        # facing out: the first face must look away from the axle
        v = V[list(F[0])]; nn = np.cross(v[1] - v[0], v[2] - v[0])
        if nn @ np.array([0, *v[0][1:]]) < 0: F = [f_[::-1] for f_ in F]
        p = Part(V, F, 'trim', c, smooth=30, name='tread'); return around(p, N)
    p_ = pitch * WR
    cut = lambda way, wide: (lambda x: way(x) + wide(x) / 2, lambda x: way(x) + p_ - wide(x) / 2)
    for sg, (g, w) in ((1, grooves[0]), (-1, grooves[3])):  # shoulders: a wide slot that starts as a hair line, and a fine cut between
        x0, x1 = abs(g) + w / 2, edge; xs = [x0, x0 + .009, x0 + .016, f - .034, f - .0265, f - .021, x1]
        way = lambda x: .0125 * ease(np.array((abs(x) - x0) / (x1 - x0))) * (1 if sg > 0 else -1); wide = lambda x: float(np.interp(abs(x), [x0, x0 + .009, x0 + .016, x1], [.0009, .0012, .0040, .0046])); fine = lambda x: float(np.interp(abs(x), [x0, x1 - .012, x1], [.0004, .0010, .0010]))
        lo = lambda x: way(x) + wide(x) / 2; m0 = lambda x: way(x) + p_ / 2 - fine(x) / 2; m1 = lambda x: way(x) + p_ / 2 + fine(x) / 2; hi = lambda x: way(x) + p_ - wide(x) / 2
        block([sg * x for x in xs], lo, m0, 1); block([sg * x for x in xs], m1, hi, 1)
    for i, (lean, big) in enumerate(((.55, .0036), (.30, .0012), (-.55, .0036))):  # three ribs with slanting cuts, open at one side
        a = grooves[i + 1][0] + grooves[i + 1][1] / 2; b = grooves[i][0] - grooves[i][1] / 2; m = (a + b) / 2; q = 1 if i == 0 else -1
        way = lambda x: (x - m) * lean + (.35 if i == 1 else 0) * p_; wide = lambda x: float(np.interp((x - m) * q / (b - a) + .5, [0, .42, .58, 1], [.0007, .0008, big * .8, big]))
        block([a, a + (b - a) * .42, a + (b - a) * .58, b] if i != 1 else [a, m, b], *cut(way, wide), 2)
    for g, w in grooves:                                  # wear bars across the grooves
        x = np.array([g - w / 2 - .0002, g + w / 2 + .0002]); r = top(x) - .0055; b = top(x) - .0078
        P = np.array([out3(ring2(q, s / WR), x) for q, s in ((b, -.0056), (r, -.0045), (r, .0045), (b, .0056))]); p = grid(P, 'trim', 0x101114, name='wear bars', smooth=20)
        v = p.V[list(p.F[1])]; nn = np.cross(v[1] - v[0], v[2] - v[0])
        if nn @ np.array([0, *v[0][1:]]) < 0: p.F = [f_[::-1] for f_ in p.F]
        around(p, 8, .02)
    # fine ribs like the milling of a coin, in eight fields under the shoulder
    r = np.array([.3164, .3200, .3240, .3276]); X = side(r); V = []
    for q, h in ((-.0011, -.0002), (0, .00055), (.0011, -.0002)): V.append(out3(ring2(r, q / .32 + (r - .32) * 1.6), X + h))
    p = grid(np.array(V), 'trim', 0x1b1c21, smooth=20, name='fine ribs')
    if np.cross(p.V[p.F[0][1]] - p.V[p.F[0][0]], p.V[p.F[0][2]] - p.V[p.F[0][0]])[0] < 0: p.F = [f_[::-1] for f_ in p.F]
    around(p, 0, angles=[i * TAU / 8 + (j - 9.5) * .0092 * 2 for i in range(8) for j in range(20)])


# ------------------------------------------------------------------------------------------------ rim

ROUT = .2490                                             # where the windows end and the lip begins
_gap = pchip([.056, .070, .085, .105, .15, ROUT], [.0165, .0162, .0154, .0146, .0146, .0165])   # half the gap between the two spokes of a pair
_thin = pchip([.040, .056, .070, .086, .12, .20, ROUT], [.0060, .0062, .0076, .0098, .0118, .0120, .0148])   # the plain spoke
_wide = pchip([.040, .056, .070, .086, .13, .160, .200, ROUT], [.0125, .0130, .0143, .0158, .0165, .0190, .0322, .0525])   # the one that forks at its end
_depth = pchip([.04, .08, .13, .20, ROUT], [.030, .033, .029, .024, .028])          # front to back


def _slot(r):
    """Half the opening between the spokes of a pair; at its foot it goes round the bolt."""
    r = np.asarray(r, float); return np.where(r < .056, np.sqrt(np.maximum(0, .0165 ** 2 - (.056 - r) ** 2)), _gap(r))


def swirl(r): u = np.clip((np.asarray(r, float) - .044) / (ROUT - .044), 0, 1); return -.155 * (1 - (1 - u) ** 2.1) * ease(u * 2.2)


def tidy(L, tol, far=.013, soft=4):
    """An outline with its kinks smoothed out and only as many points as its bends need."""
    L = np.asarray(L, float); l = np.linalg.norm(np.roll(L, -1, 0) - L, axis=1); s = np.concatenate([[0], np.cumsum(l)]); n = int(s[-1] / .0012); u = np.arange(n) * s[-1] / n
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


def windows():
    """The outlines cut out of the milled face, for one pair at the top: the slot with its bolt, the big window, the fork."""
    rr = lambda a, b: np.linspace(a, b, max(2, int(round(abs(b - a) / .004)) + 1)); nc = 8
    line = lambda r, u: ring2(r, u / r + swirl(r)); arc = lambda r, a, b: ring2(r, np.linspace(a, b, max(2, int(round(abs(b - a) * r / .004)) + 1)) + swirl(r))
    a, b = _slot(ROUT) / ROUT, (_slot(ROUT) + _thin(ROUT)) / ROUT; w = (_slot(ROUT) + _wide(ROUT)) / ROUT
    # slot: up one side, along the lip, down the other, round the bolt
    q = np.linspace(-PI / 2, PI / 2, 15); foot = np.array([0, .056]) + .0165 * np.stack([np.sin(q), -np.cos(q)], 1)
    r = rr(.056, ROUT); A = chain([line(r, _slot(r)), arc(ROUT, a, -a), line(r[::-1], -_slot(r[::-1])), foot], [.0075, .0075, 0, 0], nc)
    # big window: between the plain spoke and the forked one of the next pair, narrowing to a point near the cap
    r = rr(.0440, ROUT); lo = (_slot(.044) + _thin(.044)) / .044; hi = PAIR - (_slot(.044) + _wide(.044)) / .044
    B = chain([line(r, _slot(r) + _thin(r)), arc(ROUT, b, PAIR - w), line(r[::-1], PAIR * r[::-1] - _slot(r[::-1]) - _wide(r[::-1])), arc(.0440, hi, lo)], [.010, .010, .004, .004], nc)
    # fork: a long triangle
    r = rr(.184, ROUT - .0015); i, o = _slot(r) + .0128, _slot(r) + _wide(r) - .0104
    C = chain([line(r, -i), arc(ROUT - .0015, -i[-1] / r[-1], -o[-1] / r[-1]), line(r[::-1], -o[::-1])], [.0045, .0045, 0], nc)
    tol, far, soft = S.pick(.0016, .0005, .00010), S.pick(.09, .040, .0135), S.pick(2, 4, 5); return [tidy(l if area2(l) > 0 else l[::-1], tol, far, soft) for l in (A, B, C)]


def cuts():
    """Where the milling runs out towards the hub: a slanting line across each spoke, for the pair at the top (plain spoke, forked spoke)."""
    at = lambda r, sg, wide: ring2(r, sg * (_slot(r) + (0 if wide is None else wide(r))) / r + swirl(r)); return (at(.128, 1, None), at(.150, 1, _thin)), (at(.082, -1, None), at(.116, -1, _wide))


def pin(L, p):
    """Give an outline a point next to p; returns the outline and that point."""
    a, b = L, np.roll(L, -1, 0); d = b - a; t = np.clip(((p - a) * d).sum(1) / np.maximum(1e-12, (d * d).sum(1)), 0, 1); q = a + d * t[:, None]; i = int(np.argmin(np.linalg.norm(q - p, axis=1))); q = q[i]
    j = i if t[i] < .5 else (i + 1) % len(L)
    if np.linalg.norm(L[j] - q) < .0012: return L, L[j]
    return np.insert(L, i + 1, q, 0), q


def milled(P):
    """Which points of the face are cut bright (the rest, towards the hub, keeps its paint)."""
    P = np.asarray(P, float); r = np.linalg.norm(P, axis=1); ph = np.arctan2(P[:, 0], P[:, 1]); k = np.round((ph - swirl(r)) / PAIR); Q = np.stack([r * np.sin(ph - k * PAIR), r * np.cos(ph - k * PAIR)], 1); u = ph - k * PAIR - swirl(r)
    (a, b), (c, e) = cuts(); side = lambda a, b: ((b - a)[0] * (Q - a)[:, 1] - (b - a)[1] * (Q - a)[:, 0]) * (1 if (b - a)[0] > 0 else -1) > 0
    return np.where(r > .2, True, np.where(u > 0, side(a, b), side(c, e)))


def unmilled(p, slot, col, name):
    """Take the painted part of a bright piece out and give it its own material."""
    mid = np.array([p.V[list(f)].mean(0) for f in p.F]); k = milled(np.stack([-mid[:, 2], mid[:, 1]], 1)); G = [f for f, q in zip(p.F, k) if not q]; p.F = [f for f, q in zip(p.F, k) if q]
    for part, F in ((None, G), (p, p.F)):
        u, inv = np.unique([i for f in F for i in f], return_inverse=True); it = iter(inv.tolist()); F2 = [tuple(next(it) for _ in f) for f in F]; V, N = p.V[u] if part is None else keepV[u], None if p.N is None else (p.N if part is None else keepN)[u]
        if part is None: keepV, keepN, keepC = p.V, p.N, p.C; Part(V, F2, slot, col, smooth=p.smooth, name=name, N=N)
        else: p.V, p.F, p.N, p.C = V, F2, N, keepC[u]
    return p


def rot2(L, ph): c, s = math.cos(ph), math.sin(ph); return np.stack([L[:, 0] * c + L[:, 1] * s, -L[:, 0] * s + L[:, 1] * c], 1)


def rim(d):
    L = S.LEVEL; A, B, C = windows(); (t0, t1), (w0, w1) = cuts(); A, t0 = pin(A, t0); A, w0 = pin(A, w0); B, t1 = pin(B, t1); B, w1 = pin(B, rot2(w1[None], PAIR)[0]); five = lambda l: [rot2(l, i * PAIR) for i in range(5)]; n = S.pick(28, 56, 128)
    circ = lambda r, m, a=0.0: ring2(r, a + np.arange(m) * TAU / m)[::-1]
    holes = [q for l in (A, B, C) for q in five(l)]
    # the milled face: one turned surface from the cap to the lip, with everything else cut away
    lines = [(rot2(np.array(q), i * PAIR), rot2(np.array(e), (i + o) * PAIR)) for i in range(5) for q, e, o in (([t0], [t1], 0), ([w0], [w1], -1))]
    p = sheet([circ(.2570, n)], holes + [circ(.0318, S.pick(10, 20, 40))], d.dish, 'metal', MILLED, name='milled face', more=[] if L < 2 else circ(.0355, 40, .03), lines=[(a[0], b[0]) for a, b in lines]); unmilled(p, 'gloss', HUBG, 'hub star')
    t = _depth
    if L == 2:
        bright = [(0, 0, 0), (.0009, .0009, .0007)]
        body = [(.0009, .0009, .0007), (.0032, .0021, .0010), (.0085, .0046, .0004), (.0150, .0058, -.0022), (lambda r: t(r) * .80, .0052, -.0040), (lambda r: t(r) * .97, .0030, -.0050), (t, .0012, -.0062)]
    else:
        bright = None; body = S.pick([(0, 0, 0), (lambda r: t(r) * .9, .003, -.002)], [(0, 0, 0), (.0035, .0024, .0010), (.0130, .0056, -.0015), (t, .0020, -.0050)], None)
    for l in (A, B):
        if bright: unmilled(around(walls(l, d.dish, bright, 'metal', 0xeef1f5, name='milled edge'), 5), 'gloss', HUBG, 'hub star')
        around(walls(l, d.dish, body, 'gloss', BLACKG, slimmer=True, name='spoke sides', smooth=50), 5)
    if bright: around(walls(C, d.dish, bright, 'metal', 0xeef1f5, name='milled edge'), 5)
    deep = [(.0009, .0009, .0007), (.0028, .0015, .0012), (.0105, .0030, .0022), (.0118, .0040, .0036)] if L == 2 else S.pick([(0, 0, 0), (.009, .002, .002)], [(0, 0, 0), (.0105, .0030, .0022)], None)
    around(walls(C, d.dish, deep, 'gloss', BLACKG, name='fork pocket', smooth=50), 5)
    nrm, s = side_of(C); w = ease((s + 1) / 2)[:, None]; around(sheet([C + nrm * (deep[-1][1] * w + deep[-1][2] * (1 - w))], [], lambda r: d.dish(r) - deep[-1][0], 'gloss', 0x0b0c0f, name='fork pocket'), 5)
    if L == 2:                                            # the back of the spokes
        def shrunk(l): m, s = side_of(l); w = ease((s + 1) / 2)[:, None]; return l + m * (.0012 * w - .0062 * (1 - w)) * np.clip((np.linalg.norm(l, axis=1) - .035) / .045, .25, 1)[:, None]
        sheet([circ(.2505, 64)], [q for l in (A, B) for q in five(shrunk(l))] + [circ(.030, 24)], lambda r: d.dish(r) - t(r), 'gloss', BLACKG, face=-1, name='spoke backs')
    # the web between two pairs, sunk below the spokes, with its triangle
    nc = S.pick(1, 2, 6); st = S.pick(.05, .03, .014); T = lambda r: (_slot(r) + _thin(r) - .0030) / r + swirl(r); W = lambda r: PAIR - (_slot(r) + _wide(r) - .0030) / r + swirl(r)
    lay = lambda a, b: np.array([a + (b - a) * u for u in np.linspace(0, 1, max(2, int(np.linalg.norm(b - a) / st) + 2))]); at = lambda r, ph: ring2(r, ph); ri = .0425
    r = np.linspace(ri, .146, S.pick(3, 5, 12)); o1 = at(r, T(r)); r2 = np.linspace(.114, ri, S.pick(3, 5, 9)); o2 = at(r2, W(r2)); mid = at(.1145, (T(.1145) * .42 + W(.1145) * .58))
    O = chain([o1, lay(o1[-1], mid), lay(mid, o2[0]), o2, at(ri, np.linspace(W(ri), T(ri), 2))], [0, .016, 0, 0, 0], nc)
    g = .0100; r = np.linspace(.0900, .127, S.pick(2, 3, 5)); h1 = at(r, T(r) + (g - .003) / r); far_ = at(.0975, W(.0975) - g / .0975); H = chain([h1, lay(h1[-1], far_), lay(far_, h1[0])], [.0035, .0050, .0045], nc)
    H = H if area2(H) > 0 else H[::-1]; O = O if area2(O) < 0 else O[::-1]; low = lambda r: d.dish(r) - np.interp(r, [.042, .060, .095], [.0035, .0060, .0100])
    around(sheet([O], [H] if L else [], low, 'gloss', 0x14161b, name='web', more=[] if L < 2 else [at(q, T(q) + (W(q) - T(q)) * k) for q in (.055, .066, .077, .086) for k in (.3, .6)]), 5)
    ed = [(0, 0, 0), (.0006, .0010, .0010), (.0030, .0018, .0018), (.0150, .0002, .0002)] if L == 2 else [(0, 0, 0), (.014, .001, .001)]
    for l in ([O, H] if L else [O]): around(walls(l, low, ed, 'gloss', 0x14161b, name='web', smooth=50), 5)
    # the lip: a hair line, then the flange rolling over to the tyre
    e = d.e
    turned(S.pick([(.2570, e), (.2600, e + .0006), (.2625, e - .0030)], [(.2570, e), (.2590, e + .0010), (.2612, e + .0004), (.2625, e - .0030)],
                  [(.2570, e), (.25715, e - .0005), (.25765, e - .0005), (.2578, e + .0002), (.2586, e + .0011), (.2598, e + .0014), (.2610, e + .0010), (.2619, e - .0002), (.2624, e - .0020), (.2626, e - .0050)])[::-1], n, 'metal', 0xe6e9ee, smooth=50, name='lip')
    # the barrel, looked into from outside: bead seat, hump, drop centre, and out again to the inner flange
    b, i = d.e, -d.f + .0085
    prof = [(.2508, b - .012), (.2492, b - .020), (.2490, b - .046), (.2474, b - .0485), (.2462, b - .052), (.2365, b - .062), (.2335, b - .066), (.2330, b - .070), (.2330, b - .098), (.2338, b - .103), (.2400, b - .118), (.2408, b - .122), (.2430, i + .020), (.2455, i + .008), (.2500, i + .0025), (.2570, i + .0005), (.2600, i)]
    if L < 2: prof = [prof[k] for k in S.pick((0, 5, 8, 16), (0, 2, 5, 6, 8, 10, 13, 16), None)]
    turned(prof, S.pick(20, 40, 96), 'gloss', WELL, smooth=40, name='barrel')
    turned([(.2600, i), (.2612, i - .0010), (.2622, i + .0010), (.2625, i + .004)], S.pick(20, 40, 64), 'gloss', WELL, smooth=50, name='barrel') if L else None
    if L == 2:
        for x, r in ((b - .0474, .2480), (b - .064, .2347), (b - .1105, .2369)): turned([(r, x + .0009), (r - .0004, x + .0004), (r - .0004, x - .0004), (r, x - .0009)], 96, 'metal', 0x8b9098, smooth=50, name='barrel')
    hub(d, five)
    if L: fittings(d)


def hub(d, five):
    """The floor under the milled star with the five bolts, and the cap."""
    L = S.LEVEL; m = S.pick(6, 8, 22); bolt = np.array([0, .056]) + .0128 * np.stack([np.cos(np.arange(m) * TAU / m), np.sin(np.arange(m) * TAU / m)], 1); x = d.pad
    if L: sheet([ring2(.0800, np.arange(S.pick(10, 30, 60)) * TAU / S.pick(10, 30, 60))[::-1]], five(bolt), x, 'gloss', 0x15171c, name='hub floor'); turned([(.0745, d.hub), (.0800, d.hub + .004), (.0812, x - .002), (.0800, x)], S.pick(10, 30, 60), 'gloss', 0x15171c, name='hub floor')
    else: turned([(.080, x), (.030, x)], 10, 'gloss', 0x15171c, name='hub floor')
    M = Matrix.Translation((0, .056, 0)); put = lambda p: around(p.move(M), 5)
    if L: put(turned([(.0128, x), (.0123, x - .0006), (.0123, x - .0095), (.0098, x - .0125), (.0080, x - .0130)], m, 'gloss', INKY, smooth=40, name='bolt seats'))
    if L == 2:  # ball collar, six sides, rounded top with a hollow in it
        put(turned([(.0118, x - .0118), (.0119, x - .0085), (.0112, x - .0068), (.0096, x - .0066)], 20, 'metal', 0x6e737c, smooth=40, name='bolts'))
        put(turned([(.0097, x - .0068), (.0097, x + .0048), (.0090, x + .0062)], 6, 'metal', 0x858a93, smooth=20, name='bolts'))
        put(turned([(.0088, x + .0055), (.0082, x + .0066), (.0056, x + .0068), (.0050, x + .0062), (.0048, x + .0020), (0, x + .0014)], 12, 'metal', 0x858a93, smooth=30, name='bolts'))
    else: put(turned([(.0100, x - .008), (.0098, x + .0052), (.0080, x + .0066), (0, x + .0066)] if L else [(.0105, x), (.0095, x + .005), (0, x + .005)], 6, 'metal', 0x858a93, smooth=20, name='bolts'))
    # cap: a bright ring, a black dish, and four linked diamonds
    c = d.dish(np.array(.0318)); k = S.pick(10, 20, 64)
    turned(([(.0318, c), (.0316, c - .0020), (.0311, c - .0022), (.0309, c + .0002), (.0304, c + .0011), (.0296, c + .0012), (.0288, c + .0004)] if L == 2 else [(.0318, c), (.0300, c + .0012), (.0288, c + .0004)]), k, 'metal', 0xc9ced6, smooth=40, name='cap')
    turned([(.0290, c + .0004), (.0270, c + .0002), (.0180, c + .0011), (.0090, c + .0017), (0, c + .0019)] if L else [(.0290, c + .0004), (0, c + .0018)], k, 'gloss', 0x0b0c0f, smooth=60, name='cap')
    if L:
        size = .0134; seg = 1 if L == 1 else 3
        for i in range(4):
            y = (i - 1.5) * size * .78; q = size * .56; o = float(np.interp(abs(y), [0, .03], [c + .0021, c + .0010]))
            P = rounded([(y + q, 0), (y, q), (y - q, 0), (y, -q)], .0009, seg); lift = np.array([(.0005 if (abs(p[0] - y) > q * .5) == ((i % 2) == (p[0] > y)) else 0) for p in P])  # over one neighbour, under the other
            P3 = np.stack([o + lift, P[:, 1], -P[:, 0]], 1); prof = [(-.0007, -.0006), (.0007, -.0006), (.0007, .0003), (.00035, .0006), (-.00035, .0006), (-.0007, .0003)] if L == 2 else [(-.0007, -.0004), (.0007, -.0004), (0, .0006)]
            sweep(P3, prof, 'metal', 0xe8ebf0, closed=True, up=(1, 0, 0), smooth=30, name='diamonds')


def fittings(d):
    """Valve and balance weights."""
    L = S.LEVEL; ph = PAIR * .50 + swirl(.235) + .06; r0 = .2491; x = d.e - .034; a = np.array([.34, -.94]); at = lambda q: (x + a[0] * q, (r0 + a[1] * q) * math.cos(ph), -(r0 + a[1] * q) * math.sin(ph))
    way = np.subtract(at(1), at(0))
    if L == 2:
        peg([(.0078, -.001), (.0078, .0010), (.0070, .0018)], 16, 'trim', 0x0c0d0f, at(0), way, name='valve')
        peg([(.0060, .0015), (.0060, .0052), (.0050, .0060)], 6, 'metal', 0xa9aeb7, at(0), way, smooth=20, name='valve')
        peg([(.0036, .005), (.0036, .0150), (.0030, .0156), (.0030, .0185)], 10, 'metal', 0xb9bec6, at(0), way, name='valve')
        peg([(.0030, .0178), (.0042, .0180), (.0044, .0186), (.0044, .0272), (.0036, .0288), (0, .0290)], 20, 'trim', 0x15161a, at(0), way, smooth=20, shape=lambda q: 1 + .05 * math.cos(q * 10), name='valve')
    else: peg([(.0060, 0), (.0045, .008), (.0045, .026), (0, .028)], 6, 'metal', 0x8d929b, at(0), way, name='valve')
    if L == 2:
        for i in range(7):  # five and ten gram pieces on their tape
            w = .0165 if i < 5 else .0090; q = PAIR * 2.5 + swirl(.235) + (.0185 * min(i, 5) + (.0140 + .0100 * (i - 6) if i > 5 else 0)) / .2485 - .15
            M = Matrix(spin(q)) @ Matrix.Translation((d.e - .034, .2473, 0)); box((0, 0, 0), (.0175, .0034, w), 'metal', 0x7d828b, r=.0009, seg=1, M=M, name='weights')
            box((0, .0013, 0), (.0190, .0012, w + .0012), 'trim', 0x0e0f11, r=0, M=M, name='weights')


# ------------------------------------------------------------------------------------------------ brake disc

def disc(d):
    """Two drilled rings of carbon ceramic with vanes between, floating on an aluminium bell."""
    L = S.LEVEL; R, b, x = d.disc, d.b, d.xd; ri = .1240; n = S.pick(20, 40, 90); t = .0105
    circ = lambda r, m: ring2(r, np.arange(m) * TAU / m)[::-1]
    def ring(front, m, chamfer):
        x0 = x + b if front else x - b; sg = 1 if front else -1; rh = .0031; loops = []
        if L == 2:
            for i in range(45):
                for r in ((.1375, .1665), (.1470, .1760), (.1570, .1855 if d.front else None))[i % 3]:
                    if r is None or r > R - .0055: continue
                    c = ring2(r, (i + .5) * TAU / 45); loops.append(c + (rh + chamfer) * np.stack([np.cos(np.arange(m) * TAU / m), np.sin(np.arange(m) * TAU / m)], 1))
        more = []
        if L == 2 and front:                              # points strewn between the drillings, for the clouds in the ceramic
            rg = np.random.default_rng(7); q = ring2(np.sqrt(rg.uniform((ri + .004) ** 2, (R - .004) ** 2, 420)), rg.uniform(0, TAU, 420)); mid = np.array([l.mean(0) for l in loops]); more = q[np.linalg.norm(q[:, None] - mid[None], axis=2).min(1) > rh + .0022]
        p = sheet([circ(R - .0012, n)], loops + [circ(ri + .0008, S.pick(20, 40, 60))], x0, 'trim', CERAMIC, face=sg, name='disc', more=more); rg = np.random.default_rng(4)
        p.C = p.C * (1 + .20 * (rg.random(len(p.V)) - .5))[:, None]           # chopped fibre shows as a faint cloud
        if loops:
            K = np.array(loops); mid = K.mean(1, keepdims=True); K2 = mid + (K - mid) * rh / (rh + chamfer); rows = [out3(K, x0)] + ([out3(K2, x0 - sg * chamfer)] if chamfer else []) + [out3(K2, x0 - sg * t)]
            V, F, C = [], [], []; h = len(K)
            for q in rows: V.append(q.reshape(-1, 3))
            for k in range(len(rows) - 1):
                for i in range(h):
                    for j in range(m): u = (k * h + i) * m; v = u + h * m; f = (u + j, u + (j + 1) % m, v + (j + 1) % m, v + j); F.append(f if sg > 0 else f[::-1])
            C = np.concatenate([np.tile(lin(0x3b3c40 if k == 0 else 0x232428 if k < len(rows) - 1 else 0x0b0b0d), (h * m, 1)) for k in range(len(rows))]); Part(np.concatenate(V), F, 'trim', C, smooth=30, name='disc holes')
    ring(True, 10, .0008)
    if L: ring(False, 6, 0)
    # the edge: chamfers, the two rings and the dark slot with its vanes
    if L == 2:
        o = [(R - .0012, x - b), (R, x - b + .0012), (R, x - b + t), (R - .0010, x - b + t + .0006), (R - .016, x - b + t + .0006), (R - .016, x + b - t - .0006), (R - .0010, x + b - t - .0006), (R, x + b - t), (R, x + b - .0012), (R - .0012, x + b)]
        for k, (q, c) in enumerate(((o[:5], 0x4a4b50), (o[4:6], 0x060607), (o[5:], 0x4a4b50))): turned(q, n, 'metal' if k != 1 else 'trim', c, smooth=30, name='disc edge')
        h = b - t; v = box((x, R - .0085, 0), (h * 2 + .001, .0170, .0042), 'metal', 0x3d3e43, r=0, name='vanes'); v.F = [f for f in v.F if np.ptp(v.V[list(f)][:, 0]) > 1e-4 and v.V[list(f)][:, 1].mean() > R - .016]; around(v, 45)
        turned([(ri + .0008, x + b), (ri, x + b - .0008), (ri, x - b + .0008), (ri + .0008, x - b)], 60, 'metal', 0x303135, name='disc edge')
    else: turned([(R - .001, x - b), (R, x - b + .001), (R, x + b - .001), (R - .001, x + b)], n, 'metal', 0x3b3c41, name='disc edge')
    if not L: turned([(ri + .001, x + b), (.080, x + b - .006), (.076, d.hub - .001), (.05, d.hub - .001)], 14, 'metal', DARKALU, name='bell'); return
    if L == 1:                                            # drillings as dark dots
        p = Part(out3(ring2(.0032, -np.arange(5) * TAU / 5), x + b + .0003), [(0, 1, 2, 3, 4)], 'trim', 0x0a0a0c, name='disc holes')
        if np.cross(p.V[1] - p.V[0], p.V[2] - p.V[0])[0] < 0: p.F = [p.F[0][::-1]]
        q = Part.all[-1]; V, F = [], []
        for i in range(45):
            r = ((.1375, .1665), (.1470, .1760), (.1570, .1855 if d.front else .1375))[i % 3]
            for z in r: k = len(V) * 5; V.append((p.V + [0, z, 0]) @ spin((i + .5) * TAU / 45)[:3, :3].T); F.append(tuple(k + v for v in p.F[0]))
        q.V, q.F = np.concatenate(V), F; q.C = np.tile(lin(0x0a0a0c), (len(q.V), 1))
    # bell with ten ears, each held by a floating pin
    xf = x + .0045; ears = 10; m = S.pick(0, 40, 140); ph = np.arange(m) * TAU / m; bump = np.clip(np.cos(ph * ears) * 1.25, -1, 1); lobe = ring2(.1130 + .0092 * bump, ph)
    lobe = lobe if area2(lobe) < 0 else lobe[::-1]
    pits = [ring2(.0950, TAU * (i + .5) / 10) + .0044 * ring2(1, -np.arange(10) * TAU / 10) for i in range(10)] if L == 2 else []
    sheet([lobe], pits + [circ(.0835, 30)], xf, 'metal', DARKALU, name='bell'); walls(lobe, xf, [(0, 0, 0), (.0006, .0006, .0006), (.0090, .0006, .0006)] if L == 2 else [(0, 0, 0), (.009, 0, 0)], 'metal', DARKALU, name='bell')
    if L == 2: sheet([lobe], [circ(.0740, 30)], xf - .009, 'metal', DARKALU, face=-1, name='bell')
    turned([(.0835, xf), (.0805, xf + .0030), (.0785, d.hub - .0060), (.0765, d.hub - .0032), (.0745, d.hub - .0030), (.0400, d.hub - .0030)], S.pick(14, 28, 60), 'metal', DARKALU, smooth=40, name='bell')
    if L == 2:
        p = turned([(.0044, xf), (.0040, xf - .004), (0, xf - .004)], 10, 'trim', INKY, name='bell'); p.move(Matrix.Translation((0, .0950, 0))); around(p, 10, TAU / 20)
        p = turned([(.0066, xf - .012), (.0066, xf + .0052), (.0060, xf + .0060), (.0040, xf + .0060), (.0036, xf + .0040), (0, xf + .0036)], 14, 'metal', 0xb3a37c, smooth=35, name='pins'); p.move(Matrix.Translation((0, .1190, 0))); around(p, 10)
        p = turned([(.0086, xf - .001), (.0086, xf + .0012), (.0066, xf + .0014)], 14, 'metal', 0x8f949c, smooth=35, name='pins'); p.move(Matrix.Translation((0, .1190, 0))); around(p, 10)


# ------------------------------------------------------------------------------------------------ caliper

FACE_X = [(0, .1335), (.0100, .1310), (.0190, .1325), (.0255, .1375), (.0290, .1460), (.0298, .1600), (.0296, .1760), (.0288, .1910), (.0262, .2030), (.0205, .2125), (.0110, .2185), (0, .2205), (-.0110, .2210)]
_fine = spline([(a, b) for a, b in FACE_X], 2)


def caliper_front(d):
    """The outer face of the caliper: how far it stands out at (along, radius)."""
    base = pchip([q[1] for q in FACE_X[3:11]], [q[0] for q in FACE_X[3:11]]); holes = (-.062, 0, .062) if d.front else (-.037, .037)
    def f(t, r):
        k = sum(np.exp(-((((t - c) / .0265) ** 2 + ((r - .1575) / .024) ** 2) ** 2)) for c in holes); 
        cut = 0
        for c, w in (((-.023, .0125), (.023, .0125), (-.080, .017), (.080, .017)) if d.front else ((0, .013), (-.056, .013), (.056, .013))): cut = np.maximum(cut, ease((w - np.abs(t - c)) / .0045 + .5) * ease((r - .2045) / .0045 + .5) * ease((.2190 - r) / .004 + .5))
        return .0040 * k - .0014 - (.0050 * cut if S.LEVEL == 2 else 0)
    return base, f, holes


def caliper(d):
    L = S.LEVEL; T, drop = d.T, 0.0 if d.front else .0095; base, lob, holes = caliper_front(d); nt = S.pick(6, 14, 66); red = S.RED
    u = np.linspace(-1, 1, nt + 1); ts_ = T * np.sign(u) * (1 - (1 - np.abs(u)) ** (1.45 if L else 1.0))
    few = [FACE_X[i] for i in S.pick((0, 3, 7, 10, 12), (0, 2, 4, 7, 9, 10, 12), range(13))]
    def half(sg, x0, rich):
        path = [*(_fine.tolist() if rich and L == 2 else few), (-.0110, .1985), (0, .1960)]; ts = ts_ if rich or L < 2 else ts_[::3]
        rows = []
        for t in ts:
            e = max(.05, 1 - abs(t / T) ** 7) ** (1 / 4.0); a = 1 - .10 * abs(t / T) ** 3; row = []
            for x, r in path:
                k = lob(t, r) if rich and x > .017 else 0; row.append((t * (1 - .06 * ((r - .176) / .045)), .176 + (r - .176) * e * a - drop, x0 + sg * ((x + k - .004) * (.35 + .65 * e) + .004)))
            rows.append(row)
        p = grid(np.array(rows), 'trim', red, wrap=True, smooth=55, name='caliper'); m = len(path)
        q = Part(np.array([*rows[0], *rows[-1]]), [tuple(range(m)), tuple(range(m, 2 * m))[::-1]], 'trim', red, name='caliper')
        fix(p, (0, .176, x0 + sg * .010)); fix(q, (0, .176, x0 + sg * .010)); bend(p, d); bend(q, d)
    half(1, d.xa, True); half(-1, d.xd - d.b - .015, False)
    mid, wide = (d.xa + d.xd - d.b - .015) / 2, d.xa - (d.xd - d.b - .015) + .024
    def bridge(t0, t1): bend(box(((t0 + t1) / 2, .2090 - drop, mid), (t1 - t0, .0205, wide), 'trim', red, r=.0065, seg=1 if L < 2 else 3, name='caliper'), d)
    for s in (-1, 1): bridge(*sorted((s * (T - .017), s * (T - .043))))
    if L: bridge(-.0095, .0095)
    # pads: steel plate and lining, seen in the windows of the bridge and at the lower edge
    if L:
        w = T - .040
        for s in (-1, 1):
            x0 = d.xd + s * (d.b + .0004); lo, hi = .1360 - drop, .1905 - drop; O = [(-w, lo + .006), (-w * .55, lo), (w * .55, lo), (w, lo + .006), (w * 1.02, hi - .004), (w * .5, hi), (-w * .5, hi), (-w * 1.02, hi - .004)]
            if L == 1: P = O
            else: P = dense(rounded(O, .004, 2), .02, closed=True)
            M = lambda z: Matrix.Translation((0, 0, z)); bend(plate(P, .0085, 'trim', 0x35312e, M(min(x0, x0 + s * .0085)), name='pads'), d)
            tab = [(-w * .55, hi), (-w * .55, hi + .010), (-w * .30, hi + .011), (-w * .26, hi)]; Q = P if L == 1 else dense(rounded([*O[:5], (w * .62, hi), (w * .58, hi + .011), (w * .26, hi + .011), (w * .22, hi + .002), *[(-q[0], q[1]) for q in ((w * .22, hi + .002), (w * .26, hi + .011), (w * .58, hi + .011), (w * .62, hi))], O[7]], .002, 2), .02, closed=True)
            bend(plate(Q, .0050, 'metal', 0x4a4d54, M(min(x0 + s * .0085, x0 + s * .0135)), name='pads'), d)
    if L < 2: return
    base_x = lambda t, r: d.xa + float(base(r + drop)) + float(lob(t, r + drop))
    # pins across the windows, the spring that holds the pads, heads and split pins
    for t in ([-.046, .046] if d.front else [-.030, .030]):
        p = peg([(.0034, 0), (.0034, wide - .004)], 8, 'metal', ZINC, (t, .2085 - drop, mid - wide / 2 + .002), (0, 0, 1), name='pad pins'); bend(p, d)
        x1 = base_x(t, .2055 - drop) - .0006
        for q, col, k in (([(.0075, -.004), (.0075, .0016), (.0068, .0026), (.0052, .0028)], ZINC, 14), ([(.0052, .0028), (.0050, .0008), (0, .0008)], 0x23252a, 6)): bend(peg(q, k, 'metal', col, (t, .2055 - drop, x1), (0, .42, 1), smooth=30, name='pad pins'), d)
    s = .044 if d.front else .028; xs = np.linspace(-s, s, 13)
    for z in (-.0125, .0125):
        pts = [(q, .2075 - drop + .0050 * math.cos(q / s * PI) - .0012, mid + z) for q in xs]; bend(sweep(pts, [(-.0040, -.0004), (.0040, -.0004), (.0040, .0004), (-.0040, .0004)], 'metal', 0xb4b9c1, up=(0, 1, 0), smooth=40, name='pad spring'), d)
    bend(box((0, .2212 - drop, mid), (.013, .0012, .036), 'metal', 0xb4b9c1, r=.0004, seg=1, name='pad spring'), d)
    # piston caps in the outer face: a turned ring round each
    for i, t in enumerate(holes):
        x = base_x(t, .1575 - drop); rr = (.0135, .0150, .0165)[i] if d.front else .0155
        bend(peg([(rr, -.0030), (rr, .0002), (rr - .0008, .0009), (rr - .0020, .0009), (rr - .0026, .0001), (rr - .0060, .0001), (rr - .0064, .0006), (0, .0006)], 24, 'trim', 0xbd141e, (t, .1575 - drop, x), (0, 0, 1), smooth=30, name='piston caps'), d)
    # bleed nipples with rubber caps at the upper end, one in each half
    for x0 in (d.xa + .012, d.xd - d.b - .027):
        o = np.array((d.up * (T - .016), .2140 - drop, x0)); a = Vector((d.up * .62, 1, .0))
        for q, k, c, sl in (([(.0062, -.004), (.0062, .0010), (.0050, .0016)], 12, red, 'trim'), ([(.0044, .0010), (.0044, .0050), (.0036, .0056)], 6, ZINC, 'metal'), ([(.0030, .005), (.0036, .0056), (.0038, .0062), (.0038, .0100), (.0026, .0116), (0, .0118)], 10, 0x0d0e10, 'trim')): bend(peg(q, k, sl, c, o, a, smooth=30, name='nipples'), d)
    # the pipe that joins the two halves, round the lower end
    e = -d.up; y = .188 - drop; zi, zo = d.xd - d.b - .027, d.xa + .013; pts = [(e * (T - .010), y, zo), (e * (T + .004), y + .001, zo), (e * (T + .0105), y + .004, zo - .004), (e * (T + .0125), y + .008, zo - .014), (e * (T + .0125), y + .010, mid), (e * (T + .0125), y + .008, zi + .014), (e * (T + .0105), y + .004, zi + .004), (e * (T + .004), y + .001, zi), (e * (T - .010), y, zi)]
    bend(tube(spline(pts, 4), .0024, 'metal', 0xa7acb5, n=7, name='brake pipe'), d)
    for z in (zi, zo): bend(peg([(.0056, -.004), (.0056, .0055), (.0044, .0066), (.0026, .0066)], 6, 'metal', ZINC, (e * (T - .006), y, z), (e, .07, 0), smooth=20, name='brake pipe'), d)
    # two cooling ribs beside the lettering, and the bolts that hold the caliper to the upright
    for r in (.2008, .1782):
        ts2 = np.linspace(-T * .68, T * .68, 25); pts = [(t, r - drop, base_x(t, r - drop) + .0001) for t in ts2]
        bend(sweep(pts, [(-.0009, -.0008), (.0009, -.0008), (.0004, .0007), (-.0004, .0007)], 'trim', red, up=(0, 0, 1), smooth=30, name='caliper'), d)
    for t in (-T * .48, T * .48):
        x = d.xd - d.b - .0620; bend(peg([(.0125, 0), (.0125, .0020), (.0100, .0028)], 14, 'metal', ZINC, (t, .146, x), (0, 0, -1), name='caliper bolts'), d); bend(peg([(.0088, .002), (.0088, .0095), (.0075, .0110), (0, .0110)], 6, 'metal', ZINC, (t, .146, x), (0, 0, -1), smooth=20, name='caliper bolts'), d)


def fix(p, c):
    """Turn a closed, roughly round shell so that it looks out from its middle."""
    a = 0.0; c = np.asarray(c, float)
    for f in p.F:
        q = p.V[list(f)]; n = sum(np.cross(q[i] - q[0], q[i + 1] - q[0]) for i in range(1, len(f) - 1)); a += float(n @ (q.mean(0) - c))
    if a < 0: p.F = [f[::-1] for f in p.F]
    return p


# ------------------------------------------------------------------------------------------------ what stands behind the disc

def carrier(d):
    """Dust shield, upright, hub and drive shaft, ends of the wishbones, steering rod, damper and spring, hose and cable."""
    L = S.LEVEL; x = d.xd - d.b; c = d.c; sg = 1 if d.front else -1
    # shield: a pressed sheet on the side away from the caliper
    a0, a1 = c + (.86 if d.front else .74), c + TAU - (.86 if d.front else .74); n = S.pick(6, 14, 48); ph = np.linspace(a0, a1, n + 1); R = d.disc + .0065
    prof = [(.070, x - .020), (.100, x - .013), (.150, x - .012), (R - .010, x - .0120), (R - .003, x - .0100), (R, x - .0040), (R + .0012, x - .0040), (R - .002, x - .0112), (R - .010, x - .0132), (.150, x - .0132), (.100, x - .0142), (.070, x - .0212)]
    if L < 2: prof = [prof[i] for i in (0, 3, 5)]
    end = .055 * (1 - ease(np.minimum(ph - a0, a1 - ph) / .30)) ** 2                 # its ends are cut round
    P = np.array([out3(ring2(np.minimum(r, np.maximum(R - end, .071) + (r - R) * .02), ph), h) for r, h in prof]); p = grid(P, 'trim', 0x22242a, smooth=40, name='shield'); v = p.V[list(p.F[0])]
    if np.cross(v[1] - v[0], v[2] - v[0])[0] < 0: p.F = [f[::-1] for f in p.F]
    if L == 0: return
    if L == 2:                                            # beads pressed into it
        for q in np.linspace(a0 + .3, a1 - .3, 7): sweep([out3(ring2(r, q), x - .0126) for r in np.linspace(.112, .176, 5)], [(-.004, -.0016), (0, -.0036), (.004, -.0016), (0, .0004)], 'trim', 0x22242a, up=(1, 0, 0), smooth=60, name='shield')
    # upright: a forged ring round the bearing with an arm up and one down
    X = x - .052; m = S.pick(8, 12, 28)
    turned([(.046, x - .070), (.056, x - .066), (.060, x - .050), (.060, x - .032), (.052, x - .024), (.040, x - .022)], m, 'metal', 0x6f747d, smooth=40, name='upright')
    turned([(.036, x - .078), (.044, x - .076), (.047, x - .068)], m, 'metal', 0x4a4d54, name='upright')
    top, low = Vector((X - .014, .142, -.010 * sg)), Vector((X + .006, -.142, .004 * sg)); bar = lambda pts, w, h, col=0x6f747d, up=(1, 0, 0), sl='metal', nm='upright': sweep(spline(pts, 2 if L == 1 else 5), rounded([(-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)], .16, 1 if L == 1 else 3), sl, col, up=up, scale=lambda u: (w(u), h(u)), smooth=45, name=nm)
    lerp = lambda a, b: (lambda u: a + (b - a) * u)
    bar([(X, .040, 0), (X - .004, .090, -.004 * sg), top], lerp(.066, .030), lerp(.030, .024)); bar([(X, -.040, 0), (X + .004, -.090, 0), low], lerp(.070, .034), lerp(.032, .026))
    k = Vector((X, .150 * math.cos(c), -.150 * math.sin(c))); bar([(X, .034 * math.cos(c), -.034 * math.sin(c)), k], lerp(.110, .150), lerp(.028, .020))  # caliper bracket
    # ball joints with their boots
    def joint(p, way):
        w = Vector(way).normalized()
        peg([(.0150, -.012), (.0165, -.008), (.0165, .006), (.0135, .009)], S.pick(6, 8, 18), 'metal', 0x4a4d54, p, w, name='joints')
        if L == 2: peg([(.0135, .008), (.0150, .011), (.0128, .0135), (.0140, .0160), (.0112, .0185), (.0120, .0205), (.0075, .0230)], 16, 'trim', 0x0d0e10, p, w, name='joints'); peg([(.0085, -.020), (.0085, -.013), (.0100, -.012)], 6, 'metal', ZINC, p, w, smooth=20, name='joints')
    joint(top + Vector((0, .014, 0)), (0, -1, 0)); joint(low + Vector((0, -.014, 0)), (0, 1, 0))
    # wishbones run inwards; only their outer ends belong to the wheel, the rest is behind the liner
    inn = -.300; arm = lambda a, b, w, h, col=0x7b8089: bar([a, a * .62 + b * .38 + Vector((0, .006, 0)), b], w, h, col, up=(0, 1, 0), nm='wishbones')
    t0, l0 = top + Vector((0, .016, 0)), low + Vector((0, -.016, 0))
    for s in (-1, 1):
        arm(t0, Vector((inn, t0.y + .006, s * .084 + t0.z)), lerp(.024, .020), lerp(.018, .014)); arm(l0, Vector((inn, l0.y + .012, s * .118 + l0.z)), lerp(.030, .024), lerp(.022, .017))
    # steering rod (front) or toe link (rear)
    z = .092 * -sg; a, b = Vector((X - .004, -.052, z)), Vector((inn, -.044, z * 1.02)); bar([(X, -.030, z * .3), (X - .002, -.045, z * .75), a], lerp(.040, .020), lerp(.022, .018)); joint(a, (0, 1, 0))
    tube([a, b], .0075, 'metal', ZINC, n=S.pick(5, 6, 12), name='steering rod'); v = (b - a).normalized()
    if L == 2:
        peg([(.0105, 0), (.0105, .009), (.0095, .010)], 6, 'metal', 0x6f747d, a + v * .034, v, smooth=20, name='steering rod')
        q = [(.0085, 0)] + [(.0125 + .0030 * (i % 2) + i * .0004, .004 + i * .0036) for i in range(9)] + [(.0120, .040)]; peg(q, 16, 'trim', 0x0e0f11, a + v * (abs(b.x - a.x) - .046), v, smooth=50, name='steering rod')
    # drive shaft with its boot, and the toothed ring the wheel sensor reads
    q = [(.0370, x - .076), (.0400, x - .079), (.0400, x - .094)] + ([(.0400 - .0024 * i + (.0040 if i % 2 else 0), x - .094 - .0052 * i) for i in range(1, 9)] if L == 2 else []) + [(.0165, x - .140), (.0135, x - .142), (.0135, inn)]; turned(q[::-1], S.pick(6, 10, 26), 'trim', 0x121316, smooth=50, name='drive shaft')
    if L == 2:
        p = box((x - .0800, .0425, 0), (.0070, .0050, .0032), 'metal', 0x8d929b, r=0, name='speed ring'); around(p, 48); turned([(.0402, x - .0840), (.0410, x - .0838), (.0410, x - .0762), (.0402, x - .0760)], 48, 'metal', 0x5b5f67, name='speed ring')
        box((x - .080, .058, .010), (.012, .018, .012), 'trim', 0x0e0f11, r=.002, M=Matrix.Rotation(.5, 4, 'X'), name='speed ring'); tube(spline([(x - .082, .060, .040), (x - .110, .090, .050), (x - .150, .110, .052), (inn, .120, .060)], 5), .0028, 'trim', 0x0b0b0d, n=6, name='cables')
        turned([(.0225, x + .004), (.0225, x + .020), (.0205, x + .022), (.0130, x + .022), (.0125, x + .018), (0, x + .018)], 6, 'metal', ZINC, smooth=20, name='hub nut')
    # damper leaning in, its spring round it
    a, b = Vector((-.158 if d.front else -.176, -.128, .026 * sg)), Vector((-.200 if d.front else -.212, .232, .010 * sg)); v = (b - a).normalized(); l = (b - a).length; e = .0245
    peg([(.0125, 0), (.0190, .012), (.0190, l * .50), (.0215, l * .505), (.0215, l * .53), (.0110, l * .535)], S.pick(6, 8, 20), 'metal', 0x2b2d33, a, v, name='damper'); peg([(.0065, l * .5), (.0065, l)], S.pick(5, 6, 10), 'metal', 0xc8ccd3, a, v, name='damper')
    for h in (.30, .985): peg([(.0190, l * h - .004), (.0330, l * h - .003), (.0340, l * h), (.0330, l * h + .003), (.0190, l * h + .004)], S.pick(6, 10, 24), 'metal', 0x55585f, a, v, name='damper')
    s1 = v.cross(Vector((0, 0, 1))).normalized(); s2 = v.cross(s1); turns, k = 6.5, S.pick(4, 6, 16); m = int(turns * k)
    tube([a + v * (l * .315 + l * .655 * i / m) + (s1 * math.cos(TAU * i / k) + s2 * math.sin(TAU * i / k)) * .0275 for i in range(m + 1)], .0046, 'trim', S.RED, n=S.pick(3, 4, 7), name='spring')
    # brake hose from the caliper's inner half to a bracket
    if L == 2:
        o = Vector((x - .046, .196 * math.cos(c + d.up * .30), -.196 * math.sin(c + d.up * .30))); q = Vector((inn, .150, -.060 * sg)); tube(spline([o + Vector((.016, 0, 0)), o, o + Vector((-.030, -.012, .004)), (o + q) / 2 + Vector((0, .018, 0)), q], 6), .0052, 'trim', 0x0c0c0e, n=8, name='brake hose')
        peg([(.0085, -.006), (.0085, .006), (.0060, .007)], 12, 'metal', ZINC, o + Vector((.012, 0, 0)), (1, 0, 0), name='brake hose'); u = q - (o + q) / 2 - Vector((0, .018, 0)); peg([(.0060, -.012), (.0072, -.010), (.0072, .010), (.0060, .012)], 10, 'metal', ZINC, (o + q) / 2 + Vector((0, .018, 0)), u, name='brake hose')


# ------------------------------------------------------------------------------------------------ what the builder calls

def turn(front):
    """All that spins: tyre, rim, disc."""
    d = dims(front)
    with gather() as g: tyre(d); rim(d); disc(d)
    return g


def still(front):
    """What stays: caliper, shield, upright and the ends of the suspension (in front it steers with the wheel)."""
    d = dims(front)
    with gather() as g: caliper(d); carrier(d)
    return g


def letters(front, far, which=None):
    """Lettering. which: 'turn' for what spins (tyre, rim), 'still' for the caliper, None for both. Every part also says so itself
    (part.spins)."""
    d = dims(front); L = S.LEVEL; f = d.f; side = flank(f); allp = Group()
    if which != 'still':
        with gather() as g:
            if L: tyre_words(d, side, far); rim_words(d, far)
        for p in g: p.spins = True
        allp.extend(g)
    if which != 'turn':
        with gather() as g:
            base, lob, _ = caliper_front(d); drop = 0.0 if front else .0095; r0 = .1895 - drop
            def put(t0):
                def q(a, b):
                    t, r = t0 + a, r0 + b; ph = d.c + t / .180; x = d.xa + base(r + drop) + lob(t, r + drop); n = len(t); return np.stack([x, r * np.cos(ph), -r * np.sin(ph)], 1), np.tile([1.0, 0, 0], (n, 1))
                return q
            k = -1 if far else 1; side_ = 0xc9ccd1 if L == 2 else None
            word('VORSA', .0128, put(-k * (.024 if front else .019)), far, .0009, 'trim', 0xf6f7f8, side_, bold=.026, space=1.08, res=S.pick(1, 1, 3), width=.070 if front else .054)
            if L: word('ceramic', .0082, put(k * (.043 if front else .034)), far, .0008, 'trim', 0xf6f7f8, side_, bold=.012, space=1.05, res=S.pick(1, 1, 2), width=.046 if front else .036)
        for p in g: p.spins = False
        allp.extend(g)
    return allp


def tyre_words(d, side, far):
    """The tyre's maker, size and small print, raised on the outer side."""
    L = S.LEVEL; wall = 0x2a2b30 if L == 2 else None; big, mid_, small = 0x73767d, 0x5d6067, 0x494b52
    size = '245/30 ZR20' if d.front else '305/30 ZR20'; load = '(90Y) XL' if d.front else '(103Y) XL'
    say = lambda s, cap, r, ph, col, h=.0008, **kw: word(s, cap, on_side(side, r, ph), far, h, 'trim', col, wall if cap > .007 else None, **kw)
    for i in (0, 1): say('TORVANE', .0180, .2978, i * PI, big, .0010, bold=.026, space=1.22, shear=.22, res=S.pick(1, 1, 2))
    if L == 1: say(size, .0110, .2978, PI / 2, mid_, bold=.02); return
    for i in (0, 1):
        q = i * PI; say('GRIPLINE R', .0125, .2990, q + 1.02, mid_, bold=.030, space=1.12, shear=.22, res=2); say(size, .0110, .3010, q + 1.80, mid_, bold=.024, space=1.08, res=2)
        say(load, .0060, .2895, q + 1.80, mid_, bold=.015, space=1.1); say('OUTSIDE', .0042, .2880, q + 1.02, small, bold=.01, space=1.2)
        say('TREADWEAR 220  TRACTION AA  TEMPERATURE A', .0032, .2842, q + .02, small, space=1.12); say('TUBELESS  STEEL BELTED RADIAL', .0034, .3118, q + 1.02, small, space=1.12)
        say('MAX LOAD %s  MAX PRESS 340 KPA (50 PSI) COLD' % ('600 KG (1323 LBS)' if d.front else '875 KG (1929 LBS)'), .0030, .3118, q + 1.80 + .02, small, space=1.08)
        say('TWI', .0040, .3215, q + .57, small, bold=.01)
        # an arrow-like bar either side of the name
        for s in (-1, 1): grid(np.array([out3(ring2(np.array([r, r]), q + s * np.array([.262, .262 + w])), side(np.array(r)) + .0008) for r, w in ((.2900, .058), (.2925, .062))]), 'trim', small, flip=s > 0, name='letters'); grid(np.array([out3(ring2(np.array([r, r]), q + s * np.array([.262, .262 + w])), side(np.array(r)) + .0008) for r, w in ((.2945, .046), (.2970, .050))]), 'trim', small, flip=s > 0, name='letters')


def rim_words(d, far):
    """R8 let into the plain spokes, the maker's line inside the lip, the size of the rim on the web."""
    L = S.LEVEL; k = -1 if far else 1
    for i in range(5):
        r = .2215; ph = i * PAIR + (_slot(r) + _thin(r) / 2) / r + swirl(r); word('R8', .0066, on_side(d.dish, r, ph), far, .00018, 'gloss', 0x14161a, bold=.05, space=1.05, res=S.pick(1, 1, 3))
    if L < 2: return
    def inside_lip(ph):
        def q(a, b): p = ph - a / .2491; x = d.e - .0285 - b; n = len(p); r = .24895; return np.stack([x, r * np.cos(p), -r * np.sin(p)], 1), np.stack([np.zeros(n), -np.cos(p), np.sin(p)], 1)
        return q
    word('VORSA SPORT', .0062, inside_lip(PAIR * 3.5 + swirl(.235)), far, .00025, 'metal', 0xd5d9df, bold=.02, space=1.15, res=2)
    j = '20 x 8.5J  ET42' if d.front else '20 x 11J  ET50'; word(j, .0036, inside_lip(PAIR * 1.5 + swirl(.235)), far, .00025, 'metal', 0x9a9fa8, space=1.1)
