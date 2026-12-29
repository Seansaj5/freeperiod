"""Bal Harbour: the open-air shopping court, its department store and parking behind, sculptures, the marina office, the towers at the
old inlet's bridges and the white ribs that carry lights over the crossing. Fronts at z = 0."""
from city_a1a_kit import *
from city_a1a_town import spots, tube

TRAV, BLACK = 0xe6dac2, 0x1c1e22


def boutique(x, w, h, name, col=BLACK, let=0xe8d8b0, seed=0, awn=BLACK, frame=0xc8a868, z=0):
    """One shop front: a stone frame, tall glass, a lit case with dolls in coats, a small round-ended awning."""
    with at(x, 0, z):
        a, b = -w / 2 + .5, w / 2 - .5; slab(a, b, 0, .4, -.15, .12, 'stone', shade(TRAV, .8), .02); d = .95
        for p, q, s in ((a, -d, 0), (d, b, 1)):
            if lv(): qd((p, .4, -1.5), (q, .4, -1.5), (q, h, -1.5), (p, h, -1.5), 'lamp', (0xcdb28a, 0xb8a4a0, 0xa8b4b0, 0xd8c49a)[seed % 4]); reveal(p, .4, q, h, 1.5, 'plaster', 0xf6efe2); bars(p, q, .4, h, -.12, 0, 1, 1, .06, 'metal', frame, .07); lv() == 2 and [mannequin((p + q) / 2 + o, .4, -.8, (0x22242a, 0xc83a4a, 0xf0ece4, 0x2a4a8a, 0xd8a840)[(seed + i + s) % 5]) for i, o in enumerate((-.7, .6) if q - p > 2.6 else (0,))]
            else: qd((p, .4, .01), (q, .4, .01), (q, h, .01), (p, h, .01), 'lamp', 0xb8a488)
        pane(-d, d, 0, h, -.5, (1, 1), .1 * seed); lv() and bars(-d, d, 0, h - .5, -.5, -.42, 2, 1, .05, 'metal', frame, .08); lv() and reveal(-d, 0, d, h, .5, 'stone', TRAV, 'lrt')
        bx(a, b, h, h + .95, -.1, .1, 'stone', col, 'k'); words(name, .5, 'sign', let, 0, h + .5, .1, .05)
        if awn is not None: [awning(p + .1, q - .1, h + .02, 1.1, .5, awn, awn, 3, 0, 0, .22, frame=False, scallop=False) for p, q in ((a, -d), (d, b))]


def mannequin(x, y, z, c): turn([(.16, y + .02), (.03, y + .04), (.03, y + .7)], 6, 'chrome', 0xc8ccce, x, z, cap=''); turn([(.24, y + .65), (.2, y + 1.05), (.23, y + 1.45), (.08, y + 1.58)], 8, 'fabric', c, x, z, smooth=70); ball(x, y + 1.76, z, .1, 'plaster', 0xf4efe6, 6, 5, (.85, 1.2, .9))


def upper(w, d, y0, y1, seed=0):
    """The storey above: a travertine wall cut by long slots, plants hanging out of a trough."""
    n = max(2, round(w / 5)); facade(-w / 2, w / 2, y0, y1, [dict(x=-w / 2 + w * (i + .5) / n, y=y0 + 1.1, w=w / n - 1.1, h=y1 - y0 - 2.2, k='shop', frame=0xc8a868, transom=0, seed=hashy(i, seed)) for i in range(n)], 'stone', TRAV); slab(-w / 2, w / 2, y0 - .1, y0 + .35, 0, 1.0, 'stone', shade(TRAV, 1.04), .03)
    if lv() == 2: [greens(x, y0 + .3, .7, 2.6, .55, 0xe8408a if i % 3 == 0 else None, 44) for i, x in enumerate(np.arange(-w / 2 + 1.5, w / 2 - 1, 2.6))]
    elif lv(): bush_row(-w / 2 + .3, w / 2 - .3, .65, .55, .6, 0x4a7a32, y0 + .3)
    for q in 'lrk':
        with side(q, w, d): L = w if q == 'k' else d; facade(-L / 2, L / 2, 0, y1, [], 'stone', shade(TRAV, .97))
    parapet(-w / 2, w / 2, -d, 0, y1 - .6, .6, .3, 'stone', TRAV); lv() == 2 and [ac(x, y1 - .6, -d * .5, 1.8, 1.2, 1.6) for x in np.linspace(-w * .3, w * .3, 3)]


