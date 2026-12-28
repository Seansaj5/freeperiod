"""Everything set into the nose of the R8: lamps, grille, corner intakes, lip, slits, badges, sensors.

build(s, c) makes the left half (it is mirrored), middle(s, c) what runs across the middle and everything with words on it.
Shapes are drawn on a board in front of the car (x, y in metres) and laid on the body by a Sheet, so they follow its surface.
"""
import math, os
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import r8_spec as S

FV, SV, TV = FrontView(), SideView(), TopView()
INTER = os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles', 'fonts', 'Inter.woff2')  # an open font that comes with Blender
ICE, EDGE, SOFT, BLUE, AMBER = 0xeaf3ff, 0x8fb2e6, 0x86a5cc, 0x2f6cff, 0xb9691c
JET, COAL, SHADE = 0x0b0c10, 0x15171c, 0x050507
CHROME, FIN = 0xd3d8df, 0x3b4048

# outlines, all the way round and counter-clockwise as seen from the front
MOUTH = [(-S.GRILLE[4][0], S.GRILLE[4][1])] + S.GRILLE[4:0:-1] + [(-x, y) for x, y in S.GRILLE[1:4]]
MOUTH_R = [.020, .020, .050, .016, .022, .022, .016, .050]
LAMP, LAMP_R = S.HEADLAMP, [.012, .010, .012, .008]
SIDE, SIDE_R = S.INTAKE, [.016, .020, .014, .016]


# ------------------------------------------------------------------------------------------------ tools

class Sheet:
    """The body's front over a rectangle of the board, looked up quickly: sheet(points, depth) lies depth behind it."""

    def __init__(s, skin, x0, x1, y0, y1, back=(0, 0, -1), step=.008):
        s.d = np.array(Vector(back).normalized())
        s.nx, s.ny = int((x1 - x0) / step) + 2, int((y1 - y0) / step) + 2
        s.lo, s.k = np.array([x0, y0]), np.array([(x1 - x0) / (s.nx - 1), (y1 - y0) / (s.ny - 1)])
        Z = np.full((s.nx, s.ny), np.nan)
        for i in range(s.nx):
            for j in range(s.ny):
                h = skin.hit((x0 + i * s.k[0], y0 + j * s.k[1], 4), (0, 0, -1))
                if h and h.z > 1.0: Z[i, j] = h.z
        for j in range(s.ny):  # beyond the corner of the car the sheet runs on in the direction it had
            for i in range(1, s.nx):
                if np.isnan(Z[i, j]): Z[i, j] = Z[i - 1, j] - .012
        s.Z = np.nan_to_num(Z, nan=2.0)

    def z(s, q):
        t = (np.asarray(q, float) - s.lo) / s.k
        i = np.clip(np.floor(t).astype(int), 1, [s.nx - 3, s.ny - 3]); f = t - i
        def w(f): return [(-f + 2 * f * f - f ** 3) / 2, (2 - 5 * f * f + 3 * f ** 3) / 2, (f + 4 * f * f - 3 * f ** 3) / 2, (-f * f + f ** 3) / 2]
        a, b = w(f[..., 0]), w(f[..., 1])
        return sum(a[m] * b[n] * s.Z[i[..., 0] + m - 1, i[..., 1] + n - 1] for m in range(4) for n in range(4))

    def __call__(s, q, depth=0.0):
        q = np.asarray(q, float)
        return np.concatenate([q, s.z(q)[..., None]], -1) + np.asarray(depth, float)[..., None] * s.d

    def normal(s, q, e=.006):
        q = np.asarray(q, float); gx = (s.z(q + [e, 0]) - s.z(q - [e, 0])) / (2 * e); gy = (s.z(q + [0, e]) - s.z(q - [0, e])) / (2 * e)
        n = np.stack([-gx, -gy, np.ones_like(gx)], -1)
        return n / np.linalg.norm(n, axis=-1, keepdims=True)


def sheet(s, name):
    """The sheets are made once for each skin."""
    if not hasattr(s, 'front'): s.front = {}
    if name not in s.front:
        s.front[name] = {'mouth': lambda: Sheet(s, -.64, .64, .16, .63, (0, 0, -1), .010), 'lamp': lambda: Sheet(s, .49, .915, .46, .68, (-.36, -.06, -.93), .006),
                         'side': lambda: Sheet(s, .54, .915, .16, .50, (-.36, .0, -.93), .008)}[name]()
    return s.front[name]


def shrink(poly, t):
    """A convex outline (counter-clockwise) with every side moved in by t."""
    P = np.asarray(poly, float); E = np.roll(P, -1, 0) - P; E /= np.linalg.norm(E, axis=1)[:, None]; N = np.stack([-E[:, 1], E[:, 0]], 1); out = []
    for i in range(len(P)):
        a, b = i - 1, i; A = np.array([N[a], N[b]]); out.append(np.linalg.solve(A, [N[a] @ P[i] + t, N[b] @ P[i] + t]))
    return np.array(out)


def ring(poly, t, r, nc=4, step=.02, flute=0.0, waves=3):
    """An outline moved in by t with rounded corners. The number of points does not depend on t, so rings can be joined."""
    P = np.asarray(poly, float); k = len(P); r = np.broadcast_to(np.asarray(r, float), k)
    C = rounded(shrink(P, t), [max(.0012, q - t) for q in r], nc).reshape(k, nc + 1, 2); out = []
    for i in range(k):
        a, b = C[i, -1], C[(i + 1) % k, 0]; n = max(1, int(math.ceil(np.linalg.norm(P[(i + 1) % k] - P[i]) / step)))
        f = np.arange(1, n) / n; out += [C[i], a + (b - a) * f[:, None]]
    q = np.concatenate(out)
    if flute:
        T = np.roll(q, -1, 0) - np.roll(q, 1, 0); T /= np.linalg.norm(T, axis=1)[:, None]; i = np.arange(len(q)) % waves
        q = q + np.stack([-T[:, 1], T[:, 0]], 1) * np.where(i == 0, flute, 0)[:, None]
    return q


def surround(sh, poly, r, rows, slot, col, nc=4, step=.02, **kw):
    """A frame round an outline. rows: (how far in, how deep), from the outer edge inwards."""
    return grid(np.array([sh(ring(poly, t, r, nc, step), np.full(1, d)) for t, d in rows]), slot, col, wrap=True, **{'smooth': 38, **kw})


def clip(V, F, poly):
    """Keep what lies within a convex outline (x, y)."""
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in V]
    for f in F: bm.faces.new([vs[i] for i in f])
    P = np.asarray(poly, float)
    for a, b in zip(P, np.roll(P, -1, 0)):
        e = b - a; bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-6, plane_co=(*a, 0), plane_no=(e[1], -e[0], 0), clear_outer=True)
    bm.verts.index_update(); V = np.array([v.co[:] for v in bm.verts]); F = [tuple(v.index for v in f.verts) for f in bm.faces]; bm.free()
    return V, F


