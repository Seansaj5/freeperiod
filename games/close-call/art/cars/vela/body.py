"""The Vela LM's outside: an endurance racer with number plates. forms.py has its three bodies (the narrow hull with the canopy, the side pod with the
rear fender, the front fender that stands by itself); here they are cut, glazed, lined and joined by the carbon floor.
Skins: s is the side pod and tail (front.py, rear.py and engine.py fit their pieces to it); s.hull and s.wing are the two others; c is the canopy, cut out of the hull."""
from cars.vela.forms import *
from kit import parts as K

DARK, JET, CARB = 0x0c0d10, 0x08090b, 0xffffff
LMSHELL = dict(group='shell')


def at(f, i, j):
    """The point at row i, line j (fractions allowed) of a Form's grid."""
    def col(k):
        a = int(min(max(math.floor(i), 0), f.n - 2)); t = i - a; q = lambda r: f.G[min(max(r, 0), f.n - 1), k]; p0, p1, p2, p3 = q(a - 1), q(a), q(a + 1), q(a + 2)
        return .5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3)
    b = int(min(math.floor(j), f.m - 2)); return Vector(col(b) * (1 - (j - b)) + col(b + 1) * (j - b))


def way(f, pts, k=6): return [at(f, a, b) for a, b in spline(pts, k)]


# ---------------------------------------------------------------- the three skins, and the canopy as a fourth

def skin(level):
    s = FLANKF.skin(level); s.hull, s.wing = HULLF.skin(level), WINGF.skin(level); s.kc = Cuts(s.hull); return s


def canopy(level): return None


def cap_outline():
    """What belongs to the canopy, seen from the side: from the foot of the windscreen along the belt to a slanted line behind the seats."""
    foot = [at(HULLF, COWL + .04, j) for j in np.linspace(0, 4, 12)]; belt = [at(HULLF, i, 4) + Vector((0, .010, 0)) for i in np.linspace(COWL + .25, 18.35, 24)]
    L = [SV.uv(p) for p in foot + belt]; z, y = L[-1]; return L + [(z - .035, y + .030), (z - .27, 1.12), (z - .30, 1.35), (1.5, 1.35), (1.5, L[0][1])]


def glasshouse(s):
    """The canopy: cut out of the hull, a wrap-round windscreen, a side window in a door that opens upwards; what is left is bare carbon."""
    L = cap_outline(); got = s.kc.take(L, SV, facing=-2, where=lambda q: q.z < 1.2, r=.0022, d=.014, name='hullseam'); c = loose(got, s.hull); g = Cuts(c); H = HULLF
    B = Board((0, -.80, -.60))
    foot, post, head = [at(H, 9.42 + .10 * (j / 3.3) ** 2, j) for j in np.linspace(0, 3.30, 12)], way(H, [(9.75, 3.42), (10.6, 3.34), (11.6, 3.02), (12.6, 2.56), (13.5, 2.12), (14.2, 1.80)]), [at(H, 14.25 + .10 * (1 - j / 1.7), j) for j in np.linspace(1.70, 0, 9)]
    A, P_ = meet(flat(B, foot), flat(B, post)); P_, T = meet(P_, flat(B, head)); A[0][0] = T[-1][0] = -.05; pane(c, g, dense(fillet([A, P_, T], (.030, .055)), .02, True), B, tint=0x434b55, frit=(.022, .034))
    # the side window: a slim leaf, with a sliding pane in it
    W = on(SV, way(H, [(11.15, 3.78), (13.5, 3.80), (16, 3.80), (17.9, 3.78)], 5) + way(H, [(18.05, 3.2), (17.75, 2.42)], 2) + way(H, [(17.4, 2.30), (15.6, 2.22), (13.9, 2.30), (12.9, 2.72), (11.9, 3.26)], 4), 0); W = rounded(W, .010, 3)
    sidewindows(c, g, dense(W, .02, True), [('fixed', None)], tint=0x3d454e)
    # the door: along the windscreen's post, over the edge of the roof, down behind the side window
    D = way(H, [(10.55, 4.0), (10.95, 3.66), (11.75, 3.18), (12.75, 2.66), (13.6, 2.18), (14.2, 1.72), (14.9, 1.42)], 6) + way(H, [(15.8, 1.36), (17.0, 1.46), (17.9, 1.80), (18.45, 2.5), (18.40, 3.3), (18.25, 4.0)], 6)[0:]
    slit(g, D, group='shell', slot='carbon', col=CARB); g.fold(); return c


# ---------------------------------------------------------------- carbon below

