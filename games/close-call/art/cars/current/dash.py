"""The Current GT's dashboard and steering wheel, laid out like that of a real electric sports saloon of 2020 to 2024 (black over limestone beige).

Two wings from door to door with a band of black glass between them. The upper wing, black leather, rises in a flat arch over the instruments: a free
standing, bent pane of glass without a hood. In the band: an air vent at each end, the power button, the small gear selector, the middle screen
and the passenger's. The lower wing, beige, runs down in two arms that frame the middle vents and the sloping touch panel and become the flanks of the
console. On top a stopwatch clock over a loudspeaker. The wheel is round: a round airbag, open frames with four screws, a dial for the driving modes.
Tools: art/kit/dash.py. The numbers in GAME are where the live pictures hang; js/dials/current.js draws them."""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import dash as K
from kit.dash import q, on, at, board, rect

EX, EY, EZ = S.EYE; XI = S.XIN; XE = XI - .014                                                     # XE: where both wings end, just before the doors
COAL, SOOT, BEIGE, PIANO, SATIN, BRIGHT = S.COAL, S.SOOT, S.BEIGE, 0x0b0b0d, S.SATIN, 0xbdbab4        # black leather, black plastic, the beige, glass, two metals
SEWN, SAND = S.SEWN, S.SAND                                                                        # thread in the black and in the beige
NIGHT, DECKED = 0x17171a, 0x4d4b4a                                                                                    # hollows

# ---- where things are. Pairs are (y, z)
TOP, NOSE = .955, .500                                               # crest and front edge of the upper wing
GLASS = ((.8905, .5250), (.7970, .5085))                             # the band of black glass: its top and foot
TILT = math.atan2(GLASS[0][1] - GLASS[1][1], GLASS[0][0] - GLASS[1][0])
D, BEND = board((EX, .9740, .4780), 0, .27), .50                     # the instruments: middle of the pane, and the radius it is bent to
RIM = K.Rim(r=.1745, tube=.0165, sq=2, flat=0, thumb=.45)
FOOT_X = [0, .188, .376, .526, .639, .699, .752]                      # the foot of the windscreen, from the body's own glass
FOOT_Z, FOOT_Y = pchip(FOOT_X, [1.267, 1.255, 1.215, 1.163, 1.119, 1.091, 1.067]), pchip(FOOT_X, [.887, .887, .890, .896, .900, .904, .903])


def bent(P, n=8):
    """An open line through (a, b, radius) with its corners rounded."""
    P = [np.asarray(p, float) for p in P]; out = [P[0][:2]]
    for a, b, c in zip(P, P[1:], P[2:]):
        u, v = a[:2] - b[:2], c[:2] - b[:2]; lu, lv = np.hypot(*u), np.hypot(*v); t = min(b[2], lu * .49, lv * .49); p0, p1 = b[:2] + u / lu * t, b[:2] + v / lv * t
        out += [(1 - w) ** 2 * p0 + 2 * w * (1 - w) * b[:2] + w * w * p1 for w in np.linspace(0, 1, n + 1)]
    return np.array(out + [P[-1][:2]])


# the spine: down the middle of the lower wing, over the vents and the touch panel, to the deck of the console. v: how far along it
SP = bent([(.7970, .5060, 0), (.7930, .4760, .010), (.7845, .4625, .010), (S.DECK, .2030, .034), (S.DECK - .0005, S.SEAM, 0)]); SV = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(SP, axis=0).T))])
def spine(v): return np.interp(v, SV, SP[:, 0]), np.interp(v, SV, SP[:, 1])
def lean(v):
    """Up and towards you, square to the spine: (y, z)."""
    a, b = spine(np.clip(np.asarray(v, float) - .003, 0, SV[-1])), spine(np.clip(np.asarray(v, float) + .003, 0, SV[-1])); y, z = b[0] - a[0], b[1] - a[1]; l = np.hypot(y, z); return -z / l, y / l
def down(y): return float(np.interp(-y, -SP[:, 0], SV))
def hug(x): return .070 * ease((np.abs(x) - .46) / .40)               # how far both ends of the dashboard come round to the people


VENT0, VENT1, PAD0, PAD1, WING = down(.7815), down(.7440), down(.7405), down(.5740), .088
def slope(v, x=0.0, d=0.0):
    """A board lying on the spine: x to the driver's right, y up the slope."""
    (y, z), (a, b) = spine(v), lean(v); return frame((x, float(y + a * d), float(z + b * d)), (-1, 0, 0), (0, float(-b), float(a)))


BAND = lambda x, y=.8432, d=0.0: at(board((x, y, GLASS[1][1] + (y - GLASS[1][0]) * math.tan(TILT) - float(hug(x))), 0, TILT), 0, 0, d)
MID, MATE, SW, SH = BAND(-.0500, d=.0004), BAND(-.3440, d=.0004), .2560, .0880            # middle and passenger's screen
PV = (PAD0 + PAD1) / 2; PAD, PW, PH = slope(PV, 0, -.0016), .1560, .2240                    # the touch panel
CLOCK, CR = board((.0040, .9985, .6120), -.16, .30), .0300                                  # the stopwatch clock: it looks a little towards the driver

EDGE = [(0, .0600), (.070, .0585), (.130, .0510), (.180, .0330), (.212, .0040), (.2225, -.0280), (.217, -.0580), (.195, -.0770), (.165, -.0815), (.130, -.0745), (.090, -.0650), (0, -.0600)]


def pane_edge(n=400):
    """Upper and lower edge of the instruments' glass over its whole width: u, low, high."""
    L = spline(K.mirrored(EDGE), 24, True); A, B = L, np.roll(L, -1, 0); m = L[:, 0].max() * .9995; U = m * np.sin(np.linspace(-PI / 2, PI / 2, n)); out = []
    for u in U:
        k = (A[:, 0] > u) != (B[:, 0] > u); y = A[k, 1] + (B[k, 1] - A[k, 1]) * (u - A[k, 0]) / (B[k, 0] - A[k, 0]); out.append((u, y.min(), y.max()))
    return np.array(out)


