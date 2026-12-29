"""The finger islands: eight waterfront houses, the pool terraces in front of them, garden walls, gates and hedges.
A house looks at the canal along +z, its front wall at z = 0; the street is behind it. White walls take the copy's colour."""
from city_olas_kit import *

STONES = [0xb7a58a, 0xa89579, 0xc7b699, 0x978570]
W = WHITE


def garage(x, w=5.2, h=2.5, dc=0xe8e4dc, **k): return dict(dict(x=x, w=w, h=h, k='garage', dc=dc, rows=4), **k)


def entry(x, h=3.1, col=0x5a3a24): return dict(x=x, w=1.5, h=h, k='double', light=.6, dc=col, frame=DARKF, panels=1)


@model('man_white')
def man_white():
    """White boxes that slide over each other: a framed upper floor hangs over the terrace, a stone stair tower holds them together."""
    F = 3.4
    block(-11, 4.6, -14, -2.4, 0, F, f=[gl(-4.2, 6.4, 3.0, .08, 4), gl(3.6, 6.8, 3.0, .08, 4)], l=[gl(-1, 5, 3.0, .08, 3)], k=[win(4, 1.0, 3.2, 1.3, 'slide', n=(3, 1)), win(-3, 1.0, 1.4, 1.3, 'slide')], para=None, skip='r')
    block(4.6, 12, -17, -6, 0, F, f=[gl(0, 6.0, 2.9, .08, 4)], k=[garage(0, 5.6, dc=0x9a7350)], r=[win(-2, 2.2, 3.0, .7, 'slide', n=(3, 1))], para=None)
    deckroof(-12.2, 12.3, -14.2, .7, F, .36, lamps=7); qd((4.6, F, -17), (12, F, -17), (12, F, -14), (4.6, F, -14), 'plaster', W)
    y = F + .36
    # the framed box
    block(-12, 1.6, -13.6, -1.5, y, y + 3.0, f=[gl(-3.4, 6.0, 2.8, .02, 4), gl(3.2, 6.4, 2.8, .02, 4)], l=[gl(2, 4.4, 2.6, .1, 3)], k=[win(-3, 1.1, 2.6, 1.2, 'slide', n=(3, 1)), win(3, .4, 1.0, 2.2, 'slide', n=(1, 1))], para=None)
    for x in (-12.3, 1.5): bx(x, x + .4, y, y + 3.0, -1.5, .45, 'plaster', W, 'k', tint=1)
    bx(-12.3, 1.9, y - .02, y + .3, -1.5, .45, 'plaster', W, 'k', tint=1); deckroof(-12.6, 2.2, -14, .6, y + 3.0, .32, lamps=4, wood=True); glassrail((-11.9, y + .3, .3), (1.5, y + .3, .3), .85)
    # the wing behind its own terrace
    block(1.6, 12, -16.6, -7.4, y, y + 2.9, f=[gl(1.2, 7.2, 2.6, .1, 4)], r=[gl(1, 4, 2.6, .1, 3)], k=[win(-2, 1.0, 3.4, 1.3, 'slide', n=(3, 1)), win(3, 1.0, 1.6, 1.3, 'slide')], para=None); deckroof(1.2, 12.8, -17, -6.1, y + 2.9, .3, lamps=3, wood=True)
    glassrail((5, y, .5), (12.1, y, .5)); glassrail((12.1, y, .5), (12.1, y, -7.3))
    for x in (8, 11.9): column(x, .2, 0, F, .11, 0xe8e6e0)
    # stone tower with a strip of light up its side
    a, b, c, d = 1.9, 4.7, -6.4, -1.2; bx(a, b, 0, 8.6, c, d, 'stone', STONES[0], 'b')
    with at((a + b) / 2, 0, d): cladding(-1.4, 1.4, 0, 8.6, 0, STONES)
    with at(b, 0, (c + d) / 2, PI / 2): cladding(-2.6, 2.6, y, 8.6, 0, STONES, seed=3)
    pane(a + 1.0, a + 1.5, .6, 8.0, d + .1, (1, 3), .3); slab(a - .15, b + .15, 8.6, 8.8, c - .15, d + .2, 'plaster', W, tint=1)
    slats(5.6, 8.2, 0, F, -5.94); bx(-12.4, 12.4, -.5, .06, -17.4, .9, 'stone', TRAV, 'b')
    if lv():
        ac(7, y + 3.2, -13); ac(8.6, y + 3.2, -13); [bx(-10 + i * 1.7, -8.4 + i * 1.7, y + 3.42, y + 3.5, -11, -8, 'glass', 0x1c2c4a, 'b') for i in range(4)]
        with at(0, 0, 0, 0): [(lounger(x, -.8, .1, 0), 0) for x in (6.4, 7.6)] if lv() == 2 else None
    if lv() == 2: [bx(-10.6 + i * 3, -9.6 + i * 3, .06, .5, -1.6, -.9, 'fabric', 0xe8e4d8, 'b') for i in (0, 1)]; bx(-9.4, -8.0, .06, .36, -1.5, -.9, 'wood', TEAK, 'b')


@model('man_cube')
def man_cube():
    """Three floors of graphite and white with corner glass, a timber screen and a pavilion on the roof."""
    G = 0x3b3e42; F = 3.5
    block(-9.5, 9.5, -15.5, -2.8, 0, F, f=[gl(-4.6, 8.4, 3.1, .05, 5), gl(5.4, 6.2, 3.1, .05, 3)], r=[gl(3.2, 5.8, 3.1, .05, 3)], k=[garage(-5.4, 5.6, dc=0x4a4d50), entry(2)], l=[win(0, 2.0, 5, .8, 'slide', n=(4, 1))], kind='stone', col=0x8f8a80, tint=0, para=None)
    slab(-10, 10.2, F, F + .4, -15.8, .2, 'plaster', W, .03, 'b', tint=1); qd((-10, F, -2.8), (10.2, F, -2.8), (10.2, F, .2), (-10, F, .2), 'wood', 0xa77a4e)
    y = F + .4
    block(-10, 7.2, -15, -1.4, y, y + 3.2, f=[gl(3.6, 9.2, 2.6, .3, 5, frame=0xd8d8d6)], r=[gl(4.4, 4.6, 2.6, .3, 2, frame=0xd8d8d6)], l=[win(2, .6, 1.0, 2.2, 'slide', n=(1, 1)), win(-3, .6, 1.0, 2.2, 'slide', n=(1, 1))], k=[win(-5, .9, 3.4, 1.4, 'slide', n=(3, 1)), win(1, .9, 3.4, 1.4, 'slide', n=(3, 1))], para=.2)
    slats(-9.9, -2.2, y, y + 3.4, -1.38, 0xb07c4a, .19, .16)
    glassrail((-9.9, y, .05), (10.0, y, .05)); glassrail((10.0, y, .05), (10.0, y, -9))
    z = y + 3.4
    block(-4.5, 6.4, -13, -5, z, z + 2.9, f=[gl(0, 10, 2.5, .15, 5)], r=[gl(0, 6, 2.5, .15, 3)], l=[gl(0, 5, 2.5, .15, 3)], k=[win(0, 1.6, 6, .7, 'slide', n=(4, 1))], kind='plaster', col=G, tint=0, para=None); deckroof(-6.6, 8.6, -14, -2.0, z + 2.9, .28, wood=True, lamps=5)
    glassrail((-9.6, z, -1.8), (6.9, z, -1.8)); glassrail((6.9, z, -1.8), (6.9, z, -13))
    [column(x, -2.4, z, z + 2.9, .06, 0x2c2e30, 'metal', True) for x in (-6.2, 8.2) if x < 7]; [column(x, .0, 0, F, .1, 0x2c2e30, 'metal', True) for x in (-9.7, 0, 9.9)]
    bx(-10.2, 10.4, -.5, .06, -16, .7, 'stone', 0xbdb6aa, 'b')
    if lv(): ac(-7, z, -12); [cb(x, z, -3.2, 1.1, .7, 1.1, 'paint', 0xe8e4da, 'b') for x in (-8.6, -6.4)]; [ball(x, z + 1.0, -3.2, .75, 'leaf', 0x4a7a34, 8, 5, (1, .8, 1)) for x in (-8.6, -6.4)]; hedge(-9.4, -5.4, -2.2, -1.6, .7, y)
    if lv() == 2: [bx(-8.8 + i * 4.4, -8.4 + i * 4.4, F - .03, F, -1.6, -1.2, 'lamp', SOFT, 't') for i in range(5)]; parasol(-1.6, -3.4, z, 1.4); table(-1.6, -3.4, z); [chair(-1.6 + math.sin(a) * .8, -3.4 + math.cos(a) * .8, a + PI, z) for a in (0, 1.57, 3.14, 4.7)]


