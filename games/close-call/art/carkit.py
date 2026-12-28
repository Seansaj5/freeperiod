"""Tools for modelling a car in Blender from a script (used by solstice.py).

Meshes are kept in the game's own frame: metres, +x left, +y up, +z forward. Every object is stood upright in
Blender by one rotation, so the .blend opens the right way up while the numbers stay the same as in the game.
"""
import bpy, bmesh, math, sys
import numpy as np
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree

PI, TAU = math.pi, math.tau
UPRIGHT = Matrix.Rotation(PI / 2, 4, 'X')
SLOTS = {  # name: metallic, roughness, clear coat (for previews; the game has its own materials)
    'paint': (0.35, 0.28, 1.0), 'gloss': (0.3, 0.12, 0.6), 'trim': (0.0, 0.55, 0.0), 'metal': (1.0, 0.24, 0.0),
    'carbon': (0.3, 0.25, 0.8), 'glass': (0.2, 0.05, 1.0), 'lens': (0.1, 0.04, 1.0), 'soft': (0.0, 0.8, 0.0), 'leather': (0.0, 0.62, 0.0),
    'head': (0, 1, 0), 'tail': (0, 1, 0), 'glow': (0, 1, 0)}


def lin(hexa):
    """A web colour as linear light."""
    c = np.array([(hexa >> 16) & 255, (hexa >> 8) & 255, hexa & 255]) / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def ease(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3 - 2 * t)


def pchip(xs, ys):
    """A smooth curve through points that never overshoots between them."""
    xs, ys = np.asarray(xs, float), np.asarray(ys, float)
    if xs[0] > xs[-1]:
        xs, ys = xs[::-1], ys[::-1]
    h, d = np.diff(xs), np.diff(ys) / np.diff(xs)
    m = np.zeros(len(xs))
    for i in range(1, len(xs) - 1):
        if d[i - 1] * d[i] > 0:
            a, b = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
            m[i] = (a + b) / (a / d[i - 1] + b / d[i])
    m[0], m[-1] = d[0], d[-1]

    def f(x):
        x = np.asarray(x, float)
        i = np.clip(np.searchsorted(xs, x) - 1, 0, len(xs) - 2)
        t = np.clip((x - xs[i]) / h[i], 0, 1)
        t2, t3 = t * t, t * t * t
        return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1]
    return f


def spline(pts, n=8, closed=False):
    """A rounded path through points (Catmull-Rom), n steps a span."""
    P = np.asarray(pts, float)
    k = len(P)
    out = []
    for i in range(k if closed else k - 1):
        g = (lambda j: P[j % k]) if closed else (lambda j: P[min(max(j, 0), k - 1)])
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        for s in range(n):
            t = s / n
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed:
        out.append(P[-1])
    return np.array(out)


def dense(pts, step=0.02, closed=False):
    """Straight-sided path with extra points so that no gap is longer than step."""
    P = [np.asarray(p, float) for p in pts]
    out = []
    for i in range(len(P) if closed else len(P) - 1):
        a, b = P[i], P[(i + 1) % len(P)]
        n = max(1, int(math.ceil(np.linalg.norm(b - a) / step)))
        out += [a + (b - a) * s / n for s in range(n)]
    if not closed:
        out.append(P[-1])
    return np.array(out)


def rounded(pts, r, n=5):
    """A closed 2D outline with its corners rounded. r: one radius or one per corner."""
    P = [np.asarray(p, float) for p in pts]
    k = len(P)
    out = []
    for i in range(k):
        a, b, c = P[i - 1], P[i], P[(i + 1) % k]
        q = r[i] if hasattr(r, '__len__') else r
        u, v = a - b, c - b
        lu, lv = np.linalg.norm(u), np.linalg.norm(v)
        q = min(q, lu * 0.48, lv * 0.48)
        if q <= 1e-5:
            out.append(b)
            continue
        p0, p1 = b + u / lu * q, b + v / lv * q
        for s in range(n + 1):
            t = s / n
            out.append((1 - t) ** 2 * p0 + 2 * t * (1 - t) * b + t * t * p1)
    return np.array(out)


# ------------------------------------------------------------------------------------------------ parts

