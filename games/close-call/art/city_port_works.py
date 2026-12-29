"""The working port: gantry cranes, containers, tanks, the power station with its striped chimneys, terminals, sheds."""
from city_port_kit import *
from city_port_ships import stack, deck_wall, front, BOXES, WINDOW, GLASS

COBALT, TRIM = 0x1f55a5, 0xf2f2ec


def stripes(p, q, w, h, n, a, b, kind='paint'):
    """A box beam from p to q in warning stripes."""
    p, q = np.asarray(p, float), np.asarray(q, float); n = n if lv() else 1
    for i in range(n): s, e = p + (q - p) * i / n, p + (q - p) * (i + 1) / n; m, d = (s + e) / 2, np.abs(e - s); bx(m[0] - max(d[0], w) / 2, m[0] + max(d[0], w) / 2, m[1] - max(d[1], h) / 2, m[1] + max(d[1], h) / 2, m[2] - max(d[2], w) / 2, m[2] + max(d[2], w) / 2, kind, (a, b)[i % 2])


def crane_body(up):
    """A ship-to-shore crane: front rail at z = 0, rear rail at z = -24, the boom out over the water along +z."""
    l = lv(); c = COBALT; bw = 9; yb = 40; za, zb = 0, -24; reach = 47; S = (-1, 1); post = lambda p, q, t, col=c, **k: beam(p, q, t, t, col, **k)
    for s in S:
        for z in (za, zb):
            post((s * bw, 3.4, z), (s * bw, yb, z), 1.7); bx(s * bw - 2.6, s * bw + 2.6, 1.6, 3.6, z - .8, z + .8, 'paint', c)
            for d in (-1.6, 1.6): bx(s * bw + d - 1.1, s * bw + d + 1.1, .1, 1.6, z - .6, z + .6, 'paint', 0xe8b030); l and [cyl_z(s * bw + d + e, .42, z, .42, .5, 0x3a3e44) for e in (-.6, .6)]
        post((s * bw, 15, za), (s * bw, 15, zb), 1.3); post((s * bw, 15.6, zb), (s * bw, yb - 1, za), .7) if l else None; post((s * bw, yb, za + 1), (s * bw, yb, zb - 1), 1.5)
        post((s * bw, yb, za), (s * 3.2, yb + 30, za - 2), 1.1); post((s * bw, yb, zb), (s * 3.2, yb + 30, za - 3), .8)   # the A frame
        post((s * 3, yb + 30, za - 3), (s * 3, yb + 5, zb - 14), .45)
    for z in (za, zb): post((-bw, 15, z), (bw, 15, z), 1.4); post((-bw, yb, z), (bw, yb, z), 1.5); stripes((-bw - 2.4, 3.6, z), (bw + 2.4, 3.6, z), .8, .9, 14, 0xe8b030, 0x1c1f24)
    post((-3.2, yb + 30, za - 2.5), (3.2, yb + 30, za - 2.5), 1.0); lamp_box(0, yb + 30.6, za - 2.5, .8, .8, .8, 0xff3a28)
    for s in S:  # the girder with its rails, and the boom
        bx(s * 3.2 - .5, s * 3.2 + .5, yb + .8, yb + 3.2, zb - 17, za + 2, 'paint', c)
        if l == 2: railing((s * 4.6, yb + 3.2, zb - 17), (s * 4.6, yb + 3.2, za), 1.1, 0xe8b030, 2.0, 'metal', thin=.03); bx(s * 3.7 if s > 0 else -4.7, 4.7 if s > 0 else s * 3.7, yb + 3.08, yb + 3.2, zb - 17, za, 'metal', 0x7f8890)
    with at(0, yb + 2, za + 2, rx=-math.radians(80) if up else 0):
        for s in S:
            stripes((s * 3.2, 0, reach - 9), (s * 3.2, 0, reach), 1.0, 2.2, 4, 0xe8b030, 0xd8402c); bx(s * 3.2 - .5, s * 3.2 + .5, -1.1, 1.1, 0, reach - 9, 'paint', c); l and bx(s * 3.2 - .52, s * 3.2 + .52, .2, .62, 0, reach - 9, 'paint', TRIM, 'tbfk')
        for z in ([0, 9, 18, 27, 36, 46] if l else [46]): bx(-3.2, 3.2, .3, 1.0, z - .3, z + .3, 'paint', c)
        for z in (reach * .5, reach - 1): lamp_box(0, 1.3, z, .6, .7, .6, 0xff3a28)
        l and [cb(s * 2, -1.3, z, .9, .3, .6, 'lamp', 0xeaf2ff) for s in S for z in (8, 20, 32)]
    if up: [post((s * 3, yb + 30, za - 1), (s * 3, yb + 26, za + 6), .3) for s in S]
    else: [post((s * 3, yb + 30, za - 2), (s * 3.2, yb + 3, za + z), .34) for s in S for z in (22, 43)]
    # machinery house, operator's stair, name board, floodlights under the girder
    shed(-4.4, 4.4, yb + 3.2, yb + 8.4, zb - 14, zb - 2, TRIM, pitch=.5); bx(-4.5, 4.5, yb + 8.4, yb + 8.7, zb - 14.2, zb - 1.8, 'paint', c); l and [cb(0, yb + 8.7, zb - z, 1.6, .7, 1.6, 'metal', 0x9aa2a6) for z in (5, 10)]
    for s in S: bx(*sorted((s * (bw + .9), s * (bw + 1.0))), 17.2, 21.4, zb + 5, za - 5, 'paint', TRIM); l and words('PORT EVERGLADES', 1.75, 'paint', c, s * (bw + 1.0), 19.3, (za + zb) / 2, .06, ry=s * PI / 2, res=1, space=1.02)
    if l:
        for k in range(6): y0 = 4 + k * 6; a, b = (zb + 1.4, zb + 5.4) if k % 2 else (zb + 5.4, zb + 1.4); beam((bw + 1.5, y0, a), (bw + 1.5, y0 + 6, b), .7, .12, 0xaab2b6); bx(bw + .9, bw + 2.2, y0 + 5.95, y0 + 6.05, b - .8, b + .8, 'metal', 0x9aa2a6)
        [lamp_box(s * bw, 14.1, z, 1.2, .3, .6, 0xeaf2ff) for s in S for z in (za, zb)]


