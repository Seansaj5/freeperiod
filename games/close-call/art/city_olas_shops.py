"""Las Olas Boulevard: fourteen shops, cafés and galleries, no two alike, and the houses in the streets behind them.
A shop's front is at z = 0 and looks along +z to the road; blank boards wait for a name from the atlas (js/kits/fl-olas-signs.js).
White walls and white cloth take the copy's colour."""
from city_olas_kit import *

BRICK, CREAM, STONE = 0xa8624a, 0xf3ead8, 0xddd0b8
BRASS, CLAY = 0xc09a50, 0xb35f3c


def shopfront(x0, x1, h=3.0, door=0, col=DARKF, kick=.45, kickcol=None, dw=1.7, transom=.55, y=0, leaves=2, **o):
    """Show windows left and right of a glass door: a list of openings."""
    L = []; a, b = door - dw / 2 - .14, door + dw / 2 + .14
    for p, q in ((x0, a), (b, x1)):
        if q - p > .9: L.append(dict(x=(p + q) / 2, y=y + kick, w=q - p, h=h - kick, k='shop', frame=col, bays=(max(1, round((q - p) / 2.6)), 1), transom=transom, sill=0, depth=.32, **o))
    L.append(dict(x=door, y=y, w=dw, h=h, k='glassdoor', frame=col, light=transom, leaves=leaves, **o)); return L


def goods(x0, x1, what, h=3.0, door=0, kick=.45, dw=1.7, transom=.55, cx=0, z=0, y=0, seed=0):
    """Fill the windows of the same shopfront()."""
    a, b = door - dw / 2 - .14, door + dw / 2 + .14
    with at(cx, 0, z):
        for i, (p, q) in enumerate(((x0, a), (b, x1))):
            if q - p > .9: display((p + q) / 2, y + kick, q - p, h - kick - transom + .03, what, seed + i)


def service(x0, x1, z0, h, col=0xd9cfbc, up=False):
    """Openings for the back of a shop: a steel door, a loading door, a small window."""
    w = (x1 - x0) / 2; return [dict(x=-w * .45, y=0, w=1.05, h=2.15, k='door', dk='metal', dc=0x7f8a8c, panels=1), dict(x=w * .35, y=0, w=2.4, h=2.6, k='roll', dc=0xb8bcbc)] + ([win(x, 4.3, 1.1, 1.4, 'sash') for x in np.linspace(-w + 1.6, w - 1.6, max(2, round(w * 2 / 3.6)))] if up else [])


def roofstuff(x, z, y, seed=0):
    if lv(): ac(x, y, z, ry=hashy(seed) * .1); ac(x + 1.7, y, z + .2); vent(x - 1.6, y, z + 1.4); vent(x + 3.2, y, z - 1.0, .5)
    if lv() == 2: bx(x - .4, x + .6, y + .12, y + .4, z + .8, z + 3.0, 'metal', 0xb4b8ba, 'b'); pipe([(x - 2.4, y + .12, z - 2), (x - 2.4, y + .12, z + 2.5), (x, y + .12, z + 2.5)], .04, 'metal', 0xc88a5a, 4)


def cornice(x0, x1, y, h=.5, out=.35, col=CREAM, dent=True, z=0):
    """A classical cornice along the front."""
    slab(x0, x1, y, y + h * .3, z - .05, z + out * .3, 'plaster', col, .015); slab(x0 - .05, x1 + .05, y + h * .6, y + h, z - .05, z + out, 'plaster', col, .02); bx(x0, x1, y + h * .3, y + h * .6, z, z + out * .45, 'plaster', shade(col, .95), 'kb')
    if dent and lv() == 2: [bx(x - .06, x + .06, y + h * .32, y + h * .58, z + out * .45, z + out * .75, 'plaster', col, 'k') for x in np.arange(x0 + .1, x1, .26)]


def lit(x0, x1, y, z, n=3):
    """Gooseneck lamps over a sign."""
    if lv() < 2: return
    for x in np.linspace(x0, x1, n): pipe([(x, y, z), (x, y + .34, z + .16), (x, y + .4, z + .42), (x, y + .26, z + .58)], .014, 'metal', IRON, 4); turn([(.13, y + .1), (.05, y + .26)], 8, 'metal', IRON, x, z + .6, cap='t'); cyl(x, z + .6, y + .1, y + .12, .1, 8, 'lamp', SOFT, cap='b')


def boxes(x0, x1, z=.35, h=.45, col=0x2f3a38, bloom=0xe06a8a):
    cb((x0 + x1) / 2, 0, z, x1 - x0, h, .4, 'paint', col, 'b'); greens((x0 + x1) / 2, h, z, x1 - x0 - .1, .32, bloom) if lv() else bx(x0 + .05, x1 - .05, h, h + .25, z - .15, z + .15, 'leaf', 0x4a7a34, 'b')


def bulbs_row(x0, x1, y, z, gap=.3, col=0xffdf9a):
    if lv(): [bulb((x, y, z), .035, col) for x in np.arange(x0, x1 + .01, gap if lv() == 2 else gap * 3)]


@model('ol_galeria')
def ol_galeria():
    """12 m. An arcade of three arches in warm stucco, French doors and iron balconies above, a tiled roof."""
    goods(-5.4, 5.4, 'vases', z=-2.9, seed=1)
    T = 0xf2e6cc; w = 6; h = 4.1; top = 7.8
    arches(-w, w, 3, 2.5, 1.15, h, .42, .62, 'plaster', WHITE, z=0, tint=1, trim=T, cap=T)
    with at(0, 0, -2.9): wall(-w, w, 0, h, shopfront(-5.4, 5.4, 3.0, 0, 0x4a3423, wt=0) if False else shopfront(-5.4, 5.4, 3.0, 0, 0x4a3423), 'plaster', 0xf6ecd6, 0)
    qd((-w, h - .1, -2.9), (w, h - .1, -2.9), (w, h - .1, 0), (-w, h - .1, 0), 'wood', 0x8f6842); [qd(*[(s * w, y, z) for y, z in (((0, -.42), (0, -2.9), (h, -2.9), (h, -.42)) if s < 0 else ((0, -2.9), (0, -.42), (h, -.42), (h, -2.9)))], 'plaster', 0xf6ecd6) for s in (-1, 1)]
    slab(-w, w, -.3, .04, -2.9, .1, 'tiles' if False else 'stone', 0xb9795a, .02, 'b')
    wall(-w, w, h, top, [win(x, h + .1, 1.3, 2.4, 'french', trim=T, frame=0x4a3423, shutters=0x3f5f58, rows=4) for x in (-4, 0, 4)]); [balcony(x - 1.15, x + 1.15, h + .1, .75, T, corbels=2) for x in (-4, 4)]; balcony(-1.4, 1.4, h + .1, .95, T, corbels=3)
    block(-w, w, -15, 0, 0, top, k=service(-w, w, -15, top, up=True), l=[win(-2, 4.7, 1.1, 1.5, trim=T)], r=[win(2, 4.7, 1.1, 1.5, trim=T)], para=None, skip='f'); hip(-w, w, -15, 0, top, 1.9, .6, CLAY, fascia=0x6a4a34)
    signbox(-1.9, 1.9, 3.15, 3.75, -2.86, .08, 'wood', 0x3a2a1e)
    if lv(): [turn([(.05, 2.7), (.17, 2.95), (.02, 3.3)], 6, 'lamp', 0xffd090, x, -1.5) for x in (-4, 0, 4)]
    if lv() == 2: [lantern(x, 2.35, 0, s=1.15) for x in (-2, 2)]; [pot(x, .32, 0, .27, .5, 0xa4573a, tall=.8, bloom=0xe0457a) for x in (-5.7, 5.7)]; [rod((x, 3.3, -1.5), (x, 4.0, -1.5), .01, 'metal', IRON, 3) for x in (-4, 0, 4)]


@model('ol_gallery')
def ol_gallery():
    """10 m. A white gallery: one tall sheet of glass in a deep frame, slim black steel, a skylight."""
    bx(-4.5, 4.5, 4.62, 4.7, -.88, -.8, 'lamp', 0xffe6c0, 'k')
    w, h = 5, 5.4
    block(-w, w, -17, -.9, 0, h, f=[gl(0, 9.2, 4.7, 0, 5, bays=(3, 1), frame=0x1c1e20)], k=service(-w, w, 0, h), para=.35, kind='plaster', col=0xf7f5f0, tint=0)
    for s in (-1, 1): bx(min(s * w, s * (w - .4)), max(s * w, s * (w - .4)), 0, h + .5, -.95, .25, 'plaster', 0xf7f5f0, 'k')
    bx(-w, w, h - .45, h + .5, -.95, .25, 'plaster', 0xf7f5f0, 'k'); bx(-w + .4, w - .4, -.2, .05, -.95, .25, 'stone', 0x4c4a48, 'kb'); [cb(x, h - .48, -.35, .16, .03, .16, 'lamp', SOFT, 't') for x in (-3.6, -1.2, 1.2, 3.6)] if lv() else None
    if lv(): bx(1.2, 1.5, .2, 4.4, -.86, -.72, 'metal', 0x1c1e20, 'k'); [bx(-3.5 + i * 2.6, -1.7 + i * 2.6, h + .3, h + 1.1, -10, -5, 'glass', 0x9fc4cc, 'b') for i in range(3)]; roofstuff(-1, -14, h)
    if lv() == 2: cb(-3.4, .05, -.4, .7, .9, .5, 'plaster', 0xf0eee8, 'b'); turn([(.05, .95), (.26, 1.2), (.1, 1.5), (.2, 1.75), (.04, 2.05)], 12, 'metal', BRASS, -3.4, -.4)
    signbox(-4.4, -.6, h - .3, h + .32, .26, .05, 'metal', 0xf7f5f0)


