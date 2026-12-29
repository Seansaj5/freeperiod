"""The Marlin S6's cabin behind the dashboard, after the same Japanese coupe of about 2000 (car-notes/marlin-real.md): one-piece bucket seats in black
cloth, their wings covered in a cloth with small silver dots; a console with a brushed metal surround, a ball-shaped leather knob with a broad metal
band, the handbrake close beside it; doors with a long wedge of the dotted cloth over a level armrest; a pale grey roof over black pillars.
Tools: art/kit/trim.py. The dashboard ends at z = .204 (its cheeks beside the console, dash.py).
"""
from carkit import *
import carspec as S
from kit import trim as T
from kit.dash import grow
from kit.trim import inset, wide, lerp, over, rect, key, ring, frameto, towards, folds, spline, stitch

LOOK = T.Look(hide=0x484746, hide2=0x464544, insert=0x3b3a3a, insert_slot='soft', thread=0xa5a5a2, thread2=0x6d6d6c, cord=0x1c1c1d, dark=0x161617, plastic=0x464544, carpet=0x343332, mat=0x232324, lining=0x8f8c86,
              accent=('trim', 0x3e3d3c), bright=('metal', 0xa9aaab), glow=0xf1e2c4, name='', badge='', pattern=('roll', .078, .0045))
CLOTH, DOTS, WING, METAL = 0x3a3939, 0x7b7a78, 0x434241, 0x9f9c95                 # plain cloth, the silver dots, the ground they lie on, brushed metal

DECK, RISE = .545, .080                                  # the console: height at z = 0, how it climbs forwards
deck = lambda z: DECK + RISE * z
LEVER = dict(at=(.018, .584, .118), len=.098)            # pivot of lever() in the car, and from there to the middle of the knob
DOOR_Z = -.602                                           # rear edge of the doors, as cut in body.py
ROOF_Z, REAR_Z, SHELF_Y = -.74, -.93, .868               # end of the roof lining, crease of the rear seats, height of the parcel shelf
GLASS = (.884, -1.44)                                    # foot of the rear window (y, z)
HAND_X = -.0660                                          # the handbrake


def speckle(c, o, pitch=None, r=None, lift=.0040, fade=None, holes=()):
    """The dotted cloth: small silver dots in a staggered grid on a pane of a Cloth. The lighter versions get fewer and larger ones."""
    if not S.LEVEL: return
    pitch, r = pitch or S.pick(1, .0078, .0070), r or S.pick(1, .00135, .00124); k = S.pick(1, 1.85, 1); pitch, r = pitch * k, r * (k * .88 if k > 1 else 1); L = np.asarray(o, float); lo, hi = L.min(0), L.max(0); J, I = np.meshgrid(np.arange(int((hi[1] - lo[1]) / pitch * 2) + 2), np.arange(int((hi[0] - lo[0]) / pitch) + 2), indexing='ij')
    p = np.stack([lo[0] + (I + .5 * (J % 2)) * pitch, lo[1] + J * pitch / 2], 2).reshape(-1, 2); p = p[T.within(L, p)]; p = p[T.away(L, p) > .0045]
    for h in holes: p = p[~T.within(h, p)]; p = p[T.away(h, p) > .0040]
    if not len(p): return
    n = S.pick(3, 4, 6); a = np.arange(n) * TAU / n + PI / 4; e = np.stack([np.cos(a), np.sin(a)], 1) * r; m = len(p); V = c.at((p[:, None] + e[None]).reshape(-1, 2), lift)[0]; f = np.array([(0, i, i + 1) for i in range(1, n - 1)])
    return T.tris(V, (np.arange(m)[:, None, None] * n + (f if c.sign > 0 else f[:, ::-1])[None]).reshape(-1, 3), 'soft', DOTS, name='dots')


# ------------------------------------------------------------------------------------------------ the front seats

BACK = [(.287, .000, .118, .214, .060), (.355, -.016, .118, .238, .098), (.445, -.035, .120, .250, .118), (.535, -.053, .124, .250, .112), (.625, -.070, .128, .248, .090), (.700, -.084, .128, .254, .070), (.760, -.094, .122, .254, .058), (.810, -.102, .112, .236, .046), (.855, -.108, .100, .196, .036), (.905, -.112, .088, .160, .030), (.965, -.115, .080, .142, .028), (1.030, -.119, .074, .128, .022), (1.090, -.128, .064, .104, .006)]
SEAT = [(.264, .004, .118, .212, .050, 1), (.240, .076, .120, .226, .070, 1), (.231, .166, .124, .236, .080, 1), (.240, .266, .128, .240, .072, 1), (.258, .356, .134, .240, .054, .95), (.271, .428, .142, .236, .036, .75), (.269, .486, .150, .228, .020, .5), (.244, .521, .153, .220, .010, .3), (.204, .533, .152, .212, .005, .2), (.168, .529, .150, .207, .003, .15)]


