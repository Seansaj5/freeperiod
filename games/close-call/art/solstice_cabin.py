"""The Solstice R's cabin, laid out like that of a real mid-engined supercar: a leather arch that runs from the driver's
display over the vents and down beside the upright centre screen, a wheel without a single button, a narrow bridge of
gear keys, and a display that folds flat by motor (display(), a group of its own: js/solstice.js turns it).
The game adds what moves or lights up: the pictures, the three mirrors, the driver's arms. Their places are fixed by
the numbers below, which js/solstice.js repeats."""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit.dash import icon, legend, ribbon

EX, EY, EZ = .394, 1.188, .012            # the driver's eye
EYE_BOX = [(EX + a, EY + b, EZ + c) for a, b, c in ((0, 0, 0), (.06, .02, .05), (-.06, -.02, .05), (.05, 0, -.06), (-.05, .02, -.06), (-.2, .02, -.18), (-.18, .1, -.05), (-.39, .06, -.32), (.02, .04, .1), (-.1, .02, 0), (0, -.05, .08), (0, .1, -.1))] + [(0, 1.12, -.42), (.02, 1.02, -.05), (.62, 1.10, -.05), (.37, 1.06, .12), (-.30, 1.14, -.10)]  # where a head can be, and a few more looks round
FLOOR, ZR = .163, -.56
WHEEL, RAKE = (EX, .868, .485), .30
POD, POD_W, POD_H, POD_RAKE = (EX, .915, .598), .262, .098, .36      # the driver's display, folded out
PIVOT = (EX, .924, .629)                                             # and the axle it turns on
TAB, TAB_W, TAB_H, TAB_YAW, TAB_RAKE = (-.012, .748, .545), .118, .178, -.28, .30   # centre screen
# greys that are nearly black in the car: anything darker turns into a hole in the game's light
SUEDE, HIDE, HIDE2, DARK, INK, PIANO = 0x3f3e3e, 0x373636, 0x4c4b4b, 0x2f2f32, 0x0d0c0c, 0x161514
ORANGE, THREAD, CARB = 0xf0601c, 0xff7d33, 0x9f907c
SILVER, TITAN, SATIN, WHITE, LIT = 0xd4d1cc, 0x7d766e, 0xa29c94, 0xf2f2ee, 0xff7a2a


def board(p, yaw, rake): return Matrix.Translation(p) @ Matrix.Rotation(PI + yaw, 4, 'Y') @ Matrix.Rotation(-rake, 4, 'X')
def at(M, x=0, y=0, z=0): return M @ Matrix.Translation((x, y, z))
def pt(M, x, y, z=0): return np.array((M @ Vector((x, y, z)))[:])
def bell(d, w): return np.exp(-(d / w) ** 2)


EYE = (0, 1.05, 0)
P0 = np.array(PIVOT); D0 = board(POD, 0, POD_RAKE)
AXLE = tuple((D0.inverted() @ Vector(PIVOT))[:])                     # the axle seen from the middle of the glass


def towards(p, to):
    """Turn a skin so that it faces a point."""
    s = 0.0; to = np.asarray(to, float)
    for f in p.F:
        a, b, c = p.V[f[0]], p.V[f[1]], p.V[f[2]]; n = np.cross(b - a, c - a); s += np.dot(n, to - a) / (1e-6 + np.linalg.norm(to - a))
    if s < 0: p.F = [f[::-1] for f in p.F]
    return p


def sheet(P, slot, col, to=EYE, gone=None, **kw):
    """A skin over points; gone(middle of a face) leaves faces out."""
    p = grid(np.asarray(P, float), slot, col, **kw)
    if gone: p.F = [f for f in p.F if not gone(p.V[list(f)].mean(0))]
    return towards(p, to)


def stitch(path, up, col=THREAD, gap=.0076, ln=.0050, r=.00075, lift=.0006, flat=False):
    """A row of thread along a path. flat: for places that are never near."""
    P = np.asarray(path, float); seg = np.linalg.norm(np.diff(P, axis=0), axis=1); s = np.concatenate([[0], np.cumsum(seg)])
    U = np.broadcast_to(np.asarray(up, float), P.shape); V, F = [], []
    for d in np.arange(gap, s[-1] - gap, gap):
        a, b = [np.array([np.interp(t, s, P[:, k]) for k in range(3)]) for t in (d - ln / 2, d + ln / 2)]
        u = np.array([np.interp(d, s, U[:, k]) for k in range(3)]); u /= np.linalg.norm(u); w = np.cross(b - a, u); w = w / np.linalg.norm(w) * r; k = len(V)
        a = a + u * lift; b = b + u * lift
        if flat: V += [a - w * 1.2, a + w * 1.2, b + w * 1.2, b - w * 1.2]; F.append((k, k + 1, k + 2, k + 3)); continue
        t = (b - a) * .16; V += [a - w, a + t + u * r * 1.5, a + w, b + w, b - t + u * r * 1.5, b - w]; F += [(k, k + 1, k + 4, k + 5), (k + 1, k + 2, k + 3, k + 4)]
    if V: return towards(Part(V, F, 'soft', col, smooth=60, name='stitch'), P.mean(0) + U.mean(0) * 5)


def ringed(M, r, words=None, size=.0040, icon_=None, col=PIANO, ink=WHITE, bright=SILVER):
    """A round push button in a silver ring."""
    lathe([(r, -.001), (r, .0030), (r * .95, .0042), (r * .86, .0042), (r * .82, .0026)], 28, 'metal', bright, M, name='button')
    lathe([(r * .84, .0024), (r * .72, .0036), (0, .0040)], 24, 'gloss', col, M, name='button')
    if words: legend(words, size, at(M, 0, 0, .0043), col=ink, name='letters')
    if icon_: icon(icon_, r * 1.0, at(M, 0, 0, .0043), col=ink)


# ------------------------------------------------------------------------------------------------ vents

VENTS = dict(inner=((.160, .841, .566), -.30, .16), outer=((.628, .840, .566), .30, .16), end=((-.640, .807, .652), -.16, .14))
VR = .0435


def vent(M, r=VR):
    """Round: two titanium rings, a black bowl, thin vanes and one ridged silver bar right across."""
    lathe([(r * 1.17, -.014), (r * 1.17, .001), (r * 1.12, .0055), (r * 1.04, .0060), (r * 1.01, .0030)], 52, 'metal', TITAN, M, name='vent', smooth=50)
    lathe([(r * 1.00, .0025), (r * .985, .0085), (r * .94, .0100), (r * .90, .0080), (r * .885, .0010)], 52, 'metal', SATIN, M, name='vent', smooth=50)
    lathe([(r * .89, .0020), (r * .87, -.012), (r * .66, -.034), (0, -.036)], 40, 'trim', 0x1a1918, M, name='vent')
    for a in (-1, 1): box((a * r * .42, 0, -.013), (.0016, r * 1.50, .012), 'trim', 0x3a3735, r=.0005, seg=1, M=M)
    box((0, 0, -.010), (.0020, r * 1.70, .013), 'trim', 0x3a3735, r=.0006, seg=1, M=M)
    for a in (-1, 1): box((0, a * r * .46, -.012), (r * 1.52, .0014, .010), 'trim', 0x3a3735, r=.0005, seg=1, M=M)
    rows = [[(x, y * h, z) for y, z in ((-1, -.006), (-1, .004), (-.5, .0062), (.5, .0062), (1, .004), (1, -.006))] for x, h in ((-r * .86, .0016), (-r * .3, .0026), (r * .1, .0036), (r * .84, .0052))]
    towards(grid(np.array([[pt(M, *q) for q in w] for w in rows]), 'metal', SILVER, name='vent', smooth=30), pt(M, 0, 0, .5))
    for i in range(13): x = r * (.05 + i * .062); box((x, 0, .0060), (.0012, .0070 + i * .00020, .0022), 'metal', 0x8d8881, r=.0003, seg=1, M=M)
    lathe([(.0078, -.006), (.0078, .0040), (.0062, .0064), (0, .0068)], 18, 'trim', DARK, at(M, -r * .30, 0, 0))


def pods(x, y, z, near=.054, soft=.052):
    """The skin of the dash swells out to meet each vent."""
    for c, yaw, rake in VENTS.values():
        n = np.array(board(c, yaw, rake))[:3, 2]; d = np.hypot(x - c[0], (y - c[1]) * 1.05); w = 1 - ease((d - near) / soft)
        z = z * (1 - w) + (c[2] + .001 - (n[0] * (x - c[0]) + n[1] * (y - c[1])) / n[2]) * w
    return z


def inbowl(m): return any(math.hypot(m[0] - c[0], m[1] - c[1]) < VR * .98 for c, a, b in VENTS.values())


def round_seam(c, r, a0, a1, field, n=70):
    """A stitched ring round a vent, on the skin."""
    P = [(c[0] + r * math.cos(a), c[1] + r * .97 * math.sin(a)) for a in np.linspace(a0, a1, n)]
    P = np.array([(x, y, float(field(np.array(x), np.array(y))) - .0004) for x, y in P]); stitch(P, (0, .15, -1))


# ------------------------------------------------------------------------------------------------ dashboard

def curve(xs, ys): return pchip(xs, ys)


DX = [-.745, -.60, -.30, -.17, -.125, -.08, .0, .08, .16, .232, .556, .63, .69, .745]
LIP_Y = curve([-.60, -.45, -.30, -.22, -.16, -.10], [.866, .866, .859, .849, .836, .815])                # the pad's edge on the far side
LIP_Z = curve([-.60, -.45, -.30, -.22, -.16, -.10], [.632, .616, .604, .597, .588, .574])
_dy = curve(DX, [.846, .868, .863, .846, .852, .878, .897, .911, .921, .927, .919, .907, .885, .850])
_dz = curve(DX, [.700, .632, .604, .589, .640, .674, .680, .680, .680, .680, .672, .668, .672, .690])
over = lambda x: -.60 <= x <= -.10
DECK_Y, DECK_Z = lambda x: float(LIP_Y(x)) + .001 if over(x) else float(_dy(x)), lambda x: float(LIP_Z(x)) if over(x) else float(_dz(x))
RISE = curve([-.36, -.25, -.19, -.152, -.134, -.10], [0, .004, .016, .034, .043, .056])                  # how the pad climbs to the arch
FOOT = lambda x: (.829 - .010 * (x / .74) ** 2, 1.285 - .030 * (abs(x) / .745) ** 4.5)      # where the windscreen stands