@model('man_curve')
def man_curve():
    """White streamline: a drum of glass at the corner, round eyebrows, pipe rails like a ship's."""
    F = 3.4; n = {2: 9, 1: 5, 0: 3}[lv()]; R = 4.6; cx, cz = 6.2, -5.2
    for i, y in enumerate((0, F)):
        block(-11.5, 6.2, -15, -1.2, y, y + F - (.2 if i else 0), f=[gl(-5.2, 5.6, 2.6, .1, 4, frame=0xd6d8d8), gl(2.2, 5.4, 2.6, .1, 4, frame=0xd6d8d8)] if i == 0 else [win(-6.2, .8, 2.6, 1.7, 'slide', n=(3, 1), frame=0xd6d8d8), gl(-1, 4.4, 2.5, .1, 3, frame=0xd6d8d8), win(4.4, .8, 2.6, 1.7, 'slide', n=(3, 1), frame=0xd6d8d8)],
              l=[win(-3, .9, 3, 1.5, 'slide', n=(3, 1)), win(3, .9, 3, 1.5, 'slide', n=(3, 1))], k=[garage(-5, 5.4), entry(1.4), win(6, 1, 2, 1.3, 'slide')] if i == 0 else [win(x, 1.0, 2.4, 1.3, 'slide', n=(3, 1)) for x in (-5.5, 0, 5.5)], r=[win(-3.5, .9, 3, 1.5, 'slide', n=(3, 1))], para=.5 if i else None)
        A = np.linspace(PI * .5, -PI * .62, n + 1); V = lambda r, h: [(cx + math.cos(a) * r, h, cz + math.sin(a) * r) for a in A]
        for a, b, kind, c in ((y, y + .55, 'plaster', W), (y + .55, y + 2.85, 'room', 0x10181c), (y + 2.85, y + F + (.5 if i else 0), 'plaster', W)):
            P, Q = V(R, a), V(R, b)
            for j in range(n): qd(P[j], P[j + 1], Q[j + 1], Q[j], kind, c, 'bay' if kind == 'room' else None, tint=0 if kind == 'room' else 1, seed=.2 + i * .3)
        if lv() == 2: [rod((cx + math.cos(a) * (R + .02), y + .55, cz + math.sin(a) * (R + .02)), (cx + math.cos(a) * (R + .02), y + 2.85, cz + math.sin(a) * (R + .02)), .045, 'metal', 0xd6d8d8, 5) for a in A]; [pipe([(cx + math.cos(a) * (R + .02), y + h, cz + math.sin(a) * (R + .02)) for a in np.linspace(A[0], A[-1], 24)], .035, 'metal', 0xd6d8d8, 4) for h in (.58, 2.1, 2.82)]
        # eyebrow: the front edge runs round the drum
        q = [(cx + math.cos(a) * (R + 1.0), cz + math.sin(a) * (R + 1.0)) for a in np.linspace(-PI * .6, PI * .5, n + 3)]; O = [(-12.1, -8)] + [(cx - 3, -8)] + q + [(-10.9, .4)] + ([(-11.7, .1), (-12.1, -.6)] if lv() else [(-12.1, -.4)]); plan(O, y + F - .3, y + F - .08, 'plaster', 0xf8f5ee, tint=0)
        lv() == 2 and pipe([(p, y + F - .19, r) for p, r in O[2:]], .06, 'paint', 0x4fa3a5, 4)
    rail = [(cx + math.cos(a) * (R + .8), cz + math.sin(a) * (R + .8)) for a in np.linspace(-PI * .3, PI * .5, n + 1)] + [(-11.2, .2)]; rails(rail, F + .02, .95, 0xf2f2ee, 1.6, .024)
    P = [(cx + math.cos(a) * R, cz + math.sin(a) * R) for a in np.linspace(0, TAU, 2 * n + 1)[:-1]]; plan(P, 2 * F + .3, 2 * F + .42, 'concrete', 0xdcd6c8, 't'); block(-3.5, 1.5, -12, -7, 2 * F - .2, 2 * F + 2.6, f=[win(0, .7, 3, 1.2, 'slide', n=(3, 1))], para=.2)
    if lv(): rod((-1, 2 * F + 2.8, -9), (-1, 2 * F + 6.4, -9), .05, 'metal', 0xe4e4e0, 6); [cyl(-1, -9, 2 * F + 3.6 + i * .7, 2 * F + 3.66 + i * .7, .5 - i * .1, 10, 'metal', 0xe4e4e0, cap='tb') for i in range(3)]; ac(-8, 2 * F - .2, -11)
    bx(-12, 11.4, -.5, .06, -15.4, 1.0, 'stone', 0xe4dccb, 'b'); [(cb(x, F - .33, -.4, .22, .03, .22, 'lamp', SOFT, 't'), cb(x, 2 * F - .33, -.4, .22, .03, .22, 'lamp', SOFT, 't')) for x in (-9, -5.5, -2, 1.5)] if lv() else None


