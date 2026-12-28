"""Building blocks for the models of Miami Beach (city_beach.py): walls that follow a plan with round corners, windows cut into them,
ledges, railings, roofs, and letters bent from neon tube. See mapkit.py for what a model is.

A Wall is a line on the plan (x, z) with the outside on its left hand side as you look from above with z up the page: front from -x to
+x, then round by the right. Everything on it is placed by (u, y, d): metres along the line, height, metres out from the wall.
LV.now is the level being built (2 close up, 1 across the street, 0 far away); the helpers here leave out what does not show."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mapkit import *

class LV: now = 2
BAG = {}                                   # faces by material, made into Parts by flush()
_lin = {}
def L_(c):
    if not isinstance(c, int): return tuple(c)
    if c not in _lin: _lin[c] = tuple(lin(c))
    return _lin[c]
UP = (0, 1, 0)


def face(P, slot, col, N=None, uv=None, tint=0.0, seed=0.0, sway=0.0):
    """3 or 4 corners, anticlockwise from the front. N: a normal for all or one each (left out: the flat one)."""
    if slot == 'room' and LV.now == 0: tint = 1.0  # a whole wall of windows in one face: js/kits/beach-build.js draws the frames
    b = BAG.setdefault(slot, dict(V=[], N=[], C=[], UV=[], T=[], S=[], W=[], F=[])); k = len(b['V']); n = len(P)
    if N is None:
        a, q, c = np.asarray(P[0], float), np.asarray(P[1], float), np.asarray(P[2], float); m = np.cross(q - a, c - a); l = np.linalg.norm(m)
        if l < 1e-9 and n == 4: m = np.cross(c - a, np.asarray(P[3], float) - a); l = np.linalg.norm(m)
        if l < 1e-9: return
        N = [tuple(m / l)] * n
    elif not hasattr(N[0], '__len__'): N = [N] * n
    b['V'] += [tuple(p) for p in P]; b['N'] += [tuple(q) for q in N]; b['C'] += [L_(col)] * n; b['UV'] += list(uv) if uv is not None else [(0.0, 0.0)] * n
    b['T'] += [tint] * n; b['S'] += [seed] * n; b['W'] += [sway] * n; b['F'].append(tuple(range(k, k + n)))


WASH = np.array([(1, .62, .30), (1, .10, .42), (.08, .70, 1), (.42, .18, 1), (.10, 1, .55), (1, .34, .05), (.95, .90, .85), (1, .06, .05)], float); WASH_N = WASH / np.linalg.norm(WASH, axis=1)[:, None]
DULL = ('plaster', 'paint', 'concrete', 'stone', 'brick', 'wood', 'metal', 'fabric', 'tiles', 'deck', 'leaf', 'bark')


def wash(reach=5.5):
    """How the tubes and lamps of a model light its own walls at night. Written into p.seed for js/kits/beach-build.js: hue number * 32 + strength (1..30), 0 for none."""
    E, C = [], []
    for slot, k in (('neon', 1.0), ('lamp', 9.0), ('sign', .12)):
        b = BAG.get(slot)
        if not b: continue
        V = np.array(b['V'], float); c = np.array(b['C'], float)
        for f in b['F']:
            P = V[list(f)]; e = np.linalg.norm(np.roll(P, -1, 0) - P, axis=1); n = max(1, int(e.max() / .8)); area = .5 * np.linalg.norm(np.cross(P[2] - P[0], P[-1] - P[1])) if len(P) > 3 else .5 * np.linalg.norm(np.cross(P[1] - P[0], P[2] - P[0]))
            i = int(np.argmax(e)); a, d = P[i], P[(i + 1) % len(P)]; m = P.mean(0) - (a + d) / 2
            for j in range(n): E.append(a + (d - a) * (j + .5) / n + m); C.append(c[f[0]] * area / n * k)
    if not E: return
    E, C = np.array(E), np.array(C)
    if len(E) > 2600: k = len(E) // 1300; E, C = E[::k], C[::k] * k
    for slot in DULL:
        b = BAG.get(slot)
        if not b: continue
        V, N = np.array(b['V'], float), np.array(b['N'], float); L = np.zeros((len(V), 3))
        for i in range(0, len(V), 2000):
            D = E[None] - V[i:i + 2000, None]; r2 = (D * D).sum(2); r = np.sqrt(r2) + 1e-6; c = np.clip((D * N[i:i + 2000, None]).sum(2) / r * .85 + .15, 0, 1); L[i:i + 2000] = (c / (r2 + .12) * np.clip(1 - r / reach, 0, 1) ** 1.5) @ C
        for f in b['F']:
            f = list(f); t = L[f].sum(0); h = int(np.argmax(WASH_N @ t)); g = np.sqrt(np.clip(L[f] @ WASH_N[h] * WASH_GAIN, 0, 1)); g = np.round(g * 30)
            if g.max() < 1: continue
            for i, q in zip(f, g): b['S'][i] = (h * 32 + max(0 if h == 0 else .4, q) + .01) / 255
WASH_GAIN = 1.5


def flush():
    if LV.now: wash()
    for slot, b in BAG.items():
        p = Part(b['V'], b['F'], slot, np.array(b['C']), N=np.array(b['N'], float)); p.UV = np.array(b['UV'], float); p.tint = np.array(b['T'], float); p.seed = np.array(b['S'], float); p.sway = np.array(b['W'], float)
        p.ao = .3 if slot in ('room', 'glass') else .6  # light also comes back from floors and pale walls, which the baking does not know
    BAG.clear()


def model(fn):
    def run(level):
        LV.now = level; BAG.clear(); r = fn(level); flush(); return r
    run.__name__ = fn.__name__; return run


class at:
    """with at(x, y, z, ry, s): what is made inside is moved there."""
    def __init__(s, x=0, y=0, z=0, ry=0, k=1, rx=0, rz=0, flip=False): s.M = np.array(place((x, y, z), rx, ry, rz, k)) @ np.diag([-1.0 if flip else 1.0, 1, 1, 1])
    def __enter__(s): s.n = {k: (len(b['V']), len(b['F'])) for k, b in BAG.items()}; s.p = len(Part.all)
    def __exit__(s, *a):
        R = s.M[:3, :3]; mir = np.linalg.det(R) < 0; Q = np.linalg.inv(R).T
        for k, b in BAG.items():
            v, f = s.n.get(k, (0, 0))
            if len(b['V']) > v:
                b['V'][v:] = [tuple(q) for q in np.array(b['V'][v:], float) @ R.T + s.M[:3, 3]]; N = np.array(b['N'][v:], float) @ Q.T; N /= np.maximum(1e-9, np.linalg.norm(N, axis=1))[:, None]; b['N'][v:] = [tuple(q) for q in N]
                if mir: b['F'][f:] = [q[::-1] for q in b['F'][f:]]
        for p in Part.all[s.p:]: p.move(s.M)


# ------------------------------------------------------------------------------------------------ simple solids

def bx(x0, x1, y0, y1, z0, z1, slot, col, skip='', tint=0.0, seed=0.0):
    """A box. skip: faces to leave out, of l r b t k f (left, right, bottom, top, back, front)."""
    a, b, c, d = (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1); e, f, g, h = (x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)
    for k, P, N in (('f', (a, b, c, d), (0, 0, 1)), ('k', (f, e, h, g), (0, 0, -1)), ('r', (b, f, g, c), (1, 0, 0)), ('l', (e, a, d, h), (-1, 0, 0)), ('t', (d, c, g, h), UP), ('b', (e, f, b, a), (0, -1, 0))):
        if k not in skip: face(P, slot, col, N, tint=tint, seed=seed)


def sides(n2, n1, n0): return (n0, n1, n2)[LV.now]


def cyl(x, z, y0, y1, r0, slot, col, r1=None, n=None, top=True, bottom=False, tint=0.0, a0=0.0, arc=TAU, uv=None):
    """An upright column or cone."""
    r1 = r0 if r1 is None else r1; n = n or sides(14, 7, 4); sl = (r0 - r1) / max(1e-6, y1 - y0); k = 1 / math.hypot(1, sl)
    c = [(math.sin(a0 + arc * i / n), math.cos(a0 + arc * i / n)) for i in range(n + 1)]
    for i in range(n):
        (a, b), (p, q) = c[i], c[i + 1]
        P = [(x + a * r0, y0, z + b * r0), (x + p * r0, y0, z + q * r0), (x + p * r1, y1, z + q * r1), (x + a * r1, y1, z + b * r1)]; N = [(a * k, sl * k, b * k), (p * k, sl * k, q * k)]; U = None
        if uv: U = [(uv[0] * i / n, 0), (uv[0] * (i + 1) / n, 0), (uv[0] * (i + 1) / n, uv[1]), (uv[0] * i / n, uv[1])]
        if r1 < 1e-4: face(P[:3], slot, col, [N[0], N[1], N[1]], tint=tint)
        elif r0 < 1e-4: face([P[0], P[2], P[3]], slot, col, [N[0], N[1], N[0]], tint=tint)
        else: face(P, slot, col, [N[0], N[1], N[1], N[0]], U, tint=tint)
    if top and r1 > 1e-3: Part_fan([(x + a * r1, y1, z + b * r1) for a, b in c[:-1 if arc > 6.28 else None]], slot, col, UP, tint)
    if bottom and r0 > 1e-3: Part_fan([(x + a * r0, y0, z + b * r0) for a, b in c[:-1 if arc > 6.28 else None]][::-1], slot, col, (0, -1, 0), tint)


def Part_fan(P, slot, col, N, tint=0.0, seed=0.0):
    """A flat outline with no dents in it."""
    n = len(P)
    if n < 3: return
    i, j = 0, n - 1  # a strip from both ends keeps the triangles fat
    while j - i > 2: face([P[i], P[i + 1], P[j - 1], P[j]], slot, col, N, tint=tint, seed=seed); i += 1; j -= 1
    if j - i == 2: face([P[i], P[i + 1], P[j]], slot, col, N, tint=tint, seed=seed)


def ball(x, y, z, r, slot, col, sy=1.0, n=None, m=None, y0=-1.0, tint=0.0):
    """y0: how far down it goes, -1 the whole ball, 0 a dome."""
    n = n or sides(14, 8, 5); m = m or sides(8, 4, 2); lo = math.asin(max(-1, y0)); R = []
    for j in range(m + 1):
        b = lo + (PI / 2 - lo) * j / m; R.append([(math.cos(b) * math.sin(TAU * i / n), math.sin(b), math.cos(b) * math.cos(TAU * i / n)) for i in range(n + 1)])
    put = lambda q: (x + q[0] * r, y + q[1] * r * sy, z + q[2] * r)
    for j in range(m):
        for i in range(n):
            q = [R[j][i], R[j][i + 1], R[j + 1][i + 1], R[j + 1][i]]
            if j == m - 1: q = q[:3]
            if j == 0 and y0 <= -1: q = [q[0], q[2], q[3]] if len(q) == 4 else q
            face([put(k) for k in q], slot, col, q, tint=tint)


def rod(p, q, r, slot, col, n=None, tint=0.0):
    """A thin round bar from p to q (three-sided from afar)."""
    p, q = np.asarray(p, float), np.asarray(q, float); d = q - p; l = np.linalg.norm(d)
    if l < 1e-6: return
    d /= l; a = np.cross(d, (0, 1, 0) if abs(d[1]) < .9 else (1, 0, 0)); a /= np.linalg.norm(a); b = np.cross(d, a); n = n or sides(6, 3, 3)
    c = [a * math.cos(TAU * i / n) - b * math.sin(TAU * i / n) for i in range(n + 1)]
    for i in range(n): face([p + c[i] * r, p + c[i + 1] * r, q + c[i + 1] * r, q + c[i] * r][::-1], slot, col, [c[i], c[i + 1], c[i + 1], c[i]][::-1], tint=tint)


def bar(p, q, w, h, slot, col, up=UP, tint=0.0):
    """A square bar from p to q, w wide and h high about its middle."""
    p, q = np.asarray(p, float), np.asarray(q, float); d = q - p; d /= max(1e-9, np.linalg.norm(d)); s = np.cross(d, up); s /= max(1e-9, np.linalg.norm(s)); u = np.cross(s, d); s, u = s * w / 2, u * h / 2
    for a, b in (((s - u), (s + u)), ((s + u), (-s + u)), ((-s + u), (-s - u)), ((-s - u), (s - u))): face([p + a, q + a, q + b, p + b], slot, col, tint=tint)
    face([p - s - u, p - s + u, p + s + u, p + s - u][::-1], slot, col, tint=tint); face([q + s - u, q + s + u, q - s + u, q - s - u][::-1], slot, col, tint=tint)


def loft(rows, slot, col, smooth=True, closed=False, tint=0.0, flip=False):
    """A skin over rows of points (each row the same length). col: one colour or fn(i, j)."""
    R = np.asarray(rows, float); n, m = R.shape[:2]; N = np.zeros_like(R); mm = m if closed else m - 1
    for i in range(n - 1):
        for j in range(mm):
            q = [R[i, j], R[i, (j + 1) % m], R[i + 1, (j + 1) % m], R[i + 1, j]]; k = np.cross(q[2] - q[0], q[3] - q[1])
            for a, b in ((i, j), (i, (j + 1) % m), (i + 1, (j + 1) % m), (i + 1, j)): N[a, b] += k
    N /= np.maximum(1e-9, np.linalg.norm(N, axis=2))[..., None]
    for i in range(n - 1):
        for j in range(mm):
            k = (j + 1) % m; P = [R[i, j], R[i, k], R[i + 1, k], R[i + 1, j]]; Q = [N[i, j], N[i, k], N[i + 1, k], N[i + 1, j]]; c = col(i, j) if callable(col) else col
            if c is None: continue
            if flip: P, Q = P[::-1], [-q for q in Q[::-1]]
            keep = [a for a in range(4) if np.linalg.norm(P[a] - P[a - 1]) > 1e-6]
            if len(keep) > 2: face([P[a] for a in keep], slot, c, [Q[a] for a in keep] if smooth else None, tint=tint)


# ------------------------------------------------------------------------------------------------ walls

def corners(pts):
    """An outline from corners (x, z, r[, how many times finer])."""
    out = []; n = len(pts)
    for i in range(n):
        x, z, r = (*pts[i], 0)[:3]
        if r <= 0: out.append((x, z)); continue
        b = np.array((x, z), float); a, c = np.array(pts[i - 1][:2], float), np.array(pts[(i + 1) % n][:2], float); u, v = a - b, c - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v); u, v = u / lu, v / lv
        half = math.acos(max(-1, min(1, u @ v))) / 2; t = r / math.tan(half); p, q = b + u * t, b + v * t; o = b + (u + v) / np.linalg.norm(u + v) * r / math.sin(half); turn = PI - 2 * half
        k = max(2, int(math.ceil(turn / math.radians((60, 32, 15)[LV.now])))); s = np.sign(u[0] * v[1] - u[1] * v[0]); a0 = math.atan2(p[1] - o[1], p[0] - o[0])
        if r > 6 and LV.now: k = max(k, int(math.ceil(turn * r / (0, 3.4, 1.6)[LV.now])))
        for j in range(k + 1): w = a0 - s * turn * j / k; out.append((o[0] + math.cos(w) * r, o[1] + math.sin(w) * r))
    return out


def rect(w, d, r=0, x=0, z=0):
    """A plan w wide and d deep, front wall on z, corners rounded by r (one number, or front left, front right, back right, back left). Starts in the middle of the back."""
    r = r if hasattr(r, '__len__') else (r, r, 0, 0)
    return corners([(x, z - d, 0), (x - w / 2, z - d, r[3]), (x - w / 2, z, r[0]), (x + w / 2, z, r[1]), (x + w / 2, z - d, r[2])])


class Win:
    """An opening: from u0 to u1, v0 to v1 above the floor. kind: see Wall._fill."""
    def __init__(s, u0, u1, v0, v1, kind='win', n=1, rows=1, frame=0xf4f1ea, **o): s.u0, s.u1, s.v0, s.v1, s.kind, s.n, s.rows, s.frame, s.o = u0, u1, v0, v1, kind, n, rows, frame, o


class Wall:
    count = 0
    def __init__(s, pts, closed=True, seed=None):
        P = [np.array(p[:2], float) for p in pts]; keep = [P[0]]
        for p in P[1:]:
            if np.linalg.norm(p - keep[-1]) > 1e-4: keep.append(p)
        if closed and np.linalg.norm(keep[0] - keep[-1]) < 1e-4: keep.pop()
        if closed: keep.append(keep[0])
        s.P = np.array(keep); s.closed = closed; D = np.diff(s.P, axis=0); s.l = np.linalg.norm(D, axis=1); s.t = D / s.l[:, None]; s.U = np.concatenate([[0], np.cumsum(s.l)]); s.len = s.U[-1]
        s.n = np.stack([-s.t[:, 1], s.t[:, 0]], 1); m = len(s.l); s.miter, s.soft = [], []
        for j in range(m + 1):
            a, b = (s.n[j - 1], s.n[j % m]) if closed or 0 < j < m else ((s.n[0],) * 2 if j == 0 else (s.n[-1],) * 2)
            c = float(a @ b); s.miter.append((a + b) / max(.35, 1 + c)); s.soft.append((a + b) / np.linalg.norm(a + b) if c > math.cos(math.radians(62 if LV.now == 0 else 40)) else None)
        Wall.count += 1; s.seed = seed if seed is not None else (Wall.count * .37) % 1

    def find(s, x, z):
        """The u nearest to a point on the plan."""
        q = np.array((x, z), float); w = np.clip(((q - s.P[:-1]) * s.t).sum(1), 0, s.l); d = np.linalg.norm(s.P[:-1] + s.t * w[:, None] - q, axis=1); i = int(np.argmin(d)); return float(s.U[i] + w[i])

    def cuts(s, u0, u1, extra=()):
        """The stretch from u0 to u1 as straight pieces: (segment, ua, ub), broken at extra as well."""
        out = []; u = u0; B = sorted({round(e, 4) for e in extra})
        while u < u1 - 1e-4:
            k = math.floor((u + 1e-5) / s.len) if s.closed else 0; w = u - k * s.len; i = min(len(s.l) - 1, max(0, int(np.searchsorted(s.U, w + 1e-5, side='right')) - 1)); e = min(u1, s.U[i + 1] + k * s.len)
            for b in B:
                if u + 1e-4 < b < e - 1e-4: e = b; break
            if e <= u + 1e-6: break
            out.append((i, u, e)); u = e
        return out

    def at(s, i, u, y, d=0.0):
        """Point and normal on segment i."""
        w = u - math.floor((u - s.U[i] + 1e-4) / s.len) * s.len if s.closed else u; f = w - s.U[i]; a, b = f < 1e-3, f > s.l[i] - 1e-3; p = s.P[i] + s.t[i] * f; j = i if a else i + 1
        off = s.miter[j] if a or b else s.n[i]; n = s.soft[j] if (a or b) and s.soft[j] is not None else s.n[i]; q = p + off * d
        return (q[0], y, q[1]), (n[0], 0.0, n[1])

    def strip(s, u0, u1, y0, y1, d, slot, col, uv=None, tint=0.0, seed=0.0, extra=(), back=False, d1=None):
        """Wall surface d out from the line. uv: (a, b, c, e) spread over the stretch. d1: how far out its top is, if that differs."""
        if y1 - y0 < 1e-4: return
        for i, a, b in s.cuts(u0, u1, extra):
            P = [s.at(i, a, y0, d), s.at(i, b, y0, d), s.at(i, b, y1, d if d1 is None else d1), s.at(i, a, y1, d if d1 is None else d1)]; U = None
            if uv: k = lambda q: uv[0] + (uv[2] - uv[0]) * (q - u0) / (u1 - u0); U = [(k(a), uv[1]), (k(b), uv[1]), (k(b), uv[3]), (k(a), uv[3])]
            V, N = [p[0] for p in P], [p[1] for p in P]
            if back: V, N = V[::-1], [tuple(-c for c in n) for n in N[::-1]]; U = U and U[::-1]
            face(V, slot, col, N if d1 is None else None, U, tint, seed)

    def flat(s, u0, u1, y, d0, d1, slot, col, up=True, tint=0.0):
        """A level strip between two distances from the wall."""
        for i, a, b in s.cuts(u0, u1):
            P = [s.at(i, a, y, d1)[0], s.at(i, b, y, d1)[0], s.at(i, b, y, d0)[0], s.at(i, a, y, d0)[0]]; face(P if up else P[::-1], slot, col, UP if up else (0, -1, 0), tint=tint)

    def end(s, u, y0, y1, d0, d1, slot, col, right, tint=0.0):
        i = s.cuts(u, u + 1e-2)[0][0] if not right else s.cuts(u - 1e-2, u)[0][0]; f = lambda y, d: s.at(i, u, y, d)[0]; P = [f(y0, d1), f(y0, d0), f(y1, d0), f(y1, d1)]; face(P if right else P[::-1], slot, col, tint=tint)

    def band(s, u0, u1, y0, y1, d0, d1, slot, col, faces='otb', tint=0.0, seed=0.0):
        """A solid strip on the wall: a ledge, a sill, a tube. faces: o outside, t top, b bottom, e both ends, i the side towards the wall."""
        if 'o' in faces: s.strip(u0, u1, y0, y1, d1, slot, col, tint=tint, seed=seed)
        if 'i' in faces: s.strip(u0, u1, y0, y1, d0, slot, col, tint=tint, seed=seed, back=True)
        if 't' in faces: s.flat(u0, u1, y1, d0, d1, slot, col, True, tint)
        if 'b' in faces: s.flat(u0, u1, y0, d0, d1, slot, col, False, tint)
        if 'e' in faces: s.end(u0, y0, y1, d0, d1, slot, col, False, tint); s.end(u1, y0, y1, d0, d1, slot, col, True, tint)

    @property
    def all(s): return (0, s.len)

    # ---- a storey with windows

    def storey(s, y0, y1, wins, col, slot='plaster', tint=1.0, floor=0, u=None, seed=None):
        """Wall from y0 to y1 with openings cut out and filled."""
        U0, U1 = u or s.all; seed = s.seed if seed is None else seed; W = sorted([w for w in wins if w.u1 > w.u0], key=lambda w: w.u0); far = LV.now == 0
        if far and W: W = s._far(W)
        Y = sorted({0.0, y1 - y0, *[min(y1 - y0, max(0, v)) for w in W for v in (w.v0, w.v1)]}); rows = [(a, b, [w for w in W if w.v0 < b - 1e-4 and w.v1 > a + 1e-4]) for a, b in zip(Y, Y[1:]) if b - a > 1e-4]
        for i, (a, b, H) in enumerate(rows):
            near = {e for j in (i - 1, i, i + 1) if 0 <= j < len(rows) for w in rows[j][2] for e in (w.u0, w.u1)} if not far else (); u = U0
            for w in H: s.strip(u, w.u0, y0 + a, y0 + b, 0, slot, col, tint=tint, extra=near) if w.u0 > u + 1e-4 else None; u = max(u, w.u1)
            if u < U1 - 1e-4: s.strip(u, U1, y0 + a, y0 + b, 0, slot, col, tint=tint, extra=near)
        for k, w in enumerate(W): s._fill(w, y0, floor, k, seed, slot, col, tint)

    def _far(s, W):
        """From afar the windows of one side run together into one band."""
        out = []
        for w in W:
            if w.kind in ('port', 'blank'): continue
            i = s.cuts(w.u0, w.u1)[0][0]; p = out[-1] if out else None
            if p and w.u0 - p.u1 < 3.2 and s.cuts(p.u1 - .02, p.u1)[0][0] == i and abs(w.v0 - p.v0) < .5: p.u1 = w.u1; p.n += w.n
            else: q = Win(w.u0, w.u1, w.v0, w.v1, 'pane', w.n); out.append(q)
        return out

    def _fill(s, w, y0, floor, k, seed, slot, col, tint):
        a, b, y, t, lv, kind, o = w.u0, w.u1, y0 + w.v0, y0 + w.v1, LV.now, w.kind, w.o; bay = (k * 3 + 1, floor * 2 + 1, k * 3 + 1 + w.n, floor * 2 + 2); g = o.get('deep', .16); B = s.band
        if kind == 'open': return
        if kind in ('port', 'arch'): return s._round(w, y0, bay, seed, slot, col, tint)
        if kind == 'block': # glass block: thick panes set in a grid
            if lv < 2: return s.strip(a, b, y, t, 0, 'glass', 0xb9dcd6)
            s._reveal(a, b, y, t, .07, slot, col, tint); n, m = max(1, round((b - a) / .30)), max(1, round((t - y) / .30)); s.strip(a, b, y, t, -.07, 'plaster', 0xe9efe9)
            for i in range(n):
                for j in range(m): c, d = a + (b - a) * i / n, y + (t - y) * j / m; e, f = (b - a) / n, (t - y) / m; s.band(c + .018, c + e - .018, d + .018, d + f - .018, -.07, -.045, 'glass', (0x9fd2ca, 0xb8dfd8, 0xa9d6d9)[(i * 7 + j * 5) % 3], 'o')
            return
        if lv < 2:
            s.strip(a, b, y, t, 0, 'room', 0x10181c, bay, seed=seed)
            if lv and kind == 'shop' and o.get('bulk', .45) > 0: pass
            return
        s._reveal(a, b, y, t, g, slot, col, tint); f = w.frame; m = o.get('metal', 'paint'); q = .055 if kind != 'thin' else .035; z0, z1 = -g + .01, -g + .07
        s.strip(a, b, y, t, -g, 'room', 0x10181c, bay, seed=seed)
        B(a, b, y, y + q * 1.3, z0, z1, m, f, 'ot'); B(a, b, t - q, t, z0, z1, m, f, 'ob')
        n = w.n * o.get('split', 1); cuts = [a + (b - a) * i / n for i in range(n + 1)]
        for i, c in enumerate(cuts):
            c0, c1 = (c, c + q) if i == 0 else (c - q, c) if i == n else (c - q / 2, c + q / 2); s.strip(c0, c1, y, t, z1, m, f); (s.end(c1, y, t, z0, z1, m, f, True) if i < n else 0); (s.end(c0, y, t, z0, z1, m, f, False) if i else 0)
        for j in range(1, w.rows): h = y + (t - y) * (o.get('at') or [j / w.rows for j in range(w.rows)])[j]; B(a, b, h - q * .4, h + q * .4, z0, z1 - .01, m, f, 'otb')
        if kind == 'shop':
            B(a, b, y, y + o.get('bulk', .45), z0, z1 + .02, m, o.get('base', f), 'ot')
        if kind == 'door': # sliding or swing doors: handles
            for c in cuts[1:-1]: s.band(c + .06, c + .09, y + .85, y + 1.25, z1, z1 + .05, 'chrome', 0xd8dcdf, 'oe')
        if w.v0 > .3 and not o.get('nosill'): B(a - .08, b + .08, y - .08, y, 0, .09, o.get('sillslot', 'plaster'), o.get('sill', 0xf4f0e8), 'otbe')

    def _reveal(s, a, b, y, t, g, slot, col, tint):
        s.flat(a, b, y, -g, 0, slot, col, True, tint); s.flat(a, b, t, -g, 0, slot, col, False, tint); s.end(a, y, t, -g, 0, slot, col, True, tint); s.end(b, y, t, -g, 0, slot, col, False, tint)

    def _round(s, w, y0, bay, seed, slot, col, tint):
        """A round window or an arch inside its square hole."""
        a, b, y, t, lv = w.u0, w.u1, y0 + w.v0, y0 + w.v1, LV.now; r = (b - a) / 2; m = (a + b) / 2; i = s.cuts(m - .01, m + .01)[0][0]; g = w.o.get('deep', .16); n = 16 if lv == 2 else 8
        f = lambda u, v, d=0.0: s.at(i, u, v, d)[0]; nn = s.at(i, m, y)[1]; f = lambda u, v, d=0.0: tuple(np.array(s.at(i, m, v, 0)[0]) + np.array((s.t[i][0], 0, s.t[i][1])) * (u - m) + np.array(nn) * d)
        if w.kind == 'port': cy = (y + t) / 2; ring = [(m + math.cos(TAU * j / n) * r, cy + math.sin(TAU * j / n) * r) for j in range(n)]; box = lambda c, h: (m + (r if c > 0 else -r), cy + (r if h > 0 else -r))
        else: cy = t - r; ring = [(m + math.cos(PI * j / (n // 2)) * r, cy + math.sin(PI * j / (n // 2)) * r) for j in range(n // 2 + 1)] + [(a, y), (b, y)]; box = lambda c, h: (m + (r if c > 0 else -r), cy + r)
        k = len(ring)
        for j in range(n if w.kind == 'port' else n // 2):  # the wall between circle and square
            p, q = ring[j], ring[(j + 1) % k]; mu = (p[0] + q[0]) / 2 - m, (p[1] + q[1]) / 2 - cy; c = box(*mu); face([f(*c), f(*q), f(*p)], slot, col, nn, tint=tint)
        for j in range(4 if w.kind == 'port' else 2):
            e = [(m + r, cy), (m, cy + r), (m - r, cy), (m, cy - r)]; p, q = e[j], e[(j + 1) % 4]; c = box((p[0] + q[0]) / 2 - m, (p[1] + q[1]) / 2 - cy)
        d = 0 if lv < 2 else -g; U = [(bay[0] + (p[0] - a) / (b - a) * w.n, bay[1] + (p[1] - y) / (t - y)) for p in ring]; c = (m, cy); uc = (bay[0] + .5 * w.n, bay[1] + (cy - y) / (t - y))
        if not w.o.get('hollow'):
            for j in range(k): q = (j + 1) % k; face([f(*c, d), f(*ring[j], d), f(*ring[q], d)], 'room', 0x10181c, nn, [uc, U[j], U[q]], seed=seed)
        elif lv == 1:
            for j in range(k):
                p, q = ring[j], ring[(j + 1) % k]
                if j < n // 2 + 2 and not (p[1] == q[1] == y): face([f(*p), f(*q), f(*q, -g), f(*p, -g)][::-1], slot, col, tint=tint)
        if lv < 2: return
        for j in range(k):
            p, q = ring[j], ring[(j + 1) % k]; face([f(*p), f(*q), f(*q, -g), f(*p, -g)][::-1], slot, col, tint=tint)
            if w.o.get('hollow'): i0 = None
            else: i0, i1 = [((p[0] - m) * .90 + m, (p[1] - cy) * .90 + cy) for p in (p, q)]
            if i0: face([f(*p, -g + .05), f(*q, -g + .05), f(*i1, -g + .05), f(*i0, -g + .05)], 'paint', w.frame, nn)
            o = w.o.get('ring')
            if o and (w.kind == 'port' or j < n // 2):
                e0, e1 = [((p[0] - m) * 1.16 + m, (p[1] - cy) * 1.16 + cy) for p in (p, q)]; face([f(*e0, .07), f(*e1, .07), f(*q, .07), f(*p, .07)], 'plaster', o, nn); face([f(*e0, 0), f(*e1, 0), f(*e1, .07), f(*e0, .07)], 'plaster', o); face([f(*p, .07), f(*q, .07), f(*q, 0), f(*p, 0)], 'plaster', o)
        for j in range(1, w.n): u = a + (b - a) * j / w.n; h = cy + math.sqrt(max(0, r * r - (u - m) ** 2)); face([f(u - .025, y, -g + .05), f(u + .025, y, -g + .05), f(u + .025, h, -g + .05), f(u - .025, h, -g + .05)], 'paint', w.frame, nn)
        for j in range(1, w.rows): h = y + (cy - y) * j / (w.rows - 1) if w.rows > 1 and w.kind == 'arch' else cy; face([f(a, h - .025, -g + .05), f(b, h - .025, -g + .05), f(b, h + .025, -g + .05), f(a, h + .025, -g + .05)], 'paint', w.frame, nn)

    # ---- roofs and railings

    def roof(s, y, slot='concrete', col=0xb9b2a8, d=0.0, up=True, tint=0.0):
        P = [s.at(i, s.U[i], y, d)[0] for i in range(len(s.l))]
        if not s.closed: P.append(s.at(len(s.l) - 1, s.len, y, d)[0])
        p = Part(P if up else P[::-1], [tuple(range(len(P)))], slot, col, N=np.array([UP if up else (0, -1, 0)] * len(P), float)); p.tint = tint; p.ao = .22  # one big face whose corners all lie behind the parapet
        q = np.cross(np.array(P[1]) - P[0], np.array(P[2]) - P[0])
        area = sum(P[i - 1][0] * P[i][2] - P[i][0] * P[i - 1][2] for i in range(len(P)))
        if (area > 0) == up: p.F = [f[::-1] for f in p.F]
        return p

    def parapet(s, y, h=.9, col=0xf4f0e8, tint=1.0, cap=0xf4f0e8, u=None, roof=True, slot='plaster', wall=None):
        """The wall goes on above the roof, with a coping on top."""
        a, b = u or s.all; col = wall if wall is not None else col
        s.strip(a, b, y, y + h, 0, slot, col, tint=tint)
        if roof: s.roof(y + .06 if LV.now else y + h * .5)
        if LV.now: s.strip(a, b, y, y + h, -.22, slot, col, tint=tint, back=True)
        if LV.now: s.band(a, b, y + h, y + h + .09, -.26, .05, 'plaster', cap, 'otib' if LV.now == 2 else 'ot')

    def rail(s, u0, u1, y, d, style='pipe', col=0xf6f4ef, h=1.05, step=None, tint=0.0):
        """A balustrade d out from the wall. pipe: ship's rail, bars, glass, solid."""
        if LV.now == 0: return
        lv = LV.now; m = 'metal' if style != 'solid' else 'plaster'
        if style == 'solid': s.band(u0, u1, y, y + h, d - .12, d, 'plaster', col, 'otie' if lv == 2 else 'oti', tint=tint); return
        if style == 'glass':
            s.strip(u0, u1, y + .06, y + h - .04, d - .03, 'glass', 0xbfd8d6); s.strip(u0, u1, y + .06, y + h - .04, d - .03, 'glass', 0xbfd8d6, back=True)
            s.band(u0, u1, y + h - .04, y + h, d - .06, d, m, col, 'otib' if lv == 2 else 'ot')
            if lv == 2: s.band(u0, u1, y, y + .06, d - .07, d, m, col, 'ot'); s.posts(u0, u1, y, y + h, d - .04, .025, step or 1.6, m, col)
            return
        if lv == 1:
            for k in ((.96, .62, .28) if style == 'pipe' else (.96,)): s.band(u0, u1, y + h * k - .025, y + h * k + .02, d - .05, d, m, col, 'ot')
            if style != 'pipe': s.posts(u0, u1, y, y + h, d - .02, .022, .5, m, col, flat=True)
            return
        s.band(u0, u1, y + h - .05, y + h, d - .06, d, m, col, 'otib')
        if style == 'pipe':
            for k in (.25, .5, .75): s.band(u0, u1, y + h * k - .017, y + h * k + .017, d - .047, d - .013, m, col, 'otib')
            s.posts(u0, u1, y, y + h, d - .03, .024, step or 1.5, m, col)
        else: s.band(u0, u1, y + .07, y + .10, d - .05, d - .01, m, col, 'oti'); s.posts(u0, u1, y, y + h - .04, d - .03, .009, step or .125, m, col, flat=True); s.posts(u0, u1, y, y + h, d - .03, .022, 1.6, m, col)

    def posts(s, u0, u1, y0, y1, d, r, step, slot, col, flat=False):
        n = max(1, round((u1 - u0) / step))
        for j in range(n + 1):
            u = u0 + (u1 - u0) * j / n; u = min(u1 - r, max(u0 + r, u)); s.strip(u - r, u + r, y0, y1, d + r, slot, col); s.strip(u - r, u + r, y0, y1, d - r, slot, col, back=True)
            if not flat: s.end(u + r, y0, y1, d - r, d + r, slot, col, True); s.end(u - r, y0, y1, d - r, d + r, slot, col, False)

    def balcony(s, u0, u1, y, deep=1.4, style='pipe', col=0xf4f0e8, rail=0xf6f4ef, t=.18, tint=0.0, under=True):
        if LV.now == 0: return s.band(u0, u1, y - t, y + (.5 if style == 'solid' else .15), 0, deep, 'plaster', col, 'o', tint=tint)
        s.band(u0, u1, y - t, y, 0, deep, 'plaster', col, 'otbe', tint=tint); s.rail(u0, u1, y, deep - .04, style, rail, tint=tint)
        if deep > .5:
            for u, r in ((u0, False), (u1, True)): s._side(u, y, deep, style, rail, r)

    def _side(s, u, y, deep, style, col, right):
        """The rail that runs back to the wall."""
        i = s.cuts(u, u + 1e-2)[0][0] if not right else s.cuts(u - 1e-2, u)[0][0]; f = lambda v, d: np.array(s.at(i, u, v, d)[0]); m = 'metal'
        if style == 'solid': P = [f(y, deep), f(y, 0), f(y + 1.05, 0), f(y + 1.05, deep)]; face(P, 'plaster', col); face(P[::-1], 'plaster', col); return
        if style == 'glass': P = [f(y + .05, deep), f(y + .05, 0), f(y + 1.0, 0), f(y + 1.0, deep)]; face(P, 'glass', 0xbfd8d6); face(P[::-1], 'glass', 0xbfd8d6); bar(f(y + 1.02, 0), f(y + 1.02, deep), .05, .05, m, col); return
        for k in (1.02, .78, .52, .26) if style == 'pipe' else (1.02, .08): bar(f(y + k, 0), f(y + k, deep - .02), .035, .035, m, col)
        if style != 'pipe' and LV.now == 2:
            for j in range(1, int(deep / .125)): bar(f(y, j * .125), f(y + 1, j * .125), .016, .016, m, col, up=(1, 0, 0))

    def neon(s, u0, u1, y, d, col, r=.03):
        """A tube along the wall."""
        if LV.now == 0: return
        s.band(u0, u1, y - r, y + r, d, d + r * 2, 'neon', col, 'otb' if LV.now == 2 else 'o')

    def spread(s, u0, u1, count, w, v0, v1, kind='win', **o):
        """count openings of width w, evenly over a stretch."""
        k = (u1 - u0) / count; return [Win(u0 + k * (i + .5) - w / 2, u0 + k * (i + .5) + w / 2, v0, v1, kind, **o) for i in range(count)]


