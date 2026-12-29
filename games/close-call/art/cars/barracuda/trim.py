"""The Barracuda 8's cabin behind the dashboard, after a 1970 E-body with four speeds: all black. High-backed buckets that narrow into their own
headrests, upright pleats with a row of buttons; doors in one smooth skin with a big recess that points forwards; a low console with a walnut
floor, a high wall on the passenger's side and a locked box; the bent chromed bar with its pistol grip in walnut cheeks. Seats, doors,
console and lever are drawn here, the rest comes from art/kit/trim.py.
"""
from carkit import *
import carspec as S
from kit import trim as T
from kit.trim import wide, towards, tris, lathe

WALNUT, CHROME = 0x4f301d, 0xcfd2d6
LOOK = T.Look(hide=0x3d3c3b, hide2=0x403f3d, insert=0x3e3d3c, insert_slot='leather', thread=0x4d4a47, thread2=0x4d4a47, cord=0x2b2928, bright=('metal', 0xc4c8cd), accent=('gloss', WALNUT), dark=0x201e1d, plastic=0x312f2e,
              carpet=0x302f2e, mat=0x292827, lining=0x48494b, name='', badge='', glow=0xffb45e, pattern=('pleat', .036, .0080))

DOOR_Z = -.835                                           # rear edge of the doors, as cut in body.py
DECK = .596                                              # height of the walnut beside the lever
LEVER = dict(at=(.006, DECK + .016, .040), len=.232)
ROOF_Z, REAR_Z = -.98, -1.13                             # end of the roof lining, crease of the rear bench
GLASS = (.955, -1.70)                                    # foot of the rear window (y, z)
SIDE_L, SIDE_R = .108, -.108                             # the console's two sides


# ------------------------------------------------------------------------------------------------ seats

BACK = [(.290, .000, .150, .236, .026), (.360, -.021, .156, .252, .036), (.440, -.045, .160, .261, .042), (.520, -.069, .162, .263, .042), (.600, -.093, .160, .259, .038), (.680, -.116, .152, .246, .032), (.755, -.137, .138, .222, .026), (.825, -.154, .121, .193, .020), (.895, -.169, .109, .170, .015), (.965, -.181, .101, .154, .011), (1.025, -.190, .092, .140, .007), (1.062, -.196, .078, .118, .003)]
SEAT = [(.268, .002, .150, .240, .020, 1), (.258, .076, .154, .250, .026, 1), (.256, .166, .157, .256, .028, 1), (.264, .266, .158, .259, .026, 1), (.277, .356, .157, .259, .020, .95), (.284, .430, .154, .256, .013, .8), (.276, .490, .150, .249, .008, .6), (.248, .527, .146, .241, .004, .4), (.206, .540, .143, .235, .002, .25), (.166, .534, .140, .230, .002, .15)]


def button(cloth, u, v):
    """A small round button, covered in the same hide, drawn down into the pleats."""
    P, N = cloth.at([(u, v)], .0056); lathe([(.0078, -.003), (.0076, .0012), (.0056, .0034), (.0024, .0042), (0, .0043)], S.pick(6, 11, 22), 'leather', 0x33312f, frame(P[0], np.cross((0, 1, .3), N[0]), np.cross(N[0], np.cross((0, 1, .3), N[0]))), name='seat button')


