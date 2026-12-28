"""The towers of downtown and Brickell: fifteen designs, each with its own foot, shaft and crown. See city_downtown_kit.py."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from city_downtown_kit import *

W_ = M('plaster', 0xf3efe8, 1.0)          # takes the copy's own colour
WB = W_.bare(); PB = M('paint', 0xf2eee6, 0, 0); SLAB_ = M('concrete', 0xe6e1d8, 0, 0); FRAME = M('metal', 0x3a3e46, 0, 0); SILVER = M('metal', 0xbcc1c6, 0, 0)


def deck(w, d, y, lv, R, m, hole=None, pool=True, x=0, z=0):
    """The roof of the podium: parapet, pool, sun beds, plants. hole: (w, d, z) taken up by the tower."""
    ring = rect(w, d, x, z); cap(ring, y, DECK_ if lv else ROOF)
    if lv == 0: loft(ring, y, ring, y + 1.1, m); return
    curb(ring, y, .5, .35, m); rail([(p[0], p[1]) for p in grow(ring, -.18)], y + .5, STEEL, min(lv, 1), .75, glass=PALE)
    hw, hd, hz = hole or (0, 0, 0)
    for i in range(int(w / 5)):
        px = -w / 2 + 2.5 + i * 5
        if R.random() < .8: palm(x + px, y, z + d / 2 - 1.6, R.uniform(3.4, 5.4), min(lv, 1), R)
        crown_leaves(x + px + 2.2, y + .5, z + d / 2 - 1.3, .9, 1, R, None, .7)
    if pool and w - hw > 12:
        s = 1 if R.random() < .5 else -1; px = x + s * (hw / 2 + (w / 2 - hw / 2) / 2); cb(px, y, z, (w - hw) / 2 - 3, .35, d * .5, WPAINT, 'd'); q((px - (w - hw) / 4 + 1.9, y + .37, z + d * .23), (px + (w - hw) / 4 - 1.9, y + .37, z + d * .23), (px + (w - hw) / 4 - 1.9, y + .37, z - d * .23), (px - (w - hw) / 4 + 1.9, y + .37, z - d * .23), WATER)


def podium(w, d, nf, lv, R, style, m, a, z=0, shaft=None, front='lobby', h0=5.6, fh=3.1, wave=.7, stone=STONE_, deck_=True):
    """Shops and a lobby at street level, a few parking floors behind a screen, a pool deck on top. Returns the height of the deck."""
    ring = rect(w, d, 0, z); W = walls(ring); top = h0 + nf * fh
    for k, (A, B) in enumerate(W):
        with wall(A, B) as L:
            if k == 0 and front == 'lobby':
                e = min(13, L * .36)
                with at((L - e) / 2): lobby(e, h0, lv, stone)
                with at(0): shopfront((L - e) / 2, h0, lv, R, m=stone, hood=.5)
                with at((L + e) / 2): shopfront((L - e) / 2, h0, lv, R, m=stone, hood=.5)
                if lv: canopy((L - e) / 2 - 1, (L + e) / 2 + 1, h0 - 1.0, 4.6, lv, posts=True)
            elif k == 0 or (k != 2 and R.random() < .8): shopfront(L, h0, lv, R, m=stone, hood=.4 if k == 0 else .15)
            else:
                sheet(0, 0, L, h0, 0, M('concrete', 0xbfb8ac))
                if lv: [bx(2 + i * 6, 5.6 + i * 6, 0, 3.6, 0, .08, M('metal', 0x8b9096), 'b') for i in range(int((L - 2) / 6))]
            if nf: garage(L, h0, nf, fh, lv, R, style if k != 2 else 'louvre', m, a, wave)
            if lv: bx(0, L, h0 - .12, h0 + .3, -.05, .55, m, 'b')
    if deck_: deck(w, d, top, lv, R, m, shaft)
    return top


def around(ring, fn, y=0.0):
    for k, (A, B) in enumerate(walls(ring)):
        with wall(A, B, y) as L: fn(L, k)


def roof(ring, y, lv, m, h=1.3):
    cap(ring, y, ROOF)
    if lv: curb(ring, y, h, .4, m)
    else: loft(ring, y, ring, y + h, m)


def lattice(x, y, z, h, w, m, lv, step=None):
    """A square lattice mast."""
    s = step or w * 1.25; n = max(1, int(h / s)); s = h / n; t = .1 * w + .03; a = w / 2
    for sx in (-1, 1):
        for sz in (-1, 1): bx(x + sx * a - t / 2, x + sx * a + t / 2, y, y + h, z + sz * a - t / 2, z + sz * a + t / 2, m, 'du')
    if lv == 0: return
    if lv == 1: n = max(1, n // 2); s = h / n
    C = [(-a, a), (a, a), (a, -a), (-a, -a)]
    for i in range(n):
        for k in range(4): p, r = C[k], C[(k + 1) % 4]; p, r = (p, r) if i % 2 else (r, p); bar((x + p[0], y + i * s, z + p[1]), (x + r[0], y + (i + 1) * s, z + r[1]), t * .6, t * .6, m)


def boom(x0, x1, y, m, lv, w=1.2, h=1.5):
    """A three-cornered jib along x."""
    n = max(2, int(abs(x1 - x0) / (1.8 if lv == 2 else 3.6))); bar((x0, y + h, 0), (x1, y + h, 0), .18, .18, m)
    for z in (-w / 2, w / 2): bar((x0, y, z), (x1, y, z), .16, .16, m)
    if lv == 0: return
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; c = (a + b) / 2
        for s in (-1, 1): bar((a, y, s * w / 2), (c, y + h, 0), .08, .08, m); bar((c, y + h, 0), (b, y, s * w / 2), .08, .08, m)


def tower_crane(h, reach, lv, m):
    cb(0, 0, 0, 5, 1.2, 5, GREY); lattice(0, 1, 0, h - 1, 2.0, m, lv, 2.6); cb(0, h, 0, 2.6, 1.2, 2.6, m); cb(1.6, h + .2, 1.5, 1.6, 2.2, 1.6, WPAINT); sheet(.9, h + .9, 2.3, h + 2.1, 2.33, M('glass', 0x36505c, 0, 0)); lattice(0, h + 1.2, 0, 8, 1.4, m, min(lv, 1))
    boom(1, reach, h + 1.4, m, lv); boom(-1, -15, h + 1.4, m, lv); cb(-13, h - 1.6, 0, 3.4, 3, 1.6, GREY)
    for x in (reach * .45, reach * .85, -13): bar((0, h + 9, 0), (x, h + 2.9, 0), .1, .1, DARK)
    x = reach * .62; cb(x, h + .9, 0, 1.6, .5, 1.2, DARK); bar((x, h + .9, 0), (x, h - 34, 0), .07, .07, DARK); cb(x, h - 35.2, 0, 1.2, 1.2, .5, M('paint', 0xc8432e, 0, 0)); cb(reach, h + 1.4, 0, .5, .5, .5, RED); cb(0, h + 9.2, 0, .5, .6, .5, RED)


# ---------------------------------------------------------------- 1

@model
def fins(lv, R):
    """Brickell glass: white fins from podium to sky, cut corners, a lantern of fins on top."""
    top = podium(42, 38, 5, lv, R, 'fins', W_, M('metal', 0xd8dcde, 0, 0), shaft=(34, 30, 0)); gl = tinted('blue'); n = 47; fh = 3.75; H = n * fh; f = M('paint', 0xf4f3ef, .3, 0)
    A = [(-14, 15), (14, 15), (17, 12), (17, -12), (14, -15), (-14, -15), (-17, -12), (-17, 12)]; lo = 34; cap(A, top + .02, ROOF)
    def side(L, k):
        curtain(L, 0, lo if k in (5, 6) else n, fh, 1.55 if lv else 3, lv, gl, FRAME, 1.15)
        if L > 5:
            c = round(L / 4.65)
            for i in range(0, c + 1, 1 if lv else 2): bx(i * L / c - .16, i * L / c + .16, 0, H + 9 if k not in (5, 6) else lo * fh, .05, .85, f, 'bd')
    around(A, side, top); y = top + H; cap(A, y, ROOF); plant_room(22, 18, 6.5, y, lv, M('metal', 0xc4c9cd, 0, 0))
    if True:  # the lower shoulder on the left
        s = [(-17.4, 12), (-14, 15.4), (-14, -15.4), (-17.4, -12)]; ys = top + lo * fh; loft(s, ys, s, y, M('metal', 0xb4bcc2, 0, 0)); cap(s, y, ROOF)
    for A_, B_ in walls(A)[:5]:
        with wall(A_, B_, y) as L: bx(0, L, 8.2, 9, .05, .5, f, 'b' if lv else 'bud'); sheet(0, 7.7, L, 7.95, .3, M('lamp', 0xd8ecff))
    if lv:
        helipad(0, y + 11, 0, 8.5, lv)
        for sx in (-1, 1):
            for sz in (-1, 1): rod((sx * 5, y + 6, sz * 5), (sx * 5, y + 10.8, sz * 5), .25, STEEL, 5)
    mast(-12, y, -9, 26, lv)


# ---------------------------------------------------------------- 2

def wavy(n, a, b, amp, k, ph, t): return [(math.cos(-i * TAU / n + PI) * (a + amp * math.sin(k * i * TAU / n + ph + t)), math.sin(-i * TAU / n + PI) * -(b + amp * math.sin(k * i * TAU / n + ph + t * 1.3)) * -1) for i in range(n)]


@model
def marina(lv, R):
    """A condo tower whose balconies ripple from floor to floor."""
    top = podium(44, 38, 3, lv, R, 'louvre', W_, WPAINT, shaft=(38, 30, 0)); n = 41; fh = 3.3; np_ = {2: 32, 1: 16, 0: 10}[lv]; sq = lambda P: [(math.copysign(abs(p[0] / 19) ** .8 * 19, p[0]), math.copysign(abs(p[1] / 14.5) ** .8 * 14.5, p[1])) for p in P]
    core = sq(wavy(np_, 16.4, 12.4, 0, 3, 0, 0)); loft(core, top, core, top + n * fh, ROOM, True, (44 if lv else 18, n if lv else n / 1.5))
    for j in range(0, n + 1, 1 if lv else 3):
        y = top + j * fh; r = sq(wavy(np_, 18.2, 13.9, 1.0, 3, 0, j * .17)); e = WB if j % 7 else PB
        loft(r, y - .24, r, y + .16 if lv else y + 1.1, e, True); cap(r, y - .24, WB.dim(.9), False)
        if j < 6 and lv: cap(r, y + .16, WB)
        if lv: loft(grow(r, -.1), y + .2, grow(r, -.1), y + 1.12, PALE, True)
        if lv == 2: loft(grow(r, -.04), y + 1.12, grow(r, -.04), y + 1.2, SILVER, True)
        if lv == 2 and j < n:
            for i in range(0, np_, 4): p, c = r[i], core[i]; poly(((c[0], y, c[1]), (p[0] * .97, y, p[1] * .97), (p[0] * .97, y + 2.6, p[1] * .97), (c[0], y + 3, c[1])), WB)
    if lv:
        for i in range(0, np_, 2 if lv == 2 else 5): c = core[i]; rod((c[0], top, c[1]), (c[0], top + n * fh, c[1]), .09, FRAME, 4)
    y = top + n * fh + .2; r = sq(wavy(np_, 18.2, 13.9, 1.0, 3, 0, n * .17)); cap(r, y, DECK_); loft(r, y - .3, r, y + 1.2, WB, True); plant_room(17, 12, 6, y, lv, WB); S = lambda a, b: sq(wavy(np_, a, b, 0, 3, 0, 0))
    loft(S(12, 9), y + 7.4, S(13, 10), y + 7.9, WB, True); cap(S(13, 10), y + 7.9, WB); loft(S(13.1, 10.1), y + 7.45, S(13.1, 10.1), y + 7.7, CYAN, True)
    if lv:
        for a in np.linspace(0, TAU, 9)[:-1]: palm(math.cos(a) * 14.5, y, math.sin(a) * 10.5, 4.6, 1, R)
    mast(0, y + 7.9, 0, 12, lv, .18)


# ---------------------------------------------------------------- 3

@model
def pyramid(lv, R):
    """1985: rose granite, steps, a glass pyramid with lights along its edges."""
    G, C = M('stone', 0xc99a8c, 0, 0), M('stone', 0xe8dccb, 0, 0); g1, c1 = M('stone', 0xc99a8c), M('stone', 0xe8dccb); fh = 3.7; fr = M('metal', 0x6a5a48, 0, 0); base = rect(42, 38)
    def foot(L, k):
        nb = round(L / 7); w = L / nb
        for i in range(nb):
            x = (i + .5) * w; room(i * w + 1.1, 0, (i + 1) * w - 1.1, 11.5, -1.6, 1, 2, shade=True)
            if lv:
                bx(i * w + 1.1, (i + 1) * w - 1.1, 5.4, 6.3, -1.6, -1.2, G, 'blr')
                for u in (x - .9, x + .9): bx(u - .06, u + .06, 0, 11.5, -1.6, -1.45, fr, 'bdu')
                P = [(x - math.cos(t) * (w / 2 - 1.1), 8.4 + math.sin(t) * 3.1) for t in np.linspace(0, PI, (8 if lv == 2 else 5) + 1)]
                for a, b in zip(P, P[1:]): q((a[0], a[1], 0), (b[0], b[1], 0), (b[0], 13, 0), (a[0], 13, 0), c1); q((a[0], a[1], -1.6), (b[0], b[1], -1.6), (b[0], b[1], 0), (a[0], a[1], 0), c1.dim(.8))
            else: sheet(i * w + 1, 10.5, (i + 1) * w - 1, 13, 0, c1)
        for i in range(nb + 1):
            x = i * w; a, b = max(0, x - 1.1), min(L, x + 1.1); bx(a, b, 0, 13, -1.6 if lv else 0, 0, c1, 'bdu')
            if lv: bx(a, b, 0, 1.4, 0, .14, g1, 'bd')
            if lv == 2 and 0 < i < nb: bx(x - .25, x + .25, 4.4, 5.2, .1, .45, WARM)
        if k == 0 and lv: canopy(L / 2 - 5, L / 2 + 5, 5.2, 3.6, lv, fr)
    around(base, foot); cap(base, 0.05, GRAN); cornice(base, 13, [(0, 0), (.5, .2), (.5, .7), (.9, 1.0), (.9, 1.5), (0, 1.7)] if lv else [(0, 0), (.9, 1.7), (0, 1.7)], g1); cap(base, 14.6, ROOF); y = 14.6
    for w, d, n in ((38, 34, 24), (32, 28, 13), (25, 22, 8), (18, 16, 4)):
        r = rect(w, d); cap(r, y, ROOF)
        def side(L, k, n=n):
            nb = 2 * round(L / 5.4); relief(L, 0, n, fh, L / nb, lv, C, fr, sill=1.0, head=.5, pier=.9, deep=.3, bands=G, edge=2.6)
            if lv:  # a glass bay up the middle
                e = L * .2
                for s in (-1, 1): bx(L / 2 + s * e - .35, L / 2 + s * e + .35, 0, n * fh + 1, 0, .5, C, 'bd')
                with at(L / 2 - e, 0, .16): curtain(e * 2, 0, n, fh, 1.8, 1, tinted('rose'), fr, 1.0)
        around(r, side, y); y += n * fh; cornice(r, y - .2, [(0, 0), (.6, .3), (.6, 1.3), (-.5, 1.3), (-.5, .3)] if lv else [(0, 0), (.5, 1.3), (-.5, 1.3)], G); loft(grow(r, .64), y + .35, grow(r, .64), y + .6, WARM)
        if lv and w > 18:
            for sx in (-1, 1):
                for sz in (-1, 1): p = rect(3.4, 3.4, sx * (w / 2 - 1.7), sz * (d / 2 - 1.7)); loft(p, y, p, y + 3, C); loft(p, y + 3, [(sx * (w / 2 - 1.7), sz * (d / 2 - 1.7))] * 4, y + 6.5, tinted('green'))
    r = rect(17, 15); loft(r, y + 1.1, r, y + 3, C); loft(rect(16, 14), y + 3, [(0, 0)] * 4, y + 21, ROOM, uv=(20, 8))
    for p in r: bar((p[0] * 16 / 17, y + 3, p[1] * 14 / 15), (0, y + 21, 0), .5, .5, M('neon', 0xffd27a))
    if lv:
        for t in (.25, .5, .75): p = rect(16 * (1 - t) + .15, 14 * (1 - t) + .15); loft(p, y + 3 + 18 * t, p, y + 3.35 + 18 * t, C)
    mast(0, y + 20.5, 0, 18, lv, .3)


# ---------------------------------------------------------------- 4

@model
def bands(lv, R):
    """Three drums cut from one circle, every floor edged in light: the tower that changes colour on game nights."""
    fh = 3.8; np_ = {2: 26, 1: 13, 0: 8}[lv]; arc = lambda r, f: [(-r, f), *[(-math.cos(i * PI / np_) * r, f + math.sin(i * PI / np_) * r * .98) for i in range(1, np_)], (r, f), (r, f - 12), (-r, f - 12)]
    top = podium(44, 40, 4, lv, R, 'panels', M('concrete', 0xd9d4cb), M('metal', 0xb9c4cc, 0, 0), shaft=(38, 34, 0)); y = top; m = M('metal', 0xdadfe2, 0, 0)
    for i, (r, n, hue) in enumerate(((19.5, 19, 0x7fd8ff), (16.5, 15, 0xc79bff), (13.5, 11, 0xff9fd0))):
        A = arc(r, -3.5); H = n * fh; l = M('neon', hue)
        if lv < 2: rounds(A, y, n, fh, lv, m, .7, .75, int(r * 2.6), True, l)
        else: loft(A, y, A, y + H, ROOM, True, (int(r * 2.6), n))
        for j in range(0, n + 1) if lv == 2 else ():
            v = y + j * fh; O = grow(A, .25); loft(O, v - .7, O, v + (.75 if lv else 1.6), m, True)
            if lv == 2: cap(O, v - .7, m, False)
            if j: loft(grow(O, .06), v - .2, grow(O, .06), v + (.1 if lv else .35), l, True)
        if lv:
            for p in A[::2]: rod((p[0], y, p[1]), (p[0], y + H, p[1]), .1, FRAME, 4)
        y += H; cap(grow(A, .25), y + .7, ROOF); loft(grow(A, .25), y + .7, grow(A, .25), y + 1.9, m, True)
        if i < 2 and lv:
            for a in np.linspace(.4, PI - .4, 6): palm(math.cos(a) * (r - 1.6), y + .7, -3.5 + math.sin(a) * (r - 1.6), 3.4, 1, R)
    plant_room(17, 9, 6, y + .7, lv, M('metal', 0xc4c9cd, 0, 0)); mast(-5, y + 6.7, 0, 22, lv, .25); mast(5, y + 6.7, 0, 22, lv, .25)


# ---------------------------------------------------------------- 5

@model
def drum(lv, R):
    """A round tower with a ring of balconies to every floor and a landing pad on its hat."""
    top = podium(42, 40, 3, lv, R, 'green', W_, WPAINT, shaft=(38, 36, 0)); n = 38; fh = 3.3; np_ = {2: 28, 1: 16, 0: 9}[lv]; C = circle_(15.4, np_); loft(C, top, C, top + n * fh, ROOM, True, (36 if lv else 14, n if lv else n / 2))
    for j in range(0, n + 1, 1 if lv else 3):
        y = top + j * fh; o = 17.6 if j % 6 else 18.3; O = circle_(o, np_); loft(O, y - .22, O, y + (.95 if lv else 1.0), WB, True); cap(O, y - .22, WB.dim(.85), False)
        if lv == 2: loft(grow(O, -.05), y + .95, grow(O, -.05), y + 1.12, SILVER, True)
        if j == 0: cap(O, y + .02, DECK_)
        if j % 6 == 0: loft(circle_(o + .06, np_), y, circle_(o + .06, np_), y + .22, M('neon', 0x8fe9ff), True)
    k = 12 if lv else 6
    for i in range(k):
        with at(0, top, 0, (i + .5) * TAU / k): bx(-.18, .18, 0, n * fh, 15.2, 17.9, WB, 'bdu')
    y = top + n * fh; cap(circle_(17.6, np_), y + .1, ROOF); lathe_(0, 0, [(10, y), (10, y + 4)], M('glass', 0x46606a, 0, 0), np_); lathe_(0, 0, [(11, y + 4), (20, y + 6.2), (20.4, y + 7.6), (19, y + 8.4), (0, y + 8.6)], WB, np_); lathe_(0, 0, [(20.5, y + 6.6), (20.5, y + 7.1)], M('neon', 0xff5fb0), np_)
    lathe_(0, 0, [(7, y + 8.5), (7, y + 12.4)], M('metal', 0xc4c9cd, 0, 0), np_); helipad(0, y + 13, 0, 9.5, lv); mast(-8.4, y + 8.4, 0, 14, lv, .2)


# ---------------------------------------------------------------- 6

@model
def twin(lv, R):
    """Two slender towers, a bridge with a pool between them, thirty floors up."""
    top = podium(48, 38, 4, lv, R, 'fins', W_, M('metal', 0x8fb7b4, 0, 0), wave=1.0); fh = 3.4; gl = tinted('teal')
    for s, n in ((-1, 44), (1, 38)):
        x = s * 15.2; r = rect(14, 28, x, 0)
        def side(L, k, n=n, s=s):
            if k in (0, 2):
                curtain(L, 0, n, fh, 2.3, lv, WB, FRAME, .7)
                for j in range(1, n + 1, 1 if lv else 3):  # balconies
                    y = j * fh; w = L * (.62 if (j // 6) % 2 else .5); a = 0 if (s > 0) == (k == 0) else L - w; bx(a, a + w, y - .2, y + (.0 if lv else 1.0), 0, 2.0, WB, 'b')
                    if lv: bx(a + .05, a + w - .05, y + .02, y + 1.08, 0, 1.94, PALE, 'bdu')
                    if lv == 2: bx(a, a + w, y + 1.08, y + 1.15, 1.86, 1.98, SILVER, 'b')
            else: relief(L, 0, n, fh, 4.6, lv, WB, FRAME, sill=.6, head=.4, pier=1.6, deep=.25, edge=2.0); bx(L * .42, L * .58, 0, n * fh + 5, 0, .9, gl, 'bd')
        around(r, side, top); y = top + n * fh; roof(r, y, lv, WB); plant_room(9, 14, 5, y, lv, WB, x, 0); sheet(x - 7, y + .2, x + 7, y + .5, 14.1, CYAN); mast(x, y + 5, 0, 10 if s > 0 else 18, lv, .2)
    y = top + 27 * fh; R1 = rect(17, 11); slab(R1, y - 1.6, y, WB); q((-7, y + .06, 3), (7, y + .06, 3), (7, y + .06, -3), (-7, y + .06, -3), WATER); loft(rect(16.5, 11.1), y - 1.2, rect(16.5, 11.1), y - .9, CYAN)
    if lv:
        rail(R1, y, STEEL, 1, 1.2, PALE)
        for s in (-1, 1):
            for z in (-4.5, 4.5): bar((s * 8.2, y - 9, z), (0, y - 1.6, z), .5, .6, WB); palm(s * 6.6, y, z * .95, 3.6, 1, R)


# ---------------------------------------------------------------- 7

@model
def exo(lv, R):
    """Dark glass held in a white skeleton that flows like fabric."""
    top = podium(42, 38, 4, lv, R, 'panels', W_, M('paint', 0xe9e6df, 0, 0), shaft=(34, 30, 0)); n = 58; fh = 3.6; H = n * fh; A = rect(33, 29); around(A, lambda L, k: curtain(L, 0, n, fh, 2.4, min(lv, 1), tinted('smoke'), FRAME, .8), top); bone = M('concrete', 0xf0ede6, .2, 0); sg = {2: 26, 1: 13, 0: 7}[lv]
    for A_, B_ in walls(A):
        with wall(A_, B_, top) as L:
            for f in (0.02, .26, .5, .74, .98):
                P = []
                for i in range(sg + 1): t = i / sg; c = .5 + (f - .5) * (.62 + .38 * math.cos(t * TAU) if f not in (.02, .98) else 1 - .10 * math.sin(t * PI)); P.append((c * L, t * (H + 7), 1.0 - .5 * t))
                for a, b in zip(P, P[1:]):
                    w, w2 = 1.7 - .8 * a[1] / H, 1.7 - .8 * b[1] / H; q((a[0] - w / 2, a[1], a[2]), (a[0] + w / 2, a[1], a[2]), (b[0] + w2 / 2, b[1], b[2]), (b[0] - w2 / 2, b[1], b[2]), bone)
                    if lv: q((a[0] + w / 2, a[1], a[2]), (a[0] + w / 2, a[1], 0), (b[0] + w2 / 2, b[1], 0), (b[0] + w2 / 2, b[1], b[2]), bone); q((a[0] - w / 2, a[1], 0), (a[0] - w / 2, a[1], a[2]), (b[0] - w2 / 2, b[1], b[2]), (b[0] - w2 / 2, b[1], 0), bone)
            if lv:
                for j in range(0, n, 1 if lv == 2 else 2):
                    bx(L * .28, L * .72, j * fh - .12, j * fh + .12, 0, 1.4 - .4 * j / n, bone, 'blr')
                    if lv == 2 and j: sheet(L * .28, j * fh + .12, L * .72, j * fh + 1.15, 1.3 - .4 * j / n, PALE)
    y = top + H; cap(A, y, ROOF); plant_room(20, 16, 5, y, lv, bone); loft(rect(34, 30), y + 6.2, rect(34, 30), y + 7, bone); cap(rect(34, 30), y + 7, ROOF); cap(rect(34, 30), y + 6.2, bone, False); loft(rect(34.1, 30.1), y + 6.5, rect(34.1, 30.1), y + 6.7, M('neon', 0xbfe3ff)); helipad(0, y + 8.4, 0, 9, lv)


# ---------------------------------------------------------------- 8

@model
def twist(lv, R):
    """Every floor a little further round than the one below."""
    top = podium(42, 40, 2, lv, R, 'green', W_, WPAINT, shaft=(34, 34, 0)); n = 40; fh = 3.6; np_ = {2: 3, 1: 1, 0: 1}[lv]; base = rrect(30, 23, 5, np_); st = 1 if lv else 4; t = lambda j: turned(base, .042 * j)
    for j in range(0, n, st): y = top + j * fh; loft(grow(t(j), -2.0), y, grow(t(j + st), -2.0), y + fh * st, ROOM, True, (34 if lv else 14, 1), seed=(j * .37) % 1)
    for j in range(0, n + 1, st):
        y = top + j * fh; r = t(j); loft(r, y - .3, r, y + (.12 if lv else 1.0), WB, True); cap(r, y - .3, WB.dim(.88), False)
        if j < 5: cap(r, y + .12, WB)
        if lv: loft(grow(r, -.12), y + .12, grow(r, -.12), y + 1.1, PALE, True)
        if lv == 2: loft(grow(r, -.06), y + 1.1, grow(r, -.06), y + 1.18, SILVER, True)
    if lv:
        for c in range(6):
            P = [(math.cos(c * TAU / 6 - .042 * j) * 10.4, top + j * fh, math.sin(c * TAU / 6 - .042 * j) * 10.4) for j in range(0, n + 1, 4)]
            for a, b in zip(P, P[1:]): rod(a, b, .55, WB, 6 if lv == 2 else 4)
    y = top + n * fh; r = t(n); cap(r, y + .12, DECK_); loft(r, y, r, y + 1.4, WB, True); loft(grow(r, .05), y + .5, grow(r, .05), y + .8, M('neon', 0xffb0dc), True)
    with at(ry=.042 * n): plant_room(14, 9, 5.4, y, lv, WB); mast(0, y + 5.4, 0, 16, lv, .22)


# ---------------------------------------------------------------- 9

@model
def needle(lv, R):
    """The tallest one: bronze glass, notched corners, gardens in the sky and a spire."""
    top = podium(40, 40, 5, lv, R, 'fins', M('stone', 0xcbb79c), M('metal', 0x9c7c4e, 0, 0), shaft=(27, 27, 0), wave=.3); fh = 3.7; gl, br = tinted('bronze'), M('metal', 0xa98855, 0, 0); y = top; a = 13.5
    for i, n in enumerate((18, 18, 16, 9)):
        c = 3.2; A = rect(2 * a, 2 * a) if lv == 0 else [(-a + c, a), (a - c, a), (a - c, a - c), (a, a - c), (a, -a + c), (a - c, -a + c), (a - c, -a), (-a + c, -a), (-a + c, -a + c), (-a, -a + c), (-a, a - c), (-a + c, a - c)]; H = n * fh
        def side(L, k, n=n, H=H):
            curtain(L, 0, n, fh, 1.7, lv, gl, FRAME, 2.0)
            if L > 6 and lv:
                for f in (0.015, .33, .67, .985): bx(L * f - .3, L * f + .3, 0, H + 1.4, 0, .7, br, 'bd')
        around(A, side, y); y += H; cap(A, y, ROOF)
        if i < 3:  # a floor left open for trees
            b = grow(A, -3); loft(b, y, b, y + 6.4, ROOM, uv=(20, 1)); loft(A, y, A, y + 1.0, br); loft(grow(A, .1), y - .5, grow(A, .1), y - .15, WARM); e = a - 1.6
            for x in (-a + 3.8, a - 3.8):
                for z in (-a + .7, a - .7): bx(x - .5, x + .5, y, y + 6.4, z - .5, z + .5, br, 'du')
            if lv:
                for u in (-6, -1, 5):
                    for v in (e, -e): crown_leaves(u, y + 2.2, v, 1.7, 1, R); crown_leaves(v, y + 2.2, u, 1.7, 1, R)
            a -= 1.35; y += 6.4; cap(A, y, ROOF, False)
    r = rect(16, 16); loft(r, y, r, y + 9, M('metal', 0x8b7046, 0, 0)); cap(r, y + 9, ROOF)
    for p, k in ((8.6, 14), (6, 24)):
        for sx in (-1, 1):
            for sz in (-1, 1): bar((sx * p, y, sz * p), (sx * p * .6, y + k, sz * p * .6), .55, .55, br)
        g = rect(p * 1.2, p * 1.2); loft(g, y + k, g, y + k + .8, br); loft(grow(g, .05), y + k + .2, grow(g, .05), y + k + .55, WARM)
    mast(0, y + 9, 0, 44, lv, .6)


# ---------------------------------------------------------------- 10

@model
def terrace(lv, R):
    """Shifted white boxes with gardens on every step."""
    top = podium(46, 38, 2, lv, R, 'louvre', W_, M('wood', 0xa67c4e, 0, 0), shaft=(40, 30, 0)); fh = 3.4; y = top; N = 11; n = 3; H = n * fh; dp = 1.5 if lv else 0
    for i in range(N):
        dx = (0, 3.2, -2.6, 1.4, -3.4)[i % 5]; dz = (0, -1.6, 1.8, .4, -1.0)[i % 5]; k = 1 - .016 * i; w, d = 36 * k, 25 * k; r = rect(w, d, dx, dz)
        def side(L, k):
            curtain(L, 0, n, fh, 3.0, min(lv, 1), WB, FRAME, .5, inset=1.5 if lv else .4)
            if lv:
                for j in range(n):
                    if j: bx(0, L, j * fh - .3, j * fh, -1.5, 0, WB, 'blr')
                    sheet(.8, j * fh, L - .8, j * fh + 1.05, -.15, PALE)
                    if lv == 2: bx(.8, L - .8, j * fh + 1.05, j * fh + 1.12, -.2, -.08, SILVER, 'blr')
                if lv == 2:
                    for x in np.arange(6, L - 3, 6): bx(x - .1, x + .1, 0, H, -1.5, -.1, WB, 'bdu')
            bx(0, L, -.35, .12, -dp, .35, WB, 'b'); bx(0, L, H - .55, H + .05, -dp, .35, WB, 'b')
            for x in (.4, L - .4): bx(max(0, x - .4), min(L, x + .4), 0, H, -dp, .2, WB, 'bdu')
        around(r, side, y); cap(grow(r, .3), y - .35, WB.dim(.9), False); y += H; cap(r, y + .05, DECK_)
        if lv and i < N - 1:
            for A, B in walls(grow(r, -.5)):
                with wall(A, B, y) as L: planting(1, L - 1, .1, 0, 1.0, 2 if lv == 2 and i < 1 else 1, R, .9)
    roof(rect(w, d, dx, dz), y, lv, WB); plant_room(15, 10, 5, y, lv, WB, dx, dz); mast(dx, y + 5, dz, 12, lv, .2)
    if lv:
        for x in (-12, -6, 6, 12): palm(dx + x, y, dz + 8.5, 4.5, 1, R)


# ---------------------------------------------------------------- 11

@model
def brise(lv, R):
    """A 1971 slab on legs: deep concrete eggcrate, coloured panels."""
    w, d = 46, 18; n = 25; fh = 3.35; y0 = 11.5; C = M('concrete', 0xe2dbcf); CB = C.bare(); T = M('paint', 0xe6e1d8, 1.0, 0); r = rect(w, d, 0, 2); pl = rect(w + 2, d + 14, 0, 2)
    around(rect(30, 13, 0, 1), lambda L, k: lobby(L, y0 - .8, lv, C)); cap(pl, .14, M('stone', 0xcfc6b8)); loft(pl, 0, pl, .14, GRAN); cap(r, y0, C, False)
    for x in np.linspace(-w / 2 + 2.4, w / 2 - 2.4, 6):
        for z in (d / 2 + 1, -d / 2 + 3): loft(rect(.7, 2.4, x, z), .1, rect(1.9, 2.4, x, z), y0, C)
    def side(L, k):
        if k % 2:
            sheet(0, 0, L, n * fh, 0, CB); room(L / 2 - 1.7, 0, L / 2 + 1.7, n * fh, .02, 1, n)
            for s in (-1, 1): bx(L / 2 - .5 + s * 2.2, L / 2 + .5 + s * 2.2, 0, n * fh, 0, .5, CB, 'bdu')
            for j in range(n if lv else 0): sheet(0, j * fh - .15, L, j * fh + .15, .04, CB.dim(.9))
            return
        nb = 14; relief(L, 0, n, fh, L / nb, lv, CB, FRAME, sill=.95, head=.3, pier=.4, deep=1.15 if lv else .4, bands=CB, edge=.7)
        for i in range(nb if lv else 0):
            for j in range(n):
                if (i * 7 + j * 5 + (i // 3) * j) % 9 < 3: sheet(i * L / nb + .2, j * fh + .1, (i + 1) * L / nb - .2, j * fh + .95, .03, T)
    around(r, side, y0); y = y0 + n * fh; roof(r, y, lv, CB); plant_room(20, 9, 5, y, lv, CB, 6, 2); lathe_(-12, 2, [(3.6, y), (3.6, y + 6.4), (0, y + 7.2)], T, 14 if lv else 7); mast(-12, y + 7, 2, 14, lv, .2); sheet(-w / 2, y + .4, w / 2, y + .7, d / 2 + 2.06, M('neon', 0xff9a52))
    if lv:
        for x in (-20, -10, 10, 20): palm(x, .1, 16, 7, lv, R)
        planting(-22, -9, .15, 14.6, 1.6, lv, R, .9); planting(9, 22, .15, 14.6, 1.6, lv, R, .9)


# ---------------------------------------------------------------- 12

@model
def wedge(lv, R):
    """Green glass cut off at a slant, with braces the height of ten floors."""
    top = podium(42, 40, 4, lv, R, 'louvre', M('stone', 0xb9bdbb), M('metal', 0x9fb3ae, 0, 0), shaft=(34, 32, 0)); fh = 3.8; n0, n1 = 34, 50; gl = tinted('green'); h0, h1 = n0 * fh, n1 * fh; F, B_, W2 = 15.5, -15.5, 17; k = 1 if lv else 2; br = M('metal', 0xdfe5e4, 0, 0); gn = M('neon', 0x9dffcf)
    with at(0, top, 0):
        with wall((-W2, F), (W2, F)) as L: curtain(L, 0, n0, fh, 1.7, lv, gl, FRAME, 1.5)
        with wall((W2, B_), (-W2, B_)) as L: curtain(L, 0, n1, fh, 1.7, lv, gl, FRAME, 1.5)
        for s in (-1, 1):
            A, B = ((W2, F), (W2, B_)) if s > 0 else ((-W2, B_), (-W2, F)); ha, hb = (h0, h1) if s > 0 else (h1, h0); u = lambda x, y: (x / 1.7 / k + 5, y / fh / k + 5)
            with wall(A, B) as L:
                e = lambda y: (0, L) if y <= h0 else ((y - h0) / (h1 - h0) * L, L) if s > 0 else (0, L - (y - h0) / (h1 - h0) * L)
                for j in range(0, n1, k):
                    y = j * fh; c = y + 1.0 * k; t = (j + k) * fh - .5 * k; a, b, g = e(max(0, y - .5 * k)), e(c), e(t)
                    poly(((a[0], max(0, y - .5 * k), 0), (a[1], max(0, y - .5 * k), 0), (b[1], c, 0), (b[0], c, 0)), gl); poly(((b[0], c, 0), (b[1], c, 0), (g[1], t, 0), (g[0], t, 0)), ROOM, (u(b[0], y), u(b[1], y), (u(g[1], 0)[0], u(0, y)[1] + 1), (u(g[0], 0)[0], u(0, y)[1] + 1)))
        poly(((-W2, h0, F), (W2, h0, F), (W2, h1, B_), (-W2, h1, B_)), ROOM, ((0, 0), (12, 0), (12, 14), (0, 14)))
        for x in np.linspace(-W2, W2, 9 if lv else 5): bar((x, h0, F), (x, h1, B_), .3, .3, br)
        for t in np.linspace(0, 1, 9 if lv else 2): bar((-W2, h0 + (h1 - h0) * t, F + (B_ - F) * t), (W2, h0 + (h1 - h0) * t, F + (B_ - F) * t), .25, .25, br)
        for A, B, hh in (((-W2, F), (W2, F), h0), ((W2, F), (W2, B_), h0), ((-W2, B_), (-W2, F), h0), ((W2, B_), (-W2, B_), h1)):
            with wall(A, B) as L:
                m = 3 if hh == h0 else 4; e = hh / m
                for i in range(m): a, b = (0, L) if i % 2 == 0 else (L, 0); bar((a, i * e, .45), (b, (i + 1) * e, .45), .8, .5, br)
        for sx in (-1, 1):
            bar((sx * W2, h0, F + .1), (sx * W2, h1, B_ + .1), .6, .6, gn)
            for sz in (-1, 1): bx(sx * W2 - .55, sx * W2 + .55, 0, h0 if sz > 0 else h1, sz * F - .55, sz * F + .55, br, 'd')
        bar((-W2, h1 + .4, B_), (W2, h1 + .4, B_), .5, .5, gn); mast(W2 - 3, h1, B_ + 1, 24, lv)


# ---------------------------------------------------------------- 13

@model
def prisma(lv, R):
    """A cut crystal: big leaning facets of pale glass."""
    top = podium(44, 42, 4, lv, R, 'panels', M('concrete', 0xcfcac2), M('glass', 0x9fc0d4, 0, 0), shaft=(36, 34, 0)); gl = tinted('ice'); fh = 3.8
    def oct_(a, b, c, x=0): return [(x - a + c, b), (x + a - c, b), (x + a, b - c), (x + a, -b + c), (x + a - c, -b), (x - a + c, -b), (x - a, -b + c), (x - a, b - c)]
    S = [(oct_(17, 16, 2), 0), (oct_(18.5, 17, 9), 17), (oct_(15, 14.5, 3), 35), (oct_(11, 13, 7), 49), (oct_(3, 9, 2.5, 6), 56)]
    for (A, n0), (B, n1) in zip(S, S[1:]):
        n = n1 - n0; y0 = top + n0 * fh; mid = lambda t: [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for a, b in zip(A, B)]; st = 1 if lv else 3
        for j in range(0, n, st): e = min(st, n - j); loft(mid(j / n), y0 + j * fh, mid((j + .4 * e) / n), y0 + (j + .4 * e) * fh, gl); loft(mid((j + .4 * e) / n), y0 + (j + .4 * e) * fh, mid((j + e) / n), y0 + (j + e) * fh, ROOM, uv=(52 if lv else 18, 1), seed=(n0 + j) * .37 % 1)
        for i in range(8):
            a, b, a1, b1 = (np.array(p) for p in (A[i], B[i], A[(i + 1) % 8], B[(i + 1) % 8])); bar((a[0], y0, a[1]), (b[0], y0 + n * fh, b[1]), .42, .42, SILVER if i % 2 else M('neon', 0xa9d8ff))
            if lv == 2:
                k = max(1, round(max(np.linalg.norm(a1 - a), np.linalg.norm(b1 - b)) / 3.2))
                for u in range(1, k): p, r = a + (a1 - a) * u / k, b + (b1 - b) * u / k; bar((p[0], y0, p[1]), (r[0], y0 + n * fh, r[1]), .1, .16, FRAME)
    y = top + 56 * fh; cap(S[4][0], y, ROOF); mast(6, y, 0, 26, lv, .3)


# ---------------------------------------------------------------- 14

@model
def skycourt(lv, R):
    """The one from the opening titles: a hole through the middle with a palm and a red stair in it."""
    w, d, n, fh = 48, 15, 21, 3.4; y0 = 6.2; Z = 3; f, b = Z + d / 2, Z - d / 2; hx, h0, h1 = 6.6, 11, 16; blue = M('paint', 0x2f63c0, 0, 0); m = WB; RD, YE = M('paint', 0xd8362c, 0, 0), M('paint', 0xf3c22c, 0, 0); I = M('paint', 0xf2c9b8)
    around(rect(w, d, 0, Z), lambda L, k: shopfront(L, y0, lv, R, hood=.6 if k == 0 else 0, m=W_) if k % 2 == 0 else sheet(0, 0, L, y0, 0, W_)); cap(rect(w + 2, d + 14, 0, 2), .1, PAVE)
    for A, B, k in (((-w / 2, f), (w / 2, f), 0), ((w / 2, b), (-w / 2, b), 2)):
        with wall(A, B, y0) as L:
            for x0, x1, a, c in ((0, L, 0, h0), (0, L / 2 - hx, h0, h1), (L / 2 + hx, L, h0, h1), (0, L, h1, n)):
                with at(x0): relief(x1 - x0, a * fh, c - a, fh, 3.0, lv, m if k == 0 else blue, FRAME, sill=.35, head=.35, pier=.35, deep=.4, edge=.6)
            if k == 0 and lv:  # yellow balconies that come to a point
                for j in list(range(1, h0)) + list(range(h1, n)):
                    for x in (L * .16, L * .84):
                        y = j * fh; P = [(x - 2.8, y, 0), (x, y, 2.4), (x + 2.8, y, 0)]
                        for p, r in zip(P, P[1:]): q(p, r, (r[0], r[1] + 1.05, r[2]), (p[0], p[1] + 1.05, p[2]), YE)
                        poly(P[::-1], m); poly([(p[0], y + .05, p[2]) for p in P], m)
            elif k == 2 and lv:
                for x in np.linspace(3, L - 3, 9):
                    if abs(x - L / 2) > hx: bx(x - .3, x + .3, 0, n * fh, 0, 1.0, blue, 'bd')
    for A, B in (((w / 2, f), (w / 2, b)), ((-w / 2, b), (-w / 2, f))):
        with wall(A, B, y0) as L:
            sheet(0, 0, L, n * fh, 0, m)
            for j in range(1, n if lv else 0): cb(L / 2, j * fh + 1.2, .3, 2.0, 1.2, .6, tinted('smoke'))
    ya, yb = y0 + h0 * fh, y0 + h1 * fh; q((-hx, ya, f), (hx, ya, f), (hx, ya, b), (-hx, ya, b), DECK_); q((-hx, yb, b), (hx, yb, b), (hx, yb, f), (-hx, yb, f), I); q((-hx, ya, f), (-hx, ya, b), (-hx, yb, b), (-hx, yb, f), I); q((hx, ya, b), (hx, ya, f), (hx, yb, f), (hx, yb, b), I)
    palm(-2.5, ya, Z, 9.5, max(lv, 1), R, 4.0); lathe_(3.3, Z + 2, [(1.5, ya + .02), (1.5, ya + .5), (0, ya + .5)], WATER, 10); k = {2: 40, 1: 16, 0: 8}[lv]; T = [(3 + math.cos(i / k * TAU * 1.6) * 2.4, ya + .3 + i / k * (yb - ya - .6), Z - 1 + math.sin(i / k * TAU * 1.6) * 2.4) for i in range(k + 1)]
    for a, c in zip(T, T[1:]): bar(a, c, 1.0, .3, RD)
    y = y0 + n * fh; r = rect(w, d, 0, Z); roof(r, y, lv, m); loft(rect(11, 11, -15, Z), y, [(-15, Z)] * 4, y + 9, RD); plant_room(12, 9, 5, y, lv, m, 12, Z); lathe_(0, Z, [(2.6, y), (2.6, y + 7), (0, y + 7.6)], YE, 14 if lv else 7); sheet(-w / 2, y + .5, w / 2, y + .8, f + .08, M('neon', 0xff4fa0))
    if lv:
        for x in (-19, -7, 7, 19): palm(x, .1, 15.5, 7.5, lv, R)


# ---------------------------------------------------------------- 15

@model
def site(lv, R):
    """A tower still going up: bare floors, props, orange nets, a hoist and the crane over it."""
    C = M('concrete', 0xbab4aa, 0, 0); w, d, n, fh = 34, 28, 21, 3.7; glz = 9; OR = M('fabric', 0xe8762c, 0, 0); YE = M('paint', 0xf0b323, 0, 0); r = rect(w, d); cap(rect(44, 40), .06, M('sand', 0xa8957a))
    for A, B in walls(rect(44, 40)):
        with wall(A, B) as L:
            sheet(0, 0, L, 2.6, 0, M('paint', 0x2a5a9a)); q((L, 0, -.03), (0, 0, -.03), (0, 2.6, -.03), (L, 2.6, -.03), M('wood', 0x9a7a50))
            if lv: [bx(x - .05, x + .05, 0, 2.7, -.1, .05, WPAINT, 'bd') for x in np.arange(0, L, 2.4)]; bx(0, L, 2.3, 2.6, 0, .05, WPAINT, 'b')
    for j in range(0, n + 1, 1 if lv else 2): slab(r, j * fh - .3, j * fh, C, up=j < 5 or j == n, down=lv > 0)
    for x in np.linspace(-w / 2 + 1, w / 2 - 1, 5):
        for z in np.linspace(-d / 2 + 1, d / 2 - 1, 4):
            if lv or abs(z) > 10: bx(x - .4, x + .4, 0, n * fh, z - .4, z + .4, C, 'du')
    cb(0, 0, 0, 10, (n + 1) * fh + 3, 9, C, 'd')
    if lv == 2:
        for x in np.linspace(-w / 2 + 1, w / 2 - 1, 14):
            for z in (-d / 2 + 1, 0, d / 2 - 1): bx(x - .05, x + .05, n * fh, n * fh + R.uniform(1, 2.4), z - .05, z + .05, M('metal', 0x7a4a34, 0, 0))
    around(r, lambda L, k: curtain(L, fh, glz - (k % 3), fh, 1.7, lv, tinted('blue'), FRAME, 1.0) if k != 2 else None)
    for j in range(glz + 1, n + 1):
        for A, B in walls(r):
            with wall(A, B, j * fh) as L:
                if j > n - 4: sheet(0, .1, L, 1.3, .06, OR)
                elif lv == 2:
                    for v in (.55, 1.1): bx(0, L, v, v + .05, 0, .05, YE, 'blr')
                    for x in np.arange(0, L, 2.5): bx(x, x + .05, 0, 1.1, 0, .05, YE, 'bdu')
                if lv and R.random() < .5:
                    a = R.uniform(2, L - 8); cb(a + 2, 0, -2.5, 3.0, 1.4, 1.6, M('wood', 0xb08a5a))
                    for i in range(6): bx(a + i, a + i + .1, 0, fh - .3, -1.4, -1.3, YE, 'du')
                if lv: [cb(x, fh - .55, -3, .5, .1, .5, COOL) for x in np.arange(3, L, 7)]
    with at(w / 2 + 1.2, 0, 4): lattice(0, 0, 0, n * fh + 4, 1.0, YE, lv); cb(0, 24, 1.5, 1.7, 2.6, 1.8, M('paint', 0xc8432e, 0, 0))
    with at(-w / 2 - 2.6, 0, -4, .6): tower_crane(118, 46, lv, YE)
    if lv:
        for i in (0, 4): cb(-16 + i * 7, 0, 17.6, 6, 2.5, 2.4, M('paint', R.choice((0xe8e4dc, 0x3f7f5a, 0xd8d2c4))))
        for i in range(3): lathe_(5 + i, 17.5, [(.5, .05), (.5, 1.1), (0, 1.1)], M('concrete', 0xa8a298), 8)


TOWERS = dict(fins=fins, marina=marina, pyramid=pyramid, bands=bands, drum=drum, twin=twin, exo=exo, twist=twist, needle=needle, terrace=terrace, brise=brise, wedge=wedge, prisma=prisma, skycourt=skycourt, site=site)
