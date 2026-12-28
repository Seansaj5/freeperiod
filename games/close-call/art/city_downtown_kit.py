"""The building set for downtown: flat faces, walls, windows, shopfronts, balconies, roofs. Used by city_downtown*.py.

Everything goes through q() and bx() in the current frame. `with at(...)` moves the frame, `with wall(A, B)` stands it on a wall:
there x runs along the wall (0 .. L), y is up and z points out into the street. A ring is a list of (x, z) corners that starts at
the front left and goes round so that the street is always on the outside (rect, rrect, circle give them).
A stuff is made with M(kind, colour, tint, ao): what a face is made of, see KINDS in mapkit.py.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mapkit
from mapkit import *
from contextlib import contextmanager


class M:
    """What a face is made of. tint: how much of the copy's own colour it takes. ao: 0 = leave the baked corner shade out."""
    __slots__ = ('kind', 'col', 'tint', 'ao', 'sway')
    def __init__(s, kind, col, tint=0.0, ao=1.0, sway=0.0): s.kind, s.col, s.tint, s.ao, s.sway = kind, (lin(col) if isinstance(col, int) else np.asarray(col, float)), tint, ao, sway
    def dim(s, k): return M(s.kind, s.col * k, s.tint, s.ao, s.sway)
    def bare(s): return M(s.kind, s.col, s.tint, 0.0, s.sway)


# ---------------------------------------------------------------- collecting faces

F_ = []            # (slot, ao, P 4x3 or 3x3, N same, uv same x2, colour, tint, seed, sway)
T_ = [np.eye(4)]   # the frame we are in
SEED = [0.0]


def start(): F_.clear(); T_[:] = [np.eye(4)]; SEED[0] = 0.0


def finish():
    """Turn what was collected into Parts, one per material."""
    by = {}
    for f in F_: by.setdefault((f[0], f[1]), []).append(f)
    for (slot, ao), fs in by.items():
        P = np.concatenate([f[2] for f in fs]); N = np.concatenate([f[3] for f in fs]); UV = np.concatenate([f[4] for f in fs]); n = [len(f[2]) for f in fs]
        C = np.repeat(np.array([f[5] for f in fs]), n, 0); at_ = np.cumsum([0] + n[:-1])
        p = Part(P, [tuple(range(a, a + k)) for a, k in zip(at_, n)], slot, C, N=N, ao=ao); p.UV = UV
        for i, k in ((6, 'tint'), (7, 'seed')): setattr(p, k, np.repeat([f[i] for f in fs], n))
        p.sway = np.concatenate([np.broadcast_to(f[8], (k,)) for f, k in zip(fs, n)])
    F_.clear()


@contextmanager
def at(x=0, y=0, z=0, ry=0.0, s=1.0, rx=0.0, rz=0.0):
    k = np.eye(4); c, d = math.cos(ry), math.sin(ry); k[:3, :3] = [[c, 0, d], [0, 1, 0], [-d, 0, c]]
    if rx: a, b = math.cos(rx), math.sin(rx); k[:3, :3] = k[:3, :3] @ np.array([[1, 0, 0], [0, a, -b], [0, b, a]])
    if rz: a, b = math.cos(rz), math.sin(rz); k[:3, :3] = k[:3, :3] @ np.array([[a, -b, 0], [b, a, 0], [0, 0, 1]])
    k[:3, :3] = k[:3, :3] * (np.array(s, float) if hasattr(s, '__len__') else s); k[:3, 3] = (x, y, z); T_.append(T_[-1] @ k)
    try: yield
    finally: T_.pop()


@contextmanager
def wall(A, B, y=0.0, out=0.0):
    """Stand on the wall from A to B (as on a ring). Gives its length."""
    t = np.array([B[0] - A[0], B[1] - A[1]], float); L = float(np.hypot(*t)); t /= max(L, 1e-9); n = (-t[1], t[0]); k = np.eye(4)
    k[:3, 0] = (t[0], 0, t[1]); k[:3, 2] = (n[0], 0, n[1]); k[:3, 3] = (A[0] + n[0] * out, y, A[1] + n[1] * out); T_.append(T_[-1] @ k)
    try: yield L
    finally: T_.pop()


def walls(ring, y=0.0): return [(ring[i], ring[(i + 1) % len(ring)]) for i in range(len(ring))]


def poly(pts, m, uv=None, n=None, seed=None, sway=None):
    """A flat face, corners anticlockwise seen from the front. n: normals of your own (per corner, in this frame)."""
    T = T_[-1]; P = np.asarray(pts, float); W = P @ T[:3, :3].T + T[:3, 3]
    if np.linalg.det(T[:3, :3]) < 0: W = W[::-1]; uv = None if uv is None else uv[::-1]; n = None if n is None else (n[::-1] if np.ndim(n) == 2 else n)
    g = np.zeros(3)
    for i in range(1, len(W) - 1): g += np.cross(W[i] - W[0], W[i + 1] - W[0])
    if n is not None and np.ndim(n) == 1 and m.kind != 'leaf' and g @ (T[:3, :3] @ np.asarray(n, float)) < 0: W = W[::-1]; uv = None if uv is None else uv[::-1]  # one normal for the whole face says which way it looks
    if n is None:
        l = np.linalg.norm(g)
        if l < 1e-9: return
        N = np.broadcast_to(g / l, W.shape)
    else: N = np.broadcast_to(np.asarray(n, float), W.shape) @ np.linalg.inv(T[:3, :3]); N = N / np.maximum(1e-9, np.linalg.norm(N, axis=1))[:, None]
    F_.append((m.kind, m.ao, W, N, np.zeros((len(W), 2)) if uv is None else np.asarray(uv, float), m.col, m.tint, SEED[0] if seed is None else seed, m.sway if sway is None else sway))


