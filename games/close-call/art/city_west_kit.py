"""Building blocks for the western districts' models (city_west_*.py): walls with real openings, windows, doors, tiled roofs,
railings, awnings, fruit. Everything asks `lv()` how fine to be, so a building is described once for all three levels.

    with at(x, y, z, ry): ...   what is made inside is moved there
    bx, qd, cyl, rod, ball ...  add faces; flush() at the end of a model turns them into Parts (done by @model)
x is to the right seen from the front, y up, the front looks along +z.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mapkit import *
from contextlib import contextmanager

LV, M, ACC, MODELS = [2], [np.eye(4)], {}, {}
DARK, FRAME, WHITE, IRON, STEEL = 0x14161a, 0xe9e6df, 0xf4f1ea, 0x1d1f22, 0x9da3a8
lv = lambda: LV[0]
hashy = lambda *a: (math.sin(sum(v * k for v, k in zip(a, (12.9898, 78.233, 37.719, 4.581))) + 1.3) * 43758.5453) % 1


def model(name, leaf=False, **opt):
    """Register a function as a model. opt: reach (metres over which corners shade), leaf (seen from both sides)."""
    def deco(fn):
        def run(level, *a):
            LV[0] = level; M[:] = [np.eye(4)]; ACC.clear()
            r = fn(*a); flush(); return r
        MODELS[name] = run; run.leaf = leaf; run.opt = opt
        return fn
    return deco


@contextmanager
def at(x=0, y=0, z=0, ry=0, rx=0, rz=0, s=1):
    S = np.diag([*(s if hasattr(s, '__len__') else (s, s, s)), 1.0])
    M.append(M[-1] @ np.array(place((x, y, z), rx, ry, rz)) @ S)
    try: yield
    finally: M.pop()


def shade(col, k): c = [(col >> 16) & 255, (col >> 8) & 255, col & 255]; return sum(min(255, max(0, int(v * k))) << s for v, s in zip(c, (16, 8, 0)))
def blend(a, b, t): return sum(int(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s for s in (16, 8, 0))


def shaded(V, n, kind):
    """How much of the baked corner shade a surface of n faces takes. Light also comes back from floors and pale walls, which the baking
    does not know; and a wide face has only its corners to carry the shade, so a dark corner must not darken the whole wall."""
    return .3 if kind in ('room', 'glass') or float(np.linalg.norm(np.ptp(V, 0))) / math.sqrt(n) > 2.6 else .62


def face(kind, col, V, F, uv=None, tint=0, seed=0, sway=0, ao=None, smooth=35):
    m = M[-1]; V = np.asarray(V, float).reshape(-1, 3); n = len(V); V = V @ m[:3, :3].T + m[:3, 3]
    if ao is None: ao = shaded(V, len(F), kind)
    if np.linalg.det(m[:3, :3]) < 0: F = [f[::-1] for f in F]
    a = ACC.setdefault((kind, smooth, ao, uv is not None), dict(V=[], F=[], C=[], UV=[], tint=[], seed=[], sway=[], n=0))
    C = np.tile(lin(col), (n, 1)) if isinstance(col, (int, np.integer)) else np.asarray(col, float).reshape(-1, 3) * np.ones((n, 1))
    a['V'].append(V); a['F'] += [tuple(i + a['n'] for i in f) for f in F]; a['C'].append(C); a['UV'].append(np.zeros((n, 2)) if uv is None else np.asarray(uv, float).reshape(-1, 2))
    for k, v in (('tint', tint), ('seed', seed), ('sway', sway)): a[k].append(np.broadcast_to(np.asarray(v, float), (n,)))
    a['n'] += n


def flush():
    for (kind, smooth, ao, has), a in ACC.items():
        p = Part(np.concatenate(a['V']), a['F'], kind, np.concatenate(a['C']), smooth=smooth, ao=ao)
        if has: p.UV = np.concatenate(a['UV'])
        for k in ('tint', 'seed', 'sway'): setattr(p, k, np.concatenate(a[k]))
    ACC.clear()


def put(p, **kw):
    """A Part made with carkit's tools, moved to where we are."""
    for q in (p if isinstance(p, list) else [p]):
        q.move(M[-1]); q.ao = shaded(q.V, len(q.F), q.slot) if q.ao == 1 else q.ao
        for k, v in kw.items(): setattr(q, k, v)
    return p


# ---------------------------------------------------------------- simple solids

def qd(a, b, c, d, kind, col, uv=None, both=False, **k):
    """Four corners anticlockwise from the front. uv 'm': metres; 'bay': one window bay."""
    if uv == 'm': w, h = np.linalg.norm(np.subtract(b, a)), np.linalg.norm(np.subtract(d, a)); uv = [(0, 0), (w, 0), (w, h), (0, h)]
    elif uv == 'bay': uv = [(0, 0), (1, 0), (1, 1), (0, 1)]
    elif uv is not None and len(uv) == 4 and not hasattr(uv[0], '__len__'): uv = [(uv[0], uv[1]), (uv[2], uv[1]), (uv[2], uv[3]), (uv[0], uv[3])]
    face(kind, col, [a, b, c, d], [(0, 1, 2, 3)], uv, **k)
    if both: face(kind, col, [a, d, c, b], [(0, 1, 2, 3)], None if uv is None else [uv[0], uv[3], uv[2], uv[1]], **k)


def bx(x0, x1, y0, y1, z0, z1, kind, col, skip='', **k):
    """A box by its limits; skip: faces nobody sees, out of f k l r t b."""
    x0, x1, y0, y1, z0, z1 = min(x0, x1), max(x0, x1), min(y0, y1), max(y0, y1), min(z0, z1), max(z0, z1)
    P = dict(f=[(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], k=[(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)], r=[(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)],
             l=[(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], t=[(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)], b=[(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)])
    V, F = [], []
    for q in 'fkrltb':
        if q in skip: continue
        F.append(tuple(range(len(V), len(V) + 4))); V += P[q]
    if F: face(kind, col, V, F, **k)


def cb(x, y, z, w, h, d, kind, col, skip='', **k): bx(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, kind, col, skip, **k)


def slab(x0, x1, y0, y1, z0, z1, kind, col, r=.03, skip='', **k):
    """A box whose long edges catch the light: a small chamfer round the top and front (close up only)."""
    if lv() < 2 or r <= 0: return bx(x0, x1, y0, y1, z0, z1, kind, col, skip, **k)
    c, h = np.array([x0 + x1, y0 + y1, z0 + z1]) / 2, np.abs([x1 - x0, y1 - y0, z1 - z0]) / 2; p = box(c, h * 2, kind, col, r=r, seg=1)
    q = (p.V - c) / h; p.N = np.where(np.abs(q) >= np.abs(q).max(1, keepdims=True) - 1e-6, np.sign(q), 0.); put(p)  # every corner faces the way its big face does: flat sides, and only the edge between them turns
    for q, v in k.items(): setattr(p, q, v)


def ring(n, r, y, x=0, z=0, a0=0, sq=(1, 1)): return [(x + math.cos(a0 + i / n * TAU) * r * sq[0], y, z - math.sin(a0 + i / n * TAU) * r * sq[1]) for i in range(n)]


def turn(prof, n, kind, col, x=0, z=0, sq=(1, 1), cap='t', smooth=50, a0=0, uv=False, **k):
    """A profile [(radius, y)] from the bottom up, turned round the y axis. cap: t, b."""
    V, F, C = [], [], []; cols = col if hasattr(col, '__len__') else None
    for j, (r, y) in enumerate(prof): V += ring(n, max(r, 1e-4), y, x, z, a0, sq); C += [lin(cols[min(j, len(cols) - 1)])] * n if cols is not None else []
    F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)]
    face(kind, np.array(C) if cols is not None else col, V, F, smooth=smooth, **k)
    top = lin(cols[-1]) if cols is not None else col; bot = lin(cols[0]) if cols is not None else col
    if 't' in cap and prof[-1][0] > 1e-3: face(kind, top, ring(n, prof[-1][0], prof[-1][1], x, z, a0, sq), [tuple(range(n))], smooth=20, **k)
    if 'b' in cap and prof[0][0] > 1e-3: face(kind, bot, ring(n, prof[0][0], prof[0][1], x, z, a0, sq), [tuple(range(n))[::-1]], smooth=20, **k)


