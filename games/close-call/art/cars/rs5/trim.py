"""The Vorsa RS5's cabin behind the dashboard: a two plus two in black leather, quilted in honeycomb with blue thread, bucket seats in carbon shells, a high console in
carbon and brushed aluminium with a broad, upright gear lever, two long doors with a line of blue light, belts with blue edges, two shaped seats in the rear.
Pieces from art/kit/trim.py; the honeycomb (first made for the RS3), the console and the lever are made here."""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import trim as T, dash as K
from kit.trim import key, ring, rect, over, cups, armbox, tunnelsides, traywell, arc, wide, word, best, bodied

BLUE, GLOW, PIANO, SATIN, WHITE = 0x3f86ff, 0x62a6ff, 0x0b0c0f, 0x9aa1ab, 0xe9edf4
LOOK = T.Look(hide=0x45464b, hide2=0x515359, insert=0x4b4d53, insert_slot='leather', thread=0x4a8cf0, thread2=None, cord=0x14161a, dark=0x15171b, plastic=0x262930, carpet=0x313237, mat=0x3a3b41, lining=0x75767b,
              accent=('carbon', 0xffffff), bright=('metal', SATIN), glow=GLOW, name='VORSA', badge='RS5', pattern=('hex', .0250, .0050))
E = S.EYE[2]
DECK = .592                                                   # height of the console at the lever
LEVER = (.0, .150)                                            # where the lever stands (x, z)
DOOR = (-.500, .900)                                          # rear and front end of the doors, as cut in body.py
CREASE, ROOF_Z, SHELF_Y = E - .770, -.78, .935                # crease of the rear seats, end of the roof lining, height of the parcel shelf
GLASS = (.945, -1.680)                                        # foot of the rear window (y, z)
fine_, honey_ = [True], [True]                                # separate stitches? any honeycomb at all?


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
    """The blue thread along the seams. height(uv): how high the leather stands there."""
    E = seams(L, holes, R)
    if not len(E): return
    a, b = E[:, 0], E[:, 1]
    if S.LEVEL < 2 or not fine_[0]:                                                # plain fine lines
        P, N = c.at(a, height(a) + .0009); Q, M = c.at(b, height(b) + .0009); u = N + M; u /= np.linalg.norm(u, axis=1)[:, None]; t = Q - P; w = np.cross(t, u); w /= np.linalg.norm(w, axis=1)[:, None]; r = S.pick(.0011, .00060, .0006)
        V = np.stack([P - w * r, Q - w * r, Q + w * r, P + w * r], 1).reshape(-1, 3); k = np.arange(len(P)) * 4; F = np.concatenate([np.stack([k, k + 1, k + 2], 1), np.stack([k, k + 2, k + 3], 1)]); n = np.cross(V[F[0, 1]] - V[F[0, 0]], V[F[0, 2]] - V[F[0, 0]])
        return T.tris(V, F if n @ u[0] > 0 else F[:, ::-1], 'soft', T.LOOK.thread, smooth=60, name='honeycomb')
    A, B = [], []                                                                  # separate stitches, four to a seam
    for p, q in zip(a, b): n = max(1, round(np.linalg.norm(q - p) / .0054)); s = (np.arange(n) + .5) / n; m = p + (q - p) * s[:, None]; d = (q - p) / np.linalg.norm(q - p) * .0023; A.append(m - d); B.append(m + d)
    A, B = np.concatenate(A), np.concatenate(B); P, N = c.at(A, height(A) + .0018); Q, M = c.at(B, height(B) + .0018)   # (the leather's mesh does not reach the bottom of its grooves)
    u = N + M; u /= np.linalg.norm(u, axis=1)[:, None]; m = (P + Q) / 2; t = Q - P; ln = np.linalg.norm(t, axis=1)[:, None]; t /= ln; w = np.cross(t, u); r = .00095
    ring = [(1, 0), (0, 1.12), (-1, 0)]; st = ((-.5, -.9, .60), (-.24, .30, 1.04), (.24, .30, 1.04), (.5, -.9, .60)); V = np.stack([m + t * x * ln + w * k * r * g + u * (h * r + z * r * g) for x, h, g in st for k, z in ring], 1); k = np.arange(len(m))[:, None] * 12; F = []
    for i in range(3):
        for j in range(2): x = i * 3 + j; F += [(x, x + 4, x + 1), (x, x + 3, x + 4)]
    return T.tris(V.reshape(-1, 3), (k[:, :, None] + np.array(F)[None]).reshape(-1, 3), 'soft', T.LOOK.thread, smooth=70, name='honeycomb')


