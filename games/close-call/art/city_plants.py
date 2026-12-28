"""Everything that grows in the city: palms, shade trees, hedges, flowers, grass. See mapkit.py for how to build the file.

All plants are made of the same few things: put() scatters small leaf shapes, frond() and fan() are palm leaves, skeleton() grows
branches from a trunk to every leaf cluster, limb() and column() are wood. The three levels of a plant share their bones and their
colours; only the number of leaves changes, and what is left grows so that the crown covers as much sky as before.
Leaves do not use the baked shade (many small sheets bake to near black): sky() works out how deep in the crown a leaf sits.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mapkit import *
import mapkit

GREEN = [lin(c) for c in (0x3f6a24, 0x4d7a2a, 0x5b8630, 0x37601f)]
mix = lambda a, b, t: a * (1 - t) + b * t
UP = np.array([0, 1.0, 0])
of = lambda level, close, middle, far: (far, middle, close)[level]
unit = lambda v: v / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True))
rng = lambda *seed: np.random.default_rng(seed)
def step(a, b, x): return ease((np.asarray(x, float) - a) / (b - a))
def cols(*hexes): return np.array([lin(h) for h in hexes])
def calm(c, k=.14): c = np.asarray(c, float); return c * (1 - k) + (c @ np.array([.30, .59, .11]))[..., None] * k  # real leaves are greyer than one thinks
def round_dirs(R, n, squash=1.0): return unit(R.normal(size=(n, 3)) * [1, squash, 1])
def yaw_dir(a, rise=0.0): a, rise = np.broadcast_arrays(np.asarray(a, float), rise); return np.stack([np.sin(a) * np.cos(rise), np.sin(rise), np.cos(a) * np.cos(rise)], -1)


# ------------------------------------------------------------------------------------------------ leaves
# A shape: points (across, along, out of the sheet), faces, and how far each point is from the stem (0..1).

def shape(V, F): V = np.array(V, float); return V, F, np.clip(V[:, 1], 0, 1)

SPIKE = shape([(-.5, 0, 0), (.5, 0, 0), (0, 1, 0)], [(0, 1, 2)])
KITE = shape([(0, 0, 0), (.5, .42, .10), (0, 1, 0), (-.5, .42, .10)], [(0, 1, 2), (0, 2, 3)])
LEAF = shape([(0, 0, 0), (.44, .30, .09), (.35, .70, .06), (0, 1, -.05), (-.47, .44, .10)], [(0, 1, 2, 3), (0, 3, 4)])  # one side fuller than the other, as on a twig
OVATE = shape([(0, 0, 0), (.46, .30, .10), (.40, .68, .08), (0, 1, -.04), (-.40, .68, .08), (-.46, .30, .10)], [(0, 1, 2, 3), (0, 3, 4, 5)])
SPOON = shape([(0, 0, 0), (.26, .32, .05), (.5, .70, .08), (.22, .97, .02), (-.22, .97, .02), (-.5, .70, .08), (-.26, .32, .05)], [(0, 1, 2, 3), (0, 3, 4), (0, 4, 5, 6)])
DISC = shape([(0, 0, 0), (.42, .14, .06), (.52, .55, .09), (.24, .95, .05), (-.24, .95, .05), (-.52, .55, .09), (-.42, .14, .06)], [(0, 1, 2, 3), (0, 3, 4), (0, 4, 5, 6)])
STRAP = shape([(-.36, 0, 0), (.36, 0, 0), (-.5, .45, 0), (.5, .45, 0), (0, 1, 0)], [(0, 1, 3, 2), (2, 3, 4)])
GRASS = shape([(-.5, 0, 0), (.5, 0, 0), (-.42, .38, 0), (.42, .38, 0), (-.26, .74, 0), (.26, .74, 0), (0, 1, 0)], [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 6)])

def bloom(n=5, wide=.52, dish=.22):
    """A flower lying in its sheet, middle at 0: n petals."""
    V, F = [(0, 0, 0)], []
    for i in range(n):
        for da, r, z in ((-wide, .72, dish * .7), (0, 1, dish * .6), (wide, .72, dish * .7)): a = i * TAU / n + da; V.append((math.sin(a) * r, math.cos(a) * r, z))
        F += [(0, i * 3 + 3, i * 3 + 2), (0, i * 3 + 2, i * 3 + 1)]
    V = np.array(V); return V, F, np.clip(np.hypot(V[:, 0], V[:, 1]), 0, 1)
FLOWER = bloom()
STAR = (np.array([(0, 0, 0)] + [(math.sin(a) * r, math.cos(a) * r, .12) for i in range(5) for a, r in ((i * TAU / 5, 1), ((i + .5) * TAU / 5, .55))]), [(0, (i + 1) % 10 + 1, i + 1) for i in range(10)], np.array([0] + [1, .55] * 5))
PATCH = (np.array([(0, .8, 0), (.8, 0, .1), (0, -.8, 0), (-.8, 0, .1)]), [(0, 3, 2, 1)], np.ones(4) * .7)


def put(form, O, Y, Z, W, L, col, sag=0.0, sway=.4, flex=.2, shade=(.74, 1.08), tip=None, tint=0.0, kind='leaf', out=None, fold=.35):
    """Scatter copies of a shape: O where they grow, Y the way they point, Z the way they face, W and L their size in metres,
    sag how far the tip hangs (part of the length). out: a way they should rather face, so that light falls on them as on the crown."""
    T, F, s = form; O = np.atleast_2d(np.asarray(O, float)); n = len(O); full = lambda a: np.broadcast_to(np.asarray(a, float), (n, 3)); one = lambda a: np.broadcast_to(np.asarray(a, float), (n,))
    Y = unit(full(Y)); X = unit(np.cross(Y, full(Z))); Z = np.cross(X, Y); W, L, sag = one(W), one(L), one(sag)
    if out is not None: sg = np.where((Z * full(out)).sum(1) < 0, -1.0, 1.0)[:, None]; X, Z = X * sg, Z * sg
    V = O[:, None] + X[:, None] * (T[:, 0] * W[:, None])[..., None] + Y[:, None] * (T[:, 1] * L[:, None])[..., None] + Z[:, None] * (T[:, 2] * np.minimum(W, L)[:, None])[..., None]
    V[..., 1] -= (sag * L)[:, None] * s ** 2
    C = np.asarray(col, float); C = np.broadcast_to(C, (n, 3))[:, None] * (shade[0] + (shade[1] - shade[0]) * s)[None, :, None]
    if tip is not None: k = s[None, :, None] ** 2; C = C * (1 - k) + np.broadcast_to(np.asarray(tip, float), (n, 3))[:, None] * k
    N = Z[:, None] - X[:, None] * (np.sign(T[:, 0]) * fold)[None, :, None]; m = len(T)
    p = Part(V.reshape(-1, 3), [tuple(i * m + j for j in f) for i in range(n) for f in F], kind, np.broadcast_to(C, V.shape).reshape(-1, 3).copy(), smooth=180, N=unit(N).reshape(-1, 3))
    p.sway = np.clip(one(sway)[:, None] + one(flex)[:, None] * s, 0, 1).reshape(-1); p.tint = np.broadcast_to(one(tint)[:, None], (n, m)).reshape(-1); p.seed = 1.0; p.each = m
    return p


def sky(p, centre, size, core=.35, own=.35, near=None, under=.70, rim=(.30, 1.0), ground=None):
    """Light leaves as one round crown. centre, size: the crown as an egg. core: how much sky reaches its middle, under: its underside.
    near: middle of each leaf's own cluster, which then stands out as a smaller ball."""
    D = (p.V - np.asarray(centre, float)) / np.asarray(size, float); r = np.linalg.norm(D, axis=1); N = unit(D / np.asarray(size, float)) * (1 - own)
    a = core + (1 - core) * step(rim[0], rim[1], r); a = a * (under + (1 - under) * step(-.7, .35, D[:, 1]))
    if near is not None:
        k = p.each; Q = p.V - np.repeat(np.asarray(near, float), k, axis=0); q = np.linalg.norm(Q, axis=1); N = N * .5 + unit(Q) * (1 - own) * .55; a = a * (.72 + .28 * step(.15, .95, q / max(1e-6, np.percentile(q, 80)))); a = a * (.84 + .16 * step(-.8, .3, Q[:, 1] / np.maximum(1e-6, q)))
    if ground is not None: a = a * (ground[0] + (1 - ground[0]) * step(0, ground[1], p.V[:, 1]))
    p.N = unit(N + (p.N if p.N is not None else 0) * own); p.seed = np.clip(a, .02, 1); return p


# ------------------------------------------------------------------------------------------------ wood

