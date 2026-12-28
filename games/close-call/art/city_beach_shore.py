"""Miami Beach: boats and piers, lifeguard towers, everything on the sand, pools, landmarks and what flies or sails past. Part of city_beach.py.
Boats float with the water at y = 0, bow towards +z. Lifeguard towers look out to sea along +z."""
from city_beach_blocks import *

HULLW, TEAK, NAVY, SMOKE = 0xf4f5f3, 0xb98552, 0x20344c, 0x141d24


# ------------------------------------------------------------------------------------------------ boats

def cabin(w, d, z, y, h, glass=(.25, .82), r=1.2, lean=.35, col=HULLW, roof=.35, seed=.3, back=0.0):
    """A deckhouse: a white base, a dark band of raked glass, a roof that overhangs."""
    W = Wall(rect(w, d, (r, r, back, back), z=z), seed=seed); a, b = y + h * glass[0], y + h * glass[1]; W.strip(0, W.len, y, a, 0, 'paint', col); W.strip(0, W.len, a, b, 0, 'glass', SMOKE, d1=-lean); W.strip(0, W.len, b, y + h, -lean, 'paint', col)
    W.band(0, W.len, y + h, y + h + .12, -lean - .2, roof, 'paint', col, 'otb'); W.roof(y + h + .12, 'paint', col, d=-lean - .15)
    if LV.now == 2:
        for i in range(int(W.len / 1.7)): u = 1.7 * i + .6; k = W.cuts(u, u + .01)[0][0]; p, q = np.array(W.at(k, u, a, .01)[0]), np.array(W.at(k, u, b, .01 - lean)[0]); bar(p, q, .05, .03, 'paint', col, up=(0, 0, 1))
        W.band(0, W.len, y + h * .08, y + h * .12, 0, .012, 'metal', 0xc9ced2, 'o')
    if LV.now: W.strip(0, W.len, b - .06, b, -lean + .03, 'lamp', 0xffd9a0)
    return W


def bowrail(L, W, H, z0, y, h=.75, col=0xe4e8ea, to=.98, frm=.4):
    if LV.now == 0: return
    n = sides(11, 5, 3); P = {}
    for s in (-1, 1):
        for i in range(n + 1): t = frm + (to - frm) * i / n; b = W * (1 - max(0, (t - .42) / .58) ** 2.4) - .08; P[s, i] = np.array((s * max(.02, b), H * (1 + .35 * max(0, t - .3) ** 1.7 * 1.6) + y, z0 + L * t + L * .07 * max(0, (t - .7) / .3)))
        for i in range(n): rod(P[s, i] + (0, h, 0), P[s, i + 1] + (0, h, 0), .022, 'chrome', col, n=sides(5, 3, 3)); (rod(P[s, i] + (0, h * .5, 0), P[s, i + 1] + (0, h * .5, 0), .012, 'chrome', col, n=3), rod(P[s, i], P[s, i] + (0, h, 0), .016, 'chrome', col, n=4)) if LV.now == 2 else None


def yacht_a(lv):
    """A motor yacht of 25 metres with three decks."""
    L, W, H, dr = 25, 2.95, 3.3, .9
    with at(0, -dr): hull(L, W, H, HULLW, NAVY, rows=sides(18, 9, 5), deck=('deck', TEAK))
    y = H - dr; Q = Wall(rect(5.3, 14.6, (1.6, 1.6, 0, 0), z=5.2)); Q.strip(0, Q.len, y - .05, y + .35, 0, 'paint', HULLW)
    cabin(5.0, 11.5, 4.6, y, 2.25, r=2.0, lean=.45, seed=.2); y2 = y + 2.37; bx(-2.55, 2.55, y2 - .12, y2, -10.4, -5, 'paint', HULLW, ''); cabin(4.1, 6.6, 2.0, y2, 2.05, r=1.7, lean=.5, seed=.5); y3 = y2 + 2.17
    if lv:
        bx(-1.9, 1.9, y3, y3 + .5, -4.4, .4, 'paint', HULLW, 'b'); face([(-1.8, y3 + .5, .4), (1.8, y3 + .5, .4), (1.5, y3 + 1.0, 0.0), (-1.5, y3 + 1.0, 0.0)], 'glass', SMOKE); [bar((s * 1.7, y3 + .4, -3.2), (s * 1.2, y3 + 2.0, -2.4), .5, .1, 'paint', HULLW, up=(1, 0, 0)) for s in (-1, 1)]; bx(-1.9, 1.9, y3 + 2.0, y3 + 2.14, -4.0, -.6, 'paint', HULLW, '')
        ball(0, y3 + 2.5, -2.4, .42, 'paint', HULLW, .8); ball(-1.1, y3 + 2.35, -3, .25, 'paint', HULLW); rod((0, y3 + 2.1, -3.4), (0, y3 + 4.2, -3.6), .04, 'metal', 0xe8eaea); ball(0, y3 + 4.2, -3.6, .08, 'lamp', WHITE); bx(-.8, .8, y3 + 2.9, y3 + 3.0, -3.45, -3.3, 'paint', HULLW, '')
        [column(s * 2.3, z, y, y2 - .1, .06, HULLW) for s in (-1, 1) for z in (-10, -7.6)]; bx(-2.2, 2.2, y, y + .45, -7.2, -6.6, 'fabric', 0xf0ebe0, 'b'); bx(-1.0, 1.0, y + .5, y + .56, -8.8, -7.8, 'wood', TEAK, ''); bx(-1.9, 1.9, y2, y2 + .5, -9.6, -8.9, 'fabric', 0xe9e2d4, 'b'); bx(-1.2, 1.2, y + .3, y + .82, 6.4, 8.4, 'fabric', 0xe9e2d4, 'b')
        R2 = Wall([(-2.5, -5.2), (-2.5, -10.35), (2.5, -10.35), (2.5, -5.2)][::-1], False); R2.rail(0, R2.len, y2, 0, 'glass'); bowrail(L, W, H, -L / 2, -dr); bx(-2.6, 2.6, .25, .4, -L / 2 - 1.5, -L / 2 + .1, 'deck', TEAK, ''); bx(-1.0, 1.0, .5, .9, -L / 2 - 1.2, -L / 2 - .4, 'paint', 0xe5675a, 'b')
        for s in (-1, 1): bx(s * 2.75 - .03, s * 2.75 + .03, 1.55, 1.63, -10, 2, 'neon', CYAN, 'tb') if lv == 2 else None; [ball(s * (W - .28 if z < 3 else W - .75), 1.5, z, .28, 'glass', SMOKE, n=8, m=4) for z in ()]
        for s in (-1, 1): Pp = [(s * W * .985, 1.1 + .02 * z, z) for z in (-8, -6.2, -4.4, -2.6, -.8, 1.0)]; [bx(s * W * .985 - .02, s * W * .985 + .02, 1.25, 1.6, z - .45, z + .45, 'glass', SMOKE, 'tbkf') for _, _, z in Pp]


def yacht_b(lv):
    """A fifteen metre cruiser with a flying bridge."""
    L, W, H, dr = 15, 2.2, 2.35, .7
    with at(0, -dr): hull(L, W, H, HULLW, 0x9b2f3a, rows=sides(14, 8, 4), deck=('deck', TEAK))
    y = H - dr; cabin(3.7, 7.0, 3.0, y, 1.95, r=1.5, lean=.5, seed=.6); y2 = y + 2.07; bx(-1.85, 1.85, y2 - .1, y2, -6.6, -3.5, 'paint', HULLW, '')
    if lv:
        bx(-1.55, 1.55, y2, y2 + .55, -3.6, 1.0, 'paint', HULLW, 'b'); face([(-1.45, y2 + .55, 1.0), (1.45, y2 + .55, 1.0), (1.2, y2 + 1.05, .6), (-1.2, y2 + 1.05, .6)], 'glass', SMOKE); [bar((s * 1.45, y2 + .5, -2.8), (s * 1.3, y2 + 2.1, -1.8), .08, .35, 'paint', HULLW) for s in (-1, 1)]; [bar((s * 1.45, y2 + .5, .2), (s * 1.3, y2 + 2.1, -.1), .06, .06, 'chrome', 0xe4e8ea) for s in (-1, 1)]; bx(-1.6, 1.6, y2 + 2.1, y2 + 2.2, -3.0, .4, 'fabric', 0x9b2f3a, ''); ball(0, y2 + 2.4, -1.4, .3, 'paint', HULLW, .7); rod((.6, y2 + 2.2, -2.2), (.6, y2 + 4.6, -2.7), .02, 'metal', 0xf0f0f0)
        [column(s * 1.7, -6.3, y, y2 - .1, .045, 0xe4e8ea) for s in (-1, 1)]; bx(-1.6, 1.6, y, y + .45, -6.9, -6.3, 'fabric', 0xeee8da, 'b'); bowrail(L, W, H, -L / 2, -dr); bx(-1.9, 1.9, .2, .32, -L / 2 - 1.0, -L / 2 + .1, 'deck', TEAK, '')


def outboard(x, y, z):
    bx(x - .17, x + .17, y + .15, y + .75, z - .5, z, 'paint', 0x1d2126, ''); bx(x - .1, x + .1, y - .7, y + .15, z - .35, z - .12, 'metal', 0x3a4046, ''); bx(x - .172, x + .172, y + .55, y + .62, z - .48, z - .04, 'metal', 0xc9ced2, 'tbkf') if LV.now == 2 else None


def sport(lv):
    """A centre-console sport boat of ten metres, a hard top, two big outboards."""
    L, W, H, dr = 10, 1.45, 1.55, .45
    with at(0, -dr): hull(L, W, H, WHITE_T, None, rows=sides(14, 8, 4), deck=('paint', 0xdedbd2)); BAG['paint']['T'] = [1.0 if c == L_(WHITE_T) else t for c, t in zip(BAG['paint']['C'], BAG['paint']['T'])]
    y = H - dr
    if lv:
        bx(-.5, .5, y - .1, y + .95, -.9, .3, 'paint', HULLW, 'b'); face([(-.5, y + .95, .3), (.5, y + .95, .3), (.42, y + 1.6, .02), (-.42, y + 1.6, .02)], 'glass', 0x3a4a52); face([(-.5, y + .95, .3), (.5, y + .95, .3), (.42, y + 1.6, .02), (-.42, y + 1.6, .02)][::-1], 'glass', 0x3a4a52); bx(-.55, .55, y - .1, y + .55, -2.2, -1.5, 'fabric', 0xf2ece0, 'b'); bx(-.55, .55, y + .55, y + 1.0, -2.2, -2.05, 'fabric', 0xf2ece0, 'b')
        [rod((s * .62, y - .1, z0), (s * .75, y + 2.0, z1), .03, 'metal', 0xdfe3e5) for s in (-1, 1) for z0, z1 in ((-1.4, -1.6), (.35, .3))]; bx(-.95, .95, y + 2.0, y + 2.08, -2.1, .75, 'paint', HULLW, '', tint=0); [rod((s * .8, y + 2.05, -1.8), (s * .95, y + 3.5, -2.6), .012, 'metal', 0xeeeeee) for s in (-1, 1)]
        bx(-.8, .8, y - .08, y + .3, 2.0, 3.0, 'fabric', 0xf2ece0, 'b'); bowrail(L, W, H, -L / 2, -dr, .35, frm=.55)
    [outboard(x, y - .35, -L / 2) for x in (-.42, .42)]