def flat_plate(out, y0, y1, slot='carbon', col=CARB, name='floor', edge=.004, under_=True):
    """A flat piece of floor: outline [(x, z), ...], from y0 up to y1, its edge a dark lacquered band."""
    L = np.array(out, float); a = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(L, np.roll(L, -1, 0))); L = L if a > 0 else L[::-1]; n = len(L)
    I = grow(L, -edge); Part([(x, y1, z) for x, z in I], [tuple(range(n))[::-1]], slot, col, name=name, N=np.tile((0., 1, 0), (n, 1)))
    if under_: Part([(x, y0, z) for x, z in grow(L, -edge)], [tuple(range(n))], 'trim', 0x0a0b0d, name=name)
    rows = [[(x, y, z) for x, z in grow(L, -d)] for d, y in ((edge, y1), (edge * .3, y1 - .0006), (0, y1 - edge * .7), (0, y0 + edge * .7), (edge, y0))]; R = np.array(rows); R = np.concatenate([R, R[:, :1]], 1); mid = np.append(L.mean(0), 0)
    q = grid(R, 'gloss', DARK, name=name, smooth=50); return turned(q, lambda p: (p[0] - mid[0], (p[1] - (y0 + y1) / 2) * 30, p[2] - mid[1]))


F0, F1 = S.CLEAR + .002, S.CLEAR + .015     # the floor: its underside and its top


def wheel_gap(z, r, y): return math.sqrt(max(0, r * r - (S.WR - y) ** 2))


def floor(s):
    """One carbon floor from the splitter to the diffuser: it holds the three bodies together and can be seen between them."""
    a = S.AXF; g = wheel_gap(a, S.ARCH + .004, F1); r = S.AXR + wheel_gap(S.AXR, S.ARCH + .004, F1); n = S.pick(3, 6, 14)
    front = spline([(0, 2.384), (.20, 2.384), (.42, 2.374), (.66, 2.368), (.86, 2.352), (.945, 2.318), (.985, 2.25), (1.000, 2.15)], n).tolist(); front[0][0] = 0
    L = front + [(1.004, a + g), (.655, a + g + .006)] + spline([(.640, a + .20), (.630, a), (.640, a - .20)], n).tolist() + [(.655, a - g - .004), (.990, a - g - .004), (1.012, a - g - .05)] + spline([(1.014, .70), (1.006, .30), (1.004, -.10), (1.008, -.50), (1.014, -.80)], n).tolist() + [(1.010, r + .004), (.630, r), (.62, -1.22), (0, -1.22)]
    flat_plate(L, F0, F1, 'trim', 0x1b1d21, name='floor')   # satin: lacquered it would mirror the houses like a window
    # its outer edge turns up into a low fin before the rear wheel, on a row of small feet
    o = [(.62, .098), (.60, .112), (.10, .114), (-.36, .124), (-.60, .176), (-.74, .206), (r - .012, .212), (r + .010, .196), (r + .010, .096)]
    K.endplate(1.0040, [(z, y) for z, y in o], [.004, .02, .3, .3, .10, .05, .012, .012, .002], .0055, 'carbon', CARB)
    if S.LEVEL:
        for z in np.linspace(.50, -.80, 8): box((.982, F1 + .010, z), (.040, .0035, .018), 'gloss', DARK, r=.001, seg=1, name='floor'); (K.hexbolt(frame((.972, F1 + .0116, z), (1, 0, 0), (0, 0, -1)), .0042, .0032) if S.LEVEL == 2 else None)