def q(a, b, c, d, m, uv=None, n=None, seed=None, sway=None): poly((a, b, c, d), m, uv, n, seed, sway)
def sheet(x0, y0, x1, y1, z, m, uv=None, seed=None):
    """An upright rectangle facing +z."""
    poly(((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)), m, uv, seed=seed)


ROOM = M('room', 0x10181c, 0, 0.0)
ROOMD = M('room', 0x10181c, 0, 1.0)
def room(x0, y0, x1, y1, z, nu=1, nv=1, seed=None, shade=False):
    """Glass with nu x nv furnished rooms behind it."""
    k = int(abs(T_[-1][0, 3] * 3.1 + T_[-1][2, 3] * 1.7 + y0 + x0 * 1.31)) % 40  # rooms of different walls differ
    poly(((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)), ROOMD if shade else ROOM, ((k, k), (k + nu, k), (k + nu, k + nv), (k, k + nv)), seed=seed)


def bx(x0, x1, y0, y1, z0, z1, m, skip=''):
    """A box. skip: faces to leave out: l r (x), d u (y), b f (z)."""
    if x1 < x0: x0, x1 = x1, x0
    if y1 < y0: y0, y1 = y1, y0
    if z1 < z0: z0, z1 = z1, z0
    if 'f' not in skip: poly(((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)), m)
    if 'b' not in skip: poly(((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)), m)
    if 'r' not in skip: poly(((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)), m)
    if 'l' not in skip: poly(((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)), m)
    if 'u' not in skip: poly(((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)), m)
    if 'd' not in skip: poly(((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)), m)


def cb(x, y, z, w, h, d, m, skip=''): bx(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, m, skip)


def bar(a, b, w, h, m, caps=False):
    """A square bar from a to b, w wide, h high."""
    a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; l = np.linalg.norm(d)
    if l < 1e-6: return
    d /= l; up = np.array([0, 1.0, 0]) if abs(d[1]) < .95 else np.array([0, 0, 1.0]); s = np.cross(d, up); s /= np.linalg.norm(s); t = np.cross(s, d)
    K = [s * w / 2 + t * h / 2, -s * w / 2 + t * h / 2, -s * w / 2 - t * h / 2, s * w / 2 - t * h / 2]
    for i in range(4): p, r = K[i], K[(i + 1) % 4]; poly((a + p, b + p, b + r, a + r), m)
    if caps: poly([a + k for k in K], m); poly([b + k for k in K[::-1]], m)


def rod(a, b, r, m, n=6, r2=None, caps=False):
    """A round bar from a to b."""
    a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; l = np.linalg.norm(d); r2 = r if r2 is None else r2
    if l < 1e-6: return
    d /= l; up = np.array([0, 1.0, 0]) if abs(d[1]) < .95 else np.array([0, 0, 1.0]); s = np.cross(d, up); s /= np.linalg.norm(s); t = np.cross(s, d)
    D = [s * math.cos(i * TAU / n) + t * math.sin(i * TAU / n) for i in range(n)]
    for i in range(n): p, k = D[i], D[(i + 1) % n]; poly((a + p * r, a + k * r, b + k * r2, b + p * r2)[::-1], m, n=np.array([p, k, k, p])[::-1])
    if caps: poly([b + e * r2 for e in D], m); poly([a + e * r for e in D[::-1]], m)


def lathe_(x, z, prof, m, n=12, smooth_=True):
    """A turned shape: (radius, height) from the bottom up."""
    a = [i * TAU / n for i in range(n)]
    for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
        ny = r0 - r1; nr = y1 - y0
        for i in range(n):
            p, k = a[i], a[(i + 1) % n]; c0, s0, c1, s1 = math.cos(p), math.sin(p), math.cos(k), math.sin(k)
            V = [(x + r0 * c1, y0, z + r0 * s1), (x + r0 * c0, y0, z + r0 * s0), (x + r1 * c0, y1, z + r1 * s0), (x + r1 * c1, y1, z + r1 * s1)]
            if r0 < 1e-6: V = [V[0], V[2], V[3]]; nn = [(c1, 0, s1), (c0, 0, s0), (c1, 0, s1)]
            elif r1 < 1e-6: V = V[:3]; nn = [(c1, 0, s1), (c0, 0, s0), (c0, 0, s0)]
            else: nn = [(c1, 0, s1), (c0, 0, s0), (c0, 0, s0), (c1, 0, s1)]
            poly(V, m, n=np.array([(e[0] * nr, ny, e[2] * nr) for e in nn]) if smooth_ and abs(nr) > 1e-6 else None)


def ball(x, y, z, r, m, n=8, k=5, sy=1.0): lathe_(x, z, [(math.sin(i / k * PI) * r, y - math.cos(i / k * PI) * r * sy) for i in range(k + 1)], m, n)


# ---------------------------------------------------------------- rings

def rect(w, d, x=0, z=0): return [(x - w / 2, z + d / 2), (x + w / 2, z + d / 2), (x + w / 2, z - d / 2), (x - w / 2, z - d / 2)]
def rrect(w, d, r, n=4, x=0, z=0):
    out = []
    for cx, cz, a0 in ((-1, 1, PI), (1, 1, PI / 2), (1, -1, 0), (-1, -1, -PI / 2)):
        out += [(x + cx * (w / 2 - r) + r * math.cos(a0 - i / n * PI / 2), z + cz * (d / 2 - r) + r * math.sin(a0 - i / n * PI / 2)) for i in range(n + 1)]
    return out
def circle_(r, n=24, x=0, z=0, sx=1.0, sz=1.0, a0=PI): return [(x + math.cos(a0 - i * TAU / n) * r * sx, z + math.sin(a0 - i * TAU / n) * r * sz) for i in range(n)]
def turned(ring, a, x=0, z=0): c, s = math.cos(a), math.sin(a); return [(p[0] * c + p[1] * s + x, -p[0] * s + p[1] * c + z) for p in ring]
def moved(ring, x, z): return [(p[0] + x, p[1] + z) for p in ring]


