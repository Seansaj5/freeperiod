"""The people of city_street_people.py again, this time to move: every one of them stands with the arms a little out, and each
vertex says which bones it follows (js/crowd-moves.js moves the bones). Also what they carry, a dog, a bicycle and the one simple
figure that stands for everybody far away.

    /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 \\
        --python art/city_street_crowd.py -- art/city-crowd.bin.gz [--only walk_a] [--blend somewhere/crowd.blend]

Compared with the other files: `sway` holds the zone of a vertex (what it is recoloured as, or which thing in somebody's hand it is),
`seed` the bone of rigid things, and 8 more bytes follow a mesh with skin = 1: four bones and their weights."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mapkit, city_street_people as csp
from city_street_people import *

BONES = 'hips waist chest head armL foreL handL armR foreR handR thighL shinL footL toeL thighR shinR footR toeR gripR gripL free tail'.split()
B_ = {k: i for i, k in enumerate(BONES)}
ZONE = dict(none=0, skin=1, hair=2, legs=3, arm=4, fore=5, thigh=6, shin=7, shoe=8, skirt=9, top=10, phone=16, cup=17, bag=18, broom=19, board=20, surf=21, ball=22, pack=23, leash=24, coat=25)
KEYS = {'shorts': 'legs', 'trousers': 'legs', 'jeans': 'legs', 'leggings': 'legs', 'hair': 'hair', 'beard': 'hair'}
ARM = math.radians(42)
PAINT = dict(a=(2, 0x2a1a10, 0x4a5a6b), b=(1, 0x6b3d1e, None), c=(1, 0x7a5632, 0xe9dfc9), d=(4, 0x1d1512, 0x587796), e=(2, 0x9a7440, None), f=(3, 0x1d1410, 0x232a3a), g=(2, 0xc9c4ba, 0xb7a486), h=(5, 0x17110f, 0xf0ece2), k=(3, 0x1d1512, 0x6b6a52), l=(0, 0xbdb9b1, 0x3f5878))  # skin, hair and legs as painted in city_street_people.py


def stand(man, shoulders=None):
    """Upright, looking ahead, feet apart, arms 42 degrees out, hands loose. js/crowd-moves.js: REST must say the same."""
    x = (shoulders or (.186 if man else .160)) + math.sin(ARM) * .52; y = 1.381 - math.cos(ARM) * .52; p = {}
    for k, s in (('L', 1), ('R', -1)): p['ank' + k] = (s * .17, .085, 0); p['wr' + k] = (s * x, y, .02); p['elb' + k] = (s * .3, 0, -1); p['hand' + k] = dict(palm=(-s, -.9, 0), curl=.42, thumb=.5, spread=.10)
    return p


NOW = {}
class Upright(Body):
    def __init__(s, pose, man=True, **kw): super().__init__({**stand(man, kw.get('shoulders')), 'swing': pose.get('swing', 0) * 0}, man, **kw); NOW['B'] = s
csp.Body = Upright
csp.phone = csp.cup = csp.surfboard = csp.skateboard = csp.towel = csp.slabbox = lambda *a, **k: None
csp.dog = lambda m, at, *a, **k: A3(*at)  # the dog walks on its own, below

_piece = csp.Maker.piece
def piece(s, key, *a, **k):
    n = len(Part.all); p = _piece(s, key, *a, **k); NOW['m'] = s
    for q in Part.all[n:]: q.sway = ZONE[KEYS.get(key, 'none')] / 255
    return p
csp.Maker.piece = piece


def weights(V, zone, kind, B, dress):
    """Which bones each point follows: a row per point, a column per bone."""
    W = np.zeros((len(V), len(BONES))); x, y, z = V.T; rest = np.ones(len(V)); hair = (zone == ZONE['hair']) & (y < B.neck[1] + .10); headish = (y > B.neck[1] + .05) & (np.abs(x) < .135)
    dT = B.torso(V); w = step(B.neck[1] - (.0 if not hair.any() else 0) + .012, B.neck[1] + .082, y); w = np.where(hair, np.maximum(w, step(B.neck[1] - .20, B.neck[1] + .03, y)), w); w = np.where((np.abs(x) > .10) & ~hair & (y < B.neck[1] + .07), w * step(.14, .10, np.abs(x)), w)
    for k, o in B.sides.items():
        a = np.clip(.5 + (dT - B.arm(o, V)) / .07, 0, 1); a = a * a * (3 - 2 * a); along = (V - o.sho) @ o.upper.U; a = np.maximum(a, step(.05, .09, V[:, 0] * o.s - o.sho[0] * o.s)) * step(-.075, .055, along); a = np.where(headish | hair | (V[:, 0] * o.s < 0), 0, a)
        a = np.where((y < .45) | (kind == KINDS['rubber']) & (y < B.pel[1] + .13) & (dress | (np.abs(x) < .30)), 0, a)  # feet, and the hem of a shirt or a dress, are not the hand's
        f = step(-.045, .045, (V - o.elb) @ unit(o.upper.U + o.fore.U)); h = step(-.030, .018, (V - o.wr) @ o.fore.U)
        W[:, B_['arm' + k]], W[:, B_['fore' + k]], W[:, B_['hand' + k]] = a * (1 - f), a * f * (1 - h), a * f * h; rest = rest - a
    rest = np.clip(rest, 0, 1); W[:, B_['head']] = w * rest; rest = rest * (1 - w); py = B.pel[1]; cloth = kind == KINDS['rubber']; legs = zone == ZONE['legs']
    g = step(py + .055, py - .085, y); mid = .022
    hem = cloth & ~legs & (y < py + .02) & (y > .40)  # a shirt hanging over the hips
    if dress: g = np.where(hem, step(py + .04, py - .30, y) * .92, g); mid = np.where(hem, .13, mid)
    else: g = np.where(hem, g * .80, g); mid = np.where(hem, .07, mid)
    left = step(-1, 1, np.clip(x / mid, -1, 1)); left = np.where((y < .80) & ~(hem & dress), x > 0, left)
    for k, o in B.sides.items():
        t = g * rest * (left if o.s > 0 else 1 - left); s = step(-.055, .055, (V - o.knee) @ unit(o.thigh.U + o.shin.U)) * ~(hem & dress); f = step(.140, .078, y); q = B.sole(o, V); e = step(.080, .125, q[:, 2]) * (q[:, 1] < .09)
        W[:, B_['thigh' + k]], W[:, B_['shin' + k]], W[:, B_['foot' + k]], W[:, B_['toe' + k]] = t * (1 - s), t * s * (1 - f), t * s * f * (1 - e), t * s * f * e
    rest = rest * (1 - g); a, b = step(py + .04, py + .17, y), step(py + .20, py + .36, y); W[:, B_['hips']] += rest * (1 - a); W[:, B_['waist']] += rest * a * (1 - b); W[:, B_['chest']] += rest * a * b
    return W


def swing_tail(V, W, B):
    """A pony tail hangs from its band."""
    q = B.toface(V); t = step(-.118, -.150, q[:, 2]) * step(.09, .055, q[:, 1]); W[:, B_['tail']] = W[:, B_['head']] * t; W[:, B_['head']] *= 1 - t; return W


def bytes4(W):
    """The four strongest bones per point, as 4 + 4 bytes that add up to 255."""
    W = np.where(W < .02, 0, W); i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w = w / np.maximum(1e-9, w.sum(1))[:, None]; b = np.round(w * 255).astype(int); b[:, 0] += 255 - b.sum(1); i = np.where(b > 0, i, 0); return i.astype(np.uint8), b.astype(np.uint8)


def packed(name, level, m, ao, W):
    """mapkit's pack, and the bones behind it, in the same order of vertices."""
    mapkit.pack(name, level, m, ao, False); u, first = np.unique(m['F'].ravel(), return_index=True); u = u[np.argsort(first)]; i, w = bytes4(W[u]); BLOB[-1] = BLOB[-1] + b''.join(i[:, k].tobytes() for k in range(4)) + b''.join(w[:, k].tobytes() for k in range(4)); HEAD['mesh'][-1]['skin'] = 1


