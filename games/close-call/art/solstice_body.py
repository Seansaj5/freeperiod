"""The outside of the Solstice R: a mid-engined V8, modelled in Blender (see solstice.py for how to run it)."""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import solstice_parts as X

L, W = 4.604, 2.046
HL, HW = L / 2, W / 2
AXF, AXR, WR = 1.344, -1.395, 0.355
ARCH = 0.391
BLACK, INK, GOLD, GOLDL, STEEL, EMBER, CARB = 0x0d0e12, 0x07080a, 0xb79458, 0xe6c98f, 0xb9c0c8, 0xff5a24, 0x9a9da6

SIDE = [1.95, 1.72, 1.52, 1.344, 1.16, 0.95, 0.68, 0.38, 0.08, -0.24, -0.54, -0.82, -1.10, -1.395, -1.66, -1.88, -2.06]
FR = [0.0, 0.22, 0.45, 0.67, 0.86]

K = {k: pchip(*zip(*v)) for k, v in {
    'crest': [(1.95, .588), (1.72, .704), (1.52, .778), (1.344, .810), (1.16, .812), (.95, .800), (.68, .792), (.38, .800), (.08, .818), (-.24, .846), (-.54, .880), (-.82, .914), (-1.10, .940), (-1.395, .952), (-1.66, .944), (-1.88, .926), (-2.06, .912)],
    'edgey': [(1.95, .570), (1.72, .680), (1.52, .750), (1.344, .780), (1.16, .784), (.95, .778), (.68, .774), (.38, .786), (.08, .806), (-.24, .834), (-.54, .866), (-.82, .898), (-1.10, .922), (-1.395, .932), (-1.66, .925), (-1.88, .911), (-2.06, .901)],
    'edgex': [(1.95, .790), (1.72, .838), (1.52, .862), (1.344, .868), (1.16, .858), (.95, .842), (.68, .834), (.38, .836), (.08, .846), (-.24, .862), (-.54, .880), (-.82, .898), (-1.10, .908), (-1.395, .908), (-1.66, .895), (-1.88, .868), (-2.06, .825)],
    'valley': [(1.95, .532), (1.72, .594), (1.52, .644), (1.344, .690), (1.16, .742), (.95, .780), (.68, .786), (.38, .79), (.08, .806), (-.24, .824), (-.54, .846), (-.82, .858), (-1.10, .866), (-1.395, .872), (-1.66, .878), (-1.88, .888), (-2.06, .906)],
    'centre': [(1.95, .540), (1.72, .618), (1.52, .682), (1.344, .734), (1.16, .784), (.95, .812), (.68, .812), (.38, .812), (.08, .818), (-.24, .830), (-.54, .846), (-.82, .856), (-1.10, .862), (-1.395, .868), (-1.66, .876), (-1.88, .890), (-2.06, .912)],
    'w': [(1.95, .905), (1.72, .966), (1.52, .994), (1.344, 1.002), (1.16, .996), (.95, .972), (.68, .950), (.38, .944), (.08, .948), (-.24, .960), (-.54, .978), (-.82, .998), (-1.10, 1.010), (-1.395, 1.012), (-1.66, 1.002), (-1.88, .972), (-2.06, .915)],
    'y2': [(1.95, .468), (1.72, .560), (1.52, .628), (1.344, .660), (1.16, .668), (.95, .668), (.68, .674), (.38, .688), (.08, .704), (-.24, .726), (-.54, .752), (-.82, .776), (-1.10, .794), (-1.395, .802), (-1.66, .802), (-1.88, .798), (-2.06, .792)],
    'y3': [(1.95, .37), (1.72, .44), (1.52, .48), (1.344, .50), (1.16, .50), (.95, .50), (.38, .50), (-.24, .51), (-.82, .53), (-1.395, .56), (-1.88, .59), (-2.06, .60)],
    'd3': [(1.95, -.012), (1.72, -.004), (1.52, .0), (1.344, .002), (1.16, .012), (.95, .036), (.68, .056), (.38, .068), (.08, .080), (-.24, .092), (-.54, .080), (-.82, .036), (-1.10, .006), (-1.395, .0), (-1.88, -.004), (-2.06, -.008)],
    'd4': [(1.95, -.018), (1.72, -.008), (1.344, .0), (1.16, .006), (.95, .022), (.68, .032), (.38, .034), (.08, .036), (-.24, .038), (-.54, .032), (-.82, .016), (-1.10, .004), (-1.395, .0), (-1.88, -.002), (-2.06, -.004)],
    'd5': [(1.95, -.012), (1.72, -.004), (1.344, .002), (.95, .004), (.38, .0), (-.24, .0), (-.82, .002), (-1.395, .004), (-2.06, .0)],
}.items()}


