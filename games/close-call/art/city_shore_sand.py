"""The sea side of A1A: the scrolls at the gaps in the wave wall, what stands on the promenade, and the beach. Fronts look to +z, which is the road."""
from city_shore_kit import *
from city_shore_low import surfboard
from city_beach_shore import stilts, ringbuoy

BLUE = 0x1f6fb0


def scroll(s, lights=True):
    """One column of a gate: a stem that rises out of the wall and rolls up into a shell, s: which side of the gap it stands on (it curls outward)."""
    n = by(44, 22, 11); C, w = [], []
    for i in range(n + 1):
        t = i / n
        if t < .30: q = t / .30; C.append((0.0, 2.25 * q)); w.append(1.02 - .42 * q ** .8)
        else: q = (t - .30) / .70; a = q * TAU * 1.62; r = .78 * math.exp(-.235 * a) + .015; C.append((.78 * 1.0 - r * math.cos(a), 2.25 + r * math.sin(a))); w.append(.60 * math.exp(-.215 * a) + .03)
    T = [np.array(C[min(n, i + 1)]) - C[max(0, i - 1)] for i in range(n + 1)]; T = [t / np.linalg.norm(t) for t in T]; L = [(C[i][0] - T[i][1] * w[i] / 2, C[i][1] + T[i][0] * w[i] / 2) for i in range(n + 1)]; R = [(C[i][0] + T[i][1] * w[i] / 2, C[i][1] - T[i][0] * w[i] / 2) for i in range(n + 1)]; d = .30
    F = lambda p, z: (p[0] * s, p[1], z)
    def f(P, col=SNOW, slot='plaster', N=None): face(P if s > 0 else P[::-1], slot, col, N)
    for i in range(n):
        f([F(L[i], d), F(R[i], d), F(R[i + 1], d), F(L[i + 1], d)], N=(0, 0, 1)); f([F(R[i], -d), F(L[i], -d), F(L[i + 1], -d), F(R[i + 1], -d)], N=(0, 0, -1)); f([F(R[i], d), F(R[i], -d), F(R[i + 1], -d), F(R[i + 1], d)]); f([F(L[i], -d), F(L[i], d), F(L[i + 1], d), F(L[i + 1], -d)])
        if lights and i % 1 == 0:
            for z, k in ((d + .012, 1), (-d - .012, -1)): m = .13 * w[i] + .02; m2 = .13 * w[i + 1] + .02; P = [(C[i][0] - T[i][1] * m, C[i][1] + T[i][0] * m), (C[i][0] + T[i][1] * m, C[i][1] - T[i][0] * m), (C[i + 1][0] + T[i + 1][1] * m2, C[i + 1][1] - T[i + 1][0] * m2), (C[i + 1][0] - T[i + 1][1] * m2, C[i + 1][1] + T[i + 1][0] * m2)]; Q = [F(p, z) for p in P]; f(Q if k > 0 else Q[::-1], 0x9ff0ff, 'neon', (0, 0, k))


@make(reach=1.6)
def gate(lv):
    """A gap in the wave wall: two shells rolled up out of white plaster, and a mat of pale stone between them. The gap is 5 wide, the wall joins at x = -4 and 4."""
    for s in (-1, 1):
        with at(s * 3.0): scroll(s)
        a, b = sorted((s * 3.3, s * 4.0)); bx(a, b, 0, .84, -.21, .21, 'plaster', SNOW, 'b'); bx(min(s * 2.35, s * 3.65), max(s * 2.35, s * 3.65), 0, .34, -.42, .42, 'plaster', SNOW, 'b')
    bx(-2.35, 2.35, -.02, .05, -1.6, 1.6, 'stone', 0xe3d6c2, 'b')
    if lv == 2: ring_mosaic(0, .056, 0, 1.15)


def ring_mosaic(x, y, z, r):
    """A compass laid in the floor."""
    for i in range(8): a = TAU * i / 8; k = r if i % 2 == 0 else r * .62; e = .17; P = [(x, y, z), (x + math.sin(a - e) * k * .35, y, z + math.cos(a - e) * k * .35), (x + math.sin(a) * k, y, z + math.cos(a) * k)]; face(P, 'stone', 0x2f7f9a, UP); P = [(x, y, z), (x + math.sin(a) * k, y, z + math.cos(a) * k), (x + math.sin(a + e) * k * .35, y, z + math.cos(a + e) * k * .35)]; face(P, 'stone', 0x1c3550, UP)


