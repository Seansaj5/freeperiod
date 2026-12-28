"""Miami Beach away from Ocean Drive: apartment houses, towers, resorts, shops and villas. Part of city_beach.py."""
from city_beach_parts import *

GLASSRAIL = 'glass'


# ------------------------------------------------------------------------------------------------ apartments on the back streets

def flats_a(lv):
    """Three storeys of deco flats round an open stair."""
    w, d, n, h = 20, 16, 3, 3.1; W = Wall(rect(w, d), seed=.18); F = lambda x: W.find(x, 0); R = rnd(21); top = .3 + n * h
    for i in range(n):
        y = .3 + i * h if i else 0; e = .3 if i == 0 else 0; W.storey(y, .3 + (i + 1) * h, [Win(F(s * x - 1.0), F(s * x + 1.0), .9 + e, 2.35 + e, n=2, rows=3) for s in (-1, 1) for x in (4.2, 7.9)] + [Win(F(-1.1), F(1.1), .1 + e, 2.5 + e, 'block' if i else 'door', n=2)] + sidewins(W, w, d, z0=-1.5, v0=.95 + e, v1=2.3 + e), WALL, floor=i)
        if lv: [W.band(F(s * 6.05 - 3.3), F(s * 6.05 + 3.3), .3 + i * h + 2.45, .3 + i * h + 2.57, 0, .55, 'plaster', TRIM, 'otbe') for s in (-1, 1)]
        if lv == 2: [W.band(F(s * 6.05 - 3.1), F(s * 6.05 + 3.1), .3 + i * h + k, .3 + i * h + k + .08, 0, .05, 'plaster', TEAL, 'otbe') for s in (-1, 1) for k in (.3, .5)]
    W.parapet(top, .8); bx(-2.1, 2.1, .3 + h - .2, top + 1.5, 0, .35, 'plaster', TRIM, 'bk') if lv == 0 else [bx(s * 1.75 - .35, s * 1.75 + .35, .2, top + 1.6, 0, .4, 'plaster', TRIM, 'bk') for s in (-1, 1)] + [bx(-1.4, 1.4, top + .4, top + 1.2, 0, .3, 'plaster', TRIM, 'bk')]
    if lv: bx(-1.9, 1.9, 2.95, 3.15, 0, 1.5, 'plaster', TRIM, 'k'); steps(0, 2.6, .3, 0, 2); bx(-1.9, 1.9, 3.0, 3.06, 1.5, 1.54, 'neon', CYAN, 'k')
    rooftop(w, d, top + .06, R); downpipe(W, W.find(w / 2, -d + 1), top)


def flats_b(lv):
    """Two storeys, motel fashion: open galleries, stairs outside, doors in a row."""
    w, d, n, h = 22, 11, 2, 3.0; W = Wall(rect(w, d), seed=.54); F = lambda x: W.find(x, 0); R = rnd(22); top = .2 + n * h
    for i in range(n):
        y = .2 + i * h; e = .2 if i == 0 else 0; W.storey(y - e, y + h, [q for x in (-8.6, -3.4, 1.8, 7.0) for q in (Win(F(x - .45), F(x + .45), .02 + e, 2.1 + e, 'win', n=1, rows=1, nosill=1), Win(F(x + 1.0), F(x + 3.0), .9 + e, 2.1 + e, n=2, rows=2))] + sidewins(W, w, d, z0=-1.5, v0=.95 + e, v1=2.2 + e), WALL, floor=i)
        if i and lv: W.band(F(-w / 2), F(w / 2), y - .2, y, 0, 1.6, 'plaster', TRIM, 'otbe'); W.rail(F(-w / 2), F(w / 2), y, 1.55, 'bars', 0xf0ece2)
        if lv == 2: [ac(x + 2, y + .55, .12, 0, .55) for x in (-8.6, 1.8)]
    bx(-w / 2, w / 2, top, top + .22, -d, 1.8, 'plaster', TRIM, 'b' if lv == 0 else ''); bx(-w / 2 + .2, w / 2 - .2, top + .22, top + .25, -d + .2, 1.6, 'concrete', GRAVEL, 'b')
    if lv:
        [column(-w / 2 + .2 + i * (w - .4) / 5, 1.5, 0, top, .09, 0xf0ece2, n if False else 0) for i in range(6)]
        for i in range(12): bx(w / 2 + .2 , w / 2 + 1.4, .2 + i * .25, .24 + i * .25, 1.4 - i * .3 - .3, 1.4 - i * .3, 'concrete', 0xc9c2b6, '')
        for x in (w / 2 + .2, w / 2 + 1.4): bar((x, .1, 1.3), (x, 3.1, -2.2), .06, .24, 'metal', 0xe8e4da); bar((x, 1.1, 1.3), (x, 4.1, -2.2), .04, .04, 'metal', 0xe8e4da)
        bx(-w / 2, w / 2, top + .06, top + .12, 1.8, 1.84, 'neon', PINK, 'k')
    rooftop(w, d, top + .25, R, hut=False)


def flats_c(lv):
    """A little Mediterranean house of four flats, with a tiled roof and a porch of arches."""
    w, d, h = 18, 14, 3.1; W = Wall(rect(w, d), seed=.27); F = lambda x: W.find(x, 0); R = rnd(23); br = 0x5b3a26; S = 0xe8d6b6; top = .35 + 2 * h
    W.storey(0, .35 + h, [Win(F(s * 6 - 1.1), F(s * 6 + 1.1), .9, 2.7, 'arch', n=2, rows=3, frame=br, ring=S) for s in (-1, 1)] + [Win(F(-.8), F(.8), .35, 2.6, 'door', n=2, rows=3, frame=br)] + sidewins(W, w, d, z0=-1.5, v0=1.2, v1=2.5, frame=br), WALL)
    W.storey(.35 + h, top, [Win(F(x - .75), F(x + .75), .8, 2.3, n=2, rows=3, frame=br) for x in (-6.6, -3, 3, 6.6)] + [Win(F(-.8), F(.8), .05, 2.3, 'door', n=2, rows=3, frame=br)] + sidewins(W, w, d, z0=-1.5, v0=.9, v1=2.3, frame=br), WALL, floor=1); tiled(w, d, top, 2.4, .6)
    A = arcade(-3.6, 3.6, 2.4, .35, 3.0, 3, .85, seed=.4); bx(-3.6, 3.6, 0, .35, 0, 2.4, 'stone', 0xc9a27e, 'bk'); bx(-3.6, 3.6, 3.0, 3.2, 0, 2.45, 'plaster', S, 'k'); [bx(s * 3.6 - (.3 if s > 0 else 0), s * 3.6 + (.3 if s < 0 else 0), .35, 3.0, 0, 2.4, 'plaster', WALL, 'btkf', tint=1.0) for s in (-1, 1)]
    if lv: Wall([(-3.6, 0), (-3.6, 2.4), (3.6, 2.4), (3.6, 0)], False).rail(.01, 11.99, 3.2, -.05, 'bars', 0x2a2523); steps(0, 2.2, .35, 2.4, 2); bx(5.2, 6.4, top, top + 3.0, -9, -7.8, 'plaster', WALL, 'b', tint=1.0); bx(5.05, 6.55, top + 3.0, top + 3.2, -9.15, -7.65, 'tiles', ROOFTILE, '')
    if lv == 2: [bx(x + s * 1.02 - .24, x + s * 1.02 + .24, .35 + h + .8, .35 + h + 2.3, .0, .06, 'wood', 0x3f7f78, 'k') for x in (-6.6, -3, 3, 6.6) for s in (-1, 1)]


def slab(W, y, out, t=.22, col=TRIM, rail=None, u=None, railcol=0xf6f4ef, tint=0.0, h=1.05, open_=True):
    """A floor that reaches out all round, with its railing: one storey's balcony."""
    a, b = u or W.all; W.band(a, b, y - t, y, -.02, out, 'plaster', col, 'otb' if LV.now else 'ob', tint=tint)
    if LV.now and rail: W.rail(a, b, y, out - .05, rail, railcol, h)


