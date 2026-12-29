"""Hollywood Beach: small painted hotels, cafés on the Broadwalk, the bandshell, the big beach resort with its surf machine, the old
grand hotel, the water tower painted like a beach ball. Fronts at z = 0."""
from city_a1a_kit import *
from city_a1a_town import shops, tube, star, spots, TEAL, CORAL, LEMON, MINT, PINK


def box_house(w, d, H, items, col=0xffffff, tint=1, sides=(), back=True, floors=None, h=3.1):
    """Front with openings, plain sides with small windows, flat roof."""
    facade(-w / 2, w / 2, 0, H, items, 'plaster', col, tint)
    F = floors or max(1, int(H / h))
    for q in 'lr' + ('k' if back else ''):
        with side(q, w, d): L = w if q == 'k' else d; facade(-L / 2, L / 2, 0, H, [dict(x=x, y=f * h + 1.05, w=1.2, h=1.25, k='jal', seed=hashy(x, f, 5)) for f in range(F) for x in np.arange(-L / 2 + 2.2, L / 2 - 1.4, 4.2)] if lv() else [], 'plaster', col, tint, .5)
    parapet(-w / 2, w / 2, -d, 0, H - .55, .55, .22, 'plaster', col, tint=tint); lv() == 2 and [ac(x, H - .55, -d * .6, 1, .8, 1) for x in (-w * .28, w * .2)]


@model('inn_a')
def inn_a():
    """Streamlined, two storeys: eyebrows, a round corner, three stripes and a porthole. 20 wide."""
    w, H = 20, 7.0; it = [dict(x=0, w=2.0, h=2.4, k='glassdoor', frame=0xf4f0e8)] + [dict(x=x, y=f * 3.2 + .95, w=2.5, h=1.45, k='slide', n=(3, 2), frame=0xf4f0e8, seed=hashy(x, f)) for f in range(2) for x in (-7.8, -4.2, 4.2, 7.8)]; box_house(w, 13, H, it)
    for f in range(2): [slab(a, b, f * 3.2 + 2.62, f * 3.2 + 2.8, 0, .8, 'concrete', 0xffffff, .03) for a, b in ((-10, -2.6), (2.6, 10))]
    bx(-1.9, 1.9, 0, 9.6, 0, .55, 'plaster', 0xffffff, 'b', tint=0) if not lv() else [bx(s * 1.35, s * 1.9, 0, 9.6, 0, .55, 'plaster', 0xffffff, 'b') for s in (-1, 1)] + [bx(-1.35, 1.35, 2.7, 9.6, 0, .4, 'plaster', 0xffffff, '')]
    lv() and [bx(x - .06, x + .06, 3.2, 9.9, .4, .75, 'neon', 0x50f0e8, 'k') for x in (-.5, 0, .5)]; slab(-2.6, 2.6, 2.5, 2.7, 0, 1.9, 'concrete', 0xffffff); words('MARLOWE', .52, 'neon', 0xff6a9a, 0, 3.05, 1.6, .06)
    bx(-10.05, 10.05, 0, .5, 0, .06, 'paint', 0x3f9a98, 'b')


@model('inn_b')
def inn_b():
    """Mediterranean, three storeys: arches at the foot, tile roof, wrought iron, a small tower. 22 wide."""
    w, d = 22, 14; it = [dict(x=x, y=3.9 + f * 3.1, w=1.3, h=1.9, k='case', shutters=0x2f6a5a if f == 0 else None, trim=0xfaf0dc if f else None, seed=hashy(x, f)) for f in range(2) for x in (-8.6, -4.8, 0, 4.8, 8.6)]; H = 10
    facade(-w / 2, w / 2, 3.4, H, it, 'plaster', 0xffffff, 1); arches(-w / 2, w / 2, 5, 2.0, 1.1, 3.4, .35, .9, 'plaster', 0xffffff, tint=1, trim=0xfaf0dc); pane(-w / 2, w / 2, 0, 3.4, -2.4, (5, 1), .3); bx(-w / 2, w / 2, 3.3, 3.4, -2.4, -.3, 'wood', 0x7a5030, 't'); bx(-w / 2, w / 2, 0, .1, -2.4, .4, 'tiles', 0xb8684a, 'b')
    for q in 'lrk':
        with side(q, w, d): L = w if q == 'k' else d; facade(-L / 2, L / 2, 0, H, [dict(x=x, y=f * 3.1 + 1.2, w=1.1, h=1.4, k='sash', seed=hashy(x, f)) for f in range(3) for x in np.arange(-L / 2 + 2.4, L / 2 - 1.4, 4.4)] if lv() else [], 'plaster', 0xffffff, 1)
    hip(-w / 2, w / 2, -d, 0, H, 2.6, .7); [(balcony(x - 1.2, x + 1.2, 3.75 + 3.1, .9, corbels=2)) for x in (-4.8, 4.8)]
    with at(8.2, 0, -2): bx(-2, 2, H - .5, 13.4, -2, 2, 'plaster', 0xffffff, 'b', tint=1); hip(-2.05, 2.05, -2, 2, 13.4, 1.6, .4); lv() and [qd(*q, 'room', GLASS, uv='bay') for q in ([(-.7, 11.2, 2.03), (.7, 11.2, 2.03), (.7, 12.9, 2.03), (-.7, 12.9, 2.03)],)]
    words('CASA NEREIDA', .55, 'metal', 0x3a2a20, 0, 6.35, .02, .05); lv() and [lantern(x, 2.6, 0) for x in (-6.6, -2.2, 2.2, 6.6)]


