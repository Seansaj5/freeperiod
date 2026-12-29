"""The Cove 92's cabin behind the dashboard: velour sports seats in magenta and grey with a woven zigzag, violet-grey doors, a slim aluminium
stick, a handbrake with a T-shaped grip, two small seats under the big rear window. Tools: art/kit/trim.py; the zigzag cloth and the handbrake
are made here.
"""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import trim as T

LOOK = T.Look(hide=0x6b616f, hide2=0x857a88, insert=0xa02c58, thread=0xff7898, thread2=None, cord=0xa02c58, dark=0x1f1b22, plastic=0x3c3540, carpet=0x3d3540, mat=0x4a414d, lining=0x8b818c,
              accent=('trim', 0x2b2836), bright=('metal', 0xc3c8d0), glow=0x7dffe6, name='COVE', badge='92', pattern=('zigzag',))
DECK = .505                                              # height of the console beside the stick
LEVER = dict(at=(.004, DECK + .037, .072), len=.128)     # pivot of lever() in the car, and from there to the middle of the knob
DOOR_Z = -.622                                           # rear edge of the doors (body.py: POST)
ROOF_Z, REAR_Z, SHELF_Y = -.56, -.90, .885               # end of the roof lining, crease of the rear seats, height of the parcel shelf
GLASS = (.930, -1.44)                                    # foot of the rear window (y, z)


# ------------------------------------------------------------------------------------------------ zigzag cloth

# one repeat of the weave, .060 high: middle, half thickness, colour
WEAVE, PITCH, AMP, WAVE = [(.0000, .0066, 0x8a8190), (.0135, .0019, 0xff86a4), (.0205, .0011, 0x3fcfbd), (.0335, .0040, 0x4c1c34), (.0425, .0014, 0xc9c0cc)], .060, .0098, .0400
FINE = [(.0000, .0007, 0xb0a6b6), (.0074, .0004, 0x5c5262), (-.0074, .0004, 0x5c5262), (.0268, .0005, 0xd8467c), (.0335, .0006, 0x7c3054), (.0480, .0005, 0xd8467c)]   # single threads, for the finest version only
_fill, _pane, lerp, wide = T.fill, T.Cloth.pane, T.lerp, T.wide


def zigzag(c, L, holes, height, scale=1.0):
    """Woven zigzags over a piece of cloth: every one a strip that keeps its height, cut off a little inside the seam."""
    L = np.asarray(L, float); lo, hi = L.min(0), L.max(0); w, p, am = WAVE * scale, PITCH * scale, AMP * scale; m = 1 if S.LEVEL < 2 else 8; u0 = 0.0 if lo[0] < 0 < hi[0] else (lo[0] + hi[0]) / 2
    a = np.arange(math.floor((lo[0] - u0) / (w / 2)) - 1, math.ceil((hi[0] - u0) / (w / 2)) + 2); U = u0 + a * w / 2; T_ = np.linspace(0, 1, 17); holes = [np.asarray(h, float) for h in holes]
    for mid, half, col in WEAVE[:1] if not S.LEVEL else WEAVE if S.LEVEL < 2 else WEAVE + FINE:
        A, B = [], []
        for k in range(math.floor((lo[1] - .02) / p) - 1, math.ceil((hi[1] + .02) / p) + 1):
            v0 = k * p + mid * scale
            for i, (u, n) in enumerate(zip(U[:-1], U[1:])):
                s = am if a[i] % 2 else -am; q = np.stack([u + (n - u) * T_, v0 + s * (1 - 2 * T_)], 1); ok = T.within(L, q); ok[ok] = T.away(L, q[ok]) > .0060 * min(1, scale * 1.2)
                for h in holes: ok &= ~T.within(h, q); ok[ok] = T.away(h, q[ok]) > .0045
                g = np.flatnonzero(ok)
                if len(g) > 2: A.append(q[g[0]]); B.append(q[g[-1]])
        if not A: continue
        A, B = np.array(A), np.array(B); X = np.linspace(0, 1, m + 1); hh = np.array((0, half * scale)); Q = A[:, None] + (B - A)[:, None] * X[None, :, None]; n = len(A)
        cl = lambda q: np.stack([q[:, 0], np.clip(q[:, 1], lo[1] + .003, hi[1] - .003)], 1); o = n * (m + 1)
        across = [(-1, S.pick(.0016, .0012, .00085)), (1, S.pick(.0016, .0012, .00085))] if S.LEVEL < 2 or half < .001 else [(-1, .0006), (-1 + .0007 / half, .0013), (1 - .0007 / half, .0013), (1, .0006)]   # the finest version: raised, with rounded edges
        rows = [(cl((Q + hh * k).reshape(-1, 2)), h) for k, h in across]; uv = np.concatenate([q for q, _ in rows]); P, _ = c.at(uv, height(uv) + np.repeat([h for _, h in rows], o))
        i = (np.arange(n)[:, None] * (m + 1) + np.arange(m)).ravel(); i = np.concatenate([i + o * k for k in range(len(rows) - 1)]); F = np.concatenate([np.stack([i, i + 1, o + i + 1], 1), np.stack([i, o + i + 1, o + i], 1)]); T.tris(P, F if c.sign > 0 else F[:, ::-1], 'soft', col, smooth=60, name='weave')


