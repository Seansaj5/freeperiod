"""The hotels and condominiums that make the wall along the beach. Each is a tower alone; podiums are in city_shore_podiums.py. Fronts look to +z."""
from city_shore_kit import *


@make(reach=3.0)
def sail(lv):
    """A full sail: a straight mast on one side, the other edge curving in towards the top, the front blown out by the wind. 34 storeys."""
    n, h, g = 34, 3.3, 0.0; X1 = 15.0; w = lambda t: 34 * (1 - .84 * t ** 2.3); d = lambda t: 8.6 * (1 - .42 * t * t); x0 = lambda t: X1 - w(t)
    plan = lambda t: lens(x0(t), X1, d(t) * 1.15, d(t) * .8, p=.55, n=by(16, 9, 4)); T = n * h
    out = lambda u, i: 2.3 if i % 8 == 0 else 1.25
    W, top = floors(plan, n, h, g, out, seed=.31, bays=3.2, far=2, col=SNOW, pane=SKY)
    B = crown(W, top, 1.6, .9); bx(X1 - 3.4, X1 + .2, top, top + 5, -2.2, 2.2, 'plaster', TRIM, 'b')
    # the mast: a white blade with a spar on top
    f = [(X1 - .6, -3.6), (X1 - .6, 3.6), (X1 + 2.0, 2.2), (X1 + 2.0, -2.2)]; M = Wall([(X1 - .6, -3.6), (X1 - .6, 3.6), (X1 + 2.2, 1.6), (X1 + 2.2, -1.6)]); M.strip(0, M.len, 0, T + 9, 0, 'plaster', TRIM)
    Q = Wall([(X1 + .2, -1.5), (X1 + .2, 1.5), (X1 + 2.2, 1.0), (X1 + 2.2, -1.0)]); M.roof(T + 9, 'plaster', TRIM); Q.strip(0, Q.len, T + 9, T + 14, 0, 'plaster', TRIM); Q.roof(T + 14, 'plaster', TRIM); rod((X1 + 1.2, T + 14, 0), (X1 + 1.2, T + 26, 0), .16 if lv else .3, 'metal', 0xe8ecee, n=4 if lv else 3); ball(X1 + 1.2, T + 26.2, 0, .3 if lv else .7, 'neon', RED, n=5, m=2)
    # lines of light: up the mast and along the curved edge
    lit([(X1 + 2.24, 6, 0), (X1 + 2.24, T + 13, 0)], .35, 0x8fe8ff, n=(1, 0, 0)); K = by(34, 17, 9)
    for s in (1,):
        P = [(x0(t) - 2.0, t * T + .4, 0) for t in [i / K for i in range(K + 1)]]
        for a, b in zip(P, P[1:]):
            v = .16 * by(1, 1.6, 3.2); face([(a[0], a[1], v), (b[0], b[1], v), (b[0], b[1], -v), (a[0], a[1], -v)][::1], 'neon', 0x8fe8ff, (-1, .2, 0)); face([(a[0], a[1], v), (a[0] + v, a[1], v), (b[0] + v, b[1], v), (b[0], b[1], v)], 'neon', 0x8fe8ff, (0, 0, 1)); face([(b[0], b[1], -v), (b[0] + v, b[1], -v), (a[0] + v, a[1], -v), (a[0], a[1], -v)], 'neon', 0x8fe8ff, (0, 0, -1))
    if lv:  # the battens are lit from below
        for i in range(8, n, 8): W = Wall(plan((i + .5) / n)); E = Wall(rim(W, lambda u: 2.3)); E.band(0, E.len, i * h - .16, i * h - .06, 0, .05, 'lamp', 0xffe2b0, 'o')


