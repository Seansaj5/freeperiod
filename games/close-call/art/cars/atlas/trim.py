"""The Atlas XR's cabin behind the dashboard: performance seats in burnt sienna with the headrest built in, a console between two beams of chopped carbon that
are bolted on where you can see it, doors that show the body's painted metal round a screwed-on panel, black suede cloth overhead round a pane of glass, a bench
that folds and a load bay with rails. Pieces from art/kit/trim.py; seats, doors and console are this car's own. What is where: car-notes/atlas-real.md."""
from carkit import *
import carspec as S
from kit import trim as T
from kit import dash as K
from kit.trim import key, ring, rect, over, armbox, arc, wide, word, best
from cars.atlas.dash import torx, SIENNA, EBONY, BEAM, THREAD, SATIN, STEEL

METAL = 0xffffff                                              # the doors' own metal: white here, js/studio-cabin.js gives it the player's paint
PRICKED = 0x704a3e                                            # leather with holes in it looks a shade darker
LOOK = T.Look(hide=SIENNA, hide2=SIENNA, insert=PRICKED, insert_slot='leather', thread=THREAD, thread2=0x55524d, cord=0x5a4034, dark=0x1b1a19, plastic=0x3b3936, carpet=0x343332, mat=0x3a3937, lining=0x484745,
              accent=('trim', 0x3f3d39), bright=('metal', 0x84827d), glow=0xe9ecf2, name='ATLAS', badge='', pattern=('perf', .0062))
DARK = LOOK.but(hide=EBONY, hide2=EBONY, insert=EBONY, cord=0x26241f, thread=0x6b6862)
E = S.EYE[2]
DECK = .8180                                                  # height of the console
DOOR, BACK = (-.104, 1.050), (-1.040, -.140)                   # front and rear doors (z0, z1), as cut in body.py
CREASE = E - 1.02                                             # crease of the rear seats
GLASS = (1.150, -2.222)                                       # foot of the rear window (y, z)
W = .1180                                                     # half the console's deck


# ------------------------------------------------------------------------------------------------ chopped carbon

def flakes(P, name, seed=1, slot='gloss'):
    """A skin over a grid of points as pressed carbon: every little field its own tone of grey, lying this way or that. The points it gets are shaken along the skin."""
    P = np.asarray(P, float); a, b = P.shape[:2]; r = np.random.default_rng(seed)
    if a > 2 and b > 2 and S.LEVEL:
        du, dv = np.gradient(P, axis=0), np.gradient(P, axis=1); j = r.uniform(-.38, .38, (a, b, 2)); j[0] = j[-1] = 0; j[:, 0] = j[:, -1] = 0; P = P + du * j[:, :, :1] + dv * j[:, :, 1:]
    i = np.arange((a - 1) * (b - 1)) ; u, v = np.divmod(i, b - 1); V = np.stack([P[u, v], P[u, v + 1], P[u + 1, v + 1], P[u + 1, v]], 1).reshape(-1, 3); tone = r.choice([.008, .012, .019, .030, .046, .075, .125], len(i), p=[.18, .20, .20, .16, .13, .09, .04]); C = np.repeat(tone[:, None] * np.array([[1.04, 1.0, .95]]), 4, 0)
    return Part(V, (i[:, None] * 4 + np.arange(4)).tolist(), slot, C, name=name, smooth=70)


# ------------------------------------------------------------------------------------------------ console

BEAM_PATH = [(E - .47, .7760), (.0600, .7760), (.2200, .7740), (.3400, .7600), (.4300, .7150), (.5050, .6450), (.5550, .5900)]     # (z, y) of the side beams


