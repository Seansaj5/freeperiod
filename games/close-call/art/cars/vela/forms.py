"""The Vela LM's surfaces. An endurance racer is not one skin but several bodies that air flows between, so the kit's net (made for ordinary cars) is not used here:
    hull   the narrow middle: nose, cockpit canopy, spine            (z from the nose's tip to the tail)
    flank  side pod, rear fender, engine deck and tail, one piece     (from the mouth behind the front wheel's channel to the tail)
    wing   the front fender: a body of its own round the wheel        (rows run from its foot in front, over the wheel, to a tail that floats over the side pod)
Each is a grid of points that lie on flowing curves, turned into a surface that passes through them. Left half; metres; x left, y up, z forward (see carspec.py)."""
from kit.body import *


def lines(spec, zs, lam=2e-5, hold=()):
    """{name: [(z, value), ...]} -> {name: values at zs}. Every line is evened out a little; hold: rows that must stay where they are."""
    out = {}
    for k, pts in spec.items():
        v = np.asarray(curve(pts)(np.asarray(zs, float)), float); out[k] = v
    return out


def even(P, lam=3e-5, stay=()):
    """A row of points in space made to bend evenly; stay: numbers of points that are held."""
    w = np.ones(len(P)); w[[0, -1]] = 1e4
    for i in stay: w[i] = 1e4
    return fairing(P, lam, w)


class Form:
    """A surface through a grid of points G[row][line]. creases: {(a, b): sharpness} over point numbers (see num) are gathered with row() and line(); caps: more faces (tuples of numbers) over the
    same points or over extra ones. half: cut off at the middle of the car (the points with x = 0 are mirrored first)."""
    def __init__(f, G, mirror=False, flip=False):
        f.G = np.asarray(G, float); f.n, f.m = f.G.shape[:2]; f.V = [tuple(p) for p in f.G.reshape(-1, 3)]; f.mirror, f.flip, f.c, f.done = mirror, flip, {}, None
        f.F = [(f.num(i, j), f.num(i, j + 1), f.num(i + 1, j + 1), f.num(i + 1, j)) for i in range(f.n - 1) for j in range(f.m - 1)]

    def num(f, i, j): return (i % f.n) * f.m + (j % f.m)
    def add(f, p): f.V.append(tuple(float(q) for q in p)); return len(f.V) - 1

    def crease(f, pts, k):
        """Sharpen the way through these point numbers; k: one number or one per step."""
        k = k if hasattr(k, '__len__') else [k] * (len(pts) - 1)
        for a, b, q in zip(pts, pts[1:], k):
            if q > 0: f.c[(a, b)] = float(min(1, q))

    def line(f, j, prof):
        """Sharpen line j; prof: a number, or [(row, sharpness), ...]."""
        pr = sorted(prof) if hasattr(prof, '__len__') else [(0, prof), (f.n, prof)]; f.crease([f.num(i, j) for i in range(f.n)], [float(np.interp(i + .5, [a for a, _ in pr], [b for _, b in pr])) for i in range(f.n - 1)])

    def row(f, i, k, a=0, b=None): f.crease([f.num(i, j) for j in range(a, (f.m - 1 if b is None else b) + 1)], k)

    def end(f, i, level, corner, middle, bow=2.4, mid=None):
        """Close the end at row i like a car's face: the row's lines 0..level are its top edge, lines level..last its side. corner: nothing (the points of the row); middle: [(y, z), ...] from the top edge
        down, one per line level..last, at x = 0. bow: how square the face is seen from above. Returns the numbers N[column][depth]."""
        i %= f.n; M = f.m - 1 - level; X4 = f.G[i][level][0]; N = [[f.num(i, c)] for c in range(level)] + [[f.num(i, level + r) for r in range(M + 1)]]
        for r in range(1, M + 1):
            co = f.G[i][level + r]
            for c in range(level):
                t = f.G[i][c][0] / X4; t += (c / level - t) * min(1, r / 3) * .5; g = t ** bow; my, mz = middle[r]
                N[c].append(f.add((co[0] * t, my + (co[1] - my) * t ** 2, mz + (co[2] - mz) * g)))
        for c in range(level):
            for r in range(M): q = (N[c][r], N[c][r + 1], N[c + 1][r + 1], N[c + 1][r]); f.F.append(q if i == 0 else q[::-1])
        return N

    def cap(f, i):
        """Close a closed ring's half (lines 0..m-1 from the top round to the bottom) with faces straight across."""
        a, b = 0, f.m - 1
        while b - a >= 3: q = (f.num(i, a), f.num(i, a + 1), f.num(i, b - 1), f.num(i, b)); f.F.append(q if i % f.n else q[::-1]); a += 1; b -= 1

    def skin(f, level):
        if f.done is None:
            V, F, c = list(f.V), [q[::-1] for q in f.F] if f.flip else list(f.F), dict(f.c)
            if f.mirror:
                m = len(V); o = {}
                for i, v in enumerate(V[:m]):
                    if abs(v[0]) < 1e-9: o[i] = i
                    else: o[i] = len(V); V.append((-v[0], v[1], v[2]))
                F += [tuple(o[i] for i in q)[::-1] for q in F]; c.update({(o[a], o[b]): k for (a, b), k in list(c.items())})
            f.done = settle(V, F, c), F, c
        V, F, c = f.done; s = Skin(V, F, c, level, half=f.mirror); s.form = f; return s


