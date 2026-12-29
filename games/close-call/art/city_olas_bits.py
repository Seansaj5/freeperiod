"""Small things of the boulevard: lamps, café terraces, planters, strings of light."""
from city_olas_kit import *

GREEN = 0x1f3a34


@model('lamp_olas')
def lamp_olas():
    """The boulevard's own lamp: a fluted iron post with two globes and a hanging basket."""
    n = {2: 10, 1: 5, 0: 3}[lv()]; turn([(.24, 0), (.24, .25), (.14, .45), (.1, 1.0), (.075, 3.9), (.11, 4.0), (.04, 4.5)], n, 'metal', GREEN)
    for s in (-1, 1):
        if lv() == 2: pipe([(0, 3.7, 0), (s * .3, 3.95, 0), (s * .55, 3.85, 0), (s * .6, 3.95, 0)], .025, 'metal', GREEN, 5)
        elif lv(): rod((0, 3.8, 0), (s * .6, 3.92, 0), .03, 'metal', GREEN, 3)
        ball(s * .6, 4.18, 0, .23, 'lamp', 0xffe4b8, *((10, 7) if lv() == 2 else (6, 4) if lv() else (4, 3)))
    if lv(): turn([(.05, 2.55), (.3, 2.8), (.32, 2.86)], 9 if lv() == 2 else 5, 'wood', 0x5a4632, .5, 0); rod((0, 3.2, 0), (.5, 3.2, 0), .018, 'metal', GREEN, 4); greens(.5, 2.84, 0, .5, .34, 0xe05a8a) if lv() == 2 else ball(.5, 2.98, 0, .3, 'leaf', 0xa05a6a, 5, 3)


@model('cafe_two')
def cafe_two():
    """A small round table and two chairs."""
    if lv() == 0: return bx(-.3, .3, .5, .75, -.3, .3, 'stone', 0xeae4d8, 'b')
    table(0, 0, 0, .36); chair(-.68, 0, PI / 2, 0, 0x2a4640, 0xd8b98a); chair(.68, 0, -PI / 2, 0, 0x2a4640, 0xd8b98a)


@model('cafe_four')
def cafe_four():
    """A table for four under a parasol whose cloth takes the copy's colour."""
    parasol(0, 0, 0, 1.5, WHITE, 2.7, tint=1, lit_=True)
    if lv(): table(0, .0, 0, .5); [chair(math.sin(a) * .85, math.cos(a) * .85, a + PI, 0, 0x3a3230, 0xe8dcc4, 'wood') for a in (.6, 2.2, 3.7, 5.3)]


@model('planter_box')
def planter_box():
    """A long box with a low clipped hedge: the edge of a café terrace. 2.4 m."""
    cb(0, 0, 0, 2.4, .5, .48, 'wood', 0x3f342a, 'b'); hedge(-1.16, 1.16, -.2, .2, .42, .48)
    if lv() == 2: [bx(x - .03, x + .03, .02, .5, .24, .26, 'metal', 0xb08a4a, 'kb') for x in (-1.1, 0, 1.1)]; [ball(-1.0 + i * .22, .9 + .05 * hashy(i), .12 * (hashy(i, 2) - .5), .055, 'leaf', 0xf4f0f4 if i % 3 else 0xe08ab0, 5, 3) for i in range(10)]


@model('urn')
def urn():
    """A stone urn with a small palm-like plant and flowers."""
    n = 12 if lv() == 2 else 6 if lv() else 4; turn([(.34, 0), (.34, .12), (.16, .25), (.18, .4), (.46, .75), (.5, .95), (.42, .95)], n, 'concrete', 0xe2d8c4); greens(0, .92, 0, .8, .42, 0xf08aa8) if lv() else ball(0, 1.1, 0, .45, 'leaf', 0x4a7a34, 4, 3)


@model('aboard')
def aboard():
    """A sandwich board with a chalked menu."""
    if lv() == 0: return bx(-.3, .3, 0, 1, -.1, .1, 'wood', 0x3a2c22, 'b')
    for s in (-1, 1):
        q = [(-.32, 0, s * .3), (.32, 0, s * .3), (.32, 1.05, s * .04), (-.32, 1.05, s * .04)]; qd(*(q if s > 0 else q[::-1]), 'wood', 0x2a2a28); qd(*[(x, y, z - s * .01) for x, y, z in (q[::-1] if s > 0 else q)], 'wood', 0x5a4030)
        if lv() == 2: [bx(-.22, -.22 + .28 + .16 * hashy(i), .78 - i * .13, .8 - i * .13, *sorted((s * (.115 + i * .032), s * (.125 + i * .032))), 'paint', 0xe8e4d8) for i in range(4)]


@model('festoon')
def festoon():
    """A string of lamps between two slim poles, 7 m along x."""
    [cyl(x, 0, 0, 3.5, .035, 6 if lv() == 2 else 3, 'metal', 0x2a2c2e) for x in (-3.5, 3.5)]; lv() == 2 and [cyl(x, 0, 0, .28, .3, 10, 'concrete', 0x8c8880) for x in (-3.5, 3.5)]; strand((-3.5, 3.45, 0), (3.5, 3.45, 0), .5, .42)


@model('festoon_wide')
def festoon_wide():
    """A string of lamps to hang across a side street, 14 m along x, from 5.6 m up."""
    strand((-7, 5.6, 0), (7, 5.6, 0), .9, .5, r=.055)


