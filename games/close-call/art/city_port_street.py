"""17th Street: the convention centre, the round tower, marina hotels, boatyards and racks, yacht dealers, chandlers, places to eat."""
from city_port_kit import *
from city_port_ships import WINDOW, GLASS, small_hull, cabin
from city_port_works import beam
from city_west_kit import facade, row, railing, ac, side, slab, parapet, awning, gable, hip, balcony, signbox, vent, lantern, downpipe, pot, step, plan, curved

CREAM, WHITE_, SEA, CORAL, SUN, NAVY_ = 0xf4efe2, 0xf6f5f0, 0x1f8f9a, 0xff6a55, 0xffb52e, 0x1d3a5c


def base(w, d, h=.18, col=0xc4bdb0): bx(-w / 2, w / 2, 0, h, -d, 0, 'concrete', col, 'b')


def rown(m, x0, x1, n, **o): return [dict(q, n=n) for q in row(m, x0, x1, **o)]


# ---------------------------------------------------------------- convention centre

@thing('conv', reach=2)
def conv():
    """The convention centre, 150 x 58 m: a hall under a roof that rises like a wave to a prow of glass at the right end, a loggia of slanted
    white masts with banners along the street. Front +z (z = 0 is the glass)."""
    l = lv(); w, d = 75, 58; n = pick(36, 18, 9); Y = lambda x: 13 + 9.5 * ((x + 75) / 150) ** 2.2 + 1.3 * math.sin((x + 75) / 150 * TAU * 1.5)
    X = np.linspace(-w, w, n + 1)
    qd((-w, 0, 0), (w, 0, 0), (w, .9, 0), (-w, .9, 0), 'stone', 0xcbbfa6); skin([(x, .9, 0) for x in X], [(x, 9.4, 0) for x in X], 'room', WINDOW, bay=3.2, seed=.4); skin([(x, 9.4, 0) for x in X], [(x, Y(x) - .2, 0) for x in X], 'glass', 0x3f8792)
    if l: [bx(x - .09, x + .09, .9, Y(x) - .2, 0, .22, 'paint', WHITE_, 'ktb') for x in np.linspace(-w + .1, w - .1, 48 if l == 2 else 20)]; bx(-w, w, 9.1, 9.7, 0, 1.0, 'paint', WHITE_, 'k'); l == 2 and bx(-w, w, 4.8, 5.0, 0, .2, 'paint', WHITE_, 'k')
    # roof: thick, white, over the street by 9 m
    F, B = 9, -d - 1.5; skin([(x, Y(x) - .2, F) for x in X], [(x, Y(x) + .9, F) for x in X], 'paint', WHITE_, smooth=60); skin([(x, Y(x) + .9, F) for x in X], [(x, Y(x) + .9, B) for x in X], 'metal', 0xeceee8, smooth=60); skin([(x, Y(x) - .2, 0) for x in X], [(x, Y(x) - .2, F) for x in X], 'wood' if l else 'paint', 0xd4b487, smooth=60)
    for s in (-1, 1): e = s * w; P = [(e, 0, 0), (e, 0, -d), (e, Y(e) - .2, -d), (e, Y(e) - .2, 0)]; qd(*(P if s > 0 else P[::-1]), 'plaster', 0xe9e2d2); P = [(e, Y(e) - .2, F), (e, Y(e) - .2, B), (e, Y(e) + .9, B), (e, Y(e) + .9, F)]; qd(*(P if s > 0 else P[::-1]), 'paint', SEA)
    qd((w, 0, -d), (-w, 0, -d), (-w, 13, -d), (w, 13, -d), 'plaster', 0xddd5c4)
    if l: qd((w + .04, 3, -4), (w + .04, 3, -40), (w + .04, 16, -40), (w + .04, 16, -4), 'room', WINDOW, uv=(0, 0, 9, 3), seed=.7); [lamp_box(x, Y(x) - .3, 5, .7, .1, .7, 0xffe2b0) for x in np.linspace(-w + 4, w - 4, 18)]
    # masts that lean out and carry the roof; banners between them
    for i, x in enumerate(np.linspace(-w + 6, w - 6, 11)):
        rod((x, 0, 6.5), (x + 1.2, Y(x) - .1, 8.2), .3, 'paint', WHITE_, pick(9, 6, 3), .2)
        if l and i % 2: qd((x + 1.4, 3.6, 7.4), (x + 3.4, 3.6, 7.4), (x + 3.4, 9.6, 7.9), (x + 1.4, 9.6, 7.9), 'fabric', (CORAL, SEA, SUN)[i // 2 % 3], both=True); l == 2 and qd((x + 1.6, 6.8, 7.8), (x + 3.2, 6.8, 7.8), (x + 3.2, 7.2, 7.84), (x + 1.6, 7.2, 7.84), 'sign', 0xffffff)
    words('GREATER LAUDERDALE CONVENTION CENTER', 2.7, 'sign', 0xffffff, 40, 12.6, .5, .25, res=1, far=True) if l else None
    bx(-w, w, 0, .16, 0, 12, 'stone', 0xd8cfbc, 'kb'); l == 2 and [bx(x - 2.4, x + 2.4, .16, .7, 9.4, 10.6, 'concrete', 0xe8e2d4, 'b') for x in np.linspace(-60, 60, 9)]
    l and [ac(x, 15.5 + 0 * x, z, 4, 2, 4) for x, z in ((-50, -30), (-34, -38), (-18, -30))]


@thing('tower17', reach=2)
def tower17():
    """The round tower of the marina, 21 floors: fins like a paddle wheel, a crown that turns on top with a ring of light, a two-storey foot."""
    l = lv(); n = pick(40, 24, 12); R, dh, fl = 13, 3.3, 17; y0 = 8
    turn([(19, 0), (19, 7)], n, 'room', WINDOW, 0, 0, cap='') if False else None
    P = [(math.cos(-a) * 20, math.sin(-a) * 20) for a in np.linspace(0, TAU, n + 1)]; P = [(x, -z) for x, z in P]; P = P if _ccw(P) else P[::-1]
    ring_wall(P, 0, .7, 'stone', 0xcbbfa6); ring_wall(P, .7, 6.4, 'room', WINDOW, bay=2.8); ring_wall([(x * 1.06, z * 1.06) for x, z in P], 6.4, 7.4, 'paint', WHITE_); lid([(x * 1.06, z * 1.06) for x, z in P], 7.4, 'concrete', 0xd8d2c4); lid([(x * 1.06, z * 1.06) for x, z in P], 6.4, 'paint', WHITE_, up=False)
    C = [(x * R / 20, z * R / 20) for x, z in P]; S = [(x * 1.13, z * 1.13) for x, z in C]
    for k in range(fl):
        y = y0 + k * dh; ring_wall(C, y, y + dh - .3, 'room', WINDOW, bay=3.3, floor=k, seed=k * .13 % 1)
        ring_wall(S, y - .35, y, 'paint', WHITE_)
        if l: lid(S, y, 'concrete', 0xd6d0c4); lid(S, y - .35, 'paint', 0xdad7ce, up=False); ring_wall([(x * .995, z * .995) for x, z in S], y, y + 1.05, 'glass', 0x86b8bc)
    m = 20 if l else 10
    for i in range(m): a = i / m * TAU; c, s = math.cos(a), math.sin(a); beam((c * 14.2, 7.4, s * 14.2), (c * 14.2, y0 + fl * dh, s * 14.2), .34, 1.5, CREAM) if False else fin(a, 12.9, 15.1, 7.4, y0 + fl * dh + .6, .34)
    t = y0 + fl * dh; Q = lambda r: [(x * r / 20, z * r / 20) for x, z in P]
    ring_wall(Q(15.2), t - .4, t + .6, 'paint', WHITE_); lid(Q(15.2), t + .6, 'concrete', 0xd8d2c4)
    skin([(x, t + .6, z) for x, z in Q(8)], [(x, t + 3, z) for x, z in Q(16.5)], 'paint', WHITE_, smooth=60); ring_wall(Q(16.5), t + 3, t + 3.7, 'sign', 0x58d8e8); skin([(x, t + 3.7, z) for x, z in Q(16.2)], [(x, t + 7.6, z) for x, z in Q(17.2)], 'room', WINDOW, bay=2.6, seed=.6); ring_wall(Q(18), t + 7.6, t + 8.4, 'sign', 0xff9a6a); lid(Q(18), t + 7.6, 'paint', WHITE_, up=False)
    skin([(x, t + 8.4, z) for x, z in Q(18)], [(x, t + 10.4, z) for x, z in Q(7)], 'paint', WHITE_, smooth=60); ring_wall(Q(7), t + 10.4, t + 13, 'paint', SEA); lid(Q(7), t + 13, 'concrete', 0xb8b2a6); rod((0, t + 13, 0), (0, t + 24, 0), .3, 'paint', WHITE_, pick(7, 5, 3), .1); lamp_box(0, t + 24, 0, .6, .6, .6, 0xff3a28)
    if l:
        for a in (.25, .25 + PI): c, s = math.cos(a), math.sin(a); words('SKYLINE 17', 2.4, 'sign', 0xffffff, c * 7.2, t + 11.6, s * 7.2, .2, ry=PI / 2 - a, res=1)
        [awning(-3, 3, 5, 6, .6, WHITE_, CORAL, .8, t2=0) for _ in [0]] if False else None; bx(-7, 7, 4.9, 5.5, 17, 28, 'paint', WHITE_); [rod((x, 0, 27), (x, 4.9, 27), .25, 'paint', WHITE_, 8) for x in (-6, 6)]; [lamp_box(x, 4.8, z, .5, .08, .5, 0xffe2b0) for x in (-4, 0, 4) for z in (21, 25)]
def _ccw(P): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:])) < 0
def fin(a, r0, r1, y0, y1, t, col=WHITE_, kind='paint'):
    """A thin upright blade standing out from a round wall."""
    c, s = math.cos(a), math.sin(a); u = np.array([-s, 0, c]) * t / 2; p, q = np.array([c * r0, 0, s * r0]), np.array([c * r1, 0, s * r1]); Y = np.array([0, 1., 0])
    for A, B in ((p + u, q + u), (q + u, q - u), (q - u, p - u)): qd(B + Y * y0, A + Y * y0, A + Y * y1, B + Y * y1, kind, col)


