"""Dashboards and steering wheels, for any car (art/cars/CAR/dash.py puts them together; the table of what there is: notes/dash.md).

Three kinds of thing live here:
  surfaces  net() makes a smooth sheet from a few cross-sections, Sheet() lets you cut holes in it and asks it where it is;
            slab(), wing(), shelf(), race() and ridge() (a cockpit wrapped round the driver) are whole dashboards made that way.
  fittings  vents, dials, knobs, keys, toggles, radio, climate, glovebox, screens, stalks. Each is built on a board: a matrix
            whose x points to the driver's right, y up and z out of the panel towards you. board() and Sheet.board() make one.
  wheels    Rim (its path is the one the game puts the hands on) with its covers, spokes, hubs, pods and paddles.

The game draws the live faces (dials, displays) on flat planes. Whatever makes room for one returns the plane, ready for the
car's GAME dict: glass() makes it, see notes/pipeline.md. Metres and radians throughout.
"""
import bpy, bmesh, math, os
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from carkit import *
import carspec as S

q = S.pick
# colours most cabins can use; every function takes its own as well
TOP, HIDE, SOFT, DEEP, KEY = 0x2a2c33, 0x25262c, 0x24252b, 0x101115, 0x1b1c21     # dash top, leather, plastics, shadow, keys
ALU, SATIN, DARK, WHITE, DIM = 0xc9cdd4, 0x9ea4ad, 0x5a5e68, 0xe9ecf1, 0x6d727c
INK, CARBON, AMBER = 0x08090b, 0xffffff, 0xff8a2a


# ------------------------------------------------------------------------------------------------ boards and points

def board(p, yaw=0.0, rake=0.0):
    """A board at p that faces the driver: yaw < 0 turns it to the car's left, rake leans its top away from you."""
    return Matrix.Translation(p) @ Matrix.Rotation(PI + yaw, 4, 'Y') @ Matrix.Rotation(-rake, 4, 'X')


def at(M, x=0, y=0, z=0): return M @ Matrix.Translation((x, y, z))


def turned(M, a): return M @ Matrix.Rotation(a, 4, 'Z')


def tipped(M, a): return M @ Matrix.Rotation(a, 4, 'X')


def on(M, pts, z=0.0):
    """Points of a board (x, y[, z]) in the car."""
    A = np.array(M); P = np.array([(p[0], p[1], p[2] if len(p) > 2 else z) for p in pts], float)
    return P @ A[:3, :3].T + A[:3, 3]


def up_of(M): return np.array(Matrix(M).to_3x3().col[2])


def glass(M, w, h=None, z=0.0, **more):
    """A live plane for GAME: where the game hangs a picture. h None: a round one, w across. more: show='boost', crop=(...)."""
    M = Matrix(at(M, 0, 0, z)); n = M.to_3x3().col[2]; p = M.translation
    g = dict(at=tuple(round(v, 4) for v in p), size=(round(w, 4), round(w if h is None else h, 4)), rake=round(math.asin(max(-1, min(1, n.y))), 4) + 0.0, yaw=round(math.atan2(-n.x, -n.z), 4) + 0.0)
    if h is None: g['round'] = True
    return {**more, **g}


def towards(p, to, first=None):
    """Turn an open sheet so that it faces a point (judged by its first faces, where the rest goes round a corner)."""
    s = 0.0; to = np.asarray(to, float)
    for f in p.F[:first]:
        a, b, c = p.V[f[0]], p.V[f[1]], p.V[f[2]]; n = np.cross(b - a, c - a); s += np.dot(n, to - a) / (1e-6 + np.linalg.norm(to - a))
    if s < 0: p.F = [f[::-1] for f in p.F]
    return p


def even(P, n, closed=False):
    """The same path with n points at even steps."""
    P = np.asarray(P, float); P = np.concatenate([P, P[:1]]) if closed else P
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); t = np.linspace(0, s[-1], n + 1 if closed else n)
    R = np.stack([np.interp(t, s, P[:, k]) for k in range(P.shape[1])], 1)
    return R[:-1] if closed else R


def per(A): return lambda t: A[int(round(t * (len(A) - 1)))]      # a value for each point of a swept path


def grow(L, d):
    """A closed outline moved outwards by d."""
    L = np.asarray(L, float); e = np.roll(L, -1, 0) - np.roll(L, 1, 0); l = np.maximum(1e-12, np.hypot(e[:, 0], e[:, 1])); n = np.stack([e[:, 1], -e[:, 0]], 1) / l[:, None]
    a = (L[:, 0] * np.roll(L[:, 1], -1) - np.roll(L[:, 0], -1) * L[:, 1]).sum()
    return L + n * d * (1 if a > 0 else -1)


def mirrored(half):
    """An outline from its right half, listed from the top middle down to the bottom middle."""
    return list(half) + [(-x, y) for x, y in half[::-1] if x > 1e-6]


def ccw(L):
    """The same outline, anticlockwise."""
    A = np.asarray(L, float); return L if (A[:, 0] * np.roll(A[:, 1], -1) - np.roll(A[:, 0], -1) * A[:, 1]).sum() > 0 else L[::-1]


def rect(w, h, r=.002, n=None, x=0, y=0): return rounded([(x - w / 2, y - h / 2), (x + w / 2, y - h / 2), (x + w / 2, y + h / 2), (x - w / 2, y + h / 2)], r, n or q(1, 2, 4))


def disc(r, n=None, x=0, y=0): return [(x + a, y + b) for a, b in circle(r, n or q(14, 28, 56))]


def spanx(L, y):
    """Where a level line enters and leaves an outline."""
    A, B = np.asarray(L), np.roll(L, -1, 0); k = (A[:, 1] > y) != (B[:, 1] > y); x = A[k, 0] + (B[k, 0] - A[k, 0]) * (y - A[k, 1]) / (B[k, 1] - A[k, 1]); return x.min(), x.max()


# ------------------------------------------------------------------------------------------------ surfaces

class Board(View):
    """A drawing board lying in a matrix: u, v are its x and y, seen against its z."""
    def __init__(s, M):
        M = Matrix(M); s.u, s.v, s.d, s.o = M.col[0].to_3d().normalized(), M.col[1].to_3d().normalized(), -M.col[2].to_3d().normalized(), M.translation.copy()


def top_view():
    """Looking straight down: u = x, v = z."""
    v = View((0, -1, 0), (0, 0, 1)); v.u = Vector((1, 0, 0)); return v


class Sheet(Skin):
    """A smooth surface from grids of points (see net), to be cut like the body's skin. face: a point it should look at."""
    def __init__(s, grids, face=(0, 1.3, .1)):
        s.bm = bmesh.new(); s.tag = None
        for P in grids:
            a, b = P.shape[:2]; vs = [s.bm.verts.new(p) for p in P.reshape(-1, 3)]
            for i in range(a - 1):
                for j in range(b - 1):
                    k = [vs[i * b + j], vs[i * b + j + 1], vs[(i + 1) * b + j + 1], vs[(i + 1) * b + j]]
                    if (k[0].co - k[3].co).length < 1e-6: k = k[:3]
                    elif (k[1].co - k[2].co).length < 1e-6: k = [k[0], k[1], k[3]]
                    s.bm.faces.new(k)
        bmesh.ops.remove_doubles(s.bm, verts=s.bm.verts[:], dist=2e-5); bmesh.ops.dissolve_degenerate(s.bm, edges=s.bm.edges[:], dist=1e-6)
        bmesh.ops.recalc_face_normals(s.bm, faces=s.bm.faces[:]); s.bm.normal_update()
        if sum((Vector(face) - f.calc_center_median()).normalized().dot(f.normal) * f.calc_area() for f in s.bm.faces) < 0: bmesh.ops.reverse_faces(s.bm, faces=s.bm.faces[:])
        s.bm.normal_update(); s.ref = s.bm.copy(); s.ref.verts.ensure_lookup_table(); s.ref.faces.ensure_lookup_table(); s.ref.normal_update(); s.tree = BVHTree.FromBMesh(s.ref)

    def ahead(s, x, y):
        """The spot you hit looking forward along the car at (x, y)."""
        return s.hit((x, y, -.5), (0, 0, 1)) or s.near((x, y, .4))

    def below(s, x, z):
        """The spot you hit looking down at (x, z)."""
        return s.hit((x, 2, z), (0, -1, 0)) or s.near((x, .9, z))

    def board(s, p, right=(-1, 0, 0)):
        """A board lying on the sheet at the spot nearest p, its x running to the right as the driver sees it."""
        c = Vector(s.near(p)); n = Vector(s.normal(c)); r = Vector(right); r = (r - n * r.dot(n)).normalized()
        return frame(c, r, n.cross(r))

    def trace(s, pts, n=None, lift=0.0):
        """A path pulled onto the sheet: points and normals, n of them at even steps."""
        P = np.asarray(pts, float); P = even(P, n) if n else P
        C = [s.near(p) for p in P]; N = np.array([s.normal(c)[:] for c in C]); return np.array([c[:] for c in C]) + N * lift, N


def lay(sheet, pts, view, lift=0.0):
    """An outline laid on a sheet: points and normals."""
    P, N = sheet.drape(pts, view); return P + N * lift if np.ndim(lift) == 0 else P + N * np.asarray(lift)[:, None], N


def net(stations, n, arc=None, seg=None):
    """A smooth skin from a few sections: stations [(u, [corner, corner, ...]), ...], each corner (x, y, z, radius[, bow]).

    Every section has the same number of corners; between sections each corner glides along a curve, so a handful of
    them is enough for a dashboard with crisp, even radii. bow swells the stretch after a corner by so many metres.
    n: how many sections to make, or their u values. arc, seg: steps in a corner and between corners.
    Returns the points (sections, along the section, xyz) and at(u, k): where corner k is at u."""
    us = [float(u) for u, _ in stations]; arc = arc or q(2, 4, 9); seg = seg or q(1, 2, 5); k = len(stations[0][1])
    A = np.array([[(*c, *([0] * (5 - len(c)))) for c in sec] for _, sec in stations], float)
    f = [[pchip(us, A[:, i, j]) for j in range(5)] for i in range(k)]
    U = np.linspace(us[0], us[-1], n) if np.ndim(n) == 0 else np.asarray(n, float)
    C = np.array([[[float(f[i][j](u)) for j in range(5)] for i in range(k)] for u in U]); along = np.gradient(C[:, :, :3], axis=0); out = []
    for c, d in zip(C, along):
        P, r, bow = c[:, :3], c[:, 3], c[:, 4]; ends = []
        for i in range(k):
            if i in (0, k - 1): ends.append([P[i]]); continue
            a, b = P[i - 1] - P[i], P[i + 1] - P[i]; la, lb = np.linalg.norm(a), np.linalg.norm(b); t = min(r[i], la * .49, lb * .49)
            p0, p1 = P[i] + a / max(1e-9, la) * t, P[i] + b / max(1e-9, lb) * t
            ends.append([(1 - w) ** 2 * p0 + 2 * w * (1 - w) * P[i] + w * w * p1 for w in np.linspace(0, 1, arc + 1)])
        row = list(ends[0])
        for i in range(1, k):
            a, b = row[-1], ends[i][0]; side = np.cross(b - a, d[i]); side = side / max(1e-9, np.linalg.norm(side))
            row += [a + (b - a) * w + side * bow[i - 1] * 4 * w * (1 - w) for w in np.linspace(0, 1, seg + 1)[1:-1]] + list(ends[i])
        out.append(row)
    return np.array(out), lambda u, i: np.array([float(f[i][j](u)) for j in range(3)])


def fan(row, slot, col, to, name='end', inset=(0, 0, 0)):
    """Fill the open end of a skin: a fan over its section."""
    r = np.asarray(row); m = r.mean(0) + np.asarray(inset, float)
    return towards(Part(np.concatenate([r, [m]]), [(j, j + 1, len(r)) for j in range(len(r) - 1)], slot, col, name=name), to)


def pillow(outline, M, high, slot, col, r=.006, dome=.004, deep=.004, name='pillow', n=None, smooth=60):
    """A padded shape on a board: its edge rises from -deep, rolls over with radius r, and the top is domed."""
    L = np.asarray(even(outline, n or q(20, 44, 110), True)); c = L.mean(0); rows = [(L, -deep), (L, high - r)]
    for a in np.linspace(0, PI / 2, q(2, 4, 8) + 1)[1:]: rows.append((grow(L, -r * (1 - math.cos(a))), high - r + r * math.sin(a)))
    I = rows[-1][0]
    for t in np.linspace(0, 1, q(2, 4, 9) + 1)[1:]: rows.append((c + (I - c) * (1 - t), high + dome * (1 - (1 - t) ** 2.2)))
    G = np.array([on(M, [(*p, z) for p in np.concatenate([l, l[:1]])]) for l, z in rows])
    return towards(grid(G, slot, col, name=name, smooth=smooth), on(M, [(*c, 1.0)])[0])


def ringband(M, rows, slot, col, name='ring', smooth=45, to=None):
    """A closed band between outlines of equal length on a board: rows [(outline, height), ...]."""
    G = np.array([on(M, [(*p, z) for p in np.concatenate([np.asarray(l), np.asarray(l)[:1]])]) for l, z in rows])
    return towards(grid(G, slot, col, name=name, smooth=smooth), on(M, [to or (0, 0, .6)])[0])


# ------------------------------------------------------------------------------------------------ print, thread and small shapes

def flat(V, F, slot, col, M, name='legend'):
    """Flat faces on a board."""
    return Part(on(M, V), F, slot, col, smooth=20, name=name) if len(F) else None


def bar(M, x, y, w, h, col=WHITE, slot='glow', name='legend'):
    """A small flat stroke: a marker, a lamp that shines."""
    return flat([(x - w / 2, y - h / 2), (x + w / 2, y - h / 2), (x + w / 2, y + h / 2), (x - w / 2, y + h / 2)], [(0, 1, 2, 3)], slot, col, M, name)


def ribbon(paths, w, M, col, slot='glow', name='legend'):
    """Fine drawn lines on a board: every path a list of (x, y); closed when it ends where it began."""
    V, F = [], []
    for p in paths:
        p = np.asarray(p, float); closed = len(p) > 2 and np.hypot(*(p[0] - p[-1])) < 1e-9; p = p[:-1] if closed else p; n = len(p)
        e = np.diff(np.concatenate([p, p[:1]]) if closed else p, axis=0); e = e / np.maximum(1e-12, np.hypot(e[:, 0], e[:, 1]))[:, None]; m = np.stack([-e[:, 1], e[:, 0]], 1)
        if closed: a = m + np.roll(m, 1, 0)
        else: a = np.concatenate([m[:1], m[1:] + m[:-1], m[-1:]])
        l = np.maximum(.5, (a * a).sum(1)); a = a * (2 / l)[:, None] * w / 2; k = len(V)
        for i in range(n): V += [p[i] + a[i], p[i] - a[i]]
        F += [(k + 2 * i, k + 2 * i + 1, k + 2 * ((i + 1) % n) + 1, k + 2 * ((i + 1) % n)) for i in range(n if closed else n - 1)]
    return flat(V, F, slot, col, M, name)


def legend(s, size, M, x=0, y=0, col=WHITE, slot='glow', fat=.0, res=None, shear=0.0, space=1.0, align='CENTER', depth=0.0, name='legend', bevel=0.0):
    """Printed letters (or raised ones, with depth)."""
    if S.LEVEL == 0 and size < .0045: return
    cu = bpy.data.curves.new('txt', 'FONT'); cu.body, cu.size, cu.offset, cu.shear, cu.space_character = s, size, fat * size, shear, space
    cu.align_x, cu.align_y, cu.resolution_u = align, 'CENTER', res if res is not None else q(1, 2, 3); cu.fill_mode = 'FRONT' if not depth else 'BOTH'; cu.extrude = depth / 2
    if depth and bevel: cu.bevel_depth, cu.bevel_resolution = bevel, q(0, 0, 1)
    return curve_part(cu, slot, col, at(M, x, y, depth / 2), smooth=30, name=name)


def thread(path, up, col=0xd01822, gap=.0048, ln=.0034, r=.00052, lift=.0002, name='stitch'):
    """Real stitches: short pieces of twisted thread that dive into the leather at both ends."""
    if S.LEVEL == 0: return
    P = np.asarray(path, float); seg = np.linalg.norm(np.diff(P, axis=0), axis=1); s = np.concatenate([[0], np.cumsum(seg)])
    U = np.broadcast_to(np.asarray(up, float), P.shape); V, F = [], []
    if S.LEVEL == 1: gap, ln, r = gap * 1.6, ln * 1.65, r * 1.15
    get = lambda A, t: np.array([np.interp(t, s, A[:, k]) for k in range(3)])
    for d in np.arange(gap, s[-1] - gap * .5, gap):
        a, b = get(P, d - ln / 2), get(P, d + ln / 2); u = get(U, d); u /= np.linalg.norm(u); t = b - a; t /= np.linalg.norm(t); w = np.cross(t, u); w /= np.linalg.norm(w); u = np.cross(w, t); k = len(V)
        if S.LEVEL == 1:
            u1 = u * (lift + r); V += [a - w * r + u1, a + w * r + u1, b + w * r + u1, b - w * r + u1]; F.append((k, k + 1, k + 2, k + 3)); continue
        rows = [(-.5, .15, -.8), (-.36, .85, .25), (0, 1.0, .55), (.36, .85, .25), (.5, .15, -.8)]
        for f, g, h in rows:  # an arch of five rings, five points each, open below
            c = (a + b) / 2 + t * ln * f + u * (lift + h * r)
            V += [c - w * r * g - u * r * .5, c - w * r * g * .8 + u * r * g * .5, c + u * r * g, c + w * r * g * .8 + u * r * g * .5, c + w * r * g - u * r * .5]
        F += [(k + i * 5 + j, k + i * 5 + j + 1, k + i * 5 + j + 6, k + i * 5 + j + 5) for i in range(4) for j in range(4)]
    if V:
        p = Part(V, F, 'soft', col, smooth=70, name=name); f = p.F[0 if S.LEVEL == 1 else 5]; n = np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]])
        if S.LEVEL == 2: f = p.F[6]; n = n + np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]])
        if n.dot(get(U, gap)) < 0: p.F = [f[::-1] for f in p.F]
        return p


def crease(path, r=.0009, col=INK, slot='soft', closed=False, name='seam', up=None):
    """A shut line or a fold: a thin dark cord half sunk where two pieces meet."""
    P = np.asarray(path, float); P = P if up is None else P - np.asarray(up) * r * .45
    return tube(P, r, slot, col, n=q(3, 4, 6), closed=closed, name=name)


