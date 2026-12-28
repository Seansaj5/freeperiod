"""The Everglades: animals, water plants, far tree islands, airboats, thatched huts, the boardwalk and two roadside stops.
Things in the water have their origin at the water line. Animals look along +z."""
from city_west_kit import *

GREY, PLANK, STRAW = 0xa79a88, 0x94806a, 0xb8a478


def skin3(col, k): return lin(shade(col, k))


def ringed(Z, n, col, belly=None, kind='skin', smooth=60, bend=None, cap=True, power=1.0, back=0):
    """A body from rings (z, half width, half height, y). belly: colour underneath."""
    R, C = [], []
    for z, w, h, y in Z:
        bx_ = bend(z) if bend else 0; r = []
        for i in range(n):
            a = i / n * TAU; c, s = math.cos(a), math.sin(a); r.append((bx_ + np.sign(c) * abs(c) ** power * w, y + np.sign(s) * abs(s) ** power * h * (1 - back * max(0, s) ** 3), z))
            t = .5 + .5 * s; C.append(lin(blend(belly, col, min(1, max(0, (t - .22) * 4)))) if belly is not None else lin(col))
        R.append(r)
    face(kind, np.array(C), np.array(R).reshape(-1, 3), [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(R) - 1) for j in range(n)] + ([tuple(range(n))[::-1], tuple(range((len(R) - 1) * n, len(R) * n))] if cap else []), smooth=smooth)


def gator_body(open_jaw):
    L = lv(); n = {2: 16, 1: 9, 0: 6}[L]; hide, belly = 0x3f4636, 0xb9b08a; bend = lambda z: -.17 * z * z * math.sin(min(1.4, -z * .8)) * 1.0 if z < 0 else 0
    Z = [(-2.35, .012, .02, .07), (-2.0, .05, .09, .11), (-1.55, .085, .125, .14), (-1.05, .14, .16, .18), (-.6, .23, .20, .22), (-.15, .34, .225, .25), (.3, .385, .235, .265), (.7, .34, .225, .27), (.98, .235, .175, .265), (1.18, .215, .15, .265)]
    ringed(Z if L else Z[::2] + [Z[-1]], n, hide, belly, 'rubber', 50, bend, power=.85, back=.18)
    if L:  # rows of keeled plates along the back that run together down the tail
        for i in range(24 if L == 2 else 9):
            z = .86 - i * (.125 if L == 2 else .33); w = np.interp(z, [q[0] for q in Z], [q[1] for q in Z]); y = np.interp(z, [q[0] for q in Z], [q[3] + q[2] * .82 for q in Z]); X = [-.55, -.2, .2, .55] if z > -.35 else [-.3, .3] if z > -1.1 else [0]
            for x in X: s = .05 if len(X) > 1 else .045; h = .045 if len(X) > 2 else .09 * (1 + z * .25); px = bend(z) + x * w; py = y - .10 * abs(x); face('rubber', shade(hide, .78 + .2 * hashy(i, x)), [(px - s, py, z + .05), (px + s, py, z + .05), (px + s * .6, py, z - .06), (px - s * .6, py, z - .06), (px, py + h, z - .045)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], smooth=20)
    J = [(0, .22, .115), (.16, .215, .10), (.34, .19, .065), (.55, .172, .052), (.74, .168, .05), (.86, .135, .04), (.93, .06, .02)]
    def jaw(up):
        m = 7 if L == 2 else 4; R = [[(math.cos(a) * w, up * math.sin(a) * h, z) for a in np.linspace(0, PI, m)] for z, w, h in (J if L else J[::2])]; loft(R if up > 0 else [r[::-1] for r in R], 'rubber', hide if up > 0 else blend(hide, belly, .75), closed=False, caps=False, smooth=60); face('rubber', hide, R[-1] if up > 0 else R[-1][::-1], [tuple(range(m))])
        Q = J if L else J[::2]
        for (a, w, _), (b, v, _) in zip(Q, Q[1:]): P = [(-w, 0, a), (w, 0, a), (v, 0, b), (-v, 0, b)]; qd(*(P if up > 0 else P[::-1]), 'skin', 0xd89a8a)
        if L == 2:
            for i in range(11):
                z = .2 + i * .065; w = np.interp(z, [q[0] for q in J], [q[1] for q in J]) * .93
                for s in (-1, 1): t = .035 + .02 * hashy(i, up); face('skin', 0xf2ead2, [(s * w - .012, 0, z - .012), (s * w + .012, 0, z - .012), (s * w, 0, z + .014), (s * w, -up * t, z)], [(0, 1, 3), (1, 2, 3), (2, 0, 3)] if up < 0 else [(1, 0, 3), (2, 1, 3), (0, 2, 3)])
    with at(0, .235, 1.12): jaw(-1)
    with at(0, .245, 1.12, rx=-.5 if open_jaw else -.02):
        jaw(1)
        for s in (-1, 1): ball(s * .115, .10, .12, .058, 'rubber', shade(hide, 1.1), 7, 5, (1, 1, 1.35)); L and ball(s * .150, .115, .135, .024, 'chrome', 0xd8b030, 6, 4)
        ball(0, .045, .84, .05, 'rubber', shade(hide, .8), 6, 4, (1.3, .8, 1))
    for z, d in ((.74, 1), (-.22, -1)):
        for s in (-1, 1):
            pipe([(s * .27, .25, z), (s * .47, .23, z - d * .06), (s * .53, .11, z + d * .02), (s * .53, .035, z + d * .06)], lambda t: .085 - .04 * t, 'rubber', shade(hide, .9), 7 if L == 2 else 4)
            if L: ball(s * .56, .03, z + .1, .075, 'rubber', shade(hide, .8), 6, 3, (1, .4, 1.3))
            if L == 2: [rod((s * .56 + q * .05, .03, z + .15), (s * .58 + q * .1, .012, z + .28), .018, 'rubber', shade(hide, .75), 4, .005) for q in (-1, 0, 1)]


@model('gator', reach=.5)
def gator(): gator_body(False)
@model('gator_open', reach=.5)
def gator_open():
    """The same with its jaws apart, cooling off."""
    gator_body(True)


@model('gator_swim')
def gator_swim():
    """What shows of one that floats: brows, nose and a row of plates. Origin at the water."""
    hide = 0x3f4636; ball(0, -.02, .12, .17, 'rubber', hide, 8, 5, (1, .5, 1.6)); ball(0, .0, .78, .07, 'rubber', hide, 6, 4, (1.2, .8, 1.3)); [(ball(s * .1, .07, .1, .055, 'rubber', shade(hide, 1.1), 6, 4), ball(s * .13, .085, .115, .022, 'chrome', 0xd8b030, 5, 3)) for s in (-1, 1)]
    ball(0, -.06, -.9, .3, 'rubber', hide, 8, 4, (1, .42, 2.6)); lv() and [face('rubber', shade(hide, .8), [(x + b - .05, y, z + .05), (x + b + .05, y, z + .05), (x + b, y, z - .07), (x + b, y + .07, z - .04)], [(0, 1, 3), (1, 2, 3), (2, 0, 3)]) for i in range(14) for x in ((-.1, .1) if i < 7 else (0,)) for z, y, b in [(-.35 - i * .17, .05 - max(0, i - 7) * .012, .16 * math.sin(i * .5) * (i > 6))]]


