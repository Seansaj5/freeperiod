"""Everything on the water: docks and lifts along the sea walls, eleven boats, the drawbridge's towers and what stands in the channel.
Boats float with the sea at y = 0, bow to +z. Docks stand on the sea wall's face at z = 0 and reach out over the water along +z."""
from city_olas_kit import *

PILE, GREY = 0x8f7a60, 0xb39a7a
NAVY, IVORY, SEAFOAM = 0x16284a, 0xf6f3ea, 0x7fb8ac


def pile(x, z, top, r=.15, bot=-2.6, col=PILE, cap=0xf2f0ea):
    n = {2: 8, 1: 5, 0: 3}[lv()]; cyl(x, z, bot, top, r, n, 'wood', col, cap='' if cap else 't')
    if cap and lv(): cyl(x, z, top - .04, top + .2, r * 1.12, n, 'paint', cap, .02)


def planks(x0, x1, z0, z1, y, along='x', col=GREY):
    bx(x0, x1, y - .1, y, z0, z1, 'deck', col, '' if lv() else 'b'); 
    if lv() == 2: [bx(x0, x1, y - .32, y - .1, z - .06, z + .06, 'wood', shade(col, .7), 't') for z in (z0 + .1, z1 - .1)]


def pedestal(x, z, y): cb(x, y, z, .16, .85, .16, 'paint', 0xf2f0ea, 'b'); cb(x, y + .85, z, .18, .14, .18, 'lamp', 0xffe0ae, 'b')


def cleat(x, z, y): lv() == 2 and (bx(x - .13, x + .13, y + .05, y + .09, z - .02, z + .02, 'metal', 0x8c9092, ''), bx(x - .04, x + .04, y, y + .05, z - .02, z + .02, 'metal', 0x8c9092, 'b'))


