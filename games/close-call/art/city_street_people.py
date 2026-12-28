"""The people of the city, for city_street.py.

A person is a set of smooth solids given as distance fields (how far is a point from the surface): bones placed by a pose, flesh lofted
round them, clothes as looser solids with folds and open hems over the flesh. Each piece is turned into a mesh by surface nets, thinned
to the triangles it may have, and gets its shading from the field itself, so few triangles still look round.
Metres for somebody 1.75 m tall; +y up, looking along +z, +x is the person's LEFT. PEOPLE at the end holds the cast."""
import os, zlib
from mapkit import *
from carkit import pchip

AX, AY, AZ = np.eye(3)
A3 = lambda *a: np.array(a, float)
unit = lambda v: np.asarray(v, float) / max(1e-9, np.linalg.norm(v))


def rot(yaw=0, pitch=0, roll=0):
    """Degrees. yaw turns to the person's left, pitch leans forward, roll tips the top to the right."""
    a, b, c = map(math.radians, (yaw, pitch, roll)); Y = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); X = np.array([[1, 0, 0], [0, math.cos(b), -math.sin(b)], [0, math.sin(b), math.cos(b)]]); Z = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    return Y @ X @ Z


# ------------------------------------------------------------------------------------------------ fields

def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def ln(v): return np.sqrt((v * v).sum(-1))
def sph(p, c, r): return ln(p - np.asarray(c)) - r
def ell(p, c, r):
    q = p - np.asarray(c); w = ln(q); k = np.sqrt(sum((q[:, i] / r[i]) ** 2 for i in range(3))); m = np.minimum(np.minimum(r[0], r[1]), r[2]); return np.where(k < 1, (k - 1) * m, w * (1 - 1 / np.maximum(k, 1e-6)))
def cone(p, a, b, ra, rb=None):
    """A bar with round ends, ra thick at a and rb at b."""
    a, b = np.asarray(a, float), np.asarray(b, float); rb = ra if rb is None else rb; d = b - a; t = np.clip(((p - a) @ d) / max(1e-12, d @ d), 0, 1); return ln(p - a - t[:, None] * d) - (ra + (rb - ra) * t)
def path(p, pts, rs, k=0): 
    d = None
    for i in range(len(pts) - 1): e = cone(p, pts[i], pts[i + 1], rs[i], rs[i + 1]); d = e if d is None else (np.minimum(d, e) if not k else smin(d, e, k))
    return d