def sheet(P, C, kind, UV=None, wrap=False, **kw):
    """A smooth skin over a grid of points (rows, columns). wrap: the last column lies on the first."""
    P = np.asarray(P, float); a, b = P.shape[:2]; dv = np.gradient(P, axis=0) if a > 1 else np.zeros_like(P)
    if wrap: Q = P[:, :-1]; du = np.roll(Q, -1, 1) - np.roll(Q, 1, 1); du = np.concatenate([du, du[:, :1]], 1)
    else: du = np.gradient(P, axis=1)
    N = unit(np.cross(dv, du)); F = [(i * b + j, i * b + j + 1, (i + 1) * b + j + 1, (i + 1) * b + j) for i in range(a - 1) for j in range(b - 1)]
    if wrap:
        mid = P[:, :-1].mean(1, keepdims=True)
        if ((P - mid) * N).sum() < 0: N = -N
    i = F[(a // 2 - (a > 1)) * (b - 1)]; q = P.reshape(-1, 3); g = np.cross(q[i[1]] - q[i[0]], q[i[2]] - q[i[0]])
    if g @ N.reshape(-1, 3)[i[0]] < 0: F = [f[::-1] for f in F]
    p = Part(q, F, kind, np.broadcast_to(np.asarray(C, float), P.shape).reshape(-1, 3).copy(), smooth=180, N=N.reshape(-1, 3), **kw)
    if UV is not None: p.UV = np.asarray(UV, float).reshape(-1, 2)
    return p


def limb(P, r, sides, col, kind='bark', bump=None, sway=0.0, paint=None):
    """Wood along a path. r: radius at each point. bump(row, angle): extra radius as a part of it. paint(row, angle): colour factor."""
    P = np.asarray(P, float); n = len(P); r = np.broadcast_to(np.asarray(r, float), (n,)); T = unit(np.gradient(P, axis=0)); a = np.array([1.0, 0, 0]) if abs(T[0][0]) < .8 else np.array([0, 0, 1.0]); u = unit(a - T[0] * (a @ T[0])); U = []
    for t in T: u = unit(u - t * (u @ t)); U.append(u)
    U = np.array(U); W = np.cross(T, U); A = np.arange(sides + 1) / sides * TAU; A[-1] = 0; I = np.arange(n)[:, None]
    R = r[:, None] * (1 + (bump(I, A[None]) if bump else np.zeros((n, sides + 1)))); G = P[:, None] + U[:, None] * (np.cos(A)[None] * R)[..., None] + W[:, None] * (np.sin(A)[None] * R)[..., None]
    along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); wide = max(1, round(TAU * r.max() * .8)) / .8
    UV = np.stack(np.broadcast_arrays(np.arange(sides + 1)[None] / sides * wide, along[:, None]), -1); C = np.asarray(col, float); C = C if C.ndim == 3 else np.broadcast_to(C.reshape(-1, 1, 3), (n, sides + 1, 3))
    if paint: C = C * paint(I, A[None])[..., None]
    p = sheet(G, C, kind, UV, wrap=True); p.sway = np.repeat(np.broadcast_to(np.asarray(sway, float), (n,)), sides + 1); return p


def lump(c, r, col, level, kind='paint', squash=1.0, sway=.3):
    """A small round fruit or bud."""
    n, m = of(level, (8, 6), (5, 4), (4, 3)); a = np.linspace(0, PI, m); ring = np.sin(a) * r; ring[[0, -1]] = r * .02
    p = limb(np.asarray(c, float) + np.stack([a * 0, -np.cos(a) * r * squash, a * 0], 1), ring, n, col, kind, sway=sway); d = p.V - np.asarray(c, float); p.N = unit(d); return p


def skeleton(R, trunk, goals, fork, stiff=.25, piece=.7, wob=.10, lift=.25, twig=.035, power=2.0):
    """Grow branches from the trunk (points, bottom up) to every goal, each from the nearest wood there is. fork: first trunk point
    that may branch. Returns the chains to make limbs of: [(points, radii, how far from the trunk)], thickest first."""
    P = [np.array(p, float) for p in trunk]; up = [-1] + list(range(len(P) - 1)); D = [0.0]; way = [UP] + [unit(P[i] - P[i - 1]) for i in range(1, len(P))]; first = len(P); load = [0.0] * len(P)
    for i in range(1, len(P)): D.append(0.0)
    for g in goals[np.argsort(np.linalg.norm(goals - P[-1], axis=1))]:
        Q = np.array(P[fork:]); d = np.linalg.norm(Q - g, axis=1); j = fork + int(np.argmin(d + stiff * np.array(D[fork:]) + 1.5 * np.maximum(0, Q[:, 1] - g[1]))); a = P[j]; l = np.linalg.norm(g - a)
        k = max(1, int(round(l / piece))); t0 = unit(way[j] * .7 + unit(g - a)) * l; t1 = unit((g - a) * [1, .5, 1] + UP * lift * l) * l; at = j
        for i in range(1, k + 1):
            t = i / k; p = a * (2 * t ** 3 - 3 * t * t + 1) + t0 * (t ** 3 - 2 * t * t + t) + g * (3 * t * t - 2 * t ** 3) + t1 * (t ** 3 - t * t)
            if i < k: p = p + R.normal(size=3) * wob * min(1, l / 2) * piece
            way.append(unit(p - P[at])); D.append(D[at] + np.linalg.norm(p - P[at])); P.append(p); up.append(at); load.append(0.0); at = len(P) - 1
        load[at] += 1
    for i in range(len(P) - 1, 0, -1): load[up[i]] += load[i]
    r = twig * np.maximum(load, .6) ** (1 / power); kids = {}
    for i in range(1, len(P)): kids.setdefault(up[i], []).append(i)
    out = []; todo = [(0, None)]
    while todo:
        i, base = todo.pop(); line, rad = ([P[base]], [r[i] * 1.12]) if base is not None else ([], []); start = D[base] if base is not None else 0
        while True:
            line.append(P[i]); rad.append(r[i]); q = kids.get(i, [])
            if not q: break
            q = sorted(q, key=lambda k: -load[k]); todo += [(k, i) for k in q[1:]]; i = q[0]
        out.append((np.array(line), np.array(rad), start))
    return sorted(out, key=lambda c: -c[1].max()), first


def wood(chains, level, col, height, foot=.5, sway=.35, thin=(0, .035, .10), knots=0.0, buttress=0.0, base_y=0.0, seed=1):
    """Turn a skeleton into limbs. foot: how much the trunk widens at the ground, buttress: ribs down there."""
    R = rng(seed, 77); lim = of(level, *thin)
    for line, rad, start in chains:
        tint = R.uniform(.90, 1.10); ph = R.uniform(0, TAU, 3)
        if rad.max() < lim and start > 0: continue
        keep = np.ones(len(line), bool)
        if level < 2 and len(line) > 3: keep[1:-1] = np.arange(1, len(line) - 1) % of(level, 1, 2, 4) == 0
        if level == 0 and start > 0:
            keep &= (rad >= lim * .7) | (np.arange(len(line)) < 2)
        P, r = line[keep], rad[keep]
        if len(P) < 2: continue
        if start == 0 and level == 2 and rad.max() > .08: P2 = spline(P, 3); r = np.interp(np.linspace(0, 1, len(P2)), np.linspace(0, 1, len(P)), r); P = P2
        flare = 1 + foot * np.exp(-np.maximum(0, P[:, 1] - base_y) / (height * .045)) if start == 0 else 1.0; big = r.max()
        s = of(level, 16 if start == 0 and big > .15 else 9 if big > .16 else 6 if big > .06 else 4 if big > .03 else 3, 8 if start == 0 and big > .15 else 5 if big > .10 else 3, 5 if start == 0 and big > .15 else 3); bump = None
        if start == 0 and level: y = P[:, 1][:, None] - base_y; bump = lambda I, A: buttress * np.exp(-y[I[:, 0]] / (height * .07)) * (np.cos(A * 5 + ph[0]) + .5 * np.cos(A * 8 + ph[1])) * .6 + knots * np.sin(A * 3 + y[I[:, 0]] * 2.1 + ph[2])
        limb(P, r * flare, s, col * tint, bump=bump, sway=np.clip(sway * (P[:, 1] - base_y) / height * step(.25, .02, r), 0, 1) if start else 0.0)


def fill(R, n, inside, lo, hi, gap):
    """n points inside a shape, no two nearer than gap (which gives way when it gets crowded)."""
    Q = np.zeros((0, 3)); tries = 0
    while len(Q) < n:
        p = R.uniform(lo, hi); tries += 1
        if tries % 400 == 0: gap *= .93
        if inside(p) and (not len(Q) or np.linalg.norm(Q - p, axis=1).min() > gap): Q = np.vstack([Q, p])
    return Q


def leafage(level, goals, rad, centre, size, seed, leaf=(.26, .12), per=(7, 7), colours=None, young=0xa9b84a, forms=(OVATE, KITE, KITE), flat=.7, droop=.1, grow=(1, 2.2, 4.6), face=.4, spread=.8,
            core=.35, own=.3, under=.70, sway=(.25, .35), tint=0.0, kind='leaf', vary=.09, light=.35, sag=.12, cover=1.0, tip=None, keep=None, rim=(.30, 1.0), heart=(10, 1.5, .55), thin=2, show=.8, motley=0.0):
    """Fill every cluster with twigs full of leaves. per: twigs in a cluster, leaves on a twig. grow: how much bigger the leaves are at each level.
    heart: larger, dimmer leaves in the middle of a cluster (how many, size, colour), so that one does not look straight through.
    thin: far away only one cluster in so many is drawn, and larger."""
    B, R = rng(seed, 1), rng(seed, 2 + level); n = len(goals); C = colours if colours is not None else np.array(GREEN); tw, nl = per; rad = np.broadcast_to(np.asarray(rad, float), (n,)); centre = np.asarray(centre, float); size = np.asarray(size, float)
    way = unit((goals - centre) / size ** 2); base = C[B.integers(len(C), size=n)] * B.uniform(1 - vary, 1 + vary, (n, 1)); fresh = np.clip(B.uniform(-.5, 1, n), 0, 1) * light * step(-.2, .9, (goals[:, 1] - centre[1]) / size[1]); base = base * (1 - fresh[:, None]) + lin(young) * fresh[:, None]
    d = unit(unit(B.normal(size=(n, tw, 3))) + way[:, None] * .75) * [1, flat, 1]; g = of(level, *grow); H = unit(B.normal(size=(n, 6, 3)) * [1, .6, 1] + way[:, None] * .5)
    if level == 0 and thin > 1 and n > 12: i = np.arange(0, n, thin); goals, rad, way, base, d, H = goals[i], rad[i] * thin ** .38, way[i], base[i], d[i], H[i]; n = len(i); g = g * thin ** .22
    if heart:
        k = of(level, heart[0], max(2, round(heart[0] * .32)), 1); q = heart[1] * leaf[0] * of(level, 1, 1.75, 4.2); i = np.arange(k) % 6; h = unit(H[:, i] + B.normal(size=(n, k, 3)) * .7).reshape(-1, 3); who = np.repeat(np.arange(n), k); m = len(who); z = q * R.uniform(.8, 1.2, m); Y = unit(np.cross(h, R.normal(size=(m, 3))) + way[who] * .3); O = goals[who] + h * (rad[who] * R.uniform(.05, .45, m))[:, None] - Y * z[:, None] * .5; ok = keep(goals[who]) if keep is not None else slice(None)
        p = put(KITE, O[ok], Y[ok], h[ok], z[ok] * .66, z[ok], (base[who] * heart[2] * of(level, 1, 1, 1.2) * R.uniform(.8, 1.2, (m, 1)))[ok], sway=sway[0] * .6 + sway[1] * .5, flex=.05, tint=tint, kind=kind, out=way[who][ok]); sky(p, centre, size, core * .75, .2, under=under, rim=rim)
    if level == 2:
        s = (np.arange(nl) + .8) / nl; O = goals[:, None, None] + d[:, :, None] * (rad[:, None, None] * (.18 + .82 * s[None, None]))[..., None]; side = unit(np.cross(d, UP) + 1e-6); sg = np.where(np.arange(nl) % 2, 1.0, -1.0)[None, None, :, None] * (s < .99)[None, None, :, None]
        Y = d[:, :, None] * .8 + side[:, :, None] * sg * spread - UP * droop + R.normal(size=(n, tw, nl, 3)) * .28; O, Y = O.reshape(-1, 3), Y.reshape(-1, 3); who = np.repeat(np.arange(n), tw * nl); k = 1.0
    else:
        q = max(1, int(round(tw * nl / g ** 2 * cover))); i = np.arange(q) % tw; k = math.sqrt(tw * nl / g ** 2 * cover / q); e = d[:, i] if q <= tw else unit(d[:, i] + B.normal(size=(n, q, 3)) * .5); O = (goals[:, None] + e * (rad[:, None, None] * R.uniform(.05, .62, (n, q, 1)))).reshape(-1, 3); Y = (e + R.normal(size=(n, q, 3)) * .3 - UP * droop).reshape(-1, 3); who = np.repeat(np.arange(n), q)
    if keep is not None: ok = keep(O); O, Y, who = O[ok], Y[ok], who[ok]
    m = len(O); outward = unit(unit((O - centre) / size ** 2) + unit(O - goals[who]) * .5 + UP * .25); Z = UP * face + outward * show + R.normal(size=(m, 3)) * .42; c = base[who] * R.uniform(1 - vary, 1 + vary, (m, 1)); c = np.where(R.random((m, 1)) < motley, C[R.integers(len(C), size=m)], c); z = R.uniform(.8, 1.2, m) * g * k
    p = put(of(level, *forms), O, Y, Z, leaf[1] * z, leaf[0] * z, c, sag=sag if level else 0, sway=sway[0] * .6 + sway[1] * step(.2, 1, np.linalg.norm((O - centre) / size, axis=1)), flex=.12, tint=tint, kind=kind, out=outward, tip=tip)
    return sky(p, centre, size, core, own, near=goals[who], under=under, rim=rim)


# ------------------------------------------------------------------------------------------------ palm leaves

def arch(base, yaw, rise, length, droop, n, power=1.35):
    """The stalk of a leaf: leaves the crown at angle rise and has bent down by droop at its tip."""
    t = np.linspace(0, 1, n + 1); D = yaw_dir(yaw, rise - droop * t ** power); P = np.asarray(base, float) + np.concatenate([np.zeros((1, 3)), np.cumsum((D[1:] + D[:-1]) / 2, axis=0)]) * length / n
    return t, P, D, np.array([math.cos(yaw), 0, -math.sin(yaw)])


def frond(base, yaw, rise, length, droop, level, colour, width=.7, pairs=(44, 11, 4), bare=.10, lift=.42, hang=.16, dense=.5, stalk=(.034, 0x8a9446), dry=.0, ranks=.12, power=1.35, forms=(STRAP, SPIKE, SPIKE), young=0x9aad3c, sweep_=.42, sway=1.0, bends=12):
    """One feather leaf of a palm: a stalk with leaflets down both sides. dense: how much of the leaf is not gap, ranks: how unruly it is."""
    R = rng(int(abs(yaw) * 1000), level); t, P, D, side = arch(base, yaw, rise, length, droop, of(level, bends, 7 if bends > 8 else 4, 4), power); n = of(level, *pairs); out = []
    s = np.repeat(bare + (1 - bare) * (np.arange(n) + .5) / n, 2); sg = np.tile([-1.0, 1.0], n); m = len(s); at = lambda A: np.stack([np.interp(s, t, A[:, i]) for i in range(3)], 1); O, d = at(P), unit(at(D)); up = unit(np.cross(d, side))
    prof = np.minimum(1, s / .16) ** .7 * (1 - np.maximum(0, (s - .55) / .45) ** 2.2 * .80); L = width * prof * R.uniform(.88, 1.1, m) + .05; gap = length * (1 - bare) / n; W = 2 * dense * gap if of(level, *forms) is SPIKE else 1.32 * dense * gap
    j = R.uniform(-ranks, ranks, m) if level == 2 else 0; Y = side * (sg * .82)[:, None] + d * (sweep_ + .5 * s)[:, None] + up * (lift * (1 - 1.75 * s) + j)[:, None]
    dead = lin(0xa98f55); c = colour * R.uniform(.92, 1.08, (m, 1)); c = c * (1 - dry) + dead * dry; tip = mix(c, lin(young), .34 * (1 - dry)); brown = (R.random(m) < .16)[:, None] * step(.3, 1, s)[:, None] * .6; tip = tip * (1 - brown) + lin(0xb7a052) * brown
    if level == 2: p = put(forms[0], O, Y, up * .9 - side * (sg * .25)[:, None], W * (1.12 - .35 * s), L, c, sag=(hang + .24 * s) * R.uniform(.7, 1.4, m), sway=.75 * s * sway, flex=.28 * sway, tip=tip, shade=(.76, 1.05))
    else:  # teeth that sit side by side on the stalk
        L = L * of(level, 1, 1.06, 1.10); h = (1 - bare) / n / 2 * of(level, 1, 1.12, 1.35); A = [np.stack([np.interp(s + q, t, P[:, i]) for i in range(3)], 1) for q in (-h, h)]; E = O + unit(Y) * L[:, None] - UP * (L * (hang + .24 * s))[:, None]; V = np.stack([A[0], A[1], E], 1).reshape(-1, 3); k = np.array([0, 0, 1.0])[None, :, None]
        p = Part(V, [(3 * i, 3 * i + 1, 3 * i + 2) if sg[i] > 0 else (3 * i + 1, 3 * i, 3 * i + 2) for i in range(m)], 'leaf', ((c * .76)[:, None] * (1 - k) + (tip * .90)[:, None] * k).reshape(-1, 3), smooth=180, N=np.repeat(unit(up - side * (sg * .25)[:, None]), 3, 0)); p.sway = np.clip((.75 * s[:, None] + .28 * k[0, :, 0]) * sway, 0, 1).reshape(-1); p.seed = 1.0; p.each = 3
        a = p.F[1]; q = np.cross(V[a[1]] - V[a[0]], V[a[2]] - V[a[0]]); p.F = p.F if q @ up[1] > 0 else [f[::-1] for f in p.F]
    out.append(p)
    if level: r = limb(P, stalk[0] * (1 - t * .86) + .004, 3, mix(lin(stalk[1]), dead, dry), 'leaf', sway=.75 * t * sway); r.seed = 1.0; r.each = 1; out.append(r)
    return out


def fan(base, yaw, rise, reach, radius, level, colour, blades=(18, 8, 4), wide=2.35, droop=.35, fold=.10, bend=.0, dry=0.0, stem=.016, stemcol=0x86943f, free=.5, sway=1.0):
    """One fan leaf: a stem, then blades that spread from its end, grown together up to `free` of the way. bend: the middle curls down (cabbage palm)."""
    R = rng(int(abs(yaw) * 1000), level); t, P, D, side = arch(base, yaw, rise, reach, droop * .6, 4 if level == 2 else 2); d = unit(D[-1]); up = np.cross(d, side); c0 = P[-1]; n = of(level, *blades); free = of(level, free, free + .10, free + .24); out = []; dead = lin(0xa8905e); colour = mix(colour, dead, dry)
    A = np.linspace(-wide, wide, n + 1); ray = lambda a: d * np.cos(a)[:, None] + side * np.sin(a)[:, None]; r1 = radius * free; am = (A[1:] + A[:-1]) / 2; rt = radius * (.80 + .20 * np.cos(am * .6)) * R.uniform(.93, 1.06, n)
    down = lambda q, k: q - UP * (k * (np.linalg.norm(q - c0, axis=1) / radius) ** 2 * radius)[:, None] - up * (bend * radius * (np.maximum(0, (q - c0) @ d) / radius) ** 2)[:, None]
    ridge = np.where(np.arange(n + 1) % 2, fold, -fold) * radius * .5; E = down(c0 + ray(A) * r1 + up * ridge[:, None], droop * .5); Tt = down(c0 + ray(am) * rt[:, None], droop); V = [c0[None], E, Tt]; F = []
    for i in range(n): F.append((0, 1 + i, 2 + i))
    if level == 2:
        k = 1 + (n + 1) + n; w = (A[1] - A[0]) * .26; M0, M1 = (down(c0 + ray(am + q * w) * (r1 + (rt - r1) * .55)[:, None], droop * .85) for q in (-1, 1)); V += [M0, M1]
        for i in range(n): F += [(1 + i, k + i, k + n + i, 2 + i), (k + i, 2 + n + i, k + n + i)]
    else: F += [(1 + i, 2 + n + i, 2 + i) for i in range(n)]
    V = np.concatenate(V); q = np.linalg.norm(V - c0, axis=1) / radius; C = colour * (.78 + .30 * q)[:, None]; tipk = (step(.75, 1.0, q) * .35 * (1 - dry))[:, None]; C = C * (1 - tipk) + lin(0xb9a75c) * tipk
    g = np.cross(V[F[0][1]] - V[0], V[F[0][2]] - V[0]); F = F if g @ up > 0 else [f[::-1] for f in F]; p = Part(V, F, 'leaf', C, smooth=180, N=np.tile(up, (len(V), 1))); p.sway = np.clip((.35 + .5 * q) * sway, 0, 1); p.seed = 1.0; p.each = 1; out.append(p)
    if level: s = limb(P, np.linspace(stem * 1.7, stem, len(P)), 3, mix(lin(stemcol), dead, dry), 'leaf', sway=.35 * t * sway); s.seed = 1.0; s.each = 1; out.append(s)
    return out


def column(height, radius, level, col, kind='bark', ring=.16, dent=.045, lean=None, sides=(18, 9, 5), rows=(None, 8, 3), rough=.015, dark=.78, foot=.5, stain=.12):
    """A palm's trunk. radius(t) of the way up; ring: metres between the scars old leaves left; lean(t): sideways (x, z)."""
    R = rng(7); n = of(level, *sides); k = of(level, int(height / ring) * 2, rows[1], rows[2]); t = np.linspace(0, 1, k + 1); y = t * height; scar = (np.arange(k + 1) % 2 == 1) if level == 2 else np.zeros(k + 1, bool)
    r = radius(t) + radius(0.0) * foot * np.exp(-y / .20); r = r * np.where(scar, 1 - dent, 1); x = lean(t) if lean else np.zeros((k + 1, 2)); P = np.stack([x[:, 0], y, x[:, 1]], 1); J = R.uniform(-rough, rough, (k + 1, n + 1)); J[:, -1] = J[:, 0]; Q = R.uniform(.93, 1.05, (k + 1, n + 1)); Q[:, -1] = Q[:, 0]
    c0, c1 = lin(col[0]), lin(col[1]); C = c0 * (1 - t[:, None]) + c1 * t[:, None]; C = C * (np.where(scar, dark, 1.0) if level == 2 else np.full(k + 1, (1 + dark) / 2))[:, None] * (1 - stain * np.exp(-y / .7))[:, None]
    return limb(P, r, n, C, kind, bump=(lambda I, A: J) if level == 2 else None, paint=(lambda I, A: Q) if level == 2 else None)


# ------------------------------------------------------------------------------------------------ palms

def royal(level):
    """The straight grey one that lines avenues: trunk like concrete, green neck, full round crown."""
    R = rng(5); H = 9.4; column(H, lambda t: .245 - .06 * t + .06 * np.exp(-((t - .45) / .25) ** 2), level, (0xa39d92, 0xb6b1a6), 'plaster', ring=.27, dent=.02, dark=.86, foot=.45)
    y = np.linspace(0, 1, of(level, 9, 4, 3)); neck = limb(np.stack([y * 0, H - .04 + y * 1.75, y * 0], 1), .19 + .05 * np.sin(np.minimum(1, y * 2.2) * PI * .8) - .135 * y ** 1.6, of(level, 16, 8, 5), lin(0x6d9440) * np.linspace(1.08, .86, len(y))[:, None], 'leaf'); neck.seed = 1.0
    n = of(level, 18, 18, 13); L = []
    for i in range(n):
        t = i / (n - 1); a = i * 2.39996 + R.uniform(-.15, .15); old = max(0, t - .85) * 2.2
        L += frond((math.sin(a) * .07, H + 1.62 - .24 * t, math.cos(a) * .07), a, 1.34 - 1.62 * t + R.uniform(-.08, .08), 3.45 + .5 * math.sin(t * PI) + R.uniform(-.2, .2), 1.20 + .75 * (1 - t) + R.uniform(-.1, .2), level, GREEN[R.integers(4)] * R.uniform(.95, 1.12), width=.76, ranks=.24, dense=.55, dry=old * .35)
    if level: q = np.linspace(0, 1, 5); p = limb(np.stack([.05 * q, H + 1.5 + 2.1 * q, .10 * q ** 2], 1), .034 * (1 - q) ** .8 + .003, 4, cols(0x7f9c3e) * (.8 + .4 * q)[:, None], 'leaf', sway=.5 * q); p.each = 1; L.append(p)  # the new leaf, still shut
    if level == 2:  # flower stalks under the neck
        for i in range(3):
            a = i * 2.2 + .6; t, P, D, side = arch((math.sin(a) * .2, H - .02, math.cos(a) * .2), a, .5, .75, 1.6, 5); limb(P, .014, 3, lin(0xc8b98a)); s = rng(9, i).uniform(.25, 1, 34); O = np.stack([np.interp(s, t, P[:, k]) for k in range(3)], 1); put(SPIKE, O, yaw_dir(a + rng(8, i).uniform(-1.4, 1.4, 34)) * .6 - UP * .7, UP, .03, .34, lin(0xcdbd86), sag=.3)
    for p in L: sky(p, (0, H + 1.0, 0), (3.6, 3.0, 3.6), core=.42, own=.45, under=.72, rim=(.05, .75))


def coconut(level):
    """Leans out over the sand: thin ringed trunk with a fat foot, long hanging leaves, nuts."""
    R = rng(11); H = 8.2; lean = lambda t: np.stack([1.9 * np.asarray(t) ** 1.9 + .35 * np.sin(np.asarray(t) * PI), .25 * np.sin(np.asarray(t) * 4.2)], -1); column(H, lambda t: .150 - .035 * np.asarray(t), level, (0x9a8d7c, 0xa89c8a), ring=.19, dent=.06, lean=lean, dark=.74, foot=1.1, rough=.02)
    x, z = lean(1.0); top = np.array([x, H, z]); n = of(level, 21, 21, 15); L = []; tilt = .16
    for i in range(n):
        t = i / (n - 1); a = i * 2.39996 + R.uniform(-.2, .2); dry = 1.0 if t > .95 else .45 if t > .86 else 0
        L += frond(top + [math.sin(a) * .06, .12 - .16 * t, math.cos(a) * .06], a, 1.30 - 1.95 * t + R.uniform(-.1, .1) + tilt * math.sin(a), 3.7 + .45 * math.sin(t * PI) + R.uniform(-.2, .2), 1.35 + .55 * (1 - t) + R.uniform(-.1, .25), level, cols(0x4f7a2a, 0x5f8a30, 0x6f9234, 0x456f26)[R.integers(4)] * R.uniform(.95, 1.1), width=.78, lift=.10, hang=.42, dense=.52, ranks=.10, stalk=(.036, 0xa9a04a), dry=dry, sweep_=.5)
    for p in L: sky(p, top + [0, -.1, 0], (3.7, 3.2, 3.7), core=.42, own=.45, under=.74, rim=(.05, .7))
    if level:
        for i in range(of(level, 9, 5, 0)): a = i * 2.4; lump(top + [math.sin(a) * .27, -.20 - .13 * (i % 3), math.cos(a) * .27], .135, cols(0x7f9a3a, 0xb98f34, 0x93a340)[i % 3], level, squash=1.2, sway=0)


def fan_palm(level):
    """The very tall thin one (washingtonia): a small ball of fans over a skirt of dead ones."""
    R = rng(21); H = 14.6; lean = lambda t: np.stack([.45 * np.asarray(t) ** 2, .22 * np.sin(np.asarray(t) * 3)], -1); column(H, lambda t: .20 - .075 * np.asarray(t) ** .7, level, (0x8f8272, 0x9c8a74), ring=.22, dent=.05, lean=lean, dark=.80, foot=1.3, rows=(None, 9, 4)); x, z = lean(1.0); top = np.array([x, H, z]); L = []
    n = of(level, 27, 27, 17)
    for i in range(n):
        t = i / (n - 1); a = i * 2.39996 + R.uniform(-.2, .2); L += fan(top + [0, .25 - .35 * t, 0], a, 1.35 - 1.75 * t + R.uniform(-.1, .1), 1.05 + R.uniform(-.1, .15), 1.0, level, cols(0x55802f, 0x648c36, 0x4a7529)[R.integers(3)] * R.uniform(.92, 1.1), blades=(20, 9, 4), droop=.42 + .2 * t, dry=.35 * max(0, t - .8) * 5)
    for p in L: sky(p, top, (2.1, 1.9, 2.1), core=.45, own=.4, under=.75, rim=(.1, .85))
    L = []; n = of(level, 34, 20, 9)
    for i in range(n): t = i / n; a = i * 2.39996; L += fan(top + [math.sin(a) * .10, -.15 - 1.55 * t, math.cos(a) * .10], a, -1.0 - .25 * R.random(), .42, .82, level, cols(0x9a7f52, 0xa88d5c, 0x8a6f48)[R.integers(3)] * R.uniform(.8, 1.08), blades=(8, 5, 3), wide=1.1, droop=.25, dry=1.0, sway=.35)
    for p in L: sky(p, top - [0, 1.2, 0], (.75, 1.8, .75), core=.45, own=.4, under=.8, rim=(.2, 1.0))


def sabal(level):
    """Cabbage palm, the state tree: a rough trunk still wearing its old leaf stumps, and a dense round head."""
    R = rng(31); H = 6.2; lean = lambda t: np.stack([.28 * np.sin(np.asarray(t) * 2.6), .18 * np.asarray(t) ** 2], -1); column(H, lambda t: .185 + .012 * np.sin(np.asarray(t) * 9), level, (0x857a6c, 0x8b7f6e), ring=.14, dent=.05, lean=lean, dark=.76, foot=.4, rough=.04); x, z = lean(1.0); top = np.array([x, H, z])
    if level:  # leaf stumps, crossing like a basket
        n = of(level, 60, 22, 0); t = (np.arange(n) + .5) / n; a = np.arange(n) * 2.39996; y = H * (.52 + .47 * t); X = lean(y / H); O = np.stack([X[:, 0] + np.sin(a) * .16, y, X[:, 1] + np.cos(a) * .16], 1); g = of(level, 1, 1.5, 1); p = put(OVATE if level == 2 else KITE, O, yaw_dir(a, .85), yaw_dir(a, -.6), .13 * g, .38 * g, cols(0x8a765a, 0x9a8464, 0x776650)[np.arange(n) % 3], sway=0, flex=0, kind='bark', shade=(.6, 1.1)); p.seed = 0.0
    n = of(level, 30, 30, 19); L = []
    for i in range(n):
        t = i / (n - 1); a = i * 2.39996 + R.uniform(-.2, .2); L += fan(top + [0, .30 - .45 * t, 0], a, 1.40 - 2.05 * t + R.uniform(-.1, .1), 1.15 + R.uniform(-.12, .12), 1.05, level, cols(0x55772f, 0x5f8436, 0x496b2c)[R.integers(3)] * R.uniform(.9, 1.1), blades=(20, 9, 4), wide=2.0, droop=.35, bend=.45, free=.45, dry=.9 if t > .93 else 0)
    for p in L: sky(p, top + [0, .1, 0], (2.2, 2.0, 2.2), core=.40, own=.4, under=.72, rim=(.1, .85))


def date_palm(level):
    """Canary date palm: a trunk like a pineapple and a huge ball of stiff arched leaves."""
    R = rng(41); H = 5.2; n = of(level, 20, 10, 6); rows = of(level, 46, 8, 4); t = np.linspace(0, 1, rows + 1) if level else np.array([0, .06, .8, .96, 1.0]); r = .40 + .05 * np.cos(t * 5) + .16 * np.exp(-t * H / .3) + .15 * step(.80, .95, t) - .45 * step(.955, 1.0, t)
    dia = lambda I, A: .055 * np.where((I + np.round(A / TAU * n).astype(int)) % 2 == 0, 1, -1) * (1 + 1.2 * step(.78, .92, I / rows)); col = lin(0x8a7760) * (1 - t[:, None] * .1) * np.where(t > .82, 1.08, 1)[:, None]; pa = lambda I, A: np.where((I + np.round(A / TAU * n).astype(int)) % 2 == 0, 1.12, .72)
    limb(np.stack([t * 0, t * H, t * 0], 1), r, n, col if level == 2 else col * .92, bump=dia if level == 2 else None, paint=pa if level == 2 else None); top = np.array([0, H, 0]); m = of(level, 38, 30, 22); L = []
    for i in range(m):
        q = i / (m - 1); a = i * 2.39996 + R.uniform(-.12, .12); L += frond(top + [math.sin(a) * .20, .10 - .18 * q, math.cos(a) * .20], a, 1.42 - 1.85 * q + R.uniform(-.07, .07), 3.6 + .5 * math.sin(q * PI) + R.uniform(-.2, .2), .95 + .5 * (1 - q) + R.uniform(-.05, .15), level, cols(0x4a6f2c, 0x567c33, 0x426528)[R.integers(3)] * R.uniform(.92, 1.1), width=.50, pairs=(34, 10, 4), lift=.55, hang=.04, dense=.46, ranks=.10, stalk=(.045, 0xa8a050), dry=1.0 if q > .96 else 0, power=1.5, sweep_=.55, sway=.8)
    for p in L: sky(p, top + [0, .3, 0], (3.9, 3.3, 3.9), core=.36, own=.42, under=.70, rim=(.08, .8))
    if level:  # orange date stalks
        k = of(level, 7, 4, 0)
        for i in range(k):
            a = i * TAU / k + .3; tt, P, D, side = arch(top + [math.sin(a) * .3, .05, math.cos(a) * .3], a, .55, 1.25, 1.7, 5); limb(P, .022, 3, lin(0xd08a2c), 'leaf'); c = of(level, 26, 8, 0); s = R.uniform(.55, 1, c); O = np.stack([np.interp(s, tt, P[:, j]) for j in range(3)], 1); p = put(SPIKE, O, yaw_dir(a + R.uniform(-1.6, 1.6, c)) * .5 - UP, UP, of(level, .05, .10, 0), .42, lin(0xd9952f), tip=lin(0xb5651f)); p.seed = .6


def banana(level):
    """A clump of three stems with big torn leaves, a dead one or two, and a hand of fruit."""
    R = rng(51); L = []
    for k, (x, z, h, tilt, turn) in enumerate(((0, 0, 2.5, .07, .3), (.42, .25, 1.9, .16, 2.2), (-.36, .30, 1.45, .2, 4.4))):
        way = yaw_dir(turn + 1.0); t = np.linspace(0, 1, of(level, 7, 4, 2)); P = np.stack([x + way[0] * tilt * t ** 2 * h, t * h, z + way[2] * tilt * t ** 2 * h], 1); limb(P, (.125 - .065 * t) * (h / 2.5) ** .4, of(level, 10, 6, 4), cols(0x7d8a45, 0x8a9a4c, 0x9aa850)[k] * (1 - .3 * np.exp(-t * 5))[:, None] * .9, 'leaf', paint=(lambda I, A: 1 + .16 * np.sin(A * 3 + I)) if level == 2 else None, sway=.25 * t).seed = .85
        top = P[-1]; n = of(level, 8, 7, 6) - k
        for i in range(n):
            q = i / max(1, n - 1); a = turn + i * 2.39996; dead = 1.0 if (q > .95 and k < 2) else 0; L += paddle(top - [0, .22 * q, 0], a, 1.42 - (1.05 * q if not dead else 2.6), (1.95 - .25 * k) * (1 if not dead else .75) * R.uniform(.9, 1.1), .9 + .75 * q, .70 * (1 - .12 * k), level, cols(0x5f9038, 0x6b9a40, 0x518230)[R.integers(3)], dead)
        if k == 0 and level:
            tt, B, D, side = arch(top + [0, -.1, .05], 2.4, .7, 1.15, 2.6, 7); limb(B, .028, 4, lin(0x7f8f42), 'leaf').seed = .7; m = of(level, 44, 12, 0); s = R.uniform(.45, .82, m); O = np.stack([np.interp(s, tt, B[:, j]) for j in range(3)], 1); a = R.uniform(0, TAU, m); p = put(KITE, O + yaw_dir(a) * .05, yaw_dir(a, .75), yaw_dir(a, -.6), of(level, .055, .1, 0), of(level, .17, .24, 0), cols(0x9aac3c, 0xb5b040)[R.integers(2, size=m)], sway=.3); p.seed = .8
            lump(B[-1], .075, lin(0x6d2744), level, 'leaf', 1.7).seed = .8
    for p in L: sky(p, (0, 2.3, .1), (1.9, 1.7, 1.9), core=.48, own=.62, under=.75, rim=(.05, .8))


def paddle(base, yaw, rise, length, droop, width, level, colour, dead=0.0):
    """A banana leaf: both halves torn into strips that hang a little differently."""
    R = rng(int(abs(yaw) * 1000), level); n = of(level, 13, 6, 3); t, P, D, side = arch(base, yaw, rise, length, droop, max(n, 3), 1.6); at = lambda A, s: np.stack([np.interp(s, t, A[:, i]) for i in range(3)], -1); e = np.linspace(.14, 1, n + 1); w = width * .5 * np.minimum(1, ((e - .12) / .16)) ** .6 * np.sqrt(np.maximum(.02, 1 - ((e - .45) / .60) ** 2 * (e > .45))); V, F, C, S = [], [], [], []; dry = lin(0x9b7b4a); colour = mix(colour, dry, dead)
    for sg in (-1, 1):
        for i in range(n):
            s0, s1 = e[i], e[i + 1]; tear = R.random() < .55 and 1 < i; h = R.uniform(-.05, .30) + dead * .9; q = np.array([s0, s1]); m = at(P, q); d = unit(at(D, q)); up = np.cross(d, side); wd = np.array([w[i], w[i + 1]]); g = .14 * (s1 - s0) * length if tear else 0; k = len(V); brown = R.random() < .25 * (1 + dead)
            for f, y in ((0, 0), (.55, .16), (1, .06 - h)): V += [m[j] + side * sg * wd[j] * f + up[j] * y * wd[j] + d[j] * f * (g if j == 0 else -g) + d[j] * f * wd[j] * .25 for j in (0, 1)]; C += [mix(colour * (.95 + .12 * f) * R.uniform(.95, 1.05), dry, .75 * (brown and f == 1)) if f else mix(colour, lin(0xb8c86a), .5 * (1 - dead))] * 2; S += [.25 + .35 * s0 + .3 * f] * 2
            fs = [(k, k + 1, k + 3, k + 2), (k + 2, k + 3, k + 5, k + 4)]; F += fs if sg < 0 else [f[::-1] for f in fs]
    V = np.array(V); a, b, c = F[0][:3]; g = np.cross(V[b] - V[a], V[c] - V[a]); up0 = np.cross(D[1], side)
    if g @ up0 < 0: F = [f[::-1] for f in F]
    p = Part(V, F, 'leaf', np.array(C), smooth=180); N = np.zeros_like(V)
    for f in F: N[list(f)] += np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]])
    p.N = unit(N); p.sway = np.array(S); p.seed = 1.0; p.each = 1; r = limb(P, np.linspace(.03, .008, len(P)), of(level, 4, 3, 3), mix(lin(0xa9bd5a), dry, dead), 'leaf', sway=.25 + .35 * t); r.seed = 1.0; r.each = 1; return [p, r]