def bird(col, tip, bill, legs, size=1, neck='s', billcol=0xe0a030, bill_len=.17, crest=False, fish=False):
    L = lv(); n = {2: 10, 1: 6, 0: 4}[L]
    with at(0, 0, 0, s=size):
        for s in (-1, 1): pipe([(s * .05, .62, -.02), (s * .06, .34, .05), (s * .055, .02, 0)], .011, 'skin', legs, 4 if L == 2 else 3); L == 2 and [rod((s * .055, .015, 0), (s * .055 + math.sin(a) * .09, .008, math.cos(a) * .09), .007, 'skin', legs, 3) for a in (-.6, 0, .6, PI)]
        with at(0, .74, -.02, rx=.42): ringed([(-.40, .01, .01, -.02), (-.30, .055, .035, -.01), (-.12, .115, .105, 0), (.06, .12, .125, .01), (.2, .075, .09, .03), (.28, .03, .035, .06)], n, col, None, 'fabric')
        if L:
            for s in (-1, 1):
                with at(s * .02, .74, -.02, rx=.42): loft([[(s * (w + .01), y1, z), (s * (w + .028), (y0 + y1) / 2, z), (s * (w * .8 + .012), y0, z)][::-s] for z, w, y0, y1 in ((.16, .085, -.03, .08), (.02, .105, -.10, .1), (-.18, .085, -.10, .06), (-.40, .02, -.07, -.01))], 'fabric', shade(col, .93), closed=False, caps=False); loft([[(s * w, y1, z), (s * (w + .012), y0, z)][::-s] for z, w, y0, y1 in ((-.2, .105, -.11, -.04), (-.44, .03, -.10, -.03))], 'fabric', tip, closed=False, caps=False)
        N = [(0, .86, .16), (0, .97, .27), (0, 1.08, .20), (0, 1.18, .13), (0, 1.30, .15), (0, 1.37, .20)] if neck == 's' else [(0, .86, .16), (0, .92, .32), (0, .84, .46), (0, .66, .53), (0, .5, .55)] if neck == 'down' else [(0, .86, .15), (0, .95, .19), (0, 1.02, .21)]
        path = [tuple(p) for p in spline(N, 12 if L == 2 else 5)] if L else N; pipe(path, lambda t: .05 * (1 - t) + .024, 'fabric', col, n, cap=False); h = np.array(path[-1])
        with at(*h, rx=1.25 if neck == 'down' else .1):
            ball(0, .012, .03, .042, 'fabric', col, n, 5, (.85, .9, 1.5))
            if bill == 'curve': pipe([(0, .01, .08), (0, .0, .15), (0, -.03, .22), (0, -.075, .27)], lambda t: .014 * (1 - t) + .004, 'skin', billcol, 5)
            elif bill == 'spoon': bx(-.014, .014, -.005, .008, .07, .22, 'skin', billcol); ball(0, 0, .25, .034, 'skin', billcol, 7, 3, (1, .22, 1.2))
            else: rod((0, .008, .07), (0, 0, .08 + bill_len), .016, 'skin', billcol, 5, .003)
            L and [ball(s * .031, .022, .045, .008, 'chrome', 0xf0d040, 5, 3) for s in (-1, 1)]; crest and L and [rod((0, .035, .0), (0, .03 + i * .01, -.16 - i * .02), .008, 'fabric', 0x2a3038, 3, .002) for i in (0, 1)]
            fish and L and ball(0, -.01, .2, .03, 'chrome', 0xc0c8cc, 6, 4, (2.2, .8, .6))


@model('egret', reach=.4)
def egret(): bird(0xf6f6f2, 0xe8e8e4, 'dagger', 0x26241f)
@model('egret_fishing', reach=.4)
def egret_fishing(): bird(0xf6f6f2, 0xe8e8e4, 'dagger', 0x26241f, neck='down')
@model('heron', reach=.4)
def heron(): bird(0x7d8fa2, 0x2f3844, 'dagger', 0x6a6050, 1.18, billcol=0xd8a040, bill_len=.2, crest=True, fish=True)
@model('ibis', reach=.4)
def ibis(): bird(0xf4f2ec, 0x1c1e22, 'curve', 0xd8705a, .72, neck='down', billcol=0xd8705a)
@model('spoonbill', reach=.4)
def spoonbill(): bird(0xf0a0b4, 0xe05a80, 'spoon', 0xc05a60, .85, neck='down', billcol=0xb8b49a)


@model('anhinga', reach=.4)
def anhinga():
    """A snakebird drying its wings on a stump. Stands on the water, 1.6 m."""
    turn([(.16, -.8), (.13, .1), (.12, .42), (.07, .5)], 8 if lv() == 2 else 5, 'bark', 0x8a8274); 
    with at(0, .62, 0, rx=-.9): ringed([(-.3, .02, .02, 0), (-.16, .06, .05, 0), (0, .085, .085, 0), (.18, .06, .06, 0), (.28, .025, .025, 0)], 8 if lv() == 2 else 5, 0x1a1c22, None, 'fabric')
    pipe([(0, .84, .06), (.03, 1.0, .1), (-.02, 1.14, .06), (.0, 1.22, .12)], lambda t: .026 - .01 * t, 'fabric', 0x2a2620, 6); rod((0, 1.22, .12), (0, 1.27, .28), .012, 'skin', 0xd8b050, 4, .003)
    for s in (-1, 1):
        for i in range(8 if lv() == 2 else 4): m = 8 if lv() == 2 else 4; u = i / (m - 1); a = (s * (.1 + u * .5), .86 + .06 * math.sin(u * 3), 0); b = (s * (.12 + u * .72), .46 + .24 * u * u, -.04); w = .055 * 8 / m; qd((a[0] - w * .5, a[1], a[2]), (a[0] + w * .5, a[1], a[2]), (b[0] + w * .6, b[1], b[2]), (b[0] - w * .6, b[1], b[2]), 'fabric', shade(0x20222a, .8 + .5 * (i % 2)), both=True)
        pipe([(s * .06, .84, .01), (s * .36, .93, .02), (s * .64, .9, 0)], .022, 'fabric', 0xb8bcc4, 5)


@model('vulture', reach=.4)
def vulture():
    """Hunched on a pole top or a fence."""
    with at(0, .26, 0, rx=-.95): ringed([(-.3, .05, .02, 0), (-.18, .10, .07, 0), (0, .15, .14, 0), (.16, .11, .11, .01), (.25, .04, .05, .03)], 9 if lv() == 2 else 5, 0x1c1a1e, None, 'fabric')
    pipe([(0, .46, .06), (0, .54, .12), (0, .53, .18)], lambda t: .04 - .012 * t, 'skin', 0x9a4038, 6); rod((0, .53, .19), (0, .49, .27), .016, 'skin', 0xe8dcc0, 4, .004)
    for s in (-1, 1): rod((s * .05, .14, .02), (s * .05, 0, .04), .014, 'skin', 0xb8b0a0, 4); lv() and loft([[(s * .10, .44, .02), (s * .17, .3, .03), (s * .13, .1, -.12)][::-s], [(s * .06, .42, -.1), (s * .12, .26, -.14), (s * .08, .02, -.24)][::-s]], 'fabric', 0x26242a, closed=False, caps=False)