@make(reach=3.0)
def crown_tower(lv):
    """The old landmark by the bridge: a slim round tower, a turning lounge on top of it and a crown of spires with lights on their tips."""
    n, h, r, k = 19, 3.25, 11.6, by(24, 12, 12); ring = lambda q, a0=0.0, m=None: [(-math.sin(TAU * (i + a0) / (m or k)) * q, -math.cos(TAU * (i + a0) / (m or k)) * q) for i in range(m or k)]
    W = Wall(ring(13.4)); W.storey(0, 5.2, W.spread(0, W.len, 12, 5.2, .1, 4.2, 'shop', n=4, rows=2, frame=0x3a4650, metal='metal'), 0xd8cdbb, 'stone', 0); W.band(0, W.len, 4.9, 5.6, -.4, 1.2, 'plaster', TRIM, 'otb'); W.roof(5.5, 'stone', 0xcfc2b2)
    plan = lambda t: ring(r); W, top = floors(plan, n, h, 5.6, lambda u, i: 1.5, seed=.62, bays=TAU * r / 24, far=19, pane=BRONZE, div=TAU * 13 / 12, rail='bars')
    for i in range(12):  # ribs all the way up
        a = TAU * (i + .5) / 12
        with at(0, 0, 0, a): bx(-.32, .32, 5.6, top + 1, r - .1, r + 1.75, 'plaster', TRIM, 'bk')
    y = top; D = Wall(ring(r + 1.7)); D.band(0, D.len, y - .3, y + .9, -2, 0, 'plaster', TRIM, 'ot' + ('b' if lv else ''))
    # the lounge
    A, B, C = Wall(ring(r + .8)), Wall(ring(r + 5.4)), Wall(ring(r + 4.6)); K = len(A.l)
    for j in range(K): p, q, s, t = A.P[j], A.P[j + 1], B.P[j + 1], B.P[j]; face([(p[0], y + .9, p[1]), (q[0], y + .9, q[1]), (s[0], y + 3.4, s[1]), (t[0], y + 3.4, t[1])], 'plaster', TRIM)
    B.strip(0, B.len, y + 3.4, y + 4.4, 0, 'plaster', TRIM); C.strip(0, C.len, y + 4.4, y + 7.6, 0, 'room', BRONZE, (0, 60, 24, 61), seed=.77); B.band(0, B.len, y + 7.6, y + 8.6, -1.4, .5, 'plaster', TRIM, 'otb'); C.roof(y + 8.4); lit_ring(B, y + 3.9, .06, AMBER, .10); lit_ring(B, y + 8.1, .55, 0xffd9a0, .12)
    if lv == 2: [C.strip(C.len * j / 24 - .05, C.len * j / 24 + .05, y + 4.4, y + 7.6, .05, 'metal', 0xe8ecee) for j in range(1, 24)]
    # the crown
    cyl(0, 0, y + 8.4, y + 12.4, 6.4, 'plaster', TRIM, n=by(20, 12, 8)); z = y + 8.6
    for i in range(16 if lv else 8):
        a = TAU * i / (16 if lv else 8); s, c = math.sin(a), math.cos(a); p, q = (s * (r + 4.6), z, c * (r + 4.6)), (s * (r + 1.0), z + 17, c * (r + 1.0)); m = (s * (r + 5.8), z + 6, c * (r + 5.8)); e = .22 if lv else .5
        rod(p, m, e, 'plaster', TRIM, n=5 if lv == 2 else 3); rod(m, q, e * .7, 'plaster', TRIM, n=5 if lv == 2 else 3); ball(q[0], q[1] + .3, q[2], .5 if lv else 1.0, 'lamp', 0xffe6b8, n=by(8, 6, 4), m=by(5, 3, 2))
    if lv: O = [(math.sin(TAU * i / 24) * (r + 5.6), z + 6, math.cos(TAU * i / 24) * (r + 5.6)) for i in range(25)]; [rod(a, b, .1, 'neon', AMBER, n=3) for a, b in zip(O, O[1:])]


def lit_ring(W, y, d, col, r=.08):
    """A tube round a building that is there from afar too."""
    r = r * by(1, 1.4, 3.0); W.band(0, W.len, y - r, y + r, d, d + r, 'neon', col, 'otb' if LV.now == 2 else 'o')