WHITE_T = 0xfdfdfb


def runabout(lv):
    """A varnished wooden speedboat of the fifties."""
    L, W, H, dr = 7.2, 1.1, 1.05, .3
    with at(0, -dr): hull(L, W, H, 0x7a3d1f, 0x7a3d1f, rows=sides(14, 8, 4), deck=('wood', 0x9c5428), slot='wood', bottom=0xe8e2d2, sheer=.12)
    y = H - dr
    if lv: [bx(-.8, .8, y - .02, y + .01, z0, z1, 'fabric', 0xd9c6a0, 'b') for z0, z1 in ((-2.6, -1.9), (-.9, .5))]; [bx(-.78, .78, y, y + .3, z - .14, z, 'fabric', 0xe6d8b8, 'b') for z in (-2.6, -.9)]; [face(P, 'glass', 0x9fc0c4) for P in ([(-.8, y, .75), (.8, y, .75), (.7, y + .42, .5), (-.7, y + .42, .5)], [(-.8, y, .75), (.8, y, .75), (.7, y + .42, .5), (-.7, y + .42, .5)][::-1])]; bar((0, y + .02, .8), (0, y + .1, 3.5), .04, .03, 'chrome', 0xe6e8ea); [bar((s * 1.06, y - .1, -3.4), (s * 1.02, y - .06, 1.2), .03, .05, 'chrome', 0xe6e8ea) for s in (-1, 1)]; rod((0, y, -3.4), (0, y + .8, -3.6), .012, 'chrome', 0xe6e8ea)


def sail(lv, up):
    L, W, H, dr = 12, 1.75, 1.6, .5
    with at(0, -dr): hull(L, W, H, HULLW, (0x9b2f3a, NAVY)[up], rows=sides(12, 7, 4), deck=('deck', TEAK), bottom=(NAVY, 0x9b2f3a)[up])
    y = H - dr; W2 = Wall(corners([(0, -2.2, 0), (-1.05, -2.2, .2), (-.7, 2.6, .5), (.7, 2.6, .5), (1.05, -2.2, .2)]), seed=.3); W2.strip(0, W2.len, y, y + .5, 0, 'paint', HULLW, d1=-.1); W2.roof(y + .5, 'paint', HULLW, d=-.1); W2.strip(.4, W2.len - .4, y + .16, y + .36, .02, 'glass', SMOKE, d1=-.03) if lv else None
    rod((0, y, 1.0), (0, 16.2, .8), .085, 'metal', 0xe6e8ea, n=sides(8, 5, 3)); rod((0, 2.5, .9), (0, 2.55, -4.4), .07, 'metal', 0xe6e8ea, n=sides(6, 4, 3))
    if lv: [rod(a, b, .014, 'metal', 0xcfd3d6, n=3) for a, b in (((0, 16, .8), (0, y + .4, 6.2)), ((0, 16, .8), (0, y, -5.8)), ((1.6, y, .6), (0, 15.8, .8)), ((-1.6, y, .6), (0, 15.8, .8)))]; bar((-1.0, 9, .85), (1.0, 9, .85), .05, .05, 'metal', 0xe6e8ea); ball(0, 16.3, .8, .08, 'lamp', WHITE); bowrail(L, W, H, -L / 2, -dr, .6, frm=.05); lathe([(.42, -.02), (.42, .02)], sides(14, 6, 4), 'chrome', 0xe6e8ea, Matrix.Translation((0, y + .75, -3.6)), axis='z') if lv == 2 else None
    if not up: rod((0, 2.78, .7), (0, 2.78, -4.2), .2, 'fabric', 0x2f4f78, n=sides(8, 5, 4)); rod((0, 1.9, 5.9), (0, 15, 1.0), .08, 'fabric', 0xf0ede2, n=sides(6, 4, 3)); return
    n = sides(9, 5, 3)
    for z0, z1, y0, y1, k in ((.72, -4.3, 2.7, 15.6, .5), (5.9, .9, 1.8, 14.2, .85)):
        rows = []
        for i in range(n + 1):
            t = i / n; Y = y0 + (y1 - y0) * t; lead = z0 if z0 < 1 else z0 + (.95 - z0) * t; tail = z1 + (lead - z1) * (t if z0 < 1 else t) if z0 < 1 else z1 - .9 + (lead - z1 + .9) * t; rows.append([(k * math.sin(PI * min(1, q * 1.15)) * (1 - t) ** .6 * 1.1 + .25 * q * (1 - t), Y, lead + (tail - lead) * q) for q in np.linspace(0, 1, sides(7, 4, 3))])
        loft(rows, 'fabric', 0xfaf7ee); loft(rows, 'fabric', 0xfaf7ee, flip=True)


def sail_a(lv): sail(lv, 0)
def sail_b(lv): sail(lv, 1)


def hobie(lv):
    """A beach catamaran drawn up on the sand, its sail in the copy's colour."""
    for s in (-1, 1):
        with at(s * 1.15, .05): hull(5.2, .24, .55, 0xf4f2ea, None, rows=sides(10, 5, 3), bottom=0xf4f2ea)
    bx(-1.1, 1.1, .58, .63, -1.3, 1.0, 'fabric', 0x2a3138, ''); rod((0, .6, .7), (0, 8.4, .4), .045, 'metal', 0xdfe3e5); n = 6
    for i in range(n):
        a, b = i / n, (i + 1) / n; f = lambda t, q: (.35 * math.sin(PI * q) * (1 - t) + .05, 1.4 + 6.8 * t, .65 - .25 * t - 2.6 * q * (1 - t) ** .8); k = np.linspace(0, 1, sides(5, 3, 2)); R = [[f(t, q) for q in k] for t in (a, b)]; loft(R, 'fabric', 0xf7f3ea, tint=1.0 if i % 2 == 0 else 0); loft(R, 'fabric', 0xf7f3ea, flip=True, tint=1.0 if i % 2 == 0 else 0)
    if lv: rod((0, 1.35, .65), (0, 1.35, -2.0), .03, 'metal', 0xdfe3e5); [rod((s * 1.1, .6, -.2), (0, 7.4, .45), .01, 'metal', 0xcfd3d6, n=3) for s in (-1, 1)]


def pier(lv):
    """A finger pier, 21 metres out along -z from the quay, with a berth on each side."""
    L = 21; bx(-1.1, 1.1, .75, .95, -L, .3, 'deck', 0xa98a68, 'bf'); bx(-1.2, 1.2, .62, .8, -L - .1, .3, 'wood', 0x7d6248, 'b' if lv < 2 else '')
    for i in range(5):
        z = -1.2 - i * 4.8
        for s in (-1, 1): cyl(s * 1.25, z, -2, 1.9, .16, 'wood', 0x8a7358, n=sides(9, 6, 4)); (cyl(s * 1.25, z, 1.9, 2.06, .19, 'plaster', TRIM, .05, n=sides(9, 6, 4), bottom=True), cyl(s * 1.25, z, -.2, .25, .17, 'wood', 0x3d3a2c, n=sides(9, 6, 4), top=False)) if lv else None
        if lv and i % 2 == 0: bx(-1.05, -.8, .95, 1.75, z - 2.4, z - 2.15, 'paint', HULLW, 'b'); bx(-1.06, -.79, 1.55, 1.68, z - 2.41, z - 2.14, 'lamp', 0xbfe9ff, 'tb'); bx(.5, 1.05, .95, 1.4, z - 2.6, z - 1.7, 'paint', HULLW, 'b')
        if lv == 2: [bx(s * .98 - .04, s * .98 + .04, .95, 1.03, z + 1.6, z + 2.0, 'metal', 0xb9bec2, 'b') for s in (-1, 1)]; [cyl(s * 1.33, z - 2.4, .1, .75, .12, 'rubber', 0xe9e6da, n=7) for s in (-1, 1)]


def person_simple(x, y, z, shirt=0xe5675a, skin=0x9a6a48, sit=False, ry=0):
    with at(x, y, z, ry):
        h = .45 if sit else .85
        for s in (-1, 1): (rod((s * .1, h, 0), (s * .16, h - .05, .42), .08, 'skin', skin), rod((s * .16, h - .05, .42), (s * .16, .1, .45), .06, 'skin', skin)) if sit else rod((s * .1, 0, 0), (s * .09, h, 0), .08, 'skin', skin); rod((s * .22, h + .5, 0), (s * .26, h + .12, .24), .05, 'skin', skin)
        cyl(0, 0, h - .06, h + .58, .15, 'fabric', shirt, .19, n=sides(8, 5, 4)); ball(0, h + .82, .01, .125, 'skin', skin, 1.2); ball(0, h + .87, -.03, .135, 'rubber', 0x2a1a14, 1.1, y0=-.2)


def jet(lv):
    """A jet ski with its rider, throwing spray."""
    with at(0, -.12): hull(3.1, .52, .75, 0xf2f3f0, 0xff6a3a, rows=sides(9, 6, 4), deck=('paint', 0x2a3138), bottom=0xe8e8e4)
    bx(-.17, .17, .55, .9, -1.0, .2, 'fabric', 0x22282e, 'b'); bar((0, .7, .75), (0, 1.15, .4), .16, .12, 'paint', 0xff6a3a); rod((-.38, 1.15, .4), (.38, 1.15, .4), .03, 'rubber', 0x22282e); person_simple(0, .46, -.35, 0xffc23a, sit=True)
    for s in (-1, 1): R = [[(s * (.35 + .09 * i), .02 + .5 * math.sin(PI * min(1, i / 9)) * q, -.6 - i * 1.1 - .3 * q) for q in (0, .5, 1)] for i in range(11)]; loft(R, 'fabric', 0xeef6f6); loft(R, 'fabric', 0xeef6f6, flip=True)