@model('ol_bistro')
def ol_bistro():
    """11 m. One storey of old brick with folding doors, a deep striped awning and a garden on the roof."""
    [bx(x - 1.35, x + 1.35, 2.72, 2.78, -.1, -.03, 'lamp', 0xffcf90, 'k') for x in (-3.5, 0, 3.5)]
    w, h = 5.5, 4.2; T = 0xf4eee0
    block(-w, w, -14, 0, 0, h, f=[dict(x=x, y=0, w=2.9, h=2.8, k='french', leaves=3, rows=3, frame=0x23403a, light=.5, bays=(1, 1)) for x in (-3.5, 0, 3.5)], k=service(-w, w, 0, h), l=[win(0, .9, 2.2, 1.7, 'grid', frame=0x23403a, n=(4, 3))], r=[win(0, .9, 2.2, 1.7, 'grid', frame=0x23403a, n=(4, 3))], kind='brick', col=BRICK, tint=0, para=.9, cope=T)
    cornice(-w, w, h + .05, .45, .28, T); awning(-w + .15, w - .15, 3.45, 2.1, .85, 0xf7f1e4, WHITE, .42); signbox(-2.6, 2.6, 3.52, 4.12, .02, .1, 'wood', 0x23403a, BRASS); lit(-1.9, 1.9, 4.1, .05)
    [boxes(a, a + 2.0, 1.85, .5, 0x23403a, 0xf0e6f0) for a in (-w + .2, w - 2.2)]
    y = h + .06
    if lv(): [column(x, z, y, y + 2.6, .07, 0x7a5636, 'wood', True) for x in (-4.8, 0, 4.8) for z in (-1.2, -6.2)]; [bx(-5.0, 5.0, y + 2.6, y + 2.76, z - .06, z + .06, 'wood', 0x7a5636) for z in (-1.2, -6.2)]; [bx(x - .04, x + .04, y + 2.76, y + 2.9, -6.8, -.6, 'wood', 0x8a6240) for x in np.arange(-4.9, 5, .6 if lv() == 2 else 1.6)]; [strand((-4.8, y + 2.55, z), (4.8, y + 2.55, z), .3, .5) for z in (-1.2, -3.7)]; roofstuff(1, -11, h)
    if lv() == 2: [(table(x, z, y, .4), chair(x - .7, z, PI / 2, y, 0x23403a), chair(x + .7, z, -PI / 2, y, 0x23403a)) for x in (-3.2, 0, 3.2) for z in (-2.2, -4.8)]; [lantern(x, 2.3, 0, s=1.1) for x in (-1.75, 1.75)]; heap_chimney = bx(-4.6, -3.4, h, h + 3.0, -9.4, -8.4, 'brick', shade(BRICK, .9), 'b')


@model('ol_jewel')
def ol_jewel():
    """7.5 m. A jeweller: pale limestone over black granite, brass everywhere, one great arched window upstairs."""
    [display(x, .75, 1.7, 1.9, 'jewels', 8 + x) for x in (-2.35, 2.35)]
    w = 3.75; S = 0xe8dec8
    block(-w, w, -13, 0, 0, 8.2, f=[dict(x=-2.35, y=.75, w=1.7, h=1.9, k='shop', frame=BRASS, transom=0, sill=0, depth=.32), dict(x=2.35, y=.75, w=1.7, h=1.9, k='shop', frame=BRASS, transom=0, sill=0, depth=.32), dict(x=0, y=0, w=1.7, h=2.9, k='glassdoor', frame=BRASS, light=.6), win(-2.35, 4.9, 1.1, 2.3, 'grid', trim=S, n=(2, 4)), win(2.35, 4.9, 1.1, 2.3, 'grid', trim=S, n=(2, 4))], k=service(-w, w, 0, 8, up=True), kind='stone', col=S, tint=0, para=.7, cope=0xf2eadb)
    for a, b in ((-w, -.98), (.98, w)): bx(a, b, 0, .62, 0, .07, 'stone', 0x17181b, 'kb')
    if lv():
        P = [(math.cos(a) * 1.05, 6.6 + math.sin(a) * 1.05) for a in np.linspace(0, PI, 13 if lv() == 2 else 7)] + [(-1.05, 4.7), (1.05, 4.7)]; face('room', 0x10181c, [(x, y, .03) for x, y in P], [tuple(range(len(P)))], [((x + 1.05) / 2.1, (y - 4.7) / 3) for x, y in P], seed=.4)
        pipe([(x, y, .06) for x, y in P], .07, 'plaster', 0xf4ecdc, 4, closed=True); [rod((x, 4.7, .06), (x, 7.55 if x == 0 else 7.4, .06), .025, 'metal', BRASS, 4) for x in (-.35, .35)]; [rod((-1.05, y, .06), (1.05, y, .06), .025, 'metal', BRASS, 4) for y in (5.4, 6.1, 6.7)]
    cornice(-w, w, 3.55, .5, .4, 0xf4ecdc); cornice(-w, w, 8.25, .6, .5, 0xf4ecdc); signbox(-2.9, 2.9, 2.98, 3.5, .03, .06, 'stone', 0x17181b, BRASS)
    if lv(): [awning(x - .95, x + .95, 2.86, .7, .5, 0x14233c, 0x14233c, 3, 0, 0, .16, False) for x in (-2.35, 2.35)]; roofstuff(-.5, -9, 8.2)
    if lv() == 2: [(turn([(.24, 0), (.3, .5), (.26, .52)], 10, 'stone', 0x17181b, x, .45), ball(x, 1.0, .45, .4, 'leaf', 0x3f6e2c, 9, 6)) for x in (-1.25, 1.25)]; [lantern(x, 2.2, .05, 0xffe0a8, BRASS, s=1.1) for x in (-1.25, 1.25)]


@model('ol_book')
def ol_book():
    """9 m. A bookshop: a carved timber front in deep paint, brick and white sashes above."""
    goods(-4.0, 4.0, 'books', 2.75, kick=.6, dw=1.2, seed=2)
    w = 4.5; T = 0xf4eee0
    block(-w, w, -13, 0, 0, 7.4, f=[o for o in shopfront(-4.0, 4.0, 2.75, 0, WHITE if False else 0xf0e4c8, .6, dw=1.2, leaves=1)] + [win(x, 4.6, 1.15, 1.9, 'grid', trim=T, hood=1, hoodc=T, n=(3, 4), box=0x3a2a20) for x in (-2.9, 0, 2.9)], k=service(-w, w, 0, 7, up=True), kinds=dict(f=('brick', 0x9c5b46, 0), k=('brick', 0x9c5b46, 0), l=('brick', 0x9c5b46, 0), r=('brick', 0x9c5b46, 0)), kind='brick', col=0x9c5b46, tint=0, para=.9, cope=T)
    [slab(x - .2, x + .2, 0, 3.1, 0, .2, 'wood', WHITE, .02, 'k', tint=1) for x in (-4.3, -.85, .85, 4.3)]; bx(-w, w, 3.02, 3.72, 0, .24, 'wood', WHITE, 'k', tint=1); slab(-w - .05, w + .05, 3.72, 3.9, 0, .42, 'wood', WHITE, .02, 'k', tint=1); bx(-4.1, 4.1, 0, .58, 0, .1, 'wood', WHITE, 'k', tint=1) if lv() else None
    signbox(-2.8, 2.8, 3.08, 3.66, .22, .06, 'wood', 0x1f2a28, BRASS); cornice(-w, w, 7.6, .6, .42, T); lit(-2, 2, 3.7, .2)
    if lv() == 2:
        for s in (-1, 1):
            cb(s * 3, .0, .75, 1.7, .82, .5, 'wood', 0x6a4630, 'b')
            for i in range(17): x = s * 3 - .78 + i * .096; hh = .2 + .1 * hashy(i, s); bx(x, x + .082, .82, .82 + hh, .6, .85, 'fabric', (0xb03a2a, 0x2a5a8a, 0xe8c050, 0x3a7a4a, 0xf0e8d8, 0x6a3a6a)[int(hashy(i, s, 2) * 6)], 'b')
    if lv(): roofstuff(0, -9.5, 7.4); bx(2.6, 3.6, 7.4, 9.6, -6, -5.2, 'brick', 0x8c4f3c, 'b')


