"""What the models of Fort Lauderdale Beach share (city_shore.py): towers whose outline and balconies change from floor to floor.
Walls, windows, railings, boats and letters come from the kit of Miami Beach (city_beach_kit.py, city_beach_parts.py, city_beach_blocks.py)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from city_beach_blocks import *
from city_beach_kit import model as _model

MODELS, LEAVES, REACH = {}, set(), {}
import city_beach_kit as _bk
_wash = _bk.wash


def wash(reach=5.5):
    """The light of the tubes on the walls (see city_beach_kit.py). Long faces are cut first near a lit end, or the light would run all along them."""
    _wash(reach)
    for slot in DULL:
        b = BAG.get(slot)
        if not b: continue
        F = []
        for f in b['F']:
            f = list(f); k = [b['S'][i] * 255 % 32 for i in f]
            if len(f) == 4 and max(k) > 3:
                V = [np.array(b['V'][i]) for i in f]; e = [np.linalg.norm(V[(j + 1) % 4] - V[j]) for j in range(4)]; j = int(np.argmax(e))
                if e[j] > 7:
                    f = f[j:] + f[:j]; k = k[j:] + k[:j]; L = e[j]; a, c = max(k[0], k[3]) > 3, max(k[1], k[2]) > 3; cuts = ([4.2 / L] if a else []) + ([1 - 4.2 / L] if c else []); cuts = [.5] if L < 8.6 and len(cuts) == 2 else cuts; hue = math.floor(b['S'][f[0]] * 255 / 32) * 32; pair = [(f[0], f[3])]
                    for t in cuts:
                        q = []
                        for u, v in ((f[0], f[1]), (f[3], f[2])):
                            for n in 'VNCUVTSW' if False else ('V', 'N', 'C', 'UV', 'T', 'W'): A, B = b[n][u], b[n][v]; b[n].append(tuple(np.array(A, float) * (1 - t) + np.array(B, float) * t) if hasattr(A, '__len__') else A * (1 - t) + B * t)
                            b['S'].append((hue + .41) / 255); q.append(len(b['V']) - 1)
                        pair.append(tuple(q))
                    pair.append((f[1], f[2])); F += [(p[0], q[0], q[1], p[1]) for p, q in zip(pair, pair[1:])]; continue
            F.append(tuple(f))
        b['F'] = F


_bk.wash = wash
LAGOON, SKY, JADE, STEELG, BRONZE = 0x5fa3ab, 0x5c8fb4, 0x6a9c8c, 0x7b8f9a, 0x8a7a66  # the colour of the glass (js/kits/fl-shore-skin.js shows it by day)
SNOW = 0xfbfbf9
AQUA, SEA, NAVY, SUN, SANDY, FROST = 0x2fb7b4, 0x1f86a0, 0x1c3550, 0xffc04a, 0xe9dcc4, 0xbfd8d6
GREENS = (0x4d7a2a, 0x3f6a24, 0x6a8f3a, 0x35602a)


def make(leaf=False, reach=2.6, glass=STEELG):
    """@make(): this function is a model of the file, under its own name. glass: the colour of windows that have none of their own."""
    def f(fn):
        def run(lv):
            r = fn(lv); b = BAG.get('room'); a, g = L_(0x10181c), L_(glass)
            if b: b['C'] = [g if tuple(c) == a and v[1] > 4.5 else c for c, v in zip(b['C'], b['V'])]  # shop windows stay clear
            return r
        run.__name__ = fn.__name__; MODELS[fn.__name__] = _model(run); REACH[fn.__name__] = reach
        if leaf: LEAVES.add(fn.__name__)
        return fn
    return f


def by(a2, a1, a0): return (a0, a1, a2)[LV.now]


def rim(W, out):
    """The outline moved out by out(u), u from 0 to 1 along it."""
    return [W.P[j] + W.miter[j] * out(W.U[j] / W.len) for j in range(len(W.l))]


def plate(W, E, y, slot, col, up=True, tint=0.0):
    """The level ring between a wall and its rim."""
    n = len(E)
    for j in range(n):
        a, b, c, d = W.P[j], W.P[(j + 1) % n], E[(j + 1) % n], E[j]; P = [(d[0], y, d[1]), (c[0], y, c[1]), (b[0], y, b[1]), (a[0], y, a[1])]; face(P if up else P[::-1], slot, col, UP if up else (0, -1, 0), tint=tint)


def floors(plan, n, h, g, out, rail='glass', col=TRIM, tint=0.0, bays=3.4, seed=.4, solid=None, t=.24, far=4, core=0xe8ecec, div=0, railcol=0xf6f4ef, coretint=0.0, tops=20, mull=0xdfe3e4, bare=False, solidh=.95, pane=LAGOON):
    """n storeys of glass behind balconies. plan(t): the outline at height t (0 to 1). out(u, i): how far floor i reaches out at u (0 to 1 along
    the wall). solid(W, i): stretches of plain wall. div: metres between the walls that part the balconies. bare: no balconies, only a ledge."""
    lv = LV.now; step = 1 if lv else far; W = None
    for i in range(0, n, step):
        k = min(step, n - i); y = g + i * h; W = Wall(plan((i + .5 * k) / n), seed=seed); S = sorted(solid(W, i)) if solid else []; spans, u = [], 0.0
        for a, b in S: spans += [(u, a)] if a - u > .4 else []; u = b
        if W.len - u > .4: spans.append((u, W.len))
        if lv == 0:
            for a, b in spans: W.strip(a, b, y, y + k * h, 0, 'room', pane, (a / bays, i, b / bays, i + k), seed=seed)
            for a, b in S: W.strip(a, b, y, y + k * h, .02, 'plaster', core, tint=coretint)
            B = Wall(rim(W, lambda u: out(u, i) * .75))
            for q in range(k): B.strip(0, B.len, y + q * h - .28, y + q * h + (.72 if rail == 'solid' else .34 if not bare else .1), 0, 'plaster', col, tint=tint)
            continue
        for a, b in spans:
            W.strip(a, b, y, y + h - .1, 0, 'room', pane, (a / bays, i, b / bays, i + 1), seed=seed)
            if lv == 2:
                c = max(1, round((b - a) / (bays / 2)))
                for j in range(1, c): W.strip(a + (b - a) * j / c - .035, a + (b - a) * j / c + .035, y, y + h - .1, .05, 'metal', mull)
        for a, b in S: W.strip(a, b, y, y + h, .02, 'plaster', core, tint=coretint)
        E = rim(W, lambda u: out(u, i)); B = Wall(E); B.strip(0, B.len, y - t, y, 0, 'plaster', col, tint=tint); plate(W, E, y - t, 'plaster', col, False, tint)
        if lv == 2 or y < tops: plate(W, E, y, 'stone', 0xd9d0c4)
        if bare: continue
        if rail == 'glass':
            B.strip(0, B.len, y + .04, y + 1.02, -.05, 'glass', FROST)
            if lv == 2: B.strip(0, B.len, y + .04, y + 1.02, -.05, 'glass', FROST, back=True)
            B.band(0, B.len, y + 1.02, y + 1.07, -.08, -.02, 'metal', railcol, 'ot' if lv == 2 else 'o')
        elif rail == 'solid': B.band(0, B.len, y, y + solidh, -.14, 0, 'plaster', col, 'oti' if lv == 2 else 'ot', tint=tint)
        elif rail == 'bars':
            for v in ((.12, .4, .68, 1.0) if lv == 2 else (.45, 1.0)): B.band(0, B.len, y + v, y + v + .05, -.07, -.02, 'metal', railcol, 'ot' if lv == 2 else 'o')
        if div and lv:
            c = max(1, round(W.len / div)); N = len(W.l)
            for j in range(c):
                u = W.len * (j + .5) / c; q, o = W.cuts(u, u + .01)[0][0], out(u / W.len, i) - .1
                if any(a - .1 < u < b + .1 for a, b in S) or o < .5: continue
                p, e = W.at(q, u, y, 0)[0], W.at(q, u, y, o)[0]; P = [(p[0], y, p[2]), (e[0], y, e[2]), (e[0], y + h - t, e[2]), (p[0], y + h - t, p[2])]; face(P, 'plaster', col, tint=tint); face(P[::-1], 'plaster', col, tint=tint)
    return W, g + n * h


def crown(W, top, out, up=1.0, down=.3, col=TRIM, tint=0.0, roof=True):
    """The last floor slab and the parapet over it."""
    B = Wall(rim(W, lambda u: out)); B.band(0, B.len, top - down, top + up, -.3, 0, 'plaster', col, 'oti', tint=tint)
    if roof: W.roof(top + .05)
    plate(W, [B.P[j] for j in range(len(B.l))], top - down, 'plaster', col, False, tint) if LV.now and len(B.l) == len(W.l) else None
    if LV.now == 0: B.roof(top + up * .4, 'concrete', 0xc9c3b8)
    return B


def lens(x0, x1, zf, zb, z=0.0, p=.62, n=None):
    """A plan pointed at both ends: zf out in front, zb behind."""
    n = n or by(16, 9, 5); q = [(x0 + (x1 - x0) * (1 - math.cos(PI * i / n)) / 2) for i in range(n + 1)]; b = lambda x: max(0, math.sin(PI * (x - x0) / (x1 - x0))) ** p; m = n // 2
    back = [(x, z - zb * b(x)) for x in q]; front = [(x, z + zf * b(x)) for x in q]
    return [back[i] for i in range(m, 0, -1)] + front + [back[i] for i in range(n - 1, m, -1)]


def round_rect(w, d, r, z=0.0, x=0.0, n=None):
    """A plan with round corners all round, its long sides cut into pieces so that balconies can wave."""
    P = corners([(x - w / 2, z - d, r), (x - w / 2, z, r), (x + w / 2, z, r), (x + w / 2, z - d, r)]); out = []; s = n or by(2.2, 4.4, 12)
    for a, b in zip(P, P[1:] + P[:1]):
        l = math.hypot(b[0] - a[0], b[1] - a[1]); k = max(1, round(l / s)); out += [(a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k) for j in range(k)]
    return out


def lit(P, w, col, slot='neon', n=(0, 0, 1)):
    """A line of light on a facade from point to point, w wide, also there from afar (as wide again, so that it still shows)."""
    w = w * by(1, 1.3, 2.4); n = np.array(n, float)
    for a, b in zip(P, P[1:]):
        a, b = np.array(a, float), np.array(b, float); d = b - a; s = np.cross(n, d); s = s / max(1e-6, np.linalg.norm(s)) * w / 2; face([a - s, b - s, b + s, a + s][::1], slot, col, n); face([a + s, b + s, b - s, a - s], slot, col, -n)


def shrubs(x0, x1, z0, z1, y, n, r=(.35, .7), seed=1, cols=GREENS, sy=.8):
    """Round bushes in a strip."""
    if LV.now == 0: return
    R = rnd(seed); n = n if LV.now == 2 else max(1, n // 2)
    for i in range(n): k = R.uniform(*r) * (1 if LV.now == 2 else 1.3); ball(x0 + (x1 - x0) * (i + R.uniform(.2, .8)) / n, y, R.uniform(z0, z1), k, 'leaf', R.choice(cols), sy, n=by(8, 5, 4), m=by(4, 3, 2), y0=-.5)


def bed(x0, x1, z0, z1, h=.55, seed=1, n=None, col=TRIM, tint=0.0, r=(.35, .6), cols=GREENS, y=0.0):
    """A planted box: a low wall, earth, bushes."""
    bx(x0, x1, y, y + h, z0, z1, 'plaster', col, 'b' if LV.now == 0 else 'bt', tint=tint)
    if LV.now == 0: return
    bx(x0 + .12, x1 - .12, y + h - .1, y + h - .04, z0 + .12, z1 - .12, 'bark', 0x4a3a2c, 'blrkf'); shrubs(x0 + .4, x1 - .4, z0 + .35, z1 - .35, y + h + .05, n or max(2, int((x1 - x0) / .9)), r, seed, cols)
    for a, b, c, d in ((x0, x1, z1 - .12, z1), (x0, x1, z0, z0 + .12), (x0, x0 + .12, z0 + .12, z1 - .12), (x1 - .12, x1, z0 + .12, z1 - .12)): face([(a, y + h, d), (b, y + h, d), (b, y + h, c), (a, y + h, c)], 'plaster', col, UP, tint=tint)


def pooldeck(w, d, y, z, seed=3, pw=None, rail=True):
    """Pool, loungers and umbrellas on a roof, z: its front edge."""
    if LV.now == 0: return bx(-w * .28, w * .28, y, y + .15, z - d * .7, z - d * .35, 'pool', 0x37c3cf, 'b')
    pw = pw or w * .5; R = rnd(seed); P = corners([(-pw / 2, z - d * .72, 1.2), (-pw / 2, z - d * .34, 1.6), (pw / 2, z - d * .34, 1.6), (pw / 2, z - d * .72, 1.2)])
    K = Wall(P); K.band(0, K.len, y, y + .2, -.05, .5, 'stone', 0xf0e8da, 'otb'); K.roof(y + .14, 'pool', 0x37c3cf, d=-.05); bx(-w / 2 + .5, w / 2 - .5, y, y + .05, z - d * .3, z - 1.0, 'deck', 0xb98a5c, 'b')
    c = int((w - 2) / 2.6)
    for i in range(c):
        x = -w / 2 + 1.4 + i * 2.6
        with at(x, y + .05, z - 2.4, PI): lounger_simple(0, 0); lounger_simple(.9, 0)
        if i % 2 == 0 and LV.now: umbrella(x + .45, z - 1.7, y + .05, R.choice((0xf6f3ec, 0x2f8fa0, 0xf6f3ec)))


def lounger_simple(x, z, col=0xf6f4ef):
    bx(x - .32, x + .32, .26, .34, z - .2, z + 1.2, 'fabric', col, 'b'); face([(x - .32, .34, z - .2), (x + .32, .34, z - .2), (x + .32, .78, z - .72), (x - .32, .78, z - .72)], 'fabric', col); face([(x - .32, .78, z - .72), (x + .32, .78, z - .72), (x + .32, .30, z - .2), (x - .32, .30, z - .2)], 'fabric', col)
    if LV.now == 2: [bx(x + a - .03, x + a + .03, 0, .26, z + b - .03, z + b + .03, 'metal', 0xd8dcde, 'bt') for a in (-.27, .27) for b in (-.1, 1.05)]


def umbrella(x, z, y, col=0xf6f3ec, r=1.35, h=2.4, tint=0.0):
    n = by(8, 6, 4); P = [(x + math.sin(TAU * i / n) * r, y + h - .42, z + math.cos(TAU * i / n) * r) for i in range(n + 1)]; T = (x, y + h, z)
    for a, b in zip(P, P[1:]): face([a, b, T], 'fabric', col, tint=tint); face([b, a, T], 'fabric', col, tint=tint)
    if LV.now: rod((x, y, z), (x, y + h - .05, z), .03, 'metal', 0xe8eaea, n=4)


def table_set(x, z, y=0.0, top=0xf0ece4, seat=0x2f7f8a, n=4, tint=0.0):
    """A round table and its chairs."""
    if LV.now == 0: return
    cyl(x, z, y + .70, y + .75, .42, 'wood', top, n=by(10, 6, 4)); rod((x, y, z), (x, y + .7, z), .035, 'metal', 0x4a4d50, n=4)
    for i in range(n):
        a = TAU * i / n + .4; c, s = x + math.sin(a) * .85, z + math.cos(a) * .85; bx(c - .2, c + .2, y + .40, y + .46, s - .2, s + .2, 'fabric', seat, 'b', tint=tint)
        if LV.now == 2:
            q = (math.sin(a), math.cos(a)); face([(c + q[0] * .2 - q[1] * .2, y + .42, s + q[1] * .2 + q[0] * .2), (c + q[0] * .2 + q[1] * .2, y + .42, s + q[1] * .2 - q[0] * .2), (c + q[0] * .25 + q[1] * .2, y + .86, s + q[1] * .25 - q[0] * .2), (c + q[0] * .25 - q[1] * .2, y + .86, s + q[1] * .25 + q[0] * .2)], 'fabric', seat, tint=tint); face([(c + q[0] * .25 - q[1] * .2, y + .86, s + q[1] * .25 + q[0] * .2), (c + q[0] * .25 + q[1] * .2, y + .86, s + q[1] * .25 - q[0] * .2), (c + q[0] * .2 + q[1] * .2, y + .42, s + q[1] * .2 - q[0] * .2), (c + q[0] * .2 - q[1] * .2, y + .42, s + q[1] * .2 + q[0] * .2)], 'fabric', seat, tint=tint)
            [rod((c + u * .17, y, s + v * .17), (c + u * .17, y + .4, s + v * .17), .014, 'metal', 0x5a5e60, n=3) for u in (-1, 1) for v in (-1, 1)]


def sign(text, h, x, y, z, tube=CYAN, body=WHITE, N=(0, 0, 1), weight=.14, deep=.14, back=None):
    """Letters standing on or in front of something. back: colour of a board behind them."""
    if LV.now == 0: return
    if back is not None: w = width(text, h); bx(x - w / 2 - h * .5, x + w / 2 + h * .5, y - h * .45, y + h * 1.45, z - .16, z - .01, 'paint', back, '')
    letters(text, h, frame3((x, y, z), N), body, tube, weight=weight, deep=deep)