PANE = pane_edge(41); PW2 = float(PANE[:, 0].max()); VMID, VH = (PANE[:, 1].min() + PANE[:, 2].max()) / 2, PANE[:, 2].max() - PANE[:, 1].min()
CLOCKPX = 140; PX = (2 * PW2 / VH * 292, 292 + CLOCKPX)                                       # one picture: the pane on top, the clock's face below it on the left
SHARE = CLOCKPX / PX[1]
GAME = dict(dials=[{**K.glass(at(D, 0, VMID), 2 * PW2, VH), 'crop': [0, round(SHARE, 5), 1, 1], 'bend': BEND, 'edge': [[round(float(a), 5) for a in (u, l - VMID, h - VMID)] for u, l, h in PANE]},
                   {**K.glass(CLOCK, 2 * CR, 2 * CR), 'crop': [0, 0, round(CLOCKPX / PX[0], 5), round(SHARE, 5)], 'round': True}],
            screens=[K.glass(MID, SW, SH, show='middle'), K.glass(MATE, SW, SH, show='mate'), K.glass(PAD, PW, PH, show='climate')], rim=RIM.game(), light=1.7)


# ------------------------------------------------------------------------------------------------ the upper wing

def lift(x): return .054 * (.5 + .5 * math.cos(PI * min(1.0, abs(x - EX) / .27)))              # the arch over the instruments
def crest(x): return TOP + lift(x) - .012 * float(ease((abs(x) - .5) / .24))
def nose(x): return NOSE + .105 * float(ease((.235 - abs(x - EX)) / .11)) - float(hug(x))


def upper():
    """Black leather from the foot of the windscreen over the crest to a thin lip above the glass; behind the instruments it falls back."""
    fy, fz = (lambda x: float(FOOT_Y(abs(x)))), (lambda x: float(FOOT_Z(abs(x)))); G0 = GLASS[0]
    def sec(x):
        c, n, k = crest(x), nose(x), lift(x) / .054; b = G0[1] - float(hug(x)); thin = .056 - .020 * k
        return [(fy(x) - .0046, fz(x) + .0040), (c - .010 - .030 * k, n + .27 + .02 * k, .16), (c, n + .036, .030), (c - .013, n, .014), (c - thin, n + .0085, .008), (c - thin - .0015, n + .0230, .006), (G0[0] + .004 + .022 * k, b + .003 + .036 * k, .004), (G0[0] - .001, b + .0006)]
    s, _, _ = K.across(sec, xs=np.unique(np.concatenate([np.linspace(-XE, XE, 19), EX + np.linspace(-.30, .30, 17)]).clip(-XE, XE)), n=q(27, 57, 121), seg=q(1, 2, 5), arc=q(2, 4, 8)); K.defroster(s, -.56, .56, lambda x: fz(x) - .090, .020)
    [K.demister(s, sg * .720, .800, .070, .044) for sg in (1, -1)]
    if S.LEVEL:
        P, N = s.trace([(x, crest(x) - .006, nose(x) + .004) for x in np.linspace(XE * .99, -XE * .99, 150)], q(10, 90, 260)); K.seam(P + N * .0002, N, rows=2, w=.0042, col=0x7a7671)
        for sg in (1, -1):                                          # loudspeakers in the corners, under punched sheet
            K.speaker(s, rounded([(sg * x, z) for x, z in ((.560, .905), (.690, .870), (.705, .950), (.560, 1.000))][::sg], .012, q(1, 3, 6)), mesh=0x35353a, rim_=0x4a4b50)
    chrono(s); s.part('soft', COAL, name='upper wing', smooth=60)
    for sg in (1, -1): cap(np.array([(sg * XE, *p[:2]) for p in bent([(a, b, r) for a, b, *r_ in sec(sg * XE)[1:-1] for r in [r_[0] if r_ else 0]], q(2, 4, 8))]), COAL, sg, (0, -.02, .06), 'upper wing')


def cap(row, col, sg, to=(0, 0, 0), name='end', slot='soft', bulge=.006):
    """The blunt end of a wing: its section closed, a little domed."""
    m = row.mean(0) + to; R = [row] + [np.array([p + (m - p) * k + (sg * bulge * math.sin(k * PI / 2), 0, 0) for p in row]) for k in q((1,), (.12, .5, 1), (.04, .12, .3, .6, 1))]; K.towards(grid(np.array(R), slot, col, name=name, smooth=70), (sg * 3, m[1] + .6, m[2] - 1))


