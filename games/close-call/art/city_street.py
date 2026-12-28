"""Everything that stands on the pavements: people, parked cars, lamps, signals, benches, cafe tables, roof clutter.
See mapkit.py for how to build the file. People are made in city_street_people.py; the parked cars are the traffic's own shapes,
written out by city_street_cars.mjs. Tint: people = shirt, cars = paint, cafe_set / umbrella / awning / newsbox / bike / scooter = cloth or paint.

Where things attach: awning hangs on a wall at z = 0, valance from y = 0, wall edge at y = 1.15, x -1.5 .. 1.5, so modules join.
billboard_frame carries a face 12 x 4.4 m at z = 0.42, y 7.0 .. 11.4 (put your own picture there). lamp reaches over the road along +x, signal
along -x with its lights towards +z. Sitting people sit 0.46 high above the origin with their feet in front; lying ones lie on the ground."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mapkit import *

L = 2  # the level being built
def at(*v): return v[2 - L]                      # at(close, middle, far)
def lev(fn):
    def go(level, **k):
        global L; L = level; return fn(level, **k)
    return go
mv = lambda x=0, y=0, z=0: Matrix.Translation((x, y, z))
rx, ry, rz = (lambda a: Matrix.Rotation(a, 4, 'X')), (lambda a: Matrix.Rotation(a, 4, 'Y')), (lambda a: Matrix.Rotation(a, 4, 'Z'))
V3 = lambda *a: np.array(a, float)
_part = Part.__init__
def _init(s, V, F, slot, col, *a, **k):  # one linear colour for the whole piece is fine too
    if not isinstance(col, int) and np.ndim(col) == 1: col = np.tile(np.asarray(col, float), (len(np.reshape(V, (-1, 3))), 1))
    if slot == 'metal' and isinstance(col, int) and max(col >> 16, col >> 8 & 255, col & 255) < 0x92: slot = 'paint'  # dark steel is painted steel: bare metal that dark reads as a hole
    tint = k.pop('tint', None); _part(s, V, F, slot, col, *a, **k)
    if tint is not None: s.tint = tint
Part.__init__ = _init

STEEL, DARK, BLACK, GALV, WHITE = 0x8d9298, 0x2b2f35, 0x17181b, 0xb4b9bd, 0xeeece6


def bx(c, size, slot, col, r=.006, M=None, **kw):
    """A box with softened edges close up, a plain one further off."""
    return box(c, size, slot, col, r=r if L == 2 else 0, seg=1, M=M, **kw)


def rod(a, b, r, slot, col, n=8, r2=None, caps=True):
    """A round bar from a to b."""
    a, b = V3(*a), V3(*b); r2 = r if r2 is None else r2
    return sweep([a, b], circle(1, max(3, n if L == 2 else n * 5 // 8 if L else 3)), slot, col, scale=lambda t: r + (r2 - r) * t, caps=caps, smooth=60)


def pipe(pts, r, slot, col, n=8, steps=5, closed=False, **kw):
    """A round bar bent through points."""
    P = spline(pts, at(steps, max(1, steps // 2), 1), closed); return sweep(P, circle(1, max(3, n if L == 2 else n * 5 // 8 if L else 3)), slot, col, closed=closed, scale=lambda t: r(t) if callable(r) else r, **{'smooth': 60, **kw})


def strap(pts, w, t, slot, col, steps=5, up=None, **kw):
    """A flat bar w wide and t thick bent through points."""
    P = spline(pts, at(steps, max(1, steps // 2), 1)); return sweep(P, [(-w / 2, -t / 2), (w / 2, -t / 2), (w / 2, t / 2), (-w / 2, t / 2)], slot, col, up=up, smooth=30, **kw)


def turn(prof, n, slot, col, M=None, **kw):
    """Turned on a lathe, standing up: [(radius, height)]."""
    return lathe(prof, max(3, at(n, n * 5 // 8, max(4, n // 3))), slot, col, M, axis='y', **{'smooth': 40, **kw})


def ball(c, r, slot, col, n=12, sq=(1, 1, 1), **kw):
    m = at(max(3, n // 2), max(2, n // 3), 2)
    p = lathe([(0.0001 if j in (0, m) else math.sin(j / m * PI), -math.cos(j / m * PI)) for j in range(m + 1)], at(n, max(5, n * 5 // 8), 4), slot, col, axis='y', smooth=180)
    p.V = p.V * np.array(sq) * r + np.array(c); return p


def cloth(P, col, tint=0.0, thick=.004, slot='fabric', wrap=False, **kw):
    """A sheet of cloth over a 2D array of points, seen from both sides (its upper side is where rows x columns point)."""
    P = np.asarray(P, float); a = grid(P, slot, col, wrap=wrap, **kw); b = grid(P, slot, col, wrap=wrap, flip=True, **kw)
    n = np.zeros_like(b.V)
    for f in b.F:
        k = np.cross(b.V[f[1]] - b.V[f[0]], b.V[f[2]] - b.V[f[0]])
        for i in f: n[i] += k
    b.V += n / np.maximum(1e-9, np.linalg.norm(n, axis=1))[:, None] * thick
    a.tint = b.tint = tint; return a, b


def lettering(s, size, col, M, slot='paint', depth=.002):
    if L == 2: text(s, size, depth, slot, col, M, res=2)


# ------------------------------------------------------------------------------------------------ street lamps and signals

LAMP_Y, LAMP_IN = 11.6, 2.6  # as in js/world.js


@lev
def lamp(level, lens=True):
    """The highway lamp: tapered steel pole on a concrete foot, a bent arm and a flat LED head over the lane."""
    n = at(14, 8, 4); H = LAMP_Y - 1.25
    if L: turn([(.42, -.35), (.42, .10), (.38, .14), (.0001, .14)], 16, 'concrete', 0xb9b3a8)
    bx((0, .17, 0), (.46, .045, .46), 'metal', 0x767b80, r=.008)
    if L == 2:
        for a in range(4):
            x, z = math.cos(a * PI / 2 + PI / 4) * .27, math.sin(a * PI / 2 + PI / 4) * .27; rod((x, .13, z), (x, .27, z), .014, 'metal', 0x5b5f64, 6); lathe([(.0001, .235), (.03, .235), (.03, .21), (.0001, .21)][::-1], 6, 'metal', 0x6b7075, mv(x, 0, z), axis='y')
    path = [(0, .19, 0), (0, 3.2, 0), (0, 6.6, 0), (0, H - .3, 0), (.05, H + .42, 0), (.32, H + 1.02, 0), (.86, H + 1.36, 0), (1.5, H + 1.47, 0), (LAMP_IN - .42, H + 1.50, 0)]
    q = spline(path, at(5, 2, 1)); l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]); l /= l[-1]
    p = sweep(q, circle(1, n), 'metal', 0x7d8489, scale=lambda t: .125 - .087 * float(np.interp(t, np.linspace(0, 1, len(l)), l)), smooth=60, up=(0, 0, 1)); p.C *= 1 - .22 * np.exp(-p.V[:, 1:2] / .5)
    if L == 2:
        bx((0, .85, .118), (.12, .30, .02), 'metal', 0x6f757a, r=.008); bx((0, .85, .131), (.03, .03, .01), 'metal', 0x3d4145, r=.004)  # hand hole
        turn([(.128, .19), (.150, .21), (.150, .30), (.128, .33)], 14, 'metal', 0x747a80)
    y = LAMP_Y; x = LAMP_IN  # the head: a slim cast housing with cooling ribs, its lens 11.6 m up
    if L:
        shape = lambda k, h: [(x - .46 + (1 - k) * .10, h, -.17 * k), (x + .30, h, -.19 * k), (x + .46 - (1 - k) * .06, h, -.10 * k), (x + .46 - (1 - k) * .06, h, .10 * k), (x + .30, h, .19 * k), (x - .46 + (1 - k) * .10, h, .17 * k)]
        rows = [shape(.90, y + .012), shape(1, y + .03), shape(1, y + .075), shape(.70, y + .145), shape(.02, y + .155)]
        h = grid(np.array(rows), 'metal', 0x6f767c, wrap=True, smooth=35); outward(h)
        g = Part(np.array(shape(.90, y + .012)), [(0, 1, 2, 3, 4, 5)], 'metal', 0x3a3f44); fix_down(g)
        if lens: pane = [(x - .28, y + .006, -.12), (x + .36, y + .006, -.12), (x + .36, y + .006, .12), (x - .28, y + .006, .12)]; fix_down(Part(np.array(pane), [(0, 1, 2, 3)], 'lamp', 0xffc6e4))
        if L == 2:
            rod((x - .62, y + .095, 0), (x - .36, y + .095, 0), .045, 'metal', 0x6f767c, 10)
            for k in range(7): bx((x - .20 + k * .075, y + .150, 0), (.012, .05, .22), 'metal', 0x666d73, r=0)
            turn([(.026, y + .15), (.026, y + .21), (.0001, y + .225)], 8, 'rubber', 0x30343a, mv(x + .28, 0, 0))
            for i in range(2 if lens else 0):
                for j in range(5): fix_down(Part(np.array([(x - .24 + j * .122, y + .003, -.095 + i * .105), (x - .145 + j * .122, y + .003, -.095 + i * .105), (x - .145 + j * .122, y + .003, -.012 + i * .105), (x - .24 + j * .122, y + .003, -.012 + i * .105)]), [(0, 1, 2, 3)], 'lamp', 0xffe2f2))
    else:
        bx((x, y + .07, 0), (.9, .10, .34), 'metal', 0x6f767c); lens and fix_down(Part(np.array([(x - .28, y + .01, -.12), (x + .36, y + .01, -.12), (x + .36, y + .01, .12), (x - .28, y + .01, .12)]), [(0, 1, 2, 3)], 'lamp', 0xffc6e4))


def lamp_road(level):
    """The same without its lens: along the roads the lenses are a pool of their own (world.heads), so they can take the colour of the map."""
    return lamp(level, lens=False)


def fix_down(p):
    """Turn flat faces to look down."""
    out = []
    for f in p.F:
        n = np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]]); out.append(f if n[1] < 0 else f[::-1])
    p.F = out; return p


@lev
def lamp_deco(level):
    """A cast-iron promenade lamp with two frosted globes, 3.9 m."""
    col = 0x23464a
    turn([(.21, 0), (.21, .10), (.18, .13), (.18, .32), (.15, .38), (.115, .46), (.10, .62), (.112, .66), (.085, .72), (.072, .80)][:: 1 if L else 3], 16, 'paint', col)
    if L == 2:
        shaft = turn([(.064, .80), (.050, 3.0)], 16, 'paint', col, shape=lambda a: 1 + .07 * math.cos(a * 8)); shaft.smooth = 60
    else: turn([(.064, .72), (.050, 3.0)], 10, 'paint', col)
    turn([(.05, 2.98), (.082, 3.02), (.082, 3.08), (.055, 3.13), (.05, 3.22), (.075, 3.30), (.03, 3.42), (.016, 3.60), (.026, 3.63), (.0001, 3.68)][:: 1 if L else 4], 12, 'paint', col)
    for s in (-1, 1):
        if L: pipe([(0, 3.10, 0), (s * .20, 3.00, 0), (s * .42, 3.02, 0), (s * .46, 3.16, 0), (s * .46, 3.22, 0)], .020, 'paint', col, 7, 4)
        if L == 2: pipe([(s * .05, 2.72, 0), (s * .20, 2.80, 0), (s * .27, 2.92, 0), (s * .20, 2.99, 0), (s * .15, 2.93, 0)], .010, 'paint', col, 5, 4)
        turn([(.0001, 3.20), (.085, 3.21), (.10, 3.26), (.075, 3.29)][:: 1 if L else 3], 12, 'paint', col, mv(s * .46))
        ball((s * .46, 3.44, 0), .19, 'lamp', 0xffe9c6, 14); turn([(.052, 3.62), (.05, 3.645), (.018, 3.665), (.0001, 3.70)], 8, 'paint', col, mv(s * .46)) if L else None


def signal_head(M, green=True, hood=True):
    """One traffic light, its middle at M, looking along +z: 0.34 x 1.05 m with a black backboard."""
    with gather() as g:
        bx((0, 0, -.02), (.34, 1.05, .20), 'paint', 0x17191b, r=.03)
        if L: bx((0, 0, -.10), (.62, 1.34, .02), 'paint', 0x101113, r=.01)
        if L == 2:
            e = .035
            for sx, sy, w, h in ((0, .67 - e / 2, .62, e), (0, -.67 + e / 2, .62, e), (.31 - e / 2, 0, e, 1.34 - 2 * e), (-.31 + e / 2, 0, e, 1.34 - 2 * e)): bx((sx, sy, -.087), (w, h, .004), 'paint', 0xf0c419, r=0)
        for i, (on, off) in enumerate(((0xff2a1c, 0x3a0b08), (0xffb01c, 0x3a2606), (0x35ffa0, 0x0a3a22))):
            lit = (i == 2) == green and i != 1; y = .335 - i * .335
            lens = lathe([(.115, .082), (.08, .100), (.0001, .108)], at(14, 8, 4), 'neon' if lit else 'glass', on if lit else off, mv(0, y, 0), axis='z', smooth=180)
            if lit: lens.slot = 'sign'
            if hood and L:
                n = at(12, 6, 3); a0 = -PI * .16; P = []
                for r_, z0, z1 in ((.130, .075, None), (.124, .075, None)):
                    P.append([[(math.cos(a) * r_, y + math.sin(a) * r_, .075 if j == 0 else .10 + .19 * (.35 + .65 * max(0, math.sin(a)) ** .8)) for a in np.linspace(a0, PI - a0, n + 1)] for j in range(2)])
                grid(np.array(P[0]), 'paint', 0x15171a, flip=True); grid(np.array(P[1]), 'paint', 0x0c0d0e)
    return g.move(M)


@lev
def signal(level):
    """Traffic lights on a mast arm: the pole at the right-hand kerb, the arm over the lanes towards -x."""
    H, A = 6.0, 7.6; col = 0x5f676b
    if L: turn([(.42, -.3), (.42, .08), (.0001, .08)], 14, 'concrete', 0xb5afa4)
    bx((0, .10, 0), (.50, .05, .50), 'metal', col); rod((0, .1, 0), (0, H + .55, 0), .155, 'metal', col, 14, .105); turn([(.108, H + .53), (.10, H + .60), (.0001, H + .64)], 12, 'metal', col)
    if L == 2:
        for a in range(4): x, z = math.cos(a * PI / 2 + PI / 4) * .28, math.sin(a * PI / 2 + PI / 4) * .28; rod((x, .1, z), (x, .21, z), .018, 'metal', 0x4c5054, 6)
        turn([(.158, .12), (.185, .14), (.185, .24), (.158, .28)], 14, 'metal', col); bx((0, 1.0, -.15), (.13, .32, .03), 'metal', 0x565d61)
    rod((0, H, 0), (-A, H + .42, 0), .095, 'metal', col, 12, .045); bx((-.0, H, 0), (.34, .30, .34), 'metal', col, r=.02) if L else None
    for d in (2.9, 6.5): signal_head(mv(-d, H + .06 * d - .10, .17)); (bx((-d, H + .055 * d, .06), (.10, .5, .06), 'metal', 0x3c4145) if L == 2 else None)
    signal_head(mv(-.02, 3.25, .33))
    if L == 2:
        for y in (2.95, 3.55): bx((0, y, .17), (.06, .04, .18), 'metal', 0x3c4145, r=0)
        bx((.0, 1.15, .175), (.09, .15, .06), 'metal', 0xe0b21e, r=.012); turn([(.026, 0), (.026, .02), (.0001, .024)], 10, 'chrome', 0xd6d9dc, mv(0, 1.15, .205) @ rx(PI / 2))  # the push button
        for x in (-4.6,): bx((x, H + .72, 0), (.13, .16, .24), 'paint', 0xe8e8e4, r=.02); rod((x, H + .26, 0), (x, H + .66, 0), .02, 'metal', col, 6)  # a camera
    bx((-1.55, H + .42, .11), (1.75, .42, .025), 'paint', 0x0d6b40, r=.004)
    if L == 2: lettering('Flamingo St', .26, 0xffffff, mv(-1.55, H + .42, .1235)); [bx((x, H + .20, .08), (.04, .28, .05), 'metal', 0x4c5054, r=0) for x in (-2.1, -1.0)]


# ------------------------------------------------------------------------------------------------ on the pavement

@lev
def bench(level):
    """Cast-iron ends, hardwood slats, 1.9 m, looking along +z."""
    W = 1.9; iron = 0x25343a; seat = [(z, .445 + .018 * math.cos((z - .02) * 9)) for z in np.linspace(-.17, .24, 5)]; back = [(-.225 - .055 * i - .008 * i * i * .5, .56 + .105 * i) for i in range(4)]; R = rnd(3)
    ang = [math.atan2(-.018 * 9 * math.sin((z - .02) * 9), 1) for z, _ in seat]
    if L:
        for (z, y), a in zip(seat, ang): c = lin(0x9c6b41) * R.uniform(.86, 1.12); bx((0, 0, 0), (W, .032, .072), 'wood', c, r=.008, M=mv(0, y, z) @ rx(-a))
        for z, y in back: c = lin(0x9c6b41) * R.uniform(.86, 1.12); bx((0, 0, 0), (W, .080, .030), 'wood', c, r=.008, M=mv(0, y, z) @ rx(-.17))
    else:
        bx((0, .44, .03), (W, .035, .46), 'wood', 0x9c6b41); bx((0, 0, 0), (W, .42, .03), 'wood', 0x9c6b41, M=mv(0, .72, -.30) @ rx(-.17))
        for x in (-.78, .78): bx((x, .22, -.03), (.05, .42, .50), 'metal', iron)
        return
    for x in (-.78, 0, .78) if L == 2 else (-.78, .78):
        end = x != 0
        strap([(x, .02, .26), (x, .16, .215), (x, .33, .235), (x, .418, .245), (x, .425, .06), (x, .405, -.13), (x, .50, -.20), (x, .72, -.275), (x, .93, -.375)], .05, .022, 'metal', iron, 5)
        strap([(x, .02, -.33), (x, .16, -.235), (x, .30, -.19), (x, .41, -.13)], .05, .022, 'metal', iron, 4)
        if end:
            strap([(x, .425, .225), (x, .56, .255), (x, .655, .22), (x, .665, .05), (x, .635, -.12), (x, .63, -.24)], .05, .020, 'metal', iron, 4)
            if L == 2: pipe([(x, .45, .02), (x, .52, .10), (x, .60, .05), (x, .56, -.03), (x, .52, .02)], .008, 'metal', iron, 5, 4)
        for z in (.26, -.33): bx((x, .012, z), (.09, .024, .09), 'metal', iron, r=.004) if L else None


@lev
def bin(level):
    """A steel litter bin with a rain hood."""
    col = 0x1f5a5c; R = .27; H = .84
    if L == 2:
        turn([(.225, .06), (.225, .80), (.215, .80), (.215, .10), (.0001, .10)], 18, 'rubber', 0x1c1d1f)
        for i in range(26):
            a = i / 26 * TAU; M = ry(a); s = strap([(0, .05, R - .02), (0, .30, R), (0, .62, R), (0, .80, R + .035)], .036, .007, 'metal', col, 3, up=(0, 0, 1)); s.move(M)
        for y, r in ((.07, R - .012), (.45, R + .001), (.80, R + .03)): turn([(r, y - .018), (r + .010, y - .018), (r + .010, y + .018), (r, y + .018), (r, y - .018)], 26, 'metal', col, smooth=30)
    else: turn([(R - .02, .04), (R, .30), (R, .62), (R + .035, .82), (.21, .82), (.20, .55), (.0001, .55)][:: 1 if L else 2], 16, 'metal', col)
    turn([(R - .02, 0), (R - .02, .05), (.0001, .05)], 16, 'metal', 0x17393b) if L else None
    if L:
        for i in range(4): a = i * PI / 2 + PI / 4; rod((math.cos(a) * (R + .012), .80, math.sin(a) * (R + .012)), (math.cos(a) * (R - .01), 1.06, math.sin(a) * (R - .01)), .011, 'metal', col, 6)
    turn([(R + .03, 1.03), (R + .035, 1.05), (R, 1.10), (R * .7, 1.145), (R * .3, 1.17), (.0001, 1.175)], 20, 'metal', col); turn([(.0001, 1.04), (R + .03, 1.03)][::-1], 20, 'metal', 0x143a3c) if L else None
    if L == 2: bx((0, .58, R + .012), (.15, .15, .006), 'paint', 0xf1f0ea, r=0); lettering('KEEP IT', .036, 0x1f5a5c, mv(0, .605, R + .0155)); lettering('CLEAN', .036, 0x1f5a5c, mv(0, .56, R + .0155))


@lev
def hydrant(level):
    c, top = 0xe0ad1f, 0xb9bfc3
    turn([(.165, 0), (.165, .035), (.115, .04), (.115, .10), (.150, .105), (.150, .135), (.108, .14), (.100, .20), (.098, .50), (.112, .53), (.135, .535), (.135, .565), (.115, .57)][:: 1 if L else 3], 18, 'paint', c)
    turn([(.118, .57), (.118, .60), (.104, .66), (.070, .71), (.035, .735), (.035, .76), (.0001, .762)][:: 1 if L else 3], 16, 'paint', top)
    if L == 2: lathe([(.024, .76), (.024, .80), (.0001, .802)], 5, 'metal', 0x9a9fa4, axis='y')
    for M, r in ((ry(PI / 2), .044), (ry(-PI / 2), .044), (ry(0), .062)):
        if not L and r < .05: continue
        lathe([(r * .92, .08), (r * .92, .135), (r * 1.25, .14), (r * 1.25, .185), (r * 1.05, .20), (.0001, .205)], at(14, 8, 5), 'paint', c, mv(0, .43, 0) @ M, axis='z')
        if L == 2: lathe([(.018, .20), (.018, .235), (.0001, .236)], 5, 'metal', 0x9a9fa4, mv(0, .43, 0) @ M, axis='z')
    if L == 2:
        for y, r in ((.022, .145), (.12, .134), (.55, .122)):
            for i in range(8): a = (i + .5) * TAU / 8; lathe([(.012, -.020), (.012, .026), (.0001, .027)], 6, 'metal', 0x8b7a3a, mv(math.cos(a) * r, y, math.sin(a) * r), axis='y')
        for s in (-1, 1): pipe([(s * .10, .52, .05), (s * .12, .40, .085), (s * .155, .39, .055), (s * .175, .42, .03)], .005, 'metal', 0x8b9095, 4, 4)


@lev
def meter(level):
    """A single-space parking meter with a card slot and a little screen."""
    turn([(.075, 0), (.075, .012), (.040, .03), (.030, .05), (.030, 1.02), (.042, 1.04), (.042, 1.10)][:: 1 if L else 2], 12, 'metal', 0x7f868c)
    if not L: bx((0, 1.26, 0), (.17, .34, .13), 'metal', 0x4a5258); return
    prof = [(-.085, 1.10), (.085, 1.10), (.098, 1.20), (.098, 1.36)] + [(math.cos(a) * .098, 1.36 + math.sin(a) * .10) for a in np.linspace(.3, PI - .3, at(7, 3, 1))] + [(-.098, 1.36), (-.098, 1.20)]
    plate(prof, .125, 'metal', 0x4a5258, mv(0, 0, -.0625), r=at(.018, 0, 0), seg=2)
    if L == 2:
        bx((0, 1.375, .060), (.125, .075, .012), 'glass', 0x20302c, r=.003); bx((0, 1.375, .0665), (.10, .05, .002), 'sign', 0x4a7a5c, r=0); lettering('0:45', .038, 0x0d1a12, mv(0, 1.375, .068), depth=.001)
        bx((-.035, 1.285, .063), (.055, .012, .012), 'metal', 0x14171a, r=0); bx((.042, 1.283, .063), (.010, .035, .012), 'chrome', 0xd8dbde, r=.002)
        for i in range(3): turn([(.010, 0), (.009, .008), (.0001, .009)], 8, 'paint', (0x2e9e58, 0xf0c419, 0xc8352b)[i], mv(-.035 + i * .035, 1.235, .0615) @ rx(PI / 2))
        bx((0, 1.17, .063), (.13, .07, .004), 'paint', 0x1d6fb0, r=0); lettering('PAY HERE', .024, 0xffffff, mv(0, 1.17, .0655), depth=.001); lathe([(.016, 0), (.016, .01), (.0001, .011)], 10, 'chrome', 0xc9ccd0, mv(0, 1.20, -.064) @ ry(PI))


@lev
def newsbox(level):
    """A newspaper box on a pedestal: The Biscayne Star."""
    with gather() as g:
        bx((0, .60, 0), (.50, .62, .42), 'paint', 0xffffff, r=.018); bx((0, .955, -.03), (.50, .10, .36), 'paint', 0xffffff, r=.02, taper=(1, .72))
    g.set(tint=1.0)
    bx((0, .155, 0), (.12, .30, .12), 'metal', 0x3a3f44); bx((0, .012, 0), (.40, .024, .36), 'metal', 0x3a3f44)
    bx((0, .66, .213), (.40, .40, .012), 'metal', 0x2b2f33, r=.006) if L else None
    bx((0, .67, .219), (.33, .31, .008), 'glass', 0x8f9aa0, r=0) if L else None
    if L == 2:
        bx((0, .64, .2245), (.25, .20, .002), 'paint', 0xe9e4d6, r=0); lettering('BISCAYNE', .036, 0x1a1a1a, mv(0, .715, .2265)); lettering('STAR', .036, 0x1a1a1a, mv(0, .68, .2265)); bx((-.05, .605, .2265), (.12, .10, .001), 'paint', 0xc98d5a, r=0)
        for i in range(5): bx((.068, .645 - i * .02, .2265), (.08, .006, .001), 'paint', 0x6d6a64, r=0)
        rod((-.10, .845, .235), (.10, .845, .235), .009, 'chrome', 0xcfd3d6, 8); [bx((s * .10, .845, .225), (.016, .02, .03), 'chrome', 0xcfd3d6, r=0) for s in (-1, 1)]
        bx((0, 1.03, .06), (.16, .13, .16), 'metal', 0x8f959a, r=.012); bx((0, 1.05, .141), (.022, .004, .004), 'metal', 0x111214, r=0); bx((.045, 1.02, .141), (.03, .04, .006), 'chrome', 0xcfd3d6, r=.004)
        lettering('STAR', .10, 0xffffff, mv(0, .40, .2115)); lettering('25c', .03, 0x111214, mv(-.04, 1.02, .1405), depth=.001)


@lev
def mailbox(level):
    """A round-topped letter box."""
    c = 0x1b4f7c; n = at(9, 4, 2)
    arc = [(math.cos(a) * .27, 1.02 + math.sin(a) * .27) for a in np.linspace(0, PI, n + 1)]
    plate([(-.27, .28), (.27, .28)] + arc, .50, 'paint', c, mv(0, 0, -.25), r=at(.014, 0, 0), seg=1)
    for x in (-.21, .21):
        for z in (-.18, .18): bx((x, .15, z), (.055, .30, .055), 'metal', 0x173f63, r=.004) if L else None
    if not L: bx((0, .14, 0), (.4, .28, .3), 'metal', 0x173f63); return
    bx((0, 1.03, .262), (.42, .16, .045), 'paint', c, r=.015); bx((0, 1.09, .285), (.34, .02, .03), 'metal', 0x9aa0a6, r=.006); bx((0, .62, .254), (.40, .40, .010), 'paint', c, r=.004)
    bx((0, .84, .2535), (.50, .05, .008), 'paint', 0xf2efe6, r=0); bx((0, .79, .2535), (.50, .025, .008), 'paint', 0xd8463c, r=0)
    if L == 2: lettering('MAIL', .13, 0xf2efe6, mv(0, .65, .260)); lettering('SUNSHINE POST', .036, 0xf2efe6, mv(0, .53, .260)); lathe([(.016, 0), (.016, .008), (.0001, .009)], 10, 'chrome', 0xc9ccd0, mv(.15, .47, .259)); [bx((s * .275, .60, 0), (.012, .10, .30), 'paint', 0xf2efe6, r=0) for s in (-1, 1)]


def poster(w, h, M, R, slot='sign', words=('SUNSET TOURS', 'EVERY NIGHT AT SEVEN')):
    """A lit advertisement: a retro sun over the sea with palms."""
    with gather() as g:
        rows = at(9, 4, 2); V, F, C = [], [], []; sky = [lin(c) for c in (0x3b2a78, 0xa8458f, 0xf2716a, 0xffb866)]
        for j in range(rows + 1): t = 1 - j / rows; c = np.array([np.interp(t, (0, .33, .66, 1), [k[i] for k in sky]) for i in range(3)]); V += [(-w / 2, -h / 2 + h * j / rows, 0), (w / 2, -h / 2 + h * j / rows, 0)]; C += [c, c]
        F = [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(rows)]; Part(V, F, slot, np.array(C), smooth=0)
        if L:
            bx((0, -h * .36, .001), (w, h * .28, .001), slot, 0x1b3f73, r=0); r = w * .30; n = at(20, 10, 6)
            Part([(math.cos(a) * r, -h * .22 + max(0, math.sin(a)) * r, .003) for a in np.linspace(0, PI, n)], [tuple(range(n))], slot, 0xffe9a0)
            for k in range(3 if L == 2 else 1): bx((0, -h * .27 - k * h * .045, .0025), (r * (1.5 - .4 * k), h * .012, .001), slot, 0xffb866, r=0)
        if L == 2:
            for x, k in ((-w * .34, 1), (w * .36, .8)):
                q = [V3(x, -h * .30, .004), V3(x + .03 * k, 0, .004), V3(x + .09 * k * np.sign(-x), h * .16 * k, .004)]; sweep(spline(q, 4), [(-.012, -.0005), (.012, -.0005), (.012, .0005), (-.012, .0005)], slot, 0x1c1238, up=(0, 0, 1), scale=lambda t: (1.2 - .6 * t, 1))
                for a in np.linspace(-.5, PI + .5, 8): e = q[-1]; d = V3(math.cos(a), math.sin(a) * .7, 0) * w * .17 * k; m = e + d * .55 + V3(0, .035, 0); o = V3(-d[1], d[0], 0) * .13; Part([e, m - o, e + d - V3(0, .03, 0), m + o], [(0, 1, 2, 3)], slot, 0x1c1238)
            text(words[0], w * .135, .002, slot, 0xffffff, mv(0, h * .37, .004), res=2); text(words[1], w * .058, .002, slot, 0xffe9c0, mv(0, h * .28, .004), res=2)
    for p in g:  # flat pictures must look at the reader
        p.F = [f if np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]])[2] >= -1e-9 else f[::-1] for f in p.F]
    return g.move(M)


@lev
def bus_stop(level):
    """A glass shelter 4.2 m long with a bench, a lit poster and the stop sign. Open towards +z."""
    W, D, H = 4.2, 1.55, 2.45; fr = 0x3b4247
    posts = [(-W / 2 + .12, -D / 2 + .08), (W / 2 - .12, -D / 2 + .08), (-.55, -D / 2 + .08), (-W / 2 + .12, D / 2 - .35), (W / 2 - .12, D / 2 - .35)]
    for x, z in posts if L else posts[:2] + posts[3:]: bx((x, H / 2, z), (.09, H, .09), 'metal', fr, r=.010); (bx((x, .02, z), (.2, .035, .2), 'metal', fr, r=.004) if L == 2 else None)
    P = [[(x, H + .04 + .16 * math.sin((z / D + .5) * PI * .82 + .15) + .05 * (z / D + .5), z * 1.16) for x in np.linspace(-W / 2 - .06, W / 2 + .06, at(2, 2, 2))] for z in np.linspace(-D / 2, D / 2, at(11, 5, 3))]
    top = np.array(P); under = top - np.array([0, .055, 0]); a = grid(top, 'paint', 0xf1efe8, smooth=60); b = grid(under, 'paint', 0xd9d6cd, flip=True, smooth=60)
    rim = np.concatenate([top[:, 0], top[::-1, -1]]); lo = np.concatenate([under[:, 0], under[::-1, -1]]); e = grid(np.stack([np.concatenate([lo, lo[:1]]), np.concatenate([rim, rim[:1]])]), 'paint', 0x2f9a9c, smooth=30)
    for p, s in ((a, 1), (b, -1)):  # look up, look down
        p.F = [f if np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]])[1] * s > 0 else f[::-1] for f in p.F]
    c = e.V.mean(0)
    e.F = [f if np.cross(e.V[f[1]] - e.V[f[0]], e.V[f[2]] - e.V[f[0]]) @ (e.V[f[0]] - c) > 0 else f[::-1] for f in e.F]
    bx((0, H - .05, D / 2 - .35), (W - .15, .09, .07), 'metal', fr, r=.008); bx((0, H - .05, -D / 2 + .08), (W - .15, .09, .07), 'metal', fr, r=.008)
    for x0, x1 in ((-W / 2 + .17, -.60), (-.50, W / 2 - .17)):  # the back: painted louvres, so the breeze gets through
        xm, w = (x0 + x1) / 2, x1 - x0; n = at(15, 7, 2)
        for i in range(n): bx((0, 0, 0), (w, .80 / n if L == 2 else 1.1 / n, .014), 'paint', 0x2f9a9c if i % 5 != 4 or L < 2 else 0xf1efe8, r=0, M=mv(xm, .42 + 1.78 * (i + .5) / n, -D / 2 + .08) @ rx(-.55))
        if L == 2: [bx((x, 1.30, -D / 2 + .055), (.03, 1.86, .02), 'metal', fr, r=0) for x in (x0 + .02, xm, x1 - .02)]
    # the end wall with the poster, lit from inside
    bx((W / 2 - .12, 1.28, -.13), (.16, 1.95, 1.06), 'metal', fr, r=.02)
    for s in (1, -1): poster(.90, 1.74, mv(W / 2 - .12 + s * .083, 1.28, -.13) @ ry(s * PI / 2), rnd(1), words=('SUNSET TOURS', 'EVERY NIGHT AT SEVEN') if s > 0 else ('CAFE CORAL', 'OPEN TILL LATE'))
    # bench
    for i in range(4 if L == 2 else 1): z = -.40 + (i * .10 if L == 2 else .15); bx((-.45, .46, z), (2.5, .035, .085 if L == 2 else .38), 'wood', 0x9c6b41, r=.008)
    for x in (-1.5, -.45, .6): bx((x, .22, -.26), (.05, .44, .30), 'metal', fr, r=.006) if L else None
    if L == 2: [strap([(x, .47, -.40), (x, .62, -.36), (x, .66, -.24), (x, .62, -.12), (x, .47, -.10)], .04, .014, 'metal', fr, 4) for x in (-.97, .08)]
    if L: bx((0, H - .02, -.1), (W * .7, .035, .10), 'lamp', 0xfff0d0, r=0)
    # the stop sign on its own pole
    x = -W / 2 - .55; rod((x, 0, .45), (x, 2.85, .45), .032, 'metal', 0x8d9298, 8)
    if L: turn([(.09, 0), (.09, .015), (.035, .03)], 10, 'metal', 0x8d9298, mv(x, 0, .45))
    bx((x + .24, 2.55, .45), (.44, .56, .02), 'paint', 0x17618e, r=.004)
    if L == 2:
        for s in (1, -1): M = mv(x + .24, 2.55, .45 + s * .0115) @ (ry(0) if s > 0 else ry(PI)); lettering('BUS', .17, 0xffffff, M @ mv(0, .15, 0)); lettering('5  17  88', .075, 0xffd23a, M @ mv(0, -.02, 0)); lettering('BAYLINE', .06, 0xffffff, M @ mv(0, -.18, 0))
        bx((x, 1.45, .49), (.30, .42, .02), 'metal', fr, r=.004); bx((x, 1.45, .502), (.26, .38, .004), 'paint', 0xf2f0e8, r=0); [bx((x - .02, 1.59 - i * .045, .505), (.18 - .03 * (i % 3), .010, .001), 'paint', 0x35506a if i else 0xc8352b, r=0) for i in range(7)]


@lev
def bollard(level):
    """A cast bollard with a lit collar, 0.95 m."""
    c = 0x2e383d
    turn([(.135, 0), (.135, .03), (.105, .06), (.092, .12), (.088, .70), (.100, .715), (.100, .735), (.070, .74)][:: 1 if L else 3], 14, 'metal', c)
    turn([(.074, .74), (.074, .82)], 14, 'lamp', 0xffdca6); turn([(.070, .82), (.104, .825), (.104, .85), (.085, .90), (.045, .935), (.0001, .945)][:: 1 if L else 2], 14, 'metal', c)
    if L == 2: [bx((math.cos(a) * .082, .78, math.sin(a) * .082), (.012, .085, .012), 'metal', c, r=0) for a in np.linspace(0, TAU, 5)[:4] + .4]; turn([(.094, .20), (.097, .20), (.097, .235), (.094, .235)], 14, 'paint', 0xd8d3c4, smooth=30)


@lev
def bike_rack(level):
    """Four steel hoops on two rails, 2.4 m."""
    if not L:
        for x in (-.9, -.3, .3, .9): sweep([(x, 0, -.33), (x, .80, -.24), (x, .80, .24), (x, 0, .33)], circle(.028, 3), 'metal', GALV, up=(1, 0, 0))
        for z in (-.33, .33): bx((0, .018, z), (2.3, .036, .07), 'metal', 0x9da2a7)
        return
    for x in (-.9, -.3, .3, .9): pipe([(x, 0, -.33), (x, .60, -.33), (x, .78, -.25), (x, .84, 0), (x, .78, .25), (x, .60, .33), (x, 0, .33)], .024, 'metal', GALV, 8, 4)
    for z in (-.33, .33): bx((0, .018, z), (2.3, .036, .07), 'metal', 0x9da2a7, r=.004)
    if L == 2: [lathe([(.014, .03), (.014, .046), (.0001, .047)], 6, 'metal', 0x6d7277, mv(x, 0, z), axis='y') for x in (-1.08, -.6, 0, .6, 1.08) for z in (-.33, .33)]


def wheel(M, r, tyre, rim=0xb9bec3, spokes=24, hub=.02, w=.02):
    """A bicycle wheel in the y-z plane, axle along x."""
    with gather() as g:
        lathe([(math.cos(a) * tyre + r - tyre, math.sin(a) * tyre) for a in np.linspace(0, TAU, at(8, 5, 4) + 1)], at(30, 14, 8), 'rubber', 0x1b1b1d, axis='x', smooth=60)
        if L: lathe([(r - tyre * 1.7, -w / 2), (r - tyre * 1.4, -w / 2), (r - tyre * 1.4, w / 2), (r - tyre * 1.7, w / 2), (r - tyre * 1.7, -w / 2)], at(30, 14, 8), 'chrome', rim, axis='x', smooth=30)
        rod((-.05, 0, 0), (.05, 0, 0), hub, 'chrome', rim, 8) if L else None
        for i in range(spokes if L == 2 else 8 if L else 0): a = i * TAU / (spokes if L == 2 else 8); s = (-1) ** i * .024; rod((s, math.sin(a + .25 * (-1) ** (i // 2)) * hub, math.cos(a + .25 * (-1) ** (i // 2)) * hub), (0, math.sin(a) * (r - tyre * 1.6), math.cos(a) * (r - tyre * 1.6)), .0014 if L == 2 else .003, 'metal', 0xc9cdd1, 3, caps=False)
    return g.move(M)


@lev
def bike(level):
    """A beach cruiser with fat cream tyres, a basket and swept handlebars, leaning on its stand. Looks along +z."""
    r = .33; ax = 1.12; paint = []
    if not L:
        for z in (ax / 2, -ax / 2):
            for f in (0, 1): q = lathe([(.27, .012), (.345, .012)], 8, 'rubber', 0xe6ddc6, mv(0, r, z), axis='x'); q.V[:, 0] *= -1 if f else 1; q.F = [g[::-1] for g in q.F] if f else q.F
        for a, b in (((0, .80, .40), (0, .30, -.10)), ((0, .30, -.10), (0, .82, -.25)), ((0, .78, .38), (0, .68, -.20)), ((0, .30, -.10), (0, r, -ax / 2)), ((0, .95, .36), (0, r, ax / 2)), ((-.30, .98, .22), (.30, .98, .22))): sweep([a, b], circle(.020, 3), 'paint', 0xffffff).tint = 1.0
        bx((0, .95, -.28), (.17, .06, .26), 'rubber', 0x6b4128); bx((0, .87, .58), (.36, .24, .24), 'wood', 0xb08a52); return
    with gather() as all_:
        for z in (ax / 2, -ax / 2): wheel(mv(0, r, z), r, .028, spokes=20)
        for p in all_:
            if p.slot == 'rubber': p.C[:] = lin(0xe6ddc6)
        bb, st, hd, hl, ra, fa = V3(0, .30, -.10), V3(0, .74, -.24), V3(0, .86, .36), V3(0, .70, .41), V3(0, r, -ax / 2), V3(0, r, ax / 2)
        with gather() as g:
            pipe([hl, hl + (bb - hl) * .4 + V3(0, .03, 0), bb], .019, 'paint', 0xffffff, 8, 4); pipe([hd - V3(0, .03, 0), V3(0, .80, .1), V3(0, .66, -.17)], .017, 'paint', 0xffffff, 8, 4); rod(bb, st, .016, 'paint', 0xffffff, 8); rod(hl - V3(0, .03, -.01), hd + V3(0, .02, -.005), .022, 'paint', 0xffffff, 8)
            for s in (-1, 1):
                rod(bb + V3(s * .03, 0, 0), ra + V3(s * .055, 0, 0), .010, 'paint', 0xffffff, 6); rod(st + V3(s * .015, -.05, 0), ra + V3(s * .055, 0, 0), .009, 'paint', 0xffffff, 6); pipe([hl + V3(s * .045, -.03, .01), hl + V3(s * .055, -.18, .06), fa + V3(s * .055, 0, 0)], .012, 'paint', 0xffffff, 6, 3)
            for z, a0, a1 in ((ax / 2, .15, 2.2), (-ax / 2, .3, 2.9)):  # mudguards
                if L: aa = np.linspace(a0, a1, at(12, 6, 3)); P = np.array([[(x, r + math.sin(a) * (r + .022 - abs(x) * .3), z + math.cos(a) * (r + .022 - abs(x) * .3) * 1) for x in (-.032, 0, .032)] for a in aa]); cloth(P, 0xffffff, 1.0, .003, 'paint')
        g.set(tint=1.0)
        rod(st, st + V3(0, .16, -.05), .013, 'chrome', 0xcfd3d6, 8); sd = st + V3(0, .20, -.05)
        s = ball(sd, .1, 'rubber', 0x6b4128, 10, (1, .42, 1.35)); s.V[:, 0] *= np.interp(s.V[:, 2], (sd[2] - .1, sd[2] + .13), (1.15, .35))
        rod(hd, hd + V3(0, .10, -.03), .012, 'chrome', 0xcfd3d6, 8); b = hd + V3(0, .10, -.03)
        for s in (-1, 1): pipe([b, b + V3(s * .08, .05, .05), b + V3(s * .22, .08, .02), b + V3(s * .31, .05, -.14), b + V3(s * .32, .04, -.22)], .011, 'chrome', 0xcfd3d6, 7, 4); rod(b + V3(s * .316, .043, -.16), b + V3(s * .322, .038, -.27), .017, 'rubber', 0x6b4128, 8)
        if L:
            lathe([(.085, .045), (.092, .045), (.092, .05), (.085, .05), (.085, .045)], at(20, 10, 6), 'chrome', 0xcfd3d6, mv(0, .30, -.10), axis='x'); bx((.075, .335, -.33), (.012, .07, .46), 'paint', 0xffffff, r=.006, tint=1.0)
            for s in (-1, 1): rod((s * .05, .30, -.10), (s * .06, .30 - s * .15, -.10 + s * .06), .008, 'chrome', 0xcfd3d6, 6); bx((s * .11, .30 - s * .15, -.10 + s * .06), (.09, .02, .07), 'rubber', 0x202022, r=.004)
            rod((.05, .30, -.18), (.17, .015, -.24), .008, 'chrome', 0xcfd3d6, 6)
            c = V3(0, .86, .585)  # the basket
            for y, w, d in ((.12, .20, .13), (.04, .185, .12), (-.05, .17, .11), (-.12, .155, .10)) if L == 2 else ((.12, .20, .13), (-.12, .155, .10)): pipe([c + V3(w, y, d), c + V3(w, y, -d), c + V3(-w, y, -d), c + V3(-w, y, d)], .006, 'wood', 0xb08a52, 5, 2, closed=True)
            for i in range(20 if L == 2 else 8): a = i * TAU / (20 if L == 2 else 8); x, z = math.copysign(min(1, abs(math.cos(a)) * 1.35), math.cos(a)), math.copysign(min(1, abs(math.sin(a)) * 1.35), math.sin(a)); rod(c + V3(x * .20, .12, z * .13), c + V3(x * .155, -.12, z * .10), .004, 'wood', 0xb08a52, 4)
            ball(hd + V3(0, -.05, .06), .035, 'chrome', 0xd9dcdf, 10); ball((0, .62, -ax / 2 - .27), .02, 'glass', 0xa01818, 8)
    all_.move(rz(-.09))


@lev
def scooter(level):
    """A classic motor scooter: curved legshield, round lamp, two saddles. Tint = paint. Looks along +z."""
    if not L:
        for q in (bx((0, .52, -.50), (.38, .42, .80), 'paint', 0xffffff), bx((0, .66, .36), (.42, .72, .05), 'paint', 0xffffff, M=mv(0, .66, .36) @ rx(.13) @ mv(0, -.66, -.36)), bx((0, .245, .06), (.38, .04, .50), 'paint', 0xffffff), bx((0, 1.03, .36), (.18, .15, .20), 'paint', 0xffffff)): q.tint = 1.0
        for z in (.47, -.62): lathe([(.0001, -.05), (.218, -.05), (.218, .05), (.0001, .05)], 7, 'rubber', 0x2a2a2c, mv(0, .218, z), axis='x')
        bx((0, .77, -.36), (.28, .08, .60), 'rubber', 0x7a4526); bx((0, 1.06, .28), (.66, .03, .05), 'chrome', 0xc9cdd1); return
    with gather() as g:
        with gather() as body:
            # legshield and floor in one bent sheet
            n = at(10, 5, 3); prof = [(.40, .99), (.375, .86), (.345, .70), (.325, .50), (.30, .33), (.20, .25), (.02, .235), (-.16, .24)]; pz = spline([(0, y, z) for z, y in prof], at(4, 2, 1)); P = []
            for q in pz:
                y, z = q[1], q[2]; w = .235 if y > .32 else .21; w *= min(1, .55 + (1.05 - y) * 2.6) if y > .84 else 1; P.append([(x * w, y + (.02 * (1 - x * x) if y > .32 else 0), z - (.10 * x * x if y > .32 else 0)) for x in np.linspace(-1, 1, n + 1)])
            cloth(np.array(P)[::-1], 0xffffff, 1, .02, 'paint', smooth=60)
            if L: pipe([(0, .55, .40), (0, .80, .42), (0, .97, .385)], lambda t: .055 - .015 * abs(t - .5), 'paint', 0xffffff, 10, 4)
            # rear body, two swelling cowls
            rows = []; m = at(16, 10, 6)
            for t in np.linspace(0, 1, at(12, 7, 4)):
                z = -.12 - .80 * t; r = math.sin(min(1, .12 + t * 1.02) * PI) ** .55 if t < .97 else .1; w, hh = .20 * r + .03, .25 * r + .02; cy = .49 + .02 * t; rows.append([(math.cos(a) * w * (1 + .10 * abs(math.sin(a))), cy + math.sin(a) * hh * (1 if math.sin(a) > 0 else .72), z) for a in np.linspace(0, TAU, m + 1)[:-1]])
            b = grid(np.array(rows), 'paint', 0xffffff, wrap=True, smooth=70); outward(b)
            # front mudguard
            aa = np.linspace(-.1, PI * .92, at(10, 6, 3)); P = [[(x, .235 + math.sin(a) * (.255 - x * x * 5), .47 + math.cos(a) * (.255 - x * x * 5)) for x in np.linspace(-.082, .082, at(5, 3, 2))] for a in aa]; cloth(np.array(P), 0xffffff, 1, .006, 'paint', smooth=70)
            ball((0, 1.03, .36), .085, 'paint', 0xffffff, 14, (1, .85, 1.0))
        body.set(tint=1.0)
        for z in (.47, -.62): lathe([(math.cos(a) * .048 + .17, math.sin(a) * .045) for a in np.linspace(0, TAU, at(9, 5, 4) + 1)], at(24, 12, 7), 'rubber', 0x1a1a1c, mv(0, .218, z), axis='x', smooth=60); lathe([(.0001, -.04), (.07, -.045), (.125, -.03), (.125, .03), (.07, .045), (.0001, .04)], at(16, 8, 5), 'chrome', 0xc9cdd1, mv(0, .218, z), axis='x')
        lathe([(.066, 0), (.060, .018), (.03, .03), (.0001, .034)], at(16, 8, 5), 'glass', 0xdfe6ea, mv(0, 1.035, .435), axis='z', smooth=180); lathe([(.074, -.03), (.074, .004), (.064, .010)], at(16, 8, 5), 'chrome', 0xd9dcdf, mv(0, 1.035, .435), axis='z') if L else None
        for s in (-1, 1):
            pipe([(0, 1.05, .33), (s * .16, 1.07, .30), (s * .30, 1.06, .245)], .016, 'chrome', 0xc9cdd1, 8, 3); rod((s * .22, 1.068, .285), (s * .345, 1.055, .225), .020, 'rubber', 0x1c1c1e, 8)
            if L: rod((s * .20, 1.08, .30), (s * .29, 1.28, .27), .006, 'chrome', 0xc9cdd1, 5); M = mv(s * .30, 1.30, .27) @ ry(PI); lathe([(.056, 0), (.050, .018), (.0001, .022)], at(14, 8, 5), 'chrome', 0xd9dcdf, mv(s * .30, 1.30, .262), axis='z'); lathe([(.052, 0), (.0001, .001)], at(14, 8, 5), 'glass', 0x9fb0b8, M @ mv(0, 0, .001) @ mv(0, 0, .008), axis='z')
            if L == 2: pipe([(s * .19, 1.075, .33), (s * .27, 1.065, .32), (s * .33, 1.05, .28)], .005, 'chrome', 0xc9cdd1, 4, 3)
        for z, k in ((-.20, 1), (-.52, 1.05)):
            q = ball((0, .755, z), .15, 'rubber', 0x7a4526, 14, (.98 * k, .32, 1.02)); 
            if L == 2: pipe([(math.cos(a) * .148 * k, .752, z + math.sin(a) * .154) for a in np.linspace(0, TAU, 9)[:-1]], .006, 'chrome', 0xc9cdd1, 4, 3, closed=True)
        if L == 2:
            for x in (-.09, -.03, .03, .09): bx((x, .262, .06), (.022, .010, .30), 'rubber', 0x232326, r=.003)
            for i in range(5): bx((.215, .47 + i * .03, -.52), (.02, .010, .20 - i * .02), 'rubber', 0x2a2a2c, r=0)
            bx((0, .52, -.945), (.18, .12, .006), 'paint', 0xf2efe4, r=.004); lettering('MIA 27', .055, 0x1d5a86, mv(0, .52, -.949) @ ry(PI)); ball((0, .65, -.905), .042, 'glass', 0xb01c1c, 10, (1.2, .8, .6)); pipe([(.10, .30, -.35), (.16, .22, -.55), (.17, .24, -.90)], .024, 'chrome', 0xb9bdc1, 8, 3)
            pipe([(-.15, .60, .30), (-.17, .60, .30)], .01, 'chrome', 0xc9cdd1, 5, 2); rod((-.02, .17, -.05), (-.15, .008, -.10), .012, 'metal', 0x6d7277, 6); rod((.02, .17, -.05), (.15, .008, -.10), .012, 'metal', 0x6d7277, 6)
            for s in (-1, 1): pipe([(s * .20, .60, -.86), (s * .235, .56, -.6), (s * .235, .42, -.42), (s * .22, .33, -.30)], .007, 'chrome', 0xc9cdd1, 4, 3)


# ------------------------------------------------------------------------------------------------ cafes and shops

def chair(M, cushion=True):
    """A bistro chair of bent steel with a slatted seat."""
    fr = 0x2e3a3e
    with gather() as g:
        for s in (-1, 1):
            pipe([(s * .20, 0, .21), (s * .19, .43, .18), (s * .185, .455, .12), (s * .185, .455, -.17)], .011, 'metal', fr, 6, 3); pipe([(s * .20, 0, -.24), (s * .185, .44, -.18), (s * .175, .70, -.215), (s * .13, .86, -.245), (0, .90, -.25)], .011, 'metal', fr, 6, 3)
        if L == 2:
            for i in range(6): bx((0, .465, .165 - i * .066), (.39, .014, .052), 'wood', 0xb98a55, r=.004)
            for y in (.62, .70, .78): bx((0, y, -.205 - (y - .62) * .22), (.33 - (y - .62) * .3, .045, .012), 'wood', 0xb98a55, r=.004)
        else: bx((0, .465, 0), (.39, .02, .38), 'wood', 0xb98a55); bx((0, .72, -.222), (.32, .24, .015), 'wood', 0xb98a55)
        if cushion:
            c = bx((0, .492, -.005), (.37, .040, .36), 'fabric', 0xffffff, r=.018); c.tint = 1.0
    return g.move(M)


@lev
def cafe_set(level):
    """A round marble table laid for two and two chairs. Tint = cushions."""
    if not L:
        turn([(.35, .74), (.35, .765), (.0001, .765)], 9, 'stone', 0xe9e4da); bx((0, .37, 0), (.06, .74, .06), 'metal', 0x2e3a3e)
        for M in (mv(.66, 0, .10) @ ry(-PI / 2 - .15), mv(-.64, 0, -.08) @ ry(PI / 2 - .25)):
            bx((0, .45, 0), (.40, .05, .40), 'fabric', 0xffffff, M=M).tint = 1.0; bx((0, .70, -.20), (.38, .36, .03), 'wood', 0xc79a5c, M=M)
            for x in (-.17, .17): bx((x, .22, 0), (.025, .44, .38), 'metal', 0x2e3a3e, M=M)
        return
    turn([(.0001, .732), (.345, .732), (.355, .742), (.355, .756), (.348, .764), (.0001, .764)][:: 1 if L else 2], 28, 'stone', 0xe9e4da)
    turn([(.20, 0), (.20, .012), (.06, .035), (.032, .08), (.030, .62), (.06, .70), (.10, .732)][:: 1 if L else 3], 16, 'metal', 0x2e3a3e)
    chair(mv(.66, 0, .10) @ ry(-PI / 2 - .15)); chair(mv(-.64, 0, -.08) @ ry(PI / 2 - .25))
    if L == 2:
        for x, z in ((.17, .06), (-.18, -.05)):
            turn([(.0001, .765), (.075, .766), (.078, .772), (.0001, .770)], 14, 'stone', 0xf4f2ec, mv(x, 0, z)); turn([(.024, .772), (.036, .80), (.039, .832), (.036, .832), (.033, .802), (.0001, .795)], 12, 'stone', 0xf4f2ec, mv(x, 0, z)); turn([(.034, .822), (.0001, .822)][::-1], 10, 'paint', 0x3a2214, mv(x, 0, z)); pipe([(x + .036, .822, z), (x + .058, .815, z), (x + .054, .795, z), (x + .036, .792, z)], .004, 'stone', 0xf4f2ec, 4, 3)
        turn([(.0001, .765), (.034, .765), (.036, .80), (.026, .87), (.030, .90), (.027, .90), (.022, .87), (.0001, .80)], 12, 'glass', 0xa9c4c8, mv(.02, 0, -.17))
        bx((0, 0, 0), (.115, .15, .003), 'paint', 0x7b2f2a, r=0, M=mv(.03, .838, .16) @ ry(.3) @ rx(-.30)); bx((0, 0, 0), (.115, .15, .003), 'paint', 0xf3ead8, r=0, M=mv(.024, .838, .125) @ ry(.3) @ rx(.30))
        for x, z, a in ((.24, .16, .5), (-.25, .06, 2.0)): bx((0, .768, 0), (.10, .004, .10), 'fabric', 0xf5f1e6, r=0, M=mv(x, 0, z) @ ry(a))


def canopy(R, top, drop, n, segs, tint=1.0, valance=.16, alt=0xf6f1e6, sag=.05, col=0xffffff):
    """The cloth of a parasol: n panels stretched between ribs, with a hanging edge."""
    out = []
    for i in range(n):
        a0, a1 = i * TAU / n, (i + 1) * TAU / n; k = at(4, 2, 1); rows = []
        for t in np.linspace(.03, 1, segs + 1):
            row = []
            for u in np.linspace(0, 1, k + 1):
                a = a0 + (a1 - a0) * u; e = math.cos((u - .5) * (a1 - a0)) / math.cos((a1 - a0) / 2); r = R * t / max(1, e) * (1 / math.cos((a1 - a0) / 2)) * math.cos((a1 - a0) / 2) / math.cos((u - .5) * (a1 - a0))
                y = top - drop * (t ** 1.25) - sag * math.sin(u * PI) * t * t; row.append((math.sin(a) * r, y, math.cos(a) * r))
            rows.append(row)
        if valance and L:
            lo = []
            for u, q in zip(np.linspace(0, 1, k + 1), rows[-1]): lo.append((q[0] * 1.004, q[1] - valance * (1 - .28 * (1 - math.sin(u * PI))), q[2] * 1.004))
            rows.append(lo)
        c, tn = (col, tint) if i % 2 == 0 or alt is None else (alt, 0.0)
        out += cloth(np.array(rows), c, tn, .005, smooth=35)
    return out


@lev
def umbrella(level):
    """A big cafe parasol, 2.9 m across, on a stone foot."""
    canopy(1.48, 2.78, .52, 8, at(5, 2, 1)); rod((0, .06, 0), (0, 2.80, 0), .024, 'wood', 0xc79a63, 10)
    turn([(.27, 0), (.27, .05), (.25, .075), (.05, .085), (.045, .30), (.028, .31)][:: 1 if L else 2], 18, 'stone', 0xcfc8ba)
    if L:
        turn([(.045, 2.78), (.03, 2.81), (.018, 2.86), (.026, 2.89), (.0001, 2.93)], 10, 'wood', 0xc79a63)
        for i in range(8):
            a = i * TAU / 8; d = V3(math.sin(a), 0, math.cos(a)); rod(V3(0, 2.755, 0) + d * .03, V3(0, 2.248, 0) + d * 1.46, .008, 'wood', 0xb98a55, 5); 
            if L == 2: rod(V3(0, 2.10, 0) + d * .04, V3(0, 2.515, 0) + d * .74, .007, 'wood', 0xb98a55, 5)
        if L == 2: turn([(.026, 2.05), (.05, 2.06), (.05, 2.13), (.026, 2.14)], 10, 'wood', 0xc79a63); rod((.045, 1.1, 0), (-.045, 1.1, 0), .008, 'chrome', 0xc9cdd1, 6)


@lev
def awning(level):
    """Three metres of striped shop awning on a steel frame; hangs on a wall at z = 0 and joins the next one."""
    D, H, n = 1.5, 1.15, 10; w = 3 / n; k = at(5, 2, 1)
    for i in range(n):
        x0 = -1.5 + i * w; col, t = (0xffffff, 1.0) if i % 2 == 0 else (0xf7f3ea, 0.0); rows = []
        for v in np.linspace(0, 1, k + 1): rows.append([(x0 + u * w, H - (H - .24) * v - .05 * math.sin(v * PI), .02 + (D - .02) * v) for u in (0, 1)])
        cloth(np.array(rows), col, t, .004, smooth=35)
        m = at(5, 2, 1); lo = [(x0 + u * w, .02 + .07 * (abs(u - .5) * 2) ** 2.2 if L else .02, D + .012) for u in np.linspace(0, 1, m + 1)]; hi = [(x0 + u * w, .24, D + .004) for u in np.linspace(0, 1, m + 1)]
        cloth(np.array([hi, lo]), col, t, .004, smooth=35)
    if L:
        for y, z in ((H - .015, .03), (.225, D - .02)): bx((0, y, z), (3, .03, .03), 'metal', 0xc9ccce, r=0)
        for x in (-1.49, 0, 1.49): rod((x, .225, .02), (x, .225, D - .02), .013, 'metal', 0xc9ccce, 6); (rod((x, .225, D - .03), (x, .80, .02), .011, 'metal', 0xc9ccce, 6) if L == 2 else None)
        if L == 2: [bx((x, .225, .012), (.08, .12, .012), 'metal', 0xb5b9bc, r=.003) for x in (-1.44, 0, 1.44)]


# ------------------------------------------------------------------------------------------------ roofs and back yards

@lev
def ac_unit(level):
    """A rooftop condenser 1.25 x 1.0 x 0.95 with a fan under a guard."""
    c = 0xd6d2c4; W, H, D = 1.25, .98, .95
    if L: [bx((x, .05, 0), (.10, .10, D), 'wood', 0x8a7a62, r=.004) for x in (-.45, .45)]
    bx((0, .10 + H / 2, 0), (W - .06, H - .04, D - .06), 'metal', 0x4d5256, r=0)
    for x in (-1, 1):
        for z in (-1, 1): bx((x * (W / 2 - .04), .10 + H / 2, z * (D / 2 - .04)), (.08, H, .08), 'metal', c, r=.008)
    for y in (.14, .08 + H): bx((0, y, 0), (W, .08, D), 'metal', c, r=.010)
    m = at(13, 5, 0)
    for i in range(m):
        y = .22 + (H - .30) * i / max(1, m - 1)
        for s in (-1, 1): bx((0, 0, 0), (W - .14, .035 if L == 2 else .09, .012), 'metal', c, r=0, M=mv(0, y, s * (D / 2 - .025)) @ rx(-s * .5)); bx((0, 0, 0), (.012, .035 if L == 2 else .09, D - .14), 'metal', c, r=0, M=mv(s * (W / 2 - .025), y, 0) @ rz(s * .5))
    if L:
        y = .12 + H; turn([(.42, y), (.42, y + .07), (.40, y + .07), (.39, y + .002), (.0001, y + .002)], 22, 'metal', 0x2c3033)
        for i in range(5): Part([(math.cos(i * TAU / 5 + e) * r, y + .025 + dy, math.sin(i * TAU / 5 + e) * r) for r, e, dy in ((.07, 0, 0), (.37, -.1, -.008), (.37, .55, .016), (.07, .9, .01))], [(0, 3, 2, 1)], 'metal', 0x50565a)
        turn([(.08, y + .01), (.08, y + .05), (.0001, y + .055)], 10, 'metal', 0x6b7175)
        if L == 2:
            for r in (.12, .20, .28, .36): turn([(r, y + .070), (r + .006, y + .076), (r, y + .082), (r - .006, y + .076), (r, y + .070)], 20, 'metal', 0x9aa0a3)
            for i in range(4): a = i * PI / 4; rod((math.cos(a) * .41, y + .082, math.sin(a) * .41), (-math.cos(a) * .41, y + .082, -math.sin(a) * .41), .005, 'metal', 0x9aa0a3, 4)
            bx((.30, .42, D / 2 + .002), (.34, .44, .02), 'metal', c, r=.006); pipe([(.62, .30, .20), (.72, .30, .20), (.74, .10, .20), (.74, .02, .20)], .022, 'rubber', 0x2a2c2e, 7, 3); pipe([(.62, .24, .10), (.70, .24, .10), (.72, .06, .10), (.72, .02, .10)], .012, 'metal', 0xb87848, 6, 3)


@lev
def vent(level):
    """A spinning roof ventilator, 0.95 m."""
    turn([(.30, 0), (.30, .03), (.20, .05), (.17, .42), (.19, .44)][:: 1 if L else 2], 16, 'metal', 0x9da2a5); n = at(18, 9, 5)
    prof = [(.18, .44), (.265, .52), (.295, .64), (.265, .76), (.18, .85)]
    turn([(r * .86, h) for r, h in prof], 12, 'metal', 0x3a3f42) if L else turn(prof, 10, 'metal', 0xb9bec1)
    if L:
        for i in range(n): a = i * TAU / n; P = np.array([[(math.sin(a + e + (h - .64) * .9) * r * k, h, math.cos(a + e + (h - .64) * .9) * r * k) for e, k in ((0, 1.0), (.30, .88))] for r, h in prof]); cloth(P, 0xc3c7ca, 0, .002, 'metal', smooth=60)
    turn([(.185, .84), (.20, .855), (.19, .88), (.10, .92), (.0001, .935)], 16, 'metal', 0xb9bec1)


@lev
def water_tank(level):
    """A steel water tank on legs for a roof, 5.2 m."""
    c = 0xb9c3c4; R = 1.35
    for i in range(6 if L else 4): a = (i + .5) * TAU / (6 if L else 4); x, z = math.cos(a) * 1.15, math.sin(a) * 1.15; bx((x, .95, z), (.12, 1.9, .12), 'metal', 0x7c8488, r=.006); (bx((x, .02, z), (.3, .04, .3), 'concrete', 0xa8a296, r=0) if L else None)
    if L:
        for i in range(6): a, b = (i + .5) * TAU / 6, (i + 1.5) * TAU / 6; p, q = (math.cos(a) * 1.15, math.sin(a) * 1.15), (math.cos(b) * 1.15, math.sin(b) * 1.15); rod((p[0], .3, p[1]), (q[0], 1.7, q[1]), .018, 'metal', 0x7c8488, 5); rod((p[0], 1.7, p[1]), (q[0], .3, q[1]), .018, 'metal', 0x7c8488, 5)
    turn([(1.28, 1.86), (1.28, 1.95), (.0001, 1.95)][::-1], 6 if L else 4, 'metal', 0x7c8488); turn([(1.28, 1.86), (.0001, 1.86)][::-1], 6, 'metal', 0x6a7276); turn([(1.28, 1.86), (1.28, 1.96)], 12, 'metal', 0x7c8488)
    body = [(R, 1.95), (R, 4.55)]
    if L == 2: body = [(R - (.018 if j % 2 else 0), 1.95 + 2.6 * j / 26) for j in range(27)]
    t = turn(body, 30, 'metal', c, smooth=60); t.C *= (1 - .18 * np.exp(-(t.V[:, 1:2] - 1.95) / .5)); turn([(R + .04, 4.53), (R + .04, 4.60), (.9, 4.95), (.35, 5.18), (.0001, 5.22)], 24, 'metal', c)
    if L:
        turn([(.28, 5.05), (.28, 5.20), (.0001, 5.24)], 12, 'metal', 0x9aa3a5, mv(.55, -.05, 0)); pipe([(0, .1, 0), (0, 1.9, 0)], .06, 'metal', 0x7c8488, 8, 1)
        for x in (-.2, .2): rod((x, .3, R + .10), (x, 4.75, R + .10), .018, 'metal', 0x6c7478, 5)
        for i in range(at(15, 6, 0)): y = .5 + i * at(.3, .75, 1); rod((-.2, y, R + .10), (.2, y, R + .10), .012, 'metal', 0x6c7478, 4)


@lev
def satellite(level):
    """A roof satellite dish 1.1 m across."""
    rod((0, 0, 0), (0, .85, 0), .035, 'metal', 0x8d9298, 8); bx((0, .015, 0), (.5, .03, .5), 'metal', 0x8d9298, r=.004)
    M = mv(0, 1.02, .10) @ rx(-.75); n = at(6, 3, 2); prof = [(.0001 if i == 0 else .55 * i / n, .16 * (i / n) ** 2) for i in range(n + 1)]
    lathe(prof, at(24, 12, 7), 'paint', 0xdedcd4, M, axis='z', smooth=60); back = lathe(prof, at(24, 12, 7), 'paint', 0xc9c6bc, M @ mv(0, 0, -.012), axis='z', smooth=60); back.F = [f[::-1] for f in back.F]
    if L:
        lathe([(.55, .16), (.565, .165), (.565, .15), (.55, .148)], at(24, 12, 7), 'paint', 0xc9c6bc, M, axis='z'); f = M @ Vector((0, -.05, .52)); 
        for q in ((0, -.54, .15), (.42, .30, .14), (-.42, .30, .14)): rod((M @ Vector(q))[:], f[:], .010, 'metal', 0x9aa0a5, 5)
        lathe([(.03, .44), (.045, .47), (.045, .60), (.0001, .61)], 10, 'paint', 0xd9d6cc, M @ mv(0, -.05, 0), axis='z'); rod((0, .80, 0), (M @ Vector((0, 0, -.02)))[:], .045, 'metal', 0x7f858a, 8)


@lev
def dumpster(level):
    """A steel skip with two plastic lids."""
    c = 0x2f6b4f; W, D = 1.85, 1.30
    prof = [(-D / 2 + .10, .16), (D / 2 - .10, .16), (D / 2, .55), (D / 2, 1.12), (-D / 2, 1.36), (-D / 2, .55)]  # z, y
    plate([(-z, y) for z, y in prof], W, 'metal', c, mv(-W / 2, 0, 0) @ ry(PI / 2), r=at(.012, 0, 0), seg=1)
    if not L: return
    for x in (-.7, -.23, .23, .7): bx((x, .80, D / 2 + .02), (.06, .56, .05), 'metal', c, r=.006); bx((x, .90, -D / 2 - .02), (.06, .66, .05), 'metal', c, r=.006)
    for s in (-1, 1):
        bx((s * (W / 2 + .06), .80, .05), (.13, .16, .80), 'metal', c, r=.008); bx((s * (W / 2 + .125), .80, .05), (.004, .09, .70), 'metal', 0x14251c, r=0)
        a = math.atan2(.24, D); bx((0, 0, 0), (W / 2 - .02, .035, D + .10), 'rubber', 0x25282a, r=.012, M=mv(s * W / 4, 1.27, .01) @ rx(a)); 
        if L == 2: [bx((0, 0, 0), (.05, .02, D - .1), 'rubber', 0x2e3234, r=.004, M=mv(s * W / 4 + k * .22, 1.293, .01) @ rx(a)) for k in (-1, 0, 1)]
    bx((0, 1.12, D / 2 + .012), (W + .04, .07, .05), 'metal', c, r=.006)
    for x in (-.75, .75):
        for z in (-.42, .42): lathe([(.0001, -.03), (.075, -.03), (.08, -.02), (.08, .02), (.075, .03), (.0001, .03)], 10, 'rubber', 0x1b1b1d, mv(x, .08, z), axis='x'); bx((x, .15, z), (.10, .05, .10), 'metal', 0x4b5054, r=0)
    if L == 2: bx((-.40, .82, D / 2 + .003), (.52, .30, .004), 'paint', 0xe9e4d2, r=0); lettering('GULL WASTE', .075, 0x2f6b4f, mv(-.40, .87, D / 2 + .006)); lettering('305-555-0148', .05, 0x2f6b4f, mv(-.40, .765, D / 2 + .006)); bx((.45, .80, D / 2 + .003), (.20, .20, .004), 'paint', 0xe0b21e, r=0)


@lev
def crate(level):
    """A slatted fruit crate 0.6 x 0.32 x 0.42 with oranges."""
    c = 0xc49a62; W, H, D = .60, .32, .42; R = rnd(4)
    if L:
        for s in (-1, 1):
            for i in range(3): bx((0, .055 + i * .105, s * (D / 2 - .008)), (W, .085, .014), 'wood', lin(c) * R.uniform(.88, 1.1), r=.003); bx((s * (W / 2 - .008), .055 + i * .105, 0), (.014, .085, D - .03), 'wood', lin(c) * R.uniform(.88, 1.1), r=.003)
            for t in (-1, 1): bx((s * (W / 2 - .03), H / 2, t * (D / 2 - .03)), (.035, H, .035), 'wood', lin(c) * .8, r=0)
        bx((0, .012, 0), (W - .03, .014, D - .03), 'wood', lin(c) * .7, r=0); bx((0, .20, 0), (W - .04, .02, D - .04), 'wood', 0x5a3a1e, r=0)
        for i in range(at(5, 4, 0)):
            for j in range(at(4, 3, 0)): ball((-.20 + i * at(.10, .135, 1) + R.uniform(-.008, .008), .255 + R.uniform(-.01, .03), -.135 + j * at(.09, .13, 1) + (i % 2) * .02), .047 if L == 2 else .062, 'skin', lin(0xee8a1c) * R.uniform(.9, 1.1), at(8, 5, 4))
        if L == 2: lettering('SUN COAST', .06, 0x1d6a48, mv(0, .16, D / 2 + .0005)); 
    else: bx((0, H / 2, 0), (W, H, D), 'wood', c)


@lev
def barrier(level):
    """A concrete road barrier, 3 m, with reflectors."""
    prof = [(-.30, 0), (.30, 0), (.30, .08), (.17, .33), (.11, .81), (-.11, .81), (-.17, .33), (-.30, .08)]
    p = plate([(-x, y) for x, y in prof], 2.98, 'concrete', 0xc2bcb0, mv(-1.49, 0, 0) @ ry(PI / 2), r=at(.018, 0, 0), seg=1); k = np.clip(1 - p.V[:, 1:2] / .35, 0, 1); p.C *= 1 - .28 * k
    if L == 2:
        for x in (-1.1, 0, 1.1): bx((x, .845, 0), (.10, .07, .03), 'paint', 0xf0a41c, r=.006); bx((x, .845, 0), (.075, .05, .034), 'sign', 0xf6b93c, r=0)
        for x in (-.75, .75): pipe([(x - .08, .80, 0), (x - .07, .86, 0), (x + .07, .86, 0), (x + .08, .80, 0)], .010, 'metal', 0x7b5a3e, 5, 3)


@lev
def fence(level):
    """Three metres of chain link, 1.9 m high."""
    H = 1.9
    for x in (-1.5, 1.5): rod((x, 0, 0), (x, H + .06, 0), .030, 'metal', GALV, 8); (ball((x, H + .07, 0), .036, 'metal', GALV, 8) if L == 2 else None)
    for y in (H,) if L < 2 else (H, .10): rod((-1.5, y, 0), (1.5, y, 0), .021 if y > 1 else .004, 'metal', GALV, 7)
    g = at(.105, .25, .75); V, F = [], []; w = at(.0022, .004, .008)
    for s in (-1, 1):
        k = -H
        while k < 3:
            # the line x = -1.5 + k + y, cut to the frame
            y0, y1 = max(.08, -k), min(H, 3 - k)
            if y1 > y0 + .02:
                a, b = V3((-1.5 + k + y0) * s, y0, 0), V3((-1.5 + k + y1) * s, y1, 0); d = (b - a) / np.linalg.norm(b - a); o = V3(-d[1], d[0], 0) * w; z = V3(0, 0, w)
                n = len(V)
                if L == 2: V += [a + o, a - o * .5 + z, a - o * .5 - z, b + o, b - o * .5 + z, b - o * .5 - z]; F += [(n, n + 1, n + 4, n + 3), (n + 1, n + 2, n + 5, n + 4), (n + 2, n, n + 3, n + 5)]
                else: V += [a + o, a - o, b - o, b + o]; F += [(n, n + 1, n + 2, n + 3), (n + 3, n + 2, n + 1, n)]
            k += g
    p = Part(V, F, 'metal', 0xb9bec2, smooth=180 if L == 2 else 0); p.ao = 0
    if L == 2: outward(p)


@lev
def railing(level):
    """Three metres of painted steel railing, 1.07 m high."""
    c = 0xeceae2
    for x in (-1.5, 0, 1.5) if L else (-1.5, 1.5): bx((x, .54, 0), (.05, 1.08, .05), 'metal', c, r=.005); (bx((x, .006, 0), (.13, .012, .13), 'metal', c, r=0) if L == 2 else None)
    bx((0, 1.055, 0), (3.0, .04, .075), 'metal', c, r=.010); bx((0, .13, 0), (3.0, .035, .035), 'metal', c, r=0); (bx((0, .93, 0), (3.0, .03, .03), 'metal', c, r=0) if L else None)
    n = at(24, 12, 6)
    for i in range(n): x = -1.5 + (i + .5) * 3 / n; (rod((x, .13, 0), (x, .93, 0), .0085, 'metal', c, 5, caps=False) if L else bx((x, .55, 0), (.03, .84, .012), 'metal', c))


@lev
def pole(level):
    """A wooden utility pole, 10.8 m, with two crossarms, insulators and a transformer can."""
    H = 10.8; n = at(12, 7, 4); rows = at(14, 4, 1); R = rnd(8); P = []; C = []
    for j in range(rows + 1): t = j / rows; r = .165 - .055 * t; P.append([(math.cos(i * TAU / n) * r * (1 + (R.uniform(-.03, .03) if L == 2 else 0)), H * t, math.sin(i * TAU / n) * r) for i in range(n)])
    p = grid(np.array(P)[:, ::-1], 'bark', 0x77604a, wrap=True, smooth=60); p.C *= (1 - .35 * np.exp(-p.V[:, 1:2] / .6)); turn([(.112, H - .01), (.0001, H + .03)], 8, 'wood', 0x8a7358)
    for y, w in ((H - .55, 2.5), (H - 1.55, 2.1)):
        bx((0, y, .15), (w, .115, .095), 'wood', 0x8a7358, r=.006)
        if L == 2: [strap([(s * w * .32, y - .05, .15), (0, y - .60, .13)], .035, .006, 'metal', 0x8d9298, 1, up=(0, 0, 1)) for s in (-1, 1)]
        for x in (-w / 2 + .10, -w / 2 + .62, w / 2 - .62, w / 2 - .10) if L else (): rod((x, y + .05, .15), (x, y + .16, .15), .010, 'metal', 0x6d7277, 5); turn([(.030, y + .13), (.052, y + .15), (.040, y + .175), (.052, y + .19), (.034, y + .225), (.036, y + .25), (.0001, y + .26)][:: at(1, 2, 3)], 10, 'stone', 0x7a4a35 if y > H - 1 else 0x9fb5b0, mv(x, 0, .15))
    y = H - 3.1; turn([(.0001, y), (.25, y + .02), (.25, y + .84), (.27, y + .85), (.27, y + .89), (.10, y + .94), (.0001, y + .95)][:: 1 if L else 2], 16, 'metal', 0x9aa3a3, mv(0, 0, -.44))
    if L:
        for yy in (y + .15, y + .70): bx((0, yy, -.18), (.22, .06, .10), 'metal', 0x6d7277, r=0)
        for x in (-.11, .11): turn([(.025, y + .90), (.045, y + 1.0), (.025, y + 1.04), (.045, y + 1.08), (.022, y + 1.16), (.0001, y + 1.18)][:: 1 if L == 2 else 2], 8, 'stone', 0x7a4a35, mv(x, 0, -.44)); pipe([(x, y + 1.17, -.44), (x * 1.6, y + 1.45, -.25), (x * 3, y + 1.65, .10)], .006, 'rubber', 0x1b1b1d, 4, 4)
        pipe([(.13, .1, .09), (.13, 6.8, .07)], .022, 'metal', 0x8d9298, 6, 1); bx((.16, 1.55, .12), (.20, .30, .13), 'metal', 0x9aa3a3, r=.01); lathe([(.075, .185), (.075, .235), (.05, .27), (.0001, .275)], 12, 'glass', 0xb9c6c8, mv(.16, 1.60, 0)) if L == 2 else None
        if L == 2: [rod((s * .10, 2.6 + i * .45, 0), (s * .26, 2.6 + i * .45, 0), .009, 'metal', 0x6d7277, 5) for i in range(11) for s in ((-1) ** i,)]; bx((0, 2.1, .155), (.12, .18, .006), 'metal', 0xc9ccce, r=0)


@lev
def transformer(level):
    """A green pad-mounted transformer, 1.5 m high, with its warning plate."""
    c = 0x4f6b52
    bx((0, .05, 0), (1.75, .14, 1.60), 'concrete', 0xb5afa4, r=.02); bx((0, .74, -.18), (1.35, 1.24, .95), 'metal', c, r=.02); bx((0, .71, .46), (1.42, 1.18, .42), 'metal', c, r=.02); bx((0, 1.35, .10), (1.48, .07, 1.42), 'metal', c, r=.015, taper=(.97, .94))
    if not L: return
    bx((0, .70, .674), (.012, 1.10, .006), 'metal', 0x1f2b22, r=0)
    for s in (-1, 1):
        for i in range(at(8, 4, 0)): bx((s * .70, .74, -.55 + i * at(.10, .2, 1)), (.09, .95, .025), 'metal', c, r=0)
        bx((s * .06, .70, .685), (.03, .16, .025), 'metal', 0x2b3a2e, r=.004) if L == 2 else None
    if L == 2: bx((-.36, .95, .675), (.30, .22, .005), 'paint', 0xf0b41c, r=0); lettering('DANGER', .055, 0x17181b, mv(-.36, 1.01, .679)); lettering('HIGH VOLTAGE', .028, 0x17181b, mv(-.36, .95, .679)); lettering('KEEP OUT', .034, 0x17181b, mv(-.36, .895, .679)); [bx((s * .60, .18, .675), (.05, .05, .02), 'metal', 0x2b3a2e, r=.004) for s in (-1, 1)]


@lev
def billboard_frame(level):
    """A single-post billboard without its picture: face 12 x 4.4 m, its middle 9.2 m up."""
    c = 0x5f676b; W, Y0, Y1 = 12.0, 7.0, 11.4; ym = (Y0 + Y1) / 2; post = V3(0, 0, -.75)
    turn([(.95, -.4), (.95, .18), (.0001, .18)], 18, 'concrete', 0xb5afa4, mv(*post)); turn([(.46, .18), (.42, Y0 - .45), (.42, Y1 - .7)], 18, 'metal', c, mv(*post), smooth=60)
    if L == 2:
        turn([(.62, .18), (.62, .24), (.47, .26)], 18, 'metal', c, mv(*post)); [turn([(.028, .24), (.028, .34), (.0001, .345)], 6, 'metal', 0x4c5054, mv(post[0] + math.cos(a) * .55, 0, post[2] + math.sin(a) * .55)) for a in np.linspace(0, TAU, 13)[:-1]]
    bx((0, ym, .33), (W + .16, Y1 - Y0 + .16, .10), 'metal', 0x3c4145, r=.01)
    for s in (-1, 1): bx((0, ym + s * ((Y1 - Y0) / 2 + .10), .38), (W + .40, .20, .20), 'metal', 0xd8d4c8, r=.015); bx((s * (W / 2 + .10), ym, .38), (.20, Y1 - Y0 + .02, .20), 'metal', 0xd8d4c8, r=.015)
    bx((0, Y0 - .45, -.75), (W * .92, .30, .30), 'metal', c, r=.01); bx((0, Y1 - .9, -.72), (W * .92, .24, .24), 'metal', c, r=.01)
    if not L: return
    for i in range(at(9, 5, 0)): x = -W / 2 + .7 + i * (W - 1.4) / (at(9, 5, 1) - 1); bx((x, ym, .20), (.10, Y1 - Y0 + .5, .16), 'metal', c, r=0); rod((x, Y0 - .40, -.62), (x, Y1 - .5, .14), .04, 'metal', c, 5); (rod((x, Y0 - .4, -.6), (x, Y0 - .15, .20), .035, 'metal', c, 5) if L == 2 else None)
    # catwalk with a rail, and the lamps that light the picture
    bx((0, Y0 - .55, .95), (W, .05, .80), 'metal', 0x767d81, r=0); bx((0, Y0 - .62, 1.33), (W, .12, .05), 'metal', c, r=0)
    for i in range(at(9, 5, 0)): x = -W / 2 + .05 + i * (W - .1) / (at(9, 5, 1) - 1); rod((x, Y0 - .55, 1.33), (x, Y0 + .45, 1.33), .018, 'metal', 0x9aa0a4, 5); rod((x, Y0 - .62, .1), (x, Y0 - .62, 1.33), .03, 'metal', c, 5)
    for y in (Y0 - .05, Y0 + .45): rod((-W / 2, y, 1.33), (W / 2, y, 1.33), .016, 'metal', 0x9aa0a4, 5)
    for i in range(4): x = -4.5 + i * 3; rod((x, Y0 - .35, 1.33), (x, Y0 - .20, 1.95), .025, 'metal', 0x4c5054, 5); bx((x, Y0 - .12, 1.98), (.85, .14, .26), 'metal', 0x4c5054, r=.02, M=None); fix_up(Part([(x - .38, Y0 - .045, 1.88), (x + .38, Y0 - .045, 1.88), (x + .38, Y0 - .045, 2.08), (x - .38, Y0 - .045, 2.08)], [(0, 1, 2, 3)], 'lamp', 0xfff0d2))
    for x in (-.2, .2) if L == 2 else (): rod((x, 2.6, -.75 - .52), (x, Y0 - .4, -.75 - .52), .018, 'metal', 0x9aa0a4, 5)
    for i in range(10 if L == 2 else 0): rod((-.2, 2.8 + i * .38, -1.27), (.2, 2.8 + i * .38, -1.27), .013, 'metal', 0x9aa0a4, 4)


def fix_up(p): fix_down(p); p.F = [f[::-1] for f in p.F]; return p


# ------------------------------------------------------------------------------------------------ parked cars

CARS = {}
def cars():
    """The traffic's shapes, written by node once per build. Set NODE when node is not on the path."""
    if not CARS:
        import subprocess, tempfile, shutil
        f = os.environ.get('STREET_CARS') or os.path.join(tempfile.gettempdir(), 'street-cars.json')
        if not os.environ.get('STREET_CARS'): subprocess.run([os.environ.get('NODE') or shutil.which('node'), os.path.join(os.path.dirname(os.path.abspath(__file__)), 'city_street_cars.mjs'), f], check=True)
        CARS.update(json.load(open(f)))
    return CARS