@make(reach=3.0)
def ripple(lv):
    """Balconies that run in waves across the whole face, each floor a step behind the last. 28 storeys."""
    n, h = 28, 3.25; plan = lambda t: round_rect(40, 17, 3.0, z=8.5, n=by(1.9, 3.4, 12)); out = lambda u, i: 2.0 + 1.25 * math.sin(u * TAU * 5 + i * .42) * (.45 + .55 * math.sin(PI * min(1, i / 9)))
    core = lambda W, i: [(W.find(-3.5, -8.5) if False else 0.0, 0.01)]; W, top = floors(plan, n, h, 0, out, seed=.12, bays=3.6, far=7, t=.30, col=SNOW, pane=LAGOON)
    crown(W, top, 2.2, 1.2); bx(-14, 14, top, top + 5, -5.5, 4.5, 'plaster', TRIM, 'b'); bx(-16, 16, top + 5, top + 5.5, -7.5, 7.0, 'plaster', TRIM, '' if lv else 'b')
    if lv: [cyl(x, 6, top, top + 5, .25, 'plaster', TRIM, n=6, top=False) for x in (-14.5, -7, 0, 7, 14.5)]; [ac(-10 + 4 * i, top + 5.5, -2, 0, 1.5) for i in range(6)]
    B = Wall([(-16, -7.5), (-16, 7), (16, 7), (16, -7.5)]); lit_ring(B, top + 5.25, .02, 0x7fe0ff, .10); rod((11, top + 5, -3), (11, top + 15, -3), .1 if lv else .25, 'metal', 0xe0e2e4, n=3); ball(11, top + 15, -3, .25 if lv else .6, 'neon', RED, n=5, m=2)