def deck(x, s):
    """The top of the dash: s 0 at its edge towards you, 1 at the windscreen."""
    y0, z0 = DECK_Y(x), DECK_Z(x); y1, z1 = FOOT(x); z = z0 + (z1 - z0) * s
    up = float(RISE(x) * ease((z - z0) / max(.03, .655 - z0)) * (1 - ease((z - .72) / .34))) if -.36 < x <= -.10 else 0
    return x, y0 + (y1 - y0) * s ** 1.45 + .006 * math.sin(PI * min(1, s * 1.6)) * (s < .625) + up, z


def deck_at(x, z):
    z0, (y1, z1) = float(DECK_Z(x)), FOOT(x); return np.array(deck(x, min(1, max(0, (z - z0) / (z1 - z0)))))


def cowl_z(x, y):
    """How far forward the driver's side of the dash lies at (x, y)."""
    x, y = np.asarray(x, float), np.asarray(y, float); d = abs(x - EX)
    z = .606 + .14 * (.86 - y); shelf = np.where(y > .80, .562 - .35 * (.848 - y), .5452 + .55 * (.80 - y))
    w = 1 - ease((d - .152) / .062); z = z * (1 - w) + shelf * w
    z = pods(x, y, z)
    return z + .075 * (1 - ease((d - .048) / .030)) * ease((.818 - y) / .030)     # room for the column


TOPLINE = curve([.080, .16, .231, .557, .628, .69, .738], [.888, .9035, .915, .914, .901, .877, .842])


def driver_side():
    lo = .672
    for sg, xs in ((-1, np.linspace(.231, .078, 30)), (1, np.linspace(.557, .738, 34))):   # either side of the display, up to the arch
        cols = []
        for x in xs:
            t = float(TOPLINE(x)); ys = np.linspace(lo, t, 48); c = np.stack([np.full(48, x), ys, cowl_z(np.full(48, x), ys)], 1)
            cols.append(np.concatenate([c, [c[-1] + (0, .003, .004), c[-1] + (0, .005, .014), c[-1] + (0, .004, .070)]]))
        a = cols[0]; inner = [a + (-sg * k, 0, d) for k, d in ((.0035, .170), (.0035, .030), (.0032, .008), (.0012, .0015))]
        sheet(np.array(inner + cols), 'soft', SUEDE, gone=inbowl, name='cowl', smooth=70)
        P = np.array([(EX + sg * (.180 + .010 * bell(y - .87, .05)), y, 0) for y in np.linspace(.700, .900, 60)]); P[:, 2] = cowl_z(P[:, 0], P[:, 1]) - .0004; stitch(P, (0, .15, -1))
    xs = np.linspace(EX - .1625, EX + .1625, 43); ys = np.linspace(lo, .848, 34)                 # below it, and the hollow it folds into
    back = [(.8505, .5660), (.8480, .5745), (.8380, .5865), (.8290, .6040), (.8260, .6300), (.8290, .6600), (.8400, .7000), (.8700, .7450), (.9300, .7600)]
    P = np.array([[(x, y, float(cowl_z(x, y))) for y in ys] + [(x, y, z) for y, z in back] for x in xs]); sheet(P[:, :35], 'soft', SUEDE, name='cowl', smooth=70); sheet(P[:, 34:], 'soft', HIDE2, to=(EX, 1.4, .3), name='hollow').ao = .6
    for sg in (-1, 1):                                                                           # two dark windows for the warning lamps
        M = board((EX + sg * .1130, .8335, float(cowl_z(EX, .8335)) - .0006), 0, .337); o = [(-.036, -.012), (.029, -.012), (.036, .0125), (-.036, .0125)]; o = [(-x, y) for x, y in o][::-1] if sg < 0 else o
        plate(rounded(o, .004, 3), .0022, 'gloss', PIANO, at(M, 0, 0, -.0008), r=.0006, name='lampglass'); tube([pt(M, x, y, .0012) for x, y in rounded(o, .004, 3)], .0009, 'trim', DARK, n=5, closed=True)
    for k in ('inner', 'outer'): c, yaw, rake = VENTS[k]; vent(board(c, yaw, rake)); round_seam(c, .0665, PI * (.62 if k == 'inner' else -1.12), PI * (2.12 if k == 'inner' else .38), cowl_z)
    # the knee panel: one roll under a crease, with the lamp switch and the parking brake
    prof = [(.6735, .034), (.6725, .012), (.6680, .004), (.6560, -.002), (.6300, .000), (.6080, .010), (.5960, .030), (.5930, .070), (.600, .200), (.62, .40)]
    q = spline(prof, 4); xs = np.linspace(.074, .738, 40)
    sheet([[(x, y + .006 * bell(x - EX, .10), .6235 + dz - .012 * bell(x - .60, .12) + .030 * float(ease((x - .690) / .05))) for y, dz in q] for x in xs], 'soft', SUEDE, name='knee', smooth=60)
    K = board((.612, .6420, .6085), .22, .05)
    lathe([(.0225, -.004), (.0225, .0022), (.0200, .0036), (.0186, .0020)], 32, 'gloss', PIANO, K); lathe([(.0150, .001), (.0150, .0130), (.0136, .0150), (.0120, .0142), (0, .0142)], 26, 'metal', SILVER, K, shape=lambda a: 1 + .03 * (round(a * 26 / TAU) % 2), smooth=12)
    box((0, 0, .0150), (.0050, .0270, .0060), 'metal', SILVER, r=.0016, M=K); [ribbon([[(math.cos(a) * .0165, math.sin(a) * .0165), (math.cos(a) * .0195, math.sin(a) * .0195)]], .0008, at(K, 0, 0, .0038), WHITE) for a in np.linspace(.5, PI - .5, 4)]
    B = at(K, -.046, 0, 0) @ Matrix.Rotation(.14, 4, 'Y'); plate(rounded([(-.014, -.022), (.014, -.022), (.014, .022), (-.014, .022)], .007, 4), .0030, 'gloss', PIANO, at(B, 0, 0, -.001), r=.001); box((0, .001, .0036), (.018, .030, .0050), 'trim', DARK, r=.002, M=B); icon('brake', .0110, at(B, 0, .001, .0063), col=0xff4a3a)
    for i, n in enumerate(('eject', 'lock', 'wing')):                                            # three round keys under the outer vent
        x, y = .598 + i * .0275, .7480 - .0015 * i; ringed(board((x, y, float(cowl_z(x, y)) - .0008), .12, -.06), .0122, icon_=n, bright=SATIN)
    towards(sweep(spline([(.570, .7480, 0), (.625, .7465, 0), (.682, .7445, 0)], 6) + np.array([0, 0, .616]), rounded([(-.0155, -.004), (.0155, -.004), (.0155, .0010), (-.0155, .0010)], .002, 2), 'trim', DARK, up=(0, 0, -1), name='bed'), EYE)


# The arch: its edge towards you (b), and where its outer face ends (a)
ARCH_B = [(.232, .9255, .600), (.160, .9170, .583), (.080, .9050, .567), (.000, .8880, .554), (-.055, .8655, .543), (-.0865, .8330, .529), (-.0985, .7900, .514), (-.1010, .7450, .499), (-.0990, .7000, .486), (-.0935, .6550, .472), (-.0830, .6130, .4625)]
ARCH_A = [(.232, .9290, .684), (.160, .9230, .684), (.080, .9130, .684), (.000, .8995, .684), (-.078, .8800, .678), (-.134, .8520, .656), (-.152, .8000, .628), (-.147, .7450, .592), (-.132, .7000, .557), (-.1110, .6550, .521), (-.0845, .6110, .4680)]
OUTER_B = [(.556, .9240, .600), (.628, .9130, .586), (.676, .8930, .586), (.708, .8630, .594), (.724, .8240, .606)]
OUTER_A = [(.556, .9210, .676), (.628, .9090, .672), (.690, .8860, .676), (.728, .8620, .690), (.738, .8240, .690)]


