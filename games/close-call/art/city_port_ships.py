"""The ships: three cruise ships, a container ship, a tug, the pilot boat and yachts.

A cruise ship comes in pieces, so that what is close is fine and the rest is cheap: KEY_hull (all of the hull with its lifeboats),
KEY_side (one stretch of balcony decks, repeated), KEY_fore (bridge and front), KEY_aft (terraces) and KEY_top (funnels, slides, masts).
All pieces share one origin (midships, on the water) except KEY_side, whose middle is at z = 0. SHIPS says where the stretches go."""
from city_port_kit import *

SHIPS = {}
GLASS, WINDOW = 0x86b4c4, 0x10181c


def ports(h, z0, z1, step, y, w, hh, out, seed=0, kind='room', col=WINDOW, ymax=None):
    """A row of windows in the hull."""
    n = int((z1 - z0) / step); V, F, U = [], [], []
    for i in range(n):
        z = z0 + step * (i + .5)
        if ymax and y + hh > ymax(z) - .4: continue
        P = [(h.at_z(q, y) + out, h.at_z(q, y + hh) + out, q) for q in (z + w / 2, z - w / 2)]; k = len(V)
        V += [(P[0][0], y, P[0][2]), (P[1][0], y, P[1][2]), (P[1][1], y + hh, P[1][2]), (P[0][1], y + hh, P[0][2])]; F.append((k, k + 1, k + 2, k + 3)); U += [(i, seed), (i + 1, seed), (i + 1, seed + 1), (i, seed + 1)]
    if not V: return
    for s in (0, 1):
        with (mirrored() if s else at()): face(kind, col, V, F, uv=[(u + s * 97, v) for u, v in U], seed=.13 * seed % 1, ao=.15)


def front(hw, z0, depth, n, p=2.4):
    """A rounded front, left to right seen from ahead, from (-hw, z0) to (hw, z0)."""
    out = []
    for i in range(n + 1):
        a = PI - PI * i / n; c, s = math.cos(a), math.sin(a); out.append((np.sign(c) * abs(c) ** (2 / p) * hw, z0 + abs(s) ** (2 / p) * depth))
    return out


def back(path): return [(-x, -z) for x, z in path]


def deck_wall(path, y, dh, bay=2.6, sill=.95, head=2.25, col=HULLW, k=0, glass='room'):
    """White wall with a run of windows, one deck high."""
    if lv() == 0: ring_wall(path, y, y + sill, 'paint', col); ring_wall(path, y + sill, y + dh, glass, WINDOW, bay=bay, floor=k); return
    ring_wall(path, y, y + sill, 'paint', col, ao=.3); ring_wall(path, y + sill, y + head, glass, WINDOW, bay=bay, floor=k, seed=k * .17 % 1); ring_wall(path, y + head, y + dh, 'paint', col, ao=.3)


def balconies(z0, z1, hw, y0, decks, dh, cabin, fins=None, col=HULLW, rail=GLASS, lights=1, depth=1.7, slabc=None):
    """The side of a ship: decks of cabins behind glass rails, both sides."""
    l = lv(); n = round((z1 - z0) / cabin)
    for side in (0, 1):
        with (mirrored() if side else at()):
            for k in range(decks):
                y = y0 + k * dh; sc = slabc or col; q = lambda x, a, b, kind, c, **kw: qd((x, a, z1), (x, a, z0), (x, b, z0), (x, b, z1), kind, c, **kw)
                if l == 0:
                    q(hw, y, y + .5, 'paint', sc, ao=0); q(hw, y + .5, y + 1.35, 'glass', rail, ao=0); q(hw, y + 1.35, y + dh, 'room', WINDOW, uv=(0, k + side * 31, n, k + 1 + side * 31), seed=.1); continue
                q(hw, y, y + .42, 'paint', sc, ao=.1); q(hw, y + .42, y + 1.35, 'glass', rail, ao=0)
                qd((hw - depth, y + .42, z1), (hw, y + .42, z1), (hw, y + .42, z0), (hw - depth, y + .42, z0), 'deck', TEAK) if l == 2 else None
                q(hw - depth, y + .42, y + dh, 'room', WINDOW, uv=(0, k + side * 31, n, k + 1 + side * 31), seed=(.1 + k * .21) % 1)
                qd((hw - depth, y + dh, z0), (hw, y + dh, z0), (hw, y + dh, z1), (hw - depth, y + dh, z1), 'paint', shade(col, .82), ao=.5)
                V, F = [], []
                for i in range(n + 1):  # the walls between cabins
                    z = z0 + (z1 - z0) * i / n; m = len(V); V += [(hw - depth, y + .42, z), (hw - .06, y + .42, z), (hw - .06, y + dh, z), (hw - depth, y + dh, z)]; F += [(m, m + 1, m + 2, m + 3), (m + 3, m + 2, m + 1, m)]
                face('paint', col, V, F, ao=.45)
                if lights:
                    V, F, C = [], [], []
                    for i in range(n):
                        g = hashy(i, k, side + z0);
                        if g < .35: continue
                        z = z0 + (z1 - z0) * (i + .5) / n; m = len(V); e = dh - .03; V += [(hw - 1.25, y + e, z - .5), (hw - .5, y + e, z - .5), (hw - .5, y + e, z + .5), (hw - 1.25, y + e, z + .5)]; F.append((m, m + 1, m + 2, m + 3)); C += [lin(shade(0xffd9a0, .55 + .45 * g))] * 4
                    if V: face('lamp', np.array(C), V, F)
            if fins and l:  # coloured blades that run up the side
                for z in fins[1]: bx(hw - .1, hw + .5, y0 - .2, y0 + decks * dh + 1.2, z - .22, z + .22, 'paint', fins[0], 'b')


def crown(z0, z1, hw, y, col=HULLW, rail=GLASS, floor=TEAK):
    """The open deck on top: its edge, glass against the wind, a line of lamps."""
    for s in (0, 1):
        with (mirrored() if s else at()):
            bx(hw - .6, hw + .45, y, y + .7, z0, z1, 'paint', col, 'fk'); qd((hw + .3, y + .7, z1), (hw + .3, y + .7, z0), (hw + .3, y + 2.3, z0), (hw + .3, y + 2.3, z1), 'glass', rail)
            qd((hw + .46, y + .22, z1), (hw + .46, y + .22, z0), (hw + .46, y + .40, z0), (hw + .46, y + .40, z1), 'lamp', 0xffe0ae) if lv() else None
            if lv(): [bx(hw + .22, hw + .34, y + .7, y + 2.36, z - .05, z + .05, 'paint', col, 'b') for z in np.linspace(z0, z1, pick(9, 5, 2))[:-1]]
    qd((-hw, y + .7, z1), (hw, y + .7, z1), (hw, y + .7, z0), (-hw, y + .7, z0), 'deck', floor)


def recess(h, z0, z1, hw, y, high, boats, cover, col=HULLW, inset=3.6):
    """The promenade under the cabins with the lifeboats in front of it."""
    l = lv()
    for s in (0, 1):
        with (mirrored() if s else at()):
            x = hw - inset; e = h.at_z(z0, y) if False else hw
            qd((x, y, z1), (e, y, z1), (e, y, z0), (x, y, z0), 'deck', TEAK); qd((x, y + high, z0), (e, y + high, z0), (e, y + high, z1), (x, y + high, z1), 'paint', 0xe4e6e2, ao=.4)
            path = [(x, z1), (x, z0)]; deck_wall(path, y, high, bay=3.2, sill=.7, head=2.9, k=60 + s)
            if l: qd((e - 1.2, y + high - .04, z0 + 2), (e - .9, y + high - .04, z0 + 2), (e - .9, y + high - .04, z1 - 2), (e - 1.2, y + high - .04, z1 - 2), 'lamp', 0xffdca4)
            for z, f in ((z0, 1), (z1, -1)): P = [(x, y, z), (e, y, z), (e, y + high, z), (x, y + high, z)]; qd(*(P if f > 0 else P[::-1]), 'paint', col)
            if l == 2: bx(e - .14, e - .06, y + 1.0, y + 1.08, z0, z1, 'wood', 0x8a5a34); [bx(e - .13, e - .07, y, y + 1.0, z - .04, z + .04, 'paint', col, 'tb') for z in np.arange(z0 + 2, z1, 4)]
            for z in boats: boat(e - 1.0, y + .85, z, 10.5, 3.5, cover, 1)