@model('man_med')
def man_med():
    """Mediterranean: a loggia of five arches between a square tower and a low wing, all under clay tiles."""
    T, C = 0xefe4cd, 0xb8623e; F = 3.6; iron = IRON
    # main body: loggia below, French doors above
    arches(-6.6, 7.4, 5, 2.2, 1.0, F, .45, .55, 'plaster', W, z=0, tint=1, trim=T, cap=T)
    with at(0, 0, -3.0): wall(-6.6, 7.4, 0, F, row(5, -6.6, 7.4, w=1.7, h=2.7, k='french', frame=0x4a3826, rows=4), 'plaster', 0xf2e6cd, 0)
    if lv(): qd((-6.6, F, -3), (7.4, F, -3), (7.4, F, 0), (-6.6, F, 0), 'wood', 0x9a7450); [turn([(.05, 2.55), (.16, 2.75), (.03, 3.0)], 6, 'lamp', 0xffd090, x, -1.5) for x in (-3.8, .4, 4.6)]
    with at(0, 0, 0): wall(-6.6, 7.4, F, 2 * F, [win(-6.6 + 14 * (i + .5) / 5, F + .1, 1.25, 2.35, 'french', frame=0xf0ece0, trim=T, rows=4, tw=.12, shutters=0x4d6a5a if i % 2 == 0 else None) for i in range(5)], 'plaster', W, 1)
    [balcony(x - 1.1, x + 1.1, F + .1, .8, T, corbels=2) for x in (-2.4, .4, 3.2)] if lv() else bx(-3.5, 4.3, F, F + 1.0, .6, .8, 'metal', iron)
    slab(-6.7, 7.5, F - .1, F + .08, 0, .1, 'concrete', T, .02, 'k')
    block(-6.6, 7.4, -13.5, 0, 0, 2 * F, k=[garage(4, 5.4, dc=0x7a5638), entry(-2), win(3, F + 1, 1.2, 1.5, trim=T), win(0, F + 1, 1.2, 1.5, trim=T), win(-3.4, F + 1, 1.2, 1.5, trim=T)], r=[win(-3, F + .9, 1.2, 1.6, trim=T), win(2, F + .9, 1.2, 1.6, trim=T)], para=None, skip='f')
    hip(-6.6, 7.4, -13.5, 0, 2 * F, 2.2, .7, C, fascia=0x6a4a34)
    # tower
    with at(-9.6, 0, .8):
        arches(-2.9, 2.9, 3, 9.6, .75, 11.0, .3, .35, 'plaster', W, z=0, y0=8.4, tint=1, trim=T, cap=T)
        for ry, x, z in ((PI / 2, 2.9, -2.9), (-PI / 2, -2.9, -2.9), (PI, 0, -5.8)):
            with at(x, 0, z, ry): arches(-2.9, 2.9, 3, 9.6, .75, 11.0, .3, .35, 'plaster', W, z=0, y0=8.4, tint=1, trim=T if ry != PI else None, cap=T)
        lv() and cb(0, 9.9, -2.9, .4, .5, .4, 'lamp', 0xffd090); balcony(-1.5, 1.5, F + 1.0, .9, T, corbels=3)
    block(-12.5, -6.7, -5, .8, 0, 8.4, f=[win(0, .9, 1.9, 2.1, 'grid', trim=T, n=(3, 4)), win(0, F + 1.05, 1.5, 2.3, 'french', trim=T, rows=4)], l=[win(0, F + 1.4, 1.2, 1.7, trim=T, bars=1), win(0, 1, 1.2, 1.7, trim=T, bars=1)], r=[win(0, F + 3, .9, 1.2, trim=T)], para=None, k=[]); hip(-12.5, -6.7, -5, .8, 11.0, 1.7, .6, C, fascia=0x6a4a34)
    slab(-12.62, -6.58, 8.2, 8.42, -5.1, .92, 'concrete', T, .02)
    # low wing with a roof terrace
    block(7.4, 13, -12, -1.2, 0, 3.5, f=[win(0, .3, 3.4, 2.5, 'grid', trim=T, n=(5, 4), bays=(2, 1))], r=[win(-2, 1, 1.2, 1.6, trim=T), win(2, 1, 1.2, 1.6, trim=T)], k=[win(0, 1.2, 1.4, 1.2)], para=None); qd((7.4, 3.5, -1.2), (13, 3.5, -1.2), (13, 3.5, -12), (7.4, 3.5, -12), 'stone', 0xb8664a)
    balus((7.5, 3.5, -1.35), (12.85, 3.5, -1.35), .9, T); balus((12.85, 3.5, -1.35), (12.85, 3.5, -11.8), .9, T)
    if lv(): bx(4.6, 5.8, 8.4, 10.6, -10, -9, 'plaster', W, 'b', tint=1); gable(4.5, 5.9, -10.1, -8.9, 10.6, .4, .15, C); parasol(10.2, -5, 3.5, 1.5, 0xf4ead4); table(10.2, -5, 3.5); bx(-12.9, 13.4, -.5, .05, -13.8, 1.4, 'stone', 0xc99a74, 'b')
    if lv() == 2: [lantern(x, 2.3, 0, s=1.2) for x in (-3.8, -1, 1.8, 4.6)]; [pot(x, .6, .05, .32, .6, 0xb0603c, tall=.9, bloom=0xe0407a) for x in (-5.2, 6)]; [chair(10.2 + math.sin(a) * .8, -5 + math.cos(a) * .8, a + PI, 3.5) for a in (.4, 2, 3.6, 5.2)]