# ------------------------------------------------------------------------------------------------ the sand

def stilts(c1, c2, y=2.1, half=(2.6, 2.4), ramp=True, rail=0xf6f3ec):
    """The platform under a lifeguard tower, with a ramp down behind."""
    a, b = half
    for sx in (-1, 1):
        for sz in (-1, 1): bar((sx * a * .92, 0, sz * b * .92), (sx * a * .8, y - .1, sz * b * .8), .16, .16, 'wood', c1, up=(1, 0, 0))
        if LV.now: bar((sx * a * .9, .5, -b * .9), (sx * a * .82, y - .3, b * .8), .07, .1, 'wood', c1, up=(1, 0, 0)); bar((sx * a * .9, .5, b * .9), (sx * a * .82, y - .3, -b * .8), .07, .1, 'wood', c1, up=(1, 0, 0))
    bx(-a, a, y - .16, y, -b, b, 'deck', 0xc9a878, 'b' if LV.now == 0 else ''); bx(-a - .05, a + .05, y - .26, y - .08, b - .02, b + .06, 'wood', c2, ''); bx(-a - .05, a + .05, y - .26, y - .08, -b - .06, -b + .02, 'wood', c2, ''); [bx(s * a - .05, s * a + .05, y - .26, y - .08, -b, b, 'wood', c2, '') for s in (-1, 1)]
    if not LV.now: return
    R = Wall([(-.9, -b), (-a, -b), (-a, b), (a, b), (a, -b), (.9, -b)], False)
    for k in (.98, .55): R.band(0, R.len, y + k - .05, y + k + .03, -.06, 0, 'wood', rail, 'otib' if LV.now == 2 else 'o')
    R.posts(0, R.len, y, y + 1.0, -.03, .04, 1.3, 'wood', rail)
    L = 5.6; P = [(-.8, y, -b), (.8, y, -b), (.8, .05, -b - L), (-.8, .05, -b - L)]; face(P, 'deck', 0xc9a878); face([np.array(p) - (0, .12, 0) for p in P][::-1], 'wood', c1)
    for s in (-1, 1): bar((s * .84, y - .08, -b), (s * .84, .02, -b - L), .08, .2, 'wood', c2); bar((s * .84, y + .95, -b), (s * .84, .95, -b - L), .06, .08, 'wood', rail); [bar((s * .84, y * (1 - t), -b - L * t), (s * .84, y * (1 - t) + .95, -b - L * t), .06, .06, 'wood', rail, up=(1, 0, 0)) for t in (.02, .33, .66, .98)]


def ringbuoy(x, y, z):
    if LV.now == 2: lathe([(.24, -.05), (.30, -.08), (.38, 0), (.30, .08), (.24, .05)], 14, 'paint', 0xf0662a, Matrix.Translation((x, y, z)), axis='z')


def guard_a(lv):
    """Pink and yellow, round corners, a stack of discs for a roof."""
    stilts(0xf7f3ea, 0x2fb4bc); y = 2.1; W = Wall(rect(3.7, 3.4, (.9,) * 4, z=1.5), seed=.2); F = W.find(0, 1.5); W.storey(y, y + 2.5, [Win(F - 1.2, F + 1.2, .95, 2.05, n=3), Win(W.find(0, -1.9) - .5, W.find(0, -1.9) + .5, .02, 2.05, 'door', n=1)] + [Win(W.find(s * 1.85, -.2) - .7, W.find(s * 1.85, -.2) + .7, .95, 2.05, n=1) for s in (-1, 1)], 0xf58ba6, 'wood', 0)
    for k, c in enumerate((0xffd84d, 0x2fb4bc, 0xf58ba6, 0xffd84d)): D = Wall(rect(5.0 - k * 1.05, 4.7 - k * 1.0, (1.6 - k * .3,) * 4, z=2.15 - k * .5)); D.band(*D.all, y + 2.5 + k * .24, y + 2.74 + k * .24, 0, .01, 'paint', c, 'o'); D.roof(y + 2.74 + k * .24, 'paint', c); D.roof(y + 2.5 + k * .24, 'paint', c, up=False) if k == 0 else None
    if lv: W.band(*W.all, y + .1, y + .4, 0, .05, 'wood', 0xffd84d, 'otb'); W.band(*W.all, y + .5, y + .6, 0, .05, 'wood', 0x2fb4bc, 'otb'); W.neon(*W.all, y + 2.46, .06, PINK); rod((0, y + 3.4, -.2), (0, y + 6, -.2), .04, 'metal', 0xe8eaea); flag(0, y + 3.4, -.2, 2.2, 0xf0662a); ringbuoy(-1.55, y + 1.45, 1.6)


def guard_b(lv):
    """A stubby lighthouse in red and white hoops."""
    stilts(0xf7f3ea, 0xd23f3f, half=(2.5, 2.5)); y = 2.1; n = sides(20, 10, 6)
    for k in range(5): a, b = 1.85 - k * .09, 1.85 - (k + 1) * .09; cyl(0, 0, y + k * .62, y + (k + 1) * .62, a, 'wood', (0xd23f3f, 0xf7f3ea)[k % 2], b, n=n, top=False)
    cyl(0, 0, y + 3.1, y + 3.25, 2.1, 'wood', 0xf7f3ea, n=n, bottom=True); cyl(0, 0, y + 3.25, y + 4.35, 1.1, 'lamp' if lv else 'paint', 0xffe3b0, n=n, top=False); cyl(0, 0, y + 4.35, y + 5.3, 1.45, 'paint', 0xd23f3f, .1, n=n, bottom=True)
    if lv: [bx(math.sin(a) * 1.12 - .05, math.sin(a) * 1.12 + .05, y + 3.25, y + 4.35, math.cos(a) * 1.12 - .05, math.cos(a) * 1.12 + .05, 'wood', 0xf7f3ea, 'tb') for a in np.arange(8) * TAU / 8]; D = Wall([(math.sin(a) * -1.98, -math.cos(a) * 1.98) for a in np.arange(n) * TAU / n]); D.rail(*D.all, y + 3.25, 0, 'pipe', 0xf7f3ea, .8); [bx(-.62, .62, y + 1.0, y + 1.9, 1.66, 1.8, 'room', 0x10181c, 'lrtbk'), bx(-.72, .72, y + .92, y + 1.0, 1.6, 1.88, 'wood', 0xf7f3ea, 'k'), bx(-.72, .72, y + 1.9, y + 1.98, 1.6, 1.88, 'wood', 0xf7f3ea, 'k'), bx(-.72, -.62, y + 1, y + 1.9, 1.6, 1.88, 'wood', 0xf7f3ea, 'k'), bx(.62, .72, y + 1, y + 1.9, 1.6, 1.88, 'wood', 0xf7f3ea, 'k'), bx(-.45, .45, y, y + 2, -1.84, -1.7, 'wood', 0x2f6fb0, 'f')]; ball(0, y + 5.35, 0, .14, 'neon', RED); ringbuoy(1.1, y + 1.4, 1.55)


def guard_c(lv):
    """A gabled hut painted in chevrons."""
    stilts(0x8d6cc9, 0xff9a3c); y = 2.1; w, d = 3.8, 3.4; W = Wall(rect(w, d, z=1.6), seed=.4); F = W.find(0, 1.6); W.storey(y, y + 2.2, [Win(F - 1.1, F + 1.1, .9, 1.9, n=2), Win(W.find(0, -1.8) - .5, W.find(0, -1.8) + .5, .02, 2.0, 'door', n=1)] + [Win(W.find(s * 1.9, -.1) - .7, W.find(s * 1.9, -.1) + .7, .9, 1.9, n=1) for s in (-1, 1)], 0x8d6cc9, 'wood', 0); T = y + 2.2; r = 1.7
    for z, s in ((1.6, 1), (-1.8, -1)): P = [(-1.9, T, z), (1.9, T, z), (0, T + r * .92, z)]; face(P if s > 0 else P[::-1], 'wood', 0xff9a3c)
    for s in (-1, 1): a, b = np.array((s * 2.55, T - .55, 0)), np.array((0, T + r, 0)); P = [a + (0, 0, 2.3), a + (0, 0, -2.5), b + (0, 0, -2.5), b + (0, 0, 2.3)]; P = P if s > 0 else P[::-1]; face(P, 'wood', 0x3fc1b0); face([p - (0, .12, 0) for p in P][::-1], 'wood', 0xf7f3ea); bar(a + (0, -.05, 2.3), b + (0, -.05, 2.3), .08, .2, 'wood', 0xf7f3ea); bar(a + (0, -.05, -2.5), b + (0, -.05, -2.5), .08, .2, 'wood', 0xf7f3ea)
    if lv: [zigzag(-1.85, 1.85, y + .08 + k * .24, .34, 1.6, 8, c, 'wood', .02) for k, c in enumerate((0xff9a3c, 0xf7f3ea, 0x3fc1b0))]; bar((-1.9, T + .02, 1.64), (1.9, T + .02, 1.64), .05, .05, 'neon', AMBER); ringbuoy(-1.5, y + 1.5, 1.68); flag(0, T + r - .1, -2.2, 2.4, 0xffd84d)


def guard_d(lv):
    """A flying saucer with fins, green and gold."""
    stilts(0xf7f3ea, 0x3f9e5a, half=(2.6, 2.6)); y = 2.1; n = sides(22, 11, 7); cyl(0, 0, y, y + .95, 1.7, 'paint', 0x7fd08a, 2.0, n=n, top=False); W = Wall([(-math.sin(TAU * i / n) * 2.0, -math.cos(TAU * i / n) * 2.0) for i in range(n)], seed=.6); W.strip(0, W.len, y + .95, y + 1.95, 0, 'room', 0x10181c, (0, 0, 8, 1), seed=.6, d1=.12); W.posts(0, W.len, y + .95, y + 1.95, .08, .04, 1.55, 'paint', 0xffd84d) if lv else None
    cyl(0, 0, y + 1.95, y + 2.2, 2.2, 'paint', 0xffd84d, 3.1, n=n, bottom=True, top=False); cyl(0, 0, y + 2.2, y + 2.75, 3.1, 'paint', 0x3f9e5a, 1.5, n=n); cyl(0, 0, y + 2.75, y + 3.5, 1.1, 'paint', 0xffd84d, .3, n=n)
    if lv: W2 = Wall([(-math.sin(TAU * i / n) * 3.06, -math.cos(TAU * i / n) * 3.06) for i in range(n)]); W2.neon(*W2.all, y + 2.2, .02, MINT); [face(P, 'paint', 0xf0662a) for a in (0, TAU / 3, 2 * TAU / 3) for P in ([(math.sin(a) * 1.0, y + 2.7, math.cos(a) * 1.0), (math.sin(a) * 2.6, y + 2.4, math.cos(a) * 2.6), (math.sin(a) * 1.9, y + 3.9, math.cos(a) * 1.9)], [(math.sin(a) * 1.9, y + 3.9, math.cos(a) * 1.9), (math.sin(a) * 2.6, y + 2.4, math.cos(a) * 2.6), (math.sin(a) * 1.0, y + 2.7, math.cos(a) * 1.0)])]; rod((0, y + 3.4, 0), (0, y + 5.4, 0), .04, 'metal', 0xe8eaea); ball(0, y + 5.4, 0, .14, 'neon', MINT); bx(-.45, .45, y, y + 1.95, -2.1, -1.7, 'paint', 0xf0662a, 'fb')


