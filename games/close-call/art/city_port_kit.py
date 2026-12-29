"""What the models of Port Everglades share, on top of city_west_kit.py: skins between two lines, hulls, corrugated steel, lattice
beams, and shapes that stand in the water. Ships have their bow at +z, the water line at y = 0 and their keel a little under it."""
from city_west_kit import *
import mapkit

SEA = set()  # models that float: no ground under them while the corners are shaded
_bake = mapkit.bake
def _no_floor(m, reach, ground=True, samples=48): return _bake(m, reach, ground and NOW[0] not in SEA, samples)
mapkit.bake = _no_floor
NOW = [None]
NAVY, HULLW, TEAK, RAIL = 0x16263c, 0xf6f6f2, 0xb08a5e, 0xe9ecec


def thing(name, sea=False, **opt):
    """model(), and it may float."""
    if sea: SEA.add(name)
    deco = model(name, **opt)
    def wrap(fn):
        deco(fn); run = MODELS[name]
        def go(level, *a): NOW[0] = name; return run(level, *a)
        go.leaf, go.opt = run.leaf, run.opt; MODELS[name] = go; return fn
    return wrap


@contextmanager
def mirrored():
    with at(s=(-1, 1, 1)): yield


def pick(l2, l1, l0): return (l0, l1, l2)[lv()]


def skin(A, B, kind, col, bay=0, floor=0, seed=0, uv=None, smooth=40, **k):
    """Faces between two lines with as many points each, A below B, both running left to right seen from outside. bay: metres of one window."""
    A, B = np.asarray(A, float), np.asarray(B, float); n = len(A); V = np.concatenate([A, B]); UV = None
    if bay or uv:
        u = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(A, axis=0), axis=1))])
        if bay: u = np.round(u / bay * 4) / 4; UV = [(q, floor) for q in u] + [(q, floor + 1) for q in u]
        else: h = np.linalg.norm(B - A, axis=1); UV = [(q * uv, 0) for q in u] + [(q * uv, h_ * uv) for q, h_ in zip(u, h)]
    face(kind, col, V, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], uv=UV, seed=seed, smooth=smooth, **k)


def ring_wall(path, y0, y1, kind, col, **k): skin([(x, y0, z) for x, z in path], [(x, y1, z) for x, z in path], kind, col, **k)


def lid(path, y, kind, col, up=True, **k):
    """A flat floor (or a ceiling) inside a path that runs left to right seen from outside."""
    p = [(x, y, z) for x, z in path]; face(kind, col, p[::-1] if not up else p, [tuple(range(len(p)))], **k) if _turns(path) < 0 else face(kind, col, p if not up else p[::-1], [tuple(range(len(p)))], **k)
def _turns(p): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))


def ribbed(x0, x1, y0, y1, z, col, pitch=.28, tint=0, slot='deck', **k):
    """A sheet of corrugated steel facing +z: the planks of the deck pattern, stood up, make good ribs."""
    s = .156 / pitch; qd((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), slot, col, uv=(x0 * s, y0 * .05, x1 * s, y1 * .05), tint=tint, **k)


def shed(x0, x1, y0, y1, z0, z1, col, pitch=.28, tint=0, skip='b', top=None):
    """A box of corrugated steel."""
    w, d = x1 - x0, z1 - z0; cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    for q, (a, b, r, l) in dict(f=(cx, z1, 0, w), k=(cx, z0, PI, w), r=(x1, cz, PI / 2, d), l=(x0, cz, -PI / 2, d)).items():
        if q in skip: continue
        with at(a, 0, b, r): ribbed(-l / 2, l / 2, y0, y1, 0, col, pitch, tint)
    if 't' not in skip: qd((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), 'metal', top if top is not None else shade(col, .9), tint=tint if top is None else 0)