def chrono(s):
    """The clock: a round black case under a visor, on an oval of punched sheet whose front edge falls away in four slots."""
    z0, z1, w = .575, .700, .130; X = np.linspace(-w, w, q(9, 21, 41)); fr = lambda x, k=0.0: z0 + .052 * (abs(x) / w) ** 2.2 + k; dx = .004
    back = [(dx + x, z1 - .018 * (abs(x) / w) ** 2.0) for x in X[::-1] * .86]; o = [(dx + x, fr(x)) for x in X] + back; view = K.top_view(); s.hole(K.ccw(np.array(o)), view, depth=.020, slot='trim', col=NIGHT, roll=.0030)
    up = lambda x, z, d=0.0: (x, crest(0) - .0035 + d - .05 * (z - z0) * (z > z0), z)                                          # the sheet lies almost flat
    st = q(.030, .0070, .0030); gx, gz = np.arange(dx - w, dx + w + st, st), np.arange(z0, z1 + st, st); G = np.array([[up(a, b) for b in gz] for a in gx]); I = np.array([(dx + x, fr(x, .030)) for x in X] + back)
    mids = np.stack(np.meshgrid(gx[:-1] + st / 2, gz[:-1] + st / 2, indexing='ij'), 2); ins = np.array([[inside(I, c) for c in r] for r in mids]); a, b = np.meshgrid(np.arange(len(gx) - 1), np.arange(len(gz) - 1), indexing='ij')
    fan_ = np.array([up(*p) for p in I]); m = fan_.mean(0); K.towards(Part(np.concatenate([fan_ - (0, .0012, 0), [m - (0, .0012, 0)]]), [(i, (i + 1) % len(I), len(I)) for i in range(len(I))], 'trim', 0x2b2b2e, name='speaker'), (0, 3, .6))
    if S.LEVEL: p = K.perforated(G, ins & ((a + b) % 2 == 0), st * .36, .0012, 'trim', 0x38383c, G[:-1, :-1] - (0, 1, 0), name='speaker', smooth=30); p.F = [f for f in p.F if inside(I, p.V[list(f)].mean(0)[[0, 2]])]
    for i in range(q(2, 4, 4)):                                       # the fins between the slots: each lies a little lower and further forward
        k = .029 - i * .0078 * q(2, 1, 1); L = [(dx + x * (.955 + .010 * i), crest(0) - .0045 - .0026 * i - .020 * (abs(x) / w) ** 3 * 0, fr(x, k)) for x in X]; sweep(L, rounded([(-.0021, -.0050), (.0021, -.0050), (.0021, .0006), (-.0021, .0006)], .0008, q(1, 1, 3)), 'trim', 0x46474c, up=(0, 1, 0), name='slots', smooth=40)
    # -- the case and its visor
    n = q(18, 40, 96); r = CR; lathe([(r + .0045, -.030), (r + .0050, .0040), (r + .0040, .0062), (r + .0022, .0066), (r + .0008, .0050), (r + .0004, .0010), (r + .0002, -.0014), (0, -.0014)], n, 'trim', 0x202024, CLOCK, name='clock', smooth=50)
    lathe([(r + .0046, .0056), (r + .0034, .0068), (r + .0022, .0064)], n, 'metal', 0x3c3d42, CLOCK, name='clock'); H = []
    for t in np.linspace(0, 1, q(4, 9, 22)):                           # from the front lip back to the deck: a round shell that sinks and spreads
        R, z, y = (r + .0085) * (1 - .10 * t ** 2), .0165 - .072 * t, -.022 * t ** 1.6; H.append([(math.cos(a) * R * (1.0 + .05 * t), math.sin(a) * R * (1 - .30 * t ** 1.5) + y, z - (.0135 * (1 - math.sin(a)) * (1 - t) if math.sin(a) < 1 else 0)) for a in np.linspace(-.62, PI + .62, q(11, 23, 61))])
    shell = [on(CLOCK, h) for h in H]; I_ = [on(CLOCK, [(x * .90, y * .90, z - .002) for x, y, z in H[0]]), on(CLOCK, [(x * .885, y * .885, -.004) for x, y, z in H[0]])]
    G = np.array([I_[1], I_[0], *shell]); K.towards(grid(G, 'soft', COAL, name='clock', smooth=60), (0, 1.6, .2), None); lid = on(CLOCK, H[-1]); K.towards(Part(np.concatenate([lid, [lid.mean(0)]]), [(i, i + 1, len(lid)) for i in range(len(lid) - 1)], 'soft', COAL, name='clock'), (0, 1.2, 2))
    y0 = crest(0) - .0060; a = np.linspace(0, TAU, q(12, 28, 72) + 1); C = Vector(on(CLOCK, [(0, 0, -.014)])[0]); K.towards(grid(np.array([[(C.x + math.cos(t) * rx, y0 + h, C.z + .004 + math.sin(t) * rz) for t in a] for h, rx, rz in ((0, .0620, .0470), (.0040, .0540, .0400), (.0110, .0455, .0330), (.0210, .0400, .0270), (.0340, .0375, .0200))]), 'soft', COAL, name='clock', smooth=70), (C.x, 1.5, -.5))


# ------------------------------------------------------------------------------------------------ the instruments

def place(u, v=0.0, d=0.0):
    """A board on the bent pane."""
    a = u / BEND; return D @ Matrix.Translation((BEND * math.sin(a), v, BEND * (1 - math.cos(a)))) @ Matrix.Rotation(-a, 4, 'Y') @ Matrix.Translation((0, 0, d))


def cluster():
    """The pane of black glass: no thicker than a finger, a fine bright edge, below it a grey ledge with the warning lamps."""
    E = pane_edge(q(23, 45, 101)); f, t = .0020, .0100; pt = lambda u, v, d: (place(u, v, d - .0016) @ Vector())[:]
    rows = np.array([[pt(u, v, d) for v, d in ((lo + f, 0), (hi - f, 0), (hi - f * .3, -f * .3), (hi, -f), (hi, -t + f), (hi - f, -t), (lo + f, -t), (lo, -t + f), (lo, -f), (lo + f * .3, -f * .3))] if hi - lo > 2.2 * f else [pt(u, (hi + lo) / 2 + s_ * (hi - lo) / 2, d) for s_, d in ((-1, -f), (1, -f), (1, -f), (1, -f), (1, -t + f), (1, -t + f), (-1, -t + f), (-1, -t + f), (-1, -f), (-1, -f))] for u, lo, hi in E])
    grid(rows, 'gloss', PIANO, wrap=True, name='cluster', smooth=40)
    loop = [pt(u, hi, -t * .5) for u, lo, hi in E] + [pt(u, lo, -t * .5) for u, lo, hi in E[::-1]]; L = K.even(loop, q(40, 90, 260), True); ax = np.array([(place(u, 0, 1) @ Vector())[:] for u in (0,)])[0]
    sweep(L, [(-.0014, -.0046), (.0014, -.0046), (.0016, .0030), (.0004, .0044), (-.0012, .0036)], 'metal', SATIN, closed=True, up=K.up_of(D), name='cluster edge', smooth=50)
    # -- the ledge
    E2 = pane_edge(200); low = lambda u: float(np.interp(u, E2[:, 0], E2[:, 1])); U = np.linspace(-.166, .166, q(9, 21, 61)); k = lambda u: float(1 - .80 * ease((abs(u) - .070) / .096)); P = [pt(u, low(u) - .0062 * k(u) + .0006, .0035) for u in U]
    prof = rounded([(-.0075, -.0100), (.0075, -.0100), (.0068, .0040), (.0020, .0100), (-.0045, .0110), (-.0075, .0060)], [.002, .002, .003, .003, .003, .003], q(1, 2, 4)); sweep(P, [(-a, b) for a, b in prof][::-1], 'metal', 0x6c6f75, up=np.array([K.up_of(place(u)) for u in U]), scale=K.per([(k(u), .45 + .55 * k(u)) for u in U]), name='cluster ledge', smooth=40)
    if S.LEVEL:
        for u, n, c in ((-.100, 'tyre', 0x3a3c41), (-.084, 'belt', 0x3a3c41), (-.068, 'esc', 0x3a3c41), (-.052, 'hazard', 0x3a3c41), (.052, 'temp', 0x3a3c41), (.068, 'brake', 0x3a3c41), (.084, 'halt', 0x3a3c41), (.100, 'engine', 0x3a3c41)): K.icon(n, .0070, place(u, low(u) - .0066 * k(u) + .0010, .0128) @ Matrix.Rotation(-.10, 4, 'X'), 0, 0, c, 'trim')
    # -- a dark cowl under it, down to the column
    for t_, w, h, d in ((0, .118, .030, .060),): box((0, -.0800, -.028), (2 * w, h, d), 'trim', 0x26262a, r=.012, seg=q(1, 2, 4), M=D, name='cowl')
    K.column(SOOT, ('light', 'wiper', 'cruise'), tip=0x6c6f75, style='modern')