@make(reach=1.4)
def lamp_mast(lv):
    """A light of the promenade: a white mast bent like a fishing rod with a disc of light hanging from it. 5.4 high, reaching over +z."""
    n = by(12, 7, 4); P = [(0, 5.2 * math.sin(min(1, t * 1.02) * PI / 2) ** .9, 1.5 * t ** 3.2) for t in [i / n for i in range(n + 1)]]; [rod(P[i], P[i + 1], .075 - .04 * i / n, 'metal', SNOW, n=by(8, 5, 3)) for i in range(n)]; cyl(0, 0, 0, .5, .15, 'metal', SNOW, .10, n=by(10, 6, 4)); x, y, z = P[-1]; cyl(x, z, y - .22, y - .02, .34, 'metal', SNOW, .10, n=by(12, 8, 5)); Part_fan([(x + math.sin(-TAU * i / 10) * .31, y - .225, z + math.cos(-TAU * i / 10) * .31) for i in range(10)], 'lamp', 0xffe2b4, (0, -1, 0))
    if lv: rod((0, .52, .0), (0, .62, 0), .12, 'neon', 0x7fe8ff, n=8)


@make(reach=1.0)
def bench_wave(lv):
    """A long bench cast like a breaking wave, wood on the seat. 4.6 wide."""
    n = by(14, 7, 3); f = lambda t: .16 * math.sin(t * TAU)
    for i in range(n):
        a, b = i / n, (i + 1) / n; x0, x1 = -2.3 + 4.6 * a, -2.3 + 4.6 * b; z0, z1 = f(a), f(b); S = lambda x, z: [(x, 0, z + .30), (x, .40, z + .36), (x, .46, z + .34), (x, .46, z - .22), (x, .92, z - .46), (x, .92, z - .56), (x, .30, z - .40), (x, 0, z - .34)]; A, B = S(x0, z0), S(x1, z1); m = len(A)
        for j in range(m - 1): wood = j == 3 or j == 2; face([A[j], B[j], B[j + 1], A[j + 1]], 'wood' if j == 2 else 'plaster', 0xb07a4a if j == 2 else SNOW)
        if i == 0: face(A[:4][::-1] + [], 'plaster', SNOW, (-1, 0, 0)); face([A[3], A[0], A[7], A[6]][::1], 'plaster', SNOW, (-1, 0, 0)); face([A[3], A[6], A[5], A[4]], 'plaster', SNOW, (-1, 0, 0))
        if i == n - 1: face(B[:4], 'plaster', SNOW, (1, 0, 0)); face([B[6], B[7], B[0], B[3]], 'plaster', SNOW, (1, 0, 0)); face([B[4], B[5], B[6], B[3]], 'plaster', SNOW, (1, 0, 0))


@make(reach=1.0)
def cycles(lv):
    """Hoops of steel for bicycles. 3.2 wide."""
    for i in range(5):
        x = -1.4 + .7 * i; n = by(8, 5, 3); P = [(x, .55 + .32 * math.sin(PI * j / n), .34 * math.cos(PI * j / n)) for j in range(n + 1)]; P = [(x, 0, .34)] + P + [(x, 0, -.34)]; [rod(a, b, .03, 'metal', 0x2f9fa6, n=by(6, 4, 3)) for a, b in zip(P, P[1:])]


@make(reach=1.2)
def rinse(lv):
    """A shower: a fin of white plaster and blue tiles with two arms, on a wooden grid."""
    bx(-1.1, 1.1, 0, .06, -1.1, 1.1, 'deck', 0xa9794c, 'b'); bx(-.16, .16, .06, 2.5, -.55, .55, 'plaster', SNOW, 'b'); bx(-.17, .17, .7, 1.9, -.56, .56, 'tiles', 0x2f8fb0, 'tb')
    if lv: [(rod((0, 2.3, s * .5), (0, 2.42, s * 1.0), .025, 'chrome', 0xd8dcdf), cyl(0, s * 1.0, 2.34, 2.40, .12, 'chrome', 0xd8dcdf, n=8, bottom=True), rod((s * .17, .9, 0), (s * .30, .9, 0), .03, 'chrome', 0xd8dcdf)) for s in (-1, 1)]