def brick(p, c, h, r, R=np.eye(3)): q = np.abs((p - np.asarray(c)) @ R) - (np.asarray(h) - r); return ln(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r
def wob(p, f, s=0.0): return np.sin(p[:, 0] * f * 1.0 + p[:, 1] * f * .37 + s) * np.sin(p[:, 1] * f * .83 - p[:, 2] * f * .52 + s * 2.1) + .5 * np.sin(p[:, 2] * f * 1.7 + p[:, 0] * f * .9 + s * 3.3)
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


class Table:
    """Radii along a limb: rows of (t, half width, to the front, to the back)."""
    def __init__(s, rows): a = np.array(rows, float); T = s.T = np.linspace(0, 1, 65); s.c = [np.asarray(pchip(a[:, 0], a[:, i])(T)) if len(a) > 2 else np.interp(T, a[:, 0], a[:, i]) for i in (1, 2, 3)]
    def at(s, t): return [np.interp(t, s.T, c) for c in s.c]
    def more(s, e, f=0.0): n = Table.__new__(Table); n.T = s.T; n.c = [c * (1 + f) + e for c in s.c]; return n


class Limb:
    """A tapering limb from A to B; front: which way its front looks."""
    def __init__(s, A, B, front, table, n=2.0, bow=0.0):
        s.A, s.B, s.t, s.n, s.bow = np.asarray(A, float), np.asarray(B, float), table, n, bow; s.L = np.linalg.norm(s.B - s.A); s.U = (s.B - s.A) / s.L; f = np.asarray(front, float); s.Z = unit(f - s.U * (f @ s.U)); s.X = np.cross(s.U, s.Z)
    def co(s, p): q = p - s.A; return (q @ s.U) / s.L, q @ s.X, q @ s.Z
    def d(s, p, e=0.0, table=None, cap=1.0):
        """Distance, with the limb e thicker (a number or one per point)."""
        t, x, z = s.co(p); c = np.clip(t, 0, 1); z = z - s.bow * np.sin(c * PI); rx, rf, rb = (table or s.t).at(c); rx, rz = rx + e, np.where(z > 0, rf, rb) + e; h = (t - c) * s.L
        rx, rz = np.maximum(rx, .002), np.maximum(rz, .002); r = np.minimum(rx, rz)
        q = np.sqrt((x / rx) ** 2 + (z / rz) ** 2) if s.n == 2 else (np.abs(x / rx) ** s.n + np.abs(z / rz) ** s.n) ** (1 / s.n)
        w = np.sqrt(x * x + z * z); flat = np.where(q < 1, (q - 1) * r, w * (1 - 1 / np.maximum(q, 1e-6))); k = r * cap
        return np.where(h == 0, flat, (np.sqrt(np.maximum(q, 0) ** 2 + (h / k) ** 2) - 1) * r)


class Spine:
    """The trunk: like a Limb, along a bent back whose front turns from the hips to the chest."""
    def __init__(s, P, R0, R1, table, n=2.3):
        m = 40; T = np.linspace(0, 1, m); a, b, c = P; s.C = np.array([(1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c for t in T]); s.T, s.t, s.n = T, table, n
        w = step(.15, .75, T)[:, None]; Z = R0[:, 2] * (1 - w) + R1[:, 2] * w; U = np.gradient(s.C, axis=0); U /= ln(U)[:, None]; Z = Z - U * (Z * U).sum(1)[:, None]; s.Z = Z / ln(Z)[:, None]; s.U = U; s.X = np.cross(U, s.Z); s.L = ln(np.diff(s.C, axis=0)).sum()
    def co(s, p):
        i = np.empty(len(p), int)
        for k in range(0, len(p), 60000): i[k:k + 60000] = ((p[k:k + 60000, None] - s.C[None]) ** 2).sum(2).argmin(1)
        q = p - s.C[i]; h = (q * s.U[i]).sum(1); t = s.T[i] + h / s.L; j = np.clip(i + np.sign(h).astype(int), 0, len(s.T) - 1); w = np.clip(np.abs(h) / (s.L / (len(s.T) - 1)), 0, 1)[:, None]
        X, Z = s.X[i] * (1 - w) + s.X[j] * w, s.Z[i] * (1 - w) + s.Z[j] * w; return t, (q * X).sum(1), (q * Z).sum(1)
    d = Limb.d; bow = 0.0
    def at(s, t, x=0, z=0): i = int(round(t * (len(s.T) - 1))); return s.C[i] + s.X[i] * x + s.Z[i] * z


class Cloth:
    """A garment: the solid it wraps, and where it is cut off. shape(p) gives both distances; beyond the cut is positive."""
    def __init__(s, shape): s.shape = shape
    def outer(s, p): return s.shape(p)[0]
    def cut(s, p): return s.shape(p)[1]
    def __call__(s, p): return np.maximum(*s.shape(p))
    def join(s, other):
        """Two garments as one piece."""
        def f(p): (a, b), (c, d) = s.shape(p), other.shape(p); return smin(a, c, .02), np.where(a < c, b, d)
        return Cloth(f)


# ------------------------------------------------------------------------------------------------ fields to meshes

def nets(fn, lo, hi, h):
    """Surface nets over a box, worked out only near the surface."""
    lo = np.asarray(lo, float); n = (np.ceil((np.asarray(hi) - lo) / h / 4).astype(int)) * 4 + 1; m = (n - 1) // 4 + 1; ax = [lo[i] + np.arange(m[i]) * h * 4 for i in range(3)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); c = fn(G).reshape(m)
    near = np.abs(c) < h * 4 * 1.9; g = near.copy()
    for a in range(3): g |= np.roll(near, 1, a) | np.roll(near, -1, a)
    k = [np.minimum((np.arange(n[i]) + 2) // 4, m[i] - 1) for i in range(3)]; f = c[np.ix_(*k)].copy(); on = g[np.ix_(*k)]; I = np.argwhere(on); f[on] = fn(lo + I * h)
    s = f < 0; cnt = sum(s[a:n[0] - 1 + a, b:n[1] - 1 + b, d:n[2] - 1 + d].astype(np.int8) for a in (0, 1) for b in (0, 1) for d in (0, 1)); act = (cnt > 0) & (cnt < 8); cells = np.argwhere(act); idx = np.full(act.shape, -1, int); idx[act] = np.arange(len(cells))
    acc, w = np.zeros((len(cells), 3)), np.zeros(len(cells)); get = lambda o: f[cells[:, 0] + o[0], cells[:, 1] + o[1], cells[:, 2] + o[2]]
    for a in range(3):
        for b in (0, 1):
            for d in (0, 1):
                o = [0, 0, 0]; o[(a + 1) % 3], o[(a + 2) % 3] = b, d; e = list(o); e[a] = 1; u, v = get(o), get(e); x = (u < 0) != (v < 0); t = np.where(x, u / np.where(x, u - v, 1), 0); q = np.tile(np.array(o, float), (len(cells), 1)); q[:, a] = t; acc += q * x[:, None]; w += x
    V = lo + (cells + acc / np.maximum(w, 1)[:, None]) * h; F = []
    for a in range(3):
        u, v = (a + 1) % 3, (a + 2) % 3; A = np.take(s, range(n[a] - 1), a); B = np.take(s, range(1, n[a]), a); E = np.argwhere(A != B); E = E[(E[:, u] > 0) & (E[:, v] > 0) & (E[:, u] < n[u] - 1) & (E[:, v] < n[v] - 1)]
        if not len(E): continue
        def cell(i, j): q = E.copy(); q[:, u] -= i; q[:, v] -= j; return idx[q[:, 0], q[:, 1], q[:, 2]]
        Q = np.stack([cell(1, 1), cell(0, 1), cell(0, 0), cell(1, 0)], 1); fl = ~A[E[:, 0], E[:, 1], E[:, 2]]; Q[fl] = Q[fl][:, ::-1]; F.append(Q)
    return V, np.concatenate(F)


def grad(fn, V, e=.0012):
    g = np.stack([fn(V + a * e) - fn(V - a * e) for a in np.eye(3)], 1) / (2 * e); return g


def settle(fn, V, n=2, cap=.004):
    """Pull points onto the surface."""
    for _ in range(n): g = grad(fn, V); V = V - np.clip(fn(V) / np.maximum((g * g).sum(1), .04), -cap, cap)[:, None] * g
    return V


def clip(V, F, c):
    """Cut a mesh where the number c per vertex passes through 0; the side below stays."""
    F = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]) if F.shape[1] == 4 else F; on = (c[F] > 0).sum(1); keep = [F[on == 0]]; E, new, n = {}, [], len(V)
    def mid(a, b):
        k = (a, b) if a < b else (b, a)
        if k not in E: t = c[a] / (c[a] - c[b]); E[k] = n + len(new); new.append(V[a] + (V[b] - V[a]) * t)
        return E[k]
    out = []
    for f in F[(on == 1) | (on == 2)].tolist():
        i = next(i for i in range(3) if (c[f[i]] > 0) == (sum(c[j] > 0 for j in f) == 1)); a, b, d = f[i], f[(i + 1) % 3], f[(i + 2) % 3]; x, y = mid(a, b), mid(a, d)
        out += [(x, b, d), (x, d, y)] if c[a] > 0 else [(a, x, y)]
    V = np.concatenate([V, np.array(new).reshape(-1, 3)]); F = np.concatenate(keep + [np.array(out, int).reshape(-1, 3)]); return pack_(V, F)


def pack_(V, F): u = np.unique(F); r = np.zeros(len(V), int); r[u] = np.arange(len(u)); return V[u], r[F]


def thin(V, F, count, dense=None):
    """Collapse edges until about `count` triangles are left. dense: 0..1 per vertex, 1 where detail must stay."""
    me = bpy.data.meshes.new('d'); me.from_pydata(V.tolist(), [], F.tolist()); me.update(); ob = bpy.data.objects.new('d', me); bpy.context.collection.objects.link(ob); tris = sum(len(p.vertices) - 2 for p in me.polygons)
    if tris > count:
        md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = count / tris; md.use_collapse_triangulate = True
        if dense is not None:
            vg = ob.vertex_groups.new(name='w'); q = np.round((1 - np.clip(dense, 0, 1)) * 10) / 10
            for x in np.unique(q): vg.add(np.nonzero(q == x)[0].tolist(), float(max(x, .02)), 'REPLACE')
            md.vertex_group = 'w'; md.vertex_group_factor = 5.0
    bpy.context.view_layer.update(); m2 = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); m2.calc_loop_triangles(); W = np.empty(len(m2.vertices) * 3); m2.vertices.foreach_get('co', W); T = np.empty(len(m2.loop_triangles) * 3, int); m2.loop_triangles.foreach_get('vertices', T); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    return W.reshape(-1, 3), T.reshape(-1, 3)


# ------------------------------------------------------------------------------------------------ the body

MAN = [(0, .140, .080, .092), (.10, .170, .096, .108), (.24, .164, .100, .100), (.38, .147, .100, .087), (.52, .150, .104, .094), (.68, .167, .114, .108), (.84, .172, .106, .110), (1, .135, .066, .082)]
WOMAN = [(0, .145, .078, .100), (.10, .180, .094, .118), (.22, .168, .094, .104), (.40, .121, .086, .078), (.52, .124, .090, .084), (.68, .140, .098, .094), (.84, .146, .088, .096), (1, .112, .056, .074)]
THIGH = [(0, .088, .086, .094), (.2, .086, .090, .088), (.5, .074, .080, .074), (.8, .058, .062, .058), (1, .054, .054, .052)]
SHIN = [(0, .052, .052, .050), (.12, .053, .046, .058), (.30, .055, .044, .068), (.5, .048, .040, .058), (.75, .036, .034, .040), (1, .031, .034, .036)]
UPPER = [(0, .050, .054, .054), (.3, .046, .054, .050), (.6, .043, .049, .045), (1, .037, .037, .038)]
FORE = [(0, .038, .038, .038), (.2, .043, .039, .039), (.5, .038, .033, .034), (.8, .029, .023, .024), (1, .028, .019, .020)]


class Body:
    def __init__(s, pose, man=True, fat=0.0, muscle=0.0, bust=1.0, leg=1.0, arm=1.0, head=None, hs=1.0, shoulders=None):
        s.man, s.face = man, dict(jaw=1.0, nose=1.0, lips=1.0, brow=1.0, cheek=1.0, chin=1.0, **{}) | (head or {}); g = lambda k, d: pose.get(k, d); s.pose = pose; s.bust, s.fat = 0 if man else bust, fat
        s.pel = A3(*g('pel', (0, .918, 0))); s.Rp, s.Rc, s.Rh = rot(*g('hips', (0, 0, 0))), rot(*g('chest', (0, 0, 0))), rot(*g('head', (0, 0, 0)))
        low, mid = s.pel - s.Rp[:, 1] * .06, s.pel + s.Rp[:, 1] * .24; s.neck = s.pel + s.Rp[:, 1] * .22 + s.Rc[:, 1] * .305 - s.Rc[:, 2] * .012
        prof = [(t, x + fat * .055 * math.exp(-((t - .30) / .30) ** 2), f + fat * .125 * math.exp(-((t - .34) / .20) ** 2), b + fat * .03) for t, x, f, b in (MAN if man else WOMAN)]
        prof = [(t, x + muscle * .012 * (t > .6), f + muscle * .012 * (t > .6), b + muscle * .012 * (t > .6)) for t, x, f, b in prof]
        s.trunk = Spine((low, mid, s.neck), s.Rp, s.Rc, Table(prof)); sw = shoulders or (.186 if man else .160); s.sides = {}; s.head = s.neck + s.Rc[:, 1] * .074 + s.Rc[:, 2] * .008 + s.Rh @ A3(0, .118, .020); s.hs = hs
        for k, sg in (('L', 1), ('R', -1)):
            o = type('Side', (), {})(); s.sides[k] = o; o.s = sg
            o.hip = s.pel + s.Rp @ A3(sg * .090, 0, 0); ank = A3(*g('ank' + k, (sg * .10, .085, 0))); o.toe = rot(*g('toe' + k, (sg * 8, 0))); o.knee, o.ank = joint(o.hip, ank, .43, .41, A3(*g('knee' + k, (sg * .12, 0, 1))))
            kf = unit(np.cross(np.cross(o.knee - o.hip, o.ank - o.knee), o.ank - o.hip)) if np.linalg.norm(np.cross(o.knee - o.hip, o.ank - o.knee)) > .012 else None; front = A3(*g('knee' + k, (sg * .12, 0, 1))) if kf is None else (o.knee - (o.hip + o.ank) / 2)
            m = 1 + fat * .16 + muscle * .05; lg = [(t, x * leg * m, f * leg * m, b * leg * m) for t, x, f, b in THIGH]; o.thigh = Limb(o.hip, o.knee, front, Table(lg), bow=.012); o.shin = Limb(o.knee, o.ank, front if np.linalg.norm(np.cross(unit(front), unit(o.ank - o.knee))) > .2 else o.toe[:, 2], Table([(t, x * leg ** .5 * m ** .5, f * leg ** .5, b * leg ** .5 * m ** .5) for t, x, f, b in SHIN]), bow=-.008)
            o.sho = s.neck + s.Rc @ A3(sg * sw, -.062 + g('shrug' + k, 0), -.008); wr = A3(*g('wr' + k, (sg * .27, .86, .03))); o.elb, o.wr = joint(o.sho, wr, .285, .25, A3(*g('elb' + k, (sg * .35, -.2, -1))))
            am = (1 + fat * .14) * arm; ef = A3(*g('elb' + k, (sg * .35, -.2, -1))) * -1; o.upper = Limb(o.sho, o.elb, ef if abs(unit(ef) @ unit(o.elb - o.sho)) < .97 else s.Rc[:, 2], Table([(t, x * am + muscle * .008 * (t < .7), f * am + muscle * .010 * (t < .7), b * am + muscle * .006) for t, x, f, b in UPPER]), bow=.004)
            h = g('hand' + k, {}); D = unit(h.get('dir', o.wr - o.elb)); N = A3(*h.get('palm', (-sg, 0, 0))); N = unit(N - D * (N @ D)); o.hand = (D, N, np.cross(D, N) * -sg, h.get('curl', .35), h.get('thumb', .5), h.get('spread', .15))
            fr = Limb(o.elb, o.wr, N, Table([(t, x * am ** .7, f * am ** .7, b * am ** .7) for t, x, f, b in FORE])); o.fore = fr
        s.build = 1.0

    # ---- flesh
    def arm(s, o, p): r = o.fore.t.c[0][0]; return smin(smin(smin(o.upper.d(p, cap=.45), sph(p, o.sho + (o.elb - o.sho) * .10, .050 if s.man else .043), .03), o.fore.d(p, cap=.45), .030), sph(p, o.elb + unit(o.sho + o.wr - 2 * o.elb) * .008, r * .98), .012)
    def collar(s, p): return (p - (s.neck + (s.head - s.neck) * .18)) @ unit(s.head - s.neck)
    def leg(s, o, p): return smin(smin(o.thigh.d(p), o.shin.d(p), .035), sph(p, o.knee + o.thigh.Z * .016, .040), .02)
    def torso(s, p):
        T = s.trunk; d = T.d(p, cap=.5); up, X, Z = s.Rc[:, 1], s.Rc[:, 0], s.Rc[:, 2]
        for sg in (1, -1):
            o = s.sides['L' if sg > 0 else 'R']; glut = s.pel + s.Rp @ A3(sg * .078, -.015 if s.man else -.018, -.062 if s.man else -.070); d = smin(d, ell(p, glut, (.080, .085, .070)), .05)
            d = smin(d, cone(p, s.neck + up * .045 + X * sg * .020 - Z * .012, o.sho - X * sg * .035 + up * .020 - Z * .006, .034, .036), .05)  # the slope from neck to shoulder
            if s.man: d = smin(d, ell(((p - T.at(.78, sg * .070, .072)) @ s.Rc), (0, 0, 0), (.078, .062, .034)), .04)
            elif s.bust: d = smin(d, sph(p, T.at(.665, sg * .066, .066 + .010 * s.bust), .050 * s.bust ** .5 + .006), .035)
        return d
    def nape(s, p): a = s.neck - s.Rc[:, 1] * .02 - s.Rc[:, 2] * .004; b = s.head + s.Rh @ A3(0, -.050, -.022); r = .057 if s.man else .046; return cone(p, a, b, r + .008 + s.fat * .008, r + s.fat * .008)
    def bust_(s, p): return smin(smin(s.torso(p), s.nape(p), .035), s.headd(p), .022)
    def trunkarms(s, p):
        """Trunk, neck and arms. Arms melt into the shoulder only, so a hanging arm stays free of the side."""
        d = s.bust_(p)
        for o in s.sides.values(): t = np.clip(o.upper.co(p)[0], 0, 1); d = smin(d, s.arm(o, p), .004 + .050 * (1 - step(.02, .34, t)))
        return d
    def flesh(s, p):
        d = s.trunkarms(p)
        for o in s.sides.values(): d = smin(d, s.leg(o, p), .004 + .055 * (1 - step(.02, .25, np.clip(o.thigh.co(p)[0], 0, 1))))
        for o in s.sides.values(): d = smin(d, s.foot(o, p), .02)
        return d

    # ---- feet, 0.26 m long: a frame at the ankle, sole flat on z
    def sole(s, o, p): q = (p - o.ank) @ o.toe; q[:, 1] += .085; return q
    def foot(s, o, p, e=0.0, high=1.0):
        q = s.sole(o, p); z = q[:, 2]; T = (z + .062) / .258; c = np.clip(T, 0, 1); sg = o.s
        w = np.interp(c, (0, .12, .30, .55, .74, .90, 1), (.028, .033, .031, .040, .046, .040, .026)) + e; h = np.interp(c, (0, .10, .28, .45, .70, .88, 1), (.062, .078, .090, .070, .042, .030, .022)) * high + e * .8; cx = sg * np.interp(c, (0, .5, .8, 1), (0, .004, -.002, -.008))
        x = q[:, 0] - cx; y = q[:, 1] - h / 2 + e * .5; n = 2.6; k = (np.abs(x / w) ** n + np.abs(y / (h / 2 + e * .5)) ** n) ** (1 / n); d = (k - 1) * np.minimum(w, h / 2); hh = (T - c) * .258; return np.where(hh == 0, d, (np.sqrt(k ** 2 + (hh / .020) ** 2) - 1) * .020)
    def barefoot(s, o, p):
        q = s.sole(o, p); d = s.foot(o, p)
        d = smax(d, q[:, 2] - .158, .012); sg = o.s
        for i, (x, z, r) in enumerate(((-.026, .182, .0125), (-.008, .184, .0095), (.007, .176, .0088), (.021, .166, .0083), (.033, .152, .0078))): d = smin(d, cone(q, (x * sg, .014, .142 - i * .004), (x * sg, r * .9, z), r * 1.05, r), .006)
        return smin(s.leg(o, p), d, .02)

    # ---- hands
    def hand_(s, o, p):
        D, N, S, curl, thumb, spread = o.hand; q = np.stack([(p - o.wr) @ S, (p - o.wr) @ D, (p - o.wr) @ N], 1); k = .93 if not s.man else 1.0; q = q / k  # x towards the thumb, y to the finger tips, z out of the palm
        d = smin(brick(q, (.000, .046, .002), (.040, .046, .0135), .0125), cone(q, (0, -.006, 0), (0, .016, 0), .0150, .0180), .018)
        for i, (x, l) in enumerate(((.029, .072), (.0098, .080), (-.0095, .074), (-.0280, .058))):
            a = curl * (1.0 + .08 * i) * 1.25; b = A3(x, .088 - .003 * abs(i - 1), .001); f = A3((x) * spread * 9 * .3, 0, 0); pts = [b]; t = 0
            for j, seg in enumerate((.46, .30, .24)): t += a * (.75, 1.0, .7)[j]; pts.append(pts[-1] + (A3(0, math.cos(t), math.sin(t)) + f * 1.2) * l * seg)
            d = smin(d, path(q, pts, (.0098, .0092, .0084, .0072), .003), .006)
        a = thumb; t0, t1 = A3(.030, .022, .004), A3(.030, .022, .004) + unit(A3(math.cos(a * .6) * .75, .75, .15 + a * .6)) * .042; t2 = t1 + unit(A3(.35 * (1 - a), 1, .25 + a * .5)) * .030
        d = smin(d, path(q, (t0, t1, t2), (.0150, .0112, .0088), .004), .012); return d * k

    # ---- the head, in its own frame: 0.235 from chin to crown
    def toface(s, p): return (p - s.head) @ s.Rh / s.hs
    def headd(s, p):
        f = s.face; q = s.toface(p); q = np.stack([np.abs(q[:, 0]), q[:, 1], q[:, 2]], 1); j, m = f['jaw'], s.man; w = f.get('wide', 1.0); q = q / A3(w, 1, 1)
        d = smin(ell(q, (0, .035, -.012), (.0765, .083, .098)), ell(q, (0, -.030, .020), (.060, .082, .070)), .03)
        d = smin(d, cone(q, (.049 * j, -.056, -.006), (.014 * j, -.101, .064), .020, .015), .034); d = smin(d, sph(q, (0, -.101, .071 + .003 * (f['chin'] - 1) * 5), .0155 * f['chin']), .022)
        d = smin(d, ell(q, (.041, -.018, .060), (.021, .017, .018 * f['cheek'])), .024); d = smin(d, cone(q, (.007, .031, .0865), (.042, .034, .071), .0065 * f['brow'] + .001, .006), .014)
        d = smin(d, ell(q, (0, -.060, .070), (.027, .026, .022)), .022)
        d = smax(d, -ell(q, (.0315, .010, .1005), (.0190, .0125, .0165)), .014); d = smin(d, sph(q, (.0315, .0085, .0690), .0136), .004)
        n = f['nose']; d = smin(d, cone(q, (0, .024, .0845), (0, -.020, .1015 + .005 * n), .0058, .0078 * n), .013); d = smin(d, sph(q, (0, -.0245, .1035 + .005 * n), .0092 * n), .007); d = smin(d, sph(q, (.0105 * n, -.0290, .0965), .0068 * n), .007); d = smax(d, -sph(q, (.0058, -.0365, .1015), .0032), .003)
        l = f['lips']; q0 = q; q = q - np.stack([0 * d, f.get('smile', .6) * .0042 * np.clip(q[:, 0] / .021, 0, 1.3) ** 2, 0 * d], 1) * (np.abs(q[:, 1] + .057) < .03)[:, None]; d = smin(d, ell(q, (0, -.0545, .0885), (.0215, .0046 * l, .0068 + .001 * l)), .0045); d = smin(d, ell(q, (0, -.0640, .0870), (.0185, .0056 * l, .0074 + .001 * l)), .0045); d = smax(d, -ell(q, (0, -.0588, .0985), (.0245, .0007, .0030)), .0025)
        q = q0; e = q - A3(.0775, -.004, -.010); c, sn = math.cos(.30), math.sin(.30); e = np.stack([e[:, 0] * .92 - e[:, 2] * .38 * -1, e[:, 1] * c + e[:, 2] * sn, e[:, 2] * c - e[:, 1] * sn], 1)
        ear = smax(ell(e, (0, 0, 0), (.0070, .0310, .0190)), -ell(e, (.0075, .002, .002), (.0058, .0210, .0110)), .003); d = smin(d, ear, .005)
        if f.get('age', 0): d = d + f['age'] * .0011 * (np.exp(-(((q[:, 0] - .026 - (-.03 - q[:, 1]) * .35) / .0035) ** 2 + ((q[:, 1] + .043) / .017) ** 2)) + .5 * np.sin(q[:, 1] * 620) * np.exp(-(((q[:, 1] - .062) / .016) ** 2 + (q[:, 0] / .035) ** 2)) * (q[:, 2] > 0))
        return d * s.hs * min(w, 1)


def joint(a, c, l1, l2, pole):
    """Where the knee or elbow is, when the ends are at a and c. Moves c closer if the limb is too short."""
    d = c - a; L = np.linalg.norm(d); m = (l1 + l2) * .9985
    if L > m: c = a + d * m / L; d = c - a; L = m
    u = d / L; x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = math.sqrt(max(0, l1 * l1 - x * x)); q = np.asarray(pole, float); q = unit(q - u * (q @ u)); return a + u * x + q * h, c


# ------------------------------------------------------------------------------------------------ clothes

CLOTH = 'rubber'  # matt and fine; 'fabric' lets the sun through, which is right for awnings and wrong for trousers

def drape(B, ease, frm=.68, keep=.55):
    """The trunk's outline in cloth that hangs from the chest instead of following the waist."""
    t = B.trunk.t; n = t.more(ease); i0 = int(frm * 64)
    for c in n.c:
        for i in range(i0 - 1, -1, -1): c[i] = max(c[i], c[i] * (1 - keep) + c[i + 1] * keep)
    return n


def folds(t, x, z, amp, seed=0, k=7):
    a = np.arctan2(x, z); return amp * (np.sin(a * k + seed + 1.3 * np.sin(t * 5 + seed)) * .6 + np.sin(a * (k * 2 - 3) + seed * 2.3 - t * 4) * .4)


def attach(d, cut, v, over, k):
    """Join a sleeve or trouser leg v, open at over = 0, to a garment."""
    v = smax(v, over - .02, .004); return smin(d, v, k), np.where(v < d, over, cut)


def seat(B, p, d, e):
    for o in B.sides.values(): d = smin(d, ell(p - (B.pel + B.Rp @ A3(o.s * .078, -.018, -.066)), (0, 0, 0), (.080 + e, .085 + e, .070 + e)), .05)
    return d


def shirt(B, ease=.012, sleeve=.62, bottom=.06, neck=.074, loose=.55, flare=.010, sleeves=(True, True), front=None, amp=1.0, seed=0, vee=0.0, low=.0):
    """A top with sleeves. bottom: how far down the trunk (0 = crotch), sleeve: how far down the upper arm (above 1 it goes on down the forearm)."""
    T = B.trunk; tab = drape(B, 0, .70, loose)
    def fn(p):
        t, x, z = T.co(p); c = np.clip(t, 0, 1); g = step(.70, .0, c); e = ease + flare * g + folds(c, x, z, .0045 * amp * (.25 + g), seed)
        e = e + .0035 * amp * np.sin((np.abs(x) * .8 + (c - .62) * T.L) * 95 + seed) * np.exp(-((c - .66) / .16) ** 2) * np.exp(-((np.abs(x) - .12) / .05) ** 2)
        d = T.d(p, e, tab, cap=.5); up = B.Rc[:, 1]
        for o in B.sides.values():
            d = smin(d, cone(p, B.neck + up * .035 + B.Rc[:, 0] * o.s * .035 - B.Rc[:, 2] * .012, o.sho - B.Rc[:, 0] * o.s * .035 + up * .016 - B.Rc[:, 2] * .006, .034 + ease * .7, .038 + ease), .05)
            if B.man: d = smin(d, ell(((p - T.at(.78, o.s * .070, .072)) @ B.Rc), (0, 0, 0), (.080 + ease, .066 + ease, .034 + ease)), .04)
            elif B.bust: d = smin(d, sph(p, T.at(.665, o.s * .066, .066 + .010 * B.bust), .050 * B.bust ** .5 + .006 + ease), .045)
        cut = (bottom - t) * T.L + .004 * np.sin(np.arctan2(x, z) * 3 + seed)
        if bottom < .3:
            d = seat(B, p, d, ease + .010)
            for o in B.sides.values(): d = smin(d, smax(o.thigh.d(p, ease + .020), cut - .02, .006), .05)
        q = (p - B.neck) @ B.Rc  # the neck hole, lower in front
        r = np.sqrt(q[:, 0] ** 2 + (q[:, 2] - .010) ** 2); hole = np.minimum((neck + .3 * np.maximum(0, q[:, 1])) - r, q[:, 1] + .030 + q[:, 2] * .42 + low * (q[:, 2] > 0))
        if vee: hole = np.where(q[:, 2] > 0, np.maximum(hole, np.minimum(.060 - np.abs(q[:, 0]) * 1.0, q[:, 1] + .035 + vee * (1 - np.abs(q[:, 0]) / .060)) * .8), hole)
        cut = np.maximum(cut, hole)
        if front: cut = np.maximum(cut, -front(t, x, z))
        for i, o in enumerate(B.sides.values()):
            if not sleeves[i]: continue
            u, a, b = o.upper.co(p); cu = np.clip(u, 0, 1); w = ease * 1.1 + .010 * step(.15, 1, cu) * (1 if sleeve <= 1 else .5); w = w + .0035 * amp * np.sin(u * 17 + np.arctan2(a, b) * 2 + seed) * step(.1, .4, cu); v = o.upper.d(p, w); k = .004 + .055 * (1 - step(.02, .36, cu))
            if sleeve > 1:
                r, a2, b2 = o.fore.co(p); w2 = ease * 1.15 + .010 * (1 - step(0, .5, np.clip(r, 0, 1))) + .0040 * amp * np.sin(r * 26 + np.arctan2(a2, b2) * 2 + seed) * (1 - .5 * step(0, 1, r)); d, cut = attach(d, cut, smin(v, o.fore.d(p, w2), .03), np.where(u < .9, -.2, (r - (sleeve - 1)) * o.fore.L), k)
            else: d, cut = attach(d, cut, v, (u - sleeve) * o.upper.L, k)
        return d, cut
    return Cloth(fn)


def tank(B, ease=.006, bottom=.10, strap=.030, low=.10, mid=.060, back=None, seed=0, racer=False, top=9, over=0.0, lap=True):
    """A vest or a sports top: straps over the shoulders. low: how deep the neckline is, mid: half the neck opening."""
    T = B.trunk; back = low * .7 if back is None else back
    def fn(p):
        t, x, z = T.co(p); c = np.clip(t, 0, 1); d = smin(B.torso(p), B.nape(p), .03) - ease - folds(c, x, z, .002, seed); q = (p - B.neck) @ B.Rc; ax = np.abs(q[:, 0]); y = q[:, 1]; fr = q[:, 2] > -.01
        dp = np.where(fr, low, back) + .02; m = np.where(fr, mid, mid * (.62 if racer else 1.0)); e = np.sqrt((ax / m) ** 2 + (np.minimum(0, y - .02) / dp) ** 2); neckcut = np.maximum(m * (1 - e), y - .062)
        arm = ax - (m + strap + np.where(fr | (not racer), 1, .55) * 7.5 * np.maximum(0, -y - .045) ** 2 + .12 * np.maximum(0, -y)); arm = np.where(t < .55, -.1, arm)
        if over:
            cut = (bottom - t) * T.L; d = seat(B, p, d - over * step(.45, .1, c), ease + over)
            for o in B.sides.values() if lap else (): d = smin(d, smax(o.thigh.d(p, ease + over + .004), cut - .02, .006), .05)
        return d, np.maximum(np.maximum((bottom - t) * T.L, neckcut), np.maximum(arm, (t - top) * T.L))
    return Cloth(fn)


def bottoms(B, ease=.012, length=.86, flare=.02, waist=.30, amp=1.0, seed=0, brief=False):
    """Shorts or trousers. length: 0..1 down the thigh, 1..2 down the shin."""
    T = B.trunk
    def fn(p):
        t, x, z = T.co(p); d = T.d(p, ease - .004 * step(.18, .32, t), None, cap=.5)
        d = seat(B, p, d, ease); cut = (t - waist) * T.L
        for o in B.sides.values():
            u, a, b = o.thigh.co(p); c = np.clip(u, 0, 1); an = np.arctan2(a, b); k = min(1, length); kk = .006 + .055 * (1 - step(.02, .28, c))
            w = ease * 1.2 + flare * step(.1, 1, c / k if length <= 1 else c * .5) + .0055 * amp * np.sin(an * 5 + seed + u * 4) * step(.15, .9, c) + .0045 * amp * np.sin(u * 30 + an * 2 + seed) * np.exp(-((c - .08) / .16) ** 2)
            if length <= 1: d, cut = attach(d, cut, o.thigh.d(p, w), (u - length) * o.thigh.L + .004 * amp * np.sin(an * 2 + seed) + (a * o.s * .55 if brief else 0), kk)
            else:
                r, a2, b2 = o.shin.co(p); cr = np.clip(r, 0, 1); an2 = np.arctan2(a2, b2); e2 = ease * 1.2 + flare * (.5 + .5 * cr) + .018 * step(.25, .9, cr) * min(1, ease * 80) + .0050 * amp * np.sin(r * 34 + an2 * 1.5 + seed) * (np.exp(-((cr - .02) / .14) ** 2) + np.exp(-((cr - .94) / .12) ** 2)) + .0030 * amp * np.sin(an2 * 4 + seed)
                w = w + .0055 * amp * np.sin(u * 40 + an * 1.5 + seed) * np.exp(-((c - .95) / .10) ** 2); d, cut = attach(d, cut, smin(o.thigh.d(p, w), o.shin.d(p, e2), .035), np.where(u < .9, -.2, (r - (length - 1)) * o.shin.L), kk)
        return d, cut
    return Cloth(fn)


def skirt(B, hemy, waist=.40, wide=.13, ease=.010, amp=1.0, seed=0, k=8, shift=(0, 0), dress=False):
    """A skirt hanging from the waist to the height hemy, pushed out by the thighs."""
    T = B.trunk; top = T.at(waist); base = T.t.at(np.array([waist, .12])); Rx = rot(B.pose.get('hips', (0,))[0])
    def fn(p):
        y = p[:, 1]; H = top[1] - hemy; g = np.clip((top[1] - y) / H, 0, 1.2); cx = top[0] * (1 - g) + (B.pel[0] + shift[0]) * g; cz = top[2] * (1 - g) + (B.pel[2] + shift[1]) * g; x, z = (p[:, 0] - cx), (p[:, 2] - cz); x, z = x * Rx[0, 0] + z * Rx[2, 0], x * Rx[0, 2] + z * Rx[2, 2]
        a = np.arctan2(x, z); hipy = np.clip(g * H / max(.05, top[1] - B.pel[1] - .02), 0, 1); hs = hipy * hipy * (3 - 2 * hipy); out = np.maximum(0, g * H - .16) / max(.05, H - .16) * wide
        rx = base[0][0] * (1 - hs) + base[0][1] * hs + ease + out; rf, rb = [base[i][0] * (1 - hs) + base[i][1] * hs + ease + out * .85 for i in (1, 2)]; rz = np.where(z > 0, rf, rb)
        fold = amp * (.004 + .024 * g ** 1.3) * (np.sin(a * k + seed + g * 1.4) * .65 + np.sin(a * (k + 5) - seed * 2 + g) * .35); q = np.sqrt((x / rx) ** 2 + (z / rz) ** 2); w = np.sqrt(x * x + z * z); d = np.where(q < 1, (q - 1) * np.minimum(rx, rz), w * (1 - 1 / np.maximum(q, 1e-6))) - fold * step(.05, .4, g)
        d = seat(B, p, d, .014)
        for o in B.sides.values(): d = smin(d, smax(o.thigh.d(p, .014), hemy - y - .02, .01), .07)
        return smax(d, y - top[1] - .02, .01), np.maximum(-1 if dress else y - top[1], hemy - y + .010 * np.sin(a * 3 + seed) * amp)
    return Cloth(fn)


def shoe(B, o, high=1.0, e=.007):
    def fn(p): q = B.sole(o, p); d = B.foot(o, p, e, high=high); d = smax(d, -(q[:, 1] - .012), .004); hole = np.maximum(np.maximum(np.abs(q[:, 0]) - .026, np.abs(q[:, 2] - .002) - .040), (.074 * high - q[:, 1])); return smax(d, -hole, .006)
    return fn


def sole(B, o, h=.024, e=.012, heel=0.0):
    def fn(p): q = B.sole(o, p); d = B.foot(o, p + 0, e); lift = heel * step(.03, -.02, q[:, 2]); return smax(smax(d, q[:, 1] - h + .004 * np.cos(q[:, 2] * 22), .004), -(q[:, 1] + .004), .003)
    return fn


# ------------------------------------------------------------------------------------------------ hair

HAIRLINE = (-.13, -.050, -.030, -.012, .022, .046, .070, .11), (-.075, -.066, -.020, .012, -.004, .050, .078, .082)
def hair(B, style='short', seed=0, thick=1.0, line=0.0):
    f = B.face; w = f.get('wide', 1.0)
    def shell(q, e): return smin(ell(q, (0, .035, -.012), (.0765 * w + e, .083 + e, .098 + e)), ell(q, (0, -.02, -.045), (.055 * w + e * .7, .060, .048 + e * .7)), .03)
    def region(q, low=0.0): return np.interp(q[:, 2], *HAIRLINE) + line * step(.03, .08, q[:, 2]) - low - .010 * np.cos(q[:, 0] * 40) * (q[:, 2] > .04) - q[:, 1]
    def fn(p):
        q = B.toface(p); a = np.arctan2(q[:, 0], -q[:, 2] + .001); y = q[:, 1]; ax = np.abs(q[:, 0])
        comb = np.sin(a * 23 + 3 * np.sin(y * 38 + seed) + seed) * .6 + np.sin(a * 41 + seed * 2 - y * 50) * .4; top = step(.02, .10, y)
        if style == 'short': d = shell(q, (.005 + .013 * top) * thick) - .0022 * comb * (.4 + top); return smax(d, region(q) * .8, .006) * B.hs
        if style == 'crop': d = shell(q, .0045 * thick); return smax(d, region(q) * .8, .004) * B.hs
        if style == 'curly': d = shell(q, (.016 + .016 * top) * thick) - .0050 * wob(q, 170, seed) ; return smax(d, region(q) * .8, .012) * B.hs
        if style == 'swept': d = shell(q, (.007 + .020 * top) * thick) - .0030 * np.sin(q[:, 0] * 150 + q[:, 2] * 30 + 2 * np.sin(q[:, 2] * 40 + seed)) * (.3 + top); return smax(d, region(q) * .8, .007) * B.hs
        if style == 'ring': d = shell(q, .007 * thick) - .0014 * comb; return smax(smax(d, region(q) * .8, .006), y - .040 + q[:, 2] * .35, .008) * B.hs
        if style in ('tail', 'bun'):
            d = smax(shell(q, .0095 * thick) - .0016 * np.sin(np.arctan2(q[:, 0], y - .02) * 26 + seed), region(q) * .8, .006)
            if style == 'bun': d = smin(d, sph(q, (0, .100, -.070), .036) - .0028 * np.sin(np.arctan2(q[:, 0], q[:, 1] - .1) * 9 + q[:, 2] * 160), .010)
            else: sw = B.pose.get('swing', 0); d = smin(d, sph(q, (0, .058, -.112), .016), .008); d = smin(d, path(q, ((0, .060, -.118), (sw * .3, .045, -.155), (sw * .7, -.025, -.172), (sw, -.110, -.160), (sw * 1.1, -.165, -.150)), (.013, .024, .027, .019, .005), .02) - .0028 * np.sin(a * 60 + y * 30), .012)
            return d * B.hs
        # long: a parted cap and a curtain down to the shoulders
        L = {'bob': .105, 'long': .235, 'wavy': .210}[style]; part = np.abs(q[:, 0] - .018); wave = .0060 * np.sin(y * 75 + 3 * np.sin(a * 2 + seed)) * step(.03, -.08, y) if style != 'bob' else 0
        d = shell(q, (.012 + .010 * top) * thick) - .0045 * np.exp(-(part / .008) ** 2) * -1 * (q[:, 2] > -.05) * top - .0022 * comb + 0; d = smax(d, region(q, .012) * .8, .008)
        cz = -.030 - .010 * step(0, -.2, y); bx, bz = .088 * w + .010 * step(0, -.12, y) * (1 if style != 'bob' else .4), .078; c = np.sqrt((q[:, 0] / bx) ** 2 + ((q[:, 2] - cz) / bz) ** 2); cur = (c - 1) * .080 - wave - .0036 * np.sin(a * 17 + 2 * np.sin(y * 22 + seed) + seed); cur = smax(cur, y - .050, .02); cur = smax(cur, -(y + L + .012 * np.sin(a * 9 + seed)), .02)
        inner = np.maximum(np.sqrt((q[:, 0] / (bx - .022)) ** 2 + ((q[:, 2] - cz - .035) / (bz - .010)) ** 2) - 1, 0 * y - 1) * .06; cur = smax(cur, -inner, .012); cur = smax(cur, q[:, 2] - .030 - .10 * np.maximum(0, y - .02) * 3, .012)
        return smin(d, cur, .018) * B.hs
    return fn


def beard(B, style='full'):
    """A thin layer over the jaw."""
    def fn(p):
        q = B.toface(p); ax = np.abs(q[:, 0]); d = B.headd(p) / B.hs - .0032 - .0010 * wob(q, 400)
        if style == 'tash': r = np.maximum(np.maximum(np.abs(q[:, 1] + .0445 + ax * .28) - .0062, ax - .027), .06 - q[:, 2])
        else: top = -.052 + step(.030, .066, ax) * .045 - .004 * np.sin(ax * 90); r = np.maximum(q[:, 1] - top, np.maximum(-.014 - q[:, 2], .0));  m = np.maximum(np.maximum(np.abs(q[:, 1] + .0445 + ax * .25) - .0055, ax - .031), .06 - q[:, 2]); r = np.minimum(r, m); r = np.maximum(r, -(np.sqrt((ax / .021) ** 2 + ((q[:, 1] + .0595) / .0095) ** 2) - 1) * .009)
        return smax(d, r, .0025) * B.hs
    return fn


# ------------------------------------------------------------------------------------------------ putting a person together

SKIN = [0xe9b79f, 0xd9a083, 0xbf8769, 0x9d684c, 0x744933, 0x5c3a29]
CACHE = {}


class Maker:
    """Collects a person's pieces. Raw meshes are kept while the three levels are built."""
    def __init__(s, name, level, B, scale=1.0): s.name, s.level, s.B, s.k, s.solids = name, level, B, scale, []; s.at = lambda *v: v[2 - level]

    def piece(s, key, fn, h, counts, slot, col, tint=0.0, box=None, keep=None, dense=None, trim=None, paint=None, sway=0.0, uv=None, normals=.0014, lining=.004, under=()):
        """fn: the field. counts: triangles at the three levels (None: leave out). col: hex, or a function of points. keep(points): which part to keep."""
        n = s.at(*counts)
        if not n: return None
        n = int(n * (1 if key == 'head' else .84))
        ck = (s.name, key)
        if ck not in CACHE:
            if box is None:
                g = np.stack(np.meshgrid(np.arange(-1.3, 1.3, .045), np.arange(-.1, 2.1, .045), np.arange(-1.3, 1.3, .045), indexing='ij'), -1).reshape(-1, 3); d = np.concatenate([fn(q) for q in np.array_split(g, 4)]); g = g[d < .075]; box = g.min(0) - .02, g.max(0) + .02
            f = fn.outer if isinstance(fn, Cloth) else fn; V, F = nets(f, box[0], box[1], h); V = settle(f, V, 2, h)
            if isinstance(fn, Cloth): V, F = clip(V, F, fn.cut(V))
            if trim is not None: V, F = clip(V, F, trim(V))
            if keep is not None and len(F): V, F = pack_(V, F[keep(V)[F].any(1)])
            CACHE[ck] = V, F
        V, F = CACHE[ck]
        if not len(F): return None
        V, F = thin(V, F, n, dense(V) if dense else .35 * np.exp(-(fn.cut(V) / .012) ** 2) if isinstance(fn, Cloth) and s.level == 2 else None)
        f = fn.outer if isinstance(fn, Cloth) else fn
        if s.level: V = settle(f, V, 1, .003)
        g = grad(f, V, normals if s.level == 2 else .004); N = g / np.maximum(1e-9, ln(g))[:, None]; C = col(V, N) if callable(col) else np.tile(lin(col), (len(V), 1)); C = np.clip(C, 0, 1)
        if under:  # what lies under other clothes keeps clear of them, however coarse the mesh
            q = np.minimum.reduce([x(V) for x in under]) if under else None; V = V - N * (np.clip(.5 - q / s.at(.006, .016, .03), 0, 1) * s.at(.004, .026, .03))[:, None]
        def put(V, F, N, C, W):
            p = Part(V * s.k, F, slot, C, N=N); p.tint = tint
            if slot == CLOTH and not uv and s.level: p.UV = np.stack([W[:, 0] - W[:, 2] * .45, W[:, 1]], 1) * 5.5
            if sway: p.sway = sway(W) if callable(sway) else sway
            if uv: p.UV = uv(W)
            return p
        if isinstance(fn, Cloth) and s.level == 2:  # the inside of the hems, and their edge
            c = fn.cut(V); e = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); u, k = np.unique(e, axis=0, return_counts=True); rim = u[k == 1]; rim = rim[(c[rim] > -.006).all(1)]; d = {tuple(q) for q in rim.tolist()}
            inn = F[(c[F] > -.014).any(1)]; W = V - N * lining; put(W, inn[:, ::-1], -N, C * .62, V); R = [(a, b) for t in F[(c[F] > -.006).sum(1) > 1].tolist() for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])) if (min(a, b), max(a, b)) in d]
            if R: R = np.array(R); n = len(V); put(np.concatenate([V, W]), np.stack([R[:, 1], R[:, 0], R[:, 0] + n, R[:, 1] + n], 1), None, np.concatenate([C, C]) * .9, np.concatenate([V, V]))
        if os.environ.get('PIECES') and s.level == 2: say('   ', s.name, key, len(F))
        return put(V, F, N, C, V)

    def stick(s, skin, hair, top, legs, shoes=0xe9e6de, sleeve=1.0, skirt=None, tint=1.0, legtint=0.0):
        """Somebody across the park: about sixty triangles. legs: colours of thigh and shin, sleeve: how much of the arm is covered (0..2)."""
        B = s.B; k = s.k; skin = lin(SKIN[skin]); L3 = lambda c: lin(c) if isinstance(c, int) else c
        def bar(P, r, n, slot, col, tint=0.0, ends=(0, 0), front=None):
            q = sweep(np.array(P) * k, circle(1, n), slot, 0, up=B.Rc[:, 2] if front is None else front, scale=lambda t: np.array(r[int(round(t * (len(P) - 1)))]) * k, caps=False, smooth=180); q.C[:] = L3(col); q.tint = tint; m = len(P)
            if ends[0]: q.F.append(tuple(range(n))[::-1])
            if ends[1]: q.F.append(tuple((m - 1) * n + i for i in range(n)))
            c = q.V.mean(0); f = q.F[0]
            if np.cross(q.V[f[1]] - q.V[f[0]], q.V[f[2]] - q.V[f[0]]) @ (q.V[list(f)].mean(0) - (q.V[:n].mean(0) + q.V[n:2 * n].mean(0)) / 2) < 0: q.F = [g[::-1] if len(g) == 4 and len(set(i // n for i in g)) == 2 else g for g in q.F]
            for i, g in enumerate(q.F):
                if len(set(j // n for j in g)) == 1 and np.cross(q.V[g[1]] - q.V[g[0]], q.V[g[2]] - q.V[g[0]]) @ (q.V[list(g)].mean(0) - c) < 0: q.F[i] = g[::-1]
            return q
        T = B.trunk; c = T.t.at(np.array([.1, .45, .84])); sho = B.neck + B.Rc[:, 1] * .02; F, U = B.Rh[:, 2], B.Rh[:, 1]; h = B.hs
        bar([T.at(.02), T.at(.80), sho], [(c[0][0] + .02, .115), (c[0][2] + (.06 if sleeve else .03), .125), (.075, .055)], 4, CLOTH, top, tint, (1, 0))
        bar([sho, B.head - U * .02, B.head + U * .115 * h], [(.045, .05), (.084 * h, .098 * h), (.05, .06)], 4, 'skin', skin, 0, (0, 1), F)
        if hair is not None: bar([B.head + U * (.01 - .05 * hair[1]) - F * .034, B.head + U * .140 * h - F * .012], [(.088, .080), (.074, .088)], 4, 'wood', hair[0], 0, (0, 1), F)
        for o in B.sides.values():
            a, b = sleeve > .4, sleeve > 1; bar([o.sho, o.elb], [(.054, .054), (.044, .044)], 3, CLOTH if a else 'skin', top if a else skin, tint if a else 0); bar([o.elb, o.wr + o.hand[0] * .12], [(.044, .044), (.030, .030)], 3, CLOTH if b else 'skin', top if b else skin, tint if b else 0)
            if skirt is None: bar([o.hip, o.knee], [(.095, .10), (.062, .066)], 3, CLOTH if legs[0] is not None else 'skin', legs[0] if legs[0] is not None else skin, legtint)
            f = o.ank + o.toe @ A3(0, -.045, 0); bar([o.knee, f], [(.058, .062), (.040, .045)], 3, CLOTH if legs[1] is not None else 'skin', legs[1] if legs[1] is not None else skin); bar([f - o.toe[:, 2] * .07, f + o.toe[:, 2] * .19], [(.045, .050), (.030, .008)], 3, 'rubber', shoes, 0, (0, 0), o.toe[:, 1])
        if skirt: a = T.at(.40); bar([a, A3(B.pel[0], skirt[0], B.pel[2])], [(.14, .11), (skirt[1], skirt[1] * .85)], 5, CLOTH, top, tint, (0, 1))

    def hidden(s, V):
        """True where skin shows."""
        ok = np.ones(len(V), bool)
        for f in s.solids: ok &= f(V) > -.011
        return ok

    def cloth(s, key, fn, counts, slot, col, tint=0.0, h=.007, **kw): p = s.piece(key, fn, h, counts, slot, col, tint, keep=(lambda V: s.hidden(V)) if s.solids else None, under=list(s.solids), **kw); s.solids.append(fn); return p

    def hair(s, fn, h, counts, slot, col, **kw): p = s.piece('hair', fn, h, counts, slot, col, keep=s.hidden if s.solids else None, under=list(s.solids), **kw); s.solids.append(fn); return p

    def flesh(s, tone, hands=(230, 28), body=(860, 150), head=(960, 170), feet=None, lips=None, stubble=0.0, nails=None, blush=1.0, eyes=0x3a2414, brows=0x20140c, shades=None, lash=1.0, closed=False):
        B = s.B; base = lin(SKIN[tone]) if tone < len(SKIN) else lin(tone); dark = tone / 5.0; red = base * A3(1.10, .74, .70); lip = lin(lips) if lips else base * A3(1.02, .60, .58) * (1 - .12 * dark)
        def tones(V, N):
            q = B.toface(V); ax = np.abs(q[:, 0]); C = np.tile(base, (len(V), 1)); mix = lambda C, c, k: C * (1 - k[:, None]) + c * k[:, None]; hd = step(.16, .11, ln(q))
            C = mix(C, red, blush * hd * .38 * np.exp(-(((ax - .043) / .018) ** 2 + ((q[:, 1] + .022) / .018) ** 2))); C = mix(C, red, blush * hd * .30 * np.exp(-((ax / .013) ** 2 + ((q[:, 1] + .024) / .012) ** 2)) * (q[:, 2] > .08))
            C = mix(C, red, .30 * np.exp(-(((ax - .080) / .010) ** 2 + (q[:, 1] / .035) ** 2)) * hd); C = mix(C, base * .72, hd * .45 * np.exp(-(((ax - .0315) / .017) ** 2 + ((q[:, 1] - .012) / .012) ** 2)) * (q[:, 2] > .05))
            if stubble: C = mix(C, base * .55 + lin(brows) * .25, stubble * hd * step(-.034 , -.052, q[:, 1] - step(.03, .065, ax) * .045) * (q[:, 2] > -.02) * (1 - np.exp(-((ax / .022) ** 2 + ((q[:, 1] + .059) / .008) ** 2))))
            q[:, 1] -= B.face.get('smile', .6) * .0042 * np.clip(ax / .021, 0, 1.3) ** 2 * (np.abs(q[:, 1] + .057) < .03); k = np.exp(-((ax / .0190) ** 4 + ((q[:, 1] + .0592) / .0080) ** 4)) * (q[:, 2] > .075); C = mix(C, lip, np.clip(k * 1.3, 0, 1) * .6)
            for o in B.sides.values():
                for c, r in ((o.elb, .040), (o.knee + o.thigh.Z * .05, .045)): C = mix(C, red * .92, .22 * np.exp(-(ln(V - c) / r) ** 2))
                D, NN, S, *_ = o.hand; w = (V - o.wr) @ D; C = mix(C, red, .22 * step(.07, .11, w) * (ln(V - o.wr) < .24)); C = mix(C, base * (1 + .35 * dark) + .05 * dark, .55 * dark * (ln(V - o.wr) < .22) * step(.2, .7, (N * NN).sum(1)))
            return C
        out = []; cutn = B.collar; over = [f for f in s.solids]
        far = lambda V, c, r: r - ln(V - c); ank = lambda o, V: (V - o.ank) @ unit(o.knee - o.ank) - .035
        def own(V):  # above 0: what the body leaves to the head, hands and feet
            c = np.minimum(cutn(V), far(V, B.head, .20))
            for o in B.sides.values():
                if hands: c = np.maximum(c, np.minimum(wristcut(o, V), far(V, o.wr, .11)))
                if feet: c = np.maximum(c, np.minimum(-ank(o, V), far(V, o.ank, .25)))
            return c
        if s.level == 1:  # across the street: all of it in one mesh, so nothing can come apart
            n = head[1] + body[1] + 2 * hands[1] * bool(hands) + 2 * (feet[1] if feet else 0); hand = [lambda p, o=o: B.hand_(o, p) for o in B.sides.values()] if hands else []; foot = [lambda p, o=o: B.barefoot(o, p) for o in B.sides.values()] if feet else []
            return s.piece('all', lambda p: np.minimum.reduce([B.flesh(p)] + [f(p) for f in hand + foot]), .0062, (0, n), 'skin', tones, keep=s.hidden, under=over, dense=lambda V: np.maximum.reduce([.55 * (ln(V - B.head) < .15) + .45 * facial(B, V)] + [.45 * (ln(V - o.wr - o.hand[0] * .07) < .09) for o in B.sides.values()]))
        c = B.head; r = A3(.165, .235, .165); out.append(s.piece('head', B.bust_, .0036, head, 'skin', tones, box=(c - r, c + A3(.165, .165, .165)), trim=lambda V: np.maximum(-cutn(V), (np.abs(V - c) - r).max(1) + .012), keep=s.hidden, dense=lambda V: facial(B, V), under=over))
        s.lip = lip
        if s.level == 2: s.features(tone, eyes, brows, shades, lash, closed)
        out.append(s.piece('body', B.flesh, .008, body, 'skin', tones, trim=own, keep=s.hidden, under=over))
        for k, o in B.sides.items():
            m = o.wr + o.hand[0] * .07
            if hands: out.append(s.piece('hand' + k, lambda p, o=o: smin(B.hand_(o, p), o.fore.d(p), .001 + .014 * step(-.028, .002, (p - o.wr) @ unit(o.wr - o.elb))), .0030, hands, 'skin', tones, box=(m - .125, m + .125), keep=s.hidden, trim=lambda V, o=o: np.maximum(-wristcut(o, V), np.abs(V - (o.wr + o.hand[0] * .07)).max(1) - .117)))
        def band(c, u, field, n, r0):
            x = unit(np.cross(u, A3(.3, .2, 1))); z = np.cross(x, u); a = np.linspace(0, TAU, n + 1)[:-1]; d = np.outer(np.cos(a), x) + np.outer(np.sin(a), z); rows = []
            for h in (-.007, .007):
                r = np.full(n, r0)
                for _ in range(40): r = r - np.clip(field(c + u * h + d * r[:, None]) + .0075, -.008, .008) * .8
                rows.append(c + u * h + d * r[:, None])
            P = np.concatenate(rows); N = np.concatenate([d, d]); q = Part(P * s.k, [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], 'skin', np.tile(base * .7, (2 * n, 1)), N=N); q.ao = 0; f = q.F[0]
            if np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]]) @ d[0] < 0: q.F = [f[::-1] for f in q.F]
        u = unit(B.head - B.neck); band(B.neck + (B.head - B.neck) * .18, u, lambda p: smin(B.torso(p), B.nape(p), .035), 16, .10)
        for o in B.sides.values():
            if hands: u = unit(o.wr - o.elb); band(o.wr - u * .030, u, o.fore.d, 9, .06)
            if feet: u = unit(o.knee - o.ank); band(o.ank + u * .035, u, lambda p, o=o: B.leg(o, p), 10, .08)
        if feet:
            for k, o in B.sides.items(): m = o.ank + o.toe @ A3(0, -.03, .06); out.append(s.piece('foot' + k, lambda p, o=o: B.barefoot(o, p), .0038, feet, 'skin', tones, box=(m - .17, m + .17), keep=s.hidden, trim=lambda V, o=o: np.maximum(ank(o, V), np.abs(V - (o.ank + o.toe @ A3(0, -.03, .06))).max(1) - .162)))
        return out

    # ---- small things on the face, laid on its surface
    def onface(s, x, y, lift=.0008):
        B = s.B; x, y = np.asarray(x, float), np.asarray(y, float); z = np.full(len(x), .125)
        for _ in range(26): P = B.head + (np.stack([x, y, z], 1) * B.hs) @ B.Rh.T; z = z - np.clip(B.headd(P) / B.hs - lift, -.01, .01) * .9
        return B.head + (np.stack([x, y, z], 1) * B.hs) @ B.Rh.T
    def patch(s, x, y, F, slot, C, lift, tint=0.0):
        P = s.onface(x, y, lift); N = grad(s.B.headd, P, .002); N /= ln(N)[:, None]; p = Part(P * s.k, F, slot, C, N=N); p.tint = tint; p.ao = .5
        p.F = [f if np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]]) @ N[f[0]] > 0 else f[::-1] for f in p.F]; return p
    def features(s, tone, eyes, brows, shades, lash, closed):
        w = s.B.face.get('wide', 1.0); W = lin(0xdcd4cb); I = lin(eyes); K = lin(0x120c0a); hc = lin(brows); m = 1.0 if s.B.man else 1.10
        for sg in (1, -1):
            cx, cy = .0315 * w, .0090
            if not shades:
                a = np.linspace(0, TAU, 11)[:-1]; ox = cx + np.cos(a) * .0142 * m; oy = cy + np.where(np.sin(a) > 0, .0054 * m, .0046) * np.sin(a) * (1 - .15 * np.cos(a)) + .0010 * np.cos(a)
                if not closed:
                    s.patch(sg * np.append(ox, cx), np.append(oy, cy), [(i, (i + 1) % 10, 10) for i in range(10)], 'paint', np.concatenate([np.tile(W * .72, (10, 1)), [W]]), .0004)
                    b = np.linspace(0, TAU, 9)[:-1]; s.patch(sg * np.append(cx + np.cos(b) * .0064, cx), np.append(np.clip(cy + .0004 + np.sin(b) * .0064, cy - .0043, cy + .0048), cy), [(i, (i + 1) % 8, 8) for i in range(8)], 'glass', np.concatenate([np.tile(I * 1.6, (8, 1)), [K * .2]]), .0009)
                t = np.linspace(-1, 1, 6); ly = cy + (.0052 * m * np.sqrt(np.maximum(0, 1 - t * t)) if not closed else -.003 * (1 - t * t)); lx = cx + t * .0150 * m; th = (.0022 if s.B.man else .0032) * lash; s.patch(sg * np.concatenate([lx, lx + .0012 * t]), np.concatenate([ly - .0004, ly + th * (1 - .4 * t * t) + .001 * (t > .8)]), [(i, i + 1, i + 7, i + 6) for i in range(5)], 'skin', np.tile(K, (12, 1)), .0011)
            t = np.linspace(0, 1, 6); bx = .0125 + t * .0360; by = .0282 + .0048 * np.sin(t * PI * .72) - .0030 * t; h = (.0044 if s.B.man else .0029) * (1 - .55 * t); s.patch(sg * np.concatenate([bx, bx]) * w, np.concatenate([by - h / 2, by + h]), [(i, i + 1, i + 7, i + 6) for i in range(5)], 'skin', np.tile(hc, (12, 1)), .0016)
        x = np.linspace(-1, 1, 9); e = 1 - x * x; bow = np.exp(-(x / .16) ** 2); L = s.B.face['lips'] ** .6; mx = x * .0225 * w; sm = s.B.face.get('smile', .6) * .0042 * x * x; my = -.0588 + sm; up = my + .0052 * L * e ** .7 * (1 - .22 * bow); lo = my - .0064 * L * e ** .6
        q = [(i, i + 1, i + 10, i + 9) for i in range(8)]; s.patch(np.concatenate([mx, mx]), np.concatenate([my, up]), q, 'skin', np.concatenate([np.tile(s.lip * .80, (9, 1)), np.tile(s.lip, (9, 1))]), .0007); s.patch(np.concatenate([mx, mx]), np.concatenate([my, lo]), q, 'skin', np.concatenate([np.tile(s.lip * .95, (9, 1)), np.tile(s.lip * 1.08, (9, 1))]), .0007); s.patch(np.concatenate([mx, mx]), np.concatenate([my - .0004, my + .0007 * e + .0002]), q, 'skin', np.tile(s.lip * .30, (18, 1)), .0012)
        if shades: s.sunglasses(*shades)
    def sunglasses(s, frame, glass, big=1.0):
        B = s.B; w = B.face.get('wide', 1.0); put = lambda q: B.head + (np.asarray(q, float) * B.hs) @ B.Rh.T
        for sg in (1, -1):
            o = [(math.copysign(abs(math.cos(a)) ** .7, math.cos(a)) * .0265 * big, math.copysign(abs(math.sin(a)) ** .75, math.sin(a)) * .0205 * big * (1 if math.sin(a) < 0 else .82)) for a in np.linspace(0, TAU, 13)[:-1]]; Q = lambda k, dz: np.array([(sg * (.0335 * w + x * k), .0060 + y * k, .0935 + dz - 2.6 * (abs(.0335 * w + x * k) - .015) ** 2 * 3.0) for x, y in o])
            r0, r1, r2 = Q(1.0, .0), Q(1.13, -.0008), Q(1.13, -.0050); c = np.array([[sg * .0335 * w, .0060, .0945 - 7.8 * (.0185 * w) ** 2]]); V = np.concatenate([r0, c]); F = [(i, (i + 1) % 12, 12) for i in range(12)]; F = F if sg > 0 else [f[::-1] for f in F]; N = np.tile(B.Rh[:, 2], (13, 1)) + (V - c) @ B.Rh.T * 9; Part(put(V) * s.k, F, 'glass', glass, N=N / ln(N)[:, None])
            g = grid(np.stack([put(r0), put(r1), put(r2)]) * s.k, 'rubber', frame, wrap=True, flip=sg > 0, smooth=40)
            a, b = put((sg * .066 * w, .012, .073)), put((sg * .0800 * w, .008, .005)); sweep([a * s.k, b * s.k], [(-.0012 * s.k, -.003 * s.k), (.0012 * s.k, -.003 * s.k), (.0012 * s.k, .003 * s.k), (-.0012 * s.k, .003 * s.k)], 'rubber', frame)
        a, b, c = put((-.009, .012, .0985)), put((0, .014, .1010)), put((.009, .012, .0985)); sweep(np.array([a, b, c]) * s.k, circle(.0022 * s.k, 4), 'rubber', frame)

    def shoes(s, kind='sneaker', col=0xf2f0ea, solec=0xf6f4ee, counts=(170, 24, 0), tint=0.0, heel=0.0):
        B = s.B
        for k, o in B.sides.items():
            m = o.ank + o.toe @ A3(0, -.03, .06); bx = (m - .17, m + .17)
            if kind in ('flip', 'sandal'):
                s.piece('sole' + k, lambda p, o=o: slab(B, o, p), .005, (70, 12, 0), 'rubber', solec, box=bx); 
                if s.level == 2:
                    put = lambda x, y, z: (o.ank + o.toe @ A3(x * o.s, y - .085, z)) * s.k; r = .0045 if kind == 'flip' else .006
                    for x in ((-.048, .044) if kind == 'flip' else (-.050, .046)): sweep(spline([put(-.016, .014, .150), put(x * .45, .050, .110), put(x, .034, .045), put(x * 1.02, .004, .030)], 4), [(-r, -.0015), (r, -.0015), (r, .0015), (-r, .0015)], 'rubber', col)
                    if kind == 'sandal': sweep(spline([put(math.cos(a) * .043, .078 + .012 * math.sin(a), -.006 + math.sin(a) * .050) for a in np.linspace(0, TAU, 9)[:-1]], 2, closed=True), circle(.004, 4), 'rubber', col, closed=True)
                continue
            hi = 1.0 if kind != 'loafer' else .80; s.piece('shoe' + k, shoe(B, o, hi), .005, counts, 'paint', col, tint, box=bx); s.piece('sole' + k, sole(B, o, .026 if kind == 'sneaker' else .016), .005, (90, 16, 0), 'rubber', solec, box=bx)
            if s.level == 2 and kind == 'sneaker':  # laces
                for i in range(4): z = .070 + i * .017; y = .088 - i * .0105; put = lambda x, yy: (o.ank + o.toe @ A3(x, yy - .085, z)) * s.k; sweep(spline([put(-.022, y - .008), put(0, y + .003), put(.022, y - .008)], 2), circle(.0025, 4), CLOTH, solec)
        if kind in ('sneaker', 'loafer'): s.solids.append(lambda p: np.minimum(*[shoe(B, o, 1.0)(p) for o in B.sides.values()]))