def padded(sl, v0, v1, ve, row, tip=None, name='seat border'):
    """A Slab in black hide: upright pleats from v0 to v1 with four buttons at row, a plain piece above them up to tip, a broad smooth border."""
    c, u = sl.front, sl.u; a, W = u['seam'], u['wrap']; p = LOOK.pattern; o = rounded([(-a, v0), (a, v0), (a, v1), (-a, v1)], [.012, .012, .010, .010], 5); T.fill(c, o, LOOK, p); hole = [T.inset(o, -.0014)]
    if tip:
        q = rounded([(-a, v1 + .0030), (a, v1 + .0030), (a, tip), (-a, tip)], [.006, .006, .026, .026], 6); c.pane(q, 'leather', LOOK.hide, res=.0110, edge=.008, sink=.0030, puff=.0060, name='seat pad'); hole = [T.inset(rounded([(-a, v0), (a, v0), (a, tip), (-a, tip)], [.012, .012, .026, .026], 6), -.0014)]; c.pipe([(-a + .004, v1 + .0015), (a - .004, v1 + .0015)], .0018, 'leather', LOOK.cord, .0002, name='piping'); c.sew([(-a + .012, v1 + .0105), (a - .012, v1 + .0105)])
    c.pane([(-W, .0008), (W, .0008), (W, ve - .001), (-W, ve - .001)], 'leather', LOOK.hide2, res=.0125, edge=S.pick(0, 0, .005), sink=S.pick(0, 0, .0020), holes=hole, name=name); rim = T.inset(hole[0], .0012); c.pipe(rim, .0022, 'leather', LOOK.cord, .0002, closed=True, name='piping'); c.sew(T.inset(hole[0], -.0085), closed=True)
    for sg in (1, -1): c.pipe([(sg * u['side'], .004), (sg * u['side'], ve - .006)], .0022, 'leather', LOOK.cord, name='piping')
    for i in range(4 if S.LEVEL else 0): button(c, (i - 1.5) * p[1], row)


def bucket(x, out):
    """One front seat round x; out: the side its door is on."""
    lift = S.EYE[1] - S.FLOOR - 1.003; b, c = T.Slab(BACK, .080, .034, .70, fat=.030), T.Slab(SEAT, cushion=True, fat=.030)
    with gather() as g:
        padded(b, .020, b.at(.800), b.v, b.at(.700), tip=b.at(1.036)); padded(c, .030, c.at(.462), c.v, c.at(.300)); T.backpanel(b, LOOK, .36, .56, 'leather', LOOK.hide, pocket=False); T.lidded(b, LOOK)
        for sg in (1, -1):                                             # the plain hinge at the foot of the back, and the little lever that lets it fold
            M, fl = T.frameto((sg * .232, 0, 0), (0, 0, 1), (0, 1, 0), (sg, 0, 0)); o = rounded([(-.060, .180), (.110, .176), (.110, .214), (.012, .290), (-.026, .320), (-.060, .310)], [.02, .02, .02, .04, .02, .02], 5); L = np.array([(z * fl, y) for z, y in o][::fl]); T.plate(L, .012, 'trim', LOOK.plastic, M, r=.004, seg=S.pick(1, 2, 4), name='seat side')
            if sg == out: tube(spline([(M @ Vector((z * fl, y, h)))[:] for z, y, h in ((-.030, .290, .008), (-.034, .318, .022), (-.030, .350, .028))], S.pick(1, 3, 6)), .0042, *LOOK.bright, n=S.pick(5, 8, 14), name='fold lever')
        T.rolls(LOOK, .18, ((.262, .018, .016), (.285, .000, .014)), thread=False); T.seatbase(out, LOOK, lift, w=.20, keys=None, skirt=False)
    return g.move(Matrix.Translation((x, S.FLOOR + lift, S.EYE[2] - .143)))