@model('ol_deco')
def ol_deco():
    """10 m. Streamline deco: a round corner to the door, eyebrows, a tall fin with neon tubes."""
    [bx(a, b, 2.84, 2.9, .02, .06, 'lamp', 0xffd9a0, 'k') for a, b in ((-4.9, -3.1), (-2.9, -1.1), (-.9, 1.1))]
    w = 5; P2 = 0xf6f3ea; n = 6 if lv() == 2 else 3 if lv() else 2
    block(-w, w, -13, -1.2, 0, 7.6, f=[], k=service(-w, w, 0, 7, up=True), para=.5, skip='f')
    O = [(-w, -1.2), (-w, 0), (1.2, 0)] + [(1.2 + 3.8 * math.sin(a), -3.8 + 3.8 * math.cos(a)) for a in np.linspace(0, PI / 2, n + 1)[1:]]; O2 = O[1:]
    def skin(y0, y1, kind, c, out=0, tint=0, uv=False, x_=None):
        u = 0
        for (x, z), (p, q) in zip(O2, O2[1:]):
            L = math.hypot(p - x, q - z); nx, nz = -(q - z) / L, (p - x) / L; b = max(.3, L / 2.6); qd((x + nx * out, y0, z + nz * out), (p + nx * out, y0, q + nz * out), (p + nx * out, y1, q + nz * out), (x + nx * out, y1, z + nz * out), kind, c, uv=(u, 0, u + b, 1) if uv else None, tint=tint); u += b
    skin(0, .6, 'tiles' if False else 'plaster', 0x2f5f66); skin(.6, 2.9, 'room', 0x10181c, uv=True); skin(2.9, 4.4, 'plaster', WHITE, tint=1); skin(4.4, 6.1, 'room', 0x10181c, uv=True); skin(6.1, 8.1, 'plaster', WHITE, tint=1); face('plaster', WHITE, [(-w, 0, 0), (-w, 8.1, 0), (-w, 8.1, -1.2), (-w, 0, -1.2)], [(0, 1, 2, 3)], tint=1); plan([(p[0], p[1]) for p in O] + [(5, -4)], 8.02, 8.1, 'concrete', P2, 't')
    E = lambda k, y, t, c, kind='plaster': plan([(-w - .02, 0), (-w - .02, k)] + [(1.2, k)] + [(1.2 + (3.8 + k) * math.sin(a), -3.8 + (3.8 + k) * math.cos(a)) for a in np.linspace(0, PI / 2, n + 1)[1:]] + [(4.9, -3.8)], y, y + t, kind, c)
    E(1.3, 3.0, .22, P2); E(.7, 6.25, .16, P2); lv() and [E(.06, y, .1, 0x2f8f9a, 'paint') for y in (6.9, 7.15, 7.4)]
    bx(-4.2, -3.8, 3.2, 11.2, -.6, .95, 'plaster', P2, 'b'); [rod((x, 3.6, z), (x, 11.0, z), .03, 'neon', 0xff5a8a if z > .5 else 0x4fe0ff, 5) for x in (-4.25, -3.75) for z in ((.25, .62) if lv() else (.5,))]; pipe([(-w, 3.11, 1.34), (1.2, 3.11, 1.34)] + [(1.2 + 5.14 * math.sin(a), 3.11, -3.8 + 5.14 * math.cos(a)) for a in np.linspace(0, PI / 2, n + 1)[1:]], .035, 'neon', 0x4fe0ff, 4)
    if lv(): [rod((x, .6, .01), (x, 2.9, .01), .04, 'metal', 0xd8dadb, 4) for x in (-4.95, -3, -1, 1.2)]; [rod((x, 4.4, .01), (x, 6.1, .01), .03, 'metal', 0xf0eee6, 4) for x in (-3.4, -1.9, -.4, 1.2)]; [cb(x, 2.96, .8, .18, .04, .18, 'lamp', SOFT, 't') for x in (-3.4, -1.2, 1)]; roofstuff(-1, -9, 7.6)
    if lv() == 2: dx = 2.9; [rod((dx + s * .12, 1.0, .02), (dx + s * .12, 1.5, .02), .016, 'chrome', 0xd8dadb, 5) for s in (-1, 1)]; [ball(x, 1.75, .02, .32, 'chrome', 0xd8dadb, 12, 2, (1, 1, .06)) for x in ()]
    signbox(-2.9, 1.3, 3.36, 4.1, .01, .08, 'metal', 0x1f2f38)


@model('ol_brick')
def ol_brick():
    """12 m. An old packing house: arched brick, steel windows, a canopy hung on rods."""
    [display(x, .5, 3.1, 2.4, 'bags', x, z=-.28) for x in (-4, 4)]
    w = 6; T = 0xd8c8ac; B = 0x9a5640
    arches(-w, w, 3, 2.7, .75, 4.6, .3, .7, 'brick', B, z=0, trim=T, cap=T)
    with at(0, 0, -.3): wall(-w, w, 0, 4.6, [dict(x=x, y=0 if x == 0 else .5, w=3.3, h=3.5 if x == 0 else 3.0, k='grid', n=(6, 5), frame=0x20262a, bays=(1, 1)) for x in (-4, 0, 4)], 'brick', shade(B, .8), 0)
    wall(-w, w, 4.6, 8.9, [dict(x=x, y=5.3, w=2.7, h=2.3, k='grid', n=(5, 4), frame=0x20262a, sill=1, sillc=T) for x in (-4, 0, 4)], 'brick', B, 0)
    block(-w, w, -16, 0, 0, 8.4, k=service(-w, w, 0, 8, up=True), l=[win(x, 5.2, 1.6, 2, 'grid', frame=0x20262a) for x in (-4, 0, 4)], r=[win(x, 5.2, 1.6, 2, 'grid', frame=0x20262a) for x in (-4, 0, 4)], kind='brick', col=B, tint=0, para=.5, cope=T, skip='f')
    if lv(): [slab(-w + .05, w - .05, y, y + .16, 0, .1, 'brick', shade(B, 1.12), .01, 'k') for y in (4.55, 7.9, 8.2)]; [bx(x - .14, x + .14, 8.2, 8.6, 0, .16, 'brick', shade(B, .9), 'k') for x in np.arange(-w + .3, w, .6)] if lv() == 2 else None
    slab(-5.2, 5.2, 3.72, 3.92, 0, 1.9, 'metal', 0x20262a, .02); [rod((x, 3.9, 1.8), (x, 5.0, .02), .022, 'metal', 0x20262a, 4) for x in (-4.9, -2, 2, 4.9)] if lv() else None; [cb(x, 3.69, 1.0, .2, .04, .2, 'lamp', SOFT, 't') for x in (-4, -1.4, 1.4, 4)] if lv() else None
    signbox(-2.7, 2.7, 3.96, 4.66, 1.72, .06, 'metal', 0x20262a); roofstuff(-2, -11, 8.4)
    if lv(): cyl(3.6, -5, 10.0, 12.2, 1.2, 12 if lv() == 2 else 7, 'wood', 0x8a6a48); turn([(1.35, 12.2), (.05, 13.2)], 12 if lv() == 2 else 7, 'metal', 0x6a7072, 3.6, -5, cap='b'); [rod((3.6 + a, 8.4, -5 + b), (3.6 + a * .8, 10.0, -5 + b * .8), .06, 'metal', 0x4a4e50, 4) for a in (-.9, .9) for b in (-.9, .9)]
    if lv() == 2: downpipe(-5.85, .06, 0, 8.4, 0x4a4e50); [lantern(x, 2.5, 0, s=1.2) for x in (-2, 2)]


