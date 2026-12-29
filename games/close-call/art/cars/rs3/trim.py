"""The Vorsa RS3's cabin apart from the dashboard: sport seats stitched in green honeycomb, a low piano-black island with a small shift-by-wire nub, four doors
with a line of light behind the pulls, belts with green edges, a split bench and a load bay under the hatch. Tools: art/kit/trim.py; the honeycomb, the lit
pulls and the belt's edges are made here (they hang on the kit's own functions while this car is being built)."""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import trim as T, dash as K

LIME, GLOW, PIANO, SATIN, WHITE = 0xa6e22e, 0xa8ff2a, 0x0b0c0f, 0x9aa1ab, 0xf1f1ee
LOOK = T.Look(hide=0x33373e, hide2=0x40454e, insert=0x3a3f47, thread=LIME, thread2=None, cord=0x14161a, dark=0x15171b, plastic=0x262930, carpet=0x282b31, mat=0x30333a, lining=0x4b4f58,
              accent=('carbon', 0xffffff), bright=('metal', SATIN), glow=GLOW, name='RS 3', badge='RS', pattern=('hex', .0215, .0036))
POST = -.365                                                                       # the middle of the pillar between the doors (body.py: BPOST)
fine_, honey_ = [True], [True]                                                      # separate stitches? any honeycomb at all?


# ------------------------------------------------------------------------------------------------ honeycomb

def cells(uv, R):
    """How far each point lies from the nearest seam of a honeycomb (R: a cell's middle to its corner)."""
    uv = np.asarray(uv, float); w = math.sqrt(3) * R; best = np.full(len(uv), 9.0); mid = np.zeros((len(uv), 2)); j0 = np.round(uv[:, 1] / (1.5 * R))
    for dj in (-1, 0, 1):
        j = j0 + dj; off = (j % 2) * w / 2; i = np.round((uv[:, 0] - off) / w); c = np.stack([i * w + off, j * 1.5 * R], 1); d = np.linalg.norm(uv - c, axis=1); k = d < best; best[k] = d[k]; mid[k] = c[k]
    p = uv - mid; return w / 2 - np.max([np.abs(p @ (math.cos(a), math.sin(a))) for a in (0, PI / 3, 2 * PI / 3)], axis=0)


def seams(L, holes, R, margin=.0035):
    """The seams of a honeycomb inside an outline: starts and ends, cut off where the piece ends."""
    L = np.asarray(L, float); lo, hi = L.min(0), L.max(0); w = math.sqrt(3) * R; E = []
    for j in range(math.floor(lo[1] / (1.5 * R)) - 1, math.ceil(hi[1] / (1.5 * R)) + 2):
        for i in range(math.floor(lo[0] / w) - 1, math.ceil(hi[0] / w) + 2):
            c = np.array((i * w + (j % 2) * w / 2, j * 1.5 * R)); q = [c + R * np.array((math.sin(a), math.cos(a))) for a in (0, PI / 3, 2 * PI / 3, PI)]; E += [(q[k], q[k + 1]) for k in range(3)]
    A, B = np.array([e[0] for e in E]), np.array([e[1] for e in E]); t = np.linspace(0, 1, 9); Q = A[:, None] + (B - A)[:, None] * t[None, :, None]; f = Q.reshape(-1, 2)
    ok = T.within(L, f); ok[ok] = T.away(L, f[ok]) > margin
    for h in holes: g = np.asarray(h, float); ok &= ~T.within(g, f); ok[ok] = T.away(g, f[ok]) > margin
    ok = ok.reshape(len(A), 9); out = []
    for q, k in zip(Q, ok):
        n = np.flatnonzero(k)
        if len(n) > 2: out.append((q[n[0]], q[n[-1]]))
    return np.array(out)