# ================================================================================================ the middle: nose, canopy, spine

HULL_Z = [2.352, 2.325, 2.255, 2.14, 1.97, 1.78, 1.59, 1.40, 1.24, 1.12, .97, .80, .62, .44, .26, .08, -.10, -.29, -.49, -.71, -.95, -1.20, -1.45, -1.69, -1.91, -2.12, -2.29]
COWL, ROOFEND = 9, 18
#        lines: 0 middle, 1, 2 the nose's edge, the windscreen's pillar and the roof's edge, 3, 4 the belt, 5, 6 the lower edge, 7 the middle underneath
HULL = {
    'y0': [(2.352, .262), (2.325, .280), (2.255, .302), (2.14, .334), (1.78, .432), (1.40, .536), (1.12, .612, 1), (.97, .704), (.80, .806), (.62, .906), (.44, .994), (.26, 1.066), (.08, 1.114), (-.10, 1.139), (-.29, 1.140), (-.49, 1.114), (-.71, 1.060), (-.95, .990), (-1.20, .920), (-1.45, .864), (-1.69, .822), (-1.91, .790), (-2.12, .764), (-2.29, .744)],
    'x2': [(2.352, .112), (2.325, .150), (2.255, .186), (2.14, .216), (1.78, .278), (1.40, .344), (1.12, .418), (.97, .444), (.80, .461), (.62, .470), (.44, .474), (.26, .472), (.08, .465), (-.10, .449), (-.29, .416), (-.49, .360), (-.71, .284), (-.95, .204), (-1.20, .148), (-1.45, .108), (-1.69, .080), (-1.91, .060), (-2.12, .044), (-2.29, .034)],
    'y2': [(2.352, .256), (2.325, .272), (2.255, .292), (2.14, .322), (1.78, .418), (1.40, .520), (1.12, .596), (.97, .674), (.80, .764), (.62, .852), (.44, .930), (.26, .994), (.08, 1.038), (-.10, 1.060), (-.29, 1.058), (-.49, 1.030), (-.71, .978), (-.95, .916), (-1.20, .858), (-1.45, .812), (-1.69, .778), (-1.91, .752), (-2.12, .730), (-2.29, .712)],
    'x4': [(2.352, .124), (2.325, .168), (2.255, .212), (2.14, .254), (1.78, .354), (1.40, .458), (1.12, .548), (.97, .594), (.80, .630), (.62, .654), (.44, .666), (.26, .670), (.08, .667), (-.10, .662), (-.29, .642), (-.49, .588), (-.71, .486), (-.95, .358), (-1.20, .262), (-1.45, .194), (-1.69, .146), (-1.91, .112), (-2.12, .084), (-2.29, .064)],
    'y4': [(2.352, .226), (2.325, .228), (2.255, .236), (2.14, .254), (1.78, .318), (1.40, .400), (1.12, .528), (.97, .604), (.80, .664), (.62, .702), (.44, .724), (.26, .736), (.08, .742), (-.49, .738), (-1.20, .700), (-1.69, .680), (-2.29, .670)],
    'x5': [(2.352, .116), (2.325, .158), (2.255, .200), (2.14, .243), (1.78, .356), (1.40, .478), (1.12, .580), (.97, .626), (.80, .658), (.44, .682), (-.29, .620), (-.95, .35), (-2.29, .06)],
    'y5': [(2.352, .204), (2.255, .206), (2.14, .212), (1.78, .240), (1.40, .272), (1.12, .33), (.80, .40), (-.29, .48), (-.71, .56), (-1.20, .62), (-2.29, .64)],
    'x6': [(2.352, .092), (2.325, .128), (2.255, .170), (2.14, .212), (1.78, .328), (1.40, .454), (1.12, .562), (.80, .644), (.44, .672), (-.29, .600), (-.95, .33), (-2.29, .05)],
    'y6': [(2.352, .192), (2.325, .182), (2.255, .174), (2.14, .166), (1.78, .148), (1.40, .130), (1.12, .120), (.80, .115), (.08, .115), (-.29, .20), (-.71, .46), (-1.20, .59), (-2.29, .62)],
}