def cage():
    V, F, crease, idx = [], [], {}, {}

    def vert(key, p):
        idx[key] = len(V); V.append(p); return idx[key]

    zf = [2.192, 2.268, 2.297, 2.288, 2.274, 2.264, 2.205]; zfc = [1.95, 1.985, 1.995, 1.995, 1.99, 1.985, 1.945]
    yf = [.500, .458, .402, .312, .238, .175, .118]; yfc = [K['edgey'](1.95), .530, .470, .355, .250, .180, .118]
    xfc = [K['edgex'](1.95), .862, .905, .917, .923, .917, .88]
    zr = [-2.236, -2.294, -2.262, -2.236, -2.262, -2.252, -2.19]; zrc = [-2.06, -2.10, -2.095, -2.08, -2.09, -2.085, -2.03]
    yr = [.938, .912, .832, .625, .425, .300, .205]; yrc = [K['edgey'](-2.06), .868, .788, .60, .42, .285, .175]
    xrc = [K['edgex'](-2.06), .880, .915, .923, .919, .915, .87]
    for r in range(7):
        for j, f in enumerate(FR):
            t = f ** 2.3; u = f ** 1.7
            vert(('b', 'f', j, r), (xfc[r] * f, yf[r] + (yfc[r] - yf[r]) * u, zf[r] + (zfc[r] - zf[r]) * t))
            vert(('b', 'r', j, r), (xrc[r] * f, yr[r] + (yrc[r] - yr[r]) * u, zr[r] + (zrc[r] - zr[r]) * f ** 2.6))
        for i, z in enumerate(SIDE):
            if i == 0: p = (xfc[r], yfc[r], zfc[r])
            elif i == len(SIDE) - 1: p = (xrc[r], yrc[r], zrc[r])
            else:
                w, ex, ey = float(K['w'](z)), float(K['edgex'](z)), float(K['edgey'](z)); y2 = float(K['y2'](z))
                p = [(ex, ey), (ex + (w - ex) * .68, ey - (ey - y2) * .30), (w, y2), (w - float(K['d3'](z)), float(K['y3'](z))), (w - float(K['d4'](z)), .325), (w - float(K['d5'](z)), .205), (w - .052, .118)][r]
                p = (p[0], p[1], z)
            vert(('b', 's', i, r), p)
    n = len(SIDE)
    ring = [('b', 'f', j) for j in range(5)] + [('b', 's', i) for i in range(n)] + [('b', 'r', j) for j in range(4, -1, -1)]
    for a, b in zip(ring, ring[1:]):
        for r in range(6): F.append((idx[a + (r,)], idx[a + (r + 1,)], idx[b + (r + 1,)], idx[b + (r,)]))
    # the top: hood, cowl, deck
    def top(i, j):
        if j == 5: return idx[('b', 's', i, 0)]
        if i == 0: return idx[('b', 'f', j, 0)]
        if i == n - 1: return idx[('b', 'r', j, 0)]
        if ('t', i, j) not in idx:
            z = SIDE[i]; f = FR[j]
            y = pchip([0, .22, .45, .67, .86, 1], [float(K['centre'](z)), float(K['centre'](z)) - .002, float(K['centre'](z)) * .45 + float(K['valley'](z)) * .55, float(K['valley'](z)), float(K['crest'](z)), float(K['edgey'](z))])(f)
            bulge = float(np.interp(z, [1.2, 1.52, 1.72, 1.95], [0, .055, .125, .255])) - float(np.interp(z, [-2.06, -1.88, -1.66, -1.3], [.176, .10, .03, 0]))
            vert(('t', i, j), (float(K['edgex'](z)) * f, float(y), z + bulge * (1 - f ** 2.3)))
        return idx[('t', i, j)]
    for i in range(n - 1):
        for j in range(5): F.append((top(i, j), top(i, j + 1), top(i + 1, j + 1), top(i + 1, j)))
    # creases: the shoulder line, the ducktail's edge, the nose
    def cr(keys, k):
        for a, b in zip(keys, keys[1:]): crease[(idx[a], idx[b])] = k(a, b) if callable(k) else k
    for r, k in [(2, lambda a, b: .72 if a[1] == 's' and 1 < a[2] < n - 1 else .4), (1, lambda a, b: .75 if b[1] == 'r' or (a[1] == 's' and a[2] >= n - 2) else .0), (0, lambda a, b: .3 if a[1] == 's' and 4 < a[2] < 12 else .12), (5, .45)]:
        cr([a + (r,) for a in ring], k)
    # the other side
    m = len(V); out = {}
    for i, v in enumerate(V[:m]):
        if abs(v[0]) < 1e-9: out[i] = i
        else: out[i] = len(V); V.append((-v[0], v[1], v[2]))
    F += [tuple(out[i] for i in f)[::-1] for f in F]
    crease.update({(out[a], out[b]): k for (a, b), k in list(crease.items())})
    return V, F, crease