@model('bh_wing')
def bh_wing():
    """Six boutiques under a storey of galleries. 38 wide."""
    w = 38; [boutique(-w / 2 + w / 6 * (i + .5), w / 6, 3.9, n, c, l, i, a) for i, (n, c, l, a) in enumerate((('LUNARE', BLACK, 0xf0e0b8, BLACK), ('Corvane', 0xf4f0e8, 0x2a2c30, 0x7a1f2a), ('AMBERLY', 0x1f3f3a, 0xe8d8a8, 0x1f3f3a), ('Tessaro', BLACK, 0xffffff, BLACK), ('MIREILLE', 0xe8c0b8, 0x4a2a2a, 0xe8c0b8), ('Oro & Figlio', 0x3a2a1c, 0xf0c860, 0x3a2a1c)))]
    bx(-w / 2, w / 2, 4.85, 5.1, -.2, .1, 'stone', TRAV, 'k'); upper(w, 15, 5.1, 10.2, 1)


@model('bh_wing2')
def bh_wing2():
    """Four wide boutiques, a café with a terrace on top of them. 36 wide."""
    w = 36; [boutique(-w / 2 + w / 4 * (i + .5), w / 4, 4.3, n, c, l, i + 1, a) for i, (n, c, l, a) in enumerate((('MAISON CORAIL', 0xf4f0e8, 0x2a2c30, 0x2f6a8a), ('Halden', BLACK, 0xffffff, None), ('SERAFINE', 0xb89a5a, 0xffffff, BLACK), ('Ondine', 0x24324a, 0xf0e8d8, 0x24324a)))]
    slab(-w / 2, w / 2, 5.2, 5.6, -15, .5, 'stone', TRAV, .04); railing((-w / 2 + .2, 5.6, .35), (w / 2 - .2, 5.6, .35), 1.0, 0x2a2c30)
    for q in 'lrk':
        with side(q, w, 15): L = w if q == 'k' else 15; facade(-L / 2, L / 2, 0, 5.2, [], 'stone', shade(TRAV, .97))
    with at(0, 5.6, -6): pane(-w / 2 + 3, w / 2 - 3, 0, 3.8, 0, (8, 1), .4); lv() and bars(-w / 2 + 3, w / 2 - 3, 0, 3.8, 0, .1, 12, 1, .07, 'metal', 0x2a2c30); [bx(s * (w / 2 - 3) - .1, s * (w / 2 - 3) + .1, 0, 3.8, -8.5, 0, 'stone', TRAV, 'b') for s in (-1, 1)]; slab(-w / 2 + 1.5, w / 2 - 1.5, 3.8, 4.2, -9, 3.4, 'plaster', 0xfaf6ee, .04); spots(-12, 12, 1.6, 3.8, 7, WARM)
    if lv(): [(cyl(x, -2.6, 5.6, 6.3, .04, 4, 'metal', 0x2a2c30), cyl(x, -2.6, 6.3, 6.35, .5, 8, 'stone', 0xffffff), cyl(x, -2.6, 6.3, 8.1, .03, 4, 'metal', 0xd8d8d8), turn([(1.4, 7.8), (.05, 8.4)], 8, 'fabric', 0xfaf6ec, x, -2.6, cap='b')) for x in np.linspace(-14, 14, 6)]


