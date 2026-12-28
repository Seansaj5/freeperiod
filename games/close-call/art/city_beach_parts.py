"""What the buildings of Miami Beach share: porches, canopies, awnings, roofs, windows in rows. Part of city_beach.py."""
from city_beach_kit import *

WALL, TRIM, CREAM, DARK, STEEL = 0xf3efe8, 0xf6f3ec, 0xf1e6d2, 0x2c3340, 0xc4c9cc
PINK, CYAN, VIOLET, MINT, AMBER, WHITE, RED = 0xff3f9a, 0x35d8ff, 0xa06bff, 0x4dffb8, 0xffa040, 0xfff0e0, 0xff4038
TERRAZZO, GRAVEL, WOOD, TEAL, CORAL, ROOFTILE = 0xe4d6c6, 0xb9b2a8, 0x8a5a35, 0x2b7f86, 0xf08a72, 0xc06a44


# ------------------------------------------------------------------------------------------------ what every building has

def ac(x, y, z, ry=0.0, k=1.0):
    if LV.now == 0: return
    with at(x, y, z, ry, k):
        bx(-.6, .6, .12, 1.0, -.45, .45, 'metal', 0xc9c8c2, 'b')
        if LV.now == 2:
            bx(-.5, .5, 0, .12, -.35, .35, 'metal', 0x6b6b6b, 'bt'); cyl(0, 0, 1.0, 1.06, .36, 'metal', 0x4a4d50); cyl(0, 0, 1.06, 1.09, .1, 'metal', 0xa9adb0)
            for i in range(5): bx(-.55, .55, .25 + i * .14, .31 + i * .14, .45, .47, 'metal', 0x9b9c98, 'bk')


def vent(x, y, z, h=.9, r=.16):
    if LV.now == 2: cyl(x, z, y, y + h, r, 'metal', 0xb4b6b4, n=8); cyl(x, z, y + h, y + h + .18, r * 1.7, 'metal', 0x9fa3a3, r * .7, n=8, bottom=True)


def rooftop(w, d, y, r, hut=True, z=0.0, tint=0.0):
    """Stairs, cooling units and pipes on a flat roof; r: random numbers."""
    if hut:
        x = r.uniform(-.2, .2) * w; zz = z - d * .62; bx(x - 1.9, x + 1.9, y, y + 2.7, zz - 1.5, zz + 1.5, 'plaster', WALL, 'b', tint=1.0); bx(x - 2.05, x + 2.05, y + 2.7, y + 2.88, zz - 1.65, zz + 1.65, 'plaster', TRIM, '')
        if LV.now: bx(x - .45, x + .45, y + .05, y + 2.1, zz + 1.5, zz + 1.54, 'metal', 0x7d8a8c, 'bk')
    if LV.now == 0: return
    for i in range(int(w / 8)): ac(-w * .36 + i * w * .72 / max(1, int(w / 8) - 1), y, z - d * (.3 + .1 * (i % 2)), r.choice((0, 0, PI / 2)), r.uniform(.9, 1.3))
    for i in range(4): vent(r.uniform(-.42, .42) * w, y, z - r.uniform(.2, .85) * d, r.uniform(.5, 1.1))


def downpipe(W, u, y1, col=0xe6e1d6):
    if LV.now < 2: return
    W.band(u - .055, u + .055, .2, y1, .03, .14, 'metal', col, 'oe')
    for y in np.arange(1.2, y1, 2.4): W.band(u - .08, u + .08, y, y + .05, .0, .16, 'metal', col, 'otbe')


def sidewins(W, w, d, z0=-3.0, step=3.6, v0=1.0, v1=2.4, ww=1.3, back=True, r=None, **o):
    """Plain windows along both sides and the back."""
    out = []; m = max(1, int((d - abs(z0) - 1.5) / step))
    for i in range(m):
        z = z0 - step * (i + .4)
        out.append(Win(W.find(w / 2, z) - ww / 2, W.find(w / 2, z) + ww / 2, v0, v1, n=1, rows=2, **o)); out.append(Win(W.find(-w / 2, z) - ww / 2, W.find(-w / 2, z) + ww / 2, v0, v1, n=1, rows=2, **o))
    if back:
        k = max(2, int(w / 4.2))
        for i in range(k):
            x = -w / 2 + w * (i + .5) / k
            if abs(x) < .8: x += .9
            u = W.find(x, -d); out.append(Win(u - ww / 2, u + ww / 2, v0, v1, n=1, rows=2, **o))
    return out