def bench(z, y=.260, top=.440, half=.560, depth=.400, lean=.26):
    """The rear bench: two places with pleats and buttons, plain hide between and round them."""
    a = half - .035; back = T.Slab([(y + top * t, -lean * top * t - .012 * math.sin(t * PI), a * (1 - .05 * t), half * (1 - .02 * t - .08 * max(0, t - .8)), .012) for t in wide(0, 1, 9)], .10, .042, .84, fat=.05, nv=90, nu=301)
    seat = T.Slab([(y - .012 + dy, dz * depth, a, half * w, .010 * h, g) for dy, dz, w, h, g in ((0, .01, .97, .8, 1), (-.014, .22, 1, 1, 1), (-.012, .48, 1, 1, 1), (.004, .74, 1, .8, .9), (.012, .92, .99, .45, .6), (-.012, 1.0, .985, .2, .4), (-.07, 1.03, .98, .1, .3), (-.16, 1.02, .97, 0, .2))], cushion=True, fat=.05, nv=80, nu=241); w = LOOK.pattern[1]
    with gather() as g:
        for sl, v0, v1, ve, row in ((back, .012, back.v * .80, back.v, back.at(y + top * .60)), (seat, .024, seat.at(depth * .80), seat.v, seat.at(depth * .52))):
            c, u = sl.front, sl.u; W = u['wrap']; hole = [rounded([(sg * .275 - .135, v0), (sg * .275 + .135, v0), (sg * .275 + .135, v1), (sg * .275 - .135, v1)], .022, 5) for sg in (-1, 1)]
            for sg, o in zip((-1, 1), hole):
                T.fill(c, o, LOOK, name='rear insert'); c.pipe(T.inset(o, -.0005), .0020, 'leather', LOOK.cord, .0002, closed=True, name='piping'); c.sew(T.inset(o, -.0075), closed=True); q = T.inset(o, -.034); c.sew(q, closed=True) if S.LEVEL == 2 and q[:, 1].min() > .002 else None
                for i in range(4 if S.LEVEL else 0): button(c, sg * .275 + (i - 1.5) * w, row)
            c.pane([(-W, .0008), (W, .0008), (W, ve - .001), (-W, ve - .001)], 'leather', LOOK.hide, res=S.pick(.016, .0105, .016), edge=S.pick(0, 0, .005), sink=S.pick(0, 0, .002), holes=[T.inset(o, -.0012) for o in hole], name='rear seat')
            for sg in (1, -1): c.pipe([(sg * u['side'], .004), (sg * u['side'], ve - .004)], .0022, 'leather', LOOK.cord, name='piping')
        T.lidded(back, LOOK, name='rear seat'); e = back.end - back.u['wrap']; back.hind.band(-e, e, .0, back.v - .001, 7, 5, 'soft', LOOK.carpet, name='rear seat'); T.rolls(LOOK, half * .9, ((y + .012, .020, .015), (y + .034, -.004, .013)), thread=False)
        w = half + .04; T.box((0, (y - .04) / 2, depth * .46), (2 * w, y - .04, depth * .92 + .02), 'soft', LOOK.carpet, r=.012, seg=S.pick(1, 1, 3), name='rear seat'); T.box((0, y - .034, -.040), (2 * w, .11, .10), 'soft', LOOK.dark, r=.006, seg=1, name='rear seat')
        w = half - .012; sweep([(0, y - .06, -.105), (0, y + top * .95, -lean * top * .95 - .082)], [(-w, -.012), (w, -.012), (w, .012), (-w, .012)], 'soft', LOOK.carpet, up=(0, .2, 1), name='rear seat')
    return g.move(Matrix.Translation((0, S.FLOOR, z)))


# ------------------------------------------------------------------------------------------------ doors

HOLLOW = [(-.900, .395), (-.190, .395), (.012, .530), (.024, .580), (-.100, .742), (-.900, .742)]      # the recess in the door (z, y): it points forwards


def reach(L, z, y):
    """How far inside the closed line L a point lies (outside: less than nought)."""
    A, B = np.asarray(L), np.roll(L, -1, 0); z, y = np.asarray(z, float), np.asarray(y, float); d = np.full(np.broadcast(z, y).shape, 9.0); odd = np.zeros(d.shape, bool)
    for (az, ay), (bz, by) in zip(A, B):
        t = np.clip(((z - az) * (bz - az) + (y - ay) * (by - ay)) / max(1e-12, (bz - az) ** 2 + (by - ay) ** 2), 0, 1); d = np.minimum(d, np.hypot(z - az - t * (bz - az), y - ay - t * (by - ay)))
        if ay != by: odd ^= ((ay > y) != (by > y)) & (z < (bz - az) * (y - ay) / (by - ay) + az)
    return np.where(odd, d, -d)