# ------------------------------------------------------------------------------------------------ trees

def egg(centre, size, inner=.55, floor=-9.0):
    """Is a point inside an egg-shaped shell?"""
    c, s = np.array(centre, float), np.array(size, float); return lambda p: inner < np.linalg.norm((p - c) / s) < 1 and p[1] > floor


def oak(level):
    """Live oak: a short trunk, limbs that wander far sideways, small dark leaves, grey moss hanging from the limbs."""
    R = rng(61); c, z = (0, 5.4, 0), (6.6, 3.5, 6.0); G = fill(R, 92, egg(c, z, .50, 3.6), (-6.6, 2, -6), (6.6, 9, 6), 1.45); ch, _ = skeleton(R, [(0, -.1, 0), (.05, .7, .02), (.12, 1.4, .05), (.10, 2.1, 0)], G, 2, stiff=.10, piece=.65, wob=.16, twig=.042, power=2.05); wood(ch, level, lin(0x857a6d), 8.5, foot=.55, knots=.05, buttress=.10)
    leafage(level, G, 1.15, c, z, 61, leaf=(.41, .25), per=(8, 5), forms=(KITE, KITE, KITE), colours=cols(0x53722f, 0x5e7f36, 0x6a8a3e, 0x4b6a2c), young=0x9fae52, core=.46, under=.8, light=.45, flat=.66, grow=(1, 2.0, 4.8))
    pts = np.concatenate([p[1:] for p, r, s in ch if s > 1.2 and r.max() > .07]); k = of(level, 90, 26, 9); g = of(level, 1, 1.7, 2.6); O = pts[R.integers(len(pts), size=k)] + R.normal(size=(k, 3)) * [.25, .05, .25]; put(STRAP if level == 2 else SPIKE, O, np.tile(-UP, (k, 1)) + R.normal(size=(k, 3)) * .10, yaw_dir(R.uniform(0, TAU, k)), .11 * g, R.uniform(.45, 1.15, k), cols(0x8f9786, 0xa0a694, 0x7f8776)[R.integers(3, size=k)], sway=.3, flex=.45).seed = .7