def guard_e(lv):
    """A box under one tilted wing of a roof, teal and coral."""
    stilts(0x2a6f86, 0xf08a72); y = 2.1; w, d = 3.6, 3.2; W = Wall(rect(w, d, z=1.5), seed=.8); F = W.find(0, 1.5); W.storey(y, y + 2.4, [Win(F - 1.4, F + 1.4, .9, 2.1, n=3), Win(W.find(-.7, -1.7) - .5, W.find(-.7, -1.7) + .5, .02, 2.05, 'door', n=1)] + [Win(W.find(s * 1.8, .2) - .8, W.find(s * 1.8, .2) + .8, .9, 2.1, n=1) for s in (-1, 1)], 0x35b0b8, 'wood', 0)
    P = [(-2.9, y + 2.75, 2.9), (2.9, y + 3.5, 2.9), (2.9, y + 3.2, -2.4), (-2.9, y + 2.45, -2.4)]; face(P, 'wood', 0xf08a72); face([np.array(p) - (0, .16, 0) for p in P][::-1], 'wood', 0xf7f3ea)
    for i in range(4): a, b = np.array(P[i]), np.array(P[(i + 1) % 4]); q = [a - (0, .16, 0), b - (0, .16, 0), b, a]; face(q, 'wood', 0xf7f3ea)
    if lv: [bar((x, y + 2.3, z), (x, y + 2.95 + x * .13, z), .1, .1, 'wood', 0xf7f3ea, up=(1, 0, 0)) for x in (-1.6, 1.6) for z in (-1.5, 1.3)]; bar((-2.9, y + 2.66, 2.93), (2.9, y + 3.41, 2.93), .05, .05, 'neon', CYAN); [bx(-1.8 + i * .6, -1.5 + i * .6, y + .1, y + .8, 1.5, 1.54, 'wood', 0xf08a72 if i % 2 else 0xffd84d, 'k') for i in range(6)]; ringbuoy(1.55, y + 1.5, 1.56); flag(-1.5, y + 2.6, -1.4, 2.8, 0xd23f3f)


def lounger_at(x, z, back=.55, tint=1.0):
    with at(x, 0, z):
        bx(-.32, .32, .26, .34, -.45, 1.0, 'wood', 0xd9c4a0, ''); bx(-.29, .29, .34, .42, -.45, .98, 'fabric', 0xf6f2ea, 'b', tint=tint); P = [(-.29, .34, -.45), (.29, .34, -.45), (.29, .34 + back, -1.0), (-.29, .34 + back, -1.0)]; face(P, 'fabric', 0xf6f2ea, tint=tint); face([np.array(p) - (0, .07, .02) for p in P][::-1], 'wood', 0xd9c4a0)
        if LV.now == 2: [bx(sx * .28 - .025, sx * .28 + .025, 0, .27, z - .025, z + .025, 'wood', 0xb99a70, 'tb') for sx in (-1, 1) for z in (-.4, .9)]; bx(-.2, .2, .37 + back, .5 + back, -1.05, -.92, 'fabric', 0xf6f2ea, '')


def parasol(x, z, r=1.5, y=2.25, n=None, tint=1.0, lean=0.0):
    n = n or sides(12, 8, 6)
    with at(x, 0, z, rz=lean):
        rod((0, -.2, 0), (0, y + .42, 0), .028, 'wood', 0xe9dcc0); R = [(math.sin(TAU * i / n), math.cos(TAU * i / n)) for i in range(n + 1)]
        for i in range(n):
            (a, b), (c, d) = R[i], R[i + 1]; t = tint if i % 2 == 0 else 0; m = .55; P = [(a * r, y, b * r), (c * r, y, d * r), (c * r * m, y + .30, d * r * m), (a * r * m, y + .30, b * r * m)]; T = [P[3], P[2], (0, y + .42, 0)]
            for F_ in (P, T): face(F_, 'fabric', 0xf8f4ec, tint=t); face(F_[::-1], 'fabric', 0xf8f4ec, tint=t)
            if LV.now == 2: V = [(a * r, y - .16, b * r), (c * r, y - .16, d * r), (c * r, y, d * r), (a * r, y, b * r)]; face(V, 'fabric', 0xf8f4ec, tint=t); face(V[::-1], 'fabric', 0xf8f4ec, tint=t); rod((0, y - .25, 0), (a * r * .8, y + .12, b * r * .8), .008, 'metal', 0xb9bec2, n=3)


def beach_set(lv):
    """A parasol and two loungers of a beach club."""
    parasol(0, -.1); lounger_at(-.95, 0); lounger_at(.95, 0)
    if lv: cyl(0, -.1, .38, .42, .24, 'wood', 0xe9dcc0, bottom=True); (cyl(.1, -.05, .42, .56, .035, 'glass', 0xf0a040, n=6), bx(1.35, 1.6, 0, .28, -.7, -.35, 'fabric', 0xe0a030, 'b')) if lv == 2 else None


def lounger(lv): lounger_at(0, 0)


def towel(lv):
    """A towel on the sand with a bag and a cooler."""
    n = sides(6, 2, 1); R = [[(-.5 + 1.0 * i / 4, .05 + .02 * math.sin(i * 2 + j), -.95 + 1.9 * j / n) for i in range(5 if lv else 2)][:: 1] for j in range(n + 1)]; loft(R, 'fabric', 0xf6f2ea, lambda: 0) if False else None
    for k in range(5 if lv else 1): a, b = -.95 + 1.9 * k / (5 if lv else 1), -.95 + 1.9 * (k + 1) / (5 if lv else 1); face([(-.5, .05, b), (.5, .05, b), (.5, .05, a), (-.5, .05, a)], 'fabric', 0xf6f2ea, UP, tint=1.0 if k % 2 == 0 else .25)
    if lv: bx(.7, 1.15, 0, .34, -.9, -.6, 'paint', 0x2f6fb0, 'b'); bx(.68, 1.17, .34, .42, -.92, -.58, 'paint', HULLW, 'b'); bx(.7, 1.0, 0, .3, -.3, -.12, 'fabric', 0xe0a030, 'b')


def cabana(lv):
    """A bed under a white frame with curtains."""
    bx(-1.5, 1.5, 0, .14, -1.5, 1.5, 'deck', 0xb08a60, 'b'); bx(-1.55, 1.55, 2.6, 2.74, -1.55, 1.55, 'fabric', 0xf8f4ec, '', tint=1.0)
    for a in (-1.42, 1.42):
        for b in (-1.42, 1.42):
            bx(a - .05, a + .05, .14, 2.6, b - .05, b + .05, 'wood', HULLW, 'tb')
            if lv: s = -1 if a > 0 else 1; P = [[(a + s * (.06 + .1 * q), .2 + 2.38 * t, b * .95 + .07 * math.sin(q * 5)) for q in (0, 1, 2, 3, 4)] for t in (0, .35, 1)]; loft(P, 'fabric', 0xf8f4ec); loft(P, 'fabric', 0xf8f4ec, flip=True)
    bx(-1.1, 1.1, .14, .5, -1.1, 1.1, 'fabric', 0xf4eee2, 'b'); [bx(x - .4, x + .4, .5, .72, -1.05, -.75, 'fabric', 0xf8f4ec, 'b', tint=1.0) for x in (-.55, .55)] if lv else None


def volley(lv):
    """A court with tape on the sand and a net."""
    for x0, x1, z0, z1 in ((-4.05, 4.05, 7.95, 8.0), (-4.05, 4.05, -8.0, -7.95), (-4.05, -4.0, -8, 8), (4.0, 4.05, -8, 8)): bx(x0, x1, .02, .05, z0, z1, 'fabric', 0x2f6fb0, 'b')
    for s in (-1, 1): cyl(s * 4.9, 0, 0, 2.65, .09, 'fabric', 0xffd23a, n=sides(8, 5, 4)); (rod((s * 4.9, 2.5, 0), (s * 6.6, 0, 0), .012, 'fabric', 0xf0f0ea, n=3) if lv else None)
    for y0, y1 in ((2.36, 2.43), (1.42, 1.47)): bx(-4.9, 4.9, y0, y1, -.012, .012, 'fabric', 0xf6f4ec, '')
    if lv: k = .1 if lv == 2 else .45; [bx(x - .006, x + .006, 1.47, 2.36, -.004, .004, 'fabric', 0x3a3f42, 'tblr') for x in np.arange(-4.85, 4.9, k)]; [bx(-4.9, 4.9, y - .006, y + .006, -.004, .004, 'fabric', 0x3a3f42, 'tblr') for y in np.arange(1.55, 2.36, k)]


def boards(lv):
    """Surfboards on a rack, for hire."""
    for x in (-1.8, 0, 1.8): bx(x - .05, x + .05, 0, 1.3, -.05, .05, 'wood', 0x8a6240, ''); bx(x - .05, x + .05, 0, .08, -.5, .5, 'wood', 0x8a6240, '')
    bx(-2, 2, 1.1, 1.18, -.12, .12, 'wood', 0x8a6240, ''); C = (0xf4f0e4, 0x35b0b8, 0xffc23a, 0xf4f0e4, 0xe5675a, 0x8d6cc9, 0xf4f0e4)
    for i in range(7):
        n = sides(16, 9, 6); P = [(math.sin(TAU * k / n) * .27, 1.25 - math.cos(TAU * k / n) * 1.2) for k in range(n)]; x = -1.75 + i * .58
        with at(x, 0, .2, rx=-.13): Part_fan([(a, b, .03) for a, b in P], 'paint', C[i], (0, 0, 1)); Part_fan([(a, b, -.03) for a, b in P][::-1], 'paint', C[i], (0, 0, -1)); [face([(*P[k], -.03), (*P[(k + 1) % n], -.03), (*P[(k + 1) % n], .03), (*P[k], .03)], 'paint', C[i]) for k in range(n)]; bx(-.02, .02, .1, 2.4, .03, .036, 'paint', C[(i + 2) % 7], 'k'); bx(-.26, .26, 1.0, 1.12, .03, .036, 'paint', C[(i + 4) % 7], 'k')


