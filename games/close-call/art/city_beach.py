"""Miami Beach: the hotels of Ocean Drive, the resorts and towers, the marina and everything on the sand. The words are invented.
Buildings stand with the middle of their front wall at 0, 0, 0; porches and steps reach out towards +z. The wall colour of most is the
copy's own tint. The numbers the game needs (width, depth, porch) are in the tables in js/kits/beach-hotels.js.
Build: see mapkit.py. The tools are in city_beach_kit.py."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from city_beach_parts import *
from city_beach_blocks import BLOCKS
from city_beach_shore import SHORE


# ------------------------------------------------------------------------------------------------ Ocean Drive

G, H0, H1 = .45, 3.65, 3.25  # porch floor, ground floor and upper storeys


def coraline(lv):
    """Three storeys, symmetrical: a stepped tower in the middle, corner windows under deep eyebrows."""
    w, d, n = 24, 19, 3; W = Wall(rect(w, d), seed=.13); F = lambda x: W.find(x, 0); R = rnd(1); top = G + H0 + n * H1 - H1
    W.storey(0, G + H0, lobby(W, (-9, -5.4, 5.4, 9), G + .05, 2.9, 2.75) + [entrance(W, 0, G + .02, 3.0, 2.8)] + sidewins(W, w, d, v0=1.5, v1=2.9, z0=-4), WALL)
    a, b = F(w / 2 - 1.7), F(w / 2) + 1.5; c, e = F(-w / 2) - 1.5, F(-w / 2 + 1.7)
    for i in range(n - 1):
        y = G + H0 + i * H1; wins = [Win(a, b, .85, 2.4, n=2, split=1, rows=3), Win(c, e, .85, 2.4, n=2, split=1, rows=3)] + [Win(F(s * 6.6 - 1.15), F(s * 6.6 + 1.15), .85, 2.4, n=2, rows=3) for s in (-1, 1)]
        W.storey(y, y + H1, wins + sidewins(W, w, d, z0=-4.4), WALL, floor=i + 1)
        for p, q in ((F(3.4), F(w / 2) + 2.2), (F(-w / 2) - 2.2, F(-3.4))): W.band(p, q, y + 2.52, y + 2.66, 0, .72, 'plaster', TRIM, 'otbe'); W.neon(p, q, y + 2.59, .72, CYAN if i % 2 else PINK, .025)
        if lv == 2:
            for k in (.18, .34, .50): W.band(F(3.4), F(w / 2) + 2.2, y + k, y + k + .07, 0, .05, 'plaster', TEAL, 'otbe'); W.band(F(-w / 2) - 2.2, F(-3.4), y + k, y + k + .07, 0, .05, 'plaster', TEAL, 'otbe')
    W.parapet(top, .95)
    for k, (s, t) in enumerate(((8.4, .55), (6.4, 1.1))): W.band(F(-s), F(s), top + .9, top + .95 + t, -.24, .02 + .01 * k, 'plaster', WALL, 'otie', tint=1.0)
    # the tower
    for k, (x, z, t) in enumerate(((3.1, .45, 1.9), (2.3, .72, 3.0), (1.45, 1.0, 4.2))):
        bx(-x, x, G + H0 - .2 if k < 2 else G + H0, top + t, -1.6 if k == 0 else 0, z, 'plaster', WALL if k != 1 else TRIM, 'b', tint=0 if k == 1 else 1.0)
        if lv: bx(-x - .05, x + .05, top + t, top + t + .1, -1.6, z + .05, 'plaster', TRIM, 'b')
    for i in range(5):
        x = -1.1 + i * .55; fin(x, .16, G + H0 + .5, top + 3.6, 1.0, 1.16, TRIM) if lv else None
        if i < 4 and lv: W2 = Wall([(x + .1, 1.0), (x + .45, 1.0)], False); W2.strip(0, .35, G + H0 + .7, top + 2.8, .012, 'glass', 0xa6d8d0)
    if lv:
        for s in (-1, 1): bx(s * 3.13 - .03, s * 3.13 + .03, G + H0 + .1, top + 1.8, .3, .36, 'neon', PINK, 'b'); bx(s * 2.33 - .03, s * 2.33 + .03, G + H0 + .1, top + 2.9, .56, .62, 'neon', PINK, 'b')
    letters('CORALINE', .82, frame3((0, G + 3.36, 4.62)), WHITE, PINK)
    porch(w, G, 4.4, 3.6); canopy(w - .2, G + 2.72, 4.5, .36, 1.4, cols=7, neon=PINK, rail='pipe', skip=.1)
    rooftop(w, d, top + .06, R); flag(-w / 2 + 1, top + .9, -1); flag(w / 2 - 1, top + .9, -1, col=TEAL)
    for s in (-1, 1): downpipe(W, W.find(s * w / 2, -d + 1), top)


def starliner(lv):
    """Four storeys drawn up like a ship: round corners, ribbon windows that run round them, portholes, a bridge and a mast."""
    w, d, n = 28, 19, 4; W = Wall(rect(w, d, (4.2, 4.2, 0, 0)), seed=.41); F = lambda x: W.find(x, 0); R = rnd(2); top = G + H0 + (n - 1) * H1; L0, R1 = W.find(-w / 2, -7), W.find(w / 2, -7)
    W.storey(0, G + H0, lobby(W, (-8, -4.6, 4.6, 8), G + .05, 2.7, 2.75) + [entrance(W, 0, G + .02, 3.0, 2.8)] + sidewins(W, w, d, v0=1.5, v1=2.9, z0=-6), WALL)
    for i in range(n - 1):
        y = G + H0 + i * H1; W.storey(y, y + H1, [ribbon(W, L0, F(-4.4), .95, 2.35), ribbon(W, F(4.4), R1, .95, 2.35)] + [Win(F(s * 1.7 - .55), F(s * 1.7 + .55), 1.05, 2.15, 'port', ring=TRIM) for s in (-1, 1)] + sidewins(W, w, d, z0=-8), WALL, floor=i + 1)
        for p, q in ((L0 - .4, F(-3.6)), (F(3.6), R1 + .4)): W.band(p, q, y + 2.45, y + 2.58, 0, .62, 'plaster', TRIM, 'otbe'); W.neon(p, q, y + 2.51, .62, CYAN, .025)
        if lv:
            for k in (.2, .42, .64) if lv == 2 else (.42,): W.band(L0 - .4, F(-3.6), y + k, y + k + .09, 0, .06, 'plaster', TEAL, 'otbe'); W.band(F(3.6), R1 + .4, y + k, y + k + .09, 0, .06, 'plaster', TEAL, 'otbe')
    W.parapet(top, .8); W.band(L0, R1, top + .25, top + .45, 0, .08, 'plaster', TEAL, 'otbe')
    # the prow: a tall smooth panel with a mast
    bx(-3.2, 3.2, G + H0 - .2, top + 1.9, -.5, .28, 'plaster', TRIM, 'b') if lv == 0 else None
    if lv:
        P = Wall(corners([(-3.3, -.5, 0), (-3.3, .5, .5), (3.3, .5, .5), (3.3, -.5, 0)]), False); y0 = G + H0 + .1; P.storey(y0, top + 1.9, [Win(P.find(s * 1.7, .5) - .55, P.find(s * 1.7, .5) + .55, i * H1 + .95, i * H1 + 2.05, 'port', ring=TEAL) for s in (-1, 1) for i in range(n - 1)], TRIM, tint=0); bx(-3.3, 3.3, top + 1.86, top + 1.9, -.5, .3, 'plaster', TRIM, 'blr'); P.band(0, P.len, top + 1.9, top + 2.0, -.1, .06, 'plaster', TRIM, 'otb')
        for x in (-3.1, 3.1): bx(x - .03, x + .03, y0 + .2, top + 1.8, .52, .58, 'neon', PINK, 'b')
        letters('STARLINER', .62, frame3((0, G + 3.28, 4.12)), WHITE, CYAN, stack=False)
        for i in range(3): bx(-.5 + i * .5 - .07, -.5 + i * .5 + .07, y0 + .4, top + 3.2 - abs(i - 1) * .7, .5, .74, 'plaster', TEAL, 'bk')
    B = Wall(rect(17, 9, (2.4, 2.4, 0, 0), z=-3.4), seed=.6); y = top + .06; B.storey(y, y + 2.9, [ribbon(B, B.find(-8.5, -8), B.find(8.5, -8), .9, 2.1)], TRIM, tint=0, floor=9); B.band(*B.all, y + 2.9, y + 3.1, -.3, .5, 'plaster', TRIM, 'otb'); B.roof(y + 3.1, d=-.3); B.neon(B.find(-8.5, -8), B.find(8.5, -8), y + 2.96, .5, PINK)
    if lv:
        W.rail(L0, R1, top + .89, -.05, 'pipe', 0xf6f4ef, .9)
        rod((0, y + 3.1, -5.5), (0, y + 11, -5.5), .09, 'metal', 0xeceae4); rod((-1.9, y + 8.4, -5.5), (1.9, y + 8.4, -5.5), .05, 'metal', 0xeceae4); ball(0, y + 11.1, -5.5, .16, 'neon', RED)
        if lv == 2: [rod((s * 1.85, y + 8.4, -5.5), (s * 4.4, y + 3.1, -5.5), .015, 'metal', 0x9aa0a4) for s in (-1, 1)]; [ball(s * 1.9, y + 8.4, -5.5, .07, 'lamp', WHITE) for s in (-1, 1)]
    rooftop(w, d, top + .06, R, hut=False, z=-4); porch(w - 2, G, 4.2, 3.4); canopy(13, G + 2.75, 3.9, .34, 1.9, cols=5, neon=CYAN, rail=None, skip=.1, stripes=TEAL)
    for s in (-1, 1): downpipe(W, W.find(s * w / 2, -d + 1), top)


def halcyon(lv):
    """Five storeys, lopsided: a stair tower with a strip of glass block on the left, ledges sweeping round the corner on the right."""
    w, d, n = 21, 18, 5; W = Wall(rect(w, d, (0, 3.6, 0, 0)), seed=.77); F = lambda x: W.find(x, 0); R = rnd(3); top = G + H0 + (n - 1) * H1; R1 = W.find(w / 2, -8)
    W.storey(0, G + H0, lobby(W, (.2, 3.7), G + .05, 3.0, 2.75) + [ribbon(W, F(5.8), W.find(w / 2, -6), G + .5, G + 2.8, kind='shop', frame=0x33414a, metal='metal'), entrance(W, -3.3, G + .02, 2.6, 2.8)] + sidewins(W, w, d, v0=1.5, v1=2.9, z0=-7), WALL)
    for i in range(n - 1):
        y = G + H0 + i * H1; W.storey(y, y + H1, [ribbon(W, F(3.4), R1, .85, 2.35, rows=3), Win(F(-3.6), F(-1.2), .85, 2.35, n=2, rows=3), Win(F(-.2), F(2.0), .85, 2.35, n=2, rows=3)] + sidewins(W, w, d, z0=-9), WALL, floor=i + 1)
        W.band(F(-4.2), R1 + .5, y + 2.44, y + 2.62, 0, .8, 'plaster', TRIM, 'otbe'); W.neon(F(-4.2), R1 + .5, y + 2.53, .8, AMBER if i % 2 else PINK, .025)
        if lv == 2: W.band(F(-4.2), R1 + .3, y + .55, y + .72, 0, .07, 'plaster', CORAL, 'otbe')
    W.parapet(top, .9, u=None); W.band(F(-4.2), R1, top + .3, top + .55, 0, .07, 'plaster', CORAL, 'otbe')
    T = Wall(rect(5.6, 6.5, (.9, .9, 0, 0), x=-7.7, z=.9), seed=.2); u = T.find(-7.7, .9); th = top + 5.2; T.storey(0, th, [Win(u - .75, u + .75, G + H0 + .6, top + 2.8, 'block'), Win(u - 1.1, u + 1.1, G, G + 2.7, 'shop', n=2, rows=2, frame=0x33414a, metal='metal')], WALL); T.roof(th)
    for k in range(3): T.band(*T.all, th - .3 - k * .7, th - .12 - k * .7, 0, .1, 'plaster', CORAL if k % 2 else TRIM, 'otb')
    T.band(*T.all, th, th + .14, -.3, .16, 'plaster', TRIM, 'otb'); T.neon(*T.all, th + .2, .02, PINK)
    if lv:
        for s in (-1, 1): bx(-7.7 + s * 1.0 - .13, -7.7 + s * 1.0 + .13, G + H0 + .2, top + 3.4, .9, 1.35, 'plaster', TRIM, 'bk'); bx(-7.7 + s * 1.0 - .03, -7.7 + s * 1.0 + .03, G + H0 + .3, top + 3.3, 1.35, 1.41, 'neon', PINK, 'bk')
        letters('HALCYON', .95, frame3((-4.72, top + 4.6, .0), (0, 0, -1)), WHITE, AMBER, stack=True); letters('HALCYON', .7, frame3((1.5, top + 1.05, -.05)), WHITE, AMBER)
    porch(w - 1, G, 4.3, 3.0, gx=-3.3, x0=-w / 2 + .2, x1=w / 2 - .6); awning(-1.6, 9.6, G + 3.35, .02, 3.1, .85, CORAL)
    rooftop(w, d, top + .06, R, z=-1); downpipe(W, W.find(w / 2, -d + 1), top)


def seaglass(lv):
    """Three storeys in three bays, with panels of waves and suns between the windows and a stepped gable."""
    w, d, n = 26, 18, 3; W = Wall(rect(w, d), seed=.31); F = lambda x: W.find(x, 0); R = rnd(4); top = G + H0 + (n - 1) * H1
    W.storey(0, G + H0, lobby(W, (-9.4, -6, 6, 9.4), G + .05, 2.8, 2.7) + [entrance(W, 0, G + .02, 3.0, 2.8)] + sidewins(W, w, d, v0=1.5, v1=2.9, z0=-4), WALL)
    for i in range(n - 1):
        y = G + H0 + i * H1; W.storey(y, y + H1, [w_ for x in (-8.4, 0, 8.4) for w_ in (Win(F(x - 2.5), F(x - 1.0), .85, 2.55, n=1, rows=3), Win(F(x - .7), F(x + .7), .85, 2.55, n=1, rows=3), Win(F(x + 1.0), F(x + 2.5), .85, 2.55, n=1, rows=3))] + sidewins(W, w, d, z0=-4), WALL, floor=i + 1)
        for x in (-8.4, 0, 8.4):
            W.band(F(x - 2.9), F(x + 2.9), y + 2.62, y + 2.76, 0, .5, 'plaster', TRIM, 'otbe'); W.neon(F(x - 2.9), F(x + 2.9), y + 2.69, .5, MINT, .022)
            if lv == 2:
                bx(x - 2.6, x + 2.6, y + .06, y + .74, 0, .05, 'plaster', TEAL, 'k'); zigzag(x - 2.6, x + 2.6, y + .12, .56, .05, 9, TRIM, d=.03) if i else [sun(x + k * 1.73, y + .12, .06, .55, TRIM, 7) for k in (-1, 0, 1)]
    for x in (-12.6, -4.2, 4.2, 12.6): # pilasters with fluting
        bx(x - .4, x + .4, G + H0 - .4, top + 1.5, 0, .32, 'plaster', TRIM, 'bk')
        if lv == 2: [bx(x - .27 + k * .18, x - .19 + k * .18, G + H0, top + 1.2, .32, .38, 'plaster', WALL, 'bk', tint=1.0) for k in range(4)]; bx(x - .5, x + .5, top + 1.5, top + 1.66, -.1, .42, 'plaster', TRIM, ''); ball(x, top + 1.9, .16, .24, 'plaster', TRIM)
    W.parapet(top, .8)
    for k, (s, t) in enumerate(((7.2, .5), (5.2, 1.0), (3.4, 1.55), (1.8, 2.15))): W.band(F(-s), F(s), top + .8, top + .8 + t, -.3, .03 + .03 * k, 'plaster', WALL if k % 2 == 0 else TRIM, 'otie', tint=1.0 if k % 2 == 0 else 0)
    sun(0, top + 1.1, .16, 1.35, TEAL, 11)
    if lv: letters('SEAGLASS', .7, frame3((0, G + 3.45, 4.36)), WHITE, MINT); W.neon(F(-5.2), F(5.2), top + 1.84, .06, MINT)
    porch(w, G, 4.3, 3.6, planters=True); canopy(10, G + 2.75, 4.2, .3, .5, cols=4, neon=MINT, rail=None)
    for s in (-1, 1): awning(s * 8.6 - 4, s * 8.6 + 4, G + 3.35, .02, 2.7, .8, TEAL)
    blade(11.6, G + H0 + 1.2, .1, 'HOTEL', .82, TEAL, WHITE, MINT, PINK); rooftop(w, d, top + .06, R); downpipe(W, W.find(-w / 2, -d + 1), top)


def azurea(lv):
    """Seven storeys of upright ribs under a stepped crown with rings of neon."""
    w, d, n = 22, 19, 7; W = Wall(rect(w, d), seed=.93); F = lambda x: W.find(x, 0); R = rnd(5); top = G + H0 + (n - 1) * H1; xs = [-8.7 + 2.9 * i for i in range(7)]
    W.storey(0, G + H0, lobby(W, (-7.6, -4.2, 4.2, 7.6), G + .05, 2.7, 2.75) + [entrance(W, 0, G + .02, 3.2, 2.9)] + sidewins(W, w, d, v0=1.5, v1=2.9, z0=-3), WALL)
    for i in range(n - 1):
        y = G + H0 + i * H1; W.storey(y, y + H1, [Win(F(x - .85), F(x + .85), .8, 2.55, n=2, rows=2, nosill=1) for x in xs] + sidewins(W, w, d, z0=-1.6, step=3.3), WALL, floor=i + 1)
        if lv == 2: [bx(x - .85, x + .85, y + .1, y + .72, 0, .06, 'plaster', 0x5d8fb5, 'k') for x in xs]
    for i in range(8):
        x = -10.15 + 2.9 * i; c = i in (3, 4); fin(x, .62 if c else .5, G + H0 - .3, top + (2.6 if c else 1.35), 0, .75 if c else .55, TRIM)
        if lv == 2: bx(x - .09, x + .09, G + H0, top + 1.0, .75 if c else .55, (.75 if c else .55) + .07, 'plaster', WALL, 'bk', tint=1.0)
        if lv and c: bx(x - .03, x + .03, G + H0 + .2, top + 2.5, .83, .89, 'neon', CYAN, 'bk')
    W.parapet(top, .9)
    for k, (cw, cd, h) in enumerate(((13, 11, 2.6), (9.4, 8, 2.4), (6, 5.4, 2.2))): # the crown
        y = top + sum((2.6, 2.4, 2.2)[:k]); C = Wall(rect(cw, cd, 1.0 + .3 * k, z=-2.4 - 1.5 * k), seed=.5 + k * .1); C.storey(y, y + h, C.spread(C.find(-cw / 2 + 1.2, -2.4 - 1.5 * k), C.find(cw / 2 - 1.2, -2.4 - 1.5 * k), 4 - k, .9, .7, 1.8, rows=2) if k < 2 else [], WALL if k % 2 else TRIM, tint=k % 2, floor=20 + k); C.band(*C.all, y + h - .2, y + h, -.4, .22, 'plaster', TRIM, 'otb'); C.neon(*C.all, y + h - .1, .22, (CYAN, PINK, CYAN)[k], .035); C.roof(y + h, d=-.4)
    y = top + 7.2; cyl(0, -8.1, y, y + 2.2, 1.3, 'lamp' if lv else 'plaster', 0xbfe9f2, n=sides(12, 8, 4)); cyl(0, -8.1, y + 2.2, y + 3.0, 1.7, 'plaster', TRIM, .5, bottom=True)
    if lv: [bx(math.sin(a) * 1.32 - .07, math.sin(a) * 1.32 + .07, y, y + 2.2, -8.1 + math.cos(a) * 1.32 - .07, -8.1 + math.cos(a) * 1.32 + .07, 'plaster', TRIM, 'tb') for a in np.arange(8) * TAU / 8]; rod((0, y + 3, -8.1), (0, y + 7, -8.1), .07, 'metal', 0xdfe2e4); ball(0, y + 7, -8.1, .14, 'neon', RED); letters('AZUREA', .95, frame3((0, G + 3.42, 3.92)), WHITE, CYAN)
    porch(w, G, 4.2, 3.8); canopy(12.5, G + 2.85, 3.8, .42, 1.6, cols=5, neon=CYAN, rail=None, skip=.1, stripes=0x5d8fb5)
    for s in (-1, 1): downpipe(W, W.find(s * w / 2, -d + 1), top)


def marisol(lv):
    """Mediterranean: arches below, iron balconies, clay tiles, a little tower."""
    w, d, n = 26, 17, 3; W = Wall(rect(w, d), seed=.21); F = lambda x: W.find(x, 0); R = rnd(6); top = G + H0 + (n - 1) * H1; S = 0xe8d6b6
    W.storey(0, G + H0, lobby(W, (-9.2, -5.2, 5.2, 9.2), G + .05, 2.6, 2.6, frame=0x5b3a26) + [entrance(W, 0, G + .02, 2.6, 2.7, 0x5b3a26)] + sidewins(W, w, d, v0=1.5, v1=2.9, z0=-3, frame=0x5b3a26), WALL)
    for i in range(n - 1):
        y = G + H0 + i * H1; xs = (-10.6, -7, -3.4, 0, 3.4) if i == 0 else (-10.6, -7, -3.4, 0, 3.4)
        W.storey(y, y + H1, [Win(F(x - .7), F(x + .7), .05 if i == 0 else .7, 2.6, 'arch' if i == 0 else 'win', n=2, rows=3, frame=0x5b3a26, ring=S) for x in xs] + sidewins(W, w, d, z0=-3, frame=0x5b3a26), WALL, floor=i + 1)
        for x in xs:
            if i == 1 and lv: W.balcony(F(x - 1.15), F(x + 1.15), y + .5, .75, 'bars', S, 0x2a2523, t=.12) if x in (-7, 0) else None
            if lv == 2 and i == 1: [bx(x + s * 1.05 - .27, x + s * 1.05 + .27, y + .72, y + 2.58, .0, .06, 'wood', 0x3f7f78, 'k') for s in (-1, 1)]; [bx(x + s * 1.05 - .22, x + s * 1.05 + .22, y + .85 + j * .28, y + .98 + j * .28, .06, .085, 'wood', 0x4d938b, 'k') for s in (-1, 1) for j in range(6)]
    if lv: W.band(0, W.len, G + H0 + H1 - .1, G + H0 + H1 + .06, 0, .1, 'plaster', S, 'otb')
    W.parapet(top, .25, roof=True); tiled(w, d, top + .25, 2.6)
    # corner tower
    t = 5.6; x = 9.4; T = Wall(rect(t, t, x=x, z=.7), seed=.7); th = top + 3.6; T.storey(0, G + H0 + H1, [Win(T.find(x, .7) - .6, T.find(x, .7) + .6, G + H0 + .3, G + H0 + 2.7, 'arch', n=2, rows=3, frame=0x5b3a26, ring=S)], WALL); T.storey(G + H0 + H1, top, [Win(T.find(x, .7) - .6, T.find(x, .7) + .6, .7, 2.6, n=2, rows=3, frame=0x5b3a26)], WALL, floor=3)
    T.storey(top, th, [Win(u - r, u + r, .7, 2.9, 'arch', n=1, rows=1, frame=0x5b3a26, ring=S) for a, b in (((x, .7), .62),) for u in (T.find(x - 1.3, .7), T.find(x + 1.3, .7), T.find(x + t / 2, -.8), T.find(x + t / 2, -3.4), T.find(x - t / 2, -.8), T.find(x - t / 2, -3.4)) for r in (.62,)], WALL, floor=5); T.band(*T.all, top - .1, top + .1, 0, .12, 'plaster', S, 'otb'); T.band(*T.all, th - .25, th, 0, .25, 'plaster', S, 'otb'); tiled(t, t, th, 2.1, .6, z=.7, x=x)
    if lv: rod((x, th + 2, -2.1), (x, th + 3.6, -2.1), .05, 'metal', 0x2a2523); ball(x, th + 2.5, -2.1, .2, 'metal', 0xc9a24a)
    # loggia
    porch(w - .4, G, 4.3, 3.2, low=.0 if lv else .62); A = arcade(-13, 13, 4.1, G, G + 3.5, 7, 1.35, seed=.4); bx(-13, 13, G + 3.5, G + 3.66, 0, 4.3, 'stone', 0xc9a27e, 'k'); bx(-13, -12.65, G, G + 3.5, 0, 4.1, 'plaster', WALL, 'btkf', tint=1.0); bx(12.65, 13, G, G + 3.5, 0, 4.1, 'plaster', WALL, 'btkf', tint=1.0)
    if lv:
        Wall([(-13, 0), (-13, 4.2), (13, 4.2), (13, 0)][::1], False).rail(.01, 34.39, G + 3.66, .0, 'bars', 0x2a2523); [lamp_disc(-11.1 + i * 3.7, G + 3.48, 2.1, .16) for i in range(7)]; letters('MARISOL', .6, frame3((0, G + 3.86, 4.36)), 0xc9a24a, AMBER); bx(-13, 13, G + 3.47, G + 3.5, 0, 3.8, 'wood', 0x6b4630, 'tlrkf')
        [bx(-13 + 26 / 7 * i - .32 if 0 < i < 7 else (-13 if i == 0 else 12.5), -13 + 26 / 7 * i + .32 if 0 < i < 7 else (-12.5 if i == 0 else 13), G + 1.45, G + 1.62, 4.1, 4.2, 'plaster', S, 'k') for i in range(8)]
        for x in (-9.2, -5.2, 5.2, 9.2): bx(x - .05, x + .05, G + 2.5, G + 2.9, 3.4, 3.5, 'metal', 0x2a2523) if lv == 2 else None


def sanderling(lv):
    """Four storeys with round balconies hung off both corners."""
    w, d, n = 30, 18, 4; W = Wall(rect(w, d, (2.6, 2.6, 0, 0)), seed=.55); F = lambda x: W.find(x, 0); R = rnd(7); top = G + H0 + (n - 1) * H1; L0, R1 = W.find(-w / 2, -5), W.find(w / 2, -5)
    W.storey(0, G + H0, lobby(W, (-11, -7.4, 7.4, 11), G + .05, 2.8, 2.75) + [entrance(W, 0, G + .02, 3.0, 2.8), *lobby(W, (-3.6, 3.6), G + .05, 2.2, 2.75)] + sidewins(W, w, d, v0=1.5, v1=2.9, z0=-6), WALL)
    for i in range(n - 1):
        y = G + H0 + i * H1; W.storey(y, y + H1, [Win(L0 + .4, F(-9.2), .05, 2.45, 'door', n=5, frame=TRIM), Win(F(9.2), R1 - .4, .05, 2.45, 'door', n=5, frame=TRIM)] + [Win(F(s * 6.6 - 1.2), F(s * 6.6 + 1.2), .85, 2.4, n=2, rows=3) for s in (-1, 1)] + [Win(F(x - .55), F(x + .55), 1.0, 2.1, 'port', ring=TRIM) for x in (-3.4, 3.4)] + sidewins(W, w, d, z0=-6.6), WALL, floor=i + 1)
        for a, b in ((L0, F(-8.6)), (F(8.6), R1)): W.balcony(a, b, y, 1.35, 'pipe', TRIM, 0xf6f4ef); W.neon(a, b, y - .09, 1.35, VIOLET if i % 2 else PINK, .025)
        for s in (-1, 1): W.band(F(s * 6.6 - 1.5), F(s * 6.6 + 1.5), y + 2.48, y + 2.6, 0, .55, 'plaster', TRIM, 'otbe')
        if lv == 2: [W.band(F(-8.4), F(-1.9), y + k, y + k + .08, 0, .05, 'plaster', 0xd9694f, 'otbe') or W.band(F(1.9), F(8.4), y + k, y + k + .08, 0, .05, 'plaster', 0xd9694f, 'otbe') for k in (.25, .45)]
    W.parapet(top, .8); W.band(L0, R1, top - .12, top + .06, 0, 1.0, 'plaster', TRIM, 'otbe'); W.neon(L0, R1, top - .03, 1.0, PINK, .03)
    for k, (s, t) in enumerate(((5.4, .7), (4.2, 1.5), (3.0, 2.4))): W.band(F(-s), F(s), top + .7, top + .8 + t, -.4, .06 + .05 * k, 'plaster', TRIM if k % 2 else WALL, 'otie', tint=0 if k % 2 else 1.0)
    bx(-1.7, 1.7, G + H0 + .3, top + 2.2, 0, .4, 'plaster', TRIM, 'bk')
    if lv: [bx(x - .11, x + .11, G + H0 + .5, top + 2.0, .4, .58, 'plaster', 0xd9694f, 'bk') for x in (-1.05, -.35, .35, 1.05)]; [bx(x - .03, x + .03, G + H0 + .5, top + 2.1, .42, .48, 'neon', PINK, 'bk') for x in (-1.55, 1.55)]; letters('SANDERLING', .74, frame3((0, G + 3.34, 4.42)), WHITE, PINK)
    porch(w - 1, G, 4.4, 3.8); canopy(w - 3, G + 2.72, 4.3, .34, 2.0, cols=8, neon=VIOLET, rail='glass', stripes=0xd9694f); rooftop(w, d, top + .06, R)
    for s in (-1, 1): downpipe(W, W.find(s * w / 2, -d + 1), top)


def lunette(lv):
    """Narrow, with a half-round glass bay that ends in a drum above the roof."""
    w, d, n = 18, 18, 4; W = Wall(rect(w, d), seed=.62); F = lambda x: W.find(x, 0); R = rnd(8); top = G + H0 + (n - 1) * H1; r = 3.5
    W.storey(0, G + H0, lobby(W, (-6.6, 6.6), G + .05, 3.2, 2.75) + [entrance(W, 0, G + .02, 3.0, 2.8)] + sidewins(W, w, d, v0=1.5, v1=2.9, z0=-3), WALL)
    k = {2: 14, 1: 8, 0: 5}[lv]; B = Wall([(-math.cos(PI * i / k) * r, math.sin(PI * i / k) * r * .86) for i in range(k + 1)], False, seed=.36)
    for i in range(n - 1):
        y = G + H0 + i * H1; W.storey(y, y + H1, [Win(F(s * 6.4 - 1.15), F(s * 6.4 + 1.15), .85, 2.4, n=2, rows=3) for s in (-1, 1)] + sidewins(W, w, d, z0=-3.5), WALL, floor=i + 1)
        B.storey(y, y + H1, [Win(.7, B.len - .7, .75, 2.55, n=6, rows=3)], TRIM, tint=0, floor=i + 1); B.band(0, B.len, y + 2.62, y + 2.78, 0, .4, 'plaster', TRIM, 'otb'); B.neon(0, B.len, y + 2.70, .4, VIOLET, .028)
        if lv: B.band(0, B.len, y + .14, y + .4, 0, .06, 'plaster', 0x7a62a8, 'otb'); [W.band(F(s * 6.4 - 1.6), F(s * 6.4 + 1.6), y + 2.5, y + 2.63, 0, .6, 'plaster', TRIM, 'otbe') for s in (-1, 1)]; [W.neon(F(s * 6.4 - 1.6), F(s * 6.4 + 1.6), y + 2.56, .6, CYAN, .022) for s in (-1, 1)]
    B.roof(G + H0, 'plaster', TRIM, up=False)
    W.parapet(top, .9); D = Wall([(-math.sin(TAU * i / (2 * k)) * r, -math.cos(TAU * i / (2 * k)) * r * .86) for i in range(2 * k)], True, seed=.11); D.storey(top, top + 3.0, [Win(D.find(-r, 0) - 1.5, D.find(r, 0) + 1.5, .8, 2.1, n=9, rows=1)], TRIM, tint=0, floor=12)
    D.band(*D.all, top + 2.9, top + 3.15, -.4, .55, 'plaster', TRIM, 'otb'); D.neon(*D.all, top + 3.02, .55, VIOLET, .035); D.roof(top + 3.15, d=-.4); y = top + 3.15
    for q, h in ((2.3, .5), (1.6, .5), (.95, .7)): cyl(0, 0, y, y + h, q, 'plaster', WALL, n=sides(20, 10, 5), tint=1.0); (cyl(0, 0, y + h - .1, y + h - .03, q + .03, 'neon', CYAN, n=sides(20, 10, 5), top=False) if lv else 0); y += h
    if lv: rod((0, y, 0), (0, y + 4.2, 0), .07, 'metal', 0xe6e8ea); ball(0, y + 4.2, 0, .16, 'neon', PINK); letters('LUNETTE', .62, frame3((0, G + 3.35, 4.36)), WHITE, VIOLET)
    porch(w, G, 4.3, 3.2); canopy(w - .4, G + 2.75, 4.2, .32, 2.0, cols=6, neon=VIOLET, rail='pipe', stripes=0x7a62a8); rooftop(w, d, top + .06, R, z=-3); downpipe(W, W.find(w / 2, -d + 1), top)


def bellamar(lv):
    """Ten storeys: a broad foot, a tall shaft with balconies at its corners, and a lantern on top that is seen all along the beach."""
    w, d, n = 32, 20, 3; W = Wall(rect(w, d, (1.5, 1.5, 0, 0)), seed=.17); F = lambda x: W.find(x, 0); R = rnd(9); t0 = G + H0 + (n - 1) * H1
    W.storey(0, G + H0, lobby(W, (-12.6, -9, -5.4, 5.4, 9, 12.6), G + .05, 2.8, 2.75) + [entrance(W, 0, G + .02, 4.0, 2.9)] + sidewins(W, w, d, v0=1.5, v1=2.9, z0=-4), WALL)
    for i in range(n - 1):
        y = G + H0 + i * H1; W.storey(y, y + H1, W.spread(F(-14), F(14), 9, 1.8, .85, 2.45, n=2, rows=3) + sidewins(W, w, d, z0=-4), WALL, floor=i + 1); W.band(W.find(-w / 2, -4), W.find(w / 2, -4), y + 2.6, y + 2.74, 0, .5, 'plaster', TRIM, 'otbe')
    W.parapet(t0, .9); W.neon(W.find(-w / 2, -4), W.find(w / 2, -4), t0 + .5, .02, AMBER, .035)
    sw, sd, m = 23, 15, 7; T = Wall(rect(sw, sd, (0, 0, 0, 0), z=-2.2), seed=.71); K = lambda x: T.find(x, -2.2); top = t0 + m * H1; xs = (-4.6, -2.3, 0, 2.3, 4.6)
    for i in range(m):
        y = t0 + i * H1; T.storey(y, y + H1, [Win(K(x - .75), K(x + .75), .7, 2.6, n=1, rows=3, nosill=1) for x in xs] + [Win(T.find(-sw / 2, -5.4), K(-7.6), .05, 2.45, 'door', n=5), Win(K(7.6), T.find(sw / 2, -5.4), .05, 2.45, 'door', n=5)] + sidewins(T, sw, sd + 2.2, z0=-6, back=False) + [Win(T.find(x, -2.2 - sd) - .7, T.find(x, -2.2 - sd) + .7, 1, 2.4, n=1, rows=2) for x in (-9, -5.4, -1.9, 1.9, 5.4, 9)], WALL, floor=i + 4)
        for a, b in ((T.find(-sw / 2, -5.8), K(-7.2)), (K(7.2), T.find(sw / 2, -5.8))): T.balcony(a, b, y, 1.3, 'solid' if i % 2 == 0 else 'pipe', TRIM, 0xf6f4ef)
    for i in range(6): fin(-5.75 + 2.3 * i, .5, t0 - .3, top + (1.6 if i in (0, 5) else 2.6), -2.2, -1.6, TRIM)
    if lv: [bx(-5.75 + 2.3 * i - .03, -5.75 + 2.3 * i + .03, t0 + 1.2, top + 1.5, -1.6, -1.54, 'neon', AMBER, 'bk') for i in (0, 5)]
    T.parapet(top, .9)
    y = top
    for k, (cw, cd, h) in enumerate(((13, 10, 2.8), (9, 7.6, 2.6))): C = Wall(corners([(0, -4.2 - k - cd, 0), (-cw / 2, -4.2 - k - cd, 1.4), (-cw / 2, -4.2 - k, 1.4), (cw / 2, -4.2 - k, 1.4), (cw / 2, -4.2 - k - cd, 1.4)]), seed=.8); C.storey(y, y + h, C.spread(C.find(-cw / 2 + 1.5, -4.2 - k), C.find(cw / 2 - 1.5, -4.2 - k), 5 - k, 1.0, .6, 2.0, 'arch' if k else 'win', rows=1), TRIM if k else WALL, tint=1 - k, floor=30 + k); C.band(*C.all, y + h - .2, y + h, -.4, .3, 'plaster', TRIM, 'otb'); C.neon(*C.all, y + h - .1, .3, (AMBER, PINK)[k], .04); C.roof(y + h, d=-.4); y += h
    cz = -9.0; cyl(0, cz, y, y + 3.0, 2.1, 'lamp' if lv else 'plaster', 0xffdca8, n=sides(16, 8, 5))
    for i in range(8 if lv else 0): a = TAU * i / 8; cyl(math.sin(a) * 2.25, cz + math.cos(a) * 2.25, y, y + 3.0, .2, 'plaster', TRIM, n=sides(8, 4, 3), top=False)
    cyl(0, cz, y + 3.0, y + 3.35, 2.7, 'plaster', TRIM, bottom=True, n=sides(20, 10, 6)); ball(0, y + 3.35, cz, 2.3, 'tiles' if lv else 'plaster', 0x3f8f8a, .95, n=sides(18, 10, 6), m=sides(7, 4, 2), y0=0)
    if lv: cyl(0, cz, y + 3.12, y + 3.2, 2.73, 'neon', PINK, n=sides(20, 10, 6), top=False); rod((0, y + 5.4, cz), (0, y + 9, cz), .08, 'metal', 0xd9b45a); ball(0, y + 9, cz, .18, 'neon', RED); letters('BELLAMAR', 1.05, frame3((0, G + 3.5, 4.42)), WHITE, AMBER); [letters('BELLAMAR', 1.5, frame3((0, top + 3.0, -4.0)), WHITE, PINK, weight=.15)]
    porch(w, G, 4.4, 4.6); canopy(15, G + 2.9, 4.3, .46, 1.2, cols=5, neon=AMBER, rail=None, skip=.1, stripes=CORAL)
    for s in (-1, 1): awning(s * 12 - 3.6, s * 12 + 3.6, G + 3.4, .02, 2.8, .8, CORAL)
    rooftop(sw, sd, top + .06, R, hut=False, z=-4)


def veladora(lv):
    """An old mansion of keystone with a balustrade, arches and an iron gate, now a hotel."""
    w, d, n = 27, 18, 3; S, K = 0xd8c6a4, 0xeadcc0; W = Wall(rect(w, d), seed=.83); F = lambda x: W.find(x, 0); R = rnd(10); top = G + H0 + 2 * H1; br = 0x4a2f22
    W.storey(0, G + H0, [Win(F(x - .85), F(x + .85), G + .3, G + 2.9, 'arch', n=2, rows=3, frame=br, ring=K) for x in (-11, -7.6, 7.6, 11)] + [Win(F(-1.5), F(1.5), G, G + 3.1, 'arch', n=2, rows=3, frame=br, ring=K)] + sidewins(W, w, d, v0=1.4, v1=2.9, z0=-3, frame=br), S, 'stone', 0)
    y = G + H0; W.storey(y, y + H1, [Win(F(x - .8), F(x + .8), .1, 2.55, 'arch', n=2, rows=3, frame=br, ring=K) for x in (-11, -7.6, -3.2, 0, 3.2, 7.6, 11)] + sidewins(W, w, d, z0=-3, frame=br), WALL, floor=1); W.band(0, W.len, y - .12, y + .12, 0, .16, 'plaster', K, 'otb')
    y2 = y + H1; m = 5.6; V = [Wall(rect(8, d, x=s * 9.5), seed=.3 + s * .1) for s in (-1, 1)]
    for s, U in zip((-1, 1), V): U.storey(y2, y2 + H1, [Win(U.find(s * 9.5 + q, 0) - .65, U.find(s * 9.5 + q, 0) + .65, .7, 2.5, n=2, rows=3, frame=br) for q in (-1.9, 1.9)] + [Win(U.find(s * 13.5, -z) - .65, U.find(s * 13.5, -z) + .65, .7, 2.5, n=2, rows=3, frame=br) for z in (4, 8, 12)], WALL, floor=2); U.band(*U.all, y2 - .1, y2 + .1, 0, .12, 'plaster', K, 'otb'); U.band(*U.all, top - .3, top, 0, .3, 'plaster', K, 'otb'); tiled(8, d, top, 2.4, .5, x=s * 9.5)
    W.roof(y2 + .06); C = Wall(rect(11, 8, z=-6.5), seed=.44); C.storey(y2, top, [Win(C.find(x, -6.5) - .8, C.find(x, -6.5) + .8, .1, 2.6, 'arch', n=2, rows=3, frame=br, ring=K) for x in (-3.4, 0, 3.4)], WALL, floor=2); tiled(11, 8, top, 2.0, .5, z=-6.5)
    # a dome with a slit, for looking at the stars
    cyl(0, -10.5, top + 1.4, top + 4.0, 2.3, 'plaster', WALL, n=sides(18, 9, 5), tint=1.0); ball(0, top + 4.0, -10.5, 2.45, 'metal', 0x6f9d92, n=sides(18, 9, 5), m=sides(7, 4, 2), y0=0)
    def balusters(x0, x1, y, z):
        bx(x0, x1, y, y + .12, z - .16, z + .16, 'plaster', K, 'b'); bx(x0, x1, y + .82, y + .98, z - .18, z + .18, 'plaster', K, '')
        k = max(1, round((x1 - x0) / .32))
        if lv == 2: [cyl(x0 + (x1 - x0) * (i + .5) / k, z, y + .12 + q[0], y + .12 + q[1], q[2], 'plaster', K, q[3], n=6, top=False) for i in range(k) for q in ((0, .28, .055, .10), (.28, .7, .10, .05))]
        elif lv == 1: bx(x0, x1, y + .12, y + .82, z - .03, z + .03, 'plaster', 0xb9ab8c, 'tb')
    if lv:
        bx(-5.6, 5.6, y - .02, y + .2, 0, 3.2, 'stone', K, 'k'); balusters(-5.6, 5.6, y + .2, 3.0); [column(x, 2.9, G, y, .24, K) for x in (-5.2, -2.1, 2.1, 5.2)]; [balusters(a, b, y2 + .06, -.2) for a, b in ((-5.4, -.1), (.1, 5.4))]; lamp_disc(0, y - .04, 1.6, .2)
        for x in (-5.2, 5.2): bx(x - .22, x + .22, y + .2, y + 1.4, 2.8, 3.24, 'plaster', K, 'b'); ball(x, y + 1.62, 3.02, .24, 'plaster', K)
        # the wall on the street with its gate
        bx(-w / 2, w / 2, 0, G, 0, 4.4, 'stone', 0xcdbb9c, 'bk')
        for a, b in ((-w / 2, -2.4), (2.4, w / 2)):
            bx(a, b, G - .05, G + .55, 4.05, 4.35, 'stone', S, 'b'); W3 = Wall([(a, 4.2), (b, 4.2)], False); W3.rail(0, b - a, G + .55, .02, 'bars', 0x2a2422, 1.25)
        for x in (-2.4, 2.4, -w / 2 + .3, -7.6, 7.6, w / 2 - .3): bx(x - .32, x + .32, 0, G + 2.0, 3.9, 4.5, 'stone', S, 'b'); bx(x - .4, x + .4, G + 2.0, G + 2.14, 3.82, 4.58, 'plaster', K, ''); (ball(x, G + 2.46, 4.2, .2, 'lamp', 0xffd9a0) if abs(x) < 3 else ball(x, G + 2.4, 4.2, .26, 'plaster', K))
        steps(0, 4.0, G, 4.4, col=0xcdbb9c); letters('VELADORA', .42, frame3((0, y + .28, 3.3)) if False else frame3((0, y - .02 - .5, 3.22)), 0xb98d3e, AMBER, weight=.12)
        [bar((s * 1.95, G, 4.2), (s * 1.95 - s * 1.5, G, 5.0), .05, .05, 'metal', 0x2a2422) for s in ()]
    if lv == 2: W.band(F(-5.8), F(-5.5), G, y, 0, .2, 'plaster', K, 'oe'); W.band(F(5.5), F(5.8), G, y, 0, .2, 'plaster', K, 'oe')


def calypso(lv):
    """Three storeys, all points: pilasters like prows, chevrons, shades over the windows and a scalloped top."""
    w, d, n = 20, 17, 3; W = Wall(rect(w, d), seed=.05); F = lambda x: W.find(x, 0); R = rnd(11); top = G + H0 + (n - 1) * H1; O = 0xf28a3c
    W.storey(0, G + H0, lobby(W, (-7.2, -3.8, 3.8, 7.2), G + .05, 2.6, 2.7) + [entrance(W, 0, G + .02, 2.8, 2.8)] + sidewins(W, w, d, v0=1.5, v1=2.9, z0=-3), WALL)
    for i in range(n - 1):
        y = G + H0 + i * H1; xs = (-7.5, -4.5, 0, 4.5, 7.5); W.storey(y, y + H1, [Win(F(x - (1.3 if x == 0 else .85)), F(x + (1.3 if x == 0 else .85)), .8, 2.45, n=3 if x == 0 else 2, rows=2) for x in xs] + sidewins(W, w, d, z0=-3), WALL, floor=i + 1)
        for x in xs: awning(x - (1.45 if x == 0 else 1.0), x + (1.45 if x == 0 else 1.0), y + 2.62, .02, .8, .6, O if i else 0x1f8f95, n=5) if lv else None
        zigzag(-9.8, 9.8, y + .12, .5, .0, 28, TRIM, d=.05)
    for x in (-9.75, -6, -2.6, 2.6, 6, 9.75): # prows
        q = .42; y0, y1 = G + H0 - .35, top + (2.4 if abs(x) < 3 else 1.5)
        if lv: face([(x - q, y0, 0), (x, y0, .5), (x, y1, .5), (x - q, y1, 0)], 'plaster', TRIM); face([(x, y0, .5), (x + q, y0, 0), (x + q, y1, 0), (x, y1, .5)], 'plaster', TRIM); face([(x - q, y1, 0), (x, y1, .5), (x, y1 + .8, 0)], 'plaster', O); face([(x, y1, .5), (x + q, y1, 0), (x, y1 + .8, 0)], 'plaster', O); face([(x - q, y0, 0), (x, y0 - .5, 0), (x, y0, .5)], 'plaster', TRIM); face([(x, y0 - .5, 0), (x + q, y0, 0), (x, y0, .5)], 'plaster', TRIM); bar((x, y0 + .3, .52), (x, y1 - .1, .52), .045, .045, 'neon', AMBER if abs(x) < 3 else CYAN, up=(1, 0, 0)); face([(x + q, y1, 0), (x - q, y1, 0), (x, y1 + .8, 0)], 'plaster', TRIM)
        else: bx(x - q, x + q, y0, y1, 0, .4, 'plaster', TRIM, 'bk')
    W.parapet(top, .8)
    if lv: # scallops
        for k, x in enumerate((-7.9, -4.3, 0, 4.3, 7.9)): q = 1.45 if k != 2 else 2.2; P = [(x + math.cos(PI * i / 10) * q, top + .85 + math.sin(PI * i / 10) * q * (.62 if k != 2 else .95)) for i in range(11)]; Part_fan([(a, b, .06) for a, b in P], 'plaster', WALL, (0, 0, 1), 1.0); Part_fan([(a, b, -.2) for a, b in P][::-1], 'plaster', WALL, (0, 0, -1), 1.0); [face([(*P[i], .1), (*P[i + 1], .1), (*P[i + 1], -.24), (*P[i], -.24)][::1], 'plaster', TRIM) for i in range(10)]; sun(x, top + 1.0, .08, q * .6, O if k % 2 else 0x1f8f95, 7)
        letters('CALYPSO', .68, frame3((0, G + 3.4, 4.36)), WHITE, AMBER)
    porch(w, G, 4.3, 3.2); canopy(w - .3, G + 2.72, 4.2, .34, .3, cols=7, neon=CYAN, rail='bars', skip=.1, stripes=O, railcol=0xf4f1ea); rooftop(w, d, top + .06, R); blade(-9.75, G + H0 + 1.0, .5, 'BAR', .7, 0x1f8f95, WHITE, AMBER, CYAN); downpipe(W, W.find(w / 2, -d + 1), top)


def palmera(lv):
    """Five storeys with a round glass tower on the corner and a fin that carries the name."""
    w, d, n = 27, 19, 5; W = Wall(rect(w, d), seed=.47); F = lambda x: W.find(x, 0); R = rnd(12); top = G + H0 + (n - 1) * H1; r = 4.0; cx, cz = -w / 2 + 3.2, -2.9
    k = {2: 26, 1: 12, 0: 8}[lv]; C = Wall([(cx - math.sin(TAU * i / k) * r, cz - math.cos(TAU * i / k) * r) for i in range(k)], True, seed=.66); c0, c1 = C.find(cx - r, cz - .8), C.find(cx + r, cz + 1.0)
    W.storey(0, G + H0, lobby(W, (2.6, 6.2, 9.8), G + .05, 2.9, 2.75) + [entrance(W, -2.2, G + .02, 3.0, 2.8)] + sidewins(W, w, d, v0=1.5, v1=2.9, z0=-6), WALL); C.storey(0, G + H0, [Win(c0, c1, G + .05, G + 2.8, 'shop', n=8, rows=2, frame=0x33414a, metal='metal')], WALL)
    for i in range(n - 1):
        y = G + H0 + i * H1; W.storey(y, y + H1, [Win(F(x - 1.35), F(x + 1.35), .85, 2.4, n=3, rows=2) for x in (2.6, 6.4, 10.2)] + sidewins(W, w, d, z0=-6.5), WALL, floor=i + 1); C.storey(y, y + H1, [Win(c0, c1, .6, 2.6, n=9, rows=3)], TRIM, tint=0, floor=i + 1)
        W.band(F(1), F(12.1), y + 2.46, y + 2.6, 0, .65, 'plaster', TRIM, 'otbe'); W.neon(F(1), F(12.1), y + 2.53, .65, MINT, .025); C.band(C.find(cx - r, cz - 2), C.find(cx + r, cz), y + 2.7, y + 2.86, 0, .35, 'plaster', TRIM, 'otb'); C.neon(C.find(cx - r, cz - 2), C.find(cx + r, cz), y + 2.78, .35, PINK, .028)
        if lv: bx(1.1, 11.8, y + .1, y + .62, .0, .5, 'plaster', 0x2f8f6a, 'bk'); bx(1.18, 11.7, y + .58, y + .66, .06, .44, 'bark', 0x40362a, 'blrkf')
        if lv == 2: [ball(1.6 + j * .82, y + .72, .26, R.uniform(.2, .34), 'leaf', R.choice((0x4d7a2a, 0x3f6a24, 0x6a8f3a)), .8, n=6, m=3, y0=-.3) for j in range(13)]
    W.parapet(top, .9); C.storey(top, top + 2.6, [Win(c0, c1, .5, 2.0, n=9, rows=1)], WALL, floor=9); C.band(*C.all, top + 2.6, top + 2.85, -.4, .8, 'plaster', TRIM, 'otb'); C.neon(*C.all, top + 2.72, .8, PINK, .04); C.roof(top + 2.85, d=-.4)
    fx = -.3; fh = top + 6.2; bx(fx - .35, fx + .35, G + H0 - .1, fh, -2, 2.0, 'plaster', WALL, 'b', tint=1.0); bx(fx - .2, fx + .2, fh, fh + .9, -1.4, 1.4, 'plaster', TRIM, 'b')
    if lv:
        for s in (-1, 1): letters('PALMERA', 1.25, frame3((fx + s * .35, fh - .7, 1.0), (0, 0, -s)), WHITE, MINT, stack=True, weight=.14); bx(fx + s * .36 - .03, fx + s * .36 + .03, G + H0 + .3, fh - .2, 1.86, 1.92, 'neon', PINK, 'b')
        [bx(fx - .5, fx + .5, y, y + .12, -2, 2.12, 'plaster', TRIM, '') for y in (fh - .3, top + 1.2, top - 1.2)]; letters('PALMERA', .6, frame3((5.6, G + 3.4, 3.64)), WHITE, MINT)
    porch(w - 1, G, 4.3, 3.2, gx=-2.2, x0=-w / 2 + .6, x1=w / 2 - .1); canopy(11.5, G + 2.8, 3.5, .34, 1.2, cols=5, neon=MINT, rail=None, stripes=0x2f8f6a) if False else None
    with at(6.2): canopy(12.6, G + 2.75, 3.5, .34, 1.4, cols=5, neon=MINT, rail=None, skip=.0, stripes=0x2f8f6a)
    rooftop(w, d, top + .06, R, z=-3); downpipe(W, W.find(w / 2, -d + 1), top)


HOTELS = dict(coraline=coraline, starliner=starliner, halcyon=halcyon, seaglass=seaglass, azurea=azurea, marisol=marisol, sanderling=sanderling, lunette=lunette, bellamar=bellamar, veladora=veladora, calypso=calypso, palmera=palmera)
MODELS = {k: model(f) for k, f in {**HOTELS, **BLOCKS, **SHORE}.items()}
if __name__ == '__main__': export(MODELS, reach=2.6, samples=40)