def banyan(level):
    """A tree that has become a grove: roots let down from its limbs have turned into trunks."""
    R = rng(71); c, z = (0, 6.0, 0), (7.6, 4.2, 6.8); G = fill(R, 100, egg(c, z, .50, 3.8), (-7.6, 2, -7), (7.6, 10.3, 7), 1.6); ch, _ = skeleton(R, [(0, -.1, 0), (-.05, .9, .05), (.05, 1.8, 0), (0, 2.8, 0)], G, 1, stiff=.12, piece=.8, wob=.10, twig=.058, power=2.0); bark = lin(0x92877a); wood(ch, level, bark, 10, foot=.7, knots=.10, buttress=.30, thin=(0, .05, .12))
    for i in range(of(level, 12, 10, 5)):  # roots melted into the trunk
        a = i * 2.4; r0 = R.uniform(.38, .75); y = np.linspace(0, 1, of(level, 6, 3, 2)); h = R.uniform(2.2, 3.4); w = r0 * (1 - .62 * y); limb(np.stack([np.sin(a + .5 * y) * w, -.1 + y * h, np.cos(a + .5 * y) * w], 1), R.uniform(.07, .15) * (1 + .7 * np.exp(-y * 6)), of(level, 7, 4, 3), bark * R.uniform(.8, 1.08))
    R = rng(71, 5); far = np.concatenate([p[1:] for p, r, s in ch if r.max() > .10]); far = far[(np.hypot(far[:, 0], far[:, 2]) > 1.5) & (far[:, 1] > 2.6)]; k = 0; used = []
    for i in R.permutation(len(far)):  # and those further out
        p = far[i]
        if used and min(np.hypot(p[0] - q[0], p[2] - q[2]) for q in used) < 1.5: continue
        used.append(p); thick = R.uniform(.05, .10) if k % 2 else R.uniform(.14, .24); k += 1
        if k > of(level, 15, 13, 8): break
        y = np.linspace(0, 1, of(level, 6, 3, 2)); limb(np.stack([p[0] + .12 * np.sin(y * 5 + k), p[1] * (1 - y) - .1 * y, p[2] + .10 * np.sin(y * 4 + 2 * k)], 1), thick * (1 + .8 * y ** 6), of(level, 7, 4, 3), bark * R.uniform(.82, 1.08))
    if level: m = of(level, 70, 20, 0); O = far[R.integers(len(far), size=m)]; put(SPIKE, O, np.tile(-UP, (m, 1)) + R.normal(size=(m, 3)) * .05, yaw_dir(R.uniform(0, TAU, m)), of(level, .05, .10, 0), R.uniform(.5, 1.5, m), lin(0x8a7460), sway=.2, flex=.3, kind='bark').seed = .0
    leafage(level, G, 1.35, c, z, 71, leaf=(.50, .31), per=(5, 6), forms=(KITE, KITE, KITE), colours=cols(0x3f6c30, 0x4a7a36, 0x55873c, 0x386229), young=0x96b44c, core=.42, under=.78, light=.4, flat=.66, grow=(1, 2.0, 4.8))