def beams():
    """The side beams: chopped carbon, held by three bolts, bending down under the dashboard."""
    n, m = q3(9, 170, 300), q3(4, 12, 17); L = spline([(z, y) for z, y in BEAM_PATH], 12); L = K.even(L, n); t = np.gradient(L, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; N = np.stack([-t[:, 1], t[:, 0]], 1); h = .0300
    prof = spline([(-h, -.010), (-h * .97, .0010), (-h * .60, .0070), (0, .0088), (h * .60, .0070), (h * .97, .0010), (h, -.010)], q3(1, 3, 6)); prof = K.even(prof, m)
    for sg in (1, -1):
        P = np.array([[(sg * (.1560 + o), y + ny * v, z + nz * v) for v, o in prof] for (z, y), (nz, ny) in zip(L, N)]); p = flakes(P, 'carbon beam', 3 + sg); T.towards(p, (sg * 3, .9, .1))
        for i, f in enumerate((.600, .765, .915)): z, y = L[int(f * (n - 1))]; tz, ty = t[int(f * (n - 1))]; torx(frame((sg * .1650, y, z), (0, ty * -sg, tz * -sg), (0, tz, -ty) if False else (0, 1, 0)), .0085)


def q3(a, b, c): return S.pick(a, b, c)


def well(O, out, deep, k=.94, name='console tray', col=0x3a3835, floor=0x403e3a):
    """The walls and the floor of a hollow in the deck."""
    o = np.asarray(out, float); c = o.mean(0); i = c + (o - c) * k; P = lambda l, z: np.array([(O @ Vector((x, y, z)))[:] for x, y in np.concatenate([l, l[:1]])]); T.towards(grid(np.stack([P(o, .0010), P(c + (o - c) * (1 + k) / 2, -deep * .55), P(i, -deep)]), 'trim', col, name=name, smooth=40), O @ Vector((*c, .1))); key(O @ Matrix.Translation((0, 0, -deep - .001)), i, .0012, 'soft', floor, 0, name=name)


def console():
    """The deck: an open bin, two cup holders with rubber lugs, a tray, rails left and right, the armrest behind them."""
    z0, zf = E - .47, .7000; O = over(0, DECK, 0); a0, a1, ay = E - .32, E - .015, DECK + .082; n = S.pick(1, 4, 8)
    bin_ = rounded([(-.0980, .3560), (.0980, .3560), (.1020, .5300), (-.1020, .5300)], .012, n); cz = .2200; r = .0430; cx = .0560; cup = np.array([p for p in arc(cx, cz, r, -PI * .80, PI * .80, S.pick(6, 14, 34))] + [p for p in arc(-cx, cz, r, PI * .20, PI * 1.80, S.pick(6, 14, 34))]); tray = rounded([(-.1000, .0300), (.1000, .0300), (.1000, .1300), (-.1000, .1300)], .012, n)
    plate(rounded([(-W, a1 - .03), (W, a1 - .03), (W, zf), (-W, zf)], .002, 1), .0060, 'trim', 0x4f4c47, O @ Matrix.Translation((0, 0, -.0060)), r=.0012 if S.LEVEL else 0, holes=[np.asarray(h)[::-1] for h in (bin_, cup, tray)], name='console deck')
    well(O, bin_, .0620); well(O, cup, .0580, .95); well(O, tray, .0120, .97, floor=0x35332f)
    if S.LEVEL:
        for x in (-cx, cx):
            for a in (.75, 2.39, 3.89, 5.53): box((0, 0, 0), (.0100, .0120, .0260), 'soft', 0x55524d, r=.0025, seg=S.pick(1, 1, 3), M=O @ Matrix.Translation((x + math.cos(a) * r * .97, cz + math.sin(a) * r * .97, -.0220)) @ Matrix.Rotation(a, 4, 'Z'), name='cup holder')
            ring(O @ Matrix.Translation((0, 0, -.0572)), arc(x, cz, r * .80, 0, TAU, S.pick(8, 18, 40) + 1)[:-1], .0009, 'soft', 0x55524d, name='cup holder')
        for v in (.405, .445, .485): box((0, v, -.0610), (.150, .0016, .0012), 'soft', 0x55524d, r=0, seg=1, M=O, name='console tray')
        key(O @ Matrix.Translation((0, 0, .0004)), rounded([(-.0300, .3360), (.0300, .3360), (.0240, .3500), (-.0240, .3500)], .003, n), .0030, 'trim', 0x35332f, .0008, name='console deck'); T.strokes(O @ Matrix.Translation((0, .0800, -.0116)), [[(-1.6, 3.2), (-2.6, -.4), (.2, -.2), (-.8, -3.6), (2.4, .8), (-.2, .6), (.8, 3.2), (-1.6, 3.2)], arc(0, 0, 5.6, -.7, .7, 8), arc(0, 0, 5.6, PI - .7, PI + .7, 8), arc(0, 0, 8.0, -.7, .7, 8), arc(0, 0, 8.0, PI - .7, PI + .7, 8)], .0009, 0x7a766f, 2.2, 'trim')
    # rails: two broad ridges from the dashboard to the rear, a bright line on each
    prof = rounded([(-.0170, -.030), (.0170, -.030), (.0170, .0060), (.0110, .0120), (.0010, .0120), (-.0020, .0085), (-.0060, .0085), (-.0090, .0120), (-.0150, .0110), (-.0170, .0040)], .0018, S.pick(1, 1, 3))
    for sg in (1, -1):
        sweep([(sg * (W + .0165), DECK, z) for z in wide(z0, zf, S.pick(2, 5, 13))], [(x * -sg, y) for x, y in prof][::sg], 'trim', BEAM, up=(0, 1, 0), name='console rail', smooth=40); tube([(sg * (W + .0205), DECK + .0090, z) for z in wide(z0, zf, S.pick(2, 5, 9))], .0014, 'metal', SATIN, n=S.pick(3, 4, 8), name='console rail')
        # the side under the beam, with the open pocket behind the pedals' side
        M, fl = T.frameto((sg * .1400, 0, 0), (0, 0, 1), (0, 1, 0), (sg, 0, 0)); s_ = rounded([(z0, S.FLOOR), (.7000, S.FLOOR), (.7000, .7900), (z0, .7900)], .002, 1); h = rounded([(.1700, .4750), (.5000, .4750), (.5000, .5600), (.4000, .6900), (.1700, .6900)], [.022, .022, .040, .050, .022], n); f = lambda l: K.ccw([(z * fl, y) for z, y in l]); plate(f(s_), .0080, 'soft', EBONY, M, holes=[f(h)[::-1]], name='console side')
        w = f(h); P = lambda z_: np.array([(M @ Vector((x, y, z_)))[:] for x, y in np.concatenate([w, w[:1]])]); T.towards(grid(np.stack([P(.0080), P(-.0900)]), 'trim', 0x2b2a27, name='console side', smooth=40), (sg * .10, .58, .30)); key(M @ Matrix.Translation((0, 0, -.0915)), w, .0010, 'soft', 0x22211f, 0, name='console side'); ring(M @ Matrix.Translation((0, 0, .0080)), w, .0030, 'trim', BEAM, name='console side')
    beams(); armbox(a0, a1, ay, DECK - .02, w=W + .012, look=LOOK); box((0, DECK - .05, (z0 + a0) / 2), (2 * W, .10, a0 - z0 + .02), 'soft', EBONY, r=.010, seg=2, name='tunnel end')


# ------------------------------------------------------------------------------------------------ seats

BACKREST = [(.287, .000, .112, .206, .046), (.355, -.016, .114, .232, .080), (.445, -.034, .116, .249, .100), (.535, -.052, .120, .254, .098), (.620, -.069, .122, .252, .080), (.695, -.084, .122, .242, .060), (.765, -.096, .116, .222, .044), (.835, -.107, .106, .196, .034), (.900, -.116, .096, .174, .028), (.955, -.124, .088, .160, .020)]


def seat(x, out, fine=True):
    """A performance seat: one tall shell with a dark frame showing under the block of the headrest, pricked middle with cross lines, chopped carbon on its shoulders."""
    lift = S.EYE[1] - S.FLOOR - 1.003; look = LOOK
    with gather() as g:
        b, c = T.Slab(BACKREST, .092, .040, .72, fat=.046), T.Slab(T.SEATS['sport'], cushion=True, fat=.044); u, f, vt = b.u, b.front, b.v; vi = b.at(.640)
        T.dress(b, .0, vt - .001, look, vi=vi, out=out, wear_=(.055, .092, .155), fine=fine); T.lidded(b, look)
        T.dress(c, .035, c.v - .001, look, vi=c.at(.395), out=out, wear_=(.050, .085, .33), fine=fine); lines = lambda s, vs, w: [s.front.pipe([(-w * .92, v), (0, v + .004), (w * .92, v)], .0013, 'leather', 0x96705e, .0052 if best() else .0040, name='seat line') for v in vs] if S.LEVEL else None
        lines(b, [b.at(y) for y in (.375, .420, .465, .510, .555)], u['seam'] * .60); lines(c, [c.at(z) for z in (.120, .160, .200, .240, .280)], c.u['seam'] * .60)
        # the back: a dark shell with carbon on its shoulders, a net pocket
        T.backpanel(b, look.but(plastic=EBONY, hide=0x35332f), .33, .56, 'soft', EBONY); e = b.end - u['wrap']; v0, v1 = b.at(.700), b.v - .004; h = b.hind
        for sg in (1, -1): U = wide(sg * e * 1.02, sg * e * .50, S.pick(3, 13, 22)); V = wide(v0, v1, S.pick(3, 30, 40)); T.towards(flakes(np.array([h.at([(a, v) for a in U], .0030)[0] for v in V]), 'carbon shoulder', 7 + sg), (0, .8, -4))
        # the opening under the headrest, its frame of dark metal
        o = rounded([(-.0640, b.at(.858)), (.0640, b.at(.858)), (.0700, b.at(.912)), (-.0700, b.at(.912))], .014, S.pick(2, 4, 8)); f.pane(o, 'trim', 0x050506, res=.02, edge=0, lift=.0014, name='seat opening'); f.rib(o, [(-.0085, -.004), (-.0070, .0040), (-.0020, .0064), (.0030, .0050), (.0070, .0006), (.0085, -.004)], 'trim', 0x26241f, closed=True, step=.006, name='seat opening'); o = rect(.120, .040, .012, 0, b.at(.885), n=S.pick(1, 3, 6)); h.pane(o, 'trim', 0x050506, res=.02, edge=0, lift=.0016, name='seat opening'); h.pipe(o, .0042, 'trim', 0x26241f, closed=True, step=.008, name='seat opening')
        T.headrest(look, .918, 1.112, -.082, w=.132, thick=.104, lean=-.08, wings=.004, posts=None, insert=False, crown=.050)
        T.rolls(look, .112, ((.245, .040, .0165), (.262, .010, .0165), (.290, .000, .0150))); T.seatbase(out, look, lift, keys='electric', bright=SATIN); T.hinges(look, cap=('metal', STEEL))
    return g.move(Matrix.Translation((x, S.FLOOR + lift, E - .143)))


# ------------------------------------------------------------------------------------------------ doors

def door(sx, z0, z1, rear=False):
    """A door: padded top, under it the door's own painted metal as a frame round a panel held by bolts, a broad armrest with a slot to pull, a slanting black panel with the switches."""
    B, F = S.BELT, S.FLOOR; zf = S.WHEEL[2] + .04 if not rear else z1 - .08; e, f = z0 + .002, z1 - .002; mine = sx > 0 and not rear; flip = sx < 0; ze = .600 if not rear else z1 - .075; n = S.pick(2, 4, 8)
    with gather() as g:
        c = T.Card(LOOK, z0, z1, [(z0 - .02, B - .088), (z1 + .01, B - .088)], roll=.030, zf=zf if rear else .60, waist=0, foot=.012); d = c.d; y1, ya, yb = B - .088, .8700, .7250
        top = [(z, y1) for z in wide(e, f, S.pick(4, 12, 30))]; d.pane([(z, y + .0012) for z, y in top] + [(f, B + .057), (e, B + .057)], 'leather', LOOK.hide, res=.014, edge=.008, sink=.0040, name='door top'); d.pipe(top, .0014, 'soft', LOOK.dark, -.0030, name='seam'); T.glassrubber(LOOK, z0, z1 if not rear else z1 - .03)
        # painted metal, and the panel screwed onto it
        o = rounded([(e + .034, .640), (ze, .640), (ze, y1 - .050), (ze - .034, y1 - .021), (e + .070, y1 - .021), (e + .034, y1 - .050)], [.004, .004, .030, .030, .030, .030], n); zm = ze + .030; d.pane([(e, .630), (zm, .630), (zm, y1 - .0012), (e, y1 - .0012)], 'paint', METAL, res=.03, edge=.002, sink=.0010, holes=[T.inset(o, .003)], name='door metal'); d.pane([(zm + .0004, .630), (f, .630), (f, y1 - .0012), (zm + .0004, y1 - .0012)], 'soft', EBONY, res=.04, edge=.002, name='door metal')
        i = T.inset(o, .034); i = i if len(i) > 6 else o; lat = (.335, .926) if not rear else (T.lerp(e, ze, .80), .930); bowl = T.latchline(*lat, 'bezel', *((.100, .044) if not rear else (.090, .042))); d.pane(o, 'soft', EBONY, res=.024, edge=0, lift=.0040, holes=[i], name='door panel'); d.pane(T.inset(i, -.001), 'soft', 0x3f3d3a, res=.024, edge=0, lift=.0012, holes=[bowl], name='door panel'); d.pipe(i, .0030, 'soft', EBONY, .0020, closed=True, name='door panel'); d.pipe(o, .0016, 'trim', 0x101114, .0010, closed=True, name='door panel')
        for z, y in [(T.lerp(e + .085, ze - .055, k), y1 - .038) for k in (0, .5, 1)] + [(e + .050, y1 - .125), (e + .050, .662)] + ([(ze - .017, y1 - .125)] if rear else []): torx(c.board(z, y, .0044), .0078)
        # armrest: sienna, thick, its front end cut off for the switches
        zr, zp = e + .030, (.250 if not rear else ze - .040); a = T.Arm(c, [(zr, ya - .004, .046, .118), (T.lerp(zr, zp, .10), ya, .066, .126), (T.lerp(zr, zp, .5), ya + .002, .074, .130), (T.lerp(zr, zp, .9), ya + .002, .072, .128), (zp, ya, .064, .122)], soft=.030); a.dress(LOOK, twin=False)
        for v, s_ in ((.0008, -1), (a.v[-1] - .0008, 1)): P = a.c.at([(x, v) for x in wide(0, a.end, 16)])[0]; mid = P.mean(0); T.towards(T.tris(np.concatenate([P, [mid]]), [(k, k + 1, 16) for k in range(15)], 'leather', LOOK.hide, name='door armrest'), mid + np.array((0, 0, s_)))
        u0, u1 = a.crest + .010, a.crest + .046; v0, v1 = a.at(T.lerp(zr, zp, .50)), a.at(T.lerp(zr, zp, .86)); s = rounded([(u0, v0), (u0, v1), (u1, v1 - .012), (u1, v0 + .012)], [.004, .004, .016, .016], n); s = s if T.np.cross(s[1] - s[0], s[2] - s[1]) > 0 else s[::-1]; a.c.pane(s, 'trim', 0x0d0e10, res=.03, edge=0, lift=.0032, cols=wide(u0, u1, 5), name='door pull'); a.c.pipe(s, .0030, 'trim', 0x3a3835, .0024, closed=True, step=.008, name='door pull')
        if not rear:                                                               # the switch panel runs on from the armrest and climbs towards the dashboard
            x0 = S.XIN - float(c.out(.35, .85)); P = lambda t, x: np.array((x, T.lerp(.8560, .9200, t), T.lerp(zp + .004, .470, t))); L = [x0 - .072, x0 + .004]; A, Bp, C_, D_ = P(0, L[0]), P(0, L[1]), P(1, L[1]), P(1, x0 - .050); up = np.cross(C_ - Bp, A - Bp); up /= np.linalg.norm(up); up = up if up[1] > 0 else -up; M = frame((A + Bp + C_ + D_) / 4, (1, 0, 0), C_ - Bp); M = M if (M.to_3x3() @ Vector((0, 0, 1))).y > 0 else M @ Matrix.Rotation(PI, 4, 'Y'); I = np.array(M.inverted()); loc = lambda p: (I @ np.array([*p, 1.0]))[:2]; pl = K.ccw(rounded([loc(p) for p in (A, Bp, C_, D_)], .010, n))
            plate(pl, .0120, 'trim', 0x45423e, M @ Matrix.Translation((0, 0, -.0110)), r=.0025 if S.LEVEL else 0, seg=S.pick(1, 2, 4), name='switch panel'); w = np.array([(M @ Vector((x, y, -.008)))[:] for x, y in np.concatenate([pl, pl[:1]])]); T.towards(grid(np.stack([w, w * (1, 0, 1) + (0, .7450, 0)]), 'trim', 0x45423e, name='switch panel', smooth=40), (x0 - 1.0, 1.0, .1)); N = M @ Matrix.Translation((0, 0, .0010)) @ (Matrix.Rotation(PI, 4, 'Z') if (M.to_3x3() @ Vector((0, 1, 0))).z < 0 else Matrix.Identity(4))
            for k, v in enumerate((-.0700, -.0340) if mine else (-.0520,)):
                for x in ((-.0150, .0170) if mine else (0,)): T.switch(N @ Matrix.Translation((x, v, 0)), flip, col=0x3a3835, sz=.95)
            if mine: T.mirrorknob(N @ Matrix.Translation((0, .0080, 0)) @ Matrix.Scale(.85, 4), LOOK); [T.key(N @ Matrix.Translation((x, .0480 + j * .0200, 0)), rect(.0170, .0150, .0020), .0034, 'trim', 0x3a3835, .0008, name='switches') for x in (-.0120, .0100) for j in (0, 1)]
            T.latch(c, *lat, LOOK, 'bezel', flip, .100, .044)
        else: T.latch(c, *lat, LOOK, 'bezel', flip, .090, .042)
        # below: a hard dark shell with speaker and pocket
        r = .070 if not rear else .055; sp = (zf - .005, F + .205) if not rear else (z1 - .13, F + .225); T._lower(c, DARK, z0, z1, .6290, r, sp, 'mould'); T.pocket(c, z0 + .015, sp[0] - r - .034, F + .070, F + .235, DARK, slot='trim', col=0x3b3936, thread=False, depth=.046)
    if sx < 0: m = g.mirror(); [Part.all.remove(p) for p in g]; return m
    return g


# ------------------------------------------------------------------------------------------------ all of it

def cabin():
    """Everything but the dashboard and the steering wheel."""
    n = len(Part.all); T.wear(LOOK); q = T.roof(kind='glass', ceil=T.Ceiling(-1.935, S.HEADER[1] - .022), lamp='modern', handles='both'); [T.pillar(q, sg, foot=(.7680, 1.1180, 1.0350)) for sg in (1, -1)]
    seat(-S.EYE[0], -1); seat(S.EYE[0], 1, fine=False); console()
    T.rearseats('bench', z=CREASE, y=.45, top=.62, half=.66, fold=True, fine=False)
    side = T.Side(q, GLASS[1] - .02, BACK[0] + .01, tuck=(.05, -1.2, -1.5), fall=GLASS)
    for sx in (1, -1):
        door(sx, *DOOR); door(sx, *BACK, rear=True); T.sill(sx, words='ATLAS XR'); T.belt(sx, look=DARK); T.bpost(sx, q, z=(DOOR[0] + BACK[1]) / 2)
        T.quarter(sx, side, look=DARK.but(lining=LOOK.lining), window=[(-1.225, 1.160), (-1.900, 1.165), (-1.800, 1.560), (-1.225, 1.590)], belt_=(-1.170, 1.500), hook=False)
    for sg in (1, -1): T.towards(grid(np.array([[(sg * x, y, z) for x in (.580, .700, S.XIN - .004)] for y, z in ((S.FLOOR - .010, .780), (S.FLOOR - .010, .960), (S.FLOOR + .030, 1.040), (S.FLOOR + .130, 1.090))]), 'soft', LOOK.carpet, name='carpet'), (0, 2, 0))       # under the corners beside the wheel arches, where the floor grows narrow and the road showed
    T.floor(z0=E - 1.0); T.pedals('bars', clutch=False); T.loadbay(q, -2.190, CREASE - .20, .760, half=.62); T.backlight(q, GLASS, w0=.60, w1=.56, half0=.745)
    for p in Part.all[n:]: p.name = 'lining' if p.name in ('middle pillar', 'quarter') else p.name       # (the packer leaves a 'lining' out of the cabin seen from outside: there posts and quarters stood as sawn-off pale planks)
    back = lambda p: float(np.mean([v[2] for v in p.V])) < E - .45
    if S.LEVEL == 1: [Part.all.remove(p) for p in Part.all[n:] if p.name in ('thread', 'speaker', 'seat pocket') and back(p)]
    if not S.LEVEL:                                                                   # the smallest version: no seams, piping behind the front seats, and no loudspeakers at all
        for p in [p for p in Part.all[n:] if p.name in ('seam', 'piping', 'speaker', 'seat pocket', 'headrest posts', 'load rails', 'lashing eyes', 'door handle', 'armrest tray') and (back(p) or p.name == 'speaker')]: Part.all.remove(p)