class Part:
    """One piece of the car: a mesh, the material it belongs to, its colour, and which group it is exported with."""
    all = []

    def __init__(s, V, F, slot, col, group='body', smooth=40, name=None, N=None, uv=1.0, ao=1.0):
        s.V = np.asarray(V, float).reshape(-1, 3)
        s.F = [tuple(int(i) for i in f) for f in F]
        s.slot, s.group, s.smooth, s.name, s.N, s.uv, s.ao = slot, group, smooth, name or slot, N, uv, ao
        s.C = np.tile(lin(col), (len(s.V), 1)) if isinstance(col, int) else np.asarray(col, float)
        if s.name == slot:
            f = sys._getframe(1)
            while f and f.f_code.co_filename.endswith('carkit.py'): f = f.f_back
            s.name = f.f_code.co_name if f else slot
        Part.all.append(s)

    def move(s, M):
        M = np.array(M)
        s.V = s.V @ M[:3, :3].T + M[:3, 3]
        if np.linalg.det(M[:3, :3]) < 0:
            s.F = [f[::-1] for f in s.F]
        if s.N is not None:
            s.N = s.N @ np.linalg.inv(M[:3, :3])
            s.N /= np.maximum(1e-9, np.linalg.norm(s.N, axis=1))[:, None]
        return s

    def copy(s, M=None, **kw):
        c = Part(s.V.copy(), s.F, s.slot, s.C.copy(), s.group, s.smooth, s.name, None if s.N is None else s.N.copy(), s.uv, s.ao)
        for k, v in kw.items():
            setattr(c, k, v)
        return c.move(M) if M is not None else c

    def mirror(s, **kw):
        """The same piece on the other side of the car."""
        return s.copy(np.diag([-1.0, 1, 1, 1]), **kw)

    def paint(s, fn):
        """Colour by position: fn(V) gives a mask 0..1 per vertex and a colour."""
        k, col = fn(s.V)
        s.C = s.C * (1 - k[:, None]) + lin(col) * k[:, None]
        return s


class Group(list):
    """Several parts handled as one."""
    def move(s, M):
        for p in s: p.move(M)
        return s

    def mirror(s, **kw): return Group(p.mirror(**kw) for p in s)
    def copy(s, M=None, **kw): return Group(p.copy(M, **kw) for p in s)

    def set(s, **kw):
        for p in s:
            for k, v in kw.items(): setattr(p, k, v)
        return s


class gather:
    """with gather() as g: ... -> g holds every part made inside, so an assembly can be placed or mirrored."""
    def __enter__(s):
        s.n = len(Part.all)
        s.g = Group()
        return s.g

    def __exit__(s, *a):
        s.g.extend(Part.all[s.n:])


def place(p=(0, 0, 0), rx=0, ry=0, rz=0, s=1):
    return Matrix.Translation(p) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(s, 4)


def frame(o, x, y):
    """A matrix from an origin and two directions (z = x cross y)."""
    x = Vector(x).normalized(); y = Vector(y); y = (y - x * y.dot(x)).normalized(); z = x.cross(y)
    M = Matrix.Identity(4)
    for i in range(3):
        M[i][0], M[i][1], M[i][2], M[i][3] = x[i], y[i], z[i], o[i]
    return M


def from_bm(bm, slot, col, **kw):
    bm.verts.ensure_lookup_table(); bm.verts.index_update()
    V = [v.co[:] for v in bm.verts]
    F = [[v.index for v in f.verts] for f in bm.faces]
    bm.free()
    return Part(V, F, slot, col, **kw)