def almond(level):
    """Tropical almond: flat layers of branches like a pagoda, rosettes of big leaves, a few always red."""
    R = rng(81); G = []
    for y, r, n in ((2.6, 3.6, 15), (3.7, 3.3, 14), (4.8, 2.7, 11), (5.8, 1.9, 7), (6.6, .9, 3)):
        a = np.arange(n) * 2.39996 + y; q = r * np.sqrt((np.arange(n) + .6) / n) * R.uniform(.9, 1.1, n); G.append(np.stack([np.sin(a) * q, y + .10 * q + R.uniform(-.12, .12, n), np.cos(a) * q], 1))
    G = np.concatenate(G); c, z = (0, 4.4, 0), (4.0, 2.8, 4.0); ch, _ = skeleton(R, [(0, -.1, 0), (.03, .7, 0), (.0, 1.5, .04), (.04, 2.3, 0), (0, 3.4, .03), (.02, 4.5, 0), (0, 5.5, 0), (0, 6.2, 0)], G, 3, stiff=.05, piece=.6, wob=.08, lift=-.1, twig=.030, power=2.1); wood(ch, level, lin(0x7c7063), 7, foot=.5, knots=.03, buttress=.08)
    leafage(level, G, .98, c, z, 81, leaf=(.36, .20), per=(8, 4), colours=cols(0x4a8036, 0x568e3c, 0x649c46, 0x447631), young=0xa4c652, forms=(SPOON, KITE, KITE), flat=.35, face=.9, core=.50, under=.8, heart=(6, 1.3, .55), light=.4, grow=(1, 1.9, 3.8), spread=.9)
    k = of(level, 40, 16, 6); g = of(level, 1, 1.6, 2.6); w = R.integers(len(G), size=k); O = G[w] + round_dirs(R, k) * [.7, .15, .7]; p = put(of(level, SPOON, KITE, KITE), O, round_dirs(R, k, .3), UP + R.normal(size=(k, 3)) * .3, .19 * g, .36 * g, cols(0xb03a20, 0xc8622a, 0x9a2a1e)[R.integers(3, size=k)], sway=.4); sky(p, c, z, core=.5)


def poinciana(level):
    """Royal poinciana: a wide low umbrella, on fire with flowers in early summer."""
    R = rng(91); n = 74; a = np.arange(n) * 2.39996; q = 5.2 * np.sqrt((np.arange(n) + .5) / n); y = 6.3 - 2.0 * (q / 5.2) ** 2 + R.uniform(-.30, .25, n); G = np.stack([np.sin(a) * q + R.normal(size=n) * .2, y, np.cos(a) * q + R.normal(size=n) * .2], 1); c, z = (0, 4.2, 0), (6.2, 3.0, 6.2)
    ch, _ = skeleton(R, [(0, -.1, 0), (.06, .7, 0), (.02, 1.5, .06), (-.04, 2.2, 0)], G, 2, stiff=.08, piece=.7, wob=.13, twig=.036, power=2.05); wood(ch, level, lin(0x8f857a), 7, foot=.6, knots=.03, buttress=.12)
    leafage(level, G - [0, .12, 0], 1.05, c, z, 91, leaf=(.36, .12), per=(6, 5), colours=cols(0x5f8a34, 0x6e9a3c, 0x7ca648), young=0xb4c85a, flat=.34, face=1.2, core=.45, light=.3, forms=(KITE, KITE, KITE), spread=1.0)
    leafage(level, G[B_ := R.random(n) < .86] + [0, .18, 0], .92, c, z, 92, leaf=(.24, .21), per=(7, 5), colours=cols(0xd8301a, 0xe84a1c, 0xf0642a, 0xc4241a), young=0xff8a3a, flat=.30, face=1.4, core=.65, light=.4, heart=(6, 1.5, .72), forms=(KITE, KITE, KITE), vary=.10, spread=1.1, grow=(1, 2.0, 5.0), under=.8)


def cypress(level):
    """Bald cypress: grey trunk with a flared, ribbed foot standing in the swamp, thin feathery tiers, moss, knees."""
    R = rng(101); H = 14.5; G = []
    for i in range(78): t = (i + .5) / 78; y = 5.0 + 9.3 * t; w = 3.1 * (1 - t) ** .62 * (.55 + .45 * R.random()) + .25; a = i * 2.39996 + R.uniform(-.3, .3); G.append((math.sin(a) * w, y + .12 * w, math.cos(a) * w))
    G = np.array(G); c, z = (0, 8.6, 0), (3.4, 6.2, 3.4); ch, _ = skeleton(R, [(0, -.6, 0)] + [(.10 * math.sin(k * 1.7), k * 1.15 + .3, .10 * math.cos(k * 1.3)) for k in range(12)], G, 4, stiff=.02, piece=.7, wob=.07, lift=-.05, twig=.030, power=2.2); wood(ch, level, lin(0x8d857c), H, foot=1.5, buttress=.42, base_y=-.3)
    leafage(level, G, .92, c, z, 101, leaf=(.36, .10), per=(7, 5), colours=cols(0x6e9044, 0x7c9e4e, 0x62843e), young=0xb0c068, flat=.45, face=.7, core=.58, under=.82, heart=(6, 1.25, .6), light=.35, forms=(KITE, KITE, KITE), droop=.25, grow=(1, 2.6, 5.2), spread=1.1)
    for i in range(of(level, 7, 5, 2)): a = i * 2.4 + .4; w = .95 + .55 * R.random(); h = R.uniform(.3, .75); y = np.linspace(0, 1, of(level, 5, 3, 2)); limb(np.stack([np.sin(a) * w + y * .04, -.4 + y * (h + .4), np.cos(a) * w + y * .03], 1), .15 * (1 - .75 * y ** 1.5), of(level, 7, 5, 3), lin(0x84776a) * R.uniform(.85, 1.1))
    pts = np.concatenate([p[1:] for p, r, s in ch[1:]]); pts = pts[pts[:, 1] < 11]; k = of(level, 60, 18, 6); g = of(level, 1, 1.7, 2.4); O = pts[R.integers(len(pts), size=k)]; put(STRAP if level == 2 else SPIKE, O, np.tile(-UP, (k, 1)) + R.normal(size=(k, 3)) * .08, yaw_dir(R.uniform(0, TAU, k)), .11 * g, R.uniform(.5, 1.3, k), cols(0x939a88, 0xa3a896, 0x808877)[R.integers(3, size=k)], sway=.3, flex=.45).seed = .75


def pine(level):
    """Slash pine of the Everglades: a bare orange trunk, needles in tufts at the ends of a few crooked branches."""
    R = rng(111); H = 15.5; c, z = (.2, 12.6, 0), (3.2, 3.6, 3.0); G = fill(R, 44, egg(c, z, .30, 9.2), (-3, 9, -3), (3.4, 16.2, 3), 1.2); G[0] = (.25, 16.0, .05); ch, _ = skeleton(R, [(0, -.1, 0)] + [(.10 * math.sin(k * .9) + .02 * k, k * 1.25, .08 * math.cos(k * .8)) for k in range(1, 12)], G, 7, stiff=.05, piece=.7, wob=.16, twig=.036, power=2.3); wood(ch, level, lin(0x9a7355), H, foot=.4, knots=.03)
    n = len(G); tuft = 6; k = of(level, 14, 5, 2); g = of(level, 1, 2.1, 3.8); B = rng(111, 1); d = unit(B.normal(size=(n, tuft, 3)) + unit(G - c)[:, None] * .6 + UP * .35); E = (G[:, None] + d * B.uniform(.45, .85, (n, tuft, 1))).reshape(-1, 3); A = np.repeat(d.reshape(-1, 3), k, axis=0); O = np.repeat(E, k, axis=0) - A * R.uniform(0, .28, (len(A), 1)); Y = unit(A * .55 + R.normal(size=A.shape) * .75)
    who = np.repeat(np.arange(n), tuft * k); base = cols(0x567a38, 0x628844, 0x4b6c32)[B.integers(3, size=n)][who]; p = put(SPIKE, O, Y, unit(O - c) + R.normal(size=O.shape) * .2, .050 * g * of(level, 1, 1.0, 1.1), .46 * of(level, 1, 1.12, 1.4), base * R.uniform(.85, 1.15, (len(O), 1)), sag=.12, sway=.35, flex=.15, tip=lin(0x8a9c4a) * .9, out=O - c); sky(p, c, z, core=.45, own=.3, near=G[who], under=.7)
    if level == 2: q = np.concatenate([p[1:] for p, r, s in ch[1:]]); m = 26; O = q[R.integers(len(q), size=m)]; put(KITE, O, -UP + R.normal(size=(m, 3)) * .4, yaw_dir(R.uniform(0, TAU, m)), .09, .15, lin(0x6d4c30), sway=.2, kind='bark')


def mangrove(level):
    """Red mangrove: a dense glossy bush of a tree standing on a cage of arching roots."""
    R = rng(121); c, z = (0, 3.0, 0), (3.0, 1.9, 2.8); G = fill(R, 54, egg(c, z, .45, 1.7), (-3, 1, -3), (3, 5, 3), 1.0); bark = lin(0x7d6a5a); stems = [(0, 0, 0), (.75, 0, .4), (-.6, 0, -.55), (.1, 0, -.8)]
    for i, s in enumerate(stems):
        s = np.array(s); near = G[np.argmin([[np.hypot(*(g - np.array(q))[[0, 2]]) for q in stems] for g in G], axis=1) == i]
        if len(near): ch, _ = skeleton(R, [s + [0, .75, 0], s + [.05, 1.2, .04], s * 1.1 + [0, 1.7, 0]], near, 1, stiff=.1, piece=.5, wob=.10, twig=.024, power=2.1); wood(ch, level, bark, 5, foot=0, seed=i)
        Q = rng(121, i)
        for k in range(of(level, 8, 5, 3)): a = k * 2.39996 + i; w = Q.uniform(.6, 1.35); h = Q.uniform(.7, 1.5); y = np.linspace(0, 1, of(level, 7, 4, 3)); limb(np.stack([s[0] + np.sin(a) * w * y ** .8, h - (h + .7) * y ** 2.0, s[2] + np.cos(a) * w * y ** .8], 1), Q.uniform(.028, .045) * (1 + .3 * (1 - y)) * of(level, 1, 1.15, 1.5), of(level, 5, 3, 3), bark * Q.uniform(.8, 1.1))
    leafage(level, G, .82, c, z, 121, leaf=(.23, .125), per=(8, 6), forms=(KITE, KITE, KITE), colours=cols(0x4a7a30, 0x568a38, 0x639640, 0x406c2e), young=0xb0c050, core=.42, under=.76, light=.45, flat=.7, grow=(1, 2.3, 4.6))