@model('ol_court')
def ol_court():
    """16 m. Two small wings with a gate between them, and behind it a court with a fountain, lamps on strings and an outside stair."""
    goods(-2.4, 2.4, 'vases', 2.8, kick=.5, dw=1.3, cx=-5.1, seed=5); goods(-2.4, 2.4, 'hats', 2.8, kick=.5, dw=1.3, cx=5.1, seed=6)
    T = 0xf3ead6; w = 8
    for s in (-1, 1):
        x0, x1 = (-w, -2.2) if s < 0 else (2.2, w); h = 4.0 if s < 0 else 6.9
        block(x0, x1, -16, 0, 0, h, f=shopfront(-2.4, 2.4, 2.8, 0, 0x5a3c28, .5, dw=1.3) + ([win(0, 4.2, 1.5, 2.1, 'french', trim=T, shutters=0x7a3f2c, rows=4)] if s > 0 else []), k=service(x0, x1, 0, h), **{('r' if s < 0 else 'l'): [win(x, .5, 1.8, 2.2, 'grid', trim=T, n=(4, 4)) for x in (-5, 0, 5)], ('l' if s < 0 else 'r'): [win(x, 1.4, 1.1, 1.3, trim=T) for x in (-4, 2)]}, para=None); hip(x0, x1, -16, 0, h, 1.5, .45, CLAY if s > 0 else 0xc07048, fascia=0x6a4a34)
        awning(x0 + .4, x1 - .4, 3.25, 1.4, .7, 0xf8f1e2, 0xf8f1e2 if s < 0 else 0xb84a3a, .36, 0, 0); signbox((x0 + x1) / 2 - 1.7, (x0 + x1) / 2 + 1.7, 3.3, 3.8, .02, .07, 'wood', 0x3a2a1e)
    lv() and balcony(4.0, 6.2, 4.2, .7, T, corbels=2)
    arches(-2.2, 2.2, 1, 2.4, 1.3, 4.6, .5, .8, 'plaster', T, z=-.1, trim=0xffffff, cap=T); tiles((-2.3, 4.6, .15), (2.3, 4.6, .15), (2.3, 5.0, -.35), (-2.3, 5.0, -.35), CLAY); tiles((2.3, 4.6, -.85), (-2.3, 4.6, -.85), (-2.3, 5.0, -.35), (2.3, 5.0, -.35), CLAY)
    bx(-2.2, 2.2, -.2, .03, -16, .1, 'stone', 0xb9805f, 'b')
    n = 12 if lv() == 2 else 7; turn([(1.35, 0), (1.35, .55), (1.15, .55), (1.1, .4)], n, 'stone', 0xe6dac2, 0, -8, cap=''); cyl(0, -8, .38, .42, 1.12, n, 'pool', 0x5fc0c8); turn([(.2, .4), (.14, 1.2), (.6, 1.45), (.62, 1.52), (.1, 1.5), (.1, 2.0), (.2, 2.15), (.02, 2.3)], n, 'stone', 0xe6dac2, 0, -8)
    if lv(): [strand((-2.2, 3.7, z), (2.2, 3.7, z - 1.2), .45, .4) for z in (-2, -4.4, -6.8, -9.2, -11.6)]; wall_ = None; bx(-2.2, 2.2, 0, 4.2, -16.3, -16, 'plaster', 0xf0dcb8, 'kb'); [pot(s * 1.75, z, 0, .28, .5, 0xa4573a, tall=1.0, bloom=0xf07a30) for s in (-1, 1) for z in (-3, -11)]
    if lv() == 2: [lantern(x, 2.5, .0, s=1.2) for x in (-1.85, 1.85)]; [(table(s * 1.3, z, 0, .32), chair(s * 1.3, z - .6, 0), chair(s * 1.3, z + .6, PI)) for s, z in ((-1, -5.4), (1, -10.6))]


@model('ol_gelato')
def ol_gelato():
    """6.5 m. The smallest shop on the street: a pastel box with a scalloped awning, a counter to the pavement and a cone on the roof."""
    display(-1.0, 1.0, 3.4, 1.75, 'cakes', 11)
    w, h = 3.25, 3.9
    block(-w, w, -10, 0, 0, h, f=[dict(x=-1.0, y=1.0, w=3.4, h=1.75, k='shop', frame=0xf6f2ea, transom=0, sill=0, bays=(1, 1), depth=.32), dict(x=1.95, y=0, w=1.2, h=2.75, k='glassdoor', frame=0xf6f2ea, light=.5, leaves=1)], k=service(-w, w, 0, h), para=.8, cope=0xf8f4ec)
    bx(-2.9, .9, .92, 1.02, .02, .55, 'stone', 0xf2ece0); lv() and [rod((x, 0, .42), (x, .92, .42), .03, 'metal', BRASS, 5) for x in (-2.7, .7)]
    awning(-w + .1, w - .1, 3.15, 1.6, .7, 0xfdf6ea, 0xf08aa0, .4, 0, 0, .3); signbox(-2.4, 2.4, 3.5, 4.4, .02, .12, 'paint', 0xfdf6ea, 0xf08aa0); bulbs_row(-2.4, 2.4, 4.46, .1, .24); bulbs_row(-2.4, 2.4, 3.44, .1, .24)
    if lv():
        n = 12 if lv() == 2 else 7; turn([(.05, 4.7), (.55, 6.2), (.6, 6.3)], n, 'fabric', 0xd89a50, -2.0, -.8); ball(-2.0, 6.6, -.8, .62, 'paint', 0xf6b0c0, n, 6); ball(-1.75, 7.25, -.75, .5, 'paint', 0xf8f0dc, n, 6); ball(-1.7, 7.75, -.72, .13, 'paint', 0xd8263a, 6, 4)
        [cyl(x, .95, 0, .72, .2, 8 if lv() == 2 else 5, 'paint', c) for x, c in ((-2.2, 0xf6b0c0), (-1.2, 0x9ad8c8), (-.2, 0xf8dc90))]; roofstuff(-.5, -7, h)


@model('ol_loft')
def ol_loft():
    """13 m. Three storeys, new: shops under a timber soffit, flats above with deep balconies and sliding screens."""
    goods(-6.2, -.4, 'dress', 3.6, -1.5, .1, z=-1.4, seed=3); goods(.4, 6.2, 'vases', 3.6, 1.5, .1, z=-1.4, seed=4)
    w = 6.5; F = 3.3; g = 4.2
    block(-w, w, -15, -1.4, 0, g, f=shopfront(-6.2, -.4, 3.6, -1.5, 0x1f2224, .1) + shopfront(.4, 6.2, 3.6, 1.5, 0x1f2224, .1), k=service(-w, w, 0, g), para=None, kind='stone', col=0x6f6a64, tint=0); qd((-w, g - .02, -1.4), (w, g - .02, -1.4), (w, g - .02, .5), (-w, g - .02, .5), 'wood', 0xa8784a)
    [bx(x - .25, x + .25, 0, g, -1.4, 0, 'stone', 0x6f6a64, 'b') for x in (-w + .25, 0, w - .25)]; signbox(-5.4, -1.2, 3.62, 4.12, -.3, .06, 'metal', 0x1f2224); signbox(1.2, 5.4, 3.62, 4.12, -.3, .06, 'metal', 0x1f2224)
    for i in range(2):
        y = g + i * F; block(-w, w, -15, -1.5, y + .22, y + F, f=[gl(x, 5.4, 2.7, 0, 4) for x in (-3.3, 3.3)], k=[win(x, .9, 1.6, 1.4, 'slide') for x in (-4.6, -1.5, 1.5, 4.6)], l=[win(-3, .9, 1.6, 1.4, 'slide')], r=[win(3, .9, 1.6, 1.4, 'slide')], para=None); slab(-w - .1, w + .1, y, y + .24, -15.1, .55, 'plaster', 0xf6f3ec, .02); glassrail((-w, y + .24, .45), (w, y + .24, .45), 1.0)
        a = -5.9 if i else .5; slats(a, a + 2.6, y + .24, y + F - .05, .2, 0xb07c4a, .2, .07); bx(-.1, .1, y + .24, y + F, -1.5, .4, 'plaster', 0xf6f3ec, 'k'); lv() == 2 and [cb(x, y + F - .05, -.5, .18, .03, .18, 'lamp', SOFT, 't') for x in (-3.3, 3.3)]
    y = g + 2 * F; deckroof(-w - .3, w + .3, -15.2, .8, y, .3, wood=True, lamps=4); roofstuff(-2, -10, y + .3)
    if lv() == 2: [cb(x, g - .05, -.6, .16, .03, .16, 'lamp', SOFT, 't') for x in np.linspace(-5.6, 5.6, 8)]; [greens(x, g + i * F + .3, .2, 1.4, .5) for x, i in ((-4.6, 0), (4.4, 1))]


@model('ol_colonial')
def ol_colonial():
    """11 m. Timber, two storeys: a veranda on slim columns over the pavement, louvred doors, a tin roof."""
    goods(-4.9, 4.9, 'hats', 2.9, kick=.5, seed=7)
    w = 5.5; P = 0xf8f5ee; F = 3.6; R = 0xb4bec2; Z = 2.3
    block(-w, w, -13, 0, 0, 2 * F, f=shopfront(-4.9, 4.9, 2.9, 0, P, .5) + [win(x, F + .15, 1.2, 2.5, 'french', frame=P, trim=P, rows=4, shutters=0x2f5a50) for x in (-3.7, 0, 3.7)], k=service(-w, w, 0, 7, up=True), l=[win(x, F + .8, 1.1, 1.6, 'sash', trim=P) for x in (-3, 2)], r=[win(x, F + .8, 1.1, 1.6, 'sash', trim=P) for x in (-2, 3)], kind='wood', para=None)
    slab(-w, w, F - .12, F + .06, 0, Z, 'wood', 0xcfc6b2, .02); qd((-w, F - .13, 0), (w, F - .13, 0), (w, F - .13, Z), (-w, F - .13, Z), 'wood', 0xbcd4d2) if lv() else None
    for x in np.linspace(-w + .15, w - .15, 5 if lv() else 3): column(x, Z - .15, 0, F - .12, .09, P, 'wood', True); column(x, Z - .15, F + .06, 2 * F - .3, .08, P, 'wood', True)
    railing((-w + .1, F + .06, Z - .15), (w - .1, F + .06, Z - .15), .95, P, .16, 'wood', thin=.016); [railing((s * (w - .1), F + .06, .02), (s * (w - .1), F + .06, Z - .15), .95, P, .16, 'wood', thin=.016) for s in (-1, 1)] if lv() else None
    if lv() == 2: [pipe([(x + s * .1, F - .7, Z - .15), (x + s * .3, F - .35, Z - .15), (x + s * .62, F - .16, Z - .15)], .03, 'wood', P, 4) for x in np.linspace(-w + .15, w - .15, 5) for s in (-1, 1) if abs(x + s * .62) < w]
    qd((-w - .2, 2 * F - .35, Z + .25), (w + .2, 2 * F - .35, Z + .25), (w + .2, 2 * F + .45, -.4), (-w - .2, 2 * F + .45, -.4), 'metal', R, both=True); bx(-w - .2, w + .2, 2 * F - .5, 2 * F - .33, Z + .2, Z + .27, 'wood', P); gable(-w, w, -13, 0, 2 * F, 2.2, .4, R, fascia=P, kind='metal', wall=('wood', WHITE), wt=1)
    signbox(-2.4, 2.4, F - .02, F + .62, Z + .02, .07, 'wood', 0x20443e, P)
    if lv(): [cb(x, F - .5, 1.2, .2, .28, .2, 'lamp', 0xffdca0) for x in (-3.6, 0, 3.6)]; [cb(x, 2 * F - .7, 1.0, .2, .28, .2, 'lamp', 0xffdca0) for x in (-2, 2)]; ac(3.5, 0, -13.8)
    if lv() == 2: [greens(x, F - .3, Z - .15, .55, .4, 0xe0508a) for x in (-4.0, -1.35, 1.35, 4.0)]; [chair(x, .9, r, F + .06, P, 0x2f5a50, 'wood', True) for x, r in ((-2.2, .3), (-1.4, -.3), (2.0, .2))]


