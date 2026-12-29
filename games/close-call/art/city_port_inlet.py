"""The bridges and the inlet: tender houses, pylons and banners; breakwaters, the little lighthouse, the Coast Guard, the mangrove park."""
from city_port_kit import *
from city_port_ships import WINDOW, GLASS
from city_port_works import beam
from city_port_street import fin, base, rown, _ccw, CREAM, WHITE_, SEA, CORAL, SUN
from city_west_kit import facade, row, railing, ac, side, slab, parapet, awning, gable, hip, lantern, tiles


def round_path(r, n, x=0, z=0): P = [(x + math.cos(a) * r, z - math.sin(a) * r) for a in np.linspace(0, TAU, n + 1)]; return P if _ccw(P) else P[::-1]


@thing('tender', sea=True, reach=1.4)
def tender():
    """A bridge tender's house on its own pier: eight-sided, coral and white, glass all round, a roof of sea-green tiles. y = 0 is the road's deck."""
    l = lv(); n = 8; r = 2.9; P = round_path(r, n); Q = lambda k: [(x * k, z * k) for x, z in P]
    ring_wall(Q(1.25), -18, -3, 'concrete', 0xcfc7b8); ring_wall(Q(1.1), -3, -.6, 'concrete', CREAM); skin([(x, -.6, z) for x, z in Q(1.1)], [(x, 0, z) for x, z in Q(1.5)], 'concrete', CREAM, smooth=10); ring_wall(Q(1.5), 0, .3, 'concrete', WHITE_); lid(Q(1.5), .3, 'stone', 0xd8cfbc)
    ring_wall(P, .3, 1.2, 'plaster', 0xff8a72, smooth=10); ring_wall(P, 1.2, 3.0, 'room', WINDOW, bay=2.2, seed=.3); ring_wall(P, 3.0, 4.2, 'plaster', 0xff8a72, smooth=10); ring_wall(Q(1.3), 4.0, 4.25, 'concrete', WHITE_, smooth=10); lid(Q(1.3), 4.25, 'stone', 0xd8cfbc); lid(Q(1.3), 4.0, 'concrete', WHITE_, up=False)
    ring_wall(Q(.94), 4.25, 5.1, 'plaster', WHITE_, smooth=10); ring_wall(Q(.94), 5.1, 7.4, 'room', WINDOW, bay=1.1, seed=.6, floor=3); ring_wall(Q(.96), 7.4, 7.8, 'plaster', WHITE_, smooth=10)
    if l: [beam((x * .95, 5.1, z * .95), (x * .95, 7.4, z * .95), .16, .16, WHITE_) for x, z in P[:-1]]; [beam((x * 1.01, .3, z * 1.01), (x * 1.01, 4.0, z * 1.01), .22, .22, WHITE_) for x, z in P[:-1]]; pipe([(x * 1.26, 5.3, z * 1.26) for x, z in P[:-1]], .05, 'metal', WHITE_, 4, closed=True); pipe([(x * 1.26, 4.8, z * 1.26) for x, z in P[:-1]], .03, 'metal', WHITE_, 3, closed=True); [rod((x * 1.26, 4.25, z * 1.26), (x * 1.26, 5.3, z * 1.26), .04, 'metal', WHITE_, 4) for x, z in P[:-1]]
    skin([(x, 7.7, z) for x, z in Q(1.42)], [(x, 10.6, z) for x, z in Q(.06)], 'tiles', 0x2a9a94, smooth=10); lid(Q(1.42), 7.7, 'wood', 0xd4b487, up=False); rod((0, 10.4, 0), (0, 13, 0), .08, 'chrome', 0xe8d090, 6, .02); ball(0, 11.4, 0, .28, 'chrome', 0xe8d090, 8, 6); lamp_box(0, 7.55, 0, 3.6, .06, 3.6, 0xffdca8); lamp_box(0, 13, 0, .25, .3, .25, 0xff3a28)


