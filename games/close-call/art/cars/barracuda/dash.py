"""The Barracuda 8's dashboard and steering wheel, laid out like a 1970 E-body with the Rallye instruments.

A black grained pad from door to door. The driver sits before a deep hooded box whose opening has slanting corners; in it lies a walnut
panel with bright edges, its ends curving towards him: four switches in bright cups, then four equal round tunnels in a row (speedometer,
rev counter, fuel / oil / temperature / amps in one, clock) that sit a little to the right of the column. Below the wood, set back, the
heater's levers and the radio. The passenger has one big smooth bulge over the lids of ashtray, lighter and glovebox. The wheel has a thin
walnut rim on three spokes padded in black. Tools: art/kit/dash.py. The live faces and pointers: js/dials/barracuda.js.
"""
import math
import numpy as np
from mathutils import Vector, Matrix, geometry
from carkit import *
import carspec as S
from kit import dash as K
from kit.dash import q, on, at, board, rect, disc

WX, WY, WZ = S.WHEEL
PAD, STRIP, BLACK, DEEP_ = 0x3d3c3b, 0x343231, 0x242222, 0x121112      # grained vinyl, plastics set back, knobs, the dark of a hole
BRIGHT, SATIN, CHROME, IVORY = 0xc9c5bd, 0x8e857c, 0xcfd2d6, 0xe6e2d6
WALNUT, WALNUT_DARK = 0x6e482f, 0x3b2519

# ---- the instruments. C: the plane of the wood; u to the driver's right of the steering column, v up
LEAN = .32
C = board((WX, .9620, .2050), 0, LEAN)
PITCH, OFF, RING, FACE, DEEP = .0920, .0200, .0425, .0382, .0240      # from tunnel to tunnel, how far the row sits to the right, their radius, the faces' radius, how deep they lie
ROW = [OFF + (i - 1.5) * PITCH for i in range(4)]
HALF, U0, U1 = .0470, -.2580, .2120                                    # half the height of the wood; between U0 and U1 it is flat
RADIO = (.1560, -.0835, .1500, .0440)                                  # middle, width and height
RIM = K.Rim(.190, .0112, 2.0, 0, grip=.10, thumb=0)
SCALE = (RADIO[0] + .0345, RADIO[1] + .0075, .0690, .0126)             # the radio's window

GAME = dict(
    dials=K.glass(at(C, OFF, 0, -DEEP), 3 * PITCH + .080, .080),
    screens=[K.glass(at(C, SCALE[0], SCALE[1], .0032), SCALE[2], SCALE[3], show='radio')],
    lamps=[tuple(round(v, 4) for v in on(C, [(ROW[i] + PITCH / 2, .0315, -.0016)])[0]) for i in range(3)], lean=LEAN,
    rim=RIM.game(), light=2.7)

FOOT = [0, .181, .363, .508, .617, .675, .726]                         # the foot of the windscreen, from the body's own glass
FOOT_Z, FOOT_Y = pchip(FOOT, [.597, .589, .561, .521, .485, .465, .445]), pchip(FOOT, [.923, .921, .919, .919, .916, .915, .914])


# ------------------------------------------------------------------------------------------------ walnut

def _noise(x, y, seed=1):
    """Smooth random numbers 0..1 over a plane."""
    h = lambda i, j: np.modf(np.abs(np.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453))[0]
    i, j = np.floor(x), np.floor(y); a, b = x - i, y - j; a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b)
    return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b


def grain(s, v, seed=1):
    """Colours of walnut veneer: long streaks that waver, fine pores in them."""
    w = v + .0022 * np.sin(s * 17 + seed) + .0016 * np.sin(s * 41 + 2.1 * seed)
    f = q(70, 390, 1150); k = .30 * _noise(s * 6, w * min(f, 130), seed) + .36 * _noise(s * 16, w * min(f, 390), seed + 3) + .34 * _noise(s * 34, w * f, seed + 5)      # never finer than the mesh can show; k = np.clip((k - .24) / .50, 0, 1)
    a, b = lin(WALNUT), lin(WALNUT_DARK); return b + (a - b) * k[:, None] ** 1.15


def _in(L, P):
    """Which of the points P lie inside the closed line L."""
    A, B = np.asarray(L, float), np.roll(L, -1, 0); out = np.zeros(len(P), bool)
    for a, b in zip(A, B):
        if a[1] != b[1]: out ^= ((a[1] > P[:, 1]) != (b[1] > P[:, 1])) & (P[:, 0] < (b[0] - a[0]) * (P[:, 1] - a[1]) / (b[1] - a[1]) + a[0])
    return out


