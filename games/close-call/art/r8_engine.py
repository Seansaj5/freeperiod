"""The R8's engine bay: a naturally aspirated V10 under its glass deck, with everything that bolts to it.

build() makes the left half (mirrored by the caller) and cuts the bay into the glasshouse skin; middle() makes what is
different on the two sides: lettering, tanks, hoses, looms, stickers, the oil filler and the lock.
"""
import math, os
import bpy
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import r8_spec as S

TV = TopView()
INTER = os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles', 'fonts', 'Inter.woff2')
CAST, CAST2, POLY, RUBBER, COVER = 0xa9aeb6, 0x9ba0a8, 0x17181c, 0x101114, 0x2b2e35   # cast alloy, rough alloy, black plastic, rubber, crackle grey
ALU, MACH, DARK, ZINC, COPPER = 0xb9bec6, 0xe2e5ea, 0x555a63, 0xb4ab93, 0xb5743c
WHITE, WARM, YELLOW, ORANGE, BLUE, RED = 0xf2f3f5, 0xffe8df, 0xf0bf1c, 0xe8731a, 0x2b6fd0, S.RED
CARB = S.CARB

# ---- where things are (left side; the engine runs along z, its ten cylinders 88 mm apart)
CYL = [-.796 - i * .088 for i in range(5)]
ZB = sum(CYL) / 5                                   # middle of the engine
XP, PW, PH, SPLIT = .108, .086, .098, .748          # plenum: middle, half width, height, height of its joint
PZ = (-.735, -1.196)                                # plenum's front and rear end
TH = (XP - .004, SPLIT + .050)                      # throttle body axis (x, y)
BANK = (.302, .606)                                 # middle of the cam cover's foot
TOWER, FRONT, NODE = (.402, .806, -1.292), (.398, .905, -.628), (0, .914, -.850)


def hi(): return S.LEVEL == 2
def lo(): return S.LEVEL == 0


# ------------------------------------------------------------------------------------------------ small tools

def aim(p, d, up=(0, 1, 0)):
    """A matrix at p whose z looks along d."""
    z = Vector(d).normalized(); u = Vector(up).normalized()
    if abs(z.dot(u)) > .95: u = Vector((0, 0, 1)) if abs(z.z) < .9 else Vector((1, 0, 0))
    x = u.cross(z).normalized(); return frame(p, x, z.cross(x))


def plan(o):
    """Drawing board lying flat, seen from behind and above the car: x to the reader's right, y forward, z up."""
    return frame(o, (-1, 0, 0), (0, 0, 1))


def stamp(make, Ms):
    """Make something once and put it in many places as single meshes."""
    with gather() as g: make()
    for p in g: Part.all.remove(p)
    out = Group()
    for p in g:
        V, F, k = [], [], len(p.V)
        for i, M in enumerate(Ms):
            M = np.array(M); V.append(p.V @ M[:3, :3].T + M[:3, 3]); flip = np.linalg.det(M[:3, :3]) < 0
            F += [tuple(j + i * k for j in (f[::-1] if flip else f)) for f in p.F]
        if V: out.append(Part(np.concatenate(V), F, p.slot, np.tile(p.C, (len(Ms), 1)), p.group, p.smooth, p.name, uv=p.uv, ao=p.ao))
    return out


def along(path, step):
    """Points at even distances along a path."""
    P = np.asarray(path, float); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    n = max(1, int(round(d[-1] / step))); t = np.linspace(0, d[-1], n + 1)
    return np.stack([np.interp(t, d, P[:, i]) for i in range(P.shape[1])], 1)


def loop(pts, n):
    """n even points round a closed outline."""
    return along(np.concatenate([pts, pts[:1]]), 1e-9 + sum(np.linalg.norm(np.roll(pts, -1, 0) - pts, axis=1)) / n)[:n]


def loft(rows, slot, col, caps=(True, True), **kw):
    """A skin over closed outlines of the same number of points."""
    R = np.asarray(rows, float); n, m = R.shape[:2]
    F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(n - 1) for j in range(m)]
    if caps[0]: F.append(tuple(range(m))[::-1])
    if caps[1]: F.append(tuple((n - 1) * m + j for j in range(m)))
    return outward(Part(R.reshape(-1, 3), F, slot, col, **{'smooth': 38, **kw}))


def word(s, size, depth, slot, col, M, fat=.012, shear=0.0, bevel=0.0, space=1.0, res=3, align='CENTER', name='letters', **kw):
    """Lettering. depth 0: printed (one flat layer)."""
    cu = bpy.data.curves.new('txt', 'FONT'); cu.font = bpy.data.fonts.load(INTER, check_existing=True)
    cu.body, cu.size, cu.extrude, cu.bevel_depth, cu.offset, cu.shear, cu.space_character = s, size, depth / 2, bevel, fat * size, shear, space
    cu.align_x, cu.align_y, cu.resolution_u = align, 'CENTER', res
    if depth == 0: cu.fill_mode = 'FRONT'
    p = curve_part(cu, slot, col, M @ Matrix.Translation((0, 0, depth / 2)), smooth=30, name=name, **kw)
    if depth == 0:
        n = np.array(M)[:3, 2]; a, b, c = (p.V[p.F[0][i]] for i in range(3))
        if np.dot(np.cross(b - a, c - a), n) < 0: p.F = [f[::-1] for f in p.F]
    return p


def socket(r=.004, col=MACH, washer=True):
    """A cap screw with a hexagon recess, head along z, head radius r."""
    n = S.pick(6, 8, 14)
    if not hi(): return lathe([(r, 0), (r, r * 1.1), (0, r * 1.1)], n, 'metal', col, name='bolts')
    n = 20 if r > .0042 else 14; w = [(r * 1.75, 0), (r * 1.75, r * .22), (r * 1.62, r * .30), (r, r * .30)] if washer else [(r, 0)]
    lathe(w + [(r, r * 1.18), (r * .88, r * 1.32), (r * .56, r * 1.32)], n, 'metal', col, name='bolts')
    lathe([(r * .60, r * 1.32), (r * .60, r * .62), (0, r * .55)], 6, 'metal', 0x6c717a, name='bolts', smooth=20)


def hexnut(r=.005, col=MACH, stud=True):
    """A flanged nut on its stud (or a hexagon bolt)."""
    if not hi(): return lathe([(r, 0), (r, r), (0, r)], 6, 'metal', col, name='bolts', smooth=20)
    lathe([(r * 1.55, 0), (r * 1.55, r * .16), (r * 1.15, r * .42), (r * .7, r * .42)], 16, 'metal', col, name='bolts')
    lathe([(r, r * .30), (r, r * 1.05), (r * .86, r * 1.22), (r * .55, r * 1.22)], 6, 'metal', col, name='bolts', smooth=20)
    lathe([(r * .55, r * 1.1), (r * .55, r * (1.75 if stud else 1.1)), (r * .4, r * (1.9 if stud else 1.05)), (0, r * (1.9 if stud else 1.05))], 10, 'metal', 0x8b8f97, name='bolts')


def bolts(ps, d=(0, 1, 0), r=.004, kind=socket, turn=.7, **kw):
    """Fasteners at points, all looking along d or each its own way."""
    d = [d] * len(ps) if np.ndim(d) == 1 else d
    if lo(): return
    return stamp(lambda: kind(r, **kw), [aim(p, q) @ Matrix.Rotation(turn * (i + 1) * 1.7, 4, 'Z') for i, (p, q) in enumerate(zip(ps, d))])


def boss(ps, d, r, h, slot='trim', col=CAST, down=.004):
    """Round bosses for the bolts to sit in."""
    d = [d] * len(ps) if np.ndim(d) == 1 else d
    return stamp(lambda: lathe([(r * 1.12, -down), (r, h * .8), (r * .9, h), (0, h)] if hi() else [(r * 1.1, -down), (r, h), (0, h)], S.pick(6, 6, 16), slot, col, name='boss'), [aim(p, q) for p, q in zip(ps, d)])


def quarter(ps, d, r=.0085, col=0x24262b):
    """Quarter-turn fasteners that hold the panels: a dished button with a slot, in a ring."""
    if lo(): return
    d = [d] * len(ps) if np.ndim(d) == 1 else d
    def one():
        if not hi(): return lathe([(r * 1.3, 0), (r, .0024), (0, .0028)], 7, 'metal', col, name='fasteners')
        lathe([(r * 1.3, 0), (r * 1.28, .0012), (r * 1.08, .0018), (r * 1.02, .0008), (r * .96, .0009), (r * .8, .0026), (0, .0031)], S.pick(6, 10, 22), 'metal', col, name='fasteners')
        if hi(): box((0, 0, .0031), (r * 1.25, r * .24, .0012), 'trim', S.INK, r=.0004, seg=1, name='fasteners'); lathe([(r * 1.42, 0), (r * 1.42, .0008), (r * 1.3, .0012)], 22, 'trim', RUBBER, name='fasteners')
    return stamp(one, [aim(p, q) @ Matrix.Rotation(.6 + i * 1.1, 4, 'Z') for i, (p, q) in enumerate(zip(ps, d))])


def band(p, d, r, up=(0, 1, 0), kind='worm'):
    """A hose clamp round p, across d: worm drive with its slots and screw, or a sprung one with two ears."""
    if lo(): return
    M = aim(p, d, up); w = .0052 if r > .011 else .0036; n = S.pick(6, 10, 26)
    if not hi(): lathe([(r, -w), (r + .0014, -w), (r + .0014, w), (r, w)], n, 'metal', ALU, M, name='clamps'); return
    lathe([(r - .0004, -w), (r + .0016, -w), (r + .0011, -w * .8), (r + .0011, w * .8), (r + .0016, w), (r - .0004, w)], n, 'metal', ALU if kind == 'worm' else 0x4a4e57, M, name='clamps')
    if kind == 'worm':
        k = min(1.0, r / .016) * .8 + .2
        box((0, r + .0034 * k, 0), (.0125 * k, .0058 * k, w * 1.75), 'metal', ALU, r=.0012 * k, M=M, name='clamps')
        T = M @ Matrix.Translation((.0062 * k, r + .0036 * k, 0)) @ Matrix.Rotation(PI / 2, 4, 'Y')
        lathe([(.0021 * k, 0), (.0021 * k, .0028 * k), (.0041 * k, .0030 * k), (.0041 * k, .0068 * k), (.0033 * k, .0076 * k), (0, .0072 * k)], 6, 'metal', MACH, T, name='clamps', smooth=20)
        stamp(lambda: box((0, r + .0011, 0), (.0009, .0005, w * 1.05), 'trim', S.INK, r=0, name='clamps'), [M @ Matrix.Rotation(-.028 / r * .1 - (i + 1) * .0024 / r - .0075 * k / r, 4, 'Z') for i in range(9)])
    else:
        for sx in (-1, 1): box((sx * .0042, r + .0040, 0), (.0016, .0085, w * 1.1), 'metal', 0x4a4e57, r=.0005, seg=1, M=M @ Matrix.Rotation(sx * -.25, 4, 'Z'), name='clamps')


def hose(pts, r, col=RUBBER, clamps=('worm', 'worm'), bead=True, slot='trim', smooth=4, print_=None, tight=False):
    """A rubber hose between two stubs; its ends swell over the bead and are clamped."""
    P = spline(pts, S.pick(1, 2, 7)); P = along(P, S.pick(.05, .022, .0085)) if len(P) > 3 else P
    L_ = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); T = L_[-1]
    def rad(t):
        s = min(t, 1 - t) * T
        return r * (1 + (.09 * math.exp(-((s - .019) / .0045) ** 2) if bead and hi() else 0))
    tube(P, rad, slot, col, n=S.pick(5, 7, 16), name='hoses', smooth=70)
    for end, k in ((P[0], P[1] - P[0]), (P[-1], P[-1] - P[-2])):
        i = 0 if end is P[0] or np.allclose(end, P[0]) else 1
        if clamps and clamps[i]: q = end + (1 if i == 0 else -1) * k / np.linalg.norm(k) * min(.010, T * .2); band(q, k, r * 1.02, kind=clamps[i])
    return P


def ribbed(pts, r, pitch=.0042, deep=.16, col=RUBBER, slot='trim', n=None):
    """Corrugated conduit."""
    if not hi(): return tube(along(spline(pts, 3), S.pick(.06, .03, 0) or .03), r, slot, col, n=S.pick(4, 6, 8), name='looms')
    pitch *= 1.15; P = along(spline(pts, 40), pitch / 4); k = [1, 1, 1 - deep, 1 - deep]
    return tube(P, lambda t: r * k[int(round(t * (len(P) - 1))) % 4], slot, col, n=n or 9, name='looms', smooth=30)


def tie(p, d, r, col=0x0c0d10, up=(0, 1, 0)):
    """A cable tie: strap, head and the cut-off tail."""
    if not hi(): return
    M = aim(p, d, up)
    lathe([(r, -.0013), (r + .0011, -.0013), (r + .0011, .0013), (r, .0013)], 14, 'trim', col, M, name='ties')
    box((0, r + .0018, 0), (.0040, .0032, .0040), 'trim', col, r=.0006, seg=1, M=M, name='ties'); box((.0014, r + .0052, 0), (.0009, .0050, .0021), 'trim', col, r=0, M=M, name='ties')


def wires(pts, cols, r=.0011, spread=None):
    """A few single wires side by side."""
    if lo(): return
    P = along(spline(pts, 3 if not hi() else 12), .02 if not hi() else .0035); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    side = np.cross(T, (0.0, 1.0, .02)); side /= np.linalg.norm(side, axis=1)[:, None]; g = spread or r * 2.1
    for i, c in enumerate(cols if hi() else cols[:1]): tube(P + side * (i - (len(cols) - 1) / 2) * g, r, 'trim', c, n=S.pick(3, 3, 6), name='wires', caps=False)


def plug(w=.016, h=.012, l=.024, col=POLY, lock=RED, ways=3):
    """An electrical connector: its mouth at z = 0, wires leaving at the far end."""
    if not hi(): return box((0, 0, l / 2), (w, h, l), 'trim', col, r=0, name='plugs')
    box((0, 0, .0035), (w * 1.14, h * 1.16, .007), 'trim', col, r=.0014, name='plugs')
    box((0, 0, l * .52), (w, h, l * .80), 'trim', col, r=.0012, name='plugs')
    for k in range(4): box((0, 0, l * (.36 + k * .13)), (w * 1.07, h * .72, l * .045), 'trim', col, r=.0003, seg=1, name='plugs')
    box((0, h * .5 + .0011, l * .34), (w * .42, .0024, l * .56), 'trim', col, r=.0006, seg=1, name='plugs')
    box((0, h * .5 + .0022, l * .18), (w * .30, .0018, l * .16), 'trim', lock, r=.0005, seg=1, name='plugs')
    for i in range(ways): lathe([(w * .11, l * .90), (w * .12, l * 1.0), (w * .07, l * 1.10), (0, l * 1.10)], 8, 'trim', 0x3a5a44, Matrix.Translation(((i - (ways - 1) / 2) * w * .27, 0, 0)), name='plugs')