def vane(path, y0, y1, thick=.005, slot='carbon', col=CARB, lean=0.0, name='vanes'):
    """An upright blade: path [(x, z), ...] from its front edge back; y0, y1: heights (numbers, or one per point of the path)."""
    P_ = spline(path, S.pick(2, 5, 12)); n = len(P_); t = np.gradient(P_, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; N = np.stack([t[:, 1], -t[:, 0]], 1); u = np.linspace(0, 1, n); v = lambda q: np.interp(u, np.linspace(0, 1, np.size(q)), np.atleast_1d(q)) if np.size(q) > 1 else np.full(n, float(np.atleast_1d(q)[0]))
    a, b = v(y0), v(y1); w = thick / 2 * np.minimum(1, np.minimum(u, 1 - u) / .06 + .15); G = []
    for i in range(n):
        o = lambda k, y: (P_[i][0] + N[i][0] * w[i] * k + lean * (y - a[i]), y, P_[i][1] + N[i][1] * w[i] * k)
        G.append([o(-1, a[i]), o(-1, b[i] - .0015), o(-.4, b[i]), o(.4, b[i]), o(1, b[i] - .0015), o(1, a[i])])
    return outward(grid(np.array(G), slot, col, wrap=True, name=name, smooth=40))


def channel(s):
    """The open channel behind the front wheel: two blades that turn its air outwards over the floor."""
    vane([(.742, 1.000), (.752, .900), (.800, .790), (.872, .705)], F1 - .002, [.30, .36, .34, .24]); vane([(.838, .972), (.850, .900), (.890, .810), (.950, .730)], F1 - .002, [.22, .28, .27, .19]); vane([(.922, .952), (.934, .890), (.970, .815), (1.000, .765)], F1 - .002, [.15, .20, .19, .14])
    if S.LEVEL: tube([(.752, .315, .905), (.848, .245, .900), (.932, .175, .892)], .0035, 'metal', 0x8d939c, n=S.pick(4, 6, 12), name='vanes')


# ---------------------------------------------------------------- the front fender

def wing_edge(loop, w, closed):
    """The fender's edge: rolled inwards round the wheel; along the thin tail the roll turns under it instead, so that the tail ends in a clean blade."""
    Q = straighten(loop, closed=closed); n = len(Q); R = []; NO = []
    for p in Q:   # over the wheel the skin has little height to turn in: whatever it does there, the roll goes straight in under it
        no = w.normal(p); side_ = 1 if p.x > .9 else -1 if p.x < .76 else 0; NO.append(Vector((.94 * side_, -.34, 0)) if side_ and p.z > 1.02 and p.y > .6 and no.x * side_ < .75 else no)
    for _ in range(3): NO = [(NO[i - 1] + NO[i] * 2 + NO[(i + 1) % n]).normalized() if closed or 0 < i < n - 1 else NO[i] for i in range(n)]
    for i, p in enumerate(Q):
        t = (Q[(i + 1) % n] - Q[i - 1]).normalized(); no = NO[i]; out = t.cross(no).normalized(); k = float(ease((1.02 - p.z) / .16)) * (p.y > .5); mid = Vector((.885 - p.x, 0, max(0, .62 - p.z) * .9)); mid = mid.normalized() if mid.length > 1e-6 else -no
        a = (-no).lerp(out * .35 + mid, k).normalized(); r = .0022 * (1 - k) + .0010 * k; d = .020 * (1 - k) + .013 * k; R.append([p[:], (p + out * r * .7 - no * r * .3)[:], (p + out * r + a * r)[:], (p + out * r * (1 - k) + a * d)[:]])
    G = np.array(R).transpose(1, 0, 2); G = np.concatenate([G, G[:, :1]], 1) if closed else G; q = grid(G, 'paint', P, name='wingedge', smooth=50); f = q.F[len(q.F) // 8]; c = q.V[list(f)]; m = Vector(np.cross(c[1] - c[0], c[2] - c[0])); o = Vector(c.mean(0)); turned(q, lambda v: _away(v, w))


def _away(v, w): p = w.near(Vector(v)); return tuple((Vector(v) - p) + w.normal(p) * .004)


def fender(s):
    """Rolled edges, the wheel house inside, and the underside of its tail."""
    w = s.wing; k = Cuts(w)
    for loop, closed in w.rims(): wing_edge(loop, w, closed)
    # the wheel house and, further back, the tail's underside: a sheet from edge to edge
    f = WINGF; m = f.n; i0, i1, u0, u1 = 7.35, 11.85, .075, .70   # the hole in it under the louvres, a little larger than theirs
    R = np.unique(np.r_[np.linspace(0, m - 1, S.pick(20, 44, 150)), i0, i1, 12.0]); X = np.unique(np.r_[np.linspace(0, 1, S.pick(3, 5, 14)), u0, u1]); rows = []; hub = np.array([0, S.WR, S.AXF])
    for i in R:
        a, b = at(f, i, 0), at(f, i, 8); tail = float(ease((i - 11.6) / 1.2)); row = []
        for u in X:
            p = a.lerp(b, .012 / (b - a).length + u * (1 - .024 / (b - a).length)); d = Vector((0, p.y - hub[1], p.z - hub[2])).normalized(); up = Vector((0, 1, 0)); rib = .003 * (abs(((i * 3.2) % 1) - .5) < .22) * (S.LEVEL == 2) * (1 - tail)
            row.append((p + (d * (.0035 + .012 * math.sin(PI * u) + rib)).lerp(up * (.004 + .010 * math.sin(PI * u)), tail))[:])
        rows.append(row)
    Y = np.array(rows); r0, r1, r2 = (int(np.argmin(abs(R - q))) for q in (i0, i1, 12.0)); c0, c1 = (int(np.argmin(abs(X - q))) for q in (u0, u1)); mid = np.array([.85, S.WR, S.AXF]); down = lambda p: mid - p
    for q in (Y[:r0 + 1], Y[r0:r1 + 1, :c0 + 1], Y[r0:r1 + 1, c1:], Y[r1:r2 + 1]): turned(grid(q, 'trim', 0x0c0d10, name='liner', smooth=50), down)
    turned(grid(Y[r2:], 'carbon', CARB, name='liner', smooth=50), (0, -1, 0))
    W = np.concatenate([Y[r0, c0:c1], Y[r0:r1, c1], Y[r1, c1:c0:-1], Y[r1:r0:-1, c0]]); W = np.concatenate([W, W[:1]]); c = W.mean(0); turned(grid(np.stack([W, W + [0, .016, 0]]), 'trim', 0x0c0d10, name='liner', smooth=50), lambda p: c - p)   # and a wall up to them


def rear_arch(s, k):
    A = arcs(S.AXR, n=S.pick(32, 64, 96)); k.take(A + [(A[-1][0], .02), (A[0][0], .02)], SV, where=lambda q: q.x > .6, facing=-2, r=.0022, d=.034, slot='paint', col=P, wall='paint', wallcol=P, inward=(-1, 0, 0), name='archlip')


# ---------------------------------------------------------------- roof: the snorkel and the fin

SNORKEL = [  # z, half width, height of its foot under the roof's line, height of its top over the road, how square
    (.150, .150, 1.098, 1.226, 2.7), (.120, .156, 1.098, 1.232, 2.7), (.02, .158, 1.105, 1.240, 2.6), (-.14, .150, 1.112, 1.243, 2.5), (-.32, .130, 1.10, 1.238, 2.4), (-.50, .104, 1.07, 1.226, 2.3), (-.70, .074, 1.02, 1.210, 2.2), (-.92, .046, .95, 1.192, 2.1), (-1.14, .020, .88, 1.172, 2.0), (-1.30, .0062, .82, 1.156, 2.0)]


def snorkel(s):
    """The air scoop on the roof: a hard-edged mouth with a filter in it, running out into the fin."""
    q = np.array(SNORKEL); zs = np.linspace(q[0][0], q[-1][0], S.pick(14, 30, 110)); v = [curve([(a[0], a[k]) for a in q])(zs) for k in range(1, 5)]; m = S.pick(9, 17, 57); A = np.linspace(0, PI, m)
    def ring(i, g=1.0, dz=0.0):
        w, lo, hi, e = v[0][i] * g, v[1][i], v[2][i], v[3][i]; h = (hi - lo) * g; lean = lambda y: .34 * (y - lo)   # the mouth leans back at the foot
        return [(w * np.sign(math.cos(a)) * abs(math.cos(a)) ** (2 / e), lo + h * math.sin(a) ** (2 / e) * 1.0 + (hi - lo) * (1 - g) * .5 * 0, zs[i] + dz + lean(lo + h * math.sin(a) ** (2 / e)) * float(ease(1 - i / (len(zs) * .35)))) for a in A]
    turned(grid(np.array([ring(i) for i in range(len(zs))]), 'paint', P, name='snorkel', group='shell', smooth=60), lambda p: (p[0], p[1] - 1.08, 0))
    # the lip: rolled round into the duct
    lipr = [ring(0), ring(0, 1.0, .006), ring(0, .985, .0095), ring(0, .955, .0095), ring(0, .925, .003), ring(0, .90, -.02), ring(0, .86, -.16)]
    turned(grid(np.array(lipr[:4]), 'gloss', DARK, name='snorkel', group='shell', smooth=60), (0, .2, 1)); turned(grid(np.array(lipr[3:]), 'trim', 0x101114, name='snorkel', group='shell', smooth=60), lambda p: (-p[0], 1.1 - p[1], .02))
    I = ring(0, .90, -.030); x1 = max(p[0] for p in I); y0, y1 = I[0][1], max(p[1] for p in I); o = [(p[0], p[1]) for p in I]; M = frame((0, 0, float(np.mean([p[2] for p in I]))), (-1, 0, 0), (0, 1, 0)); L = [(-x, y) for x, y in o]
    Part([(x, y, z - .10) for x, y, z in I], [tuple(range(len(I)))], 'trim', 0x050506, name='snorkel', group='shell')
    if S.LEVEL: K.honey(K.Flat(frame((0, 0, I[0][2] - .012), (1, 0, 0), (0, 1, 0))), K.ccw(np.array(o)), .017, .015, 0, .010, .0012, 'hexup', 0x1b1d22, name='snorkel')
    for x in (-.052, .052):  # two uprights in the mouth
        if S.LEVEL: h = v[2][0]; plate(rounded([(0, 1.095), (.09, 1.095), (.075, h - .008), (.022, h - .008)], .004, 2), .0045, 'carbon', CARB, frame((x - .0022, 0, zs[0] + .008), (0, 0, -1), (0, 1, 0)), name='snorkel', group='shell')


FIN = [(-.62, 1.02), (-.74, 1.200), (-1.20, 1.166), (-1.70, 1.132), (-2.010, 1.108), (-2.055, 1.055), (-2.110, .930), (-2.195, .835), (-2.310, .800), (-2.310, .740), (-1.60, .770), (-1.10, .90)]


def snap(s):
    """Where the shut lines of the big body panels run, and their quarter-turn fasteners."""
    k = s.fc; F = FLANKF
    slit(k, way(F, [(8.75, j) for j in (2.35, 3, 4, 4.6, 5, 5.5, 6, 7, 8, 8.9)], 5)); slit(k, way(F, [(3.35, j) for j in (2.35, 3, 4, 4.6, 5, 5.5, 6, 7, 8, 8.9)], 5))
    h = s.kc; slit(h, way(HULLF, [(4.30, j) for j in (0.0, 1, 2, 2.6, 3, 4, 5, 5.9)], 5))


def fasteners(s):
    from cars.vela.engine import dzus
    for f, k, rows in ((FLANKF, s, [(8.98, j) for j in (2.7, 3.5, 4.3, 5.6, 6.5, 7.5, 8.4)] + [(8.52, j) for j in (2.9, 4.3, 5.6, 7.0, 8.4)] + [(3.55, j) for j in (2.8, 4.2, 5.6, 7.0, 8.4)]), (HULLF, s.hull, [(4.48, j) for j in (.55, 1.55, 3.2, 4.4)] + [(4.12, j) for j in (.55, 1.55, 3.2, 4.4)])):
        for i, j in rows: p = k.near(at(f, i, j)); dzus(stand(p, k.normal(p), .0003), .0082)


def intake(s):
    """The mouth of the side pod, behind the front wheel: a water cooler stands in it. (In the shell: from the seat one would see it through the pod's skin.)"""
    with gather() as g: intake_(s)
    g.set(group='shell')


def fence(s):
    """A low strake on the pod beside the canopy: it keeps the wheel's dirty air off the engine deck."""
    vane([(.688, .705), (.694, .600), (.700, .440), (.700, .300), (.696, .225)], [.585, .640, .672, .688, .694], [.700, .752, .758, .748, .712], .0055, 'paint', P, name='fence')


def housewall(s):
    """A plain dark plate behind the rear wheel house's inner wall: over the tyre one looks in through a slit, and nothing may shine through there."""
    x = S.XWR - S.TYRER / 2 - .074; A = np.radians(np.linspace(8, 172, S.pick(9, 17, 41))); G = np.array([[(x, S.WR + r * math.sin(a), S.AXR + r * math.cos(a)) for a in A] for r in (.250, .330, .4035)]); turned(grid(G, 'trim', 0x090a0c, name='liner', smooth=30), (1, 0, 0))


def intake_(s):
    T = K.Cast(s, (0, 0, -1), (1, 0, 0), (0, 1, 0), .64, .96, .18, .66); T.crosses = False; D = K.Shape([(.684, .306), (.782, .300), (.838, .392), (.888, .500), (.880, .566), (.690, .590)], [.018, .020, .10, .06, .026, .018])
    K.rolledcut(s, T, D); h = K.rolled(T, D, roll=(.009,) * 3, sink=.010, throat=.040, taper=.004, rim=.005, rimslot='carbon', rimcol=CARB, deep=.050, name='intake edge'); K.duct(T, h, -.070, -.15, .030)
    if S.LEVEL: K.honey(T, h, .0190, .0140, -.050, .012, .0012, 'hexup', 0x1b1d22)


def outlet(s):
    """Where the coolers' air leaves again: a slanted opening before the rear wheel with five carbon blades."""
    side_vent(s, rounded([(-.368, .352), (-.590, .370), (-.560, .600), (-.338, .585)], .020, 5), 5, .050, 'carbon', CARB, frame_=('gloss', DARK), lean=.55)


def hanger(s):
    """What the front wishbones and dampers hang on: fairings that grow out of the hull."""
    h = s.hull; m = S.pick(4, 8, 20)
    def arm(p, w0, w1, h0, h1, deep=.09):
        p = Vector(p); a = Vector((p.x - deep, p.y + .004, p.z)); rows = []
        for t in np.linspace(0, 1, S.pick(2, 4, 10)): c = p.lerp(a, t); w, y = w0 + (w1 - w0) * t * t, h0 + (h1 - h0) * t * t; rows.append([(c.x, c.y + y * math.sin(q), c.z + w * math.cos(q)) for q in np.linspace(0, TAU, m, endpoint=False)])
        outward(grid(np.array(rows), 'gloss', 0x14161a, wrap=True, name='hangers', smooth=60)); lathe([(.0135, -.010), (.0145, 0), (.0135, .010), (0, .010)], S.pick(5, 10, 24), 'metal', 0x6f747d, frame(p + Vector((.004, 0, 0)), (0, 0, 1), (0, 1, 0)), name='hangers')
    z = S.AXF
    for g in (-1, 1): arm((.514, .526, z + g * .084), .013, .030, .010, .020, .20 if g < 0 else .24); arm((.514, .216, z + g * .118), .016, .034, .011, .020, .12)
    if S.LEVEL: arm((.514, .318, z - .094), .010, .024, .010, .018, .12); q = plate(ccw_([(-z - .030, .455), (-z + .050, .455), (-z + .026, .600), (-z - .006, .602)]), .010, 'gloss', 0x14161a, frame((.500, 0, 0), (0, 0, -1), (0, 1, 0)), r=S.pick(0, .001, .002), seg=1, name='hangers'); q.V[:, 0] -= (.602 - q.V[:, 1]) * .75


def ccw_(o): return K.ccw(np.array(o, float))


# ---------------------------------------------------------------- writing on the skin

def cutup(q, step):
    """Cut a flat piece into small cells, so that it can follow a curved surface."""
    bm = bmesh.new(); V = [bm.verts.new(v) for v in q.V]
    for f in q.F:
        if len(set(f)) > 2:
            try: bm.faces.new([V[i] for i in f])
            except ValueError: pass
    for a in (0, 1):
        for c in np.arange(math.floor(q.V[:, a].min() / step) + 1, q.V[:, a].max() / step) * step: bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), dist=1e-6, plane_co=(c, 0, 0) if a == 0 else (0, c, 0), plane_no=(1, 0, 0) if a == 0 else (0, 1, 0))
    bm.verts.index_update(); col = q.C[0].copy(); q.V = np.array([v.co[:] for v in bm.verts]); q.F = [tuple(v.index for v in f.verts) for f in bm.faces]; q.C = np.tile(col, (len(q.V), 1)); q.N = None; bm.free(); return q