def chair(x, out, fine=True):
    """A high one-piece seat: plain cloth in the middle with cross seams, the dotted cloth all round it, two slots with metal rims."""
    look = LOOK; lift = S.EYE[1] - S.FLOOR - 1.003; b, c = T.Slab(BACK, .086, .060, .34, fat=.046), T.Slab(SEAT, cushion=True, fat=.044)
    with gather() as g:
        f, u, vt, up = b.front, b.u, b.v, b.at; a, wr, si = u['seam'], u['wrap'], u['side']; cloth = dict(slot='soft', edge=.006)
        mid = rounded([(-a, .010), (a, .010), (a * .99, up(.700)), (a * .62, up(.742)), (-a * .62, up(.742)), (-a * .99, up(.700))], [.004, .004, .040, .022, .022, .040], 6); at_ = up(.796); sl = [(sg * .062, at_ + .002) for sg in (1, -1)]
        f.pane(mid, 'soft', CLOTH, res=.0110, edge=.007, sink=.0030, puff=.0050, pleat=(1, .076, .0050), name='seat insert'); f.pipe(mid, .0014, 'soft', look.dark, -.0012, closed=True, name='seam')
        o = [(-wr, .0008), (wr, .0008), (wr, vt - .001), (-wr, vt - .001)]; hole = inset(mid, -.0010); slots = [np.asarray(rounded([(X - .036, y - .014), (X + .036, y - .014), (X + .036, y + .014), (X - .036, y + .014)], .0125, S.pick(2, 4, 8))) for X, y in sl]
        f.pane(o, 'soft', WING, res=.0125, edge=.004, sink=.0015, holes=[hole, *slots], name='seat wings'); inner = [(-si, .012), (si, .012), (si, up(.86)), (si, vt - .012), (-si, vt - .012), (-si, up(.86))]; speckle(f, inner, holes=[hole, *[inset(s, -.004) for s in slots]], lift=.0006) if fine or best_() else None
        for sg in (1, -1): line = [(sg * u['edge'], v) for v in wide(.004, vt * .985, 30)]; f.sew(line, lift=.0004); f.pipe(line, .0009, 'soft', look.dark, -.0010, name='seam')
        for s in slots:                                                             # a rim of dull metal round a dark opening
            f.pane(s, 'trim', 0x070708, res=.02, edge=0, lift=-.0100, name='belt slot'); f.rib(s, [(-.0070, -.0110), (-.0064, .0004), (-.0046, .0030), (-.0014, .0036), (.0010, .0022), (.0016, -.0030)], 'metal', 0x9d9b96, closed=True, step=.006, name='belt slot')
            m = np.asarray(s).mean(0); k = np.asarray(s) - m; h = np.asarray([-m[0], m[1]]) + k; b.hind.pane(h, 'trim', 0x070708, res=.02, edge=0, lift=.0024, name='belt slot'); b.hind.pipe(h, .0040, 'metal', 0x9d9b96, .0020, closed=True, step=.008, name='belt slot')
        T.lidded(b, look); e = b.end - wr; b.hind.pane([(-e, .0), (e, .0), (e, vt - .001), (-e, vt - .001)], 'soft', CLOTH, res=.018, edge=.004, sink=.0015, name='seat back')
        # -- the cushion: the plain cloth runs forward to the front edge, wings of dotted cloth beside and in front of it
        q, uc, ve, vz = c.front, c.u, c.v, c.at; a, wr, si = uc['seam'], uc['wrap'], uc['side']
        mid = rounded([(-a, .034), (a, .034), (a, vz(.300)), (a * .86, vz(.392)), (-a * .86, vz(.392)), (-a, vz(.300))], [.004, .004, .05, .020, .020, .05], 6); fn = ex = None
        if best_(): fn, ex = folds([[(-a * .7, vz(.10)), (0, vz(.085)), (a * .7, vz(.10))]], .0008, .005)
        q.pane(mid, 'soft', CLOTH, res=.0110, edge=.007, sink=.0030, puff=.0050, fn=fn, extra=ex, name='seat insert'); q.pipe(mid, .0014, 'soft', look.dark, -.0012, closed=True, name='seam'); hole = inset(mid, -.0010)
        o = [(-wr, .0008), (wr, .0008), (wr, ve - .001), (-wr, ve - .001)]; q.pane(o, 'soft', WING, res=.0125, edge=.004, sink=.0015, holes=[hole], name='seat wings'); ed = uc['edge']; speckle(q, [(-ed, .036), (ed, .036), (ed, vz(.505)), (-ed, vz(.505))], holes=[hole], lift=.0006)
        for line in ([(ed, .012), *[(ed, v) for v in wide(.05, vz(.490), 18)], (ed * .90, vz(.512)), (-ed * .90, vz(.512)), *[(-ed, v) for v in wide(vz(.490), .05, 18)], (-ed, .012)],): q.sew(line, lift=.0004); q.pipe(line, .0009, 'soft', look.dark, -.0010, name='seam')
        T.rolls(look, .116, ((.244, .040, .0165), (.262, .010, .0165), (.290, .000, .0150)), 'soft', CLOTH, thread=False); T.seatbase(out, look, lift, keys=None, skirt=False)
        # -- plastic at both sides: long and low, rising round the joint of the backrest; outside a wheel for the height and the lever
        for sg in (1, -1):
            M, fl = frameto((sg * .216, 0, 0), (0, 0, 1), (0, 1, 0), (sg, 0, 0)); D = -lift; o = rounded([(-.090, .100), (-.050, .066 + D), (.300, .066 + D), (.505, .118), (.500, .170), (.330, .176), (.130, .196), (.055, .262), (.022, .372), (-.022, .398), (-.070, .376), (-.098, .260)], [.03, .02, .06, .02, .02, .08, .06, .06, .026, .03, .03, .06], S.pick(2, 4, 8)); L_ = [(z * fl, y) for z, y in o][::fl]
            plate(L_, .026, 'trim', look.plastic, M, r=.009, seg=S.pick(1, 3, 6), name='seat side'); K = lambda z, y, h=.026: M @ Matrix.Translation((z * fl, y, h))
            lathe([(.030, -.001), (.029, .0024), (.022, .0040), (0, .0042)], S.pick(10, 24, 56), 'trim', 0x393837, K(-.030, .330), name='hinge')
            if sg == out:
                lathe([(.0310, 0), (.0310, .0030), (.0270, .0040)], S.pick(12, 28, 64), 'trim', 0x232325, K(.215, .128), name='seat keys'); n = S.pick(10, 40, 90); lathe([(.0262, .003), (.0268, .0150), (.0240, .0190), (.0170, .0200), (.0150, .0180), (0, .0180)], n, 'trim', 0x4d4c4b, K(.215, .128), shape=(lambda t: 1 + .05 * math.cos(5 * t)) if S.LEVEL else None, smooth=40, name='seat keys')
                q_ = [(-.013, -.030), (.010, -.034), (.016, .030), (.006, .046), (-.010, .042)]; key(K(.045, .205), [(z * fl, y) for z, y in rounded(q_, .007, 5)][::fl], .014, 'trim', 0x393837, .004, name='seat keys'); T.screw(K(.400, .108)); T.screw(K(.010, .094))
    return g.move(Matrix.Translation((x, S.FLOOR + lift, S.EYE[2] - .143)))


