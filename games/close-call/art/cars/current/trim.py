"""The Current GT's cabin behind the dashboard, like that of a real electric sports estate of 2020 to 2024: black, with a band of limestone beige that
runs on from the dashboard's lower wing through the doors, the same leather on console and seats.

Doors in layers: black top, dark inlay with the bright lever that flows into a strip, the beige band, an armrest that hooks up into it, a loudspeaker with
a bright edge. Sports seats in one piece whose neck carries the headrest; two shaped places behind. Black roof round a pane of glass.
Pieces from art/kit/trim.py; doors, seats and console are this car's own."""
from carkit import *
import carspec as S
from kit import trim as T, dash as K
from kit.trim import key, ring, rect, over, word, best, wide, arc, frameto, rounded, inset, lerp, plate, lathe, tube, box

COAL, SOOT, BEIGE, SEWN, SAND, SATIN = S.COAL, S.SOOT, S.BEIGE, S.SEWN, S.SAND, S.SATIN; INLAY, BLUE = 0x5c5a59, 0x1f55b8
PUNCHED = 0xb5a693                                              # the middle of the seats: the game's punched leather is a little darker than the smooth one
LOOK = T.Look(hide=BEIGE, hide2=BEIGE, insert=PUNCHED, insert_slot='leather', thread=SAND, thread2=SAND, cord=0x9c8e7b, dark=0x857764, plastic=SOOT, carpet=0x3a3939, mat=0x414040, lining=0x4c4a49,
              accent=('gloss', 0x101013), bright=('metal', SATIN), glow=BLUE, name='CURRENT', badge='GT', pattern=('plain',))
NOIR = LOOK.but(hide=COAL, hide2=COAL, insert=INLAY, thread=SEWN, thread2=SEWN, cord=0x2c2b2b, dark=0x1b1b1c)
F, E = S.FLOOR, S.EYE[2]
DOOR, BACK = (-.330, .945), (-1.258, -.346)                   # front and rear doors (z0, z1), as cut in body.py
POST, CREASE = -.338, E - 1.0                                  # middle pillar; crease of the rear seats
GLASS = (.990, -2.110)                                         # foot of the rear window (y, z)
WINDOW = [(-1.292, .978), (-1.650, .984), (-1.800, 1.062), (-1.735, 1.165), (-1.500, 1.296), (-1.292, 1.312)]      # the third side window
END = -.430                                                    # where the console ends


# ------------------------------------------------------------------------------------------------ doors: u is z, v the height, drawn for the left