@model('inn_c')
def inn_c():
    """Mid-century, three storeys on thin posts: breeze-block screen, boxed windows in three colours. 24 wide."""
    w, d, h = 24, 13, 3.1; H = 9.9
    facade(-w / 2, w / 2, h, H, [dict(x=x, y=h * f + .8, w=3.0, h=1.6, k='slide', n=(2, 1), seed=hashy(x, f), frame=0xf6f4ee) for f in (1, 2) for x in (-9.6, -5.4, 5.8, 9.8)], 'plaster', 0xffffff, 1)
    lv() and [bars(x - 1.75, x + 1.75, h * f + .62, h * f + 2.6, 0, .5, 1, 1, .1, 'paint', c, .13) for i, (x, f, c) in enumerate(((-9.6, 1, CORAL), (-5.4, 1, TEAL), (5.8, 1, LEMON), (9.8, 1, CORAL), (-9.6, 2, TEAL), (-5.4, 2, LEMON), (5.8, 2, CORAL), (9.8, 2, TEAL)))]
    pane(-w / 2 + 3, 2.6, .1, h, -2.6, (5, 1), .6); bx(-w / 2, w / 2, h - .25, h, -2.6, 0, 'plaster', 0xffffff, 't'); [cyl(x, -.4, 0, h, .09, 8 if lv() == 2 else 4, 'metal', 0xffffff) for x in (-11, -6.6, -2.2)]
    if lv() == 2:  # the screen
        s = .42; V, F = [], []
        for i in range(8):
            for j in range(int((H - .4) / s)): x, y = -1.6 + i * s, .2 + j * s; [bx(*q, .04, .22, 'concrete', 0xf6f2e6) for q in ((x, x + s, y, y + .07), (x, x + .07, y + .07, y + s))]
        bx(-1.6, 1.8, .2, H, .0, .04, 'plaster', 0x2f8f94, 'k')
    else: bx(-1.6, 1.8, .2, H, 0, .2, 'concrete', 0xc9dcd6, 'k')
    for q in 'lrk':
        with side(q, w, d): L = w if q == 'k' else d; facade(-L / 2, L / 2, 0, H, [dict(x=x, y=f * h + 1.1, w=1.4, h=1.2, k='jal', seed=hashy(x, f)) for f in range(3) for x in np.arange(-L / 2 + 2.4, L / 2 - 1.4, 4.2)] if lv() else [], 'plaster', 0xffffff, 1)
    parapet(-w / 2, w / 2, -d, 0, H - .4, .4, .2, 'plaster', 0xffffff, tint=1); slab(-w / 2 - .5, w / 2 + .5, H, H + .22, -1.2, 1.1, 'concrete', 0xffffff, .03); words('SEA VEIL', .95, 'neon', 0xff8a4a, -7, H + .75, -.1, .1); lv() and [rod((x, H + .2, -.15), (x, H + .5, -.15), .03, 'metal', 0x6a6e72, 4) for x in (-9, -5)]


@model('inn_d')
def inn_d():
    """A corner tower with a neon ring, four storeys, wrap-round windows. 18 wide."""
    w, d, h, F = 18, 14, 3.1, 4; H = F * h + .7; box_house(w, d, H, [dict(x=x, y=f * h + .95, w=2.8, h=1.45, k='slide', n=(3, 1), seed=hashy(x, f)) for f in range(F) for x in ((-6.6, -2.9) if f else (-5,))] + [dict(x=1.4, y=f * h + .95, w=1.5, h=1.45, k='slide', seed=hashy(f, 2)) for f in range(1, F)], floors=F)
    n = 16 if lv() == 2 else 8; turn([(3.1, 0), (3.1, H + 2.8)], n, 'plaster', 0xffffff, 6.4, -1.4, tint=1); P = ell(n, 3.14, 3.14) + (6.4, -1.4)
    for f in range(F): band(P, P, f * h + (.95 if f else .1), f * h + 2.5, 'room', GLASS, 2.4, (f, f + 1), 60, mask=[abs(((i + .5) / n + .125) % 1 - .22) < .24 for i in range(n)]); f and lv() and turn([(3.45, f * h - .1), (3.45, f * h + .1)], n, 'concrete', 0xffffff, 6.4, -1.4, cap='tb')
    turn([(3.5, H + 2.8), (3.5, H + 3.1)], n, 'concrete', 0xffffff, 6.4, -1.4, cap='tb'); [turn([(3.16, y), (3.16, y + .12)], n, 'neon', c, 6.4, -1.4, cap='') for y, c in ((H + 1.2, 0xff5a9a), (H + 1.8, 0x50e8ff))]; cyl(6.4, -1.4, H + 3.1, H + 7.6, .07, 5, 'metal', 0xe8ecee); lv() and star(6.4, H + 7.7, -1.4, .5, 0xffe070, 6)
    slab(-6.4, -1.2, 2.55, 2.75, 0, 1.6, 'concrete', 0xffffff); words('THE TERN', .6, 'neon', 0x50e8ff, -3.8, 3.05, 1.2, .07); awning(-7.4, -.8, 2.5, 1.2, .4, 0xffffff, 0x2f8f9a, .4, 0, 0, frame=False)


