"""Key West: conch houses, Duval Street, and its landmarks. Part of city_keys.py."""
from city_keys_kit import *

GREEN, TEAL, BLACK, NAVY, CORAL = 0x2f5a48, 0x2b6f74, 0x23262a, 0x2a3f5e, 0xc9583f


def ring3(x0, x1, zi, zo): return [(x0, zi), (x0, zo), (x1, zo), (x1, zi)], [(x0, zi), (x0, zi), (x1, zi), (x1, zi)]


def chimney(x, z, y0, y1):
    cb(x, y0, z, .75, y1 - y0, .6, ('brick', 0x9c5a45), 'd'); cb(x, y1, z, .9, .14, .75, ('concrete', 0xb9b0a2)); cb(x, y1 + .14, z, .5, .2, .4, ('concrete', 0x5a544c))


def rocker(x, y, z, col=0xf2efe6):
    if LV.now < 2: return
    m = ('wood', col)
    with at(x, y, z, .25 * math.sin(x * 7)):
        for s in (-1, 1): pipe([(s * .28, .10, -.45), (s * .28, .03, -.1), (s * .28, .04, .25), (s * .28, .12, .5)], .022, m, 4); bar((s * .28, .05, .22), (s * .28, .62, .26), .035, .035, m, caps=False); bar((s * .28, .05, -.16), (s * .25, 1.12, -.36), .035, .035, m, caps=False); bar((s * .3, .62, .3), (s * .3, .6, -.25), .06, .025, m)
        bx(-.28, .28, .38, .41, -.2, .28, m)
        for i in range(5): u = -.2 + i * .1; bar((u, .42, -.21), (u, 1.06, -.345), .045, .015, m, caps=False)
        bar((-.28, 1.08, -.35), (.28, 1.08, -.35), .03, .1, m)


def fan(x, y, z, r=.62, col=0x6b4a30):
    if LV.now < 2: return
    turn([(.03, y - .10), (.09, y - .08), (.09, y), (.03, y + .03)], ('metal', 0xc9b27a), 8, x, z)
    for i in range(5):
        a = i / 5 * TAU + x; c, s = math.cos(a), math.sin(a); face([(x + c * u + s * v, y - .04, z + s * u - c * v) for u, v in ((.1, -.03), (r, -.075), (r, .075), (.1, .03))], ('wood', col), both=True)


def flag(x, y, z, col=0xd8584a, L=1.9):
    if LV.now == 0: return
    rod((x, y, z), (x, y + L * .8, z + L), .02, WHITE, 4); P = lambda u, v: (x + .1 * math.sin(u * 5 + v), y + L * .8 - v * .72 - u * .28 - .02, z + L - u * L * .55 - v * .06)
    for i in range(4):
        for j in range(2): q(P(i / 4, (j + 1) / 2), P((i + 1) / 4, (j + 1) / 2), P((i + 1) / 4, j / 2), P(i / 4, j / 2), ('fabric', col if j == 0 else shade(col, 1.2)), both=True)


@model('captain')
def captain():  # two storeys of veranda across the front, a widow's walk on the roof
    R = rnd(11); y, h, w, zb, zf, zp = .8, 3.35, 11.0, -6.0, 3.0, 5.7; mz, d = (zb + zf) / 2, zf - zb; s = dict(w=1.0, h=1.95, shut=GREEN)
    with at(0, 0, mz):
        piers(-w / 2, w / 2, -d / 2, d / 2, y, 5, 4, lattice=WHITE)
        for i, base in enumerate((y, y + h)):
            win = lambda n, a, b: row(n, a, b, y=base + .75, **s); fr = dict(y=base + .12, w=1.0, h=2.55, kind='french', shut=GREEN)
            f = row(2, -5.2, -1.3, **fr) + [dict(x=0, y=base + .02, w=1.15 if i == 0 else 1.0, h=2.75 if i == 0 else 2.55, kind='door' if i == 0 else 'french', leaf=('wood', 0x7c3a2c) if i == 0 else WHITE, hood=1)] + row(2, 1.3, 5.2, **fr)
            body(w, d, base, base + h, CLAP, f, win(4, -5.2, 5.2), win(3, -4.2, 4.2), win(3, -4.2, 4.2), R=R, fine=1)
            if LV.now: bx(-w / 2 - .04, w / 2 + .04, base + h - .16, base + h + .02, -d / 2 - .04, d / 2 + .04, WHITE, 'ud')
    p, b = ring3(-w / 2, w / 2, zf, zp); mid = zp - zf + w / 2
    porch(p, b, y, h - .16, gap=(mid - .95, mid + .95), n=[1, 5, 1]); porch(p, b, y + h, h - .2, band='spindle', n=[1, 5, 1])
    if LV.now: piers(-w / 2, w / 2, zf, zp - .1, y - .2, 6, 2, lattice=WHITE)
    steps(0, zp, y, 1.8, rails=WHITE); T = y + 2 * h; hip(-w / 2, w / 2, zb, zp, T, 2.5, .55); k = T + 2.05
    if LV.now:
        z = (zb + zp) / 2; hip(-1.45, 1.45, z - 1.45, z + 1.45, k + 1.75, .75, .3, seam=.36)
        with at(0, 0, z): body(2.5, 2.5, k - .3, k + 1.75, WHITE, *[row(2, -1.1, 1.1, y=k + .45, w=.8, h=1.0, frame=.06)] * 4, R=R, style='flat')
        E = [(-2.3, z + 2.3), (2.3, z + 2.3), (2.3, z - 2.3), (-2.3, z - 2.3)]; bx(-2.35, 2.35, k - .32, k - .18, z - 2.35, z + 2.35, WHITE)
        for a, c in zip(E, E[1:] + E[:1]): rail(a, c, k - .18, h=.75); post(a[0], a[1], k - .18, .85, WHITE, 'square')
        chimney(-3.4, zb + 2.2, T + .3, T + 2.5); flag(3.2, T - .2, zp + .4, 0x2f6f96, 1.6)
        for x in (-4.4, -3.1, 3.1, 4.4): rocker(x, y, zf + 1.1)
        pot(-1.5, zp - .5, y, bloom=0xe8528a); pot(1.5, zp - .5, y, bloom=0xe8528a); ac(-w / 2 - .4, 0, -4.6, -PI / 2)


@model('bahama')
def bahama():  # verandas all round, top-hung shutters, a broad hipped roof
    R = rnd(12); y, h, w, d, g = 1.0, 3.3, 8.6, 8.4, 2.3; W, D = w + 2 * g, d + 2 * g; col = TEAL
    piers(-W / 2 + .1, W / 2 - .1, -D / 2 + .1, D / 2 - .1, y - .2, 6, 5)
    for i, b in enumerate((y, y + h)):
        f = row(2, -4.2, -.9, y=b + .1, w=1.05, h=2.45, kind='french', shut=col) + [dict(x=0, y=b + .02, w=1.5, h=2.6, kind='french', leaf=('wood', 0xe9e2cf))] + row(2, .9, 4.2, y=b + .1, w=1.05, h=2.45, kind='french', shut=col); s = row(3, -4, 4, y=b + .8, w=1.1, h=1.6, shut=col, bahama=1)
        body(w, d, b, b + h, CLAP, f, row(3, -4, 4, y=b + .8, w=1.1, h=1.6), s, s, R=R, fine=1)
    o = [(-W / 2, -D / 2), (-W / 2, D / 2), (W / 2, D / 2), (W / 2, -D / 2)]; n = [(-w / 2, -D / 2), (-w / 2, d / 2), (w / 2, d / 2), (w / 2, -D / 2)]; m = D + W / 2
    porch(o, n, y, h - .16, gap=(m - 1.1, m + 1.1), posts='square', lace='fan', bay=2.7); porch(o, n, y + h, h - .18, posts='square', rails='cross', lace='fan', bay=2.7)
    for v in (y, y + h): q((-w / 2, v, -d / 2), (w / 2, v, -d / 2), (w / 2, v, -D / 2), (-w / 2, v, -D / 2), PINE)
    steps(0, D / 2, y, 2.2, ('brick', 0xa9604a)); hip(-W / 2, W / 2, -D / 2, D / 2, y + 2 * h, 2.9, .5, m=('metal', 0xb9c4bd))
    if LV.now:
        for x in (-1.6, 1.6): pot(x, D / 2 + .7, 0, .34, .5, 0x3e6f78, bloom=0xf0a63c, tall=1.0)
        chimney(2.6, -2.2, y + 2 * h + 1.0, y + 2 * h + 3.6); [rocker(x, y, d / 2 + 1.0, 0xc9a878) for x in (-4.6, -3.4, 3.4, 4.6)]
        for x in (-3.0, 3.0): cb(x, y + h - .75, d / 2 + 1.15, .04, .6, .04, IRON); fan(x, y + h - .75, d / 2 + 1.15)