def cyl(x, z, y0, y1, r, n, kind, col, r1=None, cap='t', **k): turn([(r, y0), (r if r1 is None else r1, y1)], n, kind, col, x, z, cap=cap, **k)


def basis(d):
    d = np.asarray(d, float); d = d / max(1e-9, np.linalg.norm(d)); u = np.cross((0, 1, 0) if abs(d[1]) < .95 else (1, 0, 0), d); u /= np.linalg.norm(u); return d, u, np.cross(d, u)


def rod(p, q, r, kind, col, n=6, r1=None, cap=False, smooth=60, **k):
    """A straight bar between two points."""
    p, q = np.asarray(p, float), np.asarray(q, float); _, u, v = basis(q - p); r1 = r if r1 is None else r1; V = []
    for c, s in ((p, r), (q, r1)): V += [c + (u * math.cos(i / n * TAU + PI / n) + v * math.sin(i / n * TAU + PI / n)) * s for i in range(n)]
    F = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + ([tuple(range(n))[::-1], tuple(range(n, 2 * n))] if cap else [])
    face(kind, col, V, F, smooth=smooth if n > 4 else 30, **k)


def pipe(path, r, kind, col, n=6, closed=False, cap=False, smooth=60, **k):
    """A round bar along points; r one radius or a function of 0..1."""
    P = np.asarray(path, float); m = len(P); T = (np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed else np.gradient(P, axis=0); V = []; _, u, _ = basis(T[0])
    for i in range(m):
        t = T[i] / max(1e-9, np.linalg.norm(T[i])); u = u - t * (u @ t); u /= np.linalg.norm(u); v = np.cross(t, u); s = r(i / max(1, m - 1)) if callable(r) else r
        V += [P[i] + (u * math.cos(j / n * TAU) + v * math.sin(j / n * TAU)) * s for j in range(n)]
    F = [(i * n + j, i * n + (j + 1) % n, ((i + 1) % m) * n + (j + 1) % n, ((i + 1) % m) * n + j) for i in range(m if closed else m - 1) for j in range(n)]
    if cap and not closed: F += [tuple(range(n))[::-1], tuple(range((m - 1) * n, m * n))]
    face(kind, col, V, F, smooth=smooth, **k)


def ball(x, y, z, r, kind, col, n=8, m=5, sq=(1, 1, 1), smooth=80, **k):
    """A sphere, or an egg with sq."""
    V, F = [(x, y - r * sq[1], z)], []
    for j in range(1, m):
        a = j / m * PI - PI / 2; V += [(x + math.cos(a) * math.cos(i / n * TAU) * r * sq[0], y + math.sin(a) * r * sq[1], z - math.cos(a) * math.sin(i / n * TAU) * r * sq[2]) for i in range(n)]
    V.append((x, y + r * sq[1], z)); q = len(V) - 1
    F += [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)] + [(1 + j * n + i, 1 + j * n + (i + 1) % n, 1 + (j + 1) * n + (i + 1) % n, 1 + (j + 1) * n + i) for j in range(m - 2) for i in range(n)] + [(1 + (m - 2) * n + i, 1 + (m - 2) * n + (i + 1) % n, q) for i in range(n)]
    face(kind, col, V, F, smooth=smooth, **k)


def loft(rings, kind, col, closed=True, caps=True, smooth=45, **k):
    """Skin over rings of points, each the same length, wound anticlockwise seen from the end they run towards."""
    R = np.asarray(rings, float); a, n = R.shape[:2]; F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(a - 1) for j in range(n if closed else n - 1)]
    if caps: F += [tuple(range(n))[::-1], tuple(range((a - 1) * n, a * n))]
    face(kind, col, R.reshape(-1, 3), F, smooth=smooth, **k)


def poly(pts, z0, z1, kind, col, edge=None, back=False, **k):
    """An outline [(x, y)] anticlockwise, pushed from z0 to z1 (front). Convex pieces only, or one Blender can fill."""
    n = len(pts); face(kind, col, [(x, y, z1) for x, y in pts], [tuple(range(n))], smooth=20, **k)
    if back: face(kind, col, [(x, y, z0) for x, y in pts], [tuple(range(n))[::-1]], smooth=20, **k)
    V, F = [], []
    for i in range(n): (a, b), (c, d) = pts[i], pts[(i + 1) % n]; F.append(tuple(range(len(V), len(V) + 4))); V += [(c, d, z1), (a, b, z1), (a, b, z0), (c, d, z0)]
    face(kind, edge or col, V, F, smooth=30, **k)


def words(s, size, kind, col, x=0, y=0, z=0, depth=.06, ry=0, res=2, fat=.012, space=1.0, far=False, **k):
    """Raised letters, middle at x, y, their back at z. Flat ones across the street, none far away."""
    L = lv()
    if L == 0 and not far: return
    cu = bpy.data.curves.new('txt', 'FONT'); cu.body, cu.size, cu.extrude, cu.offset, cu.space_character = s, size, depth / 2 if L == 2 else 0, fat * size, space
    cu.font = bpy.data.fonts.load(os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles', 'fonts', 'Inter.woff2'), check_existing=True); cu.align_x, cu.align_y, cu.resolution_u = 'CENTER', 'CENTER', res if L == 2 else 1
    with at(x, y, z + (depth / 2 if L == 2 else depth), ry):
        p = put(carkit.curve_part(cu, kind, col, None, smooth=30), **k); n = M[-1][:3, 2]
        p.F = [f if np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]]) @ n > 0 else f[::-1] for f in p.F] if L < 2 else [f for f in p.F if np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]]) @ n > -1e-7]


# ---------------------------------------------------------------- walls and what goes in them

def grid_wall(x0, x1, y0, y1, holes, kind, col, margin=.3, z=0, **k):
    """A flat wall facing +z with rectangular holes (a, b, c, d) = x from, y from, x to, y to. Extra lines near edges keep the
    baked shade in the corners where it belongs."""
    m = margin if lv() == 2 else (margin * 1.3 if lv() == 1 else 0); X, Y = {x0, x1}, {y0, y1}
    if m: X |= {x0 + m, x1 - m} if x1 - x0 > 3 * m else set(); Y |= {y0 + m, y1 - m} if y1 - y0 > 3 * m else set()
    for a, b, c, d in holes: X |= {a, c}; Y |= {b, d}
    clean = lambda q, lo, hi: [v for i, v in enumerate(q) if lo - 1e-6 <= v <= hi + 1e-6 and (i == 0 or v - q[i - 1] > 1e-4)]
    must = {v for h in holes for v in h}
    X, Y = clean(sorted(X), x0, x1), clean(sorted(Y), y0, y1); near = lambda q, e: [v for v in q if v in must or v in e or all(abs(v - w) > .12 for w in must)]; X, Y = near(X, (x0, x1)), near(Y, (y0, y1))
    V, F, UV = [], [], []
    for i in range(len(X) - 1):
        for j in range(len(Y) - 1):
            cx, cy = (X[i] + X[i + 1]) / 2, (Y[j] + Y[j + 1]) / 2
            if any(a < cx < c and b < cy < d for a, b, c, d in holes): continue
            F.append(tuple(range(len(V), len(V) + 4))); V += [(X[i], Y[j], z), (X[i + 1], Y[j], z), (X[i + 1], Y[j + 1], z), (X[i], Y[j + 1], z)]
    face(kind, col, V, F, **k)