def beam(p, q, w, h, col, kind='paint'):
    """A box beam between two points."""
    p, q = np.asarray(p, float), np.asarray(q, float); d = q - p; L = np.linalg.norm(d); d = d / L; s = np.cross((0, 1, 0), d); s = s / np.linalg.norm(s) if np.linalg.norm(s) > 1e-3 else np.array([1., 0, 0]); u = np.cross(d, s); a, b = s * w / 2, u * h / 2
    V = [t + e for t in (p, q) for e in (-a - b, a - b, a + b, -a + b)]; face(kind, col, V, [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i)[::-1] for i in range(4)] + [(0, 1, 2, 3)[::-1], (4, 5, 6, 7)][: 2 if lv() else 0][::1])


def cyl_z(x, y, z, r, w, col, kind='metal'): rod((x, y, z - w / 2), (x, y, z + w / 2), r, kind, col, pick(9, 6, 4), cap=True)


@thing('crane', sea=True, reach=2)
def crane(): crane_body(False)
@thing('crane_up', sea=True, reach=2)
def crane_up(): crane_body(True)
@thing('crane_trolley', sea=True)
def crane_trolley():
    """Runs along the boom; its origin hangs 41 m up, between the girders."""
    bx(-3, 3, .4, 1.3, -3, 3, 'paint', 0xe8b030); bx(-2.2, 2.2, 1.3, 3, -2, 2, 'metal', 0x5a6268); [rod((x, .4, z), (x, -.6, z), .6, 'metal', 0x3a3e44, pick(8, 5, 3)) for x in (-1.5, 1.5) for z in (-1.2, 1.2)] if lv() else None
    bx(1.4, 3.4, -3.4, -.4, 2.6, 5.4, 'paint', TRIM); bx(1.35, 3.45, -2.9, -1.2, 2.7, 5.46, 'glass', 0x141c24, 'tbk'); lamp_box(2.4, -3.6, 4, 1.2, .2, .8, 0xeaf2ff)
@thing('crane_rope', sea=True)
def crane_rope():
    """Four ropes, one metre long, stretched as needed."""
    [bx(x - .05, x + .05, -1, 0, z - .05, z + .05, 'metal', 0x2a2d31, 'tb') for x in (-1.0, 1.0) for z in (-1, 1)]
@thing('crane_load', sea=True)
def crane_load():
    """The spreader with a 12 m box under it (across the crane, as it lies on the ship). Tint: the box."""
    bx(-6.1, 6.1, -.5, 0, -.5, .5, 'paint', 0xe8b030); [bx(x - .3, x + .3, -.6, .1, -1.2, 1.2, 'paint', 0xe8b030) for x in (-5.8, 5.8)]; shed(-6.1, 6.1, -3.3, -.65, -1.22, 1.22, 0xffffff, tint=1)