class Skin(T.Card):
    """The door's inner skin: full above and below, hollowed inside the recess."""
    LINE = rounded(HOLLOW, [.01, .10, .05, .05, .10, .01], 7)

    def out(s, z, y):
        k = 1 - ease((np.asarray(z, float) - s.zf) / .12); B, F = S.BELT, S.FLOOR; y = np.asarray(y, float)
        return .006 + k * (.026 * ease((y - .30) / .20) * (1 - .45 * ease((y - B + .050) / .05)) - .021 * ease(reach(s.LINE, z, y) / .030)) + .004 * ease((F + .165 - y) / .10)


def door(sx):
    """The whole inside of one door, drawn for the left one."""
    z0, z1 = DOOR_Z, min(S.SCREEN_Z + .06, S.AXF - S.WR - .06); br = LOOK.bright; flip = sx < 0
    with gather() as g:
        c = Skin(LOOK, z0, z1, [(z0 - .02, .862), (0, .862), (z1 + .01, .862)], arm=.575, zf=S.WHEEL[2] + .10); d = c.d; B, F = S.BELT, S.FLOOR; e, f = z0 + .002, z1 - .002
        L = rounded([(max(z, e + .004), y) for z, y in HOLLOW], [.012, .10, .05, .05, .10, .012], S.pick(3, 5, 9)); top = B + .058
        d.pane([(e, F - .005), (f, F - .005), (f, top), (e, top)], 'leather', LOOK.hide, res=.0165, edge=.004, sink=.0018, holes=[T.inset(L, -.001)], name='door skin'); d.pane(L, 'leather', LOOK.hide2, res=.0150, edge=.003, sink=.0012, name='door recess')
        for k in S.pick((0,), (0, .0085, .016), (0, .0085, .016)): q = T.inset(L, k) if k else L; d.pipe(q, .0026 if not k else .0021, 'leather', LOOK.hide, .0004, closed=True, name='door line')       # the three lines round it
        # -- the armrest: a long padded top on a deep body; at its front end a chromed shell to pull the door shut
        a = T.Arm(c, [(-.772, .566, .030, .050), (-.740, .570, .060, .078), (-.560, .572, .068, .088), (-.330, .574, .066, .086), (-.262, .576, .060, .040), (-.180, .578, .054, .030), (-.106, .584, .034, .022)], soft=.018); a.dress(LOOK, twin=False)
        for v, s_ in ((.0008, -1), (a.v[-1] - .0008, 1)): P = a.c.at([(x, v) for x in wide(0, a.end, 16)])[0]; m = P.mean(0); towards(tris(np.concatenate([P, [m]]), [(i, i + 1, 16) for i in range(15)], 'leather', LOOK.hide2, name='door armrest'), m + np.array((0, 0, s_)))
        a.c.pipe([(u, a.at(-.330)) for u in wide(.004, a.crest + .004, 5)], .0016, 'soft', LOOK.dark, name='door joint')
        X = S.XIN - float(c.out(-.22, .55)); n = S.pick(5, 9, 18); zs = wide(-.262, -.128, S.pick(6, 12, 26)); shell = []
        for t in wide(0, 1, n): shell.append([(X - .044 * math.cos(t * PI / 2) * (1 - ((z + .195) / .069) ** 4 * .7) + .002, .556 - .056 * math.sin(t * PI / 2) * (1 - max(0, (z + .235) / .110) ** 1.6), z) for z in zs])
        towards(grid(np.array(shell), 'metal', CHROME, name='door pull', smooth=70), (0, .60, -.20)); T.box((X - .006, .612, -.292), (.030, .022, .105), 'leather', LOOK.hide, r=.009, seg=S.pick(1, 2, 4), name='door armrest')
        P = [(X - .018, .616, -.300), (X - .034, .622, -.292), (X - .048, .621, -.276)]; sweep(spline(P, S.pick(1, 3, 6)), rounded([(-.0075, -.0018), (.0075, -.0018), (.0075, .0018), (-.0075, .0018)], .0014, S.pick(1, 2, 4)), *br, up=(0, 1, 0), name='door handle')
        # -- the winder, the mirror's little stalk, the lock, the name
        T.winder(c.board(.070, .415, .003), LOOK, -.60, L=.095); M = c.board(.100, .815, .001); lathe([(.0235, -.002), (.0230, .0030), (.0190, .0062), (.0120, .0072), (.0105, .0050), (0, .0050)], S.pick(10, 22, 52), *br, M, name='mirror knob'); tube([(M @ Vector(p))[:] for p in ((0, 0, .003), (.004, .001, .024), (.007, .002, .036))], .0032, *br, n=S.pick(5, 8, 14), name='mirror knob'); lathe([(.0050, -.004), (.0056, .001), (.0050, .006), (0, .0068)], S.pick(6, 10, 22), *br, M @ Matrix.Translation((.0075, .002, .038)), name='mirror knob')
        T.lockpin(z0 + .06, *br, tall=.014)
        if S.LEVEL: d.lay(text('Barracuda', .021, .0012, 'metal', 0xb9bdc2, shear=.42, res=S.pick(1, 2, 4), space=.98, name='door name'), (.100, .715), flip=flip, lift=.0012)
        T.glassrubber(LOOK, z0, z1)
    if sx < 0: m = g.mirror(); [Part.all.remove(p) for p in g]; return m
    return g