@model('inn_e')
def inn_e():
    """Three wooden beach cottages round a garden path, tin roofs, porches. 26 wide."""
    for i, (x, z, c, r) in enumerate(((-9, 0, 0xf6d8a0, 0x9fb4b0), (0, -2.5, 0xa8d8d4, 0xb8605a), (9, 0, 0xf4b8b0, 0x9fb4b0))):
        with at(x, 0, z):
            bx(-3.7, 3.7, 0, .55, -9, 2, 'wood', 0xd8ccb4, 'b')
            with at(0, .55, 0):
                facade(-3.6, 3.6, 0, 2.9, [dict(x=0, w=.95, h=2.1, k='door', dk='paint', dc=(TEAL, 0xf4e8c8, 0x3a6a9a)[i], light=.0), dict(x=-2.1, y=.75, w=1.1, h=1.4, k='sash', shutters=0xffffff), dict(x=2.1, y=.75, w=1.1, h=1.4, k='sash', shutters=0xffffff)], 'wood', c)
                for q in 'lrk':
                    with side(q, 7.2, 9): L = 7.2 if q == 'k' else 9; facade(-L / 2, L / 2, 0, 2.9, [dict(x=x, y=.8, w=1, h=1.3, k='sash') for x in (-L * .25, L * .25)] if lv() else [], 'wood', c)
                gable(-3.6, 3.6, -9, 0, 2.9, 2.0, .4, r, kind='metal', along='z', wall=('wood', shade(c, 1.04))); qd((-3.9, 2.35, 2.2), (3.9, 2.35, 2.2), (3.9, 2.95, .02), (-3.9, 2.95, .02), 'metal', r); lv() and [bx(a - .06, a + .06, 0, 2.36, 1.8, 1.92, 'wood', 0xffffff, 'tb') for a in (-3.4, -1, 1, 3.4)]; lv() and [railing((a, 0, 1.86), (b, 0, 1.86), .85, 0xffffff, kind='wood', thin=.02) for a, b in ((-3.4, -1), (1, 3.4))]
                step(-.8, .8, 2, 2.4, -.18, 0xd8ccb4)


@model('cafe_a')
def cafe_a():
    """A corner café: folding windows, striped awnings all round, a chalk board, hanging lamps. 14 wide."""
    w, d, h = 14, 9, 3.9; facade(-w / 2, w / 2, 0, h + .8, [dict(x=-4.2, y=.8, w=4.4, h=2.0, k='void'), dict(x=.6, w=1.7, h=2.6, k='glassdoor', frame=0x2f6a5a), dict(x=4.6, y=.8, w=4.0, h=2.0, k='void')], 'plaster', 0xffffff, 1)
    for a, b in ((-6.4, -2), (2.6, 6.6)):
        if lv(): qd((a, .8, -2.6), (b, .8, -2.6), (b, 2.8, -2.6), (a, 2.8, -2.6), 'lamp', 0x8a5a34); reveal(a, .8, b, 2.8, 2.6, 'wood', 0x9a6a40); bx(a, b, .74, .82, -.4, .25, 'wood', 0x7a5030); [turn([(.18, 2.2), (.05, 2.4)], 7, 'lamp', WARM, x, -1.2, cap='b') for x in np.linspace(a + .7, b - .7, 3)]; [ball(x, 1.0, -1.0, .17, 'paint', c, 5, 4) for x, c in zip(np.linspace(a + .5, b - .5, 5), (0xf0a030, 0xd83a2a, 0xf4d850, 0x6fa83a, 0xf0a030))]
        else: qd((a, .8, 0), (b, .8, 0), (b, 2.8, 0), (a, 2.8, 0), 'lamp', 0xc89050)
    for q in 'lrk':
        with side(q, w, d): L = w if q == 'k' else d; facade(-L / 2, L / 2, 0, h + .8, [dict(x=0, y=.9, w=3, h=1.7, k='shop')] if lv() and q != 'k' else [], 'plaster', 0xffffff, 1)
    parapet(-w / 2, w / 2, -d, 0, h + .3, .5, .2, 'plaster', 0xffffff, tint=1); [awning(a, b, 3.4, 1.7, .6, 0xffffff, 0xe0603a, .45, 0, 0) for a, b in ((-6.8, -1.1), (1.8, 6.9))]; words('CAFE SALTINE', .72, 'neon', 0xffd070, 0, 4.15, .02, .08); lv() == 2 and ac(3, h + .3, -5, 1.1, .9, 1.1)