@model('man_palazzo')
def man_palazzo():
    """A palazzo: two wings, a double loggia on columns between them, a balustrade along the water."""
    T, C = 0xf3ead6, 0xa8553a; F = 3.8
    for s in (-1, 1):
        x0, x1 = (-13, -6) if s < 0 else (6, 13)
        block(x0, x1, -15, 0, 0, 2 * F, f=[win(0, .4, 2.0, 2.7, 'french', trim=T, key=1, rows=4, leaves=2), win(0, F + .5, 1.5, 2.3, 'french', trim=T, key=1, rows=4), win(-2.3, F + .8, .9, 1.8, trim=T), win(2.3, F + .8, .9, 1.8, trim=T)], l=[win(x, y, 1.1, 1.7, trim=T) for x in (-4.5, 0, 4.5) for y in (.9, F + .8)] if s < 0 else [], r=[win(x, y, 1.1, 1.7, trim=T) for x in (-4.5, 0, 4.5) for y in (.9, F + .8)] if s > 0 else [], k=[garage(0, 5.0, dc=0x8a6242) if s > 0 else win(0, .9, 1.6, 1.8, trim=T), win(0, F + .8, 1.6, 1.7, trim=T)], para=None, skip='r' if s < 0 else 'l')
        hip(x0, x1, -15, 0, 2 * F, 1.9, .65, C, fascia=T); lv() and balcony((x0 + x1) / 2 - 1.4, (x0 + x1) / 2 + 1.4, F + .45, .85, T, corbels=3); slab(x0 - .08, x1 + .08, F - .1, F + .16, -.02, .12, 'concrete', T, .02, 'k')
        if lv() == 2: [slab(a, a + .55, y, y + .38, 0, .06, 'concrete', T, .012, 'k') for a in (x0, x1 - .55) for y in np.arange(0, 2 * F - .3, .76)]
    arches(-6, 6, 3, 2.35, 1.15, F, .5, .5, 'plaster', W, z=-.6, tint=1, trim=T, cap=T)
    with at(0, 0, -3.8): wall(-6, 6, 0, F, row(3, -6, 6, w=2.4, h=3.0, k='french', frame=0x3a2c22, rows=4, leaves=2), 'plaster', 0xf4e8d0, 0); wall(-6, 6, F, 2 * F, row(3, -6, 6, y=F + .06, w=2.4, h=2.9, k='french', frame=0x3a2c22, rows=4, leaves=2), 'plaster', 0xf4e8d0, 0)
    slab(-6, 6, F - .02, F + .16, -3.8, -.5, 'concrete', T, .02); balus((-6, F + .16, -.75), (6, F + .16, -.75), .9, T)
    [column(x, -.85, F + .16, 2 * F - .35, .19, T) for x in (-5.7, -2, 2, 5.7)]; slab(-6.1, 6.1, 2 * F - .4, 2 * F + .5, -3.9, -.5, 'plaster', W, .02, 'k', tint=1); slab(-6.3, 6.3, 2 * F + .5, 2 * F + .72, -4, -.2, 'concrete', T, .03)
    qd((-6, F, -3.8), (6, F, -3.8), (6, F, -.6), (-6, F, -.6), 'plaster', 0xf0e2c4); qd((-6, 2 * F - .4, -3.8), (6, 2 * F - .4, -3.8), (6, 2 * F - .4, -.6), (-6, 2 * F - .4, -.6), 'wood', 0x9a7450)
    block(-6, 6, -13.5, -3.8, 0, 2 * F + .5, k=[entry(0, 3.3), win(-3.6, .9, 1.2, 1.9, trim=T), win(3.6, .9, 1.2, 1.9, trim=T), win(0, F + .7, 2.0, 2.0, 'grid', trim=T), win(-3.6, F + .8, 1.2, 1.7, trim=T), win(3.6, F + .8, 1.2, 1.7, trim=T)], para=.3, skip='flr'); hip(-6, 6, -13, -4.4, 2 * F + .8, 1.5, .1, C, edge=False)
    if lv(): [cb(x, 5.2, -2.2, .34, .5, .34, 'lamp', 0xffd090) for x in (-4, 0, 4)]; [cb(x, 3.0, -2.2, .3, .45, .3, 'lamp', 0xffd090) for x in (-4, 0, 4)]; bx(-13.5, 13.5, -.5, .06, -15.4, 1.6, 'stone', 0xe0d2b8, 'b')
    if lv() == 2: [(turn([(.22, .06), (.3, .16), (.1, .3), (.34, .8), (.3, 1.05), (.36, 1.1)], 12, 'concrete', T, x, 1.1), greens(x, 1.1, 1.1, .9, .4, 0xe8507a)) for x in (-5.8, -2, 2, 5.8)]; [lantern(x, 2.4, -.6, s=1.3) for x in (-2, 2)]


@model('man_old')
def man_old():
    """Old Florida: a white house in galleries, lifted off the ground, under a silver roof with dormers and a lookout."""
    F, b = 3.4, 1.0; R = 0xb9c2c4; P = 0xf8f6f0
    block(-9, 9, -14, -3, b, b + 2 * F, f=[win(x, 0.06, 1.2, 2.5, 'french', frame=P, shutters=0x35606a, rows=4, trim=P) for x in (-6.6, -2.4, 2.4, 6.6)] + [win(x, F + .06, 1.2, 2.4, 'french', frame=P, shutters=0x35606a, rows=4, trim=P) for x in (-6.6, -2.4, 2.4, 6.6)], l=[win(x, y, 1.1, 1.6, 'sash', trim=P, shutters=0x35606a) for x in (-3, 2) for y in (0.8, F + .7)], r=[win(x, y, 1.1, 1.6, 'sash', trim=P, shutters=0x35606a) for x in (-3, 2) for y in (0.8, F + .7)],
          k=[entry(0, 2.9, 0x35606a), win(-4.5, 0.8, 1.1, 1.6, 'sash', trim=P), win(4.5, 0.8, 1.1, 1.6, 'sash', trim=P)] + [win(x, F + .7, 1.1, 1.6, 'sash', trim=P) for x in (-6, -2, 2, 6)], kind='wood', col=0xf6f3ea, para=None)
    qd((-9, 0, -3.02), (9, 0, -3.02), (9, b, -3.02), (-9, b, -3.02), 'paint', 0x4a4a44)
    for y in (b, b + F):  # galleries on three sides
        slab(-11.2, 11.2, y - .2, y, -3, 0, 'wood', 0xc9bfa9 if y > 2 else 0xb0a48c, .02); [slab(s * 9, s * 11.2, y - .2, y, -13, -3, 'wood', 0xc9bfa9, .02) for s in (-1, 1)]
        lv() and y > 2 and qd((-11.2, y - .21, -3), (11.2, y - .21, -3), (11.2, y - .21, 0), (-11.2, y - .21, 0), 'wood', 0xbfd8d8)
        X = np.linspace(-11, 11, 8 if lv() else 4); [column(x, -.15, y, y + F - .2, .1, P, 'wood', True) for x in X]; [column(s * 11, z, y, y + F - .2, .1, P, 'wood', True) for s in (-1, 1) for z in (-4.4, -8.6, -12.8)]
        gap = (-1.6, 1.6) if y < 2 else None
        for p, q in (((-11, y, -.15), (11, y, -.15)),) if gap is None else (((-11, y, -.15), (-1.6, y, -.15)), ((1.6, y, -.15), (11, y, -.15))): railing(p, q, .92, P, .16, 'wood', thin=.016)
        [railing((s * 11, y, -.15), (s * 11, y, -12.8), .92, P, .16, 'wood', thin=.016) for s in (-1, 1)]
    for i in range(5): bx(-1.6, 1.6, 0, b - .2 * i, .25 * i, .25 * i + .28, 'wood', 0xb0a48c, 'kb') if lv() else None
    top = b + 2 * F
    hip(-11.2, 11.2, -14, 0, top, 3.3, .5, R, fascia=P, kind='metal')
    if lv() == 2:  # standing seams
        for x in np.arange(-10.8, 11, .55): t = min(1, (11.7 - abs(x)) / 7.5); [rod((x, top + .02, z0), (x, top + 3.3 * t, z0 + s * 7.5 * t), .022, 'metal', shade(R, .92), 3) for z0, s in ((.5, -1), (-14.5, 1))]
    with at(0, top + 2.3, -7): block(-1.9, 1.9, -1.9, 1.9, 0, 2.3, f=[win(-.8, .6, 1.2, 1.3, 'slide'), win(.8, .6, 1.2, 1.3, 'slide')], k=[win(0, .6, 2.6, 1.3, 'slide')], l=[win(0, .6, 2.6, 1.3, 'slide')], r=[win(0, .6, 2.6, 1.3, 'slide')], kind='wood', col=0xf6f3ea, para=None); hip(-1.9, 1.9, -1.9, 1.9, 2.3, 1.0, .45, R, fascia=P, kind='metal'); lv() and rod((0, 3.3, 0), (0, 5.0, 0), .03, 'metal', 0x3a3c3e, 4)
    for x in (-6, 6):
        with at(x, top + .75, -1.4): block(-.9, .9, -2.4, 0, 0, 1.5, f=[win(0, .25, 1.0, 1.1, 'sash', trim=P)], kind='wood', col=0xf6f3ea, para=None, skip='k'); gable(-.9, .9, -3.2, 0, 1.5, .8, .2, R, fascia=P, kind='metal', wall=('wood', 0xf6f3ea), along='z', wt=1)
    if lv(): [cb(x, b + F - .5, -1.5, .22, .3, .22, 'lamp', 0xffdca0) for x in (-6.6, 0, 6.6)]; [cb(x, top - .5, -1.5, .22, .3, .22, 'lamp', 0xffdca0) for x in (-6.6, 0, 6.6)]
    if lv() == 2: [chair(x, -1.6, .2 if x < 0 else -.2, b, P, 0x35606a, 'wood', True) for x in (-8.6, -7.6, 3.6, 4.8)]; [pot(x, -.7, b, .26, .5, 0x35606a, tall=.9, bloom=0xf0a0c0) for x in (-2.2, 2.2)]