# ------------------------------------------------------------------------------------------------ console

def extrude(profile, x0, x1, slot, col, r=.006, name='console', seg=None):
    """A side view (z, y) made as wide as from x0 to x1."""
    M, fl = T.frameto((min(x0, x1), 0, 0), (0, 0, 1), (0, 1, 0), (1, 0, 0)); o = [(z * fl, y) for z, y in ccw_(profile)][::fl]; return T.plate(np.array(o), abs(x1 - x0), slot, col, M, r=r, seg=seg or S.pick(1, 2, 5), name=name)


def ccw_(L):
    L = np.asarray(L, float); return L if np.sum(L[:, 0] * np.roll(L[:, 1], -1) - np.roll(L[:, 0], -1) * L[:, 1]) > 0 else L[::-1]


def console():
    """The carpeted hump; on it the low black console: walnut floor with bright edges, wall on the passenger's side, box with a lock."""
    F, e = S.FLOOR, S.EYE[2]; H = lambda z: F + .20 + .05 * ease((z - S.WHEEL[2]) / .35); hb, n = .170, 41; X = [(math.cos(a), math.sin(a)) for a in wide(0, PI, n)]; z0, z1 = -1.02, T.pedalz() + .14; zs = wide(z0, z1, 34)
    G = np.array([[(hb * np.sign(c) * abs(c) ** .62, F - .004 + (H(z) - F) * abs(s) ** .55, z) for c, s in X] for z in zs]); hc = T.Cloth(wide(-1, 1, n), zs, G, (0, 3, 0)); T.pile(hc.band(-1, 1, z0, z1, S.pick(7, 13, 41), S.pick(4, 9, 40), 'soft', LOOK.carpet, name='tunnel carpet'))
    a, b, y, foot = -.660, .300, DECK, H(e) - .06; black = ('leather', LOOK.hide); x, z = LEVER['at'][0], LEVER['at'][2]
    extrude([(a, foot), (a, y - .001), (b - .030, y - .001), (b, y - .020), (b + .020, foot)], SIDE_R, SIDE_L, 'trim', LOOK.plastic, r=.004)
    # -- the passenger's wall: high beside the lever, then down in a long S to the box
    wall = spline([(-.265, y + .036), (-.215, y + .038), (-.165, y + .046), (-.115, y + .066), (-.070, y + .078), (0, y + .082), (.150, y + .080), (.270, y + .070)], S.pick(1, 3, 6)); extrude([(-.265, y - .06), *wall, (b - .010, y - .06)], SIDE_R - .004, SIDE_R + .020, *black, r=.008, name='console wall')
    # -- the box between the seats: body, lid that slopes down in front, its shut line and the lock
    x0, x1 = SIDE_R - .004, .052; lid = rounded([(a, y + .020), (a, y + .056), (-.300, y + .056), (-.238, y + .030), (-.232, y + .020)], [.004, .014, .030, .012, .004], S.pick(2, 3, 6)); extrude([(a, y - .06), (a, y + .0185), (-.230, y + .0185), (-.216, y - .003), (-.216, y - .06)], x0, x1, *black, r=.003, name='console box'); extrude(lid, x0, x1, *black, r=.007, name='console lid')
    n_ = Vector((0, .062, .026)).normalized(); M = frame(Vector(((x0 + x1) / 2, y + .0445, -.2690)) + n_ * .0008, Vector((-1, 0, 0)), n_.cross(Vector((-1, 0, 0)))); k = S.pick(10, 22, 52)
    lathe([(.0165, -.002), (.0165, .0018), (.0145, .0034), (.0128, .0026), (.0122, .0004), (0, .0004)], k, 'trim', 0x171615, M, name='console lock'); lathe([(.0108, .0002), (.0106, .0030), (.0092, .0040), (0, .0040)], k, *LOOK.bright, M, name='console lock'); T.box((0, 0, .0041), (.0016, .0080, .0008), 'trim', 0x0b0a0a, r=0, seg=1, M=M, name='console lock')
    # -- the walnut: its grain runs along the car; round the boot and along both edges a bright line
    D = S.piece('dash'); w0, w1 = SIDE_R + .0215, SIDE_L - .0100; hole = rect_(z - .004, x, .1280, .1080, .010); o = rounded([(-.0900, w0), (-.1850, w0 + .030), (-.2130, .0560), (a + .010, .0560), (a + .010, w1), (b - .036, w1), (b - .036, w0)], [.060, .070, .010, .002, .002, .010, .010], S.pick(2, 5, 9))
    put = lambda q: np.stack([q[:, 1], np.full(len(q), y + .0022), q[:, 0]], 1); D.veneer(put, o, [hole], seed=9, fine=S.pick(1.25, 1.25, 1.0), name='console walnut')
    for L in (o, hole): T.tube([(v, y + .0024, u) for u, v in L], .0019, *LOOK.bright, n=S.pick(4, 6, 9), closed=True, name='console line')
    boot(z - .004, x, y)
    for sg, q in ((1, SIDE_L),): T.tube([(q - .0010, y - .0010, t) for t in (a + .004, 0, b - .034)], .0030, 'trim', 0x1c1b1a, n=S.pick(4, 6, 9), name='console edge'); T.tube([(q + .0016, y - .010, t) for t in (a + .004, 0, b - .030)], .0014, *LOOK.bright, n=S.pick(4, 5, 8), name='console line')
    for u, v in ((-.150, w1 - .012), (.215, w1 - .014), (.215, w0 + .014)): T.screw(T.over(v, y + .0024, u), .0030, 0x2a2623)