@model('ol_wine')
def ol_wine():
    """8.5 m. A wine bar under a vine: rough stucco, blue shutters, barrels for tables."""
    [bx(a, b, 2.5, 2.56, -.1, -.03, 'lamp', 0xffc070, 'k') for a, b in ((-3.1, -1.3), (2.3, 3.5))]
    w, h = 4.25, 4.3; T = 0xeedcb8
    block(-w, w, -12, 0, 0, h, f=[dict(x=-2.2, y=.9, w=1.9, h=1.7, k='grid', n=(4, 3), frame=0x4a3220, shutters=0x3a6a80, trim=T), dict(x=.6, y=0, w=1.5, h=2.6, k='double', dc=0x5a3a24, light=.4, frame=0x4a3220, trim=T), dict(x=2.9, y=.9, w=1.3, h=1.7, k='grid', n=(3, 3), frame=0x4a3220, shutters=0x3a6a80, trim=T)], k=service(-w, w, 0, h), para=None); hip(-w, w, -12, 0, h, 1.7, .5, 0xb86a44, fascia=0x6a4a34)
    Z = 2.6
    for x in (-3.9, 0, 3.9): column(x, Z, 0, 2.9, .13, T)
    [bx(-4.2, 4.2, 2.9, 3.06, z - .07, z + .07, 'wood', 0x6a4a30) for z in (Z, .1)]; [bx(x - .05, x + .05, 3.06, 3.18, -.1, Z + .5, 'wood', 0x7a5638) for x in np.arange(-4.1, 4.2, .55 if lv() == 2 else 1.4)]
    for i in range({2: 95, 1: 16, 0: 4}[lv()]): r = {2: .2, 1: .5, 0: 1.1}[lv()]; ball(-4.1 + 8.2 * hashy(i, 1), 3.2 + .16 * hashy(i, 3) - (.5 * hashy(i, 9) if hashy(i, 8) > .8 else 0), -.1 + (Z + .4) * (hashy(i, 2) ** .8), r * (.6 + .8 * hashy(i, 4)), 'leaf', shade(blend(0x4f7f30, 0xd84a90, .85 if hashy(i, 5) > .6 else 0), .75 + .5 * hashy(i, 6)), 5 if lv() == 2 else 4, 3, (1.2, .7, 1), sway=.2)
    if lv(): strand((-3.9, 2.8, Z), (3.9, 2.8, Z), .25, .35); strand((-3.9, 2.8, 1.3), (3.9, 2.8, 1.3), .25, .35)
    signbox(-1.7, 1.7, 3.35, 3.95, .03, .07, 'wood', 0x5a3a24)
    if lv():
        for x, z in ((-2.7, 1.5), (2.6, 1.6), (3.6, .6)): turn([(.27, 0), (.36, .45), (.27, .9)], 10 if lv() == 2 else 6, 'wood', 0x8a5a34, x, z); lv() == 2 and [turn([(r + .008, y), (r + .008, y + .05)], 10, 'metal', 0x3a3c3e, x, z, cap='') for r, y in ((.3, .12), (.3, .73))]; ball(x, .96, z, .045, 'lamp', 0xffc070, 5, 3)
    if lv() == 2: lantern(-.5, 2.3, 0, s=1.2); lantern(1.7, 2.3, 0, s=1.2); [cyl(x, 1.5 + d, 0, .7, .16, 8, 'wood', 0x7a5236) for x, d in ((-3.3, .1), (-2.1, .2), (2.0, 0), (3.2, .3))]; vent(2, h + 1.2, -7)


@model('ol_corner')
def ol_corner():
    """13 by 13 m, for a street corner: fronts to the road (+z) and the side street (+x), a round tower with a conical roof where they meet."""
    w = 6.5; T = 0xf4ead4; h, H = 4.0, 7.8; R = 2.6; n = {2: 16, 1: 9, 0: 6}[lv()]
    for ry, x, z in ((0, 0, w), (PI / 2, w, 0)):
        s = 1 if ry == 0 else -1
        with at(x, 0, z, ry): wall(-w, w, 0, h, [dict(x=s * q - 1.2 * s, y=.5, w=3.0, h=2.6, k='shop', frame=0x3a2c22, sill=0, depth=.32) for q in (-3.6, .2)], 'plaster', WHITE, 1); wall(-w, w, h, H, [win(s * q - 1.2 * s, h + .6, 1.4, 2.0, 'french', trim=T, rows=4, key=1, shutters=0x6a7a68) for q in (-4.2, -1.6, 1)], 'plaster', WHITE, 1); [display(s * q - 1.2 * s, .5, 3.0, 2.08, 'cakes' if s > 0 else 'bags', q) for q in (-3.6, .2)]; awning(*sorted((s * -6.4, s * 1.2)), 3.7, 1.5, .75, 0xf8f2e4, 0x33604f, .4, 0, 0); cornice(-w, w, h - .05, .35, .2, T, False); cornice(-w, w, H - .1, .5, .4, T)
        lv() and s == 1 and [balcony(q - 2.2, q - .2, h + .6, .6, T, corbels=2) for q in (-1.6,)]
    block(-w, w, -w, w, 0, H + .3, k=service(-w, w, 0, H, up=True), l=[win(-2, 4.6, 1.1, 1.5, trim=T)], para=.4, cope=T, skip='fr')
    cx = cz = w - .9
    turn([(R, 0), (R, .5)], n, 'stone', 0x8a7a68, cx, cz, cap=''); A = ring(n, R, .5, cx, cz); 
    for y0, y1, kind in ((.5, 3.1, 'room'), (3.1, 4.7, 'plaster'), (4.7, 7.0, 'room'), (7.0, 9.0, 'plaster')):
        P, Q = ring(n, R, y0, cx, cz), ring(n, R, y1, cx, cz); [qd(P[i], P[(i + 1) % n], Q[(i + 1) % n], Q[i], kind, WHITE if kind == 'plaster' else 0x10181c, 'bay' if kind == 'room' else None, tint=1 if kind == 'plaster' else 0, seed=.3 + y0 * .1) for i in range(n)]
    if lv(): [rod(p, (p[0], 3.1, p[2]), .07, 'paint', 0x3a2c22, 4) for p in A]; [rod((p[0], 4.7, p[2]), (p[0], 7.0, p[2]), .08, 'plaster', T, 4) for p in A]
    turn([(R + .1, 3.1), (R + .3, 3.3), (R + .1, 3.5)], n, 'plaster', T, cx, cz, cap=''); turn([(R + .05, 8.7), (R + .45, 8.95), (R + .45, 9.1)], n, 'plaster', T, cx, cz); turn([(R + .55, 9.08), (.03, 13.0)], n, 'tiles', 0xb0583a, cx, cz, cap='b', smooth=60); cyl(cx, cz, 12.8, 14.2, .03, 5, 'metal', BRASS); signbox(-5.4, -.4, 3.78, 4.42, w + .02, .08, 'wood', 0x33604f, BRASS)
    if lv(): roofstuff(-3, -2, H + .3); [cb(cx + math.sin(a) * (R + .12), 8.2, cz + math.cos(a) * (R + .12), .14, .2, .14, 'lamp', SOFT) for a in (0, .8, 1.6)]