def collar(m, sh, col, w=.036, r=.072, tint=1.0, stand=.020, gap=.55, slot=CLOTH):
    """A shirt collar folded over the neck hole. gap: how far it stays open in front (radians)."""
    if m.level < 1: return
    B = m.B; a = np.linspace(gap, TAU - gap, m.at(21, 9, 0)); d = np.stack([np.sin(a), 0 * a, np.cos(a)], 1); k = np.abs(1 - np.abs(a - PI) / PI) * 0; wd = w * (1 + .45 * np.exp(-((np.minimum(a, TAU - a) - gap) / .35) ** 2)); rows = []
    def lie(q, up):  # drop points onto the cloth
        y = np.full(len(q), .16)
        for _ in range(40): P = B.neck + (q + np.stack([0 * y, y, 0 * y], 1)) @ B.Rc.T; y = y - np.clip(sh.outer(P) - up, -.01, .01) * .8
        return P
    rr = r + .010 * (np.cos(a) > 0) * np.cos(a); base = lie(d * rr[:, None] + A3(0, 0, .010), .000); top = base + B.Rc[:, 1] * stand + (d @ B.Rc.T) * -.003; fold = top + B.Rc[:, 1] * .001 + (d @ B.Rc.T) * .009; edge = lie(d * (rr + wd)[:, None] + A3(0, 0, .010), .006)
    G = np.stack([base, top, fold, edge]); out = grid(G * m.k, slot, col, smooth=70); inn = grid(G * m.k, slot, col, flip=True, smooth=70); c = (B.neck + B.Rc[:, 1] * -.1) * m.k
    f = out.F[len(out.F) // 2]; n = np.cross(out.V[f[1]] - out.V[f[0]], out.V[f[2]] - out.V[f[0]])
    out.tint = inn.tint = tint


def slab(B, o, p):
    """The sole of a flip-flop."""
    q = B.sole(o, p); d = B.foot(o, p, .006); return smax(smax(d, q[:, 1] - .004, .003), -(q[:, 1] + .014), .003)
def wristcut(o, p): return (p - o.wr) @ unit(o.wr - o.elb) + .030
def facial(B, V):
    q = B.toface(V); ax = np.abs(q[:, 0]); k = np.exp(-(((ax - .026) / .022) ** 2 + ((q[:, 1] - .010) / .016) ** 2)) + np.exp(-((ax / .018) ** 2 + ((q[:, 1] + .026) / .018) ** 2)) + np.exp(-((ax / .026) ** 2 + ((q[:, 1] + .059) / .014) ** 2)) + .75 * np.exp(-(((ax - .080) / .014) ** 2 + ((q[:, 1] + .003) / .036) ** 2 + ((q[:, 2] + .010) / .024) ** 2))
    return np.clip(np.where(q[:, 2] > .02, k, k * (ax > .06)), 0, 1)
def strands(B, k=2.6):
    def f(V): q = B.toface(V); a = np.arctan2(q[:, 0], -q[:, 2] + .001); return np.stack([a * .12 * k, q[:, 1] * k * .5], 1)
    return f


# ------------------------------------------------------------------------------------------------ the cast

PEOPLE = {}
def cast(fn):
    PEOPLE['person_' + fn.__name__] = fn
    return fn


def lay(m, g, t, x, up=.003, front=1):
    """Points on the front of a garment (or the back, front = -1), t up the trunk and x across, lifted off it a little."""
    T = m.B.trunk; t, x = np.broadcast_arrays(np.asarray(t, float), np.asarray(x, float)); f = g.outer if isinstance(g, Cloth) else g; o = np.array([T.at(a) for a in t.ravel()]); i = [int(round(a * (len(T.T) - 1))) for a in t.ravel()]; z = np.full(t.size, .30)
    for _ in range(45): P = o + T.X[i] * x.ravel()[:, None] + T.Z[i] * (z * front)[:, None]; z = z - np.clip(f(P) - up, -.012, .012) * .8
    return P.reshape(t.shape + (3,))
def strip(m, g, ts, x0, x1, slot, col, up=.004, tint=0.0, front=1, both=False):
    """A band sewn on: between x0 and x1 (numbers per step of ts)."""
    P = np.stack([lay(m, g, ts, x0, up, front), lay(m, g, ts, x1, up, front)], 1) * m.k; q = grid(P, slot, col, smooth=60); q.tint = tint; f = q.F[0]; n = np.cross(q.V[f[1]] - q.V[f[0]], q.V[f[2]] - q.V[f[0]])
    if n @ m.B.trunk.Z[20] * front < 0: q.F = [f[::-1] for f in q.F]
    if both: b = q.copy(); b.F = [f[::-1] for f in b.F]
    return q


def inhead(m): B = m.B; return lambda q: (B.head + (np.asarray(q, float) * B.hs) @ B.Rh.T) * m.k
def rings_(m, rows, n, slot, col, w=1.0, warp=None):
    """Turned in the head's frame: rows of (radius, height), wider front to back."""
    a = np.linspace(0, TAU, n + 1)[:-1]; put = inhead(m); G = []
    for r, y in rows: q = np.stack([np.sin(a) * r * .84 * w, 0 * a + y, np.cos(a) * r - .008], 1); q[:, 1] += (warp(a, r) if warp else 0); G.append(put(q))
    p = grid(np.array(G), slot, col, wrap=True, smooth=50); return p
def onhead(m, a, y, up, r0=.17):
    """Points round the head at height y, lying on hair and skin."""
    B = m.B; f = m.solids[-1] if m.solids else B.headd; a, y = np.broadcast_arrays(np.asarray(a, float), np.asarray(y, float)); r = np.full(a.size, r0); d = np.stack([np.sin(a.ravel()), 0 * r, np.cos(a.ravel())], 1); o = np.stack([0 * r, y.ravel(), 0 * r - .010], 1)
    for _ in range(50): P = B.head + ((o + d * r[:, None]) * B.hs) @ B.Rh.T; r = r - np.clip(np.minimum(f(P), B.headd(P)) - up, -.01, .01) * .8
    return (B.head + ((o + d * r[:, None]) * B.hs) @ B.Rh.T).reshape(a.shape + (3,)) * m.k
def hat(m, col=0xe2cfa0, band=0x2b2320, brim=.170, h=.150, tip=0.0):
    """A straw hat."""
    n = m.at(22, 10, 0)
    if not n: return
    warp = lambda a, r: np.maximum(0, (r - .105) / .06) * (.012 * -np.cos(2 * a) - .004) + tip * np.cos(a) * r
    c = [(brim, .058), (.118, .060), (.110, .064)]; top = [(.107, .092), (.100, h - .006), (.084, h + .006), (.045, h - .002), (.0005, h - .012)]; k = 1 if m.level == 2 else 2
    q = rings_(m, c, n, 'wood', col, warp=warp); flip_up(q, m); u = rings_(m, [(brim, .056), (.100, .058)], n, 'wood', col, warp=warp); flip_up(u, m, -1); b = rings_(m, [(.1125, .062), (.1095, .092)], n, CLOTH, band); flip_out(b, m); t = rings_(m, top[:: k] if k == 1 else [top[0], top[1], top[4]], n, 'wood', col); flip_up(t, m)
def flip_up(p, m, s=1):
    up = m.B.Rh[:, 1]; p.F = [f if np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]]) @ up * s >= -1e-12 or len(f) < 3 else f[::-1] for f in p.F]
