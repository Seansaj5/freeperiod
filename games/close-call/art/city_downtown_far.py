"""The skyline from a kilometre away: `far_of(model)` makes a very plain version of a building out of its simplest one.

It cuts the building into level slices, follows every separate body upwards and puts a plain block wherever the outline stays the
same. Each side gets the same share of windows, dark glass and wall, and the same average colours, as the side it stands for, laid out
upright (a floor is less than three pixels high from there). Bands of light are gathered into a few rings."""
import random
import city_downtown_kit as kit
from city_downtown_kit import *

LOOK = [(math.cos(a), math.sin(a)) for a in np.arange(16) * TAU / 16]
TURN_ = [(i + 8) % 16 for i in range(16)]
SKIP = {'leaf', 'bark', 'grass', 'sand', 'pool', 'asphalt', 'sign', 'skin', 'fabric'}


def hull(P):
    """Corners of the outline round points (x, z), the way round a ring goes."""
    P = sorted(set((round(float(x), 2), round(float(z), 2)) for x, z in P))
    if len(P) < 3: return P
    def half(L):
        o = []
        for p in L:
            while len(o) > 1 and (o[-1][0] - o[-2][0]) * (p[1] - o[-2][1]) - (o[-1][1] - o[-2][1]) * (p[0] - o[-2][0]) <= 0: o.pop()
            o.append(p)
        return o[:-1]
    r = half(P) + half(P[::-1]); return r[::-1] if area(r) > 0 else r


def area(r): return .5 * sum(r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1] for i in range(len(r)))


def plain(r, most):
    """Drop the corners that matter least."""
    r = list(r); A = abs(area(r))
    while len(r) > 3:
        k = [abs(area([r[i - 1], r[i], r[(i + 1) % len(r)]])) for i in range(len(r))]; i = int(np.argmin(k))
        if len(r) <= most and k[i] > A * .012: break
        r.pop(i)
    return r


def bodies(E):
    """Sort the cut edges of one slice into things that stand apart. E: (x0, z0, x1, z1)."""
    B = [[min(a, c), min(b, d), max(a, c), max(b, d), [(a, b), (c, d)]] for a, b, c, d in E]; on = True
    while on:
        on = False; out = []
        for b in B:
            for o in out:
                if b[0] < o[2] + .6 and b[2] > o[0] - .6 and b[1] < o[3] + .6 and b[3] > o[1] - .6: o[0], o[1], o[2], o[3] = min(o[0], b[0]), min(o[1], b[1]), max(o[2], b[2]), max(o[3], b[3]); o[4] += b[4]; on = True; break
            else: out.append(b)
        B = out
    return [hull(b[4]) for b in B]


def reach_(r): return np.array([max(x * c + z * s for x, z in r) for c, s in LOOK])