def flares(co):
    """The fenders swell round the wheels."""
    s = 1 if co.x > 0 else -1
    if abs(co.x) > .7:
        for z in (AXF, AXR):
            d = math.hypot(co.z - z, co.y - WR)
            k = float(ease((0.60 - d) / 0.18)) * float(ease((abs(co.x) - .80) / .12))
            co.x += s * .012 * k
    return co


def body_skin(level=3):
    V, F, c = cage()
    return Skin(V, F, c, level, flares)


# ------------------------------------------------------------------------------------------------ the glasshouse
# One surface from the foot of the windscreen over the roof and down the flying buttresses. Rows across: centre, mid,
# the pillar line, the middle of the side glass, the foot (sunk into the body).
CANOPY = [
    [(0, .762, 1.262), (.40, .752, 1.205), (.728, .752, .985), (.728, .752, .985), (.728, .752, .985)],
    [(0, .905, .975), (.385, .893, .925), (.702, .892, .735), (.768, .820, .725), (.800, .690, .715)],
    [(0, 1.052, .655), (.352, 1.040, .625), (.650, 1.018, .505), (.752, .905, .480), (.818, .728, .455)],
    [(0, 1.158, .335), (.322, 1.148, .322), (.602, 1.112, .262), (.736, .960, .230), (.828, .748, .200)],
    [(0, 1.193, -.06), (.318, 1.184, -.06), (.592, 1.144, -.08), (.734, .990, -.09), (.834, .790, -.10)],
    [(0, 1.180, -.42), (.316, 1.170, -.42), (.586, 1.130, -.42), (.732, .995, -.42), (.842, .824, -.42)],
    [(0, 1.118, -.82), (.314, 1.108, -.82), (.580, 1.082, -.82), (.712, .992, -.82), (.834, .868, -.82)],
    [(0, 1.026, -1.26), (.312, 1.018, -1.26), (.572, 1.006, -1.26), (.682, .962, -1.26), (.796, .896, -1.26)],
    [(0, .898, -1.74), (.310, .893, -1.74), (.556, .888, -1.74), (.640, .880, -1.74), (.735, .866, -1.74)]]


def canopy_skin(level=3):
    V, F, crease = [], [], {}
    for row in CANOPY: V += row
    for i in range(8):
        for j in range(4):
            a = i * 5 + j
            f = [a, a + 1, a + 6, a + 5]
            if i == 0 and j >= 2: f = [2, a + 6, a + 5]
            F.append(tuple(f))
        crease[(i * 5 + 2, i * 5 + 7)] = .55 if i < 5 else .75
    n = len(V); out = {i: (i if V[i][0] == 0 else n + i) for i in range(n)}
    V += [(-x, y, z) for x, y, z in V]
    F += [tuple(out[i] for i in f)[::-1] for f in F]
    crease.update({(out[a], out[b]): k for (a, b), k in list(crease.items())})
    used = sorted({i for f in F for i in f}); m = {k: i for i, k in enumerate(used)}
    return Skin([V[i] for i in used], [tuple(m[i] for i in f) for f in F], {(m[a], m[b]): k for (a, b), k in crease.items() if a in m and b in m}, level)


