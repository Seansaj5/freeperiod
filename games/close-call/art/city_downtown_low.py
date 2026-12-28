"""Everything lower than a tower: hotels, shops, a theatre, brick lofts, the warehouses of Wynwood and whole city blocks."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from city_downtown_kit import *
from city_downtown_towers import W_, WB, FRAME, SILVER, around, roof, lattice, deck

BRICK = [M('brick', c) for c in (0xa5583f, 0x8d4a3a, 0xb8785a, 0x7a4a40)]
STUCCO = [M('plaster', c) for c in (0xf0cfc2, 0xcfe3dc, 0xf3e4bf, 0xd6dcea, 0xf1ede4, 0xe8b9a2, 0xdcc9dd, 0xdbe2c4, 0xc9b8a4)]
TILE_, GRASS_, TAR, WOODD, RIB = M('tiles', 0xc56a45), M('grass', 0x5f8a3a), M('asphalt', 0x55565a), M('wood', 0x8a5a34), M('metal', 0xaeb4b8)


def tank(x, y, z, lv, k=1.0, m=None):
    """A wooden water tank on steel legs."""
    m = m or M('wood', 0x8f6a48); n = {2: 14, 1: 8, 0: 5}[lv]
    for a in (-1, 1):
        for b in (-1, 1): bar((x + a * 1.35 * k, y, z + b * 1.35 * k), (x + a * 1.15 * k, y + 3 * k, z + b * 1.15 * k), .16, .16, DARK)
    if lv == 2:
        for a, b in (((-1.3, .2, 1.3), (1.2, 2.8, 1.2)), ((1.3, .2, -1.3), (-1.2, 2.8, -1.2)), ((1.3, .2, 1.3), (1.2, 2.8, -1.2)), ((-1.3, .2, -1.3), (-1.2, 2.8, 1.2))): bar((x + a[0] * k, y + a[1] * k, z + a[2] * k), (x + b[0] * k, y + b[1] * k, z + b[2] * k), .06, .06, DARK)
    lathe_(x, z, [(1.9 * k, y + 3 * k), (1.9 * k, y + 5.9 * k)], m, n); lathe_(x, z, [(2.05 * k, y + 5.85 * k), (0, y + 7.1 * k)], M('metal', 0x7c6a58), n); poly([(x + math.cos(a) * 1.9 * k, y + 3 * k, z + math.sin(a) * 1.9 * k) for a in np.linspace(0, TAU, n + 1)[:-1]], DARK)
    if lv == 2:
        for h in (3.4, 4.2, 5.0, 5.7): lathe_(x, z, [(1.94 * k, y + h * k), (1.94 * k, y + (h + .07) * k)], DARK, n)


def rooftop(w, d, y, lv, R, x=0, z=0, n=3, wet=True):
    """What stands on ordinary roofs."""
    for i in range(n):
        px, pz = x + R.uniform(-.36, .36) * w, z + R.uniform(-.32, .32) * d; t = R.random()
        if t < .62: hvac(R, px, y, pz, lv)
        elif t < .78 and wet and w > 9: tank(px * .7, y, pz * .7, lv, .85)
        elif t < .9: cb(px, y, pz, 2.4, 2.5, 3.2, STUCCO[4]); sheet(px - .45, y, px + .45, y + 2.0, pz + 1.63, DARK)
        elif lv: rod((px, y, pz), (px, y + 3.4, pz), .05, STEEL, 4); [bar((px - .8, y + 2.2 + j * .4, pz), (px + .8, y + 2.2 + j * .4, pz), .04, .04, STEEL) for j in range(3)]


def roller(x, w, h, z, m, lv, frame=DARK):
    """A steel shutter door."""
    if lv == 2:
        k = int(h / .14)
        for j in range(k): v = j * h / k; q((x - w / 2, v, z + .05), (x + w / 2, v, z + .05), (x + w / 2, v + h / k * .7, z + .10), (x - w / 2, v + h / k * .7, z + .10), m); q((x - w / 2, v + h / k * .7, z + .10), (x + w / 2, v + h / k * .7, z + .10), (x + w / 2, v + h / k, z + .05), (x - w / 2, v + h / k, z + .05), m.dim(.8))
    else: sheet(x - w / 2, 0, x + w / 2, h, z + .08, m)
    if lv: bx(x - w / 2 - .14, x - w / 2, 0, h + .16, z, z + .2, frame, 'bd'); bx(x + w / 2, x + w / 2 + .14, 0, h + .16, z, z + .2, frame, 'bd'); bx(x - w / 2 - .14, x + w / 2 + .14, h, h + .42, z, z + .36, frame, 'b')
    if lv == 2: [cb(x + s * (w / 2 + .5), 0, z + .7, .2, 1.0, .2, M('paint', 0xf0b323)) for s in (-1, 1)]; barn(x, h + .95, z, lv)


def barn(x, y, z, lv):
    """A bent-arm lamp over a door or a painted wall."""
    if lv < 2: cb(x, y, z + .9, .5, .2, .4, WARM); return
    P = [(x, y, z), (x, y + .35, z + .3), (x, y + .4, z + .8), (x, y + .15, z + 1.05)]; [rod(a, b, .025, DARK, 5) for a, b in zip(P, P[1:])]; lathe_(x, z + 1.05, [(.3, y - .08), (.12, y + .12), (.05, y + .18)], DARK, 10); poly([(x + math.cos(a) * .27, y - .07, z + 1.05 + math.sin(a) * .27) for a in np.linspace(0, TAU, 9)[:-1]], WARM)


def stairs_out(L0, L1, y0, n, fh, lv, m=DARK, out=1.3):
    """A steel fire escape on a wall: landings and a zigzag of steps."""
    for j in range(n):
        y = y0 + j * fh; bx(L0, L1, y - .06, y, 0, out, m)
        if lv == 2:
            for v in (.5, 1.0): bx(L0, L1, y + v, y + v + .04, out - .05, out, m, 'b'); bx(L0, L0 + .04, y + v, y + v + .04, 0, out, m); bx(L1 - .04, L1, y + v, y + v + .04, 0, out, m)
            for x in np.arange(L0, L1 + .01, .3): sheet(x - .012, y, x + .012, y + 1.0, out - .02, m)
        else: sheet(L0, y + .45, L1, y + 1.0, out, m) if lv == 0 else [sheet(L0, y + v, L1, y + v + .08, out, m) for v in (.45, .95)]
        if j < n - 1:
            a, b = (L0 + .5, L1 - .5) if j % 2 else (L1 - .5, L0 + .5); bar((a, y, out * .55), (b, y + fh, out * .55), .55, .10, m)
            if lv == 2: bar((a, y + .9, out * .95), (b, y + fh + .9, out * .95), .04, .04, m)


# ---------------------------------------------------------------- along the boulevard

@model
def deco(lv, R):
    """A ten floor hotel of 1939 that never stopped working: round corners, eyebrows, a fin."""
    w, d, n, fh, h0 = 31, 25, 9, 3.3, 5.0; np_ = {2: 6, 1: 3, 0: 1}[lv]; A = rrect(w, d, 5, np_, 0, -1); y1 = h0 + n * fh; bk = rect(w + 3, d + 12, 0, 1.5); cap(bk, .08, PAVE)
    G = rrect(w - 1.4, d - 1.4, 4.4, np_, 0, -1); loft(G, 0, G, h0 - .7, ROOMD if lv else ROOM, True, (22, 1)); loft(rrect(w, d, 5, np_, 0, -1), h0 - .7, A, h0 + .9, W_, True); O = grow(A, 1.7); slab(O, h0 - .55, h0 - .1, WPAINT, soft=True); loft(grow(O, .04), h0 - .42, grow(O, .04), h0 - .26, M('neon', 0xff5fb0), True)
    if lv:
        for i in range(0, len(G)): rod((G[i][0], 0, G[i][1]), (G[i][0], h0 - .7, G[i][1]), .07, SILVER, 5)
        with wall((-w / 2 + 5, 11.5), (w / 2 - 5, 11.5)) as L:
            nb = 8
            for i in range(nb + 1): x = i * L / nb; bx(x - .2 if i % 2 else x - .05, x + .2 if i % 2 else x + .05, 0, h0 - .7, -.75, -.4, W_ if i % 2 else SILVER, 'bdu')
            if lv == 2:
                for i in range(nb): x0, x1 = i * L / nb + .2, (i + 1) * L / nb - .2; bx(x0, x1, 2.6, 2.7, -.74, -.62, SILVER, 'blr'); goods(x0, x1, 0, -.55, R, lv) if i in (0, 1, 6, 7) else None
                [bx(L / 2 + s * 1.2 - .6, L / 2 + s * 1.2 + .6, 0, 2.6, -.72, -.62, M('wood', 0x7a4a2c), 'bd') for s in (-1, 1)]
        for i in range(3): bx(-2.6 - i * .35, 2.6 + i * .35, 0, .5 - i * .16, 11.2, 11.9 + i * .4, M('stone', 0xd9b9a8), 'bd')
    for j in range(n):
        y = h0 + j * fh; B = grow(A, -.16 if lv else 0); loft(B, y + .9, B, y + 2.7, ROOM, True, (30, 1), (j * .31) % 1); loft(A, y + 2.7, A, y + fh + .9 if j < n - 1 else y1 + 1.5, W_, True)
        if lv: cap(A, y + .9, WPAINT); cap(A, y + 2.7, W_, False); E = grow(A, .75); slab(E, y + 2.74, y + 2.92, WPAINT, soft=True)
        if lv == 2:
            for s, L0 in ((1, w - 10), (0, 0)):
                if s:
                    with wall((-w / 2 + 5, 11.5), (w / 2 - 5, 11.5), y) as L: [bx(x - .45, x + .45, .9, 2.7, -.16, 0, W_, 'bdu') for x in np.linspace(.4, L - .4, 7)]; [bx(x - .03, x + .03, .9, 2.7, -.16, -.08, FRAME, 'bdu') for x in np.linspace(1.0, L - 1.0, 13)]; [cb(x, .5, .2, .8, .5, .45, M('metal', 0xc4c6c4)) for x in np.linspace(3, L - 3, 4) if R.random() < .4]
        if j in (2, 5, 8): Z = grow(A, .78); loft(Z, y + 2.78, Z, y + 2.88, M('neon', 0x58e0ff), True)
    r = grow(A, 0); cap(r, y1 + .2, ROOF); cap(r, y1 + 1.5, W_) if lv == 0 else curb(r, y1 + .2, 1.3, .4, W_); fin = M('plaster', 0xf6d9cf, .6)
    bx(-2.4, 2.4, h0 + .4, y1 + 4.2, 11.2, 12.7, fin, 'bd'); [bx(x - .28, x + .28, h0 + 1.5, y1 + 7.0 - abs(x) * 1.6, 12.6, 13.4, WPAINT, 'bd') for x in (-1.5, 0, 1.5)]; [bx(x - .06, x + .06, h0 + 2, y1 + 6.6 - abs(x) * 1.6, 13.4, 13.46, M('neon', 0xff3fa0), 'b') for x in (-1.5, 0, 1.5)]
    cb(8, y1 + .2, -6, 6, 3.4, 5, W_, 'd'); rooftop(w * .8, d * .7, y1 + .2, lv, R, 0, -2, 3)
    if lv: [palm(s * 13, .1, 14.4, 6, lv, R) for s in (-1, 1)]; [bx(s * 6 - 3.4, s * 6 + 3.4, 0, .6, 13.6, 14.8, M('stone', 0xd9b9a8), 'd') or planting(s * 6 - 3.2, s * 6 + 3.2, .6, 14.2, .9, lv, R, .7) for s in (-1, 1)]


@model
def bank(lv, R):
    """A bank with columns, older than anything round it."""
    S = M('stone', 0xddd2bf); SB = S.bare(); w, d, h, z = 34, 23, 19, -2.5; f = z + d / 2; cap(rect(w + 6, d + 12, 0, 1), .08, PAVE); r = rect(w, d, 0, z)
    for i in range(5): bx(-w * .42 + i * .3, w * .42 - i * .3, i * .3, .3 + i * .3, f, f + 4.6 - i * .55, S, 'bd')
    around(r, lambda L, k: relief(L, 1.5, 2, 8.4, L / 7, lv, S, M('metal', 0x5c4a30), sill=1.5, head=1.3, pier=2.0, deep=.6) if k != 2 else sheet(0, 0, L, h, 0, S)); loft(r, 0, r, 1.5, GRAN)
    around(r, lambda L, k: bx(0, L, 1.5, 1.9, 0, .25, S, 'b') if lv else None)
    n = {2: 18, 1: 9, 0: 6}[lv]
    for i in range(6):
        x = -w * .38 + i * w * .152; c = f + 1.7; prof = [(1.15, 1.5), (1.15, 1.8), (.95, 2.1), (.92, 6), (.78, 14.6), (.95, 14.9), (1.1, 15.6)] if lv else [(1, 1.5), (.85, 15.6)]
        lathe_(x, c, prof, S, n); cb(x, 15.6, c, 2.4, .5, 2.4, S)
        if lv == 2: [bar((x + math.cos(a) * .955, 2.2, c + math.sin(a) * .955), (x + math.cos(a) * .80, 14.5, c + math.sin(a) * .80), .07, .05, S.dim(.8)) for a in np.linspace(0, TAU, 17)[:-1]]
    R1 = [(-w / 2, f + 3), (w / 2, f + 3), (w / 2, z - d / 2), (-w / 2, z - d / 2)]; loft(R1, 16.1, R1, h, S); cap(R1, 16.1, S, False); cornice(R1, h, [(0, 0), (.4, .2), (.4, .5), (1.0, .9), (1.0, 1.4), (-.3, 1.5)] if lv else [(0, 0), (1.0, 1.4), (-.3, 1.5)], S)
    y = h + 1.5; poly(((-w / 2 - .4, y, f + 3), (w / 2 + .4, y, f + 3), (0, y + 5.2, f + 3)), S); q((-w / 2 - .8, y, f + 3.6), (0, y + 5.7, f + 3.6), (0, y + 5.7, z - d / 2), (-w / 2 - .8, y, z - d / 2), M('metal', 0x5f8f80)); q((0, y + 5.7, f + 3.6), (w / 2 + .8, y, f + 3.6), (w / 2 + .8, y, z - d / 2), (0, y + 5.7, z - d / 2), M('metal', 0x5f8f80))
    [bar((s * (w / 2 + .8), y, f + 3.5), (0, y + 5.7, f + 3.5), .5, .5, S) for s in (-1, 1)]; poly(((w / 2 + .4, y, z - d / 2), (-w / 2 - .4, y, z - d / 2), (0, y + 5.2, z - d / 2)), S)
    if lv: lathe_(0, f + 3.06, [(0, y + 2.0)], S, 3) or [bx(-w * .3, w * .3, 1.5, 1.6, f + .1, f + .3, WARM, 'bd')]; [cb(-w * .304 + i * w * .152, 13.4, f + 1.0, .5, .9, .5, WARM) for i in range(5)]; [bx(s * 14 - 1.6, s * 14 + 1.6, 0, 1.3, f + 3.4, f + 6, S, 'd') or crown_leaves(s * 14, 1.9, f + 4.7, 1.2, lv, R) for s in (-1, 1)]


@model
def loft_(lv, R):
    """Brick lofts over shops, an iron fire escape, a tank on the roof."""
    w, d, n, h0, fh, z = 33, 23, 4, 5.2, 4.0, -2.5; r = rect(w, d, 0, z); y1 = h0 + n * fh; B = BRICK[0]; L_ = M('stone', 0xd8cbb6); cap(rect(w + 2, d + 11, 0, 2), .08, PAVE)
    def side(L, k):
        if k == 2: sheet(0, 0, L, y1, 0, B); return
        shopfront(L, h0, lv, R, 4.7, L_, hood=.7) if k == 0 or lv else sheet(0, 0, L, h0, 0, B); relief(L, h0, n, fh, 4.1, lv, B, FRAME, sill=.8, head=.7, pier=1.3, deep=.3, edge=1.2)
        if lv == 2:
            nb = round(L / 4.1)
            for j in range(n):
                for i in range(nb):
                    x = (i + .5) * L / nb; e = L / nb / 2 - .65; bx(x - e - .12, x + e + .12, h0 + (j + 1) * fh - .72, h0 + (j + 1) * fh - .36, 0, .07, L_, 'b'); bx(x - e, x + e, h0 + j * fh + 2.0, h0 + j * fh + 2.06, -.3, -.22, FRAME, 'blr')
                    if R.random() < .22: cb(x + e * .4, h0 + j * fh + .82, .18, .8, .5, .5, M('metal', 0xc4c6c4))
        if k == 0: stairs_out(L * .56, L * .56 + 5.4, h0 + .8 + fh * 0, n, fh, lv) if lv else None
    around(r, side); cornice(r, y1, [(0, -.3), (.3, 0), (.3, .4), (.8, .7), (.8, 1.0), (-.35, 1.1), (-.35, .2)] if lv else [(0, 0), (.6, 1.0), (-.3, 1.0)], L_); cap(r, y1 + .2, ROOF); tank(8, y1 + .2, z - 4, lv, 1.2); rooftop(w, d, y1 + .2, lv, R, -4, z, 4, False)


@model
def gallery(lv, R):
    """Two white boxes that do not line up, and something red outside."""
    m = M('plaster', 0xf3f1ec); cap(rect(40, 34, 0, 0), .08, M('concrete', 0xcac4ba)); a = rect(30, 19, -2, -5); b = rect(27, 21, 3, -3)
    with wall((-17, 4.5), (13, 4.5)) as L: lobby(L, 5.6, lv, m)
    for A, B in walls(a)[1:]:
        with wall(A, B) as L: sheet(0, 0, L, 5.6, 0, m)
    slab(b, 5.6, 12.4, m); loft(grow(b, .04), 5.8, grow(b, .04), 5.95, M('neon', 0xffd9ec)); curb(b, 12.4, .5, .3, m) if lv else None
    with wall((-10.5, 7.5), (16.5, 7.5)) as L:
        room(L * .42, 7, L * .92, 11.2, .03, 5, 1)
        if lv: [bx(L * .42 + i * L * .1 - .05, L * .42 + i * L * .1 + .05, 7, 11.2, 0, .14, FRAME, 'bdu') for i in range(6)]; bx(L * .42 - .1, L * .92 + .1, 11.2, 11.4, 0, .25, FRAME, 'b'); bx(L * .42 - .1, L * .92 + .1, 6.8, 7, 0, .25, FRAME, 'b')
    k = {2: 26, 1: 12, 0: 7}[lv]; P = [(-12.5 + 3.1 * math.cos(t) * (1 + .15 * math.sin(3 * t)), 4.2 + 3.4 * math.sin(t), 12 + 1.4 * math.sin(2 * t)) for t in np.linspace(0, TAU, k + 1)]; [rod(p, r, .5, M('paint', 0xd8352c), {2: 9, 1: 5, 0: 4}[lv]) for p, r in zip(P, P[1:])]; cb(-12.5, 0, 12, 3, .6, 3, GREY)
    if lv: rooftop(20, 14, 12.5, lv, R, 3, -4, 2, False); [bx(x - 2, x + 2, .08, .5, 12, 12.6, M('concrete', 0xb4aea2)) for x in (0, 7, 14)]; palm(15.5, 0, 13, 6.5, lv, R); palm(17.4, 0, 11.4, 4.5, lv, R)


def shophouse(x, w, d, floors, lv, R, m, z=0, h0=4.7, fh=3.5, kind=0):
    """A narrow town house with a shop in it. Front at z + d / 2."""
    with at(x, 0, z):
        r = rect(w, d); y1 = h0 + floors * fh
        def side(L, k):
            if k == 0:
                shopfront(L, h0, lv, R, min(4.6, w / 2), R.choice((STONE_, m, WHITE)), hood=.75)
                if floors: relief(L, h0, floors, fh, R.choice((2.9, 3.4, 4.2)), lv, m, FRAME, sill=.85, head=.6, pier=1.1, deep=.22)
                if lv == 2 and floors:
                    if kind == 1:
                        for j in range(floors): bx(L * .2, L * .8, h0 + j * fh + .1, h0 + j * fh + .24, 0, 1.1, m); rail([(0, 1.05), (L * .6, 1.05)], h0 + j * fh + .24, DARK, 2, 1.0, closed=False) if False else [bx(xx - .015, xx + .015, h0 + j * fh + .24, h0 + j * fh + 1.2, 1.02, 1.05, DARK, 'du') for xx in np.arange(L * .2, L * .8, .2)]; bx(L * .2, L * .8, h0 + j * fh + 1.2, h0 + j * fh + 1.26, .98, 1.08, DARK)
                    elif kind == 2: [bx(0, L, h0 + (j + 1) * fh - .55, h0 + (j + 1) * fh - .42, 0, .8, WPAINT, 'b') for j in range(floors)]
                    [cb(R.uniform(1, L - 1), h0 + j * fh + .5, .25, .85, .5, .5, M('metal', 0xc4c6c4)) for j in range(floors) if R.random() < .6]
            else: sheet(0, 0, L, y1, 0, m)
        around(r, side); cap(r, y1, ROOF)
        with wall(r[0], r[1]) as L:
            if kind == 1: cornice_front(L, y1, lv, m); poly(((L * .3, y1 + 1.1, .02), (L * .7, y1 + 1.1, .02), (L * .62, y1 + 2.3, .02), (L * .38, y1 + 2.3, .02)), m); poly(((L * .7, y1 + 1.1, -.3), (L * .3, y1 + 1.1, -.3), (L * .38, y1 + 2.3, -.3), (L * .62, y1 + 2.3, -.3)), m)
            elif kind == 2: bx(L * .42, L * .58, h0, y1 + 3.2, 0, .7, WPAINT, 'bd'); bx(L * .48, L * .52, h0 + 1, y1 + 2.8, .7, .74, M('neon', R.choice((0xff4fa0, 0x35d6ee, 0xffb347))), 'b')
            else: cornice_front(L, y1, lv, m)
        curb(r, y1, 1.1, .3, m) if lv else loft(r, y1, r, y1 + 1.1, m); rooftop(w, d, y1, lv, R, 0, -1, 2 if w < 10 else 3)


def cornice_front(L, y, lv, m):
    if lv: bx(-.1, L + .1, y + .75, y + 1.05, 0, .4, m, 'b'); bx(-.05, L + .05, y + .45, y + .75, 0, .2, m, 'b')
    if lv == 2: [bx(x - .1, x + .1, y + .15, y + .45, 0, .2, m, 'b') for x in np.arange(.4, L, .8)]


@model
def rowa(lv, R):
    """Four shop houses shoulder to shoulder."""
    cap(rect(44, 32), .08, PAVE); [shophouse(x, w, 21, n, lv, R, m, -4.5, kind=k) for x, w, n, m, k in ((-16.2, 11, 2, STUCCO[0], 0), (-5.6, 10, 3, STUCCO[2], 1), (4.2, 9.4, 1, STUCCO[1], 2), (15, 12, 2, BRICK[2], 0))]


@model
def rowb(lv, R):
    """Four more, one of them with rooms to let by the week."""
    cap(rect(44, 32), .08, PAVE); [shophouse(x, w, 21, n, lv, R, m, -4.5, kind=k) for x, w, n, m, k in ((-15.6, 12.2, 1, STUCCO[4], 2), (-4.6, 9.6, 4, STUCCO[5], 1), (5.2, 10, 2, STUCCO[3], 0), (15.8, 11, 3, STUCCO[7], 2))]


@model
def theatre(lv, R):
    """A picture palace of 1926: a marquee full of bulbs, a tall blade sign, plaster ornament."""
    m, g = M('plaster', 0xe9d6b4), M('plaster', 0xd9b777); w, d, h, z = 30, 27, 17, -3.5; r = rect(w, d, 0, z); f = z + d / 2; cap(rect(w + 4, d + 9, 0, 0), .08, PAVE)
    for A, B in walls(r)[1:]:
        with wall(A, B) as L: sheet(0, 0, L, h, 0, BRICK[1]); [bx(x - .5, x + .5, 0, h, 0, .3, BRICK[1], 'bd') for x in np.linspace(.5, L - .5, 5)] if lv else None
    with wall(r[0], r[1]) as L:
        for x0, x1 in ((0, 8), (22, 30)):
            with at(x0): shopfront(x1 - x0, 5.2, lv, R, 4, g, hood=1)
        room(8, 0, 22, 4.4, -2.2, 4, 1, shade=True); q((8, .05, 0), (22, .05, 0), (22, .05, -2.2), (8, .05, -2.2), M('tiles', 0xb84a4a)); q((8, 4.4, -2.2), (22, 4.4, -2.2), (22, 4.4, 0), (8, 4.4, 0), WARM); sheet(8, 4.4, 22, 5.2, 0, g); cb(15, 0, -.9, 2.2, 2.7, 1.8, M('wood', 0x7a3a2c), 'd'); sheet(14.1, 1.1, 15.9, 2.3, .02, WARM)
        [bx(x - .12, x + .12, 0, 4.4, -2.3, -2.0, g, 'bdu') for x in np.linspace(8.1, 21.9, 7)]
        sheet(0, 5.2, L, h, 0, m); k = {2: 10, 1: 6, 0: 4}[lv]
        for c in (5, 15, 25):  # arched windows
            e = 2.0 if c != 15 else 3.2; room(c - e, 8, c + e, 12.4, .06, 2, 1); poly([(c + e * math.cos(t), 12.4 + e * .8 * math.sin(t), .06) for t in np.linspace(0, PI, k)], ROOM, [(1 + math.cos(t), 1 + math.sin(t) * .5) for t in np.linspace(0, PI, k)])
            if lv:
                P = [(c + (e + .3) * math.cos(t), 12.4 + (e * .8 + .3) * math.sin(t), .12) for t in np.linspace(0, PI, k)]; [bar(p, s, .5, .4, g) for p, s in zip(P, P[1:])]
                for s in (-1, 1): bx(c + s * (e + .35) - .3, c + s * (e + .35) + .3, 7.2, 12.4, 0, .45, g, 'b')
                bx(c - e - .8, c + e + .8, 7.3, 7.7, 0, .7, g, 'b'); [bx(c + u * e * .5 - .06, c + u * e * .5 + .06, 8, 12.6, .06, .16, DARK, 'bdu') for u in (-1, 0, 1)]
        bx(-.2, L + .2, h - 1.4, h - .9, 0, .6, g, 'b'); bx(-.3, L + .3, h - .5, h + .2, 0, .9, g, 'b'); poly([(4, h + .2, .3), (26, h + .2, .3), (24.5, h + 2, .3), (20, h + 2.4, .3), (17.5, h + 4.2, .3), (12.5, h + 4.2, .3), (10, h + 2.4, .3), (5.5, h + 2, .3)], m); poly([(4, h + .2, -.1), (26, h + .2, -.1), (24.5, h + 2, -.1), (20, h + 2.4, -.1), (17.5, h + 4.2, -.1), (12.5, h + 4.2, -.1), (10, h + 2.4, -.1), (5.5, h + 2, -.1)][::-1], m)
        if lv == 2: [ball(x, h + 1.0, .5, .45, g, 8, 5) for x in (1, 29)]; [bx(x - .12, x + .12, h - .85, h - .5, 0, .5, g, 'b') for x in np.arange(.5, L, .7)]
        bx(7, 23, 4.9, 6.9, 0, 4.6, M('paint', 0x7a1f2c), 'b'); sheet(7.6, 5.2, 22.4, 6.6, 4.63, M('sign', 0xf6ead0)); q((23.03, 5.2, 4.3), (23.03, 5.2, .3), (23.03, 6.6, .3), (23.03, 6.6, 4.3), M('sign', 0xf6ead0)); q((6.97, 5.2, .3), (6.97, 5.2, 4.3), (6.97, 6.6, 4.3), (6.97, 6.6, .3), M('sign', 0xf6ead0))
        for v in (4.95, 6.75):
            if lv == 2: [cb(x, v, 4.68, .13, .13, .12, WARM) for x in np.arange(7.1, 23, .42)]
            else: sheet(7, v, 23, v + .15, 4.65, WARM)
        if lv == 2: [bx(9 + i * .62, 9 + i * .62 + R.uniform(.25, .5), 5.95, 6.35, 4.64, 4.66, M('paint', 0x20160f), 'b') for i in range(20) if i % 6 != 5]; [bx(10 + i * .62, 10 + i * .62 + R.uniform(.25, .5), 5.4, 5.75, 4.64, 4.66, M('paint', 0xb8202c), 'b') for i in range(17) if i % 5 != 4]
    bx(-.5, .5, 7.6, h + 9, f + .3, f + 3.2, M('paint', 0x7a1f2c)); [bx(s * .52 - .03, s * .52 + .03, 8.2, h + 8.4, f + .5, f + .6, M('neon', 0xffc24a)) or bx(s * .52 - .03, s * .52 + .03, 8.2, h + 8.4, f + 2.9, f + 3.0, M('neon', 0xffc24a)) for s in (-1, 1)]
    cap(r, h, ROOF); cb(0, h, z - 8, 20, 7, 9, BRICK[1], 'd'); rooftop(w, d, h, lv, R, 0, z + 3, 2, False)


@model
def garage_(lv, R):
    """A car park in a coat of coloured fins."""
    w, d, n, h0, fh, z = 41, 27, 6, 5.4, 3.1, -1.5; r = rect(w, d, 0, z); H = h0 + n * fh; cap(rect(w + 2, d + 8, 0, 0), .08, PAVE); pal = [M('metal', c, 0, 0) for c in (0xe07a8c, 0xe89a72, 0xe9c06c, 0xa9cf9a, 0x74c2c4, 0x7f9fd8, 0xa98ac4)]
    def side(L, k):
        shopfront(L, h0, lv, R, 4.6, W_, hood=.6) if k == 0 else sheet(0, 0, L, h0, 0, GREY); garage(L, h0, n, fh, lv, R, 'plain', W_)
        N = int(L / {2: .8, 1: 1.6, 0: 6}[lv])
        for i in range(N + 1 if lv else 0): x = i * L / N; a, b = h0 + .6 + 2.6 * (1 + math.sin(x * .23)), H + 1.2 + 1.8 * math.sin(x * .17 + 1); bx(max(0, x - .06 * (3 - lv)), min(L, x + .06 * (3 - lv)), a, b, .15, .85, pal[int(i / (N + 1) * 7)], '' if lv == 2 else 'bud')
        if lv: [bx(0, L, h0 + j * fh + 1.0, h0 + j * fh + 1.1, -.12, -.02, STEEL, 'blr') for j in range(n)]
        elif k != 2: [sheet(i * L / 7, h0 + 2, (i + 1) * L / 7, H + 1, .4, pal[i]) for i in range(7)]
        if k == 0: bx(L * .72, L * .72 + 5, 0, 3.6, -.05, .1, DARK, 'b') if lv else None
    around(r, side); cap(r, H, M('concrete', 0x8c8a86)); curb(r, H, 1.0, .25, GREY) if lv else None
    if lv: [car_(x, H, z + zz, R, lv) for x in np.linspace(-15, 15, 8) for zz in (-7, 5) if R.random() < .6]; cb(15, H, z - 9, 6, 4, 6, W_); [rod((x, H, z), (x, H + 5, z), .08, STEEL, 5) or cb(x, H + 5, z, 1.6, .15, .5, COOL) for x in (-10, 6)]


def car_(x, y, z, R, lv, ry=0.0):
    """A parked car for roofs and yards, far from the road."""
    m = M('paint', R.choice((0xe9e7e2, 0x24272c, 0xa9adb0, 0xa8302a, 0x2f5a86, 0xc9b48a, 0x3f6f5c))); gl = M('glass', 0x2a3238)
    with at(x, y, z, ry):
        bx(-.9, .9, .3, .85, -2.2, 2.2, m, 'd'); A, B = rect(1.7, 2.7, 0, -.25), rect(1.35, 1.6, 0, -.3); loft(A, .85, B, 1.38, gl); cap(B, 1.38, m)
        if lv == 2:
            for sx in (-1, 1):
                for sz in (-1.35, 1.35):
                    with at(sx * .82, .33, sz, 0, 1, 0, PI / 2): lathe_(0, 0, [(0, -.1), (.33, -.1), (.33, .1), (.2, .11), (0, .11)], M('rubber', 0x1a1b1e), 10)
            bx(-.8, -.4, .6, .74, 2.19, 2.22, COOL, 'b'); bx(.4, .8, .6, .74, 2.19, 2.22, COOL, 'b')


# ---------------------------------------------------------------- Wynwood

def gable(w, d, h, z, m, lv, foot=GRAN):
    """The four walls of a warehouse with pilasters on its long sides. The street side stays free for paint."""
    r = rect(w, d, 0, z); f = z + d / 2
    for k, (A, B) in enumerate(walls(r)):
        with wall(A, B) as L:
            sheet(0, 0, L, h, 0, m)
            if lv and k: [bx(max(0, x - .3), min(L, x + .3), 0, h, 0, .18, m, 'bd') for x in np.linspace(0, L, max(3, round(L / 6)))]
            if lv: bx(0, L, 0, .45, 0, .07, foot, 'bd')
            if lv == 2 and k in (1, 3): [rod((x, 0, .12), (x, h, .12), .06, STEEL, 6) for x in (L * .3, L * .8)]; [cb(L * u, 3.2, .3, .9, .7, .5, M('metal', 0xc4c6c4)) for u in (.45, .6)]
            if k == 2 and lv: roller(L * .3, 4, 3.6, 0, RIB, min(lv, 1)); room(L * .55, h - 2.4, L * .9, h - 1.0, .03, 6, 1)
    return r, f


@model
def shed(lv, R):
    """A sawtooth factory: every tooth has a slope of ribbed steel and a wall of glass to the north."""
    w, d, h, z, t = 40, 26, 7.2, -2, 3.1; m = M('brick', 0xe9ddd0, 1.0); r, f = gable(w, d, h, z, m, lv); b = z - d / 2; n = 5; e = w / n; S = M('metal', 0xaab2b8); cap(rect(w + 1, d + 7, 0, 0), .06, M('concrete', 0xb9b2a8)); bk = M('concrete', 0xcfc8bc)
    for i in range(n):
        x0, x1 = -w / 2 + i * e, -w / 2 + (i + 1) * e; poly(((x0, h, f), (x1, h, f), (x1, h + t, f)), m); poly(((x1, h, b), (x0, h, b), (x1, h + t, b)), m)
        q((x0, h, f + .25), (x1, h + t, f + .25), (x1, h + t, b - .25), (x0, h, b - .25), S)
        if lv == 2: [bar((x0, h + .04, zz), (x1, h + t + .04, zz), .05, .09, S) for zz in np.arange(b, f + .1, .8)]
        # glass wall of the tooth, looking +x
        with wall((x1, f - .3), (x1, b + .3), h) as L:
            room(0, .45, L, t - .3, .02, 9, 1); sheet(0, 0, L, .45, .02, bk); sheet(0, t - .3, L, t, .02, bk)
            if lv: [bx(x - .05, x + .05, .45, t - .3, 0, .12, DARK, 'bdu') for x in np.linspace(.05, L - .05, 13 if lv == 2 else 7)]
            if lv == 2: bx(0, L, 1.5, 1.58, 0, .1, DARK, 'blr')
        bar((x0, h + .05, f + .2), (x1, h + t + .05, f + .2), .22, .3, bk); bar((x0, h + .05, b - .2), (x1, h + t + .05, b - .2), .22, .3, bk); bx(x1 - .2, x1 + .28, h + t - .06, h + t + .16, b - .25, f + .3, bk)
        if lv == 2 and i % 2: cb(x0 + e * .5, h + t * .5, z - 4, .9, 1.3, .9, STEEL); lathe_(x0 + e * .5, z - 4, [(.35, h + t * .5 + 1.3), (.55, h + t * .5 + 1.7), (0, h + t * .5 + 2.0)], STEEL, 10)
    with wall((-w / 2, f), (w / 2, f)) as L:
        for x, c in ((3.4, 0x2f4a6a), (L - 3.4, 0x2f4a6a)): roller(x, 4.2, 3.9, 0, M('metal', c), lv)
        if lv: [barn(x, h - .15, 0, lv) for x in np.linspace(9, L - 9, 5)]; [sheet(-.0 + 6.4, 0, 7.3, 2.1, .03, M('paint', 0xd8a13c))]; bx(6.3, 7.4, 2.1, 2.2, 0, .12, DARK, 'b')


@model
def vault(lv, R):
    """A hangar with a barrel roof."""
    w, d, h, z, t = 27, 27, 6.0, -2, 5.2; m = M('plaster', 0xeee6da, 1.0); r, f = gable(w, d, h, z, m, lv); b = z - d / 2; S = M('metal', 0xb8bec2); n = {2: 14, 1: 8, 0: 5}[lv]; T = np.linspace(PI, 0, n + 1); P = [(math.cos(a) * w / 2, h + math.sin(a) * t) for a in T]; cap(rect(w + 1, d + 7, 0, 0), .06, M('concrete', 0xb9b2a8))
    poly([(p[0], p[1], f) for p in P[::-1]], m); poly([(p[0], p[1], b) for p in P], m)
    for (p, a), (s, c) in zip(zip(P, T), zip(P[1:], T[1:])): na, nc = (math.cos(a) * t, math.sin(a) * w / 2, 0), (math.cos(c) * t, math.sin(c) * w / 2, 0); q((p[0], p[1], f + .35), (s[0], s[1], f + .35), (s[0], s[1], b - .35), (p[0], p[1], b - .35), S, n=np.array([na, nc, nc, na]))
    E = [(math.cos(a) * (w / 2 + .1), h + math.sin(a) * (t + .1)) for a in T]
    for zz in ([f + .3, b - .3] if lv < 2 else [f + .3, *np.arange(b, f, 1.35)]):
        k = .35 if zz == f + .3 else .07; [bar((p[0], p[1], zz), (s[0], s[1], zz), k, .16, S if k < .1 else WPAINT) for p, s in zip(E, E[1:])]
    with wall((-w / 2, f), (w / 2, f)) as L:
        c = L / 2; roller(L - 4.6, 5.0, 4.4, 0, M('metal', 0xd89a3a), lv); room(c - 3.2, 7.4, c + 3.2, 9.6, .04, 4, 1); sheet(2.2, 0, 3.2, 2.2, .03, M('paint', 0x2f8f8a))
        if lv: [bx(c + u - .05, c + u + .05, 7.4, 9.6, 0, .13, DARK, 'bdu') for u in (-3.2, -1.6, 0, 1.6, 3.2)]; bx(c - 3.4, c + 3.4, 7.2, 7.4, 0, .25, WPAINT, 'b'); bx(c - 3.4, c + 3.4, 9.6, 9.75, 0, .2, WPAINT, 'b'); [barn(x, 5.9, 0, lv) for x in (5, 10, 15)]
    if lv: [lathe_(0, zz, [(.5, h + t), (.5, h + t + .8), (.8, h + t + .9), (.7, h + t + 1.4), (0, h + t + 1.7)], STEEL, 10) for zz in (z - 6, z, z + 6)]


def lights(A, B, sag, lv, n=9):
    """A string of bulbs from A to B."""
    A, B = np.array(A, float), np.array(B, float); k = {2: n, 1: 4, 0: 2}[lv]; P = [A + (B - A) * i / k - np.array([0, sag * 4 * (i / k) * (1 - i / k), 0]) for i in range(k + 1)]; [bar(p, s, .025, .025, DARK) for p, s in zip(P, P[1:])]
    for p in P[1:-1]: cb(p[0], p[1] - .16, p[2], .13, .15, .13, WARM)


@model
def depot(lv, R):
    """A flat roof with a bar on it: planks, a palm hut, strings of light."""
    w, d, h, z = 44, 25, 7.6, -2.5; m = M('plaster', 0xe6ded2, 1.0); r, f = gable(w, d, h, z, m, lv); cap(rect(w + 1, d + 8, 0, 0), .06, M('concrete', 0xb9b2a8)); cap(r, h, ROOF); curb(r, h, 1.1, .35, m, WPAINT) if lv else loft(r, h, r, h + 1.1, m)
    with wall((-w / 2, f), (w / 2, f)) as L:
        roller(3.6, 4.4, 4.0, 0, M('metal', 0xb8493a), lv)
        with at(L - 9.4): shopfront(9.2, 5.2, lv, R, 4.6, m, hood=1)
        if lv: [barn(x, h - .3, 0, lv) for x in np.linspace(9, L - 12, 5)]
    y = h + .05; x0, x1, z0, z1 = -w / 2 + 3, 4, z - d / 2 + 3, f - 1; q((x0, y + .15, z1), (x1, y + .15, z1), (x1, y + .15, z0), (x0, y + .15, z0), DECK_)
    if lv:
        rail([(x0, f - .6), (x1, f - .6)], h + 1.2, DARK, lv, .5, closed=False); cb(-6, y, z - 5, 9, 1.1, 1.0, WOODD); cb(-6, y + 1.1, z - 5, 9.4, .08, 1.3, M('stone', 0x3a3a3e)); cb(-6, y, z - 8.6, 9, 2.7, .3, M('wood', 0x6b4628))
        for i in range(3): cb(-6, y + 1.1 + i * .5, z - 8.3, 8, .05, .35, WOODD); [cb(-9.6 + u * .32, y + 1.15 + i * .5, z - 8.3, .1, .3, .1, M('glass', R.choice((0x3f8f5a, 0xa8642a, 0xd8d8d0, 0x8a2f3a)))) for u in range(24)] if lv == 2 else None
        P = [(sx * 5.2 - 6, sz * 2.7 + z - 6.6) for sx in (-1, 1) for sz in (-1, 1)]; [rod((p[0], y, p[1]), (p[0], y + 3, p[1]), .1, WOODD, 6) for p in P]; loft(rect(12.4, 7.4, -6, z - 6.6), y + 2.9, rect(3, .4, -6, z - 6.6), y + 4.6, M('bark', 0xa98a58))
        for i in range(4):
            tx, tz = -16 + i * 5.6, f - 3.6; lathe_(tx, tz, [(.05, y), (.05, y + 1.05)], DARK, 5); lathe_(tx, tz, [(.45, y + 1.05), (.45, y + 1.1), (0, y + 1.1)], WOODD, 10); [cb(tx + math.cos(a) * .85, y + .7, tz + math.sin(a) * .85, .36, .06, .36, WOODD) or rod((tx + math.cos(a) * .85, y, tz + math.sin(a) * .85), (tx + math.cos(a) * .85, y + .7, tz + math.sin(a) * .85), .03, DARK, 4) for a in (0, 2.1, 4.2)]
        for xx in (x0 + .3, (x0 + x1) / 2, x1 - .3): rod((xx, y, f - .9), (xx, y + 3.9, f - .9), .05, DARK, 5); rod((xx, y, z - 3), (xx, y + 3.9, z - 3), .05, DARK, 5); lights((xx, y + 3.9, f - .9), (xx, y + 3.9, z - 3), .7, lv)
        for a, c in ((x0 + .3, (x0 + x1) / 2), ((x0 + x1) / 2, x1 - .3)): lights((a, y + 3.9, f - .9), (c, y + 3.9, f - .9), .8, lv, 12); lights((a, y + 3.9, f - .9), (c, y + 3.9, z - 3), .9, lv, 12)
        for xx in (-18.5, 3): cb(xx, y, f - 1.6, 1.2, .7, 1.2, WPAINT); palm(xx, y + .6, f - 1.6, 2.6, lv, R, 1.7)
    tank(13, h, z - 4, lv, 1.35); rooftop(16, d, h, lv, R, 13, z + 2, 3, False)


@model
def brewery(lv, R):
    """Brick, big panes, and steel tanks taller than the roof."""
    B = BRICK[1]; z = -4.5; cap(rect(42, 34), .06, M('concrete', 0xb9b2a8)); r = rect(24, 20, -7, z); f = z + 10
    def side(L, k):
        if k == 2: sheet(0, 0, L, 9, 0, B); return
        relief(L, 0, 1, 9, L / 4, lv, B, DARK, sill=.9 if k else .1, head=1.8, pier=1.5, deep=.45, edge=1.5)
        if lv == 2: [bx(0, L, v, v + .08, -.45, -.36, DARK, 'blr') for v in (2.6, 4.2, 5.8)]
    around(r, side); cornice(r, 9, [(0, 0), (.35, .2), (.35, .8), (-.3, .9)], STONE_); cap(r, 9.2, ROOF); S = M('chrome', 0xc9ced2); n = {2: 18, 1: 9, 0: 6}[lv]
    for i in range(4):
        x, zz = 9 + (i % 2) * 6.2, z - 4.5 + (i // 2) * 7; lathe_(x, zz, [(.4, 1.2), (2.5, 3.6), (2.5, 13), (1.6, 14.2), (.3, 14.8)] if lv else [(2.5, 1.2), (2.5, 13.4), (.3, 14.8)], S, n)
        if lv: [bar((x + math.cos(a) * 2.0, 0, zz + math.sin(a) * 2.0), (x + math.cos(a) * 2.2, 4, zz + math.sin(a) * 2.2), .2, .2, STEEL) for a in (.8, 2.4, 3.9, 5.5)]; [lathe_(x, zz, [(2.54, v), (2.54, v + .12)], STEEL, n) for v in (4.6, 8.5, 12.4)]
        if lv == 2: [bar((x + 2.6, v, zz - .25), (x + 2.6, v, zz + .25), .04, .04, STEEL) for v in np.arange(.6, 14, .35)]; [bar((x + 2.6, .4, zz + u), (x + 2.6, 14.6, zz + u), .05, .05, STEEL) for u in (-.25, .25)]
    [rod((9, 14.8, zz), (15.2, 14.8, zz), .14, S, 6) for zz in (z - 4.5, z + 2.5)]; rod((9, 14.8, z - 4.5), (4, 9.6, z - 4), .14, S, 6)
    if lv:
        rooftop(20, 14, 9.2, lv, R, -7, z - 2, 3, False); canopy_ = f + .3
        with at(-7, 0, f): canopy(-10, 10, 3.6, 3.2, lv, DARK, posts=True)
        for i in range(4): x = -15 + i * 5.2; cb(x, .72, f + 6, 2.6, .08, .85, M('wood', 0xb98a55)); [cb(x, .42, f + 6 + s * .8, 2.6, .06, .32, M('wood', 0xb98a55)) for s in (-1, 1)]; [bx(x + u - .05, x + u + .05, 0, .72, f + 5.3, f + 6.7, DARK, 'd') for u in (-1, 1)]
        [rod((x, 0, f + 9), (x, 4, f + 9), .06, DARK, 5) for x in (-18, -7, 4)]; lights((-18, 4, f + 9), (-7, 4, f + 9), .6, lv, 14); lights((-7, 4, f + 9), (4, 4, f + 9), .6, lv, 14); lights((-18, 4, f + 9), (-17, 6, f), .5, lv); lights((4, 4, f + 9), (3, 6, f), .5, lv)


# ---------------------------------------------------------------- whole blocks, 62 m square

def flat(x, z, w, d, n, lv, R, m, ry=0.0, fh=3.2, kind=0):
    """An ordinary small building. kind: 0 flats, 1 walk-up with outside galleries, 2 offices, 3 brick."""
    with at(x, 0, z, ry):
        H = n * fh + .3; r = rect(w, d); lo = min(lv, 1)
        def side(L, k):
            if kind == 1 and k == 0:
                sheet(0, 0, L, H, 0, m)
                for j in range(n):
                    y = .3 + j * fh; u = max(2, round(L / 4.4))
                    for i in range(u if lv else 0): c = (i + .5) * L / u; sheet(c - 1.6, y, c - .7, y + 2.1, .03, M('paint', (0x2f8f8a, 0xb85a4a, 0x3f5f8f)[i % 3])); room(c - .3, y + .9, c + 1.5, y + 2.2, .03, 1, 1)
                    if j: bx(-.1, L + .1, y - .2, y, 0, 1.6, WPAINT, 'b'); [sheet(0, y + v, L, y + v + .09, 1.55, WPAINT) for v in (.35, .65, .95)] if lv else sheet(0, y, L, y + 1, 1.55, WPAINT)
                bx(-.1, L + .1, H - .25, H, 0, 1.8, WPAINT, 'b'); [bx(xx - .1, xx + .1, 0, H, 1.45, 1.6, WPAINT, 'du') for xx in np.linspace(.1, L - .1, max(3, round(L / 7)))] if lv else None
                bar((L - 3.6, 0, 2.4), (L - .4, fh, 2.4), 1.1, .16, GREY) if lv and n > 1 else None
            elif k == 2 and lv < 2: striped(L, .3, n, fh, max(2, round(L / 3.6)), 1, m, .7, .9) if n > 2 else sheet(0, 0, L, H, 0, m)
            elif kind == 2: curtain(L, 0, n, fh, 2.0, lo, m, FRAME, 1.5)
            else: relief(L, .3, n, fh, 3.6, lo, m, FRAME, sill=.95, head=.6, pier=1.5, deep=.18); sheet(0, 0, L, .3, 0, m)
        around(r, side); cap(r, H, M('concrete', R.choice((0xb8b4ac, 0x9a9890, 0xd9d4ca)))); curb(r, H, .7, .3, m) if lv else loft(r, H, r, H + .7, m); rooftop(w, d, H, lo, R, 0, 0, (3 if lv else 1) + (w * d > 200), n > 2)


def home(x, z, w, d, lv, R, m, ry=0.0, two=False):
    """A bungalow with a tiled roof, a porch and a door."""
    with at(x, 0, z, ry):
        h = 5.8 if two else 3.0; r = rect(w, d); t = min(w, d) * .26; o = grow(r, .55); loft(r, 0, r, h, m)
        rd = max(0, (w - d) / 2); A = [(-rd, .02), (rd, .02), (rd, -.02), (-rd, -.02)]; loft(o, h - .1, A, h + t, TILE_ if R.random() < .7 else M('metal', 0xb9c0c2)); cap(o, h - .1, WPAINT, False)
        for k, (P, Q) in enumerate(walls(r)):
            with wall(P, Q) as L:
                for j in range(2 if two else 1):
                    for u in ((.2, .8) if L > 6 else (.5,)):
                        room(L * u - .75, 1.0 + j * 2.9, L * u + .75, 2.3 + j * 2.9, .03, 1, 1)
                        if lv == 2: bx(L * u - .85, L * u + .85, .88 + j * 2.9, 1.0 + j * 2.9, 0, .12, WPAINT, 'b'); bx(L * u - .85, L * u + .85, 2.3 + j * 2.9, 2.42 + j * 2.9, 0, .1, WPAINT, 'b'); bx(L * u - .03, L * u + .03, 1.0 + j * 2.9, 2.3 + j * 2.9, .03, .08, WPAINT, 'bdu')
                if k == 0: sheet(L * .5 - .5, 0, L * .5 + .5, 2.1, .04, M('wood', 0x7a4a2c)); q((L * .5 - 1.6, 2.5, 1.8), (L * .5 + 1.6, 2.5, 1.8), (L * .5 + 1.6, 3.0, 0), (L * .5 - 1.6, 3.0, 0), TILE_); [bx(L * .5 + s * 1.5 - .07, L * .5 + s * 1.5 + .07, 0, 2.5, 1.6, 1.75, WPAINT, 'du') for s in (-1, 1)] if lv else None


def yard(W, lv, R, m=GRASS_): cap(rect(W, W), .1, m); loft(rect(W, W), -1, rect(W, W), .1, GREY)


def street_edge(W, lv, R):
    """A pavement round a block with trees and lamps."""
    o, i = rect(W + 6, W + 6), rect(W, W); [q((o[k][0], .12, o[k][1]), (o[(k + 1) % 4][0], .12, o[(k + 1) % 4][1]), (i[(k + 1) % 4][0], .12, i[(k + 1) % 4][1]), (i[k][0], .12, i[k][1]), M('concrete', 0xb9b4aa)) for k in range(4)]; loft(o, -1, o, .12, GREY)
    if lv == 0: return
    for s in (-1, 1):
        for a in (-22, -4, 16):
            for X, Z in ((a, s * (W / 2 + 1.8)), (s * (W / 2 + 1.8), a)): (palm(X, .1, Z, R.uniform(5, 7.5), lv, R, 2.8) if R.random() < .5 else tree(X, .1, Z, 5.4, 2.0, lv, R))
        for X, Z in ((s * 13, s * (W / 2 + 2.2)), (s * (W / 2 + 2.2), -s * 13)): rod((X, 0, Z), (X, 7, Z), .09, STEEL, 4); cb(X, 7, Z, .8, .16, .5, WARM)


def fences(W, xs, lv, m=None):
    m = m or M('wood', 0xa88a66)
    for x in xs: bx(x - .05, x + .05, 0, 1.6, -W / 2 + 6, W / 2 - 6, m)


@model
def homes0(lv, R):
    """Two rows of bungalows, back to back, with drives, hedges and pools."""
    yard(62, lv, R); street_edge(62, lv, R)
    for s in (-1, 1):
        for i in range(4):
            x = -23 + i * 15.4; z = s * 17; ry = 0 if s > 0 else PI; home(x, z, 11 + R.uniform(-1, 1), 8.6, lv, R, R.choice(STUCCO), ry, R.random() < .22); dx = x + s * 6.2; q((dx - 1.5, .13, z + s * 13.9) if s > 0 else (dx + 1.5, .13, z + s * 13.9), (dx + 1.5, .13, z + s * 13.9) if s > 0 else (dx - 1.5, .13, z + s * 13.9), (dx + 1.5, .13, z - s * 3) if s > 0 else (dx - 1.5, .13, z - s * 3), (dx - 1.5, .13, z - s * 3) if s > 0 else (dx + 1.5, .13, z - s * 3), M('concrete', 0xc2bcb0))
            if lv: car_(dx, .1, z + s * R.uniform(4, 8), R, min(lv, 1), 0 if s > 0 else PI) if R.random() < .7 else None; tree(x - s * 4.6, .1, z - s * 8.5, R.uniform(4.5, 7), R.uniform(1.8, 2.8), lv, R); planting(x - 4.6, x + 4.6, .1, z + s * 5.4, .8, min(lv, 1), R, .7)
            if R.random() < .4: q((x - 2.6, .16, z - s * 7.5 + 1.6), (x + 2.6, .16, z - s * 7.5 + 1.6), (x + 2.6, .16, z - s * 7.5 - 1.6), (x - 2.6, .16, z - s * 7.5 - 1.6), WATER)
    if lv: bx(-29, 29, 0, 1.6, -.05, .05, M('wood', 0xa88a66)); [bx(-15.3 + i * 15.4 - .05, -15.3 + i * 15.4 + .05, 0, 1.6, -13, 13, M('wood', 0xa88a66)) for i in range(3)]


@model
def homes1(lv, R):
    """Walk-up flats round a court with a pool, bungalows behind."""
    yard(62, lv, R); street_edge(62, lv, R); flat(-19, 12, 30, 9, 2, lv, R, STUCCO[1], PI / 2, kind=1); flat(17, 14, 28, 9, 3, lv, R, STUCCO[0], -PI / 2, kind=1); flat(-1, -4, 20, 9, 2, lv, R, STUCCO[2], 0, kind=1); q((-9, .14, 28), (7, .14, 28), (7, .14, 4), (-9, .14, 4), M('concrete', 0xd2cabc)); q((-5, .2, 20), (3, .2, 20), (3, .2, 10), (-5, .2, 10), WATER)
    for x in (-22, -7, 9, 24): home(x, -19, 11, 8.4, lv, R, R.choice(STUCCO), PI)
    if lv: [palm(x, .1, z, 6.5, lv, R) for x, z in ((-8, 24), (6, 24), (-8, 8), (6, 7))]; [car_(-28 + i * 3, .12, 29, R, 1) for i in range(4)]; [tree(x, .1, -9.5, 5.5, 2.4, lv, R) for x in (-15, 1, 17)]


@model
def low0(lv, R):
    """Shops with flats over them, a car park in the middle."""
    yard(62, lv, R, TAR); street_edge(62, lv, R)
    for x, w, n in ((-22, 17, 1), (-6, 14, 2), (9, 15, 1), (24, 14, 3)): flat(x, 22, w, 17, n, lv, R, R.choice(STUCCO + BRICK[:2]), 0, 3.6)
    for x, w, n, k in ((-20, 21, 2, 1), (3, 23, 1, 0), (23.5, 14, 2, 3)): flat(x, -22.5, w, 15, n, lv, R, R.choice(STUCCO), PI, 3.4, k if k < 3 else 0)
    if lv: [car_(-26 + i * 3.1, .1, 2.5 * s * 2, R, min(lv, 1), PI * (s > 0)) for i in range(17) for s in (-1, 1) if R.random() < .6]; [sheet(-27.5 + i * 3.1, 0, -27.4 + i * 3.1, .01, 0, WPAINT) for i in range(1)]; [tree(x, .1, 0, 5, 2.2, lv, R) for x in (-18, 0, 18)]


@model
def low1(lv, R):
    """Workshops: tin roofs, yards, a tyre dealer."""
    yard(62, lv, R, M('concrete', 0x9f9a92)); street_edge(62, lv, R)
    for x, z, w, d, h, m in ((-17, 14, 24, 28, 6, STUCCO[4]), (12, 18, 26, 20, 5, STUCCO[6]), (18, -14, 22, 30, 7, BRICK[2]), (-14, -20, 30, 18, 5, STUCCO[2])):
        r = rect(w, d, x, z); loft(r, 0, r, h, m); S = M('metal', R.choice((0xaab0b2, 0x9fa9a0, 0xb8a898))); a = [(x - w / 2 - .4, z + d / 2 + .3), (x + w / 2 + .4, z + d / 2 + .3), (x + w / 2 + .4, z - d / 2 - .3), (x - w / 2 - .4, z - d / 2 - .3)]; q((a[0][0], h, a[0][1]), (x, h + 2.4, a[0][1]), (x, h + 2.4, a[3][1]), (a[3][0], h, a[3][1]), S); q((x, h + 2.4, a[1][1]), (a[1][0], h, a[1][1]), (a[2][0], h, a[2][1]), (x, h + 2.4, a[2][1]), S); [poly(((x - s * w / 2, h, zz), (x + s * w / 2, h, zz), (x, h + 2.4, zz)), m) for s, zz in ((1, z + d / 2), (-1, z - d / 2))]
        if lv:
            for A, B in walls(r):
                with wall(A, B) as L: [sheet(xx - 1.8, 0, xx + 1.8, 3.6, .04, M('metal', R.choice((0x3f6f8f, 0xa8483a, 0x8b9096, 0xc9a13c)))) if R.random() < .5 else room(xx - 1.5, h - 2.2, xx + 1.5, h - 1, .04, 3, 1) for xx in np.arange(3.5, L - 2, 6)]
            [cb(x + R.uniform(-.3, .3) * w, h + 1.2, z + zz, 1.0, 1.8, 1.0, STEEL) for zz in (-6, 0, 6)]
    if lv: [car_(R.uniform(-4, 1), .1, -28 + i * 5.2, R, 1, R.choice((0, PI / 2))) for i in range(6)]; [cb(-27 + i * 2.7, .1, -7, 2.4, 2.5, 6, M('metal', R.choice((0x2f7fa8, 0xb8493a, 0x5a8f5a)))) for i in range(3)]


@model
def mid0(lv, R):
    """Flats of four to seven floors round a yard."""
    yard(62, lv, R, M('stone', 0xb9b0a4)); street_edge(62, lv, R)
    for x, z, w, d, n, k, ry in ((-20, 20, 20, 19, 6, 0, 0), (2, 21, 21, 17, 4, 3, 0), (22, 14, 27, 16, 7, 0, PI / 2), (-21, -12, 34, 17, 5, 1, -PI / 2), (8, -21, 34, 17, 6, 2, PI)): flat(x, z, w, d, n, lv, R, BRICK[0] if k == 3 else R.choice(STUCCO), ry, 3.3, 0 if k == 3 else k)
    if lv: [tree(x, .1, z, 6, 2.6, lv, R) for x, z in ((-4, 2), (4, -4), (-2, -8))]


@model
def mid1(lv, R):
    """An office house, a hotel and a parking deck."""
    yard(62, lv, R, M('stone', 0xb9b0a4)); street_edge(62, lv, R); flat(-16, 13, 28, 34, 8, lv, R, M('metal', 0x7f98a8), 0, 3.6, 2); flat(17, 17, 24, 24, 6, lv, R, STUCCO[5], 0, 3.3, 0); flat(14, -17, 32, 22, 9, lv, R, STUCCO[4], PI, 3.3, 0); flat(-18, -20, 22, 18, 3, lv, R, STUCCO[8], PI, 3.6, 0)


@model
def high0(lv, R):
    """Four tall ordinary buildings, ten to twenty floors."""
    yard(62, lv, R, M('stone', 0xb9b0a4)); street_edge(62, lv, R); flat(-16, 15, 25, 26, 17, lv, R, STUCCO[4], 0, 3.4, 0); flat(16, 16, 25, 24, 12, lv, R, M('metal', 0x5f7f98), 0, 3.6, 2); flat(-15, -17, 27, 22, 10, lv, R, STUCCO[0], PI, 3.4, 0); flat(17, -15, 22, 27, 20, lv, R, M('stone', 0xcdb79c), PI, 3.5, 0)


@model
def plaza(lv, R):
    """The paved square a tower stands on."""
    r = rect(66, 66); cap(r, .1, PAVE); loft(r, -1, r, .1, GRAN)
    for s in (-1, 1):
        for t in (-1, 1): cb(s * 28, .1, t * 29, 6, .6, 2.6, GRAN, 'd'); (palm(s * 30, .6, t * 29, 6.5, lv, R, 3), palm(s * 26, .6, t * 29, 5, lv, R, 2.6), planting(s * 28 - 2.8, s * 28 + 2.8, .6, t * 29, 1.6, lv, R, .8)) if lv else None; rod((s * 31, 0, t * 12), (s * 31, 5.4, t * 12), .09, DARK, 5); cb(s * 31, 5.4, t * 12, .6, .5, .6, WARM); (tree(s * 30, .1, t * 20, 6, 2.6, lv, R), tree(t * 20, .1, s * 30, 6, 2.6, lv, R)) if lv else None


MODELS = {'deco': deco, 'bank': bank, 'loft': loft_, 'gallery': gallery, 'rowa': rowa, 'rowb': rowb, 'theatre': theatre, 'garage': garage_, 'shed': shed, 'vault': vault, 'depot': depot, 'brewery': brewery, 'homes0': homes0, 'homes1': homes1, 'low0': low0, 'low1': low1, 'mid0': mid0, 'mid1': mid1, 'high0': high0, 'plaza': plaza}