@model('man_bermuda')
def man_bermuda():
    """Island colonial: pastel walls, white corner stones and the stepped white roofs that catch the rain."""
    P = 0xf9f7f1; F = 3.4; sh = 0x2f5d50
    def roof(x0, x1, z0, z1, y, rise, over=.35):
        if lv() < 2: return hip(x0, x1, z0, z1, y, rise, over, P, fascia=P, kind='plaster')
        n = 7; m = min(x1 - x0, z1 - z0) / 2 + over
        for i in range(n): e = over - m * i / n; bx(x0 - e, x1 + e, y + rise * i / n, y + rise * (i + 1) / n, z0 - e, z1 + e, 'plaster', shade(P, 1 - .02 * (i % 2)), 'b' if i else '')
    def quoins(x, z, y1): 
        if lv() == 2: [cb(x, y, z, .5 if i % 2 else .36, .36, .36 if i % 2 else .5, 'plaster', P, 'tb') for i, y in enumerate(np.arange(0, y1 - .3, .4))]
    block(-6, 6, -13, -2, 0, 2 * F, f=[win(x, .06, 1.35, 2.6, 'french', trim=P, rows=4, key=1) for x in (-3.6, 0, 3.6)] + [win(x, F + .5, 1.2, 1.9, 'grid', trim=P, shutters=sh, n=(3, 4)) for x in (-3.8, 0, 3.8)], k=[entry(0, 2.9, sh), win(-3.6, .9, 1.2, 1.6, 'grid', trim=P, shutters=sh), win(3.6, .9, 1.2, 1.6, 'grid', trim=P, shutters=sh)] + [win(x, F + .6, 1.2, 1.6, 'grid', trim=P, shutters=sh) for x in (-3.6, 0, 3.6)], l=[win(0, F + .6, 1.2, 1.6, 'grid', trim=P)], r=[win(0, F + .6, 1.2, 1.6, 'grid', trim=P)], para=None); roof(-6, 6, -13, -2, 2 * F, 2.6)
    for s in (-1, 1):
        x0, x1 = (-13, -6) if s < 0 else (6, 13)
        block(x0, x1, -10.5, 0, 0, F, f=[win(-1.7, .5, 1.3, 2.2, 'grid', trim=P, shutters=sh, n=(3, 4)), win(1.7, .5, 1.3, 2.2, 'grid', trim=P, shutters=sh, n=(3, 4))], l=[win(-2, .8, 1.2, 1.7, 'grid', trim=P, shutters=sh), win(2, .8, 1.2, 1.7, 'grid', trim=P, shutters=sh)] if s < 0 else [], r=[win(-2, .8, 1.2, 1.7, 'grid', trim=P, shutters=sh), win(2, .8, 1.2, 1.7, 'grid', trim=P, shutters=sh)] if s > 0 else [], k=[garage(0, 5.0, dc=P)] if s > 0 else [win(0, .9, 1.4, 1.5, 'grid', trim=P)], para=None); roof(x0, x1, -10.5, 0, F, 1.9)
        for x in (x0, x1): quoins(x, 0, F)
        if lv(): xc = x0 + 1.2 if s < 0 else x1 - 1.2; bx(xc - .5, xc + .5, F, F + 3.1, -6, -5, 'plaster', W, 'b', tint=1); bx(xc - .62, xc + .62, F + 3.1, F + 3.35, -6.1, -4.9, 'plaster', P); roof(xc - .5, xc + .5, -6, -5, F + 3.35, .35, .05)
    for x in (-6, 6): quoins(x, -2, 2 * F)
    # the veranda between the wings
    slab(-6, 6, 2.95, 3.2, -2, .2, 'plaster', P, .02); [column(x, 0, 0, 2.95, .17, P) for x in (-5.4, -1.9, 1.9, 5.4)]; railing((-5.8, 3.2, .05), (5.8, 3.2, .05), .9, P, .2, 'wood', thin=.018); bx(-13.4, 13.4, -.5, .06, -13.4, 1.4, 'stone', 0xe6d9c4, 'b')
    if lv(): [cb(x, 2.5, -1, .24, .36, .24, 'lamp', 0xffdca0) for x in (-3.6, 0, 3.6)]
    if lv() == 2: [pot(x, .5, .06, .3, .55, P, tall=1.0, bloom=0xf27a9a) for x in (-5.4, 5.4, -1.9, 1.9)]


@model('man_mid')
def man_mid():
    """Mid-century ranch, low and long: a white gable that floats over glass, a wall of coral stone, breeze blocks."""
    P = 0xf6f2e8
    block(-12, 12, -12.5, -1.6, 0, 2.9, f=[gl(-7.6, 6.6, 2.6, .05, 4, frame=0xe4e2da), gl(1.6, 8.6, 2.6, .05, 5, frame=0xe4e2da), win(9, .9, 3.2, 1.4, 'slide', n=(3, 1), frame=0xe4e2da)], l=[win(0, .9, 4, 1.4, 'slide', n=(4, 1))], r=[win(0, .9, 4, 1.4, 'slide', n=(4, 1))], k=[garage(-8, 5.4), entry(0, 2.5, 0xd8803a), win(6, .9, 4, 1.3, 'slide', n=(4, 1))], para=None)
    gable(-12, 12, -12.5, -1.6, 2.95, 1.5, 1.4, 0xf4f2ec, kind='metal', fascia=0xd8803a, wall=('room', 0x10181c))
    with at(-3.1, 0, -1.4): cladding(-1.1, 1.1, 0, 3.6, 0, [0xd8c8a8, 0xc8b894, 0xe2d4b8], .42)
    bx(-4.2, -2.0, 0, 5.2, -4.6, -1.4, 'stone', 0xd4c4a4, 'b')
    if lv():  # screen of pierced blocks, the porch posts
        for i in range(9 if lv() == 2 else 0):
            for j in range(7): x, y = 6.0 + .4 * i, .4 * j; bars(x, x + .39, y, y + .39, -.6, -.45, 1, 1, .05, 'plaster', P, .07); bx(x + .09, x + .3, y + .17, y + .22, -.58, -.47, 'plaster', P)
        lv() == 1 and bx(6, 9.6, 0, 2.8, -.6, -.45, 'plaster', 0xc8c4ba); [column(x, -.5, 0, 2.9, .06, 0xf4f2ec, 'metal', True) for x in (-11.6, -6, 5.6, 11.6)]; bx(-12.6, 12.6, -.5, .05, -13, 1.6, 'stone', 0xd8cdb8, 'b'); [cb(x, 2.84, -.9, .26, .04, .26, 'lamp', SOFT, 't') for x in (-10, -5, 0, 4)]
    if lv() == 2: [lounger(x, .4, .1) for x in (-9, -7.8)]; table(1, .2); [chair(1 + math.sin(a) * .85, .2 + math.cos(a) * .85, a + PI, 0, 0xf0f0ea, 0xe07a3a) for a in (0, 1.57, 3.14, 4.7)]