# ------------------------------------------------------------------------------------------------ the band of glass

def vane(M, w, h, open_=0, deep=.030, slats=2):
    """What lies in an air vent of w by h: darkness, level slats and one broad blade with a bright edge."""
    plate(rect(w + .006, h + .006, .004), .001, 'trim', 0x08080a, at(M, 0, 0, -deep), name='vent')
    for y0, y1, x0, x1 in ((h / 2, h / 2, -w / 2, w / 2), (-h / 2, -h / 2, -w / 2, w / 2)): K.towards(Part(on(M, [(x0, y0, 0), (x1, y0, 0), (x1, y1, -deep), (x0, y1, -deep)]), [(0, 1, 2, 3)], 'trim', 0x131316, name='vent'), on(M, [(0, 0, 0)])[0])
    for x in (-w / 2, w / 2): K.towards(Part(on(M, [(x, -h / 2, 0), (x, h / 2, 0), (x, h / 2, -deep), (x, -h / 2, -deep)]), [(0, 1, 2, 3)], 'trim', 0x131316, name='vent'), on(M, [(0, 0, 0)])[0])
    for i in range(q(3, 9, 13)): box((-w / 2 + w * (i + .5) / q(3, 9, 13), 0, -.021), (.0012, h, .012), 'trim', 0x222226, r=0, M=M, name='slats')
    for sg in (1, -1): box((0, sg * h * .29, -.0085), (w, .0016, .015), 'trim', 0x2b2b30, r=0, M=M @ Matrix.Rotation(-.10, 4, 'X'), name='slats')
    B = at(M, open_ * .0035, 0, -.0040); a = w * .90; plate(rect(a, .0098, .0022), .0050, 'metal', BRIGHT, at(B, 0, 0, -.0030), r=.0014, seg=q(1, 1, 3), name='blade'); plate(rect(a - .0050, .0058, .0012), .0004, 'gloss', 0x1b1b1f, at(B, 0, 0, .0021), r=0, name='blade')


def band():
    """Black glass from door to door, and what is let into it."""
    (y0, z0), (y1, z1) = GLASS; s, _, _ = K.across(lambda x: [(y0 + .003, z0 + .0006 - hug(x)), (y0 - .0005, z0 - hug(x), 0), (y1, z1 - hug(x), 0), (y1 - .006, z1 - .0010 - hug(x))], xs=np.linspace(-XE, XE, 33), n=q(21, 41, 81), seg=1, arc=1)
    W, H = .1080, .0540
    for sg in (1, -1):
        M = s.board((sg * .6540, .8440, .50)); O = rect(W, H, .010, q(2, 4, 8)); s.hole(K.ccw(O), K.Board(M), depth=.006, slot='trim', col=NIGHT, roll=.0010); vane(at(M, 0, 0, -.004), W, H, sg)
        c = -sg; U = bent([(c * -W * .50, H / 2 - .0005, 0), (c * W * .455, H / 2 - .0005, .016), (c * W * .500, -H / 2 + .001, .016), (c * -W * .50, -H / 2 + .001, 0)], q(2, 5, 10)); n = len(U); th = K.per([.55 + .45 * float(ease(i / (n - 1) * 1.5)) for i in range(n)])          # the bright bracket, thin on top and broad at the foot, open towards the middle
        sweep(on(M, U, .0012), rounded([(-.0050, -.0040), (.0050, -.0040), (.0038, .0030), (-.0038, .0030)], .0016, q(1, 2, 4)), 'metal', SATIN, up=K.up_of(M), scale=th, name='vent bracket', smooth=40)
    # -- gear selector: a small bright lever in a dark slot, the key for P beside it
    G = BAND(.1850, .8440); o = rect(.0560, .0520, .0050, q(2, 3, 6)); s.hole(K.ccw(np.asarray(o)), K.Board(G), depth=.004, slot='trim', col=NIGHT, roll=.0008); s.part('gloss', PIANO, name='glass band', smooth=30)
    plate(o, .0010, 'trim', 0x141417, at(G, 0, 0, -.0150), name='selector'); K.ringband(G, [(o, -.0150), (o, .0004), (K.grow(np.asarray(o), .0016), .0014), (K.grow(np.asarray(o), .0028), .0004)], 'trim', 0x2a2a2e, name='selector')
    T = at(G, -.0105, .0010, -.0140); up = np.array(T.to_3x3().col[1]); sweep(on(T, [(0, -.004, 0), (0, -.0020, .012), (0, .0010, .0240), (0, .0025, .0370)]), rounded([(-.0140, -.0060), (.0140, -.0060), (.0140, .0060), (-.0140, .0060)], .0030, q(1, 2, 4)), 'metal', SATIN, up=up, scale=lambda t: (1, 1.05 - .15 * t), name='selector', smooth=40)
    F = at(T, 0, .0062, .0240) @ Matrix.Rotation(-PI / 2 - .14, 4, 'X'); plate(rect(.0180, .0235, .0020), .0012, 'gloss', 0x151518, F, r=.0003, name='selector'); [K.legend(c, .0066, at(F, 0, 0, .0014), 0, y, 0xf2f4f7 if c != 'D' else 0x6cc4ff) for c, y in (('R', .0072), ('N', 0), ('D', -.0072))]
    Q = at(G, .0165, 0, -.0140); plate(rect(.0170, .0440, .0022), .0150, 'gloss', 0x19191c, Q, r=.0012, seg=q(1, 1, 3), name='selector'); K.legend('P', .0100, at(Q, 0, 0, .0153), 0, 0, 0xf2f4f7, fat=.01)
    # -- the power button on the other side of the wheel
    B = BAND(.5660, .8600); n = q(16, 34, 80); lathe([(.0165, -.001), (.0165, .0012), (.0156, .0022), (.0148, .0012)], n, 'metal', 0x5b5d63, B, name='power button'); lathe([(.0148, .0006), (.0143, .0022), (.0120, .0026), (0, .0022)], n, 'gloss', 0x101013, B, name='power button'); K.icon('power', .0120, at(B, 0, 0, .0029), 0, 0, 0xf2f4f7)
    if S.LEVEL:                                                       # joints between the panes
        for x in (.0850, -.1890, -.4900): tube(on(BAND(x, .8437), [(0, -.0465, .0002), (0, .0455, .0002)]), .0006, 'trim', 0x2c2d31, n=4, name='joint')