def box(c, size, slot, col, r=0.004, seg=2, M=None, taper=None, **kw):
    """A box with rounded edges. taper: (sx, sz) scale of the top face."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        k = taper if taper and v.co.y > 0 else (1, 1)
        v.co = Vector((v.co.x * size[0] * k[0], v.co.y * size[1], v.co.z * size[2] * k[1]))
    if r > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(r, min(size) * 0.49), segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True)
    p = from_bm(bm, slot, col, **{'smooth': 50, **kw})
    p.move(Matrix.Translation(c))
    return p.move(M) if M is not None else p


def plate(outline, t, slot, col, M=None, r=0.0, seg=2, holes=(), smooth=35, **kw):
    """A flat outline (x, y) given thickness t towards +z, holes cut out, its front edge rounded by r."""
    cu = bpy.data.curves.new('o', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    for loop in [outline, *holes]:
        sp = cu.splines.new('POLY'); sp.points.add(len(loop) - 1); sp.use_cyclic_u = True
        for i, p in enumerate(loop): sp.points[i].co = (p[0], p[1], 0, 1)
    cu.extrude = max(1e-5, t / 2 - r); cu.bevel_depth = r; cu.bevel_resolution = seg - 1; cu.offset = -r
    return curve_part(cu, slot, col, Matrix.Translation((0, 0, t / 2)) if M is None else M @ Matrix.Translation((0, 0, t / 2)), smooth=smooth, **kw)


def curve_part(cu, slot, col, M=None, **kw):
    ob = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.update()
    me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
    bpy.data.objects.remove(ob); (bpy.data.curves.remove(cu) if isinstance(cu, bpy.types.Curve) else None)
    p = from_bm(bm, slot, col, **kw)
    return p.move(M) if M is not None else p


def text(s, size, depth, slot, col, M=None, bevel=0.0, shear=0.0, space=1.0, res=3, align='CENTER', font=None, **kw):
    cu = bpy.data.curves.new('txt', 'FONT')
    cu.body, cu.size, cu.extrude, cu.bevel_depth, cu.shear, cu.space_character = s, size, depth / 2, bevel, shear, space
    cu.align_x, cu.align_y, cu.resolution_u = align, 'CENTER', res
    if font:
        cu.font = bpy.data.fonts.load(font, check_existing=True)
    return curve_part(cu, slot, col, M, **{'smooth': 30, 'name': 'letters', **kw})


def sweep(path, prof, slot, col, closed=False, up=None, caps=True, scale=None, twist=None, **kw):
    """Push a closed outline (across, up) along a path. up: a direction, or one per point."""
    P = np.asarray(path, float); n = len(P); Q = np.asarray(prof, float); m = len(Q)
    T = (np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed else np.gradient(P, axis=0)
    T /= np.maximum(1e-9, np.linalg.norm(T, axis=1))[:, None]
    if up is None:
        a = np.array([0, 1.0, 0]) if abs(T[0][1]) < 0.9 else np.array([1.0, 0, 0])
        U = np.zeros_like(P); u = a - T[0] * a.dot(T[0])
        for i in range(n):
            u = u - T[i] * u.dot(T[i]); u /= np.linalg.norm(u); U[i] = u
    else:
        U = np.broadcast_to(np.asarray(up, float), P.shape).copy()
        U -= T * (U * T).sum(1)[:, None]
        U /= np.maximum(1e-9, np.linalg.norm(U, axis=1))[:, None]
    R = np.cross(T, U)
    S = np.ones((n, 2)) if scale is None else np.array([scale(i / (n - 1)) if callable(scale) else scale for i in range(n)], float).reshape(n, -1) * np.ones((1, 2))
    V = []
    for i in range(n):
        q = Q * S[i]
        if twist is not None:
            c, s_ = math.cos(twist(i / (n - 1))), math.sin(twist(i / (n - 1))); q = q @ np.array([[c, s_], [-s_, c]])
        V.append(P[i] + R[i] * q[:, :1] + U[i] * q[:, 1:2])
    V = np.concatenate(V)
    F = [(i * m + j, i * m + (j + 1) % m, ((i + 1) % n) * m + (j + 1) % m, ((i + 1) % n) * m + j) for i in range(n if closed else n - 1) for j in range(m)]
    if caps and not closed:
        F += [tuple(range(m))[::-1], tuple((n - 1) * m + j for j in range(m))]
    p = Part(V, F, slot, col, **{'smooth': 45, **kw})
    return outward(p)


def outward(p):
    """Turn a closed piece's faces to look out."""
    vol = 0.0
    for f in p.F:
        a = p.V[f[0]]
        for i in range(1, len(f) - 1): vol += np.dot(a, np.cross(p.V[f[i]], p.V[f[i + 1]]))
    if vol < 0: p.F = [f[::-1] for f in p.F]
    return p


def circle(r, n=10, sq=(1, 1)): return [(math.cos(i * TAU / n) * r * sq[0], math.sin(i * TAU / n) * r * sq[1]) for i in range(n)]


def tube(path, r, slot, col, n=8, **kw):
    if callable(r): return sweep(path, circle(1, n), slot, col, scale=r, **kw)
    return sweep(path, circle(r, n), slot, col, **kw)