# ------------------------------------------------------------------------------------------------ on the sand

@make(reach=1.8)
def watch_a(lv):
    """A lifeguard tower: a white cabin with a roof like a breaker about to fall. Takes a tint."""
    stilts(0xf4f1ea, SNOW, y=2.3, half=(2.7, 2.5)); y = 2.3; W = Wall(rect(3.9, 3.3, (.7, .7, 0, 0), z=1.5), seed=.2); F = W.find(0, 1.5); W.storey(y, y + 2.2, [Win(F - 1.45, F + 1.45, .85, 1.95, n=3), Win(W.find(.8, -1.8) - .5, W.find(.8, -1.8) + .5, .02, 2.0, 'door', n=1)] + [Win(W.find(s * 1.95, -.1) - .9, W.find(s * 1.95, -.1) + .9, .85, 1.95, n=2) for s in (-1, 1)], SNOW, 'wood', 1.0)
    n = by(18, 9, 5); P = [(-3.1 + 6.4 * t, y + 2.35 + .5 * t + .55 * math.sin(t * PI * 1.25) + 1.0 * max(0, t - .72) ** 1.2) for t in [i / n for i in range(n + 1)]]
    for (a, b), (c, d) in zip(P, P[1:]):
        for z0, z1, e, q in ((-2.3, 2.6, .0, 1), (-2.3, 2.6, -.16, -1)): f = [(a, b + e, z1), (c, d + e, z1), (c, d + e, z0), (a, b + e, z0)]; face(f if q > 0 else f[::-1], 'paint' if q > 0 else 'wood', WALL if q > 0 else 0xf4f1ea, tint=1.0 if q > 0 else 0)
        face([(a, b - .16, 2.6), (c, d - .16, 2.6), (c, d, 2.6), (a, b, 2.6)], 'wood', SNOW); face([(c, d - .16, -2.3), (a, b - .16, -2.3), (a, b, -2.3), (c, d, -2.3)], 'wood', SNOW)
    for (a, b), s in ((P[0], -1), (P[-1], 1)): f = [(a, b - .16, -2.3), (a, b - .16, 2.6), (a, b, 2.6), (a, b, -2.3)]; face(f if s < 0 else f[::-1], 'wood', SNOW)
    if lv:
        [bx(x - .06, x + .06, y, y + 2.75 + (x + 3) * .1, 2.3, 2.42, 'wood', SNOW, 'bt') for x in (-2.55, 2.55)]; W.band(*W.all, y + .08, y + .36, 0, .05, 'wood', WALL, 'otb', tint=1.0); lit([(a, b - .08, 2.63) for a, b in P], .05, 0x7fe8ff); ringbuoy(-1.65, y + 1.45, 1.56); flag(2.3, y + 2.9, -1.8, 2.6, 0xf0a04a); surfboard(3.0, 0, .4, 0xf0a04a, SNOW, .12, 1.57, 2.7); [bar((-2.7 - .02, y - .7 + i * .0, -1.5), (-2.7 - .02, y - .7, 1.5), .04, .5, 'wood', WALL, tint=1.0) for i in (0,)]


@make(reach=1.8)
def watch_b(lv):
    """The other kind: a round-cornered cabin in stripes under a flat disc, open to three sides. Takes a tint."""
    stilts(0x3a5a70, WALL, y=2.0, half=(2.4, 2.4)); y = 2.0; k = by(22, 12, 8); W = Wall([(-math.sin(TAU * i / k) * 1.75, -math.cos(TAU * i / k) * 1.75) for i in range(k)], seed=.7); a, b = W.find(-1.7, .3), W.find(1.7, .3)
    for i in range(4): W.strip(0, W.len, y + .23 * i, y + .23 * (i + 1), 0, 'wood', (SNOW, WALL)[i % 2], tint=float(i % 2))
    W.strip(a, b, y + .92, y + 2.0, -.03, 'room', LAGOON, (0, 0, 7, 1), seed=.3); W.strip(b, W.len, y + .92, y + 2.0, 0, 'wood', SNOW); W.strip(0, a, y + .92, y + 2.0, 0, 'wood', SNOW); W.strip(0, W.len, y + 2.0, y + 2.3, 0, 'wood', WALL, tint=1.0)
    for r, u, v, t in ((3.0, 2.3, 2.52, 1.0), (1.9, 2.52, 2.8, 0), (1.0, 2.8, 3.05, 1.0)): cyl(0, 0, y + u, y + v, r, 'paint', WALL if t else SNOW, n=k, bottom=True, tint=t)
    if lv: W.posts(a, b, y + .92, y + 2.0, .02, .035, 1.0, 'wood', SNOW); lit_ring(Wall([(-math.sin(TAU * i / k) * 3.0, -math.cos(TAU * i / k) * 3.0) for i in range(k)]), y + 2.41, .01, 0x7fe8ff, .04); flag(0, y + 3.0, 0, 2.4, 0xe8685a); ringbuoy(-1.9, y + .8, .9)