def onskin(q, k, M, lift=.0003):
    """Lay a flat piece drawn on the board M on the left half's skin k, or on its mirror image."""
    n = Vector((M[0][2], M[1][2], M[2][2]))
    for i, v in enumerate(q.V):
        o = M @ Vector((v[0], v[1], 0)); sg = -1 if o.x < 0 else 1; o.x = abs(o.x); d = Vector((n.x * sg, n.y, n.z)); h = k.hit(o + d * .30, -d) or k.near(o); a = h + k.normal(h) * (v[2] + lift); q.V[i] = (sg * a.x, a.y, a.z)
    return q


def decal(k, M, txt, size, col=0x0c0d10, slot='gloss', x=0.0, y=0.0, lift=.0003, **kw):
    q = K.word(txt, size, .0002, slot, col, None, name='decals', res=S.pick(1, 2, 6), **kw); q.V = q.V + [x, y, 0]; return onskin(cutup(q, S.pick(.20, .070, .016)), k, M, lift)


def fields(s):
    """Fields of another colour, cut out of the skin itself: the number's white board, the class strip, and everything that is bare carbon low down."""
    n = S.pick(1, 3, 7); out = lambda q: q.x > .6
    for L, slot, col in ((rounded([(-.145, .345), (.295, .345), (.295, .595), (-.145, .595)], .016, n), 'gloss', 0xf2f4f6), (rounded([(-.268, .345), (-.196, .345), (-.196, .595), (-.268, .595)], .008, n), 'gloss', 0x0c0d10)): lighten(s.patch(s.cut(dense(L, .03, True), SV, where=out, facing=.05), slot, col, .0, name='decals'), S.pick(.4, .5, 1))
    low = [(.90, .294), (.55, .268), (.10, .262), (-.40, .272), (-.80, .300), (-1.20, .33), (-1.20, .05), (.90, .05)]; lighten(s.patch(s.cut(dense(spline(low[:6], n + 1).tolist() + low[6:], .05, True), SV, where=lambda q: q.x > .4, facing=-2), 'carbon', CARB, .0, name='low'), S.pick(.3, .35, 1))
    back = [(-1.60, .300), (-1.95, .345), (-2.30, .392), (-2.60, .40), (-2.60, .05), (-1.60, .05)]; lighten(s.patch(s.cut(dense(back, .05, True), SV, where=lambda q: q.x > .4, facing=-2), 'carbon', CARB, .0, name='low'), S.pick(.3, .35, 1))
    keel = [(2.45, .200), (2.10, .206), (1.70, .226), (1.30, .272), (1.02, .350), (.84, .440), (.70, .570), (.60, .69)]; h = s.hull; lighten(h.patch(h.cut(dense(spline(keel, n + 1).tolist() + [(-.6, .69), (-.6, .0), (2.45, .0)], .05, True), SV, where=lambda q: q.y < .72, facing=-2), 'carbon', CARB, .0, name='low'), S.pick(.3, .35, 1))
    stripe = [(-.02, 2.300), (.038, 2.300), (.052, 2.240), (.090, 1.980), (.132, 1.640), (.172, 1.330), (.206, 1.080), (-.02, 1.080)]; lighten(h.patch(h.cut(dense(rounded(stripe, [.0, .016, .05, .2, .2, .2, 0, 0], n), .04, True), TV, where=lambda q: q.y > .27, facing=.05), 'carbon', CARB, .0, name='stripe'), S.pick(.3, .4, 1))   # bare carbon from the badge to the windscreen
    h.cut(dense([(-1.95, .0), (-1.95, .735), (-2.13, .742), (-2.40, .752), (-2.40, .0)], .04, True), SV, where=lambda q: q.z < -1.9, facing=-2)   # the spine ends under the deck: nothing of it may hang in the open tail