# ------------------------------------------------------------------------------------------------ things to hold, and to ride

def as_(zone, bone, ps):
    for p in ps if isinstance(ps, (list, tuple)) else [ps]: p.sway = ZONE[zone] / 255; p.seed = B_.get(bone, bone) / 255 if isinstance(bone, str) else bone / 255
    return ps


def things(level):
    """Everything somebody may carry, in one mesh. Hands: x towards the thumb, y to the finger tips, z out of the palm, 0 at the wrist."""
    with gather() as g: box((.034, .085, .030), (.072, .148, .009), 'rubber', 0x15161a, r=.003, seg=1); box((.034, .085, .0352), (.064, .138, .001), 'glass', 0x30363c, r=0, seg=1)
    as_('phone', 'gripR', g); q = g
    with gather() as g: up = Matrix.Translation((.010, .075, .040)) @ Matrix.Rotation(PI / 2, 4, 'Z'); up = Matrix(((0, 1, 0, .012), (1, 0, 0, .078), (0, 0, 1, .042), (0, 0, 0, 1))); lathe([(.0001, -.055), (.028, -.055), (.038, .050)], 10, 'paint', 0xf4f1ea, up, axis='y'); lathe([(.0325, -.030), (.0385, .028)], 10, CLOTH, 0x8a5a36, up, axis='y'); lathe([(.040, .048), (.040, .056), (.034, .064), (.0001, .064)], 10, 'rubber', 0x2a2420, up, axis='y')
    as_('cup', 'gripR', g)
    with gather() as g:  # a paper bag on two cords. Hangs straight down from the fingers: y here is up, 0 at the fist
        b = box((0, -.40, 0), (.12, .32, .27), 'paint', 0xffffff, r=.004, seg=1); b.tint = 1.0; c = box((0, -.40, 0), (.123, .10, .273), 'paint', 0xf6f2ea, r=0, seg=1)
        for s in (-1, 1): sweep(spline([(s * .045, -.24, -.07), (s * .02, -.10, -.04), (0, -.015, 0), (s * .02, -.10, .04), (s * .045, -.24, .07)], 3), circle(.004, 3), CLOTH, 0x8a6f4a)
    as_('bag', 'gripL', g)
    with gather() as g:  # a push broom: the stick from 0 up, the head at 0
        sweep([(0, .05, 0), (0, 1.42, 0)], circle(.013, 6), 'wood', 0xc9a06a); box((0, .075, 0), (.42, .035, .06), 'wood', 0x9a3a2a, r=.004, seg=1); box((0, .030, 0), (.40, .060, .05), 'fabric', 0x2c2a28, r=0, seg=1)
    as_('broom', 'free', g)
    with gather() as g: csp_skate()
    as_('board', 'free', g)
    with gather() as g: n = 12 if level == 2 else 6; surf_()
    as_('surf', 'free', g)
    with gather() as g: ball_()
    as_('ball', 'free', g)
    with gather() as g:  # a day pack
        P = box((0, 1.17, -.185), (.27, .40, .13), 'rubber', 0xffffff, r=.045, seg=3 if level == 2 else 1); P.tint = 1.0; Q = box((0, 1.09, -.262), (.20, .18, .04), 'rubber', 0xd9d9d9, r=.018, seg=2 if level == 2 else 1); Q.tint = 1.0
        for s in (-1, 1): sweep(spline([(s * .085, 1.33, -.13), (s * .100, 1.435, -.04), (s * .105, 1.40, .075), (s * .115, 1.27, .128), (s * .135, 1.12, .085), (s * .140, 1.04, -.10)], 3), [(-.021, -.004), (.021, -.004), (.021, .004), (-.021, .004)], CLOTH, 0x2b2d33, up=(0, 0, 1))
    as_('pack', 'chest', g)