@model('ol_grill')
def ol_grill():
    """14 m. A grill room: dark timber and stone, a fire behind glass, palms in boxes, a terrace on the roof with parasols."""
    [bx(a, b, 3.3, 3.38, -.98, -.92, 'lamp', 0xffb870, 'k') for a, b in ((-6.6, -1.2), (2.6, 6.6))]
    w, h = 7, 4.4; D = 0x34302c
    block(-w, w, -16, -1.0, 0, h, f=[gl(-3.9, 5.6, 3.1, .3, 4, frame=0x1c1c1c), gl(4.6, 4.2, 3.1, .3, 3, frame=0x1c1c1c), dict(x=.7, y=0, w=1.9, h=3.0, k='double', dc=0x8a5630, light=.5, frame=0x1c1c1c)], k=service(-w, w, 0, h), l=[gl(4, 4, 2.6, .6, 3, frame=0x1c1c1c)], r=[gl(-4, 4, 2.6, .6, 3, frame=0x1c1c1c)], kind='wood', col=D, tint=0, para=None)
    slab(-w - .3, w + .3, h, h + .34, -16.2, .9, 'wood', 0x4a3a2c, .03, 'b'); qd((-w - .3, h, -1), (w + .3, h, -1), (w + .3, h, .9), (-w - .3, h, .9), 'wood', 0xa06c3e); [cb(x, h - .03, .1, .18, .03, .18, 'lamp', SOFT, 't') for x in np.linspace(-6, 6, 7)] if lv() else None
    bx(1.9, 3.1 - .55, 0, 7.6, -1.8, -.55, 'stone', 0x8c8276, 'b')
    with at(2.0, 0, -.5): cladding(-.75, .55, 0, 7.6, 0, [0x9c9184, 0x857a6c, 0xa89c8a, 0x786e62], .3)
    if lv(): bx(-1.75, -.45, .3, 1.0, -.99, -.9, 'lamp', 0xff8a30, 'kb'); [column(x, .6, 0, h, .09, 0x1c1c1c, 'metal', True) for x in (-6.8, -2.2, 6.8)]
    y = h + .34; glassrail((-w, y, .6), (w, y, .6)); glassrail((w, y, .6), (w, y, -8)); glassrail((-w, y, -8), (-w, y, .6)); [parasol(x, z, y, 1.35, WHITE, tint=1, lit_=True) for x in (-5, -1.6, 4.6) for z in (-1.4,)]
    if lv() == 2: [(table(x, z, y, .42, 0x8a6242, square=True), chair(x - .75, z, PI / 2, y, 0x1c1c1c, 0xb8683a), chair(x + .75, z, -PI / 2, y, 0x1c1c1c, 0xb8683a)) for x in (-5, -1.6, 4.6) for z in (-1.4,)]
    lv() and (hedge(-6.6, 1.2, -8.6, -8.0, 1.0, y), roofstuff(-2, -13, y)); [boxes(a, b, .55, .5, 0x26241f, 0xffffff) for a, b in ((-6.4, -2.6), (3.2, 6.4))]
    signbox(-6.2, -1.2, 3.55, 4.25, -.2, .08, 'metal', 0x1c1c1c)


# ---------------------------------------------------------------- landmarks

@model('ol_inn', reach=1.6)
def ol_inn():
    """The riverside inn, 38 m: four floors of coral stucco around a set-back entrance, white verandas, a hipped roof of green tiles and a painted name."""
    F = 3.4; T = 0xf8f3e6; G = 0x4f7f6c; w = 19; C = 0xf0b89a
    def bay(x0, x1, z1, n):
        c = (x0 + x1) / 2; g = [dict(x=x, y=0, w=1.9, h=2.8, k='french', trim=T, rows=4, leaves=2, frame=T) for x in np.linspace(x0 - c + 1.9, x1 - c - 1.9, n)]
        block(x0, x1, -17, z1, 0, 4 * F + .4, f=g + [win(x, F * i + .5, 1.25, 2.3, 'french', trim=T, rows=4, frame=T, shutters=G) for i in (1, 2, 3) for x in np.linspace(x0 - c + 1.9, x1 - c - 1.9, n)], k=[win(x, F * i + 1, 1.2, 1.6, trim=T) for i in range(4) for x in np.linspace(x0 - c + 1.9, x1 - c - 1.9, n)], l=[win(x, F * i + 1, 1.2, 1.6, trim=T) for i in range(4) for x in (-5, -1.5, 2, 5.5) if abs(x) < (z1 + 17) / 2 - 1], r=[win(x, F * i + 1, 1.2, 1.6, trim=T) for i in range(4) for x in (-5, -1.5, 2, 5.5) if abs(x) < (z1 + 17) / 2 - 1], kind='plaster', col=C, tint=0, para=None)
        [balcony(x - .95, x + .95, F * i + .5, .6, T, corbels=2 if lv() == 2 else 0, scroll=False) for i in (1, 2, 3) for x in np.linspace(c + x0 - c + 1.9, c + x1 - c - 1.9, n)] if lv() else [bx(x0 + .6, x1 - .6, F * i + .5, F * i + 1.4, z1, z1 + .1, 'metal', IRON, 'kb') for i in (1, 2, 3)]
        slab(x0 - .1, x1 + .1, F - .15, F + .12, z1 - .2, z1 + .15, 'plaster', T, .02); slab(x0 - .1, x1 + .1, 4 * F + .1, 4 * F + .5, z1 - .2, z1 + .25, 'plaster', T, .02)
    with at(0, 0, 0): bay(-w, -8, 0, 3)
    bay(8, w, 0, 3)
    block(-8, 8, -17, -3.4, 0, 4 * F + .4, f=[win(x, F * i + .5, 1.4, 2.4, 'french', trim=T, rows=4, frame=T) for i in (1, 2, 3) for x in (-6, -3, 0, 3, 6)] + [dict(x=x, y=0, w=2.2, h=3.0, k='french', leaves=2, rows=4, frame=0x5a3c28, light=.5, seed=.13 + x * .07) for x in (-6.1, -3.05, 0, 3.05, 6.1)], k=[win(x, F * i + 1, 1.2, 1.6, trim=T) for i in range(4) for x in (-6, -2, 2, 6)], kind='plaster', col=C, tint=0, para=None)
    for i in range(4):  # the verandas between the wings
        y = F * i; X = np.linspace(-7.7, 7.7, 6 if lv() else 3); i and slab(-8, 8, y - .15, y + .12, -3.4, 0, 'plaster', T, .02); [column(x, -.25, y + .12 if i else 0, y + F - .15, .17 if i == 0 else .11, T) for x in X]; i and railing((-8, y + .12, -.2), (8, y + .12, -.2), .95, T, .18, 'wood', thin=.018)
        lv() and [cb(x, y + F - .5, -1.7, .24, .32, .24, 'lamp', 0xffdca0) for x in (-4.6, 0, 4.6)]
    slab(-8.2, 8.2, 4 * F - .15, 4 * F + .5, -3.4, .15, 'plaster', T, .03); hip(-w, w, -17, 0, 4 * F + .45, 3.6, .8, G, fascia=T)
    # cupola
    with at(0, 4 * F + 3.2, -8.5): block(-2, 2, -2, 2, 0, 2.6, f=[win(0, .5, 2.6, 1.7, 'grid', n=(6, 4), trim=T)], k=[win(0, .5, 2.6, 1.7, 'grid', n=(6, 4), trim=T)], l=[win(0, .5, 2.6, 1.7, 'grid', n=(6, 4), trim=T)], r=[win(0, .5, 2.6, 1.7, 'grid', n=(6, 4), trim=T)], col=T, tint=0, para=None); hip(-2, 2, -2, 2, 2.6, 1.6, .5, G, fascia=T); cyl(0, 0, 4.0, 6.4, .04, 5, 'metal', BRASS); lv() == 2 and qd((0, 5.4, 0), (1.6, 5.35, 0), (1.6, 6.2, 0), (0, 6.3, 0), 'fabric', 0x2f6f8a, both=True, sway=.4)
    # porch over the drive, the name on it
    [bx(a, b, 2.9, 2.98, -3.32, -3.24, 'lamp', 0xffd9a0, 'k') for a, b in ((-6.8, -1.5), (1.5, 6.8))]; slab(-4.4, 4.4, 3.5, 3.85, 0, 5.2, 'plaster', T, .03); [column(x, z, 0, 3.5, .2, T) for x in (-4, 4) for z in (4.8, 1.2)]; words('RIVERMERE INN', .85, 'sign', 0xffe6b0, 0, 3.92, 5.14, .1, space=1.05) if lv() else bx(-3.4, 3.4, 3.95, 4.7, 5.14, 5.22, 'sign', 0xffe6b0)
    if lv(): bulbs_row(-4.3, 4.3, 3.46, 5.18, .35); bx(-19.4, 19.4, -.3, .1, -17.4, .5, 'stone', 0xc9a386, 'b'); [cb(x, 3.44, 2.8, .3, .06, .3, 'lamp', SOFT, 't') for x in (-2.4, 0, 2.4)]; ac(-12, 4 * F + .5 + 2, -8.5) if False else None
    if lv() == 2: [lantern(x, 2.4, 0, s=1.3) for x in (-17.3, -13.5, -9.8, 9.8, 13.5, 17.3)]; [pot(x, 5.6, 0, .36, .7, T, tall=1.4, bloom=0xf0a0b8) for x in (-4.6, 4.6)]