def kiosk(lv):
    """A round bar on the promenade with a striped roof."""
    n = sides(18, 9, 6); cyl(0, 0, 0, .15, 4.6, 'deck', 0xb08a60, n=n); W = Wall([(-math.sin(TAU * i / n) * 2.0, -math.cos(TAU * i / n) * 2.0) for i in range(n)], seed=.5); W.strip(0, W.len, .15, 1.15, 0, 'wood', 0xf6f3ec, tint=1.0); W.band(0, W.len, 1.15, 1.23, -.4, .25, 'wood', 0xd9b888, 'otb'); cyl(0, 0, .15, 2.9, .7, 'wood', 0xf6f3ec, n=n, top=False)
    for i in range(n): a, b = TAU * i / n, TAU * (i + 1) / n; [face(P, 'fabric', 0xf8f4ec, tint=1.0 if i % 2 else 0) for P in ([(math.sin(a) * 3.2, 2.7, math.cos(a) * 3.2), (math.sin(b) * 3.2, 2.7, math.cos(b) * 3.2), (0, 4.1, 0)], [(0, 4.1, 0), (math.sin(b) * 3.2, 2.7, math.cos(b) * 3.2), (math.sin(a) * 3.2, 2.7, math.cos(a) * 3.2)], [(math.sin(a) * 3.2, 2.4, math.cos(a) * 3.2), (math.sin(b) * 3.2, 2.4, math.cos(b) * 3.2), (math.sin(b) * 3.2, 2.7, math.cos(b) * 3.2), (math.sin(a) * 3.2, 2.7, math.cos(a) * 3.2)])]
    if lv: [rod((math.sin(a) * 2.9, .15, math.cos(a) * 2.9), (math.sin(a) * 2.9, 2.8, math.cos(a) * 2.9), .05, 'wood', 0xd9b888) for a in np.arange(6) * TAU / 6 + .3]; W2 = Wall([(-math.sin(TAU * i / n) * 3.22, -math.cos(TAU * i / n) * 3.22) for i in range(n)]); W2.neon(*W2.all, 2.72, .0, PINK); cyl(0, 0, 2.5, 2.62, .9, 'lamp', 0xffd9a0, n=n, bottom=True); [cyl(math.sin(a) * .55, math.cos(a) * .55, 1.3, 1.62, .05, 'glass', q, n=6) for a, q in zip(np.arange(8) * TAU / 8, (0x3f8f5a, 0xb9702f, 0x9fd0dc, 0xc7404a) * 2)] if lv == 2 else None
    if lv == 2: [(cyl(math.sin(a) * 2.75, math.cos(a) * 2.75, .15, .85, .04, 'metal', 0xb9bec2, n=6), cyl(math.sin(a) * 2.75, math.cos(a) * 2.75, .85, .93, .19, 'fabric', 0xf6f3ec, n=10, tint=1.0)) for a in np.arange(9) * TAU / 9]


def boardwalk(lv):
    """Four metres of the crossing through the dunes: planks between rope rails, running along z."""
    bx(-1.15, 1.15, .22, .32, -2, 2, 'deck', 0xb39470, 'kf' if lv else 'bkf')
    for s in (-1, 1):
        bx(s * 1.1 - .05, s * 1.1 + .05, .1, .28, -2, 2, 'wood', 0x8a7358, 'kfb')
        for z in (-1, 1): bx(s * 1.12 - .06, s * 1.12 + .06, 0, 1.15, z - .06, z + .06, 'wood', 0x9a8466, 'b')
        if lv: P = [(s * 1.12, 1.02 - (.16 if abs(z) in (0, 2) else 0), z) for z in (-2, -1, 0, 1, 2)]; [rod(a, b, .025, 'fabric', 0xd9caa4, n=sides(5, 3, 3)) for a, b in zip(P, P[1:])]


def gym(lv):
    """Bars and benches to train on, by the promenade."""
    C = 0x2f8fa6
    for i, x in enumerate((-4, -1.2, 1.6)): [cyl(x + k, 0, 0, 2.7 - .35 * i, .06, 'metal', C, n=sides(8, 5, 4)) for k in (0, 2.2)]; rod((x, 2.62 - .35 * i, 0), (x + 2.2, 2.62 - .35 * i, 0), .025, 'chrome', 0xd8dcdf)
    for z in (0, -3): [cyl(x, z, 0, 2.6, .06, 'metal', 0xf0a23c, n=sides(8, 5, 4)) for x in (4.6, 6.0)]
    for x in (4.6, 6.0): rod((x, 2.56, 0), (x, 2.56, -3), .04, 'metal', 0xf0a23c)
    [rod((4.6, 2.56, -.3 - i * .4), (6.0, 2.56, -.3 - i * .4), .02, 'chrome', 0xd8dcdf) for i in range(7)] if lv else None
    [(bx(x - .25, x + .25, .4, .5, -3.4, -2.0, 'rubber', 0x2a3138, ''), bx(x - .05, x + .05, 0, .4, -3.2, -3.1, 'metal', C, ''), bx(x - .05, x + .05, 0, .4, -2.3, -2.2, 'metal', C, '')) for x in (-3, -.6)]


def shower(lv):
    """Where the sand is washed off."""
    cyl(0, 0, 0, .06, .9, 'concrete', 0xc9c0b0, n=sides(14, 8, 6)); bx(-.14, .14, .06, 2.3, -.14, .14, 'stone', 0x35b0b8, 'b'); [(rod((s * .1, 2.1, 0), (s * .42, 2.16, 0), .03, 'chrome', 0xd8dcdf), cyl(s * .42, 0, 2.08, 2.14, .09, 'chrome', 0xd8dcdf, n=8, bottom=True)) for s in (-1, 1)] if lv else None


def torch(lv):
    rod((0, 0, 0), (0, 1.9, 0), .035, 'wood', 0x8a6240); cyl(0, 0, 1.85, 2.05, .06, 'metal', 0x3a3430, .11, n=7); ball(0, 2.2, 0, .11, 'neon', AMBER, 1.9, n=6, m=4)


# ------------------------------------------------------------------------------------------------ pools, gates, fountains

def pool(plan, y=.22, depth=.10, slot=0x37c3cf):
    W = Wall(plan); W.band(*W.all, y - .02, y + .13, -.42, 0, 'stone', 0xf2ebdf, 'oti'); W.roof(y + .06, 'pool', slot, d=-.42); return W


def shade(x, z, w=5, d=4, y=.22):
    """A pergola of white beams."""
    for a in (-w / 2, w / 2):
        for b in (-d / 2, d / 2): bx(x + a - .1, x + a + .1, y, y + 2.7, z + b - .1, z + b + .1, 'plaster', TRIM, 'tb')
    [bx(x - w / 2 - .3, x + w / 2 + .3, y + 2.7, y + 2.88, z + b - .07, z + b + .07, 'plaster', TRIM, '') for b in (-d / 2, d / 2)]; k = sides(11, 6, 3); [bx(x - w / 2 + w * i / k - .04, x - w / 2 + w * i / k + .04, y + 2.88, y + 3.02, z - d / 2 - .4, z + d / 2 + .4, 'plaster', TRIM, '') for i in range(k + 1)]


def pooldeck_a(lv):
    """A curved pool with a bar at the end. Reaches from z = -10 to 10."""
    bx(-29, 29, 0, .22, -10, 10, 'stone', 0xe6dac8, 'b'); n = {2: 44, 1: 22, 0: 12}[lv]; P = []
    for i in range(n): a = TAU * i / n; r = 1 + .16 * math.cos(2 * a + .5) + .10 * math.cos(3 * a); P.append((-math.sin(a) * 15 * r - 2, -math.cos(a) * 4.6 * r))
    pool(P)
    if lv: K = Wall([(24 - math.sin(TAU * i / 12) * 2.6, -math.cos(TAU * i / 12) * 2.6) for i in range(12)]); K.strip(0, K.len, .22, 1.3, 0, 'stone', 0x35b0b8); K.band(0, K.len, 1.3, 1.4, -.5, .25, 'wood', 0xc79c68, 'otb'); [column(24 + a, b, .22, 3.0, .08) for a in (-1.9, 1.9) for b in (-1.9, 1.9)]; cyl(24, 0, 3.0, 3.25, 3.9, 'plaster', TRIM, bottom=True, n=sides(24, 12, 6)); cyl(24, 0, 3.08, 3.16, 3.93, 'neon', CYAN, n=sides(24, 12, 6), top=False); [bx(x - 1.0, x + 1.0, .22, .75, 9.0, 9.7, 'plaster', TRIM, 'b') for x in (-24, -14, -4, 6, 16)]


def pooldeck_b(lv):
    """A long straight pool, a round one beside it and pergolas."""
    bx(-29, 29, 0, .22, -10, 10, 'stone', 0xdccfbd, 'b'); pool(rect(34, 7.5, (1.2,) * 4, x=-5, z=3.75)); pool([(20 - math.sin(TAU * i / 20) * 4, -math.cos(TAU * i / 20) * 4) for i in range(20)], slot=0x5fd8dc); [shade(x, -8, 5, 3) for x in (-24, -10, 4, 18)] if lv else None
    if lv: [bx(-22 + 34 * t - .5, -22 + 34 * t + .5, .1, .3, 3.4, 3.7, 'lamp', 0xbfefff, 'b') for t in (.2, .5, .8)] if False else None


def gatehouse(lv):
    """The guard's booth at a resort's drive, with a barrier."""
    W = Wall(rect(3.0, 3.6, (.8,) * 4, z=1.8), seed=.3); W.storey(0, 2.7, [Win(.5, W.len - .5, 1.0, 2.2, n=7, rows=1, nosill=1)], WALL); D = Wall(rect(5.0, 5.6, (1.6,) * 4, z=2.8)); D.band(*D.all, 2.7, 3.0, 0, .01, 'plaster', TRIM, 'o'); D.roof(3.0, 'plaster', TRIM); D.roof(2.7, 'plaster', TRIM, up=False); D.neon(*D.all, 2.78, .01, PINK)
    if lv: bx(2.2, 2.6, 0, 1.1, 1.0, 1.4, 'paint', 0xe5b03a, 'b'); bar((2.4, 1.0, 1.2), (6.8, 1.0, 1.2), .08, .12, 'paint', HULLW); [bar((2.9 + i * .9, 1.0, 1.2), (3.3 + i * .9, 1.0, 1.2), .085, .125, 'paint', 0xd23f3f) for i in range(5)]