def grow(ring, d):
    """The same outline d metres further out, corners kept sharp."""
    P = np.asarray(ring, float); n = len(P); out = []
    for i in range(n):
        a, b, c = P[i - 1], P[i], P[(i + 1) % n]; u = b - a; v = c - b; u /= max(1e-9, np.linalg.norm(u)); v /= max(1e-9, np.linalg.norm(v)); nu, nv = np.array([-u[1], u[0]]), np.array([-v[1], v[0]]); h = nu + nv; h = h / max(.35, 1 + nu @ nv); out.append(tuple(b + h * d))
    return out


def loft(A, y0, B, y1, m, soft=False, uv=None, seed=None):
    """Walls from ring A at y0 to ring B at y1. uv: (rooms round, rooms up) for glass."""
    n = len(A); P = np.asarray(A, float); nn = None
    if soft:
        nn = []
        for i in range(n): u = P[i] - P[i - 1]; v = P[(i + 1) % n] - P[i]; u = u / max(1e-9, np.linalg.norm(u)); v = v / max(1e-9, np.linalg.norm(v)); nn.append(((-u[1] - v[1]), (u[0] + v[0])))
    run = [0.0]
    for i in range(n): run.append(run[-1] + float(np.linalg.norm(P[(i + 1) % n] - P[i])))
    for i in range(n):
        j = (i + 1) % n; t = None
        if uv: a, b = run[i] / run[-1] * uv[0], run[i + 1] / run[-1] * uv[0]; t = ((a, 3), (b, 3), (b, 3 + uv[1]), (a, 3 + uv[1]))
        lean = None if nn is None else [(nn[k][0], 0, nn[k][1]) for k in (i, j, j, i)]
        poly(((A[i][0], y0, A[i][1]), (A[j][0], y0, A[j][1]), (B[j][0], y1, B[j][1]), (B[i][0], y1, B[i][1])), m, t, lean, seed)


def cap(ring, y, m, up=True): poly([(p[0], y, p[1]) for p in (ring if up else ring[::-1])], m)
def slab(ring, y0, y1, m, up=True, down=True, soft=False):
    loft(ring, y0, ring, y1, m, soft)
    if up: cap(ring, y1, m)
    if down: cap(ring, y0, m, False)


def cornice(ring, y, prof, m):
    """A moulding round a building: prof is [(out, up)] from the wall up and back to it."""
    R = [(grow(ring, o), y + u) for o, u in prof]
    for (a, y0), (b, y1) in zip(R, R[1:]): loft(a, y0, b, y1, m)


def curb(ring, y, h, t, m, cop=None):
    """A parapet: outside, inside and a coping."""
    I = grow(ring, -t); loft(ring, y, ring, y + h, m); loft([p for p in I[::-1]], y, [p for p in I[::-1]], y + h, m); c = cop or m
    O, J = grow(ring, .06 if cop else 0), grow(ring, -t - (.06 if cop else 0))
    if cop: loft(O, y + h, O, y + h + .12, c); loft(J[::-1], y + h, J[::-1], y + h + .12, c); y += .12
    for i in range(len(ring)): j = (i + 1) % len(ring); poly(((O[i][0], y + h, O[i][1]), (O[j][0], y + h, O[j][1]), (J[j][0], y + h, J[j][1]), (J[i][0], y + h, J[i][1])), c)


# ---------------------------------------------------------------- windows (in a wall frame, L long)

def curtain(L, y0, n, fh, bay, lv, sp, mu, band=1.0, fin=0.0, fw=.07, every=1, inset=0.0):
    """A glass wall: n floors of fh, panes `bay` wide, sp = the strip that hides each floor, mu = the uprights; fin: how far they stand out.
    From afar strips and glass lie side by side, never one behind the other: far away the picture has no depth to tell them apart."""
    nb = max(1, round(L / bay)); H = n * fh; sp, mu = sp.bare(), mu.bare(); lo, hi = band * .35, band * .65
    if lv < 2: striped(L, y0, n, fh, nb, lv, sp, lo, hi, -inset)
    else:
        room(0, y0, L, y0 + H, -inset, nb, n)
        for j in range(0, n + 1): bx(0, L, max(y0, y0 + j * fh - lo), min(y0 + H, y0 + j * fh + hi), -inset, .045, sp, 'blr')
    if lv == 0: return
    if fin > 0 or lv == 2:
        w = fw if lv == 2 else fw * 1.5; e = every if lv == 2 else every * (2 if fw < .15 and every < 2 else 1)
        for i in range(0, nb + 1, e): x = min(L - w / 2, max(w / 2, i * L / nb)); bx(x - w / 2, x + w / 2, y0, y0 + H, -inset, max(.09, fin), mu, 'bdu')


def striped(L, y0, n, fh, nb, lv, sp, lo, hi, z=0.0):
    """Floors as strips of wall and glass in one plane."""
    st = 1 if lv else 2 if n > 9 else 1; H = n * fh; k = int(abs(T_[-1][0, 3] * 3.1 + T_[-1][2, 3] * 1.7 + y0)) % 40; c = max(1, round(nb / st))
    for i, j in enumerate(range(0, n + 1, st)):
        a, b = max(y0, y0 + j * fh - lo * st), min(y0 + H, y0 + j * fh + hi * st); sheet(0, a, L, b, z, sp)
        if j < n: t = min(y0 + H, y0 + (j + st) * fh - lo * st); sheet(0, b, L, t, z, ROOM, ((k, k + i), (k + c, k + i), (k + c, k + i + 1), (k, k + i + 1)))