# ------------------------------------------------------------------------------------------------ letters

def _arc(cx, cy, rx, ry, a, b, n=6): return [(cx + rx * math.cos(math.radians(a + (b - a) * i / n)), cy + ry * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]
# strokes in a box 1 high; low waists and round bowls, the way signs were drawn in the thirties
FONT = {
    'A': (.70, [[(0, 0), (.35, 1), (.70, 0)], [(.12, .30), (.58, .30)]]), 'B': (.60, [[(0, 0), (0, 1), (.32, 1), *_arc(.32, .80, .22, .20, 90, -90, 4), (0, .60)], [(.32, .60), *_arc(.32, .30, .28, .30, 90, -90, 5), (0, 0)]]),
    'C': (.80, [_arc(.46, .5, .46, .5, 50, 310, 9)]), 'D': (.72, [[(0, 0), (0, 1), (.24, 1), *_arc(.24, .5, .48, .5, 90, -90, 7), (0, 0)]]), 'E': (.52, [[(.52, 1), (0, 1), (0, 0), (.52, 0)], [(0, .62), (.44, .62)]]), 'F': (.50, [[(.50, 1), (0, 1), (0, 0)], [(0, .60), (.42, .60)]]),
    'G': (.86, [[*_arc(.46, .5, .46, .5, 50, 360, 10), (.52, .5)]]), 'H': (.66, [[(0, 0), (0, 1)], [(.66, 0), (.66, 1)], [(0, .62), (.66, .62)]]), 'I': (.0, [[(0, 0), (0, 1)]]), 'J': (.42, [[(.42, 1), (.42, .24), *_arc(.20, .22, .22, .22, 0, -170, 4)]]),
    'K': (.60, [[(0, 0), (0, 1)], [(.56, 1), (0, .42)], [(.20, .60), (.60, 0)]]), 'L': (.48, [[(0, 1), (0, 0), (.48, 0)]]), 'M': (.82, [[(0, 0), (.08, 1), (.41, .30), (.74, 1), (.82, 0)]]), 'N': (.68, [[(0, 0), (0, 1), (.68, 0), (.68, 1)]]),
    'O': (.96, [_arc(.48, .5, .48, .5, 90, 450, 14)]), 'P': (.56, [[(0, 0), (0, 1), (.28, 1), *_arc(.28, .72, .28, .28, 90, -90, 5), (0, .44)]]), 'Q': (.96, [_arc(.48, .5, .48, .5, 90, 450, 14), [(.56, .30), (.92, -.04)]]), 'R': (.60, [[(0, 0), (0, 1), (.28, 1), *_arc(.28, .73, .27, .27, 90, -90, 5), (0, .46)], [(.26, .46), (.60, 0)]]),
    'S': (.52, [[*_arc(.27, .76, .24, .24, 35, 270, 7), *_arc(.25, .27, .27, .27, 80, -150, 7)]]), 'T': (.64, [[(0, 1), (.64, 1)], [(.32, 1), (.32, 0)]]), 'U': (.66, [[(0, 1), (0, .32), *_arc(.33, .32, .33, .32, 180, 360, 7), (.66, 1)]]), 'V': (.70, [[(0, 1), (.35, 0), (.70, 1)]]),
    'W': (1.0, [[(0, 1), (.25, 0), (.50, .72), (.75, 0), (1.0, 1)]]), 'X': (.64, [[(0, 0), (.64, 1)], [(0, 1), (.64, 0)]]), 'Y': (.68, [[(0, 1), (.34, .48), (.68, 1)], [(.34, .48), (.34, 0)]]), 'Z': (.62, [[(0, 1), (.62, 1), (0, 0), (.62, 0)]]), '&': (.7, [[(.7, 0), (.14, .72), *_arc(.32, .82, .18, .18, 200, -40, 5), (.10, .36), *_arc(.28, .24, .26, .24, 150, 330, 5), (.7, .46)]]),
    '.': (.0, [[(0, 0), (0, .06)]]), "'": (.0, [[(0, .8), (0, 1)]]), '1': (.2, [[(0, .8), (.2, 1), (.2, 0)]]), '0': (.6, [_arc(.3, .5, .3, .5, 90, 450, 12)]), '3': (.5, [[(0, 1), (.5, 1), (.22, .6), *_arc(.22, .3, .28, .3, 90, -150, 7)]]), '7': (.5, [[(0, 1), (.5, 1), (.14, 0)]])}


def width(text, h, gap=.24): return sum((FONT[c][0] + gap if c in FONT else .5) for c in text) * h - gap * h


def letters(text, h, M, body=0xffffff, tube_=0xff3f9a, weight=.13, deep=.10, gap=.24, stack=False, slot='paint', lamp='neon', mid=True):
    """A word on a flat place: M puts (x along, y up, z out) in the model. Solid letters with a tube along each stroke. stack: one letter above the other, down from the origin."""
    if LV.now == 0: return
    M = np.array(M); lv = LV.now; put = lambda x, y, z: tuple((M @ np.array((x, y, z, 1.0)))[:3]); x = 0.0 if stack or not mid else -width(text, h, gap) / 2; y = 0.0
    for c in text:
        if c not in FONT: x, y = (x, y - h * .7) if stack else (x + .5 * h, y); continue
        w, strokes = FONT[c]; ox, oy = (-w * h / 2, y - h) if stack else (x, 0)
        for S in strokes:
            P = [np.array((ox + a * h, oy + b * h)) for a, b in S]; P = [p for i, p in enumerate(P) if i == 0 or np.linalg.norm(p - P[i - 1]) > .02 * h]
            if lv < 2 and len(P) > 5: P = P[::2] + ([P[-1]] if len(P) % 2 == 0 else [])
            loop = np.linalg.norm(P[0] - P[-1]) < 1e-6; n = len(P); T = []
            for i in range(n):
                a, b = (P[i - 1] if i else (P[-2] if loop else None)), (P[i + 1] if i + 1 < n else (P[1] if loop else None)); u = None if a is None else (P[i] - a) / np.linalg.norm(P[i] - a); v = None if b is None else (b - P[i]) / np.linalg.norm(b - P[i]); u = v if u is None else u; v = u if v is None else v
                k = np.array((-(u + v)[1], (u + v)[0])); q = 1 + u @ v; T.append(k / max(.5, q))
            for (q, z0, z1, sl, co) in ([(weight * h / 2, 0, deep, slot, body)] if body is not None else []) + ([(weight * h * .22, deep, deep + .03, lamp, tube_)] if tube_ is not None else []):
                if lv < 2 and tube_ is not None and sl == slot: continue
                if lv < 2: q = weight * h * .42; z0, z1 = 0, deep
                for i in range(n - 1):
                    a, b, s, t = P[i], P[i + 1], T[i] * q, T[i + 1] * q; e = (b - a) / np.linalg.norm(b - a) * q; a2, b2 = a - (0 if loop or i else e), b + (0 if loop or i < n - 2 else e)
                    A, B, C, D = a2 - s, b2 - t, b2 + t, a2 + s; face([put(*A, z1), put(*B, z1), put(*C, z1), put(*D, z1)], sl, co)
                    if lv == 2 or tube_ is None: face([put(*A, z0), put(*B, z0), put(*B, z1), put(*A, z1)], sl, co); face([put(*C, z0), put(*D, z0), put(*D, z1), put(*C, z1)], sl, co)
                    if lv == 2 and not loop: (face([put(*D, z0), put(*A, z0), put(*A, z1), put(*D, z1)], sl, co) if i == 0 else 0); (face([put(*B, z0), put(*C, z0), put(*C, z1), put(*B, z1)], sl, co) if i == n - 2 else 0)
        if stack: y -= h * 1.22
        else: x += (w + gap) * h


def frame3(o, x=(1, 0, 0), y=UP): return np.array(frame(o, x, y))


def blade(x, y0, z, text, h, col=0x23405a, ink=0xffffff, tube_=0xff3f9a, edge=0x35d8ff, wide=None, t=.34, out=.25, top='step', tint=0.0):
    """A sign that stands out from the wall at (x, z), read from both ways along the street. Letters one above the other."""
    n = sum(1.22 * h if c in FONT else .7 * h for c in text); wide = wide or h * 1.35; H = n + h * .5; z0, z1 = z + out, z + out + wide; y1 = y0 + H
    if LV.now == 0: bx(x - t / 2, x + t / 2, y0, y1, z0, z1, 'paint', col, 'b', tint=tint); return
    bx(x - t / 2, x + t / 2, y0, y1, z0, z1, 'paint', col, tint=tint)
    if top == 'step': bx(x - t * .3, x + t * .3, y1, y1 + h * .5, z0 + wide * .18, z1 - wide * .18, 'paint', col, 'b', tint=tint); bx(x - t * .18, x + t * .18, y1 + h * .5, y1 + h, z0 + wide * .36, z1 - wide * .36, 'paint', ink, 'b')
    if top == 'round': cyl_x(x, y1, (z0 + z1) / 2, wide / 2, t, 'paint', col, tint)
    if LV.now == 2:
        for y in (y0 + H * .12, y0 + H * .5, y0 + H * .88): bar((x, y, z - .02), (x, y, z0 + .02), .09, .09, 'metal', 0xc9cdd0)
    for s in (-1, 1):
        X = x + s * t / 2; M = frame3((X, y1 - h * .25, (z0 + z1) / 2), (0, 0, -s)); letters(text, h, M, ink, tube_, stack=True, deep=.07)
        if edge:
            for p, q in (((X + s * .02, y0 + .06, z0 + .06), (X + s * .02, y1 - .06, z0 + .06)), ((X + s * .02, y0 + .06, z1 - .06), (X + s * .02, y1 - .06, z1 - .06)), ((X + s * .02, y0 + .06, z0 + .06), (X + s * .02, y0 + .06, z1 - .06)), ((X + s * .02, y1 - .06, z0 + .06), (X + s * .02, y1 - .06, z1 - .06))): bar(p, q, .045, .045, 'neon', edge)


def cyl_x(x, y, z, r, t, slot, col, tint=0.0):
    """Half a disc lying across x (the round top of a sign)."""
    n = sides(12, 6, 3); c = [(math.cos(PI * i / n), math.sin(PI * i / n)) for i in range(n + 1)]
    for i in range(n): (a, b), (p, q) = c[i], c[i + 1]; face([(x - t / 2, y + b * r, z + a * r), (x + t / 2, y + b * r, z + a * r), (x + t / 2, y + q * r, z + p * r), (x - t / 2, y + q * r, z + p * r)], slot, col, tint=tint)
    P = [(y + b * r, z + a * r) for a, b in c]; Part_fan([(x + t / 2, u, v) for u, v in P][::1], slot, col, (1, 0, 0), tint); Part_fan([(x - t / 2, u, v) for u, v in P][::-1], slot, col, (-1, 0, 0), tint)