def lit_ring(W, y, d, col, r=.08): W.band(0, W.len, y - r, y + r, d, d + r, 'neon', col, 'otb' if LV.now == 2 else 'o')


@make(leaf=False, reach=1.4)
def rental(lv):
    """Five umbrellas in a line, two chairs under each, as the hotels set them out every morning. Takes a tint. 14 wide."""
    for i in range(5):
        x = -5.8 + 2.9 * i; n = by(8, 6, 4); y = 2.25; r = 1.28; P = [(x + math.sin(TAU * (j + .5) / n) * r, y - .4, math.cos(TAU * (j + .5) / n) * r) for j in range(n + 1)]
        for a, b in zip(P, P[1:]):
            face([a, b, (x, y, 0)], 'fabric', WALL, tint=1.0); lv and face([b, a, (x, y, 0)], 'fabric', WALL, tint=1.0)
            if lv == 2: face([(a[0], a[1] - .18, a[2]), (b[0], b[1] - .18, b[2]), b, a], 'fabric', SNOW); face([a, b, (b[0], b[1] - .18, b[2]), (a[0], a[1] - .18, a[2])], 'fabric', SNOW)
        if lv: rod((x, 0, 0), (x, y - .03, 0), .025, 'wood', 0xe8dcc0, n=4)
        for s in (-.62, .62):
            if lv:
                with at(x + s, 0, -.3): lounger_simple(0, 0, 0xf4f1ea)
            else: bx(x + s - .3, x + s + .3, .2, .4, -.9, .9, 'fabric', 0xf4f1ea, 'b')


@make(reach=1.4)
def beach_hut(lv):
    """Where the chairs and the boards are hired out: a striped box with a flap for a counter, boards leaning on it. Takes a tint. 3.6 wide."""
    W = Wall(rect(3.6, 2.4), seed=.3); c = 9
    for i in range(c): x = -1.8 + 3.6 * i / c; bx(x, x + 3.6 / c, .15, 2.5, -2.4, 0, 'wood', (WALL, SNOW)[i % 2], 'blr' if 0 < i < c - 1 else ('br' if i == 0 else 'bl'), tint=float(i % 2 == 0))
    bx(-1.35, 1.0, 1.1, 2.15, 0, .03, 'rubber', 0x1c1f24, 'bk'); bx(-1.5, 1.15, 1.0, 1.08, 0, .55, 'wood', 0xb98a5c, 'k'); awning(-1.5, 1.15, 2.6, .02, 1.3, .4, WALL, n=8, tint=1.0); bx(-2.0, 2.0, 2.5, 2.62, -2.6, .15, 'wood', SNOW, ''); bx(-2.1, 2.1, 0, .15, -2.6, .9, 'deck', 0xb98a5c, 'b')
    if lv: [surfboard(x, 0.1, z, c, c2, .2, t, 2.5) for x, z, c, c2, t in ((1.55, .45, 0xf0a04a, SNOW, 0), (2.1, .2, 0x2f9fa6, SNOW, .3), (2.35, -.5, 0xf4f1ea, 0xe8685a, 1.3), (-2.2, -.2, 0xe8685a, 0xffd23a, -1.2))]