def rect_(z, x, w, h, r): return rounded([(z - w / 2, x - h / 2), (z + w / 2, x - h / 2), (z + w / 2, x + h / 2), (z - w / 2, x + h / 2)], r, S.pick(2, 4, 7))


def boot(z, x, y):
    """The square rubber boot: four folds, each smaller than the one below, closing round the lever's foot."""
    m = S.pick(16, 28, 72); a = np.arange(m) * TAU / m; p = .34; X, Z = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** p, np.sign(np.sin(a)) * np.abs(np.sin(a)) ** p; prof = [(.0530, .0630, -.006), (.0530, .0630, .004)]
    for i in range(4): k = 1 - .13 * i; h = .004 + .0088 * i; prof += [(.0520 * k, .0620 * k, h + .0062), (.0495 * k, .0595 * k, h + .0084), (.0462 * k, .0556 * k, h + .0088)]
    prof += [(.0270, .0360, .0430), (.0210, .0290, .0460), (.0150, .0220, .0470), (.0100, .0170, .0466)]; prof = prof if S.LEVEL else prof[1::3] + prof[-1:]
    G = np.array([[(x + w * u, y + h, z + d * v + .004 * h / .047) for u, v in zip(X, Z)] for w, d, h in prof]); towards(grid(G, 'soft', 0x2a2929, wrap=True, name='gaiter', smooth=50), (x, y + 1, z))