def reveal(a, b, c, d, depth, kind, col, sides='lrtb', z=0, **k):
    """The four cheeks of an opening running back from the wall."""
    V, F = [], []
    for q in sides:
        P = dict(l=[(a, b, z), (a, b, z - depth), (a, d, z - depth), (a, d, z)], r=[(c, b, z - depth), (c, b, z), (c, d, z), (c, d, z - depth)], t=[(a, d, z - depth), (c, d, z - depth), (c, d, z), (a, d, z)], b=[(a, b, z), (c, b, z), (c, b, z - depth), (a, b, z - depth)])[q]
        F.append(tuple(range(len(V), len(V) + 4))); V += P
    face(kind, col, V, F, **k)


def bars(x0, x1, y0, y1, z0, z1, nx, ny, t, kind, col, edge=None, **k):
    """A frame round a rectangle with nx by ny panes."""
    e = edge or t; s = 'kb' if True else ''
    for a, b in ((x0, x0 + e), (x1 - e, x1)): bx(a, b, y0, y1, z0, z1, kind, col, 'kbt', **k)
    for a, b in ((y0, y0 + e), (y1 - e, y1)): bx(x0 + e, x1 - e, a, b, z0, z1, kind, col, 'klr', **k)
    for i in range(1, nx): x = x0 + (x1 - x0) * i / nx; bx(x - t / 2, x + t / 2, y0 + e, y1 - e, z0, z1 - .008, kind, col, 'kbt', **k)
    for j in range(1, ny): y = y0 + (y1 - y0) * j / ny; bx(x0 + e, x1 - e, y - t / 2, y + t / 2, z0, z1 - .012, kind, col, 'klr', **k)


def pane(x0, x1, y0, y1, z, bays=(1, 1), seed=0, slot='room', col=0x10181c): qd((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), slot, col, uv=(0, 0, bays[0], bays[1]), seed=seed)


def louvres(x0, x1, y0, y1, z, kind, col, step=.075, d=.035, **k):
    n = max(2, int((y1 - y0) / step)); V, F = [], []
    for i in range(n):
        a = y0 + (y1 - y0) * i / n; b = y0 + (y1 - y0) * (i + 1) / n; F.append(tuple(range(len(V), len(V) + 4))); V += [(x0, a, z + d), (x1, a, z + d), (x1, b, z), (x0, b, z)]
        F.append(tuple(range(len(V), len(V) + 4))); V += [(x0, a, z), (x1, a, z), (x1, a, z + d), (x0, a, z + d)]
    face(kind, col, V, F, **k)


def shutter(x, y0, y1, w, z, col, kind='wood', **k):
    """A louvred leaf fixed back against the wall."""
    if lv() < 2: return bx(x - w / 2, x + w / 2, y0, y1, z, z + .05, kind, col, 'k', **k)
    bars(x - w / 2, x + w / 2, y0, y1, z, z + .05, 1, 2, .06, kind, col, **k); louvres(x - w / 2 + .05, x + w / 2 - .05, y0 + .05, y1 - .05, z + .005, kind, shade(col, .9), **k); bx(x - w / 2, x - w / 2 + .001, y0, y1, z, z + .05, kind, col, 'fkrtb', **k)


def rejas(x0, x1, y0, y1, z, col=IRON, step=.13, curls=True, bulge=0):
    """Iron window bars standing off the wall, with scrolls."""
    if lv() < 2: return
    n = max(2, round((x1 - x0) / step)); t = .011
    for i in range(n + 1): x = x0 + (x1 - x0) * i / n; bx(x - t, x + t, y0, y1, z - t, z + t, 'metal', col, 'kbt')
    for y in (y0, y0 + (y1 - y0) * .22, y1 - (y1 - y0) * .2, y1): bx(x0, x1, y - t, y + t, z - t * 1.5, z + t * 1.5, 'metal', col, 'klr')
    for x in (x0, x1):
        for y in (y0, y1): bx(x - t, x + t, y - t, y + t, 0, z, 'metal', col, 'fk')
    if curls:
        for i in range(n):
            x, y, r = x0 + (x1 - x0) * (i + .5) / n, y1 - (y1 - y0) * .1, step * .34
            pipe([(x + math.cos(a) * r, y + math.sin(a) * r, z) for a in np.linspace(0, TAU, 8)[:-1]], .008, 'metal', col, n=3, closed=True)