# ------------------------------------------------------------------------------------------------ the lower wing, its arms and what they frame

def wing():
    """Beige leather: from the door along under the glass, then down beside the vents and the panel to the console, one skin on each side; its outer edge a thick roll."""
    k = q(1, 2, 5); st = []                                          # stations: (inner edge x, v), (outer edge x, v), roll of the inner edge there
    for x in np.linspace(XE, .345, 9 * k + 1): st.append(((x, 0), (x, WING), 1))
    c0, c1, c2 = np.array((.345, WING)), np.array((.166, WING + .006)), np.array((.1515, WING + .165)); K0 = .1045; path = K.even([(.345, 0), (K0, 0), (K0, VENT0 - .001), (.1040, WING + .150)], 200)
    ts = np.linspace(0, 1, 14 * k + 1)[1:]; ins = np.array([path[int(round(199 * (t ** .92)))] for t in ts])
    for c in ((K0, 0), (K0, VENT0 - .001)): ins[np.hypot(*(ins - c).T).argmin()] = c                          # the corners beside the bridge are met exactly
    for t, i in zip(ts, ins):
        o = (1 - t) ** 2 * c0 + 2 * t * (1 - t) * c1 + t * t * c2; st.append((tuple(i), tuple(o), 0 if abs(i[0] - K0) < 2e-4 and i[1] < VENT0 + .004 else 1))
    ox, ix = pchip([WING + .165, PAD1, PAD1 + .06, SV[-1]], [.1515, .1420, S.WAIST + .001, S.WAIST]), pchip([WING + .150, PAD1, PAD1 + .06, SV[-1]], [.1040, .0955, S.WELL + .001, S.WELL])
    for t in np.linspace(0, 1, 11 * k + 1)[1:]: a, b = WING + .165 + (SV[-1] - WING - .165) * t, WING + .150 + (SV[-1] - WING - .150) * t; st.append(((float(ix(b)), b), (float(ox(a)), a), 1))
    ro, so, ri, si = .024, .030, .0060, .0050; do = q([0, .12, .45, 1], [0, .05, .16, .36, .65, 1], [0, .015, .05, .10, .18, .28, .40, .54, .70, .85, 1]); m = q(2, 3, 6); rows = []; line = []
    roll = lambda d, r, s_: -s_ * (1 - math.sqrt(max(0, 1 - (1 - min(1, d / r)) ** 2)))
    for (i, o, w) in st:
        i, o = np.array(i, float), np.array(o, float); L = np.hypot(*(o - i)); u = (i - o) / L; tip = roll(max(0, XE - o[0]) + 0, .020, .012) if o[0] > .6 else 0
        ds = [(-.0, -so - .030)] + [(d * ro, roll(d * ro, ro, so)) for d in do] + [(ro + (L - ro - ri) * j / m, 0) for j in range(1, m)] + [(L - ri * (1 - e), roll(ri * (1 - e), ri, si) * w) for e in q((0, 1), (0, .7, 1), (0, .4, .75, .93, 1))] + ([(L, -si - .010)] if w else [(L, -.0005)])
        pt = []
        for d, h in ds:
            x, v = o + u * d; (y, z), (a, b) = spine(v), lean(v); h = min(h, roll(max(v, 0.0), ri, si)) + tip; pt.append((x, y + a * h, z + b * h - hug(x)))
        rows.append(pt); x, v = o + u * .0185; (y, z), (a, b) = spine(v), lean(v); h = roll(.0185, ro, so) + tip; line.append(((x, y + a * h, z + b * h - hug(x)), (0, a, b)))
    G = np.array(rows); flip = np.array([-1, 1, 1.0])
    for sg in (1, -1):
        g = G if sg > 0 else G * flip; K.towards(grid(g, 'soft', BEIGE, name='lower wing', smooth=65), (0, 1.4, -.3)); cap(g[0], BEIGE, sg, name='lower wing', bulge=.004)
        if S.LEVEL: P = np.array([p for p, _ in line]) * (flip if sg < 0 else 1); N = np.array([n for _, n in line]); K.seam(P + N * .0003, N, rows=2, w=.0040, col=SAND, gap=.0052); [setattr(p, 'C', np.tile(lin(0x85775f), (len(p.V), 1))) for p in Part.all if p.name == 'seam' and p.C[:, 0].max() < .02 and p.V[:, 1].max() < GLASS[1][0]]          # the joint itself: beige in its own shade, not black
    # -- the bridge between them, over the vents, with its small metal clip
    v = np.linspace(0, VENT0 + .0025, q(4, 9, 21)); X = np.linspace(-K0 - .0015, K0 + .0015, q(3, 5, 9)); B = []
    for x in X:
        r = []
        for a_ in v: (y, z), (a, b) = spine(a_), lean(a_); h = max(-si, roll(a_, ri, si) + roll(VENT0 + .0025 - a_, ri, si)) - .0003; r.append((x, y + a * h, z + b * h))
        B.append(r)
    K.towards(grid(np.array(B), 'soft', BEIGE, name='lower wing', smooth=65), (0, 1.4, -.3))
    for w, h_, c, sl in ((.0110, .0016, SATIN, 'metal'),):
        G = []
        for a_ in np.linspace(.001, VENT0 + .001, q(4, 9, 21)): (y, z), (a, b) = spine(a_), lean(a_); h = max(-si, roll(a_, ri, si) + roll(VENT0 + .001 - a_, ri, si)); G.append([(x, y + a * (h + e), z + b * (h + e)) for x, e in ((-w, -.001), (-w, h_ * .7), (-w + .0012, h_), (w - .0012, h_), (w, h_ * .7), (w, -.001))])
        K.towards(grid(np.array(G), sl, c, name='clip', smooth=35), (0, 1.4, -.3))