# ------------------------------------------------------------------------------------------------ the lever

def lever():
    """The gear lever alone; its foot is the origin, y points up. A flat chromed bar leans back to a knuckle; on it stands the pistol grip,
    leaning forwards: a chromed spine between two walnut cheeks with dents for the fingers, three screws in each, a chromed cap."""
    h = LEVER['len']; k = S.pick(2, 4, 9); chrome = ('metal', CHROME)
    bar = spline([(0, -.030, .008), (0, .020, -.002), (0, .070, -.014), (0, .108, -.024)], k); sweep(bar, rounded([(-.0050, -.0115), (.0050, -.0115), (.0050, .0115), (-.0050, .0115)], .0022, S.pick(1, 2, 4)), *chrome, up=(0, .2, 1), scale=lambda t: (1, 1.12 - .22 * t), name='lever', smooth=40)
    # the grip in its own plane: s along it from the knuckle up, d forwards; M stands on the driver's side of it
    lean = .50; up, fw = Vector((0, math.cos(lean), math.sin(lean))), Vector((0, -math.sin(lean), math.cos(lean))); O = Vector((0, .1120, -.0300)); turn = Matrix.Rotation(-.10, 3, 'Y')
    side = lambda sg, w: frame(O + turn @ Vector((sg * w, 0, 0)), turn @ (fw * -sg), turn @ up)                  # looks to the side sg; its x runs backwards on the left, forwards on the right
    front = [(.0100, -.004), (.0150, .012), (.0182, .022), (.0166, .033), (.0186, .045), (.0212, .056), (.0192, .067), (.0208, .079), (.0236, .090), (.0220, .101), (.0236, .113), (.0262, .126), (.0258, .134)]
    back = [(-.0236, .134), (-.0232, .118), (-.0204, .098), (-.0188, .078), (-.0196, .056), (-.0210, .036), (-.0202, .018), (-.0160, .002), (-.0110, -.006)]
    line = np.concatenate([spline(front, S.pick(1, 3, 6)), spline(back, S.pick(1, 3, 6))]); K = S.piece('dash').K
    for sg in (1, -1):
        L = ccw_(np.stack([line[:, 0] * -sg, line[:, 1]], 1)); wood = ccw_([p for p in T.inset(L, .0016) if p[1] > .0060]); n = S.pick(24, 60, 150)
        c = K.pillow(wood, side(sg, .0042), .0110, 'gloss', WALNUT, r=.0062, dome=.0016, deep=.001, name='grip', n=n); q = np.array([(side(sg, 0).inverted() @ Vector(v))[:2] for v in c.V.tolist()]); c.C = np.clip(S.piece('dash').grain(q[:, 1] * 1.6, q[:, 0] * 1.4 + .3 * sg, 4), 0, 1)
        for d, s in ((.0010, .034), (.0014, .067), (.0024, .102)):
            Q = side(sg, .0042) @ Matrix.Translation((d * -sg, s, .0114)); lathe([(.0044, -.001), (.0042, .0012), (.0028, .0020), (0, .0021)], S.pick(6, 14, 34), *chrome, Q, name='grip screw')
            if S.LEVEL: [T.box((0, 0, .0021), q, 'trim', 0x2a2826, r=0, seg=1, M=Q, name='grip screw') for q in ((.0050, .0009, .0004), (.0009, .0050, .0004))]
    T.plate(ccw_(np.stack([-line[:, 0], line[:, 1]], 1)), .0088, *chrome, side(1, -.0044), r=.0022, seg=S.pick(1, 2, 4), name='grip spine')
    # -- the knuckle that holds bar and grip together, the cap on top with the pattern of the gears
    T.plate(rounded([(-.0145, -.020), (.0145, -.020), (.0185, .000), (.0165, .0125), (-.0150, .0125), (-.0185, .000)], .006, S.pick(1, 3, 6)), .0190, *chrome, side(1, -.0095), r=.0040, seg=S.pick(1, 2, 5), name='grip foot')
    C = frame(O + turn @ (up * .1315 + fw * .0012), turn @ Vector((-1, 0, 0)), turn @ fw); cap = rounded([(-.0148, -.0245), (.0148, -.0245), (.0148, .0255), (-.0148, .0255)], .0085, S.pick(2, 4, 8)); C = C if (C.to_3x3() @ Vector((0, 0, 1))).dot(up) > 0 else C @ Matrix.Rotation(PI, 4, 'Y'); K.pillow(ccw_(cap), C, .0074, *chrome, r=.0026, dome=.0012, deep=.001, name='grip cap', n=S.pick(16, 36, 90))
    T.shiftmap(C @ Matrix.Translation((0, .0010, .0088)), .0260, 0x24211f, 'trim', gears=4, w=.0012)


