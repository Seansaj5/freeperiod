"""Kit for car bodies: a car is described by a dozen flowing curves and a few sections, and this turns them into one continuous
surface (nose, hood, glasshouse, fenders, doors, tail), cuts the openings and shut lines into it, and makes everything that is fitted to it.

How it goes (see cars/marlin/body.py for a whole example; the table of functions is in the notes of whoever made this):
    NET = Net(rows=..., lines=..., sections=..., front=..., rear=..., creases=...)     the surface
    def skin(level): return NET.skin(level)          def canopy(level): return NET.canopy(level)
    def build(s, c):  k = Cuts(s); k.arches(); k.door(...); k.line(...); k.fold(); screen(...); sidewindows(...); mirror(...); ...
Frame: x to the car's left, y up, z forward (see carspec.py). Everything is made for the LEFT half unless a docstring says otherwise.
"""
import math
import numpy as np
from mathutils import Vector, Matrix
from mathutils.kdtree import KDTree
from carkit import *
import carspec as S

P = 0xffffff
INK, BLACK, RUBBER, CARBON = 0x07080a, 0x0d0e12, 0x101114, 0xffffff
SV, FV, RV, TV = SideView(), FrontView(), FrontView(-1), TopView()   # boards: side (z, y), front (x, y), rear (x, y), top (x, z)


# ------------------------------------------------------------------------------------------------ curves

def curve(pts):
    """A smooth curve through a few points (a, b); a third value marks a corner, where the curve may bend sharply:
    [(2.1, .63), (1.4, .77), (.81, .85, 1), (.15, 1.24), ...]. Returns a function. (A function is passed through, a number is constant.)"""
    if callable(pts): return pts
    if isinstance(pts, (int, float)): return lambda x, k=float(pts): np.zeros_like(np.asarray(x, float)) + k
    q = sorted(pts, key=lambda p: p[0]); cuts = [0] + [i for i, p in enumerate(q) if len(p) > 2 and 0 < i < len(q) - 1] + [len(q) - 1]
    segs = [(q[a][0], q[b][0], _cubic([p[0] for p in q[a:b + 1]], [p[1] for p in q[a:b + 1]])) for a, b in zip(cuts, cuts[1:])]

    def f(x):
        x = np.asarray(x, float); out = segs[0][2](x)
        for a, _, g in segs[1:]: out = np.where(x > a, g(x), out)
        return out
    return f


def _cubic(xs, ys):
    """A smooth curve that does not swing out where a steep part meets a flat one (Akima's, modified), carried on in a straight line beyond its ends."""
    x, y = np.array(xs, float), np.array(ys, float); n = len(x)
    if n == 1: return lambda q: np.zeros_like(np.asarray(q, float)) + y[0]
    h, d = np.diff(x), np.diff(y) / np.diff(x)
    if n == 2: s = np.array([d[0], d[0]])
    else:
        e = np.concatenate([[3 * d[0] - 2 * d[1], 2 * d[0] - d[1]], d, [2 * d[-1] - d[-2], 3 * d[-1] - 2 * d[-2]]]); s = np.zeros(n)
        for i in range(n):
            w1, w2 = abs(e[i + 3] - e[i + 2]) + abs(e[i + 3] + e[i + 2]) / 2, abs(e[i + 1] - e[i]) + abs(e[i + 1] + e[i]) / 2; s[i] = (w1 * e[i + 1] + w2 * e[i + 2]) / (w1 + w2) if w1 + w2 > 1e-12 else 0

    def f(q):
        q = np.asarray(q, float); i = np.clip(np.searchsorted(x, q) - 1, 0, n - 2); t = np.clip((q - x[i]) / h[i], 0, 1); t2, t3 = t * t, t * t * t
        v = (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h[i] * s[i] + (3 * t2 - 2 * t3) * y[i + 1] + (t3 - t2) * h[i] * s[i + 1]
        return np.where(q < x[0], y[0] + s[0] * (q - x[0]), np.where(q > x[-1], y[-1] + s[-1] * (q - x[-1]), v))
    return f


def fairing(P, lam, w=None):
    """Points of a path moved a little so that it bends evenly (a smoothing spline). lam: 1e-6 hardly, 1e-4 a lot; w: how firmly each point is held."""
    P = np.asarray(P, float); n = len(P); w = np.ones(n) if w is None else np.asarray(w, float); t = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); h = np.diff(t)
    Q, R = np.zeros((n, n - 2)), np.zeros((n - 2, n - 2))
    for j in range(1, n - 1):
        Q[j - 1, j - 1], Q[j, j - 1], Q[j + 1, j - 1] = 1 / h[j - 1], -1 / h[j - 1] - 1 / h[j], 1 / h[j]; R[j - 1, j - 1] = (h[j - 1] + h[j]) / 3
        if j < n - 2: R[j - 1, j] = R[j, j - 1] = h[j] / 6
    return np.linalg.solve(np.diag(w) + lam * Q @ np.linalg.solve(R, Q.T), w[:, None] * P)


def steps(pts):
    """A curve that never overshoots between its points (for ramps: a flare that swells out of a flat door)."""
    q = sorted(pts, key=lambda p: p[0]); return pchip([p[0] for p in q], [p[1] for p in q])


# ------------------------------------------------------------------------------------------------ the surface

class Net:
    """The control net of a whole car body, settled so that the finished surface passes through the measurements.

    Fourteen lines run along the car's own features, so that light flows along them:
        0 middle, 1 half-way, 2 the hood's ridge that becomes the windscreen pillar, the roof's edge, the edge of the rear window and of the deck,
        3 the valley inside the fender / the middle of the side glass, 4 the belt line, 5 the crest of the fenders;
        then down the side: 6 the shelf, 7 the shoulder line (a crease: the edge of box flares, the line over the door), 8, 9 the side, 10 the low line,
        11, 12 the sill, 13 its fold under the car.
    rows: nose to tail, each (name, z in the middle of the car, z at the fender's crest[, bow]). bow: how the row bends between them (2 round, 3 square).
          Names 'cowl' (foot of the windscreen) and 'deck' (foot of the rear window) are needed: the glasshouse lies between them. 16 to 24 rows.
    lines: curves over z (see curve): y0, x2, y2, x4, y4 are needed, x5/y5 come from the sections. Optional: x1/y1, x3/y3 (else derived with crown, bulge, valley).
    sections: {z: [(x, y) of lines 5 .. 12]}: the side of the car, cut across at stations from nose to tail (the first and last rows come from front/rear).
          Between them every line runs smoothly; pass ramp=True for no overshoot (box flares), or lines x5..y12 to overrule one.
    front, rear: dict(corner=[(x, y, z) * 9], middle=[(y, z) * 9], bow=2.6, mid=None): the two end faces from the top edge down to the fold,
          at the car's corner (lines 5..13 of the first/last row) and in the middle; mid=[(y, z) * 9] gives the same half-way out (at 0.58 of the corner's x).
    creases: [(what, line or row, [(z, sharpness), ...] or number)]: what is 'line' (along line j), 'row' (across, a row's name or index, one value per
          span 0-1, 1-2 ... 4-5 of the top), 'side' (down the side at a row: value for lines a..b), 'front'/'rear' (across the end face at its level r).
    lean: {row name or index: dz per metre of height}: rows of the side that slant, so that a flare's edge can run parallel to a slanting door line.
    fair: how evenly the corners of the car bend round from the end faces to the sides (0 off, 2e-5 soft); it moves their points by some millimetres.
    shape: functions co -> co that move the finished surface (see round_flare)."""

    def __init__(n, rows, lines, sections, front, rear, creases=(), lean=None, shape=(), crown=(.86, .80), bulge=.014, valley=.004, ramp=False, fair=1e-5, fairto=3):
        n.rows = [(r[0], float(r[1]), float(r[2]), float(r[3]) if len(r) > 3 else 2.0) for r in rows]; n.N = len(rows)
        n.names = {r[0]: i for i, r in enumerate(n.rows) if r[0]}; n.cowl, n.deck = n.names['cowl'], n.names['deck']
        n.ZC, n.ZS = [r[1] for r in n.rows], [r[2] for r in n.rows]
        n.T = {k: curve(v) for k, v in lines.items()}; make = steps if ramp else curve
        for r in range(8):
            for a, k in enumerate('xy'):
                n.T.setdefault('%s%d' % (k, 5 + r), make([(z, q[r][a]) for z, q in sections.items()]))
        n.ends = {'f': front, 'r': rear}; n.creases, n.lean, n.shape = creases, {n.row(k): v for k, v in (lean or {}).items()}, shape if isinstance(shape, (list, tuple)) else [shape]
        n.crown, n.bulge, n.valley, n.fair, n.fairto, n.done, n.G = crown, bulge, valley, fair, fairto, None, None
        for i, k in list(n.lean.items()):  # a slanting row must not run into an upright neighbour down at the sill (closer than 3 cm the skin would fold over): then that one slants along
            if not 0 < i < n.N - 1 or not k: continue
            drop = max(.2, float(n.T['y7'](n.ZS[i])) - float(n.T['y12'](n.ZS[i])))
            d = 1 if k > 0 else -1; j, room = i + d, abs(k) * drop   # (dz per metre of height: k > 0 carries the foot of the row to the tail, where the next rows are)
            while 0 < j < n.N - 1 and j not in n.lean and room > 0:
                gap = abs(n.ZS[j] - n.ZS[j - d]); left = gap - room
                if left >= .03: break
                room = max(0, .65 * gap - left); n.lean[j] = d * room / drop; j += d

    def row(n, r): return n.names[r] if isinstance(r, str) else r % n.N

    # -- where the measurements put every knot
    def across(n, i):
        """Lines 0..5 of a row; each line's own z follows from how far out it is."""
        T, (_, zc, zs, bow) = n.T, n.rows[i]; e = n.ends['f' if i == 0 else 'r']
        x5, y5 = (float(T['x5'](zs)), float(T['y5'](zs))) if 0 < i < n.N - 1 else e['corner'][0][:2]
        at = lambda x: zc + (zs - zc) * (x / x5) ** bow

        def solve(j):
            z = zc
            for _ in range(24): x = float(T['x%d' % j](z)); z = .5 * z + .5 * at(x)
            return np.array([x, float(T['y%d' % j](z)), z])
        p0, p2, p4 = np.array([0, float(T['y0'](zc)), zc]), solve(2), solve(4); cabin = n.cowl < i < n.deck
        if 'y1' in T: x1 = float(T['x1'](zc)) if 'x1' in T else p2[0] * .52; p1 = np.array([x1, float(T['y1'](at(x1))), at(x1)])
        else: x1 = p2[0] * .52; p1 = np.array([x1, p2[1] + (p0[1] - p2[1]) * n.crown[0 if i <= n.cowl else 1], at(x1)])
        if 'y3' in T: p3 = solve(3)
        else:
            t, b = (.52, n.bulge) if cabin else (.5, -n.valley); d = p4 - p2; l = math.hypot(d[0], d[1]); p3 = p2 + d * t + np.array([-d[1], d[0], 0]) / l * b; p3[2] = at(p3[0])
        return [p0, p1, p2, p3, p4, np.array([x5, y5, zs])]

    def cage(n):
        V, F, crease, tag, idx = [], [], {}, [], {}; T, N = n.T, n.N

        def put(key, p): idx[key] = len(V); V.append(tuple(float(q) for q in p))
        for i in range(N):
            for j, p in enumerate(n.across(i)): put((i, j), p)
            if i in (0, N - 1):
                for r in range(1, 9): put((i, 5 + r), n.ends['f' if i == 0 else 'r']['corner'][r])
            else:
                z = n.ZS[i]; y7 = float(T['y7'](z)); k = n.lean.get(i, 0.0)
                for r in range(1, 8): y = float(T['y%d' % (5 + r)](z)); put((i, 5 + r), (T['x%d' % (5 + r)](z), y, z + k * (y - y7)))
                x, y, q = V[idx[(i, 12)]]; put((i, 13), (x - .055, min(y - .036, S.CLEAR + .010), q))
        for end, i in (('f', 0), ('r', N - 1)):
            e = n.ends[end]; co, mi, md = e['corner'], e['middle'], e.get('mid'); bow = e.get('bow', 2.6)
            for r in range(1, 9):
                for j in range(5):  # the columns spread evenly below the edge, so that the face bends without ripples
                    f = V[idx[(i, j)]][0] / co[0][0]; f += (e.get('spread', (0, .31, .58, .78, .91))[j] - f) * min(1, r / 3); g = f ** bow; y, z = mi[r][0] + (co[r][1] - mi[r][0]) * f ** 1.8, mi[r][1] + (co[r][2] - mi[r][1]) * g
                    if md:  # bend the face to pass through the third profile too, at line 2
                        f2 = .58; w = f / f2 if f < f2 else (1 - f) / (1 - f2); w = float(ease(w))
                        y += (md[r][0] - (mi[r][0] + (co[r][1] - mi[r][0]) * f2 ** 1.8)) * w; z += (md[r][1] - (mi[r][1] + (co[r][2] - mi[r][1]) * f2 ** bow)) * w
                    put((end, j, r), (co[r][0] * f, y, z))

        def at(end, j, r):
            i = 0 if end == 'f' else N - 1; return idx[(i, j)] if r == 0 else idx[(i, 5 + r)] if j == 5 else idx[(end, j, r)]
        if n.fair:  # round each corner: from the middle of the end face to the side behind the wheel, at every height
            for end, rows in (('f', range(1, n.fairto + 1)), ('r', range(N - 2, N - 2 - n.fairto, -1))):
                for r in range(9):
                    keys = [at(end, j, r) for j in range(6)] + [idx[(i, 5 + r)] for i in rows]; Q = np.array([V[k] for k in keys]); Q = np.concatenate([Q[2:0:-1] * (-1, 1, 1), Q])
                    m = len(Q); G_ = fairing(Q, n.fair, [1e4, 1e3, 1e3] + [1] * (m - 5) + [1e3, 1e4])
                    for k, q in zip(keys[1:-2], G_[3:-2]): V[k] = tuple(q)
        for i in range(N - 1):
            for j in range(13): F.append((idx[(i, j)], idx[(i, j + 1)], idx[(i + 1, j + 1)], idx[(i + 1, j)])); tag.append(1 if j < 4 and n.cowl <= i < n.deck else 0)
        for end in 'fr':
            for r in range(8):
                for j in range(5): q = (at(end, j, r), at(end, j, r + 1), at(end, j + 1, r + 1), at(end, j + 1, r)); F.append(q if end == 'f' else q[::-1]); tag.append(0)

        def cr(a, b, k):
            if k > 0: crease[(a, b)] = min(1.0, float(k))
        for what, which, val in n.creases:
            if what == 'line':
                prof = val if hasattr(val, '__len__') else [(9, val), (-9, val)]; q = sorted(prof)
                for i in range(N - 1): cr(idx[(i, which)], idx[(i + 1, which)], np.interp((n.ZS[i] + n.ZS[i + 1]) / 2, [a for a, _ in q], [b for _, b in q]))
            elif what == 'row':
                i = n.row(which); val = val if hasattr(val, '__len__') else [val] * 5
                for j, k in enumerate(val): cr(idx[(i, j)], idx[(i, j + 1)], k)
            elif what == 'side':
                i = n.row(which); a, b, k = val
                for j in range(a, b): cr(idx[(i, j)], idx[(i, j + 1)], k)
            else:
                val = val if hasattr(val, '__len__') else [val] * 5
                for j, k in enumerate(val): cr(at(what[0], j, which), at(what[0], j + 1, which), k)
        n.G = {k: np.array(V[i]) for k, i in idx.items()}
        m = len(V); out = {}
        for i, v in enumerate(V[:m]):
            if abs(v[0]) < 1e-9: out[i] = i
            else: out[i] = len(V); V.append((-v[0], v[1], v[2]))
        F += [tuple(out[i] for i in f)[::-1] for f in F]; tag += tag; crease.update({(out[a], out[b]): k for (a, b), k in list(crease.items())})
        return V, F, crease, tag

    def surface(n, level, glasshouse):
        if n.done is None: V, F, c, tag = n.cage(); n.done = settle(V, F, c), F, c, tag

        def shape(co):
            for f in n.shape: co = f(co)
            return co
        V, F, c, tag = n.done; s = Skin(V, F, c, level, shape if n.shape else None, tag); s.net = n
        for bm in (s.bm, s.ref):  # (the normals stay those of the whole)
            t = bm.faces.layers.int.get('tag'); bmesh.ops.delete(bm, geom=[f for f in bm.faces if (f[t] == 1) != glasshouse], context='FACES')
        s.ref.verts.ensure_lookup_table(); s.ref.faces.ensure_lookup_table(); s.tree = BVHTree.FromBMesh(s.ref)
        return s

    def skin(n, level): return n.surface(level, False)
    def canopy(n, level): return n.surface(level, True)

    # -- finding your way on the surface, so that shut lines and windows follow the car's features
    def at(n, i, j):
        """The point at row i (a name or a number, fractions allowed), line j (0..13, fractions allowed)."""
        if n.G is None: n.cage()
        i = n.names[i] if isinstance(i, str) else i; a, b = [(max(0, min(m - 2, int(math.floor(q)))), q) for q, m in ((i, n.N), (j, 14))]
        g = lambda r, l: n.G[(max(0, min(n.N - 1, r)), max(0, min(13, l)))]
        def cat(p, t): return .5 * (2 * p[1] + (p[2] - p[0]) * t + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * t * t + (3 * p[1] - p[0] - 3 * p[2] + p[3]) * t ** 3)
        def end(k, m, f):  # beyond the ends the row before is mirrored through
            return 2 * f(0) - f(1) if k < 0 else 2 * f(m - 1) - f(m - 2) if k > m - 1 else f(k)
        t, u = b[1] - b[0], a[1] - a[0]
        def cross(r): return cat([end(l, 14, lambda q: g(r, q)) for l in range(b[0] - 1, b[0] + 3)], t) if t > 1e-9 else g(r, b[0])
        return Vector(cat([end(r, n.N, cross) for r in range(a[0] - 1, a[0] + 3)], u) if u > 1e-9 else cross(a[0]))

    def path(n, pts, k=6):
        """Points along a way through the net [(row, line), ...]: smooth, k steps a span."""
        q = [(n.names[i] if isinstance(i, str) else i, j) for i, j in pts]; return [n.at(a, b) for a, b in spline(q, k)]

    def off(n, i, j, di=0.0, dj=0.0):
        """The point di metres towards the tail and dj metres outwards/downwards from (row i, line j), measured along the surface."""
        i = n.names[i] if isinstance(i, str) else i
        for q, d in ((0, di), (1, dj)):
            if abs(d) < 1e-9: continue
            for _ in range(5):
                h = .02 if d > 0 else -.02; l = (n.at(i + h * (q == 0), j + h * (q == 1)) - n.at(i, j)).length / .02; e = d / 5 / max(1e-6, l)
                if q == 0: i += e
                else: j += e
        return n.at(i, j)

    def rowat(n, z, j=5):
        """The (fractional) row where line j is at z."""
        zs = [n.at(i, j).z for i in range(n.N)]; return float(np.interp(-z, [-q for q in zs], range(n.N)))