def gatewall(lv):
    """A curved garden wall with a sun on it: the name of the place stands on the building."""
    k = sides(16, 8, 4); P = [(-6 + 12 * i / k, -1.6 * math.sin(PI * i / k) + .5) for i in range(k + 1)]; W = Wall(P, False); W.band(0, W.len, 0, 1.7, -.4, 0, 'plaster', WALL, 'oie', tint=1.0); W.band(0, W.len, 1.7, 1.84, -.5, .1, 'plaster', TRIM, 'otibe'); [bx(x - .5, x + .5, 0, 2.5, -.1, .9, 'plaster', TRIM, 'b') for x in (-6.2, 6.2)]; [ball(x, 2.85, .4, .34, 'lamp', 0xffd9a0) for x in (-6.2, 6.2)]
    if lv: W.neon(0, W.len, 1.62, .01, CYAN); W.band(0, W.len, 0, .35, 0, .08, 'stone', 0xcdbfa9, 'ot')
    with at(0, .45, -1.02): sun(0, 0, 0, .95, 0xd9a640, 13)


def fountain(lv):
    """A round basin with jets and a pair of leaping dolphins."""
    n = sides(28, 14, 8); W = Wall([(-math.sin(TAU * i / n) * 5.2, -math.cos(TAU * i / n) * 5.2) for i in range(n)]); W.band(0, W.len, 0, .55, -.5, 0, 'stone', 0xe6dac8, 'oti'); W.roof(.38, 'pool', 0x37b8c4, d=-.5); cyl(0, 0, .3, 1.0, 1.5, 'stone', 0xe6dac8, 1.1, n=n); W.neon(0, W.len, .5, .0, CYAN)
    lathe([(1.0, .9), (.34, 1.3), (.3, 1.9), (1.9, 2.35), (2.0, 2.5), (1.8, 2.46), (.26, 2.3), (.22, 3.1), (.95, 3.4), (1.0, 3.5), (.12, 3.4), (.1, 4.1), (0, 4.2)], sides(20, 10, 6), 'stone', 0xe6dac8, axis='y')
    if lv: [rod((math.sin(a) * 3.9, .4, math.cos(a) * 3.9), (math.sin(a) * 2.9, 2.3, math.cos(a) * 2.9), .05, 'glass', 0xe4f6f8, n=4) or rod((math.sin(a) * 2.9, 2.3, math.cos(a) * 2.9), (math.sin(a) * 1.5, 1.0, math.cos(a) * 1.5), .07, 'glass', 0xe4f6f8, n=4) for a in np.arange(12) * TAU / 12]


# ------------------------------------------------------------------------------------------------ one of a kind

def pier_big(lv):
    """The fishing pier: 120 metres straight out along -z, with a pavilion at the end."""
    y, L = 3.2, 120; bx(-3, 3, y, y + .35, -L, 0, 'deck', 0xa98a68, 'b' if lv == 0 else 'f'); bx(-9, 9, y, y + .35, -L - 16, -L, 'deck', 0xa98a68, 'b' if lv == 0 else '')
    for z in np.arange(6, L + 16, 12 if lv else 36):
        for s in (-1, 1): X = s * (2.5 if z < L else 7.5); cyl(X, -z, -4, y, .26, 'concrete', 0xb9ae9d, n=sides(9, 6, 4), top=False); (bx(-abs(X), abs(X), y - .4, y, -z - .2, -z + .2, 'wood', 0x7d6248, 't') if s > 0 else None) if lv else None
        if lv and z < L: [(rod((s * 2.8, y + .35, -z), (s * 2.8, y + 4.4, -z), .06, 'metal', 0x2f4a52), ball(s * 2.8, y + 4.6, -z, .24, 'lamp', 0xffd9a0)) for s in (-1, 1)]
    if lv:
        R = Wall([(-2.95, -L), (-2.95, 0)][::-1], False); S = Wall([(2.95, 0), (2.95, -L)][::-1], False); [q.rail(0, L, y + .35, 0, 'pipe', 0xf2efe6, step=3) for q in (R, S)]; E = Wall([(-2.95, -L), (-8.95, -L), (-8.95, -L - 15.95), (8.95, -L - 15.95), (8.95, -L), (2.95, -L)], False); E.rail(0, E.len, y + .35, 0, 'pipe', 0xf2efe6, step=2.5); [bx(s * 3.02 - .03, s * 3.02 + .03, y + .05, y + .13, -L, 0, 'neon', CYAN if s > 0 else PINK, 'tb') for s in (-1, 1)]
    n = sides(20, 10, 8); c = -L - 8; W = Wall([(-math.sin(TAU * i / n) * 4.6, c - math.cos(TAU * i / n) * 4.6) for i in range(n)], seed=.4); W.storey(y + .35, y + 3.4, [Win(.6, W.len - .6, .4, 2.6, n=11, rows=2)], TRIM, tint=0); cyl(0, c, y + 3.4, y + 3.7, 7.0, 'plaster', TRIM, bottom=True, n=n); cyl(0, c, y + 3.7, y + 6.6, 6.2, 'tiles', 0x3f8f8a, .5, n=n); cyl(0, c, y + 3.5, y + 3.6, 7.04, 'neon', PINK, n=n, top=False)
    if lv: ball(0, y + 7.0, c, .5, 'lamp', 0xffe3b0); letters("BAIT & BAR", .8, frame3((0, y + 3.95, c + 6.3)), 0xe5675a, AMBER)


def lighthouse(lv):
    """The lookout at South Pointe: a white tower with a ramp winding round it."""
    H = 24; n = sides(24, 12, 8); cyl(0, 0, 0, .5, 9.5, 'stone', 0xe0d3c0, n=n); r = lambda y: 3.4 - 1.2 * y / H; L = [(0, 4, 0), (4, 8, 1), (8, 12, 0), (12, 16, 1), (16, 20, 0), (20, H, 1)]
    for a, b, k in L: cyl(0, 0, .5 + a, .5 + b, r(a), 'plaster', (0xf4f0e8, 0xe5675a)[k], r(b), n=n, top=False)
    m = {2: 90, 1: 40, 0: 0}[lv]; p = None
    for i in range(m + 1 if m else 0):
        t = i / m; a = t * 23; y = .6 + t * (H - 3); q, w = r(y) - .05, r(y) + 1.6; P = [(math.sin(a) * q, y, math.cos(a) * q), (math.sin(a) * w, y, math.cos(a) * w)]
        if p: up = lambda v, h: (v[0], v[1] + h, v[2]); face([p[0], p[1], P[1], P[0]], 'stone', 0xd8cbb8); face([p[0], P[0], P[1], p[1]], 'plaster', TRIM); face([up(p[1], -.2), up(P[1], -.2), up(P[1], .06), up(p[1], .06)], 'plaster', TRIM); face([up(p[1], .06), up(P[1], .06), up(P[1], 1.0), up(p[1], 1.0)], 'glass', 0xbfd8d6); face([up(P[1], .06), up(p[1], .06), up(p[1], 1.0), up(P[1], 1.0)], 'glass', 0xbfd8d6); face([up(p[1], -.12), up(P[1], -.12), up(P[1], -.05), up(p[1], -.05)], 'neon', CYAN)
        p = P
    y = .5 + H; cyl(0, 0, y, y + .4, 4.2, 'plaster', TRIM, n=n, bottom=True); cyl(0, 0, y + .4, y + 3.2, 1.7, 'lamp' if lv else 'plaster', 0xffe9c0, n=n, top=False); cyl(0, 0, y + 3.2, y + 5.0, 2.5, 'metal', 0x3f8f8a, .1, n=n, bottom=True)
    if lv: D = Wall([(-math.sin(TAU * i / n) * 4.1, -math.cos(TAU * i / n) * 4.1) for i in range(n)]); D.rail(*D.all, y + .4, 0, 'pipe'); D.neon(*D.all, y + .2, .1, PINK); [bx(math.sin(a) * 1.75 - .06, math.sin(a) * 1.75 + .06, y + .4, y + 3.2, math.cos(a) * 1.75 - .06, math.cos(a) * 1.75 + .06, 'plaster', TRIM, 'tb') for a in np.arange(8) * TAU / 8]; rod((0, y + 5, 0), (0, y + 7.4, 0), .05, 'metal', 0xe0e2e4); ball(0, y + 7.4, 0, .14, 'neon', RED)


def pylon(lv):
    """One leg of the gateway over Ocean Drive."""
    for w, h, c, t in ((2.2, 1.2, TRIM, 0), (1.7, 9.6, WALL, 0), (1.25, 11.0, TRIM, 0)): bx(-w / 2, w / 2, 0, h, -w / 2, w / 2, 'plaster', 0xf3b3bd if c == WALL else c, 'b')
    if lv:
        for x in (-.55, -.28, 0, .28, .55): [bx(x - .05, x + .05, 1.5, 9.2, s * .85 - (.0 if s > 0 else .06), s * .85 + (.06 if s > 0 else 0), 'plaster' if x else 'neon', TRIM if x else PINK, '') for s in (-1, 1)]
        [bx(s * .88 - .03, s * .88 + .03, 1.5, 9.2, -.05, .05, 'neon', CYAN, '') for s in (-1, 1)]
        for k in range(3): bx(-.95 + .1 * k, .95 - .1 * k, 9.6 + k * .16, 9.7 + k * .16, -.95 + .1 * k, .95 - .1 * k, 'plaster', TRIM, '')
    ball(0, 11.6, 0, .62, 'lamp', 0xbfefff)


def archsign(lv):
    """The span between the pylons is stretched to fit: 10 m wide here, feet at x = -5 and 5, its middle 10 m up."""
    n = 14; q = None
    for i in range(n + 1):
        t = i / n * 2 - 1; p = np.array((t * 5, 8.8 + 1.4 * (1 - t * t), 0))
        if q is not None: [bar(q + (0, dy, z), p + (0, dy, z), .12, .12, 'metal', 0xe8e6de) for dy in (0, .7) for z in (-.3, .3)]; [bar(q + (0, .35, z), p + (0, .35, z), .05, .05, 'neon', PINK if z > 0 else CYAN) for z in (-.38, .38)]; [bar(q + (0, 0, z), p + (0, .7, z), .06, .06, 'metal', 0xe8e6de) for z in (-.3, .3)]
        q = p