@model('ol_church', reach=1.6)
def ol_church():
    """A small mission church of white stucco: a scrolled gable, a rose window, a bell tower of 24 m."""
    T, W2 = 0xf0dfba, 0xfaf6ec; w = 6.5; H = 8.5
    P = [(-w, 0), (w, 0), (w, H), (w - .5, H + .5), (w - 1.6, H + .9), (w - 2.2, H + 2.4), (2.0, H + 3.2), (1.5, H + 4.4), (0, H + 5.2), (-1.5, H + 4.4), (-2.0, H + 3.2), (-w + 2.2, H + 2.4), (-w + 1.6, H + .9), (-w + .5, H + .5), (-w, H)]
    poly(P, -.8, 0, 'plaster', W2, back=True); lv() and pipe([(x, y, -.2) for x, y in P[2:]], .22, 'plaster', T, 5)
    block(-w + .3, w - .3, -26, -.8, 0, 7.6, l=[win(x, 2.2, 1.3, 3.6, 'grid', trim=T, n=(3, 6)) for x in (-9, -4, 1, 6)], r=[win(x, 2.2, 1.3, 3.6, 'grid', trim=T, n=(3, 6)) for x in (-9, -4, 1, 6)], k=[win(0, 3, 1.6, 3, 'grid', trim=T)], col=W2, tint=0, para=None, skip='f'); gable(-w + .3, w - .3, -26, -.6, 7.6, 3.2, .4, CLAY, wall=('plaster', W2), along='z', fascia=0x6a4a34)
    # porch
    n = 14 if lv() == 2 else 7; arch = lambda r, y0, sp: [(r, y0)] + [(math.cos(a) * r, sp + math.sin(a) * r) for a in np.linspace(0, PI, n)] + [(-r, y0)]
    for r, z, c, kind in ((1.9, .16, T, 'plaster'), (1.55, .22, 0x6a4028, 'wood')): A = arch(r, 0, 3.0); face(kind, c, [(x, y, z) for x, y in A], [tuple(range(len(A)))])
    if lv() == 2: [bx(x - .03, x + .03, .1, 4.3, .22, .26, 'wood', 0x4a2a1a) for x in (-.8, 0, .8)]; [lantern(s * 2.5, 2.7, .1, s=1.6) for s in (-1, 1)]
    A = [(math.cos(a) * 1.25, 8.0 + math.sin(a) * 1.25) for a in np.linspace(0, TAU, 2 * n)[:-1]]; face('room', 0x10181c, [(x, y, .06) for x, y in A], [tuple(range(len(A)))], [((x + 1.25) / 2.5, (y - 6.75) / 2.5) for x, y in A], seed=.35); pipe([(x, y, .08) for x, y in A], .14, 'plaster', T, 5, closed=True); lv() and [rod((math.cos(a) * .3, 8 + math.sin(a) * .3, .1), (math.cos(a) * 1.2, 8 + math.sin(a) * 1.2, .1), .05, 'plaster', T, 4) for a in np.linspace(0, TAU, 9)[:-1]]
    # tower
    with at(w + 2.6, 0, -2.8):
        block(-2.4, 2.4, -2.4, 2.4, 0, 15.5, f=[win(0, 8, 1.0, 2.2, 'grid', trim=T, n=(2, 4)), win(0, 3, 1.0, 2.2, 'grid', trim=T, n=(2, 4))], r=[win(0, 8, 1.0, 2.2, 'grid', trim=T, n=(2, 4))], k=[win(0, 8, 1.0, 2.2, 'grid', trim=T, n=(2, 4))], col=W2, tint=0, para=None)
        [slab(-2.4 - e, 2.4 + e, y, y + .35, -2.4 - e, 2.4 + e, 'plaster', T, .03) for y, e in ((6.6, .1), (15.4, .3), (19.9, .3))]
        for ry in (0, PI / 2, PI, -PI / 2):
            with at(0, 0, 0, ry): arches(-2.3, 2.3, 1, 18.0, 1.0, 19.9, .45, 2.2, 'plaster', W2, z=2.3, y0=15.7, trim=T)
        ball(0, 17.2, 0, .8, 'metal', 0x9a7a40, 10, 6, (1, 1.1, 1)); lv() and cb(0, 18.6, 0, 1.0, .15, 1.0, 'lamp', 0xffd9a0); m = 12 if lv() == 2 else 8
        turn([(2.2, 20.25), (2.2, 21.0), (2.05, 21.0), (1.9, 21.9), (1.3, 22.8), (.5, 23.4), (.3, 24.2), (.02, 24.6)], m, 'tiles', [T, T, 0x4a7f8a, 0x4a7f8a, 0x4a7f8a, 0x4a7f8a, T, T], smooth=60); bx(-.05, .05, 24.5, 26.2, -.05, .05, 'metal', BRASS); bx(-.45, .45, 25.4, 25.5, -.05, .05, 'metal', BRASS)
    for i in range(4): bx(-3.4 + i * .25, 3.4 - i * .25, 0, .16 * (i + 1), 0, 1.9 - i * .4, 'stone', 0xd8ccb4, 'kb')


@model('ol_clock')
def ol_clock():
    """A street clock with four faces, for the little square."""
    G = 0x1f3f38; n = 10 if lv() == 2 else 5; turn([(.42, 0), (.42, .3), (.26, .45), (.24, 1.1), (.3, 1.2), (.1, 1.4), (.08, 3.6), (.16, 3.75)], n, 'metal', G); cb(0, 3.7, 0, .95, 1.05, .95, 'metal', G); turn([(.72, 4.75), (.5, 5.0), (.05, 5.5)], 4, 'metal', G, a0=PI / 4)
    for ry in (0, PI / 2, PI, -PI / 2):
        with at(0, 4.22, 0, ry):
            V = ring(n * 2, .4, 0); face('sign', 0xfff0cc, [(x, -z, .49) for x, y, z in V], [tuple(range(n * 2))]) if False else face('sign', 0xfff0cc, [(math.cos(a) * .4, math.sin(a) * .4, .49) for a in np.linspace(0, TAU, 2 * n + 1)[:-1]], [tuple(range(2 * n))])
            if lv(): bx(-.02, .02, 0, .3, .5, .505, 'paint', 0x14161a, 'k'); bx(0, .22, -.02, .02, .5, .505, 'paint', 0x14161a, 'k')


@model('ol_fountain')
def ol_fountain():
    """A round basin with two bowls, 7 m across."""
    n = 24 if lv() == 2 else 10 if lv() else 6; S = 0xe8dcc4
    turn([(3.5, 0), (3.5, .5), (3.6, .55), (3.6, .65), (3.1, .65), (3.1, .4)], n, 'stone', S, cap=''); cyl(0, 0, .4, .48, 3.12, n, 'pool', 0x58bcc8); turn([(.5, .4), (.35, 1.3), (1.5, 1.7), (1.55, 1.8), (.3, 1.75), (.22, 2.5), (.8, 2.75), (.82, 2.85), (.12, 2.8), (.16, 3.2), (.03, 3.6)], n, 'stone', S)
    if lv(): turn([(1.5, 1.79), (1.72, 1.2), (1.85, .5)], n, 'pool', 0x4f8f9c, cap=''); turn([(.78, 2.84), (.95, 2.4), (1.05, 1.8)], n, 'pool', 0x4f8f9c, cap=''); [cb(math.cos(a) * 2.5, .46, math.sin(a) * 2.5, .2, .06, .2, 'lamp', 0xfff0d0) for a in np.linspace(0, TAU, 7)[:-1]]


# ---------------------------------------------------------------- the streets behind

@model('apt_garden')
def apt_garden():
    """20 m. Three storeys of flats round a planted stair, white galleries, tiled eaves."""
    F = 3.1; T = 0xf8f4ea; w = 10
    block(-w, w, -12, 0, 0, 3 * F, f=[win(x, F * i + .85, 1.7, 1.45, 'slide', trim=T, hood=1, hoodc=T) for i in range(3) for x in (-8, -5.4, 5.4, 8)], k=[win(x, F * i + .95, 1.3, 1.3, 'slide') for i in range(3) for x in (-8, -4, 0, 4, 8)], l=[win(x, F * i + .95, 1.2, 1.3, 'slide') for i in range(3) for x in (-3, 3)], r=[win(x, F * i + .95, 1.2, 1.3, 'slide') for i in range(3) for x in (-3, 3)], para=None); hip(-w, w, -12, 0, 3 * F, 1.8, .7, CLAY, fascia=T)
    for i in range(3):
        y = F * i; slab(-3.4, 3.4, y - .1, y + .1, 0, 1.9, 'plaster', T, .02); [column(x, 1.75, y + .1, y + F - .1, .1, T, 'plaster', True) for x in (-3.2, 3.2)]; railing((-3.3, y + .1, 1.8), (3.3, y + .1, 1.8), .95, 0x3a4a48, .16) if i else None; [qd((x - .5, y + .1, .03), (x + .5, y + .1, .03), (x + .5, y + 2.2, .03), (x - .5, y + 2.2, .03), 'wood', c) for x, c in ((-1.9, 0x2f6a72), (1.9, 0x2f6a72))]; lv() and cb(0, y + F - .4, .9, .22, .24, .22, 'lamp', 0xffdca0)
    slab(-3.7, 3.7, 3 * F - .1, 3 * F + .12, 0, 2.2, 'plaster', T, .02)
    if lv() == 2: ac(-9.2, 0, -12.8); ac(7, 0, -12.8); [greens(x, F * i + .1, 1.6, 1.4, .4, 0xe0508a) for x, i in ((-2, 1), (1.6, 2))]