def press(d, line, y, out=.012, z=(.70, -1.30), fade=(.10, .35), sharp=.9, hollow=0.0, tuck=0.0, back=0.0):
    """Press a line into the flanks. d: the arguments of Net as a dict, which are changed and returned: NET = Net(**press(dict(rows=ROWS, ...), 8, ...)).
    line: which of the net's lines becomes it (8 a shoulder line through the door handle, 9 one half-way down, 10 a low line over the sill).
    y: its height over z, [(z, y), ...]: let it climb to the rear.      z: where it begins (front) and ends (rear)      fade: over how many metres it grows and dies away
    out: how far it stands out (negative: a groove)      sharp: 0..1, how crisp      hollow: how far the surface below it is drawn in, so that it faces the ground and goes dark
    back: how far the surface above it is drawn in, so that it faces the sky and lights up      tuck: how far everything from the next line down to the sill is drawn in (an undercut sill).
    out, hollow, back and tuck may be curves over z too: [(z, metres), ...]."""
    out, hollow, back, tuck = [(lambda q, g=curve([(a, b) for a, b in v] if hasattr(v, '__len__') else v), lim=(min(c[0] for c in v), max(c[0] for c in v)) if hasattr(v, '__len__') else (-9, 9): float(g(min(lim[1], max(lim[0], q))))) for v in (out, hollow, back, tuck)]
    sec, make, Y, r, (z0, z1), (f0, f1) = d['sections'], steps if d.get('ramp') else curve, curve(y), line - 5, z, fade
    old = [[make([(q, v[i][a]) for q, v in sec.items()]) for a in (0, 1)] for i in range(8)]; env = lambda q: float(ease((z0 - q) / f0)) * float(ease((q - z1) / f1))
    lo, hi = min(sec), max(sec); new = {}
    for q in sorted({round(v, 4) for v in list(sec) + [z0, z0 - f0 / 2, z0 - f0, z1 + f1, z1 + f1 / 2, z1] if lo <= v <= hi}, reverse=True):
        L = [[float(old[i][a](q)) for a in (0, 1)] for i in range(8)]; e = env(q)
        if e > 0:
            q8 = L[r][1] + (float(Y(q)) - L[r][1]) * e; ys = [v[1] for v in L][::-1]; xs = [v[0] for v in L][::-1]; mid = lambda y_: float(np.interp(y_, ys, xs))
            L[r] = [mid(q8) + out(q) * e, q8]
            if r > 0: L[r - 1][0] -= back(q) * e
            if r < 7: L[r + 1][0] -= hollow(q) * e
            for i in range(r + 1, 8): L[i][0] -= tuck(q) * e * (1 if i > r + 1 or r > 4 else .6)
        new[q] = [tuple(v) for v in L]
    d['sections'] = new; mine = [c for c in d['creases'] if not (c[0] == 'line' and c[1] == line)]; a, b = z0 - f0, z1 + f1
    d['creases'] = mine + [('line', line, [(z0 if f0 > .15 else a + .01, 0), (a, sharp), (b, sharp), (z1 if f1 > .15 else b - .01, 0)])]; return d


def step(d, front=None, rear=None, sharp=.85, lean=(0.0, 0.0), rows=(('ramp', 'door'), ('haunch', 'haunch2')), lines=(6, 12)):
    """Box fenders: where they step out from the door, and how sharply. front: (z where the front fender ends, z where the door's surface begins); rear: (z where the door's surface ends,
    z where the rear fender begins): 6 to 10 cm apart makes an edge that is seen from the side, 30 cm a soft swell. sharp: 0..1. lean: dz per metre of height for the two edges in front and the
    two behind, so that they run parallel to the door's slanting ends. rows: the names of the net's rows that carry these edges."""
    names = {r[0]: i for i, r in enumerate(d['rows']) if r[0]}; R = [list(r) for r in d['rows']]; sec, le = dict(d['sections']), dict(d.get('lean') or {}); top = [[(steps if d.get('ramp') else curve)([(q, v[i][a]) for q, v in sec.items()]) for a in (0, 1)] for i in (0, 1)]; cs = [c for c in d['creases'] if not (c[0] == 'side' and c[1] in sum(rows, ()))]
    for want, (a, b), k in ((front, rows[0], lean[0]), (rear, rows[1], lean[1])):
        for z, n in zip(want or (), (a, b)):
            i = names[n]; was = R[i][2]; key = min(sec, key=lambda q: abs(q - was)); R[i][2] = z; v = list(sec.pop(key) if abs(key - was) < .02 else sec[key])
            v[0] = tuple(float(f(z)) for f in top[0]); v[1] = tuple(.5 * float(f(z)) + .5 * w for f, w in zip(top[1], v[1])); sec[z] = v   # the step dies away towards the crest
        for n in (a, b): cs += [('side', n, (lines[0], lines[0] + 1, sharp * .35)), ('side', n, (lines[0] + 1, lines[1], sharp))]; le[n] = k
    d.update(rows=[tuple(r) for r in R], sections=dict(sorted(sec.items(), reverse=True)), creases=cs, lean=le); return d


def settle(V, F, creases, turns=4):
    """Subdivision draws a net inwards; move its points out until the finished surface passes through the measurements."""
    want = np.array(V); at = want.copy()
    me = bpy.data.meshes.new('net'); me.from_pydata(V, [], F); me.update()
    a = me.attributes.new('crease_edge', 'FLOAT', 'EDGE'); look = {tuple(sorted(e.vertices)): e.index for e in me.edges}
    for (i, j), k in creases.items(): a.data[look[tuple(sorted((i, j)))]].value = k
    ob = bpy.data.objects.new('net', me); bpy.context.collection.objects.link(ob)
    mod = ob.modifiers.new('s', 'SUBSURF'); mod.levels = mod.render_levels = 3; mod.boundary_smooth = 'PRESERVE_CORNERS'
    for _ in range(turns):
        me.vertices.foreach_set('co', at.astype(np.float32).ravel()); me.update(); bpy.context.view_layer.update()
        fine = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        got = np.array([fine.vertices[i].co[:] for i in range(len(V))]); at += .85 * (want - got)
    bpy.data.objects.remove(ob)
    return [tuple(p) for p in at]


def round_flare(z, out=.012, r=None, reach=.18, y=None, x0=.70):
    """A shape for Net: the fender swells by `out` round a wheel arch and fades over `reach` (the soft flare of a modern coupe)."""
    def f(co):
        if abs(co.x) > x0:
            r_ = r or S.ARCH; d = math.hypot(co.z - z, co.y - (y or S.WR))
            co.x += (1 if co.x > 0 else -1) * out * float(ease((r_ + reach - d) / reach)) * float(ease((abs(co.x) - x0) / .12))
        return co
    return f


# ------------------------------------------------------------------------------------------------ outlines, edges and cuts (as in the R8)

def on(view, pts, r=0.0, step=0.03):
    """A closed outline for a board: 2D points, or points in space seen from that board. Corners rounded, edges kept fine."""
    q = [view.uv(Vector(p)) if len(p) == 3 else p for p in pts]
    return dense(rounded(q, r) if np.any(r) else q, step, True)


def grow(L, d):
    """An outline moved outwards by d (inwards when negative)."""
    L = np.asarray(L, float); a, b = L - np.roll(L, 1, 0), np.roll(L, -1, 0) - L
    n = lambda e: np.stack([e[:, 1], -e[:, 0]], 1) / np.maximum(1e-9, np.linalg.norm(e, axis=1))[:, None]
    m = n(a) + n(b); m /= np.maximum(.5, (m * m).sum(1) / 2)[:, None]
    area = np.sum(L[:, 0] * np.roll(L[:, 1], -1) - np.roll(L[:, 0], -1) * L[:, 1])
    return L + m * d * (1 if area > 0 else -1)


def ribbon(pts, w):
    """The outline of a line w wide."""
    pts = [p for i, p in enumerate(pts) if not i or math.dist(p, pts[i - 1]) > 1e-5]   # (no point twice)
    Q = dense(pts, .03); t = np.gradient(Q, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; n = np.stack([-t[:, 1], t[:, 0]], 1) * w / 2
    return np.concatenate([Q + n, (Q - n)[::-1]])


def bend(pts, r, n=5):
    """An open path with its inner corners rounded; r: one radius per inner corner."""
    Q = [np.asarray(p, float) for p in pts]; out = [Q[0]]
    for a, b, c, q in zip(Q, Q[1:], Q[2:], r):
        u, v = (a - b) / np.linalg.norm(a - b), (c - b) / np.linalg.norm(c - b); q = min(q, np.linalg.norm(a - b) * .48, np.linalg.norm(c - b) * .48)
        out += [(1 - t) ** 2 * (b + u * q) + 2 * t * (1 - t) * b + t * t * (b + v * q) for t in np.linspace(0, 1, n)] if q > 1e-4 else [b]
    return np.array(out + [Q[-1]])


def stand(p, n, lift=0.0):
    """A board standing on the surface at p: x to the right for somebody looking at it, y up along the surface, z outwards."""
    n = Vector(n).normalized(); x = Vector((0, 1, 0)).cross(n).normalized(); y = n.cross(x); p = Vector(p) + n * lift
    return Matrix(((x[0], y[0], n[0], p[0]), (x[1], y[1], n[1], p[1]), (x[2], y[2], n[2], p[2]), (0, 0, 0, 1)))


def wrap(q, skin, M):
    """Bend a flat piece made on the board M (lettering, say) so that it follows the surface."""
    n = Vector((M[0][2], M[1][2], M[2][2]))
    for i, v in enumerate(q.V):
        o = M @ Vector((v[0], v[1], 0)); h = skin.hit(o + n * .05, -n)
        q.V[i] = (o + n * v[2] if h is None else h + skin.normal(h) * v[2])[:]
    return q


def loose(piece, skin):
    """A piece taken out of a skin, as a skin of its own (with the big one's normals)."""
    q = Skin.__new__(Skin); q.ref, q.tree, q.tag = skin.ref, skin.tree, None; q.bm = bmesh.new()
    vs = [q.bm.verts.new(v) for v in piece[0]]
    for f in piece[1]:
        try: q.bm.faces.new([vs[i] for i in f])
        except ValueError: pass
    q.bm.verts.index_update(); q.bm.normal_update()
    return q


def sparse(P, closed, tol):
    """An outline without the points that hardly bend it (for the lighter levels)."""
    P = [Vector(p) for p in P]; n = len(P)
    if tol <= 0 or n < 8: return P

    def run(i, j):
        if j < i + 2: return []
        a, d = P[i], P[j % n] - P[i]; l = max(1e-12, d.length_squared)
        far, k = max(((P[q] - a - d * max(0, min(1, (P[q] - a).dot(d) / l))).length, q) for q in range(i + 1, j))
        return run(i, k) + [k] + run(k, j) if far > tol else []
    h = max(range(n), key=lambda q: (P[q] - P[0]).length) if closed else n - 1
    return [P[i] for i in ([0] + run(0, h) + [h] + run(h, n) if closed else [0] + run(0, h) + [h])]


def sheet(fn, u, v):
    """A skin from a formula: fn(u, v) -> point, over two lists of values."""
    bm = bmesh.new(); G = [[bm.verts.new(fn(a, b)) for b in v] for a in u]
    for i in range(len(u) - 1):
        for j in range(len(v) - 1): bm.faces.new((G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]))
    bm.normal_update()
    if sum(f.normal.x for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:]); bm.normal_update()
    q = Skin.__new__(Skin); q.bm, q.tag = bm, None; q.ref = bm.copy(); q.ref.verts.ensure_lookup_table(); q.ref.faces.ensure_lookup_table(); q.ref.normal_update(); q.tree = BVHTree.FromBMesh(q.ref)
    return q


def rim(loop, skin, closed, r=.0018, d=.016, slot='paint', col=P, wall='trim', wallcol=INK, lift=0.0, inward=None, **kw):
    """The rolled edge of sheet metal: from the open edge it turns a quarter round and runs d down into the gap."""
    Q = straighten(loop, closed=closed); n = len(Q)
    if n < 2 or sum((b - a).length for a, b in zip(Q, Q[1:])) < .002: return  # a crumb where two cuts meet
    k = S.pick(1, 2, 4); rows, nor = [[] for _ in range(k + 2)], [[] for _ in range(k + 2)]
    for i in range(n):
        a, b = (Q[i - 1], Q[(i + 1) % n]) if closed else (Q[max(0, i - 1)], Q[min(n - 1, i + 1)])
        no = skin.normal(Q[i]); t = (b - a).normalized(); out = t.cross(no).normalized(); p = Q[i] + no * lift
        for j in range(k + 1):
            h = PI / 2 * j / k; rows[j].append((p + out * r * math.sin(h) - no * r * (1 - math.cos(h)))[:]); nor[j].append((out * math.sin(h) + no * math.cos(h))[:])
        rows[k + 1].append((p + out * r + (-no if inward is None else inward(p, no, d) if callable(inward) else Vector(inward)) * d)[:]); nor[k + 1].append(out[:])
    R, M = np.array(rows), np.array(nor)
    if closed: R, M = np.concatenate([R, R[:, :1]], 1), np.concatenate([M, M[:, :1]], 1)
    m = R.shape[1]; name = kw.pop('name', 'edges')

    def strip(a, b, slot, col, name):
        V, O = R[a:b].reshape(-1, 3), M[a:b].reshape(-1, 3)
        F = [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(b - a - 1) for j in range(m - 1)]
        s = sum(np.dot(np.cross(V[f[1]] - V[f[0]], V[f[3]] - V[f[0]]), O[f[0]]) for f in F)
        return Part(V, F if s > 0 else [f[::-1] for f in F], slot, col, N=O, name=name, **kw)
    strip(0, k + 1, slot, col, name); strip(k, k + 2, wall, wallcol, name)


def panel(piece, skin, slot, col, lift=0.0, r=.0015, d=.006, name='panel', edge=None, **kw):
    """A separate piece of the body: its face, and rolled edges all round."""
    q = loose(piece, skin); skin.patch(piece, slot, col, lift, name=name, **kw)
    e = edge or (slot, col)
    for loop, closed in rims(q):
        if len(loop) > 2: rim(loop, skin, closed, r, d, *e, wall=e[0] if e[0] != 'glass' else 'trim', wallcol=e[1], lift=lift, name=name, **kw)
    return q


def rims(skin):
    """The open edges of a skin as ordered paths of points: [(points, closed), ...]; the centre line of a half skin is not an edge. Goes from edge to edge round through the faces, so that
    outlines that touch in one point stay apart. (Skin.rims loses its way there and returns the rest as dozens of tiny loops: each got a rolled edge, a row of little black holes.)"""
    middle = lambda e: all(abs(v.co.x) < 1e-4 for v in e.verts); after = {}
    for e in skin.bm.edges:
        if len(e.link_faces) != 1 or middle(e): continue
        l = e.link_loops[0]; q = l.link_loop_next
        for _ in range(200):
            if len(q.edge.link_loops) != 2: break
            q = q.link_loop_radial_next.link_loop_next
        after[l] = q if len(q.edge.link_loops) == 1 and not middle(q.edge) else None
    into = {q for q in after.values() if q is not None}; out = []
    for first in [l for l in after if l not in into] + list(after):
        if first not in after: continue
        run, l = [], first
        while l is not None and l in after: run.append(l); l = after.pop(l)
        closed = l is first; P_ = [q.vert.co.copy() for q in run] + ([] if closed else [run[-1].link_loop_next.vert.co.copy()])
        if closed and sum((P_[i] - P_[i - 1]).length for i in range(len(P_))) < .006: continue   # a pinhole nobody can see
        out.append((P_, closed))
    return out


class Cuts:
    """Openings and shut lines in one skin: first everything is cut, then all the edges are rolled in one go, so that lines
    that meet run into each other."""
    def __init__(s, skin): s.skin, s.all, s.seals, s.paths = skin, [], [], []

    def take(s, L, view, where=None, facing=.05, **style):
        L = np.asarray(L, float); s.all.append((L, view, style))
        return s.skin.cut(L, view, facing=facing, **({'where': where} if where else {}))

    def line(s, pts, view, w=.0084, **style): return s.take(ribbon(pts, w), view, **{'facing': .2, 'r': .0013, **style})

    def fold(s, tol=.0016, extra=None, edges=()):
        """Roll the edges of everything that was cut, and lay the rubber into the gaps. edges: names of net rows where this skin ends and has an edge of its own
        ('cowl': the rear edge of the hood), as (row, how far out along the lines). extra(point) -> style, for anything else."""
        ends = []
        for row, j1, st in edges: ends.append(([s.skin.net.at(row, j) for j in np.linspace(0, j1, 40)], st))
        def edge(co):
            for P, st in ends:
                if co.x < P[-1].x and min((co - (a + (b - a) * max(0, min(1, (co - a).dot(b - a) / max(1e-12, (b - a).length_squared))))).length for a, b in zip(P, P[1:])) < .006: return st
            return extra(co) if extra else None
        def style(co, no):
            best, w = None, tol
            for L, view, st in s.all:
                if -no.dot(view.d) < -.1 or (view.only and not view.only(co)): continue
                if isinstance(view, Strip):  # (a slit: all that lies along it belongs to it, also where the surface folds and the gap is seen at an angle)
                    if abs(view.uv(co)[1]) < L[2][1] * 2.2 + .003 and w > .0008: best, w = st, .0008
                    continue
                q = np.array(view.uv(co)); E = np.roll(L, -1, 0) - L; t = np.clip(((q - L) * E).sum(1) / np.maximum(1e-12, (E * E).sum(1)), 0, 1)
                d = np.min(np.linalg.norm(L + E * t[:, None] - q, axis=1))
                if d < w: best, w = st, d
            if best is not None and best.get('name') == 'archlip' and no.y < -.4: return None
            return best if best is not None else edge(co)
        for loop, closed in rims(s.skin):
            m = len(loop); st = [style((loop[i] + loop[(i + 1) % m]) / 2, s.skin.normal(loop[i])) for i in range(m if closed else m - 1)]
            if closed and all(x is st[0] for x in st):
                if st[0] is not None: rim(loop, s.skin, True, **st[0])
                continue
            if closed:  # start where the kind of edge changes
                k = next(i for i in range(m) if st[i] is not st[i - 1]); loop = loop[k:] + loop[:k + 1]; st = st[k:] + st[:k]
            i = 0
            while i < len(st):
                j = i
                while j + 1 < len(st) and st[j + 1] is st[i]: j += 1
                if st[i] is not None: rim(loop[i:j + 2], s.skin, False, **st[i])
                i = j + 1
        for L, view, r, g, ok in s.seals:
            q = [p for p in dense(L, .03) if not ok or (lambda h: h is not None and ok(h))(s.skin.hit(view.at(p) - view.d * 4, view.d))]
            if len(q) > 1: bead(s.skin, q, view, r, lift=-.0125, closed=False, col=0x08090b, **({'group': g} if g else {}))
        for T, r, g in s.paths:  # the rubber in a slit, left out where a sharp fold in the surface would let it out into the open
            a = np.linspace(0, TAU, S.pick(3, 4, 8), endpoint=False); run = []
            for i in list(range(1, len(T.P) - 1, 1 if S.LEVEL else 2)) + [None]:
                q = None
                if i is not None:
                    way = T.deep(T.P[i], T.N[i], .0125); q = T.P[i] + way * .0125 if way.length > .4 else None
                if q is not None: run.append((q[:], T.N[i][:])); continue
                if len(run) > 2: sweep([v for v, _ in run], [(math.cos(w) * r, math.sin(w) * r) for w in a], 'soft', 0x08090b, up=[u for _, u in run], smooth=80, name='seals', **({'group': g} if g else {}))
                run = []


def bead(skin, L, view, r, slot='soft', col=RUBBER, lift=0.0, closed=True, flat=1.0, n=None, **kw):
    """A rubber seal or a moulding along an outline."""
    if not closed: L = [q for q in L if skin.hit(view.at(q) - view.d * 4, view.d)]
    if len(L) < 2: return
    Q, O = skin.drape(L, view); K = sparse(straighten([Vector(p) for p in Q], closed=closed), closed, S.pick(.0012, .0005, 0)); O = [skin.normal(p) for p in K]
    prof = [(math.cos(a) * r, math.sin(a) * r * flat) for a in np.linspace(0, TAU, n or S.pick(3, 4, 8), endpoint=False)]
    return sweep([(p + o * lift)[:] for p, o in zip(K, O)], prof, slot, col, closed=closed, up=[o[:] for o in O], **{'smooth': 80, 'name': 'seals', **kw})