@make(reach=1.0)
def ropes(lv):
    """Posts and rope along the dunes. 8 long."""
    for i in range(3 if lv else 2): x = -4 + (4 if lv else 8) * i; bx(x - .06, x + .06, -.3, 1.0, -.06, .06, 'wood', 0xa08664, 'b')
    if lv:
        for y in (.9, .55):
            for x in (-4, 0): P = [(x + 4 * t, y - .28 * t * (1 - t) * 2, 0) for t in [j / by(5, 3, 1) for j in range(by(5, 3, 1) + 1)]]; [rod(a, b, .016, 'fabric', 0xd8c8a4, n=3) for a, b in zip(P, P[1:])]


@make(reach=2.0)
def pavilion(lv):
    """The beach house of the city: showers and a café under one long roof that rolls like the sea. 34 wide, 9 deep, open in the middle."""
    n = by(36, 18, 8); w = 36; f = lambda t: 4.3 + 1.0 * math.sin(t * TAU * 1.5 + .5); z0, z1 = -9.6, 1.6; X = lambda t: -w / 2 + w * t
    for i in range(n):
        a, b = i / n, (i + 1) / n; P = [(X(a), f(a), z1), (X(b), f(b), z1), (X(b), f(b), z0), (X(a), f(a), z0)]; face(P, 'plaster', SNOW); face([(p[0], p[1] - .32, p[2]) for p in P][::-1], 'wood', 0xb98a5c); face([(P[0][0], P[0][1] - .32, z1), (P[1][0], P[1][1] - .32, z1), P[1], P[0]], 'plaster', SNOW, (0, 0, 1)); face([(P[2][0], P[2][1] - .32, z0), (P[3][0], P[3][1] - .32, z0), P[3], P[2]], 'plaster', SNOW, (0, 0, -1))
    for t, s in ((0, -1), (1, 1)): P = [(X(t), f(t) - .32, z0), (X(t), f(t) - .32, z1), (X(t), f(t), z1), (X(t), f(t), z0)]; face(P if s < 0 else P[::-1], 'plaster', SNOW)
    lit([(X(i / n), f(i / n) - .16, z1 + .03) for i in range(n + 1)], .08, 0x7fe8ff); bx(-17, 17, 0, .12, -8.6, .6, 'stone', 0xe0d2bc, 'b')
    for x0, x1, c in ((-16, -5, 0x2f9fa6), (6, 16, 0xf0e2c8)):
        W = Wall(rect(x1 - x0, 6.6, (.8, .8, 0, 0), x=(x0 + x1) / 2, z=-1.4), seed=.3); F = lambda x: W.find(x, -1.4); W.storey(.12, 3.1, ([Win(F(x0 + 1.4), F(x1 - 1.4), .9, 2.5, 'shop', n=6, rows=1, frame=SNOW, metal='metal', bulk=.03)] if x0 > 0 else [Win(F(x0 + 2.2), F(x0 + 3.4), .02, 2.2, 'door', n=1), Win(F(x1 - 3.4), F(x1 - 2.2), .02, 2.2, 'door', n=1)]), c, 'tiles' if x0 < 0 else 'plaster', 0); W.roof(3.1)
        W.storey(3.1, 3.4, [], SNOW, tint=0)
    for i in range(7 if lv else 4): t = (i + .15) / (6.3 if lv else 3.3); x = X(t); rod((x, 0, .9), (x, f(t) - .3, .9), .11, 'metal', SNOW, n=by(8, 5, 3)); rod((x, 0, -9), (x, f(t) - .3, -9), .11, 'metal', SNOW, n=by(8, 5, 3))
    if lv: [table_set(x, z, .12, seat=(0xe8685a, 0x2f9fa6, 0xf0a04a)[i % 3]) for i, (x, z) in enumerate(((-3, -3), (.6, -2.2), (3.6, -3.4), (-1, -5.6), (2.4, -6.2), (8, -.2), (12, -.2)))]; [lamp_disc(X(t), f(t) - .33, -4, .18, 0xffd9a0) for t in np.linspace(.4, .66, 5)]


