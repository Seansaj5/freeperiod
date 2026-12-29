"""The Vorsa R8's dashboard and steering wheel (built by r8.py, looked at with the driver's eyes at S.EYE).

What it follows is the real car: no screen in the middle, a wide digital instrument in its own housing under a leather
visor, a hoop of carbon round it whose padded limbs run down to the door and to the tunnel, a light wing of a dash on the
passenger's side, vents with upright blades in carbon frames, and three climate knobs with a display in each face and a
rocker hanging from each. The game adds the pictures on the screens, the shift lights, the hands (see js/solstice.js).
"""
import bpy, bmesh, math
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from carkit import *
import r8_spec as S

EX = S.EYE[0]
q = S.pick
SKIN, HIDE, SOFT, DEEP, KEY, INNER = 0x383838, 0x343434, 0x323233, 0x171718, 0x252528, 0x303031   # dash top, leather, plastics, shadow, buttons, the cushion in the wheel
ALU, SATIN, DARK, RED, WHITE, DIM, CARB = 0xc9cdd4, 0x9ea4ad, 0x5a5e68, S.RED, 0xe9ecf1, 0x6d727c, 0xffffff
AMB = 0xd8242e


WARM = {'leather': (1.08, 1.08, .99), 'soft': (1.02, 1.07, 1.03), None: (1.05, 1.08, .98)}


# ------------------------------------------------------------------------------------------------ small tools


def tone(parts, warm=WARM):
    """The daylight in the game is bluish from above and a little pink from behind: near-black surfaces are tinted against it, so that
    leather, plastic and carbon come out as a neutral charcoal. Colours that are meant (thread, red, metal, lamps) stay."""
    for p in parts:
        if p.slot in ('soft', 'leather', 'trim', 'gloss', 'carbon'):
            m = np.ptp(p.C, axis=1) < .10 * np.maximum(p.C.max(1), .02) + .012; c = p.C * np.array(warm.get(p.slot, warm[None])); c /= np.maximum(1, c.max(1))[:, None]; p.C = np.where(m[:, None], c, p.C)
    return parts

def board(p, yaw, rake): return Matrix.Translation(p) @ Matrix.Rotation(PI + yaw, 4, 'Y') @ Matrix.Rotation(-rake, 4, 'X')


def at(M, x=0, y=0, z=0): return M @ Matrix.Translation((x, y, z))


def on(M, pts, z=0.0):
    """Points of a board (x, y[, z]) in the car."""
    A = np.array(M); P = np.array([(p[0], p[1], p[2] if len(p) > 2 else z) for p in pts], float)
    return P @ A[:3, :3].T + A[:3, 3]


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


class Board(View):
    """A drawing board lying in a matrix: u, v are its x and y, seen against its z."""
    def __init__(s, M):
        M = Matrix(M); s.u, s.v, s.d, s.o = M.col[0].to_3d().normalized(), M.col[1].to_3d().normalized(), -M.col[2].to_3d().normalized(), M.translation.copy()


class Sheet(Skin):
    """A smooth surface from grids of points, to be cut like the body's skin."""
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


def lay(sheet, pts, view, lift=0.0):
    """An outline laid on a sheet: points and normals."""
    P, N = sheet.drape(pts, view); return P + N * lift if np.ndim(lift) == 0 else P + N * np.asarray(lift)[:, None], N


def flat(V, F, slot, col, M, name='legend'):
    """Flat faces on a board."""
    return Part(on(M, V), F, slot, col, smooth=20, name=name) if len(F) else None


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


_fonts = {}
def legend(s, size, M, x=0, y=0, col=WHITE, slot='glow', fat=.0, res=None, shear=0.0, space=1.0, align='CENTER', depth=0.0, name='legend'):
    """Printed letters (or raised ones, with depth)."""
    if s not in _fonts or True:
        cu = bpy.data.curves.new('txt', 'FONT'); cu.body, cu.size, cu.offset, cu.shear, cu.space_character = s, size, fat * size, shear, space
        cu.align_x, cu.align_y, cu.resolution_u = align, 'CENTER', res if res is not None else q(1, 2, 3); cu.fill_mode = 'FRONT' if not depth else 'BOTH'; cu.extrude = depth / 2
        return curve_part(cu, slot, col, at(M, x, y, depth / 2), smooth=30, name=name)


def thread(path, up, col=RED, gap=.0048, ln=.0034, r=.00052, lift=.0002, name='stitch'):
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


def seam(path, up, w=.0035, rows=2, col=RED, deep=.0008):
    """A folded seam: a dark crease with a row of stitches on each side."""
    P = np.asarray(path, float); U = np.broadcast_to(np.asarray(up, float), P.shape).copy(); U = U / np.linalg.norm(U, axis=1)[:, None]; T = np.gradient(P, axis=0); R = np.cross(T, U); R /= np.maximum(1e-9, np.linalg.norm(R, axis=1))[:, None]
    P1, U1 = (P, U) if S.LEVEL == 2 else (P[::2], U[::2]); tube(P1 - U1 * deep * .45, deep, 'soft', 0x08080a, n=q(3, 3, 6), name='seam')
    for k in ((-1, 1) if rows == 2 else (1,)): thread(P + R * w * k, U, col)


def perforated(G, mask, r, deep, slot, col, out, hole=0x060607, name='perforated', smooth=38):
    """A skin over a grid of points with a pit in every marked cell. out: a point per grid row/col telling the outside."""
    a, b = G.shape[:2]; c = [G[:-1, :-1], G[1:, :-1], G[1:, 1:], G[:-1, 1:]]; mid = sum(c) / 4; n = np.cross(c[2] - c[0], c[3] - c[1]); n /= np.maximum(1e-12, np.linalg.norm(n, axis=2))[:, :, None]
    s = np.where(((mid - out) * n).sum(2) < 0, -1, 1); turn = s.mean() < 0; n = n * (-1 if turn else 1)
    idx = np.arange(a * b).reshape(a, b); I = [idx[:-1, :-1], idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:]]
    F = np.stack([i[~mask] for i in I], 1).tolist(); V = [G.reshape(-1, 3)]; C = [np.tile(lin(col), (a * b, 1))]; m = int(mask.sum()); base = a * b
    if m:
        cc = [x[mask] for x in c]; mm = mid[mask]; nn = n[mask]; ii = [i[mask] for i in I]; D = []
        for k in range(4):
            e = (cc[k] + cc[(k + 1) % 4]) / 2 - mm; D.append(mm + e / np.linalg.norm(e, axis=1)[:, None] * r)
        V += D + [d - nn * .00002 for d in D] + [mm - nn * deep]; C += [np.tile(lin(col), (m * 4, 1)), np.tile(lin(hole), (m * 5, 1))]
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


def spanx(L, y):
    """Where a level line enters and leaves an outline."""
    A, B = np.asarray(L), np.roll(L, -1, 0); k = (A[:, 1] > y) != (B[:, 1] > y); x = A[k, 0] + (B[k, 0] - A[k, 0]) * (y - A[k, 1]) / (B[k, 1] - A[k, 1]); return x.min(), x.max()


def rect(w, h, r=.002, n=None, x=0, y=0): return rounded([(x - w / 2, y - h / 2), (x + w / 2, y - h / 2), (x + w / 2, y + h / 2), (x - w / 2, y + h / 2)], r, n or q(1, 2, 4))


def screw(M, r=.0028):
    """A small six-lobed screw."""
    if S.LEVEL < 2: return
    lathe([(r, 0), (r * .96, r * .32), (r * .62, r * .42)], 18, 'metal', DARK, M, name='screw')
    lathe([(r * .62, r * .42), (r * .52, r * .1), (0, r * .1)], 18, 'metal', 0x24262b, M, shape=lambda a: 1 - .16 * (math.cos(a * 6) < 0), smooth=15, name='screw')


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


def slash(M, h, depth, x=0, y=0, red=RED, word='R8', col=ALU, slot='metal'):
    """The R8 mark: a red block leaning forwards and the name."""
    a = h * .22; plate([(x - h * 1.12 - a, y - h / 2), (x - h * .62 - a, y - h / 2), (x - h * .62 + a, y + h / 2), (x - h * 1.12 + a, y + h / 2)], depth, 'gloss', red, M, r=depth * .2, name='mark')
    legend(word, h * 1.36, M, x + h * .42, y, col, slot, fat=.022, shear=.35, depth=depth, space=.95, res=q(1, 2, 5), name='mark')


def diamonds(M, w, r=None, col=0xdfe3e9):
    """The maker's badge: four linked diamonds, w wide."""
    k = w / 3.46; r = r or k * .062
    for i in range(4):
        c = (i - 1.5) * k * .78; z = lambda a: r * (.55 + .5 * math.cos(2 * a + (PI if i % 2 else 0)))
        pts = [(c + math.cos(a) * k * .56, math.sin(a) * k * .56, z(a)) for a in (0, PI / 2, PI, PI * 1.5)]; P = dense(pts, k * q(.6, .3, .2), True)
        sweep(on(M, P), rounded([(-r, -r * .7), (r, -r * .7), (r, r * .7), (-r, r * .7)], r * .5, q(1, 1, 3)), 'metal', col, closed=True, up=np.array(M.to_3x3().col[2]), name='badge', smooth=30)


# ------------------------------------------------------------------------------------------------ vents