def honey(sh, poly, W, H, front, deep, web=.0024, col=0x181a20, dark=0x08090c, at=(0, 0), lift=.0040, close=.0052, tilt=0.0, fine=True, slot='gloss', name='mesh'):
    """Honeycomb with real cells: flat top and bottom, points to the sides, rounded edges, and walls that close in and
    climb towards the back, so that every cell shows a shelf. tilt brings the foot of each cell forward, like scales.
    Cut off cleanly along poly."""
    L = np.asarray(poly, float); lo, hi = L.min(0) - [W, H], L.max(0) + [W, H]; hexa = [(W / 2, 0), (W / 4, H / 2), (-W / 4, H / 2), (-W / 2, 0), (-W / 4, -H / 2), (W / 4, -H / 2)]
    fine = fine and S.LEVEL == 2; nc, r = 3 if fine else 0, min(W, H) * .17  # rows: how far in, how deep, how far up, how much of the tilt
    if fine: rows = [(0, 0, 0, 1), (web * .42, 0, 0, 1), (web * .80, .0011, 0, 1), (web, .0040, lift * .10, 1), (web + close, deep * .86, lift, .2), (web + close * .9, deep, lift, 0)]
    elif S.LEVEL: rows = [(0, 0, 0, 1), (web * .7, .0002, 0, 1), (web + close, deep, lift, 0)]
    else: rows = [(0, 0, 0, 0), (web * .8, 0, 0, 0), (web + close * .7, deep, lift, 0)]
    if tilt and S.LEVEL: rows = [(0, tilt * 1.05, 0, 0)] + rows  # the outside of the cup, where it stands out past its neighbour
    R = []
    for t, d, up, k in rows:
        if nc:
            q = rounded(shrink(hexa, t), max(.0008, r - t * .3), nc)
            if t == 0: q = q.reshape(6, 4, 2); q[:, 1] = q[:, 2] = hexa; q = q.reshape(-1, 2)
        else: q = shrink(hexa, t)
        R.append(np.concatenate([q + [0, up], (d + tilt * k * q[:, 1] / (H / 2))[:, None]], 1))
    R = np.array(R); a, m = R.shape[:2]; T = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(a - 1) for j in range(m)]
    V, F, n = [], [], 0; grown = shrink(L, -H * .5)
    for i in range(int(math.floor((lo[0] - at[0]) / (.75 * W))), int(math.ceil((hi[0] - at[0]) / (.75 * W))) + 1):
        for j in range(int(math.floor((lo[1] - at[1]) / H)), int(math.ceil((hi[1] - at[1]) / H)) + 1):
            c = np.array([at[0] + i * .75 * W, at[1] + (j + .5 * (i % 2)) * H])
            if not any(inside(grown, c + h) for h in np.array(hexa + [(0, 0)])): continue
            V.append(R.reshape(-1, 3) + [*c, 0]); F += [tuple(k + n for k in f) for f in T]; n += a * m
    V, F = clip(np.concatenate(V), F, L); k = ease((V[:, 2] - tilt) / deep * 1.15)[:, None]
    return Part(sh(V[:, :2], V[:, 2] + front), F, slot, lin(col) * (1 - k) + lin(dark) * k, smooth=34, name=name)


def core(M, w, h, tube=.0105, pleat=.0050, deep=.0032, col=FIN, name='cooler'):
    """A radiator seen from the front (it faces +z of M): flat tubes across, folded fins between them."""
    n = max(2, int(round(h / tube))); p = h / n; g = .0011
    m = int(w / pleat) * 2 + 1; x = np.linspace(-w / 2, w / 2, m); z = np.where(np.arange(m) % 2, -deep, 0.0); V, F = [], []
    for i in range(n):
        y0 = -h / 2 + i * p + g; k = len(V)
        for y in (y0, y0 + p - 2 * g): V += [(a, y, b) for a, b in zip(x, z)]
        F += [(k + j, k + j + 1, k + m + j + 1, k + m + j) for j in range(m - 1)]
    Part(V, F, 'metal', col, smooth=20, name=name).move(M)
    V, F = [], []
    for i in range(n + 1):
        y = -h / 2 + i * p; k = len(V)
        for s_ in (-1, 1): V += [(s_ * w / 2, y - g, -deep), (s_ * w / 2, y - g, .0012), (s_ * w / 2, y, .0020), (s_ * w / 2, y + g, .0012), (s_ * w / 2, y + g, -deep)]
        F += [(k + j, k + 5 + j, k + 6 + j, k + 1 + j) for j in range(4)]
    Part(V, F, 'metal', 0x6d737c, smooth=30, name=name).move(M)


def rrect(a, b, r, n=4):
    """A rounded rectangle, half sizes a and b."""
    return rounded([(-a, -b), (a, -b), (a, b), (-a, b)], r, n)


def stack(rows, slot, col, M=None, cap=False, **kw):
    """Join rings of points (2D outline, height) one after another. cap closes the last one."""
    R = np.array([np.concatenate([np.asarray(q, float), np.full((len(q), 1), h)], 1) for q, h in rows]); n = R.shape[1]
    if cap: R = np.concatenate([R, np.broadcast_to(R[-1].mean(0), (1, n, 3))])
    p = grid(R, slot, col, wrap=True, **{'smooth': 35, **kw})
    return p.move(M) if M is not None else p


def screw(M, r=.003, col=0x8b9099, slot='metal'):
    """A button head with a star-shaped socket."""
    if S.LEVEL < 2: return
    n = 24; a = np.arange(n) * TAU / n; o = lambda q, lobes=0: np.stack([np.cos(a) * q * (1 + lobes * np.cos(6 * a)), np.sin(a) * q * (1 + lobes * np.cos(6 * a))], 1)
    stack([(o(r), 0), (o(r), r * .25), (o(r * .86), r * .50), (o(r * .60), r * .60), (o(r * .46, .16), r * .60), (o(r * .43, .16), r * .15)], slot, col, M, cap=True, name='screws', smooth=32)


def label(words, size, p, x, y, side=1, slot='metal', col=0x98a1ad, depth=.0004, name='letters', **kw):
    """Words at p, reading along x. side -1 puts them in the same place on the other side of the car, still readable."""
    p, x, y = Vector(p), Vector(x), Vector(y)
    if side < 0: p, x, y = Vector((-p.x, p.y, p.z)), Vector((x.x, -x.y, -x.z)), Vector((-y.x, y.y, y.z))
    return text(words, size, depth, slot, col, frame(p, x, y), **{'res': 2, 'font': INTER, 'space': 1.12, 'name': name, **kw})


# ------------------------------------------------------------------------------------------------ headlamp

def spot(u, k, quad=LAMP):
    """A point of the lamp (or an intake) on the board: u from the inner to the outer end, k from the bottom to the top."""
    a, b, c, d = (np.array(q) for q in quad); u, k = np.asarray(u, float)[..., None], np.asarray(k, float)[..., None]
    return (a * (1 - u) + b * u) * (1 - k) + (d * (1 - u) + c * u) * k


def seats(sh):
    """Where the modules stand: each faces forwards, stepped back so that its front clears the lens."""
    f = Vector((.20, .02, 1)).normalized(); x = Vector((.988, .150, 0)); x = (x - f * x.dot(f)).normalized(); y = f.cross(x); out = []
    for i, (u, a) in enumerate(((.178, .0163), (.300, .0163), (.418, .0146), (.584, .0163), (.698, .0163), (.819, .0152))):
        q = spot(u, .643); o = Vector((q[0], q[1], 0)); z = 9
        for sx in (-1, 0, 1):
            for sy in (-1, 0, 1):
                c = o + x * a * sx + y * a * sy; z = min(z, float(sh.z(np.array([c.x, c.y]))) - c.z)
        out.append((i == 2, a, frame(o + Vector((0, 0, z - .0125)), x, y)))
    return out