def seam(path, up, w=.0035, rows=2, col=0xd01822, deep=.0008, gap=.0048, side=1):
    """A folded seam: a dark crease with a row of stitches on each side (rows=1: only on side 1 or -1)."""
    P = np.asarray(path, float); U = np.broadcast_to(np.asarray(up, float), P.shape).copy(); U = U / np.linalg.norm(U, axis=1)[:, None]; T = np.gradient(P, axis=0); R = np.cross(T, U); R /= np.maximum(1e-9, np.linalg.norm(R, axis=1))[:, None]
    P1, U1 = (P, U) if S.LEVEL == 2 else (P[::2], U[::2]); tube(P1 - U1 * deep * .45, deep, 'soft', INK, n=q(3, 3, 6), name='seam')
    for k in ((-1, 1) if rows == 2 else (side,)): thread(P + R * w * k, U, col, gap=gap)


def perforated(G, mask, r, deep, slot, col, out, hole=0x060607, name='perforated', smooth=38):
    """A skin over a grid of points with a pit in every marked cell. out: a point per grid row/col telling the outside.
    col: one colour, or an array of colours like the grid."""
    a, b = G.shape[:2]; c = [G[:-1, :-1], G[1:, :-1], G[1:, 1:], G[:-1, 1:]]; mid = sum(c) / 4; n = np.cross(c[2] - c[0], c[3] - c[1]); n /= np.maximum(1e-12, np.linalg.norm(n, axis=2))[:, :, None]
    s = np.where(((mid - out) * n).sum(2) < 0, -1, 1); turn = s.mean() < 0; n = n * (-1 if turn else 1); ink = np.tile(lin(col), (a * b, 1)) if isinstance(col, int) else np.asarray(col).reshape(-1, 3)
    idx = np.arange(a * b).reshape(a, b); I = [idx[:-1, :-1], idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:]]
    F = np.stack([i[~mask] for i in I], 1).tolist(); V = [G.reshape(-1, 3)]; C = [ink]; m = int(mask.sum()); base = a * b
    if m:
        cc = [x[mask] for x in c]; mm = mid[mask]; nn = n[mask]; ii = [i[mask] for i in I]; D = []
        for k in range(4):
            e = (cc[k] + cc[(k + 1) % 4]) / 2 - mm; D.append(mm + e / np.linalg.norm(e, axis=1)[:, None] * r)
        V += D + [d - nn * .00002 for d in D] + [mm - nn * deep]; C += [np.tile(ink[ii[0]], (4, 1)), np.tile(lin(hole), (m * 5, 1))]
        d = [base + k * m + np.arange(m) for k in range(9)]
        for k in range(4):
            F += np.stack([ii[k], ii[(k + 1) % 4], d[k]], 1).tolist() + np.stack([ii[(k + 1) % 4], d[(k + 1) % 4], d[k]], 1).tolist() + np.stack([d[4 + k], d[4 + (k + 1) % 4], d[8]], 1).tolist()
    if turn: F = [f[::-1] for f in F]
    return Part(np.concatenate(V), F, slot, np.concatenate(C), smooth=smooth, name=name)