def relief(L, y0, n, fh, bay, lv, m, fr=None, sill=.9, head=.5, pier=.9, deep=.22, bands=None, proud=.0, edge=None):
    """A wall with openings: one sheet of glass set back `deep`, bands and piers in front of it. sill, head: wall below and above each window."""
    nb = max(1, round(L / bay)); H = n * fh; b = bands or m; e = pier if edge is None else edge
    if lv == 0:
        striped(L, y0, n, fh, nb, 0, b, head, sill)
        if n <= 9: [sheet(max(0, i * L / nb - pier / 2), y0, min(L, i * L / nb + pier / 2), y0 + H, .25, m) for i in range(0, nb + 1, 1 if nb < 9 else 2)]
        return
    dp = deep if lv == 2 else max(deep, .3); room(0, y0, L, y0 + H, -dp, nb, n, shade=n < 5)
    for j in range(n + 1): bx(0, L, (y0 + j * fh - head if j else y0), (y0 + j * fh + sill if j < n else y0 + H), -dp, proud, b, 'blr' if lv == 2 else 'blru')
    for i in range(nb + 1):
        x = i * L / nb; w0 = 0 if i == 0 else e / 2 + .02 if i == nb else pier / 2; w1 = 0 if i == nb else e / 2 + .02 if i == 0 else pier / 2
        bx(x - w0, x + w1, y0, y0 + H, -dp, proud - (.012 if lv == 2 else .07), m, 'bdu' + ('l' if i == 0 else '') + ('r' if i == nb else ''))
    if lv == 2 and fr is not None:
        for i in range(nb): x = (i + .5) * L / nb; bx(x - .03, x + .03, y0, y0 + H, -dp, -dp + .06, fr, 'bdu')
        for j in range(min(n, 14)):
            bx(0, L, y0 + j * fh + sill, y0 + j * fh + sill + .06, -dp, -dp + .07, fr, 'blrd'); bx(0, L, y0 + (j + 1) * fh - head - .06, y0 + (j + 1) * fh - head, -dp, -dp + .07, fr, 'blru')
            for i in range(nb if j < 8 else 0): x0, x1 = i * L / nb + pier / 2, (i + 1) * L / nb - pier / 2; bx(x0 - .06, x1 + .06, y0 + j * fh + sill - .10, y0 + j * fh + sill, 0, .09 + proud, b, 'b')


def rounds(A, y0, n, fh, lv, m, lo, hi, nu, soft=True, glow=None, st0=2):
    """The same strips round a curved tower."""
    st = 1 if lv else st0
    for i, j in enumerate(range(0, n + 1, st)):
        y = y0 + j * fh; loft(A, y - lo * st, A, y + hi * st, m, soft)
        if glow and j: loft(grow(A, .3), y - lo * .4 * st, grow(A, .3), y + hi * .2 * st, glow, soft)
        if j < n: loft(A, y + hi * st, A, y0 + min(n, j + st) * fh - lo * st, ROOM, soft, (nu if lv else nu / 2.5, 1), seed=(i * .37) % 1)


def rail(pts, y, m, lv, h=1.07, glass=None, closed=True, posts=1.5):
    """A balustrade along points (x, z). glass: panels of this stuff instead of pickets."""
    P = [np.array(p, float) for p in pts]; n = len(P)
    for i in range(n if closed else n - 1):
        a, b = P[i], P[(i + 1) % n]; l = float(np.linalg.norm(b - a))
        if l < .02: continue
        with wall(a, b, y):
            if glass is not None: sheet(0, .08, l, h - .02, 0, glass)
            if lv == 2 or glass is None: bx(0, l, h - .05, h, -.03, .03, m, 'lr' if glass is None else 'blr')
            if lv == 2 and glass is None:
                k = max(1, round(l / posts))
                for j in range(k): x = j * l / k; bx(x - .025, x + .025, 0, h - .05, -.025, .025, m, 'ud')
                bx(0, l, .10, .14, -.02, .02, m, 'lr')
                for j in range(int(l / .16)): x = (j + .5) * .16; sheet(x - .011, .14, x + .011, h - .05, 0, m)
            elif lv == 1 and glass is None: sheet(0, .12, l, .2, 0, m); sheet(0, .5, l, .58, 0, m)


# ---------------------------------------------------------------- stuff that is used all over

WHITE, CREAM, GREY, DARK, STEEL = M('plaster', 0xf1ede6), M('plaster', 0xe9dcc6), M('concrete', 0xb4b0a8), M('metal', 0x2a2d33), M('metal', 0xa9adb2)
WPAINT, BLACK, CHROME_, RED = M('paint', 0xeeeae2), M('paint', 0x15171b), M('chrome', 0xdfe3e6), M('neon', 0xff2a1e)
ROOF, PAVE, STONE_, GRAN = M('concrete', 0xa7a39b), M('stone', 0xb9b0a4), M('stone', 0xd2c6b4), M('stone', 0x6d625c)
WARM, COOL, PINK, CYAN, VIOLET = M('lamp', 0xffd9a0), M('lamp', 0xdfeaff), M('neon', 0xff3fa0), M('neon', 0x2fd8f0), M('neon', 0x8a4dff)
WATER, DECK_, PALE = M('pool', 0x3fc4cc), M('deck', 0x9c7a58), M('glass', 0xb9d2d2, 0, 0)
LEAF_ = [M('leaf', c, sway=.12) for c in (0x3f6a28, 0x4f7a2e, 0x5d8834, 0x36602a)]
BARK_, SOIL = M('bark', 0x8d7c66), M('sand', 0x4a3a2c)
GLASSES = dict(blue=0x3f6f9c, teal=0x3c8288, green=0x4f8468, bronze=0x7a5c3e, smoke=0x474d58, gold=0xa8874a, rose=0x9a6a68, ice=0x9cb8c4)
def tinted(name): return M('glass', GLASSES[name], 0, 0)