def middle():
    """Between the arms: two vents in one bright frame with the hazard key between them, the touch panel, and the dark deck with a name plate and a cup holder."""
    v = (VENT0 + VENT1) / 2; M = slope(v, 0, -.0060); h, w = VENT1 - VENT0, .1030; vw, vh = .0800, h - .0125; holes = [rect(vw, vh, .0035, q(1, 3, 6), x=sg * .0545, y=-.0016) for sg in (-1, 1)]
    o = rounded([(-w, -h / 2 - .003), (w, -h / 2 - .003), (w, h / 2), (-w, h / 2)], [.001, .001, .010, .010], q(1, 3, 6)); plate(o, .0050, 'gloss', 0x131316, M, r=.0008, seg=1, holes=[K.ccw(np.asarray(a))[::-1] for a in holes], name='middle vents')
    for sg in (-1, 1): vane(at(M, sg * .0545, -.0016, .0030), vw, vh)
    U = bent([(-w + .0002, -h / 2 - .004, 0), (-w + .0002, h / 2 - .0012, .011), (w - .0002, h / 2 - .0012, .011), (w - .0002, -h / 2 - .004, 0)], q(2, 5, 10)); n = len(U); sweep(on(M, U, .0062), rounded([(-.0026, -.0070), (.0026, -.0070), (.0024, .0010), (-.0024, .0010)], .0009, q(1, 2, 3)), 'metal', SATIN, up=K.up_of(M), scale=K.per([.62 + .38 * max(0.0, math.sin(PI * i / (n - 1))) ** .5 for i in range(n)]), name='vent frame', smooth=40)
    bar_ = on(M, [(-w, -h / 2 - .0022, .0052), (w, -h / 2 - .0022, .0052)]); sweep(bar_, circle(.0011, q(3, 5, 8)), 'metal', SATIN, up=K.up_of(M), name='vent frame')
    H = at(M, 0, -.0016, .0044); plate(rect(.0205, vh, .0020), .0038, 'gloss', 0x1a1a1d, H, r=.0010, seg=q(1, 1, 3), name='hazard key'); K.icon('hazard', .0125, at(H, 0, .001, .0040), 0, 0, 0xff4438)
    # -- the panel: a pane that narrows downwards
    half = (PAD1 - PAD0) / 2; o = rounded([(-.0935, -half), (.0935, -half), (.1020, half), (-.1020, half)], [.003, .003, .002, .002], q(1, 2, 4)); plate(o, .0060, 'gloss', PIANO, slope(PV, 0, -.0082), r=.0008, seg=q(1, 1, 3), name='touch panel')
    # -- the deck: from the foot of the panel round to the level
    V = np.linspace(PAD1 - .004, SV[-1], q(6, 14, 34)); zc = S.SEAM + .0560; vc = SV[-1] - .0560; R = .0385; top = -.0050; G = []
    for a_ in V: (y, z), (a, b) = spine(a_), lean(a_); G.append([(x, y + a * top, z + b * top) for x in np.linspace(-.0975, .0975, 3)])
    flat = [g for g, a_ in zip(G, V) if a_ < vc - R - .014]; ye = float(spine(vc)[0]) + top; ze = flat[-1][0][2]; K.towards(grid(np.array(flat), 'soft', DECKED, name='deck', smooth=50), (0, 1.4, -.3)); O = frame((0, ye - .0040, 0), (-1, 0, 0), (0, 0, 1))
    holed(at(O, 0, 0, .0040), (0, zc), R, (-.0975, S.SEAM - .004), (.0975, ze + .0005), 'soft', DECKED, 'deck'); cup(at(O, 0, zc, .0040), R)
    T = slope(PAD1 + .0215, 0, top + .0004); w = .0560; plate(rounded([(-w - .004, -.0062), (w + .004, -.0062), (w, .0062), (-w, .0062)], .003, q(1, 2, 5)), .0034, 'metal', SATIN, T, r=.0010, seg=q(1, 1, 3), name='name plate'); plate(rounded([(-w + .001, -.0042), (w - .001, -.0042), (w - .003, .0042), (-w + .003, .0042)], .002, q(1, 2, 4)), .0006, 'gloss', 0x141416, at(T, 0, 0, .0033), r=0, name='name plate'); K.legend('Current', .0078, at(T, 0, 0, .0041), 0, 0, 0xc9ccd2, 'metal', shear=.35, space=1.25)


def holed(M, c, R, lo, hi, slot, col, name):
    """A level plate from corner lo to corner hi round a hole at c, with points in between, so that the shade inside the hole does not spread over it."""
    c, lo, hi = (np.asarray(v, float) for v in (c, lo, hi)); a = np.linspace(0, TAU, S.pick(16, 36, 80), endpoint=False); a = np.unique(np.concatenate([a, [math.atan2(y - c[1], x - c[0]) % TAU for x in (lo[0], hi[0]) for y in (lo[1], hi[1])]])); d = np.stack([np.cos(a), np.sin(a)], 1)
    far = np.min(np.where(np.abs(d) < 1e-9, 9.0, np.where(d > 0, hi - c, lo - c) / np.where(np.abs(d) < 1e-9, 1.0, d)), axis=1); near = np.full(len(a), R); rows = [(c + d * (near + (np.maximum(far, near) - near) * k)[:, None], 0.0) for k in S.pick((0, .4, 1), (0, .22, .5, .8, 1), (0, .10, .22, .4, .6, .8, .93, 1))]
    return K.ringband(M, rows, slot, col, name=name, smooth=30, to=(0, 0, .8))