best_ = lambda: S.LEVEL == 2


# ------------------------------------------------------------------------------------------------ the console

def console():
    """Brushed metal round the boot, a black lid behind it, the sewn box of the armrest; the handbrake on the passenger's side of the lever."""
    look = LOOK; w = .1055; zb, zf = -.036, .2954; lx, lz = LEVER['at'][0], LEVER['at'][2]; ang = math.atan(RISE); O = over(0, float(deck(lz)), lz, ang); V = lambda z: (z - lz) / math.cos(ang); P = lambda x, z, h=0.0: O @ Matrix.Translation((-x, V(z), h)); n = S.pick(2, 4, 8)
    # -- its sides: one hard pad from the dash back to the rear seats, the carpet below
    f, ur, ue = T.flank(deck, -.80, .2035, w=w, foot=.150, rail=(.0300, .0085)); kn = ur + .125; f.pane([(.0005, -.7995), (kn, -.7995), (kn, .2030), (.0005, .2030)], 'soft', 0x494848, res=.022, edge=.003, sink=.0012, cols=[0, *wide(0, ur, 6), ur + .02, ur + .06], name='console side'); f.band(kn - .002, ue, -.80, .2035, 5, 13, 'soft', look.carpet, -.003, name='tunnel carpet'); [f.pipe([(kn, -.798), (kn, .202)], .0030, 'soft', look.dark, -.0010, name='seam')]
    [p.mirror() for p in list(Part.all)[-3:]]
    zs = wide(.19, .92, S.pick(3, 5, 9)); prof = rounded([(-.170, -.33), (.170, -.33), (.118, 0), (-.118, 0)], [.0, .0, .05, .05], S.pick(1, 3, 6)); sweep([(0, .500, z) for z in zs], prof, 'soft', look.carpet, up=(0, 1, 0), name='tunnel carpet', smooth=60)
    # -- the metal, with a sunk opening for the boot
    bw, bh = .1240, .1500; bo = np.asarray(rounded([(-bw / 2 + .004, -bh / 2), (bw / 2 - .004, -bh / 2), (bw / 2, bh / 2), (-bw / 2, bh / 2)], [.034, .034, .024, .024], n)) + (-lx, .004); o = rounded([(-w + .0004, V(zb)), (w - .0004, V(zb)), (w - .0004, V(zf)), (-w + .0004, V(zf))], [.026, .026, .001, .001], n)
    plate(o, .0060, 'metal', METAL, O @ Matrix.Translation((0, 0, -.0045)), r=.0014, seg=S.pick(1, 2, 4), holes=[bo[::-1]], name='console metal'); A = np.array([[(O @ Vector((*p, z)))[:] for p in np.r_[l, l[:1]]] for l, z in ((bo, .0010), (grow(bo, -.0012), -.0002), (grow(bo, -.0050), -.0140), (grow(bo, -.0060), -.0170))]); towards(grid(A, 'metal', 0x7d7b77, name='console metal', smooth=40), O @ Vector((-lx, .004, .3)))
    boot(P(lx, lz + .004, -.0150), bw - .008, bh - .008, LEVER['at'][1] + .0200 - float(deck(lz)) + .0150)
    # -- behind it black plastic: a lid with a hollow at its edge, and room for the handbrake's sack
    a1 = -.186; b0 = V(a1 - .010); plate(rounded([(-w, b0), (w, b0), (w, V(zb) + .028), (-w, V(zb) + .028)], .001, 1), .0060, 'trim', 0x403f3f, O @ Matrix.Translation((0, 0, -.0070)), r=.0010, name='console top')
    l0, l1 = V(-.176), V(-.050); lid = rounded([(-.0980, l0), (.0260, l0), (.0260, l1), (-.0980, l1)], .006, n); key(O @ Matrix.Translation((0, 0, -.0010)), lid, .0040, 'trim', 0x4b4a49, .0014, name='console lid'); ring(O, inset(lid, -.0008), .0009, 'trim', 0x0a0a0b, z=-.0002, name='console lid')
    key(O @ Matrix.Translation((0, 0, .0026)), rounded([(.0060, l0 + .034), (.0200, l0 + .040), (.0200, l1 - .012), (.0060, l1 - .006)], .005, n), .0030, 'trim', 0x373736, .0014, name='console lid')
    T.handbrake(P(HAND_X, -.172, .0004), look.but(bright=('trim', 0x1a1a1b)), length=.268, up=.215, w=.0150); T.armbox(-.520, a1, float(deck(a1)) + .080, float(deck(a1)) - .02, w=w + .004, look=look.but(hide=0x464544, hide2=0x464544), latch_=True); box((0, float(deck(-.66)) - .05, (-.80 - .52) / 2), (2 * w, .10, .30), 'soft', look.carpet, r=.010, seg=2, name='tunnel end')