@model('cafe_b')
def cafe_b():
    """A tiki bar under a great thatched roof, stools all round, bulbs along the eaves. 13 wide."""
    n = 16 if lv() == 2 else 10; [cyl(math.cos(a) * 4.6, -5 + math.sin(a) * 3.8, 0, 3.0, .13, 6 if lv() == 2 else 4, 'bark', 0x8a6a44) for a in np.linspace(0, TAU, 9)[:-1]]; O = ell(n, 6.6, 5.6) + (0, -5)
    prof = [(1, 2.5), (.72, 3.7), (.4, 4.9), (.05, 6.4)]; cs = [0x9a7a48, 0xb08e58, 0xa8864e, 0x8a6a3c]
    for (a, y0), (b, y1), c in zip(prof, prof[1:], cs): c0 = np.array([0, -5]); band((O - c0) * a + c0, (O - c0) * b + c0, y0, y1, 'fabric', c, smooth=50)
    lv() and band((O - (0, -5)) * .97 + (0, -5), O, 2.15, 2.52, 'fabric', 0x7a5c34); deck(O, 2.52, 'wood', 0x5a4024, False); B = ell(n, 3.4, 2.7) + (0, -5); band(B, B, 0, 1.08, 'wood', 0x7a4a2a); deck(grow(B, .25), 1.1, 'wood', 0xa8703c, True, grow(B, -.5)); lv() and band(grow(B, .25), grow(B, .25), 1.02, 1.1, 'wood', 0xa8703c); bx(-1, 1, .1, 2.2, -5.5, -4.5, 'lamp', 0xd08a4a)
    lv() and [ball(math.cos(a) * 6.5, 2.35, -5 + math.sin(a) * 5.5, .1, 'neon', (0xff6a4a, 0xffd850, 0x50e0c0)[i % 3], 5, 4) for i, a in enumerate(np.linspace(0, TAU, 25)[:-1])]; lv() and [(cyl(x, z, 0, .74, .04, 4, 'metal', 0x4a4e52), cyl(x, z, .72, .8, .19, 8 if lv() == 2 else 5, 'fabric', (TEAL, CORAL)[i % 2])) for i, (x, z) in enumerate((math.cos(a) * 4.2, -5 + math.sin(a) * 3.4) for a in np.linspace(.2, TAU + .2, 15)[:-1])]
    lv() and slab(-2.6, 2.6, 3.5, 4.4, .0, .14, 'wood', 0x5a3820); words('CONCH & BARREL', .5, 'neon', 0xffd850, 0, 3.95, .14, .06)


@model('cafe_c')
def cafe_c():
    """Two storeys: a grill below, a roof terrace with sails and strings of bulbs above. 18 wide."""
    w, d = 18, 11; shops(w, d, 4.8, [0x1f6a8a, 0xe8733a, 0x1f6a8a], 0xffffff, 1, 7, 3.9); words('HOLLYWOOD GRILL', .7, 'neon', 0xffe8b0, 0, 3.75, .19, .07); railing((-9, 4.8, .1), (9, 4.8, .1), 1.05, 0xf4f4f0); [railing((s * 9, 4.8, .1), (s * 9, 4.8, -11), 1.05, 0xf4f4f0) for s in (-1, 1)]
    P = [(-8, -1), (-3, -9.5), (2.5, -1), (8, -9.5), (8.2, -1)]; [cyl(x, z, 4.3, 8.4 + (i % 2) * .8, .08, 5, 'metal', 0xe8ecec) for i, (x, z) in enumerate(P)]
    for (a, b, c), col in (((0, 1, 2), 0xfaf4e4), ((1, 2, 3), 0xf0b040), ((2, 3, 4), 0xfaf4e4)): V = [(P[i][0], 8.2 + (i % 2) * .8, P[i][1]) for i in (a, b, c)]; face('fabric', col, V, [(0, 1, 2), (2, 1, 0)])
    if lv(): [bx(x - .5, x + .5, 5.0, 5.06, z - .5, z + .5, 'wood', 0xb07a48) or cyl(x, z, 4.3, 5.0, .05, 4, 'metal', 0x3a3e42) for x in (-6.5, -2.5, 1.5, 5.5) for z in (-2.5, -6.5)]; [ball(-8 + 16 * i / 15, 8.0 - .7 * math.sin(i / 15 * PI), -1, .09, 'neon', 0xffd890, 5, 3) for i in range(16)]