def hull_grid():
    z = np.array(HULL_Z); L = lines(HULL, z); G = np.zeros((len(z), 8, 3))
    for i, q in enumerate(z):
        v = {k: a[i] for k, a in L.items()}; glass = float(ease((1.18 - q) / .25)) * float(ease((q + 2.2) / .9))
        p0, p2, p4 = np.array([0, v['y0']]), np.array([v['x2'], v['y2']]), np.array([v['x4'], v['y4']]); d = p4 - p2; n = np.array([-d[1], d[0]]) / np.hypot(*d); n = n if n[0] > 0 else -n
        p1 = np.array([v['x2'] * .54, v['y2'] + (v['y0'] - v['y2']) * .76]); p3 = p2 + d * .5 + n * (.006 + .028 * glass)
        # the rows of the canopy lean back towards the sides, as a visor's do
        back = lambda x: -.30 * glass * (x / .68) ** 2 * float(ease((q + .45) / 1.1))
        for j, p in enumerate((p0, p1, p2, p3, p4, (v['x5'], v['y5']), (v['x6'], v['y6']), (0, v['y6']))): G[i, j] = p[0], p[1], q + back(p[0]) * (1 if j < 5 else .9)
    for j in range(8): G[:, j] = even(G[:, j], 2e-5, stay=(9,) if j < 3 else ())
    G[:, (0, 7), 0] = 0; return G


def hull():
    f = Form(hull_grid(), mirror=True); f.cap(0); f.cap(f.n - 1)
    f.line(2, [(0, .4), (3, .85), (8, .85), (9.5, .6), (12, .5), (18, .5), (26, .6)]); f.line(4, [(0, .2), (3, .7), (8, .5), (10, 0)]); f.line(6, .7); f.row(9, [.9, .9, .8, .3], 0, 4); return f


# ================================================================================================ side pod, rear fender, deck, tail