def lattice(p, q, w, h, r, col, n=6, kind='metal', sides='tbfk', **k):
    """A box girder of bars from p to q (level or sloping), w wide, h high; far away a plain bar."""
    p, q = np.asarray(p, float), np.asarray(q, float); L = np.linalg.norm(q - p); d = (q - p) / L; side = np.cross(d, (0, 1, 0)); side = side / max(1e-6, np.linalg.norm(side)) if abs(d[1]) < .98 else np.array([1., 0, 0]); up = np.cross(side, d)
    C = [side * a * w / 2 + up * b * h / 2 for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; m = pick(4, 4, 3)
    for c in C: rod(p + c, q + c, r, kind, col, m, **k)
    if not lv(): return
    n = n if lv() == 2 else max(2, n // 2)
    for i in range(n):
        a, b = p + (q - p) * i / n, p + (q - p) * (i + 1) / n
        for j, s in enumerate('bftk'):
            if s not in sides: continue
            u, v = C[j], C[(j + 1) % 4]; rod(a + (u if i % 2 else v), b + (v if i % 2 else u), r * .55, kind, col, 3, **k)
            if lv() == 2: rod(b + u, b + v, r * .55, kind, col, 3, **k)


def lamp_box(x, y, z, w=.5, h=.25, d=.5, col=0xfff0d0): cb(x, y, z, w, h, d, 'lamp', col)


# ---------------------------------------------------------------- hulls

class Hull:
    """The shape of a big ship. b(z, y): half its breadth. Lines run over u: 0..1 from the stern to where the bow begins, 1..2 to the stem."""
    def __init__(s, L, B, H, rake=16, fine=(1.7, 2.6), bow=(.14, .24), stern=.86, sheer=2.0, tail=.13): s.L, s.B, s.H, s.rake, s.fine, s.bow, s.stern, s.sheer, s.tail = L, B, H, rake, fine, bow, stern, sheer, tail
    def pos(s, u, y):
        """Where line u is at height y: (x, z) on the +x side."""
        t = min(1.15, max(0, y / s.H)); z0 = s.L * (s.bow[0] + (s.bow[1] - s.bow[0]) * t); zb = s.L / 2 - s.rake * max(0, 1 - t) ** 1.25
        if u > 1: k = u - 1; z = z0 + (zb - z0) * k; f = max(0.0, 1 - k ** (s.fine[0] + (s.fine[1] - s.fine[0]) * t)); return s.B / 2 * f, z
        a = -s.L / 2; za = a + s.L * s.tail
        z = a + (z0 - a) * u; f = 1 - (1 - s.stern) * (max(0, za - z) / (s.L * s.tail)) ** 2 * (1.7 - .7 * t); return s.B / 2 * f, z
    def cols(s): return pick([0, .012, .035, .07, .12, .18, .3, .44, .58, .72, .86, 1, 1.12, 1.24, 1.36, 1.48, 1.6, 1.7, 1.79, 1.87, 1.935, 1.98, 2], [0, .03, .08, .18, .45, .72, 1, 1.2, 1.4, 1.6, 1.76, 1.9, 2], [0, .1, .5, 1, 1.35, 1.7, 2])
    def top(s, z): k = max(0, (z - s.L * .16) / (s.L * .34)); return s.H + s.sheer * k * k
    def line(s, yf, us=None, out=0):
        """Points along the side, aft to stem. yf: a height or a function of z."""
        P = []
        for u in (us or s.cols()):
            x, z = s.pos(u, s.H); y = yf(z) if callable(yf) else yf; x, z = s.pos(u, y); P.append((x + out, y, z))
        return P
    def band(s, y0, y1, kind, col, us=None, steps=1, out=0, both=True, **k):
        f = lambda q, y: (y(q) if callable(y) else y)
        for i in range(steps):
            a = lambda z, i=i: f(z, y0) + (f(z, y1) - f(z, y0)) * i / steps; b = lambda z, i=i: f(z, y0) + (f(z, y1) - f(z, y0)) * (i + 1) / steps
            A, B = s.line(a, us, out)[::-1], s.line(b, us, out)[::-1]; skin(A, B, kind, col, smooth=60, **k)
            if both:
                with mirrored(): skin(A, B, kind, col, smooth=60, **k)
    def transom(s, edges, cols, kind='paint'):
        for a, b, c in zip(edges, edges[1:], cols):
            f = lambda y: y(-s.L / 2) if callable(y) else y; a, b = f(a), f(b)
            if b - a < .02: continue
            x0, z = s.pos(0, a); x1, _ = s.pos(0, b); qd((x0, a, z), (-x0, a, z), (-x1, b, z), (x1, b, z), kind, c)
    def deck(s, yf, kind, col, us=None):
        P = s.line(yf, us); V = P + [(-x, y, z) for x, y, z in P]; n = len(P); face(kind, col, V, [(i + 1, i, n + i, n + i + 1) for i in range(n - 1)], smooth=30)
    def at_z(s, z, y):
        """Half breadth at z and height y."""
        lo, hi = 0.0, 2.0
        for _ in range(26):
            m = (lo + hi) / 2
            if s.pos(m, y)[1] < z: lo = m
            else: hi = m
        return s.pos(lo, y)[0]
    def on_side(s, z, y, side=1):
        """Something flat on the side at (z, y), looking outwards: a frame for at()."""
        e = 2.5; a, b = s.at_z(z - e, y), s.at_z(z + e, y); lean = (s.at_z(z, y + 1) - s.at_z(z, y - 1)) / 2
        return dict(x=side * s.at_z(z, y), y=y, z=z, ry=side * (PI / 2 - math.atan2(a - b, 2 * e) * 1), rx=0), lean


def boat(x, y, z, L=9, w=3.2, cover=0xf07a2c, side=1):
    """A covered lifeboat hanging from its davits."""
    n = pick(8, 6, 4); l = lv()
    if l == 0: return bx(x - w / 2, x + w / 2, y, y + 2.6, z - L * .42, z + L * .42, 'paint', blend(cover, 0xf4f4f0, .25), 'b')
    S = [(-1, .55, .5), (-.8, .92, .06), (0, 1, 0), (.72, .86, .06), (1, .12, .6)] if l == 2 else [(-1, .6, .3), (0, 1, 0), (1, .2, .5)]
    A = [math.radians(a) for a in ((-90, -40, 0, 0.1, 35, 90, 145, 179.9, 180, 220) if l == 2 else (-90, 0, 60, 120, 180))]; V, C = [], []
    for k, f, lift in S:
        for a in A: s = math.sin(a); V.append((x + math.cos(a) * w / 2 * f, y + 1.15 + (s * 1.15 * (1 - lift * .6) if s < 0 else s * 1.35 * (.35 + .65 * f)), z + k * L / 2)); C.append(lin(0xf4f4f0 if s <= 0.001 else cover))
    m = len(A); face('paint', np.array(C), V, [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(len(S) - 1) for j in range(m)] + [tuple(range(m))[::-1], tuple(range((len(S) - 1) * m, len(S) * m))], smooth=40)
    if l == 2:
        for q in (-L * .33, L * .33): bx(x - side * w * .62 - .12, x - side * w * .62 + .12, y - .4, y + 3.9, z + q - .14, z + q + .14, 'paint', 0xe8eaea, 'b'); bx(*sorted((x - side * w * .62, x + side * .2)), y + 3.6, y + 3.9, z + q - .14, z + q + .14, 'paint', 0xe8eaea); rod((x, y + 2.3, z + q), (x, y + 3.6, z + q), .04, 'metal', 0x50565c, 3)
        for i in range(5): cb(x + side * w * .43, y + 1.5, z - L * .28 + i * L * .13, .12, .34, .6, 'glass', 0x1a2430)


def bulbs(p, q, n, sag=2, s=.22, col=0xffe2a8):
    """A string of lamps between two points."""
    p, q = np.asarray(p, float), np.asarray(q, float)
    if lv() == 0: n = max(2, n // 4); s *= 2.2
    for i in range(n): t = (i + .5) / n; c = p + (q - p) * t; cb(c[0], c[1] - sag * 4 * t * (1 - t), c[2], s, s, s, 'lamp', col, 'b')