@thing('pylon_b', sea=True, reach=1.6)
def pylon_b():
    """One of the four pylons of the 17th Street bridge: a white blade like a sail, 15 m over the road, with a lit edge. y = 0: the deck. +z: the road."""
    n = pick(12, 7, 4); w = lambda t: 2.3 * (1 - t) ** .6 + .25; Y = lambda t: 15 * t
    bx(-1.5, 1.5, -18, -1.2, -1.1, 1.1, 'concrete', 0xcfc7b8, 'tb'); bx(-1.9, 1.9, -1.2, .2, -1.4, 1.4, 'concrete', CREAM)
    L = [(-1.7 + 1.2 * t ** 2, Y(t)) for t in np.linspace(0, 1, n + 1)]; R = [(-1.7 + 1.2 * t ** 2 + w(t), Y(t)) for t in np.linspace(0, 1, n + 1)]
    for z, s in ((.5, 1), (-.5, -1)): V = [(x, .2 + y, z) for x, y in L] + [(x, .2 + y, z) for x, y in R]; m = n + 1; face('plaster', WHITE_, V, [((i, m + i, m + i + 1, i + 1) if s > 0 else (i, i + 1, m + i + 1, m + i)) for i in range(n)])
    skin([(x, .2 + y, .5) for x, y in L], [(x, .2 + y, -.5) for x, y in L], 'plaster', CREAM); skin([(x, .2 + y, -.5) for x, y in L], [(x, .2 + y, .5) for x, y in L], 'plaster', CREAM); skin([(x + .02, .2 + y, -.42) for x, y in R], [(x + .02, .2 + y, .42) for x, y in R], 'sign', 0x58d8e8); skin([(x + .02, .2 + y, .42) for x, y in R], [(x + .02, .2 + y, -.42) for x, y in R], 'sign', 0x58d8e8)
    lamp_box(-.4, 15.3, 0, .4, .4, .4, 0xff3a28)
    if lv(): [ball(-.35, y, z, .75, 'paint', c, pick(14, 10, 6), pick(13, 9, 4), (1, 1, .12)) for z in (.52, -.52) for y, c in ((4.2, SEA), (6.4, CORAL), (8.4, SUN))]


def emblem(x, y, z, f, sun):
    """Two sails on a wave before a low sun: the town's mark. f: which way it faces."""
    def fl(P, c, dz): P = [(x + a, y + b, z + f * dz) for a, b in P]; face('fabric', c, P if f > 0 else P[::-1], [tuple(range(len(P)))])
    n = pick(18, 9, 5); fl([(.05 + math.cos(a) * .3, .02 + math.sin(a) * .3) for a in np.linspace(0, TAU, n + 1)[:-1]], sun, .004)
    fl([(-.03, -.3), (-.03, .62), (-.36, -.3)], WHITE_, .012); fl([(.04, -.3), (.3, -.3), (.04, .42)], WHITE_, .012)
    for k in range(2): w = .4 - k * .07; fl([(-w, -.44 - k * .15), (-w * .4, -.4 - k * .15), (w * .4, -.46 - k * .15), (w, -.42 - k * .15), (w, -.35 - k * .15), (w * .4, -.39 - k * .15), (-w * .4, -.33 - k * .15), (-w, -.37 - k * .15)], WHITE_, .012)


@thing('banner17', sea=True, reach=1)
def banner17():
    """A post at the rail with two banners. +z: the road. Tint: the second banner."""
    rod((0, -.8, 0), (0, 6.6, 0), .09, 'paint', WHITE_, pick(7, 5, 3), .06); lv() and ball(0, 6.7, 0, .16, 'chrome', 0xe8d090, 7, 5)
    for s, c, t in ((-1, SEA, 0), (1, 0xffffff, 1)): qd((s * .12, 3.4, 0), (s * 1.12, 3.5, 0), (s * 1.12, 6.2, .04), (s * .12, 6.2, .04), 'fabric', c, both=True, tint=t); lv() and rod((0, 6.24, 0), (s * 1.16, 6.24, .04), .03, 'metal', 0xb8bcbc, 4); lv() and [emblem(s * .62, 4.95, z, f, CORAL if c == 0xffffff else SUN) for z, f in ((.05, 1), (-.02, -1))]


# ---------------------------------------------------------------- rocks