_pane, _ribbon = T.Cloth.pane, T.ribbon


def pane(c, outline, slot, col, **kw):
    """The kit's pattern piece; inserts of seats and doors become honeycomb: raised cells, blue seams."""
    if T.LOOK.pattern[0] != 'hex' or kw.get('name') not in ('seat insert', 'door insert') or slot == 'leather' and kw.get('name') == 'seat pad': return _pane(c, outline, slot, col, **kw)
    _, R, dep = T.LOOK.pattern; L = np.asarray(outline, float); holes = kw.get('holes', ()); size = min(L.max(0) - L.min(0)); e, k, p = kw.get('edge', .006), kw.get('sink', .0016), kw.get('puff', 0.0)
    rim = lambda uv: np.min([T.away(np.asarray(q, float), uv) for q in (L, *holes)], axis=0); height = lambda uv: T.swell(rim(uv), size, e, k, p) + kw.get('lift', 0.0)
    if S.LEVEL == 2: kw = {**kw, 'res': .0046, 'fn': lambda uv: dep * (np.clip(cells(uv, R) / (R * .42), 0, 1) ** .55) * np.clip(rim(uv) / (e * 1.5), 0, 1)}
    q = _pane(c, outline, slot, col, **kw); honeycomb(c, L, holes, R, height) if honey_[0] else None; return q


def ribbon(line, ups, w, slot, col, **kw):
    """Belt webbing, with a blue stripe along each edge."""
    p = _ribbon(line, ups, w, slot, col, **kw)
    if abs(w - .046) < 1e-6:
        q = np.asarray(line, float); u = np.asarray(ups, float); s = np.cross(np.gradient(q, axis=0), u); s /= np.linalg.norm(s, axis=1)[:, None]
        for sg in (1, -1): _ribbon(q + s * sg * .0197, ups, .0046, slot, BLUE, t=.0019, rows=2)
    return p


T.Cloth.pane, T.ribbon = pane, ribbon


# ------------------------------------------------------------------------------------------------ the console

