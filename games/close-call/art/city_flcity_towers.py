"""The towers of downtown Fort Lauderdale: sails, prows and white ribbons, where Miami's are blocks. See city_downtown_kit.py.

They are seen from three kilometres away more often than from the pavement, so the coarsest level carries the shape, the
bands of windows and every light on the roof."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from city_downtown_kit import *
from city_downtown_towers import podium, around, roof, lattice, boom
import city_west_kit as west

TOWERS = {}
W_, WB = M('plaster', 0xf6f3ed, 1.0), M('plaster', 0xf6f3ed, 1.0, 0.0)  # take the copy's own colour
PB, SILVER, FRAME = M('paint', 0xf4f1ea, 0, 0), M('metal', 0xbcc3c8, 0, 0), M('metal', 0x39404a, 0, 0)
GOLD, SEA, SAND_ = M('lamp', 0xffc873), M('neon', 0x46e6d6), M('stone', 0xe2d5bd)


def tower(fn): TOWERS[fn.__name__.strip('_')] = model(fn); return fn


def letters(s, size, hue, x, y, z, lv, depth=.5, space=1.05, kind='neon'):
    """Raised letters in the current frame, legible from any distance."""
    west.LV[0] = lv; west.M[:] = [T_[-1].copy()]; west.words(s, size, kind, hue, x, y, z, depth if lv == 2 else .1, res=2, fat=.02, space=space, far=True)


def ribbons(ring, y, n, fh, lv, nu, band=None, out=1.3, lo=.35, hi=.35, step=2, under=True, soft=True):
    """A shaft with a balcony round every floor: slab edges, glass balustrades, rooms behind. ring: a function of the number of points."""
    m = band or WB
    if lv < 2: return rounds(ring(1 if lv else 0), y, n, fh, lv, m, lo + .15, hi + (.35 if lv else .25), nu, soft, None, step)
    A = ring(2); C = grow(A, -out); loft(C, y, C, y + n * fh, ROOM, soft, (nu, n))
    for j in range(n + 1):
        v = y + j * fh; loft(A, v - .28, A, v + .1, m, soft); cap(A, v - .28, m.dim(.86), False); G = grow(A, -.07)
        if j < 7: cap(A, v + .1, m)
        loft(G, v + .1, G, v + 1.08, PALE, soft); loft(grow(A, -.03), v + 1.08, grow(A, -.03), v + 1.16, SILVER, soft)


def lens(a, b, k, p=.8):
    """The outline of a hull seen from above: pointed left and right."""
    F = [(-a + 2 * a * i / k, b * math.sin(PI * i / k) ** p) for i in range(k + 1)]
    return F + [(x, -z) for x, z in F[-2:0:-1]]


def oct_(a, b, c, x=0, z=0): return [(x - a + c, z + b), (x + a - c, z + b), (x + a, z + b - c), (x + a, z - b + c), (x + a - c, z - b), (x - a + c, z - b), (x - a, z - b + c), (x - a, z + b - c)]


def glow_ring(ring, y, m, h=.35, out=.08): loft(grow(ring, out), y, grow(ring, out), y + h, m)


# ---------------------------------------------------------------- the skyline

@tower
def prow(lv, R):
    """The slim one with a hull for a plan: white blades at bow and stern, the roof cut like a wave."""
    top = podium(46, 36, 4, lv, R, 'fins', W_, PB, shaft=(38, 20, 0), wave=1.3); n = 44; fh = 3.35; H = n * fh; k = {2: 14, 1: 8, 0: 6}
    ribbons(lambda q: lens(18.5, 9.4, k[q]), top, n, fh, lv, 26 if lv else 14)
    y = top + H; A = lens(18.5, 9.4, k[lv]); cap(A, y + .1, ROOF)
    hi = lambda p: y + 3.2 + 8.5 * ((p[0] + 18.5) / 37) ** 1.6  # the roof line climbs from stern to bow
    for i in range(len(A)):
        p, r = A[i], A[(i + 1) % len(A)]; q((p[0], y, p[1]), (r[0], y, r[1]), (r[0], hi(r), r[1]), (p[0], hi(p), p[1]), WB); q((r[0], y, r[1]), (p[0], y, p[1]), (p[0], hi(p), p[1]), (r[0], hi(r), r[1]), WB)
        g = .12; o = lambda v: (v[0] * (1 + g / 18), v[1] * (1 + g / 9)); a, b = o(p), o(r); q((a[0], hi(p) - 1.0, a[1]), (b[0], hi(r) - 1.0, b[1]), (b[0], hi(r) - .5, b[1]), (a[0], hi(p) - .5, a[1]), SEA)
    for s, e in ((-1, 7), (1, 20)):
        bx(s * 17.4, s * 21.2, top, y + e, -.55, .55, WB); bx(s * 21.2, s * 21.45, top + 6, y + e - 1, -.18, .18, M('lamp', 0xd9f4ff), 'l' if s > 0 else 'r')
    plant_room(13, 8, 4.6, y, lv, WB); mast(17.8, y + 20, 0, 12, lv, .2)


@tower
def gilt(lv, R):
    """The office tower everybody steers by: pale stone and sea-green glass stepping back to a crown of lit gables and a gold spire."""
    st, sb = M('stone', 0xe7dcc8), M('stone', 0xe7dcc8, 0, 0); gl = tinted('green'); fh = 3.95
    top = podium(48, 42, 2, lv, R, 'panels', st, M('stone', 0xd6c7ae, 0, 0), shaft=(40, 38, 0), h0=7.2); y = top
    for i, (a, c, n) in enumerate(((19, 3.4, 16), (16.4, 3.8, 7), (13.6, 3.8, 5), (10.6, 3.2, 3))):
        A = oct_(a, a, c); cap(A, y + .02, ROOF); H = n * fh
        def side(L, k, n=n, H=H, i=i):
            curtain(L, 0, n, fh, 1.9 if lv else 3.2, lv, gl, FRAME, 1.5)
            if L < 8: return bx(0, L, 0, H, 0, .12, sb, 'bdlru') if lv == 0 and False else None
            c = max(3, round(L / 4.6))
            for u in range(c + 1):
                x = u * L / c; w = 1.0 if u in (0, c) else .55; bx(max(0, x - w), min(L, x + w), 0, H + (2.4 if u in (0, c) else .8), 0, .75, sb, 'bd')
            bx(L * .5 - 1.9, L * .5 + 1.9, H - 1.2, H + 3.2, 0, 1.0, sb, 'b'); sheet(L * .5 - 1.2, H - .6, L * .5 + 1.2, H + 2.6, 1.05, GOLD)
        around(A, side, y); y += H; cornice(A, y - .5, [(0, 0), (.7, .3), (.7, 1.2), (-.5, 1.2)], sb); glow_ring(A, y + .1, GOLD, .5, .82)
    # the crown: four gables of light round a glass pyramid
    B = rect(17, 17); cap(oct_(10.6, 10.6, 3.2), y + .4, ROOF); loft(B, y, B, y + 5.5, sb)
    for A_, B_ in walls(B):
        with wall(A_, B_, y) as L:
            poly(((1.2, 1.0, .1), (L - 1.2, 1.0, .1), (L - 1.2, 5.4, .1), (L / 2, 11.6, .1), (1.2, 5.4, .1)), GOLD); poly(((0, 5.2, 0), (L, 5.2, 0), (L / 2, 13, 0)), sb)
            for a, b in (((0, 5.4), (L / 2, 13.2)), ((L / 2, 13.2), (L, 5.4))): bar((a[0], a[1], .3), (b[0], b[1], .3), .7, .7, sb)
            for x in (L * .3, L * .5, L * .7) if lv else (): bx(x - .16, x + .16, 1.0, 9.0 if x == L * .5 else 6.4, .1, .32, sb, 'bd')
    P = rect(13, 13); loft(P, y + 5.5, [(0, 0)] * 4, y + 24, tinted('teal')); cap(B, y + 5.5, ROOF)
    for p in P: bar((p[0], y + 5.5, p[1]), (0, y + 24, 0), .42, .42, GOLD)
    for t in (.3, .6) if lv else (): r = rect(13 * (1 - t) + .2, 13 * (1 - t) + .2); loft(r, y + 5.5 + 18.5 * t, r, y + 5.8 + 18.5 * t, GOLD)
    rod((0, y + 23, 0), (0, y + 40, 0), .34, M('metal', 0xe0bb62, 0, 0), 6 if lv else 4, .06); cb(0, y + 40, 0, .5, .6, .5, RED)


@tower
def ribbon(lv, R):
    """White, forty floors, round at every corner."""
    top = podium(46, 40, 3, lv, R, 'louvre', W_, PB, shaft=(36, 30, 0)); n = 39; fh = 3.4; k = {2: 5, 1: 3, 0: 2}; RR = lambda q, d=0: rrect(34 + d, 27 + d, 9 + d / 2, k[q]); H = n * fh
    ribbons(RR, top, n, fh, lv, 34 if lv else 14, out=1.6, lo=.5, hi=.55); y = top + H
    for z, s in ((13.5, 1), (-13.5, -1)):  # a dark slot between two white posts, up both long sides
        for x in (-4.4, 4.4): bx(x - .5, x + .5, top, y + 5.5, z - .9, z + .5 * s if s > 0 else z - .5, WB, 'd') if s > 0 else bx(x - .5, x + .5, top, y + 5.5, z - .5, z + .9, WB, 'd')
        with wall((-3.9 * s, z + .28 * s), (3.9 * s, z + .28 * s), top) as L: curtain(L, 0, n + 1, fh, 2.6, min(lv, 1), tinted('blue'), FRAME, .9)
    cap(RR(lv), y + .1, DECK_); loft(RR(lv), y, RR(lv), y + 1.2, WB, True); c = rrect(20, 14, 6, k[lv]); loft(c, y, c, y + 6.4, ROOM, True, (12, 1)); cap(c, y + 6.4, ROOF)
    a, b = RR(lv, 3), rrect(24, 17, 6, k[lv]); h = y + 6.8  # the ring that floats over the roof garden
    loft(a, h, a, h + 1.1, WB, True); loft(b[::-1], h, b[::-1], h + 1.1, WB, True); loft(grow(a, .06), h + .3, grow(a, .06), h + .75, M('lamp', 0xcfeeff), True)
    for i in range(len(a)):
        j = (i + 1) % len(a); f = i * len(b) // len(a); g = j * len(b) // len(a); q((a[i][0], h + 1.1, a[i][1]), (a[j][0], h + 1.1, a[j][1]), (b[g][0], h + 1.1, b[g][1]), (b[f][0], h + 1.1, b[f][1]), WB); q((a[j][0], h, a[j][1]), (a[i][0], h, a[i][1]), (b[f][0], h, b[f][1]), (b[g][0], h, b[g][1]), WB.dim(.9))
    if lv:
        for p in a[::2]: rod((p[0] * .9, y, p[1] * .88), (p[0] * .9, h, p[1] * .88), .16, SILVER, 5)
        for x in (-13, -6, 6, 13): palm(x, y, 11, 4.4, 1, R); palm(x, y, -11, 4.4, 1, R)
    mast(0, y + 6.4, 0, 13, lv, .2)


@tower
def linked(lv, R):
    """Twins, oval and blue, holding hands at two heights."""
    top = podium(58, 38, 3, lv, R, 'fins', W_, M('metal', 0xa9c4d2, 0, 0), wave=.6, deck_=True); fh = 3.45; np_ = {2: 22, 1: 13, 0: 9}[lv]; gl = M('glass', 0x5b8fb8, 0, 0)
    for s, n in ((-1, 41), (1, 35)):
        x = s * 15.6; O = lambda d=0: circle_(1, np_, x, 0, 10.2 + d, 14.2 + d); H = n * fh; y = top + H
        rounds(O(), top, n, fh, lv, gl, .5, .55, 24 if lv else 11, True, None, 2)
        if lv == 2:
            for j in range(1, n + 1): v = top + j * fh; loft(O(.14), v - .1, O(.14), v + .08, SILVER, True)
            for p in O(.04)[::2]: rod((p[0], top, p[1]), (p[0], y, p[1]), .07, FRAME, 4)
        for z in (-13.6, 13.6): bx(x - 1.5, x + 1.5, top, y + 6.5, z - 1.3, z + 1.3, WB, 'd')  # white keels front and back
        A, B = O(), [(p[0], p[1]) for p in O()]; hi = lambda p: y + 4.5 + 2.6 * s * (p[0] - x) / 10
        for i in range(np_): p, r = A[i], A[(i + 1) % np_]; q((p[0], y, p[1]), (r[0], y, r[1]), (r[0], hi(r), r[1]), (p[0], hi(p), p[1]), WB, n=None); q((r[0], y, r[1]), (p[0], y, p[1]), (p[0], hi(p), p[1]), (r[0], hi(r), r[1]), WB); e = 1.012; q((x + (p[0] - x) * e, hi(p) - .8, p[1] * e), (x + (r[0] - x) * e, hi(r) - .8, r[1] * e), (x + (r[0] - x) * e, hi(r) - .3, r[1] * e), (x + (p[0] - x) * e, hi(p) - .3, p[1] * e), M('neon', 0x62b8ff))
        cap(A, y, ROOF); plant_room(8, 12, 4, y, lv, WB, x, 0); mast(x, y + 4, 0, 16 if s < 0 else 10, lv, .2)
    for j, w in ((13, 9), (27, 9)):
        y = top + j * fh; r = rect(13, w); loft(r, y + .3, r, y + 6.6, ROOM, uv=(14, 2)); r2 = rect(13.2, w + .7); slab(r2, y - .7, y + .3, WB); slab(r2, y + 6.6, y + 7.2, WB); loft(rect(13.2, w + .85), y - .5, rect(13.2, w + .85), y - .2, SEA)
        if lv:
            for z in (-w / 2, w / 2):
                for k in range(4): a = -6 + k * 3; bar((a, y + .3, z * 1.03), (a + 3, y + 6.6, z * 1.03), .22, .22, WB)


@tower
def cubes(lv, R):
    """Ten boxes of three floors, none quite on top of the next, with coloured loggias."""
    top = podium(44, 38, 2, lv, R, 'panels', W_, M('paint', 0x2f8f9a, 0, 0), shaft=(36, 30, 0)); fh = 3.35; y = top; hues = [M('paint', c, 0, 0) for c in (0xf0785a, 0x35b2b4, 0xf3c14a, 0xe8e4da, 0x3f7fc0)]
    for i in range(11):
        n = 3; dx, dz = ((0, 0), (2.2, -1.2), (-1.8, 1.4), (1.2, 1.0), (-2.4, -.8))[i % 5]; w, d = (31, 24) if i < 8 else (24, 20); r = rect(w, d, dx, dz); H = n * fh
        def side(L, k, i=i):
            nb = max(2, round(L / 5.2)); b = L / nb; relief(L, 0, n, fh, b, min(lv, 1) if i > 3 else lv, WB, FRAME, sill=.3, head=.3, pier=.7, deep=.9 if lv else .3, edge=1.0)
            for u in range(nb):
                for j in range(n):
                    h = (u * 7 + j * 11 + i * 5 + k * 3) % 11
                    if h < 5 and (lv or (u + j + i) % 2):
                        m = hues[h]; x0, x1, v = u * b + .4, (u + 1) * b - .4, j * fh
                        if lv: bx(x0, x1, v + .1, v + 1.15, 0, .9, m, 'bd' if lv == 1 else 'b'); lv == 2 and [bx(x - .06, x + .06, v + 1.15, v + fh - .1, .7, .85, m, 'bdu') for x in (x0 + .06, x1 - .06)]
                        else: sheet(x0, v + .1, x1, v + 1.5, .3, m)
        around(r, side, y); cap(r, y, WB.dim(.85), False); y += H; cap(r, y, ROOF if i % 2 else DECK_)
        if lv and i < 10: loft(grow(r, .02), y - .3, grow(r, .02), y, WB)
    roof(r, y, lv, WB); plant_room(12, 9, 4.6, y, lv, hues[1], dx, dz); glow_ring(r, y + .5, M('neon', 0xff8a5c), .4); mast(dx, y + 4.6, dz, 12, lv, .2)


def luffer(h, reach, lean, m, lv, turn=0.0):
    """A crane that lifts its arm: the kind you see where there is no room to swing."""
    lattice(0, 0, 0, h, 2.1, m, lv, 3.0); cb(0, h, 0, 2.8, 1.3, 2.8, m)
    with at(0, h + 1.3, 0, turn):
        cb(-3.2, 0, 0, 6.5, .8, 2.4, m); cb(-5.2, .8, 0, 2.4, 2.4, 2.2, GREY); cb(1.4, .2, 1.8, 1.7, 2.2, 1.6, WPAINT); sheet(.7, .9, 2.1, 2.2, 2.63, M('glass', 0x36505c, 0, 0)); c, s = math.cos(lean), math.sin(lean); w = .8
        for z in (-w, w): bar((0, .6, z), (c * reach, .6 + s * reach, z * .4), .2, .2, m)
        bar((-.4 * s, 1.9, 0), (c * reach - s * .6, .6 + s * reach + c * .9, 0), .2, .2, m)
        if lv:
            k = int(reach / (2.4 if lv == 2 else 5))
            for i in range(k):
                a, b = i / k, (i + 1) / k; P = lambda t, z, u: (c * reach * t - s * u, .6 + s * reach * t + c * u, z)
                for z in (-w, w): bar(P(a, z * (1 - .6 * a), 0), P((a + b) / 2, 0, 1.2), .09, .09, m); bar(P((a + b) / 2, 0, 1.2), P(b, z * (1 - .6 * b), 0), .09, .09, m)
        bar((-3.6, .8, 0), (-1.4, 11, 0), .3, .3, m); bar((-6, .8, 0), (-1.4, 11, 0), .2, .2, m); bar((-1.4, 11, 0), (c * reach * .94, .6 + s * reach * .94 + 1, 0), .08, .08, DARK)
        x, y = c * reach, .6 + s * reach; bar((x, y, 0), (x, y - 34, 0), .07, .07, DARK); cb(x, y - 35.6, 0, .9, 1.6, .5, M('paint', 0xd8452e, 0, 0)); cb(x, y + .9, 0, .55, .55, .55, RED); cb(-1.4, 11, 0, .5, .5, .5, RED)


@tower
def rising(lv, R):
    """Still going up: glass to the twelfth floor, blue screens round the top, two cranes."""
    C = M('concrete', 0xc4beb4, 0, 0); OR, YE, BL = M('fabric', 0xef7a2c, 0, 0), M('paint', 0xf2b71f, 0, 0), M('fabric', 0x2f6fb4, 0, 0); w, d, n, fh, gz = 32, 26, 29, 3.6, 13; r = rrect(w, d, 6, 3 if lv else 2)
    for A, B in walls(rect(46, 40)):
        with wall(A, B) as L:
            sheet(0, 0, L, 2.6, 0, M('paint', 0x1f6f86)); q((L, 0, -.05), (0, 0, -.05), (0, 2.6, -.05), (L, 2.6, -.05), M('wood', 0x9a7a50)); bx(0, L, 2.4, 2.65, 0, .06, WPAINT, 'b')
            if lv: [sheet(x, .5, x + 5, 2.1, .03, M('paint', h)) for x, h in zip(np.arange(2, L - 5, 8.5), (0xf3efe6, 0xf0785a, 0xf3efe6, 0x35b2b4, 0xf3c14a))]
    for j in range(1, n + 1, 1 if lv else 2): slab(r, j * fh - .32, j * fh, C, up=j == n, down=lv > 0, soft=True)
    for x in np.linspace(-w / 2 + 3, w / 2 - 3, 5 if lv else 3):
        for z in (-d / 2 + 1.5, 0, d / 2 - 1.5) if lv else (-d / 2 + 1.5, d / 2 - 1.5): bx(x - .42, x + .42, 0, n * fh, z - .42, z + .42, C, 'du')
    cb(0, 0, 0, 11, (n + 3) * fh, 9, C, 'd'); rounds(grow(r, .1), 0, gz, fh, lv, tinted('blue'), .4, .7, 28 if lv else 12, True, None, 2)
    for j, m in ((n - 3, BL), (n - 1, BL)): g = grow(r, .7); loft(g, j * fh + .3, g, (j + 2) * fh - .5, m, True); loft(g[::-1], j * fh + .3, g[::-1], (j + 2) * fh - .5, m, True)
    for j in range(gz + 1, n - 3, 1 if lv else 4): loft(grow(r, .05), j * fh + .1, grow(r, .05), j * fh + 1.15, OR if j % 3 else YE, True)
    if lv:
        for j in range(gz + 1, n - 2):
            for x in (-11, -4, 4, 11): cb(x, j * fh + fh - .6, 9.5, .5, .1, .5, COOL); cb(x, j * fh + fh - .6, -9.5, .5, .1, .5, COOL)
            if j % 2: cb(R.uniform(-9, 9), j * fh, 8, 3, 1.5, 1.6, M('wood', 0xb08a5a))
        for i in range(4): cb(-17 + i * 7.5, 0, 17.6, 6, 2.6, 2.4, M('paint', (0xe8e4dc, 0x2f8f86, 0xe0b84a, 0xe8e4dc)[i]))
    else: [cb(0, j * fh + 2.9, 0, 26, .3, 21, COOL, 'ud') for j in range(gz + 2, n - 3, 4)]
    with at(w / 2 + 1.4, 0, -2): lattice(0, 0, 0, n * fh + 3, 1.2, YE, lv, 2.4); cb(0, 52, 1.6, 1.8, 2.7, 1.8, M('paint', 0xc8432e, 0, 0))
    with at(-w / 2 - 2.8, 0, 3): luffer((n + 5) * fh, 38, .95, M('paint', 0xf0f0ec, 0, 0), lv, .5)
    with at(5, 0, -d / 2 - 2.8): luffer((n + 11) * fh, 42, .62, YE, lv, 2.5)


@tower
def sailfish(lv, R):
    """A bank of 1984: white piers without a break from the street to a blind crown with its name on it."""
    T, TB = M('stone', 0xf1ece1), M('stone', 0xf1ece1, 0, 0); w, d = 42, 28; n = 25; fh = 3.8; y0 = 9; r = rect(w, d); H = n * fh; gl = tinted('smoke')
    cap(rect(w + 8, d + 12), .12, PAVE); around(rect(w - 7, d - 7), lambda L, k: lobby(L, y0 - .3, lv, T)); cap(r, y0, TB.dim(.8), False)
    def side(L, k):
        c = round(L / 3.0); curtain(L, y0, n, fh, 3.0, min(lv, 1), gl, FRAME, 1.0)
        for i in range(0, c + 1, 1 if lv else 2): x = i * L / c; e = .5 if lv else .8; bx(max(0, x - e), min(L, x + e), 0 if i % 2 == 0 else y0, y0 + H, 0, .95, TB, 'b' if lv == 2 else 'bdu')
        sheet(0, y0 + H, L, y0 + H + 9.5, .95, TB); bx(0, L, y0 + H - .3, y0 + H, 0, .95, TB, 'bu'); sheet(0, y0 + H + 8.6, L, y0 + H + 8.9, 1.0, M('neon', 0x4aa8ff)); sheet(0, y0 - 1.2, L, y0, .96, TB)
        if k % 2 == 0:
            letters('SAILFISH', 5.0, 0x4aa8ff, L / 2 + 3.6, y0 + H + 4.4, 1.0, lv)  # and the fish that gave it its name
            P = [(L / 2 - 16.6, y0 + H + 3.6), (L / 2 - 13.4, y0 + H + 5.0), (L / 2 - 12.4, y0 + H + 7.4), (L / 2 - 10.4, y0 + H + 6.8), (L / 2 - 9.0, y0 + H + 4.8), (L / 2 - 7.6, y0 + H + 6.0), (L / 2 - 7.8, y0 + H + 2.4), (L / 2 - 9.0, y0 + H + 3.7), (L / 2 - 12.4, y0 + H + 3.0)]
            poly([(x, v, 1.12) for x, v in P[::-1]], M('neon', 0x4aa8ff), n=(0, 0, 1))
        elif lv: letters('S', 6.0, 0x4aa8ff, L / 2, y0 + H + 4.4, 1.0, lv)
    around(r, side); g = grow(r, .95); y = y0 + H + 9.5; cap(g, y, ROOF); lv and curb(g, y, 1.0, .5, TB); plant_room(18, 12, 4, y, lv, TB); lv and helipad(0, y + 5.4, 0, 8, lv); mast(-15, y, -8, 18, lv, .25); mast(-13, y, -8, 12, lv, .2)
    if lv:
        for x in (-20, -12, 12, 20): palm(x, .12, d / 2 + 4, 7, lv, R); lathe_(x, d / 2 + 4, [(1.3, .12), (1.4, .6), (1.2, .6)], T, 10)


@tower
def courthouse(lv, R):
    """Pale stone with a round glass hall the whole height of its corner."""
    T, TB = M('stone', 0xd9cbb0), M('stone', 0xd9cbb0, 0, 0); n = 17; fh = 4.0; h0 = 7; w, d = 40, 26; r = rect(w, d, 2, -3); H = n * fh; y = h0 + H
    around(r, lambda L, k: shopfront(L, h0, lv, R, bay=5, m=T, hood=0, sign_=False)); np_ = {2: 24, 1: 14, 0: 9}[lv]
    def side(L, k):
        relief(L, 0, n, fh, 4.0, lv, TB, FRAME, sill=1.0, head=.6, pier=1.3, deep=.4, edge=2.6)
        for j in (5, 11) if lv else (): bx(0, L, j * fh - .5, j * fh + .5, 0, .5, TB, 'b')
        if lv: [bx(x - .7, x + .7, 0, H + 1.5, 0, .55, TB, 'bd') for x in (.7, L - .7)]
    around(r, side, h0); cornice(r, y, [(0, 0), (1.1, .5), (1.1, 1.5), (0, 1.6)] if lv else [(0, 0), (1.1, 1.5), (0, 1.5)], T); cap(r, y + 1.6, ROOF); plant_room(22, 12, 5, y + 1.6, lv, TB, 4, -4)
    cx, cz, q_ = -13.5, 9, 9.5; C = circle_(q_, np_, cx, cz); loft(C, 0, C, y + 6, tinted('ice'), True) if lv == 0 else None  # the drum
    rounds(C, 0, n + 2, fh, lv, tinted('teal'), .3, .45, 20 if lv else 9, True, None, 2); D = grow(C, .5)
    for v, m in ((y + 4.6, TB), (h0 - .8, TB)): slab(D, v, v + 1.4, m, soft=True)
    glow_ring(D, y + 5.0, M('lamp', 0xe8f2ff), .6); lathe_(cx, cz, [(q_, y + 6), (q_ * .72, y + 9), (0, y + 10.4)], M('metal', 0x7fae9c, 0, 0), np_); mast(cx, y + 10.2, cz, 13, lv, .2, True)
    if lv == 2:
        for p in C[::2]: rod((p[0], 0, p[1]), (p[0], y + 5, p[1]), .12, SILVER, 4)
    if lv:
        for i in range(5): bx(-6 + -.6 * i, 14 + .6 * i, .16 * (4 - i), .16 * (5 - i), 10, 12 + i * .5, T, 'bd')
        letters('BROWARD COUNTY COURTS', 1.05, 0x4a4238, 5, h0 + .1, 10.5, lv, .15, kind='metal')


@tower
def frames(lv, R):
    """Slim, with its structure on the outside: white frames four floors high, and gardens in the gaps between them."""
    top = podium(42, 38, 4, lv, R, 'green', W_, PB, shaft=(28, 24, 0)); fh = 3.4; y = top; w, d = 27, 22; g = M('leaf', 0x5b8a3a, 0, 0, .05); gl = tinted('teal')
    for i in range(10):
        n = 4; H = n * fh; s = i % 2; r = rect(w + s * .8, d + s * .8)
        def side(L, k, i=i):
            curtain(L, 0, n, fh, 2.3 if lv else 3.4, min(lv, 1) if i > 2 else lv, gl, FRAME, .7)
            if lv == 0: [sheet(a, 0, b, H, .2, WB) for a, b in ((0, 1.0), (L - 1.0, L))]; return bx(0, L, H - .9, H + .2, 0, .9, WB, 'b')
            for a, b in ((0, 1.1), (L - 1.1, L)) + (((L * .5 - .5, L * .5 + .5),) if (i + k) % 2 == 0 else ()): bx(a, b, 0, H, 0, 1.0, WB, 'bdu')
            bx(-.9, L + .9, H - 1.0, H + .15, 0, 1.0, WB, 'b'); bx(-.9, L + .9, -.4, .5, 0, 1.0, WB, 'b')
        around(r, side, y); y += H
        if i in (2, 5, 8):  # a floor of trees
            c = grow(r, -3.5); loft(c, y, c, y + 5, ROOM, uv=(12, 1)); cap(grow(r, .9), y + .16, DECK_); glow_ring(grow(r, .9), y - .5, GOLD, .3)
            for p in r: cb(p[0] * .97, y, p[1] * .97, 1.0, 5, 1.0, WB, 'du')
            if lv: [crown_leaves(x, y + 1.7, z, 1.6, 1, R) for x, z in ((-9, 9), (-2, 9.4), (6, 9), (11, 3), (11, -5), (-11, 2), (-11, -6), (2, -9.4))]
            else: [cb(0, y + .2, z, w - 3, 2.2, 1.6, g, 'd') for z in (9, -9)]
            y += 5; cap(grow(r, .9), y - .4, WB, False)
    roof(r, y, lv, WB); plant_room(13, 9, 5, y, lv, WB); P = rect(w + 2.6, d + 2.6)
    for p in P: cb(p[0] * .97, y, p[1] * .97, 1.0, 9, 1.0, WB, 'd')
    for a, b in walls(P): bar((a[0], y + 8.6, a[1]), (b[0], y + 8.6, b[1]), 1.0, 1.0, WB); bar((a[0] * 1.03, y + 8.6, a[1] * 1.03), (b[0] * 1.03, y + 8.6, b[1] * 1.03), .3, .35, SEA)
    mast(0, y + 5, 0, 15, lv, .22)


@tower
def spinnaker(lv, R):
    """A sail in the wind: the front swells and falls back to a mast that stands thirty metres proud of the roof."""
    top = podium(46, 42, 2, lv, R, 'louvre', W_, M('metal', 0x9fc3cf, 0, 0), shaft=(36, 28, 0)); n = 39; fh = 3.4; H = n * fh; k = {2: 9, 1: 5, 0: 3}[lv]; st = 1 if lv else 2; back = -10.5
    def ring(t, o=0):  # t: 0 at the foot, 1 at the tip
        a = 17.5 * (1 - t ** 2.6) ** .75 + 1.2 + o; f = 12.5 * math.cos(max(0, t - .22) / .78 * PI / 2) ** .8 + (4 * math.sin(PI * min(1, t / .45)) if t < .45 else 0) - 1 + o; z0 = back + 1.0; f = max(f, back + 2.4 + o)
        return [(-a, z0)] + [(-a + 2 * a * i / k, z0 + (f - z0) * (.42 + .58 * math.sin(PI * i / k) ** .7)) for i in range(k + 1)] + [(a, z0), (a, back - o), (-a, back - o)]
    gl = tinted('ice')
    for j in range(0, n, st):
        A, B = ring(j / n), ring(min(1, (j + st) / n)); y = top + j * fh; m = lambda u: [(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u) for a, b in zip(A, B)]; e = fh * st; u = .32
        loft(A, y, m(u), y + u * e, WB, True); loft(m(u), y + u * e, B, y + e, ROOM, True, (26 if lv else 11, 1), seed=(j * .37) % 1)
        if lv == 2: O = ring(j / n, .5); slab(O, y - .12, y + .12, WB, up=j < 6, down=True, soft=True); loft(ring(j / n, .44), y + .12, ring(j / n, .44), y + 1.1, PALE, True)
    y = top + H; cap(ring(1), y, ROOF)
    P = [(ring(t)[k // 2 + 1][0] * 0, top + t * H, max(p[1] for p in ring(t)) + .5) for t in np.linspace(0, 1, {2: 20, 1: 12, 0: 7}[lv])]
    for a, b in zip(P, P[1:]): bar(a, b, .7, .7, M('neon', 0xbfe9ff))  # the luff, lit from the street to the top
    for s in (-1, 1):
        E = [(s * (ring(t)[-2][0] + .3), top + t * H, back + .3) for t in np.linspace(0, 1, {2: 14, 1: 9, 0: 6}[lv])]
        for a, b in zip(E, E[1:]): bar(a, b, .9, .9, WB)
    rod((0, top, back - 1.6), (0, y + 32, back - 1.6), 1.5, WB, {2: 12, 1: 7, 0: 5}[lv], .5); cb(0, y + 32, back - 1.6, .7, .8, .7, RED); cb(0, y + 12, back - 1.6, 1.8, .4, 1.8, SEA)
    for v in (.45, .7, .88): bar((0, top + H * v, back - 1.6), (0, top + H * v, back), 1.2, .8, WB)
    for s in (-1, 1) if lv else (): bar((0, y + 28, back - 1.6), (s * 16.5, top + H * .62, back - .4), .16, .16, SILVER); bar((0, y + 14, back - 1.6), (s * 17.5, top + H * .35, back - .4), .16, .16, SILVER)


@tower
def alhambra(lv, R):
    """Cream walls, round bays and tiled lanterns: the old Florida dream, thirty-six floors of it."""
    C, CB = M('plaster', 0xf3dfba, .5), M('plaster', 0xf3dfba, .5, 0); TI = M('tiles', 0xc0623f); CU = M('metal', 0x74ab98, 0, 0); top = podium(54, 38, 3, lv, R, 'louvre', C, M('plaster', 0xe8cfa2, 0, 0), stone=SAND_, h0=6.2); fh = 3.35; np_ = {2: 10, 1: 6, 0: 4}[lv]
    def lantern_(x, z, w, y, k=1.0):
        r = rect(w, w, x, z); loft(r, y, r, y + 5 * k, CB); [sheet_at(A, B, y, .22, .8, 1.0, 4.0 * k) for A, B in walls(r)]; e = grow(r, .9); cap(e, y + 5 * k, CB, False); loft(e, y + 5 * k, [(x, z)] * 4, y + 5 * k + w * .62, TI); mast(x, y + 5 * k + w * .55, z, 7 * k, lv, .14)
    def sheet_at(A, B, y, a, b, v0, v1):
        with wall(A, B, y) as L: sheet(L * a, v0, L * b, v1, .06, GOLD); lv and [bx(L * u - .2, L * u + .2, v0, v1, 0, .25, CB, 'bdu') for u in (.41, .61)]
    for x, z, w, d, n in ((-16, 0, 16, 24, 23), (0, -2, 18, 26, 36), (16, 0, 16, 24, 28)):
        r = rect(w, d, x, z); H = n * fh; y = top + H
        around(r, lambda L, k, n=n: relief(L, 0, n, fh, 4.2, min(lv, 1) if L > 20 else lv, CB, FRAME, sill=.9, head=.55, pier=1.7, deep=.3, edge=2.0), top)
        for s in (1, -1):  # a round bay of balconies on the front and the back
            q_ = 4.6; arc = [(x - s * q_ * math.cos(PI * i / np_), z + s * d / 2 + s * q_ * .72 * math.sin(PI * i / np_)) for i in range(np_ + 1)]
            if lv < 2: rounds(arc, top, n - 2, fh, lv, CB, .3, .75, 5 if lv else 3, True, None, 3)
            else:
                for j in range(n - 1): v = top + j * fh; loft(arc, v - .25, arc, v + .95, CB, True); cap(arc, v - .25, CB.dim(.85), False); j < 6 and cap(arc, v, CB)
                c = [(x + (p[0] - x) * .7, p[1] - s * 1.2) for p in arc]; loft(c, top, c, top + (n - 2) * fh, ROOM, True, (5, n - 2))
        cornice(r, y - .4, [(0, 0), (.9, .5), (.9, 1.2), (0, 1.3)] if lv else [(0, 0), (.9, 1.1), (0, 1.3)], CB); glow_ring(r, y - .9, GOLD, .35, .1); cap(r, y + .9, ROOF)
        if x: [lantern_(x + a * (w / 2 - 3), z + b * (d / 2 - 3), 5, y + .9, .7) for a, b in ((1 if x > 0 else -1, 1), (1 if x > 0 else -1, -1))]; e = grow(rect(w - 7, d - 8, x, z), .5); loft(e, y + .9, e, y + 3.6, CB); loft(grow(e, .8), y + 3.6, rect(.2, d - 16, x, z), y + 7.6, TI)
        else: b = rect(15, 20, 0, z); loft(b, y + .9, b, y + 7, CB); [sheet_at(A, B, y + .9, .15, .85, 1.2, 5.0) for A, B in walls(b)]; cap(grow(b, 1), y + 7, CB, False); loft(grow(b, 1), y + 7, rect(6, 10, 0, z), y + 11, TI); lantern_(0, z, 7, y + 10.4, 1.1)


@tower
def heron(lv, R):
    """The hotel: a coral slab, white balconies in zigzag, its name on the roof."""
    CO = M('plaster', 0xef8f78, 0, 0); top = podium(50, 36, 1, lv, R, 'plain' if lv else 'fins', W_, PB, shaft=(46, 16, 0), h0=6.4, fh=4.0); w, d = 45, 15; n = 21; fh = 3.3; H = n * fh; r = rect(w, d, 0, -2); y = top + H; nb = 11
    def side(L, k):
        if k % 2: sheet(0, 0, L, H, 0, CO); room(L / 2 - 1.2, 0, L / 2 + 1.2, H, .04, 1, n); return bx(L / 2 - 1.8, L / 2 - 1.2, 0, H, 0, .5, WB, 'bd')
        if lv == 0: return striped(L, 0, n, fh, nb, 0, WB, .4, 1.05)
        room(0, 0, L, H, -.05, nb, n)
        for j in range(n + 1): bx(0, L, j * fh - .3, j * fh + .06, -.05, .1, WB, 'blr')
        for i in range(nb + 1): x = i * L / nb; bx(max(0, x - .2), min(L, x + .2), 0, H, -.05, 1.5, WB, 'bdu')
        for j in range(n):
            for i in range(nb):
                a, b = i * L / nb + .2, (i + 1) * L / nb - .2; z0, z1 = (1.7, .8) if (i + j) % 2 else (.8, 1.7); v = j * fh
                poly(((a, v, 0), (a, v, z0), (b, v, z1), (b, v, 0)), WB); poly(((a, v - .2, z0), (b, v - .2, z1), (b, v + (1.0 if lv == 1 else .1), z1), (a, v + (1.0 if lv == 1 else .1), z0)), WB); lv == 2 and poly(((a, v + .1, z0), (b, v + .1, z1), (b, v + 1.1, z1), (a, v + 1.1, z0)), PALE)
    around(r, side, top); roof(r, y, lv, WB, 1.2); plant_room(16, 9, 5, y, lv, CO, -10, -2); e = rect(26, 11, 8, -2); slab(e, y + 5.2, y + 5.7, WB); glow_ring(e, y + 5.3, M('neon', 0xff6f8a), .3)
    for p in grow(e, -.6): rod((p[0], y, p[1]), (p[0], y + 5.2, p[1]), .16, SILVER, 5)
    for s, z in ((1, 5.7), (-1, -9.7)):
        with at(0, y + 1.2, z, 0 if s > 0 else PI):
            letters('THE HERON', 5.2, 0xff5a7a, 0, 3.4, 0, lv, .5, 1.08)
            if lv: [bar((x, 0, -.4), (x, 6.2, -.4), .14, .14, FRAME) for x in np.linspace(-15, 15, 9)]; [bar((-15, v, -.4), (15, v, -.4), .12, .12, FRAME) for v in (1.2, 5.6)]
    mast(-16, y + 5, -2, 11, lv, .18)
    if lv: [palm(x, y, 1, 4, 1, R) for x in (1, 8, 15)]; canopy(-8, 8, 5.4, 7.5, lv, WPAINT, M('neon', 0xff6f8a), .7, True)


@tower
def terraces(lv, R):
    """Bronze glass going down to the river in steps, a garden on each."""
    B_, BB = M('metal', 0x9a8262, 0, 0), M('stone', 0xd8ccb8, 0, 0); gl = tinted('bronze'); fh = 3.9; h0 = 6.5; w = 46; y = h0; f = 19
    around(rect(w, 38), lambda L, k: lobby(L, h0, lv, SAND_) if k == 0 else shopfront(L, h0, lv, R, hood=.2)); bx(-w / 2 - .5, w / 2 + .5, h0 - .5, h0 + .3, -19.5, 19.5, BB)
    for i in range(6):
        n = 3; r = [(-w / 2 + i * 1.2, f), (w / 2 - i * 1.2, f), (w / 2 - i * 1.2, -19), (-w / 2 + i * 1.2, -19)]; H = n * fh; cap(r, y, ROOF)
        def side(L, k):
            curtain(L, 0, n, fh, 2.1 if lv else 3.6, lv, gl, B_, 1.3, fin=.45 if lv else 0, every=2)
            bx(-.3, L + .3, H - .5, H + .5, 0, .6, BB, 'b')
        around(r, side, y); y += H; f2 = f - 4.6; glow_ring(r, y - .3, GOLD, .22, .64)
        if lv: planting(-w / 2 + i * 1.2 + 1, w / 2 - i * 1.2 - 1, y + .3, f - .9, 1.2, min(lv, 1) if i else lv, R, 1.0, tall=True); q((-w / 2 + i * 1.2, y + .35, f - 1.6), (w / 2 - i * 1.2, y + .35, f - 1.6), (w / 2 - i * 1.2, y + .35, f2), (-w / 2 + i * 1.2, y + .35, f2), DECK_)
        else: q((-w / 2 + i * 1.2, y + .7, f), (w / 2 - i * 1.2, y + .7, f), (w / 2 - i * 1.2, y + .7, f2), (-w / 2 + i * 1.2, y + .7, f2), M('leaf', 0x567f38, 0, 0))
        f = f2
    roof(r, y, lv, BB); plant_room(20, 10, 5, y, lv, B_, 0, -11); mast(-14, y + 5, -12, 12, lv, .2)


@tower
def candle(lv, R):
    """Dark blue, square and thin, with gold threads up the glass and a top that burns all night."""
    top = podium(38, 38, 5, lv, R, 'fins', M('stone', 0x59626c), M('metal', 0xb8964e, 0, 0), shaft=(24, 24, 0), wave=.4); fh = 3.5; n = 41; a = 11.6; H = n * fh; A = oct_(a, a, 2.4); g = M('metal', 0xcfa552, 0, 0); gl = tinted('blue'); y = top + H
    def side(L, k):
        curtain(L, 0, n, fh, 1.8 if lv else 3, lv, gl, FRAME, .8)
        if L > 6: c = 6 if lv else 3; [bx(i * L / c - .13, i * L / c + .13, 0, H + 19, 0, .55 if lv else .4, g, 'bd') for i in range(c + 1)]
    around(A, side, top); cap(A, y, ROOF); B = grow(A, -1.0)
    for j in range(4): v = y + 1 + j * 4.4; loft(B, v, B, v + 3.6, M('lamp', (0xffb861, 0xffc67c, 0xffd59c, 0xffe6bf)[j])); loft(grow(B, .25), v + 3.6, grow(B, .25), v + 4.4, g)
    cap(B, y + 18.6, ROOF); loft(grow(A, .6), y + 18.4, grow(A, .6), y + 19.4, g); loft(B, y + 19, [(0, 0)] * 8, y + 25, g); mast(0, y + 24, 0, 18, lv, .3)


# ---------------------------------------------------------------- what stands between them

@tower
def lofts(lv, R):
    """Nine floors of brick and white frames over a row of shops."""
    BR, BB = M('brick', 0xb5674a, .6), M('brick', 0xb5674a, .6, 0); w, d, n, fh, h0 = 48, 20, 8, 3.4, 5.2; r = rect(w, d); around(r, lambda L, k: shopfront(L, h0, lv, R, m=W_, hood=.7) if k == 0 else shopfront(L, h0, lv, R, m=BR, hood=0, sign_=False))
    def side(L, k):
        c = max(1, round(L / 16)); b = L / c
        for i in range(c):
            with at(i * b): relief(b * .62, 0, n, fh, 3.3, lv, BB, FRAME, sill=.8, head=.4, pier=1.0, deep=.3, edge=1.4)
            with at(i * b + b * .62): relief(b * .38, 0, n, fh, b * .38, lv, WB, FRAME, sill=.1, head=.3, pier=.5, deep=1.3 if lv else .3); lv and [sheet(.3, j * fh + .1, b * .38 - .3, j * fh + 1.1, -.12, PALE) for j in range(n)]
    around(r, side, h0); y = h0 + n * fh; cornice(r, y, [(0, 0), (.6, .3), (.6, 1.0), (0, 1.0)], WB); cap(r, y + 1.0, ROOF); plant_room(9, 7, 3.4, y + 1, lv, WB, 9, -3); lv and [hvac(R, x, y + 1, -4, lv) for x in (-18, -10, -3)]
    if lv: [palm(x, y + 1, 5, 3.6, 1, R) for x in (-15, -7, 1)]; bx(-20, 6, y + 3.6, y + 3.8, 2, 8, M('wood', 0x9a6d40)); [bx(x, x + .2, y + 1, y + 3.6, z, z + .2, WPAINT, 'du') for x in (-20, -7, 5.8) for z in (2, 7.8)]


@tower
def waves(lv, R):
    """A car park behind a screen of blue fins that ripples like the river."""
    w, d, n, fh, h0 = 46, 34, 6, 3.1, 5.0; C = M('concrete', 0xd2ccc2); r = rect(w, d); H = n * fh
    around(r, lambda L, k: shopfront(L, h0, lv, R, m=W_, hood=.5) if k == 0 else sheet(0, 0, L, h0, 0, C)); cap(r, h0 + H - .3, M('asphalt', 0x55565c))
    def side(L, k):
        garage(L, 0, n, fh, lv, R, 'plain', C)
        if lv == 0: return
        m = int(L / (.7 if lv == 2 else 1.6)); w_ = .08 if lv == 2 else .2
        for i in range(m + 1):
            x = i * L / m; t = .5 + .5 * math.sin(x * .33 + k); c = blend3((0x2f86b8, 0x43c0c4, 0xe9f3f2), t); e = .5 + 1.1 * t; bx(max(0, x - w_), min(L, x + w_), 1.0 + 2.2 * (1 - t), H + .8 + 1.6 * t, -.1, e, M('metal', c, 0, 0), 'b')
    around(r, side, h0); y = h0 + H
    if lv:
        curb(r, y - .3, 1.1, .25, C)
        for x in (-14, 0, 14): rod((x, y, 0), (x, y + 6, 0), .09, STEEL, 5); cb(x, y + 6, 0, 2.2, .14, .4, COOL)
        with wall((-w / 2, d / 2), (w / 2, d / 2)) as L: bx(L - 7, L - 2.4, h0, y + 4, -.5, 1.4, WB, 'bd'); [letters(c, 2.1, 0x46e6d6, L - 4.7, y + 1.8 - i * 2.6, 1.45, lv, .15) for i, c in enumerate('PARK')]


def blend3(cs, t):
    a, b, u = (cs[0], cs[1], t * 2) if t < .5 else (cs[1], cs[2], t * 2 - 1); return sum(int(((a >> s) & 255) * (1 - u) + ((b >> s) & 255) * u) << s for s in (16, 8, 0))


@tower
def suites(lv, R):
    """Seven floors of offices: white eyebrows over ribbons of green glass, round at one corner."""
    k = {2: 6, 1: 4, 0: 2}[lv]; w, d, n, fh, h0 = 38, 22, 6, 3.7, 4.8; e = 7; r = [(-w / 2, d / 2)] + [(w / 2 - e + e * math.sin(i / k * PI / 2), d / 2 - e + e * math.cos(i / k * PI / 2)) for i in range(k + 1)] + [(w / 2, -d / 2), (-w / 2, -d / 2)]; loft(r, 0, r, h0, ROOM, uv=(16, 1)); y = h0
    for j in range(n + 1):
        v = h0 + j * fh; o = grow(r, .9 if lv else .1); loft(o, v - .3, o, v + (.25 if lv else 1.2), WB); lv and (cap(o, v - .3, WB.dim(.88), False), cap(o, v + .25, WB)); loft(r, v + (.25 if lv else 1.2), r, v + 1.2, W_) if lv else None
        if j < n: loft(r, v + 1.2, r, v + fh - .3, ROOM, uv=(20 if lv else 10, 1), seed=j * .17 % 1)
    y = h0 + n * fh; cap(grow(r, .5), y + 1.2, ROOF); plant_room(12, 8, 3, y + 1.2, lv, WB, -6, -2); lv and [hvac(R, x, y + 1.2, -5, lv) for x in (6, 11)]
    bx(-w / 2 - .4, -w / 2 + 3.2, 0, y + 4.5, d / 2 - 3, d / 2 + 1.2, M('stone', 0x3f7d86), 'd')
    if lv == 2: [bx(x - .05, x + .05, 0, h0 - .3, d / 2 - .05, d / 2 + .12, FRAME, 'bdu') for x in np.arange(-15, 12, 2.4)]