@model('dock_a')
def dock_a():
    """A wooden dock along the wall, 18 m, with lights, lockers and mooring piles outside the boat."""
    planks(-9, 9, .15, 2.5, 1.15); [pile(x, 2.6, 1.6) for x in (np.linspace(-8.8, 8.8, 5) if lv() else (-8.8, 0, 8.8))]; [pile(x, .3, 1.1, cap=None) for x in np.linspace(-8.8, 8.8, 5)] if lv() else None
    bx(-1.1, 1.1, 1.15, 1.55, .1, .75, 'wood', shade(GREY, .9), 'kb'); [pedestal(x, .45, 1.15) for x in (-6, 6)]
    if lv(): cb(3.4, 1.15, .55, 1.5, .62, .62, 'paint', 0xf4f2ec, 'b'); [cb(x, 1.15, .4, .5, .5, .4, 'paint', c, 'b') for x, c in ((-3.2, 0x3f6f9a), (-3.8, 0xe8e4da))]
    if lv() == 2: [cleat(x, 2.3, 1.15) for x in (-7, -3.5, 3.5, 7)]; [bx(x - .03, x + .03, 0, 1.1, 2.72, 2.8, 'rubber', 0x24262a) for x in (-6.6, -2.2, 2.2, 6.6)]; pipe([(4.4 + math.cos(a) * .2 * (1 - i * .004), 1.17 + .01 * (i // 12), .9 + math.sin(a) * .2 * (1 - i * .004)) for i, a in enumerate(np.linspace(0, TAU * 3, 36))], .018, 'fabric', 0xf0ead8, 3)


@model('dock_b')
def dock_b():
    """A finger dock with a thatched shelter and a swimming ladder at its end."""
    planks(-1, 1, .1, 7, 1.2); planks(-3, 3, 7, 11, 1.2); [pile(s * 1.05, z, 1.6 if z > 1 else 1.15) for s in (-1, 1) for z in (1.4, 4.6)]; [pile(s * 3.05, z, 1.7) for s in (-1, 1) for z in (7.2, 10.8)]
    [rod((x, 1.2, z), (x, 3.7, z), .07, 'wood', PILE, 6 if lv() == 2 else 3) for x in (-2, 2) for z in (7.7, 10.3)]; n = 12 if lv() == 2 else 6
    for r, y in ((3.0, 3.6), (2.0, 4.25)) if lv() == 2 else ((3.0, 3.6),): turn([(r, y - .3), (r * .93, y), (.04, 5.6)], n, 'fabric', [0x7f683f, 0xb39860, 0xa88c56], 0, 9, cap='b', sq=(1, .82))
    if lv(): cb(0, 1.2, 9, 1.6, .5, .5, 'wood', TEAK, 'b'); [cb(x, 1.2, 9, .45, .45, .45, 'wood', TEAK, 'b') for x in (-1.4, 1.4)]; cb(0, 3.2, 9, .25, .3, .25, 'lamp', 0xffc880); [pedestal(s * .8, 3.2, 1.2) for s in (-1, 1)]
    if lv() == 2: [rod((x, -.8, 11.05), (x, 2.1, 11.05), .025, 'chrome', 0xd4d7d8, 5) for x in (1.2, 1.7)]; [rod((1.2, y, 11.05), (1.7, y, 11.05), .02, 'chrome', 0xd4d7d8, 4) for y in (-.4, 0, .4, .8)]


@model('lift')
def lift():
    """A boat lift: four piles, two beams with their motors and a cradle at 1.35 m for a boat along x."""
    for x in (-3.0, 3.0): [pile(x, z, 3.3, .17) for z in (.9, 5.1)]; bx(x - .14, x + .14, 3.3, 3.56, .5, 5.5, 'metal', 0xc8cccd); bx(x - .12, x + .12, .95, 1.2, .8, 5.2, 'metal', 0xb8bcbd)
    if lv(): [cb(x, 3.56, z, .42, .3, .42, 'paint', 0xe8e8e4, 'b') for x in (-3, 3) for z in (.9, 5.1)]; [bx(-3.4, 3.4, 1.2, 1.38, z - .12, z + .12, 'wood', 0x9a8264) for z in (2.3, 3.7)]
    if lv() == 2: [rod((x, 1.2, z), (x, 3.4, z), .012, 'metal', 0x6c7072, 3) for x in (-3, 3) for z in (1.4, 4.6)]


@model('pontoon')
def pontoon():
    """A narrow floating finger between two yachts, 13 m out from the wall."""
    bx(-.45, .45, -.15, .42, .1, 13, 'concrete', 0xc4bcae, ''); bx(-.45, .45, .42, .47, .1, 13, 'deck', GREY, 'b'); [pile(0, z, 1.9, .14) for z in (6.5, 13.1)]; [pedestal(0, z, .47) for z in (3, 9.6)]
    lv() == 2 and [cleat(x, z, .47) for x in (-.32, .32) for z in (2, 5, 8.5, 11.8)]


@model('dolphins')
def dolphins():
    """Three mooring piles bound together."""
    for i in range(3): a = i * TAU / 3; rod((math.cos(a) * .55, -2.6, math.sin(a) * .55), (math.cos(a) * .16, 2.7, math.sin(a) * .16), .17, 'wood', PILE, 7 if lv() == 2 else 4, cap=True)
    lv() and turn([(.42, 2.1), (.4, 2.4)], 9, 'metal', 0x4a4c4e, cap='')


# ---------------------------------------------------------------- boats

def seat(x, z, y, w=.55, col=0xf4f1ea, back=True, d=.5): cb(x, y, z, w, .42, d, 'fabric', col, 'b'); back and cb(x, y + .42, z - d * .42, w, .42, .12, 'fabric', shade(col, .97), 'b')


def screen(x0, x1, y0, y1, z, rake=.35, col=0x2a3a44): qd((x0, y0, z), (x1, y0, z), (x1 - .08, y1, z - rake), (x0 + .08, y1, z - rake), 'glass', col, both=True)


@model('bo_console')
def bo_console():
    """An open fishing boat, 10 m: console under a hard top, three big outboards."""
    hull(9.8, 3.0, 1.0, 1.55, IVORY, tint=1, dk=0xe9e4d8, inset=.45, stripe=0x24364a); y = .56
    cb(0, y, -.3, 1.05, 1.15, 1.3, 'paint', 0xf8f6f0, 'b'); screen(-.55, .55, y + 1.15, y + 1.75, .3, .25); cb(0, y, -1.7, 1.3, .95, .6, 'fabric', 0xf0ece2, 'b')
    if lv(): seat(0, .75, y, .95); [cb(s * .75, y, 2.6, .5, .45, 1.9, 'fabric', 0xf0ece2, 'b') for s in (-1, 1)]
    for sx in (-.72, .72): [rod((sx, y, z), (sx * .92, 2.95, z - .1), .035, 'chrome', 0xd8dadb, 5 if lv() == 2 else 3) for z in (-1.4, .4)] if lv() else None
    slab(-1.15, 1.15, 2.95, 3.06, -2.0, 1.0, 'paint', 0xf6f4ee, .03)
    for x in (-.75, 0, .75): outboard(x, -5.0, .75, 0xf4f4f0)
    if lv() == 2:
        for i in range(5): rod((-.8 + i * .4, 3.05, -2.0), (-.9 + i * .45, 4.5, -2.7), .014, 'metal', 0x2a2c2e, 3)
        rails([(-.95, 1.5, 3.1), (-.5, 1.62, 4.3), (0, 1.66, 4.75), (.5, 1.62, 4.3), (.95, 1.5, 3.1)], 0, .28); cyl(0, -.6, 3.06, 3.3, .28, 12, 'paint', 0xf8f6f0); bx(-.4, .4, y + .7, y + 1.05, -.98, -.95, 'glass', 0x10161a, 'k')


@model('bo_day')
def bo_day():
    """A bow rider with a canvas top, 7.5 m."""
    hull(7.4, 2.6, .9, 1.15, IVORY, tint=1, dk=0xd8c8a8, inset=.4); y = .5; screen(-1.0, 1.0, 1.1, 1.62, .9, .4)
    if lv(): [seat(s * .6, -.3, y) for s in (-1, 1)]; cb(0, y, -2.5, 2.0, .45, .8, 'fabric', 0xf2e9d8, 'b'); [cb(s * .62, y, 2.0, .45, .42, 1.5, 'fabric', 0xf2e9d8, 'b') for s in (-1, 1)]; cb(.6, y, .45, .8, .6, .5, 'paint', 0xf4f2ec, 'b')
    P = [(-1.05, 2.25, -2.2), (-1.05, 2.45, -1), (-1.05, 2.3, .2)]
    for (a, b, c), (d, e, f) in zip(P, P[1:]): qd((a, b, f), (-a, b, f), (-a, e, c), (a, e, c), 'fabric', 0x2f4f7a, both=True) if False else qd((d, e, f), (-d, e, f), (-a, b, c), (a, b, c), 'fabric', 0x274a78, both=True)
    if lv(): [rod((s * 1.1, .95, -1), (s * 1.05, 2.4, z), .018, 'chrome', 0xd4d7d8, 4) for s in (-1, 1) for z in (-2.1, -1, .1)]
    outboard(0, -3.8, .7, 0x2a2c30)


@model('bo_picnic')
def bo_picnic():
    """A downeast day boat: dark hull, varnished wood, a white cabin open at the back."""
    hull(12, 3.7, 1.15, 1.9, NAVY, stripe=0xd8b060, boot=0x7a2a26, tint=0, dk=TEAK, inset=.3); y = .95
    P = outline(-1.6, 2.9, 1.4, 1.15, .7); tier(P, 1.3, 3.05, (2.0, 2.8), rake=.7, back=0, lean=.9, bay=1.3, over=.15, roof=.1)
    tier(outline(2.4, 4.6, 1.05, .5, .5), 1.35, 1.95, None, rake=.6, roof=.03, over=0); slab(-1.42, 1.42, 3.05, 3.14, -3.4, -1.4, 'paint', 0xf6f4ee)
    if lv(): [rod((s * 1.35, 1.1, -3.3), (s * 1.3, 3.05, -3.3), .035, 'wood', 0x8a4a24, 5) for s in (-1, 1)]; cb(0, .85, -4.6, 2.6, .5, .7, 'fabric', 0xe8dcc4, 'b'); cb(0, 1.35, -4.95, 2.6, .35, .16, 'fabric', 0xe8dcc4, 'b')
    if lv() == 2: rails([(-1.5, 1.5, 2.2), (-1.0, 1.75, 4.2), (-.3, 1.88, 5.6), (0, 1.9, 5.8), (.3, 1.88, 5.6), (1.0, 1.75, 4.2), (1.5, 1.5, 2.2)], 0, .5); bx(-1.5, 1.5, 1.14, 1.2, -6.0, -5.9, 'wood', 0x8a4a24); rod((0, 1.2, -5.9), (0, 2.4, -6.3), .015, 'wood', 0xe8e0d0, 4); qd((0, 1.8, -6.12), (0, 1.78, -6.85), (0, 2.28, -7.0), (0, 2.35, -6.3), 'fabric', 0x2f4a9a, both=True, sway=.3)


@model('bo_sport')
def bo_sport():
    """A sport fisherman, 19 m: high flared bow, tuna tower, outriggers folded back."""
    hull(19, 5.6, 1.5, 3.1, IVORY, tint=1, dk=TEAK, flare=.7, inset=.25); P = outline(-3.4, 5.4, 2.35, 1.7, 1.8)
    tier(P, 1.7, 3.95, (2.65, 3.5), rake=2.4, back=0, lean=.92, bay=1.8, over=.25); tier(outline(4.4, 7.6, 1.9, .9, 1.2), 1.95, 2.75, None, rake=1.4, roof=.04, over=0)
    tier(outline(-2.6, 2.2, 1.9, 1.5, .9), 4.05, 4.95, None, rake=.5, roof=0); lv() and screen(-1.4, 1.4, 4.95, 5.45, 1.8, .3)
    for s in (-1, 1): [rod((s * 1.8, 4.9, z), (s * 1.35, 7.0, z * .7 - .1), .045, 'chrome', 0xdfe2e3, 5 if lv() == 2 else 3) for z in (-2.3, 1.2)]
    slab(-1.7, 1.7, 7.0, 7.1, -2.3, 1.4, 'paint', 0xf4f2ec)
    if lv():
        for s in (-1, 1): [rod((s * 1.3, 7.1, z), (s * .6, 9.6, z * .5), .035, 'chrome', 0xdfe2e3, 4) for z in (-1.8, .9)]; rod((s * 2.0, 3.4, 1.4), (s * 2.9, 11.0, -6.6), .025, 'chrome', 0xdfe2e3, 4)
        slab(-.75, .75, 9.6, 9.68, -1.1, .7, 'paint', 0xf4f2ec); cb(0, 1.25, -5.2, .7, .8, .7, 'fabric', 0xf0ece2, 'b'); cb(-1.2, 1.25, -3.8, 1.6, .9, .7, 'paint', 0xf4f2ec, 'b'); seat(0, -.4, 4.9, 1.4)
    if lv() == 2: rails([(-2.2, 2.35, 4.6), (-1.5, 2.75, 7.0), (-.6, 3.0, 8.9), (0, 3.08, 9.3), (.6, 3.0, 8.9), (1.5, 2.75, 7.0), (2.2, 2.35, 4.6)], 0, .7); cyl(0, -.5, 9.68, 9.95, .3, 10, 'paint', 0xf8f6f0); words('REEL PATIENCE', .3, 'paint', 0x24364a, 0, 1.05, 9.52, .01, ry=0) if False else None


@model('bo_fly')
def bo_fly():
    """A flybridge motor yacht, 17 m."""
    hull(17, 4.9, 1.6, 2.5, IVORY, tint=1, dk=TEAK, inset=.22, stripe=0x24364a); P = outline(-4.6, 4.8, 2.05, 1.55, 2.0)
    tier(P, 1.7, 3.85, (2.5, 3.5), rake=2.6, back=0, lean=.93, bay=1.9, over=.3); tier(outline(3.4, 7.2, 1.7, .8, 1.4), 1.9, 2.6, None, rake=1.4, roof=.04, over=0)
    tier(outline(-5.2, 2.0, 2.0, 1.4, 1.2), 3.97, 4.75, None, rake=.7, roof=0); slab(-2.2, 2.2, 3.85, 3.97, -7.2, -4.4, 'paint', 0xf6f4ee); slab(-1.75, 1.75, 6.05, 6.17, -4.4, 1.0, 'paint', 0xf6f4ee, .04)
    for s in (-1, 1): rod((s * 1.8, 4.6, -3.6), (s * 1.6, 6.05, -4.1), .09, 'paint', 0xf0eee8, 4); rod((s * 1.5, 4.7, 1.0), (s * 1.5, 6.05, .2), .05, 'paint', 0xf0eee8, 4)
    if lv(): screen(-1.35, 1.35, 4.75, 5.2, 1.5, .4); cb(0, 3.97, -3.4, 2.8, .45, .8, 'fabric', 0xeae4d6, 'b'); cb(0, 1.4, -6.2, 3.0, .5, .8, 'fabric', 0xeae4d6, 'b'); cb(0, 2.62, 4.6, 1.9, .16, 1.9, 'fabric', 0xeae4d6, 'b'); [cb(x, 3.81, -5.8, .2, .04, .2, 'lamp', SOFT, 't') for x in (-1.2, 1.2)]; [rod((s * 2.0, 1.5, -7.0), (s * 2.05, 3.85, -7.0), .04, 'chrome', 0xd8dadb, 4) for s in (-1, 1)]
    if lv() == 2: rails([(-2.05, 1.95, 3.4), (-1.5, 2.2, 5.6), (-.7, 2.42, 7.6), (0, 2.5, 8.4), (.7, 2.42, 7.6), (1.5, 2.2, 5.6), (2.05, 1.95, 3.4)], 0, .75); cyl(0, -2.6, 6.17, 6.5, .3, 10, 'paint', 0xf8f6f0); rod((.8, 6.17, -3), (.8, 8.4, -3.3), .012, 'metal', 0xe8e8e4, 3); [face('glass', 0x10181c, [(s * (2.3 - abs(z) * .02 - max(0, z) * .11), 1.05 + math.sin(a) * .16, z + math.cos(a) * .34) for a in np.linspace(0, TAU, 9)[:-1]], [tuple(range(8))[::-s]]) for s in (-1, 1) for z in (-1, .6)] if False else None


@model('bo_express')
def bo_express():
    """A sharp Italian day yacht, 15 m, dark glass and a deep blue or grey side."""
    hull(15, 4.4, 1.35, 1.85, IVORY, tint=1, dk=TEAK, inset=.12, stripe=0x1a1c20, boot=0x1a1c20, flare=.88); P = outline(-2.2, 3.8, 1.75, 1.2, 1.8)
    tier(P, 1.45, 3.1, (1.75, 2.85), rake=3.0, back=.3, lean=.86, glass='glass', dark=0x1c262c, over=.1, roof=.08, mull=False); cb(0, 1.3, -3.6, 3.0, .5, 1.6, 'fabric', 0xe6dfd0, 'b'); cb(0, 1.3, -6.0, 3.2, .45, 1.4, 'fabric', 0xe6dfd0, 'b')
    if lv(): cb(0, 1.62, 4.4, 1.9, .16, 2.0, 'fabric', 0xe6dfd0, 'b'); [bx(s * 1.9 - .02, s * 1.9 + .02, .75, .8, -6.8, -1, 'lamp', 0x9fd8ff) for s in ()]
    if lv() == 2: rails([(-1.7, 1.45, 2.6), (-1.1, 1.65, 5.2), (0, 1.84, 7.2), (1.1, 1.65, 5.2), (1.7, 1.45, 2.6)], 0, .45, step=1.8)


def deckgear(b, z, y):
    if lv() == 2: seat(0, z, y, b * 1.2, 0xeae4d6); cb(0, y, z + 1.3, b * .7, .36, .7, 'wood', TEAK, 'b'); [chair(s * b * .55, z + 1.3, -s * PI / 2, y, 0xd8d8d4, 0xf0ece2) for s in (-1, 1)]


@model('bo_yacht')
def bo_yacht():
    """A 27 m motor yacht: long dark windows, raised wheelhouse, sun deck with an arch."""
    hull(27, 6.4, 2.0, 3.3, IVORY, tint=1, dk=TEAK, inset=.3, stripe=0x1c2c40); tier(outline(-7.6, 7.6, 2.75, 2.0, 2.8), 2.1, 4.5, (2.95, 4.1), rake=2.6, lean=.95, bay=2.3, over=.35, roof=.16)
    tier(outline(6.4, 10.4, 2.0, .9, 1.6), 2.7, 3.4, None, rake=1.4, roof=.05, over=0); slab(-2.95, 2.95, 4.5, 4.66, -11.6, -7.0, 'paint', 0xf6f4ee)
    tier(outline(-4.6, 4.8, 2.3, 1.6, 2.2), 4.66, 6.85, (5.35, 6.4), rake=2.4, lean=.93, bay=2.1, over=.3, roof=.14); slab(-2.0, 2.0, 9.1, 9.24, -4.0, .6, 'paint', 0xf6f4ee, .05)
    for s in (-1, 1): rod((s * 2.0, 6.99, -2.6), (s * 1.8, 9.1, -3.6), .13, 'paint', 0xf0eee8, 4); rod((s * 1.7, 6.99, 1.2), (s * 1.7, 9.1, .2), .06, 'paint', 0xf0eee8, 4); lv() and rod((s * 2.7, 2.0, -11.4), (s * 2.8, 4.5, -11.4), .06, 'chrome', 0xd8dadb, 5)
    if lv():
        rails([(-2.8, 4.66, -7.2), (-2.85, 4.66, -11.4), (2.85, 4.66, -11.4), (2.8, 4.66, -7.2)], 0, .95); cb(0, 6.99, -1.6, 3.0, .45, 1.0, 'fabric', 0xeae4d6, 'b'); [cb(x, 4.44, z, .2, .05, .2, 'lamp', SOFT, 't') for x in (-1.6, 1.6) for z in (-8, -10.4)]; deckgear(2.6, -10.2, 1.72)
        bx(-3.08, -3.04, .9, .98, -11, 2, 'lamp', 0xbfe4ff, 'tbk'); bx(3.04, 3.08, .9, .98, -11, 2, 'lamp', 0xbfe4ff, 'tbk'); cb(0, 9.24, -2, .7, .6, .7, 'paint', 0xf8f6f0, 'b')
    if lv() == 2: rails([(-2.95, 2.45, 3.4), (-2.5, 2.7, 7.0), (-1.4, 3.05, 10.6), (0, 3.3, 13.2), (1.4, 3.05, 10.6), (2.5, 2.7, 7.0), (2.95, 2.45, 3.4)], 0, .85); rod((0, 9.8, -2), (0, 11.4, -2.4), .04, 'metal', 0xe8e8e4, 5); deckgear(2.2, -8.6, 4.66)


@model('bo_tri')
def bo_tri():
    """A 38 m yacht on three decks, the biggest that lies in the isles."""
    hull(38, 7.8, 2.6, 4.4, IVORY, tint=1, dk=TEAK, inset=.4, stripe=0x20242a); tier(outline(-11.5, 11, 3.4, 2.5, 3.4), 2.8, 5.4, (3.6, 4.9), rake=2.4, lean=.97, bay=2.6, over=.4, roof=.2)
    slab(-3.7, 3.7, 5.4, 5.6, -17, -11, 'paint', 0xf6f4ee); tier(outline(-8.4, 8.4, 2.95, 2.1, 2.8), 5.6, 8.1, (6.35, 7.6), rake=2.4, lean=.95, bay=2.5, over=.4, roof=.18); slab(-3.2, 3.2, 8.1, 8.28, -13, -8, 'paint', 0xf6f4ee)
    tier(outline(-4.4, 4.0, 2.2, 1.5, 1.8), 8.28, 10.3, (8.95, 9.85), rake=1.6, lean=.92, bay=2.0, over=.5, roof=.16); tier(outline(-1.6, .8, .7, .5, .5), 10.46, 12.1, None, rake=.8, back=.6, lean=.6, roof=.08)
    if lv():
        rails([(-3.55, 5.6, -11.2), (-3.6, 5.6, -16.8), (3.6, 5.6, -16.8), (3.55, 5.6, -11.2)], 0, 1); rails([(-3.1, 8.28, -8.2), (-3.1, 8.28, -12.8), (3.1, 8.28, -12.8), (3.1, 8.28, -8.2)], 0, 1); [cb(x, y, z, .22, .05, .22, 'lamp', SOFT, 't') for x in (-2, 2) for y, z in ((5.34, -13), (5.34, -15.8), (8.04, -10), (8.04, -12))]
        [ball(s * 1.6, 11.0, -1.6, .5, 'paint', 0xf8f6f0, 8, 5) for s in (-1, 1)]; [bx(s * 3.76 - .02, s * 3.76 + .02, 1.1, 1.2, -16, 4, 'lamp', 0xbfe4ff, 'tb') for s in (-1, 1)]; deckgear(3.2, -15, 2.25)
        for s in (-1, 1): [rod((s * 3.3, 2.6, z), (s * 3.4, 5.4, z), .07, 'chrome', 0xd8dadb, 5) for z in (-16.4, -13.4)]
    if lv() == 2: rails([(-3.6, 3.1, 5), (-3.0, 3.5, 10.4), (-1.6, 4.1, 15.6), (0, 4.4, 18.6), (1.6, 4.1, 15.6), (3.0, 3.5, 10.4), (3.6, 3.1, 5)], 0, .95); deckgear(2.8, -11.4, 5.6); [bx(s * 3.62 - .01, s * 3.62 + .01, 1.75, 2.15, z - .55, z + .55, 'room', 0x10181c, 'fktb') for s in (-1, 1) for z in (-9, -6, -3, 0, 3)]; rod((0, 12.1, -.6), (0, 14.4, -.9), .04, 'metal', 0xe8e8e4, 5)


@model('bo_sail')
def bo_sail():
    """A sloop, 14 m, sails furled under blue covers."""
    hull(14, 4.0, 1.25, 1.6, IVORY, tint=1, dk=TEAK, inset=.06, stripe=0x24487a, flare=.72); tier(outline(-1.4, 3.4, 1.15, .7, 1.2), 1.3, 1.85, (1.5, 1.72), rake=1.2, lean=.86, roof=.04, over=0, bay=1.2, mull=False)
    rod((0, 1.3, 1.6), (0, 18.6, 1.4), .11, 'paint', 0xe8eaea, 8 if lv() == 2 else 4, .07); rod((0, 2.7, 1.5), (0, 2.85, -4.4), .09, 'paint', 0xe8eaea, 6); rod((0, 2.95, 1.2), (0, 3.05, -4.2), .2, 'fabric', 0x24487a, 7 if lv() == 2 else 4, .12); rod((0, 1.75, 6.7), (0, 17.6, 1.6), .07, 'fabric', 0xeef0ee, 5)
    if lv(): [bx(-1.5, 1.5, y, y + .05, 1.4, 1.5, 'paint', 0xe0e2e2) for y in (7.2, 12.4)]; [rod((s * 1.75, 1.35, 1.2), (s * 1.45, 12.4, 1.45), .014, 'metal', 0x9a9ea0, 3) for s in (-1, 1)]; [rod((s * 1.45, 12.4, 1.45), (0, 18.4, 1.4), .014, 'metal', 0x9a9ea0, 3) for s in (-1, 1)]; rod((0, 1.3, -6.8), (0, 18.5, 1.4), .014, 'metal', 0x9a9ea0, 3); bx(-1.1, 1.1, 2.55, 2.62, -3.6, -1.4, 'fabric', 0x24487a); [rod((s * 1.05, 1.3, z), (s * 1.05, 2.55, z), .02, 'chrome', 0xd4d7d8, 4) for s in (-1, 1) for z in (-3.5, -1.5)]
    if lv() == 2: rails([(-1.85, 1.3, -4), (-1.98, 1.32, 0), (-1.5, 1.42, 3.6), (0, 1.62, 6.7), (1.5, 1.42, 3.6), (1.98, 1.32, 0), (1.85, 1.3, -4)], 0, .6, step=1.9, r=.011); pipe([(math.cos(a) * .4, 1.95 + math.sin(a) * .4, -4.4) for a in np.linspace(0, TAU, 15)[:-1]], .02, 'chrome', 0xd4d7d8, 4, closed=True)


@model('bo_cat')
def bo_cat():
    """A sailing catamaran, 14 m."""
    for s in (-1, 1):
        with at(s * 2.7, 0, 0): hull(14, 1.7, 1.5, 1.9, IVORY, dk=0xe8e6de, inset=.03, stripe=0x2f8f9a, flare=.8, rail=False)
    slab(-2.6, 2.6, 1.1, 1.6, -5.6, 2.6, 'paint', 0xf4f2ec, .05); lv() and bx(-2.0, 2.0, 1.45, 1.5, 2.6, 6.0, 'fabric', 0x3a3e42); bx(-2.7, 2.7, 1.35, 1.55, 5.9, 6.1, 'paint', 0xe8eaea)
    tier(outline(-2.4, 2.6, 2.5, 1.9, 1.4), 1.6, 3.2, (2.1, 2.85), rake=1.7, lean=.9, over=.25, bay=1.7); slab(-2.6, 2.6, 3.24, 3.34, -5.6, -2.0, 'paint', 0xf4f2ec); [rod((s * 2.4, 1.6, -5.4), (s * 2.4, 3.24, -5.4), .05, 'chrome', 0xd8dadb, 4) for s in (-1, 1)] if lv() else None
    rod((0, 3.2, .4), (0, 20, .2), .13, 'paint', 0xe8eaea, 8 if lv() == 2 else 4, .08); rod((0, 4.3, .2), (0, 4.5, -5.4), .24, 'fabric', 0x2f5f6a, 6, .16)
    if lv(): [rod((s * 3.2, 1.7, -.6), (0, 17.6, .2), .014, 'metal', 0x9a9ea0, 3) for s in (-1, 1)]; rod((0, 1.6, 6), (0, 18, .3), .05, 'fabric', 0xeef0ee, 4); cb(0, 1.6, -4.2, 3.6, .45, .8, 'fabric', 0xeae4d6, 'b')


@model('bo_jet')
def bo_jet():
    """Two water scooters on a floating pontoon."""
    slab(-2.4, 2.4, -.1, .3, 0, 3.6, 'paint', 0xd8d4c8, .06)
    for x, c in ((-1.15, 0x1f6fa8), (1.15, 0xe0582a)):
        with at(x, .32, 1.8): hull(3.1, 1.1, .45, .6, c, dk=0x24262a, inset=.0, boot=0xf0f0ec, rail=False, n=4); put(box((0, .62, -.2), (.42, .3, 1.5), 'rubber', 0x26282c, r=.08, seg=1)) if lv() == 2 else cb(0, .4, -.2, .42, .4, 1.5, 'rubber', 0x26282c, 'b'); lv() and cb(0, .5, .7, .5, .45, .3, 'paint', c, 'b'); lv() and rod((-.4, 1.0, .6), (.4, 1.0, .6), .03, 'rubber', 0x26282c, 4)


@model('bo_dinghy')
def bo_dinghy():
    """A grey inflatable tender, 4 m."""
    n = 6 if lv() == 2 else 4
    if lv() == 0: return bx(-.8, .8, 0, .45, -1.9, 1.9, 'rubber', 0xb8bcbe, 'b')
    pipe([(-.7, .3, -1.9), (-.72, .32, 0), (-.6, .38, 1.1), (-.25, .46, 1.8), (0, .48, 1.95), (.25, .46, 1.8), (.6, .38, 1.1), (.72, .32, 0), (.7, .3, -1.9)], .24, 'rubber', 0xc4c8ca, n, cap=True); bx(-.6, .6, .1, .2, -1.8, 1.4, 'paint', 0x8f9496, 'b'); cb(0, .2, -.2, 1.0, .3, .35, 'fabric', 0x2f3a44, 'b'); outboard(0, -1.9, .3, 0x24262a)


# ---------------------------------------------------------------- the drawbridge and the channel

@model('bridge_house')
def bridge_house():
    """The bridge tender's tower: eight sides on a concrete leg in the water, windows all round, a bell roof of green copper. The road is on its +z side, 3.2 m up."""
    n = 8; a0 = PI / 8; C, T = 0xf2e6cd, 0xfaf6ec
    turn([(3.0, -5), (3.0, 1.2), (2.7, 1.5), (2.7, 3.2)], n, 'concrete', 0xd6cbb6, cap='t', a0=a0, smooth=20); turn([(2.3, 3.2), (2.3, 7.0)], n, 'plaster', C, cap='', a0=a0, smooth=20)
    for i in range(n):
        a = i * TAU / n + a0 + PI / n
        with at(math.cos(a) * 2.3 * math.cos(PI / 8), 0, -math.sin(a) * 2.3 * math.cos(PI / 8), a + PI / 2):
            w = 2.3 * math.sin(PI / 8) * 2
            if lv() == 2: [slab(s * w / 2 - .12, s * w / 2 + .12, 3.2, 7.0, -.04, .06, 'plaster', T, .01, 'k') for s in (1,)]
            if i in (1, 3, 5, 7) and lv(): qd((-.4, 4.4, .02), (.4, 4.4, .02), (.4, 5.8, .02), (-.4, 5.8, .02), 'room', 0x10181c, 'bay', seed=i * .1); bars(-.46, .46, 4.34, 5.86, 0, .07, 1, 3, .04, 'paint', T, .07)
    turn([(2.45, 7.0), (3.3, 7.35), (3.3, 7.5)], n, 'plaster', T, cap='t', a0=a0, smooth=20); R = ring(n, 3.15, 7.5, a0=a0)
    [railing(R[i], R[(i + 1) % n], 1.0, 0xf6f4ee, .2, thin=.014) for i in range(n)] if lv() else None
    turn([(2.05, 7.5), (2.05, 8.5)], n, 'plaster', C, cap='', a0=a0, smooth=20); P, Q = ring(n, 2.05, 8.5, a0=a0), ring(n, 2.05, 10.4, a0=a0); [qd(P[i], P[(i + 1) % n], Q[(i + 1) % n], Q[i], 'room', 0x10181c, 'bay', seed=.62) for i in range(n)]
    turn([(2.08, 10.18), (2.08, 10.36)], n, 'lamp', 0xffdca0, cap='', a0=a0, smooth=20); lv() and [rod(P[i], Q[i], .09, 'paint', T, 4) for i in range(n)]
    turn([(2.05, 10.4), (2.6, 10.5), (2.6, 10.75)], n, 'plaster', T, cap='', a0=a0, smooth=20); G = [0x4f8a78, 0x5a9a86, 0x68a894, 0x4f8a78]; turn([(2.75, 10.72), (2.2, 11.6), (1.0, 12.5), (.28, 13.6), (.05, 14.4)], n, 'metal', G, cap='b', a0=a0, smooth=20); cyl(0, 0, 14.3, 16.4, .035, 5, 'metal', 0xd8b060); lv() and ball(0, 14.5, 0, .16, 'metal', 0xd8b060, 8, 5)
    if lv(): bx(-.9, .9, 3.0, 3.2, 2.2, 5.2, 'concrete', 0xd6cbb6); railing((-.85, 3.2, 2.5), (-.85, 3.2, 5.0), 1.0, 0xf6f4ee, .2); railing((.85, 3.2, 5.0), (.85, 3.2, 2.5), 1.0, 0xf6f4ee, .2); [cb(s * 1.5, 2.6, 2.75, .2, .3, .16, 'lamp', c) for s, c in ((-1, 0xff4a30), (1, 0x40e080))]
    if lv() == 2: qd((0, 15.2, 0), (0, 15.2, 1.6), (0, 16.2, 1.6), (0, 16.2, 0), 'fabric', 0xd8433a, both=True, sway=.35); [lantern(0, 5.6, 2.15, s=1.4)]


@model('bridge_truss')
def bridge_truss():
    """Outside the railing of the lifting span: a riveted girder painted sea green, 16 m along x, its lower edge arched. y = 0 is the road."""
    C = 0x6fa898; n = 8; L = 16; low = lambda x: -1.15 - 1.5 * (abs(x) / (L / 2)) ** 1.6
    bx(-L / 2, L / 2, .98, 1.16, -.14, .14, 'metal', C, 'b' if lv() < 2 else '')
    X = np.linspace(-L / 2, L / 2, n + 1)
    for a, b in zip(X, X[1:]):
        rod((a, low(a), 0), (b, low(b), 0), .13, 'metal', C, 4)
        if lv(): rod((a, 1.05, 0), (b, low(b), 0) if a < 0 else (b, 1.05, 0) if False else (b, low(b), 0), .07, 'metal', C, 4) if a < 0 else rod((a, low(a), 0), (b, 1.05, 0), .07, 'metal', C, 4)
    for x in X if lv() else (-8, 0, 8): bx(x - .1, x + .1, low(x), 1.05, -.1, .1, 'metal', C, 'tb')
    bx(-L / 2, L / 2, -.75, -.35, -.12, .12, 'metal', shade(C, .92), ''); 
    if lv() == 2: [cb(x, 1.16, 0, .18, .07, .18, 'metal', shade(C, 1.1), 'b') for x in X]
    if lv(): [cb(x, 1.18, 0, .16, .16, .16, 'lamp', 0xffd89a, 'b') for x in (-8, -4, 0, 4, 8)]


@model('bridge_gate')
def bridge_gate():
    """A road barrier with its arm up, red lamps and a bell. The arm leans back over -x."""
    bx(-.55, 1.0, -1.0, 0, -.5, .5, 'concrete', 0xcfc6b4); cb(0, 0, 0, .6, 1.25, .5, 'paint', 0xe8e4da, 'b'); cb(0, 1.25, 0, .7, .1, .6, 'paint', 0xd8433a); rod((0, .95, .32), (-.9, 7.2, .32), .075, 'paint', 0xf6f4ee, 6 if lv() == 2 else 4)
    if lv(): [rod((-.9 * t - 0, .95 + 6.25 * t, .32), (-.9 * (t + .07), .95 + 6.25 * (t + .07), .32), .082, 'paint', 0xd8332a, 6 if lv() == 2 else 4) for t in np.arange(.12, .95, .16)]
    [cb(-.9 * t, .95 + 6.25 * t, .42, .16, .16, .1, 'lamp', 0xff3a28) for t in ((.25, .55, .85) if lv() else (.85,))]; rod((.7, 0, 0), (.7, 3.6, 0), .06, 'metal', 0x9da3a8, 6 if lv() == 2 else 3); bx(.25, 1.15, 2.7, 3.0, -.05, .05, 'metal', 0x1e2022); [cb(.7 + s * .32, 2.72, .08, .24, .24, .06, 'lamp', 0xff4a30) for s in (-1, 1)]; lv() == 2 and ball(.7, 3.7, 0, .16, 'metal', 0xd8b060, 8, 5)


@model('fender')
def fender():
    """Timber fendering beside the channel, 22 m along x, with a lamp at each end."""
    n = {2: 12, 1: 8, 0: 4}[lv()]
    for x in np.linspace(-11, 11, n): rod((x, -4, 0), (x, 2.5, 0), .17, 'wood', shade(PILE, .85 + .3 * hashy(x)), 6 if lv() == 2 else 3, cap=True)
    for y in (.5, 1.2, 1.9): bx(-11.3, 11.3, y, y + .28, .14, .32, 'wood', shade(0x7a6650, .9 + .1 * y), 'k')
    for s, c in ((-1, 0xff3a28), (1, 0x38e07a)): rod((s * 11, 2.4, 0), (s * 11, 3.7, 0), .05, 'metal', 0x9da3a8, 4); cb(s * 11, 3.7, 0, .22, .3, .22, 'lamp', c)


@model('mark_red')
def mark_red():
    """Channel mark: a pile with a red triangle."""
    cyl(0, 0, -3, 4.4, .17, 6 if lv() == 2 else 4, 'wood', PILE); P = [(-.62, 3.3, .2), (.62, 3.3, .2), (0, 4.4, .2)]; face('paint', 0xd8332a, P, [(0, 1, 2)]); face('paint', 0xd8332a, [(-x, y, -.2) for x, y, _ in P], [(0, 1, 2)]); cb(0, 4.4, 0, .2, .26, .2, 'lamp', 0xff3a28); lv() == 2 and words('8', .5, 'paint', 0xf6f4ee, 0, 3.62, .21, .01)


@model('mark_green')
def mark_green():
    """Channel mark: a pile with a green square."""
    cyl(0, 0, -3, 4.4, .17, 6 if lv() == 2 else 4, 'wood', PILE); [qd((-.5 * s, 3.3, .2 * s), (.5 * s, 3.3, .2 * s), (.5 * s, 4.3, .2 * s), (-.5 * s, 4.3, .2 * s), 'paint', 0x1f8a4c) for s in (1, -1)]; cb(0, 4.4, 0, .2, .26, .2, 'lamp', 0x38e07a); lv() == 2 and words('7', .5, 'paint', 0xf6f4ee, 0, 3.8, .21, .01)


@model('manatee')
def manatee():
    """The slow speed sign every canal has."""
    [cyl(x, 0, -3, 2.9, .12, 6 if lv() == 2 else 3, 'wood', PILE) for x in (-.8, .8)]; bx(-1.1, 1.1, 1.4, 2.8, .12, .18, 'paint', 0xf6f4ee, 'b'); bx(-1.1, 1.1, 1.4, 2.8, -.18, -.12, 'paint', 0xf6f4ee, 'b')
    if lv() == 2: [(words('SLOW SPEED', .28, 'paint', 0xd8582a, 0, 2.5, .185, .01), words('MANATEE ZONE', .22, 'paint', 0x24262a, 0, 2.1, .185, .01), words('NO WAKE', .28, 'paint', 0x24262a, 0, 1.7, .185, .01))]


@model('ramp_cap')
def ramp_cap():
    """The piece of waterfront beside a bridge: a stone bastion with a lamp and a bench, 6 m along x."""
    slab(-3, 3, -3, 3.3, -.1, .5, 'concrete', 0xd8cdb8, .03); slab(-3.1, 3.1, 3.3, 3.5, -.2, .6, 'concrete', 0xece2cf, .03); balus((-3, 3.5, .2), (3, 3.5, .2), .8)