def selector(M):
    """A conventional lever, but broad: a slot between brushed plates, a sewn collar, an upright grip in leather with a cheek of aluminium on each side and RS on its brow."""
    o = rect(.0900, .1360, .0140, n=7); key(M, o, .0034, 'gloss', PIANO, .0010, name='shifter'); ring(M, o, .0013, *LOOK.bright, z=.0026, name='shifter')
    # the collar: three soft folds that narrow towards the grip
    n = S.pick(12, 24, 64); C = M @ Matrix.Translation((.0060, -.0040, .0030)); X, Y = T.squircle(n, .55); rows = [(.0000, .0260, .0480), (.0060, .0265, .0470), (.0100, .0225, .0400), (.0150, .0235, .0395), (.0190, .0190, .0320), (.0240, .0198, .0310), (.0290, .0150, .0240), (.0360, .0130, .0210)]
    rows = spline(np.array(rows), S.pick(1, 2, 4)); G = np.array([K.on(C, [(x * a, y * b, z) for x, y in zip(X, Y)]) for z, a, b in rows]); bodied(grid(G, 'leather', 0x24272d, wrap=True, name='gaiter', smooth=70), (C @ Vector((0, 0, .012)))[:])
    H = C @ Matrix.Translation((0, 0, .0300)) @ Matrix.Rotation(.16, 4, 'X')
    # the grip: an upright, broad head that leans back towards the hand
    st = [(.000, .0130, .0205, .000), (.008, .0145, .0230, .000), (.022, .0185, .0290, -.001), (.040, .0225, .0345, -.003), (.058, .0245, .0370, -.005), (.072, .0240, .0360, -.0065), (.082, .0205, .0320, -.0075), (.0875, .0140, .0230, -.0080), (.0890, .0006, .0010, -.0082)]
    X, Y = T.squircle(n, .62); st = spline(np.array(st), S.pick(1, 3, 6)); R = np.array([K.on(H, [(x * a, y * b + d, z) for x, y in zip(X, Y)]) for z, a, b, d in st]); bodied(grid(R, 'leather', 0x45464b, wrap=True, name='grip', smooth=70), (H @ Vector((0, -.003, .045)))[:])
    for sg in (-1, 1):  # cheeks of brushed metal
        F = H @ frame((sg * .0232, -.0040, .0480), (0, sg, 0), (0, 0, 1)); q = rounded([(-.0240, -.0260), (.0240, -.0260), (.0290, .0120), (.0200, .0240), (-.0200, .0240), (-.0290, .0120)], [.010, .010, .012, .010, .010, .012], S.pick(1, 3, 7)); plate(K.ccw(q), .0034, *LOOK.bright, F @ Matrix.Translation((0, 0, -.0010)), r=.0009, seg=S.pick(1, 1, 3), name='grip')
    B = H @ Matrix.Translation((0, -.0080, .0884)) @ Matrix.Rotation(-.03, 4, 'X'); key(B, rect(.0300, .0190, .0050, n=5), .0016, 'gloss', PIANO, .0005, name='grip'); K.legend('RS', .0110, B @ Matrix.Translation((0, 0, .0018)), col=WHITE, shear=.2, fat=.02)
    if S.LEVEL:                                                # a seam down the back of the grip
        P = np.array([(H @ Vector((0, -b + d - .0002, z)))[:] for z, a, b, d in st if .010 < z < .076]); U = np.tile(np.array(H.to_3x3() @ Vector((0, -1, .1))), (len(P), 1)); K.thread(P, U, LOOK.thread) if len(P) > 3 else None
    for i, ch in enumerate('PRND'): word(ch, .0082, M @ Matrix.Translation((-.0350, .0330 - i * .0190, .0036)), 'glow', GLOW if ch == 'D' else WHITE)


