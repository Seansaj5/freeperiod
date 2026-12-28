"""The airport: airliners, light aircraft, terminal, jet bridges, tower, hangars, cargo sheds, ramp vehicles, field lights, and
the hotels and car hire outside. Aircraft have their nose at +z and their wheels on y = 0; buildings look along +z."""
from city_west_kit import *

ALU, TYRE, GREYP = 0xc3cad2, 0x17181b, 0x8b9198


def skin(Z, A, look, kind='paint', smooth=50):
    """A fuselage: rings (z, radius, lift) and angles; look(z, angle) gives (colour, tint). Doubled rings or angles make sharp edges in the paint."""
    n = len(A); V, C, T = [], [], []
    for z, r, y in Z:
        for a in A: c, t = look(z, a); V.append((math.cos(a) * r, y + math.sin(a) * r, z)); C.append(lin(c)); T.append(t)
    face(kind, np.array(C), V, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(Z) - 1) for j in range(n)] + [tuple(range(n))[::-1], tuple(range((len(Z) - 1) * n, len(Z) * n))], tint=np.array(T, float), smooth=smooth)


def foil(secs, kind, col, tint=0, thick=1.0):
    """A wing to the right from sections (x, y, z of the leading edge, chord, thickness)."""
    U = [(1, .0), (.7, .42), (.32, .62), (.06, .32), (0, 0), (.06, -.28), (.32, -.42), (.7, -.2)] if lv() == 2 else [(1, 0), (.3, .6), (0, 0), (.3, -.42)]
    loft([[(x, y + v * t * thick, z - u * c) for u, v in U] for x, y, z, c, t in secs], kind, col, caps=True, smooth=40, tint=tint)


@contextmanager
def mirrored():
    with at(s=(-1, 1, 1)): yield


def wheel(x, y, z, r, w=.32):
    n = 14 if lv() == 2 else 8 if lv() else 6; s = 1 if x >= 0 else -1; rod((x - w / 2, y, z), (x + w / 2, y, z), r, 'rubber', TYRE, n, cap=True)
    if lv() == 2: rod((x - w / 2 - .015, y, z), (x + w / 2 + .015, y, z), r * .5, 'metal', 0xc8ccd0, 10, cap=True)