def slab_hotel(name, w, d, floors, bays, col, trim, kind, doc, crown=None, tint=1, foot=5.0):
    """A hotel slab: every room with a deep balcony; the ends tell the designs apart."""
    @thing(name, reach=1.6)
    def f():
        l = lv(); dh = 3.15; top = foot + floors * dh; W = w / 2; dp = 1.8
        for s in (0, 1):
            with at(0, 0, 0 if s == 0 else -d, ry=0 if s == 0 else PI):
                qd((-W, 0, -dp), (W, 0, -dp), (W, foot, -dp), (-W, foot, -dp), 'room', WINDOW, uv=(0, 0, round(w / 3), 1), seed=.8); l and [bx(x - .3, x + .3, 0, foot, -dp - .1, 0, 'stone', 0xd8cdb8, 'ktb') for x in np.linspace(-W + .3, W - .3, bays // 2 + 1)]
                for k in range(floors):
                    y = foot + k * dh; bx(-W, W, y - .28, y, -dp, 0, 'plaster', trim, 'k'); qd((-W, y, -dp), (W, y, -dp), (W, y + dh - .28, -dp), (-W, y + dh - .28, -dp), 'room', WINDOW, uv=(0, k + s * 40, bays, k + 1 + s * 40), seed=k * .19 % 1)
                    if kind == 'glass': qd((-W, y, -.04), (W, y, -.04), (W, y + 1.05, -.04), (-W, y + 1.05, -.04), 'glass', GLASS)
                    elif kind == 'solid': bx(-W, W, y, y + .95, -.12, 0, 'plaster', 0xffffff if k % 2 else trim, 'kb', tint=k % 2)
                    else: [bx(-W, W, y + e, y + e + (.1 if e > .9 else .05), -.1, 0, 'metal', 0xe8ecec, 'k' if l == 2 else 'kb') for e in ((.2, .45, .7, .95) if l == 2 else (.4, .95) if l else (.95,))]
                if l: V, Fc = [], []; [(V.extend([(x + a, yy, zz) for a, yy, zz in ((-.09, foot, -dp), (-.09, foot, 0), (-.09, top, 0), (-.09, top, -dp), (.09, foot, -dp), (.09, foot, 0), (.09, top, 0), (.09, top, -dp))]), Fc.extend([(8 * i, 8 * i + 1, 8 * i + 2, 8 * i + 3), (8 * i + 5, 8 * i + 4, 8 * i + 7, 8 * i + 6), (8 * i + 1, 8 * i + 5, 8 * i + 6, 8 * i + 2)])) for i, x in enumerate(np.linspace(-W + .09, W - .09, bays + 1))]; face('plaster', col, V, Fc, tint=tint)
                bx(-W, W, top - .28, top + .9, -dp, .15, 'plaster', trim, 'k')
        for s in (-1, 1): bx(*sorted((s * W, s * (W + .5))), 0, top + 1.6, -d - .3, .3, 'plaster', 0xffffff if tint else col, 'b', tint=tint); l and qd(*[(s * (W + .53), y, z) for y, z in (((foot, -d / 2 + 1), (foot, -d / 2 - 1), (top - 1, -d / 2 - 1), (top - 1, -d / 2 + 1)) if s > 0 else ((foot, -d / 2 - 1), (foot, -d / 2 + 1), (top - 1, -d / 2 + 1), (top - 1, -d / 2 - 1)))], 'room', WINDOW, uv=(0, 0, 1, floors))
        for s in (-1, 1):  # the blind ends: ribs, a joint at every floor, on two of the designs a tube of light the whole height
            X = s * (W + .5); a, b = sorted((X, X + s * .22)); [bx(a, b, foot, top + 1.6, z - .3, z + .3, 'plaster', trim, 'b') for z in (-d * .22, -d * .78)] if l else None
            if l == 2: [bx(*sorted((X, X + s * .06)), foot + k * dh - .08, foot + k * dh, -d - .3, .3, 'plaster', shade(trim, .8), 'fkb') for k in range(0, floors + 1)]
            if kind != 'bars' and floors < 12: bx(*sorted((X + s * .22, X + s * .34)), foot + 1, top + 1, -d * .22 - .07, -d * .22 + .07, 'neon', 0x46d8e6 if kind == 'glass' else 0xff5a78, 'b')
        qd((-W, top + .1, 0), (W, top + .1, 0), (W, top + .1, -d), (-W, top + .1, -d), 'concrete', 0xc8c2b4); bx(-5, 4, top, top + 4.4, -d + 3, -3.5, 'plaster', trim, 'b'); l and [ac(x, top + .1, -d / 2, 2, 1.5, 2) for x in (-W * .7, -W * .45, W * .45, W * .7)]
        bx(-W * .3, W * .3, foot - 1.1, foot - .4, 0, 7, 'plaster', trim); [rod((s * W * .26, 0, 6.4), (s * W * .26, foot - 1.1, 6.4), .28, 'plaster', trim, pick(9, 6, 4)) for s in (-1, 1)]; [lamp_box(x, foot - 1.16, z, .5, .08, .5, 0xffe2b0) for x in (-W * .15, 0, W * .15) for z in (2, 5)]
        if crown: crown(W, d, top)
    f.__doc__ = doc
def sail_crown(W, d, top):  # a white sail over the lift tower
    n = pick(10, 6, 3); A = [(-6 + 11 * t, top + 1 + 13 * t ** 1.7) for t in np.linspace(0, 1, n + 1)]; [face('paint', WHITE_, ([(x, y, z) for x, y in A] + [(5, top, z), (-6, top, z)])[:: s], [tuple(range(n + 3))]) for z, s in ((-d / 2 - .4, 1), (-d / 2 + .4, -1))]; skin([(x, y, -d / 2 - .4) for x, y in A], [(x, y, -d / 2 + .4) for x, y in A], 'sign', 0x58d8e8); skin([(x, y, -d / 2 + .4) for x, y in A], [(x, y, -d / 2 - .4) for x, y in A], 'sign', 0x58d8e8)
def beam_crown(W, d, top):  # a pergola the whole length
    [bx(x - .2, x + .2, top + 4.2, top + 4.8, -d - .6, 1.6, 'paint', CORAL) for x in np.linspace(-W, W, pick(22, 11, 5))]; [bx(-W, W, top + 3.9, top + 4.2, z - .15, z + .15, 'paint', CORAL) for z in (-d + 1, 0)]; [bx(x - .2, x + .2, top, top + 4, z - .2, z + .2, 'paint', CORAL) for x in np.linspace(-W, W, 5) for z in (-d + 1, 0)]
slab_hotel('hotel_m1', 58, 17, 9, 14, 0xffffff, WHITE_, 'glass', 'The marina hotel, 9 floors under a sail. Tint: walls.', sail_crown)
slab_hotel('hotel_m2', 44, 16, 7, 10, 0xffffff, CREAM, 'solid', 'A hotel of the sixties, 7 floors, coloured balconies, a coral pergola on the roof. Tint: every second balcony.', beam_crown)
slab_hotel('hotel_m3', 34, 18, 14, 8, 0xffffff, WHITE_, 'bars', 'A slim hotel, 14 floors.')
slab_hotel('condo17', 30, 24, 25, 7, 0xffffff, WHITE_, 'glass', 'A tower of flats, 25 floors, 85 m. Tint: walls.', sail_crown)


# ---------------------------------------------------------------- boats ashore

@thing('rack', reach=1.4)
def rack():
    """A dry stack: four tiers of boats on a steel rack under a roof, 33 x 11 m, 15 m high. Bows at +z. Tint: the roof's edge."""
    l = lv(); c = 0xe4e8ea; n = 10; w = 33
    for i in range(n + 1): x = -w / 2 + w * i / n; [bx(x - .12, x + .12, 0, 14.4, z - .15, z + .15, 'metal', c, 'tb') for z in ((-10, -5, 0) if l == 2 else (-10, 0))]
    for k in range(1, 5): y = k * 3.3; [bx(-w / 2, w / 2, y - .22, y, z - .1, z + .1, 'metal', c) for z in ((-8, -2) if l else (-2,))]
    bx(-w / 2 - 1, w / 2 + 1, 14.4, 14.6, -11.2, 1.8, 'metal', 0xd8dcda); bx(-w / 2 - 1, w / 2 + 1, 14.0, 15.4, 1.8, 2.0, 'metal', 0xffffff, tint=1); qd((w / 2, 0, -11), (-w / 2, 0, -11), (-w / 2, 14.4, -11), (w / 2, 14.4, -11), 'metal', 0xb8c4c4)
    H = [0xf6f6f2, 0x1f3f6a, 0xf6f6f2, 0x8fd0d0, 0xf6f6f2, 0xd84a38, 0x2a2d33, 0xf6f6f2, 0xf0c040]
    for k in range(4):
        for i in range(n):
            if hashy(i, k, 11) < .14: continue
            x, y = -w / 2 + w * (i + .5) / n, k * 3.3 + .1; col = H[int(hashy(i, k, 4) * 9)]; L = 7.5 + 2.4 * hashy(i, k, 6); hb = 1.18; z1 = .8 + .6 * hashy(i, k, 7); zb = z1 - L
            V = [(-hb, y + 1.35, zb), (hb, y + 1.35, zb), (hb * .98, y + 1.45, z1 - 3), (0, y + 1.75, z1), (-hb * .98, y + 1.45, z1 - 3), (-hb * .8, y + .5, zb), (hb * .8, y + .5, zb), (hb * .72, y + .5, z1 - 3.2), (0, y + .9, z1 - .8), (-hb * .72, y + .5, z1 - 3.2), (0, y, zb), (0, y + .05, z1 - 3.4)]; V = [(a + x, b, c_) for a, b, c_ in V]
            face('paint', col, V, [(6, 7, 2, 1), (7, 8, 3, 2), (8, 9, 4, 3), (9, 5, 0, 4), (5, 6, 1, 0), (10, 11, 7, 6), (11, 8, 7), (11, 9, 8), (10, 5, 9, 11), (5, 10, 6)]); l and face('paint', 0xe8e6de, V, [(0, 1, 2, 3, 4)])
            if l: cb(x, y + 1.4, z1 - 4.6, 1.1, 1.0, 1.2, 'paint', 0xf0f0ea, 'b'); cb(x, y + 2.35, z1 - 4.5, 1.3, .06, 1.7, 'fabric', H[int(hashy(i, k, 8) * 9)]); l == 2 and [bx(x + s * .55 - .02, x + s * .55 + .02, y + 1.4, y + 2.35, z1 - 5, z1 - 4.96, 'chrome', 0xd8dcde, 'tb') for s in (-1, 1)]; [bx(x + e - .18, x + e + .18, y + .7, y + 1.9, zb - .55, zb - .05, 'paint', 0x23262b, 'k') for e in (-.3, .3)] if l == 2 else None
    lv() and [lamp_box(x, 14.1, -.5, 2.4, .1, .3, 0xeaf6ff) for x in (-12, -4, 4, 12)]


@thing('travelift', reach=1.2)
def travelift():
    """A boat hoist on four tall wheels, blue, slings hanging in it: 11 m wide, 13 m high, 14 m long."""
    l = lv(); c = 0x2462b8
    for s in (-1, 1):
        bx(s * 5.2 - .35, s * 5.2 + .35, 1.5, 2.3, -7.4, 7.4, 'paint', c); bx(s * 5.2 - .4, s * 5.2 + .4, 11.4, 12.4, -7, 7, 'paint', c); [bx(s * 5.2 - .35, s * 5.2 + .35, 2.3, 11.4, z - .35, z + .35, 'paint', c, 'tb') for z in (-6, 6)]
        for z in (-6.6, 6.6): rod((s * 5.2 - .45, .95, z), (s * 5.2 + .45, .95, z), .95, 'rubber', 0x17181b, pick(14, 9, 5), cap=True); l and rod((s * 5.2 - .48, .95, z), (s * 5.2 + .48, .95, z), .45, 'metal', 0xe8b030, pick(10, 7, 4), cap=True)
    bx(-5.5, 5.5, 11.6, 12.6, -7, -6, 'paint', c); l and words('BLUEWATER YARD', .72, 'paint', WHITE_, 5.62, 11.9, 0, .03, ry=PI / 2, res=1); l and words('BLUEWATER YARD', .72, 'paint', WHITE_, -5.62, 11.9, 0, .03, ry=-PI / 2, res=1); bx(3.9, 5, 2.3, 4.4, -2, 1, 'paint', 0xe8b030)
    for z in (-3, 3):  # slings under a keel
        P = [(-4.8, 11.6), (-3.2, 3.2), (-1.4, 1.5), (0, 1.2), (1.4, 1.5), (3.2, 3.2), (4.8, 11.6)]; [bx(0, 0, 0, 0, 0, 0, 'fabric', 0) if False else beam((a, b, z), (c_, d, z), .5, .06, 0xf0a030, 'fabric') for (a, b), (c_, d) in zip(P, P[1:])]
    lamp_box(-5.2, 12.5, 6.4, .35, .45, .35, 0xff9a28)
@thing('cradle', reach=1)
def cradle():
    """Blocks and stands that hold a boat 1.6 m off the ground: 9 m long, 4 m wide."""
    [cb(0, 0, z, 1.2, 1.5, .5, 'wood', 0x9a7a50, 'b') for z in (-3.6, 0, 3.6)]
    for s in (-1, 1):
        for z in (-3.4, -.6, 2.4): t = (s * 1.7, 2.3, z); [rod((s * 1.7 + a, 0, z + b), (s * 1.75, 1.3, z), .05, 'metal', 0xd84a38, 3) for a, b in ((-.4, -.4), (.5, -.4), (.1, .5))]; rod((s * 1.75, 1.3, z), t, .05, 'metal', 0xb8bcbc, 4); cb(s * 1.68, 2.25, z, .4, .1, .4, 'wood', 0xc8a060)


# ---------------------------------------------------------------- shops and dealers

@thing('dealer_a', reach=1.4)
def dealer_a():
    """A yacht dealer: a roof like a white wing over a tall glass hall, 32 x 17 m. Tint: the fascia."""
    l = lv(); w, d = 16, 16; base(34, 19); 
    with at(0, .18, -2.5):
        P = [(-w, 0), (w, 0), (w, -d + 3), (-w, -d + 3), (-w, 0)]; ring_wall(P, 0, 6, 'room', WINDOW, bay=3.4, seed=.2)
        if l: [bx(x - .07, x + .07, 0, 6.6, 0, .16, 'metal', 0x2a2d31, 'ktb') for x in np.linspace(-w + .07, w - .07, 11)]; bx(-w, w, 3.0, 3.12, 0, .14, 'metal', 0x2a2d31, 'k'); [bx(s * w - .1, s * w + .1, 0, 6.6, -d + 3, 0, 'metal', 0x2a2d31, 'b') if False else None for s in (-1, 1)]
        ring_wall(P, 6, 6.8, 'plaster', WHITE_)
        for a, b, y0, y1 in ((2.4, -d + 2, 7.9, 6.3),): qd((-w - 2, y0, a), (w + 2, y0, a), (w + 2, y1, b), (-w - 2, y1, b), 'metal', 0xe8ebe6); qd((-w - 2, y1 - .5, b), (w + 2, y1 - .5, b), (w + 2, y0 - .7, a), (-w - 2, y0 - .7, a), 'wood', 0xd4b487); qd((-w - 2, y0 - .7, a), (w + 2, y0 - .7, a), (w + 2, y0, a), (-w - 2, y0, a), 'paint', 0xffffff, tint=1); [qd(*([(s * (w + 2), y0 - .7, a), (s * (w + 2), y1 - .5, b), (s * (w + 2), y1, b), (s * (w + 2), y0, a)][:: s]), 'paint', 0xffffff, tint=1) for s in (-1, 1)]
        [lamp_box(x, 6.9, 1, .4, .1, .4, 0xffe2b0) for x in (-12, -6, 0, 6, 12)]
    bx(-w - .3, -w + 5, .18, 8.6, -8, -2.2, 'stone', 0xc8b48c, 'b'); signbox(-w + .2, -w + 4.5, 6.2, 8.2, -2.2) if l else None


@thing('dealer_b', reach=1.4)
def dealer_b():
    """Two white boxes, the upper one pushed out over the lower, big square windows, a stair of steel: 24 x 15 m. Tint: the upper box."""
    l = lv(); base(26, 17)
    with at(0, .18, -3.2):
        facade(-12, 12, 0, 4, [dict(x=-7.5, y=.1, w=7.6, h=3.3, k='shop'), dict(x=0, y=0, w=2.4, h=2.9, k='glassdoor'), dict(x=7.5, y=.1, w=7.6, h=3.3, k='shop')], 'plaster', CREAM)
        with side('l', 24, 13): facade(-6.5, 6.5, 0, 4, [], 'plaster', CREAM)
        with side('r', 24, 13): facade(-6.5, 6.5, 0, 4, [], 'plaster', CREAM)
    with at(1.5, 4.2, -.6):
        facade(-12.5, 11.5, 0, 4.4, rown(4, -12, 11, (3, 1), w=4.4, h=2.7, y=.8, k='slide'), 'plaster', 0xffffff, tint=1); bx(-12.5, 11.5, -.02, 0, -15, 0, 'plaster', 0xe8e4da, 'tfklr'); parapet(-12.5, 11.5, -15, 0, 3.8, .6, .25, 'plaster', 0xffffff, tint=1)
        for s, x in (('l', -12.5), ('r', 11.5)):
            with at(x, 0, -7.5, ry=-PI / 2 if s == 'l' else PI / 2): facade(-7.5, 7.5, 0, 4.4, row(2, -7, 7, w=3.4, h=2.2, y=1, k='slide'), 'plaster', 0xffffff, tint=1)
        bx(-12.5, 11.5, 0, 4.4, -15.05, -15, 'plaster', 0xe8e4da, 'ftb'); l and [ac(x, 3.8, -8) for x in (-6, 2)]; lamp_box(-.5, -.08, -1.4, 20, .06, .14, 0xffe2b0)


@thing('chand_a', reach=1.3)
def chand_a():
    """A chandler's shed: a front of blue boards with a false gable like a ship's bow, roll door, buoys and anchors outside. 22 x 14 m. Tint: boards."""
    l = lv(); base(24, 16)
    with at(0, .18, -2):
        items = [dict(x=-7, y=.5, w=5.4, h=2.5, k='shop', n=(4, 1)), dict(x=-1.6, y=0, w=1.9, h=2.7, k='glassdoor'), dict(x=6.4, y=0, w=5.6, h=3.6, k='roll')]
        facade(-11, 11, 0, 4.6, items, 'wood', 0xffffff, tint=1); face('wood', 0xffffff, [(-11, 4.6, 0), (11, 4.6, 0), (11, 5.6, 0), (4, 7.4, 0), (0, 9, 0), (-4, 7.4, 0), (-11, 5.6, 0)], [tuple(range(7))], tint=1); face('wood', 0xe0e0d8, [(-11, 4.6, -.25), (11, 4.6, -.25), (11, 5.6, -.25), (4, 7.4, -.25), (0, 9, -.25), (-4, 7.4, -.25), (-11, 5.6, -.25)], [tuple(range(7))[::-1]], tint=1)
        T = [(11, 5.6), (4, 7.4), (0, 9), (-4, 7.4), (-11, 5.6)]; [beam((a, b, -.12), (c, d, -.12), .5, .16, WHITE_) for (a, b), (c, d) in zip(T, T[1:])]
        for s in ('l', 'r'):
            with side(s, 22, 12): facade(-6, 6, 0, 4.6, row(2, -5, 5, w=1.6, h=1.3, y=1.6, k='slide'), 'metal', 0xdfe4e0)
        gable(-11, 11, -12, -.3, 4.6, 1.9, .3, 0xa8b4b4, kind='metal', wall=('metal', 0xdfe4e0), along='x'); awning(-10.4, 1.2, 3.6, 1.9, .5, WHITE_, SEA, .6, t2=0)
        if l == 2:
            for i, c in enumerate((CORAL, SUN, WHITE_, SEA, CORAL)): ball(-10 + i * .8, .45 + (i % 2) * .1, 1.2, .4, 'paint', c, 10, 7)
            rod((2.4, 0, .9), (2.4, 2.6, .5), .09, 'metal', 0x3a4046, 6); pipe([(2.4 + math.cos(a) * 1.0, .75 - math.sin(a) * .7, .9) for a in np.linspace(.15, PI - .15, 7)], .1, 'metal', 0x3a4046, 6); rod((1.7, 2.2, .55), (3.1, 2.2, .55), .06, 'metal', 0x3a4046, 5)
        [lantern(x, 4.0, .05) for x in (-10.6, 2.6, 10.4)] if l else None


@thing('chand_b', reach=1.3)
def chand_b():
    """A two-storey block of shops of the fifties: 26 x 13 m, an egg-crate of concrete upstairs, four shops with awnings below. Tint: walls."""
    l = lv(); base(28, 16); shops = [dict(x=-9.75 + i * 6.5 - .9, y=.45, w=3.6, h=2.3, k='shop', n=(2, 1)) for i in range(4)] + [dict(x=-9.75 + i * 6.5 + 2.1, y=0, w=1.1, h=2.7, k='glassdoor', leaves=1) for i in range(4)]
    with at(0, .18, -3):
        facade(-13, 13, 0, 3.6, shops, 'plaster', 0xffffff, tint=1); facade(-13, 13, 3.6, 7.0, row(8, -12.6, 12.6, w=2.2, h=1.7, y=4.4, k='jal'), 'plaster', WHITE_)
        if l: [bx(x - .06, x + .06, 3.6, 7.0, 0, 1.1, 'concrete', 0xffffff, 'k', tint=1) for x in np.linspace(-13, 13, 17 if l == 2 else 9)]; [bx(-13, 13, y - .06, y + .06, 0, 1.1, 'concrete', WHITE_, 'k') for y in (3.66, 5.3, 6.95)]
        for s in ('l', 'r'):
            with side(s, 26, 12): facade(-6, 6, 0, 7, row(2, -5, 5, w=1.5, h=1.3, y=4.6, k='jal'), 'plaster', 0xffffff, tint=1)
        with side('k', 26, 12): facade(-13, 13, 0, 7, row(6, -12, 12, w=1.5, h=1.2, y=4.6, k='jal') + [dict(x=-9.75 + i * 6.5, y=0, w=1.2, h=2.2, k='roll') for i in range(4)] + [dict(x=-7.6 + i * 6.5, y=1.3, w=1.6, h=.9, k='jal') for i in range(3)], 'plaster', 0xffffff, tint=1); l and [ac(x, .05, 1.0) for x in (-11.8, 1.4, 11.2)]
        parapet(-13, 13, -12, 0, 6.6, .5, .2, 'plaster', 0xffffff, tint=1); [awning(-12.6 + i * 6.5, -7 + i * 6.5, 3.35, 1.7, .5, WHITE_, (CORAL, SEA, SUN, NAVY_)[i], .55, t2=0) for i in range(4)]; l and [ac(x, 6.6, -6) for x in (-8, 0, 7)]
        l and [signbox(-12.3 + i * 6.5, -7.3 + i * 6.5, 3.05, 3.55, .04, .1) for i in range(0)]


@thing('seafood', reach=1.4)
def seafood():
    """The Rusty Grouper: a barn of weathered boards on short piles, a porch all round, a tin roof with a lantern, a steel fish on the ridge. 24 x 18 m."""
    l = lv(); [rod((x, 0, z), (x, 1, z), .2, 'wood', 0x7a6248, 6) for x in np.linspace(-13, 13, 7) for z in (-19, -10, 0)] if l else None; bx(-14, 14, .9, 1.15, -20, 1, 'deck', 0xa88c66)
    with at(0, 1.15, -4):
        facade(-10, 10, 0, 3.6, [dict(x=-6.6, y=.8, w=3.6, h=1.9, k='shut' if False else 'grid', n=(6, 3)), dict(x=0, y=0, w=2.6, h=2.6, k='french'), dict(x=6.6, y=.8, w=3.6, h=1.9, k='grid', n=(6, 3))], 'wood', 0x8fb0b0)
        for s in ('l', 'r'):
            with side(s, 20, 13): facade(-6.5, 6.5, 0, 3.6, rown(2, -5.6, 5.6, (6, 3), w=3.4, h=1.9, y=.8, k='grid'), 'wood', 0x8fb0b0)
        with side('k', 20, 13): facade(-10, 10, 0, 3.6, [], 'wood', 0x8fb0b0)
        hip(-10, 10, -13, 0, 3.6, 3.8, 4.2, 0xb8c0be, kind='metal', fascia=WHITE_); bx(-2, 2, 6.6, 8.4, -8, -5, 'room', WINDOW, 'tb'); hip(-2, 2, -8, -5, 8.4, 1.1, .5, 0xb8c0be, kind='metal')
        [rod((x, 0, 3.8), (x, 2.8, 3.8), .11, 'wood', WHITE_, 6) for x in np.linspace(-13, 13, 8)]; l and [railing((a, 0, 4.4), (b, 0, 4.4), 1.0, WHITE_, .2, 'wood', thin=.02) for a, b in ((-13.6, -2.4), (2.4, 13.6))]; l and [lamp_box(x, 2.7, 3, .25, .3, .25, 0xffc070) for x in np.linspace(-12, 12, 9)]; l and [bx(x - .5, x + .5, .72, .78, z - .5, z + .5, 'wood', 0xa8784a) or bx(x - .05, x + .05, 0, .72, z - .05, z + .05, 'metal', 0x3a4046, 'tb') for x in (-11.4, -8, -4.6, 4.6, 8, 11.4) for z in (2.4,)]
        F = [(-3.4, 0), (-2.2, .9), (-.4, 1.25), (1.4, .9), (2.6, .15), (3.7, 1.1), (3.5, 0), (3.7, -1.1), (2.6, -.15), (1.4, -.8), (-.6, -1.0), (-2.4, -.7)]; [face('sign', 0xff8a4a, [(x, 11 + y, -6.5 + z) for x, y in F][:: s], [tuple(range(12))]) for z, s in ((.1, -1), (-.1, 1))]; rod((0, 9.2, -6.5), (0, 10.2, -6.5), .08, 'metal', 0x4a5056, 5)
    bx(-1.6, 1.6, 0, 1.0, 1, 3, 'deck', 0xa88c66, 'b')


@thing('motel17', reach=1.4)
def motel17():
    """A motel on two floors round a corner, 40 x 9 m: open gallery, coloured doors, zigzag roof over the office. Tint: walls."""
    l = lv(); base(42, 13); doors = lambda y: sum([[dict(x=-17.5 + i * 5 - 1.1, y=y, w=1.0, h=2.2, k='door', dc=(CORAL, SEA, SUN)[i % 3], dk='paint'), dict(x=-17.5 + i * 5 + .9, y=y + .75, w=2.0, h=1.4, k='jal')] for i in range(6)], [])
    with at(0, .18, -4):
        facade(-20, 10, 0, 3.0, doors(0), 'plaster', 0xffffff, tint=1); facade(-20, 10, 3.0, 6.0, [dict(o, y=o['y'] + 0) for o in doors(3.0)], 'plaster', 0xffffff, tint=1); bx(-20, 10, 2.85, 3.0, 0, 1.6, 'concrete', WHITE_, 'k'); bx(-20.4, 10, 6.0, 6.35, -8.2, 2.0, 'concrete', WHITE_); railing((-20, 3.0, 1.55), (10, 3.0, 1.55), 1.0, WHITE_, .16, 'metal'); [rod((x, 0, 1.5), (x, 6, 1.5), .06, 'metal', WHITE_, 5) for x in np.linspace(-20, 10, 7)]; l and [lamp_box(-15 + i * 5, y, .3, .2, .14, .2, 0xffd9a0) for i in range(5) for y in (2.6, 5.7)]
        for s, x in ((-1, -20),): qd((x, 0, -8), (x, 0, 0), (x, 6, 0), (x, 6, -8), 'plaster', 0xffffff, tint=1)
        qd((10, 0, -8), (-20, 0, -8), (-20, 6, -8), (10, 6, -8), 'plaster', 0xe4ddcc)
        bx(10, 20, 0, 4.2, -8, 3, 'room', WINDOW, 'tbk', uv=None) if False else [ring_wall([(10, 3), (20, 3), (20, -8), (10, -8), (10, 3)], 0, 4.2, 'room', WINDOW, bay=2.5, seed=.5)]; [bx(x - .06, x + .06, 0, 4.2, 3, 3.1, 'metal', WHITE_, 'k') for x in np.linspace(10.1, 19.9, 5)] if l else None
        Z = [(9 + i * 2, 4.2 + (i % 2) * 2.0) for i in range(7)]
        for (a, b), (c, e) in zip(Z, Z[1:]): qd((a, b + .2, 5), (c, e + .2, 5), (c, e + .2, -9), (a, b + .2, -9), 'paint', WHITE_); qd((a, b, -9), (c, e, -9), (c, e, 5), (a, b, 5), 'paint', SUN); qd((a, b, 5), (c, e, 5), (c, e + .2, 5), (a, b + .2, 5), 'paint', CORAL)


@thing('diveshop', reach=1.3)
def diveshop():
    """A small white cube with a red front and a slanting white stripe, the divers' flag; tanks in a rack; a mask for a window. 13 x 11 m."""
    l = lv(); base(15, 14)
    with at(0, .18, -3):
        facade(-6.5, 6.5, 0, 5.2, [dict(x=-2.6, y=.5, w=5.4, h=2.3, k='shop', n=(3, 1)), dict(x=3.6, y=0, w=1.8, h=2.5, k='glassdoor')], 'plaster', 0xd8342a)
        qd((-6.5, 5.2, .03), (-6.5, 4.3, .03), (4.6, 3.05, .03), (6.5, 3.05, .03), 'paint', WHITE_, both=False) ; qd((-6.5, 4.0, .03), (6.5, 2.86, .03), (6.5, 3.5, .03), (-6.5, 5.2, .03), 'paint', WHITE_)
        for s in ('l', 'r'):
            with side(s, 13, 10): facade(-5, 5, 0, 5.2, [], 'plaster', WHITE_)
        with side('k', 13, 10): facade(-6.5, 6.5, 0, 5.2, [], 'plaster', WHITE_)
        parapet(-6.5, 6.5, -10, 0, 4.7, .5, .2, 'plaster', WHITE_); l and [ac(-2, 4.7, -6), vent(3, 4.7, -4)]
        if l == 2: [turn([(.11, 0), (.11, .62), (.05, .72), (.05, .8)], 9, 'metal', c, 5.6 + (i % 3) * .28 - .3, .55 + i // 3 * .28) for i, c in enumerate((SUN, 0xb8bcbc, SEA, SUN, CORAL, 0xb8bcbc))]
        lamp_box(0, 5.4, .5, 5, .12, .2, 0xffe2b0)


@thing('tikibar', reach=1.3)
def tikibar():
    """A round bar under a thatched cone, stools, strings of lamps to four poles. 14 m across."""
    l = lv(); n = pick(16, 10, 7); cyl(0, 0, 0, .25, 7, n, 'deck', 0xb8986a); [rod((math.cos(a) * 4.4, .25, math.sin(a) * 4.4), (math.cos(a) * 4.4, 3, math.sin(a) * 4.4), .14, 'wood', 0x8a6a44, 6) for a in np.linspace(0, TAU, 9)[:-1]]
    for r0, y0, r1, y1 in ((6.2, 2.7, 3.0, 5.2), (3.6, 4.9, .2, 7.6)): turn([(r0, y0), (r0 * .98, y0 + .35), (r1, y1)], n, 'wood', 0xb89a5c, cap='', smooth=60); turn([(r1, y1 - .1), (r0 * .98, y0)], n, 'wood', 0x8a7244, cap='')
    turn([(3.0, .25), (3.0, 1.3), (3.5, 1.32), (3.5, 1.42), (2.4, 1.42)], n, 'wood', 0x7a4a2c, cap=''); turn([(1.0, .25), (1.0, 2.4)], 6, 'room', WINDOW, uv=True); l == 2 and [(rod((math.cos(a) * 4, .25, math.sin(a) * 4), (math.cos(a) * 4, .95, math.sin(a) * 4), .05, 'metal', 0x3a4046, 4), cyl(math.cos(a) * 4, math.sin(a) * 4, .95, 1.05, .22, 8, 'fabric', CORAL)) for a in np.linspace(.2, TAU, 11)[:-1]]
    for sx in (-1, 1):
        for sz in (-1, 1): rod((sx * 9, 0, sz * 9), (sx * 9, 4.6, sz * 9), .09, 'wood', 0x8a6a44, 5); bulbs((sx * 9, 4.5, sz * 9), (sx * .3, 7.2, sz * .3), pick(12, 8, 3), .8, .16, (0xffd080, 0xff9a6a, 0x8ae0d0)[(sx + sz) % 3])


@thing('office17', reach=1.6)
def office17():
    """Six floors of offices, blue glass behind white frames that step: 34 x 20 m. Tint: frames."""
    l = lv(); W, d = 17, 20; ring = [(-W, 0), (W, 0), (W, -d), (-W, -d), (-W, 0)]
    for k in range(6):
        y = k * 3.9; ring_wall(ring, y + .5, y + 3.9, 'room', WINDOW, bay=2.4, floor=k, seed=k * .21 % 1); o = .5 if k % 2 else .9; bx(-W - o, W + o, y, y + .5, -d - o, o, 'plaster', 0xffffff, tint=1)
        if l: [bx(x - .12, x + .12, y + .5, y + 3.9, 0, o - .1, 'plaster', 0xffffff, 'ktb', tint=1) for x in np.linspace(-W, W, 9) + (0 if k % 2 else 1.0)[None] if False] if False else [bx(x - .12, x + .12, y + .5, y + 3.9, 0, .45, 'plaster', 0xffffff, 'ktb', tint=1) for x in np.linspace(-W + .12, W - .12, 13 if k % 2 else 9)]
    bx(-W - .5, W + .5, 23.4, 24.6, -d - .5, .5, 'plaster', 0xffffff, 'b', tint=1); l and [ac(x, 24.6, -10, 3, 2, 3) for x in (-8, 0, 8)]; bx(-4, 4, 3.4, 3.9, 0, 5, 'plaster', WHITE_); lamp_box(0, 3.32, 2.5, 5, .08, .4, 0xffe2b0)


@thing('pylon17', reach=1)
def pylon17():
    """A sign on two slim legs beside the road: a board 6 x 2.6 m at 5 m, a smaller one under it, a star of neon on top. Pictures go at z = .22."""
    [bx(x - .14, x + .14, 0, 8.4, -.14, .14, 'metal', WHITE_, 'b') for x in (-2.2, 2.2)]; signbox(-3, 3, 5, 7.6, -.2, .4, col=0x24272c); signbox(-2.2, 2.2, 3.7, 4.7, -.15, .3, col=0x24272c)
    if lv(): [rod((0, 8.9, 0), (math.cos(a) * .95, 8.9 + math.sin(a) * .95, 0), .06, 'neon', (0xff7a4a, 0x58e0e8)[i % 2], 4) for i, a in enumerate(np.linspace(0, TAU, 9)[:-1])]
    bx(-2.8, 2.8, 0, .5, -.7, .7, 'stone', 0xc8b48c, 'b')


@thing('air_sign', reach=1)
def air_sign():
    """The airport's name on a long low wall, 20 m, with a fin of a tail beside it."""
    slab(-10, 9, 0, 1.9, -.4, .4, 'plaster', WHITE_, .04); bx(-10, 9, 0, .4, .4, .5, 'tiles', SEA, 'kb'); words('LAUDERDALE INTERNATIONAL', 1.0, 'sign', 0xffffff, -.6, 1.2, .42, .1, res=1, far=True); F = [(8.4, 0), (13, 0), (15, 8.5), (12.4, 8.5)]; [face('paint', SEA, [(x, y, z) for x, y in F][:: s], [(0, 1, 2, 3)]) for z, s in ((.25, 1), (-.25, -1))]; [qd((a[0], a[1], .25), (a[0], a[1], -.25), (b[0], b[1], -.25), (b[0], b[1], .25), 'paint', WHITE_, both=True) for a, b in zip(F, F[1:] + F[:1])]
    if lv(): [ball(12.3, 4.4, z, 1.1, 'sign', SUN, 14, 5, (1, 1, .08)) for z in (-.28, .28)]


# ---------------------------------------------------------------- docks

@thing('sails3', reach=1.6)
def sails3():
    """Three sails of white steel on one round foot, 8 to 12 m high, each with a line of light up its edge."""
    l = lv(); n = pick(14, 7, 4); T = np.linspace(0, 1, n + 1); N = pick(28, 14, 8); turn([(4.2, 0), (4.2, .55), (3.8, .7), (0, .7)], N, 'stone', 0xe8dcc4)
    for k, (h, w, a, c) in enumerate(((12, 4.4, 0, 0x58d8e8), (9.6, 3.8, TAU / 3, 0xff9a6a), (8, 3.4, TAU * 2 / 3, 0xffd060))):
        with at(math.cos(a) * 1.5, .6, -math.sin(a) * 1.5, ry=a + .5):
            M = [(-.35 * math.sin(PI * t), h * t, .5 * math.sin(PI * t)) for t in T]; L = [(w * (1 - t) ** .8 + .5 * math.sin(PI * t), h * t * .96 + .25, -.7 * math.sin(PI * t * .9) * (1 - t)) for t in T]
            K = [(x * .55 + p * .45, y * .5 + q * .5, (z + s) / 2 + .55 * math.sin(PI * t)) for (x, y, z), (p, q, s), t in zip(M, L, T)] if l else None
            for A, B in ((M, K), (K, L)) if K else ((M, L),): skin(A, B, 'plaster', WHITE_, smooth=60); skin(B, A, 'plaster', WHITE_, smooth=60)
            pipe(M, .12, 'metal', 0xdfe4e6, pick(7, 5, 3)); l and pipe([(x + .03, y, z) for x, y, z in L], .07, 'neon', c, pick(6, 4, 3))


@thing('dock_f', sea=True, reach=1)
def dock_f():
    """A floating dock, 40 x 3 m along z, on piles with white caps, with pedestals that carry water, power and a lamp. Its deck lies .7 m up."""
    l = lv(); bx(-1.5, 1.5, .15, .7, -20, 20, 'concrete', 0xc8c4b8, 'b'); qd((-1.45, .71, 20), (1.45, .71, 20), (1.45, .71, -20), (-1.45, .71, -20), 'deck', 0xc0a27a)
    for z in np.arange(-18, 19, 9): [(rod((s * 1.75, -2.4, z), (s * 1.75, 3.0, z), .2, 'wood', 0x7a6248, pick(8, 6, 4)), turn([(.24, 3.0), (.02, 3.5)], pick(8, 6, 4), 'paint', WHITE_, s * 1.75, z, cap='')) for s in (-1, 1)]
    for z in np.arange(-13.5, 14, 9): cb(1.1, .7, z, .28, .95, .28, 'paint', WHITE_); lamp_box(1.1, 1.66, z, .3, .14, .3, 0xffe2b0); l == 2 and cb(-1.0, .7, z + 2, .9, .5, .5, 'paint', WHITE_)