def block_a(lv):
    """Eight storeys of the fifties: long balconies with coloured panels, a boomerang canopy."""
    w, d, n, h, g = 38, 16, 8, 3.05, 4.0; W = Wall(rect(w, d), seed=.33); F = lambda x: W.find(x, 0); R = rnd(24); top = g + (n - 1) * h; C = (0xf0a23c, 0x2fa6a0, 0xe5675a)
    W.storey(0, g, lobby(W, (-14, -10, -6, 6, 10, 14), .3, 3.2, 3.0) + [entrance(W, 0, .1, 4.0, 3.0)] + sidewins(W, w, d, z0=-3, v0=1.5, v1=2.8), 0xd8cdbb, 'stone', 0)
    for i in range(1, n):
        y = g + (i - 1) * h; W.storey(y, y + h, [Win(F(-17.6 + 4.4 * k + .25), F(-17.6 + 4.4 * k + 4.15), .04, 2.5, 'door', n=3) for k in range(8)] + sidewins(W, w, d, z0=-2, step=4.4), WALL, floor=i)
        W.band(F(-w / 2 + .2), F(w / 2 - .2), y - .2, y, 0, 1.5, 'plaster', TRIM, 'otbe')
        if lv:
            W.rail(F(-w / 2 + .2), F(w / 2 - .2), y, 1.45, 'glass' if i % 2 else 'bars', 0xf6f4ef)
            for k in range(8): W.band(F(-17.6 + 4.4 * k + .3), F(-17.6 + 4.4 * k + 1.5), y + .05, y + 1.0, 1.42, 1.48, 'paint', C[(i + k) % 3], 'oi') if (i + k) % 2 else None
    [bx(-17.6 + 4.4 * k - .12, -17.6 + 4.4 * k + .12, g, top, 0, 1.52, 'plaster', WALL, 'tbk', tint=1.0) for k in range(0, 9, 1 if lv else 4)]
    W.parapet(top, .9); bx(-6, 6, top, top + 4, -11, -4, 'plaster', WALL, 'b', tint=1.0); bx(-6.4, 6.4, top + 4, top + 4.25, -11.4, -3.6, 'plaster', TRIM, '')
    if lv: P = [(-7, 0), (-7, 3.4), (-2.5, 5.6), (2.5, 5.6), (7, 3.4), (7, 0)]; K = Wall(P, False); K.strip(0, K.len, 3.5, 3.85, 0, 'plaster', TRIM); Part_fan([(x, 3.85, z) for x, z in P[::-1]][::-1], 'plaster', TRIM, UP); Part_fan([(x, 3.5, z) for x, z in P[::-1]], 'plaster', TRIM, (0, -1, 0)); K.neon(0, K.len, 3.55, .01, CYAN); [rod((s * 4.6, 0, 3.4), (s * 3.6, 3.5, 3.4), .09, 'metal', 0xd9dcde) for s in (-1, 1)]
    rooftop(w, d, top + .06, R, hut=False, z=-1)


def block_b(lv):
    """Six storeys, square and plain, with stacked bay windows and a corner of glass block."""
    w, d, n, h, g = 24, 20, 6, 3.1, 3.8; W = Wall(rect(w, d, (0, 2.4, 0, 0)), seed=.66); F = lambda x: W.find(x, 0); R = rnd(25); top = g + (n - 1) * h; R1 = W.find(w / 2, -5)
    W.storey(0, g, lobby(W, (-9, -5.4, 1.8, 5.4), .1, 2.8, 2.8) + [entrance(W, -1.9, .05, 2.4, 2.7)] + sidewins(W, w, d, z0=-6, v0=1.5, v1=2.8), WALL)
    for i in range(1, n):
        y = g + (i - 1) * h; W.storey(y, y + h, [Win(F(7.6), R1, .9, 2.4, n=5, rows=2)] + [Win(F(x - 1.2), F(x + 1.2), .9, 2.4, n=3, rows=2) for x in (-9.2, -5, -.6, 3.8)] + sidewins(W, w, d, z0=-6), WALL, floor=i)
        if lv: W.band(F(-w / 2), R1 + .3, y + 2.5, y + 2.62, 0, .5, 'plaster', TRIM, 'otb'); W.band(F(-w / 2), R1 + .3, y + .2, y + .5, 0, .05, 'plaster', 0xd98a6a, 'otb') if lv == 2 else 0
    W.parapet(top, 1.0); W.band(F(-w / 2), R1, top + .3, top + .6, 0, .08, 'plaster', 0xd98a6a, 'otb') if lv else 0; awning(-10.6, 6.8, 3.65, .02, 1.6, .6, 0x3a6f8f); rooftop(w, d, top + .06, R)


# ------------------------------------------------------------------------------------------------ towers

def tower(lv, plan, n, h, g, out, col=TRIM, tint=1.0, rail='glass', bays=2.4, seed=.5, wallcol=0xe8ecec, crown=True, solid=None, every=1, wave=None, slabcol=TRIM):
    """Storeys of glass behind balconies that run all round. out(i): how far the floor of storey i reaches out."""
    W = Wall(plan, seed=seed); m = max(4, round(W.len / bays))
    step = 1 if lv else 3
    for i in range(0, n, step):
        y = g + i * h; k = min(step, n - i) * h
        if lv == 0:
            W.strip(0, W.len, y + .3, y + k, 0, 'room', 0x10181c, (0, i, m, i + min(step, n - i)), seed=seed); W.strip(0, W.len, y - .5, y + .3, out(i) * .7, 'plaster', slabcol, tint=tint)
            continue
        S = solid(W, i) if solid else []; wins = []; u = 0.0; cuts = sorted(S)
        for a, b in cuts: wins += [Win(u, a, .02, h - .24, 'pane')] if a - u > .5 else []; u = b
        if W.len - u > .5: wins.append(Win(u, W.len, .02, h - .24, 'pane'))
        y0 = y
        if lv == 2:
            for q in wins: W.strip(q.u0, q.u1, y, y + h - .2, 0, 'room', 0x10181c, (q.u0 / bays, i, q.u1 / bays, i + 1), seed=seed); c = max(1, round((q.u1 - q.u0) / (bays / 2))); [W.strip(q.u0 + (q.u1 - q.u0) * j / c - .03, q.u0 + (q.u1 - q.u0) * j / c + .03, y, y + h - .2, .05, 'metal', 0xdfe3e4) for j in range(1, c)]
        else:
            for q in wins: W.strip(q.u0, q.u1, y, y + h - .2, 0, 'room', 0x10181c, (q.u0 / bays, i, q.u1 / bays, i + 1), seed=seed)
        for a, b in cuts: W.strip(a, b, y, y + h, .02 if lv else 0, 'plaster', wallcol, tint=tint)
        if lv == 1: W.band(0, W.len, y - .22, y + (.42 if rail == 'solid' else .02), 0, out(i), 'plaster', slabcol, 'otb', tint=tint); (W.strip(0, W.len, y + .02, y + 1.0, out(i) - .05, 'glass', 0xbfd8d6) if rail == 'glass' else W.band(0, W.len, y + .95, y + 1.03, out(i) - .08, out(i) - .02, 'metal', 0xf2f2ee, 'o') if rail != 'solid' else 0)
        else: slab(W, y, out(i), .22, slabcol, rail, tint=tint)
    top = g + n * h; W.band(0, W.len, top - .2, top + .9, -.3, out(n), 'plaster', slabcol, 'oti' + ('b' if lv else ''), tint=tint); W.roof(top); return W, top


def podium(w, d, g, z=0.0, col=0xd8cdbb, r=3.0, door=True, shops=()):
    W = Wall(rect(w, d, (r, r, 0, 0), z=z), seed=.21); F = lambda x: W.find(x, z); W.storey(0, g, ([entrance(W, 0, .1, 5.0, 3.6, z=z)] if door else []) + lobby(W, shops, .1, 3.2, 3.4, z) + sidewins(W, w, d, z0=z - 5, v0=1.6, v1=3.0), col, 'stone', 0); W.band(*W.all, g - .1, g + .35, -.3, .3, 'plaster', TRIM, 'otb'); W.roof(g + .35, 'stone', 0xcfc2b2, d=-.3)
    if LV.now: W.rail(W.find(-w / 2, z - d + 1), W.find(w / 2, z - d + 1), g + .35, .2, 'glass'); W.neon(W.find(-w / 2, z - d + 1), W.find(w / 2, z - d + 1), g + .02, .3, CYAN)
    return W