def module(M, a, last=False):
    """One matrix module: bezel, a bright ring, nine reflector cells with their chips, a pillow lens, a finned heat sink."""
    nc = S.pick(1, 2, 5); q = lambda t, r=.0052: rrect(a - t, a - t, max(.0008, r - t * .6), nc)
    rows = [(.0014, -.0170), (0, -.0160), (0, -.0032), (.0007, -.0012), (.0019, 0), (.0031, 0), (.0040, -.0012), (.0045, -.0050)]
    stack([(q(t), z) for t, z in (rows if S.LEVEL == 2 else rows[1::2] if S.LEVEL else rows[2::3])], 'gloss', 0x181b21, M, name='module')
    if S.LEVEL: stack([(q(t), z) for t, z in ((.0044, -.0036), (.0049, -.0024), (.0056, -.0024), (.0061, -.0040), (.0064, -.0066))], 'metal', 0xb4bbc6, M, name='module')
    b, n = a - .0064, S.pick(1, 2, 3); w = b / n
    for i in range(n):
        for j in range(n):
            C = M @ Matrix.Translation(((2 * i + 1 - n) * w, (2 * j + 1 - n) * w, -.0066))
            deep = .0085 * 3 / n ** .7 * .6
            cup = [(rrect(w * k, w * k, w * e, S.pick(1, 1, 3)), -z * deep) for k, e, z in ((1, .06, 0), (.93, .30, .04), (.78, .46, .36), (.56, .46, .74), (.40, .36, 1.0))]
            stack(cup if S.LEVEL == 2 else cup[::2], 'metal', 0x9da6b4, C, name='reflector', cap=True)
            if S.LEVEL: stack([(rrect(w * .36, w * .36, w * .08, 1), -deep + .0002), (rrect(w * .33, w * .33, w * .08, 1), -deep + .0010)], 'head', ICE, C, cap=True, name='chips')
            else: Part([(-w * .5, -w * .5, -deep * .8), (w * .5, -w * .5, -deep * .8), (w * .5, w * .5, -deep * .8), (-w * .5, w * .5, -deep * .8)], [(0, 1, 2, 3)], 'head', ICE, name='chips').move(C)
    if S.LEVEL:
        t = np.array([1, .97, .86, .68, .46, .22]) if S.LEVEL == 2 else np.array([1, .8, .4])
        stack([(q(.0058) * k, -.0034 + .0066 * (1 - k ** 2.6)) for k in t], 'lens', 0xdfe8f2, M, cap=True, name='lens', smooth=80)
    if S.LEVEL == 2:
        box((0, 0, -.024), (a * 1.5, a * 1.5, .014), 'metal', 0x24272d, r=.002, seg=1, M=M, name='heatsink')
        for i in range(8):
            x = -a * .92 + i * a * 1.84 / 7
            box((x, 0, -.0345), (.0012, a * 2.30, .030), 'metal', 0x555b65, r=.0004, seg=1, M=M, name='heatsink')
        for sy in (-1, 1): screw(M @ Matrix.Translation((sy * (a + .0046), -sy * a * .80, -.0060)), .0026)
        for sy in (-1, 1):
            tab = rounded([(-.0050, -.0042), (.0036, -.0042), (.0036, .0042), (-.0050, .0042)], .0020, 3)
            plate([(sy * p[0], p[1]) for p in tab][::sy], .0016, 'gloss', 0x1b1e24, M @ Matrix.Translation((sy * (a + .0044), -sy * a * .80, -.0078)), r=.0004, seg=1, name='bezel')


def laser(M, a):
    """The laser spot: a round lens over a yellow phosphor, four blue diodes, a thin blue ring."""
    n = S.pick(10, 18, 44); r = a
    lathe([(r * .92, -.026), (r * 1.10, -.018), (r * 1.10, -.003), (r * 1.05, -.0006), (r * .98, 0), (r * .90, -.0006), (r * .87, -.0040)], n, 'gloss', 0x181b21, M, name='laser')
    lathe([(r * .872, -.0028), (r * .845, -.0014), (r * .800, -.0014), (r * .780, -.0034)], n, 'head', BLUE, M, name='laser')
    if not S.LEVEL: lathe([(r * .78, -.003), (0, -.001)], n, 'gloss', 0x33445e, M, name='laser'); return
    lathe([(r * .79, -.0034), (r * .76, -.0060), (r * .60, -.0130), (r * .40, -.0170), (r * .20, -.0180)], n, 'metal', 0xaab2be, M, name='laser')
    lathe([(r * .21, -.0178), (r * .20, -.0160), (r * .12, -.0150), (0, -.0148)], n // 2, 'head', 0xfff1b8, M, name='laser')
    lathe([(r * .78, -.0030), (r * .70, .0012), (r * .50, .0044), (r * .26, .0060), (0, .0065)], n, 'lens', 0xdfe8f2, M, name='lens', smooth=80)
    if S.LEVEL == 2:
        for i in range(4):
            t = PI / 4 + i * PI / 2; c = (math.cos(t) * r * .54, math.sin(t) * r * .54, -.0140)
            lathe([(.0013, 0), (.0013, .0018), (.0009, .0024), (0, .0025)], 10, 'head', 0x5a8dff, M @ Matrix.Translation(c), name='laser')
        for i in range(12):  # cooling ribs round the barrel
            z = -.0185 - i * .0020; lathe([(r * .90, z), (r * 1.14, z), (r * 1.14, z - .0009), (r * .90, z - .0009)], 26, 'metal', 0x4b515b, M, name='heatsink')
        for i in range(3):
            t = PI / 2 + i * TAU / 3; screw(M @ Matrix.Translation((math.cos(t) * r * 1.02, math.sin(t) * r * 1.02, -.0004)), .0011)


FINGERS = [(u, .292) for u in np.linspace(.055, .845, 21)] + [(.878, .44), (.908, .60), (.937, .75), (.964, .86)]
SHELF = [(.312, .0205), (.316, .0160), (.322, .0150), (.330, .0148), (.334, .0172), (.360, .0176), (.364, .0152), (.370, .0146), (.424, .0168), (.430, .0174), (.434, .0200), (.438, .0560)]


def clear(quad, sh, reach=.09):
    """Shut lines of the body run on into an opening: cut off the ends of their folded edges and seals there."""
    Q = shrink(quad, -.0008); lo, hi = Q.min(0), Q.max(0)
    for p in list(Part.all):
        if p.name in ('lids', 'lamp seal') or p.slot in ('lens', 'glass') or not len(p.F) or p.V[:, 2].max() < 1.6: continue
        P = [p.V[list(f)] for f in p.F]; near = lambda v: v[:, 2].min() > 1.6 and (v[:, :2].max(0) > lo).all() and (v[:, :2].min(0) < hi).all() and abs(v[0, 2] - float(sh.z(np.clip(v[0, :2], lo, hi)))) < reach
        hit = [i for i, v in enumerate(P) if near(v)]
        if not hit: continue
        bm = bmesh.new(); vs = {}
        for i in hit:
            for j in p.F[i]: vs.setdefault(j, bm.verts.new(p.V[j]) if j not in vs else None)
            try: bm.faces.new([vs[j] for j in p.F[i]])
            except ValueError: pass
        for a, b in zip(Q, np.roll(Q, -1, 0)): e = b - a; bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-6, plane_co=(*a, 0), plane_no=(e[1], -e[0], 0))
        gone = [f for f in bm.faces if inside(Q, f.calc_center_median()[:2])]
        if gone:
            old = np.array(sorted({j for i in hit for j in p.F[i]})); bmesh.ops.delete(bm, geom=gone, context='FACES'); drop = set(hit); p.F = [f for i, f in enumerate(p.F) if i not in drop]
            q = from_bm(bm, p.slot, 0xffffff, group=p.group, smooth=p.smooth, name=p.name, ao=p.ao)
            k = old[np.argmin(((q.V[:, None] - p.V[old][None]) ** 2).sum(2), 1)]; q.C = p.C[k].copy(); q.N = None if p.N is None else p.N[k].copy()
        else: bm.free()