@model('valet')
def valet():
    """A valet's desk under its own umbrella."""
    cb(0, 0, 0, .8, 1.12, .5, 'wood', 0x5a3c28, 'b'); cb(0, 1.12, 0, .9, .05, .6, 'wood', 0x3a261a); parasol(0, -.6, 0, 1.0, 0x1f3a54, 2.5); lv() == 2 and words('VALET', .2, 'paint', 0xe8c878, 0, .62, .26, .01)


@model('arbor')
def arbor():
    """An arched gate at the head of a garden walk, with bougainvillea."""
    for s in (-1, 1): [rod((s * 1.2, 0, z), (s * 1.2, 2.2, z), .05, 'wood', 0xf4f0e6, 5 if lv() == 2 else 3) for z in (-.4, .4)]
    m = 9 if lv() == 2 else 5 if lv() else 3; A = [(math.cos(a) * 1.2, 2.2 + math.sin(a) * .9) for a in np.linspace(0, PI, m)]; [pipe([(x, y, z) for x, y in A], .05, 'wood', 0xf4f0e6, 5 if lv() == 2 else 3) for z in (-.4, .4)]
    # a climber: many small leaves and flowers lying roughly along the arch, thicker over the top, some hanging down the posts
    for i in range({2: 260, 1: 70, 0: 16}[lv()]):
        a = hashy(i, 1) * PI; post = hashy(i, 8) > .72; r = {2: .1, 1: .2, 0: .42}[lv()] * (.7 + .7 * hashy(i, 4)); out = np.array((math.cos(a) * .8, math.sin(a), (hashy(i, 2) - .5) * 1.1)); out /= np.linalg.norm(out)
        c = np.array((math.cos(a) * 1.24, 2.2 + math.sin(a) * .94, (hashy(i, 2) - .5) * .95)) + out * .13 * hashy(i, 5)
        if post: c = np.array(((1 if i % 2 else -1) * (1.2 + .12 * (hashy(i, 5) - .5)), .9 + 1.4 * hashy(i, 7), (hashy(i, 2) - .5) * .9))
        n = out + (np.array((hashy(i, 11), hashy(i, 12), hashy(i, 13))) - .5) * 1.3; n /= np.linalg.norm(n); u = np.cross(n, (hashy(i, 14) - .5, .3, hashy(i, 15) - .5)); u /= max(1e-6, np.linalg.norm(u)); v = np.cross(n, u)
        qd(*[tuple(c + u * x * r + v * y * r) for x, y in ((-1, 0), (0, -.7), (1, 0), (0, .7))], 'leaf', shade((0xd0428a, 0xe0609c, 0x4f8034)[int(hashy(i, 3) * 2.99)], .75 + .45 * hashy(i, 6)), both=True)


@model('fruit_kiosk')
def fruit_kiosk():
    """A flower stall on the pavement."""
    cb(0, 0, -.4, 2.6, .5, 1.0, 'wood', 0x3f6a5a, 'b'); cb(0, .5, -.75, 2.6, .35, .4, 'wood', 0x3f6a5a, 'b'); [column(x, z, 0, 2.5, .04, 0x2a4640, 'metal', True) for x in (-1.35, 1.35) for z in (-1.0, .5)]; awning(-1.6, 1.6, 2.9, 1.2, .5, 0xf8f2e4, 0x3f7a62, .3, 0, 0, .2, False); qd((-1.6, 2.9, 0), (1.6, 2.9, 0), (1.6, 2.5, -1.3), (-1.6, 2.5, -1.3), 'fabric', 0xf8f2e4, both=True)
    if lv(): [(cyl(-1.05 + (i % 5) * .52, -.05 if i < 5 else -.72, .5 if i < 5 else .85, .75 if i < 5 else 1.1, .13, 6, 'metal', 0x9da3a8), ball(-1.05 + (i % 5) * .52, .95 if i < 5 else 1.32, -.05 if i < 5 else -.72, .24, 'leaf', (0xf0c030, 0xe8487a, 0xf4f0f4, 0xb050c0, 0xf07a30)[(i * 2 + i // 5) % 5], 6, 4)) for i in range(10)]; cb(0, 2.4, 0, .2, .2, .2, 'lamp', SOFT)


@model('blade_olas')
def blade_olas():
    """A little board on an iron arm, hung across the pavement; the picture on it comes from the atlas."""
    rod((0, .78, 0), (0, .78, 1.12), .018, 'metal', IRON, 5 if lv() == 2 else 3); cb(0, 0, .72, .05, .7, .7, 'wood', 0x26302e)
    if lv() == 2: pipe([(0, .5, .02), (0, .62, .14), (0, .76, .3)], .012, 'metal', IRON, 4); [rod((0, .7, z), (0, .78, z), .008, 'metal', IRON, 3) for z in (.45, .99)]; bx(-.032, .032, -.03, 0, .36, 1.08, 'metal', 0xb08a4a); bx(-.032, .032, .7, .73, .36, 1.08, 'metal', 0xb08a4a)


@model('bulb_out')
def bulb_out():
    """A planted island in the row of parking bays: stone kerb, dark soil. 5.3 by 2.6."""
    for a in ((-2.65, 2.65, -1.3, -1.12), (-2.65, 2.65, 1.12, 1.3), (-2.65, -2.47, -1.12, 1.12), (2.47, 2.65, -1.12, 1.12)): slab(a[0], a[1], -.1, .15, a[2], a[3], 'concrete', 0xd8cfbe, .02, 'b')
    qd((-2.5, .09, 1.15), (2.5, .09, 1.15), (2.5, .09, -1.15), (-2.5, .09, -1.15), 'sand', 0x5a4836)