def oval(rx, rz, z, n=None, p=2.0):
    """An oval plan (p > 2: squarer), wound the way Wall wants it."""
    n = n or {2: 40, 1: 20, 0: 10}[LV.now]; out = []
    for i in range(n): a = TAU * i / n; c, s = math.cos(a), math.sin(a); out.append((-math.copysign(abs(s) ** (2 / p), s) * rx, z - math.copysign(abs(c) ** (2 / p), c) * rz))
    return out


def rear(W, x, w, zb, v1):
    """Windows in a back wall of width w round x. (Plans start in the middle of the back, so nothing may cross that.)"""
    if LV.now == 0: n = max(2, round(w / 7)); return [Win(W.find(x - .4, zb), W.find(x - w / 2 + .8, zb), .5, v1, 'pane', n=n), Win(W.find(x + w / 2 - .8, zb), W.find(x + .4, zb), .5, v1, 'pane', n=n)]
    c = 2 * max(1, round(w / 9)); s = w / c; at_ = [W.find(x - w / 2 + s * (j + .5), zb) for j in range(c)]; return [Win(u - 1.1, u + 1.1, .6, 2.6, n=2, rows=1, nosill=1) for u in at_]


def rooms_top(top, w, d, z, h=4.2, neon=CYAN):
    """Machines and a pool pavilion on the roof."""
    bx(-w / 2, w / 2, top, top + h, z - d / 2, z + d / 2, 'plaster', WALL, 'b', tint=.6); bx(-w / 2 - .5, w / 2 + .5, top + h, top + h + .3, z - d / 2 - .5, z + d / 2 + .5, 'plaster', TRIM, '' if LV.now else 'b')
    if LV.now: bx(-w / 2 - .52, w / 2 + .52, top + h + .08, top + h + .16, z - d / 2 - .52, z + d / 2 + .52, 'neon', neon, 'tb'); rod((w * .3, top + h, z), (w * .3, top + h + 6, z), .08, 'metal', 0xe0e2e4); ball(w * .3, top + h + 6, z, .16, 'neon', RED)
    if LV.now == 2: [ac(-w / 2 + 1.6 + i * 2.2, top + h + .3, z, 0, 1.3) for i in range(int(w / 2.6))]


def condo_a(lv):
    """An oval tower whose balconies ripple up its sides."""
    n, h, g = 24, 3.2, 5.0; podium(34, 24, g, shops=(-12, -8, 8, 12)); W, top = tower(lv, oval(13.5, 8.6, -12), n, h, g + .5, lambda i: 1.5 + .75 * math.sin(i * .52), rail='glass', seed=.35); rooms_top(top, 10, 7, -12)
    if lv: canopy(12, 3.6, 5.2, .4, 2.4, cols=4, floor=0, rail=None, neon=CYAN)


def condo_b(lv):
    """A white grid, deep square balconies, two thin slabs side by side."""
    n, h, g = 20, 3.15, 5.0; podium(36, 24, g, shops=(-13, -9, 9, 13), col=0xc9c4ba)
    for k, (x, m, z) in enumerate(((-8.2, n, -5.2), (8.2, n + 4, -8.2))):
        w, d = 14.4, 13.5; W = Wall(rect(w, d, x=x, z=z), seed=.2 + .5 * k); F = lambda q: W.find(x + q, z); step = 1 if lv else 3
        for i in range(0, m, step):
            y = g + .4 + i * h; kk = min(step, m - i); H = kk * h
            if lv == 0: W.storey(y, y + H, [Win(F(-6.4), F(6.4), .5, H - .3, 'pane', n=4), Win(W.find(x + w / 2, z - 2), W.find(x + w / 2, z - 11), .5, H - .3, 'pane', n=3), Win(W.find(x - w / 2, z - 11), W.find(x - w / 2, z - 2), .5, H - .3, 'pane', n=3)] + rear(W, x, w, z - d, H - .3), WALL, floor=i); continue
            W.storey(y, y + h, [Win(F(-7.2 + 3.6 * j + .15), F(-7.2 + 3.6 * j + 3.45), .03, 2.75, 'door', n=2) for j in range(4)] + [Win(W.find(x + s * w / 2, z - 2.4 - 3.2 * j) - 1.0, W.find(x + s * w / 2, z - 2.4 - 3.2 * j) + 1.0, .6, 2.6, n=2, rows=1) for s in (-1, 1) for j in range(3)] + [Win(W.find(x + q, z - d) - 1.1, W.find(x + q, z - d) + 1.1, .6, 2.6, n=2, rows=1) for q in (-4.8, 0, 4.8)], WALL, floor=i)
            W.band(F(-7.2), F(7.2), y - .26, y, 0, 1.7, 'plaster', TRIM, 'otb' if lv == 2 else 'ob'); W.rail(F(-7.2), F(7.2), y, 1.6, 'glass')
        for j in range(5 if lv else 3): u = -7.2 + (3.6 if lv else 7.2) * j; bx(x + u - .13, x + u + .13, g + .3, g + .4 + m * h + .6, z, z + 1.76, 'plaster', TRIM, 'bk')
        top = g + .4 + m * h; W.parapet(top, .9); bx(x - 7.3, x + 7.3, top - .26, top + .6, z - .1, z + 1.76, 'plaster', TRIM, 'k'); bx(x - 3, x + 3, top, top + 3.6, z - 9, z - 4, 'plaster', TRIM, 'b')
        if lv: bx(x - 7.35, x + 7.35, top + .2, top + .3, z + 1.76, z + 1.8, 'neon', (PINK, VIOLET)[k], 'k')
    if lv: canopy(12, 3.6, 5.0, .4, .4, cols=4, floor=0, rail=None, neon=VIOLET)


def condo_c(lv):
    """A sail: the front bows out, the floors get shorter towards the top."""
    n, h, g = 26, 3.2, 5.0; podium(34, 23, g, shops=(-12, -8, 8, 12), col=0xd3c3b4); k = {2: 18, 1: 9, 0: 4}[lv]; tops = 0
    step = {2: 1, 1: 1, 0: 4}[lv]; parts = {2: 6, 1: 5, 0: 4}[lv]; per = math.ceil(n / parts)
    for q in range(parts):
        m = min(per, n - q * per); w = 27 - 2.6 * q
        if m <= 0: break
        x0, x1 = -13.5, -13.5 + w; P = [((x0 + x1) / 2, -18.5), (x0, -18.5)] + [(x0 + (x1 - x0) * i / k, -7 + 3.6 * math.sin(PI * i / k)) for i in range(k + 1)] + [(x1, -18.5)]
        core = lambda W, i, a=x0, b=x1: [(0.0, W.find(a, -14)), (W.find(b, -14), W.len)]
        W, top = tower(lv, P, m, h, g + .5 + q * per * h, lambda i: 1.5, rail='glass', seed=.1 + q * .13, solid=core)
        tops = top
    bx(-13.5, -4, tops, tops + 4.4, -18, -11, 'plaster', WALL, 'b', tint=.6)
    if lv: bx(-14.2, -13.5, g, tops + 8, -13.5, -12.3, 'plaster', TRIM, 'b'); bx(-14.24, -14.2, g + 1, tops + 7.6, -13.0, -12.8, 'neon', CYAN, 'r'); bx(-13.9, -13.8, g + 1, tops + 7.6, -12.3, -12.24, 'neon', CYAN, 'k'); ball(-13.85, tops + 8.2, -12.9, .2, 'neon', RED); canopy(12, 3.6, 5.2, .4, 2.0, cols=4, floor=0, rail=None, neon=PINK)