def seen(P, F, solid, rays=48):
    """Which faces can be seen from outside at all? The panes are dark in this material, so what sits behind them can go."""
    tree = BVHTree.FromPolygons(solid[0].tolist(), solid[1].tolist()); g = np.arange(rays) + .5; y = 1 - 1.12 * g / rays; a = g * 2.399963; r = np.sqrt(np.maximum(0, 1 - y * y)); D = [Vector(d) for d in np.stack([np.cos(a) * r, y, np.sin(a) * r], 1)]; keep = np.zeros(len(F), bool)
    for i, f in enumerate(F):
        q = P[f]; pts = [Vector(q.mean(0))] + [Vector(q.mean(0) * .35 + v * .65) for v in q]
        keep[i] = sum(tree.ray_cast(p + d * .0025, d)[0] is None for p in pts for d in D) > 2
    return keep


def parked(k):
    def go(level):
        c = cars()[k]; arr = lambda m, q, w: np.array(m[q], float).reshape(-1, w)
        if level == 2:
            P, F, n = [], [], 0
            for m in c['near']: P.append(arr(m, 'p', 3)); F.append(arr(m, 'i', 3).astype(int) + n); n += len(P[-1])
            solid = np.concatenate(P), np.concatenate(F)
        for m in c[('far', 'mid', 'near')[level]]:
            if m is None: continue
            p, nn, col, f = arr(m, 'p', 3), arr(m, 'n', 3), arr(m, 'c', m['w']), arr(m, 'i', 3).astype(int)
            if level == 2: f = f[seen(p, f, solid)]
            al = col[:, 3] if m['w'] == 4 and level < 2 else None; col = np.clip(col[:, :3], 0, 1); lum = col[f].mean(axis=(1, 2)); s = m['slot']
            if s in ('head', 'tail', 'lights'):
                red = (p[f][:, :, 2].mean(1) < 0)
                groups = [('glass', f[~red], np.tile(lin(0xdfe7ec), (len(p), 1)), 0), ('paint', f[red], np.where((col[:, :1] > 3 * col[:, 1:2] + .05), lin(0x9c1019), col * .6), 0)]
            elif s == 'mixed':
                a = al[f].mean(1); groups = [('paint', f[a > .9], col, 1), ('rubber', f[(a > .3) & (a <= .9) & (lum < .03)], np.maximum(col, .008), 0), ('paint', f[(a > .3) & (a <= .9) & (lum >= .03)], col, 0), ('glass', f[(a <= .3) & (lum < .16)], np.maximum(col, .02) * 1.4, 0), ('chrome', f[(a <= .3) & (lum >= .16)], col, 0)]
            elif s == 'paint': groups = [('paint', f, col, 1)]
            elif s == 'glass': bright = lum > .3; groups = [('glass', f[~bright], np.maximum(col, .02) * 1.4, 0), ('chrome', f[bright], col, 0)]
            elif s == 'metal': groups = [('chrome', f, col, 0)]
            else: groups = [('rubber', f[lum < .03], np.maximum(col, .008), 0), ('paint', f[lum >= .03], col, 0)]
            for slot, ff, cc, tint in groups:
                if len(ff): used, back = np.unique(ff, return_inverse=True); q = Part(p[used], back.reshape(-1, 3), slot, cc[used], N=nn[used]); q.tint = tint
    return go


MODELS = dict(bench=bench, bin=bin, hydrant=hydrant, meter=meter, newsbox=newsbox, mailbox=mailbox, bus_stop=bus_stop, signal=signal, lamp=lamp, lamp_road=lamp_road, lamp_deco=lamp_deco, bollard=bollard, bike_rack=bike_rack, bike=bike, scooter=scooter,
              cafe_set=cafe_set, umbrella=umbrella, awning=awning, ac_unit=ac_unit, vent=vent, water_tank=water_tank, satellite=satellite, dumpster=dumpster, crate=crate, barrier=barrier, fence=fence, railing=railing, pole=pole,
              transformer=transformer, billboard_frame=billboard_frame, **{'parked_' + k: parked(k) for k in 'abcdefghi'})
if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'city_street_people.py')):
    from city_street_people import PEOPLE
    MODELS = {**PEOPLE, **MODELS}
if __name__ == '__main__': export(MODELS, reach={'lamp': 1.0, 'lamp_road': 1.0, 'signal': .8, 'pole': .8, 'billboard_frame': 1.2, 'fence': .1})