def window_rows(h, rows, out):
    for i, (y, z0, z1, step, w, hh) in enumerate(rows):
        if lv() == 1 and hh < .8 and i % 2: continue
        ports(h, z0, z1, step, y, w, hh, out, seed=i, ymax=lambda z: h.top(z))


def foredeck(h, z0, col=HULLW, paintc=0x2f7a5a):
    """The bow: bulwark, winches, a landing circle, the mast with its lamp."""
    l = lv(); us = [u for u in h.cols() if h.pos(u, h.H)[1] > z0 - 2]
    if len(us) < 2: us = [1.6, 2]
    h.deck(lambda z: h.top(z) - 1.15, 'paint', shade(paintc, .9) if l == 0 else paintc, us)
    if l == 0: return
    for s in (0, 1):  # inside of the bulwark
        with (mirrored() if s else at()): A, B = h.line(lambda z: h.top(z) - 1.15, us, -.3), h.line(lambda z: h.top(z), us, -.3); skin([(max(0, x), y, z) for x, y, z in A], [(max(0, x), y, z) for x, y, z in B], 'paint', col)
    zc = z0 + 17; y = h.top(zc) - 1.1; n = 26 if l == 2 else 14; R = 7.4
    face('paint', 0x3a6f58, [(math.cos(a) * R, y, zc - math.sin(a) * R) for a in np.linspace(0, TAU, n + 1)[:-1]], [tuple(range(n))]); 
    for r0, r1 in ((6.3, 6.8), (2.8, 3.2)): V = [(math.cos(a) * r, y + .05, zc - math.sin(a) * r) for r in (r0, r1) for a in np.linspace(0, TAU, n + 1)[:-1]]; face('paint', 0xf4f0e0, V, [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)])
    [bx(a, b, y + .05, y + .06, zc + c, zc + d, 'paint', 0xf4f0e0, 'fklrb') for a, b, c, d in ((-1.3, -.8, -1.6, 1.6), (.8, 1.3, -1.6, 1.6), (-.8, .8, -.25, .25))]
    zm = h.L / 2 - 9; ym = h.top(zm) - 1; rod((0, ym, zm), (0, ym + 9, zm - .6), .28, 'paint', col, 7, .12); lamp_box(0, ym + 9, zm - .6, .5, .5, .5)
    if l == 2:
        for s in (-1, 1): cyl(s * 3.4, zm - 9, ym - .6, ym + .5, .8, 10, 'paint', 0xd8dad6); rod((s * 2.2, ym + .3, zm - 13), (s * 5.2, ym + .3, zm - 13), .7, 'metal', 0x6a7076, 9, cap=True); cb(s * 3.7, ym - .6, zm - 13, 3.6, .7, 1.4, 'metal', 0x4a5056)


def anchor(h, z, y):
    if lv() < 2: return
    for s in (-1, 1):
        f, _ = h.on_side(z, y, s)
        with at(**f): bx(-1.4, 1.4, -1.6, 1.4, -.4, .06, 'metal', 0x3c4248, 'k'); rod((0, 1.2, .3), (0, -1.0, .35), .2, 'metal', 0x5a6066, 6); rod((-1.1, -.7, .35), (0, -1.2, .4), .22, 'metal', 0x5a6066, 5); rod((1.1, -.7, .35), (0, -1.2, .4), .22, 'metal', 0x5a6066, 5)


def stern(h, name, col, cols):
    """The flat of the stern: the mooring deck lit behind its openings, cabins, the name and the home port."""
    H = h.H; w = h.at_z(-h.L / 2 + .1, H - 3) * .92
    with at(0, 0, -h.L / 2 - .02, ry=PI):
        n = 5; [(bx(x - w * .16, x + w * .16, H - 3.6, H - 1.5, -.02, .05, 'paint', shade(HULLW, .72), 'k'), qd((x - w * .15, H - 3.45, .07), (x + w * .15, H - 3.45, .07), (x + w * .15, H - 1.65, .07), (x - w * .15, H - 1.65, .07), 'lamp', 0xc89a60)) for x in np.linspace(-w * .78, w * .78, n)]
        for k, y in enumerate((4.0, H - 8.6)): V, F, U = [], [], []; m = 9; [(V.extend([(x - .6, y, .06), (x + .6, y, .06), (x + .6, y + 1.1, .06), (x - .6, y + 1.1, .06)]), F.append((4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 3)), U.extend([(i, k), (i + 1, k), (i + 1, k + 1), (i, k + 1)])) for i, x in enumerate(np.linspace(-w * .72, w * .72, m)) if True]; face('room', WINDOW, V, F, uv=U, seed=.4 + k * .3)
        words(name, 2.2, 'paint', col, 0, H - 5.4, .04, .05, res=1, space=1.1); words('NASSAU', 1.0, 'paint', col, 0, H - 7.1, .04, .04, res=1, space=1.2)


def names(h, text, size, z, y, col, kind='paint', space=1.05):
    if lv() == 0: return
    for s in (-1, 1):
        f, lean = h.on_side(z, y, s)
        with at(**f): words(text, size, kind, col, 0, 0, .06, .04, res=1, space=space)


def stage_mast(y, z, col=HULLW, high=11, balls=True):
    """The mast over the bridge: radar bars, domes for the satellites, a lamp."""
    l = lv(); rod((-2.6, y, z), (0, y + high * .72, z - 1.2), .42, 'paint', col, pick(8, 5, 3), .26); rod((2.6, y, z), (0, y + high * .72, z - 1.2), .42, 'paint', col, pick(8, 5, 3), .26); rod((0, y + high * .6, z - 1), (0, y + high, z - 1.2), .3, 'paint', col, pick(8, 5, 3), .1)
    if l: bx(-3.6, 3.6, y + high * .56, y + high * .6, z - 1.6, z - .4, 'paint', col); bx(-2.4, 2.4, y + high * .75, y + high * .79, z - 1.5, z - .7, 'paint', 0xdfe2e0); cb(0, y + high * .63, z + .3, 4.6, .3, .35, 'paint', 0xf0f2f0)
    lamp_box(0, y + high, z - 1.2, .5, .6, .5, 0xff4030)
    if balls: [ball(x, y + r * .8, q, r, 'paint', 0xf8f8f6, pick(14, 8, 5), pick(8, 5, 3)) for x, q, r in ((-8, z - 5, 2.1), (8, z - 5, 2.1), (-4.4, z - 9, 1.3), (4.4, z - 9, 1.3))]


def pool(x, z, w, d, y, col=0x46cfe0):
    bx(x - w / 2 - .7, x + w / 2 + .7, y, y + .45, z - d / 2 - .7, z + d / 2 + .7, 'stone', 0xe9e4d6, 'b'); qd((x - w / 2, y + .5, z + d / 2), (x + w / 2, y + .5, z + d / 2), (x + w / 2, y + .5, z - d / 2), (x - w / 2, y + .5, z - d / 2), 'pool', col)


def tube(path, r, col, rib=None):
    """A water slide."""
    P = spline(path, pick(9, 4, 2)); pipe(P, r, 'paint', col, pick(10, 7, 4), smooth=70)
    if rib and lv() == 2:
        T = np.gradient(P, axis=0)
        for p, t in list(zip(P, T))[::4]: t = t / np.linalg.norm(t) * .12; rod(p - t, p + t, r + .1, 'paint', rib, 10)


def helix(cx, cz, r, y0, y1, turns, a0=0, n=8):
    k = int(turns * n); return [(cx + math.cos(a0 + i / n * TAU) * r, y0 + (y1 - y0) * i / k, cz + math.sin(a0 + i / n * TAU) * r) for i in range(k + 1)]


# ---------------------------------------------------------------- one builder, three ships