def fan(x, y, z, r, m=STEEL, lv=2): lathe_(x, z, [(r, y), (r, y + .5), (r * .86, y + .5), (r * .86, y + .2)], m, 12 if lv == 2 else 6); poly([(x + math.cos(a) * r * .86, y + .2, z - math.sin(a) * r * .86) for a in np.linspace(0, TAU, 9)[:-1]], DARK)


def hvac(R, x, y, z, lv, k=1.0):
    """An air handler on a roof kerb."""
    w, d, h = R.uniform(1.8, 3.4) * k, R.uniform(1.4, 2.2) * k, R.uniform(1.0, 1.7) * k; m = M('metal', R.choice((0xb9bcbf, 0xa3a8ab, 0xc9c6bd)))
    if lv < 2: cb(x, y, z, w, h + .2, d, m, 'd'); return
    cb(x, y, z, w - .2, .22, d - .2, GREY, 'du'); cb(x, y + .22, z, w, h, d, m); fan(x - w * .22, y + h + .22, z, min(w, d) * .28)
    for i in range(6): bx(x - w / 2 + .15, x + w / 2 - .15, y + .4 + i * (h - .4) / 6, y + .46 + i * (h - .4) / 6, z + d / 2, z + d / 2 + .05, DARK, 'blr')
    cb(x + w / 2 + .5, y + .15, z, 1.0, .5, .5, STEEL)


def plant_room(w, d, h, y, lv, m, x=0, z=0, style=0):
    """The machine floor on top: a box with louvres, fans above it."""
    R = rect(w, d, x, z); loft(R, y, R, y + h, m); cap(R, y + h, ROOF)
    if lv == 0: return
    for A, B in walls(R):
        with wall(A, B, y) as L:
            k = max(1, round(L / 5))
            for i in range(k):
                a, b = i * L / k + .5, (i + 1) * L / k - .5; sheet(a, .6, b, h - .7, .02, DARK)
                if lv == 2:
                    for j in range(int((h - 1.3) / .32)): v = .7 + j * .32; q((a, v, .14), (b, v, .14), (b, v + .2, .03), (a, v + .2, .03), m)
    for i in range(3 if w > 9 else 1): fan(x + (i - (1 if w > 9 else 0)) * w / 3.4, y + h, z, min(w / 8, d / 4, 1.9), STEEL, lv)


def mast(x, y, z, h, lv, r=.28, red=True):
    rod((x, y, z), (x, y + h * .55, z), r, STEEL, 6 if lv == 2 else 4, r * .6); rod((x, y + h * .55, z), (x, y + h, z), r * .5, STEEL, 5 if lv == 2 else 3, r * .12)
    if red: cb(x, y + h * .55, z, .5, .35, .5, RED); cb(x, y + h, z, .3, .4, .3, RED)


def helipad(x, y, z, r, lv):
    n = 24 if lv == 2 else 12; R = circle_(r, n, x, z); slab(R, y - .35, y, GREY, soft=True); loft(grow(R, -.5), y + .02, grow(R, -.9), y + .02, M('paint', 0xf2c230))
    for a, b, c, d in ((-.32, -.18, -.5, .5), (.18, .32, -.5, .5), (-.2, .2, -.08, .08)): q((x + a * r, y + .03, z + d * r), (x + b * r, y + .03, z + d * r), (x + b * r, y + .03, z + c * r), (x + a * r, y + .03, z + c * r), M('paint', 0xf4f2ec))
    if lv:
        for i in range(0, n, 2 if lv == 2 else 3): cb(*(R[i][0], y, R[i][1]), .22, .18, .22, M('neon', 0x4dff9a))
        for i in range(8): a = i * TAU / 8; bar((x + math.cos(a) * r * .5, y - 3.2, z + math.sin(a) * r * .5), (x + math.cos(a) * r * .92, y - .35, z + math.sin(a) * r * .92), .25, .3, STEEL)


_stock = {}
def stock(key, make, x, y, z):
    """Leaves come from a small stock of ready-made plants: copies of one plant pack far smaller than plants that all differ."""
    if key not in _stock: n = len(F_); T_.append(np.eye(4)); s0 = SEED[0]; make(rnd(sum(map(ord, str(key))))); T_.pop(); _stock[key] = F_[n:]; del F_[n:]
    T = T_[-1]; Q = T[:3, :3]; o = Q @ np.array([x, y, z]) + T[:3, 3]
    for f in _stock[key]: F_.append((f[0], f[1], f[2] @ Q.T + o, f[3] @ Q.T, *f[4:]))


def crown_leaves(x, y, z, r, lv, R, m=None, dense_=1.0, sy=.8):
    """A bush or a tree crown: loose leaves whose light follows the round shape."""
    r = max(.25, round(r * 4) / 4); sy = max(.3, round(sy * 5) / 5); hue = None if m is None else tuple(np.round(m.col, 3)); v = R.randrange(3)
    def make(R):
        n = int({2: 40, 1: 11, 0: 5}[lv] * dense_); s = r * {2: .46, 1: .95, 0: 1.3}[lv]
        for i in range(n):
            a = i * 2.39996 + v; h = 1 - 1.7 * (i + .5) / n; c = math.sqrt(max(0, 1 - h * h)); d = np.array([math.cos(a) * c, h, math.sin(a) * c]) * R.uniform(.72, 1.0); p = d * np.array([r, r * sy, r])
            t = np.array([-math.sin(a), R.uniform(-.4, .4), math.cos(a)]); t /= np.linalg.norm(t); b = np.cross(d / np.linalg.norm(d), t) + np.array([0, .5, 0]); b /= np.linalg.norm(b); g = (m or LEAF_[R.randrange(4)]); g = M('leaf', g.col * R.uniform(.8, 1.2) * (.72 + .28 * (h + 1) / 2), g.tint, 0, .12)
            poly((p - t * s - b * s * .3, p + b * s * -.8, p + t * s - b * s * .2, p + b * s * .9), g, n=np.array([d + np.array([0, .25, 0])]))
    stock(('bush', lv, r, sy, v, hue, dense_), make, x, y, z)