def archname(lv):
    """OCEAN DRIVE, read from both sides."""
    w = width('OCEAN DRIVE', 1.15) + 1.0; bx(-w / 2, w / 2, 7.3, 9.1, -.2, .2, 'paint', 0x23405a, ''); [letters('OCEAN DRIVE', 1.15, frame3((0, 7.62, s * .21), (s, 0, 0)), WHITE, PINK if s > 0 else CYAN) for s in (-1, 1)]
    for s in (-1, 1): [bx(-w / 2, w / 2, y, y + .06, s * .23 - .03, s * .23 + .03, 'neon', CYAN if s > 0 else PINK, '') for y in (7.34, 9.0)]


def garage(lv):
    """Five decks of parking behind a screen of coloured fins."""
    w, d, n, h = 40, 26, 5, 3.0; W = Wall(rect(w, d), seed=.2); C = (0xf08a72, 0xf6c56a, 0x35b0b8, 0xf6f3ec)
    for i in range(n): y = i * h; bx(-w / 2 + .3, w / 2 - .3, y, y + h, -d + .3, -.3, 'concrete', 0x3c3d40, 'tb'); W.band(0, W.len, y + h - .3, y + h + .75, -.25, 0, 'concrete', 0xd2cbc0, 'otb'); ([lamp_disc(x, y + h - .31, -2, .3) for x in np.arange(-17, 18, 5)] if lv else None)
    if lv: R = rnd(5); [bx(x - .06, x + .06, 3.6, n * h + 1.6, .02, .5, 'metal', C[R.randrange(4)], 'b') for x in np.arange(-w / 2 + .4, w / 2 - 6, .9 if lv == 2 else 1.8)]; [bx(-w / 2 + .1 + 8 * i, -w / 2 + .6 + 8 * i, 0, n * h, -.6, -.1, 'concrete', 0xc4bcb0, 'tb') for i in range(6)]; bx(w / 2 - 5.4, w / 2 - .4, 0, n * h + 3.6, -5, .3, 'plaster', WALL, 'b', tint=1.0); bx(w / 2 - 5.0, w / 2 - .8, 3.4, n * h + 2.6, .3, .34, 'room', 0x10181c, 'k'); letters('PARK', 1.5, frame3((w / 2 - 2.9, n * h + 4.0, .1)), 0x35b0b8, CYAN); bx(-6, 2, 2.6, 3.0, 0, .3, 'paint', 0xe0b040, ''); [ac(x, n * h + .1, -10) for x in ()]
    W.roof(n * h, 'concrete', 0x9a948a)


def cinema(lv):
    """A picture house with a tower of fins and a marquee."""
    w, d, h = 24, 32, 10; W = Wall(rect(w, d), seed=.3); F = lambda x: W.find(x, 0); W.storey(0, h, [Win(F(-5), F(5), .1, 3.2, 'door', n=8, rows=2, at=[0, .8], frame=0xb99a50, metal='metal'), Win(F(-10.6), F(-7), .8, 2.9, n=1), Win(F(7), F(10.6), .8, 2.9, n=1)], WALL); W.parapet(h, .8)
    K = Wall(corners([(0, -.5, 0), (-8, -.5, 0), (-8, 2.6, 1.6), (8, 2.6, 1.6), (8, -.5, 0)]), seed=.2); a, b = K.find(-8, -.2), K.find(8, -.2); K.strip(a, b, 3.6, 5.2, 0, 'sign', 0xf4efe0); K.roof(5.2, 'plaster', TRIM); K.roof(3.6, 'lamp' if lv else 'plaster', 0xffd9a0, up=False)
    [bx(-6 + i * 2 - .4, -6 + i * 2 + .4, 5.2, h + 4 + (6 - abs(i - 3) * 2.2), 0, .5 + (3 - abs(i - 3)) * .2, 'plaster', (TRIM, 0xe5675a)[i % 2], 'bk') for i in range(7)]
    if lv: K.neon(a, b, 5.14, .02, PINK, .05); K.neon(a, b, 3.66, .02, CYAN, .05); letters('NIGHT TIDE', .62, frame3((0, 4.45, 2.62)), 0x22262c, None); letters('TONIGHT 8 PM' if False else 'TONIGHT', .4, frame3((0, 3.86, 2.62)), 0xc7303a, None); [bx(-6 + i * 2 - .03, -6 + i * 2 + .03, 5.4, h + 3.6 + (6 - abs(i - 3) * 2.2), .52 + (3 - abs(i - 3)) * .2, .58 + (3 - abs(i - 3)) * .2, 'neon', (PINK, CYAN)[i % 2], 'k') for i in range(7)]; blade(0, h + 1.5, 1.2, 'MIRAGE', 1.35, 0x7a2436, WHITE, AMBER, PINK, out=.05)


def church(lv):
    """A white mission church with a bell gable."""
    w, d, h = 14, 26, 7.5; W = Wall(rect(w, d, z=-1), seed=.4); W.storey(0, h, [Win(W.find(s * w / 2, -5 - 4.6 * i) - .7, W.find(s * w / 2, -5 - 4.6 * i) + .7, 2, 5.4, 'arch', n=2, rows=4, frame=0x5b3a26, ring=0xe8d6b6) for s in (-1, 1) for i in range(5)], TRIM, tint=0)
    for s in (-1, 1): P = [(s * (w / 2 + .5), h, -.6), (s * (w / 2 + .5), h, -27.4), (0, h + 3.6, -27.4), (0, h + 3.6, -.6)]; face(P if s > 0 else P[::-1], 'tiles', ROOFTILE, uv=[(0, 0), (26.8, 0), (26.8, 8.2), (0, 8.2)])
    face([(w / 2, h, -27), (-w / 2, h, -27), (0, h + 3.5, -27)], 'plaster', TRIM); A = Wall([(-w / 2 - .6, 0), (w / 2 + .6, 0)], False, seed=.7); c = w / 2 + .6; A.storey(0, h + 1, [Win(c - 1.5, c + 1.5, .1, 4.2, 'arch', n=2, rows=3, frame=0x5b3a26, ring=0xe8d6b6), Win(c - .8, c + .8, 5.4, 7.0, 'port', ring=0xe8d6b6)], TRIM, tint=0); bx(-w / 2 - .6, w / 2 + .6, 0, h + 1, -1.0, -.02, 'plaster', TRIM, 'bf')
    B = Wall([(-3.4, 0), (3.4, 0)], False); B.storey(h + 1, h + 5.2, [Win(1.3, 2.7, .6, 2.9, 'arch', hollow=1, deep=.9, ring=0xe8d6b6), Win(4.1, 5.5, .6, 2.9, 'arch', hollow=1, deep=.9, ring=0xe8d6b6)], TRIM, tint=0); bx(-3.4, 3.4, h + 5.2, h + 5.5, -1.05, .15, 'plaster', 0xe8d6b6, ''); face([(-3.4, h + 5.5, 0), (3.4, h + 5.5, 0), (0, h + 7.4, 0)], 'plaster', TRIM); face([(3.4, h + 5.5, -.9), (-3.4, h + 5.5, -.9), (0, h + 7.4, -.9)], 'plaster', TRIM); [face(P, 'tiles', ROOFTILE) for P in ([(3.7, h + 5.4, .2), (3.7, h + 5.4, -1.1), (0, h + 7.6, -1.1), (0, h + 7.6, .2)], [(-3.7, h + 5.4, -1.1), (-3.7, h + 5.4, .2), (0, h + 7.6, .2), (0, h + 7.6, -1.1)])]
    if lv: bar((0, h + 7.5, -.45), (0, h + 9.4, -.45), .14, .14, 'metal', 0x2a2523, up=(1, 0, 0)); bar((-.5, h + 8.8, -.45), (.5, h + 8.8, -.45), .14, .14, 'metal', 0x2a2523); [lathe([(.45, 0), (.36, .2), (.28, .55), (.1, .75)], 10, 'metal', 0xa9803a, Matrix.Translation((x, h + 2.2, -.45)), axis='y') for x in (-1.4, 1.4)]; steps(0, 6, .1, 0, 2)
    else: bx(-3.4, 3.4, h + 1, h + 5.2, -.9, -.02, 'plaster', TRIM, 'fb')


def tank(lv):
    """The old water tower, painted in hoops."""
    n = sides(20, 10, 7); H = 20
    for i in range(6): a = TAU * i / 6; rod((math.sin(a) * 5.2, 0, math.cos(a) * 5.2), (math.sin(a) * 3.8, H, math.cos(a) * 3.8), .28, 'metal', 0xe6e8e6, n=sides(8, 5, 4)); b = TAU * (i + 1) / 6; [bar((math.sin(a) * k0, y0, math.cos(a) * k0), (math.sin(b) * k1, y1, math.cos(b) * k1), .08, .08, 'metal', 0xe6e8e6) for k0, y0, k1, y1 in ((4.75, 6.5, 4.75, 6.5), (4.3, 13, 4.3, 13), (5.1, 1, 4.8, 6.4), (4.75, 6.6, 4.35, 12.9), (4.3, 13.1, 3.9, 19))] if lv else None
    cyl(0, 0, 0, H, .6, 'metal', 0xe6e8e6, n=n); cyl(0, 0, H - 1.6, H, 1.2, 'metal', 0xe6e8e6, 5.0, n=n, top=False)
    for k, c in enumerate((0xf4f0e8, 0xf08a72, 0xf4f0e8, 0x35b0b8)): cyl(0, 0, H + k * 1.5, H + 1.5 + k * 1.5, 5.0, 'metal', c, n=n, top=False)
    cyl(0, 0, H + 6, H + 8.2, 5.2, 'metal', 0xf4f0e8, .3, n=n, bottom=True); ball(0, H + 8.4, 0, .22, 'neon', RED) if lv else None
    if lv: D = Wall([(-math.sin(TAU * i / n) * 5.9, -math.cos(TAU * i / n) * 5.9) for i in range(n)]); D.band(*D.all, H - .1, H, -1.0, 0, 'metal', 0xc9cdd0, 'otb'); D.rail(*D.all, H, 0, 'pipe', 0xe6e8e6); letters('SOBE', 2.0, frame3((0, H + 1.9, 5.06)), 0x23405a, None) if False else None