def cruise(key, name, L, B, H, za, secs, sec, decks, dh, livery, cover, funnel, topside, *, cabin=3.2, boot=NAVY, fins=None, hull=None, rows=None, fore=26, high=5.0, stepf=1.7, stepa=3.4, wing=3.6, rail=GLASS, col=HULLW, namecol=NAVY, extra=None, slabc=None, boats=True):
    h = Hull(L, B, H, **(hull or {})); zf = za + secs * sec; hw = B / 2; y0 = H + high; top = y0 + decks * dh
    SHIPS[key] = dict(L=L, B=B, side=[za + sec * (i + .5) for i in range(secs)], top=top)
    zr0, zr1 = za - 14, zf - 4

    @thing(key + '_hull', sea=True, reach=3)
    def _hull():
        l = lv(); us, edges, cols = livery(h); us = sorted(set(h.cols()) | set(us)) if l else h.cols()
        h.band(-1.8, 1.3, 'paint', boot, us, ao=.2)
        for i, c in enumerate(cols): h.band(edges[i], edges[i + 1], 'paint', c, us, steps=pick(2, 1, 1) if i in (0, len(cols) - 1) else 1, ao=.25)
        h.transom([-1.8, 1.3], [boot]); h.transom(edges, cols)
        window_rows(h, rows, .07 if l == 2 else .16) if l else None
        if l == 0: h.band(H - 3.3, H - 1.5, 'room', WINDOW, [u for u in us if zr0 - 8 < h.pos(u, H)[1] < zf + 30] or us[2:5], out=.5, uv=.4)
        # decks: open ones fore and aft, the promenade between them
        h.deck(lambda z: H, 'deck', TEAK, [u for u in us if h.pos(u, H)[1] < zf + fore])
        foredeck(h, zf + fore - 6)
        if boats: recess(h, zr0, zr1, hw, H, high, np.arange(zr0 + 9, zr1 - 5, (zr1 - zr0 - 14) / pick(10, 10, 5)), cover, col)
        for s in (0, 1):  # what closes the side beyond the promenade
            with (mirrored() if s else at()):
                for a, b in ((zf + 1, zr1),) + (((zr0, za - 26),) if zr0 > za - 26 else ()): x0, x1 = h.at_z(a, H), h.at_z(b, H); qd((min(hw, x0), H, a), (min(hw, x1), H, b), (hw, H + high, b), (hw, H + high, a), 'paint', col)
        names(h, name, *(extra.get('name') or (3.4, L * .36, H - 2.6)), namecol)
        anchor(h, L * .40, H * .55)
        if l: # doors where the gangways go in
            for z in (-L * .12, L * .10): f, _ = h.on_side(z, 3.2, 1); 
            for z in (-L * .12, L * .10):
                for s in (-1, 1):
                    f, _ = h.on_side(z, 2.6, s)
                    with at(**f): bx(-2.2, 2.2, 0, 3.4, -.5, .10, 'paint', shade(col, .72), 'k'); qd((-1.8, .3, .11), (1.8, .3, .11), (1.8, 3.1, .11), (-1.8, 3.1, .11), 'paint', shade(col, .5)); l == 2 and [bx(x - .05, x + .05, .3, 3.1, .11, .16, 'paint', col, 'k') for x in (-.6, .6)]; lamp_box(0, 3.65, .3, 1.6, .12, .3, 0xffe0b0)
            stern(h, name, namecol, cols)

    @thing(key + '_side', sea=True, reach=2.4)
    def _side():
        balconies(-sec / 2, sec / 2, hw, y0, decks, dh, cabin, fins and (fins[0], [z for z in fins[1]]), col, rail, slabc=slabc); crown(-sec / 2, sec / 2, hw, top, col, rail)

    @thing(key + '_fore', sea=True, reach=2.6)
    def _fore():
        l = lv(); n = pick(18, 10, 6); br = decks - 2
        for k in range(-2 if boats else -1, decks):
            y = y0 + k * dh; d = fore - 1.2 - max(0, k) * stepf; w = hw if k >= 0 else hw - .4; yy, hh = (y, dh) if k >= 0 else (H + (k + 2) * high / 2, high / 2)
            path = front(w, zf, d, n); wide = k == br
            if k < 0 and not boats: continue
            deck_wall(path, yy, hh, bay=2.4, sill=.55 if wide else .9, head=2.5 if wide else 2.2, col=col, k=40 + k, glass='glass' if wide else 'room')
            nd = fore - 1.2 - (k + 1) * stepf if k >= 0 else d
            if k >= 0: lid(front(w, zf, d, n), y + dh, 'deck', TEAK)
            if l and k >= 0 and k < decks - 1: ring_wall(front(w - .1, zf, d - .1, n), y + dh, y + dh + 1.0, 'glass', rail); 
            if wide:  # the bridge reaches out over the water on both sides
                for s in (-1, 1): x0, x1 = sorted((s * (hw - 2), s * (hw + wing))); zc = zf + 1.5; bx(x0, x1, y - .25, y + dh, zc, zc + 4.4, 'paint', col); bx(x0 + .3 if s < 0 else x0, x1 if s < 0 else x1 - .3, y + .75, y + 2.35, zc + 4.35, zc + 4.46, 'glass', 0x141c24, 'k'); bx(*sorted((s * (hw + wing), s * (hw + wing + .06))), y + .75, y + 2.35, zc + .4, zc + 4.1, 'glass', 0x141c24); lamp_box(s * (hw + wing + .1), y + .3, zc + 2, .3, .3, .3, 0x40ff70 if s < 0 else 0xff3a30)
        crown_front = front(hw, zf, fore - 1.2 - decks * stepf + 1, n); ring_wall(crown_front, top, top + .7, 'paint', col); ring_wall(crown_front, top + .7, top + 2.3, 'glass', rail); lid(crown_front, top + .7, 'deck', TEAK)
        if extra.get('fore'): extra['fore'](h, zf, top)

    @thing(key + '_aft', sea=True, reach=2.6)
    def _aft():
        l = lv(); n = pick(14, 8, 5); zend = -L / 2 + 5
        for k in range(-1, decks):
            y = y0 + k * dh if k >= 0 else H; hh = dh if k >= 0 else high; d = (za - zend) - max(0, k) * stepa; w = min(hw, h.at_z(-L / 2 + 14, H) - .3) if k < 1 else hw - .2
            path = [(-x, za - (z - za)) for x, z in front(hw - .05, za, d, n, 3.4)]
            if k < 0: path = [(-x, za - (z - za)) for x, z in front(hw - 3.7, za, d - 6, n, 3.4)]
            deck_wall(path, y, hh, bay=3.0, sill=.42 if k >= 0 else .8, head=2.4 if k >= 0 else 3, col=col, k=70 + k)
            lid(path, y + hh, 'deck', TEAK)
            if k < 0: lid([(-x, za - (z - za)) for x, z in front(hw - .05, za, d, n, 3.4)], y + hh, 'paint', 0xdfe2de, up=False)
            if l: ring_wall([(x * 1.0, z - .02) for x, z in path] if k >= 0 else [(x, z) for x, z in path], y + hh, y + hh + 1.05, 'glass', rail)
            if l and k >= 0: e = [(-x, za - (z - za)) for x, z in front(hw + .1, za, d + .12, n, 3.4)]; ring_wall(e, y - .05, y + .34, 'paint', slabc or col); ring_wall([(x, z - .02) for x, z in e], y + .06, y + .2, 'lamp', shade(0xffd8a0, .9)) if k % 2 == 0 else None
        if extra.get('aft'): extra['aft'](h, za, top, dh, y0)

    @thing(key + '_top', sea=True, reach=3)
    def _top(): topside(h, za, zf, top, hw)


# ---- the Coralinda: white, a coral wave along the bow, slides that loop out over the side

def coral(h):
    L, H = h.L, h.H; t = lambda z: (z + L / 2) / L; k = lambda z, a=.34: max(0, min(1, (t(z) - a) / (1 - a)))
    c = lambda z: 1.3 + (H + 2.5 - 1.3) * k(z) ** 1.5; w = lambda z: 4.6 * math.sin(PI * min(1, k(z) * 1.02)) ** .7
    top = lambda z: h.top(z); cl = lambda f: (lambda z: min(top(z), max(1.3, f(z))))
    e1, e2 = cl(lambda z: c(z) - w(z) * .5), cl(lambda z: c(z) + w(z) * .5); e3 = cl(lambda z: e2(z) + .8 * min(1, k(z) * 9)); e4 = cl(lambda z: e3(z) + w(z) * .34)
    return [.5, .65, .8, .93, 1.06, 1.18, 1.3, 1.42, 1.54], [lambda z: 1.3, e1, e2, e3, e4, top], [HULLW, 0xff5f57, HULLW, 0x18a3a8, HULLW]