@model('cone_stand')
def cone_stand():
    """The ice-cream stand: a pink kiosk under a cone four metres tall."""
    w = 6; facade(-3, 3, 0, 3.0, [dict(x=0, y=1.05, w=4.2, h=1.35, k='void')], 'paint', 0xf7b4c4); bx(-2.1, 2.1, 1.05, 2.4, -1.3, -1.2, 'lamp', 0xfff0dc) if lv() else qd((-2.1, 1.05, 0), (2.1, 1.05, 0), (2.1, 2.4, 0), (-2.1, 2.4, 0), 'lamp', 0xf0d8c0); lv() and bx(-2.3, 2.3, .95, 1.05, -.2, .5, 'paint', 0xffffff)
    [bx(s * 3 - (.05 if s > 0 else 0), s * 3 + (0 if s > 0 else .05), 0, 3, -4, 0, 'paint', 0xf7b4c4) for s in (-1, 1)]; bx(-3, 3, 0, 3, -4, -3.95, 'paint', 0xf7b4c4); slab(-3.4, 3.4, 3, 3.25, -4.3, .5, 'paint', 0xffffff, .04); awning(-2.6, 2.6, 2.95, 1.4, .5, 0xffffff, 0x60c8c0, .4, 0, 0)
    n = 14 if lv() == 2 else 8; turn([(.12, 3.25), (.95, 5.6)], n, 'paint', 0xd89a50, 0, -1.8, cap=''); lv() and turn([(1.02, 5.5), (1.02, 5.75)], n, 'paint', 0xc8863c, 0, -1.8); [ball(x, y, z, r, 'paint', c, n, 7) for x, y, z, r, c in ((-.35, 6.15, -1.6, .85, 0xf79ab4), (.4, 6.3, -2.0, .85, 0xfaf0d8), (0, 7.1, -1.8, .75, 0x8ad8c4))]; ball(0, 7.95, -1.8, .2, 'neon', 0xff3a3a, 7, 5); words('SCOOPS', .6, 'neon', 0xff4a8a, 0, 3.62, .3, .07)


@model('rental')
def rental():
    """Bikes and surreys for hire: an open wooden shed with a wheel for a sign, two four-wheelers in front. 9 wide."""
    [bx(x - .1, x + .1, 0, 3, z - .1, z + .1, 'wood', 0xf4f0e4, 'tb') for x in (-4.4, 0, 4.4) for z in (-.1, -5)]; bx(-4.5, 4.5, 0, 3, -5.1, -5, 'wood', 0x3f9aa6); [bx(s * 4.5 - .05, s * 4.5 + .05, 0, 3, -5, -2.4, 'wood', 0x3f9aa6) for s in (-1, 1)]; qd((-5, 2.9, .8), (5, 2.9, .8), (5, 3.9, -5.6), (-5, 3.9, -5.6), 'metal', 0xf0d060, both=True); slab(-3, 3, 3.1, 3.9, .5, .64, 'wood', 0xd8482f); words('WHEEL FUN', .55, 'neon', 0xfff0c0, 0, 3.5, .64, .06)
    if lv():
        for x in (-2.4, 2.4):  # surreys
            with at(x, 0, 2.6, .25):
                [(turn([(.36, -.03), (.36, .03)], 12 if lv() == 2 else 6, 'rubber', 0x1a1a1c, 0, 0, cap='tb') if False else pipe([(sx, .38 + math.cos(a) * .36, sz + math.sin(a) * .36) for a in np.linspace(0, TAU, 11)[:-1]], .025, 'rubber', 0x1a1a1c, 3, True)) for sx in (-.65, .65) for sz in (-.85, .85)]; [bx(-.6, .6, .5, .6, z - .2, z + .2, 'fabric', 0xf4f0e4) for z in (-.5, .3)]; [rod((sx, .4, sz), (sx, 1.95, sz), .025, 'metal', 0xe8ecec, 4) for sx in (-.6, .6) for sz in (-.8, .7)]; bx(-.8, .8, 1.95, 2.02, -1.0, .95, 'fabric', 0xf0f0e8); [bx(a, a + .2, 1.8, 1.96, .95, .97, 'fabric', (0xd8482f, 0xffffff)[i % 2]) for i, a in enumerate(np.arange(-.8, .75, .2))]