def patch_(k, M, L, col, slot='gloss', lift=.0002):
    """A sticker of any outline."""
    L = K.ccw(np.array(L, float)); n = len(L); q = Part([(x, y, 0) for x, y in L], [tuple(range(n))], slot, col, name='decals'); return onskin(cutup(q, S.pick(.12, .045, .016)), k, M, lift)


def livery(s):
    """Numbers in white fields on both pods, the class, warnings, arrows. All of it invented."""
    for sg in (1, -1):
        L = lambda z, y: frame((sg * .9, y, z), (0, 0, -sg), (0, 1, 0)); f = -sg   # x runs to the right for whoever looks at this side; f turns 'backwards' into it
        decal(s, L(.075, .470), '38', .205, bold=.030, space=.96, lift=.0004)
        if S.LEVEL: q = K.word('LM', .058, .0002, 'gloss', 0xf2f4f6, None, name='decals', bold=.02, res=S.pick(1, 2, 6)); q.V = np.stack([-q.V[:, 1], q.V[:, 0], q.V[:, 2]], 1); onskin(cutup(q, S.pick(.2, .045, .016)), s, L(-.232, .470), .0004)
        if S.LEVEL:
            decal(s, L(.500, .505), 'VELA', .040, 0x0c0d10, shear=.18, bold=.01, space=1.1); decal(s, L(-1.900, .715), 'VELA ENDURANCE', .030, 0x0c0d10, shear=.18, space=1.12)
            M = L(-.700, .330); patch_(s, M, [(-.016, .014), (.016, .014), (0, -.016)], 0xe8b21a); decal(s, M, 'JACK', .012, 0x0c0d10, y=-.030, space=1.1)
            M = L(-1.02, .800); decal(s, M, '98 RON', .016, 0x0c0d10, space=1.1)