@model('bh_gate')
def bh_gate():
    """The way into the court: two travertine piers, a bronze beam with the name, palms and water seen through it. 24 wide."""
    for s in (-1, 1): a, b = sorted((s * 6.5, s * 12)); bx(a, b, 0, 11.4, -15, 0, 'stone', TRAV, 'b'); lv() and [bx(a, b, y, y + .06, 0, .03, 'stone', shade(TRAV, .8), 'k') for y in np.arange(1.2, 11, 1.2)]
    slab(-12, 12, 8.6, 10.6, .02, .9, 'metal', 0x4a3826, .05); words('BAL HARBOUR COURT', 1.15, 'neon', 0xffe0a8, 0, 9.6, .9, .1, far=True); bx(-6.5, 6.5, 0, .08, -15, 2, 'stone', 0xd8ccb4, 'b')
    bx(-1.8, 1.8, .08, .5, -14, -1, 'stone', shade(TRAV, .9), 'b'); qd((-1.5, .52, -1.3), (1.5, .52, -1.3), (1.5, .52, -13.7), (-1.5, .52, -13.7), 'pool', 0x2f9aa6); lv() and [jet(0, z, .5, 1.1, .08) for z in (-3, -6, -9, -12)]; lv() and [palmlet(s * 4.2, z, .1, 6.2, seed=z) for s in (-1, 1) for z in (-3, -8, -13)]; bx(-6.5, 6.5, 8.3, 8.5, -.6, -.4, 'lamp', LIGHT)


@model('bh_store', reach=3)
def bh_store():
    """The department store: windowless travertine with a relief of palms, one great window over the door. 44 wide."""
    w, d, H = 44, 34, 15; 
    for s in 'frkl':
        with side(s, w, d):
            L = w if s in 'fk' else d; facade(-L / 2, L / 2, 0, H, [dict(x=0, w=9, h=11.5, k='void')] if s == 'f' else [], 'stone', 0xefe6d2)
            if lv(): [bx(x - .12, x + .12, 1.2, H - 1.2, 0, .28, 'stone', 0xfaf4e4, 'kb') for x in np.arange(-L / 2 + 1, L / 2, 1.1 if lv() == 2 else 2.2) if s != 'f' or abs(x) > 5.4 and abs(abs(x) - 13.7) > 5.2]
    pane(-4.5, 4.5, 0, 11.5, -1.4, (3, 3), .2); reveal(-4.5, 0, 4.5, 11.5, 1.4, 'stone', 0xefe6d2, 'lrt'); lv() and bars(-4.5, 4.5, 0, 11.5, -1.4, -1.25, 6, 5, .07, 'metal', 0xc8a868); slab(-6, 6, 3.6, 3.95, -1, 3.2, 'metal', 0xc8a868, .04)
    for s in (-1, 1):  # palms cut in the stone
        for k in range(2):
            x = s * (11.6 + k * 4.4); bx(x - .16, x + .16, 1, 9.2 + k, .02, .3, 'stone', 0xfaf4e4, 'k')
            if lv(): [rod((x, 9.2 + k, .16), (x + math.cos(a) * 2.2, 9.2 + k + math.sin(a) * 2.0, .16), .16, 'stone', 0xfaf4e4, 4, .05) for a in np.linspace(-.5, PI + .5, 9)]
    words('ALDERIDGE', 1.6, 'neon', 0xfff0d0, 0, 13.2, .02, .12, far=True); parapet(-w / 2, w / 2, -d, 0, H - .8, .8, .3, 'stone', 0xefe6d2)


@model('art_ring', reach=1.5)
def art_ring():
    """A bronze ring five metres across, cut and pushed apart."""
    n = 28 if lv() == 2 else 14; P = [(math.cos(a) * 2.7, 3.3 + math.sin(a) * 2.7, (a / TAU - .5) * 1.8) for a in np.linspace(-1.35, TAU - 1.75, n)]; pipe(P, .42, 'metal', 0xc08a48, 10 if lv() == 2 else 6, cap=True); slab(-2.2, 2.2, 0, .35, -1.6, 1.6, 'stone', 0xd8d2c6)


@model('art_stones', reach=1.5)
def art_stones():
    """Six painted boulders, one on another, seven metres high."""
    y = 0
    for i, (r, h, c) in enumerate(((1.7, 1.5, 0xff5a8a), (1.3, 1.2, 0xffd23a), (1.45, 1.3, 0x3ac8d8), (1.1, 1.1, 0xff8a3a), (.95, 1.0, 0x8ad84a), (.6, .8, 0xd86aff))): ball((hashy(i) - .5) * .5, y + h / 2, (hashy(i, 2) - .5) * .4, r, 'plaster', c, 10 if lv() == 2 else 7, 7 if lv() == 2 else 4, (1, h / r / 2 * 1.12, .9)); y += h