def register_stacks():
    def make(name, cols, bays, seed, high):
        @thing(name, reach=1.2)
        def f(): stack(cols, bays, high, seed=seed)
    make('boxes_a', 7, 3, 3, lambda i, j: 2 + 3 * hashy(i // 2, j, 4)); make('boxes_b', 7, 3, 17, lambda i, j: 1 + 4 * hashy(i // 2, j, 9)); make('boxes_c', 4, 2, 31, lambda i, j: 1 + 3 * hashy(i, j, 2)); make('boxes_d', 2, 1, 44, lambda i, j: 1 + 2 * hashy(i, j, 5))
register_stacks()


@thing('strad', reach=1.3)
def strad():
    """A yard crane on rubber tyres, astride seven rows of boxes: 25 m wide, 21 m high."""
    c = 0xe0622a; l = lv()
    for s in (-1, 1):
        for z in (-4, 4): beam((s * 12.4, 1.6, z), (s * 11.6, 19, z * .8), 1.0, 1.0, c)
        bx(s * 12.4 - .7, s * 12.4 + .7, 1.2, 2.3, -6.4, 6.4, 'paint', c); [cyl_z(0, 0, 0, 0, 0, 0) if False else rod((s * 12.4 - .4, .8, z), (s * 12.4 + .4, .8, z), .8, 'rubber', 0x17181b, pick(10, 7, 4), cap=True) for z in (-5.4, -3.6, 3.6, 5.4)]
    for z in (-3.2, 3.2): bx(-12.4, 12.4, 19, 20.6, z - .5, z + .5, 'paint', c); l and bx(-9, 9, 19.3, 20.3, z + (.51 if z > 0 else -.52), z + (.52 if z > 0 else -.51), 'paint', TRIM, 'lrtb')
    bx(1, 5, 20.6, 22, -3, 3, 'metal', 0x5a6268); bx(5, 7, 16, 18.4, -1, 1.2, 'glass', 0x141c24); l and [rod((3 + a, 20.6, b), (3 + a, 11, b), .05, 'metal', 0x2a2d31, 3) for a in (-1, 1) for b in (-3, 3)]; bx(2, 4, 10.3, 11, -6, 6, 'paint', 0xe8b030); lamp_box(0, 18.7, 3.2, 1.4, .3, .5, 0xeaf2ff); lamp_box(0, 18.7, -3.2, 1.4, .3, .5, 0xeaf2ff); cb(11.6, 20.6, 3, .4, .5, .4, 'lamp', 0xff8a28)


@thing('boxtruck', reach=.9)
def boxtruck():
    """A tractor with a container on its trailer, 17 m, nose at +z. Tint: the box."""
    l = lv(); shed(-1.22, 1.22, 1.25, 3.9, -8.4, 3.6, 0xffffff, tint=1, skip=''); bx(-.5, .5, .8, 1.25, -8.4, 5, 'metal', 0x2a2d31); bx(-1.2, 1.2, .9, 3.1, 4.9, 7.2, 'paint', 0xf0f0ea); bx(-1.22, 1.22, 2.0, 2.85, 5.6, 7.23, 'glass', 0x141c24, 'tbk'); bx(-1.0, 1.0, .6, 1.8, 7.2, 8.3, 'paint', 0xf0f0ea); bx(-.8, .8, .7, 1.5, 8.3, 8.34, 'metal', 0x3a3e44, 'k')
    if l: [rod((s * 1.0 - .28, .52, z), (s * 1.0 + .28, .52, z), .52, 'rubber', 0x17181b, pick(12, 8, 4), cap=True) for s in (-1, 1) for z in (-7.4, -6.1, 3.0, 4.2, 7.2)]; [cb(s * .95, 1.0, 8.32, .3, .2, .1, 'lamp', 0xfff4dc) for s in (-1, 1)]; [rod((s * 1.1, 1.2, 4.7), (s * 1.1, 3.9, 4.7), .09, 'chrome', 0xd0d4d8, 6) for s in (-1, 1)]


# ---------------------------------------------------------------- tanks

def shell(r, h, col, bands=(), n=None, tint=0):
    n = n or pick(36, 22, 12); turn([(r, 0), (r, h)], n, 'metal', col, cap='', smooth=60, tint=tint)
    if lv(): [turn([(r + .10, y), (r + .10, y + .22)], n, 'metal', shade(0xd8dad6, .95), cap='', smooth=60) for y in (h * .5, h - .3)]
    for a, b, c in bands: turn([(r + .05, a), (r + .05, b)], n, 'paint', c, cap='', smooth=60)


def spiral(r, h, sweep=1.9, a0=.3):
    """The stair that climbs round a tank."""
    if lv() == 0: return
    n = pick(26, 9, 4); P = [((r + .6) * math.cos(a0 + sweep * i / n), h * i / n, (r + .6) * math.sin(a0 + sweep * i / n)) for i in range(n + 1)]
    for p, q in zip(P, P[1:]): beam(p, q, 1.0, .1, 0x9aa2a6, 'metal')
    out = [(x * (r + 1.1) / (r + .6), y + 1.0, z * (r + 1.1) / (r + .6)) for x, y, z in P]; pipe(out, .05, 'metal', 0xe8c040, 3); lv() == 2 and [rod((x, y - 1, z), (x, y, z), .04, 'metal', 0xe8c040, 3) for x, y, z in out[::2]]


def rim(r, y):
    if lv() == 2: railing_ring(r, y)
def railing_ring(r, y, n=30, col=0xc8ccce): pipe([(math.cos(a) * r, y + 1.05, math.sin(a) * r) for a in np.linspace(0, TAU, n + 1)[:-1]], .045, 'metal', col, 3, closed=True); [rod((math.cos(a) * r, y, math.sin(a) * r), (math.cos(a) * r, y + 1.05, math.sin(a) * r), .035, 'metal', col, 3) for a in np.linspace(0, TAU, n + 1)[:-1]]


@thing('tank_a', reach=1.6)
def tank_a():
    """A white fuel tank with a low cone, radius 12, 13 m high. Tint: the shell."""
    shell(12, 13, 0xffffff, tint=1); turn([(12, 13), (0, 14.3)], pick(36, 22, 12), 'metal', 0xe6e6e0, cap=''); rim(11.8, 13); spiral(12, 13); lv() and words('PELICAN FUELS', 1.7, 'paint', 0x1f4f7a, 0, 9, 12.02, .04, res=1); lamp_box(0, 14.2, 0, .5, .5, .5, 0xffb060)
    lv() and [rod((x, .5, 12), (x, .5, 16), .3, 'metal', 0xb8bcbc, 6) for x in (-2, 2)]
@thing('tank_b', reach=1.6)
def tank_b():
    """An open tank with a floating roof and a wind girder, sand-coloured with a sea-green band."""
    shell(12, 14.5, 0xe8dcc0, [(10.4, 12.6, 0x2a8f8a)]); n = pick(36, 22, 12); face('metal', 0x8f979a, [(math.cos(a) * 12, 10.5, -math.sin(a) * 12) for a in np.linspace(0, TAU, n + 1)[:-1]], [tuple(range(n))]); turn([(12, 14.5), (12, 10.5)], n, 'metal', 0xb0a890, cap=''); turn([(13, 13.6), (13, 13.8), (12, 13.8)], n, 'metal', 0xd8d2be, cap=''); spiral(12, 13.8, -1.9, 2.4); lv() and beam((-11, 14.4, 0), (2, 10.6, 0), 1.0, .2, 0x9aa2a6, 'metal'); rim(12.9, 13.8)
@thing('pylon_e', reach=1.6)
def pylon_e():
    """A lattice mast for high-voltage lines, 38 m: three pairs of arms along x (the lines run along z), insulators, red lamp."""
    l = lv(); G = 0xaab2b4; S4 = ((-1, -1), (1, -1), (1, 1), (-1, 1)); t0 = .2 if l else .32
    for a, b in S4: rod((a * 3.4, 0, b * 3.4), (a * .8, 26, b * .8), t0, 'metal', G, 4 if l else 3); rod((a * .8, 26, b * .8), (a * .3, 38, b * .3), t0 * .8, 'metal', G, 4 if l else 3); l == 2 and bx(a * 3.4 - .6, a * 3.4 + .6, 0, .5, b * 3.4 - .6, b * 3.4 + .6, 'concrete', 0xc4bdb0, 'b')
    if l:
        Y = np.linspace(0, 26, 7 if l == 2 else 4); r = lambda y: 3.4 - 2.6 * min(1, y / 26)
        for i, (y, z) in enumerate(zip(Y, Y[1:])):
            for (a, b), (c, d) in zip(S4, S4[1:] + S4[:1]): p, q = (a * r(y), y, b * r(y)), (c * r(z), z, d * r(z)); rod(p, q, .08, 'metal', G, 3); l == 2 and rod((c * r(y), y, d * r(y)), (a * r(z), z, b * r(z)), .08, 'metal', G, 3)
    for y, w in ((25, 8.5), (30, 7), (35, 5.5)):
        for s in (-1, 1): rod((s * .5, y, 0), (s * w, y + .3, 0), .16 if l else .26, 'metal', G, 4 if l else 3); l and [rod((s * .4, y + 2, z), (s * w, y + .3, 0), .07, 'metal', G, 3) for z in (-.3, .3)]; l and rod((s * w, y + .2, 0), (s * w, y - 1.7, 0), .13, 'paint', 0x6a4a38, 5 if l == 2 else 3)
    lamp_box(0, 38.2, 0, .5, .5, .5, 0xff3a28)
@thing('substation', reach=1.6)
def substation():
    """Where the power station's lines leave: 44 x 26 m of gravel, two transformers with fins and bushings, two portals with insulators, busbars, a hut."""
    l = lv(); G = 0xb0b8ba; W, D = 22, 26; bx(-W, W, -.3, .1, -D, 0, 'concrete', 0xb4ac9c, 'b')
    for z in (-6, -20):
        for x in (-16, -4, 8): rod((x, 0, z), (x, 11, z), .28, 'metal', G, pick(6, 4, 3))
        lattice((-16.4, 11, z), (8.4, 11, z), .8, .9, .06, G, 8)
        for x in np.linspace(-14, 6, 6): l and rod((x, 10.5, z), (x, 8.6, z), .16, 'paint', 0x7a4632, 6 if l == 2 else 3)
    if l: [rod((x, 8.6, -20), (x, 8.6, -6), .05, 'metal', 0xd8dcdc, 3) for x in np.linspace(-14, 6, 6)]
    for x in (-10, 2):
        with at(x, .1, -13): bx(-2.6, 2.6, .5, 4.2, -1.5, 1.5, 'paint', 0x8fa3a0); [bx(s * 3.3 - .6, s * 3.3 + .6, .8, 3.8, -1.3 + k * .55, -1.05 + k * .55, 'paint', 0x7f9390) for s in (-1, 1) for k in (range(5) if l else (0, 4))]; bx(-3.4, 3.4, 0, .5, -2, 2, 'concrete', 0x9c968a, 'b'); rod((-2.2, 5, 0), (2.2, 5, 0), .55, 'paint', 0x8fa3a0, pick(9, 6, 4)); l and [rod((q, 4.2, .5), (q * 1.25, 6.4, .5), .14, 'paint', 0x7a4632, 6) for q in (-1.6, 0, 1.6)]; l and bx(-.7, .7, 2, 3, 1.5, 1.54, 'paint', 0xf2b632)
    with at(16, .1, -8): bx(-4, 4, 0, 3.4, -5, 0, 'plaster', 0xe8dfc8, 'b'); bx(-4.4, 4.4, 3.4, 3.7, -5.4, .4, 'concrete', 0xc8c0b0); bx(-.6, .6, 0, 2.2, 0, .06, 'paint', 0x3a5a66, 'k'); lamp_box(0, 2.7, .2, .4, .2, .2, 0xffe2b0)
    if l: [rod((x, 0, z), (x, 2.4, z), .05, 'metal', G, 3) for x in np.linspace(-W, W, 12) for z in (0, -D)]; [rod((-W, y, z), (W, y, z), .03, 'metal', G, 3) for y in (.8, 1.6, 2.4) for z in (0, -D)]
@thing('heap', reach=1.5)
def heap():
    """A heap of crushed stone, 26 m across, under the end of a conveyor on a trestle. Tint: the stone."""
    l = lv(); n = pick(22, 13, 8); w = [1 + .07 * math.sin(a * 3 + 1) + .05 * math.sin(a * 5) for a in np.linspace(0, TAU, n + 1)[:-1]]
    rings = [(13, 0), (11.2, 1.5), (7, 4.8), (3, 8.0), (.8, 9.1)] if l else [(13, 0), (3, 8.0), (.8, 9.1)]; V = [(math.cos(a) * r * w[i], y, -math.sin(a) * r * w[i]) for r, y in rings for i, a in enumerate(np.linspace(0, TAU, n + 1)[:-1])] + [(0, 9.4, 0)]
    F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rings) - 1) for i in range(n)] + [((len(rings) - 1) * n + i, (len(rings) - 1) * n + (i + 1) % n, len(V) - 1) for i in range(n)]; face('sand', 0xffffff, V, F, tint=1)
    a, b = (30, 1.2, 0), (.6, 12.2, 0); (lattice(a, b, 1.5, 1.2, .07, 0xd8a83a, 10) if l else beam(a, b, 1.5, 1.0, 0xd8a83a)); beam((30, 1.9, 0), (.4, 12.9, 0), 1.2, .14, 0x2a2c30, 'rubber'); [rod((x, 0, s * 1.8), (x, y, s * .6), .18, 'paint', 0xd8a83a, 4) for x, y in ((8, 9.2), (19, 5.0)) for s in (-1, 1)]; cb(31, 1.6, 0, 3, 2.4, 2.4, 'paint', 0x4a6a78); lamp_box(1, 13.4, 0, .5, .25, .5, 0xfff0d0)


