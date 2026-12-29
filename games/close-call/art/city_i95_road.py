"""What stands right beside I-95: sound walls with vines and reliefs, billboards, sign towers, light masts, the piers of the Golden
Glades, the commuter line and its train, power lines, and the flags and blow-up dancers of the car dealers."""
from city_i95_kit import *

PANEL, HIGH = 8.0, 5.2  # a sound wall panel


def panel(col=TAN, base=0xc2b294, tint=1, rows=5):
    """Precast slabs between posts, with a coping."""
    w = PANEL / 2; bx(-w, w, 0, HIGH, -.16, 0, 'concrete', col, 'blrk' if lv() == 2 else 'blr', tint=tint)
    if lv() == 2: bx(-w, w, 0, HIGH, -.16, -.15, 'concrete', col, 'fblrt', tint=tint)
    if lv(): bx(-w, w, 0, .55, 0, .07, 'concrete', base, 'kblr'); bx(-w, w, HIGH, HIGH + .2, -.24, .1, 'concrete', CREAM, 'blr')
    for s in ((-w, -w + .2), (w - .2, w)): bx(*s, 0, HIGH + .45, -.26, .14, 'concrete', CREAM, 'bk' if lv() else 'bktlr')


@model('wall_plain', reach=1.0)
def wall_plain():
    panel(0xe2d4b8)
    if lv() == 2:
        for j in range(1, 6): bx(-3.8, 3.8, .55 + j * .78 - .02, .55 + j * .78 + .02, 0, .02, 'concrete', 0xb5a788, 'klr')
        for i in range(-2, 3): slab(i * 1.5 - .5, i * 1.5 + .5, 2.2, 3.5, 0, .05, 'concrete', 0xcdbd9c, .02, 'k')


@model('wall_vine', leaf=True, reach=1.0)
def wall_vine():
    panel(0xd8cbb0); ivy(7.9, 4.9, 0, 400, 2.0)


@model('wall_vine_b', leaf=True, reach=1.0)
def wall_vine_b():
    panel(0xd8cbb0); ivy(7.9, 3.1, 0, 260, 5.4); ivy(3.5, 5, 0, 130, 8.1, cols=(0xd8357a, 0xe2559a, 0x4f8230, 0xc82c6e))