def coral_top(h, za, zf, top, hw):
    l = lv(); y = top + .7
    for s in (-1, 1):  # two slim funnels leaning back
        P = [(1.0, 0), (.95, 6), (.84, 13), (.80, 17.5)]
        for (a, h0), (b, h1), c in zip(P, P[1:], (HULLW, 0xff5f57, HULLW)):
            E = lambda k, yy: [(s * 6.5 + math.cos(q) * 2.9 * k, y + yy, -58 - yy * .42 - math.sin(q) * 6.4 * k) for q in np.linspace(0, TAU, pick(18, 11, 7))]
            skin(E(a, h0)[::1], E(b, h1), 'paint', c, smooth=60)
        rim = [(s * 6.5 + math.cos(q) * 2.9 * .8, y + 17.5, -58 - 7.35 - math.sin(q) * 6.4 * .8) for q in np.linspace(0, TAU, pick(18, 11, 7))[:-1]]; face('metal', 0x24272c, rim, [tuple(range(len(rim)))])
        with at(s * 9.5, y + 9.4, -62, ry=s * PI / 2): ball(0, 0, -.1, 2.3, 'sign', 0xfff6ee, pick(20, 12, 7), pick(8, 5, 3), (1, 1, .12)); l and pipe([(math.cos(a) * 1.5, math.sin(a) * 1.1 - .3, .22) for a in np.linspace(.2, PI - .2, 9)], .18, 'sign', 0xff5f57, 4)
    bx(-5, 5, y + 13.6, y + 14.6, -68, -60, 'paint', HULLW); bx(-13.5, 13.5, y, y + 4.6, -74, -48, 'paint', HULLW); l and bx(-13.6, 13.6, y + 1.2, y + 3.6, -73, -49, 'room', WINDOW, 'tbfk')
    # the water park: a tower with a spiral stair and four slides, one of them out over the sea
    zt = -30
    for x, z in ((-2.6, -2.6), (2.6, -2.6), (2.6, 2.6), (-2.6, 2.6)): rod((x, y, zt + z), (x, y + 17, zt + z), .3, 'paint', HULLW, pick(7, 5, 3))
    for q in (5.6, 11.2, 16.8): bx(-3.4, 3.4, y + q, y + q + .3, zt - 3.4, zt + 3.4, 'paint', 0xf2f4f2); l and ring_wall([(-3.4, zt + 3.4), (3.4, zt + 3.4), (3.4, zt - 3.4), (-3.4, zt - 3.4), (-3.4, zt + 3.4)], y + q + .3, y + q + 1.4, 'glass', 0x4fc3cf)
    turn([(4.6, y + 20.0), (2.6, y + 21.6), (.3, y + 23.6)], pick(12, 8, 4), 'fabric', 0xff7a5a, 0, zt, cap='b'); lamp_box(0, y + 23.4, zt, .5, .6, .5, 0xff4030)
    tube([(0, y + 17.6, zt + 3)] + helix(4, zt + 13, 6.2, y + 16.2, y + 3.0, 2.4, -PI * .7), .95, 0xffc02e, 0xf29a1c)
    tube([(3, y + 12, zt), (12, y + 11.6, zt - 1), (hw + 5.5, y + 10.2, zt + 4), (hw + 6.4, y + 8.6, zt + 12), (hw + 2, y + 7.2, zt + 19), (10, y + 5.4, zt + 20), (4, y + 3, zt + 22)], .95, 0x25b7c4, 0x1b8d9c)
    tube([(-3, y + 12, zt), (-12, y + 11.4, zt - 2), (-hw - 5, y + 9.8, zt - 8), (-hw - 5.4, y + 8.2, zt - 1), (-hw + 1, y + 6.4, zt + 7), (-9, y + 4, zt + 12), (-6, y + 2.6, zt + 18)], .95, 0xff5f57, 0xd8443e)
    tube([(0, y + 17.6, zt - 3)] + helix(-3, zt - 13, 5, y + 15.5, y + 4.5, 2.0, PI * .4), .8, 0x8ed04a, 0x6aaa30)
    if l == 2: [rod((x, y, z), (x, y + q, z), .16, 'paint', HULLW, 5) for x, z, q in ((4, zt + 13, 15), (12, zt, 11), (-12, zt - 1, 11), (hw - 1, zt + 12, 8), (-hw + 1, zt - 3, 8), (-3, zt - 13, 14))]
    pool(0, 22, 14, 22, y); pool(-10, 2, 5, 5, y); pool(10, 2, 5, 5, y)
    # a big screen facing the pool, a glass canopy forward, a climbing wall
    bx(-8, 8, y + 5, y + 14, 40, 41.4, 'paint', 0x22262c); qd((8, y + 5.5, 39.95), (-8, y + 5.5, 39.95), (-8, y + 13.5, 39.95), (8, y + 13.5, 39.95), 'sign', 0x3a8fd0); [bx(s * 7 - .5, s * 7 + .5, y, y + 5, 40, 41.2, 'paint', HULLW) for s in (-1, 1)]
    A = [(math.cos(a) * 15, y + math.sin(a) * 6.4) for a in np.linspace(0, PI, pick(13, 9, 6))]; skin([(x, q, 68) for x, q in A][::-1], [(x, q, 46) for x, q in A][::-1], 'glass', 0x9ccbd6); [face('glass', 0x9ccbd6, [(x, q, z) for x, q in (A if z > 50 else A[::-1])], [tuple(range(len(A)))]) for z in (68, 46)]
    if l: [pipe([(x * 1.004, q + .05, z) for x, q in A], .16, 'paint', HULLW, 4) for z in np.linspace(46, 68, pick(7, 4, 2))]
    stage_mast(y, zf + 5); bulbs((0, y + 23, zt), (0, y + 11, zf + 4), pick(30, 22, 12), 5, .3); bulbs((0, y + 11, zf + 4), (0, h.top(h.L / 2 - 9) + 8, h.L / 2 - 10), pick(26, 18, 9), 4, .3); bulbs((0, y + 23, zt), (0, top - 18, -h.L / 2 + 10), pick(30, 20, 10), 5, .3)


cruise('coralinda', 'CORALINDA', 290, 38, 15, -84, 5, 32, 8, 2.9, coral, 0xff7a3c, None, coral_top, rows=[(3.4, -120, 100, 3.2, .9, .9), (6.4, -124, 104, 3.2, .9, .9), (9.0, -124, 90, 3.2, 1.1, 1.0), (11.4, -120, 84, 3.2, 2.2, 1.9)], extra=dict(name=(4.2, 92, 11.2)), slabc=None, fins=(0xff5f57, [-16, 0]))


# ---- the Solana: as long as the pier, blue waves and a rising sun, a split stern with an outdoor theatre, a wheel on top

def waves(h):
    H = h.H; a = lambda z: 4.4 + 1.2 * math.sin(z * .058) + .5 * math.sin(z * .13 + 1); b = lambda z: a(z) + 1.5 + .9 * math.sin(z * .071 + 2); c = lambda z: b(z) + 1.2 + .8 * math.sin(z * .05 + 4); zs, R = 112, 8.2
    sun = lambda z: max(c(z), c(zs) - .4 + math.sqrt(max(0, R * R - (z - zs) ** 2))); lim = lambda f: (lambda z: min(f(z), h.top(z)))
    dense = [1 + (z - h.pos(1, H)[1]) / (h.pos(2, H)[1] - h.pos(1, H)[1]) for z in zs + np.sin(np.linspace(-PI / 2, PI / 2, pick(17, 9, 3))) * R]
    return list(np.linspace(0, 1, pick(36, 20, 5))) + dense, [lambda z: 1.3, lim(a), lim(b), lim(c), lim(sun), h.top], [0x0f4f8f, 0x1b86c0, 0x4fc4d6, 0xffb52e, HULLW]


def sun_disc(x, y, z, r, ry, col=0xffc23a):
    with at(x, y, z, ry=ry):
        n = pick(24, 14, 8); ball(0, 0, 0, r * .56, 'sign', col, n, 4, (1, 1, .1))
        if lv(): [face('sign', 0xffa42a, [(math.cos(a - .13) * r * .66, math.sin(a - .13) * r * .66, .12), (math.cos(a + .13) * r * .66, math.sin(a + .13) * r * .66, .12), (math.cos(a) * r, math.sin(a) * r, .12)], [(0, 1, 2)]) for a in np.linspace(0, TAU, 13)[:-1]]