def headlamp(s):
    sh = sheet(s, 'lamp'); step = S.pick(.05, .022, .009); nc = S.pick(2, 3, 6); lo = S.LEVEL == 0
    at = lambda u, k, d: sh(spot(u, k), d)
    o = ring(LAMP, 0, LAMP_R, 6, .02); clear(LAMP, sh); glass, rims = s.hole(o, FV, .010, 'trim', JET, roll=.0025, inward=sh.d, name='lamp seal')
    # the cover is made new, not from the piece that was cut out: the body's shut lines have cut that one already
    e = ring(LAMP, .0004, LAMP_R, S.pick(2, 4, 8), S.pick(.05, .022, .010)); mid = e.mean(0); q = np.array([mid + (e - mid) * k for k in (np.linspace(1, 0, S.pick(4, 7, 16)) ** .8 * .9999 + .0001)]); k = len(e)
    Part(sh(q, .0012).reshape(-1, 3), [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(len(q) - 1) for j in range(k)], 'lens', 0xdfe8f2, N=sh.normal(q).reshape(-1, 3), name='lens')
    wall = lambda rows, slot, col, **kw: surround(sh, LAMP, LAMP_R, rows, slot, col, nc, kw.pop('step', step), **{'name': 'lamp housing', **kw})
    # the seal, the printed black edge of the lens, then the walls going down in steps
    if S.LEVEL == 2:
        wall([(-.0006, .0016), (-.0004, .0002), (.0006, -.0002), (.0016, .0004), (.0020, .0018)], 'trim', 0x101114, name='lamp seal')
        wall([(.0020, .0022), (.0052, .0024), (.0056, .0034), (.0056, .0080), (.0066, .0092), (.0088, .0094), (.0096, .0104)], 'gloss', 0x0c0d11)
        P = [ring(LAMP, t, LAMP_R, nc, .0012, .0007) for t in (.0096, .0104)]
        grid(np.array([sh(P[0], np.full(1, .0104)), sh(P[1], np.full(1, .0230))]), 'gloss', 0x1a1d23, wrap=True, smooth=20, name='lamp housing')
        wall([(.0104, .0230), (.0130, .0234), (.0142, .0246), (.0146, .0560)], 'gloss', 0x0f1115)
    else: wall([(0, .0020), (.0058, .0030)], 'trim', JET, name='lamp seal'); wall([(.0056, .0030), (.0060, .0090), (.0100, .0100), (.0140, .0560)] if S.LEVEL else [(.0056, .0030), (.0140, .050)], 'gloss', 0x0f1115)
    bed = ring(LAMP, .0145, LAMP_R, nc, step); mid = bed.mean(0)
    grid(np.array([sh(mid + (bed - mid) * k, np.full(1, .0560)) for k in (1, .6, .25, 0.001)]), 'trim', 0x0a0b0e, wrap=True, name='lamp housing')

    # the light fingers and what stands between them
    n = S.pick(2, 3, 7); us = np.linspace(.018, .982, S.pick(6, 16, 60))
    def loft(rows, slot, col, u=us, **kw): return grid(np.array([[at(a, k, d) for a in u] for k, d in rows]), slot, col, **{'smooth': 30, 'name': 'lamp housing', **kw})
    loft([(.050, .0110), (.056, .0200), (.312, .0200)] if S.LEVEL < 2 else [(.040, .0100), (.050, .0104), (.056, .0116), (.058, .0205), (.312, .0205)], 'gloss', 0x101217)
    loft(SHELF if S.LEVEL == 2 else [(.312, .0200), (.330, .0148), (.424, .0168), (.438, .0560)], 'gloss', 0x1a1d23, name='shelf')
    prof = [(-.0021, -.0060), (.0021, -.0060), (.0023, -.0006), (.0017, .0008), (0, .0013), (-.0017, .0008), (-.0023, -.0006)] if S.LEVEL == 2 else [(-.0023, -.004), (.0023, -.004), (.0023, .0010), (-.0023, .0010)]
    for i, (u, top) in enumerate(FINGERS):
        if lo and i % 2 and i < 21: continue
        k = (.094 + (top - .094) * np.array([0, .03, .3, .7, .93, .98, 1]) if S.LEVEL == 2 else np.linspace(.094, top, n)); lean = .016 * (k - .088) / .23 * (1 if u < .86 else .15); P = at(u + lean, k, .0118); N = sh.normal(spot(u + lean, k))
        g = sweep(P, prof, 'head', ICE, up=N, scale=(lambda t: [(.72, .7), (1, 1), (1, 1), (1, 1), (1, 1), (.88, .92), (.55, .6)][int(round(t * 6))]) if S.LEVEL == 2 else None, name='fingers', smooth=50)
        if S.LEVEL == 2: j = np.arange(len(g.V)) % 7; g.C[(j < 2) | (j == 2) | (j == 6)] = lin(EDGE)
        if S.LEVEL == 2:  # a dark sleeve round each, and a rib between it and the next
            P = at(u + lean, k - .012 * (k < .1) + .014 * (k > top - .002), .0150); sweep(P, [(-.0036, -.0050), (.0036, -.0050), (.0036, .0016), (.0029, .0022), (.0026, .0012), (-.0026, .0012), (-.0029, .0022), (-.0036, .0016)], 'gloss', 0x20242b, up=N, name='sleeves', smooth=30)
        if S.LEVEL and i < len(FINGERS) - 1:
            v = (u + FINGERS[i + 1][0]) / 2; t = min(top, FINGERS[i + 1][1]) + .012; k = np.linspace(.070, t, n); lean = .016 * (k - .088) / .23 * (1 if v < .86 else .15)
            sweep(at(v + lean, k, .0140), [(-.0006, -.0065), (.0006, -.0065), (.0006, .0040), (0, .0046), (-.0006, .0040)] if S.LEVEL == 2 else [(-.0007, -.006), (.0007, -.006), (0, .004)], 'gloss', 0x0d0e12, up=sh.normal(spot(v + lean, k)), name='ribs', smooth=30)
    feet = np.linspace(.040, .955, S.pick(6, 14, 48)); q = spot(feet, np.full(len(feet), .066))
    sweep(sh(q, .0105), circle(.0010, S.pick(4, 5, 8)), 'head', SOFT, up=sh.normal(q), name='fingers')

    # the indicator, let into the front of the shelf; above the modules a ledge of fine steps
    if not lo:
        m = S.pick(0, 9, 30); g = .0045 / m * 2
        for i in range(m):
            a, b = .060 + (.905 - .060) * i / m + g, .060 + (.905 - .060) * (i + 1) / m - g; w = np.linspace(a, b, S.pick(2, 2, 4)); q = spot(w, np.full(len(w), .347))
            sweep(sh(q, .0156), rounded([(-.0010, -.0024), (.0010, -.0024), (.0010, .0007), (-.0010, .0007)], .0006, 2) if S.LEVEL == 2 else [(-.0011, -.002), (.0011, -.002), (.0011, .0006), (-.0011, .0006)], 'gloss', AMBER, up=sh.normal(q), name='indicator')
        if S.LEVEL == 2: loft([p for i in range(13) for p in ((.955 - i * .0098, .0098 + i * .0030), (.954 - i * .0098, .0126 + i * .0030))], 'gloss', 0x23272e, name='ledge', smooth=15)
        else: loft([(.950, .0098), (.830, .0480)], 'gloss', 0x1c1f25, name='ledge')
    if S.LEVEL == 2:  # fine ribs across the back wall
        loft([p for i in range(13) for p in ((.440 + i * .031, .0490), (.446 + i * .031, .0465), (.456 + i * .031, .0465), (.462 + i * .031, .0490))], 'gloss', 0x16181d, us[::3], name='ledge', smooth=20)
    for round_, a, M in seats(sh): (laser if round_ else module)(M, a)
    # two leaning blue blades beside the laser
    for u in (.497, .522):
        k = np.linspace(.475, .815, S.pick(2, 3, 8)); w = u - .040 * (k - .62) / .35; q = spot(w, k); P = sh(q, .0160); N = sh.normal(q)
        sweep(P, rounded([(-.0012, -.003), (.0012, -.003), (.0012, .003), (-.0012, .003)], .0006, 2) if S.LEVEL == 2 else [(-.0012, -.003), (.0012, -.003), (.0012, .003), (-.0012, .003)], 'head', BLUE, up=N, name='laser')
        if S.LEVEL: sweep(P, [(-.0026, -.014), (.0026, -.014), (.0026, .0005), (.0020, .0012), (-.0020, .0012), (-.0026, .0005)], 'gloss', 0x14161b, up=N, name='laser')
    # the inner corner is filled with small cells, like the grille's
    if not lo:
        for zone in ([spot(.020, .10), spot(.050, .10), spot(.0465, .42), spot(.020, .42)], [spot(.020, .42), spot(.100, .42), spot(.100, .84), spot(.020, .84)]):
            honey(sh, zone, .0150, .0092, .0140, .0100, .0010, 0x1d2027, 0x0b0c0f, at=spot(.055, .5), lift=.0010, close=.0014, name='lamp cells')
        rim = [spot(.104, .43), spot(.104, .85)]; q = dense(rim, .01); sweep(sh(q, .0150), [(-.0008, -.012), (.0008, -.012), (.0008, .0022), (-.0008, .0022)], 'gloss', 0x1d2027, up=sh.normal(q), name='lamp cells')
    if S.LEVEL == 2:
        cable = [((M @ Vector((x, -a * .50, -.0410)))[:]) for _, a, M in seats(sh) for x in (-a * .7, a * .7)]
        P = dense(cable, .0016); sweep(P, circle(1, 8), 'trim', 0x17181b, scale=lambda t: .0024 + .0005 * (int(t * (len(P) - 1)) % 2), name='wiring', smooth=20)
        for u, k in ((.145, .398), (.345, .398), (.545, .398), (.760, .398)):
            q = spot(u, k); n_ = Vector(sh.normal(q)); screw(frame(Vector(sh(q, .0155)), Vector((1, 0, 0)), n_.cross(Vector((1, 0, 0)))), .0019, 0x70757d)