@model('art_ribbon', reach=1.5)
def art_ribbon():
    """A red steel ribbon standing on its toes."""
    n = 40 if lv() == 2 else 16; t = np.linspace(0, 1, n); V = []
    for a in t: p = np.array([math.sin(a * TAU * 1.25) * 2.4 * (1 - .3 * a), .1 + a * 7.2 - .9 * math.sin(a * TAU * 2), math.cos(a * TAU * 1.25) * 1.3]); w = np.array([math.cos(a * 5) * .55, .25, math.sin(a * 5) * .55]); V += [p - w, p + w]
    F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)]; face('paint', 0xe02a24, V, F, smooth=70); face('paint', 0xb81f1c, V, [f[::-1] for f in F], smooth=70); slab(-1.6, 1.6, 0, .2, -1.4, 1.4, 'stone', 0x4a4a4c)


@model('art_bird', reach=1.5)
def art_bird():
    """A bird of white marble and gold, six metres."""
    pipe([(0, .4, 0), (.3, 1.8, .1), (0, 3.2, .3), (-.6, 4.4, .2), (-.3, 5.6, .4), (.5, 6.1, .7)], lambda a: .62 - .5 * a if a < .9 else .1, 'stone', 0xfaf6ee, 10 if lv() == 2 else 6)
    for s in (-1, 1): V = [(0, 2.6, .1), (s * 2.6, 5.2, -.9), (s * 3.2, 4.2, -1.3), (s * 2.2, 3.1, -.8), (0, 1.6, 0)]; face('stone', 0xfaf6ee, V, [(0, 1, 2, 3, 4)], smooth=60); face('stone', 0xfaf6ee, V, [(4, 3, 2, 1, 0)], smooth=60)
    rod((.5, 6.1, .7), (1.3, 5.9, 1.0), .1, 'chrome', 0xe8b840, 5, .02); slab(-1.4, 1.4, 0, .5, -1.4, 1.4, 'stone', 0x3f4042)


@model('art_drop', reach=1.5)
def art_drop():
    """A mirror-bright drop in a shallow pool."""
    basin(0, 0, 7, 7, .35, .3, 0x5a5a5c, 0x2f8a96); n = 24 if lv() == 2 else 12; turn([(.3, .3), (1.6, 1.0), (2.0, 2.2), (1.6, 3.6), (.8, 5.0), (.3, 6.2), (.02, 7.2)], n, 'chrome', 0xe8eef0, cap='', smooth=80)


@model('rib', reach=3)
def rib():
    """One white rib of the crossing: a leaning mast with a curved arm that holds a line of light over the road below. 24 m high."""
    n = 16 if lv() == 2 else 8 if lv() else 5; P = [(0, 24 * t, -1.5 * math.sin(t * PI) - 0 + 7.5 * t ** 3) for t in np.linspace(0, 1, n)]; pipe(P, lambda t: .75 - .5 * t, 'plaster', 0xfdfdfb, 8 if lv() == 2 else 5, cap=True); pipe([(0, y, z + .8 - .5 * i / n) for i, (_, y, z) in enumerate(P)][1:], .07, 'neon', 0xff9ab0, 4); lv() and [rod((0, 23.4, 6.9), (s * .1, y, -4.5), .04, 'metal', 0xf0f2f2, 3) for s in (0,) for y in (1, 5, 9)]; bx(-1.1, 1.1, 0, 1.0, -5.4, 1.4, 'stone', 0xe0d6c4, 'b')