def cup(M, r):
    """A cup holder: a broad satin ring, a dark well, three rubber fingers."""
    n = q(18, 40, 96); lathe([(r * 1.17, -.0004), (r * 1.17, .0020), (r * 1.13, .0036), (r * 1.06, .0040), (r * 1.00, .0026), (r * .975, -.0020)], n, 'metal', SATIN, M, name='cup holder', smooth=50); lathe([(r * .975, -.0015), (r * .95, -.052), (0, -.054)], n, 'trim', 0x141416, M, name='cup holder')
    for i in range(q(0, 3, 3)): A = M @ Matrix.Rotation(i * TAU / 3 + PI / 2, 4, 'Z'); box((r * .88, 0, -.020), (.012, .011, .026), 'soft', 0x2c2c30, r=.003 if S.LEVEL > 1 else 0, seg=2, M=A, name='cup holder')


def under():
    """Below the wing: beige panels that lean away from the knees, the glovebox with its latch, then black down to the bulkhead."""
    e = hug; s, _, _ = K.across(lambda x: [(.7480, .4900 - e(x)), (.7270, .4800 - e(x), .010), (.6850, .5050 - e(x) * .8, .035), (.6350, .5650 - e(x) * .6, .020), (.6280, .5900 - e(x) * .5)], seg=q(1, 2, 5), arc=q(2, 3, 7))
    v = View((0, 0, 1), (0, 1, 0)); v.u = Vector((-1, 0, 0)); K.lid(s, rounded([(.180, .7180), (.690, .7180), (.670, .6440), (.200, .6440)], [.006, .006, .018, .018], q(1, 4, 8)), v, 'soft', BEIGE, name='glovebox'); s.part('soft', BEIGE, name='knee panels', smooth=60)
    M = s.board((-.400, .6900, .49)); plate(rect(.0720, .0200, .0050, q(1, 3, 5)), .0022, 'trim', 0x26262a, at(M, 0, 0, -.0006), r=.0008, name='latch'); plate(rect(.0400, .0130, .0035, q(1, 3, 5)), .0026, 'metal', 0x6c6f75, at(M, .010, 0, .0012), r=.0010, seg=q(1, 1, 3), name='latch')
    K.across(lambda x: [(.6310, .5740 - e(x) * .5), (.6200, .5950 - e(x) * .5, .01), (.6000, .7000, .05), (.5880, .8280), (.5930, 1.030)], seg=q(1, 2, 3), arc=q(1, 2, 4))[0].part('soft', SOOT, name='knee panels', smooth=60)


def cabin():
    """Everything in front of you that stays still."""
    n0 = len(Part.all); upper(); band(); cluster(); wing(); middle(); under(); K.facing([dict(at=p['at'], size=p['size'], rake=p['rake'], yaw=p['yaw']) for p in GAME['screens']]); matt(n0)


# ------------------------------------------------------------------------------------------------ steering wheel