def vent(sheet, M, outline, blades, lean, tabs=(), bridge=None, tint=CARB):
    """An air vent cut into a sheet: carbon frame, bright inner line, upright blades that lean, cross blades behind them,
    a mesh at the back. blades: where they cross the middle line. bridge: (from, to) a panel between two halves."""
    view = Board(M); O = np.asarray(outline, float); A = np.array(M); inv = np.array(M.inverted())
    if S.LEVEL == 0: O = O[::2]
    sheet.hole(O, view, depth=.043, slot='trim', col=0x0a0b0e, roll=.0015, inward=view.d)
    D = dense(O, q(.03, .012, .006), True)
    def row(g, up): return lay(sheet, grow(D, g), view, up)[0]
    R = np.array([row(-.0002, -.004), row(.0002, .0010), row(.0012, .0024), row(.0030, .0032), row(.0072, .0030), row(.0088, .0016), row(.0092, -.0015)]); grid(np.concatenate([R, R[:, :1]], 1), 'carbon', tint, name='ventframe', smooth=50)
    P, N = lay(sheet, grow(D, .0012), view, .0026); sweep(P, [(-.0011, -.001), (.0011, -.001), (.0009, .0008), (-.0009, .0008)] if S.LEVEL < 2 else circle(.0011, 6), 'metal', ALU, closed=True, up=N, name='ventline')
    def dip(u, v):
        c = sheet.hit(view.at((u, v)) - view.d * .3, view.d) or sheet.near(view.at((u, v))); return float((inv @ np.array([*c, 1]))[2])
    def reach(u0, extra=.002):  # where a leaning line through u0 enters and leaves the opening
        vs = np.linspace(O[:, 1].min(), O[:, 1].max(), 90); k = [v for v in vs if inside(O, (u0 + lean * v, v))]
        return (k[0] - extra, k[-1] + extra) if k else None
    for i, u0 in enumerate(blades):
        r = reach(u0)
        if not r or r[1] - r[0] < .006: continue
        tab = i in tabs; vs = np.linspace(*r, q(2, 4, 9)); path = on(M, [(u0 + lean * v, v, dip(u0 + lean * v, v) - .0050) for v in vs]); t = .0017 if not tab else .0034
        prof = rounded([(-t / 2, -.021), (t / 2, -.021), (t * .62, -.003), (t * .5, 0), (-t * .5, 0), (-t * .62, -.003)], t * .3, q(1, 1, 2)); sweep(path, prof, 'gloss' if not tab else 'trim', 0x1c1d22 if not tab else 0x26272d, up=A[:3, 2], name='blade', smooth=35)
        if tab:
            m = (r[0] + r[1]) / 2 + .004; h = (r[1] - r[0]) * .23; ws = np.linspace(m - h, m + h, q(3, 6, 12)); tp = on(M, [(u0 + lean * v, v, dip(u0 + lean * v, v) - .0046) for v in ws])
            sweep(tp, rounded([(-.0026, -.002), (.0026, -.002), (.0020, .0026), (-.0020, .0026)], .0010, q(1, 2, 3)), 'metal', 0x858a94, up=A[:3, 2], scale=lambda t: (.45 + .55 * min(1, 5 * min(t, 1 - t)), .55 + .45 * min(1, 5 * min(t, 1 - t))), name='tab')
            for g in (-.35, 0, .35):
                if S.LEVEL == 2: v = m + g * h; box((0, 0, 0), (.0040, .0007, .0007), 'trim', 0x24262b, r=.0002, seg=1, M=at(M, u0 + lean * v, v, dip(u0 + lean * v, v) - .0014))
    if S.LEVEL:  # cross blades
        for v in np.linspace(O[:, 1].min() + .008, O[:, 1].max() - .008, q(0, 4, 6)):
            us = [u for u in np.linspace(O[:, 0].min(), O[:, 0].max(), 120) if inside(O, (u, v))]
            if len(us) < 6: continue
            z = (dip(us[0], v) + dip(us[-1], v)) / 2; sweep(on(M, [(us[0], v, dip(us[0], v) - .031), ((us[0] + us[-1]) / 2, v, dip((us[0] + us[-1]) / 2, v) - .031), (us[-1], v, dip(us[-1], v) - .031)]), [(-.0008, -.007), (.0008, -.007), (.0010, .005), (-.0010, .005)], 'trim', 0x1a1b20, up=A[:3, 2], name='crossblade')
    m = O.mean(0); back = dip(*m) - .043
    w_ = O[::max(1, len(O) // 24)]; big = grow(w_, .0035); k = len(w_)  # wider than the opening, so that nothing shines past its edge
    towards(Part(np.concatenate([on(M, [(*g, dip(*p) - .0415) for g, p in zip(big, w_)]), on(M, [(*m, back + .0015)])]), [(i, (i + 1) % k, k) for i in range(k)], 'trim', 0x060608, name='ventback'), on(M, [(0, 0, .3)])[0])
    if S.LEVEL == 2: comb(grow(O, -.001), .0032, .0007, lambda p, k: Vector(on(M, [(p[0], p[1], dip(p[0], p[1]) - .0405 + k)])[0]), 'trim', 0x2a2c32, thick=.0012, name='ventmesh')
    if bridge:
        a, b = bridge; r0, r1 = reach(a, 0), reach(b, 0); n = q(3, 6, 10); w = np.linspace(0, 1, n)
        G = np.array([[(lambda v: (u + lean * v, v))(r[0] + (r[1] - r[0]) * t) for u, r in ((a, r0), ((a + b) / 2, (max(r0[0], r1[0]), min(r0[1], r1[1]))), (b, r1))] for t in w])
        towards(grid(np.array([[on(M, [(u, v, dip(u, v) - .0012)])[0] for u, v in g] for g in G]), 'trim', 0x303239, name='ventbridge'), on(M, [(0, 0, .3)])[0])
        for u in (a, b): r = reach(u, 0); sweep(on(M, [(u + lean * v, v, dip(u + lean * v, v) - .006) for v in np.linspace(*r, n)]), [(-.0006, -.018), (.0006, -.018), (.0006, .0050), (-.0006, .0050)], 'trim', 0x24262b, up=A[:3, 2], name='ventbridge')
        c = (a + b) / 2; v0 = (r0[0] + r0[1]) / 2 - .001
        for sg in (-1, 1): thumbwheel(at(M, c + sg * .0052, v0, dip(c, v0) - .0100), lean)


def thumbwheel(M, lean=0.0, r=.0125, w=.0042):
    """A little wheel standing out of a panel, with dots that shine."""
    W = M @ Matrix.Rotation(-math.atan(lean), 4, 'Z') @ Matrix.Rotation(PI / 2, 4, 'Y'); n = q(14, 24, 40)
    plate(rect(.0088 if w > .003 else .006, r * 1.9, .0024), .0010, 'gloss', 0x0a0b0d, at(M, 0, 0, r * .72) @ Matrix.Rotation(-math.atan(lean), 4, 'Z'), name='wheelslot')
    lathe([(r * .82, -w / 2), (r * .97, -w / 2), (r, -w * .3), (r, w * .3), (r * .97, w / 2), (r * .82, w / 2)], n, 'trim', 0x24262c, W, shape=(lambda a: 1 + .03 * (round(a * n / TAU) % 2)) if S.LEVEL else None, smooth=20, name='thumbwheel')
    if S.LEVEL:
        for i in range(-3, 4): A = i * .24; box((0, 0, 0), (w * .42, .0011, .0004), 'glow', WHITE if i else RED, r=0, M=M @ Matrix.Rotation(-math.atan(lean), 4, 'Z') @ Matrix.Rotation(-A, 4, 'X') @ Matrix.Translation((0, 0, r * 1.022)), name='dots')


# ------------------------------------------------------------------------------------------------ the dash

DECK = [(1.300, .8265), (1.19, .838), (1.05, .8500), (.90, .8560), (.78, .8570), (.705, .8535), (.660, .8430), (.636, .8240), (.628, .8000), (.632, .7700), (.646, .7350), (.664, .7000)]


def wrap(x): return -.074 * float(ease((abs(x) - .50) / .25))      # the ends come round towards the people


_deck = even(spline(DECK, 12), 241)


def decked(x, t):
    """A point of the base: t 0 at the glass, 1 at the lower edge of its face."""
    k = t * 240; i = min(239, int(k)); z, y = _deck[i] + (_deck[i + 1] - _deck[i]) * (k - i); return x, y - .012 * (abs(x) / .74) ** 2 - .006 * float(ease((abs(x) - .5) / .24)), z + wrap(x) * float(ease((1.05 - z) / .35))


def defroster(s, x0, x1):
    """A long slot in a sheet's top with its row of little bars."""
    top = View((0, -1, 0), (0, 0, 1)); top.u = Vector((1, 0, 0)); s.hole(rounded([(x0, 1.115), (x1, 1.115), (x1, 1.150), (x0, 1.150)], .008, q(1, 2, 4)), top, depth=.012, slot='trim', col=INK_, roll=.002); n = max(4, int((x1 - x0) / q(.071, .022, .0098)))
    for i in range(1, n): x = x0 + (x1 - x0) * i / n; p = s.near((x, .85, 1.132)); box((x, p[1] - .006, 1.1325), (.0018, .009, .036), 'trim', 0x222329, r=.0005 if S.LEVEL == 2 else 0, seg=1, name='slats')
    for z in (1.124, 1.141): W = np.array([s.near((x, .85, z))[:] for x in np.linspace(x0, x1, q(3, 8, 16))]); tube(W - (0, .008, 0), .0011, 'trim', 0x222329, n=4, name='slats')
    towards(grid(np.array([[s.near((x, .85, z))[:] for z in (1.110, 1.155)] for x in np.linspace(x0 - .004, x1 + .004, q(4, 8, 14))]) - (0, .0125, 0), 'trim', INK_, name='slats'), (0, 3, 1))


def deck():
    """The base from door to door, and what is let into it: defroster slots, the corner vents, the two end vents."""
    xs = np.unique(np.concatenate([np.linspace(-S.XIN, S.XIN, q(17, 33, 61)), np.linspace(.50, S.XIN, q(5, 9, 17)), -np.linspace(.50, S.XIN, q(5, 9, 17))])); P = np.array([[decked(x, t) for t in np.linspace(0, 1, q(21, 31, 51))] for x in xs])
    s = Sheet([P]); top = View((0, -1, 0), (0, 0, 1)); top.u = Vector((1, 0, 0)); O = [(u * .84, v * .92) for u, v in END]
    for sx in (1, -1):
        M = board((sx * .6780, .784, .565), sx * .30, .22); L = [(-sx * u, v) for u, v in O]; L = L if sx < 0 else L[::-1]
        vent(s, M, rounded(L, [.004, .012, .014, .010, .006, .004] if sx < 0 else [.004, .006, .010, .014, .012, .004], q(1, 3, 6)), [-sx * u for u in (-.0230, -.0118, -.0005, .0108, .0220)], sx * .20, tabs=(2,))
        # corner of the windscreen: a small slatted vent for the side glass
        c = (sx * .655, 1.00); t = [(c[0] - sx * .045, c[1] - .030), (c[0] + sx * .050, c[1] - .012), (c[0] + sx * .030, c[1] + .050), (c[0] - sx * .020, c[1] + .060)]; t = rounded(t if sx > 0 else t[::-1], .010, q(1, 2, 4))
        s.hole(t, top, depth=.018, slot='trim', col=INK_, roll=.002); W, N = lay(s, dense(grow(t, .001), .01, True), top, .0002); tube(W, .0014, 'trim', 0x15161a, n=q(4, 5, 7), closed=True, name='slotline')
        towards(grid(np.array([[(x, float(s.near((c[0], .85, z))[1]) - .024, z) for z in np.linspace(c[1] - .035, c[1] + .065, 4)] for x in (c[0] - .052, c[0] + .055)]), 'trim', INK_, name='slats'), (0, 3, 1))
        for i in range(q(3, 6, 9)):
            z = c[1] - .022 + .076 * i / q(2, 5, 8); us = [x for x in np.linspace(c[0] - .06, c[0] + .06, 60) if inside(t, (x, z))]
            if len(us) > 3: p = s.near((np.mean(us), .85, z)); box((p[0], p[1] - .0065, z), (us[-1] - us[0] + .002, .009, .0016), 'trim', 0x222329, r=.0005, seg=1, M=None, name='slats')
    # defroster slots along the foot of the glass; on the passenger's side the wing lies on top and has the slot
    defroster(s, .030, .600); s.hole(rounded([(-.440, 1.111), (-.030, 1.111), (-.030, 1.155), (-.440, 1.155)], .006, q(1, 2, 4)), top, depth=.016, slot='trim', col=INK_, roll=.001)
    # the light sensor, and the number plate you read through the glass
    p = Vector((0, float(ytop(0, 1.133)) - .0004, 1.133)); lathe([(.0175, -.003), (.0168, .001), (.0135, .006), (.008, .0085), (0, .0092)], q(10, 20, 40), 'gloss', S.PIANO, place(p[:], rx=-PI / 2), name='sensor'); lathe([(.0205, -.002), (.0200, .0012), (.0175, .0016)], q(10, 20, 40), 'trim', 0x1c1d22, place(p[:], rx=-PI / 2), name='sensor')
    if S.LEVEL == 2:
        p = s.near((.585, .85, 1.176)); F = frame(p + s.normal(p) * .0004, (-1, 0, 0), (0, .15, 1)); plate(rect(.062, .0085, .001), .0006, 'metal', 0x3a3c43, F, r=.0002, name='number'); legend('VRS R8V10 42 000815', .0050, at(F, 0, 0, .0007), 0, 0, 0xd8dbe0, 'trim', res=1, name='number')
    s.part('leather', SKIN, name='deck'); return s


INK_ = 0x08090b
END = [(-.052, .046), (.012, .050), (.044, .030), (.049, -.020), (.038, -.054), (-.018, -.054)]   # end vent, seen on the passenger's side: u towards the door


def ytop(x, z): return TOPZ(z) - .016 * np.clip((.05 - np.asarray(x)) / .66, 0, 1) ** 2


TOPZ = pchip([.60, .68, .78, .90, 1.05, 1.19, 1.30], [.8895, .8895, .8885, .8820, .8650, .8400, .8265])
EDGE_L = [(.121, 1.19), (.128, .98), (.130, .80), (.129, .64), (.119, .566)]
EDGE_F = [(.119, .566), (.090, .5475), (-.03, .5430), (-.18, .5470), (-.33, .5580), (-.45, .5760), (-.535, .6060), (-.582, .6480)]
EDGE_R = [(-.582, .648), (-.603, .705), (-.610, .800), (-.600, .950), (-.575, 1.19)]


def pad():
    """The wing over the passenger's knees. Returns the sheet and a function that finds a spot on its face."""
    pts = EDGE_L[:-1] + EDGE_F[:-1] + EDGE_R; n = 14; C = spline(pts, n); a, b = (len(EDGE_L) - 1) * n, (len(EDGE_L) + len(EDGE_F) - 2) * n
    nl, nf = q(5, 10, 20), q(12, 26, 56); left, front, right = even(C[:a + 1][::-1], nl + 1), even(C[a:b + 1], nf + 1), even(C[b:], nl + 1)
    il = spline([(.078, .705), (.080, .82), (.076, .98), (.070, 1.19)], 8); ir = spline([(-.468, .765), (-.482, .84), (-.478, .98), (-.465, 1.19)], 8); jf = spline([(.078, .705), (-.03, .688), (-.18, .693), (-.33, .712), (-.468, .765)], 8)
    IL, IR, IF = even(il, nl + 1), even(ir, nl + 1), even(jf, nf + 1)
    E = np.concatenate([left[::-1], front[1:], right[1:]]); I = np.concatenate([IL[::-1], IF[1:], IR[1:]]); m = len(E)
    yl, yf, yr = np.linspace(.806, .838, nl + 1)[::-1], np.interp(front[:, 0], [-.58, -.45, -.2, .12], [.810, .802, .7965, .8000]), np.linspace(.810, .838, nl + 1); ye = np.concatenate([yl, yf[1:], yr[1:]])
    rows = []; K = q(5, 8, 16)
    U = I - E; U /= np.linalg.norm(U, axis=1)[:, None]; fr = np.concatenate([np.zeros(nl), np.ones(nf + 1), np.zeros(nl)])
    for d, h in ((.060, -.0150), (.022, -.0150), (.0085, -.0125), (.0020, -.0070)): rows.append(np.stack([E[:, 0] + U[:, 0] * d, ye + h, E[:, 1] + U[:, 1] * d], 1))
    ex = 1.25
    for j in range(K + 1):
        ph = PI / 2 * j / K; p, h = 1 - math.cos(ph) ** ex, math.sin(ph) ** ex; Q = E + (I - E) * p; rows.append(np.stack([Q[:, 0], ye + (ytop(Q[:, 0], Q[:, 1]) - ye) * h, Q[:, 1]], 1))
    ringed = np.array(rows).transpose(1, 0, 2); B = np.linspace(IL[-1], IR[-1], nf + 1); G = np.zeros((nl + 1, nf + 1, 3))
    for j in range(nl + 1):
        for i in range(nf + 1):
            u, v = i / nf, j / nl; p = (1 - v) * IF[i] + v * B[i] + (1 - u) * IL[j] + u * IR[j] - ((1 - u) * (1 - v) * IL[0] + u * (1 - v) * IR[0] + (1 - u) * v * IL[-1] + u * v * IR[-1]); G[j, i] = (p[0], ytop(p[0], p[1]), p[1])
    s = Sheet([ringed, G])
    def spot(x, h):  # a point of the front face at height h (0 the lower edge, 1 the crest)
        z = float(np.interp(-x, -front[:, 0], front[:, 1])); y = float(np.interp(-x, -front[:, 0], yf)); z1 = float(np.interp(-x, -IF[:, 0], IF[:, 1])); p = 1 - (1 - h ** (2 / ex)) ** (ex / 2)
        return s.near((x, y + (float(ytop(x, z + (z1 - z) * p)) - y) * h, z + (z1 - z) * p))
    # the pair of vents in the middle
    c = spot(-.030, .47); no = s.normal(c); M = frame(c, (-1, 0, 0), Vector((-1, 0, 0)).cross(no) * -1); M = M if (M.to_3x3() @ Vector((0, 0, 1))).dot(no) > 0 else frame(c, (-1, 0, 0), Vector((-1, 0, 0)).cross(no))
    O = rounded([(-.112, .0375), (-.024, .0365), (-.017, .0325), (.017, .0320), (.024, .0350), (.050, .0330), (.082, .0170), (.106, -.0110), (.116, -.0370), (-.082, -.0385)], [.004, .004, .004, .004, .004, .012, .02, .02, .004, .004], q(1, 2, 5))
    vent(s, M, O, [-.0845, -.0710, -.0575, -.0440, -.0305, .0320, .0455, .0590, .0725, .0860, .0995], -.38, tabs=(2, 7), bridge=(-.0195, .0195))
    # the loudspeaker in the top, under a fine metal mesh
    top = View((0, -1, 0), (0, 0, 1)); top.u = Vector((1, 0, 0)); sp = rounded([(-.255, 1.060), (-.215, .985), (.010, .975), (.050, 1.060)], [.016, .022, .022, .016], q(1, 3, 6)); s.hole(sp, top, depth=.006, slot='trim', col=0x101115, roll=.0025)
    W, N = lay(s, dense(sp, .012, True), top, .0004); tube(W, .0011, 'metal', DARK, n=q(4, 4, 6), closed=True, name='speaker')
    st = q(.02, .0080, .0025); x, z = np.arange(-.262, .058, st), np.arange(.968, 1.068, st); Gs = np.array([[(u, float(ytop(u, w)) - .0036, w) for w in z] for u in x]); ins = np.array([[inside(grow(sp, .0012), (u + st / 2, w + st / 2)) for w in z[:-1]] for u in x[:-1]])
    ia, ja = np.meshgrid(np.arange(len(x) - 1), np.arange(len(z) - 1), indexing='ij'); hol = ins & ((ia + ja) % 2 == 0) if S.LEVEL else ins & False
    p = perforated(Gs, hol, st * .40, .0016, 'metal', 0x3a3c43, Gs[:-1, :-1] - (0, 1, 0), name='speaker', smooth=30); keep = ins | (ins & False); lo = {i for i in range(len(p.F))}
    fx = np.array([p.V[list(f)].mean(0) for f in p.F]); p.F = [f for f, c_ in zip(p.F, fx) if inside(grow(sp, .0025), (c_[0], c_[2]))]
    defroster(s, -.428, -.038)
    # seams: one runs over the crest from the instrument to the nose and round it, with red thread
    k0, k1 = nl, nl + nf; jl = 4 + int(round(K * .70)); ii = np.arange(k0 + 2, k1 + 2); path, nor = [], []
    for i in ii:
        t = (i - k0) / nf; h = .905 - .82 * float(np.clip((t - .74) / .28, 0, 1)) ** 1.9; f = np.interp(h, np.sin(np.linspace(0, PI / 2, K + 1)) ** ex, np.arange(K + 1)) + 4; w = f - int(f); r = ringed[i]; p_ = r[int(f)] * (1 - w) + r[min(len(r) - 1, int(f) + 1)] * w; c_ = s.near(p_); path.append(c_[:]); nor.append(s.normal(c_)[:])
    x_, y_, z_ = path[0]; pre = [s.near((x, y_ - (.012 if x > .125 else 0), z_)) for x in np.linspace(.131, x_, 7)[:-1]]; path = [c_[:] for c_ in pre] + path; nor = [s.normal(c_)[:] for c_ in pre] + nor
    path, nor = np.array(path), np.array(nor); m_ = q(20, 60, 160); path, nor = even(path, m_), even(nor, m_); seam(path + nor * .0003, nor, w=.0032, rows=1)
    # name plate, and the outline of the cushion behind it
    c = spot(-.335, .36); no = s.normal(c); d = Vector(s.near(c + Vector((-.01, 0, 0)))) - Vector(s.near(c + Vector((.01, 0, 0)))); F = frame(c, d, Vector(no).cross(d) ); F = F if (F.to_3x3() @ Vector((0, 0, 1))).dot(no) > 0 else frame(c, d, d.cross(Vector(no)))
    F = F if (F.to_3x3() @ Vector((0, 1, 0))).y > 0 else F @ Matrix.Rotation(PI, 4, 'Z')
    plate(rect(.0780, .0118, .0022), .0022, 'metal', 0xb4b9c2, at(F, 0, 0, -.0006), r=.0006, seg=q(1, 2, 3), name='nameplate'); legend('V10', .0094, at(F, 0, 0, .0016), -.0262, 0, RED, 'trim', fat=.02, shear=.25, depth=.0005, res=q(1, 2, 4), name='nameplate'); legend('performance', .0083, at(F, 0, 0, .0016), .0098, .0002, 0x08080a, 'trim', fat=.012, shear=.18, depth=.0005, res=q(1, 2, 4), space=1.06, name='nameplate')
    c = Vector((-.455, float(ytop(-.455, .80)), .80)); c = Vector(s.near(c)); no = Vector(s.normal(c))
    if S.LEVEL:  # raised letters that follow the leather
        F = frame(c, Vector((-1, 0, 0)) + no * no.x, no.cross(Vector((-1, 0, 0)))); p = legend('AIRBAG', .0125, F, 0, 0, 0x3a3c44, 'soft', space=1.25, fat=.006, depth=.0004, res=q(1, 2, 3), name='airbag'); inv = np.array(F.inverted())
        for i, v in enumerate(p.V): b = Vector(s.near(v)); p.V[i] = b + Vector(s.normal(b)) * (.0003 + float((inv @ np.array([*v, 1]))[2]))
    s.part('leather', SKIN, name='pad')
    return s, E, ye, front, yf, spot


def carbonband():
    """The carbon strip that follows the wing's outer edge from the glass down to the end vent, and its bright line."""
    ts = np.linspace(.185, .97, q(12, 26, 64)); zs = np.array([decked(-.6, t)[2] for t in ts]); inner = pchip([.55, .60, .66, .72, .80, .95, 1.17], [-.560, -.566, -.580, -.594, -.600, -.590, -.566]); outer = pchip([.55, .60, .66, .72, .80, .95, 1.17], [-.6150, -.6260, -.6400, -.6470, -.6440, -.6220, -.5760]); m = q(3, 4, 8); R = []
    for t, z in zip(ts, zs):
        low = float(ease((t - .80) / .16)); a, b = float(inner(z)) - .006 * low, float(outer(z)) + .010 * low; r = []
        for j in range(m):
            x = a + (b - a) * j / (m - 1); c, du, dt = (Vector(decked(x, t)), Vector(decked(x - .002, t)) - Vector(decked(x + .002, t)), Vector(decked(x, min(1, t + .004))) - Vector(decked(x, t - .004))); n = du.cross(dt).normalized(); n = n if n.y - n.z > 0 else -n; r.append((c + n * ((.0024 if 0 < j < m - 1 else .0004) + q(.0060, .0022, 0)))[:])
        R.append(r)
    R = np.array(R); towards(grid(R, 'carbon', CARB, name='band'), (-.5, 1.4, .1)); tube(even(R[:, -1], q(10, 24, 70)), .0012, 'metal', SATIN, n=q(4, 5, 6), name='bandline')


# ------------------------------------------------------------------------------------------------ the instrument

DIALS_AT, DIALS_SIZE = (EX, .904, .527), (.296, .112)      # the picture itself (js/dials/r8.js: place); a little higher than in r8_spec, so that the hub hides less of it
H = board(DIALS_AT, 0, S.DIALS_RAKE)
GLASS = [(0, .0815), (.098, .0800), (.150, .0600), (.178, .0180), (.2005, -.0440), (.1975, -.0680), (.180, -.0735), (.104, -.0735), (.084, -.0672), (0, -.0668)]
WINDOW = [(0, .0560), (.118, .0560), (.1400, .0535), (.1470, .0420), (.1480, -.0440), (.1435, -.0550), (.110, -.0560), (0, -.0560)]


def around(half, r, g, n): return grow(even(rounded(mirrored(half), r, 6), n, True), g)


def line(half, rr, g, n):
    """An outline that starts at the top middle, so that two of them can be joined."""
    L = grow(even(rounded(mirrored(half), rr, 8), n * 4, True), g); i = int(np.argmin(np.abs(L[:, 0]) + (L[:, 1] < 0))); L = np.roll(L, -i, 0); return even(L, n, True)


def instrument():
    """The wide screen in its housing: sunken picture, two side gauges, warning lamps, carbon hoop, leather visor."""
    n = q(36, 84, 176); eye = (EX, 1.2, 0); g = lambda d: line(GLASS, .016, d, n); w = lambda d: line(WINDOW, .006, d, n)
    loft = lambda rows, slot, col, name, **k: towards(grid(np.array([np.concatenate([on(H, L, z), on(H, L[:1], z)]) for L, z in rows]), slot, col, name=name, **k), eye)
    plate(w(.001), .004, 'gloss', 0x050608, at(H, 0, 0, -.005), name='glass')          # the picture lies on this, just below H's plane
    loft([(w(0), -.001), (w(.0008), .0016), (w(.0022), .0026)], 'gloss', 0x101115, 'bezel'); loft([(w(.0022), .0026), (w(.006) * .8 + g(0) * .2, .0040), (w(.004) * .3 + g(-.002) * .7, .0090), (g(-.001), .0120)], 'trim', 0x191a1f, 'bezel')
    # bright line round the glass, heavier along the foot
    L = g(.0006); P = on(H, L, .0135); up = np.array(H.to_3x3().col[2]); foot = ease((-.036 - L[:, 1]) / .02); sweep(P, rounded([(-.0016, -.0016), (.0016, -.0016), (.0012, .0013), (-.0012, .0013)], .0006, q(1, 1, 2)), 'metal', ALU, closed=True, up=up, scale=per([(1 + 1.15 * f, 1 + .5 * f) for f in foot]), name='glassline')
    # the hoop: carbon inside, round the lip and back along the sides
    def hooped(rows):  # shallow at the foot, deep at the sides, tucked under the visor at the top
        out = []
        for d, z in rows:
            L0, L1 = g(0), g(d); v = L0[:, 1]; a = 1 - .55 * ease((v - .045) / .03) - .25 * ease((-.045 - v) / .025); b = 1 - .55 * ease((v - .020) / .05) - .70 * ease((-.030 - v) / .035) if z > .012 else np.ones(len(v)); out.append(on(H, np.concatenate([L0 + (L1 - L0) * a[:, None], (.012 + (z - .012) * b)[:, None]], 1)))
        return out
    def hoop(rows): R = hooped(rows); return towards(grid(np.array([np.concatenate([r, r[:1]]) for r in R]), 'carbon', CARB, name='hoop', smooth=60), eye, n * 4)
    hoop([(.0010, .0110), (.0030, .0215), (.0075, .0360), (.0130, .0470), (.0170, .0515), (.0200, .0525), (.0228, .0510), (.0242, .0465), (.0245, .0400), (.0245, .0100), (.0235, -.0800), (.0200, -.1700), (.0100, -.2700)])
    if S.LEVEL: tube(hooped([(.0216, .0523)])[0], .0009, 'metal', DARK, n=q(4, 4, 6), closed=True, name='hoopline')
    # side gauges: temperature on the left, fuel on the right, each in a glass inlay turned to the driver
    for sx in (-1, 1):
        B = H @ Matrix.Translation((sx * .1690, -.0165, .0072)) @ Matrix.Rotation(-sx * .20, 4, 'Y'); o = [(-.0100, .030), (.0035, .030), (.0170, -.028), (.0085, -.0345), (-.0105, -.0345)]; o = [(sx * u, v) for u, v in o]; o = o if sx < 0 else o[::-1]
        plate(rounded(o, .0035, q(1, 3, 5)), .0022, 'gloss', 0x08090c, B, r=.0005, name='sidegauge')      # their scales are live (js/dials/r8.js)
    # the strip of warning lamps under the visor
    T = at(H, 0, .0745, .0125); o = [(-.0880, .0105), (-.0740, -.0075), (-.0660, -.0095), (.0660, -.0095), (.0740, -.0075), (.0880, .0105)]
    plate(rounded(o, .004, q(1, 3, 5)), .0090, 'trim', 0x25262c, at(T, 0, 0, -.004), r=.0022, seg=q(1, 2, 4), name='lampstrip'); plate(rounded([(x * .93, y * .74 + .0005) for x, y in o], .003, q(1, 2, 4)), .0008, 'gloss', 0x0a0b0e, at(T, 0, 0, .0048), name='lampstrip')
    for i, nme in enumerate(('blinkl', 'engine', 'brake', 'oil', 'battery', 'tyre', 'belt', 'esc', 'low', 'blinkr')): icon(nme, .0088 if i in (0, 9) else .0075, at(T, 0, 0, .0058), -.0585 + i * .013, -.0016, 0x2f7a3c if i in (0, 9) else 0x3d4048 if i != 8 else 0x2f7a3c)
    visor()


def visor_at(u, w):
    """The visor's top: u -1 .. 1 from right to left, w metres back from its front edge."""
    x = EX + u * .206; z0 = .5060 + .030 * abs(u) ** 3.2; f = pchip([0, .03, .09, .18, .28, .40, .52], [.0, .0060, .0040, -.0230, -.0720, -.1300, -.1600]); return np.array([x, 1.0110 - .0360 * abs(u) ** 2.8 + float(f(w)), z0 + w])


def visor():
    us = np.linspace(-1, 1, q(13, 25, 57)); us = np.sign(us) * np.abs(us) ** .9; ws = np.array(q([.012, .10, .30, .50], [.009, .03, .09, .18, .28, .40, .52], [.009, .02, .04, .065, .09, .13, .18, .23, .28, .34, .40, .46, .52]), float); P = []
    for u in us:
        t0 = visor_at(u, 0); nose = [(-.074, -.0165), (-.020, -.0165), (-.0075, -.0155), (-.0015, -.0122), (.0004, -.0080), (.0, -.0040), (-.0030, -.0008), (-.0062, .0012)]   # back, up from the front of the top
        P.append([t0 + (0, h, -b) for b, h in nose] + [visor_at(u, w) for w in ws])
    P = np.array(P); s = Sheet([P], (EX, 1.6, -.2)); s.part('leather', HIDE, name='visor')
    for sx, r in ((-1, P[0]), (1, P[-1])):  # its underside runs in to the hoop
        c = np.array([[p + np.array(d) * [sx, 1, 1] for d in ((0, 0, 0), (.0022, -.0024, 0), (.0030, -.0070, 0), (.0020, -.0125, 0), (-.0020, -.0160, 0))] + [np.array([EX + sx * (.2040 + .0045 * t), p[1] - .0160 + (min(p[1] - .0165, max(.843, .934 - .353 * (p[2] - .539))) - p[1] + .0160) * t ** 1.5, p[2]]) for t in np.linspace(0, 1, q(2, 4, 8))[1:]] for p in r[7:]]); towards(grid(c, 'leather', 0x353536, name='visor'), (EX + sx * 3, .5, .5))
        m = c.shape[1]; e = r[7:0:-1]; e = np.stack([np.interp(np.linspace(0, len(e) - 1, m), np.arange(len(e)), e[:, k]) for k in range(3)], 1)  # and its nose is closed at the end
        towards(grid(np.array([e, (e + c[0]) / 2 + (sx * .0012, 0, -.0006), c[0]]), 'leather', HIDE, name='visor', smooth=60), (EX + sx * 3, .9, -1))
    if S.LEVEL:  # two rows of thread along the front, turning back at the corners
        for d in (.0195, .0265):
            c = 1 - d / .206; r = .10; path = [(c, .36), (c, .28), (c, .20), (c, .12), (c, d + .035)] + [(c - .16 * (1 - math.cos(a)), d + .035 * (1 - math.sin(a))) for a in np.linspace(.25, PI / 2, 5)]; path = path + [(u, d) for u in np.linspace(.66, 0, 6)]; full = path + [(-u, w) for u, w in path[-2::-1]]
            L = np.array([visor_at(u, w) for u, w in spline(full, 6)]); L = np.array([s.near(p)[:] for p in L]); N = np.array([s.normal(p)[:] for p in L]); thread(L, N)
            if d < .02: tube(even(L + (np.array([visor_at(u, w + .0035) for u, w in spline(full, 6)]) - np.array([visor_at(u, w) for u, w in spline(full, 6)])) - N * .0002, q(20, 60, 140)), .0008, 'soft', 0x08080a, n=q(4, 4, 6), name='seam')


# ------------------------------------------------------------------------------------------------ the padded limbs and what is under them

def limb(pts, ups, wide, thick, name='limb', rows=True, off=0.0, col=None):
    """A padded leather strut with clear edges, a crease and two rows of thread along its crown. off: how far the seam lies
    from the middle, as a share of the width (+ to the right of the way it runs)."""
    P = spline(pts, q(3, 6, 14)); U = spline(ups, q(3, 6, 14)); U /= np.linalg.norm(U, axis=1)[:, None]; w = spline([(a, b) for a, b in zip(wide, thick)], q(3, 6, 14))
    prof = rounded([(-.5, -1), (.5, -1), (.5, -.20), (.36, .0), (-.36, .0), (-.5, -.20)], [.1, .1, .10, .14, .14, .10], q(1, 2, 5)); sweep(P, prof, 'leather', HIDE if col is None else col, up=U, scale=per(w), name=name, smooth=50)
    if rows: T = np.gradient(P, axis=0); R = np.cross(T, U); R /= np.linalg.norm(R, axis=1)[:, None]; seam(P + U * .0003 + R * (w[:, :1] * off), U, w=.0046, deep=.0011)
    return P, U


def limbs():
    """The arc round the driver's place: up from the knee past the door-side vent, over behind the visor and down into the
    wing; and the strut from the wing down to the tunnel."""
    limb([(.6020, .795, .500), (.6000, .850, .513), (.5930, .905, .556), (.5760, .938, .640), (.5380, .953, .745), (.4600, .953, .835), (.3600, .950, .865), (.2700, .941, .835), (.2000, .922, .762), (.1600, .898, .690), (.1420, .868, .640), (.1345, .833, .604), (.1315, .797, .574)],
         [(.05, .05, -1), (.10, .15, -1), (.18, .45, -.9), (.20, .9, -.5), (.12, 1, -.25), (.04, 1, -.2), (0, 1, -.2), (-.04, 1, -.2), (-.08, 1, -.25), (-.05, 1, -.40), (.02, .9, -.6), (.06, .7, -.7), (.1, .66, -.75)],
         [.046, .046, .050, .058, .064, .066, .066, .064, .056, .049, .046, .045, .044], [.070, .075, .085, .095, .100, .100, .098, .092, .080, .066, .056, .053, .052], name='arc', off=-.06, col=SKIN)
    limb([(.6035, .792, .4965), (.6120, .715, .491), (.6270, .620, .488), (.6450, .490, .470), (.6600, .350, .462)], [(0, .05, -1), (-.05, .05, -1), (-.10, .10, -1), (-.10, .15, -1), (-.10, .05, -1)], [.050, .052, .058, .064, .066], [.068, .070, .070, .066, .066], name='strut', off=.10)
    P, U = limb([(.132, .803, .640), (.131, .787, .566), (.1275, .741, .506), (.1225, .680, .458), (.1175, .631, .424), (.1130, .607, .398)], [(.1, .6, -.8), (.1, .66, -.75), (.1, .70, -.72), (.08, .75, -.66), (.04, .86, -.5), (0, .99, -.1)], [.044, .044, .044, .041, .036, .032], [.052, .052, .050, .044, .031, .022], name='strut', off=.06)
    m = q(4, 8, 16); a = even(P, m) + (-.0135, -.012, .004); towards(grid(np.array([[a[i] * (1 - t) + np.array([.0985, .598 + .10 * (min(a[i][2], .62) - .40), a[i][2]]) * t for t in (0, .5, 1)] for i in range(m)]), 'soft', DEEP, name='strutside'), (-.4, .8, .2))
    # the panel under it, on the driver's side, with a suede pocket
    n = q(5, 10, 20); a = even(P, n) + (.0125, -.012, .004); lo = np.array([(.140, .165, z) for z in np.linspace(.80, .40, n)]); G = np.array([[a[i] * (1 - t) + lo[i] * t + np.array([.010 * math.sin(t * PI), 0, 0]) for t in np.linspace(0, 1, q(4, 6, 12))] for i in range(n)])
    s = Sheet([G], (.5, .6, .2)); view = View((-1, 0, 0), (0, 1, 0)); view.u = Vector((0, 0, 1)); o = [(.445, .235), (.700, .235), (.660, .470), (.560, .590), (.500, .600), (.445, .500)]; o = rounded(o, [.02, .02, .05, .04, .03, .04], q(1, 3, 6))
    piece = s.cut(o, view); s.patch(piece, 'soft', 0x3a3a3b, lift=-.004, name='pocket') if piece[1] else None
    for loop, closed in s.rims(lambda c: .20 < c.y < .62 and .42 < c.z < .72 and inside(grow(o, .003), (c.z, c.y))): lip(loop, s, .005, 'soft', 0x0c0d10, roll=.002, closed=closed)
    s.part('soft', SOFT, name='strutside')


def driverside():
    """Below the instrument: the knee panel, the light switch, the column with its three stalks."""
    xs = np.linspace(.145, .622, q(5, 10, 24)); pr = spline([(.530, .812), (.522, .790), (.530, .755), (.545, .705), (.566, .650), (.600, .605), (.660, .580), (.80, .565), (1.05, .555)], q(2, 3, 5)); P = np.array([[(x, y - .02 * math.exp(-((x - EX) / .09) ** 2) * float(ease((.80 - y) / .1)), z + .03 * math.exp(-((x - EX) / .10) ** 2)) for z, y in pr] for x in xs]); s = Sheet([P], (EX, .9, 0)); s.part('soft', SOFT, name='kneepanel')
    if S.LEVEL:
        for h in (.655,): L = np.array([s.hit((x, h, 0), (0, 0, 1)) or s.near((x, h, .56)) for x in np.linspace(.15, .615, 30)]); tube(L, .0010, 'soft', 0x08080a, n=5, name='seam')
    if S.LEVEL:  # a slotted grille over the cabin's thermometer, the hood release
        c = s.hit((.232, .728, 0), (0, 0, 1)); G = board(c, -.08, .32); plate(rect(.050, .022, .004), .0022, 'trim', 0x202127, at(G, 0, 0, -.0008), r=.0008, name='grille'); [plate(rect(.0016, .0150, .0007, x=i * .0042), .0004, 'trim', 0x040405, at(G, 0, 0, .0013), name='grille') for i in range(-4, 5)]
        c = s.hit((.572, .655, 0), (0, 0, 1)); G = board(c, .10, .45); plate(rect(.036, .024, .005), .0022, 'trim', 0x0c0d10, at(G, 0, 0, -.0008), r=.0006, name='release'); plate(rect(.031, .012, .004, y=-.003), .0060, 'trim', 0x25262c, at(G) @ Matrix.Rotation(.22, 4, 'X'), r=.0018, name='release'); icon('engine', .0095, at(G, 0, -.003, .0063) @ Matrix.Rotation(.22, 4, 'X'))
    # the light switch: a rotary knob in a sunken panel with keys on both sides
    c = s.hit((.538, .722, 0), (0, 0, 1)); M = board(c, .10, .30); o = rounded([(-.052, -.028), (.050, -.028), (.054, .010), (.040, .028), (-.052, .028)], .007, q(1, 3, 5))
    plate(o, .006, 'trim', 0x202127, at(M, 0, 0, -.001), r=.0016, seg=q(1, 2, 3), name='lights'); F = at(M, 0, 0, .0052)
    if S.LEVEL == 2: ribbon([[(x, y) for x, y in np.concatenate([grow(o, -.004), grow(o, -.004)[:1]])]], .0005, at(F, 0, 0, .00002), 0x0a0a0c, 'trim')
    lathe([(.0185, 0), (.0185, .0025), (.0170, .0036)], q(14, 28, 56), 'gloss', S.PIANO, F, name='lights'); ridged(F, .0148, .0030, .0125, 44, 'trim', 0x26272d, name='lights'); lathe([(.0143, .0125), (.0136, .0133), (0, .0128)], q(14, 28, 48), 'gloss', 0x101115, F, name='lights'); lathe([(.0156, .0026), (.0160, .0036), (.0150, .0040)], q(14, 28, 48), 'metal', ALU, F, name='lights')
    box((0, 0, .0142), (.0052, .0265, .0040), 'metal', SATIN, r=.0012, seg=q(1, 2, 3), M=F @ Matrix.Rotation(-.62, 4, 'Z'), name='lights'); flat([(-.0006, .008), (.0006, .008), (.0006, .0125), (-.0006, .0125)], [(0, 1, 2, 3)], 'glow', WHITE, at(F @ Matrix.Rotation(-.62, 4, 'Z'), 0, 0, .0165))
    for a, k in ((130, None), (90, 'AUTO'), (52, 'side'), (18, 'low')):
        x, y = .0245 * math.cos(math.radians(a)), .0245 * math.sin(math.radians(a))
        if k == 'AUTO': legend(k, .0050, at(F, 0, 0, .0002), x, y - .001, 0xff8a2a)
        elif k: icon(k, .0068, at(F, 0, 0, .0002), x, y - .001)
        else: ribbon([[(x + a_ * .0018, y - .002 + b_ * .0018) for a_, b_ in ring(0, 0, 1, 10)]], .0005, at(F, 0, 0, .0002), WHITE)
    for sx, k, t in ((-1, 'fog', 'fog'), (1, 'high', 'high')): key(rect(.0140, .0175, .002, x=sx * .0395, y=-.011), .0018, F); icon(k, .0072, at(F, 0, 0, .0020), sx * .0395, -.011)
    column()


def column():
    """The shroud round the steering column and its three stalks, in the wheel's own frame."""
    r = S.RAKE; C = Matrix.Translation(S.WHEEL) @ Matrix(((-1, 0, 0, 0), (0, math.cos(r), math.sin(r), 0), (0, math.sin(r), -math.cos(r), 0), (0, 0, 0, 1)))
    sq = lambda k: lambda a: 1 / (abs(math.cos(a)) ** k + abs(math.sin(a)) ** k) ** (1 / k); n = q(16, 32, 64)
    p = lathe([(.064, -.170), (.052, -.110), (.0512, -.091), (.0505, -.075), (.049, -.052), (.044, -.044), (.030, -.040)], n, 'soft', SOFT, shape=sq(3.0), name='shroud'); top = p.V[:, 1] > 0
    p.V[top, 1] *= np.interp(p.V[top, 2], [-.110, -.091, -.075, -.052, -.044], [.22, .36, .46, .58, .66]); p.move(C @ Matrix.Translation((0, -.004, 0)) @ Matrix.Diagonal((1.12, .86, 1, 1)))  # its back ducks under the screen
    lathe([(.0285, -.040), (.0280, -.033), (.022, -.033)], n, 'metal', DARK, C, name='shroud')
    if S.LEVEL: # the seam where its halves meet, two screws below
        for sx in (-1, 1): tube(on(C, [(sx * .0560, -.004, -.050), (sx * .0575, -.004, -.075), (sx * .0590, -.004, -.110), (sx * .070, -.004, -.165)]), .0009, 'soft', 0x070709, n=5, name='seam')
        for sx in (-1, 1): screw(C @ place((sx * .022, -.0470, -.088), rx=PI / 2))
    for sg, y, L, icons in ((-1, .002, .150, ('blinkl', 'high')), (1, .002, .150, ('wipe', None)), (-1, -.034, .098, ('cruise', None))):
        big = L > .12; e = Vector((sg * (.046 + L), y + (.007 if big else -.008), -.047 if big else -.058)); a = Vector((sg * .040, y, -.074)); path = spline([a[:], (sg * .070, y + .003, -.074), (sg * (.046 + L * .6), y + (.005 if big else -.004), -.061 if big else -.066), e[:]], q(2, 4, 8)); k = 1 if big else .72
        prof = rounded([(-.0095, -.0080), (.0095, -.0080), (.0085, .0050), (-.0085, .0050)], .003, q(1, 2, 4)); sweep(on(C, path), prof, 'trim', 0x222329, up=np.array(C.to_3x3().col[2]), scale=lambda t: ((.62 + .62 * float(ease(t * 1.5 - .25))) * k,) * 2, name='stalk')
        d = (e - Vector(path[-3])).normalized(); X = C @ frame(e, d, Vector((0, 0, 1)).cross(d)); o = rounded([(-.0010, -.0112 * k), (.0090 * k, -.0100 * k), (.0130 * k, -.002), (.0100 * k, .0100 * k), (-.0010, .0112 * k)], .002, q(1, 2, 4)); plate(o, .0165 * k, 'metal' if big else 'trim', SATIN if big else 0x2c2e35, at(X, 0, 0, -.0095 * k), r=.0022, seg=q(1, 2, 4), name='stalk')
        F = at(X, 0, 0, .0080 * k)  # drawings on the face, right way up
        F = F if sg > 0 else F @ Matrix.Rotation(PI, 4, 'Z')
        for i, nme in enumerate(k_ for k_ in icons if k_): icon(nme, .0088 * k, F, (-.0330 * k - i * .0135) if sg > 0 else (.0330 * k + i * .0135), .0002, WHITE)
        if big and S.LEVEL: ridged(C @ frame(Vector(path[-3]) * .25 + Vector(path[-4]) * .75 if S.LEVEL == 2 else Vector(path[-2]), Vector((0, 0, 1)).cross(d), d.cross(Vector((0, 0, 1)).cross(d)) * -1), .0118, -.0030, .0030, 30, 'trim', 0x17181c, name='stalk')


# ------------------------------------------------------------------------------------------------ the middle

def climate():
    """Three knobs with a display in the face; each stands on a gloss pod that ends in a rocker with a bright edge. Above
    them a slim strip of four keys, the seat heating at its ends."""
    x0, y0, z0 = S.CLIMATE[1]; C = board((x0, y0, z0), 0, S.CLIMATE_RAKE); n = q(16, 30, 84)
    # the strip
    o = rounded([(-.1240, .0110), (.1240, .0110), (.1290, .0200), (.1220, .0400), (-.1220, .0400), (-.1290, .0200)], .004, q(1, 2, 4)); plate(o, .0100, 'trim', 0x25262c, at(C, 0, 0, -.0420), r=.0014, seg=q(1, 2, 3), name='strip'); B = at(C, 0, 0, -.0321)
    for i, (a, b) in enumerate(((-.1180, -.0660), (-.0620, -.0020), (.0020, .0620), (.0660, .1180))):
        cut = [(a, .0150), (b, .0150), (b, .0290), (b - .006, .0350), (a + .006, .0350), (a, .0290)]; key(rounded(cut, .0022, q(1, 2, 4)), .0016, at(B, 0, 0, -.0004), col=0x1a1b20, r=.0004)
        if i in (0, 3):
            icon('heat', .0112, at(B, 0, 0, .0014), (-.1105 if i == 0 else .1105), .0240)
            for k in range(3): x = (-.1105 if i == 0 else .1105) + (k - 1) * .0042; flat([(x - .0015, .0318), (x + .0015, .0318), (x + .0015, .0324), (x - .0015, .0324)], [(0, 1, 2, 3)], 'glow', 0xff7a2a if k < 2 and i == 0 else 0x3a3d45, at(B, 0, 0, .0014))
    for i, c in enumerate(S.CLIMATE):
        M = board(c, S.CLIMATE_YAW, S.CLIMATE_RAKE); a0 = math.radians(-128); A = np.linspace(a0, a0 + math.radians(256) + TAU * 0, q(10, 24, 48)); R = .0296
        A = np.linspace(math.radians(-38), math.radians(218), q(10, 24, 48)); pod = [(R * math.cos(a), R * math.sin(a) + .0005) for a in A] + [(-.0165, -.0490), (-.0145, -.0640), (.0145, -.0640), (.0165, -.0490)]; pod = list(pod[:len(A)]) + list(rounded([pod[len(A) - 1]] + pod[len(A):] + [pod[0]], [0, .012, .006, .006, .012, 0], q(1, 3, 6))[1:-1])
        # the pod: tongue curls a little towards you at its end
        curl = lambda y: .0105 * float(ease((-.018 - y) / .046)); rows = []
        for g, z in ((-.0005, -.060), (0, -.036), (-.0002, -.0275), (-.0016, -.0252), (-.0040, -.0246)): L = grow(pod, g); rows.append(on(M, [(x, y, z + curl(y)) for x, y in np.concatenate([L, L[:1]])]))
        towards(grid(np.array(rows), 'gloss', S.PIANO, name='pod'), M @ Vector((0, .01, .4))); L = np.asarray(grow(pod, -.0040)); lv = np.concatenate([np.linspace(L[:, 1].max() - 1e-5, -.02, q(3, 5, 9)), np.linspace(-.02, L[:, 1].min() + 1e-5, q(4, 7, 16))[1:]]); towards(grid(np.array([on(M, [(x, y, -.0246 + curl(y)) for x in np.linspace(*spanx(L, y), 3)]) for y in lv]), 'gloss', S.PIANO, name='pod'), M @ Vector((0, 0, .4)))
        # bright edge down both sides of the tongue and round its end
        k = len(A); U = [pod[j] for j in range(k - max(2, k // 9), k)] + pod[k:] + [pod[j] for j in range(0, max(2, k // 9))]; U = even(U, q(10, 26, 60)); up = np.array(M.to_3x3().col[2])
        sweep(on(M, [(x, y, -.0252 + curl(y)) for x, y in U]), rounded([(-.0014, -.0030), (.0014, -.0030), (.0012, .0016), (-.0012, .0016)], .0006, q(1, 1, 3)), 'metal', ALU, up=up, scale=lambda t: (.35 + .85 * math.sin(PI * t) ** .6,) * 2, name='podline')
        # the rocker itself
        T = M @ Matrix.Translation((0, -.0490, -.0166)) @ Matrix.Rotation(-.26, 4, 'X'); key(rounded([(-.0112, -.0110), (.0112, -.0110), (.0132, .0095), (-.0132, .0095)], .0022, q(1, 2, 4)), .0032, at(T, 0, 0, -.0030), col=0x121317, slot='gloss', r=.0007); F = at(T, 0, 0, .0004)
        if i < 2 and i == 1: legend('OFF', .0062, F, 0, -.0022)
        else: icon('defrost' if i == 2 else 'rear', .0088, F, 0, .0006); legend('MAX' if i == 2 else 'REAR', .0036, F, 0, -.0060, res=1)
        flat([(-.0035, -.0092), (.0035, -.0092), (.0035, -.0086), (-.0035, -.0086)], [(0, 1, 2, 3)], 'glow', WHITE if i == 1 else 0xff7a2a if i == 0 else 0x3a3d45, F)
        # the knob: bright collar, ridged barrel, polished face ring round a sunken black display
        lathe([(.0278, -.0250), (.0278, -.0222), (.0270, -.0206), (.0256, -.0202)], n, 'metal', ALU, M, name='knob'); lathe([(.0254, -.0206), (.0254, -.0188), (.0244, -.0184)], n, 'gloss', 0x0a0b0d, M, name='knob')
        [ridged(M, .0246, a, b, 100, 'trim', 0x24252a, h=.022, bev=.0004, name='knob') for a, b in (((-.0186, -.0146), (-.0142, -.0102), (-.0098, -.0056)) if S.LEVEL == 2 else ((-.0186, -.0056),))]; lathe([(.0240, -.0058), (.0244, -.0050), (.0244, -.0032), (.0239, -.0008), (.0229, .0010), (.0216, .0018), (.0203, .0016), (.0195, .0006), (.0191, -.0012)], n, 'metal', ALU, M, name='knob')
        lathe([(.0193, -.0010), (0, -.0010)], q(16, 32, 64), 'gloss', 0x050608, M, name='display')


def centre(front, yf):
    """Behind the knobs, the ledge under the wing, the glovebox, the lamp line."""
    # the dark wall behind the knobs, from the wing down to the tunnel
    G = np.array([[(x, y, z + dz) for z, y in ((.640, .800), (.578, .772), (.560, .740), (.562, .690), (.590, .640), (.640, .600))] for x, dz in [(x, 0) for x in np.linspace(.125, -.158, q(3, 5, 9))] + [(-.163, .004), (-.165, .015), (-.166, .10)]]); towards(grid(G, 'soft', DEEP, name='wall'), (0, .8, 0))
    # the ledge: a second, thinner blade under the first
    fx = lambda x: float(np.interp(-x, -front[:, 0], front[:, 1])); fy = lambda x: float(np.interp(-x, -front[:, 0], yf)); xs = np.linspace(-.166, -.700, q(9, 18, 40)); end = lambda x: float(ease((-x - .50) / .20))
    pr = [(.050, .010), (.022, .0035), (.0140, -.0030), (.0118, -.0120), (.0125, -.0300), (.0165, -.0385), (.026, -.0430), (.060, -.0440)]; P = []
    for x in xs: z, y = fx(max(x, -.575)) - .03 * end(x), fy(max(x, -.575)) - .0165 - .006 * end(x); P.append([(x, y + h, z + d) for d, h in spline(pr, q(1, 2, 4))])
    P = np.array(P); s = Sheet([P], (-.3, .9, -.3)); s.part('soft', SOFT, name='ledge'); r = P[0]; towards(Part(np.concatenate([r, [r.mean(0) + (0, 0, .02)]]), [(j, j + 1, len(r)) for j in range(len(r) - 1)], 'soft', SOFT, name='ledge'), (.2, .75, .4))
    L = np.array([(x, fy(max(x, -.575)) - .0205 - .006 * end(x), fx(max(x, -.575)) + .0118 - .03 * end(x)) for x in xs if x > -.598]); tube(even(L, q(8, 20, 50)), .0007, 'glow', 0x8a141c, n=q(4, 5, 6), name='ambient')
    # the glovebox: lid with a shut line, a satin pull in a dish, a bright lower edge
    xs = np.linspace(-.150, -.690, q(7, 14, 34)); Q = []
    for x in xs: z, y = fx(max(x, -.575)) - .03 * end(x), fy(max(x, -.575)) - .0165; Q.append([(x, y + h, z + d) for d, h in spline([(.050, -.0420), (.034, -.0480), (.0315, -.0640), (.034, -.0950), (.042, -.1300), (.050, -.1500), (.062, -.1590), (.090, -.1620), (.20, -.1600), (.45, -.1500)], q(1, 3, 6))])
    Q = np.array(Q); g = Sheet([Q], (-.3, .7, -.2)); v = View((0, 0, 1), (0, 1, 0)); v.u = Vector((-1, 0, 0)); v.o = Vector((0, 0, 0))
    y = lambda x, h: fy(max(x, -.575)) - .0165 + h
    lid = rounded([(.196, y(-.196, -.054)), (.470, y(-.47, -.054)), (.655, y(-.655, -.056)), (.640, y(-.64, -.145)), (.235, y(-.235, -.145))], [.008, 0, .015, .02, .02], q(1, 3, 6)); p = g.cut(lid, v)
    if p[1]:
        g.patch(p, 'soft', HIDE, lift=.0008, name='glovebox')
        for loop, closed in g.rims(lambda c: inside(grow(lid, .004), (-c.x, c.y)) and c.z < .75): lip(loop, g, .006, 'trim', 0x050506, roll=.0012, closed=closed); tube([(c - g.normal(c) * .0016)[:] for c in straighten(loop, closed=closed)], .0012, 'trim', 0x040405, n=q(3, 4, 5), closed=closed, name='gap')
    c = g.hit((-.262, y(-.262, -.082), 0), (0, 0, 1)); no = g.normal(c); M = frame(c, (-1, 0, 0), (0, 1, 0)); M = frame(c, (-1, 0, 0), Vector(no).cross(Vector((-1, 0, 0))))
    o = [(-.040, .0100), (.022, .0130), (.036, .0130), (.020, -.0125), (-.028, -.0125), (-.0445, .0030)]; plate(rounded(grow(np.array(o)[::-1], .0035), .004, q(1, 2, 4)), .0030, 'trim', 0x0b0c0e, at(M, 0, 0, -.0012), r=.0010, name='pull'); plate(rounded(o[::-1], .003, q(1, 2, 4)), .0030, 'metal', SATIN, at(M, -.002, 0, .0012) @ Matrix.Rotation(.05, 4, 'X'), r=.0011, seg=q(1, 2, 4), name='pull')
    F = at(M, -.004, 0, .0046) @ Matrix.Rotation(.05, 4, 'X'); lathe([(.0072, 0), (.0066, .0008), (.0058, .0002), (0, -.0002)], q(10, 20, 36), 'metal', 0x858b95, F, name='pull'); icon('lock', .0066, at(F, 0, 0, .0006), 0, 0, 0x1a1b1f, 'trim')
    g.part('soft', 0x1e1f24, name='underdash')


def tunnel():
    """The front of the tunnel: four keys, the storage lid with its pull, the passenger's rail."""
    top = lambda z: .600 + .10 * (z - .40); xs = np.linspace(-.098, .098, q(2, 4, 8)); pr = [(.400, 0), (.409, .0002), (.4125, .0045), (.4155, .0062), (.4430, .0098), (.4465, .0090), (.4480, .0040), (.4500, .0028), (.60, .004), (.66, .010)]
    xs = [(-.1010, -.018), (-.1005, -.0012), (-.0990, 0)] + [(x, 0) for x in xs[1:-1]] + [(.0990, 0), (.1005, -.0012), (.1010, -.018)]  # its edges tuck in beside the rails
    towards(grid(np.array([[(x, top(z) + h + e, z) for z, h in pr] for x, e in xs]), 'trim', 0x202127, name='tunneltop', smooth=25), (0, 3, 0))
    tilt = math.atan2(.0036, .0275) + math.atan(.10); K = Matrix.Translation((0, top(.4292) + .0081, .4292)) @ Matrix.Rotation(PI, 4, 'Y') @ Matrix.Rotation(-PI / 2 + tilt, 4, 'X')
    for i, n in enumerate(('halt', 'esc', 'hazard', 'exhaust')):
        x = (i - 1.5) * .0455; key(rect(.0425, .0225, .0016, x=x), .0024, at(K, 0, 0, -.0006), r=.0006); F = at(K, 0, 0, .0020)
        if n == 'hazard': icon(n, .0135, F, x, .0002, RED, w=.16)
        elif n == 'exhaust': icon(n, .0135, F, x, 0)
        else: icon(n, .0105, F, x - .0085, 0); legend('OFF', .0068, F, x + .0078, 0)
        flat([(x - .004, -.0092), (x + .004, -.0092), (x + .004, -.0085), (x - .004, -.0085)], [(0, 1, 2, 3)], 'glow', 0xff7a2a if n == 'exhaust' else 0x34373f, F)
        if i: box((x - .02275, 0, .0012), (.0010, .021, .0016), 'metal', SATIN, r=.0003, seg=1, M=K, name='key')
    # lid
    o = rounded([(-.090, .4545), (.090, .4545), (.0935, .5700), (-.0935, .5700)], .008, q(1, 3, 6)); Fz = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1))); M = Matrix.Translation((0, top(.40) + .003, 0)) @ Matrix(((-1, 0, 0, 0), (0, .10, 1, -.04), (0, 1, 0, 0), (0, 0, 0, 1)))
    plate(o, .0050, 'leather', HIDE, M, r=.0018, seg=q(1, 2, 4), name='lid');
    if S.LEVEL: P = on(M, grow(o, .0012), .0004); tube(P, .0010, 'trim', 0x050506, n=5, closed=True, name='gap')
    path = on(M, spline([(-.066, .4585), (-.058, .4600), (0, .4605), (.058, .4600), (.066, .4585)], q(2, 4, 8)), .0062); sweep(path, rounded([(-.0050, -.0025), (.0050, -.0025), (.0042, .0024), (-.0042, .0030)], .0014, q(1, 2, 4)), 'metal', ALU, up=(0, 1, .1), scale=lambda t: (.6 + .4 * min(1, 8 * min(t, 1 - t)), 1), name='pull')
    # the passenger's rail and wall
    limb([(-.1120, .606, .400), (-.1125, .612, .455), (-.1130, .618, .520), (-.1140, .626, .620)], [(0, .99, -.1)] * 4, [.030, .030, .030, .030], [.022] * 4)
    towards(grid(np.array([[(-.127, .598, z), (-.133, .42, z), (-.140, .165, z)] for z in np.linspace(.40, .80, q(2, 4, 8))]), 'soft', SOFT, name='tunnelside'), (-1, .5, .5))


def cabin():
    """Everything in front of you that stays still."""
    with gather() as g: deck(); s, E, ye, front, yf, spot = pad(); carbonband(); instrument(); limbs(); driverside(); climate(); centre(front, yf); tunnel()
    tone(g)


# ------------------------------------------------------------------------------------------------ steering wheel
# Its own frame: x to the driver's right, y up the wheel, z towards the driver. The rim follows the numbers in r8_spec, by
# which the game places the hands.

RR, TR, SQ, FLOOR, RISE, SINK = S.RIM_R, S.RIM_TUBE, 2.2, -S.RIM_R * .87, .008, -.008      # as in js/r8.js. The middle of the rim lies RISE above the axis, the hub SINK below it, as in the real wheel


def rim_out(th):
    """The middle line of the rim, th from the top, clockwise for the driver; the flat foot runs into the round softly."""
    s, c = math.sin(th), math.cos(th); k = (abs(s) ** SQ + abs(c) ** SQ) ** (-1 / SQ); x, y = RR * s * k, RR * c * k
    return x, (y + FLOOR + math.sqrt((y - FLOOR) ** 2 + .00012)) / 2 + RISE


def tube_at(th, a, lift=0.0):
    """A point of the rim's skin: a = 0 outwards, a quarter turn towards the driver. Thumb rests at ten and two, fuller grips."""
    x, y = rim_out(th); xa, ya = rim_out(th - .002); xb, yb = rim_out(th + .002); l = math.hypot(xb - xa, yb - ya); nx, ny = -(yb - ya) / l, (xb - xa) / l
    phi = abs(math.atan2(math.sin(th), math.cos(th))); palm = math.exp(-((phi - 1.45) / .50) ** 2); thumb = math.exp(-((phi - 1.02) / .15) ** 2); r = TR * (.95 + .13 * palm) + lift
    u = math.cos(a) * r - .0050 * thumb * (1 - math.cos(a)) * .5; v = math.sin(a) * r * (1.0 + .05 * palm); return x + nx * u, y + ny * u, v


def rim():
    """The rim: punched leather in four pieces, sewn together on the inner side with crossed red thread."""
    n, m = q(56, 104, 408), q(8, 12, 26); a0, a1 = math.radians(-24), math.radians(206); th = np.linspace(0, TAU, n + 1)
    if S.LEVEL < 2:
        G = np.array([[tube_at(t, a) for a in np.linspace(0, TAU, m, endpoint=False)] for t in th[:-1]]); G = np.concatenate([G, G[:1]]); p = grid(G, 'leather', HIDE, wrap=True, name='rim', smooth=70); outward_ring(p, G)
        if S.LEVEL:  # punched, as far round as the driver sees
            V, F, r = [], [], .10
            for i in range(n):
                if min(abs(math.degrees(min(th[i], TAU - th[i])) - d) for d in (45, 139)) < 2.5: continue
                for j in (*range(8), m - 1):
                    A, B, C, D = G[i, j], G[i + 1, j], G[i, (j + 1) % m], G[i + 1, (j + 1) % m]; N = np.cross(B - A, C - A); N /= np.linalg.norm(N); N = N if N.dot((A + D) / 2 - G[i].mean(0)) > 0 else -N; a_, b_ = (B - A) / np.linalg.norm(B - A) * .0011, (C - A) / np.linalg.norm(C - A) * .0011; ok = np.cross(a_, b_).dot(N) > 0
                    for u, v in ((.17, .25), (.67, .25), (.42, .75)):
                        c = (A * (1 - u) + B * u) * (1 - v) + (C * (1 - u) + D * u) * v + N * .00025; k = len(V); V += [c - a_, c - b_, c + a_, c + b_]; F.append((k, k + 1, k + 2, k + 3) if ok else (k + 3, k + 2, k + 1, k))
            Part(np.array(V), F, 'soft', 0x050506, name='pricks')
    else:
        A = np.linspace(a0, a1, m + 1); G = np.array([[tube_at(t, a) for a in A] for t in th]); C = np.array([rim_out(t) for t in th]); C = np.concatenate([C, np.zeros((len(C), 1))], 1)
        i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); d = np.degrees((th[:-1] + th[1:]) / 2); d = np.minimum(d, 360 - d); clear = np.min(np.abs(d[:, None] - np.array([[45, 139]])), axis=1) > .8
        mask = ((i + j) % 2 == 0) & (j > 0) & (j < m - 1) & clear[:, None] & ~np.isin(j, (17, 18)); perforated(G, mask, .00072, .0010, 'leather', HIDE, C[:-1, None, :], name='rim', smooth=42)
        B = np.linspace(a1 - .02, a0 + TAU + .02, 9); K = np.array([[tube_at(t, a) for a in B] for t in th[::4]]); p = grid(K, 'leather', HIDE, name='rimback', smooth=70); outward_ring(p, np.array([[tube_at(t, a) for a in np.linspace(0, TAU, 8, endpoint=False)] for t in th[::4]]))
    for d in (45, 139):  # cross seams
        for sg in (-1, 1):
            t = math.radians(d) * sg; tube([tube_at(t, a, .0001) for a in np.linspace(0, TAU, q(8, 14, 36), endpoint=False)], .0008, 'soft', 0x08080a, n=q(3, 4, 6), closed=True, name='seam')
    a = 2.58; k = q(0, 100, 400)
    if k: tube([tube_at(t, a, .0) for t in np.linspace(0, TAU, k, endpoint=False)], .0006, 'soft', 0x08080a, n=4, closed=True, name='seam')
    w = .125
    for t in np.arange(0, TAU, q(0, .046, .0215)) if S.LEVEL else ():
        for sg in ((1,) if S.LEVEL < 2 else (1, -1)):
            h = q(.0, .023, .0102); P = np.array([tube_at(t + h * f * sg, a + w * f, l) for f, l in (((-1, .0002), (1, .0002)) if S.LEVEL < 2 else ((-1, -.0004), (-.72, .0005), (0, .0008 if sg > 0 else .0011), (.72, .0005), (1, -.0004)))])
            k_ = q(3, 3, 5); outward_ring(tube(P, q(.0005, .0005, .00046), 'soft', RED, n=k_, caps=False, name='stitch'), np.repeat(P[:, None], k_, 1), 1)


def outward_ring(p, R, step=7):
    """Faces of a piece of the rim look away from the rim's own middle line."""
    s = 0; C = R.mean(1)
    for f in p.F[::step]:
        a, b, c = p.V[f[0]], p.V[f[1]], p.V[f[2]]; m_ = (a + b + c) / 3; o = C[np.argmin(((C - m_) ** 2).sum(1))]; s += np.dot(np.cross(b - a, c - a), m_ - o)
    if s < 0: p.F = [f[::-1] for f in p.F]


ARM = [(.018, .0415, -.014, .0110), (.040, .0440, -.006, .0110), (.074, .0435, .0005, .0120), (.106, .0390, .0020, .0120), (.1320, .0310, .0015, .0115), (.1480, .0150, .0005, .0105), (.1555, .0000, -.0005, .0100), (.1500, -.0118, .0000, .0095), (.1260, -.0148, .0015, .0085),
       (.0960, -.0158, .0030, .0085), (.0730, -.0180, .0035, .0110), (.0585, -.0290, .0035, .0125), (.0480, -.0480, .0035, .0125), (.0395, -.0720, .0045, .0125), (.0345, -.0950, .0085, .0115), (.0320, -.1110, .0150, .0100), (.0280, -.1235, .0182, .0088), (.0190, -.1325, .0188, .0080), (0, -.1355, .0190, .0078), (-.004, -.1355, .0190, .0078)]


def sunk(y): return y - .0115 * float(ease((-.030 - y) / .06))      # what hangs below the hub reaches down to the foot of the rim


def spokes():
    """The bright frame of the spokes: along the top of the button panels, back under them and down round the R8 plate."""
    for sg in (-1, 1):
        L = spline([(x, sunk(y), z, w_) for x, y, z, w_ in ARM], q(2, 4, 12)); P = L[:, :3] * [sg, 1, 1]; w = [(a / .012, 1) for a in L[:, 3]]
        prof = rounded([(-.0060, -.0060), (.0060, -.0060), (.0060, .0012), (.0036, .0038), (-.0036, .0038), (-.0060, .0012)], [.001, .001, .0016, .0014, .0014, .0016], q(1, 2, 4)); sweep(P, prof, 'metal', 0xb9bec7, up=(0, 0, 1), scale=per(w), name='spoke', smooth=38)
        if S.LEVEL: e = L[len(L) // 12: len(L) * 11 // 18]; sweep(e[:, :3] * [sg, 1, 1] + (0, 0, .0036), [(-.0009, -.0004), (.0009, -.0004), (.0006, .0004), (-.0006, .0004)], 'metal', 0xe6e9ee, up=(0, 0, 1), name='spoke')
        # black carrier behind the panel and at the root of the arm
        o = [(.044, .046), (.075, .0465), (.130, .0330), (.1540, .0060), (.1545, -.0060), (.145, -.0130), (.060, -.0220), (.044, -.0300)]; o = [(sg * x, y) for x, y in o]; plate(rounded(o if sg < 0 else o[::-1], .004, q(1, 2, 4)), .0085, 'trim', 0x131418, at(Matrix(), 0, 0, -.0075), r=.0012, name='carrier')
        panel(sg); satellites(sg)
    # the plate at the foot of the wheel
    B = at(Matrix(), 0, -.0115, 0); o = [(-.0265, -.1085), (.0265, -.1085), (.0225, -.1290), (.0165, -.1325), (-.0165, -.1325), (-.0225, -.1290)]; plate(rounded(o, .003, q(1, 2, 5)), .0230, 'trim', 0x1b1c21, at(B, 0, 0, -.004), r=.0012, seg=q(1, 2, 3), name='foot'); plate(rounded([(-.0200, -.1130), (.0200, -.1130), (.0172, -.1272), (-.0172, -.1272)], .002, q(1, 2, 4)), .0008, 'gloss', 0x08090b, at(B, 0, 0, .0187), r=.0003, name='foot'); slash(at(B, 0, 0, .0194), .0104, .0009, .0012, -.1201, col=0xeceff3)


def panel(sg):
    """Keys, wheel and rocker of one spoke. sg -1 left, +1 right."""
    M = Matrix.Translation((0, 0, .0020)); X = lambda o: rounded([(sg * x, y) for x, y in (o if sg > 0 else o)][::1 if sg < 0 else -1], .0016, q(1, 2, 4)); k = lambda o, h=.0052, col=0x212227: key(X(o), h, M, col, r=.0009, name='key'); F = at(M, 0, 0, .0054)
    plate(X([(.0740, .0385), (.1290, .0290), (.1492, .0045), (.1488, -.0072), (.1400, -.0100), (.0860, -.0122)]), .0024, 'gloss', 0x08090b, at(M, 0, 0, -.0010), r=.0005, name='panel')
    k([(.0762, .0368), (.1050, .0318), (.1045, .0172), (.0800, .0172)]); k([(.1062, .0316), (.1282, .0276), (.1372, .0172), (.1057, .0172)]); k([(.0803, .0160), (.1052, .0160), (.1072, .0036), (.0836, .0036)]); k([(.0840, .0024), (.1074, .0024), (.1092, -.0098), (.0872, -.0108)])
    # the wheel you roll with your thumb, in a dished rocker
    o = [(.1070, .0160), (.1382, .0160), (.1474, .0040), (.1470, -.0056), (.1395, -.0080), (.1108, -.0096)]; k(o, .0038, 0x1a1b20); T = X([(.1100, .0135), (.1368, .0135), (.1450, .0034), (.1446, -.0040), (.1388, -.0058), (.1132, -.0070)]); plate(T, .0004, 'gloss', 0x0b0c0f, at(M, 0, 0, .0038), name='panel')
    if S.LEVEL: ribbon([np.concatenate([T, T[:1]])], .0006, at(M, 0, 0, .00425), 0x3a3d45, 'metal')
    R = at(M, sg * .1310, .0040, .0010) @ Matrix.Rotation(PI / 2, 4, 'Y'); n = 26; lathe([(.0050, -.0048), (.0060, -.0042), (.0064, 0), (.0060, .0042), (.0050, .0048)], n * q(1, 2, 4) if S.LEVEL else 12, 'metal', 0x8d939d, R, shape=(lambda a: 1 + (.045 if math.cos(a * n) > .1 else -.03)) if S.LEVEL == 2 else (lambda a: 1 + .035 * (round(a * n * 2 / TAU) % 2)) if S.LEVEL else None, smooth=18, name='roller'); plate(rounded([(sg * .1310 - .0057, -.0045), (sg * .1310 + .0057, -.0045), (sg * .1310 + .0057, .0125), (sg * .1310 - .0057, .0125)], .0012), .0003, 'gloss', 0x030304, at(M, 0, 0, .0043), name='panel')
    if sg < 0:
        icon('right', .0062, F, -.0900, .0262); icon('left', .0062, F, -.1175, .0232); legend('VIEW', .0052, F, -.0945, .0098); icon('back', .0072, F, -.0975, -.0036); G = at(M, 0, 0, .0044); legend('OK', .0046, G, -.1160, .0036); icon('left', .0040, G @ place((-.1158, .0088, 0), rz=-PI / 2)); icon('left', .0040, G @ place((-.1164, -.0018, 0), rz=PI / 2))
        ribbon([arc(-.1395, .0040, .0026, 90, 270, 6)], .0005, G, WHITE)
    else:
        icon('phone', .0076, F, .0905, .0262); icon('voice', .0080, F, .1180, .0232); icon('mute', .0056, F, .0885, .0098); legend('NAV', .0050, F, .0972, .0098); icon('star', .0062, F, .0975, -.0036); G = at(M, 0, 0, .0044); icon('mute', .0046, G, .1193, .0036); ribbon([[(.1172, .0090), (.1212, .0090)], [(.1192, .0070), (.1192, .0110)], [(.1174, -.0022), (.1214, -.0022)]], .0005, G, WHITE); icon('next', .0044, G, .1406, .0036); icon('prev', .0040, G, .1134, .0038)


def satellites(sg):
    """Round buttons on short stalks: drive select and the performance ring on the left, engine start and the exhaust on the right."""
    o = [(.0490, -.0235), (.0680, -.0215), (.0930, -.0265), (.0955, -.0480), (.0800, -.0580), (.0755, -.0800), (.0600, -.0845), (.0440, -.0700)]; o = [(sg * x, y) for x, y in o]; plate(rounded(o if sg < 0 else o[::-1], .009, q(1, 3, 6)), .0110, 'trim', 0x1a1b20, at(Matrix(), 0, 0, -.0100), r=.0030, seg=q(1, 2, 4), name='satellite')
    n = q(16, 32, 72); M = Matrix.Translation((sg * .0820, -.0372, .0010)) @ Matrix.Rotation(sg * -.10, 4, 'Y'); r = .0162
    lathe([(r * .95, -.0110), (r * 1.02, -.0090), (r * 1.02, .0040), (r * .985, .0075), (r * .93, .0088), (r * .87, .0084), (r * .85, .0062)], n, 'metal', ALU, M, name='satellite')
    face = [(r * .855, .0060), (r * .85, .0088), (r * .80, .0100), (r * .60, .0106), (r * .30, .0109), (0, .0110)]; lathe(face[:q(4, 5, 6) - 1] + [face[-1]], n, 'gloss' if sg > 0 else 'trim', 0xc4101c if sg > 0 else 0x222328, M, name='satellite')
    F = at(M, 0, 0, .0112)
    if sg > 0: legend('START', .0054, F, 0, .0050, res=q(1, 2, 5)); legend('ENGINE', .0038, F, 0, 0, res=q(1, 1, 4)); legend('STOP', .0054, F, 0, -.0050, res=q(1, 2, 5))
    else: legend('drive', .0062, F, 0, .0030, res=q(1, 1, 3)); legend('select', .0056, F, 0, -.0034, res=q(1, 1, 3))
    M = Matrix.Translation((sg * .0655, -.0705, .0010)) @ Matrix.Rotation(sg * -.10, 4, 'Y'); r = .0116
    if sg < 0:  # a ring that turns: the performance programmes
        lathe([(r * .92, -.0110), (r, -.0090), (r, -.0010)], n, 'metal', DARK, M, name='satellite'); ridged(M, r * 1.10, -.0012, .0074, 40, 'metal', ALU, h=.045, bev=.0008, name='satellite'); lathe([(r * 1.03, .0074), (r * .98, .0088), (r * .90, .0090), (r * .86, .0076)], n, 'metal', ALU, M, name='satellite')
    else: lathe([(r * .95, -.0110), (r * 1.02, -.0090), (r * 1.02, .0040), (r * .98, .0070), (r * .92, .0080), (r * .86, .0074), (r * .84, .0056)], n, 'metal', ALU, M, name='satellite')
    lathe([(r * .86, .0056), (r * .84, .0080), (r * .60, .0090), (0, .0093)], n, 'trim', 0x222328, M, name='satellite'); F = at(M, 0, 0, .0095)
    if sg > 0: icon('exhaust', .0120, F, 0, .0004, w=.14)
    elif S.LEVEL:
        V, G = [], []
        for i in range(4):
            for j in range(5):
                if (i + j) % 2 == 0: x, y = -.0040 + i * .0020 + (j - 2) * .0004, -.0045 + j * .0018; k = len(V); V += [(x, y), (x + .0020, y), (x + .0024, y + .0018), (x + .0004, y + .0018)]; G.append((k, k + 1, k + 2, k + 3))
        flat(V, G, 'glow', WHITE, F)


def hub():
    """The airbag's cushion: leather sewn round a bright ring, the maker's diamonds in the middle."""
    n = q(24, 48, 120); C = at(Matrix(), 0, SINK, 0); lathe([(.052, -.062), (.0610, -.048), (.0640, -.030), (.0648, -.012), (.0644, .0020), (.0622, .0100), (.0588, .0146), (.0572, .0160), (.0560, .0159), (.0545, .0168), (.0500, .0184), (.0460, .0190)], n, 'leather', HIDE, C, name='hub', smooth=60)
    if S.LEVEL: c = np.array([(math.cos(t) * .0566, math.sin(t) * .0566 + SINK, .01585) for t in np.linspace(0, TAU, n * 2 + 1)]); tube(c[:-1], .00055, 'soft', 0x08080a, n=4, closed=True, name='seam'); [thread((c - (0, SINK, 0)) * [k, k, 1] + (0, SINK, dz), (0, 0, 1), 0x77757a, gap=.0040, ln=.0028) for k, dz in ((.962, .0010), (1.045, -.0012))]
    lathe([(.0462, .0185), (.0460, .0204), (.0452, .0212), (.0436, .0212), (.0428, .0203), (.0426, .0185)], n, 'metal', 0xe4e7ec, C, name='hubring'); lathe([(.0428, .0190), (.0405, .0186), (.0300, .0180), (.0150, .0178), (0, .0178)], n, 'leather', INNER, C, name='hub')
    diamonds(at(C, 0, .0012, .0186), .0610, col=0xf0f2f5); legend('AIRBAG', .0058, at(C, 0, 0, .0181), 0, -.0215, 0x6b6a6f, 'soft', space=1.25, fat=.006, depth=.0004, res=q(1, 1, 2))
    lathe([(0, -.066), (.046, -.066), (.053, -.060)], q(12, 20, 32), 'trim', 0x15161a, C, name='hubback')


def wheel():
    with gather() as g: rim(); spokes(); hub()
    tone(g, {'leather': (1.00, 1.09, 1.05), 'soft': (.95, 1.11, 1.06), None: (1.02, 1.08, 1.00)})


def paddle(sg):
    """A blade of brushed aluminium behind the spoke; its upper end bends towards your fingertips and carries the sign
    (origin: its pivot, see js/r8.js)."""
    vs = np.linspace(0, 1, q(6, 11, 27)); V = lambda t: -.026 + .072 * t; li = pchip([0, .10, .45, .80, .95, 1], [-.0130, -.0180, -.0215, -.0275, -.0285, -.0265]); lo = pchip([0, .10, .45, .80, .93, 1], [.0080, .0170, .0270, .0265, .0215, .0150]); rows = []
    us = np.array(q([0, .5, 1], [0, .06, .5, .94, 1], [0, .03, .08, .20, .35, .5, .65, .80, .92, .97, 1]), float); th = lambda u: .0024 * min(1, 6 * min(u, 1 - u) + .35)
    z = lambda t, u: .0080 * u ** 3 + .0105 * max(0, t - .66) / .34 - .001
    for t in vs:
        a, b = float(li(t)), float(lo(t)); e = min(1, .4 + 8 * min(t, 1 - t)); F_ = [(sg * (a + (b - a) * u), V(t), z(t, u) + th(u) * e) for u in us]; B_ = [(sg * (a + (b - a) * u), V(t), z(t, u) - th(u) * e) for u in us[::-1]]; rows.append(F_ + B_)
    p = grid(np.array(rows), 'metal', 0xc3c7ce, wrap=True, name='paddle', smooth=35); m = len(rows[0]); Part(np.array(rows[0] + rows[-1]), [tuple(range(m)), tuple(range(m, 2 * m))[::-1]], 'metal', 0xc3c7ce, name='paddle')
    s = sum(np.dot(np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]]), p.V[f[0]] - (p.V.mean(0))) for f in p.F)
    if s < 0: p.F = [f[::-1] for f in p.F]
    # its sign, let into the metal where it can be seen
    M = Matrix.Translation((sg * -.0050, V(.925), z(.925, .5) + .00265)) @ Matrix.Rotation(-math.atan(.0105 / (.34 * .072)), 4, 'X'); box((0, 0, 0), (.0085, .0017, .0006), 'trim', 0x101012, r=0, seg=1, M=M, name='paddle')
    if sg > 0: box((0, 0, 0), (.0017, .0080, .0006), 'trim', 0x101012, r=0, seg=1, M=M, name='paddle')
    box((sg * -.0060, -.012, -.0050), (.020, .040, .0070), 'trim', 0x15161a, r=.002, seg=q(1, 1, 2), name='paddle')
