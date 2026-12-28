"""Building blocks for the models of the Florida Keys (city_keys*.py): clapboard walls, verandas with turned posts and brackets,
louvred shutters, standing-seam roofs, thatch, boat hulls, neon letters, small figures. See mapkit.py for what a model is.

A material is (kind, colour) or (kind, colour, tint). Everything is drawn where at(...) says, front along +z.
LV.now is the level being built (2 close up, 1 across the street, 0 far away); the helpers leave out what does not show.
The light that a model's own lamps and tubes throw on its walls after dark goes into p.seed, see wash() and js/kits/keys-build.js."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mapkit import *
import mapkit


class LV: now = 2
BAG, TT, MODELS, LEAVES, REACH = {}, [np.eye(4)], {}, set(), {}
_lin = {}


def lc(c):
    if not isinstance(c, (int, np.integer)): return tuple(c)
    if c not in _lin: _lin[c] = tuple(lin(int(c)))
    return _lin[c]


def shade(c, k):
    return sum(min(255, max(0, int(((c >> s) & 255) * k))) << s for s in (16, 8, 0))


def blend(a, b, t): return sum(int(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s for s in (16, 8, 0))


class at:
    """with at(x, y, z, ry): what is made inside is moved there."""
    def __init__(s, x=0, y=0, z=0, ry=0, k=1, rx=0, rz=0, flip=False): s.M = np.array(place((x, y, z), rx, ry, rz, k)) @ np.diag([-1.0 if flip else 1.0, 1, 1, 1])
    def __enter__(s): TT.append(TT[-1] @ s.M)
    def __exit__(s, *a): TT.pop()


COUNT = {}


def face(P, m, uv=None, seed=0.0, N=None, sway=0.0, both=False):
    """3 or 4 corners, anticlockwise from the front. N: one normal each (left out: the flat one)."""
    if os.environ.get('KEYS_COUNT') and LV.now == 2:
        f = sys._getframe(1)
        while f.f_code.co_name in ('q', 'bx', 'cb', 'bar', 'rod', 'pipe', 'ring_sheet', 'turn', 'cyl', 'strip', '<listcomp>', '<lambda>', 'limb'): f = f.f_back
        COUNT[f.f_code.co_name] = COUNT.get(f.f_code.co_name, 0) + (len(P) - 2) * (2 if both else 1)
    M = TT[-1]; P = np.asarray(P, float) @ M[:3, :3].T + M[:3, 3]; n = len(P); flip = np.linalg.det(M[:3, :3]) < 0
    if N is not None:
        N = np.asarray(N, float) @ np.linalg.inv(M[:3, :3]); N /= np.maximum(1e-9, np.linalg.norm(N, axis=1))[:, None]
    if flip: P = P[::-1]; N = N[::-1] if N is not None else None; uv = list(uv)[::-1] if uv is not None else None
    if N is None:
        q = np.cross(P[1] - P[0], P[2] - P[0]); l = np.linalg.norm(q)
        if l < 1e-9 and n == 4: q = np.cross(P[2] - P[0], P[3] - P[0]); l = np.linalg.norm(q)
        if l < 1e-9: return
        N = np.tile(q / l, (n, 1))
    b = BAG.setdefault(m[0], dict(V=[], N=[], C=[], UV=[], T=[], S=[], W=[], F=[])); k = len(b['V']); col = lc(m[1])
    b['V'] += [tuple(p) for p in P]; b['N'] += [tuple(p) for p in N]; b['C'] += [col] * n; b['UV'] += list(uv) if uv is not None else [(0.0, 0.0)] * n
    b['T'] += [m[2] if len(m) > 2 else 0.0] * n; b['S'] += [seed] * n; b['W'] += list(sway) if hasattr(sway, '__len__') else [sway] * n; b['F'].append(tuple(range(k, k + n)))
    if both: b['V'] += [tuple(p) for p in P]; b['N'] += [tuple(-p) for p in N]; b['C'] += [col] * n; b['UV'] += list(uv) if uv is not None else [(0.0, 0.0)] * n; b['T'] += [m[2] if len(m) > 2 else 0.0] * n; b['S'] += [seed] * n; b['W'] += [0.0] * n; b['F'].append(tuple(range(k + n, k + 2 * n))[::-1])


def q(a, b, c, d, m, uv=None, **k): face((a, b, c, d), m, uv, **k)


def bx(x0, x1, y0, y1, z0, z1, m, skip=''):
    """A box; skip: sides to leave out, of l r d u b f."""
    if 'f' not in skip: q((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), m)
    if 'b' not in skip: q((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), m)
    if 'r' not in skip: q((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), m)
    if 'l' not in skip: q((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), m)
    if 'u' not in skip: q((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), m)
    if 'd' not in skip: q((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), m)


def cb(x, y, z, w, h, d, m, skip=''): bx(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, m, skip)


def basis(d):
    d = np.asarray(d, float); d = d / max(1e-9, np.linalg.norm(d)); a = np.array([0, 1.0, 0]) if abs(d[1]) < .92 else np.array([0, 0, 1.0])
    x = np.cross(a, d); x /= np.linalg.norm(x); return x, np.cross(d, x), d


def bar(a, b, w, h, m, caps=True, up=None):
    """A square beam from a to b, w wide and h high."""
    a, b = np.asarray(a, float), np.asarray(b, float); X, Y, D = basis(b - a)
    if up is not None: Y = np.asarray(up, float); Y = Y - D * Y.dot(D); Y /= np.linalg.norm(Y); X = np.cross(Y, D)
    c = [X * (w / 2 * i) + Y * (h / 2 * j) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i in range(4): j = (i + 1) % 4; q(a + c[i], a + c[j], b + c[j], b + c[i], m) if np.dot(np.cross(c[j] - c[i], D), c[i] + c[j]) > 0 else q(b + c[i], b + c[j], a + c[j], a + c[i], m)
    if caps:
        q(b + c[0], b + c[1], b + c[2], b + c[3], m) if np.dot(np.cross(c[1] - c[0], c[2] - c[0]), D) > 0 else q(b + c[3], b + c[2], b + c[1], b + c[0], m)
        q(a + c[3], a + c[2], a + c[1], a + c[0], m) if np.dot(np.cross(c[1] - c[0], c[2] - c[0]), D) > 0 else q(a + c[0], a + c[1], a + c[2], a + c[3], m)


def ring_sheet(R, m, closed=True, N=None, uv=False, flip=False, sway=None):
    """A smooth skin over rows of points (each row the same length). closed: rows go all the way round."""
    R = np.asarray(R, float); a, b = R.shape[:2]
    if N is None:
        du = (np.roll(R, -1, 1) - np.roll(R, 1, 1)) if closed else np.gradient(R, axis=1); dv = np.gradient(R, axis=0) if a > 1 else np.zeros_like(R); N = np.cross(du, dv); l = np.linalg.norm(N, axis=2)
        for i in (0, a - 1):  # a row that is one point takes its neighbours' direction
            if l[i].max() < 1e-7 and a > 2: e = R[1 if i == 0 else a - 2].mean(0) - R[2 if i == 0 else a - 3].mean(0); N[i] = e
        l = np.linalg.norm(N, axis=2); N = N / np.maximum(1e-9, l)[:, :, None]
        c = R.reshape(-1, 3).mean(0); s = ((R - R.mean(1, keepdims=True)) * N).sum() if closed else 1
        if (s < 0): N = -N
        if flip: N = -N
    U = np.concatenate([np.zeros((a, 1)), np.cumsum(np.linalg.norm(np.diff(np.concatenate([R, R[:, :1]], 1), axis=1), axis=2), 1)], 1); W = np.concatenate([np.zeros((1, b)), np.cumsum(np.linalg.norm(np.diff(R, axis=0), axis=2), 0)], 0)
    for i in range(a - 1):
        for j in range(b if closed else b - 1):
            k = (j + 1) % b; P = [R[i, j], R[i, k], R[i + 1, k], R[i + 1, j]]; n = [N[i, j], N[i, k], N[i + 1, k], N[i + 1, j]]; t = [(U[i, j], W[i, j]), (U[i, j + 1], W[i, j]), (U[i, j + 1], W[i + 1, j]), (U[i, j], W[i + 1, j])] if uv else None; s = [sway[i], sway[i], sway[i + 1], sway[i + 1]] if sway is not None else 0.0
            f = np.cross(P[1] - P[0], P[2] - P[0]); f = f if np.linalg.norm(f) > 1e-10 else np.cross(P[2] - P[0], P[3] - P[0])
            if f.dot(n[0] + n[1] + n[2] + n[3]) < 0: P, n, t, s = P[::-1], n[::-1], t[::-1] if t else None, s[::-1] if sway is not None else s
            pts, nn, tt, ss = [], [], [], []
            for z in range(4):
                if z and np.linalg.norm(P[z] - pts[-1]) < 1e-6: continue
                if z == 3 and np.linalg.norm(P[z] - pts[0]) < 1e-6: continue
                pts.append(P[z]); nn.append(n[z]); tt.append(t[z] if t else 0); ss.append(s[z] if sway is not None else 0)
            if len(pts) > 2: face(pts, m, tt if t else None, N=nn, sway=ss if sway is not None else 0.0)


def rod(a, b, r, m, n=6, r1=None, cap=False):
    if LV.now < 2: n = max(3, n // 2 if LV.now else 3)
    a, b = np.asarray(a, float), np.asarray(b, float); X, Y, D = basis(b - a); r1 = r if r1 is None else r1; o = [X * math.cos(i / n * TAU) + Y * math.sin(i / n * TAU) for i in range(n)]
    for i in range(n):
        j = (i + 1) % n; q(a + o[i] * r, a + o[j] * r, b + o[j] * r1, b + o[i] * r1, m, N=[o[i], o[j], o[j], o[i]])
    if cap: face([b + v * r1 for v in o], m)


def pipe(pts, r, m, n=6, closed=False):
    """A round tube through points."""
    P = np.asarray(pts, float); n = max(3, n if LV.now == 2 else n // 2); k = len(P); D = (np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed else np.gradient(P, axis=0); X, _, _ = basis(D[0]); R = []
    for i in range(k):
        d = D[i] / max(1e-9, np.linalg.norm(D[i])); X = X - d * X.dot(d); X /= np.linalg.norm(X); Y = np.cross(d, X); rr = r(i / (k - 1)) if callable(r) else r; R.append([P[i] + (X * math.cos(a) + Y * math.sin(a)) * rr for a in np.arange(n) / n * TAU])
    if closed: R.append(R[0])
    ring_sheet(R, m)


def turn(prof, m, n=12, x=0, z=0, top=True, crease=.6, a0=0.0):
    """A profile [(radius, y), ...] from bottom to top, turned round an upright axis. Edges sharper than crease stay sharp."""
    if LV.now < 2: n = max(4, n // 2 if LV.now else n // 3)
    P = np.asarray(prof, float); D = np.diff(P, axis=0); S = np.stack([D[:, 1], -D[:, 0]], 1); S /= np.maximum(1e-9, np.linalg.norm(S, axis=1))[:, None]; A = a0 + np.arange(n) / n * TAU
    def corner(i, j):  # normal at the end of span i that touches span j
        if 0 <= j < len(S) and S[i].dot(S[j]) > 1 - crease * .5: v = S[i] + S[j]; return v / np.linalg.norm(v)
        return S[i]
    for i in range(len(D)):
        lo, hi = corner(i, i - 1), corner(i, i + 1); (r0, y0), (r1, y1) = P[i], P[i + 1]
        for k in range(n):
            a, b = A[k], A[(k + 1) % n]; ca, sa, cb_, sb = math.cos(a), -math.sin(a), math.cos(b), -math.sin(b)
            pts = [(x + ca * r0, y0, z + sa * r0), (x + cb_ * r0, y0, z + sb * r0), (x + cb_ * r1, y1, z + sb * r1), (x + ca * r1, y1, z + sa * r1)]; ns = [(ca * lo[0], lo[1], sa * lo[0]), (cb_ * lo[0], lo[1], sb * lo[0]), (cb_ * hi[0], hi[1], sb * hi[0]), (ca * hi[0], hi[1], sa * hi[0])]
            if r1 < 1e-6: pts, ns = pts[:3], ns[:3]
            elif r0 < 1e-6: pts, ns = [pts[0], pts[2], pts[3]], [ns[0], ns[2], ns[3]]
            face(pts, m, N=ns)
    if top and P[-1][0] > 1e-6: face([(x + math.cos(a) * P[-1][0], P[-1][1], z - math.sin(a) * P[-1][0]) for a in A], m)


def cyl(x, z, y0, y1, r, m, n=10, r1=None, top=True): turn([(r, y0), (r if r1 is None else r1, y1)], m, n, x, z, top)


def ball(x, y, z, r, m, n=10, k=6, sq=(1, 1, 1)):
    if LV.now < 2: n, k = max(5, n // 2), max(3, k // 2 + 1)
    R = [[(x + math.sin(i / k * PI) * math.cos(a) * r * sq[0], y - math.cos(i / k * PI) * r * sq[1], z - math.sin(i / k * PI) * math.sin(a) * r * sq[2]) for a in np.arange(n) / n * TAU] for i in range(k + 1)]
    c = np.array((x, y, z)); s = np.array(sq, float) ** 2; N = [[(np.asarray(p) - c) / s for p in row] for row in R]
    ring_sheet(R, m, N=np.array(N) / np.maximum(1e-9, np.linalg.norm(np.array(N), axis=2))[:, :, None])


def slab_poly(pts, y0, y1, m, sides=None, under=True):
    """A flat shape on the plan (x, z), anticlockwise from above with z towards you, given thickness."""
    a = sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))
    if a > 0: pts = pts[::-1]
    face([(p[0], y1, p[1]) for p in pts], m)
    if under: face([(p[0], y0, p[1]) for p in pts[::-1]], m)
    for i in range(len(pts)): p, r = pts[i], pts[(i + 1) % len(pts)]; q((p[0], y0, p[1]), (r[0], y0, r[1]), (r[0], y1, r[1]), (p[0], y1, p[1]), sides or m)


def plaque(pts, z0, z1, m, edge=None, back=False):
    """A flat shape on the wall (x, y), anticlockwise, given thickness from z0 to z1. Any outline."""
    from mathutils.geometry import tessellate_polygon
    a = sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))
    if a < 0: pts = pts[::-1]
    for t in tessellate_polygon([[Vector((p[0], p[1], 0)) for p in pts]]):
        c = [pts[i] for i in t]; s = (c[1][0] - c[0][0]) * (c[2][1] - c[0][1]) - (c[2][0] - c[0][0]) * (c[1][1] - c[0][1]); c = c if s > 0 else c[::-1]
        face([(p[0], p[1], z1) for p in c], m)
        if back: face([(p[0], p[1], z0) for p in c[::-1]], m)
    if LV.now or back:
        for i in range(len(pts)): p, r = pts[i], pts[(i + 1) % len(pts)]; q((p[0], p[1], z0), (r[0], r[1], z0), (r[0], r[1], z1), (p[0], p[1], z1), edge or m)


# ------------------------------------------------------------------------------------------------ letters

# open fonts only: the site's own, and the one that comes with Blender
_F, _INTER = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/fonts/'), os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles', 'fonts', 'Inter.woff2')
_P, _B = _F + 'pacifico.woff2', _F + 'bungee.woff2'
FONTS = dict(script=(_P, 0), hand=(_P, 0), slab=(_B, 0), fat=(_B, 0), deco=(_B, 0), plain=(_INTER, .022), serif=(_INTER, .018), black=(_INTER, .032))  # file, how much bolder
_words = {}


def words(s, size, m, x=0, y=0, z=0, depth=.05, ry=0, font='plain', fat=0.0, far=False, space=1.0, width=None):
    """Letters standing on the wall, centred on x, y. far: a bar in their place at the far level. width: squeeze to fit. Returns their width."""
    lv = LV.now; key = (s, font, fat, space, 2 if lv == 2 and size > .4 else 1)
    if key not in _words:
        cu = bpy.data.curves.new('txt', 'FONT'); cu.body, cu.size, cu.offset, cu.space_character = s, 1, fat, space; cu.align_x, cu.align_y, cu.resolution_u, cu.fill_mode, cu.extrude = 'CENTER', 'CENTER', key[4], 'FRONT', 0
        p, bold = FONTS[font]; cu.font = bpy.data.fonts.load(p, check_existing=True); cu.offset = fat + bold
        ob = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(ob); bpy.context.view_layer.update(); me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4)
        bm.verts.index_update(); V = [v.co[:2] for v in bm.verts]; F = [[v.index for v in f.verts] for f in bm.faces]; E = []
        for e in bm.edges:
            if len(e.link_faces) == 1: l = e.link_loops[0]; E.append((l.vert.index, l.link_loop_next.vert.index))
        if F and np.cross(np.subtract(V[F[0][1]], V[F[0][0]]), np.subtract(V[F[0][2]], V[F[0][0]])) < 0: F = [f[::-1] for f in F]; E = [e[::-1] for e in E]
        bm.free(); bpy.data.objects.remove(ob); bpy.data.curves.remove(cu); V = np.array(V); mid = (V.min(0) + V.max(0)) / 2; _words[key] = (V - mid, F, E, np.ptp(V[:, 0]), np.ptp(V[:, 1]))
    V, F, E, w, h = _words[key]; k = size if width is None else min(size, width / w); sx = k
    with at(x, y, z, ry):
        if lv == 0:
            if far: qd = max(.4, .55 * k * h / size); q((-w * sx / 2, -h * k * .28, depth), (w * sx / 2, -h * k * .28, depth), (w * sx / 2, h * k * .28, depth), (-w * sx / 2, h * k * .28, depth), (m[0], shade(m[1], .55), *m[2:]))
            return w * sx
        for f in F: face([(V[i][0] * sx, V[i][1] * k, depth) for i in f], m)
        if lv == 2 and depth > .02:
            side = m if m[0] != 'neon' else ('paint', shade(m[1], .5))
            for a, b in E: q((V[a][0] * sx, V[a][1] * k, 0), (V[b][0] * sx, V[b][1] * k, 0), (V[b][0] * sx, V[b][1] * k, depth), (V[a][0] * sx, V[a][1] * k, depth), side)
    return w * sx


def neon(pts, m, r=.035, closed=False, z=0):
    """A bent glass tube on the wall through (x, y) or (x, y, z) points."""
    P = [(p[0], p[1], p[2] if len(p) > 2 else z) for p in pts]
    if closed: P = P + [P[0]]
    for a, b in zip(P, P[1:]):
        if LV.now: rod(a, b, r, m, 5)
        else: bar(a, b, r * 2, r * 2, m, caps=False)


def bulbs(a, b, n, sag, m=('lamp', 0xffd08a), r=.06, wire=True):
    """A string of lamps."""
    a, b = np.asarray(a, float), np.asarray(b, float); P = lambda t: a + (b - a) * t - np.array([0, sag * 4 * t * (1 - t), 0]); n = n if LV.now else max(2, n // 3)
    if wire and LV.now == 2: pipe([P(t) for t in np.linspace(0, 1, 9)], .008, ('rubber', 0x20201e), 3)
    for i in range(n):
        p = P((i + .5) / n)
        if LV.now == 2: turn([(.02, p[1]), (r, p[1] - r * .9), (r * .7, p[1] - r * 1.9), (0, p[1] - r * 2.3)][::-1], m, 6, p[0], p[2], top=False)
        else: k = r * (1 if LV.now else 1.8); cb(p[0], p[1] - 2 * k, p[2], 2 * k, 2 * k, 2 * k, m, 'ud')


# ------------------------------------------------------------------------------------------------ walls and openings

WHITE = ('wood', 0xf6f4ee); GLASSY = ('room', 0x10181c); TIN = ('metal', 0xc2c9cc); IRON = ('metal', 0x2b2d31); CONC = ('concrete', 0xc9c3b8); CREAM = ('wood', 0xf3ead6); DARK = ('wood', 0x4a3626); STEEL = ('chrome', 0xd5d9dc)
CLAP = ('wood', 0xffffff, 1.0)


def boards(x0, x1, y0, y1, holes, m, R, step=.15, xa=None, xb=None, fine=0, style='lap'):
    """A clapboard wall with real boards. holes: (x0, x1, y0, y1). xa(y), xb(y): sloping ends (gables). fine: split long boards (where lamps light them)."""
    if LV.now < 2 or style == 'flat':
        lo, hi = (xa(y0) if xa else x0, xb(y0) if xb else x1), (xa(y1) if xa else x0, xb(y1) if xb else x1)
        if holes and LV.now == 2 and not xa:
            ys = sorted({y0, y1, *[min(max(h[2], y0), y1) for h in holes], *[min(max(h[3], y0), y1) for h in holes]})
            for a, b in zip(ys, ys[1:]):
                if b - a < 1e-6: continue
                cut = sorted((h[0], h[1]) for h in holes if h[2] < b - 1e-6 and h[3] > a + 1e-6); x = x0
                for c0, c1 in cut + [(x1, x1)]:
                    if c0 - x > 1e-6: q((x, a, 0), (c0, a, 0), (c0, b, 0), (x, b, 0), m)
                    x = max(x, c1)
            return
        q((lo[0], y0, 0), (lo[1], y0, 0), (hi[1], y1, 0), (hi[0], y1, 0), m); return
    n = max(1, round((y1 - y0) / step)); step = (y1 - y0) / n; base = lin(m[1]) if isinstance(m[1], int) else np.asarray(m[1])
    for i in range(n):
        a, b = y0 + i * step, y0 + (i + 1) * step; cuts = sorted({a, b, *[v for h in holes for v in h[2:4] if a + .004 < v < b - .004]}); mm = (m[0], tuple(base * R.uniform(.93, 1.03)), *m[2:])
        for c, d in zip(cuts, cuts[1:]):
            zc, zd = .026 - .02 * (c - a) / step, .026 - .02 * (d - a) / step; l0, l1 = (xa(c), xa(d)) if xa else (x0, x0); r0, r1 = (xb(c), xb(d)) if xb else (x1, x1); x = None
            for h0, h1 in sorted((h[0], h[1]) for h in holes if h[2] < d - 1e-6 and h[3] > c + 1e-6) + [(None, None)]:
                s0, s1 = (l0, l1) if x is None else (x, x); e0, e1 = (r0, r1) if h0 is None else (h0, h0)
                if e0 - s0 > .004:
                    k = max(1, round((e0 - s0) / 1.5)) if fine else 1
                    for j in range(k):
                        t, u = j / k, (j + 1) / k; q((s0 + (e0 - s0) * t, c, zc), (s0 + (e0 - s0) * u, c, zc), (s1 + (e1 - s1) * u, d, zd), (s1 + (e1 - s1) * t, d, zd), mm)
                    if c == a: q((s0, c, 0), (e0, c, 0), (e0, c, zc), (s0, c, zc), mm)
                if h1 is not None: x = h1 if x is None else max(x, h1)


def louvre(x0, x1, y0, y1, z, m, slats=None, t=.035, frame=.05):
    """One louvred shutter lying on a wall at depth z."""
    if LV.now < 2: q((x0, y0, z + t), (x1, y0, z + t), (x1, y1, z + t), (x0, y1, z + t), m); return
    k = shade(m[1], .55) if isinstance(m[1], int) else m[1]; back = (m[0], k, *m[2:]); f = frame; mid = (y0 + y1) / 2 if y1 - y0 > 1.1 else None
    q((x0, y0, z + .008), (x1, y0, z + .008), (x1, y1, z + .008), (x0, y1, z + .008), back)
    bx(x0, x0 + f, y0, y1, z, z + t, m, 'bd'); bx(x1 - f, x1, y0, y1, z, z + t, m, 'bd'); rails = [(y0, y0 + f * 1.3), (y1 - f, y1)] + ([(mid - f / 2, mid + f / 2)] if mid else [])
    for a, b in rails: q((x0 + f, a, z + t), (x1 - f, a, z + t), (x1 - f, b, z + t), (x0 + f, b, z + t), m)
    ys = sorted(rails)
    for (_, a), (b, _) in zip(ys, ys[1:]):
        n = max(2, round((b - a) / .088)); s = (b - a) / n
        for i in range(n): y = a + i * s; q((x0 + f, y, z + t * .92), (x1 - f, y, z + t * .92), (x1 - f, y + s * .92, z + .01), (x0 + f, y + s * .92, z + .01), m)


def pane(x0, x1, y0, y1, z, seed=0.0, bays=(1, 1), m=GLASSY): q((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), m, uv=[(0, 0), (bays[0], 0), (bays[0], bays[1]), (0, bays[1])], seed=seed)


def opening(o, trim, R):
    """One window or door in a wall. o: x (centre), y, w, h, kind sash|french|door|shop|open|vent, shut (colour), hood, bahama, tint of shutters."""
    x, y, w, h, kind = o['x'], o['y'], o['w'], o['h'], o.get('kind', 'sash'); a, b, c, d = x - w / 2, x + w / 2, y, y + h; lv = LV.now; seed = R.random(); t = o.get('trim', trim); sash = o.get('sash', WHITE); deep = o.get('deep', .10)
    bays = o.get('bays', (max(1, round(w / 1.1)), 1)); door = kind in ('door', 'french')
    if lv == 0:
        q((a - .06, c, .015), (b + .06, c, .015), (b + .06, d + .06, .015), (a - .06, d + .06, .015), t); pane(a, b, c, d, .03, seed, bays); return
    if lv == 1:
        f = .1; bx(a - f, b + f, d, d + f, 0, .04, t, 'b'); q((a - f, c - (0 if door else f), .03), (a, c - (0 if door else f), .03), (a, d, .03), (a - f, d, .03), t); q((b, c - (0 if door else f), .03), (b + f, c - (0 if door else f), .03), (b + f, d, .03), (b, d, .03), t)
        if kind != 'open': pane(a, b, c, d, .012, seed, bays)
        if not door: bx(a - f, b + f, c - f, c, 0, .07, t, 'bd')
        if kind == 'sash': q((a, y + h * .48, .03), (b, y + h * .48, .03), (b, y + h * .54, .03), (a, y + h * .54, .03), sash)
        if kind == 'door': q((a, c, .025), (b, c, .025), (b, c + h * .78, .025), (a, c + h * .78, .025), o.get('leaf', ('wood', 0x2f5b56)))
    else:
        f, p = o.get('frame', .11), .035
        q((a, c, p), (a, c, -deep), (a, d, -deep), (a, d, p), t); q((b, c, -deep), (b, c, p), (b, d, p), (b, d, -deep), t); q((a, d, p), (a, d, -deep), (b, d, -deep), (b, d, p), t); q((a, c, -deep), (a, c, p), (b, c, p), (b, c, -deep), t)
        bx(a - f, a, c - (0 if door else .02), d, 0, p, t, 'bd'); bx(b, b + f, c - (0 if door else .02), d, 0, p, t, 'bd'); bx(a - f - .03, b + f + .03, d, d + f * 1.25, 0, p + .015, t, 'b')
        if o.get('hood'): bx(a - f - .09, b + f + .09, d + f * 1.25, d + f * 1.25 + .05, 0, .12, t, 'b')
        if not door and kind != 'open': bx(a - f - .05, b + f + .05, c - .06, c, 0, .10, t, 'b')
        z = -deep + .02
        if kind == 'sash':
            s = .05; pane(a, b, c, d, z - .02, seed, bays); mid = c + h * .5
            for u0, u1, v0, v1, zz in ((a, a + s, c, d, .02), (b - s, b, c, d, .02), (a, b, c, c + s * 1.3, .035), (a, b, d - s, d, .02), (a, b, mid - s / 2, mid + s / 2, .035)): bx(u0, u1, v0, v1, z - .02, z + zz, sash, 'b')
            nx = o.get('nx', 2)
            for i in range(1, nx): u = a + w * i / nx; bx(u - .012, u + .012, c, d, z - .02, z + .005, sash, 'bud')
            if o.get('ny', 1) > 1: bx(a, b, mid + h * .25 - .012, mid + h * .25 + .012, z - .02, z + .005, sash, 'blr')
        elif kind in ('french', 'door'):
            n = 2 if w > 1.3 else 1; lw = w / n; leaf = o.get('leaf', WHITE if kind == 'french' else ('wood', 0x2f5b56)); tr = .38 if h > 2.35 else 0; pane(a, b, c, d, z - .02, seed, bays)
            if tr: bx(a, b, d - tr, d - tr + .06, z - .02, z + .03, t, 'b');
            for i in range(n):
                u0, u1, s, top = a + i * lw, a + (i + 1) * lw, .10, d - tr
                bx(u0, u0 + s, c, top, z - .02, z + .025, leaf, 'bud'); bx(u1 - s, u1, c, top, z - .02, z + .025, leaf, 'bud'); bx(u0 + s, u1 - s, top - s, top, z - .02, z + .025, leaf, 'blr'); kick = .28 if kind == 'french' else .95; bx(u0 + s, u1 - s, c, c + kick, z - .02, z + .02, leaf, 'blr')
                if kind == 'door': bx(u0 + s + .06, u1 - s - .06, c + .15, c + kick - .15, z, z + .035, leaf, 'b'); ball(u1 - s / 2, c + 1.0, z + .06, .035, ('chrome', 0xd8b060), 6, 4)
                else:
                    for v in (.33, .62): yy = c + kick + (top - s - c - kick) * v; bx(u0 + s, u1 - s, yy - .012, yy + .012, z - .02, z + .012, leaf, 'blr')
            bx(a - .02, b + .02, c - .04, c + .02, -deep, .09, ('wood', 0x8a7a68), 'b')
        elif kind == 'shop':
            s = o.get('bar', .06); fr = o.get('fr', sash); pane(a, b, c, d, z - .02, seed, bays); n = max(1, bays[0])
            for i in range(n + 1): u = a + (w - s) * i / n; bx(u, u + s, c, d, z - .02, z + .04, fr, 'b')
            for v0, v1 in ((c, c + s), (d - s, d)) + (((d - .62, d - .62 + s),) if h > 2.2 else ()): bx(a, b, v0, v1, z - .02, z + .03, fr, 'blr')
        elif kind == 'vent':
            louvre(a, b, c, d, z - .02, sash, frame=.04)
    if o.get('shut') is not None:
        sm = ('wood', o['shut'], o.get('st', 0.0))
        if o.get('bahama') and lv:
            with at(x, d + .05, .06, rx=-.62 if lv == 2 else -.62): louvre(-w / 2 - .06, w / 2 + .06, -h * .98, 0, 0, sm); q((w / 2 + .06, -h * .98, .008), (-w / 2 - .06, -h * .98, .008), (-w / 2 - .06, 0, .008), (w / 2 + .06, 0, .008), sm)
            if lv == 2:
                for u in (a + .1, b - .1): bar((u, c + .1, .03), (u, d + .05 - h * .9 * math.cos(.62), .06 + h * .9 * math.sin(.62)), .02, .02, WHITE, caps=False)
        else:
            sw = min(w / 2, .52)
            for u0, u1 in ((a - .10 - sw, a - .10), (b + .10, b + .10 + sw)): louvre(u0, u1, c - .02, d + .02, .035, sm)


def facade(x0, x1, y0, y1, items, m, trim=WHITE, R=None, step=.15, xa=None, xb=None, fine=0, style='lap', corners=True):
    """A wall from x0 to x1 and y0 to y1 with openings in it, looking along +z."""
    R = R or rnd(7); boards(x0, x1, y0, y1, [(o['x'] - o['w'] / 2, o['x'] + o['w'] / 2, o['y'], o['y'] + o['h']) for o in items], m, R, step, xa, xb, fine, style)
    for o in items: opening(o, trim, R)
    if corners and LV.now == 2 and not xa: bx(x0 - .02, x0 + .11, y0, y1, 0, .045, trim, 'b'); bx(x1 - .11, x1 + .02, y0, y1, 0, .045, trim, 'b')


def row(n, x0, x1, **o): return [dict(o, x=x0 + (x1 - x0) * (i + .5) / n) for i in range(n)]


def body(w, d, y0, y1, m, front=(), back=(), left=(), right=(), R=None, **k):
    """Four walls round a block w wide and d deep. Openings per side, x from the middle of that side as you look at it."""
    for items, x, z, ry, ww in ((front, 0, d / 2, 0, w), (right, w / 2, 0, PI / 2, d), (back, 0, -d / 2, PI, w), (left, -w / 2, 0, -PI / 2, d)):
        with at(x, 0, z, ry): facade(-ww / 2, ww / 2, y0, y1, list(items), m, R=R, **k)


# ------------------------------------------------------------------------------------------------ roofs

def roof_face(P, m, seam=.42, thick=.03, h=.045):
    """A slope: corners from above, the first two along the eave. Standing seams run up from it."""
    P = [np.asarray(p, float) for p in P]; n = np.cross(P[1] - P[0], P[-1] - P[0]); n /= np.linalg.norm(n); e = (P[1] - P[0]); L = np.linalg.norm(e); e /= L; up = np.cross(n, e); face(P, m, uv=[((p - P[0]).dot(e), (p - P[0]).dot(up)) for p in P])
    if not seam or LV.now == 0: return
    if LV.now == 1: seam *= 2.2; h *= 1.2
    k = int(L / seam); o = (L - k * seam) / 2; U = [((p - P[0]).dot(e), (p - P[0]).dot(up)) for p in P]; lo, hi = min(u[0] for u in U), max(u[0] for u in U); i = math.ceil((lo + .03 - o) / seam)
    while o + i * seam < hi - .03:
        x = o + i * seam; i += 1; c = []
        for a, b in zip(U, U[1:] + U[:1]):
            if (a[0] - x) * (b[0] - x) < 0: t = (x - a[0]) / (b[0] - a[0]); c.append(a[1] + (b[1] - a[1]) * t)
        if len(c) < 2: continue
        a, b = P[0] + e * x + up * min(c), P[0] + e * x + up * max(c)
        if np.linalg.norm(b - a) < .15: continue
        s = e * .013 if LV.now == 2 else e * .001; t = n * h
        q(a - s, a - s + t, b - s + t, b - s, m) if np.dot(np.cross(t, b - a), -e) > 0 else q(b - s, b - s + t, a - s + t, a - s, m)
        q(b + s, b + s + t, a + s + t, a + s, m) if np.dot(np.cross(t, a - b), e) > 0 else q(a + s, a + s + t, b + s + t, b + s, m)
        if LV.now == 2: q(a - s + t, a + s + t, b + s + t, b - s + t, m)


def edge_trim(x0, x1, z0, z1, y, m, h=.18, soffit=('wood', 0xdfe7e4), gutter=False):
    """The board and the underside round the edge of a roof."""
    q((x0, y - h * .6, z0), (x1, y - h * .6, z0), (x1, y - h * .6, z1), (x0, y - h * .6, z1), soffit)
    for a, b in (((x0, z1), (x1, z1)), ((x1, z1), (x1, z0)), ((x1, z0), (x0, z0)), ((x0, z0), (x0, z1))): q((a[0], y - h, a[1]), (b[0], y - h, b[1]), (b[0], y + .015, b[1]), (a[0], y + .015, a[1]), m)
    if gutter and LV.now == 2:
        for z, s in ((z1, 1), (z0, -1)): rod((x0, y - .02, z + .06 * s), (x1, y - .02, z + .06 * s), .055, ('metal', 0xe8e8e4), 6)


def hip(x0, x1, z0, z1, y, rise, over=.5, m=TIN, trim=WHITE, seam=.42, soffit=('wood', 0xdfe7e4)):
    x0, x1, z0, z1 = x0 - over, x1 + over, z0 - over, z1 + over; w, d = x1 - x0, z1 - z0; k = min(w, d) / 2; edge_trim(x0, x1, z0, z1, y, trim, soffit=soffit)
    A, B = ((x0 + k, y + rise, (z0 + z1) / 2), (x1 - k, y + rise, (z0 + z1) / 2)) if w >= d else (((x0 + x1) / 2, y + rise, z1 - k), ((x0 + x1) / 2, y + rise, z0 + k))
    a, b, c, e = (x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0)
    F = ([a, b, B, A], [b, c, B], [c, e, A, B], [e, a, A]) if w >= d else ([a, b, A], [b, c, B, A], [c, e, B], [e, a, A, B])
    for f in F:
        f = [np.asarray(p, float) for p in f]; f = [p for i, p in enumerate(f) if np.linalg.norm(p - f[i - 1]) > 1e-4]; roof_face(f, m, seam)
    if LV.now:
        for p, r in ((a, A), (e, A if w >= d else B), (b, B if w >= d else A), (c, B)): bar(np.add(p, (0, .04, 0)), np.add(r, (0, .04, 0)), .13, .07, m, caps=False)
        if np.linalg.norm(np.subtract(A, B)) > .1: bar(np.add(A, (0, .05, 0)), np.add(B, (0, .05, 0)), .2, .08, m)
    return A, B


def gable(x0, x1, z0, z1, y, rise, over=.45, m=TIN, trim=WHITE, wall=CLAP, seam=.42, end=None, R=None, vent=True, eave=None, soffit=('wood', 0xdfe7e4), step=.15):
    """A gable roof with its ridge along z (so the gable faces the road). end: openings in the front gable."""
    e = over if eave is None else eave; w = (x1 - x0) / 2; cx = (x0 + x1) / 2; s = rise / w; X0, X1, Z0, Z1 = x0 - e, x1 + e, z0 - over, z1 + over; lo = y - e * s; T = y + rise; up = .10
    roof_face([(X1, lo + up, Z1), (X1, lo + up, Z0), (cx, T + up, Z0), (cx, T + up, Z1)], m, seam); roof_face([(X0, lo + up, Z0), (X0, lo + up, Z1), (cx, T + up, Z1), (cx, T + up, Z0)], m, seam)
    for sx, xe in ((-1, X0), (1, X1)):
        a, b = (xe, lo + up - .02, Z1), (cx, T + up - .02, Z1)
        q((xe, lo - .06, Z0), (xe, lo - .06, Z1), (cx, T - .06, Z1), (cx, T - .06, Z0), soffit) if sx > 0 else q((xe, lo - .06, Z1), (xe, lo - .06, Z0), (cx, T - .06, Z0), (cx, T - .06, Z1), soffit)
        q((xe, lo - .10, Z1), (xe, lo - .10, Z0), (xe, lo + up, Z0), (xe, lo + up, Z1), trim) if sx > 0 else q((xe, lo - .10, Z0), (xe, lo - .10, Z1), (xe, lo + up, Z1), (xe, lo + up, Z0), trim)
        for z, f in ((Z1, 1), (Z0, -1)):
            P = [(xe, lo - .12, z), (cx, T - .12, z), (cx, T + up + .02, z), (xe, lo + up + .02, z)]; P = P if sx * f < 0 else P[::-1]; face(P, trim)
    if LV.now: bar((cx, T + up + .03, Z0), (cx, T + up + .03, Z1), .22, .07, m)
    for z, ry in ((z1, 0), (z0, PI)):
        with at(cx, 0, z, ry): facade(-w, w, y, T - .02, list(end or []) if ry == 0 else [], wall, trim, R, step, xa=lambda v: -w * (1 - (v - y) / rise), xb=lambda v: w * (1 - (v - y) / rise), corners=False)
        if vent and not end and LV.now == 2:
            with at(cx, 0, z, ry): opening(dict(x=0, y=y + rise * .42, w=.6, h=.7, kind='vent', deep=.02), trim, R or rnd(3))


def thatch(P, m0=0x9c7d4e, m1=0xc6a670, R=None, course=.74, lift=.10, fringe=.30):
    """Palm thatch on a slope: corners as in roof_face. Overlapping courses with a ragged lower edge."""
    R = R or rnd(4); P = [np.asarray(p, float) for p in P]; n = np.cross(P[1] - P[0], P[-1] - P[0]); n /= np.linalg.norm(n); e = P[1] - P[0]; L = np.linalg.norm(e); e /= L; up = np.cross(n, e); U = [((p - P[0]).dot(e), (p - P[0]).dot(up)) for p in P]; H = max(u[1] for u in U)
    def span(v):
        c = []
        for a, b in zip(U, U[1:] + U[:1]):
            if abs(a[1] - v) < 1e-6: c.append(a[0])
            if (a[1] - v) * (b[1] - v) < 0: c.append(a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]))
        return (min(c), max(c)) if c else (0, 0)
    if LV.now == 0: face(P, ('bark', blend(m0, m1, .6)), uv=U); return
    k = max(2, round(H / course)) if LV.now == 2 else max(2, round(H / (course * 1.7))); step = H / k; wide = .32 if LV.now == 2 else .7
    for i in range(k):
        v0, v1 = i * step - (fringe if i == 0 else step * .30), (i + 1) * step; a, b = span(min(H - 1e-4, max(1e-4, i * step))); c, d = span(min(H - 1e-4, v1)); a -= .06; b += .06
        nn = max(2, int((b - a) / wide)); prev = None
        for j in range(nn + 1):
            t = j / nn; ragged = R.uniform(-.16, .10) if LV.now == 2 else R.uniform(-.08, .06); lo = P[0] + e * (a + (b - a) * t) + up * (v0 + ragged) + n * (lift + R.uniform(-.02, .05)) - np.array([0, .10 if i == 0 else 0, 0]); hi = P[0] + e * (c + (d - c) * t) + up * v1 + n * .012; col = blend(m0, m1, R.random()) if LV.now == 2 else blend(m0, m1, R.uniform(.3, .8))
            if prev is not None:
                plo, phi, pc = prev; w = e * .02
                face([plo, lo - (w if LV.now == 2 else 0), hi, phi], ('bark', col), uv=[((j - 1) * wide * 1.2, 0), (j * wide * 1.2, 0), (j * wide * 1.2, step * .5), ((j - 1) * wide * 1.2, step * .5)])
            prev = (lo, hi, col)


# ------------------------------------------------------------------------------------------------ porches

PINE = ('deck', 0xb9b2a4); HAINT = ('wood', 0xcfe6e2)
_post = [(.075, 0), (.07, .62), (.045, .70), (.06, .76), (.04, .84), (.055, 1.35), (.038, 2.0), (.062, 2.08), (.045, 2.2)]


def post(x, z, y, h, m=WHITE, style='turned'):
    if LV.now == 0: cb(x, y, z, .14, h, .14, m, 'udb'); return
    if style == 'square' or LV.now == 1:
        s = .15 if style == 'square' else .12; cb(x, y, z, s, h, s, m, 'ud')
        if LV.now == 2: cb(x, y, z, s + .06, .22, s + .06, m, 'd'); cb(x, y + h - .14, z, s + .06, .14, s + .06, m, 'u')
        return
    if style == 'round': turn([(.16, y), (.16, y + .1), (.125, y + .14), (.105, y + h - .22), (.14, y + h - .18), (.16, y + h - .1), (.16, y + h)], m, 12, x, z, top=False); return
    cb(x, y, z, .14, h * .20, .14, m, 'd'); cb(x, y + h * .84, z, .14, h * .16, .14, m, 'ud'); k = h * .64 / 1.58; turn([(r, y + h * .20 + (v - .62) * k) for r, v in _post[1:]], m, 8, x, z, top=False)


def rail(a, b, y, m=WHITE, h=.92, style='picket', top=None):
    """A balustrade between two points on the plan."""
    a, b = np.array((a[0], y, a[1]), float), np.array((b[0], y, b[1]), float); L = np.linalg.norm(b - a); Y = np.array((0, 1.0, 0)); d = (b - a) / max(L, 1e-6)
    if L < .15: return
    if LV.now == 0: q(a + Y * h * .55, b + Y * h * .55, b + Y * h, a + Y * h, m, both=True); return
    bar(a + Y * h, b + Y * h, .10, .06, top or m, caps=False); bar(a + Y * .12, b + Y * .12, .06, .06, m, caps=False)
    if style == 'cross' and LV.now == 2:
        n = max(1, round(L / 1.1)); s = L / n
        for i in range(n):
            p, r = a + d * s * i, a + d * s * (i + 1); bar(p + Y * .14, r + Y * (h - .03), .035, .035, m, caps=False); bar(p + Y * (h - .03), r + Y * .14, .035, .035, m, caps=False)
            if i: bar(p + Y * .12, p + Y * h, .05, .05, m, caps=False)
        return
    n = max(1, round(L / (.125 if LV.now == 2 else .34))); w = .035 if LV.now == 2 else .07; x = np.cross(d, Y)
    for i in range(n):
        c = a + d * L * (i + .5) / n
        if style == 'saw' and LV.now == 2:  # flat boards cut to a pattern
            for t0, t1, w0, w1 in ((.15, .34, .03, .075), (.34, .5, .075, .03), (.5, .66, .03, .075), (.66, h - .03, .075, .03)):
                for s in (1, -1): q(c - d * w0 / 2 * s + Y * t0 + x * .012 * s, c + d * w0 / 2 * s + Y * t0 + x * .012 * s, c + d * w1 / 2 * s + Y * t1 + x * .012 * s, c - d * w1 / 2 * s + Y * t1 + x * .012 * s, m)
        elif LV.now == 2: bar(c + Y * .14, c + Y * (h - .03), w, w, m, caps=False)
        else: q(c - d * w / 2 + Y * .14, c + d * w / 2 + Y * .14, c + d * w / 2 + Y * h, c - d * w / 2 + Y * h, m, both=True)


def bracket(p, d, m=WHITE, k=.62, style='scroll'):
    """The cut-out corner piece between a post (its top at p) and the beam, pointing along d on the plan."""
    if LV.now == 0: return
    p = np.asarray(p, float); d = np.array((d[0], 0, d[1]), float); Y = np.array((0, 1.0, 0)); t = np.cross(d, Y) * .02; n = 6 if LV.now == 2 else 2
    def strip(A, B):
        for i in range(len(A) - 1):
            for s in (1, -1): a, b, c, e = A[i] + t * s, A[i + 1] + t * s, B[i + 1] + t * s, B[i] + t * s; f = np.cross(b - a, c - a).dot(t * s); q(a, b, c, e, m) if f > 0 else q(e, c, b, a, m)
            if LV.now == 2: a, b = B[i], B[i + 1]; g = np.cross(b - a, t); (q(a - t, a + t, b + t, b - t, m) if g.dot(p - a) > 0 else q(b - t, b + t, a + t, a - t, m))
    P = lambda u, v: p + d * u * k - Y * v * k
    if style == 'fan':
        k *= .72
        a = [i / n * PI / 2 for i in range(n + 1)]; strip([P(math.cos(t_), math.sin(t_) * .62) for t_ in a], [P(math.cos(t_), math.sin(t_)) for t_ in a]); strip([P(math.cos(t_), 0) for t_ in a], [P(math.cos(t_), min(.14, math.sin(t_))) for t_ in a]); LV.now == 2 and [strip([P(u, .1), P(u, math.sqrt(1 - u * u) * .7)], [P(u + .07, .1), P(u + .07, math.sqrt(1 - u * u) * .7)]) for u in (.18, .44, .68)]; return
    a = [i / n * PI / 2 for i in range(n + 1)]; strip([P(1 - math.sin(t_) + .0, 1 - math.cos(t_)) for t_ in a], [P(max(0, 1.0 - math.sin(t_) * .78 - .22), max(0, .78 - math.cos(t_) * .78)) for t_ in a])
    if LV.now == 2: strip([P(0, .02 + i * .16) for i in range(6)], [P(.10, .02 + i * .16) for i in range(6)]); strip([P(.02 + i * .16, 0) for i in range(6)][::-1], [P(.02 + i * .16, .10) for i in range(6)][::-1]); strip([P(.10, .10), P(.30, .30)], [P(.17, .10), P(.35, .24)])


def frieze(a, b, y, m=WHITE, h=.26, style='spindle'):
    """The band of spindles or cut-out drops under a porch beam. y: the top of it."""
    a, b = np.array((a[0], y, a[1]), float), np.array((b[0], y, b[1]), float); L = np.linalg.norm(b - a); Y = np.array((0, 1.0, 0)); d = (b - a) / L; x = np.cross(d, Y)
    if LV.now == 0: return
    if style == 'drop':  # a scalloped valance
        n = max(2, round(L / (.24 if LV.now == 2 else .7))); s = L / n
        for i in range(n):
            u = a + d * s * i
            for g in (1, -1):
                pts = [u, u - Y * h * .45, u + d * s * .5 - Y * h, u + d * s - Y * h * .45, u + d * s]; pts = pts if g > 0 else pts[::-1]; face([p + x * .012 * g for p in pts], m)
        return
    bar(a - Y * h, b - Y * h, .05, .045, m, caps=False); n = round(L / (.15 if LV.now == 2 else .4))
    for i in range(n): c = a + d * L * (i + .5) / n; bar(c - Y * h, c, .028, .028, m, caps=False) if LV.now == 2 else q(c - d * .03 - Y * h, c + d * .03 - Y * h, c + d * .03, c - d * .03, m, both=True)


def porch(pts, back, y, h, m=WHITE, floor=PINE, gap=None, n=None, posts='turned', rails='picket', lace='scroll', band=None, ceiling=HAINT, slab=.22, skirt=False, bay=2.4, beam=.24, railm=None, lamps=True, open_=False, topm=None):
    """A veranda storey. pts: its outer edge on the plan, left to right from the front; back: the inner edge points (same count).
    y: floor height, h: up to the ceiling. gap: (from, to) metres along the edge left open for steps."""
    P = [np.asarray(p, float) for p in pts]; Bk = [np.asarray(p, float) for p in back]
    for i in range(len(P) - 1):
        a, b, c, d = P[i], P[i + 1], Bk[i + 1], Bk[i]
        if floor: q((a[0], y, a[1]), (b[0], y, b[1]), (c[0], y, c[1]), (d[0], y, d[1]), floor)
        if ceiling: q((d[0], y + h, d[1]), (c[0], y + h, c[1]), (b[0], y + h, b[1]), (a[0], y + h, a[1]), ceiling)
        if slab and floor: q((a[0], y - slab, a[1]), (b[0], y - slab, b[1]), (b[0], y + .01, b[1]), (a[0], y + .01, a[1]), m)
        bar((a[0], y + h - beam / 2, a[1]), (b[0], y + h - beam / 2, b[1]), .14, beam, m, caps=True)
        L = np.linalg.norm(b - a); k = max(1, round(L / bay)) if n is None else n[i]; u = (b - a) / L; off = sum(np.linalg.norm(P[j + 1] - P[j]) for j in range(i))
        if LV.now == 0: k = min(k, 3)
        for j in range(k + 1):
            if j == k and i < len(P) - 2: continue
            p = a + u * L * j / k; post(p[0], p[1], y, h - beam, m, posts)
            if lace and LV.now:
                top = (p[0], y + h - beam, p[1])
                if j < k: bracket(top, u, m, style=lace)
                if j > 0: bracket(top, -u, m, style=lace)
                elif i > 0: v = P[i - 1] - P[i]; bracket(top, v / np.linalg.norm(v), m, style=lace)
        if band: frieze(a, b, y + h - beam, m, style=band)
        if rails:
            for j in range(k):
                s0, s1 = L * j / k + .07, L * (j + 1) / k - .07; cut = [(s0, s1)]
                if gap: g0, g1 = gap[0] - off, gap[1] - off; cut = [(s0, min(s1, g0)), (max(s0, g1), s1)] if g1 > s0 and g0 < s1 else cut
                for c0, c1 in cut:
                    if c1 - c0 > .25: rail(a + u * c0, a + u * c1, y, railm or m, style=rails, top=topm)
        if lamps and np.linalg.norm(Bk[i + 1] - Bk[i]) > .5:
            for j in range(k):
                if LV.now == 2 or j % 2 == 0: c = a + u * L * (j + .5) / k; e = Bk[i] + (Bk[i + 1] - Bk[i]) * (j + .5) / k; c = (c + e) / 2; lantern(c[0], y + h, c[1])


def lantern(x, y, z, m=('lamp', 0xffc784)):
    if LV.now == 0: return
    if LV.now == 1: cb(x, y - .42, z, .2, .22, .2, m); return
    rod((x, y, z), (x, y - .22, z), .012, IRON, 4); turn([(.02, y - .48), (.085, y - .44), (.10, y - .28), (.03, y - .22)], m, 6, x, z, top=False); turn([(.12, y - .285), (.03, y - .20)], IRON, 6, x, z)


def steps(x, z, y, w, m=('concrete', 0xc4beb2), rise=.18, run=.29, ry=0, rails=None):
    """Steps from the ground up to height y; z: the edge they lead to, coming down towards +z."""
    n = max(1, round(y / rise)); r = y / n
    with at(x, 0, z, ry):
        if LV.now == 0: face([(-w / 2, 0, n * run), (w / 2, 0, n * run), (w / 2, y, 0), (-w / 2, y, 0)], m); return
        for i in range(n): bx(-w / 2, w / 2, 0, y - i * r, i * run, (i + 1) * run, m, 'bd')
        if rails and LV.now:
            for s in (-1, 1): bar((s * w / 2, y + .9, 0), (s * w / 2, .9, n * run), .07, .06, rails); post(s * w / 2, n * run, 0, 1.0, rails, 'square'); [bar((s * w / 2, y - y * t + .02, n * run * t), (s * w / 2, y - y * t + .88, n * run * t), .03, .03, rails, caps=False) for t in np.linspace(.12, .9, max(2, n * 2 if LV.now == 2 else 3))]


def piers(x0, x1, z0, z1, y, nx, nz, m=('concrete', 0xbdb5a7), s=.4, lattice=None):
    """The blocks a house stands on, with lattice between them."""
    if LV.now == 0: bx(x0, x1, 0, y, z0, z1, ('wood', 0x6f7a70), 'ud'); return
    for i in range(nx):
        for j in range(nz):
            if 0 < i < nx - 1 and 0 < j < nz - 1: continue
            cb(x0 + s / 2 + (x1 - x0 - s) * i / (nx - 1), 0, z0 + s / 2 + (z1 - z0 - s) * j / (nz - 1), s, y, s, m, 'ud')
    bx(x0 + .12, x1 - .12, 0, y, z0 + .12, z1 - .12, ('wood', 0x3d3a36), 'ud')
    if lattice and LV.now == 2:
        for (a, b, ry, x, z) in ((x0, x1, 0, 0, z1), (z0, z1, PI / 2, x1, 0), (z0, z1, -PI / 2, x0, 0)):
            with at(x if ry else 0, 0, z if not ry else 0, ry):
                L = b - a; n = int(L / .16)
                for i in range(n): u = a + L * (i + .5) / n; e = min(b, u + y); q((u - .02, .02, -.05), (u + .02, .02, -.05), (e + .02, y - .02 if e < b else (b - u), -.05), (e - .02, y - .02 if e < b else (b - u), -.05), lattice)


# ------------------------------------------------------------------------------------------------ small things

def man(x, y, z, ry=0, pose='stand', shirt=0xe8e4da, legs=0x3a4860, skin=0xb98462, hat=None, hair=0x2c2018, tint=0.0, k=1.0):
    """A person, 1.75 m. pose: stand, sit, lean, cast (a rod in the hands), wave, helm."""
    S, G, K, H = ('fabric', shirt, tint), ('fabric', legs), ('skin', skin), ('fabric', hair); n = 8 if LV.now == 2 else 5
    limb = lambda pts, r, m: pipe(pts, r, m, 6 if LV.now == 2 else 4)
    with at(x, y, z, ry, k):
        if LV.now == 0: cb(0, 0, 0, .3, .8, .2, G, 'ud'); cb(0, .8, 0, .4, .6, .24, S, 'd'); cb(0, 1.45, 0, .2, .28, .2, K, 'd'); return
        sit = pose == 'sit'; hy = .48 if sit else .92
        for s in (-1, 1):
            if sit: limb([(s * .10, hy, 0), (s * .12, hy, .42), (s * .12, .05, .46)], lambda t: .082 - .035 * t, G); cb(s * .12, 0, .52, .09, .07, .24, ('rubber', 0x2a2622))
            else: limb([(s * .09, hy, 0), (s * .11, .5, .03 if s > 0 else -.02), (s * .12, .06, -.03 if s > 0 else .02)], lambda t: .092 - .045 * t, G); cb(s * .12, 0, .04 + (-.03 if s > 0 else .02), .09, .08, .26, ('rubber', 0x2a2622), 'd')
        T = [(.135, hy - .06, .10), (.15, hy + .1, .105), (.145, hy + .25, .10), (.185, hy + .45, .115), (.17, hy + .56, .10), (.07, hy + .62, .065)]
        ring_sheet([[(math.cos(a) * w, yy, math.sin(a) * d) for a in np.arange(n) / n * TAU] for w, yy, d in T], S); rod((0, hy + .58, 0), (0, hy + .68, .01), .05, K, 6)
        ball(0, hy + .79, .015, .105, K, 8, 6, (.86, 1.15, 1)); ball(0, hy + .825, -.02, .115, H, 8, 5, (.9, 1.0, 1))
        A = dict(stand=[(.20, .55), (.27, .28), (.24, .05)], sit=[(.20, .55), (.26, .30), (.16, .18)])
        for s in (-1, 1):
            sh, el, ha = (s * .20, hy + .52, 0), (s * .27, hy + .26, -.02), (s * .26, hy + .02, .08)
            if pose in ('cast', 'helm') or sit: el, ha = (s * .25, hy + .27, .10), (s * .10, hy + .30, .36)
            if pose == 'wave' and s > 0: el, ha = (.36, hy + .66, .03), (.40, hy + .95, .05)
            if pose == 'lean': el, ha = (s * .24, hy + .28, .16), (s * .15, hy + .12, .38)
            limb([sh, np.add(sh, np.subtract(el, sh) * .55)], lambda t: .058 - .006 * t, S); limb([np.add(sh, np.subtract(el, sh) * .5), el, ha], lambda t: .042 - .012 * t, K)
        if hat is not None: turn([(.20, hy + .86), (.21, hy + .87), (.115, hy + .885), (.11, hy + .97), (.05, hy + .99)], ('fabric', hat), 10, 0, .01)
        if pose == 'cast': rod((.02, hy + .28, .38), (.10, hy + 1.55, 2.3), .014, ('rubber', 0x33302c), 4, .004)


def greens(x0, x1, y, z, d, R, h=.4, bloom=None, n=None):
    """A strip of leaves and flowers (for tubs and window boxes)."""
    if LV.now == 0: bx(x0, x1, y, y + h * .7, z - d / 2, z + d / 2, ('leaf', 0x4a7a34), 'd'); return
    n = n or int((x1 - x0) * (34 if LV.now == 2 else 9)); G = [0x3f6e2c, 0x55883a, 0x6a9a40, 0x34602a]
    for i in range(n):
        x, zz, a, l, t = R.uniform(x0, x1), z + R.uniform(-.5, .5) * d, R.uniform(0, TAU), h * R.uniform(.5, 1.1), R.uniform(.3, 1.0); w = l * .22; dx, dz = math.sin(a), math.cos(a); m = ('leaf', G[R.randrange(4)]); b = (x, y, zz); mid = (x + dx * l * t * .4, y + l * .62, zz + dz * l * t * .4); tip = (x + dx * l * t, y + l * .85, zz + dz * l * t); sx, sz = dz * w, -dx * w
        face([(b[0], b[1], b[2]), (mid[0] + sx, mid[1], mid[2] + sz), tip, (mid[0] - sx, mid[1], mid[2] - sz)], m, both=True)
        if bloom is not None and i % 3 == 0: ball(tip[0], tip[1] + .03, tip[2], .045 if LV.now == 2 else .08, ('leaf', bloom), 5, 3)


def pot(x, z, y=0, r=.24, h=.45, col=0xb0603c, R=None, bloom=None, tall=.7):
    turn([(r * .7, y), (r, y + h * .85), (r * 1.1, y + h * .87), (r * 1.1, y + h), (r * .9, y + h)], ('plaster', col), 12, x, z); greens(x - r * .7, x + r * .7, y + h - .03, z, r * 1.4, R or rnd(int(x * 31 + z * 17) % 997), tall, bloom, 26 if LV.now == 2 else 8)


def table(x, z, y=0, top=0xf2efe6, seats=2, seat=0x3f8f8a, a0=0.0):
    if LV.now == 0: cb(x, y, z, .7, .75, .7, ('wood', top)); return
    turn([(.02, y), (.24, y), (.05, y + .04), (.035, y + .7), (.36, y + .72), (.36, y + .75)], ('paint', top), 10, x, z)
    for i in range(seats):
        a = a0 + i / seats * TAU
        with at(x + math.sin(a) * .68, y, z + math.cos(a) * .68, a + PI): chair(('paint', seat))


def chair(m):
    cb(0, .43, 0, .42, .04, .42, m)
    for sx in (-1, 1):
        for sz in (-1, 1): bar((sx * .18, 0, sz * .18), (sx * .18, .43 if sz > 0 else .88, sz * .18), .03, .03, m, caps=False)
    bx(-.2, .2, .62, .88, -.20, -.17, m)


def stool(x, z, y=0, h=.75, col=0xc23b32):
    if LV.now == 0: return
    turn([(.18, y), (.03, y + .03), (.03, y + h - .06), (.17, y + h - .05), (.18, y + h)], ('fabric', col), 8, x, z)


def ac(x, y, z, ry=0):
    with at(x, y, z, ry):
        bx(-.45, .45, 0, .75, -.2, .2, ('metal', 0xcfd0ca), 'd')
        if LV.now == 2: turn([(.27, .2), (.27, .22)], ('rubber', 0x2c2d2e), 12); [bx(-.4, .4, .08 + i * .08, .10 + i * .08, .2, .215, ('metal', 0x8f918c), 'b') for i in range(8)]


def pile(x, z, y0, y1, r=.16, col=0x7d6a55, cap=0xe9e4d8):
    turn([(r, y0), (r * .95, y1)], ('bark', col), 8, x, z)
    if cap and LV.now == 2: turn([(r * 1.1, y1 - .03), (r * 1.1, y1 + .02), (.01, y1 + .13)], ('paint', cap), 8, x, z)


# ------------------------------------------------------------------------------------------------ hulls

def hull(L, B, free, top, bottom=('paint', 0x2a3c55), stripe=('paint', 0xe9e6dc), deck=('deck', 0xc9a878), sheer=.5, draft=.5, bow=2.0, rake=.10, stern=.90, flare=.72, n=None, bulwark=0.0, line=.12, dead=.35, rub=('wood', 0x8a6a44), counter=0.0):
    """A boat with its bow at +z and the water at y = 0. L long, B wide, free: height of the side amidships.
    Returns deck(z) -> (half width, height) so that things can stand on it."""
    lv = LV.now; n = n or {2: 18, 1: 10, 0: 5}[lv]
    def half(t): return B / 2 * (stern + (1 - stern) * math.sin(min(1, t / .42) * PI / 2)) if t < .42 else B / 2 * max(0.0, 1 - ((t - .42) / .58) ** bow) ** .72
    def high(t): return free + sheer * (max(0, t - .35) / .65) ** 2 + sheer * .18 * (max(0, .35 - t) / .35) ** 2
    ts = [i / n for i in range(n + 1)]; ts = sorted({*ts, *([.96, .985] if lv == 2 else [])})
    secs = []
    for t in ts:
        w, h = half(t), high(t); r = max(0, (t - .55) / .45); keel = -draft * (1 - r ** 3) + (.10 * r ** 3); z = -L / 2 + L * t; ff = flare; wl = w * ff * (1 - .55 * r ** 1.5); ch = -draft * dead * (1 - r) ; z_at = lambda v: z + rake * L * r ** 2 * (v / max(.1, h)) * .9 - counter * L * max(0, .3 - t) / .3 * max(0, v / h)
        P = [(0, keel, z_at(0)), (wl * .55, keel * .72 + ch * .2, z_at(0)), (wl * .93, -.02 + ch * .25, z_at(0)), (wl, line, z_at(line)), (wl + (w - wl) * .16, line + .10, z_at(line)), (wl + (w - wl) * .55, line + .10 + (h - line - .1) * .5, z_at(h * .5)), (w, h, z_at(h))]
        secs.append(P)
    S = np.array(secs)
    for s in (1, -1):
        Q = S * np.array([s, 1, 1])
        for a, b, m in ((0, 3, bottom), (3, 4, stripe), (4, 6, top)):
            R_ = Q[:, a:b + 1].transpose(1, 0, 2); N = np.cross(np.gradient(R_, axis=0) if b - a > 1 else np.repeat((R_[1:] - R_[:1]), 2, 0), np.gradient(R_, axis=1)); N /= np.maximum(1e-9, np.linalg.norm(N, axis=2))[:, :, None]; N *= np.where(N[:, :, :1] * s < 0, -1, 1) if a >= 3 else np.where(N[:, :, 1:2] > 0, -1, 1)
            ring_sheet(R_, m, closed=False, N=N)
        if rub and lv: pipe([(p[6][0] * s, p[6][1] - .03, p[6][2]) for p in secs], .035 + B * .004, rub, 5)
        if bulwark and lv:
            for a, b in zip(secs, secs[1:]): q((a[6][0] * s * .97, a[6][1], a[6][2]), (b[6][0] * s * .97, b[6][1], b[6][2]), (b[6][0] * s * .97, b[6][1] - bulwark, b[6][2]), (a[6][0] * s * .97, a[6][1] - bulwark, a[6][2]), top, both=True)
    P = secs[0]; pts = [(p[0], p[1], p[2]) for p in P] + [(-p[0], p[1], p[2]) for p in P[::-1][:-1]]; face(pts[::-1], top)
    for a, b in zip(secs, secs[1:]):
        ya, yb = a[6][1] - bulwark - .01, b[6][1] - bulwark - .01; face([(-a[6][0], ya, a[6][2]), (a[6][0], ya, a[6][2]), (b[6][0], yb, b[6][2]), (-b[6][0], yb, b[6][2])] if b[6][0] > 1e-4 else [(-a[6][0], ya, a[6][2]), (a[6][0], ya, a[6][2]), (b[6][0], yb, b[6][2])], deck)
    def deck_at(z): t = min(1, max(0, (z + L / 2) / L)); return half(t), high(t) - bulwark
    return deck_at


def sail(a, b, c, belly, m, n=6, k=4, seams=None):
    """A three-cornered sail: foot from a to b, head at c, blown out along +x by belly."""
    if LV.now < 2: n, k = (4, 2) if LV.now else (2, 1)
    a, b, c = (np.asarray(p, float) for p in (a, b, c)); R = [[a * (1 - v) * (1 - u) + b * (1 - v) * u + c * v + np.array((math.sin(u * PI) * (1 - v) ** .7 * belly * (1 if k > 1 else 0) , 0, 0)) for u in np.linspace(0, 1, k + 1)] for v in np.linspace(0, 1, n + 1)]
    R = np.array(R); N = np.cross(np.gradient(R, axis=1), np.gradient(R, axis=0)); l = np.linalg.norm(N, axis=2); N[l < 1e-6] = N[l.shape[0] // 2, 0]; N /= np.maximum(1e-9, np.linalg.norm(N, axis=2))[:, :, None]
    cloth(R, m, seams, True)


def cloth(R, m, bands=None, point=False):
    """A thin sheet over rows of points, seen and baked from both sides. bands: the second and third row's own material, or one for
    each row. point: the last row is a single point."""
    R = np.asarray(R, float); n, k = R.shape[0] - 1, R.shape[1] - 1; N = np.cross(np.gradient(R, axis=1), np.gradient(R, axis=0)); l = np.linalg.norm(N, axis=2); N[l < 1e-6] = N[l.shape[0] // 2, 0]; N /= np.maximum(1e-9, np.linalg.norm(N, axis=2))[:, :, None]
    for s in (1, -1):
        for i in range(n):
            mm = bands[i] if isinstance(bands, list) else bands if bands and i in (1, 2) else m
            for j in range(k):
                P, M_ = [R[i, j], R[i, j + 1], R[i + 1, j + 1], R[i + 1, j]], [N[i, j] * s, N[i, j + 1] * s, N[i + 1, j + 1] * s, N[i + 1, j] * s]
                if point and i == n - 1: P, M_ = P[:3], M_[:3]
                if np.cross(P[1] - P[0], P[2] - P[0]).dot(M_[0]) < 0: P, M_ = P[::-1], M_[::-1]
                face([p + e * .02 for p, e in zip(P, M_)], mm, N=M_)


# ------------------------------------------------------------------------------------------------ night light on the walls, and the file

WASH = np.array([(1, .62, .30), (1, .10, .42), (.08, .70, 1), (.42, .18, 1), (.10, 1, .55), (1, .34, .05), (.95, .90, .85), (1, .06, .05)], float); WASH_N = WASH / np.linalg.norm(WASH, axis=1)[:, None]
DULL = ('plaster', 'paint', 'concrete', 'stone', 'brick', 'wood', 'metal', 'fabric', 'tiles', 'deck', 'leaf', 'bark', 'skin', 'sand')


def wash(reach=5.0, gain=1.5):
    """How a model's own tubes and lamps light it after dark. Goes into the seed byte: colour number * 32 + strength (0..31)."""
    E, C, D0 = [], [], []
    for slot, k in (('neon', 1.0), ('lamp', 9.0), ('sign', .3)):
        b = BAG.get(slot)
        if not b: continue
        V, Nn, c = np.array(b['V'], float), np.array(b['N'], float), np.array(b['C'], float)
        for f in b['F']:
            P = V[list(f)]; A = .5 * (np.linalg.norm(np.cross(P[1] - P[0], P[2] - P[0])) + (np.linalg.norm(np.cross(P[2] - P[0], P[3] - P[0])) if len(P) > 3 else 0)); e = np.linalg.norm(np.roll(P, -1, 0) - P, axis=1); n = max(1, int(e.max() / .8)); i = int(np.argmax(e)); a, d = P[i], P[(i + 1) % len(P)]; m = P.mean(0) - (a + d) / 2
            for j in range(n): E.append(a + (d - a) * (j + .5) / n + m); C.append(c[f[0]] * A / n * k)
    if not E: return
    E, C = np.array(E), np.array(C)
    if len(E) > 2400: k = len(E) // 1200 + 1; E, C = E[::k], C[::k] * k
    for slot in DULL:
        b = BAG.get(slot)
        if not b: continue
        V, N = np.array(b['V'], float), np.array(b['N'], float); L = np.zeros((len(V), 3))
        for i in range(0, len(V), 2000):
            D = E[None] - V[i:i + 2000, None]; r2 = (D * D).sum(2); r = np.sqrt(r2) + 1e-6; c = np.clip((D * N[i:i + 2000, None]).sum(2) / r * .88 + .12, 0, 1); L[i:i + 2000] = (c / (r2 + .14) * np.clip(1 - r / reach, 0, 1) ** 1.4) @ C
        for f in b['F']:
            f = list(f); t = L[f].sum(0)
            if t.max() < 1e-4: continue
            h = int(np.argmax(WASH_N @ t)); g = np.round(np.sqrt(np.clip(L[f] @ WASH_N[h] * gain, 0, 1)) * 31)
            if g.max() < 1: continue
            for i, v in zip(f, g): b['S'][i] = (h * 32 + v + .01) / 255