def palm(x, y, z, h, lv, R, r=2.4):
    """A small feather palm for roofs, decks and yards."""
    h = round(h * 2) / 2; v = R.randrange(2)
    def make(R):
        n = {2: 11, 1: 8, 0: 5}[lv]; rod((0, 0, 0), (0, h, 0), .17, BARK_, {2: 7, 1: 4, 0: 3}[lv], .11); seg = {2: 5, 1: 3, 0: 2}[lv]; t0 = R.uniform(0, 6)
        for i in range(n):
            a = t0 + i * 2.39996; up = 1.0 - 1.15 * i / n; pr = None; c, s = math.cos(a), math.sin(a); g = LEAF_[i % 4]; g = M('leaf', g.col * R.uniform(.85, 1.25), 0, 0)
            for k in range(seg + 1):
                t = k / seg; rr = r * (t * (1 - .12 * t)); hy = h + r * (up * .75 * t - (.5 + .5 * (1 - up)) * t * t * .95); w = r * .16 * math.sin(PI * min(1, .12 + t * .9)) + .02
                row = [(c * rr - s * w, hy - w * .55, s * rr + c * w), (c * rr, hy, s * rr), (c * rr + s * w, hy - w * .55, s * rr - c * w)]
                if pr:
                    nn = (c * .35, .9, s * .35); sw = [(t - 1 / seg) * .6, t * .6, t * .6, (t - 1 / seg) * .6]
                    q(pr[1], row[1], row[0], pr[0], g, n=nn, sway=sw); q(pr[2], row[2], row[1], pr[1], g, n=nn, sway=sw)
                pr = row
    stock(('palm', lv, h, r, v), make, x, y, z)


def tree(x, y, z, h, r, lv, R):
    rod((x, y, z), (x, y + h * .62, z), .16 + h * .012, BARK_, 6 if lv == 2 else 3, .1)
    for i in range(3 if lv else 1): a = i * 2.1 + R.uniform(0, 6); k = 0 if i == 0 else r * .5; crown_leaves(x + math.cos(a) * k, y + h * (.72 if i else .8), z + math.sin(a) * k, r * (.8 if i else 1.0), lv, R)


def planting(x0, x1, y, z, d, lv, R, h=.55, tall=False):
    """A bed full of plants, d deep."""
    k = max(1, int((x1 - x0) / ({2: .8, 1: 1.7, 0: 5}[lv])))
    for i in range(k):
        x = x0 + (i + .5) * (x1 - x0) / k; c = R.random(); m = M('leaf', R.choice((0xb8447a, 0xd8622e, 0xc9a038)), 0, 0, .1) if c < .16 and lv else None; crown_leaves(x, y + h * .45, z + R.uniform(-.2, .2) * d, max(d * .6, (x1 - x0) / k * .62), lv, R, m, .55, h / max(.3, d))
        if tall and i % 4 == 1: palm(x, y, z, R.uniform(2.6, 4.4), lv, R, 1.8)


def awning(x0, x1, y, m, lv, out=1.5, drop=.65):
    """A sloping cloth awning on a wall."""
    q((x0, y - drop, out), (x1, y - drop, out), (x1, y, .02), (x0, y, .02), m); sheet(x0, y - drop - .24, x1, y - drop, out, m)
    if lv == 2: poly(((x1, y - drop, out), (x1, y - drop, .02), (x1, y, .02)), m); poly(((x0, y - drop, .02), (x0, y - drop, out), (x0, y, .02)), m); bar((x0, y - drop, out), (x0, y - drop, 0), .04, .04, DARK); bar((x1, y - drop, out), (x1, y - drop, 0), .04, .04, DARK)


SHOPC = [M('fabric', c) for c in (0xc9524a, 0x2f8f8a, 0xe3c14e, 0x33567f, 0xd98a5a, 0x6b8f4e, 0xe9e2d2, 0x8a5a86)]


def goods(x0, x1, y, z, R, lv):
    """Things in a shop window: dressed dummies, plants, crates, lamps."""
    if lv < 2: return
    k = R.randrange(4); n = max(1, int((x1 - x0) / .85))
    for i in range(n):
        x = x0 + (i + .5) * (x1 - x0) / n; c = M('fabric', R.choice((0xe85d75, 0x2fb7a4, 0xf2c14e, 0x3a4a8c, 0xf4efe6, 0x20232a)))
        if k == 0: rod((x, y, z), (x, y + .8, z), .07, DARK, 5); lathe_(x, z, [(.12, y + .75), (.17, y + 1.0), (.13, y + 1.2), (.2, y + 1.45), (.06, y + 1.52), (.09, y + 1.66), (.08, y + 1.78), (0, y + 1.84)], c, 7)
        elif k == 1: cb(x, y, z, .5, .45 + .3 * (i % 2), .36, M('wood', 0xa27a4e)); crown_leaves(x, y + .75 + .3 * (i % 2), z, .28, 2, R, None, .4)
        elif k == 2:
            for j in range(3): cb(x, y + .1 + j * .55, z, .7, .04, .3, M('wood', 0xc6a274)); [cb(x - .25 + u * .17, y + .14 + j * .55, z, .11, R.uniform(.15, .32), .11, M('paint', R.choice((0xe85d75, 0x2fb7a4, 0xf2c14e, 0xf4efe6, 0x5a7fd0)))) for u in range(4)]
        else: cb(x, y, z, .6, .5, .4, M('paint', 0xf0ece4)); lathe_(x, z, [(.05, y + .5), (.16, y + .66), (.18, y + .85), (.05, y + 1.05), (.07, y + 1.15)], c, 8)