@model('bridge_tower', reach=2)
def bridge_tower():
    """One of the coral-stone towers at the ends of the old inlet's bridges: copper lantern, a dolphin in relief. 4 wide, 13 high."""
    c = 0xe9dcc0; bx(-2.1, 2.1, -3, 1.1, -2.1, 2.1, 'stone', shade(c, .9), 'b'); bx(-1.7, 1.7, 1.1, 8.2, -1.7, 1.7, 'stone', c, 'b'); slab(-2.0, 2.0, 8.2, 8.7, -2.0, 2.0, 'stone', 0xf6ecd4, .04)
    for a in (0, PI / 2, PI, -PI / 2):
        with at(0, 0, 0, a):
            lv() and [bx(s * 1.35 - .14, s * 1.35 + .14, 1.4, 7.9, 1.7, 1.86, 'stone', 0xf6ecd4, 'k') for s in (-1, 1)]; qd((-.55, 4.6, 1.72), (.55, 4.6, 1.72), (.55, 7.2, 1.72), (-.55, 7.2, 1.72), 'lamp', 0xffd9a0); lv() and bars(-.6, .6, 4.55, 7.25, 1.7, 1.82, 2, 4, .06, 'metal', 0x3f8a78)
            if lv() == 2: pipe([(-.8, 2.2, 1.8), (-.4, 2.9, 1.86), (.2, 3.1, 1.86), (.75, 2.6, 1.8)], lambda t: .06 + .16 * math.sin(t * PI), 'stone', 0x4fb0a8, 6)
    turn([(1.25, 8.7), (1.25, 10.6)], 8, 'lamp', 0xffe0a8, a0=PI / 8, cap='', smooth=20); lv() and [rod((math.cos(a) * 1.3, 8.7, math.sin(a) * 1.3), (math.cos(a) * 1.3, 10.6, math.sin(a) * 1.3), .08, 'metal', 0x3f8a78, 4) for a in np.linspace(0, TAU, 9)[:-1] + PI / 8]; turn([(1.6, 10.6), (1.1, 11.6), (.35, 12.4), (.06, 13.4)], 8, 'metal', 0x4fa08a, a0=PI / 8, cap='b', smooth=30)


@model('clubhouse')
def clubhouse():
    """The marina office: white boards, a lookout with a flag, a deck over the water side. 20 wide."""
    w, d = 20, 10; bx(-w / 2 - 1.5, w / 2 + 1.5, 0, .5, -d - 4, 3, 'deck', 0xb8946a, 'b')
    with at(0, .5, 0):
        for s in 'frkl':
            with side(s, w, d): L = w if s in 'fk' else d; n = round(L / 3.3); facade(-L / 2, L / 2, 0, 3.6, [dict(x=-L / 2 + L * (i + .5) / n, y=0 if (i == n // 2 and s in 'fk') else .7, w=2.2, h=2.6 if (i == n // 2 and s in 'fk') else 1.9, k='french' if (i == n // 2 and s in 'fk') else 'grid', rows=3) for i in range(n)], 'wood', 0xfaf8f4)
        hip(-w / 2, w / 2, -d, 0, 3.6, 2.4, 1.6, 0x7f98a0, kind='metal'); bx(-2.3, 2.3, 4.6, 8.4, -7.3, -2.7, 'wood', 0xfaf8f4, 'b'); [qd(*[(math.cos(a) * u + 2.33 * math.sin(a), y, -5 + 2.33 * math.cos(a) - u * math.sin(a)) for u, y in ((-1.9, 6.6), (1.9, 6.6), (1.9, 8.1), (-1.9, 8.1))], 'room', GLASS, uv=(0, 0, 2, 1), seed=.4) for a in (0, PI / 2, PI, -PI / 2)]; hip(-2.35, 2.35, -7.3, -2.7, 8.4, 1.5, .8, 0x7f98a0, kind='metal'); cyl(0, -5, 9.8, 14, .05, 4, 'metal', 0xf0f2f2); face('fabric', 0x2a5fa0, [(0, 12.6, -5), (1.9, 12.8, -5), (1.9, 13.8, -5), (0, 13.9, -5)], [(0, 1, 2, 3), (3, 2, 1, 0)], sway=[0, .4, .4, 0])
    railing((-w / 2 - 1.4, .5, 2.9), (-1.5, .5, 2.9), .95, 0xffffff); railing((1.5, .5, 2.9), (w / 2 + 1.4, .5, 2.9), .95, 0xffffff); words('HARBOUR MASTER', .42, 'metal', 0x24405a, 0, 3.75, .06, .05)