def boulder(x, y, z, r, k):
    n, m = pick((7, 4), (5, 3), (4, 2)); V = []; c = shade((0xb4aa9a, 0xa49a8c, 0xc4baa8, 0x948c82)[int(hashy(k, 1, 2) * 4)], .85 + .3 * hashy(k, 5, 1)); a0 = hashy(k, 3, 3) * TAU; sx, sy, sz = 1.15 + .5 * hashy(k, 7, 1), .72 + .3 * hashy(k, 8, 1), .85 + .3 * hashy(k, 9, 1)
    for j in range(m + 1):
        b = -PI / 2 + PI * j / m
        for i in range(n): a = a0 + i / n * TAU + j * .4; q = r * (.82 + .36 * hashy(i + k * 13, j, k)); dx, dz = math.cos(b) * math.cos(a) * q * sx, math.cos(b) * math.sin(a) * q * sz; V.append((x + dx * math.cos(a0) - dz * math.sin(a0), y + math.sin(b) * q * sy, z + dx * math.sin(a0) + dz * math.cos(a0)))
    face('stone', c, V, [((j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n, j * n + i) for j in range(m) for i in range(n)] , smooth=5)


def jetty_part(name, seed, doc):
    @thing(name, sea=True, reach=1.3)
    def f():
        l = lv(); L = 15.0
        if l < 2: loft([[(x, y, z) for x, y in ((5.2, -2), (2.4, 2.0 + .25 * hashy(seed, int(z), 1)), (-2.4, 2.1), (-5.2, -2))] for z in (-L / 2 - .2, 0, L / 2 + .2)], 'stone', 0xa89e8e, smooth=5)
        k = 0; rows = ((-4.6, -.2, 1.5), (-3.1, .9, 1.45), (-1.3, 1.6, 1.4), (.5, 1.7, 1.45), (2.2, 1.35, 1.4), (3.7, .5, 1.5), (5.0, -.5, 1.5)) if l == 2 else ((-3.2, 1.0, 1.6), (.2, 1.9, 1.5), (3.4, .8, 1.6)) if l else ()
        for x, y, r in rows:
            m = 8 if l == 2 else 5
            for i in range(m): k += 1; boulder(x + (hashy(k, seed, 1) - .5) * .8, y + (hashy(k, seed, 2) - .5) * .5, -L / 2 + L * (i + .5 + (hashy(k, seed, 3) - .5) * .5) / m, r * (.75 + .45 * hashy(k, seed, 4)), k + seed * 100)
    f.__doc__ = doc
jetty_part('jetty_a', 1, 'Fifteen metres of breakwater along z, 10 m wide, its top 2.6 m over the water.'); jetty_part('jetty_b', 2, 'The same, other stones.')


@thing('inlet_light', sea=True, reach=1.5)
def inlet_light():
    """The lighthouse at the end of the breakwater, 15 m over its foot: white, two coral bands, a gallery, a green lantern roof."""
    l = lv(); n = pick(20, 12, 8); cyl(0, 0, -2.5, 1.6, 4.4, n, 'concrete', 0xc8c0b0); cyl(0, 0, 1.6, 2.2, 3.6, n, 'concrete', 0xe0d8c8); R = lambda y: 2.2 - .75 * (y - 2.2) / 9
    for a, b, c in ((2.2, 4.4, WHITE_), (4.4, 6.2, CORAL), (6.2, 8.0, WHITE_), (8.0, 9.6, CORAL), (9.6, 11.2, WHITE_)): turn([(R(a), a), (R(b), b)], n, 'plaster', c, cap='')
    turn([(1.4, 11.0), (2.3, 11.6), (2.3, 11.85)], n, 'concrete', WHITE_); turn([(1.05, 11.85), (1.05, 13.6)], n, 'glass', GLASS, cap=''); turn([(.45, 12.1), (.45, 13.3)], 8, 'lamp', 0xfff0c0); turn([(1.5, 13.6), (.9, 14.3), (.1, 14.9)], n, 'metal', 0x2a8a78, cap=''); rod((0, 14.8, 0), (0, 15.9, 0), .05, 'metal', 0x3a4046, 4)
    if l: pipe([(math.cos(a) * 2.2, 12.8, math.sin(a) * 2.2) for a in np.linspace(0, TAU, 17)[:-1]], .04, 'metal', 0x3a4046, 3, closed=True); [rod((math.cos(a) * 2.2, 11.85, math.sin(a) * 2.2), (math.cos(a) * 2.2, 12.8, math.sin(a) * 2.2), .03, 'metal', 0x3a4046, 3) for a in np.linspace(0, TAU, 17)[:-1]]
    if l: bx(-.55, .55, 2.2, 4.3, 1.9, 2.25, 'wood', 0x2a6a78); [bx(-.3, .3, y, y + .9, R(y) - .12, R(y) + .06, 'room', WINDOW, 'k') for y in (6.6, 10)]


# ---------------------------------------------------------------- the Coast Guard

@thing('cg_station', reach=1.7)
def cg_station():
    """The station: white, red roof, a slanting stripe of red and blue; a look-out of five floors at the right end. 38 x 14 m. Front +z."""
    l = lv(); base(44, 19)
    with at(0, .18, -3):
        facade(-19, 11, 0, 7.2, rown(8, -18.5, 10.5, (2, 1), w=2.2, h=1.6, y=4.6, k='slide') + rown(3, -18.5, -8, (2, 1), w=2.2, h=1.6, y=1.2, k='slide') + rown(3, 0, 10.5, (2, 1), w=2.2, h=1.6, y=1.2, k='slide') + [dict(x=-4, y=0, w=3.4, h=2.8, k='glassdoor')], 'plaster', WHITE_)
        for s, x in (('l', -19), ('r', 11)):
            with at(x, 0, -7, ry=-PI / 2 if s == 'l' else PI / 2): facade(-7, 7, 0, 7.2, rown(3, -6, 6, (2, 1), w=2.0, h=1.6, y=4.6, k='slide'), 'plaster', WHITE_)
        with at(-4, 0, -14, ry=PI): facade(-15, 15, 0, 7.2, rown(8, -14, 14, (2, 1), w=2.2, h=1.6, y=4.6, k='slide'), 'plaster', WHITE_)
        hip(-19, 11, -14, 0, 7.2, 2.8, .9, 0xc8442e, kind='metal'); bx(-7, -1, 3.1, 3.5, 0, 3, 'plaster', WHITE_); [rod((x, 0, 2.7), (x, 3.1, 2.7), .14, 'plaster', WHITE_, 7) for x in (-6.6, -1.4)]
        # the look-out
        bx(11, 17, 0, 14.4, -9, -2, 'plaster', WHITE_, 'b'); bx(10.2, 17.8, 14.4, 14.8, -9.8, -1.2, 'concrete', 0xe0dcd0); P = [(11.2, -2.2), (16.8, -2.2), (16.8, -8.8), (11.2, -8.8), (11.2, -2.2)]; skin([(x, 14.8, z) for x, z in P], [(14 + (x - 14) * 1.16, 17.6, -5.5 + (z + 5.5) * 1.16) for x, z in P], 'glass', 0x16262c); bx(9.9, 18.1, 17.6, 18.1, -10.1, -.9, 'metal', 0xc8442e); rod((14, 18.1, -5.5), (14, 25, -5.5), .12, 'metal', 0xe8eaea, 6, .05); lamp_box(14, 25, -5.5, .35, .4, .35, 0xff3a28); l and cb(14, 20.2, -5.5, 2.6, .25, .3, 'paint', WHITE_)
        for z, c in ((.03, None),):  # the stripe: broad red, thin blue
            for x0, x1, c in ((13.0, 14.9, 0xd8342a), (15.2, 15.7, 0x1d4a9a)): qd((x0 - 1.6, 5.5, -1.97), (x1 - 1.6, 5.5, -1.97), (x1, 12.6, -1.97), (x0, 12.6, -1.97), 'paint', c)
        words('COAST GUARD STATION', .95, 'paint', 0x1d3a5c, -4, 6.7, .02, .08, res=1); l and [lantern(x, 3.4, .05) for x in (-7.4, -.6)]
@thing('cg_boats', sea=True, reach=1.4)
def cg_boats():
    """The boathouse over the water: two bays with an orange-striped launch in each. 16 x 16 m, open at +z. y = 0: the water."""
    l = lv(); [rod((x, -2.4, z), (x, 5.4, z), .2, 'wood', 0x7a6248, pick(7, 5, 4)) for x in (-8, 0, 8) for z in (-7.5, -2.5, 2.5, 7.5)]
    [bx(x - .7, x + .7, 1.0, 1.25, -8, 8, 'deck', 0xb89a70) for x in (-8, 0, 8)]; bx(-8.7, 8.7, 1.0, 1.25, -9.4, -8, 'deck', 0xb89a70); gable(-8.4, 8.4, -8, 8, 5.4, 2.6, .6, 0xc8442e, kind='metal', wall=('metal', WHITE_), along='z')
    for x in (-4, 4):
        with at(x, 0, .5): small_boat()
def small_boat():
    from city_port_ships import small_hull, cabin
    h = small_hull(12.5, 3.6, 1.5, side=0xf4f4f0, boot=0x2a2d33, sheer=.7, deckc=0x5a6066, stern=.95, rake=1.6); cabin(-1.3, 1.3, 1.45, 3.7, -2.2, 1.6, 0xf4f4f0, .25, (.42, .8)); [qd(*[(s * (h.at_z(z, y) + .04), y, z) for z, y in (((3.4, .5), (2.2, .5), (3.0, 1.5), (4.2, 1.5)) if s > 0 else ((2.2, .5), (3.4, .5), (4.2, 1.5), (3.0, 1.5)))], 'paint', 0xf0562a) for s in (-1, 1)]; rod((0, 3.8, -.6), (0, 5.6, -.8), .06, 'metal', 0xe8eaea, 5); cb(0, 5.0, -.8, 1.4, .1, .2, 'paint', 0xf4f4f0); cb(0, 3.8, .6, .8, .14, .2, 'lamp', 0x4a90ff); pipe([(s * (h.at_z(z, 1.2) + .1), 1.25, z) for s, Z in ((1, (-6, -2, 2, 4.6)), (-1, (4.6, 2, -2, -6))) for z in Z], .18, 'rubber', 0xf0562a, 5) if lv() else None
@thing('cg_launch', sea=True, reach=1)
def cg_launch(): small_boat()
@thing('radio_mast', reach=1.4)
def radio_mast():
    """A lattice mast, red and white, 46 m, with lamps and two dishes."""
    for i in range(6): lattice((0, i * 7.6, 0), (0, (i + 1) * 7.6, 0), 1.5 - i * .17, 1.5 - i * .17, .09, (0xd63a2a, 0xf4f1ea)[i % 2], 4)
    lamp_box(0, 45.6, 0, .6, .8, .6, 0xff2a1c); lamp_box(0, 22.8, 0, 1.4, .4, 1.4, 0xff2a1c); lv() and [ball(x, y, z, .9, 'paint', WHITE_, 10, 5, (1, 1, .35)) for x, y, z in ((0, 30, .8), (0, 26, -.9))]
@thing('flags3', reach=1)
def flags3():
    """Three flagpoles, 11 m, plain bright flags."""
    for x, c in ((-3, 0x1d4a9a), (0, 0xf4f4f0), (3, 0xd8342a)): rod((x, 0, 0), (x, 11, 0), .07, 'metal', 0xe8eaea, pick(7, 5, 3), .04); A = [(x + t * 2.6, .25 * math.sin(t * 5)) for t in np.linspace(0, 1, pick(6, 4, 2))]; [skin([(a, 9.2, z) for a, z in B], [(a, 10.8, z) for a, z in B], 'fabric', c) for B in (A, A[::-1])]


# ---------------------------------------------------------------- the park and the beach

@thing('walk17', sea=True, reach=1)
def walk17():
    """A boardwalk through the mangroves, 12 m along x, 2.4 m wide, 1 m over its foot, rails of rope."""
    l = lv(); bx(-6, 6, .85, 1.0, -1.2, 1.2, 'deck', 0xb89a70); [rod((x, -1.4, z), (x, 2.0, z), .09, 'wood', 0x8a7050, pick(6, 4, 3)) for x in (-6, -3, 0, 3) for z in (-1.15, 1.15)]
    if l: [pipe([(x, y - .12 * math.sin(((x + 6) % 3) / 3 * PI), z) for x in np.linspace(-6, 6, 17 if l == 2 else 9)], .035, 'fabric', 0xe0d0a4, 4) for z in (-1.15, 1.15) for y in (1.95, 1.5)]
@thing('pavilion', reach=1.4)
def pavilion():
    """A picnic shelter: big shingled roof on eight posts, three tables. 11 x 8 m."""
    l = lv(); bx(-5.6, 5.6, 0, .15, -4, 4, 'concrete', 0xcfc7b8, 'b'); [rod((x, .15, z), (x, 2.9, z), .16, 'wood', 0x8a6a44, 7) for x in (-5, -1.7, 1.7, 5) for z in (-3.4, 3.4)]; hip(-5, 5, -3.4, 3.4, 2.9, 2.5, 1.1, 0x9a8a72, kind='wood', fascia=0x6a5238)
    if l: [(bx(x - .9, x + .9, .85, .93, -.5, .5, 'wood', 0xb08a5c), [bx(x - .9, x + .9, .52, .58, z - .16, z + .16, 'wood', 0xb08a5c) for z in (-.85, .85)], [bx(x + s * .6 - .05, x + s * .6 + .05, .15, .85, -.75, .75, 'wood', 0x7a5c3c) for s in (-1, 1)]) for x in (-3.4, 0, 3.4)]; lamp_box(0, 2.8, 0, 6, .08, .14, 0xffdca8)
@thing('beachbar', reach=1.3)
def beachbar():
    """A pavilion of the beach: a curved white shell over a counter, showers and lockers behind. 14 x 9 m. Tint: the shell's edge. Front +z."""
    l = lv(); n = pick(16, 9, 5); base(15, 9); A = [(-7.5 + 15 * t, 2.6 + 2.6 * math.sin(PI * t) ** .8) for t in np.linspace(0, 1, n + 1)]
    skin([(x, y, 1.6) for x, y in A], [(x, y, -8.4) for x, y in A], 'paint', WHITE_, smooth=60); skin([(x, y - .3, -8.4) for x, y in A], [(x, y - .3, 1.6) for x, y in A], 'paint', 0xe8e4da, smooth=60); skin([(x, y - .3, 1.6) for x, y in A], [(x, y, 1.6) for x, y in A], 'paint', 0xffffff, tint=1)
    ring_wall([(-6, -1.4), (6, -1.4), (6, -8), (-6, -8), (-6, -1.4)], .18, 1.2, 'tiles', SEA); ring_wall([(-6, -1.4), (6, -1.4), (6, -8), (-6, -8), (-6, -1.4)], 1.2, 2.6, 'room', WINDOW, bay=2.4, seed=.4); bx(-6.3, 6.3, 1.2, 1.3, -1.5, -.9, 'wood', 0xb08a5c); l and [cyl(x, -.3, .85, .95, .2, 8, 'fabric', CORAL) or rod((x, .18, -.3), (x, .85, -.3), .04, 'metal', 0x9aa2a6, 4) for x in (-5, -3.4, -1.8, 1.8, 3.4, 5)]; [rod((s * 7.2, 0, z), (s * 7.2, 2.7, z), .12, 'paint', WHITE_, 6) for s in (-1, 1) for z in (1.2, -8)]; lamp_box(0, 4.6, 0, 5, .08, .2, 0xffdca8)


def inn(name, w, floors, col, trim, doc, style):
    @thing(name, reach=1.4)
    def f():
        l = lv(); dh = 3.1; n = round(w / 4.4); W = w / 2; base(w + 2, 15)
        with at(0, .18, -2.6):
            for k in range(floors):
                y = k * dh; items = rown(n, -W + .3, W - .3, (2, 1), w=2.6, h=2.2, y=.05, k='slide') if k else rown(n, -W + .3, W - .3, (3, 1), w=3.2, h=2.3, y=.35, k='shop')
                with at(0, y, 0): facade(-W, W, 0, dh, items, 'plaster', 0xffffff, tint=1)
                if k and style == 'eyebrow': bx(-W - .3, W + .3, y - .2, y, 0, 1.5, 'concrete', trim, 'k'); bx(-W - .3, W + .3, y, y + .9, 1.42, 1.5, 'glass', GLASS, 'b')
                if k and style == 'boxes': [(bx(x - 1.7, x + 1.7, y - .2, y, 0, 1.5, 'concrete', trim, 'k'), bx(x - 1.7, x + 1.7, y, y + .9, 1.4, 1.5, 'plaster', (CORAL, SEA, SUN)[(i + k) % 3], 'b')) for i, x in enumerate([-W + .3 + (w - .6) * (i + .5) / n for i in range(n)])]
                if k and style == 'arcade': bx(-W - .3, W + .3, y - .2, y, 0, 1.6, 'concrete', trim, 'k'); railing((-W, y, 1.5), (W, y, 1.5), .95, trim, .3, 'wood', thin=.03); l and [bx(x - .11, x + .11, y, y + dh, 1.35, 1.57, 'wood', trim, 'tb') for x in np.linspace(-W, W, n + 1)]
            H = floors * dh
            for s in ('l', 'r'):
                with side(s, w, 11): facade(-5.5, 5.5, 0, H, sum([rown(2, -5, 5, (2, 1), w=1.5, h=1.3, y=k * dh + 1, k='slide') for k in range(floors)], []), 'plaster', 0xffffff, tint=1)
            with side('k', w, 11):
                m = round(w / 5); facade(-W, W, 0, H, sum([rown(m, -W + 1, W - 1, (2, 1) if k % 2 else 2, w=1.7, h=1.35, y=k * dh + .95, k='slide' if k % 2 else 'jal') for k in range(floors)], []), 'plaster', 0xffffff, tint=1)
                for k in range(1, floors): bx(-W - .1, W + .1, k * dh - .18, k * dh, 0, .22, 'concrete', trim, 'kb')
                if l:
                    for k in range(1, floors): bx(-3.2, 3.2, k * dh - .1, k * dh, .2, 1.5, 'concrete', trim, 'k'); railing((-3.2, k * dh, 1.45), (3.2, k * dh, 1.45), .95, 0x4a6a70, .4 if l == 2 else 1.6, 'metal', thin=.03); beam((-3 if k % 2 else 3, (k - 1) * dh, 1.0), (3 if k % 2 else -3, k * dh, 1.0), .8, .12, 0x4a6a70)
            if style == 'arcade': hip(-W, W, -11, 0, H, 2.6, 1.9, 0xc46a48)
            else: parapet(-W, W, -11, 0, H - .5, .5, .2, 'plaster', 0xffffff, tint=1); l and [ac(x, H - .5, -6) for x in (-W * .5, W * .4)]; bx(-W * .3, -W * .3 + 2.6, H - .5, H + 4.6, -3, .5, 'plaster', trim, 'b'); qd((-W * .3 + .3, H + .4, .53), (-W * .3 + 2.3, H + .4, .53), (-W * .3 + 2.3, H + 4.2, .53), (-W * .3 + .3, H + 4.2, .53), 'sign', CORAL if style == 'boxes' else 0x58d8e8)
            awning(-2.4, 2.4, 3.0, 2.2, .3, WHITE_, SEA if style != 'boxes' else CORAL, .6, t2=0)
    f.__doc__ = doc
inn('inn_a', 30, 4, 0xffffff, WHITE_, 'A beach inn, 4 floors, eyebrows of glass. Tint: walls.', 'eyebrow'); inn('inn_b', 26, 3, 0xffffff, WHITE_, 'A small beach motel of 1957, coloured balconies. Tint: walls.', 'boxes'); inn('inn_c', 22, 3, 0xffffff, 0xf0e8d8, 'A guest house under tiles, wooden galleries. Tint: walls.', 'arcade')


@thing('piles', sea=True, reach=.8)
def piles():
    """A dolphin of timber: five piles leaning together under a white cap, 5 m over the water."""
    [rod((math.cos(a) * 1.1, -2.4, math.sin(a) * 1.1), (math.cos(a) * .3, 4.4, math.sin(a) * .3), .24, 'wood', 0x7a6248, pick(7, 5, 3)) for a in np.linspace(0, TAU, 6)[:-1]]; turn([(.75, 4.1), (.75, 4.7), (.1, 5.1)], pick(9, 6, 4), 'paint', WHITE_); lv() and turn([(.86, 3.0), (.80, 3.4)], pick(9, 6, 4), 'metal', 0x4a5056, cap='')