class Bare:  # what skateboard() and surfboard() of the people script ask for
    k = 1.0
    def __init__(s, level): s.level = level; s.at = lambda *v: v[2 - level]


def csp_skate(): SKATE(Bare(1))
def surf_(): SURF(Bare(1), Matrix.Identity(4))


def ball_():
    """A volleyball, 0 at its middle."""
    a = np.linspace(0, TAU, 11)[:-1]; G = np.array([[(math.sin(t) * math.cos(b) * .105, math.cos(t) * .105, math.sin(t) * math.sin(b) * .105) for b in a] for t in np.linspace(.02, PI - .02, 7)]); p = grid(G, 'paint', 0xf7f3e6, wrap=True, smooth=180); outward(p); c = np.arctan2(p.V[:, 2], p.V[:, 0]); k = np.sin(c * 3) > .2; p.C[k] = lin(0xf2c230); k = np.sin(c * 3) < -.7; p.C[k] = lin(0x2f6fb0)


DOG = 'body head foreL shinFL foreR shinFR hindL shinHL hindR shinHR tail'.split()
def dog_(level):
    """The dog of person_l, standing square, with a lead that js/crowd.js stretches to somebody's hand."""
    m = Bare(level); m.solids = []; col, belly, dark = 0xb9824c, 0xe9d9bd, 0x3a2618; body = ((0, .43, -.24), (0, .425, -.05), (0, .44, .16)); legs = [(s * .066, .38, z, s * .070, .21, z + b, s * .070, .025, z + c) for z, b, c in ((.17, -.012, .010), (-.24, .030, -.035)) for s in (1, -1)]
    def fn(p):
        q = p / .9 * .9; d = path(q, body, (.095, .098, .112), .04); d = smin(d, cone(q, (0, .49, .20), (0, .60, .30), .070, .058), .05); h = np.stack([np.abs(q[:, 0]), q[:, 1], q[:, 2]], 1); d = smin(d, ell(h, (0, .645, .335), (.066, .064, .080)), .03); d = smin(d, cone(h, (0, .625, .385), (0, .612, .470), .036, .024), .025); d = smin(d, ell(h, (.058, .655, .290), (.012, .055, .034)), .010)
        for l in legs: a, b, c = A3(*l[:3]), A3(*l[3:6]), A3(*l[6:]); d = smin(d, path(q, (a, b, c, c + A3(0, -.002, .035)), (.056, .029, .021, .022), .015), .03)
        return smin(d, path(q, ((0, .48, -.31), (0, .58, -.42), (0, .70, -.44), (0, .77, -.40)), (.026, .022, .017, .008), .01), .02) * .9
    def tone(V, N): q = V; c = np.tile(lin(col), (len(V), 1)); k = np.clip(step(.40, .33, q[:, 1]) * (q[:, 1] > .24) + step(.14, .06, q[:, 1]) + (q[:, 2] > .40) * .8 + step(.09, .13, q[:, 2]) * step(.52, .42, q[:, 1]) * (np.abs(q[:, 0]) < .07), 0, 1)[:, None]; c = c * (1 - k) + lin(belly) * k; e = (np.abs(q[:, 0]) > .054) * (q[:, 1] > .60) * (q[:, 2] < .33); c[e > 0] = lin(dark) * 1.6; c[(q[:, 2] > .478)] = lin(0x17120f); return c
    V, F = nets(fn, (-.62, -.03, -.62), (.62, .86, .62), .0085); V = settle(fn, V, 2, .0085); V, F = thin(V, F, 900 if level == 2 else 190); V = settle(fn, V, 1, .003); g = grad(fn, V, .004); N = g / np.maximum(1e-9, ln(g))[:, None]
    p = Part(V, F, 'skin', tone(V, N), N=N); p.sway = ZONE['coat'] / 255
    a = np.linspace(0, TAU, 9)[:-1]; C = np.array([A3(0, .555, .262) + A3(math.cos(t) * .069, math.sin(t) * .045, math.sin(t) * -.045) for t in a]); c = sweep(C, [(-.009, -.002), (.009, -.002), (.009, .003), (-.009, .003)], CLOTH, 0xffffff, closed=True); c.tint = 1.0; c.seed = 1 / 255
    for s in (1, -1): e = Part([(s * (.030 + .008 * math.cos(a)), .662 + .009 * math.sin(a), .408 - .004 * math.cos(a)) for a in np.linspace(0, TAU, 7)[:-1]], [tuple(range(6)) if s > 0 else tuple(range(6))[::-1]], 'glass', 0x0c0806); e.seed = 1 / 255
    if level == 2:  # the lead: x, y round it, z = 0 at the collar to 1 at the hand
        l = sweep([(0, 0, t) for t in np.linspace(0, 1, 9)], circle(.0055, 3), CLOTH, 0xffffff, up=(0, 1, 0), smooth=180); l.tint = 1.0; l.sway = ZONE['leash'] / 255
    return legs