def engine(x, y, z, R, tint=1, n=None):
    """A turbofan pod, its lip at z. """
    n = n or {2: 22, 1: 12, 0: 7}[lv()]
    with at(x, y, z, rx=PI / 2):  # turned bodies stand on y; this lays them along +z
        turn([(R * .62, -R * 3.3), (R * .86, -R * 2.5), (R * 1.02, -R * 1.2), (R * 1.0, -R * .3)], n, 'paint', WHITE, cap='', tint=tint)
        turn([(R * 1.0, -R * .3), (R * .97, -.04), (R * .9, 0), (R * .84, -.08), (R * .82, -R * .5)], n, 'metal', 0xdfe3e6, cap='')
        turn([(R * .84, -R * .55), (R * .1, -R * .5)], n, 'metal', 0x24272c, cap=''); turn([(R * .28, -R * .55), (R * .2, -R * .25), (.01, -R * .08)], max(6, n // 2), 'metal', 0x6a7078, cap='')
        turn([(R * .3, -R * 4.1), (R * .5, -R * 3.2)], n, 'metal', 0x6e6a64, cap='b')
        if lv() == 2:
            for i in range(18): a = i * TAU / 18; c, s = math.cos(a), math.sin(a); face('metal', 0x4a4f56, [(c * R * .22, -R * .46, s * R * .22), (c * R * .8 - s * R * .09, -R * .42, s * R * .8 + c * R * .09), (c * R * .8 + s * R * .06, -R * .5, s * R * .8 - c * R * .06)], [(0, 1, 2), (2, 1, 0)])
            face('paint', 0xf4f4f4, [(0, -R * .3, R * .2), (R * .12, -R * .28, R * .1), (R * .05, -R * .28, R * .22)], [(0, 1, 2), (2, 1, 0)])


def airliner(L, r, span, engines, name, paint, cargo=False, nameat=.12):
    """L long, r the radius of the hull, span; engines: distances from the middle along each wing. paint 1 or 2: how the tint is used."""
    l = lv(); y, Z = r + (1.72 if r < 2.4 else 2.6), L / 2; e = .012
    top = [math.radians(a) for a in ((-32, -31, -14, -13, 0, 14, 30, 48, 68, 90, 112, 132, 150, 166, 180, 193, 194, 211, 212, 236, 262, 278, 304) if l == 2 else (-32, -31, -13, 10, 50, 90, 130, 170, 193, 211, 212, 240, 270, 300) if l else (-31, 20, 90, 160, 211, 270))]
    H = [(-1, .05, .62), (-.97, .16, .60), (-.86, .36, .47), (-.72, .62, .28), (-.58, .83, .13), (-.44, .96, .03), (-.36, 1, 0), (-.05, 1, 0), (.3, 1, 0), (.62, 1, 0), (.74, .985, -.01), (.82, .92, -.05), (.885, .79, -.12), (.935, .60, -.20), (.972, .39, -.27), (.993, .18, -.315), (1, .03, -.33)]
    if not l: H = H[::3] + [H[-1]]
    zt = -.60 if paint == 2 else -.72; H = sorted(H + [(zt - .003, float(np.interp(zt, [h[0] for h in H], [h[1] for h in H])), float(np.interp(zt, [h[0] for h in H], [h[2] for h in H])))] + [(zt + .003, float(np.interp(zt, [h[0] for h in H], [h[1] for h in H])), float(np.interp(zt, [h[0] for h in H], [h[2] for h in H])))]) if l else H
    def look(z, a):
        s = math.sin(a); deg = math.degrees(a) % 360
        if z / Z < zt and s > -.5: return WHITE, 1
        if s < -.518: return (0xb4bbc4, 0) if paint == 1 else (WHITE, 1)
        if paint == 1 and -.52 < s < -.235 and z / Z < .9: return WHITE, 1
        return 0xf6f7f8, 0
    skin([(z * Z, k * r, y + u * r) for z, k, u in H], top, look)
    R = lambda z: float(np.interp(z / Z, [h[0] for h in H], [h[1] for h in H])) * r; U = lambda z: float(np.interp(z / Z, [h[0] for h in H], [h[2] for h in H])) * r
    def patch(s, z0, z1, a0, a1, kind, col, out=e, **k):
        P = [(s * math.cos(a) * (R(z) + out), y + U(z) + math.sin(a) * (R(z) + out), z) for z, a in (((z1, a0), (z0, a0), (z0, a1), (z1, a1)) if s > 0 else ((z0, a0), (z1, a0), (z1, a1), (z0, a1)))]; qd(*P, kind, col, **k)
    for s in (-1, 1):
        z0, z1 = -Z * .58, Z * .72
        if not cargo:
            if l: 
                p = .56 if l == 2 else 1.12; k = int((z1 - z0) / p)
                for i in range(k):
                    z = z0 + i * p
                    if min(abs(z - Z * q) for q in (.72, .1, -.56)) < .7: continue
                    patch(s, z, z + (.27 if l == 2 else .6), .10 * 1.9 / r, (.10 + .2) * 1.9 / r, 'room', 0x1a222c, uv=(0, .3, .5, .7), seed=hashy(i, s))
            else: patch(s, z0, z1, .08, .24, 'glass', 0x3a4654)
        if l:
            for q in ((.72, 1), (-.56, 1)) + (((.1, .6),) if not cargo else ()):  # doors: a fine dark outline
                z, w, a0, a1 = Z * q[0], .45 if q[1] == 1 else .28, -.32 * 1.9 / r, .55 * 1.9 / r
                for a, b, c, d in ((z - w, z - w + .05, a0, a1), (z + w - .05, z + w, a0, a1), (z - w, z + w, a1 - .02, a1), (z - w, z + w, a0, a0 + .02)): patch(s, a, b, c, d, 'paint', 0x7a828c)
            if cargo: [patch(s, a, b, c, d, 'paint', 0x6a727c) for a, b, c, d in ((Z * .42, Z * .42 + .08, -.2, 1.0), (Z * .30, Z * .30 + .08, -.2, 1.0), (Z * .30, Z * .42, .97, 1.0), (Z * .30, Z * .42, -.2, -.17))]
            size = r * .62; zz = Z * nameat; a = .47 if r < 2.4 else .44
            with at(s * math.cos(a) * (r + .012), y + math.sin(a) * (r + .012), zz, ry=s * PI / 2):
                with at(rx=-a): words(name, size, 'paint', WHITE if paint == 1 else 0x20242c, depth=.02, res=1 if l == 1 else 2, tint=1 if paint == 1 else 0, far=True)
        # cockpit: three panes a side
        for a0, a1, b0, b1 in ((.915, .885, .30, .66), (.88, .853, .24, .58), (.848, .825, .24, .52)) if l else ((.92, .83, .25, .6),):
            P = [(s * math.cos(t) * (R(z * Z) + .02), y + U(z * Z) + math.sin(t) * (R(z * Z) + .02), z * Z) for z, t in ((a0, b0 + (.95 if a0 > .9 else .35)), (a1, b0), (a1, b1), (a0, b1 + (.45 if a0 > .9 else .1)))] if a0 > .9 else [(s * math.cos(t) * (R(z * Z) + .02), y + U(z * Z) + math.sin(t) * (R(z * Z) + .02), z * Z) for z, t in ((a0, b0), (a1, b0), (a1, b1), (a0, b1 + .04))]
            qd(*(P if s > 0 else P[::-1]), 'glass', 0x0c1016)
    half, sw = span / 2, span / 2 * .50; yw = y - r * .62; c0, c1, c2 = L * .19, L * .105, L * .042; zw = L * .13; k = r * .55; di = half * .10
    X = lambda x: ((x - k) / (half - k)); lead = lambda x: zw - sw * X(x); ywx = lambda x: yw + di * X(x) + .35 * X(x) ** 2
    def wing():
        S = [(k, yw, zw, c0, r * .5), (half * .36, ywx(half * .36), lead(half * .36), c1 * 1.12, r * .26), (half * .72, ywx(half * .72), lead(half * .72), (c1 + c2) / 2 * 1.05, r * .15), (half, ywx(half), lead(half), c2, r * .08)]; foil(S if l else [S[0], S[1], S[3]], 'metal', 0xcfd5da)
        x, yy, z = half, ywx(half), lead(half); foil([(x, yy, z, c2, r * .08), (x + .45, yy + .35, z - c2 * .25, c2 * .8, r * .07), (x + .95, yy + 1.9, z - c2 * .95, c2 * .42, r * .04)] if l else [(x, yy, z, c2, r * .08), (x + .8, yy + 1.8, z - c2 * .9, c2 * .4, .03)], 'paint', WHITE, 1)
        if l == 2:
            for q in (.24, .46, .62): x = half * q; ch = float(np.interp(x, [s[0] for s in S], [s[3] for s in S])); rod((x, ywx(x) - .18, lead(x) - ch * .62), (x, ywx(x) - .12, lead(x) - ch * 1.12), .16, 'paint', 0xdfe3e6, 7, .04)  # flap fairings
        S = [(R(-Z * .84) * .5, y + U(-Z * .84) + r * .12, -Z * .74, L * .10, r * .16), (half * .37, y + U(-Z * .84) + r * .30, -Z * .74 - half * .22, L * .036, r * .05)]; foil(S, 'metal', 0xcfd5da)
        for q in engines:
            x = half * q; Q = r * (.52 if len(engines) == 1 else .43); z = lead(x) + Q * 2.0; yy = ywx(x) - Q * 1.18; engine(x, yy, z, Q); face('paint', 0xe8ebee, [(x - .12, yy + Q * .9, z - Q * .9), (x + .12, yy + Q * .9, z - Q * .9), (x + .12, yy + Q * .9, z - Q * 3.6), (x - .12, yy + Q * .9, z - Q * 3.6), (x - .1, ywx(x) + .08, lead(x) - .3), (x + .1, ywx(x) + .08, lead(x) - .3), (x + .1, ywx(x) - .05, z - Q * 4.2), (x - .1, ywx(x) - .05, z - Q * 4.2)], [(1, 0, 4, 5), (2, 1, 5, 6), (3, 2, 6, 7), (0, 3, 7, 4)])
        ball(half + .02, ywx(half), lead(half), .10, 'lamp', 0x40ff70, 5, 3)
    wing()
    with mirrored(): wing()
    slab(-r * .62, r * .62, y - r * 1.06, y - r * .72, -L * .09, L * .17, 'paint', 0xb4bbc4, .2) if l else None  # belly fairing
    # the fin, in the airline's colour, with a white disc and rays: a sun low over the sea
    fy = y + U(-Z * .7) + R(-Z * .7) * .8; Hf = r * 3.15; F = [(-Z * .60, fy), (-Z * .93, fy + .1), (-Z * 1.05, fy + Hf), (-Z * .905, fy + Hf)]
    with at(rz=PI / 2):  # built as a wing lying on its side: x is up
        foil([(fy, 0, F[0][0], F[0][0] - F[1][0], r * .22), (fy + Hf, 0, F[3][0], F[3][0] - F[2][0], r * .09)], 'paint', WHITE, 1)
    l and foil_strip(F, r)
    if l:
        cz, cy, q = -Z * .865, fy + Hf * .52, r * .62
        for s in (-1, 1):
            n = 18 if l == 2 else 9; X_ = lambda yy: s * (.62 * float(np.interp(yy, [fy, fy + Hf], [r * .22, r * .09])) + .02); P = [(cz + math.cos(a) * q, cy + math.sin(a) * q) for a in np.linspace(0, PI, n)]; V = [(X_(b), b, a) for a, b in P]; face('paint', 0xffffff, V, [tuple(range(n)) if s < 0 else tuple(range(n))[::-1]])
            for i in range(3): b = cy - .10 * r - i * .19 * r; w = q * (1 - i * .24); T = [(X_(b), b, cz + w), (X_(b), b, cz - w), (X_(b), b + .1 * r, cz - w), (X_(b), b + .1 * r, cz + w)]; qd(*(T if s > 0 else T[::-1]), 'paint', 0xffffff)
    ball(0, y + r + .08, 0, .13, 'lamp', 0xff3020, 6, 3); ball(0, fy + Hf + .08, F[3][0] - .5, .1, 'lamp', 0xffffff, 5, 3)
    # gear
    for x, z, m in ((0, Z * .74, 1), (-r * 1.25, -L * .035, 1 if r < 2.4 else 2), (r * 1.25, -L * .035, 1 if r < 2.4 else 2)):
        R_ = (.42 if x == 0 else .58) * (1 if r < 2.4 else 1.12); top_ = y - r * (.9 if x == 0 else .62); rod((x, R_, z), (x * .95, top_, z + (.15 if x == 0 else 0)), .11, 'metal', 0xb8bec4, 7 if l == 2 else 4); l == 2 and (rod((x, R_ + .5, z), (x * .6, top_, z + 1.0), .05, 'metal', 0xb8bec4, 5), slab(x + .5 * np.sign(x) - .03, x + .5 * np.sign(x) + .03, R_ + .9, top_ - .1, z - .5, z + .5, 'paint', 0xe8ebee, .02) if x else [slab(q - .02, q + .02, R_ + .7, top_ + .1, z - .7, z + .9, 'paint', 0xe8ebee, .01) for q in (-.4, .4)])
        for j in range(m):
            zz = z + (j - (m - 1) / 2) * R_ * 2.35; [wheel(x + q * (.24 if x == 0 else .42), R_, zz, R_, .24 if x == 0 else .36) for q in (-1, 1)]
        m > 1 and l and rod((x, R_, z - R_ * 1.3), (x, R_, z + R_ * 1.3), .1, 'metal', 0xa8aeb4, 5)
    if l == 2: rod((0, y + r, L * .22), (0, y + r + .38, L * .205), .05, 'paint', WHITE, 4, .02); rod((0, y - r - .3, L * .1), (0, y - r, L * .11), .05, 'paint', WHITE, 4)


def foil_strip(F, r):
    """The little dorsal fin that runs into the tail."""
    a, y0 = F[0]; face('paint', WHITE, [(-.10, y0 - .1, a - .4), (.10, y0 - .1, a - .4), (.02, y0 - .1, a + r * 2.0), (-.02, y0 - .1, a + r * 2.0), (0, y0 + r * .62, a - r * .28)], [(0, 3, 4), (3, 2, 4), (2, 1, 4)], tint=1)


@model('jet_a', reach=1.2)
def jet_a(): 
    """A twin-engined narrow-body, 38 m. Tint: the airline's colour."""
    airliner(38, 1.95, 34, (.335,), 'AERO FLAMINGO', 1)
@model('jet_b', reach=1.2)
def jet_b():
    """Another airline's narrow-body, 41 m, painted tail and belly."""
    airliner(41, 1.95, 35, (.335,), 'SUNBIRD', 2)
@model('jumbo', reach=1.6)
def jumbo():
    """A long-haul four-engined aircraft, 62 m."""
    airliner(62, 3.0, 58, (.33, .60), 'CORALAIR', 1, nameat=.2)
@model('freighter', reach=1.6)
def freighter():
    """A wide twin without windows, for the cargo ramp."""
    airliner(55, 2.8, 50, (.33,), 'CARGOMAR', 2, cargo=True, nameat=.0)


@model('trainer', reach=.8)
def trainer():
    """A high-winged light aircraft. Tint: its trim."""
    l = lv(); n = 10 if l == 2 else 6; sq = lambda z, w, y0, y1: [(np.sign(math.cos(a)) * abs(math.cos(a)) ** .6 * w, (y0 + y1) / 2 + np.sign(math.sin(a)) * abs(math.sin(a)) ** .6 * (y1 - y0) / 2, z) for a in np.linspace(0, TAU, n * 2 + 1)[:-1]] if l else [(w, y0, z), (w, y1, z), (-w, y1, z), (-w, y0, z)]
    S = [(-4.2, .05, 1.2, 1.42), (-3, .20, 1.02, 1.55), (-1.6, .42, .76, 1.68), (-.55, .55, .6, 2.02), (.85, .56, .58, 2.0), (1.32, .54, .6, 1.52), (2.35, .44, .68, 1.40), (2.62, .22, .84, 1.24)]; loft([sq(*q) for q in S], 'paint', 0xf4f5f6)
    for s in (-1, 1):
        l and [qd(*(P if s > 0 else [P[1], P[0], P[3], P[2]]), 'glass', 0x141c24) for a, b in ((.78, .05), (-.02, -.68)) for P in [[(s * .567, 1.32, a), (s * .565, 1.32, b), (s * .545, 1.86, b), (s * .55, 1.86, a - .1)]]]; P = [(s * .575, 1.0, 2.0), (s * .575, 1.0, -1.0), (s * .575, 1.16, -1.0), (s * .575, 1.16, 2.0)]; qd(*(P if s > 0 else [P[1], P[0], P[3], P[2]]), 'paint', WHITE, tint=1)
        rod((s * .5, .82, .5), (s * 2.6, 2.0, .4), .035, 'metal', 0xe8ebef, 5); rod((s * .42, .72, .05), (s * 1.08, .26, .05), .035, 'metal', 0xe8ebef, 5); wheel(s * 1.12, .24, .05, .24, .15); l and ball(s * 1.12, .3, .05, .27, 'paint', WHITE, 8, 5, (.45, .7, 1.4), tint=1)
    qd((.46, 1.5, 1.30), (.46, 1.98, .90), (-.46, 1.98, .90), (-.46, 1.5, 1.30), 'glass', 0x141c24)
    def half():
        foil([(0, 2.05, 1.05, 1.5, .24), (3.2, 2.10, 1.05, 1.5, .24), (5.5, 2.16, .95, 1.1, .14)], 'paint', 0xf4f5f6); foil([(5.0, 2.155, .98, 1.22, .19), (5.52, 2.17, .95, 1.1, .16)], 'paint', WHITE, 1); foil([(0, 1.36, -3.5, .85, .1), (1.7, 1.36, -3.65, .6, .06)], 'paint', 0xf4f5f6)
    half()
    with mirrored(): half()
    with at(rz=PI / 2): foil([(1.36, 0, -3.1, 1.2, .1), (2.6, 0, -3.95, .62, .06)], 'paint', WHITE, 1)
    with at(0, 1.05, 2.72, rz=.5): [rod((0, 0, 0), (0, s * .98, 0), .06, 'metal', 0x24262a, 4, .03) for s in (-1, 1)]
    ball(0, 1.05, 2.7, .13, 'paint', WHITE, 7, 4, (1, 1, 1.7), tint=1); wheel(0, .2, 1.95, .2, .13); rod((0, .3, 1.95), (0, .75, 1.95), .035, 'metal', 0xe8ebef, 5)


@model('dakota', reach=1.0)
def dakota():
    """An old propeller airliner in bare metal, sitting on its tail wheel, a little weathered."""
    l = lv(); y = 2.9
    with at(0, 0, 0, rx=-.13):
        A = [math.radians(a) for a in ((-90, -60, -30, -12, -11, 15, 45, 70, 90, 110, 135, 165, 191, 192, 210, 240) if l else (-90, -30, 30, 90, 150, 210))]
        skin([(z, r, y + u) for z, r, u in ((-9.6, .08, .74), (-8.6, .34, .56), (-6.8, .72, .28), (-4, 1.08, .08), (-1, 1.25, 0), (4.4, 1.25, 0), (6.3, 1.1, -.05), (7.5, .82, -.18), (8.3, .42, -.33), (8.6, .06, -.4))], A, lambda z, a: (0xf0f2f2, 0) if math.sin(a) > -.2 else (0xb4bac0, 0), 'metal')
        def half():
            foil([(.7, y - .72, 3.6, 4.6, .7), (5, y - .42, 2.9, 3.6, .5), (14.2, y + .5, 1.3, 1.3, .16)], 'metal', ALU); foil([(0, y + .5, -7.6, 1.9, .2), (4.0, y + .5, -8.2, 1.1, .1)], 'metal', ALU)
            with at(3.1, y - .3, 4.9, rx=PI / 2):
                turn([(.3, -3.4), (.66, -2.2), (.78, -.8), (.76, -.1), (.62, 0)], 16 if l == 2 else 8, 'metal', ALU, cap=''); turn([(.62, -.12), (.1, -.1)], 14, 'metal', 0x26282c, cap=''); turn([(.2, -.1), (.14, .3), (.02, .44)], 8, 'metal', 0xc8a050); [rod((0, .2, 0), (math.sin(a) * 1.75, .22, math.cos(a) * 1.75), .11, 'metal', 0x26282c, 4, .05) for a in (0, TAU / 3, TAU * 2 / 3)]
            [qd((1.262, y + .12, -2.7 + i * 1.05), (1.262, y + .12, -3.16 + i * 1.05), (1.225, y + .5, -3.16 + i * 1.05), (1.225, y + .5, -2.7 + i * 1.05), 'glass', 0x141c24) for i in range(7)]; qd((1.27, y - .2, 6), (1.27, y - .2, -4), (1.27, y - .06, -4), (1.27, y - .06, 6), 'paint', 0xa8323a) if l else None
            qd((.1, y + .62, 7.32), (.86, y + .42, 6.95), (.74, y + .86, 6.55), (.1, y + 1.0, 6.75), 'glass', 0x141c24)
        half()
        with mirrored(): half()
        with at(rz=PI / 2): foil([(y + .7, 0, -6.6, 2.9, .3), (y + 3.3, 0, -8.6, 1.2, .1)], 'metal', 0xa8323a)
    for s in (-1, 1): wheel(s * 3.1, .62, 3.5, .62, .4); rod((s * 3.1, .62, 3.5), (s * 3.1, 2.4, 3.7), .1, 'metal', 0x8a9099, 6)
    wheel(0, .25, -8.6, .25, .2); rod((0, .3, -8.6), (0, 2.0, -8.4), .07, 'metal', 0x8a9099, 5)


@model('radar_dish', reach=.6)
def radar_dish():
    """The turning part of the radar: a curved lattice on a spindle. Origin where it turns."""
    m = {2: 14, 1: 8, 0: 4}[lv()]; P = lambda i, t: (math.sin((i / m - .5) * 1.5) * 6, -1.3 + t * 2.8, math.cos((i / m - .5) * 1.5) * 6 - 6 - t * .7)
    for i in range(m):
        qd(P(i, 0), P(i + 1, 0), P(i + 1, 1), P(i, 1), 'metal', 0xe07838, both=True)
        if lv() == 2: rod(P(i, 0), P(i, 1), .05, 'metal', 0xf0ece4, 4)
    if lv(): [pipe([P(i, t) for i in range(m + 1)], .06, 'metal', 0xf0ece4, 4) for t in (0, .33, .66, 1)]
    cb(0, -2, -.6, 1.1, 2.0, 1.1, 'metal', 0xe8e6e0); rod((0, -1.4, -.4), (0, -.7, 3), .1, 'metal', 0xf0ece4, 5); cb(0, -.9, 2.9, .5, .5, .4, 'metal', 0xe07838); [rod((x, 0, -.5), (x * 3.4, 0, -.9), .06, 'metal', 0xf0ece4, 4) for x in (-1, 1)]


@model('radar_mast')
def radar_mast():
    """The braced steel tower it stands on, 14.4 m, red and white."""
    X = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; w = lambda y: 2.1 - y * .085
    for x, z in X:
        for i in range(4): rod((x * w(i * 3.6), i * 3.6 - (.3 if i == 0 else 0), z * w(i * 3.6)), (x * w(i * 3.6 + 3.6), i * 3.6 + 3.6, z * w(i * 3.6 + 3.6)), .11, 'metal', 0xc84a30 if i % 2 == 0 else 0xf0ece4, 6 if lv() == 2 else 3)
    if lv():
        for i in range(4):
            for (a, b), (c, d) in zip(X, X[1:] + X[:1]): y = i * 3.6; rod((a * w(y), y, b * w(y)), (c * w(y + 3.6), y + 3.6, d * w(y + 3.6)), .05, 'metal', 0xe8e4dc, 4); rod((a * w(y + 3.6), y + 3.6, b * w(y + 3.6)), (c * w(y + 3.6), y + 3.6, d * w(y + 3.6)), .05, 'metal', 0xe8e4dc, 4)
    slab(-1.7, 1.7, 14.3, 14.5, -1.7, 1.7, 'metal', 0x9aa0a4, .02); lv() == 2 and [railing(a, b, 1.0, 0xe8e4dc, .5, 'metal', thin=.02) for a, b in (((-1.6, 14.5, 1.6), (1.6, 14.5, 1.6)), ((1.6, 14.5, 1.6), (1.6, 14.5, -1.6)), ((1.6, 14.5, -1.6), (-1.6, 14.5, -1.6)), ((-1.6, 14.5, -1.6), (-1.6, 14.5, 1.6)))]; cb(4.2, 0, 0, 3.4, 2.7, 4.2, 'concrete', 0xd8d2c4); cb(4.2, 2.7, 0, 3.7, .18, 4.5, 'concrete', 0xc2bcae)


def folded(x0, x1, y0, y1, col, z=0, step=.5, d=.07, tint=0, kind='metal'):
    """A wall of trapezoid sheet metal."""
    if lv() < 2: return qd((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), kind, col, uv='m', tint=tint)
    n = max(1, round((x1 - x0) / step)); X = [x0 + (x1 - x0) * i / n for i in range(n + 1)]; P = []
    for a, b in zip(X, X[1:]): w = b - a; P += [(a, z), (a + w * .38, z), (a + w * .5, z + d), (a + w * .88, z + d)]
    P.append((x1, z)); V = [(a, y, b) for a, b in P for y in (y0, y1)]; face(kind, col, V, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(len(P) - 1)], tint=tint, smooth=20)


@model('terminal', reach=3)
def terminal():
    """Eighty metres of airside terminal: a service floor with openings, a hall of glass above, a wing of a roof on forked columns. Front at z = 0."""
    l = lv(); W, n = 80, 10; p = W / n; C = 0xd8d2c6
    for i in range(n):
        x = -W / 2 + (i + .5) * p; big = i % 3 != 1
        with at(x, 0, 0):
            facade(-p / 2, p / 2, 0, 4.4, [dict(x=0, y=0, w=5.4, h=3.3, k='roll', dc=0x8a9096 if i % 2 else 0x5f666e)] if big else [dict(x=-1.8, y=0, w=1.2, h=2.3, k='door', dc=0x4a5a68), dict(x=1.6, y=1.5, w=2.2, h=1.1, k='case')], 'concrete', C) if l else None
            l and (cb(0, 3.6, .12, 1.0, .7, .1, 'sign', 0xe8b52a), words(str(10 + i), .5, 'paint', DARK, 0, 3.72, .17, .02) if l == 2 else None)
            if l == 2: [slab(s * 3.2 - .12, s * 3.2 + .12, 0, 1.1, .4, .64, 'metal', 0xe8b52a, .03) for s in (-1, 1)]
            # the hall: three rows of panes to a bay, each a real frame
            pane(-p / 2, p / 2, 4.9, 13.0, -.25, (2, 2), hashy(i, 1)); l and [bx(-p / 2 + q * p / 4 - .05, -p / 2 + q * p / 4 + .05, 4.9, 13, -.25, .05, 'metal', 0xe6e9ea, 'k') for q in range(0, 4)]; l and [bx(-p / 2, p / 2, y - .06, y + .06, -.25, .02, 'metal', 0xe6e9ea, 'klr') for y in (7.0, 9.3, 11.4)]
            if l: # forked columns under the roof
                rod((-p / 2, 4.6, 1.2), (-p / 2, 9.6, 1.6), .22, 'metal', 0xf2f3f2, 10 if l == 2 else 5); [rod((-p / 2, 9.4, 1.6), (-p / 2 + s * 2.2, 13.9, 2.0), .13, 'metal', 0xf2f3f2, 8 if l == 2 else 4) for s in (-1, 1)]
    if not l: qd((-W / 2, 0, 0), (W / 2, 0, 0), (W / 2, 4.9, 0), (-W / 2, 4.9, 0), 'concrete', C)
    slab(-W / 2, W / 2, 4.35, 4.9, -.4, 1.9, 'concrete', 0xe8e4da, .04); l == 2 and railing((-W / 2, 4.9, 1.8), (W / 2, 4.9, 1.8), 1.0, 0xb8bec2, 2.0, 'metal', thin=.03)
    N = {2: 16, 1: 9, 0: 4}[l]; P = [(4.6 - u * 38, 14.2 + math.sin(u * PI) * 4.0 - u * 1.4) for u in np.linspace(0, 1, N + 1)]
    for (a, b), (c, d) in zip(P, P[1:]): qd((-W / 2 - 1, b, a), (W / 2 + 1, b, a), (W / 2 + 1, d, c), (-W / 2 - 1, d, c), 'metal', 0xf0efea, uv='m'); qd((W / 2 + 1, b - .5, a), (-W / 2 - 1, b - .5, a), (-W / 2 - 1, d - .5, c), (W / 2 + 1, d - .5, c), 'wood', 0xb08a5c, uv='m') if a > -3 else None
    bx(-W / 2 - 1, W / 2 + 1, P[0][1] - .55, P[0][1] + .05, P[0][0] - .1, P[0][0] + .1, 'metal', 0x2f8f96); l and bx(-W / 2, W / 2, P[0][1] - .62, P[0][1] - .55, P[0][0] - .06, P[0][0] + .06, 'neon', 0x58e0ea)
    for s in (-1, 1): V = [(s * W / 2, 0, 0), (s * W / 2, 0, -32)] + [(s * W / 2, b - .1, a) for a, b in P[::-1] if -32 <= a <= 0.1]; face('plaster', C, V, [tuple(range(len(V))) if s > 0 else tuple(range(len(V)))[::-1]])
    qd((W / 2, 0, -32), (-W / 2, 0, -32), (-W / 2, 13.0, -32), (W / 2, 13.0, -32), 'concrete', C)
    if l:
        for i in range(n): x = -W / 2 + (i + .5) * p; cb(x, 13.0, .9, 1.8, .08, .5, 'lamp', 0xfff0d4, 't')
        [slab(x - 2, x + 2, 17.0, 19.0, -18, -14, 'metal', 0xc8ccc8, .05) for x in (-24, 4, 28)]


@model('jet_bridge', reach=1.6)
def jet_bridge():
    """From the terminal (z -20) to the aircraft's front door: origin on the ground under the door, aircraft's middle at x = 0. Floor at 3.2. The leg goes on below the ground so that it can stand higher."""
    l = lv(); X = -6.6; f = 3.2; c = 0xe4e6e4
    def tunnel(z0, z1, w, y0, h, col):
        bx(X - w, X + w, y0 - .28, y0, z0, z1, 'metal', 0x8a9096); bx(X - w, X + w, y0 + h, y0 + h + .22, z0, z1, 'metal', 0xf0f0ec); k = max(1, round((z1 - z0) / 2.2))
        for s in (-1, 1):
            x = X + s * w
            with at(x, 0, (z0 + z1) / 2, ry=s * PI / 2):
                L = (z1 - z0) / 2; folded(-L, L, y0, y0 + .75, col); folded(-L, L, y0 + h - .35, y0 + h, col); pane(-L, L, y0 + .75, y0 + h - .35, -.04, (k, 1), hashy(z0, s)); l and [bx(-L + 2 * L * i / k - .05, -L + 2 * L * i / k + .05, y0 + .7, y0 + h - .3, -.05, .05, 'metal', 0x5a6068, 'k') for i in range(k + 1)]
    tunnel(-20, -8.5, 1.35, f + .1, 2.5, c); tunnel(-9.2, 0, 1.55, f - .05, 2.8, c)
    # rotunda at the terminal, cab at the aircraft, bellows
    cyl(X, -20.4, f - .2, f + 3.1, 2.0, 14 if l == 2 else 7, 'metal', c); cyl(X, -20.4, 0, f - .2, .5, 10 if l else 5, 'concrete', 0xb8b2a6)
    bx(X - 1.8, X + 1.8, f - .35, f, -.2, 3.4, 'metal', 0x8a9096); bx(X - 1.9, X + 1.9, f + 2.85, f + 3.1, -.3, 3.5, 'metal', 0xf0f0ec); bx(X - 1.8, X - 1.65, f, f + 2.85, -.2, 3.4, 'metal', c); bx(X - 1.8, X + 1.8, f, f + 1.0, 3.25, 3.4, 'metal', c); pane(X - 1.8, X + 1.8, f + 1.0, f + 2.85, 3.36, (2, 1), .3)
    bx(X + 1.8, -2.3, f - .2, f, .1, 3.1, 'metal', 0x6a7078)
    k = 7 if l == 2 else 1
    for i in range(k): a = X + 1.8 + (-1.98 - X - 1.8) * i / k; b = X + 1.8 + (-1.98 - X - 1.8) * (i + 1) / k; g = .12 * (i % 2); [bx(a, b, y0 + g, y1 + g, z0 - g * q, z1 - g * q, 'rubber', 0x3c4046) for y0, y1, z0, z1, q in ((f + 2.55, f + 2.8, .0, 3.2, 0), (f, f + 2.6, .0, .16, 1), (f, f + 2.6, 3.04, 3.2, -1))]
    # wheels under the outer end, stair down to the ramp
    for s in (-1, 1): rod((X + s * 1.0, .6, -2.4), (X + s * 1.0, f - .2, -2.4), .18, 'metal', 0xe8b52a, 8 if l == 2 else 4); wheel(X + s * 1.0, .5, -2.4, .5, .4)
    bx(X - 1.3, X + 1.3, -2, .0, -2.6, -2.2, 'metal', 0x5a6068) if l else None; bx(X - 1.1, X + 1.1, .7, 1.1, -2.7, -2.1, 'metal', 0xe8b52a)
    if l:
        for i in range(12 if l == 2 else 5): m = 12 if l == 2 else 5; t = (i + .5) / m; cb(X - 2.4, f * (1 - t) - .05, -.4 + 3.4 * 0 - t * 4.0 + .2, .9, .05, 4.0 / m + .04, 'metal', 0x9aa0a4)
        [rod((X - 2.4 + s * .45, f + .9, -.2), (X - 2.4 + s * .45, .9, -4.2), .025, 'metal', 0xe8b52a, 4) for s in (-1, 1)]; [rod((X - 2.4 + s * .45, f - .1, -.2), (X - 2.4 + s * .45, 0, -4.2), .05, 'metal', 0x7a8086, 4) for s in (-1, 1)]; bx(X - 2.9, X - 1.7, f - .1, f, -.4, 1.2, 'metal', 0x8a9096)
        ball(X + 1.0, f + 3.3, 3.2, .12, 'lamp', 0xffa030, 6, 3); cb(X - 1.0, f + .3, 3.42, 1.1, .5, .02, 'sign', 0x2f8f96)


@model('tower', reach=3)
def tower():
    """The control tower, 58 m to the cab roof, on a two-storey base."""
    l = lv(); n = {2: 24, 1: 12, 0: 8}[l]
    turn([(5.0, 7), (4.0, 10), (3.3, 26), (3.2, 40), (3.7, 45), (5.4, 49.5), (6.6, 51.6)], n, 'concrete', 0xe6e0d4, cap=''); turn([(6.9, 51.6), (7.3, 51.8), (7.3, 52.9), (6.9, 53.1)], n, 'metal', 0x2f8f96, cap='tb'); l and turn([(7.36, 52.2), (7.36, 52.45)], n, 'neon', 0x58e0ea, cap='')
    m = 12
    for i in range(m):
        a = (i + .5) / m * TAU; w0, w1 = 6.0 * math.tan(PI / m), 7.05 * math.tan(PI / m)
        with at(ry=a): qd((-w0, 53.1, 6.0), (w0, 53.1, 6.0), (w1, 56.9, 7.05), (-w1, 56.9, 7.05), 'room', 0x14202a, uv=(0, 0, 1, 1), seed=.8); l and rod((w0, 53.1, 6.0), (w1, 56.9, 7.05), .09, 'metal', 0xe8ebec, 4)
    turn([(7.0, 56.8), (8.2, 57.0), (8.2, 57.5), (7.0, 58.0), (3.6, 58.3), (3.4, 59.8), (3.0, 60.1)], n, 'metal', 0xeceae4)
    if l:
        k = 24 if l == 2 else 12; [rod((math.cos(a) * 7.15, 53.0, math.sin(a) * 7.15), (math.cos(a) * 7.15, 54.0, math.sin(a) * 7.15), .025, 'metal', 0xb8bec2, 4) for a in np.arange(k) * TAU / k]; pipe([(math.cos(a) * 7.15, 54.0, math.sin(a) * 7.15) for a in np.arange(k) * TAU / k], .03, 'metal', 0xb8bec2, 4, closed=True)
        for x, z, h, r in ((1, 0, 69, .1), (-1.6, .6, 65, .07), (.2, -1.7, 64, .06)): rod((x, 60, z), (x, h, z), r, 'metal', 0xc84a30 if h > 66 else 0xe8ebec, 5, r * .5)
        ball(1, 69.1, 0, .3, 'lamp', 0xff2a1a, 7, 4); ball(-2, 61.4, -1, 1.3, 'plaster', 0xf4f2ee, 12, 8); cyl(-2, -1, 60, 60.6, .7, 8, 'metal', GREYP)
        for j in range(9):  # slit windows up the stair
            y = 11 + j * 3.6; r = float(np.interp(y, [10, 26, 40, 45], [4.0, 3.3, 3.2, 3.7])); cb(0, y, r - .05, .7, 1.8, .2, 'glass', 0x1c2a34, 'kb'); l == 2 and [cb(s * .42, y - .1, r - .02, .1, 2.0, .3, 'concrete', 0xd2ccc0, 'k') for s in (-1, 1)]
    for y0, y1, w, d, c in ((0, 3.8, 30, 18, 0xddd6c8), (3.8, 7.4, 22, 14, 0xe6e0d4)):
        for q, (ww, z) in dict(f=(w, d), l=(d, w), r=(d, w), k=(w, d)).items():
            with at(ry=dict(f=0, r=PI / 2, l=-PI / 2, k=PI)[q]):
                with at(0, 0, z / 2): k = max(2, round(ww / 4)); facade(-ww / 2, ww / 2, y0, y1, row(k, -ww / 2, ww / 2, y=y0 + 1.0, w=2.6, h=1.7, k='case') if l else [], 'concrete', c)
        slab(-w / 2 - .4, w / 2 + .4, y1, y1 + .35, -d / 2 - .4, d / 2 + .4, 'concrete', 0xc8c2b4, .05)


def dome_roof(W, D, H, rise, n, col, over=.8, under=0x8a9096):
    P = [(math.cos(a) * (W / 2 + .4), H + math.sin(a) * rise) for a in np.linspace(PI, 0, n + 1)]
    for (a, b), (c, d) in zip(P, P[1:]): qd((a, b, over), (c, d, over), (c, d, -D - .3), (a, b, -D - .3), 'metal', col, uv='m'); qd((c, d - .2, over), (a, b - .2, over), (a, b - .2, -D), (c, d - .2, -D), 'metal', under)
    return P


@model('hangar', reach=3)
def hangar():
    """A maintenance hangar, 44 by 38 m: sheet walls, a barrel roof on trusses, tall sliding doors half open. Tint: the band over the door. The sign goes at y 12.2, z 1.05."""
    l = lv(); W, D, H = 44, 38, 11; n = {2: 14, 1: 8, 0: 4}[l]
    for q, w in (('l', D), ('r', D), ('k', W)):
        with side(q, W, D): folded(-w / 2, w / 2, 0, H, 0xd3d8da, step=.9); l and slab(-w / 2, w / 2, 0, .9, 0, .1, 'concrete', 0xb8b2a6, .02); l and q != 'k' and [pane(x - 2, x + 2, 7.4, 9.2, .09, (2, 1), hashy(x)) for x in (-12, -4, 4, 12)]
    P = dome_roof(W, D, H, 6.2, n, 0xdde1e2); face('metal', 0xd3d8da, [(-W / 2, H, -D)] + [(x, y, -D) for x, y in P[1:-1]] + [(W / 2, H, -D)], [tuple(range(n + 1))])
    # inside: back wall, floor, trusses, lamps, benches
    face('metal', 0x8a9298, [(-W / 2 + .1, 0, -D + .3), (W / 2 - .1, 0, -D + .3)] + [(x * .99, y - .25, -D + .3) for x, y in P[1:-1][::-1]] + [(-W / 2 + .1, H, -D + .3)], [tuple(range(n + 2))]); qd((-W / 2 + .06, 0, 0), (-W / 2 + .06, 0, -D), (-W / 2 + .06, H, -D), (-W / 2 + .06, H, 0), 'metal', 0x8a9298); qd((W / 2 - .06, 0, -D), (W / 2 - .06, 0, 0), (W / 2 - .06, H, 0), (W / 2 - .06, H, -D), 'metal', 0x8a9298); qd((-W / 2, .04, 0), (W / 2, .04, 0), (W / 2, .04, -D), (-W / 2, .04, -D), 'concrete', 0xb4b4ae, uv='m')
    if l:
        for z in (np.linspace(-1, -D + 2, 6) if l == 2 else (-1, -D / 2)):
            Q = [(x * .97, y - .35, z) for x, y in P]; [rod(a, b, .09, 'metal', 0xb8443a, 4) for a, b in zip(Q, Q[1:])]; rod((-W / 2, H - .4, z), (W / 2, H - .4, z), .1, 'metal', 0xb8443a, 4); l == 2 and [rod((Q[i][0], H - .4, z), Q[i], .06, 'metal', 0xb8443a, 4) for i in range(1, n)]; [cb(x, H + .2, z - 1.5, 2.2, .14, .6, 'lamp', 0xfff2dc) for x in (-14, -5, 5, 14)]
        for x in (-17, 17): slab(x - 2, x + 2, .8, .95, -D + 1, -D + 2.4, 'wood', 0x9a7a50, .02); cb(x, 0, -D + 1.6, 3.8, .8, 1.1, 'metal', 0xb03a30); cb(x * .6, 0, -D + 1.2, 1.2, 1.9, .8, 'metal', 0x2f5a7a)
        [cb(x, 0, -6, 1.0, 1.2, .7, 'metal', 0xc83a30) for x in (-19.5,)]; cb(19.4, 0, -9, 1.8, 2.4, 4, 'metal', 0xe8b52a)
    O = [(-W / 2 - .4, H)] + P[1:-1] + [(W / 2 + .4, H)]; face('paint', WHITE, [(x, y, .9) for x, y in O], [tuple(range(len(O)))[::-1]], tint=1); bx(-W / 2 - .4, W / 2 + .4, H - .5, H + .05, .3, 1.0, 'metal', 0x5a6068)
    l and signbox(-7.1, 7.1, 12.1, 14.9, 1.0, .1)
    for s in (-1, 1):  # door leaves, stacked to the sides
        for j, (a, z) in enumerate(((W / 2 - 6.4, .22), (W / 2 - 12, .55))):
            with at(s * (a + 3.1), 0, z): folded(-3.1, 3.1, .15, H - .5, [0xc3c9cc, 0xb4bbc0][j], step=.7); bx(-3.1, 3.1, .1, H - .5, -.16, -.02, 'metal', 0x9aa2a8, 'f'); l and (pane(-2.4, 2.4, 5.6, 7.0, .1, (3, 1), j * .3), [bx(-3.1, 3.1, y, y + .16, .06, .14, 'metal', 0x7a8288, 'k') for y in (.15, 5.3, 7.1, H - .7)])
        slab(s * W / 2 - .35, s * W / 2 + .35, 0, H, -.4, .4, 'metal', 0xe8b52a, .04); cb(s * (W / 2 - 1), 8.6, 1.15, .6, .3, .4, 'lamp', 0xffe6b8)
    if l == 2: vent(-12, 16.2, -14, 1.2, .5); vent(12, 16.2, -24, 1.2, .5); [downpipe(s * (W / 2 + .15), -.6, 0, H, 0xb8bec2, .09) for s in (-1, 1)]


@model('cargo', reach=2)
def cargo():
    """A freight shed, 42 by 26 m, with loading docks, canopy, trailers backed up to it, an office corner. Tint: the band. Sign at x -9, y 6.0, z .12."""
    l = lv(); W, D, H = 42, 26, 8.2
    for q, w in (('l', D), ('r', D), ('k', W)):
        with side(q, W, D): folded(-w / 2, w / 2, 0, H, 0xe2e0d8, step=.8)
    doors = [dict(x=-18 + i * 5.2, y=1.15, w=3.2, h=3.4, k='roll', dc=0xd8d8d2 if i % 3 else 0x6a7278) for i in range(6)]
    facade(-W / 2, 12, 0, H, doors, 'metal', 0xe2e0d8) if l else qd((-W / 2, 0, 0), (12, 0, 0), (12, H, 0), (-W / 2, H, 0), 'metal', 0xe2e0d8)
    slab(12, W / 2 + .3, 0, H + .5, -9, .6, 'plaster', 0xd8cdb8, .05); l and ([pane(13.2, 20, y, y + 1.9, .62, (3, 1), y) for y in (1.0, 4.6)], [bx(13 + i * 2.33 - .06, 13 + i * 2.33 + .06, y - .05, y + 1.95, .6, .72, 'metal', 0x5a6068, 'k') for i in range(4) for y in (1.0, 4.6)], slab(12.8, 20.4, 3.3, 3.5, .5, 2.2, 'concrete', 0xc8c2b4, .03))
    bx(-W / 2 - .06, 12, H - 1.5, H - .5, -D - .06, .08, 'paint', WHITE, 'tb', tint=1); bx(-W / 2 - .2, W / 2 + .2, H, H + .35, -D - .2, .2, 'metal', 0xb8bcc0); slab(-W / 2 + .5, 11.4, 0, 1.12, 0, 1.6, 'concrete', 0xaaa498, .04)
    if l:
        qd((-W / 2, 5.3, 2.8), (11.6, 5.3, 2.8), (11.6, 5.7, 0), (-W / 2, 5.7, 0), 'metal', 0xc8ccce, both=True); [rod((-W / 2 + .2 + i * 5.2, 5.3, 2.7), (-W / 2 + .2 + i * 5.2, 6.4, .05), .03, 'metal', 0x7a8086, 4) for i in range(7)]
        for i in range(6): x = -18 + i * 5.2; [cb(x + s * 1.8, .35, 1.65, .28, .7, .14, 'rubber', TYRE) for s in (-1, 1)]; cb(x, 4.95, .35, .5, .14, .4, 'lamp', 0xffe2a8); l == 2 and [bx(x + s * 1.72 - .06, x + s * 1.72 + .06, 1.15, 4.6, .02, .3, 'rubber', 0x2a2c30, 'k') for s in (-1, 1)]
        for i, c in ((0, 0xf0f0ec), (3, 0x2f6a8a), (4, 0xe8e4da)):  # trailers
            with at(-18 + i * 5.2, 0, 1.75): cb(0, 1.15, 6.1, 2.5, 2.8, 12.2, 'metal', c); cb(0, .85, 6.1, 1.2, .3, 12, 'metal', 0x3a3e44); [wheel(s * 1.0, .5, z, .5, .5) for s in (-1, 1) for z in (1.6, 2.8)]; [rod((s * .8, 0, 10), (s * .8, 1.0, 10), .07, 'metal', GREYP, 5) for s in (-1, 1)]; l == 2 and [bx(s * 1.26 - .015, s * 1.26 + .015, 1.25, 3.85, z - .03, z + .03, 'metal', shade(c, .9)) for s in (-1, 1) for z in np.arange(.6, 12, .9)]
        [ac(x, H + .3, z, 2.0, 1.3, 2.0) for x, z in ((-12, -8), (3, -15))]; [cb(-19 + i * 3.4, 0, 15.8 + (i % 2) * .4, 1.2, .9 + .5 * hashy(i), 1.0, 'wood', 0xb08a58) for i in range(3)]


def cabwork(col, w=2.3, h=2.0, z0=0, L=2.0, y=.55, tint=0, kind='paint'):
    """A lorry's cab, its nose at z0 + L."""
    x = w / 2; slope = .35 if L > 1.6 else .15
    loft([[(-x, y, z0), (-x, y + h, z0), (x, y + h, z0), (x, y, z0)], [(-x, y, z0 + L - slope), (-x, y + h, z0 + L - slope), (x, y + h, z0 + L - slope), (x, y, z0 + L - slope)]], kind, col, tint=tint, smooth=20); loft([[(-x, y, z0 + L - slope), (-x, y + h, z0 + L - slope), (x, y + h, z0 + L - slope), (x, y, z0 + L - slope)], [(-x, y, z0 + L), (-x, y + h * .46, z0 + L), (x, y + h * .46, z0 + L), (x, y, z0 + L)]], kind, col, tint=tint, smooth=20)
    a, b = y + h * .52, y + h * .92; za = z0 + L - slope * (a - y - h * .46) / (h * .54); zb = z0 + L - slope * (b - y - h * .46) / (h * .54); qd((-x * .88, a, za + .02), (x * .88, a, za + .02), (x * .88, b, zb + .02), (-x * .88, b, zb + .02), 'glass', 0x141c24)
    if lv():
        for s in (-1, 1): P = [(s * (x + .012), a, z0 + L - slope - .1), (s * (x + .012), a, z0 + .5), (s * (x + .012), b, z0 + .5), (s * (x + .012), b, z0 + L - slope - .2)]; qd(*(P if s > 0 else [P[1], P[0], P[3], P[2]]), 'glass', 0x141c24); cb(s * x * .78, y + .3, z0 + L + .01, .32, .2, .06, 'lamp', 0xfff2dc); lv() == 2 and (cb(s * (x + .18), a + .05, z0 + L - slope, .1, .45, .2, 'rubber', DARK), rod((s * x, a + .4, z0 + L - slope), (s * (x + .18), a + .4, z0 + L - slope), .02, 'metal', DARK, 3))
        cb(0, y + .1, z0 + L + .04, w, .24, .12, 'rubber', 0x2a2c30); cb(0, y + .42, z0 + L + .01, w * .5, .3, .04, 'metal', 0x2a2c30)


@model('fuel_truck', reach=.8)
def fuel_truck():
    """A refueller for the ramp: tank, hose reels, ladder."""
    l = lv(); cabwork(0xf0f0ec, z0=2.7, L=2.0); cb(0, .55, -.6, 1.0, .35, 8.6, 'metal', 0x2a2c30)
    with at(0, 1.95, -5.0, rx=PI / 2): turn([(.02, 0), (.9, .05), (1.12, .25), (1.12, 7.2), (.9, 7.4), (.02, 7.45)], 18 if l == 2 else 8, 'paint', 0xf4f4f0, sq=(1, .92))
    for s in (-1, 1): bx(s * 1.0, s * 1.16, .75, 1.3, -4.6, 2.2, 'paint', 0xd8702a); [wheel(s * .95, .5, z, .5, .36) for z in (3.9, -2.2, -3.4)]; l and bx(s * 1.125, s * 1.14, 1.9, 2.1, -4.4, 1.9, 'paint', 0xd8702a)
    if l: cb(0, 3.0, -1.4, .5, .12, 6, 'metal', 0x9aa0a4); ball(0, 2.68, 3.6, .12, 'lamp', 0xffa030, 6, 3); [rod((-.3 + .6 * i, 1.0, -5.1), (-.3 + .6 * i, 3.0, -5.05), .03, 'metal', 0x9aa0a4, 4) for i in (0, 1)]; [rod((1.0, 1.0, z), (1.24, 1.0, z), .32, 'rubber', DARK, 12, cap=True) for z in (.6, 1.5)]


@model('bag_train', reach=.6)
def bag_train():
    """A tug with three carts of cases, 13 m, the tug at the front."""
    l = lv(); cb(0, .35, .4, 1.4, .55, 2.6, 'paint', 0xe8b52a); cb(0, .9, 1.0, 1.36, .35, 1.2, 'paint', 0xe8b52a); cb(0, .9, -.1, 1.2, .1, .5, 'rubber', DARK); cb(0, 1.0, -.4, 1.2, .5, .12, 'rubber', DARK); [wheel(s * .62, .32, z, .32, .24) for s in (-1, 1) for z in (-.5, 1.2)]; l and (ball(0, 1.32, 1.4, .08, 'lamp', 0xffa030, 5, 3), rod((0, 1.2, .5), (0, 1.45, .2), .14, 'rubber', DARK, 8))
    for i in range(3):
        z = -2.6 - i * 3.3; bx(-.8, .8, .42, .54, z - 1.35, z + 1.35, 'metal', 0x5a6068); [wheel(s * .62, .22, z + q, .22, .16) for s in (-1, 1) for q in (-.9, .9)]; rod((0, .4, z + 1.35), (0, .4, z + 2.0), .04, 'metal', 0x5a6068, 4); bx(-.86, .86, 1.86, 1.94, z - 1.4, z + 1.4, 'metal', 0x3f8f96); [rod((s * .78, .5, z + q), (s * .78, 1.9, z + q), .03, 'metal', 0x9aa0a4, 4) for s in (-1, 1) for q in (-1.3, 1.3)]
        if l:
            for j in range(12 if l == 2 else 6): x, y, q = (j % 2 - .5) * .72, .55 + (j // 6) * .42, z - .85 + (j // 2 % 3) * .8; c = [0x8a3038, 0x2f4a78, 0x3a3c42, 0x9a7448, 0x3f7058, 0x6a4a78][int(hashy(i, j) * 6)]; slab(x - .31, x + .31, y, y + .3 + .1 * hashy(j, i), q - .36, q + .34, 'fabric', c, .05); l == 2 and cb(x, y + .34, q, .2, .05, .04, 'rubber', DARK)


@model('stairs_truck', reach=.8)
def stairs_truck():
    """Air stairs on a lorry, the head at 3.2 m over the front."""
    l = lv(); cabwork(0xf0f0ec, z0=-.9, L=1.8, h=1.7); cb(0, .5, -2.2, 1.1, .3, 6.6, 'metal', 0x2a2c30); [wheel(s * .9, .45, z, .45, .32) for s in (-1, 1) for z in (.1, -4.1)]; n = {2: 16, 1: 6, 0: 1}[l]
    for i in range(n): t = (i + .5) / n; cb(0, .7 + t * 2.4, -5.6 + t * 6.2, 1.5, .06, 6.2 / n + .05, 'metal', 0xb8bec2)
    bx(-.85, .85, 3.05, 3.2, .5, 2.4, 'metal', 0x9aa0a4)
    for s in (-1, 1): qd(*[(s * .8, a, b) for a, b in (((.55, -5.6), (3.0, .6), (3.35, .6), (.9, -5.6)) if s < 0 else ((3.0, .6), (.55, -5.6), (.9, -5.6), (3.35, .6)))], 'paint', 0x2f8f96, both=True); rod((s * .8, 1.7, -5.6), (s * .8, 4.1, .6), .03, 'metal', 0xe8ebec, 4); rod((s * .8, 4.1, .6), (s * .8, 4.1, 2.4), .03, 'metal', 0xe8ebec, 4); l and [rod((s * .8, .8 + t * 2.4, -5.6 + t * 6.2), (s * .8, 1.7 + t * 2.4, -5.6 + t * 6.2), .02, 'metal', 0xe8ebec, 3) for t in np.linspace(0, 1, 7)]
    [rod((s * .6, .8, z), (s * .6, y, z), .06, 'metal', 0x7a8086, 5) for s in (-1, 1) for z, y in ((.7, 3.0), (-1.6, 2.2))]


@model('apron_bus', reach=1)
def apron_bus():
    """A low wide bus for the ramp and the car hire. Tint: its side."""
    l = lv(); slab(-1.35, 1.35, .32, 1.15, -5.4, 5.4, 'paint', WHITE, .08, tint=1); slab(-1.33, 1.33, 1.15, 2.85, -5.36, 5.3, 'glass', 0x18222a, .1); slab(-1.35, 1.35, 2.8, 3.1, -5.4, 5.4, 'paint', 0xf4f4f0, .1); [wheel(s * 1.18, .46, z, .46, .3) for s in (-1, 1) for z in (-3.4, 3.4)]
    if l: [bx(s * 1.34 - .02, s * 1.34 + .02, 1.1, 2.85, z - .06, z + .06, 'paint', 0xf4f4f0) for s in (-1, 1) for z in (-4.2, -2.4, -.7, .7, 2.4, 4.2)]; [cb(s * 1.0, .55, 5.42, .3, .2, .05, 'lamp', 0xfff2dc) for s in (-1, 1)]; [cb(s * 1.0, .6, -5.42, .3, .2, .05, 'lamp', 0xff3a28) for s in (-1, 1)]; cb(0, 2.45, 5.33, 1.6, .28, .04, 'lamp', 0xffb040); cb(0, 3.1, -1.5, 1.6, .28, 2.4, 'metal', 0xd8dad8)


@model('pushback', reach=.6)
def pushback():
    """A low tug with a tow bar."""
    slab(-1.3, 1.3, .3, 1.15, -2.6, 2.6, 'paint', 0xe8e4da, .1); slab(-1.31, 1.31, .55, .75, -2.62, 2.62, 'paint', 0xd8702a, .02); cb(.45, 1.15, 1.2, 1.4, .9, 1.4, 'glass', 0x18222a); cb(.45, 2.02, 1.2, 1.5, .1, 1.5, 'paint', 0xe8e4da); [wheel(s * 1.12, .5, z, .5, .4) for s in (-1, 1) for z in (-1.6, 1.6)]; rod((0, .45, 2.6), (0, .4, 6.2), .07, 'metal', 0xd8702a, 5); ball(.45, 2.2, 1.2, .1, 'lamp', 0xffa030, 6, 3)


@model('container')
def container():
    """A 6 m shipping container. Tint: its colour."""
    for q, w in (('f', 6.06), ('k', 6.06), ('l', 2.44), ('r', 2.44)):
        with at(ry=dict(f=0, k=PI, l=-PI / 2, r=PI / 2)[q]):
            with at(0, 0, (2.44 if w > 3 else 6.06) / 2 - .06): folded(-w / 2, w / 2, .12, 2.5, WHITE, step=.3, d=.05, tint=1, kind='paint')
    qd((-3.03, 2.55, 1.22), (3.03, 2.55, 1.22), (3.03, 2.55, -1.22), (-3.03, 2.55, -1.22), 'paint', WHITE, tint=1)
    for z in (-1.19, 1.19): [bx(-3.03, 3.03, y, y + .13, z - .05, z + .05, 'paint', 0xe0e0e0, tint=1) for y in (0, 2.45)]; [bx(x - .06, x + .06, 0, 2.58, z - .05, z + .05, 'paint', 0xe0e0e0, tint=1) for x in (-2.98, 2.98)]
    lv() == 2 and [rod((3.06, .2, z), (3.06, 2.4, z), .02, 'metal', 0xc8ccd0, 4) for z in (-.8, -.3, .3, .8)]


@model('tank_farm', reach=2)
def tank_farm():
    """Three fuel tanks behind a low wall, stairs winding round them. 42 m wide."""
    l = lv()
    for x, z, r in ((-13, -8, 6.5), (2, -8, 6.5), (15, -7, 4.6)):
        n = {2: 32, 1: 16, 0: 8}[l]; turn([(r, 0), (r, 8.5), (r * .5, 9.2), (.05, 9.5)], n, 'metal', 0xf0eee6, x, z); l and turn([(r + .05, 6.4), (r + .05, 7.3)], n, 'paint', 0xd8702a, x, z, cap=''); l and [turn([(r + .03, y), (r + .03, y + .08)], n, 'metal', 0xc8c6be, x, z, cap='') for y in (2.8, 5.6)]
        if l == 2:
            K = [(x + math.cos(a) * (r + .5), .3 + t * 8.2, z + math.sin(a) * (r + .5)) for t in np.linspace(0, 1, 24) for a in [.4 + t * 2.4]]; [cb(p[0], p[1], p[2], .8, .05, .5, 'metal', 0x9aa0a4) for p in K]; pipe([(p[0], p[1] + 1, p[2]) for p in K], .03, 'metal', 0xe8b52a, 4); pipe([(x + math.cos(a) * (r - .1), 9.4, z + math.sin(a) * (r - .1)) for a in np.linspace(0, TAU, 25)[:-1]], .025, 'metal', 0xe8b52a, 4, closed=True)
    slab(-21, 21, 0, 1.0, .4, .7, 'concrete', 0xb8b0a4, .04); l and ([rod((-20, .6 + i * .45, -.4), (20, .6 + i * .45, -.4), .15, 'metal', c, 8 if l == 2 else 4) for i, c in enumerate((0xb8bec2, 0xd8702a))], [cb(x, 0, -.4, .3, .9, .4, 'concrete', 0xa8a296) for x in range(-18, 20, 6)], [(rod((x, 1.05, -.4), (x, 1.6, -.4), .05, 'metal', GREYP, 5), pipe([(x + math.cos(a) * .3, 1.6, -.4 + math.sin(a) * .3) for a in np.linspace(0, TAU, 11)[:-1]], .03, 'metal', 0xc83a30, 4, closed=True)) for x in (-9, 5)])


@model('windsock')
def windsock():
    rod((0, 0, 0), (0, 6.6, 0), .08, 'metal', 0xf0f0ec, 7, .05); n = 12 if lv() == 2 else 6; pipe([(math.cos(a) * .45, 6.35 + math.sin(a) * .45, .3) for a in np.linspace(0, TAU, n + 1)[:-1]], .025, 'metal', 0x5a6068, 4, closed=True); rod((0, 6.35, 0), (0, 6.35, .3), .03, 'metal', 0x5a6068, 4)
    R = [[(math.cos(a) * r, 6.35 - i * i * .035 + math.sin(a) * r, .3 + i * .72) for a in np.linspace(0, TAU, n + 1)[:-1]] for i, r in enumerate((.45, .41, .36, .31, .26, .2))]
    for i in range(5): loft(R[i:i + 2], 'fabric', 0xe86a2a if i % 2 == 0 else 0xf4f2ec, caps=False); loft([q[::-1] for q in R[i:i + 2]], 'fabric', 0xc85a24 if i % 2 == 0 else 0xd8d4cc, caps=False)
    slab(-.5, .5, 0, .12, -.5, .5, 'concrete', 0xb8b2a6, .02)


def frame(h):
    for s in (-1, 1): rod((s * 1.5, -.3, 0), (s * .9, h, 0), .08, 'metal', 0xd8702a, 6 if lv() == 2 else 3)
    k = max(1, round(h / 2)); [rod((-1.5 + .6 * i / k, h * i / k, 0), (1.5 - .6 * (i + 1) / k, h * (i + 1) / k, 0), .04, 'metal', 0xf0f0ec, 4) for i in range(k)] if lv() else None; bx(-4.2, 4.2, h, h + .14, -.08, .08, 'metal', 0xd8702a); [(rod((-3.75 + i * 1.25, h + .14, 0), (-3.75 + i * 1.25, h + .3, 0), .05, 'metal', DARK, 5), ball(-3.75 + i * 1.25, h + .38, 0, .13, 'lamp', 0xfff4dc, 7 if lv() == 2 else 4, 4)) for i in range(7)] if lv() else None
@model('approach_low')
def approach_low():
    """A bar of approach lamps on a frame, 6.3 m up."""
    frame(6)
@model('approach_high')
def approach_high(): frame(10)


@model('field_light')
def field_light():
    """An edge light on its stake: blue by the taxiways, white by the runway (tint)."""
    cyl(0, 0, 0, .06, .14, 7, 'metal', 0xe8b52a); cyl(0, 0, .06, .3, .035, 5, 'metal', 0xe8b52a); ball(0, .38, 0, .085, 'lamp', WHITE, 7 if lv() == 2 else 4, 4, tint=1)


@model('field_sign')
def field_sign():
    """Two airfield signs in a row: which taxiway, which runway."""
    for x, w, c, d, s in ((-1.1, 1.3, 0x1a1c1e, 0xf0c02a, 'B4'), (.75, 2.2, 0xc02a24, 0xf4f4f0, '9 - 27')): slab(x - w / 2, x + w / 2, .3, 1.25, -.14, .14, 'metal', 0x2a2c30, .03); [cb(x + q * w * .35, 0, 0, .06, .3, .06, 'metal', 0xe8b52a) for q in (-1, 1)]; [(qd(*[(x + z * a * w * .47, b, z * .145) for a, b in ((-1, .36), (1, .36), (1, 1.19), (-1, 1.19))], 'lamp', c), lv() and words(s, .62, 'lamp', d, x, .5, .15, .01, 0 if z > 0 else PI, 1) if z > 0 else None) for z in (1, -1)]


@model('papi')
def papi():
    """The four boxes beside the runway that show red and white."""
    for i in range(4): x = i * 3; slab(x - .45, x + .45, .25, .75, -.5, .5, 'metal', 0xe07838, .05); [cb(x + s * .35, 0, 0, .06, .3, .06, 'metal', GREYP) for s in (-1, 1)]; qd((x - .35, .35, .505), (x + .35, .35, .505), (x + .35, .65, .505), (x - .35, .65, .505), 'lamp', 0xffffff if i < 2 else 0xff3020)


@model('flood_mast')
def flood_mast():
    """A 22 m mast with a ring of floodlights for the ramp."""
    rod((0, 0, 0), (0, 22.4, 0), .34, 'metal', 0xc3c8cc, 12 if lv() == 2 else 5, .17); n = 8; cyl(0, 0, 0, .5, .8, 10 if lv() else 5, 'concrete', 0xb8b2a6); cyl(0, 0, 22, 22.25, 1.5, 12 if lv() else 6, 'metal', 0x8a9096, cap='tb')
    for i in range(n if lv() else 4):
        with at(ry=i * TAU / (n if lv() else 4)):
            with at(0, 22.3, 1.75, rx=.5): cb(0, -.35, 0, .8, .7, .3, 'metal', 0x5a6068, 'f'); qd((-.36, -.31, .152), (.36, -.31, .152), (.36, .31, .152), (-.36, .31, .152), 'lamp', 0xfff4dc)


# ---------------------------------------------------------------- outside the fence

@model('hotel_tall', reach=2.5)
def hotel_tall():
    """The airport hotel: two slabs of balconies on a glazed lobby with a porte-cochere. 40 m wide. The name goes at x -9, y 43.0, z .3, 18 x 3.4."""
    l = lv(); h = 3.3
    for x, w, n, z, F, c, e in ((-9, 20, 5, 0, 11, 0xeddccb, 0xd8947c), (10, 18, 4, -3, 8, 0xdfe6e2, 0x6aa8a4)):
        H = 5 + F * h; p = (w - .8) / n
        with at(x, 0, z):
            for q, ww in (('k', w), ('l', 14), ('r', 14)):
                with side(q, w, 14):
                    if l:
                        qd((-ww / 2, 5, 0), (ww / 2, 5, 0), (ww / 2, H, 0), (-ww / 2, H, 0), 'plaster', c); k = 3 if ww < 15 else n
                        for j in range(F):
                            for i in range(k): X = -ww / 2 + 1 + (i + .5) * (ww - 2) / k; y = 5.9 + j * h; pane(X - .8, X + .8, y, y + 1.6, .015, (1, 1), hashy(i, j)); l == 2 and (bx(X - .95, X + .95, y - .14, y, 0, .12, 'concrete', 0xf0ece2, 'k'), bx(X - .03, X + .03, y, y + 1.6, .01, .06, 'metal', 0xe8ebec, 'ktb'))
                    else: qd((-ww / 2, 5, 0), (ww / 2, 5, 0), (ww / 2, H, 0), (-ww / 2, H, 0), 'plaster', c)
                    qd((-ww / 2, 0, 0), (ww / 2, 0, 0), (ww / 2, 5, 0), (-ww / 2, 5, 0), 'plaster', shade(c, .92))
            for j in range(F):
                y = 5 + j * h; pane(-w / 2 + .4, w / 2 - .4, y + .1, y + 2.9, -.3, (n, 1), hashy(j, x)); bx(-w / 2, w / 2, y + 2.9, y + h, -.4, 0, 'plaster', c, 'kt') if l else None
                slab(-w / 2 - .1, w / 2 + .1, y - .12, y + .08, -.3, 1.5, 'concrete', 0xf0ece2, .03); bx(-w / 2 - .1, w / 2 + .1, y + .08, y + .5, 1.4, 1.5, 'plaster', e); l and (bx(-w / 2 - .1, w / 2 + .1, y + .55, y + 1.05, 1.43, 1.46, 'glass', 0x5a7480), bx(-w / 2 - .1, w / 2 + .1, y + 1.05, y + 1.1, 1.4, 1.5, 'metal', 0xe8ebec))
                if l: [bx(-w / 2 + .4 + i * p - .1, -w / 2 + .4 + i * p + .1, y + .08, y + 2.95, -.3, 1.4, 'plaster', c, 'kb') for i in range(n + 1)]
                if l == 2:
                    for i in range(n): X = -w / 2 + .4 + (i + .5) * p; [bx(X + q * p * .25 - .04, X + q * p * .25 + .04, y + .1, y + 2.9, -.3, -.2, 'metal', 0xe8ebec, 'k') for q in (-1, 0, 1)]; hashy(i, j, x) < .55 and (cb(X - .5, y + .08, .6, .5, .42, .5, 'fabric', [0xe8e0d0, 0xd86a4a, 0x3f8f96][i % 3]), cb(X - .5, y + .5, .4, .5, .45, .1, 'fabric', [0xe8e0d0, 0xd86a4a, 0x3f8f96][i % 3])); hashy(j, i, x) < .18 and slab(X + .3, X + .9, y + .3, y + 1.14, 1.5, 1.54, 'fabric', [0xe85a7a, 0xf0c03a, 0x4a9ac0][j % 3], .01)
            parapet(-w / 2, w / 2, -14, 0, H, .9, .3, 'plaster', c); bx(-w / 2, w / 2, H, H + .9, -.4, 0, 'plaster', c, 'kb'); slab(-3, 3, H + .2, H + 3.2, -10, -5, 'plaster', shade(c, .95), .05)
            if x < 0: l and [bx(-8 + i * 4 - .08, -8 + i * 4 + .08, H, H + 4.6, -.08, .08, 'metal', 0x4a4e52) for i in range(5)]; l and [bx(-9, 9, H + y, H + y + .1, -.05, .05, 'metal', 0x4a4e52) for y in (1.6, 4.4)]
    pane(-18, 18, .2, 4.4, 1.2, (9, 1), .6); l and [bx(x - .07, x + .07, 0, 4.4, 1.15, 1.35, 'metal', 0xe8ebec, 'k') for x in np.linspace(-18, 18, 19)]; bx(-18.3, 18.3, 4.4, 5, -1, 1.5, 'concrete', 0xf0ece2); qd((-18, 0, 1.2), (-18, 0, 0), (-18, 4.4, 0), (-18, 4.4, 1.2), 'plaster', 0xe8dccc)
    slab(-9, 9, 4.5, 5.1, 1.2, 11.5, 'concrete', 0xf4f0e6, .08); [turn([(.5, 0), (.36, .5), (.3, 4.5)], 14 if l == 2 else 6, 'stone', 0xd8cdb8, x, z) for x in (-8, 8) for z in (4, 10.4)]; l and ([cb(x, 4.44, z, .5, .06, .5, 'lamp', 0xffe8c0) for x in (-5, 0, 5) for z in (4, 8)], bx(-9.05, 9.05, 4.62, 4.72, 11.5, 11.56, 'neon', 0xff7ab8))
    if l == 2: [pot(x, 2.4, 0, .5, .8, tall=1.4) for x in (-6, -3, 3, 6)]


@model('motel', reach=1.8)
def motel():
    """A two-storey motel in an L round a pool: outside galleries, a door and a cooler to every room, a tall sign (blade picture at x -15, y 1.2, z 11.3; name at y 6.35, z 11.29, 9 x 1.7)."""
    l = lv(); C, T = 0xf0e2cc, 0x3f9a96
    def wing_(L, k):
        for j in (0, 1):
            y = j * 3.0; it = []
            for i in range(k): x = -L / 2 + (i + .5) * L / k; it += [dict(x=x - 1.1, y=y, w=.95, h=2.15, k='door', dc=[T, 0xd8705a, 0xe0a840][i % 3]), dict(x=x + .7, y=y + .85, w=1.7, h=1.25, k='slide', n=(2, 1), light=hashy(i, j))]
            facade(-L / 2, L / 2, y, y + 3.0, it, 'plaster', C) if l else qd((-L / 2, y, 0), (L / 2, y, 0), (L / 2, y + 3, 0), (-L / 2, y + 3, 0), 'plaster', C)
            if l: [cb(-L / 2 + (i + .5) * L / k + .7, y + .3, .12, .8, .45, .3, 'metal', 0xc8c4b8) for i in range(k)]; [cb(-L / 2 + (i + .5) * L / k - 1.1, y + 2.35, .1, .25, .25, .15, 'lamp', 0xffd8a0) for i in range(k)]
        for q, w in (('l', 8), ('r', 8), ('k', L)):
            with side(q, L, 8): facade(-w / 2, w / 2, 0, 6.0, row(max(1, int(w // 5)), -w / 2, w / 2, y=1.3, w=1.0, h=.8, k='jal') + row(max(1, int(w // 5)), -w / 2, w / 2, y=4.3, w=1.0, h=.8, k='jal') if l else [], 'plaster', shade(C, .95))
        slab(-L / 2, L / 2, 2.85, 3.02, 0, 1.6, 'concrete', 0xe8e2d4, .03); slab(-L / 2 - .5, L / 2 + .5, 6.0, 6.25, -8.4, 2.2, 'concrete', 0xf4f0e6, .04); bx(-L / 2 - .5, L / 2 + .5, 5.85, 6.0, 2.1, 2.2, 'paint', T); railing((-L / 2, 3.02, 1.5), (L / 2, 3.02, 1.5), 1.0, T, .28, 'metal', thin=.014); [rod((x, 0, 1.5), (x, 6.0, 1.5), .06, 'metal', 0xf4f0e6, 6 if l == 2 else 3) for x in np.linspace(-L / 2 + .2, L / 2 - .2, k + 1)]
    wing_(34, 8)
    with at(20, 0, 8, ry=-PI / 2): wing_(20, 4)
    if l: # stair, pool, chairs
        for i in range(12 if l == 2 else 5): m = 12 if l == 2 else 5; slab(-19.0 + 0 * i, -17.2, 2.9 * (i + .5) / m, 2.9 * (i + 1) / m, 5.4 - 4 * (i + 1) / m, 5.4 - 4 * i / m, 'concrete', 0xd8d2c4, .01)
        [rod((x, .95, 5.4), (x, 3.9, 1.4), .03, 'metal', T, 4) for x in (-19, -17.2)]
        slab(-3, 11, .0, .14, 5, 13, 'concrete', 0xe8dfcc, .03); O = [(4 + math.cos(a) * (4.6 + .9 * math.cos(a * 2)), 9 + math.sin(a) * 2.6) for a in np.linspace(0, TAU, 25 if l == 2 else 11)[:-1]]; face('pool', 0x4fc0d0, [(x, .15, z) for x, z in O], [tuple(range(len(O)))[::-1]]); pipe([(x, .15, z) for x, z in O], .11, 'stone', 0xf4f0e6, 5, closed=True)
        for i, (x, z) in enumerate(((-2, 7), (-2, 9), (-2, 11), (10, 7), (10, 10))): cb(x, .35, z, 1.7, .08, .6, 'fabric', [0xe8705a, 0xf4f0e6, 0x3f9a96][i % 3]); [cb(x + q, .14, z, .05, .22, .5, 'metal', 0xe8ebec) for q in (-.7, .7)]
        for x, c in ((-1, 0xe8705a), (9, 0xf0c03a)): rod((x, .14, 12.2), (x, 2.4, 12.2), .03, 'metal', 0xe8ebec, 5); turn([(1.35, 2.05), (.7, 2.35), (.03, 2.5)], 12 if l == 2 else 6, 'fabric', c, x, 12.2, cap='b')
        for q in (-1.2, 1.2): slab(-15 + q - .16, -15 + q + .16, 0, 9, 10.85, 11.15, 'paint', T, .02)
        slab(-19.7, -10.3, 6.2, 8.2, 10.75, 11.25, 'metal', 0x2a2430, .04); slab(-16.0, -14.0, 1.1, 5.9, 10.9, 11.26, 'metal', 0x2a2430, .03); [ball(-18 + i, 8.6 + math.sin(i / 6 * PI) * 1.3, 11, .2, 'neon', [0xffd23a, 0xff6a6a][i % 2], 6, 4) for i in range(7)]


@model('hire', reach=1.4)
def hire():
    """The car-hire office: a glass box under a wide flat canopy, and its sign on two posts (picture at x 4, y 5.6, z .1, 9 x 1.7, both sides)."""
    l = lv(); [rod((4 + s * 3.4, 0, -.2), (4 + s * 3.4, 7.6, -.2), .17, 'metal', 0xe8e2da, 10 if l == 2 else 5) for s in (-1, 1)]; slab(-.7, 8.7, 5.4, 7.6, -.42, .02, 'metal', 0x2a2d34, .05)
    with at(-10.5, 0, -1.6):
        facade(-4.5, 4.5, 0, 3.3, [dict(x=-2.2, y=.25, w=3.8, h=2.6, k='shop', n=(3, 1)), dict(x=2.6, y=0, w=1.8, h=2.5, k='glassdoor')] if l else [], 'plaster', 0xeee6d8)
        for q, w in (('l', 7), ('r', 7), ('k', 9)):
            with side(q, 9, 7): facade(-w / 2, w / 2, 0, 3.3, [dict(x=0, y=.8, w=w * .5, h=1.7, k='shop', n=(2, 1))] if l and q != 'k' else [], 'plaster', 0xeee6d8)
        slab(-5.4, 5.4, 3.3, 3.75, -7.8, 2.6, 'concrete', 0xf4f0e8, .05); bx(-5.42, 5.42, 3.42, 3.62, 2.6, 2.64, 'neon', 0xff5a7a); l and [rod((x, 0, 2.2), (x, 3.3, 2.2), .07, 'metal', 0xe8ebec, 8) for x in (-5, 5)]; l == 2 and (ac(-1, 3.75, -4), pot(4, .6, 0, .3, .5), pot(-4.8, .6, 0, .3, .5))


@model('car_park', reach=2.4)
def car_park():
    """Four decks of parking, 56 by 32 m, planted edges, a stair tower."""
    l = lv(); W, D = 56, 32
    for j in range(5):
        y = j * 3.1; j and slab(-W / 2, W / 2, y - .3, y, -D, 0, 'concrete', 0xb8b2a6, .03)
        if j: bx(-W / 2, W / 2, y - .35, y + .85, -.02, .18, 'concrete', [0xd8947c, 0xe8dcc4][j % 2]); bx(-W / 2, W / 2, y - .35, y + .85, -D - .18, -D, 'concrete', 0xd2ccbe); [bx(s * W / 2 - .1, s * W / 2 + .1, y - .35, y + .85, -D, 0, 'concrete', 0xd2ccbe) for s in (-1, 1)]
        if j < 4 and l: [bx(x - .3, x + .3, y, y + 2.8, z - .3, z + .3, 'concrete', 0xc2bcb0, 'tb') for x in np.linspace(-W / 2 + .5, W / 2 - .5, 8) for z in (-.6, -D / 2, -D + .6)]; [cb(x, y + 2.68, -5, 1.4, .08, .25, 'lamp', 0xf0f4f0, 't') for x in np.linspace(-22, 22, 6)]
        if l and j < 5:
            for i in range(9): x = -22 + i * 5.4; hashy(i, j) < .7 and (slab(x - .92, x + .92, y + .35, y + .95, -6.0, -1.6, 'paint', [0xb8bcc0, 0x7a2a28, 0x2a3c58, 0xe8e6e0, 0x2a2c30, 0x4a6a5a][int(hashy(i, j, 2) * 6)], 0), slab(-.72 + x, .72 + x, y + .95, y + 1.45, -5.0, -2.6, 'glass', 0x18222a, 0), [cb(x + s * .82, y, z, .2, .62, .62, 'rubber', TYRE) for s in (-1, 1) for z in (-5.2, -2.4)] if l == 2 else None)
        if l == 2 and j in (1, 2, 3): [greens(x, y + .85, .1, 5, .3, bloom=0xe85a9a if x % 2 else None) for x in (-20, -7, 7, 20)]
    for q in (0,): slab(-W / 2 - 3.6, -W / 2 + .2, 0, 17.4, -9, -2, 'plaster', 0xd8947c, .05); l and [pane(-W / 2 - 2.8, -W / 2 - .8, 1.2 + j * 3.1, 3.4 + j * 3.1, -1.96, (1, 1), j * .2) for j in range(5)]
    qd((-W / 2, .02, 0), (W / 2, .02, 0), (W / 2, .02, -D), (-W / 2, .02, -D), 'asphalt', 0x5a5a5c)


@model('entry_sign', reach=1.2)
def entry_sign():
    """The wall at the airport's gate: stone, water, letters. Picture 17.6 x 3.3 at y 1.3, z .02."""
    slab(-13, 13, 0, 1.1, -1.4, .3, 'stone', 0xd8cdb8, .06); slab(-12, 12, 1.1, 5.0, -1.0, -.02, 'stone', 0x2a4c6a, .06); slab(-12.6, -11.4, 1.1, 5.8, -1.2, .2, 'stone', 0xe0d6c4, .05); slab(11.4, 12.6, 1.1, 5.8, -1.2, .2, 'stone', 0xe0d6c4, .05); bx(-11.4, 11.4, 5.0, 5.08, -.12, .0, 'neon', 0x58e0ea); bx(-13, 13, 1.02, 1.08, .3, .34, 'neon', 0xff7ab8)
    lv() == 2 and [greens(x, 0, .8, 5.6, .55, bloom=0xe85a9a if i % 2 else 0xf0c03a) for i, x in enumerate((-9, -3, 3, 9))]


@model('gantry', reach=1)
def gantry():
    """A big blue road sign on two posts: picture 7.6 x 3.5 at y 3.1, z .06."""
    [rod((s * 3, 0, -.1), (s * 3, 6.7, -.1), .11, 'metal', 0x9aa0a4, 8 if lv() == 2 else 4) for s in (-1, 1)]; slab(-3.85, 3.85, 3.05, 6.65, -.04, .04, 'metal', 0x9aa0a4, .02); lv() and [bx(-3.85, 3.85, y, y + .1, -.14, -.04, 'metal', 0x7a8086) for y in (3.8, 5.8)]