def veneer(put, outline, holes=(), seed=1, fine=1.0, slot='trim', name='walnut'):
    """A sheet of veneer. outline, holes: closed lines over s (along the grain) and v; put(array of s, v) lays it in the car, seen from the seat."""
    ds, dv = q(.040, .0125, .0055) * fine, q(.0100, .0017, .00058) * fine; k = ds / dv
    def fine_(L):
        L = np.asarray(K.ccw(L), float); out = []
        for a, b in zip(L, np.roll(L, -1, 0)): n = max(1, int(math.ceil(max(abs(b[0] - a[0]) / ds, abs(b[1] - a[1]) / dv)))); out += [a + (b - a) * i / n for i in range(n)]
        return np.array(out)
    L = [fine_(outline)] + [fine_(h) for h in holes]; P, E = [], []
    for l in L: m, n = sum(map(len, P)), len(l); P.append(l); E += [(m + i, m + (i + 1) % n) for i in range(n)]
    lo, hi = L[0].min(0), L[0].max(0); nv, ns = max(2, int(round((hi[1] - lo[1]) / dv))), max(2, int(round((hi[0] - lo[0]) / ds))); J, I = np.meshgrid(np.arange(1, nv), np.arange(ns + 1), indexing='ij')
    G = np.stack([lo[0] + I * (hi[0] - lo[0]) / ns, lo[1] + J * (hi[1] - lo[1]) / nv], 2).reshape(-1, 2)
    far = np.min([np.concatenate([np.min(np.hypot((g[:, None, 0] - l[None, :, 0]) / ds, (g[:, None, 1] - l[None, :, 1]) / dv), 1) for g in np.array_split(G, max(1, len(G) // 2000))]) for l in L], 0); G = G[far > .42]
    within = lambda P: _in(L[0], P) & ~np.any([_in(h, P) for h in L[1:]] or [np.zeros(len(P), bool)], 0); G = G[within(G)]; uv = np.concatenate(P + [G])
    V, _, F, *_ = geometry.delaunay_2d_cdt([Vector((a / k, b)) for a, b in uv.tolist()], E, [], 0, 1e-8, False); V = np.array([(p[0] * k, p[1]) for p in V]); F = np.array([f for f in F if len(f) == 3]); m = V[F].mean(1)
    F = F[within(m)]; X = put(V); p = Part(X, F.tolist(), slot, np.clip(grain(V[:, 0], V[:, 1], seed), 0, 1), smooth=50, name=name)
    return K.towards(p, S.EYE)


BEND, TURN = .020, 1.02                                                # the wood's ends: how round and how far they come towards the driver


def bent(sv, lift=0.0):
    """The wood's own plane in the car: flat between U0 and U1, its ends curved towards the driver."""
    P = []
    for s, v in np.asarray(sv, float):
        t, sg, u0 = (U0 - s, -1, U0) if s < U0 else (s - U1, 1, U1) if s > U1 else (0, 1, s); a = min(t / BEND, TURN); r = max(0, t - BEND * TURN)
        u, w = BEND * math.sin(a) + r * math.cos(a), BEND * (1 - math.cos(a)) + r * math.sin(a); P.append((u0 + sg * (u - lift * math.sin(a)), v, w + lift * math.cos(a)))
    return on(C, P)


# ------------------------------------------------------------------------------------------------ the pad

def mouth():
    """The opening of the driver's box as he sees it."""
    return rounded([(-.2080, -.1240), (.2520, -.1240), (.2780, -.0700), (.2880, .0380), (.2640, .0665), (-.2700, .0665), (-.2925, .0420), (-.2900, -.0080)], [.022, .022, .040, .026, .020, .020, .026, .040], q(2, 5, 10))


def section(x):
    """The pad cut across at x: y, z, radius of each corner."""
    d, p = float(ease((x - .036) / .052)), float(ease((-x - .632) / .030)); a, b = float(ease((x - .676) / .040)), max(0.0, (-x - .632) / .094); fz, fy = float(FOOT_Z(abs(x))), float(FOOT_Y(abs(x)))
    drv = [(1.050, .300, .060), (1.0660, .1800, .016), (1.0455, .1650, .006), (.8460, .1465, .008), (.8240, .1500, .014), (.8180, .2100, .030), (.8100, .4200)]
    pas = [(1.040, .330, .070), (1.0520, .2320, .050), (.9850, .1840, .090), (.8900, .2220, .010), (.8740, .2290, .010), (.7880, .2860, .016), (.7900, .4600)]
    row = [tuple(A + (B - A) * d for A, B in zip(m, n)) for m, n in zip([(*c, 0)[:3] for c in pas], [(*c, 0)[:3] for c in drv])]
    out = [(y - a * (.050 if i < 2 else .030 if i == 2 else -.004) - b * (.030 if i < 3 else -.006), z + a * .050 + b * .110, r) for i, (y, z, r) in enumerate(row)]
    return [(fy - .017, fz + .060), (fy - .003, fz + .008, .030), *out]


def pad():
    """The pad with the driver's opening cut into it and walls down to the wood. Returns the sheet."""
    xs = [-S.XIN, -.695, -.664, -.648, -.632, -.560, -.400, -.200, -.040, .000, .036, .050, .062, .074, .088, .140, .300, .480, .620, .672, .688, .704, S.XIN]
    s, corner, _ = K.across(section, xs, extra=[-.648, -.640, .036, .050, .062, .074, .088], n=q(23, 60, 150), seg=q(1, 2, 5), arc=q(2, 5, 10))
    v = K.Board(C); o = mouth(); s.cut(o, v, where=lambda c: c.z < .24 and c.x > .02)
    # -- the lids on the passenger's side: ashtray, lighter, glovebox
    f = View((0, -.22, 1)); f.u = Vector((-1, 0, 0)); low = lambda c: c.z < .32 and c.x < .02
    for L, r in (((( .034, .7965), (.1120, .7965), (.1120, .8655), (.0200, .8655)), .004), (((.1290, .7965), (.1960, .7965), (.2300, .8655), (.1290, .8655)), .004), (((.2120, .7965), (.5860, .7965), (.6100, .8655), (.2460, .8655)), .006)):
        L = [f.uv(Vector((-x, y, .2400 + (.8740 - y) * .62))) for x, y in L]; K.lid(s, rounded(L, r, q(1, 2, 4)), f, 'soft', PAD, lift=.0012, name='lid', where=low)
    s.part('soft', PAD, name='pad', smooth=60)
    # -- the walls of the opening: from its edge in to a line just behind the wood
    M, N = K.lay(s, o, v); inner = [(u * .990, float(np.interp(w, [-.1240, -.10, .040, .0665], [-.1180, -.098, .038, HALF + .0005]))) for u, w in o]; roll = M + N * -.0030 - np.array(K.up_of(C)) * .0030; IN = on(C, inner, -.0040); mid = IN.mean(0); rows = [M, roll] + [roll + (IN - roll) * t for t in q((1,), (.4, 1), (.25, .5, .75, 1))]
    G = np.array([np.concatenate([r, r[:1]]) for r in rows]); K.towards(grid(G, 'soft', STRIP, name='box', smooth=50), mid + np.array(K.up_of(C)) * .30)
    plate(K.ccw(inner), .0008, 'trim', 0x181615, at(C, 0, 0, -.0052), holes=[rect(3 * PITCH + .092, .0880, .004, x=OFF)[::-1], rect(.0720, .0680, .006, x=-.2130, y=.0015)[::-1]], name='box')
    K.crease(np.concatenate([M, M[:1]])[::q(3, 1, 1)], .0012, 0x1a1817, 'trim', name='box edge') if S.LEVEL else None
    return s


def hoodliner():
    """Under the hood's lip: a black strip with a fine bright line and three chromed screws, as the real car shows them."""
    a = [(u, .0585, .0350) for u in np.linspace(-.262, .258, q(3, 9, 21))]; K.sweep(on(C, a), rounded([(-.0050, -.0016), (.0050, -.0016), (.0050, .0016), (-.0050, .0016)], .0010, q(1, 1, 3)), 'trim', 0x282625, up=K.up_of(C), name='box')
    K.sweep(on(C, [(u, .0535, .0362) for u in (-.262, 0, .258)]), [(-.0005, -.0008), (.0005, -.0008), (.0005, .0008), (-.0005, .0008)], 'metal', SATIN, up=K.up_of(C), name='box')
    for u in (-.165, .010, .185): lathe([(.0038, 0), (.0036, .0012), (.0020, .0024), (0, .0026)], q(6, 12, 28), 'metal', CHROME, at(C, u, .0585, .0366), name='screw')


# ------------------------------------------------------------------------------------------------ the instrument panel

def panel():
    """The walnut with its bright edges, the four tunnels, the switches' cups, the little lamps and pins."""
    o = rounded([(U0 - .046, -.016), (U0 - .008, -HALF), (U1 + .016, -HALF), (U1 + .070, -.014), (U1 + .070, .016), (U1 + .026, HALF), (U0 - .026, HALF), (U0 - .050, .022)], [.016, .012, .016, .016, .016, .020, .018, .014], q(2, 5, 9))
    n = q(18, 44, 110); cups = [(-.2390 + i * .0465, .0245 - j * .0490) for j in range(2) for i in range(2)]; small = [(ROW[i] + PITCH / 2, .0315) for i in range(3)]
    holes = [disc(RING - .0010, n, u, 0) for u in ROW] + [disc(.0132, q(10, 22, 50), *c) for c in cups] + [disc(.0052, q(7, 14, 30), *c) for c in small]; cut = lambda a, b: rect(b - a, 1)
    joint = -.1690                                                     # the switches' plate ends here
    for k, (a, b) in enumerate(((-1, joint - .0004), (joint + .0004, 1))):
        L = _clip(o, a, b); veneer(lambda sv: bent(sv, .0030), L, [h for h in holes if a < h[0][0] < b], seed=k + 2)
    X = bent([(joint, -HALF), (joint, HALF)], .0024); K.sweep(X, [(-.0009, -.002), (.0009, -.002), (.0009, .0004), (-.0009, .0004)], 'trim', 0x0a0908, up=K.up_of(C), name='panel joint')
    # -- its bright edge, all the way round
    E = K.even(o, q(28, 90, 260), True); P = bent(E, .0030); Q = bent(E * 1.0, .0050); up = Q - P; K.sweep(P, [(-.0010, -.0032), (.0010, -.0032), (.0011, .0006), (.0004, .0012), (-.0008, .0008)], 'metal', BRIGHT, closed=True, up=up, name='panel edge')
    for u in ROW: tunnel(at(C, u, 0, .0030))
    plate([(p[0], p[1]) for p in rect(3 * PITCH + .092, .0900, .004, x=OFF)], .001, 'trim', DEEP_, at(C, 0, 0, -DEEP - .0030), name='dial floor')
    for i, (u, v) in enumerate(cups):
        M = at(C, u, v, .0030); m = q(12, 26, 60); lathe([(.0128, .0002), (.0138, .0014), (.0148, .0012), (.0151, .0002)], m, 'metal', BRIGHT, M, name='cup', smooth=60); lathe([(.0129, .0004), (.0120, -.0110), (0, -.0112)], m, 'trim', 0x151313, M, name='cup')
        lathe([(.0070, -.0110), (.0062, -.0050), (.0030, -.0030), (0, -.0028)], m, 'trim', 0x1d1b1b, M, name='cup')
        if i in (0, 3): T = K.tipped(at(M, 0, 0, -.0060), .42); box((0, 0, .0085), (.0085, .0040, .0170), 'gloss', 0x1b1919, r=.0014, seg=q(1, 2, 3), M=T, name='switch'); box((0, .0010, .0172), (.0098, .0062, .0024), 'gloss', 0x232020, r=.0009, seg=q(1, 1, 3), M=T, name='switch')      # lamps, defogger: a lever that is pushed up or down
        else:                                                          # wiper, dimmer: a ribbed knob that is turned
            K.ridged(M, .0064, -.0080, .0125, 30, 'trim', BLACK, h=.06, name='switch'); lathe([(.0064, .0122), (.0060, .0132), (.0050, .0128), (0, .0128)], q(10, 20, 44), 'trim', 0x2b2827, M, name='switch')
            if S.LEVEL: a = [(.0036 * math.cos(t), .0036 * math.sin(t)) for t in np.linspace(-.9, 3.9, q(4, 10, 22))]; K.ribbon([a], .0008, at(M, 0, 0, .0131), 0xd6a52a if i == 1 else 0x4f9fc4, 'trim', name='switch')
        L = at(C, u, v - (.0189 if i < 2 else -.0189), .0031); K.key(rect(.0380, .0056, .0006), .0009, L, 0x1d1b1b, 'trim', .0002, name='label'); K.legend(('HEADLAMPS', 'WIPER-WASHER', 'PANEL DIMMER', 'REAR DEFOG')[i], .0037, at(L, 0, 0, .0010), 0, 0, IVORY, 'trim', fat=.012, space=1.0) if S.LEVEL else None
    for u, v in small: lathe([(.0051, .0032), (.0056, .0040), (.0062, .0038), (.0064, .0031)], q(8, 16, 34), 'trim', 0x4a3020, at(C, u, v), name='lamp'); lathe([(.0052, .0036), (.0049, -.0020)], q(8, 16, 34), 'trim', 0x181414, at(C, u, v), name='lamp'); lathe([(.0052, -.0022), (0, -.0022)], q(8, 14, 20), 'trim', 0x0c0b0b, at(C, u, v), name='lamp')
    for i in (0, 2):                                                   # the pins that set the trip back to nought and the clock to time
        M = at(C, ROW[i] + PITCH / 2, -.0365, .0030); lathe([(.0021, -.001), (.0021, .0070), (.0036, .0074), (.0037, .0135), (.0032, .0142), (.0020, .0142), (.0018, .0126), (0, .0126)], q(7, 14, 34), 'metal', 0xa7a29b, M, name='pin')


def _clip(L, a, b):
    """The part of an outline between two uprights."""
    out = list(map(tuple, L))
    for lim, sg in ((a, 1), (b, -1)):
        new = []
        for p, r in zip(out, out[1:] + out[:1]):
            i, j = sg * (p[0] - lim) >= 0, sg * (r[0] - lim) >= 0
            if i: new.append(p)
            if i != j: t = (lim - p[0]) / (r[0] - p[0]); new.append((lim, p[1] + (r[1] - p[1]) * t))
        out = new
    return out


def tunnel(M):
    """A deep round well: a thin bright lip, a satin funnel, black walls down to the dial."""
    n = q(20, 54, 140); d = -DEEP - .0030; R = RING
    lathe([(R + .0010, -.0010), (R + .0012, .0010), (R + .0004, .0021), (R - .0008, .0019), (R - .0014, .0006)], n, 'metal', BRIGHT, M, name='tunnel', smooth=60)
    lathe([(R - .0013, .0008), (R - .0028, -.0090)], n, 'metal', SATIN, M, name='tunnel'); lathe([(R - .0028, -.0090), (R - .0033, -.0094), (R - .0034, -.0110)], n, 'trim', 0x0f0e0e, M, name='tunnel')
    lathe([(R - .0034, -.0105), (FACE + .0002, d + .0004)], n, 'trim', 0x242221, M, name='tunnel')


def strip():
    """Under the wood, set back: black crackle plate, heater, radio."""
    Z = at(C, 0, 0, -.0040); o = [(-.262, -.050), (-.246, -.080), (-.206, -.1195), (.250, -.1195), (.272, -.072), (.274, -.044), (-.262, -.044)]; plate(K.ccw(o), .0020, 'trim', STRIP, Z, name='strip'); F = at(Z, 0, 0, .0020)
    # -- the heater: a black plate in a bright frame, three slits with their words, two chromed levers
    w, h = .1080, .0460; H = at(F, -.1480, -.0835); r = rect(w, h, .0014); plate(r, .0024, 'trim', 0x1c1a1a, H, r=.0004, seg=1, name='heater'); K.ringband(H, [(K.grow(r, .0010), -.0004), (K.grow(r, .0009), .0028), (K.grow(r, -.0002), .0031), (K.grow(r, -.0006), .0024)], 'metal', BRIGHT, name='heater'); T = at(H, 0, 0, .0025)
    for v, (a, b), words in ((.0105, (-.016, .024), (('OFF', -.0225), ('FAN', .004), ('HIGH', .0300))), (-.0020, (-.030, .036), (('OFF', -.0370), ('HEAT', 0), ('DEF', .0400))), (-.0150, (-.030, .036), (('LOW', -.0370), ('TEMP', 0), ('HIGH', .0400)))):
        K.bar(at(T, 0, 0, .0001), (a + b) / 2, v - .0024, b - a, .0022, 0x050404, 'trim', name='heater')
        if S.LEVEL: [K.legend(t, .0038, at(T, 0, 0, .0002), x, v + .0028, IVORY, 'trim', fat=.01) for t, x in words]
    for x, v in ((-.006, .0081), (.012, -.0044), (-.018, -.0174)): P = on(T, [(x, v, -.001), (x, v - .0004, .008), (x, v - .0030, .0150)]); sweep(P, rounded([(-.0024, -.0010), (.0024, -.0010), (.0024, .0010), (-.0024, .0010)], .0006, q(1, 1, 3)), 'metal', CHROME, up=np.array(Matrix(T).to_3x3().col[1]), scale=lambda t: (1 + .5 * t, 1 + .5 * t), name='heater')
    # -- the radio: four thumbwheels with a switch between them, the scale, five chromed keys
    u, v, w, h = RADIO; R = at(F, u, v); r = rect(w, h, .0018); plate(r, .0022, 'trim', 0x1a1818, R, r=.0004, seg=1, name='radio'); K.ringband(R, [(K.grow(r, .0024), -.0004), (K.grow(r, .0022), .0036), (K.grow(r, .0004), .0042), (K.grow(r, -.0002), .0024)], 'trim', 0x242222, name='radio'); T = at(R, 0, 0, .0022); x0 = -w / 2
    for i, x in enumerate((.0135, .0300, .0525, .0690)):
        A = at(T, x0 + x, -.0010, -.0075); m = q(10, 26, 60); a = np.linspace(-.72, .72, m); z = lambda t, k: (.0170 * k * math.sin(t) * 1.02, .0170 * k * math.cos(t) - .0062); g = []
        for x_ in (-.0031, .0031): g.append([on(A, [(x_, z(t, 1 + (.022 * (j % 2) if S.LEVEL else 0))[0], z(t, 1 + (.022 * (j % 2) if S.LEVEL else 0))[1])])[0] for j, t in enumerate(a)])
        K.towards(grid(np.array(g), 'metal', 0xb9bcc0, name='radio wheel', smooth=15), S.EYE); plate(rect(.0078, .0265, .0008), .0004, 'trim', 0x070606, at(T, x0 + x, -.0010, -.0002), name='radio')
        if S.LEVEL: K.legend(('VOL', 'BAL', 'TONE', 'SEL')[i], .0029, at(T, 0, 0, .0002), x0 + x, .0160, IVORY, 'trim')
    for y, c in ((.0068, CHROME), (-.0044, CHROME)): box((x0 + .0412, y, .0008), (.0056, .0080, .0030), 'metal', c, r=.0008, seg=q(1, 1, 3), M=T, name='radio switch')
    if S.LEVEL: K.legend('AM', .0029, at(T, 0, 0, .0002), x0 + .0412, .0160, IVORY, 'trim'); K.legend('FM', .0029, at(T, 0, 0, .0002), x0 + .0412, -.0130, IVORY, 'trim')
    cx, cy, cw, ch = SCALE[0] - u, SCALE[1] - v, SCALE[2], SCALE[3]; d = rect(cw + .0012, ch + .0012, .0008, x=cx, y=cy); K.ringband(T, [(K.grow(d, .0014), -.0002), (K.grow(d, .0012), .0014), (K.grow(d, .0002), .0018), (d, .0004)], 'metal', SATIN, name='radio')
    for i in range(5): X = cx + (i - 2) * .0142; box((X, -.0130, .0010), (.0128, .0074, .0062), 'metal', CHROME, r=.0010, seg=q(1, 1, 3), M=T, taper=None, name='radio key'); K.bar(at(T, 0, 0, .0044), X, -.0155, .0104, .0014, 0x2a2828, 'trim', name='radio key')


def passenger(s):
    """The other side: the car's name on the bulge, handle of the ashtray, lighter, glovebox lock, and the vent pull under the dash."""
    B = s.board((-.5450, .9820, .19)); B = at(B, 0, 0, .0004); K.nameplate(B, 'Barracuda', .0290, slot='metal', col=0x57534e, shear=.42, fat=.018, space=.98)
    A = s.board((-.0700, .8420, .25)); plate(rect(.0420, .0034, .0008), .0006, 'trim', 0x0a0909, at(A, 0, 0, .0014), name='ashtray'); K.sweep(on(A, [(-.0215, -.0020, .0024), (.0215, -.0020, .0024)]), rounded([(-.0010, -.0012), (.0010, -.0012), (.0010, .0014), (-.0010, .0014)], .0004, 1), 'metal', 0x6d6965, up=K.up_of(A), name='ashtray')
    L = at(s.board((-.1600, .8380, .25)), 0, 0, .0014); o = rect(.0220, .0150, .0026, q(1, 2, 4)); plate(o, .0030, 'metal', CHROME, L, r=.0010, seg=q(1, 1, 3), holes=[rect(.0140, .0076, .0010, q(1, 1, 2))[::-1]], name='lighter'); plate(rect(.0150, .0086, .0010), .0016, 'gloss', 0x7c2a1c, L, name='lighter')
    G = at(s.board((-.4000, .8330, .26)), 0, 0, .0012); n = q(16, 34, 80); lathe([(.0205, -.001), (.0200, .0012), (.0165, .0002), (.0150, -.0020), (0, -.0024)], n, 'trim', 0x1a1817, G, name='glovebox lock'); lathe([(.0148, -.002), (.0148, .0060), (.0134, .0078), (0, .0080)], n, 'metal', CHROME, G, name='glovebox lock'); box((0, 0, .0095), (.0262, .0078, .0062), 'metal', CHROME, r=.0018, seg=q(1, 1, 3), M=K.turned(G, .45), name='glovebox lock')
    for x in (-.0050,):                                                # the pull for fresh air: a flat black tongue under the lip
        T = board((x, .7850, .2700), 0, .20); box((0, 0, 0), (.0400, .0160, .0360), 'trim', 0x1d1b1b, r=.0030, seg=q(1, 2, 3), M=T, name='vent pull'); K.legend('VENT', .0085, at(T, 0, 0, .0182), 0, 0, IVORY, 'trim', fat=.02)


def column():
    """The steering column: ribbed collar behind the wheel, black tube into the dash, the ignition lock on its right, the lever for the indicators."""
    W = K.wheel_frame(); n = q(18, 40, 90); D = at(W, 0, -.0130, 0)
    p = [(.0400, -.0240)]; k = q(0, 6, 8)
    for i in range(k): z = -.0290 - i * .0068; p += [(.0455, z), (.0470, z - .0012), (.0470, z - .0040), (.0440, z - .0052)]
    p += [(.0465, -.0860), (.0455, -.0900), (.0450, -.1500), (.0430, -.2000)]; lathe(p, n, 'trim', 0x292727, D, name='column', smooth=40); lathe([(.0400, -.0240), (.0200, -.0220)], n, 'trim', 0x1a1919, D, name='column')
    if S.LEVEL: lathe([(.0461, -.1180), (.0464, -.1192), (.0461, -.1204)], n, 'trim', 0x0a0909, D, name='column')
    M = D @ Matrix.Translation((.0400, .0000, -.1040)) @ Matrix.Rotation(.98, 4, 'Y'); lathe([(.0185, -.012), (.0185, .0040), (.0172, .0056), (.0150, .0060), (.0140, .0040), (0, .0040)], q(12, 26, 60), 'metal', CHROME, M, name='lock'); box((0, 0, .0090), (.0070, .0250, .0110), 'metal', CHROME, r=.0020, seg=q(1, 1, 3), M=K.turned(M, .5), name='lock')
    Y = K.turned(at(M, 0, 0, .0140), .5); box((0, 0, .0080), (.0016, .0100, .0170), 'metal', 0xb5a98a, r=.0004, seg=1, M=Y, name='key'); a = np.linspace(0, TAU, q(8, 16, 30), endpoint=False); c = Vector(on(Y, [(0, -.0010, .0160)])[0]); tube([c + Vector((0, -.0105 + .0110 * math.cos(t), .0050 * math.sin(t))) + Vector((.0095 * math.sin(t), 0, 0)) for t in a], .0008, 'metal', CHROME, n=q(4, 5, 8), closed=True, name='key')
    T = frame(c + Vector((0, -.0215, 0)), (-1, 0, 0), (0, 1, -.10)); o = rounded([(-.0080, -.0440), (.0080, -.0440), (.0100, -.0100), (.0050, 0), (-.0050, 0), (-.0100, -.0100)], .004, q(1, 3, 5)); plate(K.ccw(o), .0026, 'leather', 0xb02420, at(T, 0, 0, -.0013), r=.0008, name='tag')
    P = spline([(-.040, .004, -.112), (-.085, .008, -.098), (-.150, .016, -.070), (-.176, .019, -.058)], q(2, 4, 8)); tube(on(D, P), .0030, 'metal', CHROME, n=q(5, 8, 14), name='indicator'); e, f = [Vector(v) for v in on(D, [P[-1], P[-4]])]; d = (e - f).normalized(); X = frame(e, d.cross(Vector((0, 1, 0))), Vector((0, 1, 0))); X = X if (X.to_3x3() @ Vector((0, 0, 1))).dot(d) > 0 else X @ Matrix.Rotation(PI, 4, 'Y')
    lathe([(.0032, -.0200), (.0046, -.0180), (.0062, .0120), (.0058, .0180), (.0030, .0200), (0, .0202)], q(8, 16, 36), 'trim', 0x171515, X, name='indicator')


def cabin():
    """Everything in front of you that stays still."""
    s = pad(); hoodliner(); panel(); strip(); passenger(s); column(); K.facing([GAME['dials']] + GAME['screens'])


# ------------------------------------------------------------------------------------------------ steering wheel

ARMS = (15.0, 165.0, 270.0)                                            # where the spokes point: right and left a little upwards, and down


def wheel():
    """A thin walnut rim with finger dents behind, three broad spokes padded in black vinyl with a sewn edge, a round pad on the hub."""
    RIM.cover([(0, 180, 'wood', 0x4f301d)], cuts=False)
    dish = lambda V: V[:, 2] - .0300 * (1 - ease((np.hypot(V[:, 0], V[:, 1]) - .036) / .125))
    def star(w0, w1, reach, hub, g=0.0):
        """The outline of hub and spokes in one."""
        L = []
        for i, a in enumerate(ARMS):
            t = math.radians(a); e, n = np.array((math.cos(t), math.sin(t))), np.array((-math.sin(t), math.cos(t))); r0 = hub * 1.20
            L += [(e * r0 - n * (w0 + g), .020), (e * (r0 + .030) - n * (w0 * .80 + w1 * .20 + g), .030), (e * (reach + g) - n * (w1 + g), .003), (e * (reach + g) + n * (w1 + g), .003), (e * (r0 + .030) + n * (w0 * .80 + w1 * .20 + g), .030), (e * r0 + n * (w0 + g), .020)]
            b = math.radians(ARMS[(i + 1) % 3]); b += TAU if b < t else 0; L += [((math.cos(t + (b - t) * f) * (hub + g), math.sin(t + (b - t) * f) * (hub + g)), .030) for f in (.34, .50, .66)]
        return rounded([p for p, _ in L], [r for _, r in L], q(2, 4, 8))
    back, top = star(.0240, .0148, .1745, .0520), star(.0185, .0100, .1660, .0470)
    P = [K.pillow(back, Matrix.Translation((0, 0, -.0080)), .0110, 'trim', 0x2b2928, r=.0035, dome=.0, deep=.006, name='spoke', n=q(48, 150, 420)), K.pillow(top, Matrix.Translation((0, 0, .0010)), .0060, 'soft', PAD, r=.0040, dome=.0020, deep=.002, name='spoke', n=q(48, 150, 420))]
    if S.LEVEL: E = K.even(K.grow(K.ccw(top), -.0050), q(60, 170, 460), True); P.append(tube([(x, y, .0071) for x, y in E], .0008, 'trim', 0x171515, n=q(3, 4, 6), closed=True, name='spoke line'))
    for p in P:
        if p is not None: p.V[:, 2] = dish(p.V)
    for a in ARMS:                                                     # the walnut swells where a spoke meets it, with a bright sleeve
        t = math.radians(a); X = Matrix.Rotation(t, 4, 'Z') @ Matrix.Translation((.1770, 0, .0005)); box((0, 0, 0), (.0100, .0320, .0150), 'gloss', 0x4a2c1a, r=.0050, seg=q(1, 2, 4), M=X, name='spoke end')
    # -- the pad on the hub: a raised round cushion in a groove, with the car's own sign
    n = q(20, 48, 120); H = Matrix.Translation((0, 0, -.0290)); lathe([(.0445, .0060), (.0440, .0105), (.0415, .0120), (.0402, .0100)], n, 'trim', 0x1b1919, H, name='horn'); lathe([(.0402, .0085), (.0392, .0150), (.0360, .0172), (.0200, .0184), (0, .0186)], n, 'soft', PAD, H, name='horn')
    with gather() as g: S.piece('front').sign(at(H, 0, 0, .0184), .0100)