def dog_weights(m, legs):
    V = m['P']; W = np.zeros((len(V), len(BONES))); x, y, z = V.T; soft = m['kind'] == KINDS['skin']; h = step(.545, .625, y + (z - .24) * .6) * (z > .1); t = step(-.33, -.40, z) * step(.44, .52, y); rest = np.where(soft, 1, 0) * np.ones(len(V)); W[:, 1] = np.where(soft, h, 0); rest = rest * (1 - W[:, 1]); W[:, 10] = rest * t; rest = rest * (1 - t)
    for i, l in enumerate(legs): near = (np.sign(x) == np.sign(l[0])) & (np.abs(z - l[2]) < .20); g = step(.37, .28, y) * near * rest; s = step(.24, .18, y); W[:, 2 + i * 2] = g * (1 - s); W[:, 3 + i * 2] = g * s
    W[:, 0] = np.maximum(0, rest - W[:, 2:10].sum(1)); hard = ~soft; W[hard, 0] = 0; W[np.nonzero(hard)[0], np.round(m['seed'][hard] * 255).astype(int)] = 1; return W


def bike_(level):
    """The beach cruiser of city_street.py, upright and rolling. Bones: 0 frame, 1 front wheel, 2 back wheel, 3 cranks, 4 and 5 pedals."""
    r, ax = .33, 1.12; tag = lambda i, *ps: [setattr(p, 'seed', i / 255) for p in ps]; two = level == 2; V3 = A3
    def bar(a, b, w, slot='paint', col=0xffffff, n=6 if two else 3): p = sweep([a, b], circle(w, n), slot, col); p.tint = 1.0 if slot == 'paint' else 0; return p
    for i, z in ((1, ax / 2), (2, -ax / 2)):
        with gather() as g:
            lathe([(math.cos(a) * .028 + r - .028, math.sin(a) * .028) for a in np.linspace(0, TAU, (7 if two else 4) + 1)], 24 if two else 10, 'rubber', 0xe6ddc6, axis='x', smooth=60)
            if two: lathe([(r - .05, -.010), (r - .036, -.010), (r - .036, .010), (r - .05, .010), (r - .05, -.010)], 24, 'chrome', 0xb9bec3, axis='x', smooth=30)
            for k in range(12 if two else 4): a = k * TAU / (12 if two else 4); sweep([(0, math.sin(a + .3) * .02, math.cos(a + .3) * .02), (0, math.sin(a) * (r - .045), math.cos(a) * (r - .045))], circle(.0028 if two else .006, 3), 'metal', 0xc9cdd1, caps=False)
        tag(i, *g); g.move(Matrix.Translation((0, r, z)))
    bb, st, hd, hl, ra, fa = V3(0, .30, -.10), V3(0, .74, -.24), V3(0, .86, .36), V3(0, .70, .41), V3(0, r, -ax / 2), V3(0, r, ax / 2)
    bar(hl, bb, .019); bar(hd - V3(0, .03, 0), V3(0, .66, -.17), .017); bar(bb, st, .016); bar(hl, hd + V3(0, .02, -.005), .022)
    for s in (-1, 1): bar(bb + V3(s * .03, 0, 0), ra + V3(s * .055, 0, 0), .010); bar(st + V3(s * .015, -.05, 0), ra + V3(s * .055, 0, 0), .009); bar(hl + V3(s * .045, -.03, .01), fa + V3(s * .055, 0, 0), .012)
    for z, a0, a1 in ((ax / 2, .15, 2.2), (-ax / 2, .3, 2.9)): aa = np.linspace(a0, a1, 8 if two else 4); P = np.array([[(x, r + math.sin(a) * (r + .022 - abs(x) * .3), z + math.cos(a) * (r + .022 - abs(x) * .3)) for x in (-.032, 0, .032)] for a in aa]); q = grid(P, 'paint', 0xffffff); q.tint = 1.0; q = grid(P, 'paint', 0xffffff, flip=True); q.tint = 1.0
    bar(st, st + V3(0, .16, -.05), .013, 'chrome', 0xcfd3d6); box((0, st[1] + .19, st[2] - .03), (.17, .05, .25), 'rubber', 0x6b4128, r=.02, seg=2 if two else 1); b = hd + V3(0, .10, -.03); bar(hd, b, .012, 'chrome', 0xcfd3d6)
    for s in (-1, 1): sweep(spline([b, b + V3(s * .08, .05, .05), b + V3(s * .22, .08, .02), b + V3(s * .31, .05, -.14), b + V3(s * .32, .04, -.22)], 2 if two else 1), circle(.011, 5 if two else 3), 'chrome', 0xcfd3d6); bar(b + V3(s * .316, .043, -.16), b + V3(s * .322, .038, -.27), .017, 'rubber', 0x6b4128)
    box((0, .86, .585), (.36, .22, .24), 'wood', 0xb08a52, r=0); box((0, .972, .585), (.33, .004, .21), 'wood', 0x4a3520, r=0)
    with gather() as g: lathe([(.085, -.003), (.092, -.003), (.092, .003), (.085, .003), (.085, -.003)], 14 if two else 7, 'chrome', 0xcfd3d6, axis='x'); [sweep([(s * .05, 0, 0), (s * .06, -s * .15, 0)], circle(.009, 4), 'chrome', 0xcfd3d6) for s in (-1, 1)]
    tag(3, *g); g.move(Matrix.Translation((0, .30, -.10)))
    for i, s in ((4, 1), (5, -1)): p = box((s * .11, .30 - s * .15, -.10), (.09, .022, .08), 'rubber', 0x202022, r=0); tag(i, p)