DISPLAY = (0xf3dcb4, 0xefe3cd, 0xe9c9b4, 0xcfe0dc, 0xf0d6a0, 0xd9cfe2)


def shopfront(L, h, lv, R, bay=4.6, m=STONE_, fr=DARK, hood=None, lit=None, deep=.7, y=0.0, doors=True, plinth=.45, sign_=True):
    """Shops at street level: stone piers, a display window with things in it, a lit room behind, doors, fascia and awnings."""
    nb = max(1, round(L / bay)); top = h - .95
    if lv == 0: room(0, y, L, y + top, 0, nb, 1); sheet(0, y + top, L, y + h, 0, m); return
    for i in range(nb):
        a, b = i * L / nb + .32, (i + 1) * L / nb - .32; door = doors and (i % 3 == 1 or nb < 3 and i == 0); d = -deep
        room(a, y + (0 if door else plinth), b, y + top, d, 1, 1, seed=R.random(), shade=True); q((a, y + top, 0), (b, y + top, 0), (b, y + top, d), (a, y + top, d), m); q((a, y, 0), (a, y, d), (a, y + top, d), (a, y + top, 0), m); q((b, y, d), (b, y, 0), (b, y + top, 0), (b, y + top, d), m)
        for u in ((a + .04, b - .04) if lv == 1 else (a + .04, (a + b) / 2, b - .04)): bx(u - .04, u + .04, y, y + top, d, -.04 if not door else d + .08, fr, 'bdu')
        bx(a, b, y + 2.7, y + 2.78, d, d + .09, fr, 'blr')
        if door:
            q((a, y + .03, 0), (b, y + .03, 0), (b, y + .03, d), (a, y + .03, d), GRAN)
            if lv == 2:
                c = (a + b) / 2
                for s in (-1, 1): bx(c + s * .06 - .02, c + s * .06 + .02, y + .9, y + 1.5, d + .05, d + .12, CHROME_); bx(c + s * 1.0 - .04, c + s * 1.0 + .04, y, y + 2.7, d, d + .08, fr, 'bdu')
        else:
            bx(a, b, y, y + plinth, d, -.02, m if i % 2 else GRAN, 'blr')
            if R.random() < .78: sheet(a + .12, y + plinth + .04, b - .12, y + min(top - .5, plinth + R.uniform(1.75, 2.3)), d + .05, M('sign', R.choice(DISPLAY)))  # the lit back of the display
            if lv == 2: goods(a + .25, b - .25, y + plinth, d * .5, R, lv)
        if lv == 2: bx(a, b, y + top - .1, y + top - .04, d + .1, d + .35, lit or WARM, 'u')
        if hood is not None and R.random() < hood: awning(a - .1, b + .1, y + top + .35, R.choice(SHOPC), lv, R.uniform(1.2, 1.9))
    for i in range(nb + 1):
        x = i * L / nb; w0 = 0 if i == 0 else .32; w1 = 0 if i == nb else .32; bx(x - w0, x + w1, y, y + top, -.02, 0, m, 'bdulr')
        if lv == 2: bx(x - w0, x + w1, y, y + .6, 0, .06, GRAN, 'bd')
    bx(0, L, y + top, y + h, -.02, 0, m, 'bdulr'); bx(0, L, y + h - .22, y + h, 0, .22, m, 'b')
    if sign_ and lv == 2:
        for i in range(nb):
            if R.random() < .55: x = (i + .5) * L / nb; bx(x - 1.3, x + 1.3, y + top + .16, y + top + .62, .02, .16, M('sign', R.choice((0xe9425f, 0x25b8b0, 0xf0b93a, 0xf3ede1, 0x3f6fd8, 0xef7d3c))), 'b')


def garage(L, y0, n, fh, lv, R, style, m, a=None, wave=0.0):
    """Parking floors behind a screen. style: fins, louvre, panels, green."""
    H = n * fh; b = m.bare(); a = a or m
    if lv == 0:
        for j in range(n): sheet(0, y0 + j * fh, L, y0 + (j + .72) * fh, 0, M(a.kind, a.col * (.9 if style == 'fins' else 1), a.tint, 0) if style != 'green' else b); sheet(0, y0 + (j + .72) * fh, L, y0 + (j + 1) * fh, 0, LEAF_[1].bare() if style == 'green' else M('paint', 0x3a3d42, 0, 0))
        return
    sheet(0, y0, L, y0 + H, -.9, M('paint', 0x33363a, 0, 0))
    for j in range(n + 1): bx(0, L, y0 + j * fh - .25, y0 + j * fh + .15, -.9, -.12, b, 'blr' if lv else 'blrud')
    if lv:
        for j in range(n): sheet(1, y0 + j * fh + fh - .55, L - 1, y0 + j * fh + fh - .47, -.8, COOL)
    if style == 'plain': return
    if L > 16 and style != 'green':
        for i in range(1, round(L / 10.5)): x = i * L / round(L / 10.5); bx(x - .45, x + .45, y0 - .2, y0 + H, -.1, .62 + (wave * .5 if style == 'fins' else 0), b, 'bd')
    if style == 'fins':
        k = int(L / {2: .62, 1: 1.3, 0: 4}[lv]); w = {2: .07, 1: .14, 0: .5}[lv]
        for i in range(k + 1): x = i * L / k; e = .45 + wave * (.5 + .5 * math.sin(x * .42)); bx(max(0, x - w), min(L, x + w), y0 - .2, y0 + H + .5, -.1, e, a, 'b' if lv else 'bud')
    elif style == 'louvre':
        k = int(H / {2: .5, 1: 1.0, 0: 3}[lv])
        for i in range(k): v = y0 + i * H / k; q((0, v, .28), (L, v, .28), (L, v + H / k * .72, 0), (0, v + H / k * .72, 0), a)
        if lv:
            for i in range(int(L / 6) + 1): x = min(L - .1, max(.1, i * L / int(max(1, L / 6)))); bx(x - .08, x + .08, y0, y0 + H, -.1, .34, STEEL, 'bdu')
    elif style == 'panels':
        w, h = (1.5, fh / 2) if lv == 2 else (3.0, fh) if lv == 1 else (6.0, fh * 2)
        for i in range(max(1, int(L / w))):
            for j in range(max(1, int(H / h))):
                if R.random() < .07 and lv == 2: continue
                x = i * L / max(1, int(L / w)); v = y0 + j * h; t = R.uniform(-.13, .13); c = M(a.kind, a.col * R.uniform(.72, 1.12), a.tint, 0); q((x + .05, v + .05, .16 + t), (x + L / max(1, int(L / w)) - .05, v + .05, .16 - t), (x + L / max(1, int(L / w)) - .05, v + h - .05, .16 - t), (x + .05, v + h - .05, .16 + t), c)
    elif style == 'green':
        for j in range(n):
            bx(0, L, y0 + j * fh - .3, y0 + j * fh + .75, -.05, .55, m, 'b' if lv else 'bud')
            if lv: planting(.3, L - .3, y0 + j * fh + .7, .3, .55, lv, R, .7)