SV, FV, RV, TV = SideView(), FrontView(), FrontView(-1), TopView()


def on(view, pts, r=0.0, step=0.03):
    """A closed outline for a board: 2D points, or points in space seen from that board. Corners rounded, edges kept fine."""
    q = [view.uv(Vector(p)) if len(p) == 3 else p for p in pts]
    return dense(rounded(q, r) if np.any(r) else q, step, True)


def arcs(r, z, a0=-0.62, a1=PI + 0.62, n=64): return [(z + r * math.cos(a0 + (a1 - a0) * i / n), WR + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def seam(skin, pts, view, w=0.0042, closed=False, depth=0.012, col=INK):
    """A shut line: a real groove cut between two panels."""
    P = dense(pts, .03, closed); T = np.gradient(P, axis=0) if not closed else np.roll(P, -1, 0) - np.roll(P, 1, 0)
    T /= np.linalg.norm(T, axis=1)[:, None]; N = np.stack([-T[:, 1], T[:, 0]], 1) * w / 2
    skin.hole(np.concatenate([P + N, (P - N)[::-1]]) if not closed else np.concatenate([P + N, (P + N)[:1], (P - N)[:1], (P - N)[1:][::-1]]), view, depth, 'trim', col, roll=0.0012, tol=0.0016, facing=.3)


def body(P=0xffffff, level=3):
    """Everything on the left-hand side of the car; assemble() mirrors it."""
    s, c = body_skin(level), canopy_skin(level)

    # ---- openings under the glasshouse: the cabin and the engine bay
    s.cut(on(TV, [(-.1, 1.10), (.45, 1.04), (.66, .84), (.765, .60), (.775, -.44), (-.1, -.44)], .02), TV)
    s.cut(on(TV, [(-.1, -.52), (.47, -.52), (.455, -1.60), (-.1, -1.60)], .02), TV)

    # ---- wheel arches: opening, rolled lip, a raised flare, the dark liner behind
    for z in (AXF, AXR):
        a0, *_, a1 = ring = arcs(ARCH, z)  # open at the bottom: without the two feet a strip of the side would run across the wheel
        s.hole([(a0[0], .03), *ring, (a1[0], .03)], SV, .055, 'paint', P, roll=.007, inward=(-1, 0, 0), where=lambda q: q.x > .6, name='arch')
        arch = [(z + (ARCH + .021) * math.cos(a), WR + (ARCH + .021) * math.sin(a)) for a in np.linspace(-.52, PI + .52, 60)]
        pts, nor = s.drape(arch, SV)
        ok = [i for i, p in enumerate(pts) if p[0] > .6]
        trail(pts[ok], nor[ok], .034, 'paint', P, lift=.0, h=.0065, smooth=60)
        a = np.linspace(-.75, PI + .75, 40)
        roof = lambda x, y, q: min(y, (s.hit((x, 4, q), (0, -1, 0)) or Vector((0, 9, 0))).y - .016)  # never through the fender
        edge = lambda t: min(.955, (s.hit((4, max(.14, WR + ARCH * math.sin(t)), z + ARCH * math.cos(t)), (-1, 0, 0)) or Vector((1, 0, 0))).x - .040)  # it starts under the folded edge
        R = np.array([[(x or edge(t), max(.095, roof(x or edge(t), WR + r * math.sin(t), z + r * math.cos(t))), z + r * math.cos(t)) for t in a] for x, r in ((None, ARCH + .004), (.85, ARCH + .003), (.80, ARCH + .001), (.70, ARCH + .001), (.60, ARCH + .001), (.59, .0))])
        grid(R, 'trim', 0x0b0c0f, flip=True, name='liner')

    # ---- headlamp: a slim blade let into the leading edge, running back along the fender
    hv = View((-.42, -.42, -.80))
    lamp = [(.405, .458, 2.236), (.66, .474, 2.165), (.868, .520, 2.005), (.948, .625, 1.76), (.900, .640, 1.76), (.79, .590, 1.945), (.60, .523, 2.105), (.425, .487, 2.205)]
    ol = on(hv, lamp, [.012, .06, .06, .006, .006, .06, .06, .012])
    glass, rims = s.hole(ol, hv, .050, 'gloss', BLACK, roll=.003, inward=(-.25, -.12, -.96))
    s.patch(glass, 'lens', 0xdfe8f2, -.002, name='lens')
    s.patch(glass, 'gloss', 0x14161b, -.046, name='lampbed')
    X.lampwork(s, hv, lamp)

    # ---- the nose: corner intakes, the low mouth, the badge
    corner = on(FV, [(.505, .185), (.455, .262), (.515, .388), (.70, .412), (.888, .432), (.902, .30), (.880, .172)], [.012, .02, .03, .2, .03, .06, .02])
    s.hole(corner, FV, .13, 'gloss', BLACK, roll=.006, inward=(0, 0, -1), facing=.02)
    mouth = on(FV, [(-.1, .172), (.425, .172), (.375, .262), (.29, .285), (-.1, .285)], [0, .014, .03, .03, 0])
    s.hole(mouth, FV, .10, 'gloss', BLACK, roll=.006, inward=(0, 0, -1))
    X.nosework(s, corner, mouth, P)

    # ---- hood: the shut line, the S-duct vents, slots over the wheels
    vent = on(TV, [(.115, 1.835), (.36, 1.905), (.50, 1.80), (.475, 1.575), (.30, 1.52), (.125, 1.60)], [.03, .05, .04, .05, .04, .03])
    vp, _ = s.hole(vent, TV, .07, 'gloss', BLACK, roll=.006, inward=(0, -.93, .36))
    X.hoodwork(s, vent, vp, P)
    seam(s, spline([(.41, 2.185), (.56, 1.98), (.625, 1.70), (.648, 1.40), (.69, 1.12), (.735, .98)], 6), TV)
    for i in range(4):
        z = AXF + .10 - i * .062; x0, x1 = .705 + i * .003, .845 - i * .004
        s.hole(on(TV, [(x0, z), (x1, z - .022), (x1, z - .050), (x0, z - .030)], .007), TV, .022, 'gloss', BLACK, roll=.003, inward=(0, -.8, .6))

    # ---- flank: door, side intake with its strakes, handle, fuel cap
    seam(s, spline([(.812, .752), (.838, .66), (.845, .48), (.815, .32), (.74, .232), (.58, .206), (.2, .203), (-.18, .207), (-.31, .235), (-.40, .32)], 7), SV)
    seam(s, spline([(-.478, .772), (-.495, .80), (-.512, .826)], 5), SV)
    duct = on(SV, [(-.392, .262), (-.555, .505), (-.468, .752), (-.60, .798), (-.985, .770), (-1.005, .705), (-.965, .56), (-.945, .40), (-.93, .262)], [.02, .05, .03, .05, .03, .05, .1, .1, .02])
    dp, _ = s.hole(duct, SV, .15, 'gloss', BLACK, roll=.007, inward=(-.80, 0, -.60), where=lambda q: q.x > .6)
    X.ductwork(s, duct, dp, P)
    hx, hn = s.drape([(-.385, .700), (-.215, .690)], SV)
    s.hole(on(SV, [(-.405, .686), (-.40, .712), (-.205, .702), (-.195, .676)], .010), SV, .016, 'gloss', BLACK, roll=.002)
    h = np.array([Vector(a) + Vector(n) * .003 for a, n in zip(hx, hn)]); sweep(dense(h, .03), rounded([(-.0085, -.006), (.0085, -.006), (.0085, .003), (-.0085, .003)], .002, 2), 'paint', P, up=hn[0])

    # ---- tail: the black panel, the lower bumper, the lip's third brake light
    panel = on(RV, [(-.1, .846), (.60, .845), (.85, .822), (.922, .775), (.893, .694), (.80, .672), (.500, .656), (.405, .478), (-.1, .478)], [0, .3, .06, .03, .025, .05, .03, .03, 0])
    pp, _ = s.hole(panel, RV, .075, 'gloss', BLACK, roll=.006, inward=(0, 0, 1), facing=.02)
    out = on(RV, [(.570, .592), (.860, .612), (.838, .470), (.790, .452), (.520, .452)], [.03, .03, .03, .03, .02])
    op, _ = s.hole(out, RV, .06, 'gloss', BLACK, roll=.006, inward=(0, 0, 1), facing=.02)
    X.outlet(s, out, op, P)
    for i in range(3):  # slits behind the rear wheel let the arch breathe
        z = -1.862 - i * .052
        s.hole(on(SV, [(z, .640 - i * .012), (z - .026, .650 - i * .012), (z - .050, .420 + i * .012), (z - .024, .410 + i * .012)], .008), SV, .03, 'gloss', BLACK, roll=.003, inward=(-.8, 0, .6), where=lambda q: q.x > .6)
    low = on(RV, [(-.1, .392), (.44, .392), (.60, .335), (.740, .300), (.800, .235), (.800, .10), (-.1, .10)], [0, .03, .05, .03, .03, 0, 0])
    lp, _ = s.hole(low, RV, .09, 'gloss', BLACK, roll=.006, inward=(0, 0, 1))
    X.tailwork(s, panel, pp, low, lp, P)

    # ---- glasshouse: windscreen, side glass, roof, engine cover opening
    wv = View((0, -.62, -.78))
    ws = [(-.1, .790, 1.215), (.02, .790, 1.215), (.395, .782, 1.158), (.700, .800, .958), (.682, .884, .768), (.612, 1.012, .515), (.565, 1.082, .325), (.31, 1.126, .372), (.02, 1.136, .385), (-.1, 1.136, .385)]
    g, r = c.hole(on(wv, ws, [0, 0, .2, .02, .1, .3, .03, .3, 0, 0]), wv, .010, 'gloss', INK, roll=.002)
    c.patch(g, 'glass', 0x5f6a78, -.003, name='windscreen')
    sidev = SideView()
    sg = [(.865, .812), (.735, .876), (.50, .994), (.255, 1.088), (-.06, 1.118), (-.205, 1.118), (-.205, .842), (.10, .826), (.50, .806)]
    g, r = c.hole(on(sidev, sg, [.004, .1, .2, .1, .3, .012, .012, .3, .3]), sidev, .010, 'gloss', INK, roll=.002, where=lambda q: q.x > .5)
    c.patch(g, 'glass', 0x5a6472, -.003, name='sideglass')
    qg = [(-.232, .846), (-.232, 1.114), (-.36, 1.104), (-.565, 1.000), (-.655, .912), (-.50, .874)]
    g, r = c.hole(on(sidev, qg, [.012, .012, .1, .1, .012, .1]), sidev, .010, 'gloss', INK, roll=.002, where=lambda q: q.x > .5)
    c.patch(g, 'glass', 0x3a414c, -.003, name='quarter')
    bay = on(TV, [(-.1, -.500), (.455, -.500), (.488, -.56), (.452, -1.50), (.40, -1.575), (-.1, -1.60)], [0, .02, .03, .05, .05, 0])
    c.hole(bay, TV, .30, 'trim', 0x101116, roll=.007, inward=(0, -1, 0))
    c.split((0, 1.13, -.455), (0, .30, 1))
    front = lambda q: (q - Vector((0, 1.13, -.455))).dot(Vector((0, .30, 1))) > 0
    # the roof itself is one carbon panel, let in between gloss black rails
    roof = on(TV, [(-.1, .255), (.30, .245), (.505, .195), (.520, -.10), (.505, -.405), (-.1, -.405)], [0, .1, .03, .3, .03, 0])
    g, r = c.hole(roof, TV, .010, 'gloss', INK, roll=.002)
    c.patch(g, 'carbon', 0xffffff, -.001, name='roof', uv=1)
    c.part('gloss', 0x101115, where=lambda f: front(f.calc_center_median()), name='rails')
    c.part('paint', P, where=lambda f: not front(f.calc_center_median()), name='buttress')
    s.part('paint', P, name='skin')
    X.enginework(c, bay, P)
    X.aero(s, P)
    X.mirrors(s, P)
    X.trims(s, c, P)
    return s, c


def assemble(P=0xffffff, level=3):
    """The whole outside. Returns (skins, wheel)."""
    with gather() as half: s, c = body(P, level)
    for q in [q for q in half if not len(q.F)]: print('EMPTY', q.name, q.slot); half.remove(q); Part.all.remove(q)
    half.mirror()
    X.middle(s, c, P)
    return s, c