def solana_top(h, za, zf, top, hw):
    l = lv(); y = top + .7
    n = pick(22, 13, 8); E = lambda k, yy, back: [(math.cos(q) * 6.2 * k, y + yy, -34 - back - math.sin(q) * 11 * k) for q in np.linspace(0, TAU, n)]  # one tall funnel like a shark's fin
    for (a, h0, b0), (b, h1, b1), c in zip(((1, 0, 0), (.9, 7, 3), (.78, 14, 8), (.70, 18, 12)), ((.9, 7, 3), (.78, 14, 8), (.70, 18, 12), (.66, 20.5, 14.4)), (0x0f4f8f, 0x0f4f8f, 0x1b86c0, 0xffb52e)): skin(E(a, h0, b0), E(b, h1, b1), 'paint', c, smooth=60)
    face('metal', 0x24272c, E(.66, 20.5, 14.4)[:-1], [tuple(range(n - 1))])
    for s in (-1, 1): sun_disc(s * 5.8, y + 9.2, -39.5, 4.6, s * PI / 2)
    # the wheel, on the aft deck
    zc, R, yc = -96, 13.5, y + 15.5; m = pick(32, 18, 10)
    for x in (-1.5, 1.5):
        pipe([(x, yc + math.sin(a) * R, zc + math.cos(a) * R) for a in np.linspace(0, TAU, m + 1)[:-1]], .24, 'paint', HULLW, pick(6, 4, 3), closed=True)
        if l: [rod((x * .5, yc, zc), (x, yc + math.sin(a) * R, zc + math.cos(a) * R), .09, 'paint', HULLW, 3) for a in np.linspace(0, TAU, 17 if l == 2 else 9)[:-1]]
    [rod((s * 4.4, y, zc + q), (s * 1.6, yc, zc), .42, 'paint', 0x1b86c0, pick(7, 5, 3)) for s in (-1, 1) for q in (-7, 7)]; rod((-2, yc, zc), (2, yc, zc), .8, 'paint', 0xffb52e, 10, cap=True)
    for i in range(16): a = i / 16 * TAU; ball(0, yc + math.sin(a) * R - .9, zc + math.cos(a) * R, 1.15, 'glass' if i % 2 else 'paint', (0xffb52e, 0x4fc4d6, 0xff7a5a, 0xf4f4f0)[i % 4], pick(9, 6, 4), pick(6, 4, 3)); l and cb(1.75, yc + math.sin(a) * R - .15, zc + math.cos(a) * R, .3, .3, .3, 'lamp', 0xffe2a0, 'l')
    # an arm that lifts a glass ball over the ship, half way up
    rod((0, y, 44), (0, y + 15, 60), 1.0, 'paint', HULLW, pick(9, 6, 4), .7); ball(0, y + 17, 61.5, 3.4, 'glass', 0x7fb6c8, pick(18, 11, 7), pick(10, 7, 4)); l and turn([(3.45, y + 16.8), (3.5, y + 17.2)], pick(18, 11, 7), 'paint', HULLW, 0, 61.5, cap=''); lamp_box(0, y + 20.4, 61.5, .5, .5, .5, 0xff4030)
    for x in (-9, 9): pool(x, 20, 8, 16, y); 
    pool(0, 0, 10, 12, y); [bx(-14, 14, y, y + 3.4, a, b, 'paint', HULLW) or (l and bx(-14.1, 14.1, y + 1, y + 2.8, a + 1, b - 1, 'room', WINDOW, 'tbfk')) for a, b in ((-56, -22), (32, 40))]
    # striped shades round the pools
    if l: [turn([(2.4, y + 2.6), (.1, y + 3.6)], 8 if l == 2 else 5, 'fabric', c, x, z, cap='b') for x, z, c in ((-16, 12, 0xffb52e), (-16, 22, 0xf4f4f0), (16, 12, 0xf4f4f0), (16, 22, 0xffb52e), (-16, 2, 0x4fc4d6), (16, 2, 0x4fc4d6))]
    tube([(8, y + 11, -12), (12, y + 10, -8)] + helix(13, 2, 4.2, y + 9.4, y + 2.2, 2, -PI / 2), .9, 0xffb52e, 0xe8941c); [rod((8 + a, y, -12 + b), (8 + a, y + 11, -12 + b), .22, 'paint', HULLW, 5) for a in (-1.4, 1.4) for b in (-1.4, 1.4)]; bx(6, 10, y + 10.6, y + 11, -14, -10, 'paint', 0x1b86c0)
    stage_mast(y, zf + 4, high=12); bulbs((0, y + 20, -48), (0, y + 12, zf + 3), pick(36, 24, 12), 6, .3); bulbs((0, y + 12, zf + 3), (0, h.top(h.L / 2 - 9) + 8, h.L / 2 - 10), pick(28, 18, 9), 4, .3)


def theatre(h, za, top, dh, y0):
    """The stern opens in the middle: a stage with water jets of light and a screen."""
    if lv() == 0: return
    z = -h.L / 2 + 3.4; pool(0, z + 6, 16, 8, h.H + .05, 0x2f9fd8); [rod((x, h.H, z + 1), (x * .8, h.H + 15, z + 3), .2, 'paint', HULLW, 5) for x in (-9, 9)]; rod((-7.3, h.H + 15, z + 3), (7.3, h.H + 15, z + 3), .2, 'paint', HULLW, 5); [lamp_box(x, h.H + 14.6, z + 3, .7, .4, .7, c) for x, c in ((-5, 0xff6ac0), (-1.7, 0x6ad8ff), (1.7, 0xffd060), (5, 0xb088ff))]


cruise('solana', 'SOLANA STAR', 312, 40, 15.5, -92, 5, 34, 9, 2.9, waves, 0xffa21c, None, solana_top, boot=0xc8a040, rows=[(6.8, -128, 60, 3.4, .9, .9), (10.2, -128, 88, 3.4, 1.1, 1.0), (12.2, -126, 88, 3.4, 2.4, 1.9)], hull=dict(rake=13, bow=(.17, .27), stern=.92), extra=dict(name=(3.7, 78, 12.9), aft=theatre), namecol=0x0f4f8f, rail=0x74b8d0, slabc=None, fins=None, cabin=3.4)


# ---- the Lady Meridian: an ocean liner of the old school, dark hull, two red funnels, long open promenades

def liner(h):
    return [], [lambda z: 1.3, lambda z: h.H - 4.6 + max(0, z / h.L) ** 2 * 6, lambda z: h.H - 4.2 + max(0, z / h.L) ** 2 * 6, h.top], [0x17233a, 0xd8b050, HULLW]