@make(reach=1.0)
def rack_kayaks(lv):
    """Kayaks and paddle boards on a wooden frame. 4 wide."""
    [bx(x - .06, x + .06, 0, 2.0, z - .06, z + .06, 'wood', 0xa08664, 'b') for x in (-1.4, 1.4) for z in (-.5, .5)]; R = (0xf0a04a, 0xe8685a, 0x2f9fa6, 0xffd23a, 0x5fb884, 0xf4f1ea)
    for j in range(3):
        y = .35 + .62 * j; [bx(x - .05, x + .05, y - .08, y, -.6, .6, 'wood', 0xa08664, 'b') for x in (-1.4, 1.4)]
        for k, z in enumerate((-.3, .3)):
            n = by(10, 6, 3); P = [(-2.0 + 4.0 * i / n, max(.02, .27 * math.sin(PI * i / n) ** .6)) for i in range(n + 1)]
            for (a, r), (b, q) in zip(P, P[1:]): c = R[j * 2 + k]; T = [(a, y + .28, z), (b, y + .28, z)]; face([(a, y + .16, z + r), (b, y + .16, z + q), T[1], T[0]], 'paint', c); face([(b, y + .16, z - q), (a, y + .16, z - r), T[0], T[1]], 'paint', c); face([(a, y + .02, z), (b, y + .02, z), (b, y + .16, z + q), (a, y + .16, z + r)], 'paint', c); face([(b, y + .02, z), (a, y + .02, z), (a, y + .16, z - r), (b, y + .16, z - q)], 'paint', c)


# ------------------------------------------------------------------------------------------------ the park at the north end

@make(reach=1.8)
def park_gate(lv):
    """The way into the park: two piers of coral stone, a beam of wood with room for a name (6.4 by .9 at height 3.7), a low wall. 16 wide."""
    for s in (-1, 1):
        a, b = sorted((s * 3.8, s * 5.2)); bx(a, b, 0, 4.4, -.7, .7, 'stone', 0xc9b48e, 'b'); bx(a - .12, b + .12, 4.4, 4.65, -.82, .82, 'stone', 0xe0d0b0, ''); a, b = sorted((s * 5.2, s * 9.6)); bx(a, b, 0, 1.1, -.35, .35, 'stone', 0xc9b48e, 'b'); bx(a - .05, b + .05, 1.1, 1.24, -.42, .42, 'stone', 0xe0d0b0, 'b')
        if lv: ball(s * 4.5, 4.95, 0, .28, 'lamp', 0xffd9a0)
    bx(-3.9, 3.9, 3.5, 4.75 - .1, -.2, .2, 'wood', 0x6a4a30, ''); bx(-3.9, 3.9, 3.5, 3.56, .2, .26, 'neon', 0xffc070, 'k')


@make(reach=1.8)
def ranger(lv):
    """The keeper's hut by the gate: wood, a deep roof, a window to pay at. 5 wide."""
    W = Wall(rect(4.0, 4.0), seed=.4); F = lambda x: W.find(x, 0); W.storey(0, 2.8, [Win(F(-1.5), F(.4), 1.0, 2.2, n=2), Win(W.find(2, -2) - .8, W.find(2, -2) + .8, 1.0, 2.2, n=2), Win(W.find(-2, -2) - .8, W.find(-2, -2) + .8, 1.0, 2.2, n=2)], 0x6f8a5a, 'wood', 0); tiled(4.0, 4.0, 2.8, 1.5, 1.0, col=0x8a6a4a); bx(-1.7, .6, .92, 1.0, 0, .4, 'wood', 0xb98a5c, 'k')


@make(reach=1.2)
def picnic(lv):
    """A table with two benches."""
    bx(-1.0, 1.0, .70, .76, -.38, .38, 'wood', 0xa8794c, 'b' if lv == 0 else ''); [bx(-1.0, 1.0, .42, .47, s * .78 - .14, s * .78 + .14, 'wood', 0xa8794c, 'b' if lv == 0 else '') for s in (-1, 1)]
    if lv: [bar((x, 0, s * .82), (x, .7, s * .2), .07, .09, 'wood', 0x7a5534, up=(1, 0, 0)) for x in (-.7, .7) for s in (-1, 1)]; [bx(x - .03, x + .03, .34, .42, -.9, .9, 'wood', 0x7a5534, '') for x in (-.7, .7)]


@make(reach=1.0)
def notice(lv):
    """A board on two posts for a picture .9 square at height .95."""
    [bx(x - .05, x + .05, 0, 2.05, -.05, .03, 'wood', 0xa08664, 'b') for x in (-.5, .5)]; bx(-.5, .5, .9, 1.9, -.02, .03, 'paint', SNOW, '')
