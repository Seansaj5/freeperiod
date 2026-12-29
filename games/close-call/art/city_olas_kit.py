"""What the models of Las Olas share, on top of the building blocks in city_west_kit.py: whole blocks with openings on every side,
glass fronts, glass railings, flat roofs with a deep edge, garden things and boat hulls."""
from city_west_kit import *
import city_west_kit as base

DARKF, TRAV, TEAK, SAND = 0x2a2c30, 0xd9cdb8, 0xa9784c, 0xe6dcc8
SOFT = 0xffe2b4  # lamps


def wall(x0, x1, y0, y1, items, kind='plaster', col=WHITE, tint=1, **k):
    """facade(), but far away one flat sheet with the panes laid on it."""
    items = [o for o in items if o]
    if lv() == 0:
        qd((x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0), kind, col, tint=tint)
        for o in items:
            if o['w'] * o['h'] < 1.7 and not o.get('keep'): continue
            a, c, b, d = o['x'] - o['w'] / 2, o['x'] + o['w'] / 2, o.get('y', 0), o.get('y', 0) + o['h']; q = [(a, b, .06), (c, b, .06), (c, d, .06), (a, d, .06)]
            if o.get('k') in ('door', 'double'): qd(*q, o.get('dk', 'wood'), o.get('dc', 0x6a4028))
            elif o.get('k') in ('garage', 'roll'): qd(*q, 'paint', o.get('dc', 0xdedad2))
            elif o.get('k') == 'shut': qd(*q, 'wood', o.get('sc', 0x2f6f62))
            elif o.get('k') == 'void': qd(*q, 'paint', o.get('dc', 0x3a3632))
            else: qd(*q, 'room', 0x10181c, uv=(0, 0, *o.get('bays', (1, 1))), seed=hashy(o['x'], o.get('y', 0)))
        return
    facade(x0, x1, y0, y1, items, kind, col, tint, k.pop('margin', .3 if lv() == 2 else 0), **k)


def block(x0, x1, z0, z1, y0, y1, f=(), k=(), l=(), r=(), kind='plaster', col=WHITE, tint=1, para=.45, roof=0xcfcabf, cope=WHITE, skip='', kinds=None):
    """A box with openings: f front (+z), k back, l, r. Opening x runs from the middle of that side, seen from outside, and y from y0. para: parapet above y1, None: no roof."""
    w, d, cx, cz = x1 - x0, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2; top = y1 + (para or 0)
    for q, items, x, z, ry, L in (('f', f, cx, z1, 0, w), ('k', k, cx, z0, PI, w), ('l', l, x0, cz, -PI / 2, d), ('r', r, x1, cz, PI / 2, d)):
        if q in skip: continue
        kk, kc, kt = (kinds or {}).get(q, (kind, col, tint))
        with at(x, 0, z, ry): wall(-L / 2, L / 2, y0, top, [dict(o, y=o.get('y', 0) + y0) for o in items], kk, kc, kt)
    if para is None: return
    if lv() == 0: qd((x0, top, z1), (x1, top, z1), (x1, top, z0), (x0, top, z0), 'concrete', roof)
    else: parapet(x0, x1, z0, z1, y1, para, .2, kind, col, cope, roof, tint=tint)


def gl(x, w, h, y=0, n=2, frame=DARKF, **o): return dict(dict(x=x, y=y, w=w, h=h, k='slide', n=(n, 1), bays=(max(1, round(w / 3.2)), 1), frame=frame, sill=0), **o)
def win(x, y, w=1.2, h=1.5, k='case', **o): return dict(x=x, y=y, w=w, h=h, k=k, **o)


def deckroof(x0, x1, z0, z1, y, t=.34, col=WHITE, soffit=0xe9e2d4, kind='plaster', lamps=0, tint=0, wood=False):
    """A thick flat slab standing out over a front, lit from underneath."""
    slab(x0, x1, y, y + t, z0, z1, kind, col, .03, 'b', tint=tint); qd((x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1), 'wood' if wood else 'plaster', 0xa77a4e if wood else soffit)
    if lamps and lv():
        for i in range(lamps): cb(x0 + (x1 - x0) * (i + .5) / lamps, y - .03, z1 - .7, .22, .03, .22, 'lamp', SOFT, 't')