def wheel():
    """Round, in black leather with the mark at twelve o'clock. The airbag, a round bowl with a bright ring, sits lower than the middle of the rim, so that one
    sees the instruments; open frames with four screws on both sides, two bars below with a metal foot, the dial for the driving modes at four o'clock."""
    n0 = len(Part.all); BLACK = 0x474543; RIM.cover([(0, 3.4, 'soft', BLACK), (3.4, 47, 'soft', BLACK), (47, 133, 'soft', BLACK), (133, 180, 'soft', BLACK)], stitch=0x6f6c67); n = q(24, 48, 128); O = Matrix.Translation((0, -.0155, 0))
    lathe([(.0400, -.046), (.0590, -.040), (.0735, -.018), (.0752, -.005), (.0730, .0050), (.0650, .0120), (.0535, .0155)], n, 'soft', BLACK, O, name='hub', smooth=60); lathe([(.0535, .0151), (.0530, .0170), (.0516, .0179), (.0500, .0175), (.0493, .0154)], n, 'metal', SATIN, O, name='hub ring', smooth=50); lathe([(.0493, .0156), (.0478, .0174), (.0320, .0196), (0, .0206)], n, 'soft', BLACK, O, name='airbag', smooth=60)
    bolt(at(O, 0, .0020, .0200), .0180); [K.icon('horn', .0075, at(O, sg * .0355, .0010, .0195) @ Matrix.Diagonal((sg, 1, 1, 1)), 0, 0, 0x77797f, 'trim') for sg in (1, -1)] if S.LEVEL else None
    for sg in (1, -1):
        # -- a black blade along the top of the arm, the open frame under it with its screws, the block of keys inside
        K.arm([(sg * .040, .0430, -.0080, .0085), (sg * .080, .0425, -.0020, .0072), (sg * .120, .0400, -.0005, .0058), (sg * .1570, .0325, -.0010, .0060)], 'soft', BLACK, mirror=False)
        F = [(.0560, .0330), (.1330, .0325), (.1455, .0270), (.1575, .0000), (.1520, -.0085), (.0850, -.0205), (.0560, -.0240)]; r = [.003, .006, .006, .006, .008, .02, .003]; o = np.asarray(rounded(K.ccw([(sg * x, y) for x, y in F]), r if sg > 0 else r[::-1], q(1, 3, 6))); i = K.grow(o, -.0038); M = Matrix.Translation((0, 0, -.0080))
        plate(o, .0030, 'trim', 0x1b1b1e, at(M, 0, 0, -.0030), name='spoke'); K.ringband(M, [(o, -.0060), (o, .0088), (K.grow(o, -.0009), .0100), (K.grow(o, -.0029), .0100), (i, .0090), (i, -.0002)], 'metal', SATIN, name='spoke frame', smooth=35)
        for x, y in ((.1375, .0258), (.0870, .0278), (.1485, -.0012), (.0960, -.0132)): Q = at(M, sg * x, y, .0068); lathe([(.0043, -.0060), (.0041, .0024), (.0034, .0034), (.0028, .0034)], q(8, 16, 36), 'metal', SATIN, Q, name='screws'); lathe([(.0029, .0032), (.0025, .0018), (0, .0018)], q(6, 12, 24), 'metal', 0x2f2e2d, Q, shape=(lambda a: 1 - .14 * (math.cos(a * 6) < 0)) if S.LEVEL == 2 else None, name='screws')
        b = rounded(K.ccw([(sg * x, y) for x, y in ((.0600, .0215), (.1280, .0210), (.1370, .0130), (.1325, -.0035), (.0800, -.0110), (.0600, -.0130))]), .004, q(1, 3, 6)); plate(b, .0100, 'trim', 0x302f2f, M, r=.0016, seg=q(1, 2, 4), name='keys'); T = at(M, 0, 0, .0101)
        if S.LEVEL: [tube(on(T, l), .0004, 'trim', 0x08080a, n=4, name='keys') for l in ([(sg * .0960, -.0068, 0), (sg * .0960, .0203, 0)], [(sg * .0752, .0066, 0), (sg * .0960, .0066, 0)], [(sg * .1165, -.0040, 0), (sg * .1165, .0203, 0)])]
        plate(rect(.0162, .0176, .0026, q(1, 2, 5)), .0010, 'gloss', 0x0c0c0e, at(T, sg * .1062, .0078, -.0004), name='roller'); r = q(10, 22, 52); Z = np.linspace(-.0066, .0066, q(2, 7, 15)); lathe([(0, Z[0])] + [(.0080 - (.0005 if k % 2 else 0), z) for k, z in enumerate(Z)] + [(0, Z[-1])], r, 'metal', 0x65625e, at(T, sg * .1062, .0078, -.0030) @ Matrix.Rotation(PI / 2, 4, 'Y'), shape=(lambda a: 1 + .035 * (round(a * r / TAU) % 2)) if S.LEVEL else None, name='roller', smooth=22)
        [K.icon(k, .0072, at(T, sg * x, y, .0003), 0, 0, 0xeef1f5) for x, y, k in (((.1255, .0085, 'voice'), (.0855, .0134, 'star'), (.0855, -.0008, 'battery')) if sg < 0 else ((.1255, .0085, 'cruise'), (.0855, .0134, 'phone'), (.0855, -.0008, 'back')))]
        # -- one of the two bars below
        K.arm([(sg * .0300, -.0750, -.0140, .0105), (sg * .0272, -.1010, -.0070, .0094), (sg * .0208, -.1340, -.0020, .0080), (sg * .0150, -.1640, -.0010, .0072)], 'soft', 0x55534f, mirror=False)
    f = rounded([(-.0185, -.1700), (.0185, -.1700), (.0140, -.1450), (.0100, -.1420), (-.0100, -.1420), (-.0140, -.1450)], [.004, .004, .003, .003, .003, .003], q(1, 2, 5)); plate(f, .0050, 'metal', SATIN, Matrix.Translation((0, 0, .0006)), r=.0014, seg=q(1, 2, 3), name='spoke foot'); [lathe([(.0032, .0050), (.0030, .0062), (.0025, .0062), (.0021, .0052), (0, .0052)], q(8, 14, 32), 'metal', 0x5b5955, at(Matrix(), sg * .0112, -.1622, .0004), name='screws') for sg in (1, -1)]
    # -- the dial for the driving modes on its short arm
    W = Matrix.Translation((.0920, -.0680, -.0030)); sweep([(.0480, -.0485, -.0200), (.0700, -.0570, -.0130), (.0890, -.0665, -.0080)], rounded([(-.0085, -.0065), (.0085, -.0065), (.0085, .0050), (-.0085, .0050)], .003, q(1, 2, 4)), 'trim', 0x2c2b2b, up=(0, 0, 1), name='mode dial'); lathe([(.0150, -.0120), (.0165, -.0060), (.0165, .0040)], q(16, 32, 72), 'trim', 0x2c2b2b, W, name='mode dial')
    K.ridged(W, .0168, .0036, .0125, 44, 'metal', 0x5a5753, h=.03, name='mode dial'); lathe([(.0164, .0124), (.0156, .0134), (.0145, .0128), (.0140, .0112), (0, .0112)], q(16, 34, 80), 'trim', 0x1c1b1b, W, name='mode dial'); X = at(W, 0, 0, .0115); lathe([(.0076, -.0002), (.0072, .0014), (0, .0018)], q(12, 24, 56), 'trim', 0x302f2f, X, name='mode dial')
    if S.LEVEL:
        for a in np.arange(12) * TAU / 12:
            if abs(math.sin(a)) < .8: K.bar(X @ Matrix.Rotation(a, 4, 'Z'), .0112, 0, .0010, .0030, 0xe6e9ee)
        K.legend('DRIVE', .0041, X, 0, .0106, 0xeef1f5); K.legend('MODE', .0041, X, 0, -.0106, 0xeef1f5)
    matt(n0)


def matt(n0):
    """The dark plastics of this car are matt: in the game that is the slot 'soft' (a touch lighter and warmer there, for nothing shines on them)."""
    for p in Part.all[n0:]:
        if p.slot == 'trim': p.slot = 'soft'; k = p.C.max(1, keepdims=True); p.C = np.where(k > .0085, p.C * (1.62, 1.55, 1.46), p.C)


def bolt(M, h):
    """The game's own badge for this car: a bolt in a ring, as on nose and wheels."""
    n = q(16, 32, 72); lathe([(h * .98, 0), (h * .98, .0009), (h * .90, .0014), (h * .82, .0009), (h * .82, .0002), (0, .0002)], n, 'metal', 0xc3c8d0, M, name='badge'); lathe([(h * .82, .0006), (0, .0006)], n, 'gloss', 0x17171a, M, name='badge')
    Z = [(.10, .62), (-.34, -.08), (-.04, -.08), (-.12, -.62), (.34, .10), (.04, .10)]; plate(K.ccw([(x * h, y * h) for x, y in Z]), .0014, 'metal', 0xd5d9df, M, r=0, name='badge')