def lampwords(s, side):
    """Lettering on and in the lamps: made for each side, because it must not be mirrored."""
    sh = sheet(s, 'lamp')
    def on(u, k, d, words, size, tilt=0.0, **kw):
        e = .02; p = sh(spot(u, k), d); a, b = sh(spot(u - e, k), d), sh(spot(u + e, k), d); x = Vector(b - a).normalized(); y = Vector(sh(spot(u, k + e), d + tilt * e) - sh(spot(u, k - e), d - tilt * e)).normalized()
        return label(words, size, Vector(p) + x.cross(y).normalized() * .0005, x, y, side, **kw)
    shelf = dict(k=.397, d=.0157, tilt=.0022 / .054)
    on(.245, words='VORSA', size=.0042, space=1.35, **shelf); on(.445, words='LASER', size=.0036, col=0x6f9dff, space=1.3, **shelf); on(.652, words='MATRIX LED', size=.0036, space=1.25, **shelf)
    on(.800, .030, .0010, 'V R8 LED 12V  E4  02 A  HCR PL', .0026, col=0x7f8b99, slot='trim', depth=.0001, res=1)
    for i, (r, a, M) in enumerate(seats(sh)):
        if not r: label('%d' % (i + 1 - (i > 2)), .0030, M @ Vector((-a * .02, -a + .0016, .0001)), M.to_3x3().col[0], M.to_3x3().col[1], side, depth=.0001, res=1)


# ------------------------------------------------------------------------------------------------ grille

GW, GH = .046, .028  # a cell of the grille