def door(sx, z0, z1, rear=False):
    q = S.pick; flip = sx < 0; zf = z1 - .02 if rear else .383; e, f = z0 + .002, z1 - .002; s = 0 if not rear else z1 - .36          # s: the rear door is the front one moved back, without its foremost part
    top, strip = pchip([-.34, 0, .36, .95], [.843, .847, .850, .850]), pchip([-.34, 0, .25, .95], [.7640, .7680, .7710, .7720]); low = pchip([-.34, 0, .15, .30, .42, .55, .95], [.722, .725, .722, .706, .684, .666, .660])
    if rear: top, strip, low = (lambda z: .843 + 0 * np.asarray(z)), (lambda z: .764 + 0 * np.asarray(z)), (lambda z: .722 + 0 * np.asarray(z))
    with gather() as g:
        c = T.Card(NOIR, z0, z1, [(z0 - .02, float(top(z0))), (lerp(z0, z1, .5), float(top(lerp(z0, z1, .5)))), (z1 + .01, float(top(z1)))], roll=.016, arm=.628, zf=zf, waist=.006); d = c.d; run = lambda a, b, n, y, dy=0.0: [(z, float(y(z)) + dy) for z in wide(a, b, q(max(3, n // 4), max(4, n // 2), n))]
        # -- black top, its double seam a little above the edge
        d.pane(run(e, f, 31, top, .0012) + [(f, S.BELT + .057), (e, S.BELT + .057)], 'leather', COAL, res=.014, edge=.006, sink=.0030, name='door top'); d.twin(run(e, f, 31, top, .0170), .0026, col=SEWN)
        # -- the dark inlay; in front it ends at a slant where the keys are
        a0, a1, b1 = (e, .322, .366) if not rear else (e, f, f); bowl = [(s + z, y) for z, y in rounded([(.128, .7830), (.284, .7830), (.324, .8340), (.196, .8380)], [.012, .012, .010, .030], q(2, 4, 8))]
        o = run(a0, a1, 25, strip, .0044) + run(b1, a0, 25, top, -.0012); d.pane(o, 'soft', INLAY, res=.012, edge=.003, sink=.0016, holes=[bowl], name='door inlay')
        B = np.array(bowl); m = B.mean(0); R = np.array([d.at(B, -.0004)[0]] + [d.at(m + (B - m) * k, -.024 * h)[0] for k, h in ((.985, .45), (.93, .85), (.80, 1), (.02, 1))]); T.towards(grid(np.concatenate([R, R[:, :1]], 1), 'trim', 0x1d1d1f, name='door handle', smooth=60), d.at([m], .3)[0][0])
        # -- the lever: broad beside the keys, it sweeps down and back and becomes the strip
        L = spline([(s + z, y, h) for z, y, h in ((.3380, .8340, .0060), (.3120, .8220, .0125), (.2800, .8000, .0150), (.2400, .7830, .0135), (.1900, .7740, .0080), (.1300, .7700 if not rear else .7650, .0030))], q(2, 4, 9)); P = np.array([d.at([p[:2]], p[2])[0][0] for p in L]); N = np.array([d.at([p[:2]])[1][0] for p in L]); n = len(P)
        w = pchip([0, .12, .35, .6, .8, 1], [.62, 1, 1, .74, .40, .27]); sweep(P, rounded([(-.0125, -.0030), (.0125, -.0030), (.0125, .0018), (0, .0034), (-.0125, .0018)], [.001, .001, .0018, .01, .0018], q(1, 2, 4)), 'metal', SATIN, up=N, scale=lambda t: (float(w(t)), 1), name='door handle', smooth=50)
        d.rib(run(s + .1360, e, 15, strip), [(-.0036, -.002), (-.0036, .0016), (-.0022, .0030), (.0022, .0030), (.0036, .0016), (.0036, -.002)], 'metal', SATIN, name='door strip')
        if not rear:                                                    # the keys: lock, and two places for the seat's memory
            k = [(.2925, .7790), (.3230, .7790), (.3670, .8440), (.3365, .8440)]; d.pane(rounded(k, .003, q(1, 2, 4)), 'gloss', 0x141416, res=.02, edge=.001, sink=.0008, lift=.0042, wall=.0050, name='door keys')
            for i, t in enumerate(('SET', '1', '2')): z = .3135 + i * .0125 + .0050; M = c.board(lerp(.3560, .3130, (i + .5) / 3), lerp(.8380, .7830, (i + .5) / 3), .0050); word(t, .0050 if i else .0040, M @ Matrix.Diagonal((-1 if flip else 1, 1, 1, 1)), 'glow', 0xe9edf2, least=1); d.pipe([(lerp(.3365, .2925, (i + 1) / 3) + .003, lerp(.8440, .7790, (i + 1) / 3)), (lerp(.3670, .3230, (i + 1) / 3) - .003, lerp(.8440, .7790, (i + 1) / 3))], .0005, 'trim', 0x3a3b3f, .0044, n=4, name='door keys') if S.LEVEL and i < 2 else None
        # -- the beige band: tall in front, where it comes out of the dashboard
        o = run(e, a1, 25, strip, -.0040) + ([(b1 + .0030, float(top(b1)) - .0012)] + run(b1 + .01, f, 9, top, -.0012) if not rear else []) + run(f, e, 33, low); d.pane(o, 'leather', BEIGE, res=.012, edge=.010, sink=.0060, puff=.0040, name='door band'); d.twin(run(e, zf, 33, low, .0120), .0024, col=SAND, lift=.0030)
        d.pipe(run(e, zf + (0 if rear else .02), 21, low, -.0012), .0008, 'glow', BLUE, -.0002, n=4, name='ambient light')
        # -- black below, with a woven field over the armrest
        o = run(e, f, 33, low, -.0024); y1 = .560; d.pane(o + [(f, y1), (e, y1)], 'leather', COAL, res=.015, edge=.003, sink=.0016, name='door middle'); fld = rounded([(s + z, y) for z, y in ((-.300 if not rear else z0 + .03 - s, .646), (.100, .655), (.165, .708), (-.300 if not rear else z0 + .03 - s, .713))], [.004, .010, .010, .004], q(1, 3, 6)); d.pane(fld, 'soft', INLAY, res=.013, edge=.002, sink=.0010, lift=.0022, wall=.003, name='door inlay')
        # -- the armrest: level, then hooking up into the band
        zr = z0 + .012; L = [(zr, .6040, .044, .040), (zr + .08, .6160, .062, .046), (s + .010, .6230, .070, .048), (s + .130, .6310, .068, .046), (s + .220, .6480, .058, .042), (s + .285, .6780, .040, .034), (s + .312, .7060, .018, .022)]; a = T.Arm(c, L); hs, line = [], None
        if not rear: h, line = a.cup(NOIR, -.02, .05, u0=.012, deep=.022, slot='trim', col=0x1b1b1d, rim=False); hs = [h]
        a.dress(NOIR, hole=hs); line() if line else None; T._switchbed(a, NOIR, s + .070, s + (.180 if not rear else .125), not flip and not rear, flip)
        # -- the lower card, a pocket, and in front the loudspeaker under punched metal
        d.pane([(e, F + .057), (f, F + .057), (f, y1 - .0012), (e, y1 - .0012)], 'trim', SOOT, res=.030, edge=.003, sink=.0014, name='door card'); d.pane([(e, F - .005), (f, F - .005), (f, F + .056), (e, F + .056)], 'soft', LOOK.carpet, res=.03, edge=.003, lift=.002, name='door carpet')
        sp = rounded([(s + z, y) for z, y in ((.300, .395), (.480, .395), (.480, .545), (.400, .545))], [.030, .012, .012, .020], q(2, 5, 10)); d.pane(sp, 'soft', 0x666360, res=.014, edge=.006, sink=.0040, lift=.0060, wall=.0070, name='speaker'); d.pipe([p for p in np.concatenate([sp, sp[:1]]) if p[0] < s + .405], .0016, 'metal', 0xb9bdc3, .0052, step=.006, name='speaker'); T.dots(d, sp, .0068, .0013, 0x0a0a0b, .010, .0065) if S.LEVEL else None
        T.pocket(c, z0 + .015, s + .255, F + .075, F + .215, NOIR, slot='trim', col=SOOT, thread=False, depth=.042); T.lockpin(z0 + .055); T.glassrubber(NOIR, z0, z1 if not rear else z1 - .03)
    if sx < 0: m = g.mirror(); [Part.all.remove(p) for p in g]; return m
    return g


# ------------------------------------------------------------------------------------------------ seats

# y above the floor, z from the crease, half width of the flat middle, half width, how far the bolsters stand out
SHAPE = [(.287, .000, .112, .210, .050), (.355, -.016, .112, .234, .090), (.445, -.034, .114, .247, .106), (.535, -.052, .118, .250, .096), (.625, -.070, .124, .250, .070), (.700, -.085, .130, .255, .052), (.760, -.096, .130, .253, .044), (.812, -.104, .118, .226, .036), (.860, -.110, .104, .178, .030), (.915, -.114, .098, .150, .027), (.975, -.116, .094, .138, .025), (1.035, -.120, .088, .128, .019), (1.090, -.129, .076, .112, .007)]


def seat(x, out, fine=True):
    """One piece from the crease to the top of the head: a punched shield in the middle, three panels over it for the shoulders, a loose looking pad for the head."""
    lift = S.EYE[1] - F - 1.003; q = S.pick
    with gather() as g:
        b, c = T.Slab(SHAPE, .078, .050, .44, fat=.040), T.Slab(T.SEATS['sport'], cushion=True, fat=.042); f, u, vt, Y = b.front, b.u, b.v, b.at; a, ed, wr = u['seam'], u['edge'], u['wrap']
        mir = lambda P: np.array([(x_, v) for x_, v in P] + [(-x_, v) for x_, v in P[::-1]]); one = lambda sg, P, r: rounded([(sg * x_, v) for x_, v in P][::sg], r if np.ndim(r) == 0 else r[::sg], q(1, 3, 6)); hide = dict(res=.0095, edge=.008, sink=.0052, puff=.0045)
        f.pane([(-wr, .0), (wr, .0), (wr, vt - .001), (-wr, vt - .001)], 'leather', BEIGE, res=.016, edge=.004, sink=.0020, lift=-.0036, name='seat back')
        # -- the shield, with a finer line inside it
        o = rounded(mir([(a * .97, .004), (a * 1.02, Y(.50)), (a * 1.00, Y(.610)), (a * .74, Y(.668)), (a * .30, Y(.682))])[::-1], [.004] + [.06, .05, .03, .05] + [.05, .03, .05, .06] + [.004], q(2, 4, 8)); T.fill(f, o, LOOK, fine=fine); f.sew(inset(o, .0085), closed=True, lift=.0046) if fine else None
        for sg in (1, -1):
            o = one(sg, [(a * .97 + .005, .004), (wr - .003, .004), (wr - .003, Y(.645)), (u['crest'], Y(.660)), (a * 1.07, Y(.628)), (a * 1.02 + .006, Y(.50))], [.004, .004, .012, .03, .02, .06]); f.pane(o, 'leather', BEIGE, name='seat bolster', **hide); f.twin([(sg * ed, v) for v in wide(.02, Y(.635), 9)], .0024, lift=.0046) if fine or sg == out else None
            o = one(sg, [(a * .56, Y(.688)), (a * .80, Y(.681)), (a * 1.08, Y(.642)), (u['crest'], Y(.675)), (wr - .006, Y(.662)), (wr - .006, Y(.772)), (u['crest'], Y(.806)), (a * .62, Y(.822))], [.004, .02, .03, .03, .012, .02, .04, .006]); f.pane(o, 'leather', PUNCHED, name='seat shoulder', **hide); f.sew(inset(o, .008), closed=True, lift=.0050) if fine else None
            f.pipe([(sg * (wr - .0004), v) for v in wide(.004, vt * .975, 16)], .0022, 'leather', LOOK.cord, name='piping')
        o = rounded(mir([(a * .52, Y(.690)), (a * .58, Y(.822))])[::-1], .004, q(1, 2, 4)); f.pane(o, 'leather', PUNCHED, name='seat shoulder', **hide)
        # -- under the head: a shadow gap, and the pad standing off the neck
        o = rounded(mir([(a * .60, Y(.866)), (a * .86, Y(.905)), (a * .95, Y(1.055)), (a * .80, vt - .004)])[::-1], [.03, .03, .03, .02, .02, .03, .03, .03], q(2, 4, 8)); f.pane(inset(o, -.0030), 'leather', 0x8d806f, res=.02, edge=0, lift=-.0004, name='headrest'); f.pane(o, 'leather', BEIGE, res=.0095, edge=.020, sink=.0130, puff=.0120, lift=.0150, wall=.012, name='headrest'); f.sew(inset(o, .0150), closed=True, lift=.0225)
        T.embroider(f, 'GT', .026, (0, Y(1.000)), LOOK, lift=.0280); T.lidded(b, LOOK); T.backpanel(b, NOIR, .33, .60, 'leather', COAL)
        cf = c.at(.392); T.dress(c, .035, c.v - .001, LOOK, vi=cf, tip=-.018, out=out, wear_=(.050, .30), fine=fine, strip=False)
        T.rolls(LOOK, .112, ((.245, .040, .0165), (.262, .010, .0165), (.290, .000, .0150))); T.seatbase(out, NOIR, lift, keys='electric', bright=SATIN); T.hinges(NOIR, cap=('trim', SOOT))
    return g.move(Matrix.Translation((x, F + lift, E - .143)))


# ------------------------------------------------------------------------------------------------ console

def cup(M, r):
    """The second cup holder, in the beige: a broad satin ring, a dark well, three rubber fingers."""
    n = S.pick(18, 40, 96); lathe([(r * 1.17, -.0004), (r * 1.17, .0020), (r * 1.13, .0036), (r * 1.06, .0040), (r * 1.00, .0026), (r * .975, -.0020)], n, 'metal', SATIN, M, name='cup holder', smooth=50); lathe([(r * .975, -.0015), (r * .95, -.046), (0, -.048)], n, 'trim', 0x141416, M, name='cup holder')
    for i in range(S.pick(0, 3, 3)): box((r * .88, 0, -.020), (.012, .011, .026), 'soft', 0x2c2c30, r=.003 if best() else 0, M=M @ Matrix.Rotation(i * TAU / 3 + PI / 2, 4, 'Z'), name='cup holder')


def holed(M, c, R, lo, hi, slot, col, name):
    """A level plate from corner lo to corner hi round a hole at c, with points in between, so that the shade inside the hole does not spread over it."""
    c, lo, hi = (np.asarray(v, float) for v in (c, lo, hi)); a = np.linspace(0, TAU, S.pick(16, 36, 80), endpoint=False); a = np.unique(np.concatenate([a, [math.atan2(y - c[1], x - c[0]) % TAU for x in (lo[0], hi[0]) for y in (lo[1], hi[1])]])); d = np.stack([np.cos(a), np.sin(a)], 1)
    far = np.min(np.where(np.abs(d) < 1e-9, 9.0, np.where(d > 0, hi - c, lo - c) / np.where(np.abs(d) < 1e-9, 1.0, d)), axis=1); near = np.full(len(a), R); rows = [(c + d * (near + (np.maximum(far, near) - near) * k)[:, None], 0.0) for k in S.pick((0, .4, 1), (0, .22, .5, .8, 1), (0, .10, .22, .4, .6, .8, .93, 1))]
    return K.ringband(M, rows, slot, col, name=name, smooth=30, to=(0, 0, .8))


def padded(M, o, deep, r, e, hole=None):
    """A block under leather: its sides roll over into a level top. o: its outline, r: how round the long edges are, e: how much less the edges are drawn in at the front and the back; hole: (x, y, radius) in its top."""
    o = np.asarray(o, float); n = S.pick(2, 5, 10); mid = (o.max(0) + o.min(0)) / 2; h = (o.max(0) - o.min(0)) / 2; sh = lambda d, dy: mid + (o - mid) * (1 - d / h[0], 1 - dy / h[1]); rows = [(o, -deep), (o, -r)] + [(sh(r * (1 - math.cos(a)), min(e * 2, r) * (1 - math.cos(a))), -r + r * math.sin(a)) for a in np.linspace(0, PI / 2, n + 1)[1:]]
    K.ringband(M, rows, 'leather', BEIGE, name='armrest', smooth=75, to=(0, 0, .8)); I = rows[-1][0]
    if hole: holed(M, hole[:2], hole[2], I.min(0), I.max(0), 'leather', BEIGE, 'armrest')
    else: K.ringband(M, [(mid + (I - mid) * k, 0.0) for k in S.pick((1, .01), (1, .8, .4, .01), (1, .93, .8, .6, .3, .01))], 'leather', BEIGE, name='armrest', smooth=30, to=(0, 0, .8))


def console():
    """Behind the dashboard's arms: a block with a cup holder and the armrest in beige, both on a black body that runs forward under the panel."""
    q = S.pick; W, D = S.WAIST, S.DECK; side = [(END + .010, F + .002), (.520, F + .002), (.505, .715), (.440, .728), (.395, .690), (.190, D - .058), (END + .010, D - .058)]
    M, fl = frameto((-W + .012, 0, 0), (0, 0, 1), (0, 1, 0), (1, 0, 0)); plate(np.array([(a * fl, b) for a, b in rounded(side, [.01, .01, .01, .01, .03, .06, .01], q(1, 3, 6))])[::fl], 2 * W - .024, 'trim', SOOT, M, r=.006 if S.LEVEL else 0, seg=q(1, 1, 3), name='console')
    for sg in (1, -1):                                                 # a ledge and under it the inlay along each side
        L = spline([(sg * (W - .010), y, z) for z, y in ((END + .02, D - .088), (.10, D - .088), (.200, D - .080), (.300, D - .010), (.395, D + .075))], q(2, 5, 12)); tube(L, .0050, 'trim', 0x38383a, n=q(4, 6, 10), name='console ledge')
        N, h = frameto((sg * (W - .0125), 0, 0), (0, 0, 1), (0, 1, 0), (sg, 0, 0)); o = rounded([(END + .02, D - .185), (.225, D - .185), (.245, D - .125), (END + .02, D - .125)], [.003, .006, .006, .003], q(1, 2, 4)); plate(np.array([(a * h, b) for a, b in o])[::h], .0040, 'soft', INLAY, N, r=.0014, seg=q(1, 1, 2), name='console inlay'); tube([(sg * (W - .0080), D - .1225, z) for z in (END + .025, .243)], .0014, 'metal', SATIN, n=q(3, 4, 6), name='console line')
    # -- the block with the cup holder, flush with the arms in front of it
    z0, z1 = -.082, S.SEAM - .0016; zc = (z0 + z1) / 2; O = over(0, D - .0002, zc); R = .0385; padded(O, rounded([(-W, (z0 - z1) / 2), (W, (z0 - z1) / 2), (W, (z1 - z0) / 2), (-W, (z1 - z0) / 2)], .005, q(1, 3, 5)), .0560, .010, .0022, (0, .001, R)); cup(O @ Matrix.Translation((0, .001, 0)), R)
    # -- the armrest, a little higher and rounded, with a double seam down each side
    a0, a1 = END, z0 - .0022; A = over(0, D + .0065, (a0 + a1) / 2); ln = a1 - a0; padded(A, rounded([(-W - .001, -ln / 2), (W + .001, -ln / 2), (W + .001, ln / 2), (-W - .001, ln / 2)], [.030, .030, .006, .006], q(2, 4, 8)), .0625, .020, .0050)
    if S.LEVEL:
        for sg in (1, -1):
            for dx in (.0235, .0275): L = [(A @ Vector((sg * (W - dx), v, .0004)))[:] for v in wide(-ln / 2 + .030, ln / 2 - .010, 40)]; T.stitch(L, np.tile((0, 1.0, 0), (len(L), 1)), col=SAND)
    # -- its back: vents and a touch panel for the people behind
    R_, _ = frameto((0, 0, END + .0100), (-1, 0, 0), (0, 1, 0), (0, 0, -1)); key(R_ @ Matrix.Translation((0, D - .125, 0)), rect(.190, .125, .010, n=6), .0040, 'gloss', 0x101013, .0010, name='rear vents')
    for i in range(q(3, 6, 9)): box((0, D - .098 + (i - q(1, 2.5, 4)) * .050 / q(2, 5, 8), .0044), (.164, .0018, .0030), 'trim', 0x3a3a3e, r=0, M=R_, name='rear vents')
    word('22.0', .0150, R_ @ Matrix.Translation((0, D - .160, .0042)), 'glow', 0xe9f2ff, least=1)


def sail(sx):
    """The corner of the front window that carries the mirror: a plain black plate."""
    B, x = S.BELT, S.XIN + .014; M, fl = frameto((sx * x, 0, 0), (0, 0, 1), (0, 1, 0), (-sx, -.10, 0)); p = rounded([(.690, B + .006), (.925, B + .006), (.800, 1.012), (.690, 1.066)], [.006, .012, .05, .010], S.pick(2, 4, 8))
    plate(np.array([(q * fl, v) for q, v in p])[::fl], .010, 'trim', SOOT, M, r=.0026, seg=S.pick(1, 2, 4), name='mirror sail')


def tweeters(parts):
    """An oval loudspeaker in each front pillar, under punched metal with a fine rim."""
    for sg in (1, -1):
        P = [p for p in parts if p.V[:, 0].mean() * sg > 0]
        if not P: continue
        V = np.concatenate([p.V for p in P]); n = np.cumsum([0] + [len(p.V) for p in P]); tree = BVHTree.FromPolygons([tuple(v) for v in V], [tuple(i + k for i in f) for p, k in zip(P, n) for f in p.F]); eye = Vector((0, 1.10, .05)); ax = []
        for h in (.62, .66, .70): c = np.median(V[np.abs(V[:, 2] - h) < .05], axis=0) if (np.abs(V[:, 2] - h) < .05).any() else None; ax.append(None if c is None else tree.ray_cast(eye, (Vector(c) - eye).normalized()))
        if any(a is None or a[0] is None for a in ax): continue
        o, N = ax[1][0], ax[1][1]; N = N if N.dot(eye - o) > 0 else -N; x = (ax[2][0] - ax[0][0]).normalized(); x = (x - N * x.dot(N)).normalized(); M = frame(o + N * .0006, x, N.cross(x)); L = rect(.092, .028, .0138, n=8); plate(L, .0024, 'soft', 0x76726d, M, r=.0008, name='speaker'); ring(M, L, .0011, *LOOK.bright, z=.0022, name='speaker')
        for i in range(S.pick(0, 13, 25)):
            for j in range(S.pick(0, 3, 5)): u, v = (i / S.pick(1, 12, 24) - .5) * .078, (j / S.pick(1, 2, 4) - .5) * .0165; plate(arc(u, v, S.pick(1, .0014, .0010), 0, TAU, S.pick(4, 5, 9))[:-1], .0002, 'trim', 0x0a0a0b, M @ Matrix.Translation((0, 0, .0024)), name='speaker')


def cabin():
    """Everything but the dashboard and the steering wheel."""
    n = len(Part.all); T.wear(NOIR); q = T.roof(kind='glass', ceil=T.Ceiling(-1.50, S.HEADER[1] - .058), lamp='modern', handles='both'); [T.pillar(q, sg) for sg in (1, -1)]; tweeters([p for p in Part.all[n:] if p.name == 'pillar']) if S.LEVEL else None
    seat(-S.EYE[0], -1); seat(S.EYE[0], 1, fine=False); console(); k = len(Part.all); T.rearseats('buckets', LOOK, z=CREASE, y=.33, top=.55, half=.61, fine=False)
    for p in Part.all[k:]:
        if p.name == 'rear console' and p.slot == 'leather': p.C = np.tile(lin(COAL), (len(p.V), 1))                                       # the place in the middle is black
    sd = T.Side(q, POST - .05, POST + .05, belly=0); post = tuple(sd.c.at([(POST - .008, sd.v(1.085, POST))], .016)[0][0]); side = T.Side(q, GLASS[1] - .02, BACK[0] + .01, tuck=(.05, -1.25, -1.50), fall=GLASS)
    for sx in (1, -1): door(sx, *DOOR); door(sx, *BACK, rear=True); T.sill(sx); sail(sx); T.belt(sx, post=post, col=0x3a3a3b); T.bpost(sx, q, z=POST); T.quarter(sx, side, window=WINDOW, hook=False)
    box((0, .50, 1.030), (2 * S.XIN, .66, .006), 'soft', LOOK.carpet, r=0, name='bulkhead'); [box((sg * (S.XIN + .006), .50, .930), (.006, .66, .22), 'soft', LOOK.carpet, r=0, name='bulkhead') for sg in (1, -1)]       # behind the kit's kick panels, whose corners do not quite meet
    T.floor(z0=E - 1.0); T.pedals('sport', clutch=False); T.loadbay(q, GLASS[1] - .02, CREASE - .22, F + .30, half=.52, cover=True); T.backlight(q, GLASS, w0=.56, w1=.50, half0=.66)
    for p in Part.all[n:]:                                                            # in the game 'leather' is punched leather: that is what the middle of the seats is made of; everything else is smooth
        if p.slot == 'leather' and p.name not in ('seat insert', 'seat shoulder'): p.slot = 'soft'
        elif p.slot == 'trim': p.slot = 'soft'; k = p.C.max(1, keepdims=True); p.C = np.where(k > .0085, p.C * (1.62, 1.55, 1.46), p.C)       # and its dark plastics are matt
    if not S.LEVEL:                                                                   # the smallest version: no seams, piping and loudspeakers behind the front seats
        for p in [p for p in Part.all[n:] if p.name in ('seam', 'piping', 'speaker', 'seat pocket', 'headrest posts') and float(np.mean([v[2] for v in p.V])) < E - .45]: Part.all.remove(p)