def lady_top(h, za, zf, top, hw):
    l = lv(); y = top + .7; n = pick(24, 14, 8)
    for zc in (-34, 14):  # raked round funnels, black at the lip
        E = lambda k, yy: [(math.cos(q) * 4.6 * k, y + yy, zc - yy * .28 - math.sin(q) * 6.4 * k) for q in np.linspace(0, TAU, n)]
        for a, b, c, r in ((0, 13, 0xd8432c, 1), (13, 13.7, 0xf4f0e6, 1), (13.7, 14.4, 0xd8432c, 1), (14.4, 18, 0x17181c, 1.0)): skin(E(r, a), E(r, b), 'paint', c, smooth=60)
        face('metal', 0x17181c, E(.96, 17.6)[:-1], [tuple(range(n - 1))]); l == 2 and [pipe(E(1.02, q), .09, 'paint', 0xb83824, 4) for q in (3, 6.5, 10)]
        for s in (-1, 1): l and rod((s * 9, y, zc + 4), (s * 3.4, y + 15, zc - 4), .06, 'metal', 0x9aa0a4, 3); lamp_box(s * 7, y + 2.4, zc, .8, .5, .8, 0xffc890)
        bx(-8, 8, y, y + 2.8, zc - 9, zc + 9, 'paint', HULLW); l and bx(-8.1, 8.1, y + 1, y + 2.2, zc - 8, zc + 8, 'room', WINDOW, 'tbfk')
    pool(0, -62, 9, 14, y); [boat(s * (hw - 3), y + .6, z, 7, 2.6, 0xd8432c, s) for s in (-1, 1) for z in (-14, -4)] if l else None
    # cowl ventilators in rows, a glass lantern over the saloon, masts fore and aft with flags' worth of lamps between them
    if l: [(cyl(x, z, y, y + 2.2, .5, pick(9, 6, 4), 'paint', HULLW, cap=''), ball(x, y + 2.5, z + .3, .85, 'paint', 0xd8432c, pick(9, 6, 4), pick(6, 4, 3))) for x in (-11, 11) for z in (-44, -22, 2, 26)]
    turn([(6.4, y), (6.4, y + 2.4), (5.4, y + 4.4), (3, y + 5.8), (.2, y + 6.4)], pick(18, 12, 7), 'glass', 0x9ccbd6, 0, 38, cap=''); l and [pipe([(math.cos(a) * r, q, 38 + math.sin(a) * r) for r, q in ((6.45, y + 2.4), (5.45, y + 4.45), (3, y + 5.86), (.2, y + 6.45))], .1, 'paint', HULLW, 3) for a in np.linspace(0, TAU, 13)[:-1]]
    stage_mast(y, zf + 4, high=17, balls=False)
    rod((0, y, -78), (0, y + 15, -80), .4, 'paint', 0xe8d8b0, pick(8, 5, 3), .15); lamp_box(0, y + 15, -80, .5, .5, .5)
    bulbs((0, y + 16, zf + 3), (0, y + 14.6, -80), pick(48, 32, 14), 0, .3); bulbs((0, y + 16, zf + 3), (0, h.top(h.L / 2 - 8) + 8, h.L / 2 - 9), pick(28, 18, 9), 3, .3); bulbs((0, y + 14.6, -80), (0, h.H + 4, -h.L / 2 + 3), pick(20, 14, 7), 2, .3)


cruise('lady', 'LADY MERIDIAN', 262, 32, 15, -76, 5, 28, 6, 2.95, liner, 0xf4f0e6, None, lady_top, boot=0x9a3326, rows=[(3.2, -108, 84, 2.8, .8, .8), (5.8, -110, 88, 2.8, .8, .8), (8.2, -110, 88, 2.8, .8, .8), (12.0, -104, 74, 2.8, 1.5, 1.7)], hull=dict(rake=22, bow=(.10, .20), stern=.72, sheer=4.0, tail=.18), extra=dict(name=(2.6, 88, 13.4)), fore=30, stepf=3.0, stepa=5.4, wing=2.2, rail=0xb8ccd0, namecol=0xd8b050, cabin=2.8)


# ---------------------------------------------------------------- the container ship

BOXES = [0xb5432f, 0x24567f, 0x2f7d6b, 0xd0892f, 0x8a939a, 0xe0ddd2, 0x5d466f, 0x3a6fa8, 0x9a2f3a, 0x46505a]


def stack(cols, bays, high, l=12.2, w=2.44, t=2.6, gap=.12, seed=0, logo=.16, slotk='deck', x0=0, y0=0, z0=0, ends=True):
    """A block of containers seen from outside: cols across x, bays along z, up to `high` tiers. high(i, j) gives the tiers at a place."""
    H = [[int(high(i, j)) for j in range(bays)] for i in range(cols)]; W = cols * (w + gap); Z = bays * (l + .5); c = lambda i, j, k: BOXES[int(hashy(i + seed, j * 3 + 1, k * 7) * len(BOXES)) % len(BOXES)]; L = lv()
    at_ = lambda i, j: H[i][j] if 0 <= i < cols and 0 <= j < bays else 0; s = .55
    for i in range(cols):
        xa = x0 - W / 2 + i * (w + gap); xb = xa + w
        for j in range(bays):
            za = z0 - Z / 2 + j * (l + .5); zb = za + l; n = H[i][j]
            if n: qd((xa, y0 + n * t, zb), (xb, y0 + n * t, zb), (xb, y0 + n * t, za), (xa, y0 + n * t, za), 'metal', shade(c(i, j, n - 1), .92))
            for k in range(n):
                y, col = y0 + k * t, c(i, j, k); b = y + t - .06
                if k >= at_(i + 1, j): qd((xb, y, zb), (xb, y, za), (xb, b, za), (xb, b, zb), slotk, col, uv=(0, 0, l * s, t * .05))
                if k >= at_(i - 1, j): qd((xa, y, za), (xa, y, zb), (xa, b, zb), (xa, b, za), slotk, col, uv=(0, 0, l * s, t * .05))
                if L == 0 and (0 < j < bays - 1) and k < max(at_(i, j - 1), at_(i, j + 1)): continue
                if ends or j in (0, bays - 1):
                    if k >= at_(i, j + 1) or L == 2: qd((xa, y, zb), (xb, y, zb), (xb, b, zb), (xa, b, zb), 'metal', shade(col, .9)); L == 2 and [bx(x - .03, x + .03, y + .1, b - .1, zb, zb + .06, 'metal', 0xc4c8ca, 'kbt') for x in (xa + .8, xa + 1.64)]
                    if k >= at_(i, j - 1) or L == 2: qd((xb, y, za), (xa, y, za), (xa, b, za), (xb, b, za), 'metal', shade(col, .9))