def arch(B, A, turn, wide, deep, k=7):
    """A blade of leather: its inner face orange, its outer face running away over the dash."""
    b, a = spline(B, k), spline(A, k); n = len(b); T = np.gradient(b[:, :2], axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    N = np.concatenate([np.stack([-T[:, 1], T[:, 0]], 1) * turn, np.zeros((n, 1))], 1); t = np.linspace(0, 1, n); w = np.interp(t, *wide)[:, None]; d = np.interp(t, *deep)[:, None]; F = np.array([0, 0, 1.0])
    g = lambda i, f: b + N * w * i + F * d * f
    sheet(np.array([b + N * .0006 + F * .0006, g(.10, .10), g(.35, .36), g(.68, .70), g(1, 1), g(1.02, 1.6)]).transpose(1, 0, 2), 'soft', ORANGE, name='arch', smooth=70)
    o = lambda i, f: b - N * i + F * f; m = (o(.012, .014) * .45 + a * .55) - N * .0045
    rows = np.array([o(-.0006, .0006), o(.0012, -.0010), o(.0040, -.0006), o(.0075, .0040), o(.0100, .0120), (o(.012, .014) * .75 + a * .25) - N * .0036, m, a - N * .001, a + F * .004])
    p = sheet(rows.transpose(1, 0, 2), 'soft', HIDE2, to=(-.5, 1.5, .3), name='arch', smooth=70); stitch(g(.22, .22)[3:-2], (-N * .45 - F * .9)[3:-2] * -1 * [1, 1, 1] + (0, 0, -1.6))
    return p


def passenger():
    """The far side: a pad flowing out of the arch, an orange wedge under its lip, suede below."""
    xs = np.concatenate([np.linspace(-.745, -.52, 34), np.linspace(-.51, -.096, 38)]); n = 30
    wedge = lambda x: .0300 * float(ease((x + .385) / .24)); end = lambda x: float(ease((-.530 - x) / .055)); A, B, C = [], [], []
    for x in xs:
        ly, lz, h, e = float(LIP_Y(max(-.60, x))), float(LIP_Z(max(-.60, x))), wedge(x), end(x); back = .050 * float(ease((-x - .672) / .075)) ** 1.3
        a = spline([(ly - .0075 - h, lz + .0150), (ly - .0125 - h, lz + .0055), (.803, lz + .0010), (.776, lz + .0060), (.757, lz + .0180), (.7455, lz + .0360)], 8); a = np.stack([np.interp(np.linspace(0, len(a) - 1, n), np.arange(len(a)), a[:, k]) for k in (0, 1)], 1)
        top = float(DECK_Y(x)) - .002; y = np.linspace(top, .7455, n); z = .640 + .10 * (.86 - y) + .020 * ease((.775 - y) / .03); z = pods(np.full(n, x), y, z)
        c = a * (1 - e) + np.stack([y, z], 1) * e; c[:, 1] += back
        l = np.array([(ly + .001, lz + .001), (ly - .0015, lz - .0005), (ly - .0045, lz + .0020), (ly - .0070, lz + .0100)]); l[:, 1] += back; l = l * (1 - e) + c[0] * e
        A.append([(x, DECK_Y(x) + .0003, DECK_Z(x) + .0030)] + [(x, *q) for q in l]); B.append([(x, *l[-1]), (x, *((l[-1] + c[0]) / 2 + (0, .0010))), (x, *c[0])]); r = c[-1]
        C.append([(x, *q) for q in c] + [(x, r[0] - dy, lz + dz + back) for dy, dz in ((.0030, .0335), (.0080, .0250), (.0200, .0140), (.0480, .0090), (.0780, .0180), (.1000, .0400), (.1120, .0800), (.1150, .180), (.105, .380))])
    sheet(A, 'soft', HIDE2, name='lip', smooth=70); k = [i for i, x in enumerate(xs) if x > -.40]; sheet([B[i] for i in k], 'soft', ORANGE, name='wedge')
    sheet(C, 'soft', SUEDE, gone=inbowl, name='fascia', smooth=60); c, yaw, rake = VENTS['end']; vent(board(c, yaw, rake), VR * .97)
    field = lambda x, y: pods(x, y, .640 + .10 * (.86 - y)) + .050 * ease((-x - .672) / .075) ** 1.3; round_seam(c, .0590, -.98 * PI, .10 * PI, field, 60)
    stitch(np.array([A[i][4] for i in k]) + (0, -.0060, .0010), (0, .2, -1)); q = np.array(C)[:, n - 1]; tube(q + (0, 0, -.004), .0022, 'soft', INK, n=5, name='crease')


def deck_top():
    xs = np.unique(np.concatenate([np.linspace(-.745, .745, 72), np.linspace(-.20, -.075, 12), [-.0995, .232, .556]])); ss = np.concatenate([np.linspace(0, .30, 9), np.linspace(.36, 1, 14)])
    P = np.array([[deck(x, s) for s in ss] for x in xs]); P = np.concatenate([P[:, :1] + (0, -.004, .0005), P], 1)
    sheet(P, 'soft', HIDE2, to=(0, 3, 0), name='dashtop', smooth=60)
    # the airbag's outline on the pad, the slot for the windscreen's air, a smooth hump with the light sensor
    o = rounded([(-.560, .655), (-.250, .630), (-.215, .700), (-.240, .800), (-.545, .815)], .045, 6); tube([deck_at(x, z) + (0, .0002, 0) for x, z in dense(o, .02, True)], .0011, 'soft', DARK, n=5, closed=True, name='crease')
    for x0, x1 in ((-.600, -.115), (.115, .600)):
        n = 46
        for i in range(n): x = x0 + (x1 - x0) * i / (n - 1); z = 1.185 - .030 * (abs(x) / .745) ** 4.5; box((deck_at(x, z) + (0, .0004, 0)).tolist(), (.0062, .0022, .046), 'trim', INK, r=.0008, seg=1)
    H = [[(.0 + math.cos(a) * r * 1.15, deck_at(0, 1.03 + math.sin(a) * r * .72)[1] + h, 1.03 + math.sin(a) * r * .72) for a in np.linspace(0, TAU, 33)] for r, h in ((.080, -.004), (.072, .006), (.058, .0165), (.038, .0215), (.001, .0225))]; sheet(H, 'soft', HIDE, to=(0, 3, 0), name='hump')
    # the saddle behind the driver's display: the display slides under its edge when it folds
    zs = [.690, .6785, .6750, .6790, .690, .720, .780, .860, .940, 1.010, 1.070]; hs = [.930, .9335, .9450, .9570, .9615, .9630, .9600, .9480, .9290, .9080, .8880]; ws = np.interp(zs, [.675, .80, 1.07], [.150, .140, .098]); R = []
    for z, h, w in zip(zs, hs, ws):
        y0 = deck_at(EX, max(z, .69))[1] - .006; e = min(1, (h - y0) / .03); R.append([(EX + u * w * k, max(y0, y0 + (h - y0) * f) if f else y0, z) for u, k, f in ((-1, 1.18, 0), (-1, 1.02, .52), (-1, .93, .86), (-1, .80, .985), (-.5, 1, 1.0), (0, 1, 1.005), (.5, 1, 1.0), (1, .80, .985), (1, .93, .86), (1, 1.02, .52), (1, 1.18, 0))])
    R = np.array(R); R = np.stack([spline(r, 3) for r in R]); R = np.stack([spline(R[:, j], 3) for j in range(R.shape[1])], 1); sheet(R, 'soft', HIDE, to=(EX, 3, 0), name='saddle', smooth=60)


def dash():
    deck_top(); driver_side(); passenger()
    arch(ARCH_B, ARCH_A, 1, ([0, .15, .42, .60, .85, 1], [.0085, .0130, .0205, .0225, .0170, .0010]), ([0, .2, .5, .9, 1], [.018, .024, .034, .028, .004]))
    arch(OUTER_B, OUTER_A, -1, ([0, .4, .85, 1], [.0085, .0140, .0120, .0010]), ([0, .5, 1], [.018, .024, .010]))


# ------------------------------------------------------------------------------------------------ the driver's display
# In its own frame, about its axle: x to the driver's right, y up, z towards the driver, as it stands folded out.

STRIP = (.200, .0215, .0605, -.01825)      # the narrow display in its top edge: width, height, y and z from the middle of the glass
HOOD = [(-.151, -.061), (.151, -.061), (.149, .012), (.112, .0640), (.040, .0745), (-.040, .0745), (-.112, .0640), (-.149, .012)]
HOOD_R = [.012, .012, .034, .034, .06, .06, .034, .034]
CUT = [(-.1325, -.0500), (.1325, -.0500), (.1312, .0060), (.0970, .0455), (.040, .0500), (-.040, .0500), (-.0970, .0455), (-.1312, .0060)]
CUT_R = [.006, .006, .024, .024, .05, .05, .024, .024]


def display():
    with gather() as g:
        n = 7; out = rounded(HOOD, HOOD_R, n); cut = rounded(CUT, CUT_R, n); loop = lambda L, z: [(x, y, z) for x, y in [*L, L[0]]]; mix = lambda k: out * (1 - k) + cut * k; big = lambda d: out * (1 + d / .10)
        sheet([loop(out * .93, -.047), loop(out * .985, -.0455), loop(out, -.0400), loop(out, STRIP[3] - STRIP[1] / 2 - .0022), loop(out, STRIP[3] + STRIP[1] / 2 + .0022), loop(out, .0095), loop(mix(.05), .0160), loop(mix(.22), .0208), loop(mix(.50), .0226), loop(mix(.78), .0208), loop(mix(.95), .0160), loop(cut, .0085), loop(cut * .996, -.0010)], 'soft', HIDE, to=(0, 0, 9), gone=lambda m: m[1] > .058 and abs(m[2] - STRIP[3]) < STRIP[1] / 2 + .001, name='hood', smooth=70)
        p = Part.all[-1]                                                       # its outside looks out, its inside in: judged face by face
        F = []
        for f in p.F:
            a, b, c = p.V[f[0]], p.V[f[1]], p.V[f[2]]; m = p.V[list(f)].mean(0); nn = np.cross(b - a, c - a); r = math.hypot(m[0] / .150, m[1] / .067); want = np.array([m[0], m[1] * 4, 0]) if m[2] < .012 and r > .94 else np.array([0, 0, 1.0]) if m[2] > .012 else np.array([-m[0], -m[1] * 4, 0]); F.append(f if nn.dot(want) > 0 else f[::-1])
        p.F = F
        plate(cut * .9995, .0010, 'gloss', INK, Matrix.Translation((0, 0, -.0022)), name='glassbed'); plate(out * .94, .0014, 'soft', DARK, Matrix.Translation((0, 0, -.0478)), name='back')
        # the carbon cap over its back, with the window for the narrow display in the top
        o = rounded(HOOD, HOOD_R, 9); o = o[o[:, 1] > -.030]; k = int(np.argmax(np.linalg.norm(np.diff(np.concatenate([o, o[:1]]), axis=0), axis=1))); o = np.roll(o, -(k + 1), 0); o = o if o[0][0] < 0 else o[::-1]
        up = lambda x: float(np.interp(x, [q[0] for q in o if q[1] > .03], [q[1] for q in o if q[1] > .03])); W = STRIP[0] / 2 + .004; xs = np.linspace(-W, W, 29)
        L = np.array([q for q in o if q[0] < -W - .002] + [(x, up(x)) for x in xs] + [q for q in o if q[0] > W + .002]); T = np.gradient(L, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.stack([-T[:, 1], T[:, 0]], 1); L = L + N * .0014
        z0, z1 = STRIP[3] - STRIP[1] / 2 - .0022, STRIP[3] + STRIP[1] / 2 + .0022
        rows = [(-.0120, -.0484), (-.0030, -.0476), (.0000, -.0440), (.0004, -.0380), (.0004, z0), (.0004, z1), (.0004, .0010), (-.0004, .0030), (-.0016, .0038)]
        G = np.array([[(*(q + v * d), z) for d, z in rows] for q, v in zip(L, N)]); a = sheet(G, 'carbon', CARB, to=(0, 9, 0), gone=lambda m: abs(m[0]) < W and z0 < m[2] < z1 and m[1] > .03, name='cap', smooth=50)
        outward_open(a, (0, 0, -.02)); tube([(*(q + v * -.0002), .0044) for q, v in zip(L, N)], .0011, 'metal', SILVER, n=6)
        w, h, y, zc = STRIP; rim = lambda x, z, y_: (x, y_, z)
        R = [[rim(x, z0, up(x) + .0018) for x in xs] + [rim(W, z1, up(W) + .0018)] + [rim(x, z1, up(x) + .0018) for x in xs[::-1]] + [rim(-W, z0, up(W) + .0018)]]; f = (w / 2) / W
        R += [[(p_[0] * f, y + .0006, zc + (p_[2] - zc) * (h / 2) / ((z1 - z0) / 2)) for p_ in R[0]]]; sheet(R, 'carbon', CARB, to=(0, 9, zc), name='sill', smooth=30)
        sheet([[(x, y - .0008, z) for z in (zc - h / 2 - .001, zc + h / 2 + .001)] for x in (-w / 2 - .001, w / 2 + .001)], 'gloss', INK, to=(0, 9, zc), name='stripbed')
    return g.move(Matrix.Translation((-AXLE[0], -AXLE[1], -AXLE[2])))


def outward_open(p, c):
    """Every face of an open shell looks away from a point."""
    c = np.array(c); F = []
    for f in p.F: a, b, d = p.V[f[0]], p.V[f[1]], p.V[f[2]]; m = p.V[list(f)].mean(0) - c; m[0] *= .4; F.append(f if np.cross(b - a, d - a).dot(m) > 0 else f[::-1])
    p.F = F; return p


def pod():
    """The display where it stands folded out, for the view through the glass from outside."""
    return display().move(board(PIVOT, 0, POD_RAKE))


# ------------------------------------------------------------------------------------------------ centre: screen, controls, bridge

T0 = board(TAB, TAB_YAW, TAB_RAKE)


def drive_knob(M, names, foot):
    """A handling or powertrain knob: titanium collar, silver ring with a pointer, black cap."""
    lathe([(.0292, -.010), (.0292, .0035), (.0270, .0062), (.0200, .0062), (.0182, .0040)], 40, 'metal', TITAN, M, name='knob'); lathe([(.0184, .0042), (.0176, .0030), (.0165, .0030)], 32, 'trim', INK, M)
    lathe([(.0168, .002), (.0168, .0150), (.0156, .0170), (.0128, .0170), (.0118, .0152)], 44, 'metal', SILVER, M, shape=lambda a: 1 + .022 * (round(a * 44 / TAU) % 2), smooth=12, name='knob'); lathe([(.0120, .0150), (.0100, .0158), (0, .0160)], 26, 'gloss', PIANO, M)
    plate([(-.0036, .0100), (.0036, .0100), (.0026, .0196), (-.0026, .0196)], .0050, 'metal', SILVER, at(M, 0, 0, .0135), r=.0008); legend(names[3], .0046, at(M, 0, 0, .0163), col=WHITE)
    for ch, a in zip(names[:3], (2.35, PI / 2, .79)): legend(ch, .0058, at(M, math.cos(a) * .0236, math.sin(a) * .0236, .0066), col=LIT if ch == names[1] else WHITE)
    legend(foot, .0050, at(M, 0, -.0238, .0066), col=WHITE)


def tablet():
    """The upright centre screen turned to the driver, the shield of driving controls beside it, the keys below."""
    M, w, h = T0, TAB_W / 2, TAB_H / 2
    plate(rounded([(-w - .0075, -h - .0085), (w + .0075, -h - .0085), (w + .0085, h + .0070), (-w - .0085, h + .0070)], .007, 4), .0095, 'gloss', PIANO, at(M, 0, 0, -.0100), r=.0016)
    plate(rounded([(-w - .040, -h - .012), (w + .0125, -h - .012), (w + .0140, h + .0150), (-w - .0140, h + .0150), (-w - .040, h - .020)], .010, 4), .012, 'carbon', CARB, at(M, 0, 0, -.0170), r=.0020, name='surround')
    towards(sweep([pt(M, x, h + .0150 - .010 * (x / w) ** 4 * .2, .0010) for x in np.linspace(-w - .012, w + .012, 9)], rounded([(-.006, -.018), (.006, -.018), (.005, .005), (-.004, .006)], .003, 3), 'carbon', CARB, up=M.to_3x3().col[2], name='brow'), EYE)
    plate([(-.150, -.150), (.070, -.150), (.066, .060), (.030, .108), (-.150, .118)], .004, 'trim', DARK, at(M, 0, 0, -.045), name='behind')
    # the flat vent over it
    V = board((.020, .8640, .5800), -.12, .18); plate(rounded([(-.078, -.016), (.072, -.016), (.050, .013), (-.084, .020)], .006, 3), .003, 'trim', INK, at(V, 0, 0, -.010))
    for y in (-.007, .008): box((0, y, -.004), (.142, .0014, .012), 'trim', 0x3a3735, r=.0005, seg=1, M=V)
    box((-.004, .0005, .001), (.098, .0046, .0085), 'metal', SILVER, r=.0018, seg=2, M=V); [box((-.049 + i * .0043, .0005, .0056), (.0012, .0052, .0012), 'metal', 0x8d8881, r=.0003, seg=1, M=V) for i in range(22)]
    # the shield
    A = at(M, -.1050, -.0040, .0040) @ Matrix.Rotation(-.20, 4, 'Y'); left = [(-.0150, -.0980), (-.0270, -.0780), (-.0350, -.0560), (-.0355, -.0300), (-.0270, -.0060), (-.0270, .0090), (-.0355, .0320), (-.0350, .0580), (-.0270, .0800), (-.0200, .0990)]
    o = [(.0330, -.0840), (.0330, .0960), (.0100, .1060)] + left[::-1] + [(.0080, -.1040)]; plate(rounded(o, .012, 5), .040, 'carbon', CARB, at(A, 0, 0, -.040), r=.0040, seg=3, name='shield')
    ringed(at(A, -.0010, .0840, .0004), .0118, 'AERO', .0042); ringed(at(A, .0010, .0010, .0004), .0112, 'ACTIVE', .0036, ink=LIT); ringed(at(A, .0070, -.0840, .0004), .0108, 'A', .0070)
    drive_knob(at(A, -.0030, .0440, .0002), ('C', 'S', 'T', 'ESC'), 'H'); drive_knob(at(A, -.0020, -.0420, .0002), ('C', 'S', 'T', 'MAN'), 'P')
    # the keys: a half round panel in a silver frame, the ridged knob in the middle
    K = at(M, 0, -h - .0110, .0010); o = [(-.0565, .0000), (.0565, .0000), (.0560, -.0150)] + [(math.cos(a) * .0560, -.0150 - math.sin(a) * .0265) for a in np.linspace(.22, PI - .22, 9)] + [(-.0560, -.0150)]; o = rounded(o, .005, 3)
    plate(o, .0040, 'gloss', PIANO, at(K, 0, 0, -.0030), r=.0008, name='keys'); tube([pt(K, x, y, .0008) for x, y in o], .0013, 'metal', SILVER, n=6, closed=True)
    ribbon([[(-.0560, -.0165), (-.018, -.0175)], [(.018, -.0175), (.0560, -.0165)], [(-.030, -.001), (-.023, -.0100)], [(.030, -.001), (.023, -.0100)], [(-.024, -.0370), (-.012, -.0300)], [(.024, -.0370), (.012, -.0300)]], .0007, at(K, 0, 0, .0012), 0x4a4643, slot='trim')
    for x, y, n in ((-.0440, -.0090, 'voice'), (-.0245, -.0060, 'left'), (.0245, -.0060, 'fan'), (.0440, -.0090, 'next'), (-.0310, -.0260, 'phone'), (.0310, -.0260, 'mute')): icon(n, .0082, at(K, x, y, .0013), col=WHITE)
    J = at(K, 0, -.0185, .0010); lathe([(.0172, -.001), (.0172, .0030), (.0160, .0042)], 32, 'metal', SATIN, J); lathe([(.0150, .002), (.0150, .0140), (.0140, .0158), (.0118, .0158), (.0110, .0140)], 48, 'metal', SILVER, J, shape=lambda a: 1 + .03 * (round(a * 48 / TAU) % 2), smooth=10, name='knob'); lathe([(.0112, .0140), (0, .0146)], 26, 'gloss', PIANO, J); ribbon([[(-.005, -.001), (-.002, .0018), (.002, -.0018), (.005, .001)]], .0008, at(J, 0, 0, .0149), WHITE)
    # start
    B = at(M, 0, -h - .0760, -.0010); lathe([(.0190, -.003), (.0190, .0026), (.0178, .0046), (.0160, .0046), (.0152, .0030)], 40, 'metal', SILVER, B, name='start'); lathe([(.0154, .0028), (.0130, .0052), (.0070, .0066), (0, .0070)], 32, 'gloss', 0xd0142c, B, name='start'); legend('START', .0058, at(B, 0, .0014, .0075), col=0xffe9e4); legend('ENGINE', .0038, at(B, 0, -.0044, .0072), col=0xffe9e4)


_top = [pt(T0, 0, y, -.0040) for y in (-.1000, -.1450, -.1720)]
SPINE = [*[(p[0], p[1], p[2]) for p in _top], (-.004, .5500, .4640), (-.004, .5270, .4210), (-.004, .5050, .3680), (-.003, .4860, .3120), (-.002, .4740, .2720)]
SPINE_W = [(.0730, .0660), (.0700, .0620), (.0560, .0440), (.0440, .0270), (.0390, .0205), (.0375, .0192), (.0350, .0180), (.0120, .0010)]     # outside, channel


def bridge():
    """The bridge's middle line, its width at every point, and boards on it."""
    P = spline(SPINE, 7); W = np.stack([spline(np.stack([np.array(SPINE_W)[:, k], np.zeros(len(SPINE_W))], 1), 7)[:, 0] for k in (0, 1)], 1); n = len(P); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    X0 = np.array(T0)[:3, 0]; X = np.array([X0 * (1 - k) + np.array([-1, 0, 0]) * k for k in ease(np.linspace(-.35, .9, n))]); X -= T * (X * T).sum(1)[:, None]; X /= np.linalg.norm(X, axis=1)[:, None]; return P, W, X, np.cross(X, -T), T


def console():
    P, W, X, N, T = bridge(); n = len(P); dist = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); start = float(dist[14])
    pick = lambda A, d: np.array([np.interp(d, dist, A[:, k]) for k in range(A.shape[1])])
    def on(d, x=0, lift=0): d += start; p, a, u = pick(P, d), pick(X, d), pick(N, d); return frame(p + a * x + u * lift, a, np.cross(u, a))
    sheet([[P[i] + X[i] * x + N[i] * -.0010 for x in np.linspace(-W[i, 1] - .003, W[i, 1] + .003, 5)] for i in range(n)][:17], 'metal', 0xb3a898, to=(0, 2, -.5), name='channel').ao = .5; sheet([[P[i] + X[i] * x + N[i] * -.0010 for x in np.linspace(-W[i, 1] - .003, W[i, 1] + .003, 5)] for i in range(16, n)], 'gloss', PIANO, to=(0, 2, -.5), name='channel')
    for sg in (-1, 1):
        rows = []
        for i in range(n): o, c = W[i]; m = max(.001, (o - c)); rows.append([P[i] + X[i] * sg * a + N[i] * b for a, b in ((o - .010, -.060), (o - .001, -.052), (o + .0015, -.030), (o + .0005, -.004), (o - m * .16, .0046), (o - m * .45, .0068), (o - m * .75, .0062), (c + m * .06, .0040), (c, .0002), (c, -.0060))])
        r = np.array(rows); r = np.stack([spline(q, 2) for q in r]); sheet(r, 'soft', HIDE, to=(sg * -1.2, 1.4, -.5), name='spine', smooth=60); stitch(r[2:, 8] + N[2:] * .0004, N[2:]); tube(r[:, -5] + N * .0003, .0010, 'metal', SATIN, n=5)
    # D N R: three ramps, each with a ridged silver lip
    for i, ch in enumerate('DNR'):
        M = on(.046 + i * .0430); w = .0178; V = [(-w, .0185, .0008), (w, .0185, .0008), (w, -.0135, .0120), (-w, -.0135, .0120), (-w, .0185, -.004), (w, .0185, -.004), (w, -.0135, -.004), (-w, -.0135, -.004)]
        p = Part([pt(M, *q) for q in V], [(0, 3, 2, 1), (0, 4, 7, 3), (1, 2, 6, 5), (3, 7, 6, 2)], 'gloss', 0x262422, smooth=20, name='wedge'); outward(p)
        q = [pt(M, x, -.0150 - .0032 * (1 - (x / w) ** 2), .0075) for x in np.linspace(-w - .0004, w + .0004, 9)]; sweep(q, rounded([(-.0048, -.0085), (.0048, -.0085), (.0040, .0062), (-.0040, .0066)], .0018, 2), 'metal', SILVER, up=np.array(M)[:3, 2], name='wedge')
        for k in range(11): x = (k - 5) * .0031; box((x, -.0210 - .0032 * (1 - (x / w) ** 2) + .001, .0072), (.0010, .0014, .0120), 'metal', 0x8d8881, r=.0003, seg=1, M=M)
        legend(ch, .0125, at(M, 0, -.0010, .0084) @ Matrix.Rotation(.337, 4, 'X'), col=LIT if ch == 'D' else WHITE, fat=.02)
    H = on(.1700, 0, .0004); ringed(H, .0110); ribbon([[(-.0050, -.0036), (.0050, -.0036), (0, .0050), (-.0050, -.0036)]], .0010, at(H, 0, 0, .0044), 0xff3a2a); ringed(on(.1965, 0, .0004), .0110, 'LAUNCH', .0036)
    tunnel()


def tunnel():
    """Low, between the footwells: a tray with stitched rails, a cup holder under the bridge, the armrest behind."""
    zs = np.array([.86, .70, .56, .44, .34, .27, .20, .10, 0, -.12, -.30, -.56]); hs = np.array([.300, .325, .355, .392, .428, .450, .462, .470, .476, .480, .480, .480]); ws = np.array([.120, .116, .110, .105, .102, .100, .098, .097, .096, .096, .096, .096]); q = np.linspace(.86, -.56, 40); H, Wd = pchip(zs, hs), pchip(zs, ws)
    for sg in (-1, 1):
        rows = [[(sg * (float(Wd(z)) + a), float(H(z)) + b, z) for a, b in ((.018, FLOOR - float(H(z))), (.016, -.120), (.010, -.050), (.006, -.012), (.001, .003), (-.006, .0085), (-.014, .0085), (-.020, .003), (-.0225, -.008), (-.0235, -.036), (-.030, -.042), (-float(Wd(z)), -.042))] for z in q]
        r = np.array(rows); r = np.stack([spline(v, 2) for v in r]); sheet(r[:, :15], 'soft', HIDE2, to=(sg * .5, 1.2, 0), name='tunnel', smooth=60); sheet(r[:, 14:], 'soft', SUEDE, to=(0, 2, 0), name='tunnel', smooth=60); stitch(r[:, 9] + (0, .0004, 0), (sg * .4, 1, 0)); stitch(r[:, 13] + (0, .0004, 0), (-sg * .3, 1, 0))
    C = Matrix.Translation((0, float(H(.40)) - .040, .40)) @ Matrix.Rotation(-PI / 2, 4, 'X'); lathe([(.046, -.002), (.046, .030), (.0435, .034), (.0405, .032), (.040, .004), (0, .002)], 36, 'trim', DARK, C, name='cup'); lathe([(.0464, .024), (.0464, .028)], 36, 'metal', SATIN, C)
    # armrest: a padded lid with a nose and a seam round it
    n, m = 30, 17; U, V = np.meshgrid(np.linspace(-1, 1, m), np.linspace(-1, 1, n)); z = -.165 + V * .195; wd = .066 - .010 * ease((V - .55) / .45); y = .486 + .050 * (1 - np.abs(U) ** 6) ** .6 * (1 - np.abs(V) ** 10) ** .6
    sheet(np.stack([U * wd, y, z], 2), 'soft', SUEDE, to=(0, 3, 0), name='armrest', smooth=70); [stitch(np.array([(sg * (.0500 - .008 * float(ease((v - .55) / .45))), .5337, -.165 + v * .195) for v in np.linspace(-.86, .86, 40)]), (0, 1, 0)) for sg in (-1, 1)]
    box((0, .515, .036), (.044, .012, .016), 'metal', SATIN, r=.004)
    for sg in (-1, 1): box((sg * .124, .455, -.150), (.022, .075, .034), 'trim', DARK, r=.005, M=None); box((sg * .124, .494, -.150), (.018, .008, .028), 'trim', 0xe02020, r=.0024)


# ------------------------------------------------------------------------------------------------ doors, roof, floor

def belt(z): return float(np.interp(z, [-.6, -.2, .2, .7, 1.3], [.835, .815, .800, .802, .826]))
def xin(z): return float(np.interp(z, [-.6, 0, .6, 1.0, 1.3], [.725, .722, .730, .738, .735]))


SWEEP = pchip([-.62, -.35, .0, .28, .50, .72, 1.3], [.530, .578, .642, .690, .718, .728, .730])        # the long line that climbs forward


def door_x(z, y):
    """How far the lining of the left door stands out into the cabin (its x) at (z, y)."""
    b, c = belt(z), float(SWEEP(z)); live = float(ease((z + .58) / .20) * ease((.98 - z) / .30)); k = y - c
    over = .010 + .010 * bell(y - (b - .030), .024)
    ridge = .050 * live * (math.exp(-(k / .040) ** 2) if k > 0 else math.exp(-(k / .017) ** 2)); low = .018 * live * float(ease((c - .035 - y) / .05)) * float(ease((y - .30) / .12))
    return xin(z) - over - ridge - low + .012 * float(ease((.32 - y) / .12))


def door():
    zs = np.linspace(-.60, 1.30, 50)
    def ys(z): b, c = belt(z), float(SWEEP(z)); return np.concatenate([np.linspace(b - .004, c + .012, 18), np.linspace(c + .008, c - .030, 11)[0:], np.linspace(c - .045, FLOOR + .02, 17)])
    G = np.array([[(xin(z) + .050, belt(z), z), (xin(z) + .016, belt(z) + .008, z), (xin(z) - .004, belt(z) + .004, z)] + [(door_x(z, y), y, z) for y in ys(z)] for z in zs]); k = 3 + 18 + 4
    sheet(G[:, :k + 1], 'soft', SUEDE, to=(0, .9, .1), name='door', smooth=60); sheet(G[:, k:], 'soft', HIDE, to=(0, .7, .1), name='door', smooth=60)
    face = lambda z, y, d=0: np.array((door_x(z, y) - d, y, z)); z = np.linspace(-.50, .60, 60)
    stitch([face(a, belt(a) - .058 - .018 * math.sin((a + .5) * 2.4), .0004) for a in z], (-1, .2, 0), flat=True); tube([face(a, float(SWEEP(a)) - .0015, .0012) for a in np.linspace(-.52, .86, 60)], .0030, 'metal', SATIN, n=6)
    sheet([[face(a, float(SWEEP(a)) + d, .0012) for d in (.046, .038, .030, .022)] for a in np.linspace(-.52, .82, 60)], 'carbon', CARB, to=(0, .9, .1), name='weave')
    # the handle: an orange boomerang before a dark hollow
    path = spline([(.045, .634), (.130, .628), (.250, .640), (.365, .668), (.455, .706), (.500, .738)], 7); n = len(path); t = np.linspace(0, 1, n); wide = np.interp(t, [0, .25, .7, 1], [.003, .0125, .0140, .004]); base = np.array([(door_x(a, b), b, a) for a, b in path]); out = np.interp(t, [0, .12, .5, .88, 1], [.004, .020, .034, .024, .004])
    sweep(base - np.stack([out, out * 0, out * 0], 1), rounded([(-1, -.45), (1, -.45), (1, .45), (-1, .45)], .4, 4), 'soft', ORANGE, up=(-1, .25, 0), scale=lambda u: (float(np.interp(u, t, wide)), float(np.interp(u, t, wide)) * .8), name='handle', smooth=70)
    stitch(base - np.stack([out + wide * .40, -wide * .0, out * 0], 1), (-1, .25, 0), INK); d = rounded([(.075, .640), (.300, .655), (.470, .722), (.360, .728), (.200, .694)], .02, 5); c = d.mean(0)
    sheet([[face(*(c + (q - c) * k_), .0016) for q in [*d, d[0]]] for k_ in (1, .6, .02)], 'soft', DARK, to=(0, .8, .1), name='hollow')
    # the strut below, the window switch, the speaker, the sill
    q = spline([(.505, .725), (.440, .640), (.340, .530), (.235, .425), (.180, .370)], 6); sweep([face(a, b, .014) for a, b in q], rounded([(-.016, -.012), (.016, -.012), (.012, .012), (-.012, .012)], .006, 3), 'soft', DARK, up=(-1, 0, 0), scale=lambda u: .75 + .45 * math.sin(PI * min(1, u * 1.1)), name='strut')
    M = frame(face(.150, .565, .001), (0, .10, 1), (-.30, 1, 0)); M = M if (M.to_3x3() @ Vector((0, 0, 1))).x < 0 else M @ Matrix.Rotation(PI, 4, 'Y'); plate(rounded([(-.046, -.011), (.046, -.013), (.050, .013), (-.042, .011)], .005, 3), .0040, 'gloss', PIANO, at(M, 0, 0, -.001), r=.0010); [box((i * .038 - .018, 0, .0052), (.030, .013, .0060), 'metal', SILVER, r=.0022, M=M) for i in (0, 1)]
    Q = frame(face(.640, .440, .004), (0, 0, 1), (0, 1, 0)); Q = Q if (Q.to_3x3() @ Vector((0, 0, 1))).x < 0 else Q @ Matrix.Rotation(PI, 4, 'Y'); lathe([(.086, -.004), (.086, .004), (.081, .006), (.077, .003)], 44, 'metal', TITAN, Q); lathe([(.079, .0010), (0, .0030)], 12, 'trim', INK, Q); comb(circle(.074, 26), .0080, .0024, lambda v, k_: Q @ Vector((v[0], v[1], .0030 + .0070 * (1 - (v[0] ** 2 + v[1] ** 2) / .0055) + k_)), 'metal', TITAN, thick=.0012)
    sheet([[(.735 - .012 * u, FLOOR + .020 + .115 * float(ease((a + .52) / .16) * ease((1.10 - a) / .34)) * (1 - u), a) if u < 1 else (.610, FLOOR + .006, a) for u in (0, .35, .7, .9, 1)] for a in np.linspace(-.49, 1.12, 34)], 'carbon', CARB, to=(0, 1.2, .1), name='sill', smooth=60)


ROOF = 0x747478


def roof():
    zs = np.linspace(-.60, .335, 34); rx = lambda z: float(np.interp(z, [-.6, -.1, .335], [.575, .612, .632])); ry = lambda z: float(np.interp(z, [-.6, -.1, .335], [1.300, 1.325, 1.320])); rc = lambda z: float(np.interp(z, [-.6, -.1, .335], [1.350, 1.378, 1.362]))
    top = lambda u, z: (u * rx(z), ry(z) + (rc(z) - ry(z)) * (1 - abs(u) ** 2.4), z); us = np.linspace(-1, 1, 57); P = np.array([[top(u, z) for u in us] for z in zs])
    pane = rounded([(.32, .205), (.80, .165), (.86, -.05), (.80, -.340), (.36, -.300)], .055, 7)                       # the glass in the roof part of each door: (share of the width, z)
    hole = lambda m: inside(pane, (abs(m[0]) / rx(m[2]), m[2])); lining = sheet(P, 'soft', 0x8e8e92, to=(0, .5, 0), gone=hole, name='lining'); lining.ao = .35
    for sx in (1, -1):
        c = pane.mean(0); ring = [Vector(top(sx * u, z)) for u, z in pane]; sheet([[top(sx * (c[0] + (u - c[0]) * k), c[1] + (z - c[1]) * k) - np.array([0, d, 0]) for u, z in [*pane, pane[0]]] for k, d in ((1.14, -.0005), (1.10, .0075), (1.02, .0110), (.95, .0085), (.92, -.010))], 'soft', ROOF, to=(0, .5, 0), name='paneframe', smooth=70).ao = .35
        sheet([[top(sx * (c[0] + (u - c[0]) * k), c[1] + (z - c[1]) * k) + np.array([0, .006, 0]) for u, z in [*pane, pane[0]]] for k in (1, .5, .01)], 'glass', 0x20242a, to=(0, .5, 0), name='pane')
        tube(P[:, 0 if sx < 0 else -1] + (0, -.012, 0), .028, 'soft', ROOF, n=12, name='rail')
        # windscreen pillar: suede, a strip of carbon along the glass, one seam
        a, b = Vector((sx * .626, 1.322, .345)), Vector((sx * .752, .842, 1.270)); path = np.array([((a.lerp(b, u) + Vector((sx * .010, .022, .006)) * math.sin(u * PI)))[:] for u in np.linspace(0, 1, 14)])
        up = np.array((-sx * .75, .35, -.55)); sc = lambda t: (1 + .55 * t ** 2, 1 + .45 * t ** 2); sweep(path, rounded([(-.021, -.030), (.021, -.030), (.017, .024), (-.017, .024)], .010, 4), 'soft', SUEDE, up=up, scale=sc, name='pillar')
        T = np.gradient(path, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; U = up - T * (T @ up)[:, None]; U /= np.linalg.norm(U, axis=1)[:, None]; R = np.cross(T, U) * sx; k = np.array([sc(t) for t in np.linspace(0, 1, 14)])
        for q in (-1, 1):
            if (R[7] * q)[0] * sx < 0: sheet(np.stack([path + R * q * .0178 * k[:, :1] + U * d * k[:, 1:] + R * q * .0012 for d in (.012, .002, -.010, -.020)], 1), 'carbon', CARB, to=(0, 1.0, .2), name='pillarweave')
        stitch(path[1:] + U[1:] * (.0243 * k[1:, 1:]), U[1:])
        # the post behind the door, the belt on it, and the thin glazed pillar behind that
        q = np.array([[(sx * (.728 + (.598 - .728) * u + .012 * math.sin(u * PI)), belt(z) - .01 + (1.312 - belt(z)) * u, z - .02 * u) for u in np.linspace(0, 1, 9)] for z in (-.215, -.225, -.290, -.330)]); q[0, :, 0] += sx * .035; sheet(q, 'soft', SUEDE, to=(0, 1.1, .2), name='bpillar', smooth=30)
        sheet([[(sx * x, y, z) for x, y, z in ((.725, .60, z0), (.715, belt(-.4) + .03, z0), (.640, belt(-.4) + .050, z0 - .01))] for z0 in (-.215, -.60)], 'soft', SUEDE, to=(0, 1.1, .2), name='ledge'); tube([(sx * .585, 1.305, -.330), (sx * .640, 1.10, -.60), (sx * .660, .90, -.80)], .020, 'soft', DARK, n=8, name='cpillar')
        box((sx * .690, 1.02, -.262), (.014, .060, .034), 'metal', SATIN, r=.005)
        sweep(spline([(sx * .684, 1.03, -.258), (sx * .672, .80, -.262), (sx * .665, .45, -.262)], 4), rounded([(-.022, -.001), (.022, -.001), (.022, .001), (-.022, .001)], .0005, 1), 'soft', DARK, up=(-sx, 0, 0), name='belt')
        V = Matrix.Translation((sx * .330, 1.327, .268)) @ Matrix.Rotation(-.05, 4, 'X'); box((0, 0, 0), (.330, .014, .095), 'soft', ROOF, r=.0065, seg=3, M=V, name='visor'); stitch(dense([pt(V, x, -.0072, -.038) for x in (-.155, .155)], .05), (0, -1, 0))
    sweep([(x, 1.336 + .022 * (1 - (abs(x) / .63) ** 2.4), .338) for x in np.linspace(-.63, .63, 21)], rounded([(-.030, -.022), (.030, -.022), (.030, .022), (-.030, .022)], .012, 4), 'soft', ROOF, up=(0, 1, 0), name='header')
    # the light over the mirror: a silver surround, four keys, two lenses; and the shoe of the mirror with its sensors
    O = Matrix.Translation((0, 1.351, .205)) @ Matrix.Rotation(PI / 2 + .06, 4, 'X'); plate(rounded([(-.066, -.050), (.066, -.050), (.054, .054), (-.054, .054)], .018, 5), .012, 'metal', SATIN, O, r=.004, seg=3, name='rooflight'); plate(rounded([(-.050, -.034), (.050, -.034), (.042, .040), (-.042, .040)], .012, 4), .0140, 'gloss', PIANO, O, r=.001)
    for i in range(4): box(((i - 1.5) * .0210, -.018, .0155), (.0180, .0140, .0040), 'trim', DARK, r=.0014, M=O); ribbon([[(-.003, 0), (.003, 0)]], .0009, at(O, (i - 1.5) * .0210, -.018, .0177), WHITE)
    for sx in (-1, 1): plate(rounded([(-.017, -.010), (.017, -.010), (.014, .012), (-.017, .012)], .005, 3), .0020, 'glow', 0xb8aa94, at(O, sx * .021, .014, .0135), name='lens_')


def floor():
    sheet([[(x, FLOOR, z) for x in np.linspace(-.75, .75, 21)] for z in np.linspace(-.57, 1.11, 24)], 'soft', 0x4b4b4e, to=(0, 2, 0), name='floor').ao = .6      # in small faces: what is seen of a big one is easily missed
    sheet([[(x, y, z) for x in np.linspace(-.75, .75, 15)] for y, z in ((FLOOR, 1.10), (.22, 1.15), (.30, 1.24), (.45, 1.255), (.60, 1.27), (.815, 1.27))], 'soft', 0x4e4e51, to=(0, .6, 0), name='floor')
    sheet([[(x, y, z) for x in (-.76, 0, .76)] for y, z in ((FLOOR, ZR), (.70, ZR - .02), (.845, ZR - .06), (.875, ZR - .10), (.900, -.98))], 'soft', SUEDE, to=(0, 1.2, 1), name='shelf')     # the wall behind the seats and the shelf over the engine
    for sx in (-1, 1): sweep([(sx * .16, .880, -.67), (sx * .17, .890, -.80), (sx * .20, .898, -.96)], rounded([(-.013, -.001), (.013, -.001), (.013, .001), (-.013, .001)], .0005, 1), 'soft', DARK, up=(0, 1, 0), name='strap'); box((sx * .165, .888, -.70), (.034, .010, .024), 'trim', DARK, r=.003)
    for sx in (1, -1):
        out = rounded([(sx * .150, .16), (sx * .640, .16), (sx * .640, .86), (sx * .150, .92)], .04, 5); plate(out, .010, 'soft', 0x626266, frame((0, FLOOR + .010, 0), (1, 0, 0), (0, 0, 1)), r=.003, name='mat'); tube([(x, FLOOR + .010, z) for x, z in out], .0030, 'soft', ORANGE, n=6, closed=True, name='mat')
    legend('SOLSTICE R', .030, Matrix.Translation((EX, FLOOR + .0125, .30)) @ Matrix.Rotation(PI, 4, 'Y') @ Matrix.Rotation(-PI / 2, 4, 'X'), col=THREAD, slot='soft', shear=.2)
    # pedals: tall plates with level slots
    for x, w, h, y, z, k in ((EX - .110, .056, .175, .150, 1.000, 9), (EX - .005, .072, .100, .175, .965, 5), (EX + .130, .070, .190, .135, 1.030, 9)):
        M = Matrix.Translation((x, FLOOR + y, z)) @ Matrix.Rotation(PI, 4, 'Y') @ Matrix.Rotation(-.50, 4, 'X'); hs = [rounded([(-w * .32, c - .0042), (w * .32, c - .0042), (w * .32, c + .0042), (-w * .32, c + .0042)], .004, 3)[::-1] for c in np.linspace(-h * .38, h * .38, k)]
        plate(rounded([(-w * .46, -h / 2), (w * .46, -h / 2), (w * .52, h / 2), (-w * .52, h / 2)], .012, 4), .006, 'metal', SATIN, M, r=.0015, holes=hs, name='pedal'); plate(rounded([(-w * .42, -h * .46), (w * .42, -h * .46), (w * .42, h * .46), (-w * .42, h * .46)], .01, 2), .002, 'trim', INK, at(M, 0, 0, -.004)); box((0, .02, -.03), (.018, .03, .06), 'trim', DARK, r=.004, M=M)


# ------------------------------------------------------------------------------------------------ seats

SPEC = np.array([(.350, .398, .205, .020), (.325, .424, .222, .030), (.250, .433, .236, .052), (.100, .405, .242, .090), (-.050, .385, .242, .112), (-.165, .400, .236, .120), (-.232, .490, .232, .125), (-.262, .640, .236, .128), (-.290, .790, .246, .112), (-.312, .905, .232, .078), (-.328, .985, .180, .054), (-.341, 1.070, .143, .042), (-.350, 1.160, .132, .034), (-.355, 1.215, .110, .022), (-.360, 1.236, .070, .008)])


class Shape:
    """A seat's surface: u across (-1 .. 1), s along it from the knees (0) to the crown (1), off = how far out."""
    def __init__(o):
        q = SPEC; t = np.concatenate([[0], np.cumsum(np.hypot(np.diff(q[:, 0]), np.diff(q[:, 1])))]); t /= t[-1]; f = np.linspace(0, 1, 241); sm = np.stack([pchip(t, q[:, k])(f) for k in range(4)], 1)
        for _ in range(6): sm[1:-1] = (sm[:-2] + 2 * sm[1:-1] + sm[2:]) / 4
        T = np.gradient(sm[:, :2], axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.stack([T[:, 1], -T[:, 0]], 1); o.N = N if N[20][1] > 0 else -N; o.f, o.q = f, sm

    def at(o, u, s, off=0.0, k=1.0):
        g = lambda A: float(np.interp(s, o.f, A)); w, d = g(o.q[:, 2]), g(o.q[:, 3]); nz, ny = g(o.N[:, 0]), g(o.N[:, 1]); b = abs(u) ** 2.6; lift = d * b + off
        return np.array((math.copysign(w * k * abs(u) ** .92 * (1 + .06 * b), u), g(o.q[:, 1]) + ny * lift, g(o.q[:, 0]) + nz * lift))

    def up(o, s): return np.array((0, float(np.interp(s, o.f, o.N[:, 1])), float(np.interp(s, o.f, o.N[:, 0]))))
    def s_at(o, y): i = 110 + int(np.argmin(abs(o.q[110:, 1] - y))); return o.f[i]


def seat():
    """One piece, narrow at the head: suede, an orange fork on the cushion and an orange loop on the back round smooth leather."""
    o = Shape(); crease = o.f[int(np.argmin(np.hypot(o.q[:, 0] + .195, o.q[:, 1] - .43)))]
    def pad(u, s):
        side = bell(abs(u) - .66, .040) * float(ease((o.s_at(.95) - s) / .05)); e = (1 - abs(u) ** 10) ** .5 * (1 - (2 * s - 1) ** 24) ** .5
        return (.026 - .0085 * side - .012 * bell(s - crease, .012) * (abs(u) < .8) - .0022 * bell(s - o.s_at(.70), .012) * float(ease((.62 - abs(u)) / .2))) * e
    us = np.sign(np.linspace(-1, 1, 31)) * np.abs(np.linspace(-1, 1, 31)) ** .9; ss = np.linspace(0, 1, 74); G = np.array([[o.at(u, s, pad(u, s)) for u in us] for s in ss]); face = lambda u, s, d=.0014: o.at(u, s, pad(u, s) + d)
    sheet(G, 'soft', SUEDE, to=(0, .95, .5), name='pad', smooth=80); sheet([[o.at(u, s, -.020, 1.045) for u in np.linspace(-1, 1, 23)] for s in np.linspace(0, 1, 50)], 'carbon', CARB, to=(0, -.2, -3), name='shell')
    for j in (0, -1): tube(np.array([o.at((-1, 1)[j], s, -.004, 1.012) for s in np.linspace(.01, .99, 80)]), .0080, 'soft', HIDE, n=8, name='piping'); stitch([o.at((-.955, .955)[j], s, pad(.955, s) + .0006) for s in np.linspace(.02, .98, 120)], [o.up(s) for s in np.linspace(.02, .98, 120)], flat=True)
    def strip(path, w, col, d=.0016):
        q = spline(path, 9); T = np.gradient(q, axis=0); L = [face(u, s, d) for u, s in q]; W = np.interp(np.linspace(0, 1, len(q)), *w); rows = []
        for i, (u, s) in enumerate(q):
            a = L[min(i + 1, len(L) - 1)] - L[max(i - 1, 0)]; a /= np.linalg.norm(a); r = np.cross(a, o.up(s)); r /= np.linalg.norm(r); rows.append([L[i] + r * W[i] * k + o.up(s) * h for k, h in ((-.5, -.0030), (-.44, .0008), (0, .0014), (.44, .0008), (.5, -.0030))])
        rows = np.array(rows); sheet(rows, 'soft', col, to=(0, .95, .5), name='flash', smooth=70); U = [o.up(s) for u, s in q]; [stitch(rows[:, j] + np.array(U) * .0008, U, INK if col == ORANGE else THREAD, flat=True) for j in (1, 3)]
    for sg in (-1, 1): strip([(sg * .035, .335), (sg * .075, .280), (sg * .165, .205), (sg * .330, .125), (sg * .455, .060), (sg * .500, .014)], ([0, .3, .7, 1], [.030, .030, .024, .020]), ORANGE)
    lo, hi = o.s_at(.475), o.s_at(.905); m = lambda k: lo + (hi - lo) * k
    half = [(.030, m(0)), (.110, m(.14)), (.270, m(.40)), (.400, m(.68)), (.420, m(.86)), (.310, m(.965))]; strip([(-u, v) for u, v in half] + [(0, m(1))] + half[::-1], ([0, .12, .4, .5, .6, .88, 1], [.026, .020, .018, .022, .018, .020, .026]), ORANGE)
    # the smooth leather inside both
    arm = pchip([.014, .060, .125, .205, .262], [.425, .385, .265, .100, .008]); sheet([[face(u * float(arm(s)), s, .0030 * (1 - abs(u) ** 6) + .0004) for u in np.linspace(-1, 1, 13)] for s in np.linspace(.014, .262, 30)], 'soft', HIDE2, to=(0, .95, .5), name='insert')
    loop = pchip([0.05, .14, .40, .68, .86, .930, .965], [.004, .052, .205, .330, .350, .300, .180]); sheet([[face(u * float(loop(k)), m(k), .0030 * (1 - abs(u) ** 6) + .0004) for u in np.linspace(-1, 1, 13)] for k in np.linspace(.05, .965, 34)], 'soft', HIDE2, to=(0, .95, .5), name='insert')
    for sg in (-1, 1): stitch([face(sg * .55, s, .0004) for s in np.linspace(o.s_at(.93), .97, 40)], [o.up(s) for s in np.linspace(o.s_at(.93), .97, 40)], flat=True); box((sg * .19, FLOOR + .10, .06), (.03, .20, .42), 'trim', DARK, r=.008, name='runner')


def seats():
    with gather() as g: seat()
    for sx in (1, -1): g.copy(Matrix.Translation((sx * EX, 0, 0)))
    for p in g: Part.all.remove(p)


# ------------------------------------------------------------------------------------------------ steering wheel
# Its own frame: x to the driver's right, y up the wheel, z towards the driver. The rim follows the same curve the
# game uses to place the hands (rimOut in js/solstice.js).

RR, TR, FLAT, HUB = .168, .0172, .80, -.0265


def rim_out(th):
    s, c = math.sin(th), math.cos(th); p = 2.0 + .55 * max(0, -c) ** .8; k = (abs(s) ** p + abs(c) ** p) ** (-1 / p); x, y = RR * s * k, RR * c * k; f, w = -RR * FLAT, .012; u = (y - f) / w
    return x, y if u > 1 else f + w * max(0, u + 1) ** 2 / 4


def wheel():
    """Leather rim, flat at the foot; carbon that grows out of the spokes into its lower half; a big plain hub. No buttons."""
    n, m = 176, 20; R = []
    for i in range(n):
        th = i * TAU / n; x, y = rim_out(th); xa, ya = rim_out(th - .004); xb, yb = rim_out(th + .004); l = math.hypot(xb - xa, yb - ya); nx, ny = -(yb - ya) / l, (xb - xa) / l; phi = abs(math.atan2(math.sin(th), math.cos(th))); thumb = bell(phi - 1.02, .20); palm = bell(phi - 1.45, .40); r = TR * (.95 + .09 * palm + .07 * thumb); row = []
        for j in range(m): a = j * TAU / m; u = math.cos(a) * r * (1 + .05 * thumb) - .003 * thumb; row.append((x + nx * u, y + ny * u, math.sin(a) * r * 1.02))
        R.append(row)
    R = np.array(R); C = R.mean(1); deg = lambda i: abs(math.degrees(math.atan2(math.sin(i * TAU / n), math.cos(i * TAU / n)))); wrap = lambda A: np.concatenate([A, A[:1]])
    inner = [j for j in range(m) if math.cos(j * TAU / m) < .28]                                 # the side that looks at the hub, and most of the front
    def ringpart(idx, js, slot, col):
        p = grid(R[np.ix_([i % n for i in idx], [j % m for j in js])], slot, col, name='rim', smooth=60); s = 0
        for f in p.F[::7]: a, b, c = p.V[f[0]], p.V[f[1]], p.V[f[2]]; q = (a + b + c) / 3; s += np.dot(np.cross(b - a, c - a), q - C[np.argmin(((C - q) ** 2).sum(1))])
        if s < 0: p.F = [f[::-1] for f in p.F]
    k = [int(round(d / 360 * n)) for d in (103, 257)]; ringpart(range(k[1] - n, k[0] + 1), range(m + 1), 'soft', HIDE)
    j0, j1 = inner[0], inner[-1]; ringpart(range(k[0], k[1] + 1), range(j0, j1 + 1), 'carbon', CARB); ringpart(range(k[0], k[1] + 1), range(j1, m + j0 + 1), 'soft', HIDE)
    for sg in (-1, 1):
        i = int(round(48 / 360 * n)) * sg % n; tube(C[i] + (R[i] - C[i]) * 1.004, .0009, 'soft', INK, n=5, closed=True); q = R[[(sg * v) % n for v in range(k[0], n // 2 + 1)], j0]; tube(q, .0008, 'soft', INK, n=5)
    # orange thread laced along the inside
    def on_rim(f, a):                                                                            # f: how far round, in points; a: round the tube
        i = int(math.floor(f)); t = f - i; q = R[i % n] * (1 - t) + R[(i + 1) % n] * t; c = C[i % n] * (1 - t) + C[(i + 1) % n] * t; j = a / TAU * m; k = int(math.floor(j)); u = j - k; return c + (q[k % m] * (1 - u) + q[(k + 1) % m] * u - c) * 1.022
    for q in np.arange(-97, 97, 2.1):
        f = q / 360 * n; d = 1.05 / 360 * n
        for a0, a1 in ((f - d, f), (f, f + d)): z0, z1 = (2.42, 2.86) if a0 < f else (2.86, 2.42); tube([on_rim(a0, z0), on_rim((a0 + a1) / 2, (z0 + z1) / 2), on_rim(a1, z1)], .00058, 'soft', THREAD, n=4, caps=False, name='lace')
    # side spokes: a leather shoulder above, carbon below it running into the rim
    top = [(.030, .028, -.022), (.060, .0195, -.016), (.090, .0095, -.008), (.122, .0030, .001), (.150, .0010, .0065), (.163, .0010, .0090)]; mid = [(.034, .010, -.018), (.062, .0060, -.0115), (.092, -.0060, -.004), (.122, -.0190, .003), (.149, -.0300, .0070), (.162, -.0370, .0090)]; low = [(.040, -.036, -.022), (.066, -.0420, -.016), (.094, -.0450, -.010), (.118, -.0500, -.005), (.137, -.0610, .000), (.1475, -.0800, .004)]
    for sg in (-1, 1):
        X = lambda L: spline([(sg * a, b, c) for a, b, c in L], 5); a, b, c = X(top), X(mid), X(low); bow = np.array([0, 0, 1.0])
        G = np.stack([a + (0, -.003, -.018), a + (0, .0005, -.006), a + (0, -.0010, .0010), a * .72 + b * .28 + bow * .0042, a * .30 + b * .70 + bow * .0042, b + bow * .0012], 1); sheet(G, 'soft', HIDE, to=(0, 0, 3), name='spoke', smooth=60)
        G = np.stack([b + bow * .0010, b + bow * .0046, b * .80 + c * .20 + bow * .0072, b * .5 + c * .5 + bow * .0060, b * .18 + c * .82 + bow * .0050, c + bow * .0022, c + (0, .0015, -.006), c + (0, .006, -.018)], 1); sheet(G, 'carbon', CARB, to=(0, .02, 3), name='spoke', smooth=50); tube(b + bow * .0034, .0010, 'soft', INK, n=5)
        # one leg of the V
        l = spline([(sg * .0560, -.060, -.020), (sg * .0490, -.092, -.010), (sg * .0400, -.122, -.001), (sg * .0350, -.134, .003)], 5); r = spline([(sg * .0230, -.070, -.020), (sg * .0170, -.098, -.010), (sg * .0070, -.121, -.001), (sg * .0010, -.134, .003)], 5)
        sheet(np.stack([l + (0, 0, -.016), l + bow * -.002, l * .86 + r * .14 + bow * .0050, l * .5 + r * .5 + bow * .0066, l * .14 + r * .86 + bow * .0050, r + bow * -.002, r + (0, 0, -.016)], 1), 'carbon', CARB, to=(0, -.05, 3), name='spoke', smooth=50)
    H = Matrix.Translation((0, HUB, 0)); lathe([(.050, -.062), (.062, -.046), (.0690, -.028), (.0702, -.010), (.0690, .0010), (.0660, .0075), (.0610, .0112), (.0540, .0134), (.0440, .0144), (.0345, .0142), (.0320, .0122)], 72, 'soft', HIDE, H, name='hub', smooth=60)
    c = np.array([(math.cos(a) * .0590, HUB + math.sin(a) * .0590, .0122) for a in np.linspace(0, TAU, 97)]); tube(c[:-1], .0008, 'soft', INK, n=5, closed=True); stitch(c * [1.022, 1, 1] + (0, 0, -.0006), (0, 0, 1), 0x8c8680, gap=.0056, ln=.0036, r=.0006)
    lathe([(.0322, .0120), (.0318, .0158), (.0300, .0168), (.0284, .0158)], 56, 'metal', SILVER, H, name='hub'); lathe([(.0288, .0150), (.0240, .0172), (.0130, .0186), (0, .0190)], 48, 'gloss', INK, H, name='hub')
    for i, col in ((-1, WHITE), (0, WHITE), (1, ORANGE)): h = .0100 * (.92 - abs(i) * .22); plate([(i * .0050 - .0025 - .0012, -h / 2), (i * .0050 - .0025 + .0012, -h / 2), (i * .0050 + .0025 + .0012, h / 2), (i * .0050 + .0025 - .0012, h / 2)], .0012, 'metal' if i < 1 else 'trim', col, at(H, 0, 0, .0184), name='mark')
    legend('AIRBAG', .0056, at(H, 0, -.0405, .0147), col=0x2a2827, slot='trim')


def column():
    """The column behind the wheel and its stalks: built with the wheel's numbers, but it does not turn."""
    C = Matrix.Translation(WHEEL) @ Matrix(((-1, 0, 0, 0), (0, math.cos(RAKE), math.sin(RAKE), 0), (0, math.sin(RAKE), -math.cos(RAKE), 0), (0, 0, 0, 1)))
    lathe([(.030, -.050), (.043, -.056), (.047, -.075), (.050, -.130), (.055, -.200)], 32, 'soft', DARK, C @ Matrix.Translation((0, -.052, 0)), shape=lambda a: 1 / (abs(math.cos(a)) ** 3.2 + (abs(math.sin(a)) * 1.45) ** 3.2) ** (1 / 3.2), name='column')
    for s, n in ((1, ('wipe', 'power')), (-1, ('lamp', 'blinkl'))):
        q = spline([(s * .040, -.066, -.082), (s * .078, -.076, -.078), (s * .116, -.084, -.074)], 5); tube([pt(C, *v) for v in q], lambda t: .0050 + .0040 * t, 'trim', DARK, n=10, name='stalk'); E = C @ Matrix.Translation((s * .118, -.0845, -.0737)); box((0, 0, 0), (.040, .021, .014), 'trim', DARK, r=.006, seg=3, M=E, name='stalk')
        for i, k in enumerate(n): icon(k, .0088, at(E, (i - .5) * .016, 0, .0072), col=WHITE)
    s = spline([(-.038, -.092, -.074), (-.070, -.106, -.068), (-.092, -.112, -.066)], 4); tube([pt(C, *v) for v in s], .0045, 'trim', DARK, n=8, name='stalk')


def paddle(sg):
    """One end of the long rocker behind the wheel (origin: its pivot, see js/solstice.js). Only its tip shows above the spoke."""
    out = [(-.004, -.052), (.013, -.050), (.020, .000), (.0215, .034), (.0170, .0430), (.0010, .0400), (-.0060, .0100)]; out = rounded(out if sg > 0 else [(-x, y) for x, y in out][::-1], [.006, .006, .02, .005, .005, .005, .02], 4); M = at(Matrix.Identity(4), sg * .004, 0, 0)
    plate(out, .0050, 'metal', 0x54514e, M, r=.0014, seg=3, name='paddle'); F = at(M, sg * .0100, .0290, .0052); ribbon([[(-.0040, 0), (.0040, 0)]] + ([[(0, -.0040), (0, .0040)]] if sg > 0 else []), .0015, F, WHITE)


def cabin():
    """Everything that stays still."""
    dash(); tablet(); console(); column(); roof(); floor(); seats()
    with gather() as d: door()
    d.mirror()