def flip_out(p, m):
    c = p.V.mean(0); f = p.F[0]
    if np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]]) @ (p.V[list(f)].mean(0) - c) < 0: p.F = [f[::-1] for f in p.F]
def cap(m, col, bill=None, back=False, tint=0.0):
    """A baseball cap."""
    n = m.at(18, 9, 0)
    if not n: return
    rows = [(.114, .040), (.113, .062), (.106, .090), (.088, .117), (.056, .134), (.0005, .140)]; q = rings_(m, rows if m.level == 2 else rows[::2] + rows[-1:], n, CLOTH, col); flip_up(q, m); q.tint = tint; f = q.F[0]
    a = np.linspace(-.85, .85, m.at(9, 5, 0)); s = -1 if back else 1; put = inhead(m); G = [put(np.stack([np.sin(a) * (.094 + .078 * k * np.cos(a * 1.1) ** .8) * (1 - .10 * k), .046 - .020 * k - .030 * k * np.sin(a) ** 2, s * (np.cos(a) * (.104 + .078 * k))], 1)) for k in (0, .5, 1)]
    for fl in (0, 1):
        p = grid(np.array(G) + (0 if fl else m.B.Rh[:, 1] * .004), CLOTH, bill or col, smooth=50); flip_up(p, m, -1 if fl else 1); p.tint = tint