@model('eyebrow')
def eyebrow():  # the roof comes down over the upper windows like an eyelid
    R = rnd(13); y, w, zb, zf, zp = .7, 10.0, -5.6, 3.0, 5.6; h1 = 3.25; ridge, e = 8.4, y + h1 + .15; s = (ridge - e) / (zp + .6); top = lambda z: ridge - s * abs(z); zt = top(zf); col = 0x3f6b8a; TR = ('metal', 0xaab4b6)
    piers(-w / 2, w / 2, zb, zf, y, 5, 4, lattice=WHITE)
    f = row(2, -4.8, -1.1, y=y + .7, w=1.0, h=1.95, shut=col) + [dict(x=0, y=y + .02, w=1.1, h=2.65, kind='door', leaf=('wood', col))] + row(2, 1.1, 4.8, y=y + .7, w=1.0, h=1.95, shut=col)
    with at(0, 0, zf): facade(-w / 2, w / 2, y, zt - .1, f + row(5, -4.8, 4.8, y=y + 3.42, w=1.0, h=.85, shut=col), CLAP, R=R, fine=1)
    with at(0, 0, zb, PI): facade(-w / 2, w / 2, y, top(zb) - .1, row(4, -4.8, 4.8, y=y + .8, w=1.0, h=1.8, shut=col), CLAP, R=R)
    yy = min(top(zb), top(zf)) - .1
    for sx in (-1, 1):
        lo, hi = (-zf, -zb) if sx > 0 else (zb, zf); L = lambda v, lo=lo: max(lo, -(ridge - .08 - v) / s); H = lambda v, hi=hi: min(hi, (ridge - .08 - v) / s)
        with at(sx * w / 2, 0, 0, sx * PI / 2):
            facade(lo, hi, y, yy, row(3, lo + .4, hi - .4, y=y + .75, w=1.0, h=1.9, shut=col), CLAP, R=R); facade(0, 0, yy, ridge - .1, [dict(x=k, y=yy + .55, w=.95, h=1.35, shut=col) for k in (-1.05, 1.05)], CLAP, R=R, xa=L, xb=H, corners=False)
    X, Z = w / 2 + .5, zp + .6
    for sg in (1, -1):
        roof_face([(-X * sg, e, Z * sg), (X * sg, e, Z * sg), (X * sg, ridge + .06, 0), (-X * sg, ridge + .06, 0)], TR); q((X * sg, e - .1, Z * sg), (-X * sg, e - .1, Z * sg), (-X * sg, ridge - .08, 0), (X * sg, ridge - .08, 0), HAINT); q((-X * sg, e - .16, Z * sg), (X * sg, e - .16, Z * sg), (X * sg, e + .01, Z * sg), (-X * sg, e + .01, Z * sg), WHITE)
        for x in (-X, X):
            P = [(x, e - .16, Z * sg), (x, ridge - .1, 0), (x, ridge + .08, 0), (x, e + .02, Z * sg)]; face(P if x * sg > 0 else P[::-1], WHITE)
    if LV.now: bar((-X, ridge + .09, 0), (X, ridge + .09, 0), .22, .07, TR)
    p, b = ring3(-w / 2, w / 2, zf, zp); mid = zp - zf + w / 2; porch(p, b, y, h1 - .05, gap=(mid - .8, mid + .8), n=[1, 5, 1], posts='square', lace=None, ceiling=None); steps(0, zp, y, 1.6)
    if LV.now: piers(-w / 2, w / 2, zf, zp - .1, y - .2, 6, 2); chimney(3.4, -1.2, ridge - 1.2, ridge + .9); rocker(-3.4, y, zf + 1.1, col); rocker(-2.2, y, zf + 1.1, col); pot(1.3, zp - .5, y, bloom=0xf2e2e8); ac(w / 2 + .4, 0, -4.2, PI / 2)


@model('shotgun')
def shotgun():  # a cigar maker's cottage: one room wide
    R = rnd(14); y, h, w, zb, zf, zp = .55, 3.0, 5.4, -6.0, 3.9, 6.0; col = 0xb8503a
    with at(0, 0, (zb + zf) / 2):
        d = zf - zb; piers(-w / 2, w / 2, -d / 2, d / 2, y, 3, 5); body(w, d, y, y + h, CLAP, [dict(x=-1.45, y=y + .6, w=.95, h=1.85, shut=col), dict(x=0, y=y + .02, w=.95, h=2.4, kind='door', leaf=('wood', col)), dict(x=1.45, y=y + .6, w=.95, h=1.85, shut=col)], row(2, -2.4, 2.4, y=y + .7, w=.9, h=1.7), row(4, -4.6, 4.6, y=y + .7, w=.9, h=1.7, shut=col), row(4, -4.6, 4.6, y=y + .7, w=.9, h=1.7, shut=col), R=R, fine=1)
    gable(-w / 2, w / 2, zb, zp, y + h, 1.9, .35, m=('metal', 0xa8553f), R=R, seam=.5, end=[dict(x=0, y=y + h + .5, w=.7, h=.6, kind='vent', deep=.03)])
    p, b = ring3(-w / 2, w / 2, zf, zp); porch(p, b, y, h - .02, gap=(zp - zf + 1.95, zp - zf + 3.45), n=[1, 3, 1], rails='saw'); steps(0, zp, y, 1.4)
    if LV.now: pot(-2.2, zp - .4, y, .2, .36, bloom=0xf0c040); rocker(1.6, y, zf + .8, col); cb(-1.45, y + .05, zf + .35, 1.1, .4, .35, ('wood', 0x8a6a44)); greens(-1.95, -.95, y + .42, zf + .35, .3, R, .35, 0xe0486a)


@model('temple')
def temple():  # white columns two storeys high under a gable
    R = rnd(15); y, h, w, zb, zf, zp = .75, 3.35, 9.6, -6.4, 3.4, 6.0; T = y + 2 * h + .15; col = BLACK; RED = ('brick', 0xa5614a)
    with at(0, 0, (zb + zf) / 2):
        d = zf - zb; piers(-w / 2, w / 2, -d / 2, d / 2, y, 5, 5)
        for i, b in enumerate((y, y + h)):
            sd = row(4, -4.7, 4.7, y=b + .75, w=.95, h=1.9, shut=col); body(w, d, b, b + h + (.15 if i else 0), CLAP, [dict(x=-3.1, y=b + .12, w=1.1, h=2.5, kind='french', shut=col), dict(x=0, y=b + .02, w=1.3, h=2.7, kind='french' if i else 'door', leaf=WHITE if i else ('wood', 0x26443c), hood=1), dict(x=3.1, y=b + .12, w=1.1, h=2.5, kind='french', shut=col)], row(3, -4.5, 4.5, y=b + .75, w=.95, h=1.9), sd, sd, R=R, fine=1)
    gable(-w / 2, w / 2, zb, zp, T, 2.6, .5, R=R, wall=WHITE, end=[dict(x=0, y=T + .55, w=1.5, h=.9, nx=3, frame=.09)])
    bx(-w / 2 - .5, w / 2 + .5, T - .42, T - .02, zf, zp + .45, WHITE); q((-w / 2, y, zp), (w / 2, y, zp), (w / 2, y, zf), (-w / 2, y, zf), PINE); bx(-w / 2, w / 2, 0, y, zf, zp, RED, 'ub')
    if LV.now: bx(-w / 2 - .6, w / 2 + .6, T - .06, T + .06, zp + .3, zp + .52, WHITE)
    for x in (-w / 2 + .35, -1.55, 1.55, w / 2 - .35):
        if LV.now == 2: cb(x, y, zp - .3, .62, .22, .62, WHITE, 'd'); turn([(.29, y + .22), (.27, y + .3), (.24, y + .36), (.235, y + 3.2), (.20, T - .8), (.22, T - .74), (.27, T - .66), (.28, T - .58)], WHITE, 16, x, zp - .3, top=False); cb(x, T - .58, zp - .3, .62, .16, .62, WHITE, 'u')
        else: cb(x, y, zp - .3, .46, T - .42 - y, .46, WHITE, 'ud')
    bx(-w / 2 + .3, w / 2 - .3, y + h - .2, y + h, zf, zf + 1.5, WHITE); rail((-w / 2 + .3, zf + 1.45), (w / 2 - .3, zf + 1.45), y + h, style='cross')
    if LV.now: [lantern(x, y + h - .2, zf + .8) for x in (-3, 0, 3)]; lantern(0, T - .42, zf + 1.6); [pot(x, zp + .3, 0, .3, .55, 0xe8e2d4, bloom=0xd8405c, tall=.9) for x in (-1.8, 1.8)]; chimney(-2.6, -2.6, T + .8, T + 3.6); ac(-w / 2 - .4, 0, -4, -PI / 2)
    steps(0, zp, y, 2.6, RED)