# ------------------------------------------------------------------------------------------------ everything

def cabin():
    """Everything but the dashboard, the steering wheel and the lever."""
    T.wear(LOOK); q = T.roof(kind='ribs', ceil=T.Ceiling(ROOF_Z, S.HEADER[1] - .050), lamp='classic', handles=False, visors=False); [T.visor(q.c, sg, LOOK, mirror=False) for sg in (1, -1)]; [T.pillar(q, sg, tag=None, bright=False, foot=(S.XIN + .002, .926, .470)) for sg in (1, -1)]
    for sg in (1, -1): bucket(sg * S.EYE[0], sg)
    console(); bench(REAR_Z)
    side = T.Side(q, GLASS[1] - .02, DOOR_Z, tuck=(.085, -.88, -1.12), fall=GLASS)
    for sx in (1, -1):
        door(sx); T.sill(sx, kind='classic', z0=DOOR_Z + .02); T.belt(sx, col=0x262423, post=(S.XIN - .030, 1.030, -.860))
        T.quarter(sx, side, window=[(-.875, S.BELT + .040), (-1.200, S.BELT + .045), (-1.080, 1.130), (-.875, 1.215)], armrest=.560, belt_=(-.862, 1.030))
    T.backlight(q, GLASS, w0=.50, w1=.46, half0=.620); T.shelf(GLASS[1] - .03, REAR_Z - .150, .900, .640, half0=.635)
    T.floor(z0=-1.20); T.pedals('classic', rest=False, plate_=False)
    # -- the parking brake is a small pedal of its own, far to the left
    x, y, z = S.EYE[0] + .215, S.FLOOR + .235, T.pedalz() - .010; T.tread(Matrix.Translation((x, y, z)) @ Matrix.Rotation(PI, 4, 'Y') @ Matrix.Rotation(-.42, 4, 'X'), .056, .044, 'classic', LOOK); T.tube(spline([(x, y, z + .010), (x + .002, y + .060, z + .055), (x + .004, y + .180, z + .075)], S.pick(2, 4, 6)), .0080, 'trim', 0x1c1b1a, n=S.pick(5, 7, 12), name='pedals')
    for p in Part.all:                                                 # vinyl, not pricked leather
        if p.slot == 'leather': p.slot = 'soft'