def far_(level):
    """Everybody across the park: one figure, whose pieces are painted per person."""
    B = Upright({}, True); m = Maker('far', 0, B); m.stick(2, (0xffffff, 0), 0xffffff, (0xffffff, 0xffffff), 0xffffff, 2.0); names = ['top', 'skin', 'hair'] + ['arm', 'fore', 'thigh', 'shin', 'shoe'] * 2
    for p, z in zip(Part.all, names): p.C[:] = 1.0 if z != 'shoe' else lin(0xb8b4ac); p.sway = ZONE[z] / 255; p.tint = 0.0
    a = B.trunk.at(.40); q = sweep([a, A3(0, .47, 0)], circle(1, 6), CLOTH, 0xffffff, scale=lambda t: np.array(((.14, .11), (.26, .22))[int(round(t))]), caps=False, smooth=180); outward(q); q.tint = 1.0; q.sway = ZONE['skirt'] / 255; return B


# ------------------------------------------------------------------------------------------------ build

def build(path_, only=None):
    keep, info = [], {}
    def out(name, level, m, W, bake_=True):
        packed(name, level, m, bake(m, .55 if name != 'things' else .1, name not in ('things',)) if bake_ else np.ones(len(m['P'])), W); say(name.ljust(10), level, 'vertices', len(m['P']), 'triangles', len(m['F']), 'bones a point', round(float((bytes4(W)[1] > 0).sum(1).mean()), 2))
        if level == 2: keep.append((name, m))
    for c in 'abcdefghkl':
        name = 'walk_' + c
        if only and name not in only: continue
        for level in (2, 1):
            Part.all.clear(); np.random.seed(ord(c)); PEOPLE['person_' + c](level); B, k = NOW['B'], NOW['m'].k
            if c == 'l': Part.all[:] = [p for p in Part.all if not (p.slot == CLOTH and np.allclose(p.C[0], lin(0xc8352b)))]  # the lead
            m = mesh_of(Part.all); V = m['P'] / k; zone = np.round(m['sway'] * 255).astype(int); W = weights(V, zone, m['kind'], B, c == 'b'); W = swing_tail(V, W, B) if c == 'f' else W; m['sway'] = np.where((zone == 0) & (m['kind'] == KINDS['skin']), ZONE['skin'], zone) / 255; m['seed'] = m['seed'] * 0
            # skin, hair and trousers are painted per person: keep only their shades
            C = m['C'].copy(); tone, hair, legs = PAINT[c]; sk, hr = m['kind'] == KINDS['skin'], zone == ZONE['hair']; lg = (m['kind'] == KINDS[CLOTH]) & (m['tint'] < .01) & (zone == 0) if c == 'c' else zone == ZONE['legs']; lg |= zone == ZONE['legs']
            C[sk] = C[sk] / lin(SKIN[tone]) * .8; C[hr] = C[hr] / lin(hair) * .85; m['sway'] = np.where(lg, ZONE['legs'] / 255, m['sway'])
            if legs is not None: C[lg] = C[lg] / lin(legs) * .95
            m['C'] = np.clip(C, 0, 1); m2 = dict(m); m2['P'] = V; out(name, level, m2, W); info[name] = dict(k=round(k, 4), man=int(B.man), rest={j: [round(float(v), 5) for v in getattr(o, a)] for s, o in B.sides.items() for j, a in (('sho' + s, 'sho'), ('elb' + s, 'elb'), ('wr' + s, 'wr'), ('hip' + s, 'hip'), ('knee' + s, 'knee'), ('ank' + s, 'ank'))})
    for name, fn in (('things', things), ('dog', dog_), ('bike', bike_), ('far', far_)):
        if only and name not in only: continue
        for level in (2, 1) if name not in ('far', 'things') else (0,) if name == 'far' else (2,):
            Part.all.clear(); r = fn(level); m = mesh_of(Part.all)
            if name == 'dog': W = dog_weights(m, r)
            elif name == 'far': W = weights(m['P'], np.zeros(len(m['P']), int), m['kind'], r, False); z = np.round(m['sway'] * 255); s = z == ZONE['skirt']; W[s] = 0; yy = m['P'][s, 1] < .7; xx = m['P'][s, 0]; q = np.nonzero(s)[0]; W[q, 0] = np.where(yy, .1, 1); W[q, B_['thighL']] = np.where(yy, .9 * step(-.2, .2, xx), 0); W[q, B_['thighR']] = np.where(yy, .9 * step(.2, -.2, xx), 0)
            else: W = np.zeros((len(m['P']), len(BONES))); W[np.arange(len(W)), np.round(m['seed'] * 255).astype(int)] = 1
            m['seed'] = m['seed'] * 0; out(name, level, m, W, name != 'things')
    HEAD['bones'], HEAD['zones'], HEAD['people'] = BONES, ZONE, info
    head = json.dumps(HEAD, separators=(',', ':')).encode(); head += b' ' * (-(len(head) + 4) % 4); data = len(head).to_bytes(4, 'little') + head + b''.join(BLOB)
    with open(path_, 'wb') as f: f.write(gzip.compress(data, 9, mtime=0))
    say('wrote', path_, os.path.getsize(path_) // 1024, 'KB from', len(data) // 1024); return keep


from mapkit import BLOB, HEAD
SKATE, SURF = None, None
if __name__ == '__main__':
    import importlib.util as iu
    spec = iu.spec_from_file_location('csp_raw', csp.__file__); raw = iu.module_from_spec(spec); spec.loader.exec_module(raw); SKATE, SURF = raw.skateboard, raw.surfboard  # untouched ones
    arg = sys.argv[sys.argv.index('--') + 1:]; opt = lambda k: arg[arg.index(k) + 1] if k in arg else None; only = opt('--only'); keep = build(arg[0], only and only.split(','))
    if opt('--blend'): mapkit._blend(keep, opt('--blend'))