def console():
    """The high console: leather sides with a padded rail, a deck of carbon between two aluminium lines; from the front: a tray, the lever, start and mode keys, two cup holders, the armrest."""
    w, z0, z1 = .0980, E - .460, .640; at = LEVER; slope = .13; deck = lambda z: DECK + slope * (np.maximum(z, E) - at[1]); zf = .345; ang = math.atan(slope); W = 2 * w
    tunnelsides(deck, z0, z1, LOOK, split=at[1] + .02, w=w, foot=.150, rail=(.0270, .0085)); O = over(0, DECK, at[1], ang); L = lambda z: (z - at[1]) / math.cos(ang); a0, a1, ay = E - .32, E - .035, DECK + .072
    back, front = L(a1 - .004), L(zf + .030); tr = rect(W - .036, .072, .014, 0, L(zf - .044), n=6); cz = L(a1 + .062); cup = [(-.0425, cz), (.0425, cz)]; holes = [arc(x, y, .0362, 0, TAU, S.pick(12, 24, 60) + 1)[:-1] for x, y in cup]
    plate(rounded([(-w - .001, back), (w + .001, back), (w + .001, front), (-w - .001, front)], .002, 1), .0042, *LOOK.accent, O @ Matrix.Translation((0, 0, -.0035)), r=.0008, holes=[np.asarray(h)[::-1] for h in (tr, *holes)], name='console panel')
    for sg in (-1, 1): sweep([(O @ Vector((sg * (w - .0012), v, .0006)))[:] for v in wide(back, L(z1 - .02), S.pick(3, 8, 20))], [(-.0034, -.0010), (.0034, -.0010), (.0034, .0012), (.0024, .0020), (-.0024, .0020), (-.0034, .0012)], *LOOK.bright, up=K.up_of(O), name='console line', smooth=30); tube([(O @ Vector((sg * (w + .0305), v, -.0125)))[:] for v in wide(back, L(z1 - .02), S.pick(3, 8, 20))], .0011, 'glow', BLUE, n=S.pick(3, 4, 5), name='ambient light')
    cups(O @ Matrix.Translation((0, 0, .0006)), LOOK, cup, .0355, plate_=False, depth=.054, light=True); traywell(O, tr, LOOK, .020)
    selector(O @ Matrix.Translation((-.0200, 0, .0006)))
    Q = O @ Matrix.Translation((.0600, 0, .0008)); K.startbutton(Q @ Matrix.Translation((0, .0400, 0)), .0165, 0x17191e, ('START', 'STOP'), ring_=SATIN, halo=BLUE)
    [T.keys(Q @ Matrix.Translation((0, y, 0)), LOOK, (k,), w=.0320, h=.0230, lit=(0,) if k == 'hold' else ()) for y, k in ((.0040, 'hold'), (-.0220, 'park'), (-.0480, 'boot'))]
    if S.LEVEL: M = O @ Matrix.Translation((-.0080, L(at[1] - .0920), .0009)); plate(rect(.0520, .0100, .0016), .0010, *LOOK.bright, M, r=.0003, name='plaque'); K.legend('VORSA RS5', .0066, M @ Matrix.Translation((0, 0, .0012)), col=0x15171b, slot='soft', shear=.16)
    armbox(a0, a1, ay, float(deck(a0)) - .02, w=w + .010, look=LOOK.but(pattern=('diamond', .046, .054, .0050)), quilted=bool(S.LEVEL)); box((0, float(deck(z0)) - .05, (z0 + a0) / 2), (W, .10, a0 - z0 + .02), 'leather', LOOK.hide, r=.010, seg=2, name='tunnel end')


def cabin():
    """Everything but the dashboard and the steering wheel."""
    n = len(Part.all); T.wear(LOOK); q = T.roof(kind='plain', ceil=T.Ceiling(ROOF_Z, S.HEADER[1] - .050), lamp='modern'); [T.pillar(q, sg) for sg in (1, -1)]
    fine_[0] = True; T.seat('bucket', -S.EYE[0], -1, words='RS5'); fine_[0] = False; T.seat('bucket', S.EYE[0], 1, words='RS5', fine=False); console()
    honey_[0] = S.LEVEL > 0; T.rearseats('buckets', z=CREASE, y=.275, top=.440, half=.560, depth=.400, rest=False, fine=False); honey_[0] = True; fine_[0] = True
    side = T.Side(q, GLASS[1] - .02, DOOR[0], tuck=(.085, -.62, -.94), fall=GLASS)
    for sx in (1, -1):
        T.door(sx, 'modern', z0=DOOR[0], z1=DOOR[1], words='RS SPORT', sound='VORSA SOUND'); T.sill(sx); T.belt(sx, col=0x202329, post=(S.XIN - .030, 1.050, -.560))
        T.quarter(sx, side, window=[(-.575, S.BELT + .046), (-1.215, S.BELT + .046), (-.900, 1.190), (-.575, 1.250)], armrest=.570, belt_=(-.560, 1.050), hook=False)
    T.backlight(q, GLASS, w0=.52, w1=.45, half0=.640); T.shelf(GLASS[1] - .02, CREASE - .150, SHELF_Y, .640, half0=.640, kind='felt')
    T.floor(z0=-1.02); T.pedals('bars', clutch=False)
    if not S.LEVEL:                                            # the smallest version: no seams, piping and loudspeakers behind the front seats; the body's skin gets those triangles
        for p in [p for p in Part.all[n:] if p.name in ('seam', 'piping', 'speaker', 'seat pocket', 'headrest posts') and float(np.mean([v[2] for v in p.V])) < E - .40]: Part.all.remove(p)