def lobby(L, h, lv, m, fr=DARK, y=0.0, warm_=True):
    """A tall glass entrance hall: stone frame, slim uprights, revolving door."""
    nb = max(2, round(L / 2.4)); room(0, y, L, y + h, -.5, nb / 2, 1, shade=True)
    if lv == 0: return
    for i in range(nb + 1): x = min(L - .06, max(.06, i * L / nb)); bx(x - .06, x + .06, y, y + h, -.5, -.18, fr, 'bdu')
    for v in (2.8, h * .72): bx(0, L, y + v, y + v + .09, -.5, -.3, fr, 'blr')
    if lv == 2 and warm_: bx(0, L, y + h - .18, y + h - .06, -.45, -.12, WARM, 'u')
    if lv == 2: rod((L / 2, y, .15), (L / 2, y + 2.7, .15), 1.15, tinted('smoke'), 14); lathe_(L / 2, .15, [(1.22, y + 2.7), (1.22, y + 3.0), (0, y + 3.02)], fr, 14)


def canopy(x0, x1, y, out, lv, m=DARK, light=WARM, t=.35, posts=False):
    bx(x0, x1, y, y + t, 0, out, m, 'b')
    if lv: q((x0 + .2, y - .01, out - .2), (x0 + .2, y - .01, .2), (x1 - .2, y - .01, .2), (x1 - .2, y - .01, out - .2), M('wood', 0x9a6d40)); bx(x0 - .02, x1 + .02, y + .08, y + .2, out, out + .03, light, 'b')
    if lv == 2:
        for i in range(max(1, int((x1 - x0) / 2.2))): x = x0 + (i + .5) * 2.2; cb(x, y - .05, out * .55, .3, .05, .3, light, 'u')
    if posts:
        for x in (x0 + .4, x1 - .4): rod((x, 0, out - .4), (x, y, out - .4), .16, CHROME_ if lv == 2 else STEEL, 10 if lv == 2 else 5)


# ---------------------------------------------------------------- corner shade, sampled a little inside each face

def bake(m, reach, ground=True, samples=48):
    """Like mapkit.bake, but looks from points moved in from the corners: corners of walls are often buried in the next wall."""
    want = (m['ao'] > 0) & ~m['lit']
    if not want.any(): return np.ones(len(m['P']))
    F, P, N = m['F'], m['P'], m['N']; cen = P[F].mean(1); tot, cnt = np.zeros_like(P), np.zeros(len(P))
    for i in range(3): np.add.at(tot, F[:, i], cen); np.add.at(cnt, F[:, i], 1)
    d = tot / np.maximum(1, cnt)[:, None] - P; l = np.linalg.norm(d, axis=1)[:, None]; S = P + d / np.maximum(l, 1e-6) * np.minimum(l * .35, .4) + N * .012
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    def make(name, V, G): me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], G.tolist()); me.update(); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); return me, ob
    make('solid', P, F); keep = F[want[F].any(1)]; me, ob = make('ao', S, keep); me.polygons.foreach_set('use_smooth', [True] * len(keep))
    try: me.normals_split_custom_set_from_vertices(N.tolist())
    except Exception: pass
    a = me.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = a; mt = bpy.data.materials.new('m'); mt.use_nodes = True; me.materials.append(mt)
    if ground: r = 90; make('g', np.array([(-r, -.02, -r), (r, -.02, -r), (r, -.02, r), (-r, -.02, r)], float), np.array([(0, 1, 2, 3)]))
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices()
    for v in pr.devices: v.use = v.type == 'METAL'
    sc.cycles.device = 'GPU'; sc.cycles.samples = 32; sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = reach; sc.render.bake.target = 'VERTEX_COLORS'
    bpy.ops.object.select_all(action='DESELECT') if bpy.context.view_layer.objects.active else None
    bpy.context.view_layer.objects.active = ob; ob.select_set(True); bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    o = np.empty(len(P) * 4, np.float32); a = me.color_attributes['AO']; a.data.foreach_get('color', o); v = np.clip(o.reshape(-1, 4)[:, 0] * 1.04, 0, 1); v = np.where(np.isin(np.arange(len(P)), keep), v, 1)
    return np.where(want, 1 - (1 - v) * m['ao'], 1)


mapkit.bake = bake


def model(fn):
    """A model function: gets the level and a seeded random source."""
    def run(level):
        start(); R = rnd(sum(map(ord, fn.__name__)) * 7); r = fn(level, R)
        if r is False: return False
        finish()
    run.__name__ = fn.__name__; return run