def sea_grape(level):
    """The beach hedge gone wild: round leathery leaves, some red, grapes hanging in strings."""
    R = rng(131); c, z = (0, 1.7, 0), (1.9, 1.5, 1.7); G = fill(R, 34, egg(c, z, .42, .55), (-2, 0, -2), (2, 3.4, 2), .72); stems = [(0, 0, 0), (.4, 0, .2), (-.35, 0, .1), (.05, 0, -.35)]; bark = lin(0x9a8a78)
    for i, s in enumerate(stems):
        s = np.array(s, float); near = G[np.argmin([[np.hypot(*(g - np.array(q))[[0, 2]]) for q in stems] for g in G], axis=1) == i]
        if len(near): ch, _ = skeleton(R, [s, s * 1.2 + [.03, .4, 0], s * 1.5 + [0, .8, .04]], near, 1, stiff=.1, piece=.35, wob=.10, twig=.016, power=2.1); wood(ch, level, bark, 3, foot=.2, seed=i, thin=(0, .025, .06))
    leafage(level, G, .62, c, z, 131, leaf=(.21, .22), per=(5, 5), colours=cols(0x4f8038, 0x5e8f40, 0x6d9c48, 0x48753a), young=0xb09a4a, forms=(DISC, KITE, KITE), core=.36, light=.35, flat=.8, grow=(1, 1.6, 2.7))
    k = of(level, 22, 8, 3); g = of(level, 1, 1.5, 2.2); w = R.integers(len(G), size=k); O = G[w] + round_dirs(R, k) * .5; p = put(of(level, DISC, KITE, KITE), O, round_dirs(R, k, .5), unit(O - c) + UP * .4, .22 * g, .21 * g, cols(0xb8502c, 0xc87a34, 0x9a3a28)[R.integers(3, size=k)], sway=.4, out=O - c); sky(p, c, z, core=.5)
    if level == 2:
        w = G[np.argsort(G[:, 1])][:12]
        for i, q in enumerate(w): o = q + unit(q - c) * .42; s = np.arange(9); put(PATCH, o + np.stack([np.sin(s * 2.4) * .025, -.03 - s * .028, np.cos(s * 2.4) * .025], 1), UP, yaw_dir(s * 2.4), .028, .028, cols(0x7a9a4a, 0x6a3a5a)[i % 2]).seed = .8


# ------------------------------------------------------------------------------------------------ bushes and hedges

def shrub(level, seed, c, z, n, leaf, colours, rad=.32, gap=.3, per=(6, 6), stems=5, floor=.10, bark=0x7a6a56, twig=.007, forms=(OVATE, KITE, KITE), grow=(1, 2.0, 3.6), heart=True, **kw):
    """A bush: a few stems out of the ground, clusters on them, and a dark heart so that you do not look through it."""
    R = rng(seed); c, z = np.array(c, float), np.array(z, float); G = fill(R, n, egg(c, z, .50, floor), c - z, c + z, gap); a = np.arange(stems) * 2.4
    if level:
        for i in range(stems):
            s = np.array([math.sin(a[i]) * z[0] * .16, 0, math.cos(a[i]) * z[2] * .16]); mine = G[i::stems]
            if len(mine): ch, _ = skeleton(R, [s, s * 1.6 + [0, c[1] * .4, 0], s * 2.2 + [0, c[1] * .75, 0]], mine, 1, stiff=.1, piece=.25, wob=.1, twig=twig, power=2.0); wood(ch, level, lin(bark), c[1] * 2, foot=.1, seed=i, thin=(0, .012, .05))
    if heart: k = of(level, 110, 40, 12); d = round_dirs(R, k); g = of(level, 1, 1.6, 2.8); Y = yaw_dir(np.arctan2(d[:, 0], d[:, 2]) + 1.4, .5); p = put(KITE, c + d * z * R.uniform(.1, .55, (k, 1)) - Y * z[0] * .25 * g, Y, d, z[0] * .26 * g, z[0] * .42 * g, np.asarray(colours)[0] * .72, sway=.15, out=d); sky(p, c, z, core=.42, own=.1)
    leafage(level, G, rad, c, z, seed, leaf=leaf, per=per, colours=colours, forms=forms, grow=grow, **{'core': .34, 'sway': (.12, .22), 'sag': .1, **kw}); return R, G, c, z


def blooms(level, R, G, c, z, n, size, colours, rad=.32, tint=0.0, eye=0xf2c23a, up=.25, lift=1.0, stamen=False):
    """Flowers on the outside of a bush."""
    d = unit(round_dirs(R, n) + UP * .35); O = c + d * z * (lift + R.uniform(-.06, .06, (n, 1))); O[:, 1] = np.maximum(O[:, 1], .12); m = of(level, n, max(4, int(n * .62)), max(3, int(n * .34))); O, d = O[:m], d[:m]; g = math.sqrt(n / m) * R.uniform(.82, 1.15, m); Z = unit(d / z + UP * up + R.normal(size=(m, 3)) * .22); Y = round_dirs(R, m); C = colours[R.integers(len(colours), size=m)] * R.uniform(.92, 1.0, (m, 1))
    p = put(of(level, FLOWER, STAR if level == 1 and size > .07 else PATCH, PATCH), O, Y, Z, size * g, size * g, C, sway=.28, flex=.05, shade=(.62, 1.0), tint=tint, fold=0); N = p.N; sky(p, c, z, core=.8, own=.45); p.seed = np.maximum(p.seed, .75)
    if level == 2: put(PATCH, O + Z * size * .16, Y, Z, size * .2, size * .2, lin(eye), sway=.28, flex=0).seed = 1.0
    if stamen and level == 2: put(SPIKE, O + Z * size * .1, Z + UP * .15, Y, size * .16, size * 1.05, lin(0xe8b030), sway=.28, flex=.02).seed = 1.0


def bush(level): shrub(level, 141, (0, .52, 0), (.72, .60, .68), 32, (.155, .085), cols(0x4c7830, 0x5a8838, 0x679540, 0x446c2c), rad=.27, gap=.24, per=(6, 5), light=.5, forms=(LEAF, KITE, KITE))
def bush_flower(level): s = shrub(level, 151, (0, .46, 0), (.66, .52, .62), 26, (.14, .08), cols(0x467834, 0x53873c, 0x609040), rad=.25, gap=.24, per=(6, 5), light=.25, forms=(LEAF, KITE, KITE)); blooms(level, *s, 62, .062, cols(0xffffff, 0xf4f0f0, 0xe9e2e4), tint=1.0, lift=1.10)
def hibiscus(level): s = shrub(level, 161, (0, .92, 0), (.82, .86, .78), 36, (.15, .098), cols(0x34702e, 0x408034, 0x4d8c3e), rad=.32, gap=.30, per=(7, 5), light=.3, stems=5, forms=(LEAF, KITE, KITE)); blooms(level, *s, 26, .115, cols(0xe0283a, 0xe8364a, 0xf04a5c, 0xd81e3c), lift=1.12, stamen=True, eye=0x8a1020)


def croton(level):
    """Leaves painted by a child: yellow veins on green, orange, red and nearly black, in upright rosettes."""
    s = shrub(level, 171, (0, .55, 0), (.60, .58, .58), 26, (.20, .072), cols(0x44702a, 0xa8482a, 0xbc7c2c, 0x6a2e2a, 0xc4a038, 0x5a8a32, 0x3c6428), rad=.27, gap=.24, per=(7, 5), young=0xe0b838, light=.35, grow=(1, 1.9, 3.0), forms=(KITE,) * 3, droop=-.35, spread=.55, core=.46, vary=.14, motley=.45)


def hedge_box(level, seed, w, h, d, n, leaf, colours, grow=(1, 2.1, 4.4)):
    """A clipped hedge, w metres along x. Modules can stand end to end."""
    R = rng(seed); r = .05; e = leaf[0] * .30; c = np.array([0, h / 2, 0]); a, b = w / 2 - .01, d / 2 - e; top = h - e
    Q = [(-b, 0), (-b, top - r), (-b + r, top), (b - r, top), (b, top - r), (b, 0)]; k = of(level, 5, 3, 2); X = np.linspace(-a, a, k); J = R.uniform(-.018, .018, (len(Q), k)) if level == 2 else np.zeros((len(Q), k)); P = np.array([[(x, max(0, y + (J[i, j] if y > 0 else 0)), z * (1 + J[i, j])) for j, x in enumerate(X)] for i, (z, y) in enumerate(Q)]); own = np.array([[0, .0, z] if y < top - r / 2 else [0, 1, z] for z, y in Q]); core = colours[0] * .62
    p = sheet(P, core, 'leaf'); p.N = unit(np.repeat(own + 1e-6, k, axis=0)); p.seed = np.clip(np.repeat([.12, .42, .55, .55, .42, .12], k), 0, 1); p.sway = 0.0
    if (np.cross(p.V[p.F[0][1]] - p.V[p.F[0][0]], p.V[p.F[0][2]] - p.V[p.F[0][0]]) @ p.N[p.F[0][0]]) < 0: p.F = [f[::-1] for f in p.F]
    for s in (-1, 1): q = Part([(s * a, 0, -b), (s * a, 0, b), (s * a, top - r, b), (s * a, top, 0), (s * a, top - r, -b)], [(0, 4, 3, 2, 1) if s > 0 else (0, 1, 2, 3, 4)], 'leaf', np.tile(core, (5, 1)), smooth=180); q.N = np.tile([s, .2, 0.0], (5, 1)); q.seed = np.array([.12, .12, .42, .5, .42])
    g = of(level, *grow); m = int(n / g ** 2); area = np.array([w * h, w * h, w * d, d * h, d * h]); f = R.choice(5, size=m, p=area / area.sum()); u, v = R.uniform(-1, 1, m), R.uniform(0, 1, m); v = np.where(f == 2, v, v * .97); O = np.zeros((m, 3)); N = np.zeros((m, 3)); far = e * R.uniform(-.2, 1.0, m)
    for i, s in ((0, 1), (1, -1)): j = f == i; O[j] = np.stack([u[j] * (w / 2), v[j] * h, s * (d / 2 - e + far[j] * .8)], 1); N[j] = (0, 0, s)
    j = f == 2; O[j] = np.stack([u[j] * w / 2, h - e + far[j] * .8, (v[j] - .5) * d], 1); N[j] = (0, 1, 0)
    for i, s in ((3, 1), (4, -1)): j = f == i; O[j] = np.stack([s * (w / 2 - e * .4 + far[j] * .5), v[j] * h, u[j] * d / 2], 1); N[j] = (s, 0, 0)
    z = R.uniform(.8, 1.2, m) * g; T = unit(R.normal(size=(m, 3))); T = unit(T - N * (T * N).sum(1)[:, None]); Y = T + N * R.uniform(.0, .55, (m, 1)) / g ** .5 + UP * .25; col = colours[R.integers(len(colours), size=m)] * R.uniform(.86, 1.12, (m, 1)); new = (R.random(m) < .16) * (.35 + .4 * (f == 2)); col = col * (1 - new[:, None]) + lin(0x9db04a) * new[:, None]
    p = put(KITE, O - Y * (leaf[0] * z * .4)[:, None], Y, N + R.normal(size=(m, 3)) * .3, leaf[1] * z, leaf[0] * z, col, sway=.06, flex=.10, out=N); p.N = unit(p.N * .45 + np.repeat(N, p.each, 0) * .7 + UP * .12); p.seed = np.clip((.38 + .62 * step(0, h * .7, p.V[:, 1])) * np.repeat(np.where(f == 2, 1, .88) * (.78 + .22 * far / e), p.each), .05, 1)


def hedge(level): hedge_box(level, 181, 2.0, 1.1, .72, 1050, (.135, .082), cols(0x44702c, 0x507e34, 0x5b8a3a, 0x3e6628))
def hedge_low(level): hedge_box(level, 191, 2.0, .5, .55, 850, (.105, .066), cols(0x48782e, 0x548636, 0x60923c, 0x426c2a))