def lathe(prof, n, slot, col, M=None, axis='z', arc=TAU, a0=0.0, shape=None, **kw):
    """Turn a profile [(radius, along)] round an axis. shape(angle) scales the radius (for hexagons and the like)."""
    full = arc > TAU - 1e-6; m = n if full else n + 1
    V, F = [], []
    for r, h in prof:
        for i in range(m):
            a = a0 + arc * i / n; k = r * (shape(a) if shape else 1)
            c, s_ = math.cos(a) * k, math.sin(a) * k
            V.append((c, s_, h) if axis == 'z' else (h, s_, -c) if axis == 'x' else (c, h, -s_))
    for j in range(len(prof) - 1):
        for i in range(n if full else n):
            k = (i + 1) % m if full else i + 1
            q = [j * m + i, j * m + k, (j + 1) * m + k, (j + 1) * m + i]
            F.append(q)
    p = Part(V, F, slot, col, **{'smooth': 35, **kw})
    clean(p)
    return p.move(M) if M is not None else p


def clean(p, dist=2e-6):
    """Weld doubles and drop faces with no area."""
    bm = bmesh.new()
    lay = bm.verts.layers.float_vector.new('c')
    vs = [bm.verts.new(v) for v in p.V]
    for v, c in zip(vs, p.C): v[lay] = c
    for f in p.F:
        try: bm.faces.new([vs[i] for i in f])
        except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=dist)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges[:], dist=1e-6)
    bm.verts.index_update()
    p.V = np.array([v.co[:] for v in bm.verts]); p.C = np.array([v[lay][:] for v in bm.verts]); p.F = [tuple(v.index for v in f.verts) for f in bm.faces]
    bm.free()
    return p


def grid(P, slot, col, flip=False, wrap=False, **kw):
    """A skin over a 2D array of points."""
    P = np.asarray(P, float); a, b = P.shape[:2]
    F = [(i * b + j, i * b + (j + 1) % b, (i + 1) * b + (j + 1) % b, (i + 1) * b + j) for i in range(a - 1) for j in range(b if wrap else b - 1)]
    if flip: F = [f[::-1] for f in F]
    p = Part(P.reshape(-1, 3), F, slot, col, **{'smooth': 60, **kw})
    return clean(p)


# ------------------------------------------------------------------------------------------------ skins