@model('bandshell', reach=3)
def bandshell():
    """The theatre by the sand: five white arches, one inside the other, a wooden stage, rows of benches in front. 22 wide."""
    n = 18 if lv() == 2 else 10; A = np.linspace(0, PI, n + 1); bx(-10, 10, 0, 1.0, -9.5, .8, 'wood', 0xb98a5a, 'b')
    for k in range(5):
        r, z0, z1 = 9.8 - k * 1.45, -k * 1.7, -(k + 1) * 1.7; P = [(math.cos(a) * r, 1 + math.sin(a) * r * .92) for a in A]; Q = [(math.cos(a) * (r - 1.45), 1 + math.sin(a) * (r - 1.45) * .92) for a in A]; m = n + 1
        face('plaster', 0xfdfbf4, [(x, y, z0) for x, y in P] + [(x, y, z1) for x, y in P], [(i + 1, i, m + i, m + i + 1)[::-1] if False else (i, i + 1, m + i + 1, m + i) for i in range(n)][:] and [(i + 1, i, m + i, m + i + 1) for i in range(n)][:0] or [(i, m + i, m + i + 1, i + 1) for i in range(n)], smooth=50); face('plaster', (0xfdfbf4, 0xf4ead8)[k % 2], [(x, y, z1) for x, y in P] + [(x, y, z1) for x, y in Q], [(i, i + 1, m + i + 1, m + i) for i in range(n)])
        lv() and tube([(x * .985, 1 + (y - 1) * .985, z0 + .02) for x, y in P], (0xff7ab0, 0xffb060, 0xffe080, 0x80e8d0, 0x70b8ff)[k], .06)
    r = 9.8 - 5 * 1.45; face('plaster', 0x8fd0d8, [(math.cos(a) * r, 1 + math.sin(a) * r * .92, -8.5) for a in A], [tuple(range(n + 1))]); R = 10.4; P = [(math.cos(a) * R, 1 + math.sin(a) * R * .92) for a in A]; I = [(math.cos(a) * 9.8, 1 + math.sin(a) * 9.8 * .92) for a in A]; m = n + 1
    face('plaster', 0xfdfbf4, [(x, y, .3) for x, y in P] + [(x, y, .3) for x, y in I], [(i, i + 1, m + i + 1, m + i) for i in range(n)]); face('plaster', 0xe8e2d4, [(x, y, .3) for x, y in P] + [(x * .4, 1 + (y - 1) * .5, -9.4) for x, y in P], [(i, m + i, m + i + 1, i + 1)[::-1] for i in range(n)], smooth=50); bx(-10.4, 10.4, 0, 1, -.2, .3, 'plaster', 0xf0e8d8, 'b')
    lv() and [bx(x, x + 3.6, .42, .5, z, z + .4, 'wood', 0x9a6e44) or [bx(x + q, x + q + .1, 0, .42, z + .05, z + .35, 'metal', 0x55595c, 'tb') for q in (.3, 3.2)] for x in (-8.4, -4.2, .6, 4.8) for z in (3.6, 5.2, 6.8, 8.4)]


@model('beachball', reach=5)
def beachball():
    """The water tower: a beach ball 15 metres wide on a stalk, 48 m in all."""
    n, m = (24, 12) if lv() == 2 else (16, 8) if lv() else (12, 6); C = [0xe8382e, 0xfaf8f2, 0x2a78c8, 0xfaf8f2, 0xf4c62a, 0xfaf8f2]; y0, R = 39, 8.2; turn([(5.2, 0), (2.6, 2.4), (1.7, 7), (1.6, 27), (2.4, 31), (4.6, y0 - R * .82)], 18 if lv() == 2 else 10, 'paint', 0xf4f6f6, cap='', smooth=60)
    for i in range(n):
        P = [(math.cos(b) * math.cos((i + e) / n * TAU) * R, y0 + math.sin(b) * R, -math.cos(b) * math.sin((i + e) / n * TAU) * R) for b in np.linspace(-PI / 2 + .1, PI / 2 - .1, m + 1) for e in (0, 1)]; face('paint', C[int(i / n * 6) % 6], P, [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(m)], smooth=70)
    turn([(1.3, y0 + R * .98), (.2, y0 + R + .25)], 10, 'paint', 0xfaf8f2); cyl(0, 0, y0 + R, y0 + R + 2.4, .06, 4, 'metal', 0xc8ccd0); ball(0, y0 + R + 2.5, 0, .22, 'neon', 0xff2a2a, 6, 4); lv() and [cb(math.cos(a) * 6.4, 0, math.sin(a) * 6.4, .5, .5, .5, 'lamp', 0xfff4e0) for a in np.linspace(0, TAU, 7)[:-1]]