def bougainvillea(level):
    """Climbs 3 m up a wall that stands behind it (at z = 0): thorny canes under a cloud of paper-thin bracts. Bracts take the copy's tint."""
    R = rng(201); n = 54; t = (np.arange(n) + .5) / n; y = .55 + 2.45 * t ** .85; w = .55 + .75 * step(.0, .5, t) * (1 - .3 * step(.8, 1, t)); x = np.sin(np.arange(n) * 2.39996) * w * np.sqrt(R.uniform(.15, 1, n)); z = .18 + .34 * R.random(n) ** .7 * step(0, .4, t) + .08 * step(.6, 1, t); G = np.stack([x, y, z], 1); c, s = (0, 1.8, -.25), (1.4, 1.75, .95)
    if level:
        for i in range(4): ch, _ = skeleton(R, [(-.12 + .08 * i, 0, .10), (-.16 + .11 * i, .35, .12), (-.2 + .14 * i, .7, .12)], G[i::4], 1, stiff=.05, piece=.3, wob=.12, twig=.008, power=2.2); wood(ch, level, lin(0x80705c), 3, foot=.2, seed=i, thin=(0, .014, .05))
    keep = lambda O: O[:, 2] > .02
    leafage(level, G, .34, c, s, 201, leaf=(.13, .08), per=(4, 4), colours=cols(0x3f7030, 0x4d8036, 0x5b8d3c), light=.3, core=.55, grow=(1, 2.0, 3.8), sway=(.12, .2), keep=keep, rim=(.4, 1))
    leafage(level, G + [0, .03, .11], .38, c, s, 202, leaf=(.135, .125), per=(7, 5), colours=cols(0xffffff, 0xf0e6ea, 0xe2d2da), young=0xffffff, light=.3, core=.62, own=.42, grow=(1, 2.2, 4.4), tint=1.0, vary=.07, sway=(.12, .25), keep=keep, heart=(8, 1.4, .72), forms=(KITE, KITE, KITE), rim=(.4, 1), under=.8)


# ------------------------------------------------------------------------------------------------ low plants

def fern(level):
    """Boston fern: many arching fronds out of one heart."""
    R = rng(211); n = of(level, 26, 21, 13); L = []
    for i in range(n): t = i / (n - 1); a = i * 2.39996 + R.uniform(-.2, .2); L += frond((math.sin(a) * .03, .02, math.cos(a) * .03), a, 1.40 - .95 * t, .62 + .16 * t + R.uniform(-.06, .06), 1.35 + .45 * t, level, cols(0x4a8230, 0x5a933a, 0x3f752c)[R.integers(3)], width=of(level, .115, .135, .19), pairs=(16, 7, 3), bare=.08, lift=.15, hang=.05, dense=.66, stalk=(.005, 0x6a7a3a), ranks=.03, bends=6, forms=(KITE, SPIKE, SPIKE), sweep_=.15, sway=.45, young=0xa4c45a)
    for p in L: sky(p, (0, .10, 0), (.72, .62, .72), core=.38, own=.5, under=.85, rim=(.05, .8))


def lobed(base, yaw, rise, reach, size, level, col):
    """A split-leaf philodendron leaf: a long stem and a heart cut into fingers."""
    t, P, D, side = arch(base, yaw, rise, reach, .55, 4 if level == 2 else 2); d = yaw_dir(yaw, rise - 1.35); up = unit(np.cross(d, side)); up = up if up[1] > 0 else -up; c = P[-1]; n = of(level, 7, 4, 2); V, F, C, S = [c - d * size * .05], [], [col * .8], [.35]; a = np.linspace(.0, 1, n); rib = c + d * size * (.98 * a)[:, None] - UP * (.22 * size * a ** 2)[:, None]
    V += list(rib); C += [mix(col, lin(0xa8c060), .35)] * n; S += list(.35 + .25 * a)
    for sg in (-1, 1):
        k = len(V)
        for i in range(n):
            ang = (2.25 - 1.95 * a[i]); l = size * (.62 - .20 * a[i]) * (1.0 if i < n - 1 else .5); w = d * math.cos(ang) + side * sg * math.sin(ang); o = rib[i]; g = size * .5 / n; q = unit(np.cross(w, up)) * sg
            V += [o + w * l * .45 - q * g * 1.2 + up * size * .06, o + w * l - UP * l * .22, o + w * l * .45 + q * g * 1.2 + up * size * .06]; C += [col, col * 1.12, col]; S += [.5, .62, .5]
            j = k + 3 * i; f = [(1 + i, j, j + 1), (1 + i, j + 1, j + 2)]
            if i: f += [(1 + i, i, j - 3 + (2 if True else 0)), ]
            F += f
    V = np.array(V); G = []
    for f in F: q = np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]]); G.append(f if q @ up >= 0 else f[::-1])
    p = Part(V, G, 'leaf', np.array(C), smooth=180, N=np.tile(up, (len(V), 1))); p.sway = np.array(S) * .7; p.seed = 1.0; p.each = 1; out = [p]
    if level: s = limb(P, np.linspace(.013, .008, len(P)), 3, lin(0x7a9444), 'leaf', sway=.25 * t); s.seed = 1.0; s.each = 1; out.append(s)
    return out


def philodendron(level):
    R = rng(221); n = of(level, 26, 20, 13); L = []
    for i in range(n): t = i / (n - 1); a = i * 2.39996 + R.uniform(-.2, .2); L += lobed((math.sin(a) * .05, .05 + .12 * (1 - t), math.cos(a) * .05), a, 1.38 - 1.05 * t, .82 - .15 * t + R.uniform(-.08, .08), R.uniform(.40, .54) * of(level, 1, 1.10, 1.32), level, cols(0x2c6428, 0x37722e, 0x458036)[R.integers(3)] * R.uniform(.9, 1.1))
    for p in L: sky(p, (0, .35, 0), (1.15, .85, 1.15), core=.34, own=.5, under=.75, rim=(.1, .85))


def agave(level):
    """A rosette of thick grey-blue swords with yellow edges."""
    R = rng(231); n = of(level, 34, 24, 14); rows = of(level, 6, 4, 3)
    for i in range(n):
        t = i / (n - 1); a = i * 2.39996; s, P, D, side = arch((math.sin(a) * .06, .06 + .10 * (1 - t), math.cos(a) * .06), a, 1.45 - 1.25 * t, .72 + .28 * math.sin(t * 2.6), .10 - .75 * t, rows - 1, 1.0); up = unit(np.cross(D, side)); w = .085 * of(level, 1, 1.18, 1.65) * np.minimum(1, .62 + s * 1.3) * (1 - s ** 2.4) + .003; body = lin(0x6f9483) * R.uniform(.9, 1.08) * of(level, 1, .82, 1); edge = lin(0xc9c274) * of(level, 1, .82, 1)
        prof = ((-1, .32, edge), (-.72, .06, body), (0, -.10, body * .92), (.72, .06, body), (1, .32, edge)) if level == 2 else ((-1, .30, mix(body, edge, .6)), (0, -.08, body), (1, .30, mix(body, edge, .6)))
        for face in ((1,) if level < 2 else (1, -1)):
            Q = np.stack([P + side * (w * x)[:, None] + up * (w * (y if face > 0 else y - .34 * (1 - x * x)))[:, None] for x, y, _ in prof], 1); Cc = np.stack([np.tile(c, (len(P), 1)) * (.72 + .38 * s)[:, None] for _, _, c in prof], 1); Cc[-1] = lin(0x4a3524); p = sheet(Q, Cc, 'leaf')
            if (p.N * np.repeat(up, len(prof), 0)).sum() * face < 0: p.N = -p.N; p.F = [f[::-1] for f in p.F]
            p.each = 1; p.seed = 1.0; sky(p, (0, .15, 0), (.95, .85, .95), core=.30, own=.7, under=.8, rim=(.08, .75)); p.sway = 0.0


def tuft(level, seed, n, spread, height, width, colours, lean=.6, sag=.35, tip=0xb8b06a, grow=(1, 1.7, 2.9), forms=(GRASS, STRAP, SPIKE), sway=.5, up=1.0, core=.35):
    """A clump of grass blades."""
    R = rng(seed); g = of(level, *grow); m = max(5, int(n / g ** 1.15)); w = g ** 1.15; a = R.uniform(0, TAU, m); q = np.sqrt(R.random(m)); O = np.stack([np.sin(a) * q * spread, np.full(m, -.03), np.cos(a) * q * spread], 1); L = height * R.uniform(.62, 1.08, m) * (1 - .18 * q); b = a + R.normal(size=m) * .5; Y = yaw_dir(b) * (lean * (q * .8 + R.uniform(0, .5, m)))[:, None] + UP * up; c = colours[R.integers(len(colours), size=m)] * R.uniform(.85, 1.12, (m, 1))
    p = put(of(level, *forms), O, Y, -yaw_dir(b) + UP * .5, width * w * (1.0 if level else 1.25), L, c, sag=sag * R.uniform(.5, 1.4, m), sway=0.0, flex=sway, tip=mix(c, lin(tip), .55), shade=(.55, 1.05)); y = np.clip(p.V[:, 1] / height, 0, 1); p.N = unit(unit(p.V * [1, .2, 1] + 1e-6) * .45 + UP * .8 + p.N * .25); p.seed = np.clip(core + (1 - core) * step(0, .65, y), .05, 1); return R, O, Y, L


def grass_tuft(level): tuft(level, 241, 64, .11, .52, .013, cols(0x5f8434, 0x6d923a, 0x54792f, 0x87994a), lean=.75, sag=.40)
def reeds(level): tuft(level, 251, 120, .55, 1.85, .024, cols(0x7a8a42, 0x8a9448, 0x6b7f3a, 0xa09a58), lean=.28, sag=.16, tip=0xb09a62, sway=.75)


def sea_oats(level):
    """Dune grass: arching blades below, tall straw stems with nodding golden heads."""
    R = rng(261); tuft(level, 262, 60, .20, .72, .012, cols(0x8a9a52, 0x9aa45c, 0x7c8f48, 0xb0a868), lean=.7, sag=.42, tip=0xc8b87c); n = of(level, 13, 9, 6); a = np.arange(n) * 2.39996; Q = R.uniform(1.15, 1.5, n)
    for i in range(n):
        t, P, D, side = arch((math.sin(a[i]) * .1, 0, math.cos(a[i]) * .1), a[i], 1.50 - .20 * (i % 4) / 3, Q[i], 1.05, of(level, 7, 4, 2), 3.2); r = limb(P, .0042 * of(level, 1, 1.6, 2.4), 3, lin(0xc2ad72), 'leaf', sway=.75 * t ** 1.5); r.seed = .9
        k = of(level, 30, 8, 2); s = .70 + .30 * (np.arange(k) + .5) / k; at = lambda A: np.stack([np.interp(s, t, A[:, j]) for j in range(3)], 1); g = of(level, 1, 1.9, 3.6); size = 1 - .55 * np.abs((s - .70) / .30 * 2 - .7); turn = np.where(np.arange(k) % 2, 1, -1)[:, None] * .55
        p = put(KITE, at(P), at(D) * .75 + side * turn - UP * .35 + R.normal(size=(k, 3)) * .15, UP * .4 + yaw_dir(a[i]) + R.normal(size=(k, 3)) * .4, .022 * g * size, .058 * g * size, cols(0xd2b46a, 0xc4a058, 0xdcc282)[np.arange(k) % 3], sway=.72, flex=.12); p.seed = 1.0


def lawn_patch(level):
    """4 x 4 m of cut grass, to lie on the ground where the camera is close."""
    if level == 0: return False
    R = rng(271); n = of(level, 175, 60, 0); w = of(level, .018, .034, 0); tiles = []
    for k in range(4): O = np.stack([R.uniform(0, 1, n), np.full(n, -.03), R.uniform(0, 1, n)], 1); a = R.uniform(0, TAU, n); c = cols(0x4f752f, 0x5b8036, 0x456a2a, 0x74873f)[R.integers(4, size=n)] * R.uniform(.88, 1.12, (n, 1)); tiles.append((O, yaw_dir(a, R.uniform(.75, 1.45, n)), yaw_dir(a + R.uniform(-.8, .8, n), -.4), R.uniform(.085, .15, n), c))
    for i in range(4):
        for j in range(4): O, Y, Z, L, c = tiles[(i * 2 + j * 3 + i * j) % 4]; p = put(SPIKE, O + [i - 2, 0, j - 2], Y, Z, w, L, c, sway=0, flex=.18, shade=(.6, 1.1), tip=mix(c, lin(0xa8b060), .22)); p.N = unit(p.N * .2 + UP); p.seed = np.clip(.45 + 5 * p.V[:, 1], .3, 1)