def steps(x, w, y, z, n=3, col=TERRAZZO, slot='stone', run=.32):
    """A flight down towards +z from a floor at height y."""
    if LV.now == 0: return
    for i in range(n):
        h = y * (n - i) / (n + 1) if n > 1 else y / 2; bx(x - w / 2, x + w / 2, 0, h, z + i * run, z + (i + 1) * run, slot, col, 'bk')


def lamp_disc(x, y, z, r=.14, col=0xffd9a0):
    """A light in a ceiling."""
    if LV.now == 2: Part_fan([(x + math.cos(TAU * i / 8) * r, y, z + math.sin(TAU * i / 8) * r) for i in range(8)], 'lamp', col, (0, -1, 0))


def entrance(W, x, y, w=2.6, h=2.7, col=0x2e3a42, z=0.0):
    """Glass double doors with a transom, as openings for the storey."""
    u = W.find(x, z); return Win(u - w / 2, u + w / 2, y, y + h, 'door', n=2, rows=2, split=1, frame=col, at=[0, .8], metal='metal')


def porch(w, y, z1, gap=3.4, gx=0.0, wall=WALL, tint=1.0, cap=TRIM, floor=TERRAZZO, low=.62, x0=None, x1=None, planters=False):
    """A terrace in front of the house, its low wall broken by the steps."""
    a, b = (-w / 2 if x0 is None else x0), (w / 2 if x1 is None else x1); bx(a, b, 0, y, 0, z1, 'stone', floor, 'bk')
    if LV.now == 0: return
    steps(gx, gap, y, z1)
    for p, q in ((a, gx - gap / 2), (gx + gap / 2, b)):
        if q - p < .4: continue
        bx(p, q, 0, y + low, z1 - .24, z1 + .02, 'plaster', wall, 'b', tint=tint); bx(p - .03, q + .03, y + low, y + low + .07, z1 - .30, z1 + .08, 'plaster', cap, '')
        if LV.now == 2:
            bx(p, q, y + low * .5 - .05, y + low * .5 + .05, z1 + .02, z1 + .045, 'plaster', cap, 'kb')
        if planters: bx(p + .1, q - .1, y, y + low + .02, z1 - .75, z1 - .24, 'plaster', wall, 'bf', tint=tint); bx(p + .16, q - .16, y + low - .06, y + low + .03, z1 - .70, z1 - .28, 'bark', 0x4a3a2c, 'blrkf')
    for x, s in ((a, 1), (b, -1)):
        bx(min(x, x + s * .24), max(x, x + s * .24), 0, y + low, 0, z1 - .24, 'plaster', wall, 'bkf', tint=tint); bx(min(x - .03 * s, x + s * .3), max(x - .03 * s, x + s * .3), y + low, y + low + .07, 0, z1 - .24, 'plaster', cap, 'bkf')


def column(x, z, y0, y1, r=.19, col=TRIM, tint=0.0, square=False, ring=None):
    if LV.now == 0: return bx(x - r, x + r, y0, y1, z - r, z + r, 'plaster', col, 'tbk', tint=tint)
    if square: bx(x - r, x + r, y0, y1, z - r, z + r, 'plaster', col, 'tb', tint=tint)
    else: [cyl(x, z, a, b, r, 'plaster', col, n=sides(14, 6, 4), top=False, tint=tint) for a, b in ((y0, y0 + .4), (y0 + .4, y1 - .4), (y1 - .4, y1))]  # so that only its ends lie in the shade of floor and ceiling
    if LV.now == 2:
        for a, b, k in ((y0, y0 + .12, 1.35), (y1 - .1, y1, 1.3)): (bx(x - r * k, x + r * k, a, b, z - r * k, z + r * k, 'plaster', TRIM, '') if square else cyl(x, z, a, b, r * k, 'plaster', TRIM, bottom=True))
        if ring: cyl(x, z, y1 - .34, y1 - .28, r + .025, 'neon', ring, top=False)