def fill(c, o, look=None, pattern=None, slot=None, col=None, name='seat insert', fine=True, sewn=True, holes=(), scale=1.0, **kw):
    """The kit's fill(), and the zigzag."""
    look = look or T.LOOK
    if (pattern or look.pattern)[0] != 'zigzag': return _fill(c, o, look, pattern, slot, col, name, fine, sewn, holes, **kw)
    o = np.asarray(o, float); size = min(o.max(0) - o.min(0)); e, k, f = (.008, .0032, .0055) if size > .09 else (.004, .0012, .0012); lift = kw.get('lift', 0.0)
    p = c.pane(o, 'soft', look.insert if col is None else col, res=.011, edge=e, sink=k, puff=f, holes=holes, name=name, **kw); rim = lambda uv: np.min([T.away(np.asarray(q, float), uv) for q in (o, *holes)], axis=0)
    zigzag(c, o, holes, lambda uv: T.swell(rim(uv), size, e, k, f) + lift, scale); return p


def pane(c, outline, slot, col, **kw):
    """The seats are covered in cloth all over, not in leather."""
    return _pane(c, outline, 'soft' if slot == 'leather' and str(kw.get('name', '')).startswith(('seat', 'door')) else slot, col, **kw)


# ------------------------------------------------------------------------------------------------ the handbrake

def tee(M, look=None, length=.235, up=.36, grip=None, w=.0155):
    """A handbrake to be pulled with the whole hand: a slim steel arm out of a pleated boot, across its end a round grip."""
    length *= .87; look = look or T.LOOK; K = M @ Matrix.Translation((0, 0, .010)) @ Matrix.Rotation(up, 4, 'X'); n = S.pick(8, 14, 40); X, Y = T.squircle(S.pick(10, 16, 48), .6)
    T.ring(M, rounded([(-.024, -.030), (.024, -.030), (.024, .096), (-.024, .096)], .014, S.pick(1, 3, 6)), .0026, *look.bright, name='handbrake')
    A = np.array([(M @ Vector((x * .0225, .033 + y * .0610, .0008)))[:] for x, y in zip(X, Y)]); ya = length * .46; B = np.array([(K @ Vector((x * .0105, ya, .006 - y * .0105)))[:] for x, y in zip(X, Y)]); nz = np.array(M.to_3x3() @ Vector((0, 0, 1)))
    rows = [lerp(A, B, t ** 1.1) + nz * .012 * math.sin(PI * t) + (lerp(A, B, t) - lerp(A.mean(0), B.mean(0), t)) * (S.pick(0, .05, .06) * math.cos(t * 5 * TAU) * math.sin(PI * t)) for t in wide(0, 1, S.pick(4, 11, 41))]; T.towards(grid(np.array(rows), 'leather', look.dark if False else 0x2c2937, wrap=True, name='gaiter', smooth=75), M @ Vector((0, .04, .5)))
    tube([(K @ Vector((0, y, .006)))[:] for y in (.03, length - .004)], .0066, *look.bright, n=S.pick(5, 10, 24), name='handbrake')
    G = K @ Matrix.Translation((0, length, .006)) @ Matrix.Rotation(PI / 2, 4, 'Y'); r = .0135; L = .047
    lathe([(0, -L - .004), (r * .62, -L - .0036), (r * .92, -L - .001), (r, -L + .004), (r * .96, -L * .5), (r * 1.08, 0), (r * .96, L * .5), (r, L - .004), (r * .92, L + .001), (r * .62, L + .0036), (0, L + .004)], n, 'soft', 0x35313f, G, name='handbrake', smooth=60)
    for z in (-L * .62, L * .62): lathe([(r * .98, z - .0022), (r * 1.05, z - .0012), (r * 1.05, z + .0012), (r * .98, z + .0022)], n, *look.bright, G, name='handbrake')
    lathe([(.0062, .0105), (.0062, .0160), (.0050, .0176), (0, .0180)], n, 'gloss', 0xff5588, K @ Matrix.Translation((0, length, .006)) @ Matrix.Rotation(-PI / 2, 4, 'X'), name='handbrake'); lathe([(.0095, .008), (.0095, .0140), (.0080, .0150), (.0064, .0150)], n, *look.bright, K @ Matrix.Translation((0, length, .006)) @ Matrix.Rotation(-PI / 2, 4, 'X'), name='handbrake')


# ------------------------------------------------------------------------------------------------ all of it

def cabin():
    """Everything but the dashboard, the steering wheel and the stick."""
    T.wear(LOOK); T.fill, T.Cloth.pane, T.handbrake = fill, pane, tee; q = T.roof(kind='plain', ceil=T.Ceiling(ROOF_Z, S.HEADER[1] - .050), lamp='nineties'); [T.pillar(q, sg, tag=None) for sg in (1, -1)]
    T.seat('sport', -S.EYE[0], -1, words='COVE'); T.seat('sport', S.EYE[0], 1, words='COVE', fine=False)
    T.tunnel('sport', y=DECK, z0=-.78, z1=.90, at=(LEVER['at'][0], LEVER['at'][2]), signs=('lamp', 'mirror', 'fuel'))
    T.rearseats('buckets', z=REAR_Z, y=.262, top=.445, half=.555, depth=.360, rest=False)
    side = T.Side(q, GLASS[1] - .02, DOOR_Z, tuck=(.040, -.72, -1.10), fall=GLASS)
    for sx in (1, -1):
        T.door(sx, 'nineties', z0=DOOR_Z, words='TWIN CAM 16'); T.sill(sx); T.belt(sx, post=(S.XIN - .030, 1.030, -.650))
        T.quarter(sx, side, window=[(-.735, S.BELT + .030), (-1.225, S.BELT + .040), (-.960, 1.080), (-.735, 1.150)], armrest=.580, belt_=(-.650, 1.030))
    T.backlight(q, GLASS, w0=.56, w1=.50, half0=.640); T.shelf(GLASS[1] - .03, REAR_Z - .150, SHELF_Y, .660, half0=.640)
    T.floor(z0=-1.02); T.pedals('sport')


def lever():
    """The stick alone: its pivot is the origin, y points up."""
    T.wear(LOOK); T.stick('alu', LEVER['len'])