def boot(M, w, h, height, neck=.0190):
    """A loose sack of black leather, wide at the foot, gathered under the knob; a seam down its back."""
    n, m = S.pick(12, 26, 80), S.pick(5, 10, 44); X, Y = T.squircle(n, .45); a = np.arctan2(Y, X); rows = []
    for i in range(m):
        t = i / (m - 1); k = (1 - t) ** 1.55; e = lerp(.45, 1, min(1, t * 1.6)); c = lambda v: np.sign(v) * np.abs(v) ** (e / .45); bulge = max(0, math.sin(PI * t)) ** 1.2; fold = (.0052 * np.sin(3 * a + 1.1 + t * 2.6) + .0030 * np.sin(5 * a + .4 - t * 4.2)) * bulge + .0016 * np.cos(t * 5 * TAU) * t
        rows.append([(M @ Vector((c(x) * (neck + (w / 2 - neck) * k + d), c(y) * (neck + (h / 2 - neck) * k + d) - .010 * bulge * (1 - t), height * t ** .86 + d * .5)))[:] for x, y, d in zip(X, Y, fold)])
    R = np.array(rows); towards(grid(R, 'leather', 0x3f3e3e, wrap=True, name='gaiter', smooth=75), M @ Vector((0, 0, .5))); key(M @ Matrix.Translation((0, 0, -.0010)), rect(w + .004, h + .004, .03), .001, 'trim', 0x0a0a0b, 0, name='gaiter')
    if S.LEVEL: j = int(np.argmin(np.abs(X - .25) + (Y > 0) * 9)); q = R[1:-1, j]; o = q - R[1:-1].mean(1); o /= np.linalg.norm(o, axis=1)[:, None]; tube(q + o * .0006, .0009, 'soft', 0x111112, n=4, name='seam'); stitch(q + o * .0010 + np.array((.0028, 0, 0)), o, 0x4c4c4c)