# ---------------------------------------------------------------- terraces: from the garden wall at z = 0 (lawn above, 1.45 up) down to the sea wall at z = 13

RISE = 1.45


def retain(x0, x1, col=0xe9dfca, steps=(-1.6, 1.6), cope=0xf2eadb, rail=None):
    """The wall between the upper lawn and the terrace, with a flight of steps through it."""
    a, b = steps
    for p, q in ((x0, a), (b, x1)): qd((p, -.4, 0), (q, -.4, 0), (q, RISE, 0), (p, RISE, 0), 'stone', col, uv='m'); slab(p, q, RISE - .02, RISE + .1, -.45, .08, 'concrete', cope, .02); rail and rail(p, q)
    n = 8 if lv() == 2 else 4 if lv() else 2
    for i in range(n): y = RISE * (1 - i / n); bx(a, b, -.3, y, .32 * 8 / n * i - .3, .32 * 8 / n * (i + 1) - .3, 'stone', shade(cope, .97 if i % 2 else 1), 'kb')
    for s, x in ((-1, a), (1, b)): bx(x - .2, x + .2, 0, RISE + .1, -.45, .5, 'stone', col, 'b'); lv() and bulb_post(x, .3, RISE + .1)


def bulb_post(x, z, y): cb(x, y, z, .2, .3, .2, 'lamp', SOFT, 'b')


def pool_(P, y=.06, cope=0xf1ead9, w=.35, col=0x2fb3c4):
    """Water inside an outline [(x, z)], a stone rim round it."""
    c = np.mean(P, 0); V = [(x, y, z) for x, z in P]; a = sum((p[0] * q[1] - q[0] * p[1]) for p, q in zip(P, P[1:] + P[:1])); face('pool', col, V if a < 0 else V[::-1], [tuple(range(len(P)))], ao=0)
    if lv() == 0: return
    O = []
    for i in range(len(P)): p, q, r = (np.array(P[(i + k) % len(P)], float) for k in (-1, 0, 1)); u, v = q - p, r - q; u, v = u / np.linalg.norm(u), v / np.linalg.norm(v); n = np.array([u[1], -u[0]]) + np.array([v[1], -v[0]]); n = n / max(.3, n @ n) * 2 * w; O.append(q + (n if a > 0 else -n))
    n = len(P); V = [(x, y + .07, z) for x, z in P] + [(x, y + .07, z) for x, z in O] + [(x, y, z) for x, z in P] + [(x, 0, z) for x, z in O]; F = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [(2 * n + i, 2 * n + (i + 1) % n, (i + 1) % n, i) for i in range(n)] + [(n + i, n + (i + 1) % n, 3 * n + (i + 1) % n, 3 * n + i) for i in range(n)]
    face('stone', cope, V, F if a > 0 else [f[::-1] for f in F], smooth=20)


@model('ter_long')
def ter_long():
    """Travertine, a long pool, white loungers under square umbrellas."""
    retain(-13, 13, rail=lambda p, q: glassrail((p, RISE + .1, -.2), (q, RISE + .1, -.2), .95)); bx(-13, 13, -.3, .05, 2.2, 12.6, 'stone', TRAV, 'b')
    pool_([(-6, 6.2), (6.4, 6.2), (6.4, 10.4), (-6, 10.4)]); pool_([(7.8, 6.8), (10.2, 6.8), (10.2, 9.2), (7.8, 9.2)], .4, col=0x49c2cc); lv() and bx(7.4, 10.6, 0, .42, 6.4, 9.6, 'stone', 0xe4dac6, 'tb')
    [lounger(x, 4.3, PI, .05) for x in (-5.4, -4.2, -1.2, 0, 3, 4.2)]; [parasol(x, 3.9, .05, 1.45, 0xf7f1e2, lit_=True) for x in (-4.8, -.6, 3.6)]
    for x in (-11.4, 12.0): cb(x, .05, 11, 1.4, .8, 1.4, 'plaster', 0xf4f0e6, 'b'); ball(x, 1.4, 11, .8, 'leaf', 0x487a34, 9 if lv() == 2 else 5, 6 if lv() == 2 else 3)
    if lv(): cb(-10, .05, 6.6, 2.4, .42, 1.0, 'fabric', 0xeae4d6, 'b'); cb(-10, .05, 9.0, 2.4, .42, 1.0, 'fabric', 0xeae4d6, 'b'); cb(-10, .05, 7.8, 1.2, .3, .7, 'stone', 0x6a6660, 'b'); cyl(-10, 7.8, .35, .5, .2, 8, 'lamp', 0xffa040)
    if lv() == 2: cb(-10, .47, 6.25, 2.4, .4, .3, 'fabric', 0xeae4d6, 'b'); cb(-10, .47, 9.35, 2.4, .4, .3, 'fabric', 0xeae4d6, 'b'); [bx(x - .06, x + .06, .13, .2, 6.02, 6.06, 'lamp', 0x9fe8ff, 'k') for x in (-3, 0, 3)]


@model('ter_lagoon')
def ter_lagoon():
    """A lagoon pool with a rock fall, a thatched hut and a fire bowl."""
    retain(-13, 13, 0xcbb898, (6.4, 9.2), 0xe0d2b8, rail=lambda p, q: balus((p, RISE + .1, -.2), (q, RISE + .1, -.2), .85))
    n = {2: 26, 1: 13, 0: 7}[lv()]; P = [(-.6 + math.cos(a) * (5.4 + 1.1 * math.sin(2 * a + .6)), 8.0 + math.sin(a) * (2.7 + .6 * math.sin(3 * a))) for a in np.linspace(0, TAU, n + 1)[:-1]]
    bx(-9.5, 10.5, -.3, .04, 2.6, 12.4, 'stone', 0xd2bd9c, 'b'); pool_(P, .05, 0xc9b896, .5, 0x28a8ac)
    if lv():
        for i in range(9 if lv() == 2 else 4): t = i / (9 if lv() == 2 else 4); ball(-6.6 + 3.4 * t, .3 + .5 * hashy(i, 1), 4.9 - .6 * math.sin(t * PI), .55 + .35 * hashy(i, 2), 'stone', shade(0xa89a84, .8 + .4 * hashy(i, 3)), 7, 4, (1, .8, .8))
        bx(-5.4, -4.5, .1, 1.0, 5.25, 5.4, 'pool', 0xbfeef0, 'kb')
    # hut
    with at(-10.2, 0, 7.4):
        for x in (-1.9, 1.9): [rod((x, 0, z), (x, 2.5, z), .08, 'wood', 0x8a6a48, 6 if lv() == 2 else 3) for z in (-1.7, 1.7)]
        for r, y, c in ((3.1, 2.25, 0xa98d5c), (2.3, 2.95, 0xb89a66)) if lv() == 2 else ((3.1, 2.25, 0xb0935f),): turn([(r, y - .3), (r * .92, y + .05), (.05, 4.6)], 12 if lv() == 2 else 6, 'fabric', [shade(c, .75), c, shade(c, .9)], cap='b')
        if lv(): bx(-1.6, 1.6, 0, 1.05, .7, 1.2, 'wood', 0x7a5636, 'b'); bx(-1.8, 1.8, 1.05, 1.12, .55, 1.35, 'wood', 0xb48a58); cb(0, 2.2, 0, .3, .3, .3, 'lamp', 0xffc070)
        if lv() == 2: [cyl(x, 1.9, 0, .72, .17, 8, 'wood', 0x9a7450) for x in (-1.1, 0, 1.1)]
    [lounger(x, 4.6, PI, .04, 0x2f9a96) for x in (3, 4.2)]; lv() and parasol(3.6, 4.2, .04, 1.4, 0xf0e2c0, square=False)
    if lv(): turn([(.3, .04), (.55, .3), (.6, .42)], 10, 'stone', 0x5a5650, 9.2, 9.6); cyl(9.2, 9.6, .4, .75, .3, 6, 'lamp', 0xff9a3a, .04); [chair(9.2 + math.sin(a) * 1.5, 9.6 + math.cos(a) * 1.5, a + PI, .04, 0xf4f0e6, 0x2f9a96, 'wood', True) for a in (.6, 1.8, 3.0, 4.4)]