@model('apt_deco')
def apt_deco():
    """16 m. Three storeys, rounded corners, bands of windows, a glass-brick stair."""
    F = 3.1; w = 8; T = 0xf8f4ea
    block(-w, w, -12, 0, 0, 3 * F, f=[win(s * 5, F * i + .8, 4.2, 1.5, 'slide', n=(4, 1), bays=(2, 1)) for i in range(3) for s in (-1, 1)] + [dict(x=0, y=0, w=1.8, h=2.5, k='glassdoor', frame=T)], k=[win(x, F * i + .95, 1.3, 1.3, 'slide') for i in range(3) for x in (-6, -2, 2, 6)], l=[win(x, F * i + .9, 1.6, 1.4, 'slide') for i in range(3) for x in (-3, 3)], r=[win(x, F * i + .9, 1.6, 1.4, 'slide') for i in range(3) for x in (-3, 3)], para=.7, cope=T)
    [slab(s * 5 - 2.6, s * 5 + 2.6, F * i + 2.45, F * i + 2.6, 0, .6, 'plaster', T, .02) for i in range(3) for s in (-1, 1)]; bx(-1.3, 1.3, 2.9, 3 * F + 1.6, 0, .35, 'plaster', T, 'k'); bx(-.7, .7, 3.3, 3 * F + .4, .35, .4, 'lamp' if False else 'room', 0x10181c, 'ktblr'); slab(-1.8, 1.8, 2.65, 2.85, 0, 1.5, 'plaster', T, .03)
    if lv(): [bx(-w, w, F * i - .22, F * i - .12, 0, .05, 'paint', 0x58a0a4, 'k') for i in (1, 2, 3)]; roofstuff(-3, -7, 3 * F); [bx(-.7, .7, y, y + .06, .4, .42, 'plaster', T, 'k') for y in np.arange(3.6, 9.6, .45 if lv() == 2 else 1.4)]


@model('apt_town')
def apt_town():
    """21 m. Three town houses in a row, each its own colour of white, stoops, garages behind."""
    F = 3.3
    for i, (c, g) in enumerate(((0xf6f0e2, 0), (0xe9d8c0, 1), (0xdfe6e2, 0))):
        x0 = -10.5 + 7 * i; z = -.0 if i != 1 else .8; T = 0xfaf7f0; c0 = x0 + 3.5
        block(x0, x0 + 7, -12, z, 0, 3 * F, f=[dict(x=-1.9, y=.9, w=1.2, h=2.4, k='door', dc=(0x7a2f2a, 0x24424a, 0x2f5a3c)[i], light=.4, trim=T), win(1.4, 1.2, 2.2, 1.8, 'grid', trim=T, n=(4, 3))] + [win(x, F * j + .5, 1.3, 2.1, 'french' if j == 1 else 'grid', trim=T, rows=4) for j in (1, 2) for x in (-1.7, 1.7)], k=[dict(x=0, y=0, w=4.8, h=2.4, k='garage', dc=T)] + [win(x, F * j + .9, 1.2, 1.4, trim=T) for j in (1, 2) for x in (-1.7, 1.7)], l=[win(0, F * j + .9, 1.2, 1.4, trim=T) for j in (1, 2)] if i == 0 else [], r=[win(0, F * j + .9, 1.2, 1.4, trim=T) for j in (1, 2)] if i == 2 else [], col=c, tint=0, para=.6, cope=T)
        cornice(x0, x0 + 7, 3 * F, .55, .35, T, False, z); [bx(c0 - 2.7, c0 - 1.1, 0, .9 - .22 * k, z + .9 + .3 * k - .3, z + .9 + .3 * (k + 1), 'stone', 0xd8ccb4, 'kb') for k in range(4)]; bx(c0 - 2.7, c0 - 1.1, 0, .9, z, z + .9, 'stone', 0xd8ccb4, 'kb'); lv() and (balcony(c0 - 2.6, c0 + 2.6, F + .5, .7, T, scroll=False), cb(c0 - 1.9, 3.5, z + .3, .2, .3, .2, 'lamp', 0xffdca0))


@model('bung_porch')
def bung_porch():
    """11 m. An old wooden bungalow: a wide gable over a porch on stone piers."""
    w = 5.5; P = 0xf8f5ee
    block(-w, w, -11, 0, .5, 3.7, f=[win(-3.2, .7, 1.9, 1.5, 'sash', trim=P), dict(x=0, y=0, w=1.05, h=2.2, k='door', dc=0x8a3a2a, trim=P), win(3.2, .7, 1.9, 1.5, 'sash', trim=P)], l=[win(-2.5, .8, 1.1, 1.4, trim=P), win(2, .8, 1.1, 1.4, trim=P)], r=[win(-2.5, .8, 1.1, 1.4, trim=P), win(2, .8, 1.1, 1.4, trim=P)], k=[win(-2, .8, 1.1, 1.4, trim=P), dict(x=1.5, y=0, w=1, h=2.1, k='door', dc=0xe8e2d4)], kind='wood', para=None); bx(-w, w, 0, .5, -11, 0, 'stone', 0x9c9284, 'tb')
    slab(-w, w, .3, .5, 0, 2.8, 'wood', 0xb0a690, .02); bx(-w, w, 0, .3, 2.6, 2.75, 'stone', 0x9c9284, 'kb'); [(bx(x - .28, x + .28, 0, 1.4, 2.25, 2.8, 'stone', 0x9c9284, 'b'), bx(x - .15, x + .15, 1.4, 3.6, 2.38, 2.68, 'wood', P, 'b')) for x in (-w + .3, -1.4, 1.4, w - .3)]; [railing((a, .5, 2.55), (b, .5, 2.55), .8, P, .16, 'wood', thin=.016) for a, b in ((-w + .6, -1.7), (1.7, w - .6))]
    gable(-w, w, -11, 2.9, 3.7, 2.7, .5, 0x7a7f7c, kind='metal', fascia=P, wall=('wood', WHITE), along='z', wt=1); [bx(-1.1, 1.1, 0, .5 - .16 * i, 2.8 + .3 * i - .0, 3.1 + .3 * i, 'stone', 0xb8ae9c, 'kb') for i in range(3)]
    with at(0, 4.4, 2.88): lv() and bars(-.7, .7, 0, 1.0, .0, .06, 3, 1, .06, 'wood', P, .1); lv() and pane(-.65, .65, .05, .95, .02, (1, 1), .3)
    if lv(): cb(0, 3.2, 1.4, .22, .22, .22, 'lamp', 0xffdca0)
    if lv() == 2: [chair(x, 1.3, r, .5, P, 0x2f5a6a, 'wood', True) for x, r in ((-3.6, .2), (3.2, -.2), (4.2, -.3))]; ac(4, 0, -11.8, .9, .8, .9)


@model('bung_stucco')
def bung_stucco():
    """12 m. A stucco cottage from the twenties: an arched porch, a stepped parapet, tiles over the door."""
    w = 6; T = 0xf6eeda
    block(-w, w, -11, 0, 0, 3.6, f=[win(-3.6, .8, 2.0, 1.6, 'grid', trim=T, n=(4, 3), hood=0), win(3.8, .8, 1.5, 1.6, 'grid', trim=T, n=(3, 3))], l=[win(-2, .8, 1.2, 1.5, trim=T), win(2, .8, 1.2, 1.5, trim=T)], r=[win(-2, .8, 1.2, 1.5, trim=T), win(2, .8, 1.2, 1.5, trim=T)], k=[win(-3, .8, 1.2, 1.5), dict(x=1, y=0, w=1, h=2.1, k='door', dc=0xe8e2d4)], para=.6, cope=T)
    bx(-1.8, 1.8, 4.1, 4.75, -.3, .02, 'plaster', WHITE, 'b', tint=1); arches(-1.0, 2.2, 1, 1.7, .9, 3.0, 1.6, .7, 'plaster', WHITE, z=1.6, tint=1); tiles((-1.2, 2.95, 1.85), (2.4, 2.95, 1.85), (2.4, 3.7, 0), (-1.2, 3.7, 0), CLAY); qd((.1, 0, .03), (1.1, 0, .03), (1.1, 2.1, .03), (.1, 2.1, .03), 'wood', 0x6a3a24); bx(-1.2, 2.4, -.2, .12, 0, 2.0, 'stone', 0xb9795a, 'kb')
    if lv(): awning(-4.8, -2.4, 2.75, .8, .55, 0xf8f2e4, 0x3a6a5a, .26, 0, 0, .14); cb(.6, 2.45, .8, .2, .22, .2, 'lamp', 0xffdca0); [vent(x, 4.15, -.1, .15, .12) for x in ()]; bx(-4.6, -3.6, 3.6, 5.4, -7, -6.2, 'plaster', WHITE, 'b', tint=1); roofstuff(1, -6, 3.6)