def lever():
    """The stick alone: its pivot is the origin, y points up. A ball in black leather, over it from front to back a broad band of brushed metal with the
    gears engraved, a dark collar under it and the neck of the sack, which moves with it."""
    T.wear(LOOK); h = LEVER['len']; M = over(0, 0, 0); K = M @ Matrix.Translation((0, 0, h)); n = S.pick(12, 28, 72)
    lathe([(.0095, -.030), (.0085, .0), (.0075, h - .030)], S.pick(6, 12, 24), 'metal', 0x8a8b8d, M, name='stick')
    lathe([(.0230, -.006), (.0205, .004), (.0165, .018), (.0150, .030), (.0158, .036), (.0150, .040)], n, 'leather', 0x3f3e3e, M, shape=(lambda a: 1 + .035 * math.sin(5 * a)) if S.LEVEL else None, name='gaiter', smooth=70)
    lathe([(.0152, h - .0560), (.0158, h - .0540), (.0158, h - .0500), (.0125, h - .0470), (.0125, h - .0420), (.0172, h - .0370), (.0176, h - .0320), (.0150, h - .0270)], n, 'trim', 0x1b1b1c, M, name='stick', smooth=40)
    # the ball: (height, half width across, half width along)
    pf = [(-.0300, .0120, .0125), (-.0240, .0152, .0160), (-.0140, .0200, .0212), (-.0020, .0236, .0252), (.0090, .0240, .0258), (.0180, .0205, .0220), (.0240, .0140, .0150), (.0268, .0060, .0064), (.0272, .0002, .0002)]; G = spline(np.array(pf), S.pick(1, 3, 7)); X, Y = T.squircle(S.pick(12, 28, 72), .92)
    T.bodied(grid(np.array([[(K @ Vector((x * a, y * b, z)))[:] for x, y in zip(X, Y)] for z, a, b in G]), 'leather', 0x403f3f, wrap=True, name='knob', smooth=80)); hw = .0108; J = S.pick(3, 5, 9)
    # the band is its own strip over the crown, a hair above the leather
    zc = pchip([p[0] for p in pf], [p[2] for p in pf]); th = np.linspace(-2.05, 2.05, S.pick(9, 19, 61)); rows = []
    for t in th:
        zz = np.linspace(-.0296, .0271, 400); bb = zc(zz); an = np.arctan2(bb, zz + .002); i = int(np.argmin(np.abs(an - abs(t)))); y, z = math.copysign(float(bb[i]), t), float(zz[i]); nn = Vector((0, math.sin(t), math.cos(t)))
        rows.append([(K @ (Vector((x, y * (1 - .55 * (x / .024) ** 2), z - .0055 * (x / .0165) ** 2 * math.cos(t) ** 2)) + nn * d))[:] for x, d in [(-hw, -.0030), *[(x, .0012) for x in np.linspace(-hw, hw, J)], (hw, -.0030)]])
    towards(grid(np.array(rows), 'metal', 0xaaa9a6, name='knob', smooth=40), K @ Vector((0, 0, .3)))
    if S.LEVEL:                                                                     # 1 3 5 over 2 4 6 R, dark in the metal
        Q = K @ Matrix.Translation((0, -.0040, .0284)) @ Matrix.Rotation(.18, 4, 'X'); ink = 0x1a1a1b; dx = .0050; xs = [(i - 1.5) * dx for i in range(4)]; s_ = lambda a, b: plate([(a[0] - .0004, a[1] - .0004), (b[0] + .0004, a[1] - .0004), (b[0] + .0004, b[1] + .0004), (a[0] - .0004, b[1] + .0004)], .0002, 'trim', ink, Q, name='shift pattern')
        s_((xs[0], 0), (xs[3], 0)); [s_((x, -.0040 if i < 4 else 0), (x, .0040 if i < 3 else 0)) for i, x in enumerate(xs)]
        if best_(): [text(t, .0046, .0002, 'trim', ink, Q @ Matrix.Translation((x, y, .0001)), res=2, name='shift pattern') for t, x, y in (('1', xs[0], .0068), ('3', xs[1], .0068), ('5', xs[2], .0068), ('2', xs[0], -.0068), ('4', xs[1], -.0068), ('6', xs[2], -.0068), ('R', xs[3], -.0068))]