def weld(P, r=.0026, closed=False, col=0xa4a9b1):
    """A welded seam laid like a row of coins."""
    if not hi(): return
    P = np.asarray(P, float); P = along(np.concatenate([P, P[:1]]) if closed else P, .0011)
    tube(P, lambda t: r * (1 + .20 * abs(math.sin(t * (len(P) - 1) * PI / 3.0))), 'metal', col, n=7, name='welds', smooth=50)


def cap(M, r, h, col=S.INK, grip=18, slot='trim', deep=.07):
    """A screw cap with grips."""
    n = S.pick(8, 14, grip * 4); k = (lambda a: 1 - deep * (math.sin(a * grip) > .25)) if hi() else None
    lathe([(r, 0), (r, h * .82)], n, slot, col, M, shape=k, name='caps', smooth=25)
    lathe([(r, h * .82), (r * .90, h), (r * .80, h * .98), (r * .78, h * .90), (0, h * .90)], n, slot, col, M, shape=k and (lambda a: 1 - deep * (math.sin(a * grip) > .25)), name='caps')
    lathe([(r * 1.10, -.003), (r * 1.10, .0), (r * 1.0, .001)], n if not hi() else 40, slot, col, M, name='caps')


def sticker(M, w, h, col=WHITE, lines=(), ink=0x121317, icon=None, edge=.0022):
    """A printed label: a coloured sheet with writing and, if asked, a warning sign at its left end."""
    if lo(): return
    plate(rounded([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], edge, S.pick(1, 1, 4)), .0004, 'trim', col, M, name='stickers')
    if not hi(): return
    left = -w / 2 + (h if icon else h * .12)
    if icon:
        c = Matrix.Translation((-w / 2 + h * .5, 0, .0008)); t = h * .40
        tri = lambda k: rounded([(-t * k, -t * .8 * k), (t * k, -t * .8 * k), (0, t * .95 * k)], t * .16, 3)
        plate(tri(1), .0003, 'trim', 0x101114, M @ c, name='stickers'); plate(tri(.72) - (0, t * .015), .0003, 'trim', YELLOW, M @ c @ Matrix.Translation((0, 0, .0004)), name='stickers')
        up = M @ c @ Matrix.Translation((0, 0, .0012))
        if icon == '!': word('!', t * 1.05, 0, 'trim', 0x101114, up @ Matrix.Translation((0, -t * .16, 0)), fat=.03, res=1)
        elif icon == 'hot':
            for i in (-1, 0, 1): sweep([(i * t * .22 + math.sin(k * 1.6) * t * .06, -t * .48 + k * t * .11, 0) for k in range(7)], [(-t * .035, 0), (t * .035, 0), (t * .035, .0002), (-t * .035, .0002)], 'trim', 0x101114, up=(0, 0, 1), name='stickers').move(up)
        else: plate(np.array([(-.05, .6), (.22, .6), (.06, .12), (.26, .12), (-.12, -.62), (0, -.08), (-.2, -.08)]) * t * .8 - (0, t * .12), .0002, 'trim', 0x101114, up, name='stickers')
    k = len(lines)
    for i, (s, z) in enumerate(lines): word(s, z, 0, 'trim', ink, M @ Matrix.Translation((left, h * (.5 - (i + .5) / k), .0008)), fat=.016, res=1, align='LEFT')


def diamonds(M, size, slot='metal', col=MACH, r=.058):
    """The marque: four linked diamonds in relief."""
    for i in range(4):
        q = loop(rounded([(size * .56, 0), (0, size * .56), (-size * .56, 0), (0, -size * .56)], size * .10, S.pick(1, 2, 5)), S.pick(4, 12, 40)) + ((i - 1.5) * size * .78, 0)
        sweep([(x, y, size * (.05 + .03 * (i % 2))) for x, y in q], circle(size * r, S.pick(4, 6, 10)), slot, col, closed=True, up=(0, 0, 1), name='emblem').move(M)


# ------------------------------------------------------------------------------------------------ the glasshouse skin

_stand = {}


def deckskin(c):
    """The skin to work on. Without a body yet, a stand-in with the height today's car has there."""
    if c is not None: return c
    if S.LEVEL not in _stand:
        roof = pchip([-1.90, -1.772, -1.329, -.886, -.443, -.05], [.84, .90, 1.03, 1.144, 1.214, 1.236])
        xs, zs = np.linspace(-.66, .66, 11), np.linspace(-1.9, -.1, 10); V, F = [], []
        for z in zs: V += [(x, float(roof(z)) - .22 * abs(x) ** 2.4, z) for x in xs]
        F = [(i * 11 + j, (i + 1) * 11 + j, (i + 1) * 11 + j + 1, i * 11 + j + 1) for i in range(9) for j in range(10)]
        _stand[S.LEVEL] = Skin(V, F, {}, 3)
    return _stand[S.LEVEL]


def lid(c, x, z):
    """Height of the deck over a point."""
    return (c.hit((x, 3, z), (0, -1, 0)) or c.near((x, 1.0, z))).y


# ------------------------------------------------------------------------------------------------ the engine, left half

def plenum():
    """One of the two intake plenums: a cast box whose flanks step in and out round the five runners."""
    m = S.pick(18, 34, 88); w, H = PW, PH
    sec = rounded([(-w, 0), (-w * .985, H * .40), (-w * .74, H * .985), (-w * .1, H), (w * .56, H * .985), (w * .95, H * .52), (w, H * .20), (w, 0)], [.004, .022, .020, .05, .022, .03, .02, .004], S.pick(1, 3, 6))
    sec = loop(sec, m); ctr = np.array([-.004, .050])
    ang = np.arctan2(sec[:, 1] - ctr[1], sec[:, 0] - ctr[0]); ring = np.stack([np.cos(ang), np.sin(ang)], 1) * .0445 + ctr
    t = np.roll(sec, -1, 0) - np.roll(sec, 1, 0); nn = np.stack([t[:, 1], -t[:, 0]], 1); nn /= np.linalg.norm(nn, axis=1)[:, None]   # outward
    inner = ease((-sec[:, 0] - w * .53) / (w * .08)) * ease((sec[:, 1] - H * .10) / (H * .10)); outer = ease((sec[:, 0] - w * .60) / (w * .10)) * ease((sec[:, 1] - H * .08) / (H * .10))
    zs = [PZ[0]]
    if S.LEVEL:
        q = S.pick(0, 1, 1)
        zs += [PZ[0] - .003, PZ[0] - .010, PZ[0] - .022] + sum([[z + .0375, z + .0345, z + .0315, z + .0285, z + .0255, z, z - .0255, z - .0285, z - .0315, z - .0345, z - .0375] if hi() else [z + .036, z + .026, z - .026, z - .036] for z in CYL], []) + ([-1.176, -1.183, -1.190] if hi() else [-1.180]) + [PZ[1]]
    else: zs += [PZ[0] - .018, -.95, -1.172, PZ[1]]
    rows = []
    for z in zs:
        front = min(1, max(0, (PZ[0] - z) / .024)); k = .80 + .20 * math.sqrt(max(0, 1 - (1 - front) ** 2)); s = sec * [k, k] + [0, 0]
        g = max(0.0, 1 - min(abs(z - c) for c in CYL) / .044)      # 1 in the middle of a runner, 0 between two
        out = float(np.clip((g - .2159) / .1364, 0, 1)) if S.LEVEL else .6
        fall = 1 + .035 * float(ease((-.80 - z) / .3))             # the casting grows a little towards the throttle
        s = s * [1, fall] + nn * ((out - 1) * .0125 * inner + (out - 1) * .0095 * outer)[:, None] * front
        b = float(ease((-1.158 - z) / (-1.158 - PZ[1]))) if S.LEVEL else float(z == PZ[1]); s = s * (1 - b) + ring * b
        rows.append([(XP + a, SPLIT + h, z) for a, h in s])
    q = loft(rows, 'trim', CAST, name='plenum', smooth=44)
    if hi(): q.C = q.C * (1 + .055 * np.sin(np.arange(len(q.C)) * 12.9898) * np.sin(np.arange(len(q.C)) * 78.233))[:, None]   # the grain of sand casting
    # the joint: a lip all round with bosses and bolts, and the black lower half
    foot = lambda e: rounded([(XP - w - e, PZ[0] + e), (XP + w + e, PZ[0] + e), (XP + w + e, -1.168 - e), (XP - w - e, -1.168 - e)], max(.004, .020 + e), S.pick(1, 3, 7))
    f = np.array([(x, SPLIT, z) for x, z in foot(.001)])
    sweep(f, rounded([(-.005, -.0085), (.0045, -.0085), (.0045, .0035), (-.005, .0035)], .0014, S.pick(1, 1, 3)), 'trim', CAST, closed=True, up=(0, 1, 0), name='plenum')
    if hi(): sweep([(x, SPLIT - .0100, z) for x, z in foot(.0012)], circle(.0022, 6), 'trim', 0x8c1a1f, closed=True, up=(0, 1, 0), name='plenum')   # the gasket shows as a red line
    lows = [[(x, y, z) for x, z in foot(e)] for y, e in ((SPLIT - .010, -.002), (SPLIT - .022, -.004), (SPLIT - .040, -.020), (SPLIT - .070, -.045))]
    loft(lows, 'trim', POLY, name='plenum low', smooth=30)
    if S.LEVEL:
        ps = [(XP + w + .0085, SPLIT - .009, z) for z in (CYL[0] + .044, *[c - .044 for c in CYL[:-1]], CYL[-1] - .034)] + [(XP - w - .0050, SPLIT - .009, z) for z in (CYL[0] + .044, *[c - .044 for c in CYL[:-1]], CYL[-1] - .034)]
        boss(ps, (0, 1, 0), .0078, .0145); bolts([(x, y + .0145, z) for x, y, z in ps], r=.0042)
    if hi():  # mould marks: parting line, a foundry clock, ejector dots
        for i, z in enumerate((-.770, -1.150)):
            for x in (-.030, .030): lathe([(.0052, 0), (.0050, .0006), (.0040, .0006), (.0039, .0002), (0, .0002)], 16, 'trim', CAST, aim((XP + x - .008, SPLIT + PH * 1.0 + (.0036 if i else -.0004), z), (0, 1, 0)), name='plenum')


def badgeplate():
    """The black inlay in the plenum's top that carries the lettering (which is added in middle())."""
    M = inlay(1); e = .0035
    out = rounded([(-.050, -.064), (.040, -.074), (.040, .074), (-.050, .064)], [.012, .010, .010, .012], S.pick(1, 3, 7))
    plate(out * 1.05, .0030, 'metal', MACH, M, r=.0008 if hi() else 0, name='inlay'); plate(out, .0042, 'gloss', 0x0c0d10, M, r=.0006 if hi() else 0, name='inlay')


def inlay(sx):
    """Drawing board on the plenum's top: readable from behind the car."""
    return plan((sx * (XP - .002), SPLIT + PH * 1.014 - .0003, -1.066))