def flamingo(x, y, s, col=0xf08aa8, face_=1):
    with at(x, y, 0, 0, 0, 0, (s * face_, s, 1)):
        n = 9 if lv() == 2 else 5; relief(oval(0, 1.75, .78, .46, 16, 0, .22), .02, .16, col); relief([(-.5, 1.75), (-1.12, 1.35), (-1.0, 1.75), (-.55, 2.05)], .02, .10, 0xe0567e)
        neck = spline([(.55, 1.95), (.98, 2.35), (.85, 2.95), (.55, 3.3), (.62, 3.72), (.95, 3.78)], n // 2 + 1); ribbon2(neck, np.linspace(.3, .17, len(neck)), .02, .14, col); relief(oval(1.0, 3.72, .2, .16, 10), .02, .18, col); relief([(1.12, 3.8), (1.44, 3.62), (1.42, 3.4), (1.14, 3.6)], .02, .15, 0x3a2a2e)
        for a, b, c in ((-.05, .7, 0), (.22, .85, .5)): ribbon2([(a, 1.4), (a + .03, .72 + c * .5), (a + c * .7, .05 + c)], .07, .02, .07, 0xe0567e); relief(oval(a + .03, .74 + c * .5, .08, .08, 8), .02, .09, 0xe0567e)


@model('wall_flamingo', reach=1.0)
def wall_flamingo():
    """Two flamingos before a sun, on pale turquoise."""
    panel(0xbfe0d8, 0x7fb8ae, 0); relief(oval(1.3, 2.7, 1.55, 1.55, 24), 0, .05, 0xf6c56a)
    if lv() == 2: [relief(oval(1.3, 2.7, r, r, 24), .05, .02, c) for r, c in ((1.2, 0xf3b04e), (.8, 0xf09a44))]
    for i, y in enumerate((.62, .95, 1.25)): ribbon2([(x, y + .09 * math.sin(x * 2.2 + i * 1.4)) for x in np.linspace(-3.7, 3.7, 24 if lv() == 2 else 9)], .14, .0, .06, (0x5fb0a8, 0x8fd0c4, 0x5fb0a8)[i])
    flamingo(-1.7, .75, 1.0); flamingo(.95, .7, .86, 0xf6a3ba, -1)
    if lv():
        for i in range(7): x = 2.7 + i * .14; ribbon2([(x, .6), (x + .1 * (i - 3) * .4, 2.0 + .5 * hashy(i, 3)), (x + .24 * (i - 3) * .6, 2.9 + .6 * hashy(i, 3))], [.1, .08, .02], 0, .05, 0x6aa05a)


@model('wall_turtle', reach=1.0)
def wall_turtle():
    """A sea turtle over the reef."""
    panel(0x8cc8d4, 0x4f98a8, 0); shell, skin_ = 0x8a7a3a, 0x7fae72; f = 14 if lv() == 2 else 7
    for i in range(3): ribbon2([(x, 4.35 - i * .42 + .12 * math.sin(x * 1.9 + i)) for x in np.linspace(-3.75, 3.75, f * 2)], .12 - .02 * i, 0, .05, 0xd8f0f0)
    with at(-.2, 2.6, 0, 0, 0, .28):
        for s in (-1, 1): relief([(.85, .55 * s), (1.5, 1.25 * s), (1.35, 1.9 * s), (.75, 1.55 * s), (.35, .9 * s)][::s], .02, .1, skin_); relief([(-.95, .55 * s), (-1.65, 1.05 * s), (-1.9, .85 * s), (-1.35, .35 * s)][::s], .02, .08, skin_)
        relief(oval(1.75, 0, .42, .3, 12), .02, .16, skin_); relief(oval(0, 0, 1.45, 1.05, 20), .02, .2, shell)
        if lv() == 2: [relief(oval(a, b, r, r * .85, 6, .5), .2, .07, 0xa8954a) for a, b, r in ((0, 0, .4), (.72, 0, .3), (-.72, 0, .3), (.36, .55, .27), (-.36, .55, .27), (.36, -.55, .27), (-.36, -.55, .27))]
    for i in range(6 if lv() else 0):
        x = -3.3 + i * 1.28; c = (0xf08a6a, 0xf3c35a, 0xe86a9a)[i % 3]
        for j in range(4): a = (j - 1.5) * .4; ribbon2([(x, .55), (x + math.sin(a) * .5, 1.0 + .2 * hashy(i, j)), (x + math.sin(a) * .95, 1.35 + .5 * hashy(i, j))], [.17, .14, .09], 0, .08, c)


@model('wall_palm', reach=1.0)
def wall_palm():
    """A rising sun with rays and two palms, in warm stone."""
    panel(0xf0cfa4, 0xc99a6c, 0); m = 13 if lv() == 2 else 7
    for i in range(m): a, b = PI * (i + .18) / m, PI * (i + .82) / m; relief([(math.cos(a) * 1.35, .6 + math.sin(a) * 1.35), (math.cos(a) * 3.6, .6 + min(4.4, math.sin(a) * 4.6)), (math.cos(b) * 3.6, .6 + min(4.4, math.sin(b) * 4.6)), (math.cos(b) * 1.35, .6 + math.sin(b) * 1.35)], 0, .045, (0xf3ae72, 0xee9a6a)[i % 2])
    relief([(math.cos(a) * 1.2, .55 + math.sin(a) * 1.2) for a in np.linspace(0, PI, 15 if lv() == 2 else 8)], 0, .09, 0xf7dc8a)
    for x, s in ((-2.6, 1), (2.7, -1)):
        tr = spline([(x, .55), (x + .25 * s, 1.8), (x + .75 * s, 3.2)], 4); ribbon2(tr, np.linspace(.3, .17, len(tr)), .04, .1, 0x9a6a44)
        for j in range(7 if lv() else 5): a = -.5 + j * .7 if lv() else -.3 + j; e = (x + .75 * s, 3.2); ribbon2([e, (e[0] + math.cos(a) * .7, e[1] + math.sin(a) * .55 + .12), (e[0] + math.cos(a) * 1.25, e[1] + math.sin(a) * .8 - .28)], [.1, .26, .03], .05, .08, 0x4f8a5a)


# ---------------------------------------------------------------- billboards and signs. The game hangs the pictures on them.

def board_back(w, h, z):
    """The steel behind a billboard face."""
    if lv() == 0: return
    for x in np.linspace(-w / 2 + .8, w / 2 - .8, 6 if lv() == 2 else 3): bx(x - .07, x + .07, -.5, h, z - .25, z, 'metal', 0x6d7378, 'f')
    for y in ((.3, h * .5, h - .3) if lv() == 2 else (h * .5,)): bx(-w / 2, w / 2, y - .06, y + .06, z - .16, z, 'metal', 0x7d8388, 'flr')


@model('bb_mono', reach=2)
def bb_mono():
    """A bulletin on one thick pole: 14.6 by 4.3 m, 13 m up, both ways. Pictures: y 13.1, z 1.36 and -1.36."""
    cyl(0, 0, -.5, 12.6, .62, {2: 18, 1: 9, 0: 5}[lv()], 'metal', 0x9aa0a4, .56); w, h, y = 14.6, 4.3, 13.0; cyl(0, 0, 0, .5, 1.0, 10 if lv() else 4, 'concrete', 0xb5b1a6)
    bx(-6.4, 6.4, 12.2, 12.9, -.36, .36, 'metal', 0x848a8f); 
    for s in (1, -1):
        with at(0, 0, 0, 0 if s > 0 else PI): bx(-w / 2 - .16, w / 2 + .16, y - .1, y + h + .2, 1.0, 1.32, 'metal', 0x33383d, 'k'); bx(-w / 2 - .16, w / 2 + .16, y - .1, y + h + .2, .98, 1.0, 'metal', 0x6a7076, 'frltb')
        with at(0, 0, 0, 0 if s > 0 else PI):
            if lv():
                bx(-w / 2, w / 2, y - .75, y - .7, 1.0, 2.35, 'metal', 0x70767b); [bx(x - .05, x + .05, 12.3, y - .7, .3, 2.2, 'metal', 0x70767b, 't') for x in (-5, 0, 5)]
                for x in (-5.2, -1.75, 1.75, 5.2): rod((x, y - .7, 2.3), (x, y - .35, 3.3), .035, 'metal', 0x50565b, 4); bx(x - .35, x + .35, y - .42, y - .28, 3.15, 3.5, 'lamp', 0xfff0d0)
            if lv() == 2: railing((-w / 2, y - .7, 2.32), (w / 2, y - .7, 2.32), .9, 0x70767b, step=1.2, thin=.02)
    if lv(): [rod((x, 12.9, -1), (x, 17.3, -1), .06, 'metal', 0x70767b, 4) for x in (-6, -3, 0, 3, 6)]; [rod((x, 17.2, -1), (x + 1.5, 13, 1), .04, 'metal', 0x70767b, 3) for x in (-6, -3, 0, 3)]
    if lv() == 2: [bx(-.18, .18, 1.6 + i * .38, 1.64 + i * .38, .62, .74, 'metal', 0x70767b) for i in range(28)]


@model('bb_digital', reach=2)
def bb_digital():
    """A screen on a slanting pole with a glowing edge. Picture: y 11.1, z .92, 12 by 6."""
    P = [(-1.3, -.5), (1.3, -.5), (.8, 10.6), (-.8, 10.6)]; poly(P, -.45, .45, 'metal', 0xdadfe2, back=True)
    if lv(): poly([(-.9, .4), (.9, .4), (.45, 10), (-.45, 10)], .45, .5, 'neon', 0x1ec8d8)
    bx(-6.3, 6.3, 10.7, 17.5, -.75, .88, 'metal', 0x23272c); bx(-6.55, 6.55, 17.5, 17.9, -.85, .98, 'metal', 0xdadfe2); bx(-6.55, 6.55, 10.4, 10.75, -.85, .98, 'metal', 0xdadfe2)
    for s in (-1, 1): bx(s * 6.3, s * 6.55, 10.75, 17.5, -.85, .98, 'metal', 0xdadfe2); bx(s * 6.55, s * 6.6, 10.4, 17.9, -.3, .4, 'neon', 0x1ec8d8, 'lr' if 0 else '')
    if lv() == 2: louvres(-5.8, 5.8, 11.2, 17, -.86, 'metal', 0x4a5056, .4, .06); [bx(-3 + i * 3 - .5, -3 + i * 3 + .5, 17.9, 18.5, -.5, .3, 'metal', 0x9aa0a4) for i in range(3)]


@model('bb_stack', reach=2)
def bb_stack():
    """Two posters one above the other on wooden posts. Pictures: y 5.2 and 9.7, z .3, 11.4 by 3.6."""
    for x in (-4.4, -1.5, 1.5, 4.4): bx(x - .16, x + .16, -.5, 13.7, -.45, -.1, 'wood', 0x7a6248, 'b')
    for y in (5.1, 9.6): bx(-5.85, 5.85, y, y + 3.9, -.08, .26, 'wood', 0x3a4a44); lv() and bx(-5.9, 5.9, y - .5, y - .44, -.1, 1.0, 'wood', 0x8a7050); lv() == 2 and [rod((x, y - .45, .95), (x, y - .1, 1.7), .025, 'metal', 0x50565b, 4) for x in (-4, 0, 4)]; lv() and [bx(x - .3, x + .3, y - .16, y - .06, 1.55, 1.85, 'lamp', 0xfff0d0) for x in (-4, 0, 4)]
    if lv(): [rod((x, .2, -3.2), (x, 8.4, -.3), .09, 'wood', 0x7a6248, 4) for x in (-4.4, 4.4)]


@model('sign_gas', reach=2)
def sign_gas():
    """A price tower on two legs: 27 m. Pictures: a badge 6 by 6 at y 20.4, prices 6 by 3 at 16.6 and 13.2; z .5."""
    for x in (-2.2, 2.2): bx(x - .3, x + .3, -.5, 27, -.3, .3, 'metal', 0xe4e6e8, 'b')
    for y, h, c in ((20.4, 6, 0xf08a24), (16.6, 3, 0x2a2c32), (13.2, 3, 0x2a2c32)): bx(-3.2, 3.2, y - .1, y + h + .1, -.48, .48, 'metal', c)
    if lv(): bx(-3.3, 3.3, 26.7, 27.3, -.55, .55, 'neon', 0xff9a3a); bx(-3.3, 3.3, 12.6, 12.9, -.55, .55, 'neon', 0xff9a3a); bx(-2.9, 2.9, 0, .7, -.8, .8, 'stone', 0x8a7a66, 'b')


@model('sign_disc', reach=2)
def sign_disc():
    """One fat pole, a round badge and a long box under it: 24 m. Pictures: badge 6 by 6 at y 17.6, z .62; box 8.4 by 2.6 at y 14.2, z .52."""
    n = 26 if lv() == 2 else 14 if lv() else 8; cyl(0, 0, -.5, 14.4, .55, 12 if lv() else 5, 'metal', 0x2f8f86, .42)
    with at(0, 20.6, 0): poly([(math.cos(i * TAU / n) * 3.5, math.sin(i * TAU / n) * 3.5) for i in range(n)], -.6, .56, 'metal', 0xf4f1ea, edge=0x2f8f86, back=True)
    bx(-4.4, 4.4, 14, 17, -.5, .5, 'metal', 0x23303a)
    if lv(): pipe([(math.cos(a) * 3.6, 20.6 + math.sin(a) * 3.6, .5) for a in np.linspace(0, TAU, n + 1)[:-1]], .1, 'neon', 0x46f0d8, 4, closed=True); bx(-4.5, 4.5, 13.8, 14, -.55, .55, 'neon', 0x46f0d8)


@model('sign_motel', reach=2)
def sign_motel():
    """The Googie tower of a motel: crossed fins, an arrow with bulbs, a star. Pictures: blade 1.9 by 7.6 at x -1.55, y 9.6, z .36; box 7 by 1.75 at y 7.2; small box 4 by 1 at y 5.6."""
    poly([(-2.7, -.4), (-1.9, -.4), (-.4, 18.6), (-2.9, 18.6)], -.3, .3, 'paint', 0xf4f1ea, back=True, tint=1); poly([(1.6, -.4), (2.2, -.4), (3.3, 13), (2.6, 13)], -.18, .18, 'metal', 0x2f3a44, back=True)
    bx(-3.6, 3.6, 7.0, 9.1, -.36, .36, 'metal', 0x1c4a52); bx(-2.1, 2.1, 5.4, 6.8, -.3, .3, 'metal', 0x2a2c32)
    arrow = [(-3.4, 9.3), (3.0, 9.3), (3.0, 12.6), (4.1, 12.6), (2.2, 15.4), (.3, 12.6), (1.4, 12.6), (1.4, 10.7), (-3.4, 10.7)]
    if lv():
        poly(arrow, -.2, .24, 'paint', 0xe8483a, back=True); P = [np.array(p, float) for p in arrow]
        for a, b in zip(P, P[1:] + P[:1]):
            for t in np.arange(.5, max(1, np.linalg.norm(b - a) / (.62 if lv() == 2 else 1.3))) / max(1, np.linalg.norm(b - a) / (.62 if lv() == 2 else 1.3)): q = a + (b - a) * min(1, t); cb(q[0], q[1] - .07, .3, .15, .15, .12, 'lamp', 0xffdc8a, 'k')
    else: qd((-3.4, 9.3, .2), (3, 9.3, .2), (3, 10.7, .2), (-3.4, 10.7, .2), 'neon', 0xe8483a); qd((1.4, 10.7, .2), (3, 10.7, .2), (3, 13.6, .2), (1.4, 13.6, .2), 'neon', 0xe8483a)
    for i in range(12 if lv() == 2 else 6 if lv() else 0): a = i * PI / (6 if lv() == 2 else 3); r = 1.5 if i % 2 else 2.2; rod((-1.6, 20.2, 0), (-1.6 + math.cos(a) * r, 20.2 + math.sin(a) * r, .3 * math.sin(i * 2)), .06, 'neon', 0xffc83a, 4, .015)
    ball(-1.6, 20.2, 0, .5, 'neon', 0xffe07a, 8 if lv() else 5, 5 if lv() else 3)


@model('mast_high', reach=2)
def mast_high():
    """The light mast of an interchange: 34 m with a crown of floodlights."""
    cyl(0, 0, -.5, 33.6, .34, 9 if lv() == 2 else 5 if lv() else 3, 'metal', 0xaeb4b8, .12, cap='')
    n = 8 if lv() == 2 else 6 if lv() else 0
    if lv(): turn([(.3, 33.1), (1.3, 33.4), (1.35, 33.55), (.3, 33.8)], 12 if lv() == 2 else 7, 'metal', 0x8d9398, cap='tb')
    for i in range(n): a = i * TAU / n; cb(math.cos(a) * 1.55, 33.1, math.sin(a) * 1.55, .55, .32, .55, 'metal', 0xc3c8cb, 'b'); cb(math.cos(a) * 1.55, 33.06, math.sin(a) * 1.55, .46, .05, .46, 'lamp', 0xffe2b0, 't')
    if not n: turn([(1.5, 33), (1.5, 33.4)], 5, 'lamp', 0xffe2b0)


@model('mast_solar', reach=1)
def mast_solar():
    """A post with a camera and a traffic sensor."""
    cyl(0, 0, -.3, 9, .13, 7 if lv() == 2 else 4, 'metal', 0xc3c8cb, .09)
    if lv(): cb(0, 8.4, .5, .3, .3, .7, 'paint', 0xf0f0ee); cb(0, 3.4, .2, .7, 1.1, .4, 'metal', 0xb9bdbf); 
    if lv() == 2: rod((0, 7.2, 0), (0, 7.2, 1.1), .04, 'metal', 0xb9bdbf, 5); qd((-.7, 6.0, .5), (.7, 6.0, .5), (.7, 6.8, -.1), (-.7, 6.8, -.1), 'glass', 0x16244a, both=True)


# ---------------------------------------------------------------- the Golden Glades

@model('pier_cap', reach=3)
def pier_cap():
    """The hammerhead under a flyover; its top, at y = 0, carries a deck 11 m wide along z. The shaft (pier_shaft) goes on under it."""
    P = [(-1.15, -4.2), (1.15, -4.2), (1.25, -3.2), (2.2, -1.9), (4.7, -1.15), (4.7, -.25), (-4.7, -.25), (-4.7, -1.15), (-2.2, -1.9), (-1.25, -3.2)]; poly(P, -1.0, 1.0, 'concrete', 0xcfc9bb, edge=0xc2bcae, back=True)
    if lv(): [cb(x, -.25, 0, .9, .25, 1.2, 'concrete', 0xa8a396, 'b') for x in (-3, 0, 3)]


@model('pier_shaft', reach=2)
def pier_shaft():
    """One metre of a pier, to be stretched; fluted on its broad sides."""
    w, d = 1.15, 1.0
    if lv() == 2: plan([(-w, -.55), (-.8, -d), (-.32, -d), (-.32, -.8), (.32, -.8), (.32, -d), (.8, -d), (w, -.55), (w, .55), (.8, d), (.32, d), (.32, .8), (-.32, .8), (-.32, d), (-.8, d), (-w, .55)], 0, 1, 'concrete', 0xcbc5b7, cap='', smooth=20, ao=0)
    else: plan([(-w, -.6), (-.8, -d), (.8, -d), (w, -.6), (w, .6), (.8, d), (-.8, d), (-w, .6)], 0, 1, 'concrete', 0xcbc5b7, cap='', smooth=20, ao=0)


@model('uplight', reach=.5)
def uplight():
    """The coloured floodlight at the foot of a pier."""
    if lv(): cb(0, 0, 0, .7, .25, .5, 'metal', 0x3a3f44); cb(0, .25, .05, .6, .12, .4, 'lamp', 0xffffff, 'b', tint=1)
    else: cb(0, 0, 0, .7, .37, .5, 'lamp', 0xffffff, 'b', tint=1)


# ---------------------------------------------------------------- the commuter line. Along x; rails at y = 0

@model('rail', reach=.6)
def rail():
    """Ten metres of two tracks on ballast."""
    P = [(-4.6, -1.3), (-3.6, -.22), (3.6, -.22), (4.6, -1.3)]
    with at(0, 0, 0, PI / 2): poly([(-a, b) for a, b in P][::-1] if 0 else P, -5, 5, 'asphalt', 0x9a9288, edge=0x9a9288)
    for z in (-2, 2):
        for s in (-.72, .72): bx(-5, 5, -.16, 0, z + s - .035, z + s + .035, 'metal', 0x8a6a56, 'blr'); lv() == 2 and qd((-5, .002, z + s + .03), (5, .002, z + s + .03), (5, .002, z + s - .03), (-5, .002, z + s - .03), 'chrome', 0xc8ccd0)
        if lv(): [cb(-5 + (i + .5) * (.62 if lv() == 2 else 1.25), -.24, z, .24, .1, 2.5, 'concrete', 0xb8b2a6, 'b') for i in range(16 if lv() == 2 else 8)]


@model('rail_gate', reach=1)
def rail_gate():
    """A signal beside the line."""
    cyl(0, 0, -1, 5.4, .09, 7 if lv() else 3, 'metal', 0xb9bdbf); cb(0, 4.1, .12, .55, 1.5, .25, 'metal', 0x1c1f22); cb(0, 0 - .9, -.6, .9, 1.7, .6, 'metal', 0xc3c8cb)
    for y, c in ((5.1, 0x2a6a3a), (4.7, 0x6a5a1a), (4.3, 0xff3a2a)): cb(0, y, .26, .24, .24, .05, 'neon', c, 'k')


def coach(L, cab=False, seed=0):
    """A double-decker coach, wheels on the rails at y = 0, along x; white with the copy's colour along its belly and a wave of teal."""
    h, w = 4.75, 1.45; x0, x1 = -L / 2 + .3, L / 2 - .3; n = round((x1 - x0 - 3) / 1.5); body, roof = 0xf2f4f4, 0xc9ced0
    for s in (1, -1):
        with at(0, 0, 0, 0 if s > 0 else PI):
            a, b = (x0, x1) if s > 0 else (-x1, -x0)
            with at(0, 0, w):
                win = [(1.35, .8), (3.05, .85)] if lv() else []
                Y = [.55, 1.25, 2.25, 2.95, 4.0, h - .3]; bands = [(Y[0], Y[1], 0xffffff, 1), (Y[1], Y[2], 0, 0), (Y[2], Y[3], body, 0), (Y[3], Y[4], 0, 0), (Y[4], Y[5], body, 0)]
                for lo, hi, c, t in bands:
                    if c: qd((a, lo, 0), (b, lo, 0), (b, hi, 0), (a, hi, 0), 'paint', c, tint=t)
                    else: qd((a, lo, 0), (a + 1.2, lo, 0), (a + 1.2, hi, 0), (a, hi, 0), 'paint', body); qd((b - 1.2, lo, 0), (b, lo, 0), (b, hi, 0), (b - 1.2, hi, 0), 'paint', body); qd((a + 1.2, lo, 0), (b - 1.2, lo, 0), (b - 1.2, hi, 0), (a + 1.2, hi, 0), 'room', 0x10181c, uv=(0, lo > 2, n, 1 + (lo > 2)), seed=seed)
                    if not c and lv() == 2: [bx(x - .06, x + .06, lo, hi, 0, .02, 'paint', 0x2a3036, 'ktb') for x in np.linspace(a + 1.2, b - 1.2, n + 1)]
                if lv():
                    for x in (-L * .27, L * .27): bx(x - .75, x + .75, .7, 2.7, .0, .03, 'paint', 0x1fa39a, 'k'); bx(x - .5, x + .5, 1.4, 2.5, .03, .04, 'glass', 0x10181c, 'k')
    roofp = [(w, h - .3), (w * .8, h - .05), (0, h + .08), (-w * .8, h - .05), (-w, h - .3)]
    V = [(x, y, z) for x in (x0, x1) for z, y in roofp]; face('paint', roof, V, [(i, 5 + i, 6 + i, 1 + i) for i in range(4)], smooth=50)
    for s, x in ((1, x1), (-1, x0)):
        P = [(x, .55, w), (x, .55, -w), (x, h - .3, -w), (x, h - .05, -w * .8), (x, h + .08, 0), (x, h - .05, w * .8), (x, h - .3, w)]; face('paint', body, P if s > 0 else P[::-1], [tuple(range(7))]); 
        if lv(): cb(x + s * .15, .6, 0, .35, 2.6, 1.3, 'rubber', 0x2a2c2e)
    bx(x0 + .5, x1 - .5, .35, .56, -1.2, 1.2, 'metal', 0x3a3e42, 't'); 
    for x in (-L * .36, L * .36):
        bx(x - 1.5, x + 1.5, .3, .62, -1.05, 1.05, 'metal', 0x2f3337)
        if lv(): [rod((x + a, .42, s * .72 - .06), (x + a, .42, s * .72 + .06), .42, 'metal', 0x54494a, 10 if lv() == 2 else 6, cap=True) for a in (-1, 1) for s in (-1, 1)]
    if lv(): [cb(x, h, 0, 3.2, .3, 1.8, 'metal', 0xb0b6b9, 'b') for x in (-L * .25, L * .25)]


@model('train_car', reach=1.2)
def train_car(): coach(25.6)


@model('train_loco', reach=1.2)
def train_loco():
    """The engine, nose at +x."""
    L = 18; body = 0xffffff; P = [(-9, .6), (8.2, .6), (8.9, 1.1), (8.9, 2.5), (7.6, 4.35), (6.9, 4.7), (-8.8, 4.7), (-9, 4.5)]; poly(P, -1.48, 1.48, 'paint', body, back=True, tint=1)
    for s in (1, -1):
        with at(0, 0, 0, 0 if s > 0 else PI):
            e = 1 if s > 0 else -1; bx(-8.9 if s > 0 else -8.8, 8.8 if s > 0 else 8.9, .62, 1.15, 1.48, 1.5, 'paint', 0x1fa39a, 'k'); bx(-8.9 if s > 0 else -7.4, 7.4 if s > 0 else 8.9, 2.55, 2.85, 1.48, 1.5, 'paint', 0xf3c33a, 'k')
            if lv(): bx(e * 5.9 - .55, e * 5.9 + .55, 3.0, 4.1, 1.48, 1.51, 'glass', 0x10161a, 'k'); [bx(e * x - 1.1, e * x + 1.1, 3.1, 4.3, 1.48, 1.52, 'metal', 0x6a7076, 'k') for x in (-6.6, -3.6, -.6, 2.4)]
    qd((8.9, 2.6, 1.2), (8.9, 2.6, -1.2), (7.68, 4.28, -1.2), (7.68, 4.28, 1.2), 'glass', 0x10161a); 
    if lv() < 2: qd((8.93, 2.62, 1.2), (8.93, 2.62, -1.2), (7.71, 4.3, -1.2), (7.71, 4.3, 1.2), 'glass', 0x10161a)
    else: qd((8.93, 2.64, 1.15), (8.93, 2.64, -1.15), (7.72, 4.3, -1.15), (7.72, 4.3, 1.15), 'glass', 0x10161a)
    for z in (-.95, .95): cb(8.92, 1.5, z, .08, .26, .34, 'lamp', 0xfff4dc)
    cb(7.5, 4.55, 0, .5, .3, .6, 'lamp', 0xfff4dc)
    for x in (-5.6, 5.6): bx(x - 2, x + 2, .3, .75, -1.1, 1.1, 'metal', 0x2f3337); lv() and [rod((x + a, .5, s * .72 - .06), (x + a, .5, s * .72 + .06), .5, 'metal', 0x54494a, 10 if lv() == 2 else 6, cap=True) for a in (-1.4, 0, 1.4) for s in (-1, 1)]
    bx(-2.6, 2.6, .25, .62, -1.2, 1.2, 'metal', 0x3a3e42); 
    if lv(): [cyl(x, 0, 4.7, 5.05, .6, 10, 'metal', 0x5a6066) for x in (-6.5, -4.6, -2.7)]; cb(1.5, 4.7, 0, 2.6, .35, 1.8, 'metal', 0x8a9094)


@model('platform', reach=2)
def platform():
    """Forty metres of station: a platform 1.2 m high, a butterfly roof on steel trees, benches, lamps and the name. Track side at -z. Board: 6.4 by 1.2 at y 4.15, z .95 (both ways)."""
    bx(-20, 20, -.4, 1.2, -2.6, 2.6, 'concrete', 0xcfc8ba, 'b'); bx(-20, 20, 1.2, 1.215, -2.6, -2.0, 'paint', YELLOW, 'bkflr')
    for x in np.arange(-16, 17, 8): rod((x, 1.2, 0), (x, 4.9, 0), .14, 'metal', 0x2f8f86, 8 if lv() == 2 else 4); [rod((x, 4.2, 0), (x, 5.75 if s > 0 else 5.35, s * 2.4), .08, 'metal', 0x2f8f86, 5 if lv() == 2 else 3) for s in (-1, 1)] if lv() else None
    for s, y in ((1, 5.9), (-1, 5.5)): P = [(-18.5, 5.0, 0), (18.5, 5.0, 0), (18.5, y, s * 3.1), (-18.5, y, s * 3.1)]; P = P[::-1] if s > 0 else P; qd(*[(a, b - .12, c) for a, b, c in P], 'paint', 0xf0ede4); qd(*P[::-1], 'metal', 0xc3d8d4); bx(-18.5, 18.5, y - .14, y + .06, s * 3.05, s * 3.15, 'metal', 0x2f8f86)
    if lv():
        for x in (-12, -4, 4, 12): bx(x - 1.2, x + 1.2, 4.62, 4.7, -.12, .12, 'lamp', 0xfff0d8, 't'); bx(x - .9, x + .9, 1.6, 1.68, .6, 1.05, 'metal', 0x3a6f86); bx(x - .9, x + .9, 1.7, 2.1, .6, .64, 'metal', 0x3a6f86); [bx(x + k - .04, x + k + .04, 1.2, 1.6, .65, 1.0, 'metal', 0x50565b, 'tb') for k in (-.7, .7)]
        bx(-3.4, 3.4, 4.05, 5.45, 1.0 - .12, 1.0, 'metal', 0x1c4a52)
    if lv() == 2: railing((-20, 1.2, 2.5), (20, 1.2, 2.5), 1.05, 0x2f8f86, step=.3); [cb(x, 1.2, 1.4, .8, 1.8, .7, 'metal', 0x2f5fa8) for x in (-8.5, 8.5)]


# ---------------------------------------------------------------- wires, flags, dancers

@model('power', reach=2)
def power():
    """A steel pole of the power company, 33 m, wires across x at y 31, 27, 23, 3.4 m out on both sides (along z)."""
    cyl(0, 0, -.5, 33, .75, 12 if lv() == 2 else 7 if lv() else 4, 'metal', 0x8a6e5a, .28); cyl(0, 0, -.1, .5, 1.3, 10 if lv() else 4, 'concrete', 0xb5b1a6)
    for y in (31, 27, 23):
        for s in (-1, 1):
            rod((0, y + .5, 0), (s * 3.4, y + 1.2, 0), .14, 'metal', 0x8a6e5a, 6 if lv() == 2 else 3, .07)
            if lv(): rod((s * 3.4, y + 1.1, 0), (s * 3.4, y, 0), .09, 'paint', 0x6a8a86, 6 if lv() == 2 else 3)


@model('bigflag', leaf=True, reach=1)
def bigflag():
    """A flagpole of 30 m with a flag you see from the next county: stripes and a sun."""
    cyl(0, 0, -.3, 30, .24, 10 if lv() == 2 else 5, 'metal', 0xdfe3e4, .1); ball(0, 30.2, 0, .3, 'chrome', 0xe8c45a, 8, 5); n, m = (14, 10) if lv() == 2 else (7, 5) if lv() else (3, 5); W, H = 11.0, 6.4; V, F, C, S = [], [], [], []
    cols = [0xe8483a, 0xf6f1e6]
    for j in range(m):
        for i in range(n):
            c = cols[int(j * 5 / m) % 2] if not (i < n * .42 and j >= m * .4) else 0x1c3f8a
            for a, b in ((0, 0), (1, 0), (1, 1), (0, 1)): u, v = (i + a) / n, (j + b) / m; V.append((.2 + u * W, 29.6 - H + v * H - u * u * .8, math.sin(u * 6.5 + v * .8) * .55 * u)); C.append(lin(c)); S.append(.1 + .55 * u)
            k = len(V) - 4; F.append((k, k + 1, k + 2, k + 3))
    face('fabric', np.array(C), V, F, sway=np.array(S), smooth=60)
    if lv(): face('fabric', YELLOW, [(2.5 + math.cos(a) * .95, 27.65 + math.sin(a) * .95, .32) for a in np.linspace(0, TAU, 13)[:-1]], [tuple(range(12))], sway=.2)


@model('pennants', leaf=True, reach=.5)
def pennants():
    """Ten metres of little flags between two poles of 6 m (the second pole belongs to the next)."""
    cyl(-5, 0, -.2, 6.2, .07, 6 if lv() == 2 else 3, 'metal', 0xdfe3e4); V, F, C, S = [], [], [], []; n = 18 if lv() == 2 else 9 if lv() else 5; cols = [0xe8483a, 0xf6f1e6, 0x2f6fd8, 0xf3c33a]
    y = lambda u: 6.0 - 3.4 * u * (1 - u)
    for i in range(n): u, e = i / n, (i + .86) / n; k = len(V); V += [(-5 + 10 * u, y(u), 0), (-5 + 10 * e, y(e), 0), (-5 + 5 * (u + e), y((u + e) / 2) - 5.6 / n - .25, .08)]; F.append((k + 2, k + 1, k)); C += [lin(cols[i % 4])] * 3; S += [.05, .05, .42]
    face('fabric', np.array(C), V, F, sway=np.array(S)); pipe([(-5 + 10 * u, y(u), 0) for u in np.linspace(0, 1, 7 if lv() else 4)], .015, 'metal', 0x50565b, 3)


@model('dancer', leaf=True, reach=1)
def dancer():
    """The blow-up man who dances for the car dealer, 6 m tall. The wind does the dancing."""
    n = 10 if lv() == 2 else 6; k = 9 if lv() == 2 else 5; cb(0, 0, 0, .8, .55, .8, 'metal', 0x33383d); P = [(.12 * math.sin(t * 5), .5 + t * 4.7, .1 * math.sin(t * 3)) for t in np.linspace(0, 1, k)]; V, F, S = [], [], []
    def limb(path, r, col, s0, s1):
        V, F, S = [], [], []
        for i, p in enumerate(path):
            u = i / (len(path) - 1)
            for j in range(n): a = j / n * TAU; V.append((p[0] + math.cos(a) * r, p[1] + (0 if abs(path[-1][0] - path[0][0]) < 1 else math.sin(a) * r), p[2] + math.sin(a) * r)); S.append(s0 + (s1 - s0) * u)
        F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(path) - 1) for j in range(n)]; face('fabric', col, V, F, sway=np.array(S), tint=1, smooth=70)
    limb(P, .36, 0xffffff, .05, .95); top = P[-1]
    for i in range(9 if lv() else 4): a = i / (9 if lv() else 4) * TAU; face('fabric', 0xffffff, [(top[0] + math.cos(a) * .3, top[1], top[2] + math.sin(a) * .3), (top[0] + math.cos(a + .4) * .3, top[1], top[2] + math.sin(a + .4) * .3), (top[0] + math.cos(a) * .7, top[1] + .75, top[2] + math.sin(a) * .7)], [(0, 1, 2)], sway=np.array([.95, .95, 1]), tint=1)
    for s in (-1, 1): limb([(s * .3, 3.7, 0), (s * .9, 4.2, .1), (s * 1.5, 4.9, .0), (s * 2.0, 5.3, -.1)], .17, 0xffffff, .7, 1)
    if lv(): [face('paint', c, [(top[0] + x + dx * r, top[1] - y + dy * r, top[2] + .39) for dx, dy in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], sway=.93) for x, y, r, c in ((-.14, .45, .1, 0x15161a), (.14, .45, .1, 0x15161a), (0, .8, .13, 0xf4f1ea))]