FLANK_Z = [.700, .655, .56, .42, .26, .08, -.12, -.33, -.54, -.74, -.93, -1.11, -1.29, -1.47, -1.65, -1.83, -2.00, -2.15, -2.265, -2.325]
#        lines: 0 middle, 1, 2 the valley, 3 the fender's inner slope, 4 crest, 5 the shoulder's edge (4 to 5: a chamfer that the front fender begins), 6 upper side, 7 waist, 8 low edge, 9 sill, 10 underneath
FLANK = {
    'y0': [(.70, .58), (.42, .62), (-.54, .65), (-.93, .672), (-1.29, .680), (-1.65, .676), (-1.83, .680), (-2.00, .696), (-2.15, .724), (-2.265, .758), (-2.325, .778)],
    'x1': [(.70, .33), (-.54, .33), (-1.29, .27), (-2.325, .26)],
    'y1': [(.70, .59), (.42, .64), (-.54, .680), (-.93, .690), (-1.29, .692), (-1.65, .684), (-1.83, .686), (-2.00, .701), (-2.15, .728), (-2.265, .761), (-2.325, .780)],
    'x2': [(.70, .66), (.26, .69), (-.33, .660), (-.74, .550), (-1.11, .470), (-1.47, .450), (-2.325, .470)],
    'y2': [(.70, .606), (.655, .636), (.56, .666), (.42, .688), (.08, .706), (-.33, .714), (-.74, .716), (-1.11, .718), (-1.47, .714), (-1.83, .712), (-2.00, .724), (-2.15, .746), (-2.265, .775), (-2.325, .791)],
    'x3': [(.70, .79), (.26, .81), (-.33, .790), (-.74, .720), (-1.11, .665), (-1.47, .650), (-1.83, .660), (-2.325, .690)],
    'y3': [(.70, .608), (.655, .638), (.56, .668), (.42, .690), (.08, .706), (-.33, .720), (-.74, .754), (-.93, .782), (-1.11, .800), (-1.47, .802), (-1.83, .786), (-2.15, .786), (-2.325, .804)],
    'x4': [(.70, .902), (.56, .912), (.26, .916), (-.12, .916), (-.54, .922), (-.93, .938), (-1.29, .944), (-1.65, .940), (-2.00, .925), (-2.325, .896)],
    'y4': [(.70, .602), (.655, .634), (.56, .664), (.42, .686), (.08, .702), (-.33, .724), (-.54, .752), (-.74, .794), (-.93, .834), (-1.11, .858), (-1.29, .868), (-1.47, .868), (-1.83, .858), (-2.15, .850), (-2.325, .848)],
    'x5': [(.70, .944), (.655, .954), (.56, .962), (.26, .968), (-.12, .970), (-.54, .986), (-.74, 1.002), (-.93, 1.014), (-1.11, 1.020), (-1.374, 1.0225), (-1.65, 1.018), (-2.00, .998), (-2.325, .962)],
    'y5': [(.70, .560), (.655, .590), (.56, .620), (.42, .642), (.08, .660), (-.33, .680), (-.54, .706), (-.74, .744), (-.93, .782), (-1.11, .806), (-1.29, .816), (-1.47, .816), (-1.83, .806), (-2.15, .796), (-2.325, .792)],
    'x6': [(.70, .930), (.655, .938), (.56, .942), (.08, .944), (-.33, .950), (-.74, .994), (-1.11, 1.017), (-1.374, 1.0215), (-1.65, 1.015), (-2.00, .991), (-2.325, .952)],
    'y6': [(.70, .480), (.42, .520), (-.12, .555), (-.54, .600), (-.93, .650), (-1.29, .676), (-1.83, .672), (-2.325, .665)],
    'x7': [(.70, .872), (.655, .872), (.56, .868), (.26, .856), (-.12, .858), (-.54, .912), (-.74, .958), (-.93, .994), (-1.11, 1.011), (-1.374, 1.0185), (-1.65, 1.011), (-2.00, .983), (-2.325, .940)],
    'y7': [(.70, .390), (.08, .400), (-.54, .430), (-1.11, .470), (-1.83, .500), (-2.325, .535)],
    'x8': [(.70, .806), (.56, .796), (.26, .784), (-.12, .792), (-.54, .872), (-.74, .934), (-.93, .980), (-1.11, 1.003), (-1.374, 1.013), (-1.65, 1.006), (-2.00, .974), (-2.325, .927)],
    'y8': [(.70, .280), (-.54, .290), (-1.374, .320), (-1.83, .370), (-2.325, .430)],
    'x9': [(.70, .770), (.56, .760), (.26, .750), (-.12, .760), (-.54, .848), (-.74, .915), (-.93, .965), (-1.11, .991), (-1.374, 1.002), (-1.65, .995), (-2.00, .960), (-2.325, .910)],
    'y9': [(.70, .150), (-1.374, .150), (-1.65, .165), (-1.83, .195), (-2.00, .250), (-2.15, .300), (-2.325, .345)],
}


def flank_grid():
    z = np.array(FLANK_Z); L = lines(FLANK, z); G = np.zeros((len(z), 11, 3)); L['x0'] = 0 * z
    tail = curve([(.655, 0), (-1.84, 0), (-2.02, .010), (-2.17, .035), (-2.275, .065), (-2.325, .085)])   # the tail bends forward towards its corners
    for i, q in enumerate(z):
        for j in range(10):
            x, y = L['x%d' % j][i], L['y%d' % j][i]; lean = float(ease((-1.75 - q) / .5)) * (.79 - y) * .30 * (j > 4)
            G[i, j] = x, y, q + float(tail(q)) * (x / 1.0) ** 3 + lean
        G[i, 10] = G[i, 9] + [-.07, -.012, 0]
    for j in range(11): G[:, j] = even(G[:, j], 3e-5)
    G[:, 0, 0] = 0; return G


def flank():
    f = Form(flank_grid(), mirror=True)
    n = f.end(0, 4, None, [(.58, .700), (.56, .712), (.48, .720), (.39, .722), (.28, .716), (.15, .704), (.14, .64)], bow=3)
    t = f.end(-1, 4, None, [(.778, -2.325), (.735, -2.318), (.640, -2.295), (.530, -2.262), (.430, -2.230), (.345, -2.205), (.333, -2.13)], bow=3)
    f.line(5, [(0, .5), (3, .92), (19, .92)]); f.line(4, [(0, .2), (3, .55), (9, .65), (19, .7)]); f.line(7, [(0, 0), (2, .2), (7, .2), (9, 0)]); f.line(9, .6)
    f.row(-1, .95, 0, 10); f.row(0, .15, 0, 10); f.tail, f.front = t, n; return f