def condo_d(lv):
    """A slim point tower with corner balconies and a lit crown."""
    n, h, g = 30, 3.15, 5.0; podium(30, 24, g, shops=(-10, -6.4, 6.4, 10), col=0xbfb9ae); w, d, z = 19, 17, -4; W = Wall(rect(w, d, z=z), seed=.58); step = 1 if lv else 3; F = lambda x: W.find(x, z)
    for i in range(0, n, step):
        y = g + .4 + i * h; kk = min(step, n - i); H = kk * h; S = [(W.find(-w / 2, z - 5), F(-4.4)), (F(4.4), W.find(w / 2, z - 5)), (W.find(w / 2, z - d + 5), W.find(w / 2 - 5, z - d))]
        if lv == 0: W.storey(y, y + H, [Win(a, b, .6, H - .3, 'pane', n=3) for a, b in S] + [Win(F(-3.4), F(3.4), .6, H - .3, 'pane', n=3)] + rear(W, -2.4, 13, z - d, H - .3)[:1], WALL, floor=i); continue
        W.storey(y, y + h, [Win(a + .3, b - .3, .03, 2.75, 'door' if lv == 1 else 'thin', n=4, nosill=1) for a, b in S] + [Win(F(x - 1), F(x + 1), .5, 2.7, 'thin', n=2, rows=1, nosill=1) for x in (-2.4, 0.0, 2.4)] + [Win(W.find(s * w / 2, z - q) - .9, W.find(s * w / 2, z - q) + .9, .6, 2.6, n=2, rows=1, nosill=1) for s in (-1, 1) for q in (7, 10)] + [Win(W.find(q, z - d) - .9, W.find(q, z - d) + .9, .6, 2.6, n=2, rows=1, nosill=1) for q in (-7, -3.6, 2.4)], WALL, floor=i)
        for a, b in S: W.band(a, b, y - .24, y, 0, 1.6, 'plaster', TRIM, 'otbe' if lv == 2 else 'obe'); W.rail(a, b, y, 1.55, 'glass')
    top = g + .4 + n * h; W.parapet(top, 1.2)
    if lv: [bx(s * 3.9 - .2, s * 3.9 + .2, g + .4, top + 5, z, z + .5, 'plaster', TRIM, 'bk') for s in (-1, 1)]
    for q, y in enumerate((top + 1.2, top + 2.6, top + 4.0)): C = Wall(rect(12 - q * 2.4, 11 - q * 2.2, z=z - 3 - q * 1.1), seed=.9); C.storey(y - 1.4, y, [], TRIM, tint=0); C.roof(y); C.neon(*C.all, y - .12, .01, (AMBER, PINK, AMBER)[q], .07)
    if lv: rod((0, top + 4, z - 8.5), (0, top + 13, z - 8.5), .12, 'metal', 0xe0e2e4); ball(0, top + 13, z - 8.5, .2, 'neon', RED); canopy(11, 3.6, 5.2, .4, .5, cols=4, floor=0, rail=None, neon=AMBER)


# ------------------------------------------------------------------------------------------------ resorts

def resort_foot(w, h, name, neon, tube, col=0xe2d6c4, r=4.0, z=3.0, d=24, big=1.5):
    """The long low front of a resort: lobby glass, a drive-through canopy with the name on it."""
    lv = LV.now; W = Wall(rect(w, d, (r, r, 0, 0), z=z), seed=.29); F = lambda x: W.find(x, z); xs = [x for x in np.arange(-w / 2 + r + 3, w / 2 - r - 2, 4.6) if abs(x) > 6]
    W.storey(0, h, lobby(W, xs, .3, 3.8, h - 1.7, z, n=3) + [Win(F(-4.6), F(4.6), .1, h - 1.2, 'shop', n=8, rows=2, at=[0, .7], frame=0x8a7a5c, metal='metal', bulk=.05)] + sidewins(W, w, d, z0=z - 7, v0=1.5, v1=3), col, 'stone', 0); W.band(*W.all, h - .3, h + .5, -.4, .7, 'plaster', TRIM, 'otb'); W.roof(h + .5, 'stone', 0xd3c6b6, d=-.4); a, b = W.find(-w / 2, z - d + 1), W.find(w / 2, z - d + 1); W.neon(a, b, h - .2, .7, tube, .05)
    if lv: W.rail(a, b, h + .5, .55, 'glass')
    cw, cz = 22, z + 9.5; K, p, q = canopy(cw, 5.0, cz, .7, 3.4, cols=2, floor=0, rail=None, neon=neon, z0=z - .5, lamps=True, cr=.5, skip=0, stripes=None)
    if lv:
        for s in (-1, 1): lathe([(1.5, 0), (.55, 1.2), (.42, 2.6), (.7, 4.1), (1.9, 5.0)], sides(16, 8, 5), 'plaster', TRIM, Matrix.Translation((s * 6.4, 0, z + 6.2)), axis='y'); lamp_disc(s * 6.4, 4.98, z + 3, .3)
        letters(name, big, frame3((0, 5.95, cz - .25)), WHITE, neon, weight=.14); [bar((-width(name, big) / 2 + 1.0 + i * (width(name, big) - 2) / 4, 5.7, cz - .4), (-width(name, big) / 2 + 1.0 + i * (width(name, big) - 2) / 4, 6.2, cz - .3), .06, .06, 'metal', 0xcfd3d6) for i in range(5)]
        for i in range(7): lamp_disc(-9 + 3 * i, 4.98, cz - 2, .22)
        bx(-cw / 2 + 1, cw / 2 - 1, .0, .16, z, cz - .6, 'stone', 0xd9c3ab, 'kb')
    return W