@model('ter_pergola')
def ter_pergola():
    """A lap pool along the sea wall, a timber pergola with sofas, a kitchen under it."""
    retain(-13, 13, 0xf0ebe0, (-9.4, -6.6), 0xf6f2ea, rail=lambda p, q: glassrail((p, RISE + .1, -.2), (q, RISE + .1, -.2), .95)); bx(-12.6, 12.6, -.3, .05, 2.0, 12.6, 'stone', 0xc9c4ba, 'b')
    pool_([(-11.4, 9.2), (4.6, 9.2), (4.6, 11.8), (-11.4, 11.8)], .06, 0xe8e4da, col=0x238fb4)
    X, Z = (3.2, 7.2, 11.2), (2.6, 7.2); [bx(x - .09, x + .09, 0, 2.8, z - .09, z + .09, 'wood', 0x8c5f3a, 'b') for x in X for z in Z]
    [bx(2.6, 11.8, 2.8, 3.0, z - .07, z + .07, 'wood', 0x8c5f3a) for z in Z]; [bx(x - .04, x + .04, 3.0, 3.16, 2.0, 7.9, 'wood', shade(0x9c6c44, .9 + .2 * hashy(x)), 'b' if lv() < 2 else '') for x in np.arange(2.8, 11.8, .36 if lv() == 2 else 1.2 if lv() else 3)]
    if lv():
        cb(7.2, .05, 2.9, 7.0, .92, .7, 'stone', 0x6d6860, 'b'); cb(7.2, .97, 2.9, 7.2, .05, .8, 'stone', 0xe6e2da); [cb(x, .05, z, w, .42, d, 'fabric', 0xe4ddce, 'b') for x, z, w, d in ((5.2, 6.2, 2.4, .9), (8.8, 6.2, 2.4, .9))]; cb(7, .05, 5.2, 1.1, .32, .7, 'wood', TEAK, 'b')
        strand((3.2, 2.75, 2.6), (3.2, 2.75, 7.2), .25); strand((7.2, 2.75, 2.6), (7.2, 2.75, 7.2), .25); strand((11.2, 2.75, 2.6), (11.2, 2.75, 7.2), .25); strand((3.2, 2.75, 7.2), (11.2, 2.75, 7.2), .3)
    [lounger(x, 7.2, PI, .05) for x in (-10.4, -9.2, -6.2, -5, -2, -.8)]; [parasol(x, 6.8, .05, 1.35, 0x33586a) for x in (-9.8, -5.6, -1.4)]; lv() and hedge(-12.4, 1.6, 2.6, 3.3, 1.1)


@model('ter_lawn')
def ter_lawn():
    """Only steps, a path of flags across the grass and white chairs round a fire."""
    retain(-13, 13, 0xd8cbb2, (-1.4, 1.4), 0xe8dcc6, rail=lambda p, q: hedge(p + .1, q - .1, -1.1, -.5, .75, RISE - .02))
    if lv(): [cb((-1) ** i * .16, -.1, 2.9 + i * .92, 1.3, .16, .74, 'stone', shade(0xcdbfa5, .92 + .16 * hashy(i)), 'b') for i in range(11)]; cyl(5.4, 8.0, -.1, .05, 3.0, 18 if lv() == 2 else 8, 'sand', 0xe2d0ac); turn([(.5, .05), (.62, .45), (.5, .46)], 12, 'stone', 0x8a8072, 5.4, 8.0); cyl(5.4, 8.0, .4, .8, .3, 6, 'lamp', 0xff9a3a, .04)
    if lv() == 2:
        for a in (0, 1.05, 2.1, 3.14, 4.2, 5.25):
            with at(5.4 + math.sin(a) * 2.0, .05, 8.0 + math.cos(a) * 2.0, a + PI): qd((-.32, .38, .3), (.32, .38, .3), (.32, .28, -.3), (-.32, .28, -.3), 'wood', 0xf6f4ee, both=True); qd((-.32, .28, -.3), (.32, .28, -.3), (.32, 1.05, -.62), (-.32, 1.05, -.62), 'wood', 0xf6f4ee, both=True); [bx(s * .42 - .07, s * .42 + .07, .55, .58, -.4, .42, 'wood', 0xf6f4ee) for s in (-1, 1)]; [bx(s * .4 - .03, s * .4 + .03, 0, .55, .3, .38, 'wood', 0xf6f4ee) for s in (-1, 1)]
        bx(-9.6, -5.0, 0, .05, 6.4, 9.6, 'stone', 0xcdbfa5, 'b'); [lounger(x, 8, PI, .05) for x in (-8.3, -6.4)]; parasol(-7.35, 7.4, .05, 1.4, 0xd9e6e4)


# ---------------------------------------------------------------- between house and street

@model('gate')
def gate():
    """Driveway gate: two stuccoed piers with lamps, a pair of iron leaves. 6.4 wide."""
    for s in (-1, 1): slab(s * 3.2 - .32, s * 3.2 + .32, 0, 2.2, -.32, .32, 'plaster', W, .02, tint=1); slab(s * 3.2 - .42, s * 3.2 + .42, 2.2, 2.34, -.42, .42, 'concrete', 0xf2ecdf, .03); cb(s * 3.2, 2.34, 0, .26, .42, .26, 'lamp', 0xffdca0, 'b'); lv() and cb(s * 3.2, 2.76, 0, .36, .05, .36, 'metal', IRON)
    if lv() == 0: return bx(-2.88, 2.88, .1, 1.7, -.02, .02, 'metal', 0x26282a, 'tblr')
    railing((-2.86, .05, 0), (-.03, .05, 0), 1.75, 0x24262a, .15, thin=.012); railing((.03, .05, 0), (2.86, .05, 0), 1.75, 0x24262a, .15, thin=.012)
    if lv() == 2: [pipe([(x * 2.83 * s + .03 * s, 1.8 + .34 * math.sin((1 - x) * PI / 2), 0) for x in np.linspace(0, 1, 7)], .022, 'metal', 0x24262a, 4) for s in (-1, 1)]; [bx(s * .5 - .16, s * .5 + .16, .9, 1.2, -.03, .03, 'metal', 0xb8944a) for s in (-1, 1)]