def ridged(M, r, z0, z1, n, slot, col, h=.035, bev=.0006, name='knurl'):
    """A gripping ring: upright ridges all the way round."""
    k = q(max(16, n // 3), max(20, n // 2), n) if S.LEVEL < 2 else n; sh = (lambda a: 1) if S.LEVEL == 0 else (lambda a: 1 + h * (round(a * 2 * k / TAU) % 2))
    lathe([(r - bev, z0), (r, z0 + bev), (r, z1 - bev), (r - bev, z1)], k * (1 if S.LEVEL == 0 else 2), slot, col, M, shape=sh, smooth=20, name=name)


def key(outline, h, M, col=KEY, slot='trim', r=.0007, name='key'):
    return plate(outline, h, slot, col, M, r=r if S.LEVEL else 0, seg=q(1, 1, 2), name=name)


def screw(M, r=.0028, kind='torx', col=DARK):
    """A small screw: six-lobed, or 'cap' for a socket cap."""
    if S.LEVEL < 2 and r < .0035: return
    n = q(8, 12, 18); z = r * (.42 if kind == 'torx' else .95)
    lathe([(r, 0), (r * .96, z * .78), (r * .62, z)], n, 'metal', col, M, name='screw')
    lathe([(r * .62, z), (r * .52, z - r * .32), (0, z - r * .32)], n, 'metal', 0x24262b, M, shape=(lambda a: 1 - .16 * (math.cos(a * 6) < 0)) if S.LEVEL == 2 else None, smooth=15, name='screw')


def outward_ring(p, R, step=7):
    """Faces of a piece of the rim look away from the rim's own middle line."""
    s = 0; C = R.mean(1)
    for f in p.F[::step]:
        a, b, c = p.V[f[0]], p.V[f[1]], p.V[f[2]]; m_ = (a + b + c) / 3; o = C[np.argmin(((C - m_) ** 2).sum(1))]; s += np.dot(np.cross(b - a, c - a), m_ - o)
    if s < 0: p.F = [f[::-1] for f in p.F]


# little drawings for the buttons, in a square from -1 to 1
def arc(x, y, r, a, b, n=9): return [(x + r * math.cos(math.radians(a + (b - a) * i / n)), y + r * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]
def ring(x, y, r, n=14): return arc(x, y, r, 0, 360, n)[:-1] + [(x + r, y)]
def wave(x, y0, y1, w=.14): return [(x + w * math.sin(i / 8 * TAU), y0 + (y1 - y0) * i / 8) for i in range(9)]
def shut(*p): return list(p) + [p[0]]
ICON = {
    'heat': [[(.95, .95), (.55, -.35), (.30, -.62), (-.75, -.62)], [(.70, .95), (.38, -.18), (.12, -.38), (-.75, -.38)], wave(-.72, -.12, .7, .11), wave(-.36, -.12, .7, .11), wave(0, 0, .8, .11)],
    'defrost': [shut(*arc(0, -1.6, 2.3, 118, 62, 8), (.62, -.55), (-.62, -.55)), wave(-.38, -.85, .35), wave(0, -.85, .4), wave(.38, -.85, .35)],
    'rear': [shut((-.9, -.55), (.9, -.55), (.9, .55), (-.9, .55)), wave(-.42, -.8, .32), wave(0, -.8, .32), wave(.42, -.8, .32)],
    'left': [shut((-.55, 0), (.45, .6), (.45, -.6))], 'right': [shut((.55, 0), (-.45, .6), (-.45, -.6))],
    'blinkl': [shut((-.95, 0), (-.1, .7), (-.1, .32), (.8, .32), (.8, -.32), (-.1, -.32), (-.1, -.7))], 'blinkr': [shut((.95, 0), (.1, .7), (.1, .32), (-.8, .32), (-.8, -.32), (.1, -.32), (.1, -.7))],
    'phone': [shut((-.75, .55), (-.35, .85), (-.05, .4), (-.3, .1), (.1, -.35), (.45, -.12), (.85, -.45), (.5, -.85), (-.1, -.6), (-.6, -.05))],
    'voice': [arc(-.25, .15, .62, -60, 250, 12) + [(-.4, -.8)], [(.38, -.05), (.6, -.3), (.38, -.35), (.3, -.7), (-.02, -.72)], arc(.45, -.4, .4, -40, 40, 5), arc(.45, -.4, .7, -40, 40, 5)],
    'back': [[(-.35, .75), (-.85, .3), (-.35, -.15)], [(-.8, .3), (.45, .3), (.8, 0), (.8, -.3), (.45, -.6), (-.6, -.6)]],
    'star': [[(0, .8), (0, -.8)], [(-.7, .4), (.7, -.4)], [(-.7, -.4), (.7, .4)]],
    'mute': [shut((-.9, .3), (-.45, .3), (.05, .75), (.05, -.75), (-.45, -.3), (-.9, -.3)), arc(.1, 0, .5, -45, 45, 5), arc(.1, 0, .85, -45, 45, 6)],
    'next': [shut((-.8, .5), (0, 0), (-.8, -.5)), shut((0, .5), (.8, 0), (0, -.5)), [(.9, .5), (.9, -.5)]], 'prev': [shut((.8, .5), (0, 0), (.8, -.5)), shut((0, .5), (-.8, 0), (0, -.5)), [(-.9, .5), (-.9, -.5)]],
    'exhaust': [[(-.95, -.1), (-.8, .25), (-.35, .35), (0, .7), (.6, .6), (.85, .2), (.9, -.15)], ring(-.45, -.25, .22, 10), ring(.45, -.25, .22, 10), [(-.2, -.25), (.2, -.25)], [(.75, -.35), (1.0, -.45)], [(.7, -.55), (.95, -.75)]],
    'hazard': [shut((-.95, -.7), (.95, -.7), (0, .95)), shut((-.45, -.42), (.45, -.42), (0, .37))],
    'esc': [[(-.8, .15), (-.55, .2), (-.3, .7), (.3, .7), (.55, .2), (.8, .15), (.8, -.15), (-.8, -.15), (-.8, .15)], [(-.55, .2), (.55, .2)], [(-.6, -.3), (-.3, -.5), (-.7, -.7), (-.4, -.9)], [(.35, -.3), (.65, -.5), (.25, -.7), (.55, -.9)]],
    'halt': [arc(0, 0, .75, 130, 400, 14), [(.35, .55), (.6, .42), (.75, .75)], [(-.32, -.38), (0, .42), (.32, -.38)], [(-.2, -.12), (.2, -.12)]],
    'low': [[(-.05, .65), (-.05, -.65)], arc(-.05, 0, .65, -90, 90, 9), [(-.3, .45), (-.9, .25)], [(-.3, .1), (-.9, -.1)], [(-.3, -.25), (-.9, -.45)]],
    'high': [[(-.05, .65), (-.05, -.65)], arc(-.05, 0, .65, -90, 90, 9), [(-.3, .45), (-.95, .45)], [(-.3, .0), (-.95, .0)], [(-.3, -.45), (-.95, -.45)]],
    'side': [arc(.45, 0, .42, 90, 270, 8), [(.45, .42), (.45, -.42)], arc(-.45, 0, .42, -90, 90, 8), [(-.45, .42), (-.45, -.42)], [(1.0, .0), (.7, 0)], [(-1.0, .0), (-.7, 0)]],
    'fog': [[(.0, .6), (.0, -.6)], arc(0, 0, .6, -90, 90, 9), [(-.25, .4), (-.95, .4)], [(-.25, 0), (-.95, 0)], [(-.25, -.4), (-.95, -.4)], wave(-.6, -.75, .75, .1)],
    'wipe': [arc(0, -.9, 1.5, 125, 55, 9), [(-.05, -.75), (.36, .16)], [(-.86, .33), (-.4, -.35), (.4, -.35), (.86, .33)]],
    'temp': [[(0, -.1), (0, .9)], [(0, .75), (.35, .75)], [(0, .45), (.3, .45)], ring(0, -.3, .2, 8), wave(-.55, -.62, -.62), [(-.95, -.7), (-.6, -.55), (-.3, -.7), (0, -.55), (.3, -.7), (.6, -.55), (.95, -.7)]],
    'fuel': [shut((-.7, -.85), (.2, -.85), (.2, .85), (-.7, .85)), shut((-.5, .25), (0, .25), (0, .6), (-.5, .6)), [(.2, .1), (.5, .1), (.5, -.5), (.75, -.5), (.75, .4), (.45, .7)]],
    'belt': [ring(0, .65, .25, 8), [(-.45, -.8), (-.45, .1), (.45, .1), (.45, -.8)], [(-.4, .1), (.45, -.6)]], 'oil': [shut((-.7, .1), (-.2, .1), (-.1, .3), (.35, .3), (.95, .55), (.4, -.45), (-.7, -.45))],
    'brake': [ring(0, 0, .55, 12), arc(0, 0, .85, 140, 220, 6), arc(0, 0, .85, -40, 40, 6), [(0, .3), (0, -.05)], [(0, -.2), (0, -.3)]], 'engine': [shut((-.7, .3), (-.3, .3), (-.15, .55), (.4, .55), (.4, .3), (.75, .3), (.75, -.3), (.45, -.3), (.3, -.55), (-.4, -.55), (-.7, -.3))],
    'battery': [shut((-.8, -.5), (.8, -.5), (.8, .4), (-.8, .4)), [(-.5, 0), (-.2, 0)], [(.2, 0), (.5, 0)], [(.35, .15), (.35, -.15)]], 'tyre': [arc(0, 0, .7, 215, -35, 12) + [(-.57, -.4)], [(0, .35), (0, -.05)], [(0, -.2), (0, -.3)]],
    'lock': [ring(0, 0, .3, 9), [(.3, 0), (.9, 0), (.9, -.3)], [(.65, 0), (.65, -.25)]], 'cruise': [arc(0, -.2, .8, 200, -20, 10), [(0, -.2), (.45, .3)]],
    'glove': [shut((-.9, -.5), (.9, -.5), (.9, .5), (-.9, .5)), arc(0, .5, .35, 180, 360, 7)]}


def icon(n, size, M, x=0, y=0, col=WHITE, slot='glow', w=.13):
    """One of the drawings above, size from edge to edge."""
    if S.LEVEL == 0 and size < .009: return
    k = size / 2; return ribbon([[(x + a * k, y + b * k) for a, b in p] for p in ICON[n]], w * k, M, col, slot)


ICON.update({
    'fan': [arc(.0, .42, .40, -90, 160, 9) + [(0, 0)], arc(-.40, -.22, .40, 30, 280, 9) + [(0, 0)], arc(.38, -.24, .40, 150, 400, 9) + [(0, 0)]],
    'snow': [[(0, -.9), (0, .9)], [(-.78, -.45), (.78, .45)], [(-.78, .45), (.78, -.45)]] + [[(c * .62 - s * .22, s * .62 + c * .22), (c * .42, s * .42), (c * .62 + s * .22, s * .62 - c * .22)] for c, s in ((math.cos(i * TAU / 6 + PI / 6), math.sin(i * TAU / 6 + PI / 6)) for i in range(6))],
    'recirc': [[(-.95, -.35), (-.9, .1), (-.5, .2), (-.2, .6), (.35, .6), (.6, .2), (.95, .1), (.95, -.35), (-.95, -.35)], arc(0, .05, .28, 60, 330, 8), ring(-.55, -.45, .18, 8), ring(.55, -.45, .18, 8)],
    'face': [ring(.35, .55, .25, 9), [(.35, .3), (.35, -.35), (-.25, -.35), (-.25, -.9)], [(-.9, .5), (-.2, .5)], [(-.42, .68), (-.2, .5), (-.42, .32)]],
    'feet': [ring(.35, .55, .25, 9), [(.35, .3), (.35, -.35), (-.25, -.35), (-.25, -.9)], [(-.75, .3), (-.75, -.6)], [(-.93, -.38), (-.75, -.6), (-.57, -.38)]],
    'lamp': [arc(0, .1, .5, -50, 230, 12), [(-.32, -.28), (-.2, -.7), (.2, -.7), (.32, -.28)], [(0, .75), (0, 1.0)], [(.6, .6), (.8, .8)], [(-.6, .6), (-.8, .8)]],
    'horn': [shut((-.8, .22), (-.35, .22), (.55, .7), (.55, -.7), (-.35, -.22), (-.8, -.22)), [(.75, .3), (.95, .4)], [(.75, 0), (1.0, 0)], [(.75, -.3), (.95, -.4)]],
    'mirror': [shut((-.9, .35), (-.6, .6), (.7, .6), (.95, .3), (.85, -.35), (-.7, -.45)), [(-.2, -.45), (-.35, -.85), (.2, -.85)]],
    'eject': [shut((-.7, -.1), (.7, -.1), (0, .75)), [(-.7, -.5), (.7, -.5)]], 'play': [shut((-.6, .7), (-.6, -.7), (.75, 0))], 'plus': [[(-.7, 0), (.7, 0)], [(0, -.7), (0, .7)]], 'minus': [[(-.7, 0), (.7, 0)]],
    'clock': [ring(0, 0, .85, 14), [(0, .5), (0, 0), (.4, -.15)]], 'power': [arc(0, 0, .75, 125, 415, 12), [(0, .95), (0, .1)]],
    'launch': [[(-.9, -.6), (-.2, .1), (-.9, .8)], [(-.1, -.6), (.6, .1), (-.1, .8)]], 'wing': [shut((-.9, .15), (.9, .55), (.9, .25), (-.7, -.05)), [(-.3, 0), (-.3, -.6)], [(.45, .15), (.45, -.6)]]})


def emblem(M, paths, w, depth=.0012, slot='metal', col=ALU, name='badge'):
    """A raised sign from outlines on a board (each a closed list of corners): your own badge."""
    for L in paths: plate(ccw(L), depth, slot, col, M, r=min(depth * .35, w), seg=q(1, 1, 2), name=name)


def nameplate(M, s, size, w=None, h=None, slot='metal', col=0xb4b9c2, ink=0x08080a, shear=.2, raised=True, fat=.012, space=1.05, name='nameplate'):
    """Raised lettering, on a small plate if w is given."""
    if w: plate(rect(w, h or size * 1.35, .0018), .0020, slot, col, at(M, 0, 0, -.0006), r=.0005, seg=q(1, 2, 3), name=name); M = at(M, 0, 0, .0014)
    return legend(s, size, M, 0, 0, ink if w else col, 'trim' if w else slot, fat=fat, shear=shear, depth=.0006 if w else .0016 if raised else 0, res=q(1, 2, 4), space=space, name=name, bevel=0 if w else .00015)


# ------------------------------------------------------------------------------------------------ vents

def bore(sheet, M, outline, depth=.03, slot='trim', col=INK, roll=.0015):
    """Cut an opening into a sheet, looking along a board, and fold its edge in. Use it before you put a fitting there."""
    return sheet.hole(ccw(outline), Board(M), depth=depth, slot=slot, col=col, roll=roll, inward=Board(M).d)


def turbine(M, r, blades=11, tip=0.0, turn=0.0, bezel=('metal', SATIN), ringcol=None, blade=('trim', 0x2b2e35), hub=('metal', ALU), accent=None, grip=30, sweep=.55, deep=.034, sides=0, proud=.006):
    """A round vent of radius r (to the outside of its bezel) with swept blades like a jet engine's, turned up by tip and sideways by turn.

    ringcol: colour of the gripping ring (None: like the blades); accent: a glowing line inside the ring; grip: ridges (0 none);
    sides=6 makes the bezel a hexagon. Bore a hole of about 0.9 r first."""
    n = q(16, 34, 84); hexa = None
    if sides: n = sides * q(3, 6, 12); hexa = lambda a: ((math.cos(PI / sides) / math.cos((a + PI / sides) % (TAU / sides) - PI / sides)) ** .85 * 1.045)
    lathe([(r * .82, -.012), (r * .985, -.004), (r, .0005), (r, proud * .45), (r * .985, proud * .85), (r * .955, proud), (r * .915, proud * .82), (r * .895, proud * .3), (r * .885, -.004), (r * .875, -.014)], n, *bezel, M, shape=hexa, name='vent', smooth=50)
    lathe([(r * .90, -.003), (r * .87, -.012), (r * .80, -deep), (0, -deep)], n if not sides else q(16, 34, 72), 'trim', INK, M, name='vent')
    T = M @ Matrix.Translation((0, 0, -.008)) @ Matrix.Rotation(tip, 4, 'X') @ Matrix.Rotation(turn, 4, 'Y'); ro = r * .845; m = q(16, 34, 84); rc = ringcol if ringcol is not None else blade[1]
    # the ball: an outer ring you grip, ridged at its front edge, open inside
    lathe([(ro * .90, -.016), (ro * .985, -.010), (ro, .000), (ro * .995, .0060), (ro * .965, .0088), (ro * .925, .0088), (ro * .900, .0070), (ro * .885, .0010), (ro * .87, -.012)], m, 'trim', rc, T, name='vent', smooth=50)
    if grip and S.LEVEL:
        k = q(0, grip // 2, grip)
        for i in range(k): a = i * TAU / k; box((ro * .950, 0, .0090), (ro * .055, ro * TAU / k * .42, .0016), 'trim', rc, r=.0004, seg=1, M=turned(T, a), name='vent')
    if accent is not None: lathe([(ro * .893, .0052), (ro * .872, .0050), (ro * .872, .0036), (ro * .890, .0036)], q(16, 30, 64), 'glow', accent, T, name='vent')
    # swept blades, each a thin lens that twists from root to tip
    rh, rt = ro * .26, ro * .89; nr, V, F = q(2, 4, 8), [], []; prof = [(-1, 0), (-.4, 1), (.4, .9), (1, 0), (.4, -.6), (-.4, -.6)] if S.LEVEL else [(-1, 0), (0, .9), (1, 0)]; w = len(prof)
    for i in range(blades):
        for j in range(nr + 1):
            s = j / nr; rho = rh + (rt - rh) * s; b = math.radians(58 - 20 * s); c = TAU * rho / blades * (1.02 - .12 * s); a = i * TAU / blades + sweep * s ** 1.5; th = .0009 * (1 - .5 * s)
            for t, h in prof: x = t * c / 2 * math.cos(b) - h * th * math.sin(b); z = -.004 - t * c / 2 * math.sin(b) - .0012 + h * th * math.cos(b); V.append((rho * math.cos(a + x / rho), rho * math.sin(a + x / rho), z))
        o = i * (nr + 1) * w; F += [(o + j * w + u, o + j * w + (u + 1) % w, o + (j + 1) * w + (u + 1) % w, o + (j + 1) * w + u) for j in range(nr) for u in range(w if S.LEVEL else w - 1)]
    Part(on(T, V), F, *blade, name='ventblade', smooth=45); m2 = q(10, 20, 44)
    lathe([(rh * 1.02, -.016), (rh * 1.04, -.002), (rh * 1.0, .0010), (rh * .90, .0022), (rh * .80, .0022)], m2, *blade, T, name='vent'); lathe([(rh * .82, .0016), (rh * .80, .0034), (rh * .70, .0044), (rh * .55, .0046), (rh * .50, .0038), (0, .0044)], m2, *hub, T, name='vent')
    if accent is not None and S.LEVEL: lathe([(rh * .50, .0044), (rh * .40, .0050), (0, .0052)], m2, 'glow', accent, T, name='vent')
    if S.LEVEL == 2: comb(disc(ro * .86, 40), .0030, .0006, lambda p, k: Vector(on(T, [(p[0], p[1], -.0215 + k)])[0]), 'trim', 0x24262c, thick=.0010, name='ventmesh')


def vent(sheet, M, outline, blades, lean=0.0, tabs=(), bridge=None, frame_=('carbon', CARBON), line=ALU, blade=0x1c1d22, tab=0x858a94, wide=.0092, cross=None, mesh=True):
    """An air vent of any outline cut into a sheet: frame, bright inner line, upright blades that lean, cross blades behind them, a
    mesh at the back. blades: where they cross the middle line; tabs: which of them have a grip; bridge: (from, to), a panel between two halves."""
    view = Board(M); O = np.asarray(ccw(outline), float); A = np.array(M); inv = np.array(Matrix(M).inverted()); w = wide / .0092
    if S.LEVEL == 0 and len(O) > 16: O = O[::2]
    sheet.hole(O, view, depth=.043, slot='trim', col=0x0a0b0e, roll=.0015, inward=view.d)
    D = dense(O, q(.03, .012, .006), True)
    def row(g, up): return lay(sheet, grow(D, g), view, up)[0]
    R = np.array([row(-.0002, -.004), row(.0002, .0010), row(.0012, .0024), row(.0030 * w, .0032), row(.0072 * w, .0030), row(.0088 * w, .0016), row(.0092 * w, -.0015)]); grid(np.concatenate([R, R[:, :1]], 1), *frame_, name='ventframe', smooth=50)
    if line is not None: P, N = lay(sheet, grow(D, .0012), view, .0026); sweep(P, [(-.0011, -.001), (.0011, -.001), (.0009, .0008), (-.0009, .0008)] if S.LEVEL < 2 else circle(.0011, 6), 'metal', line, closed=True, up=N, name='ventline')
    def dip(u, v):
        c = sheet.hit(view.at((u, v)) - view.d * .3, view.d) or sheet.near(view.at((u, v))); return float((inv @ np.array([*c, 1]))[2])
    def reach(u0, extra=.002):  # where a leaning line through u0 enters and leaves the opening
        vs = np.linspace(O[:, 1].min(), O[:, 1].max(), 90); k = [v for v in vs if inside(O, (u0 + lean * v, v))]
        return (k[0] - extra, k[-1] + extra) if k else None
    for i, u0 in enumerate(blades):
        r = reach(u0)
        if not r or r[1] - r[0] < .006: continue
        grab = i in tabs; vs = np.linspace(*r, q(2, 4, 9)); path = on(M, [(u0 + lean * v, v, dip(u0 + lean * v, v) - .0050) for v in vs]); t = .0017 if not grab else .0034
        prof = rounded([(-t / 2, -.021), (t / 2, -.021), (t * .62, -.003), (t * .5, 0), (-t * .5, 0), (-t * .62, -.003)], t * .3, q(1, 1, 2)); sweep(path, prof, 'gloss' if not grab else 'trim', blade if not grab else blade + 0x0a0a0b, up=A[:3, 2], name='blade', smooth=35)
        if grab:
            m = (r[0] + r[1]) / 2 + .004; h = (r[1] - r[0]) * .23; ws = np.linspace(m - h, m + h, q(3, 6, 12)); tp = on(M, [(u0 + lean * v, v, dip(u0 + lean * v, v) - .0046) for v in ws])
            sweep(tp, rounded([(-.0026, -.002), (.0026, -.002), (.0020, .0026), (-.0020, .0026)], .0010, q(1, 2, 3)), 'metal', tab, up=A[:3, 2], scale=lambda t: (.45 + .55 * min(1, 5 * min(t, 1 - t)), .55 + .45 * min(1, 5 * min(t, 1 - t))), name='tab')
    if S.LEVEL:
        n = q(0, 4, 6) if cross is None else cross
        for v in np.linspace(O[:, 1].min() + .008, O[:, 1].max() - .008, n):
            us = [u for u in np.linspace(O[:, 0].min(), O[:, 0].max(), 120) if inside(O, (u, v))]
            if len(us) > 5: sweep(on(M, [(u, v, dip(u, v) - .031) for u in (us[0], (us[0] + us[-1]) / 2, us[-1])]), [(-.0008, -.007), (.0008, -.007), (.0010, .005), (-.0010, .005)], 'trim', 0x1a1b20, up=A[:3, 2], name='crossblade')
    m = O.mean(0); back = dip(*m) - .043
    w_ = O[::max(1, len(O) // 24)]; big = grow(w_, .0035); k = len(w_)  # wider than the opening, so that nothing shines past its edge
    towards(Part(np.concatenate([on(M, [(*g, dip(*p) - .0415) for g, p in zip(big, w_)]), on(M, [(*m, back + .0015)])]), [(i, (i + 1) % k, k) for i in range(k)], 'trim', 0x060608, name='ventback'), on(M, [(0, 0, .3)])[0])
    if S.LEVEL == 2 and mesh: comb(grow(O, -.001), .0032, .0007, lambda p, k: Vector(on(M, [(p[0], p[1], dip(p[0], p[1]) - .0405 + k)])[0]), 'trim', 0x2a2c32, thick=.0012, name='ventmesh')
    if bridge:
        a, b = bridge; r0, r1 = reach(a, 0), reach(b, 0); n = q(3, 6, 10); w = np.linspace(0, 1, n)
        G = np.array([[(lambda v: (u + lean * v, v))(r[0] + (r[1] - r[0]) * t) for u, r in ((a, r0), ((a + b) / 2, (max(r0[0], r1[0]), min(r0[1], r1[1]))), (b, r1))] for t in w])
        towards(grid(np.array([[on(M, [(u, v, dip(u, v) - .0012)])[0] for u, v in g] for g in G]), 'trim', 0x303239, name='ventbridge'), on(M, [(0, 0, .3)])[0])
        for u in (a, b): r = reach(u, 0); sweep(on(M, [(u + lean * v, v, dip(u + lean * v, v) - .006) for v in np.linspace(*r, n)]), [(-.0006, -.018), (.0006, -.018), (.0006, .0050), (-.0006, .0050)], 'trim', 0x24262b, up=A[:3, 2], name='ventbridge')


def boxvent(M, w, h, slats=5, uprights=7, tip=-.18, turn=.12, frame_=('trim', 0x202127), line=None, blade=0x2a2c33, tab=SATIN, wheel=True, r=.004, deep=.036):
    """A plain rectangular vent, w wide and h high: level slats in front, upright ones behind, a grip in the middle and a thumbwheel
    beside it. Bore rect(w, h) first."""
    n = q(2, 3, 6); O = np.asarray(rect(w, h, r, n)); ringband(M, [(grow(O, -.002), -deep), (grow(O, -.0004), -.004), (O, .0012), (grow(O, .0012), .0024), (grow(O, .0048), .0024), (grow(O, .0062), .0012), (grow(O, .0064), -.003)], *frame_, name='ventframe')
    if line is not None: sweep(on(M, grow(O, .0008), .0026), circle(.0008, q(3, 4, 6)), 'metal', line, closed=True, up=up_of(M), name='ventline')
    plate(grow(O, -.001), .001, 'trim', 0x060608, at(M, 0, 0, -deep), name='ventback'); iw = w - (.0105 if wheel else 0); x0 = -(w - iw) / 2; prof = rounded([(-.0095, -.0005), (-.002, -.0011), (.0052, -.0006), (.0056, 0), (.0052, .0006), (-.002, .0011), (-.0095, .0005)], .0003, 1) if S.LEVEL else [(-.0095, 0), (.0, -.001), (.0055, 0), (0, .001)]
    for i in range(slats):  # they turn together
        y = (i - (slats - 1) / 2) * (h - .004) / slats; T = M @ Matrix.Translation((x0, y, -.0085)) @ Matrix.Rotation(tip, 4, 'X')
        sweep(on(T, [(-iw / 2 + .0008, 0, 0), (iw / 2 - .0008, 0, 0)]), [(b, a) for a, b in prof], 'trim', blade, up=up_of(T), name='slats', smooth=35)
        if i == slats // 2: plate(rect(.0150, .0060, .0014), .0035, 'metal' if tab else 'trim', tab or blade, at(T, 0, 0, .0045), r=.0010, seg=q(1, 1, 3), name='tab')
    for i in range(q(3, uprights, uprights + 2)): u = (i + .5) / q(3, uprights, uprights + 2); T = M @ Matrix.Translation((x0 + (u - .5) * iw, 0, -.024)) @ Matrix.Rotation(turn, 4, 'Y'); box((0, 0, 0), (.0012, h, .013), 'trim', 0x1d1e23, r=0, M=T, name='crossblade')
    if wheel: thumbwheel(at(M, w / 2 - .0050, 0, -.0060))


def bandvent(P, up, h, slats=3, deep=.030, dividers=(), frame_=('metal', SATIN), blade=0x2a2c33, tabs=(), name='bandvent'):
    """A vent that runs the whole width of the dash. P: points along its middle, up: the direction across it (one, or one a point),
    h: its height. slats: how many run along it; dividers and tabs: places from 0 to 1 along the band. The band brings its own box:
    leave a slot of h in the dash for it (net(): two corners with a step back between them)."""
    n = q(12, 30, 90); P = even(P, n); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; U = np.broadcast_to(np.asarray(up, float), P.shape).copy(); U -= T * (U * T).sum(1)[:, None]; U /= np.linalg.norm(U, axis=1)[:, None]
    N = np.cross(U, T); N = N if N[n // 2][2] < 0 else -N; at_ = lambda v, z: P + U * v + N * z; k = h / 2; eye = P[n // 2] + N[n // 2] * .6
    towards(grid(np.array([at_(v, z) for v, z in ((k + .0055, -.004), (k + .0055, .0010), (k + .0042, .0022), (k + .0012, .0022), (k, .0008), (k, -deep), (-k, -deep), (-k, .0008), (-k - .0012, .0022), (-k - .0042, .0022), (-k - .0055, .0010), (-k - .0055, -.004))]), 'trim', 0x0d0e11, name=name, smooth=30), eye)
    for v in (k + .0012, -k - .0012): sweep(at_(v, .0024), circle(.0009, q(3, 4, 6)), *frame_, up=U, name=name)
    for i in range(slats): v = (i + .5) / slats * h - k; sweep(at_(v, -.0090), [(-.0006, -.008), (.0006, -.008), (.0010, .0), (.0004, .0062), (-.0004, .0062), (-.0010, 0)], 'trim', blade, up=N, name='slats', smooth=35)
    pick_ = lambda t: int(round(t * (n - 1)))
    for t in dividers: i = pick_(t); plate(rect(.0032, h, .0006), .010, 'trim', 0x202228, at(frame(P[i], np.cross(U[i], N[i]), U[i]), 0, 0, -.0085), r=.0006, name=name)
    for t in tabs: i = pick_(t); plate(rect(.0170, min(.0062, h * .5), .0014), .0034, 'metal', SATIN, at(frame(P[i], np.cross(U[i], N[i]), U[i]), 0, 0, -.0035), r=.0010, seg=q(1, 1, 3), name='tab')
    if S.LEVEL:
        for t in (np.arange(q(0, 26, 70)) + .5) / q(1, 26, 70): i = pick_(t); box((0, 0, -.021), (.0011, h, .012), 'trim', 0x1a1b20, r=0, M=frame(P[i], np.cross(U[i], N[i]), U[i]), name='crossblade')


def thumbwheel(M, lean=0.0, r=.0125, w=.0042, mark=0xd01822):
    """A little wheel standing out of a panel, with dots that shine."""
    W = M @ Matrix.Rotation(-math.atan(lean), 4, 'Z') @ Matrix.Rotation(PI / 2, 4, 'Y'); n = q(14, 24, 40)
    plate(rect(.0088 if w > .003 else .006, r * 1.9, .0024), .0010, 'gloss', 0x0a0b0d, at(M, 0, 0, r * .72) @ Matrix.Rotation(-math.atan(lean), 4, 'Z'), name='wheelslot')
    lathe([(r * .82, -w / 2), (r * .97, -w / 2), (r, -w * .3), (r, w * .3), (r * .97, w / 2), (r * .82, w / 2)], n, 'trim', 0x24262c, W, shape=(lambda a: 1 + .03 * (round(a * n / TAU) % 2)) if S.LEVEL else None, smooth=20, name='thumbwheel')
    if S.LEVEL:
        for i in range(-3, 4): A = i * .24; box((0, 0, 0), (w * .42, .0011, .0004), 'glow', WHITE if i else mark, r=0, M=M @ Matrix.Rotation(-math.atan(lean), 4, 'Z') @ Matrix.Rotation(-A, 4, 'X') @ Matrix.Translation((0, 0, r * 1.022)), name='dots')


def defroster(sheet, x0, x1, z, w=.026, col=0x222329):
    """A long slot in a dash top, along the foot of the windscreen, with its row of little bars. z: where its middle lies, a number or a
    function of x (to follow a curved screen); w: its width."""
    zf = z if callable(z) else (lambda x: z); k = 1 if not callable(z) else q(4, 8, 14); X = np.linspace(x0, x1, k + 1); o = [(x, float(zf(x)) - w / 2) for x in X] + [(x, float(zf(x)) + w / 2) for x in X[::-1]]; r = [w * .24 if i in (0, k, k + 1, 2 * k + 1) else 0 for i in range(len(o))]
    sheet.hole(rounded(o, r, q(1, 2, 4)), top_view(), depth=.012, slot='trim', col=INK, roll=.002); n = max(4, int((x1 - x0) / q(.071, .022, .0098)))
    for i in range(1, n): x = x0 + (x1 - x0) * i / n; m = float(zf(x)); p = sheet.near((x, .85, m)); box((x, p[1] - .006, m), (.0018, .009, w + .001), 'trim', col, r=.0005 if S.LEVEL == 2 else 0, seg=1, name='slats')
    for d in (-w * .25, w * .25): W = np.array([sheet.near((x, .85, float(zf(x)) + d))[:] for x in np.linspace(x0, x1, q(3, 8, 16))]); tube(W - (0, .008, 0), .0011, 'trim', col, n=4, name='slats')
    towards(grid(np.array([[sheet.near((x, .85, float(zf(x)) + d))[:] for d in (-w / 2 - .005, w / 2 + .005)] for x in np.linspace(x0 - .004, x1 + .004, q(4, 8, 14))]) - (0, .0125, 0), 'trim', INK, name='slats'), (0, 3, 1))


def demister(sheet, x, z, w=.09, d=.05, col=0x222329):
    """The small slatted vent in the corner of a dash top, for the side window."""
    s = 1 if x > 0 else -1; t = [(x - w * .5, z - d * .5 + s * d * .1), (x + w * .5, z - d * .5 - s * d * .1), (x + w * .42, z + d * .5), (x - w * .42, z + d * .5)]; t = rounded(t, .009, q(1, 2, 4))
    sheet.hole(t, top_view(), depth=.018, slot='trim', col=INK, roll=.002); W, N = lay(sheet, dense(grow(t, .001), .01, True), top_view(), .0002); tube(W, .0012, 'trim', 0x15161a, n=q(4, 5, 7), closed=True, name='slotline')
    y = float(sheet.near((x, .85, z))[1]); box((x, y - .024, z), (w * 1.1, .001, d * 1.2), 'trim', INK, r=0, name='slats'); n = q(3, 5, 8)
    for i in range(n):
        v = z - d * .42 + d * .84 * i / (n - 1); us = [u for u in np.linspace(x - w * .6, x + w * .6, 60) if inside(t, (u, v))]
        if len(us) > 3: p = sheet.near((np.mean(us), .85, v)); box((p[0], p[1] - .0065, v), (us[-1] - us[0] + .002, .009, .0016), 'trim', col, r=.0005, seg=1, name='slats')


def speaker(sheet, outline, mesh=0x3a3c43, rim_=DARK, dip=.0036):
    """A loudspeaker in a dash top under a fine punched sheet. outline in (x, z)."""
    view = top_view(); sp = np.asarray(ccw(outline)); sheet.hole(sp, view, depth=.006, slot='trim', col=DEEP, roll=.0025); W, N = lay(sheet, dense(sp, .012, True), view, .0004); tube(W, .0011, 'metal', rim_, n=q(4, 4, 6), closed=True, name='speaker')
    if S.LEVEL == 0:  # a plain dark sheet, a little wider than the opening
        L = grow(sp, .004); fan([(x, float(sheet.near((x, .86, z))[1]) - dip, z) for x, z in np.concatenate([L, L[:1]])], 'metal', mesh, (*sp.mean(0)[:1], 3.0, sp.mean(0)[1]), name='speaker'); return
    st = q(.02, .0080, .0026); lo, hi = sp.min(0) - .006, sp.max(0) + .006; x, z = np.arange(lo[0], hi[0], st), np.arange(lo[1], hi[1], st); G = np.array([[(u, float(sheet.near((u, .86, w))[1]) - dip, w) for w in z] for u in x]); big = grow(sp, .0012)
    ins = np.array([[inside(big, (u + st / 2, w + st / 2)) for w in z[:-1]] for u in x[:-1]]); ia, ja = np.meshgrid(np.arange(len(x) - 1), np.arange(len(z) - 1), indexing='ij'); hol = ins & ((ia + ja) % 2 == 0) if S.LEVEL else ins & False
    p = perforated(G, hol, st * .40, .0016, 'metal', mesh, G[:-1, :-1] - (0, 1, 0), name='speaker', smooth=30); wide = grow(sp, .0025); p.F = [f for f in p.F if inside(wide, p.V[list(f)].mean(0)[[0, 2]])]


# ------------------------------------------------------------------------------------------------ dials and screens

def mask(M, outline, holes, t=.010, slot='trim', col=0x17191e, r=.0015, name='mask'):
    """The panel round the instruments: an outline on a board with holes cut in it. Its back lies on the board's plane."""
    return plate(ccw(outline), t, slot, col, M, r=r, seg=q(1, 1, 3), holes=[ccw(h)[::-1] for h in holes], name=name)


def well(mouth, M, outline, z, slot='trim', col=0x131519, steps=None, bow=0.0, name='well', to=None):
    """The walls between the opening of a housing (a closed 3D path) and an outline on the instruments' board, lying z above it."""
    O = on(M, outline, z); P = np.asarray(mouth, float); n = steps or q(1, 3, 6); m = O.mean(0)
    G = [[a + (b - a) * t + (m - (a + b) / 2) * bow * -4 * t * (1 - t) for a, b in zip(P, O)] for t in np.linspace(0, 1, n + 1)]
    G = np.array([g + g[:1] for g in G]); return towards(grid(G, slot, col, name=name, smooth=50), to if to is not None else m + up_of(M) * .4)


def can(M, r, high=.010, ring_=('metal', ALU), wide=.0045, cone=0x0b0c0f, floor=0x07080a, lip_=None):
    """The deep collar of an analogue dial: a bezel of inner radius r that starts high above the board and a cone down to the
    glass (the live picture lies on the board's plane). Cut a hole of r + wide * 0.6 into the mask for it."""
    n = q(20, 48, 128); R = r + wide
    lathe([(R - wide * .4, -.002), (R, high * .3), (R, high * .78), (R - wide * .10, high * .93), (R - wide * .30, high), (R - wide * .62, high * .96), (R - wide * .80, high * .84)], n, *ring_, M, name='bezel', smooth=50)
    lathe([(R - wide * .78, high * .86), (r + .0002, high * .55), (r - .0004, .0004), (r - .0006, -.0016)], n, 'trim', cone, M, name='bezel')
    if lip_ is not None: lathe([(r + .0004, high * .56), (r - .0006, high * .50), (r - .0004, high * .42)], n, 'glow', lip_, M, name='bezel')
    lathe([(R - wide * .4, -.0022), (0, -.0022)], q(12, 24, 48), 'trim', floor, M, name='dialfloor')


def dial(M, r, show, style='can', ring_=('metal', ALU), body=0x1a1c21, name='gauge', lip_=None):
    """A small round gauge with a live face of radius r. Returns its plane. style: 'can' sits in a panel; 'cup' is a pod that stands
    on a dash (its back runs away along the board); 'cap' has a hooded visor over a flat ring; 'nut' a six-sided bezel."""
    n = q(16, 36, 96)
    if style == 'cap':
        can(M, r, .006, ring_, .0035, lip_=lip_); a = np.linspace(.12 * PI, .88 * PI, q(8, 18, 48)); f = lambda t: math.sin((t - .12 * PI) / .76) ** .6 if .12 * PI < t < .88 * PI else 0
        G = [[(math.cos(t) * (r + w), math.sin(t) * (r + w), z * (.35 + .65 * f(t))) for t in a] for w, z in ((.0034, .003), (.0036, .017), (.0046, .0190), (.0058, .0180), (.0064, .004))]; towards(grid(np.array([on(M, g) for g in G]), 'trim', body, name=name, smooth=50), on(M, [(0, r * 3, .06)])[0])
    elif style == 'cup':
        can(M, r, .009, ring_, .0040, lip_=lip_); R = r + .0040; lathe([(R - .0004, .0070), (R + .0016, .0050), (R + .0018, .000), (R + .0010, -.012), (R * .92, -.030), (R * .70, -.044), (R * .40, -.050), (0, -.052)], n, 'trim', body, M, name=name, smooth=60)
    else:
        sh = (lambda a: (math.cos(PI / 6) / math.cos((a + PI / 6) % (PI / 3) - PI / 6)) ** .9 * 1.04) if style == 'nut' else None; can(M, r, .008, ring_, .0040, lip_=lip_)
        lathe([(r + .0040, -.004), (r + .0066, .0004), (r + .0066, .0030), (r + .0054, .0044), (r + .0040, .0046)], n if not sh else 6 * q(2, 5, 12), 'trim', body, M, shape=sh, name=name)
    return glass(M, r * 2, show=show)


def facing(planes):
    """Stand-in pictures for your own previews, where the game will hang its live ones: planes from glass(). Only with FACES=1 in the environment."""
    if not os.environ.get('FACES'): return
    def round_(M, r, name=None, face=0x0b1a26):
        big = r > .035; plate(disc(r, 64), .0001, 'trim', face, M, name='face'); F = at(M, 0, 0, .0003); n = 40 if big else 25
        for i in range(n + 1): a = math.radians(225 - 270 * i / n); long = i % 5 == 0; c, s = math.cos(a), math.sin(a); ribbon([[(c * r * .92, s * r * .92), (c * r * (.76 if long else .84), s * r * (.76 if long else .84))]], r * (.030 if long else .014), F, 0xd8e6ee if i < n * .85 else 0xff4030)
        if big: [legend(str(i), r * .17, F, r * .60 * math.cos(math.radians(225 - 270 * i / 8)), r * .60 * math.sin(math.radians(225 - 270 * i / 8)), 0xe5fff9) for i in range(9)]
        elif name: legend(name.upper(), r * .26, F, 0, -r * .45, 0x9fb4c0)
        a = math.radians(150 if big else 100); ribbon([[(-math.cos(a) * r * .15, -math.sin(a) * r * .15), (math.cos(a) * r * .82, math.sin(a) * r * .82)]], r * .045, at(F, 0, 0, .0003), 0xff5e35); plate(disc(r * .10, 24), .0006, 'trim', 0x15181d, F, name='face')
    def digits(F, h): legend('3', h * .36, F, 0, h * .20, 0x26f9ec); legend('128', h * .28, F, 0, -h * .14, 0xe5fff9); legend('KM/H', h * .11, F, 0, -h * .36, 0xb6cad5)
    pairs = {'twin': [(-.25, -.02, .44), (.25, -.02, .44)], 'retro': [(-.24, -.02, .45), (.24, -.02, .45)], 'tach': [(0, 0, .46), (-.318, .03, .27), (.318, .03, .27)]}
    for g in planes:
        M = at(board(g['at'], g['yaw'], g['rake']), 0, 0, .0012); w, h = g['size']; show = g.get('show', 'twin'); crop = g.get('crop'); F = at(M, 0, 0, .0003)
        if g.get('round'): round_(M, w / 2, show); continue
        if show in pairs:
            l, b, r, t = crop or (0, 0, 1, 1); W, H = w / (r - l), h / (t - b); mid = lambda u, v: at(M, (.5 + u - (l + r) / 2) * W, (.5 + v - (b + t) / 2) * H)
            for u, v, k in pairs[show]:
                if l <= .5 + u <= r: round_(mid(u, v), k * H)
            if show != 'tach' and l < .5 < r: plate(rect(min(w, .14 * W), .55 * H, .001), .0001, 'gloss', 0x08161c, at(mid(0, -.02), 0, 0, -.0003), name='face'); digits(mid(0, -.02), .55 * H)
            continue
        plate(rect(w, h, .0005), .0001, 'gloss', 0x08161c, M, name='face')
        if show == 'radio': legend('88.5', h * .62, F, -w * .22, 0, 0x7dffe0); legend('FM ST', h * .26, F, w * .28, h * .2, 0x5fd8c0); legend('KEYS', h * .28, F, w * .28, -h * .2, 0x7dffe0)
        else: legend(show.upper(), h * .16, F, 0, h * .3, 0xdfe9f4); ribbon([[(-w * .3, -h * .3), (-w * .1, 0), (w * .1, -h * .05), (w * .3, h * .25)]], h * .02, F, 0x3ad0ff)


def screen(M, w, h, show, style='slim', body=('gloss', 0x0b0b0e), edge=None, thick=.011, frame_=.006, r=.006, foot=.05):
    """A housing for a live screen of w by h. style: 'slim' stands free like a tablet, on a foot; 'sunk' has a bevel falling to the glass, for
    a hole in a dash (bore the outline grown by frame_ first); 'cowl' adds a little roof over it. edge: colour of a metal line round it. Returns its plane."""
    n = q(2, 4, 8); O = np.asarray(rect(w + frame_ * 2, h + frame_ * 2, r + frame_ * .5, n)); I = np.asarray(rect(w, h, .0012, n))
    if style == 'sunk':
        ringband(M, [(grow(O, .002), -.004), (grow(O, .002), .0020), (grow(O, .0012), .0032), (grow(O, -.0006), .0030), (I, -.0004), (I, -.002)], *body, name='screen')
    else:
        ringband(M, [(grow(O, -.004), -thick), (O, -thick + .003), (O, .0006), (grow(O, -.0008), .0018), (grow(O, -.0018), .0020), (I, .0016), (I, -.0010)], *body, name='screen'); plate(ccw(grow(O, -.003)), .001, 'trim', 0x15161a, at(M, 0, 0, -thick), name='screen')
        if foot: box((0, -h * .20, -thick - foot / 2), (w * .34, h * .34, foot), 'trim', 0x15161a, r=.006, seg=q(1, 2, 3), M=M, name='screen')
    plate(ccw(I), .0004, 'gloss', 0x050608, at(M, 0, 0, -.0020), name='screen')
    if edge is not None: sweep(on(M, grow(O, .0004 if style != 'sunk' else .0022), .0004 if style != 'sunk' else .0030), circle(.0009, q(3, 4, 6)), 'metal', edge, closed=True, up=up_of(M), name='screen')
    if style == 'cowl':
        W = w / 2 + frame_ + .004; sec = lambda x, k: [(x, h / 2 + frame_ - .001, .002), (x, h / 2 + frame_ + .001, .030 * k, .001), (x, h / 2 + frame_ + .006, .030 * k, .002), (x, h / 2 + frame_ + .010, -.02, .01), (x, h / 2 + frame_ - .004, -.07)]
        G, _ = net([(-W, sec(-W, .35)), (-W * .8, sec(-W * .8, .95)), (0, sec(0, 1)), (W * .8, sec(W * .8, .95)), (W, sec(W, .35))], q(5, 11, 25)); grid(np.array([on(M, g) for g in G]), *(('trim', 0x202127)), name='screen')
    return glass(M, w, h, show=show)


def hood(M, outline, thick=.012, front=.07, back=.16, tuck=.02, slot='leather', col=HIDE, slope=.35, r=.004, stitch=None, name='hood', drop=.25):
    """A cowl over the instruments: a band that follows an open outline on their board, from its left foot over the top to its right
    foot, listed left to right. front: how far its lip stands out over the board, sliding back by slope for every metre it comes
    down; back: how far it runs to the windscreen, sinking by drop. arch(), visor() and twin() draw outlines for it. Returns the lip's points."""
    L = even(outline, 13) if S.LEVEL == 0 else dense(outline, q(1, .022, .007)); n = len(L); e = np.gradient(L, axis=0); e /= np.linalg.norm(e, axis=1)[:, None]; N = np.stack([-e[:, 1], e[:, 0]], 1); N = N if N[n // 2][1] > 0 else -N; top = L[:, 1].max(); f = front - (top - L[:, 1]) * slope
    row = lambda d, z, dy=0: np.concatenate([L + N * d - [0, dy], (f + z)[:, None] if np.ndim(z) == 0 and z > -.5 * front else np.broadcast_to(np.asarray(z), (n,))[:, None]], 1)
    k = q(1, 3, 6); nose = [row(thick / 2 - math.cos(a) * thick / 2, -r + math.sin(a) * r * 1.4) for a in np.linspace(0, PI, k * 2 + 1)]
    R = [row(0, np.full(n, .002)), row(0, -r - tuck)] + nose + [row(thick, -r - .012), row(thick, np.full(n, -back * .35), back * .35 * drop * .5), row(thick, np.full(n, -back), back * drop)]
    p = grid(np.array([on(M, r_) for r_ in R]), slot, col, name=name, smooth=60); towards(p, on(M, [(0, top + .5, .2)])[0], None)
    if stitch is not None:
        for d in (.0060, .0130): T = row(thick, -r - d); P = on(M, T); U = on(M, np.concatenate([T[:, :2] + N, T[:, 2:]], 1)) - P; m = q(2, 2, 4); thread(P[m:-m], U[m:-m], stitch)
    return on(M, row(0, 0))


def arch(w, h, square=2.6, foot=0.0):
    """Half round outline for hood(): w wide, h high; square 2 = an ellipse, more = flatter with tighter corners."""
    a = np.linspace(PI, 0, 41); c, s = np.cos(a), np.sin(a); return [(math.copysign(abs(x) ** (2 / square), x) * w / 2, foot + abs(y) ** (2 / square) * h) for x, y in zip(c, s)]


def twin(w, h, dip=.012, foot=0.0):
    """Two humps, one over each dial, for hood()."""
    return [(x * w / 2, foot + h * (1 - abs(x) ** 5) ** .5 - dip * math.exp(-(x / .16) ** 2)) for x in np.sin(np.linspace(-PI / 2, PI / 2, 61))]


def flatroof(w, h, lean=.012, r=.02, foot=0.0):
    """A straight roof with slanting sides for hood(): the visor of a modern car or a race car."""
    P = [(-w / 2, foot), (-w / 2 + lean, foot + h), (w / 2 - lean, foot + h), (w / 2, foot)]; a = rounded(P, [0, r, r, 0], 8); return list(a)


def telltales(M, names, gap=.012, size=.0075, col=0x3d4048, lit=()):
    """A row of warning lamps, asleep but for those in lit {name: colour}."""
    for i, n in enumerate(names): icon(n, size, M, (i - (len(names) - 1) / 2) * gap, 0, dict(lit).get(n, col), 'glow' if n in dict(lit) else 'trim')


# ------------------------------------------------------------------------------------------------ knobs, keys, switches

def knob(M, r, h, style='ribbed', col=0x24252a, cap=None, mark=WHITE, collar=ALU, turn=0.0):
    """A round control: 'ribbed' (soft barrel, polished cap), 'alu' (turned metal, knurled), 'pointer' (disc with a grip bar across), 'skirt' (old
    radio knob with a chrome middle), 'bakelite' (fluted), 'coin' (flat, for a small tuner). mark: colour of its white line, None without."""
    n = q(14, 30, 72); T = turned(M, -turn)
    if collar is not None: lathe([(r * 1.10, -.001), (r * 1.10, .0010), (r * 1.05, .0019), (r * .98, .0019)], n, 'metal', collar, M, name='knob')
    if style == 'ribbed':
        ridged(T, r, .0016, h - .0016, 44, 'trim', col, h=.045, name='knob'); lathe([(r * .975, h - .0018), (r * .965, h - .0006), (r * .92, h), (r * .86, h - .0002), (r * .82, h - .0010), (0, h - .0010)], n, *(cap or ('gloss', 0x101115)), T, name='knob')
    elif style == 'alu':
        ridged(T, r, .0016, h * .72, 60, 'metal', col if col != 0x24252a else ALU, h=.026, bev=.0004, name='knob'); lathe([(r * .985, h * .72), (r * .94, h * .76), (r * .92, h * .94), (r * .88, h), (r * .30, h - .0006), (0, h - .0009)], n, *(cap or ('metal', ALU)), T, name='knob')
    elif style == 'pointer':
        lathe([(r, .0010), (r, h * .30), (r * .97, h * .40), (r * .90, h * .44), (0, h * .46)], n, 'trim', col, T, name='knob'); o = rounded([(-r * .30, -r * .90), (r * .30, -r * .90), (r * .22, r * .93), (-r * .22, r * .93)], r * .16, q(1, 2, 4)); plate(o, h * .62, *(cap or ('trim', col + 0x080809)), at(T, 0, 0, h * .40), r=r * .09, seg=q(1, 2, 4), name='knob')
    elif style == 'skirt':
        lathe([(r, .0006), (r * .99, .0022), (r * .80, h * .42), (r * .70, h * .50), (r * .66, h * .90), (r * .62, h), (r * .50, h)], n, 'trim', col, T, name='knob'); ridged(T, r * .70, h * .48, h * .94, 32, 'trim', col, h=.05, name='knob'); lathe([(r * .52, h - .0004), (r * .50, h + .0010), (r * .30, h + .0016), (0, h + .0018)], n, *(cap or ('metal', ALU)), T, name='knob')
    elif style == 'bakelite':
        lathe([(r * .92, .0008), (r, h * .25), (r * .94, h * .82), (r * .78, h * .97), (r * .5, h), (0, h * .99)], q(16, 32, 96), 'gloss', col, T, shape=(lambda a: 1 + .035 * math.cos(a * 8)) if S.LEVEL else None, smooth=60, name='knob')
    else: lathe([(r, .0006), (r, h * .7), (r * .95, h), (r * .80, h), (r * .76, h * .86), (0, h * .86)], n, 'metal', col if col != 0x24252a else SATIN, T, name='knob')
    if mark is not None:
        z = {'pointer': h * 1.02 + .0001, 'skirt': h * .43, 'bakelite': h * .97}.get(style, h if style != 'coin' else h * .87); y = r * (.52 if style in ('ribbed', 'alu', 'coin', 'pointer') else .86); bar(at(T, 0, 0, z + .0003), 0, y, max(.0008, r * .07), r * .42, mark)


def keys(M, names, w, h, gap=.0016, cols=None, high=.0028, col=KEY, slot='trim', ink=WHITE, lamps=(), lamp=AMBER, size=None, r=.0014, dish=True):
    """Rows of push buttons. names: icons by name, any other word is printed, None leaves a gap in the row; '' is a blank key.
    lamps: numbers of the keys whose little lamp is on; every key has one if lamps is not None."""
    cols = cols or len(names); rows = -(-len(names) // cols)
    for i, k in enumerate(names):
        if k is None: continue
        x, y = (i % cols - (cols - 1) / 2) * (w + gap), ((rows - 1) / 2 - i // cols) * (h + gap); K = tipped(at(M, x, y, 0), 0)
        o = rect(w, h, r, q(1, 2, 4)); plate(o, high, slot, col, K, r=.0006 if S.LEVEL else 0, seg=q(1, 1, 3), name='key'); F = at(K, 0, 0, high + .0002); s = size or min(w, h) * .56; dy = h * .10 if lamps is not None else 0
        if k in ICON: icon(k, s, F, 0, dy, ink)
        elif k: legend(k, min(s, w * 1.25 / max(2, len(k))) * .86, F, 0, dy, ink)
        if lamps is not None and S.LEVEL: bar(F, 0, -h * .34, w * .34, max(.0006, h * .055), lamp if i in lamps else 0x3a3d45, 'glow' if i in lamps else 'trim')


def rocker(M, w, h, up='plus', down='minus', col=KEY, ink=WHITE, slot='trim'):
    """A two-way key that tips about its middle."""
    a = .11
    for s, k in ((1, up), (-1, down)): T = tipped(at(M, 0, s * h * .25, .0012), -s * a); plate(rect(w, h * .5, .0012), .0030, slot, col, at(T, 0, 0, -.0010), r=.0006, seg=q(1, 1, 3), name='key'); icon(k, min(w, h * .5) * .52, at(T, 0, 0, .0023), 0, 0, ink) if k in ICON else legend(k, h * .16, at(T, 0, 0, .0023), 0, 0, ink)


def toggle(M, up=True, size=1.0, col=ALU, guard=None, label=None, ink=WHITE, plate_=True):
    """A bat-handled switch on its nut; guard: colour of the hoop beside it, or 'flip' for a red safety cover standing open."""
    n = q(10, 18, 36); s = size
    if plate_: lathe([(.0078 * s, 0), (.0078 * s, .0009), (.0072 * s, .0013), (0, .0013)], n, 'metal', DARK, M, name='toggle')
    lathe([(.0056 * s, .0012), (.0056 * s, .0030 * s), (.0050 * s, .0036 * s), (.0034 * s, .0036 * s)], 12 if S.LEVEL else 6, 'metal', 0x8d939d, M, shape=lambda a: 1 / math.cos((a + PI / 6) % (PI / 3) - PI / 6) * .92, smooth=15, name='toggle'); lathe([(.0034 * s, .0034 * s), (.0033 * s, .0060 * s), (.0026 * s, .0066 * s)], n, 'metal', SATIN, M, name='toggle')
    T = tipped(at(M, 0, 0, .0045 * s), -.42 if up else .42); lathe([(.0016 * s, 0), (.0017 * s, .005 * s), (.0026 * s, .0125 * s), (.0027 * s, .0150 * s), (.0021 * s, .0168 * s), (.0, .0174 * s)], n, 'metal', col, T, name='toggle')
    if guard == 'flip': C = tipped(at(M, 0, .0100 * s, .0015), -1.15); plate(rect(.0145 * s, .0260 * s, .003 * s, y=.013 * s), .0070 * s, 'trim', 0xd01a1a, C, r=.0016 * s, seg=q(1, 2, 3), name='toggle')
    elif guard is not None:
        for x in (-.0105 * s, .0105 * s): tube(on(M, [(x, -.012 * s, 0), (x, -.011 * s, .012 * s), (x, -.006 * s, .0175 * s), (x, .006 * s, .0175 * s), (x, .011 * s, .012 * s), (x, .012 * s, 0)]), .0014 * s, 'metal', guard, n=q(4, 6, 10), name='toggle')
    if label: (icon(label, .0075 * s, at(M, 0, 0, .0003), 0, -.0145 * s, ink) if label in ICON else legend(label, .0042 * s, at(M, 0, 0, .0003), 0, -.0145 * s, ink))


def startbutton(M, r=.0145, col=0xc4101c, words=('ENGINE', 'START'), ring_=ALU, halo=0xff3a30):
    """The round start button with its bright collar and a ring of light."""
    n = q(16, 32, 72); lathe([(r * 1.26, -.002), (r * 1.26, .0016), (r * 1.20, .0032), (r * 1.10, .0036), (r * 1.05, .0028), (r * 1.04, .0004)], n, 'metal', ring_, M, name='start'); lathe([(r * 1.045, .0012), (r * .985, .0012)], n, 'glow', halo, M, name='start')
    lathe([(r * .985, -.001), (r * .985, .0034), (r * .95, .0044), (r * .88, .0047), (r * .55, .0042), (0, .0040)], n, 'gloss', col, M, name='start'); F = at(M, 0, 0, .0049)
    legend(words[0], r * .30, F, 0, r * .26, res=q(1, 1, 3)); legend(words[1], r * .42, F, 0, -r * .20, res=q(1, 1, 3), fat=.01)


def ignition(M, tag=0x17424b, stitch=0x35dccb):
    """A key in its lock, with a black head, a ring and a leather tag hanging from it."""
    n = q(12, 24, 48); lathe([(.0155, -.004), (.0155, .0012), (.0145, .0024), (.0125, .0026), (.0110, .0012), (.0105, -.002)], n, 'metal', DARK, M, name='lock'); lathe([(.0108, .0002), (.0104, .0012), (0, .0012)], n, 'metal', ALU, M, name='lock'); T = turned(at(M, 0, 0, .0012), -.62)
    if S.LEVEL: [legend(s, .0032, at(M, 0, 0, .0027), .0135 * math.sin(a), .0135 * math.cos(a), WHITE) for s, a in (('0', -.9), ('I', -.3), ('II', .3), ('III', .95))]
    box((0, 0, .003), (.0022, .0072, .009), 'metal', ALU, r=.0004, seg=1, M=T, name='key'); K = T @ Matrix.Translation((0, 0, .0070)) @ Matrix.Rotation(PI / 2, 4, 'Y') @ Matrix.Rotation(PI / 2, 4, 'Z')
    plate(rounded([(-.0075, 0), (.0075, 0), (.0125, .010), (.0110, .0225), (-.0110, .0225), (-.0125, .010)], .005, q(1, 3, 6)), .0062, 'trim', 0x15161a, at(K, 0, 0, -.0031), r=.0016, seg=q(1, 2, 3), holes=[disc(.0026, 16, 0, .0175)], name='key')
    c = Vector(on(K, [(0, .0185, 0)])[0]); a = np.linspace(0, TAU, q(10, 20, 40), endpoint=False); side = up_of(K) * .3; P = [c + Vector((0, -.0085, 0)) + Vector((side[0], 0, side[2])).normalized() * math.sin(t) * .0095 + Vector((0, 1, 0)) * math.cos(t) * .0095 for t in a]; tube(P, .0008, 'metal', ALU, n=q(4, 5, 8), closed=True, name='key')
    if tag is not None:
        L = frame(c + Vector((0, -.0170, 0)), (-1, 0, 0), (0, 1, -.10)); o = rounded([(-.0085, -.040), (.0085, -.040), (.0095, -.008), (.0050, 0), (-.0050, 0), (-.0095, -.008)], .004, q(1, 3, 5)); plate(ccw(o), .0026, 'leather', tag, at(L, 0, 0, -.0013), r=.0008, name='tag'); i = on(L, np.concatenate([grow(ccw(o), -.0018), grow(ccw(o), -.0018)[:1]]), .0014); thread(dense(i, .002), up_of(L), stitch, gap=.0030, ln=.0019, r=.0004)


# ------------------------------------------------------------------------------------------------ radio, climate, glovebox

def radio_glass(M, w=.178, h=.050, z=.006, style='cassette'):
    """Where radio() with the same arguments has its live display: for a GAME dict that must be ready before anything is built."""
    if style == 'classic': dw, dh = w - .082, h * .40; return glass(at(M, 0, h * .16, z + .0012), dw - .003, min(dh - .002, (dw - .003) * 72 / 256), show='radio')
    return glass(at(M, -w / 2 + .0640, h / 2 - .0157, z + .0018), .0620, .0620 * 72 / 256, show='radio')


def radio(M, w=.178, h=.050, style='cassette', body=0x1b1d22, ink=WHITE, glow_=0x7dffe0, name_='WAVELINE', sub='FULL LOGIC', knob_=None, z=.006):
    """A sound system from the years of the car. 'cassette': a separate unit with a tape slot, a digital display, preset keys and a knob;
    'classic': a chrome-edged tuner with two big knobs, a lit scale and five push keys; 'cd': a disc slot. Its display is a live
    picture (show 'radio'): the plane is returned. M is the middle of its face, z how far the face stands out."""
    n = q(1, 2, 4); O = rect(w, h, .0032, n); plate(O, .010, 'trim', body, at(M, 0, 0, z - .010), r=.0014, seg=q(1, 2, 3), name='radio'); F = at(M, 0, 0, z); L = w / 2
    ringband(M, [(grow(O, .0002), -.004), (grow(O, .0002), z - .0048), (grow(O, .0022), z - .0036), (grow(O, .0034), z - .0040), (grow(O, .0036), -.004)], 'trim', 0x0f1013, name='radio')
    if style == 'classic':
        ringband(F, [(grow(O, -.0004), -.0022), (grow(O, .0004), .0004), (grow(O, -.0010), .0016), (grow(O, -.0026), .0012), (grow(O, -.0030), .0002)], 'metal', ALU, name='radio'); dw, dh = w - .082, h * .40
        for s in (-1, 1): K = at(F, s * (L - .0205), 0, 0); lathe([(.0165, 0), (.0160, .0012), (.0130, .0016)], q(14, 28, 60), 'metal', DARK, K, name='knob'); knob(K, .0118, .0150, 'skirt', 0x15161a, collar=None, turn=.5 * s)
        D = at(F, 0, h * .16, 0); plate(rect(dw, dh, .0016), .0010, 'gloss', 0x07100f, at(D, 0, 0, -.0004), r=.0003, name='display'); ringband(D, [(grow(rect(dw, dh, .0016), 0), .0002), (grow(rect(dw, dh, .0016), .0008), .0014), (grow(rect(dw, dh, .0016), .0018), .0004)], 'metal', ALU, name='display')
        keys(at(F, 0, -h * .27, -.0002), [''] * 5, dw / 5 - .0014, h * .23, .0014, high=.0036, col=0xc9ccd2, slot='metal', lamps=None, r=.0010); return radio_glass(M, w, h, z, style)
    kx = -L + .0165; K = at(F, kx, -.0005, 0); knob(K, .0098, .0135, knob_ or 'alu', collar=DARK, turn=-.7)
    if S.LEVEL:
        lathe([(.0121, .0002), (.0113, .0002)], q(14, 28, 60), 'glow', glow_, K, name='radio'); legend('VOL', .0032, F, kx, -h * .5 + .0052, ink)
    dw, dh = .0620, .0194; dx, dy = -L + .0330 + dw / 2, h / 2 - .0060 - dh / 2; D = at(F, dx, dy, 0); plate(rect(dw + .0050, dh + .0034, .0016), .0008, 'gloss', 0x050a0b, at(D, 0, 0, -.0002), r=.0003, name='display'); live = radio_glass(M, w, h, z, style)
    sx0, sx1 = dx + dw / 2 + .0070, L - .0075; sw = sx1 - sx0; sx = (sx0 + sx1) / 2; sh = .0132 if style == 'cassette' else .0042; sy = h / 2 - .0060 - sh / 2 if style == 'cassette' else h / 2 - .0110
    Q = at(F, sx, sy, 0); s_ = rect(sw, sh, .0016, n)
    if style == 'cassette':  # a sprung flap a little way inside its frame, the tape's window and ridges on it
        ringband(Q, [(grow(s_, .0014), .0001), (grow(s_, .0010), .0008), (grow(s_, .0002), .0006), (s_, .0001)], 'trim', 0x32353c, name='radio'); plate(grow(s_, .0001), .0004, 'gloss', 0x050607, at(Q, 0, 0, .0001), r=0, name='slot'); T = tipped(at(Q, 0, .0004, .0005), -.05); plate(rect(sw - .0024, sh - .0030, .0010), .0009, 'trim', 0x26282e, T, r=.0004, seg=q(1, 1, 2), name='slot')
        for i in range(q(0, 3, 5)): box((0, -.0036 + i * .0014, .0010), (sw * .40, .0005, .0004), 'trim', 0x101114, r=0, M=T, name='slot')
        icon('play', .0040, at(T, 0, 0, .0011), sw * .36, 0, ink); icon('play', .0040, turned(at(T, -sw * .36, 0, .0011), PI), 0, 0, ink); y2 = sy - sh / 2 - .0066
    else: plate(s_, .0004, 'gloss', 0x020203, at(Q, 0, 0, .0001), r=0, name='slot'); ringband(Q, [(grow(s_, .0012), .0001), (grow(s_, .0008), .0007), (s_, .0002)], 'trim', 0x32353c, name='radio'); legend('COMPACT DIGITAL', .0030, F, sx, sy - .0052, DIM, 'trim'); y2 = sy - .0125
    ks = .0104; keys(at(F, sx0 + sw * .28, y2, 0), ['prev', 'play', 'next'], sw * .56 / 3 - .0012, .0072, .0012, high=.0016, lamps=None, size=.0040, r=.0008); keys(at(F, sx0 + sw * .82, y2, 0), ['eject'], sw * .30, .0072, high=.0016, lamps=None, size=.0044, r=.0008)
    ky = -h / 2 + .0098; x0 = dx - dw / 2 - .0024; m = 6; kw = (sx1 - x0 - .0230) / m - .0012; keys(at(F, x0 + (kw + .0012) * m / 2 - .0006, ky, 0), [str(i + 1) for i in range(m)], kw, .0088, .0012, high=.0020, lamps=None, size=.0052, r=.0009); K = at(F, sx1 - .0085, ky + .0004, 0); knob(K, .0058, .0080, 'alu', collar=None, turn=.5)
    if S.LEVEL:
        legend(name_, .0038, F, x0 + .0005, ky + .0082, ink, 'trim', align='LEFT', fat=.02, space=1.25); legend(sub, .0026, F, x0 + dw * .98, ky + .0082, DIM, 'trim', align='RIGHT')
        for s in (-1, 1): [plate(disc(.0011, 10), .0003, 'trim', 0x030304, at(F, s * (L - .0032), y), name='radio') for y in (-h * .30, h * .30)]
    return live


def climate(M, w=.176, h=.062, style='knobs', body=0x1b1d22, ink=WHITE, warm=0xff5a3a, cold=0x4fb4ff, lamps=(0,), r=None, z=.004, panel=True, ring_=DARK):
    """Heating and air. 'knobs': three round ones (temperature, fan, where to) with printed scales and keys between; 'sliders': two levers in
    long slots over a row of keys; 'digital': rockers either side of a dark display (show 'hvac', returned); 'pods': three free-standing drums."""
    n = q(1, 2, 4); F = at(M, 0, 0, z)
    if panel: plate(rect(w, h, .005, n), .010, 'trim', body, at(M, 0, 0, z - .010), r=.0014, seg=q(1, 2, 3), name='climate')
    if style in ('knobs', 'pods'):
        r = r or min(h * .255, w * .098); step = w / 3 if style == 'knobs' else w * .345
        for i, x in enumerate((-step, 0, step)):
            K = at(F, x, h * .035, 0)
            if style == 'pods': lathe([(r * 1.5, -.012), (r * 1.52, .004), (r * 1.45, .0085), (r * 1.30, .0095), (r * 1.24, .0080)], q(16, 32, 72), 'metal', ring_, K, name='climate'); K = at(K, 0, 0, .0080)
            else: lathe([(r * 1.17, -.0002), (r * 1.16, .0008), (r * 1.08, .0012)], q(16, 32, 72), 'gloss', 0x0b0c0e, K, name='climate')
            knob(K, r, r * .82, 'pointer', 0x26282e, collar=ring_, turn=(-.75, .55, 0)[i]); G = at(K, 0, 0, .0004) if style == 'knobs' else at(K, 0, 0, .0006); R = r * 1.42 if style == 'knobs' else r * 1.13
            if style == 'knobs':
                if i == 0:
                    for k in range(13): t = k / 12; a = math.radians(225 - 270 * t); c = [int(((cold >> s) & 255) * (1 - t) + ((warm >> s) & 255) * t) for s in (16, 8, 0)]; bar(turned(at(G, math.cos(a) * R, math.sin(a) * R), a), 0, 0, r * .22, r * (.07 + .11 * abs(t - .5) * 2), (c[0] << 16) | (c[1] << 8) | c[2])
                elif i == 1: [legend(str(k), r * .36, G, math.cos(a) * R * 1.02, math.sin(a) * R * 1.02, ink) for k, a in ((k, math.radians(225 - 270 * k / 4)) for k in range(5))]
                else: [icon(k, r * .54, G, math.cos(a) * R * 1.03, math.sin(a) * R * 1.03, ink, w=.11) for k, a in zip(('feet', 'face', 'defrost'), (math.radians(196), math.radians(90), math.radians(-16)))]
        y = -h * .5 + .0065
        if style == 'knobs' and S.LEVEL: icon('temp', .0066, F, -step, y - .0005, ink); icon('fan', .0066, F, 0, y - .0005, ink)
        if style == 'knobs': [keys(at(F, x, -h * .33, 0), k, step * .30, h * .19, high=.0018, lamps=tuple(j for j in range(1) if i in lamps), size=.0072) for i, (x, k) in enumerate(((-step / 2, ['snow']), (step / 2, ['recirc'])))]
    elif style == 'sliders':
        for i, y in enumerate((h * .30, h * .06)):
            plate(rect(w * .70, .0032, .0016, n), .0004, 'gloss', 0x030304, at(F, w * .02, y), r=0, name='slot'); x = w * (.02 + (.16, -.20)[i]); box((x, y, .0045), (.0052, .0100, .0090), 'trim', 0x2b2e35, r=.0012, seg=q(1, 2, 3), M=F, name='slider'); bar(at(F, 0, 0, .0092), x, y, .0008, .0070, ink)
            if i == 0: [bar(F, w * (.02 - .35 + .70 * (k + .5) / 14), y + .0050, w * .70 / 14, .0011, cold if k < 7 else warm) for k in range(14)]
            else: [bar(F, w * (.02 - .32 + .64 * k / 4), y + .0050, .0006, .0018, ink) for k in range(5)]
            icon('snow' if i == 0 else 'fan', .0066, F, -w * .42, y, ink); icon('temp' if i == 0 else 'power', .0066, F, w * .44, y, ink)
        keys(at(F, 0, -h * .27, 0), ['face', 'feet', 'defrost', 'recirc', 'snow'], w * .84 / 5 - .0016, h * .26, high=.0030, lamps=lamps, size=.0070)
    else:
        dw, dh = w * .52, h * .52; D = at(F, 0, h * .16, 0); plate(rect(dw + .004, dh + .003, .0016), .0006, 'gloss', 0x050608, D, r=.0002, name='display')
        for s in (-1, 1): rocker(at(F, s * w * .37, h * .16, 0), w * .13, dh, 'plus', 'minus')
        keys(at(F, 0, -h * .32, 0), ['heat', 'defrost', 'fan', 'rear', 'recirc', 'heat'], w * .92 / 6 - .0016, h * .24, high=.0022, lamps=lamps, size=.0066); return glass(at(D, 0, 0, .0018), dw, dh, show='hvac')


def shutline(sheet, near_, col=INK, r=.0011, deep=.006):
    """Fold in and darken the edges of a cut (see lid) that pass near_(point)."""
    for loop, closed in sheet.rims(near_): lip(loop, sheet, deep, 'trim', 0x050506, roll=.0011, closed=closed); tube([(c - sheet.normal(c) * r * .25)[:] for c in straighten(loop, closed=closed)], r, 'trim', col, n=q(3, 4, 5), closed=closed, name='gap')


def lid(sheet, outline, view, slot='soft', col=HIDE, lift=.0008, name='lid', where=None):
    """Cut a lid (glovebox, airbag, ashtray) out of a sheet and put it back with a shut line round it. outline in the view's
    u, v; where(point): which part of the sheet may be cut (for one that lies in layers)."""
    L = np.asarray(ccw(outline), float); piece = sheet.cut(L, view, where=where); big = grow(L, .003); small = grow(L, -.003)
    if piece[1]: sheet.patch(piece, slot, col, lift=lift, name=name); near_ = lambda c: (not where or where(c)) and inside(big, view.uv(c)) and not inside(small, view.uv(c)); shutline(sheet, near_)
    return piece


def latch(M, style='paddle', w=.07, h=.022, col=SATIN, lock=True, dish=0x0b0c0e):
    """The handle of a glovebox: 'paddle' (a flap in a dish), 'push' (a round chrome button), 'pull' (a bar standing off)."""
    n = q(1, 3, 5)
    if style == 'push': lathe([(.0150, -.002), (.0150, .0014), (.0140, .0026), (.0122, .0026), (.0116, .0010)], q(14, 28, 60), 'metal', col, M, name='latch'); lathe([(.0114, .0002), (.0112, .0030), (.0100, .0040), (0, .0046)], q(14, 28, 60), 'metal', col, M, name='latch'); F = at(M, 0, 0, .0047)
    elif style == 'pull': sweep(on(M, spline([(-w / 2, 0, -.002), (-w * .44, 0, .009), (0, 0, .012), (w * .44, 0, .009), (w / 2, 0, -.002)], q(2, 4, 8))), rounded([(-.0024, -h * .22), (.0024, -h * .22), (.0024, h * .22), (-.0024, h * .22)], .0014, n), 'metal', col, up=np.array(Matrix(M).to_3x3().col[0]) * 0 + up_of(M), name='latch'); return
    else:
        plate(rect(w + .008, h + .008, .005, n), .0024, 'trim', dish, at(M, 0, 0, -.0014), r=.0009, name='latch'); T = tipped(at(M, 0, 0, .0004), .06); plate(rect(w, h, .0035, n), .0030, 'metal', col, T, r=.0011, seg=q(1, 2, 4), name='latch'); F = at(T, w * .30, 0, .0031)
        if S.LEVEL: bar(at(T, 0, 0, .0031), -w * .12, -h * .30, w * .5, .0007, 0x3a3c43, 'trim')
    if lock and S.LEVEL: lathe([(.0062, 0), (.0058, .0007), (.0050, .0003), (0, .0001)], q(10, 20, 36), 'metal', 0x858b95, F, name='latch'); bar(at(F, 0, 0, .0004), 0, 0, .0010, .0052, 0x08080a, 'trim')


def ashtray(M, w=.075, h=.034, body=0x1b1d22, name='tray'):
    """A little lidded tray with a ribbed pull, and the lighter beside it."""
    plate(rect(w, h, .003), .0050, 'trim', body, M, r=.0012, seg=q(1, 2, 3), name=name)
    for i in range(q(0, 3, 5)): box((0, -h * .28 + i * .0018, .0052), (w * .38, .0008, .0010), 'trim', 0x0d0e11, r=0, M=M, name=name)
    K = at(M, w / 2 + .019, 0, 0); lathe([(.0125, -.002), (.0125, .0022), (.0115, .0034), (.0102, .0030)], q(14, 26, 48), 'metal', DARK, K, name=name); lathe([(.0100, .0010), (.0098, .0060), (.0085, .0074), (0, .0070)], q(14, 26, 48), 'trim', 0x101115, K, name=name); legend('12V', .0050, at(K, 0, 0, .0073), 0, 0, DIM, 'trim')


def ambient(P, col, r=.0010, slot='glow'):
    """A line of light along a path."""
    return tube(even(P, q(8, 24, 70)), r, slot, col, n=q(4, 5, 6), name='ambient')


def pad_quilt(sheet, view, outline, step, col, lift=.0004):
    """Diamond stitching over part of a sheet."""
    L = np.asarray(outline, float); lo, hi = L.min(0), L.max(0); d = hi - lo
    for s in (1, -1):
        for c in np.arange(-(d[1]), d[0] + d[1], step):
            P = [(lo[0] + c + t * s if s > 0 else lo[0] + c + d[1] - t, lo[1] + t) for t in np.linspace(0, d[1], 24)]; P = [p for p in P if inside(L, p)]
            if len(P) > 4: W, N = lay(sheet, P, view, lift); thread(W, N, col, gap=.0055)


# ------------------------------------------------------------------------------------------------ the column

def wheel_frame(p=None, rake=None):
    """The steering wheel's own frame in the car: x to the driver's right, y up the wheel, z towards the driver."""
    r = S.RAKE if rake is None else rake; return Matrix.Translation(p or S.WHEEL) @ Matrix(((-1, 0, 0, 0), (0, math.cos(r), math.sin(r), 0), (0, math.sin(r), -math.cos(r), 0), (0, 0, 0, 1)))


def column(col=SOFT, stalks=('light', 'wiper'), tip=SATIN, key_side=None, long=.150, tag=0x17424b, stitch=0x35dccb, deep=.17, low=1.0, round_=False, style='modern'):
    """The shroud round the steering column and what sticks out of it. stalks: any of light (left), wiper (right), cruise (left, short), drive
    (right: a gear lever on the column). style: 'modern' (sculpted arms with a flat end), 'classic' (thin chrome rods with a black end),
    'cone' (round arms growing towards a ribbed end, as in the nineties). key_side 1: an ignition lock with its key on the right."""
    C = wheel_frame(); sq = lambda k: lambda a: 1 / (abs(math.cos(a)) ** k + abs(math.sin(a)) ** k) ** (1 / k); n = q(16, 32, 64)
    p = lathe([(.064, -deep), (.052, -.110), (.0512, -.091), (.0505, -.075), (.049, -.052), (.044, -.044), (.030, -.040)], n, 'soft', col, shape=sq(2.0 if round_ else 3.0), name='shroud', smooth=50); top = p.V[:, 1] > 0
    p.V[top, 1] *= np.interp(p.V[top, 2], [-.110, -.091, -.075, -.052, -.044], [.22, .36, .46, .58, .66]) * low; p.move(C @ Matrix.Translation((0, -.004, 0)) @ Matrix.Diagonal((1.12, .86, 1, 1)))  # its back ducks under the dials
    lathe([(.0285, -.040), (.0280, -.033), (.022, -.033)], n, 'metal', DARK, C, name='shroud')
    if S.LEVEL:  # the seam where its halves meet, two screws below
        for sx in (-1, 1): crease(on(C, [(sx * .0560, -.004, -.050), (sx * .0575, -.004, -.075), (sx * .0590, -.004, -.110), (sx * .070, -.004, -.165)]), .0009); screw(C @ place((sx * .022, -.0470, -.088), rx=PI / 2))
    z3 = Vector((0, 0, 1))
    for kind in stalks:
        sg = 1 if kind in ('wiper', 'drive') else -1; y = -.034 if kind == 'cruise' else .002; L = long * (.65 if kind == 'cruise' else 1.0); big = kind != 'cruise'; k = 1 if big else .72; icons = {'light': ('blinkl', 'high', 'fog'), 'wiper': ('wipe', 'rear', 'fan'), 'cruise': ('cruise',), 'drive': ()}[kind]
        e = Vector((sg * (.046 + L), y + (.007 if big else -.008), -.047 if big else -.058)); path = spline([(sg * .040, y, -.074), (sg * .070, y + .003, -.074), (sg * (.046 + L * .6), y + (.005 if big else -.004), -.061 if big else -.066), e[:]], q(2, 4, 8)); d = (e - Vector(path[-3])).normalized()
        if style == 'classic':
            tube(on(C, path), .0032 * k, 'metal', ALU, n=q(5, 8, 14), name='stalk'); X = C @ frame(e, z3.cross(d), d.cross(z3.cross(d)) * -1); X = X if (X.to_3x3() @ Vector((0, 0, 1))).dot((C.to_3x3() @ d)) > 0 else C @ frame(e, z3.cross(d) * -1, d.cross(z3.cross(d)) * -1)
            lathe([(.0034 * k, -.016), (.0052 * k, -.013), (.0064 * k, -.002), (.0060 * k, .003), (.0040 * k, .0055), (0, .0062)], q(10, 18, 36), 'trim', 0x101115, X, name='stalk'); continue
        X = C @ frame(e, d, z3.cross(d)); F0 = X if sg > 0 else X @ Matrix.Rotation(PI, 4, 'Z')
        if style == 'cone':
            R = np.array([.0052, .0054, .0066, .0084, .0096]) * k; m = len(path); rr = np.interp(np.linspace(0, 1, m), [0, .25, .5, .8, 1], R); tube(on(C, path), lambda t: float(np.interp(t, np.linspace(0, 1, m), rr)), 'trim', 0x202227, n=q(6, 12, 24), name='stalk')
            Z = C @ frame(e, z3.cross(d), d.cross(z3.cross(d))); Z = Z if (Z.to_3x3() @ z3).dot(C.to_3x3() @ d) > 0 else Z @ Matrix.Rotation(PI, 4, 'X'); lathe([(.0096 * k, -.002), (.0099 * k, .0005), (.0099 * k, .0020), (.0090 * k, .0026)], q(10, 20, 40), 'trim', 0x15161a, Z, name='stalk'); ridged(Z, .0104 * k, .0030, .0155, 26, 'trim', 0x26282e, h=.06, name='stalk'); lathe([(.0101 * k, .0155), (.0094 * k, .0176), (.0078 * k, .0184), (0, .0186)], q(10, 20, 40), 'trim', 0x202227, Z, name='stalk')
            for i, nme in enumerate(icons): icon(nme, .0078 * k, at(F0, 0, 0, .0097 * k), (-.014 - i * .0125) * (1 if sg > 0 else -1), .0002)
            continue
        prof = rounded([(-.0095, -.0080), (.0095, -.0080), (.0085, .0050), (-.0085, .0050)], .003, q(1, 2, 4)); sweep(on(C, path), prof, 'trim', 0x222329, up=np.array(C.to_3x3().col[2]), scale=lambda t: ((.62 + .62 * float(ease(t * 1.5 - .25))) * k,) * 2, name='stalk')
        o = rounded([(-.0010, -.0112 * k), (.0090 * k, -.0100 * k), (.0130 * k, -.002), (.0100 * k, .0100 * k), (-.0010, .0112 * k)], .002, q(1, 2, 4)); plate(o, .0165 * k, 'metal' if big else 'trim', tip if big else 0x2c2e35, at(X, 0, 0, -.0095 * k), r=.0022, seg=q(1, 2, 4), name='stalk')
        for i, nme in enumerate(icons[:2]): icon(nme, .0088 * k, at(F0, 0, 0, .0080 * k), (-.0330 * k - i * .0135) if sg > 0 else (.0330 * k + i * .0135), .0002)
    if key_side: ignition(C @ Matrix.Translation((key_side * .0600, -.016, -.076)) @ Matrix.Rotation(key_side * .55, 4, 'Y') @ Matrix.Rotation(.25, 4, 'X'), tag, stitch)


# ------------------------------------------------------------------------------------------------ steering wheels
# In the wheel's own frame: x to the driver's right, y up the wheel, z towards the driver, the rim's middle line at z = 0.
# Angles run clockwise for the driver from the top. A car's wheel() puts these together; the game turns the lot.

class Rim:
    """The rim's path and skin. r: radius of its middle line; tube: half its thickness; sq: 2 is round, 2.5 and more squarer; flat: 0, or where the flat
    foot lies as a share of r (.77 to .9). These four go into GAME['rim'] (game()), by which the hands are placed. grip: how much thicker it is
    where the hands hold it; thumb: depth of the thumb rests at ten and two; gap: half the angle left open at the top (a yoke), in radians."""

    def __init__(s, r=.178, tube=.0166, sq=2.0, flat=0.0, grip=.13, thumb=1.0, gap=0.0):
        s.r, s.tube, s.sq, s.flat, s.grip, s.thumb, s.gap = r, tube, sq, flat, grip, thumb, gap; s.soft = .00012

    def game(s): return dict(r=s.r, tube=s.tube, sq=s.sq, flat=s.flat)

    def out(s, th):
        """The middle line at an angle: x, y. The flat foot runs into the round softly."""
        a, c = math.sin(th), math.cos(th); k = (abs(a) ** s.sq + abs(c) ** s.sq) ** (-1 / s.sq); x, y = s.r * a * k, s.r * c * k
        if s.flat: f = -s.r * s.flat; y = (y + f + math.sqrt((y - f) ** 2 + s.soft)) / 2
        return x, y

    def skin(s, th, a, lift=0.0):
        """A point of the rim's surface: a = 0 outwards, a quarter turn towards the driver."""
        x, y = s.out(th); xa, ya = s.out(th - .002); xb, yb = s.out(th + .002); l = math.hypot(xb - xa, yb - ya); nx, ny = -(yb - ya) / l, (xb - xa) / l
        phi = abs(math.atan2(math.sin(th), math.cos(th))); palm = math.exp(-((phi - 1.45) / .50) ** 2); thumb = s.thumb * math.exp(-((phi - 1.02) / .15) ** 2); r = s.tube * (1 - .4 * s.grip + s.grip * palm) + lift
        u = math.cos(a) * r - .0050 * thumb * (1 - math.cos(a)) * .5; v = math.sin(a) * r * (1.0 + .4 * s.grip * palm); return x + nx * u, y + ny * u, v

    def _angles(s, d0, d1): n = max(1, int(math.ceil(q(60, 112, 400) * (d1 - d0) / 360))); return np.radians(np.linspace(d0, d1, n + 1))

    def zone(s, d0, d1, kind, col):
        """The skin from one angle to another (degrees): 'leather', 'punched' leather, 'suede', 'carbon', 'wood', 'soft', 'gloss'."""
        th = s._angles(d0, d1); C = np.array([(*s.out(t), 0) for t in th]); slot = {'punched': 'leather', 'suede': 'soft', 'wood': 'gloss'}.get(kind, kind)
        if kind == 'punched' and S.LEVEL == 2:
            m = 26; a0, a1 = math.radians(-24), math.radians(206); A = np.linspace(a0, a1, m + 1); G = np.array([[s.skin(t, a) for a in A] for t in th]); i, j = np.meshgrid(np.arange(len(th) - 1), np.arange(m), indexing='ij')
            mask = ((i + j) % 2 == 0) & (j > 0) & (j < m - 1) & (i > 0) & (i < len(th) - 2) & ~np.isin(j, (17, 18)); perforated(G, mask, .00072, .0010, 'leather', col, C[:-1, None, :], name='rim', smooth=42)
            B = np.linspace(a1 - .02, a0 + TAU + .02, 9); t4 = np.unique(np.concatenate([th[::4], th[-1:]])); p = grid(np.array([[s.skin(t, a) for a in B] for t in t4]), 'leather', col, name='rimback', smooth=70); outward_ring(p, np.array([[s.skin(t, a) for a in np.linspace(0, TAU, 8, endpoint=False)] for t in t4])); return
        m = q(8, 12, 26); G = np.array([[s.skin(t, a) for a in np.linspace(0, TAU, m, endpoint=False)] for t in th]); ink = col
        if kind == 'wood' and S.LEVEL:  # grain: long streaks round the rim
            base = lin(col); g = np.array([[.80 + .34 * (math.sin(j * 2.4 + 1.7 * math.sin(t * 2.1 + j)) * .5 + .5) * (.75 + .25 * math.sin(t * 31 + j * 5)) for j in range(m)] for t in th]); ink = (base[None, None, :] * g[:, :, None]).reshape(-1, 3)
        p = Part(G.reshape(-1, 3), [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(len(th) - 1) for j in range(m)], slot, ink, name='rim', smooth=70); return outward_ring(p, G)

    def cover(s, zones, stitch=None, style='cross', cuts=True, inner=2.58):
        """Dress the rim. zones: [(from, to, kind, colour), ...] in degrees from the top down one side; the other side is its mirror image.
        stitch: colour of the thread along the inside: 'cross', 'straight' or 'wrap' (a thong wound round). cuts: seams where zones meet."""
        lo = math.degrees(s.gap)
        for d0, d1, kind, col in zones:
            d0 = max(d0, lo)
            if d1 <= d0: continue
            if d0 <= 0 and not s.gap: s.zone(-d1, d1, kind, col)
            elif d1 >= 180: s.zone(d0, 360 - d0, kind, col)
            else: s.zone(d0, d1, kind, col); s.zone(-d1, -d0, kind, col)
        if cuts:
            for d in sorted({z[0] for z in zones} | {z[1] for z in zones}):
                if d <= max(lo, 0) or d >= 180: continue
                for g in (-1, 1): t = math.radians(d) * g; tube([s.skin(t, a, .0001) for a in np.linspace(0, TAU, q(8, 14, 36), endpoint=False)], .0008, 'soft', INK, n=q(3, 4, 6), closed=True, name='seam')
        if s.gap:  # the ends of a yoke
            for g in (-1, 1):
                x, y = s.out(g * s.gap); a = Vector((*s.out(g * (s.gap - .01)), 0)) - Vector((x, y, 0)); a.normalize(); M = frame(Vector((x, y, 0)), a.cross(Vector((0, 0, 1))), Vector((0, 0, 1)))
                M = M if (M.to_3x3() @ Vector((0, 0, 1))).dot(a) > 0 else frame(Vector((x, y, 0)), a.cross(Vector((0, 0, 1))) * -1, Vector((0, 0, 1))); R = s.tube * 1.02; lathe([(R, -.004), (R * 1.02, 0), (R * .98, .0035), (R * .80, .0062), (0, .0072)], q(12, 24, 48), 'trim', 0x15161a, M, name='rimend')
        if stitch is None: return
        leather = [(max(z[0], lo), z[1]) for z in zones if z[2] in ('leather', 'punched', 'suede', 'soft')]; sewn = lambda t: any(a - .01 <= abs(math.degrees(math.atan2(math.sin(t), math.cos(t)))) <= b + .01 for a, b in leather); k = q(0, 100, 400); arc_ = np.linspace(s.gap, TAU - s.gap, k + 1) if k else ()
        if k and style != 'wrap': tube([s.skin(t, inner) for t in arc_[: None if s.gap else -1]], .0006, 'soft', INK, n=4, closed=not s.gap, name='seam')
        w = .125 if style == 'cross' else .16
        for t in np.arange(s.gap + .03, TAU - s.gap - .02, q(1, .046, .0215) * (1 if style == 'cross' else .8 if style == 'straight' else 2.2)) if S.LEVEL else ():
            if not sewn(t): continue
            for g in ((1,) if S.LEVEL < 2 or style != 'cross' else (1, -1)):
                h = q(0, .023, .0102) * (g if style == 'cross' else 0); lift = ((-1, .0002), (1, .0002)) if S.LEVEL < 2 else ((-1, -.0004), (-.72, .0005), (0, .0008 if g > 0 else .0011), (.72, .0005), (1, -.0004))
                P = np.array([s.skin(t + h * f, inner + (w if style != 'wrap' else PI * .98) * f + (0 if style != 'wrap' else PI * .5), l) for f, l in lift]) if style != 'wrap' else np.array([s.skin(t + .02 * f, a, .0002) for f, a in zip(np.linspace(-1, 1, q(0, 8, 20)), np.linspace(0, TAU, q(0, 8, 20)))])
                c = q(3, 3, 5); outward_ring(tube(P, q(.0005, .0005, .00046) * (1.4 if style == 'wrap' else 1), 'soft', stitch, n=c, caps=False, name='stitch'), np.repeat(P[:, None], c, 1), 1)

    def rivets(s, n=12, col=ALU, a=PI):
        """Rivets along the inner face of a wooden rim, and the metal core showing between its halves."""
        tube([s.skin(t, a, -.0004) for t in np.linspace(0, TAU, q(40, 90, 240), endpoint=False)], .0011, 'metal', col, n=q(3, 4, 6), closed=True, name='rimcore')
        if S.LEVEL:
            for i in range(n):
                t = TAU * (i + .5) / n; p, p1 = Vector(s.skin(t, PI / 2, 0)), Vector(s.skin(t, PI / 2, .01)); d = (p1 - p).normalized(); M = frame(p, (math.cos(t), -math.sin(t), 0), d.cross(Vector((math.cos(t), -math.sin(t), 0)))); M = M if (M.to_3x3() @ Vector((0, 0, 1))).dot(d) > 0 else M @ Matrix.Rotation(PI, 4, 'X'); lathe([(.0026, -.0006), (.0024, .0006), (.0014, .0012), (0, .0014)], q(6, 10, 18), 'metal', col, M, name='rivet')

    def shiftbar(s, n=9, step=.094, col=0x0c0d10):
        """The housing for shift lights inside the top of the rim (the lamps themselves come from the game: GAME['lights'])."""
        t9 = [(i - (n - 1) / 2) * step for i in range(n)]; e = (n / 2 + .3) * step; mid = lambda t: (s.out(t)[0] * .872, s.out(t)[1] - s.tube - .0085 - abs(t) * .003)
        sweep([(*mid(t), .001) for t in np.linspace(-e, e, q(9, 15, 39))], rounded([(-.0080, -.0075), (.0080, -.0075), (.0080, .0040), (.0064, .0052), (-.0064, .0052), (-.0080, .0040)], .0014, q(1, 2, 4)), 'gloss', col, up=(0, 0, 1), name='shiftbar')
        sweep([(s.out(t)[0] * .925, s.out(t)[1] - s.tube * .75, -.004) for t in np.linspace(-e * .93, e * .93, q(7, 13, 31))], rounded([(-.0075, -.0040), (.0075, -.0040), (.0075, .0040), (-.0075, .0040)], .002, q(1, 1, 3)), 'trim', 0x15161a, up=(0, 0, 1), name='shiftbar')
        if S.LEVEL:
            for t in [x + step / 2 for x in t9] + [t9[0] - step / 2]: box((*mid(t), .0056), (.0009, .0074, .0016), 'trim', 0x26282e, r=.0002, seg=1, name='shiftbar')
        return dict(n=n, step=step)


def spoke_board(rim, deg, r0=.030, z0=-.020, z1=-.002, over=.35):
    """The board a flat spoke lies on: origin at the hub (r0, z0), x running out to the rim (z1). Returns it and the spoke's length; it ends inside the rim."""
    t = math.radians(deg); x, y = rim.out(t); R = math.hypot(x, y); d = Vector((x / R, y / R, 0)); a = d * r0 + Vector((0, 0, z0)); b = d * (R - rim.tube * over) + Vector((0, 0, z1)); e = b - a; n = Vector((0, 0, 1)); return frame(a, e, n.cross(e)), e.length


def spoke(rim, deg, w0=.040, w1=.030, waist=.85, t=.0034, slot='metal', col=SATIN, holes=0, hole=.36, shape='round', r0=.030, z0=-.020, z1=-.002, edge=None, name='spoke', bev=.0009):
    """A flat metal spoke from the hub out into the rim, w0 wide at the hub and w1 at the rim. holes: how many it is drilled with, shrinking
    outwards; shape 'slot' makes one long opening instead. edge: a second colour for a step round the openings."""
    M, L = spoke_board(rim, deg, r0, z0, z1); n = q(4, 8, 18); xs = np.linspace(0, L, n); w = lambda x: (w0 + (w1 - w0) * (x / L)) * (1 - (1 - waist) * math.sin(PI * x / L)) / 2; o = [(x, -w(x)) for x in xs] + [(x, w(x)) for x in xs[::-1]]; H = []
    a, b = L * .20, L * .86
    if shape == 'slot' and holes: H = [ccw([(x, y * hole * 2 * w(x)) for x, y in ([(x, -1) for x in np.linspace(a, b, n)] + [(b + w(b) * hole, 0)] + [(x, 1) for x in np.linspace(b, a, n)] + [(a - w(a) * hole, 0)])])]
    elif holes: X = [a + (b - a) * (i + .5) / holes for i in range(holes)]; H = [disc(w(x) * hole * 2, q(8, 18, 40), x) for x in X]
    plate(ccw(o), t, slot, col, M, r=bev if S.LEVEL else 0, seg=q(1, 2, 3), holes=[h[::-1] for h in H], name=name)
    for h in H if edge is not None else (): h = np.asarray(h); ringband(M, [(h, t * .4), (h, t + .0002), (grow(h, .0010), t + .0005), (grow(h, .0018), t + .0001)], 'metal', edge, name=name, to=(L / 2, 0, .3))
    return M, L


def arm(path, slot='metal', col=0xb9bec7, prof=None, mirror=True, name='spoke', shine=None):
    """A sculpted bar through points (x, y, z, half width): the bright frame of a modern wheel. mirror: also on the other side."""
    L = spline(path, q(2, 4, 12)); prof = prof or rounded([(-.0060, -.0060), (.0060, -.0060), (.0060, .0012), (.0036, .0038), (-.0036, .0038), (-.0060, .0012)], [.001, .001, .0016, .0014, .0014, .0016], q(1, 2, 4)); w = [(a / .006, 1) for a in L[:, 3]]
    for sg in (1, -1) if mirror else (1,):
        P = L[:, :3] * [sg, 1, 1]; sweep(P, prof, slot, col, up=(0, 0, 1), scale=per(w), name=name, smooth=38)
        if shine is not None and S.LEVEL: sweep(P + (0, 0, .0037), [(-.0009, -.0004), (.0009, -.0004), (.0006, .0004), (-.0006, .0004)], 'metal', shine, up=(0, 0, 1), name=name)


def hubpad(outline, high=.022, z=.0, r=.010, dome=.005, col=HIDE, slot='leather', stitch=None, inset=.0085, back=.030, seam_=True, name='hub'):
    """The cushion over an airbag, from any outline: padded front, a seam with stitches set in from the edge, a plastic shell behind."""
    O = np.asarray(ccw(outline), float); M = Matrix.Translation((0, 0, z)); pillow(O, M, high, slot, col, r=r, dome=dome, deep=.004, name=name); n = q(20, 44, 110); L = np.asarray(even(O, n, True)); c = L.mean(0)
    ringband(M, [(c + (L - c) * .72, -back), (c + (L - c) * .90, -back * .8), (grow(L, -.0010), -.010), (grow(L, .0004), -.0036), (grow(L, -.0002), -.0030)], 'trim', 0x15161a, name='hubshell', to=(0, .4, .1)); crease(on(M, L, -.0024), .0009, closed=True)
    if S.LEVEL and seam_:
        I = grow(L, -inset); t = inset / max(1e-6, np.linalg.norm(L - c, axis=1).mean()); P = on(M, I, high + dome * (1 - (1 - max(0, t - r / .06)) ** 2.2) * .5 + .0001); P = np.concatenate([P, P[:1]])
        if stitch is not None: thread(P, (0, 0, 1), stitch, gap=.0040, ln=.0028)
    return at(M, 0, 0, high + dome)


def hornbutton(r=.030, z=.004, ring_=ALU, face=('gloss', 0x0b0b0e), dish=True, name='horn'):
    """The small round horn button of a sports wheel, with six screws round it holding the spokes. Returns the board for a badge."""
    n = q(16, 32, 80); M = Matrix.Translation((0, 0, z)); lathe([(r * 1.50, -.024), (r * 1.52, -.016), (r * 1.48, -.0135), (r * 1.10, -.0130)], n, 'metal', SATIN, M, name=name); lathe([(r * 1.12, -.013), (r * 1.14, .002), (r * 1.08, .0052), (r * 1.00, .0060), (r * .95, .0050)], n, 'metal' if ring_ is not None else 'trim', ring_ or 0x15161a, M, name=name)
    lathe([(r * .96, .0040), (r * .92, .0056), (r * .60, .0060 if dish else .0085), (0, .0052 if dish else .0100)], n, *face, M, name=name); lathe([(0, -.050), (r * 1.2, -.050), (r * 1.5, -.024)], q(12, 20, 40), 'trim', 0x15161a, M, name=name)
    for i in range(6): a = TAU * (i + .5) / 6; screw(at(M, math.cos(a) * r * 1.30, math.sin(a) * r * 1.30, -.0133), .0030, 'cap')
    return at(M, 0, 0, .0056 if dish else .0092)


def thumbs(M, outline, sg=1, kind='cruise', col=0x1c1d22, ink=WHITE, name='pod'):
    """A pod of thumb buttons on a spoke; the outline is drawn for the right-hand side, sg = -1 mirrors it. kind: 'cruise', 'audio', 'race'."""
    o = ccw([(sg * x, y) for x, y in outline]); plate(o, .0060, 'trim', col, M, r=.0018, seg=q(1, 2, 4), name=name); L = np.asarray(o); c = (L.min(0) + L.max(0)) / 2; w, h = L.max(0) - L.min(0); F = at(M, c[0], c[1], .0060)
    if kind == 'race':
        for i, (x, y, cc) in enumerate(((-.25, .22, 0xd01a1a), (.25, .22, 0x2a7de0), (-.25, -.24, 0x3bbf4a), (.25, -.24, 0xe0b020))): K = at(F, x * w, y * h); lathe([(.0066, 0), (.0066, .0022), (.0056, .0030), (.0050, .0020)], q(10, 18, 36), 'metal', DARK, K, name=name); lathe([(.0049, .0016), (.0048, .0042), (.0036, .0050), (0, .0052)], q(10, 18, 36), 'trim', cc, K, name=name)
        return
    K = at(F, -sg * w * .16, 0); rocker(K, h * .62, h * .74, 'plus', 'minus', col=0x101115, ink=ink); G = at(F, sg * w * .24, 0)
    for y, k in ((h * .20, 'cruise' if kind == 'cruise' else 'voice'), (-h * .20, 'power' if kind == 'cruise' else 'mute')): plate(rect(w * .30, h * .34, .0014, y=y), .0018, 'trim', 0x101115, G, r=.0005, name='key'); icon(k, h * .24, at(G, 0, 0, .0020), 0, y, ink)


def paddle(sg, h=.078, w=1.0, slot='metal', col=0xa9aeb8, inlay=('carbon', CARBON), ink=WHITE, down_ink=0xd01822, y0=-.026, bend=1.0):
    """A shift paddle behind the spoke that bends towards your fingertips; sg -1 left (down), 1 right (up). Its origin is its pivot, which the
    game puts at (sg * .112, 0, -.05) in the wheel's frame."""
    vs = np.linspace(0, 1, q(5, 9, 25)); V = lambda t: y0 + h * t; li = pchip([0, .10, .45, .85, 1], [-.0130 * w, -.0180 * w, -.0215 * w, -.0265 * w, -.0230 * w]); lo = pchip([0, .10, .45, .80, .94, 1], [.0080 * w, .0170 * w, .0270 * w, .0265 * w, .0200 * w, .0120 * w]); rows = []
    us = np.array(q([0, .5, 1], [0, .12, .5, .88, 1], [0, .03, .08, .20, .35, .5, .65, .80, .92, .97, 1]), float); th = lambda u: .0024 * min(1, 6 * min(u, 1 - u) + .35); z = lambda u, t: bend * (.0090 * u ** 3 + .0060 * max(0, t - .72) / .28 * (1 - u * .4)) - .001
    for t in vs:
        a, b = float(li(t)), float(lo(t)); e = min(1, .4 + 8 * min(t, 1 - t)); rows.append([(sg * (a + (b - a) * u), V(t), z(u, t) + th(u) * e) for u in us] + [(sg * (a + (b - a) * u), V(t), z(u, t) - th(u) * e) for u in us[::-1]])
    p = grid(np.array(rows), slot, col, wrap=True, name='paddle', smooth=50); m = len(rows[0]); Part(np.array(rows[0] + rows[-1]), [tuple(range(m)), tuple(range(m, 2 * m))[::-1]], slot, col, name='paddle')
    if sum(np.dot(np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]]), p.V[f[0]] - (p.V.mean(0))) for f in p.F) < 0: p.F = [f[::-1] for f in p.F]
    if inlay:
        G = []
        for t in np.linspace(.10, .93, q(3, 6, 14)): a, b = float(li(t)), float(lo(t)); G.append([(sg * (a + (b - a) * u), V(t), z(u, t) + .0026) for u in np.linspace(.17, .78, q(3, 4, 7))])
        towards(grid(np.array(G), *inlay, name='paddle'), (0, 0, 2))
    M = at(Matrix(), sg * -.0005, y0 + h * .846, .0092 * max(.4, bend)); bar(M, 0, 0, .0100, .0016, ink if sg > 0 else down_ink)
    if sg > 0: bar(M, 0, 0, .0016, .0100, ink)
    box((sg * -.0060, -.012, -.0050), (.020, .040, .0070), 'trim', 0x15161a, r=.002, seg=q(1, 1, 2), name='paddle')


def raceplate(rim, carbon=CARBON, ink=WHITE, grips=0x1c1d22, dials=(('MAP', 0xd01a1a), ('TC', 0x2a7de0), ('BB', 0xe0b020)), show=None):
    """The middle of a small racing wheel or yoke: a carbon plate from grip to grip with buttons, rotary switches and a hub of bolts. show: leave
    a dark window of 86 by 46 mm in it (only if the game may draw there: it turns with the wheel). Returns the board of its face."""
    xs = rim.out(math.radians(90))[0] - rim.tube * .55; k = xs / .150; o = mirrored([(0, .062), (.052 * k, .062), (.098 * k, .050), (xs, .036), (xs, -.034), (.102 * k, -.052), (.060 * k, -.078), (.030 * k, -.082), (0, -.082)]); o = rounded(ccw(o), [.004] * len(o), q(1, 2, 5)); M = Matrix.Translation((0, 0, -.006))
    plate(o, .0060, 'carbon', carbon, M, r=.0014, seg=q(1, 2, 3), name='raceplate'); plate(grow(o, -.010), .0120, 'trim', 0x15161a, at(M, 0, 0, -.0118), r=.002, name='raceplate'); F = at(M, 0, 0, .0060); n = q(12, 22, 48)
    if S.LEVEL: tube(on(F, grow(o, -.0035), .0001), .0005, 'metal', DARK, n=4, closed=True, name='raceplate')
    for sg in (-1, 1):
        for x, y, c in ((.118, .030, 0xd01a1a if sg < 0 else 0x3bbf4a), (.098, .030, 0xe0b020 if sg < 0 else 0x2a7de0), (.120, .008, 0xe9ecf1), (.098, .006, 0x26282e)):
            K = at(F, sg * x * k, y); lathe([(.0082, -.0004), (.0082, .0020), (.0072, .0030), (.0064, .0018)], n, 'metal', SATIN, K, name='button'); lathe([(.0063, .0012), (.0062, .0040), (.0048, .0052), (0, .0055)], n, 'trim', c, K, name='button')
        plate(rect(.030, .020, .004, x=sg * .110 * k, y=-.020), .0040, 'trim', grips, F, r=.0012, name='button'); rocker(at(F, sg * .110 * k, -.020, .0036), .013, .017)
    m = len(dials)
    for i, (word, c) in enumerate(dials): x = (i - (m - 1) / 2) * .040; K = at(F, x, -.056); lathe([(.0135, 0), (.0134, .0010), (.0120, .0014)], n, 'metal', DARK, K, name='rotary'); knob(K, .0098, .0100, 'pointer', c, collar=None, turn=(-.6, .3, .9)[i % 3]); legend(word, .0046, F, x, -.0395 if i == 1 else -.0390, ink)
    if show: ringband(at(F, 0, .022), [(grow(rect(.086, .046, .004), .006), .0), (grow(rect(.086, .046, .004), .005), .0045), (grow(rect(.086, .046, .004), .002), .0050), (rect(.086, .046, .004), .0012)], 'trim', 0x15161a, name='window'); plate(rect(.086, .046, .004), .0004, 'gloss', 0x050608, at(F, 0, .022, .0002), name='window')
    else:
        lathe([(.030, -.0004), (.030, .0040), (.028, .0052), (.018, .0052), (.017, .0030), (0, .0030)], q(16, 32, 72), 'metal', DARK, at(F, 0, .010), name='boss'); [screw(at(F, .0238 * math.cos(a), .010 + .0238 * math.sin(a), .0050), .0030, 'cap') for a in np.linspace(0, TAU, 7)[:-1]]
    return F


# ------------------------------------------------------------------------------------------------ whole dashboards
# Each makes the body of a dash from the car's own numbers (carspec) and returns what you need to go on: the sheet still uncut, so that you can
# bore it for vents and lids and then call sheet.part('soft', colour), and boards for what sits on it.

def screenfoot(sag=.165, rise=.017, y=None):
    """The foot of the windscreen as two functions of x: z and y. A guess from carspec: it sweeps back by sag and climbs by rise towards the
    pillars. measure_foot() reads the real one off the body; put its numbers into pchip() and use those instead."""
    y0 = S.SCREEN_Y - .003 if y is None else y; k = lambda x: min(1.0, abs(x) / S.XIN) ** 2.1
    return lambda x: S.SCREEN_Z - .004 - sag * k(x), lambda x: y0 + rise * k(x)


def measure_foot():
    """Print the foot of the real windscreen (needs the car's body.py; takes some seconds): run it once, copy the numbers."""
    b = S.piece('body'); s, c = b.skin(2), b.canopy(2); X = [round(S.XIN * t, 3) for t in (0, .25, .5, .7, .85, .93, 1)]; Z, Y = [], []
    for x in X:
        best = None
        for z in np.arange(S.SCREEN_Z + .1, S.SCREEN_Z - .45, -.004):
            g = c.hit((x, S.SCREEN_Y + .5, z), (0, -1, 0)); k = s.hit((x, S.SCREEN_Y + .5, z), (0, -1, 0))
            if g is not None and (k is None or g.y > k.y + .001): best = (round(float(z), 3), round(float(g.y), 3)); break
        Z.append(best and best[0]); Y.append(best and best[1])
    print('foot x', X, '\nfoot z', Z, '\nfoot y', Y); return X, Z, Y


def across(section, xs=None, extra=(), n=None, seg=None, arc=None, face=None):
    """A sheet from door to door: section(x) gives the corners [(y, z, radius[, bow]), ...] of a cut at x. xs: where to ask for one;
    extra: more places where rows of points should lie (for a sharp change);
    face: a point the sheet should look at."""
    xs = np.unique(np.round(np.asarray(xs if xs is not None else np.linspace(-S.XIN, S.XIN, 15), float), 5)); st = [(x, [(x, c[0], c[1], *c[2:]) for c in section(float(x))]) for x in xs]
    U = np.unique(np.round(np.concatenate([np.linspace(xs[0], xs[-1], n or q(17, 35, 79)), np.asarray(extra, float)]), 5)); G, at_ = net(st, U, seg=seg, arc=arc); return Sheet([G], face or (S.EYE[0], S.EYE[1] + .2, S.EYE[2])), at_, G


def _ends(x, frm=.62): return float(ease((abs(x) / S.XIN - frm) / (1 - frm)))      # 0 in the middle, 1 at the doors


def ridge(stations, thick=.0145, r=.012, turn=.046, slot='leather', col=HIDE, stitch=None, rows=2, name='shell', ends=(0.0, 1.0), at_=.27):
    """The padded shell of a cockpit that wraps round the driver. stations, from his door over the dials to the tunnel: (crest, foot[, swell]), both
    (x, y, z): crest is the front upper edge of the ridge, foot the place on the dash where the shell comes down behind it. It works out for
    itself which way the lip hangs: down where the ridge runs across, towards the driver's side where it runs down the stack.
    Returns the sheet and corner(u, k), u 0..1 along the ridge, k: 0 foot, 1 shoulder, 2 crest, 3 lip, 4 the turn back inside."""
    C = np.array([s[0] for s in stations], float); F = np.array([s[1] for s in stations], float); w = [s[2] if len(s) > 2 else .012 for s in stations]; d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]); d /= d[-1]; T = np.gradient(C, axis=0); st = []
    for i in range(len(C)):
        t = T[i] / np.linalg.norm(T[i]); o = F[i] - C[i]; l = np.linalg.norm(o); o = o / l; o -= t * o.dot(t); o /= np.linalg.norm(o); down = -np.cross(t, o); lipp = C[i] + down * thick + o * .010
        st.append((d[i], [tuple(F[i]), (*(C[i] + (F[i] - C[i]) * .36 - down * w[i]), .06), (*C[i], r), (*lipp, .006), tuple(lipp + o * turn + down * .002)]))
    G, corner = net(st, q(27, 63, 170), arc=q(2, 5, 9), seg=q(1, 3, 6)); s = Sheet([G], (S.EYE[0], 1.6, -.5)); s.part(slot, col, name=name)
    if stitch is not None: P, N = s.trace([corner(u, 2) + (corner(u, 1) - corner(u, 2)) * at_ for u in np.linspace(.012, .985, 160)], q(40, 130, 420)); seam(P + N * .0002, N, w=.0040, rows=rows, col=stitch)
    return s, corner


def hang(corner, low, u0=.004, u1=.60, n=None, tuck=.004):
    """The panel under a ridge(): its upper edge follows the shell's underside from u0 to u1 (corner is what ridge() gave you) and it goes
    down through low(x) = [(y, z, radius), ...]. Returns the sheet, to be bored and then made with part()."""
    U = np.linspace(u0, u1, 13); st = []
    for u in U:
        a, b = np.asarray(corner(u, 3), float), np.asarray(corner(u, 4), float); p = a + (b - a) * .55 + np.array([0, tuck, 0]); L = low(float(p[0])); y, z = L[0][:2]
        st.append((u, [tuple(p), (p[0], min(p[1] - .006, p[1] * .75 + y * .25), max(p[2], z) if p[1] > y else p[2], .012)] + [(p[0], *c) for c in L]))
    G, _ = net(st, np.linspace(u0, u1, n or q(9, 21, 51)), seg=q(1, 2, 4)); return Sheet([G], tuple(S.EYE))


def slab(top=None, face=None, high=.105, lean=.10, roll=.030, over=.026, knee=.030, low=None, sweep_=.05, foot=None, crisp=.012):
    """The flat dash of an older car: a padded roll along the top edge that hangs over an upright, level panel from door to door, and a
    kneeboard under it. top: height of the roll; face: z of the panel; high: how high the panel is; lean: how far it leans; roll: height of the
    padded roll; over: how far that stands out; sweep_: how far the ends come round; crisp: radius of the roll's edges.
    Returns the sheet and panel(x, v=0): a board on the flat panel, v metres above its middle."""
    top = S.WHEEL[1] + .012 if top is None else top; face = S.WHEEL[2] + .185 if face is None else face; low = S.WHEEL[1] - .27 if low is None else low; fz, fy = foot or screenfoot(); mid = top - roll - high / 2; tl = math.tan(lean)
    def sec(x):
        e = sweep_ * _ends(x, .55); z = lambda y: face - e + (y - mid) * tl; a, b = top - roll, top - roll - high
        return [(fy(x) - .017, fz(x) + .06), (fy(x) - .003, fz(x) + .008, .03), (top + .006, face - e + .095, .07), (top, z(a) - over, crisp), (a, z(a) - over + .003, crisp * .7), (a - .001, z(a), .003), (b, z(b), .003), (b - .002, z(b) - knee, .008), (b - .018, z(b) - knee, .008), (low + .03, z(b) - knee + .035, .04), (low, z(b) - knee + .10, .03), (low - .01, face + .34)]
    s, _, _ = across(sec); return s, lambda x, v=0.0: board((x, mid + v * math.cos(lean), face - sweep_ * _ends(x, .55) + v * math.sin(lean)), 0, lean)


def wing(top=None, nose=None, thick=.048, gap=.030, body=.13, back=.036, sweep_=.075, dip=.0, low=None, foot=None, r=(.022, .010)):
    """A wide modern dash in two layers: a slim wing from door to door over a set-back body, with a slot between them for a full-width
    vent and a line of light. top, nose: height and z of the wing's front edge; thick: its depth; gap: height of the slot; body: height of the
    lower body's face; back: how far that stands back; sweep_: how far the ends come round to the people; dip: how much lower the passenger's side lies.
    Returns (upper sheet, lower sheet, slot: points along the middle of the gap, lit: points for ambient(), front(x, v): an upright board on
    the lower face, for a stack(); B.board(point) gives the slope of the face itself)."""
    top = S.WHEEL[1] + .008 if top is None else top; nose = S.WHEEL[2] + .175 if nose is None else nose; low = S.WHEEL[1] - .27 if low is None else low; fz, fy = foot or screenfoot()
    z0 = lambda x: nose - sweep_ * _ends(x, .45) ** 1.3; y0 = lambda x: top - dip * float(ease((S.EYE[0] - .16 - x) / .3))
    up = lambda x: [(fy(x) - .017, fz(x) + .06), (fy(x) - .003, fz(x) + .008, .03), (y0(x) + .004, z0(x) + .085, .07), (y0(x) - .004, z0(x), r[0]), (y0(x) - thick, z0(x) + .012, r[1]), (y0(x) - thick - .001, z0(x) + .090)]
    t = lambda x: y0(x) - thick - gap; lo = lambda x: [(t(x) + .002, z0(x) + .105), (t(x), z0(x) + back - .004, r[1]), (t(x) - body * .45, z0(x) + back + .004, .05), (t(x) - body, z0(x) + back + .040, .030), (low - .02, z0(x) + back + .16, .04), (low - .03, nose + .36)]
    A, _, _ = across(up, seg=q(1, 3, 6)); B, _, _ = across(lo, seg=q(1, 3, 6), face=(0, S.WHEEL[1] - .05, -3)); X = np.linspace(-S.XIN * .985, S.XIN * .985, 41)
    front = lambda x, v=0.0, rake=.10: board((x, t(x) - body * .30 + v, z0(x) + back + .004), 0, rake); return A, B, np.array([(x, y0(x) - thick - gap / 2, z0(x) + .030) for x in X]), np.array([(x, y0(x) - thick - .0012, z0(x) + .0125) for x in X]), front


def shelf(top=None, nose=None, thick=.036, under=.075, sweep_=.045, foot=None, plank=.022, low=None):
    """The bare dash of an electric car: one thin, level shelf with a softly rounded front, a plank let into it (wood, cloth, metal) and a deep
    hollow underneath. Returns (sheet, plank_(slot, colour): makes the plank, slot: points for a bandvent() above it, front(x): z of the front edge)."""
    top = S.WHEEL[1] - .002 if top is None else top; nose = S.WHEEL[2] + .165 if nose is None else nose; low = S.WHEEL[1] - .25 if low is None else low; fz, fy = foot or screenfoot(); z0 = lambda x: nose - sweep_ * _ends(x, .5); g = .0135
    sec = lambda x: [(fy(x) - .017, fz(x) + .06), (fy(x) - .003, fz(x) + .008, .03), (top + .003, z0(x) + .10, .09), (top - .004, z0(x) + .004, .010), (top - .004 - g * .3, z0(x) + .003, .002), (top - .0045 - g * .3, z0(x) + .040, .002), (top - .004 - g, z0(x) + .040, .002), (top - .004 - g, z0(x) + .001, .003), (top - thick - plank * .6, z0(x) + .002, .012), (top - thick - plank * .6 - .004, z0(x) + .06, .03), (top - thick - under, z0(x) + .15, .05), (low, z0(x) + .13, .05), (low - .03, nose + .36)]
    s, _, _ = across(sec, seg=q(1, 2, 5))
    def plank_(slot='gloss', col=0x9a7248, grain=True):
        n = q(17, 35, 157); X = np.linspace(-S.XIN, S.XIN, n); a, b = top - .004 - g - .002, top - thick - plank * .6 + .004; rows = [(a, .0005), (a - .001, -.0022), (b + .001, -.0022), (b, .0005)]; V = np.linspace(0, 1, q(2, 4, 14)); prof = [(a, .0010)] + [(a + (b - a) * v, -.0022) for v in V] + [(b, .0010)]
        G = np.array([[(x, y, z0(x) + .0012 + d) for y, d in prof] for x in X]); ink = col
        if grain and S.LEVEL: base = lin(col); ink = np.array([[base * (.80 + .16 * math.sin(j * 1.9 + 3 * math.sin(x * 4 + j * .35)) + .10 * math.sin(x * 60 + j * 7)) for j in range(len(prof))] for x in X]).reshape(-1, 3)
        p = Part(G.reshape(-1, 3), [(i * len(prof) + j, i * len(prof) + j + 1, (i + 1) * len(prof) + j + 1, (i + 1) * len(prof) + j) for i in range(n - 1) for j in range(len(prof) - 1)], slot, ink, name='plank', smooth=30); return towards(p, (0, top, -1))
    return s, plank_, np.array([(x, top - .004 - g * .65, z0(x) + .008) for x in np.linspace(-S.XIN * .985, S.XIN * .985, 41)]), z0


def race(top=None, face=None, w=.40, high=.17, carbon=CARBON, tube_col=0x2a2c32, foot=None, bare=0x17181c, cover=('soft', 0x1b1c21)):
    """The dash of a racing car: a thin shelf under the glass (cover: flock against glare, or ('carbon', 0xffffff)), a round cross tube with its brackets, a flat bolted panel in front of the
    driver and a smaller one in the middle, everything else open. Returns boards of the two panels: driver(u, v) and middle(u, v)."""
    top = S.WHEEL[1] + .030 if top is None else top; face = S.WHEEL[2] + .165 if face is None else face; fz, fy = foot or screenfoot(); n = q(9, 21, 49); X = np.linspace(-S.XIN, S.XIN, n); lipz = lambda x: face + .045 + .05 * float(ease((S.EYE[0] - .25 - x) / .25)) - .03 * _ends(x)
    prof = lambda x: [(x, fy(x) - .017, fz(x) + .05), (x, fy(x) - .003, fz(x) + .008), (x, top - .004, lipz(x) + .06), (x, top - .002, lipz(x) + .004), (x, top - .006, lipz(x)), (x, top - .011, lipz(x) + .005), (x, top - .012, lipz(x) + .07)]; s = Sheet([np.array([[*prof(x)] for x in X])]); s.part(*cover, name='shelf', smooth=30); sweep([(x, top - .0065, lipz(x) + .001) for x in X], rect(.004, .013, .001, 1), 'carbon', carbon, up=(0, 1, 0), name='shelf')
    yb = S.WHEEL[1] - .035; zb = face + .085; tube([(-S.XIN - .01, yb, zb - .02), (-S.XIN * .8, yb, zb), (S.XIN * .8, yb, zb), (S.XIN + .01, yb, zb - .02)], .021, 'trim', tube_col, n=q(8, 16, 36), name='crosstube')
    for x in (-S.XIN * .8, -.13, .13, S.XIN * .8): lathe([(.0235, -.012), (.0245, -.009), (.0245, .009), (.0235, .012)], q(10, 20, 40), 'metal', DARK, Matrix.Translation((x, yb, zb)) @ Matrix.Rotation(PI / 2, 4, 'Y'), name='bracket')
    towards(grid(np.array([[(x, y, z) for y, z in ((top - .02, zb + .10), (yb - .10, zb + .10), (yb - .27, zb + .16), (yb - .30, zb + .40))] for x in np.linspace(-S.XIN, S.XIN, q(3, 7, 15))]), 'soft', bare, name='bulkhead'), (0, .9, -1)); out = []
    for cx, ww, hh, yaw in ((S.EYE[0], w, high, 0), (-.012, .235, high * 1.25, -.24)):
        M = board((cx, top - .016 - hh / 2, face + (.0 if yaw == 0 else .012)), yaw, .16); o = rounded([(-ww / 2, -hh / 2 + .012), (-ww / 2 + .018, -hh / 2), (ww / 2 - .018, -hh / 2), (ww / 2, -hh / 2 + .012), (ww / 2, hh / 2), (-ww / 2, hh / 2)], .006, q(1, 2, 4)); plate(o, .0032, 'carbon', carbon, at(M, 0, 0, -.0032), r=.0006, name='panel')
        for x in (-ww / 2 + .012, 0, ww / 2 - .012):
            for y in (-hh / 2 + .018, hh / 2 - .010):
                if x or y > 0: screw(at(M, x, y, 0), .0042, 'cap', 0x8a8f98)
        for sx in (-1, 1): sweep(on(M, [(sx * (ww / 2 - .03), 0, -.003), (sx * (ww / 2 - .03), 0, -.09)]), rect(.004, hh * .5, .001, 1), 'metal', DARK, up=np.array(M.to_3x3().col[1]), name='bracket')
        out.append(lambda u=0.0, v=0.0, M=M: at(M, u, v))
    return out


def stack(M, w0, w1, h, deep=.16, r=.014, slot='trim', col=0x1b1d22, name='stack', foot=.02):
    """A centre stack that stands out of a dash: flat face on a board (its middle at M), w0 wide at the top and w1 at the bottom, h high, its
    sides running deep into the dash, the top edge rolled over and closed. Returns the sheet, to be bored and then made with part(slot, col): use
    the same two here, for the top."""
    st = []; half = lambda v: (w0 + (w1 - w0) * (h / 2 - v) / h) / 2
    for v, d in ((h / 2, .008), (h / 2 - .0022, .0028), (h / 2 - .008, 0), (h / 2 - .016, 0), (0, 0), (-h / 2 - foot, 0)):
        w = half(v) - d; st.append((-v, [tuple(on(M, [(x, v, z)])[0]) + (rr,) for x, z, rr in ((-w - .006, -deep, 0), (-w, -d, r), (w, -d, r), (w + .006, -deep, 0))]))
    U = np.unique(np.round(np.concatenate([[-h / 2, -h / 2 + .008], -h / 2 + np.array(q([], [.0022], [.0008, .0022, .005])), np.linspace(-h / 2 + .016, h / 2 + foot, q(3, 7, 19))]), 5))
    G, _ = net(st, U, seg=q(3, 6, 12)); fan(G[0], slot, col, on(M, [(0, h, -deep / 2)])[0], name=name); return Sheet([G], tuple(on(M, [(0, 0, 1)])[0]))