def opening(o, wall, tint=0):
    """One thing in a wall, standing at z = 0 of the wall. o: x (middle), y, w, h, k (kind) and extras."""
    x, y, w, h, k = o['x'], o.get('y', 0), o['w'], o['h'], o.get('k', 'sash'); a, c, b, d = x - w / 2, x + w / 2, y, y + h; dp = o.get('depth', .16); fr = o.get('frame', FRAME); seed = o.get('seed', hashy(x, y, w)); fk = o.get('fk', 'paint')
    L = lv(); bays = o.get('bays', (1, 1)); door = k in ('door', 'glassdoor', 'double', 'garage', 'roll', 'french')
    if k == 'void': return
    if L < 2:
        z = 0 if L else 0
        if k in ('door', 'double'): qd((a, b, z), (c, b, z), (c, d, z), (a, d, z), o.get('dk', 'wood'), o.get('dc', 0x6a4028), tint=o.get('dt', 0))
        elif k in ('garage', 'roll'): qd((a, b, z), (c, b, z), (c, d, z), (a, d, z), 'metal' if k == 'roll' else 'paint', o.get('dc', 0xdedad2))
        elif k == 'shut': qd((a, b, z), (c, b, z), (c, d, z), (a, d, z), 'wood', o.get('sc', 0x2f6f62), tint=o.get('st', 0))
        else: pane(a, c, b, d, z, bays, seed)
        if L == 1 and o.get('sill', not door): bx(a - .1, c + .1, b - .1, b, 0, .1, 'concrete', o.get('sillc', WHITE), 'k')
        if L == 1 and o.get('hood'): bx(a - .3, c + .3, d + .12, d + .24, 0, .5, 'concrete', o.get('hoodc', WHITE), 'k')
        if L == 1 and o.get('shutters'):
            for s in (-1, 1): shutter(x + s * (w / 2 + min(.5, w * .25)), b, d, min(.9, w * .45), .01, o['shutters'], tint=o.get('st', 0))
        return
    kind, col, wt = wall; reveal(a, b, c, d, dp, kind, shade(col, .97) if isinstance(col, int) else col, 'lrt' if door else 'lrtb', tint=wt); z0, z1 = -dp - .02, -dp + .045
    if k == 'sash': pane(a, c, b, d, -dp, bays, seed); bars(a, c, b, d, z0, z1, 1, 2, .045, fk, fr, .06); bx(x - .012, x + .012, b, d, z0, z1 - .02, fk, fr, 'kbt')
    elif k == 'grid': pane(a, c, b, d, -dp, bays, seed); n = o.get('n', (3, 4)); bars(a, c, b, d, z0, z1, n[0], n[1], .03, fk, fr, .06)
    elif k == 'case': pane(a, c, b, d, -dp, bays, seed); bars(a, x, b, d, z0, z1, 1, 3, .03, fk, fr, .055); bars(x, c, b, d, z0, z1, 1, 3, .03, fk, fr, .055)
    elif k == 'slide': n = o.get('n', (2, 1)); pane(a, c, b, d, -dp, bays, seed); bars(a, c, b, d, z0, z1, n[0], n[1], .05, 'metal', fr, .05)
    elif k == 'jal':
        pane(a, c, b, d, -dp - .03, bays, seed); bars(a, c, b, d, z0, z1 + .02, o.get('n', 2), 1, .05, 'metal', fr, .05); louvres(a + .05, c - .05, b + .05, d - .05, -dp + .005, 'glass', 0x9fb6b4, .11, .05)
    elif k == 'shop': n = o.get('n', (max(1, round(w / 1.6)), 1)); pane(a, c, b, d, -dp, bays, seed); bars(a, c, b, d, z0, z1, n[0], 1, .045, 'metal', fr, .07); t = o.get('transom', .55); bx(a, c, d - t - .025, d - t + .025, z0, z1 - .01, 'metal', fr, 'klr') if t else None
    elif k == 'round': pane(a, c, b, d, -dp, bays, seed)
    elif k == 'shut': louvres(a + .05, x - .03, b + .05, d - .05, -.06, 'wood', o.get('sc', 0x2f6f62), tint=o.get('st', 0)); louvres(x + .03, c - .05, b + .05, d - .05, -.06, 'wood', o.get('sc', 0x2f6f62), tint=o.get('st', 0)); bars(a, x, b, d, -.08, -.015, 1, 2, .06, 'wood', o.get('sc', 0x2f6f62), .07, tint=o.get('st', 0)); bars(x, c, b, d, -.08, -.015, 1, 2, .06, 'wood', o.get('sc', 0x2f6f62), .07, tint=o.get('st', 0))
    elif k in ('door', 'double'):
        n = 2 if k == 'double' else 1; t = o.get('light', 0); top = d - t; dc, dk = o.get('dc', 0x6a4028), o.get('dk', 'wood')
        if t: pane(a, c, top, d, -dp, (1, 1), seed); bars(a, c, top, d, z0, z1, 1, 1, .05, 'paint', fr)
        for i in range(n):
            u, v = a + (c - a) * i / n, a + (c - a) * (i + 1) / n; qd((u, b, -dp), (v, b, -dp), (v, top, -dp), (u, top, -dp), dk, shade(dc, .82), tint=o.get('dt', 0)); bars(u + .02, v - .02, b + .02, top - .02, -dp, -dp + .03, 1, o.get('panels', 3), .1, dk, dc, .11, tint=o.get('dt', 0)); s = v - .12 if i == 0 else u + .12; rod((s, b + .95, -dp + .03), (s, b + 1.15, -dp + .07), .015, 'chrome', 0xd8b060, 5)
        bars(a - .001, c + .001, b, top + .02, -dp, -dp + .07, 1, 1, .05, 'paint', fr)
    elif k in ('glassdoor', 'french'):
        n = o.get('leaves', 2); t = o.get('light', 0); top = d - t; pane(a, c, b + .06, d, -dp, bays, seed); r = o.get('rows', 1 if k == 'glassdoor' else 4)
        for i in range(n):
            u, v = a + (c - a) * i / n, a + (c - a) * (i + 1) / n; bars(u + .01, v - .01, b, top, z0, z1, 1, r, .035, 'metal' if k == 'glassdoor' else 'wood', fr, .085); bx(u + .05, v - .05, b, b + .24, z0, z1 - .005, 'metal' if k == 'glassdoor' else 'wood', fr, 'kb')
            if k == 'glassdoor': s = v - .14 if i % 2 == 0 else u + .14; rod((s, b + .8, z1 + .05), (s, b + 1.35, z1 + .05), .014, 'chrome', 0xd5d8da, 5)
        if t: bars(a, c, top, d, z0, z1, n, 1, .04, 'metal', fr)
    elif k == 'garage':
        dc = o.get('dc', 0xe8e4dc); qd((a, b, -dp), (c, b, -dp), (c, d, -dp), (a, d, -dp), 'paint', shade(dc, .8)); m = o.get('rows', 4); nx = max(2, round(w / .62))
        for j in range(m):
            p, q = b + h * j / m + .015, b + h * (j + 1) / m - .015; bx(a + .01, c - .01, p, q, -dp, -dp + .02, 'paint', dc, 'klr')
            for i in range(nx): u = a + w * (i + .5) / nx; bx(u - w / nx * .36, u + w / nx * .36, p + .11, q - .11, -dp + .02, -dp + .032, 'paint', dc, 'k') if not (j == m - 1 and o.get('glass')) else pane(u - w / nx * .36, u + w / nx * .36, p + .11, q - .11, -dp + .024, (1, 1), seed)
    elif k == 'roll': louvres(a, c, b, d, -dp, 'metal', o.get('dc', 0xb8bcbc), .1, .03); bx(a, c, d - .02, d + .02, -dp, -dp + .06, 'metal', 0x8a8e90, 'k'); bx(a, a + .06, b, d, -dp, -.02, 'metal', 0x7f8486, 'k'); bx(c - .06, c, b, d, -dp, -.02, 'metal', 0x7f8486, 'k')
    if o.get('sill', not door): slab(a - .09, c + .09, b - .1, b + .01, -dp + .05, .09, 'concrete', o.get('sillc', WHITE), .015)
    if o.get('trim'): e = o.get('tw', .13); tc = o['trim']; [bx(p, q, b if door else b - .1, d + e, 0, .035, 'plaster', tc, 'kb', tint=o.get('tt', 0)) for p, q in ((a - e, a), (c, c + e))]; bx(a, c, d, d + e, 0, .035, 'plaster', tc, 'klr', tint=o.get('tt', 0)); o.get('key') and bx(x - .12, x + .12, d - .03, d + e + .08, 0, .07, 'plaster', tc, 'k', tint=o.get('tt', 0))
    if o.get('hood'): slab(a - .3, c + .3, d + .14, d + .24, 0, .55, 'concrete', o.get('hoodc', WHITE), .02)
    if o.get('shutters'):
        for s in (-1, 1): shutter(x + s * (w / 2 + .06 + min(.9, w * .45) / 2 + (o.get('tw', .13) if o.get('trim') else 0)), b, d, min(.9, w * .45), .01, o['shutters'], tint=o.get('st', 0))
    if o.get('bars'): rejas(a - .02, c + .02, b - .02, d + .02, .07, o.get('barc', IRON))
    if o.get('box'): cb(x, b - .36, .2, w + .1, .24, .26, 'wood', o['box'], 'k'); greens(x, b - .13, .2, w, .2, o.get('bloom', 0xe03a6a))