def small(s):
    """The wiper, aerials, a coupling for the refuelling hose."""
    H = HULLF.skin(1); A = [Vector(p) for p in (at(HULLF, 9.80, 0), at(HULLF, 9.80, 1))]
    def g(x, z, h): p = H.hit((abs(x), 3, z), (0, -1, 0)); q = p + H.normal(p) * h; return Vector((math.copysign(q.x, x) if x else 0, q.y, q.z))
    z0 = at(HULLF, 9.02, 0).z; kw = dict(group='shell', name='wipers'); hub = g(0, z0, 0); no = Vector((0, H.normal(hub).y, H.normal(hub).z)).normalized(); lathe([(.021, -.006), (.021, .006), (.017, .012), (0, .013)], S.pick(8, 16, 40), 'gloss', 0x101114, stand(hub, no), **kw)
    z1 = z0 - .105; arm = [hub + no * .010, g(.05, z0 - .03, .022), g(.14, z0 - .075, .024), g(.20, z1, .018)]; sweep([p[:] for p in spline(arm, S.pick(2, 5, 12))], rounded([(-.0085, -.0028), (.0085, -.0028), (.0070, .0030), (-.0070, .0030)], .0014, S.pick(1, 1, 3)), 'gloss', 0x101114, up=(0, 1, .4), **kw)
    X = np.linspace(-.12, .46, S.pick(6, 16, 50)); y = lambda x: z1 - .010 + .0 * x - .23 * max(0, abs(x) - .10) ** 1.6
    for h, prof, slot, c in ((.0110, [(-.0060, -.0030), (.0060, -.0030), (.0012, .0052), (-.0012, .0052)], 'trim', 0x0c0d10), (.0042, [(-.0012, -.0038), (.0012, -.0038), (.0030, .0030), (-.0030, .0030)], 'soft', 0x08090a)): sweep([g(x, y(x), h)[:] for x in X], prof, slot, c, up=(0, 1, .4), **kw)
    antenna(s.hull, -.86, 'whip', x=.075); antenna(s.hull, -.80, 'stub', x=-.105)