def flowerbed(level):
    """2 m of planted bed along x: strap leaves at the edges, a mound of flowers that take the copy's tint."""
    R = rng(281); w, d = 2.0, .9; V = np.linspace(-1, 1, of(level, 7, 5, 3)); X = np.array([-1.0, -.86, 0, .86, 1.0]) * w / 2 if level else np.array([-w / 2, w / 2]); p = sheet([[(x, .07 * (1 - v * v) - .05 * (abs(x) > w * .45) - .02, v * d * .40) for x in X] for v in V], lin(0x3f2d1e), 'sand'); p.N = np.tile(UP, (len(p.V), 1)); q = p.V; f = p.F[0]
    if np.cross(q[f[1]] - q[f[0]], q[f[2]] - q[f[0]])[1] < 0: p.F = [f[::-1] for f in p.F]
    n = of(level, 420, 150, 34); g = of(level, 1, 1.8, 3.6); O = np.stack([R.uniform(-w / 2 + .03, w / 2 - .03, n), np.zeros(n), R.uniform(-1, 1, n) * d * .43], 1); e = np.abs(O[:, 2]) / (d / 2); O[:, 1] = .01 + .04 * (1 - e ** 2); a = R.uniform(0, TAU, n); c = cols(0x3f7430, 0x4c8437, 0x5a913e, 0x356629)[R.integers(4, size=n)] * R.uniform(.88, 1.12, (n, 1)); p = put(of(level, STRAP, KITE, KITE), O, yaw_dir(a, R.uniform(.35, 1.25, n)), yaw_dir(a, -.5), .040 * g, .26 * (1 + (g - 1) * .28), c, sag=.25, sway=.08, flex=.2); p.N = unit(p.N * .3 + UP * .8 + p.V * [0, 0, 1.0]); p.seed = np.clip(.38 + 3.2 * p.V[:, 1], .1, 1)
    m = of(level, 120, 84, 34); g = of(level, 1, 1.25, 1.9); O = np.stack([R.uniform(-w / 2 + .06, w / 2 - .06, m), np.zeros(m), R.uniform(-1, 1, m) * d * .38], 1); O[:, 1] = .20 + .08 * (1 - (O[:, 2] / (d / 2)) ** 2) + R.uniform(-.06, .05, m); p = put(of(level, FLOWER, PATCH, PATCH), O, yaw_dir(R.uniform(0, TAU, m)), UP + R.normal(size=(m, 3)) * .40 + O * [0, 0, 1.8], .055 * g, .055 * g, cols(0xffffff, 0xf2ecee, 0xe4dade)[R.integers(3, size=m)], tint=1.0, sway=.2, flex=.03, shade=(.6, 1), fold=0); p.N = unit(p.N * .5 + UP * .6); p.seed = .95
    if level == 2: put(PATCH, O + UP * .008, yaw_dir(O[:, 0] * 9), UP, .011, .011, lin(0xf0c040), sway=.2).seed = 1.0


def planter(level):
    """A round concrete tub: a cordyline in the middle, a ring of flowers (tint), ferns spilling over the edge."""
    R = rng(291); H = .56; prof = [(.36, 0), (.40, .02), (.52, .44), (.56, .45), (.57, .47), (.57, H - .02), (.55, H), (.49, H), (.48, H - .07)] if level == 2 else [(.38, 0), (.53, .45), (.57, H), (.49, H), (.48, H - .07)] if level else [(.38, 0), (.56, H), (.47, H - .05)]; p = lathe(prof, of(level, 28, 12, 7), 'concrete', 0xb9b2a4, axis='y'); p.smooth = 40; q = lathe([(.0001, H - .05), (.485, H - .06)], of(level, 16, 8, 6), 'sand', 0x45301f, axis='y'); L = []
    n = of(level, 40, 26, 14); t = np.arange(n) / (n - 1); a = np.arange(n) * 2.39996; g = of(level, 1, 1.6, 2.7); p = put(of(level, GRASS, STRAP, SPIKE), np.stack([a * 0, H - .05 + .28 * (1 - t), a * 0], 1), yaw_dir(a, 1.45 - 1.05 * t), yaw_dir(a, -.3), .052 * g, .92 * R.uniform(.8, 1.1, n), cols(0x7a2444, 0x8f2f4e, 0x5f2238)[R.integers(3, size=n)], sag=.12 + .30 * t, sway=.1, flex=.35, tip=lin(0xb8506a)); sky(p, (0, .9, 0), (.75, .8, .75), core=.4, own=.5)
    n = of(level, 16, 12, 7)
    for i in range(n): b = i * TAU / n + R.uniform(-.15, .15); L += frond((math.sin(b) * .36, H - .05, math.cos(b) * .36), b, .95, .46 + R.uniform(-.06, .06), 2.1, level, cols(0x5a933a, 0x6aa044, 0x4a8230)[R.integers(3)], width=.085, pairs=(10, 5, 2), bare=.08, lift=.15, hang=.05, dense=.62, stalk=(.004, 0x6a7a3a), ranks=.03, bends=6, forms=(KITE, SPIKE, SPIKE), sweep_=.15, sway=.35, young=0xa4c45a)
    for p in L: sky(p, (0, H - .1, 0), (.75, .5, .75), core=.45, own=.5, under=.8, rim=(.2, .9))
    m = of(level, 44, 26, 12); g = of(level, 1, 1.3, 1.9); b = R.uniform(0, TAU, m); w = .20 + .24 * np.sqrt(R.random(m)); O = np.stack([np.sin(b) * w, H + .12 + .08 * R.random(m) - .10 * (w - .3), np.cos(b) * w], 1); p = put(of(level, FLOWER, PATCH, PATCH), O, yaw_dir(b + 1), UP + yaw_dir(b) * .5 + R.normal(size=(m, 3)) * .25, .045 * g, .045 * g, cols(0xffffff, 0xf0e8ea)[R.integers(2, size=m)], tint=1.0, sway=.2, flex=.03, shade=(.6, 1), fold=0); p.N = unit(p.N * .5 + UP * .6); p.seed = .95
    m = of(level, 90, 26, 8); g = of(level, 1, 1.8, 3.2); b = R.uniform(0, TAU, m); w = .14 + .32 * np.sqrt(R.random(m)); O = np.stack([np.sin(b) * w, np.full(m, H - .05), np.cos(b) * w], 1); p = put(KITE, O, yaw_dir(b, R.uniform(.6, 1.3, m)), yaw_dir(b, -.5), .06 * g, .17 * (1 + (g - 1) * .3), cols(0x3f7430, 0x4c8437, 0x356629)[R.integers(3, size=m)], sway=.1, flex=.1); p.N = unit(p.N * .3 + UP); p.seed = np.clip(.35 + 3 * (p.V[:, 1] - H + .05), .1, 1)


def swatches(level):
    """Not a plant: a plate of every kind of surface, for tuning the shader. Built only with --only swatches."""
    if level < 2: return False
    cols = dict(plaster=0xf2c6c4, paint=0x2f7f8f, concrete=0xb9b4aa, stone=0xd9cfc0, brick=0xa5553d, wood=0x9a6a3c, metal=0xb8bcc2, chrome=0xe6e8ea, room=0x10181c, glass=0x33454c, fabric=0x2aa6a0, leaf=0x4d7a2a, bark=0x8a7458, tiles=0xc4643c, neon=0xff2f92, lamp=0xffd9a0, sign=0x38c6d8, skin=0xb98462, rubber=0x1a1b1e, grass=0x5f8a35, sand=0xe6cfa4, asphalt=0x55565a, pool=0x2fb7c4, deck=0x9c7a55)
    for i, (k, c) in enumerate(cols.items()):
        x, y = (i % 8) * 1.7 - 5.95, 3.4 - (i // 8) * 1.65; p = box((x, y + .7, 0), (1.5, 1.5, .3), k, c, r=.04)
        if k == 'room': Part.all.remove(p); window(1.5, 1.5, Matrix.Translation((x, y - .05, .12)), uv=(0, 0, 1, 1), seed=.3)
        s = lathe([(0.0001, -.26)] + [(math.sin(a) * .26, -math.cos(a) * .26) for a in np.linspace(.15, PI - .15, 14)] + [(0.0001, .26)], 24, k if k != 'room' else 'glass', c, Matrix.Translation((x + .35, y + .33, .42)), axis='y'); s.smooth = 180


# ------------------------------------------------------------------------------------------------ the file

_bake, _pack = mapkit.bake, mapkit.pack

def bake(m, reach, ground=True, samples=48):
    """Wood, tubs and soil get the baked shade. Leaves bring their own from sky(), in the seed (only rooms use that number)."""
    leaf = m['kind'] == KINDS['leaf']; m['C'] = np.where((leaf & (m['tint'] == 0))[:, None], calm(m['C']), m['C']); mine = m['seed'] > 0; a = np.where(mine, m['seed'], _bake(m, reach, ground, samples)); m['seed'] = np.zeros(len(a)); return a


def pack(name, level, m, ao, both):
    """The same file as mapkit's, rounded so that it zips to a third: 1 to 5 mm, and normals, sway and colour in coarser steps."""
    srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055); two, steps = mapkit._two, mapkit._steps
    u, first = np.unique(m['F'].ravel(), return_index=True); u = u[np.argsort(first)]; back = np.zeros(len(m['P']), int); back[u] = np.arange(len(u)); F = back[m['F']]; P, N, UV = m['P'][u], m['N'][u], m['UV'][u]
    tall = np.ptp(P[:, 1]); grid = .005 if tall > 4.5 else .002 if tall > 1.2 else .001; lo = np.floor(P.min(0) / grid) * grid; q = np.round((P - lo) / grid).astype(np.int64); hi = lo + 65535 * grid
    n = N / np.abs(N).sum(1)[:, None]; o = n[:, :2].copy(); neg = n[:, 2] < 0; sg = np.where(n[:, :2] >= 0, 1, -1); o[neg] = ((1 - np.abs(n[:, 1::-1])) * sg)[neg]; b = np.where(m['kind'][u] == KINDS['leaf'], 32, 64)[:, None]; o = (np.clip(np.round(o * b), 1 - b, b - 1) * (32768 // b)).astype(np.int64)
    has = bool(np.abs(UV).max() > 0); ul = np.floor(UV.min(0)); uh = ul + 65535 / 50; t = np.round((UV - ul) * 50).astype(np.int64); by = lambda a, k=255: np.clip(np.round(np.round(a * k) * 255 / k), 0, 255).astype(np.uint8); col = by(srgb(m['C'][u]), 63)
    raw = b''.join(two(steps(q)[:, i]) for i in range(3)) + b''.join(two(steps(o)[:, i]) for i in range(2)) + (b''.join(two(steps(t)[:, i]) for i in range(2)) if has else b'')
    raw += b''.join(col[:, i].tobytes() for i in range(3)) + m['kind'][u].astype(np.uint8).tobytes() + b''.join(by(x[u], k).tobytes() for x, k in ((ao, 25.5), (m['tint'], 255), (m['sway'], 25.5), (m['seed'], 255)))
    f = np.diff(F.ravel().astype(np.int64), prepend=0); z = (np.abs(f) * 2 - (f < 0)).astype(np.uint32); raw += b''.join(((z >> (8 * i)) & 255).astype(np.uint8).tobytes() for i in range(3)); mapkit.BLOB.append(raw); mapkit.SIZES = getattr(mapkit, 'SIZES', {}); mapkit.SIZES.setdefault(name, []).append(len(gzip.compress(raw, 9)) // 1024)
    r = lambda a: [round(float(x), 5) for x in a]; mapkit.HEAD['mesh'].append(dict(name=name, level=level, n=len(u), i=int(F.size), lo=r(lo), hi=r(hi), uv=r([*ul, *uh]) if has else 0, both=int(both)))


mapkit.bake, mapkit.pack = bake, pack
MODELS = dict(royal=royal, coconut=coconut, fan_palm=fan_palm, sabal=sabal, date_palm=date_palm, banana=banana, oak=oak, banyan=banyan, almond=almond, poinciana=poinciana, sea_grape=sea_grape, hedge=hedge, hedge_low=hedge_low, bush=bush,
              bush_flower=bush_flower, hibiscus=hibiscus, bougainvillea=bougainvillea, fern=fern, philodendron=philodendron, agave=agave, croton=croton, grass_tuft=grass_tuft, sea_oats=sea_oats, reeds=reeds, mangrove=mangrove, cypress=cypress, pine=pine,
              flowerbed=flowerbed, planter=planter, lawn_patch=lawn_patch)
if 'swatches' in sys.argv: MODELS['swatches'] = swatches
if __name__ == '__main__':
    export(MODELS, leaves=set(MODELS)); say('KB:', *(k + ' ' + '+'.join(map(str, v)) for k, v in mapkit.SIZES.items()))