def facade(x0, x1, y0, y1, items, kind, col, tint=0, margin=.3, **k):
    """A wall facing +z with everything in it. col: hex colour."""
    holes = [(o['x'] - o['w'] / 2, o.get('y', 0), o['x'] + o['w'] / 2, o.get('y', 0) + o['h']) for o in items]
    if lv() == 0: items = [o for o in items if o['w'] * o['h'] > 1.5 or o.get('keep')]; holes = [(o['x'] - o['w'] / 2, o.get('y', 0), o['x'] + o['w'] / 2, o.get('y', 0) + o['h']) for o in items]
    grid_wall(x0, x1, y0, y1, holes, kind, col, margin, tint=tint, **k)
    for o in items: opening(o, (kind, col, tint))


def row(n, x0, x1, **o): return [dict(o, x=x0 + (x1 - x0) * (i + .5) / n, seed=hashy(i, o.get('y', 0), 3)) for i in range(n)]


@contextmanager
def side(which, w, d):
    """Stand in front of a side of a w wide, d deep block whose front is at z = 0: l, r or k(back). Inside, x runs along it from -len/2."""
    with at(*{'l': (-w / 2, 0, -d / 2, -PI / 2), 'r': (w / 2, 0, -d / 2, PI / 2), 'k': (0, 0, -d, PI), 'f': (0, 0, 0, 0)}[which]): yield


def arches(x0, x1, n, spring, rise, top, t, pier, kind, col, z=0, y0=0, tint=0, trim=None, tt=0, cap=None, ends=None, seg=None):
    """A row of n arches from x0 to x1 standing on piers, front face at z, t thick, wall above up to top."""
    W = (x1 - x0) / n; seg = seg or {2: 12, 1: 6, 0: 2}[lv()]; e = pier / 2 if ends is None else ends
    for i in range(n):
        a, b = x0 + W * i, x0 + W * (i + 1); l, r = a + (pier / 2 if i else e), b - (pier / 2 if i < n - 1 else e); c, R = (l + r) / 2, (r - l) / 2
        A = [(c - math.cos(q) * R, spring + math.sin(q) * rise) for q in np.linspace(0, PI, seg + 1)]
        for zz, s in ((z, 1), (z - t, -1)):
            if s < 0 and lv() == 0: continue
            V, F = [], []; quad = lambda *P: (F.append(tuple(range(len(V), len(V) + 4))), V.extend([(p, q, zz) for p, q in (P if s > 0 else P[::-1])]))
            for (p, q), (u, v) in zip(A, A[1:]): quad((p, q), (u, v), (u, top), (p, top))
            quad((a, y0), (l, y0), (l, spring), (a, spring)); quad((a, spring), (l, spring), (l, top), (a, top)); quad((r, y0), (b, y0), (b, spring), (r, spring)); quad((r, spring), (b, spring), (b, top), (r, top)); face(kind, col, V, F, tint=tint)
        I = [(l, y0)] + A + [(r, y0)]; V = [(p, q, w) for w in (z, z - t) for p, q in I]; m = len(I); face(kind, shade(col, .97), V, [(j + 1, j, m + j, m + j + 1) for j in range(m - 1)], tint=tint, smooth=40)
        if trim is not None and lv() == 2:
            B = [(c - math.cos(q) * (R + .16), spring + math.sin(q) * (rise + .16)) for q in np.linspace(0, PI, seg + 1)]; V = [(p, q, z + .04) for p, q in A] + [(p, q, z + .04) for p, q in B] + [(p, q, z) for p, q in B] + [(p, q, z) for p, q in A]; k = seg + 1
            face('concrete', trim, V, [(j, j + 1, k + j + 1, k + j) for j in range(seg)] + [(k + j, k + j + 1, 2 * k + j + 1, 2 * k + j) for j in range(seg)] + [(3 * k + j, 3 * k + j + 1, j + 1, j) for j in range(seg)], tint=tt, smooth=30)
        if cap is not None and lv():
            for p, q in ((a, l), (r, b)): slab(p - .04, q + .04, spring - .14, spring, z - t - .04, z + .05, 'concrete', cap, .015); slab(p - .05, q + .05, y0, y0 + .32, z - t - .05, z + .06, 'concrete', cap, .02)


def plan(pts, y0, y1, kind, col, cap='tb', smooth=40, **k):
    """A shape drawn on the ground, [(x, z)] clockwise seen from above starting anywhere, raised from y0 to y1."""
    a = sum((p[0] * q[1] - q[0] * p[1]) for p, q in zip(pts, pts[1:] + pts[:1])); pts = pts if a < 0 else pts[::-1]; n = len(pts); V = [(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts]
    face(kind, col, V, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], smooth=smooth, **k)
    if 't' in cap: face(kind, col, V[n:], [tuple(range(n))], **k)
    if 'b' in cap: face(kind, col, V[:n], [tuple(range(n))[::-1]], **k)


def curved(x0, x1, z, r, back=0, n=6):
    """Outline of a slab whose two front corners are round: for eyebrows and canopies."""
    n = n if lv() == 2 else 3; return [(x0, back)] + [(x0 + r - math.cos(a) * r, z - r + math.sin(a) * r) for a in np.linspace(0, PI / 2, n + 1)] + [(x1 - r + math.sin(a) * r, z - r + math.cos(a) * r) for a in np.linspace(0, PI / 2, n + 1)] + [(x1, back)]


# ---------------------------------------------------------------- roofs

def parapet(x0, x1, z0, z1, y, h, t, kind, col, cope=WHITE, roof=0xa7a49c, tint=0, over=.05, ct=0, front=True):
    """The inside of a flat roof: deck, inner faces of the parapet and its coping. The outer faces belong to the walls (up to y + h)."""
    qd((x0 + t, y, z1 - t), (x1 - t, y, z1 - t), (x1 - t, y, z0 + t), (x0 + t, y, z0 + t), 'concrete', roof)
    if lv() < 1: qd((x0, y + h, z1), (x1, y + h, z1), (x1, y + h, z0), (x0, y + h, z0), 'concrete', roof); return
    a, b, c, d = x0 + t, x1 - t, z0 + t, z1 - t
    for P in ([(b, d), (a, d)], [(a, c), (b, c)], [(a, d), (a, c)], [(b, c), (b, d)]): (p, q), (r, s) = P; qd((p, y, q), (r, y, s), (r, y + h, s), (p, y + h, q), kind, col, tint=tint)
    o, e = over, .07 if lv() == 2 else .05
    for q in ((x0 - o, x1 + o, z1 - t - o, z1 + o), (x0 - o, x1 + o, z0 - o, z0 + t + o), (x0 - o, x0 + t + o, z0 + t + o, z1 - t - o), (x1 - t - o, x1 + o, z0 + t + o, z1 - t - o)): bx(q[0], q[1], y + h, y + h + e, q[2], q[3], 'concrete', cope, '', tint=ct)