class Skin:
    """A smooth body surface: a control cage under Blender's subdivision surface. Pieces are cut out of it, while the
    normals always come from the uncut surface, so a cut never leaves a dent in the reflections."""

    def __init__(s, V, F, creases, level=3, shape=None, tag=None, half=True):
        me = bpy.data.meshes.new('cage'); me.from_pydata([tuple(v) for v in V], [], F); me.update()
        at = me.attributes.new('crease_edge', 'FLOAT', 'EDGE')
        look = {tuple(sorted(e.vertices)): e.index for e in me.edges}
        for (a, b), k in creases.items():
            if tuple(sorted((a, b))) in look: at.data[look[tuple(sorted((a, b)))]].value = k
        if tag is not None:  # a number per cage face, carried to the fine mesh
            t = me.attributes.new('tag', 'INT', 'FACE')
            for i, k in enumerate(tag): t.data[i].value = k
        ob = bpy.data.objects.new('cage', me); bpy.context.collection.objects.link(ob)
        mod = ob.modifiers.new('s', 'SUBSURF'); mod.levels = mod.render_levels = level; mod.boundary_smooth = 'PRESERVE_CORNERS'
        bpy.context.view_layer.update()
        fine = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        s.bm = bmesh.new(); s.bm.from_mesh(fine); bpy.data.objects.remove(ob)
        s.tag = s.bm.faces.layers.int.get('tag')
        if shape:
            for v in s.bm.verts: v.co = shape(v.co)
        s.bm.normal_update()
        s.ref = s.bm.copy(); s.ref.verts.ensure_lookup_table(); s.ref.faces.ensure_lookup_table(); s.ref.normal_update()
        s.tree = BVHTree.FromBMesh(s.ref)
        if half:
            bmesh.ops.bisect_plane(s.bm, geom=s.bm.verts[:] + s.bm.edges[:] + s.bm.faces[:], dist=1e-5, plane_co=(0, 0, 0), plane_no=(1, 0, 0), clear_inner=True)

    def normal(s, p):
        """The smooth normal of the uncut surface nearest p."""
        co, no, i, d = s.tree.find_nearest(Vector(p))
        if i is None: return Vector((0, 1, 0))
        f = s.ref.faces[i]; vs = f.verts
        w = [1 / (1e-5 + (v.co - co).length) for v in vs] if len(vs) != 4 else bary4([v.co for v in vs], co, no)
        n = Vector((0, 0, 0))
        for v, k in zip(vs, w): n += v.normal * k
        return n.normalized()

    def hit(s, o, d):
        co, no, i, dist = s.tree.ray_cast(Vector(o), Vector(d).normalized())
        return co

    def near(s, p): return s.tree.find_nearest(Vector(p))[0]

    def drape(s, pts, view, lift=0.0):
        """Lay a 2D outline on the surface. view: a View. Returns points and normals."""
        P, N = [], []
        for q in pts:
            o = view.at(q)
            c = s.hit(o - view.d * 4, view.d) or s.near(o)
            n = s.normal(c); P.append(c + n * lift); N.append(n)
        return np.array(P), np.array(N)

    def cut(s, outline, view, keep=False, facing=0.05, where=None):
        """Cut an outline out of the skin, looking along view.d. Returns the piece taken out (vertices, faces) and leaves
        a clean hole. facing: only faces turned towards the viewer by at least this much."""
        L = np.asarray(outline, float); n = len(L)
        lo, hi = L.min(0) - 0.002, L.max(0) + 0.002
        bm = s.bm
        def uv(v): return view.uv(v.co)
        pick = []
        for f in bm.faces:
            if -f.normal.dot(view.d) < facing: continue
            q = [uv(v) for v in f.verts]
            if max(a[0] for a in q) < lo[0] or min(a[0] for a in q) > hi[0] or max(a[1] for a in q) < lo[1] or min(a[1] for a in q) > hi[1]: continue
            c = f.calc_center_median()
            if (where and not where(c)) or (view.only and not view.only(c)): continue
            pick.append(f)
        live = set(pick)
        for i in range(n):
            a, b = L[i], L[(i + 1) % n]
            e = b - a; l = math.hypot(*e)
            if l < 1e-7: continue
            nx, ny = -e[1] / l, e[0] / l
            x0, x1, y0, y1 = min(a[0], b[0]), max(a[0], b[0]), min(a[1], b[1]), max(a[1], b[1])
            hit = []
            for f in live:
                q = [uv(v) for v in f.verts]
                if max(p[0] for p in q) < x0 - 1e-6 or min(p[0] for p in q) > x1 + 1e-6 or max(p[1] for p in q) < y0 - 1e-6 or min(p[1] for p in q) > y1 + 1e-6: continue
                d = [(p[0] - a[0]) * nx + (p[1] - a[1]) * ny for p in q]
                if max(d) > 1e-6 and min(d) < -1e-6: hit.append(f)
            if not hit: continue
            geom = list({v for f in hit for v in f.verts}) + list({x for f in hit for x in f.edges}) + hit
            r = bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-6, plane_co=view.at(a), plane_no=(view.u * nx + view.v * ny))
            live = {f for f in live if f.is_valid} | {g for g in r['geom'] if isinstance(g, bmesh.types.BMFace)}
        gone = [f for f in live if f.is_valid and inside(L, view.uv(f.calc_center_median()))]
        idx, V, F = {}, [], []
        for f in gone:
            q = []
            for v in f.verts:
                if v not in idx: idx[v] = len(V); V.append(v.co.copy())
                q.append(idx[v])
            F.append(q)
        if not keep: bmesh.ops.delete(bm, geom=gone, context='FACES')
        return V, F

    def split(s, co, no, where=None):
        """Score a straight line right across the skin (so that two finishes can meet there)."""
        f = [f for f in s.bm.faces if not where or where(f.calc_center_median())]
        bmesh.ops.bisect_plane(s.bm, geom=list({v for x in f for v in x.verts}) + list({e for x in f for e in x.edges}) + f, dist=1e-6, plane_co=co, plane_no=no)

    def rims(s, where=None):
        """The open edges of the skin as ordered paths of points (the centre line of a half skin is not an edge)."""
        nxt, into = {}, set()
        for e in s.bm.edges:
            if len(e.link_faces) != 1: continue
            l = e.link_loops[0]; a, b = l.vert, l.link_loop_next.vert
            if abs(a.co.x) < 1e-4 and abs(b.co.x) < 1e-4: continue
            if where and not (where(a.co) and where(b.co)): continue
            nxt[a] = b; into.add(b)
        loops = []
        while nxt:
            a = next((v for v in nxt if v not in into), None)
            closed = a is None
            if closed: a = next(iter(nxt))
            run = [a]
            while run[-1] in nxt:
                b = nxt.pop(run[-1])
                if b is run[0]: break
                run.append(b)
            for v in run: into.discard(v)
            loops.append(([v.co.copy() for v in run], closed))
        return loops

    def hole(s, outline, view, depth=0.03, slot='trim', col=0x0d0e12, roll=0.004, inward=None, keep=False, tol=0.003, **kw):
        """Cut an outline and fold its edge into the car. Returns the piece and the edge paths."""
        L = np.asarray(outline, float)
        piece = s.cut(L, view, **{k: kw.pop(k) for k in ('facing', 'where') if k in kw})
        E = np.roll(L, -1, 0) - L; ll = np.maximum(1e-12, (E * E).sum(1))
        def near(co):
            q = np.array(view.uv(co)); t = np.clip(((q - L) * E).sum(1) / ll, 0, 1)
            return np.min(np.linalg.norm(L + E * t[:, None] - q, axis=1)) < tol and -s.normal(co).dot(view.d) > -0.2
        rims = [r for r in s.rims(near) if len(r[0]) > 3]
        for loop, closed in rims: lip(loop, s, depth, slot, col, roll, inward, closed, **kw)
        return piece, rims

    def part(s, slot, col, where=None, **kw):
        """The skin (or the faces that pass where) as a Part with the smooth surface's normals."""
        s.bm.verts.index_update()
        F = [[v for v in f.verts] for f in s.bm.faces if not where or where(f)]
        idx, V = {}, []
        G = []
        for f in F:
            q = []
            for v in f:
                if v not in idx: idx[v] = len(V); V.append(v.co.copy())
                q.append(idx[v])
            G.append(q)
        return Part([v[:] for v in V], G, slot, col, N=np.array([s.normal(v)[:] for v in V]), **kw)

    def patch(s, piece, slot, col, lift=0.0, shift=(0, 0, 0), **kw):
        """A piece that was cut out, put back (glass, a lid), sunk or raised along the surface normal, or moved by shift."""
        V, F = piece; sh = Vector(shift)
        N = [s.normal(v) for v in V]
        return Part([(v + n * lift + sh)[:] for v, n in zip(V, N)], F, slot, col, N=np.array([n[:] for n in N]), **kw)