@thing('boxship', sea=True, reach=3)
def boxship():
    """A container ship, 236 m, loaded five high; the bridge stands two thirds back."""
    l = lv(); h = Hull(236, 32, 13, rake=12, fine=(1.8, 2.3), bow=(.24, .30), stern=.94, sheer=3.4, tail=.10); us = h.cols(); green = 0x1d5a52
    h.band(-1.8, 2.6, 'paint', 0x8a2f26, us, ao=.2); h.band(2.6, h.top, 'paint', green, us, steps=pick(2, 1, 1), ao=.25); h.transom([-1.8, 2.6, h.H], [0x8a2f26, green]); h.deck(lambda z: h.top(z) - (1.2 if z > 84 else 0), 'paint', 0x7a4038, us)
    if l:
        for s in (-1, 1): f, _ = h.on_side(4, 7.2, s); [words('TIDEWAY', 7.4, 'paint', 0xf2f2ea, 0, 0, .1, .05, res=1, space=1.25) for _ in [0] if [M.append(M[-1] @ np.array(place((f['x'], f['y'], f['z']), 0, f['ry'])))]] and M.pop()
        names(h, 'MANGROVE TRADER', 1.9, 94, 12.4, 0xf2f2ea); anchor(h, 100, 8.4)
    for j, z in enumerate([-100, -86.5, -73] + [-40 + i * 13.4 for i in range(10)]):
        m = 12 if z < 66 else 10 if z < 76 else 8; stack(m, 1, lambda i, _: 4 + (hashy(i // 3, j, 5) > .3) + (hashy(i // 4, j, 8) > .5) - (1 if z > 70 else 0), y0=h.H + 1.2, z0=z, seed=j * 13, slotk='deck')
        if l: [bx(x - .3, x + .3, h.H, h.H + 9, z + 6.5, z + 7.0, 'paint', 0xd8a030, 'b') for x in np.linspace(-15, 15, 5 if l == 2 else 3)]; bx(-15.4, 15.4, h.H + 6.4, h.H + 6.7, z + 6.4, z + 7.1, 'paint', 0xd8a030, 'b')
    z0, z1, yb = -64, -50, h.H
    for k in range(9):
        y = yb + k * 2.9; w = 12.5 if k < 8 else 15.6; P = [(-w, z1), (w, z1), (w, z0), (-w, z0), (-w, z1)]; deck_wall(P, y, 2.9, bay=3.0, sill=1.0 if k < 8 else .7, head=2.0 if k < 8 else 2.5, col=0xf0f0ea, k=k, glass='room' if k < 8 else 'glass')
    y = yb + 26.1; qd((-15.6, y, z1), (15.6, y, z1), (15.6, y, z0), (-15.6, y, z0), 'paint', 0x6a8a80); bx(-3.2, 3.2, yb, y + 5, z0 - 9, z0 - 2, 'paint', green); bx(-3.25, 3.25, y + 2, y + 3.6, z0 - 9.05, z0 - 1.95, 'paint', 0xf2f2ea, 'tb'); [cyl(x, z0 - 6, y + 5, y + 7.4, .7, pick(10, 7, 4), 'metal', 0x25272b) for x in (-1.6, 1.2)]
    rod((0, y, z1 - 4), (0, y + 9, z1 - 5), .35, 'paint', 0xf0f0ea, pick(8, 5, 3), .15); lamp_box(0, y + 9, z1 - 5, .6, .6, .6, 0xff4030); l and cb(0, y + 5, z1 - 4, 4.4, .3, .4, 'paint', 0xf0f0ea); [lamp_box(s * 15.6, y - 1.2, z1, .6, .5, .6) for s in (-1, 1)]
    rod((0, h.top(108) - 1, 108), (0, h.top(108) + 9, 107.4), .3, 'paint', 0xf0f0ea, pick(8, 5, 3), .12); lamp_box(0, h.top(108) + 9, 107.4, .5, .5, .5)


# ---------------------------------------------------------------- small craft

def cabin(x0, x1, y0, y1, z0, z1, col=HULLW, lean=.25, band=(.35, .8), glass=0x141c24, tint=0, room=False):
    """A deckhouse with raked ends and a dark band of windows."""
    e = (y1 - y0) * lean; P = lambda t: [(x0 + .1 * t, z1 - e * t), (x1 - .1 * t, z1 - e * t), (x1 - .1 * t, z0 + e * .4 * t), (x0 + .1 * t, z0 + e * .4 * t), (x0 + .1 * t, z1 - e * t)]; Y = lambda t: y0 + (y1 - y0) * t
    for a, b, k, c in ((0, band[0], 'paint', col), (band[0], band[1], 'room' if room else 'glass', glass), (band[1], 1, 'paint', col)): skin([(x, Y(a), z) for x, z in P(a)], [(x, Y(b), z) for x, z in P(b)], k, c, bay=2.0 if k == 'room' else 0, tint=tint if k == 'paint' else 0, ao=.2)
    q = P(1)[:-1]; o = .22; ring_wall([(x + o * (1 if x > 0 else -1), z + o * (1 if z > (z0 + z1) / 2 else -1)) for x, z in q + q[:1]], y1, y1 + .14, 'paint', col); lid([(x + o * (1 if x > 0 else -1), z + o * (1 if z > (z0 + z1) / 2 else -1)) for x, z in q], y1 + .14, 'paint', col)


def small_hull(L, B, H, bow=.3, sheer=.8, stern=.86, side=HULLW, boot=0x23303a, stripe=None, deckc=TEAK, tint=0, rake=2.0):
    h = Hull(L, B, H, rake=rake, fine=(1.7, 2.2), bow=(-.02, .06), stern=stern, sheer=sheer, tail=.3); us = pick([0, .3, .7, 1, 1.25, 1.5, 1.7, 1.85, 1.95, 2], [0, .5, 1, 1.4, 1.75, 2], [0, 1, 1.6, 2])
    h.band(-.6, .25, 'paint', boot, us, ao=.2); s = stripe
    if s: h.band(.25, lambda z: h.top(z) * .72, 'paint', side, us, tint=tint, ao=.2); h.band(lambda z: h.top(z) * .72, lambda z: h.top(z) * .80, 'paint', s, us, ao=.2); h.band(lambda z: h.top(z) * .80, h.top, 'paint', side, us, tint=tint, ao=.2)
    else: h.band(.25, h.top, 'paint', side, us, tint=tint, ao=.2)
    x, z = h.pos(0, H); qd((x, -.6, z), (-x, -.6, z), (-x, H, z), (x, H, z), 'paint', side, tint=tint); h.deck(lambda z: h.top(z) - .12, 'deck', deckc, us); return h


def yacht(L, B, H, tiers, col=HULLW, tint=0, boot=0x23303a, heli=False, stripe=None, glass=0x141c24):
    """A motor yacht: a long flared hull, white decks stepping back, black glass, a mast like a fin."""
    l = lv(); h = small_hull(L, B, H, side=HULLW, tint=tint, sheer=H * .42, boot=boot, stripe=stripe, rake=L * .07)
    if l: ports(h, -L * .30, L * .24, L * .075, H * .42, L * .045, H * .22, .05 if l == 2 else .1, kind='room')
    y, a, b, w = H, -L * .34, L * .20, B / 2 - .55
    for k in range(tiers):
        hh = 2.45 if L > 30 else 2.2; cabin(-w, w, y, y + hh, a, b, col, lean=.5 if k == tiers - 1 else .35, glass=glass, room=k == 0 and l > 0)
        if l: # the overhang aft on slim posts, with its lamps
            bx(-w - .1, w + .1, y + hh, y + hh + .14, a - L * .08, a + .3, 'paint', col); [rod((s * (w - .2), y, a - L * .07), (s * (w - .2), y + hh, a - L * .07), .06, 'chrome', 0xd8dcde, 5) for s in (-1, 1)]; bx(-w * .8, w * .8, y + hh - .05, y + hh - .02, a - L * .06, a - L * .05, 'lamp', 0xffdca8); l == 2 and [railing((s * w, y + hh + .14, a - L * .075), (s * w, y + hh + .14, a + L * .02), .8, 0xd8dcde, .9, 'chrome', thin=.018) for s in (-1, 1)]
        y += hh + .14; a += L * .035; b -= L * (.085 if k else .10); w -= B * .06
    rod((0, y - .1, (a + b) / 2 - 1), (0, y + L * .06, (a + b) / 2 - 2), .22, 'paint', col, pick(7, 5, 3), .1); l and [cb(0, y + L * .03, (a + b) / 2 - 1.6, B * .34, .12, .5, 'paint', col), ball(-B * .13, y + L * .03 + .5, (a + b) / 2 - 1.6, .45, 'paint', HULLW, 8, 5), ball(B * .13, y + L * .03 + .5, (a + b) / 2 - 1.6, .45, 'paint', HULLW, 8, 5)]; lamp_box(0, y + L * .06, (a + b) / 2 - 2, .22, .25, .22)
    if l: bx(-B * .36, B * .36, .1, .3, -L / 2 - L * .05, -L / 2 + .2, 'deck', TEAK); bx(-B * .30, B * .30, .32, .36, -L / 2 - .02, -L / 2 - .06, 'lamp', 0x4fc8ff)  # a bathing platform with blue lamps under it
    if l == 2:
        P = [h.line(lambda z: h.top(z) + .85, [u for u in np.linspace(1.0, 1.96, 8)])]; [pipe([(s * max(.05, x - .12), yy, z) for x, yy, z in P[0]], .028, 'chrome', 0xd8dcde, 4) for s in (-1, 1)]; [rod((s * max(.05, x - .12), yy - .95, z), (s * max(.05, x - .12), yy, z), .02, 'chrome', 0xd8dcde, 3) for s in (-1, 1) for x, yy, z in P[0]]
        for s in (-1, 1): boat(s * B * .20, y - .1, a - 1.2, 3.8, 1.3, 0x38434c, s) if L > 40 else None
    return h


@thing('yacht_l', sea=True, reach=1.6)
def yacht_l():
    """A 58 m superyacht. Tint: its hull."""
    yacht(58, 10.4, 4.3, 3, tint=1)
@thing('yacht_m', sea=True, reach=1.3)
def yacht_m():
    """A 34 m motor yacht."""
    yacht(34, 7.4, 3.0, 2, tint=1, stripe=0xb8bcc0)
@thing('yacht_x', sea=True, reach=1.5)
def yacht_x():
    """An explorer yacht, 46 m: high straight bow, working deck with a tender and a crane."""
    l = lv(); h = small_hull(46, 9.6, 4.2, side=HULLW, tint=1, sheer=2.6, boot=0x7a2f28, rake=1.2, stern=.95); w = 4.0; y = 4.2
    for k, (a, b) in enumerate(((-4, 15), (-2, 13), (1, 11.6))): cabin(-w + k * .3, w - k * .3, y, y + 2.6, a, b, HULLW, lean=-.12 if k == 2 else .1, room=k < 2 and l > 0); y += 2.74
    lattice((0, y - .3, 6), (0, y + 6, 6), .9, .9, .08, HULLW, 5); lamp_box(0, y + 6, 6, .3, .3, .3); l and [ball(s * 2, y + .6, 4, .7, 'paint', HULLW, 9, 6) for s in (-1, 1)]
    boat(1.6, 4.2, -13, 7.5, 2.4, 0xe06a2c); rod((-2.6, 4.2, -9), (-2.6, 8.4, -9), .28, 'paint', 0xe8b040, 7); rod((-2.6, 8.4, -9), (1.2, 9.2, -14), .2, 'paint', 0xe8b040, 6, .12); l and [bx(-3.6, -1.2, 4.2, 6.6, -18, -12, 'deck', 0xd8dad8)]


@thing('sloop', sea=True, reach=.8)
def sloop():
    """A 15 m cruising yacht at anchor, sails furled."""
    l = lv(); h = small_hull(15, 4.2, 1.3, side=HULLW, tint=1, sheer=.4, stripe=0x2a4a7a, rake=1.6, stern=.7); cabin(-1.3, 1.3, 1.25, 1.95, -2.5, 3.4, HULLW, 1.0, (.3, .75)); rod((0, 1.2, 1.2), (0, 20.5, 1.0), .10, 'metal', 0xd8dcde, pick(7, 5, 3), .06)
    rod((0, 2.9, 1.0), (0, 2.8, -5.2), .16, 'fabric', 0x2a4a7a, pick(7, 5, 3)); lamp_box(0, 20.5, 1, .16, .2, .16)
    if l: [rod((0, 20.2, 1), p, .014, 'metal', 0x9aa0a4, 3) for p in ((0, 1.7, 7.3), (0, 1.3, -7.2), (2.0, 1.4, .6), (-2.0, 1.4, .6))]; rod((0, 1.7, 7.2), (0, 18, 1.6), .06, 'fabric', 0xf0f0ea, 5); bx(-1.6, 1.6, 3.1, 3.16, -5.4, -2.4, 'fabric', 0x2a4a7a); [rod((s * 1.5, 1.3, z), (s * 1.5, 3.1, z), .02, 'chrome', 0xd8dcde, 3) for s in (-1, 1) for z in (-5.2, -2.6)]


@thing('sloop_sail', sea=True, reach=.8)
def sloop_sail():
    """The same yacht under sail, leaning a little."""
    l = lv()
    with at(rz=-.12):
        h = small_hull(15, 4.2, 1.3, side=HULLW, tint=1, sheer=.4, rake=1.6, stern=.7); cabin(-1.3, 1.3, 1.25, 1.95, -2.5, 3.4, HULLW, 1.0, (.3, .75)); rod((0, 1.2, 1.2), (0, 20.5, 1.0), .10, 'metal', 0xd8dcde, pick(6, 4, 3), .06); n = pick(7, 4, 2)
        for (a, b, c), belly in ((((0, 2.8, .95), (0, 20.2, .95), (.9, 2.8, -5.4)), .9), (((0, 1.8, 7.2), (0, 18.4, 1.3), (1.1, 2.4, -.6)), 1.1)):
            a, b, c = map(np.array, (a, b, c)); V = []
            for i in range(n + 1):
                for j in range(n + 1): t, s = i / n, j / n; p = a + (b - a) * t + (c - a) * s * (1 - t); V.append((p[0] + belly * math.sin(PI * s) * (1 - t) * .9, p[1], p[2]))
            Q = [(i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j) for i in range(n) for j in range(n)]; face('fabric', 0xf6f4ec, V, Q + [q[::-1] for q in Q], smooth=70)
        l and cb(-.6, 1.6, -4.4, .5, 1.1, .5, 'fabric', 0xd8503a)


@thing('pilot', sea=True, reach=1)
def pilot():
    """The pilots' launch, 18 m: orange deckhouse, PILOT in big letters."""
    l = lv(); h = small_hull(18, 5.4, 2.0, side=0x1a3454, boot=0x8a2f26, stripe=0xf4f4f0, sheer=.9, deckc=0x5a6066, stern=.92, rake=2.4); cabin(-1.9, 1.9, 1.9, 4.7, -3.4, 2.4, 0xf0782c, .3, (.45, .82)); rod((0, 4.8, -.8), (0, 8.2, -1.4), .1, 'metal', 0xe8eaea, 6); cb(0, 6.1, -1, 2.2, .14, .3, 'paint', HULLW); cb(0, 8.2, -1.4, .3, .4, .3, 'lamp', 0xff4030); cb(0, 7.4, -1.3, .3, .4, .3, 'lamp', 0xffffff)
    if l: [words('PILOT', 1.25, 'paint', 0xf4f4f0, s * 1.93, 2.55, -.6, .03, ry=s * PI / 2, res=1) for s in (-1, 1)]; [pipe([(s * (h.at_z(z, 1.6) + .06), 1.6 + .045 * (z + 8), z) for z in np.linspace(-8.5, 5.5, 8)], .16, 'rubber', 0x17181b, 5) for s in (-1, 1)]; [railing((s * 2.35, 2.0, -8.6), (s * 2.35, 2.1, 3), 1.0, 0xe8eaea, 1.2, 'metal', thin=.02) for s in (-1, 1)] if l == 2 else None


@thing('tug_a', sea=True, reach=1.4)
def tug_a():
    """A harbour tug, 28 m: low red hull hung with rubber, a round wheelhouse high up, two funnels."""
    l = lv(); h = small_hull(28, 10.6, 2.6, side=0xb8302a, boot=0x26282c, sheer=2.0, deckc=0x6a4038, stern=.96, rake=1.8); n = pick(14, 9, 6)
    cabin(-3.4, 3.4, 2.5, 5.4, -4.5, 6, 0xf2efe4, .12, (.45, .72)); turn([(2.9, 5.5), (2.9, 6.6)], n, 'paint', 0xf2efe4, 0, 2.4, cap=''); turn([(2.9, 6.6), (3.3, 8.2)], n, 'glass', 0x141c24, 0, 2.4, cap=''); turn([(3.5, 8.2), (3.5, 8.45), (2.6, 8.8)], n, 'paint', 0xb8302a, 0, 2.4)
    for s in (-1, 1): bx(s * 2.6 - .6, s * 2.6 + .6, 5.4, 9.0, -4.2, -2.6, 'paint', 0x1f2a33); bx(s * 2.6 - .62, s * 2.6 + .62, 7.4, 8.2, -4.22, -2.58, 'paint', 0xe8b040, 'tb')
    rod((0, 8.8, 1.6), (0, 13.6, .8), .16, 'paint', 0xf2efe4, 6, .08); [cb(0, q, 1.2, .35, .35, .35, 'lamp', 0xfff0d0) for q in (11, 12.2, 13.4)]
    if l:
        pipe([(s * (h.at_z(z, 2.2) + .15), 2.3 + max(0, z) ** 2 * .012, z) for s, Z in ((1, np.linspace(-13.5, 13.2, 11)), (-1, np.linspace(13.2, -13.5, 11))) for z in Z], .42, 'rubber', 0x17181b, 6); turn([(1.0, 2.5), (1.0, 4.0), (1.3, 4.1)], n, 'metal', 0x4a5056, 0, -9); rod((-1.7, 3.4, 10), (1.7, 3.4, 10), .8, 'metal', 0x4a5056, 9, cap=True); [cb(s * 3.1, 7.9, 5.0, .5, .5, .4, 'lamp', 0xffffff) for s in (-1, 1)]


@thing('runabout', sea=True, reach=.5)
def runabout():
    """An open centre-console boat with three outboards. Tint: the hull."""
    l = lv(); h = small_hull(10.5, 3.0, 1.0, side=HULLW, tint=1, sheer=.5, deckc=0xe4e2da, rake=1.8, stern=.9); cb(0, .95, -.6, 1.1, 1.1, 1.2, 'paint', HULLW); bx(-.55, .55, 2.05, 2.6, -.1, -.04, 'glass', 0x141c24); bx(-1.15, 1.15, 3.1, 3.18, -1.7, .7, 'paint', HULLW, tint=1); [rod((s * .95, .95, z), (s * .95, 3.1, z), .035, 'chrome', 0xd8dcde, 4) for s in (-1, 1) for z in (-1.4, .4)] if l else None
    [bx(x - .2, x + .2, .25, 1.7, -5.75, -5.15, 'paint', 0x23262b) for x in ((-.6, 0, .6) if l else (0,))]; l and cb(0, .95, 1.4, 1.0, .5, 1.2, 'fabric', 0xf0ece0)