def tiles(a, b, c, d, col=0xb8593a, lip=True, tint=0, eave=True):
    """A slope of clay barrel tiles: a, b along the eave (left to right seen from outside), c, d along the ridge above b and a."""
    a, b, c, d = (np.asarray(v, float) for v in (a, b, c, d)); w = np.linalg.norm(b - a); u = (b - a) / max(w, 1e-6); up = d - a; up = up - u * (up @ u); s = np.linalg.norm(up); up /= s; n = np.cross(u, up)
    uv = lambda p: ((p - a) @ u, (p - a) @ up)
    if np.linalg.norm(c - d) < .02: face('tiles', col, [a, b, c], [(0, 1, 2)], [uv(a), uv(b), uv(c)], tint=tint)
    else: face('tiles', col, [a, b, c, d], [(0, 1, 2, 3)], [uv(a), uv(b), uv(c), uv(d)], tint=tint)
    if lv() == 2 and eave:
        k = max(1, round(w / .3125)); p = w / k; V, F, C = [], [], []; R = p * .36
        for i in range(k):  # the round ends you see along the edge
            o = a + u * p * (i + .31); q = lin(shade(col, .8 + .35 * hashy(i, w))); m = len(V)
            for z in (-.05, .34): V += [o + up * z + u * math.cos(t) * -R + n * (math.sin(t) * R * .8 + .012) for t in np.linspace(0, PI, 5)]; C += [q] * 5
            F += [(m + j, m + j + 1, m + j + 6, m + j + 5) for j in range(4)]; F.append(tuple(m + 4 - j for j in range(5)))
        face('tiles', np.array(C), V, F, tint=tint, smooth=50)


def ridge(p, q, col=0xb8593a, r=.12, tint=0):
    """Round caps along a ridge or a hip."""
    p, q = np.asarray(p, float), np.asarray(q, float)
    if lv() == 0: return
    if lv() == 1: return rod(p, q, r, 'tiles', shade(col, .9), 4, tint=tint)
    L = np.linalg.norm(q - p); n = max(1, round(L / .42)); d, u, v = basis(q - p); v = v if v[1] > 0 else -v; V, F, C = [], [], []
    for i in range(n):
        m = len(V); c = lin(shade(col, .82 + .3 * hashy(i, L)))
        for t, s in ((i / n, 1.0), ((i + 1.12) / n, .8)): V += [p + d * L * min(t, 1.02) + (u * math.cos(a) + v * math.sin(a)) * r * s for a in np.linspace(-.25, PI + .25, 6)]; C += [c] * 6
        F += [(m + j, m + j + 1, m + j + 7, m + j + 6) for j in range(5)] + [tuple(m + j for j in range(6))[::-1]]
    flip = np.dot(np.cross(u, v), d) > 0; face('tiles', np.array(C), V, F if flip else [f[::-1] for f in F], tint=tint, smooth=50)


def eave(x0, x1, z0, z1, y, over, col=WHITE, soffit=0xd9d2c4, h=.2, kind='wood'):
    """Boards round the edge of a roof and the underside between them and the walls."""
    a, b, c, d = x0 - over, x1 + over, z0 - over, z1 + over
    if lv() == 0: return
    for P in ([(a, d), (b, d)], [(b, d), (b, c)], [(b, c), (a, c)], [(a, c), (a, d)]): (p, q), (r, s) = P; qd((p, y - h, q), (r, y - h, s), (r, y, s), (p, y, q), kind, col)
    qd((a, y - h, c), (b, y - h, c), (b, y - h, d), (a, y - h, d), 'wood', soffit)


def hip(x0, x1, z0, z1, y, rise, over=.6, col=0xb8593a, tint=0, fascia=WHITE, kind='tiles', edge=True):
    """A hipped tile roof over a rectangle; eaves at y."""
    a, b, c, d = x0 - over, x1 + over, z0 - over, z1 + over; W, D = b - a, d - c; m = min(W, D) / 2; e = (0.0 if W >= D else D / 2 - m)
    if W >= D: p, q = (a + m, y + rise, (c + d) / 2), (b - m, y + rise, (c + d) / 2); S = [((a, y, d), (b, y, d), q, p), ((b, y, c), (a, y, c), p, q), ((b, y, d), (b, y, c), q, q), ((a, y, c), (a, y, d), p, p)]; H = [((a, y, d), p), ((a, y, c), p), ((b, y, d), q), ((b, y, c), q), (p, q)]
    else: p, q = ((a + b) / 2, y + rise, d - m), ((a + b) / 2, y + rise, c + m); S = [((a, y, d), (b, y, d), p, p), ((b, y, c), (a, y, c), q, q), ((b, y, d), (b, y, c), q, p), ((a, y, c), (a, y, d), p, q)]; H = [((a, y, d), p), ((b, y, d), p), ((a, y, c), q), ((b, y, c), q), (p, q)]
    for s in S: (tiles(*s, col, tint=tint) if kind == 'tiles' else qd(*s, kind, col, uv='m', tint=tint))
    if kind == 'tiles': [ridge(u, v, col, tint=tint) for u, v in H]
    if edge: eave(x0, x1, z0, z1, y, over, fascia)


def gable(x0, x1, z0, z1, y, rise, over=.5, col=0xb8593a, tint=0, fascia=WHITE, kind='tiles', wall=None, along='x', wt=0):
    """A gable roof, ridge along x (or z), eaves at y. wall: (kind, colour) of the end triangles."""
    if along == 'z':
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        with at(cx, 0, cz, PI / 2): gable(-(z1 - z0) / 2, (z1 - z0) / 2, -(x1 - x0) / 2, (x1 - x0) / 2, y, rise, over, col, tint, fascia, kind, wall, 'x', wt)
        return
    zc, hz = (z0 + z1) / 2, (z1 - z0) / 2; k = rise / hz; a, b, y0 = x0 - over * .7, x1 + over * .7, y - over * k; f, g = z1 + over, z0 - over; T = y + rise; t = .07
    for s in (((a, y0, f), (b, y0, f), (b, T, zc), (a, T, zc)), ((b, y0, g), (a, y0, g), (a, T, zc), (b, T, zc))): (tiles(*s, col, tint=tint) if kind == 'tiles' else qd(*s, kind, col, uv='m', tint=tint))
    if kind == 'tiles': ridge((a, T, zc), (b, T, zc), col, tint=tint)
    if wall:
        for s, x in ((1, x1), (-1, x0)): P = [(x, y, z1), (x, y, z0), (x, T, zc)]; face(wall[0], wall[1], P if s > 0 else [P[1], P[0], P[2]], [(0, 1, 2)], tint=wt)
    if lv():
        for x, s in ((b, 1), (a, -1)):  # barge boards
            for zf in (f, g):
                P = [(x, y0 - .16, zf), (x, y0, zf), (x, T, zc), (x, T - .18, zc)]; w = [P, P[::-1]]; qd(*w[(s > 0) == (zf > zc)], 'wood', fascia, both=True)
        qd((a, y0 - .16, f), (b, y0 - .16, f), (b, y0, f), (a, y0, f), 'wood', fascia); qd((b, y0 - .16, g), (a, y0 - .16, g), (a, y0, g), (b, y0, g), 'wood', fascia)
        qd((a, y0 - .1, z1), (b, y0 - .1, z1), (b, y0 - .1, f), (a, y0 - .1, f), 'wood', 0xd9d2c4); qd((a, y0 - .1, g), (b, y0 - .1, g), (b, y0 - .1, z0), (a, y0 - .1, z0), 'wood', 0xd9d2c4)


# ---------------------------------------------------------------- iron, cloth, goods