def glassrail(p, q, h=1.0, col=0xc4dcdc, y=0):
    """A railing of glass sheets with a steel cap."""
    p, q = np.asarray(p, float), np.asarray(q, float); L = np.linalg.norm(q - p); u = (q - p) / L
    with at(*p, ry=math.atan2(-u[2], u[0])):
        bx(0, L, .04, h - .02, -.012, .012, 'glass', col, 'tblr'); bx(0, L, h - .02, h + .02, -.025, .025, 'metal', 0xb8bcbe, 'b' if lv() else 'bk')
        if lv() == 2:
            n = max(1, round(L / 1.4))
            for i in range(n + 1): x = L * i / n; bx(x - .02, x + .02, 0, h, -.022, .022, 'metal', 0xa8acae, 'b')


def balus(p, q, h=.95, col=0xf0e8d8, step=.34):
    """A stone balustrade with turned balusters."""
    p, q = np.asarray(p, float), np.asarray(q, float); L = np.linalg.norm(q - p); u = (q - p) / L
    with at(*p, ry=math.atan2(-u[2], u[0])):
        bx(0, L, h - .14, h, -.13, .13, 'concrete', col, ''); bx(0, L, 0, .12, -.12, .12, 'concrete', col, 'b')
        if lv() == 0: return bx(0, L, .12, h - .14, -.04, .04, 'concrete', shade(col, .8), 'tb')
        for x in np.linspace(0, L, max(2, round(L / 3.4) + 1)): bx(x - .16, x + .16, 0, h + .05, -.16, .16, 'concrete', col, 'b')
        n = max(1, round(L / (step if lv() == 2 else step * 2.4)))
        for i in range(n): x = L * (i + .5) / n; turn([(.05, .12), (.085, .3), (.045, .62), (.07, h - .14)], 6 if lv() == 2 else 4, 'concrete', col, x, 0, cap='')


def column(x, z, y0, y1, r=.17, col=0xf4efe4, kind='plaster', square=False):
    if lv() == 0: return bx(x - r, x + r, y0, y1, z - r, z + r, kind, col, 'tb')
    if square: bx(x - r, x + r, y0, y1, z - r, z + r, kind, col, 'tb')
    else: cyl(x, z, y0, y1, r, 12 if lv() == 2 else 6, kind, col, r * .86, cap='')
    for a, b in ((y0, y0 + .18), (y1 - .2, y1)): bx(x - r * 1.35, x + r * 1.35, a, b, z - r * 1.35, z + r * 1.35, kind, col, 'b' if a == y0 else 't')


def slats(x0, x1, y0, y1, z, col=TEAK, step=.16, d=.09, upright=True):
    """A screen of timber slats."""
    if lv() < 2: return bx(x0, x1, y0, y1, z, z + d, 'wood', shade(col, .86), 'k')
    n = max(1, round(((x1 - x0) if upright else (y1 - y0)) / step)); qd((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), 'wood', shade(col, .4))
    for i in range(n):
        if upright: x = x0 + (x1 - x0) * (i + .5) / n; bx(x - step * .3, x + step * .3, y0, y1, z, z + d, 'wood', shade(col, .88 + .24 * hashy(i, x0)), 'kb')
        else: y = y0 + (y1 - y0) * (i + .5) / n; bx(x0, x1, y - step * .3, y + step * .3, z, z + d, 'wood', shade(col, .88 + .24 * hashy(i, y0)), 'k')


def cladding(x0, x1, y0, y1, z, cols, h=.32, out=.05, kind='stone', seed=0):
    """Courses of split stone in front of a wall."""
    if lv() < 2: return qd((x0, y0, z + out), (x1, y0, z + out), (x1, y1, z + out), (x0, y1, z + out), kind, cols[0], uv='m')
    m = max(1, round((y1 - y0) / h))
    for j in range(m):
        a, y, t = x0, y0 + (y1 - y0) * j / m, y0 + (y1 - y0) * (j + 1) / m; i = 0
        while a < x1 - .02:
            b = min(x1, a + .45 + .8 * hashy(i, j, seed)); b = x1 if x1 - b < .3 else b; bx(a + .006, b - .006, y + .006, t - .006, z, z + out * (.5 + .9 * hashy(j, i, seed)), kind, shade(cols[int(hashy(i, j, seed, 2) * len(cols)) % len(cols)], .88 + .24 * hashy(j, i, 3)), 'k'); a = b; i += 1