def canopy(w, y, z1, t=.32, r=1.2, col=TRIM, tint=0.0, cols=6, floor=.45, cr=.19, neon=PINK, rail='pipe', lamps=True, z0=0.0, skip=1.7, railcol=0xf6f4ef, stripes=None):
    """A flat concrete roof over the porch on round columns, with a rail so that it is a terrace as well."""
    K = Wall(corners([(0, z0, 0), (-w / 2, z0, 0), (-w / 2, z1, r), (w / 2, z1, r), (w / 2, z0, 0)])); a, b = K.find(-w / 2, z0 + .01), K.find(w / 2, z0 + .01)
    K.strip(a, b, y, y + t, 0, 'plaster', col, tint=tint); K.roof(y + t, 'stone', 0xd8cbbb, 0); K.roof(y, 'plaster', 0xf2ece2, 0, up=False)
    if LV.now == 0: return K, a, b
    K.band(a, b, y + t - .06, y + t + .03, -.1, .07, 'plaster', TRIM, 'otb')
    if stripes: K.band(a, b, y + t * .36, y + t * .60, 0, .03, 'plaster', stripes, 'otb')
    if neon: K.neon(a, b, y + .05, .012, neon)
    for i in range(cols):
        x = -w / 2 + .7 + (w - 1.4) * i / (cols - 1)
        if abs(x) < skip and cols % 2: continue
        column(x, z1 - .55, floor, y, cr, ring=neon)
    if lamps:
        for i in range(max(2, int(w / 3))): lamp_disc(-w / 2 + w * (i + .5) / max(2, int(w / 3)), y - .01, (z0 + z1) / 2)
    if rail: K.rail(a, b, y + t, -.12, rail, railcol)
    return K, a, b