def screw(M, r, slot='metal', col=S.STEEL, washer=True, plain=False):
    """A flanged Torx screw, standing on the plane z = 0 of M. plain: a simple one, for places nobody looks at closely."""
    if plain: lathe([(r * 1.5, 0), (r * 1.4, .0012), (r * .9, .0014), (r * .8, .0034), (0, .0034)], 8, slot, col, M, name='screws'); return
    if washer: lathe([(r * 1.5, 0), (r * 1.5, .0008), (r * 1.35, .0012), (r * .9, .0014)], 14, slot, col, M, name='screws')
    lathe([(r * .9, .0010), (r * .9, .0026), (r * .72, .0036), (r * .42, .0036)], 12, slot, col, M, name='screws')
    lathe([(r * .42, .0036), (r * .40, .0016), (0, .0016)], 12, slot, 0x0c0d0f, M, shape=lambda a: 1 + .16 * math.cos(6 * a), name='screws')




# ------------------------------------------------------------------------------------------------ wheel arches

def low_angle(up=.020): return math.asin(max(-.9, min(.9, (S.WR - S.CLEAR - up) / S.ARCH)))   # how far below the hub the body still reaches


def arcs(z, r=None, a0=None, a1=None, n=64):
    """The wheel arch as a path seen from the side: (z, y), from the front end round over the top."""
    r = r or S.ARCH; a0 = -low_angle() if a0 is None else a0; a1 = PI - a0 if a1 is None else a1
    return [(z + r * math.cos(a0 + (a1 - a0) * i / n), S.WR + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def side(s, y, z, x=.93):
    """The point of the body's side at height y and length z."""
    return s.hit((3, y, z), (-1, 0, 0)) or s.near((x, y, z))


def turned(q, way):
    """Turn a piece's faces so that they look along way (a direction, or a function of a face's middle)."""
    tot = 0.0
    for f in q.F: a, b, c = q.V[f[0]], q.V[f[1]], q.V[f[2]]; tot += np.dot(np.cross(b - a, c - a), way(a) if callable(way) else way)
    if tot < 0:
        q.F = [f[::-1] for f in q.F]
    return q


def arches(k, where=.6, proud=.0024, slot='paint', col=P):
    """Cut both wheel arches into the side (k: the Cuts of the body). slot, col: finish of the folded edge."""
    for z in (S.AXF, S.AXR):
        A = arcs(z, n=S.pick(32, 64, 96)); k.take(A + [(A[-1][0], .02), (A[0][0], .02)], SV, where=lambda q: q.x > where, facing=-2, r=.0012, d=.034, slot=slot, col=col, wall=slot, wallcol=col, lift=proud, inward=(-1, 0, 0), name='archlip')


ARCHBANDS = {  # what runs round a wheel arch: (outwards from its edge, height over the body)
    'flat': [(0, .0024), (.0112, .0024), (.0119, .0021), (.0122, .0010), (.0124, -.0008)],                                         # a thin crisp lip
    'roll': [(0, .0024), (.0030, .0052), (.0080, .0064), (.0130, .0050), (.0175, .0020), (.0195, -.0008)],                             # a rolled bead (classics)
    'edge': [(0, .0110), (.0040, .0118), (.0200, .0070), (.0260, .0016), (.0275, -.0010)],                                             # a flicked-out edge
    'cladding': [(0, .0080), (.0040, .0092), (.0500, .0092), (.0540, .0076), (.0548, -.0012)],                                         # a broad plastic band (off-roaders)
    'overfender': [(0, .0330), (.0060, .0335), (.0400, .0170), (.0560, .0080), (.0660, .0052), (.0672, .0040), (.0675, -.0012)]}       # a bolted-on extension


def arch_band(s, z, kind='flat', slot='paint', col=P, wide=1.0, high=1.0, bolts=0, a0=None, name='archlip'):
    """The trim round a wheel arch, laid on the body: kind = a name from ARCHBANDS or a profile [(outwards, height)]. wide, high: scale it. bolts: how many screws."""
    prof = [(a * wide, b * (high if b > 0 else 1)) for a, b in (ARCHBANDS[kind] if isinstance(kind, str) else kind)]; soft = kind in ('flat', 'roll', 'edge') or not isinstance(kind, str); a0 = -(low_angle() - (.012 if soft else .060)) if a0 is None else a0
    A = np.linspace(a0, PI - a0, S.pick(20, 44, 150)); R = []
    if prof[0][1] > .004: prof = [(0, -.004)] + prof
    if not S.LEVEL and len(prof) > 4: prof = [prof[0], prof[1], prof[len(prof) // 2], prof[-1]]
    base = {}

    def spot(a, r):
        if (a, r) not in base: q = (S.WR + (S.ARCH + r) * math.sin(a), z + (S.ARCH + r) * math.cos(a)); q = (max(S.CLEAR + .012, q[0]), q[1]); p = side(s, *q); base[(a, r)] = p, s.normal(p), float(ease((min(a, PI - a) - a0) / .16)) if soft else 1.0
        return base[(a, r)]
    for r, h in prof: R.append([(lambda pn: (pn[0] + pn[1] * (h * pn[2] - .0006 * (1 - pn[2])))[:])(spot(a, r)) for a in A])   # (the thin ones run out softly at the bottom)
    g = turned(grid(np.array(R), slot, col, name=name, smooth=32), (1, 0, 0))
    if bolts and S.LEVEL:
        r = prof[-3][0] - .010 * wide
        for a in np.linspace(a0 + .10, PI - a0 - .10, bolts):
            p, n, _ = spot(a, r); h = float(np.interp(r, [q[0] for q in prof], [q[1] for q in prof])); screw(stand(p, n, h - .0004), .0046, 'metal', 0x9aa0a8)
    return g


def arch_feet(s, z, slot='paint', col=P, dark=0x0d0e11):
    """The four corners where an arch meets the underside: the folded edge runs neatly round into the floor, and a dark wall closes the body's hollow section behind it.
    slot, col: the finish of the edge (as for arches)."""
    XI = (S.XWF - S.TYREF / 2 if z > 0 else S.XWR - S.TYRER / 2) - .102; low = S.WR - S.ARCH * math.sin(low_angle())
    for d in (-1, 1):
        zc = lambda y: z + d * S.ARCH * math.sqrt(max(0, 1 - ((max(y, low) - S.WR) / S.ARCH) ** 2)); hi = S.CLEAR + .105; pts, x9 = [], None
        for y in np.linspace(hi, S.CLEAR - .004, 56):  # down the body's own section until it has turned under
            h = s.hit((3, y, zc(y) + d * .0035), (-1, 0, 0))
            if h is None or (x9 is not None and h.x < x9 - .030) or h.x < XI + .06: break
            x9 = h.x; pts.append((h.x, y))
        if len(pts) < 4: continue
        x, y = pts[-1]; pts.append((x - .014, y - .0015)); keep = [pts[0]] + [pts[i] for i in range(S.pick(14, 5, 2), len(pts) - 5, S.pick(14, 5, 2))] + pts[-5::2]
        n = lambda i: Vector((keep[min(i + 1, len(keep) - 1)][1] - keep[max(0, i - 1)][1], keep[max(0, i - 1)][0] - keep[min(i + 1, len(keep) - 1)][0])).normalized() * -1   # outwards in the section
        rows = [[(x + n(i).x * h, y + n(i).y * h, zc(y) + d * q) for h, q in ((-.004, .0060), (.0016, .0054), (.0026, .0030), (.0018, .0004), (-.0010, -.0008), (-.036 + .024 * float(ease((i / (len(keep) - 1) - .3) / .5)), -.0008))] for i, (x, y) in enumerate(keep)]
        turned(grid(np.array(rows), slot, col, name='archfoot', smooth=40), (.5, 0, -d))
        W = [(x + n(i).x * -.004, y + n(i).y * -.004) for i, (x, y) in enumerate(keep)]; W = np.array([[(x - .02, y, zc(y) + d * .010), (XI - .025, y, zc(y) + d * .010)] for x, y in W]); turned(grid(W, 'trim', dark, name='archfoot', smooth=30), (0, 0, -d))


def liner(s, z, col=0x0c0d10):
    """The wheel house: a ribbed plastic liner that takes over from the arch's folded edge, with its screws, and the inner wall with rubber-lipped
    openings where the shaft, the steering, the arms and the damper pass."""
    al, bot = low_angle(), S.CLEAR + .012; A = np.linspace(-al - .035, PI + al + .035, S.pick(18, 36, 210)); m = S.pick(3, 5, 22)
    XI = (S.XWF - S.TYREF / 2 if z > 0 else S.XWR - S.TYRER / 2) - .102
    top = lambda x, y, q: min(y, (s.hit((x, 4, q), (0, -1, 0)) or Vector((0, 9, 0))).y - .014)
    rows = []
    for a in A:
        y, q = S.WR + S.ARCH * math.sin(a), z + S.ARCH * math.cos(a); x0 = side(s, max(S.CLEAR + .030, y), q, .95).x - .030
        h = float(ease((abs(((a / .131) % 1) - .5) - .16) / .10)) if S.LEVEL == 2 else 0; row = []
        for u in np.linspace(0, 1, m):
            g = float(ease((abs(((u * 5) % 1) - .5) - .36) / .08)) if S.LEVEL == 2 else 0
            r_ = S.ARCH + .0055 + (.0045 * h * float(ease(u / .10)) * float(ease((1 - u) / .10))) * (1 - g) + .012 * float(ease(u / .3)); X = x0 + (XI - x0) * u
            yy = S.WR + r_ * math.sin(a); row.append((X, max(bot, top(X, yy, z + r_ * math.cos(a)) if yy > S.WR + .6 * S.ARCH else yy), z + r_ * math.cos(a)))
        rows.append(row)
    mid = np.array([.75, S.WR, z]); turned(grid(np.array(rows), 'trim', col, name='liner', smooth=50), lambda p: mid - p)
    k = S.pick(16, 28, 72); W = []; c = S.ARCH / .384; O = S.ARCH + .0195
    for r_, x in ((O, XI + .0015), (S.ARCH - .01, XI - .0015), (.30 * c, XI - .005), (.275 * c, XI - .019), (.12 * c, XI - .019), (.001, XI - .019)):
        W.append([(lambda q: (x if q == r_ else XI + .0015, S.WR + q * math.sin(a), z + q * math.cos(a)))(min(r_, (S.WR - bot) / max(1e-6, -math.sin(a)))) for a in np.linspace(0, TAU, k, endpoint=False)])
    w = grid(np.array(W), 'trim', 0x090a0c, wrap=True, name='liner'); Part.all.remove(w); turned(w, (1, 0, 0))
    wall = Skin.__new__(Skin); wall.bm, wall.tag = bmesh.new(), None; vs = [wall.bm.verts.new(v) for v in w.V]
    for f in w.F: wall.bm.faces.new([vs[i] for i in f])
    wall.bm.normal_update(); wall.ref = wall.bm.copy(); wall.ref.verts.ensure_lookup_table(); wall.ref.faces.ensure_lookup_table(); wall.ref.normal_update(); wall.tree = BVHTree.FromBMesh(wall.ref)
    g, y0 = 1 if z > 0 else -1, S.WR - .350
    ring = lambda y, dz, r_: [(z + g * dz + r_ * math.cos(a), y0 + y + r_ * math.sin(a)) for a in np.linspace(0, TAU, S.pick(8, 12, 36), endpoint=False)]
    slot = lambda ya, yb, d0, d1, r_: rounded([(z + g * a, y0 + b) for a, b in ((d0, ya), (d1, ya), (d1, yb), (d0, yb))][::g], r_, S.pick(1, 2, 6))
    for O in () if not S.LEVEL else (ring(.350, 0, .038), ring(.305, -.094, .031), slot(.182, .226, -.122, -.056, .018), slot(.182, .226, .062, .128, .018), slot(.448, .606, -.032, .094, .030), slot(.478, .546, -.122, -.044, .022)):
        wall.cut(O, SV, facing=-2)
        if S.LEVEL: bead(wall, O, SV, .0046, lift=.0012, n=S.pick(3, 4, 10), name='liner')
    wall.part('trim', 0x090a0c, name='liner')
    b = lathe([(.33 * c, XI - .115), (0, XI - .115)], S.pick(8, 16, 32), 'trim', 0x040405, Matrix.Translation((0, S.WR, z)) @ Matrix(((0, 0, 1, 0), (0, 1, 0, 0), (-1, 0, 0, 0), (0, 0, 0, 1))), name='liner'); b.V[:, 1] = np.maximum(b.V[:, 1], bot + .002); turned(b, (1, 0, 0))
    if S.LEVEL == 2:
        for a in np.linspace(-.42 * al / .62, PI + .42 * al / .62, 13):
            for f in (.12, .86):
                e = side(s, max(S.CLEAR + .030, S.WR + S.ARCH * math.sin(a)), z + S.ARCH * math.cos(a)); X = (e.x - .030) * (1 - f) + XI * f; r_ = S.ARCH + .0035 + .012 * float(ease(f / .3)); d = Vector((0, -math.sin(a), -math.cos(a)))
                p = Vector((X, S.WR, z)) - d * r_; p.y = min(p.y, top(p.x, p.y, p.z))
                if p.y > S.CLEAR + .030: screw(frame(p, (1, 0, 0), d.cross(Vector((1, 0, 0)))), .0062, 'trim', 0x1b1d21, plain=True)


# ------------------------------------------------------------------------------------------------ shut lines

def flat(view, pts): return np.array([view.uv(Vector(p)) for p in pts])


def fillet(paths, r):
    """Join paths (each ends about where the next begins) with rounded corners; r: one radius, or one per joint."""
    P = [[np.asarray(q, float) for q in p] for p in paths]; r = r if hasattr(r, '__len__') else [r] * (len(P) - 1)

    def trim(p, d):  # take d off the end of p
        while len(p) > 1:
            l = np.linalg.norm(p[-1] - p[-2])
            if l >= d or len(p) == 2: t = min(.98, d / max(1e-9, l)); return p[:-1] + [p[-1] + (p[-2] - p[-1]) * t]
            d -= l; p = p[:-1]
        return p
    out = []
    for i, p in enumerate(P):
        if i:
            c = (P[i - 1][-1] + p[0]) / 2; q = trim(p[::-1], r[i - 1])[::-1] if r[i - 1] > 0 else p; a, b = out[-1], q[0]
            if r[i - 1] > 0: out += [(1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * b for t in np.linspace(0, 1, S.pick(5, 7, 15))[1:-1]]
            p = q
        out += trim(p, r[i]) if i < len(r) and r[i] > 0 else p
    keep = [out[0]]
    for q in out[1:]:
        if np.linalg.norm(q - keep[-1]) > 1e-5: keep.append(q)
    return np.array(keep)


GAP = .0062   # how wide the gaps between the panels are


def shut(k, pts, view, w=None, seal=True, **kw):
    """A shut line along pts (on the board, or points in space), with rubber at the bottom of the gap."""
    L = np.array([view.uv(Vector(p)) if len(p) == 3 else p for p in pts], float); k.line(L, view, w or GAP, **kw)
    if seal: k.seals.append((L, view, (w or GAP) * .62, kw.get('group'), kw.get('where')))
    return L


class Strip:
    """A narrow band of the surface along a path in space, as a board of its own: u runs along the path, v across it. (What slit() cuts with, and how its edges are found again.)"""
    only, d = None, Vector((0, 0, 0))

    def __init__(s, skin, pts, step, ends=.008):
        P_ = [Vector(p) for p in dense([p[:] for p in pts], step)]; P_ = [p for i, p in enumerate(P_) if not i or (p - P_[i - 1]).length > 1e-5]; n = len(P_)
        N_ = [skin.normal(p) for p in P_]; N_ = [sum((N_[j] for j in range(max(0, i - 2), min(n, i + 3))), Vector()).normalized() for i in range(n)]   # round a sharp bend the band turns over a few steps
        P_ = [P_[0] + (P_[0] - P_[1]).normalized() * ends] + P_ + [P_[-1] + (P_[-1] - P_[-2]).normalized() * ends]; N_ = [N_[0]] + N_ + [N_[-1]]; n += 2
        s.skin, s.P, s.N = skin, P_, N_; T = [(P_[min(n - 1, i + 1)] - P_[max(0, i - 1)]).normalized() for i in range(n)]; s.B = [N_[i].cross(T[i]).normalized() for i in range(n)]; s.k = []
        for i in range(n):  # wider at a corner, so that the band keeps its width
            c = (P_[i] - P_[i - 1]).normalized().dot((P_[i + 1] - P_[i]).normalized()) if 0 < i < n - 1 else 1; s.k.append(1 / math.sqrt(max(.35, (1 + c) / 2)))
        s.A = np.array([p[:] for p in P_]); s.E = np.diff(s.A, axis=0); s.l = np.linalg.norm(s.E, axis=1); s.S = np.concatenate([[0], np.cumsum(s.l)]); s.Bn = np.array([b[:] for b in s.B])

    def deep(s, p, no, d):
        """Which way (and what share of d) an edge at p can turn in without coming out on the other side, where the body is thin: at the sharp end of a roof, say."""
        i = int(np.argmin(((s.A - np.array(p[:])) ** 2).sum(1))); way = -(s.N[i] + no).normalized()
        for u in (1, .7, .45, .25):
            q = p + way * d * u; e = s.skin.near(q)
            if (q - e).dot(s.skin.normal(e)) < -.25 * d * u: return way * u
        return way * .12

    def uv(s, p):
        q = np.array(p[:]) - s.A[:-1]; f = np.clip((q * s.E).sum(1) / s.l ** 2, 0, 1); r = q - s.E * f[:, None]; d = (r * r).sum(1); i = int(np.argmin(d))
        return (1e3, 1e3) if d[i] > .0009 else (float(s.S[i] + s.l[i] * f[i]), float(r[i] @ (s.Bn[i] * (1 - f[i]) + s.Bn[i + 1] * f[i])))


def slit(k, pts, w=None, seal=True, group=None, **style):
    """A shut line along points in space, in one piece round any bend: over the edge of a roof, across a corner, from the top of the tail down its back. pts must lie on (or near) the surface."""
    skin = k.skin; bm = skin.bm; w = w or GAP; h = w / 2; T = Strip(skin, [skin.near(Vector(p)) for p in pts], S.pick(.030, .018, .010)); n = len(T.P); kd = KDTree(n - 1)
    mid = [(T.P[i] + T.P[i + 1]) / 2 for i in range(n - 1)]; [kd.insert(m, i) for i, m in enumerate(mid)]; kd.balance(); home = [set() for _ in mid]; wide = max(T.l) / 2 + w
    for f in bm.faces:
        c = f.calc_center_median(); near = kd.find(c)
        if near[2] > .12: continue
        r = max((v.co - c).length for v in f.verts) + wide
        if near[2] < r:
            for _, i, _ in kd.find_range(c, r): home[i].add(f)
    gone = []
    for i in range(n - 1):
        p, q, a, b = T.P[i], T.P[i + 1], T.B[i] * T.k[i] * h, T.B[i + 1] * T.k[i + 1] * h; no = (T.N[i] + T.N[i + 1]).normalized(); run = (q - p).normalized(); across = no.cross(run).normalized(); l = (q - p).length
        plane = lambda u, v: (u, (v - u).cross(no).normalized()); left, right = plane(p + a, q + a), plane(q - b, p - b); start, stop = (p, T.B[i].cross(T.N[i]).normalized()), (q, T.N[i + 1].cross(T.B[i + 1]).normalized())
        start, stop = [(o, m if m.dot(run) * g > 0 else -m) for (o, m), g in ((start, -1), (stop, 1))]; left, right = [(o, m if m.dot(across) * g > 0 else -m) for (o, m), g in ((left, 1), (right, -1))]   # all four look outwards
        live = {f for f in home[i] if f.is_valid and abs((f.calc_center_median() - p).dot(no)) < .05 and f.normal.dot(no) > -.2}
        for co, m in (left, right, start, stop):
            hit = []
            for f in live:
                d = [(v.co - co).dot(m) for v in f.verts]
                if max(d) < 1e-6 or min(d) > -1e-6: continue
                u = [(v.co - p).dot(run) for v in f.verts]; x = [(v.co - p).dot(across) for v in f.verts]
                if max(u) < -1e-5 or min(u) > l + 1e-5 or max(x) < -h * 1.7 or min(x) > h * 1.7: continue
                hit.append(f)
            if not hit: continue
            later = [j for j in range(i + 1, min(n - 1, i + 40)) if any(f in home[j] for f in hit)]; before = set(hit)
            r = bmesh.ops.bisect_plane(bm, geom=list({v for f in hit for v in f.verts}) + list({e for f in hit for e in f.edges}) + hit, dist=1e-6, plane_co=co, plane_no=m)
            new = {g for g in r['geom'] if isinstance(g, bmesh.types.BMFace)}; live = {f for f in live if f.is_valid} | new
            for j in later: home[j] |= new
        off_ = lambda c: (c - p - run * max(0, min(l, (c - p).dot(run)))).length   # nothing that is not at the line itself, however the surface folds here
        out = [f for f in live if f.is_valid and off_(f.calc_center_median()) < h * 1.8 + .004 and all((f.calc_center_median() - co).dot(m) < 0 for co, m in (left, right, start, stop))]
        if out: bmesh.ops.delete(bm, geom=out, context='FACES'); gone += out
    L = T.S[-1]; k.all.append((np.array([(-.01, -h), (L + .01, -h), (L + .01, h), (-.01, h)]), T, {'r': .0013, 'd': .013, 'inward': T.deep, **({'group': group} if group else {}), **style}))
    if seal: k.paths.append((T, w * .62, group))
    return T


def seam(k, pts, w=None, bend_=32, reach=.16, **kw):
    """A shut line along points in space (for example NET.path([...])), wherever the surface turns: see slit."""
    kw.pop('facing', None); kw.pop('where', None); return slit(k, pts, w, **kw)


def door(k, front, rear, bottom=None, r=(.035, .040), over=None, kc=None, shared=False):
    """The door's shut line on the side. front, rear: its edges from top to bottom [(z, y), ...], bottom: height of the lower edge (default: just over the sill).
    over: how the front edge goes on over the top of the fender to the foot of the pillar, seen from above [(x, z), ...] (begin it where the side view stops); kc: the Cuts of the glasshouse, if it ends there.
    Returns the outline (z, y). Call it twice for four doors: the rear door gets the front door's rear edge as its front, with shared=True (one gap between the two, not two), and its rear edge
    runs round the wheel arch (see arch_side)."""
    y = S.CLEAR + .130 if bottom is None else bottom; a, b = spline(front, 5).tolist(), spline(rear, 5).tolist()[::-1]
    down = lambda p, q: p[0] + (p[0] - q[0]) * (y - p[1]) / (p[1] - q[1])   # both edges carry straight on to the bottom line
    za, zb = down(a[-1], a[-2]), down(b[0], b[1]); L = fillet([a + [(za, y)], [(za, y), (zb, y)], [(zb, y)] + b], r)
    cut = L
    if shared: i = next(i for i, p in enumerate(L) if p[1] < y + r[0] * 1.02); cut = L[max(0, i - 1):]   # only from the corner on
    shut(k, cut, SV)
    if over:
        for q_, kw in ((k, {}), (kc, SHELL)):
            if q_: shut(q_, spline(over, 5), TV, facing=.12, where=lambda q: q.x > .5 and q.y > front[0][1] - .012, **kw)
    return L


def arch_side(z, r=.050, y0=None, y1=None, d=1, n=9):
    """The edge of a rear door that runs round the wheel arch at z: points (z, y) from y1 down to y0, r outside the arch; d: +1 in front of the wheel."""
    y0, y1 = S.CLEAR + .16 if y0 is None else y0, S.WR + .8 * S.ARCH if y1 is None else y1; R = S.ARCH + r
    return [(z + d * math.sqrt(max(0, R * R - (y - S.WR) ** 2)), y) for y in np.linspace(y1, y0, n)]


def hood(k, line=2.5, back='cowl', front=.25, r=.05, front_r=None, over=None, i1=None):
    """The hood's shut line: along the net's line (fractions allowed) from the foot of the windscreen forward to row `front`, and across to the middle.
    over: a list [(row, line), ...] to run elsewhere, for example out over the fenders (a clamshell). The hood's rear edge is the end of the body's skin."""
    n = k.skin.net; b = n.names[back] if isinstance(back, str) else back
    A = n.path(over or [(b + .02, line), ((b + front) / 2, line), (front, line)], 14); L0 = over[-1][1] if over else line; B = [n.at(front, j) for j in np.linspace(L0, 0, 14)] + [n.at(front, 0) * 1]
    B[-1] = Vector((-.05, B[-1].y, B[-1].z)); L = fillet([flat(TV, A), flat(TV, B)], r if front_r is None else front_r); shut(k, L, TV, facing=.05); return L


def trunk(k, line=2.1, start=.02, end=-.3, r=.05):
    """The boot lid's shut line on the deck: from the foot of the rear window (start metres behind it) along the net's line to row `end` (counted from the tail) and across."""
    n = k.skin.net; e = n.N - 1 + end; d = n.deck
    F = [n.off(d, j, start, 0) for j in np.linspace(0, line, 12)]; F[0] = Vector((-.05, F[0].y, F[0].z)); A = [n.off(d, line, start, 0)] + n.path([(d + .5, line), ((d + e) / 2, line), (e, line)], 10); B = [n.at(e, j) for j in np.linspace(line, 0, 12)]; B[-1] = Vector((-.05, B[-1].y, B[-1].z))
    L = fillet([flat(TV, F), flat(TV, A), flat(TV, B)], r); shut(k, L, TV, facing=.05); return L


def tailgate(k, kc, line=2.2, end=6, r=.05, view=None, top=None):
    """The hatch of a hot hatch, estate or off-roader: a shut line from the roof's rear edge (row `top` of the glasshouse, 'roofend' if there is one), down outside the rear window and down the
    tail to level `end` of the rear face. k, kc: the Cuts of the body and of the glasshouse. Returns the outline on the board (seen from behind and above)."""
    n = k.skin.net; view = view or Board((0, -.55, .83)); top = n.names.get('roofend', n.names['header'] + 2) if top is None else n.names[top] if isinstance(top, str) else top
    sk, sc = k.skin, kc.skin

    def lane(i):  # down the pillar the line keeps clear of the pillar's own edge (net line 2): on the edge itself it would jump from one side to the other
        a, b = n.at(i, 2), n.at(i, line); way = (n.at(i, 3) - a).normalized(); clear = .024 * (1 - ((i - top) / max(1e-6, n.deck - top)) ** 3); return sc.near(sc.near(a) + way * clear) if (b - a).length < clear else sc.near(b)
    side_ = [lane(i) for i in np.linspace(top, n.deck, 25)]; row = [sc.near(n.at(top, j)) for j in np.linspace(0, 1.97, 12)]
    bend_ = sc.normal(sc.near(n.at(top + .3, 1.8))).angle(sc.normal(side_[3]), 0); cab = turn3(row + [side_[0]], side_, r if bend_ < math.radians(50) else .014)   # a tight corner behind a sharp edge
    f = [n.G[('r', j, end)] for j in range(5)]; x = n.at(n.N - 1, line).x; low = [Vector(np.array([np.interp(u, [q[0] for q in f], [q[a] for q in f]) for a in range(3)])) for u in np.linspace(x, 0, 12)]
    top_ = n.at(n.N - 1, line); down = [sk.hit((x + (low[0].x - x) * u, top_.y - .012 - (top_.y - .012 - low[0].y) * u, -9), (0, 0, 1)) for u in np.linspace(0, 1, 9)]
    tail_ = turn3(n.path([(n.deck, line), (n.N - 1, line)], 8)[1:-1] + [q for q in down if q is not None], low, r)
    cab, tail_ = [[Vector(q) for q in dense([p[:] for p in P_], .012)] for P_ in (cab, tail_)]; m = len(cab)   # the two halves run as one calm line over the foot of the glasshouse
    for lam in (6e-5, 1.5e-5):
        Q = [sc.near(p) for p in cab] + [sk.near(p) for p in tail_]; Q = [p for i, p in enumerate(Q)]; hold = [50 if i in (0, len(Q) - 1) else 1 for i in range(len(Q))]
        for i in range(1, len(Q)):
            if (Q[i] - Q[i - 1]).length < .002: Q[i] = Q[i - 1] + (Q[min(len(Q) - 1, i + 1)] - Q[i - 1]).normalized() * .002
        Q = [Vector(q) for q in fairing([q[:] for q in Q], lam, hold)]; cab, tail_ = Q[:m], Q[m:]
    foot = sk.near((cab[-1] + tail_[0]) / 2); far_ = lambda P_: [p for p in P_ if (p - foot).length > .009]
    slit(kc, far_(cab) + [foot], group='shell'); slit(k, [foot] + far_(tail_)); return flat(view, cab)


def turn3(a, b, r):
    """Two paths in space joined with a rounded corner (a ends about where b begins)."""
    return [Vector(q) for q in fillet([[p[:] for p in a], [p[:] for p in b]], r)]


class Board(View):
    """A drawing board square to a direction d (pointing into the car) with u = the car's x."""
    def __init__(s, d, o=(0, 0, 0), only=None):
        s.d = Vector(d).normalized(); s.u = Vector((1, 0, 0)); s.u = (s.u - s.d * s.u.dot(s.d)).normalized(); s.v = s.d.cross(s.u); s.v = s.v if s.v.y + s.v.z * .001 > 0 else -s.v; s.o = Vector(o); s.only = only


def facing(skin, p):
    """A board standing square to the surface at p (round things drawn on it come out round); its origin is p."""
    p = Vector(p); n = skin.normal(p); B = View(-n, o=p); return B


# ------------------------------------------------------------------------------------------------ glass

SHELL = dict(group='shell')


def screen_outline(net, end='front', gap=.050, pillar=.045, top=.030, head='header', r=(.045, .055), view=None):
    """The outline of the windscreen (end='front') or the rear window ('rear') on a board, built from the net's lines.
    gap: from the foot of the glasshouse up to the glass, pillar: how much of the pillar shows beside it, top: distance from row `head` (towards the foot),
    r: corner radii at the foot and at the top. Returns (outline, board)."""
    f = 1 if end == 'front' else -1; view = view or TV; foot = net.cowl if f > 0 else net.deck; h = net.names[head] if isinstance(head, str) else head
    pil = pillar if callable(pillar) else lambda t: pillar
    low = [net.off(foot, j, f * gap, 0) for j in np.linspace(0, 1.0, 7)] + [net.off(net.at and foot, j, f * gap, 0) for j in np.linspace(1.15, 2 - .001, 7)]
    rows = np.linspace(foot, h, 14)[1:-1]; side_ = [net.off(i, 2, 0, -pil(k / 11)) for k, i in enumerate(rows)]
    up = [net.off(h, j, -f * top, 0) for j in np.linspace(2 - .001, 0, 12)]
    # bring the three edges to their common corners
    def corner(a, b, c):  # the point of path a (from its end) that lies on the extension of b
        return Vector(b) + (Vector(b) - Vector(c)).normalized() * 0
    A, B, C = flat(view, low), flat(view, side_), flat(view, up)
    A, B = meet(A, B); B, C = meet(B, C)
    A[0], C[-1] = (-.05, A[0][1]), (-.05, C[-1][1])
    return dense(fillet([A, B, C], r), .02, True), view


def meet(A, B):
    """Trim (or lengthen) two open 2D paths so that A ends exactly where B begins: where they cross."""
    A, B = [np.asarray(q, float) for q in A], [np.asarray(q, float) for q in B]
    a = [A[0]] + A[1:] + [A[-1] + (A[-1] - A[-2]) * 40]; b = [B[0] + (B[0] - B[1]) * 40] + B
    best = None
    for i in range(len(a) - 2, -1, -1):
        for j in range(len(b) - 1):
            p, r, q, s_ = a[i], a[i + 1] - a[i], b[j], b[j + 1] - b[j]; k = r[0] * s_[1] - r[1] * s_[0]
            if abs(k) < 1e-14: continue
            t, u = ((q[0] - p[0]) * s_[1] - (q[1] - p[1]) * s_[0]) / k, ((q[0] - p[0]) * r[1] - (q[1] - p[1]) * r[0]) / k
            if -1e-9 <= t <= 1 + 1e-9 and -1e-9 <= u <= 1 + 1e-9:
                x = p + r * t; d = abs(i + t - (len(A) - 1)) + abs(j + u - 1)
                if best is None or d < best[0]: best = d, i, j, x
    if best is None: m = (A[-1] + B[0]) / 2; return np.array(A[:-1] + [m]), np.array([m] + B[1:])
    _, i, j, x = best; return np.array(A[:i + 1] + [x]), np.array([x] + B[j:])


def pane(c, k, L, view, tint=0x5f6a78, frit=.030, sunk=.0022, dots=True, seal=.0032, edge=None, facing=.05, where=None, name='windscreen', heater=0, **kw):
    """A sheet of glass let into the glasshouse: opening, glass, its black printed border with a fade of dots, rubber round it. frit: width of the border (0 none), or
    (sides and top, foot). heater: number of heating wires (rear window). edge: (slot, colour) of a bright or black trim strip round it."""
    kw = {**SHELL, **kw}; L = np.asarray(L, float); inner = None
    if np.any(frit):
        f1, f2 = frit if hasattr(frit, '__len__') else (frit, frit); inner = grow(L, -f1)
        if f2 != f1: out = grow(L, 1) - L; dn = out[:, 1] / np.maximum(1e-9, np.linalg.norm(out, axis=1)) * (1 if name == 'windscreen' and view is TV else -1); inner = grow(L, -(f1 + (f2 - f1) * ease((dn - .1) / .75))[:, None])
        on_axis = L[:, 0] < -.01; inner[on_axis, 0] = -.05; c.cut(inner, view, keep=True, facing=facing, **({'where': where} if where else {}))
    g = k.take(L, view, facing=facing, where=where, r=.0015, d=.012, **kw, name=name + 'edge')
    if inner is None: c.patch(g, 'glass', tint, -sunk, name=name, **kw)
    else:
        q = [inside(inner, view.uv(sum((g[0][i] for i in f), Vector()) / len(f))) for f in g[1]]
        c.patch((g[0], [f for f, a in zip(g[1], q) if a]), 'glass', tint, -sunk, name=name, **kw); c.patch((g[0], [f for f, a in zip(g[1], q) if not a]), 'gloss', 0x050608, -sunk, name='frit', **kw)
    rim_ = [q for q in L if q[0] > -.02]; run = rim_
    if edge: bead(c, run, view, .0055, slot=edge[0], col=edge[1], lift=.0002, closed=False, flat=.6, **{**kw, 'name': 'brightwork'})
    elif seal: bead(c, run, view, seal, lift=-.0012, closed=False, **kw)
    if inner is not None and dots and S.LEVEL == 2:
        for n, (off, size) in enumerate(((.0035, .0021), (.0085, .0016), (.0130, .0011))):
            D = dense([q for q in grow(inner, -off) if q[0] > 0], .0072); D = D + (D[1] - D[0]) * (.5 if n == 1 else 0); V, F = [], []
            for q in D:
                if q[0] < 0: continue
                p = c.hit(view.at(q) - view.d * 4, view.d)
                if p is None: continue
                no = c.normal(p); a = no.cross(Vector((1, 0, 0))).normalized(); b = no.cross(a); i = len(V); p = p - no * (sunk - .0006); V += [(p + a * size * math.cos(h) + b * size * math.sin(h))[:] for h in np.arange(6) * TAU / 6]; F.append(tuple(range(i, i + 6)))
            q = Part(V, F, 'gloss', 0x050608, name='fritdots', **kw)
            if len(F) and np.dot(np.cross(q.V[1] - q.V[0], q.V[2] - q.V[0]), -np.array(view.d)) < 0: q.F = [f[::-1] for f in q.F]
    if heater and S.LEVEL:
        lo, hi = inner[:, 1].min(), inner[:, 1].max(); n = heater if S.LEVEL == 2 else max(4, heater // 2)
        for v in np.linspace(lo, hi, n + 2)[1:-1]:
            x1 = max([a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]) for a, b in zip(inner, np.roll(inner, -1, 0)) if (a[1] - v) * (b[1] - v) < 0] or [0])
            if x1 < .1: continue
            X = np.linspace(0, x1 - .004, S.pick(3, 7, 16)); Q = [c.hit(view.at((x, v)) - view.d * 4, view.d) for x in X]
            if any(q is None for q in Q): continue
            N_ = [c.normal(q) for q in Q]; w = .0011; R = [[(q - n_ * (sunk - .0007) + Vector((0, 1, 0)).cross(Vector((1, 0, 0))).cross(n_) * 0 + n_.cross(Vector((1, 0, 0))).normalized() * o)[:] for q, n_ in zip(Q, N_)] for o in (-w, w)]
            turned(grid(np.array(R), 'gloss', 0x4a3324, name='heater', **kw), -np.array(view.d))
    return g


def dlo(net, front, rear, sill=.010, rail=.030, r=(.02, .02, .03, .02), n=16):
    """The outline of the side windows seen from the side, held parallel to the belt line and the roof's edge. front, rear: the slanting ends as ((z, y) at the bottom,
    (z, y) at the top) or lists of points from bottom to top. sill: above the belt, rail: below the roof's edge. r: radii (front foot, front top, rear top, rear foot)."""
    z1, z0 = max(q[0] for q in front) + .15, min(q[0] for q in rear) - .15; i0, i1 = max(net.cowl + .02, net.rowat(z1, 4)), min(net.deck - .05, net.rowat(z0, 4)); u0, u1 = max(net.cowl + .3, net.rowat(z1, 2)), min(net.deck - .2, net.rowat(z0, 2))
    low = flat(SV, [net.off(i, 4, 0, -sill) for i in np.linspace(i0, i1, n)]); up = flat(SV, [net.off(i, 2, 0, rail) for i in np.linspace(u0, u1, n)])
    f, b = [np.array(q, float) for q in (front, rear)]; f, b = spline(f, 6) if len(f) > 2 else f, spline(b, 6) if len(b) > 2 else b
    A, B = meet(f, up); B, C = meet(B, b[::-1]); C, D = meet(C, low[::-1]); D, A = meet(D, A)
    L = fillet([A, B, C, np.concatenate([D, D[-1:]])], (r[1], r[2], r[3])); cut_ = fillet([L[len(L) // 3 * 2:], L[:len(L) // 3]], r[0]) if r[0] > 0 else None
    return dense(L if cut_ is None else np.concatenate([L[len(L) // 3:len(L) // 3 * 2], cut_]), .02, True)


def below_horizon(c, L, least=.30):
    """Where an outline (z, y) comes so close to the edge of a round roof that the surface is seen nearly edge-on from the side, let it down a little: a cut there would tear into the roof."""
    L = np.array(L, float); d = np.zeros(len(L)); mid = L[:, 1].mean()
    for i, (z, y) in enumerate(L):
        if y < mid: continue
        while d[i] < .06:
            h = c.hit((3, y - d[i], z), (-1, 0, 0))
            if h is not None and c.normal(h).x > least: break
            d[i] += .001
    if not d.any(): return L
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.concatenate([L, L[:1]]), axis=0), axis=1))]); tot = s[-1]; s = s[:-1]; g = np.abs(s[:, None] - s[None]); g = np.minimum(g, tot - g)
    most = np.where(g < .10, d[None], 0).max(1); w = np.exp(-(g / .05) ** 2); L[:, 1] -= np.where(L[:, 1] > mid, (w * most[None]).sum(1) / w.sum(1), 0); return L   # (evenly, so that the line stays fair)


def sidewindows(c, k, L, panes, frame=None, tint=0x4c5663, sunk=.0045, seal=.0030, waist=.0050, waistcol=('gloss', 0x08090b), y0=None, facing=.05):
    """The side glass. L: the opening (z, y), see dlo. panes, from front to rear: [(kind, where it ends), ...]; where = (z at the belt, lean dz per metre up) or None for the last;
    kind: 'glass' (moving), 'fixed' (glass with a printed border), 'post' (gloss black), 'sail' (matt black corner that carries the mirror), 'paint'.
    frame: None (frameless door) or (width, slot, colour) for a window frame round the opening. waist: size of the seal the glass slides behind (0 none). waistcol: ('metal', 0xc3c8d0) for chrome."""
    L = below_horizon(c, L); yb = min(q[1] for q in L) if y0 is None else y0; at = [(lambda q, w=w: q[0] - w[0] - w[1] * (q[1] - yb)) if w else None for _, w in panes]; ok = lambda q: q.x > .25
    for _, w in panes:
        if w: c.split((0, yb, w[0]), (0, -w[1], 1), where=lambda q: q.x > .4 and q.y > yb - .06)
    if frame:  # a flat frame stands round the glass: it is part of the skin that was there, in another finish
        O = grow(L, frame[0]); f = k.take(O, SV, where=ok, facing=facing, r=.0016, d=.010, **SHELL, name='windowframe'); q = loose(f, c); g = q.cut(L, SV, facing=facing); q.bm.verts.index_update()
        rest = ([v.co.copy() for v in q.bm.verts], [[v.index for v in f_.verts] for f_ in q.bm.faces]); panel(rest, c, frame[1], frame[2], .0004, r=.0014, d=.006, name='windowframe', **SHELL)
    else: g = k.take(L, SV, where=ok, facing=facing, r=.0018, d=.012, **SHELL, name='windowedge')
    inner = grow(L, -.016)
    for i, (kind, _) in enumerate(panes):
        pick = []
        for f in g[1]:
            m = SV.uv(sum((g[0][j] for j in f), Vector()) / len(f))
            if (i == 0 or at[i - 1](m) < 0) and (at[i] is None or at[i](m) >= 0): pick.append(f)
        if not pick: continue
        piece = (g[0], pick)
        if kind in ('glass', 'fixed'): c.patch(piece, 'glass', tint, -sunk, name='doorglass' if kind == 'glass' else 'quarterglass', **SHELL)
        elif kind == 'post': c.patch(piece, 'gloss', INK, -.0030, name='post', **SHELL)
        elif kind == 'sail': c.patch(piece, 'trim', 0x101114, -.0008, name='sail', **SHELL)
        else: c.patch(piece, 'paint', P, 0, name='post', **SHELL)
        if kind == 'fixed' and S.LEVEL:  # border: a rubber channel standing round the fixed glass
            q = loose(piece, c)
            for loop, closed in rims(q):
                if len(loop) > 4: sweep([(p - c.normal(p) * (sunk - .0012))[:] for p in sparse(straighten(loop, closed=closed), closed, S.pick(.0012, .0005, .0002))], [(-.0070, -.001), (.0070, -.001), (.0060, .0008), (-.0060, .0008)], 'soft', RUBBER, closed=closed, up=[c.normal(p)[:] for p in sparse(straighten(loop, closed=closed), closed, S.pick(.0012, .0005, .0002))], name='seals', smooth=80, **SHELL)
    if seal: bead(c, L, SV, seal, lift=-.0020, **SHELL)
    if waist:  # along the foot of the moving glass
        z1, z0 = max(q[0] for q in L), min(q[0] for q in L); moving = [i for i, (kd, _) in enumerate(panes) if kd == 'glass']; a = panes[moving[0] - 1][1][0] if moving and moving[0] else z1; b = panes[moving[-1]][1][0] if moving and panes[moving[-1]][1] else z0
        low = lambda z: min(p[1] + (q[1] - p[1]) * (z - p[0]) / (q[0] - p[0]) for p, q in zip(L, np.roll(L, -1, 0)) if (p[0] - z) * (q[0] - z) <= 0 and abs(p[0] - q[0]) > 1e-9)
        Z = dense([[a - .004, 0], [b + .004, 0]], .03)[:, 0]; Q = sparse(c.drape([(z, low(z) + .004) for z in Z], SV)[0], False, S.pick(.0012, .0005, 0)); O = [c.normal(p) for p in Q]
        sweep([(p + n * .0002)[:] for p, n in zip(Q, O)], [(u * waist / .005, v * waist / .005) for u, v in rounded([(-.0052, -.004), (.0056, -.004), (.0050, .0014), (.0008, .0026), (-.0044, .0016)], .0008, S.pick(1, 1, 3))], *waistcol, up=[o[:] for o in O], name='waistseal', **SHELL)
    return g


def scuttle(c, k, gap=.050, j1=1.86, to=2.5, col=0x0b0c0e, r=.0016):
    """The sunken, slotted black panel between the hood's rear edge and the windscreen, where the cabin's air goes in. gap: as in screen_outline.
    to: the line where the hood's shut line arrives: up to there the hood and the pillar's foot are parted by a gap."""
    n = c.net; k.take(np.concatenate([flat(TV, [n.off('cowl', j, d, 0) for j in J]) for d, J in ((-.02, np.linspace(j1 - .03, to, 9)), (GAP, np.linspace(to, j1 - .03, 9)))]), TV, facing=.02, r=.0013, d=.016, **SHELL, name='scuttleedge'); A = [n.off('cowl', j, .0035, 0) for j in np.linspace(0, j1, 16)]; B = [n.off('cowl', j, gap - .0005, 0) for j in np.linspace(j1 - .06, 0, 16)]; A.insert(0, Vector((-A[1].x, A[1].y, A[1].z))); B.append(Vector((-B[-2].x, B[-2].y, B[-2].z)))   # (across the middle, so that the two halves meet without a corner)
    L = dense(np.concatenate([flat(TV, A), flat(TV, B)]), .02, True); g = k.take(L, TV, facing=.02, r=r, d=.026, name='scuttleedge', **SHELL)  # not drawn from the seat: half hidden there, it would show as a row of teeth
    if not len(g[1]): return
    front = [(q.x, q.z) for q in A]; zf = lambda x: float(np.interp(x, [a for a, _ in front], [b for _, b in front]))
    edge = lambda x: c.hit((x, 3, zf(x) - .001), (0, -1, 0))   # the hood's height there; the panel stays under the driver's line of sight over it, so that it never stands against the road
    tan = min((e[1] - n.at('cowl', 0).y) / max(.2, n.at('cowl', 0).z - e[2]) for e in S.EYE_BOX) - .05; H = [(x, edge(x)) for x in np.linspace(0, A[-1].x, 24)]; H = [(x, q.y) for x, q in H if q is not None]; yh = lambda x: float(np.interp(x, [a for a, _ in H], [b for _, b in H]))

    def sunk(v):  # a point of the glass's surface, let down into the tray
        o = max(0.0, zf(v.x) - v.z); f = v + c.normal(v) * (-.0045 - .0125 * float(ease(o / (gap * .95)))); f.y = min(f.y, yh(v.x) - .0060 + tan * o); return f
    Part([sunk(v)[:] for v in g[0]], g[1], 'trim', 0x08090b, name='scuttle')
    for o in np.linspace(.22, .80, S.pick(0, 3, 6)) * gap:  # fine slats that run across the car, flush in the tray
        X = np.arange(.006, A[-1].x - .055, S.pick(.1, .06, .0125)); w = S.pick(9, 9, 9); run = []
        for x in X:
            q = c.hit((x, 3, zf(x) - o), (0, -1, 0)); run.append(sunk(q) + Vector((0, .0006, 0)) if q is not None else None)
        run = [q for q in run if q is not None]
        if len(run) > 2: sweep([q[:] for q in run], [(-.0021, -.0010), (-.0016, .0006), (.0016, .0006), (.0021, -.0010)], 'trim', 0x1b1d21, up=(0, 1, 0), caps=False, name='scuttle')


def drip_rail(c, i0, i1, line=2, out=.012, kind='ditch'):
    """A strip along the roof's edge from row i0 to i1. kind: 'ditch' (a black moulding in a channel), 'chrome' (a bright gutter, classics)."""
    n = c.net; a, b = [n.names[q] if isinstance(q, str) else q for q in (i0, i1)]; Q = [c.near(n.off(i, line, 0, out)) for i in np.linspace(a, b, S.pick(16, 48, 96))]; O = [c.normal(p) for p in Q]; Q = [p + o * .0014 for p, o in zip(Q, O)]
    prof = [(-.0075, -.002), (-.0070, .0010), (-.0040, .0020), (.0040, .0020), (.0070, .0010), (.0075, -.002)] if kind == 'ditch' else [(-.006, -.002), (-.0065, .004), (-.003, .0075), (.002, .0070), (.0035, .003), (.004, -.002)]
    return sweep([p[:] for p in Q], prof, *(('trim', 0x0e0f12) if kind == 'ditch' else ('metal', S.STEEL)), up=[o[:] for o in O], name='driprail', **SHELL)


def roof_panel(c, k, i0='header', i1=None, line=None, kind='black', drop=(.02, .03), r=(.03, .03)):
    """A panel of its own in the roof between rows i0 and i1. kind: 'black' (gloss), 'carbon', 'glass' (panorama), 'sunroof' (a small painted lid that
    slides: two rows long), 'seam' (the whole roof as a painted panel, only its gap shows)."""
    line = line or (1.40 if kind == 'sunroof' else 1.86); n = c.net; a = n.names[i0] if isinstance(i0, str) else i0; b = n.names[i1] if isinstance(i1, str) else (a + 2 if kind == 'sunroof' else n.deck - 3) if i1 is None else i1
    F = [n.off(a, j, drop[0], 0) for j in np.linspace(0, line, 10)]; Sd = n.path([(a + .1, line), ((a + b) / 2, line), (b - .1, line)], 10); B = [n.off(b, j, -drop[1], 0) for j in np.linspace(line, 0, 10)]
    A_, B_ = meet(flat(TV, F), flat(TV, Sd)); B_, C_ = meet(B_, flat(TV, B)); A_[0][0] = C_[-1][0] = -.05; L = dense(fillet([A_, B_, C_], r), .025, True)
    g = c.cut(L, TV); k.take(grow(L, .0050), TV, r=.0020, d=.012, **SHELL, name='roofedge')
    slot, col = {'black': ('gloss', 0x0a0b0d), 'carbon': ('carbon', CARBON), 'glass': ('glass', 0x20262d), 'sunroof': ('paint', P), 'seam': ('paint', P), 'open': ('paint', P)}[kind]
    panel(g, c, slot, col, 0, r=.0020, d=.010, name='roof', edge=('gloss', 0x0a0b0d) if kind == 'glass' else None, **SHELL)
    bead(c, [q for q in grow(L, .0025) if q[0] > -.02], TV, .0036, lift=-.0060, closed=False, **SHELL); return L


def roof_rails(c, i0, i1, line=1.95, h=.030, slot='metal', col=0x9aa0a8, posts=3, raised=True):
    """Rails along the roof (estates, off-roaders): raised on feet, or flush when raised is False."""
    n = c.net; a, b = [n.names[q] if isinstance(q, str) else q for q in (i0, i1)]; m = S.pick(10, 24, 70); T_ = np.linspace(0, 1, m); Q = [c.near(n.at(a + (b - a) * t, line)) for t in T_]; O = [c.normal(p) for p in Q]
    up = lambda t: (h * float(ease(min(t, 1 - t) / .07)) if raised else .004); sweep([(p + o * up(t))[:] for p, o, t in zip(Q, O, T_)], rounded([(-.013, -.007), (.013, -.007), (.010, .008), (-.010, .008)], .005, S.pick(1, 2, 4)), slot, col, up=[o[:] for o in O], name='roofrail', **SHELL)
    if raised:
        for t in np.linspace(.04, .96, posts + 2)[1:-1] if posts else ():
            i = int(t * (m - 1)); p, o = Q[i], O[i]; w = (Q[min(m - 1, i + 1)] - p).normalized(); box((0, 0, 0), (.055, .020, h), slot, col, r=.004, seg=S.pick(1, 1, 3), M=frame(p + o * h * .42, w, o.cross(w)), name='roofrail', **SHELL)


# ------------------------------------------------------------------------------------------------ handles, flaps, vents

def tilted(z, y, a, pts):
    """2D points turned by a and set down at (z, y) on the side board; the first number of a point runs to the FRONT."""
    ca, sa = math.cos(a), math.sin(a); return [(z + u * ca - v * sa, y + u * sa + v * ca) for u, v in pts]


def lock(s, z, y, r=.0068, slot='metal', col=S.TITAN):
    """A key hole in the side."""
    p = side(s, y, z); M = stand(p, s.normal(p)); k = S.pick(10, 16, 32); lathe([(r, -.002), (r, .0006), (r * .88, .0012), (r * .82, .0004), (0, .0004)], k, slot, col, M, name='lock')
    if S.LEVEL: box((0, 0, .0006), (.0012, r * .9, .0006), 'trim', INK, r=0, M=M, name='lock')


def handle(s, z, y, kind='flap', w=.150, h=.040, tilt=0.0, slot='paint', col=P, key=True):
    """A door handle with its middle at (z, y); w long, h high, tilt in radians (its front end up). kind:
    'flap'  a painted flap let in flush over a dark hollow for the fingers (1990s coupes)      'pull'  a bar bridging a rounded hollow (most cars since)
    'flush' a blade that lies level with the door (electric cars)                              'chrome' a bright bar on two feet with a push button (classics)
    'pocket' only the dark hollow with a slim lever (hypercars)"""
    B = SV; at = lambda pts: tilted(z, y, tilt, pts); a, b = w / 2, h / 2
    if kind in ('flap', 'pocket'):
        L = dense(rounded(at([(a, b), (a, -b * .55), (a * .86, -b), (-a * .86, -b), (-a, -b * .55), (-a, b)]), [.005, .012, .010, .010, .012, .005]), .012, True); piece, _ = s.hole(L, B, .026, 'paint', P, roll=.0024, name='handle')
        s.patch(piece, 'trim', 0x0a0b0d, -.0250, name='handle'); m = -b * .28 if kind == 'flap' else b * .30
        H = dense(rounded(at([(a - .0020, b - .0020), (a - .0020, m), (-a + .0020, m), (-a + .0020, b - .0020)]), [.0035, .006, .006, .0035]), .012, True); q = loose(piece, s); V, F = q.cut(H, B)
        if len(F): panel((V, F), s, slot, col, .0012, r=.0022, d=.0105, name='handle')
        if key: lock(s, z - w / 2 - .026, y + (-w / 2 - .026) * math.tan(tilt))
    elif kind == 'flush':
        L = dense(rounded(at([(a, b), (a, -b), (-a, -b), (-a, b)]), b * .96), .012, True); piece, _ = s.hole(L, B, .012, 'paint', P, roll=.0016, name='handle'); s.patch(piece, 'trim', 0x0a0b0d, -.0115, name='handle')
        q = loose(piece, s); V, F = q.cut(grow(L, -.0024), B); panel((V, F), s, slot, col, .0004, r=.0016, d=.0100, name='handle')
        if S.LEVEL: tp = [side(s, *q[::-1]) for q in at([(-a * .82, 0), (-a * .60, 0)])]; sweep([(p + s.normal(p) * .0008)[:] for p in tp], rounded([(-.0012, -.0006), (.0012, -.0006), (.0012, .0005), (-.0012, .0005)], .0004, 1), 'glow', 0x8fa7b8, up=s.normal(tp[0])[:], name='handle')
    elif kind == 'pull':
        k = S.pick(16, 32, 72); L = at([(a * .74 * np.sign(math.cos(t)) * abs(math.cos(t)) ** .8, b * 1.15 * np.sign(math.sin(t)) * abs(math.sin(t)) ** .8 - .002) for t in np.linspace(0, TAU, k, endpoint=False)])
        piece = s.cut(L, B); V = []; c0 = np.array([z, y])  # the hollow: pressed in like a bowl
        for v in piece[0]: q = np.array(B.uv(v)) - c0; d = min(1, math.hypot(q[0] / (a * .74), (q[1] + .002) / (b * 1.15))); V.append(v - s.normal(v) * .022 * (1 - d ** 3.2))
        Part([v[:] for v in V], piece[1], 'paint', P, name='handle', smooth=80)
        T_ = np.linspace(-1, 1, S.pick(8, 18, 44)); base = [side(s, *q[::-1]) for q in at([(a * t, 0) for t in T_])]; O = [s.normal(p) for p in base]; lift = lambda t: .0165 * math.sqrt(max(0, 1 - abs(t) ** 3.4)) + .0005
        sweep([(p + o * lift(t))[:] for p, o, t in zip(base, O, T_)], [(q[0], q[1]) for q in rounded([(-b * .62, -.0050), (b * .62, -.0050), (b * .56, .0045), (0, .0066), (-b * .56, .0045)], .0034, S.pick(1, 2, 4))], slot, col, up=[o[:] for o in O], scale=lambda t: 1 - .28 * abs(2 * t - 1) ** 4, name='handle')
        if key: lock(s, z - w / 2 - .020, y + (-w / 2 - .020) * math.tan(tilt), slot='paint', col=P, r=.0085)
    else:
        for u in (-1, 1):
            p = side(s, *at([(u * a * .84, 0)])[0][::-1]); M = stand(p, s.normal(p)); lathe([(.0135, -.002), (.0135, .0020), (.0115, .0042), (.0070, .0080), (.0062, .0200), (0, .0205)], S.pick(8, 16, 36), 'metal', S.STEEL, M, name='handle')
        T_ = np.linspace(-1, 1, S.pick(6, 14, 36)); base = [side(s, *q[::-1]) for q in at([(a * t, 0) for t in T_])]; O = [s.normal(p) for p in base]
        sweep([(p + o * (.0225 + .0030 * (1 - t * t)))[:] for p, o, t in zip(base, O, T_)], circle(1, S.pick(6, 10, 20), (.0070, .0055)), 'metal', S.STEEL, up=[o[:] for o in O], scale=lambda t: .55 + .45 * (1 - abs(2 * t - 1) ** 5), name='handle')
        p = side(s, *at([(-a - .012, 0)])[0][::-1]); M = stand(p, s.normal(p)); lathe([(.0120, -.002), (.0120, .0030), (.0105, .0045), (.0092, .0045), (.0092, .0100), (.0080, .0116), (0, .0120)], S.pick(8, 16, 36), 'metal', S.STEEL, M, name='handle')
        if key: lock(s, z - a - .012, y - .035, .0085, col=S.STEEL)


KEEP = {}


def fuel_flap(s, z, y, size=.075, kind='square', r=.016, sg=-1):
    """Cut the place of the fuel flap (call this in build, before the edges are folded); fuel_flap_fit(s) in middle() puts the skin back with the flap on one side only."""
    p = side(s, y, z); B = facing(s, p); k = S.pick(20, 32, 72)
    flap = [(size * math.cos(a), size * math.sin(a)) for a in np.linspace(0, TAU, k, endpoint=False)] if kind == 'round' else rounded([(-size, -size), (size, -size), (size, size), (-size, size)], r, 6)
    piece = s.cut(dense(grow(flap, .014), .02, True), B, where=lambda q: (q - p).length < size * 2.2); KEEP['flap'] = piece, dense(flap, .012, True), B, sg


def fuel_flap_fit(s, slot='paint', col=P, screws=0, metal=None):
    """The other half of fuel_flap: to be called in middle(). metal: colour of a bright ring round the flap (racing look), screws: how many hold it."""
    piece, L, B, sg = KEEP.pop('flap'); M = np.diag([-1.0, 1, 1, 1]); other = s.patch(piece, 'paint', P, name='skin')
    if sg > 0: other.move(M)
    with gather() as g:
        q = loose(piece, s); disc = q.cut(grow(L, GAP / 2), B); face = loose(disc, s).cut(grow(L, -GAP / 2), B); q.bm.verts.index_update(); rest = ([v.co.copy() for v in q.bm.verts], [[v.index for v in f.verts] for f in q.bm.faces])
        s.patch(rest, 'paint', P, name='skin'); t = loose(rest, s)
        for loop, closed in rims(t):
            if len(loop) > 3 and max((p - B.o).length for p in loop) < max(math.hypot(*q) for q in L) + GAP: rim(loop, s, closed, .0013, .014, name='fuelflap')
        panel(face, s, slot, col, .0003, r=.0013, d=.008, name='fuelflap'); bead(s, L, B, .0036, lift=-.0100, col=0x08090b, name='fuelflap')
        R = max(math.hypot(*q) for q in L)
        if metal is not None: bead(s, grow(L, -.010), B, .0040, slot='metal', col=metal, lift=.0006, flat=.6, name='fuelflap')
        if S.LEVEL == 2:
            for a in np.arange(screws) * TAU / max(1, screws) + .3: p = s.near(B.at((R * .82 * math.cos(a), R * .82 * math.sin(a)))); screw(stand(p, s.normal(p), .0006), .0030, washer=False)
    if sg < 0: g.move(M)


def side_vent(s, L, slats=3, depth=.045, slot='gloss', col=0x0c0d10, frame_=None, lean=.5, view=None, mesh=False):
    """An air outlet let into the side: L its outline (z, y), with slats standing across it (0 none), or honeycomb mesh. frame_: (slot, colour) of a raised rim round it."""
    view = view or SV; L = dense(L, .012, True); piece, rims = s.hole(L, view, depth, 'trim', 0x0a0b0d, roll=.0035, name='sidevent', facing=.02); s.patch(piece, 'trim', 0x050608, -depth * .96, name='sidevent')
    lo, hi = L.min(0), L.max(0)
    if frame_: bead(s, grow(L, .003), view, .0052, *frame_, lift=.0002, flat=.5, name='sidevent')
    if mesh and S.LEVEL:
        def put(q, d): p = s.hit(view.at(q) - view.d * 4, view.d) or s.near(view.at(q)); return p - s.normal(p) * (.014 + d)
        comb(L, S.pick(.03, .016, .0085), S.pick(.0036, .0030, .0020), put, 'gloss', 0x111216, name='sidevent')
    n = slats if S.LEVEL else min(2, slats); inner = grow(L, -.0035)
    for i in range(n):
        y = lo[1] + (hi[1] - lo[1]) * (i + .5) / n; c, w = (hi[1] - lo[1]) / n * .60, .0021  # each slat runs from edge to edge, leaning so that the air leaves backwards
        xs = sorted(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) for a, b in zip(inner, np.roll(inner, -1, 0)) if (a[1] - y) * (b[1] - y) < 0)
        if len(xs) < 2: continue
        Q = []
        for z in np.linspace(xs[0], xs[-1], S.pick(3, 7, 18)): p = s.hit(view.at((z, y)) - view.d * 4, view.d) or s.near(view.at((z, y))); Q.append((p, s.normal(p)))
        sweep([(p - n_ * (.0040 + c / 2 * math.sin(lean)))[:] for p, n_ in Q], [(u * math.cos(lean) - v * math.sin(lean), u * math.sin(lean) + v * math.cos(lean)) for u, v in rounded([(-c / 2, -w), (c / 2, -w), (c / 2, w), (-c / 2, w)], .0018, S.pick(1, 2, 4))], slot, col, up=[n_[:] for _, n_ in Q], name='sidevent')


def rub_strip(s, pts, h=.030, out=.009, slot='trim', col=0x15161a, line=None, name='rubstrip'):
    """A protective moulding along the side through points (z, y). line: (slot, colour) of a bright inlay."""
    Q = [side(s, y, z) for z, y in dense(pts, .05 if S.LEVEL else .15)]; O = [s.normal(p) for p in Q]; b = h / 2
    sweep([p[:] for p in Q], rounded([(-b, -.002), (-b * .92, out * .72), (-b * .62, out), (b * .62, out), (b * .92, out * .72), (b, -.002)], .0015, S.pick(1, 1, 3)), slot, col, up=[o[:] for o in O], scale=None, name=name)
    if line: sweep([(p + o * (out + .0002))[:] for p, o in zip(Q, O)], [(-.004, -.001), (.004, -.001), (.003, .0012), (-.003, .0012)], *line, up=[o[:] for o in O], name=name)


def marker(s, L, col=0xff8a18, deep=0xc04a00, view=None):
    """A side marker lamp or indicator: outline L (z, y), clear cover over ribs."""
    view = view or SV; O = dense(L, .02, True); piece, _ = s.hole(O, view, .010, 'gloss', INK, roll=.0014, name='marker'); s.patch(piece, 'trim', deep, -.0080, name='marker'); s.patch(piece, 'lens', col, -.0008, name='marker')
    if S.LEVEL:
        lo, hi = O.min(0), O.max(0); red = (col >> 8) & 255 < 0x50
        for z in np.linspace(lo[0], hi[0], S.pick(4, 9, 22) + 2)[1:-1]:
            ys = sorted(a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]) for a, b in zip(O, np.roll(O, -1, 0)) if (a[0] - z) * (b[0] - z) < 0)
            if len(ys) < 2 or ys[-1] - ys[0] < .004: continue
            d = (ys[-1] - ys[0]) * .14; e = [s.hit(view.at((z, y)) - view.d * 4, view.d) for y in (ys[0] + d, ys[-1] - d)]
            if None in e: continue
            n = s.normal(e[0]); sweep([(p - n * .0052)[:] for p in e], [(-.0016, -.002), (.0016, -.002), (0, .0016)], 'tail' if red else 'head', deep if S.LEVEL < 2 else (0x7a1206 if red else 0x8a3c04), up=n[:], name='marker')


# ------------------------------------------------------------------------------------------------ mirrors

MIRRORS = {  # half width, half height, depth; how square (inner to outer, up and down: 1 round, .6 boxy); taper, sweep; where its middle stands beyond the body
    'blade': dict(size=(.090, .0575, .142), sq=(.72, .74), taper=.19, sweep=.16, mount='stalk'),        # modern sports car, on a stalk from the door
    'gt90': dict(size=(.102, .0600, .150), sq=(.80, .78), taper=.16, sweep=.34, mount='sail'),          # 1990s coupe: long, smooth, from the corner of the window
    'hatch': dict(size=(.098, .0680, .110), sq=(.62, .66), taper=.12, sweep=.18, mount='sail'),         # squarish, everyday car
    'suv': dict(size=(.112, .0850, .120), sq=(.55, .60), taper=.10, sweep=.12, mount='stalk'),          # tall and boxy
    'round': dict(size=(.062, .0620, .075), sq=(1, 1), taper=0, sweep=0, mount='post'),                 # classic chrome
    'bullet': dict(size=(.066, .0480, .150), sq=(1, 1), taper=0, sweep=.10, mount='post'),              # racing classic
    'race': dict(size=(.086, .0420, .120), sq=(.80, .78), taper=.20, sweep=.30, mount='arms'),          # hypercar, on two thin arms
    'camera': dict(size=(.050, .0180, .120), sq=(.70, .80), taper=.10, sweep=.40, mount='stalk')}       # a camera pod instead of a mirror


def mirror(s, c, at, kind='gt90', cap=('paint', P), base=('gloss', 0x0c0d10), lamp='strip', foot=None, **over):
    """The left door mirror. at: the middle of its glass (x, y, z). kind: a name from MIRRORS; over: any of its numbers. cap: finish of the outer shell, base: of the lower part and
    the foot. lamp: 'strip' (indicator in the seam), 'dot' or None. foot: where it stands on the car (default: worked out from the surface).
    The glass is the part 'mirrorglass' (slot metal): the game shows the view behind on it."""
    q_ = {**MIRRORS[kind], **over}; (hw, hh, dp), (ea, eb), taper, sweep_, mount = q_['size'], q_['sq'], q_['taper'], q_['sweep'], q_['mount']; n = S.pick(16, 28, 84); m = S.pick(5, 7, 20); C = Vector(at)

    def outline(a, k=1.0):  # seen from behind, x outwards: high inside, low and round outside
        ca, sa = math.cos(a), math.sin(a); u = np.sign(ca) * abs(ca) ** ea; v = np.sign(sa) * abs(sa) ** eb
        return u * hw * k, (v * hh * (1 - taper * u) + hh * .07 * (1 - u) * (1 if sa > 0 else -.2) * (taper > 0)) * k

    def pt(a, h, g=1.0):  # h: 0 the frame of the glass .. 1 the tip in front
        t = max(0.0, 1 - h ** 2.6) ** .46; x, y = outline(a, t * g); return C + Vector((x - hw * .18 * h ** 2, y + .004 * h, dp * h * (1 - sweep_ * x / hw)))
    A = np.linspace(0, TAU, n, endpoint=False); H = np.concatenate([[0, .015], np.linspace(.06, .9, m - 3), [.965, 1.0]]); mid = np.array(C + Vector((0, 0, dp * .33))); away = lambda p: p - mid
    lo, hi = -.18, PI + .20  # the cap spans these angles
    sh = lambda aa, hh_, g, fin, wrap: turned(grid(np.array([[pt(a, h, g)[:] for a in aa] for h in hh_]), *fin, wrap=wrap, name='mirror'), away)
    if mount == 'post': sh(A, H, 1.0, cap, True)
    else:
        sh(A, H, .985, base, True); cp = np.linspace(lo, hi, n); hc = np.linspace(.055, 1.0, m); sh(cp, hc, 1.012, cap, False)
        turned(grid(np.array([[pt(a, .055, g)[:] for a in cp] for g in (1.012, .985)]), *cap, name='mirror'), (0, 0, -1))
        for a in (lo, hi): turned(grid(np.array([[pt(a, h, g)[:] for h in hc] for g in (1.012, .985)]), *cap, name='mirror'), (0, -1, 0))
        if lamp == 'strip':
            I = [pt(a, h, 1.004)[:] for a, h in [(lo - .055, .10), (lo - .06, .3), (lo - .065, .5), (lo - .07, .66), (lo - .085, .80), (lo - .13, .90)]]
            sweep(spline(I, S.pick(2, 4, 8)), rounded([(-.0021, -.004), (.0021, -.004), (.0021, .0024), (-.0021, .0024)], .0008, S.pick(1, 1, 3)), 'head', 0xff9a2a, up=(.6, -.2, .4), name='mirror')
        elif lamp == 'dot': p = pt(.12, .62, 1.012); q = (p - Vector(mid)).normalized(); lathe([(.011, -.004), (.011, .0010), (.0085, .0026), (0, .0032)], S.pick(8, 14, 32), 'lens', 0xff9a2a, stand(p, q), name='mirror')
    zz = lambda h: C.z - h; R = [[(C.x + outline(a, k)[0], C.y + outline(a, k)[1], zz(h)) for a in A] for k, h in ((.985, 0), (.978, .0030), (.955, .0040), (.930, .0030), (.922, -.006))]
    turned(grid(np.array(R), *(cap if mount == 'post' else ('gloss', 0x0a0b0d)), wrap=True, name='mirror'), (0, 0, -1))
    turned(grid(np.array([[(C.x + outline(a, k)[0], C.y + outline(a, k)[1], zz(-.0045 + .0022 * (1 - k * k))) for a in A] for k in np.linspace(.914, .001, S.pick(2, 4, 9))]), 'metal', 0xa9b8c8, wrap=True, name='mirrorglass'), (0, 0, -1))
    # ---- what carries it
    k = S.pick(12, 24, 60); surf = lambda p: min((q.near(p) for q in (s, c)), key=lambda q: (q - Vector(p)).length); norm = lambda p: min(((q.near(p) - Vector(p)).length, i, q.normal(p)) for i, q in enumerate((s, c)))[2]
    ring_ = lambda a, b, tip=.18: [(a * math.cos(w) * (1 - tip * math.cos(w) * .5), b * math.sin(w) * (1 - tip * math.cos(w))) for w in np.linspace(0, TAU, k, endpoint=False)]

    def strut(f, to, a0, b0, a1, b1, fin, rise=.012, across=None, pad=True):  # a flat arm from the body at f to the point `to` inside the shell; a along the car, b across
        f = Vector(surf(f)); no = norm(f); t1 = Vector((0, 0, 1)); t1 = (t1 - no * no.dot(t1)).normalized(); t2 = no.cross(t1); t2 = -t2 if t2.y < 0 else t2; to = Vector(to); d = (to - f); fl = (across or Vector((0, 1, 0))); rows = []
        way = spline([f, f + no * rise, f + no * rise + (to - f - no * rise) * .5 + no * .004, to], S.pick(1, 3, 7))
        for i, q in enumerate(way):
            u = i / (len(way) - 1); e = float(ease(u / .5)); row = []
            for (a, b) in ring_(a0 + (a1 - a0) * e, b0 + (b1 - b0) * e): on_ = f + t1 * a + t2 * b; row.append((Vector(surf(on_)).lerp(Vector(q) + Vector((0, 0, 1)) * a + fl * b, float(ease(u / .34))) - no * (.003 if i == 0 else 0))[:])
            rows.append(row)
        outward(grid(np.array(rows), *fin, wrap=True, name='mirror'))
        if pad: sweep([(Vector(surf(f + t1 * a + t2 * b)) + no * .0003)[:] for a, b in ring_(a0 + .0012, b0 + .0012)], circle(.0019, S.pick(4, 5, 8)), 'soft', RUBBER, closed=True, up=[no[:]] * k, name='mirror')
    if mount == 'stalk': f = foot or (C.x - .052, C.y - .095, C.z + dp * .36); strut(f, C + Vector((-hw * .22, -hh * .62, dp * .40)), .050, .0235, .033, .0115, base, across=Vector((.99, .1, 0)))
    elif mount == 'sail': y, z = C.y - hh * .30, C.z + dp * .30; f = foot or c.hit((3, y, z), (-1, 0, 0)) or s.near((C.x - hw - .03, y, z)); strut(f, C + Vector((-hw * .45, -hh * .28, dp * .40)), .050, .032, .034, .022, base)
    elif mount == 'arms':
        for d in (-.030, .030): f = foot or (C.x - .10, C.y - .115, C.z + dp * .3); strut((f[0], f[1], f[2] + d * 1.8), C + Vector((-hw * .1, -hh * .55, dp * .35 + d)), .0125, .0055, .0095, .0035, base)
    elif mount == 'post':
        f = Vector(surf(foot or (C.x - .055, C.y - .16, C.z + dp * .3))); no = norm(f); lathe([(.024, -.002), (.024, .0022), (.020, .0052), (.0085, .0075), (.0072, .012), (0, .013)], S.pick(10, 20, 44), *cap, stand(f, no), name='mirror')
        to = C + Vector((-hw * .35, -hh * .72, dp * .30)); tube(spline([(f + no * .008)[:], (f + no * .030)[:], (f.lerp(to, .72) + Vector((0, .004, 0)))[:], to[:]], S.pick(2, 5, 10)), .0062, *cap, n=S.pick(5, 9, 18), name='mirror')


# ------------------------------------------------------------------------------------------------ sills, floor, wipers, aerial

SKIRTS = {  # profiles from the underside round to the top: (out from the body's side at that height, height over S.CLEAR); 'fin': the same where the skirt rises before the rear wheel
    'blade': [(-.100, .002), (-.004, .002), (.016, .004), (.018, .0065), (.018, .013), (.016, .0155), (.008, .0185), (.006, .023), (.0055, .030), (-.004, .036)],      # a thin flat blade
    'lip': [(-.100, .002), (-.010, .002), (.004, .004), (.0062, .0080), (.0062, .030), (.0045, .0335), (-.004, .035)],                                               # a plain dark edge
    'gt': [(-.100, .002), (-.006, .002), (.010, .004), (.0125, .0070), (.0125, .034), (.0105, .040), (.0065, .046), (.0050, .062), (.0040, .078), (-.004, .084)],       # moulded, two steps
    'cladding': [(-.100, .002), (-.012, .002), (.004, .006), (.0100, .014), (.0110, .070), (.0085, .104), (.0050, .112), (-.004, .114)]}                              # high plastic (off-roaders)


def skirt(s, kind='blade', slot='gloss', col=0x0b0c0e, z0=None, z1=None, fin=0.0, line=None, jacks=True, wide=1.0, name='sill'):
    """The strip along the bottom between the wheels. kind: a name from SKIRTS or a profile. fin: how much higher it climbs in front of the rear wheel.
    line: (slot, colour) of a thin line along its edge. jacks: the pads for the car jack below."""
    prof = [(a, b) for a, b in (SKIRTS[kind] if isinstance(kind, str) else kind)]; g = S.ARCH * math.cos(low_angle()) - .0025; z1 = S.AXF - g if z1 is None else z1; z0 = S.AXR + g if z0 is None else z0
    n = S.pick(12, 30, 72); e_ = np.array([0, .004, .012, .026, .045]); Z = np.concatenate([z1 - e_, np.linspace(z1 - .07, z0 + .07, n), z0 + e_[::-1]]); C = S.CLEAR; body = lambda y, z: side(s, max(C + .050, y), z).x
    fin_ = (lambda z: fin * float(ease((z0 + .72 - z) / .14)) * float(ease((z - z0) / .10))) if fin else (lambda z: 0.0); under_ = lambda y: -.055 * (1 - min(1, max(0, y - C - .008) / .044)) ** 2
    def fold(y, z, x0): h = s.hit((3, max(y, C + .013), min(z1 - .006, max(z0 + .006, z))), (-1, 0, 0)); return max(h.x + .0012, x0 + under_(y)) if h is not None and h.x > x0 - .08 else x0 + under_(y)   # the body's own shape where it turns under
    F_ = np.linspace(z1, z0, 90); X_ = np.array([body(C + .05, z) for z in F_]); K = [np.exp(-((F_ - z) / .075) ** 2) for z in F_]; soft = np.array([float((k * X_).sum() / k.sum()) for k in K]); soft = np.maximum(soft, X_)   # the blade runs calmly past the steps of the body
    rows = []; top = prof[-1][1]; far = max(a for a, _ in prof)
    for z in Z:
        e = min(1.0, (z1 - z) / .045, (z - z0) / .045); e = math.sqrt(max(0.0, 1 - (1 - max(0.0, e)) ** 2)); row = []; xs = float(np.interp(-z, -F_, soft)); x0 = body(C + .05, z)
        for a, b in prof:
            y = C + b + fin_(z) * max(0, b / top) ** 1.2; hug = fold(C + b, z, x0) if b < .05 else body(y, z); k = max(0.0, min(1.0, a / far)) if far > .006 else 0   # k: how much this point belongs to the blade, not to the body
            row.append((hug + a * (1 - k) + k * ((xs - hug) * e + .003 * (1 - e) + (a * wide) * e), y, z))
        rows.append(row)
    q = grid(np.array(rows), slot, col, name=name, smooth=28); mid = lambda p: p - np.array([p[0] - .05, C + .03, p[2]]); turned(q, mid)
    for row, d in ((rows[0], 1), (rows[-1], -1)): turned(Part(np.array(row), [tuple(range(len(row)))], slot, col, name=name), (0, 0, d))   # its cut ends
    if line: i = int(np.argmax([a for a, _ in prof])); P_ = [r[i] for r in rows[4:-4]]; sweep([(p[0] - .0002, p[1] + .0031, p[2]) for p in P_], rounded([(-.0013, -.0012), (.0013, -.0012), (.0013, .0008), (-.0013, .0008)], .0004, 1), *line, up=(1, 0, 0), name=name)
    if jacks:
        for z in (z1 - .20, z0 + .26):
            box((.80 * S.HW / .97, C - .0005, z), (.070, .012, .110), 'soft', 0x111215, r=.004, seg=S.pick(1, 1, 3), name='jack')
            for i in range(S.pick(0, 3, 7)): box((.80 * S.HW / .97, C - .0070, z - .045 + i * (.09 / max(1, S.pick(0, 3, 7) - 1))), (.058, .0034, .006), 'soft', 0x16171b, r=.0010, seg=1, name='jack')


def under(s, smooth=True, tunnel=.0, col=0x0c0d10, tail=None):
    """The floor: panels with pressed ribs, their screws, and ducts that feed the brakes and the gearbox. smooth: flat all the way (racy); else a gap down the middle, tunnel
    metres wide each side, with the propeller shaft and exhaust showing. tail: how far back it goes (z; default: behind the rear wheels, where a diffuser begins)."""
    n = s.net; y = S.CLEAR + .0065; F = frame((0, y, 0), (1, 0, 0), (0, 0, 1)); g = S.ARCH * math.cos(low_angle()) + .020; xi = min(S.XWF - S.TYREF / 2, S.XWR - S.TYRER / 2) - .125; t = 0 if smooth else tunnel
    fr = [n.G[('f', j, 8)] for j in range(5)] + [n.G[(0, 13)]] + [n.G[(i, 13)] for i in range(1, 6)]; front = [(p[0], p[2]) for p in fr if p[2] > S.AXF + g + .02]; xo = min(n.at(i, 13).x for i in np.linspace(n.rowat(S.AXF - g), n.rowat(S.AXR + g), 9)) + .012
    zf = lambda x: float(np.interp(x, [a for a, _ in front], [b for _, b in front])) - .014; x1 = front[-1][0] - .012; a, b = S.AXF, S.AXR; ab, m = a - g, (a - g + b + g) / 2; tail = b - g - .02 if tail is None else tail
    nose = [(0, zf(0))] + [(x, zf(x)) for x in np.linspace(.12, x1 - .01, 9)] + [(x1, front[-1][1]), (x1, a + g), (0, a + g)]
    duct = [(0, .10), (.012, .10), (.020, .06), (.030, .02), (.042, -.02), (.042, -.045), (0, -.045)]; naca = lambda x, z, k=1.0: [(x + p * k, z + q * k) for p, q in duct] + [(x - p * k, z + q * k) for p, q in duct[::-1] if p > 0]
    boards = [(nose, []), ([(t, a + g - .006), (xi, a + g - .006), (xi, ab), (t, ab)], [naca(.33, a + .06, 1.3)]), ([(t, ab - .006), (xo, ab - .006), (xo, m + .003), (t, m + .003)], [naca(.62, (ab + m) / 2 + .08, 1.2)]),
              ([(t, m - .003), (xo, m - .003), (xo, b + g + .006), (t, b + g + .006)], [naca(.60, (m + b + g) / 2, 1.5), naca(.25, (m + b + g) / 2, 1.5)]), ([(t, b + g), (xi, b + g), (xi, tail), (t, tail)], [])]
    for L, holes in boards:
        O = rounded(L, .012, 3); O[:, 0] = np.maximum(O[:, 0], 0)
        plate([(p, q) for p, q in O], .004, 'trim', col, F, r=.0012 if S.LEVEL == 2 else 0, seg=1, holes=holes if S.LEVEL else (), name='floor')
        if not S.LEVEL: continue
        xr, z0, z1 = max(p for p, _ in L), min(q for _, q in L), max(q for _, q in L); nosy = z1 > a + g + .1
        for h in holes:
            cx = (min(p for p, _ in h) + max(p for p, _ in h)) / 2; b0, b1 = min(q for _, q in h), max(q for _, q in h); w = max(p for p, _ in h) - cx
            turned(grid(np.array([[(cx + u * w * 1.05, y + .004 + .040 * float(ease((b1 - z) / (b1 - b0))), z) for u in (-1, -.5, 0, .5, 1)] for z in np.linspace(b1, b0, 7)]), 'trim', 0x08090b, name='floor'), (0, -1, 0))
        for x in np.arange(.075 + t, xr - .05, S.pick(1, .15, .075)):  # pressed ribs, stopping short of the ducts and the wheels
            p, q = z0 + .045, min(z1, zf(x) if nosy else 9) - .045; cuts = sorted([(min(v for _, v in h) - .03, max(v for _, v in h) + .03) for h in holes if abs(x - (min(u for u, _ in h) + max(u for u, _ in h)) / 2) < .085]); spans, e = [], p
            for u, v in cuts: spans.append((e, u)); e = v
            for u, v in spans + [(e, q)]:
                if v - u > .06: sweep(dense([(x, y, u), (x, y - .0032, u + .012), (x, y - .0032, v - .012), (x, y, v)], .2), [(-.011, 0), (-.006, .0032), (.006, .0032), (.011, 0)], 'trim', 0x0e0f12, up=(0, -1, 0), caps=False, name='ribs')
        if S.LEVEL == 2:
            for x in np.arange(.045 + t, xr, .145):
                for z in (z0 + .018, min(z1, zf(x) if nosy else 9) - .018):
                    if not any(inside(h, (x, z)) for h in holes): screw(frame((x, y - .0001, z), (1, 0, 0), (0, 0, 1)), .0058, 'metal', 0x6a6e76, plain=True)


def wipers(c, kind='tandem', gap=.034, reach=1.0, col=0x0e0f12):
    """Both arms and blades, parked low on the windscreen: spindle, sprung joint, tapered arm, a blade with its rubber. Call in middle(). kind: 'tandem' (both the same way),
    'opposed' (they meet in the middle), 'single' (one long arm). gap: from the foot of the screen to the spindles; reach: scales the blades."""
    n = c.net; J = np.linspace(0, 2, 30); foot = [n.at('cowl', j) for j in J]; fx, fz = [p.x for p in foot], [p.z for p in foot]; w = fx[-1] / .72
    glass = lambda x, off, h: (lambda p: p + c.normal(p) * h)(Vector(c.hit((x, 3, float(np.interp(abs(x), fx, fz)) - off), (0, -1, 0)) or c.near((x, 1, 1)))); kw = dict(group='shell', name='wipers')
    sets = {'tandem': ((.560, -.055, .520, -.150, .120), (-.060, -.420, -.115, -.660, .104)), 'opposed': ((.600, .200, .560, .020, .110), (-.600, -.200, -.560, -.020, .110)), 'single': ((.020, -.46, .30, -.64, .115),)}[kind]
    for px, tip, b0, b1, o1 in sets:
        px, tip, b0, b1 = px * w, tip * w, tip * w + (b0 - tip) * w * reach, tip * w + (b1 - tip) * w * reach; hub = glass(px, gap, -.004); no = c.normal(hub - Vector((0, 0, .03))); M = stand(hub, no); k = S.pick(8, 16, 32)
        lathe([(.0165, -.012), (.0165, .004), (.0150, .0075), (.0125, .0090), (0, .0100)], k, 'trim', 0x0d0e11, M, **kw)
        if S.LEVEL == 2: lathe([(.0070, .0095), (.0070, .0125), (.0060, .0138), (0, .0138)], 6, 'metal', 0x2a2c31, M, smooth=20, **kw)
        A = [hub + no * .006, glass(px + (tip - px) * .16, gap + .016, .0165), glass(px + (tip - px) * .5, o1 * .66, .0205), glass(px + (tip - px) * .85, o1 * .93, .0185), glass(tip, o1, .0145)]
        path = [Vector(p) for p in spline(A, S.pick(2, 5, 12))]; up = [c.normal(p)[:] for p in path]
        sweep([p[:] for p in path], rounded([(-.0085, -.0028), (.0085, -.0028), (.0070, .0030), (-.0070, .0030)], .0016, S.pick(1, 1, 3)), 'trim', col, up=up, scale=lambda t: (1.25 - .75 * t, 1.15 - .45 * t), **kw)
        j = path[len(path) // 5]; d = (path[len(path) // 5 + 1] - j).normalized()
        if S.LEVEL: box((0, 0, 0), (.040, .0185, .0105), 'trim', 0x101114, r=.0025, seg=S.pick(1, 1, 3), M=frame(j + Vector(up[0]) * .001, d, Vector(up[0]).cross(d)), **kw)
        if S.LEVEL == 2: e = Vector(up[0]).cross(d).normalized(); tube([(j + d * (.014 + .036 * i / 90) + e * .0024 * math.cos(i * .72) + Vector(up[0]) * (-.0062 + .0024 * math.sin(i * .72)))[:] for i in range(91)], .0005, 'metal', 0x8a8e96, n=5, **kw)
        off = lambda x: o1 + .013 - .022 * abs((x - tip) / .5) ** 1.5; X_ = np.linspace(b0, b1, S.pick(8, 20, 60))
        for h, prof, slot, cl in ((.0100, [(-.0060, -.0030), (.0060, -.0030), (.0052, -.0005), (.0012, .0048), (-.0012, .0048), (-.0052, -.0005)], 'trim', 0x0c0d10), (.0038, [(-.0012, -.0036), (.0012, -.0036), (.0030, .0010), (.0030, .0032), (-.0030, .0032), (-.0030, .0010)], 'soft', 0x08090a)):
            Q = [glass(x, off(x), h) for x in X_]; sweep([p[:] for p in Q], prof, slot, cl, up=[c.normal(p)[:] for p in Q], **kw)
        for x in (b0, b1): p = glass(x, off(x), .0085); u = glass(x + .01, off(x + .01), .0085) - p; box((0, 0, 0), (.012, .0135, .0105), 'trim', col, r=.002, seg=S.pick(1, 1, 2), M=frame(p, u, c.normal(p).cross(u)), **kw)
        p = glass(tip, off(tip), .0135); u = glass(tip + .01, off(tip + .01), .0135) - p; box((0, 0, 0), (.046, .0150, .0120), 'trim', 0x101114, r=.0028, seg=S.pick(1, 1, 3), M=frame(p, u, c.normal(p).cross(u)), **kw)


def rear_wiper(c, y, length=.30, x=0.0, group='shell'):
    """A single arm on a steep rear window (hatches, estates), its spindle at height y. Call in middle()."""
    p = Vector(c.hit((x, y, -4), (0, 0, 1))); no = c.normal(p); M = stand(p, no); kw = dict(group=group, name='wipers'); lathe([(.020, -.004), (.020, .008), (.017, .013), (0, .015)], S.pick(8, 16, 32), 'trim', 0x0d0e11, M, **kw); on_ = lambda u, v, h: (lambda q: q + c.normal(q) * h)(Vector(c.hit((x + u, y + v, -4), (0, 0, 1)) or p))
    A = [on_(0, 0, .012), on_(-length * .4, .012, .018), on_(-length * .8, .020, .014)]; Q = [Vector(q) for q in spline(A, S.pick(2, 5, 10))]; sweep([q[:] for q in Q], rounded([(-.008, -.003), (.008, -.003), (.006, .003), (-.006, .003)], .0015, S.pick(1, 1, 2)), 'trim', 0x0e0f12, up=[c.normal(q)[:] for q in Q], scale=lambda t: 1.1 - .5 * t, **kw)
    B = [on_(u, .024, .007) for u in np.linspace(-length * 1.25, -length * .1, S.pick(5, 12, 30))]; sweep([q[:] for q in B], [(-.005, -.006), (.005, -.006), (.004, .001), (.001, .005), (-.001, .005), (-.004, .001)], 'trim', 0x0b0c0e, up=[c.normal(q)[:] for q in B], **kw)


def antenna(k, z, kind='fin', x=0.0, slot='gloss', col=0x0a0b0d, group='shell', h=None):
    """The aerial at z on the skin k (glasshouse or body). kind: 'fin', 'whip' (long, springs from a base), 'stub' (short, thick, leaning back). Call in middle()."""
    p = Vector(k.hit((x, 3, z), (0, -1, 0))); fw = k.hit((x, 3, z + .055), (0, -1, 0)) - p; n = k.normal(p); M = frame(p, fw.normalized().cross(n) * -1, fw.normalized()); M = M if (M.to_3x3() @ Vector((0, 0, 1))).dot(n) > 0 else frame(p, fw.normalized().cross(n), fw.normalized()); kw = dict(name='aerial', group=group)
    m, q = S.pick(5, 8, 18), S.pick(12, 20, 44)
    if kind == 'fin':
        h = h or .042; R = []
        for t in np.linspace(0, 1, m):
            L_, w = .078 * (1 - t) ** .60 + .004, .0170 * (1 - t) ** 1.5 + .0019 * (1 - t ** 6); R.append([(np.sign(math.sin(a)) * abs(math.sin(a)) ** 1.1 * w * (1 - .35 * math.cos(a)), math.cos(a) * L_ - .050 * t ** 1.1, h * t) for a in np.linspace(0, TAU, q, endpoint=False)])
        outward(grid(np.array(R), slot, col, wrap=True, **kw).move(M)); sweep([(M @ Vector((math.sin(a) * .0198 * (1 - .35 * math.cos(a)), math.cos(a) * .0830, -.0002)))[:] for a in np.linspace(0, TAU, q, endpoint=False)], circle(.0018, S.pick(4, 5, 8)), 'soft', RUBBER, closed=True, up=[n[:]] * q, **kw)
    else:
        h = h or (.42 if kind == 'whip' else .055); r = .0024 if kind == 'whip' else .0052; back = .55 if kind == 'whip' else .75; lathe([(.0165, -.002), (.0165, .0016), (.0140, .0060), (.0080, .0120), (.0050, .0135), (0, .0135)], q, 'soft', 0x101114, M, **kw)
        tip = Vector((0, -math.sin(back) * h, math.cos(back) * h)); way = [(M @ (Vector((0, 0, .010)) + tip * t))[:] for t in np.linspace(0, 1, S.pick(3, 5, 12))]; tube(way, (lambda t: r * (1 - .45 * t)), 'soft' if kind == 'stub' else 'metal', 0x121317, n=S.pick(5, 8, 14), **kw)
        lathe([(r * 1.1, -.004), (r * 1.2, 0), (r * .8, .003), (0, .0036)], S.pick(6, 8, 14), 'soft', 0x121317, stand(way[-1], Vector(way[-1]) - Vector(way[0])), **kw)


def lighten(p, keep, turn=5.0):
    """Take triangles out of a big smooth piece (keep: 0..1), its edges, its creases (where it turns by more than `turn` degrees) and its shading unharmed: for the lighter versions."""
    if keep >= 1 or len(p.F) < 200: return p
    me = bpy.data.meshes.new('l'); me.from_pydata(p.V.tolist(), [], p.F); me.update(); ob = bpy.data.objects.new('l', me); bpy.context.collection.objects.link(ob)
    edge = {}
    for f in p.F:
        for a, b in zip(f, f[1:] + f[:1]): edge[(min(a, b), max(a, b))] = edge.get((min(a, b), max(a, b)), 0) + 1
    rim_ = {v for e, n in edge.items() if n == 1 for v in e}
    FN = [np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[-1]] - p.V[f[0]]) for f in p.F]; FN = np.array([v / max(1e-15, np.linalg.norm(v)) for v in FN]); by = [[] for _ in p.V]
    for i, f in enumerate(p.F): [by[v].append(i) for v in f]
    sharp = {i for i, fs in enumerate(by) if len(fs) > 2 and min(float(FN[a] @ FN[b]) for a in fs for b in fs) < math.cos(math.radians(turn))}; rim_ |= sharp   # the creases stay as they are, else the light on them frays
    g = ob.vertex_groups.new(name='in'); g.add([i for i in range(len(p.V)) if i not in rim_], 1.0, 'REPLACE'); g.add(list(rim_), 0, 'REPLACE')
    m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = keep; m.vertex_group = 'in'; m.vertex_group_factor = 1000; bpy.context.view_layer.update()
    me2 = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V = np.array([v.co[:] for v in me2.vertices]); F = [tuple(q.vertices) for q in me2.polygons]
    kd = KDTree(len(p.V)); [kd.insert(v, i) for i, v in enumerate(p.V)]; kd.balance(); bpy.data.objects.remove(ob)
    if __import__('os').environ.get('SHOWHOLD'): print('lighten', p.name, len(p.V), 'held', len(rim_), 'creases', len(sharp), 'faces', len(p.F), '->', len(F))
    near = [kd.find_n(v, 3) for v in V]; w = [[1 / (1e-6 + q[2]) for q in n] for n in near]
    if p.N is not None: N = np.array([sum((p.N[q[1]] * k for q, k in zip(n, ww)), np.zeros(3)) for n, ww in zip(near, w)]); p.N = N / np.maximum(1e-9, np.linalg.norm(N, axis=1))[:, None]
    p.C = np.array([p.C[n[0][1]] for n in near]); p.V, p.F = V, F; return p


def finish_parts(s, c, body='skin', cabin='pillars', shell_from=None):
    """What is left of the two skins becomes paint. shell_from: glasshouse ahead of this z belongs to the group 'shell' (not drawn from the driver's seat), the rest to the body
    (default: all of it is shell)."""
    lighten(s.part('paint', P, name=body), S.pick(.46, .55, 1))
    if shell_from is None: c.part('paint', P, name=cabin, group='shell')   # (never thinned: a roof has no edges to hold it up and falls into a peak)
    else:
        c.split((0, 0, shell_from), (0, 0, 1)); at = lambda f: f.calc_center_median().z
        c.part('paint', P, where=lambda f: at(f) > shell_from, name=cabin, group='shell'); c.part('paint', P, where=lambda f: at(f) <= shell_from, name='buttress')


# ------------------------------------------------------------------------------------------------ a first shape for any kind of car

STYLES = dict(  # proportions by kind of car; every one of them is an option of start()
    coupe=dict(), muscle=dict(face='shark', rear='kamm', wrap=(.17, .14), bow=(6, 6), flare=(.035, .055), box=.25, crisp=.8, roofedge=.575),
    sedan=dict(flare=(.030, .038), box=.3, crisp=.75, face='upright', roofedge=.60, wrap=(.30, .22)), hatch=dict(flare=(.030, .032), box=.4, crisp=.55, roofedge=.655, sharp=.8, face='upright', rear='upright', wrap=(.27, .15), bow=(3.4, 5), deckedge=.76, back=.10),
    wagon=dict(flare=(.032, .036), box=.2, crisp=.6, roofedge=.645, sharp=.7, face='upright', rear='upright', wrap=(.34, .20), bow=(3, 4), deckedge=.74), suv=dict(flare=(.030, .030), box=.6, crisp=.6, roofedge=.685, sharp=.8, face='upright', rear='upright', wrap=(.22, .13), bow=(4, 6), deckedge=.77, crown=.045, back=.22),
    wedge=dict(face='wedge', rear='kamm', wrap=(.14, .10), bow=(5, 7), flare=(.022, .030), box=.5, crisp=.9, roofedge=.555), hyper=dict(face='chin', rear='kamm', wrap=(.42, .16), bow=(2.4, 4), flare=(.060, .080), box=.1, crisp=.7, roofedge=.47, belt=0, haunch=.05, crown=.075))

FACES = dict(  # how far the front (rear) face stands back from the end of the car at its nine levels, top to bottom, in the middle
    chin=[.068, .046, .033, .024, .016, .008, .002, .006, .050], upright=[.060, .030, .016, .008, .003, .002, .004, .012, .060], shark=[.030, .008, .002, .004, .016, .030, .040, .050, .095],
    wedge=[.090, .055, .030, .012, .003, .002, .010, .022, .080], ledge=[.054, .046, .056, .060, .044, .008, .000, .008, .070], kamm=[.018, .006, .010, .022, .034, .040, .046, .058, .110])


def start(style='coupe', **o):
    """A first shape for the car in use, from its measurements in spec.py and the proportions of its kind; returns the arguments of Net, so that you change what makes your car itself:
        d = start('hatch', nose=.70, flare=(.03, .035)); d['lines']['y0'] = [...]; NET = Net(**d)
    style: coupe, muscle, sedan, hatch, wagon, suv, wedge, hyper. Options (metres unless said otherwise):
    nose: height of the nose's top edge        cowl, deck: (z, y) of the foot of the windscreen and of the rear window       header, roofend: z of the roof's front and rear edge
    tail: height of the tail's top edge        roofedge, deckedge: half width of the roof / the deck's inner part, as a share of the car's half width       crown: how much the roof is domed
    belt: height of the belt line added to the spec's       flare: (front, rear) how far the fenders stand out from the doors        box: 0 flowing .. 1 box flares that begin at an edge
    crisp: 0 round .. 1 sharp shoulder line    haunch: how much the rear fender's crest rises        wrap: (front, rear) how far the corners of the car are drawn back       bow: how square they are
    face, rear: a name from FACES or nine numbers       sharp: 0..1 an edge at the end of the roof (hatches with a tailgate)       wedge: how much the shoulder line climbs to the rear
    What makes one car's flanks differ from another's (each may be left out):
    step: (front, rear) box fenders that leave the door over an edge that wide (.06 to .13), or (front, rear, sharpness)     lean: how the edges slant (see step)
    shoulder, waist, low: a line pressed into the side, as the arguments of press(): dict(y=[(z, y), ...], z=(from, to), out=.018, hollow=.014, ...): high through the door handle, half-way down,
    low over the sill"""
    q = dict(nose=S.HOOD_Y + .06, cowl=(S.FRONT_FOOT, S.SCREEN_FOOT_Y), deck=(S.REAR_FOOT, S.TAIL_Y + .03), header=S.ROOF_FRONT, roofend=S.ROOF_REAR, tail=S.TAIL_Y + .02, roofedge=.585, deckedge=.655, crown=.063, belt=.004, flare=(.058, .066), box=1.0, crisp=1.0, haunch=.0,
             wrap=(.237, .196), bow=(4.0, 5.0), face='chin', rear='ledge', sharp=0.0, wedge=.055, back=0.0, step=None, lean=(.03, -.17), shoulder=None, waist=None, low=None); q.update(STYLES[style]); q['roofend'] -= q['back']; q.update(o); q = type('Q', (), q)
    lvl = S.BELT + q.belt; q.deck, q.tail = (q.deck[0], max(q.deck[1], lvl + .022)), max(q.tail, lvl + .004)
    HW, HL, C, H, AF, AR = S.HW, S.HL, S.CLEAR, S.H, S.AXF, S.AXR; ff, rf = [FACES[a] if isinstance(a, str) else a for a in (q.face, q.rear)]; (zc, yc), (zd, yd) = q.cowl, q.deck; zn, zt = HL - ff[0], -HL + rf[0]; zh, zr = q.header, q.roofend; arch = S.WR + S.ARCH
    # ---- rows
    cab = [('', zc + (zh - zc) * t) for t in (.32, .67)] + [('header', zh)] + [('', zh + (zr - zh) * t) for t in ((.35, .69) if zh - zr < 1.1 else (.25, .5, .75))] + [('roofend', zr)]; n = 2 if zr - zd > .62 else 1; cab += [('', zr + (zd - zr) * (i + 1) / (n + 1)) for i in range(n)] + [('deck', zd)]
    fr = [('nose', zn), ('', zn - .085), ('', zn - .215)]; ahead = zc > AF - .02; a0, a1 = zn - .215, max(AF + .14, zc + .17); fr += [('', a0 + (a1 - a0) * t) for t in ((.5, 1) if a0 - a1 > .24 else (1,))]; ds = a1 - zc; m = 0 if ahead else max(2, round(ds / .19)); fr += [('', a1 + (zc - a1) * (i + 1) / (m + 1)) for i in range(m)] + [('cowl', zc)]
    ln = zd - zt; bk = [('', zd + (zt - zd) * t) for t in ((.34, .68) if ln > .55 else (.5,) if ln > .26 else ())] + ([('', zt + .085)] if ln > .16 else []) + [('tail', zt)]
    sh = curve([(zn, q.wrap[0]), (AF + .14, .55 * q.wrap[0] + .02), (max(zc, zh + .2), .27), (zh, .21), ((zh + zr) / 2, .09 if zr < -1 else .10), (min(zr, zh - .7), -.005 if zr > -1 else -.05), (zd, -.75 * q.wrap[1] - (.04 if zd > -1.75 else 0)), (zt, -q.wrap[1])] if zc < AF + .04 else [(zn, q.wrap[0]), (zc + .01, .30), (zh, .21), ((zh + zr) / 2, .09), (min(zr, zh - .7), -.02), (zd, -.75 * q.wrap[1]), (zt, -q.wrap[1])])
    rows = []
    for i, (name, z) in enumerate(fr + cab + bk): f = i / (len(fr + cab + bk) - 1); e = 1 - min(1, abs(z - zn) / .55), 1 - min(1, abs(z - zt) / .5); rows.append([name, z, z - float(sh(z)), 2 + (q.bow[0] - 2) * max(0, e[0]) ** 1.5 + (q.bow[1] - 2) * max(0, e[1]) ** 1.5])
    # the rows never cross on the side. Counted from the tail first: with a steep tailgate they are crowded there, and must make room forwards (pushed backwards they would pass the rear face, and the skin would fold over)
    for i in range(len(rows) - 2, len(rows) // 2, -1): rows[i][2] = max(rows[i][2], rows[i + 1][2] + .055)
    for i in range(1, len(rows)): rows[i][2] = min(rows[i][2], rows[i - 1][2] - .055)
    side_ = lambda z: float(np.interp(-z, [-r[1] for r in rows], [r[2] for r in rows])); at = lambda z, f, b=2: z + (side_(z) - z) * f ** b   # where a row is, f of the way out
    # ---- along the middle, the ridge / pillar / roof edge, the belt
    hood_ = lambda z: q.nose + (yc - q.nose) * (1 - (1 - min(1, max(0, (zn - z) / (zn - zc)))) ** 1.55); scr = lambda t: yc + (H - (.050 if not q.sharp else .040) - yc) * t + .10 * (yc - H) * -1 * t * (1 - t) * 1.05; top = H - .003; zm = zh + (zr - zh) * .45
    ye = H - (.045 if zr > -1 else .058 if not q.sharp else .042); gl = lambda t: ye + (yd - ye) * t + (.030 if zr > -1 else .035) * 4 * t * (1 - t)
    y0 = [(zn, q.nose)] + [(z, hood_(z)) for z in (zn - .15, zn - .45, (zn + zc) / 2, zc + .14)] + [(zc, yc, 1)] + [(zc + (zh - zc) * t, scr(t)) for t in (.33, .67, 1)] + [(zm, top)] + [(zr, ye, 1) if q.sharp else (zr, ye)] + [(zr + (zd - zr) * t, gl(t)) for t in (.33, .67)] + [(zd, yd, 1)] + ([((zd + zt) / 2, (yd + q.tail) / 2 - .003)] if ln > .3 else []) + [(zt, q.tail)]
    Y = curve(y0); re, de = q.roofedge * HW, q.deckedge * HW; zcs, zds = at(zc, .82), at(zd, .72); roofy = lambda z: float(Y(z)) - q.crown
    zn2, zn4, zt4 = at(zn, .578 * HW / (HW - .19), q.bow[0]), at(zn, .745 * HW / (HW - .19), q.bow[0]), at(zt, min(.97, max(.752 * HW, de + .045) / (HW - .164)), q.bow[1])   # where the end rows pass lines 2 and 4
    x2 = [(min(zn - .03, zn2), .578 * HW), (AF + .4, .625 * HW), (AF, .668 * HW), (zcs, .745 * HW, 1), (at(zc + (zh - zc) * .33, .7), .745 * HW + (re - .745 * HW) * .40), (at(zc + (zh - zc) * .67, .65), .745 * HW + (re - .745 * HW) * .76), (at(zh, .62), re + .012), (at(zm, .6), re), (at(zr, .6), re + (de - re) * (.05 if zr > -1 else .12))] + [(at(zr + (zd - zr) * .5, .65), re + (de - re) * .45), (zds, de, 1)] + [(min(zds - .035, at(zt, .92, q.bow[1])), de - .010)]
    y2 = [(min(zn - .03, zn2), min(hood_(zn - .05) + .006, q.nose + .028)), (AF + .4, hood_(AF + .4) + .004), (AF, hood_(AF) + .006), (zcs, yc + .016, 1)] + [(at(zc + (zh - zc) * t, u), scr(t) - q.crown * w) for t, u, w in ((.33, .7, .42), (.67, .65, .80))] + [(at(zh, .62), scr(1) - q.crown * .95), (at(zm, .6), top - q.crown), (at(zr, .6), ye - q.crown * .85) + ((1,) if q.sharp else ())] + [(at(zr + (zd - zr) * .5, .65), gl(.5) - q.crown * .45), (zds, yd + .004, 1)] + [(min(zds - .035, at(zt, .92, q.bow[1])), q.tail - .003)]
    belt = S.BELT + q.belt; cf, cr = max(arch + .080, hood_(AF) + .016), max(arch + .10, min(yd, q.tail) - .012, belt + .002) + q.haunch; zcab = min(max(zr, AR + .42), zh - .6)
    crest_ = lambda z: cf - (cf - q.nose - .03) * min(1, max(0, (z - AF) / max(.1, rows[0][2] - AF))) ** 1.7
    x4 = [(zn4, .745 * HW), (AF + .4, .79 * HW), (AF, .822 * HW), (zcs - .1, .847 * HW), (-.3, .847 * HW), (zcab, .838 * HW), (AR, max(.80 * HW, de + .06)), (zt4, max(.752 * HW, de + .045))]
    y4 = [(zn4, q.nose + .032), (AF + .4, hood_(AF + .4) + .010 + .55 * max(0, crest_(AF + .4) - hood_(AF + .4) - .030)), (AF, cf - .018), (zcs - .08, belt - .012), (-.3, belt + .003), (zcab, belt + .015), (AR, cr + .002), (zt4, q.tail - .010)]
    # ---- the side: stations round the wheels
    dx = lambda f: HW - .004 - f; b = q.box; sq_ = .5 + .5 * b

    def sec(X, y5, y7, sill, soft=0.0):  # X: the side's widest x at the shoulder; soft: 1 in the doors
        y7 = min(y7, y5 - .044); Yv = lambda f: C + (y7 - C) * f; in_ = .093 - .049 * soft; low = .012 * soft
        return [(X - in_, y5), (X - in_ * (.42 + .05 * (1 - b)), y7 + (y5 - y7) * .67), (X - .002, y7), (X + .001 - .008 * soft, Yv(.845)), (X - .014 * soft, Yv(.585)), (X - .003 - .014 * soft, Yv(.31)), (X - .006 + sill, C + .103), (X - .012 + sill * 1.7, C + .050)]
    y7f, y7d, y7r = max(arch + .045, cf - .050), belt - .080, max(arch + .055, cr - .062); y7f = min(y7f, cf - .03); y7d = min(max(y7d, y7f), max(y7r, y7f)) if q.wedge else y7d; w_ = lambda a: .13 + .22 * (1 - b)
    zf1, zf2 = AF - S.ARCH - .075, AF - S.ARCH - .215 - .10 * (1 - b); zr1, zr2 = AR + S.ARCH + .165 + .25 * (1 - b), AR + S.ARCH - .035; sill = .010; ff_, fr_ = q.flare
    if q.step: zf1 = AF - S.ARCH - .070; zf2 = zf1 - q.step[0]; zr2 = AR + S.ARCH + .235; zr1 = zr2 + q.step[1]
    Xf, Xr, Xd = HW - .010, HW - .001, HW - max(q.flare) - .002; zs0, zs1 = rows[0][2], rows[-1][2]
    drop = lambda t: (cf - q.nose - .03) * t ** 1.7; sect = {AF + .15: sec(Xf - .003, cf - drop(.18), y7f - drop(.18) * .9, 0), AF: sec(Xf, cf, y7f, 0), AF - .18: sec(Xf, cf + (belt - .034 - cf) * .35, y7f + (y7d - y7f) * .35, 0), zf1: sec(Xf - .003, cf + (belt - .034 - cf) * .75, y7f + (y7d - y7f) * .7, 0),
            zf2: sec(Xd, belt - .034, y7d, sill, 1), (zf2 + zr1) / 2: sec(Xd - .001, belt - .022, y7d + (y7r - y7d) * .30, sill, 1), zr1: sec(Xd + .002, belt - .006, y7d + (y7r - y7d) * .58, sill, 1), zr2: sec(Xr - .003, belt + (cr - belt) * .5, y7d + (y7r - y7d) * .80, 0), AR + .20: sec(Xr, cr - .006, y7r - .008, 0), AR: sec(Xr, cr, y7r, 0)}
    g = zs0 - AF
    for t in ((.45, .72, .93) if g > .45 else (.55, .9)): z = AF + g * t; sect[z] = sec(Xf - .003 - .030 * t ** 4, cf - drop(t), y7f - drop(t) * .93, 0)
    g = AR - zs1
    for t in ((.45, .85) if g > .4 else (.7,)): z = AR - g * t; k = t ** 3; sect[z] = [(x - .030 * k, y + (0 if i < 4 else (.060 * k * (1 if i > 4 else .5)))) for i, (x, y) in enumerate(sec(Xr - .003, cr + (q.tail - .014 - cr) * t, y7r - .010 * t, 0))]
    sect = {z: v for z, v in sect.items() if zs1 + .02 < z < zs0 - .02}
    # ---- the two ends
    yk = q.nose + .038; lv = [0, 0, 0, .763, .543, .333, .165]; ys = [yk, yk - .024, yk - .060] + [C + (yk - C) * v for v in lv[3:]] + [C + .048, C + .010]; ym = [q.nose, q.nose - .035, q.nose - .095] + [C + (q.nose - C) * v for v in (.675, .503, .330, .177)] + [C + .044, C + .008]
    cx = [.190, .134, .094, .074, .065, .060, .059, .065, .119]; cz = [0, .002, .003, .007, .012, .017, .019, .015, -.028]; fk = [(ff[0] - a) * .45 for a in ff]
    front = dict(corner=[(HW - a, y, zs0 + z + f - z * .4) for a, y, z, f in zip(cx, ys, cz, fk)], middle=[(y, HL - a) for y, a in zip(ym, ff)], bow=q.bow[0])
    B, yk = C + .046, q.tail - .018; ys = [yk, yk - .020, yk - .054] + [B + (yk - B) * v for v in (.795, .570, .375, .225)] + [B + .047, B + .008]; ym = [q.tail, q.tail - .043, q.tail - .115] + [B + (q.tail - B) * v for v in (.720, .556, .393, .238)] + [B + .060, B + .012]
    cx = [.164, .115, .082, .072, .067, .065, .068, .078, .132]; cz = [0, -.012, -.022, -.035, -.050, -.070, -.080, -.072, -.030]; k = .5 if rf[0] < .03 else 1; fk = [(a - rf[0]) * .4 for a in rf]
    rear = dict(corner=[(HW - a, y, zs1 + (z if q.rear == 'ledge' else f - .010)) for a, y, z, f in zip(cx, ys, cz, fk)], middle=[(y, -HL + a) for y, a in zip(ym, rf)], bow=q.bow[1])
    cs = q.crisp; ramp = .55 * max(0, b - .3) / .7
    creases = [('line', 2, [(zs0 - .05, 0), (zs0 - .22, .5 * cs), (AF, .75 * cs), (zcs + .1, .7 * cs), (zcs - .1, .35), (zr, .35 + .35 * q.sharp), (zds, .35 + .3 * q.sharp), (min(zds - .2, zs1 + .16), .3 * cs), (zs1 + .08, 0)]), ('line', 4, [(zcs + .4, 0), (zcs + .1, .5), (zcs - .05, 1), (zcab, 1), (min(zcab - .1, zds + .35), .5), (zds, 0)]),
               ('line', 7, [(zs0, .15), (zs0 - .16, .75 * cs), (AF, .92 * cs), (AR, .92 * cs), (zs1 + .05, .8 * cs)]), ('line', 10, [(zf1, 0), (zf2, .8 * cs), (zr1, .8 * cs), (zr2, 0)]), ('line', 12, .5),
               ('row', 'cowl', (.95, .95, .8, .2, 0)), ('row', 'deck', (.75, .75, .4, 0, 0)), ('row', 'nose', .85), ('row', 'tail', .92), ('front', 7, .5), ('rear', 7, .5), ('rear', 1, .4), ('rear', 4, .45 if q.rear == 'ledge' else .2)]
    if q.sharp: creases.append(('row', 'roofend', (q.sharp, q.sharp, q.sharp * .6, 0, 0)))
    if q.step: ramp = max(ramp, .3)
    edge_ = {}
    if ramp > 0:  # rows run along the edges of the flares: the nearest one is moved there, or a new one put in
        for z, nm in ((zf1, 'ramp'), (zf2, 'door'), (zr1, 'haunch'), (zr2, 'haunch2')):
            free = [i for i, r in enumerate(rows) if r[0] not in ('nose', 'tail') and r[0] not in edge_.values() and abs(r[2] - z) < (.035 if r[0] in ('cowl', 'deck', 'header', 'roofend') else .075)]
            if free: i = min(free, key=lambda i: abs(rows[i][2] - z)); rows[i][2] = z
            else:
                i = next(i for i, r in enumerate(rows) if r[2] < z); u, v = rows[i - 1], rows[i]; f = (u[2] - z) / (u[2] - v[2]); rows.insert(i, ['', u[1] + (v[1] - u[1]) * f, z, u[3] + (v[3] - u[3]) * f])
            if not rows[i][0]: rows[i][0] = nm
            edge_[nm] = rows[i][0]; creases.append(('side', rows[i][0], (6, 12, ramp)))
        kept = [rows[0]]
        for r in rows[1:]:  # no two rows closer than 5 cm: the nameless one goes
            if kept[-1][2] - r[2] < .05:
                if not r[0]: continue
                if not kept[-1][0]: kept.pop()
            kept.append(r)
        rows = kept
        for i in range(1, len(rows)):
            if rows[i][2] > rows[i - 1][2] - .04: rows[i][2] = rows[i - 1][2] - .04

    def tidy(pts, gap):  # points that stand too close together make a curve wriggle; corners stay
        out = []
        for p in sorted(pts, key=lambda p: -p[0]):
            if out and out[-1][0] - p[0] < (gap if len(p) < 3 and len(out[-1]) < 3 else .03):
                if len(p) < 3: continue
                if len(out[-1]) < 3: out.pop()
            out.append(tuple(p))
        return out
    d = dict(rows=[tuple(r) for r in rows], lines=dict(y0=tidy(y0, .05), x2=tidy(x2, .10), y2=tidy(y2, .10), x4=tidy(x4, .30), y4=tidy(y4, .30)), sections=dict(sorted(sect.items(), reverse=True)), front=front, rear=rear, creases=creases, ramp=b > .3, fair=6e-5, bulge=.014 if not q.sharp else .010)
    if q.step: step(d, (zf1, zf2), (zr1, zr2), q.step[2] if len(q.step) > 2 else .85, q.lean, rows=((edge_['ramp'], edge_['door']), (edge_['haunch'], edge_['haunch2'])))
    for ln_, kw in ((8, q.shoulder), (9, q.waist), (10, q.low)):
        if kw: press(d, ln_, **kw)
    return d


def show(d, name='d'):
    """Print the arguments of Net as Python, rounded to a millimetre, so that you can paste them into your car's file and work on them."""
    r = lambda v: tuple(r(q) for q in v) if isinstance(v, tuple) else [r(q) for q in v] if isinstance(v, list) else {r(k): r(q) for k, q in v.items()} if isinstance(v, dict) else round(float(v), 3) if isinstance(v, (float, np.floating)) else v
    print(name + ' = dict(\n' + ',\n'.join('    %s=%s' % (k, repr(r(v)) if not isinstance(v, dict) or k in ('front', 'rear') else '{\n' + '\n'.join('        %r: %r,' % (r(a), r(b)) for a, b in v.items()) + '}') for k, v in d.items()) + ')')