# ------------------------------------------------------------------------------------------------ the doors

def card(sx):
    """A door. Drawn for the car's left (u = z, v = height), mirrored for the right. mine: the driver's, with the switches; the other one has the long grab handle."""
    look, mine, flip = LOOK, sx > 0, sx < 0; z0 = DOOR_Z; z1 = min(S.SCREEN_Z + .06, S.AXF - S.WR - .06); B, F = S.BELT, S.FLOOR; e, f = z0 + .002, z1 - .002; n = S.pick(2, 4, 8)
    with gather() as g:
        c = T.Card(look, z0, z1, [(z0 - .02, .600), (z1 + .01, .640)], roll=.006, arm=.575, zf=.34, waist=.012, foot=.014); d = c.d
        # -- one moulding from the belt to the armrest; let into it the long wedge of dotted cloth and the square bowl of the handle
        ins = np.asarray(rounded([(-.545, .612), (.080, .652), (.205, .703), (.200, .722), (-.545, .752)], [.040, .10, .016, .016, .040], n)); hz, hy, hw, hh = .262, .748, .0920, .0700; bowl = np.asarray(rect(hw, hh, .013, hz, hy, n=6))
        d.pane([(e, .535), (f, .575), (f, B + .057), (e, B + .057)], 'soft', 0x494848, res=.016, edge=.004, sink=.0015, holes=[grow(ins, -.0012), bowl], name='door top')
        d.pane(grow(ins, .004), 'soft', WING, res=.013, edge=.012, sink=.0060, puff=.0010, name='door insert'); speckle(d, inset(ins, .006), lift=.0008); d.pipe(ins, .0014, 'soft', look.dark, -.0022, closed=True, name='seam')
        # -- the handle: a frame, a hollow, an upright flap and the lock's tab beside it
        rows = [d.at(hz_ + 0, z)[0] for hz_, z in ((bowl, .0005), (grow(bowl, -.004), -.0040), (grow(bowl, -.009), -.0190), (np.asarray(bowl) * .0005 + np.array((hz, hy)) * .9995, -.0200))]; R = np.array(rows); towards(grid(np.concatenate([R, R[:, :1]], 1), 'trim', 0x1c1c1e, name='door handle', smooth=50), d.at([(hz, hy)], .3)[0][0]); d.rib(bowl, [(-.0052, -.003), (-.0046, .0020), (-.0010, .0032), (.0030, .0024), (.0040, -.003)], 'trim', 0x3a3939, closed=True, step=.006, name='door handle')
        H = c.board(hz, hy, 0); key(H @ Matrix.Translation((.0060, -.0010, -.0110)) @ Matrix.Rotation(.10, 4, 'Y'), rounded([(-.0190, -.0215), (.0170, -.0215), (.0170, .0215), (-.0190, .0215)], .0070, n), .0085, 'trim', 0x545252, .0030, name='door handle'); key(H @ Matrix.Translation((.0330, .0010, -.0120)), rect(.0125, .0330, .0040), .0070, 'trim', 0x3f3e3e, .0020, name='door handle')
        # -- the armrest: level, long, thin at the rear; its front part is the switch panel
        a = T.Arm(c, [(z0 + .030, .568, .016, .030), (z0 + .080, .576, .046, .046), (-.36, .584, .066, .056), (-.10, .598, .070, .058), (.10, .613, .068, .056), (.245, .625, .056, .046), (.335, .632, .030, .034)], soft=.020); o, line = a.cup(look, -.030, .085, u0=.012, deep=.026, slot='trim', col=0x161618, rim=False); T.LOOK.thread = 0x3a3939; a.dress(look, top=('soft', 0x4b4a49), side=('soft', 0x484746), hole=[o], twin=False); T.LOOK.thread = 0xa5a5a2; line(); s0 = .118; a.c.pipe([(.002, a.at(s0)), (a.end - .02, a.at(s0 - .010))], .0014, 'soft', look.dark, -.0004, name='seam')
        def spot(z, u): P, N = a.c.at([(u, a.at(z))], .0026); t = a.c.at([(u, a.at(z) + .004)], .0026)[0][0] - P[0]; return frame(P[0], np.cross(t, N[0]), t)
        if mine:
            o = rounded([(.006, a.at(.138)), (a.top + .002, a.at(.138)), (a.top - .006, a.at(.272)), (.006, a.at(.272))], .007, n); a.c.pane(o, 'trim', 0x232325, res=.014, edge=.0015, sink=.0010, lift=.0022, wall=.004, name='switch panel')
            for i, (z, u, t) in enumerate(((.158, .017, 'window'), (.158, .038, 'window'), (.196, .017, 'lock'), (.196, .038, 'lock'))): T.switch(spot(z, u), sz=.78, tag=t, bright=0x4a4a4d)
            T.mirrorknob(spot(.238, .026) @ Matrix.Scale(.78, 4), look.but(bright=('trim', 0x3f3e3e)))
        else:
            T.switch(spot(.170, .028), flip, sz=.85, bright=0x4a4a4d)                # and the bar one pulls the door shut by: up out of the armrest, forwards to under the belt
            p = [d.at([(z, y)], l)[0][0] for z, y, l in ((.150, .615, .044), (.205, .632, .052), (.262, .668, .050), (.312, .728, .044), (.345, .790, .032), (.362, .830, .006))]; sweep(spline(np.array(p), S.pick(2, 5, 10)), rounded([(-.0170, -.0120), (.0170, -.0120), (.0140, .0110), (-.0140, .0110)], .009, S.pick(1, 3, 6)), 'soft', 0x4b4a49, up=(-1, .25, 0), smooth=70, name='door pull')
        # -- below: a hard shell with a deep pocket under the armrest, the speaker in the front corner, the red lamp at the foot
        y1 = .5745; pk = np.asarray(rounded([(-.020, .425), (.215, .415), (.225, .505), (.200, .522), (.010, .522), (-.028, .500)], [.030, .020, .012, .016, .03, .03], n)); sp, r = (.330, .350), .074; w = arc_(*sp, r + .004); lamp = np.asarray(rect(.084, .046, .008, -.500, .292, n=5))
        d.pane([(e, F + .040), (f, F + .040), (f, .5745), (e, .5345)], 'trim', look.plastic, res=.026, edge=.003, sink=.0012, holes=[pk, w, lamp], name='door card'); d.pipe([(e, .5350), (f, .5750)], .0016, 'soft', look.dark, -.0008, name='seam'); d.pane([(e, F - .005), (f, F - .005), (f, F + .039), (e, F + .039)], 'soft', look.carpet, res=.03, edge=.003, lift=.001, name='door carpet')
        R = np.array([d.at(pk, .0004)[0], d.at(pk + (0, .0), -.0100)[0], d.at((pk - pk.mean(0)) * .94 + pk.mean(0), -.0280)[0], d.at((pk - pk.mean(0)) * .0005 + pk.mean(0), -.0300)[0]]); towards(grid(np.concatenate([R, R[:, :1]], 1), 'trim', 0x18181a, name='door pocket', smooth=40), d.at([pk.mean(0)], .3)[0][0])
        T.speaker(c.board(*sp, .0005), r - .012, look, 'mould'); fr = np.asarray(rect(.092, .054, .010, -.500, .292, n=5)); d.pane(lamp, 'glow', 0xb01c16, res=.03, edge=.003, sink=.001, lift=.0024, wall=.004, name='door lamp'); d.rib(lamp, [(-.0010, -.002), (0, .0034), (.0036, .0036), (.0050, -.001)][::-1], 'trim', 0x1a1a1b, closed=True, step=.008, name='door lamp')
        T.glassrubber(look, z0, z1); T.lockpin(z0 + .055, 'trim', 0x1b1b1c)
    if flip: m = g.mirror(); [Part.all.remove(p) for p in g]; return m
    return g