def runners():
    """Five cast pipes that leave the plenum's flank and dive into the head, with flanges, injectors and their rail."""
    pts = lambda z: spline([(XP + PW * .70, .788, z), (.206, .789, z), (.232, .776, z), (.2455, .745, z), (.2455, .712, z), (.2415, .676, z)], S.pick(1, 3, 7))
    n = S.pick(6, 10, 22)
    for i, z in enumerate(CYL):
        P = pts(z); tube(P, lambda t: .0215 - .0040 * t, 'trim', CAST, n=n, name='runners', smooth=60)
        if S.LEVEL:
            box((.2405, .679, z), (.052, .009, .060), 'metal', ALU, r=.004, seg=S.pick(1, 1, 3), name='runners')
            bolts([(.2405 + a, .6835, z + b) for a, b in ((-.018, .022), (.018, -.022))], r=.0036)
        if hi():
            q = P[int(len(P) * .10):int(len(P) * .86)]; T = np.gradient(q, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.stack([-T[:, 1], T[:, 0], T[:, 2] * 0], 1); N *= np.sign(N[0][1]) or 1
            sweep(q + N * .0195, rounded([(-.0016, -.003), (.0016, -.003), (.0011, .0028), (-.0011, .0028)], .0006, 2), 'trim', CAST, up=N, name='runners')      # casting rib
            for k, r in ((int(len(P) * .22), .0228), (int(len(P) * .80), .0205)): lathe([(r - .003, -.0045), (r, -.0035), (r, .0035), (r - .003, .0045)], n, 'trim', CAST, aim(P[k], T[min(len(T) - 1, max(0, k - int(len(P) * .10)))]), name='runners')
    # injector rail
    X, Y = .2235, .8285; a, b = CYL[0] + .036, CYL[-1] - .036
    if S.LEVEL:
        sweep([(X, Y, a), (X, Y, b)], rounded([(-.0072, -.0072), (.0072, -.0072), (.0072, .0072), (-.0072, .0072)], .0026, S.pick(1, 1, 4)), 'metal', ALU, up=(0, 1, 0), name='rail')
        for z, d in ((a, 1), (b, -1)): lathe([(.0088, 0), (.0088, .006), (.0070, .008), (.0070, .013), (.0045, .014), (.0045, .024), (0, .024)], S.pick(6, 6, 6), 'metal', MACH, aim((X, Y, z), (0, 0, d)), name='rail', smooth=20)
        for z in (CYL[0] - .044, CYL[3] - .044): box((X - .013, Y - .001, z), (.026, .005, .013), 'metal', ALU, r=.0012, seg=1, name='rail'); bolts([(X - .020, Y + .0015, z)], r=.0036)
        def inj():
            lathe([(.0040, -.044), (.0052, -.043), (.0052, -.036), (.0078, -.034), (.0078, -.018), (.0062, -.016), (.0062, -.011), (.0074, -.010), (.0074, -.0068), (.0055, -.006)], S.pick(6, 6, 14), 'trim', 0x20242b, name='injectors')
            if hi():
                lathe([(.0066, -.0415), (.0072, -.0400), (.0066, -.0385)], 14, 'trim', 0x2f7d4a, name='injectors'); lathe([(.0066, -.0150), (.0074, -.0136), (.0066, -.0122)], 14, 'trim', 0x2f7d4a, name='injectors')
                with gather() as g: plug(.0125, .0095, .017, ways=2, lock=0x8a8d94)
                g.move(aim((.0065, -.024, 0) if False else (.0075, 0, -.025), (1, 0, .35), (0, 0, 1)))
        stamp(inj, [frame((X, Y, z), (1, 0, 0), (0, 0, -1)) for z in CYL])
        if hi():
            for z in CYL: wires([(X + .0265, Y - .0155, z), (X + .0300, Y - .0130, z - .003), (X + .0290, Y - .0080, z - .012), (X + .0190, Y - .0020, z - .024), (X + .0125, Y - .0010, z - .034)], (0x3b3e46, 0x6d2a2a), r=.0009)
        ribbed([(X + .0115, Y + .001, CYL[0] + .02), (X + .0125, Y + .002, CYL[2]), (X + .0115, Y + .001, CYL[-1] - .03), (X + .010, Y - .010, CYL[-1] - .055), (X + .002, Y - .042, CYL[-1] - .072), (.205, .742, -1.222), (.184, .717, -1.2195), (.1665, .7235, -1.217)], .0040, pitch=.0032)
        for z in CYL: tie((X + .0070, Y, z - .044 + .018), (0, 0, 1), .0098)


def bankframe(sx=1):
    """On the cam cover: x along the engine (to the reader's right, who stands beside the car), y up the slope, z out."""
    return frame((sx * BANK[0], BANK[1], ZB), (0, 0, -sx), (-sx, 1, 0))


def coil():
    """A pencil coil: finned red-rimmed head, black cap, its connector, one bolt."""
    k = S.pick(1, 1, 4)
    head = rounded([(-.0165, -.017), (.0165, -.017), (.0165, .010), (.008, .021), (-.008, .021), (-.0165, .010)], .005, k)
    if not hi():
        plate(head, .020, 'trim', 0xb8161f, Matrix.Translation((0, 0, .006)), name='coils'); plate(head * .86, .002, 'trim', POLY, Matrix.Translation((0, 0, .026)), name='coils'); return
    for i in range(6): plate(head * (1.0 if i % 2 else 1.075), .0032, 'trim', 0xc0141d if i % 2 else 0xd2202a, Matrix.Translation((0, 0, .004 + i * .0032)), r=.0004, seg=1, name='coils')
    plate(head * 1.03, .0030, 'trim', 0xd2202a, Matrix.Translation((0, 0, .0230)), r=.0010, name='coils')
    plate(head * .86, .0014, 'trim', 0x15161a, Matrix.Translation((0, 0, .0258)), r=.0006, name='coils')
    lathe([(.0125, -.012), (.0135, .0), (.0135, .0045), (.0105, .0052)], 18, 'trim', RUBBER, name='coils')
    box((0, .0265, .0100), (.015, .013, .008), 'trim', 0xc0141d, r=.002, name='coils'); lathe([(.0052, 0), (.0052, .0018), (.0040, .0018)], 14, 'metal', ALU, Matrix.Translation((0, .0275, .0138)), name='coils')
    box((0, -.0235, .0150), (.0215, .015, .0135), 'trim', 0xc0141d, r=.0018, name='coils')
    with gather() as g: plug(.0185, .0125, .021, col=0x1a1b20, lock=0xd0202a, ways=4)
    g.move(aim((0, -.030, .0150), (0, -1, -.10), (0, 0, 1)))


def head():
    """Cam cover with its two humps, ribs and bolts, five coils in the valley, the cylinder head and what hangs under it."""
    M = bankframe(); k = S.pick(1, 2, 4); LX, LY = .236, .074
    foot = rounded([(-LX, -LY), (LX, -LY), (LX, LY), (-LX, LY)], .016, k)
    plate(foot, .010, 'trim', COVER, M, r=.0015 if hi() else 0, name='camcover')
    # the hood of the cover: two humps over the camshafts, a valley with the coil wells between them
    hump = [(-.066, 0), (-.066, .017), (-.058, .034), (-.043, .041), (-.030, .037), (-.0235, .024), (-.0220, .013), (.0220, .013), (.0235, .024), (.030, .037), (.043, .041), (.058, .034), (.066, .017), (.066, 0)]
    q = rounded(hump, [0, .008, .010, .012, .008, .006, .003, .003, .006, .008, .012, .010, .008, 0], S.pick(1, 2, 5)); rows = []
    ends = [(0, .80), (.004, .93), (.012, 1.0)] if S.LEVEL else [(0, 1.0)]
    for d, s in ends + [(2 * (LX - .010) - d, s) for d, s in ends[::-1]]: rows.append([(-LX + .010 + d, y * (.94 + .06 * s), .009 + h * s) for y, h in q])
    loft(rows, 'trim', COVER, name='camcover', smooth=36).move(M)
    xs = [ZB - z for z in CYL]                                     # coil places along the bank
    if S.LEVEL:
        for sy in (-1, 1):
            for x in ([-LX + .030] + [(a + b) / 2 for a, b in zip(xs, xs[1:])] + [LX - .030]) if hi() else []:   # ribs over the humps
                rib = np.array([(y * 1.0, h) for y, h in q if y * sy > .021]); c0 = np.array([sy * .044, .008]); d = rib - c0; d /= np.linalg.norm(d, axis=1)[:, None]
                loop_ = np.concatenate([rib + d * .0026, (rib - d * .003)[::-1]]); loft([[(x + e, y, .009 + h) for y, h in loop_] for e in (-.0022, .0022)], 'trim', COVER, name='camcover', smooth=30).move(M)
        ps = [(x, sy * (LY - .001)) for sy in (-1, 1) for x in (-LX + .012, *[(a + b) / 2 for a, b in zip(xs, xs[1:])], LX - .012)] + [(-LX - .001, 0), (LX + .001, 0)]
        boss([M @ Vector((x, y, 0)) for x, y in ps], M.col[2][:3], .0098, .0150, col=COVER); bolts([M @ Vector((x, y, .0150)) for x, y in ps], M.col[2][:3], r=.0044)
        box((0, -.0435, .0505), (.336, .0215, .0060), 'gloss', 0x101115, r=.0015, seg=S.pick(1, 1, 3), M=M, name='camcover')   # field for the lettering
        stamp(coil, [M @ Matrix.Translation((x, 0, .020)) for x in xs])
        if hi():  # milled edges and a raised field for the lettering on the inner hump
            box((0, .043, .0515), (.330, .0075, .0030), 'metal', MACH, r=.0010, M=M, name='camcover')
            for sy in (-1, 1): lathe([(.017, 0), (.017, .004), (.0145, .0055), (.0145, .0045), (0, .0045)], 28, 'trim', POLY, aim(M @ Vector((-LX + .009, sy * .040, .030)), -Vector(M.col[0][:3])), name='camcover')
        # the coil loom along the lower edge, a tail to every connector
        e = [M @ Vector((x, -.071, h)) for x, h in ((-LX + .02, .050), (xs[0], .046), (xs[1], .046), (xs[2], .046), (xs[3], .046), (xs[4], .046), (LX, .046))]
        ribbed([tuple(p) for p in e], .0062)
        if hi():
            for x in xs:
                wires([tuple(M @ Vector(v)) for v in ((x, -.053, .0325), (x + .002, -.062, .034), (x + .010, -.069, .042), (x + .022, -.0705, .046))], (0x2b2d33, 0x7a4a28, 0x2f7d4a, 0xb03030), r=.0009)
                tie(M @ Vector((x + .034, -.071, .046)), M.col[0][:3], .0064, up=M.col[2][:3])
            stamp(lambda: [box((0, 0, .010), (.010, .004, .026), 'trim', POLY, r=.001, seg=1, name='clips')], [M @ Matrix.Translation((x + .044, -.0665, .026)) for x in xs[:-1]])
    # the head below the cover: rough casting with core plugs, bolted joint, spark side
    H = M @ Matrix.Translation((0, 0, -.034)); box((0, 0, 0), (2 * LX - .012, 2 * LY - .010, .066), 'metal', CAST2, r=.004, seg=1, M=H, name='head')
    if hi():
        for x in np.linspace(-.2, .2, 9): box((x, -LY + .004, 0), (.006, .008, .060), 'metal', CAST2, r=.0015, seg=1, M=H, name='head')
        for y in (-.040, .040): lathe([(.021, 0), (.021, .006), (.017, .008), (.017, .004), (0, .003)], 28, 'metal', ALU, H @ aim((-LX + .006, y, .004), (-1, 0, 0)), name='head')
    box((.175, .500, ZB), (.19, .16, .46), 'metal', CAST2, r=.01, seg=1, M=None, name='block')


def shield(rows_, cols_, at, col=0xb6bac1, amp=.0013, cell=.0115, **kw):
    """Embossed foil: at(u, v) gives a place and its normal; the hammered pattern is pressed into it."""
    P = []
    for i in range(rows_ + 1):
        r = []
        for j in range(cols_ + 1):
            p, n, (a, b) = at(i / rows_, j / cols_)
            h = (math.sin(a / cell * PI) * math.sin(b / cell * PI)) if hi() else 0
            r.append(Vector(p) + Vector(n) * (amp * h))
        P.append(r)
    return grid(np.array([[v[:] for v in r] for r in P]), 'metal', col, **{'name': 'shields', 'smooth': 80, **kw})


def fittings():
    """Small things on the castings: the cam adjusters' solenoids, a foil shield behind the head, ribs on the plenum's nose."""
    if lo(): return
    M = bankframe(); n = Vector(M.col[2][:3])
    for y in (-.043, .043):
        p = M @ Vector((-.214, y, .048)); lathe([(.0150, 0), (.0150, .004), (.0118, .005), (.0118, .024), (.0105, .026), (0, .026)], S.pick(4, 8, 26), 'metal', ALU, aim(p, n), name='solenoid')
        if hi():
            with gather() as g: plug(.0150, .0110, .020, ways=2, lock=0x8a8d94)
            g.move(aim(p + n * .017 + Vector((0, 0, .008)), (0, 0, 1), n)); box((.011, -.012, .0022), (.012, .010, .0044), 'metal', ALU, r=.001, seg=1, M=aim(p, n), name='solenoid'); bolts([aim(p, n) @ Vector((.0125, -.013, .0044))], n, r=.0032)
            end = M @ Vector((-.224, -.0705, .0520)); q = p + n * .017 + Vector((0, 0, .029))   # both leads run round the end of the cover into the coil loom
            wires([q, q + Vector((.002, -.002, .007)), M @ Vector((-.262, y * .4 - .010, .058)), M @ Vector((-.248, -.058, .056)), end], (0x2b2d33, 0x7a4a28), r=.0010)
    def back(u, v): x = .205 + .185 * u; z = -1.214 - .086 * v; return (x, .672 - .10 * u * u + .014 * math.sin(PI * v), z), (.25, 1, -.1), (x, z)
    shield(S.pick(2, 6, 60), S.pick(2, 3, 28), back, amp=.0012, cell=.0098, col=0xc2c6cd)
    for v in (0, 1): tube([back(u, v)[0] for u in np.linspace(0, 1, S.pick(3, 4, 14))], .0022, 'metal', ALU, n=S.pick(3, 4, 7), name='shields')
    bolts([(lambda q: (q[0], q[1] + .001, q[2]))(back(u, .10 if i % 2 else .88)[0]) for i, u in enumerate((.12, .45, .80))], (.2, 1, 0), r=.0040, kind=hexnut)
    for x in (-.034, .0, .034):   # cast ribs on the nose
        P = [(XP + x - .004, SPLIT + h, z) for h, z in ((.040, -.7345), (.066, -.7352), (.084, -.7385), (.0955, -.746), (.0975, -.760), (.0980, -.800), (.0985, -.850), (.0988, -.905))]
        P = spline(P, S.pick(1, 2, 6)); sweep(P, rounded([(-.0024, -.006), (.0024, -.006), (.0016, .0032), (-.0016, .0032)], .0008, S.pick(1, 1, 2)), 'trim', CAST, up=(0, .8, .6), scale=lambda t: (1, 1 - .75 * max(0, t - .75) * 4), name='plenum')


def exhaust():
    """The manifold under the head, wrapped in embossed foil: five bulges for five pipes, a seam and its screws."""
    if lo(): return
    a, b = CYL[0] + .050, CYL[-1] - .070; prof = pchip([0, .16, .45, .75, 1], [.348, .379, .396, .384, .350]); high = pchip([0, .16, .45, .75, 1], [.552, .545, .508, .465, .440])
    def at(u, v):
        z = a + (b - a) * u; g = max(math.exp(-((z - c + .01 * v) / .024) ** 2) for c in CYL)
        x, y = float(prof(v)), float(high(v)); return (x + .012 * g * math.sin(PI * min(1, v * 1.15)), y, z), (.93, .36 * (1 - 2 * v), 0), (z, v * .13)
    shield(S.pick(4, 26, 120), S.pick(3, 6, 28), at)
    e = [at(u, 0)[0] for u in np.linspace(0, 1, S.pick(4, 12, 60))]; tube(e, .0028, 'metal', ALU, n=S.pick(4, 5, 8), name='shields')
    bolts([(p[0] + .003, p[1] + .002, p[2]) for p in e[6::12]], (.5, .86, 0), r=.0036, kind=hexnut)
    for z in (CYL[1] - .044, CYL[3] - .044):    # lambda probes: hexagon, body, lead
        if hi(): lathe([(.0095, 0), (.0095, .006), (.0060, .007), (.0060, .022), (.0045, .024), (.0040, .034), (0, .034)], 6, 'metal', ZINC, aim((.392, .520, z), (.35, .94, 0)), name='probe'); tube(spline([(.403, .552, z), (.408, .580, z - .004), (.402, .622, z - .016), (.392, .652, z - .040)], 6), .0026, 'trim', 0x2a2c31, n=8, name='probe')


def throttle():
    """Throttle body on the plenum's rear end, its motor, and the ribbed rubber boot to the air box."""
    X, Y = TH; n = S.pick(10, 18, 44); z0 = PZ[1]
    lathe([(.0445, .002), (.0535, .000), (.0535, -.008), (.0500, -.009), (.0475, -.012), (.0475, -.030), (.0505, -.032), (.0505, -.038), (.0465, -.040), (.0455, -.047)], n, 'metal', ALU, Matrix.Translation((X, Y, z0)), name='throttle')
    if S.LEVEL:
        ps = [(X + math.cos(a) * .0545, Y + math.sin(a) * .0545) for a in (PI * .25, PI * .75, PI * 1.25, PI * 1.75)]
        stamp(lambda: lathe([(.0088, -.010), (.0088, .0), (.0080, .0015), (0, .0015)], S.pick(6, 8, 16), 'metal', ALU, name='throttle'), [aim((x, y, z0 - .006), (0, 0, -1)) for x, y in ps]); bolts([(x, y, z0 - .0075) for x, y in ps], (0, 0, -1), r=.0044)
        # motor and gear housing on the outer side
        A = frame((X + .046, Y - .006, z0 - .021), (0, 0, -1), (0, 1, 0)); o = rounded([(-.017, -.040), (.017, -.040), (.017, .018), (.010, .030), (-.010, .030), (-.017, .018)], .008, S.pick(1, 2, 6))   # its z looks along -x ... turned below
        A = frame((X + .044, Y - .004, z0 - .021), (0, 0, 1), (0, 1, 0)); A = A @ Matrix.Rotation(PI, 4, 'Y')
        plate(o, .013, 'trim', 0x1b1d22, A, r=.002 if hi() else 0, name='throttle'); plate(o * .84, .0165, 'trim', 0x22242a, A, r=.0015 if hi() else 0, name='throttle')
        if hi():
            for i in range(6): box((0, -.028 + i * .0085, .0166), (.022, .0018, .0018), 'trim', 0x22242a, r=.0005, seg=1, M=A, name='throttle')
            bolts([A @ Vector(v) for v in ((-.0135, -.0365, .0125), (.0135, -.0365, .0125), (-.0125, .021, .0125), (.0125, .021, .0125))], A.col[2][:3], r=.0026)
            with gather() as g: plug(.020, .013, .022, ways=5)
            g.move(aim((X + .052, Y - .046, z0 - .021), (.35, -1, 0), (0, 0, 1)))
        band((X, Y, z0 - .0465), (0, 0, 1), .0485, kind='worm', up=(-.5, 1, 0))
    # boot
    r0 = .0462; prof = [(r0, -.040), (r0 + .0012, -.041), (r0 + .0012, -.052)]
    k = 4 if hi() else 2
    for i in range(k):
        z = -.054 - i * (.036 / k); d = .036 / k
        prof += [(r0 - .001, z), (r0 + .0058, z - d * .30), (r0 + .0062, z - d * .5), (r0 + .0058, z - d * .70), (r0 - .001, z - d)] if hi() else [(r0, z), (r0 + .006, z - d * .5)]
    prof += [(r0 + .001, -.092), (r0 + .001, -.112)]
    lathe(prof, n, 'trim', RUBBER, Matrix.Translation((X, Y, z0)), name='throttle')
    band((X, Y, z0 - .0985), (0, 0, 1), r0 + .0014, kind='worm', up=(.6, 1, 0))


def airbox():
    """Carbon air box: a black tray, a folded lid with a stepped slab, spring clips and screws."""
    k = S.pick(1, 2, 5)
    foot = [(.088, -1.306), (.268, -1.306), (.352, -1.352), (.356, -1.474), (.088, -1.474)]
    def ring(e, y, r=.014, f=0.0): return [(x, y - f * (x - .088) - f * .55 * (-1.306 - z), z) for x, z in rounded(np.array(foot) + np.array([(1, -1), (-.4, -1), (-1, -.4), (-1, 1), (1, 1)]) * e, r, k)]
    loft([ring(.014, .690), ring(.004, .702), ring(.002, .772), ring(-.004, .774), ring(-.004, .782), ring(.002, .784)], 'trim', POLY, name='airbox', smooth=30)
    loft([ring(-.002, .784), ring(.000, .812, f=.05), ring(.003, .836, f=.12), ring(.012, .850, .012, .16), ring(.020, .8535, .010, .17), ring(.040, .8545, .008, .17)], 'carbon', CARB, name='airbox lid', smooth=26)
    if lo(): return
    # the slab along the inner side, a crease and the raised line that runs down to the outer corner
    slab = [(.096, -1.318), (.176, -1.318), (.205, -1.345), (.205, -1.440), (.180, -1.462), (.096, -1.462)]
    y = lambda x, z: .8545 - .17 * (x - .088) - .17 * .55 * (-1.306 - z)
    q = rounded(slab, .008, k); s = np.array([.150, -1.390]); loft([[(x, y(x, z) - .001, z) for x, z in q], [(x, y(x, z) + .0060, z) for x, z in s + (q - s) * .985], [(x, y(x, z) + .0085, z) for x, z in s + (q - s) * .94], [(x, y(x, z) + .0085, z) for x, z in s + (q - s) * .60]], 'carbon', CARB, name='airbox lid', smooth=30)
    if hi():
        P = [(x, y(x, z) + .0002, z) for x, z in spline([(.224, -1.326), (.262, -1.345), (.300, -1.385), (.318, -1.440)], 8)]; tube(P, lambda t: .0022 * math.sin(PI * min(1, .12 + t * .8)), 'carbon', CARB, n=8, name='airbox lid')
        # ribs on the tray, a lip with the gasket
        for x in np.linspace(.105, .255, 9): box((x, .737, -1.3045), (.0030, .056, .005), 'trim', POLY, r=.0008, seg=1, name='airbox')
        for z in np.linspace(-1.366, -1.462, 6): box((.3555, .737, z), (.005, .056, .0030), 'trim', POLY, r=.0008, seg=1, name='airbox')
        def clip():
            sweep(spline([(0, -.026, .0035), (0, -.012, .0085), (0, .004, .0070), (0, .018, .0100), (0, .024, .0060), (0, .021, .0022)], 5), rounded([(-.0055, -.0005), (.0055, -.0005), (.0055, .0005), (-.0055, .0005)], .0002, 1), 'metal', MACH, up=(0, .3, 1), name='clips')
            box((0, -.027, .003), (.015, .006, .007), 'trim', POLY, r=.001, seg=1, name='clips'); box((0, .0185, .0015), (.016, .0045, .006), 'trim', POLY, r=.001, seg=1, name='clips')
        stamp(clip, [frame((x, .786, -1.306), (1, 0, 0), (0, 1, 0)) for x in (.108, .240)] + [frame((.355, .770, z), (0, 0, -1), (0, 1, 0)) for z in (-1.392, -1.448)])
    quarter([(x, y(x, z), z) for x, z in ((.224, -1.455), (.330, -1.458), (.330, -1.366), (.236, -1.330))], (.16, 1, .09), r=.0072)
    # intake duct from the side panel
    r = rounded([(-.030, -.020), (.030, -.020), (.030, .020), (-.030, .020)], .010, S.pick(1, 2, 5)); P = along([(.345, .770, -1.412), (.366, .775, -1.412), (.392, .790, -1.412), (.425, .812, -1.412)], .004 if hi() else .04)
    sweep(P, r, 'trim', RUBBER, up=(0, 1, 0), scale=(lambda t: 1 + .07 * (int(t * (len(P) - 1)) % 4 < 2)) if hi() else None, name='airbox', smooth=30)


def brace():
    """One side of the X-brace: two forged arms from the middle to the bulkhead and to the strut tower, welded to their feet."""
    n0 = Vector(NODE); sec = rounded([(-.0145, -.0100), (.0145, -.0100), (.0145, .0060), (.0105, .0100), (.0060, .0100), (.0045, .0078), (-.0045, .0078), (-.0060, .0100), (-.0105, .0100), (-.0145, .0060)] if hi() else [(-.0145, -.0100), (.0145, -.0100), (.0145, .0100), (-.0145, .0100)], [.003, .003, .002, .002, .001, .001, .001, .001, .002, .002] if hi() else .003, S.pick(1, 1, 3))
    for end, mid_ in ((Vector(FRONT), .012), (Vector(TOWER) + Vector((0, .018, 0)), .010)):
        d = end - n0; f = Vector((d.x, 0, d.z)).normalized(); a = n0 + f * .066 + Vector((0, 0, 0)); b = end - f * .012
        P = [a, a + (b - a) * .33 + Vector((0, mid_, 0)), a + (b - a) * .70 + Vector((0, mid_ * .8, 0)), b]; P = spline([v[:] for v in P], S.pick(1, 3, 7))
        sweep(P, sec, 'metal', DARK, up=(0, 1, 0), scale=lambda t: (1.12 - .24 * t, 1.05 - .15 * t), name='xbrace', smooth=30)
        if hi():
            for e, t, s in ((P[0], P[1] - P[0], 1.16), (P[-1], P[-2] - P[-1], .90)):
                t = Vector(t).normalized(); A = frame(e, t.cross(Vector((0, 1, 0))), (0, 1, 0)); ring = loop(rounded([(-.0145, -.0100), (.0145, -.0100), (.0145, .0100), (-.0145, .0100)], .004, 3), 40) * s
                weld([(A @ Vector((x, y, 0)))[:] for x, y in ring], .0024, True)
            for sx in (-1, 1): tube([(p + np.array((f.z * sx, 0, -f.x * sx)) * .0136 * (1.12 - .24 * i / (len(P) - 1)) + (0, .0088, 0)) for i, p in enumerate(P)], .0009, 'metal', MACH, n=5, name='xbrace')  # the milled edge catches the light
    # feet
    if S.LEVEL:
        x, y, z = TOWER; o = rounded([(-.036, -.030), (.030, -.036), (.036, .020), (.004, .040), (-.030, .026)], .012, S.pick(1, 2, 6))
        plate(o, .010, 'metal', DARK, plan((x, y + .001, z)), r=.0022 if hi() else 0, name='xbrace'); bolts([(x + a, y + .011, z + b) for a, b in ((.024, -.022), (-.021, -.026), (.018, .017))], r=.0062, kind=hexnut)
        lathe([(.050, -.050), (.052, -.010), (.046, .0), (0, .0)], S.pick(8, 12, 36), 'trim', 0x202228, aim((x, y, z), (0, 1, 0)), name='tower')
        x, y, z = FRONT; box((x, y - .004, z + .006), (.050, .046, .012), 'metal', DARK, r=.004, seg=S.pick(1, 1, 3), name='xbrace'); bolts([(x + a, y + b, z) for a, b in ((-.018, .012), (.018, .012), (.018, -.020), (-.018, -.020))], (0, 0, -1), r=.0050, kind=hexnut)
        if hi():
            for sx in (-1, 1): plate(rounded([(0, 0), (.026, 0), (0, .020)], .003, 3), .004, 'metal', DARK, frame((x + sx * .015 - .002, y - .010, z), (0, 0, -1), (0, -1, 0)), r=.0008, name='xbrace')


def lining(c):
    """The shape of the side lining: at(j, z) gives a place on it (j runs up its profile, 0 at the shelf's edge, 10 under the deck), nrm(j, z) its normal."""
    zs = np.linspace(-.584, -1.478, S.pick(4, 12, 48)); T = {}
    prof = [(.408, 0, .640), (.409, 0, .650), (.411, .10, None), (.4215, .24, None), (.4245, .30, None), (.4315, .36, None), (.4365, .46, None), (.4395, .72, None), (.4440, .90, None), (.4530, .985, None), (.4585, 1.0, None)]
    def at(j, z):
        q = round(float(z), 6)
        if q not in T: T[q] = lid(c, .452, q) - .034
        i = min(len(prof) - 2, int(j)); f = j - i; p = [(x, y if y else .655 + (T[q] - .655) * v) for x, v, y in prof[i:i + 2]]; w = .012 * math.exp(-((z + 1.292) / .055) ** 2)   # makes room for the strut tower
        return np.array([p[0][0] * (1 - f) + p[1][0] * f + w * (1 - min(1, j / 6)), p[0][1] * (1 - f) + p[1][1] * f, z])
    def nrm(j, z):
        a, b, d = at(j + .05, z), at(j - .05, z), at(j, z + .004); n = np.cross(a - b, d - at(j, z)); n /= np.linalg.norm(n); return n if n[0] < 0 else -n
    return at, nrm, zs


def panel(c):
    """The carbon lining along the side: shelf, swage, a hexagon mesh with its frame, the lamp, buttons; below it foil and the bay wall."""
    at, nrm, zs = lining(c)
    js = np.arange(0, 10.01, S.pick(2.5, 1, .5)); R = np.array([[at(j, z) for j in js] for z in zs]); grid(R, 'carbon', CARB, name='sidepanel', smooth=30, flip=True)
    if lo(): return
    tube([at(0, z) for z in zs], .0034, 'trim', RUBBER, n=S.pick(4, 5, 8), name='sidepanel')                              # rubber edge
    # the mesh field: dark well, honeycomb, a frame round it
    put = lambda p, d: at(5.95 + 1.0 * p[1], p[0]) + nrm(6.5, p[0]) * (.0006 + d)
    flat = rounded(np.array([(-1.200, 0), (-.852, 0), (-.820, .075), (-1.160, .075)]), .012, S.pick(1, 2, 6))
    back = [put((z, v / .075), .0) for z, v in flat]; Part(back, [tuple(range(len(back)))], 'trim', S.INK, name='sidemesh')
    comb(flat, .0052 if hi() else .012, .0013, lambda p, d: put((p[0], p[1] / .075), .0006 + d), 'gloss', 0x24262c, .0022, name='sidemesh')
    e = np.array([put((z, v / .075), .001) for z, v in flat]); sweep(e, circle(.0026, S.pick(4, 5, 8)), 'metal', DARK, closed=True, name='sidemesh', up=[nrm(6.5, p[2]) for p in e])
    # buttons that hold it
    q = [(2.0, z) for z in (-.66, -.80, -.99, -1.17, -1.44)] + [(7.6, z) for z in (-.64, -.79, -1.20, -1.40)]
    quarter([at(j, z) for j, z in q], [nrm(j, z) for j, z in q])
    # the lamp: housing, two rows of light-emitting dots under a clear bar
    z = -.725; A = frame(at(6.9, z) + nrm(6.9, z) * .0008, (0, 0, -1), at(7.4, z) - at(6.4, z)); 
    if A.col[2][0] > 0: A = A @ Matrix.Rotation(PI, 4, 'Y')
    plate(rounded([(-.036, -.0125), (.036, -.0125), (.036, .0125), (-.036, .0125)], .005, S.pick(1, 2, 5)), .0045, 'gloss', 0x101115, A, r=.001 if hi() else 0, name='lamp'); 
    if hi(): stamp(lambda: [lathe([(.0043, 0), (.0043, .0010), (.0030, .0012), (0, .0012)], 12, 'glow', WARM, name='lamp'), lathe([(.0052, 0), (.0050, .0016), (.0043, .0010)], 12, 'metal', MACH, name='lamp')], [A @ Matrix.Translation((-.0250 + i * .0125, 0, .0046)) for i in range(5)])
    else: box((0, 0, .005), (.056, .008, .001), 'glow', WARM, r=0, M=A, name='lamp')
    # a strip of light under the top edge
    zz = zs[(zs < -.63) & (zs > -1.46)]; P = np.array([at(8.55, z) + nrm(8.4, z) * .0040 for z in zz]); up = [nrm(8.4, z) for z in zz]
    sweep(P, rounded([(-.0048, -.0045), (.0048, -.0045), (.0048, .0010), (-.0048, .0010)], .0008, S.pick(1, 1, 2)), 'gloss', 0x15161a, up=up, name='lightstrip')
    sweep(P + np.array(up) * .0012, [(-.0030, 0), (.0030, 0), (.0018, .0014), (-.0018, .0014)], 'glow', WARM, up=up, name='lightstrip')
    # foil and pressed wall under the shelf
    def foil(u, v): z = -.640 - .80 * u; return (.436 + .004 * math.sin(u * 40), .640 - .175 * v, z), (-1, 0, 0), (z, v * .175)
    shield(S.pick(2, 8, 110), S.pick(1, 2, 24), foil, col=0xa9adb5)
    if hi(): bolts([(.4385, .618, z) for z in np.linspace(-.67, -1.41, 7)], (-1, 0, 0), r=.0040, kind=hexnut)


def wallfront(c):
    """The bulkhead behind the seats: carbon trim with the small window, quilted insulation under it, a strip of light."""
    top = lid(c, .0, -.572) - .030; zf = lambda y: -.606 + .030 * (y - .60) / .5
    n = S.pick(2, 5, 14); xs = np.linspace(0, .462, S.pick(3, 8, 26)); edge = [lid(c, float(x), -.572) - .030 for x in xs]
    Y0 = .880; rows = []
    for v, dz in ((0, .000), (.03, -.010), (.10, -.013), (.90, -.010), (.97, -.007), (1, .004)): rows.append([(x, Y0 + (e - Y0) * v, zf(Y0 + (e - Y0) * v) + dz) for x, e in zip(xs, edge)])
    grid(np.array(rows), 'carbon', CARB, name='bulkhead', smooth=34)
    win = [(0, Y0 + .055), (.300, Y0 + .055), (.335, Y0 + .075), (.322, lid(c, .322, -.572) - .092), (.292, lid(c, .292, -.572) - .072), (.15, lid(c, .15, -.572) - .072), (0, top - .042)]; o = rounded(win, [0, .01, .02, .03, .03, .1, 0], S.pick(1, 2, 7))
    if win[4][1] > Y0 + .09:
        A = frame((0, 0, zf(1.02) - .0140), (-1, 0, 0), (0, 1, 0)) @ Matrix.Diagonal((-1, 1, 1, 1)); plate(o, .0030, 'gloss', 0x0a0b0f, A, name='bulkhead')
        sweep([(x, y, zf(1.02) - .0125) for x, y in o], rounded([(-.006, -.005), (.006, -.005), (.006, .005), (-.006, .005)], .002, S.pick(1, 1, 3)), 'trim', RUBBER, up=(0, 0, 1), name='bulkhead')
    if lo(): grid(np.array([[(x, y, zf(y) - d) for x in (0, .462)] for y, d in ((Y0 + .012, .002), (Y0, .010), (.44, .010))]), 'soft', 0x17181c, name='insulation'); return
    # quilted blanket
    a = .042; k = S.pick(1, 2, 8); g = a / k; H = Y0 - .455   # the lattice has its points on the seams, and its triangles run along them
    I, J = int(round(.462 / g)), range(int(.875 / g), int(.455 / g) - 1, -1); V, F = [], []
    for y in J:
        for i in range(I + 1):
            u = min(abs((i + e * y) % k - (k if (i + e * y) % k > k / 2 else 0)) for e in (1, -1)) / k * 2; V.append((i * g, y * g, zf(y * g) - .0040 - .0090 * (1 - (1 - min(1, u)) ** 2.6)))
    for q in range(len(J) - 1):
        for i in range(I):
            n0 = q * (I + 1) + i; p00, p10, p01, p11 = n0, n0 + 1, n0 + I + 1, n0 + I + 2; b = J[q] - 1   # p0x: the upper row
            F += [(p00, p10, p11), (p00, p11, p01)] if (i + b + 1) % k == 0 and k > 1 else [(p00, p10, p01), (p10, p11, p01)]
    Part(V, F, 'soft', 0x23252b, name='insulation', smooth=70)
    if hi():
        st = []
        for i in range(-9, 22):
            for sg in (1, -1):
                for t in np.arange(0, .62, .0072):   # thread along the seams
                    x = t; y = (i * a - x) if sg == 1 else (x - i * a)
                    if 0 < x < .436 and Y0 - H < y < Y0 - .010 and y > .60: st.append(frame((x, y, zf(y) - .0048), (1, -sg, 0), (0, 0, -1) if False else (sg, 1, 0)))
        if st: stamp(lambda: box((0, 0, 0), (.0046, .0011, .0011), 'soft', 0xa81c26, r=0, name='stitch'), st)
        ps = [((i + j) * a / 2, (i - j) * a / 2) for i in range(12, 34) for j in range(-22, -4)]; ps = [(x, y) for i, (x, y) in enumerate(ps) if .02 < x < .43 and .66 < y < Y0 - .03 and (round(x / (a / 2)) % 4 == 1) and (round(y / (a / 2)) % 4 == 3)]
        stamp(lambda: [lathe([(.0105, 0), (.0100, .0010), (.0045, .0018), (.0045, .0040), (.0030, .0048), (0, .0048)], 18, 'metal', ALU, name='studs')], [aim((x, y, zf(y) - .0045), (0, 0, -1)) for x, y in ps])
    grid(np.array([[(x, yy, zf(yy) - d) for x in (0, .462)] for yy, d in ((.862, .0030), (.8885, .0010))]), 'trim', 0x0d0e11, name='insulation')   # closes the joint above the blanket
    # the light under the trim's edge
    P = [(x, Y0 - .0040, zf(Y0) - .0150) for x in np.linspace(0, .405, S.pick(2, 3, 12))]; sweep(P, rounded([(-.0050, -.0040), (.0050, -.0040), (.0050, .0040), (-.0050, .0040)], .001, 1), 'gloss', 0x15161a, up=(0, 1, 0), name='lightstrip')
    sweep([(x, y - .0040, z - .0010) for x, y, z in P], [(-.0034, -.0012), (.0034, -.0012), (.0034, .0010), (-.0034, .0010)], 'glow', WARM, up=(0, 1, 0), name='lightstrip')
    quarter([(x, Y0 + .022, zf(Y0 + .022) - .0125) for x in (.05, .17, .30, .425)], (0, 0, -1))


def bottom(c):
    """What closes the bay below: tray with pressed beads, rear wall, side walls, the chassis rails."""
    y = S.BAY_FLOOR
    grid(np.array([[(x, y, z) for x in (0, .23, .46)] for z in (-.56, -1.04, -1.52)]), 'trim', 0x0b0c0f, name='tray', flip=True)
    grid(np.array([[(.4595, v, z) for v in (y, .66)] for z in (-.56, -1.52)]), 'trim', 0x15171b, name='tray', flip=True)
    grid(np.array([[(x, v if v else lid(c, x, -1.5185) - .026, -1.5185) for v in (y, .72, .80, 0)] for x in np.linspace(0, .46, S.pick(3, 5, 10))]), 'trim', 0x121317, name='tray')
    if lo(): return
    for x in (.38, .43): sweep([(x, y, -.60), (x, y, -1.48)], [(-.010, 0), (.010, 0), (.006, .006), (-.006, .006)], 'trim', 0x101115, up=(0, 1, 0), name='tray')
    sweep([(.405, .600 - .16, -.580), (.405, .600 - .16, -1.51)], rounded([(-.020, -.02), (.020, -.02), (.020, .02), (-.020, .02)], .005, 2), 'metal', 0x4a4e56, up=(0, 1, 0), name='tray')


def crossmember():
    """The panel behind the air boxes that carries the lock and the rubber stops."""
    sec = rounded([(-.022, -.070), (.026, -.070), (.026, .006), (.010, .016), (-.022, .010)], .005, S.pick(1, 2, 4))
    sweep([(0, .800, -1.496), (.30, .800, -1.496), (.455, .800, -1.482)], sec, 'trim', 0x16181c, up=(0, 1, 0), name='crossmember')
    if S.LEVEL: boss([(.30, .808, -1.494)], (0, 1, 0), .016, .010, 'trim', POLY); lathe([(.0125, 0), (.0135, .010), (.0115, .020), (.006, .023), (0, .021)], S.pick(6, 8, 22), 'trim', RUBBER, aim((.30, .817, -1.494), (0, 1, 0)), name='stops'); quarter([(.10, .8135, -1.497), (.205, .8135, -1.497), (.405, .8115, -1.488)], (0, 1, 0))


# ------------------------------------------------------------------------------------------------ the deck

GLASS = [(-.10, -.598), (.368, -.598), (.396, -.622), (.392, -1.405), (.362, -1.436), (-.10, -1.442)]
GILL = [(.414, -.640), (.440, -.652), (.438, -1.380), (.414, -1.400)]
BAR = .030                                          # the frit: how far the black border reaches into the glass


def on2(pts, r, n=5, step=.03):
    """A rounded outline in the plan with no long gaps, so that cuts follow the surface."""
    return dense(rounded(pts, r, n), step, closed=True)


def deck(c):
    """Cuts the bay into the glasshouse: glass with its black border, slotted gills beside it, honeycomb behind, all in one frame."""
    n = S.pick(2, 3, 7); X, (z0, z1) = S.BAY_X, S.BAY_Z
    g = np.array(GLASS); inner = g + np.array([(0, -BAR * 1.2), (-BAR, -BAR * 1.2), (-BAR, -BAR), (-BAR, BAR), (-BAR, BAR * 1.1), (0, BAR * 1.1)])
    win = c.cut(on2(inner, [0, .035, .040, .050, .050, 0], n), TV, facing=.02); c.patch(win, PANE, 0x3c444f, -.0040, name='deckglass')
    border, _ = c.hole(on2(GLASS, [0, .018, .020, .026, .026, 0], n), TV, .014, 'trim', RUBBER, roll=.0015, facing=.02, name='deckframe'); c.patch(border, 'gloss', 0x07080a, -.0040, name='frit')
    gill, _ = c.hole(on2(GILL, .008, n), TV, .020, 'gloss', 0x101116, roll=.002, facing=.02, name='deckframe'); c.patch(gill, 'trim', 0x060709, -.0200, name='gills')
    vent, _ = c.hole(on2([(-.1, -1.4640), (.372, -1.4580), (.425, -1.436), (.440, -1.446), (.432, -1.494), (.400, -1.508), (-.1, -1.5120)], [0, .02, .01, .008, .02, .01, 0], n), TV, .022, 'gloss', 0x101116, roll=.002, facing=.02, name='deckframe')
    ring, _ = c.hole(on2([(-.1, z1), (X - .012, z1), (X, z1 - .03), (X, z0 + .06), (X - .030, z0), (-.1, z0)], [0, .02, .03, .03, .03, 0], n), TV, .034, 'trim', 0x0c0d10, roll=.003, inward=(0, -1, 0), facing=.02, name='deckframe')
    c.patch(ring, 'gloss', 0x0e0f13, .0004, name='deckframe')
    if lo():
        c.patch(vent, 'trim', 0x0a0b0e, -.010, name='vents'); return
    # slats of the gills
    zs = np.arange(-.664, -1.376, -.0165 if hi() else -.026)
    for z in zs:
        P = [Vector((x, lid(c, x, z) - .0035, z)) for x in (.4125, .427, .4415)]
        sweep([p[:] for p in P], rounded([(-.0068, -.0050), (-.0056, -.0060), (.0068, .0018), (.0056, .0028)], .0006, 1), 'gloss', 0x17181d, up=(0, 1, 0), name='gills')
    # rubber round the glass
    o, m = c.drape(halfway(GLASS, [0, .018, .020, .026, .026, 0], n), TV, -.0022); tube(o, .0022, 'trim', RUBBER, n=S.pick(3, 3, 7), name='deckseal')
    o, m = c.drape(halfway([(-.1, z1 - .008), (X - .018, z1 - .008), (X - .008, z1 - .034), (X - .008, z0 + .062), (X - .036, z0 + .008), (-.1, z0 + .008)], [0, .02, .03, .03, .03, 0], n), TV, -.030)
    tube(o if hi() else o[::2], .0068, 'trim', RUBBER, n=S.pick(4, 4, 12), name='deckseal')
    # goose-neck hinge and the gas strut lying beside the glass
    y = lid(c, .335, -.60); q = lambda x, z, d: (x, lid(c, x, z) - d, z)
    sweep(spline([q(.340, -.640, .013), q(.340, -.606, .016), (.340, y - .040, -.588), (.340, y - .072, -.600), (.340, y - .088, -.613)], S.pick(1, 2, 6)), rounded([(-.0070, -.0030), (.0070, -.0030), (.0070, .0030), (-.0070, .0030)], .001, 1), 'metal', 0x2b2d33, up=(0, 0, 1), name='hinges', smooth=60)
    if hi():
        box((.340, y - .086, -.616), (.034, .036, .010), 'metal', 0x2b2d33, r=.002, name='hinges'); lathe([(.0062, -.013), (.0062, .013)], 14, 'metal', ALU, aim((.340, y - .070, -.600), (1, 0, 0)), name='hinges'); bolts([(.330, y - .092, -.6215), (.350, y - .092, -.6215)], (0, 0, -1), r=.0036)
        box(q(.340, -.668, .0125), (.030, .005, .062), 'metal', 0x2b2d33, r=.0015, name='hinges'); bolts([q(.340, -.655, .0155), q(.340, -.683, .0155)], (0, -1, 0), r=.0036)
    a, b = Vector(q(.408, -.700, .032)), Vector((.4265, lid(c, .43, -1.16) - .066, -1.150)); d = (b - a).normalized(); l = (b - a).length
    lathe([(.0030, .012), (.0030, l * .46)], S.pick(4, 5, 12), 'metal', MACH, aim(a, d), name='gasstrut'); lathe([(.0032, l * .455), (.0074, l * .46), (.0074, l * .955), (.0050, l * .965), (.0050, l * .985)], S.pick(5, 7, 20), 'gloss', 0x0b0c0f, aim(a, d), name='gasstrut')
    if hi():
        for p, s in ((a, 1), (b, -1)): lathe([(0, -.0072), (.0056, -.0060), (.0066, 0), (.0056, .0060), (0, .0072)], 14, 'trim', POLY, aim(p, (1, 0, 0)), name='gasstrut'); lathe([(.0050, 0), (.0050, .014), (.0036, .016)], 12, 'trim', POLY, aim(p, d * s), name='gasstrut'); lathe([(.0036, 0), (.0036, .018), (.0070, .0185), (.0070, .022)], 6, 'metal', ZINC, aim(p, (1, 0, 0)), name='gasstrut')


def halfway(pts, r, n):
    """The left half of an outline as an open line that starts and ends in the middle of the car."""
    q = np.array(pts, float); q[0, 0] = q[-1, 0] = 0; return dense(rounded(q, r, n), .03)


def decklines(c):
    """Across the whole deck: honeycomb in five fields, heating wires, dots along the frit, six slim louvres."""
    y = lambda x, z, d=0.0: Vector((x, lid(c, x, z) - d, z))
    zf = lambda x: -1.4640 + .006 * (x / .372) ** 2 + (.022 * float(ease((abs(x) - .372) / .055)) if abs(x) > .372 else 0); zr = lambda x: -1.5120 + .004 * (x / .40) ** 2 + (.016 * float(ease((abs(x) - .395) / .04)) if abs(x) > .395 else 0)
    bars = [-.262, -.092, .092, .262]
    xs = np.linspace(-.446, .446, 60); o = [(x, zf(x) + .007) for x in xs] + [(x, zr(x) - .007) for x in xs[::-1]]   # a cell wider than its opening, so that no wall ends in the air
    comb(o, S.pick(.02, .013, .0070), .0014, lambda p, d: y(p[0], p[1], .0024 + d), 'gloss', 0x24262c, .010, name='vents')
    for x in bars: sweep([y(x, z, .0010)[:] for z in np.linspace(zf(x) + .002, zr(x) - .002, 5)], rounded([(-.0022, -.012), (.0022, -.012), (.0022, .0014), (-.0022, .0014)], .0006, S.pick(1, 1, 2)), 'metal', MACH, up=(0, 1, 0), name='vents')
    sweep([y(x, zf(x) + .0035, -.0002)[:] for x in np.linspace(-.436, .436, S.pick(5, 17, 61))], rounded([(-.0030, -.002), (.0030, -.002), (.0024, .0016), (-.0024, .0016)], .0008, S.pick(1, 1, 3)), 'metal', ALU, up=(0, 1, 0), name='vents')
    # louvres: six slim wings standing on little feet, thicker than a pencil line and no more
    for i in range(6):
        z = -.690 - i * .1330; w = .386 if i < 5 else .380; P = [y(x, z - .010 * (1 - (x / w) ** 2), -.0068) for x in np.linspace(-w, w, S.pick(5, 9, 33))]
        sec = [(-.0105, -.0010), (-.005, .0014), (.0035, .0020), (.0095, .0006), (.0108, -.0005), (.0095, -.0012), (0, -.0014)]; sec = rounded(sec, .001, 2) if hi() else sec
        sweep([p[:] for p in P], [(-a, b) for a, b in sec], 'gloss', 0x0d0e12, up=(0, 1, .06), name='louvres', smooth=60, scale=lambda t: (1 - .25 * abs(2 * t - 1) ** 6, 1))
        if S.LEVEL:
            for x in (-w + .010, w - .010): p = y(x, z - .010 * (1 - (x / w) ** 2), .0020); box(p[:], (.0080, .0160, .0110), 'gloss', 0x0d0e12, r=.0015, seg=1, name='louvres')
    if not hi(): return
    for i in range(17):  # heating wires; the bars that feed them are under the black border
        z = -.654 - i * .0455; w = .369; tube([y(x, z - .006 * (1 - (x / w) ** 2), .0052)[:] for x in np.linspace(-w, w, 25)], .00042, 'metal', COPPER, n=3, name='heater')
    dots = []
    for row, (e, r) in enumerate(((.0030, .0014), (.0066, .0011), (.0098, .0008), (.0125, .0005))):
        o = on2(np.array([(.366, -.634), (.362, -1.375), (.332, -1.409), (-.332, -1.409), (-.362, -1.375), (-.366, -.634)]) * [1 - e / .36, 1] + [0, 0], [.040, .050, .050, .050, .050, .040], 7)
        for k, (x, z) in enumerate(along(np.concatenate([o, o[:1]]), .0062)): z = -1.02 + (z + 1.02) * (1 - e / .39); p = y(x, z + (0.0031 if row % 2 and abs(x) > .33 else 0), .0038); dots.append((aim(p, c.normal(p)), r))
    for r in {q for _, q in dots}: stamp(lambda: Part([(math.cos(a) * r, math.sin(a) * r, 0) for a in np.arange(6) * TAU / 6], [(0, 1, 2, 3, 4, 5)], 'gloss', 0x07080a, name='frit'), [M for M, q in dots if q == r])


# ------------------------------------------------------------------------------------------------ what differs left and right

def names(c):
    """All the lettering on the engine, right way round on both banks."""
    if lo(): word('VORSA', .030, .002, 'metal', MACH, inlay(1) @ Matrix.Translation((.002, 0, .0042)), res=1); word('V10', .046, .002, 'metal', MACH, inlay(-1) @ Matrix.Translation((-.002, 0, .0042)), res=1); return
    r = S.pick(1, 1, 4); d = .0026; e = .0004 if hi() else 0
    L_, R_ = inlay(1) @ Matrix.Translation((-.005, 0, .0042)), inlay(-1) @ Matrix.Translation((.005, 0, .0042))
    diamonds(L_ @ Matrix.Translation((0, .022, 0)), .0245, r=.085); word('VORSA', .0245, d, 'metal', MACH, L_ @ Matrix.Translation((0, -.026, 0)), fat=.022, bevel=e, res=r, space=1.06)
    word('V10', .0440, d * 1.4, 'metal', MACH, R_ @ Matrix.Translation((0, .012, 0)), fat=.030, shear=.16, bevel=e, res=r); word('5.2 LITRE', .0118, d * .8, 'metal', 0xd2202a, R_ @ Matrix.Translation((0, -.031, 0)), fat=.020, res=r, space=1.12)
    for sx in (-1, 1):
        M = bankframe(sx)
        word('VORSA   5.2 V10', .0165, .0016, 'metal', MACH, M @ Matrix.Translation((0, -.0435, .0535)), fat=.02, res=S.pick(1, 1, 3), space=1.30)
        if hi():
            for i, z in enumerate(CYL): word(str(i + (1 if sx < 0 else 6)), .0135, 0, 'trim', WHITE, M @ Matrix.Translation(((ZB - z) * sx, .001, .0476)), res=2, fat=.02)
    if hi():
        at, nrm, _ = lining(c); p, u, v = at(7.55, -1.0) + nrm(7.55, -1.0) * .0004, at(7.55, -.93) - at(7.55, -1.07), at(7.8, -1.0) - at(7.3, -1.0); K = np.diag([-1.0, 1, 1])
        for sx in (-1, 1): word('V10  PERFORMANCE', .0190, .0014, 'metal', MACH, frame(p, u, v) if sx > 0 else frame(K @ p, K @ -u, K @ v), fat=.016, shear=.16, res=2, space=1.10)
        word('1 - 6 - 5 - 10 - 2 - 7 - 3 - 8 - 4 - 9', .0082, 0, 'trim', 0xd8dade, plan((0, .8119, -1.040)) @ Matrix.Rotation(PI / 2, 4, 'Z'), res=1, fat=.016)


def node():
    """The middle of the X-brace: a forged star with a milled disc."""
    h, R = .0165, .072; out = []; arms = [Vector((-1 * sx * abs(e[0]), 0, e[2] - NODE[2])).normalized() for sx, e in ((1, FRONT), (1, TOWER), (-1, TOWER), (-1, FRONT))]
    arms = [Vector((v.x, v.z)) for v in arms]   # on the plan board x runs to the reader's right
    arms = sorted(arms, key=lambda v: math.atan2(v.y, v.x))
    for i, a in enumerate(arms):
        b = arms[(i + 1) % 4]; na, nb = Vector((-a.y, a.x)), Vector((-b.y, b.x)); p, q = a * R + na * h, b * R - nb * h
        k = (q - p); m = (a * R + na * h); den = a.x * b.y - a.y * b.x; t = ((q.x - p.x) * b.y - (q.y - p.y) * b.x) / den; c_ = p + a * t   # where the two edges meet
        out.append(a * R - na * h); n = S.pick(3, 6, 14)
        for j in range(n + 1):
            t = j / n; pp, qq = p.lerp(c_, .18), q.lerp(c_, .18)
            if j == 0: out.append(p)
            out.append(pp * (1 - t) ** 2 + c_ * (2 * t * (1 - t)) + qq * t * t)
    M = plan((0, NODE[1] - .0115, NODE[2])); plate(np.array([v[:] for v in out]), .0245, 'metal', DARK, M, r=.0050 if S.LEVEL else 0, seg=S.pick(1, 2, 4), name='xbrace')
    if lo(): return
    T = M @ Matrix.Translation((0, 0, .0245)); lathe([(.0270, -.002), (.0270, .0022), (.0255, .0034), (.0235, .0034), (.0228, .0022), (0, .0022)], S.pick(8, 16, 56), 'metal', MACH, T, name='xbrace')
    lathe([(.0226, .0024), (0, .0024)], S.pick(8, 16, 48), 'gloss', 0x0c0d10, T, name='xbrace'); diamonds(T @ Matrix.Translation((0, 0, .0026)), .0115, r=.085)
    bolts([T @ Vector((a.x * .045, a.y * .045, 0)) for a in arms], r=.0052)


def strutbar():
    """A turned bar from strut tower to strut tower, with threaded ends you could set its length with."""
    x, y, z = TOWER; P = spline([(-x + .052, y + .040, z + .010), (-.20, y + .070, z + .024), (0, y + .076, z + .028), (.20, y + .070, z + .024), (x - .052, y + .040, z + .010)], S.pick(2, 4, 14))
    tube(P, .0090, 'metal', ALU, n=S.pick(5, 9, 24), name='strutbar', smooth=60)
    if lo(): return
    for sx, e, t in ((-1, P[0], P[0] - P[1]), (1, P[-1], P[-1] - P[-2])):
        A = aim(e, t); lathe([(.0106, -.014), (.0106, -.002), (.0094, .0)], 6, 'metal', 0x8b9098, A, name='strutbar', smooth=20)
        lathe([(.0062 + (.0006 if i % 2 else 0), i * .0011) for i in range(0, 16)] if hi() else [(.0064, 0), (.0064, .016)], S.pick(4, 8, 14), 'metal', MACH, A, name='strutbar'); lathe([(.0105, .0035), (.0105, .0085)] + [(.0, .0085)], 6, 'metal', RED, A, name='strutbar', smooth=20)
        c_ = Vector(e) + Vector(t).normalized() * .026; lathe([(.0125, -.0065), (.0140, -.0045), (.0140, .0045), (.0125, .0065), (.0070, .0065), (.0070, -.0065)], S.pick(6, 10, 26), 'metal', ALU, aim(c_, (0, 0, 1)), name='strutbar')
        for s in (-1, 1): plate(rounded([(-.016, -.040), (.016, -.040), (.013, .012), (-.013, .012)], .006, S.pick(1, 2, 5)), .0040, 'metal', DARK, frame((c_.x, c_.y, c_.z + s * .0098 - .002), (1, 0, 0), (0, 1, 0)), r=.0008 if hi() else 0, name='strutbar')
        bolts([(c_.x, c_.y, c_.z + .0120)], (0, 0, 1), r=.0062, kind=hexnut); bolts([(c_.x, c_.y, c_.z - .0120)], (0, 0, -1), r=.0062, kind=hexnut)
    if hi(): word('VORSA  PERFORMANCE', .0090, .0005, 'metal', 0x2a2c31, plan((0, y + .076 + .0088, z + .028)), res=2, fat=.02, space=1.15)


def valley():
    """Between the plenums: a carbon strip on six studs. Behind them the oil filler with its handle, the dipstick, and the plate that says what this is."""
    M = plan((0, .8080, -.962)); plate(rounded([(-.0170, -.196), (.0170, -.196), (.0170, .206), (-.0170, .206)], .007, S.pick(1, 2, 6)), .0035, 'carbon', CARB, M, r=.0008 if hi() else 0, name='valley')
    box((0, .772, -.962), (.022, .070, .36), 'trim', POLY, r=.003, seg=1, name='valley'); bolts([(0, .8115, z) for z in (-.775, -.942, -1.142)], r=.0046)
    if lo(): return
    # oil filler
    O = (0, .800, -1.236); lathe([(.030, -.12), (.030, -.012), (.033, -.010), (.033, .000), (.0265, .001)], S.pick(6, 10, 36), 'metal', CAST2, aim(O, (0, 1, 0)), name='oilfiller')
    A = aim(O, (0, 1, 0)); cap(A, .0275, .013, col=0x101114, grip=14); lathe([(.0205, .0118), (.0205, .0140), (.0190, .0148), (0, .0148)], S.pick(6, 10, 32), 'metal', MACH, A, name='oilfiller')
    H = plan((O[0], O[1] + .0145, O[2])) @ Matrix.Rotation(.35, 4, 'Z'); plate(rounded([(-.0070, -.021), (.0070, -.021), (.0070, .021), (-.0070, .021)], .0035, S.pick(1, 2, 5)), .0100, 'metal', MACH, H, r=.0016 if hi() else 0, name='oilfiller')
    if hi():
        F = H @ Matrix.Translation((0, 0, .0101)); plate(rounded([(-.0055, -.0085), (.0055, -.0085), (.0055, .0085), (-.0055, .0085)], .0012, 3), .0003, 'trim', YELLOW, F, name='oilfiller')
        can = np.array([(-.0040, -.0024), (.0018, -.0024), (.0022, .0002), (.0046, .0018), (.0044, .0024), (.0018, .0010), (-.0008, .0010), (-.0008, .0018), (-.0016, .0018), (-.0016, .0010), (-.0040, .0010)]); plate(can, .0002, 'trim', 0x101114, F @ Matrix.Translation((0, 0, .0004)), name='oilfiller')
    # dipstick with its yellow loop
    q = Vector((-.026, .806, -1.292)); lathe([(.0052, -.20), (.0052, -.004), (.0068, -.003), (.0068, .004), (.0045, .006)], S.pick(4, 6, 14), 'metal', CAST2, aim(q, (0, 1, .15)), name='dipstick')
    ring = [(q.x + math.cos(a) * .0105, q.y + .020 + math.sin(a) * .0120, q.z + .003) for a in np.linspace(0, TAU, S.pick(4, 8, 24), endpoint=False)]; tube(ring, .0024, 'trim', YELLOW, n=S.pick(3, 4, 9), closed=True, name='dipstick')
    # the plate between the air boxes
    M = plan((0, .812, -1.392)) @ Matrix.Rotation(.10, 4, 'X'); plate(rounded([(-.079, -.078), (.079, -.078), (.079, .070), (-.079, .070)], .010, S.pick(1, 2, 6)), .014, 'trim', POLY, M, r=.003 if hi() else 0, name='nameplate')
    word('V10', .058, .0045, 'metal', MACH, M @ Matrix.Translation((0, .018, .014)), fat=.028, shear=.16, bevel=.0006 if hi() else 0, res=S.pick(1, 1, 4)); word('5.2 VORSA', .0165, .0030, 'metal', MACH, M @ Matrix.Translation((0, -.030, .014)), fat=.022, bevel=.0004 if hi() else 0, res=S.pick(1, 1, 3), space=1.08)
    if hi():
        for i in range(5): box((0, -.050 - i * .0052, .0142), (.120, .0018, .0016), 'trim', POLY, r=.0005, seg=1, M=M, name='nameplate')
        bolts([M @ Vector((sx * .070, y, .014)) for sx in (-1, 1) for y in (-.068, .060)], M.col[2][:3], r=.0040)


def sensors():
    """Pressure sensor on the left plenum, vacuum union with its hose on the right one, and the foundry's marks."""
    if lo(): return
    y = SPLIT + PH + .0005; p = Vector((XP + .040, y - .001, -.782)); box((p.x, p.y + .004, p.z), (.020, .009, .034), 'trim', POLY, r=.002, seg=S.pick(1, 1, 3), name='sensor'); lathe([(.0085, 0), (.0085, .016), (.007, .018), (0, .018)], S.pick(4, 8, 24), 'trim', POLY, aim(p + Vector((0, .006, -.004)), (0, 1, 0)), name='sensor')
    if hi():
        bolts([(p.x, p.y + .0085, p.z + .0125)], r=.0032)
        with gather() as g: plug(.015, .011, .020, ways=3)
        g.move(aim((p.x + .007, p.y + .015, p.z - .004), (1, 0, .1), (0, 1, 0))); wires([(p.x + .030, p.y + .015, p.z - .002), (p.x + .042, p.y + .013, p.z + .002), (p.x + .058, p.y - .002, p.z + .012), (p.x + .070, p.y - .012, p.z + .022), (.2335, .829, -.748)], (0x2b2d33, 0x2f7d4a, 0xb03030), r=.0010)
    q = Vector((-XP - .040, y - .002, -.782)); lathe([(.0150, -.002), (.0142, .003), (.0115, .0036), (.0072, .0040), (.0068, .014)], S.pick(4, 6, 28), 'metal', ALU, aim(q, (0, 1, 0)), name='sensor')
    hose([(q.x, q.y + .010, q.z), (q.x, q.y + .026, q.z + .002), (q.x - .004, q.y + .034, q.z + .018), (q.x - .010, q.y + .026, q.z + .050), (q.x - .014, .846, -.700), (q.x - .010, .846, -.664), (q.x - .004, .846, -.622)], .0068, clamps=('spring', None)); lathe([(.0150, -.002), (.0150, .003), (.0090, .008)], S.pick(4, 8, 24), 'trim', RUBBER, aim((q.x - .004, .846, -.6175), (0, 0, -1)), name='sensor')
    if hi():
        for sx in (-1, 1): word('VO 107 133 ' + ('L' if sx > 0 else 'R'), .0085, .0008, 'trim', CAST, plan((sx * (XP - .002), y + .0024, -1.153)), res=1, fat=.02)


def tanks():
    """Coolant tank on the right, hydraulic fluid on the left, the battery's jump post."""
    k = S.pick(1, 2, 5); cx, cz = -.347, -.713
    def ring(r, y, f=1.0): return [(cx + a * r, y, cz + b * r * f) for a, b in rounded([(math.cos(t) * 1.0, math.sin(t) * 1.0) for t in np.arange(8) * TAU / 8 + TAU / 16], .16, k)]
    T = .788; loft([ring(.046, .650), ring(.052, .655), ring(.054, .706), ring(.0555, .708), ring(.0555, .713), ring(.054, .715), ring(.0535, .762), ring(.049, T - .006), ring(.046, T), ring(.032, T + .0015)], 'trim', 0x9fa4ac, name='tank', smooth=28)
    A = aim((cx, T, cz), (0, 1, 0))
    if lo(): cap(A, .0270, .0230, col=0x0e0f12)
    if S.LEVEL:
        lathe([(.0300, -.002), (.0300, .006), (.0275, .007)], S.pick(6, 12, 40), 'trim', 0x9fa4ac, A, name='tank'); C_ = A @ Matrix.Translation((0, 0, .0075)); cap(C_, .0270, .0180, col=0x0e0f12, grip=16)
        B = plan((cx, T + .0075 + .0163, cz)); plate(rounded([(-.021, -.0045), (.021, -.0045), (.021, .0045), (-.021, .0045)], .002, 3), .0060, 'trim', 0x0e0f12, B, r=.001 if hi() else 0, name='caps')
    if hi():
        lathe([(.0205, 0), (.0205, .0006), (.0190, .0006)], 40, 'trim', RED, B, name='caps'); word('COOLANT', .0046, 0, 'trim', WHITE, B @ Matrix.Translation((0, .0100, .0005)), res=1); word('HOT', .0058, 0, 'trim', YELLOW, B @ Matrix.Translation((0, -.0102, .0005)), res=1, fat=.02)
        Q = frame((cx, .738, cz - .0545 * math.cos(TAU / 16)), (-1, 0, 0), (0, 1, 0))   # its rear face
        for i, (y, w) in enumerate(((.014, .016), (.005, .009), (-.004, .009), (-.013, .016))): box((-.006, y, .0004), (w, .0012, .0012), 'trim', 0x2a2d33, r=0, M=Q, name='marks')
        word('MAX', .0050, 0, 'trim', 0x22242a, Q @ Matrix.Translation((.010, .014, .0009)), res=1); word('MIN', .0050, 0, 'trim', 0x22242a, Q @ Matrix.Translation((.010, -.013, .0009)), res=1)
        for a in (TAU / 8, TAU * 3 / 8 + TAU / 4): p = Vector((cx + math.cos(a) * .054, .7105, cz + math.sin(a) * .054)); box(p[:], (.020, .005, .020), 'trim', 0x9fa4ac, r=.002, seg=2, name='tank'); bolts([p + Vector((math.cos(a), 0, math.sin(a))) * .003 + Vector((0, .0025, 0))], r=.0036)
        sticker(frame((cx + .0545 * math.cos(TAU / 16) + .0003, .736, cz), (0, 0, 1), (0, 1, 0)) @ Matrix.Rotation(0, 4, 'Z'), .034, .020, YELLOW, (('CAUTION', .0052), ('DO NOT OPEN HOT', .0026)), icon='hot')
    # hydraulic reservoir: a translucent pot in a strap
    hx, hz = .356, -.700; A = aim((hx, .660, hz), (0, 1, 0)); n = S.pick(6, 12, 40)
    lathe([(.026, 0), (.031, .003), (.0325, .010), (.0325, .046), (.0335, .047), (.0335, .052), (.0325, .053), (.0325, .088), (.029, .096), (.022, .098)], n, 'trim', 0xd9d3bd, A, name='tank'); lathe([(.0330, .012), (.0330, .044)], n, 'trim', 0xc9a25a, A, name='tank')
    if lo(): cap(A @ Matrix.Translation((0, 0, .098)), .0235, .0165, col=0x15161a)
    if S.LEVEL:
        cap(A @ Matrix.Translation((0, 0, .098)), .0235, .0165, col=0x15161a, grip=12); lathe([(.0342, .060), (.0342, .071)], n, 'metal', DARK, A, name='tank')
        box((hx + .030, .7255, hz), (.040, .011, .016), 'metal', DARK, r=.0015, seg=1, name='tank')
    if hi():
        B = plan((hx, .7733 + .0003, hz)); word('HYDRAULIC', .0042, 0, 'trim', WHITE, B @ Matrix.Translation((0, .0055, 0)), res=1); word('FLUID', .0052, 0, 'trim', YELLOW, B @ Matrix.Translation((0, -.0045, 0)), res=1)
        for i in range(5): lathe([(.0334, .0155 + i * .0068), (.0334, .0165 + i * .0068)], 5, 'trim', 0x2a2d33, A, arc=.26 if i % 4 else .5, a0=-PI / 2 - .35, name='marks')
    hose([(hx - .004, .664, hz - .002), (hx - .010, .640, hz - .004), (.335, .600, -.690), (.330, .540, -.672)], .0085, clamps=('spring', None))


def frontend():
    """What sits between the engine and the bulkhead: timing cover, belt and pulleys, thermostat with its hoses, oil filter, pressure ball."""
    if lo(): box((0, .60, -.700), (.40, .24, .05), 'metal', CAST2, r=0, name='timing'); return
    z = -.7300; k = S.pick(1, 2, 5)
    o = rounded([(-.300, .640), (-.205, .735), (-.070, .725), (-.052, .690), (.052, .690), (.070, .725), (.205, .735), (.300, .640), (.170, .470), (-.170, .470)], [.02, .02, .02, .02, .02, .02, .02, .02, .05, .05], k)
    plate(o, .024, 'metal', CAST2, frame((0, 0, z), (1, 0, 0), (0, 1, 0)), r=.003 if hi() else 0, name='timing')
    if hi():
        for a, b in (((-.27, .645), (-.13, .52)), ((.27, .645), (.13, .52)), ((-.19, .715), (-.08, .56)), ((.19, .715), (.08, .56)), ((-.10, .70), (.0, .60)), ((.10, .70), (.0, .60))):
            d = Vector((b[0] - a[0], b[1] - a[1])); box((d.length / 2, 0, .0255), (d.length, .006, .007), 'metal', CAST2, r=.0015, seg=1, M=frame((a[0], a[1], z), (d.x, d.y, 0), (-d.y, d.x, 0)), name='timing')
        edge = along(np.concatenate([o, o[:1]]) * [.955, .985] + [0, .008], .052); ps = [(x, y, z + .024) for x, y in edge[:-1]]; boss(ps, (0, 0, 1), .0085, .005, 'metal', CAST2); bolts([(x, y, zz + .005) for x, y, zz in ps], (0, 0, 1), r=.0044, kind=hexnut, stud=False)
    # pulleys: x, y, radius, grooved
    P = [(0, .505, .066, 1), (.158, .545, .034, 1), (.112, .655, .030, 0), (-.020, .655, .050, 1), (-.150, .560, .047, 1)]; zb = z + .046
    for x, y, r, g in P:
        A = aim((x, y, zb), (0, 0, 1)); n = S.pick(6, 14, 46)
        prof = [(r + .004, -.0125), (r + .004, -.0110)] + sum([[(r + .0012, -.0105 + i * .0035), (r - .0008, -.0088 + i * .0035)] for i in range(6)] if g and hi() else [[(r, -.0105), (r, .0105)]], []) + [(r + .004, .0110), (r + .004, .0125), (r - .004, .0125), (r - .006, .004), (r * .45, .004), (r * .42, .011), (r * .20, .011), (0, .011)]
        lathe(prof, n, 'metal' if g else 'trim', 0x7d828b if g else 0x26282d, A, name='pulleys'); lathe([(r * .28, -.030), (r * .28, -.004)], 10, 'metal', CAST2, A, name='pulleys')
        if hi():
            bolts([(x + math.cos(a) * r * .32, y + math.sin(a) * r * .32, zb + .011) for a in np.arange(3 if r < .04 else 5) * TAU / (3 if r < .04 else 5)], (0, 0, 1), r=.0032, kind=hexnut, stud=False)
            if r > .045: stamp(lambda: lathe([(r * .115, 0), (0, 0)], 12, 'trim', S.INK, name='pulleys'), [aim((x + math.cos(a) * r * .66, y + math.sin(a) * r * .66, zb + .0044), (0, 0, 1)) for a in np.arange(6) * TAU / 6])
    pts = np.array([(x + math.cos(a) * (r + .0018), y + math.sin(a) * (r + .0018)) for x, y, r, _ in P for a in np.linspace(0, TAU, S.pick(6, 14, 60), endpoint=False)])   # the belt is the outline round all of them
    c_ = pts.mean(0); hull = []; q = sorted(map(tuple, pts))
    for seq in (q, q[::-1]):
        h = []
        for p in seq:
            while len(h) > 1 and (h[-1][0] - h[-2][0]) * (p[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0]) <= 0: h.pop()
            h.append(p)
        hull += h[:-1]
    B = dense(hull, .02, True) if hi() else np.array(hull); prof = [(-.0105, .0024), (.0105, .0024)] + (sum([[(.0105 - i * .0035, 0), (.0088 - i * .0035, -.0016)] for i in range(6)], []) + [(-.0105, 0)] if hi() else [(.0105, 0), (-.0105, 0)])
    out = np.array([(x - c_[0], y - c_[1], 0) for x, y in B]); sweep([(x, y, zb) for x, y in B], prof, 'trim', 0x131418, closed=True, up=out, name='belt', smooth=25)
    # thermostat housing and the coolant crossover
    A = aim((0, .7120, -.700), (0, 1, .25)); lathe([(.034, -.030), (.034, -.004), (.040, -.003), (.040, .004), (.031, .006), (.028, .020), (.018, .029), (0, .031)], S.pick(6, 12, 36), 'metal', ALU, A, name='thermostat')
    ps = [A @ Vector((math.cos(a) * .0365, math.sin(a) * .0365, .004)) for a in (.5, .5 + TAU / 3, .5 + 2 * TAU / 3)]; boss(ps, A.col[2][:3], .0085, .004, 'metal', ALU); bolts([p + Vector(A.col[2][:3]) * .004 for p in ps], A.col[2][:3], r=.0044)
    for sx in (-1, 1): hose([(sx * .026, .716, -.700), (sx * .070, .724, -.697), (sx * .130, .726, -.704), (sx * .185, .708, -.716), (sx * .212, .690, -.735)], .0145, clamps=('worm', 'worm')); lathe([(.0140, -.03), (.0140, .012), (.0215, .012), (.0215, .020), (0, .020)], S.pick(6, 8, 22), 'metal', ALU, aim((sx * .216, .686, -.738), (sx * -.35, .20, -.8) if False else (sx * .3, -.28, -.8)), name='thermostat')
    hose([(.004, .738, -.692), (-.020, .764, -.676), (-.090, .776, -.660), (-.190, .752, -.655), (-.262, .716, -.676), (-.298, .690, -.700)], .0110, clamps=('spring', 'worm'))
    hose([(-.352, .652, -.700), (-.350, .600, -.690), (-.300, .540, -.655), (-.200, .500, -.640), (-.140, .470, -.640)], .0145, clamps=('worm', 'worm'))
    # overflow line from the tank's shoulder, oil filter, the black pressure ball
    hose([(-.300, .772, -.690), (-.262, .800, -.672), (-.180, .815, -.650), (-.080, .818, -.638), (-.030, .800, -.632), (-.026, .760, -.632)], .0050, clamps=('spring', 'spring'))
    lathe([(.0375, -.06), (.0375, 0), (.036, .004)], S.pick(6, 12, 36), 'metal', ALU, aim((.112, .724, -.690), (0, 1, 0)), name='oilfilter'); cap(aim((.112, .728, -.690), (0, 1, 0)), .0340, .020, grip=24, deep=.05); 
    if hi(): lathe([(.0120, .018), (.0120, .029), (.0105, .031), (0, .031)], 6, 'trim', S.INK, aim((.112, .728, -.690), (0, 1, 0)), name='oilfilter', smooth=20); word('25 Nm', .0060, .0004, 'trim', 0x5a5e67, plan((.112, .7465, -.6655)), res=1)
    x, y, zz = -.108, .752, -.704; lathe([(math.sin(a) * .0310, -math.cos(a) * .0310) for a in np.linspace(.35, PI, S.pick(4, 8, 22))], S.pick(6, 12, 40), 'gloss', 0x0b0c0f, aim((x, y, zz), (0, 1, 0)), name='ball'); lathe([(.0125, -.055), (.0125, -.034), (.0165, -.034), (.0165, -.024)], 6, 'metal', ALU, aim((x, y, zz), (0, 1, 0)), name='ball', smooth=20)
    if hi(): lathe([(.0313, -.0012), (.0322, 0), (.0313, .0012)], 40, 'gloss', 0x0b0c0f, aim((x, y, zz), (0, 1, 0)), name='ball')


def lines_():
    """Pipes and wires that cross the bay: fuel line between the rails, breathers, refrigerant pipes, the main loom, the jump post."""
    if lo(): return
    X, Y = .2235, .8285; a = CYL[0] + .036 + .024
    for sx in (-1, 1): lathe([(.0070, -.010), (.0070, .004), (.0055, .006)], 6, 'metal', BLUE if sx < 0 else RED, aim((sx * X, Y, a), (0, 0, 1)), name='fuel', smooth=20)
    P = [(X, Y, a), (X - .002, Y - .002, a + .020), (X - .030, Y - .010, a + .037), (.120, Y - .012, a + .040), (0, Y - .014, a + .042), (-.120, Y - .012, a + .040), (-X + .030, Y - .010, a + .037), (-X + .002, Y - .002, a + .020), (-X, Y, a)]
    ribbed(P, .0050, pitch=.0030, deep=.09, col=0xa7acb4, slot='metal', n=12)
    if hi():
        for x in (-.055, .055): q = (x, Y - .0135, a + .0418); lathe([(.0050, -.0045), (.0066, -.0045), (.0066, .0045), (.0050, .0045)], 16, 'trim', RUBBER, aim(q, (1, 0, 0)), name='fuel'); box((x, Y - .026, a + .0418), (.008, .020, .003), 'metal', DARK, r=.0008, seg=1, name='fuel')
    # breathers from the cam covers to the air boxes
    for sx in (-1, 1):
        M = bankframe(sx); p = M @ Vector((.205 * sx, .043, .047)); n = Vector(M.col[2][:3]); lathe([(.0150, -.004), (.0150, .004), (.0095, .006), (.0095, .020)], S.pick(4, 8, 24), 'trim', POLY, aim(p, n), name='breather')
        q = p + n * .012; hose([q[:], (q + n * .022)[:], (sx * .325, .742, -1.215), (sx * .292, .790, -1.250), (sx * .268, .803, -1.282), (sx * .264, .803, -1.306)], .0100, clamps=('spring', 'worm'))
        if hi(): lathe([(.0165, 0), (.0165, .0035), (.0125, .005)], 26, 'trim', POLY, aim((sx * .264, .803, -1.3045), (0, 0, 1)), name='breather')
    # refrigerant pipes on the right: bright, bent, with their service caps
    for i, (r, x, col, s) in enumerate(((.0075, -.392, BLUE, 'L'), (.0055, -.3745, RED, 'H'))):
        P = spline([(x + .01, .705, -.795), (x, .716, -.830), (x - .004, .720, -.900), (x - .004, .720, -1.080), (x, .716, -1.180), (x + .006, .690, -1.225), (x + .010, .630, -1.240)], S.pick(1, 2, 8)); tube(P, r, 'metal', ALU, n=S.pick(4, 6, 16), name='pipes', smooth=60)
        z = -.905 - i * .075; q = Vector((x - .004, .720, z)); lathe([(r + .0030, -.009), (r + .0030, .009), (r * .9, .010)], 6, 'metal', ALU, aim(q, (0, 0, 1)), name='pipes', smooth=20); lathe([(.0048, 0), (.0048, .013)], 10, 'metal', ALU, aim(q, (0, 1, 0)), name='pipes'); cap(aim(q + Vector((0, .013, 0)), (0, 1, 0)), .0078, .0110, col=col, grip=10)
        if hi(): word(s, .0085, 0, 'trim', WHITE, plan(q + Vector((0, .0233, 0))), res=1, fat=.03)
    if hi():
        for z in (-.862, -1.055, -1.145): box((-.3860, .7205, z), (.040, .018, .009), 'trim', POLY, r=.0025, name='pipes'); bolts([(-.3860, .7295, z)], r=.0034)
    # the main loom: out of a grommet in the bulkhead, along it, a branch to every bank and to the throttles
    zb = lambda y: -.606 + .030 * (y - .60) / .5 - .0200
    G = (.060, .842, zb(.842)); lathe([(.026, -.004), (.026, .004), (.019, .007), (.017, .016), (.0135, .020)], S.pick(6, 10, 32), 'trim', RUBBER, aim(G, (0, 0, -1)), name='looms')
    T = [(G[0], G[1], G[2] + .008), (G[0], G[1], G[2] - .024), (.090, .838, -.6600), (.150, .834, -.6640), (.206, .830, -.6720)]; ribbed(T, .0105, pitch=.0046)
    ribbed([(.060, .840, -.650), (.030, .834, -.6630), (-.080, .832, -.6660), (-.150, .832, -.6680), (-.206, .830, -.6760)], .0080)
    for q, d, w in (((.060, .8405, -.6480), (0, .1, 1), .0150), ((.198, .8305, -.6705), (1, 0, -.25), .0128), ((-.198, .8300, -.6745), (1, 0, .25), .0112)): lathe([(w * .82, -.017), (w, -.013), (w, .013), (w * .82, .017)], S.pick(5, 8, 22), 'trim', RUBBER, aim(q, d), name='looms')   # moulded where the loom divides
    for sx in (-1, 1):
        ribbed([(sx * .204, .830, -.674), (sx * .228, .824, -.690), (sx * .2360, .826, -.720), (sx * (X + .0125), Y + .001, CYL[0] + .026)], .0056)
        M = bankframe(sx); e = M @ Vector((-(.236 - .02) * sx if sx > 0 else .216, -.071, .050)); ribbed([(sx * .204, .829, -.673), (sx * .262, .795, -.672), (sx * .318, .700, -.690) if sx > 0 else (-.282, .720, -.672), e[:]], .0062)
        if hi():
            for x, y, z in ((sx * .110, .8335, -.664), (sx * .170, .8325, -.6675)): tie((x, y, z), (1, 0, 0), .0108 if sx > 0 else .0083)
    # jump post under its red cover, on the left shelf
    box((.402, .672, -.835), (.030, .036, .040), 'trim', POLY, r=.004, name='post'); box((.402, .700, -.835), (.026, .022, .034), 'trim', 0xc8141e, r=.005, seg=S.pick(1, 1, 3), name='post')
    if hi(): word('+', .024, .0008, 'trim', WHITE, plan((.402, .7110, -.835)), res=1, fat=.03); tube(spline([(.400, .668, -.850), (.398, .664, -.872), (.392, .646, -.915), (.387, .604, -.950), (.386, .540, -.975)], 8), .0060, 'trim', 0xb4141d, n=14, name='post', smooth=60); lathe([(.0085, -.004), (.0085, .010), (.0072, .013), (.0062, .022)], 18, 'trim', RUBBER, aim((.400, .668, -.852), (-.1, -.15, -1)), name='post')


def lock():
    """The lid's lock on the crossmember, with the emergency cable."""
    if lo(): return
    y, z = .812, -1.490; plate(rounded([(-.030, -.016), (.030, -.016), (.030, .018), (-.030, .018)], .005, S.pick(1, 2, 5)), .004, 'metal', ZINC, plan((0, y, z)), r=.0008 if hi() else 0, name='lock')
    tube(spline([(-.013, y, z), (-.013, y + .024, z), (-.009, y + .031, z), (.009, y + .031, z), (.013, y + .024, z), (.013, y, z)], S.pick(1, 2, 5)), .0040, 'metal', MACH, n=S.pick(4, 6, 14), name='lock')
    bolts([(sx * .022, y + .004, z + .002) for sx in (-1, 1)], r=.0044, kind=hexnut); box((.050, y + .004, z), (.026, .018, .024), 'trim', POLY, r=.003, name='lock'); ribbed([(.060, y + .004, z), (.090, y + .006, z + .002), (.160, y + .004, z + .012), (.240, y - .006, z + .010), (.300, y - .030, z)], .0040, pitch=.0030)


def labels(c):
    """Stickers and plates, each on something that would carry one."""
    if lo(): return
    zf = lambda y: -.606 + .030 * (y - .60) / .5
    F = lambda x, y: frame((x, y, zf(y) - .0142), (-1, 0, 0), (0, 1, .06))
    sticker(F(.378, .965), .070, .030, YELLOW, (('WARNING', .0088), ('HOT ENGINE  FAN MAY START', .0032), ('KEEP HANDS CLEAR', .0032)), icon='hot'); sticker(F(-.385, .965), .058, .030, WHITE, (('ENGINE OIL', .0066), ('VORSA SPEC 5W-40', .0040), ('9.7 LITRES', .0040)), icon='oil')
    y = lambda x, z: .8545 - .17 * (abs(x) - .088) - .17 * .55 * (-1.306 - z)
    lie = lambda x, z, up: frame((x, y(x, z) + up, z), (-1, .17 if x > 0 else -.17, 0), (0, .0935, 1))   # flat on the air box's sloping lid
    A = lie(.262, -1.402, .0004); sticker(A, .058, .026, 0xd9dbdf, (('AIR FILTER', .0070), ('4V0 133 843 B', .0036), ('CHANGE AT 30 000 km', .0032)))
    sticker(lie(-.150, -1.392, .0087), .078, .030, 0xb9141d, (('90° V10  5204 cc', .0085), ('BORE 84.5  STROKE 92.8', .0040), ('8700 rpm', .0062)), ink=WHITE)
    if hi():  # a maker's plate riveted to the bulkhead, bar code and all
        P = F(-.160, .862 + .055); 
        plate(rounded([(-.032, -.0125), (.032, -.0125), (.032, .0125), (-.032, .0125)], .002, 3), .0010, 'metal', ALU, P, name='stickers'); word('VORSA AUTOMOBILI  TYPE R8', .0034, 0, 'trim', 0x14151a, P @ Matrix.Translation((0, .0080, .0016)), res=1); word('No. 04444', .0052, 0, 'trim', 0x14151a, P @ Matrix.Translation((-.010, .0015, .0016)), res=1)
        k = 0; x = -.026
        while x < .026: w = (.0004, .0008, .0012)[(k * 7 + k * k) % 3]; box((x + w / 2, -.0070, .0013), (w, .0065, .0003), 'trim', 0x14151a, r=0, M=P, name='stickers'); x += w + (.0006, .0010)[(k * 5) % 2]; k += 1
        bolts([P @ Vector((sx * .029, 0, .0010)) for sx in (-1, 1)], P.col[2][:3], r=.0014, washer=False)


# ------------------------------------------------------------------------------------------------ what the game calls

PANE = 'lens'    # what the deck's window is made of: the clear stuff of the lamp covers; under 'glass' the engine hardly shows
LIT = {'glow', 'glass', 'lens'}


def warmth(ps, c):
    """The game's lamps do not reach in here, so what the light strips do to the parts near them goes into the colours."""
    P = [((sx * .44, lid(c, .44, z) - .075, z), .9) for sx in (-1, 1) for z in np.linspace(-.66, -1.44, 7)] + [((x, .872, -.624), 1.1) for x in np.linspace(-.38, .38, 6)]
    for p in ps:
        if p.slot in LIT or not len(p.F) or p.name in LID: continue
        N = np.zeros_like(p.V); F3 = np.array([(f[0], f[i], f[i + 1]) for f in p.F for i in range(1, len(f) - 1)]); g = np.cross(p.V[F3[:, 1]] - p.V[F3[:, 0]], p.V[F3[:, 2]] - p.V[F3[:, 0]])
        for i in range(3): np.add.at(N, F3[:, i], g)
        N /= np.maximum(1e-12, np.linalg.norm(N, axis=1))[:, None]; k = np.zeros(len(p.V))
        for q, w in P: d = np.array(q) - p.V; r2 = (d * d).sum(1); k += w * np.clip((N * d).sum(1) / np.sqrt(r2) * .8 + .2, 0, 1) * .010 / (r2 + .012)
        p.C = np.minimum(1.0, p.C * (1 + np.minimum(k, 1.6)[:, None] * np.array([1.0, .93, .88]))); p.ao = .80


LID = {'deckglass', 'frit', 'gills', 'vents', 'louvres', 'deckframe', 'heater', 'deckseal'}


def build(s, c):
    c = deckskin(c); n = len(Part.all)
    plenum(); badgeplate(); runners(); head(); fittings(); exhaust(); throttle(); airbox(); brace(); panel(c); wallfront(c); bottom(c); crossmember()
    deck(c); warmth(Part.all[n:], c)


def middle(s, c):
    c = deckskin(c); n = len(Part.all)
    names(c); node(); strutbar(); valley(); sensors(); tanks(); frontend(); lines_(); lock(); labels(c)
    decklines(c); warmth(Part.all[n:], c)