def bent(w, d, bend, z, n):
    """The plan of a slab that curves: its middle lies bend behind (or before, if below 0) its ends."""
    f = lambda t: z - bend * math.sin(PI * t); return [(0, f(.5) - d)] + [(w * (t - .5), f(t) - d) for t in np.linspace(.5, 0, n // 2 + 1)[1:]] + [(w * (t - .5), f(t)) for t in np.linspace(0, 1, n + 1)] + [(w * (t - .5), f(t) - d) for t in np.linspace(1, .5, n // 2 + 1)[:-1]]


def crown_sign(name, x, y, z, h, tube):
    if LV.now == 0: return
    w = width(name, h); letters(name, h, frame3((x, y + .9, z)), WHITE, tube, weight=.16, deep=.2); [bar((x - w / 2 + w * i / 6, y, z - .3), (x - w / 2 + w * i / 6, y + h + .9, z - .12), .09, .09, 'metal', 0x9aa0a6) for i in range(7)]; bar((x - w / 2, y + 1.0, z - .12), (x + w / 2, y + 1.0, z - .12), .09, .09, 'metal', 0x9aa0a6); bar((x - w / 2, y + h + .7, z - .12), (x + w / 2, y + h + .7, z - .12), .09, .09, 'metal', 0x9aa0a6)


def resort_a(lv):
    """The grand curve: fourteen white storeys bent round their own garden."""
    w, n, h, g = 88, 14, 3.2, 6.6; resort_foot(w - 8, g, 'MONTCLARE', PINK, CYAN); k = {2: 26, 1: 14, 0: 7}[lv]; P = bent(w - 6, 14, 12, 0, k); zf = 0
    solid = lambda W, i: [(0.0, W.find(-(w - 6) / 2, -13)), (W.find((w - 6) / 2, -13), W.len)]
    W, top = tower(lv, P, n, h, g + .6, lambda i: 1.55, rail='solid' if lv < 2 else 'glass', bays=4.0, seed=.44, solid=solid); y = top
    a, b = W.find(-(w - 6) / 2 + 2, 0), W.find((w - 6) / 2 - 2, 0)
    if lv: [W.band(u - .14, u + .14, g + .6, top, 0, 1.5, 'plaster', TRIM, 'oe') for u in np.linspace(a, b, 19)]; W.neon(W.find(-(w - 6) / 2, -1), W.find((w - 6) / 2, -1), top + .5, 1.56, PINK, .08)
    bx(-11, 11, top, top + 5.4, -22, -14, 'plaster', WALL, 'b', tint=1.0); bx(-12, 12, top + 5.4, top + 5.8, -23, -13, 'plaster', TRIM, '' if lv else 'b'); crown_sign('MONTCLARE', 0, top + 5.8, -13.6, 3.0, PINK); rooftop(w * .7, 10, top + .1, rnd(31), hut=False, z=-14)


def resort_b(lv):
    """Two towers of different height joined by a glass bridge and a roof garden."""
    w, h, g = 90, 3.25, 6.6; resort_foot(w - 12, g, 'SOLANA BAY', CYAN, VIOLET, 0xd6cfc4)
    for k, (x, m) in enumerate(((-24, 24), (24, 18))):
        W, top = tower(lv, [(p + x, q) for p, q in oval(16.5, 8.0, -6, {2: 36, 1: 18, 0: 10}[lv], 3.4)], m, h, g + .6, lambda i: 1.6 if i % 6 else 2.3, rail='glass', bays=3.6, seed=.3 + .4 * k)
        with at(x): rooms_top(top, 14, 7, -6, neon=(CYAN, VIOLET)[k]); crown_sign('SOLANA', 0, top + 4.5, -2.2, 2.4, CYAN) if k == 0 else None
    y = g + .6 + 12 * h; bx(-10, 10, y, y + 4.2, -9, -3, 'room' if False else 'plaster', TRIM, 'lr' if lv else 'lrb'); B = Wall([(-10, -2.95), (10, -2.95)], False); B.strip(0, 20, y + .5, y + 3.7, .02, 'room', 0x10181c, (0, 0, 7, 1), seed=.4)
    if lv: bx(-10, 10, y + .2, y + .3, -2.95, -2.88, 'neon', CYAN, 'k'); bx(-10, 10, y + 3.9, y + 4.0, -2.95, -2.88, 'neon', VIOLET, 'k')


def resort_c(lv):
    """Terraces: the storeys step back on both sides, each with its own garden."""
    w, h, g = 90, 3.3, 6.6; resort_foot(w - 6, g, 'LAS TERRAZAS', AMBER, PINK, 0xe6d2b8, big=1.35); y = g + .6; zs = 0
    for q, (ww, m) in enumerate(((78, 3), (64, 3), (50, 3), (36, 4), (22, 4))):
        z = 0 - q * 1.2; W = Wall(rect(ww, 16 - q * 1.2, (2, 2, 0, 0), z=z), seed=.2 + q * .17); F = lambda x: W.find(x, z); c = max(2, round((ww - 4) / 4.4)); s = (ww - 4) / c
        for i in range(m if lv else 1):
            yy = y + i * h; H = h if lv else m * h; W.storey(yy, yy + H, [Win(F(-ww / 2 + 2 + s * (j + .5) - s * .42), F(-ww / 2 + 2 + s * (j + .5) + s * .42), .03 if lv else .4, H - .5, 'door' if lv else 'pane', n=3) for j in range(c)] + [Win(W.find(k * ww / 2, z - 7) - 2, W.find(k * ww / 2, z - 7) + 2, .4, H - .6, n=3, rows=1, nosill=1) for k in (-1, 1)] + rear(W, 0, ww, z - 16 + q * 1.2, H - .5), WALL, floor=q * 5 + i); a, b = W.find(-ww / 2, z - 3), W.find(ww / 2, z - 3); W.band(a, b, yy - .24, yy, 0, 1.6, 'plaster', TRIM, 'otb' if lv else 'o'); W.rail(a, b, yy, 1.52, 'glass' if i else 'solid', 0xf6f4ef)
        y += m * h; W.band(*W.all, y - .24, y + .9, -.3, .3, 'plaster', TRIM, 'otib' if lv else 'ot'); W.roof(y + .2, 'grass' if lv else 'concrete', 0x6f8f3f if lv else 0x8a9468)
        if lv: W.neon(W.find(-ww / 2, z - 3), W.find(ww / 2, z - 3), y + .5, .31, (AMBER, PINK)[q % 2], .06)
        if lv == 2: R = rnd(60 + q); [ball(k * (ww / 2 - R.uniform(1, 6)), y + .5, z - R.uniform(1.5, 12), R.uniform(.7, 1.3), 'leaf', R.choice((0x4d7a2a, 0x3f6a24, 0x6a8f3a, 0xc8457a)), .8, n=8, m=4, y0=-.4) for k in (-1, 1) for _ in range(9)]
    crown_sign('LAS TERRAZAS', 0, y + .9, -6, 2.2, AMBER)


def resort_d(lv):
    """A single thin slab, twenty storeys, with a vertical garden and a hole cut through it for the sky."""
    w, n, h, g = 88, 20, 3.2, 6.6; resort_foot(w - 20, g, 'MAREA', VIOLET, CYAN, 0xcfc6bb, big=2.0); ww, d = 58, 13; hole = (9, 15); step = 1 if lv else 3
    W = Wall(rect(ww, d, z=0), seed=.49); F = lambda x: W.find(x, 0); L = lambda x: W.find(x, -d)
    for i in range(0, n, step):
        y = g + .6 + i * h; k = min(step, n - i); H = k * h; gap = hole[0] <= i < hole[1]; c = 13
        if gap: Ws = [Wall(rect(20, d, x=s * 19), seed=.5 + s * .1) for s in (-1, 1)]; cs = [(-19, 20), (19, 20)]
        else: Ws, cs = [W], [(0, ww)]
        for U, (x, q) in zip(Ws, cs):
            c = round(q / 4.4); G_ = lambda p, U=U: U.find(p, 0); wins = [Win(G_(x - q / 2 + q * j / c + .25), G_(x - q / 2 + q * (j + 1) / c - .25), .04 if lv else .4, H - .5, 'door' if lv else 'pane', n=3) for j in range(c)]
            if lv: wins += [Win(U.find(x - q / 2 + q * (j + .5) / c, -d) - 1.3, U.find(x - q / 2 + q * (j + .5) / c, -d) + 1.3, .6, 2.6, n=2, rows=1, nosill=1) for j in range(c)]
            if not lv: wins += rear(U, x, q, -d, H - .5)
            U.storey(y, y + H, wins, WALL, floor=i, seed=.49); a, b = G_(x - q / 2), G_(x + q / 2); U.band(a, b, y - .24, y, 0, 1.6, 'plaster', TRIM, 'otb' if lv else 'o'); U.rail(a, b, y, 1.55, 'glass')
            if lv and not gap: [U.band(G_(x - q / 2 + q * j / c) - .12, G_(x - q / 2 + q * j / c) + .12, y - .24, y + h, 0, 1.5, 'plaster', TRIM, 'oe') for j in range(1, c)]
    y0, y1 = g + .6 + hole[0] * h, g + .6 + hole[1] * h; bx(-9, 9, y0 - .05, y0 + .02, -d, 0, 'stone', 0xd8cbb8, 'b'); bx(-9, 9, y1 - .3, y1, -d, 0, 'plaster', TRIM, 't')
    if lv:
        bx(-9.02, -8.96, y0 + .2, y1 - .3, .0, .1, 'neon', VIOLET, 'k'); bx(8.96, 9.02, y0 + .2, y1 - .3, 0, .1, 'neon', VIOLET, 'k'); bx(-9, 9, y1 - .36, y1 - .3, 0, .1, 'neon', VIOLET, 'k'); bx(-6, 6, y0 + .03, y0 + .4, -10, -3, 'pool', 0x2fc0cc, 'b')
        for s in (-1, 1): bx(s * 9 - .02, s * 9 + .02, y0, y1, -d, 0, 'plaster', WALL, 'tb', tint=1.0)
    top = g + .6 + n * h; W.parapet(top, 1.1); W.neon(F(-ww / 2), F(ww / 2), top + .6, .02, VIOLET, .07); bx(-8, 8, top, top + 4.6, -11, -4, 'plaster', WALL, 'b', tint=1.0); crown_sign('MAREA', 0, top + 4.6, -3.9, 3.0, VIOLET)
    G0 = rnd(77)
    if lv: # green fin on one end
        bx(ww / 2, ww / 2 + .6, g, top, -8.5, -4.5, 'plaster', TRIM, 'lb'); [ball(ww / 2 + .7, G0.uniform(g, top), G0.uniform(-8, -5), G0.uniform(.6, 1.1), 'leaf', G0.choice((0x4d7a2a, 0x3f6a24, 0x6a8f3a)), 1, n=sides(7, 4, 3), m=3) for _ in range(70 if lv == 2 else 28)]


# ------------------------------------------------------------------------------------------------ Sunset Harbour

def shopfront(W, x, w, y, h, z, awn=None, frame=0x33414a): return [Win(W.find(x - .9, z) - (w - 2.0) / 2, W.find(x - .9, z) + (w - 2.0) / 2, y, y + h, 'shop', n=max(2, round(w / 1.6)), rows=2, at=[0, .78], frame=frame, metal='metal'), Win(W.find(x + w / 2 - .6, z) - .5, W.find(x + w / 2 - .6, z) + .5, y, y + h, 'door', n=1, rows=2, at=[0, .78], frame=frame, metal='metal')]


def shops_a(lv):
    """Three shops in a row under one roofline, deco."""
    w, d, g = 24, 14, 4.6; W = Wall(rect(w, d), seed=.15); F = lambda x: W.find(x, 0); xs = (-8, 0, 8); W.storey(0, g, [q for x in xs for q in shopfront(W, x, 6.6, .1, 2.9, 0)] + sidewins(W, w, d, z0=-5, v0=2.0, v1=3.1), WALL); W.parapet(g, 1.0); R = rnd(41)
    for i, (x, c, t, ink) in enumerate(zip(xs, (CORAL, 0x2f7fa6, 0xe0a030), ('GELATO', 'BOOKS', 'CAFE'), (PINK, CYAN, AMBER))): awning(x - 3.6, x + 3.6, 3.35, .02, 1.7, .7, c); (letters(t, .62, frame3((x, 3.82, .1)), c, ink), bx(x - 3.8, x + 3.8, 3.55, 3.66, 0, .08, 'neon', ink, 'k')) if lv else None
    if lv: [bx(x - .25, x + .25, 0, g + 1.5, 0, .25, 'plaster', TRIM, 'bk') for x in (-11.75, -4, 4, 11.75)]; W.band(F(-w / 2), F(w / 2), g + .3, g + .42, 0, .08, 'plaster', TRIM, 'otb')
    rooftop(w, d, g + .06, R, hut=False)


def shops_b(lv):
    """A brick warehouse turned market hall with big steel windows."""
    w, d, g = 22, 15, 6.4; W = Wall(rect(w, d), seed=.6); F = lambda x: W.find(x, 0); W.storey(0, g, [Win(F(x - 2.2), F(x + 2.2), .5, 4.3, 'arch', n=4, rows=4, frame=0x23302f, ring=0xd8cdbb) for x in (-7.2, 7.2)] + [Win(F(-2.4), F(2.4), .05, 3.6, 'door', n=4, rows=2, frame=0x23302f, metal='metal')] + sidewins(W, w, d, z0=-2, v0=1.6, v1=3.8, ww=1.8, frame=0x23302f), 0xb4614a, 'brick', 0); W.parapet(g, .7, 0xb4614a, 0, slot='brick')
    bx(-4, 4, g + .6, g + 2.0, -.2, .1, 'brick', 0xb4614a, 'b'); R = rnd(42)
    if lv: letters('MERCADO', .85, frame3((0, g + .85, .1)), WHITE, AMBER); bx(-3.4, 3.4, 3.9, 4.05, 0, 2.2, 'metal', 0x2a3532, 'k'); [rod((s * 3.2, 4.05, 2.1), (s * 3.2, 5.6, .02), .03, 'metal', 0x2a3532) for s in (-1, 1)]; W.band(0, W.len, g - .25, g - .1, 0, .12, 'stone', 0xd8cdbb, 'otb')
    bx(-6, 6, g + .7, g + 2.4, -12, -5, 'metal', 0x51605d, 'b'); bx(-5.8, 5.8, g + 1.0, g + 2.1, -5, -4.96, 'lamp', 0xffd9a0, 'k') if lv else None; rooftop(w, d, g + .06, R, hut=False, z=2)


def shops_c(lv):
    """Two storeys: a surf shop below, a terrace bar above."""
    w, d, g, h = 18, 14, 4.2, 3.4; W = Wall(rect(w, d, (2, 2, 0, 0)), seed=.85); F = lambda x: W.find(x, 0); R = rnd(43); W.storey(0, g, [Win(F(-7), F(-2), .1, 3.2, 'shop', n=4, rows=2, at=[0, .8], frame=TRIM, metal='metal'), Win(F(2), F(7), .1, 3.2, 'shop', n=4, rows=2, at=[0, .8], frame=TRIM, metal='metal'), Win(F(-1), F(1), .05, 2.8, 'door', n=2, frame=TRIM, metal='metal')] + sidewins(W, w, d, z0=-4, v0=1.6, v1=2.9), WALL)
    W.band(*W.all, g - .1, g + .2, -.2, .5, 'plaster', TRIM, 'otb'); W.roof(g + .2, 'deck', 0xb08a60, d=-.2); a, b = W.find(-w / 2, -d + 1), W.find(w / 2, -d + 1); W.neon(a, b, g + .05, .5, CYAN); W.rail(a, b, g + .2, .4, 'glass')
    U = Wall(rect(w - 5, 7, x=0, z=-6.5), seed=.4); U.storey(g + .2, g + h, [Win(U.find(-5.6, -6.5), U.find(5.6, -6.5), .05, 2.5, 'door', n=7)], TRIM, tint=0); bx(-w / 2 + 1, w / 2 - 1, g + h, g + h + .22, -d, -2.4, 'plaster', TRIM, '' if lv else 'b')
    if lv: [column(x, -2.8, g + .2, g + h, .1, TRIM) for x in (-7.4, -2.5, 2.5, 7.4)]; letters('SURF CO.', .8, frame3((0, g + .5, .62)), CORAL, CYAN); [umbrella_top(x, g + .2, -1.6, (CORAL, 0x2fa6a0)[i % 2]) for i, x in enumerate((-6, -2, 2, 6))]


def umbrella_top(x, y, z, col, r=1.35, h=2.3):
    """A parasol on a terrace that nobody gets near."""
    rod((x, y, z), (x, y + h, z), .03, 'wood', 0xd8c9a8); n = sides(8, 6, 4); P = [(x + math.cos(TAU * i / n) * r, y + h - .35, z + math.sin(TAU * i / n) * r) for i in range(n)]
    for i in range(n): a, b = P[i], P[(i + 1) % n]; face([b, a, (x, y + h + .15, z)], 'fabric', col if i % 2 else 0xf4efe4); face([a, b, (x, y + h + .15, z)], 'fabric', col if i % 2 else 0xf4efe4)


def villa_a(lv):
    """White and modern: boxes of glass, a roof that floats, a pool of light."""
    w, d = 20, 15; R = rnd(44); W = Wall(rect(12.5, d, x=-3.4), seed=.12); F = lambda x: W.find(x, 0); W.storey(0, 3.4, [Win(F(-8.8), F(-2.2), .2, 3.0, 'thin', n=4, frame=0x23282c), Win(F(.2), F(1.8), .1, 2.7, 'door', n=1, frame=0x8a5a35, metal='wood')] + sidewins(W, 12.5, d, z0=-2, v0=.8, v1=2.6) if False else [Win(F(-8.8), F(-2.2), .2, 3.0, 'thin', n=4, frame=0x23282c, nosill=1), Win(F(.2), F(1.8), .1, 2.7, 'door', n=1, frame=0x8a5a35, metal='wood')], TRIM, tint=0)
    V = Wall(rect(18, 10, x=.6, z=1.4), seed=.7); V.storey(3.4, 7.0, [Win(V.find(-7.6, 1.4), V.find(2.6, 1.4), .3, 3.0, 'thin', n=6, frame=0x23282c, nosill=1), Win(V.find(9.6, -2), V.find(9.6, -7), .4, 3.0, 'thin', n=3, frame=0x23282c, nosill=1), Win(V.find(-8.4, -7), V.find(-8.4, -2), .4, 3.0, 'thin', n=3, frame=0x23282c, nosill=1)], WALL); V.roof(3.4, 'wood', 0xa9774a, up=False)
    bx(-9.4, 10.8, 7.0, 7.35, -9.6, 2.6, 'plaster', TRIM, ''); bx(4.2, 9.4, 0, 3.4, -9, -.4, 'stone', 0xb9aa94, 'tb'); G2 = Wall([(4.6, -.38), (9.0, -.38)], False)
    if lv: G2.storey(0, 2.7, [Win(.1, 4.3, .05, 2.6, 'win', n=1, rows=5, frame=0x8a5a35, metal='wood')], 0xb9aa94, 'stone', 0); [lamp_disc(x, 3.38, .7) for x in (-7, -4, -1, 2)]; bx(-9.42, 10.82, 7.02, 7.08, 2.6, 2.63, 'lamp', 0xffd9a0, 'k'); bx(7.6, 8.1, 0, 3.4, .8, 1.3, 'plaster', TRIM, 'tb'); W.rail if False else None
    bx(-3.2, 4.8, 7.35, 7.4, -8, 0, 'concrete', GRAVEL, 'b')


def villa_b(lv):
    """A Mediterranean villa with a round stair tower."""
    w, d = 20, 14; R = rnd(45); br, S = 0x4a2f22, 0xe8d6b6; W = Wall(rect(13, d, x=-3.5), seed=.37); F = lambda x: W.find(x, 0); W.storey(0, 3.4, [Win(F(x - .9), F(x + .9), .5, 2.9, 'arch', n=2, rows=3, frame=br, ring=S) for x in (-8, -4.4)] + sidewins(W, 1, 1) * 0 + [Win(W.find(-10, -4 - 4 * k) - .8, W.find(-10, -4 - 4 * k) + .8, .9, 2.4, n=2, rows=3, frame=br) for k in range(2)], WALL); W.storey(3.4, 6.6, [Win(F(x - .8), F(x + .8), .1, 2.4, 'door', n=2, rows=3, frame=br) for x in (-8, -4.4, -.6)] + [Win(W.find(-10, -4 - 4 * k) - .8, W.find(-10, -4 - 4 * k) + .8, .9, 2.4, n=2, rows=3, frame=br) for k in range(2)], WALL, floor=1); tiled(13, d, 6.6, 2.2, .6, x=-3.5)
    V = Wall(rect(8, 10, x=6.6, z=-2.5), seed=.7); V.storey(0, 3.6, [Win(V.find(6.8, -2.5) - 2.1, V.find(6.8, -2.5) + 2.1, .1, 2.7, 'win', n=1, rows=4, frame=br, metal='wood', nosill=1)], WALL); tiled(8, 10, 3.6, 1.7, .5, x=6.6, z=-2.5)
    cyl(1.6, .2, 0, 8.2, 2.1, 'plaster', WALL, n=sides(16, 9, 6), tint=1.0, top=False); cyl(1.6, .2, 8.2, 8.4, 2.45, 'plaster', S, n=sides(16, 9, 6), bottom=True); cyl(1.6, .2, 8.4, 10.2, 2.5, 'tiles', ROOFTILE, 0, n=sides(16, 9, 6))
    if lv: D = Wall([(.8, 2.26), (2.4, 2.26)], False); D.storey(0, 3.2, [Win(.1, 1.5, .1, 2.7, 'arch', n=2, rows=3, frame=br, ring=S, deep=.1)], WALL); [bx(1.6 - .3, 1.6 + .3, 4 + k * 1.6, 5 + k * 1.6, 2.2, 2.3, 'room', 0x10181c, 'k') for k in range(2)]; W.balcony(F(-9.2), F(-3.2), 3.45, 1.2, 'bars', S, 0x2a2523); [bx(x - .06, x + .06, 2.3, 2.7, .1, .22, 'lamp', 0xffd9a0, 'k') for x in (-6.2, -2.4)]


def villa_c(lv):
    """A deco bungalow with round corners and a porthole."""
    w, d = 19, 14; R = rnd(46); W = Wall(rect(w, d, (3, 3, 0, 0)), seed=.91); F = lambda x: W.find(x, 0); W.storey(0, 3.8, [Win(W.find(-w / 2, -5), F(-3.2), 1.0, 2.6, n=6, rows=3), Win(F(2.4), W.find(w / 2, -5), 1.0, 2.6, n=6, rows=3), Win(F(-1), F(1), .2, 2.7, 'door', n=2)], WALL); W.parapet(3.8, .7); W.band(W.find(-w / 2, -6), W.find(w / 2, -6), 2.75, 2.92, 0, .9, 'plaster', TRIM, 'otbe')
    U = Wall(rect(10, 8, (2, 2, 0, 0), x=-2, z=-3), seed=.3); U.storey(3.86, 7.2, [Win(U.find(-7, -7), U.find(3, -7), 1.0, 2.4, n=7, rows=2)], WALL, floor=1); U.parapet(7.2, .5); U.band(U.find(-7, -8), U.find(3, -8), 6.4, 6.55, 0, .7, 'plaster', TRIM, 'otbe')
    if lv: W.neon(W.find(-w / 2, -6), W.find(w / 2, -6), 2.83, .9, PINK); [W.band(W.find(-w / 2, -6), W.find(w / 2, -6), k, k + .1, 0, .06, 'plaster', TEAL, 'otbe') for k in (.35, .6)]; W.rail(W.find(-w / 2, -9), W.find(w / 2, -9), 4.6, -.1, 'pipe'); steps(0, 2.4, .25, 0, 2); bx(-1.6, 1.6, 2.92, 3.06, 0, 2.2, 'plaster', TRIM, 'k'); [column(s * 1.3, 1.9, 0, 2.92, .09) for s in (-1, 1)]


def dockhouse(lv):
    """The dockmaster's house: boards, a hip roof, a lookout on top."""
    W = Wall(rect(9, 7), seed=.2); F = lambda x: W.find(x, 0); W.storey(.5, 3.6, [Win(F(-3.2), F(-1.2), 1.0, 2.3, n=2, rows=2), Win(F(-.5), F(.6), .05, 2.2, 'door', n=1), Win(F(1.4), F(3.6), 1.0, 2.3, n=2, rows=2)] + [Win(W.find(s * 4.5, -3.5) - 1.2, W.find(s * 4.5, -3.5) + 1.2, 1.0, 2.3, n=2, rows=2) for s in (-1, 1)], 0xeef0ec, 'wood', 0); bx(-6.2, 6.2, .2, .5, -8.2, 2.2, 'deck', 0xb08a60, 'b')
    with at(0, 0, 0): tiled_metal(9, 7, 3.6, 1.7, 1.8)
    U = Wall(rect(3.4, 3.0, z=-2.0), seed=.5); U.storey(5.0, 7.2, [Win(.3, U.len - .3, .9, 1.9, n=8, rows=1, nosill=1)], 0xeef0ec, 'wood', 0); tiled_metal(3.4, 3.0, 7.2, .9, .5, z=-2.0)
    if lv: [column(x, z, .5, 3.6, .07, TRIM, square=True) for x in (-5.8, -2, 2, 5.8) for z in (1.8,)]; Wall([(-6.1, -8), (-6.1, 2.1), (6.1, 2.1), (6.1, -8)], False).rail(.01, 12, .5, 0, 'bars', 0xf4f1ea) ; rod((3.4, 5, -3.5), (3.4, 11, -3.5), .05, 'metal', 0xe8eaea); ball(3.4, 11, -3.5, .12, 'neon', RED); letters('DOCKMASTER', .42, frame3((0, 3.2, 1.98)), 0x23405a, None); flag(-4.2, 4.0, -3.5, 5.0, CORAL); [cyl(x, 2.4, .5, .9, .32, 'rubber', 0x22252a) for x in ()]


def tiled_metal(w, d, y, rise, over, z=0.0, col=0x8fa7a6):
    """A hipped roof of standing-seam metal."""
    a, b = w / 2 + over, d / 2 + over; r = min(a, b) * .98; lx, lz = a - r, b - r; c = z - d / 2; T = y + rise; q = lambda X, Z, Y: (X, Y, c + Z); A, B, C, D = q(-a, b, y), q(a, b, y), q(a, -b, y), q(-a, -b, y); E, F, G_, H = q(-lx, lz, T), q(lx, lz, T), q(lx, -lz, T), q(-lx, -lz, T)
    for P in ((A, B, F, E), (B, C, G_, F), (C, D, H, G_), (D, A, E, H)): face(P, 'metal', col)
    face([D, C, B, A], 'wood', 0xe8e6de, (0, -1, 0))
    if LV.now == 2:
        for i in range(int(2 * a / .6)): x = -a + .3 + i * .6; t = min(1, (a - abs(x)) / r); [bar((x, y + .02, c + s * b), (x, y + rise * t + .02, c + s * (b - r * t)), .04, .05, 'metal', 0x7f9897) for s in (-1, 1)]
    if LV.now: bx(-a, a, y - .1, y + .02, c + b - .03, c + b + .03, 'plaster', TRIM, ''); bx(-a, a, y - .1, y + .02, c - b - .03, c - b + .03, 'plaster', TRIM, ''); bx(-a - .03, -a + .03, y - .1, y + .02, c - b, c + b, 'plaster', TRIM, ''); bx(a - .03, a + .03, y - .1, y + .02, c - b, c + b, 'plaster', TRIM, '')


def tiki(lv):
    """A thatched bar under strings of bulbs, on its own deck."""
    bx(-12, 12, 0, .3, -15, 0, 'deck', 0xa9815a, 'b'); c = -7.5; R = rnd(47); n = sides(18, 9, 6)
    if lv:
        bx(-4, 4, .3, 1.4, c - 2.5, c + 2.5, 'wood', 0x7a4f30, 'b'); bx(-4.3, 4.3, 1.4, 1.5, c - 2.8, c + 2.8, 'wood', 0xc79c68, ''); bx(-1.3, 1.3, 1.5, 3.0, c - .7, c + .7, 'wood', 0x5a3c2a, 'b'); [column(x, c + z, .3, 3.4, .13, 0x8a6240) for x in (-4.4, 4.4) for z in (-2.9, 2.9)]
        if lv == 2: [cyl(x + R.uniform(-.03, .03), c + z, 1.5 + .4 * k + .02, 1.76 + .4 * k, .045, 'glass', R.choice((0x3f8f5a, 0xb9702f, 0x9fd0dc, 0xc7404a)), .02, n=6) for k in range(3) for x in np.arange(-1.1, 1.2, .22) for z in (.78,)]; [(cyl(x, c + 3.6, .3, 1.05, .04, 'metal', 0x3a3a3a), cyl(x, c + 3.6, 1.05, 1.13, .2, 'wood', 0xc79c68)) for x in np.arange(-3.6, 3.7, 1.2)]
    cyl(0, c, 3.3, 4.5, 6.6, 'fabric', 0xb48d55, 4.1, n=n, top=False); cyl(0, c, 4.3, 6.8, 4.4, 'fabric', 0xc49d62, .15, n=n, top=False)
    if lv: cyl(0, c, 3.3, 3.34, 6.55, 'wood', 0x5a4028, n=n, bottom=True, top=False); cyl(0, c, 3.26, 3.3, 6.6, 'neon', PINK, n=n, top=False)
    if lv == 2: [face([(math.sin(a) * r, y, c + math.cos(a) * r), (math.sin(a + .09) * r, y, c + math.cos(a + .09) * r), (math.sin(a + .045) * (r + .12), y - .34, c + math.cos(a + .045) * (r + .12))][::-1], 'fabric', q) or face([(math.sin(a) * r, y, c + math.cos(a) * r), (math.sin(a + .09) * r, y, c + math.cos(a + .09) * r), (math.sin(a + .045) * (r + .12), y - .34, c + math.cos(a + .045) * (r + .12))], 'fabric', q) for r, y, q in ((6.6, 3.34, 0x9a7646), (4.4, 4.34, 0xa9834e)) for a in np.arange(0, TAU, .09)]
    P = [(-11.6, -.4), (11.6, -.4), (11.6, -14.6), (-11.6, -14.6)]
    for i in range(4 if lv else 0):
        a, b = np.array(P[i]), np.array(P[(i + 1) % 4]); rod((a[0], .3, a[1]), (a[0], 4.2, a[1]), .07, 'wood', 0x6b4a30)
        for t in np.linspace(0, 1, sides(15, 7, 0)): p = a + (b - a) * t; ball(p[0], 4.1 - .7 * math.sin(PI * t), p[1], .07, 'lamp', 0xffd08a, n=5, m=3)
        q = [a + (b - a) * t for t in np.linspace(0, 1, 7)]; [rod((q[j][0], 4.14 - .7 * math.sin(PI * j / 6), q[j][1]), (q[j + 1][0], 4.14 - .7 * math.sin(PI * (j + 1) / 6), q[j + 1][1]), .012, 'rubber', 0x222222, n=3) for j in range(6)]
    if lv: bx(-2.6, 2.6, 3.9, 4.8, c + 6.3, c + 6.42, 'wood', 0x3f2a1c, ''); letters('TIKI BAR', .6, frame3((0, 4.05, c + 6.44)), 0xf2d9a0, MINT)


def drystack(lv):
    """Motor boats on shelves, five wide and three high."""
    for i in range(6): x = -11.5 + i * 4.6; [bx(x - .15, x + .15, 0, 11, z - .15, z + .15, 'metal', 0x3a6ea8, 'tb') for z in ((-8.5, -4.5, -.5) if lv else (-.5,))]
    for i in range(5):
        for j in range(3):
            X, y = -9.2 + i * 4.6, .7 + j * 3.4
            if lv: [bx(X - 2.3, X + 2.3, y, y + .2, z - .1, z + .1, 'metal', 0xe0a030, 'lr') for z in (-7.6, -1.4)]
            if (i * 3 + j) % 7 != 3:
                with at(X, y + .2, -4.5): hull(6.6, 1.05, 1.15, (0xf6f4ef, 0xe5675a, 0x2fa6a0, 0xe0b040, 0x3a5fa8)[(i * 2 + j) % 5], rows=sides(8, 5, 3)); (bx(-.5, .5, 1.0, 1.7, -.6, .3, 'paint', 0xf6f4ef, 'b'), bx(-.2, .2, .5, 1.6, -3.7, -3.2, 'paint', 0x22262c, 'b')) if lv else None
    bx(-12.2, 12.2, 11, 11.35, -9.5, .5, 'metal', 0xe8e6e0, '' if lv else 'b')
    if lv: bx(-12.25, 12.25, 11.1, 11.2, -9.55, .55, 'neon', CYAN, 'tb'); bx(-8, 8, 11.35, 13.6, .1, .4, 'paint', 0x23405a, 'b'); letters('SUNSET MARINA', 1.05, frame3((0, 11.95, .42)), WHITE, CYAN)


def hull(L, W, H, col, stripe=None, rows=12, sheer=.35, flare=.22, deck=None, z0=None, bottom=0x2b3a4a, slot='paint', water=False):
    """A motor boat's hull, L long, W half its width, H high at the middle; bow at +z, keel at y = 0."""
    z0 = -L / 2 if z0 is None else z0; R = []; D = []
    for i in range(rows + 1):
        t = i / rows; z = z0 + L * t; b = W * (1 - max(0, (t - .42) / .58) ** 2.4) * (.93 + .07 * min(1, t * 5)); top = H * (1 + sheer * max(0, t - .3) ** 1.7 * 1.6); k = H * .55 * max(0, (t - .62) / .38) ** 2.2; ch = H * .38 + k * .75; rake = (L * .07) * max(0, (t - .7) / .3)
        q = [(-b, top, z + rake), (-b * (1 - flare * .3), top * .72 + ch * .28, z + rake * .7), (-b * (1 - flare), ch, z), (0, k, z - rake * .4), (b * (1 - flare), ch, z), (b * (1 - flare * .3), top * .72 + ch * .28, z + rake * .7), (b, top, z + rake)]; R.append(q); D.append(((-b, top, z + rake), (b, top, z + rake)))
    loft(R, slot, lambda i, j: (bottom if j in (2, 3) else (stripe if stripe and j in (1, 4) else col)), smooth=True)
    q = R[0]; Part_fan([q[i] for i in range(7)], slot, col, (0, 0, -1))
    if deck is not None:
        for i in range(rows): (a, b), (c, d) = D[i], D[i + 1]; o = np.array((0, -.04, 0)); face([np.array(a) + o, np.array(c) + o, np.array(d) + o, np.array(b) + o], *deck, UP)
    return R


BLOCKS = dict(flats_a=flats_a, flats_b=flats_b, flats_c=flats_c, block_a=block_a, block_b=block_b, condo_a=condo_a, condo_b=condo_b, condo_c=condo_c, condo_d=condo_d, resort_a=resort_a, resort_b=resort_b, resort_c=resort_c, resort_d=resort_d,
              shops_a=shops_a, shops_b=shops_b, shops_c=shops_c, villa_a=villa_a, villa_b=villa_b, villa_c=villa_c, dockhouse=dockhouse, tiki=tiki, drystack=drystack)