def railing(p, q, h=1.05, col=IRON, step=.12, kind='metal', scroll=False, thin=.009, foot=.08):
    """Balusters between two points on the floor, with a top and a bottom rail."""
    p, q = np.asarray(p, float), np.asarray(q, float); L = np.linalg.norm(q - p); u = (q - p) / L; ry = math.atan2(-u[2], u[0])
    with at(*p, ry=ry):
        L2 = lv() == 2
        bx(0, L, h - .035, h, -.025, .025, kind, col); bx(0, L, foot - .012, foot + .012, -.012, .012, kind, col, 'b')
        if lv() == 0: return
        n = max(1, round(L / (step if L2 else step * 3))); t = thin if L2 else thin * 1.8
        V, F = [], []
        for i in range(n + 1):
            x = L * i / n; b = t * (2 if i % 8 == 0 else 1); m = len(V)
            for y in (0 if i % 8 == 0 else foot, h - .03): V += [(x - b, y, b), (x + b, y, b), (x + b, y, -b), (x - b, y, -b)]
            F += [(m + j, m + (j + 1) % 4, m + 4 + (j + 1) % 4, m + 4 + j) for j in range(4)]
        face(kind, col, V, F)
        if scroll and L2:
            for i in range(n): x = L * (i + .5) / n; r = L / n * .4; pipe([(x + math.cos(a) * r, h - .16 + math.sin(a) * r * 1.2, 0) for a in np.linspace(0, TAU, 7)[:-1]], .007, kind, col, n=3, closed=True)
            bx(0, L, h - .28, h - .262, -.01, .01, kind, col, 'k')


def balcony(x0, x1, y, d, col=WHITE, iron=IRON, corbels=0, h=1.0, scroll=True, tint=0, sides=True, slab_t=.16):
    """A slab standing out from the wall at z = 0 with an iron railing round it."""
    slab(x0, x1, y - slab_t, y, 0, d, 'concrete', col, .025, tint=tint)
    if lv() == 2:
        bx(x0 - .04, x1 + .04, y - .05, y + .02, 0, d + .05, 'concrete', shade(col, 1.03), 'k', tint=tint)
        for i in range(corbels): x = x0 + .25 + (x1 - x0 - .5) * i / max(1, corbels - 1); _corbel(x, y - slab_t, d, col)
    e = .06; railing((x0 + e, y, d - e), (x1 - e, y, d - e), h, iron, scroll=scroll)
    if sides: railing((x0 + e, y, 0), (x0 + e, y, d - e), h, iron); railing((x1 - e, y, d - e), (x1 - e, y, 0), h, iron)


def _corbel(x, y, d, col):
    P = [(0, 0), (d * .8, 0), (d * .74, -.1), (d * .4, -.2), (.16, -.4), (0, -.5)]; w = .08
    V = [(x + s * w, y + b, a) for s in (1, -1) for a, b in P]; n = len(P); face('concrete', col, V, [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(1, n)], smooth=40)


def awning(x0, x1, y, out, drop, col=0xffffff, col2=0xd8503a, stripe=.3, t1=0, t2=1, val=.24, frame=True, ends=True, scallop=True):
    """Striped cloth on a frame, fixed at height y; the lower edge hangs `drop` down and `out` forward. col2 usually takes the tint."""
    n = max(1, round((x1 - x0) / stripe)); n = n if lv() == 2 else min(n, 9) if lv() == 1 else 1; w = (x1 - x0) / n; low = y - drop
    for i in range(n):
        a, b = x0 + w * i, x0 + w * (i + 1); c, t = (col2, t2) if i % 2 or n == 1 else (col, t1); q = [(a, low, out), (b, low, out), (b, y, .02), (a, y, .02)]
        qd(*q, 'fabric', c, tint=t); lv() and qd(*[(p[0], p[1] - .012, p[2]) for p in q[::-1]], 'fabric', c, tint=t)
        if val:
            m = (a + b) / 2; P = [(a, low - val * .72), (a + w * .2, low - val * .93), (m, low - val), (b - w * .2, low - val * .93), (b, low - val * .72), (b, low), (a, low)] if scallop and lv() == 2 else [(a, low - val), (b, low - val), (b, low), (a, low)]
            V = [(p, q_, out) for p, q_ in P]; r = tuple(range(len(P))); face('fabric', c, V, [r], tint=t); lv() and face('fabric', c, [(p, q_, out - .008) for p, q_ in P], [r[::-1]], tint=t)
    if ends and lv():
        for x, s in ((x0, -1), (x1, 1)): P = [(x, low, out), (x, low, .02), (x, y, .02)]; face('fabric', col, P if s > 0 else P[::-1], [(0, 1, 2)], tint=t1); face('fabric', col, P[::-1] if s > 0 else P, [(0, 1, 2)], tint=t1)
    if frame and lv() == 2:
        for x in np.linspace(x0 + .04, x1 - .04, max(2, round((x1 - x0) / 2.6) + 1)): rod((x, y - .04, .03), (x, low - .03, out - .03), .014, 'metal', STEEL, 5); rod((x, low - .04, .03), (x, low - .04, out - .03), .012, 'metal', STEEL, 5)
        rod((x0, low - .03, out - .03), (x1, low - .03, out - .03), .014, 'metal', STEEL, 5)


def greens(x, y, z, w, h=.2, bloom=None, n=None):
    """A strip of small leaves and flowers, for window boxes and pots."""
    if lv() < 2: return ball(x, y + h * .3, z, h * .8, 'leaf', 0x4a7a30, 6, 3, (w / h * .6, .8, .9)) if lv() == 1 else None
    n = n or int(w * 26); V, F, C = [], [], []
    for i in range(n):
        a, b, c = hashy(i, x), hashy(i, x, 1), hashy(i, x, 2); p = np.array([x + (a - .5) * w, y + b * h, z + (c - .5) * h * 1.3]); r = .05 + .05 * hashy(i, 4); t = hashy(i, 5) * TAU; e = hashy(i, 6) * 1.2; d = np.array([math.cos(t) * math.cos(e), math.sin(e) * .9, math.sin(t) * math.cos(e)]); s = np.cross(d, (0, 1, .2)); s /= np.linalg.norm(s)
        flower = bloom and i % 3 == 0; m = len(V); V += [p, p + d * r + s * r * .5, p + d * r * 2, p + d * r - s * r * .5]; F += [(m, m + 1, m + 2, m + 3), (m, m + 3, m + 2, m + 1)]; C += [lin(shade(bloom if flower else 0x4f8230, .8 + .4 * a))] * 4
    face('leaf', np.array(C), V, F, smooth=80, sway=.15)


def crate(x, y, z, w, d, h, what=None, tilt=0, ry=0, col=0xb98a56, seed=0):
    """A wooden crate of slats, heaped with `what`: (colour, radius, squash) or a list of them."""
    with at(x, y, z, ry, rx=tilt):
        if lv() < 2: bx(-w / 2, w / 2, 0, h, -d / 2, d / 2, 'wood', col, 'b'); what and bx(-w / 2 + .03, w / 2 - .03, h, h + .06, -d / 2 + .03, d / 2 - .03, 'leaf', what[0][0], 'b'); return
        for j in range(3): a, b = h * j / 3 + .008, h * (j + 1) / 3 - .012; bx(-w / 2, w / 2, a, b, d / 2 - .015, d / 2, 'wood', shade(col, .9 + .2 * hashy(j, seed)), ''); bx(-w / 2, -w / 2 + .015, a, b, -d / 2, d / 2, 'wood', col, 'k'); bx(w / 2 - .015, w / 2, a, b, -d / 2, d / 2, 'wood', col, 'k')
        for s in (-1, 1): bx(s * (w / 2 - .02) - .02, s * (w / 2 - .02) + .02, 0, h + .01, d / 2 - .02, d / 2 + .012, 'wood', shade(col, .85), 'b')
        qd((-w / 2, h * .55, d / 2), (w / 2, h * .55, d / 2), (w / 2, h * .55, -d / 2), (-w / 2, h * .55, -d / 2), 'wood', shade(col, .5))
        if what: heap(0, h * .62, 0, w - .06, d - .06, what, seed)