def bary4(q, p, no):
    """Mean value weights of p in a quad."""
    w = []
    n = len(q); d = [(v - p) for v in q]; r = [max(1e-7, x.length) for x in d]
    t = []
    for i in range(n):
        j = (i + 1) % n; c = d[i].cross(d[j]).length; k = d[i].dot(d[j])
        t.append((r[i] * r[j] - k) / max(1e-12, c))
    for i in range(n): w.append((t[i - 1] + t[i]) / r[i])
    return w


def inside(L, p):
    x, y = p; k = False; n = len(L); j = n - 1
    for i in range(n):
        if (L[i][1] > y) != (L[j][1] > y) and x < (L[j][0] - L[i][0]) * (y - L[i][1]) / (L[j][1] - L[i][1]) + L[i][0]: k = not k
        j = i
    return k


class View:
    """A flat drawing board in space: outlines are drawn on (u, v) and thrown onto the car along d."""
    only = None  # which end of the car a board may touch
    def __init__(s, d, up=(0, 1, 0), o=(0, 0, 0)):
        s.d = Vector(d).normalized(); up = Vector(up)
        s.v = (up - s.d * up.dot(s.d)).normalized(); s.u = s.d.cross(s.v) * -1; s.o = Vector(o)

    def uv(s, p):
        q = p - s.o
        return (q.dot(s.u), q.dot(s.v))

    def at(s, q): return s.o + s.u * float(q[0]) + s.v * float(q[1])


# Drawn the way you would see them: u, v are real coordinates of the car on each board.
class SideView(View):  # u = z, v = y, seen from the car's left
    def __init__(s, sx=1): s.d = Vector((-sx, 0, 0)); s.u = Vector((0, 0, 1)); s.v = Vector((0, 1, 0)); s.o = Vector((0, 0, 0))