# ================================================================================================ the front fenders

def arch_at(a, r=None): r = r or S.ARCH; return np.array([S.AXF + r * math.cos(a), S.WR + r * math.sin(a)])


TOP = [(2.262, .122), (2.330, .172), (2.345, .240), (2.312, .330), (2.222, .436), (2.085, .544), (1.915, .644), (1.735, .729), (1.555, .789), (1.375, .817), (1.190, .819), (1.020, .803), (.860, .783), (.710, .766), (.570, .752), (.420, .737)]   # its ridge, seen from the side (z, y)
LOW = [-.62, -.40, -.20, .00, .21, .43, .66, .89, 1.12, 1.36, 1.62, 1.90, 2.26]    # where the rows end on the wheel arch (angle from straight ahead); then its tail's lower edge:
LOWTAIL = [(.850, .652), (.650, .694), (.428, .713)]
X_IN = [.680, .670, .662, .660, .660, .661, .662, .664, .666, .670, .678, .694, .718, .748, .782, .826]
X_TOP = [.880, .882, .884, .888, .896, .906, .916, .926, .934, .938, .940, .938, .934, .928, .922, .914]
X_OUT = [.925, .944, .958, .974, .990, 1.004, 1.013, 1.019, 1.0225, 1.0235, 1.0235, 1.020, 1.012, 1.000, .984, .962]


def wing_grid():
    C = np.array(TOP); m = len(C); A = np.array([arch_at(a) for a in LOW] + LOWTAIL); assert len(A) == m
    xi, xt, xo = [np.array(q) for q in (X_IN, X_TOP, X_OUT)]; T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.stack([-T[:, 1], T[:, 0]], 1)   # N points into the body
    N = np.where((((A - C) * N).sum(1) < 0)[:, None], -N, N); D = (A - C) / np.linalg.norm(A - C, axis=1)[:, None]; k = np.clip(1 - np.arange(m) / 2.5, 0, 1)[:, None]; N = N * (1 - k) + D * k; N /= np.linalg.norm(N, axis=1)[:, None]; G = np.zeros((m, 9, 3)); t = np.linspace(0, 1, m)
    f = np.clip(1 - (t - .02) / .50, 0, 1); b = np.clip((t - .70) / .30, 0, 1)     # how far in front / how far back
    si, so = .040 + .012 * f - .022 * b, .050 + .060 * f - .014 * b                 # how far the inner shoulder and the outer edge lie below the ridge
    tight = np.clip(1 - (np.linalg.norm(A - C, axis=1) - .16) / .10, 0, 1)
    for i in range(m):
        deep = np.linalg.norm(A[i] - C[i]); s1, s2 = min(si[i], deep * .5), min(so[i], deep * .44); ci, co = C[i] + N[i] * s1, C[i] + N[i] * s2
        rows = [(xi[i] + .012, A[i]), (xi[i] - .002, ci * .45 + A[i] * .55), (xi[i] + .004, ci), (xi[i] * .5 + xt[i] * .5, C[i] + N[i] * s1 * .30), (xt[i], C[i]), (xt[i] * .48 + xo[i] * .52, C[i] + N[i] * s2 * .42), (xo[i] - .004, co), (xo[i] - .0015 * tight[i], co * .5 + A[i] * .5), (xo[i] - .003 + .002 * tight[i], A[i])]
        for j, (x, q) in enumerate(rows): G[i, j] = x, q[1], q[0]
    for j in range(9): G[:, j] = even(G[:, j], 3e-5, stay=() if 0 < j < 8 else range(m))
    return G


def wing():
    f = Form(wing_grid()); f.line(6, [(0, .5), (3, .92), (15, .92)]); f.line(2, [(0, .4), (3, .8), (15, .8)]); f.line(4, [(0, .3), (4, .55), (15, .6)]); return f


HULLF, FLANKF, WINGF = hull(), flank(), wing()

# the car's sign: a sail over its hull ('vela' means sail); outlines in a unit circle
SAIL = [[(-.08, .82), (-.16, .30), (-.36, -.12), (-.70, -.44), (-.08, -.44)], [(.06, .56), (.06, -.44), (.62, -.44), (.40, -.08), (.20, .24)], [(-.78, -.56), (.74, -.56), (.52, -.78), (-.50, -.78)]]