@model('turret')
def turret():  # a merchant's fancy: round porch, corner tower with a witch's hat
    R = rnd(16); y, h, w, d = .85, 3.4, 9.0, 9.4; zf = 3.4; zc = zf - d / 2; col = 0x7a3b52; cx, cz, r = w / 2 - .6, zf - .4, 2.0; T = y + 2 * h; GR = ('metal', 0x8f9a94)
    with at(-.6, 0, zc):
        piers(-w / 2, w / 2, -d / 2, d / 2, y, 5, 5, lattice=WHITE)
        for i, b in enumerate((y, y + h)):
            f = [dict(x=-3.2, y=b + .5, w=1.5, h=2.2, nx=3), dict(x=-.5, y=b + .02, w=1.15, h=2.7, kind='french' if i else 'door', leaf=('wood', col))]; body(w, d, b, b + h, CLAP if i == 0 else ('wood', 0xf6f0e2, .55), f, row(3, -4.2, 4.2, y=b + .7, w=1.0, h=1.9), row(2, -.2, 4.4, y=b + .7, w=1.0, h=1.9, shut=col), row(3, -4.4, 4.4, y=b + .7, w=1.0, h=1.9, shut=col), R=R, fine=1)
            if LV.now: bx(-w / 2 - .05, w / 2 + .05, b + h - .2, b + h, -d / 2 - .05, d / 2 + .05, WHITE, 'ud')
    hip(-.6 - w / 2, -.6 + w / 2, zf - d, zf, T, 3.3, .45, m=GR)
    with at(-3.6, 0, 0): bx(-1.9, 1.9, T - .2, T + .02, zf - .5, zf + .5, WHITE); gable(-1.9, 1.9, zf - 3, zf + .45, T, 2.1, .3, m=GR, wall=('wood', 0xf0e4c8, .3), R=R, end=[dict(x=0, y=T + .35, w=.9, h=1.0, frame=.08)], step=.11)
    n = 8 if LV.now else 6; a0 = PI / 8
    for i in range(n):  # the tower
        a, b = a0 + i / n * TAU, a0 + (i + 1) / n * TAU; p, s = np.array((cx + math.sin(a) * r, cz + math.cos(a) * r)), np.array((cx + math.sin(b) * r, cz + math.cos(b) * r)); m, e = (p + s) / 2, np.linalg.norm(s - p); ang = math.atan2(m[0] - cx, m[1] - cz)
        if math.sin(ang) < -.5 or math.cos(ang) < -.75: continue
        with at(m[0], 0, m[1], ang):
            facade(-e / 2, e / 2, 0, T + .9, [dict(x=0, y=v, w=.85, h=1.85, frame=.09) for v in (y + .75, y + h + .75)], CLAP, R=R, fine=1, corners=False); bx(-e / 2, e / 2, y + h - .2, y + h, 0, .06, WHITE, 'b'); bx(-e / 2, e / 2, T + .5, T + .9, 0, .07, WHITE, 'b')
            if LV.now == 2: [bar((u, T + .45, .06), (u, T + .1, .02), .05, .05, WHITE) for u in np.linspace(-e / 2 + .1, e / 2 - .1, 5)]
    turn([(r + .5, T + .82), (r + .52, T + .92), (r * .72, T + 2.2), (r * .34, T + 3.5), (.06, T + 5.0)], GR, 16, cx, cz, top=False)
    if LV.now: turn([(.05, T + 4.9), (.05, T + 5.3), (.16, T + 5.45), (.05, T + 5.62), (.015, T + 6.2)], ('metal', 0xb08d4a), 8, cx, cz)
    zp = zf + 2.6; x0 = -.6 - w / 2; pts = [(x0, zf), (x0, zp), (cx + .3, zp), (cx + 2.0, zp - .5), (cx + 2.9, zp - 1.9), (cx + 2.9, cz - .4)]; bk = [(x0, zf), (x0, zf), (cx - 1.4, zf + .6), (cx + .4, cz + 1.9), (cx + 1.6, cz + 1.2), (cx + 1.9, cz - .4)]; g = zp - zf + 3.3
    porch(pts, bk, y, h - .25, gap=(g, g + 1.6), n=[1, 4, 1, 1, 1], lace='fan', band='spindle'); steps(x0 + 4.1, zp, y, 1.6)
    O = [(x0 - .2, zp + .3), (cx + .35, zp + .3), (cx + 2.2, zp - .25), (cx + 3.2, zp - 1.8), (cx + 3.2, cz - .4)]; I = [(x0 - .2, zf), (cx - 1.4, zf + .5), (cx + .4, cz + 1.8), (cx + 1.6, cz + 1.1), (cx + 1.9, cz - .4)]
    for i in range(4): roof_face([(O[i][0], y + h - .14, O[i][1]), (O[i + 1][0], y + h - .14, O[i + 1][1]), (I[i + 1][0], y + h + .55, I[i + 1][1]), (I[i][0], y + h + .55, I[i][1])], GR, .42 if i == 0 else 0)
    if LV.now: piers(x0, cx + 2.7, zf, zp - .15, y - .2, 6, 2); chimney(-3.4, -3.0, T + .8, T + 4.2); [rocker(x, y, zf + 1.2) for x in (-4.0, -2.9)]; pot(x0 + .5, zp - .4, y, bloom=0xf0a0c0)


@model('cottage')
def cottage():  # one storey, cut-out railings, a dormer in a hipped roof
    R = rnd(17); y, h, w, zb, zf, zp = .65, 3.1, 9.0, -5.4, 2.8, 5.0; col = 0x1f7a78; YEL = 0xe0a23c
    with at(0, 0, (zb + zf) / 2):
        d = zf - zb; piers(-w / 2, w / 2, -d / 2, d / 2, y, 4, 4, lattice=WHITE); sd = row(3, -3.8, 3.8, y=y + .75, w=1.0, h=1.8, shut=col, bahama=1); body(w, d, y, y + h, CLAP, [dict(x=-2.9, y=y + .65, w=1.5, h=1.9, nx=3, shut=col), dict(x=0, y=y + .02, w=1.05, h=2.55, kind='door', leaf=('wood', YEL)), dict(x=2.9, y=y + .65, w=1.5, h=1.9, nx=3, shut=col)], row(3, -4, 4, y=y + .75, w=1.0, h=1.8), sd, sd, R=R, fine=1)
    T = y + h; hip(-w / 2, w / 2, zb, zp, T, 2.35, .5, m=('metal', 0xc9cec9))
    with at(0, 0, zp - 2.6): body(2.0, 1.6, T + .5, T + 1.9, CLAP, [dict(x=0, y=T + .95, w=1.1, h=.8, frame=.08, nx=3)], R=R); gable(-1.0, 1.0, -2.2, .8, T + 1.9, .75, .22, R=R, vent=False)
    p, b = ring3(-w / 2, w / 2, zf, zp); m = zp - zf + w / 2; porch(p, b, y, h - .08, gap=(m - .8, m + .8), n=[1, 4, 1], rails='saw', lace='fan', band='drop'); steps(0, zp, y, 1.6)
    if LV.now: rocker(-3.2, y, zf + 1.0, YEL); rocker(3.2, y, zf + 1.0, YEL); pot(-1.2, zp + .4, 0, bloom=0xe8528a); pot(1.2, zp + .4, 0, bloom=0xe8528a); ac(w / 2 + .4, 0, -3.8, PI / 2); piers(-w / 2, w / 2, zf, zp - .1, y - .2, 5, 2)


@model('inn')
def inn():  # a long guest house with a gallery on each floor
    R = rnd(18); y, h, w, zb, zf, zp = .5, 3.25, 17.0, -5.6, 2.6, 4.9; TQ = 0x2d7f86; T = y + 2 * h
    with at(0, 0, (zb + zf) / 2):
        d = zf - zb; bx(-w / 2, w / 2, 0, y, -d / 2, d / 2, ('concrete', 0xb6aea0), 'ud')
        for b in (y, y + h): body(w, d, b, b + h, ('plaster', 0xffffff, 1.0), [o for i in range(4) for o in (dict(x=-6.4 + i * 4.25 - .75, y=b + .02, w=.95, h=2.45, kind='door', leaf=('wood', TQ)), dict(x=-6.4 + i * 4.25 + .75, y=b + .8, w=1.2, h=1.5, nx=3))], row(6, -8, 8, y=b + .9, w=1.0, h=1.4), row(2, -3.6, 3.6, y=b + .9, w=1.0, h=1.4, shut=TQ), row(2, -3.6, 3.6, y=b + .9, w=1.0, h=1.4, shut=TQ), R=R, style='flat')
    p, b = ring3(-w / 2, w / 2, zf, zp); m = zp - zf + w / 2; porch(p, b, y, h - .16, n=[1, 8, 1], posts='square', rails=None); porch(p, b, y + h, h - .2, n=[1, 8, 1], posts='square', rails='cross', band='drop'); hip(-w / 2, w / 2, zb, zp, T, 2.3, .55, m=('metal', 0xd9dcd8)); steps(0, zp, y, 3.2)
    with at(0, y + h - .2, zp + .1):
        bx(-3.3, 3.3, .1, 1.15, 0, .16, ('paint', 0x1e4d55)); neon([(-3.2, .16), (3.2, .16), (3.2, 1.09), (-3.2, 1.09)], ('neon', 0xff5a9a), .025, True, .2); words('Parrot & Palm', .62, ('neon', 0xffe2a8), 0, .74, .16, .05, font='script', far=True); words('GUEST HOUSE • POOL', .24, ('sign', 0x7fe0d8), 0, .33, .16, .03)
    if LV.now:
        for i in range(4): x = -6.4 + i * 4.25; table(x + .75, zf + 1.1, y, seats=2, seat=0xe8528a, a0=PI / 2); lantern(x - .75, y + h - .16, zf + .5)
        for x in (-7.8, -2.2, 2.2, 7.8): pot(x, zp + .5, 0, .3, .5, TQ, bloom=0xf0c040, tall=.9)
        ac(-w / 2 - .4, 0, -3, -PI / 2); ac(-w / 2 - .4, 0, -1.6, -PI / 2)


# ------------------------------------------------------------------------------------------------ Duval Street