def heap(x, y, z, w, d, what, seed=0, rows=2):
    """Fruit piled in a tray. Small fruit are drawn a little large: nobody counts limes."""
    what = [(c, max(r, .062), q) for c, r, q in what]
    c, r, sq = what[0]; nx, nz = max(1, int(w / (r * 2.02))), max(1, int(d / (r * 2.02 * (sq[2] if len(sq) > 2 else 1))))
    for k in range(rows):
        for i in range(nx - k):
            for j in range(nz - k):
                if k and hashy(i, j, seed) < .25: continue
                q = what[int(hashy(i, j, k, seed) * len(what)) % len(what)]; j1, j2 = hashy(i, j, k + 1, seed) - .5, hashy(j, i, k + 2, seed) - .5
                ball(x + ((i + .5) / (nx - k) - .5) * w * (1 - k * .25) + j1 * r * .3, y + r * (.7 + 1.25 * k), z + ((j + .5) / (nz - k) - .5) * d * (1 - k * .25) + j2 * r * .3, r * (1.02 + .16 * hashy(i, j, 9)), 'paint', shade(q[0], .86 + .28 * hashy(i, j, k)), 5, 3, q[2] if len(q) > 2 else (1, 1, 1), ao=.8)


FRUIT = dict(orange=[(0xf08a1c, .048, (1, 1, 1))], mango=[(0xe8a02c, .06, (.8, .8, 1.25)), (0xd8562c, .06, (.8, .8, 1.25)), (0x9aa83a, .06, (.8, .8, 1.2))], lime=[(0x6fa52e, .035, (1, 1, 1))], tomato=[(0xc92a1c, .048, (1, .85, 1))], apple=[(0xb8242a, .045, (1, .95, 1)), (0xc83a2e, .045, (1, .95, 1))], avocado=[(0x3f5a26, .055, (.85, .85, 1.25)), (0x334a20, .055, (.85, .85, 1.25))], papaya=[(0xd8a83a, .09, (.8, .8, 1.5)), (0x8fa23c, .09, (.8, .8, 1.5))],
             pineapple=[(0xc08a34, .085, (.85, 1, .85))], melon=[(0x3f7a34, .14, (1, 1, 1.15)), (0x5a8f42, .14, (1, 1, 1.15))], coconut=[(0x6a4526, .075, (1, 1, 1)), (0x7a9a3a, .09, (1, 1, 1.1))], plantain=[(0x7f9a34, .05, (.6, .6, 2.2)), (0xd8b83a, .05, (.6, .6, 2.2))], onion=[(0xc89a5a, .045, (1, .9, 1)), (0x9a3a52, .045, (1, .9, 1))])


def ac(x, y, z, w=1.1, h=.95, d=1.1, ry=0):
    """An air conditioner on the roof."""
    with at(x, y, z, ry):
        if lv() == 0: return bx(-w / 2, w / 2, 0, h, -d / 2, d / 2, 'metal', 0xb9bcba, 'b')
        for s in (-1, 1): bx(s * w * .4 - .05, s * w * .4 + .05, 0, .1, -d / 2, d / 2, 'wood', 0x5a4a3a, 'b')
        bx(-w / 2, w / 2, .1, h, -d / 2, d / 2, 'metal', 0xc3c5c0, 'b')
        if lv() == 2:
            for k in 'flr':
                with at(0, 0, 0, {'f': 0, 'l': -PI / 2, 'r': PI / 2}[k]): louvres(-w / 2 + .08, w / 2 - .08, .2, h - .14, (d if k == 'f' else w) / 2 + .002, 'metal', 0x9b9e9b, .09, .02)
            cyl(0, 0, h, h + .07, min(w, d) * .4, 14, 'metal', 0x8a8d8c, cap=''); cyl(0, 0, h - .02, h + .015, min(w, d) * .39, 14, 'metal', 0x2a2c2e)
            for i in range(4): a = i * PI / 4; bx(-min(w, d) * .4, min(w, d) * .4, h + .06, h + .072, -.008, .008, 'metal', 0x9a9d9c, 'b') if i == 0 else rod((-math.cos(a) * min(w, d) * .4, h + .066, -math.sin(a) * min(w, d) * .4), (math.cos(a) * min(w, d) * .4, h + .066, math.sin(a) * min(w, d) * .4), .008, 'metal', 0x9a9d9c, 3)


def vent(x, y, z, h=.7, r=.12):
    if lv() == 0: return
    n = 10 if lv() == 2 else 5; cyl(x, z, y, y + h, r, n, 'metal', 0xb0b2ae, cap=''); turn([(r * 1.9, y + h), (r * 1.7, y + h + .1), (.001, y + h + .24)], n, 'metal', 0xb8bab6, x, z, cap='b')


def downpipe(x, z, y0, y1, col=0xd8d2c6, r=.045):
    if lv() < 2: return
    cyl(x, z, y0 + .1, y1, r, 6, 'metal', col, cap=''); bx(x - .12, x + .12, y1 - .05, y1 + .2, z - .09, z + .09, 'metal', col, '')
    for y in np.arange(y0 + .6, y1, 1.6): bx(x - r - .02, x + r + .02, y, y + .04, z - .07, z + r + .01, 'metal', shade(col, .85), '')


def lantern(x, y, z, col=0xffd9a0, iron=IRON, out=.3, s=1):
    """A wall lamp on a bracket (wall behind it at z)."""
    if lv() == 0: return
    if lv() == 1: return cb(x, y - .15 * s, z + out, .16 * s, .28 * s, .16 * s, 'lamp', col, 'k')
    rod((x, y + .22 * s, z), (x, y + .22 * s, z + out), .012, 'metal', iron, 5); bx(x - .05, x + .05, y + .08 * s, y + .32 * s, z, z + .02, 'metal', iron, 'k')
    turn([(.045 * s, y - .16 * s), (.085 * s, y + .10 * s)], 6, 'lamp', col, x, z + out, cap=''); turn([(.10 * s, y + .10 * s), (.03 * s, y + .2 * s)], 6, 'metal', iron, x, z + out, cap='tb'); turn([(.02 * s, y - .2 * s), (.055 * s, y - .16 * s)], 6, 'metal', iron, x, z + out, cap='tb')


def pot(x, z, y=0, r=.24, h=.42, col=0xb0603c, plant=0x4a7a30, tall=.6, bloom=None):
    """A clay pot with something growing in it."""
    n = 10 if lv() == 2 else 6
    if lv() == 0: return
    turn([(r * .68, y), (r * .95, y + h * .82), (r * 1.08, y + h * .84), (r * 1.08, y + h)], n, 'plaster', col, x, z); 
    if lv() == 2: greens(x, y + h, z, r * 2.6, tall * .55, bloom, 34)
    else: ball(x, y + h + tall * .3, z, r * 1.3, 'leaf', plant, 6, 3)


def signbox(x0, x1, y0, y1, z, t=.18, kind='metal', col=0x2a2c32, edge=None):
    """The case of a sign whose picture is hung on its front in the game."""
    slab(x0 - .06, x1 + .06, y0 - .06, y1 + .06, z, z + t, kind, col, .015)


def step(x0, x1, z0, z1, y, col=0xbdb6a8): slab(x0, x1, y - .16, y, z0, z1, 'concrete', col, .02, 'b')