def awning(x0, x1, y, z0, out, drop, col=TEAL, col2=0xf4efe4, n=None, tint=0.0, scallop=True, slot='fabric'):
    """Striped cloth on a sloping frame."""
    n = n or max(2, round((x1 - x0) / .55)); s = np.array((0, drop, out)); l = np.linalg.norm(s); N = (0, out / l, drop / l)
    if LV.now == 0: face([(x0, y - drop, z0 + out), (x1, y - drop, z0 + out), (x1, y, z0), (x0, y, z0)], slot, col, N, tint=tint); return
    if LV.now == 1: n = max(1, n // 2)
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; c, t = (col, tint) if i % 2 == 0 else (col2, 0)
        P = [(a, y - drop, z0 + out), (b, y - drop, z0 + out), (b, y, z0), (a, y, z0)]; face(P, slot, c, N, tint=t); face(P[::-1], slot, c, [-q for q in N], tint=t)
        m = (a + b) / 2; Q = [(a, y - drop, z0 + out), (a, y - drop - .20, z0 + out), (m, y - drop - .30, z0 + out + .01), (b, y - drop - .20, z0 + out), (b, y - drop, z0 + out)]
        if not scallop or LV.now == 1: Q = [(a, y - drop - .24, z0 + out), (b, y - drop - .24, z0 + out), (b, y - drop, z0 + out), (a, y - drop, z0 + out)]; face(Q, slot, c, (0, 0, 1), tint=t); face(Q[::-1], slot, c, (0, 0, -1), tint=t)
        else:
            for A in ((Q[0], Q[1], Q[3], Q[4]), (Q[1], Q[2], Q[3])): face(A, slot, c, (0, 0, 1), tint=t); face(A[::-1], slot, c, (0, 0, -1), tint=t)
    for x, k in ((x0, 1), (x1, -1)): T = [(x, y - drop, z0 + out), (x, y, z0), (x, y - drop, z0)]; T = T if k > 0 else T[::-1]; face(T, slot, col, tint=tint); face(T[::-1], slot, col, tint=tint)
    if LV.now == 2:
        for x in (x0 + .05, x1 - .05): bar((x, y - drop - .02, z0), (x, y - drop - .02, z0 + out), .03, .03, 'metal', 0xd0d3d4)


def fin(x, w, y0, y1, z0, z1, col=TRIM, tint=0.0, cap=True, slot='plaster'):
    """An upright rib on a facade."""
    bx(x - w / 2, x + w / 2, y0, y1, z0, z1, slot, col, 'bk', tint=tint)
    if cap and LV.now == 2: bx(x - w / 2 - .04, x + w / 2 + .04, y1, y1 + .08, z0, z1 + .04, 'plaster', TRIM, 'b')


def lobby(W, xs, y, w, h, z=0.0, frame=0x33414a, n=None, **o):
    """Tall shop windows on the ground floor, centred on xs."""
    return [Win(W.find(x, z) - w / 2, W.find(x, z) + w / 2, y, y + h, 'shop', n=n or max(1, round(w / 1.25)), rows=2, at=[0, .78], frame=frame, metal='metal', **o) for x in xs]


def tiled(w, d, y, rise, over=.5, col=ROOFTILE, z=0.0, x=0.0, eave=True):
    """A hipped roof of clay tiles. w, d: the walls under it."""
    a, b = w / 2 + over, d / 2 + over; r = min(a, b); lx, lz = a - r, b - r; c = (x, z - d / 2); T = y + rise; f = lambda sx, sz, X, Z, Y: (c[0] + sx * X, Y, c[1] + sz * Z)
    A, B, C, D = f(-1, 1, a, b, y), f(1, 1, a, b, y), f(1, -1, a, b, y), f(-1, -1, a, b, y); E, F, G, H = f(-1, 1, lx, lz, T), f(1, 1, lx, lz, T), f(1, -1, lx, lz, T), f(-1, -1, lx, lz, T); s = math.hypot(r, rise)
    def side(P):
        o, e = np.array(P[0]), np.array(P[1]); t = (e - o) / np.linalg.norm(e - o); U = [((np.array(p) - o) @ t, 0 if i < 2 else s) for i, p in enumerate(P)]; k = [i for i in range(4) if np.linalg.norm(np.array(P[i]) - P[i - 1]) > 1e-6]; face([P[i] for i in k], 'tiles', col, uv=[U[i] for i in k])
    side([A, B, F, E]); side([B, C, G, F]); side([C, D, H, G]); side([D, A, E, H])
    if LV.now and eave: bx(c[0] - a, c[0] + a, y - .16, y - .005, c[1] - b, c[1] + b, 'wood', 0x6b4630, 't')
    if LV.now == 2:
        for p, q in ((A, E), (B, F), (C, G), (D, H), (E, F), (F, G)): rod(np.array(p) + (0, .05, 0), np.array(q) + (0, .05, 0), .1, 'tiles', col, n=5) if np.linalg.norm(np.array(p) - q) > .1 else None


def flag(x, y, z, h=4.5, col=CORAL):
    if LV.now == 0: return
    rod((x, y, z), (x, y + h, z), .045, 'metal', 0xe8eaea); ball(x, y + h + .06, z, .08, 'metal', 0xd9b45a)
    if LV.now == 2:
        R = [[(x + .05 + t * 1.5, y + h - .15 - s * .95 - t * .12, z + .14 * math.sin(t * 5) * t) for t in np.linspace(0, 1, 8)] for s in (0, 1)]; loft(R, 'fabric', col); loft(R, 'fabric', col, flip=True)


def zigzag(x0, x1, y, h, z, n, col, slot='plaster', d=.05, tint=0.0):
    """A band of chevrons in relief."""
    if LV.now < 2: return
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; m = (a + b) / 2; t = h * .34
        for p, q in (((a, y), (m, y + h - t)), ((m, y + h - t), (b, y))): face([(p[0], p[1], z + d), (q[0], q[1], z + d), (q[0], q[1] + t, z + d), (p[0], p[1] + t, z + d)], slot, col, tint=tint); face([(q[0], q[1] + t, z + d), (q[0], q[1] + t, z), (p[0], p[1] + t, z), (p[0], p[1] + t, z + d)], slot, col, tint=tint); face([(p[0], p[1], z + d), (p[0], p[1], z), (q[0], q[1], z), (q[0], q[1], z + d)], slot, col, tint=tint)


def sun(x, y, z, r, col=TRIM, rays=9, tint=0.0):
    """Half a sun with rays, over a door."""
    if LV.now < 2: return
    for i in range(rays): a, b = PI * i / rays, PI * (i + .55) / rays; face([(x + math.cos(a) * r * .42, y + math.sin(a) * r * .42, z), (x + math.cos(a) * r, y + math.sin(a) * r, z), (x + math.cos(b) * r, y + math.sin(b) * r, z), (x + math.cos(b) * r * .42, y + math.sin(b) * r * .42, z)], 'plaster', col, (0, 0, 1), tint=tint)
    Part_fan([(x + math.cos(PI * i / 10) * r * .36, y + math.sin(PI * i / 10) * r * .36, z) for i in range(11)], 'plaster', col, (0, 0, 1), tint)


def arcade(x0, x1, z, y0, y1, n, r, col=WALL, tint=1.0, deep=.34, seed=.1, keep=.35):
    """A row of open arches."""
    A = Wall([(x0, z), (x1, z)], False, seed=seed); k = (x1 - x0) / n
    if LV.now == 0: return A.storey(y0, y1, [Win(k * (i + .5) - r, k * (i + .5) + r, 0, y1 - y0 - keep, 'pane') for i in range(n)], col, tint=tint)
    A.storey(y0, y1, [Win(k * (i + .5) - r, k * (i + .5) + r, 0, y1 - y0 - keep, 'arch', hollow=1, deep=deep, ring=0xe8d6b6) for i in range(n)], col, tint=tint); return A


def ribbon(W, u0, u1, v0, v1, step=1.5, rows=2, **o): return Win(u0, u1, v0, v1, n=max(1, round((u1 - u0) / step)), rows=rows, **o)