@model('resort_g', reach=4)
def resort_g():
    """The Paradiso: a bent slab of blue glass and white decks over an open lobby where you see the sea through the building. 84 wide."""
    F, h, y0 = 16, 3.3, 9.0; w = 84; f = lambda x: -9 - 9 * (abs(x) / 42) ** 1.6 * 1.0; X = np.linspace(-42, 42, 15 if lv() else 9); out = poly2([(x, f(x) + 8) for x in X] + [(x, f(x) - 8) for x in X[::-1]]); top = y0 + F * h; L = lv()
    P = split(out, 60 if L else 26); band(P, P, y0, top, 'room', 0x0e2430, 4.2, (0, F), 40, seed=.66); u = np.arange(len(P)) / len(P)
    for i in range(0, F + 1): b = np.where((np.abs(((u * 2) % 1) - .3) < .27), 1.5 + .5 * np.sin(u * 40 + i * .5), .15); S = grow(P, b); y = y0 + i * h; band(S, S, y - .3, y, 'plaster', 0xfcfcfa); L and deck(S, y - .3, 'plaster', 0xe4e2da, False, P); L and i < F and band(grow(P, b - .08), grow(P, b - .08), y, y + 1.05, 'glass', RAIL, mask=(b > .5) & (np.roll(b, -1) > .5))
    deck(grow(P, .2), top + .02, 'concrete', 0xc0bcb0); S = grow(split(out, 30), 1.8); band(S, S, top + 3.6, top + 4.1, 'plaster', 0xfcfcfa); deck(S, top + 4.1, 'concrete', 0xc0bcb0); deck(S, top + 3.6, 'plaster', 0xe8e4da, False); Q = grow(split(out, 30), -2.4); band(Q, Q, top, top + 3.6, 'room', GLASS, 4, (20, 21)); neon(S, top + 3.8, .22, 0x60e0ff); deck(P, y0 - .3, 'plaster', 0xe8e4da, False)
    for x in np.linspace(-38, 38, 11): z = f(x); [rod((x, 0, z + s * 6.4), (x, y0, z + s * 6.4), .5, 'plaster', 0xfcfcfa, 10 if L == 2 else 5) for s in (-1, 1)]
    for a, b, s in ((-40, -16, .2), (14, 40, .5)):  # the two ends of the lobby are closed, the middle is open to the sea
        c = (a + b) / 2; z = f(c); bx(a, b, 0, y0 - .3, z - 6, z + 5.6, 'room', GLASS, 'tb') if False else [pane(a, b, 0, y0 - .3, z + 5.2, (6, 2), s)]; qd((b, 0, z - 6), (a, 0, z - 6), (a, y0 - .3, z - 6), (b, y0 - .3, z - 6), 'room', GLASS, uv=(0, 0, 6, 2)); [qd(*(q if k else q[::-1]), 'stone', 0xe4d8c0) for k, q in ((1, [(b, 0, z + 5.2), (b, 0, z - 6), (b, y0 - .3, z - 6), (b, y0 - .3, z + 5.2)]), (0, [(a, 0, z + 5.2), (a, 0, z - 6), (a, y0 - .3, z - 6), (a, y0 - .3, z + 5.2)]))]; L and bars(a, b, 0, y0 - .3, z + 5.2, z + 5.35, 8, 2, .12, 'metal', 0xf4f4f0)
    bx(-42, 42, 0, .12, -24, 3, 'stone', 0xe6dcc8, 'b'); slab(-13, 13, 5.2, 5.6, -8, 7.6, 'plaster', 0xfcfcfa, .06); [bx(x - .25, x + .25, 0, 5.2, 6.6, 7.1, 'plaster', 0xfcfcfa, 'tb') for x in (-12, 12)]; words('PARADISO', 2.0, 'neon', 0x60e8ff, 0, 6.8, 7.0, .16, far=True); L and bx(-13, 13, 5.12, 5.2, 7.2, 7.4, 'neon', 0xff70b0)


@model('surf', reach=2)
def surf():
    """The surf machine: a blue padded wave with water sheeting up it, grandstand, palms and flags. 24 wide."""
    n = 10 if lv() == 2 else 5; prof = [(z, .9 + .1 * (z + 1) if z > -5 else .5 + (-(z + 5)) ** 1.7 * .16) for z in np.linspace(1, -14, n + 1)]; w = 8.5
    face('pool', 0x38b8d8, [(x, y, z) for z, y in prof for x in (-w, w)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)], smooth=70); [face('paint', 0x2468b0, [(s * w, 0, z) for z, y in prof] + [(s * w, y + .5, z) for z, y in prof], [(i, i + 1, n + 2 + i, n + 1 + i) if s < 0 else (i + 1, i, n + 1 + i, n + 2 + i) for i in range(n)] + [(i + 1, i, n + 1 + i, n + 2 + i) if s < 0 else (i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)]) for s in (-1, 1)]
    lv() and [bx(x, x + 1.1, prof[-1][1] - .15, prof[-1][1] + .3, -14.6, -13.7, 'fabric', 0xf4fcff) for x in np.arange(-w, w - .5, 1.5)]; lv() and [face('fabric', 0xf0fbff, [(x + .1, y + .03, z), (x + .22, y + .03, z), (x + .3, y2 + .03, z2), (x + .22, y2 + .03, z2)], [(0, 1, 2, 3)]) for x in np.arange(-w + .4, w - 1, .7) for i, ((z, y), (z2, y2)) in enumerate(zip(prof, prof[1:])) if hashy(x, i) < .4]
    bx(-w - .4, w + .4, 0, .95, 1, 1.5, 'paint', 0xf4c62a, 'b'); bx(-w - .2, w + .2, 0, prof[-1][1] + .1, -14.9, -14.5, 'paint', 0x2468b0, 'b'); slab(-4, 4, prof[-1][1] + .5, prof[-1][1] + 2.2, -14.8, -14.5, 'paint', 0xe8483c); words('SURF PIT', 1.2, 'neon', 0xffe870, 0, prof[-1][1] + 1.35, -14.5, .1)
    for i in range(4): bx(10 + i * .9, 10.9 + i * .9, 0, .45 + i * .45, -12, 0, 'concrete', 0xe4dccc, 'b')
    lv() and [(rod((x, 0, -13), (x, 6.5, -13), .05, 'metal', 0xe8ecec, 4), face('fabric', c, [(x, 5, -13), (x + 1.5, 5.2, -13), (x + 1.5, 6.2, -13), (x, 6.4, -13)], [(0, 1, 2, 3), (3, 2, 1, 0)], sway=[0, .5, .5, 0])) for x, c in ((-10.4, 0xf4c62a), (-9.2, 0xe8483c), (13.6, 0x3fb0ae))]