def slabbox(m, M, size, slot, col, r=.004, **kw): return box((0, 0, 0), size, slot, col, r=r if m.level == 2 else 0, seg=1, M=Matrix.Scale(m.k, 4) @ M, **kw)
def frame3(o, X, Y): return frame(o, X, Y)
def phone(m, o):
    if not m.level: return
    D, N, S = o.hand[0], o.hand[1], o.hand[2]; c = o.wr + D * .085 + N * .030; slabbox(m, frame3(c, unit(S * .35 + D), N), (.150, .009, .072), 'rubber', 0x15161a); slabbox(m, frame3(c + N * .0052, unit(S * .35 + D), N), (.140, .001, .064), 'glass', 0x30363c, 0)
def cup(m, o, col=0xf4f1ea, sleeve=0x8a5a36):
    if not m.level: return
    D, N, S = o.hand[0], o.hand[1], o.hand[2]; up = unit(S * .9 + A3(0, .5, 0)); c = o.wr + D * .075 + N * .040; f = frame3(c, unit(np.cross(up, D)), up); M = Matrix.Scale(m.k, 4) @ f; n = m.at(14, 7, 0); lathe([(.0001, -.055), (.028, -.055), (.038, .050)], n, 'paint', col, M, axis='y'); lathe([(.0315, -.030), (.0375, .028)], n, CLOTH, sleeve, M @ Matrix.Scale(1.03, 4), axis='y'); lathe([(.040, .048), (.040, .056), (.034, .064), (.0001, .064)], n, 'rubber', 0x2a2420, M, axis='y')