@model('log_turtles', reach=.6)
def log_turtles():
    """A fallen trunk half under water with a row of sliders in the sun."""
    pipe([(-2.2, -.12, 0), (-1, .06, .1), (.4, .12, 0), (1.7, .02, -.12), (2.3, -.2, -.2)], lambda t: .19 - .07 * t, 'bark', 0x8d8474, 9 if lv() == 2 else 5); lv() and rod((-.9, .1, .1), (-1.2, .75, .35), .05, 'bark', 0x8d8474, 5, .015)
    for i, x in enumerate((-.6, 0, .55, 1.15)):
        with at(x, .28 - .06 * abs(x - .2), .02, .4 * math.sin(i * 2), s=.9 + .3 * hashy(i)):
            ball(0, 0, 0, .15, 'stone', 0x3a4030, 9 if lv() == 2 else 5, 5, (.8, .5, 1)); lv() and (ball(0, .03, .18, .04, 'skin', 0x5a6a34, 6, 4, (.8, .8, 1.2)), [ball(s * .11, -.03, z, .035, 'skin', 0x4a5a30, 5, 3, (1.3, .5, 1)) for s in (-1, 1) for z in (.1, -.1)])


# ---------------------------------------------------------------- plants

@model('lilies', leaf=True)
def lilies():
    """Pads on the water with a few white flowers, 3 m across."""
    k = {2: 22, 1: 12, 0: 5}[lv()]; m = {2: 11, 1: 6, 0: 4}[lv()]
    for i in range(k):
        a, d = i * 2.4, 1.55 * math.sqrt((i + .4) / k); r = (.14 + .15 * hashy(i, 1)) * (1.5 if lv() == 0 else 1); x, z, t = math.cos(a) * d, math.sin(a) * d, hashy(i, 2) * TAU; y = .015 + .01 * (i % 3); c = blend(0x3f7a34, 0x86953a, hashy(i, 3)); red = hashy(i, 4) < .15
        V = [(x, y, z)] + [(x + math.cos(t + .16 + (TAU - .32) * j / m) * r, y + (.02 * hashy(i, j) if lv() == 2 else 0), z - math.sin(t + .16 + (TAU - .32) * j / m) * r) for j in range(m + 1)]; face('leaf', 0x8a5a34 if red else c, V, [(0, j + 1, j + 2) for j in range(m)], smooth=80)
    if lv():
        for i in range(3):
            x, z = math.cos(i * 2.2 + 1) * .9, math.sin(i * 2.2 + 1) * .8
            for q in range(10 if lv() == 2 else 5): a = q * TAU / (10 if lv() == 2 else 5); e = .5 + .5 * (q % 2); p = (x + math.cos(a) * .1, .05 + .06 * e, z + math.sin(a) * .1); s = (math.sin(a) * .028, 0, -math.cos(a) * .028); qd((x, .03, z), (p[0] + s[0] - math.cos(a) * .04, p[1] - .02, p[2] + s[2] - math.sin(a) * .04), p, (p[0] - s[0] - math.cos(a) * .04, p[1] - .02, p[2] - s[2] - math.sin(a) * .04), 'leaf', 0xf6eef0)
            ball(x, .07, z, .03, 'leaf', 0xf0c83a, 5, 3)


def blade(p, d, h, w, lean, col, kind='leaf', sway=.5, tip=None):
    """One long leaf: root p, compass direction d, height h."""
    dx, dz = math.cos(d), math.sin(d); m = 3 if lv() == 2 else 2 if lv() == 1 else 1; V, S, C = [], [], []
    for i in range(m + 1):
        t = i / m; x, y, z = p[0] + dx * lean * t * t, p[1] + h * t * (1 - .15 * lean / max(h, .1) * t), p[2] + dz * lean * t * t; q = w * (1 - t) ** .7 if i < m else 0; V += [(x - dz * q, y, z + dx * q), (x + dz * q, y, z - dx * q)] if i < m else [(x, y, z)]; S += [sway * t] * (2 if i < m else 1); C += [lin(blend(shade(col, .7), tip or shade(col, 1.15), t))] * (2 if i < m else 1)
    F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(m - 1)] + [(2 * m - 2, 2 * m - 1, 2 * m)]; face(kind, np.array(C), V, F, sway=np.array(S), smooth=80)


@model('cattails', leaf=True)
def cattails():
    for i in range({2: 26, 1: 13, 0: 6}[lv()]): a = i * 2.4; d = .5 * math.sqrt(hashy(i)); blade((math.cos(a) * d, -.4, math.sin(a) * d), a + hashy(i, 2), 1.7 + .7 * hashy(i, 3), .016 * (1 if lv() == 2 else 2.2), .25 + .4 * hashy(i, 4), 0x6f8a3c)
    if lv(): [(rod((x, -.4, z), (x * 1.1, y, z * 1.1), .008, 'leaf', 0x8a8a4a, 3), rod((x * 1.1, y, z * 1.1), (x * 1.12, y + .24, z * 1.12), .028, 'bark', 0x5a3a20, 6, .024, cap=True)) for x, z, y in ((.1, .2, 1.7), (-.25, .05, 1.95), (.3, -.15, 1.6), (-.05, -.3, 1.8))]


@model('palmetto', leaf=True)
def palmetto():
    """Saw palmetto: a knee-high thicket of stiff fans, 2.4 m across."""
    for i in range({2: 15, 1: 9, 0: 5}[lv()]):
        a = i * 2.4; d = 1.0 * math.sqrt((i + .3) / 15); h = .55 + .6 * hashy(i, 1); x, z = math.cos(a) * d, math.sin(a) * d; r = .42 + .16 * hashy(i, 2); t = np.array([math.cos(a) * .75, .85, math.sin(a) * .75]); t /= np.linalg.norm(t); u = np.cross(t, (0, 1, 0)); u /= np.linalg.norm(u); f = np.cross(u, t); p = np.array([x, h, z]); col = blend(0x5f8a3e, 0x8f9a4a, hashy(i, 3))
        lv() == 2 and rod((x * .5, 0, z * .5), p, .012, 'leaf', 0x7a8a40, 3); n = {2: 13, 1: 7, 0: 4}[lv()]; V, F, S, C = [], [], [], []
        for j in range(n):
            b = (j / (n - 1) - .5) * 4.0; dirv = t * math.cos(b) + u * math.sin(b); sd = (-t * math.sin(b) + u * math.cos(b)) * r * (.075 if lv() == 2 else .15 if lv() == 1 else .24); L = r * (1 - .15 * abs(b) / 2); m = len(V)
            V += [p, p + dirv * L * .55 + sd + f * .02, p + dirv * L - np.array([0, .05, 0]), p + dirv * L * .55 - sd + f * .02]; F.append((m, m + 1, m + 2, m + 3)); S += [.1, .25, .45, .25]; C += [lin(shade(col, .75)), lin(col), lin(shade(col, 1.15)), lin(col)]
        face('leaf', np.array(C), V, F, sway=np.array(S), smooth=60)