@model('grand', reach=5)
def grand():
    """The grand hotel of 1925: a long Mediterranean palace with two towers, arcades and tile roofs. 92 wide."""
    if lv() == 2: return False
    c = 0xf6e2c4; h = 3.3
    def block(x0, x1, z, d, F, arc=True):
        W = x1 - x0; H = 4.6 + F * h
        with at((x0 + x1) / 2, 0, z):
            n = max(2, round(W / 3.7)); q = lambda f: dict(k='sash') if lv() == 2 else dict(k='sash')
            facade(-W / 2, W / 2, 4.6, H, [dict(x=-W / 2 + W * (i + .5) / n, y=4.6 + f * h + .8, w=1.25, h=1.7, k='sash', seed=hashy(i, f, x0), frame=0xfaf4e6) for f in range(F) for i in range(n)], 'plaster', c)
            if arc: arches(-W / 2, W / 2, max(2, round(W / 4.6)), 2.5, 1.35, 4.6, .5, .9, 'plaster', 0xfaf0dc); pane(-W / 2, W / 2, 0, 4.4, -2.6, (max(2, round(W / 4)), 1), .3)
            else: facade(-W / 2, W / 2, 0, 4.6, [dict(x=0, w=4, h=3.6, k='glassdoor', leaves=4, light=.8)], 'plaster', 0xfaf0dc)
            for s in 'lrk':
                with side(s, W, d): L = W if s == 'k' else d; m = max(1, round(L / 4)); facade(-L / 2, L / 2, 0, H, [dict(x=-L / 2 + L * (i + .5) / m, y=4.6 + f * h + .8, w=1.2, h=1.6, k='sash', seed=hashy(i, f, 9)) for f in range(F) for i in range(m)] if lv() else [], 'plaster', c)
            [bx(-W / 2 - .12, W / 2 + .12, y, y + .3, -.1, .2, 'plaster', 0xfdf6e8, 'k') for y in (4.5, H - .3)]
        return H
    for s in (-1, 1): a, b = sorted((s * 16, s * 46)); H = block(a, b, -3, 16, 5); hip(a, b, -19, -3, H, 3.2, .9)
    H = block(-16, 16, 0, 20, 6); hip(-16, 16, -20, 0, H, 3.6, .9)
    for x in (-12, 12):
        with at(x, 0, 1.2): H2 = 33; facade(-3.6, 3.6, 0, H2, [dict(x=0, y=5 + i * 3.6, w=1.5, h=2.1, k='sash', trim=0xfdf6e8) for i in range(6)], 'plaster', shade(c, 1.02)); [bx(s * 3.6, s * 3.5, 0, H2, -7.2, 0, 'plaster', c, 'b') for s in (-1, 1)]; bx(-3.6, 3.6, H - 1, H2, -7.2, -7.1, 'plaster', c); [qd(*[(math.cos(a) * u - math.sin(a) * 3.66 * 0 + (3.66 * math.sin(a)), y, -3.6 + 3.66 * math.cos(a) - u * math.sin(a)) for u, y in ((-1.7, 27.2), (1.7, 27.2), (1.7, 31.4), (-1.7, 31.4))], 'lamp', 0xe8b870) for a in (0, PI / 2, PI, -PI / 2)]; bx(-3.9, 3.9, H2, H2 + .4, -7.5, .3, 'plaster', 0xfdf6e8); hip(-3.62, 3.62, -7.2, 0, H2 + .4, 3.8, .5); cyl(0, -3.6, H2 + 4, H2 + 8, .06, 4, 'metal', 0xd8b060)
    words('HOTEL BELVEDERE', 1.5, 'neon', 0xffc070, 0, 26.3, .1, .14, far=False)