class FrontView(View):  # u = x, v = y
    def __init__(s, sz=1): s.d = Vector((0, 0, -sz)); s.u = Vector((1, 0, 0)); s.v = Vector((0, 1, 0)); s.o = Vector((0, 0, 0)); s.only = lambda c: c.z * sz > 1.2


class TopView(View):  # u = x, v = z
    def __init__(s): s.d = Vector((0, -1, 0)); s.u = Vector((1, 0, 0)); s.v = Vector((0, 0, 1)); s.o = Vector((0, 0, 0))


def straighten(P, tol=.00022, closed=False):
    """Leave out points that lie on the line between their neighbours (to a fifth of a millimetre)."""
    P = [Vector(p) for p in P]
    if closed: P = P + [P[0]]
    keep = {0, len(P) - 1}; todo = [(0, len(P) - 1)]
    if closed: m = len(P) // 2; keep.add(m); todo = [(0, m), (m, len(P) - 1)]
    while todo:
        a, b = todo.pop(); d = P[b] - P[a]; l = d.length; w, k = tol, None
        for i in range(a + 1, b):
            e = P[i] - P[a]; h = e.length if l < 1e-9 else (e - d * max(0, min(1, e.dot(d) / (l * l)))).length
            if h > w: w, k = h, i
        if k is not None: keep.add(k); todo += [(a, k), (k, b)]
        elif l > .06 and b - a > 1: k = (a + b) // 2; keep.add(k); todo += [(a, k), (k, b)]
    return [P[i] for i in sorted(keep)][:-1 if closed else None]


def lip(loop, skin, depth, slot, col, roll=0.004, inward=None, closed=True, **kw):
    """The folded edge of a cut: from the skin's edge it rolls over and runs depth into the car."""
    P = straighten(loop, closed=closed); rows = [[], [], [], []]
    for i, p in enumerate(P):
        no = skin.normal(p); d = Vector(inward).normalized() if inward is not None else -no
        rows[0].append(p[:]); rows[1].append((p - no * roll * 0.35 + d * roll * 0.4)[:]); rows[2].append((p + d * roll * 1.6)[:]); rows[3].append((p + d * depth)[:])
    R = np.array(rows)
    if closed: R = np.concatenate([R, R[:, :1]], 1)
    return grid(R, slot, col, **{'smooth': 60, **kw})


def trail(P, N, w, slot, col, lift=0.0015, h=0.0, closed=False, **kw):
    """A strip lying on a surface along a path (P with normals N), w wide, h proud."""
    prof = [(-w / 2, lift - 0.003), (-w / 2, lift + h * 0.5), (-w * 0.36, lift + h), (w * 0.36, lift + h), (w / 2, lift + h * 0.5), (w / 2, lift - 0.003)]
    return sweep(P, prof, slot, col, up=N, closed=closed, **kw)


def comb(outline, cell, w, put, slot='gloss', col=0x15161a, thick=0.004, **kw):
    """Honeycomb mesh over a 2D outline: ribbons w wide between cells. put((u, v), depth) places a point in space."""
    if comb.off: return
    L = np.asarray(outline, float); lo, hi = L.min(0), L.max(0); V, F = [], []
    dx, dy = cell * math.sqrt(3), cell * 1.5
    for j in range(int((hi[1] - lo[1]) / dy) + 2):
        for i in range(int((hi[0] - lo[0]) / dx) + 2):
            c = np.array([lo[0] + (i + 0.5 * (j % 2)) * dx, lo[1] + j * dy])
            q = [c + cell * np.array([math.sin(a), math.cos(a)]) for a in (0, TAU / 6, TAU / 3, PI)]
            for a, b in zip(q, q[1:]):
                if not (inside(L, a) and inside(L, b)): continue
                e = (b - a) / np.linalg.norm(b - a); n = np.array([-e[1], e[0]]) * w / 2; k = len(V)
                V += [put(a - n, 0), put(b - n, 0), put(b + n, 0), put(a + n, 0), put(a - n, thick), put(b - n, thick), put(b + n, thick), put(a + n, thick)]
                F += [(k, k + 1, k + 2, k + 3), (k, k + 4, k + 5, k + 1), (k + 3, k + 2, k + 6, k + 7)]
    return Part(np.array([list(v) for v in V]), F, slot, col, **{'smooth': 20, **kw})


comb.off = False  # the light version does without