@thing('tank_ball', reach=1.6)
def tank_ball():
    """A gas ball on legs, painted like a beach ball: 17 m across."""
    n, m = pick(30, 18, 12), pick(16, 10, 6); r, yc = 8.5, 11.5; C = [0xf6f4ee, 0xe8503a, 0xf6f4ee, 0xf2b632, 0xf6f4ee, 0x1f9fb0]
    for k in range(6):
        A = np.linspace(k * TAU / 6, (k + 1) * TAU / 6, n // 6 + 1); B = np.linspace(-PI / 2, PI / 2, m + 1); V = [(math.cos(b) * math.cos(a) * r, yc + math.sin(b) * r, -math.cos(b) * math.sin(a) * r) for b in B for a in A]; w = len(A); face('paint', C[k], V, [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(m) for i in range(w - 1)], smooth=70)
    for a in np.linspace(0, TAU, 9)[:-1]: rod((math.cos(a) * 8.3, 0, math.sin(a) * 8.3), (math.cos(a) * 8.3, yc, math.sin(a) * 8.3), .32, 'paint', 0xf0f0ea, pick(7, 5, 3)); b = a + TAU / 8; lv() and rod((math.cos(a) * 8.3, .6, math.sin(a) * 8.3), (math.cos(b) * 8.3, yc - 2, math.sin(b) * 8.3), .07, 'metal', 0xb8bcbc, 3)
    turn([(1.2, yc + 8.3), (1.2, yc + 9)], 8, 'metal', 0x9aa2a6); lamp_box(0, yc + 9, 0, .5, .5, .5, 0xff3a28); lv() and railing_ring(2.2, yc + 8.2, 10)


@thing('silos', reach=1.6)
def silos():
    """Three cement silos with a head house and a chute."""
    n = pick(22, 14, 8)
    for x in (-9.4, 0, 9.4): turn([(4.6, 0), (4.6, 26), (4.2, 26.6)], n, 'concrete', 0xd6d2c8, x, 0, smooth=60); lv() and [turn([(4.66, y), (4.66, y + .3)], n, 'concrete', 0xbcb8ae, x, 0, cap='', smooth=60) for y in (8, 16, 24)]
    shed(-13, 13, 26.6, 30.6, -2.4, 2.4, 0x3f7f8a); shed(-3, 5, 30.6, 36, -2.2, 2.2, 0x3f7f8a); beam((12, 29, 0), (24, 9, 0), 2, 2, 0xaab0b0, 'metal'); beam((24, 0, 0), (24, 9, 0), .8, .8, 0x8a9094, 'metal'); lv() and words('CORAL ROCK CEMENT', 2.0, 'paint', 0xf4f4ee, 0, 28.6, 2.44, .05, res=1); lamp_box(1, 36, 0, .6, .6, .6, 0xff3a28)


# ---------------------------------------------------------------- the power station

@thing('chimney', reach=1.6)
def chimney():
    """Red and white, 104 m."""
    n = pick(28, 16, 9); H = 104; R = lambda y: 5.0 - 1.7 * (y / H) ** .7; bands = 8
    turn([(R(0) + .8, 0), (R(0) + .6, 5), (R(6), 6)], n, 'concrete', 0xc8c2b6, cap='')
    for i in range(bands):
        a, b = 6 + (H - 6) * i / bands, 6 + (H - 6) * (i + 1) / bands; turn([(R(a), a), (R(b), b)], n, 'paint', 0xf4f1ea if i % 2 == 0 else 0xd63a2a, cap='', smooth=60)
    turn([(R(H) + .25, H), (R(H) + .25, H + 1.2), (R(H) - .5, H + 1.2), (R(H) - .5, H - 1)], n, 'metal', 0x2a2c30, cap=''); face('metal', 0x101114, ring(n, R(H) - .4, H), [tuple(range(n))])
    for y in (54, 101) if lv() else (): turn([(R(y), y), (R(y) + 1.3, y), (R(y) + 1.3, y + .2), (R(y), y + .2)], n, 'metal', 0x9aa2a6, cap=''); lv() == 2 and railing_ring(R(y) + 1.25, y + .2, 16)
    for y in (55, 102.4):
        for a in (0, TAU / 3, TAU * 2 / 3): cb(math.cos(a) * (R(y) + 1.2), y, math.sin(a) * (R(y) + 1.2), .7, .8, .7, 'lamp', 0xff2a1c)
    lv() and bx(-.35, .35, 6, 101, R(50) - .3, R(50) + .5, 'metal', 0xb8bcbc, 'k')


@thing('powerhouse', reach=1.8)
def powerhouse():
    """Four boiler houses in a row, 140 m, front at +z; the ducts at the back go to the chimneys (34 m apart, 40 m behind the middle)."""
    l = lv(); sea, sand = 0x5f8f9c, 0xe6dcc4
    bx(-70, 70, 0, 4, -14, 16, 'concrete', 0xb8b2a4, 'b'); shed(-69, 69, 4, 15, 6, 15.5, sand, pitch=.7, skip='bk'); shed(-69, 69, 15, 18, 6, 15.6, sea, pitch=.7, skip='bk')
    for y0, y1 in ((8, 13),) : [qd((-66 + i * 16.8, y0, 15.56), (-66 + i * 16.8 + 14, y0, 15.56), (-66 + i * 16.8 + 14, y1, 15.56), (-66 + i * 16.8, y1, 15.56), 'room', WINDOW, uv=(i * 7, 0, i * 7 + 7, 2)) for i in range(8)]
    if l: words('PORT EVERGLADES POWER', 3.2, 'sign', 0xffd9a0, 0, 16.6, 15.7, .2, res=1, far=True)
    for k in range(4):
        x = -51 + k * 34; shed(x - 10, x + 10, 4, 34, -13, 6, sand if k % 2 else 0xdcd6ca, pitch=.7); shed(x - 10.2, x + 10.2, 30, 34.4, -13.2, 6.2, sea, pitch=.7); shed(x - 6, x + 6, 34.4, 41, -10, 2, sea, pitch=.7)
        bx(x + 10, x + 16, 0, 26, -11, 3, 'metal', 0x8a9298); bx(x - 3.4, x + 3.4, 20, 27, -30, -13, 'metal', 0xa8b0b2); bx(x - 2.6, x + 2.6, 18, 24, -37, -30, 'metal', 0x9aa2a4); [bx(x + s * 3 - .5, x + s * 3 + .5, 0, 20, z - .5, z + .5, 'metal', 0x7a8288) for s in (-1, 1) for z in (-20, -29)]
        lamp_box(x - 9.6, 34.6, 5.8, .7, .7, .7, 0xff3a28)
        if l:
            for y in (10, 16, 22, 28): bx(x + 9.8, x + 17, y, y + .25, 3, 5.2, 'metal', 0x9aa2a6); lamp_box(x + 13, y + 2.4, 5, .5, .3, .4, 0xffb868); l == 2 and railing((x + 9.8, y + .25, 5.2), (x + 17, y + .25, 5.2), 1.1, 0xe8c040, 1.4, 'metal', thin=.03)
            [rod((x + 11 + i * 1.6, 1, 3.6), (x + 11 + i * 1.6, 27 - i * 3, 3.6), .45, 'metal', (0xc8ccc8, 0xb8703c, 0x8aa0a8)[i], pick(8, 6, 4)) for i in range(3)]; [qd((x - 8, y, 6.02), (x + 8, y, 6.02), (x + 8, y + 1.6, 6.02), (x - 8, y + 1.6, 6.02), 'room', WINDOW, uv=(k * 9, y, k * 9 + 8, y + 1)) for y in (20.4, 26)]; cb(x, 41, -4, 5, 1.6, 5, 'metal', 0x8a9298)


# ---------------------------------------------------------------- terminals, sheds, the gate

@thing('terminal_sea', reach=1.8)
def terminal_sea():
    """A cruise terminal, 118 x 24 m, 17 m high: glass between white fins under a roof like three waves. Front +z, towards the ship."""
    l = lv(); w, d = 59, 12; n = pick(48, 24, 12); Y = lambda x: 14.2 + 2.4 * math.sin((x + 59) / 118 * 3 * TAU - PI / 2) * (1 if l else .8)
    for s, z in ((1, d), (-1, -d)):
        with at(0, 0, 0, ry=0 if s > 0 else PI):
            bx(-w, w, 0, 5, d - 2.4, d - 2.2, 'concrete', 0xe4ddcc, 'kb'); bx(-w, w, 5, 5.7, d - 2.4, d + 1.2, 'concrete', 0xf0ebdf, 'k'); qd((-w, 5.7, d), (w, 5.7, d), (w, 11.6, d), (-w, 11.6, d), 'glass', 0x4f8f9c); l and [bx(x - .22, x + .22, 5.7, 12.2, d - .1, d + .9, 'paint', TRIM, 'kb') for x in np.linspace(-w + 1, w - 1, 31 if l == 2 else 16)]; l and bx(-w, w, 8.5, 8.8, d, d + .3, 'paint', TRIM, 'k')
            l and [qd((x - 2.6, .2, d - 2.18), (x + 2.6, .2, d - 2.18), (x + 2.6, 3.6, d - 2.18), (x - 2.6, 3.6, d - 2.18), 'room', WINDOW, uv=(x, 0, x + 2, 1)) for x in range(-54, 55, 9)]; l and [bx(x - .3, x + .3, 0, 5, d + .5, d + 1.0, 'concrete', 0xe4ddcc, 'tb') for x in range(-58, 59, 9 if l == 2 else 18)]
            X = np.linspace(-w - 2, w + 2, n + 1); skin([(x, 11.6, d) for x in X], [(x, Y(x), d) for x in X], 'paint', 0x2a9aa4); skin([(x, Y(x), d + 2.2) for x in X], [(x, Y(x) + .6, d + 2.2) for x in X], 'paint', TRIM)
    X = np.linspace(-w - 2, w + 2, n + 1); skin([(x, Y(x) + .6, d + 2.2) for x in X], [(x, Y(x) + .6, -d - 2.2) for x in X], 'metal', 0xf0f0ea, smooth=60); skin([(x, Y(x), -d - 2.2) for x in X], [(x, Y(x), d + 2.2) for x in X], 'paint', 0xd8dad4, smooth=60)
    for s in (-1, 1): bx(*sorted((s * w, s * (w - .3))), 0, 12.6, -d, d, 'concrete', 0xe4ddcc, 'b')
    for s in (-1, 1): lamp_box(s * 20, 4.9, d + .6, 30, .12, .3, 0xffe2b0)
@thing('gangway', sea=True, reach=1.2)
def gangway():
    """A covered bridge from the terminal to the ship, 9 m long along +z, at 6 m."""
    bx(-1.5, 1.5, 5.4, 5.7, 0, 9, 'metal', 0x9aa2a6); bx(-1.5, 1.5, 8.1, 8.3, 0, 9, 'paint', TRIM); [qd(*[(s * 1.5, y, z) for y, z in (((5.7, 9), (5.7, 0), (8.1, 0), (8.1, 9)) if s > 0 else ((5.7, 0), (5.7, 9), (8.1, 9), (8.1, 0)))], 'glass', 0x5f97a4) for s in (-1, 1)]; [bx(s * 1.1 - .2, s * 1.1 + .2, 0, 5.4, 5.6, 6, 'metal', 0xe8b030) for s in (-1, 1)]; bx(-1.7, 1.7, .3, .9, 4.6, 7, 'metal', 0x3a3e44); lamp_box(0, 7.9, 4.5, .3, .1, 7, 0xffe2b0)


@thing('warehouse', reach=1.4)
def warehouse():
    """A shed for freight, 56 x 26 m: eight dock doors, a low gable, louvres. Tint: the walls."""
    l = lv(); shed(-28, 28, 1.2, 8.4, -13, 13, 0xffffff, pitch=.4, tint=1, skip='bt'); bx(-28, 28, 0, 1.2, -13, 13, 'concrete', 0xb4aea2, 'bt')
    for s in (-1, 1): qd(*([(-28.6, 8.2, 13.6), (28.6, 8.2, 13.6), (28.6, 10.6, 0), (-28.6, 10.6, 0)] if s > 0 else [(28.6, 8.2, -13.6), (-28.6, 8.2, -13.6), (-28.6, 10.6, 0), (28.6, 10.6, 0)]), 'metal', 0xd8d8d0); P = [(s * 28, 8.4, 13), (s * 28, 8.4, -13), (s * 28, 10.6, 0)]; face('metal', 0xe8e8e2, P if s > 0 else P[::-1], [(0, 1, 2)], tint=1)
    for i in range(8):
        x = -24.5 + i * 7; k = hashy(i, 5, 2) > .62; bx(x - 1.9, x + 1.9, 1.2, 5.1, 13, 13.12, 'metal', 0xe0e2de if not k else 0x14171b, 'kb'); l and [bx(x + s * 2.1 - .25, x + s * 2.1 + .25, 1.0, 5.6, 13, 13.6, 'rubber', 0x1c1e22, 'k') for s in (-1, 1)]; l and bx(x - 2.4, x + 2.4, 5.1, 5.7, 13, 13.7, 'rubber', 0x1c1e22, 'k'); l and lamp_box(x + 3.4, 6.6, 13.3, .6, .25, .5, 0xffd9a0)
    l and [turn([(.8, 10.2), (.8, 11), (1.1, 11.3)], pick(9, 6, 4), 'metal', 0xb8bcbc, x, 0) for x in (-18, -6, 6, 18)]


@thing('gate_port', reach=1.6)
def gate_port():
    """The entry of the port: a white sail 13 m high beside a long low wall with the name, waves of tile at its foot."""
    l = lv(); n = pick(12, 7, 4); slab(-11, 9, 0, 2.6, -.5, .5, 'plaster', 0xf4f0e4, .05); bx(-11, 9, 0, .7, .5, .62, 'tiles', 0x1f8fa0, 'kb'); words('PORT EVERGLADES', 1.35, 'sign', 0xffe6b8, -1.2, 1.65, .52, .12, res=2, far=True)
    A = [(9.4 + 5.6 * (1 - (1 - t) ** 1.8) * (1 - t) ** .5 * 2.0, 13 * t) for t in np.linspace(0, 1, n + 1)]
    for z, s in ((.22, 1), (-.22, -1)): V = [(8.6, 0, z)] + [(x, y, z) for x, y in A] ; face('paint', TRIM, V if s > 0 else V[::-1], [tuple(range(len(V)))])
    skin([(x, y, .22) for x, y in A], [(x, y, -.22) for x, y in A], 'paint', 0x2a9aa4); l and [lamp_box(x, .1, 2.2, .4, .3, .3, 0xffe2b0) for x in (-8, -3, 2, 7)]


@thing('spider', sea=True)
def spider():
    """A bollard with a rope's eye on it, and the rubber cylinder that keeps ships off the wall in front (+z)."""
    turn([(.42, 0), (.34, .5), (.55, .62), (.5, .85), (.2, .95)], pick(10, 6, 4), 'metal', 0xe8c040); lv() and pipe([(math.cos(a) * .5, .3, math.sin(a) * .5) for a in np.linspace(0, TAU, 9)[:-1]], .07, 'fabric', 0xe4d8b4, 4, closed=True); rod((-1.6, -1.2, 1.7), (1.6, -1.2, 1.7), .75, 'rubber', 0x1a1c1f, pick(10, 7, 4), cap=True)
@thing('portlamp')
def portlamp():
    """A light mast of the quays, 30 m, eight lamps on a ring."""
    rod((0, 0, 0), (0, 30, 0), .42, 'metal', 0xb8bec0, pick(9, 6, 3), .2); turn([(1.6, 29.4), (1.6, 29.8)], pick(12, 8, 5), 'metal', 0x8a9298, 0, 0, cap=''); [cb(math.cos(a) * 1.7, 29.0, math.sin(a) * 1.7, .7, .4, .7, 'lamp', 0xffe6bc) for a in np.linspace(0, TAU, pick(9, 9, 5))[:-1]]
@thing('buses')
def buses():
    """Two coaches waiting side by side: 12.5 m. Tint: their stripe."""
    for x, c in ((-1.9, 0xf4f4f0), (1.9, 0xf4f4f0)):
        l = lv(); bx(x - 1.25, x + 1.25, .45, 3.4, -6.2, 6.2, 'paint', c, 'b'); bx(x - 1.27, x + 1.27, 1.7, 2.8, -5.8, 6.23, 'glass', 0x141c24, 'tbk'); bx(x - 1.28, x + 1.28, .95, 1.25, -6.2, 6.0, 'paint', 0xffffff, 'tbk', tint=1); l and [rod((x + s * 1.1 - .16, .5, z), (x + s * 1.1 + .16, .5, z), .5, 'rubber', 0x17181b, pick(12, 8, 4), cap=True) for s in (-1, 1) for z in (-3.6, -2.4, 4)]; l and [cb(x + s * .9, .8, 6.22, .4, .2, .06, 'lamp', 0xfff4dc) for s in (-1, 1)]; l and cb(x, 3.4, 1, 1.6, .25, 3, 'paint', 0xe0e2de)