def towel(m, L=1.95, W=.86, z=0.0, x=0.0, a=0x2f8fa8, b=0xf3efe4, tint=0.0, yaw=0.0):
    """A striped beach towel, a little rumpled."""
    n, k = m.at(18, 6, 2), m.at(9, 9, 1); R = rnd(6); H = np.array([[R.uniform(0, .012) for _ in range(3)] for _ in range(n + 1)])
    for i in range(k):
        x0, x1 = -W / 2 + W * i / k, -W / 2 + W * (i + 1) / k; P = np.array([[(x + xx + .010 * math.sin(j * 1.1 + 2), .010 + H[j, (i + (xx == x1)) % 3] * .8, z - L / 2 + L * j / n + .012 * math.sin(xx * 9)) for xx in (x0, x1)] for j in range(n + 1)]) @ rot(yaw).T
        q = grid(P * m.k, CLOTH, a if i % 2 == 0 else b, smooth=60); q.tint = tint if i % 2 == 0 else 0; q.F = [f if np.cross(q.V[f[1]] - q.V[f[0]], q.V[f[2]] - q.V[f[0]])[1] > 0 else f[::-1] for f in q.F]


OUTLINE = [np.linspace(0, 1, 41), pchip([0, .02, .10, .28, .50, .70, .86, .95, .985, 1], [.40, .50, .70, .93, 1.0, .90, .62, .34, .17, .02])(np.linspace(0, 1, 41))]
def surfboard(m, M, L=1.88, W=.47, T=.058, col=0xf4f0e4, stripe=0xe8743a, fin=0x24333c):
    """Long axis along z, deck looking along +y, in the frame M."""
    n, k = m.at(18, 7, 4), m.at(12, 6, 4); rows = []; M = np.array(Matrix.Scale(m.k, 4) @ M)
    for t in (np.concatenate([[0, .012, .04], np.linspace(.10, .90, n - 4), [.96, .99, 1]]) if m.level == 2 else np.linspace(0, 1, n + 1)):
        z = -L / 2 + L * t; w = W / 2 * float(np.interp(t, *OUTLINE)); th = T / 2 * float(np.interp(t, (0, .012, .05, .3, .7, .95, 1), (.10, .35, .62, 1, 1, .5, .12))); ro = .13 * max(0, t - .55) ** 2 / .2 + .02 * max(0, .2 - t) / .2; rows.append([(math.cos(a) * w, math.copysign(abs(math.sin(a)) ** 1.2, math.sin(a)) * th + ro, z) for a in np.linspace(0, TAU, k + 1)[:-1]])
    p = grid(np.array(rows), 'paint', col, wrap=True, smooth=70); p.F += [tuple(range(k)), tuple(range((len(rows) - 1) * k, len(rows) * k))[::-1]]; outward(p)
    if m.level == 2:
        q = p.copy()
        q.F = [f for f in q.F if all(-.62 < q.V[i][2] < -.30 or .15 < q.V[i][2] < .42 for i in f)]; q.V = q.V * 1.0; q.V[:, 1] *= 1.02; q.V[:, 0] *= 1.006; q.C[:] = lin(stripe); q.move(M)
        for x_ in (-.10, 0, .10): g = Part([(x_, -.02, -L / 2 + .16), (x_ + .003, -.02, -L / 2 + .28), (x_, -.115, -L / 2 + .13)], [(0, 1, 2), (2, 1, 0)], 'rubber', fin, smooth=0); g.move(M)
    p.move(M); return p


def skateboard(m, yaw=0.0):
    k = m.k; L, W = .82, .205
    if m.level == 0: box((0, .10, 0), (W, .02, L), 'wood', 0xc08a4a, r=0).move(Matrix.Scale(k, 4)); return
    n = m.at(14, 6, 1); rows = lambda dy: np.array([[(x * W / 2 * min(1, (6.5 * min(t, 1 - t) + .25)) ** .5, .100 + dy + .055 * max(0, abs(t - .5) - .34) / .16 + .006 * x * x, -L / 2 + L * t) for x in (-1, -.5, 0, .5, 1)] for t in np.linspace(0, 1, n + 1)])
    a = grid(rows(.012), 'asphalt', 0x26272a); b = grid(rows(0), 'wood', 0xd06a3c); e = np.concatenate([rows(0)[:, 0], rows(0)[::-1, -1]]); f = np.concatenate([rows(.012)[:, 0], rows(.012)[::-1, -1]]); c = grid(np.stack([np.concatenate([e, e[:1]]), np.concatenate([f, f[:1]])]), 'wood', 0xe2c08c)
    for p, s in ((a, 1), (b, -1)): p.F = [f if np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]])[1] * s > 0 else f[::-1] for f in p.F]
    q = c.V.mean(0); c.F = [f if np.cross(c.V[f[1]] - c.V[f[0]], c.V[f[2]] - c.V[f[0]]) @ (c.V[f[0]] - q) > 0 else f[::-1] for f in c.F]; out = [a, b, c]
    for z in (-.25, .25):
        out.append(box((0, .068, z), (.13, .035, .05), 'metal', 0xb4b9bd, r=0))
        for x in (-.085, .085): out.append(lathe([(.0001, -.016), (.020, -.016), (.0265, -.010), (.0265, .010), (.020, .016), (.0001, .016)], m.at(12, 6, 0), 'rubber', 0xf0e6c8, Matrix.Translation((x, .0265, z)), axis='x'))
    for p in out: p.move(Matrix.Scale(k, 4))


def dog(m, at, yaw=0.0, col=0xb9824c, belly=0xe9d9bd, dark=0x3a2618, size=1.0):
    """A cheerful middle-sized dog trotting along +z. Returns where its collar is."""
    Rm = rot(yaw); o = A3(*at); w = lambda q: ((np.asarray(q) @ Rm.T) * size + o); inv = lambda p: ((p - o) @ Rm) / size; body = ((0, .43, -.24), (0, .425, -.05), (0, .44, .16)); legs = ((.065, .38, .17, .075, .22, .21, .07, .02, .27), (-.065, .38, .17, -.07, .20, .14, -.07, .02, .08), (.065, .38, -.24, .070, .21, -.24, .07, .02, -.14), (-.065, .38, -.24, -.070, .23, -.31, -.07, .03, -.36))
    def fn(p):
        q = inv(p); d = path(q, body, (.095, .098, .112), .04); d = smin(d, cone(q, (0, .49, .20), (0, .60, .30), .070, .058), .05); h = np.stack([np.abs(q[:, 0]), q[:, 1], q[:, 2]], 1); d = smin(d, ell(h, (0, .645, .335), (.066, .064, .080)), .03); d = smin(d, cone(h, (0, .625, .385), (0, .612, .470), .036, .024), .025); d = smin(d, ell(h, (.058, .655, .290), (.012, .055, .034)), .010)
        for l in legs: a, b, c = A3(*l[:3]), A3(*l[3:6]), A3(*l[6:]); d = smin(d, path(q, (a, b, c, c + A3(0, -.002, .035)), (.056, .029, .021, .022), .015), .03)
        return smin(d, path(q, ((0, .48, -.31), (0, .58, -.42), (0, .70, -.44), (0, .77, -.40)), (.026, .022, .017, .008), .01), .02) * size * .9
    def tone(V, N): q = inv(V); c = np.tile(lin(col), (len(V), 1)); k = np.clip(step(.40, .33, q[:, 1]) * (q[:, 1] > .24) + step(.14, .06, q[:, 1]) + (q[:, 2] > .40) * .8 + step(.09, .13, q[:, 2]) * step(.52, .42, q[:, 1]) * (np.abs(q[:, 0]) < .07), 0, 1)[:, None]; c = c * (1 - k) + lin(belly) * k; e = (np.abs(q[:, 0]) > .054) * (q[:, 1] > .60) * (q[:, 2] < .33); c[e > 0] = lin(dark) * 1.6; c[(q[:, 2] > .478)] = lin(0x17120f); return c
    lo, hi = o - .62 * size - A3(0, 0, 0), o + .62 * size; lo[1] = -.03; hi[1] = .86 * size; m.piece('dog', fn, .0085, (900, 150, 0), 'skin', tone, box=(lo, hi))
    if m.level == 0: b = box((0, 0, 0), (.17, .20, .55), 'skin', col, r=0, M=Matrix.Scale(m.k, 4) @ frame3(w((0, .42, -.03)), Rm[:, 0], Rm[:, 1])); box((0, 0, 0), (.13, .13, .24), 'skin', col, r=0, M=Matrix.Scale(m.k, 4) @ frame3(w((0, .63, .36)), Rm[:, 0], Rm[:, 1])); [box((0, 0, 0), (.05, .32, .05), 'skin', col, r=0, M=Matrix.Scale(m.k, 4) @ frame3(w((x, .17, z)), Rm[:, 0], Rm[:, 1])) for x, z in ((.06, .17), (-.06, .12), (.06, -.2), (-.06, -.28))]
    if m.level == 2:
        for s in (1, -1): p = Part([w((s * (.030 + .008 * math.cos(a)), .662 + .009 * math.sin(a), .408 - .004 * math.cos(a))) * m.k for a in np.linspace(0, TAU, 7)[:-1]], [tuple(range(6)) if s > 0 else tuple(range(6))[::-1]], 'glass', 0x0c0806)
        a = np.linspace(0, TAU, 13)[:-1]; C = np.array([w(A3(0, .555, .262) + A3(math.cos(t) * .069, math.sin(t) * .045, math.sin(t) * -.045)) for t in a]) * m.k; sweep(C, [(-.009, -.002), (.009, -.002), (.009, .003), (-.009, .003)], CLOTH, 0xc8352b, closed=True)
    return w((0, .600, .205))