def honeycomb(c, L, holes, R, height):
    """The green thread along the seams. height(uv): how high the leather stands there."""
    E = seams(L, holes, R)
    if not len(E): return
    a, b = E[:, 0], E[:, 1]
    if S.LEVEL < 2 or not fine_[0]:                                                # plain fine lines
        P, N = c.at(a, height(a) + .0009); Q, M = c.at(b, height(b) + .0009); u = N + M; u /= np.linalg.norm(u, axis=1)[:, None]; t = Q - P; w = np.cross(t, u); w /= np.linalg.norm(w, axis=1)[:, None]; r = S.pick(.0011, .00075, .0006)
        V = np.stack([P - w * r, Q - w * r, Q + w * r, P + w * r], 1).reshape(-1, 3); k = np.arange(len(P)) * 4; F = np.concatenate([np.stack([k, k + 1, k + 2], 1), np.stack([k, k + 2, k + 3], 1)]); n = np.cross(V[F[0, 1]] - V[F[0, 0]], V[F[0, 2]] - V[F[0, 0]])
        return T.tris(V, F if n @ u[0] > 0 else F[:, ::-1], 'soft', T.LOOK.thread, smooth=60, name='honeycomb')
    A, B = [], []                                                                  # separate stitches, four to a seam
    for p, q in zip(a, b): n = max(1, round(np.linalg.norm(q - p) / .0054)); s = (np.arange(n) + .5) / n; m = p + (q - p) * s[:, None]; d = (q - p) / np.linalg.norm(q - p) * .0023; A.append(m - d); B.append(m + d)
    A, B = np.concatenate(A), np.concatenate(B); P, N = c.at(A, height(A) + .0003); Q, M = c.at(B, height(B) + .0003); u = N + M; u /= np.linalg.norm(u, axis=1)[:, None]; m = (P + Q) / 2; t = Q - P; ln = np.linalg.norm(t, axis=1)[:, None]; t /= ln; w = np.cross(t, u); r = .00085
    ring = [(1, 0), (0, 1.12), (-1, 0)]; st = ((-.5, -.9, .60), (-.24, .30, 1.04), (.24, .30, 1.04), (.5, -.9, .60)); V = np.stack([m + t * x * ln + w * k * r * g + u * (h * r + z * r * g) for x, h, g in st for k, z in ring], 1); k = np.arange(len(m))[:, None] * 12; F = []
    for i in range(3):
        for j in range(2): x = i * 3 + j; F += [(x, x + 4, x + 1), (x, x + 3, x + 4)]
    return T.tris(V.reshape(-1, 3), (k[:, :, None] + np.array(F)[None]).reshape(-1, 3), 'soft', T.LOOK.thread, smooth=70, name='honeycomb')


_pane, _ribbon, _padbar = T.Cloth.pane, T.ribbon, T.padbar


def pane(c, outline, slot, col, **kw):
    """The kit's pattern piece; inserts of seats and doors become honeycomb: raised cells, green seams."""
    if T.LOOK.pattern[0] != 'hex' or kw.get('name') not in ('seat insert', 'door insert') or slot == 'leather' and kw.get('name') == 'seat pad': return _pane(c, outline, slot, col, **kw)
    _, R, dep = T.LOOK.pattern; L = np.asarray(outline, float); holes = kw.get('holes', ()); size = min(L.max(0) - L.min(0)); e, k, p = kw.get('edge', .006), kw.get('sink', .0016), kw.get('puff', 0.0)
    rim = lambda uv: np.min([T.away(np.asarray(q, float), uv) for q in (L, *holes)], axis=0); height = lambda uv: T.swell(rim(uv), size, e, k, p) + kw.get('lift', 0.0)
    if S.LEVEL == 2: kw = {**kw, 'res': .0046, 'fn': lambda uv: dep * (np.clip(cells(uv, R) / (R * .42), 0, 1) ** .55) * np.clip(rim(uv) / (e * 1.5), 0, 1)}
    q = _pane(c, outline, slot, col, **kw); honeycomb(c, L, holes, R, height) if honey_[0] else None; return q


def ribbon(line, ups, w, slot, col, **kw):
    """Belt webbing, with a green stripe along each edge."""
    p = _ribbon(line, ups, w, slot, col, **kw)
    if abs(w - .046) < 1e-6:
        q = np.asarray(line, float); u = np.asarray(ups, float); s = np.cross(np.gradient(q, axis=0), u); s /= np.linalg.norm(s, axis=1)[:, None]
        for sg in (1, -1): _ribbon(q + s * sg * .0197, ups, .0046, slot, LIME, t=.0019, rows=2)
    return p