def far_of(run, block=False, most=8):
    def make(level):
        if level: return False
        base = sum(map(ord, run.__name__)); random.seed(base); np.random.seed(base); keep = kit.finish; kit.finish = lambda: None
        try: run(0)
        finally: kit.finish = keep
        F = list(F_); start(); solid = [f for f in F if f[0] not in SKIP]
        P = [f[2] for f in solid]; lo = np.array([p[:, 1].min() for p in P]); hi = np.array([p[:, 1].max() for p in P]); top = float(hi.max())
        ar = np.array([.5 * np.linalg.norm(sum(np.cross(p[i] - p[0], p[i + 1] - p[0]) for i in range(1, len(p) - 1))) for p in P]); N = np.array([f[3].mean(0) for f in solid]); mid = np.array([p.mean(0) for p in P]); col = np.array([f[5] for f in solid]); tint = np.array([f[6] for f in solid]); kind = np.array([f[0] for f in solid])
        glow = np.isin(kind, ('neon', 'lamp')); up = np.abs(N[:, 1]) < .5; step = max(.8, top / (45 if block else 90)); done = []
        for y in np.arange(step * .5 + .5, top, step):
            E = []
            for k in np.nonzero((lo < y) & (hi > y) & ~glow)[0]:
                p = P[k]; c = [p[i] + (p[(i + 1) % len(p)] - p[i]) * ((y - p[i, 1]) / (p[(i + 1) % len(p), 1] - p[i, 1])) for i in range(len(p)) if (p[i, 1] - y) * (p[(i + 1) % len(p), 1] - y) < 0]
                if len(c) > 1: E.append((c[0][0], c[0][2], c[1][0], c[1][2]))
            now = []
            for r in bodies(E):
                if len(r) < 3 or abs(area(r)) < (9 if block else 1.2): continue
                h = reach_(r); s = next((s for s in done if y - s['y1'] < (1.5 if block else 8) and not any(s is o for o in now) and np.abs(s['h'] - h).max() < max(1.6, .05 * float((h + h[TURN_]).max()))), None)
                if s: s['y1'] = y + step / 2; s['r'].append(r)
                else: s = {'h': h, 'y0': y - step / 2 if y > step else 0., 'y1': y + step / 2, 'r': [r]}; done.append(s)
                now.append(s)
        done = [s for s in done if s['y1'] - s['y0'] > (1.6 if block else 2.4) and (block or s['y1'] - s['y0'] > 7 or not any(o is not s and o['y0'] - 1 < s['y0'] and o['y1'] + 1 > s['y1'] and abs(area(o['r'][0])) > .5 * abs(area(s['r'][0])) for o in done))]
        for at_, s in enumerate(done):
            r = plain(s['r'][len(s['r']) // 2], 4 if float(s['h'].max() + s['h'][8]) < 9 else most); y0, y1 = s['y0'], s['y1']; X = np.array(r); c0, c1 = X.min(0) - 1.5, X.max(0) + 1.5
            in_ = (mid[:, 0] > c0[0]) & (mid[:, 0] < c1[0]) & (mid[:, 2] > c0[1]) & (mid[:, 2] < c1[1]) & (hi > y0 + .2) & (lo < y1 - .2); y1 = min(y1 + step, max(y1 - step, float(hi[in_ & ~glow & (hi < y1 + step)].max(initial=y1))))
            roof = in_ & ~glow & (N[:, 1] > .8); K = kind[roof]; Rm = M('concrete', (col[roof] * ar[roof, None]).sum(0) / ar[roof].sum() * .92, 0, 0) if len(K) else M('concrete', 0x9a958c, 0, 0); cap(r, y1, Rm)
            side = in_ & up
            for a, b in walls(r):
                with wall(a, b, y0) as L:
                    n = T_[-1][:3, 2]; f = side & (N @ n > .55); f = f if f.sum() > 2 else side; W = f & ~glow & ~np.isin(kind, ('room', 'glass'))
                    share = lambda k: float(ar[f & (kind == k)].sum()); sw = float(ar[W].sum()); al = max(1e-6, sw + share('room') + share('glass')); rm, gl = share('room') / al, share('glass') / al; H = y1 - y0
                    wm = M('plaster', (col[W] * ar[W, None]).sum(0) / sw, float((tint[W] * ar[W]).sum() / sw), 0) if sw > 0 else M('metal', 0x9aa4ab, 0, 0); g = f & (kind == 'glass'); gm = M('glass', (col[g] * ar[g, None]).sum(0) / max(1e-6, ar[g].sum()), 0, 0) if gl > .04 else None
                    if gm is None: gl = 0
                    if rm < .05: rm = 0
                    ww = 1 - rm - gl; m_ = max(1, round(L / (16 if block else 9))) if rm or gl else 1; w = L / m_; k = int(abs(a[0] * 3.1 + a[1] * 1.7 + y0)) % 40
                    for i in range(m_):
                        x = i * w; e = w * ww
                        for u, v, mt in ((x, x + e, wm), (x + e, x + e + w * rm, ROOM), (x + e + w * rm, x + w, gm)):
                            if mt is None or v - u < .05: continue
                            nu, nv = max(1, round((v - u) / 3.1)), max(1, round(H / 3.6)); q((u, 0, 0), (v, 0, 0), (v, H, 0), (u, H, 0), mt, ((k + i * 7, k), (k + i * 7 + nu, k), (k + i * 7 + nu, k + nv), (k + i * 7, k + nv)) if mt is ROOM else None)
            # light: gathered into rings, or upright lines
            g = np.nonzero(in_ & up & glow & (ar > .4))[0]; per = sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in walls(r))
            flat = [i for i in g if hi[i] - lo[i] < 4]; tall_ = sorted((i for i in g if hi[i] - lo[i] >= 4), key=lambda i: -ar[i])[:8 if at_ else 4]
            for i in tall_: F_.append(solid[i])
            if flat and not block:
                n = min(5, len({round(float(mid[i, 1]) / 3) for i in flat})); ys = np.linspace(min(mid[i, 1] for i in flat), max(mid[i, 1] for i in flat), n); near = [int(np.argmin(np.abs(ys - mid[i, 1]))) for i in flat]
                for j in range(n):
                    I = [i for i, k in zip(flat, near) if k == j]
                    if not I: continue
                    A = float(sum(ar[i] for i in I)); h = min(2.6, A / per); cc = sum(col[i] * ar[i] for i in I) / A
                    if h > .06: loft(grow(r, .25), min(ys[j], y1) - max(h, .5) / 2, grow(r, .25), min(ys[j], y1) + max(h, .5) / 2, M('neon', cc * min(1, h / .5), 0, 0))
        ytop = max(s['y1'] for s in done); mast = sorted((i for i in range(len(P)) if lo[i] > ytop - 1.2 and hi[i] - lo[i] > 2.5), key=lambda i: lo[i] - hi[i])[:0 if block else 8]
        for i in mast: F_.append(solid[i])
        if block:
            f = [i for i, p in enumerate(F) if p[2][:, 1].max() < .7 and p[3][0][1] > .8]
            if f:
                Q = [F[i][2] for i in f]; w = np.array([np.ptp(p[:, 0]) * np.ptp(p[:, 2]) for p in Q]); A = np.concatenate(Q); x0, z0, x1, z1 = A[:, 0].min(), A[:, 2].min(), A[:, 0].max(), A[:, 2].max(); poly([(x0, .1, z1), (x1, .1, z1), (x1, .1, z0), (x0, .1, z0)], M('concrete', sum(F[i][5] * a for i, a in zip(f, w)) / w.sum(), 0, 0))
        finish()
    make.__name__ = run.__name__ + '_x'; return make