@cast
def a(level):
    """Walking: a man in an open shirt over a white vest, shorts and trainers."""
    B = Body(dict(pel=(0, .893, 0), hips=(-7, 3, 1), chest=(8, 2, 0), head=(0, 3, 0), ankL=(.075, .105, .30), toeL=(4, -14), ankR=(-.085, .150, -.33), toeR=(-6, 34), wrR=(-.25, .965, .27), wrL=(.27, .905, -.20), elbR=(-.5, 0, -1), elbL=(.5, .3, -1),
                  handR=dict(curl=.55, palm=(1, 0, .1)), handL=dict(curl=.5, palm=(-1, 0, .1))), man=True, muscle=.5, head=dict(jaw=1.04, nose=1.05, chin=1.05))
    m = Maker('a', level, B, 1.80 / 1.75)
    if not level: return m.stick(2, (0x2a1a10, 0), 0xffffff, (0x4a5a6b, None))
    front = lambda t, x, z: np.where(z > .02, np.abs(x + .006) - .040 - .060 * step(.75, .1, t) - .010 * np.sin(t * 14), .1)
    sh = shirt(B, ease=.016, sleeve=.72, bottom=.035, front=front, flare=.022, amp=1.3, seed=1, vee=.06); m.cloth('shirt', sh, (900, 190), CLOTH, 0xffffff, 1.0); collar(m, sh, 0xffffff)
    if level == 2: ts = np.linspace(.62, .72, 2); strip(m, sh, ts, np.full(2, .075), np.full(2, .150), CLOTH, 0xe9e9e9, .005, 1.0)
    m.cloth('shorts', bottoms(B, .014, length=.80, flare=.022, seed=2), (460, 110), CLOTH, 0x4a5a6b)
    m.cloth('vest', tank(B, .006, bottom=.14), (200, 50), CLOTH, 0xf3f1ea)
    m.shoes('sneaker', 0xe9e6de, 0xf6f4ee); m.cloth('socks', lambda p: np.minimum(*[smax(o.shin.d(p, .004), -(o.shin.co(p)[0] - .80) * .41, .003) for o in B.sides.values()]), (60, 0), CLOTH, 0xf4f2ec)
    m.hair(hair(B, 'swept', 1), .0045, (340, 96), 'wood', 0x2a1a10, uv=strands(B), box=headbox(B)); m.flesh(2, stubble=.5, shades=(0x15161a, 0x2b2a2c))


def headbox(B, dn=.17, up=.17, r=.17): return B.head - A3(r, dn, r + .03), B.head + A3(r, up, r)


@cast
def b(level):
    """Standing with her weight on one leg: a woman in a sundress."""
    B = Body(dict(pel=(-.030, .915, 0), hips=(4, 0, -5), chest=(-6, -2, 4), head=(-14, 3, -4), ankR=(-.075, .085, -.01), toeR=(-10, 0), ankL=(.135, .085, .07), toeL=(24, 0), kneeL=(.45, 0, 1), wrL=(.215, 1.055, .085), elbL=(1, 0, -.35), wrR=(-.255, .865, .03), elbR=(-.4, 0, -1),
                  handL=dict(dir=(-.55, -.55, .45), palm=(-.6, .1, -.7), curl=.35), handR=dict(curl=.75, palm=(1, 0, .15))), man=False, bust=1.0, arm=.90, head=dict(jaw=.86, nose=.84, lips=1.35, brow=.35, cheek=1.12, chin=.86), hs=.965)
    m = Maker('b', level, B, 1.69 / 1.75)
    if not level: return m.stick(1, (0x6b3d1e, 2), 0xffffff, (None, None), 0x8a5a36, 0, (.47, .30))
    m.cloth('dress', tank(B, .007, bottom=0, strap=.020, low=.115, seed=3).join(skirt(B, .47, waist=.415, wide=.105, amp=1.0, seed=2, k=9, dress=True)), (1000, 190), CLOTH, 0xffffff, 1.0, h=.0075)
    m.shoes('sandal', 0x8a5a36, 0xb98a5a)
    m.hair(hair(B, 'wavy', 2), .0050, (476, 144), 'wood', 0x6b3d1e, uv=strands(B), box=headbox(B, .30)); m.flesh(1, lips=0xb0484a, feet=(260, 30), brows=0x3a2415, eyes=0x3c5a4a)


@cast
def c(level):
    """Talking with one hand out, the other in his pocket: a man in a pale linen suit over a T-shirt (that is what takes the tint)."""
    B = Body(dict(pel=(.022, .914, 0), hips=(6, 0, 4), chest=(10, -1, -3), head=(14, 2, 3), ankL=(.095, .085, -.02), toeL=(12, 0), ankR=(-.150, .085, .10), toeR=(-26, 0), kneeR=(-.5, 0, 1), wrR=(-.225, .945, .055), elbR=(-1, 0, -.75), wrL=(.235, 1.145, .275), elbL=(.55, -.5, -1),
                  handR=dict(dir=(.25, -1, .15), palm=(1, .2, 0), curl=.2), handL=dict(dir=(.25, .25, 1), palm=(-.35, .9, .1), curl=.28, thumb=.2, spread=.4)), man=True, muscle=.3, head=dict(jaw=1.0, nose=1.0, chin=1.0))
    m = Maker('c', level, B, 1.83 / 1.75); L = 0xe9dfc9
    if not level: return m.stick(1, (0x7a5632, 0), L, (L, L), 0x6b4128, 1.9, None, 0.0)
    gap = lambda t: .008 + .080 * step(.40, .95, t) + .060 * step(.34, .0, t); front = lambda t, x, z: np.where(z > .0, np.abs(x) - gap(t), .1)
    j = shirt(B, ease=.019, sleeve=1.90, bottom=-.055, front=front, flare=.020, amp=1.1, seed=4, vee=.05, loose=.40, neck=.080); m.cloth('jacket', j, (1150, 220), CLOTH, L)
    if level == 2:
        for s in (1, -1):
            ts = np.linspace(.40, .93, 9); e = gap(ts) + .001; w = .058 * np.sin(np.clip((ts - .38) / .50, 0, 1) * PI * .62) ** .8 * np.where(ts > .84, .55 + (ts - .84) * 2, 1); strip(m, j, ts, s * e, s * (e + w), CLOTH, 0xf1e8d4, .006, 0, 1, True)
            ts = np.linspace(.125, .16, 2); strip(m, j, ts, s * np.full(2, .085), s * np.full(2, .175), CLOTH, 0xdccfb4, .005)
        strip(m, j, np.linspace(.66, .685, 2), np.full(2, .075), np.full(2, .150), CLOTH, 0xdccfb4, .005)
        P = lay(m, j, [.37], [-.022], .005)[0] * m.k; lathe([(.009, 0), (.008, .003), (.0001, .003)], 8, 'rubber', 0x7a5a3a, frame3(P, B.Rc[:, 0], B.Rc[:, 1]) , axis='z')
    collar(m, j, 0xf1e8d4, w=.040, r=.078, tint=0.0, gap=.75)
    m.cloth('tee', shirt(B, ease=.007, neck=.068, bottom=.10, sleeves=(False, False), amp=.4, seed=2), (260, 40), CLOTH, 0xffffff, 1.0)
    m.cloth('trousers', bottoms(B, .013, length=1.985, flare=.012, seed=5, amp=1.25), (760, 150), CLOTH, L)
    m.shoes('loafer', 0x6b4128, 0x3a261a)
    m.hair(hair(B, 'swept', 3, 1.15), .0045, (340, 96), 'wood', 0x7a5632, uv=strands(B), box=headbox(B)); m.flesh(1, stubble=.9, brows=0x5a3d20, eyes=0x3a6a8a, body=(160, 30))


@cast
def d(level):
    """On the phone, one arm folded across: a woman in a T-shirt and denim shorts."""
    B = Body(dict(pel=(.030, .914, 0), hips=(-5, 0, 5), chest=(5, -3, -4), head=(8, 6, -9), ankL=(.075, .085, 0), toeL=(12, 0), ankR=(-.130, .085, .09), toeR=(-28, 0), kneeR=(-.5, 0, 1), wrR=(-.165, 1.485, .100), elbR=(-.55, -1, .25), wrL=(-.060, 1.105, .185), elbL=(1, -.55, -.1),
                  handR=dict(dir=(.35, 1, -.15), palm=(1, -.1, -.35), curl=.55, thumb=.6), handL=dict(dir=(-1, .1, .10), palm=(0, 0, -1), curl=.45)), man=False, bust=1.15, arm=.95, leg=1.05, fat=.18, head=dict(jaw=.92, nose=1.0, lips=1.6, brow=.35, cheek=1.1, chin=.9), hs=.97)
    m = Maker('d', level, B, 1.66 / 1.75)
    if not level: return m.stick(4, (0x18120f, 1), 0xffffff, (0x587796, None), 0xf2f0ea)
    m.cloth('tee', shirt(B, ease=.011, sleeve=.50, bottom=.24, neck=.074, flare=.012, amp=1.1, seed=6, low=.012), (760, 170), CLOTH, 0xffffff, 1.0)
    sh = bottoms(B, .008, length=.36, flare=.014, seed=1, amp=.8, waist=.36); m.cloth('shorts', sh, (360, 90), CLOTH, 0x587796)
    if level == 2: strip(m, sh, np.array([.315, .35]), np.full(2, -.10), np.full(2, .10), CLOTH, 0x48647f, .004)
    m.shoes('sneaker', 0xf2f0ea, 0xf6f4ee); phone(m, B.sides['R'])
    m.hair(hair(B, 'curly', 4, 1.75), .0055, (527, 128), 'bark', 0x1d1512, box=headbox(B, .2, .2, .2)); m.flesh(4, lips=0x6e2f30, brows=0x120c0a, eyes=0x2a180e)


@cast
def e(level):
    """Off to the water with a surfboard under his arm. Tint = his shorts."""
    B = Body(dict(pel=(0, .895, 0), hips=(6, 2, 0), chest=(-4, 0, -3), head=(-6, 1, 0), ankR=(-.075, .100, .28), toeR=(-5, -12), ankL=(.085, .145, -.31), toeL=(8, 32), wrL=(.330, .905, .02), elbL=(1, 0, -.35), wrR=(-.27, .92, -.17), elbR=(-.5, .3, -1),
                  handL=dict(dir=(-.18, -1, .05), palm=(-1, .1, 0), curl=.75, thumb=.1), handR=dict(curl=.5, palm=(1, 0, .1))), man=True, muscle=1.0, head=dict(jaw=.98, nose=.95, chin=1.0), shoulders=.192)
    m = Maker('e', level, B, 1.79 / 1.75); surfboard(m, frame3((.262, 1.015, .06), (0, 1, .10), (-1, 0, 0)))
    if not level: return m.stick(2, (0x8a6a3c, 0), SKIN[2], (0xffffff, None), SKIN[2], 0, None, 0.0, 1.0)
    sh = bottoms(B, .012, length=.72, flare=.020, seed=7, waist=.24); m.cloth('shorts', sh, (460, 110), CLOTH, 0xffffff, 1.0)
    if level == 2: strip(m, sh, np.array([.185, .23]), np.full(2, -.03), np.full(2, .03), CLOTH, 0xf5f2ea, .004)
    m.hair(hair(B, 'swept', 7, 1.35), .0045, (357, 96), 'wood', 0x9a7440, uv=strands(B), box=headbox(B)); m.flesh(2, body=(1500, 220), feet=(300, 34), brows=0x6a4c28, eyes=0x3f7488, stubble=.25)


@cast
def f(level):
    """Jogging: a woman in a running top and leggings, her pony tail flying."""
    B = Body(dict(pel=(0, .935, .02), hips=(8, 6, -2), chest=(-9, 10, 1), head=(0, 2, 0), swing=.045, ankL=(.065, .40, -.36), toeL=(0, 62), kneeL=(.05, 0, 1), ankR=(-.055, .215, .33), toeR=(0, -6), kneeR=(-.05, .3, 1), wrL=(.150, 1.175, .285), elbL=(.55, -.6, -1), wrR=(-.275, 1.010, -.055), elbR=(-.45, .2, -1),
                  handL=dict(dir=(-.45, .45, .75), palm=(-1, -.2, -.3), curl=1.0, thumb=.9), handR=dict(dir=(.10, -.45, .9), palm=(1, 0, 0), curl=1.0, thumb=.9)), man=False, bust=.85, muscle=.35, arm=.88, leg=.97, head=dict(jaw=.88, nose=.85, lips=1.2, brow=.4, cheek=1.1, chin=.9), hs=.965)
    m = Maker('f', level, B, 1.70 / 1.75); T = 0x232a3a
    if not level: return m.stick(3, (0x17100d, 1), 0xffffff, (T, T), 0xff5a3c, 0)
    m.cloth('top', tank(B, .006, bottom=.30, strap=.026, low=.095, racer=True, seed=1), (480, 100), CLOTH, 0xffffff, 1.0)
    m.cloth('leggings', bottoms(B, .0045, length=1.72, flare=.0, seed=5, amp=.18, waist=.36), (620, 140), CLOTH, T)
    m.shoes('sneaker', 0xff5a3c, 0xf6f4ee)
    m.hair(hair(B, 'tail', 5), .0045, (408, 128), 'wood', 0x1d1410, uv=strands(B), box=headbox(B, .28, .17, .24)); m.flesh(3, brows=0x17100d, eyes=0x2a180e, body=(620, 120))
    if level == 2: a = np.linspace(0, TAU, 25)[:-1]; G = np.stack([onhead(m, a, .062 + .020 * np.cos(a) + dy, e) for dy, e in ((-.013, -.002), (-.011, .0075), (.011, .0075), (.013, -.002))]); q = grid(G, CLOTH, 0xffffff, wrap=True, smooth=60); q.tint = 1; flip_out(q, m)