def padbar(q, look, *a, **kw):
    """The door pull, lit from behind: a line of light between it and the door."""
    q = np.asarray(q, float); n = len(q); tube(q[n // 8:-(n // 8) or None] + (.0125, 0, 0), .0024, 'glow', GLOW, n=S.pick(3, 4, 6), name='ambient light'); return _padbar(q, look, *a, **kw)


T.Cloth.pane, T.ribbon, T.padbar = pane, ribbon, padbar


# ------------------------------------------------------------------------------------------------ the island

def nub(M):
    """The selector: a small tilting nub, leather over a bright foot, in a six-sided frame, with its letters beside it and a button for park."""
    o = K.ccw(rounded([(-.030, -.044), (.030, -.044), (.040, -.020), (.040, .020), (.030, .044), (-.030, .044), (-.040, .020), (-.040, -.020)], .003, S.pick(1, 2, 4)))
    K.ringband(M, [(K.grow(np.asarray(o), .0012), -.001), (K.grow(np.asarray(o), .0010), .0020), (o, .0030), (K.grow(np.asarray(o), -.0016), .0022)], 'metal', SATIN, name='shifter'); plate(o, .0012, 'gloss', 0x07080a, M, r=.0003, name='shifter')
    X, Y = T.squircle(S.pick(10, 18, 56), .50); st = [(.001, .0170, .0190, .000), (.006, .0160, .0180, .000), (.012, .0150, .0165, -.001), (.021, .0165, .0185, -.003), (.029, .0170, .0195, -.0045), (.0335, .0150, .0170, -.0050), (.0350, .0100, .0115, -.0052), (.0353, .0005, .0005, -.0052)]; B = M @ Matrix.Translation((.010, 0, 0))
    R = np.array([K.on(B, [(x * a, y * b + d, z) for x, y in zip(X, Y)]) for z, a, b, d in spline(np.array(st), S.pick(1, 2, 5))]); i = max(1, int(np.argmin(np.abs(((R - np.array(B.translation)) @ K.up_of(B)).mean(1) - .012)))); far = (B @ Vector((0, 0, .015)))
    for G, slot, col in ((R[i:], 'leather', LOOK.hide), (R[:i + 1], 'metal', SATIN)): p = grid(G, slot, col, wrap=True, name='grip', smooth=70); T.bodied(p, far)
    K.legend('RS', .0085, B @ Matrix.Translation((0, -.0050, .0356)), col=LIME, slot='soft', shear=.2, fat=.02)
    for i, ch in enumerate('RNDS'): K.legend(ch, .0085, M @ Matrix.Translation((-.0225, .0195 - i * .013, .0014)), col=GLOW if ch == 'D' else WHITE)


def island():
    """What lies between the seats: the kit's tunnel with its panel in black glass, and on it the nub, the start button and a few keys."""
    at = (.004, .168); T.tunnel('sport', LOOK.but(accent=('gloss', PIANO), hide2=LOOK.hide), at=at, stick_=None, brake=False, signs=('hold', 'park', 'mirror'), joint=.395, z0=-.56)
    y = S.FLOOR + S.EYE[1] - S.FLOOR - 1.003 + .358 + .0010; M = lambda x, z: T.over(x, y, z); nub(M(.018, .176))
    K.startbutton(M(-.052, .196), .0135, 0x15171b, ('ENGINE', 'START'), ring_=SATIN, halo=GLOW); K.keys(M(-.052, .160), ['', 'esc'][1:], .026, .017, high=.0030, lamps=(), lamp=GLOW)


# ------------------------------------------------------------------------------------------------ everything together

def cabin():
    T.wear(LOOK); q = T.roof(kind='plain', ceil=T.Ceiling(-1.58, 1.338, half=.606), lamp='modern', handles='both')
    for sg in (1, -1): T.pillar(q, sg, foot=(S.XIN - .030, .960, .628))
    fine_[0] = True; T.seat('sport', -S.EYE[0], -1, words='VORSA', keys='electric'); fine_[0] = False; T.seat('sport', S.EYE[0], 1, fine=False); fine_[0] = True
    honey_[0] = S.LEVEL > 0; island(); T.rearseats('bench', z=-1.015, y=.30, top=.56, half=.575, fold=True)
    sd = T.Side(q, -1.935, -1.072, tuck=(.10, -1.10, -1.30), fall=(1.000, -1.935))
    for sx in (1, -1):
        T.door(sx, 'modern', z0=POST + .014, words='RS SPORT', sound='VORSA SOUND'); T.door(sx, 'modern', z0=-1.056, z1=POST - .014, rear=True, sound='VORSA SOUND'); T.sill(sx); T.bpost(sx, q, z=POST)
        T.belt(sx, col=0x202329, post=(S.XIN - .034, 1.108, POST - .010)); T.quarter(sx, sd, window=[(-1.105, 1.005), (-1.440, 1.005), (-1.330, 1.150), (-1.260, 1.250), (-1.125, 1.265)], hook=False)
    T.floor(z0=-1.02); T.pedals('bars', clutch=False); T.loadbay(q, -1.93, -1.24, S.FLOOR + .32, half=.50); T.backlight(q, (1.000, -1.955), w0=.56, w1=.50, half0=.70)
    if not S.LEVEL: Part.all[:] = [p for p in Part.all if p.name not in ('seam', 'speaker', 'piping', 'legend', 'button', 'headrest post') or p.V[:, 2].max() > -.36]   # the light version keeps its small things in front and gives the rest to the doors' skin