def stripes(x0, x1, y, z, out, drop, a, b, n=None):
    """A cloth awning in stripes with a scalloped edge."""
    n = n or max(3, round((x1 - x0) / .36)); n = n if LV.now == 2 else max(3, n // 2) if LV.now else 1; s = (x1 - x0) / n
    for i in range(n):
        u, v, m = x0 + i * s, x0 + (i + 1) * s, ('fabric', a if i % 2 else b); q((u, y - drop, z + out), (v, y - drop, z + out), (v, y, z), (u, y, z), m, both=True)
        if LV.now: q((u, y - drop - .16, z + out + .01), (v, y - drop - .16, z + out + .01), (v, y - drop, z + out), (u, y - drop, z + out), m, both=True)
        if LV.now == 2: face([(u, y - drop - .16, z + out + .01), (u + s / 2, y - drop - .26, z + out + .01), (v, y - drop - .16, z + out + .01)], m, both=True)
    if LV.now == 2:
        for x in (x0, x1): bar((x, y - drop, z + out), (x, y - drop, z), .025, .025, IRON, caps=False); face([(x, y - drop, z + out), (x, y, z), (x, y - drop, z)], ('fabric', a), both=True)


def goods(x0, x1, y, z, R, cols=(0xd8584a, 0xf0b040, 0x4fa8a0, 0xe8e2d0, 0x5a78b0, 0xe888a8)):
    """A rack of shirts in front of a shop."""
    if LV.now == 0: return
    n = int((x1 - x0) / (.16 if LV.now == 2 else .5)); bar((x0, y + 1.55, z), (x1, y + 1.55, z), .03, .03, STEEL); [bar((x, y, z), (x, y + 1.55, z), .03, .03, STEEL, caps=False) for x in (x0, x1)]
    for i in range(n): u = x0 + (x1 - x0) * (i + .5) / n; h = R.uniform(.6, .85); w = (x1 - x0) / n * 1.3; face([(u - w / 2, y + 1.52 - h, z + R.uniform(-.1, .1)), (u + w / 2, y + 1.52 - h, z + R.uniform(-.1, .1)), (u + w / 2, y + 1.5, z + .02), (u - w / 2, y + 1.5, z - .02)], ('fabric', cols[R.randrange(len(cols))]), both=True)


def back_bar(w, y, z, R, d=.5):
    """Shelves of bottles lit from behind."""
    bx(-w / 2, w / 2, y, y + 1.0, z, z + d, ('wood', 0x5a3a22), 'bd'); q((-w / 2, y + 1.0, z + .02), (w / 2, y + 1.0, z + .02), (w / 2, y + 2.3, z + .02), (-w / 2, y + 2.3, z + .02), ('sign', 0x8a5a2e))
    if LV.now:
        for v in (1.0, 1.42, 1.84, 2.3): bx(-w / 2, w / 2, y + v - .03, y + v, z, z + .28, ('wood', 0x3d2616), 'b')
        n = int(w / .17) if LV.now == 2 else int(w / .5)
        for v in (1.0, 1.42, 1.84):
            for i in range(n):
                c = ('sign', (0x2f7a4a, 0xb8762a, 0xe0c070, 0xd8d8c8, 0x7a2a22, 0x3a6a9a)[R.randrange(6)]); x = -w / 2 + w * (i + .5) / n; hh = R.uniform(.24, .32)
                if LV.now == 2: turn([(.044, y + v), (.044, y + v + hh * .62), (.013, y + v + hh * .78), (.013, y + v + hh)], c, 4, x, z + .14)
                else: cb(x, y + v, z + .14, .3, .26, .08, c, 'udb')


def den(w, zi, zf, h, floor, ceil, wall):
    """The inside of an open bar: floor, ceiling and three walls, seen through its open front."""
    a, b = -w / 2 + .1, w / 2 - .1; q((a, .12, zf), (b, .12, zf), (b, .12, zi), (a, .12, zi), floor); q((a, h, zi), (b, h, zi), (b, h, zf), (a, h, zf), ceil); q((a, 0, zi), (b, 0, zi), (b, h, zi), (a, h, zi), wall); q((a, 0, zf), (a, 0, zi), (a, h, zi), (a, h, zf), wall); q((b, 0, zi), (b, 0, zf), (b, h, zf), (b, h, zi), wall); bx(-w / 2, w / 2, 0, .12, zf - .02, zf, ('concrete', 0xb6aea0), 'udlrb')


@model('corner_brick')
def corner_brick():  # an old brick block with an iron balcony over the pavement
    R = rnd(21); w, zb, zf, h1, h2 = 12.4, -7.5, 4.0, 4.0, 4.1; H = h1 + h2; B = ('brick', 0xa9604a, .35); ST = ('concrete', 0xd9cdb8); d = zf - zb; BG = 0x1f4b45; ir = ('metal', BG)
    with at(0, 0, (zb + zf) / 2):
        sh = dict(y=.45, w=3.4, h=2.75, kind='shop', bays=(3, 1), fr=('wood', BG), frame=.14); shop = [dict(sh, x=-3.9), dict(x=0, y=.05, w=2.0, h=3.1, kind='french', leaf=('wood', BG), frame=.14), dict(sh, x=3.9)]
        up = row(5, -5.9, 5.9, y=h1 + .1, w=1.15, h=2.75, kind='french', shut=BG); sd = row(4, -5.4, 5.4, y=h1 + .7, w=1.05, h=2.1, shut=BG); lo = row(3, -5, 5, y=.9, w=1.4, h=2.0)
        body(w, d, 0, h1, B, shop, (), lo, lo, R=R, style='flat', trim=ST); body(w, d, h1, H, B, up, row(5, -5.9, 5.9, y=h1 + .7, w=1.0, h=2.0), sd, sd, R=R, style='flat', trim=ST)
        bx(-w / 2, w / 2, H, H + .9, d / 2 - .35, d / 2, B, 'd'); bx(-w / 2, w / 2, H, H + .5, -d / 2, -d / 2 + .3, B, 'd'); bx(-w / 2, -w / 2 + .3, H, H + .7, -d / 2 + .3, d / 2 - .35, B, 'dfb'); bx(w / 2 - .3, w / 2, H, H + .7, -d / 2 + .3, d / 2 - .35, B, 'dfb'); q((-w / 2, H + .02, d / 2), (w / 2, H + .02, d / 2), (w / 2, H + .02, -d / 2), (-w / 2, H + .02, -d / 2), ('concrete', 0xb8b4aa))
        if LV.now:
            bx(-w / 2 - .12, w / 2 + .12, H + .9, H + 1.08, d / 2 - .45, d / 2 + .16, ST); bx(-w / 2 - .18, w / 2 + .18, H + .25, H + .42, d / 2 - .1, d / 2 + .22, ST); bx(-w / 2 - .06, w / 2 + .06, h1 - .12, h1 + .1, -d / 2 - .06, d / 2 + .06, ST, 'ud')
            for x in np.linspace(-w / 2 + .2, w / 2 - .2, 25 if LV.now == 2 else 9): cb(x, H + .02, d / 2 + .08, .18, .23, .16, B, 'b')
            plaque([(-1.7, H + 1.05), (1.7, H + 1.05), (1.5, H + 1.6), (.7, H + 1.95), (-.7, H + 1.95), (-1.5, H + 1.6)], d / 2 - .4, d / 2 + .05, B, ST, back=True); words('1889', .55, ST, 0, H + 1.4, d / 2 + .05, .04, font='slab')
            ac(-3, H, -2); ac(-1.6, H, -2); cb(3, H, -3, 1.6, 1.2, 1.4, ('metal', 0xb9bcb8)); turn([(.14, H), (.14, H + 1.1), (.26, H + 1.12), (.26, H + 1.4), (.02, H + 1.5)], ('metal', 0x9aa09f), 8, 1.2, .4)
    zp = zf + 2.5; p, b = ring3(-w / 2, w / 2, zf, zp); porch(p, b, h1 + .08, 3.1, ir, PINE, n=[1, 5, 1], rails='cross', band='drop')
    q((-w / 2, h1 - .14, zf), (w / 2, h1 - .14, zf), (w / 2, h1 - .14, zp), (-w / 2, h1 - .14, zp), HAINT)
    for x in np.linspace(-w / 2 + .1, w / 2 - .1, 6):
        z = zp - .08
        if LV.now: turn([(.15, 0), (.15, .25), (.08, .35), (.075, h1 - .5), (.13, h1 - .4), (.15, h1 - .15)], ir, 10, x, z, top=False)
        else: cb(x, 0, z, .16, h1 - .15, .16, ir, 'ud')
        if x < w / 2 - .5: bracket((x, h1 - .16, z), (1, 0), ir)
        if x > -w / 2 + .5: bracket((x, h1 - .16, z), (-1, 0), ir)
    P = [(-w / 2 - .15, h1 + 3.2, zp + .2), (w / 2 + .15, h1 + 3.2, zp + .2), (w / 2 + .15, h1 + 3.95, zf), (-w / 2 - .15, h1 + 3.95, zf)]; roof_face(P, ('metal', 0x6f8d84)); face([np.add(v, (0, -.05, 0)) for v in P[::-1]], ('wood', 0xcfe0da))
    with at(0, h1 - .75, zp + .06):
        bx(-3.4, 3.4, -.1, .72, 0, .12, ('paint', 0x163a36)); words('ISLAND CIGAR CO.', .5, ('sign', 0xf4d68a), 0, .32, .12, .05, font='slab', far=True)
        if LV.now: [bx(-3.3, 3.3, v, v + .03, .12, .14, ('metal', 0xc9a24a), 'b') for v in (-.05, .64)]
    if LV.now:
        for x in (-4.9, -2.5, 2.5, 4.9): lantern(x, h1 - .14, zf + 1.3)
        goods(-5.4, -2.6, .1, zf + .5, R); pot(-1.35, zf + .4, 0, .26, .5, 0x2a2c30); pot(1.35, zf + .4, 0, .26, .5, 0x2a2c30); [table(x, zf + 1.1, h1 + .08, a0=x) for x in (-4.2, 0, 4.2)]
        if LV.now == 2: cb(2.2, 0, zf + .6, .5, .25, .5, ('wood', 0x5a3a24)); man(2.2, .25, zf + .6, 0, 'lean', 0x27406b, 0x20242c, 0x9a6a44, 0xe8e2d0, 0xe8e2d0)
        cb(4.2, 0, zf + .45, 1.8, .45, .4, ('wood', 0x7a5232)); neon([(-4.6, 1.8), (-3.2, 1.8), (-3.2, 2.5), (-4.6, 2.5)], ('neon', 0xff7a3a), .02, True, zf + .02); words('OPEN', .42, ('neon', 0x5fe8ff), -3.9, 2.15, zf, .03)


@model('gallery')
def gallery():  # three small shops under one wooden gallery
    R = rnd(22); w, zb, zf, h1, h2 = 15.6, -7.0, 3.4, 3.7, 3.5; d = zf - zb; H = h1 + h2; cols = [(0xe8f0dc, 0x3d8a4e, 'KEY LIME PIE', 0x6ecb5a, 'slab'), (0xf6dcc6, 0xd05a3c, 'CONCH FRITTERS', 0xff8a4a, 'slab'), (0xcfe6ee, 0x2f6f96, 'SUNSET TEES', 0x4fb8ff, 'fat')]
    with at(0, 0, (zb + zf) / 2):
        sl = row(3, -4.4, 4.4, y=.8, w=1.0, h=1.9, shut=GREEN)
        for (items, x, z, ry, ww) in (((), 0, -d / 2, PI, w), (sl, w / 2, 0, PI / 2, d), (sl, -w / 2, 0, -PI / 2, d)):
            with at(x, 0, z, ry): facade(-ww / 2, ww / 2, 0, h1, list(items), CLAP, R=R)
        for i, (wall, tr, s, glow, fo) in enumerate(cols):
            k = w / 6
            with at((i - 1) * w / 3, 0, d / 2):
                facade(-k, k, 0, h1, [dict(x=-1.15, y=.55, w=2.1, h=2.2, kind='shop', bays=(2, 1), fr=('wood', tr)), dict(x=1.35, y=.05, w=1.5, h=2.7, kind='french', leaf=('wood', tr))], ('wood', wall), R=R, step=.13); stripes(-k + .15, k - .15, 3.35, .03, 1.25, .55, 0xf6f2e6, tr)
        up = [dict(x=x, y=h1 + .1, w=1.0, h=2.45, kind='french', shut=GREEN) for x in np.linspace(-6.6, 6.6, 6)]; sd = row(3, -4.4, 4.4, y=h1 + .8, w=1.0, h=1.8, shut=GREEN); body(w, d, h1, H, CLAP, up, row(5, -7, 7, y=h1 + .8, w=1.0, h=1.7), sd, sd, R=R, fine=1)
    zp = zf + 2.7; p, b = ring3(-w / 2, w / 2, zf, zp); porch(p, b, .1, h1 - .1, floor=None, n=[1, 6, 1], posts='square', rails=None, lamps=False); porch(p, b, h1 + .05, h2 - .25, n=[1, 6, 1], band='spindle')
    hip(-w / 2, w / 2, zb, zp, H, 2.2, .45, m=('metal', 0xb8c0bf))
    for i, (wall, tr, s, glow, fo) in enumerate(cols):
        c = (i - 1) * w / 3
        with at(c, h1 - .62, zp + .1): bx(-2.05, 2.05, -.22, .46, 0, .1, ('paint', shade(tr, .6))); words(s, .44, ('neon', glow), 0, .12, .1, .05, font=fo, far=True, width=3.7); neon([(-1.98, -.16), (1.98, -.16), (1.98, .40), (-1.98, .40)], ('neon', glow), .018, True, .12)
        if LV.now: [lantern(c + u, h1 - .02, zf + 1.6) for u in (-1.2, 1.2)]
    if LV.now:
        goods(3.6, 5.8, .1, zf + .55, R); table(-6.3, zf + 1.6, 0, 0xf2efe6, 2, 0x3d8a4e); table(-3.9, zf + 1.7, 0, 0xf2efe6, 2, 0x3d8a4e, 1); stool(-1.6, zf + 1.0, 0, .7, 0xd05a3c); stool(-.8, zf + 1.0, 0, .7, 0xd05a3c)
        cb(-7.2, 0, zf + .5, .5, 1.0, .5, ('wood', 0x8a6a44)); turn([(.01, 1.0), (.36, 1.0), (.42, 1.14), (.40, 1.16)], ('paint', 0xd9b070), 16, -7.2, zf + .5, top=False); turn([(.40, 1.14), (.3, 1.2), (.01, 1.23)], ('paint', 0xcfe58a), 16, -7.2, zf + .5)


@model('heron')
def heron():  # an open-fronted bar with a neon heron on its false front
    R = rnd(23); w, zb, zf, h = 13.0, -6.6, 5.0, 3.9; d = zf - zb; F = h + 2.6; TQ = ('wood', 0x2f6e6a)
    with at(0, 0, (zb + zf) / 2):
        sh = row(3, -4.6, 4.6, y=.9, w=1.1, h=1.7, shut=0xb8503a, bahama=1)
        for (items, x, z, ry, ww) in (((), 0, -d / 2, PI, w), (sh, w / 2, 0, PI / 2, d), (sh, -w / 2, 0, -PI / 2, d)):
            with at(x, 0, z, ry): facade(-ww / 2, ww / 2, 0, h + .3, list(items), CLAP, R=R)
    zi = zf - 5.4; den(w, zi, zf, h - .1, ('deck', 0x8a6a48), ('wood', 0x4a3524), ('wood', 0x5f4630))
    with at(1.6, 0, 0): back_bar(7.4, .12, zi + .1, R)
    bx(-2.4, 5.6, .12, 1.15, zi + 1.7, zi + 2.2, ('wood', 0x7a4a2a), 'd'); bx(-2.5, 5.7, 1.15, 1.22, zi + 1.62, zi + 2.4, ('wood', 0x3d2616))
    if LV.now:
        [stool(x, zi + 2.75, .12, .78) for x in np.linspace(-1.9, 5.1, 9)]; man(1.4, .12, zi + 1.15, 0, 'stand', 0x27262a, 0x33343a); man(3.3, .12, zi + 2.9, PI, 'lean', 0xe8c26a, 0x4a5a6a, 0xe0b08a, None, 0x8a5a34); man(-.6, .12, zi + 2.9, PI + .4, 'lean', 0xd86a7a, 0x3a4a60, 0x8a5a3c)
        bx(-6.2, -3.4, .12, .5, zi + .3, zi + 2.4, ('wood', 0x6a4a30), 'd'); man(-5.4, .5, zi + 1.3, .3, 'lean', 0x2f6f96, 0x2a2c34, 0xb98462, 0x3a2c20); man(-4.3, .5, zi + 1.4, .2, 'stand', 0xf0ece0, 0x6a5a48, 0x6a4430); rod((-4.9, .5, zi + 2.0), (-4.9, 2.0, zi + 1.9), .015, STEEL, 5); ball(-4.9, 2.03, zi + 1.9, .05, STEEL, 6, 4); cb(-6.0, .5, zi + .8, .5, .9, .45, ('rubber', 0x1c1d20)); cb(-3.6, .5, zi + .7, .5, .9, .45, ('rubber', 0x1c1d20))
        for x in (-4.4, 0, 4.4): fan(x, h - .5, zi + 3.2, .7); lantern(x + 1.6, h - .1, zi + 3.0); lantern(x, h - .1, zi + 1.6)
        for x in (-5.2, -2.6, .2, 2.9, 5.2): table(x, zf - 1.1, .12, 0x6a4a30, 2, 0x5a3a24, x)
    for x in (-w / 2 + .12, -w / 6, w / 6, w / 2 - .12): cb(x, 0, zf - .12, .24, h - .3, .24, TQ, 'ud')
    bx(-w / 2, w / 2, h - .35, h, zf - .24, zf, TQ, 'u')
    for x0, x1 in ((-w / 2 + .3, -w / 6 - .15), (w / 6 + .15, w / 2 - .3)): bx(x0, x1, 0, 1.0, zf - .14, zf - .06, ('wood', 0x3f8a84), 'd'); bx(x0, x1, 1.0, 1.06, zf - .3, zf + .08, ('wood', 0x3d2616))
    P = [(-w / 2 - .1, h), (w / 2 + .1, h), (w / 2 + .1, F - .9), (w / 2 - 1.6, F - .9), (w / 2 - 2.2, F - .3), (2.4, F - .3), (1.6, F + .5), (-1.6, F + .5), (-2.4, F - .3), (-w / 2 + 2.2, F - .3), (-w / 2 + 1.6, F - .9), (-w / 2 - .1, F - .9)]
    with at(0, 0, zf - .25): plaque(P, 0, .22, ('wood', 0x1f5f63), WHITE, back=True); neon([(x * .985, y - (.1 if y > h + .1 else -.12)) for x, y in P], ('neon', 0xff4f9a), .028, True, .27)
    words('The Tipsy Heron', 1.35, ('neon', 0xffd9a0), .8, h + 1.18, zf, .06, font='script', far=True, width=8.6); words('LIVE MUSIC • COLD BEER • SINCE FOREVER', .26, ('sign', 0x9fe8e0), .8, h + .42, zf, .03, width=8.4)
    with at(-5.0, h + .35, zf + .04, 0, .62):  # the bird itself, in tube
        cy = ('neon', 0x4fe0ff); neon([(.0, 0), (.0, 1.0), (-.25, 1.3), (-.1, 1.75), (.35, 1.85), (.7, 1.6), (.55, 1.3), (.1, 1.15), (0, 1.0)], cy, .05); neon([(.35, 1.85), (.55, 2.3), (.35, 2.7), (.5, 3.1), (.75, 3.05), (1.35, 2.95), (.78, 2.9), (.62, 2.75), (.78, 2.35), (.7, 1.6)], cy, .05); neon([(.2, 0), (.2, .6), (.45, .75), (.3, 1.15)], ('neon', 0xff9a4a), .045); neon([(1.35, 2.95), (1.5, 2.6), (1.62, 2.6), (1.55, 2.95)], ('neon', 0xffe060), .035)
    q((-w / 2, h + .28, zf - .2), (w / 2, h + .28, zf - .2), (w / 2, h + .28, zb), (-w / 2, h + .28, zb), ('concrete', 0xb4b0a6))
    if LV.now: [ac(x, h + .28, -2) for x in (-3, -1.4, 3)]; [bulbs((x, h - .4, zf + .02), (x + w / 3, h - .4, zf + .02), 9, .3) for x in (-w / 2, -w / 6, w / 6)]; words('BAR', .8, ('neon', 0xff5a4a), -1.2, 3.0, zi + .2, .04, font='fat')


@model('hank')
def hank():  # two storeys, shutters thrown open, a balcony full of people
    R = rnd(24); w, zb, zf, h1, h2 = 14.0, -6.8, 3.4, 3.8, 3.5; d = zf - zb; H = h1 + h2; zp = zf + 2.6; col = CORAL
    with at(0, 0, (zb + zf) / 2):
        s1, s2 = row(3, -4, 4, y=.9, w=1.1, h=1.8, shut=col), row(3, -4, 4, y=h1 + .8, w=1.0, h=1.8, shut=col)
        for (it, up, x, z, ry, ww) in (((), row(4, -6, 6, y=h1 + .8, w=1, h=1.7), 0, -d / 2, PI, w), (s1, s2, w / 2, 0, PI / 2, d), (s1, s2, -w / 2, 0, -PI / 2, d)):
            with at(x, 0, z, ry): facade(-ww / 2, ww / 2, 0, h1, list(it), CLAP, R=R); facade(-ww / 2, ww / 2, h1, H, up, CLAP, R=R)
        with at(0, 0, d / 2): facade(-w / 2, w / 2, h1, H, [dict(x=x, y=h1 + .1, w=1.3, h=2.5, kind='french', shut=col) for x in (-5.4, -2.7, 0, 2.7, 5.4)], CLAP, R=R, fine=1)
    zi = zf - 4.6; den(w, zi, zf, h1 - .1, ('deck', 0x7a5a3c), ('wood', 0x3d2a20), ('wood', 0x6b3a2c))
    for i in range(6): cb(-w / 2 + .15 + i * (w - .3) / 5, 0, zf - .15, .3, h1 - .3, .3, ('brick', 0xb06a50), 'ud')
    bx(-w / 2, w / 2, h1 - .4, h1, zf - .3, zf, ('wood', 0xe8dcc0), 'u')
    with at(-2.6, 0, 0): back_bar(7.0, .12, zi + .1, R)
    bx(-6.4, 1.2, .12, 1.15, zi + 1.6, zi + 2.1, ('wood', 0x8a3a2c), 'd'); bx(-6.5, 1.3, 1.15, 1.22, zi + 1.5, zi + 2.3, ('wood', 0x2f1f16)); TQ = 0x2f6e6a
    if LV.now:
        [stool(x, zi + 2.6, .12, .78, TQ) for x in np.linspace(-6, .8, 8)]; man(-3.4, .12, zi + 1.0, 0, 'wave', 0xf0ece0, 0x33343a); man(-1.4, .12, zi + 2.8, PI, 'lean', 0x4a8a6a, 0x4a5a6a); man(-4.8, .12, zi + 2.8, PI, 'lean', 0xe8e2d0, 0x3a4a60, 0xe0b08a, 0xd8b878)
        for x in (3.2, 5.4): table(x, zf - 1.2, .12, 0x5a3a24, 3, TQ, x); table(x - .6, zf - 3.1, .12, 0x5a3a24, 3, TQ, x + 1)
        for x in (-4.6, 0, 4.6): fan(x, h1 - .5, zi + 2.6, .7); lantern(x + 1.2, h1 - .1, zi + 2.2); lantern(x - 1.4, h1 - .1, zi + 3.6)
        for x, a, k in ((-5.2, 0x5a78b0, 0xb98462), (-3.0, 0xf0b040, 0xe0b08a), (1.2, 0xf0ece0, 0x8a5a3c), (3.8, 0xd86a7a, 0xc8966e), (4.7, 0x3f8a84, 0xb98462)): man(x, h1 + .05, zp - .55, .2 * math.sin(x), 'lean', a, 0x3a4a60, k)
    p, b = ring3(-w / 2, w / 2, zf, zp); porch(p, b, .05, h1 - .1, floor=None, n=[1, 5, 1], posts='square', rails=None, lace='fan', lamps=False); porch(p, b, h1 + .05, h2 - .25, n=[1, 5, 1], lace='fan', band='drop'); hip(-w / 2, w / 2, zb, zp, H, 2.3, .5, m=('metal', 0xb4523e))
    with at(0, h1 - .1, zp + .12): bx(-4.6, 4.6, -.45, .55, 0, .16, ('paint', 0x1d2a3c)); words("Hurricane Hank's", 1.0, ('neon', 0xff4a3a), 0, .07, .16, .06, font='script', far=True, width=8.4); neon([(-4.52, -.38), (4.52, -.38), (4.52, .48), (-4.52, .48)], ('neon', 0x3fe0d0), .024, True, .2)
    with at(-w / 2 + .1, h1 + 1.6, zp + .25):  # a sign across the pavement, read from both ways
        bx(-.09, .09, -1.0, 1.0, 0, 1.6, ('paint', 0x1d2a3c))
        for s in (1, -1):
            with at(s * .09, 0, .8, s * PI / 2): words('RUM', .72, ('neon', 0xffc04a), 0, .45, 0, .05, font='fat', far=True); words('BAR', .72, ('neon', 0xff4a3a), 0, -.42, 0, .05, font='fat', far=True); neon([(-.72, -.92), (.72, -.92), (.72, .92), (-.72, .92)], ('neon', 0x3fe0d0), .022, True, .03)
    if LV.now: [bulbs((x, H - .5, zp + .06), (x + w / 5, H - .5, zp + .06), 7, .28) for x in np.linspace(-w / 2, w / 2, 6)[:-1]]; [flag(x, h1 + 1.0, zp + .1, c) for x, c in ((-4.2, 0x2f7f8f), (4.2, 0xe9b03c), (6.9, 0xd8584a))]


@model('cinema', reach=2.5)
def cinema():  # a small art deco picture house
    R = rnd(25); w, zb, zf, H = 14.0, -13.0, 6.0, 9.4; W = ('plaster', 0xf4e6d2); P = ('plaster', 0xef9f94); A = ('plaster', 0x6fc0b8); GOLD = ('metal', 0xc9a24a)
    bx(-w / 2, w / 2, 0, H - 1.4, zb, zf - .6, ('plaster', 0xeadcc6), 'df'); bx(-w / 2, w / 2, H - 1.4, H - .9, zf - 1.0, zf - .6, W)
    with at(0, 0, zf - .6):
        facade(-w / 2, w / 2, 0, H - 1.4, [dict(x=-5.2, y=.7, w=1.8, h=2.2, kind='shop', fr=IRON), dict(x=0, y=.05, w=5.4, h=2.8, kind='shop', bays=(4, 1), fr=GOLD), dict(x=5.2, y=.7, w=1.8, h=2.2, kind='shop', fr=IRON)], W, trim=P, R=R, style='flat', corners=False)
        for x in (-5.2, 5.2):
            for i in range(3): bx(x - .85 + i * .65, x - .5 + i * .65, 4.4, H - 1.6, 0, .18, A, 'b')
        for i, (a, h, c) in enumerate(((3.4, H + .2, 0x48e6ff), (2.5, H + 1.5, 0xff5aa8), (1.5, H + 2.9, 0xffd860))):
            bx(-a, a, 3.6, h, -.4, .35 + i * .3, W if i % 2 == 0 else P, 'd'); bx(-a - .06, a + .06, h, h + .14, -.46, .42 + i * .3, A)
            if LV.now: [neon([(s * (a - .12), 4.95), (s * (a - .12), h - .15)], ('neon', c), .03, False, .38 + i * .3) for s in (-1, 1)]
    zm = zf + 2.3; M = [(-4.6, zf - .6), (-4.6, zm - .9), (-3.7, zm), (3.7, zm), (4.6, zm - .9), (4.6, zf - .6)]  # the marquee
    slab_poly(M, 3.35, 3.6, P); slab_poly([(x * .985, z - .03) for x, z in M], 3.6, 4.7, ('sign', 0xf6f0dc)); slab_poly([(x * 1.015, z + .05) for x, z in M], 4.7, 4.95, P); q((-4.3, 3.34, zf - .5), (4.3, 3.34, zf - .5), (4.0, 3.34, zm - .5), (-4.0, 3.34, zm - .5), ('lamp', 0xffdca0))
    with at(0, 0, zm): words('SHARKS OVER HAVANA', .5, ('paint', 0x23262a), 0, 4.35, -.02, .03, font='fat', width=6.6); words('THE LAST CONCH • LATE SHOW 11', .34, ('paint', 0xb8322a), 0, 3.86, -.02, .03, font='fat', width=6.6)
    if LV.now:
        for a, b in zip(M, M[1:]):
            n = max(2, round(math.dist(a, b) / .3)); [ball(a[0] + (b[0] - a[0]) * (i + .5) / n, 3.48, a[1] + (b[1] - a[1]) * (i + .5) / n + .02, .06, ('lamp', 0xffe0a0), 5, 3) for i in range(n)]
        cb(0, .05, zf + .6, 1.3, 2.3, 1.0, ('paint', 0x8a2f3a)); q((-.5, 1.1, zf + 1.11), (.5, 1.1, zf + 1.11), (.5, 2.0, zf + 1.11), (-.5, 2.0, zf + 1.11), ('sign', 0xffe0a0))
        for x, c in ((-3.55, 0x2f6f96), (3.55, 0xd8784a)): bx(x - .55, x + .55, .9, 2.9, zf - .6, zf - .5, GOLD, 'b'); q((x - .47, 1.0, zf - .49), (x + .47, 1.0, zf - .49), (x + .47, 2.8, zf - .49), (x - .47, 2.8, zf - .49), ('sign', c))
    B0, B1 = 5.0, H + 5.2; bx(-.35, .35, B0, B1, zf + .3, zf + 2.0, ('paint', 0x7a2440))  # the blade
    for s in (1, -1):
        with at(s * .36, 0, zf + 1.15, s * PI / 2):
            for i, c in enumerate('MARIPOSA'): words(c, 1.0, ('neon', 0xffe08a), 0, B1 - .75 - i * 1.13, 0, .05, font='black', far=True)
            neon([(-.75, B0 + .1), (.75, B0 + .1), (.75, B1 - .1), (-.75, B1 - .1)], ('neon', 0xff4a8a), .035, True, .04)
    if LV.now: turn([(.5, B1), (.62, B1 + .3), (.3, B1 + .9), (.05, B1 + 2.0)], ('neon', 0xff8a4a), 8, 0, zf + 1.15)
    q((-w / 2, H - 1.38, zf - 1), (w / 2, H - 1.38, zf - 1), (w / 2, H - 1.38, zb), (-w / 2, H - 1.38, zb), ('concrete', 0xb4b0a6))
    if LV.now: [cb(x, H - 1.4, -4, 2, 1.3, 1.6, ('metal', 0xb9bcb8)) for x in (-3, 2)]


@model('church', reach=2.5)
def church():  # white boards, a steeple, coloured glass
    R = rnd(26); y, h, w, zb, zf = .9, 5.4, 10.0, -10.0, 6.0; d = zf - zb; mz = (zb + zf) / 2; S = ('metal', 0x7d8a8c); B = ('wood', 0xf4f1e8, .25); BASE = ('stone', 0xb9ad98)
    bx(-w / 2 - .05, w / 2 + .05, 0, y, zb - .05, zf + .05, BASE, 'ud')
    def lancet(x, y0, a, b, cols):
        P = [(x - a / 2, y0), (x + a / 2, y0), (x + a / 2, y0 + b), (x + a * .3, y0 + b + a * .45), (x, y0 + b + a * .8), (x - a * .3, y0 + b + a * .45), (x - a / 2, y0 + b)]; k = 1.2; plaque([(x + (p[0] - x) * k, (p[1] - y0) * 1.03 + y0 - .06) for p in P], 0, .07, WHITE); plaque(P, .07, .085, ('sign', cols[0]))
        if LV.now == 2:
            for i in range(1, 5): v = y0 + b * i / 5; bx(x - a / 2, x + a / 2, v - .02, v + .02, .085, .11, IRON, 'b'); q((x - a * .4, v, .09), (x, v - b * .09, .09), (x + a * .4, v, .09), (x, v + b * .09, .09), ('sign', cols[1 + i % 2]))
            bx(x - .02, x + .02, y0, y0 + b + a * .6, .085, .11, IRON, 'b')
    for ry, x, z, ww in ((PI / 2, w / 2, mz, d), (-PI / 2, -w / 2, mz, d), (PI, 0, zb, w)):
        with at(x, 0, z, ry): facade(-ww / 2, ww / 2, y, y + h, [], B, R=R); [lancet(u, y + 1.0, 1.1, 2.2, (0x3f6fa0, 0xc8503a, 0xe0b040)) for u in (np.linspace(-6, 6, 5) if ww > 11 else ())]
    with at(0, 0, zf): facade(-w / 2, w / 2, y, y + h, [], B, R=R, fine=1); [lancet(u, y + .8, 1.2, 2.6, (0x5a4f9a, 0xe0a040, 0x3f9a8a)) for u in (-3.6, 3.6)]
    gable(-w / 2, w / 2, zb, zf, y + h, 4.3, .5, m=S, wall=B, R=R, vent=False); t, tz, TH = 3.2, zf + .6, 12.2
    with at(0, 0, tz):
        body(t, t, 0, TH, B, [dict(x=0, y=y + .05, w=1.7, h=2.9, kind='french', leaf=('wood', 0x7a2f2a))], R=R, fine=1)
        for ry in (0, PI / 2, -PI / 2, PI):
            with at(math.sin(ry) * t / 2, 0, math.cos(ry) * t / 2, ry):
                bx(-t / 2 - .08, t / 2 + .08, 8.2, 8.45, 0, .1, WHITE, 'b'); louvre(-.75, .75, 9.0, 11.2, .02, ('wood', 0x6d7a78)); [bx(a, b, c, e, 0, .09, WHITE, 'b') for a, b, c, e in ((-.88, -.75, 8.9, 11.3), (.75, .88, 8.9, 11.3), (-.88, .88, 11.2, 11.35), (-.88, .88, 8.86, 9.0))]
                if ry == 0: lancet(0, 5.0, .9, 1.4, (0xc8703a, 0xe0b040, 0x3f6fa0))
        bx(-t / 2 - .25, t / 2 + .25, TH, TH + .3, -t / 2 - .25, t / 2 + .25, WHITE); e = t / 2 + .3; a = TH + .3; c = [(-e, e), (e, e), (e, -e), (-e, -e)]
        for i in range(4): p, r = c[i], c[(i + 1) % 4]; roof_face([(p[0], a, p[1]), (r[0], a, r[1]), (0, a + 9.0, 0)], S, .5)
        cb(0, a + 8.8, 0, .1, 1.7, .1, ('metal', 0xd8c080)); cb(0, a + 9.7, 0, .75, .1, .1, ('metal', 0xd8c080)); steps(0, t / 2, y, 2.6, BASE); [lantern(x, 3.6, t / 2 + .3) for x in (-1.3, 1.3)]


@model('lighthouse', reach=3)
def lighthouse():  # white brick, an iron gallery, a black lantern
    H = 21.0; r0, r1 = 3.5, 2.1; n = 28; WB = ('brick', 0xf3f0e8); K = ('metal', 0x2a2d30); ST = ('stone', 0xcfc4ae); rad = lambda y: r0 + (r1 - r0) * (y / H) ** .85
    turn([(r0 + .5, 0), (r0 + .5, .7), (r0 + .25, .9)], ('stone', 0xb5aa96), n); turn([(rad(v), v) for v in np.linspace(.9, H, 10 if LV.now == 2 else 5 if LV.now else 3)], WB, n, top=False)
    for i, (a, v) in enumerate(((0, 1.0), (.4, 5.2), (-.3, 9.6), (.35, 13.8), (0, 17.6), (PI, 7), (PI, 12), (PI / 2, 10), (-PI / 2, 10))):
        rr = rad(v + 1) - .10
        with at(math.sin(a) * rr, 0, math.cos(a) * rr, a):
            if v == 1.0: bx(-.9, .9, .9, 3.5, 0, .5, ST, 'b'); q((-.55, .95, .51), (.55, .95, .51), (.55, 3.1, .51), (-.55, 3.1, .51), ('wood', 0x24453d)); lantern(0, 3.95, .8)
            else: bx(-.55, .55, v - .1, v + 1.7, 0, .28, ST, 'b'); pane(-.36, .36, v + .05, v + 1.5, .285, .1 * i)
    G = H + .2; turn([(r1, H - .9), (r1 + .3, H - .5), (r1 + 1.0, H - .05), (r1 + 1.1, H), (r1 + 1.1, G)], K, n)
    if LV.now == 2: [bar((math.cos(a) * r1, H - 1.4, math.sin(a) * r1), (math.cos(a) * (r1 + 1.0), H - .1, math.sin(a) * (r1 + 1.0)), .08, .14, K) for a in np.linspace(0, TAU, 17)[:-1]]
    R_ = r1 + 1.0; k = 32 if LV.now == 2 else 12
    if LV.now:
        for i in range(k): a = i / k * TAU; bar((math.cos(a) * R_, G, math.sin(a) * R_), (math.cos(a) * R_, G + 1.05, math.sin(a) * R_), .035, .035, K, caps=False)
        for v in (.35, .7, 1.05): pipe([(math.cos(a) * R_, G + v, math.sin(a) * R_) for a in np.linspace(0, TAU, 25)[:-1]], .022, K, 4, closed=True)
        [bar((math.cos(a) * 1.42, G + .9, math.sin(a) * 1.42), (math.cos(a) * 1.42, G + 3.0, math.sin(a) * 1.42), .06, .06, K, caps=False) for a in np.linspace(0, TAU, 13)[:-1]]
    turn([(1.45, G), (1.45, G + .9)], K, 12, top=False); turn([(1.0, G + .9), (1.05, G + 1.9), (1.0, G + 3.0)], ('lamp', 0xfff0c8), 12, top=False)
    turn([(1.75, G + 3.0), (1.7, G + 3.12), (.9, G + 3.75), (.25, G + 4.1), (.2, G + 4.3)], K, 16); ball(0, G + 4.5, 0, .28, K, 10, 6); rod((0, G + 4.6, 0), (0, G + 6.2, 0), .03, K, 4)


@model('buoy_mark')
def buoy_mark():  # the painted marker at the end of the road
    n = 28; bands = [(0, .55, 1.32, 1.30, 0x23262a), (.55, 1.15, 1.30, 1.27, 0xb8322a), (1.15, 2.25, 1.27, 1.20, 0xf0cf5a), (2.25, 2.75, 1.20, 1.15, 0xb8322a), (2.75, 3.15, 1.15, .95, 0x23262a)]
    turn([(2.6, 0), (2.6, .16), (2.45, .2)], ('stone', 0xc9bca4), n); turn([(1.9, .2), (1.9, .34), (1.8, .38)], ('stone', 0xb7aa92), n)
    for a, b, r0, r1, c in bands: turn([(r0, a + .38), (r1, b + .38)], ('paint', c), n, top=False)
    turn([(.95, 3.53), (.55, 3.8), (.3, 3.9), (.3, 4.05), (.02, 4.1)], ('paint', 0xb8322a), n)
    def wrap(s, size, y, r, m, lim=1.35):  # letters bent round the drum, one at a time
        if LV.now == 0: return
        adv = [size * (.40 if c in ' I' else .92 if c in 'MW' else .74) for c in s]; tot = sum(adv); k = min(1, lim * 2 * r / tot); a = -tot * k / 2 / r
        for c, w in zip(s, adv):
            t = a + w * k / 2 / r; a += w * k / r
            if c != ' ':
                with at(math.sin(t) * (r - .012), y, math.cos(t) * (r - .012), t): words(c, size * .95, m, depth=.035, font='black')
    ink, pale = ('paint', 0x23262a), ('paint', 0xf0e8d4)
    wrap('END OF THE ROAD', .36, 2.36, 1.225, ink); wrap('PELICAN POINT', .27, 1.94, 1.25, ink); wrap('OCEAN ON THREE SIDES', .19, 1.65, 1.262, ink); wrap('A THOUSAND SUNSETS', .26, 1.23, 1.285, pale, 1.2); wrap('KEEP ON DRIVING', .24, 2.88, 1.18, pale, 1.1)
    if LV.now: [turn([(.09, 0), (.09, .75), (.13, .8), (.02, .92)], ('paint', 0x23262a), 8, math.sin(a) * 3.4, math.cos(a) * 3.4) for a in np.linspace(-1.9, 1.9, 7) if abs(a) > .4]


@model('milezero')
def milezero():  # the green board where the highway starts
    G, w = ('paint', 0x1f6a46), ('sign', 0xf2f0e6)
    for s in (-1, 1): bx(s * .8 - .05, s * .8 + .05, 0, 2.9, -.05, .05, ('wood', 0x8a7a60), 'd')
    bx(-1.15, 1.15, 1.25, 2.75, .05, .11, G); bx(-1.1, 1.1, 1.3, 2.7, .11, .115, ('paint', 0xf2f0e6), 'b'); bx(-1.04, 1.04, 1.36, 2.64, .115, .12, G, 'b'); words('MILE', .42, w, 0, 2.38, .12, .012, font='black'); words('0', .85, w, 0, 1.86, .12, .012, font='black'); words('OVERSEAS HWY', .17, w, 0, 1.46, .12, .012, font='black')


@model('fence')
def fence():  # three metres of pickets; tint = paint
    m = ('wood', 0xffffff, 1.0)
    if LV.now == 0: q((-1.5, .1, 0), (1.5, .1, 0), (1.5, .85, 0), (-1.5, .85, 0), m, both=True); return
    for y in (.28, .72): bx(-1.5, 1.5, y, y + .07, -.05, -.013, m, 'lr')
    n = 21 if LV.now == 2 else 9; w = .075 if LV.now == 2 else .16
    for i in range(n):
        x = -1.5 + 3 * (i + .5) / n; h = .92 - .10 * math.cos(x / 1.5 * PI); P = [(x - w / 2, .08), (x + w / 2, .08), (x + w / 2, h - .06), (x, h), (x - w / 2, h - .06)]
        for a, b in ((P[:3] + [P[4]], 1), (P[2:], 1)): face([(p[0], p[1], .012) for p in a], m); face([(p[0], p[1], -.012) for p in a[::-1]], m)
        if LV.now == 2: bx(x - w / 2, x + w / 2, .08, h - .06, -.012, .012, m, 'udfb')
    for x in (-1.5, 1.5):
        cb(x, 0, 0, .12, 1.08, .12, m, 'd')
        if LV.now == 2: turn([(.09, 1.08), (.02, 1.13), (.065, 1.2), (.01, 1.28)], m, 8, x, 0)


@model('festoon')
def festoon():  # lamps on a line, 21 m, hung across the pavement at 4.4 m
    for a in (0, 7, 14): bulbs((a - 10.5, 4.4, 0), (a - 3.5, 4.4, 0), 9, .55, r=.075)


@model('kiosk')
def kiosk():  # tickets and fruit drinks on the quay
    m = ('wood', 0xffffff, 1.0); body(2.4, 2.0, 0, 2.5, m, [dict(x=0, y=1.0, w=1.8, h=1.1, kind='shop', fr=WHITE)], R=rnd(27), step=.13); bx(-1.1, 1.1, .94, 1.0, 1.0, 1.4, ('wood', 0x8a6a44)); hip(-1.2, 1.2, -1.0, 1.0, 2.5, .95, .45, m=('metal', 0xd8d8cf), seam=.3)
    words('SUNSET SAILS', .24, ('sign', 0xffe08a), 0, 2.28, 1.03, .03, font='slab', width=2.1)
    if LV.now: lantern(-.6, 2.35, 1.3); lantern(.6, 2.35, 1.3); [ball(-.7 + i * .2, 1.07, 1.2, .08, ('fabric', (0xe08a2a, 0x7ab04a, 0xe8c040)[i % 3]), 7, 5) for i in range(8)]


@model('stage')
def stage():  # sunset at the harbour: a juggler's pitch behind a rope
    turn([(3.0, 0), (3.0, .05)], ('stone', 0xd8c6a4), 24); turn([(2.4, .05), (2.4, .06)], ('stone', 0xb8745a), 24); man(0, .06, 0, 0, 'wave', 0xd8584a, 0x23262a, 0xb98462, 0x23262a)
    if LV.now:
        [ball(.2 + math.cos(a) * .45, 2.5 + math.sin(a) * .5, .1, .07, ('neon', c), 6, 4) for a, c in ((.3, 0xffd040), (1.5, 0xff5a5a), (2.6, 0x4fe0d0))]; cb(1.4, .06, -.5, .5, .4, .35, ('wood', 0x5a3a24))
        for a in np.linspace(0, TAU, 9)[:-1]: turn([(.10, 0), (.03, .05), (.03, .9), (.05, .95)], ('metal', 0xc9a24a), 6, math.cos(a) * 3.2, math.sin(a) * 3.2)
        pipe([(math.cos(a) * 3.2, .82 - .16 * abs(math.sin(a * 4)), math.sin(a) * 3.2) for a in np.linspace(0, TAU, 41)[:-1]], .022, ('fabric', 0xa83a3a), 4, closed=True)