@model('gate_post')
def gate_post():
    """A white pier at the head of a lane, with a lamp and a blue tile."""
    slab(-.45, .45, 0, 2.5, -.45, .45, 'plaster', W, .03, tint=1); slab(-.58, .58, 2.5, 2.68, -.58, .58, 'concrete', 0xf2ecdf, .03); slab(-.55, .55, 0, .35, -.55, .55, 'stone', 0xcbb898, .03, 'b'); cb(0, 2.68, 0, .4, .6, .4, 'lamp', 0xffdca0, 'b'); turn([(.4, 3.28), (.03, 3.6)], 4, 'metal', IRON, a0=PI / 4, cap='')
    if lv(): bx(-.27, .27, 1.5, 2.04, .45, .48, 'pool', 0x2f7fa8, 'k'); [bx(-.3, .3, y, y + .04, .45, .49, 'plaster', 0xf2ecdf, 'k') for y in (1.46, 2.04)]


@model('gwall')
def gwall():
    """Four metres of rendered garden wall."""
    bx(-2, 2, -.1, 1.35, -.11, .11, 'plaster', W, 'b' if lv() else 'blr', tint=1); slab(-2, 2, 1.35, 1.44, -.17, .17, 'concrete', 0xf2ecdf, .02, 'lr'); lv() and slab(-2.0, -1.62, 0, 1.55, -.19, .19, 'plaster', W, .02, tint=1)


@model('hedge4', leaf=False)
def hedge4():
    """Four metres of clipped hedge, 1.7 high."""
    hedge(-2.02, 2.02, -.5, .5, 1.7)


@model('hedge_long')
def hedge_long():
    """Eight metres of low box hedge."""
    if lv() == 2: return False
    hedge(-4, 4, -.35, .35, .8, col=0x44702c)


@model('monument')
def monument():
    """The low wall with the name of a building in front of its garden; a lamp under the name."""
    slab(-3.2, 3.2, 0, 1.25, -.25, .25, 'stone', 0xcfc0a4, .03, 'b'); slab(-3.35, 3.35, 1.25, 1.38, -.35, .35, 'concrete', 0xf2ecdf, .03); bx(-2.5, 2.5, .3, 1.02, .25, .29, 'sign', 0x1f3f4a, 'k')
    if lv() == 2: words('HARBOR HOUSE', .42, 'sign', 0xffe6b0, 0, .46, .29, .02)
    elif lv(): bx(-1.9, 1.9, .5, .84, .29, .3, 'sign', 0xc8b890, 'k')
    if lv(): bx(-2.5, 2.5, .2, .25, .3, .36, 'lamp', SOFT, 'k'); [greens(x, 0, .7, 1.5, .42, c) for x, c in ((-2.2, 0xe0508a), (0, 0xf4f0f4), (2.2, 0xf08a3a))]


@model('topiary')
def topiary():
    """A clipped cone in a white box."""
    cb(0, 0, 0, .8, .6, .8, 'plaster', 0xf4f0e6, 'b'); n = {2: 12, 1: 6, 0: 4}[lv()]; prof = [(.42, .6), (.5, .8), (.36, 1.5), (.2, 2.1), (.03, 2.5)] if lv() == 2 else [(.48, .6), (.03, 2.5)]; turn(prof, n, 'leaf', [shade(0x3f6e2c, k) for k in (.7, .9, 1, 1.1, 1.2)[:len(prof)]])


@model('chickee')
def chickee():
    """A thatched shelter on four posts, for the end of a garden."""
    for x in (-2, 2): [rod((x, 0, z), (x, 2.6, z), .08, 'wood', 0x7f6242, 6 if lv() == 2 else 3) for z in (-1.6, 1.6)]
    n = 14 if lv() == 2 else 6
    for i, (r, y) in enumerate(((3.1, 2.3), (2.4, 2.9), (1.6, 3.6)) if lv() == 2 else ((3.1, 2.3),)): turn([(r, y - .3), (r * .94, y), (.04, y + 2.2 - i * .3)], n, 'fabric', [0x7f683f, shade(0xb39860, 1 - i * .05), 0xa88c56], cap='b', a0=i * .2, sq=(1, .82))
    if lv(): cb(0, 0, 0, 1.6, .74, .8, 'wood', 0x8a6242, 'b'); [cb(0, 0, z, 1.6, .44, .3, 'wood', 0x8a6242, 'b') for z in (-.8, .8)]; cb(0, 2.1, 0, .26, .3, .26, 'lamp', 0xffc070)


@model('isle_condo')
def isle_condo():
    """Five floors of flats over the water: deep white balconies that step back, sea-green glass."""
    F, w = 3.2, 15; fl = 5
    for f in range(fl):
        y = f * F + .5; s = max(0, f - 2) * 1.6
        block(-w + s, w - s, -16, -2.6, y, y + F, f=[gl(x, 4.6, 2.5, .08, 3, frame=0xd8dcdc) for x in (np.linspace(-12.2, 12.2, 5) if f < 3 else np.linspace(-9.4, 9.4, 4) if f == 3 else np.linspace(-8.4, 8.4, 3))], k=[win(x, .9, 1.8, 1.3, 'slide') for x in (-11, -7, 0, 7, 11) if abs(x) < w - s - 1.2], l=[win(-3, .9, 2.4, 1.4, 'slide'), win(3, .9, 2.4, 1.4, 'slide')], r=[win(-3, .9, 2.4, 1.4, 'slide'), win(3, .9, 2.4, 1.4, 'slide')], para=None)
        slab(-w + s - .3, w - s + .3, y - .24, y, -16.2, 0, 'plaster', 0xf7f4ec, .03); glassrail((-w + s, y, -.1), (w - s, y, -.1), 1.0, 0xa8ccc8)
        if lv() and f < fl: [bx(x - .1, x + .1, y, y + F - .24, -2.6, -.1, 'plaster', 0xf4f0e6, 'k') for x in (np.linspace(-w + s, w - s, 6 if f < 3 else 4 if f == 4 else 5)[1:-1])]
        lv() == 2 and [(cb(x, y + F - .28, -1.2, .2, .03, .2, 'lamp', SOFT, 't')) for x in np.linspace(-12, 12, 5) if abs(x) < w - s]
    y = fl * F + .5; s = 3.4; deckroof(-w + s - .6, w - s + .6, -16.4, -1.4, y - .1, .4); block(-4, 4, -13, -7, y + .3, y + 2.8, para=.2); lv() and (ac(-7, y + .3, -11), ac(7, y + .3, -11), vent(6, y + .3, -6)); bx(-15.4, 15.4, -.6, .5, -16.4, .2, 'stone', 0xcfc4b0, 'b')