def foliage(P, size, cols, sway=.12, seed=0, flat=.55, slim=False):
    """Loose leaf masses: quads round given centres [(x, y, z, r)], turned outwards so that they take the light like a crown. slim: single pointed leaves, for
    trees one stands beside."""
    V, F, C = [], [], []
    for i, (x, y, z, r, n) in enumerate(P):
        for j in range(n):
            u, v, w = hashy(i, j, seed), hashy(j, i, seed + 1), hashy(i + j, j, seed + 2); a = u * TAU; e = math.asin(min(1, max(-1, v * 1.5 - .5))); d = np.array([math.cos(a) * math.cos(e), math.sin(e), math.sin(a) * math.cos(e)]); p = np.array([x, y, z]) + d * np.array([r, r * flat, r]) * (.7 + .35 * w)
            q = d + np.array([hashy(i, j, 7) - .5, .35 * hashy(i, j, 8), hashy(i, j, 9) - .5]) * 1.1; q /= np.linalg.norm(q); s = np.cross(q, (.3, 1, .2)); s /= np.linalg.norm(s); t = np.cross(q, s); k = size * (.6 + .7 * hashy(i, j, 6)); m = len(V); b = math.cos(j * 2.4) * s + math.sin(j * 2.4) * t; o = np.cross(q, b); V += [p - b * k * 1.5, p - o * k * .55 - b * k * .1, p + b * k * 1.5 - q * k * .5, p + o * k * .55 - b * k * .1] if slim else [p - s * k - t * k * .45, p + s * k * .55 - t * k, p + s * k + t * k * .5, p - s * k * .4 + t * k]; F.append((m, m + 1, m + 2, m + 3)); g = lin(shade(cols[int(hashy(i, j, 5) * len(cols))], (.62 + .5 * (d[1] * .5 + .5)) * (.85 + .3 * w))); C += [g] * 4
    face('leaf', np.array(C), V, F, sway=sway, smooth=0)