def seam(s, loop, view, w=.0016, depth=.006, **kw):
    """The gap round a lid: a real groove."""
    P = np.asarray(loop, float); T = np.roll(P, -1, 0) - np.roll(P, 1, 0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.stack([-T[:, 1], T[:, 0]], 1) * w / 2
    s.hole(np.concatenate([P - N, (P - N)[:1], (P + N)[:1], (P + N)[1:][::-1], (P + N)[:1]]), view, depth, 'trim', S.INK, roll=.0006, tol=.0008, name='lids', **kw)


def grille_hole(s):
    P = shrink(MOUTH, -.0165); half = [p for p in P if p[0] > 0]; half = [(-.05, half[0][1])] + half + [(-.05, half[-1][1])]
    r = [0] + [q + .0165 for q in MOUTH_R[1:5]] + [0]
    s.hole(dense(rounded(half, r, S.pick(2, 4, 8)), .03, True), FV, .030, 'gloss', JET, roll=.0025, inward=(0, 0, -1), name='grille frame')


def grille(s):
    """The wide hexagon: frame, honeycomb, and behind it a cross member, the radiator and what is bolted to them."""
    sh = sheet(s, 'mouth'); nc, step = S.pick(1, 3, 7), S.pick(.12, .05, .02)
    fr = lambda rows, slot, col, **kw: surround(sh, MOUTH, MOUTH_R, rows, slot, col, nc, step, **{'name': 'grille frame', **kw})
    if S.LEVEL == 2:
        fr([(-.0150, .0080), (-.0150, .0006), (-.0145, -.0008), (-.0132, -.0018), (-.0116, -.0022), (-.0052, -.0022), (-.0040, -.0017), (.0008, .0040), (.0016, .0052), (.0019, .0070), (.0021, .0300), (.0050, .0310), (.0070, .0480)], 'gloss', JET)
        fr([(.0017, .0062), (.0026, .0060), (.0030, .0066), (.0030, .0084), (.0017, .0086)], 'metal', 0x4a4f58)  # a fine satin line inside the edge
    else: fr([(-.0152, .0040), (-.0140, -.0016), (-.0046, -.0020), (.0012, .0046), (.0020, .0480)], 'gloss', JET)
    fr([(.0040, .0460), (.0120, .0520), (.0220, .0860), (.0240, .1300)] if S.LEVEL else [(.002, .0460), (.0240, .2100)], 'trim', SHADE, name='duct')
    honey(sh, shrink(MOUTH, .0014), *((GW, GH) if S.LEVEL else (GW * 1.7, GH * 1.7)), .0140, .0230, S.pick(.0060, .0026, .0024), at=(0, .3885), lift=.0044, close=.0046, tilt=.0034)
    back = min(float(sh.z(np.array(p))) for p in MOUTH) - .074; first = len(Part.all)
    if not S.LEVEL:
        Part([(-.52, .22, back), (.52, .22, back), (.52, .56, back), (-.52, .56, back)], [(0, 1, 2, 3)], 'trim', SHADE, name='duct'); badge(sh); return
    core(Matrix.Translation((0, .3885, back)), .98, .350, S.pick(0, .0175, .0105), S.pick(0, .0120, .0052), col=0x7c828c, name='radiator')
    for sx in (-1, 1):  # end tanks with ribs
        box((sx * .505, .3885, back - .006), (.044, .352, .036), 'trim', 0x101115, r=.006, name='radiator')
        if S.LEVEL == 2:
            for i in range(11): box((sx * .505, .238 + i * .030, back + .0125), (.036, .004, .006), 'trim', 0x15161a, r=.0012, seg=1, name='radiator')
    # the cross member, slotted, with the towing eye's thread in it
    y, z = .4665, back + .030; n = S.pick(0, 6, 12); slots = [[(x + a, b) for a, b in rrect(.026, .0065, .006, S.pick(1, 1, 4))] for x in (np.arange(n) - (n - 1) / 2) * (.078 if n == 12 else .156)]
    plate(rounded([(-.530, -.0190), (.530, -.0190), (.530, .0190), (-.530, .0190)], .006, 3), .0030, 'metal', 0x3a3e46, Matrix.Translation((0, y, z)), r=.0006, seg=1, holes=[q[::-1] for q in slots], name='cross member')
    for sy in (-1, 1): box((0, y + sy * .0180, z - .012), (1.06, .0030, .026), 'metal', 0x33373e, r=.0008, seg=1, name='cross member')
    if S.LEVEL == 2:
        for i in range(13): box(((i - 6) * .078, y, z - .010), (.004, .034, .022), 'metal', 0x2d3138, r=.0008, seg=1, name='cross member')
        for i in range(8): screw(Matrix.Translation(((i - 3.5) * .156 + (.039 if i < 4 else -.039), y, z + .0030)), .0052, 0x7d838d)
        M = Matrix.Translation((.300, .4180, z - .006)); lathe([(.0165, -.004), (.0165, .010), (.0150, .0125), (.0105, .0125), (.0095, .011), (.0095, -.02), (0, -.02)], 30, 'metal', 0x71767f, M, name='tow eye')
        for i in range(5): lathe([(.0096, .0092 - i * .003), (.0084, .0084 - i * .003), (.0096, .0076 - i * .003)], 30, 'metal', 0x8b919a, M, name='tow eye')
        for sx in (-1, 1):  # hoses to the end tanks
            P = spline([(sx * .470, .255, back + .020), (sx * .430, .262, back + .034), (sx * .330, .250, back + .034), (sx * .250, .236, back + .020)], 14)
            tube(P, .0105, 'trim', 0x111216, n=14, name='hoses'); tube(P[4:8], .0118, 'metal', 0x9097a1, n=14, name='hoses')
    # all of it bows with the nose, or it would sit too far back in the middle to be seen
    xs = np.linspace(0, .54, 28); bow = np.array([float(sh.z(np.array([x, .39]))) for x in xs]); bow = (bow - bow[-1]) * .80
    for q in Part.all[first:]: q.V = q.V + np.stack([0 * q.V[:, 0], 0 * q.V[:, 0], np.interp(np.abs(q.V[:, 0]), xs, bow)], 1)
    # things in the mesh: camera, sensors behind plugs
    def cell(i, j): return .75 * GW * i, .3885 + (j + .5 * (i % 2)) * GH
    def plug(i, j, grow=.0005):
        q = cell(i, j); o = [(q[0] + a, q[1] + b) for a, b in [(GW / 2, 0), (GW / 4, GH / 2), (-GW / 4, GH / 2), (-GW / 2, 0), (-GW / 4, -GH / 2), (GW / 4, -GH / 2)]]; o = shrink(o[::-1], 0) if shrink(o, .002)[0][0] > o[0][0] else o
        grid(np.array([sh(ring(o, t, .002, S.pick(1, 1, 3), .02), np.full(1, d)) for t, d in ((-grow, .0190), (-grow, .0092), (.0008, .0080), (.0046, .0080), (.0056, .0088), (.013, .0088))]), 'gloss', 0x101217, wrap=True, smooth=25, name='plugs')
        p = Vector(sh(np.array(q), .0086)); return Matrix.Translation(p)
    camera(plug(0, 5))
    for i in (-9, 9): sensor(plug(i, -1), 'gloss', 0x191b21)
    badge(sh)


def camera(M):
    n = S.pick(8, 14, 40)
    if S.LEVEL == 2: stack([(rrect(.0132, .0112, .0040, 6), -.004), (rrect(.0132, .0112, .0040, 6), .0052), (rrect(.0122, .0102, .0036, 6), .0066), (rrect(.0100, .0092, .0030, 6), .0068)], 'trim', 0x15161a, M, name='camera')
    lathe([(.0088, .0050), (.0088, .0082), (.0080, .0092), (.0070, .0092), (.0064, .0080), (.0062, .0060)], n, 'gloss', 0x0b0c0f, M, name='camera')
    lathe([(.0064, .0064), (.0058, .0078), (.0040, .0092), (.0020, .0098), (0, .0100)], n, 'gloss', 0x1c2740, M, name='camera', smooth=80)
    if S.LEVEL == 2:
        lathe([(.0076, .00935), (.0072, .00945), (.0070, .00915)], n, 'metal', 0x9aa1ab, M, name='camera')
        for sx in (-1, 1): screw(M @ Matrix.Translation((sx * .0104, -.0082, .0064)), .0013)


def sensor(M, slot, col):
    """A parking sensor: a soft ring round a disc in the colour of whatever it sits in."""
    n = S.pick(8, 16, 40)
    lathe([(.0118, -.004), (.0118, .0002), (.0114, .0008), (.0104, .0009), (.0099, .0004), (.0098, -.0030)] if S.LEVEL == 2 else [(.0118, -.003), (.0116, .0007), (.0099, .0007), (.0098, -.002)], n, 'trim', 0x0c0d10, M, name='sensors')
    lathe([(.0094, -.0030), (.0094, .0005), (.0090, .0010), (.0060, .0014), (0, .0016)] if S.LEVEL == 2 else [(.0094, -.002), (.0092, .0008), (0, .0014)], n, slot, col, M, name='sensors', smooth=50)


# the letters of the badge, drawn square like the ones the car always had
R_ = rounded([(0, 0), (0, 1), (.60, 1), (.76, .84), (.76, .56), (.62, .42), (.78, 0), (.55, 0), (.41, .385), (.21, .385), (.21, 0)], [.01, .03, .10, .06, .06, .04, .01, .01, .02, .02, .01], 3)
R_IN = rounded([(.21, .57), (.21, .81), (.51, .81), (.55, .77), (.55, .61), (.51, .57)], .03, 3)
E_ = rounded([(.05, 0), (0, .10), (0, .42), (.05, .505), (0, .59), (0, .90), (.06, 1), (.70, 1), (.76, .90), (.76, .59), (.71, .505), (.76, .42), (.76, .10), (.70, 0)], [.06, .06, .05, .03, .05, .06, .06, .06, .06, .05, .03, .05, .06, .06], 3)
E_IN = [rounded([(.21, a), (.21, b), (.55, b), (.55, a)], .05, 3) for a, b in ((.19, .415), (.595, .81))]


def badge(sh, x=-.262, y=.4900, size=.036):
    """Two red strokes and the name of the car, on a small carrier clipped into the mesh."""
    o = np.array([x, y]); p = Vector(sh(o, .0085 if S.LEVEL else .0050)); n = Vector(sh.normal(o)); X = Vector((1, 0, 0)); X = (X - n * X.dot(n)).normalized(); M = frame(p, X, n.cross(X)); k, lean = size, .22
    put = lambda q, dx: [((a + dx + lean * (b - .5)) * k, (b - .5) * k) for a, b in q]
    bev = dict(r=.0006, seg=S.pick(1, 1, 3)) if S.LEVEL else dict(r=0)
    plate(rounded([((a + lean * (b - .5) * 1.2) * k, (b - .5) * k * 1.26) for a, b in ((-1.66, 0), (1.48, 0), (1.48, 1), (-1.66, 1))], .004, S.pick(1, 2, 5)), .0030, 'gloss', 0x101116, M @ Matrix.Translation((0, 0, -.0030)), r=.0008 if S.LEVEL else 0, seg=2, name='badge')
    for dx in (-1.50, -1.08): plate(put([(0, 0), (.26, 0), (.26, 1), (0, 1)], dx), .0026, 'gloss', 0xd3121f, M, name='badge', **bev)
    plate(put(R_, -.36), .0028, 'metal', CHROME, M, holes=[put(R_IN, -.36)], name='badge', **bev); plate(put(E_, .56), .0028, 'metal', CHROME, M, holes=[put(q, .56) for q in E_IN], name='badge', **bev)


def emblem(s, y=.647, size=.056):
    """The marque: four diamonds, each linked through the next."""
    p = Vector(s.hit((0, y, 4), (0, 0, -1))); n = s.normal(p); X = Vector((1, 0, 0)); Y = n.cross(X); r = size * .56; step = size * .78; m = S.pick(3, 5, 9)
    base = dense(rounded([(r, 0), (0, r), (-r, 0), (0, -r)], r * .16, m), S.pick(.03, .012, .0022), True)
    prof = [(-.0036, -.0016), (.0036, -.0016), (.0037, .0002), (.0031, .0011), (.0022, .0016), (-.0022, .0016), (-.0031, .0011), (-.0037, .0002)] if S.LEVEL == 2 else [(-.0036, -.0012), (.0036, -.0012), (.0025, .0015), (-.0025, .0015)]
    for i in range(4):
        c = (i - 1.5) * step; P, N = [], []
        for a, b in base:
            q = p + X * (c + a) + Y * b; h = s.hit(q + n * .1, -n) or s.near(q); m_ = s.normal(h)
            # over on one crossing, under on the next
            w = 0.0
            for sg, end in ((1, 3), (-1, 0)):
                if i != end:
                    d = math.hypot(a - sg * step / 2, abs(b) - (r - step / 2)); w += (1 if (b > 0) == (sg > 0) else -1) * float(ease(1 - d / (r * .62)))
            P.append((h + m_ * (.0026 + .0013 * w))[:]); N.append(m_[:])
        sweep(P, prof, 'metal', CHROME, closed=True, up=N, name='emblem', smooth=40)


# ------------------------------------------------------------------------------------------------ corner intakes

def intake(s):
    """The intake in the corner: frame, honeycomb, two upright blades, and a cooler and the brake duct behind."""
    sh = sheet(s, 'side'); nc, step = S.pick(1, 3, 7), S.pick(.12, .05, .016); D = Vector(sh.d)
    s.hole(ring(SIDE, -.0125, SIDE_R, S.pick(2, 4, 8), .03), FV, .030, 'gloss', JET, roll=.0025, inward=sh.d, facing=.02, name='intake frame')
    fr = lambda rows, slot, col, **kw: surround(sh, SIDE, SIDE_R, rows, slot, col, nc, step, **{'name': 'intake frame', **kw})
    if S.LEVEL == 2: fr([(-.0112, .0080), (-.0112, .0006), (-.0107, -.0006), (-.0096, -.0015), (-.0084, -.0018), (-.0040, -.0018), (-.0030, -.0013), (.0008, .0036), (.0015, .0046), (.0018, .0060), (.0022, .0340), (.0050, .0350), (.0070, .0500)], 'gloss', JET)
    else: fr([(-.0113, .0040), (-.0102, -.0014), (-.0036, -.0016), (.0010, .0044), (.0022, .0500)], 'gloss', JET)
    fr([(.0050, .0480), (.0090, .0540), (.0150, .1260), (.0900, .1260)] if S.LEVEL else [(.002, .048), (.015, .090), (.090, .090)], 'trim', SHADE, name='duct')
    k = S.pick(1.8, 1, 1); honey(sh, shrink(SIDE, .0014), .0385 * k, .0235 * k, .0210, .0200, S.pick(.005, .0023, .0021), at=(.735, .330), lift=.0036, close=.0038, tilt=.0028 if S.LEVEL else 0, name='intake mesh')
    def blade(u, t, front, back, slot, col, bow):
        k = np.linspace(.007, .993, S.pick(3, 6, 22)); w = u + bow * (4 * (k - .5) ** 2 - 1); q = spot(w, k, SIDE); c = back - front
        o = [(-.16, 0), (-.42, .05), (-.50, .14), (-.50, .34), (-.42, .66), (-.38, 1), (.38, 1), (.42, .66), (.50, .34), (.50, .14), (.42, .05), (.16, 0)] if S.LEVEL == 2 else [(-.30, 0), (-.50, .16), (-.38, 1), (.38, 1), (.50, .16), (.30, 0)]
        sweep(sh(q, np.full(1, front)), [(a * t, b * c) for a, b in o], slot, col, up=D[:], smooth=50, name='blades')
        if S.LEVEL: sweep(sh(q, np.full(1, back)), [(-.80 * t, .0040), (-.80 * t, -.0016), (-.66 * t, -.0030), (.66 * t, -.0030), (.80 * t, -.0016), (.80 * t, .0040)], 'gloss', 0x101217, up=(-D)[:], caps=False, smooth=35, name='blades')
    blade(.355, .0095, .0030, .0190, 'gloss', 0x14161b, .012); blade(.775, .0150, .0010, .0190, 'paint', 0xffffff, .018)
    if not S.LEVEL: return
    Z = -D; X = Vector((Z.z, 0, -Z.x)).normalized(); Y = Z.cross(X)
    core(frame(sh(np.array([.762, .330]), .1080), X, Y), .270, .236, S.pick(0, .0170, .0092), S.pick(0, .0110, .0046), col=0x7c828c, name='cooler')
    # brake duct: a funnel with a flange, and a ribbed hose leading back to the wheel
    B = frame(sh(np.array([.640, .262]), .0700), X, Y); n = S.pick(8, 14, 44)
    lathe([(.0370, -.004), (.0370, .0015), (.0355, .0028), (.0300, .0028), (.0280, .0016), (.0240, -.0120), (.0225, -.0400), (.0225, -.0500)], n, 'trim', 0x131418, B, shape=lambda a: 1 - .10 * abs(math.sin(a)), name='brake duct')
    if S.LEVEL == 2:
        lathe([p for i in range(9) for p in ((.0222, -.012 - i * .0042), (.0206, -.0141 - i * .0042))], n, 'trim', 0x0e0f12, B, name='brake duct')
        for i in range(4): a = PI / 4 + i * PI / 2; screw(B @ Matrix.Translation((.0328 * math.cos(a), .0310 * math.sin(a), .0028)), .0026)
        for i in range(3):  # a guard across the mouth
            box((0, (i - 1) * .0130, .0005), (.0530 - .012 * abs(i - 1), .0014, .0030), 'metal', 0x4e545e, r=.0004, seg=1, M=B, name='brake duct')
        for v in (.215, .435):  # cooler mounts
            p = sh(np.array([.8000, v]), .0990); box((0, 0, 0), (.030, .014, .010), 'trim', 0x17181c, r=.002, M=frame(p, X, Y), name='cooler'); screw(frame(Vector(p) + Z * .005, X, Y), .0036)


def curtain(s):
    """The air curtain: a slim upright slot behind the corner that leads air along the wheel."""
    sh = sheet(s, 'side'); lowz, topz = (float(sh.z(np.array(spot(1, k, SIDE)) + [.012, 0])) for k in (.05, .92))
    o = [(lowz - .062, .222), (lowz - .040, .222), (topz - .026, .398), (topz - .044, .402)]
    where = lambda q: q.x > .6
    piece, _ = s.hole(ring(o, 0, .006, S.pick(1, 3, 6), .03), SV, .045, 'gloss', JET, roll=.0030, inward=(-.75, 0, -.66), where=where, name='air curtain')
    s.patch(piece, 'trim', SHADE, shift=Vector((-.75, 0, -.66)) * .042, name='air curtain')
    if not S.LEVEL: return
    for i in range(S.pick(0, 3, 6)):
        k = (i + .7) / S.pick(1, 3.4, 6.4); a, b = spot(-.03, k, o), spot(1.03, k, o); pts = [Vector(s.hit((4, q[1], q[0]), (-1, 0, 0)) or s.near((.9, q[1], q[0]))) + Vector((-.0050, 0, -.0030)) for q in np.linspace(a, b, 5)]
        sweep([p[:] for p in pts], [(-.0011, -.0130), (.0011, -.0130), (.0014, .0030), (0, .0044), (-.0014, .0030)], 'gloss', 0x24272e, up=(.85, .10, .30), name='air curtain', smooth=40)


# ------------------------------------------------------------------------------------------------ slits, lids, sensors, washers

def slits(s):
    """The three flat slits between grille and bonnet, with fine mesh in them."""
    y, h = S.SLIT_Y, .0095; sh = Sheet(s, -.06, .37, y - .03, y + .03, (0, -.10, -1), S.pick(.02, .01, .008))
    for i, (a, b) in enumerate(S.SLITS):
        o = [(-.05 if i == 0 else a - .003, y - h), (b - .003, y - h), (b + .005, y + h), (-.05 if i == 0 else a + .005, y + h)]; r = [0 if i == 0 else .0030, .0030, .0030, 0 if i == 0 else .0030]
        s.hole(dense(rounded(o, r, S.pick(1, 3, 5)), .03, True), FV, .024, 'gloss', JET, roll=.0018, inward=sh.d, name='slits')
        z = [(max(0, p[0]), p[1]) for p in shrink(o, -.0006)]; q = np.array([[sh(np.array([x, v]), .0215) for x in np.linspace(z[0][0], z[2][0], S.pick(2, 4, 8))] for v in (z[0][1], z[2][1])]); grid(q, 'trim', SHADE, name='slits')
        if not S.LEVEL: continue
        honey(sh, z, *((.0112, .0072) if S.LEVEL == 2 else (.0220, .0140)), .0095, .0060, .0009 if S.LEVEL == 2 else .0014, 0x20232a, 0x0a0b0e, at=(0, y), lift=.0008, close=.0012, fine=False, name='slit mesh')
        w = np.linspace(z[0][0], z[1][0] + .004, S.pick(2, 4, 12)); pts = sh(np.stack([w, np.full(len(w), y - .0010)], 1), .0040)
        sweep(pts, rounded([(-.0014, -.0050), (.0014, -.0050), (.0010, .0022), (-.0010, .0022)], .0007, 2) if S.LEVEL == 2 else [(-.0013, -.005), (.0013, -.005), (0, .002)], 'gloss', 0x14161b, up=(-sh.d), name='slits')


def lids(s):
    """The towing eye's cover beside the grille, the lamp washer's cover, and the sensor in the bumper."""
    if S.LEVEL:
        seam(s, ring([(.486, .226), (.560, .226), (.570, .272), (.508, .272)], 0, .008, S.pick(1, 3, 6), .02), FV)
        seam(s, ring([(.612, .457), (.662, .464), (.665, .486), (.615, .479)], 0, .004, S.pick(1, 3, 6), .02), FV)
    x, y = .748, .4760; p = Vector(s.hit((x, y, 4), (0, 0, -1))); n = s.normal(p); a = np.linspace(0, TAU, S.pick(8, 16, 40), endpoint=False); M = frame(p - n * .0004, Vector((n.z, 0, -n.x)), Vector((0, 1, 0)))
    view = View(-n, o=p); s.hole(np.stack([np.cos(a), np.sin(a)], 1) * .0124, view, .006, 'trim', JET, roll=.0008, name='sensors', where=lambda q: q.z > 1.2)
    sensor(M, 'paint', 0xffffff)


def washers(s):
    """Two twin-jet nozzles at the foot of the windscreen (this half: one)."""
    if not S.LEVEL: return
    p = Vector(s.hit((.300, 4, S.SCREEN_Z + .105), (0, -1, 0)) or (.3, .8, 1.29)); n = s.normal(p); X = Vector((1, 0, 0)); X = (X - n * X.dot(n)).normalized(); M = frame(p, X, n.cross(X))
    rows = [(rrect(.0130, .0088, .0040, S.pick(1, 2, 5)) + [0, dy], z) for dy, z in ((0, -.002), (0, .0012), (.0004, .0030), (.0016, .0052))]; k = [1, 1, .93, .74]
    stack([(q * f, z) for (q, z), f in zip(rows, k)], 'gloss', JET, M, cap=True, name='washers')
    if S.LEVEL == 2:
        for sx in (-1, 1):
            J = M @ Matrix.Translation((sx * .0052, .0080, .0030)) @ Matrix.Rotation(-1.15, 4, 'X')
            lathe([(.0021, -.001), (.0021, .0009), (.0016, .0012), (.0009, .0009), (.0008, -.0008), (0, -.0008)], 16, 'metal', 0x7f858f, J, name='washers')


# ------------------------------------------------------------------------------------------------ lip

def nosepath(s, y, n):
    """The outline of the nose from above at a height, from the middle round to the wheel arch: points and outward directions."""
    P = []; c = Vector((.42, y, 1.62))
    for x in np.linspace(0, .42, max(2, int(n * .4)), endpoint=False): P.append(s.hit((x, y, 4), (0, 0, -1)))
    for a in np.linspace(0, 1.565, max(3, int(n * .6))): d = Vector((math.sin(a), 0, math.cos(a))); P.append(s.hit(c + d * 3, -d))
    P = np.array([p[:] for p in P if p is not None]); P = P[P[:, 2] > S.AXF + math.sqrt(S.ARCH ** 2 - (S.WR - y) ** 2) + .012]; T = np.gradient(P, axis=0); N = np.stack([-T[:, 2], np.zeros(len(P)), T[:, 0]], 1) * -1; N[0] = (0, 0, 1)
    N = np.where((N[:, 2:] < 0) & (N[:, :1] < 0), -N, N); N /= np.linalg.norm(N, axis=1)[:, None]; N = np.where((N[:, 0] < -.01)[:, None], -N, N)
    return P, N


def lip(s):
    """A carbon splitter that follows the nose and turns up into winglets, a gloss blade along the bumper's lower edge
    with stays between the two, and its fasteners."""
    P, N = nosepath(s, .150, S.pick(12, 26, 84)); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); t = L / L[-1]; top = .1050; flat = np.array([1, 0, 1]); up = lambda y: np.array([0, y, 0])
    out = .024 + .016 * ease((t - .45) / .35) - .012 * ease((t - .90) / .10); rise = .046 * ease((t - .58) / .28) ** 1.4 * (1 - .72 * ease((t - .90) / .10))
    if S.LEVEL == 2: rows = [(-.120, -.0090, 0), (-.012, -.0095, 0), (-.0040, -.0090, 0), (-.0010, -.0075, .02), (0, -.0050, .06), (-.0004, -.0022, .5), (-.0014, .0002, .92), (-.0024, .0011, 1), (-.0036, .0008, .97), (-.0046, -.0004, .60), (-.0066, -.0004, .22), (-.0100, .0000, .05), (-.0180, .0002, 0), (-.120, .0010, 0)]
    else: rows = [(-.120, -.0090, 0), (-.0030, -.0092, 0), (0, -.0050, .05), (-.0014, .0008, 1), (-.0050, .0, .9), (-.0080, 0, .15), (-.120, .0010, 0)]
    G = np.array([P * flat + N * np.maximum(out + a, -.12)[:, None] + np.stack([0 * t, top + b + rise * k, 0 * t], 1) for a, b, k in rows]); grid(G, 'carbon', 0xffffff, name='splitter', smooth=50)
    Part(G[:, -1], [tuple(range(len(G)))], 'carbon', 0xffffff, name='splitter', smooth=20)
    # the blade: a gloss edge on the bumper, running down over its undercut
    def skin(y, lift):
        out_ = []
        for p, d in zip(P * flat + up(y), N): h = s.hit(p + d * .15, -d) or s.near(p); out_.append((h + s.normal(h) * lift)[:])
        return np.array(out_)
    fade = 1 - .55 * ease((t - .93) / .07); f_ = fade[:, None]
    if S.LEVEL == 2: G = [skin(.1625, -.0010), skin(.1620, .0010), skin(.1600, .0020)] + [P * flat + up(y) + N * (a * f_ + .0016) for y, a in ((.1530, .0058), (.1490, .0082), (.1470, .0086), (.1455, .0080), (.1440, .0058))] + [skin(.1405, .0022)]
    else: G = [skin(.162, -.0005), skin(.160, .002), P * flat + up(.147) + N * (.0084 * f_ + .001), skin(.140, .002)]
    U = [G[-1], skin(.128, .0016), skin(.114, .0016)]; U.append(U[-1] * [1, 0, 1] + up(top - .003))  # and dull black below it, shut against the splitter
    for q, slot in ((G, 'gloss'), (U, 'trim')): q = np.array(q); grid(q, slot, JET, name='lip blade', smooth=42); Part(q[:, -1], [tuple(range(len(q)))], slot, JET, name='lip blade', smooth=20)
    if S.LEVEL < 2: return
    at = lambda f, a: (np.array([np.interp(f, t, (P + N * a)[:, i]) for i in range(3)]) * flat, Vector([np.interp(f, t, N[:, i]) for i in range(3)]).normalized())
    for f in np.linspace(.045, .66, 8):  # stays
        p, d = at(f, 0); X = Vector((0, 1, 0)).cross(d); o = rounded([(-.030, 0), (.012, 0), (.0035, .0385), (-.004, .0385)], [.001, .003, .002, .001], 3)
        plate(o, .0026, 'gloss', 0x14161b, frame(Vector(p) + Vector((0, top, 0)) - X * -.0013, d, Vector((0, 1, 0))), r=.0006, seg=2, name='stays')
    for f in np.linspace(.020, .88, 15):  # screws in washers along the splitter
        p, d = at(f, .0100 + .010 * float(ease((f - .45) / .35)) - .006 * float(ease((f - .62) / .2))); X = Vector((0, 1, 0)).cross(d); M = frame(Vector(p) + Vector((0, top + .0002, 0)), d, X)
        if M.to_3x3().col[2].y < 0: M = frame(Vector(p) + Vector((0, top + .0002, 0)), d, -X)
        lathe([(.0066, 0), (.0064, .0008), (.0056, .0011), (.0036, .0011)], 26, 'metal', 0x6d727b, M, name='screws'); screw(M @ Matrix.Translation((0, 0, .0008)), .0038, 0x9ea4ad)


# ------------------------------------------------------------------------------------------------ what the viewer and r8.py call

def build(s, c):
    if s is None: return print('r8_front needs the body')
    headlamp(s); grille_hole(s); intake(s); curtain(s); slits(s); lids(s); washers(s); lip(s)


def middle(s, c):
    if s is None: return
    grille(s); emblem(s)
    if S.LEVEL == 2:
        for side in (1, -1): lampwords(s, side)