def lounger(x, z, ry=0, y=0, col=0xf4f0e6, pad=0xfaf6ec):
    with at(x, y, z, ry):
        if lv() == 0: return bx(-.32, .32, .3, .42, -.95, .95, 'fabric', pad, 'b')
        bx(-.33, .33, .28, .34, -.95, .95, 'wood', 0x8f6a45, 'b' if lv() < 2 else ''); bx(-.3, .3, .34, .43, -.35, .95, 'fabric', pad, 'b')
        P = [(-.3, .36, -.35), (.3, .36, -.35), (.3, .86, -.92), (-.3, .86, -.92)]; qd(*P, 'fabric', pad); qd(*P[::-1], 'fabric', shade(pad, .8)); bx(-.22, .22, .72, .86, -.9, -.74, 'fabric', col, 'b')
        if lv() == 2: [bx(a - .025, a + .025, 0, .28, b - .025, b + .025, 'wood', 0x7f5c3a, 'tb') for a in (-.28, .28) for b in (-.85, .85)]


def parasol(x, z, y=0, r=1.5, col=0xf7f1e2, h=2.55, square=True, tint=0, lit_=False):
    """A market umbrella."""
    n = 4 if square else 8; a0 = PI / 4 if square else PI / 8; R = r * (1.414 if square else 1.08)
    if lv() == 0: return turn([(R, y + h - .45), (.02, y + h)], n, 'fabric', col, x, z, cap='b', a0=a0, tint=tint)
    cyl(x, z, y, y + h, .03, 6 if lv() == 2 else 4, 'wood', 0x8a6242, cap=''); ring_ = lambda rr, yy: ring(n, rr, yy, x, z, a0)
    for a, b in ((0, 1), (1, 0)): V = ring_(R, y + h - .5) + [(x, y + h - (.0 if a == 0 else .02), z)]; face('fabric', col if a == 0 else shade(col, .92), V, [((i, (i + 1) % n, n) if a == 0 else ((i + 1) % n, i, n)) for i in range(n)], smooth=20, tint=tint)
    V = ring_(R, y + h - .5) + ring_(R, y + h - .68); face('fabric', col, V, [(n + i, n + (i + 1) % n, (i + 1) % n, i) for i in range(n)] + ([(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] if lv() == 2 else []), smooth=20, tint=tint)
    if lv() == 2:
        ball(x, y + h + .05, z, .05, 'wood', 0x8a6242, 6, 4); cyl(x, z, y, y + .1, .28, 10, 'concrete', 0x8c8880)
        [rod((x, y + h - .55, z), tuple(np.array(p) - (0, .02, 0)), .012, 'wood', 0x8a6242, 3) for p in ring_(R * .96, y + h - .5)]
        if lit_: [cb(x + math.cos(a0 + i * TAU / n) * R * .45, y + h - .36, z - math.sin(a0 + i * TAU / n) * R * .45, .07, .07, .07, 'lamp', SOFT) for i in range(n)]


def chair(x, z, ry, y=0, col=0x2f3438, seat=0xe9e2d2, kind='metal', arms=False):
    with at(x, y, z, ry):
        if lv() == 0: return
        if lv() == 1: bx(-.22, .22, .4, .46, -.22, .22, 'fabric', seat, 'b'); bx(-.22, .22, .46, .86, -.24, -.2, kind, col, 'b'); return
        for a in (-.2, .2):
            for b in (-.2, .2): bx(a - .014, a + .014, 0, .86 if b < 0 else .43, b - .014, b + .014, kind, col, 'b')
        bx(-.22, .22, .42, .47, -.22, .22, 'fabric', seat, ''); [bx(-.2, .2, h, h + .05, -.215, -.19, kind, col, '') for h in (.56, .67, .8)]
        if arms: [bx(a - .02, a + .02, .64, .67, -.2, .2, kind, col, '') for a in (-.22, .22)]


def table(x, z, y=0, r=.4, col=0xf3efe6, h=.74, square=False, set_=True):
    n = (4 if square else 14) if lv() == 2 else 4 if square else 6
    if lv() == 0: return bx(x - r, x + r, y + h - .05, y + h, z - r, z + r, 'stone', col, 'b')
    cyl(x, z, y + h - .04, y + h, r * (1.41 if square else 1), n, 'stone', col, cap='tb', a0=PI / 4 if square else 0); cyl(x, z, y, y + h - .04, .035, 6 if lv() == 2 else 3, 'metal', 0x2a2c2e, cap='')
    if lv() == 2:
        cyl(x, z, y, y + .03, .22, 10, 'metal', 0x2a2c2e)
        if set_: ball(x, y + h + .06, z, .045, 'lamp', 0xffc070, 6, 4); [cyl(x + a * .2, z + b * .16, y + h, y + h + .13, .022, 6, 'glass', 0xd8e4e4, .03) for a, b in ((1, .6), (-1, -.6))]


def hedge(x0, x1, z0, z1, h, y=0, col=0x3c6a2a, seed=0):
    """Clipped hedge: a green block whose faces are rough and never quite flat."""
    if lv() == 0: return bx(x0, x1, y, y + h, z0, z1, 'grass', shade(col, .92), 'b')
    s = .3 if lv() == 2 else 1.0; w, d = x1 - x0, z1 - z0; j = .055 if lv() == 2 else .03
    def sheet(o, u, v, n, U, W):
        a, b = max(1, round(U / s)), max(1, round(W / s)); V = []; C = []
        for i in range(a + 1):
            for k in range(b + 1):
                p = np.array(o, float) + np.array(u) * U * i / a + np.array(v) * W * k / b; e = 0 if i in (0, a) or k in (0, b) else 1; g = hashy(round(p[0], 2), round(p[1], 2), round(p[2], 2), seed); V.append(p + np.array(n) * (g - .35) * 2 * j * e - np.array(n) * (0 if e else j * .6)); C.append(lin(shade(col, .74 + .5 * g if lv() == 2 else .88 + .16 * g)))
        face('grass', np.array(C), V, [(i * (b + 1) + k, (i + 1) * (b + 1) + k, (i + 1) * (b + 1) + k + 1, i * (b + 1) + k + 1) for i in range(a) for k in range(b)], smooth=80, sway=.05)
    sheet((x0, y, z1), (1, 0, 0), (0, 1, 0), (0, 0, 1), w, h); sheet((x1, y, z0), (-1, 0, 0), (0, 1, 0), (0, 0, -1), w, h); sheet((x1, y, z1), (0, 0, -1), (0, 1, 0), (1, 0, 0), d, h); sheet((x0, y, z0), (0, 0, 1), (0, 1, 0), (-1, 0, 0), d, h); sheet((x0, y + h, z1), (1, 0, 0), (0, 0, -1), (0, 1, 0), w, d)


def bulb(p, r=.045, col=SOFT, n=None):
    """One small lamp: eight faces close up, four across the street."""
    x, y, z = p
    if lv() == 2: V = [(x, y - r, z), (x + r, y, z), (x, y, z - r), (x - r, y, z), (x, y, z + r), (x, y + r, z)]; F = [(0, 1 + (i + 1) % 4, 1 + i) for i in range(4)] + [(5, 1 + i, 1 + (i + 1) % 4) for i in range(4)]; F = [f[::-1] for f in F]
    else: r *= 1.7; V = [(x - r, y - r * .6, z - r * .6), (x + r, y - r * .6, z - r * .6), (x, y - r * .6, z + r), (x, y + r, z)]; F = [(0, 1, 2), (0, 3, 1), (1, 3, 2), (2, 3, 0)]
    face('lamp', col, V, F, smooth=10)


def strand(p, q, sag=.5, gap=.45, col=SOFT, r=.045, wire=True):
    """Little lamps on a wire between two points."""
    p, q = np.asarray(p, float), np.asarray(q, float); L = np.linalg.norm(q - p); n = max(2, round(L / (gap if lv() == 2 else gap * 2.2 if lv() == 1 else gap * 5))); P = lambda t: p + (q - p) * t - np.array((0, sag * 4 * t * (1 - t), 0))
    if wire and lv(): pipe([P(t) for t in np.linspace(0, 1, 9 if lv() == 2 else 5)], .008 if lv() == 2 else .014, 'rubber', 0x1c1c1e, 3)
    for i in range(n): bulb(P((i + .5) / n) - np.array((0, .05, 0)), r)


# ---------------------------------------------------------------- boats

def lerp_(xs, ys): return lambda t: float(np.interp(t, xs, ys))


def hull(L, B, stern, bow, col, stripe=None, boot=0x8a2f2a, dk=TEAK, tint=0, flare=.82, deck=True, n=None, rail=True, transom=0xf4f1ea, z0=None, inset=.12):
    """A boat's hull, bow towards +z, waterline at y = 0, the middle at 0. stern, bow: height of the deck edge there."""
    n = n or {2: 14, 1: 7, 0: 4}[lv()]; z0 = -L / 2 if z0 is None else z0; T = 1 - (1 - np.linspace(0, 1, n + 1)) ** 1.35; top, low, wl, keel = [], [], [], []
    for t in T:
        z = z0 + L * t; b = B / 2 * (1 - max(0, (t - .42) / .58) ** 2.3) * (1 - .06 * max(0, .3 - t) / .3); h = stern + (bow - stern) * t ** 1.8; f = flare - .28 * max(0, t - .5) * 2; rake = .10 * L * max(0, t - .72) / .28
        top.append((max(b, .015), h, z)); wl.append((max(b * f, .01), .0, z - rake * .75)); low.append((max(b * f * .82, .008), -.32, z - rake * .9)); keel.append((.0, -.5, z - rake))
    hue = lambda i, c: c
    def strip(A, D, c, tn=0, kind='paint'):
        for s in (1, -1):
            V = [(s * x, y, z) for x, y, z in A] + [(s * x, y, z) for x, y, z in D]; m = len(A); F = [(i, i + 1, m + i + 1, m + i) for i in range(m - 1)]
            face(kind, c, V, F if s < 0 else [f[::-1] for f in F], smooth=70, tint=tn)
    mix_ = lambda A, D, t: [tuple(np.array(a) * (1 - t) + np.array(b) * t) for a, b in zip(A, D)]
    band = [(x * 1.004, .16, z) for x, _, z in mix_(wl, top, .12)]
    strip(low, [(x, .02, z) for x, _, z in wl], boot); strip([(x, .02, z) for x, _, z in wl], band, 0xf0ede6 if stripe is None else stripe); strip(band, top, col, tint)
    # transom
    a, b, c = top[0], band[0], low[0]; qd((-a[0], a[1], a[2]), (a[0], a[1], a[2]), (b[0], b[1], b[2]), (-b[0], b[1], b[2]), 'paint', col, tint=tint); qd((-b[0], b[1], b[2]), (b[0], b[1], b[2]), (c[0], c[1], c[2]), (-c[0], c[1], c[2]), 'paint', boot)
    if deck:
        V = [(x * .985, y - inset, z) for x, y, z in top] + [(-x * .985, y - inset, z) for x, y, z in top]; m = len(top); face('deck', dk, V, [(i, i + 1, m + i + 1, m + i)[::-1] for i in range(m - 1)], smooth=30)
        if lv(): strip(top, [(max(x - .1, .005), y, z) for x, y, z in top], transom); strip([(max(x - .1, .005), y, z) for x, y, z in top], [(max(x - .1, .005), y - inset, z) for x, y, z in top], transom)
    if lv() == 2 and rail: strip([(x + .03, y - .1, z) for x, y, z in top], [(x + .03, y - .03, z) for x, y, z in top], 0xe9e6de); strip([(x + .001, y - .1, z) for x, y, z in top], [(x + .03, y - .1, z) for x, y, z in top], 0xb8b4aa)
    return top


def outline(z0, z1, b0, b1, nose=.5, n=None):
    """Plan of a cabin: stern to bow (+z), half widths b0, b1, the front rounded over `nose` metres. Clockwise seen from above, from the back right corner."""
    n = n or {2: 5, 1: 3, 0: 1}[lv()]; R = [(b0, z0), (b1, z1 - nose)] + [(b1 * math.cos(a), z1 - nose + nose * math.sin(a)) for a in np.linspace(0, PI / 2, n + 1)[1:-1]]
    return R + ([(0, z1)] if lv() else []) + [(-x, z) for x, z in R[::-1]]


def tier(P, y0, y1, win_=None, rake=0, back=0, lean=.94, col=0xf6f4ee, glass='room', dark=0x10181c, roof=.12, over=.18, roofcol=None, bay=2.2, mull=True, tint=0):
    """One deck of a cabin standing on outline P: walls leaning in, a band of windows, a roof that stands over. rake, back: how far the front and the back lean."""
    z0, z1 = min(z for _, z in P), max(z for _, z in P); zc = (z0 + z1) / 2
    at_ = lambda t: [(x * (1 - (1 - lean) * t), z - rake * t * max(0, (z - zc) / max(1e-6, z1 - zc)) + back * t * max(0, (zc - z) / max(1e-6, zc - z0))) for x, z in P]; H = y1 - y0; n = len(P)
    def band(a, b, kind, c, out=0, uv=False):
        A, D = at_((a - y0) / H), at_((b - y0) / H); V, F, U = [], [], []; u = 0
        for i in range(n):
            j = (i + 1) % n; L = math.hypot(A[j][0] - A[i][0], A[j][1] - A[i][1])
            if L < 1e-4: continue
            m = len(V); F.append((m, m + 1, m + 2, m + 3)); V += [(A[j][0], a, A[j][1]), (A[i][0], a, A[i][1]), (D[i][0], b, D[i][1]), (D[j][0], b, D[j][1])]; q = max(1, round(L / bay)) if L > bay * .7 else L / bay; U += [(u + q, 0), (u, 0), (u, 1), (u + q, 1)]; u += q
        face(kind, c, V, F, U if uv else None, smooth=35 if not uv else 60, **({} if uv else dict(tint=tint)))
    if win_: a, b = win_; band(y0, a, 'paint', col); band(a, b, glass, dark, uv=glass == 'room'); band(b, y1, 'paint', col)
    else: band(y0, y1, 'paint', col)
    if win_ and mull and lv() == 2:
        A, D = at_((win_[0] - y0) / H), at_((win_[1] - y0) / H)
        for i in range(n):
            j = (i + 1) % n; L = math.hypot(A[j][0] - A[i][0], A[j][1] - A[i][1]); q = max(1, round(L / bay))
            for k in range(q): t = k / q; rod((A[i][0] * (1 - t) + A[j][0] * t, win_[0], A[i][1] * (1 - t) + A[j][1] * t), (D[i][0] * (1 - t) + D[j][0] * t, win_[1], D[i][1] * (1 - t) + D[j][1] * t), .035, 'paint', col, 4)
    T = at_(1); s = 1 + over / max(.5, max(abs(x) for x, _ in P)); zm = sum(z for _, z in T) / n; O = [(x * s, zm + (z - zm) * (1 + over / max(1, (z1 - z0) / 2))) for x, z in T]
    if roof: plan([p for i, p in enumerate(O) if i == 0 or math.hypot(p[0] - O[i - 1][0], p[1] - O[i - 1][1]) > 1e-3], y1, y1 + roof, 'paint', roofcol or col)
    return O


def rails(path, y, h=.75, col=0xd4d7d8, step=1.3, r=.016):
    """Boat railing along points (x, z) or (x, y, z)."""
    if lv() == 0: return
    P = [np.array((p[0], y, p[1]) if len(p) == 2 else p, float) for p in path]; up = np.array((0, h, 0)); pipe([p + up for p in P], r * (1 if lv() == 2 else 1.7), 'chrome', col, 5 if lv() == 2 else 3)
    if lv() == 2:
        pipe([p + up * .5 for p in P], r * .7, 'chrome', col, 3)
        for a, b in zip(P, P[1:]):
            L = np.linalg.norm(b - a); n = max(1, round(L / step)); [rod(a + (b - a) * i / n, a + (b - a) * i / n + up, r * .9, 'chrome', col, 4) for i in range(n)]


def outboard(x, z, y=.55, col=0xf2f2f0):
    if lv() == 0: return
    with at(x, y, z):
        if lv() == 1: return bx(-.2, .2, -.5, .75, -.55, .05, 'paint', col, '')
        with at(0, .28, -.28): put(box((0, .12, 0), (.36, .62, .62), 'paint', col, r=.09, seg=2))
        bx(-.1, .1, -.9, .1, -.42, -.16, 'paint', shade(col, .9), ''); bx(-.17, .17, .0, .1, -.5, -.05, 'rubber', 0x2a2c2e, '')


def tube(a, b, r, col=0xe8e6e0, n=6): rod(a, b, r, 'paint', col, n if lv() == 2 else 4)


# ---------------------------------------------------------------- shop windows

CLOTHES = [0xd8c8a8, 0x24486e, 0xb8432f, 0xf0ece2, 0x2f6a5a, 0xe0a83a, 0x7a2f42, 0x8fc0c0]


def display(x, y, w, h, what, seed=0, z=-.3):
    """What stands in a shop window: a lamp strip above, a low plinth and the goods. The goods shine a little of their own after dark."""
    a, c = x - w / 2 + .1, x + w / 2 - .1; bx(a, c, y + h - .07, y + h - .01, z + .03, z + .12, 'lamp', 0xffd9a0, 'k')
    if lv() == 0: return
    bx(a, c, y + .01, y + .14, z + .02, -.03, 'sign', 0xb8a88c, 'kb'); n = max(1, round((c - a) / dict(dress=.8, bags=.55, vases=.45, cakes=.5, books=.42, frames=1.0, jewels=.42, hats=.6)[what])); top = y + .14; zm = (z + .02 - .03) / 2
    for i in range(n):
        u = a + (c - a) * (i + .5) / n + .06 * (hashy(i, seed) - .5); q = hashy(i, seed, 2); C = CLOTHES[int(hashy(i, seed, 5) * 8)]
        if lv() == 1:
            H, W, C2 = dict(dress=(1.5, .3, C), bags=(.4, .34, C), vases=(.6, .2, C), cakes=(.3, .3, 0xf4e2d0), books=(.4, .26, C), frames=(.9, .7, C), jewels=(.3, .16, 0xf4ecd8), hats=(.7, .3, C))[what]; bx(u - W / 2, u + W / 2, top, top + H, zm - .03, zm + .03, 'sign', C2, 'kb'); continue
        if what == 'dress': turn([(.09, top), (.02, top + .06), (.02, top + .62), (.17 + .05 * q, top + .6), (.12, top + 1.02), (.15, top + 1.28), (.05, top + 1.42), (.045, top + 1.5)], 8, 'sign', C, u, zm, sq=(1, .62)); ball(u, top + 1.62, zm, .085, 'sign', 0xf0e4d0, 7, 5)
        elif what == 'bags': hh = .24 + .16 * q; slab(u - .17, u + .17, top, top + hh, zm - .07, zm + .07, 'sign', C, .03); pipe([(u - .09, top + hh, zm), (u - .07, top + hh + .15, zm), (u + .07, top + hh + .15, zm), (u + .09, top + hh, zm)], .012, 'sign', shade(C, .7), 4)
        elif what == 'vases': turn([(.05, top), (.1 + .05 * q, top + .16), (.04, top + .36 + .2 * q), (.06, top + .42 + .2 * q)], 8, 'sign', C, u, zm); q > .5 and ball(u, top + .62 + .2 * q, zm, .13, 'sign', (0xe8487a, 0xf0c030, 0x6f9a4a)[int(q * 10) % 3], 6, 4)
        elif what == 'cakes': cyl(u, zm, top, top + .16, .02, 6, 'sign', 0xf4f0e6); cyl(u, zm, top + .16, top + .19, .15, 10, 'sign', 0xf4f0e6); cyl(u, zm, top + .19, top + .27 + .1 * q, .11, 10, 'sign', (0xf4c8d0, 0x6a3a24, 0xf8ecd0, 0xe8b050)[int(q * 4)]); ball(u, top + .3 + .1 * q, zm, .03, 'sign', 0xc8263a, 5, 3)
        elif what == 'books': bx(u - .13, u + .13, top, top + .36, zm - .03, zm + .02, 'sign', C, 'b'); bx(u - .09, u + .09, top + .2, top + .28, zm + .02, zm + .024, 'sign', 0xf4ecd8, 'k')
        elif what == 'frames': bx(u - .38, u + .38, top + .35, top + 1.35, zm - .05, zm - .01, 'sign', 0xf4f0e6, 'k'); [bx(u - .3 + .2 * k, u - .12 + .2 * k + .1 * q, top + .45 + .2 * hashy(k, i, seed), top + 1.0 + .25 * hashy(i, k, seed), zm - .01, zm + .0, 'sign', CLOTHES[int(hashy(k, i, seed, 7) * 8)], 'k') for k in range(3)]
        elif what == 'jewels': turn([(.07, top), (.05, top + .1), (.09, top + .22), (.03, top + .34)], 7, 'sign', 0x26344e, u, zm, sq=(1, .6)); pipe([(u + math.cos(t) * .06, top + .2 + math.sin(t) * .06, zm + .06) for t in np.linspace(0, TAU, 8)[:-1]], .009, 'sign', 0xffe6a0, 3, closed=True)
        elif what == 'hats': cyl(u, zm, top, top + .3 + .3 * q, .015, 5, 'sign', 0xc09a50); turn([(.17, top + .3 + .3 * q), (.17, top + .32 + .3 * q), (.09, top + .34 + .3 * q), (.08, top + .45 + .3 * q)], 9, 'sign', (0xe8d6ac, 0xf4f0e6, 0x3a3230)[int(q * 3)], u, zm, sq=(1, .8))