def flush():
    if LV.now: wash()
    for slot, b in BAG.items():
        p = Part(b['V'], b['F'], slot, np.array(b['C']), N=np.array(b['N'], float)); p.UV = np.array(b['UV'], float); p.tint = np.array(b['T'], float); p.seed = np.array(b['S'], float); p.sway = np.array(b['W'], float)
        p.ao = .3 if slot in ('room', 'glass', 'fabric') else .74  # light also comes back from floors and white walls, which the baking does not know
    BAG.clear()


def bake(m, reach, ground=True, samples=48):
    """As in mapkit, but every corner looks out from a little way inside its faces, so that a wall whose four corners all sit in
    corners is not dark all over. The model itself, unmoved, is what blocks the sky."""
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    P, F = m['P'], m['F']; mid = P[F].mean(1); n = np.zeros(len(P)); c = np.zeros_like(P)
    for i in range(3): np.add.at(c, F[:, i], mid); np.add.at(n, F[:, i], 1)
    d = c / np.maximum(1, n)[:, None] - P; l = np.linalg.norm(d, axis=1); V = P + d * np.minimum(.55, .32 / np.maximum(1e-6, l))[:, None] + m['N'] * .006
    def mesh(name, V, F): me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], F.tolist()); me.update(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o, me
    ob, me = mesh('ao', V, F); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); at_ = me.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = at_
    mat = bpy.data.materials.new('m'); mat.use_nodes = True; me.materials.append(mat); mesh('self', P, F)
    if ground: r = 60; mesh('g', np.array([(-r, -.02, -r), (r, -.02, -r), (r, -.02, r), (-r, -.02, r)]), np.array([(0, 1, 2, 3)]))
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices()
    for v in pr.devices: v.use = v.type == 'METAL'
    sc.cycles.device = 'GPU'; sc.cycles.samples = samples; sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = reach; sc.render.bake.target = 'VERTEX_COLORS'
    bpy.context.view_layer.objects.active = ob; ob.select_set(True); bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    a = np.empty(len(P) * 4, np.float32); me.color_attributes['AO'].data.foreach_get('color', a); a = np.clip(a.reshape(-1, 4)[:, 0], 0, 1)
    return np.where(m['lit'], 1, 1 - (1 - a) * m['ao'])


mapkit.bake = bake


def model(name, leaf=False, reach=None):
    """Decorator: the function draws the model at LV.now."""
    def wrap(fn):
        def run(level):
            LV.now = level; BAG.clear(); TT[:] = [np.eye(4)]; r = fn();
            if r is False: BAG.clear(); return False
            flush()
            if COUNT and level == 2: print('   ', name, dict(sorted(COUNT.items(), key=lambda k: -k[1])[:14])); COUNT.clear()
        MODELS[name] = run
        if leaf: LEAVES.add(name)
        if reach: REACH[name] = reach
        return fn
    return wrap