@make(reach=3.0)
def ribbons(lv):
    """White bands that sweep round the corners and swell towards the sea, with a cut in the middle where the glass runs to the ground. 22 storeys."""
    n, h = 22, 3.3; plan = lambda t: round_rect(46, 17, 7.0, z=8.5, n=by(2.4, 4.8, 20))
    def out(u, i):
        s = abs(((u * 2) % 1) - .5) * 2; return 1.3 + 1.5 * (s ** 2) * (1 - i / n * .5) + (.8 if (i // 2) % 5 == 0 else 0)
    W, top = floors(plan, n, h, 0, out, 'solid', seed=.83, bays=3.8, far=11, t=.34, solidh=.8, col=SNOW, pane=STEELG); crown(W, top, 2.0, 1.3)
    for x in (-2.6, 2.6): bx(x - .35, x + .35, 0, top + 6.5, 6, 12.2, 'plaster', TRIM, 'b')
    bx(-2.25, 2.25, 0, top + 4, 8, 11.6, 'room', LAGOON, 'bklrt') if lv == 0 else [bx(-2.25, 2.25, i * h, i * h + h - .25, 8, 11.6, 'room', LAGOON, 'bklrt') for i in range(n + 1)]
    if lv: [bx(-2.25, 2.25, i * h + h - .25, i * h + h, 8, 11.7, 'metal', 0xdfe3e4, 'klrtb') for i in range(n + 1)]
    bx(-16, 16, top, top + 4.6, -5.5, 5.0, 'plaster', TRIM, 'b'); bx(-18, 18, top + 6.0, top + 6.5, -7, 9.5, 'plaster', TRIM, '' if lv else 'b')
    if lv: [bx(x - .2, x + .2, top + 1, top + 6, 8.4, 8.8, 'plaster', TRIM, 'tb') for x in (-17, -11, 11, 17)]
    lit([(-2.6, 3, 12.24), (-2.6, top + 6.3, 12.24)], .16, 0xffe0b0); lit([(2.6, 3, 12.24), (2.6, top + 6.3, 12.24)], .16, 0xffe0b0)


@make(reach=2.6)
def fins(lv):
    """Glass between white blades that rise to different heights, so that the top is a wave. 27 storeys."""
    n, h, w, d = 27, 3.3, 32.0, 19.0; plan = lambda t: rect(w, d, z=9.5); W, top = floors(plan, n, h, 0, lambda u, i: .55, seed=.55, bays=3.2, far=9, bare=True, t=.5, col=0xdfe6e6, pane=SKY)
    c = 10; f = lambda j: top + 3 + 6.5 * math.sin(PI * (j + .6) / (c + 1.2)) + (2.5 if j % 2 else 0)
    for j in range(c + 1):
        x = -w / 2 + w * j / c; y = f(j)
        for z0, z1, s in ((9.4, 11.6, 1), (-d + 7.9, -d + 9.6, -1)):
            if s < 0 and lv == 0 and j % 2: continue
            bx(x - .22, x + .22, 0, y, z0, z1, 'plaster', TRIM, 'bk' if s > 0 else 'bf')
        if lv: lit([(x, top - 12, 11.63), (x, y - .3, 11.63)], .10, 0xbfeaff)
        elif j % 2 == 0: lit([(x, top - 12, 11.63), (x, y - .3, 11.63)], .12, 0xbfeaff)
    for s in (-1, 1):
        for j in range(5 if lv else 3): z = 9.5 - d * (j + 1) / (6 if lv else 4); bx(s * w / 2 - (0 if s > 0 else 1.5), s * w / 2 + (1.5 if s > 0 else 0), 0, top + 2.4, z - .2, z + .2, 'plaster', TRIM, 'b' + ('l' if s > 0 else 'r'))
    if lv:  # a balcony in every other field
        for i in range(1, n):
            for j in range(c):
                if (i + j) % 2 or (j in (4, 5) and i % 3): continue
                x0, x1 = -w / 2 + w * j / c + .22, -w / 2 + w * (j + 1) / c - .22; y = i * h; bx(x0, x1, y - .2, y, 10.0, 11.4, 'plaster', TRIM, 'klr'); K = Wall([(x0, 11.35), (x1, 11.35)], False); K.rail(0, K.len, y, 0, 'glass', step=9) if lv == 2 else K.strip(0, K.len, y, y + 1.0, 0, 'glass', FROST)
    crown(W, top, .5, 1.0); bx(-11, 11, top, top + 4, -6, 5, 'plaster', 0xe8ecec, 'b')


@make(reach=3.0)
def terraces(lv):
    """Steps down towards the south, every one a garden. 18 storeys."""
    n, h, d = 18, 3.35, 17.0; X1 = 24.0; w = lambda i: 60 - 6.2 * (i // 3); seg = 6
    for q in range(seg):
        ww = w(q * 3); x0 = X1 - ww; plan = lambda t, x0=x0, q=q: round_rect(X1 - x0, d - q * .5, 2.4, z=8.5 - q * .5, x=(X1 + x0) / 2, n=by(3.0, 6, 16)); W, top = floors(plan, 3, h, q * 3 * h, lambda u, i: 1.7, 'glass', seed=.2 + q * .11, bays=3.6, far=3, div=7.2, pane=JADE)
        B = crown(W, top, 1.7, .95, roof=q == seg - 1)
        if q < seg - 1:
            nx = X1 - w((q + 1) * 3); bx(x0, nx + .5, top - .1, top + .05, -d + 8.6, 8.4 - q * .5, 'stone', 0xd8ccba, 'b'); shrubs(x0 - .6, nx - .6, 7.4 - q * .5, 8.6 - q * .5, top + .7, 7, (.6, 1.1), 40 + q); shrubs(x0 - .7, x0 + .5, -6, 6, top + .7, 5, (.7, 1.2), 60 + q)
            if lv == 0: bx(x0 - .8, nx, top + .7, top + 1.8, -5, 8, 'leaf', 0x55802f, 'b')
            else: umbrella(x0 + 3, 1, top + .05, 0xf6f3ec); lounger_simple_at(x0 + 3, 2.6, top + .05); bx(x0 + 1.4, x0 + 5, top + .05, top + .5, -5.5, -2.0, 'pool', 0x37c3cf, 'b')
    bx(X1 - 16, X1 - 3, top, top + 4.6, -6, 4, 'plaster', TRIM, 'b'); bx(X1 - 17, X1 - 1.6, top + 4.6, top + 5.1, -7, 6, 'plaster', TRIM, '' if lv else 'b'); bx(X1 + .4, X1 + 2.2, 0, top + 9, -4, 3, 'plaster', TRIM, 'b'); lit([(X1 + 2.23, 4, 2.6), (X1 + 2.23, top + 8.4, 2.6)], .16, AMBER, n=(1, 0, 0)); lit([(X1 + 2.0, 4, 3.03), (X1 + 2.0, top + 8.4, 3.03)], .16, AMBER)


def lounger_simple_at(x, z, y):
    with at(x, y, z): lounger_simple(-.5, 0); lounger_simple(.5, 0)


@make(reach=2.6)
def condo_70(lv):
    """An apartment house of the seventies: twenty floors all alike, painted balcony walls, stairs at both ends. Takes a tint."""
    n, h, w, d = 20, 2.95, 44.0, 15.0; W = Wall(rect(w, d, z=7.5), seed=.38); F = lambda x: W.find(x, 7.5); K = lambda x: W.find(x, 7.5 - d); step = 1 if lv else 4
    for i in range(0, n, step):
        y = i * h; k = min(step, n - i); H = k * h
        if lv == 0: W.storey(y, y + H, [Win(F(-w / 2 + .6), F(w / 2 - .6), .2, H - .2, 'pane', n=10)] + rear(W, 0, w, 7.5 - d, H - .3), WALL, floor=i); bx(-w / 2 + .4, w / 2 - .4, y - .2, y + .9, 7.6, 9.2, 'plaster', WALL, 'kb', tint=1.0); continue
        W.storey(y, y + h, [Win(F(-w / 2 + 5.5 * j + .4), F(-w / 2 + 5.5 * j + 5.1), .03, 2.45, 'door' if lv == 2 else 'pane', n=4) for j in range(8)] + [Win(K(x) - .9, K(x) + .9, .9, 2.3, n=2, nosill=1) for x in (-18, -12.5, -7, -1.5, 1.5, 7, 12.5, 18)] + [Win(W.find(s * w / 2, z) - .7, W.find(s * w / 2, z) + .7, .9, 2.3, n=1, nosill=1) for s in (-1, 1) for z in (3.5, -3.5)], WALL, floor=i, tint=.35)
        W.band(F(-w / 2 + .3), F(w / 2 - .3), y - .22, y, 0, 1.65, 'plaster', TRIM, 'otbe')
        if i:
            for j in range(8): a, b = F(-w / 2 + 5.5 * j + .3), F(-w / 2 + 5.5 * j + 5.2); m = a + (b - a) * (.55 if (j % 2) else .45); p, q = ((a, m), (m, b)) if j % 2 else ((m, b), (a, m)); W.band(p[0], p[1], y, y + 1.0, 1.52, 1.65, 'plaster', WALL, 'oti', tint=1.0); W.rail(q[0], q[1], y, 1.62, 'bars', 0xe9ebe8, step=.4 if lv == 2 else None)
    top = n * h; [bx(-w / 2 + 5.5 * j - .13, -w / 2 + 5.5 * j + .13, 0, top, 7.5, 9.1, 'plaster', WALL, 'bk', tint=.35) for j in range(0, 9, 1 if lv else 8)]
    W.parapet(top, 1.0); bx(-w / 2 - 2.4, -w / 2, 0, top + 3, -3, 3.4, 'plaster', WALL, 'br', tint=1.0); bx(w / 2, w / 2 + 2.4, 0, top + 3, -3, 3.4, 'plaster', WALL, 'bl', tint=1.0); bx(-8, 8, top, top + 4.2, -4.5, 3, 'plaster', WALL, 'b', tint=1.0)
    if lv: [bx(s * (w / 2 + 2.4) + (-.02 if s < 0 else 0), s * (w / 2 + 2.4) + (.02 if s > 0 else 0), i * h + 1.0, i * h + 2.0, -.6, .8, 'glass', 0x9fc0c4, 'tbkf') for s in (-1, 1) for i in range(n)]; [ac(-6 + 3 * i, top + 4.2, -1, 0, 1.4) for i in range(5)]; rod((5, top + 4, 0), (5, top + 12, 0), .07, 'metal', 0xe0e2e4); ball(5, top + 12, 0, .2, 'neon', RED)


@make(reach=2.6)
def shell(lv):
    """The long hotel: a slab bent like a shell round its garden, fourteen storeys, a taller lift tower at one end with the name on it."""
    n, h, w = 14, 3.25, 86.0; m = by(30, 15, 8); P = lambda t: bent(w, 14, 11, 7, m); solid = lambda W, i: [(0.0, W.find(-w / 2, -6)), (W.find(w / 2, -6), W.len)]
    W, top = floors(P, n, h, 0, lambda u, i: 1.7, 'glass', seed=.71, bays=4.1, far=14, pane=LAGOON, solid=solid, div=8.2, core=WALL, coretint=.6)
    if lv:  # windows in the back
        for i in range(n): [W.strip(u - 1.1, u + 1.1, i * h + .7, i * h + 2.6, .05, 'room', LAGOON, (j * 2, i, j * 2 + 1, i + 1), seed=.2) for j, u in enumerate(np.linspace(W.find(-w / 2, -6) - 3, 3, 9))]; [W.strip(u - 1.1, u + 1.1, i * h + .7, i * h + 2.6, .05, 'room', LAGOON, (j * 2 + 30, i, j * 2 + 31, i + 1), seed=.3) for j, u in enumerate(np.linspace(W.len - 3, W.find(w / 2, -6) + 3, 9))]
    crown(W, top, 1.7, 1.0); bx(w / 2 - .5, w / 2 + 6.5, 0, top + 9, -7, 5.5, 'plaster', WALL, 'b', tint=1.0); bx(w / 2 - 1, w / 2 + 7, top + 9, top + 9.6, -7.5, 6, 'plaster', TRIM, '' if lv else 'b'); bx(w / 2 + 2.2, w / 2 + 3.8, 3, top + 8, 5.5, 5.56, 'room', LAGOON, 'bklrt')
    lit([(w / 2 + 6.0, 4, 5.54), (w / 2 + 6.0, top + 8.6, 5.54)], .16, PINK); lit([(w / 2, 4, 5.54), (w / 2, top + 8.6, 5.54)], .16, PINK)
    sign('MAR LINDA', 3.0, -6, top + 2.0, -1.5, PINK); bx(-22, 10, top + 1.2, top + 1.6, -2.4, -1.5, 'metal', 0x9aa0a6, 'b') if lv else 0
    bx(-34, -22, top, top + 3.6, -10, -4, 'plaster', WALL, 'b', tint=.6)
    if lv: [ac(-18 + 5 * i, top + .1, -6, 0, 1.4) for i in range(7)]


@make(reach=2.6)
def sawtooth(lv):
    """A thin tower end-on to the road, its sides folded so that every room looks at the sea. 24 storeys."""
    n, h, w, d, c = 24, 3.25, 21.0, 34.0, 7; s = d / c
    def plan(t):
        L, R = [], []
        for j in range(c): z = -d / 2 + s * j; L += [(-w / 2 + 2.2, z), (-w / 2, z + s * .82)]; R += [(w / 2 - 2.2, z), (w / 2, z + s * .82)]
        return [(0, -d / 2)] + (L + [(-w / 2 + 1, d / 2 - .4), (0, d / 2 + 1.6), (w / 2 - 1, d / 2 - .4)] if lv else [(-w / 2 + 1, -d / 2), (-w / 2, d / 2 - 1), (0, d / 2 + 1.6), (w / 2, d / 2 - 1), (w / 2 - 1, -d / 2)]) + (R[::-1] if lv else [])
    front = lambda u: max(0, 1 - abs(u - .5) * 6); W, top = floors(plan, n, h, 0, lambda u, i: .55 + 1.7 * front(u) * (1 if i % 2 else .7), 'glass', seed=.93, bays=3.0, far=8, t=.26, pane=JADE)
    crown(W, top, 1.0, 1.1); bx(-6, 6, top, top + 5, -10, 6, 'plaster', TRIM, 'b'); bx(-7.5, 7.5, top + 5, top + 5.5, -11.5, 9, 'plaster', TRIM, '' if lv else 'b'); bx(-.3, .3, 0, top + 12, d / 2 + 1.4, d / 2 + 4.4, 'plaster', TRIM, 'bk'); lit([(0, 4, d / 2 + 4.43), (0, top + 11.6, d / 2 + 4.43)], .14, 0x7fffd8)
    if lv: [ac(-4 + 4 * i, top + 5.5, -4, 0, 1.4) for i in range(3)]