@cast
def g(level):
    """Sitting with his hands on his knees: an old man in a guayabera and a straw hat. The seat is 0.46 m up, his feet are in front."""
    B = Body(dict(pel=(0, .545, 0), hips=(0, -14, 0), chest=(2, 6, 0), head=(6, 4, 0), ankL=(.150, .085, .44), toeL=(16, 0), kneeL=(.3, 1, .4), ankR=(-.135, .085, .39), toeR=(-14, 0), kneeR=(-.3, 1, .4), wrL=(.155, .640, .325), elbL=(1, -.3, -.6), wrR=(-.150, .645, .300), elbR=(-1, -.3, -.6),
                  handL=dict(dir=(-.10, -.18, 1), palm=(0, -1, -.1), curl=.30, spread=.5), handR=dict(dir=(.10, -.18, 1), palm=(0, -1, -.1), curl=.30, spread=.5)), man=True, fat=.85, head=dict(jaw=1.08, nose=1.2, chin=1.0, brow=1.1, age=1.0, wide=1.03))
    m = Maker('g', level, B, 1.72 / 1.75); K = 0xb7a486
    if not level: hat(m); return m.stick(2, (0xd8c491, 0), 0xffffff, (K, K), 0x4a3020)
    sh = shirt(B, ease=.015, sleeve=.74, bottom=.05, flare=.012, amp=1.0, seed=9, neck=.080, vee=.02); m.cloth('shirt', sh, (900, 190), CLOTH, 0xffffff, 1.0); collar(m, sh, 0xffffff, r=.078, gap=.35)
    if level == 2:
        ts = np.linspace(.16, .86, 9); strip(m, sh, ts, ts * 0 - .012, ts * 0 + .012, CLOTH, 0xf2f2f2, .005, 1.0)
        for x in (-.105, -.085, .085, .105): strip(m, sh, np.linspace(.18, .80, 7), np.full(7, x - .005), np.full(7, x + .005), CLOTH, 0xd9d9d9, .005, 1.0)
        for s in (-1, 1): strip(m, sh, np.array([.56, .70]), np.full(2, s * .070), np.full(2, s * .150), CLOTH, 0xf0f0f0, .0065, 1.0)
    m.cloth('trousers', bottoms(B, .015, length=1.95, flare=.014, seed=8, amp=1.1), (640, 140), CLOTH, K)
    m.shoes('loafer', 0x4a3020, 0x2a1c14); m.cloth('socks', lambda p: np.minimum(*[smax(o.shin.d(p, .004), -(o.shin.co(p)[0] - .75) * .41, .003) for o in B.sides.values()]), (60, 0), CLOTH, 0x5a4c3c)
    m.hair(hair(B, 'ring', 1), .0045, (204, 64), 'wood', 0xc9c4ba, uv=strands(B), box=headbox(B)); m.flesh(2, brows=0xb9b2a6, eyes=0x4a3420, body=(420, 80)); m.piece('beard', beard(B, 'tash'), .0028, (120, 16), 'wood', 0xd6d1c6, uv=strands(B, 5), box=headbox(B, .13, .06, .14)); hat(m)


@cast
def h(level):
    """Sitting with her legs crossed and a coffee: a woman in a sleeveless top, white trousers and sunglasses."""
    B = Body(dict(pel=(0, .545, 0), hips=(0, -10, 2), chest=(8, 3, -2), head=(16, 2, 2), ankR=(-.055, .085, .43), toeR=(-4, 0), kneeR=(-.1, 1, .5), ankL=(-.120, .320, .600), toeL=(-10, 24), kneeL=(0, 1, .3), wrL=(.040, .690, .285), elbL=(1, -.4, -.5), wrR=(-.190, 1.060, .275), elbR=(-1, -.6, -.2),
                  handL=dict(dir=(-.75, -.12, .6), palm=(0, -1, 0), curl=.30), handR=dict(dir=(.45, .05, .9), palm=(.85, .1, -.35), curl=.75, thumb=.7)), man=False, bust=1.05, arm=.88, head=dict(jaw=.88, nose=.95, lips=1.5, brow=.3, cheek=1.15, chin=.9), hs=.965)
    m = Maker('h', level, B, 1.72 / 1.75); W = 0xf0ece2
    if not level: return m.stick(5, (0x14100e, 1), 0xffffff, (W, W), 0xc9a06a, 0)
    m.cloth('top', tank(B, .009, bottom=.20, strap=.046, low=.080, mid=.064, seed=4, over=.008, lap=False), (520, 110), CLOTH, 0xffffff, 1.0)
    m.cloth('trousers', bottoms(B, .010, length=1.70, flare=.010, seed=3, amp=.9, waist=.36), (760, 160), CLOTH, W)
    m.shoes('sandal', 0xc9a06a, 0xb98a5a); cup(m, B.sides['R'])
    m.hair(hair(B, 'bob', 8), .0048, (442, 128), 'wood', 0x17110f, uv=strands(B), box=headbox(B, .24)); m.flesh(5, lips=0x8a2f38, feet=(260, 30), body=(620, 120), brows=0x0f0b0a, shades=(0x4a2a1a, 0x2a2024, 1.22))


@cast
def i(level):
    """Sunbathing: a woman on a towel, propped on her elbows. Her feet are towards +z. Tint = swimsuit and towel stripes."""
    B = Body(dict(pel=(0, .118, 0), hips=(0, -80, 0), chest=(0, -46, 0), head=(10, -14, 4), ankL=(.115, .075, .835), toeL=(14, -24), kneeL=(.1, 1, 0), ankR=(-.120, .085, .560), toeR=(-6, 0), kneeR=(-.05, 1, .1), wrL=(.250, .055, -.215), elbL=(.25, -1, -.9), wrR=(-.250, .055, -.215), elbR=(-.25, -1, -.9),
                  handL=dict(dir=(-.15, -.02, 1), palm=(0, -1, 0), curl=.12, spread=.6), handR=dict(dir=(.15, -.02, 1), palm=(0, -1, 0), curl=.12, spread=.6)), man=False, bust=1.0, arm=.90, head=dict(jaw=.88, nose=.88, lips=1.35, brow=.35, cheek=1.1, chin=.88), hs=.965)
    m = Maker('i', level, B, 1.68 / 1.75); towel(m, z=.10, tint=1.0, a=0xffffff, b=0xf6f1e4)
    if not level: return m.stick(2, (0xe3d2a6, 0), 0xffffff, (None, None), SKIN[2], 0)
    suit = tank(B, .0045, bottom=-.30, strap=.018, low=.120, back=.20, seed=2)
    def legs(p):  # the leg holes: cut high at the side
        d, cut = suit.shape(p); q = (p - B.pel) @ B.Rp; h = -.055 + 1.05 * np.maximum(0, np.abs(q[:, 0]) - .030) - q[:, 1]; d = smin(seat(B, p, d, .0045), smax(np.minimum(*[o.thigh.d(p, .0045) for o in B.sides.values()]), -.08 - q[:, 1], .01), .03); return d, np.maximum(cut, np.where(q[:, 1] < .12, h * .7, -1))
    m.cloth('suit', Cloth(legs), (620, 120), CLOTH, 0xffffff, 1.0, h=.006, lining=.003); hat(m, 0xe9d9b0, 0xffffff, brim=.215, h=.145, tip=-.03)
    m.hair(hair(B, 'long', 4), .0050, (357, 112), 'wood', 0xb98a4a, uv=strands(B), box=headbox(B, .32, .17, .2)); m.flesh(2, lips=0xb0484a, body=(1500, 220), feet=(280, 30), brows=0x3a2415, shades=(0x2a1a14, 0x3a2a24, 1.15))


@cast
def j(level):
    """Lying on his front on a towel with a book, one foot in the air. His head is towards +z. Tint = swimming trunks."""
    B = Body(dict(pel=(0, .120, -.10), hips=(0, 86, 0), chest=(0, 58, 0), head=(0, 34, 0), ankL=(.120, .070, -.930), toeL=(10, 158), kneeL=(.15, -1, 0), ankR=(-.090, .455, -.640), toeR=(0, 88), kneeR=(-.1, -1, -.4), wrL=(.130, .075, .640), elbL=(.7, -1, -.2), wrR=(-.130, .075, .640), elbR=(-.7, -1, -.2),
                  handL=dict(dir=(-.55, .25, .70), palm=(-.5, 0, -.3), curl=.45), handR=dict(dir=(.55, .25, .70), palm=(.5, 0, -.3), curl=.45)), man=True, fat=.25, muscle=.2, head=dict(jaw=1.02, nose=1.05, chin=1.0))
    m = Maker('j', level, B, 1.80 / 1.75); towel(m, z=-.10, a=0xe0604a, b=0xf6f1e4)
    if m.level:
        for s in (1, -1): slabbox(m, frame3((s * .062, .115, .730), rot(0, 0, s * -14)[:, 0], (0, 1, .55)), (.125, .175, .014), 'paint', 0x1f5a72, .002); slabbox(m, frame3((s * .061, .121, .724), rot(0, 0, s * -14)[:, 0], (0, 1, .55)), (.116, .165, .012), 'paint', 0xf3eee0, 0)
    if not level: return m.stick(0, (0x5a3a22, 0), SKIN[0], (0xffffff, None), SKIN[0], 0, None, 0.0, 1.0)
    m.cloth('trunks', bottoms(B, .010, length=.50, flare=.012, seed=4, waist=.25), (420, 90), CLOTH, 0xffffff, 1.0)
    m.hair(hair(B, 'short', 9, 1.2), .0045, (323, 96), 'wood', 0x5a3a22, uv=strands(B), box=headbox(B)); m.flesh(0, body=(1500, 220), feet=(280, 30), brows=0x4a3018, stubble=.4, closed=False, blush=1.4)


@cast
def k(level):
    """Rolling by on a skateboard, side on: a lad in a big T-shirt, baggy shorts and a cap the wrong way round."""
    B = Body(dict(pel=(.050, .845, -.03), hips=(-72, 14, 0), chest=(-58, 20, 0), head=(-14, 6, 0), ankL=(.030, .197, .245), toeL=(-52, 0), kneeL=(-1, 0, .55), ankR=(.030, .197, -.265), toeR=(-88, 0), kneeR=(-1, 0, -.35), wrL=(-.140, 1.075, .560), elbL=(.5, -.4, .3), wrR=(.020, 1.120, -.590), elbR=(.5, -.6, -.4),
                  handL=dict(dir=(-.35, -.1, .9), palm=(0, -1, -.1), curl=.25, spread=.5), handR=dict(dir=(.05, .15, -1), palm=(0, -1, 0), curl=.25, spread=.5)), man=True, arm=.90, leg=.93, head=dict(jaw=.94, nose=.92, chin=.95, brow=.8), hs=.99)
    m = Maker('k', level, B, 1.74 / 1.75); skateboard(m); K = 0x6b6a52
    if not level: return m.stick(3, (0x20242c, 0), 0xffffff, (K, None), 0x23252b)
    m.cloth('tee', shirt(B, ease=.021, sleeve=.88, bottom=.055, flare=.026, amp=1.6, seed=11, neck=.074, loose=.8), (860, 190), CLOTH, 0xffffff, 1.0)
    m.cloth('shorts', bottoms(B, .022, length=.98, flare=.028, seed=3, amp=1.4), (480, 110), CLOTH, K)
    m.shoes('sneaker', 0x23252b, 0xf0e9d8); m.cloth('socks', lambda p: np.minimum(*[smax(o.shin.d(p, .005), -(o.shin.co(p)[0] - .58) * .41, .003) for o in B.sides.values()]), (100, 20), CLOTH, 0xf4f2ec)
    m.hair(hair(B, 'curly', 6, .8), .0050, (306, 80), 'bark', 0x1d1512, box=headbox(B)); m.flesh(3, brows=0x1d1410, eyes=0x2a180e, body=(560, 110)); cap(m, 0x20242c, back=True)


@cast
def l(level):
    """Out with the dog: a woman in her sixties, polo shirt, rolled jeans, a sun visor of a cap and a grey bob."""
    B = Body(dict(pel=(0, .898, 0), hips=(6, 1, 0), chest=(-6, 0, 0), head=(-10, 6, 0), ankR=(-.080, .100, .27), toeR=(-6, -12), ankL=(.085, .140, -.30), toeL=(8, 30), wrL=(.260, .940, .180), elbL=(.5, 0, -1), wrR=(-.255, 1.005, .235), elbR=(-.5, 0, -1),
                  handR=dict(dir=(-.05, -.15, 1), palm=(1, .1, 0), curl=1.0, thumb=.9), handL=dict(curl=.5, palm=(-1, 0, .1))), man=False, bust=1.2, fat=.42, arm=.98, head=dict(jaw=.94, nose=1.02, lips=1.0, brow=.4, cheek=1.1, chin=.92, age=.8), hs=.97)
    m = Maker('l', level, B, 1.64 / 1.75); J = 0x3f5878; o = B.sides['R']; col = dog(m, (-.42, 0, .86), 6)
    if level: h0 = o.wr + o.hand[0] * .08 + o.hand[1] * .02; q = spline([h0 + A3(0, .03, -.02), h0 + A3(0, -.03, .02), (h0 + col) / 2 + A3(0, -.09, 0), col], 5); sweep(q * m.k, circle(.0045, 4 if level == 2 else 3), CLOTH, 0xc8352b)
    if not level: return m.stick(0, (0xb9b6b0, 1), 0xffffff, (J, J), 0xe9e6de)
    sh = shirt(B, ease=.012, sleeve=.66, bottom=.07, flare=.014, amp=1.0, seed=12, neck=.076, vee=.03); m.cloth('polo', sh, (820, 180), CLOTH, 0xffffff, 1.0); collar(m, sh, 0xffffff, w=.032, r=.074, gap=.40)
    m.cloth('jeans', bottoms(B, .010, length=1.74, flare=.008, seed=6, amp=1.0), (640, 140), CLOTH, J)
    if level == 2:
        for o_ in B.sides.values():
            c0, U = o_.shin.A + (o_.shin.B - o_.shin.A) * .715, o_.shin.U; a = np.linspace(0, TAU, 13)[:-1]; r = .072; G = np.array([[c0 + U * dy + (o_.shin.X * math.cos(t) * .92 + o_.shin.Z * (math.sin(t) - .10)) * (r + e) for t in a] for dy, e in ((-.030, -.006), (-.030, 0), (.012, .001), (.012, -.008))]); q = grid(G * m.k, CLOTH, 0x7f93ab, wrap=True, smooth=40); flip_out(q, m)
    m.shoes('sneaker', 0xe9e6de, 0xf6f4ee); m.hair(hair(B, 'bob', 10, .9), .0048, (408, 128), 'wood', 0xbdb9b1, uv=strands(B), box=headbox(B, .24)); m.flesh(0, lips=0xa8605a, body=(480, 100), brows=0x8a847a, eyes=0x4a6a7a, blush=1.2); cap(m, 0xf2efe6, 0x2f8f9a)