arc_ = lambda x, y, r: np.array([(x + r * math.cos(t), y + r * math.sin(t)) for t in np.linspace(0, TAU, S.pick(16, 32, 72), endpoint=False)])


# ------------------------------------------------------------------------------------------------ roof, floor, all together

def lamp(c, z):
    """The plate over the mirror: pale plastic, a clear cover over two bulbs, two round buttons."""
    y = float(c.at([(0, z)])[0][0][1]); M = frame((0, y - .002, z), (-1, 0, 0), (0, .04, -1)); n = S.pick(2, 4, 8); pale = 0x96938d; o = rounded([(-.086, -.060), (.086, -.060), (.074, .058), (-.074, .058)], .026, n); plate(o, .0150, 'trim', pale, M, r=.0070, seg=S.pick(1, 3, 6), name='overhead'); T_ = lambda x, y, h=.0150: M @ Matrix.Translation((x, y, h))
    g = rounded([(-.060, -.048), (.060, -.048), (.056, .004), (-.056, .004)], .009, n); key(T_(0, 0), g, .0022, 'glow', 0x9a968c, .0008, name='reading lamp'); ring(T_(0, 0), g, .0010, 'trim', 0x6e6b66, name='reading lamp')
    for sg in (-1, 1): key(T_(sg * .034, -.022, .0168), rect(.026, .024, .006), .0008, 'trim', 0x55534f, .0003, name='reading lamp'); key(T_(sg * .040, .031), rect(.030, .022, .0105, n=8), .0040, 'trim', 0x8b8882, .0016, name='overhead'); ring(T_(sg * .040, .031), rect(.031, .023, .011, n=8), .0009, 'trim', 0x4f4d4d, name='overhead')