def fin(s):
    """The shark fin, from the snorkel to the wing."""
    o = rounded(FIN, [.05, .12, .5, .8, .022, .05, .12, .10, .012, .012, .3, .3], S.pick(2, 5, 12)); t = .013
    plate([(-z, y) for z, y in o], t, 'paint', P, frame((-t / 2, 0, 0), (0, 0, -1), (0, 1, 0)), r=S.pick(0, .003, .005), seg=S.pick(1, 2, 4), name='fin')
    for sg in (1, -1):  # name and number, reading right from both sides
        M = frame((sg * (t / 2 + .0002), 1.018, -1.74), (0, 0, -sg), (0, 1, 0))
        K.word('VELA LM', .130, .0006, 'gloss', 0x0c0d10, M, bold=.004, shear=.16, space=1.04, name='letters')


# ---------------------------------------------------------------- everything

def lowedges():
    """Rolled edges and lips are carbon where the body beside them is, and nothing hangs below the body behind the rear wheel."""
    line = lambda z: np.interp(z, [-2.30, -1.95, -1.60, S.AXR - .001, S.AXR, -1.20, -.80, -.40, .10, .55, .90], [.392, .345, .292, .280, .316, .325, .300, .272, .262, .268, .294])
    for p in [p for p in Part.all if p.slot == 'paint' and p.name in ('archlip', 'edges', 'edge', 'flank') and len(p.F)]:
        V = np.asarray(p.V); m = np.array([V[list(f)].mean(0) for f in p.F]); low = (m[:, 1] < line(m[:, 2])) & (m[:, 0] > .5) & (m[:, 2] < .72); gone = (p.name == 'archlip') & (m[:, 2] < S.AXR) & (m[:, 1] < .162); F = p.F
        if low.any() and p.name != 'flank': Part(p.V.copy(), [f for f, l, g in zip(F, low, gone) if l and not g], 'carbon', CARB, group=p.group, smooth=p.smooth, name='low edges', N=None if p.N is None else p.N.copy()); p.F = [f for f, l in zip(F, low) if not l]


def build(s, c):
    k = s.fc = Cuts(s); s.canopy = c = glasshouse(s); rear_arch(s, k); snap(s)
    k.fold(); s.kc.fold(); intake(s); outlet(s); liner(s, S.AXR); arch_band(s, S.AXR, 'flat'); housewall(s); fence(s); fender(s); floor(s); channel(s); hanger(s); (fasteners(s) if S.LEVEL else None); fields(s); lowedges()
    mirror(s.wing, s.canopy, (.945, .930, .600), 'race', cap=('carbon', CARB), foot=(.905, .770, .665))


def middle(s, c):
    with gather() as g: snorkel(s)
    g.set(group='shell'); fin(s); livery(s); small(s)


def finish(s, c):
    lighten(s.part('paint', P, name='flank'), S.pick(.40, .55, 1)); lighten(s.hull.part('paint', P, name='hull'), S.pick(.40, .55, 1)); lighten(s.wing.part('paint', P, name='wing'), S.pick(.40, .60, 1))
    s.canopy.part('carbon', CARB, name='pillars', group='shell')