def island(trees, trunk, cols, k0):
    """trees: [(x, z, height, crown radius)]."""
    L = lv(); P = []
    for i, (x, z, h, r) in enumerate(trees):
        if L or i % 2 == 0: rod((x, -.8, z), (x + .3 * hashy(i), h * .8, z), .34 * h / 12, 'bark', trunk, 5 if L == 2 else 3, .1)
        m = {2: 3, 1: 2, 0: 1}[L]
        for j in range(m): a = i + j * 2.1; q = r * (.42 if m > 1 else 0); P.append((x + math.cos(a) * q, h * (.72 + .16 * j / m), z + math.sin(a) * q, r * (.72 if m > 1 else 1.05), {2: k0 * 2 // 3, 1: k0 // 3, 0: max(5, k0 // 5)}[L]))
    foliage(P, {2: .6, 1: .85, 0: 1.35}[L], cols)
    return P


@model('dome', leaf=True, reach=4)
def dome():
    """A cypress dome 34 m wide for the middle distance and beyond: tall in the deep middle, low round the edge, hung with moss."""
    T = []
    for i in range(26): a = i * 2.4; d = 3.1 * math.sqrt(i); T.append((math.cos(a) * d * 1.15, math.sin(a) * d, 17 - d * .55 + 2.4 * hashy(i, 3), 2.0 + .7 * hashy(i, 4)))
    P = island(T, 0xa09a8c, [0x5f7d42, 0x71894a, 0x4f6d3a, 0x86944f], 30)
    if lv():
        for i, (x, y, z, r, n) in enumerate(P):
            for j in range(3 if lv() == 2 else 1): a = hashy(i, j) * TAU; q = r * .8; w = .16 + .12 * hashy(j, i); l = 1.2 + 1.8 * hashy(i, j, 2); px, pz = x + math.cos(a) * q, z + math.sin(a) * q; face('leaf', 0x9aa58c, [(px - w, y - .3, pz), (px + w, y - .3, pz + .1), (px + .1, y - l, pz)], [(0, 2, 1)], sway=np.array([0, 0, .5]))


@model('hammock', leaf=True, reach=4)
def hammock():
    """An island of broad-leaved trees and cabbage palms on the horizon, 44 by 20 m."""
    T = [((hashy(i, 1) - .5) * 40, (hashy(i, 2) - .5) * 15, 0, 0) for i in range(24)]; T = [(x, z, (6.0 + 3.6 * hashy(i, 3)) * (1 - (abs(x) / 24) ** 2 * .5), 2.7 + .9 * hashy(i, 4)) for i, (x, z, _, _) in enumerate(T)]; island(T, 0x6a5c4c, [0x3f6a34, 0x4f7a3a, 0x365c30, 0x5f8440], 26)
    P = [(x, .8, z, 2.0, {2: 14, 1: 6, 0: 2}[lv()]) for x, z in [(math.cos(a) * 21, math.sin(a) * 9) for a in np.linspace(0, TAU, 13)[:-1]]]; foliage(P, {2: .5, 1: .8, 0: 1.2}[lv()], [0x55803c, 0x47703a], flat=.8)
    if lv():
        for x, z, h in ((-15, 5, 11), (-4, 7.5, 12.4), (9, 6, 11.6), (17, -3, 10.4)):
            rod((x, 0, z), (x + .3, h, z), .2, 'bark', 0x8a7c6a, 5, .14)
            for i in range(14 if lv() == 2 else 7): a = i * 2.4; e = .9 - 1.5 * hashy(i, h); d = np.array([math.cos(a) * math.cos(e), math.sin(e), math.sin(a) * math.cos(e)]); p = np.array([x + .3, h, z]); s = np.array([-math.sin(a), 0, math.cos(a)]) * .5; face('leaf', shade(0x5f8a3e, .8 + .4 * hashy(i, x)), [p, p + d * 1.1 + s, p + d * 2.0 - (0, .4, 0), p + d * 1.1 - s], [(0, 1, 2, 3)], sway=.3)


@model('snag')
def snag():
    """A dead cypress, silver and bare."""
    n = 8 if lv() == 2 else 4; pipe([(0, -.8, 0), (.05, 2, .05), (-.1, 5, 0), (.12, 8.6, .1)], lambda t: .3 * (1 - t) ** 1.4 + .05, 'bark', 0xb4ada0, n)
    for i in range(8 if lv() == 2 else 4): a, y = i * 2.4, 3.4 + i * (.62 if lv() == 2 else 1.2); l = 1.7 - i * .12; pipe([(0, y, 0), (math.cos(a) * l * .6, y + .35, math.sin(a) * l * .6), (math.cos(a) * l, y + .9, math.sin(a) * l)], lambda t: .07 * (1 - t) + .012, 'bark', 0xb4ada0, 5 if lv() == 2 else 3)


@model('knees')
def knees():
    """Cypress knees standing out of the water, 2 m across."""
    for i in range(11 if lv() == 2 else 6): a = i * 2.4; d = .25 + .28 * math.sqrt(i); h = .35 + .5 * hashy(i, 2); turn([(.13, -.4), (.10, h * .3), (.065, h * .75), (.03, h)], 7 if lv() == 2 else 4, 'bark', [0x6a5c4a, 0x7f7058, 0x9a7a5c, 0xa8805e], math.cos(a) * d, math.sin(a) * d)


# ---------------------------------------------------------------- built things

def planks(x0, x1, z0, z1, y, along='z', col=PLANK, w=.2, t=.05):
    """A floor of boards; along: which way you walk (boards lie across)."""
    L = (z1 - z0) if along == 'z' else (x1 - x0); n = max(1, round(L / w)) if lv() == 2 else max(1, round(L / 1.2)) if lv() else 1
    for i in range(n):
        a, b = L * i / n, L * (i + 1) / n - (.012 if lv() == 2 else 0); c = shade(col, .86 + .26 * hashy(i, L))
        if along == 'z': bx(x0, x1, y - t, y, z0 + a, z0 + b, 'wood', c, 'b')
        else: bx(x0 + a, x0 + b, y - t, y, z0, z1, 'wood', c, 'b')


def pile(x, z, y0, y1, r=.11, col=0x7f7362): cyl(x, z, y0, y1, r, 8 if lv() == 2 else 4, 'bark', col, r * .9)


@model('boardwalk')
def boardwalk():
    """Six metres of walkway on piles, running away from the front: z 0 to -6, deck at 1.1 above the water."""
    planks(-.95, .95, -6, 0, 1.1); [bx(s * .8 - .05, s * .8 + .05, .87, 1.05, -6, 0, 'wood', 0x7a6a56, 't') for s in (-1, 1)]
    for z in (-.1, -3.05): 
        for s in (-1, 1): pile(s * .95, z, -2.0, 2.12, .075)
        bx(-1.05, 1.05, .72, .88, z - .05, z + .05, 'wood', 0x7a6a56)
    for s in (-1, 1): bx(s * .95 - .07, s * .95 + .07, 2.1, 2.15, -6, 0, 'wood', GREY); lv() and [bx(s * .95 - .02, s * .95 + .02, y, y + .1, -6, 0, 'wood', GREY) for y in (1.36, 1.7)]


@model('lookout')
def lookout():
    """The end of the walk: a platform with benches and a shingled roof. 6 x 6 m, front at z = 0."""
    planks(-3, 3, -6, 0, 1.1); [pile(x, z, -2, 4.0, .1) for x in (-2.9, 2.9) for z in (-.1, -5.9)]; [pile(x, -3, -2, 1.0, .1) for x in (-2.9, 0, 2.9)]
    for a, b in (((-2.9, -5.9), (2.9, -5.9)), ((-2.9, -.1), (-2.9, -5.9)), ((2.9, -5.9), (2.9, -.1)), ((-2.9, -.1), (-1, -.1)), ((1, -.1), (2.9, -.1))): railing((a[0], 1.1, a[1]), (b[0], 1.1, b[1]), 1.0, GREY, .16, 'wood', thin=.016)
    hip(-3, 3, -6, 0, 4.0, 1.5, .6, 0x8a7a66, fascia=0x7a6a56, kind='wood'); lv() and [(slab(x0, x1, 1.5, 1.56, z0, z1, 'wood', GREY, .01), ) for x0, x1, z0, z1 in ((-2.6, 2.6, -5.6, -5.2), (-2.6, -2.2, -5.0, -1.4))]
    slab(1.6, 2.7, 1.9, 2.0, -3.6, -2.9, 'wood', GREY, .01); lv() and [bx(x, x + .06, 1.1, 1.9, -3.3, -3.2, 'wood', GREY) for x in (1.8, 2.5)]


@model('dock')
def dock():
    """A landing 2.4 m wide, 16 long, from z 0 to -16; deck .7 above the water."""
    planks(-1.2, 1.2, -16, 0, .7); [pile(s * 1.15, z, -1.8, 1.25, .12) for s in (-1, 1) for z in (-.3, -4.2, -8.1, -12, -15.8)]; [bx(s * 1.05 - .06, s * 1.05 + .06, .46, .64, -16, 0, 'wood', 0x7a6a56, 't') for s in (-1, 1)]
    if lv() == 2: [pipe([(s * 1.15 + math.cos(a) * .15, .95 + .05 * math.sin(a * 2), z + math.sin(a) * .15) for a in np.linspace(0, TAU, 9)[:-1]], .025, 'fabric', 0xd8d0b8, 5, closed=True) for s, z in ((1, -4.2), (-1, -12))]


def thatch(w, d, y, h, layers=6, col=STRAW, over=.7):
    """A gabled palm-thatch roof, ridge along x, laid in shaggy courses."""
    n = {2: layers, 1: 3, 0: 1}[lv()]; W, D = w / 2 + over, d / 2 + over; dy = over * h / (d / 2)
    for s in (-1, 1):
        for k in range(n):
            t0, t1 = k / n, min(1, (k + 1.35) / n); lift = .11 if lv() == 2 else 0; a = lambda t, e: (y - dy + (h + dy) * t + e, s * D * (1 - t)); m = {2: max(8, round(2 * W / .24)), 1: 6, 0: 1}[lv()]
            (y0, z0), (y1, z1) = a(t0, lift), a(t1, .02)
            for i in range(m):
                u, v = -W + 2 * W * i / m, -W + 2 * W * (i + 1) / m; c = shade(col, .80 + .36 * hashy(i, k, s) if lv() == 2 else .93 + .08 * hashy(i, k, s)); j = .10 * hashy(i, k, 7) * (lv() == 2); P = [(u, y0 - j, z0 + s * j * .8), (v, y0 - j, z0 + s * j * .8), (v, y1, z1), (u, y1, z1)]; qd(*(P if s > 0 else [P[1], P[0], P[3], P[2]]), 'wood', c)
                if lv() == 2: M0 = (u + v) / 2; F = [(u, y0 - j, z0 + s * j * .8), (M0, y0 - j - .16, z0 + s * (j + .1)), (v, y0 - j, z0 + s * j * .8)]; face('wood', shade(c, .8), F if s < 0 else F[::-1], [(0, 1, 2), (2, 1, 0)])
        P = [(-W, y - dy - .05, s * D * .98), (W, y - dy - .05, s * D * .98), (W, y + h - .08, 0), (-W, y + h - .08, 0)]; qd(*(P[::-1] if s > 0 else P), 'wood', shade(col, .55))
        face('wood', shade(col, .7), [(s * W * .985, y - dy, D * .97), (s * W * .985, y - dy, -D * .97), (s * W * .985, y + h, 0)][::s], [(0, 1, 2)]) if lv() == 0 else None
    pipe([(-W - .1, y + h + .08, 0), (0, y + h + .13, 0), (W + .1, y + h + .08, 0)], .15, 'wood', shade(col, .85), 6 if lv() == 2 else 3, cap=True)
    if lv(): [rod((x, y + h + .2, -.35), (x, y + h - .25, .5), .03, 'bark', 0x8a7a62, 4) for x in np.linspace(-W + .3, W - .3, 5)]


@model('chickee', reach=1.6)
def chickee():
    """A chickee: cypress posts, a raised sleeping floor and a steep palm-thatch roof. 5 x 4 m, middle at the origin."""
    [pile(x, z, 0, 2.6, .09, 0xa08c70) for x in (-2.2, 0, 2.2) for z in (-1.6, 1.6)]; [bx(-2.6, 2.6, 2.45, 2.57, z - .05, z + .05, 'wood', 0x8a7658) for z in (-1.6, 1.6)]; lv() and [bx(x - .05, x + .05, 2.5, 2.6, -1.9, 1.9, 'wood', 0x8a7658) for x in (-2.2, 0, 2.2)]
    planks(-2.2, 2.2, -1.5, .6, .75, 'x', 0xa08a68, .24); thatch(4.6, 3.6, 2.6, 1.9)
    if lv() == 2: cb(-1.4, .75, -.6, .9, .1, 1.3, 'fabric', 0xc8482f); cb(-1.4, .85, -.6, .9, .03, .2, 'fabric', 0xf0c83a); cyl(.9, -.8, .75, 1.05, .17, 9, 'wood', 0xb08a50, .22, cap=''); cyl(1.4, -.3, .75, 1.0, .14, 9, 'plaster', 0xa0563e, .1)


@model('chickee_long', reach=1.6)
def chickee_long():
    """The long cooking and meeting roof, 9 x 5.5 m, tables under it."""
    [pile(x, z, 0, 2.7, .1, 0xa08c70) for x in (-4, -1.35, 1.35, 4) for z in (-2.3, 2.3)]; [bx(-4.5, 4.5, 2.55, 2.68, z - .06, z + .06, 'wood', 0x8a7658) for z in (-2.3, 2.3)]; thatch(8.6, 5, 2.7, 2.6, 7)
    for x in (-2.4, 1.2): planks(x - 1.1, x + 1.1, -.4, .4, .78, 'x', 0xa08a68, .22); lv() and ([bx(x + q - .04, x + q + .04, 0, .73, -.3, .3, 'wood', 0x8a7658) for q in (-.9, .9)], [bx(x - 1.1, x + 1.1, .42, .47, z - .14, z + .14, 'wood', 0xa08a68) for z in (-.85, .85)], [bx(x + q - .04, x + q + .04, 0, .42, z - .1, z + .1, 'wood', 0x8a7658) for q in (-.8, .8) for z in (-.85, .85)])


@model('campfire')
def campfire():
    """Logs like the spokes of a wheel, a pot on a tripod, embers."""
    for i in range(6): a = i * PI / 3; rod((math.cos(a) * .22, .1, math.sin(a) * .22), (math.cos(a) * 1.15, .07, math.sin(a) * 1.15), .08, 'bark', 0x6a5a48, 6 if lv() == 2 else 4, cap=True)
    ball(0, .03, 0, .3, 'lamp', 0xff7a2a, 8, 4, (1, .5, 1)); lv() and ([rod((math.cos(a) * .7, 0, math.sin(a) * .7), (0, 1.5, 0), .025, 'bark', 0x7a6a56, 4) for a in (0, 2.1, 4.2)], rod((0, 1.45, 0), (0, .85, 0), .008, 'metal', DARK, 3), turn([(.1, .5), (.2, .58), (.22, .75), (.19, .83)], 10, 'metal', 0x26282c, cap=''))


@model('canoe', reach=.5)
def canoe():
    """A cypress dugout with a pole in it, drawn up on the bank or afloat."""
    n = 7 if lv() == 2 else 5; R = [[(math.cos(a) * w, y + (1 - math.sin(a) ** .8) * h, z) for a in np.linspace(0, PI, n)] for z, w, y, h in ((-2.9, .08, .22, .16), (-2.2, .28, .06, .3), (0, .38, 0, .34), (2.2, .28, .06, .3), (2.9, .08, .24, .18))]
    loft([r[::-1] for r in R], 'wood', 0x7a5a3a, closed=False, caps=False); loft([[(x * .9, y + .03, z) for x, y, z in r] for r in R], 'wood', 0x5a4028, closed=False, caps=False); rod((.1, .3, -2.4), (-.05, .4, 2.8), .02, 'wood', 0xb09870, 4)


@model('airboat', reach=.9)
def airboat():
    """A tour airboat: flat hull, two rows of seats, the driver's perch, engine, fan in its cage and twin rudders. Tint: hull. Nose +z."""
    L = lv(); H = [[(-1.15, .52, z), (-1.05, y, z), (1.05, y, z), (1.15, .52, z)] for z, y in ((-2.6, .02), (1.4, .02), (2.3, .16), (2.9, .46))]; loft([h[::1] for h in H], 'metal', 0xffffff, closed=False, caps=False, tint=1); face('metal', WHITE, [(-1.15, .52, -2.6), (1.15, .52, -2.6), (1.05, .02, -2.6), (-1.05, .02, -2.6)], [(0, 1, 2, 3)], tint=1); qd((-1.08, .2, 2.0), (1.08, .2, 2.0), (1.08, .2, -2.5), (-1.08, .2, -2.5), 'metal', 0x9a9ea0); L and [bx(s * 1.12 - .04, s * 1.12 + .04, .5, .56, -2.6, 2.7, 'metal', 0xc8ccce) for s in (-1, 1)]
    qd((-1.12, .5, 2.86), (1.12, .5, 2.86), (1.08, .22, 1.9), (-1.08, .22, 1.9), 'metal', 0xb0b4b4)
    for z in (1.0, .1): slab(-.9, .9, .55, .66, z - .25, z + .25, 'fabric', 0xc83a30, .03); slab(-.9, .9, .66, 1.05, z - .32, z - .22, 'fabric', 0xc83a30, .03); L and [bx(x - .03, x + .03, .2, .55, z - .2, z + .2, 'metal', 0x4a4e52) for x in (-.7, .7)]
    slab(-.3, .3, 1.45, 1.55, -.95, -.5, 'fabric', 0x26282c, .03); slab(-.3, .3, 1.55, 2.05, -1.03, -.93, 'fabric', 0x26282c, .03); [rod((x, .2, z), (x * .8, 1.45, z * .9 - .08), .025, 'metal', 0xd8dadc, 5 if L == 2 else 3) for x in (-.35, .35) for z in (-.4, -1.0)]
    cb(0, .75, -1.45, .55, .5, .7, 'metal', 0x5a5e62); L and [cb(s * .36, .85, -1.45, .2, .28, .6, 'metal', 0xb84a30) for s in (-1, 1)]; [rod((x, .2, -1.45), (x, .8, -1.45), .03, 'metal', 0x4a4e52, 4) for x in (-.3, .3)]
    c, R = 1.35, 1.02; m = {2: 24, 1: 12, 0: 8}[L]  # the cage
    for z, r in ((-1.75, R), (-2.3, R)): pipe([(math.cos(a) * r, c + math.sin(a) * r, z) for a in np.linspace(0, TAU, m + 1)[:-1]], .028, 'metal', 0xe0e2e2, 5 if L == 2 else 3, closed=True)
    if L:
        for z in (-1.75, -2.3):
            for r in ((.3, .55, .8) if L == 2 else (.55,)): pipe([(math.cos(a) * r, c + math.sin(a) * r, z) for a in np.linspace(0, TAU, m + 1)[:-1]], .008, 'metal', 0xd0d2d2, 3, closed=True)
            for i in range(12 if L == 2 else 6): a = i * TAU / (12 if L == 2 else 6); rod((0, c, z), (math.cos(a) * R, c + math.sin(a) * R, z), .008, 'metal', 0xd0d2d2, 3)
        [rod((math.cos(a) * R, c + math.sin(a) * R, -1.75), (math.cos(a) * R, c + math.sin(a) * R, -2.3), .018, 'metal', 0xe0e2e2, 4) for a in np.arange(0, TAU, PI / 4)]
        for k in range(3): a = k * TAU / 3 + .4; rod((0, c, -2.02), (math.cos(a) * .95, c + math.sin(a) * .95, -2.02), .07, 'wood', 0x8a5a34, 4, .04)
    for x in (-.42, .42): slab(x - .02, x + .02, .5, 2.25, -2.95, -2.42, 'metal', WHITE, .01, tint=1)
    if L == 2: [rod((s * .55, 1.0, -.7), (s * .55, 1.6, -.6), .018, 'chrome', 0xd8dadc, 4) for s in (-1, 1)]; cb(.5, 1.05, 2.4, .1, .1, .1, 'metal', DARK); rod((-1.05, .56, 2.5), (-1.05, 2.4, 2.4), .015, 'metal', 0xd8dadc, 4); face('fabric', 0xf0803a, [(-1.05, 2.4, 2.4), (-1.05, 2.15, 2.4), (-1.05, 2.27, 2.0)], [(0, 1, 2), (2, 1, 0)])


def shack_wall(x0, x1, y0, y1, items, col, tint=1): facade(x0, x1, y0, y1, items, 'wood', col, tint, .4)


@model('jack', reach=1.6)
def jack():
    """Gator Jack's: a boarded shop with a tin roof, a deep porch full of things for sale, a ticket window. 17 x 11 m."""
    planks(-8.5, 8.5, 0, 3.2, .5, 'x', PLANK, .24); bx(-8.5, 8.5, 0, .45, -8, 3.1, 'wood', 0x6a5a48, 'tb'); W = 0xd8c69a
    shack_wall(-8.5, 8.5, .5, 4.0, [dict(x=-5.6, y=1.5, w=2.6, h=1.3, k='slide', n=(2, 1), trim=0x2f6b44), dict(x=-1.8, y=.5, w=1.9, h=2.3, k='double', dc=0x2f6b44, light=.0, trim=0x2f6b44), dict(x=2.0, y=1.5, w=2.2, h=1.3, k='slide', n=(2, 1), trim=0x2f6b44), dict(x=6.0, y=1.5, w=2.2, h=1.2, k='void')], W)
    lv() and (reveal(4.9, 1.5, 7.1, 2.7, .8, 'wood', 0x9a8458), qd((4.9, 1.5, -.8), (7.1, 1.5, -.8), (7.1, 2.7, -.8), (4.9, 2.7, -.8), 'wood', 0x7a4a30), slab(4.7, 7.3, 1.42, 1.5, -.1, .4, 'wood', 0xa88a5c, .02), cb(6, 2.6, -.4, .5, .05, .2, 'lamp', 0xffe0a0, 't'))
    walls = [('l', 8, [dict(x=0, y=1.5, w=2, h=1.2, k='slide', n=(2, 1), trim=0x2f6b44)]), ('r', 8, [dict(x=1, y=1.5, w=2, h=1.2, k='slide', n=(2, 1), trim=0x2f6b44)])]
    for k, d, o in walls:
        with side(k, 17, 8): shack_wall(-d / 2, d / 2, 0, 4.0, o, W)
    with side('k', 17, 8): shack_wall(-8.5, 8.5, 0, 4.0, [dict(x=2, y=.5, w=1.1, h=2.2, k='door', dc=0x6a5a48)], W)
    gable(-8.5, 8.5, -8, 0, 4.0, 2.0, .5, 0xb8c0be, kind='metal', wall=('wood', W), wt=1); qd((-8.9, 3.05, 3.5), (8.9, 3.05, 3.5), (8.9, 3.95, -.1), (-8.9, 3.95, -.1), 'metal', 0xb0b8b6, uv='m'); lv() and (qd((-8.9, 2.98, -.1), (8.9, 2.98, -.1), (8.9, 2.98, 3.45), (-8.9, 2.98, 3.45), 'wood', 0x9a845c), bx(-8.9, 8.9, 2.92, 3.08, 3.42, 3.5, 'wood', 0x2f6b44))
    [bx(x - .08, x + .08, .5, 2.95, 3.0, 3.16, 'wood', 0x2f6b44, 'tb') for x in (-8.3, -4.6, -.8, 1.6, 5, 8.3)]; [railing((a, .5, 3.1), (b, .5, 3.1), .9, 0xd8c69a, .16, 'wood', thin=.018) for a, b in ((-8.2, -4.7), (-4.5, -.9), (5.1, 8.2))]
    for i in range(3 if lv() else 1): slab(-.7, 1.5, 0, .4 - i * .14, 3.2 + i * .3, 3.5 + i * .3, 'wood', PLANK, .01, 'b')
    if lv():
        cb(-7.4, .5, .5, .9, 1.8, .7, 'sign', 0xc8302c); cb(-7.4, 1.5, .86, .7, .6, .02, 'sign', 0xf4f0e6); cb(3.7, .5, .5, 1.2, .9, .6, 'metal', 0xeef2f4); words('ICE', .4, 'paint', 0x2f6fb8, 3.7, .98, .8, .01)
        words('TICKETS', .42, 'sign', 0xffe08a, 6, 2.92, .02, .05)
    if lv() == 2:
        for i in range(5): cb(-3.6 + i * .32, 2.1 - .1 * (i % 2), .12, .26, .5, .02, 'fabric', [0xf0a03a, 0x3f8f9a, 0xe85a7a, 0xf4f0e6, 0x6a9a4a][i], '')
        for x in (-6.2, -5.2): pot(x, 2.6, .5, .22, .36, bloom=0xf0b83a)
        [lantern(x, 2.6, 0, s=1.0) for x in (-3.3, .1)]; rod((3.2, 4.8, -4), (3.2, 8.2, -4), .05, 'metal', STEEL, 5); cyl(-5, -6, 4.8, 6.6, .22, 8, 'metal', 0x8a8e8c)


@model('jack_sign')
def jack_sign():
    """Its roadside sign: an 8 x 4 m board on telephone poles. Picture goes at z .1, y 2.4 to 6.4."""
    [pile(x, -.15, 0, 7.2, .15) for x in (-3.3, 3.3)]; slab(-4.1, 4.1, 2.3, 6.5, -.02, .08, 'wood', 0x5a4632, .02); lv() and ([bx(-4.1, 4.1, y, y + .12, -.12, -.02, 'wood', 0x7a6a50) for y in (2.9, 5.6)], [(rod((x, 6.5, .05), (x, 6.9, .7), .02, 'metal', 0x3a3e42, 4), turn([(.16, 6.75), (.05, 6.92)], 7, 'metal', 0x2f6b44, x, .75), ball(x, 6.76, .75, .07, 'lamp', 0xffe0a0, 5, 3)) for x in (-2.7, 0, 2.7)])


@model('moe', reach=1.6)
def moe():
    """Captain Moe's: a low cook-shack with a screened porch, a smoker and picnic tables. 12 x 9 m."""
    bx(-6, 6, 0, .4, -7, 0, 'stone', 0x9a9284, 'tb'); C = 0xb8d0c4
    shack_wall(-6, 6, 0, 3.0, [dict(x=-3.6, y=.4, w=1.1, h=2.15, k='door', dc=0xc85a3a, trim=0xf0ead8), dict(x=-.6, y=1.15, w=2.6, h=1.15, k='jal', n=3, trim=0xf0ead8), dict(x=3.6, y=1.2, w=2.6, h=1.1, k='void')], C)
    lv() and (reveal(2.3, 1.2, 4.9, 2.3, .9, 'wood', 0x9ab0a4), qd((2.3, 1.2, -.9), (4.9, 1.2, -.9), (4.9, 2.3, -.9), (2.3, 2.3, -.9), 'wood', 0x8a5a3a), slab(2.1, 5.1, 1.1, 1.2, -.1, .45, 'wood', 0xa88a5c, .02), cb(3.6, 2.2, -.4, .8, .05, .2, 'lamp', 0xffd890, 't'), qd((2.2, 2.35, 1.5), (5.0, 2.35, 1.5), (5.0, 2.75, 0), (2.2, 2.75, 0), 'wood', C, both=True, tint=1))
    for k, d in (('l', 7), ('r', 7), ('k', 12)):
        with side(k, 12, 7): shack_wall(-d / 2, d / 2, 0, 3.0, [dict(x=0, y=1.2, w=1.6, h=1.0, k='jal', trim=0xf0ead8)], C)
    hip(-6, 6, -7, 0, 3.0, 1.7, .8, 0x9a5a44, fascia=0xf0ead8, kind='metal'); cyl(3.2, -4, 3.6, 5.4, .2, 8, 'metal', 0x6a6e70); lv() and turn([(.34, 5.4), (.02, 5.75)], 8, 'metal', 0x6a6e70, 3.2, -4, cap='b')
    signbox(-3.4, 3.4, 3.55, 4.8, .75, .1, 'wood', 0x5a3a24); lv() and [rod((x, 3.0, .7), (x, 3.7, .75), .05, 'wood', 0x6a5a48, 4) for x in (-3, 3)]
    for x, z in ((-4.4, 3.6), (0, 4.4), (4.2, 3.8)):
        with at(x, 0, z, .3 * x): planks(-.95, .95, -.4, .4, .76, 'x', 0xb09468, .2) if lv() == 2 else bx(-.95, .95, .7, .76, -.4, .4, 'wood', 0xb09468); [bx(-.95, .95, .42, .47, q - .14, q + .14, 'wood', 0xb09468) for q in (-.75, .75)]; lv() and [rod((p, 0, s * .8), (p, .72, s * .15), .04, 'wood', 0x8a7250, 4) for p in (-.7, .7) for s in (-1, 1)]
    if lv() == 2: turn([(.42, 0), (.42, .02)], 5, 'metal', DARK, -5.2, 1.5); rod((-5.6, .75, 1.5), (-4.6, .75, 1.5), .32, 'metal', 0x26282c, 10, cap=True); [rod((x, 0, 1.5), (x, .5, 1.5), .03, 'metal', DARK, 4) for x in (-5.5, -4.7)]; cyl(-4.7, 1.5, 1.0, 1.7, .06, 6, 'metal', 0x26282c); lantern(-2.7, 2.2, 0); [cb(x, .0, .5, .5, .5, .5, 'wood', 0x9a7a50) for x in (.9,)]


@model('culvert')
def culvert():
    """A concrete headwall with two pipes, set into the bank of the canal. Water at y 0, top at 1.5."""
    slab(-2.4, 2.4, -1.2, 1.5, -.35, 0, 'concrete', 0xb4ada0, .04); [slab(s * 2.4, s * 2.65, -1.2, 1.1, -.35, 1.6, 'concrete', 0xaaa396, .04) for s in (-1, 1)]
    for x in (-1.1, 1.1):
        with at(x, .1, 0): n = 14 if lv() == 2 else 7; pipe([(math.cos(a) * .66, math.sin(a) * .66, .06) for a in np.linspace(0, TAU, n + 1)[:-1]], .09, 'concrete', 0x9a9488, 5, closed=True); face('rubber', 0x0c0e10, [(math.cos(a) * .64, math.sin(a) * .64, .02) for a in np.linspace(0, TAU, n + 1)[:-1]], [tuple(range(n))])
    lv() and [bx(-2.4, 2.4, y, y + .06, -.2, -.14, 'metal', 0xc8b040) for y in (1.95, 2.4)]; lv() and [bx(x - .03, x + .03, 1.5, 2.45, -.2, -.14, 'metal', 0xc8b040) for x in (-2.3, 0, 2.3)]


@model('tree_sign')
def tree_sign():
    """Two posts and a routed board, 3.4 x 1.7 m from y 1.1, its face at z .06."""
    [bx(x - .08, x + .08, 0, 3.0, -.12, .02, 'wood', 0x7a6a54, 'b') for x in (-1.45, 1.45)]; slab(-1.75, 1.75, 1.05, 2.85, -.0, .05, 'wood', 0x5a4632, .02)


@model('airboat_pilot', reach=.5)
def airboat_pilot():
    """The driver on the high seat of the tour boat: cap, shirt, ear defenders, hand on the stick. Same origin as the boat."""
    n = 8 if lv() == 2 else 5; skin, trousers = 0xb07a58, 0x5a5648
    for s in (-1, 1): pipe([(s * .10, 1.62, -.78), (s * .14, 1.62, -.36), (s * .15, 1.16, -.28)], lambda t: .085 - .03 * t, 'fabric', trousers, n); ball(s * .15, 1.12, -.22, .06, 'rubber', 0x3a3026, 6, 4, (1, .7, 1.8)); pipe([(s * .19, 2.06, -.78), (s * .30, 1.85, -.68), (s * .36, 1.66 if s > 0 else 1.7, -.45)], lambda t: .055 - .02 * t, 'skin' if lv() else 'fabric', skin, n)
    turn([(.15, 1.55), (.17, 1.75), (.20, 1.98), (.15, 2.10), (.06, 2.15)], n + 2, 'fabric', WHITE, 0, -.80, sq=(1, .72), tint=1); ball(0, 2.28, -.77, .105, 'skin', skin, n + 2, 6, (.85, 1.15, 1)); turn([(.112, 2.31), (.105, 2.38), (.05, 2.43)], n + 2, 'fabric', 0x2f5a4a, 0, -.77); bx(-.07, .07, 2.31, 2.325, -.68, -.55, 'fabric', 0x2f5a4a); [ball(s * .10, 2.27, -.77, .035, 'paint', 0xd8a030, 6, 4) for s in (-1, 1)]