def mats(c):
    """Black mats sown with small grey squares."""
    for sg in (1, -1):
        T.mat(c, LOOK, sg, words='')
        if not S.LEVEL: continue
        p = T.pedalz(); a, b = S.EYE[0] - .205, min(S.EYE[0] + .240, S.XIN - .075); z0, z1 = p - .690, p + .070; k = S.pick(1, .046, .030); sq = []
        for i in range(int((b - a) / k)):
            for j in range(int((z1 - z0) / k)):
                x, z = a + (i + .5 + .5 * (j % 2)) * k, z0 + (j + .5) * k
                if a + .015 < x < b - .02 and z0 + .015 < z < z1 - .06 and not (sg > 0 and S.EYE[0] - .155 < x < S.EYE[0] + .035 and z > p - .24): sq.append((sg * x, z))
        q = np.array(sq); h = k * .15; e = np.array([(-h * 1.5, -h * .8), (h * 1.5, -h * .8), (h * 1.5, h * .8), (-h * 1.5, h * .8)]); m = len(q); V = c.at((q[:, None] + e[None]).reshape(-1, 2), .0098)[0]; F_ = np.array([(0, 1, 2), (0, 2, 3)]); T.facing(T.tris(V, (np.arange(m)[:, None, None] * 4 + F_[None]).reshape(-1, 3), 'soft', 0x434241, name='mat squares'), (0, 5, 0))


def cabin():
    """Everything but the dashboard, the steering wheel and the stick."""
    T.wear(LOOK); black = LOOK.but(lining=0x3f3e3e); q = T.roof(kind='smooth', ceil=T.Ceiling(ROOF_Z, S.HEADER[1] - .050), lamp=None, handles=False); lamp(q.c, S.HEADER[0] - .100); [T.pillar(q, sg, black, tag='') for sg in (1, -1)]; [T.grabhandle(q, sg, black, S.EYE[2] + .02) for sg in (1, -1)]
    chair(-S.EYE[0], -1); chair(S.EYE[0], 1, fine=False); console()
    T.rearseats('buckets', LOOK.but(hide=WING, hide2=WING), z=REAR_Z, y=.262, top=.420, half=.545, depth=.380, rest=False); side = T.Side(q, GLASS[1] - .02, DOOR_Z, tuck=(.085, -.66, -.92), fall=GLASS)
    for sx in (1, -1):
        card(sx); T.sill(sx, kind='bare', slot=('trim', 0x232325), words='', lit=False); T.belt(sx, col=0x3b3a3a, post=(S.XIN - .030, 1.007, -.628))
        T.quarter(sx, side, black, window=[(-.655, S.BELT + .040), (-1.030, S.BELT + .045), (-.815, 1.135), (-.655, 1.195)], armrest=.560, belt_=(-.628, 1.010))
    T.backlight(q, GLASS, black, w0=.46, w1=.42, half0=.600); T.shelf(GLASS[1] - .03, REAR_Z - .140, SHELF_Y, .640, half0=.625); mats(T.floor(z0=-1.02, mats=False)); T.pedals('race', plate_=False)