def mast(lv):
    """A lattice mast in red and white."""
    p = 2.4
    for j in range(8):
        y, q = j * 8, 2.4 - (j + 1) * .27; c = (0xd23f3f, 0xf4f2ec)[j % 2]
        for i in range(3): a, b = i * TAU / 3, (i + 1) * TAU / 3; bar((math.sin(a) * p, y, math.cos(a) * p), (math.sin(a) * q, y + 8, math.cos(a) * q), .16, .16, 'metal', c, up=(1, 0, 0)); [bar((math.sin(s) * p, y, math.cos(s) * p), (math.sin(t) * q, y + 8, math.cos(t) * q), .07, .07, 'metal', c, up=(1, 0, 0)) for s, t in ((a, b), (b, a))] if lv else None
        p = q; ball(0, y + 8, 0, .3, 'neon', RED) if j % 3 == 1 else None
    rod((0, 64, 0), (0, 73, 0), .08, 'metal', 0xf4f2ec); ball(0, 73, 0, .3, 'neon', RED)


def hoops(lv):
    """A basketball court in colours."""
    bx(-10, 10, 0, .05, -6, 6, 'paint', 0x3f8f9a, 'b'); bx(-7.5, 7.5, .05, .06, -4.6, 4.6, 'paint', 0xe5915a, 'b'); cyl(0, 0, .06, .066, 1.6, 'paint', 0xf6c56a, n=sides(20, 10, 6))
    for s in (-1, 1): bx(min(s * 7.5, s * 4.6), max(s * 7.5, s * 4.6), .06, .07, -1.6, 1.6, 'paint', 0x3f5fa0, 'b'); rod((s * 8.6, 0, 0), (s * 8.6, 3.2, 0), .08, 'metal', 0x2a3138); bar((s * 8.6, 3.2, 0), (s * 7.4, 3.4, 0), .08, .08, 'metal', 0x2a3138); bx(s * 7.35 - .03, s * 7.35 + .03, 2.95, 4.0, -.9, .9, 'glass', 0xd8e4e4, ''); lathe([(.225, -.01), (.24, .01)], 12, 'metal', 0xe5672a, Matrix.Translation((s * 7.05, 3.05, 0)), axis='y') if lv else None
    if lv: [bx(x0, x1, .062, .07, z0, z1, 'paint', HULLW, 'b') for x0, x1, z0, z1 in ((-7.5, 7.5, 4.55, 4.6), (-7.5, 7.5, -4.6, -4.55), (-7.5, -7.45, -4.6, 4.6), (7.45, 7.5, -4.6, 4.6), (-.03, .03, -4.6, 4.6))]


# ------------------------------------------------------------------------------------------------ in the air and out at sea

def plane(lv):
    """A small tow plane, nose +z, with a banner behind it."""
    n = sides(12, 8, 6); S = ((3.4, .12, 0), (3.2, .42, 0), (2.2, .55, .0), (.6, .62, .06), (-1.2, .5, .12), (-4.4, .1, .3)); loft([[(math.sin(TAU * i / n) * r, y + math.cos(TAU * i / n) * r, z) for i in range(n)] for z, r, y in S], 'paint', 0xffc23a, closed=True, flip=True)
    bx(-5.2, 5.2, .62, .76, .1, 1.6, 'paint', 0xffc23a, ''); bx(-1.7, 1.7, .32, .4, -4.4, -3.6, 'paint', 0xffc23a, ''); bx(-.05, .05, .3, 1.5, -4.6, -3.7, 'paint', 0xe5675a, ''); bx(-.5, .5, .2, .62, .5, 1.7, 'glass', SMOKE, 'tb'); [(bar((s * .5, -.2, .9), (s * 3.2, .62, .9), .06, .1, 'paint', 0xf4f2ec), cyl_x(s * .9, -1.05, 1.2, .28, .14, 'rubber', 0x22252a), bar((s * .3, -.3, 1.2), (s * .9, -1.0, 1.2), .06, .06, 'paint', 0xf4f2ec)) for s in (-1, 1)]; bx(-1.0, 1.0, -.06, .06, 3.42, 3.46, 'paint', 0x33383c, '')
    h = 3.0; t = 'NEON KEYS RADIO 98.5'.replace('9', '9'); w = width(t, 1.9) + 2; a = -14; rod((0, .1, -4.5), (0, 0, a), .02, 'fabric', 0xcccccc, n=3)
    R = [[(0, -1.5 + h * q, a - w * k / 16) for q in (0, 1)] for k in range(17)]; loft(R, 'fabric', 0xf8f4ea); loft(R, 'fabric', 0xf8f4ea, flip=True)
    [letters(t, 1.9, frame3((s * .03, -.95, a - w / 2), (0, 0, -s)), 0xd23f5a, None, weight=.18, deep=.02) for s in (-1, 1)]


def parasail(lv):
    """A launch pulling two people under a striped wing."""
    with at(0, -.4): hull(9, 1.3, 1.45, HULLW, 0x2fa6a0, rows=10, deck=('paint', 0xdedbd2))
    bx(-.6, .6, 1.0, 1.8, -.6, .8, 'paint', HULLW, 'b'); rod((0, 1, -2.6), (0, 3, -2.6), .05, 'metal', 0xe4e8ea); Y, Z = 38, -46; rod((0, 3, -2.6), (0, Y, Z), .03, 'fabric', 0xf4f4f4, n=3); [person_simple(s * .45, Y - 1.4, Z, (0xe5675a, 0x35b0b8)[s > 0], sit=True) for s in (-1, 1)]; n = 14; C = (0xff4f7f, 0xffd23a, 0x23b6c8, 0xff7a3a)
    f = lambda t, z, r: (math.sin(t) * r, Y + 1.2 + math.cos(t) * r * .86, Z + z)
    for i in range(n): a, b = (i / n - .5) * 2.5, ((i + 1) / n - .5) * 2.5; P = [f(a, 2.4, 6.3), f(b, 2.4, 6.3), f(b, -1.8, 5.8), f(a, -1.8, 5.8)]; face(P, 'fabric', C[i % 4]); face(P[::-1], 'fabric', C[i % 4]); rod(f(a, 0, 6.05), (-.4 if i < n / 2 else .4, Y - .2, Z), .012, 'fabric', 0xe8e8e8, n=3) if i % 2 == 0 else None


def blimp(lv):
    """An airship with a word in lights on its side."""
    n, m = sides(20, 12, 8), sides(16, 10, 6); rows = []
    for i in range(m + 1): t = i / m; z = 20 - 40 * t; r = 5.4 * math.sqrt(max(1e-4, math.sin(PI * min(1, t * .94 + .03)))) ; rows.append([(math.sin(TAU * k / n) * r, math.cos(TAU * k / n) * r, z) for k in range(n)])
    loft(rows, 'paint', lambda i, j: 0xf08a72 if i > m * .8 else 0x23b6c8 if j in (n // 4 - 1, n // 4, 3 * n // 4 - 1, 3 * n // 4) and i > 99 else 0xf6f2ea, closed=True, flip=True); bx(-1, 1, -7, -5.3, -1.5, 4.5, 'paint', 0xf6f2ea, ''); bx(-1.03, 1.03, -6.5, -5.9, -1.2, 4.2, 'lamp', 0xffd9a0, 'tb')
    for i in range(4): a = i * PI / 2 + PI / 4; s, c = math.sin(a), math.cos(a); P = [(s * 2.2, c * 2.2, -13), (s * 6.4, c * 6.4, -17), (s * 6.4, c * 6.4, -19.5), (s * 1.0, c * 1.0, -18.5)]; face(P, 'paint', 0xf08a72); face(P[::-1], 'paint', 0xf08a72)
    [letters('SOLARA', 3.4, frame3((s * 5.42, -1.7, 1.5), (0, 0, -s)), None, CYAN if s > 0 else PINK, weight=.9, lamp='neon') for s in (-1, 1)]


def liner(lv):
    """A cruise ship of 150 metres, bow +z."""
    with at(0, -5): hull(150, 13, 15, HULLW, None, rows=sides(20, 12, 8), sheer=.18, bottom=0x23405a, deck=('deck', TEAK))
    for j in range(7):
        L = 118 - max(0, j - 1) * 8; y = 9.5 + j * 3.0; z0 = -62 + max(0, j - 3) * 3; w = 12.2 - (j > 4) * 1.2; n = round(L / 3.2)
        for s in (-1, 1): P = [(s * w, y, z0), (s * w, y, z0 + L), (s * w, y + 2.5, z0 + L), (s * w, y + 2.5, z0)]; U = [(0, j), (n, j), (n, j + 1), (0, j + 1)]; P, U = (P, U) if s < 0 else (P[::-1], U[::-1]); face(P, 'room', 0x10181c, uv=U, seed=.3); bx(min(s * w, s * (w + 1.0)), max(s * w, s * (w + 1.0)), y - .35, y + (.55 if lv else .3), z0, z0 + L, 'paint', HULLW, '')
        bx(-w, w, y - .3, y + .3, z0 - .5, z0 + L + 1.5, 'paint', HULLW, ''); bx(-w, w, y + .3, y + 2.7, z0 + L - .5, z0 + L, 'glass', SMOKE, 'tbk'); bx(-w, w, y + .3, y + 2.7, z0, z0 + .5, 'paint', 0xdfe3e4, 'tb')
    y = 9.5 + 21; bx(-12, 12, y - .3, y, -50, 32, 'deck', TEAK, 'b'); bx(-6, 6, y + .1, y + .16, -10, 8, 'pool', 0x37c3cf, 'b'); bx(-4, 4, y, y + 9, -40, -28, 'paint', 0xd2453f, 'b'); bx(-4.2, 4.2, y + 9, y + 10, -40.4, -27.6, 'paint', NAVY, 'b'); bx(-13.5, 13.5, y - 3, y - .2, 34, 38, 'glass', SMOKE, ''); rod((0, y, 28), (0, y + 9, 26), .3, 'metal', HULLW); [bx(s * 13 - .1, s * 13 + .1, y - .1, y + .1, -48, 32, 'neon', AMBER, '') for s in (-1, 1)]
    if lv: [(cyl_x(s * 13.6, 13.2, z, 1.1, 1.6, 'paint', 0xf0662a), bx(s * 13.6 - .8, s * 13.6 + .8, 12.2, 13.2, z - 1.4 * 2, z + 1.4 * 2, 'paint', HULLW, '')) for s in (-1, 1) for z in range(-44, 34, 9)]


SHORE = {k: globals()[k] for k in 'yacht_a yacht_b sport runabout sail_a sail_b hobie pier jet guard_a guard_b guard_c guard_d guard_e beach_set lounger towel cabana volley boards kiosk boardwalk gym shower torch pooldeck_a pooldeck_b gatehouse gatewall fountain pier_big lighthouse pylon archsign archname garage cinema church tank mast hoops plane parasail blimp liner'.split()}
